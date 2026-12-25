# ABOYNIGHT : INFINITE SLIDE 🛝🦈

Jeu interactif 3D pour les lives TikTok du compte **@AboyNight**.
Un personnage descend un gigantesque toboggan aquatique généré progressivement.
Chaque interaction TikTok allonge le toboggan ; s'il n'y a plus assez d'interactions,
le personnage atteint le bout du toboggan et tombe dans une piscine remplie de requins.

## Concept & règles

| Interaction TikTok | Effet sur le toboggan |
|---|---|
| 👍 Like | +1 m |
| ✅ Nouvel abonnement | +10 m |
| 💬 Commentaire contenant « oh » | +5 m |
| 🎁 Cadeau | Événement spécial (flash écran) + longueur proportionnelle aux points (0,5 m/point, min 5 m) |

Les interactions sont **cumulatives**. Le personnage avance automatiquement ;
lorsqu'il rattrape le bout du toboggan généré, il tombe à l'eau et les requins
se jetent sur lui (**game over**).

## Interface (HUD)

- Compteur total de likes et d'abonnements
- Longueur totale du toboggan et distance restante
- Temps de survie
- Flux des derniers événements TikTok
- Barre de progression
- Écran de game over avec statistiques et bouton Rejouer

## Lancement

Ouvrez `index.html` dans un navigateur recent (Chrome/Edge) via un petit serveur
statique, par exemple :

```bash
# depuis la racine du dépôt
python3 -m http.server 8080
# puis http://localhost:8080/index.html?sim=1
```

- `?sim=1` active le **mode simulation** au démarrage (événements aléatoires).
- Touche **S** : active/désactive la simulation à tout moment.
- Touche **R** : recommence une partie.

## Utilisation dans OBS

1. Dans OBS, ajoutez une source **Navigateur**.
2. URL : `http://localhost:8080/index.html` (ou `?sim=1` pour tester).
3. Cochez « Contrôler l'actualisation » si besoin ; le jeu est en plein écran
   et fonctionne en capture de fenêtre ou de navigateur.

> Recommandé : OBS 28+ (WebGL bien supporté). Three.js est embarqué en local
> (`vendor/three.min.js`), aucune connexion internet n'est requise.

## Brancher vos événements TikTok

Le jeu expose deux APIs d'ingestion d'événements :

1. **`postMessage`** : envoyez à la fenêtre du jeu
   ```js
   gameWindow.postMessage({ source: 'tiktok', type: 'like', user: 'Lua' }, '*');
   ```
2. **Appel direct** : `window.ABOYNIGHT.handleEvent({ type: 'like', user: 'Lua' })`

Formats acceptés :

```js
{ source: 'tiktok', type: 'like',    user: 'Lua' }
{ source: 'tiktok', type: 'follow',  user: 'Lua' }
{ source: 'tiktok', type: 'comment', user: 'Lua', text: 'OH ouais !' }
{ source: 'tiktok', type: 'gift',    user: 'Lua', name: 'Rose', points: 30 }
```

TikTok LIVE n'exposant pas de webhooks publics, le connecteur doit être assuré
par **votre backend** (votre bot qui écoute le live et transmet les événements
au jeu). Un **pupitre de contrôle manuel** est fourni dans
`integration/example-integration.html` pour tester en live sans backend :
servez le dépôt en statique et ouvrez `/integration/example-integration.html`.

## Personnalisation

Tous les réglages sont dans `js/config.js` : vitesse du personnage, longueurs
ajoutées par événement, gravité, délais de simulation, etc.

## Architecture

```
index.html                 Page du jeu + HUD
css/style.css              Styles de l'interface
js/config.js               Configuration centralisée
js/events.js               Événements TikTok + mode simulation
js/slide.js                Toboggan à génération dynamique (half-pipe)
js/player.js               Personnage, animation et physique de chute
js/environment.js          Océan animé, ciel, île tropicales, nuages
js/sharks.js               Requins animés
js/ui.js                   HUD, flux d'événements, game over
js/main.js                 Boucle de jeu, caméra cinématique, états
vendor/three.min.js        Three.js r128 (local, hors ligne)
integration/               Pupitre de contrôle (exemple postMessage)
```
