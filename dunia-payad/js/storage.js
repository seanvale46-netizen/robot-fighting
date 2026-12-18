'use strict';
// Simpan dunia & tetapan dalam pelayar (localStorage). Tiada data dihantar ke mana-mana.

const Store = {
  mem: {},
  ok: (() => {
    try { const k = STORAGE_PREFIX + 'test'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return true; }
    catch (e) { return false; }
  })(),
  get(key) {
    try { return this.ok ? localStorage.getItem(STORAGE_PREFIX + key) : (this.mem[key] ?? null); }
    catch (e) { return null; }
  },
  set(key, val) {
    if (!this.ok) { this.mem[key] = val; return true; }
    try { localStorage.setItem(STORAGE_PREFIX + key, val); return true; }
    catch (e) { return false; }
  },
  remove(key) {
    try { if (this.ok) localStorage.removeItem(STORAGE_PREFIX + key); else delete this.mem[key]; } catch (e) { /* */ }
  },
  getJSON(key) {
    const s = this.get(key);
    if (!s) return null;
    try { return JSON.parse(s); } catch (e) { return null; }
  },
  setJSON(key, obj) { return this.set(key, JSON.stringify(obj)); },

  // Maklumat ringkas dunia (untuk menu) disimpan berasingan supaya menu cepat dibuka
  slotMeta(n) { return this.getJSON('meta.' + n); },
  loadWorld(n) { return this.getJSON('world.' + n); },
  saveWorld(n, data) {
    const ok = this.setJSON('world.' + n, data);
    if (ok) this.setJSON('meta.' + n, { name: data.name, type: data.type, updated: data.updated });
    return ok;
  },
  deleteWorld(n) { this.remove('world.' + n); this.remove('meta.' + n); },
};

const DEFAULT_SETTINGS = { dist: 0, sens: 1.0, sound: true, autoJump: null, touch: null, skin: 'robot' };
function loadSettings() {
  const s = Object.assign({}, DEFAULT_SETTINGS, Store.getJSON('settings') || {});
  return s;
}
function saveSettings(s) { Store.setJSON('settings', s); }
