'use strict';
// Pengawal utama permainan: keadaan, input, gelung permainan, bangunan siap, simpanan.

const DEFAULT_HOTBAR = [B.GRASS, B.DIRT, B.STONE, B.PLANKS, B.LOG, B.GLASS, B.BRICK, B.LAMP, B.SWORD_WOOD];
const MAX_HEALTH = 20;

const Input = {
  keys: new Set(),
  lookDX: 0, lookDY: 0,
  locked: false, everLocked: false, lockFailed: false,
  mouseL: false, mouseR: false, breakTimer: 0, placeTimer: 0,
  drag: null,
  joy: null,
  look: null,
  btnJump: false, btnDown: false,
  lastSpace: 0,
};

const Game = {
  canvas: null, renderer: null,
  settings: null,
  world: null, player: null,
  state: 'menu',            // menu | loading | playing | paused | inventory | buildings | faint | hafazan
  slot: 0, worldName: '', created: 0, isNew: false,
  hotbar: DEFAULT_HOTBAR.slice(),
  sel: 0,
  target: null,
  touchMode: false,
  coarse: false,
  R: 4,
  time: 0,
  lastSave: 0,
  pausedAt: 0,
  menuAngle: 0,
  menuCenter: null,
  showDebug: false,
  fps: 0,
  suppressPause: false,
  buildMode: null,          // { def, spin, plan } semasa memilih tempat bangunan
  buildJob: null,           // bangunan yang sedang dibina (animasi)
  lastBuild: null,          // untuk butang "buang bangunan tadi"
  ghost: null, ghostRef: null,
  dayTime: 0.05,            // waktu dalam sehari (0..1)
  envNow: null,
  health: MAX_HEALTH, invuln: 0, lastHurt: 0, regenT: 0,
  kills: 0, fainted: false, atkCool: 0, mobTarget: null,
  equip: { armor: false, shield: false },
  tridentOut: false, boomOut: false, dayCount: 0, trophies: 0,
  camMode: 0, swingT: 0, walkPhase: 0,

  init() {
    this.canvas = $('game');
    this.settings = loadSettings();
    // Sekali sahaja: watak robot TOPI ZEK YEAH baharu, jadi mula dengan pandangan belakang supaya robot nampak
    if (!this.settings.robotIntro) {
      this.settings.robotIntro = 1;
      if (this.settings.skin !== 'kid' && !this.settings.cam) this.settings.cam = 1;
      saveSettings(this.settings);
    }
    this.coarse = (window.matchMedia && matchMedia('(pointer: coarse)').matches) || ('ontouchstart' in window && navigator.maxTouchPoints > 0);
    try {
      this.renderer = new Renderer(this.canvas, this.coarse);
    } catch (e) {
      LANG = this.settings.lang === 'en' ? 'en' : 'ms';
      UI.fatal(t('noWebgl'));
      return;
    }
    Hafazan.load();
    this.envNow = DayNight.env(NOON);
    const atlas = buildAtlas();
    this.renderer.setAtlas(atlas);
    buildIcons(atlas);
    UI.init();
    this.applySettings();
    UI.updateHotbar();
    this.bindInput();
    this.startMenuWorld();
    UI.renderSlots();
    UI.show('menu');
    let last = performance.now();
    let fpsAcc = 0, fpsN = 0;
    const frame = now => {
      requestAnimationFrame(frame);
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      fpsAcc += dt; fpsN++;
      if (fpsAcc > 0.5) { this.fps = Math.round(fpsN / fpsAcc); fpsAcc = 0; fpsN = 0; }
      this.frame(dt, now);
    };
    requestAnimationFrame(frame);
  },

  autoJump() { return this.settings.autoJump === null ? this.touchMode : this.settings.autoJump; },
  overlay() { return this.state === 'inventory' || this.state === 'buildings' || this.state === 'robotbuild'; },
  nightOn() { return this.settings.night !== false; },
  monstersOn() { return this.settings.monsters !== false; },
  inWorld() { return this.state === 'playing' || this.overlay(); },

  applySettings() {
    const s = this.settings;
    this.touchMode = s.touch === null ? this.coarse : s.touch;
    this.R = s.dist || (this.coarse ? 4 : 6);
    this.camMode = s.cam || 0;
    Sound.enabled = s.sound;
    saveSettings(s);
    $('touch').classList.toggle('hidden', !this.touchMode || this.overlay());
    $('app').classList.toggle('touchmode', !!this.touchMode);
    $('crosshair').classList.toggle('hidden', this.overlay());
    $('bb-hint').classList.toggle('hidden', this.touchMode);
    $('hearts').classList.toggle('hidden', !this.monstersOn() || this.state === 'menu');
    $('held').classList.toggle('hidden', this.touchMode || this.overlay() || this.camMode > 0);
    UI.updateGear();
    UI.updateHeld();
    UI.updateHearts();
    UI.updateStars();
    Layout.update();
  },

  // Pada tablet/telefon: cuba skrin penuh & kunci ke landskap (Android). Jika tidak boleh,
  // Layout akan memutar paparan sendiri.
  goLandscape() {
    if (!this.touchMode) return;
    try {
      const lock = () => {
        try {
          const p = screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape');
          if (p && p.catch) p.catch(() => {});
        } catch (e) { /* tidak disokong */ }
      };
      const el = document.documentElement;
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (req && !(document.fullscreenElement || document.webkitFullscreenElement)) {
        const p = req.call(el);
        if (p && p.then) p.then(lock, () => {}); else lock();
      } else lock();
    } catch (e) { /* abaikan */ }
  },

  // ---------- Dunia latar belakang menu ----------
  startMenuWorld() {
    this.setWorld(new World({ seed: 20241031, type: 'normal' }));
    const [sx, sz] = this.world.findSpawn();
    this.menuCenter = [sx, sz];
    this.player = null;
  },

  setWorld(w) {
    if (this.world) for (const c of this.world.chunks.values()) this.renderer.freeChunk(c);
    this.world = w;
  },

  // ---------- Slot & mula permainan ----------
  pickSlot(n) {
    this.slot = n;
    const data = Store.loadWorld(n);
    if (data) this.begin(data);
    else UI.show('newworld');
  },

  newWorld(type) {
    Sound.play('click');
    const data = {
      v: 1, name: t('worldN', { n: this.slot }), type,
      seed: (Math.random() * 2147483647) | 0,
      created: Date.now(), updated: Date.now(),
      player: null, hotbar: DEFAULT_HOTBAR.slice(), edits: {},
    };
    this.begin(data);
  },

  begin(data) {
    this.goLandscape();
    this.worldName = data.name;
    this.created = data.created || Date.now();
    this.buildMode = null; this.buildJob = null; this.lastBuild = null; this.ghost = null;
    UI.hideBuildBar();
    UI.hideSite();
    Mobs.clear();
    this.dayTime = typeof data.time === 'number' ? data.time : 0.05;
    this.health = typeof data.health === 'number' && data.health > 0 ? data.health : MAX_HEALTH;
    this.kills = 0; this.fainted = false; this.invuln = 0;
    this.equip = Object.assign({ armor: false, shield: false }, data.equip || {});
    this.dayCount = data.dayCount || 0;
    this.trophies = data.trophies || 0;
    this.tridentOut = false; this.boomOut = false;
    Raid.reset();
    WinterStorm.reset();
    this.setWorld(new World({ seed: data.seed, type: data.type, edits: data.edits }));
    const p = new Player();
    this.player = p;
    this.hotbar = (data.hotbar && data.hotbar.length === 9) ? data.hotbar.slice() : DEFAULT_HOTBAR.slice();
    this.sel = 0;
    UI.updateHotbar();
    const [sx, sz] = this.world.findSpawn();
    if (data.player) {
      Object.assign(p, { x: data.player.x, y: data.player.y, z: data.player.z, yaw: data.player.yaw || 0, pitch: data.player.pitch || 0, flying: !!data.player.flying });
      p.spawn = data.spawn || [sx, 40, sz];
      this.isNew = false;
    } else {
      p.x = sx; p.z = sz; p.y = WH;
      this.isNew = true;
    }
    this.state = 'loading';
    UI.setLoading(0);
    UI.show('loading');
    if (!this.touchMode) this.requestLock();
  },

  finishLoading() {
    const p = this.player;
    if (this.isNew) {
      p.y = this.world.topSolid(Math.floor(p.x), Math.floor(p.z)) + 1;
      p.spawn = [p.x, p.y, p.z];
      this.isNew = false;
      this.save();
    }
    this.state = 'playing';
    UI.show(null);
    $('hud').classList.remove('hidden');
    this.applySettings();
    this.lastSave = performance.now();
    UI.prewarmThumbs();
    UI.updateNight(this);
    if (Hafazan.enabled() && Hafazan.st.due) { this.startHafazan(); return; }
    if (this.touchMode) UI.toast(t('startTouch'), 4000);
    else UI.toast((Input.locked ? '' : t('clickToStart')) + t('pressB'), 3500);
    if (this.settings.skin !== 'kid') setTimeout(() => { if (this.state === 'playing') UI.toast(this.skinNow() === 'custom' ? t('rbHello', { n: RobotBuild.nameOf(this.robotNow) }) : t('robotHello'), 4500); }, this.touchMode ? 4100 : 3600);
  },

  save() {
    if (!this.player || !this.world || this.state === 'loading') return;
    if (this.buildJob && !this.buildJob.manual) this.finishBuildJob();
    const p = this.player;
    const data = {
      v: 1, name: this.worldName, type: this.world.type, seed: this.world.seed,
      created: this.created, updated: Date.now(),
      spawn: p.spawn,
      player: { x: p.x, y: p.y, z: p.z, yaw: p.yaw, pitch: p.pitch, flying: p.flying },
      time: this.dayTime, health: this.health,
      equip: this.equip, dayCount: this.dayCount, trophies: this.trophies,
      hotbar: this.hotbar,
      edits: this.world.serializeEdits(),
    };
    const ok = Store.saveWorld(this.slot, data);
    if (ok) this.world.dirty = false;
    else UI.toast(t('storageFull'), 4000);
    this.lastSave = performance.now();
  },

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.pausedAt = performance.now();
    this.save();
    this.releaseHeld();
    UI.show('pause');
    if (document.pointerLockElement) document.exitPointerLock();
  },

  resume() {
    Sound.play('click');
    this.state = 'playing';
    UI.show(null);
    this.applySettings();
    if (!this.touchMode) this.requestLock();
  },

  quit() {
    Sound.play('click');
    this.save();
    this.cancelBuild();
    Mobs.clear();
    Raid.reset();
    WinterStorm.reset();
    Mobs.player = null;
    this.state = 'menu';
    $('hud').classList.add('hidden');
    $('underwater').classList.add('hidden');
    if (document.pointerLockElement) document.exitPointerLock();
    this.startMenuWorld();
    UI.renderSlots();
    UI.show('menu');
  },

  goHome() {
    const p = this.player;
    p.x = p.spawn[0]; p.y = p.spawn[1] + 0.5; p.z = p.spawn[2];
    p.vx = p.vy = p.vz = 0;
    this.resume();
  },

  // ---------- Beg blok & katalog bangunan ----------
  openOverlay(state) {
    if (this.state !== 'playing') return;
    Sound.play('click');
    this.state = state;
    this.releaseHeld();
    if (state === 'buildings') UI.openCatalog();
    UI.show(state);
    this.applySettings();
    if (document.pointerLockElement) { this.suppressPause = true; document.exitPointerLock(); }
  },

  closeOverlay() {
    if (!this.overlay()) return;
    Sound.play('click');
    this.state = 'playing';
    UI.show(null);
    this.applySettings();
    if (!this.touchMode) this.requestLock();
  },

  openInventory() { this.openOverlay('inventory'); },
  // 🛠️ Bina Robot (butang atas kiri, kekunci T, atau menu Rehat)
  openRobot() {
    if (this.state === 'paused') { this.state = 'playing'; UI.show(null); }
    if (this.state !== 'playing') return;
    this.openOverlay('robotbuild');
    RobotBuild.open();
  },
  skinNow() {
    const s = this.settings;
    if (s.skin === 'kid') return 'kid';
    if (s.skin === 'custom' && s.robot) {
      if (this._robSrc !== s.robot) { this._robSrc = s.robot; this.robotNow = RobotBuild.clean(s.robot); }
      return 'custom';
    }
    return 'robot';
  },
  openBuildings() { this.cancelBuild(); this.openOverlay('buildings'); },

  selectSlot(i) {
    this.sel = ((i % 9) + 9) % 9;
    UI.updateHotbar();
    UI.updateHeld();
    UI.showBlockName(blockName(this.hotbar[this.sel]));
  },

  toggleFly() {
    const p = this.player;
    p.flying = !p.flying;
    if (p.flying) p.vy = 4;
    Sound.play(p.flying ? 'fly' : 'land');
  },

  releaseHeld() {
    Input.keys.clear();
    Input.mouseL = Input.mouseR = false;
    Input.btnJump = Input.btnDown = false;
    Input.joy = null; Input.look = null;
    $('joybase').classList.add('hidden');
    $('holdring').classList.add('hidden');
  },

  // ---------- Bangunan siap ----------
  chooseBuilding(def) {
    Sound.play('click');
    this.buildMode = { def, spin: 0, plan: null };
    this.state = 'playing';
    UI.show(null);
    this.applySettings();
    UI.showBuildBar(bName(def));
    if (!this.touchMode) this.requestLock();
  },

  spinBuilding() {
    if (!this.buildMode) return;
    this.buildMode.spin = (this.buildMode.spin + 1) % 4;
    Sound.play('click');
  },

  cancelBuild(withSound) {
    if (!this.buildMode) return;
    this.buildMode = null;
    this.ghost = null;
    UI.hideBuildBar();
    if (withSound) Sound.play('click');
  },

  // mode: 'manual' (ketik-ketik untuk bina sendiri) atau 'instant' (siap terus)
  confirmBuild(mode) {
    const bm = this.buildMode;
    if (!bm) return;
    const plan = bm.plan;
    if (!plan || !plan.valid) {
      Sound.play('error');
      UI.toast(t(plan && plan.reason ? plan.reason : 'rsGroundFirst'));
      return;
    }
    if (this.buildJob && this.buildJob.manual) this.finishSite(); else this.finishBuildJob();
    const job = Builder.makeJob(plan, this.world, bm.def);
    this.lastBuild = job;
    this.cancelBuild();
    job.started = true;
    for (const c of job.clears) this.jobPut(job, c[0], c[1], c[2], c[3]);
    if (mode === 'instant') {
      while (job.i < job.queue.length) { const q = job.queue[job.i++]; this.jobPut(job, q[0], q[1], q[2], q[3]); }
      for (let k = 0; k < 14 && job.queue.length; k++) {
        const q = job.queue[Math.floor(Math.random() * job.queue.length)];
        Mobs.burst(q[0] + 0.5, q[1] + 1, q[2] + 0.5, TILE.star_proj, 3, 3);
      }
      Sound.play('done');
      UI.toast(t('instantDone', { name: bName(job) }));
    } else {
      job.manual = true;
      this.buildJob = job;
      Sound.play('build');
      UI.showSite(job);
      UI.toast(this.touchMode ? t('tapToBuild') : t('clickToBuild'), 3000);
    }
  },

  // satu ketukan = beberapa blok diletakkan
  buildStep() {
    const j = this.buildJob;
    if (!j || !j.manual || this.atkCool > 0) return;
    this.atkCool = 0.08;
    UI.swing();
    let last = 0;
    for (let n = 0; n < j.step && j.i < j.queue.length; n++) {
      const q = j.queue[j.i++];
      this.jobPut(j, q[0], q[1], q[2], q[3]);
      last = q[3];
      if (n % 2 === 0) Mobs.burst(q[0] + 0.5, q[1] + 0.6, q[2] + 0.5, BK_TILES[q[3] * 6 + 2], 2, 2.5);
    }
    if (last) Sound.play('place', BK_SOUND[last]);
    UI.updateSite(j);
    if (j.i >= j.queue.length) this.completeSite();
  },
  completeSite() {
    const j = this.buildJob;
    this.buildJob = null;
    this.ghost = null;
    UI.hideSite();
    Sound.play('done');
    UI.toast(t('doneName', { name: bName(j) }));
  },
  // siapkan terus (semasa memilih tempat, atau semasa sedang membina sendiri)
  finishSite() {
    if (this.buildMode) { this.confirmBuild('instant'); return; }
    const j = this.buildJob;
    if (!j || !j.manual) return;
    while (j.i < j.queue.length) { const q = j.queue[j.i++]; this.jobPut(j, q[0], q[1], q[2], q[3]); }
    this.completeSite();
  },
  stopSite() {
    const j = this.buildJob;
    if (!j || !j.manual) return;
    this.buildJob = null;
    this.ghost = null;
    UI.hideSite();
    Sound.play('click');
    UI.toast(t('buildStopped'), 2500);
  },

  jobPut(j, x, y, z, id) {
    const k = x + ',' + y + ',' + z;
    if (!j.seen.has(k)) { j.seen.add(k); j.undo.push([x, y, z, this.world.get(x, y, z)]); }
    this.world.set(x, y, z, id);
  },

  stepBuildJob(dt) {
    const j = this.buildJob;
    if (!j || j.manual) return;
    if (!j.started) {
      j.started = true;
      for (const c of j.clears) this.jobPut(j, c[0], c[1], c[2], c[3]);
      return;
    }
    j.acc += dt * j.rate;
    let n = Math.floor(j.acc);
    j.acc -= n;
    let last = 0;
    while (n-- > 0 && j.i < j.queue.length) {
      const q = j.queue[j.i++];
      this.jobPut(j, q[0], q[1], q[2], q[3]);
      last = q[3];
    }
    j.sound -= dt;
    if (last && j.sound <= 0) { Sound.play('place', BK_SOUND[last]); j.sound = 0.09; }
    if (j.i >= j.queue.length) {
      this.buildJob = null;
      Sound.play('done');
      UI.toast(t('doneName', { name: bName(j) }));
    }
  },

  finishBuildJob() {
    const j = this.buildJob;
    if (!j) return;
    if (!j.started) { j.started = true; for (const c of j.clears) this.jobPut(j, c[0], c[1], c[2], c[3]); }
    while (j.i < j.queue.length) { const q = j.queue[j.i++]; this.jobPut(j, q[0], q[1], q[2], q[3]); }
    this.buildJob = null;
  },

  undoBuild() {
    const j = this.lastBuild;
    if (!j) return;
    if (this.buildJob === j && j.manual) { this.buildJob = null; this.ghost = null; UI.hideSite(); }
    else this.finishBuildJob();
    for (let i = j.undo.length - 1; i >= 0; i--) {
      const u = j.undo[i];
      this.world.set(u[0], u[1], u[2], u[3]);
    }
    this.lastBuild = null;
    Sound.play('break', 'stone');
    UI.toast(t('removed', { name: bName(j) }));
    UI.updateUndo();
    this.closeOverlay();
  },

  // ---------- Serang, guna barang, nyawa ----------
  // Tindakan utama: klik kiri / tekan lama (serang raksasa, tembak, makan, atau pecah blok)
  primary() {
    const it = ITEM_INFO[this.hotbar[this.sel]];
    if (this.buildJob && this.buildJob.manual && !this.mobTarget) { this.buildStep(); return; }
    if (this.mobTarget) { this.melee(this.mobTarget); return; }
    if (it && this.useItem(it)) return;
    UI.swing();
    this.doBreak();
  },
  // guna barang istimewa; pulangkan true jika sudah dikendalikan
  useItem(it) {
    if (it.type === 'wand') { this.useWand(); return true; }
    if (it.type === 'food') { this.eat(it); return true; }
    if (it.type === 'trident') { this.throwTrident(); return true; }
    if (it.type === 'wear') { this.toggleWear(it.slot); return true; }
    if (it.type === 'bow') { this.fireBow(it); return true; }
    if (it.type === 'boomerang') { this.throwBoomerang(it); return true; }
    if (it.type === 'hammer') { this.slam(it); return true; }
    if (it.type === 'bell') { this.ringBell(); return true; }
    return false;
  },
  fireBow(it) {
    if (this.atkCool > 0) return;
    this.atkCool = 0.45;
    UI.swing();
    Mobs.shootArrow(this, it.damage);
  },
  throwBoomerang(it) {
    if (this.boomOut || this.atkCool > 0) return;
    this.atkCool = 0.35;
    UI.swing();
    Mobs.throwBoomerang(this, it.damage);
  },
  // tukul petir: hentak tanah, semua raksasa dekat tercampak
  slam(it) {
    if (this.atkCool > 0) return;
    this.atkCool = 0.9;
    UI.swing();
    const p = this.player;
    Mobs.shockwave(this, p.x, p.y, p.z, 4.5, Math.ceil(it.damage / 2));
  },
  // loceng ribut: panggil Raja Ribut Salji untuk dilawan
  ringBell() {
    if (this.atkCool > 0) return;
    this.atkCool = 1.5;
    UI.swing();
    Sound.play('bell');
    if (!this.monstersOn()) { UI.toast(t('needMonsters'), 3000); return; }
    WinterStorm.start(this, false);
  },
  throwTrident() {
    if (this.tridentOut) return;
    if (this.atkCool > 0) return;
    this.atkCool = 0.4;
    UI.swing();
    Mobs.throwTrident(this, 7);
  },
  toggleWear(slot) {
    this.equip[slot] = !this.equip[slot];
    const name = blockName(slot === 'armor' ? B.ARMOR : B.SHIELD);
    UI.toast(this.equip[slot] ? t('wearOn', { name }) : t('wearOff', { name }), 1800);
    Sound.play(this.equip[slot] ? 'clang' : 'click');
    UI.updateGear();
  },
  cycleCamera() {
    this.camMode = (this.camMode + 1) % 3;
    this.settings.cam = this.camMode;
    saveSettings(this.settings);
    Sound.play('click');
    UI.toast(t('view' + this.camMode), 1300);
    this.applySettings();
  },
  // kedudukan kamera: orang pertama, belakang, atau depan (tidak menembusi dinding)
  cameraFor(p) {
    const ex = p.x, ez = p.z, mode = this.camMode || 0;
    let ey = p.eyeY();
    if (!mode) return { x: ex, y: ey, z: ez, yaw: p.yaw, pitch: p.pitch, fov: 1.22 };
    const d = p.lookDir(), sg = mode === 1 ? -1 : 1;
    const dx = d[0] * sg, dy = d[1] * sg, dz = d[2] * sg;
    // robot GERGASI: kamera lebih tinggi & jauh supaya seluruh robot nampak
    const gk = this.skinNow() === 'custom' ? RobotBuild.sizeK(this.robotNow) * (RobotBuild.inVeh ? 0.8 : 1) : 1;
    const maxD = 4.2 + (gk - 1) * 2.2 + (RobotBuild.inVeh ? 1.2 : 0);
    ey += (gk - 1) * 1.0;
    let dist = maxD;
    for (let t = 0.3; t <= maxD; t += 0.1) {
      if (BK_SOLID[this.world.get(Math.floor(ex + dx * t), Math.floor(ey + dy * t), Math.floor(ez + dz * t))]) { dist = Math.max(0.3, t - 0.35); break; }
    }
    return { x: ex + dx * dist, y: ey + dy * dist, z: ez + dz * dist,
      yaw: mode === 1 ? p.yaw : p.yaw + Math.PI, pitch: mode === 1 ? p.pitch : -p.pitch, fov: 1.22 };
  },
  // Tindakan kedua: klik kanan / ketik (serang raksasa, tembak, makan, atau letak blok)
  secondary() {
    const it = ITEM_INFO[this.hotbar[this.sel]];
    if (this.buildJob && this.buildJob.manual && !this.mobTarget) { this.buildStep(); return; }
    if (this.mobTarget) { this.melee(this.mobTarget); return; }
    if (it && this.useItem(it)) return;
    UI.swing();
    if (!it) this.doPlace();
  },
  melee(m) {
    if (this.atkCool > 0) return;
    this.atkCool = 0.3;
    const it = ITEM_INFO[this.hotbar[this.sel]];
    let dmg = it && (it.type === 'sword' || it.type === 'pickaxe' || it.type === 'hammer') ? it.damage : 1;
    if (it && it.type === 'trident' && !this.tridentOut) dmg = it.damage;
    const T = MOB_TYPES[m.type];
    // pedang api lebih kuat melawan raksasa ais
    if (it && it.burn && (m.type === 'snowling' || m.type === 'storm')) dmg += 2;
    UI.swing();
    Mobs.hit(m, dmg, m.x - this.player.x, m.z - this.player.z, this);
    if (m.dead || !it) return;
    if (it.burn && m.type !== 'dragon') { m.burnT = 3; Sound.play('fire'); }
    if (it.freeze && !T.boss && m.type !== 'snowling') { m.freezeT = 3; Sound.play('freeze'); }
    if (it.type === 'hammer') { this.atkCool = 0.55; Mobs.shockwave(this, m.x, m.y, m.z, 3, 2, m); }
  },
  useWand() {
    if (this.atkCool > 0) return;
    this.atkCool = 0.35;
    UI.swing();
    Mobs.shoot(this, ITEM_INFO[B.WAND].damage);
  },
  eat(it) {
    if (this.atkCool > 0) return;
    this.atkCool = 0.6;
    if (this.health >= MAX_HEALTH) { UI.toast(t('full'), 1500); return; }
    this.health = Math.min(MAX_HEALTH, this.health + it.heal);
    UI.swing();
    Sound.play('eat');
    UI.updateHearts();
  },
  hurtPlayer(dmg, src) {
    if (this.invuln > 0 || this.state !== 'playing' || this.fainted) return;
    const p = this.player;
    if (this.equip.shield) {
      // perisai menahan serangan dari hadapan
      const ax = src.x - p.x, az = src.z - p.z, al = Math.hypot(ax, az) || 1;
      const facing = (ax / al) * -Math.sin(p.yaw) + (az / al) * -Math.cos(p.yaw);
      if (facing > 0.3) {
        Sound.play('clang');
        this.invuln = 0.4;
        Mobs.burst(p.x + ax / al * 0.6, p.eyeY() - 0.5, p.z + az / al * 0.6, TILE.star_proj, 6, 3);
        p.vx -= ax / al * 2; p.vz -= az / al * 2;
        return;
      }
    }
    if (this.equip.armor) dmg = Math.ceil(dmg / 2);
    this.health = Math.max(0, this.health - dmg);
    this.invuln = 0.6;
    this.lastHurt = performance.now();
    Sound.play('hurt');
    UI.hurtFlash();
    const dx = p.x - src.x, dz = p.z - src.z, l = Math.hypot(dx, dz) || 1;
    p.vx += dx / l * 6; p.vz += dz / l * 6;
    if (p.onGround) p.vy = 4.5;
    UI.updateHearts();
    if (this.health <= 0) this.faint();
  },
  faint() {
    this.fainted = true;
    this.state = 'faint';
    this.releaseHeld();
    if (document.pointerLockElement) { this.suppressPause = true; document.exitPointerLock(); }
    UI.show('faint');
  },
  wake() {
    Sound.play('click');
    const p = this.player;
    p.x = p.spawn[0]; p.y = p.spawn[1] + 0.5; p.z = p.spawn[2];
    p.vx = p.vy = p.vz = 0;
    Mobs.list = Mobs.list.filter(m => Math.hypot(m.x - p.x, m.z - p.z) > 28);
    this.health = MAX_HEALTH;
    this.invuln = 3;
    this.fainted = false;
    UI.updateHearts();
    this.resume();
  },

  // ---------- Rehat hafazan ----------
  startHafazan() {
    if (this.state === 'hafazan') return;
    this.save();
    this.cancelBuild();
    this.releaseHeld();
    this.state = 'hafazan';
    UI.show(null);
    $('hud').classList.add('hidden');
    if (document.pointerLockElement) { this.suppressPause = true; document.exitPointerLock(); }
    Hafazan.start();
  },
  endHafazan() {
    this.state = 'playing';
    $('hud').classList.remove('hidden');
    UI.show(null);
    this.applySettings();
    UI.toast(t('welcomeBack'), 2000);
    if (!this.touchMode) this.requestLock();
  },

  // ---------- Pecah & letak blok ----------
  doBreak() {
    const t = this.target;
    if (!t || t.id === B.BEDROCK) return;
    const w = this.world;
    if (w.set(t.x, t.y, t.z, 0)) {
      const above = w.get(t.x, t.y + 1, t.z);
      if (BK_KIND[above] === KIND_PLANT) w.set(t.x, t.y + 1, t.z, 0);
      Sound.play('break', BK_SOUND[t.id]);
      Mobs.burst(t.x + 0.5, t.y + 0.5, t.z + 0.5, BK_TILES[t.id * 6 + 2], 8, 3.5);
    }
  },

  doPlace() {
    const t = this.target;
    if (!t) return;
    const id = this.hotbar[this.sel];
    if (BK_KIND[id] === KIND_ITEM) return;
    const w = this.world;
    let x = t.x, y = t.y, z = t.z;
    if (BK_KIND[t.id] !== KIND_PLANT) { x += t.nx; y += t.ny; z += t.nz; }
    if (y < 1 || y >= WH) return;
    const cur = w.get(x, y, z);
    if (cur && BK_KIND[cur] !== KIND_WATER && BK_KIND[cur] !== KIND_PLANT) return;
    if (BK_KIND[id] === KIND_PLANT && !BK_SOLID[w.get(x, y - 1, z)]) return;
    if (BK_SOLID[id]) {
      const p = this.player;
      const overlap = x < p.x + P_HALF && x + 1 > p.x - P_HALF && y < p.y + P_HEIGHT && y + 1 > p.y && z < p.z + P_HALF && z + 1 > p.z - P_HALF;
      if (overlap) return;
    }
    if (w.set(x, y, z, id)) Sound.play('place', BK_SOUND[id]);
  },

  doPick() {
    const t = this.target;
    if (!t || INVENTORY_ORDER.indexOf(t.id) < 0) return;
    const i = this.hotbar.indexOf(t.id);
    if (i >= 0) this.selectSlot(i);
    else { this.hotbar[this.sel] = t.id; this.selectSlot(this.sel); }
  },

  // ---------- Gelung utama ----------
  frame(dt, now) {
    this.time += dt;
    const r = this.renderer;
    if (!r) return;
    r.resize(Math.min(window.devicePixelRatio || 1, this.coarse ? 1.25 : 1.5));
    const w = this.world;
    let cam;
    if (this.state === 'menu') {
      this.menuAngle += dt * 0.05;
      const [cx, cz] = this.menuCenter;
      cam = { x: cx, y: SEA_LEVEL + 30, z: cz, yaw: this.menuAngle, pitch: -0.32, fov: 1.22 };
      w.update(cx, cz, Math.min(this.R, 5), 6, c => r.uploadChunk(c, Mesher.build(w, c)), c => r.freeChunk(c));
      const me = DayNight.env(NOON);
      r.render(w, cam, Object.assign({ R: Math.min(this.R, 5), underwater: false, time: this.time }, me), null, null, null);
      return;
    }
    const p = this.player;
    this.envNow = DayNight.env(this.nightOn() ? this.dayTime : NOON);
    if (this.state === 'playing') this.tick(dt, now);
    if (this.inWorld()) Hafazan.tick(dt, this);
    const budget = this.state === 'loading' ? 40 : (this.coarse ? 5 : 8);
    w.update(p.x, p.z, this.R, budget, c => r.uploadChunk(c, Mesher.build(w, c)), c => r.freeChunk(c));

    if (this.state === 'loading') {
      const f = w.readyFraction(p.x, p.z, Math.min(2, this.R));
      UI.setLoading(f);
      if (f >= 1) this.finishLoading();
    }

    const underwater = p.headInWater;
    $('underwater').classList.toggle('hidden', !underwater || this.state === 'loading');
    cam = this.cameraFor(p);
    Mobs.player = this.camMode ? {
      p, armor: this.equip.armor, shield: this.equip.shield,
      item: (this.tridentOut && this.hotbar[this.sel] === B.TRIDENT) ? 0 : this.hotbar[this.sel],
      swing: this.swingT, walk: this.walkPhase, hurt: this.invuln > 0.3,
      skin: this.skinNow(), rob: this.robotNow, inVeh: RobotBuild.inVeh,
    } : null;
    const playing = this.state === 'playing';
    const env = Object.assign({ R: this.R, underwater, time: this.time }, WinterStorm.tint(this.envNow));
    r.render(w, cam, env, playing ? this.target : null, playing ? this.ghost : null, Mobs.build(cam));

    if (this.showDebug) {
      $('debug').textContent = `FPS ${this.fps}\nXYZ ${p.x.toFixed(1)} ${p.y.toFixed(1)} ${p.z.toFixed(1)}\nChunk ${r.stats.drawn}/${r.stats.chunks}`;
    }
  },

  tick(dt, now) {
    const p = this.player, K = Input.keys;
    const sens = this.settings.sens;
    p.yaw -= Input.lookDX * 0.0026 * sens;
    p.pitch -= Input.lookDY * 0.0026 * sens;
    Input.lookDX = Input.lookDY = 0;
    if (p.pitch > 1.55) p.pitch = 1.55;
    if (p.pitch < -1.55) p.pitch = -1.55;

    let mx = 0, mz = 0;
    if (K.has('KeyW') || K.has('ArrowUp')) mz += 1;
    if (K.has('KeyS') || K.has('ArrowDown')) mz -= 1;
    if (K.has('KeyA') || K.has('ArrowLeft')) mx -= 1;
    if (K.has('KeyD') || K.has('ArrowRight')) mx += 1;
    let joyFull = false;
    if (Input.joy) {
      mx += Input.joy.x; mz -= Input.joy.y;
      joyFull = Math.hypot(Input.joy.x, Input.joy.y) > 0.95;
    }
    const shift = K.has('ShiftLeft') || K.has('ShiftRight');
    const ctl = {
      mx, mz,
      jump: K.has('Space') || Input.btnJump,
      down: p.flying && (shift || Input.btnDown),
      sprint: (!p.flying && shift) || joyFull,
      autoJump: this.autoJump(),
    };
    // waktu siang/malam
    if (this.nightOn()) {
      const wasNight = DayNight.isNight(this.dayTime);
      const nt = this.dayTime + dt / DAY_LENGTH;
      if (nt >= 1) this.dayCount++;
      this.dayTime = nt % 1;
      const isNight = DayNight.isNight(this.dayTime);
      if (!wasNight && isNight) UI.toast(this.monstersOn() ? t('nightCome') : t('nightCome2'), 4000);
      if (wasNight && !isNight) UI.toast(t('morning'), 2500);
      if (wasNight !== isNight) UI.updateNight(this);
    }
    this.invuln = Math.max(0, this.invuln - dt);
    this.atkCool = Math.max(0, this.atkCool - dt);
    if (this.health < MAX_HEALTH && now - this.lastHurt > 4000) {
      this.regenT += dt;
      if (this.regenT > 2.5) { this.regenT = 0; this.health++; UI.updateHearts(); }
    }

    const wasWater = p.inWater, wasFlying = p.flying;
    p.update(dt, ctl, this.world);
    Mobs.update(dt, this);
    RobotBuild.tick(dt, this);
    this.swingT = Math.max(0, this.swingT - dt);
    this.walkPhase += Math.hypot(p.vx, p.vz) * dt * 2.4;
    if (!wasWater && p.inWater && p.vy < -3) Sound.play('splash', 'water');
    if (wasFlying && !p.flying) Sound.play('land');
    $('flybadge').classList.toggle('hidden', !p.flying);
    $('btn-down').classList.toggle('hidden', !p.flying);
    $('btn-fly').classList.toggle('active', p.flying);

    const d = p.lookDir();
    const bm = this.buildMode;
    if (bm) {
      // mod bangunan: tunjukkan bayang di tempat yang ditunjuk
      const t = raycast(this.world, p.x, p.eyeY(), p.z, d[0], d[1], d[2], 16);
      this.target = null;
      const plan = Builder.plan(bm.def, bm.spin, Builder.facing(p.yaw), t, this.world, p);
      bm.plan = plan;
      const g = Builder.ghost(plan.o);
      if (this.ghostRef !== g) { this.renderer.setGhost(g); this.ghostRef = g; }
      this.ghost = plan.anchor ? { x: plan.box[0], y: plan.box[1], z: plan.box[2], sx: g.size[0], sy: g.size[1], sz: g.size[2], valid: plan.valid } : null;
      UI.setBuildStatus(plan.valid ? '' : plan.reason, plan.valid);
    } else {
      this.target = raycast(this.world, p.x, p.eyeY(), p.z, d[0], d[1], d[2], 6);
      // raksasa yang ditunjuk (jika tiada blok yang lebih dekat menghalang)
      const mp = Mobs.list.length ? Mobs.pick(p.x, p.eyeY(), p.z, d[0], d[1], d[2], MOB_REACH) : null;
      let mob = mp ? mp.mob : null;
      if (mob && this.target) {
        const t = this.target, bd = Math.hypot(t.x + 0.5 - p.x, t.y + 0.5 - p.eyeY(), t.z + 0.5 - p.z) - 0.5;
        if (bd < mp.t) mob = null;
      }
      this.mobTarget = mob;
      $('crosshair').classList.toggle('mob', !!mob);
      // tahan butang tetikus = ulang
      const fast = (ITEM_INFO[this.hotbar[this.sel]] || {}).type === 'pickaxe';
      if (Input.mouseL) { Input.breakTimer -= dt; if (Input.breakTimer <= 0) { this.primary(); Input.breakTimer = fast ? 0.1 : 0.22; } }
      if (Input.mouseR) { Input.placeTimer -= dt; if (Input.placeTimer <= 0) { this.secondary(); Input.placeTimer = 0.22; } }
      // sentuh: tekan lama = pecah
      const L = Input.look;
      if (L) {
        if (!L.holding && !L.moved && now - L.t0 > 350) {
          L.holding = true;
          $('holdring').classList.add('hidden');
          this.primary();
          Input.breakTimer = 0.3;
        } else if (L.holding) {
          Input.breakTimer -= dt;
          if (Input.breakTimer <= 0) { this.primary(); Input.breakTimer = fast ? 0.12 : 0.3; }
        }
      }
    }

    const site = this.buildJob && this.buildJob.manual ? this.buildJob : null;
    if (site && !bm) {
      if (site.ghostAt !== site.i) {
        site.ghostAt = site.i;
        site.g = Builder.ghostWorld(site.queue.slice(site.i));
        if (site.g) { this.renderer.setGhost(site.g); this.ghostRef = site.g; }
      }
      const g = site.g;
      this.ghost = g ? { x: g.min[0], y: g.min[1], z: g.min[2], sx: g.size[0], sy: g.size[1], sz: g.size[2], valid: true } : null;
    } else if (!bm) this.ghost = null;
    this.stepBuildJob(dt);
    if (now - this.lastSave > 20000) this.save();
  },

  // ---------- Kunci tetikus ----------
  requestLock() {
    if (Input.lockFailed || this.touchMode) return;
    try {
      const r = this.canvas.requestPointerLock();
      if (r && r.catch) r.catch(() => {});
    } catch (e) { Input.lockFailed = true; }
  },

  bindInput() {
    const cv = this.canvas;
    document.addEventListener('contextmenu', e => e.preventDefault());
    // Halang halaman daripada skrol/zum/tarik-untuk-muat-semula (penting bila paparan diputar)
    document.addEventListener('touchstart', () => {}, { passive: false });
    document.addEventListener('touchmove', e => {
      if (!(e.target && e.target.tagName === 'INPUT')) e.preventDefault();
    }, { passive: false });
    window.addEventListener('resize', () => Layout.update());
    window.addEventListener('orientationchange', () => setTimeout(() => Layout.update(), 200));

    document.addEventListener('pointerlockchange', () => {
      const locked = document.pointerLockElement === cv;
      Input.locked = locked;
      if (locked) { Input.everLocked = true; Input.lockFailed = false; return; }
      Input.mouseL = Input.mouseR = false;
      if (this.suppressPause) { this.suppressPause = false; return; }
      if (this.state === 'playing') this.pause();
    });
    document.addEventListener('pointerlockerror', () => {
      if (!Input.everLocked) Input.lockFailed = true;
      else if (this.state === 'playing') UI.toast(t('clickResume'), 2500);
    });

    // --- papan kekunci ---
    window.addEventListener('keydown', e => {
      Sound.unlock();
      const st = this.state;
      if (e.code === 'F3') { e.preventDefault(); this.showDebug = !this.showDebug; $('debug').classList.toggle('hidden', !this.showDebug); return; }
      if (st === 'inventory') {
        if (e.code === 'KeyE' || e.code === 'Escape') { e.preventDefault(); this.closeOverlay(); }
        else if (/^Digit[1-9]$/.test(e.code)) this.selectSlot(+e.code.slice(5) - 1);
        return;
      }
      if (st === 'buildings') {
        if (e.code === 'KeyB' || e.code === 'Escape') { e.preventDefault(); this.closeOverlay(); }
        return;
      }
      if (st === 'robotbuild') {
        if (e.code === 'Escape') { e.preventDefault(); this.closeOverlay(); }
        return;
      }
      if (st === 'paused' && e.code === 'Escape' && performance.now() - this.pausedAt > 500) { this.resume(); return; }
      if (st !== 'playing') return;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      Input.keys.add(e.code);
      if (e.code === 'Space') {
        const now = performance.now();
        if (now - Input.lastSpace < 350) { this.toggleFly(); Input.lastSpace = 0; }
        else Input.lastSpace = now;
      } else if (e.code === 'KeyF') this.toggleFly();
      else if (e.code === 'KeyE') this.openInventory();
      else if (e.code === 'KeyB') this.openBuildings();
      else if (e.code === 'KeyR') this.spinBuilding();
      else if (e.code === 'KeyQ') this.cancelBuild(true);
      else if (e.code === 'KeyV') this.cycleCamera();
      else if (e.code === 'KeyT') this.openRobot();
      else if (e.code === 'KeyZ') RobotBuild.usePower(this);
      else if (e.code === 'KeyX') RobotBuild.useSuper(this);
      else if (e.code === 'KeyC') RobotBuild.toggleVeh(this);
      else if (e.code === 'KeyG') this.finishSite();
      else if (e.code === 'Enter') this.confirmBuild();
      else if (e.code === 'Escape') this.pause();
      else if (/^Digit[1-9]$/.test(e.code)) this.selectSlot(+e.code.slice(5) - 1);
    });
    window.addEventListener('keyup', e => Input.keys.delete(e.code));
    window.addEventListener('blur', () => { Input.keys.clear(); Input.mouseL = Input.mouseR = false; });

    // --- tetikus ---
    cv.addEventListener('mousedown', e => {
      Sound.unlock();
      if (this.state !== 'playing' || this.touchMode) return;
      if (!Input.locked && !Input.lockFailed) { this.requestLock(); return; }
      if (!Input.locked) {
        // mod tanpa kunci tetikus: seret untuk pandang, klik untuk tindakan
        Input.drag = { x: e.clientX, y: e.clientY, moved: false, button: e.button };
        if (e.button === 2) { if (this.buildMode) this.spinBuilding(); else this.secondary(); }
        return;
      }
      if (this.buildMode) {
        if (e.button === 0) this.confirmBuild();
        else if (e.button === 2) this.spinBuilding();
        return;
      }
      if (e.button === 0) { this.primary(); Input.mouseL = true; Input.breakTimer = 0.3; }
      else if (e.button === 2) { this.secondary(); Input.mouseR = true; Input.placeTimer = 0.3; }
      else if (e.button === 1) { e.preventDefault(); this.doPick(); }
    });
    window.addEventListener('mouseup', e => {
      if (e.button === 0) Input.mouseL = false;
      if (e.button === 2) Input.mouseR = false;
      const d = Input.drag;
      if (d && this.state === 'playing' && !d.moved) {
        if (d.button === 0) { if (this.buildMode) this.confirmBuild(); else this.primary(); }
        else if (d.button === 1) this.doPick();
      }
      Input.drag = null;
    });
    window.addEventListener('mousemove', e => {
      if (this.state !== 'playing' || this.touchMode) return;
      if (Input.locked) { Input.lookDX += e.movementX || 0; Input.lookDY += e.movementY || 0; return; }
      const d = Input.drag;
      if (d) {
        const dx = e.clientX - d.x, dy = e.clientY - d.y;
        if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true;
        if (d.moved) { Input.lookDX += dx * 1.6; Input.lookDY += dy * 1.6; }
        d.x = e.clientX; d.y = e.clientY;
      }
    });
    cv.addEventListener('wheel', e => {
      if (this.state !== 'playing') return;
      e.preventDefault();
      this.selectSlot(this.sel + (e.deltaY > 0 ? 1 : -1));
    }, { passive: false });

    // --- sentuhan (koordinat ditukar mengikut putaran landskap) ---
    const zone = $('touchzone');
    const joyBase = $('joybase'), joyKnob = $('joyknob'), ring = $('holdring');
    zone.addEventListener('touchstart', e => {
      e.preventDefault();
      Sound.unlock();
      if (this.state !== 'playing') return;
      for (const t of e.changedTouches) {
        const [ax, ay] = Layout.toApp(t.clientX, t.clientY);
        if (ax < Layout.W * 0.42 && !Input.joy) {
          Input.joy = { id: t.identifier, ox: ax, oy: ay, x: 0, y: 0 };
          joyBase.style.left = ax + 'px'; joyBase.style.top = ay + 'px';
          joyKnob.style.transform = '';
          joyBase.classList.remove('hidden');
        } else if (!Input.look) {
          Input.look = { id: t.identifier, x: ax, y: ay, sx: ax, sy: ay, t0: performance.now(), moved: false, holding: false };
          if (!this.buildMode) {
            ring.style.left = ax + 'px'; ring.style.top = ay + 'px';
            ring.classList.remove('hidden');
            ring.style.animation = 'none'; void ring.offsetWidth; ring.style.animation = '';
          }
        }
      }
    }, { passive: false });
    zone.addEventListener('touchmove', e => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        const J = Input.joy, L = Input.look;
        const [ax, ay] = Layout.toApp(t.clientX, t.clientY);
        if (J && t.identifier === J.id) {
          let dx = ax - J.ox, dy = ay - J.oy;
          const len = Math.hypot(dx, dy), max = 55;
          if (len > max) { dx *= max / len; dy *= max / len; }
          J.x = dx / max; J.y = dy / max;
          joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
        } else if (L && t.identifier === L.id) {
          const dx = ax - L.x, dy = ay - L.y;
          if (!L.moved && Math.hypot(ax - L.sx, ay - L.sy) > 14) { L.moved = true; ring.classList.add('hidden'); }
          if (L.moved || L.holding) { Input.lookDX += dx * 2.2; Input.lookDY += dy * 2.2; }
          L.x = ax; L.y = ay;
        }
      }
    }, { passive: false });
    const endTouch = e => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        const J = Input.joy, L = Input.look;
        if (J && t.identifier === J.id) { Input.joy = null; joyBase.classList.add('hidden'); }
        else if (L && t.identifier === L.id) {
          if (!L.moved && !L.holding && this.state === 'playing' && !this.buildMode) this.secondary();
          Input.look = null;
          ring.classList.add('hidden');
        }
      }
    };
    zone.addEventListener('touchend', endTouch, { passive: false });
    zone.addEventListener('touchcancel', endTouch, { passive: false });

    const holdBtn = (id, onDown, onUp) => {
      const el = $(id);
      el.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); Sound.unlock(); onDown(); }, { passive: false });
      el.addEventListener('touchend', e => { e.preventDefault(); e.stopPropagation(); if (onUp) onUp(); }, { passive: false });
      el.addEventListener('touchcancel', () => { if (onUp) onUp(); });
      el.addEventListener('mousedown', e => { e.preventDefault(); e.stopPropagation(); onDown(); });
      el.addEventListener('mouseup', e => { e.preventDefault(); if (onUp) onUp(); });
      el.addEventListener('mouseleave', () => { if (onUp) onUp(); });
    };
    holdBtn('btn-jump', () => { Input.btnJump = true; $('btn-jump').classList.add('active'); }, () => { Input.btnJump = false; $('btn-jump').classList.remove('active'); });
    holdBtn('btn-down', () => { Input.btnDown = true; $('btn-down').classList.add('active'); }, () => { Input.btnDown = false; $('btn-down').classList.remove('active'); });
    holdBtn('btn-fly', () => { if (this.state === 'playing') this.toggleFly(); });
    holdBtn('btn-bag', () => this.openInventory());
    holdBtn('btn-build', () => this.openBuildings());
    holdBtn('btn-view', () => { if (this.state === 'playing') this.cycleCamera(); });
    holdBtn('btn-pause', () => this.pause());

    // Kalau skrin disentuh pada peranti yang tidak dikesan sebagai skrin sentuh, hidupkan kawalan sentuh
    window.addEventListener('touchstart', () => {
      if (!this.touchMode && this.settings.touch === null) {
        this.coarse = true;
        this.applySettings();
      }
    }, { passive: true });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && (this.state === 'playing' || this.overlay()) && !this.fainted) {
        this.state = 'playing';
        this.pause();
      }
    });
    window.addEventListener('pagehide', () => this.save());
    window.addEventListener('beforeunload', () => this.save());
  },
};

window.addEventListener('load', () => {
  try { Game.init(); }
  catch (e) { console.error(e); UI.fatal(t('errorPrefix') + e.message); }
  try {
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  } catch (e) { /* bingkai terkurung: abaikan */ }
});
