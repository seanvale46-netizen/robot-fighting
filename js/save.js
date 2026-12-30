'use strict';
/* Simpanan kemajuan dalam localStorage. */
const Save = (() => {
  const KEY = 'roboPerkasa.simpanan.v1';

  function defaults() {
    return {
      coins: 0,
      level: 1,          // peringkat seterusnya untuk dilawan
      maxLevel: 1,       // peringkat tertinggi yang dibuka
      upg: { kuasa: 0, perisai: 0, laju: 0, tenaga: 0 }, iceTip: false, zoneTip: false, fayyadhW: false, fayMax: 31, fayTip: false,
      shields: { ais: false, kawasan: false },  // pelindung yang sudah dibeli di Garaj
      skin: 0,
      skins: [0],
      power: 'laser',
      powers: ['laser'],
      char: 'perkasa',
      diff: 'sederhana', // 🎚️ tahap kesukaran: mudah / sederhana / sukar
      chars: ['perkasa'],
      custom: null,      // robot ciptaan sendiri (Bengkel Bina Robot)
      custom2: null,     // robot ciptaan kedua (Robot Pemain 2)
      stars: {},         // bintang ⭐ terbaik setiap peringkat peta (1–30)
      chests: {},        // peti harta dunia yang sudah dibuka
      cores: 0,
      glove: false,
      rehat: { elapsed: 0, pending: false },
      settings: { intervalMin: 10, perSubject: 3, sound: true, music: true, v2: true,
        subjects: { bm: true, bi: true, mt: true, sn: false, pi: false, pm: false, pjk: false, psv: false, mz: false, ba: false } },
      asked: {},
      stats: { breaks: 0, correct: 0, answered: 0, wins: 0, losses: 0 }
    };
  }
  function isObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }
  function merge(base, src) {
    for (const k in src) {
      if (isObj(src[k]) && isObj(base[k])) merge(base[k], src[k]);
      else base[k] = src[k];
    }
    return base;
  }

  let data = defaults();

  function load() {
    let oldSettings = false;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) { const parsed = JSON.parse(raw); oldSettings = !(parsed.settings && parsed.settings.v2); data = merge(defaults(), parsed); }
    } catch (e) { data = defaults(); }
    // Masa Rehat kini fokus Matematik, Bahasa Inggeris & Bahasa Melayu (subjek lain boleh dihidupkan oleh ibu bapa)
    if (oldSettings) {
      data.settings.v2 = true;
      data.settings.perSubject = 3;
      data.settings.subjects = { bm: true, bi: true, mt: true, sn: false, pi: false, pm: false, pjk: false, psv: false, mz: false, ba: false };
    }
    // kuasa yang pernah dibeli → buka robot yang berkaitan
    const map = { laser: 'perkasa', roket: 'roketa', gempa: 'badak', pedang: 'pendekar', petir: 'halilintar', ais: 'kristal' };
    for (const p of data.powers || []) { const c = map[p]; if (c && !data.chars.includes(c)) data.chars.push(c); }
    if (!data.charMigrated) { data.charMigrated = true; if (map[data.power]) data.char = map[data.power]; }
    if (!data.chars.includes(data.char)) data.char = 'perkasa';
    return data;
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* storan penuh / disekat */ }
  }
  function reset() {
    const s = data.settings;
    data = defaults();
    data.settings = s;
    save();
  }

  return { load, save, reset, get d() { return data; } };
})();
