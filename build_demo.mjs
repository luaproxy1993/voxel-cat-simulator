import fs from 'fs';

const threeCode = fs.readFileSync('/workspace/stickball-demo/vendor/three.min.js', 'utf8');
const dialogueJson = fs.readFileSync('/workspace/cat-sim-demo/dialogue-packed.json', 'utf8');
const xmasRoomJs = fs.readFileSync('/workspace/cat-sim-demo/xmas_room.js', 'utf8');
const xmasBgmJs = fs.readFileSync('/workspace/cat-sim-demo/xmas_bgm.js', 'utf8');
const gameJs = fs.readFileSync('/workspace/cat-sim-demo/game.js', 'utf8');

function b64Img(p, mime = 'image/jpeg') {
  return 'data:' + mime + ';base64,' + fs.readFileSync(p).toString('base64');
}

const texturesB64 = {
  squint:  b64Img('/workspace/cat-sim-demo/textures_v2/face_squint_256.jpg'),
  yell:    b64Img('/workspace/cat-sim-demo/textures_v2/face_yell_256.jpg'),
  bliss:   b64Img('/workspace/cat-sim-demo/textures_v2/face_bliss_256.jpg'),
  deadpan: b64Img('/workspace/cat-sim-demo/textures_v2/face_deadpan_256.jpg'),
  smirk:   b64Img('/workspace/cat-sim-demo/textures_v2/face_smirk_256.jpg'),
  shocked: b64Img('/workspace/cat-sim-demo/textures_v2/face_shocked_256.jpg'),
  crying:  b64Img('/workspace/cat-sim-demo/textures_v2/face_crying_256.jpg'),
  derp:    b64Img('/workspace/cat-sim-demo/textures_v2/face_derp_256.jpg'),
  sleepy:  b64Img('/workspace/cat-sim-demo/textures_v2/face_sleepy_256.jpg'),
  catnip_high: b64Img('/workspace/cat-sim-demo/textures_v2/face_catnip_high_256.jpg'),
  love:    b64Img('/workspace/cat-sim-demo/textures_v2/face_love_256.jpg'),
  sweat:   b64Img('/workspace/cat-sim-demo/textures_v2/face_sweat_256.jpg'),
  fur:     b64Img('/workspace/cat-sim-demo/textures_v2/fur_sand_128.jpg'),
};

const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
<link rel="icon" href="data:," />
<title>圣诞壁炉逗猫模拟器 · Cozy Holiday Edition</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; user-select: none; }
  html, body {
    width: 100%; height: 100%;
    background: radial-gradient(circle at 50% 35%, #23140e 0%, #0b0705 100%);
    display: flex; align-items: center; justify-content: center;
    overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif;
    color: #f6ead4;
  }
  .viewport {
    position: relative;
    width: min(100vw, calc(100vh * 9 / 16));
    height: min(100vh, calc(100vw * 16 / 9));
    background: #160e0a;
    overflow: hidden;
    border: 1px solid rgba(232, 186, 108, 0.25);
    box-shadow: 0 18px 60px rgba(0,0,0,0.88), 0 0 36px rgba(255, 160, 70, 0.08);
  }
  #glCanvas {
    width: 100%; height: 100%; display: block;
    touch-action: none;
    cursor: crosshair;
  }

  /* Top Glassmorphic Warm-Mahogany & Brushed-Gold HUD */
  .hud-top {
    position: absolute; top: 12px; left: 12px; right: 12px;
    display: flex; justify-content: space-between; align-items: flex-start;
    gap: 8px; z-index: 5; pointer-events: none;
  }
  .stat-panel {
    background: rgba(26, 16, 11, 0.68);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    border: 1px solid rgba(232, 188, 112, 0.34);
    border-radius: 12px;
    box-shadow: inset 0 1px 0 rgba(255, 232, 186, 0.16), 0 6px 20px rgba(0,0,0,0.45);
    padding: 7px 11px;
    display: flex; flex-direction: column; gap: 6px;
  }
  .stat-row { display: flex; align-items: center; gap: 8px; }
  .stat-lbl {
    font-size: 12px; font-weight: 700; letter-spacing: 0.8px;
    color: #f6e3be; min-width: 30px;
    text-shadow: 0 1px 2px rgba(0,0,0,0.8);
  }
  .segs { display: flex; gap: 3px; }
  .seg {
    width: 11px; height: 10px;
    border-radius: 3px;
    background: rgba(255, 235, 200, 0.10);
    border: 1px solid rgba(255, 220, 160, 0.14);
    transition: background 0.25s ease, box-shadow 0.25s ease;
  }
  .seg.amber.on {
    background: linear-gradient(180deg, #ffcf66 0%, #e08d22 100%);
    border-color: rgba(255, 228, 145, 0.65);
    box-shadow: 0 0 8px rgba(242, 168, 52, 0.55);
  }
  .seg.green.on {
    background: linear-gradient(180deg, #86dc68 0%, #489c3b 100%);
    border-color: rgba(168, 240, 138, 0.55);
    box-shadow: 0 0 8px rgba(100, 198, 76, 0.45);
  }

  .hud-right { display: flex; align-items: center; gap: 7px; pointer-events: auto; }
  .expr-badge {
    background: rgba(26, 16, 11, 0.68);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    border: 1px solid rgba(232, 188, 112, 0.36);
    border-radius: 10px;
    box-shadow: 0 4px 14px rgba(0,0,0,0.42);
    padding: 6px 10px;
    font-size: 12px; font-weight: 700; color: #ffd47a;
    letter-spacing: 0.6px;
    text-shadow: 0 1px 2px rgba(0,0,0,0.8);
    cursor: pointer;
    user-select: none;
    transition: box-shadow 0.18s ease, border-color 0.18s ease, transform 0.12s ease;
  }
  .expr-badge:hover {
    border-color: rgba(255, 214, 130, 0.85);
    box-shadow: 0 0 14px rgba(255, 196, 96, 0.55), 0 4px 14px rgba(0,0,0,0.42);
  }
  .expr-badge:active { transform: scale(0.96); }
  .mute-btn {
    background: rgba(26, 16, 11, 0.68);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    border: 1px solid rgba(232, 188, 112, 0.36);
    border-radius: 10px;
    box-shadow: 0 4px 14px rgba(0,0,0,0.42);
    color: #f6e3be; font-size: 14px;
    width: 32px; height: 30px; cursor: pointer;
    display: flex; align-items: center; justify-content: center;
    transition: transform 0.12s ease, border-color 0.2s ease;
  }
  .mute-btn:hover { border-color: rgba(255, 212, 122, 0.7); }
  .mute-btn:active { transform: scale(0.94); }
  #bgmBtn.off { opacity: 0.55; }
  .bgm-toast {
    position: absolute; right: 12px; top: 56px; z-index: 7; pointer-events: none;
    opacity: 0; transform: translateY(-4px);
    background: rgba(26, 16, 11, 0.74);
    border: 1px solid rgba(232, 188, 112, 0.4);
    border-radius: 999px; padding: 4px 10px;
    font-size: 11.5px; font-weight: 700; color: #ffe5a3;
    transition: opacity 0.25s ease, transform 0.25s ease;
  }
  .bgm-toast.show { opacity: 1; transform: translateY(0); }
  .trick-btn {
    background: rgba(26, 16, 11, 0.68);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    border: 1px solid rgba(232, 188, 112, 0.42);
    border-radius: 10px;
    color: #ffe5a3;
    font-size: 12px; font-weight: 700;
    padding: 6px 9px; cursor: pointer;
    box-shadow: 0 4px 14px rgba(0,0,0,0.42);
    white-space: nowrap;
  }
  .trick-btn:active { transform: scale(0.95); }
  .pan-tip {
    position: absolute; left: 50%; top: 58px; transform: translateX(-50%);
    z-index: 6; pointer-events: none;
    background: rgba(26, 16, 11, 0.62);
    border: 1px solid rgba(232, 188, 112, 0.32);
    border-radius: 999px;
    padding: 5px 12px;
    font-size: 12px; font-weight: 700; color: #f6e3be;
    letter-spacing: 0.4px;
    transition: opacity 0.6s ease;
  }
  .pan-tip.gone { opacity: 0; }
  .recenter-btn {
    position: absolute; left: 50%; top: 58px; transform: translateX(-50%);
    z-index: 6;
    opacity: 0; pointer-events: none;
    background: rgba(26, 16, 11, 0.72);
    backdrop-filter: blur(10px);
    border: 1px solid rgba(232, 188, 112, 0.42);
    border-radius: 999px;
    color: #ffe5a3; font-size: 12px; font-weight: 700;
    padding: 5px 14px; cursor: pointer;
    transition: opacity 0.2s ease;
  }
  .recenter-btn.show { opacity: 1; pointer-events: auto; }

  /* Bottom UI Stack */
  .bottom-ui {
    position: absolute; left: 0; right: 0; bottom: 0;
    padding: 18px 11px 12px;
    display: flex; flex-direction: column; gap: 8px;
    z-index: 5;
    background: linear-gradient(to top, rgba(16, 10, 7, 0.90) 42%, rgba(16, 10, 7, 0.45) 78%, rgba(16, 10, 7, 0.0) 100%);
  }
  .subtitle-box {
    background: rgba(24, 14, 10, 0.76);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border: 1px solid rgba(232, 188, 112, 0.34);
    border-radius: 12px;
    box-shadow: inset 0 1px 0 rgba(255, 232, 186, 0.12), 0 6px 20px rgba(0,0,0,0.5);
    padding: 9px 14px;
    min-height: 44px;
    display: flex; align-items: center; justify-content: center;
    text-align: center;
  }
  #subText {
    font-size: 14px; line-height: 1.42; font-weight: 600;
    color: #fdf2dc;
    text-shadow: 0 1px 3px rgba(0,0,0,0.85);
    letter-spacing: 0.25px;
  }
  .tabs { display: flex; gap: 7px; }
  .tab-btn {
    flex: 1;
    background: rgba(28, 18, 12, 0.76);
    backdrop-filter: blur(8px);
    border: 1px solid rgba(220, 178, 108, 0.24);
    border-radius: 9px;
    color: #cbb592;
    font-size: 12.5px; font-weight: 700;
    padding: 6px 0; cursor: pointer;
    letter-spacing: 1px;
    transition: all 0.18s ease;
  }
  .tab-btn.active {
    background: linear-gradient(180deg, rgba(132, 42, 34, 0.88) 0%, rgba(86, 26, 22, 0.92) 100%);
    border-color: rgba(246, 198, 104, 0.82);
    color: #ffe5a3;
    box-shadow: 0 0 12px rgba(232, 152, 56, 0.28), inset 0 1px 0 rgba(255, 235, 190, 0.22);
  }
  .hotbar {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(52px, 1fr));
    gap: 6px;
  }
  .slot-btn {
    background: rgba(26, 16, 11, 0.78);
    backdrop-filter: blur(8px);
    border: 1px solid rgba(220, 178, 108, 0.25);
    border-radius: 10px;
    box-shadow: inset 0 1px 0 rgba(255, 235, 196, 0.08), 0 3px 10px rgba(0,0,0,0.35);
    color: #f0dfbe;
    padding: 7px 3px 6px;
    display: flex; flex-direction: column; align-items: center; gap: 3px;
    cursor: pointer;
    transition: transform 0.12s ease, border-color 0.18s ease, background 0.18s ease;
  }
  .slot-btn.active {
    border-color: rgba(248, 198, 102, 0.90);
    background: linear-gradient(180deg, rgba(112, 62, 24, 0.88) 0%, rgba(68, 36, 16, 0.92) 100%);
    box-shadow: inset 0 1px 8px rgba(255, 200, 96, 0.28), 0 0 12px rgba(238, 166, 56, 0.25);
  }
  .slot-btn:active { transform: scale(0.95); }
  .slot-btn .ico { font-size: 18px; line-height: 1; filter: drop-shadow(0 1px 2px rgba(0,0,0,0.5)); }
  .count-badge {
    position: absolute; top: -7px; right: -4px;
    background: linear-gradient(180deg, #ffd56b 0%, #df9424 100%);
    color: #211208;
    border: 1px solid rgba(255, 245, 210, 0.7);
    border-radius: 7px;
    font-size: 10px; font-weight: 800; line-height: 1;
    padding: 2px 5px; letter-spacing: 0;
    box-shadow: 0 2px 5px rgba(0,0,0,0.55);
    pointer-events: none;
  }
  .slot-btn .lbl { font-size: 11px; font-weight: 600; white-space: nowrap; letter-spacing: 0.2px; }
</style>
</head>
<body>
  <div class="viewport">
    <canvas id="glCanvas"></canvas>
    <div class="bgm-toast" id="bgmToast">🎵 平安夜</div>
    <div class="pan-tip" id="panTip">← 左右滑动环视客厅 →</div>
    <button class="recenter-btn" id="recenterBtn">回中</button>

    <div class="hud-top">
      <div class="stat-panel">
        <div class="stat-row">
          <span class="stat-lbl">开心</span>
          <div class="segs" id="moodSegs"></div>
        </div>
        <div class="stat-row">
          <span class="stat-lbl">饱腹</span>
          <div class="segs" id="hungerSegs"></div>
        </div>
      </div>
      <div class="hud-right">
        <button class="trick-btn" id="trickBtn" title="让猫表演小动作">🤸 后空翻</button>
        <div class="expr-badge" id="exprBadge" title="点击切换表情" role="button">死鱼眼</div>
        <button class="mute-btn" id="bgmBtn" title="切换圣诞音乐">🎵</button>
        <button class="mute-btn" id="muteBtn" title="开关声音">🔊</button>
      </div>
    </div>

    <div class="bottom-ui">
      <div class="subtitle-box"><span id="subText"></span></div>
      <div class="tabs">
        <button class="tab-btn active" data-tab="toys">玩具</button>
        <button class="tab-btn" data-tab="snacks">零食</button>
        <button class="tab-btn" data-tab="props">环境</button>
      </div>
      <div class="hotbar" id="hotbar"></div>
    </div>
  </div>

  <script>${threeCode}<\/script>
  <script>
    window.__DIALOGUE_PACK__ = ${dialogueJson};
    window.__TEXTURES_B64__ = ${JSON.stringify(texturesB64)};
  <\/script>
  <script>${xmasBgmJs}<\/script>
  <script>${xmasRoomJs}<\/script>
  <script>${gameJs}<\/script>
</body>
</html>
`;

fs.writeFileSync('/workspace/cat-sim-demo/voxel-cat-simulator.html', html, 'utf8');
console.log('Built /workspace/cat-sim-demo/voxel-cat-simulator.html (' + (html.length / 1024).toFixed(1) + ' KB)');
