'use strict';
// Siang & malam. t = 0..1 untuk satu hari penuh.
// Matahari terbit sekitar t=0.975, terbenam sekitar t=0.675 (siang ~7 minit, malam ~3 minit).

const DAY_LENGTH = 600;      // saat untuk satu hari penuh
const NOON = 0.3;

function lerp3(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function smooth(e0, e1, x) { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }
function norm3(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }

const DayNight = {
  env(t) {
    const u = (t + 0.025) % 1;                     // 0 = matahari terbit
    const sunA = u < 0.7 ? (u / 0.7) * Math.PI : Math.PI + ((u - 0.7) / 0.3) * Math.PI;
    const moonA = sunA - Math.PI;
    const sun = norm3([Math.cos(sunA), Math.sin(sunA), 0.35]);
    const moon = norm3([Math.cos(moonA), Math.sin(moonA), -0.3]);
    const elev = Math.sin(sunA);
    const day = smooth(-0.12, 0.2, elev);          // 1 = siang, 0 = malam
    const tw = Math.max(0, 1 - Math.abs(elev) / 0.3) * (elev > -0.2 ? 1 : 0); // senja / subuh
    let horizon = lerp3([0.07, 0.09, 0.2], [0.72, 0.86, 1.0], day);
    let zenith = lerp3([0.02, 0.03, 0.1], [0.3, 0.58, 0.95], day);
    horizon = lerp3(horizon, [1.0, 0.6, 0.38], tw * 0.75);
    zenith = lerp3(zenith, [0.36, 0.38, 0.72], tw * 0.5);
    let sky = lerp3([0.27, 0.3, 0.48], [1, 1, 1], day);
    sky = lerp3(sky, [1.0, 0.82, 0.68], tw * 0.35);
    let cloud = lerp3([0.24, 0.26, 0.38], [1, 1, 1], day);
    cloud = lerp3(cloud, [1.0, 0.75, 0.7], tw * 0.6);
    return { sun, moon, day, night: 1 - day, horizon, zenith, sky, cloud };
  },
  isNight(t) { return this.env(t).day < 0.35; },
};
