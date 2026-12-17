'use strict';
// Dunia: chunk, penjanaan rupa bumi, dan rekod binaan pemain.

const CHUNK_VOL = CS * CS * WH;
function bIdx(x, y, z) { return x | (z << 4) | (y << 8); }
function ckey(cx, cz) { return (cx + 32768) * 65536 + (cz + 32768); }

class Chunk {
  constructor(cx, cz) {
    this.cx = cx; this.cz = cz;
    this.blocks = new Uint8Array(CHUNK_VOL);
    this.mesh = null;
    this.needsMesh = true;
    this.urgent = false;
    this.lights = new Set();   // indeks blok yang bercahaya (lampu, emas, permata)
  }
  scanLights() {
    this.lights.clear();
    const b = this.blocks;
    for (let i = 0; i < b.length; i++) if (b[i] && BK_EMIT[b[i]]) this.lights.add(i);
  }
}

const BIOME_PLAINS = 0, BIOME_DESERT = 1, BIOME_SNOW = 2;
const TREE_MARGIN = 3;

class Terrain {
  constructor(seed, type) {
    this.seed = seed | 0;
    this.type = type;
    this.nCont = makeSimplex2D(seed + 1);
    this.nDetail = makeSimplex2D(seed + 2);
    this.nMount = makeSimplex2D(seed + 3);
    this.nTemp = makeSimplex2D(seed + 4);
    this.nForest = makeSimplex2D(seed + 5);
    const S = CS + TREE_MARGIN * 2;
    this.S = S;
    this.hBuf = new Int16Array(S * S);
    this.bBuf = new Uint8Array(S * S);
    this.tBuf = new Float32Array(S * S);
    this.lastBiome = 0;
    this.lastTree = 0;
  }

  // Kira ketinggian tanah pada (x,z). Turut tetapkan lastBiome & lastTree.
  column(x, z) {
    const c = fbm2(this.nCont, x * 0.0032, z * 0.0032, 3);
    const d = fbm2(this.nDetail, x * 0.019, z * 0.019, 3);
    let m = fbm2(this.nMount, x * 0.0065, z * 0.0065, 2);
    m = m > 0.12 ? (m - 0.12) / 0.88 : 0;
    let h = Math.floor(SEA_LEVEL + 4 + c * 13 + d * 5 + m * m * 60);
    if (h < 4) h = 4;
    if (h > WH - 12) h = WH - 12;
    const t = this.nTemp(x * 0.0021, z * 0.0021) + d * 0.08;
    let biome = t > 0.32 ? BIOME_DESERT : (t < -0.36 ? BIOME_SNOW : BIOME_PLAINS);
    if (h > SEA_LEVEL + 26) biome = BIOME_SNOW;
    let tree;
    if (biome === BIOME_PLAINS) tree = 0.003 + Math.max(0, this.nForest(x * 0.012, z * 0.012)) * 0.06;
    else if (biome === BIOME_SNOW) tree = 0.008;
    else tree = 0.005; // kaktus
    this.lastBiome = biome;
    this.lastTree = tree;
    return h;
  }

  generate(ch) {
    const b = ch.blocks;
    if (this.type === 'flat') {
      for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
        b[bIdx(x, 0, z)] = B.BEDROCK;
        for (let y = 1; y <= 4; y++) b[bIdx(x, y, z)] = B.STONE;
        for (let y = 5; y <= 7; y++) b[bIdx(x, y, z)] = B.DIRT;
        b[bIdx(x, 8, z)] = B.GRASS;
      }
      return;
    }
    const M = TREE_MARGIN, S = this.S, x0 = ch.cx * 16, z0 = ch.cz * 16, seed = this.seed;
    for (let dz = 0; dz < S; dz++) for (let dx = 0; dx < S; dx++) {
      const i = dz * S + dx;
      this.hBuf[i] = this.column(x0 - M + dx, z0 - M + dz);
      this.bBuf[i] = this.lastBiome;
      this.tBuf[i] = this.lastTree;
    }
    for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
      const i = (z + M) * S + (x + M);
      const h = this.hBuf[i], bio = this.bBuf[i];
      const wx = x0 + x, wz = z0 + z;
      let top, fill;
      if (h <= SEA_LEVEL + 1 || bio === BIOME_DESERT) { top = B.SAND; fill = B.SAND; }
      else if (bio === BIOME_SNOW) { top = B.SNOWGRASS; fill = B.DIRT; }
      else { top = B.GRASS; fill = B.DIRT; }
      b[bIdx(x, 0, z)] = B.BEDROCK;
      for (let y = 1; y <= h; y++) {
        let id;
        if (y === h) id = top;
        else if (y > h - 4) id = fill;
        else {
          id = B.STONE;
          if (y < h - 5) {
            const r = hash3(wx, y, wz, seed);
            if (y < 18 && r < 0.0025) id = B.GEMORE;
            else if (y < 40 && r < 0.009) id = B.GOLDORE;
          }
        }
        b[bIdx(x, y, z)] = id;
      }
      for (let y = h + 1; y <= SEA_LEVEL; y++) b[bIdx(x, y, z)] = B.WATER;
      if (top === B.GRASS && h + 1 < WH) {
        const r = hash2(wx, wz, seed + 101);
        let plant = 0;
        if (r < 0.012) plant = B.FLOWER_RED;
        else if (r < 0.024) plant = B.FLOWER_YELLOW;
        else if (r < 0.1) plant = B.TALLGRASS;
        if (plant) b[bIdx(x, h + 1, z)] = plant;
      }
    }
    // Pokok & kaktus (pokok dekat sempadan chunk jiran turut dikira supaya daun bersambung)
    for (let dz = 0; dz < S; dz++) for (let dx = 0; dx < S; dx++) {
      const i = dz * S + dx;
      const h = this.hBuf[i];
      if (h <= SEA_LEVEL + 1) continue;
      const wx = x0 - M + dx, wz = z0 - M + dz;
      if (hash2(wx, wz, seed + 202) >= this.tBuf[i]) continue;
      const bio = this.bBuf[i];
      if (bio === BIOME_DESERT) {
        const lx = wx - x0, lz = wz - z0;
        if (lx < 0 || lx > 15 || lz < 0 || lz > 15) continue;
        const ht = 1 + Math.floor(hash2(wx, wz, seed + 303) * 3);
        for (let y = h + 1; y <= h + ht && y < WH; y++) b[bIdx(lx, y, lz)] = B.CACTUS;
      } else {
        this.placeTree(ch, wx, h, wz, bio);
      }
    }
  }

  placeTree(ch, wx, h, wz, bio) {
    const x0 = ch.cx * 16, z0 = ch.cz * 16, b = ch.blocks, seed = this.seed;
    const th = 4 + Math.floor(hash2(wx, wz, seed + 303) * 3);
    const pink = bio === BIOME_PLAINS && hash2(wx, wz, seed + 404) < 0.1;
    const leaf = pink ? B.PINKLEAVES : B.LEAVES;
    const topY = h + th;
    for (let ly = topY - 2; ly <= topY + 1 && ly < WH; ly++) {
      const r = ly < topY ? 2 : 1;
      for (let oz = -r; oz <= r; oz++) for (let ox = -r; ox <= r; ox++) {
        const corner = Math.abs(ox) === r && Math.abs(oz) === r;
        if (corner && (r === 1 ? ly === topY + 1 : hash3(wx + ox, ly, wz + oz, seed + 505) < 0.5)) continue;
        const lx = wx + ox - x0, lz = wz + oz - z0;
        if (lx < 0 || lx > 15 || lz < 0 || lz > 15) continue;
        const k = bIdx(lx, ly, lz);
        if (b[k] === 0) b[k] = leaf;
      }
    }
    const lx = wx - x0, lz = wz - z0;
    if (lx >= 0 && lx < 16 && lz >= 0 && lz < 16) {
      for (let y = h + 1; y <= topY && y < WH; y++) b[bIdx(lx, y, lz)] = B.LOG;
      b[bIdx(lx, h, lz)] = B.DIRT;
    }
  }
}

class World {
  constructor(opts) {
    this.seed = opts.seed | 0;
    this.type = opts.type || 'normal';
    this.terrain = new Terrain(this.seed, this.type);
    this.chunks = new Map();
    this.edits = new Map();   // "cx,cz" -> Map(indeks -> id blok)
    this.urgent = [];
    this.dirty = false;
    this.order = null;
    this.orderR = -1;
    this.frame = 0;
    if (opts.edits) {
      for (const k in opts.edits) {
        const arr = opts.edits[k];
        const m = new Map();
        for (let i = 0; i + 1 < arr.length; i += 2) m.set(arr[i], arr[i + 1]);
        this.edits.set(k, m);
      }
    }
  }

  getChunk(cx, cz) { return this.chunks.get(ckey(cx, cz)); }

  get(x, y, z) {
    if (y < 0) return B.BEDROCK;
    if (y >= WH) return 0;
    const c = this.chunks.get(ckey(x >> 4, z >> 4));
    if (!c) return 0;
    return c.blocks[bIdx(x & 15, y, z & 15)];
  }

  isLoaded(x, z) { return this.chunks.has(ckey(Math.floor(x) >> 4, Math.floor(z) >> 4)); }

  ensureChunk(cx, cz) {
    const key = ckey(cx, cz);
    let c = this.chunks.get(key);
    if (c) return c;
    c = new Chunk(cx, cz);
    this.terrain.generate(c);
    const m = this.edits.get(cx + ',' + cz);
    if (m) for (const [i, id] of m) c.blocks[i] = id;
    c.scanLights();
    this.chunks.set(key, c);
    // chunk jiran yang sudah dibina perlu dikemas kini jika chunk baharu ini ada lampu
    if (c.lights.size) {
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const n = (dx || dz) && this.chunks.get(ckey(cx + dx, cz + dz));
        if (n && n.mesh) n.needsMesh = true;
      }
    }
    return c;
  }

  hasNeighbors(c) {
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!this.chunks.has(ckey(c.cx + dx, c.cz + dz))) return false;
    }
    return true;
  }

  set(x, y, z, id) {
    if (y < 1 || y >= WH) return false;
    const cx = x >> 4, cz = z >> 4;
    const c = this.getChunk(cx, cz);
    if (!c) return false;
    const lx = x & 15, lz = z & 15, i = bIdx(lx, y, lz);
    const old = c.blocks[i];
    if (old === id) return false;
    c.blocks[i] = id;
    const lampChange = BK_EMIT[old] || BK_EMIT[id];
    if (BK_EMIT[id]) c.lights.add(i); else c.lights.delete(i);
    const k = cx + ',' + cz;
    let m = this.edits.get(k);
    if (!m) { m = new Map(); this.edits.set(k, m); }
    m.set(i, id);
    this.dirty = true;
    this.markUrgent(c);
    const ex = lx === 0 ? -1 : lx === 15 ? 1 : 0;
    const ez = lz === 0 ? -1 : lz === 15 ? 1 : 0;
    if (ex) this.markUrgent(this.getChunk(cx + ex, cz));
    if (ez) this.markUrgent(this.getChunk(cx, cz + ez));
    if (ex && ez) this.markUrgent(this.getChunk(cx + ex, cz + ez));
    if (lampChange) {
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) this.markUrgent(this.getChunk(cx + dx, cz + dz));
    }
    return true;
  }

  markUrgent(c) {
    if (!c) return;
    c.needsMesh = true;
    if (!c.urgent) { c.urgent = true; this.urgent.push(c); }
  }

  getOrder(R) {
    if (this.orderR === R) return this.order;
    const list = [];
    const G = R + 1;
    for (let dz = -G; dz <= G; dz++) for (let dx = -G; dx <= G; dx++) {
      const d2 = dx * dx + dz * dz;
      if (d2 <= (G + 0.5) * (G + 0.5)) list.push([dx, dz, d2]);
    }
    list.sort((a, b) => a[2] - b[2]);
    this.order = list;
    this.orderR = R;
    return list;
  }

  // Jana dan bina mesh chunk di sekeliling pemain dalam had masa (ms)
  update(px, pz, R, budgetMs, onMesh, onUnload) {
    const t0 = performance.now();
    const pcx = Math.floor(px) >> 4, pcz = Math.floor(pz) >> 4;
    if (this.urgent.length) {
      const list = this.urgent;
      this.urgent = [];
      for (const c of list) {
        c.urgent = false;
        if (this.chunks.get(ckey(c.cx, c.cz)) === c && this.hasNeighbors(c)) { onMesh(c); c.needsMesh = false; }
      }
    }
    const order = this.getOrder(R);
    const meshR2 = (R + 0.5) * (R + 0.5);
    for (let n = 0; n < order.length; n++) {
      if (performance.now() - t0 > budgetMs) break;
      const o = order[n];
      const cx = pcx + o[0], cz = pcz + o[1];
      const c = this.chunks.get(ckey(cx, cz));
      if (!c) { this.ensureChunk(cx, cz); continue; }
      if (c.needsMesh && o[2] <= meshR2 && this.hasNeighbors(c)) {
        onMesh(c);
        c.needsMesh = false;
      }
    }
    if ((this.frame++ % 30) === 0) {
      const lim = (R + 3) * (R + 3);
      for (const [key, c] of this.chunks) {
        const dx = c.cx - pcx, dz = c.cz - pcz;
        if (dx * dx + dz * dz > lim) { onUnload(c); this.chunks.delete(key); }
      }
    }
  }

  // Peratus chunk dekat yang sudah siap (untuk skrin memuatkan)
  readyFraction(px, pz, R) {
    const pcx = Math.floor(px) >> 4, pcz = Math.floor(pz) >> 4;
    let total = 0, ready = 0;
    for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
      total++;
      const c = this.chunks.get(ckey(pcx + dx, pcz + dz));
      if (c && !c.needsMesh) ready++;
    }
    return ready / total;
  }

  // Cari tempat mula yang sesuai (di darat, bukan padang pasir)
  findSpawn() {
    if (this.type === 'flat') return [0.5, 0.5];
    for (let r = 0; r < 60; r++) {
      for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
        const x = dx * 8, z = dz * 8;
        const h = this.terrain.column(x, z);
        if (h > SEA_LEVEL + 2 && h < SEA_LEVEL + 20 && this.terrain.lastBiome === BIOME_PLAINS) return [x + 0.5, z + 0.5];
      }
    }
    return [0.5, 0.5];
  }

  // Blok pepejal tertinggi pada (x,z) — chunk mesti sudah dimuatkan
  topSolid(x, z) {
    for (let y = WH - 1; y >= 0; y--) if (BK_SOLID[this.get(x, y, z)]) return y;
    return 0;
  }

  serializeEdits() {
    const out = {};
    for (const [k, m] of this.edits) {
      if (!m.size) continue;
      const arr = new Array(m.size * 2);
      let j = 0;
      for (const [i, id] of m) { arr[j++] = i; arr[j++] = id; }
      out[k] = arr;
    }
    return out;
  }
}
