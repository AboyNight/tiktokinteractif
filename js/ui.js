// ============================================================================
// Interface (HUD) : compteurs, temps de survie, barre de progression,
// flux des derniers événements TikTok, flash cadeaux et écran de game over.
// ============================================================================
(function () {
  'use strict';

  const ICONS = { like: '👍', follow: '✅', comment: '💬', gift: '🎁' };

  class UI {
    constructor() {
      this.el = {
        likes: document.getElementById('stat-likes'),
        follows: document.getElementById('stat-follows'),
        length: document.getElementById('stat-length'),
        remaining: document.getElementById('stat-remaining'),
        time: document.getElementById('stat-time'),
        timer: document.getElementById('timer'),
        progress: document.getElementById('progress-bar'),
        feed: document.getElementById('feed'),
        sim: document.getElementById('sim-indicator'),
        tiktok: document.getElementById('tiktok-status'),
        flash: document.getElementById('flash'),
        gameover: document.getElementById('gameover'),
        goStats: document.getElementById('go-stats'),
      };
    }

    // Mise à jour permanente des compteurs (appelée à chaque frame)
    update(state) {
      this.el.likes.textContent = state.likes;
      this.el.follows.textContent = state.follows;
      this.el.length.textContent = Math.round(state.length) + ' m';
      this.el.remaining.textContent = Math.round(state.remaining) + ' m';
      this.el.time.textContent = state.time.toFixed(1).replace('.', ',') + ' s';
      this.el.timer.textContent = this.formatTime(state.time);
      this.el.progress.style.width = (state.progress * 100).toFixed(1) + '%';
    }

    formatTime(t) {
      const min = Math.floor(t / 60);
      const sec = Math.floor(t % 60);
      return String(min).padStart(2, '0') + ':' + String(sec).padStart(2, '0');
    }

    // Ajoute une entrée au flux des événements (texte via textContent : anti-XSS)
    addEvent(info) {
      const item = document.createElement('div');
      item.className = 'feed-item kind-' + info.kind;

      const icon = document.createElement('span');
      icon.className = 'icon';
      icon.textContent = ICONS[info.kind] || '•';

      const txt = document.createElement('span');
      txt.className = 'txt';
      txt.textContent = this.eventLabel(info);

      item.appendChild(icon);
      item.appendChild(txt);
      this.el.feed.prepend(item);

      // Nettoyage : limite le nombre d'entrées et fait disparaître les vieilles
      while (this.el.feed.children.length > ABOY.config.MAX_FEED_ITEMS) {
        this.el.feed.removeChild(this.el.feed.lastChild);
      }
      setTimeout(() => {
        item.classList.add('fading');
        setTimeout(() => { if (item.parentNode) item.parentNode.removeChild(item); }, 900);
      }, 6000);
    }

    eventLabel(info) {
      switch (info.kind) {
        case 'like': return info.user + ' a liké · +' + info.meters + ' m';
        case 'follow': return info.user + " s'est abonné ! · +" + info.meters + ' m';
        case 'comment':
          return info.user + ' : « ' + info.text + ' »' + (info.oh ? ' · +' + info.meters + ' m' : '');
        case 'gift':
          return info.user + ' a envoyé « ' + info.gift + ' » · +' + info.meters + ' m';
        default: return '';
      }
    }

    // Flash plein écran pour un cadeau
    flash() {
      const f = this.el.flash;
      f.classList.remove('active');
      void f.offsetWidth; // Redémarre l'animation CSS
      f.classList.add('active');
    }

    setSim(on) {
      this.el.sim.textContent = 'SIMULATION : ' + (on ? 'ON' : 'OFF');
      this.el.sim.classList.toggle('on', on);
    }

    // Indicateur d'état de la connexion automatique au live TikTok
    setTikTokStatus(status) {
      const labels = {
        connecting: 'connexion au live…',
        connected: 'LIVE CONNECTÉ',
        disconnected: 'déconnecté, reconnexion…',
        offline: 'live hors ligne, reconnexion…',
        error: 'erreur de connexion, reconnexion…',
        simulation: 'mode simulation',
        'bridge-offline': 'pont local inaccessible',
      };
      const el = this.el.tiktok;
      let text = '🎥 ' + (labels[status.status] || status.status);
      if (status.uniqueId && status.status !== 'bridge-offline' && status.status !== 'simulation') {
        text += ' @' + status.uniqueId;
      }
      el.textContent = text;
      el.className = 'status-' + status.status;
    }

    showGameOver(stats) {
      this.el.goStats.innerHTML = '';
      const items = [
        ['👍 Likes', stats.likes],
        ['✅ Abonnements', stats.follows],
        ['🛝 Toboggan', Math.round(stats.length) + ' m'],
        ['⏱ Survie', stats.time.toFixed(1).replace('.', ',') + ' s'],
      ];
      for (const it of items) {
        const div = document.createElement('div');
        div.className = 'go-stat';
        div.textContent = it[0];
        const b = document.createElement('b');
        b.textContent = it[1];
        div.appendChild(b);
        this.el.goStats.appendChild(div);
      }
      this.el.gameover.classList.remove('hidden');
    }

    hideGameOver() {
      this.el.gameover.classList.add('hidden');
    }
  }

  ABOY.UI = UI;
})();
