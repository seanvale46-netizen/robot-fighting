'use strict';
// Pemain: pergerakan, fizik, perlanggaran dan sinar pilihan blok.

const P_HALF = 0.3, P_HEIGHT = 1.8, P_EYE = 1.62;
const GRAVITY = 26, JUMP_V = 8.4;

class Player {
  constructor() {
    this.x = 0.5; this.y = 40; this.z = 0.5;
    this.vx = 0; this.vy = 0; this.vz = 0;
    this.yaw = 0; this.pitch = 0;
    this.flying = false;
    this.onGround = false;
    this.inWater = false;
    this.headInWater = false;
    this.spawn = [0.5, 40, 0.5];
  }

  eyeY() { return this.y + P_EYE; }

  lookDir() {
    const cp = Math.cos(this.pitch);
    return [-Math.sin(this.yaw) * cp, Math.sin(this.pitch), -Math.cos(this.yaw) * cp];
  }

  // Adakah kotak pemain pada kedudukan ini bertembung dengan blok pepejal?
  collidesAt(world, x, y, z) {
    const x0 = Math.floor(x - P_HALF), x1 = Math.floor(x + P_HALF - 1e-6);
    const y0 = Math.floor(y), y1 = Math.floor(y + P_HEIGHT - 1e-6);
    const z0 = Math.floor(z - P_HALF), z1 = Math.floor(z + P_HALF - 1e-6);
    for (let by = y0; by <= y1; by++) for (let bz = z0; bz <= z1; bz++) for (let bx = x0; bx <= x1; bx++) {
      if (BK_SOLID[world.get(bx, by, bz)]) return true;
    }
    return false;
  }

  // Gerak pada satu paksi; pulangkan true jika terlanggar
  moveAxis(world, axis, d) {
    if (d === 0) return false;
    const EPS = 1e-3;
    let nx = this.x, ny = this.y, nz = this.z;
    if (axis === 0) nx += d; else if (axis === 1) ny += d; else nz += d;
    const x0 = Math.floor(nx - P_HALF), x1 = Math.floor(nx + P_HALF - 1e-6);
    const y0 = Math.floor(ny), y1 = Math.floor(ny + P_HEIGHT - 1e-6);
    const z0 = Math.floor(nz - P_HALF), z1 = Math.floor(nz + P_HALF - 1e-6);
    let hit = false;
    for (let by = y0; by <= y1; by++) for (let bz = z0; bz <= z1; bz++) for (let bx = x0; bx <= x1; bx++) {
      if (!BK_SOLID[world.get(bx, by, bz)]) continue;
      if (axis === 0) {
        if (d > 0 && bx >= this.x + P_HALF - EPS) { nx = Math.min(nx, bx - P_HALF - EPS); hit = true; }
        else if (d < 0 && bx + 1 <= this.x - P_HALF + EPS) { nx = Math.max(nx, bx + 1 + P_HALF + EPS); hit = true; }
      } else if (axis === 1) {
        if (d > 0 && by >= this.y + P_HEIGHT - EPS) { ny = Math.min(ny, by - P_HEIGHT - EPS); hit = true; }
        else if (d < 0 && by + 1 <= this.y + EPS) { ny = Math.max(ny, by + 1); hit = true; }
      } else {
        if (d > 0 && bz >= this.z + P_HALF - EPS) { nz = Math.min(nz, bz - P_HALF - EPS); hit = true; }
        else if (d < 0 && bz + 1 <= this.z - P_HALF + EPS) { nz = Math.max(nz, bz + 1 + P_HALF + EPS); hit = true; }
      }
    }
    this.x = nx; this.y = ny; this.z = nz;
    return hit;
  }

  // ctl: { mx, mz (-1..1), jump, down, sprint, autoJump }
  update(dt, ctl, world) {
    if (!world.isLoaded(this.x, this.z)) return;
    const feet = world.get(Math.floor(this.x), Math.floor(this.y + 0.1), Math.floor(this.z));
    const waist = world.get(Math.floor(this.x), Math.floor(this.y + 0.9), Math.floor(this.z));
    this.inWater = BK_KIND[feet] === KIND_WATER || BK_KIND[waist] === KIND_WATER;
    this.headInWater = BK_KIND[world.get(Math.floor(this.x), Math.floor(this.eyeY()), Math.floor(this.z))] === KIND_WATER;

    // arah gerakan mendatar
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    let wx = -sy * ctl.mz + cy * ctl.mx;
    let wz = -cy * ctl.mz - sy * ctl.mx;
    const wl = Math.hypot(wx, wz);
    if (wl > 1) { wx /= wl; wz /= wl; }
    let speed = this.flying ? (ctl.sprint ? 18 : 10) : this.inWater ? 3 : (ctl.sprint ? 6.6 : 4.6);
    speed *= this.speedMul || 1;
    const accel = this.flying ? 8 : this.onGround || this.inWater ? 14 : 6;
    const k = Math.min(1, dt * accel);
    this.vx += (wx * speed - this.vx) * k;
    this.vz += (wz * speed - this.vz) * k;

    if (this.flying) {
      const vyT = (ctl.jump ? 9 : 0) - (ctl.down ? 9 : 0);
      this.vy += (vyT - this.vy) * Math.min(1, dt * 10);
    } else if (this.inWater) {
      this.vy -= GRAVITY * 0.25 * dt;
      if (ctl.jump) this.vy = Math.min(this.vy + 30 * dt, 3.4);
      if (this.vy < -3) this.vy = -3;
    } else {
      this.vy -= GRAVITY * dt;
      if (ctl.jump && this.onGround) this.vy = JUMP_V;
      if (this.vy < -50) this.vy = -50;
    }

    // gerak dengan langkah kecil supaya tidak menembusi blok
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(this.vx), Math.abs(this.vy), Math.abs(this.vz)) * dt / 0.4));
    const sdt = dt / steps;
    let hitH = false;
    const wasGround = this.onGround;
    this.onGround = false;
    for (let s = 0; s < steps; s++) {
      if (this.moveAxis(world, 1, this.vy * sdt)) {
        if (this.vy < 0) {
          this.onGround = true;
          if (this.flying) this.flying = false;
        }
        this.vy = 0;
      }
      if (this.moveAxis(world, 0, this.vx * sdt)) { this.vx = 0; hitH = true; }
      if (this.moveAxis(world, 2, this.vz * sdt)) { this.vz = 0; hitH = true; }
    }

    // lompat automatik (untuk skrin sentuh) atau keluar dari air
    if (hitH && wl > 0.1 && !this.flying) {
      const dx = wx / wl * 0.45, dz = wz / wl * 0.45;
      const canStep = !this.collidesAt(world, this.x + dx, this.y + 1.05, this.z + dz);
      if (canStep && ((ctl.autoJump && (this.onGround || wasGround)) || (this.inWater && ctl.jump))) {
        this.vy = this.inWater ? 6.5 : JUMP_V;
      }
    }

    if (this.y < -20) this.respawn();
  }

  respawn() {
    this.x = this.spawn[0]; this.y = this.spawn[1]; this.z = this.spawn[2];
    this.vx = this.vy = this.vz = 0;
  }
}

// Sinar dari mata pemain untuk mencari blok yang ditunjuk (algoritma DDA)
function raycast(world, ox, oy, oz, dx, dy, dz, maxDist) {
  let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz);
  const stepX = dx > 0 ? 1 : -1, stepY = dy > 0 ? 1 : -1, stepZ = dz > 0 ? 1 : -1;
  const tdx = dx !== 0 ? Math.abs(1 / dx) : Infinity;
  const tdy = dy !== 0 ? Math.abs(1 / dy) : Infinity;
  const tdz = dz !== 0 ? Math.abs(1 / dz) : Infinity;
  let tmx = dx !== 0 ? (dx > 0 ? x + 1 - ox : ox - x) * tdx : Infinity;
  let tmy = dy !== 0 ? (dy > 0 ? y + 1 - oy : oy - y) * tdy : Infinity;
  let tmz = dz !== 0 ? (dz > 0 ? z + 1 - oz : oz - z) * tdz : Infinity;
  let nx = 0, ny = 0, nz = 0;
  for (let i = 0; i < 64; i++) {
    const id = world.get(x, y, z);
    if (id && BK_KIND[id] !== KIND_WATER) return { x, y, z, nx, ny, nz, id };
    if (tmx < tmy && tmx < tmz) {
      if (tmx > maxDist) break;
      x += stepX; tmx += tdx; nx = -stepX; ny = 0; nz = 0;
    } else if (tmy < tmz) {
      if (tmy > maxDist) break;
      y += stepY; tmy += tdy; nx = 0; ny = -stepY; nz = 0;
    } else {
      if (tmz > maxDist) break;
      z += stepZ; tmz += tdz; nx = 0; ny = 0; nz = -stepZ;
    }
  }
  return null;
}
