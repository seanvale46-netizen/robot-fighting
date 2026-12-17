'use strict';
// Bangunan siap: pilih bangunan, lihat bayangnya, dan ia dibina sendiri blok demi blok.
//
// Koordinat reka bentuk: x = kiri→kanan (dilihat dari depan), y = atas, z = depan(0)→belakang.
// id 0 = ruang kosong yang mesti dikosongkan.

const C = i => COLOR_BASE_ID + i; // 0 Merah 1 Oren 2 Kuning 3 HijauMuda 4 Hijau 5 BiruMuda 6 Biru 7 Ungu 8 MerahJambu 9 Putih 10 Kelabu 11 Hitam

class Blueprint {
  constructor() { this.m = new Map(); }
  static key(x, y, z) { return ((x + 512) * 1024 + (y + 512)) * 1024 + (z + 512); }
  set(x, y, z, id) { this.m.set(Blueprint.key(x, y, z), [x, y, z, id]); }
  get(x, y, z) { const c = this.m.get(Blueprint.key(x, y, z)); return c ? c[3] : -1; }
  fill(x0, y0, z0, x1, y1, z1, id) {
    for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++)
      for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++)
        for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) this.set(x, y, z, id);
  }
  // dinding sahaja (tepi segi empat) untuk setiap lapisan y
  walls(x0, y0, z0, x1, y1, z1, id) {
    for (let y = y0; y <= y1; y++)
      for (let z = z0; z <= z1; z++)
        for (let x = x0; x <= x1; x++)
          if (x === x0 || x === x1 || z === z0 || z === z1) this.set(x, y, z, id);
  }
  // cakera / gelang bulat pada satu lapisan
  disc(cx, y, cz, r, id, inner) {
    const R = Math.ceil(r), lim = inner === undefined ? -1 : inner;
    for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
      const d = Math.hypot(dx, dz);
      if (d <= r && d > lim) this.set(cx + dx, y, cz + dz, id);
    }
  }
}

// Bumbung berbentuk segi tiga (rabung sepanjang paksi x)
function gableRoof(b, xa, xb, za, zb, y0, mat, gableMat, gx0, gx1) {
  for (let i = 0; ; i++) {
    const zf = za + i, zk = zb - i, y = y0 + i;
    if (zf > zk) break;
    b.fill(xa, y, zf, xb, y, zf, mat);
    b.fill(xa, y, zk, xb, y, zk, mat);
    if (i > 0) { b.fill(xa, y - 1, zf, xb, y - 1, zf, mat); b.fill(xa, y - 1, zk, xb, y - 1, zk, mat); }
    if (zf + 1 <= zk - 1) {
      b.fill(gx0, y, zf + 1, gx0, y, zk - 1, gableMat);
      b.fill(gx1, y, zf + 1, gx1, y, zk - 1, gableMat);
    }
  }
}

const BUILDINGS = [];
function defBuilding(key, name, design, foundation) {
  BUILDINGS.push({ key, name, design, foundation: foundation || B.DIRT, bp: null, thumb: null, count: 0 });
}

// ---------- Reka bentuk bangunan ----------
defBuilding('house', 'Rumah Kecil', b => {
  b.fill(0, 0, 0, 6, 0, 6, B.PLANKS);
  b.walls(0, 1, 0, 6, 3, 6, B.PLANKS);
  for (const [x, z] of [[0, 0], [6, 0], [0, 6], [6, 6]]) b.fill(x, 0, z, x, 3, z, B.LOG);
  b.fill(3, 1, 0, 3, 2, 0, 0);
  b.set(3, 0, -1, B.PLANKS);
  for (const [x, y, z] of [[1, 2, 0], [5, 2, 0], [0, 2, 3], [6, 2, 3], [2, 2, 6], [4, 2, 6]]) b.set(x, y, z, B.GLASS);
  gableRoof(b, -1, 7, -1, 7, 4, B.BRICK, B.PLANKS, 0, 6);
  b.set(1, 1, 5, B.LAMP);
  b.set(4, 1, 5, C(0)); b.set(5, 1, 5, C(9));
  b.set(1, 0, -1, B.FLOWER_RED); b.set(5, 0, -1, B.FLOWER_YELLOW);
});

defBuilding('kampung', 'Rumah Kampung', b => {
  for (const x of [0, 4, 8]) for (const z of [0, 3, 7]) b.fill(x, 0, z, x, 2, z, B.LOG);
  b.fill(0, 3, 0, 8, 3, 7, B.PLANKS);
  b.walls(0, 4, 3, 8, 6, 7, B.PLANKS);
  for (const [x, z] of [[0, 3], [8, 3], [0, 7], [8, 7], [0, 0], [8, 0]]) b.fill(x, 4, z, x, 6, z, B.LOG);
  b.fill(4, 4, 3, 4, 5, 3, 0);
  for (const [x, y, z] of [[2, 5, 3], [6, 5, 3], [0, 5, 5], [8, 5, 5], [2, 5, 7], [6, 5, 7]]) b.set(x, y, z, B.GLASS);
  for (let x = 1; x <= 7; x++) if (x !== 4) b.set(x, 4, 0, B.PLANKS);
  for (const z of [1, 2]) { b.set(0, 4, z, B.PLANKS); b.set(8, 4, z, B.PLANKS); }
  b.set(4, 2, -1, B.PLANKS); b.set(4, 1, -2, B.PLANKS); b.set(4, 0, -3, B.PLANKS);
  gableRoof(b, -1, 9, -1, 8, 7, B.BRICK, B.PLANKS, 0, 8);
  b.set(1, 4, 1, B.LAMP); b.set(7, 4, 1, B.FLOWER_RED);
});

defBuilding('castle', 'Istana', b => {
  const S = B.STONEBRICK;
  b.walls(0, 0, 0, 16, 5, 16, S);
  for (let x = 0; x <= 16; x++) for (let z = 0; z <= 16; z++) {
    const edge = x === 0 || z === 0 || x === 16 || z === 16;
    if (edge && (x + z) % 2 === 0) b.set(x, 6, z, S);
  }
  for (const [tx, tz] of [[0, 0], [13, 0], [0, 13], [13, 13]]) {
    b.walls(tx, 0, tz, tx + 3, 8, tz + 3, B.COBBLE);
    b.fill(tx, 9, tz, tx + 3, 9, tz + 3, B.COBBLE);
    for (let x = tx; x <= tx + 3; x++) for (let z = tz; z <= tz + 3; z++) {
      const edge = x === tx || z === tz || x === tx + 3 || z === tz + 3;
      if (edge && (x + z) % 2 === 0) b.set(x, 10, z, B.COBBLE);
    }
    b.set(tx + 1, 6, tz, B.GLASS); b.set(tx + 2, 6, tz, B.GLASS);
    b.fill(tx + 1, 10, tz + 1, tx + 1, 13, tz + 1, B.LOG);
    b.fill(tx + 2, 12, tz + 1, tx + 2, 13, tz + 1, C(0));
  }
  b.fill(7, 0, 0, 9, 3, 0, 0);
  b.set(6, 2, 0, B.LAMP); b.set(10, 2, 0, B.LAMP);
}, B.STONE);

defBuilding('lighthouse', 'Rumah Api', b => {
  for (let y = 0; y <= 15; y++) {
    const r = y < 2 ? 3.4 : 2.6;
    b.disc(0, y, 0, r, Math.floor(y / 3) % 2 === 0 ? C(0) : C(9), r - 1.3);
  }
  b.disc(0, 16, 0, 3.6, C(10));
  b.disc(0, 17, 0, 3.6, C(10), 3.0);
  for (let y = 17; y <= 18; y++) b.disc(0, y, 0, 2.2, B.GLASS, 1.0);
  b.set(0, 17, 0, B.LAMP); b.set(0, 18, 0, B.LAMP);
  b.disc(0, 19, 0, 2.6, C(0));
  b.disc(0, 20, 0, 1.5, C(0));
  b.set(0, 21, 0, B.GOLD);
  b.fill(0, 0, -3, 0, 1, -3, 0);
  b.set(0, 7, -2, B.GLASS); b.set(0, 11, -2, B.GLASS);
}, B.STONE);

defBuilding('pyramid', 'Piramid', b => {
  for (let i = 0; i <= 6; i++) b.fill(i, i, i, 14 - i, i, 14 - i, B.SAND);
  b.set(7, 7, 7, B.GOLD);
  b.fill(7, 0, 0, 7, 1, 6, 0);
  b.fill(5, 0, 5, 9, 2, 9, 0);
  b.set(6, 0, 9, B.GOLD); b.set(7, 0, 9, B.GEM); b.set(8, 0, 9, B.GOLD);
  b.set(5, 0, 5, B.LAMP); b.set(9, 0, 5, B.LAMP);
}, B.SAND);

defBuilding('pool', 'Kolam Renang', b => {
  b.fill(0, -1, 0, 10, -1, 8, C(9));
  b.fill(1, -4, 1, 9, -4, 7, C(5));
  b.walls(1, -3, 1, 9, -2, 7, C(5));
  b.fill(2, -3, 2, 8, -1, 6, B.WATER);
  b.fill(5, 0, 6, 5, 0, 8, B.PLANKS);
  b.fill(9, 0, 0, 9, 2, 0, B.LOG);
  for (let x = 8; x <= 10; x++) for (let z = -1; z <= 1; z++) b.set(x, 3, z, (x + z) % 2 ? C(0) : C(9));
  b.fill(1, 0, 0, 2, 0, 0, C(1));
  b.set(0, 0, 8, B.LAMP); b.set(10, 0, 8, B.LAMP);
});

defBuilding('rocket', 'Roket', b => {
  b.fill(0, 0, 0, 6, 0, 6, C(10));
  b.set(3, 0, 3, B.LAMP);
  b.fill(2, 1, 2, 4, 12, 4, C(9));
  b.fill(2, 5, 2, 4, 5, 4, C(0));
  b.fill(2, 9, 2, 4, 9, 4, C(0));
  b.set(3, 7, 2, B.GLASS); b.set(3, 10, 2, B.GLASS);
  b.fill(2, 13, 2, 4, 13, 4, C(0));
  for (const [x, z] of [[3, 3], [2, 3], [4, 3], [3, 2], [3, 4]]) b.set(x, 14, z, C(0));
  b.set(3, 15, 3, C(0));
  for (const [x, z] of [[1, 3], [5, 3], [3, 1], [3, 5]]) b.fill(x, 1, z, x, 3, z, C(0));
  for (const [x, z] of [[0, 3], [6, 3], [3, 0], [3, 6]]) b.set(x, 1, z, C(0));
}, B.STONE);

defBuilding('rainbow', 'Pelangi', b => {
  const cols = [0, 1, 2, 4, 5, 6, 7].map(C);
  for (let x = -12; x <= 12; x++) for (let y = 0; y <= 12; y++) {
    const band = Math.floor(12.5 - Math.hypot(x, y));
    if (band >= 0 && band < 7) { b.set(x, y, 0, cols[band]); b.set(x, y, 1, cols[band]); }
  }
  for (const s of [-1, 1]) for (let x = 4; x <= 13; x++) for (let y = 0; y <= 2; y++) for (let z = -1; z <= 2; z++) {
    if (Math.hypot((x - 8.5) / 4.6, y / 2.5, (z - 0.5) / 2) <= 1) b.set(s * x, y, z, C(9));
  }
});

defBuilding('igloo', 'Rumah Salji', b => {
  for (let x = -5; x <= 5; x++) for (let y = 0; y <= 5; y++) for (let z = -5; z <= 5; z++) {
    const d = Math.hypot(x, y * 1.15, z);
    if (d <= 4.6 && d > 3.5) b.set(x, y, z + 7, B.SNOW);
    else if (d <= 3.5) b.set(x, y, z + 7, 0);
  }
  for (let z = 1; z <= 4; z++) {
    b.fill(-2, 0, z, -2, 1, z, B.SNOW);
    b.fill(2, 0, z, 2, 1, z, B.SNOW);
    b.fill(-2, 2, z, 2, 2, z, B.SNOW);
    b.fill(-1, 0, z, 1, 1, z, 0);
  }
  b.set(4, 2, 7, B.GLASS); b.set(-4, 2, 7, B.GLASS);
  b.set(0, 0, 9, B.LAMP);
}, B.SNOW);

defBuilding('treehouse', 'Rumah Pokok', b => {
  for (const [x, z] of [[0, 0], [6, 0], [0, 6], [6, 6]]) b.fill(x, 0, z, x, 4, z, B.LOG);
  b.fill(3, 0, 3, 3, 12, 3, B.LOG);
  b.fill(0, 5, 0, 6, 5, 6, B.PLANKS);
  for (let x = 0; x <= 6; x++) for (let z = 0; z <= 6; z++) {
    const edge = x === 0 || z === 0 || x === 6 || z === 6;
    if (edge && (x + z) % 2 === 0) b.set(x, 6, z, B.PLANKS);
  }
  b.walls(1, 6, 1, 5, 8, 5, B.PLANKS);
  b.fill(3, 6, 1, 3, 7, 1, 0);
  for (const [x, y, z] of [[1, 7, 3], [5, 7, 3], [3, 7, 5]]) b.set(x, y, z, B.GLASS);
  b.fill(1, 9, 1, 5, 9, 5, B.PLANKS);
  b.set(4, 6, 4, B.LAMP);
  for (let x = -2; x <= 8; x++) for (let y = 10; y <= 15; y++) for (let z = -2; z <= 8; z++) {
    if (Math.hypot(x - 3, (y - 11.5) * 1.3, z - 3) <= 4.2 && b.get(x, y, z) === -1) {
      b.set(x, y, z, (x * 7 + y * 3 + z * 5) % 5 === 0 ? B.PINKLEAVES : B.LEAVES);
    }
  }
  for (let k = 0; k <= 4; k++) b.set(3, k, -5 + k, B.PLANKS);
});

defBuilding('car', 'Kereta', b => {
  for (const [x, z] of [[0, 1], [3, 1], [0, 5], [3, 5]]) b.set(x, 0, z, C(11));
  b.fill(0, 1, 0, 3, 1, 6, C(0));
  b.fill(0, 2, 5, 3, 2, 6, C(0));
  b.walls(0, 2, 2, 3, 3, 4, B.GLASS);
  b.fill(1, 2, 3, 2, 3, 3, 0);
  b.fill(1, 2, 3, 2, 2, 3, C(11));
  b.fill(0, 4, 2, 3, 4, 4, C(0));
  b.set(0, 1, 0, B.LAMP); b.set(3, 1, 0, B.LAMP);
  b.set(0, 2, 6, C(1)); b.set(3, 2, 6, C(1));
});

defBuilding('garden', 'Taman Bunga', b => {
  b.fill(0, -1, 0, 8, -1, 8, B.GRASS);
  b.walls(0, 0, 0, 8, 0, 8, B.PLANKS);
  b.set(4, 0, 0, 0);
  b.set(3, 1, 0, B.LAMP); b.set(5, 1, 0, B.LAMP);
  b.fill(3, -1, 3, 5, -1, 5, B.WATER);
  b.fill(4, -1, 1, 4, -1, 2, B.SAND);
  for (let x = 1; x <= 7; x++) for (let z = 1; z <= 7; z++) {
    if ((x >= 3 && x <= 5 && z >= 3 && z <= 5) || (x === 4 && z <= 2)) continue;
    const corner = (x === 1 || x === 7) && (z === 1 || z === 7);
    b.set(x, 0, z, corner ? (z === 7 ? B.PINKLEAVES : B.LEAVES) : ((x + z) % 2 ? B.FLOWER_RED : B.FLOWER_YELLOW));
  }
});

defBuilding('towers', 'Menara Berkembar', b => {
  for (const cx of [0, 12]) {
    for (let y = 0; y <= 32; y++) {
      const r = y < 22 ? 3.6 : y < 27 ? 2.9 : y < 30 ? 2.2 : 1.5;
      b.disc(cx, y, 0, r, y % 3 === 0 ? C(10) : B.GLASS, r - 1.1);
    }
    for (let y = 33; y <= 38; y++) b.set(cx, y, 0, y === 38 ? B.LAMP : C(10));
    b.fill(cx, 0, -3, cx, 1, -3, 0);
  }
  b.fill(3, 14, -1, 9, 14, 1, C(10));
  b.fill(3, 15, -1, 9, 16, -1, B.GLASS);
  b.fill(3, 15, 1, 9, 16, 1, B.GLASS);
  b.fill(3, 17, -1, 9, 17, 1, C(10));
  b.fill(3, 15, 0, 9, 16, 0, 0);
}, B.STONE);

// ---------- Bangunan tambahan ----------
defBuilding('masjid', 'Masjid', b => {
  const W = C(9), G = C(4);
  b.walls(0, 0, 0, 10, 5, 10, W);
  b.fill(1, 0, 1, 9, 0, 9, C(0));                         // permaidani
  b.fill(4, 1, 0, 6, 3, 0, 0);                            // pintu
  b.fill(4, 0, 0, 6, 0, 0, W);
  b.set(5, 4, 0, B.GOLD);
  for (const z of [3, 7]) { b.fill(0, 2, z, 0, 3, z, B.GLASS); b.fill(10, 2, z, 10, 3, z, B.GLASS); }
  for (const x of [2, 8]) b.fill(x, 2, 10, x, 3, 10, B.GLASS);
  b.set(5, 2, 10, B.GOLD);                                // mihrab
  for (const [x, z] of [[1, 1], [9, 1], [1, 9], [9, 9]]) b.set(x, 1, z, B.LAMP);
  b.fill(0, 6, 0, 10, 6, 10, W);
  for (let y = 7; y <= 11; y++) b.disc(5, y, 5, Math.sqrt(Math.max(0, 4.6 * 4.6 - (y - 6.6) * (y - 6.6) * 1.3)), G);
  b.set(5, 12, 5, B.GOLD); b.set(5, 13, 5, B.GOLD);
  b.walls(12, 0, 0, 14, 13, 2, W);                        // menara
  for (let y = 3; y <= 11; y += 4) b.set(13, y, 0, B.GLASS);
  b.fill(12, 14, 0, 14, 14, 2, G); b.set(13, 15, 1, G); b.set(13, 16, 1, B.GOLD);
  b.set(2, 0, -1, B.FLOWER_YELLOW); b.set(8, 0, -1, B.FLOWER_RED);
}, B.STONE);

defBuilding('banglo', 'Rumah Banglo', b => {
  const W = C(9);
  b.fill(0, 0, 0, 8, 0, 8, B.PLANKS);
  b.walls(0, 1, 0, 8, 3, 8, W);
  b.fill(0, 4, 0, 8, 4, 8, B.PLANKS);
  b.walls(0, 5, 0, 8, 7, 8, W);
  for (const [x, z] of [[0, 0], [8, 0], [0, 8], [8, 8]]) b.fill(x, 0, z, x, 7, z, B.LOG);
  b.fill(4, 1, 0, 4, 2, 0, 0);
  for (const x of [2, 6]) { b.fill(x, 2, 0, x, 2, 0, B.GLASS); b.fill(x, 6, 0, x, 6, 0, B.GLASS); }
  for (const z of [3, 5]) for (const y of [2, 6]) { b.set(0, y, z, B.GLASS); b.set(8, y, z, B.GLASS); }
  for (let k = 0; k < 3; k++) b.set(1 + k, 1 + k, 7, B.PLANKS);   // tangga ke tingkat atas
  b.fill(1, 4, 7, 3, 4, 7, 0); b.fill(1, 4, 6, 3, 4, 6, 0);
  b.fill(3, 4, -2, 5, 4, -1, B.PLANKS);                           // balkoni
  b.set(3, 5, -2, B.PLANKS); b.set(5, 5, -2, B.PLANKS);
  b.fill(4, 5, 0, 4, 6, 0, 0);
  gableRoof(b, -1, 9, -1, 9, 8, C(1), W, 0, 8);
  b.set(1, 1, 1, B.LAMP); b.set(7, 5, 7, B.LAMP);
  b.set(1, 0, -1, B.FLOWER_RED); b.set(7, 0, -1, B.FLOWER_YELLOW);
});

defBuilding('school', 'Sekolah', b => {
  const Y = C(2), R = C(0);
  b.fill(0, 0, 0, 16, 0, 6, B.PLANKS);
  b.walls(0, 1, 0, 16, 7, 6, Y);
  b.fill(0, 4, 0, 16, 4, 6, B.PLANKS);
  b.walls(0, 4, 0, 16, 4, 6, R);
  for (let x = 2; x <= 14; x += 3) for (const y of [2, 3, 6]) { b.set(x, y, 0, B.GLASS); b.set(x, y, 6, B.GLASS); }
  b.fill(7, 1, 0, 9, 3, 0, 0);
  b.fill(0, 8, 0, 16, 8, 6, R);
  b.fill(-2, 0, -2, -2, 10, -2, C(9));
  b.fill(-1, 8, -2, 1, 10, -2, C(6)); b.fill(-1, 9, -2, 1, 9, -2, C(0));
  for (const x of [2, 14]) b.set(x, 1, 3, B.LAMP);
}, B.STONE);

defBuilding('firestation', 'Balai Bomba', b => {
  const R = C(0), W = C(9);
  b.fill(0, 0, 0, 10, 0, 7, C(10));
  b.walls(0, 1, 0, 10, 5, 7, R);
  b.fill(0, 6, 0, 10, 6, 7, W);
  for (const x0 of [1, 6]) { b.fill(x0, 1, 0, x0 + 2, 3, 0, 0); b.fill(x0, 4, 0, x0 + 2, 4, 0, W); }
  b.fill(1, 1, 2, 3, 2, 6, R); b.fill(1, 3, 3, 3, 3, 6, B.GLASS); b.set(2, 3, 2, B.LAMP);   // kereta bomba
  b.fill(1, 3, 5, 3, 3, 6, B.STONEBRICK);
  b.walls(11, 0, 4, 13, 11, 6, R);
  for (let y = 2; y <= 10; y += 3) b.fill(11, y, 4, 13, y, 6, W);
  b.fill(11, 12, 4, 13, 12, 6, W); b.set(12, 13, 5, B.LAMP);
  b.set(5, 4, 0, B.LAMP);
}, B.STONE);

defBuilding('windmill', 'Kincir Angin', b => {
  for (let y = 0; y <= 9; y++) b.disc(0, y, 0, 2.8 - y * 0.08, y % 4 === 0 ? B.PLANKS : C(9), 1.6 - y * 0.08);
  for (let y = 10; y <= 13; y++) b.disc(0, y, 0, 2.9 - (y - 10) * 0.9, C(0));
  b.fill(0, 0, -3, 0, 1, -3, 0); b.fill(0, 0, -2, 0, 1, -2, 0);
  b.set(0, 9, -3, B.LOG);
  for (let k = 1; k <= 6; k++) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = dx * k, y = 9 + dy * k;
      b.set(x, y, -4, B.PLANKS);
      if (k > 1) b.set(x + (dy ? 1 : 0), y + (dx ? 1 : 0), -4, C(9));
    }
  }
  b.set(0, 9, -4, B.LOG);
  b.set(1, 3, -3, B.GLASS); b.set(-1, 6, -3, B.GLASS); b.set(0, 1, -1, B.LAMP);
});

defBuilding('ship', 'Kapal Layar', b => {
  const HW = [0, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2];
  for (let z = 0; z <= 14; z++) {
    const hw = HW[z];
    b.fill(-hw, 0, z, hw, 0, z, B.PLANKS);
    for (let y = 1; y <= 2; y++) { b.set(-hw - 1, y, z, B.LOG); b.set(hw + 1, y, z, B.LOG); }
    b.fill(-hw, -1, z, hw, -1, z, B.LOG);
  }
  b.fill(-2, 1, 15, 2, 2, 15, B.LOG);
  b.set(0, 1, -1, B.LOG); b.set(0, 2, -1, B.LOG); b.set(0, 3, -2, B.LOG);
  b.fill(0, 1, 7, 0, 12, 7, B.LOG);
  b.fill(-3, 4, 6, 3, 10, 6, C(9));
  b.fill(-2, 5, 3, 2, 8, 3, C(9));
  b.fill(0, 1, 3, 0, 9, 3, B.LOG);
  b.fill(1, 11, 7, 2, 12, 7, C(0));
  b.walls(-2, 1, 11, 2, 3, 14, B.PLANKS);
  b.fill(-2, 4, 11, 2, 4, 14, B.PLANKS);
  b.fill(0, 1, 11, 0, 2, 11, 0);
  b.set(-2, 2, 13, B.GLASS); b.set(2, 2, 13, B.GLASS);
  b.set(0, 1, 13, B.LAMP);
  b.set(0, 1, 1, B.GOLD);
}, B.PLANKS);

defBuilding('farm', 'Ladang', b => {
  b.fill(0, -1, 0, 12, -1, 10, B.DIRT);
  b.walls(0, 0, 0, 12, 0, 10, B.PLANKS);
  b.set(6, 0, 0, 0);
  b.fill(6, -1, 1, 6, -1, 9, B.WATER);
  for (let x = 1; x <= 11; x++) {
    if (x === 6) continue;
    for (let z = 2; z <= 9; z += 1) {
      const crop = x < 3 ? B.MELON : x < 5 ? B.TALLGRASS : x === 5 ? B.FLOWER_YELLOW : x < 9 ? B.TALLGRASS : x < 11 ? B.PUMPKIN : B.FLOWER_RED;
      if (z % 2 === 0) b.set(x, 0, z, crop);
    }
  }
  b.fill(9, 0, 1, 9, 2, 1, B.LOG); b.set(9, 3, 1, B.PUMPKIN); b.fill(8, 2, 1, 10, 2, 1, C(1)); b.set(9, 2, 1, C(1));
  b.set(1, 1, 0, B.LAMP); b.set(11, 1, 0, B.LAMP);
});

defBuilding('playground', 'Taman Permainan', b => {
  b.fill(0, -1, 0, 14, -1, 9, B.SAND);
  for (let k = 0; k < 4; k++) b.set(1, k, 3 + k, C(2));                   // tangga gelongsor
  b.fill(0, 4, 6, 2, 4, 8, B.PLANKS);
  for (const [x, z] of [[0, 6], [2, 6], [0, 8], [2, 8]]) b.fill(x, 0, z, x, 3, z, B.LOG);
  b.fill(0, 5, 6, 0, 5, 8, C(5)); b.fill(2, 5, 6, 2, 5, 8, C(5));
  for (let k = 0; k < 4; k++) b.set(1, 3 - k, 9 + k, C(0));                // gelongsor
  b.fill(1, -1, 9, 1, -1, 13, B.SAND);
  for (const x of [6, 12]) b.fill(x, 0, 2, x, 4, 2, B.LOG);                 // buaian
  b.fill(6, 5, 2, 12, 5, 2, B.LOG);
  for (const x of [8, 10]) { b.fill(x, 2, 2, x, 4, 2, C(10)); b.set(x, 1, 2, C(x === 8 ? 1 : 8)); }
  b.fill(6, 0, 6, 12, 0, 6, B.PLANKS); b.set(9, 0, 6, B.LOG); b.set(6, 1, 6, C(6)); b.set(12, 1, 6, C(3));  // jongkang-jongket
  b.set(14, 0, 0, B.LAMP); b.set(0, 0, 0, B.LAMP);
});

defBuilding('watchtower', 'Menara Pengawal', b => {
  for (const [x, z] of [[0, 0], [4, 0], [0, 4], [4, 4]]) b.fill(x, 0, z, x, 8, z, B.LOG);
  b.fill(0, 8, 0, 4, 8, 4, B.PLANKS);
  for (let x = 0; x <= 4; x++) for (let z = 0; z <= 4; z++) {
    if ((x === 0 || x === 4 || z === 0 || z === 4) && !(x === 2 && z === 0)) b.set(x, 9, z, B.PLANKS);
  }
  for (const [x, z] of [[0, 0], [4, 0], [0, 4], [4, 4]]) b.fill(x, 10, z, x, 11, z, B.LOG);
  b.fill(-1, 12, -1, 5, 12, 5, B.PLANKS); b.fill(0, 13, 0, 4, 13, 4, B.PLANKS); b.fill(1, 14, 1, 3, 14, 3, B.PLANKS);
  b.set(2, 9, 2, B.LAMP); b.set(2, 15, 2, B.LAMP);
  for (let k = 0; k <= 7; k++) b.set(2, k, -8 + k, B.PLANKS);               // tangga
  b.fill(2, 8, -1, 2, 8, -1, B.PLANKS);
}, B.STONE);

defBuilding('wall', 'Tembok Kampung', b => {
  const S = B.STONEBRICK;
  b.fill(0, 0, 0, 20, 4, 1, S);
  for (let x = 0; x <= 20; x += 2) b.fill(x, 5, 0, x, 5, 1, S);
  b.fill(9, 0, 0, 11, 3, 1, 0);                                             // pintu gerbang
  b.fill(9, 4, 0, 11, 4, 1, B.PLANKS);
  for (const x0 of [-2, 20]) {
    b.walls(x0, 0, -1, x0 + 2, 6, 2, B.COBBLE);
    b.fill(x0, 7, -1, x0 + 2, 7, 2, B.COBBLE);
    b.set(x0 + 1, 8, 0, B.LAMP);
  }
  b.set(8, 3, -1, B.LAMP); b.set(12, 3, -1, B.LAMP);
}, B.STONE);

defBuilding('train', 'Kereta Api', b => {
  for (let z = -2; z <= 24; z++) { b.set(-1, -1, z, C(10)); b.set(1, -1, z, C(10)); if (z % 2 === 0) b.set(0, -1, z, B.PLANKS); }
  const R = C(0), K = C(11);
  for (const z of [1, 4, 9, 12, 17, 20]) { b.set(-1, 0, z, K); b.set(1, 0, z, K); }
  b.fill(-1, 1, 0, 1, 2, 5, R); b.fill(-1, 3, 3, 1, 4, 5, R); b.fill(-1, 3, 3, 1, 3, 3, B.GLASS);
  b.fill(0, 3, 1, 0, 4, 1, K); b.set(0, 1, -1, B.LAMP); b.fill(-1, 5, 3, 1, 5, 5, K);
  for (const z0 of [8, 16]) {
    b.fill(-1, 1, z0, 1, 4, z0 + 5, C(z0 === 8 ? 6 : 4));
    for (let z = z0 + 1; z <= z0 + 4; z++) { b.set(-1, 3, z, B.GLASS); b.set(1, 3, z, B.GLASS); }
    b.fill(-1, 5, z0, 1, 5, z0 + 5, C(9));
  }
});

// ---------- Bangunan pusingan 5 ----------
defBuilding('hospital', 'Hospital', b => {
  const W = C(9), R = C(0);
  b.fill(0, 0, 0, 12, 0, 8, C(10));
  b.walls(0, 1, 0, 12, 9, 8, W);
  for (const y of [4, 7]) b.fill(1, y, 1, 11, y, 7, W);
  for (let x = 1; x <= 11; x += 2) for (const y of [2, 5, 8]) { b.set(x, y, 0, B.GLASS); b.set(x, y, 8, B.GLASS); }
  b.fill(5, 1, 0, 7, 3, 0, 0);
  b.fill(0, 10, 0, 12, 10, 8, C(10));
  for (const z of [2, 3, 4, 5, 6]) { b.set(4, 10, z, C(2)); b.set(8, 10, z, C(2)); }   // huruf H di bumbung
  for (let x = 5; x <= 7; x++) b.set(x, 10, 4, C(2));
  b.fill(4, 11, 0, 8, 15, 0, W);                                                      // papan tanda palang merah
  b.fill(6, 12, 0, 6, 14, 0, R); b.fill(5, 13, 0, 7, 13, 0, R);
  b.set(4, 3, 0, B.LAMP); b.set(8, 3, 0, B.LAMP); b.set(6, 3, 6, B.LAMP);
  b.fill(9, 0, -6, 11, 1, -2, W); b.fill(9, 1, -6, 11, 1, -6, B.GLASS);             // ambulans
  b.fill(9, 1, -4, 11, 1, -4, R); b.set(10, 2, -3, R);
  for (const [x, z] of [[9, -5], [11, -5], [9, -3], [11, -3]]) b.set(x, 0, z, C(11));
  b.fill(9, 0, -4, 11, 0, -4, W);
}, B.STONE);

defBuilding('icecream', 'Kedai Aiskrim', b => {
  const P = C(8), W = C(9);
  b.fill(0, 0, 0, 6, 0, 5, B.PLANKS);
  b.walls(0, 1, 0, 6, 3, 5, P);
  b.fill(1, 1, 0, 5, 1, 0, W);                                                        // kaunter
  b.fill(1, 2, 0, 5, 2, 0, 0);
  b.fill(0, 1, 3, 0, 2, 3, 0);                                                        // pintu tepi
  for (let x = -1; x <= 7; x++) { b.set(x, 4, -1, x % 2 ? C(0) : W); b.set(x, 4, 0, x % 2 ? C(0) : W); }
  b.fill(0, 4, 1, 6, 4, 5, W);
  b.set(3, 5, 3, C(1)); b.disc(3, 6, 3, 1.0, C(1)); b.disc(3, 7, 3, 1.5, C(1));         // kon aiskrim gergasi
  b.disc(3, 8, 3, 1.9, P); b.disc(3, 9, 3, 1.9, P);
  b.disc(3, 10, 3, 1.5, C(3)); b.disc(3, 11, 3, 1.0, C(3));
  b.set(3, 12, 3, C(0));
  b.set(5, 1, 4, B.LAMP); b.set(1, 1, 4, C(5)); b.set(2, 1, 4, C(2));
  for (const x of [-2, 8]) { b.set(x, 0, -3, B.LOG); b.fill(x - 1, 1, -4, x + 1, 1, -2, x < 0 ? C(5) : C(2)); }  // meja payung
}, B.STONE);

defBuilding('aquarium', 'Akuarium', b => {
  b.fill(0, 0, 0, 12, 0, 7, C(6));
  b.walls(0, 1, 0, 12, 6, 7, B.GLASS);
  b.fill(1, 1, 1, 11, 1, 6, B.SAND);
  b.fill(1, 2, 1, 11, 6, 6, B.WATER);
  for (const [x, z, c] of [[2, 5, C(8)], [3, 6, C(1)], [9, 5, C(8)], [10, 2, C(0)]]) { b.set(x, 2, z, c); b.set(x, 3, z, c); }
  for (const [x, z, h] of [[5, 6, 4], [7, 5, 3], [11, 6, 4], [1, 2, 3]]) b.fill(x, 2, z, x, 1 + h, z, B.LEAVES);   // rumpai laut
  for (const [x, y, z, a, c] of [[3, 4, 3, C(1), C(2)], [7, 3, 2, C(5), C(6)], [8, 5, 4, C(2), C(1)], [4, 6, 5, C(8), C(9)]]) { b.set(x, y, z, a); b.set(x + 1, y, z, c); }  // ikan
  b.set(6, 2, 3, B.GOLD); b.set(6, 2, 4, B.GEM);                                     // harta karun
  b.fill(0, 7, 0, 12, 7, 7, C(6));
  b.walls(0, 8, 0, 12, 8, 7, C(5));
  b.fill(3, 8, 0, 9, 10, 0, C(9));                                                    // papan tanda ikan
  b.fill(5, 9, 0, 7, 9, 0, C(1)); b.set(4, 9, 0, C(1)); b.set(8, 10, 0, C(1)); b.set(8, 8, 0, C(1)); b.set(6, 9, 0, C(11));
  b.set(2, 7, 3, B.LAMP); b.set(10, 7, 3, B.LAMP);
  b.set(6, 0, -1, B.LAMP);
}, B.STONE);

defBuilding('plane', 'Kapal Terbang', b => {
  const W = C(9), Bl = C(6), K = C(11);
  b.fill(-2, 1, 0, 2, 4, 16, W);                                                      // badan
  b.fill(-1, 2, 2, 1, 3, 14, 0);
  for (let z = 0; z <= 16; z++) { b.set(-2, 2, z, Bl); b.set(2, 2, z, Bl); }
  for (let z = 4; z <= 13; z += 2) { b.set(-2, 3, z, B.GLASS); b.set(2, 3, z, B.GLASS); }
  b.fill(-1, 3, 0, 1, 3, 0, B.GLASS);
  b.fill(-1, 1, -1, 1, 3, -1, W); b.fill(-1, 3, -1, 1, 3, -1, B.GLASS); b.set(0, 2, -2, W);   // muncung
  b.fill(-2, 2, 3, -2, 3, 3, 0); b.set(-3, 1, 3, B.PLANKS); b.set(-4, 0, 3, B.PLANKS);       // pintu & tangga
  for (let x = 3; x <= 10; x++) {                                                     // sayap
    const z0 = 6 + Math.floor((x - 3) / 3);
    b.fill(x, 2, z0, x, 2, 9, W); b.fill(-x, 2, z0, -x, 2, 9, W);
  }
  b.set(-10, 2, 9, C(0)); b.set(10, 2, 9, C(4));
  for (const x of [-5, 5]) { b.fill(x, 1, 6, x, 1, 8, C(10)); b.set(x, 1, 6, K); }       // enjin
  b.fill(-5, 4, 14, 5, 4, 16, W);                                                     // ekor
  for (let k = 0; k <= 3; k++) b.fill(0, 5 + k, 13 + k, 0, 5 + k, 16, Bl);
  b.set(0, 8, 16, C(0));
  b.set(0, 4, 8, B.LAMP);
  b.set(0, 0, 1, K); b.set(-2, 0, 8, K); b.set(2, 0, 8, K);
}, B.STONE);

defBuilding('heli', 'Helikopter', b => {
  const R = C(0), G = C(10), K = C(11);
  b.fill(-2, 1, 0, 2, 4, 6, R);
  b.fill(-1, 2, 1, 1, 3, 5, 0);
  b.fill(-1, 2, 0, 1, 4, 0, B.GLASS);
  b.fill(-1, 1, -1, 1, 3, -1, R); b.fill(-1, 3, -1, 1, 3, -1, B.GLASS);
  for (const z of [2, 4]) { b.set(-2, 3, z, B.GLASS); b.set(2, 3, z, B.GLASS); }
  b.fill(2, 2, 3, 2, 3, 3, 0);                                                        // pintu
  b.fill(-1, 4, 2, 1, 4, 4, C(9));
  b.fill(0, 3, 7, 0, 3, 14, R); b.fill(0, 4, 7, 0, 4, 9, R);                         // ekor
  b.fill(0, 4, 13, 0, 6, 14, R);
  b.fill(1, 4, 14, 1, 6, 14, G); b.fill(1, 5, 13, 1, 5, 15, G);                      // kipas ekor
  b.set(0, 5, 3, G);
  b.fill(-6, 6, 3, 6, 6, 3, K); b.fill(0, 6, -3, 0, 6, 9, K); b.set(0, 6, 3, G);     // kipas utama
  for (const x of [-2, 2]) b.fill(x, 0, -1, x, 0, 7, G);                              // kaki
  b.set(0, 1, -2, B.LAMP); b.set(0, 2, 5, K);
}, B.STONE);

defBuilding('bus', 'Bas Sekolah', b => {
  const Y = C(2), K = C(11);
  b.fill(-2, 1, 0, 2, 4, 12, Y);
  b.fill(-1, 2, 1, 1, 3, 11, 0);
  b.fill(-1, 3, 0, 1, 3, 0, B.GLASS);
  b.fill(-2, 1, -2, 2, 2, -1, Y); b.fill(-2, 1, -3, 2, 1, -3, K);                   // hidung & bampar
  b.set(-2, 2, -2, B.LAMP); b.set(2, 2, -2, B.LAMP);
  for (let z = 0; z <= 12; z++) { b.set(-2, 2, z, K); b.set(2, 2, z, K); }
  for (let z = 2; z <= 11; z++) if (z % 3 !== 1) { b.set(-2, 3, z, B.GLASS); b.set(2, 3, z, B.GLASS); }
  b.fill(-2, 2, 1, -2, 3, 1, 0);                                                      // pintu
  for (const z of [1, 2, 9, 10]) { b.set(-2, 0, z, K); b.set(2, 0, z, K); }
  b.fill(-1, 4, 5, 1, 4, 7, C(9)); b.set(0, 4, 6, B.LAMP);
  b.set(1, 2, 1, K);
  for (const [x, z] of [[-6, 2], [-6, 8]]) b.fill(x, 0, z, x, 3, z, C(10));          // perhentian bas
  b.fill(-7, 4, 1, -5, 4, 9, C(6)); b.set(-6, 4, 5, B.LAMP);
  b.fill(-7, 0, 2, -7, 3, 8, B.GLASS);
  b.fill(-6, 0, 3, -6, 0, 7, B.PLANKS);
}, B.STONE);

defBuilding('volcano', 'Gunung Berapi', b => {
  for (let y = 0; y <= 11; y++) {
    const r = 9.5 - y * 0.72, inner = y >= 9 ? 1.6 : r - 1.7;
    const R = Math.ceil(r);
    for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
      const d = Math.hypot(dx, dz);
      if (d > r || d <= inner) continue;
      const h = (dx * 7 + dz * 13 + y * 5) & 7;
      b.set(dx, y, dz, h === 0 ? B.COBBLE : h === 1 && y > 2 ? C(11) : B.STONE);
    }
  }
  b.disc(0, 8, 0, 1.6, B.MAGMA);                                                      // kawah lava
  for (let y = 0; y <= 10; y++) {                                                     // aliran lava
    const z = -Math.floor(9.5 - y * 0.72);
    b.set(0, y, z, B.MAGMA);
    if (y % 3 === 0) b.set(1, y, z + 1, B.MAGMA); else if (y % 3 === 1) b.set(-1, y, z + 1, B.MAGMA);
  }
  for (const [x, y, z] of [[0, 13, 0], [1, 14, 0], [0, 15, 1], [-1, 16, 0], [0, 17, -1]]) b.set(x, y, z, C(10));   // asap
}, B.STONE);

defBuilding('sandcastle', 'Istana Pasir', b => {
  const S = B.SAND;
  for (let dz = -9; dz <= 9; dz++) for (let dx = -9; dx <= 9; dx++) {
    const m = Math.max(Math.abs(dx), Math.abs(dz));
    if (m === 8 || m === 9) b.set(dx, -1, dz, B.WATER);                               // parit
    else if (m < 8) b.set(dx, -1, dz, S);
  }
  b.set(0, -1, -8, B.PLANKS); b.set(0, -1, -9, B.PLANKS);                            // jambatan
  b.walls(-5, 0, -5, 5, 2, 5, S);
  for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) {
    const edge = x === -5 || x === 5 || z === -5 || z === 5;
    if (edge && (x + z) % 2 === 0) b.set(x, 3, z, S);
  }
  b.fill(0, 0, -5, 0, 1, -5, 0);
  for (const [cx, cz] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) {
    for (let y = 0; y <= 5; y++) b.disc(cx, y, cz, 1.6, S);
    b.disc(cx, 6, cz, 1.6, S, 0.9);
    b.fill(cx, 6, cz, cx, 8, cz, B.PLANKS);
    b.fill(cx + 1, 7, cz, cx + 1, 8, cz, (cx + cz) % 4 ? C(0) : C(6));
  }
  b.walls(-2, 0, -2, 2, 6, 2, S);                                                     // menara tengah
  b.fill(-2, 7, -2, 2, 7, 2, S); b.disc(0, 8, 0, 1.5, S); b.set(0, 9, 0, S);
  b.fill(0, 10, 0, 0, 11, 0, B.PLANKS); b.set(1, 11, 0, C(2));
  b.fill(0, 0, -2, 0, 1, -2, 0); b.set(0, 2, 0, B.LAMP);
  b.set(3, 0, -7, C(8)); b.set(-3, 0, -6, C(9)); b.set(6, 0, -7, C(1));              // kulit kerang
  b.disc(11, 0, -11, 1.2, C(0)); b.disc(11, 1, -11, 1.2, C(0), 0.5);                  // baldi & penyodok
  b.fill(13, 0, -11, 13, 2, -11, C(2)); b.set(13, 3, -11, C(2));
}, B.SAND);

defBuilding('football', 'Padang Bola', b => {
  const W = C(9);
  b.fill(-1, -1, -3, 15, -1, 27, B.GRASS);
  for (let x = 0; x <= 14; x++) { b.set(x, -1, 0, W); b.set(x, -1, 24, W); b.set(x, -1, 12, W); }
  for (let z = 0; z <= 24; z++) { b.set(0, -1, z, W); b.set(14, -1, z, W); }
  b.disc(7, -1, 12, 3.2, W, 2.3);
  for (const [z0, z1] of [[0, 4], [20, 24]]) {
    for (let z = z0; z <= z1; z++) { b.set(3, -1, z, W); b.set(11, -1, z, W); }
    const zl = z0 === 0 ? 4 : 20;
    for (let x = 3; x <= 11; x++) b.set(x, -1, zl, W);
  }
  for (const [zg, zn] of [[-1, -2], [25, 26]]) {                                      // gol
    b.fill(5, 0, zg, 5, 2, zg, W); b.fill(9, 0, zg, 9, 2, zg, W); b.fill(5, 2, zg, 9, 2, zg, W);
    b.fill(5, 0, zn, 9, 2, zn, B.GLASS);
  }
  b.set(7, 0, 12, W);                                                                 // bola
  for (const [x, z] of [[-1, -3], [15, -3], [-1, 27], [15, 27]]) { b.fill(x, 0, z, x, 6, z, C(10)); b.set(x, 7, z, B.LAMP); }
  b.fill(-3, 0, 4, -3, 0, 20, B.PLANKS); b.fill(-4, 0, 4, -4, 0, 20, B.PLANKS);       // tempat duduk
  b.fill(-4, 1, 4, -4, 1, 20, C(6));
}, B.DIRT);

defBuilding('icefort', 'Kubu Ais', b => {
  const I = B.ICE, S = B.SNOW;
  b.fill(1, -1, 1, 11, -1, 11, S);
  b.walls(0, 0, 0, 12, 4, 12, I);
  for (let x = 0; x <= 12; x++) for (let z = 0; z <= 12; z++) {
    const edge = x === 0 || x === 12 || z === 0 || z === 12;
    if (edge && (x + z) % 2 === 0) b.set(x, 5, z, S);
  }
  b.fill(5, 0, 0, 7, 2, 0, 0);
  for (const [tx, tz] of [[-1, -1], [11, -1], [-1, 11], [11, 11]]) {
    b.walls(tx, 0, tz, tx + 2, 7, tz + 2, I);
    b.fill(tx, 8, tz, tx + 2, 8, tz + 2, S);
    b.set(tx + 1, 9, tz + 1, S);
    b.fill(tx + 1, 10, tz + 1, tx + 1, 11, tz + 1, B.LOG);
    b.set(tx + 2, 11, tz + 1, C(5));
  }
  b.set(6, 0, 8, S); b.set(6, 1, 8, S); b.set(6, 2, 8, S); b.set(6, 2, 7, C(1));     // orang salji
  b.set(5, 1, 8, B.LOG); b.set(7, 1, 8, B.LOG);
  b.fill(3, 0, 10, 4, 0, 11, I); b.fill(3, 1, 11, 4, 2, 11, I);                       // takhta ais
  b.fill(8, 0, 10, 9, 0, 11, I); b.fill(8, 1, 11, 9, 2, 11, I);
  b.set(2, 1, 2, B.LAMP); b.set(10, 1, 2, B.LAMP); b.set(6, 3, 11, B.LAMP);
}, B.SNOW);

// ---------- Pusingan & penempatan ----------
const Builder = {
  cache: new Map(),

  blueprint(def) {
    if (!def.bp) {
      def.bp = new Blueprint();
      def.design(def.bp);
      let n = 0;
      for (const c of def.bp.m.values()) if (c[3]) n++;
      def.count = n;
    }
    return def.bp;
  },

  // Arah pemain memandang: 0 = -z, 1 = +x, 2 = +z, 3 = -x
  facing(yaw) {
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    if (Math.abs(fx) > Math.abs(fz)) return fx > 0 ? 1 : 3;
    return fz < 0 ? 0 : 2;
  },

  // Sel bangunan dalam koordinat dunia relatif kepada titik sauh (depan-tengah, aras tanah)
  orient(def, spin, fi) {
    const key = def.key + '|' + spin + '|' + fi;
    let o = this.cache.get(key);
    if (o) return o;
    const bp = this.blueprint(def);
    let cells = [];
    for (const [x, y, z, id] of bp.m.values()) cells.push([x, y, -z, id]);
    for (let i = 0; i < spin; i++) cells = cells.map(([x, y, z, id]) => [-z, y, x, id]);
    let minX = Infinity, maxX = -Infinity, maxZ = -Infinity;
    for (const c of cells) { minX = Math.min(minX, c[0]); maxX = Math.max(maxX, c[0]); maxZ = Math.max(maxZ, c[2]); }
    const sx = Math.round((minX + maxX) / 2);
    const R = [[1, 0], [0, 1], [-1, 0], [0, -1]][fi];
    const Bk = [[0, 1], [-1, 0], [0, -1], [1, 0]][fi];
    const out = [];
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const [x, y, z, id] of cells) {
      const lx = x - sx, lz = z - maxZ;
      const c = [lx * R[0] + lz * Bk[0], y, lx * R[1] + lz * Bk[1], id];
      out.push(c);
      for (let k = 0; k < 3; k++) { if (c[k] < min[k]) min[k] = c[k]; if (c[k] > max[k]) max[k] = c[k]; }
    }
    const keys = new Set(out.map(c => Blueprint.key(c[0], c[1], c[2])));
    // lajur yang perlukan asas (sel pepejal terendah berada di lapisan paling bawah)
    const low = new Map();
    for (const c of out) {
      if (!BK_SOLID[c[3]]) continue;
      const k = c[0] + ',' + c[2];
      if (!low.has(k) || low.get(k)[1] > c[1]) low.set(k, c);
    }
    const foundation = [];
    for (const c of low.values()) if (c[1] === min[1]) foundation.push([c[0], c[2]]);
    const solid = out.filter(c => c[3]);
    solid.sort((a, b) => (a[1] - b[1]) || ((BK_KIND[a[3]] === KIND_PLANT) - (BK_KIND[b[3]] === KIND_PLANT)) || (a[2] - b[2]) || (a[0] - b[0]));
    o = { cells: out, solid, keys, min, max, foundation, ghost: null };
    this.cache.set(key, o);
    return o;
  },

  // Rancang penempatan pada sasaran semasa
  plan(def, spin, fi, target, world, player) {
    const o = this.orient(def, spin, fi);
    if (!target) return { o, anchor: null, valid: false, reason: 'rsGround' };
    const anchor = BK_KIND[target.id] === KIND_PLANT
      ? [target.x, target.y, target.z]
      : [target.x + target.nx, target.y + target.ny, target.z + target.nz];
    const x0 = anchor[0] + o.min[0], y0 = anchor[1] + o.min[1], z0 = anchor[2] + o.min[2];
    const x1 = anchor[0] + o.max[0] + 1, y1 = anchor[1] + o.max[1] + 1, z1 = anchor[2] + o.max[2] + 1;
    const plan = { o, anchor, box: [x0, y0, z0, x1, y1, z1], valid: true, reason: '' };
    if (y0 < 1 || y1 > WH) { plan.valid = false; plan.reason = 'rsHigh'; return plan; }
    const p = player;
    if (p.x + P_HALF > x0 && p.x - P_HALF < x1 && p.z + P_HALF > z0 && p.z - P_HALF < z1 && p.y + P_HEIGHT > y0 && p.y < y1) {
      plan.valid = false; plan.reason = 'rsNear'; return plan;
    }
    for (const [x, z] of [[x0, z0], [x1 - 1, z0], [x0, z1 - 1], [x1 - 1, z1 - 1]]) {
      if (!world.isLoaded(x, z)) { plan.valid = false; plan.reason = 'rsFar'; return plan; }
    }
    return plan;
  },

  // Senarai kerja untuk membina (dengan animasi)
  makeJob(plan, world, def) {
    const [ax, ay, az] = plan.anchor;
    const o = plan.o;
    const clears = [];
    for (let y = Math.max(o.min[1], 0); y <= o.max[1]; y++)
      for (let z = o.min[2]; z <= o.max[2]; z++)
        for (let x = o.min[0]; x <= o.max[0]; x++)
          if (!o.keys.has(Blueprint.key(x, y, z)) && world.get(ax + x, ay + y, az + z) !== 0) clears.push([ax + x, ay + y, az + z, 0]);
    for (const c of o.cells) if (c[3] === 0) clears.push([ax + c[0], ay + c[1], az + c[2], 0]);
    const queue = [];
    const found = def.foundation;
    for (const [x, z] of o.foundation) {
      for (let y = ay + o.min[1] - 1, n = 0; y >= 1 && n < 14; y--, n++) {
        if (BK_SOLID[world.get(ax + x, y, az + z)]) break;
        queue.push([ax + x, y, az + z, found]);
      }
    }
    queue.sort((a, b) => a[1] - b[1]);
    for (const c of o.solid) queue.push([ax + c[0], ay + c[1], az + c[2], c[3]]);
    const total = queue.length;
    const dur = Math.max(1.5, Math.min(6, total / 140));
    // 'bina sendiri': kira-kira 30 ketukan untuk menyiapkan mana-mana bangunan
    const step = Math.max(3, Math.ceil(total / 30));
    return { name: def.name, key: def.key, clears, queue, i: 0, acc: 0, rate: total / dur, sound: 0, undo: [], seen: new Set(), started: false,
      step, manual: false, ghostAt: -1 };
  },

  // Bayang (hologram) bangunan untuk pratonton
  ghost(o) {
    if (o.ghost) return o.ghost;
    o.ghost = this.meshCells(o.solid, o.min, [o.max[0] - o.min[0] + 1, o.max[1] - o.min[1] + 1, o.max[2] - o.min[2] + 1]);
    return o.ghost;
  },

  // Bayang untuk baki blok yang belum dibina (koordinat dunia)
  ghostWorld(cells) {
    if (!cells.length) return null;
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (const c of cells) for (let k = 0; k < 3; k++) { if (c[k] < mn[k]) mn[k] = c[k]; if (c[k] > mx[k]) mx[k] = c[k]; }
    const g = this.meshCells(cells, mn, [mx[0] - mn[0] + 1, mx[1] - mn[1] + 1, mx[2] - mn[2] + 1]);
    g.min = mn;
    return g;
  },

  meshCells(cells, mn, size) {
    const map = new Map();
    for (const c of cells) map.set(Blueprint.key(c[0], c[1], c[2]), c[3]);
    const vb = new VertBuf();
    vb.reset();
    const F = Mesher.FACES, UV = Mesher.UVS;
    for (const [x, y, z, id] of cells) {
      const X = (x - mn[0]) * 16, Y = (y - mn[1]) * 16, Z = (z - mn[2]) * 16;
      const kind = BK_KIND[id];
      if (kind === KIND_PLANT) {
        const t = BK_TILES[id * 6];
        vb.ensure(16);
        for (const [x1, z1, x2, z2] of [[X + 2, Z + 2, X + 14, Z + 14], [X + 2, Z + 14, X + 14, Z + 2]]) {
          vb.v(x1, Y, z1, t, 0, 16, 235); vb.v(x2, Y, z2, t, 16, 16, 235);
          vb.v(x2, Y + 16, z2, t, 16, 0, 235); vb.v(x1, Y + 16, z1, t, 0, 0, 235);
          vb.v(x2, Y, z2, t, 16, 16, 235); vb.v(x1, Y, z1, t, 0, 16, 235);
          vb.v(x1, Y + 16, z1, t, 0, 0, 235); vb.v(x2, Y + 16, z2, t, 16, 0, 235);
        }
        continue;
      }
      for (let f = 0; f < 6; f++) {
        const n = F[f].n;
        const nb = map.get(Blueprint.key(x + n[0], y + n[1], z + n[2])) || 0;
        if (BK_OPAQUE[nb] || (nb === id && kind !== KIND_LEAVES)) continue;
        const tile = BK_TILES[id * 6 + f], light = Math.round(F[f].shade * 255);
        vb.ensure(4);
        for (let k = 0; k < 4; k++) {
          const v = F[f].v[k];
          vb.v(X + v[0] * 16, Y + v[1] * 16, Z + v[2] * 16, tile, UV[k][0], UV[k][1], light);
        }
      }
    }
    return { bytes: vb.take(), quads: vb.n >> 2, size };
  },

  // Atlas yang digelapkan (untuk sisi kiri & kanan gambar kecil) — dibuat sekali sahaja
  shadedAtlas(f) {
    if (!this.shadeCache) this.shadeCache = {};
    if (!this.shadeCache[f]) {
      const atlas = ATLAS_CANVAS;
      const c = document.createElement('canvas');
      c.width = atlas.width; c.height = atlas.height;
      const g = c.getContext('2d');
      g.drawImage(atlas, 0, 0);
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = 'rgba(0,0,0,' + f + ')';
      g.fillRect(0, 0, c.width, c.height);
      this.shadeCache[f] = c;
    }
    return this.shadeCache[f];
  },

  // Gambar kecil isometrik untuk katalog (kanvas, disimpan dalam cache)
  thumbnail(def) {
    if (def.thumb) return def.thumb;
    const o = this.orient(def, 0, 0);
    const atlas = ATLAS_CANVAS;
    const left = this.shadedAtlas(0.2), right = this.shadedAtlas(0.38);
    const solid = o.solid.slice().sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]));
    const occ = new Map();
    for (const c of solid) occ.set(Blueprint.key(c[0], c[1], c[2]), c[3]);
    const hides = (x, y, z, id) => { const n = occ.get(Blueprint.key(x, y, z)) || 0; return BK_OPAQUE[n] || (n === id && BK_KIND[id] !== KIND_LEAVES); };
    const L = (x, y, z) => [26 * (x - z - 1), 13 * (x + z + 1) - 30 * (y + 1)];
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const [x, y, z] of solid) {
      const [lx, ly] = L(x, y, z);
      x0 = Math.min(x0, lx); x1 = Math.max(x1, lx + 52); y0 = Math.min(y0, ly - 13); y1 = Math.max(y1, ly + 43);
    }
    const W = 220, H = 160, pad = 10;
    const s = Math.min((W - pad * 2) / (x1 - x0), (H - pad * 2) / (y1 - y0), 0.6);
    const ox = (W - (x1 - x0) * s) / 2 - x0 * s, oy = (H - (y1 - y0) * s) / 2 - y0 * s;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    const k = s / 16 * 1.02;
    for (const [x, y, z, id] of solid) {
      const [lx, ly] = L(x, y, z);
      const px = ox + lx * s, py = oy + ly * s;
      const tile = f => { const t = BK_TILES[id * 6 + f]; return [(t % 16) * 16, Math.floor(t / 16) * 16]; };
      g.globalAlpha = BK_KIND[id] === KIND_WATER ? 0.75 : 1;
      if (BK_KIND[id] === KIND_PLANT) {
        const [sx, sy] = tile(0);
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.drawImage(atlas, sx, sy, 16, 16, px + 13 * s, py - 4 * s, 26 * s, 30 * s);
        continue;
      }
      if (!hides(x, y, z + 1, id)) { const [sx, sy] = tile(4); g.setTransform(26 * k, 13 * k, 0, 30 * k, px, py); g.drawImage(left, sx, sy, 16, 16, 0, 0, 16, 16); }
      if (!hides(x + 1, y, z, id)) { const [sx, sy] = tile(0); g.setTransform(26 * k, -13 * k, 0, 30 * k, px + 26 * s, py + 13 * s); g.drawImage(right, sx, sy, 16, 16, 0, 0, 16, 16); }
      if (!hides(x, y + 1, z, id)) { const [sx, sy] = tile(2); g.setTransform(26 * k, -13 * k, 26 * k, 13 * k, px, py); g.drawImage(atlas, sx, sy, 16, 16, 0, 0, 16, 16); }
    }
    def.thumb = cv;
    return cv;
  },
};
