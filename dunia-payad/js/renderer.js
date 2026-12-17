'use strict';
// Pelukis WebGL: langit, chunk, air, awan dan kotak pilihan.

const MAX_QUADS = 16384;

const Mat4 = {
  perspective(fovy, aspect, near, far) {
    const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
    return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
  },
  multiply(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
    return o;
  },
  // Pandangan berpusat pada kamera (tanpa anjakan) untuk ketepatan nombor
  view(yaw, pitch) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const f = [-sy * cp, sp, -cy * cp];
    const r = [cy, 0, -sy];
    const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    const b = [-f[0], -f[1], -f[2]];
    return new Float32Array([r[0], u[0], b[0], 0, r[1], u[1], b[1], 0, r[2], u[2], b[2], 0, 0, 0, 0, 1]);
  },
  invert(a) {
    const o = new Float32Array(16);
    const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3], a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
    const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11], a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];
    const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10;
    const b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
    const b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30;
    const b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
    let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
    if (!det) return o;
    det = 1 / det;
    o[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det; o[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
    o[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det; o[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
    o[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det; o[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
    o[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det; o[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
    o[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det; o[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
    o[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det; o[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
    o[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det; o[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
    o[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det; o[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
    return o;
  },
};

const SHADER_PREC = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
`;

const VS_CHUNK = `
attribute vec3 a_pos; attribute vec4 a_tex; attribute vec2 a_light;
uniform mat4 u_vp; uniform vec3 u_offset; uniform float u_fogNear; uniform float u_fogFar;
varying vec2 v_tile; varying vec2 v_sub; varying float v_light; varying float v_block; varying float v_fog;
void main() {
  vec3 p = a_pos * 0.0625 + u_offset;
  gl_Position = u_vp * vec4(p, 1.0);
  v_tile = a_tex.xy; v_sub = a_tex.zw * 0.0625; v_light = a_light.x; v_block = a_light.y;
  v_fog = clamp((length(p.xz) - u_fogNear) / (u_fogFar - u_fogNear), 0.0, 1.0);
}`;
const FS_CHUNK = SHADER_PREC + `
uniform sampler2D u_tex; uniform vec3 u_fogColor; uniform float u_alpha; uniform vec3 u_tint; uniform vec3 u_sky;
varying vec2 v_tile; varying vec2 v_sub; varying float v_light; varying float v_block; varying float v_fog;
void main() {
  vec2 uv = (floor(v_tile + 0.5) + clamp(v_sub, 0.01, 0.99)) * 0.0625;
  vec4 c = texture2D(u_tex, uv);
  if (c.a < 0.5) discard;
  vec3 lightCol = max(u_sky, vec3(1.0, 0.86, 0.62) * v_block);
  gl_FragColor = vec4(mix(min(c.rgb * v_light * lightCol * u_tint, vec3(1.0)), u_fogColor, v_fog), u_alpha);
}`;
const VS_SKY = `
attribute vec2 a_pos; uniform mat4 u_invVP; varying vec3 v_dir;
void main() { gl_Position = vec4(a_pos, 0.9999, 1.0); v_dir = (u_invVP * vec4(a_pos, 1.0, 1.0)).xyz; }`;
const FS_SKY = SHADER_PREC + `
uniform vec3 u_zenith; uniform vec3 u_horizon; uniform vec3 u_sun; uniform vec3 u_moon; uniform float u_night;
varying vec3 v_dir;
float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
void main() {
  vec3 d = normalize(v_dir);
  vec3 c = mix(u_horizon, u_zenith, pow(clamp(d.y, 0.0, 1.0), 0.55));
  if (u_night > 0.6 && d.y > 0.0) {
    float h = hash(floor(d * 160.0));
    if (h > 0.996) c += vec3((u_night - 0.6) * 2.5 * (h - 0.996) * 220.0) * smoothstep(0.0, 0.25, d.y);
  }
  float up = smoothstep(-0.08, 0.04, u_sun.y);
  float s = dot(d, u_sun);
  if (s > 0.9975 && up > 0.0) c = mix(c, vec3(1.0, 0.98, 0.86), up);
  else c += vec3(1.0, 0.8, 0.5) * pow(max(s, 0.0), 48.0) * 0.45 * up;
  float m = dot(d, u_moon);
  float mup = smoothstep(-0.05, 0.05, u_moon.y) * u_night;
  if (m > 0.9988) c = mix(c, vec3(0.93, 0.95, 1.0), mup);
  else c += vec3(0.6, 0.7, 1.0) * pow(max(m, 0.0), 200.0) * 0.25 * mup;
  gl_FragColor = vec4(c, 1.0);
}`;
const VS_CLOUD = `
attribute vec2 a_pos; uniform mat4 u_vp; uniform float u_rel; uniform float u_size; uniform vec2 u_shift;
varying vec2 v_uv; varying float v_fog;
void main() {
  vec3 p = vec3(a_pos.x * u_size, u_rel, a_pos.y * u_size);
  gl_Position = u_vp * vec4(p, 1.0);
  v_uv = (p.xz + u_shift) / 768.0;
  v_fog = clamp(length(p.xz) / u_size, 0.0, 1.0);
}`;
const FS_CLOUD = SHADER_PREC + `
uniform sampler2D u_tex; uniform vec3 u_fogColor; uniform vec3 u_cloud; varying vec2 v_uv; varying float v_fog;
void main() {
  vec4 c = texture2D(u_tex, v_uv);
  if (c.a < 0.5) discard;
  gl_FragColor = vec4(mix(u_cloud, u_fogColor, v_fog * 0.6), 0.85 * (1.0 - v_fog * v_fog));
}`;
// Makhluk (zombi, jeli), zarah & peluru: bucu float [x,y,z (relatif kamera), u, v, teduhan, kilat]
const VS_ENT = `
attribute vec3 a_pos; attribute vec4 a_tex;
uniform mat4 u_vp; uniform float u_fogNear; uniform float u_fogFar;
varying vec2 v_uv; varying float v_shade; varying float v_flash; varying float v_fog;
void main() {
  gl_Position = u_vp * vec4(a_pos, 1.0);
  v_uv = a_tex.xy; v_shade = a_tex.z; v_flash = a_tex.w;
  v_fog = clamp((length(a_pos.xz) - u_fogNear) / (u_fogFar - u_fogNear), 0.0, 1.0);
}`;
const FS_ENT = SHADER_PREC + `
uniform sampler2D u_tex; uniform vec3 u_fogColor; uniform vec3 u_sky;
varying vec2 v_uv; varying float v_shade; varying float v_flash; varying float v_fog;
void main() {
  vec4 c = texture2D(u_tex, v_uv);
  if (c.a < 0.5) discard;
  vec3 col = c.rgb * v_shade * max(u_sky, vec3(0.5));
  if (v_shade > 1.5) col = c.rgb;
  float red = step(0.5, v_flash) * step(v_flash, 1.5), ice = step(1.5, v_flash);
  col = mix(col, vec3(1.0, 0.15, 0.1), red * 0.6);
  col = mix(col, vec3(0.6, 0.88, 1.0), ice * 0.55);
  gl_FragColor = vec4(mix(col, u_fogColor, v_fog), 1.0);
}`;
const VS_LINE = `
attribute vec3 a_pos; uniform mat4 u_vp; uniform vec3 u_offset; uniform vec3 u_scale;
void main() { gl_Position = u_vp * vec4(a_pos * u_scale + u_offset, 1.0); }`;
const FS_LINE = SHADER_PREC + `
uniform vec4 u_color; void main() { gl_FragColor = u_color; }`;

class Renderer {
  constructor(canvas, lowPower) {
    this.canvas = canvas;
    const opts = { antialias: !lowPower, alpha: false, depth: true, powerPreference: 'high-performance' };
    const gl = canvas.getContext('webgl', opts) || canvas.getContext('experimental-webgl', opts);
    if (!gl) throw new Error('WebGL tidak disokong');
    this.gl = gl;
    this.lowPower = lowPower;

    this.pChunk = this.program(VS_CHUNK, FS_CHUNK, ['u_vp', 'u_offset', 'u_fogNear', 'u_fogFar', 'u_tex', 'u_fogColor', 'u_alpha', 'u_tint', 'u_sky']);
    this.pSky = this.program(VS_SKY, FS_SKY, ['u_invVP', 'u_zenith', 'u_horizon', 'u_sun', 'u_moon', 'u_night']);
    this.pCloud = this.program(VS_CLOUD, FS_CLOUD, ['u_vp', 'u_rel', 'u_size', 'u_shift', 'u_tex', 'u_fogColor', 'u_cloud']);
    this.pEnt = this.program(VS_ENT, FS_ENT, ['u_vp', 'u_fogNear', 'u_fogFar', 'u_tex', 'u_fogColor', 'u_sky']);
    this.entBuf = gl.createBuffer();
    this.pLine = this.program(VS_LINE, FS_LINE, ['u_vp', 'u_offset', 'u_color', 'u_scale']);

    // indeks kongsi untuk segi empat (0,1,2, 0,2,3, ...)
    const idx = new Uint16Array(MAX_QUADS * 6);
    for (let q = 0, i = 0; q < MAX_QUADS; q++) {
      const v = q * 4;
      idx[i++] = v; idx[i++] = v + 1; idx[i++] = v + 2; idx[i++] = v; idx[i++] = v + 2; idx[i++] = v + 3;
    }
    this.ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);

    this.quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW);

    const e = -0.004, E = 1.004;
    const c = [[e, e, e], [E, e, e], [E, e, E], [e, e, E], [e, E, e], [E, E, e], [E, E, E], [e, E, E]];
    const edges = [0, 1, 1, 2, 2, 3, 3, 0, 4, 5, 5, 6, 6, 7, 7, 4, 0, 4, 1, 5, 2, 6, 3, 7];
    const lines = [];
    for (const k of edges) lines.push(...c[k]);
    this.lineBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.lineBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(lines), gl.STATIC_DRAW);

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.frontFace(gl.CCW);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    this.cloudTex = this.makeCloudTexture();
    this.stats = { chunks: 0, drawn: 0 };
  }

  program(vsSrc, fsSrc, uniforms) {
    const gl = this.gl;
    const sh = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, vsSrc));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fsSrc));
    gl.bindAttribLocation(p, 0, 'a_pos');
    gl.bindAttribLocation(p, 1, 'a_tex');
    gl.bindAttribLocation(p, 2, 'a_light');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    for (const name of uniforms) u[name] = gl.getUniformLocation(p, name);
    return { p, u };
  }

  setAtlas(canvas) {
    const gl = this.gl;
    this.atlas = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.atlas);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  makeCloudTexture() {
    const gl = this.gl, N = 64;
    const noise = makeSimplex2D(777);
    const data = new Uint8Array(N * N * 4);
    const val = (x, y) => fbm2(noise, x / 9, y / 9, 3);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const v = (val(x, y) * (N - x) * (N - y) + val(x - N, y) * x * (N - y) +
        val(x, y - N) * (N - x) * y + val(x - N, y - N) * x * y) / (N * N);
      const i = (y * N + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = 255;
      data[i + 3] = v > 0.18 ? 255 : 0;
    }
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    return t;
  }

  resize(scale) {
    const w = Math.max(1, Math.floor(this.canvas.clientWidth * scale));
    const h = Math.max(1, Math.floor(this.canvas.clientHeight * scale));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w; this.canvas.height = h;
    }
  }

  uploadChunk(ch, data) {
    const gl = this.gl;
    if (!ch.mesh) ch.mesh = { vbo: null, quads: 0, wvbo: null, wquads: 0 };
    const m = ch.mesh;
    const up = (buf, bytes) => {
      if (!bytes.length) { if (buf) gl.deleteBuffer(buf); return null; }
      if (!buf) buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, bytes, gl.STATIC_DRAW);
      return buf;
    };
    m.vbo = up(m.vbo, data.solid); m.quads = data.solidQuads;
    m.wvbo = up(m.wvbo, data.water); m.wquads = data.waterQuads;
  }

  // Bayang bangunan (pratonton)
  setGhost(g) {
    const gl = this.gl;
    if (!this.ghostVbo) this.ghostVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.ghostVbo);
    gl.bufferData(gl.ARRAY_BUFFER, g.bytes.length ? g.bytes : new Uint8Array(12), gl.STATIC_DRAW);
    this.ghostQuads = g.quads;
  }

  freeChunk(ch) {
    if (!ch.mesh) return;
    const gl = this.gl;
    if (ch.mesh.vbo) gl.deleteBuffer(ch.mesh.vbo);
    if (ch.mesh.wvbo) gl.deleteBuffer(ch.mesh.wvbo);
    ch.mesh = null;
  }

  drawMesh(vbo, quads) {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    for (let start = 0; start < quads; start += MAX_QUADS) {
      const n = Math.min(MAX_QUADS, quads - start);
      const base = start * 4 * VERT_BYTES;
      gl.vertexAttribPointer(0, 3, gl.UNSIGNED_SHORT, false, VERT_BYTES, base);
      gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, false, VERT_BYTES, base + 6);
      gl.vertexAttribPointer(2, 2, gl.UNSIGNED_BYTE, true, VERT_BYTES, base + 10);
      gl.drawElements(gl.TRIANGLES, n * 6, gl.UNSIGNED_SHORT, 0);
    }
  }

  // cam: {x,y,z,yaw,pitch,fov}
  // env: {R, horizon, zenith, sky (cahaya langit), sun, moon, night, cloud, underwater, time}
  // target: blok dipilih; ghost: {x,y,z (sudut minimum), sx,sy,sz, valid} atau null
  // ents: {data: Float32Array, quads} — makhluk, zarah dan peluru
  render(world, cam, env, target, ghost, ents) {
    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    const fogFar = env.underwater ? 20 : (env.R * 16 - 2) * (env.fogScale || 1);
    const fogNear = env.underwater ? 1 : fogFar * 0.55;
    const fogColor = env.underwater ? [0.12, 0.3, 0.62] : env.horizon;
    const far = env.R * 16 + 64;
    const aspect = this.canvas.width / this.canvas.height;
    const proj = Mat4.perspective(cam.fov, aspect, 0.08, far);
    const view = Mat4.view(cam.yaw, cam.pitch);
    const vp = Mat4.multiply(proj, view);

    gl.clearColor(fogColor[0], fogColor[1], fogColor[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo);

    // --- langit ---
    if (!env.underwater) {
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(this.pSky.p);
      gl.uniformMatrix4fv(this.pSky.u.u_invVP, false, Mat4.invert(vp));
      gl.uniform3fv(this.pSky.u.u_zenith, env.zenith);
      gl.uniform3fv(this.pSky.u.u_horizon, env.horizon);
      gl.uniform3fv(this.pSky.u.u_sun, env.sun);
      gl.uniform3fv(this.pSky.u.u_moon, env.moon);
      gl.uniform1f(this.pSky.u.u_night, env.night);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.enable(gl.DEPTH_TEST);
    }

    // --- satah frustum untuk membuang chunk yang tidak kelihatan ---
    const planes = [];
    for (const [s, r] of [[1, 0], [-1, 0], [1, 1], [-1, 1], [1, 2], [-1, 2]]) {
      planes.push([vp[3] + s * vp[r], vp[7] + s * vp[4 + r], vp[11] + s * vp[8 + r], vp[15] + s * vp[12 + r]]);
    }
    const visible = [];
    for (const ch of world.chunks.values()) {
      if (!ch.mesh) continue;
      const ox = ch.cx * 16 - cam.x, oz = ch.cz * 16 - cam.z, oy = -cam.y;
      let inside = true;
      for (const p of planes) {
        const x = p[0] > 0 ? ox + 16 : ox, y = p[1] > 0 ? oy + WH : oy, z = p[2] > 0 ? oz + 16 : oz;
        if (p[0] * x + p[1] * y + p[2] * z + p[3] < 0) { inside = false; break; }
      }
      if (inside) visible.push([ch, ox, oy, oz, (ox + 8) * (ox + 8) + (oz + 8) * (oz + 8)]);
    }
    visible.sort((a, b) => a[4] - b[4]);
    this.stats.chunks = world.chunks.size;
    this.stats.drawn = visible.length;

    // --- blok pepejal ---
    const pc = this.pChunk;
    gl.useProgram(pc.p);
    gl.uniformMatrix4fv(pc.u.u_vp, false, vp);
    gl.uniform1f(pc.u.u_fogNear, fogNear);
    gl.uniform1f(pc.u.u_fogFar, fogFar);
    gl.uniform3fv(pc.u.u_fogColor, fogColor);
    gl.uniform1f(pc.u.u_alpha, 1);
    gl.uniform3f(pc.u.u_tint, 1, 1, 1);
    gl.uniform3fv(pc.u.u_sky, env.sky);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.atlas);
    gl.uniform1i(pc.u.u_tex, 0);
    gl.enableVertexAttribArray(0);
    gl.enableVertexAttribArray(1);
    gl.enableVertexAttribArray(2);
    for (const [ch, ox, oy, oz] of visible) {
      if (!ch.mesh.vbo) continue;
      gl.uniform3f(pc.u.u_offset, ox, oy, oz);
      this.drawMesh(ch.mesh.vbo, ch.mesh.quads);
    }
    gl.disableVertexAttribArray(1);
    gl.disableVertexAttribArray(2);

    // --- makhluk, zarah & peluru ---
    if (ents && ents.quads) {
      const pe = this.pEnt;
      gl.useProgram(pe.p);
      gl.uniformMatrix4fv(pe.u.u_vp, false, vp);
      gl.uniform1f(pe.u.u_fogNear, fogNear);
      gl.uniform1f(pe.u.u_fogFar, fogFar);
      gl.uniform3fv(pe.u.u_fogColor, fogColor);
      gl.uniform3fv(pe.u.u_sky, env.sky);
      gl.uniform1i(pe.u.u_tex, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.entBuf);
      gl.bufferData(gl.ARRAY_BUFFER, ents.data.subarray(0, ents.quads * 28), gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(1);
      for (let start = 0; start < ents.quads; start += MAX_QUADS) {
        const n = Math.min(MAX_QUADS, ents.quads - start);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, start * 112);
        gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, start * 112 + 12);
        gl.drawElements(gl.TRIANGLES, n * 6, gl.UNSIGNED_SHORT, 0);
      }
      gl.disableVertexAttribArray(1);
    }

    // --- kotak blok yang dipilih ---
    if (target) {
      gl.useProgram(this.pLine.p);
      gl.uniformMatrix4fv(this.pLine.u.u_vp, false, vp);
      gl.uniform3f(this.pLine.u.u_offset, target.x - cam.x, target.y - cam.y, target.z - cam.z);
      gl.uniform3f(this.pLine.u.u_scale, 1, 1, 1);
      gl.uniform4f(this.pLine.u.u_color, 0.05, 0.05, 0.05, 0.75);
      gl.enable(gl.BLEND);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.lineBuf);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.LINES, 0, 24);
      gl.disable(gl.BLEND);
    }

    // --- bayang bangunan ---
    if (ghost && this.ghostQuads) {
      gl.enable(gl.BLEND);
      gl.depthMask(false);
      gl.useProgram(pc.p);
      gl.uniform1f(pc.u.u_alpha, 0.55);
      if (ghost.valid) gl.uniform3f(pc.u.u_tint, 0.85, 1.05, 1.35);
      else gl.uniform3f(pc.u.u_tint, 1.5, 0.45, 0.45);
      gl.uniform3f(pc.u.u_offset, ghost.x - cam.x, ghost.y - cam.y, ghost.z - cam.z);
      gl.uniform3f(pc.u.u_sky, 1, 1, 1);
      gl.enableVertexAttribArray(1);
      gl.enableVertexAttribArray(2);
      // bahagian yang tersorok dalam tanah dilukis samar-samar (seperti hologram)
      gl.disable(gl.DEPTH_TEST);
      gl.uniform1f(pc.u.u_alpha, 0.22);
      this.drawMesh(this.ghostVbo, this.ghostQuads);
      gl.enable(gl.DEPTH_TEST);
      gl.uniform1f(pc.u.u_alpha, 0.6);
      this.drawMesh(this.ghostVbo, this.ghostQuads);
      gl.disableVertexAttribArray(1);
      gl.disableVertexAttribArray(2);
      gl.uniform3f(pc.u.u_tint, 1, 1, 1);
      gl.uniform3fv(pc.u.u_sky, env.sky);
      gl.useProgram(this.pLine.p);
      gl.uniformMatrix4fv(this.pLine.u.u_vp, false, vp);
      gl.uniform3f(this.pLine.u.u_offset, ghost.x - cam.x, ghost.y - cam.y, ghost.z - cam.z);
      gl.uniform3f(this.pLine.u.u_scale, ghost.sx, ghost.sy, ghost.sz);
      if (ghost.valid) gl.uniform4f(this.pLine.u.u_color, 0.25, 0.75, 1.0, 0.9);
      else gl.uniform4f(this.pLine.u.u_color, 1.0, 0.25, 0.25, 0.9);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.lineBuf);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      gl.disable(gl.DEPTH_TEST);
      gl.drawArrays(gl.LINES, 0, 24);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }

    // --- air (lut sinar) ---
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    gl.disable(gl.CULL_FACE);
    gl.useProgram(pc.p);
    gl.uniform1f(pc.u.u_alpha, 0.72);
    gl.enableVertexAttribArray(1);
    gl.enableVertexAttribArray(2);
    for (let i = visible.length - 1; i >= 0; i--) {
      const [ch, ox, oy, oz] = visible[i];
      if (!ch.mesh.wvbo) continue;
      gl.uniform3f(pc.u.u_offset, ox, oy, oz);
      this.drawMesh(ch.mesh.wvbo, ch.mesh.wquads);
    }
    gl.disableVertexAttribArray(1);
    gl.disableVertexAttribArray(2);

    // --- awan ---
    if (!env.underwater) {
      const size = far * 0.95;
      gl.useProgram(this.pCloud.p);
      gl.uniformMatrix4fv(this.pCloud.u.u_vp, false, vp);
      gl.uniform1f(this.pCloud.u.u_rel, 108 - cam.y);
      gl.uniform1f(this.pCloud.u.u_size, size);
      const sx = ((cam.x + env.time * 1.2) % 768 + 768) % 768, sz = ((cam.z % 768) + 768) % 768;
      gl.uniform2f(this.pCloud.u.u_shift, sx, sz);
      gl.uniform3fv(this.pCloud.u.u_fogColor, fogColor);
      gl.uniform3fv(this.pCloud.u.u_cloud, env.cloud);
      gl.bindTexture(gl.TEXTURE_2D, this.cloudTex);
      gl.uniform1i(this.pCloud.u.u_tex, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.enable(gl.CULL_FACE);
  }
}
