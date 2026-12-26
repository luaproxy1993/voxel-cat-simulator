// ============================================================================
// COZY CHRISTMAS BGM — pure Web Audio synthesis, zero external assets.
// Public-domain carols: 平安夜 (Silent Night, 1818), We Wish You a Merry Christmas
// (traditional), Jingle Bells (1857). Felt piano chords + music-box melody +
// upright bass + generated convolution reverb + quiet fireplace crackle.
// ============================================================================
window.createXmasBgm = function createXmasBgm(opts) {
  'use strict';
  const getCtx = opts.getCtx;            // () => AudioContext | null
  const isMuted = opts.isMuted;          // () => boolean (master mute)
  const isSpeaking = opts.isSpeaking;    // () => boolean (cat talking)
  const isFireOn = opts.isFireOn;        // () => boolean

  // note name -> midi
  const N = {};
  const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  for (let o = 1; o <= 7; o++) names.forEach((n, i) => { N[n + o] = 12 * (o + 1) + i; });
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // Melodies: [note, beats]; chords: [ [notes...], beats ] ; bass: [note, beats]
  const TRACKS = [
    {
      name: '平安夜', bpm: 76, beatsPerBar: 3,
      melody: [
        ['G4',1.5],['A4',0.5],['G4',1], ['E4',3],
        ['G4',1.5],['A4',0.5],['G4',1], ['E4',3],
        ['D5',2],['D5',1], ['B4',3],
        ['C5',2],['C5',1], ['G4',3],
        ['A4',2],['A4',1], ['C5',1.5],['B4',0.5],['A4',1],
        ['G4',1.5],['A4',0.5],['G4',1], ['E4',3],
        ['A4',2],['A4',1], ['C5',1.5],['B4',0.5],['A4',1],
        ['G4',1.5],['A4',0.5],['G4',1], ['E4',3],
        ['D5',2],['D5',1], ['F5',1.5],['D5',0.5],['B4',1],
        ['C5',3], ['E5',3],
        ['C5',1],['G4',1],['E4',1], ['G4',1.5],['F4',0.5],['D4',1],
        ['C4',3], ['C4',3],
      ],
      chords: [
        [['C3','E3','G3','B3'],3], [['C3','E3','G3','B3'],3],
        [['C3','E3','G3','B3'],3], [['C3','E3','G3','B3'],3],
        [['G2','D3','F3','B3'],3], [['G2','B2','D3','F3'],3],
        [['C3','E3','G3','B3'],3], [['C3','E3','G3'],3],
        [['F2','A2','C3','E3'],3], [['F2','A2','C3'],3],
        [['C3','E3','G3','B3'],3], [['C3','E3','G3'],3],
        [['F2','A2','C3','E3'],3], [['F2','A2','C3'],3],
        [['C3','E3','G3','B3'],3], [['C3','E3','G3'],3],
        [['G2','B2','D3','F3'],3], [['C3','E3','G3','B3'],3],
        [['C3','E3','G3'],3], [['G2','B2','D3','F3'],3],
        [['C3','E3','G3','B3'],3], [['C3','E3','G3','B3'],3],
      ],
      bass: [
        ['C2',3],['C2',3],['C2',3],['C2',3],['G2',3],['G2',3],['C2',3],['C2',3],
        ['F2',3],['F2',3],['C2',3],['C2',3],['F2',3],['F2',3],['C2',3],['C2',3],
        ['G2',3],['C2',3],['C2',3],['G2',3],['C2',3],['C2',3],
      ],
    },
    {
      name: '祝你圣诞快乐', bpm: 104, beatsPerBar: 3,
      melody: [
        ['G4',1],
        ['C5',1],['C5',0.5],['D5',0.5],['C5',0.5],['B4',0.5], ['A4',1],['A4',1],['A4',1],
        ['D5',1],['D5',0.5],['E5',0.5],['D5',0.5],['C5',0.5], ['B4',1],['G4',1],['G4',1],
        ['E5',1],['E5',0.5],['F5',0.5],['E5',0.5],['D5',0.5], ['C5',1],['A4',1],['G4',0.5],['G4',0.5],
        ['A4',1],['D5',1],['B4',1], ['C5',2],['G4',1],
      ],
      chords: [
        [['G3','B3','D4'],1],
        [['C3','E3','G3','B3'],3], [['F2','A2','C3','E3'],3],
        [['G2','B2','D3','F3'],3], [['G2','B2','D3'],3],
        [['C3','E3','G3'],3], [['F2','A2','C3','E3'],3],
        [['F2','A2','C3'],1.5], [['G2','B2','D3','F3'],1.5], [['C3','E3','G3','B3'],3],
      ],
      bass: [
        ['G2',1],
        ['C2',3],['F2',3],
        ['G2',3],['G2',3],
        ['C2',3],['F2',3],
        ['F2',1.5],['G2',1.5],['C2',3],
      ],
    },
    {
      name: '铃儿响叮当', bpm: 112, beatsPerBar: 4,
      melody: [
        ['E4',1],['E4',1],['E4',2], ['E4',1],['E4',1],['E4',2],
        ['E4',1],['G4',1],['C4',1.5],['D4',0.5], ['E4',4],
        ['F4',1],['F4',1],['F4',1.5],['F4',0.5], ['F4',1],['E4',1],['E4',1],['E4',0.5],['E4',0.5],
        ['E4',1],['D4',1],['D4',1],['E4',1], ['D4',2],['G4',2],
        ['E4',1],['E4',1],['E4',2], ['E4',1],['E4',1],['E4',2],
        ['E4',1],['G4',1],['C4',1.5],['D4',0.5], ['E4',4],
        ['F4',1],['F4',1],['F4',1.5],['F4',0.5], ['F4',1],['E4',1],['E4',1],['E4',0.5],['E4',0.5],
        ['G4',1],['G4',1],['F4',1],['D4',1], ['C4',4],
      ],
      chords: [
        [['C3','E3','G3','B3'],4], [['C3','E3','G3'],4],
        [['C3','E3','G3','B3'],4], [['C3','E3','G3'],4],
        [['F2','A2','C3','E3'],4], [['C3','E3','G3','B3'],4],
        [['G2','B2','D3','F3'],4], [['G2','B2','D3','F3'],4],
        [['C3','E3','G3','B3'],4], [['C3','E3','G3'],4],
        [['C3','E3','G3','B3'],4], [['C3','E3','G3'],4],
        [['F2','A2','C3','E3'],4], [['C3','E3','G3','B3'],4],
        [['G2','B2','D3','F3'],4], [['C3','E3','G3','B3'],4],
      ],
      bass: [
        ['C2',2],['G2',2], ['C2',2],['G2',2], ['C2',2],['G2',2], ['C2',2],['G2',2],
        ['F2',2],['C3',2], ['C2',2],['G2',2], ['G2',2],['D3',2], ['G2',2],['D3',2],
        ['C2',2],['G2',2], ['C2',2],['G2',2], ['C2',2],['G2',2], ['C2',2],['G2',2],
        ['F2',2],['C3',2], ['C2',2],['G2',2], ['G2',2],['G2',2], ['C2',2],['G2',2],
      ],
    },
  ];

  const st = {
    enabled: true, started: false, track: 0, ctx: null,
    master: null, musicBus: null, reverb: null, crackleGain: null,
    timer: null, nextTime: 0, mi: 0, ci: 0, bi: 0, mBeat: 0, cBeat: 0, bBeat: 0,
    loops: 0, notesScheduled: 0, crackleOn: false, crackleNodes: null, popTimer: 0,
    ducked: false,
  };

  function makeImpulse(ctx, seconds, decay) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return ir;
  }

  function setup(ctx) {
    st.ctx = ctx;
    st.master = ctx.createGain();
    st.master.gain.value = 0.0001;
    st.master.connect(ctx.destination);

    st.musicBus = ctx.createGain();
    st.musicBus.gain.value = 1;
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass'; tone.frequency.value = 5200;
    st.musicBus.connect(tone);
    tone.connect(st.master);

    st.reverb = ctx.createConvolver();
    st.reverb.buffer = makeImpulse(ctx, 2.6, 2.4);
    const wet = ctx.createGain();
    wet.gain.value = 0.34;
    st.musicBus.connect(st.reverb);
    st.reverb.connect(wet);
    wet.connect(st.master);

    // Fireplace crackle bed: filtered brown noise + occasional pops
    st.crackleGain = ctx.createGain();
    st.crackleGain.gain.value = 0;
    st.crackleGain.connect(st.master);
  }

  function startCrackle() {
    if (st.crackleNodes || !st.ctx) return;
    const ctx = st.ctx;
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.2;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 420;
    src.connect(lp); lp.connect(st.crackleGain);
    src.start();
    st.crackleNodes = src;
  }

  function pop(when) {
    const ctx = st.ctx;
    const len = Math.floor(ctx.sampleRate * 0.05);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 900 + Math.random() * 2200; bp.Q.value = 2.5;
    const g = ctx.createGain();
    g.gain.value = 0.25 + Math.random() * 0.35;
    src.connect(bp); bp.connect(g); g.connect(st.crackleGain);
    src.start(when);
  }

  // ---- instruments ----
  function feltPiano(freq, when, dur, vel) {
    const ctx = st.ctx;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 1400; lp.Q.value = 0.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(vel, when + 0.018);
    g.gain.exponentialRampToValueAtTime(vel * 0.35, when + Math.min(dur, 0.9));
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur + 0.6);
    lp.connect(g); g.connect(st.musicBus);
    [[1, 'sine', 1], [2, 'triangle', 0.22], [3, 'sine', 0.06]].forEach(([mult, type, amp]) => {
      const o = ctx.createOscillator();
      o.type = type; o.frequency.value = freq * mult;
      const og = ctx.createGain(); og.gain.value = amp;
      o.connect(og); og.connect(lp);
      o.start(when); o.stop(when + dur + 0.7);
    });
  }

  function musicBox(freq, when, dur, vel) {
    const ctx = st.ctx;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(vel, when + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.5, dur) + 1.1);
    g.connect(st.musicBus);
    [[1, 1], [3.0, 0.16], [4.2, 0.07], [5.4, 0.03]].forEach(([mult, amp], idx) => {
      const o = ctx.createOscillator();
      o.type = 'sine'; o.frequency.value = freq * mult;
      const og = ctx.createGain();
      og.gain.setValueAtTime(amp, when);
      if (idx > 0) og.gain.exponentialRampToValueAtTime(amp * 0.05, when + 0.35);
      o.connect(og); og.connect(g);
      o.start(when); o.stop(when + Math.max(0.5, dur) + 1.2);
    });
  }

  function bass(freq, when, dur, vel) {
    const ctx = st.ctx;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 520;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(vel, when + 0.03);
    g.gain.exponentialRampToValueAtTime(vel * 0.5, when + dur * 0.8);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur + 0.25);
    lp.connect(g); g.connect(st.musicBus);
    const o1 = ctx.createOscillator(); o1.type = 'sine'; o1.frequency.value = freq;
    const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = freq;
    const g2 = ctx.createGain(); g2.gain.value = 0.25;
    o1.connect(lp); o2.connect(g2); g2.connect(lp);
    o1.start(when); o2.start(when);
    o1.stop(when + dur + 0.3); o2.stop(when + dur + 0.3);
  }

  function trackBeats(tr) { return tr.melody.reduce((s, n) => s + n[1], 0); }

  function resetCursors() { st.mi = 0; st.ci = 0; st.bi = 0; st.mBeat = 0; st.cBeat = 0; st.bBeat = 0; }

  function schedule() {
    if (!st.ctx) return;
    const tr = TRACKS[st.track];
    const spb = 60 / tr.bpm;
    const horizon = st.ctx.currentTime + 0.35;
    let guard = 0;
    while (st.nextTime < horizon && guard++ < 200) {
      const total = trackBeats(tr);
      // melody
      if (st.mi < tr.melody.length) {
        const [n, b] = tr.melody[st.mi];
        if (n && N[n] != null) { musicBox(hz(N[n]), st.nextTime, b * spb * 0.9, 0.11); st.notesScheduled++; }
        st.mi++;
        st.mBeat += b;
      }
      // chords aligned by beat
      while (st.ci < tr.chords.length && st.cBeat <= st.mBeat - tr.melody[st.mi - 1][1] + 1e-6) {
        const [notes, b] = tr.chords[st.ci];
        const chordStart = st.nextTime - (st.mBeat - tr.melody[st.mi - 1][1] - st.cBeat) * spb;
        notes.forEach((n, k) => feltPiano(hz(N[n]), chordStart + k * 0.018, b * spb * 0.95, 0.045));
        st.cBeat += b; st.ci++;
      }
      while (st.bi < tr.bass.length && st.bBeat <= st.mBeat - tr.melody[st.mi - 1][1] + 1e-6) {
        const [n, b] = tr.bass[st.bi];
        const bassStart = st.nextTime - (st.mBeat - tr.melody[st.mi - 1][1] - st.bBeat) * spb;
        bass(hz(N[n]), bassStart, b * spb * 0.9, 0.09);
        st.bBeat += b; st.bi++;
      }
      const lastBeats = tr.melody[st.mi - 1][1];
      st.nextTime += lastBeats * spb;
      if (st.mi >= tr.melody.length) {
        // finish remaining chords/bass tail, then advance to next track after 2 loops
        st.loops++;
        st.nextTime += spb * 1.0;
        if (st.loops >= 2) { st.loops = 0; st.track = (st.track + 1) % TRACKS.length; onTrackChange(); }
        resetCursors();
      }
      void total;
    }
  }

  let onTrackChange = () => {};

  function targetGain() {
    if (!st.enabled || isMuted()) return 0;
    return isSpeaking() ? 0.55 * 0.32 : 0.32;
  }

  function applyGains(ramp) {
    if (!st.ctx || !st.master) return;
    const now = st.ctx.currentTime;
    st.master.gain.cancelScheduledValues(now);
    st.master.gain.setTargetAtTime(targetGain(), now, ramp || 0.25);
    const crackleTarget = (isMuted() || !isFireOn()) ? 0 : 0.16;
    st.crackleGain.gain.setTargetAtTime(crackleTarget, now, 0.4);
  }

  function start() {
    const ctx = getCtx();
    if (!ctx) return false;
    if (!st.master) setup(ctx);
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    if (!st.started) {
      st.started = true;
      st.nextTime = ctx.currentTime + 0.15;
      resetCursors();
      startCrackle();
      st.timer = setInterval(schedule, 90);
    }
    applyGains(0.8);
    return true;
  }

  function update() {
    if (!st.started) return;
    applyGains(isSpeaking() ? 0.18 : 0.6);
    if (st.ctx && isFireOn() && !isMuted() && st.ctx.currentTime > st.popTimer) {
      pop(st.ctx.currentTime + 0.01);
      st.popTimer = st.ctx.currentTime + 0.25 + Math.random() * 1.1;
    }
  }

  // cycle: track0 -> track1 -> track2 -> off -> track0
  let cyclePos = 0;
  function cycle() {
    cyclePos = (cyclePos + 1) % 4;
    if (cyclePos === 3) { st.enabled = false; }
    else { st.enabled = true; st.track = cyclePos; st.loops = 0; resetCursors(); if (st.ctx) st.nextTime = st.ctx.currentTime + 0.1; }
    start();
    applyGains(0.15);
    return label();
  }

  function label() {
    return st.enabled ? '🎵 ' + TRACKS[st.track].name : '🎵 音乐已关';
  }

  function setTrackListener(fn) { onTrackChange = fn; }

  function debug() {
    return {
      started: st.started,
      enabled: st.enabled,
      track: st.track,
      trackName: TRACKS[st.track].name,
      schedulerActive: !!st.timer,
      notesScheduled: st.notesScheduled,
      crackleActive: !!st.crackleNodes,
      contextState: st.ctx ? st.ctx.state : 'none',
      masterGain: st.master ? +st.master.gain.value.toFixed(3) : 0,
      crackleGain: st.crackleGain ? +st.crackleGain.gain.value.toFixed(3) : 0,
    };
  }

  return { start, update, cycle, label, debug, setTrackListener };
};
