'use strict';
// Semua tekstur dilukis dengan kod (piksel demi piksel) - tiada fail gambar luar.

const ATLAS_SIZE = 256, TILE_SIZE = 16, ATLAS_COLS = 16;
const TILE = {};
const TILE_PAINTERS = [];
function tile(name, fn) { TILE[name] = TILE_PAINTERS.length; TILE_PAINTERS.push(fn); }

function clamp255(v) { return v < 0 ? 0 : v > 255 ? 255 : v | 0; }
function scaleC(c, f) { return [c[0] * f, c[1] * f, c[2] * f]; }
function mixC(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

class Pix {
  constructor(data, index, seed) {
    this.d = data;
    this.ox = (index % ATLAS_COLS) * TILE_SIZE;
    this.oy = Math.floor(index / ATLAS_COLS) * TILE_SIZE;
    this.rand = mulberry32(seed);
  }
  r() { return this.rand(); }
  ri(n) { return Math.floor(this.rand() * n); }
  set(x, y, c, a) {
    if (x < 0 || y < 0 || x > 15 || y > 15) return;
    const i = ((this.oy + y) * ATLAS_SIZE + this.ox + x) * 4;
    this.d[i] = clamp255(c[0]); this.d[i + 1] = clamp255(c[1]); this.d[i + 2] = clamp255(c[2]);
    this.d[i + 3] = a === undefined ? 255 : a;
  }
  get(x, y) {
    const i = ((this.oy + y) * ATLAS_SIZE + this.ox + x) * 4;
    return [this.d[i], this.d[i + 1], this.d[i + 2], this.d[i + 3]];
  }
  jit(c, amt) { const f = 1 + (this.rand() * 2 - 1) * amt; return [c[0] * f, c[1] * f, c[2] * f]; }
  noise(c, amt) { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) this.set(x, y, this.jit(c, amt)); }
  specks(c, n, amt) { for (let i = 0; i < n; i++) this.set(this.ri(16), this.ri(16), this.jit(c, amt || 0.05)); }
  clear() { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) this.set(x, y, [0, 0, 0], 0); }
}

// ---------- Pelukis tekstur ----------
function paintDirt(p) {
  p.noise([134, 96, 66], 0.08);
  p.specks([104, 73, 49], 28);
  p.specks([166, 125, 88], 12);
}
function paintStone(p) {
  p.noise([128, 128, 132], 0.06);
  for (let k = 0; k < 7; k++) {
    const x = p.ri(16), y = p.ri(16), len = 2 + p.ri(4);
    for (let i = 0; i < len; i++) p.set(x + i, y, p.jit([104, 104, 108], 0.04));
  }
  p.specks([152, 152, 156], 10);
}
function paintLeaves(p, base) {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    if (p.r() < 0.13) { p.set(x, y, [0, 0, 0], 0); continue; }
    let c = p.jit(base, 0.14);
    if (p.r() < 0.2) c = scaleC(c, 0.76);
    else if (p.r() < 0.1) c = scaleC(c, 1.15);
    p.set(x, y, c);
  }
}
function paintBevel(p, base) {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    let c = p.jit(base, 0.035);
    if (x === 0 || y === 0) c = scaleC(base, 1.22);
    else if (x === 15 || y === 15) c = scaleC(base, 0.68);
    else if (x === 1 || y === 1) c = scaleC(base, 1.1);
    else if (x === 14 || y === 14) c = scaleC(base, 0.84);
    p.set(x, y, c);
  }
  const w = [255, 255, 255];
  [[4, 3], [3, 4], [4, 4], [5, 4], [4, 5], [11, 10], [10, 11], [11, 11], [12, 11], [11, 12]].forEach(([x, y]) => p.set(x, y, w));
}
function paintOre(p, color) {
  paintStone(p);
  for (let k = 0; k < 5; k++) {
    const cx = 1 + p.ri(13), cy = 1 + p.ri(13);
    for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
      if (p.r() < 0.8) p.set(cx + dx, cy + dy, p.jit(color, 0.1));
    }
    p.set(cx, cy, scaleC(color, 1.2));
  }
}
function paintPumpkinSide(p) {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    let c = p.jit([236, 134, 34], 0.05);
    if (x % 4 === 0) c = [198, 100, 22];
    if (y === 0 || y === 15) c = [204, 106, 26];
    p.set(x, y, c);
  }
}
function paintFlower(p, petal, center) {
  p.clear();
  const stem = [62, 142, 50];
  for (let y = 7; y < 16; y++) p.set(7, y, stem);
  p.set(6, 12, [74, 162, 58]); p.set(5, 11, [74, 162, 58]);
  p.set(8, 13, [74, 162, 58]); p.set(9, 12, [74, 162, 58]);
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    const m = Math.abs(dx) + Math.abs(dy);
    if (m === 0 || m > 3 || (Math.abs(dx) === 2 && Math.abs(dy) === 2)) continue;
    p.set(7 + dx, 4 + dy, p.jit(m === 3 ? scaleC(petal, 0.82) : petal, 0.06));
  }
  p.set(7, 4, center);
}
function paintColor(p, c) {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    let col = p.jit(c, 0.04);
    if ((x + y * 3) % 7 === 0) col = scaleC(col, 0.96);
    if (x === 0 || y === 0 || x === 15 || y === 15) col = scaleC(c, 0.86);
    p.set(x, y, col);
  }
}

tile('grass_top', p => { p.noise([96, 178, 64], 0.09); p.specks([72, 146, 48], 34); p.specks([130, 206, 88], 14); });
tile('grass_side', p => {
  paintDirt(p);
  for (let x = 0; x < 16; x++) {
    const depth = 3 + (p.r() < 0.55 ? 1 : 0) + (p.r() < 0.25 ? 1 : 0);
    for (let y = 0; y < depth; y++) p.set(x, y, p.jit(y === depth - 1 ? [78, 150, 52] : [96, 178, 64], 0.08));
  }
});
tile('dirt', paintDirt);
tile('stone', paintStone);
tile('cobble', p => {
  const pts = [];
  for (let i = 0; i < 9; i++) pts.push([p.r() * 16, p.r() * 16, 0.86 + p.r() * 0.28]);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    let d1 = 1e9, d2 = 1e9, best = 0;
    for (let k = 0; k < pts.length; k++) {
      for (let oy = -16; oy <= 16; oy += 16) for (let ox = -16; ox <= 16; ox += 16) {
        const dx = x + 0.5 - pts[k][0] - ox, dy = y + 0.5 - pts[k][1] - oy;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < d1) { d2 = d1; d1 = d; best = k; } else if (d < d2) d2 = d;
      }
    }
    const base = scaleC([124, 124, 128], pts[best][2]);
    p.set(x, y, d2 - d1 < 1.1 ? p.jit([78, 78, 82], 0.05) : p.jit(base, 0.05));
  }
});
tile('sand', p => { p.noise([232, 214, 150], 0.04); p.specks([208, 186, 124], 24); p.specks([247, 234, 188], 14); });
tile('log_side', p => {
  for (let x = 0; x < 16; x++) {
    const col = p.jit([116, 84, 52], 0.07);
    const dark = x % 4 === 1;
    for (let y = 0; y < 16; y++) {
      let c = p.jit(col, 0.05);
      if (dark) c = scaleC(c, 0.76);
      p.set(x, y, c);
    }
  }
  for (let k = 0; k < 3; k++) { const x = 1 + p.ri(14), y = 1 + p.ri(13); p.set(x, y, [74, 52, 30]); p.set(x, y + 1, [74, 52, 30]); }
});
tile('log_top', p => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
    if (d > 6.6) p.set(x, y, p.jit([104, 74, 44], 0.06));
    else p.set(x, y, p.jit(Math.floor(d) % 2 === 0 ? [186, 148, 98] : [158, 120, 74], 0.04));
  }
});
tile('planks', p => {
  for (let b = 0; b < 4; b++) {
    const base = p.jit([190, 146, 92], 0.06);
    const seamX = b % 2 ? 4 : 12;
    for (let yy = 0; yy < 4; yy++) {
      const y = b * 4 + yy;
      for (let x = 0; x < 16; x++) {
        let c = p.jit(base, 0.03);
        if (yy === 3) c = scaleC(base, 0.66);
        else if (x === seamX) c = scaleC(base, 0.74);
        p.set(x, y, c);
      }
    }
  }
});
tile('leaves', p => paintLeaves(p, [62, 148, 50]));
tile('pink_leaves', p => paintLeaves(p, [242, 150, 194]));
tile('brick', p => {
  const cols = {};
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const row = y >> 2, off = row % 2 ? 4 : 0;
    const mortar = (y % 4 === 3) || ((x + off) % 8 === 7);
    if (mortar) { p.set(x, y, p.jit([208, 200, 188], 0.03)); continue; }
    const key = row * 4 + ((x + off) >> 3);
    if (!cols[key]) cols[key] = p.jit([176, 74, 56], 0.09);
    p.set(x, y, p.jit(cols[key], 0.05));
  }
});
tile('stonebrick', p => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const row = y >> 3, off = row ? 4 : 0;
    const lx = (x + off) % 8, ly = y % 8;
    let c = p.jit([134, 134, 138], 0.05);
    if (ly === 7 || lx === 7) c = [86, 86, 90];
    else if (ly === 0 || lx === 0) c = [160, 160, 164];
    p.set(x, y, c);
  }
});
tile('glass', p => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const border = x === 0 || y === 0 || x === 15 || y === 15;
    if (border) p.set(x, y, [214, 236, 246]); else p.set(x, y, [0, 0, 0], 0);
  }
  [[3, 5], [4, 4], [5, 3], [3, 8], [4, 7], [5, 6], [6, 5], [7, 4], [8, 3], [10, 12], [11, 11], [12, 10]]
    .forEach(([x, y]) => p.set(x, y, [240, 250, 255]));
});
tile('water', p => {
  p.noise([48, 110, 214], 0.05);
  for (let k = 0; k < 6; k++) {
    const y = p.ri(16), x = p.ri(12), len = 3 + p.ri(4);
    for (let i = 0; i < len; i++) p.set(x + i, y, [92, 154, 238]);
  }
});
tile('snow', p => { p.noise([244, 248, 255], 0.02); p.specks([220, 230, 244], 18, 0.02); });
tile('snow_side', p => {
  paintDirt(p);
  for (let x = 0; x < 16; x++) {
    const depth = 4 + (p.r() < 0.5 ? 1 : 0) + (p.r() < 0.3 ? 1 : 0);
    for (let y = 0; y < depth; y++) p.set(x, y, p.jit([242, 247, 255], 0.02));
  }
});
tile('bedrock', p => {
  const cs = [[58, 58, 60], [34, 34, 36], [96, 96, 100], [72, 72, 74]];
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) p.set(x, y, p.jit(cs[p.ri(4)], 0.05));
});
tile('lamp', p => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const edge = Math.min(x, y, 15 - x, 15 - y);
    let c;
    if (edge === 0) c = [96, 66, 34];
    else if (edge === 1) c = [146, 104, 52];
    else {
      const d = Math.hypot(x - 7.5, y - 7.5);
      c = mixC([255, 253, 226], [255, 198, 72], Math.min(1, d / 7));
      if (x === 7 || x === 8 || y === 7 || y === 8) c = mixC(c, [222, 160, 60], 0.45);
    }
    p.set(x, y, p.jit(c, 0.02));
  }
});
tile('gold', p => paintBevel(p, [246, 196, 56]));
tile('gem', p => paintBevel(p, [86, 222, 232]));
tile('gold_ore', p => paintOre(p, [250, 206, 70]));
tile('gem_ore', p => paintOre(p, [96, 230, 240]));
tile('cactus_side', p => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    let c = p.jit([80, 156, 64], 0.05);
    if (x % 5 === 2) c = [60, 122, 48];
    if (x === 0 || x === 15) c = [48, 100, 40];
    p.set(x, y, c);
  }
  for (let k = 0; k < 9; k++) p.set(p.ri(16), p.ri(16), [236, 236, 196]);
});
tile('cactus_top', p => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const edge = Math.min(x, y, 15 - x, 15 - y);
    let c = edge === 0 ? [48, 100, 40] : p.jit([98, 172, 76], 0.05);
    if (edge === 3) c = [72, 138, 58];
    p.set(x, y, c);
  }
});
tile('melon_side', p => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const stripe = ((x + ((y >> 2) % 2)) % 4) < 2;
    p.set(x, y, p.jit(stripe ? [50, 126, 40] : [120, 192, 66], 0.05));
  }
});
tile('melon_top', p => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
    let c = p.jit([120, 192, 66], 0.05);
    if (d > 6.6 || Math.floor(d) === 4) c = [50, 126, 40];
    if (d < 1.6) c = [112, 90, 48];
    p.set(x, y, c);
  }
});
tile('pumpkin_side', paintPumpkinSide);
tile('pumpkin_face', p => {
  paintPumpkinSide(p);
  const g = [255, 220, 96];
  // mata (segi tiga) dan senyuman
  [[4, 4], [3, 5], [4, 5], [5, 5], [3, 6], [4, 6], [5, 6],
   [11, 4], [10, 5], [11, 5], [12, 5], [10, 6], [11, 6], [12, 6],
   [3, 9], [12, 9], [3, 10], [4, 10], [5, 10], [7, 10], [8, 10], [10, 10], [11, 10], [12, 10],
   [4, 11], [5, 11], [6, 11], [7, 11], [8, 11], [9, 11], [10, 11], [11, 11],
   [6, 12], [7, 12], [8, 12], [9, 12]].forEach(([x, y]) => p.set(x, y, g));
});
tile('pumpkin_top', p => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const d = Math.hypot(x - 7.5, y - 7.5);
    let c = p.jit([236, 134, 34], 0.05);
    if (Math.floor(d) % 3 === 0 && d > 2) c = [206, 108, 24];
    if (d < 1.8) c = [96, 120, 40];
    p.set(x, y, c);
  }
});
tile('flower_red', p => paintFlower(p, [228, 48, 58], [252, 216, 64]));
tile('flower_yellow', p => paintFlower(p, [252, 214, 48], [236, 126, 30]));
tile('tallgrass', p => {
  p.clear();
  for (let k = 0; k < 7; k++) {
    let x = 1 + p.ri(14);
    const h = 6 + p.ri(9);
    for (let i = 0; i < h; i++) {
      p.set(x, 15 - i, p.jit([86, 168, 58], 0.12));
      if (p.r() < 0.18) x += p.r() < 0.5 ? -1 : 1;
    }
  }
});

const COLOR_BLOCKS = [
  ['Merah', [222, 52, 52]], ['Oren', [242, 140, 40]], ['Kuning', [250, 214, 52]],
  ['Hijau Muda', [132, 220, 72]], ['Hijau', [40, 150, 62]], ['Biru Muda', [92, 192, 242]],
  ['Biru', [52, 92, 212]], ['Ungu', [142, 72, 202]], ['Merah Jambu', [246, 142, 192]],
  ['Putih', [240, 240, 240]], ['Kelabu', [122, 122, 128]], ['Hitam', [36, 36, 42]],
];
COLOR_BLOCKS.forEach(([n, c], i) => tile('color' + i, p => paintColor(p, c)));

// ---------- Senjata & barang (gambar rata 16x16) ----------
function paintSword(p, blade, edge, guard) {
  p.clear();
  for (let i = 0; i <= 8; i++) {
    const x = 5 + i, y = 10 - i;
    p.set(x, y, blade); p.set(x + 1, y, edge); p.set(x, y + 1, scaleC(blade, 0.7));
  }
  p.set(14, 1, edge); p.set(14, 2, blade);
  for (const [x, y] of [[2, 9], [3, 10], [4, 11], [5, 12], [6, 13]]) p.set(x, y, guard);
  for (const [x, y] of [[3, 12], [2, 13], [1, 14]]) p.set(x, y, [110, 72, 40]);
  p.set(0, 15, guard);
}
tile('sword_wood', p => paintSword(p, [176, 132, 80], [214, 172, 116], [110, 76, 42]));
tile('sword_gold', p => paintSword(p, [246, 196, 56], [255, 240, 150], [180, 120, 40]));
tile('sword_gem', p => paintSword(p, [86, 214, 230], [210, 250, 255], [60, 120, 200]));
tile('wand', p => {
  p.clear();
  for (let i = 0; i < 9; i++) { p.set(2 + i, 14 - i, [120, 70, 160]); p.set(3 + i, 14 - i, [160, 110, 200]); }
  const star = [[11, 1], [10, 2], [11, 2], [12, 2], [8, 3], [9, 3], [10, 3], [11, 3], [12, 3], [13, 3], [14, 3],
    [9, 4], [10, 4], [11, 4], [12, 4], [13, 4], [10, 5], [11, 5], [12, 5], [9, 6], [10, 6], [12, 6], [13, 6], [9, 7], [13, 7]];
  for (const [x, y] of star) p.set(x, y, [255, 222, 60]);
  p.set(11, 3, [255, 255, 220]); p.set(11, 4, [255, 250, 180]);
});
tile('apple', p => {
  p.clear();
  for (let y = 4; y < 15; y++) for (let x = 2; x < 14; x++) {
    const d = Math.hypot((x - 7.5) / 5.6, (y - 9.5) / 5.3);
    if (d <= 1) p.set(x, y, d < 0.5 && x < 7 && y < 9 ? [255, 120, 110] : p.jit([214, 40, 46], 0.06));
  }
  p.set(7, 3, [100, 70, 40]); p.set(8, 2, [100, 70, 40]);
  for (const [x, y] of [[9, 2], [10, 2], [10, 1], [11, 1], [9, 3]]) p.set(x, y, [80, 170, 60]);
});
tile('star_proj', p => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5) / 8; p.set(x, y, mixC([255, 255, 230], [255, 200, 40], d)); } });

// ---------- Kulit raksasa (reka bentuk sendiri, comel & tidak menakutkan) ----------
const ZSKIN = [124, 192, 92];
tile('zombie_face', p => {
  p.noise(ZSKIN, 0.05);
  for (let y = 0; y < 3; y++) for (let x = 0; x < 16; x++) if (y < 2 || x % 3 !== 1) p.set(x, y, p.jit([70, 96, 52], 0.08));
  for (const ox of [2, 9]) {
    for (let y = 5; y < 10; y++) for (let x = ox; x < ox + 5; x++) p.set(x, y, [250, 250, 245]);
    p.set(ox + 2, 7, [30, 30, 40]); p.set(ox + 3, 7, [30, 30, 40]); p.set(ox + 2, 8, [30, 30, 40]); p.set(ox + 3, 8, [30, 30, 40]);
    p.set(ox + 2, 6, [255, 255, 255]);
  }
  for (let x = 5; x <= 10; x++) p.set(x, 12, [70, 40, 40]);
  p.set(4, 11, [70, 40, 40]); p.set(11, 11, [70, 40, 40]);
  p.set(6, 13, [250, 250, 240]); p.set(9, 13, [250, 250, 240]);
  p.set(2, 11, [230, 140, 140]); p.set(13, 11, [230, 140, 140]);
});
tile('zombie_head', p => {
  p.noise(ZSKIN, 0.05);
  for (let y = 0; y < 5; y++) for (let x = 0; x < 16; x++) if (y < 3 || (x * 7 + y) % 4) p.set(x, y, p.jit([70, 96, 52], 0.08));
});
tile('zombie_hair', p => p.noise([70, 96, 52], 0.1));
tile('zombie_skin', p => { p.noise(ZSKIN, 0.05); p.specks([100, 160, 74], 10); });
tile('zombie_shirt', p => {
  p.noise([150, 84, 196], 0.05);
  for (let x = 0; x < 16; x++) if (x % 4 < 2) p.set(x, 15, [0, 0, 0], 0);
  for (let y = 2; y < 14; y += 4) for (let x = 0; x < 16; x++) p.set(x, y, [170, 110, 214]);
});
tile('zombie_pants', p => { p.noise([60, 70, 120], 0.06); for (let y = 0; y < 16; y++) p.set(7, y, [44, 52, 96]); });
tile('jeli_face', p => {
  p.noise([96, 214, 170], 0.04);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (x === 0 || y === 0 || x === 15 || y === 15) p.set(x, y, [60, 170, 130]);
  for (const ox of [3, 10]) { p.set(ox, 6, [20, 40, 40]); p.set(ox + 1, 6, [20, 40, 40]); p.set(ox, 7, [20, 40, 40]); p.set(ox + 1, 7, [20, 40, 40]); p.set(ox, 6, [255, 255, 255]); }
  for (const [x, y] of [[5, 10], [6, 11], [7, 11], [8, 11], [9, 11], [10, 10]]) p.set(x, y, [30, 80, 70]);
  p.set(3, 3, [200, 255, 230]); p.set(4, 3, [200, 255, 230]); p.set(3, 4, [200, 255, 230]);
});
tile('jeli_side', p => {
  p.noise([96, 214, 170], 0.04);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (x === 0 || y === 0 || x === 15 || y === 15) p.set(x, y, [60, 170, 130]);
  p.set(3, 3, [200, 255, 230]); p.set(4, 3, [200, 255, 230]); p.set(3, 4, [200, 255, 230]);
});

// ---------- Senjata & perlindungan baharu ----------
const STEEL = [176, 186, 198], STEEL_D = [126, 136, 152], STEEL_L = [228, 234, 242];
tile('pickaxe', p => {
  p.clear();
  for (let i = 0; i <= 9; i++) { p.set(2 + i, 14 - i, [120, 80, 44]); p.set(3 + i, 14 - i, [150, 104, 60]); }
  for (let k = 0; k <= 8; k++) {
    const x = 6 + k, y = 1 + k;
    const bend = (k === 0 || k === 8) ? 1 : 0;
    p.set(x - bend, y + bend, STEEL); p.set(x + 1 - bend, y + bend, k < 4 ? STEEL_L : STEEL_D);
  }
});
tile('trident', p => {
  p.clear();
  const SH = [56, 150, 160], PR = [120, 220, 210], TIP = [235, 255, 250];
  for (let i = 0; i <= 8; i++) { p.set(2 + i, 14 - i, SH); p.set(2 + i, 15 - i, scaleC(SH, 0.7)); }
  for (const [x, y] of [[9, 3], [10, 4], [11, 5], [12, 6], [13, 7]]) p.set(x, y, PR);
  for (const [x, y] of [[10, 2], [14, 6], [12, 4], [13, 3]]) p.set(x, y, PR);
  for (const [x, y] of [[11, 1], [15, 5], [14, 2]]) p.set(x, y, TIP);
});
function shieldShape(x, y) {
  const hw = y < 9 ? 6.5 : 6.5 - (y - 8) * 0.95;
  return y >= 1 && y <= 15 && Math.abs(x - 7.5) <= hw;
}
tile('shield', p => {
  p.clear();
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    if (!shieldShape(x, y)) continue;
    const edge = !shieldShape(x - 1, y) || !shieldShape(x + 1, y) || !shieldShape(x, y - 1) || !shieldShape(x, y + 1);
    p.set(x, y, edge ? [236, 192, 64] : p.jit([52, 92, 206], 0.04));
  }
  for (const [x, y] of [[7, 4], [8, 4], [6, 5], [7, 5], [8, 5], [9, 5], [5, 6], [6, 6], [7, 6], [8, 6], [9, 6], [10, 6], [6, 7], [7, 7], [8, 7], [9, 7], [6, 8], [9, 8]]) p.set(x, y, [250, 250, 250]);
});
tile('armor', p => {
  p.clear();
  for (let y = 2; y < 15; y++) for (let x = 1; x < 15; x++) {
    const shoulder = y < 6, body = x >= 4 && x <= 11, neck = y < 4 && x >= 6 && x <= 9;
    if ((!shoulder && !body) || neck) continue;
    let c = p.jit(STEEL, 0.03);
    if (x === 1 || x === 14 || y === 14 || x === 4 && !shoulder || x === 11 && !shoulder) c = STEEL_D;
    if (x === 2 || y === 2) c = STEEL_L;
    p.set(x, y, c);
  }
  for (const [x, y] of [[7, 7], [8, 7], [7, 8], [8, 8], [6, 8], [9, 8], [7, 9], [8, 9]]) p.set(x, y, [240, 196, 60]);
});
tile('armor_metal', p => {
  p.noise(STEEL, 0.03);
  for (let x = 0; x < 16; x++) { p.set(x, 5, STEEL_D); p.set(x, 11, STEEL_D); p.set(x, 6, STEEL_L); p.set(x, 12, STEEL_L); }
  for (const [x, y] of [[2, 2], [13, 2], [2, 8], [13, 8], [2, 14], [13, 14]]) p.set(x, y, [240, 245, 250]);
});
tile('armor_chest', p => {
  p.noise(STEEL, 0.03);
  for (let y = 0; y < 16; y++) { p.set(0, y, STEEL_D); p.set(15, y, STEEL_D); }
  for (let x = 0; x < 16; x++) p.set(x, 15, STEEL_D);
  for (const [x, y] of [[7, 4], [8, 4], [6, 5], [7, 5], [8, 5], [9, 5], [5, 6], [6, 6], [7, 6], [8, 6], [9, 6], [10, 6], [6, 7], [7, 7], [8, 7], [9, 7], [6, 8], [9, 8]]) p.set(x, y, [240, 196, 60]);
});
tile('armor_helmet', p => {
  p.noise(STEEL, 0.03);
  for (let x = 2; x < 14; x++) { p.set(x, 7, [30, 34, 44]); p.set(x, 8, [30, 34, 44]); }
  for (const x of [7, 8]) for (let y = 7; y < 14; y++) p.set(x, y, STEEL_L);
  for (let x = 0; x < 16; x++) p.set(x, 0, STEEL_L);
});
tile('plume', p => p.noise([210, 50, 60], 0.06));

// ---------- Watak pemain (reka bentuk sendiri) ----------
const PSKIN = [212, 160, 118], PHAIR = [38, 30, 28];
tile('player_skin', p => p.noise(PSKIN, 0.03));
tile('player_hair', p => p.noise(PHAIR, 0.08));
tile('player_head', p => {
  p.noise(PSKIN, 0.03);
  for (let y = 0; y < 7; y++) for (let x = 0; x < 16; x++) if (y < 5 || (x * 5 + y) % 3) p.set(x, y, p.jit(PHAIR, 0.08));
});
tile('player_face', p => {
  p.noise(PSKIN, 0.03);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 16; x++) if (y < 3 || x % 4 !== 2) p.set(x, y, p.jit(PHAIR, 0.08));
  for (const ox of [3, 10]) {
    p.set(ox, 6, PHAIR); p.set(ox + 1, 6, PHAIR); p.set(ox + 2, 6, PHAIR);
    p.set(ox, 8, [255, 255, 255]); p.set(ox + 1, 8, [40, 30, 30]); p.set(ox + 2, 8, [40, 30, 30]);
    p.set(ox, 9, [255, 255, 255]); p.set(ox + 1, 9, [40, 30, 30]); p.set(ox + 2, 9, [40, 30, 30]);
  }
  for (const [x, y] of [[5, 12], [6, 13], [7, 13], [8, 13], [9, 13], [10, 12]]) p.set(x, y, [150, 70, 60]);
  p.set(2, 11, [230, 140, 130]); p.set(13, 11, [230, 140, 130]);
});
tile('player_shirt', p => { p.noise([36, 150, 200], 0.04); for (let x = 0; x < 16; x++) p.set(x, 0, [26, 110, 160]); });
tile('player_shirt_front', p => {
  p.noise([36, 150, 200], 0.04);
  for (let x = 5; x < 11; x++) p.set(x, 0, PSKIN);
  for (const [x, y] of [[7, 5], [8, 5], [6, 6], [7, 6], [8, 6], [9, 6], [5, 7], [6, 7], [7, 7], [8, 7], [9, 7], [10, 7], [6, 8], [7, 8], [8, 8], [9, 8], [6, 9], [9, 9]]) p.set(x, y, [255, 214, 60]);
});
tile('player_arm', p => { p.noise(PSKIN, 0.03); for (let y = 0; y < 5; y++) for (let x = 0; x < 16; x++) p.set(x, y, p.jit([36, 150, 200], 0.04)); });
tile('player_pants', p => {
  p.noise([52, 60, 112], 0.05);
  for (let y = 12; y < 16; y++) for (let x = 0; x < 16; x++) p.set(x, y, p.jit([70, 50, 40], 0.05));
});

// ---------- Raksasa baharu ----------
function paintGiant(p) {
  p.noise([118, 118, 112], 0.07);
  for (let k = 0; k < 6; k++) { const x = p.ri(16), y = p.ri(16); for (let i = 0; i < 4; i++) p.set(x + i, y + (i >> 1), [86, 86, 82]); }
  p.specks([84, 140, 60], 18, 0.1);
}
tile('giant_body', paintGiant);
tile('giant_face', p => {
  paintGiant(p);
  for (const ox of [3, 10]) for (let y = 5; y < 8; y++) for (let x = ox; x < ox + 3; x++) p.set(x, y, y === 5 ? [255, 236, 120] : [255, 170, 40]);
  for (let x = 5; x < 11; x++) p.set(x, 11, [50, 50, 46]);
});
tile('bat_body', p => p.noise([78, 56, 96], 0.07));
tile('bat_face', p => {
  p.noise([78, 56, 96], 0.07);
  for (const ox of [4, 9]) { p.set(ox, 6, [255, 255, 255]); p.set(ox + 1, 6, [255, 255, 255]); p.set(ox, 7, [255, 255, 255]); p.set(ox + 1, 7, [20, 20, 30]); }
  p.set(6, 11, [255, 255, 255]); p.set(9, 11, [255, 255, 255]);
  for (let x = 6; x <= 9; x++) p.set(x, 10, [50, 30, 50]);
});
tile('bat_wing', p => {
  p.noise([104, 72, 126], 0.05);
  for (let y = 0; y < 16; y++) for (const x of [3, 8, 13]) p.set(x, y, [60, 40, 76]);
});
tile('crab_shell', p => { p.noise([226, 92, 50], 0.05); p.specks([250, 150, 110], 14, 0.05); });
tile('crab_face', p => {
  p.noise([226, 92, 50], 0.05);
  for (const ox of [3, 10]) for (let y = 3; y < 7; y++) for (let x = ox; x < ox + 3; x++) p.set(x, y, [250, 250, 250]);
  p.set(4, 5, [20, 20, 20]); p.set(11, 5, [20, 20, 20]); p.set(4, 4, [20, 20, 20]); p.set(11, 4, [20, 20, 20]);
  for (const [x, y] of [[5, 11], [6, 12], [7, 12], [8, 12], [9, 12], [10, 11]]) p.set(x, y, [120, 30, 20]);
});
tile('robot_body', p => {
  p.noise([150, 156, 168], 0.03);
  for (let i = 0; i < 16; i++) { p.set(i, 0, [110, 116, 128]); p.set(0, i, [110, 116, 128]); p.set(i, 8, [120, 126, 138]); }
  for (const [x, y] of [[2, 2], [13, 2], [2, 13], [13, 13], [2, 10], [13, 10]]) p.set(x, y, [210, 214, 222]);
});
tile('robot_face', p => {
  p.noise([34, 38, 48], 0.04);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const d = Math.hypot(x - 7.5, y - 7.5);
    if (d < 3.6) p.set(x, y, d < 1.6 ? [255, 220, 200] : [240, 50, 50]);
    if (x === 0 || y === 0 || x === 15 || y === 15) p.set(x, y, [150, 156, 168]);
  }
});

// ---------- Senjata pusingan 4 ----------
tile('bow', p => {
  p.clear();
  const RB = [[230, 60, 60], [245, 150, 40], [250, 220, 50], [80, 200, 80], [70, 140, 240], [150, 80, 220]];
  for (let i = 0; i <= 12; i++) {
    const a = -1.0 + i / 12 * 2.0, x = Math.round(4 + Math.cos(a) * 7), y = Math.round(8 + Math.sin(a) * 7);
    p.set(x, y, RB[i % RB.length]); p.set(x + 1, y, RB[(i + 1) % RB.length]);
  }
  for (let y = 1; y <= 15; y++) p.set(5, y, [240, 240, 240]);
  for (let x = 2; x <= 13; x++) p.set(x, 8, [150, 110, 70]);
  p.set(14, 8, [200, 200, 210]); p.set(13, 7, [200, 200, 210]); p.set(13, 9, [200, 200, 210]);
});
tile('hammer', p => {
  p.clear();
  for (let i = 0; i <= 9; i++) { p.set(2 + i, 14 - i, [120, 80, 44]); p.set(3 + i, 14 - i, [150, 104, 60]); }
  for (let y = 0; y < 7; y++) for (let x = 8; x < 16; x++) {
    const e = x === 8 || x === 15 || y === 0 || y === 6;
    p.set(x, y, e ? [110, 120, 140] : p.jit([170, 180, 200], 0.04));
  }
  for (const [x, y] of [[12, 1], [11, 2], [12, 2], [10, 3], [11, 3], [12, 3], [11, 4], [10, 5]]) p.set(x, y, [255, 230, 60]);
});
function paintElemSword(p, blade, edge, glow) {
  paintSword(p, blade, edge, [90, 70, 50]);
  for (const [x, y] of [[9, 3], [12, 1], [7, 6], [13, 4]]) p.set(x, y, glow);
}
tile('sword_fire', p => paintElemSword(p, [240, 90, 40], [255, 210, 80], [255, 250, 180]));
tile('sword_ice', p => paintElemSword(p, [130, 210, 250], [235, 250, 255], [255, 255, 255]));
tile('boomerang', p => {
  p.clear();
  for (let i = 0; i < 9; i++) { p.set(2 + i, 3 + i, [230, 140, 50]); p.set(3 + i, 3 + i, [250, 180, 80]); }
  for (let i = 0; i < 8; i++) { p.set(11 + Math.min(i, 2), 11 - i, [230, 140, 50]); p.set(12 + Math.min(i, 2), 11 - i, [200, 110, 40]); }
  for (const [x, y] of [[4, 5], [6, 7], [8, 9], [13, 6], [13, 8]]) p.set(x, y, [70, 160, 220]);
});
tile('bell', p => {
  p.clear();
  for (let y = 2; y < 13; y++) {
    const hw = 2 + (y - 2) * 0.45;
    for (let x = 0; x < 16; x++) if (Math.abs(x - 7.5) <= hw) p.set(x, y, p.jit(y > 10 ? [120, 190, 240] : [170, 220, 250], 0.04));
  }
  p.set(7, 1, [200, 230, 250]); p.set(8, 1, [200, 230, 250]); p.set(7, 13, [80, 140, 200]); p.set(8, 13, [80, 140, 200]); p.set(7, 14, [60, 110, 170]);
  for (const [x, y] of [[5, 5], [6, 4], [10, 6], [9, 8]]) p.set(x, y, [255, 255, 255]);
});
tile('fireball', p => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5) / 8; p.set(x, y, mixC([255, 250, 200], [240, 80, 20], d)); } });
tile('ice_shard', p => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5) / 8; p.set(x, y, mixC([255, 255, 255], [110, 200, 250], d)); } });

// ---------- Blok baharu ----------
tile('ice', p => {
  p.noise([168, 214, 245], 0.04);
  for (let k = 0; k < 5; k++) { let x = p.ri(16), y = p.ri(16); for (let i = 0; i < 6; i++) { p.set(x, y, [235, 248, 255]); x += p.r() < 0.5 ? 1 : 0; y += 1; } }
  for (let i = 0; i < 16; i++) { p.set(i, 0, [200, 232, 252]); p.set(0, i, [200, 232, 252]); }
});
tile('magma', p => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const v = Math.sin(x * 1.3 + y * 0.7) + Math.sin(y * 1.1 - x * 0.5);
    p.set(x, y, v > 0.6 ? p.jit([255, 200, 60], 0.06) : v > -0.2 ? p.jit([235, 90, 30], 0.06) : p.jit([70, 30, 25], 0.08));
  }
});

// ---------- Raksasa pusingan 4 ----------
tile('snowling_body', p => { p.noise([246, 250, 255], 0.02); p.specks([215, 228, 242], 12, 0.03); for (const y of [4, 9]) p.set(7, y, [40, 40, 50]); });
tile('snowling_face', p => {
  p.noise([246, 250, 255], 0.02);
  for (const ox of [4, 10]) { p.set(ox, 6, [30, 30, 40]); p.set(ox + 1, 6, [30, 30, 40]); p.set(ox, 7, [30, 30, 40]); p.set(ox + 1, 7, [30, 30, 40]); }
  for (let x = 7; x <= 9; x++) p.set(x, 9, [245, 140, 40]);
  for (const x of [5, 7, 9, 11]) p.set(x, 12, [40, 40, 50]);
});
tile('bee_body', p => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) p.set(x, y, p.jit(Math.floor(y / 4) % 2 ? [40, 34, 30] : [250, 200, 40], 0.04)); });
tile('bee_face', p => {
  p.noise([250, 200, 40], 0.04);
  for (const ox of [3, 10]) for (let y = 5; y < 9; y++) for (let x = ox; x < ox + 3; x++) p.set(x, y, [30, 30, 30]);
  p.set(4, 5, [255, 255, 255]); p.set(11, 5, [255, 255, 255]);
  for (const [x, y] of [[6, 12], [7, 13], [8, 13], [9, 12]]) p.set(x, y, [120, 60, 20]);
});
tile('bee_wing', p => { p.noise([225, 240, 255], 0.03); for (let i = 0; i < 16; i++) p.set(i, 8, [180, 200, 230]); });
tile('cactus_face', p => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    let c = p.jit([80, 156, 64], 0.05);
    if (x % 5 === 2) c = [60, 122, 48];
    p.set(x, y, c);
  }
  for (const ox of [3, 10]) { p.set(ox, 5, [255, 255, 255]); p.set(ox + 1, 5, [20, 20, 20]); p.set(ox, 6, [255, 255, 255]); p.set(ox + 1, 6, [20, 20, 20]); }
  for (let x = 5; x <= 10; x++) p.set(x, 10, [40, 70, 30]);
  for (const x of [6, 9]) p.set(x, 11, [250, 250, 230]);
  p.set(7, 1, [255, 120, 180]); p.set(8, 1, [255, 120, 180]); p.set(7, 0, [255, 170, 210]);
});
tile('dragon_body', p => { p.noise([70, 170, 110], 0.05); for (let y = 0; y < 16; y += 4) for (let x = (y / 4 % 2) * 2; x < 16; x += 4) p.set(x, y, [50, 130, 85]); });
tile('dragon_belly', p => { p.noise([240, 210, 120], 0.04); for (let y = 2; y < 16; y += 4) for (let x = 0; x < 16; x++) p.set(x, y, [210, 180, 100]); });
tile('dragon_face', p => {
  p.noise([70, 170, 110], 0.05);
  for (const ox of [2, 10]) for (let y = 4; y < 8; y++) for (let x = ox; x < ox + 4; x++) p.set(x, y, [255, 240, 120]);
  p.set(4, 6, [30, 30, 30]); p.set(12, 6, [30, 30, 30]); p.set(4, 5, [30, 30, 30]); p.set(12, 5, [30, 30, 30]);
  for (const x of [5, 10]) p.set(x, 11, [30, 60, 40]);
  for (let x = 4; x <= 11; x++) p.set(x, 13, [180, 60, 50]);
});
tile('dragon_wing', p => { p.noise([150, 90, 200], 0.05); for (let y = 0; y < 16; y++) for (const x of [2, 7, 12]) p.set(x, y, [110, 60, 160]); });
tile('boss_ice', p => {
  p.noise([150, 205, 240], 0.05);
  for (let k = 0; k < 7; k++) { let x = p.ri(16), y = p.ri(16); for (let i = 0; i < 5; i++) { p.set(x, y, [235, 248, 255]); x += p.r() < 0.5 ? 1 : -1; y += 1; } }
  p.specks([100, 160, 220], 10, 0.05);
});
tile('boss_face', p => {
  p.noise([150, 205, 240], 0.05);
  for (const ox of [2, 10]) for (let y = 5; y < 8; y++) for (let x = ox; x < ox + 4; x++) p.set(x, y, y === 5 ? [255, 255, 255] : [120, 255, 255]);
  for (let x = 3; x <= 12; x++) p.set(x, 11, [40, 80, 130]);
  for (const x of [4, 7, 10]) { p.set(x, 12, [240, 250, 255]); p.set(x + 1, 12, [240, 250, 255]); }
  for (let x = 1; x < 15; x++) p.set(x, 2, [90, 140, 200]);
});
tile('boss_crown', p => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) p.set(x, y, mixC([255, 255, 255], [150, 230, 255], y / 16)); });

// ---------- Definisi blok ----------
const KIND_AIR = 0, KIND_CUBE = 1, KIND_LEAVES = 2, KIND_GLASS = 3, KIND_WATER = 4, KIND_PLANT = 5;
const BK_KIND = new Uint8Array(256);
const BK_SOLID = new Uint8Array(256);
const BK_OPAQUE = new Uint8Array(256);
const BK_EMIT = new Uint8Array(256);
const BK_TILES = new Uint8Array(256 * 6); // susunan muka: +x, -x, +y, -y, +z, -z
const BK_NAME = ['Udara'];
const BK_SOUND = ['none'];
const B = { AIR: 0 };

function block(id, key, name, kind, tiles, sound, extra) {
  B[key] = id;
  BK_NAME[id] = name;
  BK_KIND[id] = kind;
  BK_SOLID[id] = (kind === KIND_CUBE || kind === KIND_LEAVES || kind === KIND_GLASS) ? 1 : 0;
  BK_OPAQUE[id] = kind === KIND_CUBE ? 1 : 0;
  BK_EMIT[id] = extra && extra.emit ? 1 : 0;
  BK_SOUND[id] = sound;
  const t = typeof tiles === 'string' ? { top: tiles, bottom: tiles, side: tiles } : tiles;
  const arr = [t.side, t.side, t.top, t.bottom, t.side, t.side];
  for (let f = 0; f < 6; f++) BK_TILES[id * 6 + f] = TILE[arr[f]];
}

block(1, 'GRASS', 'Rumput', KIND_CUBE, { top: 'grass_top', bottom: 'dirt', side: 'grass_side' }, 'soft');
block(2, 'DIRT', 'Tanah', KIND_CUBE, 'dirt', 'soft');
block(3, 'STONE', 'Batu', KIND_CUBE, 'stone', 'stone');
block(4, 'COBBLE', 'Batu Bulat', KIND_CUBE, 'cobble', 'stone');
block(5, 'SAND', 'Pasir', KIND_CUBE, 'sand', 'sand');
block(6, 'LOG', 'Kayu', KIND_CUBE, { top: 'log_top', bottom: 'log_top', side: 'log_side' }, 'wood');
block(7, 'PLANKS', 'Papan', KIND_CUBE, 'planks', 'wood');
block(8, 'LEAVES', 'Daun', KIND_LEAVES, 'leaves', 'plant');
block(9, 'GLASS', 'Kaca', KIND_GLASS, 'glass', 'glass');
block(10, 'BRICK', 'Bata', KIND_CUBE, 'brick', 'stone');
block(11, 'WATER', 'Air', KIND_WATER, 'water', 'water');
block(12, 'SNOW', 'Salji', KIND_CUBE, 'snow', 'sand');
block(13, 'SNOWGRASS', 'Rumput Salji', KIND_CUBE, { top: 'snow', bottom: 'dirt', side: 'snow_side' }, 'soft');
block(14, 'BEDROCK', 'Batu Dasar', KIND_CUBE, 'bedrock', 'stone');
block(15, 'LAMP', 'Lampu', KIND_CUBE, 'lamp', 'glass', { emit: true });
block(16, 'STONEBRICK', 'Bata Batu', KIND_CUBE, 'stonebrick', 'stone');
block(17, 'GOLD', 'Emas', KIND_CUBE, 'gold', 'metal', { emit: true });
block(18, 'GEM', 'Permata', KIND_CUBE, 'gem', 'metal', { emit: true });
block(19, 'GOLDORE', 'Bijih Emas', KIND_CUBE, 'gold_ore', 'stone');
block(20, 'GEMORE', 'Bijih Permata', KIND_CUBE, 'gem_ore', 'stone');
block(21, 'CACTUS', 'Kaktus', KIND_CUBE, { top: 'cactus_top', bottom: 'cactus_top', side: 'cactus_side' }, 'plant');
block(22, 'MELON', 'Tembikai', KIND_CUBE, { top: 'melon_top', bottom: 'melon_top', side: 'melon_side' }, 'wood');
block(23, 'PUMPKIN', 'Labu', KIND_CUBE, { top: 'pumpkin_top', bottom: 'pumpkin_top', side: 'pumpkin_face' }, 'wood');
block(24, 'PINKLEAVES', 'Daun Sakura', KIND_LEAVES, 'pink_leaves', 'plant');
block(25, 'FLOWER_RED', 'Bunga Merah', KIND_PLANT, 'flower_red', 'plant');
block(26, 'FLOWER_YELLOW', 'Bunga Kuning', KIND_PLANT, 'flower_yellow', 'plant');
block(27, 'TALLGRASS', 'Rumput Panjang', KIND_PLANT, 'tallgrass', 'plant');
const COLOR_BASE_ID = 28;
COLOR_BLOCKS.forEach(([n], i) => block(COLOR_BASE_ID + i, 'COLOR' + i, 'Blok ' + n, KIND_CUBE, 'color' + i, 'soft'));
block(40, 'ICE', 'Ais', KIND_CUBE, 'ice', 'glass');
block(41, 'MAGMA', 'Batu Lava', KIND_CUBE, 'magma', 'stone', { emit: true });

// Susunan blok dalam beg (inventori)
const INVENTORY_ORDER = [
  B.GRASS, B.DIRT, B.STONE, B.COBBLE, B.SAND, B.SNOW,
  B.LOG, B.PLANKS, B.LEAVES, B.PINKLEAVES, B.GLASS, B.BRICK,
  B.STONEBRICK, B.LAMP, B.GOLD, B.GEM, B.GOLDORE, B.GEMORE,
  B.CACTUS, B.MELON, B.PUMPKIN, B.FLOWER_RED, B.FLOWER_YELLOW, B.TALLGRASS,
  B.WATER, B.SNOWGRASS,
];
for (let i = 0; i < COLOR_BLOCKS.length; i++) INVENTORY_ORDER.push(COLOR_BASE_ID + i);
INVENTORY_ORDER.push(B.ICE, B.MAGMA);

// ---------- Senjata & barang (bukan blok, tidak boleh diletak) ----------
const KIND_ITEM = 6;
const ITEM_INFO = [];
function item(id, key, name, tileName, info) {
  B[key] = id;
  BK_NAME[id] = name;
  BK_KIND[id] = KIND_ITEM;
  BK_SOUND[id] = 'none';
  for (let f = 0; f < 6; f++) BK_TILES[id * 6 + f] = TILE[tileName];
  ITEM_INFO[id] = info;
}
item(200, 'SWORD_WOOD', 'Pedang Kayu', 'sword_wood', { type: 'sword', damage: 3 });
item(201, 'SWORD_GOLD', 'Pedang Emas', 'sword_gold', { type: 'sword', damage: 5 });
item(202, 'SWORD_GEM', 'Pedang Permata', 'sword_gem', { type: 'sword', damage: 8 });
item(203, 'WAND', 'Tongkat Bintang', 'wand', { type: 'wand', damage: 4 });
item(204, 'APPLE', 'Epal', 'apple', { type: 'food', heal: 6 });
item(205, 'PICKAXE', 'Beliung', 'pickaxe', { type: 'pickaxe', damage: 2 });
item(206, 'TRIDENT', 'Serampang', 'trident', { type: 'trident', damage: 6 });
item(207, 'SHIELD', 'Perisai', 'shield', { type: 'wear', slot: 'shield' });
item(208, 'ARMOR', 'Baju Besi Kesatria', 'armor', { type: 'wear', slot: 'armor' });
item(209, 'BOW', 'Busur Pelangi', 'bow', { type: 'bow', damage: 4 });
item(210, 'HAMMER', 'Tukul Petir', 'hammer', { type: 'hammer', damage: 6 });
item(211, 'SWORD_FIRE', 'Pedang Api', 'sword_fire', { type: 'sword', damage: 6, burn: true });
item(212, 'SWORD_ICE', 'Pedang Ais', 'sword_ice', { type: 'sword', damage: 5, freeze: true });
item(213, 'BOOMERANG', 'Bumerang', 'boomerang', { type: 'boomerang', damage: 4 });
item(214, 'BELL', 'Loceng Ribut', 'bell', { type: 'bell' });
const ITEM_ORDER = [B.SWORD_WOOD, B.SWORD_GOLD, B.SWORD_GEM, B.SWORD_FIRE, B.SWORD_ICE, B.TRIDENT, B.HAMMER,
  B.BOW, B.BOOMERANG, B.WAND, B.PICKAXE, B.APPLE, B.BELL];
const WEAR_ORDER = [B.ARMOR, B.SHIELD];

// ---------- Bina atlas tekstur ----------
// ---------- Robot TOPI ZEK YEAH (watak pemain robot, lukisan Syahmi) ----------
const RBY = [255, 210, 31], RBK = [31, 31, 39], RBB = [47, 125, 225], RBW = [244, 246, 250], RBR = [255, 61, 61];
tile('rb_yellow', p => {
  p.noise(RBY, 0.03);
  for (let x = 0; x < 16; x++) { p.set(x, 15, scaleC(RBY, 0.8)); p.set(x, 0, scaleC(RBY, 1.08)); }
  for (const [x, y] of [[2, 2], [13, 2], [2, 13], [13, 13]]) p.set(x, y, RBK);
});
tile('rb_chest', p => {
  p.noise(RBY, 0.03);
  for (let y = 3; y < 13; y++) for (let x = 3; x < 13; x++) p.set(x, y, p.jit(RBK, 0.05));
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const d = Math.hypot(x - 7.5, y - 7.5);
    if (d < 3) p.set(x, y, d < 1.4 ? [255, 236, 200] : RBR);
  }
  for (const [x, y] of [[1, 1], [14, 1], [1, 14], [14, 14]]) p.set(x, y, RBK);
});
tile('rb_black', p => {
  p.noise(RBK, 0.06);
  for (let x = 0; x < 16; x++) { p.set(x, 5, [60, 60, 74]); p.set(x, 11, [60, 60, 74]); }
});
tile('rb_leg', p => {
  p.noise(RBB, 0.04);
  for (let x = 0; x < 16; x++) { p.set(x, 6, RBW); p.set(x, 7, RBW); }
  for (let y = 0; y < 16; y++) p.set(0, y, scaleC(RBB, 0.8));
});
tile('rb_white', p => { p.noise(RBW, 0.02); for (let x = 0; x < 16; x++) p.set(x, 15, [200, 204, 214]); });
tile('rb_face', p => {
  p.noise(RBY, 0.03);
  for (let y = 2; y < 15; y++) for (let x = 2; x < 14; x++) p.set(x, y, p.jit([255, 244, 204], 0.02));
  for (const ox of [4, 10]) for (let y = 5; y < 9; y++) for (let x = ox; x < ox + 2; x++) p.set(x, y, [24, 24, 32]);
  p.set(4, 5, [255, 255, 255]); p.set(10, 5, [255, 255, 255]);
  for (const [x, y] of [[5, 11], [6, 12], [7, 12], [8, 12], [9, 12], [10, 11]]) p.set(x, y, [60, 30, 30]);
  for (const [x, y] of [[3, 10], [12, 10]]) { p.set(x, y, [255, 150, 160]); p.set(x, y + 1, [255, 150, 160]); }
});
tile('rb_red', p => p.noise(RBR, 0.04));
const RB_RAINBOW = [[255, 61, 61], [255, 150, 40], [255, 222, 50], [70, 200, 90], [60, 140, 240], [150, 80, 220]];
RB_RAINBOW.forEach((c, i) => tile('rb_rain' + i, p => { p.noise(c, 0.04); for (let x = 0; x < 16; x++) p.set(x, 15, scaleC(c, 0.82)); }));

// ---------- 🛠️ Bina Robot: warna, muka & corak dada untuk robot buatan sendiri ----------
const RBC_COLORS = [[255, 210, 31], [255, 61, 61], [255, 140, 30], [70, 200, 90], [47, 125, 225], [60, 200, 230],
  [150, 80, 220], [255, 120, 190], [244, 246, 250], [150, 156, 170], [31, 31, 39], [140, 90, 50]];
RBC_COLORS.forEach((c, i) => tile('rbc' + i, p => {
  p.noise(c, 0.035);
  for (let x = 0; x < 16; x++) { p.set(x, 15, scaleC(c, 0.8)); p.set(x, 0, scaleC(c, 1.08)); }
  for (const [x, y] of [[2, 2], [13, 2], [2, 13], [13, 13]]) p.set(x, y, scaleC(c, 0.62));
}));
const RBF_EDGE = [40, 44, 60];
function rbScreen(p, bg) {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) p.set(x, y, (x === 0 || y === 0 || x === 15 || y === 15) ? RBF_EDGE : p.jit(bg, 0.02));
}
tile('rbf_senyum', p => {
  rbScreen(p, [255, 244, 204]);
  for (const ox of [4, 10]) for (let y = 5; y < 9; y++) for (let x = ox; x < ox + 2; x++) p.set(x, y, [24, 24, 32]);
  p.set(4, 5, [255, 255, 255]); p.set(10, 5, [255, 255, 255]);
  for (const [x, y] of [[4, 11], [5, 12], [6, 12], [7, 12], [8, 12], [9, 12], [10, 12], [11, 11]]) p.set(x, y, [60, 30, 30]);
  for (const [x, y] of [[2, 10], [13, 10]]) { p.set(x, y, [255, 150, 160]); p.set(x, y + 1, [255, 150, 160]); }
});
tile('rbf_gembira', p => {
  rbScreen(p, [255, 244, 204]);
  for (const ox of [3, 9]) for (const [x, y] of [[0, 7], [1, 6], [2, 5], [3, 6], [4, 7]]) p.set(ox + x - 0, y, [24, 24, 32]);
  for (let y = 10; y < 14; y++) for (let x = 5 + (y - 10 > 1 ? 1 : 0); x < 11 - (y - 10 > 1 ? 1 : 0); x++) p.set(x, y, y === 13 ? [255, 110, 120] : [60, 30, 30]);
  for (const [x, y] of [[2, 10], [13, 10]]) { p.set(x, y, [255, 150, 160]); p.set(x, y + 1, [255, 150, 160]); }
});
tile('rbf_garang', p => {
  rbScreen(p, [30, 34, 52]);
  for (const [ox, d] of [[3, 1], [9, -1]]) for (let i = 0; i < 4; i++) { const x = ox + i, y = 6 + (d > 0 ? i >> 1 : (3 - i) >> 1); p.set(x, y, [255, 70, 70]); p.set(x, y + 1, [255, 140, 120]); }
  for (let x = 5; x < 11; x++) p.set(x, 12, [200, 210, 230]);
});
tile('rbf_visor', p => {
  rbScreen(p, [30, 34, 52]);
  for (let y = 5; y < 9; y++) for (let x = 2; x < 14; x++) p.set(x, y, y === 5 ? [190, 250, 255] : [60, 210, 240]);
  for (let x = 5; x < 11; x += 2) { p.set(x, 11, [150, 160, 180]); p.set(x, 12, [150, 160, 180]); }
});
tile('rbf_satumata', p => {
  rbScreen(p, [30, 34, 52]);
  for (let y = 3; y < 11; y++) for (let x = 4; x < 12; x++) {
    const d = Math.hypot(x - 7.5, y - 6.5);
    if (d < 4) p.set(x, y, d < 1.6 ? [20, 40, 20] : d < 2.9 ? [110, 255, 90] : [230, 255, 230]);
  }
  p.set(6, 5, [255, 255, 255]);
  for (let x = 6; x < 10; x++) p.set(x, 13, [150, 160, 180]);
});
function rbPlate(p) { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) p.set(x, y, (x === 0 || y === 0 || x === 15 || y === 15) ? [70, 74, 92] : p.jit([36, 38, 50], 0.04)); }
tile('rbch_teras', p => {
  rbPlate(p);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5); if (d < 4.6) p.set(x, y, d < 2 ? [255, 236, 200] : d < 3.5 ? [255, 61, 61] : [120, 30, 40]); }
});
tile('rbch_bintang', p => {
  rbPlate(p);
  const V = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 2.6 : 6.2; V.push([7.5 + Math.cos(a) * r, 8.3 + Math.sin(a) * r]); }
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    let inside = false;
    for (let i = 0, j = V.length - 1; i < V.length; j = i++) {
      const [xi, yi] = V[i], [xj, yj] = V[j];
      if ((yi > y + 0.5) !== (yj > y + 0.5) && x + 0.5 < (xj - xi) * (y + 0.5 - yi) / (yj - yi) + xi) inside = !inside;
    }
    if (inside) p.set(x, y, Math.hypot(x - 7.5, y - 8.3) < 1.6 ? [255, 250, 200] : [255, 214, 40]);
  }
});
tile('rbch_kilat', p => {
  rbPlate(p);
  for (const [x, y] of [[9, 2], [8, 3], [9, 3], [7, 4], [8, 4], [6, 5], [7, 5], [5, 6], [6, 6], [5, 7], [6, 7], [7, 7], [8, 7], [9, 7], [10, 7], [8, 8], [9, 8], [7, 9], [8, 9], [6, 10], [7, 10], [5, 11], [6, 11], [5, 12]]) p.set(x, y, [255, 220, 40]);
});
tile('rbch_hati', p => {
  rbPlate(p);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const X = (x - 7.5) / 5, Y = (8 - y) / 5 + 0.2, q = X * X + Y * Y - 1;
    if (q * q * q - X * X * Y * Y * Y < 0) p.set(x, y, [255, 100, 160]);
  }
});

// 🧟 kepala Zombie SWAT & 🔄 kenderaan robot (Bina Robot)
const RBZ_NAVY = [43, 58, 85], RBZ_YEL = [255, 210, 63];
tile('rbz_face', p => {
  p.noise([111, 179, 90], 0.05);
  for (let y = 9; y < 13; y++) for (let x = 2; x < 6; x++) p.set(x, y, p.jit([84, 140, 70], 0.05));
  for (let y = 3; y < 8; y++) for (let x = 9; x < 14; x++) { const d = Math.hypot(x - 11, y - 5); if (d < 2.7) p.set(x, y, d < 1.2 ? [255, 255, 220] : [190, 255, 70]); }
  for (let y = 4; y < 7; y++) for (let x = 3; x < 6; x++) p.set(x, y, (x === 4 && y === 5) ? [255, 255, 220] : [190, 255, 70]);
  for (let x = 3; x < 13; x++) p.set(x, 11, [40, 20, 24]);
  for (let x = 3; x < 13; x++) p.set(x, 12, [40, 20, 24]);
  for (let x = 3; x < 13; x += 2) p.set(x, 11, [240, 240, 220]);
  for (let x = 4; x < 13; x += 2) p.set(x, 12, [240, 240, 220]);
  for (const [x, y] of [[1, 2], [2, 3], [3, 2], [2, 1], [2, 2]]) p.set(x, y, [50, 70, 40]);
  for (let y = 8; y < 15; y++) p.set(14, y, [50, 70, 40]);
  for (const y of [9, 11, 13]) { p.set(13, y, [50, 70, 40]); p.set(15, y, [50, 70, 40]); }
});
tile('rbz_helmet', p => {
  p.noise(RBZ_NAVY, 0.05);
  for (let x = 0; x < 16; x++) { p.set(x, 15, scaleC(RBZ_NAVY, 0.7)); p.set(x, 7, RBZ_YEL); p.set(x, 8, scaleC(RBZ_YEL, 0.85)); }
  for (let x = 3; x < 7; x++) p.set(x, 2, scaleC(RBZ_NAVY, 1.5));
});
const RBZ_FONT = {
  S: ['111', '100', '111', '001', '111'], W: ['10001', '10001', '10101', '10101', '01010'],
  A: ['010', '101', '111', '101', '101'], T: ['111', '010', '010', '010', '010'],
};
function rbzLetters(p, txt) {
  p.noise(RBZ_NAVY, 0.04);
  let w = 0; for (const ch of txt) w += RBZ_FONT[ch][0].length + 1; w -= 1;
  let x0 = Math.floor((16 - w) / 2);
  for (const ch of txt) {
    const g = RBZ_FONT[ch];
    for (let y = 0; y < 5; y++) for (let x = 0; x < g[y].length; x++) if (g[y][x] === '1') { p.set(x0 + x, 5 + y, RBZ_YEL); p.set(x0 + x, 6 + y, RBZ_YEL); }
    x0 += g[0].length + 1;
  }
  for (let x = 0; x < 16; x++) p.set(x, 15, scaleC(RBZ_NAVY, 0.7));
}
tile('rbz_sw', p => rbzLetters(p, 'SW'));
tile('rbz_at', p => rbzLetters(p, 'AT'));
tile('rbv_wheel', p => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const d = Math.hypot(x - 7.5, y - 7.5);
    p.set(x, y, d > 7.6 ? [26, 26, 32] : d > 4.6 ? p.jit([34, 34, 42], 0.06) : d > 2 ? [170, 176, 190] : [255, 210, 63]);
  }
  for (let a = 0; a < 8; a++) { const x = Math.round(7.5 + Math.cos(a * Math.PI / 4) * 6.2), y = Math.round(7.5 + Math.sin(a * Math.PI / 4) * 6.2); p.set(x, y, [70, 70, 80]); }
});
tile('rbv_tread', p => { p.noise([30, 30, 38], 0.05); for (let y = 1; y < 16; y += 3) for (let x = 0; x < 16; x++) p.set(x, y, [60, 60, 70]); });
tile('rbv_glass', p => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) p.set(x, y, (x === 0 || y === 0 || x === 15 || y === 15) ? [40, 44, 60] : p.jit([120, 190, 230], 0.03));
  for (let i = 2; i < 8; i++) p.set(i + 2, 12 - i, [230, 250, 255]);
});
tile('rbv_light', p => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) p.set(x, y, Math.hypot(x - 7.5, y - 7.5) < 6 ? [255, 255, 220] : [255, 220, 120]); });
tile('rbv_blue', p => p.noise([60, 150, 255], 0.04));
tile('rbv_grille', p => {
  p.noise([40, 44, 56], 0.04);
  for (let x = 1; x < 15; x += 3) for (let k = 0; k < 4; k++) { p.set(x + (k > 1 ? 1 : 0), 2 + k, [235, 235, 220]); p.set(x + (k > 1 ? 1 : 0), 13 - k, [235, 235, 220]); }
});

let ATLAS_CANVAS = null;
function buildAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_SIZE; canvas.height = ATLAS_SIZE;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(ATLAS_SIZE, ATLAS_SIZE);
  for (let i = 0; i < TILE_PAINTERS.length; i++) {
    TILE_PAINTERS[i](new Pix(img.data, i, 1000 + i * 7919));
  }
  ctx.putImageData(img, 0, 0);
  ATLAS_CANVAS = canvas;
  return canvas;
}

// Lukis ikon kiub isometrik untuk setiap blok (untuk hotbar dan beg)
const BLOCK_ICONS = [];
function buildIcons(atlas) {
  const ids = new Set(INVENTORY_ORDER.concat(ITEM_ORDER, WEAR_ORDER));
  ids.add(B.BEDROCK);
  for (const id of ids) {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    const tileXY = t => [(t % ATLAS_COLS) * TILE_SIZE, Math.floor(t / ATLAS_COLS) * TILE_SIZE];
    if (BK_KIND[id] === KIND_PLANT || BK_KIND[id] === KIND_ITEM) {
      const [sx, sy] = tileXY(BK_TILES[id * 6]);
      g.drawImage(atlas, sx, sy, 16, 16, 8, 8, 48, 48);
    } else {
      const face = (t, a, b, cc, d, e, f, dark) => {
        const [sx, sy] = tileXY(t);
        g.setTransform(a, b, cc, d, e, f);
        g.drawImage(atlas, sx, sy, 16, 16, 0, 0, 16, 16);
        if (dark) {
          g.globalCompositeOperation = 'source-atop';
          g.fillStyle = 'rgba(0,0,0,' + dark + ')';
          g.fillRect(0, 0, 16, 16);
          g.globalCompositeOperation = 'source-over';
        }
      };
      const s = 1 / 16;
      face(BK_TILES[id * 6 + 4], 26 * s, 13 * s, 0, 30 * s, 6, 17, BK_EMIT[id] ? 0.1 : 0.22);
      face(BK_TILES[id * 6 + 0], 26 * s, -13 * s, 0, 30 * s, 32, 30, BK_EMIT[id] ? 0.18 : 0.38);
      face(BK_TILES[id * 6 + 2], 26 * s, -13 * s, 26 * s, 13 * s, 6, 17, 0);
      g.setTransform(1, 0, 0, 1, 0, 0);
    }
    BLOCK_ICONS[id] = c.toDataURL();
  }
}
