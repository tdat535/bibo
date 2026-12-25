import * as THREE from "three";
import { Cup3D } from "./Cup3D.js";
import { Customer3D } from "./Customer3D.js";

export class CafeScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.clock = new THREE.Clock();
    this.targetPanX = 0;
    this.currentPanX = 0;
    this.cameraMode = "default"; // default | pour | serve | celebrate
    this.baseCamZ = 4.9;
    this.baseLookY = 1.55;

    this.customer = null;
    this.floatingParticles = [];
    this.decorMap = new Map();
    this.decorAnims = [];
    this.extraBulbs = [];
    this.sleepingCatMesh = null;

    this.celebrateTimer = 0;
    this.celebrateBurstAcc = 0;
    this.feverMode = false;
    this.onTapObject = null;
    this.raycaster = new THREE.Raycaster();
    this.pointerNdc = new THREE.Vector2();
    this.snowmanBounce = 0;
    this.catBounce = 0;

    this._initRenderer();
    this._initLights();
    this._buildEnvironment();
    this._buildSnowfall();

    this.cup = new Cup3D(this.scene);

    this._bindTouchPan();
    this.handleResize();
    window.addEventListener("resize", () => this.handleResize());
    this._animate();
  }

  _initRenderer() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1c2848);
    this.scene.fog = new THREE.FogExp2(0x233054, 0.032);

    this.camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 60);
    this.camera.position.set(0, 2.55, 4.9);
    this.camera.lookAt(0, 1.55, -0.35);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.24;
  }

  _initLights() {
    // Warm creamy pastel ambient so characters glow like Japanese clay figures (no grey muddy shadows!)
    this.scene.add(new THREE.HemisphereLight(0xfff5ea, 0xffd6e0, 1.35));

    const key = new THREE.DirectionalLight(0xfff6e8, 1.45);
    key.position.set(2.5, 5.2, 4.8);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 18;
    key.shadow.bias = -0.001;
    this.scene.add(key);

    // Soft rose-gold front fill light so faces & cup look bright and dreamy
    const frontFill = new THREE.DirectionalLight(0xffe0eb, 0.65);
    frontFill.position.set(-2.5, 2.8, 4.0);
    this.scene.add(frontFill);

    // Warm fairy-light rim
    const warmRim = new THREE.PointLight(0xffcf87, 1.5, 11);
    warmRim.position.set(-1.8, 3.3, -1.2);
    this.scene.add(warmRim);

    this.candleLight = new THREE.PointLight(0xffb36b, 1.25, 5.5);
    this.candleLight.position.set(-0.98, 1.38, 0.72);
    this.scene.add(this.candleLight);

    const cupLight = new THREE.PointLight(0xffd6e5, 0.9, 5);
    cupLight.position.set(0.5, 2.2, 2.4);
    this.scene.add(cupLight);
  }

  _createWoodTexture() {
    const cv = document.createElement("canvas");
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext("2d");
    // Bright warm Nordic maple/peach oak wood
    ctx.fillStyle = "#e6be9a";
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 8) {
      ctx.fillStyle = y % 16 === 0 ? "rgba(180, 120, 80, 0.12)" : "rgba(255, 245, 235, 0.18)";
      ctx.fillRect(0, y, 256, 4);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 2);
    return tex;
  }

  _createWallpaperTexture() {
    const cv = document.createElement("canvas");
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext("2d");
    // Soft warm latte-blush café wallpaper instead of dark muddy brown
    ctx.fillStyle = "#8a5a68";
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 32) {
      ctx.fillStyle = "rgba(255, 236, 240, 0.14)";
      ctx.fillRect(x, 0, 14, 256);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 2);
    return tex;
  }

  _buildEnvironment() {
    const woodMat = new THREE.MeshStandardMaterial({
      map: this._createWoodTexture(),
      roughness: 0.62,
      metalness: 0.05,
    });

    // Extra wide wooden countertop for landscape phones
    const counter = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.9, 2.6), woodMat);
    counter.position.set(0, 0.45, 0.55);
    counter.receiveShadow = true;
    counter.castShadow = true;
    this.scene.add(counter);

    // Warm cream trim strip along counter front edge
    const trimEdge = new THREE.Mesh(
      new THREE.BoxGeometry(14.5, 0.06, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xffe8d6, roughness: 0.5 })
    );
    trimEdge.position.set(0, 0.88, 1.85);
    this.scene.add(trimEdge);

    // Cute Circular Pastel Lace Coaster directly under cup on right side!
    const coasterOuter = new THREE.Mesh(
      new THREE.CylinderGeometry(0.52, 0.54, 0.024, 32),
      new THREE.MeshStandardMaterial({ color: 0xfff8f2, roughness: 0.9 })
    );
    coasterOuter.position.set(0.52, 0.912, 0.82);
    coasterOuter.receiveShadow = true;
    this.scene.add(coasterOuter);

    const coasterInner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.028, 32),
      new THREE.MeshStandardMaterial({ color: 0xffb3c6, roughness: 0.85 })
    );
    coasterInner.position.set(0.52, 0.916, 0.82);
    coasterInner.receiveShadow = true;
    this.scene.add(coasterInner);

    // Cozy striped wallpaper back walls framing window
    const wallMat = new THREE.MeshStandardMaterial({
      map: this._createWallpaperTexture(),
      roughness: 0.85,
    });
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(8.0, 5.4, 0.4), wallMat);
    leftWall.position.set(-6.1, 2.6, -2.5);
    this.scene.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(8.0, 5.4, 0.4), wallMat);
    rightWall.position.set(6.1, 2.6, -2.5);
    this.scene.add(rightWall);

    const topWall = new THREE.Mesh(new THREE.BoxGeometry(18.0, 1.5, 0.4), wallMat);
    topWall.position.set(0, 4.5, -2.5);
    this.scene.add(topWall);

    // Cute Lush 3D Christmas Wreath hanging on center window mullion (fluffy pine puffs + bow tails!)
    const wreath = new THREE.Group();
    wreath.position.set(0.0, 2.55, -2.28);
    const pineDark = new THREE.MeshStandardMaterial({ color: 0x1e5631, roughness: 0.85 });
    const pineLight = new THREE.MeshStandardMaterial({ color: 0x2d7a4d, roughness: 0.82 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(0.115 + (i % 2) * 0.02, 10, 10),
        i % 2 === 0 ? pineDark : pineLight
      );
      puff.position.set(Math.cos(a) * 0.31, Math.sin(a) * 0.31, (i % 2) * 0.02);
      wreath.add(puff);
    }
    const bowMat = new THREE.MeshStandardMaterial({ color: 0xe84a5f, roughness: 0.5 });
    const bowCenter = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), bowMat);
    bowCenter.position.set(0, -0.31, 0.11);
    wreath.add(bowCenter);
    [-1, 1].forEach((s) => {
      const loop = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), bowMat);
      loop.scale.set(1.3, 0.75, 0.5);
      loop.position.set(s * 0.12, -0.3, 0.1);
      loop.rotation.z = s * 0.25;
      wreath.add(loop);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.22, 0.03), bowMat);
      tail.position.set(s * 0.07, -0.45, 0.09);
      tail.rotation.z = s * 0.22;
      wreath.add(tail);
    });
    const orbCols = [0xffd166, 0xff5c77, 0xffe8a3, 0xff5c77, 0xffd166, 0xffe8a3];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const col = orbCols[i];
      const b = new THREE.Mesh(
        new THREE.SphereGeometry(0.048, 10, 10),
        new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.45, roughness: 0.25 })
      );
      b.position.set(Math.cos(a) * 0.31, Math.sin(a) * 0.31, 0.11);
      wreath.add(b);
    }
    this.scene.add(wreath);

    // Cute 3D Chalkboard Café Sign on Left Counter (inside portrait frame!)
    const signGroup = new THREE.Group();
    signGroup.position.set(-0.92, 1.22, 0.28);
    signGroup.rotation.y = 0.35;
    const signFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.66, 0.05),
      new THREE.MeshStandardMaterial({ color: 0x7f4f24, roughness: 0.7 })
    );
    signGroup.add(signFrame);
    const signCv = document.createElement("canvas");
    signCv.width = 256;
    signCv.height = 256;
    const sctx = signCv.getContext("2d");
    sctx.fillStyle = "#263238";
    sctx.fillRect(0, 0, 256, 256);
    sctx.strokeStyle = "#ffe8a3";
    sctx.lineWidth = 8;
    sctx.strokeRect(14, 14, 228, 228);
    sctx.fillStyle = "#ff9ebb";
    sctx.font = "bold 36px sans-serif";
    sctx.textAlign = "center";
    sctx.fillText("BOBA", 128, 86);
    sctx.fillStyle = "#ffe8a3";
    sctx.fillText("NOEL 🎄", 128, 140);
    sctx.fillStyle = "#ffffff";
    sctx.font = "bold 24px sans-serif";
    sctx.fillText("100% Ngọt 💖", 128, 198);
    const signFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.48, 0.54),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(signCv) })
    );
    signFace.position.z = 0.028;
    signGroup.add(signFace);
    this.scene.add(signGroup);

    // Cute Stack of Pastel Takeaway Cups on Far Right Counter
    const cupStack = new THREE.Group();
    cupStack.position.set(1.88, 0.9, 0.25);
    const pastelCols = [0xffcad4, 0xfff3d6, 0xd8f3dc];
    pastelCols.forEach((c, i) => {
      const m = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.11, 0.26, 16),
        new THREE.MeshStandardMaterial({ color: c, roughness: 0.4 })
      );
      m.position.y = 0.13 + i * 0.09;
      m.castShadow = true;
      cupStack.add(m);
    });
    this.scene.add(cupStack);

    // Window wooden mullions
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x6f422b, roughness: 0.7 });
    const sill = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.16, 0.48), frameMat);
    sill.position.set(0, 1.12, -2.45);
    this.scene.add(sill);

    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.7, 0.14), frameMat);
    vBar.position.set(0, 2.5, -2.45);
    this.scene.add(vBar);

    const hBar = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.1, 0.14), frameMat);
    hBar.position.set(0, 2.55, -2.45);
    this.scene.add(hBar);

    // Outdoor Christmas Tree
    const outTree = new THREE.Group();
    outTree.position.set(-1.3, 0.7, -4.6);
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.22, 0.7, 10),
      new THREE.MeshStandardMaterial({ color: 0x5c3a21 })
    );
    trunk.position.y = 0.35;
    outTree.add(trunk);

    const pineMat = new THREE.MeshStandardMaterial({ color: 0x22573f, roughness: 0.85 });
    [
      [1.15, 1.2, 1.2],
      [0.9, 1.05, 1.9],
      [0.62, 0.9, 2.5],
    ].forEach(([r, h, y]) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 14), pineMat);
      cone.position.y = y;
      outTree.add(cone);
    });

    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18),
      new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xffb703, emissiveIntensity: 1.5 })
    );
    star.position.y = 3.05;
    outTree.add(star);
    this.scene.add(outTree);

    // Fairy lights
    this.fairyBulbs = [];
    const bulbColors = [0xffd166, 0xff758f, 0x80ed99, 0xa2d2ff];
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      const x = -2.0 + t * 4.0;
      const y = 3.62 - Math.sin(t * Math.PI) * 0.35;
      const col = bulbColors[i % bulbColors.length];
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.065, 12, 12),
        new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.4 })
      );
      bulb.position.set(x, y, -2.22);
      this.scene.add(bulb);
      this.fairyBulbs.push(bulb);
    }

    // Candle on left counter (inside portrait frame!)
    const candleBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.12, 0.26, 16),
      new THREE.MeshStandardMaterial({ color: 0xfff5e4, roughness: 0.5 })
    );
    candleBody.position.set(-0.98, 1.03, 0.72);
    candleBody.castShadow = true;
    this.scene.add(candleBody);

    this.candleFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.045, 0.12, 10),
      new THREE.MeshBasicMaterial({ color: 0xffcf56 })
    );
    this.candleFlame.position.set(-0.98, 1.22, 0.72);
    this.scene.add(this.candleFlame);

    // Mini countertop tree
    const miniTree = new THREE.Group();
    miniTree.position.set(-1.65, 0.9, 0.15);
    const mt1 = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.55, 12), pineMat);
    mt1.position.y = 0.28;
    mt1.castShadow = true;
    miniTree.add(mt1);
    const mt2 = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 12), pineMat);
    mt2.position.y = 0.56;
    miniTree.add(mt2);
    const mStar = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.06),
      new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xffbe0b, emissiveIntensity: 1.2 })
    );
    mStar.position.y = 0.8;
    miniTree.add(mStar);
    this.scene.add(miniTree);

    // Counter Polaroid Frame
    this._buildCounterPolaroid();
  }

  _buildCounterPolaroid() {
    // Hang the 3D Polaroid cleanly in the open upper-right space above the cup (zero overlap!)
    const group = new THREE.Group();
    group.position.set(0.76, 2.24, -1.25);
    group.rotation.y = -0.18;
    group.rotation.z = 0.05;

    // Cute hanging string & wooden clothespin at top
    const pin = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.14, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xd8a26a, roughness: 0.75 })
    );
    pin.position.set(0, 0.42, 0.02);
    group.add(pin);

    const backing = new THREE.Mesh(
      new THREE.BoxGeometry(0.74, 0.84, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xfffaf5, roughness: 0.7 })
    );
    backing.castShadow = true;
    group.add(backing);

    this.photoPlaneMat = new THREE.MeshStandardMaterial({ color: 0xffe3ec, roughness: 0.5 });
    const photoPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), this.photoPlaneMat);
    photoPlane.position.set(0, 0.06, 0.023);
    group.add(photoPlane);

    const heartDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xff5c8a, emissive: 0xff5c8a, emissiveIntensity: 0.35 })
    );
    heartDot.position.set(0.29, 0.36, 0.03);
    group.add(heartDot);

    // Subtle twinkling golden sparkles framing the couple's 3D Polaroid
    this.polaroidSparkles = [];
    const spMat = new THREE.MeshBasicMaterial({ color: 0xffe8a3 });
    [
      [-0.42, 0.34, 0.05],
      [0.42, -0.26, 0.05],
      [-0.4, -0.34, 0.05],
      [0.4, 0.42, 0.05],
    ].forEach(([sx, sy, sz]) => {
      const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.042), spMat);
      sp.position.set(sx, sy, sz);
      group.add(sp);
      this.polaroidSparkles.push(sp);
    });

    group.traverse((o) => { o.userData.tapRole = "polaroid"; });
    this.scene.add(group);
    this.setCounterPhoto(null);
  }

  setCounterPhoto(imgUrl) {
    if (!imgUrl) {
      const cv = document.createElement("canvas");
      cv.width = 256;
      cv.height = 256;
      const ctx = cv.getContext("2d");
      const grad = ctx.createLinearGradient(0, 0, 256, 256);
      grad.addColorStop(0, "#ffe3ec");
      grad.addColorStop(1, "#fff3d6");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);
      ctx.font = "96px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("💑", 128, 112);
      ctx.fillStyle = "#c9384a";
      ctx.font = "bold 24px sans-serif";
      ctx.fillText("Ảnh 2 đứa 💖", 128, 206);
      this.photoPlaneMat.map = new THREE.CanvasTexture(cv);
      this.photoPlaneMat.color.setHex(0xffffff);
      this.photoPlaneMat.needsUpdate = true;
      return;
    }

    const loader = new THREE.TextureLoader();
    loader.load(imgUrl, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      this.photoPlaneMat.map = tex;
      this.photoPlaneMat.color.setHex(0xffffff);
      this.photoPlaneMat.needsUpdate = true;
    });
  }

  _buildSnowfall() {
    const count = 240;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 9;
      pos[i * 3 + 1] = Math.random() * 5.5 + 0.5;
      pos[i * 3 + 2] = -2.8 - Math.random() * 4.5;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.08, transparent: true, opacity: 0.85 });
    this.snowPoints = new THREE.Points(geo, mat);
    this.scene.add(this.snowPoints);
  }

  /* =========================================================
     PUBLIC API
     ========================================================= */
  spawnCustomer(type) {
    if (this.customer) {
      this.customer.dispose();
      this.customer = null;
    }
    this.customer = new Customer3D(this.scene, type);
    return this.customer;
  }

  setCameraMode(mode) {
    this.cameraMode = mode;
  }

  burstHearts(x, y, z, count = 18) {
    const colors = [0xff5c8a, 0xffd166, 0xff9ebb, 0xffffff];
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.06),
        new THREE.MeshBasicMaterial({ color: colors[i % colors.length] })
      );
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      this.floatingParticles.push({
        mesh,
        vx: (Math.random() - 0.5) * 2.4,
        vy: 1.4 + Math.random() * 1.8,
        vz: (Math.random() - 0.5) * 2.0,
        life: 1.0,
      });
    }
  }

  addDecor(id, { animate = false } = {}) {
    if (this.decorMap.has(id)) return;
    let group = null;

    if (id === "snowman") {
      group = new THREE.Group();
      group.position.set(-0.46, 0.9, 0.92);
      const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, emissive: 0xfff5f8, emissiveIntensity: 0.14 });
      const coal = new THREE.MeshStandardMaterial({ color: 0x2b1e24, roughness: 0.3 });
      const blush = new THREE.MeshStandardMaterial({ color: 0xff9ebb, roughness: 0.8 });
      const redMat = new THREE.MeshStandardMaterial({ color: 0xe84a5f, roughness: 0.7 });
      const wood = new THREE.MeshStandardMaterial({ color: 0x7f4f24, roughness: 0.85 });

      const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 18), white);
      b1.position.y = 0.14;
      const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.115, 18, 18), white);
      b2.position.y = 0.36;

      // Coal eyes + rosy cheeks + belly buttons
      [-1, 1].forEach((s) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), coal);
        eye.position.set(s * 0.042, 0.385, 0.105);
        group.add(eye);
        const ck = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), blush);
        ck.scale.set(1.2, 0.7, 0.5);
        ck.position.set(s * 0.068, 0.355, 0.092);
        group.add(ck);
        // Little wooden twig arms
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.16, 6), wood);
        arm.position.set(s * 0.17, 0.2, 0.02);
        arm.rotation.z = -s * 1.1;
        group.add(arm);
      });
      [0.19, 0.12].forEach((by) => {
        const btn = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 8), coal);
        btn.position.set(0, by, 0.155);
        group.add(btn);
      });

      // Carrot nose
      const nose = new THREE.Mesh(
        new THREE.ConeGeometry(0.024, 0.1, 8),
        new THREE.MeshStandardMaterial({ color: 0xff8c00 })
      );
      nose.rotation.x = Math.PI / 2;
      nose.position.set(0, 0.36, 0.135);

      // Scarf + dangling tail
      const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.028, 8, 16), redMat);
      scarf.rotation.x = Math.PI / 2;
      scarf.position.y = 0.27;
      const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.11, 0.02), redMat);
      scarfTail.position.set(0.075, 0.21, 0.1);
      scarfTail.rotation.z = -0.18;

      // Cute Black Top Hat with red ribbon
      const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.02, 16), coal);
      hatBrim.position.y = 0.46;
      const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.085, 0.12, 16), coal);
      hatTop.position.y = 0.53;
      const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.028, 16), redMat);
      hatBand.position.y = 0.485;

      group.add(b1, b2, nose, scarf, scarfTail, hatBrim, hatTop, hatBand);
      group.traverse((o) => { o.userData.tapRole = "snowman"; });
      this.snowmanGroup = group;
    } else if (id === "giftPile") {
      group = new THREE.Group();
      group.position.set(0.84, 1.18, -1.9);
      const boxes = [
        [0, 0.16, 0, 0.34, 0.32, 0.34, 0xe84a5f, 0xffd166],
        [-0.28, 0.12, 0.08, 0.24, 0.24, 0.24, 0x52b788, 0xfff3d6],
        [0.05, 0.43, 0, 0.22, 0.22, 0.22, 0xffb3c6, 0xe84a5f],
      ];
      boxes.forEach(([x, y, z, w, h, d, col, ribCol]) => {
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(w, h, d),
          new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 })
        );
        m.position.set(x, y, z);
        group.add(m);
        const rMat = new THREE.MeshStandardMaterial({ color: ribCol, roughness: 0.4 });
        const rx = new THREE.Mesh(new THREE.BoxGeometry(w + 0.018, h + 0.015, 0.045), rMat);
        rx.position.set(x, y, z);
        const rz = new THREE.Mesh(new THREE.BoxGeometry(0.045, h + 0.015, d + 0.018), rMat);
        rz.position.set(x, y, z);
        group.add(rx, rz);
        // Cute 3D bow loops on top
        [-1, 1].forEach((s) => {
          const bow = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.016, 8, 12), rMat);
          bow.position.set(x + s * 0.042, y + h / 2 + 0.032, z);
          bow.rotation.y = s * 0.4;
          group.add(bow);
        });
      });
    } else if (id === "sleepingCat") {
      group = new THREE.Group();
      group.position.set(-0.04, 0.9, 1.02);

      // Soft pastel pink round cushion underneath!
      const cushion = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.26, 0.055, 22),
        new THREE.MeshStandardMaterial({ color: 0xffb3c6, roughness: 0.9 })
      );
      cushion.position.y = 0.028;
      group.add(cushion);

      const catMat = new THREE.MeshStandardMaterial({ color: 0xfff8f0, roughness: 0.78, emissive: 0xfff8f0, emissiveIntensity: 0.14 });
      const spotMat = new THREE.MeshStandardMaterial({ color: 0xf4a261, roughness: 0.8 });
      const pinkMat = new THREE.MeshStandardMaterial({ color: 0xff9ebb, roughness: 0.8 });

      const body = new THREE.Mesh(new THREE.SphereGeometry(0.155, 18, 16), catMat);
      body.scale.set(1.22, 0.68, 0.92);
      body.position.set(0.03, 0.13, 0);

      // Cute caramel calico spot on back
      const spot = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), spotMat);
      spot.scale.set(1.2, 0.55, 0.9);
      spot.position.set(0.08, 0.19, -0.02);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), catMat);
      head.scale.set(1.08, 0.95, 1);
      head.position.set(-0.12, 0.17, 0.05);

      // Painted peaceful sleeping face ("u ω u" + blush)
      const fCv = document.createElement("canvas");
      fCv.width = 128;
      fCv.height = 96;
      const fctx = fCv.getContext("2d");
      fctx.fillStyle = "rgba(255,140,170,0.65)";
      fctx.beginPath();
      fctx.arc(28, 60, 12, 0, Math.PI * 2);
      fctx.arc(100, 60, 12, 0, Math.PI * 2);
      fctx.fill();
      fctx.strokeStyle = "#4a2838";
      fctx.lineWidth = 5;
      fctx.lineCap = "round";
      fctx.beginPath();
      fctx.arc(40, 48, 11, 0.15 * Math.PI, 0.85 * Math.PI);
      fctx.stroke();
      fctx.beginPath();
      fctx.arc(88, 48, 11, 0.15 * Math.PI, 0.85 * Math.PI);
      fctx.stroke();
      fctx.beginPath();
      fctx.arc(64, 62, 6, 0.1 * Math.PI, 0.9 * Math.PI);
      fctx.stroke();
      const faceMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.16, 0.12),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(fCv), transparent: true })
      );
      faceMesh.position.set(-0.12, 0.16, 0.16);
      group.add(faceMesh);

      // Cute ears with pink inner triangles
      [-1, 1].forEach((s) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.085, 4), s === 1 ? spotMat : catMat);
        ear.position.set(-0.12 + s * 0.06, 0.27, 0.05);
        ear.rotation.z = -s * 0.2;
        group.add(ear);
        const inn = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.05, 4), pinkMat);
        inn.position.set(-0.12 + s * 0.06, 0.265, 0.068);
        inn.rotation.z = -s * 0.2;
        group.add(inn);
      });

      // Red collar + gold bell + curled tail
      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(0.095, 0.018, 8, 16),
        new THREE.MeshStandardMaterial({ color: 0xe84a5f })
      );
      collar.position.set(-0.04, 0.15, 0.04);
      collar.rotation.y = Math.PI / 2;
      const tail = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.024, 8, 16, Math.PI), spotMat);
      tail.rotation.x = Math.PI / 2;
      tail.position.set(0.08, 0.09, 0.08);

      group.add(body, spot, head, collar, tail);
      group.traverse((o) => { o.userData.tapRole = "sleepingCat"; });
      this.sleepingCatMesh = body;
      this.sleepingCatGroup = group;
    } else if (id === "bigTree") {
      group = new THREE.Group();
      group.position.set(-1.12, 0.35, -1.65);
      const pineMat = new THREE.MeshStandardMaterial({ color: 0x1e5631, roughness: 0.82 });
      const snowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, emissive: 0xffffff, emissiveIntensity: 0.15 });
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.18, 0.5, 10),
        new THREE.MeshStandardMaterial({ color: 0x6b3e26 })
      );
      trunk.position.y = 0.25;
      group.add(trunk);
      [
        [0.72, 0.95, 0.9],
        [0.54, 0.82, 1.48],
        [0.36, 0.68, 1.98],
      ].forEach(([r, h, y]) => {
        const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 16), pineMat);
        c.position.y = y;
        group.add(c);
        // Snow-frosted trim ring along each tier
        const snowTrim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.95, 0.04, 8, 22), snowMat);
        snowTrim.rotation.x = Math.PI / 2;
        snowTrim.position.y = y - h / 2 + 0.04;
        group.add(snowTrim);
      });
      // Bright Golden Star on top!
      const topStar = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.16),
        new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xffb703, emissiveIntensity: 1.4 })
      );
      topStar.position.y = 2.42;
      group.add(topStar);

      const colors = [0xff5c8a, 0xffd166, 0x80ed99, 0xa2d2ff];
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 5;
        const y = 0.66 + i * 0.115;
        const r = 0.64 - i * 0.036;
        const col = colors[i % colors.length];
        const b = new THREE.Mesh(
          new THREE.SphereGeometry(0.055, 10, 10),
          new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.3 })
        );
        b.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
        group.add(b);
        this.extraBulbs.push(b);
      }
    }

    if (!group) return;
    this.decorMap.set(id, group);
    this.scene.add(group);

    if (animate) {
      group.scale.setScalar(0.01);
      this.decorAnims.push({ mesh: group, t: 0, dur: 0.6 });
      this.burstHearts(group.position.x, group.position.y + 0.4, group.position.z, 18);
    }
  }

  setFever(active) {
    this.feverMode = active;
  }

  bounceDecor(role) {
    if (role === "sleepingCat") this.catBounce = 0.55;
    if (role === "snowman") this.snowmanBounce = 0.55;
  }

  capturePolaroidDataUrl(caption = "🎄 Tiệm Trà Sữa Đêm Đông · Noel 2026 💖") {
    this.renderer.render(this.scene, this.camera);
    const src = this.canvas;
    const out = document.createElement("canvas");
    const pad = 32;
    const bot = 110;
    const w = Math.min(900, src.width);
    const h = Math.round((w / src.width) * src.height);
    out.width = w + pad * 2;
    out.height = h + pad + bot;
    const ctx = out.getContext("2d");

    // Creamy Polaroid frame
    ctx.fillStyle = "#fffaf5";
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(src, pad, pad, w, h);

    // Subtle border
    ctx.strokeStyle = "#ffd1df";
    ctx.lineWidth = 4;
    ctx.strokeRect(pad, pad, w, h);

    // Handwritten caption
    ctx.fillStyle = "#c93349";
    ctx.font = "bold 28px Mali, Quicksand, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(caption, out.width / 2, h + pad + 64);

    return out.toDataURL("image/png");
  }

  celebrate() {
    this.celebrateTimer = 3.0;
    this.celebrateBurstAcc = 0;
    this.cameraMode = "celebrate";
  }

  _bindTouchPan() {
    let dragging = false;
    let downX = 0;
    let downY = 0;
    let downTime = 0;
    let lastX = 0;

    this.canvas.addEventListener("pointerdown", (e) => {
      dragging = true;
      downX = lastX = e.clientX;
      downY = e.clientY;
      downTime = performance.now();
    });
    window.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      this.targetPanX = THREE.MathUtils.clamp(this.targetPanX - dx * 0.006, -1.1, 1.1);
    });
    window.addEventListener("pointerup", (e) => {
      if (!dragging) return;
      dragging = false;
      this.targetPanX = 0;

      // Detect quick tap vs drag -> Raycast 3D interactive objects!
      const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
      const elapsed = performance.now() - downTime;
      if (moved < 10 && elapsed < 320 && this.onTapObject) {
        const rect = this.canvas.getBoundingClientRect();
        this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        this.raycaster.setFromCamera(this.pointerNdc, this.camera);
        const hits = this.raycaster.intersectObjects(this.scene.children, true);
        for (const hit of hits) {
          const role = hit.object?.userData?.tapRole;
          if (role) {
            this.onTapObject(role, hit.point);
            break;
          }
        }
      }
    });
  }

  handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const aspect = w / h;
    this.camera.aspect = aspect;
    if (aspect < 0.72) {
      // Narrow portrait phones: crisp framing of Customer (left) + Cup (right) + Polaroid (back-right)
      this.baseCamZ = 6.1;
      this.baseLookY = 1.62;
    } else if (aspect < 0.95) {
      this.baseCamZ = 5.45;
      this.baseLookY = 1.48;
    } else if (aspect > 1.35) {
      this.baseCamZ = 4.95;
      this.baseLookY = 1.62;
    } else {
      this.baseCamZ = 4.75;
      this.baseLookY = 1.55;
    }
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;

    // Lights & candle
    this.candleLight.intensity = 1.2 + Math.sin(t * 14) * 0.18;
    this.candleFlame.scale.set(1, 0.92 + Math.sin(t * 18) * 0.14, 1);

    const bulbBoost = this.celebrateTimer > 0 ? 2.4 : this.feverMode ? 1.85 : 1.0;
    this.fairyBulbs.forEach((b, i) => {
      if (this.feverMode) {
        const hue = (t * 0.45 + i * 0.11) % 1;
        b.material.emissive.setHSL(hue, 0.9, 0.6);
      }
      b.material.emissiveIntensity = (0.8 + Math.sin(t * 3.4 + i) * 0.6) * bulbBoost;
    });
    this.extraBulbs.forEach((b, i) => {
      b.material.emissiveIntensity = (0.9 + Math.sin(t * 3.2 + i) * 0.5) * bulbBoost;
    });

    // Sleeping cat & snowman tap bounces
    if (this.sleepingCatMesh) {
      this.sleepingCatMesh.scale.y = 0.68 + Math.sin(t * 2.2) * 0.05;
    }
    if (this.catBounce > 0 && this.sleepingCatGroup) {
      this.catBounce = Math.max(0, this.catBounce - dt);
      this.sleepingCatGroup.position.y = 0.9 + Math.sin((this.catBounce / 0.55) * Math.PI) * 0.18;
    }
    if (this.snowmanBounce > 0 && this.snowmanGroup) {
      this.snowmanBounce = Math.max(0, this.snowmanBounce - dt);
      this.snowmanGroup.position.y = 0.9 + Math.sin((this.snowmanBounce / 0.55) * Math.PI) * 0.18;
    }

    // Gentle twinkle around 3D Polaroid photo frame
    if (this.polaroidSparkles) {
      this.polaroidSparkles.forEach((sp, i) => {
        sp.rotation.y += dt * 1.8;
        const sc = 0.55 + Math.abs(Math.sin(t * 2.4 + i * 1.4)) * 0.7;
        sp.scale.setScalar(sc);
      });
    }

    // Decor pop-in spring animations
    for (let i = this.decorAnims.length - 1; i >= 0; i--) {
      const a = this.decorAnims[i];
      a.t += dt;
      const p = Math.min(1, a.t / a.dur);
      // Elastic ease-out
      const s = p === 1 ? 1 : 1 - Math.pow(2, -8 * p) * Math.cos(p * Math.PI * 2.5);
      a.mesh.scale.setScalar(Math.max(0.01, s));
      if (p >= 1) this.decorAnims.splice(i, 1);
    }

    // Celebration fireworks
    if (this.celebrateTimer > 0) {
      this.celebrateTimer = Math.max(0, this.celebrateTimer - dt);
      this.celebrateBurstAcc += dt;
      if (this.celebrateBurstAcc >= 0.25) {
        this.celebrateBurstAcc = 0;
        this.burstHearts(
          (Math.random() - 0.5) * 2.6,
          1.6 + Math.random() * 1.4,
          -0.6 + (Math.random() - 0.5) * 1.2,
          16
        );
      }
      if (this.celebrateTimer === 0 && this.cameraMode === "celebrate") {
        this.cameraMode = "default";
      }
    }

    // Snowfall
    const snowArr = this.snowPoints.geometry.attributes.position.array;
    for (let i = 0; i < snowArr.length; i += 3) {
      snowArr[i + 1] -= 0.75 * dt;
      snowArr[i] += Math.sin(t + i) * 0.15 * dt;
      if (snowArr[i + 1] < 0.2) snowArr[i + 1] = 5.8;
    }
    this.snowPoints.geometry.attributes.position.needsUpdate = true;

    // Update cup & customer
    this.cup.update(dt, t);
    if (this.customer) this.customer.update(dt, t);

    // Floating heart particles
    for (let i = this.floatingParticles.length - 1; i >= 0; i--) {
      const p = this.floatingParticles[i];
      p.life -= dt * 1.1;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.vy -= 2.4 * dt;
      p.mesh.rotation.y += dt * 4;
      p.mesh.scale.setScalar(Math.max(0.01, p.life));
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        p.mesh.material.dispose();
        this.floatingParticles.splice(i, 1);
      }
    }

    // Smooth cinematic camera
    this.currentPanX = THREE.MathUtils.lerp(this.currentPanX, this.targetPanX, dt * 5);
    let camZ = this.baseCamZ;
    let camY = 2.55;
    if (this.cameraMode === "pour") camZ = this.baseCamZ - 0.75;
    else if (this.cameraMode === "serve") camY = 2.75;
    else if (this.cameraMode === "celebrate") camZ = this.baseCamZ - 0.45;

    this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, this.currentPanX, dt * 5);
    this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, camY, dt * 4);
    this.camera.position.z = THREE.MathUtils.lerp(this.camera.position.z, camZ, dt * 4);
    this.camera.lookAt(0, this.cameraMode === "pour" ? 1.35 : this.baseLookY, -0.35);

    this.renderer.render(this.scene, this.camera);
  }
}
