// ============================================================================
// Toboggan aquatique géant à génération dynamique.
//
// La ligne centrale du toboggan est une fonction mathématique de la distance s :
//   x(s) = 6·sin(0.045·s)                       (sinuosité latérale)
//   y(s) = 10 + waves                           (hauteur au-dessus de l'océan)
//   z(s) = s                                    (avancement)
// Le mesh (half-pipe ouvert) n'est reconstruit que sur la portion visible :
// [joueur - 12 m, min(fin du toboggan, joueur + 110 m)].
// ============================================================================
(function () {
  'use strict';

  const UP = new THREE.Vector3(0, 1, 0);
  const PHI_MAX = Math.PI * 115 / 180; // Ouverture du half-pipe (> 180° au total)

  class Slide {
    constructor(scene) {
      this.group = new THREE.Group();
      scene.add(this.group);
      this.mesh = null;
      this.waterMesh = null;
      this.lastBuildS = -999;
      this.lastBuildL = -999;
      this.lastBuildTime = -999;
    }

    // Position du centre du toboggan à la distance s
    center(s, target) {
      const t = target || new THREE.Vector3();
      return t.set(
        6 * Math.sin(s * 0.045),
        10 + 2.5 * Math.sin(s * 0.07) + 1.2 * Math.sin(s * 0.19 + 1.3),
        s
      );
    }

    // Repère local (position, tangente, latéral, verticale) à la distance s
    frame(s) {
      const p0 = this.center(s - 0.05);
      const p1 = this.center(s + 0.05);
      const tangent = p1.clone().sub(p0).normalize();
      const side = new THREE.Vector3().crossVectors(tangent, UP).normalize();
      const up = new THREE.Vector3().crossVectors(side, tangent).normalize();
      return { pos: this.center(s), tangent: tangent, side: side, up: up };
    }

    // Reconstruction conditionnelle de la portion visible
    update(playerS, slideLength, time) {
      const moved = Math.abs(playerS - this.lastBuildS) > 3;
      const grew = Math.abs(slideLength - this.lastBuildL) > 0.01;
      // Les extensions de toboggan sont rebuildées au maximum 5 fois/seconde
      if (moved || (grew && time - this.lastBuildTime > 0.2)) {
        this.rebuild(playerS, slideLength, time);
      }
    }

    clear() {
      if (this.mesh) {
        this.group.remove(this.mesh);
        this.mesh.geometry.dispose();
        this.mesh.material.dispose();
        this.mesh = null;
      }
      if (this.waterMesh) {
        this.group.remove(this.waterMesh);
        this.waterMesh.geometry.dispose();
        this.waterMesh.material.dispose();
        this.waterMesh = null;
      }
    }

    rebuild(playerS, slideLength, time) {
      const cfg = ABOY.config;
      this.clear();
      this.lastBuildS = playerS;
      this.lastBuildL = slideLength;
      this.lastBuildTime = time;

      const start = Math.max(0, playerS - cfg.LOOK_BEHIND);
      const end = Math.min(slideLength, playerS + cfg.LOOK_AHEAD);
      if (end - start < 0.5) return;

      const R = cfg.SLIDE_RADIUS;
      const P = 9; // Points de la section en U
      const rings = Math.max(2, Math.ceil((end - start) / cfg.SLIDE_STEP) + 1);

      // ---------- Structure du toboggan (half-pipe coloré) ----------
      const positions = new Float32Array(rings * P * 3);
      const colors = new Float32Array(rings * P * 3);
      const indices = [];
      const color = new THREE.Color();
      const v = new THREE.Vector3();

      for (let i = 0; i < rings; i++) {
        const s = start + (end - start) * (i / (rings - 1));
        const fr = this.frame(s);
        color.setHSL((s * 0.015) % 1, 0.85, 0.55); // Arc-en-ciel le long du toboggan
        for (let j = 0; j < P; j++) {
          const phi = -PHI_MAX + (2 * PHI_MAX) * (j / (P - 1));
          v.copy(fr.pos)
            .addScaledVector(fr.side, Math.sin(phi) * R)
            .addScaledVector(fr.up, -Math.cos(phi) * R);
          const idx = (i * P + j) * 3;
          positions[idx] = v.x; positions[idx + 1] = v.y; positions[idx + 2] = v.z;
          colors[idx] = color.r; colors[idx + 1] = color.g; colors[idx + 2] = color.b;
        }
      }
      for (let i = 0; i < rings - 1; i++) {
        for (let j = 0; j < P - 1; j++) {
          const a = i * P + j, b = a + 1, c = a + P, d = c + 1;
          indices.push(a, c, b, b, c, d);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      const mat = new THREE.MeshPhongMaterial({
        vertexColors: true, side: THREE.DoubleSide, shininess: 80, specular: 0x444444,
      });
      this.mesh = new THREE.Mesh(geo, mat);
      this.group.add(this.mesh);

      // ---------- Filet d'eau qui coule dans le toboggan ----------
      const PW = 7, PHI_W = Math.PI * 75 / 180, RW = R - 0.12;
      const wPos = new Float32Array(rings * PW * 3);
      const wIndices = [];

      for (let i = 0; i < rings; i++) {
        const s = start + (end - start) * (i / (rings - 1));
        const fr = this.frame(s);
        for (let j = 0; j < PW; j++) {
          const phi = -PHI_W + (2 * PHI_W) * (j / (PW - 1));
          v.copy(fr.pos)
            .addScaledVector(fr.side, Math.sin(phi) * RW)
            .addScaledVector(fr.up, -Math.cos(phi) * RW);
          const idx = (i * PW + j) * 3;
          wPos[idx] = v.x; wPos[idx + 1] = v.y; wPos[idx + 2] = v.z;
        }
      }
      for (let i = 0; i < rings - 1; i++) {
        for (let j = 0; j < PW - 1; j++) {
          const a = i * PW + j, b = a + 1, c = a + PW, d = c + 1;
          wIndices.push(a, c, b, b, c, d);
        }
      }

      const wGeo = new THREE.BufferGeometry();
      wGeo.setAttribute('position', new THREE.Float32BufferAttribute(wPos, 3));
      wGeo.setIndex(wIndices);
      wGeo.computeVertexNormals();
      const wMat = new THREE.MeshPhongMaterial({
        color: 0x2196f3, transparent: true, opacity: 0.5,
        shininess: 150, specular: 0xffffff, side: THREE.DoubleSide, depthWrite: false,
      });
      this.waterMesh = new THREE.Mesh(wGeo, wMat);
      this.group.add(this.waterMesh);
    }
  }

  ABOY.Slide = Slide;
})();
