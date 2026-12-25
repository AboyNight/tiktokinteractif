// ============================================================================
// Gestion des événements TikTok LIVE et du mode simulation.
//
// Intégration backend : la page écoute les messages postMessage avec la forme
//   { source: 'tiktok', type: 'like' | 'follow' | 'comment' | 'gift', ... }
// ou appel direct : window.ABOYNIGHT.handleEvent({ type: 'like', user: 'Lua' })
// ============================================================================
(function () {
  'use strict';

  // Pseudonymes et commentaires utilisés par le mode simulation
  const USERS = ['Lua', 'Mikay', 'Tom', 'Sarah', 'Nino', 'Jade', 'Enzo', 'Lina', 'Max', 'Chloé'];
  const COMMENTS = [
    'OH ouais !', 'OH MY GOD', 'ohhh ce toboggan', 'OH le boss',
    'bonjour le live', 'c est quoi ce truc', 'OH', 'premier !', 'OHHHH',
  ];
  const GIFTS = [
    { name: 'Rose', points: 30 },
    { name: 'Licorne', points: 50 },
    { name: 'Requin en peluche', points: 100 },
  ];

  class EventManager {
    constructor(handlers) {
      this.handlers = handlers || {};
      this.simulation = false;
      this.simTimer = null;
      this.likes = 0;
      this.follows = 0;

      // Réception des événements externes (backend TikTok) via postMessage
      window.addEventListener('message', (e) => this.onMessage(e.data));

      // Connexion automatique au pont local (uniquement si la page est servie en HTTP)
      this.connectAutoSource();
    }

    // Connexion automatique au pont local Node.js via un flux SSE (/events).
    // Les événements TikTok arrivent ainsi sans aucune action manuelle.
    connectAutoSource() {
      if (!/^https?:$/.test(window.location.protocol)) return; // file:// : pas de pont
      if (typeof EventSource === 'undefined') return;
      const self = this;
      this.eventSource = new EventSource('/events');
      this.eventSource.onmessage = function (e) {
        let data;
        try { data = JSON.parse(e.data); } catch (err) { return; }
        if (!data || data.source !== 'tiktok') return;
        if (data.type === 'status') {
          if (self.handlers.onStatus) self.handlers.onStatus(data);
          return;
        }
        self.handle(data);
      };
      this.eventSource.onerror = function () {
        if (self.handlers.onStatus) self.handlers.onStatus({ status: 'bridge-offline' });
      };
    }

    onMessage(data) {
      if (!data || data.source !== 'tiktok') return;
      this.handle(data);
    }

    // Point d'entrée unique : normalise l'événement et notifie le jeu.
    // info = { kind, meters, user, ... } ; meters peut être 0 (commentaire sans « oh »)
    handle(evt) {
      const cfg = ABOY.config;
      let info = null;

      switch (evt.type) {
        case 'like':
          this.likes += 1;
          info = { kind: 'like', meters: cfg.LIKE_METERS, user: evt.user || 'Anonyme' };
          break;
        case 'follow':
          this.follows += 1;
          info = { kind: 'follow', meters: cfg.FOLLOW_METERS, user: evt.user || 'Anonyme' };
          break;
        case 'comment': {
          const text = String(evt.text || '');
          const oh = /oh/i.test(text);
          info = {
            kind: 'comment', meters: oh ? cfg.COMMENT_OH_METERS : 0,
            user: evt.user || 'Anonyme', text: text, oh: oh,
          };
          break;
        }
        case 'gift': {
          const points = Number(evt.points) || 10;
          const meters = Math.max(cfg.GIFT_MIN_METERS, Math.round(points * cfg.GIFT_METERS_PER_POINT));
          info = {
            kind: 'gift', meters: meters, user: evt.user || 'Anonyme',
            gift: evt.name || 'Cadeau', points: points,
          };
          break;
        }
        default:
          return; // type inconnu : ignoré
      }

      if (this.handlers.onEvent) this.handlers.onEvent(info);
    }

    // ---------- Mode simulation ----------
    startSimulation() {
      if (this.simTimer) return;
      this.simulation = true;
      this.scheduleNext();
    }

    stopSimulation() {
      this.simulation = false;
      if (this.simTimer) clearTimeout(this.simTimer);
      this.simTimer = null;
    }

    toggleSimulation() {
      if (this.simulation) this.stopSimulation(); else this.startSimulation();
      return this.simulation;
    }

    scheduleNext() {
      const cfg = ABOY.config;
      const delay = cfg.SIM_MIN_DELAY + Math.random() * (cfg.SIM_MAX_DELAY - cfg.SIM_MIN_DELAY);
      this.simTimer = setTimeout(() => {
        this.simulateRandom();
        this.scheduleNext();
      }, delay);
    }

    // Génère un événement aléatoire pondéré (likes fréquents, cadeaux rares)
    simulateRandom() {
      const user = USERS[Math.floor(Math.random() * USERS.length)];
      const r = Math.random();
      if (r < 0.68) {
        this.handle({ type: 'like', user: user });
      } else if (r < 0.80) {
        this.handle({ type: 'follow', user: user });
      } else if (r < 0.95) {
        this.handle({ type: 'comment', user: user, text: COMMENTS[Math.floor(Math.random() * COMMENTS.length)] });
      } else {
        const gift = GIFTS[Math.floor(Math.random() * GIFTS.length)];
        this.handle({ type: 'gift', user: user, name: gift.name, points: gift.points });
      }
    }

    reset() {
      this.likes = 0;
      this.follows = 0;
    }
  }

  ABOY.EventManager = EventManager;
})();
