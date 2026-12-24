'use strict';
// Raksasa malam (Zombi, Jeli, Labu Terbang), peluru bintang dan zarah kecil.
// Semua reka bentuk sendiri: kotak-kotak ringkas yang comel, bukan menakutkan.

const MOB_TYPES = {
  zombie: { name: 'Zombi', hp: 10, hw: 0.3, h: 1.8, speed: 2.3, damage: 2, fly: false },
  jeli: { name: 'Jeli', hp: 6, hw: 0.42, h: 0.85, speed: 3.0, damage: 1, fly: false },
  labu: { name: 'Labu Terbang', hp: 4, hw: 0.35, h: 0.7, speed: 2.0, damage: 1, fly: true },
  bat: { name: 'Kelawar', hp: 3, hw: 0.25, h: 0.45, speed: 4.2, damage: 1, fly: true },
  crab: { name: 'Ketam Gergasi', hp: 8, hw: 0.5, h: 0.6, speed: 2.6, damage: 2, fly: false },
  robot: { name: 'Robot Rosak', hp: 12, hw: 0.32, h: 1.6, speed: 2.0, damage: 2, fly: false },
  giant: { name: 'Gergasi Batu', hp: 36, hw: 0.65, h: 2.8, speed: 1.5, damage: 3, fly: false, heavy: true },
  snowling: { name: 'Salji Kecil', hp: 5, hw: 0.32, h: 1.05, speed: 2.4, damage: 1, fly: false },
  bee: { name: 'Lebah Gergasi', hp: 4, hw: 0.3, h: 0.5, speed: 3.6, damage: 1, fly: true },
  cactusmob: { name: 'Kaktus Berjalan', hp: 10, hw: 0.35, h: 1.7, speed: 1.8, damage: 2, fly: false },
  dragon: { name: 'Naga Kecil', hp: 14, hw: 0.5, h: 0.9, speed: 3.0, damage: 2, fly: true },
  storm: { name: 'Raja Ribut Salji', hp: 150, hw: 1.0, h: 4.6, speed: 1.8, damage: 4, fly: false, heavy: true, boss: true },
};
const NIGHT_MIX = [['zombie', 0.3], ['jeli', 0.12], ['labu', 0.06], ['bat', 0.1], ['crab', 0.1], ['robot', 0.08],
  ['bee', 0.1], ['dragon', 0.06], ['cactusmob', 0.05], ['snowling', 0.03]];
function pickNightType() {
  let r = Math.random();
  for (const [t, w] of NIGHT_MIX) { if ((r -= w) <= 0) return t; }
  return 'zombie';
}
const MOB_REACH = 3.6;

function tileUV(t) {
  const c = t % 16, r = Math.floor(t / 16), e = 0.5 / 256;
  return [c / 16 + e, r / 16 + e, (c + 1) / 16 - e, (r + 1) / 16 - e];
}

// Penimbal bucu untuk makhluk: [x,y,z, u,v, teduhan, kilat] x 4 bucu setiap segi empat
class EntBuf {
  constructor() { this.data = new Float32Array(28 * 2048); this.quads = 0; }
  reset() { this.quads = 0; }
  ensure(n) {
    if ((this.quads + n) * 28 > this.data.length) {
      const d = new Float32Array(Math.max(this.data.length * 2, (this.quads + n) * 28));
      d.set(this.data);
      this.data = d;
    }
  }
  quad(a, b, c, d, uv, shade, flash) {
    this.ensure(1);
    const o = this.quads * 28, D = this.data;
    const put = (i, p, u, v) => { const k = o + i * 7; D[k] = p[0]; D[k + 1] = p[1]; D[k + 2] = p[2]; D[k + 3] = u; D[k + 4] = v; D[k + 5] = shade; D[k + 6] = flash; };
    put(0, a, uv[0], uv[3]); put(1, b, uv[2], uv[3]); put(2, c, uv[2], uv[1]); put(3, d, uv[0], uv[1]);
    this.quads++;
  }
}

// Kotak berputar: origin = titik pangsi (relatif kamera), yaw = putaran badan, pitch = hayunan anggota
// tiles: [+x, -x, +y, -y, +z(depan), -z]
const BOX_SHADE = [0.8, 0.8, 1.0, 0.55, 0.92, 0.7];
function drawBox(buf, origin, yaw, pitch, x0, x1, y0, y1, z0, z1, tiles, flash, bright) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const T = (x, y, z) => {
    const y2 = y * cp - z * sp, z2 = y * sp + z * cp;          // putar pada paksi x
    return [origin[0] + x * cy + z2 * sy, origin[1] + y2, origin[2] - x * sy + z2 * cy]; // putar pada paksi y
  };
  const P = [T(x0, y0, z0), T(x1, y0, z0), T(x1, y1, z0), T(x0, y1, z0), T(x0, y0, z1), T(x1, y0, z1), T(x1, y1, z1), T(x0, y1, z1)];
  const F = [[5, 1, 2, 6], [0, 4, 7, 3], [7, 6, 2, 3], [0, 1, 5, 4], [4, 5, 6, 7], [1, 0, 3, 2]];
  for (let f = 0; f < 6; f++) {
    const q = F[f];
    buf.quad(P[q[0]], P[q[1]], P[q[2]], P[q[3]], tileUV(tiles[f]), bright ? 2 : BOX_SHADE[f], flash);
  }
}

// ---------- Perlanggaran kotak dengan dunia ----------
function boxHitsWorld(world, x, y, z, hw, h) {
  const x0 = Math.floor(x - hw), x1 = Math.floor(x + hw - 1e-6);
  const y0 = Math.floor(y), y1 = Math.floor(y + h - 1e-6);
  const z0 = Math.floor(z - hw), z1 = Math.floor(z + hw - 1e-6);
  for (let by = y0; by <= y1; by++) for (let bz = z0; bz <= z1; bz++) for (let bx = x0; bx <= x1; bx++) {
    if (BK_SOLID[world.get(bx, by, bz)]) return true;
  }
  return false;
}
function moveBox(e, world, axis, d, hw, h) {
  if (d === 0) return false;
  const EPS = 1e-3;
  let nx = e.x, ny = e.y, nz = e.z;
  if (axis === 0) nx += d; else if (axis === 1) ny += d; else nz += d;
  const x0 = Math.floor(nx - hw), x1 = Math.floor(nx + hw - 1e-6);
  const y0 = Math.floor(ny), y1 = Math.floor(ny + h - 1e-6);
  const z0 = Math.floor(nz - hw), z1 = Math.floor(nz + hw - 1e-6);
  let hit = false;
  for (let by = y0; by <= y1; by++) for (let bz = z0; bz <= z1; bz++) for (let bx = x0; bx <= x1; bx++) {
    if (!BK_SOLID[world.get(bx, by, bz)]) continue;
    if (axis === 0) {
      if (d > 0 && bx >= e.x + hw - EPS) { nx = Math.min(nx, bx - hw - EPS); hit = true; }
      else if (d < 0 && bx + 1 <= e.x - hw + EPS) { nx = Math.max(nx, bx + 1 + hw + EPS); hit = true; }
    } else if (axis === 1) {
      if (d > 0 && by >= e.y + h - EPS) { ny = Math.min(ny, by - h - EPS); hit = true; }
      else if (d < 0 && by + 1 <= e.y + EPS) { ny = Math.max(ny, by + 1); hit = true; }
    } else {
      if (d > 0 && bz >= e.z + hw - EPS) { nz = Math.min(nz, bz - hw - EPS); hit = true; }
      else if (d < 0 && bz + 1 <= e.z - hw + EPS) { nz = Math.max(nz, bz + 1 + hw + EPS); hit = true; }
    }
  }
  e.x = nx; e.y = ny; e.z = nz;
  return hit;
}

const Mobs = {
  list: [], shots: [], parts: [],
  buf: new EntBuf(),
  spawnT: 3,

  eshots: [],
  clear() { this.list = []; this.shots = []; this.parts = []; this.eshots = []; },

  nearLamp(world, x, y, z, r) {
    const cx = x >> 4, cz = z >> 4, r2 = r * r;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const c = world.getChunk(cx + dx, cz + dz);
      if (!c || !c.lights || !c.lights.size) continue;
      for (const i of c.lights) {
        const lx = c.cx * 16 + (i & 15) - x, ly = (i >> 8) - y, lz = c.cz * 16 + ((i >> 4) & 15) - z;
        if (lx * lx + ly * ly + lz * lz < r2) return true;
      }
    }
    return false;
  },

  makeMob(type, x, y, z, raid) {
    const T = MOB_TYPES[type];
    const m = {
      type, x, y, z, vx: 0, vy: 0, vz: 0, yaw: Math.random() * 6.28, hp: T.hp, hurt: 0, stun: 0, atk: 1,
      anim: Math.random() * 10, hop: Math.random(), wt: 0, wx: 0, wz: 0, onGround: false, dead: false, raid: !!raid,
    };
    this.list.push(m);
    return m;
  },

  // cari tempat lapang di permukaan tanah berhampiran (x,z)
  groundSpot(world, x, z) {
    x = Math.floor(x); z = Math.floor(z);
    if (!world.isLoaded(x, z)) return null;
    const top = world.topSolid(x, z);
    if (top + 4 >= WH || BK_KIND[world.get(x, top, z)] !== KIND_CUBE) return null;
    if (world.get(x, top + 1, z) || world.get(x, top + 2, z)) return null;
    return [x + 0.5, top + 1, z + 0.5];
  },

  trySpawn(world, p) {
    for (let tries = 0; tries < 8; tries++) {
      const a = Math.random() * Math.PI * 2, d = 16 + Math.random() * 18;
      const x = Math.floor(p.x + Math.cos(a) * d), z = Math.floor(p.z + Math.sin(a) * d);
      if (!world.isLoaded(x, z)) continue;
      const top = world.topSolid(x, z);
      if (top + 4 >= WH || BK_KIND[world.get(x, top, z)] !== KIND_CUBE) continue;
      if (world.get(x, top + 1, z) || world.get(x, top + 2, z)) continue;
      if (this.nearLamp(world, x, top + 1, z, 9)) continue;
      let type = pickNightType();
      if (world.type !== 'flat') {
        world.terrain.column(x, z);
        const bio = world.terrain.lastBiome;
        if (bio === BIOME_DESERT && Math.random() < 0.5) type = 'cactusmob';
        else if (bio === BIOME_SNOW && Math.random() < 0.5) type = 'snowling';
      }
      this.makeMob(type, x + 0.5, top + 1 + (MOB_TYPES[type].fly ? 2 : 0), z + 0.5, false);
      return true;
    }
    return false;
  },

  // dipanggil setiap bingkai semasa bermain
  update(dt, game) {
    const p = game.player, w = game.world, env = game.envNow;
    const enabled = game.settings.monsters !== false;
    if (!enabled && this.list.length) { for (const m of this.list) { this.poof(m); m.dead = true; } this.list = []; }
    Raid.update(dt, game);
    WinterStorm.update(dt, game);
    if (enabled && env.night > 0.65 && !Raid.active) {
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        this.spawnT = 2 + Math.random() * 2.5;
        if (this.list.length < (game.coarse ? 5 : 7)) this.trySpawn(w, p);
      }
    }
    const morning = env.day > 0.55;
    for (const m of this.list) this.updateMob(m, dt, w, p, game, morning);
    // tolak-menolak supaya raksasa tidak bertindih
    const L = this.list;
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j], dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz;
      if (d2 > 0.0001 && d2 < 0.5 && Math.abs(a.y - b.y) < 1.5) {
        const d = Math.sqrt(d2), push = (0.71 - d) * 0.5 / d;
        a.vx -= dx * push * 4; a.vz -= dz * push * 4; b.vx += dx * push * 4; b.vz += dz * push * 4;
      }
    }
    this.list = L.filter(m => !m.dead);
    this.updateShots(dt, game);
    this.updateEShots(dt, game);
    this.updateParts(dt, w);
  },

  updateMob(m, dt, w, p, game, morning) {
    const T = MOB_TYPES[m.type];
    if (!w.isLoaded(m.x, m.z)) { m.dead = true; return; }
    if (morning && !m.raid && !m.boss && !m.summoned && Math.random() < dt * 0.6) { this.poof(m); m.dead = true; return; }
    m.hurt = Math.max(0, m.hurt - dt); m.stun = Math.max(0, m.stun - dt); m.atk -= dt; m.anim += dt;
    if (m.burnT > 0) {
      m.burnT -= dt; m.burnTick = (m.burnTick || 0) - dt;
      if (m.burnTick <= 0) { m.burnTick = 0.7; m.hp -= 1; m.hurt = 0.15; if (m.hp <= 0) { this.kill(m, game); return; } }
      if (Math.random() < dt * 14) this.parts.push({ x: m.x + (Math.random() - 0.5) * T.hw * 2, y: m.y + Math.random() * T.h, z: m.z + (Math.random() - 0.5) * T.hw * 2, vx: 0, vy: 1.6, vz: 0, life: 0.4, tile: TILE.fireball, s: 0.07, glow: true });
    }
    if (m.freezeT > 0) {
      m.freezeT -= dt;
      if (Math.random() < dt * 6) this.parts.push({ x: m.x + (Math.random() - 0.5) * T.hw * 2, y: m.y + Math.random() * T.h, z: m.z + (Math.random() - 0.5) * T.hw * 2, vx: 0, vy: -0.5, vz: 0, life: 0.5, tile: TILE.ice_shard, s: 0.05, glow: true });
    }
    const dx = p.x - m.x, dz = p.z - m.z, dist = Math.hypot(dx, dz);
    if (dist > (m.raid || m.boss ? 140 : 80)) { m.dead = true; return; }
    const chase = (m.raid || m.boss ? dist < 120 : dist < 26) && !game.fainted;
    const spd = T.speed * (m.freezeT > 0 ? 0.35 : 1) * (m.enraged ? 1.35 : 1);
    if (m.type === 'storm' && !game.fainted) this.stormBrain(m, dt, w, p, dist);
    let tx = 0, tz = 0;
    if (chase && dist > 0.7) { tx = dx / dist; tz = dz / dist; }
    else {
      m.wt -= dt;
      if (m.wt <= 0) { m.wt = 2 + Math.random() * 3; const a = Math.random() * 6.28; const go = Math.random() < 0.7; m.wx = go ? Math.cos(a) : 0; m.wz = go ? Math.sin(a) : 0; }
      tx = m.wx * 0.4; tz = m.wz * 0.4;
    }
    const k = m.stun > 0 ? 0 : Math.min(1, dt * 8);
    if (T.fly) {
      if (m.type === 'bat' || m.type === 'bee') { tx += Math.sin(m.anim * 4.3) * 0.6; tz += Math.cos(m.anim * 3.7) * 0.6; }
      let hoverY = m.type === 'bat' || m.type === 'bee' ? 1.2 : 1.5;
      if (m.type === 'dragon' && chase && dist > 0.1) {
        // naga menjaga jarak dan menembak bola api
        const keep = dist < 6 ? -1 : dist > 9 ? 1 : 0, side = Math.sin(m.anim * 0.7) * 0.5;
        tx = dx / dist * keep - dz / dist * side; tz = dz / dist * keep + dx / dist * side;
        hoverY = 3;
        m.shootT = (m.shootT === undefined ? 2 : m.shootT) - dt;
        if (m.shootT <= 0 && dist < 18) { m.shootT = 2.8; this.enemyShoot(m, p, 'fire', 11, 2, 0); }
      }
      const ty = (chase ? p.y + hoverY : m.y) - m.y + Math.sin(m.anim * 2) * 0.6;
      m.vx += (tx * spd - m.vx) * Math.min(1, dt * 3);
      m.vz += (tz * spd - m.vz) * Math.min(1, dt * 3);
      m.vy += (Math.max(-2, Math.min(2, ty)) - m.vy) * Math.min(1, dt * 3);
    } else if (m.type === 'jeli') {
      if (m.onGround && m.stun <= 0) {
        m.vx *= Math.max(0, 1 - dt * 10); m.vz *= Math.max(0, 1 - dt * 10);
        m.hop -= dt;
        if (m.hop <= 0) { m.hop = 0.8 + Math.random() * 0.7; m.vy = 6.8; m.vx = tx * spd; m.vz = tz * spd; }
      }
      m.vy -= GRAVITY * dt;
    } else {
      m.vx += (tx * spd - m.vx) * (m.onGround ? k : k * 0.3);
      m.vz += (tz * spd - m.vz) * (m.onGround ? k : k * 0.3);
      m.vy -= GRAVITY * dt;
    }
    if (BK_KIND[w.get(Math.floor(m.x), Math.floor(m.y + 0.3), Math.floor(m.z))] === KIND_WATER) m.vy = Math.min(m.vy + 30 * dt, 2.5);
    if (m.vy < -40) m.vy = -40;
    // gerak dengan perlanggaran
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(m.vx), Math.abs(m.vy), Math.abs(m.vz)) * dt / 0.4));
    const sdt = dt / steps;
    let hitH = false;
    m.onGround = false;
    for (let s = 0; s < steps; s++) {
      if (moveBox(m, w, 1, m.vy * sdt, T.hw, T.h)) { if (m.vy < 0) m.onGround = true; m.vy = 0; }
      if (moveBox(m, w, 0, m.vx * sdt, T.hw, T.h)) hitH = true;
      if (moveBox(m, w, 2, m.vz * sdt, T.hw, T.h)) hitH = true;
    }
    // zombi melompat jika terhalang satu blok
    if (hitH && m.onGround && !T.fly && m.type !== 'jeli' && (tx || tz)) {
      if (!boxHitsWorld(w, m.x + tx * 0.5, m.y + 1.05, m.z + tz * 0.5, T.hw, T.h)) m.vy = JUMP_V;
    }
    if (m.y < -10) { m.dead = true; return; }
    // arah muka
    const want = chase ? Math.atan2(dx, dz) : (Math.hypot(m.vx, m.vz) > 0.3 ? Math.atan2(m.vx, m.vz) : m.yaw);
    let dy = want - m.yaw;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    m.yaw += dy * Math.min(1, dt * 8);
    // serang pemain
    const reach = T.hw + P_HALF + 0.35;
    if (m.atk <= 0 && dist < reach && m.y < p.y + P_HEIGHT && m.y + T.h > p.y - 0.2) {
      m.atk = m.boss ? 1.8 : 1.0;
      game.hurtPlayer(T.damage, m);
      if (m.boss) { this.burst(p.x, p.y + 0.2, p.z, TILE.ice_shard, 14, 6); Sound.play('thunder'); }
    }
  },

  // Raja Ribut Salji: lontar serpihan ais & panggil Salji Kecil
  stormBrain(m, dt, w, p, dist) {
    const T = MOB_TYPES.storm;
    if (!m.enraged && m.hp < T.hp * 0.5) { m.enraged = true; UI.toast(t('stormAngry'), 3000); Sound.play('roar'); }
    m.shardT = (m.shardT === undefined ? 3 : m.shardT) - dt;
    m.summonT = (m.summonT === undefined ? 8 : m.summonT) - dt;
    if (m.shardT <= 0 && dist < 30) {
      m.shardT = m.enraged ? 1.6 : 2.6;
      const n = m.enraged ? 3 : 1;
      for (let i = 0; i < n; i++) this.enemyShoot(m, p, 'ice', 14, 2, (i - (n - 1) / 2) * 0.22);
    }
    if (m.summonT <= 0) {
      m.summonT = 14;
      const alive = this.list.filter(s => s.summoned && !s.dead).length;
      for (let i = alive; i < Math.min(4, alive + 2); i++) {
        const a = Math.random() * 6.28;
        const spot = this.groundSpot(w, m.x + Math.cos(a) * 3, m.z + Math.sin(a) * 3);
        if (spot) { const sm = this.makeMob('snowling', spot[0], spot[1], spot[2], m.raid); sm.summoned = true; }
      }
    }
  },

  enemyShoot(m, p, kind, speed, dmg, ang) {
    const T = MOB_TYPES[m.type];
    const sx = m.x, sy = m.y + T.h * 0.75, sz = m.z;
    let dx = p.x - sx, dy = p.y + 1.2 - sy, dz = p.z - sz;
    const l = Math.hypot(dx, dy, dz) || 1;
    dx /= l; dy /= l; dz /= l;
    if (ang) { const c = Math.cos(ang), sn = Math.sin(ang), nx = dx * c - dz * sn, nz = dx * sn + dz * c; dx = nx; dz = nz; }
    this.eshots.push({ kind, x: sx + dx * T.hw, y: sy, z: sz + dz * T.hw, vx: dx * speed, vy: dy * speed, vz: dz * speed, life: 4, dmg, spin: 0 });
    Sound.play(kind === 'fire' ? 'fire' : 'zap');
  },

  updateEShots(dt, game) {
    const p = game.player, w = game.world;
    for (const s of this.eshots) {
      s.life -= dt; s.spin += dt * 8;
      for (let k = 0; k < 3 && s.life > 0; k++) {
        const px = s.x, pz = s.z;
        s.x += s.vx * dt / 3; s.y += s.vy * dt / 3; s.z += s.vz * dt / 3;
        const tile = s.kind === 'fire' ? TILE.fireball : TILE.ice_shard;
        if (BK_SOLID[w.get(Math.floor(s.x), Math.floor(s.y), Math.floor(s.z))]) { s.life = 0; this.burst(s.x, s.y, s.z, tile, 6, 3); break; }
        if (!game.fainted && Math.abs(s.x - p.x) < P_HALF + 0.25 && Math.abs(s.z - p.z) < P_HALF + 0.25 && s.y > p.y - 0.2 && s.y < p.y + P_HEIGHT + 0.2) {
          s.life = 0;
          this.burst(s.x, s.y, s.z, tile, 8, 3);
          game.hurtPlayer(s.dmg, { x: px - s.vx * 0.2, z: pz - s.vz * 0.2 });
          break;
        }
      }
      if (s.life > 0 && Math.random() < 0.5) this.parts.push({ x: s.x, y: s.y, z: s.z, vx: 0, vy: 0.3, vz: 0, life: 0.25, tile: s.kind === 'fire' ? TILE.fireball : TILE.ice_shard, s: 0.06, glow: true });
    }
    this.eshots = this.eshots.filter(s => s.life > 0);
  },

  // Raksasa yang ditunjuk oleh sinar (untuk menyerang)
  pick(ox, oy, oz, dx, dy, dz, maxD) {
    let best = null, bestT = maxD;
    for (const m of this.list) {
      const T = MOB_TYPES[m.type], e = 0.15;
      const mn = [m.x - T.hw - e, m.y - e, m.z - T.hw - e], mx = [m.x + T.hw + e, m.y + T.h + e, m.z + T.hw + e];
      const o = [ox, oy, oz], d = [dx, dy, dz];
      let t0 = 0, t1 = bestT, ok = true;
      for (let a = 0; a < 3 && ok; a++) {
        if (Math.abs(d[a]) < 1e-9) { if (o[a] < mn[a] || o[a] > mx[a]) ok = false; continue; }
        let ta = (mn[a] - o[a]) / d[a], tb = (mx[a] - o[a]) / d[a];
        if (ta > tb) { const t = ta; ta = tb; tb = t; }
        t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
        if (t0 > t1) ok = false;
      }
      if (ok && t0 < bestT) { bestT = t0; best = m; }
    }
    return best ? { mob: best, t: bestT } : null;
  },

  hit(m, dmg, kx, kz, game) {
    const T = MOB_TYPES[m.type];
    m.hp -= dmg;
    m.hurt = 0.3; m.stun = 0.35;
    const l = Math.hypot(kx, kz) || 1, kb = T.heavy ? 1.5 : 6.5;
    m.vx = kx / l * kb; m.vz = kz / l * kb;
    if (!T.fly && !T.heavy) m.vy = 4.5;
    Sound.play('hit');
    if (m.boss) UI.updateBoss(m);
    if (m.hp <= 0) this.kill(m, game);
  },

  kill(m, game) {
    if (m.dead) return;
    m.dead = true;
    this.poof(m);
    if (m.boss) { for (let i = 0; i < 4; i++) this.poof(m); }
    Sound.play('pop');
    game.kills++;
    UI.updateNight(game);
  },

  poof(m) {
    const T = MOB_TYPES[m.type];
    const tile = { zombie: TILE.zombie_skin, jeli: TILE.jeli_side, labu: TILE.pumpkin_side, bat: TILE.bat_body,
      crab: TILE.crab_shell, robot: TILE.robot_body, giant: TILE.giant_body, snowling: TILE.snowling_body, bee: TILE.bee_body,
      cactusmob: TILE.cactus_side, dragon: TILE.dragon_body, storm: TILE.boss_ice }[m.type] || TILE.snow;
    this.burst(m.x, m.y + T.h / 2, m.z, tile, 14, 5);
    this.burst(m.x, m.y + T.h / 2, m.z, TILE.snow, 8, 3);
  },

  burst(x, y, z, tile, n, speed) {
    for (let i = 0; i < n; i++) {
      this.parts.push({ x, y, z, vx: (Math.random() - 0.5) * speed, vy: Math.random() * speed * 0.8 + 1, vz: (Math.random() - 0.5) * speed, life: 0.45 + Math.random() * 0.4, tile, s: 0.08 + Math.random() * 0.07 });
    }
    if (this.parts.length > 400) this.parts.splice(0, this.parts.length - 400);
  },

  // gelombang kejutan tukul: cederakan & tolak semua raksasa dalam jejari r (kecuali 'skip')
  shockwave(game, x, y, z, r, dmg, skip) {
    for (let i = 0; i < 18; i++) {
      const a = i / 18 * Math.PI * 2;
      this.parts.push({ x: x + Math.cos(a) * 0.6, y: y + 0.2, z: z + Math.sin(a) * 0.6, vx: Math.cos(a) * r * 2.2, vy: 1.2, vz: Math.sin(a) * r * 2.2, life: 0.4, tile: TILE.star_proj, s: 0.1, glow: true });
    }
    Sound.play('boom');
    for (const m of this.list) {
      if (m === skip || m.dead) continue;
      const dx = m.x - x, dz = m.z - z;
      if (dx * dx + dz * dz > r * r || Math.abs(m.y - y) > 3) continue;
      this.hit(m, dmg, dx || 0.01, dz, game);
    }
  },

  shoot(game, dmg) {
    const p = game.player, d = p.lookDir();
    this.shots.push({ x: p.x + d[0] * 0.5, y: p.eyeY() - 0.15 + d[1] * 0.5, z: p.z + d[2] * 0.5, vx: d[0] * 24, vy: d[1] * 24, vz: d[2] * 24, life: 1.2, dmg, spin: 0 });
    Sound.play('zap');
  },

  shootArrow(game, dmg) {
    const p = game.player, d = p.lookDir();
    const tile = TILE['color' + Math.floor(Math.random() * 9)];
    this.shots.push({ kind: 'arrow', x: p.x + d[0] * 0.5, y: p.eyeY() - 0.1 + d[1] * 0.5, z: p.z + d[2] * 0.5, vx: d[0] * 30, vy: d[1] * 30 + 1, vz: d[2] * 30, life: 2, dmg, spin: 0, tile });
    Sound.play('shoot');
  },

  throwBoomerang(game, dmg) {
    const p = game.player, d = p.lookDir();
    this.shots.push({ kind: 'boomerang', x: p.x + d[0] * 0.6, y: p.eyeY() - 0.2 + d[1] * 0.6, z: p.z + d[2] * 0.6,
      vx: d[0] * 20, vy: d[1] * 20, vz: d[2] * 20, life: 0.6, dmg, spin: 0, back: false, hits: new Set() });
    game.boomOut = true;
    Sound.play('throw');
  },

  throwTrident(game, dmg) {
    const p = game.player, d = p.lookDir();
    this.shots.push({ kind: 'trident', x: p.x + d[0] * 0.6, y: p.eyeY() - 0.2 + d[1] * 0.6, z: p.z + d[2] * 0.6,
      vx: d[0] * 26, vy: d[1] * 26 + 1, vz: d[2] * 26, life: 0.9, dmg, spin: 0, back: false, hits: new Set() });
    game.tridentOut = true;
    Sound.play('throw');
  },

  updateShots(dt, game) {
    const w = game.world;
    for (const s of this.shots) {
      if (s.kind === 'trident' || s.kind === 'boomerang') { this.updateTrident(s, dt, game); continue; }
      s.life -= dt; s.spin += dt * 10;
      for (let k = 0; k < 4 && s.life > 0; k++) {
        if (s.kind === 'arrow') s.vy -= 12 * dt / 4;
        s.x += s.vx * dt / 4; s.y += s.vy * dt / 4; s.z += s.vz * dt / 4;
        if (BK_SOLID[w.get(Math.floor(s.x), Math.floor(s.y), Math.floor(s.z))]) { s.life = 0; this.burst(s.x, s.y, s.z, TILE.star_proj, 6, 3); break; }
        for (const m of this.list) {
          const T = MOB_TYPES[m.type];
          if (Math.abs(s.x - m.x) < T.hw + 0.2 && Math.abs(s.z - m.z) < T.hw + 0.2 && s.y > m.y - 0.2 && s.y < m.y + T.h + 0.2) {
            this.hit(m, s.dmg, s.vx, s.vz, game);
            if (!m.dead && s.burn && m.type !== 'dragon') m.burnT = s.burn;
            if (!m.dead && s.freeze && !MOB_TYPES[m.type].boss && m.type !== 'snowling') m.freezeT = s.freeze;
            if (s.rb && typeof RobotBuild !== 'undefined') RobotBuild.superE = Math.min(100, RobotBuild.superE + 4);
            this.burst(s.x, s.y, s.z, s.tile || TILE.star_proj, 6, 3);
            s.life = 0;
            break;
          }
        }
      }
      if (s.life > 0 && Math.random() < 0.5) this.parts.push({ x: s.x, y: s.y, z: s.z, vx: 0, vy: 0.5, vz: 0, life: 0.25, tile: s.tile || TILE.star_proj, s: 0.06, glow: true });
    }
    this.shots = this.shots.filter(s => s.life > 0);
    this.list = this.list.filter(m => !m.dead);
  },

  updateTrident(s, dt, game) {
    const p = game.player, w = game.world;
    if (s.back) {
      const dx = p.x - s.x, dy = p.eyeY() - 0.4 - s.y, dz = p.z - s.z, d = Math.hypot(dx, dy, dz);
      s.bt = (s.bt || 0) + dt;
      if (d < 1.2 || s.bt > 3) { s.life = 0; if (s.kind === 'boomerang') game.boomOut = false; else game.tridentOut = false; Sound.play('click'); return; }
      const sp = 30, step = Math.min(d, sp * dt) / 4;
      s.vx = dx / d * sp; s.vy = dy / d * sp; s.vz = dz / d * sp;
      s.spin += dt * 18;
      for (let k = 0; k < 4; k++) {
        s.x += dx / d * step; s.y += dy / d * step; s.z += dz / d * step;
        if (s.kind !== 'boomerang') continue;
        for (const m of this.list) {
          if (s.hits.has(m)) continue;
          const T = MOB_TYPES[m.type];
          if (Math.abs(s.x - m.x) < T.hw + 0.5 && Math.abs(s.z - m.z) < T.hw + 0.5 && s.y > m.y - 0.5 && s.y < m.y + T.h + 0.5) {
            s.hits.add(m); this.hit(m, s.dmg, -s.vx, -s.vz, game);
          }
        }
      }
      return;
    }
    s.life -= dt;
    s.spin += dt * 18;
    if (s.life <= 0) { s.back = true; s.life = 1; if (s.kind === 'boomerang') s.hits = new Set(); return; }
    for (let k = 0; k < 4 && !s.back; k++) {
      if (s.kind !== 'boomerang') s.vy -= 6 * dt / 4;
      s.x += s.vx * dt / 4; s.y += s.vy * dt / 4; s.z += s.vz * dt / 4;
      if (BK_SOLID[w.get(Math.floor(s.x), Math.floor(s.y), Math.floor(s.z))]) { s.back = true; s.life = 1; if (s.kind === 'boomerang') s.hits = new Set(); this.burst(s.x, s.y, s.z, TILE.armor_metal, 5, 2); break; }
      for (const m of this.list) {
        if (s.hits.has(m)) continue;
        const T = MOB_TYPES[m.type];
        const pad = s.kind === 'boomerang' ? 0.5 : 0.3;
        if (Math.abs(s.x - m.x) < T.hw + pad && Math.abs(s.z - m.z) < T.hw + pad && s.y > m.y - pad && s.y < m.y + T.h + pad) {
          s.hits.add(m);
          this.hit(m, s.dmg, s.vx, s.vz, game);
          this.burst(s.x, s.y, s.z, TILE.star_proj, 6, 3);
        }
      }
    }
  },

  updateParts(dt, w) {
    for (const q of this.parts) {
      q.life -= dt;
      if (!q.glow) q.vy -= 18 * dt;
      const nx = q.x + q.vx * dt, ny = q.y + q.vy * dt, nz = q.z + q.vz * dt;
      if (BK_SOLID[w.get(Math.floor(nx), Math.floor(ny), Math.floor(nz))]) { q.vx *= 0.3; q.vz *= 0.3; q.vy = 0; }
      else { q.x = nx; q.y = ny; q.z = nz; }
    }
    this.parts = this.parts.filter(q => q.life > 0);
  },

  // Bina bucu untuk semua makhluk (relatif kepada kamera)
  build(cam) {
    const buf = this.buf;
    buf.reset();
    const rel = (x, y, z) => [x - cam.x, y - cam.y, z - cam.z];
    for (const m of this.list) {
      const fl = m.hurt > 0 ? 1 : m.freezeT > 0 ? 2 : 0;
      if (m.type === 'zombie') {
        const s = 0.9, base = rel(m.x, m.y, m.z);
        const walk = Math.min(1, Math.hypot(m.vx, m.vz) / 2) * Math.sin(m.anim * 7) * 0.7;
        const at = (lx, ly) => [base[0] + (lx * Math.cos(m.yaw)) * 1, base[1] + ly, base[2] - lx * Math.sin(m.yaw)];
        const L = TILE.zombie_pants, SK = TILE.zombie_skin, SH = TILE.zombie_shirt;
        drawBox(buf, at(-0.125 * s, 0.75 * s), m.yaw, walk, -0.125 * s, 0.125 * s, -0.75 * s, 0, -0.125 * s, 0.125 * s, [L, L, L, L, L, L], fl);
        drawBox(buf, at(0.125 * s, 0.75 * s), m.yaw, -walk, -0.125 * s, 0.125 * s, -0.75 * s, 0, -0.125 * s, 0.125 * s, [L, L, L, L, L, L], fl);
        drawBox(buf, base, m.yaw, 0, -0.25 * s, 0.25 * s, 0.75 * s, 1.5 * s, -0.125 * s, 0.125 * s, [SH, SH, SH, SH, SH, SH], fl);
        const arm = -1.45 + Math.sin(m.anim * 3) * 0.08;
        drawBox(buf, at(-0.375 * s, 1.45 * s), m.yaw, arm, -0.125 * s, 0.125 * s, -0.75 * s, 0, -0.125 * s, 0.125 * s, [SK, SK, SK, SK, SK, SK], fl);
        drawBox(buf, at(0.375 * s, 1.45 * s), m.yaw, arm, -0.125 * s, 0.125 * s, -0.75 * s, 0, -0.125 * s, 0.125 * s, [SK, SK, SK, SK, SK, SK], fl);
        const H = TILE.zombie_head;
        drawBox(buf, base, m.yaw, 0, -0.25 * s, 0.25 * s, 1.5 * s, 2.0 * s, -0.25 * s, 0.25 * s, [H, H, TILE.zombie_hair, SK, TILE.zombie_face, H], fl);
      } else if (m.type === 'jeli') {
        const sq = Math.max(-0.25, Math.min(0.25, m.vy * 0.04));
        const h = 0.85 * (1 + sq), hw = 0.42 / Math.sqrt(1 + sq);
        const S = TILE.jeli_side;
        drawBox(buf, rel(m.x, m.y, m.z), m.yaw, 0, -hw, hw, 0, h, -hw, hw, [S, S, S, S, TILE.jeli_face, S], fl);
      } else if (m.type === 'snowling') {
        const o = rel(m.x, m.y + Math.abs(Math.sin(m.anim * 6)) * 0.06 * Math.min(1, Math.hypot(m.vx, m.vz)), m.z), W = TILE.snowling_body, L = TILE.log_side;
        drawBox(buf, o, m.yaw, 0, -0.32, 0.32, 0, 0.5, -0.32, 0.32, [W, W, W, W, W, W], fl);
        drawBox(buf, o, m.yaw, 0, -0.25, 0.25, 0.5, 0.82, -0.25, 0.25, [W, W, W, W, W, W], fl);
        drawBox(buf, o, m.yaw, 0, -0.2, 0.2, 0.82, 1.05, -0.2, 0.2, [W, W, W, W, TILE.snowling_face, W], fl);
        const wave = Math.sin(m.anim * 5) * 0.3;
        for (const sx of [-1, 1]) {
          const lx = sx * 0.3;
          drawBox(buf, [o[0] + lx * Math.cos(m.yaw), o[1] + 0.7, o[2] - lx * Math.sin(m.yaw)], m.yaw, -2.2 + wave * sx, -0.03, 0.03, -0.45, 0, -0.03, 0.03, [L, L, L, L, L, L], fl);
        }
      } else if (m.type === 'bee') {
        const o = rel(m.x, m.y + Math.sin(m.anim * 8) * 0.05, m.z), Bb = TILE.bee_body, W = TILE.bee_wing;
        drawBox(buf, o, m.yaw, 0, -0.22, 0.22, 0.05, 0.43, -0.3, 0.2, [Bb, Bb, Bb, Bb, Bb, Bb], fl);
        drawBox(buf, o, m.yaw, 0, -0.18, 0.18, 0.08, 0.4, 0.2, 0.44, [Bb, Bb, Bb, Bb, TILE.bee_face, Bb], fl);
        const f = Math.sin(m.anim * 40) * 0.12;
        drawBox(buf, o, m.yaw, 0, 0.12, 0.5, 0.43 + f, 0.45 + f, -0.15, 0.1, [W, W, W, W, W, W], fl);
        drawBox(buf, o, m.yaw, 0, -0.5, -0.12, 0.43 + f, 0.45 + f, -0.15, 0.1, [W, W, W, W, W, W], fl);
        drawBox(buf, o, m.yaw, 0, -0.03, 0.03, 0.2, 0.26, -0.42, -0.3, Array(6).fill(TILE.color11), fl);
      } else if (m.type === 'cactusmob') {
        const base = rel(m.x, m.y, m.z), Cs = TILE.cactus_side, Ct = TILE.cactus_top;
        const walk = Math.min(1, Math.hypot(m.vx, m.vz) / 1.5) * Math.sin(m.anim * 7) * 0.5;
        const at = (lx, ly) => [base[0] + lx * Math.cos(m.yaw), base[1] + ly, base[2] - lx * Math.sin(m.yaw)];
        drawBox(buf, at(-0.14, 0.35), m.yaw, walk, -0.1, 0.1, -0.35, 0, -0.1, 0.1, [Cs, Cs, Cs, Cs, Cs, Cs], fl);
        drawBox(buf, at(0.14, 0.35), m.yaw, -walk, -0.1, 0.1, -0.35, 0, -0.1, 0.1, [Cs, Cs, Cs, Cs, Cs, Cs], fl);
        drawBox(buf, base, m.yaw, 0, -0.3, 0.3, 0.35, 1.7, -0.3, 0.3, [Cs, Cs, Ct, Ct, TILE.cactus_face, Cs], fl);
        drawBox(buf, at(-0.45, 0.95), m.yaw, 0, -0.15, 0.15, 0, 0.12, -0.1, 0.1, [Cs, Cs, Cs, Cs, Cs, Cs], fl);
        drawBox(buf, at(-0.52, 0.95), m.yaw, 0, -0.08, 0.08, 0, 0.5, -0.1, 0.1, [Cs, Cs, Ct, Ct, Cs, Cs], fl);
        drawBox(buf, at(0.45, 1.1), m.yaw, 0, -0.15, 0.15, 0, 0.12, -0.1, 0.1, [Cs, Cs, Cs, Cs, Cs, Cs], fl);
        drawBox(buf, at(0.52, 1.1), m.yaw, 0, -0.08, 0.08, 0, 0.45, -0.1, 0.1, [Cs, Cs, Ct, Ct, Cs, Cs], fl);
      } else if (m.type === 'dragon') {
        const o = rel(m.x, m.y + Math.sin(m.anim * 3) * 0.08, m.z), D = TILE.dragon_body, BL = TILE.dragon_belly, WG = TILE.dragon_wing;
        drawBox(buf, o, m.yaw, 0, -0.3, 0.3, 0.2, 0.7, -0.5, 0.4, [D, D, D, BL, D, D], fl);
        drawBox(buf, o, m.yaw, 0, -0.24, 0.24, 0.45, 0.9, 0.4, 0.85, [D, D, D, D, TILE.dragon_face, D], fl);
        drawBox(buf, o, m.yaw, 0, -0.18, -0.1, 0.9, 1.08, 0.5, 0.6, Array(6).fill(TILE.snow), fl);
        drawBox(buf, o, m.yaw, 0, 0.1, 0.18, 0.9, 1.08, 0.5, 0.6, Array(6).fill(TILE.snow), fl);
        drawBox(buf, o, m.yaw, 0, -0.1, 0.1, 0.3, 0.5, -1.1, -0.5, [D, D, D, D, D, D], fl);
        const f = Math.sin(m.anim * 9) * 0.3;
        drawBox(buf, o, m.yaw, 0, 0.3, 1.2, 0.6 + f, 0.64 + f, -0.35, 0.25, [WG, WG, WG, WG, WG, WG], fl);
        drawBox(buf, o, m.yaw, 0, -1.2, -0.3, 0.6 + f, 0.64 + f, -0.35, 0.25, [WG, WG, WG, WG, WG, WG], fl);
      } else if (m.type === 'storm') {
        const base = rel(m.x, m.y, m.z), I = TILE.boss_ice, CR = TILE.boss_crown;
        const at = (lx, ly) => [base[0] + lx * Math.cos(m.yaw), base[1] + ly, base[2] - lx * Math.sin(m.yaw)];
        const walk = Math.min(1, Math.hypot(m.vx, m.vz) / 1.5) * Math.sin(m.anim * 3.5) * 0.4;
        drawBox(buf, at(-0.45, 1.6), m.yaw, walk, -0.35, 0.35, -1.6, 0, -0.35, 0.35, [I, I, I, I, I, I], fl);
        drawBox(buf, at(0.45, 1.6), m.yaw, -walk, -0.35, 0.35, -1.6, 0, -0.35, 0.35, [I, I, I, I, I, I], fl);
        drawBox(buf, base, m.yaw, 0, -1.0, 1.0, 1.6, 3.45, -0.55, 0.55, [I, I, I, I, I, I], fl);
        const swing = -walk * 0.8 - (m.atk > 1.3 ? -1.6 : 0);
        drawBox(buf, at(-1.3, 3.3), m.yaw, swing, -0.3, 0.3, -2.0, 0, -0.32, 0.32, [I, I, I, I, I, I], fl);
        drawBox(buf, at(1.3, 3.3), m.yaw, -swing, -0.3, 0.3, -2.0, 0, -0.32, 0.32, [I, I, I, I, I, I], fl);
        for (const sx of [-1, 1]) drawBox(buf, at(sx * 1.0, 3.45), m.yaw, 0, -0.12, 0.12, 0, 0.55, -0.12, 0.12, Array(6).fill(CR), 0, true);
        drawBox(buf, base, m.yaw, 0, -0.6, 0.6, 3.45, 4.6, -0.55, 0.55, [I, I, I, I, TILE.boss_face, I], fl);
        for (let k = -2; k <= 2; k++) drawBox(buf, base, m.yaw, 0, k * 0.24 - 0.07, k * 0.24 + 0.07, 4.6, 4.6 + (k % 2 ? 0.3 : 0.55), -0.07, 0.07, Array(6).fill(CR), 0, true);
      } else if (m.type === 'bat') {
        const o = rel(m.x, m.y + Math.sin(m.anim * 6) * 0.05, m.z), B1 = TILE.bat_body, W = TILE.bat_wing;
        drawBox(buf, o, m.yaw, 0, -0.17, 0.17, 0.05, 0.4, -0.15, 0.15, [B1, B1, B1, B1, TILE.bat_face, B1], fl);
        const f = Math.sin(m.anim * 22) * 0.18;
        drawBox(buf, o, m.yaw, 0, 0.17, 0.62, 0.2 + f, 0.24 + f, -0.12, 0.14, [W, W, W, W, W, W], fl);
        drawBox(buf, o, m.yaw, 0, -0.62, -0.17, 0.2 + f, 0.24 + f, -0.12, 0.14, [W, W, W, W, W, W], fl);
        drawBox(buf, o, m.yaw, 0, -0.15, -0.07, 0.4, 0.5, -0.02, 0.04, [B1, B1, B1, B1, B1, B1], fl);
        drawBox(buf, o, m.yaw, 0, 0.07, 0.15, 0.4, 0.5, -0.02, 0.04, [B1, B1, B1, B1, B1, B1], fl);
      } else if (m.type === 'crab') {
        const o = rel(m.x, m.y, m.z), C = TILE.crab_shell;
        const walk = Math.min(1, Math.hypot(m.vx, m.vz) / 2) * Math.sin(m.anim * 12) * 0.5;
        drawBox(buf, o, m.yaw, 0, -0.5, 0.5, 0.18, 0.6, -0.35, 0.35, [C, C, C, C, TILE.crab_face, C], fl);
        for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) {
          const lz = -0.22 + i * 0.22, lx = sx * 0.55;
          drawBox(buf, [o[0] + lx * Math.cos(m.yaw) + lz * Math.sin(m.yaw), o[1] + 0.3, o[2] - lx * Math.sin(m.yaw) + lz * Math.cos(m.yaw)],
            m.yaw, (i % 2 ? walk : -walk), -0.04, 0.04, -0.3, 0, -0.04, 0.04, [C, C, C, C, C, C], fl);
        }
        const pinch = Math.sin(m.anim * 5) * 0.25;
        for (const sx of [-1, 1]) {
          const lx = sx * 0.32, lz = 0.5;
          drawBox(buf, [o[0] + lx * Math.cos(m.yaw) + lz * Math.sin(m.yaw), o[1] + 0.35, o[2] - lx * Math.sin(m.yaw) + lz * Math.cos(m.yaw)],
            m.yaw, -0.3 + pinch, -0.14, 0.14, -0.12, 0.14, -0.1, 0.3, [C, C, C, C, C, C], fl);
        }
      } else if (m.type === 'robot') {
        const base = rel(m.x, m.y, m.z), R = TILE.robot_body;
        const at = (lx, ly) => [base[0] + lx * Math.cos(m.yaw), base[1] + ly, base[2] - lx * Math.sin(m.yaw)];
        const walk = Math.min(1, Math.hypot(m.vx, m.vz) / 2) * Math.sin(m.anim * 6) * 0.5;
        drawBox(buf, at(-0.14, 0.6), m.yaw, walk, -0.1, 0.1, -0.6, 0, -0.1, 0.1, [R, R, R, R, R, R], fl);
        drawBox(buf, at(0.14, 0.6), m.yaw, -walk, -0.1, 0.1, -0.6, 0, -0.1, 0.1, [R, R, R, R, R, R], fl);
        drawBox(buf, base, m.yaw, 0, -0.3, 0.3, 0.6, 1.15, -0.2, 0.2, [R, R, R, R, R, R], fl);
        drawBox(buf, at(-0.38, 1.1), m.yaw, -walk, -0.08, 0.08, -0.5, 0, -0.08, 0.08, [R, R, R, R, R, R], fl);
        drawBox(buf, at(0.38, 1.1), m.yaw, walk, -0.08, 0.08, -0.5, 0, -0.08, 0.08, [R, R, R, R, R, R], fl);
        drawBox(buf, base, m.yaw, 0, -0.25, 0.25, 1.15, 1.6, -0.22, 0.22, [R, R, R, R, TILE.robot_face, R], fl);
        drawBox(buf, base, m.yaw, 0, -0.03, 0.03, 1.6, 1.85, -0.03, 0.03, [R, R, R, R, R, R], fl);
        drawBox(buf, base, m.yaw, 0, -0.07, 0.07, 1.85, 1.98, -0.07, 0.07, Array(6).fill(TILE.star_proj), 0, Math.sin(m.anim * 6) > 0);
      } else if (m.type === 'giant') {
        const base = rel(m.x, m.y, m.z), G = TILE.giant_body;
        const at = (lx, ly) => [base[0] + lx * Math.cos(m.yaw), base[1] + ly, base[2] - lx * Math.sin(m.yaw)];
        const walk = Math.min(1, Math.hypot(m.vx, m.vz) / 1.5) * Math.sin(m.anim * 4) * 0.45;
        drawBox(buf, at(-0.3, 1.0), m.yaw, walk, -0.24, 0.24, -1.0, 0, -0.24, 0.24, [G, G, G, G, G, G], fl);
        drawBox(buf, at(0.3, 1.0), m.yaw, -walk, -0.24, 0.24, -1.0, 0, -0.24, 0.24, [G, G, G, G, G, G], fl);
        drawBox(buf, base, m.yaw, 0, -0.62, 0.62, 1.0, 2.1, -0.34, 0.34, [G, G, G, G, G, G], fl);
        const swing = -walk * 0.8 - (m.atk > 0.7 ? -1.2 : 0);
        drawBox(buf, at(-0.82, 2.0), m.yaw, swing, -0.2, 0.2, -1.3, 0, -0.22, 0.22, [G, G, G, G, G, G], fl);
        drawBox(buf, at(0.82, 2.0), m.yaw, -swing, -0.2, 0.2, -1.3, 0, -0.22, 0.22, [G, G, G, G, G, G], fl);
        drawBox(buf, base, m.yaw, 0, -0.38, 0.38, 2.1, 2.82, -0.36, 0.36, [G, G, G, G, TILE.giant_face, G], fl);
      } else {
        const bob = Math.sin(m.anim * 3) * 0.08, S = TILE.pumpkin_side;
        drawBox(buf, rel(m.x, m.y + bob, m.z), m.yaw, 0, -0.35, 0.35, 0, 0.7, -0.35, 0.35, [S, S, TILE.pumpkin_top, TILE.pumpkin_top, TILE.pumpkin_face, S], fl);
      }
    }
    for (const s of this.shots) {
      if (s.kind === 'arrow') {
        const hz = Math.hypot(s.vx, s.vz), yaw = Math.atan2(s.vx, s.vz), pitch = -Math.atan2(s.vy, hz);
        drawBox(buf, rel(s.x, s.y, s.z), yaw, pitch, -0.03, 0.03, -0.03, 0.03, -0.45, 0.3, Array(6).fill(s.tile), 0, true);
        continue;
      }
      if (s.kind === 'boomerang') {
        const Bt = TILE.boomerang;
        drawBox(buf, rel(s.x, s.y, s.z), s.spin, 0, -0.32, 0.32, -0.02, 0.02, -0.32, 0.32, [Bt, Bt, Bt, Bt, Bt, Bt], 0);
        continue;
      }
      if (s.kind === 'trident') {
        const hz = Math.hypot(s.vx, s.vz), yaw = Math.atan2(s.vx, s.vz), pitch = -Math.atan2(s.vy, hz);
        const o = rel(s.x, s.y, s.z), M = TILE.armor_metal, SH = TILE.crab_shell;
        drawBox(buf, o, yaw, pitch, -0.03, 0.03, -0.03, 0.03, -0.9, 0.3, [M, M, M, M, M, M], 0);
        drawBox(buf, o, yaw, pitch, -0.18, 0.18, -0.03, 0.03, 0.3, 0.36, [M, M, M, M, M, M], 0);
        for (const x of [-0.16, 0, 0.16]) drawBox(buf, o, yaw, pitch, x - 0.03, x + 0.03, -0.03, 0.03, 0.36, x ? 0.6 : 0.7, Array(6).fill(TILE.star_proj), 0, true);
      } else {
        drawBox(buf, rel(s.x, s.y, s.z), s.spin, s.spin * 0.7, -0.12, 0.12, -0.12, 0.12, -0.12, 0.12, Array(6).fill(TILE.star_proj), 0, true);
      }
    }
    for (const s of this.eshots) {
      const tl = s.kind === 'fire' ? TILE.fireball : TILE.ice_shard, r = s.kind === 'fire' ? 0.2 : 0.14;
      drawBox(buf, rel(s.x, s.y, s.z), s.spin, s.spin * 0.6, -r, r, -r, r, -r * (s.kind === 'ice' ? 2 : 1), r * (s.kind === 'ice' ? 2 : 1), Array(6).fill(tl), 0, true);
    }
    for (const f of WinterStorm.flakes) {
      drawBox(buf, rel(f.x, f.y, f.z), 0, 0, -f.s, f.s, -f.s, f.s, -f.s, f.s, Array(6).fill(TILE.snow), 0, true);
    }
    if (this.player) this.drawPlayer(buf, rel);
    if (typeof RobotBuild !== 'undefined') RobotBuild.drawFx(buf, rel);
    for (const q of this.parts) {
      const h = q.s;
      drawBox(buf, rel(q.x, q.y, q.z), 0, 0, -h, h, -h, h, -h, h, Array(6).fill(q.tile), 0, !!q.glow);
    }
    return buf;
  },
};

// ---------- Model watak pemain (untuk pandangan orang ketiga) ----------
// Mobs.player = { p, armor, shield, item, swing, walk, hurt, skin } atau null (pandangan orang pertama)
Mobs.player = null;
Mobs.drawPlayer = function (buf, rel) {
  const P = this.player, p = P.p, s = 0.9;
  const base = rel(p.x, p.y, p.z), yaw = p.yaw + Math.PI;
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const at = (lx, ly) => [base[0] + lx * cy, base[1] + ly, base[2] - lx * sy];
  const walk = Math.min(1, Math.hypot(p.vx, p.vz) / 4) * Math.sin(P.walk) * 0.7;
  const A = P.armor, fl = P.hurt ? 1 : 0, M = TILE.armor_metal;
  const six = t => [t, t, t, t, t, t];
  const h = 0.125 * s;
  const sw = P.swing > 0 ? -1.7 * Math.sin((1 - P.swing / 0.25) * Math.PI) : 0;
  const rArm = -walk * 0.8 + sw - (P.item ? 0.35 : 0);
  const lArm = walk * 0.8 - (P.shield ? 0.6 : 0);
  const hp = -p.pitch * 0.7;
  if (P.skin === 'custom' && P.rob && typeof RobotBuild !== 'undefined') {
    // 🛠️ robot buatan pemain sendiri
    RobotBuild.draw3D(buf, P, at, base, yaw, { walk, rArm, lArm, hp }, fl);
  } else if (P.skin === 'robot') {
    // Robot TOPI ZEK YEAH: badan kuning-hitam, kaki biru-putih, topi pelangi
    const Y = TILE.rb_yellow, K = TILE.rb_black, L = TILE.rb_leg, Wt = TILE.rb_white;
    for (const [lx, a] of [[-h, walk], [h, -walk]]) {
      drawBox(buf, at(lx, 0.75 * s), yaw, a, -h, h, -0.62 * s, 0, -h, h, six(L), fl);
      drawBox(buf, at(lx, 0.75 * s), yaw, a, -h - 0.015, h + 0.015, -0.75 * s, -0.6 * s, -h - 0.015, h + 0.07, six(Wt), fl);
    }
    drawBox(buf, base, yaw, 0, -0.27 * s, 0.27 * s, 0.72 * s, 0.8 * s, -h - 0.02, h + 0.02, six(K), fl);
    drawBox(buf, base, yaw, 0, -0.27 * s, 0.27 * s, 0.8 * s, 1.5 * s, -h - 0.02, h + 0.02, [Y, Y, K, K, TILE.rb_chest, Y], fl);
    drawBox(buf, base, yaw, 0, -0.17 * s, 0.17 * s, 0.95 * s, 1.38 * s, -h - 0.15, -h - 0.02, six(K), fl);
    for (const sx of [-1, 1]) drawBox(buf, base, yaw, 0, sx * 0.11 * s - 0.04, sx * 0.11 * s + 0.04, 0.88 * s, 0.96 * s, -h - 0.14, -h - 0.06, six(TILE.rb_red), 0, true);
    for (const [lx, a] of [[0.385 * s, rArm], [-0.385 * s, lArm]]) {
      drawBox(buf, at(lx, 1.45 * s), yaw, a, -h, h, -0.6 * s, 0.02, -h, h, six(K), fl);
      drawBox(buf, at(lx, 1.45 * s), yaw, a, -h - 0.025, h + 0.025, -0.78 * s, -0.58 * s, -h - 0.025, h + 0.025, six(Y), fl);
      drawBox(buf, at(lx, 1.45 * s), yaw, a, -h - 0.03, h + 0.03, -0.08 * s, 0.06 * s, -h - 0.03, h + 0.03, six(Y), fl);
    }
    const hd = at(0, 1.5 * s);
    drawBox(buf, hd, yaw, hp, -0.26 * s, 0.26 * s, 0, 0.48 * s, -0.25 * s, 0.25 * s, [Y, Y, Y, K, TILE.rb_face, Y], fl);
    drawBox(buf, hd, yaw, hp, -0.32 * s, 0.32 * s, 0.48 * s, 0.53 * s, -0.3 * s, 0.4 * s, six(TILE.rb_red), fl);
    for (let i = 0; i < 6; i++) {
      const r = (0.27 - i * 0.034) * s, y0 = (0.53 + i * 0.05) * s;
      drawBox(buf, hd, yaw, hp, -r, r, y0, y0 + 0.05 * s, -r, r, six(TILE['rb_rain' + i]), fl);
    }
    drawBox(buf, hd, yaw, hp, -0.06 * s, 0.06 * s, 0.83 * s, 0.95 * s, -0.06 * s, 0.06 * s, six(Wt), fl);
  } else {
    const PANTS = A ? M : TILE.player_pants, SH = A ? M : TILE.player_shirt;
    const SHF = A ? TILE.armor_chest : TILE.player_shirt_front, ARM = A ? M : TILE.player_arm;
    drawBox(buf, at(-h, 0.75 * s), yaw, walk, -h, h, -0.75 * s, 0, -h, h, six(PANTS), fl);
    drawBox(buf, at(h, 0.75 * s), yaw, -walk, -h, h, -0.75 * s, 0, -h, h, six(PANTS), fl);
    const e = A ? 0.02 : 0;
    drawBox(buf, base, yaw, 0, -0.25 * s - e, 0.25 * s + e, 0.75 * s, 1.5 * s + e, -h - e, h + e, [SH, SH, SH, SH, SHF, SH], fl);
    drawBox(buf, at(0.375 * s, 1.45 * s), yaw, rArm, -h, h, -0.75 * s, 0, -h, h, six(ARM), fl);
    drawBox(buf, at(-0.375 * s, 1.45 * s), yaw, lArm, -h, h, -0.75 * s, 0, -h, h, six(ARM), fl);
    if (A) {
      drawBox(buf, at(0, 1.5 * s), yaw, hp, -0.28 * s, 0.28 * s, 0, 0.56 * s, -0.28 * s, 0.28 * s, [M, M, M, M, TILE.armor_helmet, M], fl);
      drawBox(buf, at(0, 1.5 * s), yaw, hp, -0.04, 0.04, 0.56 * s, 0.76 * s, -0.22 * s, 0.18 * s, six(TILE.plume), fl);
    } else {
      const H = TILE.player_head;
      drawBox(buf, at(0, 1.5 * s), yaw, hp, -0.25 * s, 0.25 * s, 0, 0.5 * s, -0.25 * s, 0.25 * s, [H, H, TILE.player_hair, TILE.player_skin, TILE.player_face, H], fl);
    }
  }
  if (P.shield) {
    const S = TILE.shield;
    drawBox(buf, at(-0.375 * s, 1.45 * s), yaw, lArm, -0.3, 0.18, -0.72, -0.1, h + 0.02, h + 0.08, [M, M, M, M, S, M], fl);
  }
  if (P.item) {
    const id = P.item;
    if (BK_KIND[id] === KIND_ITEM || BK_KIND[id] === KIND_PLANT) {
      const t = BK_TILES[id * 6];
      drawBox(buf, at(0.375 * s, 1.45 * s), yaw, rArm, -0.015, 0.015, -0.98, -0.42, -0.05, 0.51, six(t), fl);
    } else {
      const T = i => BK_TILES[id * 6 + i];
      drawBox(buf, at(0.375 * s, 1.45 * s), yaw, rArm, -0.12, 0.12, -0.92, -0.68, 0, 0.24, [T(0), T(1), T(2), T(3), T(4), T(5)], fl);
    }
  }
};

// ---------- Serangan kampung (pada waktu malam, berhampiran rumah) ----------
const RAID_WAVES = [
  ['zombie', 'zombie', 'jeli', 'crab'],
  ['zombie', 'robot', 'bat', 'bat', 'crab', 'jeli'],
  ['giant', 'robot', 'zombie', 'zombie', 'bat', 'crab'],
];
const Raid = {
  active: false, wave: 0, waves: RAID_WAVES.length, timer: 0, lastDay: -1, nightT: 0,

  reset() { this.active = false; this.wave = 0; this.timer = 0; this.nightT = 0; this.lastDay = -1; UI.updateRaid(this, 0); },

  update(dt, game) {
    const on = game.monstersOn() && game.settings.raids !== false;
    const night = game.envNow.night > 0.65;
    if (!on) { if (this.active) this.finish(game, false); return; }
    if (!this.active) {
      if (!night) { this.nightT = 0; return; }
      this.nightT += dt;
      const p = game.player, h = p.spawn;
      const near = Math.hypot(p.x - h[0], p.z - h[2]) < 70;
      if (this.nightT > 12 && near && game.dayCount !== this.lastDay) this.start(game);
      return;
    }
    if (!night) { this.finish(game, false); return; }
    this.timer -= dt;
    const alive = Mobs.list.filter(m => m.raid && !m.dead).length;
    if (alive === 0 && this.wave >= this.waves) { this.finish(game, true); return; }
    if ((alive === 0 || this.timer <= 0) && this.wave < this.waves) { this.spawnWave(game); return; }
    UI.updateRaid(this, alive);
  },

  start(game) {
    this.active = true;
    this.wave = 0;
    this.lastDay = game.dayCount;
    this.bossType = game.dayCount % 3 === 2 ? 'storm' : 'giant';
    this.spawnWave(game);
  },

  spawnWave(game) {
    this.wave++;
    this.timer = 75;
    const h = game.player.spawn, base = Math.random() * Math.PI * 2;
    let placed = 0;
    for (const type of RAID_WAVES[this.wave - 1]) {
      if (type === 'giant' && this.bossType === 'storm' && WinterStorm.start(game, true)) { placed++; continue; }
      for (let t = 0; t < 14; t++) {
        const a = base + (Math.random() - 0.5) * 1.3, d = 20 + Math.random() * 10;
        const spot = Mobs.groundSpot(game.world, h[0] + Math.cos(a) * d, h[2] + Math.sin(a) * d);
        if (!spot || Math.hypot(spot[0] - game.player.x, spot[2] - game.player.z) < 10) continue;
        Mobs.makeMob(type, spot[0], spot[1] + (MOB_TYPES[type].fly ? 2 : 0), spot[2], true);
        placed++;
        break;
      }
    }
    if (!placed) { this.active = false; UI.updateRaid(this, 0); return; }
    Sound.play('horn');
    UI.toast(this.wave === 1 ? t('raidStart')
      : this.wave === this.waves ? t('raidLast', { boss: mobName(this.bossType || 'giant') }) : t('raidWave', { n: this.wave }), 3500);
    UI.updateRaid(this, placed);
  },

  finish(game, won) {
    this.active = false;
    if (won) {
      game.trophies++;
      Sound.play('fanfare');
      if (performance.now() - WinterStorm.wonAt > 4000) UI.toast(t('raidWon'), 4500);
    } else {
      for (const m of Mobs.list) if (m.raid) { Mobs.poof(m); m.dead = true; }
    }
    UI.updateRaid(this, 0);
    UI.updateNight(game);
  },
};

// ---------- Raja Ribut Salji (Winter Storm): bos dengan ribut salji ----------
const WinterStorm = {
  active: false, boss: null, intensity: 0, flakes: [], wonAt: 0,

  reset() { this.active = false; this.boss = null; this.intensity = 0; this.flakes = []; UI.updateBoss(null); },

  // dipanggil oleh Loceng Ribut atau oleh serangan kampung
  start(game, fromRaid) {
    if (this.active) { if (!fromRaid) UI.toast(t('stormAlready')); return false; }
    const p = game.player;
    let spot = null;
    for (let k = 0; k < 24 && !spot; k++) {
      const a = Math.random() * Math.PI * 2, d = 16 + Math.random() * 8;
      spot = Mobs.groundSpot(game.world, p.x + Math.cos(a) * d, p.z + Math.sin(a) * d);
    }
    if (!spot) { if (!fromRaid) UI.toast(t('stormNoRoom')); return false; }
    const m = Mobs.makeMob('storm', spot[0], spot[1], spot[2], !!fromRaid);
    m.boss = true;
    this.boss = m;
    this.active = true;
    Sound.play('wind');
    setTimeout(() => Sound.play('roar'), 600);
    UI.toast(t('stormStart'), 4500);
    UI.updateBoss(m);
    return true;
  },

  update(dt, game) {
    this.intensity += ((this.active ? 1 : 0) - this.intensity) * Math.min(1, dt * 0.6);
    if (this.intensity < 0.002) this.intensity = 0;
    if (this.active) {
      const m = this.boss;
      if (!m || m.dead) {
        const won = !!m && m.hp <= 0;
        this.active = false;
        this.boss = null;
        for (const s of Mobs.list) if (s.summoned && !s.dead) { Mobs.poof(s); s.dead = true; }
        if (won) {
          this.wonAt = performance.now();
          game.trophies += 3;
          Sound.play('fanfare');
          UI.toast(t('stormWon'), 5000);
          UI.updateNight(game);
        }
        UI.updateBoss(null);
      }
    }
    // kepingan salji di sekeliling pemain
    const p = game.player, want = Math.round((game.coarse ? 140 : 240) * this.intensity);
    while (this.flakes.length < want) this.flakes.push(this.newFlake(p, true));
    if (this.flakes.length > want) this.flakes.length = want;
    for (const f of this.flakes) {
      f.y -= f.vy * dt; f.x += f.vx * dt; f.z += f.vz * dt;
      if (f.y < p.y - 3 || Math.abs(f.x - p.x) > 14 || Math.abs(f.z - p.z) > 14) Object.assign(f, this.newFlake(p, false));
    }
  },

  newFlake(p, anyHeight) {
    return { x: p.x + (Math.random() - 0.5) * 28, y: p.y + (anyHeight ? Math.random() * 14 - 2 : 9 + Math.random() * 4),
      z: p.z + (Math.random() - 0.5) * 28, vx: 2 + Math.random() * 1.5, vy: 3 + Math.random() * 2, vz: 0.8, s: 0.035 + Math.random() * 0.03 };
  },

  // langit menjadi putih kelabu & kabus lebih dekat semasa ribut
  tint(env) {
    const k = this.intensity;
    if (k <= 0) return env;
    return Object.assign({}, env, {
      horizon: lerp3(env.horizon, [0.78, 0.84, 0.92], k * 0.85),
      zenith: lerp3(env.zenith, [0.5, 0.58, 0.7], k * 0.85),
      sky: lerp3(env.sky, [0.78, 0.84, 0.98], k * 0.5),
      cloud: lerp3(env.cloud, [0.7, 0.72, 0.78], k),
      night: env.night * (1 - k),
      fogScale: 1 - 0.55 * k,
    });
  },
};
