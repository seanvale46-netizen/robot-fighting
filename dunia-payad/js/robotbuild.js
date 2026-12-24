'use strict';
// 🛠️ BINA ROBOT — pemain bina robot sendiri (warna, topi, muka, corak dada & nama).
// Robot yang dibina jadi watak pemain dalam Dunia Payad (pandangan belakang / depan).

const RobotBuild = {
  HATS: ['antena', 'pelangi', 'mahkota', 'keledar', 'tanduk', 'tiada'],
  FACES: ['senyum', 'gembira', 'garang', 'visor', 'satumata'],
  CHESTS: ['teras', 'bintang', 'kilat', 'hati', 'tiada'],
  ICON: {
    antena: '📡', pelangi: '🌈', mahkota: '👑', keledar: '⛑️', tanduk: '🐂', tiada: '🚫',
    senyum: '🙂', gembira: '😄', garang: '😠', visor: '🥽', satumata: '👁️',
    teras: '🔴', bintang: '⭐', kilat: '⚡', hati: '💗',
  },
  COLOR_KEYS: ['head', 'body', 'arm', 'leg'],
  DEFAULT: { head: 4, body: 4, arm: 10, leg: 9, hat: 'antena', face: 'senyum', chest: 'teras', name: '' },

  draft: null,
  built: false,

  // Bersihkan data robot (dari simpanan) supaya sentiasa sah
  clean(r) {
    const d = Object.assign({}, this.DEFAULT, r || {});
    const n = RBC_COLORS.length;
    for (const k of this.COLOR_KEYS) d[k] = Math.max(0, Math.min(n - 1, d[k] | 0));
    if (!this.HATS.includes(d.hat)) d.hat = this.DEFAULT.hat;
    if (!this.FACES.includes(d.face)) d.face = this.DEFAULT.face;
    if (!this.CHESTS.includes(d.chest)) d.chest = this.DEFAULT.chest;
    d.name = String(d.name || '').replace(/[<>]/g, '').slice(0, 18);
    return d;
  },
  nameOf(r) { return (r && r.name && r.name.trim()) ? r.name.trim().toUpperCase() : t('rbDefaultName'); },

  // ---------- Bentuk robot (kotak-kotak), dikongsi oleh model 3D & gambar pratonton ----------
  // grp: kumpulan yang bergerak bersama (kaki / badan / tangan / kepala), px/py: titik pusing kumpulan
  parts(R, s) {
    const C = k => TILE['rbc' + R[k]], K = TILE.rbc10, M = TILE.rbc9, Wt = TILE.rbc8, Gd = TILE.rbc0, Rd = TILE.rbc1;
    const six = x => [x, x, x, x, x, x], front = (side, f) => [side, side, side, side, f, side];
    const h = 0.125 * s, out = [];
    let hat = false;
    const add = (grp, px, py, x0, x1, y0, y1, z0, z1, tiles, bright) => out.push({ grp, px, py, x0, x1, y0, y1, z0, z1, tiles, bright, hat });
    // kaki + kasut
    for (const [g, lx] of [['legL', -h], ['legR', h]]) {
      add(g, lx, 0.75 * s, -h, h, -0.62 * s, 0, -h, h, six(C('leg')));
      add(g, lx, 0.75 * s, -h - 0.015, h + 0.015, -0.75 * s, -0.6 * s, -h - 0.015, h + 0.07, six(K));
    }
    // badan, tali pinggang, beg roket di belakang & corak dada di depan
    add('body', 0, 0, -0.27 * s, 0.27 * s, 0.72 * s, 0.8 * s, -h - 0.02, h + 0.02, six(K));
    add('body', 0, 0, -0.27 * s, 0.27 * s, 0.8 * s, 1.5 * s, -h - 0.02, h + 0.02, six(C('body')));
    add('body', 0, 0, -0.15 * s, 0.15 * s, 0.98 * s, 1.34 * s, -h - 0.12, -h - 0.02, six(M));
    if (R.chest !== 'tiada') add('body', 0, 0, -0.16 * s, 0.16 * s, 0.98 * s, 1.36 * s, h + 0.02, h + 0.05, front(K, TILE['rbch_' + R.chest]));
    // tangan: lengan, bahu, penumbuk besi
    for (const [g, lx] of [['armR', 0.385 * s], ['armL', -0.385 * s]]) {
      add(g, lx, 1.45 * s, -h, h, -0.6 * s, 0.02, -h, h, six(C('arm')));
      add(g, lx, 1.45 * s, -h - 0.025, h + 0.025, -0.78 * s, -0.58 * s, -h - 0.025, h + 0.025, six(M));
      add(g, lx, 1.45 * s, -h - 0.03, h + 0.03, -0.08 * s, 0.06 * s, -h - 0.03, h + 0.03, six(C('body')));
    }
    // kepala, skrin muka, bolt telinga
    const H = (x0, x1, y0, y1, z0, z1, tiles, bright) => add('head', 0, 1.5 * s, x0, x1, y0 * s, y1 * s, z0, z1, tiles, bright);
    H(-0.26 * s, 0.26 * s, 0, 0.48, -0.25 * s, 0.25 * s, six(C('head')));
    H(-0.2 * s, 0.2 * s, 0.07, 0.41, 0.25 * s, 0.25 * s + 0.025, front(K, TILE['rbf_' + R.face]));
    H(0.26 * s, 0.26 * s + 0.05, 0.17, 0.31, -0.06, 0.06, six(M));
    H(-0.26 * s - 0.05, -0.26 * s, 0.17, 0.31, -0.06, 0.06, six(M));
    // topi
    hat = true;
    if (R.hat === 'pelangi') {
      H(-0.32 * s, 0.32 * s, 0.48, 0.53, -0.3 * s, 0.4 * s, six(TILE.rb_red));
      for (let i = 0; i < 6; i++) { const r = (0.27 - i * 0.034) * s, y0 = 0.53 + i * 0.05; H(-r, r, y0, y0 + 0.05, -r, r, six(TILE['rb_rain' + i])); }
      H(-0.06 * s, 0.06 * s, 0.83, 0.95, -0.06 * s, 0.06 * s, six(Wt));
    } else if (R.hat === 'mahkota') {
      H(-0.27 * s, 0.27 * s, 0.48, 0.58, -0.26 * s, 0.26 * s, six(Gd));
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) H(x * 0.27 * s - (x > 0 ? 0.07 : 0), x * 0.27 * s + (x < 0 ? 0.07 : 0), 0.58, 0.72, z * 0.26 * s - (z > 0 ? 0.07 : 0), z * 0.26 * s + (z < 0 ? 0.07 : 0), six(Gd));
      H(-0.04, 0.04, 0.58, 0.78, 0.26 * s - 0.07, 0.26 * s, six(Gd));
      H(-0.045, 0.045, 0.5, 0.56, 0.26 * s, 0.26 * s + 0.02, six(Rd), true);
    } else if (R.hat === 'antena') {
      H(-0.025, 0.025, 0.48, 0.78, -0.025, 0.025, six(M));
      H(-0.065, 0.065, 0.76, 0.9, -0.065, 0.065, six(Rd), true);
    } else if (R.hat === 'keledar') {
      H(-0.29 * s, 0.29 * s, 0.42, 0.62, -0.28 * s, 0.28 * s, six(C('arm')));
      H(-0.035, 0.035, 0.62, 0.72, -0.22 * s, 0.24 * s, six(Wt));
    } else if (R.hat === 'tanduk') {
      for (const sx of [-1, 1]) {
        const bx = (a, b, y0, y1, w) => H(Math.min(sx * a, sx * b) * s, Math.max(sx * a, sx * b) * s, y0, y1, -w, w, six(Wt));
        bx(0.13, 0.22, 0.48, 0.6, 0.05); bx(0.19, 0.27, 0.58, 0.7, 0.045); bx(0.24, 0.31, 0.68, 0.8, 0.035);
      }
    }
    return out;
  },

  // Lukis watak dalam dunia 3D (dipanggil dari Mobs.drawPlayer)
  draw3D(buf, R, at, base, yaw, pose, fl, s) {
    for (const q of this.parts(R, s)) {
      const g = q.grp, pitch = g === 'legL' ? pose.walk : g === 'legR' ? -pose.walk : g === 'armR' ? pose.rArm : g === 'armL' ? pose.lArm : g === 'head' ? pose.hp : 0;
      const org = g === 'body' ? base : at(q.px, q.py);
      drawBox(buf, org, yaw, pitch, q.x0, q.x1, q.y0, q.y1, q.z0, q.z1, q.tiles, q.bright ? 0 : fl, q.bright);
    }
  },

  // ---------- Gambar pratonton 2D (pandangan serong dari depan) ----------
  drawPreview(cv, R) {
    const g = cv.getContext('2d'), W = cv.width, Hh = cv.height;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W, Hh);
    const bgr = g.createRadialGradient(W / 2, Hh * 0.55, 10, W / 2, Hh * 0.55, W * 0.75);
    bgr.addColorStop(0, '#fffbe6'); bgr.addColorStop(1, '#cfe6ff');
    g.fillStyle = bgr; g.fillRect(0, 0, W, Hh);
    g.fillStyle = 'rgba(40,60,90,0.18)';
    g.beginPath(); g.ellipse(W / 2 + 6, Hh - 22, W * 0.26, 10, 0, 0, Math.PI * 2); g.fill();
    const atlas = typeof ATLAS_CANVAS !== 'undefined' && ATLAS_CANVAS ? ATLAS_CANVAS : buildAtlas();
    const k = Math.min(W / 1.25, (Hh - 30) / 2.45), ox = W / 2 - 6, oy = Hh - 22, KX = 0.42, KY = 0.3;
    const P = (x, y, z) => [ox + (x - z * KX) * k, oy - (y - z * KY) * k];
    g.imageSmoothingEnabled = false;
    const face = (O, U, V, tileIdx, shade) => {
      const [a, b] = P(...O), [c, d] = P(...U), [e, f] = P(...V);
      g.setTransform((c - a) / 16, (d - b) / 16, (e - a) / 16, (f - b) / 16, a, b);
      const sx = (tileIdx % ATLAS_COLS) * TILE_SIZE, sy = Math.floor(tileIdx / ATLAS_COLS) * TILE_SIZE;
      g.drawImage(atlas, sx, sy, 16, 16, -0.02, -0.02, 16.04, 16.04);
      if (shade) { g.fillStyle = shade; g.fillRect(0, 0, 16, 16); }
      g.strokeStyle = 'rgba(20,24,40,0.35)'; g.lineWidth = 16 / Math.max(8, Math.hypot(c - a, d - b)); g.strokeRect(0, 0, 16, 16);
      g.setTransform(1, 0, 0, 1, 0, 0);
    };
    const parts = this.parts(R, 0.9).map(q => {
      const X0 = q.px + q.x0, X1 = q.px + q.x1, Y0 = q.py + q.y0, Y1 = q.py + q.y1;
      const zc = (q.z0 + q.z1) / 2;
      return Object.assign({}, q, { X0, X1, Y0, Y1, zc, key: zc * 10 + (X0 + X1) / 2 * 0.5 + (Y0 + Y1) / 2 * 0.2 });
    }).sort((a, b) => (a.hat - b.hat) || (a.hat ? (a.Y0 - b.Y0) || (a.zc - b.zc) : a.key - b.key));
    for (const q of parts) {
      const { X0, X1, Y0, Y1, z0, z1, tiles } = q;
      face([X1, Y1, z1], [X1, Y1, z0], [X1, Y0, z1], tiles[0], q.bright ? null : 'rgba(0,0,0,0.28)');
      face([X0, Y1, z0], [X1, Y1, z0], [X0, Y1, z1], tiles[2], q.bright ? null : 'rgba(255,255,255,0.12)');
      face([X0, Y1, z1], [X1, Y1, z1], [X0, Y0, z1], tiles[4], null);
    }
  },

  // ---------- Panel Bina Robot ----------
  init() {
    $('rb-random').onclick = () => { Sound.play('click'); this.randomize(); };
    $('rb-cancel').onclick = () => { Game.closeOverlay(); };
    $('rb-save').onclick = () => this.save();
    const nm = $('rb-name');
    nm.addEventListener('input', () => { this.draft.name = nm.value.replace(/[<>]/g, '').slice(0, 18); });
    nm.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') nm.blur(); });
    const fire = e => { e.stopPropagation(); };
    const btn = $('btn-robot');
    btn.addEventListener('touchstart', e => { e.preventDefault(); fire(e); Sound.unlock(); Game.openRobot(); }, { passive: false });
    btn.addEventListener('mousedown', e => { e.preventDefault(); fire(e); Game.openRobot(); });
    btn.addEventListener('click', fire);
  },

  open() {
    const s = Game.settings;
    this.draft = this.clean(s.robot);
    $('rb-name').value = this.draft.name;
    $('rb-name').placeholder = t('rbDefaultName');
    this.renderOpts();
    this.refresh();
  },

  renderOpts() {
    const box = $('rb-opts');
    box.innerHTML = '';
    const row = (labelKey, inner) => {
      const r = document.createElement('div'); r.className = 'rb-row';
      const l = document.createElement('div'); l.className = 'rb-label'; l.textContent = t(labelKey);
      r.appendChild(l); r.appendChild(inner); box.appendChild(r);
    };
    for (const k of this.COLOR_KEYS) {
      const w = document.createElement('div'); w.className = 'rb-swatches';
      RBC_COLORS.forEach((c, i) => {
        const b = document.createElement('button');
        b.className = 'rb-sw'; b.dataset.k = k; b.dataset.v = i;
        b.style.background = `rgb(${c[0]},${c[1]},${c[2]})`;
        b.setAttribute('aria-label', t('rbColor') + ' ' + (i + 1));
        b.onclick = () => { Sound.play('click'); this.draft[k] = i; this.refresh(); };
        w.appendChild(b);
      });
      row('rb_' + k, w);
    }
    for (const [k, list] of [['hat', this.HATS], ['face', this.FACES], ['chest', this.CHESTS]]) {
      const w = document.createElement('div'); w.className = 'seg rb-seg';
      for (const v of list) {
        const b = document.createElement('button');
        b.dataset.k = k; b.dataset.v = v;
        b.textContent = this.ICON[v] + ' ' + t('rbo_' + v);
        b.onclick = () => { Sound.play('click'); this.draft[k] = v; this.refresh(); };
        w.appendChild(b);
      }
      row('rb_' + k, w);
    }
  },

  refresh() {
    const d = this.draft;
    for (const b of $('rb-opts').querySelectorAll('button')) {
      const k = b.dataset.k, v = b.dataset.v;
      b.classList.toggle('on', String(d[k]) === v);
    }
    this.drawPreview($('rb-canvas'), d);
  },

  randomize() {
    const n = RBC_COLORS.length, pick = a => a[Math.floor(Math.random() * a.length)];
    const d = this.draft;
    for (const k of this.COLOR_KEYS) d[k] = Math.floor(Math.random() * n);
    if (d.head === d.body && Math.random() < 0.5) d.head = (d.head + 3) % n;
    d.hat = pick(this.HATS); d.face = pick(this.FACES); d.chest = pick(this.CHESTS);
    this.refresh();
  },

  save() {
    Sound.play('click');
    const s = Game.settings;
    this.draft.name = $('rb-name').value;
    s.robot = this.clean(this.draft);
    s.skin = 'custom';
    let view = false;
    if (!s.cam) { s.cam = 1; view = true; }
    saveSettings(s);
    Game.closeOverlay();
    UI.toast(t('rbSaved', { n: this.nameOf(s.robot) }) + (view ? ' ' + t('rbViewHint') : ''), 4200);
  },
};
