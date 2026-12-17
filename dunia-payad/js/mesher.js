'use strict';
// Menukar blok dalam chunk kepada bucu (vertex) untuk WebGL.
// Format bucu (12 bait): x,y,z (Uint16, unit 1/16 blok), tileCol, tileRow, u, v, cahaya, cahaya lampu (Uint8)

const VERT_BYTES = 12;

class VertBuf {
  constructor() { this.alloc(4096 * 4); }
  alloc(nv) {
    const old = this.u8;
    this.buf = new ArrayBuffer(nv * VERT_BYTES);
    this.u8 = new Uint8Array(this.buf);
    this.u16 = new Uint16Array(this.buf);
    this.cap = nv;
    if (old) this.u8.set(old.subarray(0, this.n * VERT_BYTES));
  }
  reset() { this.n = 0; }
  ensure(extra) { if (this.n + extra > this.cap) this.alloc(Math.max(this.cap * 2, this.n + extra)); }
  v(x, y, z, tile, u, vv, light, bl) {
    const o = this.n * VERT_BYTES, h = o >> 1;
    this.u16[h] = x; this.u16[h + 1] = y; this.u16[h + 2] = z;
    this.u8[o + 6] = tile & 15; this.u8[o + 7] = tile >> 4;
    this.u8[o + 8] = u; this.u8[o + 9] = vv;
    this.u8[o + 10] = light; this.u8[o + 11] = bl || 0;
    this.n++;
  }
  take() { return this.u8.slice(0, this.n * VERT_BYTES); }
}

const Mesher = (() => {
  const PW = 18, PA = PW * PW, PH = WH + 2;
  const pad = new Uint8Array(PA * PH);
  const pIdx = (x, y, z) => (x + 1) + (z + 1) * PW + (y + 1) * PA;

  // Bucu setiap muka (BL, BR, TR, TL) - arah lawan jam bila dilihat dari luar
  const FACES = [
    { n: [1, 0, 0], v: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], shade: 0.8 },
    { n: [-1, 0, 0], v: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], shade: 0.66 },
    { n: [0, 1, 0], v: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], shade: 1.0 },
    { n: [0, -1, 0], v: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], shade: 0.5 },
    { n: [0, 0, 1], v: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], shade: 0.88 },
    { n: [0, 0, -1], v: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], shade: 0.72 },
  ];
  const UVS = [[0, 16], [16, 16], [16, 0], [0, 0]];
  const AO_CURVE = [0.5, 0.68, 0.84, 1.0];
  const off = (dx, dy, dz) => dx + dz * PW + dy * PA;
  const FACE_OFF = FACES.map(f => off(f.n[0], f.n[1], f.n[2]));
  // Untuk setiap muka & bucu: offset sisi1, sisi2, sudut (untuk bayang sudut / AO)
  const AO_OFF = FACES.map(f => {
    const axis = f.n[0] ? 0 : f.n[1] ? 1 : 2;
    const others = [0, 1, 2].filter(a => a !== axis);
    const arr = [];
    for (const vert of f.v) {
      const d1 = [0, 0, 0], d2 = [0, 0, 0];
      d1[others[0]] = vert[others[0]] ? 1 : -1;
      d2[others[1]] = vert[others[1]] ? 1 : -1;
      const n = f.n;
      arr.push(off(n[0] + d1[0], n[1] + d1[1], n[2] + d1[2]));
      arr.push(off(n[0] + d2[0], n[1] + d2[1], n[2] + d2[2]));
      arr.push(off(n[0] + d1[0] + d2[0], n[1] + d1[1] + d2[1], n[2] + d1[2] + d2[2]));
    }
    return arr;
  });

  // ---- Cahaya lampu: senarai blok bercahaya berdekatan (koordinat tempatan chunk) ----
  const LAMP_R = 8;
  let lamps = [];
  function gatherLamps(world, ch) {
    lamps = [];
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const c = world.getChunk(ch.cx + dx, ch.cz + dz);
      if (!c || !c.lights || !c.lights.size) continue;
      for (const i of c.lights) {
        const lx = (i & 15) + dx * 16, lz = ((i >> 4) & 15) + dz * 16, ly = i >> 8;
        if (lx < -LAMP_R || lx > 16 + LAMP_R || lz < -LAMP_R || lz > 16 + LAMP_R) continue;
        lamps.push(lx + 0.5, ly + 0.5, lz + 0.5);
      }
    }
  }
  // tahap cahaya lampu (0..255) pada satu titik
  function lampAt(x, y, z) {
    let best = 0;
    for (let i = 0; i < lamps.length; i += 3) {
      const dx = x - lamps[i], dy = y - lamps[i + 1], dz = z - lamps[i + 2];
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 >= LAMP_R * LAMP_R) continue;
      const l = 1 - Math.sqrt(d2) / LAMP_R;
      if (l > best) best = l;
    }
    return Math.round(best * 255);
  }

  const solidBuf = new VertBuf();
  const waterBuf = new VertBuf();
  const ao = [0, 0, 0, 0];

  function fillPad(world, ch) {
    pad.fill(0);
    // lapisan y = -1 dianggap batu dasar supaya muka bawah tidak dilukis
    for (let i = 0; i < PA; i++) pad[i] = B.BEDROCK;
    const { cx, cz } = ch;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const c = world.getChunk(cx + dx, cz + dz);
      if (!c) continue;
      const b = c.blocks;
      const xs = dx === -1 ? 15 : 0, xe = dx === 1 ? 0 : 15;
      const zs = dz === -1 ? 15 : 0, ze = dz === 1 ? 0 : 15;
      const ox = dx * 16, oz = dz * 16;
      for (let y = 0; y < WH; y++) {
        for (let z = zs; z <= ze; z++) {
          const src = bIdx(0, y, z);
          if (dx === 0) {
            pad.set(b.subarray(src, src + 16), pIdx(0, y, z + oz));
          } else {
            for (let x = xs; x <= xe; x++) pad[pIdx(x + ox, y, z + oz)] = b[src + x];
          }
        }
      }
    }
  }

  function build(world, ch) {
    fillPad(world, ch);
    gatherLamps(world, ch);
    const lit = lamps.length > 0;
    solidBuf.reset();
    waterBuf.reset();
    for (let y = 0; y < WH; y++) {
      for (let z = 0; z < 16; z++) {
        let p = pIdx(0, y, z);
        for (let x = 0; x < 16; x++, p++) {
          const id = pad[p];
          if (id === 0) continue;
          const kind = BK_KIND[id];
          if (kind === KIND_PLANT) { addPlant(x, y, z, id, lit ? lampAt(x + 0.5, y + 0.5, z + 0.5) : 0); continue; }
          if (kind === KIND_WATER) { addWater(p, x, y, z, id, lit ? lampAt(x + 0.5, y + 1, z + 0.5) : 0); continue; }
          const emit = BK_EMIT[id];
          for (let f = 0; f < 6; f++) {
            const nb = pad[p + FACE_OFF[f]];
            if (BK_OPAQUE[nb]) continue;
            if (nb === id && kind === KIND_GLASS) continue;
            const face = FACES[f];
            const aoo = AO_OFF[f];
            for (let k = 0; k < 4; k++) {
              const s1 = BK_OPAQUE[pad[p + aoo[k * 3]]];
              const s2 = BK_OPAQUE[pad[p + aoo[k * 3 + 1]]];
              const cc = BK_OPAQUE[pad[p + aoo[k * 3 + 2]]];
              ao[k] = (s1 && s2) ? 0 : 3 - (s1 + s2 + cc);
            }
            const tile = BK_TILES[id * 6 + f];
            const start = (ao[0] + ao[2] < ao[1] + ao[3]) ? 1 : 0;
            solidBuf.ensure(4);
            for (let j = 0; j < 4; j++) {
              const k = (j + start) & 3;
              const vv = face.v[k];
              const light = emit ? 255 : Math.round(face.shade * AO_CURVE[ao[k]] * 255);
              const bl = emit ? 255 : lit ? lampAt(x + vv[0] + face.n[0] * 0.5, y + vv[1] + face.n[1] * 0.5, z + vv[2] + face.n[2] * 0.5) : 0;
              solidBuf.v((x + vv[0]) * 16, (y + vv[1]) * 16, (z + vv[2]) * 16, tile, UVS[k][0], UVS[k][1], light, bl);
            }
          }
        }
      }
    }
    return {
      solid: solidBuf.take(), solidQuads: solidBuf.n >> 2,
      water: waterBuf.take(), waterQuads: waterBuf.n >> 2,
    };
  }

  function addPlant(x, y, z, id, B) {
    const tile = BK_TILES[id * 6];
    const X = x * 16, Y = y * 16, Z = z * 16, a = 2, b = 14, L = 235;
    const planes = [[X + a, Z + a, X + b, Z + b], [X + a, Z + b, X + b, Z + a]];
    solidBuf.ensure(16);
    for (const [x1, z1, x2, z2] of planes) {
      solidBuf.v(x1, Y, z1, tile, 0, 16, L, B); solidBuf.v(x2, Y, z2, tile, 16, 16, L, B);
      solidBuf.v(x2, Y + 16, z2, tile, 16, 0, L, B); solidBuf.v(x1, Y + 16, z1, tile, 0, 0, L, B);
      solidBuf.v(x2, Y, z2, tile, 16, 16, L, B); solidBuf.v(x1, Y, z1, tile, 0, 16, L, B);
      solidBuf.v(x1, Y + 16, z1, tile, 0, 0, L, B); solidBuf.v(x2, Y + 16, z2, tile, 16, 0, L, B);
    }
  }

  function addWater(p, x, y, z, id, B) {
    const above = pad[p + PA];
    const topH = BK_KIND[above] === KIND_WATER ? 16 : 14;
    const tile = BK_TILES[id * 6];
    for (let f = 0; f < 6; f++) {
      const nb = pad[p + FACE_OFF[f]];
      if (BK_KIND[nb] === KIND_WATER || BK_OPAQUE[nb]) continue;
      const face = FACES[f];
      const light = Math.round(face.shade * 255);
      waterBuf.ensure(4);
      for (let k = 0; k < 4; k++) {
        const vv = face.v[k];
        const vy = vv[1] ? topH : 0;
        let tv = UVS[k][1];
        if (f !== 2 && f !== 3 && vv[1]) tv = 16 - topH;
        waterBuf.v((x + vv[0]) * 16, y * 16 + vy, (z + vv[2]) * 16, tile, UVS[k][0], tv, light, B);
      }
    }
  }

  return { build, FACES, UVS };
})();
