'use strict';
// 🛠️ BINA ROBOT — pemain bina robot sendiri: kepala (robot / 🧟 Zombie SWAT), warna, topi, muka, dada,
// saiz (sampai 🏔️ SUPER GERGASI), ⚡ kuasa + ⭐ SUPER, dan 🔄 kenderaan. Robot itu jadi watak pemain dalam Dunia Payad.

const RobotBuild = {
  HEADS: ['zswat', 'robot'],
  SIZES: ['super', 'gergasi', 'biasa'],
  SIZE_K: { biasa: 1, gergasi: 2, super: 3.2 },
  HATS: ['antena', 'pelangi', 'mahkota', 'keledar', 'tanduk', 'tiada'],
  FACES: ['senyum', 'gembira', 'garang', 'visor', 'satumata'],
  CHESTS: ['teras', 'bintang', 'kilat', 'hati', 'tiada'],
  POWERS: ['zombie', 'api', 'halilintar', 'ais'],
  VEHS: ['monster', 'sport', 'jet'],
  ICON: {
    zombie: '🧟', zswat: '🧟', robot: '🤖', halilintar: '⚡', super: '🏔️', gergasi: '🗿', biasa: '🧍',
    antena: '📡', pelangi: '🌈', mahkota: '👑', keledar: '⛑️', tanduk: '🐂', tiada: '🚫',
    senyum: '🙂', gembira: '😄', garang: '😠', visor: '🥽', satumata: '👁️',
    teras: '🔴', bintang: '⭐', kilat: '⚡', hati: '💗',
    api: '🔥', ais: '❄️', monster: '🛻', sport: '🏎️', jet: '✈️',
  },
  SPEED: { monster: 2.0, sport: 2.6, jet: 1.6 },
  COLOR_KEYS: ['head', 'body', 'arm', 'leg'],
  DEFAULT: { headType: 'zswat', size: 'super', head: 3, body: 3, arm: 10, leg: 10, hat: 'tiada', face: 'senyum', chest: 'teras', power: 'zombie', veh: 'monster', name: '' },

  draft: null,
  tab: 'rupa',
  previewVeh: false,
  // keadaan semasa bermain
  cool: 0, superE: 0, inVeh: false, jetFly: false, fx: [], seq: null, hudKey: '',

  // Bersihkan data robot (dari simpanan) supaya sentiasa sah
  clean(r) {
    const d = Object.assign({}, this.DEFAULT, r || {});
    const n = RBC_COLORS.length;
    for (const k of this.COLOR_KEYS) d[k] = Math.max(0, Math.min(n - 1, d[k] | 0));
    for (const [k, list] of [['headType', this.HEADS], ['size', this.SIZES], ['hat', this.HATS], ['face', this.FACES], ['chest', this.CHESTS], ['power', this.POWERS], ['veh', this.VEHS]]) {
      if (!list.includes(d[k])) d[k] = this.DEFAULT[k];
    }
    d.name = String(d.name || '').replace(/[<>]/g, '').slice(0, 18);
    return d;
  },
  nameOf(r) { return (r && r.name && r.name.trim()) ? r.name.trim().toUpperCase() : t('rbDefaultName'); },
  sizeK(R) { return this.SIZE_K[R && R.size] || 1; },

  // ---------- Bentuk robot (kotak-kotak, saiz asas), dikongsi oleh model 3D & gambar pratonton ----------
  // grp: kumpulan yang bergerak bersama (kaki / badan / tangan / kepala), px/py: titik pusing kumpulan
  parts(R) {
    const s = 0.9;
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
      add(g, lx, 1.45 * s, -h - 0.025, h + 0.025, -0.78 * s, -0.58 * s, -h - 0.025, h + 0.025, six(R.headType === 'zswat' ? TILE.zombie_skin : M));
      add(g, lx, 1.45 * s, -h - 0.03, h + 0.03, -0.08 * s, 0.06 * s, -h - 0.03, h + 0.03, six(C('body')));
    }
    // kepala
    const H = (x0, x1, y0, y1, z0, z1, tiles, bright) => add('head', 0, 1.5 * s, x0, x1, y0 * s, y1 * s, z0, z1, tiles, bright);
    let top = 0.48;
    if (R.headType === 'zswat') {
      // 🧟 Zombie SWAT: kepala zombie hijau + topi keledar SWAT
      const Z = TILE.zombie_skin, N = TILE.rbz_helmet;
      H(-0.26 * s, 0.26 * s, 0, 0.48, -0.25 * s, 0.25 * s, [Z, Z, Z, Z, TILE.rbz_face, Z]);
      H(-0.29 * s, 0.29 * s, 0.38, 0.62, -0.28 * s, 0.28 * s, six(N));
      H(-0.3 * s, 0.3 * s, 0.36, 0.4, 0.12 * s, 0.42 * s, six(N));
      H(-0.2 * s, 0, 0.42, 0.58, 0.28 * s, 0.28 * s + 0.02, front(N, TILE.rbz_sw));
      H(0, 0.2 * s, 0.42, 0.58, 0.28 * s, 0.28 * s + 0.02, front(N, TILE.rbz_at));
      top = 0.62;
    } else {
      H(-0.26 * s, 0.26 * s, 0, 0.48, -0.25 * s, 0.25 * s, six(C('head')));
      H(-0.2 * s, 0.2 * s, 0.07, 0.41, 0.25 * s, 0.25 * s + 0.025, front(K, TILE['rbf_' + R.face]));
    }
    H(0.26 * s, 0.26 * s + 0.05, 0.17, 0.31, -0.06, 0.06, six(M));
    H(-0.26 * s - 0.05, -0.26 * s, 0.17, 0.31, -0.06, 0.06, six(M));
    // topi (di atas kepala / topi keledar SWAT)
    hat = true;
    const o = top - 0.48, T = (x0, x1, y0, y1, z0, z1, tiles, bright) => H(x0, x1, y0 + o, y1 + o, z0, z1, tiles, bright);
    if (R.hat === 'pelangi') {
      T(-0.32 * s, 0.32 * s, 0.48, 0.53, -0.3 * s, 0.4 * s, six(TILE.rb_red));
      for (let i = 0; i < 6; i++) { const r = (0.27 - i * 0.034) * s, y0 = 0.53 + i * 0.05; T(-r, r, y0, y0 + 0.05, -r, r, six(TILE['rb_rain' + i])); }
      T(-0.06 * s, 0.06 * s, 0.83, 0.95, -0.06 * s, 0.06 * s, six(Wt));
    } else if (R.hat === 'mahkota') {
      T(-0.27 * s, 0.27 * s, 0.48, 0.58, -0.26 * s, 0.26 * s, six(Gd));
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) T(x * 0.27 * s - (x > 0 ? 0.07 : 0), x * 0.27 * s + (x < 0 ? 0.07 : 0), 0.58, 0.72, z * 0.26 * s - (z > 0 ? 0.07 : 0), z * 0.26 * s + (z < 0 ? 0.07 : 0), six(Gd));
      T(-0.04, 0.04, 0.58, 0.78, 0.26 * s - 0.07, 0.26 * s, six(Gd));
      T(-0.045, 0.045, 0.5, 0.56, 0.26 * s, 0.26 * s + 0.02, six(Rd), true);
    } else if (R.hat === 'antena') {
      T(-0.025, 0.025, 0.48, 0.78, -0.025, 0.025, six(M));
      T(-0.065, 0.065, 0.76, 0.9, -0.065, 0.065, six(Rd), true);
    } else if (R.hat === 'keledar') {
      T(-0.29 * s, 0.29 * s, 0.42, 0.62, -0.28 * s, 0.28 * s, six(C('arm')));
      T(-0.035, 0.035, 0.62, 0.72, -0.22 * s, 0.24 * s, six(Wt));
    } else if (R.hat === 'tanduk') {
      for (const sx of [-1, 1]) {
        const bx = (a, b, y0, y1, w) => T(Math.min(sx * a, sx * b) * s, Math.max(sx * a, sx * b) * s, y0, y1, -w, w, six(Wt));
        bx(0.13, 0.22, 0.48, 0.6, 0.05); bx(0.19, 0.27, 0.58, 0.7, 0.045); bx(0.24, 0.31, 0.68, 0.8, 0.035);
      }
    }
    return out;
  },

  // ---------- 🔄 Kenderaan robot (saiz asas; depan = +z) ----------
  vehParts(R) {
    const Bd = TILE['rbc' + R.body], Ac = TILE['rbc' + R.arm], M = TILE.rbc9, K = TILE.rbc10, G = TILE.rbv_glass, L = TILE.rbv_light;
    const Wh = TILE.rbv_wheel, Tr = TILE.rbv_tread, wheel = [Wh, Wh, Tr, Tr, Tr, Tr];
    const six = x => [x, x, x, x, x, x], out = [];
    const add = (x0, x1, y0, y1, z0, z1, tiles, bright) => out.push({ grp: 'veh', px: 0, py: 0, x0, x1, y0, y1, z0, z1, tiles, bright, hat: false });
    if (R.veh === 'monster') {
      for (const sx of [-1, 1]) for (const z of [-0.62, 0.62]) add(sx > 0 ? 0.42 : -0.7, sx > 0 ? 0.7 : -0.42, 0, 0.72, z - 0.36, z + 0.36, wheel);
      add(-0.42, 0.42, 0.46, 0.62, -0.8, 0.8, six(M));
      add(-0.5, 0.5, 0.62, 1.1, -0.95, 0.98, six(Bd));
      add(-0.36, 0.36, 0.68, 0.98, 0.98, 1.01, [K, K, K, K, TILE.rbv_grille, K]);
      for (const sx of [-1, 1]) add(sx > 0 ? 0.37 : -0.47, sx > 0 ? 0.47 : -0.37, 0.88, 1.0, 0.98, 1.02, six(L), true);
      add(-0.43, 0.43, 1.1, 1.55, -0.62, 0.35, [G, G, Bd, Bd, G, G]);
      add(-0.32, 0, 1.55, 1.63, -0.25, 0.05, six(TILE.rb_red), true);
      add(0, 0.32, 1.55, 1.63, -0.25, 0.05, six(TILE.rbv_blue), true);
      add(-0.5, 0.5, 1.1, 1.18, -0.95, -0.66, six(Ac));
      const SW = TILE.rbz_sw, AT = TILE.rbz_at, N = TILE.rbz_helmet;
      add(0.5, 0.53, 0.72, 0.98, 0, 0.32, [SW, N, N, N, N, N]); add(0.5, 0.53, 0.72, 0.98, -0.32, 0, [AT, N, N, N, N, N]);
      add(-0.53, -0.5, 0.72, 0.98, -0.32, 0, [N, SW, N, N, N, N]); add(-0.53, -0.5, 0.72, 0.98, 0, 0.32, [N, AT, N, N, N, N]);
    } else if (R.veh === 'sport') {
      for (const sx of [-1, 1]) for (const z of [-0.62, 0.66]) add(sx > 0 ? 0.36 : -0.56, sx > 0 ? 0.56 : -0.36, 0, 0.42, z - 0.22, z + 0.22, wheel);
      add(-0.48, 0.48, 0.16, 0.48, -1.0, 1.08, six(Bd));
      add(-0.08, 0.08, 0.48, 0.5, -1.0, 1.08, six(Ac));
      add(-0.36, 0.36, 0.48, 0.78, -0.45, 0.3, [G, G, Bd, Bd, G, G]);
      add(-0.48, 0.48, 0.7, 0.77, -1.02, -0.82, six(Ac));
      for (const sx of [-1, 1]) add(sx * 0.3 - 0.03, sx * 0.3 + 0.03, 0.48, 0.7, -0.94, -0.88, six(K));
      for (const sx of [-1, 1]) add(sx > 0 ? 0.26 : -0.44, sx > 0 ? 0.44 : -0.26, 0.3, 0.4, 1.08, 1.11, six(L), true);
      for (const sx of [-1, 1]) add(sx > 0 ? 0.18 : -0.3, sx > 0 ? 0.3 : -0.18, 0.22, 0.32, -1.04, -1.0, six(TILE.fireball), true);
    } else {
      // ✈️ jet terbang
      add(-0.3, 0.3, 0.5, 0.95, -1.3, 1.2, six(Bd));
      add(-0.2, 0.2, 0.58, 0.86, 1.2, 1.55, six(Ac));
      add(-0.2, 0.2, 0.95, 1.14, 0.15, 0.8, six(G));
      add(-1.45, 1.45, 0.66, 0.76, -0.45, 0.3, six(Ac));
      for (const sx of [-1, 1]) add(sx * 1.2 - 0.12, sx * 1.2 + 0.12, 0.6, 0.82, -0.2, 0.18, six(M));
      add(-0.04, 0.04, 0.95, 1.6, -1.3, -0.88, six(Ac));
      add(-0.62, 0.62, 0.76, 0.83, -1.3, -1.02, six(Ac));
      for (const sx of [-1, 1]) add(sx > 0 ? 0.04 : -0.24, sx > 0 ? 0.24 : -0.04, 0.6, 0.84, -1.42, -1.3, six(TILE.fireball), true);
    }
    return out;
  },

  // Lukis watak dalam dunia 3D (dipanggil dari Mobs.drawPlayer)
  draw3D(buf, P, at, base, yaw, pose, fl) {
    const R = P.rob, k = this.sizeK(R), veh = P.inVeh;
    const kk = veh ? k * 0.8 : k, lift = veh && R.veh === 'jet' ? 0.3 * kk : 0;
    const list = veh ? this.vehParts(R) : this.parts(R);
    for (const q of list) {
      const g = q.grp, pitch = g === 'legL' ? pose.walk : g === 'legR' ? -pose.walk : g === 'armR' ? pose.rArm : g === 'armL' ? pose.lArm : g === 'head' ? pose.hp : 0;
      const org = (g === 'body' || g === 'veh') ? [base[0], base[1] + lift, base[2]] : at(q.px * kk, q.py * kk);
      drawBox(buf, org, yaw, pitch, q.x0 * kk, q.x1 * kk, q.y0 * kk, q.y1 * kk, q.z0 * kk, q.z1 * kk, q.tiles, q.bright ? 0 : fl, q.bright);
    }
  },

  // ---------- Gambar pratonton 2D (pandangan serong dari depan, saiz dimuatkan dalam kanvas) ----------
  drawPreview(cv, R) {
    const g = cv.getContext('2d'), W = cv.width, Hh = cv.height;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W, Hh);
    const bgr = g.createRadialGradient(W / 2, Hh * 0.55, 10, W / 2, Hh * 0.55, W * 0.75);
    bgr.addColorStop(0, '#fffbe6'); bgr.addColorStop(1, '#cfe6ff');
    g.fillStyle = bgr; g.fillRect(0, 0, W, Hh);
    const atlas = typeof ATLAS_CANVAS !== 'undefined' && ATLAS_CANVAS ? ATLAS_CANVAS : buildAtlas();
    const veh = this.previewVeh, KX = veh ? 0.62 : 0.42, KY = veh ? 0.34 : 0.3;
    const parts = (veh ? this.vehParts(R) : this.parts(R)).map(q => {
      const X0 = q.px + q.x0, X1 = q.px + q.x1, Y0 = q.py + q.y0, Y1 = q.py + q.y1, zc = (q.z0 + q.z1) / 2;
      return Object.assign({}, q, { X0, X1, Y0, Y1, zc, key: zc * 10 + (X0 + X1) / 2 * 0.5 + (Y0 + Y1) / 2 * 0.2 });
    });
    // muatkan ke dalam kanvas
    let mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9;
    for (const q of parts) for (const z of [q.z0, q.z1]) for (const x of [q.X0, q.X1]) for (const y of [q.Y0, q.Y1]) {
      const sx = x - z * KX, sy = y - z * KY;
      mnx = Math.min(mnx, sx); mxx = Math.max(mxx, sx); mny = Math.min(mny, sy); mxy = Math.max(mxy, sy);
    }
    const pad = 18, k = Math.min((W - pad * 2) / (mxx - mnx), (Hh - pad * 2 - 14) / (mxy - mny));
    const ox = W / 2 - (mnx + mxx) / 2 * k, oy = Hh - pad - 10 + mny * k;
    g.fillStyle = 'rgba(40,60,90,0.18)';
    g.beginPath(); g.ellipse(W / 2, Hh - pad - 6, W * 0.3, 9, 0, 0, Math.PI * 2); g.fill();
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
    parts.sort((a, b) => (a.hat - b.hat) || (a.hat ? (a.Y0 - b.Y0) || (a.zc - b.zc) : a.key - b.key));
    for (const q of parts) {
      const { X0, X1, Y0, Y1, z0, z1, tiles } = q;
      face([X1, Y1, z1], [X1, Y1, z0], [X1, Y0, z1], tiles[0], q.bright ? null : 'rgba(0,0,0,0.28)');
      face([X0, Y1, z0], [X1, Y1, z0], [X0, Y1, z1], tiles[2], q.bright ? null : 'rgba(255,255,255,0.12)');
      face([X0, Y1, z1], [X1, Y1, z1], [X0, Y0, z1], tiles[4], null);
    }
    // label saiz / kenderaan
    g.font = 'bold 14px "Trebuchet MS", sans-serif'; g.textAlign = 'center';
    const lbl = veh ? this.ICON[R.veh] + ' ' + t('rbo_' + R.veh) : this.ICON[R.size] + ' ' + t('rbo_' + R.size);
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(W / 2 - 80, 6, 160, 22);
    g.fillStyle = '#3a5ba0'; g.fillText(lbl, W / 2, 22);
  },

  // ---------- Panel Bina Robot ----------
  init() {
    $('rb-random').onclick = () => { Sound.play('click'); this.randomize(); };
    $('rb-cancel').onclick = () => { Game.closeOverlay(); };
    $('rb-save').onclick = () => this.save();
    if (typeof enableTouchScroll === 'function') enableTouchScroll($('rb-opts')); // skrol pilihan dengan jari
    const nm = $('rb-name');
    nm.addEventListener('input', () => { this.draft.name = nm.value.replace(/[<>]/g, '').slice(0, 18); });
    nm.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') nm.blur(); });
    const tap = (id, fn) => {
      const b = $(id);
      b.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); Sound.unlock(); fn(); }, { passive: false });
      b.addEventListener('mousedown', e => { e.preventDefault(); e.stopPropagation(); fn(); });
      b.addEventListener('click', e => e.stopPropagation());
    };
    tap('btn-robot', () => Game.openRobot());
    tap('btn-pw', () => this.usePower(Game));
    tap('btn-super', () => this.useSuper(Game));
    tap('btn-veh', () => this.toggleVeh(Game));
    for (const b of $('rb-tabs').children) b.onclick = () => { Sound.play('click'); this.tab = b.dataset.tab; this.renderOpts(); this.refresh(); };
  },

  open() {
    const s = Game.settings;
    this.draft = this.clean(s.robot);
    this.previewVeh = false;
    $('rb-name').value = this.draft.name;
    $('rb-name').placeholder = t('rbDefaultName');
    this.renderOpts();
    this.refresh();
  },

  renderOpts() {
    const box = $('rb-opts');
    box.innerHTML = '';
    for (const b of $('rb-tabs').children) b.classList.toggle('on', b.dataset.tab === this.tab);
    const row = (labelKey, inner) => {
      const r = document.createElement('div'); r.className = 'rb-row';
      const l = document.createElement('div'); l.className = 'rb-label'; l.textContent = t(labelKey);
      r.appendChild(l); r.appendChild(inner); box.appendChild(r);
    };
    const seg = (k, list, big) => {
      const w = document.createElement('div'); w.className = 'seg rb-seg' + (big ? ' rb-big' : '');
      for (const v of list) {
        const b = document.createElement('button');
        b.dataset.k = k; b.dataset.v = v;
        b.textContent = this.ICON[v] + ' ' + t('rbo_' + v);
        if (big) { const sm = document.createElement('small'); sm.textContent = t('rbd_' + v); b.appendChild(sm); }
        b.onclick = () => {
          Sound.play('click'); this.draft[k] = v;
          this.previewVeh = k === 'veh';
          if (k === 'headType') { this.renderOpts(); }
          this.refresh();
        };
        w.appendChild(b);
      }
      return w;
    };
    if (this.tab === 'rupa') {
      row('rb_headType', seg('headType', this.HEADS));
      for (const k of this.COLOR_KEYS) {
        if (k === 'head' && this.draft.headType === 'zswat') continue;
        const w = document.createElement('div'); w.className = 'rb-swatches';
        RBC_COLORS.forEach((c, i) => {
          const b = document.createElement('button');
          b.className = 'rb-sw'; b.dataset.k = k; b.dataset.v = i;
          b.style.background = `rgb(${c[0]},${c[1]},${c[2]})`;
          b.setAttribute('aria-label', t('rbColor') + ' ' + (i + 1));
          b.onclick = () => { Sound.play('click'); this.draft[k] = i; this.previewVeh = false; this.refresh(); };
          w.appendChild(b);
        });
        row('rb_' + k, w);
      }
      row('rb_hat', seg('hat', this.HATS));
      if (this.draft.headType !== 'zswat') row('rb_face', seg('face', this.FACES));
      row('rb_chest', seg('chest', this.CHESTS));
    } else {
      row('rb_size', seg('size', this.SIZES));
      row('rb_power', seg('power', this.POWERS, true));
      row('rb_veh', seg('veh', this.VEHS));
      const note = document.createElement('div'); note.className = 'rb-note';
      note.textContent = t(Game.touchMode ? 'rbHowTouch' : 'rbHowKeys');
      box.appendChild(note);
    }
  },

  refresh() {
    const d = this.draft;
    for (const b of $('rb-opts').querySelectorAll('button')) {
      const k = b.dataset.k, v = b.dataset.v;
      if (k) b.classList.toggle('on', String(d[k]) === v);
    }
    this.drawPreview($('rb-canvas'), d);
  },

  randomize() {
    const n = RBC_COLORS.length, pick = a => a[Math.floor(Math.random() * a.length)];
    const d = this.draft;
    for (const k of this.COLOR_KEYS) d[k] = Math.floor(Math.random() * n);
    if (d.head === d.body && Math.random() < 0.5) d.head = (d.head + 3) % n;
    d.headType = pick(this.HEADS); d.hat = pick(this.HATS); d.face = pick(this.FACES); d.chest = pick(this.CHESTS);
    d.power = pick(this.POWERS); d.veh = pick(this.VEHS);
    this.previewVeh = false;
    this.renderOpts();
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
    if (this.inVeh) this.exitVeh(Game, true);
    Game.closeOverlay();
    UI.toast(t('rbSaved', { n: this.nameOf(s.robot) }) + (view ? ' ' + t('rbViewHint') : ''), 4200);
  },

  // ================= ⚡ KUASA, ⭐ SUPER & 🔄 KENDERAAN (semasa bermain) =================
  active(game) { return game.skinNow() === 'custom' && !!game.robotNow; },
  R(game) { return game.robotNow; },

  targets(game, r, n) {
    const p = game.player, out = [];
    for (const m of Mobs.list) {
      if (m.dead) continue;
      const dx = m.x - p.x, dz = m.z - p.z, d = Math.hypot(dx, dz);
      if (d <= r && Math.abs(m.y - p.y) < 12) out.push([d, m]);
    }
    out.sort((a, b) => a[0] - b[0]);
    return out.slice(0, n || 99).map(a => a[1]);
  },
  hitMob(game, m, dmg, extra) {
    if (!m || m.dead) return;
    const p = game.player;
    Mobs.hit(m, dmg, (m.x - p.x) || 0.01, m.z - p.z, game);
    if (!m.dead && extra) {
      const T = MOB_TYPES[m.type];
      if (extra.burn && m.type !== 'dragon') m.burnT = extra.burn;
      if (extra.freeze && !T.boss && m.type !== 'snowling') m.freezeT = extra.freeze;
      if (extra.stun) m.stun = Math.max(m.stun || 0, extra.stun);
    }
    this.superE = Math.min(100, this.superE + 6);
  },
  // titik di hadapan pemain (untuk kesan bila tiada raksasa)
  ahead(game, d) {
    const p = game.player, sy = Math.sin(p.yaw), cy = Math.cos(p.yaw);
    const x = p.x - sy * d, z = p.z - cy * d;
    return { x, z, y: this.groundY(game, x, p.y, z) };
  },
  groundY(game, x, y, z) {
    const w = game.world, bx = Math.floor(x), bz = Math.floor(z);
    let by = Math.floor(y) + 2;
    for (let i = 0; i < 12 && by > 1 && !BK_SOLID[w.get(bx, by - 1, bz)]; i++) by--;
    return by;
  },
  bolt(x, y, z, big) {
    const segs = [], n = 5, top = y + (big ? 22 : 16);
    let cx = x, cz = z;
    for (let i = 0; i < n; i++) {
      const y1 = top - (top - y) * i / n, y0 = top - (top - y) * (i + 1) / n;
      const nx = i === n - 1 ? x : x + (Math.random() - 0.5) * 1.6, nz = i === n - 1 ? z : z + (Math.random() - 0.5) * 1.6;
      segs.push([cx, cz, nx, nz, y0, y1]); cx = nx; cz = nz;
    }
    this.fx.push({ t: 'bolt', segs, age: 0, life: 0.35, w: big ? 0.22 : 0.14 });
    Mobs.burst(x, y + 0.3, z, TILE.star_proj, 10, 5);
  },
  hand(game, x, z, m, dmg, k, delay) {
    const y = m ? m.y : this.groundY(game, x, game.player.y, z);
    this.fx.push({ t: 'hand', x, y, z, age: -(delay || 0), life: 1.0, k: k || 1, m, dmg, done: !m });
  },

  usePower(game) {
    if (game.state !== 'playing' || !this.active(game) || this.cool > 0) return;
    const R = this.R(game), p = game.player;
    if (this.inVeh) this.exitVeh(game);
    this.cool = 0.55;
    game.swingT = 0.25;
    if (R.power === 'api') {
      const d = p.lookDir();
      for (const off of [-0.08, 0, 0.08]) {
        const c = Math.cos(off), s = Math.sin(off), vx = d[0] * c - d[2] * s, vz = d[0] * s + d[2] * c;
        Mobs.shots.push({ x: p.x + vx * 0.6, y: p.eyeY() - 0.2 + d[1] * 0.6, z: p.z + vz * 0.6, vx: vx * 22, vy: d[1] * 22, vz: vz * 22, life: 1.4, dmg: 5, spin: 0, tile: TILE.fireball, burn: 3, rb: true });
      }
      Sound.play('fire');
    } else if (R.power === 'halilintar') {
      const ts = this.targets(game, 18, 3);
      if (!ts.length) { const a = this.ahead(game, 6); this.bolt(a.x, a.y, a.z); }
      for (const m of ts) { this.bolt(m.x, m.y, m.z); this.hitMob(game, m, 7, { stun: 0.8 }); }
      Sound.play('thunder');
    } else if (R.power === 'ais') {
      const d = p.lookDir();
      for (const off of [-0.3, -0.15, 0, 0.15, 0.3]) {
        const c = Math.cos(off), s = Math.sin(off), vx = d[0] * c - d[2] * s, vz = d[0] * s + d[2] * c;
        Mobs.shots.push({ x: p.x + vx * 0.6, y: p.eyeY() - 0.2 + d[1] * 0.6, z: p.z + vz * 0.6, vx: vx * 20, vy: d[1] * 20, vz: vz * 20, life: 1.0, dmg: 3, spin: 0, tile: TILE.ice_shard, freeze: 3, rb: true });
      }
      Sound.play('freeze');
    } else {
      // 🧟 Tangan Zombie: tangan robot muncul dari tanah di bawah raksasa terdekat
      const ts = this.targets(game, 16, 3);
      if (!ts.length) { const a = this.ahead(game, 5); this.hand(game, a.x, a.z, null, 0, 1.2); }
      ts.forEach((m, i) => this.hand(game, m.x, m.z, m, 6, 1.2, i * 0.12));
      Sound.play('roar');
    }
  },

  useSuper(game) {
    if (game.state !== 'playing' || !this.active(game)) return;
    if (this.superE < 100) { UI.toast(t('rbSuperWait', { n: Math.floor(this.superE) }), 1400); return; }
    const R = this.R(game), p = game.player;
    if (this.inVeh) this.exitVeh(game);
    this.superE = 0;
    this.seq = { type: R.power, t: 0, n: 0 };
    const fl = $('superflash');
    fl.style.setProperty('--sc', { api: 'rgba(255,120,30,0.55)', halilintar: 'rgba(255,240,120,0.6)', ais: 'rgba(150,220,255,0.6)', zombie: 'rgba(150,255,80,0.5)' }[R.power]);
    fl.classList.remove('show'); void fl.offsetWidth; fl.classList.add('show');
    UI.toast('⭐ SUPER: ' + t('rbs_' + R.power) + '!', 2600);
    Sound.play('boom');
    const ring = (tile, r, n) => {
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2;
        Mobs.parts.push({ x: p.x + Math.cos(a), y: p.y + 0.4, z: p.z + Math.sin(a), vx: Math.cos(a) * r, vy: 1.5 + Math.random(), vz: Math.sin(a) * r, life: 0.9, tile, s: 0.16, glow: true });
      }
    };
    if (R.power === 'api') {
      ring(TILE.fireball, 20, 40); ring(TILE.fireball, 12, 30);
      for (const m of this.targets(game, 20)) this.hitMob(game, m, 14, { burn: 4 });
      Sound.play('fire');
    } else if (R.power === 'ais') {
      ring(TILE.ice_shard, 18, 40); ring(TILE.snow, 10, 30);
      for (let i = 0; i < 30; i++) Mobs.burst(p.x + (Math.random() - 0.5) * 30, p.y + 8 + Math.random() * 6, p.z + (Math.random() - 0.5) * 30, TILE.snow, 2, 2);
      for (const m of this.targets(game, 20)) this.hitMob(game, m, 10, { freeze: 5 });
      Sound.play('freeze');
    } else if (R.power === 'zombie') {
      const ts = this.targets(game, 20);
      ts.forEach((m, i) => this.hand(game, m.x, m.z, m, 12, 1.6, Math.min(0.8, i * 0.06)));
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, r = 4 + (i % 2) * 2.5; this.hand(game, p.x + Math.cos(a) * r, p.z + Math.sin(a) * r, null, 0, 1.4, i * 0.04); }
      ring(TILE.zombie_skin, 14, 30);
      Sound.play('roar');
    }
    // kilat: ribut kilat berturut-turut (lihat tick)
  },

  toggleVeh(game) {
    if (game.state !== 'playing' || !this.active(game)) return;
    if (this.inVeh) this.exitVeh(game); else this.enterVeh(game);
  },
  enterVeh(game) {
    const R = this.R(game), p = game.player;
    this.inVeh = true;
    p.speedMul = this.SPEED[R.veh] || 1.5;
    if (R.veh === 'jet' && !p.flying) { p.flying = true; p.vy = 4; this.jetFly = true; }
    Mobs.burst(p.x, p.y + 1, p.z, TILE.star_proj, 24, 6);
    Sound.play('pop');
    UI.toast('🔄 ' + this.ICON[R.veh] + ' ' + t('rbo_' + R.veh) + '!', 1600);
  },
  exitVeh(game, quiet) {
    const p = game.player;
    this.inVeh = false;
    p.speedMul = 1;
    if (this.jetFly) { p.flying = false; this.jetFly = false; }
    if (!quiet) { Mobs.burst(p.x, p.y + 1, p.z, TILE.star_proj, 20, 5); Sound.play('pop'); }
  },

  tick(dt, game) {
    const on = this.active(game);
    if (!on) {
      if (this.inVeh) this.exitVeh(game, true);
      this.fx.length = 0; this.seq = null;
      this.updateHud(game, false);
      return;
    }
    this.cool = Math.max(0, this.cool - dt);
    this.superE = Math.min(100, this.superE + dt * 5);
    const p = game.player;
    if (this.inVeh) {
      p.speedMul = this.SPEED[this.R(game).veh] || 1.5;
      if (this.R(game).veh === 'jet' && !p.flying) { p.flying = true; this.jetFly = true; }
    }
    // ribut kilat SUPER
    if (this.seq) {
      const S = this.seq; S.t += dt;
      if (S.type === 'halilintar') {
        while (S.n < 12 && S.t >= S.n * 0.14) {
          const ts = this.targets(game, 22);
          if (ts.length) { const m = ts[S.n % ts.length]; this.bolt(m.x, m.y, m.z, true); this.hitMob(game, m, 6, { stun: 1 }); }
          else { const a = Math.random() * Math.PI * 2, r = 3 + Math.random() * 10; this.bolt(p.x + Math.cos(a) * r, p.y, p.z + Math.sin(a) * r, true); }
          if (S.n % 3 === 0) Sound.play('thunder');
          S.n++;
        }
        if (S.n >= 12) this.seq = null;
      } else this.seq = null;
    }
    // kesan: tangan zombie & kilat
    for (const f of this.fx) {
      f.age += dt;
      if (f.t === 'hand') {
        if (f.age > 0 && f.age < 0.15 && Math.random() < 0.6) Mobs.burst(f.x, f.y + 0.1, f.z, TILE.dirt, 2, 3);
        if (!f.done && f.age >= 0.14) {
          f.done = true;
          if (f.m && !f.m.dead) { this.hitMob(game, f.m, f.dmg, { stun: 1.2 }); f.m.vy = 7; }
          Sound.play('hit');
        }
      }
    }
    this.fx = this.fx.filter(f => f.age < f.life);
    this.updateHud(game, game.state === 'playing');
  },

  updateHud(game, show) {
    const bar = $('powerbar');
    const R = show ? this.R(game) : null;
    const key = show ? [R.power, R.veh, this.inVeh ? 1 : 0, Math.floor(this.superE), this.cool > 0 ? 1 : 0].join('|') : 'off';
    if (key === this.hudKey) return;
    this.hudKey = key;
    bar.classList.toggle('hidden', !show);
    if (!show) return;
    $('btn-pw').querySelector('.pi').textContent = this.ICON[R.power];
    $('btn-pw').classList.toggle('cool', this.cool > 0);
    $('btn-veh').querySelector('.pi').textContent = this.inVeh ? '🤖' : this.ICON[R.veh];
    $('btn-veh').classList.toggle('active', this.inVeh);
    const sb = $('btn-super');
    sb.style.setProperty('--e', (this.superE / 100 * 360).toFixed(0) + 'deg');
    sb.classList.toggle('full', this.superE >= 100);
  },

  // Lukis kesan kuasa dalam dunia 3D (dipanggil dari Mobs.build)
  drawFx(buf, rel) {
    for (const f of this.fx) {
      if (f.t === 'bolt') {
        const a = 1 - f.age / f.life;
        if (a <= 0) continue;
        for (const [x0, z0, x1, z1, y0, y1] of f.segs) {
          const w = f.w * (0.6 + a * 0.6), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
          drawBox(buf, rel(mx, y0, mz), 0, 0, -w, w, 0, y1 - y0 + 0.1, -w, w, Array(6).fill(TILE.rbv_light), 0, true);
        }
      } else if (f.t === 'hand' && f.age > 0) {
        const u = f.age < 0.15 ? f.age / 0.15 : f.age > f.life - 0.3 ? Math.max(0, (f.life - f.age) / 0.3) : 1;
        if (u <= 0) continue;
        const k = f.k, Z = TILE.zombie_skin, N = TILE.rbz_helmet, h = 1.5 * k * u, b = rel(f.x, f.y - 0.05, f.z);
        const six = x => [x, x, x, x, x, x];
        drawBox(buf, b, 0, 0, -0.2 * k, 0.2 * k, 0, h, -0.2 * k, 0.2 * k, six(Z), 0);
        if (h > 0.7 * k) drawBox(buf, b, 0, 0, -0.24 * k, 0.24 * k, h * 0.45, h * 0.45 + 0.18 * k, -0.24 * k, 0.24 * k, six(N), 0);
        drawBox(buf, b, 0, 0, -0.28 * k, 0.28 * k, h, h + 0.3 * k, -0.18 * k, 0.18 * k, six(Z), 0);
        for (const fx of [-0.21, -0.07, 0.07, 0.21]) drawBox(buf, b, 0, 0, (fx - 0.055) * k, (fx + 0.055) * k, h + 0.3 * k, h + 0.6 * k, -0.06 * k, 0.06 * k, six(Z), 0);
        drawBox(buf, b, 0, 0, -0.5 * k, 0.5 * k, -0.02, 0.06, -0.5 * k, 0.5 * k, six(TILE.dirt), 0);
      }
    }
  },
};
