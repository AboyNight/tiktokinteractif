// ============================================================================
// Point d'entrée du jeu : initialise le renderer, orchestre la boucle de
// jeu, la caméra cinématique, les événements et les transitions d'état.
//
// États : running -> falling -> splased -> gameover (via callback onSplash)
// Contrôles : S = mode simulation, R = recommencer
// API backend TikTok : window.ABOYNIGHT.handleEvent({ source:'tiktok', ... })
// ============================================================================
(function () {
  'use strict';

  const config = ABOY.config;

  class Game {
    constructor() {
      // ---------- Renderer / scène / caméra ----------
      this.renderer = new THREE.WebGLRenderer({ antialias: true });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.renderer.outputEncoding = THREE.sRGBEncoding;
      document.getElementById('app').appendChild(this.renderer.domElement);

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 700);

      // ---------- Modules du jeu ----------
      this.env = new ABOY.Environment(this.scene);
      this.slide = new ABOY.Slide(this.scene);
      this.sharks = new ABOY.SharkManager(this.scene, 6);
      this.ui = new ABOY.UI();
      this.player = new ABOY.Player(this.scene, (pos) => this.onSplash(pos));
      this.events = new ABOY.EventManager({
        onEvent: (info) => this.onEvent(info),
        onStatus: (status) => this.ui.setTikTokStatus(status),
      });

      // ---------- État de partie ----------
      this.effects = [];       // Effets temporaires (anneau de splash)
      this.state = 'running';
      this.slideLength = config.START_LENGTH;
      this.survival = 0;
      this.cameraSnap = true;
      this.clock = new THREE.Clock();

      // ---------- Entrées ----------
      window.addEventListener('resize', () => this.onResize());
      window.addEventListener('keydown', (e) => this.onKey(e));
      document.getElementById('restart-btn').addEventListener('click', () => this.restart());

      // API d'intégration pour le backend TikTok
      window.ABOYNIGHT = {
        handleEvent: (evt) => this.events.handle(evt),
        toggleSimulation: () => this.ui.setSim(this.events.toggleSimulation()),
        isSimulation: () => this.events.simulation,
      };

      // Mode simulation activable via l'URL : index.html?sim=1
      if (/[?&]sim=1/.test(window.location.search)) {
        this.events.startSimulation();
        this.ui.setSim(true);
      }

      this.animate = this.animate.bind(this);
      this.animate();
    }

    // ---------- Événements TikTok ----------
    onEvent(info) {
      this.ui.addEvent(info);
      if (this.state !== 'running') return; // Plus d'extension après la chute
      this.slideLength += info.meters;      // Interactions cumulatives
      if (info.kind === 'gift') this.ui.flash();
    }

    // ---------- Chute dans la piscine à requins ----------
    onSplash(pos) {
      this.state = 'gameover';
      this.spawnSplashRing(pos);
      this.ui.showGameOver({
        likes: this.events.likes,
        follows: this.events.follows,
        length: this.slideLength,
        time: this.survival,
      });
    }

    spawnSplashRing(pos) {
      const geo = new THREE.RingGeometry(0.5, 0.9, 32);
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: 0.9, side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(pos.x, 0.06, pos.z);
      this.scene.add(mesh);
      this.effects.push({ mesh: mesh, life: 1 });
    }

    updateEffects(dt) {
      for (let i = this.effects.length - 1; i >= 0; i--) {
        const fx = this.effects[i];
        fx.life -= dt * 0.6;
        fx.mesh.scale.addScalar(dt * 6);
        fx.mesh.material.opacity = Math.max(0, fx.life);
        if (fx.life <= 0) {
          this.scene.remove(fx.mesh);
          fx.mesh.geometry.dispose();
          fx.mesh.material.dispose();
          this.effects.splice(i, 1);
        }
      }
    }

    // ---------- Caméra cinématique ----------
    updateCamera(dt) {
      const p = this.player.group.position;
      let desired, look;

      if (this.player.state === 'running') {
        const fr = this.slide.frame(Math.max(0, this.player.s));
        desired = fr.pos.clone().addScaledVector(fr.tangent, -7).addScaledVector(fr.up, 3.2);
        look = p.clone().addScaledVector(fr.tangent, 4);
        look.y += 0.8;
      } else {
        desired = p.clone().addScaledVector(this.player.lastTangent, -7);
        desired.y += 3;
        look = p.clone();
      }

      if (this.cameraSnap) {
        this.camera.position.copy(desired);
        this.cameraSnap = false;
      } else {
        // Lissage indépendants du framerate
        this.camera.position.lerp(desired, 1 - Math.pow(0.001, dt));
      }
      this.camera.lookAt(look);
    }

    // ---------- Boucle principale ----------
    animate() {
      requestAnimationFrame(this.animate);
      const dt = Math.min(this.clock.getDelta(), 0.05);
      const time = this.clock.elapsedTime;

      if (this.state === 'running') this.survival += dt;

      this.player.update(dt, time, this.slide, this.slideLength);
      this.slide.update(this.player.s, this.slideLength, time);
      if (this.slide.waterMesh) {
        // Scintillement de l'eau dans le toboggan
        this.slide.waterMesh.material.opacity = 0.45 + 0.1 * Math.sin(time * 3);
      }

      // La piscine à requins suit le bout du toboggan
      const endPos = this.slide.center(this.slideLength);
      this.sharks.setCenter(endPos.x, this.slideLength + 5);
      this.sharks.update(dt, time, this.state === 'gameover');

      this.env.update(time, dt, this.player.group.position.z);
      this.updateCamera(dt);
      this.updateEffects(dt);

      this.ui.update({
        likes: this.events.likes,
        follows: this.events.follows,
        length: this.slideLength,
        remaining: Math.max(0, this.slideLength - this.player.s),
        time: this.survival,
        progress: Math.min(1, this.player.s / this.slideLength),
      });

      this.renderer.render(this.scene, this.camera);
    }

    // ---------- Entrées clavier / resize ----------
    onKey(e) {
      if (e.code === 'KeyS') this.ui.setSim(this.events.toggleSimulation());
      if (e.code === 'KeyR') this.restart();
    }

    onResize() {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    restart() {
      this.state = 'running';
      this.slideLength = config.START_LENGTH;
      this.survival = 0;
      this.player.reset();
      this.events.reset();
      this.cameraSnap = true;
      this.ui.hideGameOver();

      for (const fx of this.effects) {
        this.scene.remove(fx.mesh);
        fx.mesh.geometry.dispose();
        fx.mesh.material.dispose();
      }
      this.effects = [];
    }
  }

  window.addEventListener('load', () => { new Game(); });
})();
