import * as THREE from "three";

export class Cup3D {
  constructor(scene) {
    this.scene = scene;
    // Place cup cleanly on the RIGHT side of counter — never blocking the customer on the left!
    this.homePos = new THREE.Vector3(0.52, 0.92, 0.82);

    this.fill = 0;
    this.pouring = false;
    this.overflowed = false;
    this.onOverflow = null;

    this.foamTargetScale = 0.001;
    this.foamCurrentScale = 0.001;
    this.strawVisible = false;
    this.strawY = 2.4;

    this.shakeTimer = 0;
    this.isServing = false;
    this.serveState = "idle"; // idle | moving | sipping | returning
    this.serveTimer = 0;
    this.serveTarget = new THREE.Vector3(0, 1.85, -0.42);
    this.onServeResult = null;

    this.fallingToppings = [];
    this.iceCubes = [];
    this.spillDrops = [];
    this.decoMeshes = [];
    this.iceCount = -1;
    this.steamPuffs = [];

    // Shared geometries/materials for clean reuse
    this.shared = {
      sphereGeo: new THREE.SphereGeometry(0.052, 12, 12),
      cubeGeo: new THREE.BoxGeometry(0.085, 0.085, 0.085),
      iceGeo: new THREE.BoxGeometry(0.135, 0.135, 0.135),
      iceMat: new THREE.MeshPhysicalMaterial({
        color: 0xe6f7ff,
        transparent: true,
        opacity: 0.65,
        roughness: 0.06,
      }),
      dropGeo: new THREE.SphereGeometry(0.035, 8, 8),
      starGeo: new THREE.OctahedronGeometry(0.042),
      candyGeo: new THREE.CylinderGeometry(0.018, 0.018, 0.09, 8),
      heartSphereGeo: new THREE.SphereGeometry(0.028, 8, 8),
    };

    this._buildCup();
    this._buildPitcher();
  }

  _buildCup() {
    this.group = new THREE.Group();
    this.group.position.copy(this.homePos);
    this.group.scale.setScalar(0.84);

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.36,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 1,
      side: THREE.DoubleSide,
    });

    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.25, 0.94, 24, 1, true),
      glassMat
    );
    body.position.y = 0.47;
    body.castShadow = true;
    this.group.add(body);

    const bottom = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.25, 0.03, 24),
      glassMat
    );
    bottom.position.y = 0.015;
    this.group.add(bottom);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.024, 10, 28),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.94;
    this.group.add(rim);

    // Golden target line at 85% fill
    this.targetRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.348, 0.012, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0xffd166 })
    );
    this.targetRing.rotation.x = Math.PI / 2;
    this.targetRing.position.y = 0.03 + 0.72 * 0.85;
    this.group.add(this.targetRing);

    // Rising liquid
    const liqGeo = new THREE.CylinderGeometry(0.31, 0.23, 0.72, 24);
    liqGeo.translate(0, 0.36, 0);
    this.liquidMat = new THREE.MeshStandardMaterial({
      color: 0xd9a074,
      roughness: 0.25,
      transparent: true,
      opacity: 0.92,
    });
    this.liquidMesh = new THREE.Mesh(liqGeo, this.liquidMat);
    this.liquidMesh.position.y = 0.03;
    this.liquidMesh.scale.y = 0.001;
    this.group.add(this.liquidMesh);

    // Shake dome lid
    this.lidMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.365, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.52,
        roughness: 0.1,
      })
    );
    this.lidMesh.position.y = 0.94;
    this.lidMesh.visible = false;
    this.group.add(this.lidMesh);

    // Foam cloud group
    this.foamGroup = new THREE.Group();
    this.foamGroup.position.y = 0.78;
    this.foamMat = new THREE.MeshStandardMaterial({ color: 0xfff3c4, roughness: 0.85 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 14), this.foamMat);
      puff.position.set(Math.cos(a) * 0.19, 0, Math.sin(a) * 0.19);
      this.foamGroup.add(puff);
    }
    const centerPuff = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 14), this.foamMat);
    centerPuff.position.y = 0.06;
    this.foamGroup.add(centerPuff);
    this.foamGroup.scale.setScalar(0.001);
    this.group.add(this.foamGroup);

    // Love crown for Topping 'Hết Dỗi'
    this.loveCrown = new THREE.Group();
    this.loveCrown.position.y = 0.98;
    const loveMat = new THREE.MeshStandardMaterial({
      color: 0xff4d6d,
      emissive: 0xff4d6d,
      emissiveIntensity: 0.45,
    });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const h = new THREE.Mesh(this.shared.starGeo, loveMat);
      h.position.set(Math.cos(a) * 0.17, 0.05, Math.sin(a) * 0.17);
      this.loveCrown.add(h);
    }
    this.loveCrown.visible = false;
    this.group.add(this.loveCrown);

    // Deco container (sprinkles on top)
    this.decoGroup = new THREE.Group();
    this.group.add(this.decoGroup);

    // Straw
    this.strawMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.038, 0.038, 1.25, 14),
      new THREE.MeshStandardMaterial({ color: 0xff5c8a, roughness: 0.4 })
    );
    this.strawMesh.position.set(0.08, 2.4, 0);
    this.strawMesh.rotation.z = -0.12;
    this.strawMesh.visible = false;
    this.group.add(this.strawMesh);

    this.toppingGroup = new THREE.Group();
    this.group.add(this.toppingGroup);

    this.iceGroup = new THREE.Group();
    this.group.add(this.iceGroup);

    // 3D Curved Sticker Label wrapped on front of cup
    this.stickerCanvas = document.createElement("canvas");
    this.stickerCanvas.width = 256;
    this.stickerCanvas.height = 112;
    this.stickerTex = new THREE.CanvasTexture(this.stickerCanvas);
    this.stickerTex.colorSpace = THREE.SRGBColorSpace;
    this.stickerMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.328, 0.292, 0.27, 24, 1, true, -0.78, 1.56),
      new THREE.MeshBasicMaterial({ map: this.stickerTex, transparent: true })
    );
    this.stickerMesh.position.y = 0.48;
    this.stickerMesh.visible = false;
    this.group.add(this.stickerMesh);

    // 3D Warm Steam Puffs (shown when drink is hot: Không đá!)
    this.steamGroup = new THREE.Group();
    const steamGeo = new THREE.SphereGeometry(0.085, 10, 10);
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const puff = new THREE.Mesh(steamGeo, mat);
      this.steamGroup.add(puff);
      this.steamPuffs.push({
        mesh: puff,
        phase: i / 6,
        xOff: (Math.random() - 0.5) * 0.22,
        zOff: (Math.random() - 0.5) * 0.16,
      });
    }
    this.group.add(this.steamGroup);

    this.scene.add(this.group);
  }

  _buildPitcher() {
    this.pitcherGroup = new THREE.Group();
    this.pitcherGroup.position.set(1.9, 2.2, 0.82);
    this.pitcherGroup.visible = false;

    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.25, 0.48, 18),
      new THREE.MeshStandardMaterial({ color: 0xfff8f0, roughness: 0.3 })
    );
    this.pitcherGroup.add(body);

    const handle = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.032, 8, 16, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0xe84a5f })
    );
    handle.position.set(0.22, 0, 0);
    handle.rotation.z = -Math.PI / 2;
    this.pitcherGroup.add(handle);

    this.scene.add(this.pitcherGroup);

    this.pourStreamMat = new THREE.MeshBasicMaterial({
      color: 0xd9a074,
      transparent: true,
      opacity: 0.88,
    });
    this.pourStream = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.04, 1.05, 12),
      this.pourStreamMat
    );
    this.pourStream.position.set(0.58, 1.56, 0.82);
    this.pourStream.visible = false;
    this.scene.add(this.pourStream);
  }

  reset() {
    this.fill = 0;
    this.pouring = false;
    this.overflowed = false;
    this.liquidMesh.scale.y = 0.001;
    this.foamTargetScale = 0.001;
    this.foamCurrentScale = 0.001;
    this.foamGroup.scale.setScalar(0.001);
    this.targetRing.visible = true;
    this.loveCrown.visible = false;
    this.lidMesh.visible = false;
    this.strawVisible = false;
    this.strawMesh.visible = false;
    this.stickerMesh.visible = false;
    this.pitcherGroup.visible = false;
    this.pourStream.visible = false;
    this.pitcherGroup.position.set(1.6, 2.3, 0.72);
    this.pitcherGroup.rotation.z = 0;

    this._clearGroup(this.toppingGroup, false);
    this.fallingToppings = [];
    this._clearGroup(this.iceGroup, false);
    this.iceCubes = [];
    this.iceCount = -1;
    this.steamPuffs.forEach((p) => { p.mesh.material.opacity = 0; });
    this._clearGroup(this.decoGroup, false);
    this.decoMeshes = [];

    this.group.position.copy(this.homePos);
    this.group.rotation.set(0, 0, 0);
    this.isServing = false;
    this.serveState = "idle";
  }

  _clearGroup(grp, disposeGeo = false) {
    while (grp.children.length) {
      const c = grp.children[0];
      grp.remove(c);
      if (disposeGeo && c.geometry) c.geometry.dispose();
    }
  }

  setBase(colorHex) {
    this.liquidMat.color.setHex(colorHex);
    this.pourStreamMat.color.setHex(colorHex);
    this.fill = 0;
    this.overflowed = false;
    this.liquidMesh.scale.y = 0.001;
  }

  startPour() {
    if (this.fill >= 1) return;
    this.pouring = true;
    this.pitcherGroup.visible = true;
  }

  stopPour() {
    this.pouring = false;
    this.pourStream.visible = false;
    this.pitcherGroup.visible = false;
    this.pitcherGroup.position.set(1.6, 2.3, 0.72);
    this.pitcherGroup.rotation.z = 0;
  }

  getFill() {
    return this.fill;
  }

  setIce(count) {
    this.iceCount = count;
    this._clearGroup(this.iceGroup, false);
    this.iceCubes = [];
    for (let i = 0; i < count; i++) {
      const cube = new THREE.Mesh(this.shared.iceGeo, this.shared.iceMat);
      const a = (i / Math.max(1, count)) * Math.PI * 2 + 0.4;
      const rad = count === 2 ? 0.1 : 0.13;
      cube.position.set(Math.cos(a) * rad, 0.55, Math.sin(a) * rad);
      cube.rotation.set(Math.random(), Math.random(), Math.random());
      this.iceGroup.add(cube);
      this.iceCubes.push(cube);
    }
  }

  showLid(visible) {
    this.lidMesh.visible = visible;
  }

  shakeKick() {
    this.shakeTimer = 0.4;
  }

  setTopping(toppingObj) {
    this._clearGroup(this.toppingGroup, false);
    this.fallingToppings = [];
    if (!toppingObj) return;

    const geo = toppingObj.shape === "cube" ? this.shared.cubeGeo : this.shared.sphereGeo;
    const mat = new THREE.MeshStandardMaterial({ color: toppingObj.color, roughness: 0.35 });

    for (let i = 0; i < 16; i++) {
      const mesh = new THREE.Mesh(geo, mat);
      const angle = (i / 16) * Math.PI * 2 + Math.random() * 0.4;
      const rad = 0.04 + Math.random() * 0.15;
      const targetY = 0.07 + Math.floor(i / 8) * 0.085;
      mesh.position.set(Math.cos(angle) * rad, 1.35 + i * 0.055, Math.sin(angle) * rad);
      mesh.rotation.set(Math.random(), Math.random(), 0);
      this.toppingGroup.add(mesh);
      this.fallingToppings.push({ mesh, vy: 0, targetY });
    }
  }

  setFoam(colorHex, isLove = false) {
    if (!colorHex) {
      this.foamTargetScale = 0.001;
      this.loveCrown.visible = false;
      this.targetRing.visible = true;
      return;
    }
    this.foamMat.color.setHex(colorHex);
    this.foamTargetScale = 1.0;
    this.loveCrown.visible = isLove;
    this.targetRing.visible = false;
    const topY = 0.03 + 0.72 * Math.max(0.35, this.fill) + 0.02;
    this.foamGroup.position.y = topY;
    this.loveCrown.position.y = topY + 0.18;
  }

  setDeco(decoObj) {
    this._clearGroup(this.decoGroup, false);
    this.decoMeshes = [];
    if (!decoObj || !decoObj.color) return;

    const topY =
      0.03 +
      0.72 * Math.max(0.35, this.fill) +
      (this.foamTargetScale > 0.5 ? 0.14 : 0.03);

    const redMat = new THREE.MeshStandardMaterial({ color: decoObj.color, roughness: 0.35 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + Math.random() * 0.3;
      const r = 0.04 + Math.random() * 0.2;
      let mesh;
      if (decoObj.id === "star") {
        mesh = new THREE.Mesh(this.shared.starGeo, redMat);
      } else if (decoObj.id === "candy") {
        mesh = new THREE.Mesh(this.shared.candyGeo, i % 2 === 0 ? redMat : whiteMat);
        mesh.rotation.set(Math.random() * 2, Math.random() * 2, Math.random() * 2);
      } else {
        // heart: pair of pink spheres
        mesh = new THREE.Group();
        const s1 = new THREE.Mesh(this.shared.heartSphereGeo, redMat);
        const s2 = new THREE.Mesh(this.shared.heartSphereGeo, redMat);
        s1.position.x = -0.018;
        s2.position.x = 0.018;
        mesh.add(s1, s2);
      }
      mesh.position.set(Math.cos(a) * r, topY, Math.sin(a) * r);
      this.decoGroup.add(mesh);
      this.decoMeshes.push(mesh);
    }
  }

  setSticker(text) {
    if (!text) {
      this.stickerMesh.visible = false;
      return;
    }
    const ctx = this.stickerCanvas.getContext("2d");
    ctx.clearRect(0, 0, 256, 112);
    ctx.fillStyle = "rgba(255, 250, 252, 0.94)";
    ctx.strokeStyle = "#ff5c8a";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(10, 12, 236, 88, 22);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#c93349";
    ctx.font = "bold 28px Quicksand, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 128, 57);
    this.stickerTex.needsUpdate = true;
    this.stickerMesh.visible = true;
  }

  _spawnSpillDrops() {
    const mat = new THREE.MeshBasicMaterial({ color: this.liquidMat.color.getHex() });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const m = new THREE.Mesh(this.shared.dropGeo, mat);
      m.position.set(
        this.homePos.x + Math.cos(a) * 0.37,
        this.homePos.y + 0.94,
        this.homePos.z + Math.sin(a) * 0.37
      );
      this.scene.add(m);
      this.spillDrops.push({
        mesh: m,
        vx: Math.cos(a) * 0.55,
        vy: 0.35 + Math.random() * 0.35,
        vz: Math.sin(a) * 0.55,
        life: 0.85,
      });
    }
  }

  serveTo(targetPos, onResult) {
    if (this.isServing) return;
    this.isServing = true;
    this.serveState = "moving";
    this.serveTimer = 0;
    this.serveTarget.copy(targetPos);
    this.onServeResult = onResult;
    this.lidMesh.visible = false;
    this.strawVisible = true;
    this.strawMesh.visible = true;
    this.strawY = 1.5;
  }

  update(dt, t) {
    // 1. Pouring logic
    if (this.pouring) {
      this.pitcherGroup.position.lerp(new THREE.Vector3(1.02, 2.1, 0.82), dt * 9);
      this.pitcherGroup.rotation.z = THREE.MathUtils.lerp(this.pitcherGroup.rotation.z, 0.78, dt * 9);
      this.pourStream.visible = true;
      this.fill = Math.min(1, this.fill + 0.42 * dt);
      if (this.fill >= 1) {
        this.fill = 1;
        this.overflowed = true;
        this.stopPour();
        this._spawnSpillDrops();
        if (this.onOverflow) this.onOverflow();
      }
    }

    // Smooth liquid scale
    const targetScale = Math.max(0.001, this.fill);
    this.liquidMesh.scale.y = THREE.MathUtils.lerp(this.liquidMesh.scale.y, targetScale, dt * 12);

    // Ice cubes bob at water surface
    const surfaceY = 0.03 + 0.72 * Math.max(0.15, this.fill) - 0.05;
    this.iceCubes.forEach((c, i) => {
      c.position.y = surfaceY + Math.sin(t * 3 + i * 1.9) * 0.022;
      c.rotation.y += dt * 0.45;
    });

    // Foam & love crown
    this.foamCurrentScale = THREE.MathUtils.lerp(this.foamCurrentScale, this.foamTargetScale, dt * 8);
    this.foamGroup.scale.setScalar(this.foamCurrentScale);
    if (this.loveCrown.visible) this.loveCrown.rotation.y += dt * 2.2;

    // Straw slide-in
    if (this.strawVisible) {
      this.strawY = THREE.MathUtils.lerp(this.strawY, 0.72, dt * 9);
      this.strawMesh.position.y = this.strawY;
    }

    // Topping gravity
    for (const item of this.fallingToppings) {
      if (item.mesh.position.y > item.targetY) {
        item.vy -= 9.5 * dt;
        item.mesh.position.y += item.vy * dt;
        if (item.mesh.position.y <= item.targetY) {
          item.mesh.position.y = item.targetY;
          item.vy = -item.vy * 0.25;
        }
      }
    }

    // Warm rising 3D steam puffs when drink is hot (Không đá) & poured
    const showSteam = this.iceCount === 0 && this.fill > 0.2;
    for (const sp of this.steamPuffs) {
      if (!showSteam) {
        sp.mesh.material.opacity = 0;
        continue;
      }
      sp.phase = (sp.phase + dt * 0.42) % 1;
      const p = sp.phase;
      sp.mesh.position.set(
        sp.xOff + Math.sin(t * 2.2 + p * 6) * 0.06,
        0.96 + p * 0.72,
        sp.zOff + Math.cos(t * 1.8 + p * 5) * 0.04
      );
      sp.mesh.scale.setScalar(0.55 + p * 0.95);
      sp.mesh.material.opacity = Math.sin(p * Math.PI) * 0.36;
    }

    // Spill droplets
    for (let i = this.spillDrops.length - 1; i >= 0; i--) {
      const d = this.spillDrops[i];
      d.life -= dt;
      d.vy -= 4.5 * dt;
      d.mesh.position.x += d.vx * dt;
      d.mesh.position.y += d.vy * dt;
      d.mesh.position.z += d.vz * dt;
      if (d.life <= 0) {
        this.scene.remove(d.mesh);
        this.spillDrops.splice(i, 1);
      }
    }

    // Shake animation
    if (this.shakeTimer > 0 && !this.isServing) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const decay = this.shakeTimer / 0.4;
      this.group.position.x = this.homePos.x + Math.sin(t * 55) * 0.08 * decay;
      this.group.rotation.z = Math.sin(t * 55) * 0.16 * decay;
    } else if (!this.isServing) {
      this.group.position.x = THREE.MathUtils.lerp(this.group.position.x, this.homePos.x, dt * 10);
      this.group.rotation.z = THREE.MathUtils.lerp(this.group.rotation.z, 0, dt * 10);
    }

    // Serve animation
    if (this.isServing) {
      this.serveTimer += dt;
      if (this.serveState === "moving") {
        this.group.position.lerp(this.serveTarget, dt * 6);
        if (this.serveTimer > 0.55) {
          this.serveState = "sipping";
          this.serveTimer = 0;
        }
      } else if (this.serveState === "sipping") {
        this.group.rotation.x = THREE.MathUtils.lerp(this.group.rotation.x, -0.35, dt * 6);
        if (this.serveTimer > 0.75) {
          this.serveState = "returning";
          this.serveTimer = 0;
          if (this.onServeResult) {
            const cb = this.onServeResult;
            this.onServeResult = null;
            cb();
          }
        }
      } else if (this.serveState === "returning") {
        this.group.position.lerp(this.homePos, dt * 6);
        this.group.rotation.x = THREE.MathUtils.lerp(this.group.rotation.x, 0, dt * 6);
        if (this.serveTimer > 0.6) {
          this.isServing = false;
          this.serveState = "idle";
          this.group.position.copy(this.homePos);
          this.group.rotation.set(0, 0, 0);
        }
      }
    }
  }
}
