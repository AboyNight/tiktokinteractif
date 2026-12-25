// ============================================================================
// Pont local automatique entre TikTok LIVE et le jeu "Infinite Slide".
//
// Ce serveur Node.js :
//   1. Sert les fichiers du jeu sur http://localhost:3000
//   2. Écoute en continu le live TikTok (@AboyNight par défaut) via la
//      bibliothèque non officielle tiktok-live-connector
//   3. Pousse chaque événement (like, follow, commentaire, cadeau) vers le
//      jeu en temps réel via un flux SSE (/events, EventSource du navigateur)
//
// Usage :
//   node bridge/server.js                 -> live @AboyNight sur le port 3000
//   node bridge/server.js Pseudo 8080     -> autre live / autre port
//   node bridge/server.js --sim           -> serveur seul, sans TikTok
// ============================================================================
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// ---------- Arguments de ligne de commande ----------
const args = process.argv.slice(2);
const simOnly = args.includes('--sim');
const positional = args.filter((a) => !a.startsWith('--'));
const UNIQUE_ID = (positional[0] || 'AboyNight').replace(/^@/, '');
const PORT = Number(positional[1]) || 3000;
const RECONNECT_DELAY_MS = 15000;

// ---------- Clients du flux d'événements (SSE) ----------
const clients = new Set();
let currentStatus = { source: 'tiktok', type: 'status', status: simOnly ? 'simulation' : 'connecting', uniqueId: UNIQUE_ID };

function writeEvent(res, payload) {
  res.write('data: ' + JSON.stringify(payload) + '\n\n');
}

function broadcast(payload) {
  for (const res of clients) writeEvent(res, payload);
}

function sendStatus(status) {
  currentStatus = { source: 'tiktok', type: 'status', status: status, uniqueId: UNIQUE_ID };
  broadcast(currentStatus);
  console.log('[statut] ' + status);
}

// Nom d'utilisateur TikTok, quel que soit le format du message
const username = (user) => {
  if (!user) return 'Anonyme';
  return user.uniqueId || user.nickname || user.id || 'Anonyme';
};

// ---------- Serveur HTTP : fichiers statiques + flux SSE ----------
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');

  // Flux d'événements temps réel vers le jeu
  if (url.pathname === '/events') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });
    res.write(': connected\n\n');
    writeEvent(res, currentStatus); // État courant dès la connexion
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }

  // Fichiers statiques du jeu (racine du dépôt)
  let pathname = decodeURIComponent(url.pathname);
  if (pathname === '/') pathname = '/index.html';
  const filePath = path.normalize(path.join(ROOT, pathname));
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  try {
    const content = await readFile(filePath);
    res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
    res.end(content);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
});

// Heartbeat SSE pour garder la connexion ouverte (proxies / coupures)
setInterval(() => {
  for (const res of clients) res.write(': ping\n\n');
}, 25000);

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error('❌ Le port ' + PORT + ' est déjà utilisé.');
    console.error('   Essayez un autre port : node bridge/server.js ' + UNIQUE_ID + ' 3001');
    process.exit(1);
  }
  throw err;
});

server.listen(PORT, () => {
  console.log('');
  console.log('🛝 ABOYNIGHT : INFINITE SLIDE — pont local');
  console.log('   Jeu disponible : http://localhost:' + PORT);
  console.log(simOnly
    ? '   Mode simulation : aucune connexion TikTok (utilisez ?sim=1 ou la touche S)'
    : '   Live écouté     : @' + UNIQUE_ID);
  console.log('');
});

// ============================================================================
// Connexion TikTok LIVE avec reconnexion automatique
// ============================================================================
let connection = null;
let reconnectTimer = null;

// TikTok a déplacé les données de room hors de SIGI_STATE : on extrait le
// roomId directement de la page live (blob __UNIVERSAL_DATA_FOR_REHYDRATION__).
// Retourne null si introuvable (la bibliothèque essaiera alors ses routes).
async function fetchRoomIdFromPage() {
  const url = 'https://www.tiktok.com/@' + UNIQUE_ID + '/live';
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.8',
    },
  });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const html = await res.text();
  const match = html.match(/"roomId"\s*:\s*"?(\d+)"?/);
  return match ? match[1] : null;
}

async function connectTikTok() {
  if (simOnly) return;
  sendStatus('connecting');

  try {
    const { TikTokLiveConnection } = await import('tiktok-live-connector');

    // Room ID extrait de la page si possible (contourne les routes cassées)
    let roomId = null;
    try {
      roomId = await fetchRoomIdFromPage();
      if (roomId) console.log('Room ID trouvé via la page live :', roomId);
      else console.log('Room ID introuvable dans la page, essaie les routes de la bibliothèque...');
    } catch (pageErr) {
      console.log('Page live inaccessible :', pageErr.message);
    }

    connection = new TikTokLiveConnection(UNIQUE_ID, {
      enableExtendedGiftInfo: true,
      processInitialData: false, // Ne rejoue pas les anciens messages au démarrage
      // Si on a un roomId, on évite la route room-info qui échoue aussi
      fetchRoomInfoOnConnect: !roomId,
    });

    connection.on('connected', () => {
      sendStatus('connected');
      console.log('✅ Connecté au live @' + UNIQUE_ID + ' — les interactions allongent le toboggan !');
    });

    connection.on('disconnected', (info) => {
      sendStatus('disconnected');
      console.log('⚠️ Déconnecté (' + (info && info.code ? info.code : 'code inconnu') + ') — reconnexion dans ' + (RECONNECT_DELAY_MS / 1000) + ' s');
      scheduleReconnect();
    });

    connection.on('error', (err) => {
      // Log complet : les routes en échec sont dans err.exception.message
      const detail = (err && err.exception && err.exception.message) || (err && err.message) || err;
      console.error('Erreur TikTok :', detail);
    });

    connection.on('streamEnd', () => {
      sendStatus('offline');
      scheduleReconnect();
    });

    // ----- Mapping des événements TikTok vers le format du jeu -----

    // Like : la quantité est respectée (ex. 25 likes = 25 × +1 m)
    connection.on('like', (data) => {
      const count = Math.min(50, Math.max(1, Number(data.count) || 1));
      for (let i = 0; i < count; i++) {
        broadcast({ source: 'tiktok', type: 'like', user: username(data.user) });
      }
    });

    // Nouvel abonnement / follow
    connection.on('follow', (data) => {
      broadcast({ source: 'tiktok', type: 'follow', user: username(data.user) });
    });

    // Commentaire : le jeu détecte lui-même le « oh » (+5 m)
    connection.on('chat', (data) => {
      broadcast({ source: 'tiktok', type: 'comment', user: username(data.user), text: data.content || '' });
    });

    // Cadeau : points = diamants × répétitions -> longueur proportionnelle
    connection.on('gift', (data) => {
      const gift = data.gift || {};
      const extended = data.extendedGiftInfo || {};
      const unit = Number(gift.diamondCount || extended.diamondCount) || 1;
      const repeat = Math.max(1, Number(data.repeatCount || data.comboCount) || 1);
      broadcast({
        source: 'tiktok',
        type: 'gift',
        user: username(data.user),
        name: gift.name || extended.name || data.giftId || 'Cadeau',
        points: unit * repeat,
      });
    });

    await connection.connect(roomId || undefined);
  } catch (err) {
    const label = String((err && err.message) || err);
    // Dépendance manquante : action corrective évidente, pas de reconnexion
    if (/Cannot find package|ERR_MODULE_NOT_FOUND/.test(label)) {
      console.error('❌ Dépendance manquante : lancez « npm install » dans le dossier du jeu, puis relancez « npm start ».');
      sendStatus('error');
      return;
    }
    // Log complet pour diagnostic : détail route par route
    console.error('❌ Connexion à @' + UNIQUE_ID + ' impossible :\n' + label);
    console.error('   Vérifiez que le live @' + UNIQUE_ID + ' est public et en cours.');
    sendStatus(/offline|not live/i.test(label) ? 'offline' : 'error');
    scheduleReconnect();
  }
}

function scheduleReconnect() {
  if (simOnly || reconnectTimer) return;
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connectTikTok();
  }, RECONNECT_DELAY_MS);
}

connectTikTok();
