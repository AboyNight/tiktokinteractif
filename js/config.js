// ============================================================================
// AboyNight : Infinite Slide — Configuration globale du jeu
// Tous les réglages de gameplay sont centralisés ici.
// ============================================================================
window.ABOY = window.ABOY || {};

ABOY.config = {
  START_LENGTH: 30,              // Longueur initiale du toboggan (mètres)
  PLAYER_SPEED: 7,               // Vitesse de descente du personnage (m/s)
  SLIDE_RADIUS: 1.6,             // Rayon du half-pipe du toboggan (mètres)
  SLIDE_STEP: 0.7,               // Pas d'échantillonnage de la géométrie (mètres)
  LOOK_AHEAD: 110,               // Longueur générée devant le joueur (mètres)
  LOOK_BEHIND: 12,               // Longueur générée derrière le joueur (mètres)
  GRAVITY: 9.8,                  // Gravité pendant la chute (m/s²)

  // Événements TikTok : longueurs ajoutées au toboggan
  LIKE_METERS: 1,                // +1 m par like
  FOLLOW_METERS: 10,             // +10 m par nouvel abonnement
  COMMENT_OH_METERS: 5,          // +5 m par commentaire contenant « oh »
  GIFT_METERS_PER_POINT: 0.5,    // Cadeau : 0,5 m par point
  GIFT_MIN_METERS: 5,            // Minimum garanti pour un cadeau

  // Mode simulation
  SIM_MIN_DELAY: 1200,           // Délai min entre 2 événements simulés (ms)
  SIM_MAX_DELAY: 4000,           // Délai max entre 2 événements simulés (ms)

  MAX_FEED_ITEMS: 6,             // Nombre d'événements visibles dans le flux
};
