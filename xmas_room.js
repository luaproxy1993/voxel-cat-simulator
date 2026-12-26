// ============================================================================
// LUSH CINEMA-GRADE 3D CHRISTMAS LIVING ROOM MODULE
// High-Res Procedural PBR Textures + PMREM Studio EnvMap + Real Soft Shadows
// ============================================================================
window.buildLushChristmasRoom = function buildLushChristmasRoom(THREE, scene, renderer) {
  'use strict';

  function seededRand(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  // --------------------------------------------------------------------------
  // 1. PROCEDURAL WARM STUDIO HDRI ENVIRONMENT MAP (PMREM)
  // --------------------------------------------------------------------------
  (function buildWarmEnvMap() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const ctx = c.getContext('2d');
    const bg = ctx.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0.0, '#1e140e');
    bg.addColorStop(0.35, '#422918');
    bg.addColorStop(0.55, '#684024');
    bg.addColorStop(0.75, '#3a2214');
    bg.addColorStop(1.0, '#1c1009');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 256);

    function glow(x, y, rx, ry, col, a) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, ry / rx);
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, rx);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = a;
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    // Warm fireplace hotspot
    glow(150, 145, 95, 70, '#ffae52', 0.95);
    // Warm chandelier overhead
    glow(256, 36, 120, 40, '#ffe3a8', 0.85);
    // Cool moonlit window patch
    glow(256, 108, 65, 55, '#8ec2ff', 0.75);
    // Christmas tree golden shimmer
    glow(365, 130, 80, 65, '#ffd478', 0.7);
    // Table lamp warm pool
    glow(85, 125, 65, 50, '#ffd080', 0.8);

    const eqTex = new THREE.CanvasTexture(c);
    eqTex.mapping = THREE.EquirectangularReflectionMapping;
    eqTex.colorSpace = THREE.SRGBColorSpace;
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    scene.environment = pmrem.fromEquirectangular(eqTex).texture;
    eqTex.dispose();
    pmrem.dispose();
  })();

  // --------------------------------------------------------------------------
  // 2. HIGH-RES PROCEDURAL PBR TEXTURES (ALBEDO + BUMP + ROUGHNESS)
  // --------------------------------------------------------------------------
  function makeCanvasTex(w, h, draw, opts = {}) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if (opts.repeat) tex.repeat.set(opts.repeat[0], opts.repeat[1]);
    if (opts.srgb !== false) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return tex;
  }

  // Glow sprite for bokeh / fairy lights / fire halo / candle halos
  const glowSpriteTex = makeCanvasTex(64, 64, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, w / 2);
    g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
    g.addColorStop(0.25, 'rgba(255,235,190,0.75)');
    g.addColorStop(0.55, 'rgba(255,180,90,0.22)');
    g.addColorStop(1.0, 'rgba(255,140,40,0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, { repeat: [1, 1] });
  glowSpriteTex.wrapS = glowSpriteTex.wrapT = THREE.ClampToEdgeWrapping;

  // Honey-oak hardwood floor (512x512 albedo + bump + roughness)
  const floorAlbedo = makeCanvasTex(512, 512, (ctx, w, h) => {
    const rnd = seededRand(101);
    ctx.fillStyle = '#8b542b';
    ctx.fillRect(0, 0, w, h);
    const rows = 8;
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      const offset = (r % 2) * 128 + Math.floor(rnd() * 64);
      const splits = [0, (offset % 256) + 96, 512];
      for (let s = 0; s < splits.length - 1; s++) {
        const x0 = splits[s], x1 = splits[s + 1];
        const shade = (rnd() - 0.5) * 28;
        const R = clamp(148 + shade, 100, 185);
        const G = clamp(92 + shade * 0.72, 60, 128);
        const B = clamp(48 + shade * 0.48, 28, 76);
        ctx.fillStyle = `rgb(${R | 0},${G | 0},${B | 0})`;
        ctx.fillRect(x0, y, x1 - x0, rh);
        // Fine wood grain lines
        for (let g = 0; g < 18; g++) {
          const gy = y + rnd() * rh;
          ctx.strokeStyle = rnd() > 0.5 ? 'rgba(62,32,12,0.16)' : 'rgba(218,160,96,0.12)';
          ctx.lineWidth = 1 + rnd() * 1.5;
          ctx.beginPath();
          ctx.moveTo(x0, gy);
          ctx.bezierCurveTo(x0 + (x1 - x0) * 0.33, gy + (rnd() - 0.5) * 5, x0 + (x1 - x0) * 0.66, gy + (rnd() - 0.5) * 5, x1, gy);
          ctx.stroke();
        }
        // Subtle knot
        if (rnd() > 0.72) {
          const kx = x0 + 25 + rnd() * Math.max(10, x1 - x0 - 50);
          const ky = y + 12 + rnd() * (rh - 24);
          ctx.fillStyle = 'rgba(54,28,12,0.34)';
          ctx.beginPath(); ctx.ellipse(kx, ky, 8 + rnd() * 6, 3.5 + rnd() * 2, 0, 0, Math.PI * 2); ctx.fill();
        }
        // Plank end seam
        ctx.fillStyle = 'rgba(32,16,6,0.65)';
        ctx.fillRect(x0, y, 2, rh);
      }
      // Horizontal plank bevel seam
      ctx.fillStyle = 'rgba(30,14,5,0.72)';
      ctx.fillRect(0, y, w, 2.5);
      ctx.fillStyle = 'rgba(235,180,115,0.18)';
      ctx.fillRect(0, y + 2.5, w, 1.5);
    }
  }, { repeat: [4, 4] });

  const floorBump = makeCanvasTex(512, 512, (ctx, w, h) => {
    const rnd = seededRand(101);
    ctx.fillStyle = '#909090';
    ctx.fillRect(0, 0, w, h);
    const rows = 8, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      const offset = (r % 2) * 128 + Math.floor(rnd() * 64);
      const splits = [0, (offset % 256) + 96, 512];
      for (let s = 0; s < splits.length - 1; s++) {
        const x0 = splits[s], x1 = splits[s + 1];
        for (let g = 0; g < 18; g++) {
          const gy = y + rnd() * rh;
          ctx.strokeStyle = rnd() > 0.5 ? 'rgba(40,40,40,0.25)' : 'rgba(220,220,220,0.18)';
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(x0, gy); ctx.lineTo(x1, gy); ctx.stroke();
        }
        ctx.fillStyle = '#181818';
        ctx.fillRect(x0, y, 2, rh);
      }
      ctx.fillStyle = '#141414';
      ctx.fillRect(0, y, w, 2.5);
    }
  }, { repeat: [4, 4], srgb: false });

  const floorRough = makeCanvasTex(512, 512, (ctx, w, h) => {
    const rnd = seededRand(109);
    ctx.fillStyle = '#626262'; // ~0.38 satin varnish
    ctx.fillRect(0, 0, w, h);
    const rows = 8, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      const v = clamp(92 + (rnd() - 0.5) * 32, 62, 130) | 0;
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, w, rh);
      ctx.fillStyle = '#e0e0e0';
      ctx.fillRect(0, y, w, 2.5);
    }
  }, { repeat: [4, 4], srgb: false });

  // Warm cream damask / linen wallpaper (512x512)
  const wallAlbedo = makeCanvasTex(512, 512, (ctx, w, h) => {
    const rnd = seededRand(202);
    ctx.fillStyle = '#d9c3a0';
    ctx.fillRect(0, 0, w, h);
    // Subtle vertical woven stripes
    for (let x = 0; x < w; x += 32) {
      ctx.fillStyle = 'rgba(182,148,104,0.14)';
      ctx.fillRect(x, 0, 14, h);
      ctx.fillStyle = 'rgba(255,244,224,0.10)';
      ctx.fillRect(x + 14, 0, 4, h);
    }
    // Delicate damask diamond medallions
    ctx.strokeStyle = 'rgba(168,132,88,0.22)';
    ctx.lineWidth = 1.5;
    for (let y = 32; y < h; y += 64) {
      for (let x = 32; x < w; x += 64) {
        const ox = ((y / 64) % 2) * 32;
        const cx = (x + ox) % w;
        ctx.beginPath();
        ctx.moveTo(cx, y - 16); ctx.lineTo(cx + 12, y); ctx.lineTo(cx, y + 16); ctx.lineTo(cx - 12, y);
        ctx.closePath(); ctx.stroke();
        ctx.fillStyle = 'rgba(168,132,88,0.15)';
        ctx.beginPath(); ctx.arc(cx, y, 3.5, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Fine linen weave speckle
    for (let i = 0; i < 3200; i++) {
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,248,235,0.08)' : 'rgba(110,82,52,0.07)';
      ctx.fillRect(rnd() * w, rnd() * h, 2, 1);
    }
  }, { repeat: [3.2, 1.8] });

  const wallBump = makeCanvasTex(512, 512, (ctx, w, h) => {
    const rnd = seededRand(203);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) {
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(210,210,210,0.15)' : 'rgba(50,50,50,0.15)';
      ctx.fillRect(rnd() * w, rnd() * h, 3, 1);
    }
  }, { repeat: [3.2, 1.8], srgb: false });

  // Rich walnut wood (wainscoting, mantel, beams, side table)
  const walnutAlbedo = makeCanvasTex(512, 512, (ctx, w, h) => {
    const rnd = seededRand(303);
    ctx.fillStyle = '#4e2e19';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      const n = (rnd() - 0.5) * 18;
      ctx.fillStyle = `rgb(${clamp(78 + n, 46, 110) | 0},${clamp(46 + n * 0.7, 26, 68) | 0},${clamp(25 + n * 0.45, 14, 42) | 0})`;
      ctx.fillRect(0, y, w, 2);
    }
    for (let i = 0; i < 45; i++) {
      ctx.strokeStyle = rnd() > 0.5 ? 'rgba(32,16,8,0.28)' : 'rgba(138,88,48,0.18)';
      ctx.lineWidth = 1 + rnd() * 2;
      const y = rnd() * h;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * 0.35, y + (rnd() - 0.5) * 14, w * 0.7, y + (rnd() - 0.5) * 14, w, y);
      ctx.stroke();
    }
  }, { repeat: [2, 2] });

  // Sculpted fireplace stone & warm brick (512x512 albedo + bump)
  const brickAlbedo = makeCanvasTex(512, 512, (ctx, w, h) => {
    const rnd = seededRand(404);
    ctx.fillStyle = '#b9a78f'; // warm mortar
    ctx.fillRect(0, 0, w, h);
    const rows = 16, cols = 6;
    const bh = h / rows, bw = w / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (bw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const bx = c * bw + off + 3;
        const by = r * bh + 3;
        const tint = rnd();
        let R = 148, G = 68, B = 46;
        if (tint < 0.25) { R = 122; G = 56; B = 40; }
        else if (tint > 0.75) { R = 166; G = 86; B = 54; }
        const n = (rnd() - 0.5) * 20;
        ctx.fillStyle = `rgb(${clamp(R + n, 70, 195) | 0},${clamp(G + n * 0.7, 35, 115) | 0},${clamp(B + n * 0.5, 25, 80) | 0})`;
        ctx.fillRect(bx, by, bw - 6, bh - 6);
        // Brick grain speckle
        for (let k = 0; k < 14; k++) {
          ctx.fillStyle = rnd() > 0.5 ? 'rgba(40,18,10,0.22)' : 'rgba(230,190,150,0.14)';
          ctx.fillRect(bx + rnd() * (bw - 8), by + rnd() * (bh - 8), 3, 2);
        }
      }
    }
  }, { repeat: [1.6, 2.8] });

  const brickBump = makeCanvasTex(512, 512, (ctx, w, h) => {
    const rnd = seededRand(404);
    ctx.fillStyle = '#252525';
    ctx.fillRect(0, 0, w, h);
    const rows = 16, cols = 6, bh = h / rows, bw = w / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (bw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const v = (180 + rnd() * 55) | 0;
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(c * bw + off + 3, r * bh + 3, bw - 6, bh - 6);
      }
    }
  }, { repeat: [1.6, 2.8], srgb: false });

  // Intricate 512x512 Woven Persian / Nordic Christmas Rug
  const rugAlbedo = makeCanvasTex(512, 512, (ctx, w, h) => {
    const rnd = seededRand(505);
    // Deep crimson base
    ctx.fillStyle = '#7b1d1c';
    ctx.fillRect(0, 0, w, h);
    // Outer navy & gold border
    ctx.strokeStyle = '#1b283d'; ctx.lineWidth = 28; ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.strokeStyle = '#d9b061'; ctx.lineWidth = 6; ctx.strokeRect(34, 34, w - 68, h - 68);
    ctx.strokeStyle = '#ead8b1'; ctx.lineWidth = 14; ctx.strokeRect(48, 48, w - 96, h - 96);
    ctx.strokeStyle = '#8b2420'; ctx.lineWidth = 4; ctx.strokeRect(58, 58, w - 116, h - 116);
    ctx.strokeStyle = '#d4a34a'; ctx.lineWidth = 3; ctx.strokeRect(66, 66, w - 132, h - 132);

    // Repeating geometric Nordic diamonds along cream border
    ctx.fillStyle = '#7b1d1c';
    for (let i = 68; i <= w - 68; i += 24) {
      for (const yy of [48, h - 48]) {
        ctx.beginPath(); ctx.moveTo(i, yy - 5); ctx.lineTo(i + 6, yy); ctx.lineTo(i, yy + 5); ctx.lineTo(i - 6, yy); ctx.closePath(); ctx.fill();
      }
      for (const xx of [48, w - 48]) {
        ctx.beginPath(); ctx.moveTo(xx, i - 5); ctx.lineTo(xx + 5, i); ctx.lineTo(xx, i + 5); ctx.lineTo(xx - 5, i); ctx.closePath(); ctx.fill();
      }
    }

    // Inner field subtle pattern
    ctx.fillStyle = '#681718';
    ctx.fillRect(72, 72, w - 144, h - 144);
    ctx.strokeStyle = 'rgba(217,176,97,0.28)';
    ctx.lineWidth = 2;
    for (let y = 96; y < h - 80; y += 36) {
      for (let x = 96; x < w - 80; x += 36) {
        ctx.beginPath();
        ctx.moveTo(x, y - 9); ctx.lineTo(x + 9, y); ctx.lineTo(x, y + 9); ctx.lineTo(x - 9, y);
        ctx.closePath(); ctx.stroke();
      }
    }

    // Central ornate medallion
    const cx = w / 2, cy = h / 2;
    function diamond(rx, ry, fill, stroke) {
      ctx.beginPath();
      ctx.moveTo(cx, cy - ry); ctx.lineTo(cx + rx, cy); ctx.lineTo(cx, cy + ry); ctx.lineTo(cx - rx, cy);
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 4; ctx.stroke(); }
    }
    diamond(118, 92, '#1c2a40', '#d9b061');
    diamond(86, 66, '#ead8b1', '#8b2420');
    diamond(54, 42, '#8b2420', '#d9b061');
    diamond(24, 18, '#e3be68', null);

    // Corner spandrels
    for (const [sx, sy] of [[84, 84], [w - 84, 84], [84, h - 84], [w - 84, h - 84]]) {
      ctx.fillStyle = '#d9b061';
      ctx.beginPath(); ctx.arc(sx, sy, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1b283d';
      ctx.beginPath(); ctx.arc(sx, sy, 6, 0, Math.PI * 2); ctx.fill();
    }

    // Woven wool texture grain
    for (let i = 0; i < 6000; i++) {
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,240,210,0.06)' : 'rgba(20,5,5,0.09)';
      ctx.fillRect(rnd() * w, rnd() * h, 2, 1);
    }
  }, { repeat: [1, 1] });

  const fabricBump = makeCanvasTex(256, 256, (ctx, w, h) => {
    const rnd = seededRand(606);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        const v = (110 + ((x + y) % 4 === 0 ? 30 : -10) + (rnd() - 0.5) * 24) | 0;
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }, { repeat: [6, 6], srgb: false });

  // Tartan plaid pillow texture
  const plaidTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#8f1f22';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i += 64) {
      ctx.fillStyle = 'rgba(24,74,44,0.68)';
      ctx.fillRect(i, 0, 26, h); ctx.fillRect(0, i, w, 26);
      ctx.fillStyle = 'rgba(235,195,95,0.85)';
      ctx.fillRect(i + 11, 0, 4, h); ctx.fillRect(0, i + 11, w, 4);
      ctx.fillStyle = 'rgba(20,24,38,0.45)';
      ctx.fillRect(i + 44, 0, 8, h); ctx.fillRect(0, i + 44, w, 8);
    }
  }, { repeat: [2, 2] });

  // Framed Cozy Winter Village Oil Painting
  const paintingTex = makeCanvasTex(256, 192, (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.68);
    sky.addColorStop(0, '#132140'); sky.addColorStop(0.6, '#2d446e'); sky.addColorStop(1, '#c98a5b');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    // Moon
    ctx.fillStyle = '#fff3cf'; ctx.beginPath(); ctx.arc(198, 42, 16, 0, Math.PI * 2); ctx.fill();
    // Snowy hills
    ctx.fillStyle = '#b9c8dc';
    ctx.beginPath(); ctx.moveTo(0, 128); ctx.quadraticCurveTo(75, 92, 155, 118); ctx.quadraticCurveTo(215, 102, 256, 125); ctx.lineTo(256, 192); ctx.lineTo(0, 192); ctx.fill();
    ctx.fillStyle = '#dce6f2';
    ctx.beginPath(); ctx.moveTo(0, 145); ctx.quadraticCurveTo(110, 122, 256, 148); ctx.lineTo(256, 192); ctx.lineTo(0, 192); ctx.fill();
    // Cozy glowing cabin
    ctx.fillStyle = '#5c331c'; ctx.fillRect(92, 108, 62, 38);
    ctx.fillStyle = '#e8eef5';
    ctx.beginPath(); ctx.moveTo(84, 110); ctx.lineTo(123, 82); ctx.lineTo(162, 110); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffcf6e';
    ctx.fillRect(104, 120, 12, 14); ctx.fillRect(130, 120, 12, 14);
    // Pine trees
    ctx.fillStyle = '#183828';
    for (const [tx, ty, s] of [[38, 138, 1.1], [62, 142, 0.85], [186, 140, 1.0], [218, 145, 1.2]]) {
      ctx.beginPath(); ctx.moveTo(tx, ty - 42 * s); ctx.lineTo(tx - 16 * s, ty); ctx.lineTo(tx + 16 * s, ty); ctx.closePath(); ctx.fill();
    }
  }, { repeat: [1, 1] });

  // Cardboard gift box texture
  const cardboardTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    const rnd = seededRand(707);
    ctx.fillStyle = '#b48752';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(92,58,26,0.12)' : 'rgba(225,186,130,0.1)';
      ctx.fillRect(0, y, w, 2);
    }
    ctx.fillStyle = '#a82b24';
    ctx.fillRect(w / 2 - 14, 0, 28, h);
    ctx.fillStyle = '#e8c468';
    ctx.fillRect(w / 2 - 3, 0, 6, h);
  }, { repeat: [1, 1] });

  // Plush cat tree fabric
  const catTreeTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    const rnd = seededRand(808);
    ctx.fillStyle = '#d4c3a3';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 3500; i++) {
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,250,240,0.22)' : 'rgba(130,108,82,0.18)';
      ctx.fillRect(rnd() * w, rnd() * h, 2, 2);
    }
  }, { repeat: [2, 2] });

  // --------------------------------------------------------------------------
  // 3. SHARED PBR MATERIALS
  // --------------------------------------------------------------------------
  const matFloor = new THREE.MeshStandardMaterial({
    map: floorAlbedo, bumpMap: floorBump, bumpScale: 0.018,
    roughnessMap: floorRough, roughness: 0.85, metalness: 0.06,
  });
  const matWall = new THREE.MeshStandardMaterial({
    map: wallAlbedo, bumpMap: wallBump, bumpScale: 0.008, roughness: 0.88, metalness: 0.0,
  });
  const matWalnut = new THREE.MeshStandardMaterial({
    map: walnutAlbedo, roughness: 0.48, metalness: 0.06,
  });
  const matDarkBeam = new THREE.MeshStandardMaterial({
    map: walnutAlbedo, color: 0x8b6b52, roughness: 0.62, metalness: 0.04,
  });
  const matCreamTrim = new THREE.MeshStandardMaterial({
    color: 0xe6d7be, roughness: 0.52, metalness: 0.02,
  });
  const matBrick = new THREE.MeshStandardMaterial({
    map: brickAlbedo, bumpMap: brickBump, bumpScale: 0.045, roughness: 0.86, metalness: 0.02,
  });
  const matStone = new THREE.MeshStandardMaterial({
    color: 0xb9aa94, bumpMap: wallBump, bumpScale: 0.02, roughness: 0.78, metalness: 0.04,
  });
  const matBrass = new THREE.MeshStandardMaterial({
    color: 0xdcb158, roughness: 0.24, metalness: 0.92,
  });
  const matIron = new THREE.MeshStandardMaterial({
    color: 0x262220, roughness: 0.42, metalness: 0.82,
  });
  const matVelvetRed = new THREE.MeshStandardMaterial({
    color: 0x8c1e28, bumpMap: fabricBump, bumpScale: 0.012, roughness: 0.82, metalness: 0.04,
  });
  const matVelvetDark = new THREE.MeshStandardMaterial({
    color: 0x62131c, bumpMap: fabricBump, bumpScale: 0.012, roughness: 0.86, metalness: 0.04,
  });
  const matVelvetGreen = new THREE.MeshStandardMaterial({
    color: 0x1d5235, bumpMap: fabricBump, bumpScale: 0.012, roughness: 0.84, metalness: 0.04,
  });
  const matCreamKnit = new THREE.MeshStandardMaterial({
    color: 0xe9dec8, bumpMap: fabricBump, bumpScale: 0.02, roughness: 0.92, metalness: 0.0,
  });
  const matPlaid = new THREE.MeshStandardMaterial({
    map: plaidTex, bumpMap: fabricBump, bumpScale: 0.014, roughness: 0.86, metalness: 0.02,
  });
  const matRug = new THREE.MeshStandardMaterial({
    map: rugAlbedo, bumpMap: fabricBump, bumpScale: 0.018, roughness: 0.92, metalness: 0.0,
  });

  function enableShadow(obj, cast = true, receive = true) {
    obj.traverse(o => {
      if (o.isMesh) { o.castShadow = cast; o.receiveShadow = receive; }
    });
  }

  function addGlowSprite(parent, x, y, z, scale, color, opacity = 0.75) {
    const mat = new THREE.SpriteMaterial({
      map: glowSpriteTex, color, transparent: true, opacity,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    sp.position.set(x, y, z);
    sp.scale.set(scale, scale, 1);
    parent.add(sp);
    return sp;
  }

  // --------------------------------------------------------------------------
  // 4. CINEMATIC LIGHTING (WARM FIRESIDE + COOL MOONLIGHT CONTRAST)
  // --------------------------------------------------------------------------
  scene.background = new THREE.Color(0x160e0a);
  scene.fog = new THREE.FogExp2(0x1e130c, 0.026);

  // Restrained warm-brown hemisphere so shadows stay deep & atmospheric
  const hemiLight = new THREE.HemisphereLight(0xffe1b8, 0x3b2214, 0.42);
  scene.add(hemiLight);

  // Main warm overhead/fireside shadow-casting key light
  const keyLight = new THREE.DirectionalLight(0xffdcb0, 1.05);
  keyLight.position.set(-2.4, 4.6, 4.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.left = -5.5;
  keyLight.shadow.camera.right = 5.5;
  keyLight.shadow.camera.top = 5.5;
  keyLight.shadow.camera.bottom = -4.5;
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 18;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.025;
  keyLight.shadow.radius = 3;
  scene.add(keyLight);

  // Cool blue moonlight streaming through the snowy back window
  const moonLight = new THREE.DirectionalLight(0x88baff, 0.55);
  moonLight.position.set(0.3, 3.8, -5.8);
  moonLight.target.position.set(0, 0.4, 0.6);
  scene.add(moonLight);
  scene.add(moonLight.target);

  // Fireplace flickering PointLight
  const fireLight = new THREE.PointLight(0xff842b, 5.2, 10.5, 1.6);
  fireLight.position.set(-1.72, 0.88, -3.05);
  scene.add(fireLight);

  // Table lamp practical PointLight (toggleable)
  const lampLight = new THREE.PointLight(0xffc26e, 2.8, 8.0, 1.6);
  lampLight.position.set(-2.22, 1.48, -1.32);
  scene.add(lampLight);

  // Christmas tree warm golden shimmer PointLight
  const treeGlow = new THREE.PointLight(0xffcb66, 1.8, 6.5, 1.7);
  treeGlow.position.set(1.92, 1.85, -2.55);
  scene.add(treeGlow);

  // Retro TV light (toggleable)
  const tvLight = new THREE.PointLight(0x9bd2ff, 0.0, 5.2, 1.6);
  tvLight.position.set(2.35, 1.05, -1.05);
  scene.add(tvLight);

  // Laser dot light
  const laserLight = new THREE.PointLight(0xff2222, 0.0, 1.6, 2.0);
  scene.add(laserLight);

  // --------------------------------------------------------------------------
  // 5. ROOM ARCHITECTURE (SPACIOUS 9.6 x 9.5m LIVING ROOM + BEAMS + WAINSCOTING)
  // --------------------------------------------------------------------------
  const roomGroup = new THREE.Group();
  scene.add(roomGroup);
  const clickableProps = [];

  // Hardwood floor
  const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 11.0), matFloor);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(0, 0, 0.5);
  floorMesh.receiveShadow = true;
  floorMesh.name = 'floor';
  roomGroup.add(floorMesh);

  // Back wall & side walls
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 5.6), matWall);
  backWall.position.set(0, 2.8, -4.0);
  backWall.receiveShadow = true;
  roomGroup.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 5.6), matWall);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-4.8, 2.8, 0.5);
  leftWall.receiveShadow = true;
  roomGroup.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 5.6), matWall);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(4.8, 2.8, 0.5);
  rightWall.receiveShadow = true;
  roomGroup.add(rightWall);

  // Warm timber ceiling + exposed ceiling beams + crown molding
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 11.0), matDarkBeam);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, 5.05, 0.5);
  roomGroup.add(ceiling);

  // Crown molding along back & side walls
  const crownBack = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.18, 0.16), matWalnut);
  crownBack.position.set(0, 4.96, -3.93);
  roomGroup.add(crownBack);
  const crownLower = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.08, 0.1), matCreamTrim);
  crownLower.position.set(0, 4.84, -3.95);
  roomGroup.add(crownLower);

  // Exposed dark-oak ceiling beams spanning the room
  for (const bz of [-3.4, -1.7, 0.0, 1.7, 3.4]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.24, 0.26), matWalnut);
    beam.position.set(0, 4.94, bz);
    roomGroup.add(beam);
  }
  for (const bx of [-3.2, 0.0, 3.2]) {
    const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 9.6), matDarkBeam);
    crossBeam.position.set(bx, 4.98, 0.2);
    roomGroup.add(crossBeam);
  }

  // Detailed wainscoting + recessed molded panels + chair rail + baseboard
  function buildWainscotWall(len, x, z, rotY) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const base = new THREE.Mesh(new THREE.BoxGeometry(len, 1.28, 0.05), matWalnut);
    base.position.set(0, 0.64, 0.025);
    base.receiveShadow = true;
    g.add(base);
    const baseboard = new THREE.Mesh(new THREE.BoxGeometry(len, 0.16, 0.09), matWalnut);
    baseboard.position.set(0, 0.08, 0.045);
    g.add(baseboard);
    const chairRail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.08, 0.11), matWalnut);
    chairRail.position.set(0, 1.30, 0.055);
    g.add(chairRail);
    const railBead = new THREE.Mesh(new THREE.BoxGeometry(len, 0.03, 0.08), matCreamTrim);
    railBead.position.set(0, 1.24, 0.055);
    g.add(railBead);
    // Molded raised panel frames (InstancedMesh)
    const count = Math.floor(len / 0.95);
    const step = len / count;
    const fInst = new THREE.InstancedMesh(new THREE.BoxGeometry(step - 0.16, 0.82, 0.025), matDarkBeam, count);
    const iInst = new THREE.InstancedMesh(new THREE.BoxGeometry(step - 0.28, 0.70, 0.032), matWalnut, count);
    const dm = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      dm.position.set(-len / 2 + step * (i + 0.5), 0.69, 0.058);
      dm.updateMatrix();
      fInst.setMatrixAt(i, dm.matrix);
      iInst.setMatrixAt(i, dm.matrix);
    }
    g.add(fInst, iInst);
    roomGroup.add(g);
  }
  buildWainscotWall(9.8, 0, -4.0, 0);
  buildWainscotWall(9.6, -4.8, 0.5, Math.PI / 2);
  buildWainscotWall(9.6, 4.8, 0.5, -Math.PI / 2);

  // --------------------------------------------------------------------------
  // 6. WOVEN PERSIAN / NORDIC RUG WITH FRINGE TASSELS
  // --------------------------------------------------------------------------
  const rugGroup = new THREE.Group();
  rugGroup.position.set(0, 0.0, 0.35);
  roomGroup.add(rugGroup);
  const rugMesh = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.026, 3.25), matRug);
  rugMesh.position.y = 0.013;
  rugMesh.receiveShadow = true;
  rugGroup.add(rugMesh);
  // Fringe tassels on left and right ends (InstancedMesh)
  const fringeGeo = new THREE.BoxGeometry(0.11, 0.009, 0.026);
  const fringeCount = 84;
  const fringeMesh = new THREE.InstancedMesh(fringeGeo, matCreamKnit, fringeCount);
  const fDummy = new THREE.Object3D();
  for (let i = 0; i < 42; i++) {
    const fz = -1.56 + (i / 41) * 3.12;
    fDummy.position.set(-2.20, 0.006, fz); fDummy.updateMatrix();
    fringeMesh.setMatrixAt(i, fDummy.matrix);
    fDummy.position.set(2.20, 0.006, fz); fDummy.updateMatrix();
    fringeMesh.setMatrixAt(42 + i, fDummy.matrix);
  }
  rugGroup.add(fringeMesh);

  // --------------------------------------------------------------------------
  // 7. ANIMATED SCENE COLLECTION
  // --------------------------------------------------------------------------
  const anim = {
    fireOn: true,
    twinkle: true,
    flames: [],
    embers: [],
    candleFlames: [],
    treeLights: [],
    garlandLights: [],
    snow: null,
    snowVel: [],
    motes: null,
    moteData: [],
    steam: [],
  };

  // --------------------------------------------------------------------------
  // 8. HERO #1: SCULPTED STONE & BRICK FIREPLACE (CHIMNEY TO CEILING)
  // --------------------------------------------------------------------------
  const fireGroup = new THREE.Group();
  fireGroup.position.set(-1.72, 0, -3.55);
  fireGroup.userData.propId = 'fireplace';
  roomGroup.add(fireGroup);
  clickableProps.push(fireGroup);

  // Full chimney breast rising to the ceiling
  const chimneyUpper = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.95, 0.72), matBrick);
  chimneyUpper.position.set(0, 3.65, -0.08);
  fireGroup.add(chimneyUpper);
  // Stone trim band near ceiling
  const chimneyCrown = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.16, 0.80), matStone);
  chimneyCrown.position.set(0, 4.92, -0.06);
  fireGroup.add(chimneyCrown);

  // Raised sculpted stone hearth slab
  const hearth = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.16, 1.18), matStone);
  hearth.position.set(0, 0.08, 0.20);
  fireGroup.add(hearth);
  const hearthLip = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.05, 1.24), matStone);
  hearthLip.position.set(0, 0.17, 0.20);
  fireGroup.add(hearthLip);

  // Left & right brick piers + arched stone keystone lintel
  for (const sx of [-1, 1]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.65, 0.78), matBrick);
    pier.position.set(sx * 0.74, 0.99, -0.02);
    fireGroup.add(pier);
    // Decorative stone quoins
    for (let q = 0; q < 4; q++) {
      const quoin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.81), matStone);
      quoin.position.set(sx * 0.94, 0.35 + q * 0.42, -0.02);
      fireGroup.add(quoin);
    }
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.32, 0.82), matBrick);
  lintel.position.set(0, 1.88, -0.02);
  fireGroup.add(lintel);
  const keystone = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.86), matStone);
  keystone.position.set(0, 1.88, -0.01);
  fireGroup.add(keystone);

  // Recessed dark firebox
  const matFirebox = new THREE.MeshStandardMaterial({ color: 0x160c08, roughness: 0.96 });
  const fbBack = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.48, 0.12), matFirebox);
  fbBack.position.set(0, 0.92, -0.32);
  fireGroup.add(fbBack);
  const fbFloor = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.06, 0.65), matFirebox);
  fbFloor.position.set(0, 0.19, 0.0);
  fireGroup.add(fbFloor);

  // Carved walnut mantelpiece + scrolled corbels
  const mantel = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.15, 0.94), matWalnut);
  mantel.position.set(0, 2.12, 0.04);
  fireGroup.add(mantel);
  const mantelMolding = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.07, 0.88), matDarkBeam);
  mantelMolding.position.set(0, 2.02, 0.03);
  fireGroup.add(mantelMolding);
  for (const sx of [-0.76, 0.76]) {
    const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.22), matWalnut);
    corbel.position.set(sx, 1.92, 0.38);
    fireGroup.add(corbel);
  }

  // Iron grate & charred logs with glowing orange ember bed
  for (let i = -2; i <= 2; i++) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.42, 6), matIron);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(i * 0.18, 0.28, 0.04);
    fireGroup.add(bar);
  }
  const matLog = new THREE.MeshStandardMaterial({ color: 0x3b2112, roughness: 0.95 });
  const matEmberBed = new THREE.MeshBasicMaterial({ color: 0xff5a12 });
  const emberBed = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.34), matEmberBed);
  emberBed.position.set(0, 0.26, 0.02);
  fireGroup.add(emberBed);
  const logSpecs = [
    [-0.12, 0.34, 0.04, 0.15, 0.32, 0.1],
    [0.14, 0.35, -0.02, -0.1, -0.45, -0.12],
    [0.0, 0.44, 0.0, 0.08, 0.12, 0.28],
  ];
  for (const [lx, ly, lz, rx, ry, rz] of logSpecs) {
    const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.62, 8), matLog);
    lg.rotation.set(rx, ry, Math.PI / 2 + rz);
    lg.position.set(lx, ly, lz);
    fireGroup.add(lg);
  }

  // Multi-layered sculpted flames + soft warm fire halo + rising embers
  const flameCols = [0xff5508, 0xff8c1a, 0xffc845, 0xfff0a0];
  for (let i = 0; i < 11; i++) {
    const tier = i % 4;
    const rad = 0.08 + (3 - tier) * 0.03;
    const h = 0.26 + (tier === 1 || tier === 2 ? 0.26 : 0.16);
    const fl = new THREE.Mesh(
      new THREE.ConeGeometry(rad, h, 7),
      new THREE.MeshBasicMaterial({
        color: flameCols[tier], transparent: true, opacity: tier === 3 ? 0.95 : 0.78,
        blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    fl.position.set(-0.32 + (i / 10) * 0.64, 0.42 + tier * 0.04, 0.02 + (i % 2) * 0.05);
    fireGroup.add(fl);
    anim.flames.push({ mesh: fl, baseY: fl.position.y, phase: i * 1.13 });
  }
  const fireHalo = addGlowSprite(fireGroup, 0, 0.68, 0.18, 1.85, 0xff8830, 0.55);

  for (let i = 0; i < 16; i++) {
    const em = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 5, 5),
      new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffd270 : 0xff7722 })
    );
    em.position.set((Math.random() - 0.5) * 0.62, 0.38 + Math.random() * 1.0, 0.04);
    fireGroup.add(em);
    anim.embers.push({ mesh: em, spd: 0.32 + Math.random() * 0.45, ph: Math.random() * 6.28 });
  }

  // Brass fireplace tools stand on hearth right + stacked firewood on hearth left
  const toolStand = new THREE.Group();
  toolStand.position.set(0.88, 0.19, 0.48);
  fireGroup.add(toolStand);
  const tsBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.04, 12), matBrass);
  tsBase.position.y = 0.02; toolStand.add(tsBase);
  const tsPole = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.66, 8), matBrass);
  tsPole.position.y = 0.35; toolStand.add(tsPole);
  const tsKnob = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), matBrass);
  tsKnob.position.y = 0.69; toolStand.add(tsKnob);
  for (const tx of [-0.045, 0.045]) {
    const poker = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.56, 6), matIron);
    poker.position.set(tx, 0.32, 0.03); toolStand.add(poker);
  }

  // Brass fire screen mesh frame
  const screenL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.72, 0.03), matBrass);
  screenL.position.set(-0.56, 0.54, 0.44); fireGroup.add(screenL);
  const screenR = screenL.clone(); screenR.position.x = 0.56; fireGroup.add(screenR);
  const screenTop = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.03, 0.03), matBrass);
  screenTop.position.set(0, 0.89, 0.44); fireGroup.add(screenTop);

  // Knit stockings with curved feet & fluffy white cuffs hanging from mantel
  function addStocking(sx, mat) {
    const sg = new THREE.Group();
    sg.position.set(sx, 1.98, 0.49);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.088, 0.36, 10), mat);
    leg.position.y = -0.22; sg.add(leg);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.092, 10, 8), mat);
    foot.scale.set(1.35, 0.82, 0.85);
    foot.position.set(0.07, -0.40, 0.02); sg.add(foot);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.112, 0.11, 10), matCreamKnit);
    cuff.position.y = -0.04; sg.add(cuff);
    fireGroup.add(sg);
  }
  addStocking(-0.52, matVelvetRed);
  addStocking(0.0, matVelvetGreen);
  addStocking(0.52, matVelvetRed);

  // Evergreen mantel garland + glowing brass candlesticks
  const matPine1 = new THREE.MeshStandardMaterial({ color: 0x1b5230, roughness: 0.78 });
  const matPine2 = new THREE.MeshStandardMaterial({ color: 0x266b3d, roughness: 0.76 });
  for (let i = 0; i < 18; i++) {
    const u = i / 17;
    const gx = -0.98 + u * 1.96;
    const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.10, 0), i % 2 ? matPine1 : matPine2);
    tuft.scale.set(1.3, 0.72, 0.85);
    tuft.position.set(gx, 2.23, 0.44 + Math.sin(u * Math.PI) * 0.05);
    fireGroup.add(tuft);
  }
  function addCandlestick(cx, h) {
    const cg = new THREE.Group();
    cg.position.set(cx, 2.20, 0.24);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.065, 0.04, 10), matBrass);
    base.position.y = 0.02; cg.add(base);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.022, h, 8), matBrass);
    stem.position.y = 0.04 + h / 2; cg.add(stem);
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.22, 8), matCreamKnit);
    candle.position.y = 0.04 + h + 0.11; cg.add(candle);
    const cf = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.065, 6), new THREE.MeshBasicMaterial({ color: 0xffe484 }));
    cf.position.y = 0.04 + h + 0.25; cg.add(cf);
    const sp = addGlowSprite(cg, 0, 0.04 + h + 0.26, 0, 0.34, 0xffc860, 0.65);
    anim.candleFlames.push({ mesh: cf, sprite: sp, phase: cx * 4.3 });
    fireGroup.add(cg);
  }
  addCandlestick(-0.84, 0.20);
  addCandlestick(-0.68, 0.13);
  addCandlestick(0.82, 0.18);

  // Framed Cozy Holiday Oil Painting + Lush Evergreen Wreath on Chimney Breast
  const frameGroup = new THREE.Group();
  frameGroup.position.set(0, 3.22, 0.30);
  fireGroup.add(frameGroup);
  const goldFrame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.90, 0.07), matBrass);
  frameGroup.add(goldFrame);
  const innerMat = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.76, 0.08), matCreamTrim);
  frameGroup.add(innerMat);
  const painting = new THREE.Mesh(
    new THREE.PlaneGeometry(0.92, 0.64),
    new THREE.MeshStandardMaterial({ map: paintingTex, roughness: 0.45, metalness: 0.04 })
  );
  painting.position.z = 0.043;
  frameGroup.add(painting);

  // Lush evergreen Christmas wreath above painting
  const wreath = new THREE.Group();
  wreath.position.set(0, 4.18, 0.32);
  fireGroup.add(wreath);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.085, 0), i % 2 ? matPine1 : matPine2);
    leaf.position.set(Math.cos(a) * 0.27, Math.sin(a) * 0.27, 0);
    wreath.add(leaf);
    if (i % 3 === 0) {
      const berry = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), matVelvetRed);
      berry.position.set(Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0.06);
      wreath.add(berry);
    }
  }
  const wBow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.07), matVelvetRed);
  wBow.position.set(0, -0.26, 0.06); wreath.add(wBow);
  enableShadow(fireGroup, true, true);

  // --------------------------------------------------------------------------
  // 9. DEEP RECESSED WINTER WINDOW + PLEATED VELVET CURTAINS + SNOWY NIGHT
  // --------------------------------------------------------------------------
  const winGroup = new THREE.Group();
  winGroup.position.set(0.18, 3.05, -3.96);
  roomGroup.add(winGroup);

  // Exterior night sky backdrop + silhouetted snow-dusted pine trees
  const nightTex = makeCanvasTex(256, 320, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.0, '#0a1430');
    g.addColorStop(0.55, '#162b54');
    g.addColorStop(0.82, '#244170');
    g.addColorStop(1.0, '#6e8db5');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const rnd = seededRand(909);
    for (let i = 0; i < 85; i++) {
      ctx.fillStyle = i % 6 === 0 ? '#fff5cf' : '#d8e8ff';
      const r = i % 9 === 0 ? 1.8 : 1.0;
      ctx.beginPath(); ctx.arc(rnd() * w, rnd() * h * 0.65, r, 0, Math.PI * 2); ctx.fill();
    }
    // Glowing crescent moon (offscreen composite for crisp crescent with zero dark circle artifact)
    const mg = ctx.createRadialGradient(184, 62, 6, 184, 62, 56);
    mg.addColorStop(0, 'rgba(230,242,255,0.60)'); mg.addColorStop(0.5, 'rgba(170,205,255,0.18)'); mg.addColorStop(1, 'rgba(170,205,255,0)');
    ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(184, 62, 56, 0, Math.PI * 2); ctx.fill();
    const mc = document.createElement('canvas'); mc.width = 64; mc.height = 64;
    const mctx = mc.getContext('2d');
    mctx.fillStyle = '#f8fbff'; mctx.beginPath(); mctx.arc(32, 32, 19, 0, Math.PI * 2); mctx.fill();
    mctx.globalCompositeOperation = 'destination-out';
    mctx.beginPath(); mctx.arc(41, 26, 16, 0, Math.PI * 2); mctx.fill();
    ctx.drawImage(mc, 184 - 32, 62 - 32);
    // Soft moonlit snow hills
    ctx.fillStyle = '#5c789e';
    ctx.beginPath(); ctx.moveTo(0, 250); ctx.quadraticCurveTo(80, 224, 168, 244); ctx.quadraticCurveTo(222, 232, 256, 248); ctx.lineTo(256, 320); ctx.lineTo(0, 320); ctx.fill();
    ctx.fillStyle = '#9db5d2';
    ctx.beginPath(); ctx.moveTo(0, 272); ctx.quadraticCurveTo(120, 256, 256, 274); ctx.lineTo(256, 320); ctx.lineTo(0, 320); ctx.fill();
    // Layered multi-tier snow-dusted evergreen pine silhouettes
    for (const [tx, ty, s] of [[24, 274, 1.0], [64, 268, 1.2], [116, 276, 0.85], [166, 270, 1.15], [220, 274, 1.28]]) {
      for (let tier = 0; tier < 3; tier++) {
        const tw = (24 - tier * 5) * s;
        const th = (34 - tier * 4) * s;
        const baseY = ty - tier * 22 * s;
        ctx.fillStyle = '#0f203b';
        ctx.beginPath(); ctx.moveTo(tx, baseY - th); ctx.lineTo(tx - tw, baseY); ctx.lineTo(tx + tw, baseY); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(218,234,252,0.52)';
        ctx.beginPath(); ctx.moveTo(tx, baseY - th); ctx.lineTo(tx - tw * 0.52, baseY - th * 0.42); ctx.lineTo(tx + tw * 0.45, baseY - th * 0.45); ctx.closePath(); ctx.fill();
      }
    }
  }, { repeat: [1, 1] });

  const winBackdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(1.52, 1.98),
    new THREE.MeshBasicMaterial({ map: nightTex })
  );
  winBackdrop.position.z = -0.02;
  winGroup.add(winBackdrop);

  // Deep recessed wooden window casing, sill & mullions
  const frameBars = [
    [1.76, 0.12, 0.16, 0, 1.03, 0.04],
    [1.86, 0.12, 0.24, 0, -1.03, 0.08], // thick sill
    [0.12, 2.16, 0.16, -0.82, 0, 0.04],
    [0.12, 2.16, 0.16, 0.82, 0, 0.04],
    [0.055, 1.98, 0.08, 0, 0, 0.04],   // vertical mullion
    [1.52, 0.055, 0.08, 0, 0.18, 0.04], // horizontal mullion
    [1.52, 0.045, 0.07, 0, -0.45, 0.04],
  ];
  for (const [w, h, d, x, y, z] of frameBars) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matWalnut);
    b.position.set(x, y, z);
    winGroup.add(b);
  }
  // Subtle frost glow along bottom panes
  const frostMat = new THREE.MeshBasicMaterial({ color: 0xdceeff, transparent: true, opacity: 0.18 });
  const frostPane = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.26), frostMat);
  frostPane.position.set(0, -0.84, 0.01);
  winGroup.add(frostPane);

  // 3D Falling snow particles visible inside the window recess
  const SNOW_N = 95;
  const snowPos = new Float32Array(SNOW_N * 3);
  for (let i = 0; i < SNOW_N; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 1.46;
    snowPos[i * 3 + 1] = (Math.random() - 0.5) * 1.92;
    snowPos[i * 3 + 2] = 0.015;
    anim.snowVel.push(0.16 + Math.random() * 0.28);
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  anim.snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xf4f9ff, size: 0.036, transparent: true, opacity: 0.85 }));
  winGroup.add(anim.snow);

  // Brass curtain rod + heavy pleated velvet curtains flanking the window
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 2.38, 10), matBrass);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0, 1.18, 0.16);
  winGroup.add(rod);
  for (const sx of [-1.20, 1.20]) {
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), matBrass);
    finial.position.set(sx, 1.18, 0.16);
    winGroup.add(finial);
  }
  for (const side of [-1, 1]) {
    const cg = new THREE.Group();
    cg.position.set(side * 0.94, 0.05, 0.16);
    for (let p = 0; p < 5; p++) {
      const px = (p - 2) * 0.072;
      const pleat = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.058, 2.26, 8), p % 2 ? matVelvetRed : matVelvetDark);
      pleat.position.set(px, 0, Math.sin(p * 1.2) * 0.025);
      cg.add(pleat);
    }
    // Gold tie-back band
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.022, 6, 14), matBrass);
    tie.rotation.x = Math.PI / 2;
    tie.position.set(0, -0.32, 0.02);
    cg.add(tie);
    winGroup.add(cg);
  }

  // Two warm glowing brass wall sconces flanking the window
  for (const sx of [-1.42, 1.42]) {
    const sc = new THREE.Group();
    sc.position.set(0.18 + sx, 3.05, -3.92);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 12), matBrass);
    plate.rotation.x = Math.PI / 2; sc.add(plate);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.16, 8), matBrass);
    arm.rotation.x = Math.PI / 2; arm.position.z = 0.08; sc.add(arm);
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xfff1d0, emissive: 0xffb85c, emissiveIntensity: 1.4, roughness: 0.25 })
    );
    globe.position.set(0, 0.06, 0.16); sc.add(globe);
    addGlowSprite(sc, 0, 0.06, 0.18, 0.65, 0xffc872, 0.55);
    roomGroup.add(sc);
  }

  // --------------------------------------------------------------------------
  // 10. HERO #2: PLUSH SCULPTED LIVING ROOM SOFA
  // --------------------------------------------------------------------------
  const sofa = new THREE.Group();
  sofa.position.set(0.18, 0, -3.12);
  roomGroup.add(sofa);

  // Turned dark walnut legs
  for (const [lx, lz] of [[-1.02, 0.36], [1.02, 0.36], [-1.02, -0.36], [1.02, -0.36]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.028, 0.16, 10), matWalnut);
    leg.position.set(lx, 0.08, lz);
    sofa.add(leg);
  }
  // Upholstered base frame
  const sofaDeck = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.26, 0.96), matVelvetDark);
  sofaDeck.position.set(0, 0.28, 0);
  sofa.add(sofaDeck);

  // Sculpted plush seat cushions (rounded capsule-like volume)
  for (const cx of [-0.52, 0.52]) {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.17, 0.78), matVelvetRed);
    seat.position.set(cx, 0.48, 0.06);
    sofa.add(seat);
    const frontRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.96, 10), matVelvetRed);
    frontRoll.rotation.z = Math.PI / 2;
    frontRoll.position.set(cx, 0.48, 0.44);
    sofa.add(frontRoll);
  }

  // Tufted plush backrest + curved top bolster
  const backBody = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.72, 0.24), matVelvetRed);
  backBody.position.set(0, 0.84, -0.36);
  sofa.add(backBody);
  const backTop = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 2.18, 12), matVelvetRed);
  backTop.rotation.z = Math.PI / 2;
  backTop.position.set(0, 1.18, -0.36);
  sofa.add(backTop);
  // Subtle tufted buttons
  for (const bx of [-0.72, -0.24, 0.24, 0.72]) {
    for (const by of [0.74, 0.98]) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), matVelvetDark);
      btn.position.set(bx, by, -0.23);
      sofa.add(btn);
    }
  }

  // Rounded rolled armrests
  for (const ax of [-1.10, 1.10]) {
    const armBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.96), matVelvetRed);
    armBody.position.set(ax, 0.56, 0);
    sofa.add(armBody);
    const armRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.98, 12), matVelvetRed);
    armRoll.rotation.x = Math.PI / 2;
    armRoll.position.set(ax, 0.77, 0);
    sofa.add(armRoll);
  }

  // Sculpted plump square throw cushions (puffed box geometry, not spheres!)
  function makePillowGeo(w, h, d) {
    const geo = new THREE.BoxGeometry(w, h, d, 6, 6, 3);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const nx = pos.getX(i) / (w * 0.5);
      const ny = pos.getY(i) / (h * 0.5);
      const nz = pos.getZ(i) / (d * 0.5);
      const puff = Math.cos(nx * Math.PI * 0.46) * Math.cos(ny * Math.PI * 0.46);
      const pinch = 1.0 - 0.16 * (nx * nx * ny * ny);
      pos.setX(i, pos.getX(i) * pinch);
      pos.setY(i, pos.getY(i) * pinch);
      pos.setZ(i, pos.getZ(i) * (0.45 + 0.85 * puff) + Math.sign(nz) * 0.02 * puff);
    }
    geo.computeVertexNormals();
    return geo;
  }
  const pillowGeoLg = makePillowGeo(0.42, 0.40, 0.16);
  const pillowGeoSm = makePillowGeo(0.34, 0.32, 0.14);
  function addPillow(x, y, z, rx, ry, rz, mat, small = false) {
    const p = new THREE.Mesh(small ? pillowGeoSm : pillowGeoLg, mat);
    p.position.set(x, y, z);
    p.rotation.set(rx, ry, rz);
    sofa.add(p);
  }
  addPillow(-0.78, 0.76, -0.12, -0.22, 0.35, 0.12, matPlaid, false);
  addPillow(-0.54, 0.72, -0.02, -0.14, 0.12, -0.08, matCreamKnit, true);
  addPillow(0.76, 0.76, -0.12, -0.22, -0.32, -0.10, matVelvetGreen, false);

  // Softly draped knitted throw blanket over the right armrest & seat
  const blanketTop = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.055, 0.68), matCreamKnit);
  blanketTop.position.set(0.32, 0.59, 0.14);
  blanketTop.rotation.y = 0.08;
  sofa.add(blanketTop);
  const blanketDrape = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.34, 0.055), matCreamKnit);
  blanketDrape.position.set(0.34, 0.42, 0.49);
  blanketDrape.rotation.x = -0.14;
  sofa.add(blanketDrape);
  enableShadow(sofa, true, true);

  // --------------------------------------------------------------------------
  // 11. HERO #3: LUSH MULTI-LAYERED CHRISTMAS TREE + ORNAMENTS + GIFTS
  // --------------------------------------------------------------------------
  const xmasTree = new THREE.Group();
  xmasTree.position.set(1.98, 0, -3.15);
  xmasTree.userData.propId = 'xmastree';
  roomGroup.add(xmasTree);
  clickableProps.push(xmasTree);

  // Tree stand & woven tree skirt
  const treeSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.98, 0.05, 24), matCreamKnit);
  treeSkirt.position.y = 0.025;
  treeSkirt.receiveShadow = true;
  xmasTree.add(treeSkirt);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.68, 10), matLog);
  trunk.position.y = 0.34;
  xmasTree.add(trunk);

  // Organic layered pine boughs (8 tiers of overlapping scalloped foliage cones + branch clusters)
  const matPine3 = new THREE.MeshStandardMaterial({ color: 0x133e23, roughness: 0.82 });
  const boughGeo = new THREE.ConeGeometry(1, 1, 7);
  const boughMats = [matPine1, matPine2, matPine3];
  const tierCount = 8;
  for (let t = 0; t < tierCount; t++) {
    const u = t / (tierCount - 1);
    const y = 0.68 + u * 2.52;
    const rad = 1.08 * (1 - u * 0.78);
    const h = 0.72 * (1 - u * 0.42);
    // Core bough cone
    const core = new THREE.Mesh(boughGeo, boughMats[t % 3]);
    core.scale.set(rad, h, rad);
    core.position.y = y;
    core.rotation.y = t * 0.72;
    core.castShadow = true; core.receiveShadow = true;
    xmasTree.add(core);

  }
  // Protruding branch tips instanced in a single draw call (lush organic silhouette)
  const tipMatrices = [];
  const tipCols = [];
  const tDummy = new THREE.Object3D();
  const tCol = new THREE.Color();
  const pineHex = [0x1b5230, 0x266b3d, 0x133e23];
  for (let t = 0; t < tierCount; t++) {
    const u = t / (tierCount - 1);
    const y = 0.68 + u * 2.52;
    const rad = 1.08 * (1 - u * 0.78);
    const h = 0.72 * (1 - u * 0.42);
    const tips = Math.max(5, 11 - t);
    for (let k = 0; k < tips; k++) {
      const ang = (k / tips) * Math.PI * 2 + t * 0.45;
      const tr = rad * 0.36;
      tDummy.position.set(Math.cos(ang) * rad * 0.64, y - h * 0.22, Math.sin(ang) * rad * 0.64);
      tDummy.rotation.set(Math.sin(ang) * 0.62, 0, -Math.cos(ang) * 0.62);
      tDummy.scale.set(tr, tr * 1.45, tr);
      tDummy.updateMatrix();
      tipMatrices.push(tDummy.matrix.clone());
      tipCols.push(pineHex[(t + k) % 3]);
    }
  }
  const tipInst = new THREE.InstancedMesh(boughGeo, new THREE.MeshStandardMaterial({ roughness: 0.80 }), tipMatrices.length);
  tipInst.castShadow = true; tipInst.receiveShadow = true;
  for (let i = 0; i < tipMatrices.length; i++) {
    tipInst.setMatrixAt(i, tipMatrices[i]);
    tipInst.setColorAt(i, tCol.setHex(tipCols[i]));
  }
  xmasTree.add(tipInst);

  // Draped golden bead/tinsel garland spiralling cleanly below the star tip
  const spiralPts = [];
  for (let i = 0; i <= 72; i++) {
    const u = i / 72;
    const ang = u * Math.PI * 9.5;
    const y = 0.60 + u * 2.42;
    const r = Math.max(0.14, (1.02 * (1 - u * 0.82)) + 0.02);
    spiralPts.push(new THREE.Vector3(Math.cos(ang) * r, y + Math.sin(ang * 3) * 0.025, Math.sin(ang) * r));
  }
  const garlandCurve = new THREE.CatmullRomCurve3(spiralPts);
  const garlandMesh = new THREE.Mesh(new THREE.TubeGeometry(garlandCurve, 88, 0.019, 6, false), matBrass);
  xmasTree.add(garlandMesh);

  // 42 Glossy Metallic & Matte Ornaments (InstancedMesh reflecting warm PMREM!)
  const ORN_N = 42;
  const ornGeo = new THREE.SphereGeometry(0.068, 12, 10);
  const ornMat = new THREE.MeshStandardMaterial({ roughness: 0.16, metalness: 0.88 });
  const ornInst = new THREE.InstancedMesh(ornGeo, ornMat, ORN_N);
  const ornCols = [0xc92228, 0xf2c652, 0xeae2d2, 0x1e6e40, 0xd86b28, 0xe2b49a];
  const oDummy = new THREE.Object3D();
  const oCol = new THREE.Color();
  for (let i = 0; i < ORN_N; i++) {
    const u = 0.06 + (i / ORN_N) * 0.86;
    const ang = i * 2.39996; // golden angle
    const y = 0.64 + u * 2.60;
    const r = (1.04 * (1 - u * 0.78)) + 0.03;
    oDummy.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
    const sc = 0.82 + (i % 3) * 0.18;
    oDummy.scale.setScalar(sc);
    oDummy.updateMatrix();
    ornInst.setMatrixAt(i, oDummy.matrix);
    ornInst.setColorAt(i, oCol.setHex(ornCols[i % ornCols.length]));
  }
  xmasTree.add(ornInst);

  // 56 Twinkling Warm & Festive Fairy Lights batched in ONE Points draw call
  const lightCols = [0xffe090, 0xff5a45, 0xffd268, 0x66e08c, 0xfff5d8];
  const TL_N = 56;
  const tlPos = new Float32Array(TL_N * 3);
  const tlCol = new Float32Array(TL_N * 3);
  const tlBaseCols = [];
  for (let i = 0; i < TL_N; i++) {
    const u = 0.04 + (i / TL_N) * 0.86;
    const ang = i * 1.618 * Math.PI + 0.5;
    const y = 0.58 + u * 2.52;
    const r = (1.03 * (1 - u * 0.78)) + 0.05;
    tlPos[i * 3] = Math.cos(ang) * r;
    tlPos[i * 3 + 1] = y;
    tlPos[i * 3 + 2] = Math.sin(ang) * r;
    const c = new THREE.Color(lightCols[i % lightCols.length]);
    tlBaseCols.push(c);
    tlCol[i * 3] = c.r; tlCol[i * 3 + 1] = c.g; tlCol[i * 3 + 2] = c.b;
  }
  const tlGeo = new THREE.BufferGeometry();
  tlGeo.setAttribute('position', new THREE.BufferAttribute(tlPos, 3));
  tlGeo.setAttribute('color', new THREE.BufferAttribute(tlCol, 3));
  const treePoints = new THREE.Points(tlGeo, new THREE.PointsMaterial({
    map: glowSpriteTex, size: 0.28, vertexColors: true, transparent: true, opacity: 0.92,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  xmasTree.add(treePoints);
  anim.treePoints = { geo: tlGeo, baseCols: tlBaseCols };

  // Sculpted 5-pointed 3D Extruded Golden Star Topper
  const starGroup = new THREE.Group();
  starGroup.position.set(0, 3.56, 0);
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const rad = i % 2 === 0 ? 0.22 : 0.095;
    if (i === 0) starShape.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else starShape.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  starShape.closePath();
  const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 2 });
  starGeo.center();
  const starMat = new THREE.MeshStandardMaterial({
    color: 0xffe484, emissive: 0xffb838, emissiveIntensity: 1.6, roughness: 0.18, metalness: 0.88,
  });
  const starMesh = new THREE.Mesh(starGeo, starMat);
  starGroup.add(starMesh);
  addGlowSprite(starGroup, 0, 0, 0.06, 0.92, 0xffe088, 0.68);
  xmasTree.add(starGroup);

  // Richly wrapped gift boxes with ribbons & bows underneath
  const gifts = [
    [-0.58, 0.56, 0.44, 0.34, 0.40, 0.22, 0xb52424, 0xf2d178],
    [0.48, 0.64, 0.38, 0.26, 0.38, -0.35, 0x1d5b38, 0xe8d8b8],
    [-0.12, 0.78, 0.50, 0.24, 0.36, 0.08, 0x203b66, 0xf2c85c],
    [0.12, 0.56, 0.32, 0.44, 0.32, -0.18, 0xd4a442, 0x9e1f24],
    [-0.42, 0.86, 0.28, 0.22, 0.28, 0.45, 0x9e1f24, 0xf5efe2],
  ];
  for (const [gx, gz, gw, gh, gd, rot, boxCol, ribCol] of gifts) {
    const gg = new THREE.Group();
    gg.position.set(gx, gh / 2, gz);
    gg.rotation.y = rot;
    const bMat = new THREE.MeshStandardMaterial({ color: boxCol, roughness: 0.42, metalness: 0.12 });
    const rMat = new THREE.MeshStandardMaterial({ color: ribCol, roughness: 0.28, metalness: 0.55 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(gw, gh, gd), bMat);
    box.castShadow = true; box.receiveShadow = true; gg.add(box);
    const r1 = new THREE.Mesh(new THREE.BoxGeometry(gw * 0.16, gh + 0.015, gd + 0.015), rMat);
    const r2 = new THREE.Mesh(new THREE.BoxGeometry(gw + 0.015, gh + 0.015, gd * 0.16), rMat);
    gg.add(r1, r2);
    const bow = new THREE.Mesh(new THREE.TorusKnotGeometry(0.045, 0.014, 24, 6), rMat);
    bow.position.y = gh / 2 + 0.03; bow.scale.set(1.2, 0.7, 1.2);
    gg.add(bow);
    xmasTree.add(gg);
  }

  // --------------------------------------------------------------------------
  // 12. OVERHEAD WROUGHT-IRON & WARM GLASS HOLIDAY CHANDELIER + WALL GARLAND
  // --------------------------------------------------------------------------
  const chand = new THREE.Group();
  chand.position.set(0.0, 4.52, -1.85);
  roomGroup.add(chand);
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.68, 8), matIron);
  chain.position.y = 0.34; chand.add(chain);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.028, 8, 28), matIron);
  ring.rotation.x = Math.PI / 2; chand.add(ring);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const cx = Math.cos(a) * 0.62, cz = Math.sin(a) * 0.62;
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.62, 6), matIron);
    spoke.rotation.z = Math.PI / 2; spoke.rotation.y = -a;
    spoke.position.set(cx * 0.5, 0, cz * 0.5); chand.add(spoke);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.038, 0.10, 10),
      new THREE.MeshStandardMaterial({ color: 0xfff0cc, emissive: 0xffb850, emissiveIntensity: 1.5, roughness: 0.3 })
    );
    cup.position.set(cx, 0.07, cz); chand.add(cup);
    addGlowSprite(chand, cx, 0.10, cz, 0.52, 0xffd278, 0.52);
  }

  // Draped warm fairy lights across the upper back wall (single Points draw call)
  const GL_N = 24;
  const glPos = new Float32Array(GL_N * 3);
  const glCol = new Float32Array(GL_N * 3);
  const glBase = [];
  for (let i = 0; i < GL_N; i++) {
    const u = i / (GL_N - 1);
    glPos[i * 3] = -3.4 + u * 6.8;
    glPos[i * 3 + 1] = 4.62 - Math.abs(Math.sin(u * Math.PI * 3)) * 0.24;
    glPos[i * 3 + 2] = -3.88;
    const c = new THREE.Color([0xffe096, 0xff6b52, 0xfff3cc, 0x62d982][i % 4]);
    glBase.push(c);
    glCol[i * 3] = c.r; glCol[i * 3 + 1] = c.g; glCol[i * 3 + 2] = c.b;
  }
  const glGeo = new THREE.BufferGeometry();
  glGeo.setAttribute('position', new THREE.BufferAttribute(glPos, 3));
  glGeo.setAttribute('color', new THREE.BufferAttribute(glCol, 3));
  roomGroup.add(new THREE.Points(glGeo, new THREE.PointsMaterial({
    map: glowSpriteTex, size: 0.28, vertexColors: true, transparent: true, opacity: 0.85,
    blending: THREE.AdditiveBlending, depthWrite: false,
  })));
  anim.garlandPoints = { geo: glGeo, baseCols: glBase };

  // --------------------------------------------------------------------------
  // 13. UPGRADED INTERACTIVE ROOM PROPS (KEEPING ALL 6 PROP IDS & FUNCTIONS)
  // --------------------------------------------------------------------------

  // (1) Turned-wood Side Table + Glowing Vintage Lamp + Steaming Hot Cocoa Mug
  const deskGroup = new THREE.Group();
  deskGroup.position.set(-2.22, 0, -1.32);
  roomGroup.add(deskGroup);
  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.44, 0.06, 20), matWalnut);
  tableTop.position.y = 0.76; deskGroup.add(tableTop);
  const tableShelf = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 16), matWalnut);
  tableShelf.position.y = 0.28; deskGroup.add(tableShelf);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.020, 0.74, 8), matWalnut);
    leg.position.set(Math.cos(a) * 0.30, 0.37, Math.sin(a) * 0.30);
    deskGroup.add(leg);
  }
  // Vintage Brass & Warm Fabric-Shade Table Lamp (propId: 'lamp')
  const lampGroup = new THREE.Group();
  lampGroup.position.set(-0.06, 0.79, -0.04);
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 0.08, 14), matBrass);
  lampBase.position.y = 0.04; lampGroup.add(lampBase);
  const lampBody = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), matVelvetGreen);
  lampBody.scale.set(1, 1.35, 1); lampBody.position.y = 0.20; lampGroup.add(lampBody);
  const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.22, 8), matBrass);
  lampStem.position.y = 0.38; lampGroup.add(lampStem);
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d4, emissive: 0xffc872, emissiveIntensity: 1.4, roughness: 0.75, side: THREE.DoubleSide,
  });
  const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.28, 18, 1, true), lampBulbMat);
  lampShade.position.y = 0.54; lampGroup.add(lampShade);
  const lampGlow = addGlowSprite(lampGroup, 0, 0.52, 0, 0.85, 0xffcc78, 0.55);
  lampGroup.userData.propId = 'lamp';
  deskGroup.add(lampGroup);
  clickableProps.push(lampGroup);

  // Steaming ceramic hot cocoa mug on the side table
  const mug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.048, 0.10, 12),
    new THREE.MeshStandardMaterial({ color: 0xb82c28, roughness: 0.22, metalness: 0.08 })
  );
  mug.position.set(0.22, 0.84, 0.16); deskGroup.add(mug);
  const cocoa = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.01, 10), new THREE.MeshStandardMaterial({ color: 0x3b1f10, roughness: 0.3 }));
  cocoa.position.set(0.22, 0.89, 0.16); deskGroup.add(cocoa);
  for (let i = 0; i < 4; i++) {
    const sw = addGlowSprite(deskGroup, 0.22, 0.94 + i * 0.08, 0.16, 0.12, 0xffffff, 0.16);
    anim.steam.push({ sprite: sw, phase: i * 1.5 });
  }
  enableShadow(deskGroup, true, true);

  // (2) Plush Multi-Tier Cat Tree (propId: 'tree')
  const treeGroup = new THREE.Group();
  treeGroup.position.set(-2.32, 0, 0.42);
  roomGroup.add(treeGroup);
  const matCatPlush = new THREE.MeshStandardMaterial({ map: catTreeTex, bumpMap: fabricBump, bumpScale: 0.015, roughness: 0.92 });
  const matSisal = new THREE.MeshStandardMaterial({ color: 0xb39464, bumpMap: fabricBump, bumpScale: 0.025, roughness: 0.95 });
  const ctBase = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.08, 18), matCatPlush);
  ctBase.position.y = 0.04; treeGroup.add(ctBase);
  const ctPost1 = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.72, 12), matSisal);
  ctPost1.position.set(-0.14, 0.42, -0.06); treeGroup.add(ctPost1);
  const ctMid = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.07, 16), matCatPlush);
  ctMid.position.set(-0.08, 0.78, -0.04); treeGroup.add(ctMid);
  const ctPost2 = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.58, 12), matSisal);
  ctPost2.position.set(0.08, 1.06, 0.04); treeGroup.add(ctPost2);
  const ctTop = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 18), matCatPlush);
  ctTop.position.set(0, 1.36, 0); treeGroup.add(ctTop);
  const ctRim = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.045, 8, 22), matCatPlush);
  ctRim.rotation.x = Math.PI / 2; ctRim.position.set(0, 1.42, 0); treeGroup.add(ctRim);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), matVelvetRed);
  pom.position.set(0.28, 1.16, 0.14); treeGroup.add(pom);
  treeGroup.userData.propId = 'tree';
  clickableProps.push(treeGroup);
  enableShadow(treeGroup, true, true);

  // (3) Wooden Console & Bookshelf + Retro Holiday CRT TV (propId: 'tv')
  const tvGroup = new THREE.Group();
  tvGroup.position.set(2.38, 0, -1.05);
  tvGroup.rotation.y = -0.46;
  roomGroup.add(tvGroup);
  const tvCabinet = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.72, 0.58), matWalnut);
  tvCabinet.position.y = 0.36; tvGroup.add(tvCabinet);
  // Decorative colorful books on lower shelf
  const bookCols = [0x8c2424, 0x1e5434, 0x263f6b, 0xd4a442, 0x6b3a58];
  for (let i = 0; i < 6; i++) {
    const bk = new THREE.Mesh(
      new THREE.BoxGeometry(0.065, 0.22 + (i % 3) * 0.03, 0.20),
      new THREE.MeshStandardMaterial({ color: bookCols[i % bookCols.length], roughness: 0.65 })
    );
    bk.position.set(-0.28 + i * 0.082, 0.22, 0.21);
    bk.rotation.z = i === 5 ? -0.18 : 0;
    tvGroup.add(bk);
  }
  const tvBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.58, 0.50),
    new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.45, metalness: 0.18 })
  );
  tvBody.position.set(0, 1.01, -0.02); tvGroup.add(tvBody);
  const tvBezel = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.50, 0.04), matIron);
  tvBezel.position.set(-0.02, 1.01, 0.23); tvGroup.add(tvBezel);

  const tvCanvas = document.createElement('canvas');
  tvCanvas.width = 96; tvCanvas.height = 72;
  const tvCtx = tvCanvas.getContext('2d');
  const tvTex = new THREE.CanvasTexture(tvCanvas);
  tvTex.colorSpace = THREE.SRGBColorSpace;
  const tvScreenMat = new THREE.MeshBasicMaterial({ map: tvTex, color: 0x181c22 });
  const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.40), tvScreenMat);
  tvScreen.position.set(-0.03, 1.01, 0.255);
  tvGroup.add(tvScreen);

  function drawTvStatic() {
    const t = performance.now() * 0.002;
    tvCtx.fillStyle = '#182644';
    tvCtx.fillRect(0, 0, 96, 72);
    // Animated snowy holiday broadcast + subtle retro scanlines
    tvCtx.fillStyle = '#1e5b34';
    tvCtx.beginPath(); tvCtx.moveTo(48, 12); tvCtx.lineTo(24, 58); tvCtx.lineTo(72, 58); tvCtx.closePath(); tvCtx.fill();
    tvCtx.fillStyle = '#ffe07a';
    tvCtx.beginPath(); tvCtx.arc(48, 12, 4, 0, Math.PI * 2); tvCtx.fill();
    for (let i = 0; i < 18; i++) {
      tvCtx.fillStyle = 'rgba(255,255,255,0.85)';
      const sx = (i * 19 + t * 14) % 96;
      const sy = (i * 13 + t * 28) % 72;
      tvCtx.fillRect(sx, sy, 2, 2);
    }
    tvCtx.fillStyle = 'rgba(255,255,255,0.12)';
    tvCtx.fillRect(0, Math.floor((t * 24) % 72), 96, 3);
    tvTex.needsUpdate = true;
  }
  drawTvStatic();
  tvGroup.userData.propId = 'tv';
  clickableProps.push(tvGroup);
  enableShadow(tvGroup, true, true);

  // (4) Cozy Cardboard Gift Box (propId: 'box')
  const boxGroup = new THREE.Group();
  boxGroup.position.set(-1.55, 0, 1.15);
  boxGroup.rotation.y = 0.26;
  roomGroup.add(boxGroup);
  const cbMat = new THREE.MeshStandardMaterial({ map: cardboardTex, roughness: 0.85, side: THREE.DoubleSide });
  const bW = 0.92, bH = 0.46, bD = 0.84, bt = 0.036;
  const bFloor = new THREE.Mesh(new THREE.BoxGeometry(bW, bt, bD), cbMat);
  bFloor.position.y = bt / 2; boxGroup.add(bFloor);
  for (const [w, h, d, x, y, z] of [
    [bW, bH, bt, 0, bH / 2, -bD / 2],
    [bW, bH * 0.62, bt, 0, bH * 0.31, bD / 2],
    [bt, bH, bD, -bW / 2, bH / 2, 0],
    [bt, bH, bD, bW / 2, bH / 2, 0],
  ]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), cbMat);
    wall.position.set(x, y, z); boxGroup.add(wall);
  }
  for (const sx of [-1, 1]) {
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.24, bt, bD), cbMat);
    flap.position.set(sx * (bW / 2 + 0.08), bH + 0.05, 0);
    flap.rotation.z = -sx * 0.45;
    boxGroup.add(flap);
  }
  boxGroup.userData.propId = 'box';
  clickableProps.push(boxGroup);
  enableShadow(boxGroup, true, true);

  // (5) Brushed Stainless Steel Food Bowl (propId: 'bowl')
  const bowlGroup = new THREE.Group();
  bowlGroup.position.set(1.58, 0.01, 0.85);
  roomGroup.add(bowlGroup);
  const bowlMat = new THREE.MeshStandardMaterial({ color: 0xd0d6de, roughness: 0.22, metalness: 0.90 });
  const bowlOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.25, 0.11, 20), bowlMat);
  bowlOuter.position.y = 0.055; bowlGroup.add(bowlOuter);
  const bowlInner = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.02, 18), new THREE.MeshStandardMaterial({ color: 0x3a281d, roughness: 0.6 }));
  bowlInner.position.y = 0.105; bowlGroup.add(bowlInner);
  const bowlStripe = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.014, 8, 22), matVelvetRed);
  bowlStripe.rotation.x = Math.PI / 2; bowlStripe.position.y = 0.055; bowlGroup.add(bowlStripe);
  bowlGroup.userData.propId = 'bowl';
  clickableProps.push(bowlGroup);
  enableShadow(bowlGroup, true, true);

  // (6) Festive Holiday Gift Bag (propId: 'bag')
  const bagGroup = new THREE.Group();
  bagGroup.position.set(1.92, 0.01, 1.55);
  bagGroup.rotation.y = -0.35;
  roomGroup.add(bagGroup);
  const bagBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.20), matVelvetRed);
  bagBody.position.y = 0.18; bagGroup.add(bagBody);
  const bagBand = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.07, 0.21), matBrass);
  bagBand.position.y = 0.18; bagGroup.add(bagBand);
  const tissue = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12, 0), matCreamKnit);
  tissue.scale.set(1.2, 0.65, 0.8); tissue.position.y = 0.38; bagGroup.add(tissue);
  for (const hz of [-0.07, 0.07]) {
    const hdl = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.011, 6, 14, Math.PI), matBrass);
    hdl.position.set(0, 0.36, hz); bagGroup.add(hdl);
  }
  bagGroup.userData.propId = 'bag';
  clickableProps.push(bagGroup);
  enableShadow(bagGroup, true, true);

  // --------------------------------------------------------------------------
  // 13b. LUSH LEFT & RIGHT SIDE WALL + CORNER CHRISTMAS VIGNETTES
  // --------------------------------------------------------------------------
  // Shared helper textures for holiday art prints
  const artReindeerTex = makeCanvasTex(256, 320, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#10203e'); g.addColorStop(0.65, '#274775'); g.addColorStop(1, '#d9b589');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // Stars & snow
    const rnd = seededRand(1212);
    for (let i = 0; i < 55; i++) {
      ctx.fillStyle = i % 5 === 0 ? '#fff2c4' : 'rgba(240,248,255,0.85)';
      ctx.beginPath(); ctx.arc(rnd() * w, rnd() * h * 0.72, i % 7 === 0 ? 2 : 1.1, 0, Math.PI * 2); ctx.fill();
    }
    // Snowy hills
    ctx.fillStyle = '#dce6f4';
    ctx.beginPath(); ctx.moveTo(0, 228); ctx.quadraticCurveTo(128, 195, 256, 232); ctx.lineTo(256, 320); ctx.lineTo(0, 320); ctx.fill();
    // Stylized golden-brown stag silhouette
    ctx.fillStyle = '#3b2012';
    ctx.fillRect(102, 185, 52, 26); // body
    ctx.fillRect(104, 208, 8, 36); ctx.fillRect(144, 208, 8, 36); // legs
    ctx.fillRect(142, 152, 14, 40); // neck
    ctx.beginPath(); ctx.ellipse(158, 150, 14, 9, -0.2, 0, Math.PI * 2); ctx.fill(); // head
    ctx.strokeStyle = '#3b2012'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(152, 142); ctx.lineTo(142, 118); ctx.moveTo(147, 130); ctx.lineTo(136, 124);
    ctx.moveTo(156, 142); ctx.lineTo(168, 118); ctx.moveTo(162, 130); ctx.lineTo(174, 124); ctx.stroke();
    // Red festive scarf on stag
    ctx.fillStyle = '#c42626'; ctx.fillRect(140, 166, 18, 7);
    // Side pines
    ctx.fillStyle = '#153a26';
    for (const [tx, ty, s] of [[40, 240, 1.1], [214, 244, 1.2]]) {
      ctx.beginPath(); ctx.moveTo(tx, ty - 70 * s); ctx.lineTo(tx - 24 * s, ty); ctx.lineTo(tx + 24 * s, ty); ctx.closePath(); ctx.fill();
    }
  }, { repeat: [1, 1] });

  const artHollyTex = makeCanvasTex(256, 320, (ctx, w, h) => {
    ctx.fillStyle = '#f3e7cf'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#b98b3c'; ctx.lineWidth = 8; ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.strokeStyle = '#7b1d1c'; ctx.lineWidth = 2; ctx.strokeRect(24, 24, w - 48, h - 48);
    // Painted Christmas tree illustration
    const cx = w / 2;
    for (let t = 0; t < 4; t++) {
      ctx.fillStyle = t % 2 ? '#1c5b34' : '#256e40';
      const tw = 74 - t * 14, by = 240 - t * 38;
      ctx.beginPath(); ctx.moveTo(cx, by - 54); ctx.lineTo(cx - tw, by); ctx.lineTo(cx + tw, by); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#5c331c'; ctx.fillRect(cx - 10, 240, 20, 26);
    ctx.fillStyle = '#e8b648';
    ctx.beginPath(); ctx.arc(cx, 72, 11, 0, Math.PI * 2); ctx.fill();
    for (const [ox, oy, c] of [[cx - 22, 140, '#c42626'], [cx + 20, 152, '#e8b648'], [cx - 32, 192, '#e8b648'], [cx + 12, 196, '#c42626'], [cx - 10, 224, '#c42626'], [cx + 34, 222, '#e8b648']]) {
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(ox, oy, 7, 0, Math.PI * 2); ctx.fill();
    }
  }, { repeat: [1, 1] });

  function buildArtFrame(w, h, tex) {
    const fg = new THREE.Group();
    fg.add(new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, h + 0.14, 0.055), matBrass));
    fg.add(new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, h + 0.05, 0.062), matCreamTrim));
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 }));
    p.position.z = 0.034; fg.add(p);
    return fg;
  }

  function buildWallSconce(parent, x, y, z, rotY) {
    const sc = new THREE.Group();
    sc.position.set(x, y, z);
    sc.rotation.y = rotY;
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 12), matBrass);
    plate.rotation.x = Math.PI / 2; sc.add(plate);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.18, 8), matBrass);
    arm.rotation.x = Math.PI / 2; arm.position.z = 0.09; sc.add(arm);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.035, 0.05, 10), matBrass);
    cup.position.set(0, 0.01, 0.17); sc.add(cup);
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(0.105, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xfff3d4, emissive: 0xffb858, emissiveIntensity: 1.5, roughness: 0.25 })
    );
    globe.position.set(0, 0.09, 0.17); sc.add(globe);
    addGlowSprite(sc, 0, 0.09, 0.19, 0.72, 0xffcc72, 0.58);
    parent.add(sc);
    return sc;
  }

  function buildPoinsettia(parent, x, z) {
    const pg = new THREE.Group();
    pg.position.set(x, 0, z);
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.20, 0.14, 0.28, 14),
      new THREE.MeshStandardMaterial({ color: 0x8f1e24, roughness: 0.35, metalness: 0.12 })
    );
    pot.position.y = 0.14; pg.add(pot);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.018, 8, 18), matBrass);
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.28; pg.add(rim);
    // Green base leaves + crimson poinsettia star petals
    const leafGeo = new THREE.ConeGeometry(0.10, 0.22, 5);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const gl = new THREE.Mesh(leafGeo, matPine1);
      gl.position.set(Math.cos(a) * 0.14, 0.33, Math.sin(a) * 0.14);
      gl.rotation.set(Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1);
      pg.add(gl);
    }
    const matPetal = new THREE.MeshStandardMaterial({ color: 0xd41c24, roughness: 0.55 });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.3;
      const pet = new THREE.Mesh(leafGeo, matPetal);
      pet.scale.set(0.85, 0.85, 0.55);
      pet.position.set(Math.cos(a) * 0.11, 0.42 + (i % 2) * 0.04, Math.sin(a) * 0.11);
      pet.rotation.set(Math.sin(a) * 0.95, 0, -Math.cos(a) * 0.95);
      pg.add(pet);
    }
    const center = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), matBrass);
    center.position.y = 0.46; pg.add(center);
    enableShadow(pg, true, true);
    parent.add(pg);
  }

  function buildGiftCluster(parent, specs) {
    for (const [gx, gz, gw, gh, gd, rot, boxCol, ribCol] of specs) {
      const gg = new THREE.Group();
      gg.position.set(gx, gh / 2, gz);
      gg.rotation.y = rot;
      const bMat = new THREE.MeshStandardMaterial({ color: boxCol, roughness: 0.38, metalness: 0.16 });
      const rMat = new THREE.MeshStandardMaterial({ color: ribCol, roughness: 0.24, metalness: 0.62 });
      const box = new THREE.Mesh(new THREE.BoxGeometry(gw, gh, gd), bMat);
      box.castShadow = true; box.receiveShadow = true; gg.add(box);
      gg.add(new THREE.Mesh(new THREE.BoxGeometry(gw * 0.15, gh + 0.015, gd + 0.015), rMat));
      gg.add(new THREE.Mesh(new THREE.BoxGeometry(gw + 0.015, gh + 0.015, gd * 0.15), rMat));
      const bow = new THREE.Mesh(new THREE.TorusKnotGeometry(0.042, 0.013, 20, 6), rMat);
      bow.position.y = gh / 2 + 0.028; bow.scale.set(1.2, 0.65, 1.2);
      gg.add(bow);
      parent.add(gg);
    }
  }

  // ---- A. BACK-LEFT CORNER: TALL BUILT-IN WALNUT HOLIDAY BOOKSHELF ----
  const shelfGroup = new THREE.Group();
  shelfGroup.position.set(-3.82, 0, -3.62);
  roomGroup.add(shelfGroup);
  const shW = 1.62, shH = 3.55, shD = 0.52;
  const shBack = new THREE.Mesh(new THREE.BoxGeometry(shW, shH, 0.04), matDarkBeam);
  shBack.position.set(0, shH / 2, -shD / 2 + 0.02); shelfGroup.add(shBack);
  for (const sx of [-shW / 2 + 0.04, shW / 2 - 0.04]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.08, shH, shD), matWalnut);
    side.position.set(sx, shH / 2, 0); shelfGroup.add(side);
  }
  const shCrown = new THREE.Mesh(new THREE.BoxGeometry(shW + 0.14, 0.14, shD + 0.10), matWalnut);
  shCrown.position.set(0, shH + 0.05, 0.03); shelfGroup.add(shCrown);
  const shBase = new THREE.Mesh(new THREE.BoxGeometry(shW + 0.08, 0.16, shD + 0.06), matWalnut);
  shBase.position.set(0, 0.08, 0.02); shelfGroup.add(shBase);
  const shelfYs = [0.68, 1.32, 1.96, 2.60, 3.22];
  for (const sy of shelfYs) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(shW - 0.08, 0.05, shD - 0.04), matWalnut);
    plank.position.set(0, sy, 0); shelfGroup.add(plank);
  }

  // Batch colorful cloth-bound books on all 5 shelves in ONE InstancedMesh
  const bookMatrices = [];
  const bookColors = [];
  const bkPalette = [0x8c2024, 0x1b5434, 0x1f3a66, 0xc9963b, 0x6b2f48, 0x8f4d24, 0x2d5e58, 0x4b2e5e];
  const bkRnd = seededRand(1515);
  const bkDum = new THREE.Object3D();
  const bkCol = new THREE.Color();
  const bookRowYs = [0.16, 0.71, 1.35, 1.99, 2.63];
  for (let row = 0; row < bookRowYs.length; row++) {
    let bx = -shW / 2 + 0.14;
    const maxX = row === 2 ? 0.12 : (shW / 2 - 0.16); // leave room on middle shelf for glowing lantern & snowman
    while (bx < maxX) {
      const bw = 0.055 + bkRnd() * 0.042;
      const bh = 0.28 + bkRnd() * 0.16;
      const bd = 0.26 + bkRnd() * 0.08;
      const tilt = bkRnd() > 0.85 ? (bkRnd() - 0.5) * 0.22 : 0;
      bkDum.position.set(bx + bw / 2, bookRowYs[row] + bh / 2, 0.04);
      bkDum.rotation.set(0, 0, tilt);
      bkDum.scale.set(bw, bh, bd);
      bkDum.updateMatrix();
      bookMatrices.push(bkDum.matrix.clone());
      bookColors.push(bkPalette[(bkRnd() * bkPalette.length) | 0]);
      bx += bw + 0.012 + (bkRnd() > 0.8 ? 0.03 : 0);
    }
  }
  const booksInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.62 }), bookMatrices.length);
  for (let i = 0; i < bookMatrices.length; i++) {
    booksInst.setMatrixAt(i, bookMatrices[i]);
    booksInst.setColorAt(i, bkCol.setHex(bookColors[i]));
  }
  shelfGroup.add(booksInst);

  // Glowing mini brass holiday lantern & cute snowman figurine on middle shelf
  const lantern = new THREE.Group();
  lantern.position.set(0.46, 1.35, 0.06);
  lantern.add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.16), matBrass));
  const lGlass = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.20, 0.12),
    new THREE.MeshStandardMaterial({ color: 0xffe8b2, emissive: 0xffa638, emissiveIntensity: 1.8, roughness: 0.2 })
  );
  lGlass.position.y = 0.12; lantern.add(lGlass);
  const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.08, 4), matBrass);
  lCap.rotation.y = Math.PI / 4; lCap.position.y = 0.26; lantern.add(lCap);
  addGlowSprite(lantern, 0, 0.14, 0.08, 0.52, 0xffbe55, 0.62);
  shelfGroup.add(lantern);

  // Cute Snowman + Mini Nutcracker on shelf 4
  const snowman = new THREE.Group();
  snowman.position.set(0.24, 1.35, 0.06);
  const sm1 = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), matCreamKnit); sm1.position.y = 0.08; snowman.add(sm1);
  const sm2 = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), matCreamKnit); sm2.position.y = 0.20; snowman.add(sm2);
  const smScarf = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.015, 6, 12), matVelvetRed);
  smScarf.rotation.x = Math.PI / 2; smScarf.position.y = 0.15; snowman.add(smScarf);
  const smHat = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.07, 10), matIron);
  smHat.position.y = 0.28; snowman.add(smHat);
  shelfGroup.add(snowman);
  enableShadow(shelfGroup, true, true);

  // ---- B. LEFT SIDE WALL (x = -4.8): ART GALLERY + SCONCE + FIREWOOD BASKET + POINSETTIA + GIFTS ----
  const leftArt1 = buildArtFrame(0.86, 1.06, artReindeerTex);
  leftArt1.rotation.y = Math.PI / 2;
  leftArt1.position.set(-4.74, 2.55, -2.05);
  roomGroup.add(leftArt1);

  const leftArt2 = buildArtFrame(0.86, 1.06, artHollyTex);
  leftArt2.rotation.y = Math.PI / 2;
  leftArt2.position.set(-4.74, 2.55, -0.35);
  roomGroup.add(leftArt2);

  buildWallSconce(roomGroup, -4.74, 2.65, -1.20, Math.PI / 2);
  buildWallSconce(roomGroup, -4.74, 2.65, 0.65, Math.PI / 2);
  const leftWallLight = new THREE.PointLight(0xffb862, 1.85, 6.2, 1.7);
  leftWallLight.position.set(-4.15, 2.55, -1.15);
  scene.add(leftWallLight);

  // Woven wicker firewood & tartan throw blanket basket against left wall
  const basket = new THREE.Group();
  basket.position.set(-4.26, 0, -2.15);
  const matWicker = new THREE.MeshStandardMaterial({ color: 0x8a5b32, bumpMap: fabricBump, bumpScale: 0.03, roughness: 0.88 });
  const bskBody = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.42, 16), matWicker);
  bskBody.position.y = 0.21; basket.add(bskBody);
  const bskRim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 8, 20), matWicker);
  bskRim.rotation.x = Math.PI / 2; bskRim.position.y = 0.42; basket.add(bskRim);
  // Birch logs + rolled tartan blanket sticking out
  const matBirch = new THREE.MeshStandardMaterial({ color: 0xded5c5, roughness: 0.82 });
  for (let i = 0; i < 4; i++) {
    const bl = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.50, 8), matBirch);
    bl.position.set(-0.10 + (i % 2) * 0.14, 0.34, -0.06 + Math.floor(i / 2) * 0.12);
    bl.rotation.set(0.22 * (i - 1.5), 0, 0.18 * (i % 2 ? 1 : -1));
    basket.add(bl);
  }
  const rolledBlanket = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.46, 12), matPlaid);
  rolledBlanket.position.set(0.14, 0.42, 0.10);
  rolledBlanket.rotation.set(0.3, 0.2, -0.35);
  basket.add(rolledBlanket);
  enableShadow(basket, true, true);
  roomGroup.add(basket);

  // Potted poinsettia + festive gift stack on left wall
  buildPoinsettia(roomGroup, -4.28, -0.95);
  buildGiftCluster(roomGroup, [
    [-4.26, -0.15, 0.42, 0.34, 0.38, 0.18, 0xb02226, 0xf2d178],
    [-4.18, 0.34, 0.34, 0.26, 0.34, -0.25, 0x1e5c38, 0xf2e8d2],
    [-4.28, 0.15, 0.24, 0.22, 0.24, 0.40, 0xd8a842, 0x8f1d22],
  ]);

  // ---- C. BACK-RIGHT CORNER: WREATH + HOLIDAY ART + GIFT & LANTERN STAND ----
  const brArt = buildArtFrame(0.88, 1.08, artReindeerTex);
  brArt.position.set(3.86, 2.25, -3.93);
  roomGroup.add(brArt);
  // Evergreen wreath above back-right art
  const brWreath = new THREE.Group();
  brWreath.position.set(3.86, 3.42, -3.90);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const lf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.08, 0), i % 2 ? matPine1 : matPine2);
    lf.position.set(Math.cos(a) * 0.26, Math.sin(a) * 0.26, 0);
    brWreath.add(lf);
  }
  const brBow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.07), matVelvetRed);
  brBow.position.set(0, -0.25, 0.06); brWreath.add(brBow);
  roomGroup.add(brWreath);
  buildGiftCluster(roomGroup, [
    [3.85, -3.45, 0.48, 0.38, 0.44, 0.12, 0x1d5b38, 0xf2c85c],
    [4.22, -3.22, 0.36, 0.52, 0.36, -0.22, 0xa82024, 0xf5ecd8],
    [3.48, -3.30, 0.32, 0.26, 0.32, 0.35, 0x203b66, 0xe8c468],
  ]);

  // ---- D. RIGHT SIDE WALL (x = +4.8): WALNUT HOT-COCOA & COOKIE SIDEBOARD + GINGERBREAD HOUSE + MIRROR + SCONCES ----
  const sb = new THREE.Group();
  sb.position.set(4.36, 0, -0.65);
  sb.rotation.y = -Math.PI / 2; // front faces -X into the room
  roomGroup.add(sb);
  const sbLen = 2.24, sbH = 0.84, sbD = 0.58;
  // Turned walnut legs
  for (const [lx, lz] of [[-1.02, 0.22], [1.02, 0.22], [-1.02, -0.22], [1.02, -0.22]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.024, 0.22, 10), matWalnut);
    leg.position.set(lx, 0.11, lz); sb.add(leg);
  }
  const sbBody = new THREE.Mesh(new THREE.BoxGeometry(sbLen, 0.58, sbD), matWalnut);
  sbBody.position.y = 0.51; sb.add(sbBody);
  const sbTop = new THREE.Mesh(new THREE.BoxGeometry(sbLen + 0.08, 0.06, sbD + 0.06), matWalnut);
  sbTop.position.y = sbH - 0.01; sb.add(sbTop);
  // 4 drawers with brass pulls
  for (let i = 0; i < 4; i++) {
    const dx = -0.78 + i * 0.52;
    const drw = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.03), matDarkBeam);
    drw.position.set(dx, 0.52, sbD / 2 + 0.01); sb.add(drw);
    const pull = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), matBrass);
    pull.position.set(dx, 0.56, sbD / 2 + 0.04); sb.add(pull);
  }
  // Crimson-and-gold festive table runner draped over the sideboard
  const runner = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.014, 0.36), matVelvetRed);
  runner.position.set(0, sbH + 0.026, 0.02); sb.add(runner);
  const runnerGold = new THREE.Mesh(new THREE.BoxGeometry(1.77, 0.012, 0.04), matBrass);
  runnerGold.position.set(0, sbH + 0.028, 0.19); sb.add(runnerGold);

  // (1) Cute Glowing Gingerbread House on the sideboard
  const gb = new THREE.Group();
  gb.position.set(-0.52, sbH + 0.03, 0.0);
  const matGinger = new THREE.MeshStandardMaterial({ color: 0x9c5a28, roughness: 0.85 });
  const matIcing = new THREE.MeshStandardMaterial({ color: 0xf7f2e8, roughness: 0.55 });
  const gbBase = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.26, 0.32), matGinger);
  gbBase.position.y = 0.13; gb.add(gbBase);
  const gbRoof = new THREE.Mesh(new THREE.ConeGeometry(0.30, 0.22, 4), matIcing);
  gbRoof.rotation.y = Math.PI / 4; gbRoof.scale.set(1.12, 1.0, 0.95); gbRoof.position.y = 0.36; gb.add(gbRoof);
  const gbWinMat = new THREE.MeshStandardMaterial({ color: 0xffe49e, emissive: 0xffa832, emissiveIntensity: 1.9 });
  for (const wx of [-0.09, 0.09]) {
    const gw = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.08, 0.02), gbWinMat);
    gw.position.set(wx, 0.14, 0.16); gb.add(gw);
  }
  const gbDoor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.025), matVelvetRed);
  gbDoor.position.set(0, 0.07, 0.162); gb.add(gbDoor);
  addGlowSprite(gb, 0, 0.16, 0.22, 0.55, 0xffbe58, 0.52);
  sb.add(gb);

  // (2) Brass Platter with Cookies & Red-White Candy Canes
  const platter = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.16, 0.025, 16), matBrass);
  platter.position.set(0.06, sbH + 0.04, 0.06); sb.add(platter);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const ck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.018, 10), matGinger);
    ck.position.set(0.06 + Math.cos(a) * 0.09, sbH + 0.06, 0.06 + Math.sin(a) * 0.09);
    sb.add(ck);
  }
  // Glass Snow Globe with tiny pine tree inside
  const sgBase = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.10, 0.06, 14), matWalnut);
  sgBase.position.set(0.46, sbH + 0.06, -0.02); sb.add(sgBase);
  const sgTree = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.12, 7), matPine2);
  sgTree.position.set(0.46, sbH + 0.15, -0.02); sb.add(sgTree);
  const sgGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 14, 12),
    new THREE.MeshStandardMaterial({ color: 0xe8f4ff, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.38 })
  );
  sgGlass.position.set(0.46, sbH + 0.17, -0.02); sb.add(sgGlass);

  // (3) 3 Staggered Flickering Pillar Candles on right end of sideboard
  for (const [cx, cz, ch] of [[0.76, -0.04, 0.24], [0.88, 0.06, 0.17], [0.68, 0.08, 0.13]]) {
    const pc = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, ch, 10), matCreamKnit);
    pc.position.set(cx, sbH + 0.03 + ch / 2, cz); sb.add(pc);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.06, 6), new THREE.MeshBasicMaterial({ color: 0xffe484 }));
    fl.position.set(cx, sbH + 0.05 + ch, cz); sb.add(fl);
    const sp = addGlowSprite(sb, cx, sbH + 0.06 + ch, cz, 0.34, 0xffc862, 0.65);
    anim.candleFlames.push({ mesh: fl, sprite: sp, phase: cx * 7.1 + ch * 5 });
  }
  enableShadow(sb, true, true);

  // Ornate Arched Gold-Framed Vintage Mirror above the sideboard + 2 flanking brass wall sconces
  const mirror = new THREE.Group();
  mirror.position.set(4.74, 2.38, -0.65);
  mirror.rotation.y = -Math.PI / 2;
  const mFrameRect = new THREE.Mesh(new THREE.BoxGeometry(1.14, 1.06, 0.06), matBrass);
  mFrameRect.position.y = -0.14; mirror.add(mFrameRect);
  const mFrameArch = new THREE.Mesh(new THREE.CylinderGeometry(0.57, 0.57, 0.06, 20), matBrass);
  mFrameArch.rotation.x = Math.PI / 2; mFrameArch.position.y = 0.39; mirror.add(mFrameArch);
  const matMirror = new THREE.MeshStandardMaterial({ color: 0xc2b29c, roughness: 0.08, metalness: 0.94 });
  const mGlassRect = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.96), matMirror);
  mGlassRect.position.set(0, -0.14, 0.034); mirror.add(mGlassRect);
  const mGlassArch = new THREE.Mesh(new THREE.CircleGeometry(0.49, 20), matMirror);
  mGlassArch.position.set(0, 0.36, 0.034); mirror.add(mGlassArch);
  roomGroup.add(mirror);

  buildWallSconce(roomGroup, 4.74, 2.52, -1.78, -Math.PI / 2);
  buildWallSconce(roomGroup, 4.74, 2.52, 0.48, -Math.PI / 2);
  const rightWallLight = new THREE.PointLight(0xffb862, 1.85, 6.2, 1.7);
  rightWallLight.position.set(4.15, 2.45, -0.65);
  scene.add(rightWallLight);

  // Potted poinsettia + luxury wrapped gifts beside the right sideboard
  buildPoinsettia(roomGroup, 4.30, 0.98);
  buildGiftCluster(roomGroup, [
    [4.24, -2.18, 0.44, 0.34, 0.40, 0.20, 0xb82428, 0xf2d178],
    [4.32, -2.62, 0.34, 0.26, 0.34, -0.28, 0x1e5c38, 0xf2e8d2],
  ]);

  // ---- E. CONTINUOUS EVERGREEN GARLAND + TWINKLING FAIRY LIGHTS ALONG BOTH SIDE WALLS ----
  const sideTuftPts = [];
  const sideLightPts = [];
  // Left wall upper garland (x = -4.70, z from -3.8 to +2.0)
  for (let i = 0; i < 24; i++) {
    const u = i / 23;
    const gz = -3.8 + u * 5.8;
    const gy = 4.46 - Math.abs(Math.sin(u * Math.PI * 3)) * 0.26;
    sideTuftPts.push([-4.68, gy, gz]);
    if (i % 2 === 0) sideLightPts.push([-4.62, gy - 0.04, gz]);
  }
  // Right wall upper garland (x = +4.70, z from -3.8 to +2.0)
  for (let i = 0; i < 24; i++) {
    const u = i / 23;
    const gz = -3.8 + u * 5.8;
    const gy = 4.46 - Math.abs(Math.sin(u * Math.PI * 3)) * 0.26;
    sideTuftPts.push([4.68, gy, gz]);
    if (i % 2 === 0) sideLightPts.push([4.62, gy - 0.04, gz]);
  }
  // Bookshelf top garland along back-left corner
  for (let i = 0; i < 10; i++) {
    const u = i / 9;
    const gx = -4.55 + u * 1.48;
    sideTuftPts.push([gx, 3.66, -3.32]);
    if (i % 2 === 0) sideLightPts.push([gx, 3.68, -3.26]);
  }
  const sideTuftInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.11, 0), matPine1, sideTuftPts.length);
  const stDum = new THREE.Object3D();
  for (let i = 0; i < sideTuftPts.length; i++) {
    const [tx, ty, tz] = sideTuftPts[i];
    stDum.position.set(tx, ty, tz);
    stDum.scale.set(0.95, 0.78, 1.35);
    stDum.rotation.set(i * 0.3, i * 0.5, 0);
    stDum.updateMatrix();
    sideTuftInst.setMatrixAt(i, stDum.matrix);
  }
  roomGroup.add(sideTuftInst);

  const SL_N = sideLightPts.length;
  const slPos = new Float32Array(SL_N * 3);
  const slCol = new Float32Array(SL_N * 3);
  const slBase = [];
  const slPalette = [0xffe096, 0xff6b52, 0xfff3cc, 0x62d982];
  for (let i = 0; i < SL_N; i++) {
    slPos[i * 3] = sideLightPts[i][0];
    slPos[i * 3 + 1] = sideLightPts[i][1];
    slPos[i * 3 + 2] = sideLightPts[i][2];
    const c = new THREE.Color(slPalette[i % slPalette.length]);
    slBase.push(c);
    slCol[i * 3] = c.r; slCol[i * 3 + 1] = c.g; slCol[i * 3 + 2] = c.b;
  }
  const slGeo = new THREE.BufferGeometry();
  slGeo.setAttribute('position', new THREE.BufferAttribute(slPos, 3));
  slGeo.setAttribute('color', new THREE.BufferAttribute(slCol, 3));
  roomGroup.add(new THREE.Points(slGeo, new THREE.PointsMaterial({
    map: glowSpriteTex, size: 0.28, vertexColors: true, transparent: true, opacity: 0.88,
    blending: THREE.AdditiveBlending, depthWrite: false,
  })));
  anim.sideLights = { geo: slGeo, baseCols: slBase };

  // --------------------------------------------------------------------------
  // 14. GOLDEN FLOATING DUST MOTES / BOKEH PARTICLES IN THE AIR
  // --------------------------------------------------------------------------
  const MOTE_N = 55;
  const motePos = new Float32Array(MOTE_N * 3);
  for (let i = 0; i < MOTE_N; i++) {
    const mx = (Math.random() - 0.5) * 6.0;
    const my = 0.5 + Math.random() * 3.8;
    const mz = -3.4 + Math.random() * 5.6;
    motePos[i * 3] = mx; motePos[i * 3 + 1] = my; motePos[i * 3 + 2] = mz;
    anim.moteData.push({ bx: mx, by: my, bz: mz, ph: Math.random() * 6.28, spd: 0.35 + Math.random() * 0.5 });
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  anim.motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({
    map: glowSpriteTex, color: 0xffe4a8, size: 0.085,
    transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  scene.add(anim.motes);

  // --------------------------------------------------------------------------
  // 15. PER-FRAME ANIMATION UPDATE
  // --------------------------------------------------------------------------
  function updateRoom(t, dt, state) {
    // Fireplace flames, embers, flickering warm orange PointLight
    const fk = anim.fireOn ? 1.0 : 0.05;
    emberBed.visible = anim.fireOn;
    fireHalo.visible = anim.fireOn;
    for (const f of anim.flames) {
      f.mesh.visible = anim.fireOn;
      f.mesh.scale.y = 0.78 + Math.sin(t * 10.5 + f.phase) * 0.28 + Math.sin(t * 17.2 + f.phase) * 0.10;
      f.mesh.scale.x = 0.88 + Math.cos(t * 8.1 + f.phase) * 0.14;
      f.mesh.position.y = f.baseY + Math.sin(t * 9.0 + f.phase) * 0.03;
    }
    fireHalo.material.opacity = 0.44 + Math.sin(t * 11.4) * 0.10;
    for (const em of anim.embers) {
      em.mesh.visible = anim.fireOn;
      em.mesh.position.y += em.spd * dt;
      em.mesh.position.x += Math.sin(t * 3.5 + em.ph) * dt * 0.14;
      if (em.mesh.position.y > 1.58) {
        em.mesh.position.y = 0.34;
        em.mesh.position.x = (Math.random() - 0.5) * 0.58;
      }
    }
    fireLight.intensity = fk * (4.8 + Math.sin(t * 10.7) * 0.72 + Math.sin(t * 17.9) * 0.34);

    // Candle flames gentle flicker
    for (const cf of anim.candleFlames) {
      cf.mesh.scale.y = 0.9 + Math.sin(t * 12 + cf.phase) * 0.16;
      cf.sprite.material.opacity = 0.55 + Math.sin(t * 9 + cf.phase) * 0.12;
    }

    // Tree fairy lights & garland twinkle (batched vertex-color modulation)
    if (anim.treePoints) {
      const colAttr = anim.treePoints.geo.attributes.color;
      const base = anim.treePoints.baseCols;
      for (let i = 0; i < base.length; i++) {
        const k = anim.twinkle ? (0.42 + 0.58 * (0.5 + 0.5 * Math.sin(t * 3.4 + i * 0.65))) : 0.88;
        colAttr.setXYZ(i, base[i].r * k, base[i].g * k, base[i].b * k);
      }
      colAttr.needsUpdate = true;
    }
    if (anim.sideLights) {
      const colAttr = anim.sideLights.geo.attributes.color;
      const base = anim.sideLights.baseCols;
      for (let i = 0; i < base.length; i++) {
        const k = 0.50 + 0.50 * (0.5 + 0.5 * Math.sin(t * 2.8 + i * 0.6));
        colAttr.setXYZ(i, base[i].r * k, base[i].g * k, base[i].b * k);
      }
      colAttr.needsUpdate = true;
    }
    if (anim.garlandPoints) {
      const colAttr = anim.garlandPoints.geo.attributes.color;
      const base = anim.garlandPoints.baseCols;
      for (let i = 0; i < base.length; i++) {
        const k = 0.52 + 0.48 * (0.5 + 0.5 * Math.sin(t * 2.6 + i * 0.55));
        colAttr.setXYZ(i, base[i].r * k, base[i].g * k, base[i].b * k);
      }
      colAttr.needsUpdate = true;
    }
    treeGlow.intensity = anim.twinkle ? (1.55 + Math.sin(t * 2.6) * 0.35) : 1.05;

    // Lamp glow synced to state.lampOn
    lampGlow.visible = state.lampOn;
    lampBulbMat.emissiveIntensity = state.lampOn ? 1.4 : 0.05;

    // Falling snow outside window
    if (anim.snow) {
      const arr = anim.snow.geometry.attributes.position.array;
      for (let i = 0; i < SNOW_N; i++) {
        arr[i * 3 + 1] -= anim.snowVel[i] * dt;
        arr[i * 3] += Math.sin(t * 1.4 + i) * dt * 0.045;
        if (arr[i * 3 + 1] < -0.96) arr[i * 3 + 1] = 0.96;
        if (arr[i * 3] < -0.73) arr[i * 3] = 0.73;
        if (arr[i * 3] > 0.73) arr[i * 3] = -0.73;
      }
      anim.snow.geometry.attributes.position.needsUpdate = true;
    }

    // Floating warm golden dust motes
    if (anim.motes) {
      const arr = anim.motes.geometry.attributes.position.array;
      for (let i = 0; i < MOTE_N; i++) {
        const m = anim.moteData[i];
        arr[i * 3] = m.bx + Math.sin(t * m.spd + m.ph) * 0.25;
        arr[i * 3 + 1] = m.by + Math.cos(t * m.spd * 0.7 + m.ph) * 0.16;
      }
      anim.motes.geometry.attributes.position.needsUpdate = true;
    }

    // Hot cocoa rising steam wisps
    for (const st of anim.steam) {
      const u = ((t * 0.45 + st.phase) % 1.0);
      st.sprite.position.y = 0.92 + u * 0.28;
      st.sprite.position.x = 0.22 + Math.sin(t * 2 + st.phase) * 0.025;
      st.sprite.material.opacity = Math.sin(u * Math.PI) * 0.18;
    }
  }

  return {
    roomGroup, floorMesh, rugMesh, backWall, leftWall, rightWall,
    deskGroup, lampGroup, lampBulbMat, treeGroup, tvGroup, tvScreenMat, tvTex, tvCtx, drawTvStatic,
    boxGroup, bowlGroup, bagGroup, clickableProps,
    hemiLight, keyLight, moonLight, fireLight, lampLight, treeGlow, tvLight, laserLight,
    updateRoom,
    toggleFireplace: () => { anim.fireOn = !anim.fireOn; return anim.fireOn; },
    toggleXmasTree: () => { anim.twinkle = !anim.twinkle; return anim.twinkle; },
  };
};
