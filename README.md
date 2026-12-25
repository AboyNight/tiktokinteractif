# ABOYNIGHT : INFINITE SLIDE 🛝🦈

Jeu interactif 3D **100 % automatique** pour les lives TikTok du compte **@AboyNight**.
Un personnage descend un gigantesque toboggan aquatique généré progressivement.
**Chaque interaction TikTok allonge le toboggan automatiquement**, sans rien toucher
à la main. S'il n'y a plus assez d'interactions, le personnage atteint le bout du
toboggan et tombe dans une piscine remplie de requins.

## Comment ça marche

```
Live TikTok @AboyNight
        │  (bibliothèque tiktok-live-connector, API non officielle)
        ▼
bridge/server.js  (votre PC, Node.js)
        │  flux SSE http://localhost:3000/events
        ▼
Jeu dans Chrome (http://localhost:3000)
        │  capture fenêtre
        ▼
TikTok Live Studio → votre live
```

| Interaction TikTok | Effet automatique sur le toboggan |
|---|---|
| 👍 Like | +1 m par like (quantité respectée) |
| ✅ Nouvel abonnement / follow | +10 m |
| 💬 Commentaire contenant « oh » | +5 m |
| 🎁 Cadeau | Flash écran + longueur proportionnelle (0,5 m par diamant, × répétitions, min 5 m) |

Les interactions sont **cumulatives**.

## Installation (Windows)

### 1. Prérequis

- **[Node.js ≥ 20](https://nodejs.org/)** (version LTS) — cochez « Add to PATH » pendant l'installation
- Votre live TikTok doit être **public**

### 2. Installer les dépendances

Ouvrez un terminal dans le dossier du jeu (celui qui contient `package.json`) :

```bat
npm install
```

### 3. Lancer le pont automatique

```bat
npm start
```

Le terminal affiche :

```
🛝 ABOYNIGHT : INFINITE SLIDE — pont local
   Jeu disponible : http://localhost:3000
   Live écouté     : @AboyNight
```

Le pont se reconnecte tout seul toutes les 15 s si la connexion TikTok tombe
(ou si le live n'est pas en cours : il réessaiera jusqu'à ce que vous soyez en live).

### 4. Ouvrir le jeu

Dans **Chrome** ou **Edge**, ouvrez :

```
http://localhost:3000
```

L'indicateur en bas à gauche doit passer au vert : **🎥 LIVE CONNECTÉ @AboyNight**.

### 5. TikTok Live Studio

Ajoutez une source **« Capture moniteur » / Monitor Capture** et sélectionnez la
**fenêtre du navigateur** où le jeu est affiché (idéalement en plein écran, F11).

## Commandes utiles

```bat
npm start                          :: pont auto sur @AboyNight, port 3000
node bridge/server.js Pseudo 8080  :: autre live / autre port
npm run start:sim                  :: serveur seul, SANS TikTok (pour tester)
```

Dans le jeu :

- **S** : active/désactive le mode simulation (événements aléatoires)
- **R** : recommence une partie après une chute
- `http://localhost:3000?sim=1` : simulation activée au démarrage

## Interface (HUD)

- Compteurs de likes et d'abonnements
- Longueur totale du toboggan et distance restante
- Temps de survie
- Flux des derniers événements TikTok (avec pseudos réels !)
- Barre de progression
- Indicateur de connexion au live TikTok (bas à gauche)
- Écran de game over avec statistiques et bouton Rejouer

## Personnalisation

- Longueurs, vitesse, gravité : `js/config.js`
- Live écouté : argument du pont (`node bridge/server.js AnotherUser`) ou
  constante `UNIQUE_ID` dans `bridge/server.js`

## Architecture

```
index.html                 Page du jeu + HUD
css/style.css              Styles de l'interface
js/config.js               Configuration centralisée
js/events.js               Événements TikTok : pont auto (SSE) + postMessage + simulation
js/slide.js                Toboggan à génération dynamique (half-pipe)
js/player.js               Personnage, animation et physique de chute
js/environment.js          Océan animé, ciel, îles tropicales, nuages
js/sharks.js               Requins animés
js/ui.js                   HUD, flux d'événements, statut TikTok, game over
js/main.js                 Boucle de jeu, caméra cinématique, états
bridge/server.js           Pont local : serveur HTTP + écoute TikTok LIVE + flux SSE
vendor/three.min.js        Three.js r128 (local, hors ligne)
integration/               Pupitre de contrôle manuel (alternative postMessage)
package.json               Dépendances du pont (tiktok-live-connector)
slide.html                 Slide de présentation du jeu pour vos lives
```

## Slide de présentation

Ouvrez `slide.html` dans Chrome (plein écran, F11) pour afficher les règles du
jeu à l'écran : utile en intro de live ou en arrière-plan. Capturez la fenêtre
dans TikTok Live Studio comme pour le jeu.

## ⚠️ Avertissements

- La connexion TikTok utilise une **API non officielle** (`tiktok-live-connector`) :
  elle peut cesser de fonctionner sans prévenir. Utilisation à vos risques,
  au regard des conditions d'utilisation de TikTok.
- Aucun identifiant ni cookie TikTok n'est requis pour écouter un live public.
- Le pont ne fait que **lire** les événements : il n'envoie aucun message sur
  votre compte.
