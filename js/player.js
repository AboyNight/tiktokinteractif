// ============================================================================
// Personnage du jeu : construit à partir de primitives Three.js (pas de modèle
// externe), assis sur le toboggan, avec animation physique (balancement,
// bras levés) puis chute avec gravity quand il atteint le bout du toboggan.
// ============================================================================
(function () {
  'use strict';

  class Player {
    // onSplash(position) est appelé quand le personnage touche l'eau
    constructor(scene, onSplash) {
      this.onSplash = onSplash;
      this.group = new THREE.Group();
      scene.add(this.group);
      this.s = 0;
      this.state = 'running'; // running | falling | splased
      this.splashed = false;
      this.fallVel = new THREE.Vector3();
      this.fallPos = new THREE.Vector3();
      this.lastTangent = new THREE.Vector3(0, 0, 1);
      this.build();
      this.reset();
    }

    // ---------- Construction du personnage ----------
    build() {
      const skin = new THREE.MeshPhongMaterial({ color: 0xc68642 });
      const shirt = new THREE.MeshPhongMaterial({ color: 0xe53935 });
      const shortsMat = new THREE.MeshPhongMaterial({ color: 0x1e88e5 });
      const capMat = new THREE.MeshPhongMaterial({ color: 0xffc107 });

      // Buste (t-shirt rouge)
      this.torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.55, 0.26), shirt);
      this.torso.position.set(0, 0.45, 0);
      this.torso.rotation.x = -0.12;
      this.group.add(this.torso);

      // Tête + casquette
      this.head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), skin);
      this.head.position.set(0, 0.92, 0.06);
      this.group.add(this.head);

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 16), capMat);
      cap.position.set(0, 1.06, 0.04);
      this.group.add(cap);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.14), capMat);
      visor.position.set(0, 1.04, 0.22);
      this.group.add(visor);

      // Short de bain
      const shorts = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.24, 0.3), shortsMat);
      shorts.position.set(0, 0.12, 0);
      this.group.add(shorts);

      // Membres : pivots pour l'animation
      this.armL = this.limb(0.26, 0.68, 0, 0.055, 0.5, skin);
      this.armR = this.limb(-0.26, 0.68, 0, 0.055, 0.5, skin);
      this.legL = this.limb(0.12, 0.05, 0.08, 0.07, 0.55, skin);
      this.legR = this.limb(-0.12, 0.05, 0.08, 0.07, 0.55, skin);
    }

    // Crée un membre articulé (cylindre dont le pivot est à l'attache)
    limb(x, y, z, radius, length, mat) {
      const pivot = new THREE.Group();
      pivot.position.set(x, y, z);
      const geo = new THREE.CylinderGeometry(radius, radius, length, 8);
      geo.translate(0, -length / 2, 0);
      pivot.add(new THREE.Mesh(geo, mat));
      this.group.add(pivot);
      return pivot;
    }

    reset() {
      this.s = 0;
      this.state = 'running';
      this.splashed = false;
      this.group.visible = true;
      this.group.rotation.set(0, 0, 0);
      this.torso.rotation.z = 0;
    }

    // ---------- Mise à jour ----------
    update(dt, time, slide, slideLength) {
      const cfg = ABOY.config;

      if (this.state === 'running') {
        this.s += cfg.PLAYER_SPEED * dt;
        const fr = slide.frame(this.s);
        this.lastTangent.copy(fr.tangent);

        // Position assise au fond du half-pipe, avec léger balancement
        this.group.position.copy(fr.pos)
          .addScaledVector(fr.up, -(cfg.SLIDE_RADIUS - 0.15))
          .addScaledVector(fr.up, Math.sin(time * 9) * 0.04);

        // Orientation : +Z local = tangente, +Y local = verticale du toboggan
        const zAxis = fr.tangent;
        const xAxis = new THREE.Vector3().crossVectors(fr.up, zAxis).normalize();
        const yAxis = new THREE.Vector3().crossVectors(zAxis, xAxis).normalize();
        const m = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);
        this.group.quaternion.setFromRotationMatrix(m);

        // Animation : bras levés qui se balancent, jambes devant, buste qui vibre
        this.armL.rotation.set(-2.4 + Math.sin(time * 7) * 0.25, 0, 0.35);
        this.armR.rotation.set(-2.4 + Math.cos(time * 7) * 0.25, 0, -0.35);
        this.legL.rotation.x = -1.35 + Math.sin(time * 9) * 0.08;
        this.legR.rotation.x = -1.35 + Math.cos(time * 9) * 0.08;
        this.torso.rotation.z = Math.sin(time * 9) * 0.05;

        // Bout du toboggan atteint sans extension suffisante -> chute
        if (this.s >= slideLength - 0.3) this.startFall();
      } else if (this.state === 'falling') {
        // Physique de chute libre
        this.fallVel.y -= cfg.GRAVITY * dt;
        this.fallPos.addScaledVector(this.fallVel, dt);
        this.group.position.copy(this.fallPos);
        this.group.rotation.x += dt * 3;
        this.group.rotation.z += dt * 2;

        // Gesticulation paniquée
        this.armL.rotation.x = -1 + Math.sin(time * 14) * 0.9;
        this.armR.rotation.x = -1 + Math.cos(time * 14) * 0.9;
        this.legL.rotation.x = -0.5 + Math.sin(time * 12) * 0.7;
        this.legR.rotation.x = -0.5 + Math.cos(time * 12) * 0.7;

        if (this.fallPos.y <= 0.35 && !this.splashed) {
          this.splashed = true;
          this.state = 'splased';
          if (this.onSplash) this.onSplash(this.fallPos.clone());
        }
      } else if (this.state === 'splased') {
        // Le personnage coule doucement
        this.group.position.y -= dt * 0.6;
        if (this.group.position.y < -2) this.group.visible = false;
      }
    }

    startFall() {
      this.state = 'falling';
      this.fallPos.copy(this.group.position);
      this.fallVel.copy(this.lastTangent).multiplyScalar(ABOY.config.PLAYER_SPEED);
      this.fallVel.y += 2; // Petit élan vers le haut au départ
    }
  }

  ABOY.Player = Player;
})();
