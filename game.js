
(() => {
  'use strict';

  const DIALOGUE = (() => {
    const codes = { s: 'squint', y: 'yell', b: 'bliss', d: 'deadpan', m: 'smirk', k: 'shocked' };
    const out = {};
    const pack = window.__DIALOGUE_PACK__ || {};
    for (const k of Object.keys(pack)) {
      const lines = [];
      for (const row of pack[k].split('\n')) {
        if (!row) continue;
        const flagship = row[0] === '*';
        const body = flagship ? row.slice(1) : row;
        lines.push({ text: body.slice(2), expr: codes[body[0]] || 'squint', flagship });
      }
      out[k] = { lines };
    }
    return out;
  })();
  const TEXTURES_B64 = window.__TEXTURES_B64__;

  const EXPR_META = {
    squint:  { cn: '嫌弃眯眼', wave: 'sawtooth', baseFreq: 215, jitter: 26, rate: 56, filter: 1500 },
    yell:    { cn: '暴躁咆哮', wave: 'square',   baseFreq: 395, jitter: 75, rate: 36, filter: 2400 },
    bliss:   { cn: '吃爽升天', wave: 'sine',     baseFreq: 290, jitter: 55, rate: 70, filter: 1800 },
    deadpan: { cn: '死鱼眼',   wave: 'triangle', baseFreq: 155, jitter: 10, rate: 64, filter: 950  },
    smirk:   { cn: '邪魅歪嘴', wave: 'sawtooth', baseFreq: 265, jitter: 48, rate: 48, filter: 1750 },
    shocked: { cn: '瞳孔地震', wave: 'square',   baseFreq: 460, jitter: 95, rate: 40, filter: 2600 },
    crying:  { cn: '委屈破防', wave: 'sine',     baseFreq: 240, jitter: 30, rate: 62, filter: 1400 },
    derp:    { cn: '斗鸡眼吐舌', wave: 'triangle', baseFreq: 310, jitter: 70, rate: 58, filter: 1900 },
    sleepy:  { cn: '困成狗',   wave: 'sine',     baseFreq: 140, jitter: 12, rate: 78, filter: 900  },
    catnip_high: { cn: '薄荷飞升', wave: 'sine', baseFreq: 340, jitter: 80, rate: 66, filter: 2100 },
    love:    { cn: '心动星星眼', wave: 'sine',   baseFreq: 320, jitter: 40, rate: 68, filter: 2000 },
    sweat:   { cn: '流汗无语', wave: 'triangle', baseFreq: 180, jitter: 18, rate: 60, filter: 1100 },
  };
  const EXPR_CYCLE = ['deadpan', 'squint', 'yell', 'bliss', 'smirk', 'shocked', 'crying', 'derp', 'sleepy', 'catnip_high', 'love', 'sweat'];
  const POOL_EXPR = {
    snack_catnip: ['catnip_high', 'catnip_high', 'love'],
    snack_churu: ['love', 'bliss', 'love'],
    snack_tuna: ['bliss', 'love', 'bliss'],
    snack_freeze: ['bliss', 'smirk', 'love'],
    snack_fish: ['squint', 'sweat', 'squint'],
    snack_tea: ['sweat', 'squint', 'smirk'],
    overfed: ['sleepy', 'sweat', 'sleepy'],
    hungry: ['crying', 'crying', 'sleepy'],
    wand_fast: ['yell', 'sweat', 'squint'],
    laser_rage: ['yell', 'sweat', 'squint'],
    pet_annoyed: ['yell', 'squint', 'sweat'],
    ball_flood: ['shocked', 'sweat', 'yell'],
    roach_flood: ['shocked', 'yell', 'sweat'],
    pet_good: ['bliss', 'love', 'bliss'],
    wand_normal: ['squint', 'deadpan', 'smirk', 'sweat'],
    laser_chase: ['smirk', 'derp', 'shocked', 'squint'],
    crinkle_ball: ['smirk', 'derp', 'shocked', 'bliss'],
    fake_roach: ['shocked', 'squint', 'yell', 'sweat'],
    prop_box: ['smirk', 'derp', 'bliss'],
    prop_tv: ['shocked', 'deadpan', 'sweat'],
    prop_tree: ['bliss', 'love', 'smirk'],
    prop_bag: ['shocked', 'derp', 'sweat'],
    prop_bowl: ['bliss', 'love', 'sleepy'],
    idle_neutral: ['deadpan', 'squint', 'sleepy', 'sweat', 'smirk', 'derp'],
    idle_happy: ['bliss', 'love', 'smirk', 'derp'],
    idle_grumpy: ['squint', 'sweat', 'deadpan', 'yell'],
  };
  function pickFrom(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function situationalExpr(cat, lineExpr, overrideExpr) {
    if (overrideExpr && faceTextures[overrideExpr] && !POOL_EXPR[cat]) return overrideExpr;
    if (cat === 'prop_lamp') return state.lampOn ? pickFrom(['squint', 'sweat', 'smirk']) : 'sleepy';
    const pal = POOL_EXPR[cat];
    if (pal) return pickFrom(pal);
    return lineExpr;
  }

  // ========================
  // 1. STATE & SHUFFLE BAGS
  // ========================
  const state = {
    mood: 62,
    hunger: 68,
    irritation: 12,
    expr: 'squint',
    activeTab: 'toys',
    activeToy: 'wand',
    muted: false,
    location: 'rug', // 'rug' | 'box' | 'tree'
    tvOn: false,
    lampOn: true,
    petStreak: 0,
    lastPetTime: 0,
    lastActionTime: 0,
    lastToolUsed: '',
    lastComboTime: 0,
    laserHoldTime: 0,
    laserActive: false,
    catnipTrip: 0,
    idleTimer: 9,
    bags: {},
    lastLineByCat: {},
    subtitleFull: '',
    subtitleShown: '',
    subtitleIdx: 0,
    subtitleTimer: 0,
    subtitleRate: 56,
    headPop: 0,
    shakeTime: 0,
    shakeAmp: 0,
  };

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  // Shuffle-bag anti-repeat. Flagship hand-written lines are front-loaded: the first draws
  // of each pool come from the flagship bag, then draws mix the full expanded pool.
  const FLAGSHIP_FRONT = 6;
  function shuffleIdx(indices) {
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    return indices;
  }
  function pickLine(cat) {
    const pool = DIALOGUE[cat]?.lines;
    if (!pool || !pool.length) return { text: '……', expr: 'deadpan', mood: '' };
    state.flagDraws = state.flagDraws || {};
    state.flagBags = state.flagBags || {};
    const drawn = state.flagDraws[cat] || 0;
    if (drawn < FLAGSHIP_FRONT) {
      if (!state.flagBags[cat] || state.flagBags[cat].length === 0) {
        state.flagBags[cat] = shuffleIdx(pool.map((l, i) => (l.flagship ? i : -1)).filter(i => i >= 0));
      }
      if (state.flagBags[cat].length) {
        state.flagDraws[cat] = drawn + 1;
        const idx = state.flagBags[cat].pop();
        state.lastLineByCat[cat] = idx;
        return pool[idx];
      }
    }
    if (!state.bags[cat] || state.bags[cat].length === 0) {
      const indices = shuffleIdx(pool.map((_, i) => i));
      if (indices.length > 1 && indices[indices.length - 1] === state.lastLineByCat[cat]) {
        [indices[0], indices[indices.length - 1]] = [indices[indices.length - 1], indices[0]];
      }
      state.bags[cat] = indices;
    }
    const idx = state.bags[cat].pop();
    state.lastLineByCat[cat] = idx;
    return pool[idx];
  }

  // ========================
  // 2. WEB AUDIO ANIMALESE + SFX
  // ========================
  let audioCtx = null;
  let tvNoiseNode = null;
  let tvGainNode = null;

  function ensureAudio() {
    if (state.muted) return null;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playAnimaleseSyllable(ch, exprKey) {
    if (state.muted) return;
    if (!ch || /[\s，。！？、…—\-.,!?~]/.test(ch)) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const m = EXPR_META[exprKey] || EXPR_META.squint;
    const now = ctx.currentTime;
    const code = ch.charCodeAt(0);
    const hash = ((code * 2654435761) >>> 0) % 100 / 100;
    const freq = Math.max(85, m.baseFreq + (hash * 2 - 1) * m.jitter + (Math.random() - 0.5) * 14);

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = m.wave;
    osc.frequency.setValueAtTime(freq, now);
    if (exprKey === 'bliss') {
      osc.frequency.exponentialRampToValueAtTime(freq * 1.18, now + 0.065);
    } else if (exprKey === 'yell' || exprKey === 'shocked') {
      osc.frequency.exponentialRampToValueAtTime(freq * (0.85 + Math.random() * 0.35), now + 0.045);
    } else {
      osc.frequency.exponentialRampToValueAtTime(freq * 0.94, now + 0.05);
    }

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(m.filter, now);
    filter.Q.value = exprKey === 'yell' ? 4.5 : 2.2;

    const dur = exprKey === 'yell' ? 0.052 : 0.068;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  function playSfx(type) {
    if (state.muted) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (type === 'clang') {
      [520, 810, 1290].forEach((f, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = idx === 0 ? 'triangle' : 'square';
        o.frequency.setValueAtTime(f, now);
        o.frequency.exponentialRampToValueAtTime(f * 0.92, now + 0.32);
        g.gain.setValueAtTime(0.06 / (idx + 1), now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
        o.connect(g); g.connect(ctx.destination);
        o.start(now); o.stop(now + 0.35);
      });
    } else if (type === 'crinkle') {
      const buf = ctx.createBuffer(1, ctx.sampleRate * 0.22, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * (Math.sin(i * 0.04) > 0 ? 1 : 0.3);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 3400; bp.Q.value = 1.8;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      src.connect(bp); bp.connect(g); g.connect(ctx.destination);
      src.start(now);
    } else if (type === 'switch') {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(900, now);
      o.frequency.setValueAtTime(420, now + 0.02);
      g.gain.setValueAtTime(0.06, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      o.connect(g); g.connect(ctx.destination);
      o.start(now); o.stop(now + 0.06);
    } else if (type === 'eat') {
      for (let k = 0; k < 3; k++) {
        const t = now + k * 0.11;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(220 + k * 35, t);
        o.frequency.exponentialRampToValueAtTime(110, t + 0.07);
        g.gain.setValueAtTime(0.07, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
        o.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + 0.09);
      }
    } else if (type === 'hop') {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(150, now);
      o.frequency.exponentialRampToValueAtTime(340, now + 0.12);
      g.gain.setValueAtTime(0.065, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      o.connect(g); g.connect(ctx.destination);
      o.start(now); o.stop(now + 0.15);
    } else if (type === 'whoosh') {
      const buf = ctx.createBuffer(1, ctx.sampleRate * 0.14, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const lp = ctx.createBiquadFilter();
      lp.type = 'bandpass';
      lp.frequency.setValueAtTime(600, now);
      lp.frequency.exponentialRampToValueAtTime(1900, now + 0.12);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.07, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      src.connect(lp); lp.connect(g); g.connect(ctx.destination);
      src.start(now);
    }
  }

  function updateTvAudio() {
    if (!state.tvOn || state.muted) {
      if (tvNoiseNode) { try { tvNoiseNode.stop(); } catch (_) {} tvNoiseNode = null; }
      return;
    }
    const ctx = ensureAudio();
    if (!ctx || tvNoiseNode) return;
    const buf = ctx.createBuffer(1, ctx.sampleRate * 1.0, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.value = 0.018;
    src.connect(bp); bp.connect(g); g.connect(ctx.destination);
    src.start();
    tvNoiseNode = src;
    tvGainNode = g;
  }

  // ========================
  // 3. HI-DPI PBR THREE.JS SCENE SETUP (CINEMA-GRADE CHRISTMAS LIVING ROOM)
  // ========================
  const canvas = document.getElementById('glCanvas');
  const viewportEl = canvas.parentElement;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const BASE_FOV = 46;
  const camera = new THREE.PerspectiveCamera(BASE_FOV, 9 / 16, 0.1, 45);
  camera.position.set(0.0, 2.28, 7.95);
  camera.lookAt(0, 1.44, -1.6);
  const camFollow = new THREE.Vector3(0, 0, 0);

  function resizeRenderer() {
    const w = Math.max(320, viewportEl ? viewportEl.clientWidth : 450);
    const h = Math.max(560, viewportEl ? viewportEl.clientHeight : 800);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resizeRenderer();
  window.addEventListener('resize', resizeRenderer);

  // ========================
  // 4. EMBEDDED YAJU SENPAI CAT FACE & FUR TEXTURES (100% PRESERVED)
  // ========================
  const faceTextures = {};
  const exprKeys = ['squint', 'yell', 'bliss', 'deadpan', 'smirk', 'shocked', 'crying', 'derp', 'sleepy', 'catnip_high', 'love', 'sweat'];

  function loadDataTex(dataUrl) {
    const img = new Image();
    img.src = dataUrl;
    const tex = new THREE.Texture(img);
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.colorSpace = THREE.SRGBColorSpace;
    img.onload = () => { tex.needsUpdate = true; };
    if (img.complete) tex.needsUpdate = true;
    return tex;
  }

  for (const k of exprKeys) {
    faceTextures[k] = loadDataTex(TEXTURES_B64[k]);
  }
  const furTex = loadDataTex(TEXTURES_B64.fur);

  // ========================
  // 5. BUILD LUSH CHRISTMAS LIVING ROOM (PBR + SOFT SHADOWS + PMREM)
  // ========================
  const room = window.buildLushChristmasRoom(THREE, scene, renderer);
  const {
    roomGroup, floorMesh, rugMesh, backWall, leftWall, rightWall,
    deskGroup, lampGroup, lampBulbMat, treeGroup, tvGroup, tvScreenMat, tvTex, tvCtx, drawTvStatic,
    boxGroup, bowlGroup, bagGroup, clickableProps,
    hemiLight, keyLight, lampLight, tvLight, laserLight,
  } = room;

  // ========================
  // 6. THE CAT: SANDY-BEIGE FACETED LOW-POLY BODY + EXACT YAJU SENPAI HEAD + CURLY HAIR + CAT EARS
  // ========================
  const catFurMat = new THREE.MeshStandardMaterial({
    map: furTex, color: 0xf4e3be, emissive: 0x4b391e, emissiveIntensity: 0.24, flatShading: true, roughness: 0.78, metalness: 0.02,
  });
  const catFurShadeMat = new THREE.MeshStandardMaterial({
    map: furTex, color: 0xdfcaa0, emissive: 0x3b2c15, emissiveIntensity: 0.20, flatShading: true, roughness: 0.82, metalness: 0.02,
  });
  const catInnerEarMat = new THREE.MeshStandardMaterial({
    color: 0xeaa696, emissive: 0x3e1c16, emissiveIntensity: 0.22, flatShading: true, roughness: 0.82,
  });
  const catHairMat = new THREE.MeshStandardMaterial({
    color: 0x1b130f, flatShading: true, roughness: 0.94, metalness: 0.02,
  });

  function buildExactLowPolyCatHead() {
    const headGroup = new THREE.Group();

    // Sculpted oval human-proportioned low-poly face front mesh (9x8 oval grid, zero rectangular corners!)
    const xs = [-0.92, -0.72, -0.48, -0.24, 0.0, 0.24, 0.48, 0.72, 0.92];
    const ys = [ 1.02,  0.76,  0.48,  0.20, -0.08, -0.38, -0.68, -0.94];
    const nx = xs.length, ny = ys.length;
    const verts = [];

    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        let x = xs[i], y = ys[j];
        // Smooth elliptical face silhouette: rounds off temples & jaw/chin tightly so zero background corners appear
        const yn = (y - 0.06) / 1.04;
        const ovalScale = Math.sqrt(Math.max(0.18, 1.0 - Math.min(0.86, yn * yn * 0.88)));
        const chinTighten = y < -0.35 ? 1.0 - ((-0.35 - y) / 0.65) * 0.24 : 1.0;
        x *= ovalScale * chinTighten;

        const u = x / 0.94;
        const v = (y - 0.04) / 1.02;
        let z = 0.78 - 0.44 * u * u - 0.18 * v * v;
        // Subtle nose bridge, cheek, and chin relief
        z += 0.14 * Math.exp(-((x / 0.22) ** 2 + ((y - 0.04) / 0.26) ** 2));
        z += 0.05 * Math.exp(-(((Math.abs(x) - 0.42) / 0.28) ** 2 + ((y + 0.08) / 0.30) ** 2));
        z += 0.04 * Math.exp(-((x / 0.24) ** 2 + ((y + 0.72) / 0.22) ** 2));
        verts.push([x, y, z]);
      }
    }

    const posArr = [];
    const uvArr = [];
    function pushTri(a, b, c) {
      for (const idx of [a, b, c]) {
        const [vx, vy, vz] = verts[idx];
        posArr.push(vx, vy, vz);
        // Map oval front grid cleanly onto 256x256 cropped face texture
        const u = clamp((vx + 0.94) / 1.88, 0.03, 0.97);
        const v = clamp(1.0 - (1.04 - vy) / 1.98, 0.04, 0.97);
        uvArr.push(u, v);
      }
    }
    for (let j = 0; j < ny - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
        pushTri(a, c, b);
        pushTri(b, c, d);
      }
    }
    const frontGeo = new THREE.BufferGeometry();
    frontGeo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
    frontGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
    frontGeo.computeVertexNormals();

    const faceMat = new THREE.MeshLambertMaterial({
      map: faceTextures.deadpan,
      emissive: 0xffe8ce,
      emissiveMap: faceTextures.deadpan,
      emissiveIntensity: 0.46,
      flatShading: true,
      side: THREE.DoubleSide,
    });
    const frontMesh = new THREE.Mesh(frontGeo, faceMat);
    headGroup.add(frontMesh);

    // Solid sculpted cranium / jaw backing tucked snugly behind the oval front face
    const skullGeo = new THREE.IcosahedronGeometry(0.86, 1);
    skullGeo.scale(0.94, 1.04, 0.90);
    const skullSkinMat = new THREE.MeshStandardMaterial({ color: 0xb67b56, flatShading: true, roughness: 0.85 });
    const skullMesh = new THREE.Mesh(skullGeo, skullSkinMat);
    skullMesh.position.set(0, 0.02, -0.14);
    headGroup.add(skullMesh);

    // Signature dark short curly hair cap wrapping top, crown, sides, and back of head
    const hairGroup = new THREE.Group();
    const hairDome = new THREE.Mesh(new THREE.IcosahedronGeometry(1.00, 1), catHairMat);
    hairDome.scale.set(1.02, 0.96, 0.88);
    hairDome.position.set(0, 0.42, -0.36);
    hairGroup.add(hairDome);

    // Bushy low-poly curly hair clusters framing the hairline, temples & crown WITHOUT poking through the forehead!
    const tuftSpecs = [
      [-0.66, 0.98, 0.06, 0.34], [-0.24, 1.18, 0.08, 0.38], [0.24, 1.18, 0.08, 0.38], [0.66, 0.98, 0.06, 0.34],
      [0.0, 1.26, -0.14, 0.42],
      [-0.86, 0.56, -0.06, 0.32], [0.86, 0.56, -0.06, 0.32],
      [-0.82, 0.18, -0.14, 0.28], [0.82, 0.18, -0.14, 0.28],
      [-0.52, 1.00, -0.46, 0.42], [0.0, 1.10, -0.54, 0.44], [0.52, 1.00, -0.46, 0.42],
      [-0.56, 0.24, -0.70, 0.42], [0.0, 0.28, -0.80, 0.44], [0.56, 0.24, -0.70, 0.42],
    ];
    const tuftGeo = new THREE.DodecahedronGeometry(1, 0);
    for (const [tx, ty, tz, sc] of tuftSpecs) {
      const tf = new THREE.Mesh(tuftGeo, catHairMat);
      tf.position.set(tx, ty, tz);
      tf.scale.set(sc, sc * 0.88, sc * 0.92);
      tf.rotation.set(tx * 2, ty * 2, tz * 2);
      hairGroup.add(tf);
    }
    headGroup.add(hairGroup);

    // Pair of cute, prominent sandy-beige low-poly cat ears perched right on top of his dark curly hair!
    function makeCatEar(sign) {
      const eg = new THREE.Group();
      eg.position.set(sign * 0.68, 1.20, 0.04);
      eg.rotation.set(0.06, sign * 0.16, -sign * 0.26);
      const outer = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.88, 4), catFurMat);
      outer.rotation.y = Math.PI / 4;
      outer.scale.set(1.06, 1.0, 0.62);
      outer.position.y = 0.30;
      eg.add(outer);
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.54, 3), catInnerEarMat);
      inner.scale.set(1.0, 1.0, 0.34);
      inner.position.set(0, 0.24, 0.15);
      eg.add(inner);
      return eg;
    }
    const earL = makeCatEar(-1);
    const earR = makeCatEar(+1);
    headGroup.add(earL, earR);
    headGroup.userData.earL = earL;
    headGroup.userData.earR = earR;

    headGroup.scale.setScalar(0.345);
    return { headGroup, faceMat, frontMesh };
  }

  const catRoot = new THREE.Group();
  const LOCATIONS = {
    rug:  new THREE.Vector3(0.04, 0.026, 0.55),
    box:  new THREE.Vector3(-1.55, 0.06, 1.15),
    tree: new THREE.Vector3(-2.32, 1.40, 0.42),
  };
  catRoot.position.copy(LOCATIONS.rug);
  scene.add(catRoot);

  const bodyGroup = new THREE.Group();
  catRoot.add(bodyGroup);

  // Sculpted faceted sandy-beige low-poly barrel torso (matching reference image!)
  // Built as a 7-sided lofted lathe rotated along Z so every polygonal facet is crisp
  const torsoPts = [
    new THREE.Vector2(0.01, -0.56),
    new THREE.Vector2(0.24, -0.50),
    new THREE.Vector2(0.34, -0.34),
    new THREE.Vector2(0.36, -0.06),
    new THREE.Vector2(0.33,  0.22),
    new THREE.Vector2(0.25,  0.40),
    new THREE.Vector2(0.01,  0.44),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 7);
  torsoGeo.rotateX(Math.PI / 2);
  torsoGeo.scale(1.08, 0.94, 1.04);
  const torso = new THREE.Mesh(torsoGeo, catFurMat);
  torso.position.set(0, 0.52, -0.05);
  bodyGroup.add(torso);

  // Smooth faceted collar neck connecting torso to head
  const neckGeo = new THREE.CylinderGeometry(0.22, 0.27, 0.26, 7);
  const neck = new THREE.Mesh(neckGeo, catFurMat);
  neck.position.set(0, 0.68, 0.30);
  neck.rotation.x = 0.22;
  bodyGroup.add(neck);

  // 4 chunky low-poly legs with cute forward-projecting notched paw toes!
  const legs = {};
  function addLeg(name, lx, lz, shade) {
    const pivot = new THREE.Group();
    pivot.position.set(lx, 0.36, lz);
    const mat = shade ? catFurShadeMat : catFurMat;
    // Slightly tapered chunky leg column
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.088, 0.32, 6), mat);
    leg.position.set(0, -0.15, 0);
    pivot.add(leg);
    // Forward-projecting chunky paw block with dual notched toes
    const pawBase = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.14), mat);
    pawBase.position.set(0, -0.315, 0.015);
    pivot.add(pawBase);
    for (const tx of [-0.044, 0.044]) {
      const toe = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.082, 0.095), mat);
      toe.position.set(tx, -0.319, 0.085);
      pivot.add(toe);
    }
    bodyGroup.add(pivot);
    legs[name] = pivot;
  }
  addLeg('fl', -0.20, 0.25, false);
  addLeg('fr',  0.20, 0.25, false);
  addLeg('bl', -0.21, -0.34, true);
  addLeg('br',  0.21, -0.34, true);

  // Thick upright curved faceted low-poly tail sweeping up from the rump
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.58, -0.48);
  bodyGroup.add(tailPivot);
  const tailSegs = [
    [0.082, 0.092, 0.18, 0, 0.06, -0.06, -0.55],
    [0.074, 0.082, 0.20, 0, 0.21, -0.14, -0.22],
    [0.066, 0.074, 0.20, 0, 0.38, -0.17,  0.02],
    [0.056, 0.066, 0.18, 0, 0.54, -0.16,  0.16],
  ];
  for (const [rt, rb, h, x, y, z, rx] of tailSegs) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 5), catFurMat);
    seg.position.set(x, y, z);
    seg.rotation.x = rx;
    tailPivot.add(seg);
  }

  // Attach sculpted Yaju Senpai head with dark curly hair + cat ears
  const { headGroup, faceMat } = buildExactLowPolyCatHead();
  headGroup.position.set(0, 0.98, 0.39);
  catRoot.add(headGroup);

  // Trick pivot: rotate around the middle of the body so flips don't sink through the rug
  const TRICK_PIVOT_Y = 0.52;
  const trickPivot = new THREE.Group();
  trickPivot.position.set(0, TRICK_PIVOT_Y, -0.02);
  catRoot.add(trickPivot);
  catRoot.remove(bodyGroup);
  catRoot.remove(headGroup);
  trickPivot.add(bodyGroup);
  trickPivot.add(headGroup);
  bodyGroup.position.y -= TRICK_PIVOT_Y;
  headGroup.position.y -= TRICK_PIVOT_Y;

  catRoot.userData.propId = 'cat';
  // Body casts & receives soft shadows; low-poly faceted head casts shadow ONLY (no self-shadow acne on face!)
  bodyGroup.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  headGroup.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });

  // ========================
  // 7. INTERACTIVE 3D TOYS, FIRST-PERSON FEEDING HAND & PARTICLES
  // ========================
  // A. Feather Wand (matches 01_main_gameplay_9x16.png!)
  const wandGroup = new THREE.Group();
  wandGroup.position.set(1.25, 1.85, 1.6);
  wandGroup.scale.setScalar(0.72);
  scene.add(wandGroup);
  const wandStick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.032, 1.5, 6),
    new THREE.MeshLambertMaterial({ color: 0x3b3d42 })
  );
  wandStick.position.set(0.55, -0.45, 0);
  wandStick.rotation.z = 0.65;
  wandGroup.add(wandStick);
  const wandCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.045, 0.10, 6),
    new THREE.MeshLambertMaterial({ color: 0xc29e65 })
  );
  wandCap.rotation.z = 0.65;
  wandGroup.add(wandCap);
  const featherGroup = new THREE.Group();
  wandGroup.add(featherGroup);
  const featherCols = [0xcfa46e, 0x8b6239, 0xdcc196, 0x5d4328];
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.09, 0.02),
      new THREE.MeshLambertMaterial({ color: featherCols[i] })
    );
    f.position.set(-0.18 - i * 0.02, 0.05 + (i - 1.5) * 0.07, (i - 1.5) * 0.03);
    f.rotation.z = -0.35 + i * 0.28;
    featherGroup.add(f);
  }

  // B. Laser Dot
  const laserDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0xff1e1e })
  );
  laserDot.visible = false;
  scene.add(laserDot);

  // C. Crinkle Balls & Fake Roaches — instanced crowds (up to 100 each, overflow shrinks oldest)
  const MAX_BALLS = 100, MAX_ROACHES = 100, CROWD_SLOTS = 116, DESPAWN_TIME = 0.7;
  const crowdDummy = new THREE.Object3D();
  const crowdColor = new THREE.Color();

  // ---- Crinkle balls: one InstancedMesh ----
  const ballMesh = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 0),
    new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.22, metalness: 0.88 }),
    CROWD_SLOTS
  );
  ballMesh.castShadow = true;
  ballMesh.receiveShadow = true;
  ballMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  ballMesh.frustumCulled = false;
  ballMesh.count = CROWD_SLOTS;
  scene.add(ballMesh);
  const BALL_R = 0.088;
  const BALL_COLORS = [0xf5e9cc, 0xffd56b, 0xedf2f8, 0xf5b8c8, 0xbde6d4, 0xf6d89e];
  const balls = [];
  for (let i = 0; i < CROWD_SLOTS; i++) {
    balls.push({ used: false, despawn: -1, seq: 0, x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0,
      rx: 0, ry: 0, rz: 0, r: BALL_R, scale: 0, sleep: false, color: 0xffffff });
    crowdDummy.position.set(0, -10, 0); crowdDummy.scale.setScalar(0.0001); crowdDummy.updateMatrix();
    ballMesh.setMatrixAt(i, crowdDummy.matrix);
    ballMesh.setColorAt(i, crowdColor.setHex(0xffffff));
  }
  let ballSeq = 0;
  const ballStats = { active: 0, despawning: 0, spawnedTotal: 0, overflowStarted: 0, overflowFinished: 0 };

  // ---- Fake roaches: body instanced + legs/antennae instanced ----
  function mergeBoxes(parts) {
    const geos = parts.map(([w, h, d, x, y, z, ry]) => {
      const geo = new THREE.BoxGeometry(w, h, d);
      if (ry) geo.rotateY(ry);
      geo.translate(x, y, z);
      return geo.toNonIndexed();
    });
    let total = 0;
    for (const gg of geos) total += gg.attributes.position.count;
    const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3);
    let off = 0;
    for (const gg of geos) {
      pos.set(gg.attributes.position.array, off * 3);
      nor.set(gg.attributes.normal.array, off * 3);
      off += gg.attributes.position.count;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    return out;
  }
  const roachBodyGeo = mergeBoxes([
    [0.12, 0.05, 0.22, 0, 0.04, 0],
    [0.09, 0.035, 0.07, 0, 0.045, 0.135],
  ]);
  const roachLegParts = [];
  [-1, 1].forEach(s => {
    [-0.06, 0, 0.06].forEach(lz => roachLegParts.push([0.08, 0.014, 0.018, s * 0.085, 0.02, lz]));
    roachLegParts.push([0.012, 0.012, 0.13, s * 0.03, 0.055, 0.22, s * 0.35]);
  });
  const roachLegGeo = mergeBoxes(roachLegParts);
  const roachBodyMesh = new THREE.InstancedMesh(roachBodyGeo, new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.34, metalness: 0.16 }), CROWD_SLOTS);
  const roachLegMesh = new THREE.InstancedMesh(roachLegGeo, new THREE.MeshStandardMaterial({ color: 0x2c1409, flatShading: true, roughness: 0.55 }), CROWD_SLOTS);
  roachBodyMesh.castShadow = true;
  [roachBodyMesh, roachLegMesh].forEach(m => {
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;
    scene.add(m);
  });
  const ROACH_COLORS = [0x7a3b1c, 0x8c4722, 0x6a3018, 0x9a5228];
  const roaches = [];
  for (let i = 0; i < CROWD_SLOTS; i++) {
    roaches.push({ used: false, despawn: -1, seq: 0, x: 0, z: 0, angle: 0, speed: 0, timer: 0, pause: false,
      scale: 0, wig: Math.random() * 6.28, size: 1 });
    crowdDummy.position.set(0, -10, 0); crowdDummy.scale.setScalar(0.0001); crowdDummy.rotation.set(0, 0, 0); crowdDummy.updateMatrix();
    roachBodyMesh.setMatrixAt(i, crowdDummy.matrix);
    roachLegMesh.setMatrixAt(i, crowdDummy.matrix);
    roachBodyMesh.setColorAt(i, crowdColor.setHex(0x4b2412));
  }
  let roachSeq = 0;
  const roachStats = { active: 0, despawning: 0, spawnedTotal: 0, overflowStarted: 0, overflowFinished: 0 };
  const crowdTarget = new THREE.Vector3(0, 0, 1.2);
  let crowdTargetValid = false;
  const floodFlags = { ball25: false, ball70: false, roach20: false, roach60: false };

  function countActive(arr) { let n = 0; for (const o of arr) if (o.used && o.despawn < 0) n++; return n; }

  function allocSlot(arr, maxActive, stats) {
    // overflow: if already at cap, oldest active starts shrinking
    if (countActive(arr) >= maxActive) {
      let oldest = null;
      for (const o of arr) if (o.used && o.despawn < 0 && (!oldest || o.seq < oldest.seq)) oldest = o;
      if (oldest) { oldest.despawn = 0; stats.overflowStarted++; }
    }
    let slot = arr.findIndex(o => !o.used);
    if (slot < 0) {
      // pool exhausted: instantly retire the most-shrunk despawning one
      let best = -1, bestT = -1;
      arr.forEach((o, i) => { if (o.used && o.despawn > bestT) { bestT = o.despawn; best = i; } });
      slot = best >= 0 ? best : 0;
    }
    return slot;
  }

  function floorPointFromPointer(out) {
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects([floorMesh, rugMesh]);
    if (hits.length) { out.set(hits[0].point.x, 0, hits[0].point.z); }
    else { out.set(pointerNdc.x * 1.4, 0, 1.2); }
    out.x = clamp(out.x, -3.2, 3.2);
    out.z = clamp(out.z, -2.1, 2.8);
    return out;
  }

  function spawnCrinkleBall(at) {
    ensureAudio();
    playSfx('crinkle');
    const slot = allocSlot(balls, MAX_BALLS, ballStats);
    const b = balls[slot];
    const tx = at ? at.x : (Math.random() - 0.5) * 1.6;
    const tz = at ? at.z : 0.3 + Math.random() * 1.2;
    b.used = true; b.despawn = -1; b.seq = ++ballSeq; b.sleep = false;
    b.x = tx + (Math.random() - 0.5) * 0.12; b.z = clamp(tz + 0.55 + Math.random() * 0.2, -1.0, 1.95); b.y = 1.5 + Math.random() * 0.3;
    b.vx = (tx - b.x) * 1.5 + (Math.random() - 0.5) * 0.5;
    b.vz = (tz - b.z) * 2.2;
    b.vy = 0.4;
    b.rx = Math.random() * 3; b.ry = Math.random() * 3; b.rz = Math.random() * 3;
    b.r = BALL_R * (0.9 + Math.random() * 0.2);
    b.scale = 1;
    b.color = BALL_COLORS[ballSeq % BALL_COLORS.length];
    ballMesh.setColorAt(slot, crowdColor.setHex(b.color));
    ballMesh.instanceColor.needsUpdate = true;
    ballStats.spawnedTotal++;
    state.mood = clamp(state.mood + 2, 0, 100);
    applyComboBonus('crinkle');
    const n = countActive(balls);
    if (n >= 70 && !floodFlags.ball70) { floodFlags.ball70 = true; sayCategory('ball_flood'); }
    else if (n >= 25 && n < 70 && !floodFlags.ball25) { floodFlags.ball25 = true; sayCategory('ball_flood'); }
    else sayCategory('crinkle_ball');
    updateCrowdBadges();
    renderHud();
  }

  function spawnFakeRoach(at) {
    ensureAudio();
    playSfx('switch');
    const slot = allocSlot(roaches, MAX_ROACHES, roachStats);
    const r = roaches[slot];
    r.used = true; r.despawn = -1; r.seq = ++roachSeq;
    r.x = clamp((at ? at.x : (Math.random() - 0.5) * 1.6) + (Math.random() - 0.5) * 0.2, -1.9, 1.9);
    r.z = clamp((at ? at.z : 1.2) + (Math.random() - 0.5) * 0.2, -1.0, 1.9);
    r.angle = Math.random() * Math.PI * 2;
    r.speed = 0.9 + Math.random() * 0.9;
    r.timer = 0.2 + Math.random() * 0.6;
    r.pause = false;
    r.scale = 1;
    r.size = 0.95 + Math.random() * 0.2;
    roachBodyMesh.setColorAt(slot, crowdColor.setHex(ROACH_COLORS[roachSeq % ROACH_COLORS.length]));
    roachBodyMesh.instanceColor.needsUpdate = true;
    roachStats.spawnedTotal++;
    state.irritation = clamp(state.irritation + 3, 0, 100);
    applyComboBonus('roach');
    const n = countActive(roaches);
    if (n >= 60 && !floodFlags.roach60) { floodFlags.roach60 = true; sayCategory('roach_flood', 'shocked'); }
    else if (n >= 20 && n < 60 && !floodFlags.roach20) { floodFlags.roach20 = true; sayCategory('roach_flood'); }
    else sayCategory('fake_roach');
    updateCrowdBadges();
    renderHud();
  }

  function nearestCrowd(arr, out) {
    let best = null, bd = 1e9;
    for (const o of arr) {
      if (!o.used || o.despawn >= 0) continue;
      const d = Math.hypot(o.x - catRoot.position.x, o.z - catRoot.position.z);
      if (d < bd) { bd = d; best = o; }
    }
    if (!best) return false;
    out.set(best.x, best.y !== undefined && arr === balls ? best.y : 0.05, best.z);
    return true;
  }

  const ROOM_B = { minX: -3.8, maxX: 3.8, minZ: -2.4, maxZ: 3.2 };
  const BALL_FURN = [
    { x: -1.55, z: 1.15, r: 0.54 },
    { x: -2.22, z: -1.32, r: 0.55 },
    { x: -2.32, z: 0.42, r: 0.52 },
    { x: 2.38, z: -1.05, r: 0.58 },
    { x: -1.72, z: -3.45, r: 1.05 },
    { x: 1.98, z: -3.15, r: 0.95 },
    { x: 0.18, z: -3.12, r: 1.20 },
  ];

  function updateBalls(dt) {
    const n = balls.length;
    // integrate
    for (let i = 0; i < n; i++) {
      const b = balls[i];
      if (!b.used) continue;
      if (b.despawn >= 0) {
        b.despawn += dt;
        b.scale = Math.max(0, 1 - b.despawn / DESPAWN_TIME);
        if (b.despawn >= DESPAWN_TIME) { b.used = false; b.scale = 0; ballStats.overflowFinished++; continue; }
      }
      if (b.sleep) continue;
      b.vy -= 7.2 * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      // floor
      if (b.y < b.r + 0.02) {
        b.y = b.r + 0.02;
        if (b.vy < 0) b.vy = -b.vy * 0.42;
        b.vx *= 0.86; b.vz *= 0.86;
        if (Math.abs(b.vy) < 0.35) b.vy = 0;
      }
      // walls
      if (b.x < ROOM_B.minX + b.r) { b.x = ROOM_B.minX + b.r; b.vx = Math.abs(b.vx) * 0.5; }
      if (b.x > ROOM_B.maxX - b.r) { b.x = ROOM_B.maxX - b.r; b.vx = -Math.abs(b.vx) * 0.5; }
      if (b.z < ROOM_B.minZ + b.r) { b.z = ROOM_B.minZ + b.r; b.vz = Math.abs(b.vz) * 0.5; }
      if (b.z > ROOM_B.maxZ - b.r) { b.z = ROOM_B.maxZ - b.r; b.vz = -Math.abs(b.vz) * 0.5; }
      // light furniture avoidance (only when low)
      if (b.y < 0.6) {
        for (const f of BALL_FURN) {
          const dx = b.x - f.x, dz = b.z - f.z, d = Math.hypot(dx, dz), rr = f.r + b.r;
          if (d < rr && d > 1e-4) {
            b.x = f.x + dx / d * rr; b.z = f.z + dz / d * rr;
            const vn = (b.vx * dx + b.vz * dz) / d;
            if (vn < 0) { b.vx -= 1.4 * vn * dx / d; b.vz -= 1.4 * vn * dz / d; }
          }
        }
      }
      b.rx += b.vz * dt * 6; b.rz -= b.vx * dt * 6;
    }
    // ball-to-ball separation (2 relaxation passes) -> piles & spreads
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < n; i++) {
        const a = balls[i];
        if (!a.used) continue;
        for (let j = i + 1; j < n; j++) {
          const c = balls[j];
          if (!c.used) continue;
          let dx = c.x - a.x, dy = c.y - a.y, dz = c.z - a.z;
          const rr = (a.r + c.r) * 0.98;
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 >= rr * rr) continue;
          let d = Math.sqrt(d2);
          if (d < 1e-4) { dx = (Math.random() - 0.5) * 0.01; dy = 0.01; dz = (Math.random() - 0.5) * 0.01; d = Math.hypot(dx, dy, dz); }
          const push = (rr - d) / d * 0.5;
          const px = dx * push, py = dy * push, pz = dz * push;
          a.x -= px; a.z -= pz; c.x += px; c.z += pz;
          // vertical stacking only when one is clearly above the other
          if (Math.abs(dy) > rr * 0.35) { a.y -= py * 0.6; c.y += py * 0.6; }
          a.sleep = false; c.sleep = false;
          // damp relative velocity slightly
          a.vx *= 0.96; a.vz *= 0.96; c.vx *= 0.96; c.vz *= 0.96;
        }
      }
    }
    // cat kicks nearby balls when moving / swatting
    const catMoving = ai.moving || ai.swat > 0;
    let active = 0, desp = 0;
    for (let i = 0; i < n; i++) {
      const b = balls[i];
      if (!b.used) {
        crowdDummy.position.set(0, -10, 0); crowdDummy.scale.setScalar(0.0001); crowdDummy.rotation.set(0, 0, 0);
        crowdDummy.updateMatrix();
        ballMesh.setMatrixAt(i, crowdDummy.matrix);
        continue;
      }
      if (b.despawn < 0) active++; else desp++;
      if (state.location === 'rug' || true) {
        const dx = b.x - catRoot.position.x, dz = b.z - catRoot.position.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.42 && b.y < 0.4 && catMoving) {
          const k = (0.42 - d) / 0.42;
          const nx = d > 1e-3 ? dx / d : 1, nz = d > 1e-3 ? dz / d : 0;
          b.vx += nx * k * 9 * dt * 6; b.vz += nz * k * 9 * dt * 6; b.vy += k * 1.2 * dt * 6;
          b.sleep = false;
        }
      }
      const sp = Math.hypot(b.vx, b.vy, b.vz);
      if (sp < 0.08 && b.y <= b.r + 0.03) { b.sleep = true; b.vx = b.vy = b.vz = 0; }
      if (b.y < b.r + 0.02) b.y = b.r + 0.02;
      const s = b.r * b.scale * (b.despawn >= 0 ? (1 + 0.25 * Math.sin(b.despawn * 30)) : 1);
      crowdDummy.position.set(b.x, b.y, b.z);
      crowdDummy.rotation.set(b.rx, b.ry, b.rz);
      crowdDummy.scale.setScalar(Math.max(0.0001, s));
      crowdDummy.updateMatrix();
      ballMesh.setMatrixAt(i, crowdDummy.matrix);
    }
    ballMesh.instanceMatrix.needsUpdate = true;
    if (active !== ballStats.active) { ballStats.active = active; updateCrowdBadges(); }
    ballStats.despawning = desp;
    if (active < 25) floodFlags.ball25 = false;
    if (active < 70) floodFlags.ball70 = false;
  }

  function updateRoaches(dt, t) {
    let active = 0, desp = 0;
    for (let i = 0; i < roaches.length; i++) {
      const r = roaches[i];
      if (!r.used) {
        crowdDummy.position.set(0, -10, 0); crowdDummy.scale.setScalar(0.0001); crowdDummy.rotation.set(0, 0, 0);
        crowdDummy.updateMatrix();
        roachBodyMesh.setMatrixAt(i, crowdDummy.matrix);
        roachLegMesh.setMatrixAt(i, crowdDummy.matrix);
        continue;
      }
      if (r.despawn >= 0) {
        r.despawn += dt;
        r.scale = Math.max(0, 1 - r.despawn / DESPAWN_TIME);
        if (r.despawn >= DESPAWN_TIME) {
          r.used = false; roachStats.overflowFinished++;
          crowdDummy.position.set(0, -10, 0); crowdDummy.scale.setScalar(0.0001); crowdDummy.updateMatrix();
          roachBodyMesh.setMatrixAt(i, crowdDummy.matrix);
          roachLegMesh.setMatrixAt(i, crowdDummy.matrix);
          continue;
        }
        desp++;
      } else active++;
      r.timer -= dt;
      if (r.timer <= 0) {
        r.pause = !r.pause;
        r.timer = r.pause ? 0.15 + Math.random() * 0.5 : 0.35 + Math.random() * 0.9;
        if (!r.pause) { r.angle += (Math.random() - 0.5) * 2.2; r.speed = 0.8 + Math.random() * 1.3; }
      }
      if (!r.pause) {
        r.angle += Math.sin(t * 11 + r.wig) * 1.8 * dt;
        const sp = r.speed * (1 + 0.35 * Math.sin(t * 17 + r.wig));
        r.x += Math.sin(r.angle) * sp * dt;
        r.z += Math.cos(r.angle) * sp * dt;
      }
      if (r.x < ROOM_B.minX + 0.1) { r.x = ROOM_B.minX + 0.1; r.angle = -r.angle + (Math.random() - 0.5) * 0.6; }
      if (r.x > ROOM_B.maxX - 0.1) { r.x = ROOM_B.maxX - 0.1; r.angle = -r.angle + (Math.random() - 0.5) * 0.6; }
      if (r.z < ROOM_B.minZ + 0.1) { r.z = ROOM_B.minZ + 0.1; r.angle = Math.PI - r.angle + (Math.random() - 0.5) * 0.6; }
      if (r.z > ROOM_B.maxZ - 0.1) { r.z = ROOM_B.maxZ - 0.1; r.angle = Math.PI - r.angle + (Math.random() - 0.5) * 0.6; }
      for (const f of BALL_FURN) {
        const dx = r.x - f.x, dz = r.z - f.z, d = Math.hypot(dx, dz);
        if (d < f.r + 0.06 && d > 1e-4) {
          r.x = f.x + dx / d * (f.r + 0.06); r.z = f.z + dz / d * (f.r + 0.06);
          r.angle += Math.PI * (0.6 + Math.random() * 0.5);
        }
      }
      for (let j = i + 1; j < roaches.length; j++) {
        const o = roaches[j];
        if (!o.used) continue;
        const dx = o.x - r.x, dz = o.z - r.z;
        const d = Math.hypot(dx, dz), rr = 0.17 * (r.size + o.size) * 0.5;
        if (d < rr) {
          const push = (rr - (d || 0.001)) * 0.5;
          const nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0;
          r.x -= nx * push; r.z -= nz * push; o.x += nx * push; o.z += nz * push;
        }
      }
      // cat scares nearby roaches into a dash
      const cdx = r.x - catRoot.position.x, cdz = r.z - catRoot.position.z;
      if (ai.moving && Math.hypot(cdx, cdz) < 0.45) { r.pause = false; r.angle = Math.atan2(cdx, cdz); r.speed = 2.0; }
      const wig = Math.sin(t * 28 + r.wig) * (r.pause ? 0.02 : 0.09);
      const s = r.size * r.scale;
      crowdDummy.position.set(r.x, 0.03, r.z);
      crowdDummy.rotation.set(0, r.angle + wig, 0);
      crowdDummy.scale.setScalar(Math.max(0.0001, s));
      crowdDummy.updateMatrix();
      roachBodyMesh.setMatrixAt(i, crowdDummy.matrix);
      roachLegMesh.setMatrixAt(i, crowdDummy.matrix);
    }
    roachBodyMesh.instanceMatrix.needsUpdate = true;
    roachLegMesh.instanceMatrix.needsUpdate = true;
    if (active !== roachStats.active) { roachStats.active = active; updateCrowdBadges(); }
    roachStats.despawning = desp;
    if (active < 20) floodFlags.roach20 = false;
    if (active < 60) floodFlags.roach60 = false;
  }

  function updateCrowdBadges() {
    const bb = document.querySelector('.slot-btn[data-id="crinkle"]');
    const rb = document.querySelector('.slot-btn[data-id="roach"]');
    [[bb, ballStats.active], [rb, roachStats.active]].forEach(([btn, n]) => {
      if (!btn) return;
      let badge = btn.querySelector('.count-badge');
      if (n <= 0) { if (badge) badge.remove(); return; }
      if (!badge) { badge = document.createElement('span'); badge.className = 'count-badge'; btn.appendChild(badge); }
      badge.textContent = n + '/100';
    });
  }

  // D. First-person Voxel Hand holding Snack
  const feedHand = new THREE.Group();
  feedHand.visible = false;
  scene.add(feedHand);
  const skinMat = new THREE.MeshLambertMaterial({ color: 0xd6a682 });
  const sleeveMat = new THREE.MeshLambertMaterial({ color: 0x3f4c3d });
  const armMesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.85), sleeveMat);
  armMesh.position.set(0.08, -0.05, 0.55);
  feedHand.add(armMesh);
  const palmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.16, 0.24), skinMat);
  palmMesh.position.set(0, 0, 0.08);
  feedHand.add(palmMesh);
  const snackItemSlot = new THREE.Group();
  snackItemSlot.position.set(-0.04, 0.08, -0.14);
  feedHand.add(snackItemSlot);
  const feedAnim = { active: false, t: 0 };

  function setHandSnackMesh(snackId) {
    while (snackItemSlot.children.length) snackItemSlot.remove(snackItemSlot.children[0]);
    if (snackId === 'churu') {
      const tube = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.34), new THREE.MeshLambertMaterial({ color: 0xe68d35 }));
      const paste = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.08), new THREE.MeshLambertMaterial({ color: 0xf4cf9b }));
      paste.position.z = -0.20;
      snackItemSlot.add(tube, paste);
    } else if (snackId === 'tuna') {
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.09, 8), new THREE.MeshLambertMaterial({ color: 0x9aa4ad, flatShading: true }));
      const meat = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.02, 8), new THREE.MeshLambertMaterial({ color: 0xc97b5d }));
      meat.position.y = 0.045;
      snackItemSlot.add(can, meat);
    } else if (snackId === 'freeze') {
      for (let i = 0; i < 3; i++) {
        const cube = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), new THREE.MeshLambertMaterial({ color: 0xe2d2ad }));
        cube.position.set((i - 1) * 0.06, (i % 2) * 0.03, -i * 0.04);
        snackItemSlot.add(cube);
      }
    } else if (snackId === 'catnip') {
      const clump = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), new THREE.MeshLambertMaterial({ color: 0x4f8a42, flatShading: true }));
      snackItemSlot.add(clump);
    } else if (snackId === 'fish') {
      const fish = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.30), new THREE.MeshLambertMaterial({ color: 0x7d848d }));
      snackItemSlot.add(fish);
    } else {
      const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.24, 6), new THREE.MeshLambertMaterial({ color: 0x6b3214, flatShading: true }));
      bottle.rotation.x = 0.5;
      snackItemSlot.add(bottle);
    }
  }

  // E. Retro Voxel Particles
  const particles = [];
  const particleGeo = new THREE.BoxGeometry(0.06, 0.06, 0.06);
  function spawnParticles(pos, colorHex, count = 8) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(particleGeo, mat);
      m.position.copy(pos).add(new THREE.Vector3((Math.random() - 0.5) * 0.35, Math.random() * 0.25, (Math.random() - 0.5) * 0.35));
      scene.add(m);
      particles.push({
        mesh: m,
        vel: new THREE.Vector3((Math.random() - 0.5) * 1.4, 1.0 + Math.random() * 1.2, (Math.random() - 0.5) * 1.2),
        life: 0.75 + Math.random() * 0.35,
      });
    }
  }


  // ========================
  // 7b. CAT LOCOMOTION & AI STATE MACHINE
  // ========================
  const ai = {
    mode: 'idle_sit',
    target: new THREE.Vector3(),
    hasTarget: false,
    speed: 0,
    phase: 0,
    moving: false,
    sitBlend: 1,
    roamTimer: 3.5,
    interestUntil: 0,
    interest: new THREE.Vector3(),
    pendingDest: null,   // 'box' | 'tree' after hopping down
    travelDest: null,    // 'box' | 'tree' walking toward
    snackUntil: 0,
    swat: 0,
    swatCd: 0,
    recoil: 0,
    lastWandMove: -1e9,
    lastWandSpeed: 0,
    pounce: 0,
  };
  const APPROACH = {
    box: new THREE.Vector3(-1.55, 0.026, 1.88),
    tree: new THREE.Vector3(-2.32, 0.026, 1.15),
  };
  const OBSTACLES = [
    { x: -1.55, z: 1.15, r: 0.64 },
    { x: -2.22, z: -1.32, r: 0.62 },
    { x: -2.32, z: 0.42, r: 0.60 },
    { x: 2.38, z: -1.05, r: 0.66 },
    { x: 1.58, z: 0.85, r: 0.30 },
    { x: 1.92, z: 1.55, r: 0.32 },
    { x: -1.72, z: -3.45, r: 1.10 },
    { x: 1.98, z: -3.15, r: 1.05 },
    { x: 0.18, z: -3.12, r: 1.25 },
  ];
  const WALK = { minX: -2.4, maxX: 2.4, minZ: -1.8, maxZ: 2.35 };

  function isWalkable(x, z, ignore) {
    if (x < WALK.minX || x > WALK.maxX || z < WALK.minZ || z > WALK.maxZ) return false;
    for (const o of OBSTACLES) {
      if (ignore && Math.hypot(o.x - ignore.x, o.z - ignore.z) < 0.01) continue;
      if (Math.hypot(x - o.x, z - o.z) < o.r) return false;
    }
    return true;
  }

  function clampWalkable(v, ignore) {
    v.x = clamp(v.x, WALK.minX, WALK.maxX);
    v.z = clamp(v.z, WALK.minZ, WALK.maxZ);
    for (let iter = 0; iter < 4; iter++) {
      for (const o of OBSTACLES) {
        if (ignore && Math.hypot(o.x - ignore.x, o.z - ignore.z) < 0.01) continue;
        const dx = v.x - o.x, dz = v.z - o.z;
        const d = Math.hypot(dx, dz);
        if (d < o.r) {
          const push = (o.r - d) + 0.01;
          if (d < 1e-4) { v.x += push; } else { v.x += dx / d * push; v.z += dz / d * push; }
        }
      }
    }
    v.x = clamp(v.x, WALK.minX, WALK.maxX);
    v.z = clamp(v.z, WALK.minZ, WALK.maxZ);
    return v;
  }

  function randomWalkPoint() {
    for (let i = 0; i < 30; i++) {
      const x = WALK.minX + Math.random() * (WALK.maxX - WALK.minX);
      const z = WALK.minZ + Math.random() * (WALK.maxZ - WALK.minZ);
      if (isWalkable(x, z) && Math.hypot(x - catRoot.position.x, z - catRoot.position.z) > 0.7) return new THREE.Vector3(x, 0.025, z);
    }
    return new THREE.Vector3(0.1, 0.025, 1.2);
  }

  function setTarget(v, ignore) {
    ai.target.copy(v);
    ai.target.y = 0.025;
    clampWalkable(ai.target, ignore);
    ai.hasTarget = true;
  }

  function faceToward(x, z, dt, rate = 7) {
    const dx = x - catRoot.position.x, dz = z - catRoot.position.z;
    if (Math.hypot(dx, dz) < 0.05) return;
    const yaw = Math.atan2(dx, dz);
    let diff = yaw - catRoot.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    catRoot.rotation.y += diff * Math.min(1, dt * rate);
    catRoot.rotation.y = clamp(catRoot.rotation.y, -0.30, 0.30);
  }

  function stepToward(dt, speed, stopDist) {
    if (!ai.hasTarget) return true;
    const dx = ai.target.x - catRoot.position.x;
    const dz = ai.target.z - catRoot.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= stopDist) { ai.speed = 0; return true; }
    faceToward(ai.target.x, ai.target.z, dt, 8);
    const step = Math.min(dist - stopDist, speed * dt);
    const nx = catRoot.position.x + dx / dist * step;
    const nz = catRoot.position.z + dz / dist * step;
    const p = new THREE.Vector3(nx, 0, nz);
    const before = p.clone();
    clampWalkable(p, ai.travelDest ? APPROACH[ai.travelDest] && OBSTACLES.find(o => Math.hypot(o.x - LOCATIONS[ai.travelDest].x, o.z - LOCATIONS[ai.travelDest].z) < 0.05) : null);
    catRoot.position.x = p.x;
    catRoot.position.z = p.z;
    ai.moving = true;
    ai.speed = speed;
    ai.phase += dt * (speed > 1.2 ? 13 : 8.5);
    return false;
  }

  function startHop(locKey) {
    jumpAnim.active = true;
    jumpAnim.t = 0;
    jumpAnim.from.copy(catRoot.position);
    jumpAnim.to.copy(LOCATIONS[locKey]);
    jumpAnim.dest = locKey;
    state.location = locKey;
    ai.hasTarget = false;
    ai.travelDest = null;
    playSfx('hop');
  }

  function requestVisit(dest) {
    // dest: 'box' | 'tree' | 'rug'
    if (jumpAnim.active) return;
    if (dest === 'rug' || state.location === dest) {
      if (state.location !== 'rug') {
        const from = state.location;
        jumpAnim.active = true;
        jumpAnim.t = 0;
        jumpAnim.from.copy(catRoot.position);
        jumpAnim.to.copy(APPROACH[from]);
        jumpAnim.dest = 'rug';
        state.location = 'rug';
        ai.mode = 'roaming';
        playSfx('hop');
      }
      return;
    }
    if (state.location !== 'rug') {
      // hop down first, then walk to the other spot
      const from = state.location;
      jumpAnim.active = true;
      jumpAnim.t = 0;
      jumpAnim.from.copy(catRoot.position);
      jumpAnim.to.copy(APPROACH[from]);
      jumpAnim.dest = 'rug';
      state.location = 'rug';
      ai.pendingDest = dest;
      playSfx('hop');
      return;
    }
    ai.travelDest = dest;
    ai.mode = 'travel_' + dest;
    setTarget(APPROACH[dest], { x: LOCATIONS[dest].x, z: LOCATIONS[dest].z });
  }

  const crowdChasePos = new THREE.Vector3();
  function updateCatAI(dt, t) {
    ai.moving = false;
    const now = performance.now();
    if (jumpAnim.active) return;
    if (trick.active) { ai.moving = false; return; }
    if (state.location !== 'rug') {
      ai.mode = state.location === 'box' ? 'in_box' : 'on_tree';
      // face the player
      faceToward(catRoot.position.x * 0.5, catRoot.position.z + 4, dt, 2.5);
      return;
    }
    if (ai.pendingDest) {
      const d = ai.pendingDest; ai.pendingDest = null;
      requestVisit(d);
      return;
    }

    const wandOn = wandGroup.visible;
    const wandBusy = wandOn && (now - ai.lastWandMove < 1400);
    const laserOn = laserDot.visible && state.laserActive;
    const laserFloor = laserOn && laserDot.position.y < 0.35;

    if (ai.travelDest) {
      const dest = ai.travelDest;
      const arrived = stepToward(dt, 1.25, 0.26);
      if (arrived) {
        ai.travelDest = null;
        startHop(dest);
      }
      return;
    }

    if (now < ai.snackUntil) {
      ai.mode = 'approaching_snack';
      const snackSpot = new THREE.Vector3(catRoot.position.x, 0.026, 2.1);
      if (!ai.hasTarget || ai.mode !== 'approaching_snack') setTarget(snackSpot);
      setTarget(snackSpot);
      stepToward(dt, 1.35, 0.1);
      faceToward(0.6, 4.0, dt, 4);
      return;
    }

    if (laserFloor) {
      ai.mode = 'chasing_laser';
      setTarget(laserDot.position);
      const d = Math.hypot(laserDot.position.x - catRoot.position.x, laserDot.position.z - catRoot.position.z);
      if (d > 0.32) {
        stepToward(dt, 1.75, 0.22);
      } else {
        ai.speed = 0;
        faceToward(laserDot.position.x, laserDot.position.z, dt, 10);
        ai.swatCd -= dt;
        if (ai.swatCd <= 0) { ai.swat = 1; ai.swatCd = 0.55 + Math.random() * 0.4; }
      }
      return;
    }
    if (laserOn) {
      // dot on a wall: trot toward the wall base under it and stare up
      ai.mode = 'chasing_laser';
      faceToward(laserDot.position.x, laserDot.position.z, dt, 6);
      return;
    }

    if ((ballStats.active > 0 || roachStats.active > 0) && nearestCrowd(ballStats.active > 0 ? balls : roaches, crowdChasePos)) {
      ai.mode = 'chasing_prop';
      const obj = crowdChasePos;
      setTarget(obj);
      const d = Math.hypot(obj.x - catRoot.position.x, obj.z - catRoot.position.z);
      if (d > 0.42) stepToward(dt, 1.6, 0.34);
      else {
        faceToward(obj.x, obj.z, dt, 10);
        ai.swatCd -= dt;
        if (ai.swatCd <= 0) { ai.swat = 1; ai.pounce = 1; ai.swatCd = 0.7; }
      }
      return;
    }

    if (wandBusy) {
      ai.mode = 'stalking_wand';
      const fast = ai.lastWandSpeed > 3.6 || ai.recoil > 0;
      const wp = wandGroup.position;
      if (fast) {
        // whipped like a windmill: recoil a step back and squint
        ai.recoil = Math.max(0, ai.recoil - dt);
        const away = new THREE.Vector3(catRoot.position.x - (wp.x - catRoot.position.x) * 0.4, 0.025, catRoot.position.z - 0.35);
        setTarget(away);
        stepToward(dt, 0.9, 0.05);
        faceToward(wp.x, wp.z, dt, 6);
      } else {
        const d = Math.hypot(wp.x - catRoot.position.x, wp.z - catRoot.position.z);
        setTarget(wp);
        if (d > 0.85) stepToward(dt, 1.05, 0.75);
        else {
          faceToward(wp.x, wp.z, dt, 8);
          ai.swatCd -= dt;
          if (d < 1.25 && ai.swatCd <= 0 && ai.lastWandSpeed > 0.25) { ai.swat = 1; ai.swatCd = 0.8 + Math.random() * 0.5; }
        }
      }
      return;
    }

    // Autonomous roaming
    if (ai.mode === 'roaming' && ai.hasTarget) {
      const arrived = stepToward(dt, 0.85, 0.08);
      if (arrived) {
        ai.mode = 'idle_sit';
        ai.hasTarget = false;
        ai.roamTimer = 4 + Math.random() * 4;
        ai.interestUntil = now + 1800 + Math.random() * 1500;
        const spots = [new THREE.Vector3(0, 1.2, 6), boxGroup.position, tvGroup.position, bowlGroup.position, deskGroup.position];
        ai.interest.copy(spots[Math.floor(Math.random() * spots.length)]);
      }
      return;
    }
    ai.mode = 'idle_sit';
    if (now < ai.interestUntil) faceToward(ai.interest.x, ai.interest.z, dt, 2.5);
    else faceToward(catRoot.position.x + (0 - catRoot.position.x) * 0.3, catRoot.position.z + 5, dt, 1.5);
    ai.roamTimer -= dt;
    if (ai.roamTimer <= 0) {
      ai.mode = 'roaming';
      setTarget(randomWalkPoint());
    }
  }

  // Jump animation state
  const jumpAnim = { active: false, t: 0, from: new THREE.Vector3(), to: new THREE.Vector3(), dest: 'rug' };
  function hopCatTo(locKey) {
    if (state.location === locKey && !jumpAnim.active) return;
    jumpAnim.active = true;
    jumpAnim.t = 0;
    jumpAnim.from.copy(catRoot.position);
    jumpAnim.to.copy(LOCATIONS[locKey]);
    state.location = locKey;
    playSfx('hop');
  }

  // ========================
  // 8. DIALOGUE, EXPRESSION & HUD ENGINE
  // ========================
  const moodSegsEl = document.getElementById('moodSegs');
  const hungerSegsEl = document.getElementById('hungerSegs');
  const exprBadgeEl = document.getElementById('exprBadge');
  const subTextEl = document.getElementById('subText');
  const muteBtnEl = document.getElementById('muteBtn');

  const moodSprites = [];
  const moodTexCache = {};
  const MOOD_ICON = {
    yell: '💢', sweat: '💦', love: '💖', bliss: '✨', sleepy: '💤',
    shocked: '❓', crying: '💧', catnip_high: '✨', derp: '❓', smirk: '✨',
  };
  function moodTexture(icon) {
    if (moodTexCache[icon]) return moodTexCache[icon];
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 128, 128);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (icon === '💢') {
      ctx.strokeStyle = '#e23a3a';
      ctx.lineWidth = 9;
      const cx = 64, cy = 64;
      for (const ang of [0.6, 2.2, 3.8, 5.4]) {
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * 16, cy + Math.sin(ang) * 16);
        ctx.quadraticCurveTo(cx + Math.cos(ang + 0.5) * 34, cy + Math.sin(ang + 0.5) * 34, cx + Math.cos(ang) * 50, cy + Math.sin(ang) * 50);
        ctx.stroke();
      }
    } else if (icon === '💦' || icon === '💧') {
      const drops = icon === '💦' ? [[46, 70, 1], [78, 52, 0.78], [86, 86, 0.62]] : [[64, 68, 1.15]];
      for (const [x, y, s] of drops) {
        ctx.fillStyle = icon === '💦' ? '#6ec4f2' : '#7eb6ea';
        ctx.beginPath();
        ctx.moveTo(x, y - 28 * s);
        ctx.bezierCurveTo(x + 20 * s, y - 4 * s, x + 18 * s, y + 22 * s, x, y + 24 * s);
        ctx.bezierCurveTo(x - 18 * s, y + 22 * s, x - 20 * s, y - 4 * s, x, y - 28 * s);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath();
        ctx.ellipse(x - 6 * s, y + 2 * s, 4 * s, 6 * s, -0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (icon === '💖') {
      ctx.fillStyle = '#ff5d8f';
      ctx.beginPath();
      ctx.moveTo(64, 104);
      ctx.bezierCurveTo(18, 72, 16, 36, 42, 30);
      ctx.bezierCurveTo(56, 26, 64, 40, 64, 48);
      ctx.bezierCurveTo(64, 40, 72, 26, 86, 30);
      ctx.bezierCurveTo(112, 36, 110, 72, 64, 104);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath();
      ctx.ellipse(46, 48, 7, 5, -0.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (icon === '✨') {
      const star = (cx, cy, r, col) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = -Math.PI / 2 + i * Math.PI / 4;
          const rr = i % 2 === 0 ? r : r * 0.38;
          const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
      };
      star(58, 66, 40, '#ffd45a');
      star(96, 34, 16, '#fff1b0');
      star(30, 96, 12, '#ffe08a');
    } else if (icon === '💤') {
      ctx.fillStyle = '#d7ecff';
      ctx.strokeStyle = '#7aa7d6';
      ctx.lineWidth = 3;
      ctx.font = 'bold 54px sans-serif';
      ctx.fillText('Z', 28, 78);
      ctx.font = 'bold 38px sans-serif';
      ctx.fillText('Z', 68, 52);
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText('Z', 92, 32);
    } else if (icon === '❓') {
      ctx.fillStyle = '#ffe08a';
      ctx.font = 'bold 92px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', 64, 68);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    moodTexCache[icon] = tex;
    return tex;
  }
  function spawnMoodIcon(exprKey) {
    const icon = MOOD_ICON[exprKey];
    if (!icon) return;
    for (let i = moodSprites.length - 1; i >= 0; i--) {
      scene.remove(moodSprites[i].spr);
      moodSprites[i].spr.material.dispose();
      moodSprites.splice(i, 1);
    }
    const mat = new THREE.SpriteMaterial({ map: moodTexture(icon), transparent: true, depthWrite: false, depthTest: false });
    const spr = new THREE.Sprite(mat);
    spr.scale.set(0.52, 0.52, 1);
    spr.renderOrder = 20;
    const hw = new THREE.Vector3();
    headGroup.getWorldPosition(hw);
    spr.position.copy(hw).add(new THREE.Vector3(0.42 + Math.random() * 0.12, 0.46, 0.28));
    scene.add(spr);
    moodSprites.push({ spr, life: 1.45, max: 1.45, vy: 0.36 });
  }

  function setExpression(exprKey, opts = {}) {
    if (!faceTextures[exprKey]) return;
    const changed = state.expr !== exprKey;
    state.expr = exprKey;
    faceMat.map = faceTextures[exprKey];
    faceMat.emissiveMap = faceTextures[exprKey];
    faceMat.needsUpdate = true;
    if (changed || opts.forcePop) {
      state.headPop = 1.0;
      state.exprPopT = 0;
      if (opts.mood !== false) spawnMoodIcon(exprKey);
    }
    if (EXPR_META[exprKey]) exprBadgeEl.textContent = EXPR_META[exprKey].cn;
  }

  // --- Reading-time lock & cooldown ---
  // continuous toy chatter: cannot overwrite until typing finished + digest (lock >= 4.2s from line start)
  // discrete clicks (snacks/props/overfed/laser_rage/pet_annoyed): short 1.5s guard, then queued until current line finishes typing
  // idle chatter: every 18-26s and only when no subtitle is showing
  const speech = {
    startAt: -1e9, lockUntil: 0, discreteUntil: 0, typingEndAt: 0,
    fadeAt: 1e18, hideAt: 1e18, showing: true, pending: null, linesSpoken: 0,
  };
  const subtitleBoxEl = document.querySelector('.subtitle-box');
  if (subtitleBoxEl) subtitleBoxEl.style.transition = 'opacity 0.6s ease';

  function armSpeechTimers(text, expr, now) {
    const rate = (EXPR_META[expr]?.rate || 55) / 1000;
    const typingMs = text.length * rate * 1000;
    const digestMs = clamp(2600 + text.length * 45, 2600, 3500);
    speech.startAt = now;
    speech.typingEndAt = now + typingMs;
    speech.lockUntil = Math.max(now + typingMs + digestMs, now + 4200);
    speech.discreteUntil = now + 1500;
    speech.fadeAt = now + typingMs + 4500;
    speech.hideAt = speech.fadeAt + 650;
    speech.showing = true;
    speech.linesSpoken++;
    if (subtitleBoxEl) subtitleBoxEl.style.opacity = '1';
  }

  function sayCategory(cat, overrideExpr = null, priority = 'discrete') {
    const now = performance.now();
    if (priority === 'continuous') {
      if (now < speech.lockUntil) return null;
    } else if (priority === 'idle') {
      if (speech.showing || now < speech.lockUntil) { state.idleTimer = 2.5; return null; }
    } else {
      const typing = state.subtitleIdx < state.subtitleFull.length;
      if (now < speech.discreteUntil || (typing && now < speech.typingEndAt + 200)) {
        speech.pending = { cat, overrideExpr };
        return null;
      }
    }
    speech.pending = null;
    const line = pickLine(cat);
    const expr = situationalExpr(cat, line.expr, overrideExpr);
    setExpression(expr);
    state.subtitleFull = line.text;
    state.subtitleShown = '';
    state.subtitleIdx = 0;
    state.subtitleTimer = 0;
    state.subtitleRate = (EXPR_META[expr]?.rate || 55) / 1000;
    state.idleTimer = 18 + Math.random() * 8;
    armSpeechTimers(line.text, expr, now);
    subTextEl.textContent = '';
    if (expr === 'yell' || expr === 'shocked') {
      state.shakeTime = 0.25;
      state.shakeAmp = expr === 'yell' ? 0.045 : 0.025;
    }
    return line;
  }

  function renderHud() {
    const moodFilled = Math.round((state.mood / 100) * 8);
    const hungerFilled = Math.round((state.hunger / 100) * 8);
    moodSegsEl.innerHTML = '';
    hungerSegsEl.innerHTML = '';
    for (let i = 0; i < 8; i++) {
      const s1 = document.createElement('span');
      s1.className = 'seg amber' + (i < moodFilled ? ' on' : '');
      moodSegsEl.appendChild(s1);
      const s2 = document.createElement('span');
      s2.className = 'seg green' + (i < hungerFilled ? ' on' : '');
      hungerSegsEl.appendChild(s2);
    }
  }

  function applyComboBonus(toolId) {
    const now = performance.now();
    if (state.lastToolUsed && state.lastToolUsed !== toolId && (now - state.lastComboTime) < 6000) {
      state.mood = clamp(state.mood + 3, 0, 100);
    }
    state.lastToolUsed = toolId;
    state.lastComboTime = now;
  }

  // ========================
  // 9. GAMEPLAY ACTIONS
  // ========================
  const SNACK_CFG = {
    churu:  { cat: 'snack_churu',  mood: 12, hunger: 16, irr: -15, color: 0xf0a642 },
    tuna:   { cat: 'snack_tuna',   mood: 16, hunger: 28, irr: -20, color: 0xe68466 },
    freeze: { cat: 'snack_freeze', mood: 9,  hunger: 14, irr: -8,  color: 0xe8d9b4 },
    catnip: { cat: 'snack_catnip', mood: 22, hunger: 4,  irr: -35, color: 0x6cd458, bypassFull: true },
    fish:   { cat: 'snack_fish',   mood: -6, hunger: 15, irr: 18,  color: 0x9aa4b0 },
    tea:    { cat: 'snack_tea',    mood: 10, hunger: 18, irr: -5,  color: 0x9c5522 },
  };

  function feedSnack(snackId) {
    const cfg = SNACK_CFG[snackId];
    if (!cfg) return;
    ensureAudio();
    setHandSnackMesh(snackId);
    feedHand.visible = true;
    feedAnim.active = true;
    feedAnim.t = 0;
    if (state.location === 'rug') { ai.snackUntil = performance.now() + 2600; ai.travelDest = null; }
    else { state.headPop = 1.0; }

    if (state.hunger >= 90 && !cfg.bypassFull) {
      state.irritation = clamp(state.irritation + 12, 0, 100);
      sayCategory('overfed');
      spawnParticles(catRoot.position.clone().add(new THREE.Vector3(0, 1.0, 0.25)), 0x999999, 6);
      renderHud();
      return;
    }

    playSfx('eat');
    state.mood = clamp(state.mood + cfg.mood, 0, 100);
    state.hunger = clamp(state.hunger + cfg.hunger, 0, 100);
    state.irritation = clamp(state.irritation + cfg.irr, 0, 100);
    applyComboBonus('snack_' + snackId);
    if (snackId === 'catnip') state.catnipTrip = 4.2;
    sayCategory(cfg.cat);
    spawnParticles(catRoot.position.clone().add(new THREE.Vector3(0, 0.95, 0.3)), cfg.color, 10);
    renderHud();
  }

  let bowlShake = 0;
  let bagRustle = 0;

  function triggerProp(propId) {
    ensureAudio();
    applyComboBonus('prop_' + propId);
    if (propId === 'box') {
      requestVisit(state.location === 'box' ? 'rug' : 'box');
      state.mood = clamp(state.mood + 8, 0, 100);
      state.irritation = clamp(state.irritation - 10, 0, 100);
      sayCategory('prop_box');
    } else if (propId === 'tree') {
      requestVisit(state.location === 'tree' ? 'rug' : 'tree');
      state.mood = clamp(state.mood + 9, 0, 100);
      state.irritation = clamp(state.irritation - 8, 0, 100);
      sayCategory('prop_tree');
    } else if (propId === 'tv') {
      state.tvOn = !state.tvOn;
      playSfx('switch');
      tvLight.intensity = state.tvOn ? 2.4 : 0.0;
      tvScreenMat.color.setHex(state.tvOn ? 0xffffff : 0x222629);
      updateTvAudio();
      state.mood = clamp(state.mood + 3, 0, 100);
      state.irritation = clamp(state.irritation + 4, 0, 100);
      sayCategory('prop_tv');
    } else if (propId === 'lamp') {
      state.lampOn = !state.lampOn;
      playSfx('switch');
      lampLight.intensity = state.lampOn ? 2.8 : 0.0;
      keyLight.intensity = state.lampOn ? 1.05 : 0.76;
      hemiLight.intensity = state.lampOn ? 0.42 : 0.30;
      lampBulbMat.color.setHex(state.lampOn ? 0xfff3d4 : 0x5c4f40);
      state.mood = clamp(state.mood + 2, 0, 100);
      state.irritation = clamp(state.irritation + 5, 0, 100);
      sayCategory('prop_lamp');
    } else if (propId === 'bag') {
      playSfx('crinkle');
      bagRustle = 0.7;
      state.mood = clamp(state.mood - 4, 0, 100);
      state.irritation = clamp(state.irritation + 22, 0, 100);
      sayCategory('prop_bag', 'shocked');
      spawnParticles(bagGroup.position.clone().add(new THREE.Vector3(0, 0.3, 0)), 0xe8e5dc, 8);
    } else if (propId === 'bowl') {
      playSfx('clang');
      bowlShake = 0.6;
      state.mood = clamp(state.mood - 6, 0, 100);
      state.irritation = clamp(state.irritation + 25, 0, 100);
      sayCategory('prop_bowl');
      spawnParticles(bowlGroup.position.clone().add(new THREE.Vector3(0, 0.25, 0)), 0xcbd4de, 7);
    }
    renderHud();
  }

  function triggerPet() {
    ensureAudio();
    const now = performance.now();
    if (now - state.lastPetTime < 2600) state.petStreak++;
    else state.petStreak = 1;
    state.lastPetTime = now;

    const annoyed = state.petStreak >= 3 || state.irritation >= 50 || state.mood <= 25;
    if (annoyed) {
      state.mood = clamp(state.mood - 5, 0, 100);
      state.irritation = clamp(state.irritation + 18, 0, 100);
      sayCategory('pet_annoyed');
      spawnParticles(catRoot.position.clone().add(new THREE.Vector3(0, 1.15, 0.2)), 0xe04838, 8);
    } else {
      state.mood = clamp(state.mood + 7, 0, 100);
      state.irritation = clamp(state.irritation - 8, 0, 100);
      applyComboBonus('pet');
      sayCategory('pet_good', null, 'continuous');
      spawnParticles(catRoot.position.clone().add(new THREE.Vector3(0, 1.15, 0.2)), 0xf2ba49, 8);
    }
    renderHud();
  }

  // ========================
  // 10. POINTER & RAYCAST INTERACTION
  // ========================
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2(0, 0);
  const wandTarget = new THREE.Vector3(1.25, 1.85, 1.6);
  let prevPointer = { x: 0, y: 0, t: 0 };
  let wandEnergy = 0;
  let lastWandSpeak = 0;
  let pointerDown = false;

  function getNdc(ev) {
    const r = canvas.getBoundingClientRect();
    const cx = ev.touches ? ev.touches[0].clientX : ev.clientX;
    const cy = ev.touches ? ev.touches[0].clientY : ev.clientY;
    return {
      x: ((cx - r.left) / r.width) * 2 - 1,
      y: -((cy - r.top) / r.height) * 2 + 1,
    };
  }

  function onPointerMove(ev) {
    if (pointerDown && pan.allowed) {
      const dx = ev.clientX - pan.startX;
      const dy = ev.clientY - pan.startY;
      if (!pan.dragging && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 0.8) {
        pan.dragging = true;
        pan.moved = true;
        pan.pending = null;
        spam.active = false;
        hidePanTip();
      }
      if (pan.dragging) {
        applyPanDrag(ev.clientX);
        return;
      }
    }
    const ndc = getNdc(ev);
    pointerNdc.set(ndc.x, ndc.y);
    const now = performance.now();
    const dt = Math.max(8, now - prevPointer.t);
    const dist = Math.hypot(ndc.x - prevPointer.x, ndc.y - prevPointer.y);
    const speed = (dist / dt) * 1000;
    prevPointer = { x: ndc.x, y: ndc.y, t: now };

    if (state.activeTab === 'toys' && state.activeToy === 'wand') {
      wandTarget.set(clamp(ndc.x * 3.6, -3.8, 3.8), clamp(1.35 + ndc.y * 0.9, 0.7, 2.4), 2.2);
      if (dist > 0.004) { ai.lastWandMove = now; ai.lastWandSpeed = speed; }
      if (speed > 3.6) ai.recoil = 0.8;
      if (pointerDown || dist > 0.015) {
        wandEnergy = Math.min(10, wandEnergy + speed * 0.14);
        if (now - lastWandSpeak > 1550) {
          if (speed > 3.6 || wandEnergy > 5.8) {
            lastWandSpeak = now;
            wandEnergy = 0;
            playSfx('whoosh');
            state.mood = clamp(state.mood - 4, 0, 100);
            state.hunger = clamp(state.hunger - 1, 0, 100);
            state.irritation = clamp(state.irritation + 28, 0, 100);
            sayCategory('wand_fast', null, 'continuous');
            renderHud();
          } else if (pointerDown && dist > 0.04) {
            lastWandSpeak = now;
            state.mood = clamp(state.mood + 6, 0, 100);
            state.hunger = clamp(state.hunger - 1, 0, 100);
            state.irritation = clamp(state.irritation - 2, 0, 100);
            applyComboBonus('wand');
            sayCategory('wand_normal', null, 'continuous');
            renderHud();
          }
        }
      }
    }

    if (spam.active && pointerDown) floorPointFromPointer(spam.point);

    if (state.activeTab === 'toys' && state.activeToy === 'laser') {
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects([floorMesh, rugMesh, backWall, leftWall, rightWall]);
      if (hits.length) {
        laserDot.visible = true;
        laserDot.position.copy(hits[0].point).addScaledVector(hits[0].face.normal, 0.02);
        laserLight.position.copy(laserDot.position);
        laserLight.intensity = 1.6;
        state.laserActive = true;
      }
    }
  }

  function onPointerDown(ev) {
    ensureAudio();
    pointerDown = true;
    const rect0 = canvas.getBoundingClientRect();
    const px = ev.clientX, py = ev.clientY;
    const upper = (py - rect0.top) / rect0.height < 0.42;
    pan.startX = px; pan.startY = py; pan.lastX = px; pan.lastT = performance.now();
    pan.moved = false; pan.dragging = false; pan.vel = 0;
    pan.startUpper = upper;
    pan.allowed = panAllowedForGesture(ev, upper);
    pan.pending = null;
    const deferTap = pan.allowed && !(state.activeTab === 'toys' && (state.activeToy === 'wand' || state.activeToy === 'laser'));
    if (deferTap) {
      pan.pending = { x: px, y: py, ev };
      // crowd hold-to-spam still arms, but only fires if the finger stays put
      if (state.activeTab === 'toys' && (state.activeToy === 'crinkle' || state.activeToy === 'roach')) {
        const ndc0 = getNdc(ev);
        pointerNdc.set(ndc0.x, ndc0.y);
        floorPointFromPointer(spam.point);
        spam.active = true;
        spam.kind = state.activeToy;
        spam.timer = 0;
        spam.sinceDown = 0;
        spam.armedOnly = true;
      }
      return;
    }
    const ndc = getNdc(ev);
    pointerNdc.set(ndc.x, ndc.y);
    raycaster.setFromCamera(pointerNdc, camera);

    // Crowd toys: click anywhere in the room throws one toward that spot; hold to spam
    if (state.activeTab === 'toys' && (state.activeToy === 'crinkle' || state.activeToy === 'roach')) {
      floorPointFromPointer(spam.point);
      spam.active = true;
      spam.kind = state.activeToy;
      spam.timer = 0;
      spam.sinceDown = 0;
      if (state.activeToy === 'crinkle') spawnCrinkleBall(spam.point);
      else spawnFakeRoach(spam.point);
      return;
    }

    // Check direct click on cat
    const catHits = raycaster.intersectObject(catRoot, true);
    if (catHits.length && (state.activeToy === 'pet' || state.activeTab !== 'toys')) {
      triggerPet();
      return;
    }

    // Check direct click on room props
    const propHits = raycaster.intersectObjects(clickableProps, true);
    if (propHits.length && state.activeToy !== 'laser' && state.activeToy !== 'wand') {
      let obj = propHits[0].object;
      while (obj && !obj.userData.propId) obj = obj.parent;
      if (obj && obj.userData.propId === 'fireplace') {
        fireIsOn = room.toggleFireplace();
        playSfx('switch');
        sayCategory('prop_tv');
        return;
      }
      if (obj && obj.userData.propId === 'xmastree') {
        room.toggleXmasTree();
        playSfx('switch');
        sayCategory('prop_tree');
        return;
      }
      if (obj && obj.userData.propId) {
        triggerProp(obj.userData.propId);
        return;
      }
    }

    if (state.activeTab === 'toys') {
      if (state.activeToy === 'crinkle') spawnCrinkleBall();
      else if (state.activeToy === 'roach') spawnFakeRoach();
      else if (state.activeToy === 'pet') triggerPet();
      else if (state.activeToy === 'laser') {
        onPointerMove(ev);
        if (performance.now() - state.lastActionTime > 1200) {
          state.lastActionTime = performance.now();
          state.mood = clamp(state.mood + 4, 0, 100);
          sayCategory('laser_chase', null, 'continuous');
          renderHud();
        }
      } else if (state.activeToy === 'wand') {
        onPointerMove(ev);
        if (performance.now() - lastWandSpeak > 950) {
          lastWandSpeak = performance.now();
          playSfx('whoosh');
          state.mood = clamp(state.mood + 6, 0, 100);
          applyComboBonus('wand');
          sayCategory('wand_normal', null, 'continuous');
          renderHud();
        }
      }
    }
  }

  function onPointerUp(ev) {
    const wasPanning = pan.dragging;
    const pending = pan.pending;
    pan.dragging = false;
    pan.pending = null;
    pointerDown = false;
    if (wasPanning) { spam.active = false; return; }
    if (pending) {
      spam.armedOnly = false;
      if (!spam.fired) performTap(pending.ev);
      spam.fired = false;
      spam.active = false;
      return;
    }
    spam.active = false;
  }
  window.addEventListener('pointercancel', () => { pan.dragging = false; pan.pending = null; pointerDown = false; spam.active = false; });

  function performTap(ev) {
    const ndc = getNdc(ev);
    pointerNdc.set(ndc.x, ndc.y);
    raycaster.setFromCamera(pointerNdc, camera);

    if (state.activeTab === 'toys' && (state.activeToy === 'crinkle' || state.activeToy === 'roach')) {
      floorPointFromPointer(spam.point);
      if (state.activeToy === 'crinkle') spawnCrinkleBall(spam.point);
      else spawnFakeRoach(spam.point);
      return;
    }

    const catHits = raycaster.intersectObject(catRoot, true);
    if (catHits.length && (state.activeToy === 'pet' || state.activeTab !== 'toys')) {
      triggerPet();
      return;
    }

    const propHits = raycaster.intersectObjects(clickableProps, true);
    if (propHits.length && state.activeToy !== 'laser' && state.activeToy !== 'wand') {
      let obj = propHits[0].object;
      while (obj && !obj.userData.propId) obj = obj.parent;
      if (obj && obj.userData.propId === 'fireplace') {
        fireIsOn = room.toggleFireplace();
        playSfx('switch');
        sayCategory('prop_tv');
        return;
      }
      if (obj && obj.userData.propId === 'xmastree') {
        room.toggleXmasTree();
        playSfx('switch');
        sayCategory('prop_tree');
        return;
      }
      if (obj && obj.userData.propId) {
        triggerProp(obj.userData.propId);
        return;
      }
    }

    if (state.activeTab === 'toys') {
      if (state.activeToy === 'pet') triggerPet();
    }
  }

  // Hold-to-spam: while holding on the canvas with 响纸球 / 假蟑螂 selected, fire one every ~85ms
  const spam = { active: false, kind: '', timer: 0, sinceDown: 0, point: new THREE.Vector3(), fired: false, armedOnly: false };
  function updateSpam(dt) {
    if (!spam.active || !pointerDown || pan.dragging) return;
    if (state.activeTab !== 'toys' || state.activeToy !== spam.kind) { spam.active = false; return; }
    spam.sinceDown += dt;
    if (spam.sinceDown < 0.28) return; // short hold threshold so a normal click stays a single throw
    spam.timer += dt;
    while (spam.timer >= 0.085) {
      spam.timer -= 0.085;
      floorPointFromPointer(spam.point);
      if (spam.kind === 'crinkle') spawnCrinkleBall(spam.point);
      else spawnFakeRoach(spam.point);
      spam.fired = true;
    }
  }


  // ========================
  // 10b. HORIZONTAL SWIPE ROOM PANNING
  // ========================
  const PAN_LIMIT = 0.44;
  const pan = { angle: 0, vel: 0, dragging: false, moved: false, allowed: false, startX: 0, startY: 0, lastX: 0, lastT: 0, pending: null, startUpper: false };
  const recenterBtn = document.getElementById('recenterBtn');
  const panTip = document.getElementById('panTip');
  let panTipHidden = false;
  function hidePanTip() {
    if (panTipHidden || !panTip) return;
    panTipHidden = true;
    panTip.classList.add('gone');
  }
  setTimeout(hidePanTip, 4200);
  if (recenterBtn) recenterBtn.addEventListener('click', (e) => { e.stopPropagation(); pan.angle = 0; pan.vel = 0; });

  function panAllowedForGesture(ev, upper) {
    const wandOrLaser = state.activeTab === 'toys' && (state.activeToy === 'wand' || state.activeToy === 'laser');
    if (wandOrLaser) return upper;
    return true;
  }

  function applyPanDrag(clientX) {
    const r = canvas.getBoundingClientRect();
    const dx = clientX - pan.lastX;
    pan.lastX = clientX;
    // drag left -> look right (content follows the finger)
    const dAngle = -(dx / Math.max(1, r.width)) * 1.55;
    pan.angle += dAngle;
    const now = performance.now();
    const dtm = Math.max(8, now - pan.lastT);
    pan.vel = dAngle / (dtm / 1000);
    pan.lastT = now;
    // soft rubber band past the limits
    if (pan.angle > PAN_LIMIT) pan.angle = PAN_LIMIT + (pan.angle - PAN_LIMIT) * 0.35;
    if (pan.angle < -PAN_LIMIT) pan.angle = -PAN_LIMIT + (pan.angle + PAN_LIMIT) * 0.35;
    pan.angle = clamp(pan.angle, -PAN_LIMIT - 0.08, PAN_LIMIT + 0.08);
  }

  function updatePan(dt) {
    if (!pan.dragging) {
      pan.angle += pan.vel * dt;
      pan.vel *= Math.exp(-dt * 4.2);
      if (Math.abs(pan.vel) < 0.01) pan.vel = 0;
      if (pan.angle > PAN_LIMIT) { pan.angle += (PAN_LIMIT - pan.angle) * Math.min(1, dt * 8); pan.vel = 0; }
      if (pan.angle < -PAN_LIMIT) { pan.angle += (-PAN_LIMIT - pan.angle) * Math.min(1, dt * 8); pan.vel = 0; }
    }
    if (recenterBtn) recenterBtn.classList.toggle('show', Math.abs(pan.angle) > 0.08);
  }

  window.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowLeft' || ev.key === 'a' || ev.key === 'A') { pan.angle = clamp(pan.angle - 0.12, -PAN_LIMIT, PAN_LIMIT); pan.vel = 0; hidePanTip(); }
    if (ev.key === 'ArrowRight' || ev.key === 'd' || ev.key === 'D') { pan.angle = clamp(pan.angle + 0.12, -PAN_LIMIT, PAN_LIMIT); pan.vel = 0; hidePanTip(); }
  });

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  // ========================
  // 11. HOTBAR UI WIRING
  // ========================
  const ITEMS = {
    toys: [
      { id: 'wand',    label: '逗猫棒', icon: '🪶' },
      { id: 'laser',   label: '激光笔', icon: '🔴' },
      { id: 'crinkle', label: '响纸球', icon: '🪩' },
      { id: 'roach',   label: '假蟑螂', icon: '🪳' },
      { id: 'pet',     label: '徒手撸', icon: '✋' },
    ],
    snacks: [
      { id: 'churu',  label: '猫条',   icon: '🥖' },
      { id: 'tuna',   label: '金枪鱼', icon: '🥫' },
      { id: 'freeze', label: '冻干鸡', icon: '🧊' },
      { id: 'catnip', label: '猫薄荷', icon: '🌿' },
      { id: 'fish',   label: '小鱼干', icon: '🐟' },
      { id: 'tea',    label: '红茶粮', icon: '🧋' },
    ],
    props: [
      { id: 'box',  label: '纸箱',   icon: '📦' },
      { id: 'tv',   label: 'CRT电视', icon: '📺' },
      { id: 'lamp', label: '台灯',   icon: '💡' },
      { id: 'tree', label: '猫爬架', icon: '🪵' },
      { id: 'bag',  label: '塑料袋', icon: '🛍️' },
      { id: 'bowl', label: '敲铁盆', icon: '🥣' },
    ],
  };

  const hotbarEl = document.getElementById('hotbar');
  const tabBtns = document.querySelectorAll('.tab-btn');

  function updateToolVisibility() {
    wandGroup.visible = (state.activeTab === 'toys' && state.activeToy === 'wand');
    if (!(state.activeTab === 'toys' && state.activeToy === 'laser')) {
      laserDot.visible = false;
      laserLight.intensity = 0;
      state.laserActive = false;
      state.laserHoldTime = 0;
    }
  }

  function renderHotbar() {
    hotbarEl.innerHTML = '';
    const list = ITEMS[state.activeTab] || [];
    for (const item of list) {
      const btn = document.createElement('button');
      btn.className = 'slot-btn';
      btn.dataset.id = item.id;
      if (state.activeTab === 'toys' && state.activeToy === item.id) btn.classList.add('active');
      if (state.activeTab === 'props') {
        if ((item.id === 'tv' && state.tvOn) || (item.id === 'lamp' && state.lampOn) ||
            (item.id === 'box' && state.location === 'box') || (item.id === 'tree' && state.location === 'tree')) {
          btn.classList.add('active');
        }
      }
      btn.innerHTML = `<span class="ico">${item.icon}</span><span class="lbl">${item.label}</span>`;
      if (item.id === 'crinkle' || item.id === 'roach') btn.style.position = 'relative';
      btn.addEventListener('click', () => {
        ensureAudio();
        if (state.activeTab === 'toys') {
          state.activeToy = item.id;
          updateToolVisibility();
          renderHotbar();
          if (item.id === 'crinkle') spawnCrinkleBall();
          else if (item.id === 'roach') spawnFakeRoach();
          else if (item.id === 'pet') triggerPet();
        } else if (state.activeTab === 'snacks') {
          feedSnack(item.id);
        } else if (state.activeTab === 'props') {
          triggerProp(item.id);
          renderHotbar();
        }
      });
      hotbarEl.appendChild(btn);
    }
    updateCrowdBadges();
  }

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      state.activeTab = btn.dataset.tab;
      tabBtns.forEach(b => b.classList.toggle('active', b === btn));
      updateToolVisibility();
      renderHotbar();
    });
  });

  muteBtnEl.addEventListener('click', () => {
    state.muted = !state.muted;
    muteBtnEl.textContent = state.muted ? '🔇' : '🔊';
    updateTvAudio();
    if (!state.muted) bgm.start();
    bgm.update();
  });

  // ========================
  // COZY CHRISTMAS BGM (synthesized, no external files)
  // ========================
  let fireIsOn = true;
  const bgm = window.createXmasBgm({
    getCtx: () => {
      if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return null;
        audioCtx = new Ctx();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return audioCtx;
    },
    isMuted: () => state.muted,
    isSpeaking: () => state.subtitleIdx < state.subtitleFull.length,
    isFireOn: () => fireIsOn,
  });
  const bgmBtn = document.getElementById('bgmBtn');
  const bgmToast = document.getElementById('bgmToast');
  let bgmToastTimer = 0;
  function showBgmToast(text) {
    if (!bgmToast) return;
    bgmToast.textContent = text;
    bgmToast.classList.add('show');
    clearTimeout(bgmToastTimer);
    bgmToastTimer = setTimeout(() => bgmToast.classList.remove('show'), 1800);
  }
  bgm.setTrackListener(() => showBgmToast(bgm.label()));
  if (bgmBtn) bgmBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    showBgmToast(bgm.cycle());
    bgmBtn.classList.toggle('off', bgm.label().includes('已关'));
  });
  const unlockBgm = () => { bgm.start(); };
  ['pointerdown', 'touchstart', 'click', 'keydown'].forEach(ev => window.addEventListener(ev, unlockBgm, { passive: true }));

  // ========================
  // 12. MAIN ANIMATION LOOP
  // ========================
  let lastT = performance.now();
  let moodDecayAcc = 0, hungerDecayAcc = 0, irrDecayAcc = 0;
  let tvFrameAcc = 0;




  // ========================
  // CUTE CAT TRICKS
  // ========================
  const trick = { active: false, name: '', t: 0, dur: 1, buttonClicks: 0, idleTimer: 16 + Math.random() * 6, landed: false, sparked: false };
  const TRICK_CYCLE = ['backflip', 'head_tilt', 'stretch', 'knead', 'tail_spin', 'belly_roll', 'backflip'];
  const TRICK_DUR = { backflip: 1.15, tail_spin: 2.4, stretch: 2.2, head_tilt: 2.0, knead: 1.9, belly_roll: 2.6 };

  function triggerTrick(name) {
    if (jumpAnim.active) return false;
    if (state.location !== 'rug') return false;
    if (!TRICK_DUR[name]) name = 'backflip';
    trick.active = true;
    trick.name = name;
    trick.t = 0;
    trick.dur = TRICK_DUR[name];
    trick.landed = false;
    trick.sparked = false;
    ai.moving = false;
    return true;
  }

  function resetTrickPose() {
    trickPivot.rotation.set(0, 0, 0);
    trickPivot.position.set(0, TRICK_PIVOT_Y, -0.02);
    bodyGroup.rotation.set(0, 0, 0);
    bodyGroup.scale.set(1, 1, 1);
    headGroup.rotation.z = 0;
  }

  function ease(u) { return u * u * (3 - 2 * u); }

  function updateTricks(dt, t) {
    // spontaneous cute behavior while idle on the rug
    if (!trick.active && state.location === 'rug' && !jumpAnim.active) {
      trick.idleTimer -= dt;
      if (trick.idleTimer <= 0) {
        trick.idleTimer = 14 + Math.random() * 8;
        const idlePool = ['head_tilt', 'stretch', 'knead', 'tail_spin', 'belly_roll', 'head_tilt', 'knead'];
        if (Math.random() < 0.18) idlePool.push('backflip');
        triggerTrick(idlePool[Math.floor(Math.random() * idlePool.length)]);
      }
    }
    if (!trick.active) return;

    trick.t += dt;
    const u = trick.t;
    const name = trick.name;
    // clear previous pose offsets that the locomotion block may have written
    trickPivot.rotation.set(0, 0, 0);
    trickPivot.position.set(0, TRICK_PIVOT_Y, -0.02);

    if (name === 'backflip') {
      if (u < 0.22) {
        const k = ease(u / 0.22);
        bodyGroup.position.y = -TRICK_PIVOT_Y - 0.10 * k;
        bodyGroup.scale.set(1 + 0.06 * k, 1 - 0.16 * k, 1 + 0.04 * k);
        headGroup.rotation.x = -0.18 * k;
        setExpression('squint');
      } else if (u < 0.88) {
        const k = (u - 0.22) / 0.66;
        const hop = Math.sin(k * Math.PI) * 1.65;
        trickPivot.position.y = TRICK_PIVOT_Y + hop;
        trickPivot.rotation.x = -Math.PI * 2 * ease(k);
        bodyGroup.position.y = -TRICK_PIVOT_Y;
        bodyGroup.scale.set(0.96, 1.06, 0.96);
        // tuck paws
        legs.fl.rotation.x = -1.1; legs.fr.rotation.x = -1.1;
        legs.bl.rotation.x = 1.0; legs.br.rotation.x = 1.0;
        tailPivot.rotation.x = -0.8;
        if (!trick.sparked && k > 0.35) {
          trick.sparked = true;
          setExpression('shocked');
          spawnParticles(catRoot.position.clone().add(new THREE.Vector3(0, 1.6, 0)), 0xffe08a, 14);
          playSfx('whoosh');
        }
        if (k > 0.7) setExpression('shocked');
      } else {
        const k = clamp((u - 0.88) / 0.27, 0, 1);
        trickPivot.rotation.x = 0;
        trickPivot.position.y = TRICK_PIVOT_Y;
        const squash = Math.sin(k * Math.PI);
        bodyGroup.scale.set(1 + 0.12 * squash, 1 - 0.18 * squash, 1 + 0.08 * squash);
        bodyGroup.position.y = -TRICK_PIVOT_Y - 0.04 * squash;
        if (!trick.landed) {
          trick.landed = true;
          playSfx('hop');
          setExpression(Math.random() < 0.5 ? 'smirk' : 'derp');
          sayCategory('idle_happy');
          spawnParticles(catRoot.position.clone().add(new THREE.Vector3(0, 0.15, 0.2)), 0xf2d28a, 8);
        }
      }
    } else if (name === 'tail_spin') {
      if (u < 1.7) {
        const k = u / 1.7;
        trickPivot.rotation.y = k * Math.PI * 2 * 2.5;
        headGroup.rotation.y = 0.7;
        tailPivot.rotation.y = Math.sin(u * 14) * 0.8;
        bodyGroup.position.y = -TRICK_PIVOT_Y + Math.abs(Math.sin(u * 10)) * 0.03;
        setExpression('derp');
      } else {
        const k = (u - 1.7) / 0.7;
        trickPivot.rotation.y = Math.sin(k * Math.PI * 3) * 0.18 * (1 - k);
        setExpression('shocked');
      }
    } else if (name === 'stretch') {
      const k = u < 0.45 ? ease(u / 0.45) : (u < 1.5 ? 1 : 1 - ease(clamp((u - 1.5) / 0.7, 0, 1)));
      bodyGroup.rotation.x = 0.42 * k;
      bodyGroup.position.y = -TRICK_PIVOT_Y - 0.06 * k;
      legs.fl.rotation.x = -1.15 * k;
      legs.fr.rotation.x = -1.15 * k;
      tailPivot.rotation.x = -0.9 * k;
      headGroup.rotation.x = 0.15 * k;
      if (u > 1.7) bodyGroup.rotation.z = Math.sin(u * 28) * 0.06 * (1 - clamp((u - 1.7) / 0.5, 0, 1));
      setExpression(u < 1.15 ? 'sleepy' : 'bliss');
    } else if (name === 'head_tilt') {
      let tilt = 0;
      if (u < 0.7) tilt = ease(u / 0.7) * 0.42;
      else if (u < 1.0) tilt = 0.42;
      else if (u < 1.6) tilt = 0.42 - ease((u - 1.0) / 0.6) * 0.84;
      else tilt = -0.42 * (1 - ease(clamp((u - 1.6) / 0.4, 0, 1)));
      headGroup.rotation.z = tilt;
      if ((u > 0.7 && u < 0.85) || (u > 1.55 && u < 1.7)) headGroup.rotation.z += Math.sin(u * 60) * 0.06;
      setExpression(u < 1.0 ? 'squint' : 'sweat');
    } else if (name === 'knead') {
      const step = Math.sin(u * 10);
      legs.fl.rotation.x = -0.7 * Math.max(0, step);
      legs.fr.rotation.x = -0.7 * Math.max(0, -step);
      bodyGroup.position.y = -TRICK_PIVOT_Y + Math.abs(Math.sin(u * 10)) * 0.025;
      bodyGroup.rotation.z = Math.sin(u * 5) * 0.05;
      tailPivot.rotation.y = Math.sin(u * 4) * 0.5;
      setExpression(Math.floor(u * 1.4) % 2 === 0 ? 'bliss' : 'love');
    } else if (name === 'belly_roll') {
      if (u < 0.45) {
        trickPivot.rotation.z = ease(u / 0.45) * Math.PI;
      } else if (u < 1.9) {
        trickPivot.rotation.z = Math.PI;
        const w = Math.sin(u * 12);
        legs.fl.rotation.x = w * 0.6; legs.fr.rotation.x = -w * 0.6;
        legs.bl.rotation.x = -w * 0.5; legs.br.rotation.x = w * 0.5;
        setExpression(u < 1.15 ? 'derp' : 'bliss');
      } else {
        trickPivot.rotation.z = Math.PI * (1 - ease(clamp((u - 1.9) / 0.7, 0, 1)));
      }
      trickPivot.position.y = TRICK_PIVOT_Y + (name === 'belly_roll' ? 0.08 : 0);
    }

    if (u >= trick.dur) {
      trick.active = false;
      resetTrickPose();
      bodyGroup.position.y = -TRICK_PIVOT_Y;
      trick.idleTimer = 14 + Math.random() * 8;
    }
  }

  const trickBtn = document.getElementById('trickBtn');
  if (trickBtn) trickBtn.addEventListener('click', () => {
    ensureAudio();
    if (trick.buttonClicks === 0) triggerTrick('backflip');
    else triggerTrick(TRICK_CYCLE[trick.buttonClicks % TRICK_CYCLE.length]);
    trick.buttonClicks++;
  });

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    const t = now * 0.001;

    // 1. Decay timers
    const moodInterval = (state.location === 'box' || state.location === 'tree') ? 10 : 5;
    moodDecayAcc += dt;
    if (moodDecayAcc >= moodInterval) {
      moodDecayAcc = 0;
      state.mood = clamp(state.mood - (state.hunger <= 25 ? 2 : 1), 0, 100);
      renderHud();
    }
    hungerDecayAcc += dt;
    if (hungerDecayAcc >= 4) {
      hungerDecayAcc = 0;
      state.hunger = clamp(state.hunger - 1, 0, 100);
      renderHud();
    }
    irrDecayAcc += dt;
    if (irrDecayAcc >= 2) {
      irrDecayAcc = 0;
      state.irritation = clamp(state.irritation - 3, 0, 100);
    }
    wandEnergy = Math.max(0, wandEnergy - dt * 2.2);

    // 2. Laser hold rage check
    if (state.laserActive && laserDot.visible) {
      state.laserHoldTime += dt;
      state.irritation = clamp(state.irritation + dt * 8, 0, 100);
      if (state.laserHoldTime > 3.6) {
        state.laserHoldTime = 0;
        state.mood = clamp(state.mood - 6, 0, 100);
        sayCategory('laser_rage');
        renderHud();
      }
    }

    // 3a. Idle roaming expression drift (only while quiet, so dialogue faces stay readable)
    if (state.exprDrift == null) state.exprDrift = 5.5;
    state.exprDrift -= dt;
    if (state.exprDrift <= 0) {
      state.exprDrift = 4.2 + Math.random() * 3.4;
      const quiet = !speech.showing && !trick.active && state.subtitleIdx >= state.subtitleFull.length;
      if (quiet) {
        const idleFaces = state.lampOn === false
          ? ['sleepy', 'sleepy', 'deadpan']
          : ['deadpan', 'squint', 'sleepy', 'sweat', 'smirk', 'derp'];
        setExpression(pickFrom(idleFaces));
      }
    }

    // 3. Idle dialogue timer
    state.idleTimer -= dt;
    if (state.idleTimer <= 0) {
      if (state.hunger <= 25) sayCategory('hungry', null, 'idle');
      else if (state.mood <= 30 || state.irritation >= 60) sayCategory('idle_grumpy', null, 'idle');
      else if (state.mood >= 75) sayCategory('idle_happy', null, 'idle');
      else sayCategory('idle_neutral', null, 'idle');
    }

    // 3b. Pending discrete line fires once the guard passed and current line finished typing
    if (speech.pending) {
      const nw = performance.now();
      if (nw >= speech.discreteUntil && state.subtitleIdx >= state.subtitleFull.length) {
        const p = speech.pending; speech.pending = null;
        sayCategory(p.cat, p.overrideExpr, 'discrete');
      }
    }
    // 3c. Subtitle hold ~4.5s after typing, then gentle fade
    {
      const nw = performance.now();
      if (speech.showing && nw > speech.fadeAt && subtitleBoxEl) {
        subtitleBoxEl.style.opacity = String(clamp(1 - (nw - speech.fadeAt) / 650, 0, 1));
        if (nw > speech.hideAt) speech.showing = false;
      }
    }

    // 4. Subtitle typewriter + Animalese audio
    if (state.subtitleIdx < state.subtitleFull.length) {
      state.subtitleTimer += dt;
      while (state.subtitleTimer >= state.subtitleRate && state.subtitleIdx < state.subtitleFull.length) {
        state.subtitleTimer -= state.subtitleRate;
        const ch = state.subtitleFull[state.subtitleIdx++];
        state.subtitleShown += ch;
        subTextEl.textContent = state.subtitleShown;
        playAnimaleseSyllable(ch, state.expr);
      }
    }

    // 5. Cat animations (AI locomotion, leg swing, breathing, tail sway, jump, head tracking & pop)
    updateCatAI(dt, t);
    const walking = ai.moving && !jumpAnim.active;
    ai.sitBlend += ((walking ? 0 : 1) - ai.sitBlend) * Math.min(1, dt * 6);
    const stride = walking ? 1 : 0;
    const sw = Math.sin(ai.phase);
    legs.fl.rotation.x = sw * 0.62 * stride;
    legs.br.rotation.x = sw * 0.62 * stride;
    legs.fr.rotation.x = -sw * 0.62 * stride;
    legs.bl.rotation.x = -sw * 0.62 * stride;
    // swat / pounce with front paws
    if (ai.swat > 0) {
      ai.swat = Math.max(0, ai.swat - dt * 3.2);
      const lift = Math.sin(ai.swat * Math.PI);
      legs.fl.rotation.x = -1.25 * lift;
      legs.fr.rotation.x = -0.9 * lift;
    }
    // sitting: tuck back legs, lower haunches slightly
    legs.bl.rotation.x += ai.sitBlend * 0.55 * (walking ? 0 : 1);
    legs.br.rotation.x += ai.sitBlend * 0.55;
    const bounce = walking ? Math.abs(Math.cos(ai.phase)) * 0.035 : Math.sin(t * 2.6) * 0.012;
    const pounceY = ai.pounce > 0 ? Math.sin(ai.pounce * Math.PI) * 0.22 : 0;
    if (ai.pounce > 0) ai.pounce = Math.max(0, ai.pounce - dt * 2.8);
    bodyGroup.position.y = -TRICK_PIVOT_Y + bounce + pounceY - ai.sitBlend * 0.05;
    bodyGroup.rotation.z = walking ? Math.sin(ai.phase) * 0.05 : 0;
    bodyGroup.rotation.x = ai.sitBlend * 0.06 - (ai.recoil > 0 ? 0.12 : 0);
    bodyGroup.scale.y = 1.0 + Math.sin(t * 2.6) * 0.018;
    const tailSpeed = state.irritation > 45 ? 7.5 : 2.2;
    tailPivot.rotation.y = Math.sin(t * tailSpeed) * (state.irritation > 45 ? 0.55 : 0.28);

    if (jumpAnim.active) {
      jumpAnim.t = Math.min(1, jumpAnim.t + dt * 2.6);
      const u = jumpAnim.t;
      catRoot.position.lerpVectors(jumpAnim.from, jumpAnim.to, u);
      catRoot.position.y += Math.sin(u * Math.PI) * 0.72;
      if (jumpAnim.t >= 1) {
        jumpAnim.active = false;
        catRoot.position.copy(jumpAnim.to);
        if (jumpAnim.dest === 'rug') { ai.mode = 'idle_sit'; ai.roamTimer = 3 + Math.random() * 3; }
      }
      faceToward(jumpAnim.to.x, jumpAnim.to.z + 0.001, dt, 4);
    }

    // Head look target
    let lookTarget = new THREE.Vector3(0, 1.35, 3.6);
    if (wandGroup.visible) lookTarget.copy(wandGroup.position);
    else if (laserDot.visible) lookTarget.copy(laserDot.position);
    else if ((ballStats.active > 0 || roachStats.active > 0) && nearestCrowd(ballStats.active > 0 ? balls : roaches, crowdChasePos)) lookTarget.copy(crowdChasePos);

    const headWorld = new THREE.Vector3();
    headGroup.getWorldPosition(headWorld);
    const wdx = lookTarget.x - headWorld.x;
    const dy = lookTarget.y - headWorld.y;
    const wdz = lookTarget.z - headWorld.z;
    const cyw = Math.cos(-catRoot.rotation.y), syw = Math.sin(-catRoot.rotation.y);
    const dx = wdx * cyw + wdz * syw;
    const dz = Math.max(0.35, -wdx * syw + wdz * cyw);
    const targetYaw = clamp(Math.atan2(dx, dz) * 0.35, -0.28, 0.28);
    const targetPitch = clamp(-Math.atan2(dy, Math.hypot(dx, dz)) * 0.5, -0.22, 0.10);
    headGroup.rotation.y += (targetYaw - headGroup.rotation.y) * Math.min(1, dt * 8);
    headGroup.rotation.x += (targetPitch - headGroup.rotation.x) * Math.min(1, dt * 8);
    headGroup.rotation.z = Math.sin(t * 1.7) * 0.035;

    // Elastic expression pop: 160ms 1.0 → 1.09 → 0.97 → 1.0
    let popMul = 1;
    if (state.exprPopT == null) state.exprPopT = 1;
    if (state.exprPopT < 0.16) {
      state.exprPopT += dt;
      const u = clamp(state.exprPopT / 0.16, 0, 1);
      if (u < 0.38) popMul = 1 + 0.09 * (u / 0.38);
      else if (u < 0.72) popMul = 1.09 + (0.97 - 1.09) * ((u - 0.38) / 0.34);
      else popMul = 0.97 + (1.0 - 0.97) * ((u - 0.72) / 0.28);
    }
    state.headPop = 0;
    const hs = 0.38 * popMul;
    headGroup.scale.set(hs, hs * (popMul > 1 ? 1 - (popMul - 1) * 0.45 : 1 + (1 - popMul) * 0.35), hs);

    // Talking cadence: small rhythmic head/jaw bop while Animalese syllables are typing
    const talkingNow = speech.showing && state.subtitleIdx < state.subtitleFull.length;
    if (headGroup.userData.baseY == null) headGroup.userData.baseY = headGroup.position.y;
    if (talkingNow) {
      const bop = Math.sin(t * 16.5);
      headGroup.position.y = headGroup.userData.baseY + Math.abs(bop) * 0.018;
      headGroup.rotation.x += bop * 0.028;
    } else {
      headGroup.position.y += (headGroup.userData.baseY - headGroup.position.y) * Math.min(1, dt * 10);
    }

    // Floating mood icons
    for (let i = moodSprites.length - 1; i >= 0; i--) {
      const m = moodSprites[i];
      m.life -= dt;
      m.spr.position.y += m.vy * dt;
      const k = clamp(m.life / m.max, 0, 1);
      m.spr.material.opacity = k > 0.45 ? 1 : k / 0.45;
      const sc = 0.46 + (1 - k) * 0.12;
      m.spr.scale.set(sc, sc, 1);
      if (m.life <= 0) {
        scene.remove(m.spr);
        m.spr.material.dispose();
        moodSprites.splice(i, 1);
      }
    }

    // 6. Feather wand spring motion
    if (wandGroup.visible) {
      wandGroup.position.lerp(wandTarget, Math.min(1, dt * 11));
      featherGroup.rotation.z = Math.sin(t * 6.5) * 0.18 + (wandTarget.x - wandGroup.position.x) * 0.8;
    }

    // 7. First-person feeding hand animation
    if (feedAnim.active) {
      feedAnim.t += dt * 1.45;
      const p = feedAnim.t;
      const mouth = new THREE.Vector3(0.30, 0.80, 0.78).applyAxisAngle(new THREE.Vector3(0, 1, 0), catRoot.rotation.y).add(catRoot.position);
      const start = new THREE.Vector3(1.25, 0.25, 4.6);
      feedHand.rotation.set(0.12, 0.42, 0.08);
      if (p < 0.45) {
        feedHand.position.lerpVectors(start, mouth, p / 0.45);
      } else if (p < 1.35) {
        feedHand.position.copy(mouth);
        feedHand.position.y += Math.sin(p * 18) * 0.025;
      } else if (p < 1.85) {
        feedHand.position.lerpVectors(mouth, start, (p - 1.35) / 0.5);
      } else {
        feedAnim.active = false;
        feedHand.visible = false;
      }
    }

    // 8. Crinkle ball & fake roach crowds (instanced)
    updateBalls(dt);
    updateRoaches(dt, t);
    updateSpam(dt);

    // 9. Prop secondary motion & CRT static
    if (bowlShake > 0) {
      bowlShake = Math.max(0, bowlShake - dt);
      bowlGroup.rotation.z = Math.sin(t * 50) * bowlShake * 0.35;
    } else bowlGroup.rotation.z = 0;

    if (bagRustle > 0) {
      bagRustle = Math.max(0, bagRustle - dt);
      bagGroup.position.y = 0.02 + Math.abs(Math.sin(t * 36)) * bagRustle * 0.22;
      bagGroup.rotation.z = Math.sin(t * 42) * bagRustle * 0.3;
    } else { bagGroup.position.y = 0.02; bagGroup.rotation.z = 0; }

    if (state.tvOn) {
      tvFrameAcc += dt;
      if (tvFrameAcc > 0.07) { tvFrameAcc = 0; drawTvStatic(); }
    }

    // 10. Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      p.vel.y -= 3.2 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.scale.setScalar(Math.max(0.01, p.life));
      if (p.life <= 0) {
        scene.remove(p.mesh);
        particles.splice(i, 1);
      }
    }

    // Christmas room live animations (fire, embers, candles, tree lights, snow, dust motes, steam)
    room.updateRoom(t, dt, state);

    // 11. Cinema 9:16 medium shot + subtle handheld sway + gentle follow of the cat
    camFollow.x += (catRoot.position.x * 0.20 - camFollow.x) * Math.min(1, dt * 1.1);
    camFollow.z += ((catRoot.position.z - 0.3) * 0.12 - camFollow.z) * Math.min(1, dt * 1.1);
    let camX = 0.0 + Math.sin(t * 0.47) * 0.045 + Math.sin(t * 1.31 + 1.2) * 0.018 + Math.sin(t * 3.7) * 0.005;
    let camY = 2.28 + Math.cos(t * 0.39) * 0.04 + Math.sin(t * 1.13 + 0.4) * 0.014 + Math.sin(t * 4.1) * 0.004;
    let camZ = 7.95 + Math.sin(t * 0.31 + 2.0) * 0.05;
    if (state.shakeTime > 0) {
      state.shakeTime = Math.max(0, state.shakeTime - dt);
      camX += (Math.random() - 0.5) * state.shakeAmp * 2;
      camY += (Math.random() - 0.5) * state.shakeAmp * 2;
    }
    if (state.catnipTrip > 0) {
      state.catnipTrip = Math.max(0, state.catnipTrip - dt);
      camera.fov = BASE_FOV + Math.sin(t * 6) * 4.0;
      camera.updateProjectionMatrix();
      hemiLight.color.setHSL((t * 0.25) % 1, 0.55, 0.75);
    } else if (camera.fov !== BASE_FOV) {
      camera.fov = BASE_FOV;
      camera.updateProjectionMatrix();
      hemiLight.color.setHex(0xffe1b8);
    }
    updatePan(dt);
    updateTricks(dt, t);
    // Horizontal look-around: small lateral dolly + yaw toward the sides, kept inside the walls
    const panA = pan.angle;
    camX += Math.sin(panA) * 1.55;
    camZ -= (1 - Math.cos(panA)) * 0.9;
    camera.position.set(camX, camY, camZ);
    const lookX = camX + Math.sin(panA) * 7.2 + camFollow.x * Math.cos(panA);
    const lookZ = camZ - Math.cos(panA) * 9.4 + camFollow.z;
    camera.lookAt(lookX, 1.44 + Math.sin(t * 0.53) * 0.014, lookZ);
    camera.rotateZ(Math.sin(t * 0.43 + 0.7) * 0.009 + Math.sin(t * 1.27) * 0.003);

    bgm.update();

    renderer.render(scene, camera);
  }

  // Initial state: classic opening wand line!
  renderHud();
  renderHotbar();
  updateToolVisibility();
  setExpression('deadpan');
  state.subtitleFull = '那逗猫棒甩的和大风车一样，真就不把我当人了呗';
  state.subtitleShown = state.subtitleFull;
  state.subtitleIdx = state.subtitleFull.length;
  subTextEl.textContent = state.subtitleFull;
  armSpeechTimers(state.subtitleFull, 'squint', performance.now());
  speech.fadeAt = speech.typingEndAt + 4500;
  speech.hideAt = speech.fadeAt + 650;
  state.idleTimer = 18 + Math.random() * 8;

  // Expose test/debug API
  if (exprBadgeEl) {
    exprBadgeEl.style.cursor = 'pointer';
    exprBadgeEl.title = '点击切换表情';
    exprBadgeEl.addEventListener('click', (e) => {
      e.stopPropagation();
      const i = EXPR_CYCLE.indexOf(state.expr);
      const next = EXPR_CYCLE[(i + 1 + EXPR_CYCLE.length) % EXPR_CYCLE.length];
      setExpression(next, { forcePop: true });
    });
    exprBadgeEl.addEventListener('pointerdown', (e) => e.stopPropagation());
  }

  window.__GAME_DEBUG__ = {
    setExpression: (key) => { setExpression(key, { forcePop: true }); return state.expr; },
    expressionKeys: EXPR_CYCLE.slice(),
    getExpression: () => state.expr,
    get bgmState() { return bgm.debug(); },
    triggerTrick: (name) => triggerTrick(name || 'backflip'),
    setPan: (rad) => { pan.angle = clamp(+rad || 0, -PAN_LIMIT, PAN_LIMIT); pan.vel = 0; return pan.angle; },
    getPan: () => pan.angle,
    totalDialogueLines: Object.values(DIALOGUE).reduce((n, p) => n + p.lines.length, 0),
    uniqueDialogueLines: new Set(Object.values(DIALOGUE).flatMap(p => p.lines.map(l => l.text))).size,
    perPool: Object.fromEntries(Object.entries(DIALOGUE).map(([k, p]) => [k, p.lines.length])),
    flagshipLines: Object.values(DIALOGUE).reduce((n, p) => n + p.lines.filter(l => l.flagship).length, 0),
  };
  window.__CAT_SIM__ = {
    debugDialogue: () => ({ ...window.__GAME_DEBUG__ }),
    getState: () => ({ ...state, aiMode: ai.mode, catX: catRoot.position.x, catZ: catRoot.position.z, catY: catRoot.position.y, linesSpoken: speech.linesSpoken, subtitle: state.subtitleFull, speechShowing: speech.showing, pending: speech.pending ? speech.pending.cat : null }),
    getCamera: () => ({ pos: camera.position.toArray(), fov: camera.fov }),
    setExpression,
    sayCategory,
    feedSnack,
    triggerProp,
    triggerPet,
    spawnCrinkleBall,
    spawnFakeRoach,
    getCrowd: () => ({
      balls: countActive(balls), roaches: countActive(roaches),
      ballsDespawning: balls.filter(b => b.used && b.despawn >= 0).length,
      roachesDespawning: roaches.filter(r => r.used && r.despawn >= 0).length,
      ballStats: { ...ballStats }, roachStats: { ...roachStats },
      ballDespawnScales: balls.filter(b => b.used && b.despawn >= 0).map(b => +b.scale.toFixed(2)),
      drawCalls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
    }),
    triggerTrick: (name) => triggerTrick(name || 'backflip'),
    setPan: (rad) => { pan.angle = clamp(+rad || 0, -PAN_LIMIT, PAN_LIMIT); pan.vel = 0; return pan.angle; },
    getPan: () => pan.angle,
    getTrick: () => ({ active: trick.active, name: trick.name, t: trick.t }),
    throwBallAt: (x, z) => spawnCrinkleBall({ x, z }),
    throwRoachAt: (x, z) => spawnFakeRoach({ x, z }),
    selectTab: (tab) => {
      state.activeTab = tab;
      tabBtns.forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
      updateToolVisibility();
      renderHotbar();
    },
    finishSubtitle: () => {
      state.subtitleShown = state.subtitleFull;
      state.subtitleIdx = state.subtitleFull.length;
      subTextEl.textContent = state.subtitleFull;
    },
  };

  requestAnimationFrame(animate);
})();
