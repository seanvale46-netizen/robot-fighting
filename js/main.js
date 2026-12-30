'use strict';
/* Gam UI: skrin menu, garaj, keputusan, tetapan ibu bapa dan gelung utama. */
(() => {
  const $ = id => document.getElementById(id);
  const app = $('app'), cv = $('cv');
  const isTouch = () => window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

  Save.load();
  Sfx.setEnabled(Save.d.settings.sound);
  Sfx.Music.setEnabled(Save.d.settings.music !== false);
  Game.init(cv);
  Rehat.bind();

  // ───────────── Saiz skrin ─────────────
  const safeProbe = document.createElement('div');
  safeProbe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;' +
    'padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
  document.body.appendChild(safeProbe);
  function safeInsets() {
    const cs = getComputedStyle(safeProbe), n = v => parseFloat(v) || 0;
    return { t: n(cs.paddingTop), r: n(cs.paddingRight), b: n(cs.paddingBottom), l: n(cs.paddingLeft) };
  }
  function layout() {
    const si = safeInsets();
    document.body.style.padding = `${si.t}px ${si.r}px ${si.b}px ${si.l}px`;
    if (window.scrollX || window.scrollY) window.scrollTo(0, 0);
    // Telefon tegak (atau kunci putaran hidup): game dipaparkan melintang, pusing telefon ke kiri untuk main
    const portrait = window.innerHeight > window.innerWidth && isTouch();
    const aw = window.innerWidth - si.l - si.r, ah = window.innerHeight - si.t - si.b;
    const vw = portrait ? ah : aw, vh = portrait ? aw : ah;
    let w = vw, h = vw * 9 / 16;
    if (h > vh) { h = vh; w = vh * 16 / 9; }
    w = Math.floor(w); h = Math.floor(h);
    app.style.width = w + 'px'; app.style.height = h + 'px';
    app.style.fontSize = (w / 960 * 16) + 'px';
    Game.resize(w, h, Math.min(2, window.devicePixelRatio || 1));
    app.style.transform = portrait ? 'rotate(90deg)' : '';
    document.body.classList.toggle('portrait', portrait);
  }
  window.addEventListener('resize', layout);
  window.addEventListener('orientationchange', () => setTimeout(layout, 200));
  layout();

  // ───────────── Skrin ─────────────
  const SCREENS = ['scr-menu', 'scr-result', 'scr-garage', 'scr-pause', 'scr-gate', 'scr-settings', 'scr-combos', 'scr-select', 'scr-build', 'scr-map'];
  let current = 'scr-menu';
  function show(id) {
    current = id;
    for (const s of SCREENS) $(s).classList.toggle('show', s === id);
    const fighting = id === null && Game.scene === 'fight';
    $('btn-pause').classList.toggle('hidden', !fighting);
    $('touch').classList.toggle('hidden', !(fighting && isTouch()));
    $('keys-hint').classList.add('hidden');
    if (!Rehat.active) Sfx.Music.play(Game.scene === 'fight' && (id === null || id === 'scr-pause' || id === 'scr-combos') ? 'fight' : 'menu');
    refreshInfo();
  }
  let pickLevel = null; // peringkat dipilih dari peta
  const starKey = L => ((L - 1) % Game.LEVELS) + 1;
  // 🪼 Dunia Fayyadh (peringkat 31–35) sentiasa terbuka: kemajuan di dalamnya disimpan berasingan (fayMax)
  const FAY_FIRST = 31, FAY_LAST = 35;
  const isFay = L => L >= FAY_FIRST && L <= FAY_LAST;
  const fayMax = () => Math.max(FAY_FIRST, Save.d.fayMax || 0);
  const reachFor = L => Math.max(Save.d.maxLevel, Save.d.level, isFay(L) ? fayMax() : 0);
  const totalStars = () => Object.values(Save.d.stars || {}).reduce((a, b) => a + (b || 0), 0);
  const SECRETS = () => Game.CHARS.filter(c => c.secret);
  function checkSecret() {
    for (const c of SECRETS()) if (totalStars() >= c.secret && !Save.d.chars.includes(c.id)) {
      Save.d.chars.push(c.id); Save.save(); Sfx.play('buy');
      setTimeout(() => toast(`🤫 ROBOT RAHSIA terbuka: ${c.ikon} ${c.nama}! Pilih dia di ▶ MAIN.`), 400);
    }
  }
  function refreshInfo() {
    document.querySelectorAll('.coin-val').forEach(e => e.textContent = Save.d.coins);
    const li = Game.levelInfo(Save.d.level);
    $('play-level').textContent = li.wd.ikon + ' Peringkat ' + Save.d.level;
    $('gar-level').textContent = 'Peringkat ' + Save.d.level;
    $('btn-sound').textContent = Save.d.settings.sound ? '🔊' : '🔇';
    $('btn-music').textContent = Save.d.settings.music !== false ? '🎵' : '🎵✖';
    $('sel-level').textContent = 'Peringkat ' + (pickLevel || Save.d.level);
  }
  function fmt(s) { s = Math.max(0, Math.ceil(s)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }

  function goMenu() { Game.setPaused(false); Game.showMenu(); show('scr-menu'); }
  function goGarage() { Game.setPaused(false); Game.showGarage(); buildGarage(); show('scr-garage'); }
  function fight(level) {
    Sfx.unlock(); pickLevel = null;
    Game.startLevel(level || Save.d.level);
    $('tc-special-ico').textContent = gloveOn() ? '🧤' : Game.charInfo(Save.d.char).powerIkon;
    $('tc-tf-ico').textContent = Game.charInfo(Save.d.char).vehIkon || '🔄';
    show(null);
    if (!isTouch()) { $('keys-hint').classList.remove('hidden'); clearTimeout(fight._t); fight._t = setTimeout(() => $('keys-hint').classList.add('hidden'), 7000); }
  }

  // ───────────── Keputusan ─────────────
  let lastResult = null;
  Game.cb.onResult = r => {
    lastResult = r;
    let coins;
    if (r.win) {
      coins = 80 + r.level * 20;
      const perfect = r.hpPct >= 0.7;
      if (perfect) coins += 50;
      Save.d.stats.wins++;
      const early = isFay(r.level) && Save.d.level < FAY_FIRST;
      if (isFay(r.level)) Save.d.fayMax = Math.max(fayMax(), r.level + 1);
      if (r.level >= Save.d.level && !early) Save.d.level = r.level + 1;
      Save.d.maxLevel = Math.max(Save.d.maxLevel, Save.d.level);
      r.next = early && r.level === FAY_LAST ? Save.d.level : r.level + 1;
      $('res-title').textContent = '🏆 MENANG!';
      $('res-title').className = 'win';
      const li = Game.levelInfo(r.level), nx = Game.levelInfo(r.level + 1);
      if (li.boss) coins += 150;
      const DF = Game.diffNow();
      if (DF.coin > 1) coins = Math.round(coins * DF.coin);
      const st = 1 + (r.hpPct >= 0.4 ? 1 : 0) + (r.hpPct >= 0.7 ? 1 : 0), key = starKey(r.level), prev = (Save.d.stars || {})[key] || 0;
      Save.d.stars = Save.d.stars || {}; Save.d.stars[key] = Math.max(prev, st);
      $('res-stars').innerHTML = [0, 1, 2].map(i => `<span class="${i < st ? '' : 'off'}">⭐</span>`).join('') +
        `<small>${st > prev ? (prev ? 'Rekod bintang baharu! ' : '') : ''}${st < 3 ? 'Menang dengan nyawa lebih banyak untuk ⭐⭐⭐' : 'SEMPURNA! ⭐⭐⭐'}</small>`;
      $('res-stars').classList.remove('hidden');
      $('res-msg').innerHTML = `Kamu kalahkan <b>${r.enemy}</b>!` + (perfect ? '<br>⭐ Bonus hebat: nyawa masih banyak! (+50)' : '') +
        (DF.coin > 1 ? `<br>${DF.ikon} Bonus tahap ${DF.nama}: syiling ×${DF.coin}!` : '') +
        (early && r.level === FAY_LAST ? '<br>🏆 TAHNIAH! Kamu tamatkan 🪼 Dunia Fayyadh! (+150)' :
          li.final ? `<br>🏆 TAHNIAH! Kamu tamatkan SEMUA ${Game.WORLDS.length} dunia! Pusingan seterusnya lebih kuat!` :
          li.boss ? `<br>👑 BOS ${li.wd.ikon} ${li.wd.nama} kalah! (+150) Dunia baharu terbuka: <b>${nx.wd.ikon} ${nx.wd.nama}</b>!` : '') +
        (li.boss && !(Save.d.chests || {})[li.world] ? '<br>🎁 <b>Peti harta</b> menunggu di 🗺️ Peta!' : '');
      $('res-next').textContent = '▶ Peringkat ' + r.next;
    } else {
      coins = 25;
      Save.d.stats.losses++;
      $('res-stars').classList.add('hidden');
      $('res-title').textContent = '💥 ALAMAK, KALAH!';
      $('res-title').className = 'lose';
      $('res-msg').innerHTML = `<b>${r.enemy}</b> terlalu kuat kali ini.<br>Jangan putus asa! Naik taraf robot di 🔧 Garaj, atau belajar 📚 untuk dapat lebih syiling.` +
        (Game.diffNow().id !== 'mudah' ? `<br>🎚️ Terlalu susah? Tukar tahap kesukaran ke 🟢 Mudah di 🗺️ Peta atau 🤖 Pilih Robot.` : '');
      $('res-next').textContent = '🔁 Cuba Lagi';
    }
    Save.d.coins += coins;
    Save.save();
    if (r.win) checkSecret();
    $('res-coins').textContent = `+${coins} 🪙`;
    show('scr-result');
    Sfx.play('coin');
  };

  // ───────────── Garaj ─────────────
  const UPG = [
    { id: 'kuasa', ikon: '💪', nama: 'Kuasa Tumbukan', desc: 'Serangan lebih kuat' },
    { id: 'perisai', ikon: '🛡️', nama: 'Perisai Besi', desc: 'Nyawa lebih banyak & lebih tahan' },
    { id: 'laju', ikon: '🚀', nama: 'Enjin Pendorong', desc: 'Bergerak lebih laju' },
    { id: 'tenaga', ikon: '⚡', nama: 'Teras Tenaga', desc: 'Kuasa khas cepat penuh' },
  ];
  const MAXL = 10;
  const cost = l => Math.round((120 + l * 80 + l * l * 40) / 10) * 10;

  let garTab = 'upg';
  function setTab(t) {
    garTab = t;
    document.querySelectorAll('#gar-tabs .tab').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
    for (const id of ['upg', 'skin', 'glove', 'shield']) $('tab-' + id).classList.toggle('hidden', id !== t);
  }
  document.querySelectorAll('#gar-tabs .tab').forEach(b => b.addEventListener('click', () => { Sfx.play('click'); setTab(b.dataset.tab); }));

  function buildGarage() {
    if (!['upg', 'skin', 'glove', 'shield'].includes(garTab)) garTab = 'upg';
    setTab(garTab);
    buildGlove();
    buildShields();
    const ul = $('upg-list');
    ul.innerHTML = '';
    for (const u of UPG) {
      const lv = Save.d.upg[u.id];
      const c = cost(lv), maxed = lv >= MAXL;
      const row = document.createElement('div');
      row.className = 'upg';
      row.innerHTML = `<div class="upg-ico">${u.ikon}</div>
        <div class="upg-info"><b>${u.nama}</b><span>${u.desc}</span>
        <div class="lv">${Array.from({ length: MAXL }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div></div>`;
      const b = document.createElement('button');
      b.className = 'btn buy ' + (maxed ? 'gray' : Save.d.coins >= c ? 'primary' : 'locked');
      b.innerHTML = maxed ? 'MAKS ⭐' : `⬆ 🪙 ${c}`;
      b.disabled = maxed;
      b.addEventListener('click', () => {
        if (Save.d.coins < c) { Sfx.play('wrong'); toast('Syiling tidak cukup! Main atau belajar 📚 untuk dapat lebih 🪙'); return; }
        Save.d.coins -= c; Save.d.upg[u.id]++; Save.save();
        Sfx.play('buy');
        Game.showGarage();
        buildGarage(); refreshInfo();
      });
      row.appendChild(b);
      ul.appendChild(row);
    }
    const sl = $('skin-list');
    sl.innerHTML = '';
    Game.SKINS.forEach((s, i) => {
      const own = Save.d.skins.includes(i), on = Save.d.skin === i;
      const b = document.createElement('button');
      b.className = 'skin' + (on ? ' on' : '') + (own ? '' : ' lock');
      const cd = Game.charInfo(Save.d.char).d;
      b.style.setProperty('--m', i === 0 ? cd.main : s.main); b.style.setProperty('--a', i === 0 ? cd.accent : s.accent);
      b.title = s.nama;
      b.innerHTML = `<span class="sw"></span><small>${own ? s.nama : '🪙 ' + s.harga}</small>`;
      b.addEventListener('click', () => {
        if (!own) {
          if (Save.d.coins < s.harga) { Sfx.play('wrong'); toast('Syiling tidak cukup untuk cat ini!'); return; }
          Save.d.coins -= s.harga; Save.d.skins.push(i); Sfx.play('buy');
        } else Sfx.play('click');
        Save.d.skin = i; Save.save();
        Game.refreshLook();
        buildGarage(); refreshInfo();
      });
      sl.appendChild(b);
    });
  }

  // ───────────── 🛡️ Pelindung (beli di Garaj) ─────────────
  const SHIELDS = [
    { id: 'ais', ikon: '❄️', nama: 'Pelindung Ais', desc: 'Kubah ais tahan semua pukulan musuh 6 saat. Bila pecah, musuh jadi BEKU!', btn: '❄️' },
    { id: 'kawasan', ikon: '🌐', nama: 'Pelindung Kawasan Besar', desc: 'Kubah emas gergasi 7 saat. Musuh terpelanting keluar, peluru musuh hancur!', btn: '🌐' },
  ];
  const ownShield = id => !!(Save.d.shields && Save.d.shields[id]);
  function buildShields() {
    const ul = $('shield-list');
    ul.innerHTML = '';
    for (const s of SHIELDS) {
      const own = ownShield(s.id), price = Game.SHIELD_PRICE[s.id];
      const row = document.createElement('div');
      row.className = 'upg';
      row.innerHTML = `<div class="upg-ico">${s.ikon}</div>
        <div class="upg-info"><b>${s.nama}</b><span>${s.desc}</span>
        <span class="shield-own">${own ? `✔ Milik kamu — tekan butang ${s.btn} masa berlawan` : 'Untuk semua robot kamu'}</span></div>`;
      const b = document.createElement('button');
      b.className = 'btn buy ' + (own ? 'gray' : Save.d.coins >= price ? 'primary' : 'locked');
      b.innerHTML = own ? '✔ ADA' : `🔓 🪙 ${price}`;
      b.disabled = own;
      b.addEventListener('click', () => {
        if (Save.d.coins < price) { Sfx.play('wrong'); toast(`Syiling tidak cukup! Perlu 🪙 ${price}. Main atau belajar 📚 untuk dapat lebih 🪙`); return; }
        Save.d.coins -= price; Save.d.shields = Object.assign({ ais: false, kawasan: false }, Save.d.shields, { [s.id]: true }); Save.save();
        Sfx.play('buy'); toast(`${s.ikon} ${s.nama} milik kamu! Tekan butang ${s.btn} masa berlawan.`);
        buildGarage(); refreshInfo();
      });
      row.appendChild(b);
      ul.appendChild(row);
    }
  }
  // butang pelindung yang belum dibeli: beritahu cara dapat
  function shieldLocked(k) {
    const id = k === 'iceshield' ? 'ais' : k === 'zone' ? 'kawasan' : null;
    if (!id || ownShield(id)) return false;
    const s = SHIELDS.find(x => x.id === id);
    Sfx.play('wrong'); toast(`🔒 ${s.ikon} ${s.nama}: beli di 🔧 Garaj → 🛡️ Pelindung (🪙 ${Game.SHIELD_PRICE[id]})`);
    return true;
  }

  // ───────────── Sarung Tangan Kosmik ─────────────
  const CORE_PRICE = 400;
  const gloveOn = () => !!Save.d.glove && (Save.d.cores || 0) >= 6;
  function buildGlove() {
    const n = Save.d.cores || 0, done = n >= 6;
    $('glove-box').innerHTML = `
      <div class="glove-cores">${Game.CORES.map((c, i) => `<div class="core ${i < n ? 'on' : ''}" style="--c:${c.c}"><span></span><small>${c.nama}</small></div>`).join('')}</div>
      <p class="glove-txt">${done ? '🧤 <b>Sarung Tangan Kosmik</b> sudah lengkap! Pakai untuk tukar kuasa ⚡ mana-mana robot.'
        : `Kumpul <b>6 Teras Kosmik</b> (${n}/6). Dapat <b>1 teras</b> setiap kali habis 📚 Masa Rehat, atau beli dengan 🪙.`}</p>
      <p class="glove-txt small">Serangan ⚡: 6 teras menyala &amp; menyerang satu demi satu, kemudian <b>Tinju Kosmik</b> gergasi. HYPER ⭐ kekal HYPER khas robot kamu sendiri.</p>`;
    const btn = $('glove-btn');
    btn.disabled = false;
    if (!done) { btn.innerHTML = `💎 Beli 1 Teras — 🪙 ${CORE_PRICE}`; btn.className = 'btn ' + (Save.d.coins >= CORE_PRICE ? 'primary' : 'locked'); }
    else if (Save.d.glove) { btn.textContent = '✖ Tanggalkan Sarung Tangan'; btn.className = 'btn gray'; }
    else { btn.textContent = '🧤 Pakai Sarung Tangan'; btn.className = 'btn green'; }
  }
  $('glove-btn').addEventListener('click', () => {
    Sfx.unlock();
    const n = Save.d.cores || 0;
    if (n < 6) {
      if (Save.d.coins < CORE_PRICE) { Sfx.play('wrong'); toast('Syiling tidak cukup! Main atau belajar 📚 untuk dapat Teras Kosmik'); return; }
      Save.d.coins -= CORE_PRICE; Save.d.cores = n + 1; Sfx.play('buy');
      toast(Save.d.cores === 6 ? '🧤 Sarung Tangan Kosmik LENGKAP!' : `💎 Teras Kosmik ${Save.d.cores}/6`);
    } else {
      Save.d.glove = !Save.d.glove; Sfx.play(Save.d.glove ? 'superCharge' : 'click');
      toast(Save.d.glove ? '🧤 Sarung Tangan Kosmik dipakai!' : 'Sarung tangan ditanggalkan');
    }
    Save.save();
    Game.refreshLook();
    buildGarage(); refreshInfo();
  });

  let toastT = null;
  function toast(msg) {
    let t = document.querySelector('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; app.appendChild(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2200);
  }

  // ───────────── Peta Pengembaraan ─────────────
  const NODE_POS = [[22, 86], [74, 70], [26, 52], [74, 35], [48, 13]];
  function openChest(wi) {
    if ((Save.d.chests || {})[wi]) return;
    const reward = 300 + wi * 150, w = Game.WORLDS[wi];
    Save.d.chests = Save.d.chests || {}; Save.d.chests[wi] = true; Save.d.coins += reward; Save.save();
    const box = $('chest-box'), msg = $('chest-msg'), ok = $('chest-ok');
    box.textContent = '🎁'; box.className = 'chest-box shake'; msg.textContent = `Peti harta ${w.ikon} ${w.nama}...`; ok.classList.add('hidden');
    $('chest-pop').classList.remove('hidden'); Sfx.play('charge');
    setTimeout(() => {
      box.textContent = '💰'; box.className = 'chest-box pop'; msg.textContent = `+${reward} 🪙 SYILING!`; ok.classList.remove('hidden');
      Sfx.play('coin'); Sfx.play('buy'); refreshInfo();
    }, 900);
  }
  // 🎚️ pilihan tahap kesukaran (di Peta & Pilih Robot)
  const DIFF_TIP = { mudah: 'musuh macam biasa', sederhana: 'musuh lebih bijak & kuat (bonus syiling ×1.3)', sukar: 'musuh SANGAT bijak, laju & kuat! (bonus syiling ×1.7)',
    ekstrem: 'EKSTREM! Musuh 2 kali ganda kuat & hampir tak pernah tersilap! (bonus syiling ×2.2)', mustahil: 'MUSTAHIL (Impossible)! Musuh PALING KUAT, mula dengan kuasa penuh! Berani? (bonus syiling ×3)' };
  function renderDiff() {
    const cur = Game.diffNow().id;
    document.querySelectorAll('.diff-pick').forEach(el => {
      el.innerHTML = Object.values(Game.DIFF).map(D => `<button class="dp${D.id === cur ? ' on' : ''}" data-diff="${D.id}" style="--dc:${D.c}" aria-pressed="${D.id === cur}" title="Tahap ${D.nama}">${D.ikon}<span>${D.nama}</span></button>`).join('');
    });
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('.diff-pick [data-diff]');
    if (!b) return;
    Sfx.unlock(); Sfx.play('click');
    Save.d.diff = b.dataset.diff; Save.save(); renderDiff();
    const D = Game.diffNow(); toast(`${D.ikon} Tahap ${D.nama}: ${DIFF_TIP[D.id]}`);
  });
  function openMap() {
    renderDiff();
    checkSecret();
    $('chest-pop').classList.add('hidden');
    Game.showMenu();
    buildMap();
    show('scr-map');
    const now = document.querySelector('#map-worlds .map-node.now');
    const card = now ? now.closest('.map-world') : null;
    if (card) $('map-worlds').scrollLeft = card.offsetLeft - $('map-worlds').offsetLeft - 8;
  }
  function buildMap() {
    const box = $('map-worlds'), max = Math.max(Save.d.maxLevel, Save.d.level), cur = Save.d.level;
    let h = '';
    Game.WORLDS.forEach((w, wi) => {
      const first = wi * 5 + 1, open = first <= reachFor(first);
      const line = NODE_POS.map(([x, y]) => `${x},${y}`).join(' ');
      const th = Game.worldThumb(w.themes[4]);
      h += `<div class="map-world thumb${open ? '' : ' lock'}" style="--c:${w.col};${th ? `background-image:linear-gradient(180deg, rgba(10,14,30,.05), rgba(10,14,30,.25) 45%, rgba(10,14,30,.85)), url(${th})` : ''}"><h3>${w.ikon} Dunia ${wi + 1}<small>${w.nama}</small></h3><div class="map-path">` +
        `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="${line}" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="2.2" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/></svg>`;
      for (let i = 0; i < 5; i++) {
        const L = first + i, li = Game.levelInfo(L), lock = L > reachFor(L), done = L < reachFor(L) && !(isFay(L) && cur < FAY_FIRST && L >= fayMax()), now = L === cur || (isFay(L) && cur < FAY_FIRST && L === fayMax());
        const [x, y] = NODE_POS[i];
        h += `<button class="map-node${li.boss ? ' boss' : ''}${lock ? ' lock' : ''}${done ? ' done' : ''}${now && !lock ? ' now' : ''}" data-lv="${L}" style="left:${x}%;top:${y}%">` +
          `<b>${lock ? '🔒' : li.boss ? '👑' : L}</b><span class="st">${'⭐'.repeat((Save.d.stars || {})[L] || 0)}</span><small>${li.boss ? 'BOS ' : ''}${li.m.nama}</small></button>`;
      }
      h += '</div>';
      if (first + 4 < reachFor(first)) h += (Save.d.chests || {})[wi] ? '<span class="map-chest got">✔ 🎁</span>' : `<button class="map-chest" data-w="${wi}">🎁 BUKA!</button>`;
      h += '</div>';
    });
    box.innerHTML = h;
    box.querySelectorAll('button.map-chest').forEach(b => b.addEventListener('click', () => openChest(+b.dataset.w)));
    const sec = SECRETS().find(c => !Save.d.chars.includes(c.id));
    $('map-stars').textContent = `⭐ ${totalStars()}` + (sec ? ` • 🤫 ${Math.min(totalStars(), sec.secret)}/${sec.secret}` : '');
    box.querySelectorAll('.map-node').forEach(b => b.addEventListener('click', () => {
      const L = +b.dataset.lv;
      if (L > reachFor(L)) { Sfx.play('wrong'); toast('🔒 Kalahkan peringkat sebelumnya dulu!'); return; }
      Sfx.play('click'); pickLevel = L; openSelect();
    }));
    const li = Game.levelInfo(cur);
    $('map-level').textContent = `${li.wd.ikon} Peringkat ${cur}` + (cur > Game.LEVELS ? ` (Pusingan ${li.loop + 1})` : '');
  }

  // ───────────── Pilih robot ─────────────
  let viewChar = Save.d.char;
  const pct = (v, lo, hi) => Math.round(Math.max(0.08, Math.min(1, (v - lo) / (hi - lo))) * 100);
  function openSelect(viewId) {
    renderDiff();
    // robot istimewa terbuka percuma selepas mengalahkan peringkat tertentu
    for (const c of Game.CHARS) {
      if (c.unlockLevel && (c.unlockLevel >= FAY_FIRST ? reachFor(c.unlockLevel) : Save.d.maxLevel) > c.unlockLevel && !Save.d.chars.includes(c.id)) {
        Save.d.chars.push(c.id); Save.save();
        setTimeout(() => toast(`${c.ikon} ${c.nama} terbuka! Kamu sudah kalahkan Peringkat ${c.unlockLevel}.`), 300);
      }
    }
    viewChar = viewId || Save.d.char;
    Game.showGarage(viewChar);
    if (viewChar === 'gabung') Game.playGabung();
    buildSelect();
    refreshInfo();
    show('scr-select');
  }
  function buildSelect() {
    const grid = $('char-grid');
    grid.innerHTML = '';
    const addBuildCard = () => {
      for (const slot of SLOTS) {
        const id = slot.id, built = !!(Save.d[id] && Save.d[id].built);
        const b = document.createElement('button'), cc = built ? Game.charInfo(id) : null;
        b.className = 'char-card build' + (viewChar === id ? ' view' : '') + (Save.d.char === id ? ' mine' : '');
        b.style.setProperty('--m', cc ? cc.d.main : '#4ea4ff'); b.style.setProperty('--a', cc ? cc.d.accent : '#ffd23f');
        b.innerHTML = `<span class="cc-sw">${slot.ikon}</span><span><b>${cc ? cc.nama : slot.label.toUpperCase()}</b><small>${!cc ? 'Cipta sendiri! ✨' : Save.d.char === id ? '✔ Dipilih' : slot.label}</small></span>`;
        b.addEventListener('click', () => {
          Sfx.play('click');
          if (!built) { openBuild(id); return; }
          viewChar = id; Game.showGarage(id); buildSelect();
        });
        grid.appendChild(b);
      }
      // 🤝 kad robot gabungan
      const gb = !!(Save.d.gabung && Save.d.gabung.built), gc = gb ? Game.charInfo('gabung') : null;
      const b = document.createElement('button');
      b.className = 'char-card build gabung' + (viewChar === 'gabung' ? ' view' : '') + (Save.d.char === 'gabung' ? ' mine' : '');
      b.style.setProperty('--m', gc ? gc.d.main : '#ff9f1c'); b.style.setProperty('--a', gc ? gc.d.accent : '#ffd23f');
      b.innerHTML = `<span class="cc-sw">🤝</span><span><b>${gc ? gc.nama : 'GABUNG ROBOT'}</b><small>${!gc ? 'Gabung 5 robot jadi 1! ✨' : Save.d.char === 'gabung' ? '✔ Dipilih' : 'Robot gabungan'}</small></span>`;
      b.addEventListener('click', () => {
        Sfx.play('click');
        if (!gb) { openGabung(); return; }
        viewChar = 'gabung'; Game.showGarage('gabung'); Game.playGabung(); buildSelect();
      });
      grid.appendChild(b);
    };
    let buildCardDone = false;
    for (const c of Game.CHARS) {
      if (c.unlockLevel && !buildCardDone) { buildCardDone = true; addBuildCard(); }
      const own = Save.d.chars.includes(c.id);
      if (c.secret && !own) {
        const b = document.createElement('button');
        b.className = 'char-card lock secret';
        b.innerHTML = `<span class="cc-sw">🤫</span><span><b>ROBOT RAHSIA ???</b><small>🔒 Kumpul ${c.secret} ⭐ (${Math.min(totalStars(), c.secret)}/${c.secret})</small></span>`;
        b.addEventListener('click', () => { Sfx.play('wrong'); toast(`🤫 Robot rahsia! Kumpul ${c.secret} ⭐ di 🗺️ Peta untuk buka. Kamu ada ${totalStars()} ⭐`); });
        grid.appendChild(b);
        continue;
      }
      const b = document.createElement('button');
      b.className = 'char-card' + (c.id === viewChar ? ' view' : '') + (c.id === Save.d.char ? ' mine' : '') + (own ? '' : ' lock') + (c.unlockLevel ? ' boss' : '');
      const pc = own ? Game.charInfo(c.id).d : c.d;
      b.style.setProperty('--m', pc.main); b.style.setProperty('--a', pc.accent);
      b.innerHTML = `<span class="cc-sw">${c.ikon}</span><span><b>${c.nama}</b><small>${c.id === Save.d.char ? '✔ Dipilih' : own ? 'Milik kamu' : '🔒 🪙 ' + c.harga + (c.unlockLevel ? ` atau kalahkan Peringkat ${c.unlockLevel}` : '')}</small></span>`;
      b.addEventListener('click', () => { Sfx.play('click'); viewChar = c.id; Game.showGarage(c.id); buildSelect(); });
      grid.appendChild(b);
    }
    const ci = Game.charInfo(viewChar), own = Save.d.chars.includes(viewChar);
    $('char-info').innerHTML = `<h3>${ci.ikon} ${ci.nama}</h3><div class="ci-type">${ci.jenis}</div>
      <div class="stats3">
        <span>❤️ Nyawa</span><span class="sb"><i style="width:${pct(ci.stat.hp, 0.7, 1.35)}%"></i></span>
        <span>💪 Kuasa</span><span class="sb"><i style="width:${pct(ci.stat.dmg, 0.75, 1.25)}%"></i></span>
        <span>🚀 Laju</span><span class="sb"><i style="width:${pct(ci.stat.spd, 0.7, 1.35)}%"></i></span>
      </div>
      <div class="moves">
        <span class="mk">▶ + 👊</span><span><b>${ci.fpName}</b> ${ci.fpDesc}</span>
        <span class="mk">▶ + 🦶</span><span><b>${ci.fkName}</b> ${ci.fkDesc}</span>
        <span class="mk">🦶 👊</span><span><b>${ci.sigName}</b> ${ci.sigDesc}</span>
        <span class="mk">⚡ Kuasa</span><span>${gloveOn() ? '<b>🧤 Sarung Tangan Kosmik</b> (dipakai, ganti ' + ci.powerIkon + ' ' + ci.powerName + ')' : `<b>${ci.powerIkon} ${ci.powerName}</b> ${ci.powerDesc}`}</span>
        <span class="mk">⭐ HYPER</span><span><b>${ci.superIkon} ${ci.superName}</b> ${ci.superDesc}</span>
        <span class="mk">🔄 Tukar</span><span><b>${ci.vehIkon} ${ci.vehName}</b> 👊 ${ci.vehGun}, 🦶 ${ci.vehWeapon}, ▶👊 rempuh</span>
      </div>`;
    const act = $('sel-action');
    $('sel-build').classList.toggle('hidden', !SLOTS.some(x => x.id === viewChar) && viewChar !== 'gabung');
    $('sel-paint').classList.toggle('hidden', !(own && Game.baseChar(viewChar)));
    if (viewChar === Save.d.char) { act.textContent = '✔ Dipilih'; act.disabled = true; act.className = 'btn green'; }
    else if (own) { act.textContent = '✔ Pilih robot ini'; act.disabled = false; act.className = 'btn blue'; }
    else { act.innerHTML = `🔓 Beli 🪙 ${ci.harga}`; act.disabled = false; act.className = 'btn ' + (Save.d.coins >= ci.harga ? 'primary' : 'locked'); }
    refreshInfo();
  }
  function selectAction() {
    const ci = Game.charInfo(viewChar), sc = Game.CHARS.find(c => c.id === viewChar);
    if (sc && sc.secret && !Save.d.chars.includes(viewChar)) { Sfx.play('wrong'); return; }
    if (!Save.d.chars.includes(viewChar)) {
      if (Save.d.coins < ci.harga) { Sfx.play('wrong'); toast('Syiling tidak cukup! Main atau belajar 📚 untuk dapat lebih 🪙'); return; }
      Save.d.coins -= ci.harga; Save.d.chars.push(viewChar); Sfx.play('buy');
      toast(`${ci.ikon} ${ci.nama} kini milik kamu!`);
    } else Sfx.play('click');
    Save.d.char = viewChar; Save.save();
    Game.showGarage(viewChar);
    buildSelect();
  }

  // ───────────── Semak versi baharu (supaya phone tak guna salinan lama) ─────────────
  const APP_V = 53;
  $('ver-tag').textContent = 'v' + APP_V;
  function checkVersion(auto) {
    fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).then(j => {
      if (!j || !(j.v > APP_V)) return;
      // alamat unik setiap kali, supaya telefon tak guna salinan lama halaman dari cache
      const keep = (/[?&](dunia=|fayyadh)/.test(location.search) ? '&dunia=fayyadh' : '') + ((location.search.match(/[?&](bina=[12]|bengkel)/) || [])[0] || '').replace('?', '&');
      const go = () => location.replace(location.pathname + '?v=' + j.v + keep + '&t=' + Date.now());
      // muat semula automatik sekali sahaja semasa buka game (elak gelung jika pelayan masih lama)
      let tried = false; try { tried = sessionStorage.getItem('rp-upd') === String(j.v); sessionStorage.setItem('rp-upd', String(j.v)); } catch (e) { tried = true; }
      if (auto && !tried) { go(); return; }
      const b = $('btn-update'); b.classList.remove('hidden'); b.onclick = go;
    }).catch(() => {});
  }
  checkVersion(true);
  // 🌈 HADIAH: robot TOPI PELANGI (lukisan Syahmi) percuma untuk semua pemain
  if (!Save.d.chars.includes('topipelangi')) { Save.d.chars.push('topipelangi'); Save.save(); setTimeout(() => toast('🌈 HADIAH! Robot lukisan Syahmi, TOPI ZEK YEAH, kini milik kamu. Pilih di ▶ MAIN!'), 2600); }
  // 🐘 HADIAH: GAJAH PERKASA (Haiwan Perkasa) percuma untuk semua pemain
  if (!Save.d.chars.includes('gajah')) { Save.d.chars.push('gajah'); Save.save(); setTimeout(() => toast('🐘 HADIAH! GAJAH PERKASA kini milik kamu! Haiwan Perkasa lain: 🐯 Harimau, 🐻 Beruang Madu & 🦘 Kanggaru. Pilih di ▶ MAIN!'), 3700); }
  // ⛏️ HADIAH: GERUDI PERKASA (tangan gerudi) percuma untuk semua pemain
  if (!Save.d.chars.includes('gerudi')) { Save.d.chars.push('gerudi'); Save.save(); setTimeout(() => toast('⛏️ HADIAH! Robot baharu GERUDI PERKASA kini milik kamu: Tumbukan Gerudi & HYPER TUMBUKAN GERUDI LANGIT! Pilih di ▶ MAIN!'), 4800); }
  // 🔥 HADIAH: robot BARA (kawal api) percuma untuk semua pemain
  if (!Save.d.chars.includes('bara')) { Save.d.chars.push('bara'); Save.save(); setTimeout(() => toast('🔥 HADIAH! Robot BARA (Kawal Api) kini milik kamu. Pilih di MAIN!'), 1500); }
  setInterval(() => { if (Game.scene !== 'fight') checkVersion(false); }, 180000);

  // ───────────── Bengkel Bina Robot ─────────────
  const B = Game.BUILD;
  // dua robot ciptaan, setiap satu ada butang sendiri di atas menu
  const SLOTS = [{ id: 'custom', label: 'Robot Syahmi', ikon: '🛠️' }, { id: 'custom2', label: 'Robot Pemain 2', ikon: '🔧' }];
  let draft = null, bdTab = 'head', bdSlot = 'custom', bdMode = 'custom';
  const previewDraft = (d, veh, fx) => bdMode === 'gabung' ? Game.previewGabung(d, false) : bdMode === 'paint' ? Game.previewPaint(bdSlot, d, fx) : Game.previewCustom(d, veh, fx, bdSlot);
  const TABS_CUSTOM = $('bd-tabs').innerHTML;
  const endPreviews = () => { Game.endCustomPreview(); Game.endGabungPreview(); Game.endPaintPreview(); };
  function setBdMode(m, tabs) {
    bdMode = m;
    $('bd-tabs').innerHTML = m === 'custom' ? TABS_CUSTOM : tabs;
    $('scr-build').querySelector('.bd-name').classList.toggle('hidden', m === 'paint');
  }
  // saiz istimewa (🏔️ Super Gergasi) terbuka selepas kalahkan peringkat tertentu
  const szOpen = z => !z.lvl || Save.d.maxLevel > z.lvl;
  const clone = o => JSON.parse(JSON.stringify(o));
  const powerOpen = pw => Save.d.chars.includes(Game.powerOwner(pw).id) || Save.d.chars.includes('gerhana') || Save.d.chars.includes('superduper');
  const owns = id => Save.d.chars.includes(id);
  // senarai SUPER yang boleh dipasang pada robot ciptaan (satu bagi setiap robot)
  const SUP_LIST = (() => {
    const seen = new Set(), out = [];
    for (const c of Game.CHARS) {
      if (c.secret) continue;
      const t = c.sup || (c.power === 'semua' ? 'gerhana' : c.power);
      if (seen.has(t) || !Game.SUPERS[t]) continue;
      seen.add(t); const i = Game.charInfo(c.id);
      out.push({ t, owner: c, nama: i.superName, ikon: i.superIkon });
    }
    // SUPER khas Bengkel (di bawah sekali) — terbuka untuk semua
    for (const [t, tag] of [['api1000', '🔥 HYPER KHAS'], ['ais1200', '❄️ HYPER KHAS'], ['laser1000', '💥 HYPER KHAS'], ['gerhana1000', '👑 PALING ISTIMEWA'], ['pedangkilat', '⚡ HYPER KHAS']]) {
      if (!Game.SUPERS[t] || seen.has(t)) continue;
      seen.add(t); out.push({ t, owner: null, tag, nama: Game.SUPERS[t].nama, ikon: Game.SUPERS[t].ikon });
    }
    return out;
  })();
  const supOpen = t => { const o = SUP_LIST.find(x => x.t === t); return !!o && (!o.owner || owns(o.owner.id) || owns('superduper') || (owns('gerhana') && t !== 'duper')); };
  const rpick = a => a[Math.floor(Math.random() * a.length)];
  const randName = () => rpick(B.nama1) + ' ' + rpick(B.nama2);
  function openBuild(slot) {
    setBdMode('custom');
    bdSlot = SLOTS.some(x => x.id === slot) ? slot : 'custom';
    const sl = SLOTS.find(x => x.id === bdSlot);
    $('bd-title').textContent = `${sl.ikon} ${sl.label.toUpperCase()}`;
    draft = Object.assign(clone(B.def), Save.d[bdSlot] ? clone(Save.d[bdSlot]) : {});
    if (!powerOpen(draft.power)) draft.power = 'laser';
    if (draft.sup && !supOpen(draft.sup)) delete draft.sup;
    bdTab = 'head';
    showName();
    previewDraft(draft, false);
    renderBuild();
    show('scr-build');
  }
  function bdChanged(fx) {
    Sfx.play('click');
    previewDraft(draft, bdTab === 'veh', fx !== false);
    renderBuild();
  }
  // 🦸 pilihan jubah (dikongsi Bengkel, Gabung Robot & Ubah Suai)
  // first = pilihan tambahan di depan (cth. Ikut badan / Rupa asal); cur = jubah dipilih; col = warna jubah
  function capeOpts(first, cur, col, title) {
    const opt = (on, ikon, label, v) => `<button class="bd-opt${on ? ' on' : ''}" data-cape="${v}"><span>${ikon}</span><small>${label}</small></button>`;
    let h = `<div class="bd-h">${title || '🦸 Pilih jubah (kain berkibar di belakang robot):'}</div><div class="bd-grid c5 cape-grid">` +
      first.map(([v, ik, nm]) => opt(cur === v, ik, nm, v)).join('') +
      B.capes.map(([v, ik, nm]) => opt(cur === v, ik, nm, v)).join('') + '</div>';
    if (cur === 'wira' || cur === 'koyak') {
      const c = col || B.capeColors[0];
      h += `<div class="bd-sw-row"><b>🎨 Warna jubah</b>` + B.capeColors.map(k => `<button class="bd-sw${c === k ? ' on' : ''}" style="--c:${k}" data-capec="${k}" aria-label="Warna jubah ${k}"></button>`).join('') + '</div>';
    }
    if (cur === 'x') h += '<div class="bd-moves">✖️ <b>KAIN X yang kuat!</b> Tumbukan biasa 👊 jadi SANGAT KUAT (hampir 2 kali ganda) — KEPUM! (Bukan kuasa ⚡.)</div>';
    return h;
  }
  function renderBuild() {
    document.querySelectorAll('#bd-tabs .tab').forEach(t => t.classList.toggle('on', t.dataset.tab === bdTab));
    if (bdMode === 'gabung') { renderGabung(); return; }
    if (bdMode === 'paint') { renderPaint(); return; }
    const box = $('bd-opts');
    const opt = (on, ikon, label, extra, cls) => `<button class="bd-opt${on ? ' on' : ''}${cls ? ' ' + cls : ''}" ${extra}><span>${ikon}</span><small>${label}</small></button>`;
    let h = '';
    if (bdTab === 'head') {
      h = '<div class="bd-h">Pilih kepala robot kamu:</div><div class="bd-grid">' +
        B.heads.map(([id, ik, nm]) => opt(draft.head === id, ik, nm, `data-head="${id}"`)).join('') + '</div>';
    } else if (bdTab === 'body') {
      const bar = v => '▮'.repeat(Math.round(v * 4)) ;
      h = '<div class="bd-h">Jenis badan:</div><div class="bd-grid c3">' +
        Object.entries(B.bodies).map(([id, b]) => `<button class="bd-opt${draft.body === id ? ' on' : ''}" data-body="${id}"><span>${b.ikon}</span><small><b>${b.nama}</b><br>${b.desc}<br>❤️ ${bar(b.stat.hp)}<br>💪 ${bar(b.stat.dmg)}<br>🚀 ${bar(b.stat.spd)}</small></button>`).join('') + '</div>' +
        '<div class="bd-h">📏 Saiz robot:</div><div class="bd-grid c4">' +
        Object.entries(B.sizes).map(([id, z]) => opt((draft.sz || 'biasa') === id, z.ikon, z.nama + (szOpen(z) ? '' : `<br>🔒 Kalahkan Peringkat ${z.lvl}`), `data-sz="${id}"`)).join('') + '</div>' +
        '<div class="bd-h">Aksesori (tekan untuk pasang / tanggal, boleh pasang semua!):</div><div class="bd-grid c4">' +
        B.gear.map(([id, ik, nm]) => opt(draft.gear && draft.gear[id], ik, nm + (draft.gear && draft.gear[id] ? ' ✔' : ''), `data-gear="${id}"`)).join('') + '</div>';
    } else if (bdTab === 'color') {
      // fb = warna asal bila belum dipilih (kaki ikut badan / hiasan)
      const row = (key, label, fb) => {
        const val = draft[key] || (fb && draft[fb]) || '#ffffff';
        const own = !B.colors[key].includes(val);
        return `<div class="bd-sw-row"><b>${label}</b><label class="bd-sw pick${own ? ' on' : ''}" style="--c:${own ? val : '#fff'}" aria-label="${label} pilih sendiri"><input type="color" data-pick="${key}" value="${val}"></label>` +
          B.colors[key].map(c => `<button class="bd-sw${val === c ? ' on' : ''}" style="--c:${c}" data-ck="${key}" data-c="${c}" aria-label="${label} ${c}"></button>`).join('') + '</div>';
      };
      h = '<div class="bd-h">Tekan 🌈 untuk campur warna sendiri (apa-apa warna!):</div>' + row('main', '🎨 Badan') + row('metal', '🔩 Besi') + row('accent', '✨ Hiasan') + row('glow', '💡 Cahaya') + row('leg', '🦵 Kaki', 'main') + row('leg2', '🦵 Kaki 2', 'accent');
    } else if (bdTab === 'cape') {
      h = capeOpts([['', '🚫', 'Tiada']], draft.cape || '', draft.capeC);
    } else if (bdTab === 'veh') {
      h = '<div class="bd-h">Tekan 🔄 dalam pertarungan untuk bertukar jadi:</div><div class="bd-grid c4">' +
        Object.entries(Game.VEHICLES).map(([id, v]) => opt(draft.veh === id, v.ikon, `<b>${v.nama}</b><br>👊 ${v.n1}<br>🦶 ${v.n2}`, `data-veh="${id}"`)).join('') + '</div>';
    } else if (bdTab === 'power') {
      const ci = Game.charInfo(Game.powerOwner(draft.power).id);
      h = '<div class="bd-h">Kuasa ⚡ &amp; HYPER ⭐ (kuasa robot yang kamu ada):</div><div class="bd-grid c2">' +
        Game.POWER_IDS.map(pw => {
          const P = Game.POWERS[pw], open = powerOpen(pw), own = Game.powerOwner(pw);
          return `<button class="bd-opt wide${draft.power === pw ? ' on' : ''}${open ? '' : ' lock'}" data-power="${pw}"><span>${open ? P.ikon : '🔒'}</span><small><b>${P.nama}</b>${open ? '⭐ ' + P.sup : 'Beli ' + own.ikon + ' ' + own.nama + ' dulu'}</small></button>`;
        }).join('') + '</div>' +
        `<div class="bd-moves">Jurus ikut kuasa: ▶👊 <b>${ci.fpName}</b> • ▶🦶 <b>${ci.fkName}</b> • 🦶👊 <b>${ci.sigName}</b></div>` +
        '<div class="bd-h">⭐ HYPER: campur dengan HYPER robot lain!</div><div class="bd-grid c2">' +
        opt(!draft.sup, '⚡', `<b>Ikut kuasa ⚡</b>⭐ ${Game.POWERS[draft.power].sup}`, 'data-sup=""', 'wide') +
        SUP_LIST.map(o => {
          const open = supOpen(o.t);
          const sub = !o.owner ? o.tag : open ? o.owner.ikon + ' ' + o.owner.nama : 'Beli ' + o.owner.ikon + ' ' + o.owner.nama + ' dulu';
          return `<button class="bd-opt wide${draft.sup === o.t ? ' on' : ''}${open ? '' : ' lock'}${o.owner ? '' : ' khas'}" data-sup="${o.t}"><span>${open ? o.ikon : '🔒'}</span><small><b>${o.nama}</b>${sub}</small></button>`;
        }).join('') + '</div>';
    }
    box.innerHTML = h;
  }
  $('bd-opts').addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t || !draft) return;
    const ds = t.dataset;
    if (bdMode === 'gabung') { gabungClick(ds); return; }
    if (bdMode === 'paint') { paintClick(ds); return; }
    if (ds.head) draft.head = ds.head;
    else if (ds.body) draft.body = ds.body;
    else if (ds.sz) {
      const z = B.sizes[ds.sz];
      if (z && !szOpen(z)) { Sfx.play('wrong'); toast(`🔒 ${z.ikon} ${z.nama} terbuka selepas kamu kalahkan Peringkat ${z.lvl}!`); return; }
      draft.sz = ds.sz;
      if (z && z.lvl) toast(`${z.ikon} ${z.nama.toUpperCase()}! Robot kamu hampir setinggi skrin!`);
    }
    else if (ds.sup != null) {
      if (ds.sup && !supOpen(ds.sup)) { Sfx.play('wrong'); const o = SUP_LIST.find(x => x.t === ds.sup); if (!o || !o.owner) return; toast(`🔒 Beli ${o.owner.ikon} ${o.owner.nama} dulu untuk guna HYPER ini`); return; }
      if (ds.sup) draft.sup = ds.sup; else delete draft.sup;
    }
    else if (ds.gear) { draft.gear = draft.gear || {}; draft.gear[ds.gear] = !draft.gear[ds.gear]; }
    else if (ds.cape != null) { if (ds.cape) draft.cape = ds.cape; else delete draft.cape; }
    else if (ds.capec) draft.capeC = ds.capec;
    else if (ds.ck) draft[ds.ck] = ds.c;
    else if (ds.veh) draft.veh = ds.veh;
    else if (ds.power) {
      if (!powerOpen(ds.power)) { Sfx.play('wrong'); const o = Game.powerOwner(ds.power); toast(`🔒 Beli ${o.ikon} ${o.nama} dulu untuk guna kuasa ini`); return; }
      draft.power = ds.power;
    } else return;
    bdChanged();
  });
  // warna sendiri (🌈): kemas kini pratonton tanpa lukis semula senarai (supaya pemilih warna kekal terbuka)
  $('bd-opts').addEventListener('input', e => {
    const t = e.target, key = t.dataset && t.dataset.pick; if (!key || !draft) return;
    if (!/^#[0-9a-f]{6}$/i.test(t.value)) return;
    draft[key] = t.value;
    const l = t.parentNode; l.style.setProperty('--c', t.value); l.classList.add('on');
    l.parentNode.querySelectorAll('button.bd-sw').forEach(x => x.classList.remove('on'));
    previewDraft(draft, false, false);
  });
  $('bd-opts').addEventListener('change', e => { if (e.target.dataset && e.target.dataset.pick && draft) { Sfx.play('click'); previewDraft(draft, false, true); } });
  $('bd-tabs').addEventListener('click', e => {
    const t = e.target.closest('.tab'); if (!t || !draft) return;
    bdTab = t.dataset.tab; Sfx.play('click');
    if (bdMode === 'custom') previewDraft(draft, bdTab === 'veh', false);
    renderBuild();
  });
  const cleanName = v => String(v || '').toUpperCase().replace(/[<>&"]/g, '').replace(/\s+/g, ' ').trim().slice(0, B.maxNama);
  function showName() {
    const el = $('bd-nama-txt'), n = draft.nama.length;
    el.textContent = draft.nama;
    el.style.fontSize = n > 30 ? '.62em' : n > 22 ? '.75em' : n > 15 ? '.88em' : '';
  }
  $('bd-nama').addEventListener('click', () => {
    Sfx.play('click');
    const v = window.prompt(`Nama robot kamu (boleh panjang, sampai ${B.maxNama} huruf):`, draft.nama);
    if (v != null && cleanName(v)) { draft.nama = cleanName(v); showName(); }
    if (window.scrollY) window.scrollTo(0, 0);
  });
  $('bd-nama-r').addEventListener('click', () => { draft.nama = bdMode === 'gabung' ? randGbName() : randName(); showName(); Sfx.play('click'); });
  $('bd-rand').addEventListener('click', () => {
    if (bdMode === 'gabung') { gabungRandom(); return; }
    if (bdMode === 'paint') { paintRandom(); return; }
    const open = Game.POWER_IDS.filter(powerOpen);
    draft.head = rpick(B.heads)[0]; draft.body = rpick(Object.keys(B.bodies));
    for (const k of ['main', 'metal', 'accent', 'glow']) draft[k] = rpick(B.colors[k]);
    draft.gear = {}; for (const [g] of B.gear) if (Math.random() < 0.3) draft.gear[g] = true;
    if (Math.random() < 0.45) { draft.cape = rpick(B.capes)[0]; draft.capeC = rpick(B.capeColors); } else delete draft.cape;
    draft.veh = rpick(Object.keys(Game.VEHICLES)); draft.power = rpick(open);
    draft.sz = rpick(Object.keys(B.sizes).filter(k => szOpen(B.sizes[k])));
    const sups = SUP_LIST.filter(o => supOpen(o.t));
    if (Math.random() < 0.5 && sups.length) draft.sup = rpick(sups).t; else delete draft.sup;
    draft.nama = randName(); showName();
    Sfx.play('transform');
    previewDraft(draft, bdTab === 'veh', true);
    renderBuild();
  });
  $('bd-save').addEventListener('click', () => {
    if (bdMode === 'gabung') { gabungSave(); return; }
    if (bdMode === 'paint') { paintSave(); return; }
    draft.nama = cleanName(draft.nama) || 'ROBOT SAYA';
    draft.built = true;
    Save.d[bdSlot] = clone(draft);
    if (!Save.d.chars.includes(bdSlot)) Save.d.chars.push(bdSlot);
    Save.d.char = bdSlot; Save.save();
    Game.endCustomPreview();
    Sfx.play('buy');
    toast(`🛠️ ${draft.nama} siap dibina!`);
    openSelect();
  });
  $('bd-back').addEventListener('click', () => { Sfx.play('click'); const back = bdMode === 'paint' ? bdSlot : bdMode === 'gabung' && Save.d.gabung && Save.d.gabung.built ? 'gabung' : null; endPreviews(); openSelect(back); });

  // ───────────── 🤝 GABUNG ROBOT: pilih 5 robot milik kamu untuk bercantum ─────────────
  const GB_TABS = '<button class="tab on" data-tab="head">🗣️ Kepala</button><button class="tab" data-tab="torso">🛡️ Badan</button>' +
    '<button class="tab" data-tab="arms">💪 Tangan</button><button class="tab" data-tab="leg">🦵 Kaki</button><button class="tab" data-tab="gbcape">🦸 Jubah</button><button class="tab" data-tab="gbpower">⚡ Kuasa &amp; 🔄</button>';
  const GB_NAMA = ['GABUNGAN', 'MEGA', 'TITAN', 'ULTRA', 'RAKSASA', 'MAHA', 'GERGASI'];
  const randGbName = () => rpick(GB_NAMA) + ' ' + rpick(B.nama1) + (Math.random() < 0.5 ? ' ' + rpick(B.nama2) : '');
  // robot yang boleh digabung: robot milik kamu + robot ciptaan yang sudah dibina
  const gbOwned = () => Game.CHARS.filter(c => owns(c.id)).map(c => c.id).concat(SLOTS.filter(x => Save.d[x.id] && Save.d[x.id].built).map(x => x.id));
  const gbPartIds = () => [...new Set(Game.GB_PARTS.map(([k]) => draft[k]))];
  function gbFix() {
    const ok = gbOwned();
    for (const [k] of Game.GB_PARTS) if (!ok.includes(draft[k])) draft[k] = ok[0] || 'perkasa';
    const ids = gbPartIds();
    for (const k of ['pw', 'sup', 'veh']) if (!ids.includes(draft[k])) draft[k] = draft.torso;
  }
  function openGabung() {
    setBdMode('gabung', GB_TABS);
    bdSlot = 'gabung';
    $('bd-title').textContent = '🤝 GABUNG ROBOT';
    draft = Object.assign(clone(Game.GB_DEF), Save.d.gabung ? clone(Save.d.gabung) : {});
    if (!Save.d.gabung) { const o = gbOwned(); Game.GB_PARTS.forEach(([k], i) => { draft[k] = o[i % o.length]; }); draft.pw = draft.sup = draft.veh = draft.torso; }
    gbFix();
    bdTab = 'head';
    showName();
    Game.previewGabung(draft, true);
    renderBuild();
    show('scr-build');
    if (gbOwned().length < 3) setTimeout(() => toast('💡 Beli atau bina lebih banyak robot supaya gabungan lebih hebat! Robot yang sama boleh dipakai lebih sekali.'), 600);
  }
  function renderGabung() {
    const box = $('bd-opts');
    const own = gbOwned(), ci = id => Game.charInfo(id);
    const card = (k, id, sub) => { const c = ci(id); return `<button class="bd-opt gb-opt${draft[k] === id ? ' on' : ''}" data-gp="${k}" data-id="${id}" style="--m:${c.d.main};--a:${c.d.accent}"><span>${c.ikon}</span><small><b>${c.nama}</b>${sub ? '<br>' + sub : ''}</small></button>`; };
    const grid = k => '<div class="bd-grid gb-grid">' + own.map(id => card(k, id)).join('') + '</div>';
    const play = '<div class="gb-top"><button class="btn primary small" data-gplay="1">▶ Tengok GABUNG!</button><span class="gb-sum">' +
      Game.GB_PARTS.map(([k, ik]) => `${ik} ${ci(draft[k]).ikon}`).join(' &nbsp;') + '</span></div>';
    let h = play;
    if (bdTab === 'head') h += '<div class="bd-h">🗣️ Kepala gabungan datang dari robot:</div>' + grid('head');
    else if (bdTab === 'torso') h += '<div class="bd-h">🛡️ Badan (dada, jet, jubah) datang dari robot:</div>' + grid('torso');
    else if (bdTab === 'arms') h += '<div class="bd-h">💪 Tangan Kanan (depan) dari robot:</div>' + grid('armF') + '<div class="bd-h">🤜 Tangan Kiri (belakang) dari robot:</div>' + grid('armB');
    else if (bdTab === 'leg') h += '<div class="bd-h">🦵 Kaki datang dari robot:</div>' + grid('leg');
    else if (bdTab === 'gbcape') h += capeOpts([['', '🛡️', 'Ikut badan'], ['tiada', '🚫', 'Tiada']], draft.cape || '', draft.capeC, '🦸 Jubah robot gabungan (Ikut badan = jubah robot badan, jika ada):');
    else {
      const ids = gbPartIds();
      const row = (k, label, sub) => `<div class="bd-h">${label}</div><div class="bd-grid gb-grid">` + ids.map(id => card(k, id, sub(ci(id)))).join('') + '</div>';
      h += row('pw', '⚡ Kuasa dari robot mana? (hanya robot dalam gabungan)', c => `${c.powerIkon} ${c.powerName}`) +
        row('sup', '⭐ HYPER dari robot mana?', c => `${c.superIkon} ${c.superName}`) +
        row('veh', '🔄 Tukar bentuk jadi kenderaan robot mana?', c => `${c.vehIkon} ${c.vehName}`);
      const g = Game.charInfo('gabung');
      h += `<div class="bd-moves">Jurus gabungan: ▶👊 <b>${g.fpName}</b> (tangan kanan) • ▶🦶 <b>${g.fkName}</b> (kaki) • 🦶👊 <b>${g.sigName}</b> (badan)</div>`;
    }
    box.innerHTML = h;
  }
  function gabungClick(ds) {
    if (ds.gplay) { Sfx.play('transform'); Game.previewGabung(draft, true); return; }
    if (ds.cape != null || ds.capec) {
      if (ds.capec) draft.capeC = ds.capec; else if (ds.cape) draft.cape = ds.cape; else delete draft.cape;
      Sfx.play('click'); Game.previewGabung(draft, false); renderBuild(); return;
    }
    if (!ds.gp || !ds.id) return;
    draft[ds.gp] = ds.id;
    gbFix();
    Sfx.play('click');
    const part = Game.GB_PARTS.some(([k]) => k === ds.gp);
    Game.previewGabung(draft, part);
    renderBuild();
  }
  function gabungRandom() {
    const o = gbOwned();
    for (const [k] of Game.GB_PARTS) draft[k] = rpick(o);
    const ids = gbPartIds();
    draft.pw = rpick(ids); draft.sup = rpick(ids); draft.veh = rpick(ids);
    if (Math.random() < 0.6) { draft.cape = rpick(B.capes)[0]; draft.capeC = rpick(B.capeColors); } else delete draft.cape;
    draft.nama = randGbName(); showName();
    Sfx.play('transform');
    Game.previewGabung(draft, true);
    renderBuild();
  }
  function gabungSave() {
    draft.nama = cleanName(draft.nama) || Game.GB_DEF.nama;
    draft.built = true;
    gbFix();
    Save.d.gabung = clone(draft);
    if (!Save.d.chars.includes('gabung')) Save.d.chars.push('gabung');
    Save.d.char = 'gabung'; Save.save();
    Game.endGabungPreview();
    Sfx.play('buy');
    toast(`🤝 ${draft.nama} siap digabung! Tekan ▶ LAWAN untuk tengok robot bercantum.`);
    openSelect('gabung');
  }

  // ───────────── 🎨 UBAH SUAI: tukar warna, aksesori & saiz mana-mana robot milik kamu ─────────────
  const PAINT_TABS = '<button class="tab on" data-tab="pcolor">🎨 Warna</button><button class="tab" data-tab="pgear">🧩 Aksesori</button><button class="tab" data-tab="pcape">🦸 Jubah</button><button class="tab" data-tab="psize">📏 Saiz</button>';
  function openPaint(id) {
    const base = Game.baseChar(id);
    if (!base || !owns(id)) return;
    setBdMode('paint', PAINT_TABS);
    bdSlot = id;
    $('bd-title').textContent = `🎨 ${base.nama}`;
    draft = Save.d.paint && Save.d.paint[id] ? clone(Save.d.paint[id]) : {};
    bdTab = 'pcolor';
    Game.previewPaint(id, draft, false);
    renderBuild();
    show('scr-build');
  }
  function renderPaint() {
    const base = Game.baseChar(bdSlot), bd = base.d, box = $('bd-opts');
    const opt = (on, ikon, label, extra) => `<button class="bd-opt${on ? ' on' : ''}" ${extra}><span>${ikon}</span><small>${label}</small></button>`;
    let h = '';
    if (bdTab === 'pcolor') {
      const row = (key, label, fb) => {
        const val = draft[key] || bd[key] || (fb && (draft[fb] || bd[fb])) || '#ffffff';
        const own = !B.colors[key].includes(val);
        return `<div class="bd-sw-row"><b>${label}</b><label class="bd-sw pick${own ? ' on' : ''}" style="--c:${own ? val : '#fff'}" aria-label="${label} pilih sendiri"><input type="color" data-pick="${key}" value="${val}"></label>` +
          B.colors[key].map(c => `<button class="bd-sw${val === c ? ' on' : ''}" style="--c:${c}" data-ck="${key}" data-c="${c}" aria-label="${label} ${c}"></button>`).join('') + '</div>';
      };
      h = '<div class="gb-top"><span class="bd-h">Tekan warna untuk cat robot ini. 🌈 = campur warna sendiri.</span><button class="btn gray small" data-preset="reset">↺ Rupa asal</button></div>' +
        row('main', '🎨 Badan') + row('metal', '🔩 Besi') + row('accent', '✨ Hiasan') + row('glow', '💡 Cahaya') + row('leg', '🦵 Kaki', 'main') + row('leg2', '🦵 Kaki 2', 'accent');
    } else if (bdTab === 'pgear') {
      const on = g => (draft.gear && draft.gear[g] != null) ? draft.gear[g] : !!bd[g];
      h = '<div class="bd-h">Aksesori (tekan untuk pasang / tanggal):</div><div class="bd-grid c4">' +
        B.gear.map(([g, ik, nm]) => opt(on(g), ik, nm + (on(g) ? ' ✔' : ''), `data-pgear="${g}"`)).join('') + '</div>';
    } else if (bdTab === 'pcape') {
      h = capeOpts([['', '↺', 'Rupa asal'], ['tiada', '🚫', 'Tiada']], draft.cape || '', draft.capeC);
    } else {
      h = '<div class="bd-h">📏 Saiz robot (hanya rupa; Super Gergasi lebih kuat sedikit):</div><div class="bd-grid c4">' +
        Object.entries(B.sizes).filter(([id]) => id !== 'kecil' || true).map(([id, z]) => opt((draft.sz || 'biasa') === id, z.ikon, z.nama + (szOpen(z) ? '' : `<br>🔒 Kalahkan Peringkat ${z.lvl}`), `data-psz="${id}"`)).join('') + '</div>';
    }
    box.innerHTML = h;
  }
  function paintClick(ds) {
    if (ds.preset === 'reset') { draft = {}; Sfx.play('transform'); Game.previewPaint(bdSlot, draft, true); renderBuild(); return; }
    if (ds.ck) draft[ds.ck] = ds.c;
    else if (ds.capec) draft.capeC = ds.capec;
    else if (ds.cape != null) { if (ds.cape) draft.cape = ds.cape; else delete draft.cape; }
    else if (ds.pgear) {
      const bd = Game.baseChar(bdSlot).d, cur = (draft.gear && draft.gear[ds.pgear] != null) ? draft.gear[ds.pgear] : !!bd[ds.pgear];
      draft.gear = draft.gear || {}; draft.gear[ds.pgear] = !cur;
    } else if (ds.psz) {
      const z = B.sizes[ds.psz];
      if (z && !szOpen(z)) { Sfx.play('wrong'); toast(`🔒 ${z.ikon} ${z.nama} terbuka selepas kamu kalahkan Peringkat ${z.lvl}!`); return; }
      draft.sz = ds.psz;
    } else return;
    Sfx.play('click');
    Game.previewPaint(bdSlot, draft, true);
    renderBuild();
  }
  function paintRandom() {
    for (const k of ['main', 'metal', 'accent', 'glow']) draft[k] = rpick(B.colors[k]);
    if (Math.random() < 0.5) { draft.leg = rpick(B.colors.leg); draft.leg2 = rpick(B.colors.leg2); } else { delete draft.leg; delete draft.leg2; }
    Sfx.play('transform');
    Game.previewPaint(bdSlot, draft, true);
    renderBuild();
  }
  function paintSave() {
    Save.d.paint = Save.d.paint || {};
    if (Object.keys(draft).length) Save.d.paint[bdSlot] = clone(draft); else delete Save.d.paint[bdSlot];
    Save.save();
    Game.endPaintPreview();
    Sfx.play('buy');
    const c = Game.baseChar(bdSlot);
    toast(Object.keys(draft).length ? `🎨 ${c.nama} siap diubah suai!` : `↺ ${c.nama} kembali ke rupa asal.`);
    openSelect(bdSlot);
  }

  // ───────────── Senarai jurus & kombo ─────────────
  let comboReturn = 'scr-menu';
  function openCombos(from) {
    comboReturn = from;
    const item = (k, n, d) => `<div class="combo-item"><div class="combo-keys">${k}</div><div><b>${n}</b><span>${d || ''}</span></div></div>`;
    const ci = Game.charInfo(Save.d.char);
    $('char-moves-title').textContent = `⭐ Jurus Khas ${ci.nama}`;
    $('char-moves').innerHTML = item('▶ + 👊', ci.fpName, ci.fpDesc) + item('▶ + 🦶', ci.fkName, ci.fkDesc) + item('🦶 👊', ci.sigName, ci.sigDesc) +
      (gloveOn() ? item('🧤', 'Sarung Tangan Kosmik', '6 teras menyerang + Tinju Kosmik') + item('⭐', ci.superIkon + ' HYPER ' + ci.superName, ci.superDesc + ' (bila bar emas ⭐ penuh)')
        : item('⚡', ci.powerName, ci.powerDesc) + item('⭐', ci.superIkon + ' HYPER ' + ci.superName, ci.superDesc + ' (bila bar emas ⭐ penuh)')) +
      item('🔄 ➜ 👊', ci.vehGun, `Senjata tembak ${ci.vehIkon} ${ci.vehName}`) + item('🔄 ➜ 🦶', ci.vehWeapon, `Senjata berat ${ci.vehName}`) + item('🔄 ➜ ▶👊', 'Rempuhan', 'Rempuh musuh dengan kenderaan');
    $('combo-list').innerHTML = Game.COMBOS.map(c => item(c.keys, c.nama, c.desc)).join('');
    show('scr-combos');
  }

  // ───────────── Pintu ibu bapa & tetapan ─────────────
  let gateAns = 0, gateIn = '', gateReturn = 'scr-menu';
  function openGate() {
    gateReturn = current || 'scr-menu';
    const a = 6 + Math.floor(Math.random() * 7), b = 6 + Math.floor(Math.random() * 4);
    gateAns = a * b; gateIn = '';
    $('gate-q').textContent = `${a} × ${b}`;
    $('gate-a').textContent = '?';
    show('scr-gate');
  }
  function buildPad() {
    const pad = $('gate-pad');
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK'].forEach(k => {
      const b = document.createElement('button');
      b.className = 'btn ' + (k === 'OK' ? 'primary' : 'gray');
      b.textContent = k;
      b.addEventListener('click', () => {
        Sfx.play('click');
        if (k === '⌫') gateIn = gateIn.slice(0, -1);
        else if (k === 'OK') {
          if (+gateIn === gateAns) { openSettings(); return; }
          gateIn = ''; Sfx.play('wrong');
          const g = $('gate-a'); g.classList.remove('shake'); void g.offsetWidth; g.classList.add('shake');
        } else if (gateIn.length < 3) gateIn += k;
        $('gate-a').textContent = gateIn || '?';
      });
      pad.appendChild(b);
    });
  }
  function seg(el, values, cur, label, onPick) {
    el.innerHTML = '';
    for (const v of values) {
      const b = document.createElement('button');
      b.className = 'btn small ' + (v === cur ? 'primary' : 'gray');
      b.textContent = label(v);
      b.addEventListener('click', () => { Sfx.play('click'); onPick(v); });
      el.appendChild(b);
    }
  }
  function openSettings() {
    const S = Save.d.settings;
    seg($('set-interval'), [5, 10, 15, 20], S.intervalMin, v => v + ' minit', v => { S.intervalMin = v; Save.save(); openSettings(); });
    seg($('set-per'), [1, 2, 3, 4, 5], S.perSubject, v => v + ' soalan', v => { S.perSubject = v; Save.save(); openSettings(); });
    const box = $('set-subjects');
    box.innerHTML = '';
    for (const s of Subjek.SENARAI) {
      const on = S.subjects[s.id] !== false;
      const b = document.createElement('button');
      b.className = 'chip toggle' + (on ? ' on' : '');
      b.style.setProperty('--c', s.warna);
      b.textContent = (on ? '✔ ' : '✖ ') + s.ikon + ' ' + s.nama;
      b.addEventListener('click', () => {
        const count = Subjek.SENARAI.filter(x => S.subjects[x.id] !== false).length;
        if (on && count <= 1) { toast('Sekurang-kurangnya satu subjek mesti dipilih.'); return; }
        S.subjects[s.id] = !on; Save.save(); Sfx.play('click'); openSettings();
      });
      box.appendChild(b);
    }
    const st = Save.d.stats;
    $('set-stats').innerHTML = `📊 Rehat selesai: <b>${st.breaks}</b> &nbsp;•&nbsp; Jawapan betul (cubaan pertama): <b>${st.correct}</b>/<b>${st.answered}</b> &nbsp;•&nbsp; Menang: <b>${st.wins}</b> &nbsp;•&nbsp; Kalah: <b>${st.losses}</b>`;
    show('scr-settings');
  }

  // ───────────── Butang ─────────────
  const on = (id, fn) => $(id).addEventListener('click', e => { Sfx.unlock(); fn(e); });
  on('btn-play', () => { Sfx.play('click'); openMap(); });
  on('map-go', () => { Sfx.play('click'); pickLevel = null; openSelect(); });
  on('map-menu', () => { Sfx.play('click'); goMenu(); });
  on('map-fay', () => {
    Sfx.play('click');
    const cards = document.querySelectorAll('#map-worlds .map-world'), card = cards[cards.length - 1];
    if (card) $('map-worlds').scrollTo({ left: card.offsetLeft - $('map-worlds').offsetLeft - 8, behavior: 'smooth' });
  });
  on('chest-ok', () => { Sfx.play('click'); $('chest-pop').classList.add('hidden'); buildMap(); });
  on('res-map', () => { Sfx.play('click'); openMap(); });
  on('gar-char', () => { Sfx.play('click'); openSelect(); });
  on('sel-action', () => selectAction());
  on('sel-fight', () => { Sfx.play('click'); fight(pickLevel || Save.d.level); });
  on('sel-menu', () => { Sfx.play('click'); goMenu(); });
  on('btn-music', () => {
    Save.d.settings.music = Save.d.settings.music === false; Save.save();
    Sfx.Music.setEnabled(Save.d.settings.music); refreshInfo(); Sfx.play('click');
  });
  on('btn-garage', () => { Sfx.play('click'); goGarage(); });
  on('btn-build', () => { Sfx.play('click'); openBuild('custom'); });
  on('btn-build1', () => { Sfx.play('click'); openBuild('custom'); });
  on('btn-build2', () => { Sfx.play('click'); openBuild('custom2'); });
  on('sel-build', () => { Sfx.play('click'); if (viewChar === 'gabung') openGabung(); else openBuild(viewChar); });
  on('sel-paint', () => { Sfx.play('click'); openPaint(viewChar); });
  on('btn-gabung', () => { Sfx.play('click'); openGabung(); });
  on('btn-learn', () => { Sfx.play('click'); Rehat.start(true); });
  on('btn-parent', () => { Sfx.play('click'); openGate(); });
  on('btn-combos', () => { Sfx.play('click'); openCombos('scr-menu'); });
  on('pause-combos', () => { Sfx.play('click'); openCombos('scr-pause'); });
  on('combos-back', () => { Sfx.play('click'); show(comboReturn); });
  on('btn-sound', () => {
    Save.d.settings.sound = !Save.d.settings.sound; Save.save();
    Sfx.setEnabled(Save.d.settings.sound); refreshInfo(); Sfx.play('click');
  });
  on('res-next', () => { Sfx.play('click'); fight(lastResult && lastResult.win ? (lastResult.next || lastResult.level + 1) : (lastResult ? lastResult.level : Save.d.level)); });
  on('res-garage', () => { Sfx.play('click'); goGarage(); });
  on('res-menu', () => { Sfx.play('click'); goMenu(); });
  on('gar-fight', () => { Sfx.play('click'); fight(Save.d.level); });
  on('gar-menu', () => { Sfx.play('click'); goMenu(); });
  on('btn-pause', () => pause(true));
  on('pause-resume', () => pause(false));
  on('pause-menu', () => { Sfx.play('click'); goMenu(); });
  on('gate-cancel', () => { Sfx.play('click'); returnFromParent(); });
  on('set-back', () => { Sfx.play('click'); returnFromParent(); });
  on('set-break', () => { Sfx.play('click'); returnFromParent(); Rehat.start(false); });
  on('set-reset', () => {
    if (confirm('Set semula semua kemajuan (syiling, peringkat, naik taraf)? Tetapan akan kekal.')) {
      Save.reset(); Game.refreshLook(); toast('Kemajuan telah diset semula.'); openSettings();
    }
  });
  function returnFromParent() {
    if (gateReturn === 'scr-garage') goGarage();
    else if (gateReturn === 'scr-result') show('scr-result');
    else goMenu();
  }
  buildPad();

  function pause(v) {
    if (Game.scene !== 'fight' || Rehat.active) return;
    if (v && (Game.phase === 'done')) return;
    Sfx.play('click');
    Game.setPaused(v);
    show(v ? 'scr-pause' : null);
  }

  // ───────────── Rehat ─────────────
  Rehat.hooks.onStart = () => {
    Game.setFrozen(true);
    Sfx.Music.stop();
    $('touch').classList.add('hidden');
    $('btn-pause').classList.add('hidden');
  };
  Rehat.hooks.onEnd = (earned, gotCore) => {
    Game.setFrozen(false);
    toast(`+${earned} 🪙 dari Masa Rehat!` + (gotCore ? ` 💎 Teras Kosmik ${Save.d.cores}/6` : ' Robot dicas penuh 🔋'));
    if (current === null) show(null);
    else if (current === 'scr-garage') { buildGarage(); show('scr-garage'); }
    else show(current);
  };

  // ───────────── Papan kekunci ─────────────
  const KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    KeyZ: 'punch', KeyJ: 'punch', KeyX: 'kick', KeyK: 'kick',
    KeyC: 'block', KeyL: 'block', ArrowDown: 'block', KeyS: 'block',
    KeyV: 'dodge', KeyI: 'dodge', ShiftLeft: 'dodge', ShiftRight: 'dodge',
    Space: 'special', KeyU: 'special', ArrowUp: 'jump', KeyW: 'jump',
    KeyB: 'super', KeyQ: 'super', Enter: 'super',
    KeyT: 'transform', KeyE: 'transform', KeyR: 'transform',
    KeyG: 'iceshield', KeyF: 'iceshield', KeyH: 'zone', KeyY: 'zone'
  };
  window.addEventListener('keydown', e => {
    Sfx.unlock();
    if (Rehat.active) return;
    if (e.target && e.target.tagName === 'INPUT') return;
    if (e.code === 'Escape' || e.code === 'KeyP') { pause(!Game.paused); e.preventDefault(); return; }
    const k = KEYMAP[e.code];
    if (k && Game.scene === 'fight' && !Game.paused) {
      e.preventDefault();
      if (!e.repeat && !shieldLocked(k)) Game.key(k, true);
    }
  });
  window.addEventListener('keyup', e => {
    const k = KEYMAP[e.code];
    if (k) Game.key(k, false);
  });
  window.addEventListener('blur', () => Game.clearInput());

  // ───────────── Kawalan sentuh ─────────────
  document.querySelectorAll('#touch .tc').forEach(b => {
    const k = b.dataset.k;
    const down = e => { e.preventDefault(); Sfx.unlock(); if (shieldLocked(k)) return; b.classList.add('on'); Game.key(k, true); if (b.setPointerCapture && e.pointerId != null) try { b.setPointerCapture(e.pointerId); } catch (_) { } };
    const up = e => { e.preventDefault(); b.classList.remove('on'); Game.key(k, false); };
    b.addEventListener('pointerdown', down);
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('lostpointercapture', up);
    b.addEventListener('contextmenu', e => e.preventDefault());
  });
  document.addEventListener('pointerdown', () => Sfx.unlock(), { passive: true });
  document.addEventListener('gesturestart', e => e.preventDefault());

  // Jeda automatik bila tab disembunyikan
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { Save.save(); if (Game.scene === 'fight' && !Game.paused && !Rehat.active && Game.phase === 'fight') pause(true); }
  });
  window.addEventListener('pagehide', () => Save.save());

  // ───────────── Gelung utama ─────────────
  let last = performance.now(), infoT = 0;
  const superBtn = $('tc-super'), iceBtn = $('tc-ice'), iceLbl = $('tc-ice-lbl'), zoneBtn = $('tc-zone'), zoneLbl = $('tc-zone-lbl');
  let iceKey = '', zoneKey = '';
  let lastVehKey = '';
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    if (!Rehat.active && !Game.paused && !document.hidden && current !== 'scr-gate' && current !== 'scr-settings') Rehat.tick(dt);
    Game.update(dt);
    Game.render();
    infoT -= dt;
    superBtn.classList.toggle('ready', Game.superReady());
    // ❄️ butang pelindung ais: tunjuk masa menunggu
    const ih = Game.iceHud();
    if (ih) {
      iceBtn.style.setProperty('--cd', ih.on ? '0' : (ih.cd / ih.max).toFixed(3));
      const ik = !ownShield('ais') ? 'lock' : ih.on ? 'on' : ih.cd > 0 ? 'cd' + Math.ceil(ih.cd) : 'ready';
      if (ik !== iceKey) {
        iceKey = ik;
        iceBtn.classList.toggle('ready', ik === 'ready'); iceBtn.classList.toggle('active', ih.on); iceBtn.classList.toggle('lock', ik === 'lock');
        iceLbl.textContent = ik === 'lock' ? '🔒 1200' : ih.on ? 'Aktif!' : ih.cd > 0 ? Math.ceil(ih.cd) + ' saat' : 'Pelindung';
      }
    }
    // 🌐 butang pelindung kawasan besar
    const zh = Game.zoneHud();
    if (zh) {
      zoneBtn.style.setProperty('--cd', zh.on ? '0' : (zh.cd / zh.max).toFixed(3));
      const zk = !ownShield('kawasan') ? 'lock' : zh.on ? 'on' : zh.cd > 0 ? 'cd' + Math.ceil(zh.cd) : 'ready';
      if (zk !== zoneKey) {
        zoneKey = zk;
        zoneBtn.classList.toggle('ready', zk === 'ready'); zoneBtn.classList.toggle('active', zh.on); zoneBtn.classList.toggle('lock', zk === 'lock');
        zoneLbl.textContent = zk === 'lock' ? '🔒 1050' : zh.on ? 'Aktif!' : zh.cd > 0 ? Math.ceil(zh.cd) + ' saat' : 'Kawasan';
      }
    }
    // label butang bertukar bila robot jadi kenderaan
    const vh = Game.vehHud(), vk = vh ? vh.nama : '';
    if (vk !== lastVehKey) {
      lastVehKey = vk;
      $('tc-p-ico').textContent = vh ? vh.i1 : '👊'; $('tc-p-lbl').textContent = vh ? vh.s1 : 'Tumbuk';
      $('tc-k-ico').textContent = vh ? vh.i2 : '🦶'; $('tc-k-lbl').textContent = vh ? vh.s2 : 'Tendang';
    }
    if (infoT <= 0) {
      infoT = 0.5;
      const t = fmt(Rehat.remaining());
      document.querySelectorAll('.rehat-left').forEach(e => e.textContent = t);
    }
    requestAnimationFrame(frame);
  }

  // 🪼 Dunia Fayyadh (dunia ke-7, peringkat 31–35): pemain yang sudah tamat 30 peringkat
  // mula di peringkat 31 (dulu peringkat 31+ ialah pusingan semula)
  if (!Save.d.fayyadhW) {
    const had = Save.d.level > 30 || Save.d.maxLevel > 30;
    if (Save.d.level > 31) Save.d.level = 31;
    if (Save.d.maxLevel > 31) Save.d.maxLevel = Math.max(31, Save.d.level);
    Save.d.fayyadhW = true; Save.save();
    if (had) setTimeout(() => toast('🪼 DUNIA BAHARU: Dunia Fayyadh terbuka! Tekan ▶ MAIN untuk Peringkat 31.'), 900);
  }
  // 🔗 Link khas ?dunia=fayyadh: terus masuk lawan Dunia Fayyadh, tanpa tekan apa-apa
  const fayLink = (() => { try { const q = new URLSearchParams(location.search); return /^(fay|pay)/i.test(q.get('dunia') || '') || q.has('fayyadh'); } catch (e) { return false; } })();
  if (fayLink) Save.d.fayTip = true;
  const binaLink = (() => { try { const q = new URLSearchParams(location.search); return q.has('bina') ? (q.get('bina') === '2' ? '2' : '1') : q.has('bengkel') ? '1' : null; } catch (e) { return null; } })();
  if (!Save.d.fayTip) { Save.d.fayTip = true; Save.save(); setTimeout(() => toast('🪼 Dunia Fayyadh kini TERBUKA! Tekan ▶ MAIN → 🪼 Fayyadh.'), 1200); }
  show('scr-menu');
  requestAnimationFrame(frame);
  // Jika rehat belum selesai sebelum muat semula, sambung rehat
  if (Save.d.rehat.pending) setTimeout(() => Rehat.start(false), 300);
  else if (binaLink) {
    // 🔗 Link khas ?bina=1: terus buka 🛠️ Bina Robot (bina=2 untuk Robot Pemain 2)
    setTimeout(() => { if (current === 'scr-menu' && !Rehat.active) { openBuild(binaLink === '2' ? 'custom2' : 'custom'); toast('🛠️ Bina robot kamu! Tekan 🤖 Kepala, 💪 Badan, 🎨 Warna... kemudian ✔ SIMPAN'); } }, 400);
  } else if (fayLink) {
    // peringkat Fayyadh seterusnya (31 untuk pemain baru; ulang dari 31 jika sudah tamat)
    const L = fayMax() > FAY_LAST ? FAY_FIRST : fayMax();
    Save.save();
    setTimeout(() => { if (current === 'scr-menu' && !Rehat.active) { fight(L); toast(`🪼 Selamat datang ke Dunia Fayyadh! Peringkat ${L}`); } }, 400);
  }
})();
