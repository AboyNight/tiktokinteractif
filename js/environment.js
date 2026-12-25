// ============================================================================
// Environnement tropical : ciel, soleil, lumières, océan animé (vagues
// géométriques), nuages à dérive et îles avec palmiers.
// ============================================================================
(function () {
  'use strict';

  class Environment {
    constructor(scene) {
      this.scene = scene;
      scene.background = new THREE.Color(0x87ceeb);
      scene.fog = new THREE.Fog(0x87ceeb, 60, 320);

      // Lumières
      scene.add(new THREE.HemisphereLight(0xffffff, 0x445522, 0.9));
      const sun = new THREE.DirectionalLight(0xfff2cc, 1.1);
      sun.position.set(50, 80, 20);
      scene.add(sun);

      // Soleil visible dans le ciel
      const sunMesh = new THREE.Mesh(
        new THREE.SphereGeometry(12, 16, 12),
        new THREE.MeshBasicMaterial({ color: 0xfff3a0, fog: false })
      );
      sunMesh.position.set(180, 140, -220);
      scene.add(sunMesh);

      this.buildSea();
      this.buildClouds();
      this.buildIslands();
    }

    // Océan : plan maillé dont les sommets sont animés en vagues
    buildSea() {
      const geo = new THREE.PlaneGeometry(1200, 1200, 40, 40);
      geo.rotateX(-Math.PI / 2);
      this.seaBase = geo.attributes.position.array.slice();
      const mat = new THREE.MeshPhongMaterial({
        color: 0x1976a3, shininess: 120, specular: 0x99ccff,
      });
      this.sea = new THREE.Mesh(geo, mat);
      this.scene.add(this.sea);
    }

    buildClouds() {
      this.clouds = new THREE.Group();
      const mat = new THREE.MeshPhongMaterial({ color: 0xffffff });
      for (let i = 0; i < 10; i++) {
        const cloud = new THREE.Group();
        for (let j = 0; j < 4; j++) {
          const puff = new THREE.Mesh(new THREE.SphereGeometry(3 + Math.random() * 3, 8, 6), mat);
          puff.position.set(j * 4 - 6, Math.random() * 2, Math.random() * 3);
          puff.scale.y = 0.5;
          cloud.add(puff);
        }
        cloud.position.set(Math.random() * 400 - 100, 45 + Math.random() * 15, Math.random() * 500 - 100);
        this.clouds.add(cloud);
      }
      this.scene.add(this.clouds);
    }

    buildIslands() {
      const sandMat = new THREE.MeshPhongMaterial({ color: 0xf4d58d });
      const trunkMat = new THREE.MeshPhongMaterial({ color: 0x8d6e63 });
      const leafMat = new THREE.MeshPhongMaterial({ color: 0x2e7d32 });

      for (let i = 0; i < 6; i++) {
        const island = new THREE.Group();
        const side = Math.random() < 0.5 ? -1 : 1;
        island.position.set(side * (30 + Math.random() * 90), 0, Math.random() * 350 - 30);

        const sand = new THREE.Mesh(new THREE.CylinderGeometry(5 + Math.random() * 4, 7 + Math.random() * 4, 0.8, 12), sandMat);
        sand.position.y = 0.1;
        island.add(sand);

        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 5, 6), trunkMat);
        trunk.position.y = 2.8;
        island.add(trunk);

        for (let l = 0; l < 6; l++) {
          const leaf = new THREE.Mesh(new THREE.SphereGeometry(1.6, 8, 6), leafMat);
          const a = (l / 6) * Math.PI * 2;
          leaf.position.set(Math.cos(a) * 1.4, 5.4, Math.sin(a) * 1.4);
          leaf.scale.set(1.4, 0.25, 1.4);
          island.add(leaf);
        }
        this.scene.add(island);
      }
    }

    // time : temps écoulé ; focusZ : position z du joueur (l'océan le suit)
    update(time, dt, focusZ) {
      // Vagues de l'océan
      const pos = this.sea.geometry.attributes.position;
      const arr = pos.array;
      const base = this.seaBase;
      for (let i = 0; i < arr.length; i += 3) {
        const x = base[i], z = base[i + 2];
        arr[i + 1] = Math.sin(x * 0.08 + time * 1.4) * 0.35 + Math.cos(z * 0.06 + time * 1.1) * 0.35;
      }
      pos.needsUpdate = true;
      this.sea.geometry.computeVertexNormals();
      this.sea.position.z = focusZ;

      // Dérive lente des nuages
      this.clouds.position.x = (time * 0.5) % 400;
    }
  }

  ABOY.Environment = Environment;
})();
