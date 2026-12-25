// ============================================================================
// Requins de la piscine : construits à partir de primitives, ils nagent en
// cercle autour du point de chute. En mode « frenzy » (game over), ils
// tournent plus vite et se resserrent autour du point de splash.
// ============================================================================
(function () {
  'use strict';

  class SharkManager {
    constructor(scene, count) {
      this.group = new THREE.Group();
      scene.add(this.group);
      this.center = new THREE.Vector3();
      this.sharks = [];

      const bodyMat = new THREE.MeshPhongMaterial({ color: 0x607d8b });

      for (let i = 0; i < count; i++) {
        const mesh = new THREE.Group();

        // Corps fuselé (tête vers +Z, queue vers -Z)
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), bodyMat);
        body.scale.set(0.7, 0.6, 2.2);
        mesh.add(body);

        // Nageoire caudale
        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.7, 4), bodyMat);
        tail.position.z = -1.25;
        tail.rotation.x = Math.PI / 2;
        tail.scale.set(0.25, 1, 1);
        mesh.add(tail);

        // Nageoire dorsale
        const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 4), bodyMat);
        dorsal.position.set(0, 0.42, 0.1);
        dorsal.scale.set(0.3, 1, 1);
        mesh.add(dorsal);

        // Nageoires latérales
        const finL = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.5, 4), bodyMat);
        finL.position.set(0.35, -0.1, 0.3);
        finL.rotation.z = -1.1;
        finL.scale.set(0.3, 1, 1);
        mesh.add(finL);
        const finR = finL.clone();
        finR.position.x = -0.35;
        finR.rotation.z = 1.1;
        mesh.add(finR);

        this.group.add(mesh);
        this.sharks.push({
          mesh: mesh,
          angle: Math.random() * Math.PI * 2,
          radius: 3 + Math.random() * 5,
          speed: 0.25 + Math.random() * 0.35,
          phase: Math.random() * 6,
        });
      }
    }

    // Le « point chaud » suit le bout du toboggan
    setCenter(x, z) {
      this.center.set(x, 0, z);
    }

    update(dt, time, frenzy) {
      for (let i = 0; i < this.sharks.length; i++) {
        const s = this.sharks[i];
        s.angle += s.speed * dt * (frenzy ? 3 : 1);
        const r = frenzy ? Math.min(s.radius, 2.5) : s.radius;
        s.mesh.position.set(
          this.center.x + Math.cos(s.angle) * r,
          -0.2 + Math.sin(time * 2 + s.phase) * 0.12,
          this.center.z + Math.sin(s.angle) * r
        );
        // Orientation tangente au cercle
        s.mesh.rotation.y = -s.angle;
      }
    }
  }

  ABOY.SharkManager = SharkManager;
})();
