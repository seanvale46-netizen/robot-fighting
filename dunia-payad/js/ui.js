'use strict';
// Menu, hotbar, beg blok, katalog bangunan, tetapan, bantuan dan susun atur landskap.

const $ = id => document.getElementById(id);

const DIST_OPTIONS = [3, 4, 6, 8];
// nama dunia lalai ('Dunia 1') dipaparkan mengikut bahasa
function worldLabel(name) { const m = /^(Dunia|World) (\d+)$/.exec(name || ''); return m ? t('worldN', { n: m[2] }) : name; }

// ---------- Susun atur landskap ----------
// Jika peranti sentuh dipegang menegak (portrait), seluruh permainan diputar 90°
// supaya sentiasa dalam bentuk landskap (melintang).
const Layout = {
  rotated: false, W: 0, H: 0, vw: 0,
  update() {
    const vw = window.innerWidth, vh = window.innerHeight;
    const rotate = Game.touchMode && vh > vw;
    const W = rotate ? vh : vw, H = rotate ? vw : vh;
    const app = $('app');
    app.style.width = W + 'px';
    app.style.height = H + 'px';
    app.style.transform = rotate ? `translate(${vw}px, 0) rotate(90deg)` : '';
    app.style.setProperty('--vw', (W / 100) + 'px');
    app.style.setProperty('--vh', (H / 100) + 'px');
    app.classList.toggle('short', H < 500);
    this.rotated = rotate; this.W = W; this.H = H; this.vw = vw;
  },
  // Tukar koordinat skrin kepada koordinat permainan (mengambil kira putaran)
  toApp(x, y) { return this.rotated ? [y, this.vw - x] : [x, y]; },
};

// Seret untuk skrol dengan jari (berfungsi walaupun skrin diputar)
function enableTouchScroll(el) {
  let st = null;
  el.addEventListener('touchstart', e => {
    st = null;
    if (el.scrollHeight <= el.clientHeight + 2) return;
    const t = e.touches[0];
    st = { y: Layout.toApp(t.clientX, t.clientY)[1], top: el.scrollTop, moved: false };
  }, { passive: true });
  el.addEventListener('touchmove', e => {
    if (!st) return;
    const t = e.touches[0];
    const dy = Layout.toApp(t.clientX, t.clientY)[1] - st.y;
    if (Math.abs(dy) > 8) st.moved = true;
    if (st.moved) { el.scrollTop = st.top - dy; e.preventDefault(); e.stopPropagation(); }
  }, { passive: false });
  const end = () => { if (st && st.moved) UI.dragGuard = performance.now(); st = null; };
  el.addEventListener('touchend', end);
  el.addEventListener('touchcancel', end);
}

const UI = {
  current: null,
  returnTo: null,
  nameTimer: 0,
  toastTimer: 0,
  dragGuard: 0,
  catalogBuilt: false,
  buildStatus: null,

  init() {
    document.title = GAME_TITLE;
    $('title-text').textContent = GAME_TITLE;
    LANG = Game.settings.lang === 'en' ? 'en' : 'ms';

    $('btn-settings-main').onclick = () => this.openSettings('menu');
    $('btn-help-main').onclick = () => this.openHelp('menu');
    $('btn-settings-pause').onclick = () => this.openSettings('pause');
    $('btn-help-pause').onclick = () => this.openHelp('pause');
    $('btn-settings-done').onclick = () => { Sound.play('click'); this.show(this.returnTo); };
    $('btn-help-done').onclick = () => { Sound.play('click'); this.show(this.returnTo); };
    $('btn-new-back').onclick = () => { Sound.play('click'); this.show('menu'); };
    $('btn-new-normal').onclick = () => Game.newWorld('normal');
    $('btn-new-flat').onclick = () => Game.newWorld('flat');
    $('btn-resume').onclick = () => Game.resume();
    $('btn-quit').onclick = () => Game.quit();
    $('btn-home').onclick = () => Game.goHome();
    $('btn-inv-close').onclick = () => Game.closeOverlay();
    $('btn-bld-close').onclick = () => Game.closeOverlay();
    $('btn-undo-build').onclick = () => Game.undoBuild();
    $('btn-confirm-no').onclick = () => { Sound.play('click'); this.show(this.returnTo); };
    $('bb-spin').onclick = () => Game.spinBuilding();
    $('bb-ok').onclick = () => Game.confirmBuild('manual');
    $('bb-fast').onclick = () => Game.confirmBuild('instant');
    $('sb-step').onclick = () => Game.buildStep();
    $('sb-finish').onclick = () => Game.finishSite();
    $('sb-stop').onclick = () => Game.stopSite();
    $('set-raids').onclick = () => { Game.settings.raids = Game.settings.raids === false; Game.applySettings(); this.syncSettings(); Sound.play('click'); };
    $('bb-cancel').onclick = () => Game.cancelBuild(true);
    $('btn-wake').onclick = () => Game.wake();
    $('set-night').onclick = () => { Game.settings.night = !Game.nightOn(); Game.applySettings(); this.syncSettings(); Sound.play('click'); };
    $('set-monsters').onclick = () => { Game.settings.monsters = !Game.monstersOn(); Game.applySettings(); this.syncSettings(); Sound.play('click'); };
    $('btn-parent').onclick = () => { Sound.play('click'); Hafazan.parentGate(() => Hafazan.openParentSettings(false)); };
    $('hz-lock').onclick = () => { Sound.play('click'); Hafazan.parentGate(() => Hafazan.openParentSettings(true)); };
    $('ps-done').onclick = () => { Sound.play('click'); $('parentset').classList.add('hidden'); this.updateStars(); };

    // tetapan
    const seg = $('set-dist');
    for (const r of DIST_OPTIONS) {
      const b = document.createElement('button');
      b.textContent = t('dist' + r);
      b.dataset.r = r;
      b.onclick = () => { Game.settings.dist = r; Game.applySettings(); this.syncSettings(); };
      seg.appendChild(b);
    }
    $('set-sens').oninput = e => { Game.settings.sens = parseFloat(e.target.value); Game.applySettings(); };
    $('set-sound').onclick = () => { Game.settings.sound = !Game.settings.sound; Game.applySettings(); this.syncSettings(); Sound.play('click'); };
    $('set-autojump').onclick = () => { Game.settings.autoJump = !Game.autoJump(); Game.applySettings(); this.syncSettings(); };
    $('set-touch').onclick = () => { Game.settings.touch = !Game.touchMode; Game.applySettings(); this.syncSettings(); };

    // skrol dengan jari & elak "klik" selepas menyeret
    document.querySelectorAll('.panel, .menu-wrap').forEach(enableTouchScroll);
    document.addEventListener('click', e => {
      if (performance.now() - this.dragGuard < 350) { e.stopPropagation(); e.preventDefault(); }
    }, true);

    for (const b of $('set-lang').children) b.onclick = () => { Sound.play('click'); this.setLang(b.dataset.lang); };
    for (const b of $('set-skin').children) b.onclick = () => {
      Sound.play('click'); Game.settings.skin = b.dataset.skin;
      if (b.dataset.skin === 'custom' && !Game.settings.robot) Game.settings.robot = RobotBuild.clean(null);
      saveSettings(Game.settings); this.syncSettings();
    };
    $('btn-robot-pause').onclick = () => Game.openRobot();
    RobotBuild.init();
    $('btn-lang-main').onclick = () => { Sound.unlock(); Sound.play('click'); this.setLang(LANG === 'en' ? 'ms' : 'en'); };

    this.buildHotbar();
    this.buildInventory();
    this.applyLang();
  },

  // ---------- Bahasa ----------
  setLang(lang) {
    LANG = lang === 'en' ? 'en' : 'ms';
    Game.settings.lang = LANG;
    saveSettings(Game.settings);
    this.applyLang();
  },
  applyLang() {
    applyI18n(document);
    $('subtitle-text').textContent = t('subtitle');
    for (const b of $('set-dist').children) b.textContent = t('dist' + b.dataset.r);
    for (const b of $('set-lang').children) b.classList.toggle('on', b.dataset.lang === LANG);
    this.renderSlots();
    this.buildInventory();
    if (this.catalogBuilt) {
      this.catalogBuilt = false;
      for (const d of BUILDINGS) d.card = null;
      if (Game.state === 'buildings') this.openCatalog();
    }
    this.syncSettings();
    this.updateStars();
    this.updateUndo();
    this.updateGear();
    if (Game.world && Game.player) { this.updateNight(Game); this.updateRaid(typeof Raid !== 'undefined' ? Raid : null, Mobs.list.filter(m => m.raid).length); this.updateBoss(WinterStorm.boss); }
    if (typeof Hafazan !== 'undefined' && Hafazan.ses) Hafazan.render();
  },

  show(id) {
    for (const s of ['menu', 'newworld', 'confirm', 'loading', 'pause', 'inventory', 'buildings', 'robotbuild', 'settings', 'help', 'faint']) {
      $(s).classList.toggle('hidden', s !== id);
    }
    this.current = id;
  },

  openSettings(from) { Sound.play('click'); this.returnTo = from; this.syncSettings(); this.show('settings'); },
  openHelp(from) { Sound.play('click'); this.returnTo = from; this.show('help'); },

  confirm(text, from, onYes) {
    this.returnTo = from;
    $('confirm-text').textContent = text;
    $('btn-confirm-yes').onclick = () => { Sound.play('click'); onYes(); };
    this.show('confirm');
  },

  syncSettings() {
    const s = Game.settings;
    for (const b of $('set-dist').children) b.classList.toggle('on', +b.dataset.r === Game.R);
    $('set-sens').value = s.sens;
    for (const b of $('set-skin').children) b.classList.toggle('on', b.dataset.skin === (s.skin === 'kid' ? 'kid' : s.skin === 'custom' && s.robot ? 'custom' : 'robot'));
    const tog = (el, on) => { el.textContent = on ? t('on') : t('off'); el.className = 'toggle ' + (on ? 'on' : 'off'); };
    tog($('set-sound'), s.sound);
    tog($('set-autojump'), Game.autoJump());
    tog($('set-touch'), Game.touchMode);
    tog($('set-night'), Game.nightOn());
    tog($('set-monsters'), Game.monstersOn());
    tog($('set-raids'), Game.settings.raids !== false);
  },

  renderSlots() {
    const box = $('slots');
    box.innerHTML = '';
    for (let n = 1; n <= NUM_SLOTS; n++) {
      const meta = Store.slotMeta(n);
      const row = document.createElement('div');
      row.className = 'slot' + (meta ? '' : ' empty');
      const play = document.createElement('button');
      play.className = 'play';
      if (meta) {
        const when = meta.updated ? new Date(meta.updated).toLocaleDateString(LANG === 'en' ? 'en-GB' : 'ms-MY', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
        play.innerHTML = `<span class="icon">${meta.type === 'flat' ? '🟩' : '🌳'}</span><span><b></b><small></small></span>`;
        play.querySelector('b').textContent = '▶ ' + worldLabel(meta.name);
        play.querySelector('small').textContent = (meta.type === 'flat' ? t('worldFlat') : t('worldNormal')) + (when ? ' · ' + when : '');
      } else {
        play.innerHTML = `<span class="icon">➕</span><span><b>${t('worldN', { n })}</b><small>${t('slotEmpty')}</small></span>`;
      }
      play.onclick = () => { Sound.unlock(); Sound.play('click'); Game.pickSlot(n); };
      row.appendChild(play);
      if (meta) {
        const del = document.createElement('button');
        del.className = 'del';
        del.textContent = '🗑️';
        del.title = t('deleteTitle');
        del.onclick = () => {
          Sound.play('click');
          this.confirm(t('confirmDelete', { name: worldLabel(meta.name) }), 'menu', () => {
            Store.deleteWorld(n);
            this.renderSlots();
            this.show('menu');
          });
        };
        row.appendChild(del);
      }
      box.appendChild(row);
    }
  },

  buildHotbar() {
    const hb = $('hotbar');
    hb.innerHTML = '';
    for (let i = 0; i < 9; i++) {
      const s = document.createElement('div');
      s.className = 'hslot';
      s.innerHTML = `<span class="num">${i + 1}</span><img alt="">`;
      const pick = e => { e.preventDefault(); e.stopPropagation(); Game.selectSlot(i); };
      s.addEventListener('touchstart', pick, { passive: false });
      s.addEventListener('mousedown', pick);
      hb.appendChild(s);
    }
  },

  updateHotbar() {
    const slots = $('hotbar').children;
    for (let i = 0; i < 9; i++) {
      const id = Game.hotbar[i];
      slots[i].classList.toggle('sel', i === Game.sel);
      const img = slots[i].querySelector('img');
      if (img.dataset.id !== String(id)) { img.src = BLOCK_ICONS[id] || ''; img.dataset.id = id; }
    }
  },

  buildInventory() {
    const grid = $('invgrid');
    grid.innerHTML = '';
    const header = text => { const h = document.createElement('div'); h.className = 'inv-sec'; h.textContent = text; grid.appendChild(h); };
    const list = [[t('secItems'), ITEM_ORDER], [t('secWear'), WEAR_ORDER], [t('secBlocks'), INVENTORY_ORDER]];
    for (const [title, ids] of list) {
    header(title);
    for (const id of ids) {
      const b = document.createElement('button');
      b.className = 'inv-item';
      b.innerHTML = `<img alt=""><span></span>`;
      b.querySelector('img').src = BLOCK_ICONS[id];
      b.querySelector('span').textContent = blockName(id);
      if (ITEM_INFO[id] && ITEM_INFO[id].type === 'wear') {
        b.dataset.wear = ITEM_INFO[id].slot;
        b.onclick = () => { Game.toggleWear(ITEM_INFO[id].slot); };
        grid.appendChild(b);
        continue;
      }
      b.onclick = () => {
        Game.hotbar[Game.sel] = id;
        this.updateHotbar();
        this.showBlockName(blockName(id));
        Sound.play('click');
        b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
      };
      grid.appendChild(b);
    }
    }
  },

  // ---------- Senjata dipegang, nyawa, malam, bintang ----------
  updateHeld() {
    const img = $('held').querySelector('img');
    const id = Game.hotbar[Game.sel];
    if (img.dataset.id !== String(id)) { img.src = BLOCK_ICONS[id] || ''; img.dataset.id = id; }
  },
  swing() {
    Game.swingT = 0.25;
    const h = $('held');
    h.classList.remove('swing'); void h.offsetWidth; h.classList.add('swing');
  },
  updateHearts() {
    const el = $('hearts');
    const hp = Game.health;
    let html = '';
    for (let i = 0; i < MAX_HEALTH / 2; i++) {
      const v = hp - i * 2;
      html += `<span class="${v >= 2 ? '' : v === 1 ? 'half' : 'empty'}">❤️</span>`;
    }
    if (el.dataset.hp !== String(hp)) { el.innerHTML = html; el.dataset.hp = hp; }
    el.classList.toggle('low', hp <= 6);
  },
  hurtFlash() {
    const f = $('hurtflash');
    f.classList.add('on');
    clearTimeout(this.hurtTimer);
    this.hurtTimer = setTimeout(() => f.classList.remove('on'), 120);
  },
  updateNight(game) {
    const el = $('nightbadge');
    const night = game.nightOn() && DayNight.isNight(game.dayTime);
    el.classList.toggle('hidden', !night);
    if (night) el.textContent = t('nightBadge') + (game.monstersOn() ? t('killed', { n: game.kills }) : '') + (game.trophies ? ' · 🏆 ' + game.trophies : '');
  },
  updateGear() {
    const g = Game.equip || {};
    const box = $('gear');
    let html = '';
    if (g.armor) html += `<img src="${BLOCK_ICONS[B.ARMOR]}" alt="">`;
    if (g.shield) html += `<img src="${BLOCK_ICONS[B.SHIELD]}" alt="">`;
    if (box.dataset.k !== html) { box.innerHTML = html; box.dataset.k = html; }
    box.classList.toggle('hidden', !html || !Game.monstersOn());
    const off = $('offhand');
    off.classList.toggle('hidden', !g.shield || Game.touchMode || Game.camMode > 0 || Game.overlay());
    const oi = off.querySelector('img');
    if (!oi.src) oi.src = BLOCK_ICONS[B.SHIELD];
    for (const b of document.querySelectorAll('#invgrid .inv-item[data-wear]')) b.classList.toggle('worn', !!g[b.dataset.wear]);
  },
  updateRaid(raid, alive) {
    const el = $('raidbar');
    el.classList.toggle('hidden', !raid || !raid.active);
    if (raid && raid.active) el.textContent = t('raidBar', { w: raid.wave, n: raid.waves, a: alive });
  },
  // bar nyawa boss (m = raksasa boss, atau null untuk sorok)
  updateBoss(m) {
    const el = $('bossbar');
    if (!m || m.dead || m.hp <= 0) { el.classList.add('hidden'); return; }
    const T = MOB_TYPES[m.type];
    el.classList.remove('hidden');
    el.classList.toggle('angry', !!m.enraged);
    $('boss-name').textContent = t('bossBar', { name: mobName(m.type) });
    $('boss-fill').style.width = Math.max(0, Math.round(m.hp / T.hp * 100)) + '%';
  },
  showSite(job) {
    $('sb-name').textContent = bName(job);
    $('sb-hint').classList.toggle('hidden', Game.touchMode);
    $('sitebar').classList.remove('hidden');
    this.updateSite(job);
  },
  updateSite(job) {
    const f = job.queue.length ? job.i / job.queue.length : 1;
    $('sb-fill').style.width = Math.round(f * 100) + '%';
    $('sb-pct').textContent = Math.round(f * 100) + '%';
  },
  hideSite() { $('sitebar').classList.add('hidden'); },
  updateStars() {
    const n = Hafazan.st ? Hafazan.st.stars : 0;
    $('menu-stars').textContent = n ? t('menuStars', { n }) : '';
    $('pause-stars').textContent = Hafazan.enabled()
      ? t('pauseStars', { n, m: Hafazan.st.interval })
      : t('pauseStarsOnly', { n });
  },

  // ---------- Katalog bangunan ----------
  openCatalog() {
    if (!this.catalogBuilt) {
      const grid = $('bldgrid');
      grid.innerHTML = '';
      for (const def of BUILDINGS) {
        Builder.blueprint(def);
        const b = document.createElement('button');
        b.className = 'bld-card';
        b.innerHTML = '<div class="thumb"></div><b></b><small></small>';
        b.querySelector('b').textContent = bName(def);
        b.querySelector('small').textContent = t('blocksCount', { n: def.count });
        b.onclick = () => Game.chooseBuilding(def);
        def.card = b;
        grid.appendChild(b);
      }
      this.catalogBuilt = true;
    }
    this.fillThumbs(true);
    this.updateUndo();
  },

  // Lukis gambar kecil satu demi satu supaya permainan tidak tersekat
  fillThumbs(urgent) {
    clearTimeout(this.thumbTimer);
    const next = BUILDINGS.find(d => !d.thumb || (d.card && !d.card.querySelector('canvas')));
    if (!next) return;
    const cv = Builder.thumbnail(next);
    if (next.card && !next.card.querySelector('canvas')) next.card.querySelector('.thumb').appendChild(cv);
    this.thumbTimer = setTimeout(() => this.fillThumbs(urgent), urgent ? 16 : 250);
  },

  prewarmThumbs() {
    clearTimeout(this.thumbTimer);
    this.thumbTimer = setTimeout(() => this.fillThumbs(false), 1500);
  },

  updateUndo() {
    const j = Game.lastBuild;
    const btn = $('btn-undo-build');
    btn.classList.toggle('hidden', !j);
    if (j) btn.textContent = t('undoBuild', { name: bName(j) });
  },

  showBuildBar(name) {
    $('bb-name').textContent = '🏠 ' + name;
    this.buildStatus = null;
    this.setBuildStatus('', true);
    $('buildbar').classList.remove('hidden');
  },
  hideBuildBar() { $('buildbar').classList.add('hidden'); },
  setBuildStatus(text, valid) {
    const key = text + valid;
    if (this.buildStatus === key) return;
    this.buildStatus = key;
    const el = $('bb-status');
    el.textContent = text ? '— ' + t(text) : '';
    $('buildbar').classList.toggle('bad', !valid);
  },

  showBlockName(text) {
    const el = $('blockname');
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(this.nameTimer);
    this.nameTimer = setTimeout(() => el.classList.remove('show'), 1400);
  },

  toast(text, ms) {
    const el = $('toast');
    el.textContent = text;
    el.classList.remove('hidden');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => el.classList.add('hidden'), ms || 2200);
  },

  setLoading(f) { $('loadbar').style.width = Math.round(f * 100) + '%'; },

  fatal(msg) {
    const el = $('fatal');
    el.textContent = msg;
    el.classList.remove('hidden');
  },
};
