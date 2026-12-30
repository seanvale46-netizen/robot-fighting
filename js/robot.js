'use strict';
/*
 * Lukisan robot gergasi menggunakan rangka (skeleton) 2D.
 * Koordinat tempatan: asal di tanah antara kaki, robot menghadap kanan (+x), y negatif ke atas.
 * Sudut anggota: 0 = menghala ke bawah, positif = berpusing ke hadapan.
 */
const Robot = (() => {
  const OUT = '#141a2c';
  const TH = 72, SH = 68, UA = 54, FA = 52, TORSO = 100, FOOT = 16;

  function rgb(h) {
    h = h.replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h, 16);
    return [n >> 16 & 255, n >> 8 & 255, n & 255];
  }
  function mix(a, b, t) {
    const A = rgb(a), B = rgb(b);
    return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
  }
  function rr(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function pal(d) {
    if (d._p) return d._p;
    const metal = d.metal || '#aab4c4';
    const mk = dark => {
      const m = c => dark ? mix(c, '#0a0d18', 0.3) : c;
      return {
        main: m(d.main), mainL: m(mix(d.main, '#ffffff', 0.38)), mainD: m(mix(d.main, '#000000', 0.3)),
        metal: m(metal), metalD: m(mix(metal, '#000000', 0.4)), accent: m(d.accent),
        leg: m(d.leg || d.main), legL: m(mix(d.leg || d.main, '#ffffff', 0.38)), leg2: m(d.leg2 || d.accent),
        glow: d.glow, joint: m('#384055'), out: OUT
      };
    };
    const solid = (c, o) => ({ main: c, mainL: c, mainD: c, metal: c, metalD: c, accent: c, leg: c, legL: c, leg2: c, glow: c, joint: c, out: o || c });
    d._p = { front: mk(false), back: mk(true), flash: solid('#ffffff', '#fff3c4'), ghost: solid(d.glow) };
    return d._p;
  }

  function legDrop(h, k) { return TH * Math.cos(h) + SH * Math.cos(h + k); }

  function solve(p, d) {
    const bulk = (d && d.bulk) || 1;
    const dF = legDrop(p.fh, p.fk), dB = legDrop(p.bh, p.bk);
    const hipH = Math.max(dF, dB) + FOOT;
    const hip = { x: p.dx || 0, y: -hipH };
    const L = p.lean, cs = Math.cos(L), sn = Math.sin(L);
    const tl = (u, v) => ({ x: hip.x + u * cs + v * sn, y: hip.y + u * sn - v * cs });
    const shF = tl(12 * bulk, 86), shB = tl(-12 * bulk, 86);
    const hpF = tl(9, -2), hpB = tl(-9, -2);
    const arm = (sh, s, e) => {
      const a1 = s, a2 = s + e;
      const el = { x: sh.x + UA * Math.sin(a1), y: sh.y + UA * Math.cos(a1) };
      const hd = { x: el.x + FA * Math.sin(a2), y: el.y + FA * Math.cos(a2) };
      return { el, hd, a1, a2 };
    };
    const leg = (hp, h, k) => {
      const kn = { x: hp.x + TH * Math.sin(h), y: hp.y + TH * Math.cos(h) };
      const ft = { x: kn.x + SH * Math.sin(h + k), y: kn.y + SH * Math.cos(h + k) };
      return { kn, ft, a1: h, a2: h + k };
    };
    return {
      hip, L, shF, shB, hpF, hpB, neck: tl(4, 108), core: tl(14 * bulk, 72),
      aF: arm(shF, p.fs, p.fe), aB: arm(shB, p.bs, p.be),
      lF: leg(hpF, p.fh, p.fk), lB: leg(hpB, p.bh, p.bk),
      gF: dF >= dB - 3, gB: dB >= dF - 3
    };
  }

  // Bar bulat (anggota)
  // lorekan 3D (cahaya atas, bayang bawah) — gradien dicache supaya laju di telefon
  let SHADE = true;
  function shade(ctx, key, fill, x0, y0, x1, y1, lt, dk) {
    if (!SHADE || typeof fill !== 'string' || fill[0] !== '#') return fill;
    const gc = ctx.__gc || (ctx.__gc = new Map()), k = key + fill;
    let g = gc.get(k);
    if (!g) {
      g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, mix(fill, '#ffffff', lt)); g.addColorStop(0.42, fill); g.addColorStop(1, mix(fill, '#000000', dk));
      if (gc.size > 600) gc.clear();
      gc.set(k, g);
    }
    return g;
  }
  function bar(ctx, a, b, w, fill, out, hl) {
    const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy), an = Math.atan2(dy, dx);
    ctx.save();
    ctx.translate(a.x, a.y); ctx.rotate(an);
    rr(ctx, -w * 0.35, -w / 2, L + w * 0.7, w, w * 0.42);
    ctx.fillStyle = shade(ctx, 'b' + w, fill, 0, -w / 2, 0, w / 2, 0.24, 0.34); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = out; ctx.stroke();
    if (hl) { rr(ctx, w * 0.05, -w / 2 + 4, L * 0.75, w * 0.22, w * 0.11); ctx.fillStyle = hl; ctx.fill(); }
    ctx.restore();
  }
  function circle(ctx, x, y, r, fill, out) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill; ctx.fill();
    if (out) { ctx.lineWidth = 3.5; ctx.strokeStyle = out; ctx.stroke(); }
  }

  function drawLeg(ctx, hp, l, P, flat) {
    bar(ctx, hp, l.kn, 28, P.metal, P.out);
    // pelindung peha
    const m1 = { x: hp.x + (l.kn.x - hp.x) * 0.15, y: hp.y + (l.kn.y - hp.y) * 0.15 };
    const m2 = { x: hp.x + (l.kn.x - hp.x) * 0.82, y: hp.y + (l.kn.y - hp.y) * 0.82 };
    bar(ctx, m1, m2, 34, P.leg, P.out, P.legL);
    // betis (but)
    bar(ctx, l.kn, l.ft, 38, P.leg, P.out, P.legL);
    const s1 = { x: l.kn.x + (l.ft.x - l.kn.x) * 0.55, y: l.kn.y + (l.ft.y - l.kn.y) * 0.55 };
    const s2 = { x: l.kn.x + (l.ft.x - l.kn.x) * 0.8, y: l.kn.y + (l.ft.y - l.kn.y) * 0.8 };
    bar(ctx, s1, s2, 40, P.leg2, P.out);
    // lutut
    circle(ctx, l.kn.x, l.kn.y, 14, P.joint, P.out);
    circle(ctx, l.kn.x, l.kn.y, 6, P.leg2);
    // tapak kaki
    ctx.save();
    ctx.translate(l.ft.x, l.ft.y);
    if (!flat) ctx.rotate(-l.a2 * 0.85);
    ctx.beginPath();
    ctx.moveTo(-22, -8); ctx.lineTo(22, -8);
    ctx.quadraticCurveTo(40, -4, 40, FOOT);
    ctx.lineTo(-24, FOOT);
    ctx.quadraticCurveTo(-28, 2, -22, -8);
    ctx.closePath();
    ctx.fillStyle = P.metalD; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = P.out; ctx.stroke();
    rr(ctx, 10, -6, 28, 12, 6); ctx.fillStyle = P.leg; ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }

  const CORE_COLS = ['#5ff6ff', '#ff9f1c', '#ff3d3d', '#d65cff', '#ffe14d', '#e6fbff'];
  // ⛏️ mata gerudi berpusing (koordinat tempatan: x = arah tumbukan). big = saiz, spin = sudut alur
  function drawDrillBit(ctx, P, len, rad, spin, glow) {
    rr(ctx, -16, -rad - 1, 18, rad * 2 + 2, 6); ctx.fillStyle = P.accent; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = P.out; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-9, -rad + 3); ctx.lineTo(-9, rad - 3); ctx.lineWidth = 2.5; ctx.stroke();
    const cone = () => { ctx.beginPath(); ctx.moveTo(0, -rad); ctx.lineTo(len, 0); ctx.lineTo(0, rad); ctx.closePath(); };
    cone();
    const g = ctx.createLinearGradient(0, -rad, 0, rad); g.addColorStop(0, '#f4f7fb'); g.addColorStop(0.45, '#aeb8c6'); g.addColorStop(1, '#5d6676');
    if (glow) { ctx.save(); ctx.shadowColor = glow; ctx.shadowBlur = 18; ctx.fillStyle = g; ctx.fill(); ctx.restore(); } else { ctx.fillStyle = g; ctx.fill(); }
    // alur pilin berpusing
    ctx.save(); cone(); ctx.clip();
    const step = len / 4.2, off = ((spin % 1) + 1) % 1 * step;
    ctx.lineWidth = Math.max(3, rad * 0.32); ctx.strokeStyle = 'rgba(40,48,62,.55)';
    for (let x = -step + off; x < len + step; x += step) { ctx.beginPath(); ctx.moveTo(x, -rad); ctx.lineTo(x + step * 0.8, rad); ctx.stroke(); }
    ctx.lineWidth = Math.max(1.5, rad * 0.12); ctx.strokeStyle = 'rgba(255,255,255,.55)';
    for (let x = -step + off; x < len + step; x += step) { ctx.beginPath(); ctx.moveTo(x - 3, -rad); ctx.lineTo(x + step * 0.8 - 3, rad); ctx.stroke(); }
    ctx.restore();
    cone(); ctx.lineWidth = 4; ctx.strokeStyle = P.out; ctx.stroke();
  }
  function drawArm(ctx, sh, a, P, d, front, f) {
    const glove = front && d.gauntlet, solid = P.main === P.metal && P.main === P.accent;
    bar(ctx, sh, a.el, 24, P.metal, P.out);
    bar(ctx, a.el, a.hd, 33, P.main, P.out, P.mainL);
    const b1 = { x: a.el.x + (a.hd.x - a.el.x) * 0.62, y: a.el.y + (a.hd.y - a.el.y) * 0.62 };
    const b2 = { x: a.el.x + (a.hd.x - a.el.x) * 0.8, y: a.el.y + (a.hd.y - a.el.y) * 0.8 };
    bar(ctx, b1, b2, 35, P.accent, P.out);
    if (glove) bar(ctx, b1, a.hd, 41, solid ? P.main : '#cfd6e2', P.out, solid ? null : '#ffffff');
    circle(ctx, a.el.x, a.el.y, 12, P.joint, P.out);
    // penumbuk / cakar
    const ux = Math.sin(a.a2), uy = Math.cos(a.a2);
    const fx = a.hd.x + ux * 8, fy = a.hd.y + uy * 8;
    ctx.save();
    ctx.translate(fx, fy); ctx.rotate(Math.atan2(uy, ux));
    if (d.claws) {
      ctx.fillStyle = '#f4f1e8'; ctx.strokeStyle = P.out; ctx.lineWidth = 3;
      for (const y of [-11, 0, 11]) {
        ctx.beginPath(); ctx.moveTo(6, y - 5); ctx.lineTo(34, y + 1); ctx.lineTo(6, y + 5); ctx.closePath();
        ctx.fill(); ctx.stroke();
      }
    }
    if (d.drill && !d.boxing) {
      // ⛏️ tangan gerudi: berpusing laju bila menyerang
      const fast = f && (f.drillFast || /gerudi|drill|tunnel/.test(f.state || '') || f.state === 'special' || f.state === 'super');
      drawDrillBit(ctx, P, front ? 54 : 46, front ? 19 : 16, ((f && f.t) || 0) * (fast ? 9 : 1.6), fast ? P.glow : null);
    } else if (d.boxing) {
      // 🥊 sarung tinju kanggaru
      rr(ctx, -20, -15, 12, 30, 5); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = P.out; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(8, 0, 19, 20, 0, 0, Math.PI * 2);
      ctx.fillStyle = shade(ctx, 'box', d.boxing === true ? '#e63946' : d.boxing, 0, -20, 0, 20, 0.3, 0.3); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = P.out; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(2, -14, 9, 6, -0.4, 0, Math.PI * 2); ctx.fillStyle = d.boxing === true ? '#e63946' : d.boxing; ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(10, -6, 6, 4, -0.5, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fill();
    } else if (glove) {
      // Sarung Tangan Kosmik: krom dengan cincin 6 teras
      const base = ctx.globalAlpha, lit = f && f.coreLit != null ? f.coreLit : 6, gl = (f && f.coreGlow) || 0;
      rr(ctx, -21, -22, 46, 44, 12);
      ctx.fillStyle = solid ? P.main : '#e4e9f1'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = P.out; ctx.stroke();
      rr(ctx, 13, -20, 10, 40, 4); ctx.fillStyle = solid ? P.main : '#c3cbd8'; ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const an = -Math.PI / 2 + i * Math.PI / 3, cx = -3 + Math.cos(an) * 11.5, cy = Math.sin(an) * 11.5;
        ctx.globalAlpha = base * (i < lit ? 1 : 0.35);
        if (i < lit && !solid) { ctx.shadowColor = CORE_COLS[i]; ctx.shadowBlur = 6 + gl * 14; }
        circle(ctx, cx, cy, 4.6, solid ? P.main : CORE_COLS[i], P.out);
        ctx.shadowBlur = 0;
      }
      ctx.globalAlpha = base;
      if (!solid) { ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 6 + gl * 16; }
      circle(ctx, -3, 0, 5.5, solid ? P.main : '#ffffff', P.out);
      ctx.shadowBlur = 0;
    } else {
      rr(ctx, -15, -16, 31, 32, 9);
      ctx.fillStyle = P.metalD; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = P.out; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(8, -12); ctx.lineTo(8, 12); ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.restore();
  }

  function drawPad(ctx, sh, a, L, P, d, big) {
    ctx.save();
    ctx.translate(sh.x, sh.y);
    ctx.rotate(L * 0.8 + (a.a1 - 0.45) * 0.22);
    const s = big ? 1 : 0.9;
    ctx.scale(s, s);
    if (d.spikes) {
      ctx.beginPath(); ctx.moveTo(-14, -20); ctx.lineTo(-4, -46); ctx.lineTo(6, -20); ctx.closePath();
      ctx.fillStyle = P.accent; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = P.out; ctx.stroke();
    }
    rr(ctx, -30, -26, 60, 44, 17);
    ctx.fillStyle = P.main; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = P.out; ctx.stroke();
    rr(ctx, -22, -20, 32, 8, 4); ctx.fillStyle = P.mainL; ctx.fill();
    rr(ctx, -24, -4, 48, 8, 4); ctx.fillStyle = P.accent; ctx.fill(); ctx.lineWidth = 2.5; ctx.stroke();
    ctx.restore();
  }

  function drawTorso(ctx, J, P, d, f) {
    const bulk = d.bulk || 1;
    ctx.save();
    ctx.translate(J.hip.x, J.hip.y);
    ctx.rotate(J.L);
    // pinggul
    rr(ctx, -31, -14, 62, 32, 11);
    ctx.fillStyle = P.metalD; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = P.out; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-10, -6); ctx.lineTo(10, -6); ctx.lineTo(0, 12); ctx.closePath();
    ctx.fillStyle = P.accent; ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
    // pinggang
    rr(ctx, -21, -52, 42, 44, 8);
    ctx.fillStyle = P.joint; ctx.fill(); ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = P.metal; ctx.lineWidth = 3;
    for (const y of [-42, -32, -22]) { ctx.beginPath(); ctx.moveTo(-14, y); ctx.lineTo(14, y); ctx.stroke(); }
    // dada
    ctx.save();
    ctx.scale(bulk, 1);
    ctx.beginPath();
    ctx.moveTo(-34, -48);
    ctx.lineTo(34, -48);
    ctx.quadraticCurveTo(54, -72, 48, -106);
    ctx.lineTo(-44, -110);
    ctx.quadraticCurveTo(-52, -72, -34, -48);
    ctx.closePath();
    ctx.fillStyle = shade(ctx, 'chest', P.main, -10, -112, 10, -46, 0.2, 0.3); ctx.fill();
    ctx.lineWidth = 4 / bulk; ctx.strokeStyle = P.out; ctx.stroke();
    // plat dada
    ctx.beginPath();
    ctx.moveTo(-30, -96); ctx.lineTo(40, -94); ctx.lineTo(36, -80); ctx.lineTo(-28, -82); ctx.closePath();
    ctx.fillStyle = P.mainL; ctx.fill();
    // jalur V
    ctx.beginPath();
    ctx.moveTo(-26, -60); ctx.lineTo(0, -50); ctx.lineTo(30, -60); ctx.lineTo(30, -66); ctx.lineTo(0, -56); ctx.lineTo(-26, -66); ctx.closePath();
    ctx.fillStyle = P.accent; ctx.fill(); ctx.lineWidth = 2.5 / bulk; ctx.stroke();
    // 🐯 belang harimau
    if (d.stripes) {
      ctx.fillStyle = '#1b1b22';
      for (const [y, s2] of [[-102, 1], [-86, 1.15], [-70, 1]]) {
        ctx.beginPath(); ctx.moveTo(-46, y - 7); ctx.lineTo(-18 * s2, y); ctx.lineTo(-46, y + 7); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(50, y - 7); ctx.lineTo(28 * s2, y + 2); ctx.lineTo(50, y + 8); ctx.closePath(); ctx.fill();
      }
    }
    // 🧟 jaket SWAT + jahitan zombie
    if (d.swat) {
      rr(ctx, -30, -102, 66, 46, 8); ctx.fillStyle = P.metal; ctx.fill(); ctx.lineWidth = 3 / bulk; ctx.strokeStyle = P.out; ctx.stroke();
      ctx.font = 'bold 17px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = P.accent; textUp(ctx, 'SWAT', 3, -79, f);
      ctx.strokeStyle = P.out; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-40, -66); ctx.lineTo(-32, -96); ctx.stroke();
      for (const k of [0.2, 0.5, 0.8]) { const x = -40 + 8 * k, y = -66 - 30 * k; ctx.beginPath(); ctx.moveTo(x - 4, y - 1); ctx.lineTo(x + 4, y + 1); ctx.stroke(); }
    }
    // 🐻 tanda bulan sabit kuning di dada beruang madu
    if (d.bearchest) {
      ctx.beginPath(); ctx.moveTo(-26, -100); ctx.quadraticCurveTo(4, -76, 36, -100); ctx.quadraticCurveTo(4, -86, -26, -100); ctx.closePath();
      ctx.fillStyle = '#ffc84a'; ctx.fill(); ctx.lineWidth = 2.5 / bulk; ctx.strokeStyle = P.out; ctx.stroke();
    }
    // leher
    rr(ctx, -18, -122, 36, 16, 6);
    ctx.fillStyle = P.metal; ctx.fill(); ctx.lineWidth = 3.5 / bulk; ctx.stroke();
    // duri belakang
    if (d.spikes) {
      ctx.fillStyle = P.accent; ctx.strokeStyle = P.out; ctx.lineWidth = 3;
      for (const y of [-100, -80, -60]) {
        ctx.beginPath(); ctx.moveTo(-40, y - 8); ctx.lineTo(-68, y - 18); ctx.lineTo(-42, y + 8); ctx.closePath();
        ctx.fill(); ctx.stroke();
      }
    }
    ctx.restore();
    // teras tenaga
    const e = Math.min(1, (f.energy || 0) / 100);
    const full = e >= 1;
    const pulse = full ? 0.5 + 0.5 * Math.sin(f.t * 10) : 0;
    const cx = 14 * bulk, cy = -72;
    circle(ctx, cx, cy, 14, P.out);
    ctx.save();
    ctx.shadowColor = P.glow;
    ctx.shadowBlur = 10 + e * 18 + pulse * 16;
    circle(ctx, cx, cy, 10.5, P.glow);
    ctx.restore();
    ctx.globalAlpha *= 0.65 * (1 - e) + 0.05;
    circle(ctx, cx, cy, 10.5, '#1a2035');
    ctx.globalAlpha = f._alpha ?? 1;
    circle(ctx, cx - 3, cy - 3, 3.5, 'rgba(255,255,255,.85)');
    ctx.restore();
  }

  function drawHead(ctx, J, P, d, f) {
    ctx.save();
    ctx.translate(J.neck.x, J.neck.y);
    ctx.rotate(J.L + (f.pose.head || 0));
    const type = d.head || 'visor';
    const glowOn = () => { ctx.shadowColor = P.glow; ctx.shadowBlur = 14; };
    const glowOff = () => { ctx.shadowBlur = 0; };
    ctx.lineWidth = 4; ctx.strokeStyle = P.out;
    if (type === 'jelly') {
      // 🪼 kepala jellyfish: loceng lutsinar bercahaya
      rr(ctx, -18, -36, 42, 38, 14);
      ctx.fillStyle = P.metal; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = P.out; ctx.stroke();
      glowOn(); rr(ctx, 4, -24, 20, 9, 4); ctx.fillStyle = P.glow; ctx.fill(); glowOff();
      ctx.beginPath(); ctx.moveTo(-42, -30); ctx.bezierCurveTo(-46, -100, 48, -100, 44, -30);
      for (let i = 0; i < 6; i++) { const xa = 44 - i * (86 / 6); ctx.quadraticCurveTo(xa - 86 / 12, -20, xa - 86 / 6, -30); }
      ctx.closePath();
      ctx.save(); ctx.globalAlpha *= 0.8; ctx.fillStyle = P.main; ctx.fill(); ctx.restore();
      ctx.lineWidth = 4; ctx.strokeStyle = P.out; ctx.stroke();
      glowOn();
      circle(ctx, -14, -66, 6, P.glow); circle(ctx, 10, -72, 5, P.glow); circle(ctx, 26, -54, 4, P.glow); circle(ctx, -26, -46, 4, P.glow);
      glowOff();
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.ellipse(-24, -66, 6, 13, -0.5, 0, Math.PI * 2); ctx.fill();
    } else if (type === 'visor' || type === 'antena' || type === 'mahkota') {
      if (type === 'antena') {
        ctx.lineWidth = 4;
        for (const [x, tx] of [[-8, -22], [8, 4]]) {
          ctx.beginPath(); ctx.moveTo(x, -38); ctx.lineTo(tx, -66); ctx.strokeStyle = P.out; ctx.stroke();
          circle(ctx, tx, -66, 5, P.accent, P.out);
        }
      }
      if (type === 'mahkota') {
        ctx.beginPath();
        ctx.moveTo(-20, -38); ctx.lineTo(-18, -66); ctx.lineTo(-8, -48); ctx.lineTo(2, -72); ctx.lineTo(10, -48); ctx.lineTo(20, -66); ctx.lineTo(22, -38);
        ctx.closePath(); ctx.fillStyle = '#f5c518'; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = P.out; ctx.stroke();
      }
      if (type === 'visor') {
        ctx.beginPath(); ctx.moveTo(-10, -40); ctx.lineTo(-2, -64); ctx.lineTo(10, -40); ctx.closePath();
        ctx.fillStyle = P.accent; ctx.fill(); ctx.lineWidth = 3.5; ctx.stroke();
      }
      rr(ctx, -22, -46, 46, 48, 16);
      ctx.fillStyle = P.main; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = P.out; ctx.stroke();
      rr(ctx, -16, -42, 24, 8, 4); ctx.fillStyle = P.mainL; ctx.fill();
      // pelindung muka
      ctx.beginPath(); ctx.moveTo(6, -6); ctx.lineTo(28, -12); ctx.lineTo(28, -24); ctx.lineTo(8, -22); ctx.closePath();
      ctx.fillStyle = P.metal; ctx.fill(); ctx.lineWidth = 3.5; ctx.stroke();
      // visor bercahaya
      glowOn(); rr(ctx, 2, -36, 26, 11, 5); ctx.fillStyle = P.glow; ctx.fill(); glowOff();
      ctx.lineWidth = 3; ctx.stroke();
      // telinga
      circle(ctx, -6, -22, 8, P.accent, P.out);
    } else if (type === 'pelangi') {
      // 😊 kepala bermuka + 🌈 topi pelangi (rekaan Syahmi)
      rr(ctx, -22, -46, 48, 48, 18);
      ctx.fillStyle = P.main; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = P.out; ctx.stroke();
      rr(ctx, -4, -38, 30, 32, 11); ctx.fillStyle = '#fff4cc'; ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
      circle(ctx, 5, -27, 5.5, '#ffffff', P.out); circle(ctx, 18, -27, 5.5, '#ffffff', P.out);
      circle(ctx, 6.5, -26.5, 2.6, P.out); circle(ctx, 19.5, -26.5, 2.6, P.out);
      ctx.beginPath(); ctx.arc(12, -17, 7, 0.15 * Math.PI, 0.85 * Math.PI); ctx.lineWidth = 3; ctx.strokeStyle = P.out; ctx.stroke();
      circle(ctx, 0, -15, 3, 'rgba(255,120,140,.7)'); circle(ctx, 24, -15, 3, 'rgba(255,120,140,.7)');
      const RB = ['#ff3d3d', '#ff9f1c', '#ffe14d', '#3ddc84', '#2f7de1', '#8e44ad'];
      const dome = () => { ctx.beginPath(); ctx.moveTo(-20, -48); ctx.bezierCurveTo(-20, -86, 24, -86, 24, -48); ctx.closePath(); };
      ctx.save(); dome(); ctx.clip();
      for (let i = 0; i < 6; i++) { ctx.fillStyle = RB[i]; ctx.fillRect(-24, -80 + i * 5.6, 52, 6.2); }
      ctx.restore();
      dome(); ctx.lineWidth = 3.5; ctx.strokeStyle = P.out; ctx.stroke();
      rr(ctx, -30, -53, 66, 9, 4.5); ctx.fillStyle = '#ff3d3d'; ctx.fill(); ctx.lineWidth = 3.5; ctx.stroke();
      circle(ctx, 2, -79, 6, '#ffffff', P.out);
    } else if (type === 'mono') {
      circle(ctx, 0, -22, 26, P.main, P.out);
      rr(ctx, -14, -44, 20, 7, 3.5); ctx.fillStyle = P.mainL; ctx.fill();
      circle(ctx, 12, -24, 12, P.out);
      glowOn(); circle(ctx, 13, -24, 8, P.glow); glowOff();
      circle(ctx, 16, -27, 2.5, '#ffffff');
      ctx.beginPath(); ctx.moveTo(-26, -14); ctx.lineTo(26, -10); ctx.lineWidth = 3; ctx.strokeStyle = P.out; ctx.stroke();
    } else if (type === 'kotak') {
      ctx.beginPath(); ctx.moveTo(-4, -40); ctx.quadraticCurveTo(-14, -52, -4, -58); ctx.quadraticCurveTo(6, -64, -2, -72);
      ctx.lineWidth = 3.5; ctx.strokeStyle = P.out; ctx.stroke();
      circle(ctx, -2, -73, 5, P.accent, P.out);
      rr(ctx, -22, -42, 48, 42, 5);
      ctx.fillStyle = P.main; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = P.out; ctx.stroke();
      circle(ctx, 6, -26, 8, '#ffffff', P.out); circle(ctx, 22, -26, 7, '#ffffff', P.out);
      glowOn(); circle(ctx, 8, -26, 3.5, P.glow); circle(ctx, 23, -26, 3, P.glow); glowOff();
      ctx.beginPath(); ctx.moveTo(4, -10); ctx.lineTo(24, -10); ctx.lineWidth = 3; ctx.stroke();
      for (const x of [9, 14, 19]) { ctx.beginPath(); ctx.moveTo(x, -13); ctx.lineTo(x, -7); ctx.stroke(); }
      circle(ctx, -14, -36, 2.5, P.out); circle(ctx, -14, -8, 2.5, P.out);
    } else if (type === 'badak') {
      // kepala badak: tanduk besar di hadapan
      rr(ctx, -24, -44, 52, 48, 14);
      ctx.fillStyle = P.main; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = P.out; ctx.stroke();
      rr(ctx, -18, -40, 26, 8, 4); ctx.fillStyle = P.mainL; ctx.fill();
      ctx.beginPath(); ctx.moveTo(10, -4); ctx.lineTo(34, -8); ctx.lineTo(34, -26); ctx.lineTo(12, -24); ctx.closePath();
      ctx.fillStyle = P.metal; ctx.fill(); ctx.lineWidth = 3.5; ctx.stroke();
      ctx.fillStyle = '#f2ead8';
      ctx.beginPath(); ctx.moveTo(24, -24); ctx.quadraticCurveTo(40, -36, 46, -64); ctx.quadraticCurveTo(30, -44, 14, -32); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(4, -40); ctx.quadraticCurveTo(12, -50, 14, -62); ctx.quadraticCurveTo(18, -48, 16, -40); ctx.closePath(); ctx.fill(); ctx.stroke();
      glowOn(); rr(ctx, 2, -36, 16, 7, 3.5); ctx.fillStyle = P.glow; ctx.fill(); glowOff();
      circle(ctx, -8, -20, 7, P.accent, P.out);
    } else if (type === 'kilat') {
      // dua antena berbentuk kilat
      ctx.fillStyle = P.accent; ctx.strokeStyle = P.out; ctx.lineWidth = 3;
      for (const [x, s2] of [[-10, -1], [6, 1]]) {
        ctx.beginPath();
        ctx.moveTo(x, -40); ctx.lineTo(x + s2 * 8 - 6, -58); ctx.lineTo(x + s2 * 2, -56); ctx.lineTo(x + s2 * 10 - 8, -78);
        ctx.lineTo(x + s2 * 4 + 4, -54); ctx.lineTo(x + s2 * 10 - 2, -56); ctx.lineTo(x + 6, -40); ctx.closePath();
        ctx.fill(); ctx.stroke();
      }
      rr(ctx, -20, -44, 44, 44, 18);
      ctx.fillStyle = P.main; ctx.fill(); ctx.lineWidth = 4; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-2, -36); ctx.lineTo(28, -30); ctx.lineTo(28, -14); ctx.lineTo(4, -10); ctx.closePath();
      ctx.fillStyle = P.metalD; ctx.fill(); ctx.lineWidth = 3.5; ctx.stroke();
      glowOn(); ctx.beginPath(); ctx.moveTo(4, -30); ctx.lineTo(26, -26); ctx.lineTo(24, -20); ctx.lineTo(6, -22); ctx.closePath(); ctx.fillStyle = P.glow; ctx.fill(); glowOff();
    } else if (type === 'pendekar') {
      // topi keledar pendekar dengan jambul berkibar
      ctx.lineCap = 'round';
      ctx.strokeStyle = P.out; ctx.lineWidth = 15;
      ctx.beginPath(); ctx.moveTo(-2, -44); ctx.quadraticCurveTo(-34, -64 + Math.sin(f.t * 6) * 4, -56, -34 + Math.sin(f.t * 6 + 1) * 6); ctx.stroke();
      ctx.strokeStyle = P.accent; ctx.lineWidth = 9; ctx.stroke();
      rr(ctx, -22, -46, 46, 48, 14);
      ctx.fillStyle = P.main; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = P.out; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-22, -24); ctx.lineTo(24, -24); ctx.lineTo(24, -4); ctx.lineTo(4, 0); ctx.lineTo(-22, -6); ctx.closePath();
      ctx.fillStyle = P.metalD; ctx.fill(); ctx.lineWidth = 3.5; ctx.stroke();
      glowOn(); ctx.beginPath(); ctx.moveTo(6, -34); ctx.lineTo(24, -30); ctx.lineTo(8, -28); ctx.closePath(); ctx.fillStyle = P.glow; ctx.fill(); glowOff();
      ctx.fillStyle = P.accent; ctx.beginPath(); ctx.moveTo(-14, -46); ctx.lineTo(-4, -60); ctx.lineTo(2, -46); ctx.closePath(); ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
    } else if (type === 'kristal') {
      // kepala dengan serpihan kristal
      ctx.fillStyle = '#e9fbff'; ctx.strokeStyle = P.out; ctx.lineWidth = 3;
      for (const [x, h, w] of [[-12, 30, 7], [0, 42, 8], [12, 28, 7]]) {
        ctx.beginPath(); ctx.moveTo(x - w, -38); ctx.lineTo(x, -38 - h); ctx.lineTo(x + w, -38); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(-22, -6); ctx.lineTo(-24, -32); ctx.lineTo(-8, -46); ctx.lineTo(14, -46); ctx.lineTo(28, -30); ctx.lineTo(26, -6); ctx.lineTo(4, 2); ctx.closePath();
      ctx.fillStyle = P.main; ctx.fill(); ctx.lineWidth = 4; ctx.stroke();
      glowOn(); rr(ctx, 4, -32, 22, 9, 4.5); ctx.fillStyle = P.glow; ctx.fill(); glowOff();
      ctx.lineWidth = 3; ctx.stroke();
    } else if (type === 'helang') {
      // helang: paruh tajam & jambul bulu
      ctx.fillStyle = P.accent; ctx.strokeStyle = P.out; ctx.lineWidth = 3;
      for (const [x, h] of [[-18, 26], [-8, 32], [2, 24]]) { ctx.beginPath(); ctx.moveTo(x - 6, -38); ctx.lineTo(x - 14, -38 - h); ctx.lineTo(x + 6, -40); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      rr(ctx, -22, -46, 44, 46, 16);
      ctx.fillStyle = P.main; ctx.fill(); ctx.lineWidth = 4; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(14, -30); ctx.quadraticCurveTo(44, -28, 46, -12); ctx.quadraticCurveTo(30, -14, 14, -8); ctx.closePath();
      ctx.fillStyle = '#ffcf3a'; ctx.fill(); ctx.lineWidth = 3.5; ctx.stroke();
      glowOn(); ctx.beginPath(); ctx.moveTo(0, -36); ctx.lineTo(20, -32); ctx.lineTo(4, -28); ctx.closePath(); ctx.fillStyle = P.glow; ctx.fill(); glowOff();
    } else if (type === 'jerung') {
      // jerung: muncung panjang, sirip & gigi
      ctx.beginPath(); ctx.moveTo(-14, -40); ctx.lineTo(-30, -78); ctx.lineTo(4, -44); ctx.closePath();
      ctx.fillStyle = P.mainD; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = P.out; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-22, -4); ctx.quadraticCurveTo(-26, -44, 8, -44); ctx.quadraticCurveTo(44, -40, 52, -16); ctx.lineTo(40, -6); ctx.lineTo(-10, 0); ctx.closePath();
      ctx.fillStyle = P.main; ctx.fill(); ctx.lineWidth = 4; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-6, -2); ctx.lineTo(44, -10); ctx.lineTo(36, 4); ctx.lineTo(0, 6); ctx.closePath(); ctx.fillStyle = '#f2f6fa'; ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#ffffff'; for (const x of [10, 18, 26, 34]) { ctx.beginPath(); ctx.moveTo(x - 3, -9); ctx.lineTo(x, -2); ctx.lineTo(x + 3, -9); ctx.closePath(); ctx.fill(); }
      glowOn(); circle(ctx, 22, -28, 5, P.glow); glowOff();
      ctx.strokeStyle = P.out; ctx.lineWidth = 2.5; for (const x of [-10, -4, 2]) { ctx.beginPath(); ctx.moveTo(x, -26); ctx.lineTo(x - 3, -14); ctx.stroke(); }
    } else if (type === 'gorila') {
      // gorila: kepala lebar, kening tebal
      rr(ctx, -26, -44, 56, 48, 18);
      ctx.fillStyle = P.main; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = P.out; ctx.stroke();
      rr(ctx, -20, -40, 50, 12, 6); ctx.fillStyle = P.mainD; ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
      rr(ctx, -4, -24, 34, 26, 10); ctx.fillStyle = P.metal; ctx.fill(); ctx.lineWidth = 3.5; ctx.stroke();
      glowOn(); circle(ctx, 6, -30, 3.5, P.glow); circle(ctx, 22, -30, 3.5, P.glow); glowOff();
      ctx.beginPath(); ctx.moveTo(4, -8); ctx.lineTo(24, -8); ctx.lineWidth = 3; ctx.strokeStyle = P.out; ctx.stroke();
    } else if (type === 'magnet') {
      // magnet ladam di atas kepala
      ctx.lineCap = 'butt';
      ctx.strokeStyle = P.out; ctx.lineWidth = 16;
      ctx.beginPath(); ctx.arc(0, -52, 16, Math.PI, 0); ctx.stroke();
      ctx.strokeStyle = P.metal; ctx.lineWidth = 10; ctx.stroke();
      rr(ctx, -24, -54, 14, 12, 2); ctx.fillStyle = '#ff3d3d'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = P.out; ctx.stroke();
      rr(ctx, 10, -54, 14, 12, 2); ctx.fillStyle = '#3d8bff'; ctx.fill(); ctx.stroke();
      ctx.lineCap = 'round';
      rr(ctx, -22, -44, 46, 44, 12);
      ctx.fillStyle = P.main; ctx.fill(); ctx.lineWidth = 4; ctx.stroke();
      glowOn(); rr(ctx, 2, -32, 24, 9, 4.5); ctx.fillStyle = P.glow; ctx.fill(); glowOff();
      ctx.lineWidth = 3; ctx.stroke();
    } else if (type === 'gerudi') {
      // ⛏️ topi keledar pelombong dengan gerudi di atas & lampu kepala
      ctx.save(); ctx.translate(2, -58); ctx.rotate(-Math.PI / 2 - 0.12);
      drawDrillBit(ctx, P, 40, 13, f.t * 2.2, null);
      ctx.restore();
      rr(ctx, -22, -44, 48, 46, 15);
      ctx.fillStyle = P.metal; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = P.out; ctx.stroke();
      // topi keledar
      ctx.beginPath(); ctx.moveTo(-28, -30); ctx.quadraticCurveTo(-26, -66, 4, -66); ctx.quadraticCurveTo(32, -66, 34, -30); ctx.closePath();
      ctx.fillStyle = P.main; ctx.fill(); ctx.lineWidth = 4; ctx.stroke();
      rr(ctx, -32, -34, 72, 9, 4); ctx.fillStyle = P.main; ctx.fill(); ctx.lineWidth = 3.5; ctx.stroke();
      rr(ctx, -16, -60, 22, 6, 3); ctx.fillStyle = P.mainL; ctx.fill();
      // jalur amaran
      ctx.save(); ctx.beginPath(); ctx.moveTo(-28, -30); ctx.quadraticCurveTo(-26, -66, 4, -66); ctx.quadraticCurveTo(32, -66, 34, -30); ctx.closePath(); ctx.clip();
      ctx.fillStyle = P.out; for (let x = -30; x < 40; x += 14) { ctx.beginPath(); ctx.moveTo(x, -44); ctx.lineTo(x + 7, -44); ctx.lineTo(x + 1, -36); ctx.lineTo(x - 6, -36); ctx.closePath(); ctx.fill(); }
      ctx.restore();
      // lampu kepala
      glowOn(); circle(ctx, 22, -48, 7, '#fff6c4', P.out); glowOff();
      ctx.save(); ctx.globalAlpha *= 0.18; ctx.beginPath(); ctx.moveTo(26, -52); ctx.lineTo(90, -70); ctx.lineTo(90, -26); ctx.lineTo(26, -44); ctx.closePath(); ctx.fillStyle = '#fff6c4'; ctx.fill(); ctx.restore();
      // mata (goggle)
      glowOn(); rr(ctx, 4, -24, 24, 10, 5); ctx.fillStyle = P.glow; ctx.fill(); glowOff(); ctx.lineWidth = 3; ctx.strokeStyle = P.out; ctx.stroke();
      // dagu besi
      rr(ctx, 6, -10, 22, 10, 4); ctx.fillStyle = P.accent; ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
    } else if (type === 'gergaji') {
      // jambul mata gergaji yang berpusing
      ctx.save(); ctx.translate(-4, -50); ctx.rotate(f.t * 6);
      ctx.beginPath();
      for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 14 : 22; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
      ctx.closePath(); ctx.fillStyle = '#d7dde8'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = P.out; ctx.stroke();
      circle(ctx, 0, 0, 5, P.accent, P.out);
      ctx.restore();
      rr(ctx, -22, -42, 46, 44, 14);
      ctx.fillStyle = P.main; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = P.out; ctx.stroke();
      glowOn(); ctx.beginPath(); ctx.moveTo(2, -30); ctx.lineTo(26, -26); ctx.lineTo(24, -18); ctx.lineTo(4, -20); ctx.closePath(); ctx.fillStyle = P.glow; ctx.fill(); glowOff();
    } else if (type === 'gajah') {
      // 🐘 gajah: telinga lebar, belalai panjang, gading & hiasan emas di dahi
      const flap = Math.sin(f.t * 3) * 0.08;
      ctx.save(); ctx.translate(-10, -30); ctx.rotate(flap);
      ctx.beginPath(); ctx.moveTo(4, -22); ctx.bezierCurveTo(-30, -40, -62, -18, -54, 14); ctx.bezierCurveTo(-48, 40, -14, 40, 2, 18); ctx.closePath();
      ctx.fillStyle = P.mainD; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = P.out; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-2, -14); ctx.bezierCurveTo(-26, -28, -50, -12, -44, 10); ctx.bezierCurveTo(-38, 28, -16, 28, -4, 12); ctx.closePath();
      ctx.fillStyle = '#f3a6b8'; ctx.fill();
      ctx.restore();
      rr(ctx, -22, -50, 52, 52, 22);
      ctx.fillStyle = P.main; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = P.out; ctx.stroke();
      rr(ctx, -14, -44, 26, 8, 4); ctx.fillStyle = P.mainL; ctx.fill();
      // belalai (berayun sedikit)
      const sw = Math.sin(f.t * 2.2) * 6;
      ctx.beginPath(); ctx.moveTo(22, -26); ctx.bezierCurveTo(48, -26, 60, -10, 62 + sw * 0.5, 8); ctx.quadraticCurveTo(64 + sw, 24, 78 + sw, 18); ctx.quadraticCurveTo(86 + sw, 12, 84 + sw, 2);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 22; ctx.strokeStyle = P.out; ctx.stroke();
      ctx.lineWidth = 15; ctx.strokeStyle = P.main; ctx.stroke();
      ctx.strokeStyle = P.mainD; ctx.lineWidth = 2.5;
      for (const [x, y, a] of [[40, -22, 1.92], [52, -13, 2.36], [59, -1, 2.8], [62, 11, 3.05]]) { const c = Math.cos(a) * 6.5, sn = Math.sin(a) * 6.5; ctx.beginPath(); ctx.moveTo(x - c, y - sn); ctx.lineTo(x + c, y + sn); ctx.stroke(); }
      circle(ctx, 84 + sw, 1, 4, P.mainD);
      // gading
      ctx.beginPath(); ctx.moveTo(18, -8); ctx.quadraticCurveTo(30, 6, 48, 2); ctx.quadraticCurveTo(32, -4, 24, -12); ctx.closePath();
      ctx.fillStyle = '#fffaf0'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = P.out; ctx.stroke();
      // mata & hiasan emas
      circle(ctx, 12, -30, 6.5, '#ffffff', P.out); glowOn(); circle(ctx, 13.5, -30, 3.4, P.glow); glowOff();
      rr(ctx, -12, -58, 36, 11, 5); ctx.fillStyle = P.accent; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = P.out; ctx.stroke();
      glowOn(); circle(ctx, 6, -53, 4.5, '#ff3d7f', P.out); glowOff();
    } else if (type === 'harimau') {
      // 🐯 harimau: telinga bulat, belang hitam, muncung putih & misai
      for (const x of [-12, 12]) { circle(ctx, x, -46, 10, P.main, P.out); circle(ctx, x, -45, 5, '#fff3e0'); }
      rr(ctx, -22, -48, 50, 50, 18);
      ctx.fillStyle = P.main; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = P.out; ctx.stroke();
      ctx.fillStyle = '#1b1b22';
      for (const [x, w] of [[-4, 5], [6, 4], [-14, 4]]) { ctx.beginPath(); ctx.moveTo(x - w, -48); ctx.lineTo(x, -34); ctx.lineTo(x + w, -48); ctx.closePath(); ctx.fill(); }
      for (const y of [-30, -18]) { ctx.beginPath(); ctx.moveTo(-22, y - 4); ctx.lineTo(-8, y); ctx.lineTo(-22, y + 4); ctx.closePath(); ctx.fill(); }
      ctx.beginPath(); ctx.ellipse(20, -12, 15, 11, 0, 0, Math.PI * 2); ctx.fillStyle = '#fff8ee'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = P.out; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(26, -22); ctx.lineTo(36, -22); ctx.lineTo(31, -15); ctx.closePath(); ctx.fillStyle = '#ff7a9a'; ctx.fill(); ctx.lineWidth = 2.5; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(31, -15); ctx.lineTo(31, -9); ctx.moveTo(24, -6); ctx.quadraticCurveTo(31, -2, 37, -7); ctx.stroke();
      ctx.lineWidth = 2; for (const dy of [-4, 2]) { ctx.beginPath(); ctx.moveTo(36, -12 + dy); ctx.lineTo(52, -15 + dy * 1.8); ctx.stroke(); }
      glowOn(); ctx.beginPath(); ctx.moveTo(6, -34); ctx.lineTo(22, -32); ctx.lineTo(10, -26); ctx.closePath(); ctx.fillStyle = P.glow; ctx.fill(); glowOff();
      ctx.lineWidth = 2.5; ctx.strokeStyle = P.out; ctx.stroke();
    } else if (type === 'beruang') {
      // 🐻 beruang madu: telinga bulat kecil & muncung perang muda
      for (const x of [-14, 8]) { circle(ctx, x, -44, 10, P.main, P.out); circle(ctx, x, -43, 5, P.accent); }
      rr(ctx, -22, -46, 50, 48, 22);
      ctx.fillStyle = P.main; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = P.out; ctx.stroke();
      rr(ctx, -14, -40, 24, 7, 3.5); ctx.fillStyle = P.mainL; ctx.fill();
      ctx.beginPath(); ctx.ellipse(20, -14, 16, 12, 0, 0, Math.PI * 2); ctx.fillStyle = '#e9b97a'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = P.out; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(31, -20, 6.5, 5, 0, 0, Math.PI * 2); ctx.fillStyle = '#1b1b22'; ctx.fill();
      circle(ctx, 29, -22, 1.8, 'rgba(255,255,255,.8)');
      ctx.beginPath(); ctx.moveTo(31, -15); ctx.lineTo(31, -10); ctx.moveTo(22, -8); ctx.quadraticCurveTo(30, -2, 37, -8); ctx.lineWidth = 2.5; ctx.strokeStyle = P.out; ctx.stroke();
      circle(ctx, 10, -30, 5.5, '#ffffff', P.out); glowOn(); circle(ctx, 11.5, -30, 2.8, P.glow); glowOff();
    } else if (type === 'kanggaru') {
      // 🦘 kanggaru: telinga panjang tegak & muncung
      const tw = Math.sin(f.t * 4) * 0.06;
      for (const [x, a] of [[-10, -0.25], [4, 0.05]]) {
        ctx.save(); ctx.translate(x, -38); ctx.rotate(a + tw);
        ctx.beginPath(); ctx.ellipse(0, -22, 9, 24, 0, 0, Math.PI * 2); ctx.fillStyle = P.main; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = P.out; ctx.stroke();
        ctx.beginPath(); ctx.ellipse(0, -22, 4.5, 16, 0, 0, Math.PI * 2); ctx.fillStyle = '#f3c9a4'; ctx.fill();
        ctx.restore();
      }
      ctx.beginPath(); ctx.moveTo(-20, -4); ctx.quadraticCurveTo(-26, -40, 0, -44); ctx.quadraticCurveTo(22, -46, 34, -30); ctx.quadraticCurveTo(48, -22, 46, -12);
      ctx.quadraticCurveTo(44, -2, 30, -2); ctx.lineTo(4, 2); ctx.closePath();
      ctx.fillStyle = P.main; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = P.out; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(10, -6); ctx.quadraticCurveTo(28, -14, 44, -12); ctx.quadraticCurveTo(42, -2, 30, -2); ctx.lineTo(10, 0); ctx.closePath(); ctx.fillStyle = '#f3c9a4'; ctx.fill(); ctx.lineWidth = 2.5; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(44, -18, 5, 4, 0, 0, Math.PI * 2); ctx.fillStyle = '#1b1b22'; ctx.fill();
      circle(ctx, 14, -30, 5.5, '#ffffff', P.out); glowOn(); circle(ctx, 15.5, -30, 2.8, P.glow); glowOff();
    } else if (type === 'zombie') {
      // 🧟 MONSTER SWAT: kepala zombie robot (hijau, jahitan, mata tak sama) bertopi keledar SWAT
      rr(ctx, -22, -46, 50, 48, 14);
      ctx.fillStyle = P.main; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = P.out; ctx.stroke();
      rr(ctx, -16, -12, 16, 12, 4); ctx.fillStyle = P.mainD; ctx.fill();
      // jahitan
      ctx.lineWidth = 2.5; ctx.strokeStyle = P.out;
      ctx.beginPath(); ctx.moveTo(-18, -30); ctx.lineTo(4, -24); ctx.stroke();
      for (const x of [-14, -8, -2]) { const y = -30 + (x + 18) * 0.27; ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x + 1, y + 4); ctx.stroke(); }
      // mulut gigi bergerigi
      rr(ctx, 6, -13, 22, 9, 3); ctx.fillStyle = '#20283a'; ctx.fill(); ctx.lineWidth = 2.5; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(7, -12); for (let i = 0; i < 5; i++) { ctx.lineTo(9 + i * 4, -8); ctx.lineTo(11 + i * 4, -12); } ctx.closePath(); ctx.fillStyle = '#f4f0dc'; ctx.fill();
      // mata: satu besar bercahaya, satu kecil
      circle(ctx, 16, -26, 7.5, '#ffffff', P.out); glowOn(); circle(ctx, 17.5, -26, 4.2, P.glow); glowOff();
      circle(ctx, 3, -25, 4.5, '#ffffff', P.out); circle(ctx, 3.5, -24.5, 2.2, '#20283a');
      // topi keledar SWAT
      ctx.beginPath(); ctx.moveTo(-28, -34); ctx.quadraticCurveTo(-26, -66, 4, -66); ctx.quadraticCurveTo(32, -66, 34, -36); ctx.closePath();
      ctx.fillStyle = P.metal; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = P.out; ctx.stroke();
      rr(ctx, -30, -40, 66, 9, 4); ctx.fillStyle = P.metalD; ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
      rr(ctx, -12, -62, 30, 7, 3); ctx.fillStyle = P.accent; ctx.fill();
      ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffffff'; textUp(ctx, 'SWAT', 4, -49, f);
      // 👑 mahkota KING ZOMBIE di atas topi keledar
      ctx.beginPath(); ctx.moveTo(-16, -62); ctx.lineTo(-18, -86); ctx.lineTo(-7, -72); ctx.lineTo(4, -92); ctx.lineTo(15, -72); ctx.lineTo(26, -86); ctx.lineTo(24, -62); ctx.closePath();
      ctx.fillStyle = '#f5c518'; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = P.out; ctx.stroke();
      rr(ctx, -17, -67, 42, 7, 3); ctx.fillStyle = '#d9a400'; ctx.fill(); ctx.lineWidth = 2.5; ctx.stroke();
      for (const [x, y, c] of [[-18, -86, '#ff3b5c'], [4, -92, '#7dff6b'], [26, -86, '#3bb2ff']]) circle(ctx, x, y, 3.6, c, P.out);
      glowOn(); circle(ctx, 4, -64, 3.2, P.glow); glowOff();
    } else if (type === 'raksasa') {
      if (d.horns) {
        ctx.fillStyle = '#f4ecd8'; ctx.strokeStyle = P.out; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(-14, -36); ctx.quadraticCurveTo(-40, -50, -40, -76); ctx.quadraticCurveTo(-26, -56, -2, -42); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      // duri kepala
      ctx.fillStyle = P.accent; ctx.strokeStyle = P.out; ctx.lineWidth = 3;
      for (const [x, y] of [[-20, -32], [-10, -42], [2, -46]]) {
        ctx.beginPath(); ctx.moveTo(x - 6, y + 6); ctx.lineTo(x - 10, y - 14); ctx.lineTo(x + 8, y + 4); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      // kepala & muncung
      ctx.beginPath();
      ctx.moveTo(-22, -4); ctx.quadraticCurveTo(-26, -40, 4, -42);
      ctx.quadraticCurveTo(30, -40, 42, -22); ctx.lineTo(44, -12); ctx.lineTo(10, -10); ctx.closePath();
      ctx.fillStyle = P.main; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = P.out; ctx.stroke();
      // rahang
      ctx.beginPath(); ctx.moveTo(-14, -4); ctx.lineTo(10, -8); ctx.lineTo(40, -8); ctx.quadraticCurveTo(34, 6, 8, 6); ctx.quadraticCurveTo(-10, 6, -14, -4); ctx.closePath();
      ctx.fillStyle = P.mainD; ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      for (const x of [16, 24, 32]) { ctx.beginPath(); ctx.moveTo(x - 3, -11); ctx.lineTo(x, -4); ctx.lineTo(x + 3, -11); ctx.closePath(); ctx.fill(); }
      // mata
      glowOn();
      ctx.beginPath(); ctx.moveTo(10, -30); ctx.lineTo(28, -26); ctx.lineTo(12, -22); ctx.closePath(); ctx.fillStyle = P.glow; ctx.fill();
      glowOff();
    }
    ctx.restore();
  }

  // 🪼 sesungut jellyfish (di belakang badan)
  function drawTentacles(ctx, J, P, t) {
    const x0 = J.neck.x, y0 = J.neck.y - 30;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = 0; i < 6; i++) {
      const sx = x0 - 38 + i * 12, len = 120 + (i % 3) * 32;
      ctx.beginPath(); ctx.moveTo(sx, y0);
      for (let k = 1; k <= 7; k++) { const u = k / 7; ctx.lineTo(sx - u * 46 + Math.sin(t * 3 + i * 1.3 + k * 0.9) * 11 * u, y0 + u * len); }
      ctx.lineWidth = i % 2 ? 7 : 10; ctx.strokeStyle = P.out; ctx.stroke();
      ctx.lineWidth = i % 2 ? 3.5 : 6; ctx.strokeStyle = i % 2 ? P.glow : P.main; ctx.stroke();
    }
    ctx.restore();
  }
  // tulisan yang tak terbalik walaupun robot menghadap kiri
  function textUp(ctx, str, x, y, f) {
    ctx.save(); ctx.translate(x, y); if (f && f.facing < 0) ctx.scale(-1, 1); ctx.fillText(str, 0, 0); ctx.restore();
  }
  // 👑 jubah raja (KING ZOMBIE): ungu dengan tepi emas & kolar bulu putih, berkibar di belakang
  // ───── 🦸 JUBAH (rekaan asli): pelbagai jenis, berkibar di belakang robot ─────
  function drawCape(ctx, J, t, kind, col) {
    kind = typeof kind === 'string' ? kind : 'raja';
    const sw = Math.sin(t * 2.2) * 10, top = { x: (J.shB.x + J.shF.x) / 2 - 10, y: (J.shB.y + J.shF.y) / 2 + 4 };
    const hx = J.hip.x, BL = { x: hx - 138 + sw * 1.4, y: -8 }, BC = { x: hx - 70 + sw * 0.7, y: 2 }, BR = { x: hx - 2, y: -16 };
    const c = /^#[0-9a-f]{6}$/i.test(col || '') ? col : '#e63946';
    // tepi bawah jubah ikut jenis: lurus, api, ais, kilat, koyak
    const N = 12, bottom = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), e = u * u;
      let x = BL.x * a + BC.x * b + BR.x * e, y = BL.y * a + BC.y * b + BR.y * e;
      if (kind === 'api') y -= (i % 2 ? 26 + Math.sin(t * 9 + i) * 8 : 0);
      else if (kind === 'ais') y -= (i % 2 ? 0 : 18);
      else if (kind === 'kilat') y -= (i % 2 ? 22 : 0) + (i % 4 === 1 ? 8 : 0);
      else if (kind === 'koyak') y -= [0, 14, 4, 22, 8, 0, 18, 6, 24, 2, 12, 20, 0][i];
      else if (kind === 'malam') y -= Math.abs(Math.sin(u * Math.PI * 3)) * 16;
      else if (kind === 'x') y -= Math.abs(Math.sin(u * Math.PI * 2)) * 34; // ekor layang-layang
      bottom.push({ x, y });
    }
    const shape = () => {
      ctx.beginPath();
      ctx.moveTo(top.x - 30, top.y);
      ctx.quadraticCurveTo(top.x - 100 + sw * 0.5, top.y + 100, BL.x, BL.y);
      if (kind === 'malam') { for (let i = 1; i <= N; i++) { const p0 = bottom[i - 1], p1 = bottom[i]; ctx.quadraticCurveTo((p0.x + p1.x) / 2, Math.min(p0.y, p1.y) + 12, p1.x, p1.y); } }
      else for (const q of bottom) ctx.lineTo(q.x, q.y);
      ctx.quadraticCurveTo(top.x + 16, top.y + 120, top.x + 28, top.y);
      ctx.closePath();
    };
    const T = {
      raja: { fill: '#6a1b9a', trim: '#f5c518' }, wira: { fill: c, trim: mix(c, '#000000', 0.35) }, api: { fill: '#ff5a1a', trim: '#ffd23f' },
      ais: { fill: '#8fe3ff', trim: '#ffffff' }, malam: { fill: '#1b1f4a', trim: '#7c4dff' }, pelangi: { fill: '#ff3d3d', trim: '#ffffff' },
      kilat: { fill: '#ffd21f', trim: '#2a2a3e' }, koyak: { fill: c, trim: mix(c, '#000000', 0.45) }, x: { fill: '#1d1033', trim: '#ff2a6d' },
    }[kind] || { fill: '#6a1b9a', trim: '#f5c518' };
    shape();
    let fill = T.fill;
    if (kind === 'pelangi') {
      const g = ctx.createLinearGradient(BL.x, 0, top.x + 26, 0);
      ['#ff3d3d', '#ff9f1c', '#ffd21f', '#3fd16b', '#2f9de1', '#8e2bd6'].forEach((k, i) => { g.addColorStop(i / 5, k); });
      fill = g;
    } else if (kind === 'api') {
      const g = ctx.createLinearGradient(0, top.y, 0, -10); g.addColorStop(0, '#c81d11'); g.addColorStop(0.6, '#ff5a1a'); g.addColorStop(1, '#ffd23f'); fill = g;
    } else if (kind === 'ais') {
      const g = ctx.createLinearGradient(0, top.y, 0, -10); g.addColorStop(0, '#e8fbff'); g.addColorStop(1, '#5fc8ff'); fill = g;
    } else if (kind === 'x') {
      const g = ctx.createLinearGradient(0, top.y, 0, -10); g.addColorStop(0, '#3a1458'); g.addColorStop(1, '#0d0818'); fill = g;
    } else if (kind === 'wira' || kind === 'koyak') {
      const g = ctx.createLinearGradient(BL.x, 0, top.x + 26, 0); g.addColorStop(0, mix(c, '#000000', 0.3)); g.addColorStop(0.6, c); g.addColorStop(1, mix(c, '#ffffff', 0.15)); fill = g;
    }
    if (kind === 'api' || kind === 'ais' || kind === 'kilat' || kind === 'x') { ctx.save(); ctx.shadowColor = kind === 'api' ? '#ff9f1c' : kind === 'ais' ? '#bff6ff' : kind === 'x' ? '#ff2a6d' : '#fff3a0'; ctx.shadowBlur = kind === 'x' ? 12 + Math.sin(t * 6) * 6 : 16; ctx.fillStyle = fill; ctx.fill(); ctx.restore(); }
    else { ctx.fillStyle = fill; ctx.fill(); }
    ctx.lineWidth = 4; ctx.strokeStyle = OUT; ctx.stroke();
    // hiasan dalam jubah
    ctx.save(); shape(); ctx.clip();
    if (kind === 'raja') {
      ctx.beginPath(); ctx.moveTo(BL.x + 2, BL.y - 4); ctx.quadraticCurveTo(BC.x, BC.y - 4, BR.x - 2, BR.y - 4); ctx.lineWidth = 7; ctx.strokeStyle = T.trim; ctx.stroke();
    } else if (kind === 'x') {
      // ✖️ lambang X bercahaya + jalur tepi merah jambu
      ctx.beginPath(); ctx.moveTo(BL.x + 2, BL.y - 4); for (const q of bottom) ctx.lineTo(q.x, q.y - 5);
      ctx.lineWidth = 6; ctx.strokeStyle = T.trim; ctx.stroke();
      const ex = top.x - 62 + sw * 0.6, ey = top.y + 118, R = 24, pul = 0.75 + 0.25 * Math.sin(t * 6);
      const X = () => { ctx.beginPath(); ctx.moveTo(ex - R, ey - R); ctx.lineTo(ex + R, ey + R); ctx.moveTo(ex + R, ey - R); ctx.lineTo(ex - R, ey + R); };
      ctx.lineCap = 'round';
      X(); ctx.lineWidth = 17; ctx.strokeStyle = OUT; ctx.stroke();
      ctx.save(); ctx.shadowColor = '#ff2a6d'; ctx.shadowBlur = 20 * pul;
      X(); ctx.lineWidth = 11; ctx.strokeStyle = '#ff2a6d'; ctx.stroke();
      ctx.restore();
      X(); ctx.lineWidth = 3.5; ctx.strokeStyle = `rgba(255,255,255,${0.75 * pul})`; ctx.stroke();
      // percikan tenaga
      ctx.strokeStyle = `rgba(255,120,190,${0.8 * pul})`; ctx.lineWidth = 2.5;
      for (let i = 0; i < 3; i++) {
        const a = t * 3 + i * 2.1, x0 = ex + Math.cos(a) * 40, y0 = ey + Math.sin(a) * 52;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + 6, y0 + 7); ctx.lineTo(x0 - 2, y0 + 11); ctx.lineTo(x0 + 5, y0 + 19); ctx.stroke();
      }
    } else if (kind === 'malam') {
      ctx.fillStyle = '#fff6c4';
      for (const [sx, sy] of [[-40, 60], [-62, 120], [-24, 140], [-78, 170], [-46, 190], [-14, 95]]) { ctx.beginPath(); ctx.arc(top.x + sx + sw * (sy / 200), top.y + sy, 2.6, 0, Math.PI * 2); ctx.fill(); }
      ctx.beginPath(); ctx.arc(top.x - 34 + sw * 0.4, top.y + 82, 9, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.fillStyle = T.fill; ctx.arc(top.x - 30 + sw * 0.4, top.y + 79, 8, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'kilat') {
      ctx.beginPath(); ctx.moveTo(top.x - 8, top.y + 18); ctx.lineTo(top.x - 40 + sw * 0.4, top.y + 80); ctx.lineTo(top.x - 22 + sw * 0.5, top.y + 86); ctx.lineTo(top.x - 64 + sw * 0.8, top.y + 168);
      ctx.lineWidth = 9; ctx.strokeStyle = T.trim; ctx.lineJoin = 'miter'; ctx.stroke(); ctx.lineJoin = 'round';
    } else if (kind === 'ais') {
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2.5;
      for (const [sx, sy] of [[-36, 70], [-60, 140], [-22, 150]]) {
        const x = top.x + sx + sw * (sy / 200), y = top.y + sy;
        for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * 8, y - Math.sin(a) * 8); ctx.lineTo(x + Math.cos(a) * 8, y + Math.sin(a) * 8); ctx.stroke(); }
      }
    } else if (kind === 'api') {
      ctx.fillStyle = 'rgba(255,240,150,.55)';
      for (let i = 0; i < 4; i++) { const y = -20 - ((t * 60 + i * 40) % 150), x = top.x - 30 - i * 14 + sw * 0.6; ctx.beginPath(); ctx.ellipse(x, y, 5, 9, 0, 0, Math.PI * 2); ctx.fill(); }
    } else if (kind === 'wira' || kind === 'koyak') {
      ctx.beginPath(); ctx.moveTo(top.x - 14, top.y + 18); ctx.quadraticCurveTo(top.x - 46, top.y + 120, hx - 72 + sw * 0.8, -26);
      ctx.lineWidth = 5; ctx.strokeStyle = T.trim; ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(top.x - 16, top.y + 20); ctx.quadraticCurveTo(top.x - 46, top.y + 120, hx - 70 + sw * 0.8, -26);
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.stroke();
    ctx.restore();
    // kolar / kancing di bahu
    if (kind === 'raja') {
      ctx.beginPath(); ctx.ellipse(top.x, top.y, 32, 13, 0, 0, Math.PI * 2); ctx.fillStyle = '#fffaf0'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
      ctx.fillStyle = OUT; for (const dx of [-18, -4, 10, 22]) { ctx.beginPath(); ctx.ellipse(top.x + dx, top.y + (dx % 3), 2, 3.5, 0, 0, Math.PI * 2); ctx.fill(); }
    } else {
      ctx.beginPath(); rr(ctx, top.x - 28, top.y - 7, 56, 14, 7); ctx.fillStyle = T.trim === '#ffffff' ? '#cfe8f5' : T.trim; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
      ctx.beginPath(); ctx.arc(top.x, top.y, 6, 0, Math.PI * 2); ctx.fillStyle = '#ffd23f'; ctx.fill(); ctx.lineWidth = 2.5; ctx.stroke();
    }
  }
  function drawTail(ctx, J, P, t, kind) {
    const sway = Math.sin(t * 2.4) * 14;
    let p0 = { x: J.hip.x - 24, y: J.hip.y + 4 }, p1 = { x: J.hip.x - 100, y: J.hip.y + 20 + sway * 0.5 }, p2 = { x: J.hip.x - 160, y: J.hip.y + 70 + sway };
    let R = 19, r0 = 5;
    if (kind === 'belang') { p1 = { x: J.hip.x - 96, y: J.hip.y + 10 + sway * 0.4 }; p2 = { x: J.hip.x - 128 + sway * 0.6, y: J.hip.y - 96 }; R = 7; r0 = 6; }
    else if (kind === 'kanggaru') { p1 = { x: J.hip.x - 80, y: J.hip.y + 60 }; p2 = { x: J.hip.x - 170, y: -10 + sway * 0.2 }; R = 22; r0 = 6; }
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const u = i / 14, a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u;
      pts.push({ x: a * p0.x + b * p1.x + c * p2.x, y: a * p0.y + b * p1.y + c * p2.y, r: R * (1 - u) + r0 });
    }
    for (const q of pts) circle(ctx, q.x, q.y, q.r + 3, P.out);
    pts.forEach((q, i) => circle(ctx, q.x, q.y, q.r, kind === 'belang' && i % 3 === 1 ? '#1b1b22' : kind === 'belang' && i === pts.length - 1 ? '#1b1b22' : P.main));
    if (kind) return;
    for (let i = 2; i < pts.length - 1; i += 3) circle(ctx, pts[i].x, pts[i].y - pts[i].r * 0.4, pts[i].r * 0.35, P.accent);
  }

  function drawBackGear(ctx, J, P, d) {
    ctx.save();
    ctx.translate(J.hip.x, J.hip.y); ctx.rotate(J.L);
    if (d.sword) {
      ctx.lineCap = 'round';
      ctx.strokeStyle = P.out; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(-30, -40); ctx.lineTo(-74, -168); ctx.stroke();
      ctx.strokeStyle = '#dfe6f0'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-34, -52); ctx.lineTo(-62, -132); ctx.stroke();
      ctx.strokeStyle = P.out; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(-64, -138); ctx.lineTo(-76, -172); ctx.stroke();
      ctx.strokeStyle = P.accent; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-64, -138); ctx.lineTo(-76, -172); ctx.stroke();
      ctx.fillStyle = P.accent; rr(ctx, -76, -142, 26, 8, 4); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = P.out; ctx.stroke();
    }
    if (d.pods) {
      rr(ctx, -52, -146, 44, 34, 7);
      ctx.fillStyle = P.metal; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = P.out; ctx.stroke();
      for (const x of [-42, -30, -18]) {
        ctx.beginPath(); ctx.moveTo(x - 5, -146); ctx.lineTo(x, -160); ctx.lineTo(x + 5, -146); ctx.closePath();
        ctx.fillStyle = P.accent; ctx.fill(); ctx.lineWidth = 2.5; ctx.stroke();
      }
    }
    ctx.restore();
  }
  function drawJet(ctx, J, P, f) {
    ctx.save();
    ctx.translate(J.hip.x, J.hip.y); ctx.rotate(J.L);
    if (f.thrust > 0.05) {
      const fl = 30 + f.thrust * 50 + Math.random() * 12;
      for (const x of [-58, -44]) {
        const g = ctx.createLinearGradient(0, -44, 0, -44 + fl);
        g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, P.glow); g.addColorStop(1, 'rgba(255,120,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(x - 6, -44); ctx.lineTo(x + 6, -44); ctx.lineTo(x, -44 + fl); ctx.closePath(); ctx.fill();
      }
    }
    rr(ctx, -70, -110, 32, 68, 9);
    ctx.fillStyle = P.metal; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = P.out; ctx.stroke();
    rr(ctx, -66, -100, 8, 40, 4); ctx.fillStyle = P.accent; ctx.fill();
    for (const x of [-58, -44]) { rr(ctx, x - 7, -50, 14, 10, 3); ctx.fillStyle = P.metalD; ctx.fill(); ctx.lineWidth = 3; ctx.stroke(); }
    ctx.restore();
  }

  /**
   * Lukis robot.
   * f: { x, y(ground), facing, size, pose, d (design), t, energy, thrust, koA, flash }
   * mode: undefined | 'flash' | 'ghost'
   */
  function draw(ctx, f, mode) {
    const d = f.d, PP = pal(d);
    SHADE = !mode;
    const pf = mode ? PP[mode] : PP.front, pb = mode ? PP[mode] : PP.back;
    const J = solve(f.pose, d);
    ctx.save();
    f._alpha = ctx.globalAlpha;
    ctx.translate(f.x, f.y);
    ctx.scale(f.facing * f.size, f.size);
    if (f.rot) { ctx.translate(0, -150); ctx.rotate(-f.rot); ctx.translate(0, 150); }
    if (f.koA) { ctx.translate(-20, 0); ctx.rotate(-f.koA); ctx.translate(20, 0); }
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // 🤝 ROBOT GABUNGAN: setiap bahagian (kepala, badan, tangan, kaki) ikut rupa & warna robot asalnya
    const C = d.combo, hid = f.hideParts || null;
    const pd = k => (C && C[k]) || d;
    const pp = (k, back) => (mode || !C || !C[k]) ? (back ? pb : pf) : (back ? pal(C[k]).back : pal(C[k]).front);
    const show = k => !hid || !hid[k];
    if (show('torso')) {
      if (d.cape && !mode) drawCape(ctx, J, f.t || 0, d.cape, d.capeC);
    }
    if (show('leg')) {
      if (d.tail) drawTail(ctx, J, pp('leg', true), f.t, typeof d.tail === 'string' ? d.tail : null);
      if (d.tentacles || (!C && d.head === 'jelly')) drawTentacles(ctx, J, pp('leg', true), f.t);
    }
    if (show('head') && C && pd('head').head === 'jelly' && !d.tentacles) drawTentacles(ctx, J, pp('head', true), f.t);
    if (show('armB')) { drawArm(ctx, J.shB, J.aB, pp('armB', true), pd('armB'), false, f); drawPad(ctx, J.shB, J.aB, J.L, pp('armB', true), pd('armB'), false); }
    if (show('leg')) drawLeg(ctx, J.hpB, J.lB, pp('leg', true), J.gB);
    if (show('torso')) {
      if (d.jet) drawJet(ctx, J, pp('torso'), f);
      if (d.pods || d.sword) drawBackGear(ctx, J, pp('torso'), pd('torso'));
    }
    if (show('leg')) drawLeg(ctx, J.hpF, J.lF, pp('leg'), J.gF);
    if (show('torso')) drawTorso(ctx, J, pp('torso'), pd('torso'), f);
    if (show('head')) drawHead(ctx, J, pp('head'), pd('head'), f);
    if (show('armF')) { drawArm(ctx, J.shF, J.aF, pp('armF'), pd('armF'), true, f); drawPad(ctx, J.shF, J.aF, J.L, pp('armF'), pd('armF'), true); }
    ctx.restore();
  }

  // ───── Bentuk kenderaan (rekaan asli) ─────
  // ───────────── 🐾 BENTUK HAIWAN (robot haiwan bertukar jadi haiwan robot) ─────────────
  const BEASTS = { gajahv: 1, harimauv: 1, beruangv: 1, kanggaruv: 1 };
  function drawBeast(ctx, f, P, type, mode) {
    const t = f.t || 0, st = f.state, sT = f.stateT || 0, out = P.out;
    const K = c => (mode ? P.mainL : c);
    // langkah kaki ikut pergerakan (wheelA bertambah bila robot bergerak)
    const wa = f.wheelA || 0, dmv = Math.abs(wa - (f._bwa === undefined ? wa : f._bwa)); f._bwa = wa;
    f._bmv = (f._bmv || 0) + ((dmv > 0.01 ? 1 : 0) - (f._bmv || 0)) * 0.2;
    const mv = f._bmv, ph = wa * (f.facing || 1) * 0.55;
    const gait = (i, stride, lift) => { const a = ph + i * Math.PI; return { dx: Math.sin(a) * stride * mv, dy: -Math.max(0, Math.cos(a)) * lift * mv }; };
    const limb = (x1, y1, x2, y2, w, col) => {
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineCap = 'round';
      ctx.lineWidth = w + 7; ctx.strokeStyle = out; ctx.stroke(); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke();
    };
    const legTo = (hx, hy, fx, fy, w, col, bend) => {
      const mx = (hx + fx) / 2 + bend, my = (hy + fy) / 2;
      limb(hx, hy, mx, my, w, col); limb(mx, my, fx, fy, w * 0.85, col); circle(ctx, mx, my, w * 0.38, P.metal, out);
    };
    const fs = (fill, lw) => { ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = lw || 4; ctx.strokeStyle = out; ctx.stroke(); };
    const eye = (x, y, r) => { circle(ctx, x, y, r, '#ffffff', out); glowOn(P.glow); circle(ctx, x + r * 0.25, y, r * 0.55, P.glow); glowOff(); };
    const act = (name) => st === name;
    const glowOn = c => { ctx.shadowColor = c || P.glow; ctx.shadowBlur = 14; }, glowOff = () => { ctx.shadowBlur = 0; };

    if (type === 'gajahv') {
      const bob = Math.sin(ph * 2) * 3 * mv, flap = Math.sin(t * 3) * 0.1;
      for (const [hx, i] of [[-78, 1], [32, 0]]) { const g = gait(i, 22, 14); limb(hx, -100, hx + g.dx, g.dy - 10, 34, P.mainD); rr(ctx, hx + g.dx - 22, g.dy - 16, 44, 16, 7); fs(P.mainD, 3); }
      ctx.save(); ctx.translate(0, bob);
      // ekor
      ctx.beginPath(); ctx.moveTo(-118, -150); ctx.quadraticCurveTo(-140, -120, -134, -88 + Math.sin(t * 4) * 4); ctx.lineWidth = 9; ctx.strokeStyle = out; ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = P.mainD; ctx.stroke();
      // badan
      ctx.beginPath(); ctx.ellipse(-20, -132, 106, 64, 0, 0, Math.PI * 2); fs(P.main);
      ctx.beginPath(); ctx.ellipse(-40, -160, 60, 18, -0.1, Math.PI, Math.PI * 2); ctx.fillStyle = P.mainL; ctx.fill();
      rr(ctx, -96, -86, 140, 16, 8); fs(P.metal, 3);
      ctx.strokeStyle = P.mainD; ctx.lineWidth = 3;
      for (const x of [-70, -20, 30]) { ctx.beginPath(); ctx.moveTo(x, -186); ctx.quadraticCurveTo(x - 8, -132, x, -82); ctx.stroke(); }
      // pelana perisai & teras bercahaya
      rr(ctx, -82, -208, 120, 32, 14); fs(K(P.accent), 4);
      rr(ctx, -70, -198, 96, 8, 4); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fill();
      glowOn(P.glow); circle(ctx, -22, -192, 9, P.glow, out); glowOff();
      ctx.restore();
      for (const [hx, i] of [[-62, 0], [48, 1]]) {
        const g = gait(i, 22, 14), fx = hx + g.dx;
        limb(hx, -100 + bob, fx, g.dy - 10, 36, P.main);
        rr(ctx, fx - 23, g.dy - 18, 46, 18, 8); fs(P.mainD, 3);
        for (const k of [-12, 0, 12]) { ctx.beginPath(); ctx.ellipse(fx + k + 4, g.dy - 9, 5, 4, 0, 0, Math.PI * 2); ctx.fillStyle = K('#fffaf0'); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = out; ctx.stroke(); }
        circle(ctx, hx, -100 + bob, 13, P.metal, out);
      }
      // kepala, telinga, belalai
      const up = act('bsembur') ? 1 : act('bhentak') ? 0.6 : 0, hb = bob;
      ctx.save(); ctx.translate(0, hb);
      ctx.save(); ctx.translate(72, -160); ctx.rotate(flap);
      ctx.beginPath(); ctx.ellipse(-14, 4, 40, 50, -0.15, 0, Math.PI * 2); fs(P.mainD);
      ctx.beginPath(); ctx.ellipse(-12, 6, 28, 38, -0.15, 0, Math.PI * 2); ctx.fillStyle = K('#f3a6b8'); ctx.fill();
      ctx.restore();
      rr(ctx, 66, -206, 76, 82, 32); fs(P.main);
      rr(ctx, 76, -198, 40, 9, 4); ctx.fillStyle = P.mainL; ctx.fill();
      eye(116, -172, 7.5);
      rr(ctx, 74, -214, 56, 13, 6); fs(K(P.accent), 3);
      glowOn('#ff3d7f'); circle(ctx, 102, -208, 5, K('#ff3d7f'), out); glowOff();
      const sw = Math.sin(t * 2.2) * 6;
      ctx.beginPath(); ctx.moveTo(132, -150);
      if (up > 0.9) { ctx.bezierCurveTo(160, -158, 186, -170, 206, -160); }
      else if (up > 0) { ctx.bezierCurveTo(158, -150, 172, -110, 190, -112); }
      else { ctx.bezierCurveTo(156, -140, 160, -90, 152 + sw * 0.4, -54); ctx.quadraticCurveTo(150 + sw, -32, 168 + sw, -36); }
      ctx.lineCap = 'round'; ctx.lineWidth = 27; ctx.strokeStyle = out; ctx.stroke(); ctx.lineWidth = 19; ctx.strokeStyle = P.main; ctx.stroke();
      ctx.setLineDash([3, 13]); ctx.lineWidth = 19; ctx.strokeStyle = P.mainD; ctx.globalAlpha = 0.55; ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.moveTo(124, -134); ctx.quadraticCurveTo(142, -112, 172, -116); ctx.quadraticCurveTo(146, -124, 134, -142); ctx.closePath(); fs(K('#fffaf0'), 3);
      ctx.restore();
    } else if (type === 'harimauv') {
      const leap = act('bterkam') && f.z > 2, dash = act('bcakar');
      const run = dash ? 1 : mv, bob = Math.sin(ph * 2) * 3 * run;
      const L = (i, isFront) => {
        if (leap) return { dx: isFront ? 46 : -46, dy: -26 };
        const g = gait(i, dash ? 34 : 26, 18); return { dx: g.dx, dy: g.dy };
      };
      // kaki belakang (jauh)
      for (const [hx, i, fr] of [[-76, 1, 0], [44, 0, 1]]) { const g = L(i, fr); legTo(hx, -84, hx + g.dx, g.dy - 6, 20, P.mainD, fr ? 8 : -16); rr(ctx, hx + g.dx - 12, g.dy - 12, 26, 12, 6); fs(P.mainD, 3); }
      ctx.save(); ctx.translate(0, bob);
      // ekor belang
      const tw = Math.sin(t * 3) * 10;
      ctx.beginPath(); ctx.moveTo(-100, -112); ctx.bezierCurveTo(-150, -110, -160, -160 + tw, -128, -196 + tw);
      ctx.lineCap = 'round'; ctx.lineWidth = 18; ctx.strokeStyle = out; ctx.stroke(); ctx.lineWidth = 11; ctx.strokeStyle = P.main; ctx.stroke();
      ctx.setLineDash([8, 12]); ctx.strokeStyle = K('#1b1b22'); ctx.stroke(); ctx.setLineDash([]);
      // badan
      rr(ctx, -110, -136, 198, 64, 30); fs(P.main);
      rr(ctx, -84, -92, 150, 18, 9); ctx.fillStyle = K(P.accent); ctx.fill();
      ctx.fillStyle = K('#1b1b22');
      for (const x of [-82, -50, -18, 14, 46]) { ctx.beginPath(); ctx.moveTo(x - 9, -134); ctx.lineTo(x + 3, -100); ctx.lineTo(x + 9, -134); ctx.closePath(); ctx.fill(); }
      rr(ctx, -30, -150, 60, 16, 8); fs(P.metal, 3);
      glowOn(P.glow); circle(ctx, 0, -142, 6, P.glow, out); glowOff();
      ctx.restore();
      for (const [hx, i, fr] of [[-62, 0, 0], [58, 1, 1]]) {
        const g = L(i, fr), fx = hx + g.dx;
        legTo(hx, -84 + bob, fx, g.dy - 6, 22, P.main, fr ? 8 : -16);
        rr(ctx, fx - 13, g.dy - 14, 30, 14, 7); fs(P.main, 3);
        if (fr) { ctx.fillStyle = K('#ffffff'); for (const k of [0, 7, 14]) { ctx.beginPath(); ctx.moveTo(fx + 8 + k * 0.5, g.dy - 12 + k * 0.6); ctx.lineTo(fx + 26 + (dash ? 10 : 0), g.dy - 8 + k * 0.6); ctx.lineTo(fx + 10, g.dy - 6 + k * 0.6); ctx.closePath(); ctx.fill(); } }
      }
      // kepala harimau
      ctx.save(); ctx.translate(0, bob + (leap ? 8 : 0));
      for (const x of [86, 110]) { circle(ctx, x, -172, 12, P.main, out); circle(ctx, x, -171, 6, K(P.accent)); }
      rr(ctx, 74, -174, 66, 62, 24); fs(P.main);
      ctx.fillStyle = K('#1b1b22');
      for (const [x, w] of [[96, 5], [108, 4], [86, 4]]) { ctx.beginPath(); ctx.moveTo(x - w, -174); ctx.lineTo(x, -158); ctx.lineTo(x + w, -174); ctx.closePath(); ctx.fill(); }
      for (const y of [-150, -136]) { ctx.beginPath(); ctx.moveTo(74, y - 4); ctx.lineTo(88, y); ctx.lineTo(74, y + 4); ctx.closePath(); ctx.fill(); }
      const roar = act('baum') && sT > 0.1;
      ctx.beginPath(); ctx.ellipse(130, -132, 17, 13, 0, 0, Math.PI * 2); fs(K('#fff8ee'), 3);
      if (roar) { ctx.beginPath(); ctx.ellipse(134, -116, 13, 10, 0, 0, Math.PI * 2); fs(K('#8a1c2b'), 3); ctx.fillStyle = K('#ffffff'); ctx.beginPath(); ctx.moveTo(126, -124); ctx.lineTo(129, -116); ctx.lineTo(132, -124); ctx.fill(); }
      ctx.beginPath(); ctx.moveTo(136, -142); ctx.lineTo(148, -142); ctx.lineTo(142, -134); ctx.closePath(); ctx.fillStyle = K('#ff7a9a'); ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = out; ctx.stroke();
      ctx.lineWidth = 2; for (const dy of [-4, 3]) { ctx.beginPath(); ctx.moveTo(146, -132 + dy); ctx.lineTo(166, -136 + dy * 1.8); ctx.stroke(); }
      glowOn(P.glow); ctx.beginPath(); ctx.moveTo(104, -158); ctx.lineTo(122, -156); ctx.lineTo(108, -149); ctx.closePath(); ctx.fillStyle = P.glow; ctx.fill(); glowOff();
      ctx.lineWidth = 2.5; ctx.strokeStyle = out; ctx.stroke();
      ctx.restore();
    } else if (type === 'beruangv') {
      if (act('bguling') && sT > 0.1 && sT < 0.58) {
        // bergulung jadi bola!
        ctx.save(); ctx.translate(0, -76); ctx.rotate((f.wheelA || 0) * 0.9 * (f.facing || 1));
        ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2); fs(P.main, 5);
        for (const a of [0.3, 2.4, 4.4]) circle(ctx, Math.cos(a) * 62, Math.sin(a) * 62, 14, P.main, out);
        ctx.beginPath(); ctx.arc(0, 0, 44, 0.4, 2.6); ctx.lineWidth = 12; ctx.strokeStyle = K(P.accent); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, 22, 3, 5.6); ctx.lineWidth = 5; ctx.strokeStyle = P.mainD; ctx.stroke();
        glowOn(P.glow); circle(ctx, 0, 0, 8, P.glow, out); glowOff();
        ctx.restore();
        return;
      }
      const bob = Math.sin(ph * 2) * 3 * mv;
      for (const [hx, i] of [[-76, 1], [22, 0]]) { const g = gait(i, 20, 14); limb(hx, -72, hx + g.dx, g.dy - 10, 28, P.mainD); rr(ctx, hx + g.dx - 18, g.dy - 15, 38, 15, 7); fs(P.mainD, 3); }
      ctx.save(); ctx.translate(0, bob);
      circle(ctx, -104, -118, 11, P.main, out);
      ctx.beginPath(); ctx.moveTo(-108, -104); ctx.bezierCurveTo(-112, -168, -40, -176, 20, -168); ctx.bezierCurveTo(70, -162, 86, -130, 76, -96);
      ctx.bezierCurveTo(66, -70, -40, -62, -90, -72); ctx.bezierCurveTo(-106, -78, -108, -92, -108, -104); ctx.closePath(); fs(P.main);
      ctx.beginPath(); ctx.ellipse(-30, -150, 46, 12, -0.08, Math.PI, Math.PI * 2); ctx.fillStyle = P.mainL; ctx.fill();
      ctx.beginPath(); ctx.moveTo(44, -126); ctx.quadraticCurveTo(70, -108, 66, -84); ctx.quadraticCurveTo(58, -104, 38, -112); ctx.closePath(); fs(K(P.accent), 3);
      rr(ctx, -64, -178, 74, 18, 9); fs(P.metal, 3);
      glowOn(P.glow); circle(ctx, -27, -169, 6, P.glow, out); glowOff();
      ctx.restore();
      for (const [hx, i, fr] of [[-48, 0, 0], [50, 1, 1]]) {
        const g = gait(i, 20, 14), fx = hx + g.dx;
        limb(hx, -72 + bob, fx, g.dy - 10, 30, P.main);
        rr(ctx, fx - 19, g.dy - 16, 40, 16, 8); fs(P.mainD, 3);
        ctx.fillStyle = K('#ffffff'); for (const k of [-8, 2, 12]) { ctx.beginPath(); ctx.moveTo(fx + k, g.dy - 14); ctx.lineTo(fx + k + 10, g.dy - 9); ctx.lineTo(fx + k + 2, g.dy - 6); ctx.closePath(); ctx.fill(); }
      }
      ctx.save(); ctx.translate(0, bob);
      for (const x of [86, 112]) { circle(ctx, x, -174, 13, P.main, out); circle(ctx, x, -173, 6.5, K(P.accent)); }
      ctx.beginPath(); ctx.arc(100, -140, 38, 0, Math.PI * 2); fs(P.main);
      ctx.beginPath(); ctx.ellipse(128, -128, 22, 16, 0, 0, Math.PI * 2); fs(K('#d9a066'), 3);
      circle(ctx, 146, -134, 7, K('#141a2c'));
      ctx.beginPath(); ctx.moveTo(132, -116); ctx.quadraticCurveTo(140, -110, 148, -118); ctx.lineWidth = 2.5; ctx.strokeStyle = out; ctx.stroke();
      eye(112, -152, 6.5);
      ctx.restore();
    } else if (type === 'kanggaruv') {
      const big = act('blompat'), dash = act('blaju'), punch = act('btinju');
      const hopping = mv > 0.2 || dash, hop = big ? 0 : hopping ? -Math.abs(Math.sin(ph * 0.9)) * 38 * Math.max(mv, dash ? 1 : 0) : 0;
      const lean = big && f.z > 2 ? -0.35 : hopping ? 0.18 : 0;
      ctx.save(); ctx.translate(0, hop);
      // ekor tebal ke tanah
      ctx.beginPath(); ctx.moveTo(-40, -92); ctx.quadraticCurveTo(-120, -60, -178, -8 - hop); ctx.quadraticCurveTo(-120, -84, -24, -122); ctx.closePath(); fs(P.main);
      ctx.save(); ctx.translate(0, -70); ctx.rotate(lean); ctx.translate(0, 70);
      // kaki jauh
      const kick = big && f.z > 2;
      legTo(-26, -78, kick ? 70 : 6, kick ? -60 : -6, 20, P.mainD, kick ? -10 : -26);
      rr(ctx, kick ? 62 : -6, kick ? -72 : -14, 58, 15, 7); fs(P.mainD, 3);
      // badan condong ke depan
      ctx.save(); ctx.translate(14, -128); ctx.rotate(0.45);
      ctx.beginPath(); ctx.ellipse(0, 0, 48, 72, 0, 0, Math.PI * 2); fs(P.main);
      ctx.beginPath(); ctx.ellipse(16, 22, 22, 34, 0, 0, Math.PI * 2); ctx.fillStyle = K(P.mainL); ctx.fill();
      rr(ctx, -30, -50, 26, 14, 6); fs(P.metal, 3);
      glowOn(P.glow); circle(ctx, -17, -43, 5, P.glow, out); glowOff();
      ctx.restore();
      // paha & kaki dekat
      ctx.beginPath(); ctx.ellipse(-18, -74, 42, 30, -0.3, 0, Math.PI * 2); fs(P.main);
      legTo(-10, -60, kick ? 92 : 26, kick ? -48 : -6, 22, P.main, kick ? -12 : -30);
      rr(ctx, kick ? 84 : 14, kick ? -60 : -14, 64, 16, 8); fs(P.mainD, 3);
      // lengan & sarung tinju
      const jab = punch && sT > 0.04 && sT < 0.42 ? (Math.floor((sT - 0.04) / 0.09) % 2) : -1;
      for (const s of [0, 1]) {
        const ext = jab === s ? 1 : 0, sx = 66 - s * 8, sy = -164 + s * 6;
        const gx = sx + 30 + ext * 58, gy = sy + 26 - ext * 10;
        limb(sx, sy, gx, gy, 11, s ? P.mainD : P.main);
        circle(ctx, gx, gy, 15, K(P.accent), out); rr(ctx, gx - 15, gy - 4, 8, 12, 3); fs(K('#ffffff'), 2);
      }
      // kepala & telinga panjang
      const tw = Math.sin(t * 5) * 0.08;
      for (const [x, a] of [[70, -0.25 + tw], [86, -0.05 - tw]]) {
        ctx.save(); ctx.translate(x, -200); ctx.rotate(a);
        ctx.beginPath(); ctx.ellipse(0, -24, 10, 28, 0, 0, Math.PI * 2); fs(P.main, 3);
        ctx.beginPath(); ctx.ellipse(0, -24, 5, 20, 0, 0, Math.PI * 2); ctx.fillStyle = K('#f2c9a0'); ctx.fill();
        ctx.restore();
      }
      ctx.beginPath(); ctx.moveTo(60, -196); ctx.quadraticCurveTo(70, -222, 94, -214); ctx.quadraticCurveTo(118, -206, 128, -192); ctx.quadraticCurveTo(130, -182, 118, -178);
      ctx.quadraticCurveTo(90, -170, 70, -176); ctx.quadraticCurveTo(58, -182, 60, -196); ctx.closePath(); fs(P.main);
      circle(ctx, 128, -190, 4.5, K('#141a2c'));
      eye(94, -200, 6);
      ctx.restore();
      ctx.restore();
    }
  }
  function drawVehicle(ctx, f, mode) {
    const d = f.d, PP = pal(d), P = mode ? PP[mode] : PP.front, t = f.t || 0, type = f.veh || 'car';
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(f.facing * f.size, f.size);
    if (f.vtilt) { ctx.translate(-60, 0); ctx.rotate(-f.vtilt); ctx.translate(60, 0); }
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const fillStroke = (fill, lw) => { ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = lw || 4; ctx.strokeStyle = P.out; ctx.stroke(); };
    const wheel = (x, y, r) => {
      circle(ctx, x, y, r, '#222838', P.out); circle(ctx, x, y, r * 0.52, P.metal, P.out);
      const a = f.wheelA || 0; ctx.beginPath();
      for (let i = 0; i < 3; i++) { const b = a + i * Math.PI / 3; ctx.moveTo(x + Math.cos(b) * r * 0.48, y + Math.sin(b) * r * 0.48); ctx.lineTo(x - Math.cos(b) * r * 0.48, y - Math.sin(b) * r * 0.48); }
      ctx.lineWidth = 2.5; ctx.strokeStyle = P.out; ctx.stroke();
    };
    const glowShape = () => { ctx.save(); ctx.shadowColor = P.glow; ctx.shadowBlur = 12; ctx.fillStyle = P.glow; ctx.fill(); ctx.restore(); ctx.lineWidth = 3; ctx.strokeStyle = P.out; ctx.stroke(); };
    const flame = (x, y, len, w) => {
      if (!(f.thrust > 0.05)) return;
      const L = len * (0.6 + f.thrust * 0.6) + Math.random() * 12;
      const g = ctx.createLinearGradient(x, 0, x - L, 0);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, P.glow); g.addColorStop(1, 'rgba(255,120,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y - w); ctx.lineTo(x - L, y); ctx.lineTo(x, y + w); ctx.closePath(); ctx.fill();
    };
    if (BEASTS[type]) drawBeast(ctx, f, P, type, mode);
    else if (type === 'monster') {
      // 🧟 KERETA MONSTER (MONSTER SWAT): roda gergasi, perisai SWAT, lampu siren, gril gigi zombie
      const bounce = Math.sin((f.wheelA || 0) * 1.3) * 3;
      for (const x of [-86, 88]) { ctx.beginPath(); ctx.moveTo(x - 18, -60); ctx.lineTo(x, -112 + bounce); ctx.moveTo(x + 18, -60); ctx.lineTo(x, -112 + bounce); ctx.lineWidth = 9; ctx.strokeStyle = P.out; ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = P.metal; ctx.stroke(); }
      ctx.save(); ctx.translate(0, bounce);
      flame(-128, -132, 50, 8);
      ctx.beginPath(); ctx.moveTo(-132, -100); ctx.lineTo(136, -100); ctx.lineTo(142, -126); ctx.lineTo(112, -150); ctx.lineTo(52, -152);
      ctx.lineTo(34, -196); ctx.lineTo(-44, -196); ctx.lineTo(-58, -152); ctx.lineTo(-132, -150); ctx.closePath(); fillStroke(P.main, 5);
      ctx.beginPath(); ctx.moveTo(-34, -188); ctx.lineTo(26, -188); ctx.lineTo(40, -156); ctx.lineTo(-48, -156); ctx.closePath(); fillStroke('#1b2340', 3);
      ctx.beginPath(); ctx.moveTo(-26, -184); ctx.lineTo(-4, -184); ctx.lineTo(-18, -162); ctx.lineTo(-40, -162); ctx.closePath(); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fill();
      // perisai SWAT di pintu & tulisan
      rr(ctx, -50, -146, 96, 40, 8); fillStroke(P.metal, 3);
      ctx.font = 'bold 24px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = P.accent; textUp(ctx, 'SWAT', -2, -125, f);
      // jahitan zombie & tompok
      ctx.beginPath(); ctx.ellipse(-100, -126, 18, 12, 0.3, 0, Math.PI * 2); ctx.fillStyle = P.mainD; ctx.fill();
      ctx.strokeStyle = P.out; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(70, -144); ctx.lineTo(100, -108); ctx.stroke();
      for (const k of [0.2, 0.5, 0.8]) { const x = 70 + 30 * k, y = -144 + 36 * k; ctx.beginPath(); ctx.moveTo(x - 6, y + 4); ctx.lineTo(x + 6, y - 4); ctx.stroke(); }
      // gril gigi zombie di depan
      rr(ctx, 126, -128, 18, 26, 4); fillStroke('#20283a', 3);
      ctx.beginPath(); ctx.moveTo(128, -126); for (let i = 0; i < 4; i++) { ctx.lineTo(140, -122 + i * 6); ctx.lineTo(128, -119 + i * 6); } ctx.closePath(); ctx.fillStyle = '#f4f0dc'; ctx.fill();
      rr(ctx, 120, -146, 18, 10, 3); glowShape();
      // lampu siren biru-merah di bumbung
      const blink = Math.floor(t * 6) % 2;
      ctx.beginPath(); ctx.moveTo(-16, -208); ctx.lineTo(-18, -228); ctx.lineTo(-8, -217); ctx.lineTo(-2, -232); ctx.lineTo(4, -217); ctx.lineTo(14, -228); ctx.lineTo(12, -208); ctx.closePath(); fillStroke('#f5c518', 3);
      rr(ctx, -30, -210, 56, 14, 5); fillStroke('#20283a', 3);
      ctx.save(); ctx.shadowBlur = 16; ctx.shadowColor = blink ? '#ff3b3b' : '#3b8bff';
      rr(ctx, -26, -207, 22, 8, 3); ctx.fillStyle = blink ? '#ff5a5a' : '#7a2a2a'; ctx.fill();
      rr(ctx, 0, -207, 22, 8, 3); ctx.fillStyle = blink ? '#28406e' : '#5aa8ff'; ctx.fill();
      ctx.restore();
      // meriam lendir di atas bonet
      rr(ctx, 62, -170, 30, 20, 6); fillStroke(P.metalD, 3);
      rr(ctx, 80, -172, 46, 12, 6); fillStroke(P.metal, 3);
      circle(ctx, 126, -166, 6, P.glow, P.out);
      // ekzos
      rr(ctx, -120, -176, 12, 30, 4); fillStroke(P.metalD, 3);
      if (Math.random() < 0.3) { ctx.fillStyle = 'rgba(160,255,90,.5)'; ctx.beginPath(); ctx.arc(-114, -184 - Math.random() * 10, 6 + Math.random() * 5, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
      // roda gergasi berbunga
      for (const x of [-86, 88]) {
        wheel(x, -48, 48);
        ctx.save(); ctx.setLineDash([9, 8]); ctx.lineDashOffset = -(f.wheelA || 0) * 20; ctx.beginPath(); ctx.arc(x, -48, 46, 0, Math.PI * 2); ctx.lineWidth = 7; ctx.strokeStyle = '#141824'; ctx.stroke(); ctx.restore();
        circle(ctx, x, -48, 11, P.accent, P.out);
      }
    }
    else if (type === 'car') {
      flame(-114, -40, 70, 9);
      ctx.beginPath(); ctx.moveTo(-115, -22); ctx.lineTo(118, -22); ctx.quadraticCurveTo(130, -40, 112, -52); ctx.lineTo(48, -62);
      ctx.lineTo(18, -92); ctx.lineTo(-46, -94); ctx.lineTo(-82, -64); ctx.lineTo(-112, -58); ctx.closePath(); fillStroke(P.main);
      ctx.beginPath(); ctx.moveTo(-36, -86); ctx.lineTo(12, -86); ctx.lineTo(34, -64); ctx.lineTo(-62, -64); ctx.closePath(); fillStroke('#1b2340', 3);
      ctx.beginPath(); ctx.moveTo(-30, -82); ctx.lineTo(-4, -82); ctx.lineTo(-20, -68); ctx.lineTo(-44, -68); ctx.closePath(); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fill();
      rr(ctx, -100, -50, 196, 8, 4); fillStroke(P.accent, 2.5);
      rr(ctx, -124, -84, 34, 9, 3); fillStroke(P.accent, 3);
      rr(ctx, -112, -76, 7, 18, 2); fillStroke(P.metal, 3);
      rr(ctx, 104, -50, 14, 9, 3); glowShape();
      // mesingan berkembar di atas bonet & pelancar peluru berpandu di atas bumbung
      rr(ctx, 52, -76, 20, 18, 4); fillStroke(P.metalD, 3);
      rr(ctx, 60, -74, 64, 6, 3); fillStroke(P.metal, 3); rr(ctx, 60, -65, 64, 6, 3); fillStroke(P.metal, 3);
      rr(ctx, -36, -116, 50, 20, 6); fillStroke(P.metalD, 3);
      for (const y of [-112, -103]) { ctx.beginPath(); ctx.moveTo(12, y - 3); ctx.lineTo(24, y + 1); ctx.lineTo(12, y + 5); ctx.closePath(); fillStroke(P.accent, 2); }
      wheel(-70, -20, 23); wheel(74, -20, 23);
    } else if (type === 'jet') {
      ctx.translate(0, -34 - Math.sin(t * 4) * 4);
      flame(-118, -6, 80, 11);
      ctx.beginPath(); ctx.moveTo(-26, -8); ctx.lineTo(-86, 40); ctx.lineTo(-54, 42); ctx.lineTo(24, -4); ctx.closePath(); fillStroke(P.mainD);
      ctx.beginPath(); ctx.moveTo(-118, -22); ctx.lineTo(60, -22); ctx.quadraticCurveTo(132, -14, 144, -4); ctx.quadraticCurveTo(132, 6, 60, 10); ctx.lineTo(-118, 10); ctx.closePath(); fillStroke(P.main);
      ctx.beginPath(); ctx.moveTo(-116, -22); ctx.lineTo(-130, -72); ctx.lineTo(-94, -72); ctx.lineTo(-70, -22); ctx.closePath(); fillStroke(P.accent);
      ctx.beginPath(); ctx.ellipse(54, -24, 32, 12, 0, 0, Math.PI * 2); glowShape();
      rr(ctx, -100, -6, 150, 6, 3); fillStroke(P.accent, 2.5);
      ctx.beginPath(); ctx.moveTo(-6, 2); ctx.lineTo(-44, 34); ctx.lineTo(-20, 34); ctx.lineTo(30, 4); ctx.closePath(); fillStroke(P.main);
      rr(ctx, -126, -14, 12, 22, 4); fillStroke(P.metalD, 3);
      rr(ctx, 26, 8, 70, 7, 3); fillStroke(P.metal, 3);
      for (const x of [-60, -40]) { rr(ctx, x - 4, 22, 30, 9, 4); fillStroke(P.accent, 2.5); }
    } else if (type === 'tank') {
      rr(ctx, -122, -48, 244, 48, 24); fillStroke('#2b3142');
      for (let i = 0; i < 6; i++) circle(ctx, -95 + i * 38, -24, 12, P.metalD, P.out);
      ctx.beginPath(); ctx.moveTo(-112, -48); ctx.lineTo(112, -48); ctx.lineTo(96, -80); ctx.lineTo(-100, -80); ctx.closePath(); fillStroke(P.main);
      rr(ctx, -90, -70, 170, 7, 3); fillStroke(P.accent, 2.5);
      rr(ctx, 28, -106, 124, 15, 6); fillStroke(P.metal);
      rr(ctx, 146, -110, 16, 23, 4); fillStroke(P.metalD, 3);
      rr(ctx, -54, -118, 96, 42, 16); fillStroke(P.main);
      circle(ctx, -24, -118, 9, P.accent, P.out);
      rr(ctx, 6, -106, 22, 9, 4); glowShape();
      rr(ctx, -20, -136, 16, 14, 3); fillStroke(P.metalD, 3);
      rr(ctx, -12, -132, 48, 6, 3); fillStroke(P.metal, 3);
    } else if (type === 'truck') {
      rr(ctx, -128, -114, 146, 84, 8); fillStroke(P.metal);
      rr(ctx, -120, -84, 130, 12, 5); fillStroke(P.accent, 3);
      ctx.beginPath(); ctx.moveTo(20, -28); ctx.lineTo(20, -120); ctx.lineTo(80, -120); ctx.lineTo(120, -80); ctx.lineTo(120, -28); ctx.closePath(); fillStroke(P.main);
      ctx.beginPath(); ctx.moveTo(34, -110); ctx.lineTo(74, -110); ctx.lineTo(102, -82); ctx.lineTo(34, -82); ctx.closePath(); fillStroke('#1b2340', 3);
      rr(ctx, 108, -74, 14, 38, 4); fillStroke(P.metalD, 3);
      rr(ctx, 104, -38, 26, 11, 4); fillStroke(P.metal, 3);
      rr(ctx, 112, -66, 10, 8, 3); glowShape();
      rr(ctx, 6, -156, 11, 44, 4); fillStroke(P.metalD, 3);
      rr(ctx, -120, -144, 78, 30, 5); fillStroke(P.metalD, 3);
      for (const y of [-138, -129, -120]) { circle(ctx, -44, y + 4, 4, '#ff5a36', P.out); }
      wheel(-96, -22, 23); wheel(-50, -22, 23); wheel(82, -22, 23);
    } else if (type === 'bike') {
      flame(-96, -46, 50, 7);
      ctx.lineWidth = 12; ctx.strokeStyle = P.out;
      ctx.beginPath(); ctx.moveTo(-62, -30); ctx.lineTo(-10, -76); ctx.lineTo(54, -76); ctx.lineTo(70, -30); ctx.stroke();
      ctx.lineWidth = 6; ctx.strokeStyle = P.metal; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-40, -70); ctx.quadraticCurveTo(-10, -112, 40, -98); ctx.lineTo(96, -80); ctx.lineTo(84, -56); ctx.lineTo(10, -54); ctx.lineTo(-30, -48); ctx.closePath(); fillStroke(P.main);
      rr(ctx, -62, -96, 44, 14, 6); fillStroke('#2b3142', 3);
      rr(ctx, -4, -86, 70, 7, 3); fillStroke(P.accent, 2.5);
      rr(ctx, -98, -54, 46, 10, 5); fillStroke(P.metalD, 3);
      ctx.beginPath(); ctx.moveTo(78, -84); ctx.lineTo(96, -84); ctx.lineTo(92, -72); ctx.lineTo(80, -72); ctx.closePath(); glowShape();
      rr(ctx, 26, -66, 76, 5, 2); fillStroke(P.metal, 2.5); rr(ctx, 26, -58, 76, 5, 2); fillStroke(P.metal, 2.5);
      wheel(-62, -28, 28); wheel(70, -28, 28);
    } else if (type === 'drill') {
      rr(ctx, -112, -42, 202, 42, 21); fillStroke('#2b3142');
      for (let i = 0; i < 5; i++) circle(ctx, -88 + i * 40, -21, 11, P.metalD, P.out);
      ctx.beginPath(); ctx.moveTo(-104, -42); ctx.lineTo(82, -42); ctx.lineTo(82, -100); ctx.lineTo(-78, -104); ctx.lineTo(-104, -74); ctx.closePath(); fillStroke(P.main);
      rr(ctx, -84, -66, 150, 8, 4); fillStroke(P.accent, 2.5);
      rr(ctx, 20, -92, 40, 18, 6); glowShape();
      ctx.beginPath(); ctx.moveTo(82, -28); ctx.lineTo(82, -112); ctx.lineTo(176, -70); ctx.closePath(); fillStroke(P.metal);
      ctx.save(); ctx.clip();
      ctx.strokeStyle = P.metalD; ctx.lineWidth = 6;
      const off = (t * 120) % 24;
      for (let x = 70 - off; x < 190; x += 24) { ctx.beginPath(); ctx.moveTo(x, -116); ctx.lineTo(x + 26, -24); ctx.stroke(); }
      ctx.restore();
      ctx.beginPath(); ctx.moveTo(82, -28); ctx.lineTo(82, -112); ctx.lineTo(176, -70); ctx.closePath(); ctx.lineWidth = 4; ctx.strokeStyle = P.out; ctx.stroke();
    } else if (type === 'heli') {
      ctx.translate(0, -56 - Math.sin(t * 5) * 5);
      ctx.strokeStyle = P.out; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-50, 30); ctx.lineTo(60, 30); ctx.moveTo(-30, 12); ctx.lineTo(-36, 30); ctx.moveTo(40, 12); ctx.lineTo(46, 30); ctx.stroke();
      rr(ctx, -140, -26, 100, 14, 6); fillStroke(P.main);
      ctx.beginPath(); ctx.moveTo(-138, -22); ctx.lineTo(-150, -56); ctx.lineTo(-126, -56); ctx.lineTo(-118, -22); ctx.closePath(); fillStroke(P.accent);
      ctx.save(); ctx.translate(-140, -40); ctx.scale(1, Math.abs(Math.sin(t * 40)) + 0.15);
      ctx.beginPath(); ctx.ellipse(0, 0, 4, 22, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(40,46,64,.7)'; ctx.fill(); ctx.restore();
      ctx.beginPath(); ctx.ellipse(10, -16, 74, 34, 0, 0, Math.PI * 2); fillStroke(P.main);
      ctx.beginPath(); ctx.ellipse(44, -24, 30, 18, 0, 0, Math.PI * 2); glowShape();
      rr(ctx, -50, -6, 110, 7, 3); fillStroke(P.accent, 2.5);
      rr(ctx, 2, -62, 12, 14, 4); fillStroke(P.metalD, 3);
      rr(ctx, 58, 4, 22, 12, 4); fillStroke(P.metalD, 3); rr(ctx, 70, 7, 30, 5, 2); fillStroke(P.metal, 2.5);
      rr(ctx, -24, 4, 54, 14, 6); fillStroke(P.metalD, 3);
      ctx.beginPath(); ctx.moveTo(30, 5); ctx.lineTo(40, 11); ctx.lineTo(30, 17); ctx.closePath(); fillStroke('#ff5a36', 2);
      const sw = Math.cos(t * 34);
      ctx.save(); ctx.translate(8, -64); ctx.scale(sw, 1);
      rr(ctx, -120, -4, 240, 8, 4); ctx.fillStyle = 'rgba(40,46,64,.75)'; ctx.fill(); ctx.restore();
    }
    // kilat muncung senjata
    if (f.muzzle > 0) {
      const tip = (VEH_TIPS[type] || {})[f.muzzleKey || 'gun'];
      if (tip) {
        ctx.save(); ctx.translate(tip[0], tip[1]); ctx.globalCompositeOperation = 'lighter';
        const r = 10 + Math.random() * 8;
        ctx.beginPath();
        for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, rr2 = i % 2 ? r * 0.4 : r; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr2 + r * 0.6, Math.sin(a) * rr2); }
        ctx.closePath(); ctx.fillStyle = 'rgba(255,230,120,.95)'; ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }
  const VEH_TIPS = {
    car: { gun: [124, -67], pod: [22, -105] }, jet: { gun: [96, 12] }, tank: { gun: [36, -129], pod: [162, -98] },
    truck: { gun: [-40, -126], pod: [-40, -126] }, bike: { gun: [102, -60] }, drill: { gun: [176, -70], pod: [176, -70] }, heli: { gun: [100, 9], pod: [40, 11] },
  };

  // Titik penting dalam koordinat dunia
  function points(f) {
    const J = solve(f.pose, f.d);
    const w = p => ({ x: f.x + p.x * f.facing * f.size, y: f.y + p.y * f.size });
    return {
      handF: w({ x: J.aF.hd.x + Math.sin(J.aF.a2) * 14, y: J.aF.hd.y + Math.cos(J.aF.a2) * 14 }),
      handB: w(J.aB.hd),
      elbowF: w(J.aF.el),
      footF: w({ x: J.lF.ft.x + 20, y: J.lF.ft.y }),
      core: w(J.core),
      head: w({ x: J.neck.x, y: J.neck.y - 24 }),
      chest: w({ x: J.hip.x, y: J.hip.y - 70 }),
    };
  }

  return { draw, drawVehicle, drawDrillBit, points, mix, rr };
})();
