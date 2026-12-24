'use strict';
// Bahasa / Language: Bahasa Melayu (ms) dan English (en).
// Setiap teks: [Bahasa Melayu, English]

let LANG = 'ms';

const STR = {
  subtitle: ['Bina apa sahaja yang kamu suka!', 'Build anything you like!'],
  // ---- HUD & butang ----
  flying: ['🕊️ Terbang', '🕊️ Flying'],
  a_jump: ['Lompat', 'Jump'], a_down: ['Turun', 'Down'], a_view: ['Tukar pandangan', 'Change view'],
  a_build: ['Bangunan', 'Buildings'], a_fly: ['Terbang', 'Fly'], a_bag: ['Beg blok', 'Block bag'], a_pause: ['Berhenti', 'Pause'],
  bbSpin: ['🔄 Pusing', '🔄 Rotate'], bbSelf: ['👆 Bina sendiri', '👆 Build it myself'],
  bbFast: ['⚡ Siap terus', '⚡ Instant build'], bbCancel: ['✖ Batal', '✖ Cancel'],
  bbHint: ['Klik kiri: Bina sendiri · <kbd>G</kbd>: Siap terus · <kbd>R</kbd>: Pusing · <kbd>Q</kbd>: Batal',
    'Left click: Build it myself · <kbd>G</kbd>: Instant build · <kbd>R</kbd>: Rotate · <kbd>Q</kbd>: Cancel'],
  sbBuild: ['🔨 Bina!', '🔨 Build!'], sbFinish: ['⚡ Siapkan terus', '⚡ Finish now'], sbStop: ['✖ Berhenti', '✖ Stop'],
  sbHint: ['Klik untuk membina · <kbd>G</kbd>: siapkan terus', 'Click to build · <kbd>G</kbd>: finish now'],
  // ---- menu ----
  settingsBtn: ['⚙️ Tetapan', '⚙️ Settings'], helpBtn: ['❓ Cara Main', '❓ How to Play'],
  langBtn: ['🌐 English', '🌐 Bahasa Melayu'],
  foot: ['Tiada iklan · Boleh main tanpa internet', 'No ads · Plays without internet'],
  newWorldTitle: ['Dunia baru! Pilih jenis:', 'New world! Choose a type:'],
  worldNormal: ['Dunia Biasa', 'Normal World'], worldNormalDesc: ['Bukit, pokok, laut, padang pasir dan gunung salji', 'Hills, trees, sea, desert and snowy mountains'],
  worldFlat: ['Dunia Rata', 'Flat World'], worldFlatDesc: ['Tanah rata yang luas — senang untuk membina', 'Wide flat land — easy for building'],
  back: ['⬅ Kembali', '⬅ Back'], sure: ['Pasti?', 'Are you sure?'], yes: ['Ya', 'Yes'], no: ['Tidak', 'No'],
  loadingTitle: ['Menyediakan dunia...', 'Getting the world ready...'],
  pauseTitle: ['Rehat sekejap', 'Paused'], resume: ['▶ Sambung Main', '▶ Keep Playing'],
  goHome: ['🏠 Pulang ke Lokasi Mula', '🏠 Go Back Home'], saveQuit: ['💾 Simpan & Keluar', '💾 Save & Quit'],
  bagTitle: ['🎒 Pilih blok', '🎒 Choose a block'], close: ['✖ Tutup', '✖ Close'],
  bagHint: ['Tekan blok untuk letak dalam kotak yang dipilih di bawah.', 'Tap a block to put it in the selected slot below.'],
  bldTitle: ['🏠 Pilih bangunan', '🏠 Choose a building'],
  bldHint: ['Pilih bangunan, tunjuk ke tanah, kemudian tekan <b>Bina!</b>', 'Choose a building, point at the ground, then press <b>Build!</b>'],
  undoBuild: ['↩ Buang {name} tadi', '↩ Remove the {name}'],
  // ---- tetapan ----
  settingsTitle: ['⚙️ Tetapan', '⚙️ Settings'], setLang: ['🌐 Bahasa', '🌐 Language'],
  setDist: ['Jarak pandangan', 'View distance'], setSens: ['Kelajuan pandang', 'Look speed'], setSound: ['Bunyi', 'Sound'],
  setAutojump: ['Lompat automatik', 'Auto jump'], setTouch: ['Kawalan sentuh', 'Touch controls'],
  setNight: ['🌙 Waktu malam', '🌙 Night time'], setMonsters: ['🧟 Raksasa (waktu malam)', '🧟 Monsters (at night)'],
  setRaids: ['⚔️ Serangan kampung', '⚔️ Village raids'],
  robotBtn: ['🛠️ Bina Robot', '🛠️ Build Robot'], robotBtnAria: ['Bina Robot', 'Build Robot'],
  skinCustom: ['🛠️ Robot Saya', '🛠️ My Robot'],
  rbTitle: ['🛠️ Bina Robot', '🛠️ Build Your Robot'], rbName: ['📝 Nama robot', '📝 Robot name'], rbDefaultName: ['ROBOT SAYA', 'MY ROBOT'],
  rbRandom: ['🎲 Rawak', '🎲 Random'], rbCancel: ['✖ Batal', '✖ Cancel'], rbSave: ['✔ Simpan & Main', '✔ Save & Play'], rbColor: ['Warna', 'Colour'],
  rb_head: ['🤖 Kepala', '🤖 Head'], rb_body: ['💪 Badan', '💪 Body'], rb_arm: ['✋ Tangan', '✋ Arms'], rb_leg: ['🦵 Kaki', '🦵 Legs'],
  rb_hat: ['🎩 Topi', '🎩 Hat'], rb_face: ['😀 Muka', '😀 Face'], rb_chest: ['🛡️ Dada', '🛡️ Chest'],
  rbo_antena: ['Antena', 'Antenna'], rbo_pelangi: ['Topi Pelangi', 'Rainbow Hat'], rbo_mahkota: ['Mahkota', 'Crown'], rbo_keledar: ['Topi Keledar', 'Helmet'],
  rbo_tanduk: ['Tanduk', 'Horns'], rbo_tiada: ['Tiada', 'None'],
  rbo_senyum: ['Senyum', 'Smile'], rbo_gembira: ['Gembira', 'Happy'], rbo_garang: ['Garang', 'Fierce'], rbo_visor: ['Visor', 'Visor'], rbo_satumata: ['Satu Mata', 'One Eye'],
  rbo_teras: ['Teras', 'Core'], rbo_bintang: ['Bintang', 'Star'], rbo_kilat: ['Kilat', 'Lightning'], rbo_hati: ['Hati', 'Heart'],
  rbTabLook: ['🎨 Rupa', '🎨 Look'], rbTabPower: ['⚡ Kuasa, Saiz & 🔄 Kenderaan', '⚡ Power, Size & 🔄 Vehicle'],
  rb_headType: ['🧟 Jenis Kepala', '🧟 Head Type'], rb_size: ['🏔️ Saiz', '🏔️ Size'], rb_power: ['⚡ Kuasa', '⚡ Power'], rb_veh: ['🔄 Kenderaan', '🔄 Vehicle'],
  rbo_zswat: ['Zombie SWAT', 'Zombie SWAT'], rbo_robot: ['Kepala Robot', 'Robot Head'],
  rbo_super: ['Super Gergasi', 'Super Giant'], rbo_gergasi: ['Gergasi', 'Giant'], rbo_biasa: ['Biasa', 'Normal'],
  rbo_zombie: ['Tangan Zombie', 'Zombie Hands'], rbo_api: ['Bola Api', 'Fireballs'], rbo_halilintar: ['Panahan Kilat', 'Lightning Strike'], rbo_ais: ['Semburan Ais', 'Ice Blast'],
  rbd_zombie: ['Tangan zombie keluar dari tanah', 'Zombie hands burst from the ground'], rbd_api: ['3 bola api berapi', '3 blazing fireballs'],
  rbd_halilintar: ['Kilat dari langit kena musuh', 'Lightning hits enemies'], rbd_ais: ['Ais membekukan musuh', 'Ice freezes enemies'],
  rbs_zombie: ['SERBUAN KING ZOMBIE', 'KING ZOMBIE RUSH'], rbs_api: ['TINJU BERAPI MAKSIMUM', 'MAXIMUM FIRE FIST'], rbs_halilintar: ['RIBUT KILAT', 'LIGHTNING STORM'], rbs_ais: ['RIBUT SALJI AIS', 'ICE BLIZZARD'],
  rbo_monster: ['Kereta Monster', 'Monster Truck'], rbo_sport: ['Kereta Laju', 'Race Car'], rbo_jet: ['Jet Terbang', 'Flying Jet'],
  rbHowTouch: ['Semasa main: tekan ⚡ untuk kuasa, ⭐ untuk SUPER (bila bulatan penuh), 🔄 untuk tukar jadi kenderaan.', 'While playing: tap ⚡ for power, ⭐ for SUPER (when the ring is full), 🔄 to turn into the vehicle.'],
  rbHowKeys: ['Semasa main: Z = ⚡ kuasa · X = ⭐ SUPER (bila penuh) · C = 🔄 kenderaan · T = 🛠️ Bina Robot', 'While playing: Z = ⚡ power · X = ⭐ SUPER (when full) · C = 🔄 vehicle · T = 🛠️ Build Robot'],
  rbSuperWait: ['⭐ SUPER belum penuh ({n}%)', '⭐ SUPER not full yet ({n}%)'],
  rbSaved: ['🤖 {n} siap dibina! Inilah watak kamu sekarang.', '🤖 {n} is built! This is your character now.'],
  rbViewHint: ['(Tekan 👁️ / V untuk tukar pandangan)', '(Press 👁️ / V to change view)'],
  rbHello: ['🤖 Kamu robot {n}! Tekan 🛠️ Bina Robot (atas kiri) untuk ubah rupa.', '🤖 You are robot {n}! Press 🛠️ Build Robot (top left) to change the look.'],
  setSkin: ['🤖 Watak', '🤖 Character'], skinRobot: ['🌈 Robot Topi Zek Yeah', '🌈 Robot Topi Zek Yeah'], skinKid: ['🧒 Budak', '🧒 Kid'],
  robotHello: ['🌈 Kamu robot TOPI ZEK YEAH! Tekan 👁️ / V untuk tukar pandangan. Tukar watak di ⚙️ Tetapan.', '🌈 You are robot TOPI ZEK YEAH! Press 👁️ / V to change view. Change character in ⚙️ Settings.'], parentBtn: ['👪 Tetapan ibu bapa (hafazan)', '👪 Parent settings (hafazan)'],
  done: ['✔ Siap', '✔ Done'], on: ['Hidup', 'On'], off: ['Mati', 'Off'],
  dist3: ['Dekat', 'Near'], dist4: ['Sederhana', 'Medium'], dist6: ['Jauh', 'Far'], dist8: ['Sangat Jauh', 'Very Far'],
  // ---- cara main ----
  helpTitle: ['❓ Cara Main', '❓ How to Play'], helpPC: ['💻 Komputer', '💻 Computer'], helpTouch: ['📱 Tablet / Telefon', '📱 Tablet / Phone'],
  h_walk: ['Berjalan', 'Walk'], h_mouse: ['🖱️ Tetikus', '🖱️ Mouse'], h_look: ['Pandang sekeliling', 'Look around'],
  h_lclick: ['Klik kiri', 'Left click'], h_break: ['Pecahkan blok', 'Break a block'], h_rclick: ['Klik kanan', 'Right click'],
  h_place: ['Letak blok', 'Place a block'], h_mclick: ['Klik tengah', 'Middle click'], h_pick: ['Ambil blok yang ditunjuk', 'Pick the block you point at'],
  h_space: ['Lompat · tekan 2 kali = terbang', 'Jump · press twice = fly'], h_shift: ['Lari · turun bila terbang', 'Run · go down when flying'],
  h_fly: ['Terbang / berhenti terbang', 'Fly / stop flying'], h_keys: ['<kbd>1</kbd>–<kbd>9</kbd> / roda', '<kbd>1</kbd>–<kbd>9</kbd> / wheel'],
  h_select: ['Pilih blok', 'Choose a block'], h_bag: ['Buka beg blok', 'Open the block bag'], h_bld: ['Bangunan siap', 'Ready-made buildings'],
  h_mob: ['Klik pada raksasa', 'Click a monster'], h_attack: ['Serang (guna pedang!)', 'Attack (use a sword!)'],
  h_view: ['Tukar pandangan (mata / belakang / depan)', 'Change view (eyes / behind / front)'], h_fast: ['Bangunan siap terus', 'Instant build'],
  h_esc: ['Rehat / menu', 'Pause / menu'], t_left: ['Jari kiri', 'Left finger'], t_move: ['Gerak (kayu bedik)', 'Move (joystick)'],
  t_right: ['Jari kanan seret', 'Right finger drag'], t_tap: ['Ketik sekali', 'Tap once'], t_hold: ['Tekan lama', 'Press and hold'],
  t_jump: ['Lompat / naik', 'Jump / go up'], t_fly: ['Terbang', 'Fly'], t_tapmob: ['Ketik raksasa', 'Tap a monster'], t_view: ['Tukar pandangan', 'Change view'],
  helpAim: ['Sasaran ialah tanda + di tengah skrin.', 'You aim with the + in the middle of the screen.'], gotIt: ['✔ Faham!', '✔ Got it!'],
  // ---- pengsan ----
  faintTitle: ['😵 Alamak, kamu pengsan!', '😵 Oops, you fainted!'],
  faintHint: ['Tak apa, cuba lagi. Letak lampu di sekeliling rumah supaya raksasa tidak datang.', 'That\'s okay, try again. Put lamps around your house so monsters stay away.'],
  wake: ['🌅 Bangun semula', '🌅 Wake up'],
  // ---- kunci ibu bapa ----
  hzLockTitle: ['Ibu bapa', 'Parents'], pgTitle: ['👪 Untuk ibu bapa', '👪 For parents'],
  pgHint: ['Jawab soalan ini untuk teruskan:', 'Answer this question to continue:'], cancel: ['Batal', 'Cancel'],
  psTitle: ['👪 Tetapan Hafazan', '👪 Hafazan Settings'],
  // ---- mesej permainan ----
  noWebgl: ['Maaf, pelayar ini tidak menyokong grafik 3D (WebGL). Cuba buka dengan Chrome, Edge, Firefox atau Safari yang terkini.',
    'Sorry, this browser does not support 3D graphics (WebGL). Try the latest Chrome, Edge, Firefox or Safari.'],
  errorPrefix: ['Ralat: ', 'Error: '],
  startTouch: ['Ketik = letak blok · Tekan lama = pecah · 🏠 = bangunan', 'Tap = place block · Hold = break · 🏠 = buildings'],
  clickToStart: ['Klik pada skrin untuk mula · ', 'Click the screen to start · '], pressB: ['Tekan B untuk bangunan siap', 'Press B for ready-made buildings'],
  storageFull: ['Ruang simpanan penuh! Binaan terbaru mungkin tidak disimpan.', 'Storage is full! Your newest builds may not be saved.'],
  instantDone: ['⚡ Siap! {name} 🎉', '⚡ Done! {name} 🎉'], doneName: ['Siap! {name} 🎉', 'Done! {name} 🎉'],
  tapToBuild: ['👆 Ketik skrin untuk membina!', '👆 Tap the screen to build!'], clickToBuild: ['👆 Klik untuk membina! (G = siap terus)', '👆 Click to build! (G = finish now)'],
  buildStopped: ['Binaan dihentikan. Buka 🏠 untuk membuangnya jika mahu.', 'Building stopped. Open 🏠 to remove it if you like.'],
  removed: ['{name} sudah dibuang', '{name} removed'],
  wearOn: ['🛡️ {name} dipakai!', '🛡️ {name} on!'], wearOff: ['{name} ditanggalkan', '{name} taken off'],
  view0: ['👁️ Pandangan mata', '👁️ Eye view'], view1: ['🎥 Pandangan belakang', '🎥 Behind view'], view2: ['🤳 Pandangan depan', '🤳 Front view'],
  full: ['Kamu sudah kenyang! 😋', 'You\'re full! 😋'], welcomeBack: ['Selamat bermain semula! 🎮', 'Have fun! 🎮'],
  nightCome: ['🌙 Malam dah tiba! Letak lampu supaya raksasa tidak datang.', '🌙 Night is here! Put lamps out so monsters stay away.'],
  nightCome2: ['🌙 Malam dah tiba!', '🌙 Night is here!'], morning: ['☀️ Selamat pagi!', '☀️ Good morning!'],
  clickResume: ['Klik pada skrin untuk sambung main', 'Click the screen to keep playing'],
  slotEmpty: ['Kosong — tekan untuk buat dunia baru', 'Empty — tap to make a new world'], worldN: ['Dunia {n}', 'World {n}'],
  confirmDelete: ['Padam "{name}"? Semua binaan akan hilang.', 'Delete "{name}"? All your builds will be lost.'], deleteTitle: ['Padam dunia', 'Delete world'],
  secItems: ['⚔️ Senjata & barang', '⚔️ Weapons & items'], secWear: ['🛡️ Pakaian kesatria (ketik untuk pakai / tanggal)', '🛡️ Knight gear (tap to wear / take off)'],
  secBlocks: ['🧱 Blok', '🧱 Blocks'],
  nightBadge: ['🌙 Malam', '🌙 Night'], killed: [' · Raksasa dikalahkan: {n}', ' · Monsters beaten: {n}'],
  raidBar: ['⚔️ Serangan kampung! Gelombang {w}/{n} · Raksasa: {a}', '⚔️ Village raid! Wave {w}/{n} · Monsters: {a}'],
  raidStart: ['⚠️ Raksasa datang menyerang kampung! Bersedia!', '⚠️ Monsters are attacking the village! Get ready!'],
  raidLast: ['⚠️ Gelombang terakhir! {boss} datang!', '⚠️ Final wave! {boss} is coming!'], raidWave: ['⚠️ Gelombang {n}!', '⚠️ Wave {n}!'],
  raidWon: ['🏆 Kampung selamat! Hebat, pahlawan!', '🏆 The village is safe! Great job, hero!'],
  stormStart: ['❄️ Ribut salji datang! Raja Ribut Salji muncul!', '❄️ A snowstorm is coming! The Winter Storm King appears!'],
  stormAngry: ['😠 Raja Ribut Salji marah! Dia jadi lebih laju!', '😠 The Winter Storm King is angry! It got faster!'],
  stormWon: ['🏆 Ribut salji berhenti! Kamu kalahkan Raja Ribut Salji!', '🏆 The snowstorm stopped! You beat the Winter Storm King!'],
  stormAlready: ['❄️ Ribut salji sedang berlaku!', '❄️ The snowstorm is already here!'],
  stormNoRoom: ['Tiada ruang untuk boss di sini. Cuba di kawasan lapang.', 'No room for the boss here. Try an open area.'],
  needMonsters: ['Hidupkan "Raksasa" dalam Tetapan dahulu.', 'Turn on "Monsters" in Settings first.'],
  bossBar: ['❄️ {name}', '❄️ {name}'],
  menuStars: ['⭐ {n} bintang hafazan · ', '⭐ {n} hafazan stars · '],
  pauseStars: ['⭐ {n} bintang hafazan · Rehat hafazan setiap {m} minit', '⭐ {n} hafazan stars · Hafazan break every {m} minutes'],
  pauseStarsOnly: ['⭐ {n} bintang hafazan', '⭐ {n} hafazan stars'], blocksCount: ['{n} blok', '{n} blocks'],
  rsGround: ['Tunjuk ke tanah', 'Point at the ground'], rsGroundFirst: ['Tunjuk ke tanah dahulu', 'Point at the ground first'],
  rsHigh: ['Terlalu tinggi di sini', 'Too high here'], rsNear: ['Terlalu dekat — undur sedikit', 'Too close — step back a little'], rsFar: ['Terlalu jauh', 'Too far away'],
  // ---- hafazan ----
  hzWarn: ['📖 1 minit lagi masa rehat hafazan', '📖 1 minute until the hafazan break'], hzTitle: ['🌙 Rehat Hafazan', '🌙 Hafazan Break'],
  hzBreak: ['Masa rehat! 😊', 'Break time! 😊'], hzIntro: ['Mata dan badan pun perlu rehat. Jom hafaz surah sama-sama.', 'Your eyes and body need a rest too. Let\'s memorise a surah together.'],
  hzPlan: ['Setiap ayat dibaca {n} kali, kemudian baca seluruh surah sekali.', 'Read each ayah {n} times, then read the whole surah once.'],
  hzStart: ['▶ Mula', '▶ Start'], hzAyahOf: ['Ayat {a} daripada {n}', 'Ayah {a} of {n}'], hzRead: ['⭐ Saya dah baca', '⭐ I read it'],
  hzFullIntro: ['Hebat! Sekarang baca seluruh surah dari awal 🌟', 'Great! Now read the whole surah from the start 🌟'], hzReadAll: ['✅ Sudah baca', '✅ Finished reading'],
  hzGreat: ['Syabas! 🌟', 'Well done! 🌟'], hzPracticed: ['Kamu sudah berlatih Surah {s}.', 'You practised Surah {s}.'],
  hzSwitched: ['🎉 Hebat! Surah {s} sudah dibaca {n} kali. Rehat seterusnya: Surah {next}', '🎉 Great! You have read Surah {s} {n} times. Next break: Surah {next}'],
  hzStreak: ['Surah {s}: {k} daripada {n} kali. Selepas itu kita belajar surah baharu!', 'Surah {s}: {k} of {n} times. After that we learn a new surah!'],
  hzStars: ['⭐ {n} bintang hafazan', '⭐ {n} hafazan stars'], hzDrink: ['Jangan lupa minum air dan rehatkan mata sekejap ya!', 'Remember to drink some water and rest your eyes!'],
  hzContinue: ['▶ Sambung main', '▶ Keep playing'],
  hzFoot: ['Teks Al-Quran: Rasm Uthmani (Mushaf Madinah) daripada QUL/Tarteel, disemak dengan QuranEnc & Tanzil.net. Transliterasi: Tanzil.net.',
    'Quran text: Uthmani script (Madinah Mushaf) from QUL/Tarteel, checked against QuranEnc & Tanzil.net. Transliteration: Tanzil.net.'],
  hzRumiHide: ['Sorok tulisan rumi', 'Hide transliteration'], hzRumiShow: ['Tunjuk tulisan rumi', 'Show transliteration'],
  hzNoAudio: ['🔇 Bacaan audio perlukan internet', '🔇 Recitation audio needs internet'], hzListen: ['🔊 Dengar', '🔊 Listen'],
  hzAudioFail: ['🔇 Tidak dapat memainkan bacaan. Perlukan internet.', '🔇 Could not play the recitation. Internet needed.'],
  psEvery: ['⏰ Rehat hafazan setiap', '⏰ Hafazan break every'], minutes: ['{n} minit', '{n} min'],
  psRepeat: ['🔁 Ulang setiap ayat', '🔁 Repeat each ayah'], times: ['{n} kali', '{n} times'],
  psRotate: ['➡️ Tukar ke surah seterusnya selepas dibaca', '➡️ Move to the next surah after reading it'], dontSwitch: ['Jangan tukar', 'Don\'t switch'],
  psSurah: ['📖 Surah yang sedang dihafaz', '📖 Surah being memorised'], ayatCount: ['{n} ayat', '{n} ayahs'], practiced: [' · {n}× berlatih', ' · practised {n}×'],
  psInfo: ['⭐ {s} bintang hafazan dikumpul. Masa bermain sejak rehat terakhir: {m} minit.', '⭐ {s} hafazan stars collected. Play time since the last break: {m} min.'],
  psSkip: ['⏭ Tamatkan rehat ini (tanpa bintang)', '⏭ End this break (no star)'],
};

function t(key, p) {
  const e = STR[key];
  let s = e ? (LANG === 'en' ? e[1] : e[0]) : key;
  if (p) for (const k in p) s = s.split('{' + k + '}').join(p[k]);
  return s;
}

// Terapkan teks pada elemen yang ada data-i18n / data-i18n-html / data-i18n-aria
function applyI18n(root) {
  root = root || document;
  for (const el of root.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of root.querySelectorAll('[data-i18n-html]')) el.innerHTML = t(el.dataset.i18nHtml);
  for (const el of root.querySelectorAll('[data-i18n-aria]')) { el.setAttribute('aria-label', t(el.dataset.i18nAria)); el.title = t(el.dataset.i18nAria); }
  document.documentElement.lang = LANG === 'en' ? 'en' : 'ms';
}

// ---------- Nama blok, barang, bangunan & raksasa dalam English ----------
const NAME_EN = {
  1: 'Grass', 2: 'Dirt', 3: 'Stone', 4: 'Cobblestone', 5: 'Sand', 6: 'Wood', 7: 'Planks', 8: 'Leaves', 9: 'Glass', 10: 'Bricks',
  11: 'Water', 12: 'Snow', 13: 'Snowy Grass', 14: 'Bedrock', 15: 'Lamp', 16: 'Stone Bricks', 17: 'Gold', 18: 'Gem', 19: 'Gold Ore',
  20: 'Gem Ore', 21: 'Cactus', 22: 'Watermelon', 23: 'Pumpkin', 24: 'Sakura Leaves', 25: 'Red Flower', 26: 'Yellow Flower', 27: 'Tall Grass',
  28: 'Red Block', 29: 'Orange Block', 30: 'Yellow Block', 31: 'Light Green Block', 32: 'Green Block', 33: 'Light Blue Block',
  34: 'Blue Block', 35: 'Purple Block', 36: 'Pink Block', 37: 'White Block', 38: 'Grey Block', 39: 'Black Block',
  200: 'Wooden Sword', 201: 'Gold Sword', 202: 'Gem Sword', 203: 'Star Wand', 204: 'Apple', 205: 'Pickaxe', 206: 'Trident',
  207: 'Shield', 208: 'Knight Armour', 209: 'Rainbow Bow', 210: 'Thunder Hammer', 211: 'Fire Sword', 212: 'Ice Sword',
  213: 'Boomerang', 214: 'Storm Bell', 40: 'Ice', 41: 'Magma Rock',
};
function blockName(id) { return (LANG === 'en' && NAME_EN[id]) || BK_NAME[id] || ''; }

const BUILDING_EN = {
  house: 'Small House', kampung: 'Kampung House', castle: 'Castle', lighthouse: 'Lighthouse', pyramid: 'Pyramid',
  pool: 'Swimming Pool', rocket: 'Rocket', rainbow: 'Rainbow', igloo: 'Igloo', treehouse: 'Treehouse', car: 'Car',
  garden: 'Flower Garden', towers: 'Twin Towers', masjid: 'Mosque', banglo: 'Bungalow', school: 'School',
  firestation: 'Fire Station', windmill: 'Windmill', ship: 'Sailing Ship', farm: 'Farm', playground: 'Playground',
  watchtower: 'Watchtower', wall: 'Village Wall', train: 'Train',
  hospital: 'Hospital', icecream: 'Ice Cream Shop', aquarium: 'Aquarium', plane: 'Aeroplane', heli: 'Helicopter',
  bus: 'School Bus', volcano: 'Volcano', sandcastle: 'Sandcastle', football: 'Football Pitch', icefort: 'Ice Fort',
};
// o boleh jadi bangunan (def) atau kerja binaan (job): kedua-duanya ada .key & .name
function bName(o) { return (LANG === 'en' && BUILDING_EN[o.key]) || o.name; }

const MOB_EN = {
  zombie: 'Zombie', jeli: 'Jelly', labu: 'Flying Pumpkin', bat: 'Bat', crab: 'Giant Crab', robot: 'Broken Robot', giant: 'Stone Giant',
  snowling: 'Snowling', bee: 'Giant Bee', cactusmob: 'Cactus Walker', dragon: 'Baby Dragon', storm: 'Winter Storm King',
};
function mobName(type) { return (LANG === 'en' && MOB_EN[type]) || (MOB_TYPES[type] && MOB_TYPES[type].name) || type; }

// Ringkasan mudah surah untuk kanak-kanak (bukan terjemahan ayat)
const SURAH_ABOUT_EN = {
  1: 'The Opening. We praise Allah and ask Him to guide us on the straight path.',
  114: 'We ask Allah to protect us from bad whispers.',
  113: 'We ask Allah to protect us from all kinds of harm.',
  112: 'Allah is One. There is no one like Him.',
  111: 'The story of Abu Lahab and his wife, who opposed the Prophet Muhammad (peace be upon him).',
  110: 'When Allah\'s help and victory come, praise Him and ask for His forgiveness.',
  109: 'To you your religion, and to me mine.',
  108: 'Allah gave the Prophet (peace be upon him) a lot of good, so pray and make a sacrifice for Allah.',
  107: 'Be kind to orphans, help poor people and take care of your prayers.',
  106: 'Worship Allah, who gives us food and keeps us safe.',
  105: 'The story of the army with elephants that Allah defeated with flocks of birds.',
  104: 'Do not backbite, make fun of others or love money too much.',
  103: 'By time! The winners are those who believe, do good and remind each other.',
  102: 'Do not be so busy showing off what you own that you forget what matters.',
  101: 'About the Day of Judgement. People with many good deeds will live happily.',
};
function surahAbout(S) { return (LANG === 'en' && SURAH_ABOUT_EN[S.n]) || S.about; }
