'use strict';
/* Bunyi disintesis dengan Web Audio (tiada fail audio diperlukan) + suara (Text-to-Speech). */
const Sfx = (() => {
  let ac = null, master = null, sfxBus = null, musicBus = null, noiseBuf = null, enabled = true, unlocked = false, keepEl = null;

  function ensure() {
    if (ac) return ac;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ac = new AC();
      master = ac.createGain(); master.gain.value = 0.6; master.connect(ac.destination);
      sfxBus = ac.createGain(); sfxBus.gain.value = 1; sfxBus.connect(master);
      musicBus = ac.createGain(); musicBus.gain.value = 0.32; musicBus.connect(master);
      noiseBuf = ac.createBuffer(1, Math.floor(ac.sampleRate * 1.5), ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ac = null; }
    return ac;
  }
  // Fail WAV senyap (dijana) — memainkannya membolehkan bunyi keluar walaupun suis senyap iPhone dihidupkan
  function silentWavUrl() {
    const sr = 8000, n = sr, buf = new ArrayBuffer(44 + n), v = new DataView(buf);
    const w = (o, str) => { for (let i = 0; i < str.length; i++) v.setUint8(o + i, str.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVE'); w(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
    w(36, 'data'); v.setUint32(40, n, true);
    for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
    return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
  }
  // Dipanggil pada setiap sentuhan/klik/kekunci: hidupkan audio (wajib untuk iPhone & Android)
  function unlock() {
    const a = ensure();
    if (!a) return;
    if (a.state !== 'running') { try { a.resume(); } catch (e) { } }
    if (unlocked) return;
    unlocked = true;
    try { const b = a.createBuffer(1, 1, 22050), src = a.createBufferSource(); src.buffer = b; src.connect(a.destination); src.start(0); } catch (e) { }
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { }
    try {
      keepEl = document.createElement('audio');
      keepEl.src = silentWavUrl(); keepEl.loop = true;
      keepEl.setAttribute('playsinline', ''); keepEl.setAttribute('webkit-playsinline', '');
      const pr = keepEl.play(); if (pr && pr.catch) pr.catch(() => { unlocked = false; });
    } catch (e) { }
  }
  ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click', 'keydown'].forEach(ev =>
    document.addEventListener(ev, unlock, { passive: true, capture: true }));
  document.addEventListener('visibilitychange', () => {
    if (!ac) return;
    if (document.hidden) { try { ac.suspend(); } catch (e) { } }
    else { try { ac.resume(); } catch (e) { } }
  });

  function env(g, t0, v, a, d) {
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  }
  function tone(o, force) {
    if ((!enabled && !force && !o.bus) || !ensure()) return;
    const t0 = o.at != null ? o.at : ac.currentTime + (o.delay || 0);
    const osc = ac.createOscillator(), g = ac.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t0);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + o.d);
    env(g, t0, (o.v ?? 0.3) * (o.vol ?? 1), o.a || 0.005, o.d);
    osc.connect(g); g.connect(o.bus || sfxBus);
    osc.start(t0); osc.stop(t0 + o.d + 0.05);
  }
  function noise(o) {
    if ((!enabled && !o.bus) || !ensure()) return;
    const t0 = o.at != null ? o.at : ac.currentTime + (o.delay || 0);
    const src = ac.createBufferSource(); src.buffer = noiseBuf;
    const f = ac.createBiquadFilter();
    f.type = o.ft || 'lowpass';
    f.frequency.setValueAtTime(o.fq || 1000, t0);
    if (o.fqTo) f.frequency.exponentialRampToValueAtTime(o.fqTo, t0 + o.d);
    const g = ac.createGain();
    env(g, t0, (o.v ?? 0.3) * (o.vol ?? 1), o.a || 0.004, o.d);
    src.connect(f); f.connect(g); g.connect(o.bus || sfxBus);
    src.start(t0, Math.random() * 0.5); src.stop(t0 + o.d + 0.05);
  }
  function seq(notes, type, v, gap, d) {
    notes.forEach((f, i) => tone({ f, type, v, d: d || 0.16, delay: i * gap }));
  }

  // ───── Muzik latar (dijana, tiada fail) ─────
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);
  const TRACKS = {
    fight: { bpm: 138, prog: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], lead: [76, 74, 72, 74, 76, 79, 76, 74, 72, 71, 72, 74, 72, 71, 69, 67] },
    menu: { bpm: 100, prog: [[48, 52, 55], [57, 60, 64], [53, 57, 60], [55, 59, 62]], lead: [72, 0, 76, 0, 79, 0, 76, 74, 72, 0, 69, 0, 71, 0, 74, 0] },
  };
  let track = null, want = null, step = 0, nextT = 0, timer = null, musicOn = true;
  function schedule() {
    if (!ac || ac.state !== 'running' || !track) return;
    const T = TRACKS[track], spb = 60 / T.bpm / 4, bus = musicBus;
    if (nextT < ac.currentTime) nextT = ac.currentTime + 0.05;
    while (nextT < ac.currentTime + 0.15) {
      const t = nextT, s = step % 16, bar = Math.floor(step / 16) % 4, ch = T.prog[bar];
      if (track === 'fight') {
        if (s % 4 === 0) { tone({ f: 150, to: 45, d: 0.16, v: 0.7, at: t, bus }); }
        if (s === 4 || s === 12) noise({ fq: 1800, d: 0.14, v: 0.35, at: t, bus });
        if (s % 2 === 1) noise({ ft: 'highpass', fq: 7000, d: 0.04, v: 0.16, at: t, bus });
        if (s % 2 === 0) tone({ f: midi(ch[0] - 12 + (s % 8 === 6 ? 12 : 0)), type: 'square', d: spb * 1.7, v: 0.13, at: t, bus });
        tone({ f: midi(ch[s % 3] + 12), type: 'triangle', d: spb * 0.9, v: 0.06, at: t, bus });
        const ln = T.lead[(s + bar * 4) % 16];
        if (bar % 2 === 1 && s % 2 === 0 && ln) tone({ f: midi(ln), type: 'square', d: spb * 1.8, v: 0.045, at: t, bus });
      } else {
        if (s === 0 || s === 8) tone({ f: 120, to: 50, d: 0.18, v: 0.4, at: t, bus });
        if (s === 4 || s === 12) noise({ ft: 'highpass', fq: 6000, d: 0.05, v: 0.1, at: t, bus });
        if (s === 0) ch.forEach(n => tone({ f: midi(n), type: 'triangle', d: spb * 15, v: 0.05, a: 0.08, at: t, bus }));
        if (s % 4 === 0) tone({ f: midi(ch[0] - 12), type: 'sine', d: spb * 3.5, v: 0.18, at: t, bus });
        if (s % 2 === 0) tone({ f: midi(ch[(s / 2) % 3] + 12), type: 'triangle', d: spb * 1.5, v: 0.05, at: t, bus });
        const ln = T.lead[s];
        if (bar === 1 && ln) tone({ f: midi(ln), type: 'sine', d: spb * 1.8, v: 0.06, at: t, bus });
      }
      nextT += spb; step++;
    }
  }
  function startTrack() {
    if (!want || !musicOn) { track = null; return; }
    if (track === want) return;
    track = want; step = 0; nextT = 0;
  }
  setInterval(() => { if (want && musicOn && track !== want && ac && ac.state === 'running') startTrack(); schedule(); }, 30);
  const Music = {
    play(name) { want = name; if (ac && ac.state === 'running') startTrack(); },
    stop() { want = null; track = null; },
    setEnabled(v) { musicOn = !!v; if (!musicOn) track = null; else if (want && ac && ac.state === 'running') startTrack(); },
    get enabled() { return musicOn; }
  };

  const S = {
    punch: (vol) => { noise({ fq: 900, d: 0.12, v: 0.5, vol }); tone({ f: 150, to: 55, d: 0.16, v: 0.6, vol }); },
    kick: (vol) => { noise({ fq: 650, d: 0.2, v: 0.6, vol }); tone({ f: 110, to: 38, d: 0.26, v: 0.75, vol }); },
    boom: (vol) => { noise({ fq: 1400, fqTo: 120, d: 0.7, v: 0.7, vol }); tone({ f: 90, to: 30, d: 0.6, v: 0.7, vol }); },
    block: () => { tone({ f: 1250, type: 'square', d: 0.07, v: 0.1 }); tone({ f: 820, type: 'triangle', d: 0.18, v: 0.22 }); noise({ ft: 'highpass', fq: 3000, d: 0.08, v: 0.2 }); },
    whoosh: (vol) => { noise({ ft: 'bandpass', fq: 400, fqTo: 1800, d: 0.15, v: 0.16, vol }); },
    step: (vol) => { tone({ f: 62, to: 34, d: 0.2, v: 0.42, vol }); noise({ fq: 220, d: 0.16, v: 0.25, vol }); },
    charge: () => { tone({ f: 110, to: 700, type: 'sawtooth', d: 0.55, v: 0.1 }); tone({ f: 220, to: 1400, type: 'sine', d: 0.55, v: 0.08 }); },
    beam: () => { tone({ f: 620, to: 260, type: 'sawtooth', d: 0.7, v: 0.15 }); tone({ f: 90, type: 'square', d: 0.6, v: 0.08 }); noise({ ft: 'highpass', fq: 1800, d: 0.6, v: 0.12 }); },
    explode: () => { noise({ fq: 1500, fqTo: 90, d: 1.1, v: 0.75 }); tone({ f: 80, to: 28, d: 1.0, v: 0.65 }); },
    thunder: () => { noise({ fq: 500, fqTo: 60, d: 1.8, v: 0.5, a: 0.05 }); },
    dodge: () => { noise({ ft: 'highpass', fq: 900, fqTo: 4000, d: 0.22, v: 0.18 }); tone({ f: 300, to: 900, type: 'triangle', d: 0.18, v: 0.08 }); },
    click: () => { tone({ f: 660, type: 'square', d: 0.06, v: 0.07 }); },
    coin: () => { tone({ f: 988, type: 'square', d: 0.08, v: 0.08 }); tone({ f: 1319, type: 'square', d: 0.22, v: 0.08, delay: 0.08 }); },
    buy: () => { seq([523, 659, 784, 1047, 1319], 'triangle', 0.2, 0.06, 0.14); },
    correct: () => { seq([523, 659, 784, 1047], 'triangle', 0.25, 0.09, 0.16); },
    wrong: () => { tone({ f: 220, to: 180, type: 'square', d: 0.25, v: 0.1 }); tone({ f: 180, to: 140, type: 'square', d: 0.3, v: 0.1, delay: 0.16 }); },
    win: () => { seq([523, 659, 784, 1047, 784, 1047, 1319], 'square', 0.1, 0.12, 0.2); seq([262, 330, 392, 523], 'triangle', 0.2, 0.24, 0.3); },
    lose: () => { seq([392, 349, 330, 262, 196], 'triangle', 0.25, 0.22, 0.3); },
    beep: () => { tone({ f: 520, type: 'square', d: 0.14, v: 0.1 }); },
    go: () => { tone({ f: 880, type: 'square', d: 0.4, v: 0.12 }); tone({ f: 1320, type: 'triangle', d: 0.5, v: 0.12 }); },
    alarm: () => { [0, 0.3, 0.6].forEach(t => { tone({ f: 988, type: 'square', d: 0.14, v: 0.1, delay: t }); tone({ f: 784, type: 'square', d: 0.14, v: 0.1, delay: t + 0.15 }); }); seq([523, 659, 784, 1047], 'triangle', 0.2, 0.1, 0.25); },
    tick: () => { tone({ f: 1500, type: 'sine', d: 0.04, v: 0.06 }); },
    swoosh: (vol) => { noise({ ft: 'bandpass', fq: 300, fqTo: 2600, d: 0.25, v: 0.26, vol }); tone({ f: 200, to: 600, type: 'triangle', d: 0.2, v: 0.06, vol }); },
    upper: (vol) => { noise({ fq: 1200, d: 0.16, v: 0.55, vol }); tone({ f: 120, to: 420, d: 0.22, v: 0.5, vol }); tone({ f: 70, to: 40, d: 0.3, v: 0.5, vol }); },
    slash: () => { noise({ ft: 'highpass', fq: 1500, fqTo: 6000, d: 0.14, v: 0.3 }); tone({ f: 1800, to: 600, type: 'sawtooth', d: 0.12, v: 0.05 }); },
    saber: () => { tone({ f: 90, to: 140, type: 'sawtooth', d: 0.4, v: 0.1 }); tone({ f: 180, to: 280, type: 'square', d: 0.4, v: 0.04 }); noise({ ft: 'bandpass', fq: 2000, d: 0.3, v: 0.06 }); },
    missile: () => { noise({ ft: 'bandpass', fq: 800, fqTo: 3000, d: 0.3, v: 0.16 }); tone({ f: 300, to: 900, type: 'square', d: 0.15, v: 0.03 }); },
    freeze: () => { [1568, 2093, 2637, 3136].forEach((f, i) => tone({ f, type: 'sine', d: 0.3, v: 0.07, delay: i * 0.04 })); noise({ ft: 'highpass', fq: 5000, d: 0.4, v: 0.08 }); },
    shatter: () => { noise({ ft: 'highpass', fq: 2500, d: 0.45, v: 0.3 }); [2349, 3136, 2794, 3520].forEach((f, i) => tone({ f, type: 'triangle', d: 0.15, v: 0.06, delay: i * 0.03 })); },
    jump: () => { tone({ f: 180, to: 520, type: 'triangle', d: 0.18, v: 0.12 }); noise({ fq: 400, d: 0.15, v: 0.2 }); },
    superCharge: () => {
      tone({ f: 110, to: 880, type: 'sawtooth', d: 0.9, v: 0.09 }); tone({ f: 220, to: 1760, type: 'sine', d: 0.9, v: 0.07 });
      noise({ ft: 'bandpass', fq: 300, fqTo: 4000, d: 0.9, v: 0.12, a: 0.3 });
      seq([523, 659, 784, 1047], 'triangle', 0.14, 0.18, 0.4);
    },
    superDive: () => { noise({ ft: 'bandpass', fq: 3000, fqTo: 300, d: 0.4, v: 0.3 }); tone({ f: 900, to: 120, type: 'sawtooth', d: 0.4, v: 0.08 }); },
    superHit: () => {
      noise({ fq: 2000, fqTo: 60, d: 1.6, v: 0.85 }); tone({ f: 70, to: 25, d: 1.4, v: 0.8 });
      seq([1047, 1319, 1568, 2093], 'square', 0.07, 0.07, 0.35);
    },
    core0: () => tone({ f: 523, type: 'triangle', d: 0.22, v: 0.22 }),
    core1: () => tone({ f: 587, type: 'triangle', d: 0.22, v: 0.22 }),
    core2: () => tone({ f: 659, type: 'triangle', d: 0.22, v: 0.22 }),
    core3: () => tone({ f: 784, type: 'triangle', d: 0.22, v: 0.22 }),
    core4: () => tone({ f: 880, type: 'triangle', d: 0.22, v: 0.22 }),
    core5: () => { tone({ f: 1047, type: 'triangle', d: 0.35, v: 0.24 }); tone({ f: 1568, type: 'sine', d: 0.4, v: 0.1 }); },
    shoot: (vol) => { tone({ f: 900, to: 300, type: 'square', d: 0.1, v: 0.08, vol }); noise({ ft: 'highpass', fq: 2500, d: 0.06, v: 0.12, vol }); },
    transform: () => {
      tone({ f: 220, to: 880, type: 'sawtooth', d: 0.28, v: 0.08 }); noise({ ft: 'bandpass', fq: 1200, fqTo: 3500, d: 0.25, v: 0.15 });
      [0.06, 0.16, 0.26].forEach(t => { tone({ f: 1400, type: 'square', d: 0.04, v: 0.08, delay: t }); noise({ ft: 'highpass', fq: 3000, d: 0.04, v: 0.15, delay: t }); });
    },
    zap: () => { tone({ f: 60, to: 1200, type: 'sawtooth', d: 0.45, v: 0.08 }); noise({ ft: 'highpass', fq: 3000, d: 0.45, v: 0.1 }); },
  };

  function play(name, vol) { const f = S[name]; if (f) try { f(vol); } catch (e) { /* abaikan */ } }

  // Mainkan bunyi untuk soalan muzik (sentiasa berbunyi walaupun bunyi game dimatikan)
  function playNotes(notes) {
    if (!ensure()) return;
    unlock();
    notes.forEach(n => {
      if (n.drum) tone({ f: n.f, to: n.f * 0.4, d: n.d, v: n.v, delay: n.t }, true);
      else tone({ f: n.f, type: 'triangle', d: n.d, v: n.v, delay: n.t, a: 0.02 }, true);
    });
  }

  // Suara: baca soalan untuk murid Darjah 1
  function speak(text, lang) {
    if (!('speechSynthesis' in window)) return false;
    const s = window.speechSynthesis;
    try {
      s.cancel();
      const clean = String(text).replace(/\p{Extended_Pictographic}/gu, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim();
      const u = new SpeechSynthesisUtterance(clean);
      const voices = s.getVoices() || [];
      const want = (lang || 'ms-MY').toLowerCase();
      const pre = want.slice(0, 2);
      const norm = v => (v.lang || '').replace('_', '-').toLowerCase();
      let v = voices.find(x => norm(x) === want) || voices.find(x => norm(x).startsWith(pre));
      if (!v && pre === 'ms') v = voices.find(x => norm(x).startsWith('id'));
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = lang || 'ms-MY';
      u.rate = 0.9; u.pitch = 1.05;
      s.speak(u);
      return true;
    } catch (e) { return false; }
  }
  if ('speechSynthesis' in window) { try { speechSynthesis.getVoices(); } catch (e) { } }

  return {
    unlock, play, playNotes, speak, Music,
    setEnabled(v) { enabled = !!v; },
    get enabled() { return enabled; }
  };
})();
