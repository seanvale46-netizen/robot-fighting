'use strict';
// Bunyi ringkas dijana dengan Web Audio (tiada fail bunyi luar).

const Sound = {
  ctx: null,
  enabled: true,
  noiseBuf: null,

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      const len = Math.floor(this.ctx.sampleRate * 0.3);
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { this.ctx = null; }
  },

  noise(freq, dur, vol, type) {
    const c = this.ctx, t = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const f = c.createBiquadFilter();
    f.type = type || 'bandpass';
    f.frequency.value = freq;
    f.Q.value = 0.9;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(g); g.connect(c.destination);
    src.start(t); src.stop(t + dur + 0.02);
  },

  tone(f0, f1, dur, vol, type) {
    const c = this.ctx, t = c.currentTime;
    const o = c.createOscillator();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  },

  play(kind, material) {
    if (!this.enabled || !this.ctx) return;
    const freq = { stone: 1600, wood: 900, soft: 520, sand: 380, plant: 2400, glass: 3000, metal: 2000, water: 700 }[material] || 800;
    try {
      if (kind === 'break') {
        if (material === 'glass') { this.tone(2400, 900, 0.18, 0.12, 'square'); this.noise(4000, 0.15, 0.25); }
        else this.noise(freq, 0.16, 0.6);
      } else if (kind === 'place') {
        this.noise(freq * 0.7, 0.07, 0.45);
        this.tone(220, 110, 0.08, 0.18, 'triangle');
      } else if (kind === 'click') {
        this.tone(880, 1200, 0.05, 0.08, 'square');
      } else if (kind === 'fly') {
        this.tone(400, 900, 0.15, 0.08, 'sine');
      } else if (kind === 'land') {
        this.tone(900, 400, 0.15, 0.08, 'sine');
      } else if (kind === 'build') {
        this.tone(330, 660, 0.18, 0.12, 'triangle');
      } else if (kind === 'done') {
        const c = this.ctx;
        [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => { if (c) this.tone(f, f, 0.16, 0.12, 'triangle'); }, i * 90));
      } else if (kind === 'error') {
        this.tone(220, 160, 0.2, 0.15, 'square');
      } else if (kind === 'hit') {
        this.noise(300, 0.12, 0.6, 'lowpass');
        this.tone(160, 90, 0.1, 0.2, 'square');
      } else if (kind === 'pop') {
        this.tone(500, 1400, 0.12, 0.15, 'sine');
        this.noise(2500, 0.15, 0.25);
      } else if (kind === 'hurt') {
        this.tone(300, 150, 0.2, 0.18, 'sawtooth');
      } else if (kind === 'eat') {
        this.noise(900, 0.08, 0.4); setTimeout(() => this.noise(1100, 0.08, 0.4), 120);
      } else if (kind === 'zap') {
        this.tone(1400, 2400, 0.12, 0.08, 'triangle');
      } else if (kind === 'chime') {
        [660, 880, 990].forEach((f, i) => setTimeout(() => this.tone(f, f * 0.995, 0.9, 0.07, 'sine'), i * 220));
      } else if (kind === 'star') {
        [784, 988, 1175, 1568].forEach((f, i) => setTimeout(() => this.tone(f, f, 0.25, 0.09, 'sine'), i * 110));
      } else if (kind === 'horn') {
        this.tone(196, 196, 0.6, 0.12, 'sawtooth'); setTimeout(() => this.tone(147, 147, 0.8, 0.12, 'sawtooth'), 550);
      } else if (kind === 'fanfare') {
        [523, 659, 784, 1047, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, f, 0.22, 0.1, 'square'), i * 130));
      } else if (kind === 'clang') {
        this.tone(1300, 900, 0.18, 0.12, 'square'); this.noise(3500, 0.1, 0.3);
      } else if (kind === 'throw') {
        this.noise(1200, 0.25, 0.3, 'bandpass');
      } else if (kind === 'splash') {
        this.noise(600, 0.3, 0.35, 'lowpass');
      } else if (kind === 'shoot') {
        this.tone(900, 300, 0.12, 0.1, 'triangle'); this.noise(2200, 0.08, 0.25);
      } else if (kind === 'fire') {
        this.noise(800, 0.4, 0.4, 'lowpass'); this.tone(300, 110, 0.3, 0.08, 'sawtooth');
      } else if (kind === 'freeze') {
        this.tone(2000, 3200, 0.2, 0.07, 'sine'); this.noise(6000, 0.18, 0.2);
      } else if (kind === 'boom') {
        this.noise(160, 0.5, 0.9, 'lowpass'); this.tone(110, 45, 0.4, 0.25, 'sine');
      } else if (kind === 'thunder') {
        this.noise(110, 1.3, 0.9, 'lowpass'); this.tone(70, 35, 0.9, 0.2, 'sine');
      } else if (kind === 'wind') {
        this.noise(450, 1.8, 0.3, 'bandpass'); this.tone(300, 520, 1.6, 0.03, 'sine');
      } else if (kind === 'roar') {
        this.tone(150, 70, 0.8, 0.14, 'sawtooth'); this.noise(260, 0.7, 0.5, 'lowpass');
      } else if (kind === 'bell') {
        [880, 1320, 1760].forEach((f, i) => setTimeout(() => this.tone(f, f * 0.99, 1.0, 0.08, 'sine'), i * 60));
      }
    } catch (e) { /* abaikan */ }
  },
};
