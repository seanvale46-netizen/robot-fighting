'use strict';
/* Enjin pertarungan: pejuang, AI musuh, kesan visual, latar bandar dan HUD. */
const Game = (() => {
  const W = 960, H = 540, GROUND = 488, LEFT = 50, RIGHT = 910;
  const FONT = '"Arial Rounded MT Bold","Trebuchet MS","Segoe UI",Verdana,sans-serif';

  const THEMES = [
    { tint: ['rgba(255,236,190,.06)', 'rgba(40,60,120,.08)'], sky: ['#3d8fe0', '#bfe6ff'], far: '#8fb5d9', mid: '#5d7fa6', win: '#d6ecff', winOff: '#46658c', lit: 0.25, road: '#3b404c', curb: '#9aa3b0', cloud: 'rgba(255,255,255,.85)', house: '#7d93b0', roof: '#c0563f', sun: { x: 820, y: 120, r: 44, c: '#fff6b0' } },
    { tint: ['rgba(255,140,60,.12)', 'rgba(120,40,90,.14)'], sky: ['#ff6a5a', '#ffc27a'], far: '#c0708a', mid: '#6e3b6e', win: '#ffd98a', winOff: '#4e2a52', lit: 0.45, road: '#3a2f3d', curb: '#a37b7b', cloud: 'rgba(255,214,190,.75)', house: '#5b3557', roof: '#2e1a30', sun: { x: 760, y: 330, r: 70, c: '#ffe08a' } },
    { tint: ['rgba(60,80,190,.12)', 'rgba(10,10,40,.2)'], sky: ['#070b26', '#283070'], far: '#1d2457', mid: '#141a3d', win: '#ffe27a', winOff: '#1d2550', lit: 0.55, road: '#23263a', curb: '#4c5272', cloud: 'rgba(120,130,190,.3)', house: '#1b2148', roof: '#0e1230', stars: true, moon: { x: 790, y: 105, r: 34 } },
    { tint: ['rgba(90,110,140,.14)', 'rgba(20,30,50,.18)'], sky: ['#2c3340', '#6a7386'], far: '#4a5263', mid: '#30363f', win: '#cfe3ff', winOff: '#3a414c', lit: 0.3, road: '#2a2e36', curb: '#5b636f', cloud: 'rgba(60,66,80,.85)', house: '#3b424d', roof: '#22262d', rain: true },
    // dunia pengembaraan
    { tint: ['rgba(255,190,90,.14)', 'rgba(190,100,40,.1)'], kind: 'gurun', sky: ['#f59e4c', '#fde7b5'], far: '#e3ad6f', mid: '#c98b4f', road: '#d9a15b', curb: '#c48a4a', cloud: 'rgba(255,240,210,.6)', sun: { x: 780, y: 110, r: 52, c: '#fff3b0' } },
    { tint: ['rgba(90,230,255,.1)', 'rgba(0,40,100,.28)'], kind: 'laut', sky: ['#36c2e0', '#08345c'], far: '#0e4f73', mid: '#13698f', road: '#c9b27a', curb: '#a8925e', cloud: 'rgba(0,0,0,0)', bubbles: true, noHeli: true },
    { tint: ['rgba(70,0,0,.16)', 'rgba(255,90,20,.16)'], kind: 'gunung', sky: ['#1e0606', '#a8321b'], far: '#3a1a14', mid: '#24100c', road: '#2b211e', curb: '#4a2e24', cloud: 'rgba(60,30,25,.7)', embers: true, noHeli: true },
    { tint: ['rgba(90,50,180,.12)', 'rgba(20,10,60,.18)'], kind: 'angkasa', sky: ['#04020d', '#1d1145'], far: '#2a2550', mid: '#3a3560', road: '#7d8194', curb: '#9da1b3', cloud: 'rgba(0,0,0,0)', stars: true, noHeli: true },
    // 🪼 Dunia Fayyadh (dunia ke-7)
    { tint: ['rgba(255,120,220,.08)', 'rgba(40,10,90,.2)'], kind: 'fayyadh', sky: ['#120734', '#a2409e'], far: '#2b1352', mid: '#1d0d3c', road: '#2e1850', curb: '#6a3fa0', cloud: 'rgba(255,160,230,.16)', stars: true, noHeli: true, jellies: true, twisters: true },
  ];

  const GRAV = 2600;

  /*
   * Serangan biasa & kombo.
   * next: butang seterusnya yang menyambung kombo (tekan semasa serangan sedang berlaku).
   */
  const MOVES = {
    jab: { wind: 0.09, act: 0.08, rec: 0.2, range: 185, dmg: 6, push: 120, stun: 0.34, en: 6, shake: 3, fx: 'punch', next: { punch: 'cross', kick: 'kick' } },
    cross: { wind: 0.09, act: 0.09, rec: 0.24, range: 192, dmg: 7, push: 150, stun: 0.36, en: 7, shake: 4, fx: 'punch', next: { punch: 'upper', kick: 'spin' } },
    upper: { wind: 0.13, act: 0.12, rec: 0.32, range: 180, dmg: 11, push: 90, launch: 900, en: 10, shake: 9, fx: 'upper', hop: 380, name: 'UPPERCUT GERGASI!', next: { kick: 'meteor' } },
    kick: { wind: 0.2, act: 0.1, rec: 0.3, range: 212, dmg: 10, push: 260, stun: 0.44, en: 9, shake: 6, fx: 'kick', next: { kick: 'flip', punch: 'SIG' } },
    spin: { wind: 0.2, act: 0.12, rec: 0.34, range: 230, dmg: 14, push: 720, launch: 420, en: 12, shake: 12, fx: 'kick', name: 'TENDANG PUTING BELIUNG!' },
    flip: { wind: 0.06, act: 0.24, rec: 0.34, range: 205, dmg: 13, push: 150, launch: 850, en: 12, shake: 10, fx: 'kick', jump: 700, name: 'BACKFLIP KICK!', next: { kick: 'heli' } },
    meteor: { wind: 0.1, act: 0.6, rec: 0.3, range: 200, dmg: 16, push: 90, slam: true, en: 12, shake: 16, fx: 'kick', jump: 880, zr: 300, name: 'HENTAKAN METEOR!' },
    jet: { wind: 0.05, act: 0.24, rec: 0.26, range: 200, dmg: 12, push: 480, stun: 0.5, en: 10, shake: 9, fx: 'punch', dash: 950, name: 'TUMBUKAN JET!' },
    // ── jurus semua robot ──
    throw: { wind: 0.08, act: 0.1, rec: 0.42, range: 150, dmg: 14, grab: true, en: 10, fx: 'punch', name: 'HEMPAS GERGASI!' },
    sweep: { wind: 0.12, act: 0.12, rec: 0.32, range: 218, dmg: 8, push: 140, launch: 380, low: true, en: 8, shake: 7, fx: 'low', name: 'SAPUAN KAKI!' },
    heli: { wind: 0.04, act: 0.56, rec: 0.2, range: 210, en: 10, fx: 'kick', air: true, name: 'TENDANGAN HELIKOPTER!', multi: { times: [0.04, 0.16, 0.28, 0.4], dmg: 3.5, push: 40, lastT: 0.5, last: { dmg: 7, launch: 600, push: 320 }, arc: 'spin' } },
    airPunch: { wind: 0.05, act: 0.1, rec: 0.16, range: 185, dmg: 6, push: 120, stun: 0.36, en: 6, shake: 4, fx: 'punch', air: true, next: { kick: 'diveKick' } },
    diveKick: { wind: 0.06, act: 0.6, rec: 0.14, range: 175, dmg: 10, push: 300, launch: 360, en: 9, shake: 8, fx: 'kick', air: true, dive: true, zr: 200 },
    // ── jurus khas setiap robot ──
    plasma: { wind: 0.22, act: 0.1, rec: 0.34, noMelee: true, proj: 'ball', en: 6, name: 'BOLA PLASMA!' },
    flykick: { wind: 0.12, act: 0.42, rec: 0.22, range: 195, dmg: 12, push: 420, launch: 520, en: 10, shake: 9, fx: 'kick', hold: true, name: 'TENDANGAN TERBANG!' },
    tinju: { wind: 0.06, act: 0.56, rec: 0.32, range: 195, en: 12, fx: 'punch', name: 'TINJU BERTUBI-TUBI!', multi: { times: [0, 0.08, 0.16, 0.24, 0.32], dmg: 3, push: 25, lastT: 0.45, last: { dmg: 8, launch: 900, push: 120 } } },
    teleport: { wind: 0.2, act: 0.12, rec: 0.25, range: 200, dmg: 10, push: 260, stun: 0.5, en: 8, shake: 7, fx: 'punch', name: 'TUMBUKAN KILAT!' },
    slide: { wind: 0.08, act: 0.34, rec: 0.24, range: 165, dmg: 9, push: 200, launch: 380, low: true, en: 8, shake: 6, fx: 'low', name: 'GELONGSOR KILAT!' },
    kilat: { wind: 0.06, act: 0.6, rec: 0.3, range: 215, en: 12, fx: 'kick', name: 'TENDANGAN KILAT SERIBU!', multi: { times: [0, 0.07, 0.14, 0.21, 0.28, 0.35], dmg: 2.5, push: 20, lastT: 0.48, last: { dmg: 8, launch: 450, push: 480 } } },
    charge: { wind: 0.18, act: 0.38, rec: 0.3, range: 175, dmg: 13, push: 650, launch: 420, en: 10, shake: 12, fx: 'punch', name: 'REMPUHAN BADAK!' },
    stomp: { wind: 0.26, act: 0.1, rec: 0.36, noMelee: true, proj: 'quake', en: 6, name: 'HENTAK BUMI!' },
    suplex: { wind: 0.08, act: 0.12, rec: 0.42, range: 165, dmg: 18, grab: true, big: true, en: 12, fx: 'punch', name: 'HEMPASAN BADAK!' },
    crescent: { wind: 0.18, act: 0.1, rec: 0.34, noMelee: true, proj: 'wave', en: 6, name: 'TETAKAN BULAN SABIT!' },
    shadow: { wind: 0.1, act: 0.26, rec: 0.26, noMelee: true, dmg: 11, en: 9, name: 'LANGKAH BAYANG!' },
    tari: { wind: 0.12, act: 0.62, rec: 0.3, range: 230, en: 12, fx: 'slash', name: 'TARIAN PEDANG!', multi: { times: [0, 0.15, 0.3], dmg: 4, push: 40, lastT: 0.5, last: { dmg: 9, launch: 850, push: 200 }, arc: 'big' } },
    cannon: { wind: 0.22, act: 0.1, rec: 0.36, noMelee: true, proj: 'cannon', en: 6, name: 'TEMBAKAN MERIAM!' },
    kneejet: { wind: 0.1, act: 0.3, rec: 0.26, range: 175, dmg: 11, push: 300, launch: 620, en: 9, shake: 9, fx: 'kick', name: 'LUTUT ROKET!' },
    airstrike: { wind: 0.1, act: 0.55, rec: 0.3, range: 180, dmg: 8, push: 80, launch: 760, en: 12, shake: 8, fx: 'kick', name: 'SERANGAN UDARA!' },
    shard: { wind: 0.2, act: 0.1, rec: 0.34, noMelee: true, proj: 'shard', en: 6, name: 'PELURU AIS!' },
    icespike: { wind: 0.2, act: 0.1, rec: 0.36, noMelee: true, proj: 'spike', en: 6, name: 'DURI AIS!' },
    blizzard: { wind: 0.08, act: 0.52, rec: 0.32, range: 215, en: 12, fx: 'kick', name: 'BADAI SALJI!', multi: { times: [0, 0.12, 0.24], dmg: 3.5, push: 30, lastT: 0.4, last: { dmg: 6, freeze: 1.3, push: 0 }, arc: 'spin' } },
    // ── jurus robot baharu ──
    grenade: { wind: 0.18, act: 0.1, rec: 0.34, noMelee: true, proj: 'grenade', en: 6, name: 'BOM TANGAN!' },
    talon: { wind: 0.1, act: 0.6, rec: 0.22, range: 190, dmg: 12, push: 360, launch: 500, en: 10, shake: 10, fx: 'kick', hold: true, name: 'CAKAR HELANG!' },
    sayap: { wind: 0.08, act: 0.56, rec: 0.3, range: 225, en: 12, fx: 'slash', name: 'SAYAP HELANG!', multi: { times: [0, 0.11, 0.22, 0.33], dmg: 3, push: 30, lastT: 0.46, last: { dmg: 8, launch: 820, push: 160 }, arc: 'big' } },
    whip: { wind: 0.16, act: 0.1, rec: 0.32, range: 330, dmg: 9, push: 120, stun: 0.6, en: 8, shake: 6, fx: 'punch', name: 'CEMETI ELEKTRIK!' },
    gasing: { wind: 0.08, act: 0.62, rec: 0.3, range: 200, en: 10, fx: 'kick', dashV: 330, name: 'GASING PUTING BELIUNG!', multi: { times: [0, 0.12, 0.24, 0.36], dmg: 3, push: 40, lastT: 0.5, last: { dmg: 6, launch: 520, push: 300 }, arc: 'spin' } },
    pusaran: { wind: 0.06, act: 0.62, rec: 0.3, range: 220, en: 12, fx: 'kick', name: 'PUSARAN ANGIN!', multi: { times: [0, 0.1, 0.2, 0.3, 0.4], dmg: 2.5, push: 20, lastT: 0.52, last: { dmg: 8, launch: 900, push: 120 }, arc: 'spin' } },
    magpull: { wind: 0.14, act: 0.12, rec: 0.3, noMelee: true, en: 6, name: 'TARIKAN MAGNET!' },
    hammer: { wind: 0.3, act: 0.12, rec: 0.36, range: 215, dmg: 15, push: 200, launch: 620, en: 12, shake: 14, fx: 'upper', name: 'TUKUL GERGASI!' },
    drillpunch: { wind: 0.08, act: 0.6, rec: 0.3, range: 200, en: 12, fx: 'punch', name: 'TUMBUKAN GERUDI!', multi: { times: [0, 0.07, 0.14, 0.21, 0.28, 0.35], dmg: 2.2, push: 15, lastT: 0.48, last: { dmg: 9, launch: 760, push: 280 } } },
    disc: { wind: 0.18, act: 0.1, rec: 0.32, noMelee: true, proj: 'saw', en: 6, name: 'CAKERA GERGAJI!' },
    sawdash: { wind: 0.1, act: 0.4, rec: 0.28, range: 175, en: 9, fx: 'slash', dashV: 700, name: 'PECUTAN GERGAJI!', multi: { times: [0.04, 0.14, 0.24], dmg: 4, push: 60, lastT: 0.34, last: { dmg: 5, push: 420, launch: 320 } } },
    // 🔥 BARA (kawal api)
    bolaapi: { wind: 0.2, act: 0.1, rec: 0.32, noMelee: true, proj: 'fireball', en: 6, name: 'BOLA API!' },
    apiseribu: { wind: 0.2, act: 0.1, rec: 0.32, noMelee: true, proj: 'efire', en: 6, name: 'BOLA API 1000!' },
    boosthoi: { wind: 0.1, act: 0.3, rec: 0.26, range: 185, dmg: 12, push: 320, launch: 600, en: 9, shake: 10, fx: 'kick', dashV: 560, name: 'BOOST HOI!' },
    spikemerah: { wind: 0.2, act: 0.1, rec: 0.36, noMelee: true, proj: 'rspike', en: 6, name: 'SPIKE MERAH!' },
    aisseribu: { wind: 0.2, act: 0.1, rec: 0.34, noMelee: true, proj: 'eice', en: 6, name: 'BOLA AIS 1000!' },
    jellyup: { wind: 0.2, act: 0.1, rec: 0.36, noMelee: true, proj: 'jellyup', en: 6, name: 'TEMBAK KE ATAS!' },
    megapunch: { wind: 0.3, act: 0.14, rec: 0.36, range: 235, dmg: 15, push: 620, launch: 380, en: 10, shake: 14, fx: 'punch', dashV: 650, big: true, name: 'TUMBUKAN BESAR!' },
    hentakapi: { wind: 0.3, act: 0.1, rec: 0.36, noMelee: true, proj: 'firequake', en: 6, name: 'HENTAKAN API!' },
    tinjuapi: { wind: 0.08, act: 0.62, rec: 0.3, range: 205, en: 12, fx: 'punch', name: 'TINJU BERAPI!', multi: { times: [0, 0.07, 0.14, 0.21, 0.28, 0.35, 0.42], dmg: 2, push: 15, lastT: 0.52, last: { dmg: 9, launch: 880, push: 240 } } },
    gergaji: { wind: 0.08, act: 0.6, rec: 0.3, range: 215, en: 12, fx: 'slash', name: 'GERGAJI BERPUSING!', multi: { times: [0, 0.1, 0.2, 0.3, 0.4], dmg: 2.6, push: 20, lastT: 0.52, last: { dmg: 8, launch: 780, push: 220 }, arc: 'big' } },
    // 🐾 HAIWAN PERKASA
    belalaihayun: { wind: 0.18, act: 0.12, rec: 0.32, range: 250, dmg: 12, push: 460, launch: 300, en: 9, shake: 9, fx: 'punch', name: 'HAYUNAN BELALAI!' },
    hentakgajah: { wind: 0.28, act: 0.1, rec: 0.36, noMelee: true, proj: 'quake', en: 6, name: 'HENTAKAN GAJAH!' },
    rempuhgajah: { wind: 0.16, act: 0.36, rec: 0.3, range: 185, dmg: 14, push: 700, launch: 420, en: 10, shake: 12, fx: 'punch', dashV: 640, armorMove: true, name: 'REMPUHAN GAJAH!' },
    terkam: { wind: 0.1, act: 0.42, rec: 0.24, range: 200, dmg: 12, push: 380, launch: 520, en: 10, shake: 9, fx: 'kick', hold: true, name: 'TERKAMAN HARIMAU!' },
    aum: { wind: 0.2, act: 0.1, rec: 0.34, noMelee: true, proj: 'roar', en: 6, name: 'AUMAN HARIMAU!' },
    cakarbelang: { wind: 0.08, act: 0.56, rec: 0.3, range: 225, en: 12, fx: 'slash', name: 'CAKAR BELANG!', multi: { times: [0, 0.11, 0.22, 0.33], dmg: 3, push: 30, lastT: 0.46, last: { dmg: 8, launch: 820, push: 160 }, arc: 'big' } },
    pelukberuang: { wind: 0.08, act: 0.12, rec: 0.42, range: 165, dmg: 17, grab: true, big: true, en: 12, fx: 'punch', name: 'PELUKAN BERUANG!' },
    balingmadu: { wind: 0.2, act: 0.1, rec: 0.34, noMelee: true, proj: 'honey', en: 6, name: 'BALING MADU!' },
    tamparberuang: { wind: 0.06, act: 0.56, rec: 0.32, range: 200, en: 12, fx: 'punch', name: 'TAMPARAN BERUANG!', multi: { times: [0, 0.09, 0.18, 0.27], dmg: 3.2, push: 30, lastT: 0.45, last: { dmg: 8, launch: 860, push: 160 } } },
    tinjukanggaru: { wind: 0.06, act: 0.56, rec: 0.3, range: 200, en: 12, fx: 'punch', name: 'TINJU KANGGARU!', multi: { times: [0, 0.08, 0.16, 0.24, 0.32], dmg: 3, push: 25, lastT: 0.45, last: { dmg: 8, launch: 900, push: 120 } } },
    tendangkanggaru: { wind: 0.12, act: 0.42, rec: 0.24, range: 210, dmg: 13, push: 480, launch: 560, en: 10, shake: 10, fx: 'kick', hold: true, name: 'TENDANGAN BERKEMBAR!' },
    ekorkanggaru: { wind: 0.2, act: 0.12, rec: 0.34, range: 230, dmg: 14, push: 720, launch: 420, en: 12, shake: 12, fx: 'kick', name: 'TENDANGAN EKOR!' },
    // 🧟 MONSTER SWAT
    perisaiswat: { wind: 0.12, act: 0.36, rec: 0.3, range: 205, dmg: 13, push: 680, launch: 380, en: 10, shake: 11, fx: 'punch', dashV: 700, armorMove: true, name: 'REMPUHAN SWAT!' },
    hentakzombie: { wind: 0.3, act: 0.1, rec: 0.36, noMelee: true, proj: 'quake', en: 6, name: 'HENTAKAN GERGASI!' },
    cakarzombie: { wind: 0.08, act: 0.56, rec: 0.3, range: 235, en: 12, fx: 'slash', name: 'CAKAR ZOMBIE!', multi: { times: [0, 0.1, 0.2, 0.3], dmg: 3.2, push: 30, lastT: 0.44, last: { dmg: 8, launch: 860, push: 160 }, arc: 'big' } },
    // ⛏️ GERUDI PERKASA
    tumbukgerudi: { wind: 0.08, act: 0.62, rec: 0.3, range: 210, en: 12, fx: 'punch', dashV: 520, name: 'TUMBUKAN GERUDI!', multi: { times: [0, 0.07, 0.14, 0.21, 0.28, 0.35, 0.42], dmg: 2.2, push: 12, lastT: 0.5, last: { dmg: 9, launch: 720, push: 320 } } },
    gerudiroket: { wind: 0.14, act: 0.3, rec: 0.32, range: 205, dmg: 13, push: 160, launch: 980, en: 10, shake: 12, fx: 'upper', name: 'GERUDI ROKET!' },
    gerudiberkembar: { wind: 0.08, act: 0.6, rec: 0.3, range: 215, en: 12, fx: 'punch', name: 'GERUDI BERKEMBAR!', multi: { times: [0, 0.08, 0.16, 0.24, 0.32, 0.4], dmg: 2.6, push: 20, lastT: 0.5, last: { dmg: 9, launch: 820, push: 220 } } },
    // ── jurus dalam bentuk kenderaan ──
    ram: { wind: 0.06, act: 0.3, rec: 0.24, range: 165, dmg: 10, push: 520, launch: 300, en: 8, shake: 9, fx: 'punch', veh: true, dashV: 900, name: 'REMPUHAN!' },
    nitro: { wind: 0.1, act: 0.45, rec: 0.26, range: 170, dmg: 13, push: 600, launch: 520, en: 10, shake: 12, fx: 'punch', veh: true, dashV: 1250, name: 'NITRO TURBO!' },
    bombrun: { wind: 0.08, act: 0.7, rec: 0.2, noMelee: true, en: 8, veh: true, hold: true, name: 'SERANGAN BOM!' },
    shell: { wind: 0.2, act: 0.1, rec: 0.36, noMelee: true, proj: 'shell', en: 7, veh: true, name: 'TEMBAKAN KEBAL!' },
    bulldoze: { wind: 0.1, act: 0.45, rec: 0.3, range: 175, en: 10, fx: 'punch', veh: true, dashV: 620, armorMove: true, name: 'JENTOLAK!', multi: { times: [0.05, 0.2], dmg: 5, push: 120, lastT: 0.35, last: { dmg: 6, push: 650, launch: 380 } } },
    wheelie: { wind: 0.08, act: 0.5, rec: 0.24, range: 175, dmg: 11, push: 300, launch: 460, en: 9, shake: 9, fx: 'kick', veh: true, hold: true, name: 'LOMPATAN WHEELIE!' },
    tunnel: { wind: 0.12, act: 0.62, rec: 0.3, noMelee: true, dmg: 13, en: 10, veh: true, name: 'TEROWONG GERUDI!' },
    rocketpods: { wind: 0.14, act: 0.4, rec: 0.3, noMelee: true, en: 8, veh: true, name: 'ROKET HELIKOPTER!' },
    vgun: { wind: 0.04, act: 0.46, rec: 0.14, noMelee: true, en: 6, veh: true },
    vlaser: { wind: 0.06, act: 0.4, rec: 0.16, noMelee: true, en: 6, veh: true },
    vmissile: { wind: 0.1, act: 0.25, rec: 0.3, noMelee: true, en: 7, veh: true, name: 'PELURU BERPANDU!' },
    vrocket: { wind: 0.1, act: 0.3, rec: 0.3, noMelee: true, en: 7, veh: true, name: 'PELANCAR ROKET!' },
    // ── jurus bentuk haiwan robot ──
    bsembur: { wind: 0.08, act: 0.5, rec: 0.2, noMelee: true, en: 6, veh: true, name: 'SEMBURAN AIR!' },
    bhentak: { wind: 0.3, act: 0.1, rec: 0.36, noMelee: true, proj: 'quake', en: 7, veh: true, tilt: true, name: 'HENTAKAN GAJAH!' },
    bgading: { wind: 0.1, act: 0.42, rec: 0.28, range: 190, dmg: 13, push: 640, launch: 420, en: 10, shake: 12, fx: 'punch', veh: true, dashV: 900, armorMove: true, name: 'REMPUHAN GADING!' },
    baum: { wind: 0.14, act: 0.12, rec: 0.3, noMelee: true, en: 6, veh: true, name: 'AUMAN HARIMAU!' },
    bterkam: { wind: 0.1, act: 0.5, rec: 0.24, range: 195, dmg: 12, push: 320, launch: 560, en: 9, shake: 10, fx: 'slash', veh: true, hold: true, name: 'TERKAMAN HARIMAU!' },
    bcakar: { wind: 0.06, act: 0.45, rec: 0.26, range: 195, en: 10, fx: 'slash', veh: true, dashV: 1050, name: 'CAKARAN LARIAN!', multi: { times: [0.05, 0.16, 0.27], dmg: 3, push: 60, lastT: 0.36, last: { dmg: 6, push: 420, launch: 600 } } },
    bmadu: { wind: 0.1, act: 0.3, rec: 0.3, noMelee: true, en: 7, veh: true, name: 'BALING MADU!' },
    btampar: { wind: 0.32, act: 0.12, rec: 0.36, range: 220, dmg: 14, push: 460, launch: 520, en: 10, shake: 14, fx: 'punch', veh: true, tilt: true, name: 'TAMPARAN BERUANG!' },
    bguling: { wind: 0.1, act: 0.48, rec: 0.26, range: 180, dmg: 12, push: 600, launch: 460, en: 10, shake: 11, fx: 'punch', veh: true, dashV: 980, armorMove: true, name: 'GULINGAN BERUANG!' },
    btinju: { wind: 0.04, act: 0.46, rec: 0.2, range: 250, en: 8, fx: 'punch', veh: true, name: 'TINJU KANGGARU!', multi: { times: [0.02, 0.11, 0.2], dmg: 2.5, push: 30, lastT: 0.3, last: { dmg: 6, push: 380, launch: 420 } } },
    blompat: { wind: 0.08, act: 0.5, rec: 0.24, range: 205, dmg: 13, push: 420, launch: 600, en: 9, shake: 10, fx: 'kick', veh: true, hold: true, name: 'TENDANGAN BERKEMBAR!' },
    blaju: { wind: 0.06, act: 0.4, rec: 0.26, range: 185, dmg: 12, push: 620, launch: 440, en: 10, shake: 11, fx: 'kick', veh: true, dashV: 1050, name: 'LOMPATAN LAJU!' },
    // ── jurus kereta monster (MONSTER SWAT) ──
    vlendir: { wind: 0.06, act: 0.4, rec: 0.18, noMelee: true, en: 6, veh: true, name: 'MERIAM LENDIR!' },
    vmonsterjump: { wind: 0.1, act: 0.55, rec: 0.26, range: 230, dmg: 14, push: 420, launch: 640, en: 10, shake: 14, fx: 'punch', veh: true, hold: true, tilt: true, name: 'HENTAKAN MONSTER!' },
    vmonsterram: { wind: 0.08, act: 0.42, rec: 0.28, range: 200, dmg: 14, push: 700, launch: 460, en: 10, shake: 12, fx: 'punch', veh: true, dashV: 1000, armorMove: true, name: 'REMPUHAN MONSTER!' },
    vdrill: { wind: 0.16, act: 0.1, rec: 0.32, noMelee: true, proj: 'shell', drill: true, en: 7, veh: true, name: 'PELURU GERUDI!' },
  };

  // Kuasa khas (guna bila tenaga ⚡ penuh)
  const POWERS = {
    laser: { ikon: '⚡', nama: 'Meriam Laser', desc: 'Tembakan laser sepanjang skrin', harga: 0, wind: 0.55, act: 0.55, rec: 0.45 },
    roket: { ikon: '🚀', nama: 'Roket Berpandu', desc: '6 roket terbang mengejar musuh', harga: 400, wind: 0.35, act: 0.62, rec: 0.35 },
    gempa: { ikon: '🌋', nama: 'Hentakan Gempa', desc: 'Lompat tinggi & hentak tanah — gelombang gegaran!', harga: 600, wind: 1.6, act: 0.45, rec: 0.35 },
    pedang: { ikon: '🗡️', nama: 'Pedang Tenaga', desc: 'Meluru & tetak musuh 5 kali', harga: 800, wind: 0.3, act: 1.15, rec: 0.35 },
    petir: { ikon: '🌩️', nama: 'Panahan Petir', desc: 'Panggil 3 petir dari langit', harga: 1000, wind: 0.45, act: 1.4, rec: 0.3 },
    ais: { ikon: '❄️', nama: 'Sinar Beku', desc: 'Bekukan musuh selama 2 saat', harga: 1200, wind: 0.4, act: 0.35, rec: 0.35 },
    gatling: { ikon: '💥', nama: 'Mesingan Plasma', desc: 'Tembak 14 peluru plasma bertubi-tubi', harga: 0, wind: 0.3, act: 1.0, rec: 0.35 },
    tornado: { ikon: '🌪️', nama: 'Puting Beliung', desc: 'Puting beliung menerbangkan musuh ke udara', harga: 0, wind: 0.35, act: 0.25, rec: 0.35 },
    magnet: { ikon: '🧲', nama: 'Tarikan Magnet', desc: 'Tarik musuh dengan magnet gergasi, kemudian hempas', harga: 0, wind: 0.3, act: 0.9, rec: 0.35 },
    cakera: { ikon: '⚙️', nama: 'Ribut Cakera', desc: '5 cakera gergaji terbang & berpatah balik', harga: 0, wind: 0.3, act: 0.5, rec: 0.35 },
    jelly: { ikon: '🪼', nama: 'Tembak Ke Atas', desc: '5 jellyfish ditembak ke atas, kemudian jatuh menyengat musuh ⚡', harga: 1500, wind: 0.3, act: 0.65, rec: 0.35 },
    mega: { ikon: '👊', nama: 'Tumbukan Besar', desc: 'Penumbuk jadi GERGASI & tumbuk musuh — gelombang kejutan!', harga: 1600, wind: 0.45, act: 0.3, rec: 0.4 },
    boostspike: { ikon: '🔺', nama: 'Boost Spike', desc: 'Boost meluru ke depan, kemudian 3 spike merah keluar dari tanah — HOI! HOI! HOI!', harga: 1200, wind: 0.3, act: 0.85, rec: 0.35 },
    apiais: { ikon: '☄️', nama: 'Bola Api & Ais 1000', desc: 'Tembak bola api 🔥 & bola ais ❄️ bertubi-tubi, kemudian BOLA AIS GERGASI — musuh beku!', harga: 2000, wind: 0.35, act: 0.85, rec: 0.35 },
    belalai: { ikon: '🐘', nama: 'Semburan Belalai', desc: 'Gajah sembur air kuat dari belalai — musuh basah kuyup & tertolak!', harga: 900, wind: 0.4, act: 0.8, rec: 0.35 },
    cakar: { ikon: '🐯', nama: 'Cakar Harimau', desc: 'Harimau meluru & cakar musuh 3 kali sepantas kilat!', harga: 1000, wind: 0.3, act: 0.75, rec: 0.35 },
    madu: { ikon: '🍯', nama: 'Bola Madu', desc: 'Baling 3 periuk madu — musuh melekit tak boleh bergerak!', harga: 800, wind: 0.35, act: 0.7, rec: 0.35 },
    lompat: { ikon: '🦘', nama: 'Lompatan Kanggaru', desc: '3 lompatan BOING BOING BOING, kemudian tendangan berkembar!', harga: 900, wind: 0.25, act: 1.25, rec: 0.35 },
    zombie: { ikon: '🧟', nama: 'Tangan Zombie', desc: 'Tangan zombie robot muncul dari tanah & tangkap musuh — 3 kali!', harga: 1200, wind: 0.35, act: 0.9, rec: 0.35 },
    api: { ikon: '🔥', nama: 'Kawal Api', desc: '3 tiang api meletus di bawah musuh, kemudian bola api gergasi', harga: 0, wind: 0.35, act: 1.25, rec: 0.35 },
    gerudi: { ikon: '⛏️', nama: 'Gerudi Bawah Tanah', desc: 'Gerudi masuk ke dalam tanah, muncul di bawah musuh & gerudi ke atas, tak boleh ditahan!', harga: 1200, wind: 0.3, act: 1.0, rec: 0.35 },
  };
  // kenderaan (rekaan asli) — setiap robot boleh bertukar bentuk
  const VEHICLES = {
    // w1 = senjata 👊 (tembak), w2 = senjata berat 🦶, dash = rempuhan ▶👊
    car: { nama: 'Kereta Sport', ikon: '🏎️', spd: 2.0, h: 100, w1: 'vgun', w2: 'vmissile', dash: 'nitro', n1: 'Mesingan Berkembar', n2: 'Peluru Berpandu', i1: '💥', i2: '🚀', s1: 'Tembak', s2: 'Peluru' },
    jet: { nama: 'Jet Pejuang', ikon: '✈️', spd: 2.2, h: 80, w1: 'vlaser', w2: 'bombrun', dash: 'ram', n1: 'Laser Jet', n2: 'Serangan Bom', i1: '⚡', i2: '💣', s1: 'Laser', s2: 'Bom' },
    tank: { nama: 'Kereta Kebal', ikon: '🪖', spd: 1.5, h: 120, w1: 'vgun', w2: 'shell', dash: 'ram', n1: 'Mesingan Kebal', n2: 'Tembakan Meriam', i1: '💥', i2: '💣', s1: 'Tembak', s2: 'Meriam' },
    truck: { nama: 'Trak Gergasi', ikon: '🚛', spd: 1.6, h: 160, w1: 'vrocket', w2: 'bulldoze', dash: 'ram', n1: 'Pelancar Roket', n2: 'Jentolak', i1: '🚀', i2: '🚛', s1: 'Roket', s2: 'Jentolak' },
    bike: { nama: 'Motosikal Laju', ikon: '🏍️', spd: 2.3, h: 110, w1: 'vgun', w2: 'wheelie', dash: 'ram', n1: 'Mesingan Motosikal', n2: 'Lompatan Wheelie', i1: '💥', i2: '🏍️', s1: 'Tembak', s2: 'Wheelie' },
    drill: { nama: 'Jentera Gerudi', ikon: '⛏️', spd: 1.5, h: 115, w1: 'vdrill', w2: 'tunnel', dash: 'ram', n1: 'Peluru Gerudi', n2: 'Terowong Gerudi', i1: '⛏️', i2: '🕳️', s1: 'Gerudi', s2: 'Terowong' },
    monster: { nama: 'Kereta Monster', ikon: '🛻', spd: 1.7, h: 215, w1: 'vlendir', w2: 'vmonsterjump', dash: 'vmonsterram', n1: 'Meriam Lendir', n2: 'Hentakan Monster', i1: '🟢', i2: '🛻', s1: 'Lendir', s2: 'Hentak' },
    // 🐾 bentuk haiwan robot (robot Haiwan Perkasa bertukar jadi haiwan; boleh dipilih juga di Bengkel)
    gajahv: { nama: 'Gajah Robot', ikon: '🐘', beast: true, spd: 1.5, h: 200, w1: 'bsembur', w2: 'bhentak', dash: 'bgading', n1: 'Semburan Air', n2: 'Hentakan Gajah', i1: '💦', i2: '🐘', s1: 'Sembur', s2: 'Hentak' },
    harimauv: { nama: 'Harimau Robot', ikon: '🐯', beast: true, spd: 2.3, h: 150, w1: 'baum', w2: 'bterkam', dash: 'bcakar', n1: 'Auman Harimau', n2: 'Terkaman', i1: '🔊', i2: '🐯', s1: 'Aum', s2: 'Terkam' },
    beruangv: { nama: 'Beruang Robot', ikon: '🐻', beast: true, spd: 1.7, h: 160, w1: 'bmadu', w2: 'btampar', dash: 'bguling', n1: 'Baling Madu', n2: 'Tamparan Beruang', i1: '🍯', i2: '🐾', s1: 'Madu', s2: 'Tampar' },
    kanggaruv: { nama: 'Kanggaru Robot', ikon: '🦘', beast: true, spd: 2.1, h: 190, w1: 'btinju', w2: 'blompat', dash: 'blaju', n1: 'Tinju Kanggaru', n2: 'Tendangan Berkembar', i1: '🥊', i2: '🦘', s1: 'Tinju', s2: 'Tendang' },
    heli: { nama: 'Helikopter', ikon: '🚁', spd: 1.9, h: 130, w1: 'vgun', w2: 'rocketpods', dash: 'ram', n1: 'Mesingan Helikopter', n2: 'Roket Helikopter', i1: '💥', i2: '🚀', s1: 'Tembak', s2: 'Roket' },
  };
  for (const k in VEHICLES) VEHICLES[k].weapon = VEHICLES[k].w2;
  // kedudukan muncung senjata kenderaan (koordinat tempatan; jet & helikopter termasuk ketinggian terapung)
  const MOUNT = {
    car: { gun: [124, -67], pod: [22, -105] }, jet: { gun: [96, -22], pod: [0, -30] }, tank: { gun: [36, -129], pod: [162, -98] },
    truck: { gun: [-40, -126], pod: [-40, -126] }, bike: { gun: [102, -60], pod: [102, -60] }, drill: { gun: [176, -70], pod: [176, -70] }, heli: { gun: [100, -47], pod: [40, -45] },
    monster: { gun: [132, -166], pod: [132, -166] }, gajahv: { gun: [206, -160], pod: [206, -160] }, harimauv: { gun: [146, -124], pod: [146, -124] }, beruangv: { gun: [146, -132], pod: [146, -132] }, kanggaruv: { gun: [150, -140], pod: [150, -140] },
  };
  const mountPos = (f, key) => { const m = (MOUNT[f.veh] || MOUNT.car)[key]; return { x: f.x + f.facing * m[0] * f.size, y: f.y + m[1] * f.size }; };
  const bodyTop = tg => tg.vehicle ? tg.y - (VEHICLES[tg.veh] || VEHICLES.car).h * tg.size : tg.y - 330 * tg.size;
  const POWER_IDS = Object.keys(POWERS);
  const SUPER_INFO = { laser: 'Meriam Laser', roket: 'Hujan Roket', gempa: 'Gempa Gergasi', pedang: 'Tetakan Seribu', petir: 'Ribut Petir', ais: 'Zaman Ais', gatling: 'Serbuan Helang', tornado: 'Taufan Gergasi', magnet: 'Medan Magnet', cakera: 'Gergaji Raksasa', api: 'Tinju Berapi Maksimum', jelly: 'Hentakan Erase Jellyfish', mega: 'Tumbukan Mega', apiais: 'Panawan Peti Maksimum', boostspike: 'Mega Spike', zombie: 'Serbuan King Zombie', belalai: 'Tsunami Gajah', cakar: 'Auman Harimau Malaya', madu: 'Hujan Madu', lompat: 'Lompatan Bulan' };
  SUPER_INFO.gerudi = 'Tumbukan Gerudi Langit';
  for (const id of POWER_IDS) POWERS[id].sup = SUPER_INFO[id];
  // Sarung Tangan Kosmik (rekaan asli): 6 Teras Kosmik — satu untuk setiap kuasa robot
  POWERS.kosmik = { ikon: '🧤', nama: 'Sarung Tangan Kosmik', desc: '6 Teras Kosmik menyerang satu demi satu, kemudian Tinju Kosmik gergasi', harga: 0, wind: 0.75, act: 1.25, rec: 0.4, sup: 'Nova Kosmik' };
  const CORES = [
    { nama: 'Teras Laser', c: '#5ff6ff' }, { nama: 'Teras Roket', c: '#ff9f1c' }, { nama: 'Teras Gempa', c: '#ff3d3d' },
    { nama: 'Teras Pedang', c: '#d65cff' }, { nama: 'Teras Petir', c: '#ffe14d' }, { nama: 'Teras Ais', c: '#e6fbff' },
  ];
  const gloveOn = () => !!Save.d.glove && (Save.d.cores || 0) >= 6;

  const COMBOS = [
    { keys: '👊 👊 👊', nama: 'Uppercut Gergasi', desc: 'Lambung musuh tinggi ke udara' },
    { keys: '👊 👊 👊 🦶', nama: 'Hentakan Meteor', desc: 'Lompat & hempas musuh ke tanah' },
    { keys: '👊 👊 🦶', nama: 'Tendang Puting Beliung', desc: 'Tendangan pusing — musuh tercampak jauh' },
    { keys: '🦶 🦶', nama: 'Backflip Kick', desc: 'Balik kuang sambil menendang ke atas' },
    { keys: '🦶 🦶 🦶', nama: 'Tendangan Helikopter', desc: 'Lepas backflip, berpusing di udara' },
    { keys: '💨 👊', nama: 'Tumbukan Jet', desc: 'Elak, kemudian meluru dengan roket' },
    { keys: '◀ + 👊', nama: 'Hempas Gergasi', desc: 'Dekat musuh: tangkap & hempas (tembus perisai!)' },
    { keys: '◀ + 🦶', nama: 'Sapuan Kaki', desc: 'Sapu kaki musuh sampai jatuh' },
    { keys: '❄️', nama: 'Pelindung Ais', desc: 'Kubah ais tahan pukulan musuh! Bila pecah, musuh dekat jadi beku (beli di 🔧 Garaj: 🪙 1200)' },
    { keys: '🌐', nama: 'Pelindung Kawasan Besar', desc: 'Kubah tenaga gergasi! Musuh terpelanting keluar & peluru musuh hancur (beli di 🔧 Garaj: 🪙 1050)' },
    { keys: '🔄', nama: 'Tukar Bentuk', desc: 'Jadi kenderaan! 👊 tembak, 🦶 senjata berat, ▶👊 rempuh' },
    { keys: '⬆ ➜ 👊 / 🦶', nama: 'Serangan Udara', desc: 'Lompat, kemudian tumbuk atau tendang menjunam' },
    { keys: '🌀 + 👊', nama: 'Kombo Udara', desc: 'Musuh terapung? Terus pukul sebelum dia jatuh!' },
  ];
  const TIPS = ['👊 👊 👊 = UPPERCUT GERGASI!', '🦶 🦶 = BACKFLIP KICK!', '👊 👊 🦶 = TENDANG PUTING BELIUNG!', '👊 👊 👊 🦶 = HENTAKAN METEOR!', '💨 lepas itu 👊 = TUMBUKAN JET!', 'Pukul musuh di udara untuk KOMBO UDARA!', 'Beli kuasa ⚡ baharu di 🔧 Garaj!', 'Bar emas ⭐ penuh? Tekan ⭐ HYPER!', '▶ + 👊 serentak = jurus khas robot kamu!', '🦶 👊 = kombo khas robot kamu!', '◀ + 👊 dekat musuh = HEMPAS GERGASI!', '⬆ lompat, kemudian 🦶 = Tendangan Junam!', '🦶 🦶 🦶 = TENDANGAN HELIKOPTER!', '🔄 = TUKAR BENTUK jadi kenderaan!', 'Dalam bentuk kenderaan, peluru tinggi terlepas atas kepala!', '❄️ PELINDUNG AIS (🔧 Garaj, 🪙 1200): kubah ais tahan pukulan musuh!', '🌐 PELINDUNG KAWASAN BESAR (🔧 Garaj, 🪙 1050): musuh terpelanting keluar!'];

  const BASE = { lean: 0.04, head: 0, fs: 0.45, fe: 2.1, bs: 0.15, be: 2.25, fh: 0.3, fk: -0.5, bh: -0.3, bk: -0.2, dx: 0 };
  const CROUCH = { lean: 0.3, fs: 0.0, fe: 2.7, bs: 0.4, be: 2.0, fh: 0.75, fk: -1.35, bh: -0.45, bk: -0.9, dx: 4 };
  const POSE = {
    block: { lean: -0.06, head: 0.15, fs: 1.15, fe: 1.85, bs: 0.95, be: 2.0, fh: 0.35, fk: -0.6, bh: -0.42, bk: -0.25 },
    hurt: { lean: -0.32, head: -0.35, fs: -0.2, fe: 0.9, bs: -0.45, be: 0.7, fh: 0.45, fk: -0.6, bh: -0.45, bk: -0.1, dx: -8 },
    air: { lean: -0.4, head: -0.4, fs: -0.5, fe: 0.6, bs: -0.7, be: 0.5, fh: 0.6, fk: -0.9, bh: 0.2, bk: -0.7 },
    getup: { lean: 0.35, fs: 0.8, fe: 1.0, bs: 0.4, be: 1.2, fh: 0.9, fk: -1.6, bh: -0.5, bk: -1.1 },
    dodge: { lean: -0.3, fs: -0.1, fe: 1.2, bs: -0.3, be: 1.0, fh: 0.6, fk: -1.0, bh: -0.5, bk: -0.4 },
    win: { lean: -0.05, head: -0.15, fs: 2.95, fe: 0.1, bs: 0.3, be: 2.2 },
    ko: { lean: -0.2, head: -0.4, fs: -0.6, fe: 0.3, bs: -0.7, be: 0.2, fh: 0.3, fk: -0.2, bh: -0.2, bk: -0.1 },
    jabW: { lean: -0.04, fs: 0.15, fe: 2.4, dx: -4 },
    jabA: { lean: 0.16, fs: 1.52, fe: 0.04, bs: 0.1, be: 2.2, dx: 12, fh: 0.42, fk: -0.55, bh: -0.42, bk: -0.15 },
    crossW: { lean: -0.08, bs: 0.0, be: 2.5, fs: 0.6, fe: 2.0, dx: -6 },
    crossA: { lean: 0.3, bs: 1.55, be: 0.04, fs: 0.25, fe: 2.3, dx: 20, fh: 0.5, fk: -0.6, bh: -0.5, bk: -0.1 },
    upperW: CROUCH,
    upperA: { lean: -0.12, head: -0.25, fs: 2.85, fe: 0.12, bs: -0.2, be: 1.6, fh: 0.2, fk: -0.15, bh: -0.35, bk: -0.1, dx: 10 },
    kickW: { lean: -0.12, fh: 1.1, fk: -1.9, fs: 0.6, fe: 2.0, bs: -0.1, be: 2.0, bh: -0.05, bk: -0.1 },
    kickA: { lean: -0.32, head: -0.1, fh: 1.5, fk: -0.04, fs: 0.1, fe: 1.5, bs: 0.6, be: 1.5, bh: -0.08, bk: -0.05 },
    spinW: { lean: 0.15, fs: 0.6, fe: 2.0, bs: 0.6, be: 2.0, fh: 0.5, fk: -1.2, bh: -0.2, bk: -0.2 },
    spinA: { lean: -0.42, head: -0.1, fh: 1.8, fk: -0.02, fs: -0.2, fe: 1.2, bs: 0.9, be: 1.2, bh: -0.05, bk: -0.05 },
    flipW: { lean: 0.1, fh: 0.8, fk: -1.4, bh: -0.3, bk: -1.0, fs: -0.3, fe: 1.0, bs: -0.3, be: 1.0 },
    flipA: { lean: -0.25, head: -0.2, fh: 1.9, fk: -0.05, bh: 0.6, bk: -0.9, fs: -0.8, fe: 0.5, bs: -0.9, be: 0.5 },
    meteorW: CROUCH,
    meteorA: { lean: -0.1, head: 0.1, fh: 2.5, fk: -0.05, bh: -0.15, bk: -0.4, fs: 2.3, fe: 0.4, bs: 2.0, be: 0.5 },
    jetW: { lean: 0.3, fs: 0.3, fe: 2.2 },
    jetA: { lean: 0.5, fs: 1.55, fe: 0.0, bs: -0.7, be: 0.6, fh: -0.1, fk: -0.5, bh: -0.6, bk: -0.4, dx: 12 },
    laserW: { lean: -0.15, head: -0.1, fs: 0.35, fe: 2.4, bs: 0.35, be: 2.4, fh: 0.5, fk: -0.6, bh: -0.55, bk: -0.15 },
    laserA: { lean: 0.12, fs: 1.45, fe: 0.08, bs: 1.38, be: 0.12, fh: 0.55, fk: -0.55, bh: -0.6, bk: -0.1 },
    aisW: { lean: -0.1, fs: 0.4, fe: 2.2, bs: 0.3, be: 2.4, fh: 0.5, fk: -0.6, bh: -0.55, bk: -0.15 },
    aisA: { lean: 0.1, fs: 1.5, fe: 0.04, bs: 0.3, be: 2.2, fh: 0.5, fk: -0.6, bh: -0.55, bk: -0.15 },
    roketW: { lean: -0.15, head: -0.2, fs: 0.2, fe: 1.8, bs: 0.1, be: 1.8, fh: 0.45, fk: -0.7, bh: -0.5, bk: -0.3 },
    roketA: { lean: -0.25, head: -0.3, fs: 1.1, fe: 1.0, bs: 0.9, be: 1.0, fh: 0.5, fk: -0.7, bh: -0.55, bk: -0.3 },
    gempaW: { lean: -0.1, fs: 2.8, fe: 0.2, bs: 2.7, be: 0.2, fh: 0.9, fk: -1.6, bh: -0.4, bk: -1.2 },
    gempaA: { lean: 0.5, head: 0.2, fs: 1.0, fe: 0.3, bs: 0.9, be: 0.3, fh: 0.8, fk: -1.4, bh: -0.6, bk: -1.0 },
    pedangW: { lean: -0.05, fs: 2.4, fe: 0.6, bs: 0.3, be: 2.2 },
    pedangA: { lean: 0.25, fs: 0.75, fe: 0.1, bs: 0.2, be: 2.2, dx: 14, fh: 0.5, fk: -0.6, bh: -0.5, bk: -0.15 },
    pedangB: { lean: -0.05, fs: 2.6, fe: 0.3, bs: 0.2, be: 2.2, fh: 0.45, fk: -0.6, bh: -0.45, bk: -0.15 },
    petirW: { lean: -0.08, head: -0.35, fs: 3.05, fe: 0.02, bs: 0.2, be: 2.3 },
    superW: { lean: -0.15, head: -0.3, fs: 2.4, fe: 0.3, bs: 2.3, be: 0.3, fh: 0.5, fk: -0.6, bh: -0.55, bk: -0.15 },
    superUp: { lean: 0, head: -0.2, fs: 2.95, fe: 0.05, bs: 0.2, be: 1.6, fh: 0.1, fk: -0.15, bh: -0.1, bk: -0.2 },
    petirA: { lean: -0.1, head: -0.4, fs: 3.05, fe: 0.02, bs: -0.3, be: 1.6, fh: 0.45, fk: -0.6, bh: -0.5, bk: -0.2 },
    kosmikW: { lean: -0.1, head: -0.3, fs: 2.95, fe: 0.05, bs: 0.3, be: 2.2, fh: 0.45, fk: -0.6, bh: -0.5, bk: -0.2 },
    kosmikA: { lean: 0.15, fs: 1.5, fe: 0.04, bs: 0.2, be: 2.2, fh: 0.55, fk: -0.6, bh: -0.6, bk: -0.1, dx: 10 },
  };

  Object.assign(POSE, {
    jump: { lean: 0.05, fs: 0.9, fe: 1.6, bs: 0.6, be: 1.8, fh: 0.9, fk: -1.7, bh: 0.4, bk: -1.4 },
    held: { lean: -0.3, head: -0.4, fs: -0.8, fe: 0.5, bs: -0.9, be: 0.4, fh: 0.5, fk: -0.4, bh: -0.1, bk: -0.3 },
    throwW: { lean: 0.15, fs: 1.3, fe: 0.5, bs: 1.2, be: 0.6, dx: 8 },
    throwA: { lean: -0.35, head: -0.2, fs: 2.9, fe: 0.2, bs: 2.8, be: 0.25, fh: 0.45, fk: -0.6, bh: -0.5, bk: -0.2 },
    sweepW: { lean: 0.35, fh: 0.9, fk: -1.8, bh: -0.5, bk: -1.3, fs: 0.6, fe: 1.8, bs: 0.2, be: 1.8 },
    sweepA: { lean: 0.55, fh: 1.45, fk: -0.1, bh: -0.6, bk: -1.4, fs: 0.9, fe: 1.4, bs: -0.4, be: 1.5 },
    heliW: { lean: -0.2, fh: 1.2, fk: -0.3, bh: 0.9, bk: -0.4, fs: -0.8, fe: 0.5, bs: -0.9, be: 0.5 },
    heliA: { lean: -0.3, fh: 1.7, fk: -0.05, bh: -0.9, bk: -0.1, fs: -1.0, fe: 0.4, bs: 1.0, be: 0.4 },
    heliB: { lean: -0.3, fh: -0.9, fk: -0.1, bh: 1.7, bk: -0.05, fs: 1.0, fe: 0.4, bs: -1.0, be: 0.4 },
    airPunchW: { lean: -0.05, fs: 0.2, fe: 2.4, fh: 0.9, fk: -1.6, bh: 0.4, bk: -1.4 },
    airPunchA: { lean: 0.3, fs: 1.9, fe: 0.05, bs: 0.3, be: 2.0, fh: 0.8, fk: -1.4, bh: 0.2, bk: -1.2 },
    diveKickW: { lean: -0.1, fh: 1.0, fk: -1.8, bh: 0.5, bk: -1.4, fs: 0.8, fe: 1.6 },
    diveKickA: { lean: -0.2, fh: 0.75, fk: -0.02, bh: 0.2, bk: -1.5, fs: -0.3, fe: 1.4, bs: 0.8, be: 1.4 },
    plasmaW: { lean: -0.15, fs: 0.3, fe: 2.3, bs: 0.35, be: 2.2, fh: 0.5, fk: -0.7, bh: -0.55, bk: -0.2 },
    plasmaA: { lean: 0.2, fs: 1.5, fe: 0.05, bs: 1.45, be: 0.1, fh: 0.55, fk: -0.6, bh: -0.6, bk: -0.1, dx: 10 },
    flykickW: CROUCH,
    flykickA: { lean: -0.3, head: -0.1, fh: 1.45, fk: -0.04, bh: 0.6, bk: -1.6, fs: 0.2, fe: 1.4, bs: -0.3, be: 1.5 },
    teleportW: { lean: 0.1, head: 0.2, fs: 0.3, fe: 2.4, bs: 0.3, be: 2.4 },
    slideW: CROUCH,
    slideA: { lean: -0.2, fh: 1.4, fk: -0.05, bh: 0.9, bk: -1.2, fs: -0.5, fe: 0.8, bs: -0.6, be: 0.8 },
    kilatB: { lean: -0.25, head: -0.1, fh: 1.2, fk: -0.7, fs: 0.1, fe: 1.5, bs: 0.6, be: 1.5, bh: -0.08, bk: -0.05 },
    chargeW: { lean: 0.35, fs: 0.9, fe: 1.6, bs: 0.6, be: 1.8, fh: 0.6, fk: -1.0, bh: -0.5, bk: -0.5 },
    chargeA: { lean: 0.55, head: 0.25, fs: 0.95, fe: 1.7, bs: 0.6, be: 1.9, fh: 0.7, fk: -0.9, bh: -0.7, bk: -0.3, dx: 14 },
    stompW: { lean: -0.1, fh: 1.3, fk: -1.6, bh: -0.1, bk: -0.1, fs: 1.0, fe: 1.4, bs: 0.8, be: 1.4 },
    stompA: { lean: 0.25, fh: 0.4, fk: -0.4, bh: -0.5, bk: -0.3, fs: 0.6, fe: 1.0, bs: 0.4, be: 1.0 },
    shadowW: { lean: 0.3, fs: 2.4, fe: 0.6, bs: 0.3, be: 2.2 },
    cannonW: { lean: -0.15, head: -0.15, fs: 1.0, fe: 1.4, bs: 0.8, be: 1.6 },
    cannonA: { lean: -0.3, head: -0.2, fs: 1.9, fe: 0.1, bs: 1.7, be: 0.2, dx: -6 },
    kneejetW: CROUCH,
    kneejetA: { lean: 0.3, fh: 1.6, fk: -2.2, bh: -0.3, bk: -0.2, fs: -0.5, fe: 1.0, bs: -0.6, be: 1.0 },
    airstrikeW: CROUCH,
    icespikeW: { lean: 0.3, fs: 0.2, fe: 0.4, bs: 0.2, be: 0.4, fh: 0.7, fk: -1.3, bh: -0.5, bk: -0.9 },
    icespikeA: { lean: 0.5, fs: 0.9, fe: 0.1, bs: 0.8, be: 0.2, fh: 0.8, fk: -1.4, bh: -0.6, bk: -1.0 },
  });
  Object.assign(POSE, {
    grenadeW: POSE.cannonW, grenadeA: POSE.cannonA, talonW: CROUCH, talonA: POSE.diveKickA,
    megaW: { lean: -0.14, head: -0.05, fs: -0.35, fe: 2.4, bs: 0.6, be: 1.7, dx: -12, fh: 0.2, fk: -0.3, bh: -0.3, bk: -0.1 },
    megaA: { lean: 0.45, fs: 1.55, fe: 0.0, bs: -0.5, be: 0.8, dx: 24, fh: 0.5, fk: -0.6, bh: -0.55, bk: -0.15 },
    megapunchW: { lean: -0.14, head: -0.05, fs: -0.35, fe: 2.4, bs: 0.6, be: 1.7, dx: -12, fh: 0.2, fk: -0.3, bh: -0.3, bk: -0.1 },
    megapunchA: { lean: 0.45, fs: 1.55, fe: 0.0, bs: -0.5, be: 0.8, dx: 24, fh: 0.5, fk: -0.6, bh: -0.55, bk: -0.15 },
    jellyW: CROUCH, jellyA: { lean: -0.05, head: -0.3, fs: 2.95, fe: 0.05, bs: 0.3, be: 1.8, fh: 0.4, fk: -0.5, bh: -0.4, bk: -0.2 },
    jellyupW: CROUCH, jellyupA: { lean: -0.05, head: -0.3, fs: 2.95, fe: 0.05, bs: 0.3, be: 1.8, fh: 0.4, fk: -0.5, bh: -0.4, bk: -0.2 },
    sayapW: POSE.pedangW, sayapA: POSE.pedangA, sayapB: POSE.pedangB, sayapL: POSE.upperA,
    whipW: POSE.crossW, whipA: POSE.jabA, gasingW: POSE.spinW, gasingA: POSE.spinA, gasingB: POSE.kickA, gasingL: POSE.spinA,
    pusaranW: POSE.heliW, pusaranA: POSE.heliA, pusaranB: POSE.heliB, pusaranL: POSE.spinA,
    magpullW: POSE.plasmaW, magpullA: POSE.aisA, hammerW: POSE.throwA, hammerA: { lean: 0.45, fs: 1.0, fe: 0.1, bs: 1.0, be: 0.15, dx: 14, fh: 0.5, fk: -0.6, bh: -0.55, bk: -0.15 },
    drillpunchW: POSE.jabW, drillpunchA: POSE.jabA, drillpunchB: POSE.crossA, drillpunchL: POSE.upperA,
    discW: POSE.cannonW, discA: POSE.jabA, sawdashW: CROUCH, sawdashA: POSE.jetA, sawdashB: POSE.jetA,
    gergajiW: POSE.pedangW, gergajiA: POSE.pedangA, gergajiB: POSE.pedangB, gergajiL: POSE.upperA,
    gatlingW: POSE.plasmaW, gatlingA: POSE.plasmaA, tornadoW: POSE.petirW, tornadoA: POSE.plasmaA,
    magnetW: POSE.plasmaW, magnetA: POSE.aisA, cakeraW: POSE.throwW, cakeraA: POSE.plasmaA,
    bolaapiW: POSE.plasmaW, bolaapiA: POSE.plasmaA, hentakapiW: POSE.throwA, hentakapiA: POSE.hammerA,
    tinjuapiW: POSE.jabW, tinjuapiA: POSE.jabA, tinjuapiB: POSE.crossA, tinjuapiL: POSE.upperA,
    apiW: POSE.petirW, apiA: POSE.plasmaA,
    apiaisW: POSE.petirW, apiaisA: POSE.plasmaA,
    boostspikeW: POSE.chargeW, boostspikeA: POSE.stompA,
    boosthoiW: CROUCH, boosthoiA: POSE.kneejetA, spikemerahW: POSE.icespikeW, spikemerahA: POSE.icespikeA,
    apiseribuW: POSE.plasmaW, apiseribuA: POSE.plasmaA, aisseribuW: POSE.aisW, aisseribuA: POSE.aisA,
  });
  Object.assign(POSE, {
    tinjuA: POSE.jabA, tinjuB: POSE.crossA, tinjuL: POSE.upperA,
    teleportA: POSE.crossA, kilatA: POSE.kickA, kilatL: POSE.spinA,
    suplexW: POSE.throwW, suplexA: POSE.throwA,
    crescentW: POSE.pedangW, crescentA: POSE.pedangA, shadowA: POSE.pedangA,
    tariW: POSE.pedangW, tariA: POSE.pedangA, tariB: POSE.pedangB, tariL: POSE.pedangA,
    airstrikeA: POSE.kneejetA, shardW: POSE.aisW, shardA: POSE.aisA,
    blizzardW: POSE.spinW, blizzardA: POSE.spinA, blizzardB: POSE.kickA, blizzardL: POSE.spinA,
  });

  // Senarai musuh (rekaan asli) — setiap satu ada kuasa khas sendiri
  const MUSUH = [
    { nama: 'BESI BURUK', power: 'roket', d: { main: '#b5651d', metal: '#8d7b68', accent: '#f2c14e', glow: '#ffef8a', head: 'kotak', bulk: 1.0 }, spd: 0.8 },
    { nama: 'KALA HIJAU', power: 'gempa', d: { main: '#3fa34d', metal: '#556b2f', accent: '#d4ff3a', glow: '#ff5252', head: 'raksasa', spikes: true, tail: true, claws: true, bulk: 1.05 }, spd: 0.95 },
    { nama: 'TAUFAN', power: 'petir', d: { main: '#5b7c99', metal: '#c0ccd8', accent: '#00d1ff', glow: '#00f0ff', head: 'antena', bulk: 0.92 }, spd: 1.3, hp: 0.9 },
    { nama: 'GERGASI BATU', power: 'gempa', d: { main: '#7d7d7d', metal: '#5a5246', accent: '#ff9f1c', glow: '#ff7b00', head: 'mono', bulk: 1.25, spikes: true }, spd: 0.75, size: 1.1, hp: 1.25 },
    { nama: 'LEBAH NEON', power: 'roket', d: { main: '#f5c400', metal: '#2b2b2b', accent: '#151515', glow: '#b6ff00', head: 'antena', bulk: 0.95 }, spd: 1.2 },
    { nama: 'NAGA MERAH', power: 'laser', d: { main: '#c62828', metal: '#5d1a1a', accent: '#ffb300', glow: '#ffb02e', head: 'raksasa', spikes: true, tail: true, claws: true, horns: true, bulk: 1.1 }, spd: 1.0, size: 1.08, hp: 1.1 },
    { nama: 'RATU AIS', power: 'ais', d: { main: '#8fe3ff', metal: '#e8f7ff', accent: '#3a7bd5', glow: '#ffffff', head: 'visor', bulk: 0.95 }, spd: 1.15 },
    { nama: 'HANTU MALAM', power: 'pedang', d: { main: '#4a2a7a', metal: '#24183b', accent: '#ff2fd2', glow: '#ff4df0', head: 'mono', bulk: 1.0, spikes: true }, spd: 1.2 },
    { nama: 'KOMANDER ZIRKON', power: 'petir', d: { main: '#d4a017', metal: '#6e5a1e', accent: '#1e88e5', glow: '#7df9ff', head: 'antena', bulk: 1.1 }, spd: 1.1, size: 1.08, hp: 1.1 },
    { nama: 'RAJA GERHANA', power: 'rawak', d: { main: '#2a2a3e', metal: '#4a4a66', accent: '#ff1744', glow: '#ff1744', head: 'mahkota', bulk: 1.25, spikes: true, claws: true }, spd: 1.05, size: 1.18, hp: 1.25 },
    { nama: 'KALA JENGKING', power: 'cakera', veh: 'drill', d: { main: '#7a4b2a', metal: '#3b2a1e', accent: '#ffb000', glow: '#ff3b3b', head: 'raksasa', spikes: true, tail: true, claws: true, bulk: 1.1 }, spd: 1.0, size: 1.05, hp: 1.1 },
    { nama: 'GORILA BESI', power: 'magnet', veh: 'truck', d: { main: '#4b4f5c', metal: '#2c2f38', accent: '#ff6a00', glow: '#ffd000', head: 'gorila', bulk: 1.35 }, spd: 0.85, size: 1.15, hp: 1.3 },
    { nama: 'JERUNG LAUT', power: 'tornado', veh: 'car', d: { main: '#3a6ea5', metal: '#dfe9f3', accent: '#9fd3ff', glow: '#ffffff', head: 'jerung', bulk: 1.05, spikes: true }, spd: 1.15, hp: 1.05 },
    { nama: 'HELANG MERAH', power: 'gatling', veh: 'jet', d: { main: '#d62839', metal: '#2b2d42', accent: '#ffd166', glow: '#ffef9f', head: 'helang', bulk: 0.95, jet: true }, spd: 1.25, hp: 0.95 },
    { nama: 'BAYANG HITAM', power: 'pedang', veh: 'bike', d: { main: '#1b1d29', metal: '#3c4152', accent: '#7c4dff', glow: '#b388ff', head: 'pendekar', bulk: 0.95, sword: true }, spd: 1.3, hp: 0.95 },
    { nama: 'DINO BESI', power: 'gempa', veh: 'tank', d: { main: '#5c8a2e', metal: '#3d4a2a', accent: '#ffcf33', glow: '#ff7b00', head: 'raksasa', spikes: true, tail: true, claws: true, horns: true, bulk: 1.25 }, spd: 0.95, size: 1.18, hp: 1.3 },
    { nama: 'KAPTEN KILAT', power: 'petir', veh: 'heli', d: { main: '#ffd400', metal: '#1f2a44', accent: '#00b4ff', glow: '#7fd4ff', head: 'kilat', bulk: 1.05, jet: true }, spd: 1.2, hp: 1.1 },
    // ── musuh baharu pengembaraan (peringkat 19–30) ──
    { nama: 'MAHARAJA PASIR', power: 'tornado', veh: 'truck', d: { main: '#d9a441', metal: '#7a5a2a', accent: '#2a7de1', glow: '#ffe066', head: 'mahkota', bulk: 1.25, spikes: true, claws: true }, spd: 1.0, size: 1.15, hp: 1.3 },
    { nama: 'KETAM BESI', power: 'cakera', veh: 'drill', d: { main: '#e2532d', metal: '#7a2a1a', accent: '#ffd166', glow: '#ffef9f', head: 'raksasa', claws: true, spikes: true, bulk: 1.2 }, spd: 0.9, size: 1.05, hp: 1.15 },
    { nama: 'SOTONG NEON', power: 'ais', veh: 'heli', d: { main: '#b14fd6', metal: '#3b1f52', accent: '#5ff6ff', glow: '#ff4df0', head: 'mono', tail: true, bulk: 0.95 }, spd: 1.25, hp: 1.0 },
    { nama: 'PENYU PERISAI', power: 'gempa', veh: 'tank', d: { main: '#3f8f4f', metal: '#6b4f2a', accent: '#ffd23f', glow: '#7dff6b', head: 'kotak', bulk: 1.35, spikes: true }, spd: 0.8, size: 1.1, hp: 1.4 },
    { nama: 'RAKSASA LAUT', power: 'tornado', veh: 'jet', d: { main: '#1f6f8b', metal: '#0d3b4f', accent: '#9fe0ff', glow: '#5ff6ff', head: 'jerung', spikes: true, tail: true, claws: true, horns: true, bulk: 1.3 }, spd: 1.05, size: 1.2, hp: 1.4 },
    { nama: 'SALAMANDER API', power: 'api', veh: 'bike', d: { main: '#ff6a1a', metal: '#5a1e0e', accent: '#ffd000', glow: '#ffe066', head: 'raksasa', tail: true, claws: true, bulk: 1.0 }, spd: 1.25, hp: 1.05 },
    { nama: 'BADAK LAHAR', power: 'gempa', veh: 'truck', d: { main: '#4a2a22', metal: '#2a1612', accent: '#ff5a1a', glow: '#ff9f1c', head: 'gorila', horns: true, spikes: true, bulk: 1.35, gauntlet: true }, spd: 0.9, size: 1.15, hp: 1.35 },
    { nama: 'NAGA LAHAR', power: 'api', veh: 'jet', d: { main: '#8a1c0e', metal: '#2e0c06', accent: '#ffb000', glow: '#ff7a1a', head: 'raksasa', spikes: true, tail: true, claws: true, horns: true, jet: true, bulk: 1.25 }, spd: 1.1, size: 1.22, hp: 1.3 },
    { nama: 'ANGKASAWAN X', power: 'laser', veh: 'jet', d: { main: '#f2f4f8', metal: '#9aa5b8', accent: '#ff7a1a', glow: '#5ff6ff', head: 'visor', jet: true, bulk: 1.0 }, spd: 1.2, hp: 1.1 },
    { nama: 'BATU METEOR', power: 'roket', veh: 'drill', d: { main: '#5a4a6a', metal: '#2a2236', accent: '#ff5a36', glow: '#ffb35f', head: 'mono', spikes: true, bulk: 1.3 }, spd: 0.95, size: 1.12, hp: 1.35 },
    { nama: 'MAKHLUK ZORG', power: 'magnet', veh: 'heli', d: { main: '#7dff6b', metal: '#2b5a2a', accent: '#b388ff', glow: '#d4ff3a', head: 'antena', claws: true, tail: true, bulk: 1.05 }, spd: 1.2, hp: 1.15 },
    { nama: 'PENGAWAL BINTANG', power: 'pedang', veh: 'bike', d: { main: '#2a2f6a', metal: '#c9d6ff', accent: '#ffd700', glow: '#7df9ff', head: 'pendekar', sword: true, jet: true, bulk: 1.1 }, spd: 1.25, size: 1.08, hp: 1.25 },
    // ── 🪼 Dunia Fayyadh (peringkat 31–35) ──
    { nama: 'UBUR NEON', power: 'jelly', veh: 'heli', d: { main: '#5ff6ff', metal: '#efe6ff', accent: '#3a7bd5', glow: '#ff7ad9', head: 'jelly', bulk: 0.9 }, spd: 1.2, hp: 1.05 },
    { nama: 'KUDA LAUT KILAT', power: 'petir', veh: 'bike', d: { main: '#ffb347', metal: '#5a2a7a', accent: '#7c4dff', glow: '#ffe066', head: 'antena', tail: true, spikes: true, bulk: 0.95 }, spd: 1.3, hp: 1.1 },
    { nama: 'TWISTER', power: 'tornado', veh: 'jet', d: { main: '#8fa3b8', metal: '#34405a', accent: '#c9f2ff', glow: '#e6fbff', head: 'kilat', jet: true, spikes: true, bulk: 1.05 }, spd: 1.3, size: 1.04, hp: 1.25 },
    { nama: 'PARI ELEKTRIK', power: 'laser', veh: 'jet', d: { main: '#2a4b8d', metal: '#9fb8e8', accent: '#5ff6ff', glow: '#7df9ff', head: 'mono', tail: true, jet: true, bulk: 1.05 }, spd: 1.25, hp: 1.2 },
    { nama: 'INFECTED SKY', power: 'jelly', veh: 'heli', ice: true, phase2: { nama: 'INFECTED SKY 2', power: 'tornado', main: '#2e0b3d', accent: '#b6ff00', glow: '#7dff4a' },
      d: { main: '#5b2a86', metal: '#1d1030', accent: '#7dff4a', glow: '#b6ff00', head: 'jelly', spikes: true, claws: true, horns: true, bulk: 1.3 }, spd: 1.1, size: 1.28, hp: 1.6 },
    { nama: 'MAHARAJA OMEGA', power: 'rawak', veh: 'jet', d: { main: '#ececf2', metal: '#b8a24a', accent: '#ffd700', glow: '#ff2ad4', head: 'mahkota', bulk: 1.3, spikes: true, jet: true }, spd: 1.1, size: 1.25, hp: 1.45 },
  ];

  const SKINS = [
    { nama: 'Warna Asal', main: '#2f7de1', accent: '#ffd23f', glow: '#5ff6ff', harga: 0 },
    { nama: 'Merah Api', main: '#e23b3b', accent: '#ffd23f', glow: '#ffb35f', harga: 300 },
    { nama: 'Hijau Hutan', main: '#2ea65a', accent: '#f4f4f4', glow: '#b6ff6a', harga: 300 },
    { nama: 'Ungu Galaksi', main: '#7b4de0', accent: '#ff7ad9', glow: '#e7a6ff', harga: 400 },
    { nama: 'Emas Diraja', main: '#e0a92f', accent: '#2b2b2b', glow: '#fff27a', harga: 600 },
    { nama: 'Putih Salji', main: '#e8eef5', accent: '#3a86ff', glow: '#7ae1ff', harga: 600 },
  ];

  // Robot yang boleh dipilih — setiap satu ada kuasa ⚡, jurus ▶👊 / ▶🦶 dan kombo khas 🦶👊 sendiri
  const CHARS = [
    { id: 'perkasa', nama: 'PERKASA', ikon: '🤖', jenis: 'Seimbang — sesuai untuk semua', harga: 0, power: 'laser', size: 1,
      d: { main: '#2f7de1', metal: '#c3ccd8', accent: '#ffd23f', glow: '#5ff6ff', head: 'visor', bulk: 1.05, jet: true },
      stat: { hp: 1, dmg: 1, spd: 1 }, fp: 'plasma', fk: 'flykick', sig: 'tinju' },
    { id: 'roketa', nama: 'ROKETA', ikon: '🚀', jenis: 'Pakar serangan jauh', harga: 400, power: 'roket', size: 1.04,
      d: { main: '#3f8f3a', metal: '#c8c3a8', accent: '#ff5a36', glow: '#ffcf5a', head: 'visor', bulk: 1.15, pods: true },
      stat: { hp: 1.08, dmg: 1, spd: 0.9 }, fp: 'cannon', fk: 'kneejet', sig: 'airstrike' },
    { id: 'badak', nama: 'BADAK BESI', ikon: '🦏', jenis: 'Paling kuat & tahan lasak, tapi perlahan', harga: 600, power: 'gempa', size: 1.1,
      d: { main: '#6d7f8f', metal: '#b9c2cc', accent: '#ff8c1a', glow: '#ffb347', head: 'badak', bulk: 1.32 },
      stat: { hp: 1.3, dmg: 1.18, spd: 0.8 }, fp: 'charge', fk: 'stomp', sig: 'suplex' },
    { id: 'pendekar', nama: 'PENDEKAR', ikon: '🗡️', jenis: 'Ahli pedang yang lincah', harga: 800, power: 'pedang', size: 1,
      d: { main: '#8e2bd6', metal: '#d9cfe8', accent: '#ffcc33', glow: '#ff6bf0', head: 'pendekar', bulk: 0.98, sword: true },
      stat: { hp: 0.95, dmg: 1.08, spd: 1.1 }, fp: 'crescent', fk: 'shadow', sig: 'tari' },
    { id: 'halilintar', nama: 'HALILINTAR', ikon: '⚡', jenis: 'Paling laju, serangan kilat', harga: 1000, power: 'petir', size: 0.97,
      d: { main: '#f2f4f8', metal: '#3a4256', accent: '#ffd400', glow: '#7fd4ff', head: 'kilat', bulk: 0.9, jet: true },
      stat: { hp: 0.88, dmg: 0.92, spd: 1.28 }, fp: 'teleport', fk: 'slide', sig: 'kilat' },
    { id: 'kristal', nama: 'KRISTAL', ikon: '❄️', jenis: 'Pembeku — bekukan musuh!', harga: 1200, power: 'ais', size: 1,
      d: { main: '#7fd8f0', metal: '#eef9ff', accent: '#2f6fd6', glow: '#e6fbff', head: 'kristal', bulk: 0.95, spikes: true },
      stat: { hp: 1, dmg: 0.98, spd: 1.05 }, fp: 'shard', fk: 'icespike', sig: 'blizzard' },
    { id: 'helang', nama: 'HELANG BESI', ikon: '🦅', jenis: 'Pejuang udara yang pantas', harga: 1500, power: 'gatling', size: 1, veh: 'jet',
      d: { main: '#b23a2e', metal: '#d8d2c4', accent: '#f2c14e', glow: '#ffe066', head: 'helang', bulk: 1.0, jet: true },
      stat: { hp: 0.95, dmg: 1.02, spd: 1.18 }, fp: 'grenade', fk: 'talon', sig: 'sayap' },
    { id: 'pusaran', nama: 'PUSARAN', ikon: '🌪️', jenis: 'Penguasa ribut & angin', harga: 1500, power: 'tornado', size: 1, veh: 'heli',
      d: { main: '#2a9d8f', metal: '#cfe8e4', accent: '#e9f5f2', glow: '#9ffcff', head: 'antena', bulk: 0.98, jet: true },
      stat: { hp: 1.0, dmg: 1.0, spd: 1.08 }, fp: 'whip', fk: 'gasing', sig: 'pusaran' },
    { id: 'magnetron', nama: 'MAGNETRON', ikon: '🧲', jenis: 'Kuat & tarik musuh dengan magnet', harga: 1800, power: 'magnet', size: 1.08, veh: 'truck',
      d: { main: '#8a3fd1', metal: '#c9c2d6', accent: '#ff3d3d', glow: '#7fb8ff', head: 'magnet', bulk: 1.22 },
      stat: { hp: 1.2, dmg: 1.12, spd: 0.85 }, fp: 'magpull', fk: 'hammer', sig: 'drillpunch' },
    { id: 'gergaji', nama: 'GERGAJI', ikon: '⚙️', jenis: 'Pakar cakera gergaji berpusing', harga: 1800, power: 'cakera', size: 1, veh: 'bike',
      d: { main: '#e07a1f', metal: '#3a3f4f', accent: '#f4f4f4', glow: '#ffd27a', head: 'gergaji', bulk: 1.0 },
      stat: { hp: 1.0, dmg: 1.06, spd: 1.1 }, fp: 'disc', fk: 'sawdash', sig: 'gergaji' },
    { id: 'bara', nama: 'BARA', ikon: '🔥', jenis: 'Pengawal api: tinju berapi & hentakan api! (HADIAH percuma)', harga: 0, power: 'api', size: 1.04, veh: 'car',
      d: { main: '#e8401c', metal: '#3a2626', accent: '#ffb000', glow: '#ffe066', head: 'kilat', bulk: 1.12, gauntlet: true, spikes: true },
      stat: { hp: 1.05, dmg: 1.08, spd: 1.02 }, fp: 'bolaapi', fk: 'hentakapi', sig: 'tinjuapi' },
    { id: 'topipelangi', nama: 'TOPI ZEK YEAH', ikon: '🌈', jenis: 'Robot lukisan Syahmi! Topi pelangi, Boost Spike & HYPER MEGA SPIKE — HOI HOI HOI! (HADIAH percuma)', harga: 0, power: 'boostspike', size: 1.02, veh: 'car',
      d: { main: '#ffd21f', metal: '#1f1f27', accent: '#ff3d3d', glow: '#fff3a0', head: 'pelangi', bulk: 1.08, jet: true, leg: '#2f7de1', leg2: '#ffffff' },
      stat: { hp: 1.05, dmg: 1.05, spd: 1.08 }, fp: 'boosthoi', fk: 'spikemerah', sig: 'tinju' },
    // 🐾 HAIWAN PERKASA — robot haiwan gergasi
    { id: 'gajah', nama: 'GAJAH PERKASA', ikon: '🐘', haiwan: true, jenis: 'Haiwan Perkasa! Gajah gergasi: semburan belalai, hentakan kaki & HYPER TSUNAMI GAJAH (HADIAH percuma)', harga: 0, power: 'belalai', size: 1.16, veh: 'gajahv',
      d: { main: '#8d9bb0', metal: '#5b6576', accent: '#ffc83d', glow: '#7fe3ff', head: 'gajah', bulk: 1.35, leg: '#7d8aa0', leg2: '#ffc83d' },
      stat: { hp: 1.3, dmg: 1.15, spd: 0.82 }, fp: 'belalaihayun', fk: 'hentakgajah', sig: 'rempuhgajah' },
    { id: 'harimau', nama: 'HARIMAU PERKASA', ikon: '🐯', haiwan: true, jenis: 'Haiwan Perkasa! Harimau Malaya yang pantas: cakar, auman & HYPER AUMAN HARIMAU', harga: 1200, power: 'cakar', size: 1.02, veh: 'harimauv',
      d: { main: '#ff8c1a', metal: '#2b2b33', accent: '#fff3e0', glow: '#b6ff3a', head: 'harimau', bulk: 1.05, stripes: true, tail: 'belang', claws: true, leg2: '#1b1b22' },
      stat: { hp: 1.0, dmg: 1.1, spd: 1.22 }, fp: 'terkam', fk: 'aum', sig: 'cakarbelang' },
    { id: 'beruang', nama: 'BERUANG MADU PERKASA', ikon: '🐻', haiwan: true, jenis: 'Haiwan Perkasa! Beruang madu yang kuat: pelukan beruang, bola madu & HYPER HUJAN MADU', harga: 900, power: 'madu', size: 1.08, veh: 'beruangv',
      d: { main: '#3a2f29', metal: '#6b5646', accent: '#ffb000', glow: '#ffd76a', head: 'beruang', bulk: 1.25, bearchest: true, claws: true },
      stat: { hp: 1.2, dmg: 1.08, spd: 0.92 }, fp: 'pelukberuang', fk: 'balingmadu', sig: 'tamparberuang' },
    { id: 'kanggaru', nama: 'KANGGARU PERKASA', ikon: '🦘', haiwan: true, jenis: 'Haiwan Perkasa! Kanggaru peninju: sarung tinju, lompatan BOING & HYPER LOMPATAN BULAN', harga: 1000, power: 'lompat', size: 1.0, veh: 'kanggaruv',
      d: { main: '#c98a4b', metal: '#6b4a2e', accent: '#e63946', glow: '#ffe066', head: 'kanggaru', bulk: 1.0, tail: 'kanggaru', boxing: true },
      stat: { hp: 1.0, dmg: 1.05, spd: 1.15 }, fp: 'tinjukanggaru', fk: 'tendangkanggaru', sig: 'ekorkanggaru' },
    // ⛏️ GERUDI PERKASA — robot pelombong dengan dua tangan gerudi (permintaan Syahmi)
    { id: 'gerudi', nama: 'GERUDI PERKASA', ikon: '⛏️', jenis: 'Robot dua tangan gerudi: Tumbukan Gerudi, Gerudi Bawah Tanah & HYPER TUMBUKAN GERUDI LANGIT — tumbuk sampai ke awan, kemudian junam ke musuh! (HADIAH percuma)', harga: 0, power: 'gerudi', size: 1.06, veh: 'drill',
      d: { main: '#ffb000', metal: '#3a3f4b', accent: '#ff5a1a', glow: '#7df9ff', head: 'gerudi', bulk: 1.18, drill: true, leg: '#3a3f4b', leg2: '#ffb000' },
      stat: { hp: 1.12, dmg: 1.12, spd: 0.98 }, fp: 'tumbukgerudi', fk: 'gerudiroket', sig: 'gerudiberkembar' },
    // 🧟 MONSTER SWAT — robot zombie super gergasi berperisai SWAT, tukar jadi kereta monster
    { id: 'monsterswat', nama: 'MONSTER SWAT', ikon: '🧟', jenis: 'KING ZOMBIE 👑 — raja zombie robot SUPER GERGASI berperisai SWAT! Tukar jadi 🛻 kereta monster, Tangan Zombie & HYPER SERBUAN KING ZOMBIE', harga: 2000, unlockLevel: 10, power: 'zombie', size: 1.42, veh: 'monster',
      d: { main: '#6fb35a', metal: '#2b3a55', accent: '#ffd23f', glow: '#b6ff3a', head: 'zombie', bulk: 1.3, swat: true, cape: true, claws: true, leg: '#2b3a55', leg2: '#6fb35a' },
      stat: { hp: 1.35, dmg: 1.2, spd: 0.8 }, fp: 'perisaiswat', fk: 'hentakzombie', sig: 'cakarzombie' },
    { id: 'megabot', nama: 'ROBOT MEGA', ikon: '👊', jenis: 'Robot tinju gergasi dari Dunia Fayyadh: tumbukan besar & TUMBUKAN MEGA!', harga: 1600, unlockLevel: 33, power: 'mega', size: 1.08, veh: 'truck',
      d: { main: '#e8452c', metal: '#3a3f4b', accent: '#ffd23f', glow: '#ffb02e', head: 'visor', bulk: 1.3, gauntlet: true },
      stat: { hp: 1.15, dmg: 1.18, spd: 0.92 }, fp: 'megapunch', fk: 'hammer', sig: 'tinju' },
    { id: 'jellyfish', nama: 'JELLYFISH', ikon: '🪼', jenis: 'Robot obor-obor: tembak ke atas & sengat elektrik!', harga: 1500, unlockLevel: 35, power: 'jelly', size: 1, veh: 'heli',
      d: { main: '#ff7ad9', metal: '#efe6ff', accent: '#7c4dff', glow: '#7df9ff', head: 'jelly', bulk: 0.95, tentacles: true },
      stat: { hp: 1.0, dmg: 1.02, spd: 1.06 }, fp: 'jellyup', fk: 'flykick', sig: 'kilat' },
    { id: 'gerhana', nama: 'RAJA GERHANA', ikon: '👑', jenis: 'Raja segala robot — ada SEMUA kuasa & jurus robot lain!', harga: 2500, unlockLevel: 10, power: 'semua', size: 1.12,
      d: { main: '#2a2a3e', metal: '#4a4a66', accent: '#ff1744', glow: '#ff1744', head: 'mahkota', bulk: 1.2, spikes: true, claws: true, jet: true },
      stat: { hp: 1.15, dmg: 1.1, spd: 1.0 }, fp: 'ANY', fk: 'ANY', sig: 'ANY' },
    { id: 'superduper', nama: 'SUPER TAKKAN 1000 PENDEKAR KUASA SUPER DUPER', ikon: '🌟', jenis: 'Robot PALING KUAT dalam game! Ada SEMUA kuasa & jurus robot lain, HYPER paling hebat', harga: 4000, unlockLevel: 15,
      power: 'semua', sup: 'duper', size: 1.18, veh: 'tank', superMult: 1.4,
      d: { main: '#ffc61a', metal: '#6a2cd6', accent: '#ff2fd2', glow: '#ffffff', head: 'pendekar', bulk: 1.25, sword: true, jet: true, spikes: true },
      stat: { hp: 1.4, dmg: 1.3, spd: 1.15, en: 1.3 }, fp: 'ANY', fk: 'ANY', sig: 'ANY' },
    { id: 'pendekar1000', nama: 'ROBOT 1000 PENDEKAR', ikon: '⚔️', jenis: 'Pendekar api & ais: Bola Api 1000, Bola Ais 1000 & HYPER MAKSIMUM — 1000 DAMAGE!', harga: 5000, unlockLevel: 25,
      power: 'apiais', size: 1.1, veh: 'jet',
      d: { main: '#e8401c', metal: '#24324d', accent: '#7fe8ff', glow: '#bff6ff', head: 'pendekar', bulk: 1.15, sword: true, jet: true, spikes: true },
      stat: { hp: 1.25, dmg: 1.2, spd: 1.08 }, fp: 'apiseribu', fk: 'aisseribu', sig: 'blizzard' },
    // 🤫 ROBOT RAHSIA: terbuka bila kumpul cukup bintang ⭐ di Peta Pengembaraan
    { id: 'bintang', nama: 'KESATRIA BINTANG', ikon: '🌠', jenis: 'ROBOT RAHSIA! Kesatria angkasa berpedang petir, laju & kuat', harga: 0, secret: 30,
      power: 'petir', sup: 'pedangkilat', size: 1.1, veh: 'jet', superMult: 1.2,
      d: { main: '#f5f7ff', metal: '#ffd23f', accent: '#7c4dff', glow: '#7df9ff', head: 'mahkota', bulk: 1.15, sword: true, jet: true },
      stat: { hp: 1.15, dmg: 1.15, spd: 1.12 }, fp: 'teleport', fk: 'shadow', sig: 'kilat' },
  ];
  // dua robot ciptaan: 'custom' (Robot Syahmi) dan 'custom2' (Robot Pemain 2)
  const CUSTOM_IDS = ['custom', 'custom2'];
  const charById = id => capeX(id === 'gabung' ? gabungChar() : CUSTOM_IDS.includes(id) ? customChar(id) : paintedChar(CHARS.find(c => c.id === id) || CHARS[0]));
  // ✖️ KAIN X: tumbukan biasa 👊 (jab, cross, uppercut, tumbukan udara) jadi SANGAT KUAT — KEPUM!
  // (bukan kuasa ⚡ dan bukan HYPER — nyawa, kuasa & bar HYPER kekal sama)
  const KAINX = { dmg: 1.8, launch: 1.15 };
  const KAINX_MOVES = { jab: 1, cross: 1, upper: 1, airPunch: 1 };
  const capeXCache = new WeakMap();
  function capeX(c) {
    if (!c || !c.d || c.d.cape !== 'x') return c;
    let r = capeXCache.get(c);
    if (!r) { r = Object.assign({}, c, { kainX: true }); capeXCache.set(c, r); }
    return r;
  }

  // ───────────── Bengkel Bina Robot (robot ciptaan sendiri) ─────────────
  const BUILD = {
    heads: [['visor', '🤖', 'Visor'], ['antena', '📡', 'Antena'], ['mahkota', '👑', 'Mahkota'], ['mono', '👁️', 'Mata Satu'], ['kotak', '📦', 'Kotak'],
      ['raksasa', '👹', 'Raksasa'], ['badak', '🦏', 'Badak'], ['kilat', '⚡', 'Kilat'], ['pendekar', '🥷', 'Pendekar'], ['kristal', '💎', 'Kristal'],
      ['helang', '🦅', 'Helang'], ['jerung', '🦈', 'Jerung'], ['gorila', '🦍', 'Gorila'], ['magnet', '🧲', 'Magnet'], ['gergaji', '⚙️', 'Gergaji'], ['jelly', '🪼', 'Jellyfish'], ['pelangi', '🌈', 'Topi Pelangi'],
      ['zombie', '🧟', 'King Zombie SWAT'], ['gajah', '🐘', 'Gajah'], ['harimau', '🐯', 'Harimau'], ['beruang', '🐻', 'Beruang'], ['kanggaru', '🦘', 'Kanggaru'], ['gerudi', '⛏️', 'Gerudi']],
    bodies: {
      laju: { nama: 'Laju', ikon: '💨', desc: 'Ringan & pantas', bulk: 0.9, size: 0.96, stat: { hp: 0.9, dmg: 0.95, spd: 1.2 } },
      seimbang: { nama: 'Seimbang', ikon: '⚖️', desc: 'Sederhana semua', bulk: 1.05, size: 1, stat: { hp: 1, dmg: 1, spd: 1 } },
      kebal: { nama: 'Kebal', ikon: '🛡️', desc: 'Besar & kuat, tapi perlahan', bulk: 1.3, size: 1.1, stat: { hp: 1.25, dmg: 1.1, spd: 0.82 } },
    },
    // 🦸 jubah (rekaan asli) — boleh dipilih di Bengkel, Gabung Robot & Ubah Suai
    capes: [['wira', '🦸', 'Jubah Wira'], ['raja', '👑', 'Jubah Raja'], ['api', '🔥', 'Jubah Api'], ['ais', '❄️', 'Jubah Ais'], ['kilat', '⚡', 'Jubah Kilat'], ['malam', '🌙', 'Jubah Malam'], ['pelangi', '🌈', 'Jubah Pelangi'], ['koyak', '⚔️', 'Jubah Pahlawan'], ['x', '✖️', 'Kain X 💪']],
    capeColors: ['#e63946', '#2f7de1', '#3fa34d', '#8e2bd6', '#ff7a1a', '#f5c400', '#ff4fa3', '#14b8a6', '#141a2c', '#f2f4f8'],
    gear: [['drill', '⛏️', 'Tangan Gerudi'], ['jet', '🚀', 'Jet'], ['pods', '🎯', 'Pod Roket'], ['sword', '🗡️', 'Pedang'], ['spikes', '🦔', 'Duri'], ['claws', '🦀', 'Cakar'], ['tail', '🦎', 'Ekor'], ['gauntlet', '🥊', 'Sarung Tinju']],
    // saiz hanya ubah rupa & besar badan (bukan kekuatan)
    sizes: { kecil: { nama: 'Kecil', ikon: '🐭', k: 0.85 }, biasa: { nama: 'Biasa', ikon: '🙂', k: 1 }, besar: { nama: 'Besar', ikon: '🐘', k: 1.1 }, gergasi: { nama: 'Gergasi', ikon: '🦖', k: 1.18 },
      // 🏔️ hadiah pemain level tinggi: terbuka selepas kalahkan Peringkat 10 (saiz dihadkan supaya kepala masih dalam skrin)
      supergergasi: { nama: 'Super Gergasi', ikon: '🏔️', k: 1.38, lvl: 10, st: { hp: 1.15, dmg: 1.05, spd: 0.92 } } },
    maxNama: 50,
    colors: {
      main: ['#2f7de1', '#e63946', '#3fa34d', '#8e2bd6', '#ff7a1a', '#f5c400', '#ff4fa3', '#14b8a6', '#6d7f8f', '#2a2a3e', '#f2f4f8', '#7a4b2a'],
      metal: ['#c3ccd8', '#d9b44a', '#4a4a66', '#2b2b2b', '#eef2f6', '#b87333'],
      accent: ['#ffd23f', '#ff5a36', '#00d1ff', '#7dff6b', '#ff2fd2', '#ffffff', '#141a2c', '#ff1744'],
      glow: ['#5ff6ff', '#ffe066', '#ff4df0', '#7dff6b', '#ff3b3b', '#ffffff', '#b388ff', '#ff9f1c'],
      leg: ['#2f7de1', '#ffffff', '#1f1f27', '#e63946', '#3fa34d', '#f5c400', '#8e2bd6', '#ff7a1a'],
      leg2: ['#ffffff', '#2f7de1', '#ffd23f', '#141a2c', '#ff1744', '#7dff6b'],
    },
    nama1: ['KILAT', 'BESI', 'GURUH', 'NAGA', 'HELANG', 'HARIMAU', 'RIBUT', 'BINTANG', 'API', 'TITAN', 'BAYU', 'KOMET', 'SINGA', 'PETIR'],
    nama2: ['MERAH', 'BIRU', 'EMAS', 'HITAM', 'PERKASA', 'SAKTI', 'X', 'JAYA', 'MAKS', 'SUPER', '2000', 'HIJAU'],
    def: { nama: 'ROBOT SAYA', head: 'visor', body: 'seimbang', main: '#2f7de1', metal: '#c3ccd8', accent: '#ffd23f', glow: '#5ff6ff', gear: { jet: true }, veh: 'car', power: 'laser' },
  };
  let customDraft = null; // { id, data } semasa di bengkel
  function customData(id) { return Object.assign({}, BUILD.def, (Save.d && Save.d[id]) || {}, customDraft && customDraft.id === id ? customDraft.data : {}); }
  function customChar(id = 'custom') {
    const c = customData(id), b = BUILD.bodies[c.body] || BUILD.bodies.seimbang;
    const pw = POWER_IDS.includes(c.power) ? c.power : 'laser';
    const src = CHARS.find(x => x.power === pw) || CHARS[0];
    const hx = (v, k) => (/^#[0-9a-f]{6}$/i.test(v) ? v : BUILD.def[k]);
    const sz = BUILD.sizes[c.sz] || BUILD.sizes.biasa;
    const d = { main: hx(c.main, 'main'), metal: hx(c.metal, 'metal'), accent: hx(c.accent, 'accent'), glow: hx(c.glow, 'glow'), head: c.head, bulk: b.bulk };
    for (const k of ['leg', 'leg2']) if (/^#[0-9a-f]{6}$/i.test(c[k] || '')) d[k] = c[k];
    for (const [g] of BUILD.gear) if (c.gear && c.gear[g]) d[g] = true;
    applyCape(d, c);
    return {
      id, custom: true, nama: String(c.nama || 'ROBOT SAYA').toUpperCase().slice(0, BUILD.maxNama), ikon: '🛠️', harga: 0,
      jenis: `Robot ciptaan kamu sendiri! Badan ${b.ikon} ${b.nama.toLowerCase()}, saiz ${sz.ikon} ${sz.nama.toLowerCase()}`,
      power: pw, sup: SUPERS[c.sup] ? c.sup : undefined, size: Math.min(1.46, b.size * sz.k), veh: VEHICLES[c.veh] ? c.veh : 'car', d,
      stat: sz.st ? { hp: b.stat.hp * sz.st.hp, dmg: b.stat.dmg * sz.st.dmg, spd: b.stat.spd * sz.st.spd } : b.stat, fp: src.fp, fk: src.fk, sig: src.sig
    };
  }
  // 🦸 jubah: 'tiada' = tanggal, jenis sah = pasang (warna sendiri untuk Jubah Wira & Pahlawan)
  const capeOk = k => BUILD.capes.some(([id]) => id === k);
  function applyCape(d, o) {
    if (!o) return;
    if (o.cape === 'tiada') delete d.cape; else if (capeOk(o.cape)) d.cape = o.cape;
    if (/^#[0-9a-f]{6}$/i.test(o.capeC || '')) d.capeC = o.capeC;
  }
  // ───────────── 🎨 UBAH SUAI robot sedia ada (warna, aksesori, saiz) ─────────────
  let paintDraft = null; // { id, data } semasa mengubah suai
  const paintCache = {};
  const isHex = v => /^#[0-9a-f]{6}$/i.test(v || '');
  function paintData(id) { return paintDraft && paintDraft.id === id ? paintDraft.data : (Save.d && Save.d.paint && Save.d.paint[id]) || null; }
  function paintedChar(c) {
    const p = paintData(c.id);
    if (!p) return c;
    const key = JSON.stringify(p), hit = paintCache[c.id];
    if (hit && hit.key === key && hit.src === c) return hit.c;
    const d = Object.assign({}, c.d);
    for (const k of ['main', 'metal', 'accent', 'glow', 'leg', 'leg2']) if (isHex(p[k])) d[k] = p[k];
    if (p.gear) for (const [g] of BUILD.gear) { if (p.gear[g] === true) d[g] = c.d[g] || true; else if (p.gear[g] === false) delete d[g]; }
    applyCape(d, p);
    const sz = BUILD.sizes[p.sz];
    const out = Object.assign({}, c, { d, painted: true });
    if (sz && p.sz !== 'biasa') out.size = Math.min(1.46, c.size * sz.k);
    if (sz && sz.st) out.stat = { hp: c.stat.hp * sz.st.hp, dmg: c.stat.dmg * sz.st.dmg, spd: c.stat.spd * sz.st.spd, en: c.stat.en };
    paintCache[c.id] = { key, src: c, c: out };
    return out;
  }
  // ───────────── 🤝 GABUNG ROBOT: 5 robot bercantum jadi satu robot gabungan gergasi ─────────────
  const GB_PARTS = [['head', '🗣️', 'Kepala'], ['torso', '🛡️', 'Badan'], ['armF', '💪', 'Tangan Kanan'], ['armB', '🤜', 'Tangan Kiri'], ['leg', '🦵', 'Kaki']];
  const GB_KEYS = ['head', 'torso', 'armF', 'armB', 'leg', 'pw', 'sup', 'veh'];
  const GB_DEF = { nama: 'GABUNGAN PERKASA', head: 'perkasa', torso: 'perkasa', armF: 'perkasa', armB: 'perkasa', leg: 'perkasa', pw: 'perkasa', sup: 'perkasa', veh: 'perkasa' };
  let gabungDraft = null;
  const gbOk = id => !!id && id !== 'gabung' && (CUSTOM_IDS.includes(id) ? !!(Save.d && Save.d[id] && Save.d[id].built) : !!CHARS.find(c => c.id === id));
  function gabungData() {
    const g = Object.assign({}, GB_DEF, (Save.d && Save.d.gabung) || {}, gabungDraft || {});
    for (const k of GB_KEYS) if (!gbOk(g[k])) g[k] = 'perkasa';
    return g;
  }
  function gabungChar() {
    const g = gabungData(), src = {};
    for (const [k] of GB_PARTS) src[k] = charById(g[k]);
    const combo = {};
    for (const [k] of GB_PARTS) combo[k] = Object.assign({}, src[k].d);
    // badan jadi asas; kepala, tangan & kaki dilukis ikut robot masing-masing
    const d = Object.assign({}, combo.torso);
    d.head = combo.head.head; d.bulk = Math.max(1.12, combo.torso.bulk || 1);
    for (const k of ['tail', 'tentacles', 'claws', 'gauntlet', 'boxing']) delete d[k];
    if (combo.leg.tail) d.tail = combo.leg.tail;
    if (combo.leg.tentacles) d.tentacles = true;
    applyCape(d, g); // jubah gabungan: ikut badan, tiada, atau pilih sendiri
    d.combo = combo;
    const list = Object.values(src), avg = k => list.reduce((a, c) => a + ((c.stat && c.stat[k]) || 1), 0) / list.length;
    const P1 = charById(g.pw), S1 = charById(g.sup), V1 = charById(g.veh);
    return {
      id: 'gabung', gabung: true, nama: String(g.nama || GB_DEF.nama).toUpperCase().slice(0, BUILD.maxNama), ikon: '🤝', harga: 0,
      jenis: `Robot GABUNGAN 5 robot! 🗣️ ${src.head.nama} • 🛡️ ${src.torso.nama} • 💪 ${src.armF.nama} • 🤜 ${src.armB.nama} • 🦵 ${src.leg.nama}`,
      power: P1.power, sup: S1.sup || S1.power, superMult: Math.max(1.1, S1.superMult || 1), size: 1.4, veh: V1.veh || 'car', d,
      stat: { hp: Math.min(1.5, avg('hp') * 1.18), dmg: Math.min(1.4, avg('dmg') * 1.12), spd: Math.min(1.25, avg('spd') * 0.97), en: Math.min(1.35, avg('en') * 1.1) },
      fp: src.armF.fp, fk: src.leg.fk, sig: src.torso.sig, parts: g, partChars: src
    };
  }
  // 'ANY' = boleh guna jurus mana-mana robot (dipilih secara rawak setiap kali)
  const anyMove = (m, slot) => m === 'ANY' ? pick(CHARS.filter(c => c[slot] !== 'ANY').map(c => c[slot])) : m;
  const MOVE_DESC = {
    plasma: 'Tembak bola tenaga ke arah musuh', flykick: 'Terbang ke depan sambil menendang', tinju: '5 tumbukan laju + uppercut',
    cannon: 'Peluru meriam melambung & meletup', kneejet: 'Lutut berenjin roket meluru ke depan', airstrike: 'Lutut ke atas + 4 roket kecil',
    charge: 'Rempuh dengan bahu — tak goyah bila dipukul', stomp: 'Hentak kaki, gelombang gegaran (lompat untuk elak)', suplex: 'Tangkap & hempas musuh ke belakang',
    crescent: 'Lontar gelombang pedang bulan sabit', shadow: 'Meluru menembusi musuh sambil menetak', tari: '3 tetakan + tetakan pelancar',
    teleport: 'Hilang & muncul di belakang musuh', slide: 'Gelongsor rendah, jatuhkan musuh', kilat: '6 tendangan kilat laju',
    shard: 'Peluru ais — bekukan musuh sekejap', icespike: 'Duri ais keluar dari tanah bawah musuh', blizzard: 'Tendangan pusing ais, musuh beku',
    grenade: 'Baling bom yang melantun & meletup', talon: 'Terbang tinggi & menjunam dengan cakar', sayap: '4 sabetan sayap + pelancar',
    whip: 'Cemeti elektrik jarak jauh — musuh terkaku', gasing: 'Berpusing macam gasing sambil meluru', pusaran: '5 tendangan pusar angin + pelancar',
    magpull: 'Tarik musuh dari jauh dengan magnet', hammer: 'Hentak tukul gergasi dari atas', drillpunch: '6 tumbukan gerudi laju + pelancar',
    bolaapi: 'Baling bola api yang menyala ke arah musuh', hentakapi: 'Hentak tanah, gelombang api meluru ke musuh', tinjuapi: '7 tumbukan berapi + uppercut api',
    jellyup: 'Tembak jellyfish ke atas — jatuh menyengat musuh dari langit',
    megapunch: 'Meluru & tumbuk dengan penumbuk gergasi',
    boosthoi: 'Boost meluru dengan lutut roket — HOI!', spikemerah: 'Spike merah keluar dari tanah bawah musuh',
    apiseribu: 'Baling BOLA API 1000 yang menyala', aisseribu: 'Baling BOLA AIS 1000 — musuh beku!',
    perisaiswat: 'Rempuh dengan perisai SWAT — tak goyah bila dipukul', hentakzombie: 'Hentak kaki gergasi, gelombang gegaran (lompat untuk elak)', cakarzombie: '4 cakaran zombie + pelancar',
    belalaihayun: 'Hayun belalai panjang — musuh tercampak', hentakgajah: 'Hentak kaki gajah, gelombang gegaran (lompat untuk elak)', rempuhgajah: 'Rempuh dengan badan gajah — tak goyah bila dipukul',
    terkam: 'Lompat menerkam musuh', aum: 'Auman kuat — musuh terkaku', cakarbelang: '4 cakaran laju + pelancar',
    pelukberuang: 'Peluk erat & hempas musuh (tembus perisai!)', balingmadu: 'Baling periuk madu — musuh melekit', tamparberuang: '4 tamparan kaki beruang + pelancar',
    tinjukanggaru: '5 tumbukan sarung tinju + uppercut', tendangkanggaru: 'Lompat & tendang dengan dua kaki', ekorkanggaru: 'Bertongkat ekor & tendang kuat',
    disc: 'Baling cakera gergaji yang berpatah balik', sawdash: 'Meluru dengan gergaji berpusing', gergaji: '5 tetakan gergaji + pelancar',
    tumbukgerudi: 'Meluru & 7 tumbukan gerudi berpusing + pelancar', gerudiroket: 'Uppercut gerudi — musuh terbang tinggi', gerudiberkembar: '6 tumbukan dua tangan gerudi + pelancar',
  };
  const charByPower = pw => CHARS.find(c => c.power === pw) || CHARS[0];
  const CHAR_VEH = { perkasa: 'car', roketa: 'tank', badak: 'truck', pendekar: 'bike', halilintar: 'jet', kristal: 'drill', gerhana: 'jet' };
  CHARS.forEach(c => { if (!c.veh) c.veh = CHAR_VEH[c.id] || 'car'; });
  const MUSUH_VEH = { 'BESI BURUK': 'truck', 'TAUFAN': 'jet', 'GERGASI BATU': 'drill', 'LEBAH NEON': 'heli', 'KOMANDER ZIRKON': 'tank', 'RAJA GERHANA': 'jet' };
  MUSUH.forEach(m => { if (!m.veh && MUSUH_VEH[m.nama]) m.veh = MUSUH_VEH[m.nama]; });
  // ── PENGEMBARAAN: 7 dunia × 5 peringkat, BOS di hujung setiap dunia ──
  const WORLDS = [
    { id: 'bandar', nama: 'Bandar Robot', ikon: '🏙️', col: '#3d8fe0', themes: [0, 0, 1, 1, 3] },
    { id: 'malam', nama: 'Kota Malam', ikon: '🌙', col: '#3a3f8f', themes: [2, 2, 2, 2, 2] },
    { id: 'gurun', nama: 'Gurun Pasir', ikon: '🏜️', col: '#d9913f', themes: [4, 4, 4, 4, 4] },
    { id: 'laut', nama: 'Dasar Laut', ikon: '🌊', col: '#1789b0', themes: [5, 5, 5, 5, 5] },
    { id: 'gunung', nama: 'Gunung Berapi', ikon: '🌋', col: '#c0392b', themes: [6, 6, 6, 6, 6] },
    { id: 'angkasa', nama: 'Angkasa Lepas', ikon: '🚀', col: '#6a4dd6', themes: [7, 7, 7, 7, 7] },
    { id: 'fayyadh', nama: 'Dunia Fayyadh', ikon: '🪼', col: '#c04fd6', themes: [8, 8, 8, 8, 8] },
  ];
  const LEVEL_MUSUH = [
    'BESI BURUK', 'KALA HIJAU', 'TAUFAN', 'LEBAH NEON', 'GERGASI BATU',
    'NAGA MERAH', 'RATU AIS', 'HANTU MALAM', 'KOMANDER ZIRKON', 'RAJA GERHANA',
    'KALA JENGKING', 'GORILA BESI', 'HELANG MERAH', 'DINO BESI', 'MAHARAJA PASIR',
    'JERUNG LAUT', 'KETAM BESI', 'SOTONG NEON', 'PENYU PERISAI', 'RAKSASA LAUT',
    'SALAMANDER API', 'BAYANG HITAM', 'BADAK LAHAR', 'KAPTEN KILAT', 'NAGA LAHAR',
    'ANGKASAWAN X', 'BATU METEOR', 'MAKHLUK ZORG', 'PENGAWAL BINTANG', 'MAHARAJA OMEGA',
    'UBUR NEON', 'KUDA LAUT KILAT', 'TWISTER', 'PARI ELEKTRIK', 'INFECTED SKY',
  ];
  const LEVELS = LEVEL_MUSUH.length;
  function levelInfo(L) {
    const i = (Math.max(1, L) - 1) % LEVELS, w = Math.floor(i / 5), loop = Math.floor((Math.max(1, L) - 1) / LEVELS);
    const m = MUSUH.find(x => x.nama === LEVEL_MUSUH[i]) || MUSUH[0];
    return { world: w, wd: WORLDS[w], step: i % 5, boss: i % 5 === 4, loop, m, theme: WORLDS[w].themes[i % 5], final: i === LEVELS - 1 };
  }

  let cv, ctx, k = 1, pw = W, ph = H;
  let scene = 'menu', phase = 'none', phaseT = 0;
  let P = null, E = null, level = 1, roundT = 90, theme = 1, tip = '';
  let shake = 0, hitStop = 0, slow = 1, slowT = 0, flash = 0, bolt = 0, nextBolt = 5, dark = 0;
  let superSeq = null, camZ = 1, camX = W / 2, camY = H / 2;
  let parts = [], floats = [], clouds = [], drops = [], heli = null, projs = [], banner = null;
  let bg = null, bgKey = '', time = 0, beepIdx = -1;
  let paused = false, frozen = false, resumeT = 0, resultSent = false, timeUp = false, winner = null, loser = null;
  const input = { left: false, right: false, block: false, buf: null, tL: -9, tR: -9 };
  const NOCTRL = { move: 0, block: false, action: null, dir: 0 };
  const cb = { onResult: null };

  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const pick = a => a[Math.floor(Math.random() * a.length)];

  // ───────────── Pejuang ─────────────
  function makeFighter(o) {
    return {
      name: o.name, d: o.d, isP: !!o.isP, size: o.size || 1, x: o.x, y: GROUND, z: 0, vx: 0, vz: 0, facing: o.facing,
      state: 'idle', stateT: 0, phaseA: 'wind', hp: o.hp, maxHp: o.hp, hpShow: o.hp, hpHold: 0, energy: 0,
      dmgMult: o.dmg, defMult: o.def, spdMult: o.spd, enMult: o.en, power: o.power || 'laser', supPower: o.supPower || o.power || 'laser', curPower: 'laser',
      pose: Object.assign({}, BASE), t: Math.random() * 10, walkPh: 0, rot: 0,
      flash: 0, invuln: 0, dodgeCd: 0, stun: 0, hitDone: false, lastHitOk: false, combo: 0, comboT: 0, juggle: 0, slammed: false,
      pwCount: 0, pwFired: false, hits: 0,
      char: o.char || null, fp: o.fp || 'plasma', fk: o.fk || 'flykick', sig: o.sig || 'tinju',
      airUsed: 0, powerIdx: 0, muzzle: 0, muzzleKey: 'gun', veh: o.veh || null, vehicle: false, tfTo: false, tfDone: false, wheelA: 0, prevX: o.x, vtilt: 0, burrow: false, dove: false, heldBy: null, throwDir: 1, rotBase: 0, vanish: 0, dashFrom: 0, dashTo: 0, armor: false,
      ctrl: { move: 0, block: false, action: null, dir: 0 }, ai: o.ai || null, aiT: 0.6, aiPlan: 'wait', aiBlockT: 0, aiSaw: false, aiChain: false,
      trail: [], trailT: 0, koA: 0, koLanded: false, thrust: 0, hint: 0, hintS: 0,
      superE: 0, superMult: o.superMult != null ? o.superMult : 1, kainX: !!o.kainX,
      iceOn: false, iceSh: 0, iceMax: 0, iceT: 0, iceCd: 0, iceCdMax: 1, iceIn: 0, iceHit: 0, iceCr: [], iceAI: !!o.iceAI, canIce: o.isP ? !!o.canIce : true, canZone: o.isP ? !!o.canZone : true,
      zone: null, zoneCd: 0, zoneCdMax: 1
    };
  }
  function playerDesign(cid) {
    const c = charById(cid || Save.d.char), d = Object.assign({}, c.d);
    const s = SKINS[Save.d.skin];
    if (Save.d.skin > 0 && s && !c.custom && !c.painted && !c.gabung) { d.main = s.main; d.accent = s.accent; d.glow = s.glow; }
    if (gloveOn()) d.gauntlet = true;
    return d;
  }
  function playerStats(cid) {
    const u = Save.d.upg, st = charById(cid || Save.d.char).stat;
    return { hp: Math.round((140 + u.perisai * 16) * st.hp), dmg: (1 + u.kuasa * 0.12) * st.dmg, def: 1 - u.perisai * 0.035, spd: (1 + u.laju * 0.07) * st.spd, en: (1 + u.tenaga * 0.15) * (st.en || 1) };
  }
  function makePlayer(x, cid) {
    const c = charById(cid || Save.d.char), s = playerStats(c.id);
    return makeFighter({ name: c.nama, d: playerDesign(c.id), isP: true, x, facing: 1, size: c.size, hp: s.hp, dmg: s.dmg, def: s.def, spd: s.spd, en: s.en,
      power: gloveOn() ? 'kosmik' : c.power, fp: c.fp, fk: c.fk, sig: c.sig, char: c.id, veh: c.veh, supPower: c.sup || c.power, superMult: c.superMult,
      canIce: !!(Save.d.shields && Save.d.shields.ais), canZone: !!(Save.d.shields && Save.d.shields.kawasan), kainX: !!c.kainX });
  }
  function enemyInfo(L) { return levelInfo(L).m; }
  // 🎚️ TAHAP KESUKARAN: Mudah (macam dulu), Sederhana & Sukar — musuh lebih bijak, laju & kuat
  // lv = musuh berfikir macam peringkat lebih tinggi; punish = balas bila pemain tersilap; coin = bonus syiling
  const DIFF = {
    // r/a/b/d/ch = had otak musuh: masa bertindak paling cepat, agresif, tahan, elak & sambung kombo
    // e0/s0 = tenaga ⚡ & bar HYPER ⭐ musuh pada permulaan; tag = tanda pada nama musuh
    mudah: { id: 'mudah', nama: 'Mudah', ikon: '🟢', c: '#5fe08a', lv: 0, hp: 1, dmg: 1, spd: 1, en: 1, sup: 1, punish: 0, coin: 1, r: 0.28, a: 0.88, b: 0.6, d: 0.5, ch: 0.8 },
    sederhana: { id: 'sederhana', nama: 'Sederhana', ikon: '🟡', c: '#ffd23f', lv: 4, hp: 1.25, dmg: 1.3, spd: 1.06, en: 1.15, sup: 1.25, punish: 0.45, coin: 1.3, r: 0.22, a: 0.88, b: 0.6, d: 0.5, ch: 0.8 },
    sukar: { id: 'sukar', nama: 'Sukar', ikon: '🔴', c: '#ff5a5a', lv: 10, hp: 1.5, dmg: 1.5, spd: 1.13, en: 1.35, sup: 1.6, punish: 0.85, coin: 1.7, r: 0.16, a: 0.95, b: 0.72, d: 0.6, ch: 0.95 },
    ekstrem: { id: 'ekstrem', nama: 'Ekstrem', ikon: '🟣', c: '#c77dff', lv: 16, hp: 2.0, dmg: 1.9, spd: 1.2, en: 1.6, sup: 2.0, punish: 0.95, coin: 2.2, r: 0.11, a: 0.97, b: 0.8, d: 0.7, ch: 1, e0: 50, s0: 30, tag: '🟣 ' },
    mustahil: { id: 'mustahil', nama: 'Mustahil', ikon: '💀', c: '#ff2a6d', lv: 24, hp: 2.8, dmg: 2.5, spd: 1.3, en: 2.0, sup: 2.6, punish: 1, coin: 3, r: 0.07, a: 0.99, b: 0.88, d: 0.8, ch: 1, e0: 100, s0: 70, tag: '💀 ' },
  };
  const diffNow = () => DIFF[Save.d.diff] || DIFF.sederhana;
  function makeEnemy(L, x) {
    const li = levelInfo(L), m = li.m, loop = li.loop, boss = li.boss;
    // 🪼 Dunia Fayyadh terbuka awal: kekuatan musuh ikut kemajuan pemain (masih lebih kuat sedikit)
    if (L >= 31 && L <= 35 && Save.d.level < 31) L = Math.min(L, Math.max(6, Save.d.level + 2 + (L - 31)));
    const cm = m.power === 'rawak' ? pick(CHARS.filter(c => !c.secret)) : charByPower(m.power);
    const D = diffNow(), A = L + D.lv; // A = "peringkat otak" musuh ikut tahap kesukaran
    const fe = makeFighter({
      fp: cm.fp, fk: cm.fk, sig: cm.sig, veh: m.veh, iceAI: m.power === 'ais' || m.nama === 'PENYU PERISAI' || !!m.ice,
      name: (D.tag || '') + (boss ? '👑 ' : '') + m.nama, d: Object.assign({}, m.d), x, facing: -1, size: Math.min(1.38, (m.size || 1) * (boss ? 1.1 : 1)), power: m.power,
      superMult: (A < 3 ? 0 : Math.min(0.9, 0.35 + A * 0.05)) * D.sup,
      hp: Math.round(((li.loop ? 100 + 30 * 10 + 180 : L <= 18 ? 100 + L * 18 : 424 + (L - 18) * 10) + loop * 80) * (m.hp || 1) * (boss ? 1.25 : 1) * D.hp),
      dmg: (0.6 + Math.min(L, LEVELS) * 0.05 + loop * 0.22) * (boss ? 1.08 : 1) * D.dmg, def: 1, spd: (m.spd || 1) * (0.85 + Math.min(L, 12) * 0.015) * D.spd, en: D.en,
      ai: {
        react: Math.max(D.r, 1.2 - A * 0.08 - loop * 0.1),
        aggr: Math.min(D.a, 0.36 + A * 0.045 + loop * 0.05),
        blockP: Math.min(D.b, 0.03 + A * 0.05 + loop * 0.06),
        dodgeP: A < 3 ? 0 : Math.min(D.d, (A - 2) * 0.06 + loop * 0.08),
        chainP: Math.min(D.ch, (A - 1) * 0.09 + loop * 0.15),
        cmdP: A < 2 ? 0.06 : Math.min(0.42, 0.08 + A * 0.035 + loop * 0.05),
        throwP: A < 3 ? 0 : Math.min(0.3, (A - 2) * 0.05),
        jumpP: Math.min(0.22, 0.03 + A * 0.02),
        transP: m.veh ? Math.min(0.35, 0.1 + A * 0.02) : 0,
        specialP: 0.2 + A * 0.03,
        punish: D.punish, // peluang balas serangan bila pemain sedang pulih / terlepas tumbukan
        superRate: 0.7 * D.sup
      }
    });
    fe.diff = D.id;
    if (D.e0) fe.energy = D.e0;
    if (D.s0 && fe.superMult > 0) fe.superE = D.s0;
    if (m.phase2) fe.ph2Data = m.phase2;
    return fe;
  }
  function setState(f, s, force) {
    if (f.state !== s || force) { f.state = s; f.stateT = 0; }
  }
  const isFree = f => (f.state === 'idle' || f.state === 'walk' || f.state === 'block') && f.z <= 0;
  const isAttack = f => !!MOVES[f.state] || f.state === 'special';
  function moveData(f) { return f.state === 'special' ? POWERS[f.curPower] : MOVES[f.state]; }

  // ───────────── Babak ─────────────
  function startLevel(L) {
    level = L; scene = 'fight'; phase = 'intro'; phaseT = 0; roundT = 90; beepIdx = -1;
    theme = levelInfo(L).theme;
    tip = L === 1 ? TIPS[0] : L === 2 ? TIPS[1] : pick(TIPS);
    P = makePlayer(270); E = makeEnemy(L, 690);
    resetFx();
    resultSent = false; timeUp = false; winner = null; loser = null; resumeT = 0; paused = false;
    clearInput();
    const li = levelInfo(L);
    if (li.boss) tip = li.m.phase2 ? `⚠️ BOS ${li.m.nama}! Bila nyawa dia separuh, dia jadi ${li.m.phase2.nama}!` : `${li.wd.ikon} BOS ${li.wd.nama.toUpperCase()}! Guna ⭐ HYPER bila bar emas penuh!`;
    else if (!Save.d.iceTip) { tip = P.canIce ? '❄️ Tekan ❄️ untuk PELINDUNG AIS!' : '❄️ BARU! Beli PELINDUNG AIS di 🔧 Garaj (🪙 1200)!'; Save.d.iceTip = true; Save.save(); }
    else if (!Save.d.zoneTip) { tip = P.canZone ? '🌐 Tekan 🌐 untuk PELINDUNG KAWASAN BESAR!' : '🌐 BARU! Beli PELINDUNG KAWASAN BESAR di 🔧 Garaj (🪙 1050)!'; Save.d.zoneTip = true; Save.save(); }
    if (charById(P.char).kainX && !li.boss) tip = '✖️ KAIN X aktif: tumbukan biasa 👊 jadi SANGAT KUAT — KEPUM!';
    // 🤝 robot gabungan: 5 robot datang & bercantum dahulu sebelum kiraan 3-2-1
    if (charById(P.char).gabung) { startGabungFx(P); phaseT = -gabungFx.end; }
  }
  // ───── 🤝 animasi GABUNG: setiap robot datang dalam bentuk kenderaan & bercantum ke tempatnya ─────
  let gabungFx = null;
  const GB_ORDER = ['leg', 'torso', 'armB', 'armF', 'head'];
  const GB_FLY = 0.42, GB_GAP = 0.34;
  function gbPartY(f, k) { return f.y - (k === 'leg' ? 45 : k === 'head' ? 205 : k === 'torso' ? 120 : 140) * f.size; }
  function startGabungFx(f) {
    const c = charById(f.char);
    if (!c.gabung) return;
    const list = GB_ORDER.map((k, i) => ({ k, c: c.partChars[k], t0: 0.2 + i * GB_GAP, side: i % 2 ? 1 : -1, done: false }));
    gabungFx = { t: 0, f, list, done: false, end: 0.2 + 4 * GB_GAP + GB_FLY + 0.55 };
    f.hideParts = { head: 1, torso: 1, armF: 1, armB: 1, leg: 1 };
  }
  function updateGabungFx(dt) {
    const G = gabungFx;
    if (!G) return;
    G.t += dt;
    for (const it of G.list) {
      if (!it.done && G.t >= it.t0 + GB_FLY) {
        it.done = true;
        if (G.f.hideParts) delete G.f.hideParts[it.k];
        const y = gbPartY(G.f, it.k), gl = it.c.d.glow || '#ffffff';
        sparks(G.f.x, y, gl, 16, 420); ring(G.f.x, y, 'rgba(255,255,255,', 90);
        floatText(G.f.x + (it.k === 'armF' ? 90 : it.k === 'armB' ? -90 : 0), y - 30, 'KLIK!', gl, 26);
        shake = Math.max(shake, 7); Sfx.play('block'); Sfx.play('step');
      }
    }
    if (!G.done && G.list.every(x => x.done)) {
      G.done = true; G.f.hideParts = null;
      flash = Math.max(flash, 0.9); shake = Math.max(shake, 16);
      const cy = G.f.y - 140 * G.f.size;
      ring(G.f.x, cy, 'rgba(255,230,120,', 260); ring(G.f.x, cy, 'rgba(255,255,255,', 170);
      for (const it of G.list) sparks(G.f.x, cy, it.c.d.glow || '#ffffff', 10, 650);
      floatText(G.f.x, Math.max(170, G.f.y - 330 * G.f.size), '🤝 GABUNG!', GOLD, 64);
      Sfx.play('transform'); Sfx.play('boom');
    }
    if (G.t >= G.end + 0.6) gabungFx = null;
  }
  function drawGabungFx() {
    const G = gabungFx;
    if (!G) return;
    for (const it of G.list) {
      const u = (G.t - it.t0) / GB_FLY;
      if (u < 0 || u >= 1) continue;
      const e = 1 - Math.pow(1 - u, 3), tx = G.f.x, ty = gbPartY(G.f, it.k);
      const sx = tx + it.side * 620, sy = ty - 300;
      const x = sx + (tx - sx) * e, y = sy + (ty - sy) * e - Math.sin(u * Math.PI) * 90;
      // jejak cahaya
      ctx.save(); ctx.globalAlpha = 0.55; ctx.strokeStyle = it.c.d.glow || '#ffffff'; ctx.lineWidth = 10; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + it.side * 140 * (1 - u), y - 70 * (1 - u)); ctx.stroke(); ctx.restore();
      const vf = { x, y: y + 30, facing: -it.side, size: 0.5 * (1 - 0.35 * u), d: it.c.d, veh: it.c.veh || 'car', t: time, wheelA: time * 14, thrust: 1, vtilt: 0, pose: G.f.pose };
      Robot.drawVehicle(ctx, vf);
      if (u > 0.75) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (u - 0.75) * 3; Robot.drawVehicle(ctx, vf, 'ghost'); ctx.restore(); }
    }
    if (G.done && G.t < G.end + 0.6) {
      const k = (G.t - (G.list[G.list.length - 1].t0 + GB_FLY)) / 1.0;
      if (k < 1) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.6 * (1 - k); Robot.draw(ctx, G.f, 'ghost'); ctx.restore(); }
    }
  }
  function showMenu() {
    scene = 'menu'; phase = 'none'; theme = 1;
    P = makePlayer(250); E = null; resetFx(); clearInput();
  }
  function showGarage(cid) {
    scene = 'garage'; phase = 'none';
    P = makePlayer(250, cid); P.size = 1.15 * charById(cid || Save.d.char).size; E = null; resetFx(); clearInput();
  }
  function refreshLook() { if (P) { P.d = playerDesign(P.char); P.power = gloveOn() ? 'kosmik' : charById(P.char).power; P.supPower = charById(P.char).sup || charById(P.char).power; } }
  function resetFx() {
    parts = []; floats = []; projs = []; banner = null; shake = 0; hitStop = 0; slow = 1; slowT = 0; flash = 0; bolt = 0; dark = 0; nextBolt = rnd(4, 8);
    superSeq = null; camZ = 1; gabungFx = null;
    clouds = [];
    for (let i = 0; i < 6; i++) clouds.push({ x: rnd(-100, W), y: rnd(50, 230), s: rnd(0.6, 1.4), v: rnd(5, 16) });
    drops = [];
    if (THEMES[theme].rain) for (let i = 0; i < 150; i++) drops.push({ x: rnd(0, W), y: rnd(0, H), v: rnd(700, 1000) });
    if (THEMES[theme].bubbles || THEMES[theme].embers) for (let i = 0; i < 45; i++) drops.push({ x: rnd(0, W), y: rnd(0, GROUND), v: rnd(30, 90), r: rnd(2, 6), ph: rnd(0, 6) });
    if (THEMES[theme].jellies) for (let i = 0; i < 12; i++) drops.push({ x: rnd(0, W), y: rnd(0, GROUND), v: rnd(14, 32), r: rnd(6, 13), ph: rnd(0, 6), c: rgbOf(JELLY_C[i % JELLY_C.length]) });
    heli = THEMES[theme].noHeli ? null : { x: rnd(-200, W), y: rnd(120, 210), v: rnd(28, 45) * (Math.random() < 0.5 ? 1 : -1) };
  }

  // ───────────── Input ─────────────
  function key(k, down) {
    if (k === 'left' || k === 'right' || k === 'block') {
      if (down && !input[k]) { if (k === 'left') input.tL = time; if (k === 'right') input.tR = time; }
      input[k] = down;
    } else if (down) input.buf = { a: k, t: time };
  }
  // ▶/◀ yang ditekan hampir serentak dengan butang serangan → jurus khas
  function bufDir(buf) {
    const near = t => Math.abs(buf.t - t) < 0.3;
    return (near(input.tR) ? 1 : 0) - (near(input.tL) ? 1 : 0);
  }
  function clearInput() { input.left = input.right = input.block = false; input.buf = null; }

  // ───────────── Kesan ─────────────
  function sparks(x, y, c, n, sp) {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, Math.PI * 2), v = rnd(sp * 0.3, sp);
      parts.push({ t: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, life: rnd(0.2, 0.45), max: 0.45, c, w: rnd(2, 4) });
    }
  }
  function smoke(x, y, n, c, s) {
    for (let i = 0; i < n; i++) parts.push({ t: 'smoke', x: x + rnd(-15, 15), y: y + rnd(-10, 10), vx: rnd(-40, 40), vy: rnd(-70, -20), r: rnd(8, 18) * (s || 1), life: rnd(0.6, 1.2), max: 1.2, c: c || '120,120,130' });
  }
  function dust(x, y, n, spread) {
    spread = spread || 1;
    for (let i = 0; i < n; i++) parts.push({ t: 'smoke', x: x + rnd(-25, 25) * spread, y: y - rnd(0, 6), vx: rnd(-90, 90) * spread, vy: rnd(-40, -5), r: rnd(6, 12), life: rnd(0.4, 0.8), max: 0.8, c: '170,150,120' });
  }
  function ring(x, y, c, r) { parts.push({ t: 'ring', x, y, r: 6, R: r || 60, life: 0.3, max: 0.3, c }); }
  function arc(f, kind) { parts.push({ t: 'arc', f, kind, x: f.x, y: f.y, facing: f.facing, size: f.size, life: 0.18, max: 0.18, c: f.d.glow }); }
  function ice(x, y, n) {
    for (let i = 0; i < n; i++) parts.push({ t: 'debris', x: x + rnd(-40, 40), y: y + rnd(-120, 40), vx: rnd(-320, 320), vy: rnd(-520, -120), a: rnd(0, 6), va: rnd(-12, 12), s: rnd(6, 13), life: 1.2, max: 1.2, c: '#d8f7ff' });
  }
  function boom(x, y, s) {
    s = s || 1;
    for (let i = 0; i < 14 * s; i++) {
      const a = rnd(0, Math.PI * 2), v = rnd(40, 260) * s;
      parts.push({ t: 'fire', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: rnd(10, 26) * s, life: rnd(0.35, 0.75), max: 0.75 });
    }
    smoke(x, y, 6 * s, '70,70,80', 1.6 * s);
    sparks(x, y, '#ffcf4a', 10 * s, 600);
    for (let i = 0; i < 5 * s; i++) parts.push({ t: 'debris', x, y, vx: rnd(-300, 300), vy: rnd(-500, -150), a: rnd(0, 6), va: rnd(-12, 12), s: rnd(5, 11), life: 1.6, max: 1.6, c: '#5a6272' });
    ring(x, y, 'rgba(255,230,160,', 120 * s);
  }
  // 🔥 nyalaan api yang naik ke atas
  function flames(x, y, n, s, up) {
    s = s || 1; up = up || 120;
    for (let i = 0; i < n; i++) parts.push({ t: 'fire', x: x + rnd(-12, 12) * s, y: y + rnd(-10, 10) * s, vx: rnd(-60, 60) * s, vy: -rnd(up, up + 220) * s, r: rnd(8, 18) * s, life: rnd(0.25, 0.55), max: 0.55 });
  }
  // penumbuk menyala semasa jurus api
  const FIRE_FISTS = { bolaapi: 1, hentakapi: 1, tinjuapi: 1, apiseribu: 1 };
  // ❄️ percikan ais kecil
  function frost(x, y, n) { for (let i = 0; i < n; i++) parts.push({ t: 'spark', x: x + rnd(-14, 14), y: y + rnd(-14, 14), vx: rnd(-80, 80), vy: -rnd(40, 180), life: 0.35, max: 0.35, c: '#bff6ff', w: 3 }); }
  // ☄️ bola api / bola ais (ROBOT 1000 PENDEKAR)
  function shootEball(f, o, x, y, el, dmg, name, spd, freeze) {
    projs.push({ t: 'eball', el, x, y, vx: f.facing * (spd || 760), r: (el === 'fire' ? 24 : 30) * f.size, dmg, freeze: el === 'ice' ? (freeze || 0.9) : 0, owner: f, tgt: o, life: 1.8, name, a: rnd(0, 6) });
    if (el === 'fire') { flames(x, y, 6, 0.9); Sfx.play('shoot'); } else { frost(x, y, 6); Sfx.play('freeze', 0.7); }
  }
  // ───────────── 🐾 HAIWAN PERKASA: air, madu, auman, cakar ─────────────
  function shootWater(f, o, x, y, dmg, big, name) {
    projs.push({ t: 'water', x, y, vx: f.facing * rnd(880, 980), vy: rnd(-70, 30), r: (big ? 26 : 13) * f.size, dmg, big, owner: f, tgt: o, life: 1.1, name });
  }
  function shootHoney(f, o, x, y, dmg, name, k) {
    // bidik supaya periuk jatuh tepat atas badan musuh
    const vy = -560, ty = o.y - 150 * o.size, disc = vy * vy + 3000 * (ty - y);
    const T = disc > 0 ? (-vy + Math.sqrt(disc)) / 1500 : 0.6, dx = (o.x - x) * f.facing;
    projs.push({ t: 'honey', x, y, vx: f.facing * clamp(dx / T, 120, 900), vy, age: 0, a: 0, r: 17 * f.size * (k || 1), dmg, owner: f, tgt: o, life: 2.5, name });
    Sfx.play('whoosh');
  }
  function splash(x, y, n, c) {
    for (let i = 0; i < n; i++) { const a = rnd(Math.PI * 1.05, Math.PI * 1.95), v = rnd(120, 420); parts.push({ t: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(0.25, 0.5), max: 0.5, c, w: rnd(3, 6) }); }
  }
  function clawMarks(x, y, F, s, c) { parts.push({ t: 'claw', x, y, a: 0.55 * F, s: s || 1, c: c || '#ffd27a', life: 0.4, max: 0.4 }); }
  function killSuperFloat() { for (let i = floats.length - 1; i >= 0; i--) if (floats[i].text === 'HYPER!') { floats.splice(i, 1); break; } }
  function animalStamp(S, a, b, c1, c2, o) { S.st = { a, b, c1, c2, o }; S.stampT = 1.5; }
  // ☁️ kepulan awan pecah (HYPER gerudi menembusi awan)
  function cloudBurst(x, y, n) {
    for (let i = 0; i < n; i++) { const a = rnd(0, Math.PI * 2), v = rnd(80, 360); parts.push({ t: 'smoke', x: x + rnd(-30, 30), y: y + rnd(-15, 15), vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.5, r: rnd(18, 36), life: rnd(0.7, 1.2), max: 1.2, c: '245,248,255' }); }
  }
  // ☁️ lapisan awan tebal di atas skrin + gerudi berkilat di dalam awan
  function drawCloudBand(S) {
    const a = S.cloud;
    ctx.save(); ctx.globalAlpha = a;
    const g = ctx.createLinearGradient(0, -60, 0, 150); g.addColorStop(0, 'rgba(225,232,245,1)'); g.addColorStop(1, 'rgba(225,232,245,0)');
    ctx.fillStyle = g; ctx.fillRect(-200, -200, W + 400, 350);
    for (let i = 0; i < 14; i++) {
      const x = ((i * 97 + time * 18) % (W + 240)) - 120, y = 40 + (i % 3) * 22 + Math.sin(time + i) * 4, r = 52 + (i % 4) * 12;
      ctx.fillStyle = i % 2 ? '#f4f7fd' : '#dfe6f2';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.arc(x + r * 0.8, y + 8, r * 0.75, 0, Math.PI * 2); ctx.arc(x - r * 0.8, y + 10, r * 0.7, 0, Math.PI * 2); ctx.fill();
    }
    if (S.glint > 0) {
      // hujung gerudi menjulur keluar dari awan, berkilat
      const gx = S.kx, gy = 70 + S.glint * 70;
      const ga = Math.PI / 2 - S.F * 0.6;
      ctx.save(); ctx.translate(gx, gy); ctx.rotate(ga); ctx.scale(1.5, 1.5);
      Robot.drawDrillBit(ctx, pal2(S.f.d), 60, 22, time * 10, '#fff3a0');
      ctx.restore();
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * (0.5 + 0.5 * Math.sin(time * 30));
      ctx.fillStyle = '#fff6c4'; ctx.beginPath(); ctx.arc(gx + Math.cos(ga) * 100, gy + Math.sin(ga) * 100, 16 + S.glint * 10, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  const pal2 = d => ({ accent: d.accent || '#ff5a1a', out: '#141a2c' });
  function hopLand(f, o) {
    dust(f.x, GROUND, 8, 1.1); Sfx.play('step'); shake = Math.max(shake, 5);
    floatText(f.x, f.y - 300 * f.size, 'BOING!', '#ffe066', 30);
    if (Math.abs(o.x - f.x) < 220 * f.size && o.z < 100) applyHit(f, o, { dmg: 5, push: 160, stun: 0.45, blockMul: 0.3, shake: 5, x: o.x - f.facing * 30 * o.size, y: o.y - 90 * o.size, sfx: 'punch', stop: 0.03 });
  }
  // 🧟 tangan zombie robot keluar dari tanah (u: 0 = dalam tanah, 1 = keluar penuh)
  function drawZHand(x, k, u, d) {
    const h = 120 * k * u;
    ctx.save(); ctx.translate(x, GROUND + 2); ctx.lineJoin = 'round';
    if (h > 4) {
      ctx.lineWidth = 4; ctx.strokeStyle = '#141a2c';
      Robot.rr(ctx, -14 * k, -h, 28 * k, h, 8 * k); ctx.fillStyle = d.main; ctx.fill(); ctx.stroke();
      if (h > 50 * k) { Robot.rr(ctx, -17 * k, -h * 0.5, 34 * k, 14 * k, 5 * k); ctx.fillStyle = d.metal; ctx.fill(); ctx.stroke(); }
      for (const [fx, a, L] of [[-13, -0.55, 24], [-5, -0.18, 30], [5, 0.16, 30], [13, 0.5, 24]]) {
        ctx.save(); ctx.translate(fx * k, -h - 6 * k); ctx.rotate(a + Math.sin(time * 9 + fx) * 0.12);
        Robot.rr(ctx, -5 * k, -L * k, 10 * k, L * k, 5 * k); ctx.fillStyle = d.main; ctx.fill(); ctx.stroke(); ctx.restore();
      }
      ctx.beginPath(); ctx.ellipse(0, -h - 4 * k, 19 * k, 15 * k, 0, 0, Math.PI * 2); ctx.fillStyle = d.main; ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#141a2c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-8 * k, -h * 0.75); ctx.lineTo(8 * k, -h * 0.7); ctx.stroke();
    }
    ctx.fillStyle = '#6b5a48'; ctx.strokeStyle = '#141a2c'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 0, 44 * k, 12 * k, 0, Math.PI, 0); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  function drawDrop(x, y, r, vx, vy) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(vy, vx));
    const g = ctx.createRadialGradient(r * 0.1, -r * 0.35, r * 0.1, 0, 0, r * 1.3);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, '#8fdcff'); g.addColorStop(1, '#1f8fe0');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-r * 1.9, 0); ctx.quadraticCurveTo(-r * 0.6, -r, r * 0.2, -r);
    ctx.arc(r * 0.2, 0, r, -Math.PI / 2, Math.PI / 2, false); ctx.quadraticCurveTo(-r * 0.6, r, -r * 1.9, 0); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(15,60,120,.7)'; ctx.stroke();
    ctx.restore();
  }
  function drawHoneyPot(x, y, r, a) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.lineWidth = Math.max(2.5, r * 0.14); ctx.strokeStyle = '#141a2c'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.ellipse(0, r * 0.15, r, r * 0.9, 0, 0, Math.PI * 2); ctx.fillStyle = '#e08a1e'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-r * 0.78, -r * 0.42); ctx.quadraticCurveTo(-r * 0.55, r * 0.05, -r * 0.32, -r * 0.36); ctx.quadraticCurveTo(-r * 0.1, r * 0.2, r * 0.18, -r * 0.36);
    ctx.quadraticCurveTo(r * 0.45, r * 0.02, r * 0.78, -r * 0.42); ctx.lineTo(r * 0.7, -r * 0.6); ctx.lineTo(-r * 0.7, -r * 0.6); ctx.closePath();
    ctx.fillStyle = '#ffc84a'; ctx.fill();
    Robot.rr(ctx, -r * 0.62, -r * 0.98, r * 1.24, r * 0.42, r * 0.16); ctx.fillStyle = '#9b5517'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.ellipse(-r * 0.42, r * 0.18, r * 0.16, r * 0.34, 0.3, 0, Math.PI * 2); ctx.fill();
    if (r > 24) { ctx.font = `bold ${Math.round(r * 0.42)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#5a2a00'; ctx.fillText('MADU', 0, r * 0.32); }
    ctx.restore();
  }
  function drawRoar(x, y, r, F, al) {
    ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, al)); ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const R = r * (1 - i * 0.22), cx = x - F * (i * 24 + R * 0.6), a0 = F > 0 ? -0.9 : Math.PI - 0.9;
      ctx.beginPath(); ctx.arc(cx, y, R, a0, a0 + 1.8);
      ctx.lineWidth = 13 - i * 3; ctx.strokeStyle = 'rgba(20,26,44,.55)'; ctx.stroke();
      ctx.lineWidth = 7 - i * 2; ctx.strokeStyle = i ? '#ffd27a' : '#ffffff'; ctx.stroke();
    }
    ctx.restore();
  }
  function drawWave(x, h, F) {
    if (h < 4) return;
    ctx.save(); ctx.translate(x, GROUND + 4); ctx.scale(F, 1);
    const g = ctx.createLinearGradient(0, -h, 0, 0); g.addColorStop(0, 'rgba(130,215,255,.96)'); g.addColorStop(1, 'rgba(20,110,200,.92)');
    ctx.fillStyle = g; ctx.strokeStyle = '#0b2a4a'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-460, 0); ctx.quadraticCurveTo(-320, -h * 0.55, -130, -h * 0.9); ctx.quadraticCurveTo(-10, -h * 1.08, 46, -h * 0.8);
    ctx.quadraticCurveTo(76, -h * 0.6, 32, -h * 0.5); ctx.quadraticCurveTo(10, -h * 0.62, 0, -h * 0.45); ctx.quadraticCurveTo(30, -h * 0.2, 64, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 8; i++) { const u = i / 7, bx = -150 + u * 190, by = -h * (0.88 + Math.sin(u * 3) * 0.12); ctx.beginPath(); ctx.arc(bx, by, 9 + Math.sin(time * 9 + i) * 3, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) { const yy = -h * 0.25 - i * 16, xx = -380 + i * 100; ctx.beginPath(); ctx.moveTo(xx, yy); ctx.quadraticCurveTo(xx + 40, yy - 12, xx + 80, yy); ctx.stroke(); }
    ctx.restore();
  }
  function drawElephantFoot(x, y, d) {
    const sh = clamp(1 - (GROUND - y) / 520, 0.15, 1);
    ctx.save(); ctx.fillStyle = `rgba(0,0,0,${0.32 * sh})`; ctx.beginPath(); ctx.ellipse(x, GROUND + 2, 170 * sh, 22 * sh, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(x, y); ctx.lineWidth = 6; ctx.strokeStyle = '#141a2c'; ctx.lineJoin = 'round';
    Robot.rr(ctx, -120, -760, 240, 740, 60); ctx.fillStyle = d.main; ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(20,26,44,.45)'; ctx.lineWidth = 4;
    for (const yy of [-110, -190, -270]) { ctx.beginPath(); ctx.moveTo(-70, yy); ctx.quadraticCurveTo(0, yy + 16, 70, yy); ctx.stroke(); }
    ctx.strokeStyle = '#141a2c'; ctx.lineWidth = 6;
    Robot.rr(ctx, -142, -64, 284, 74, 34); ctx.fillStyle = Robot.mix(d.main, '#000000', 0.18); ctx.fill(); ctx.stroke();
    for (const xx of [-96, -32, 32, 96]) { ctx.beginPath(); ctx.ellipse(xx, -22, 24, 17, 0, 0, Math.PI * 2); ctx.fillStyle = '#fffaf0'; ctx.fill(); ctx.lineWidth = 4; ctx.stroke(); }
    Robot.rr(ctx, -110, -96, 220, 18, 9); ctx.fillStyle = d.accent; ctx.fill(); ctx.lineWidth = 4; ctx.stroke();
    ctx.restore();
  }
  function drawGiantClaw(x, y, F, a) {
    ctx.save(); ctx.translate(x, y); ctx.scale(F, 1); ctx.globalAlpha = Math.min(1, a * 1.6); ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      ctx.save(); ctx.translate(i * 72, i * 10); ctx.rotate(-0.5);
      ctx.beginPath(); ctx.moveTo(-40, -250); ctx.quadraticCurveTo(34, 0, -20, 250);
      ctx.lineWidth = 32; ctx.strokeStyle = 'rgba(60,20,0,.55)'; ctx.stroke();
      ctx.lineWidth = 19; ctx.strokeStyle = '#ffb347'; ctx.stroke();
      ctx.lineWidth = 7; ctx.strokeStyle = '#ffffff'; ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
  function drawMoon(x, y, r, a) {
    ctx.save(); ctx.globalAlpha = a;
    const g = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 2.4); g.addColorStop(0, 'rgba(255,240,170,.55)'); g.addColorStop(1, 'rgba(255,240,170,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff4b8'; ctx.strokeStyle = '#c9a74a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(201,167,74,.45)';
    for (const [dx, dy, rr2] of [[-0.35, -0.2, 0.2], [0.3, 0.25, 0.16], [0.1, -0.45, 0.1], [-0.2, 0.45, 0.12]]) { ctx.beginPath(); ctx.arc(x + dx * r, y + dy * r, rr2 * r, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  function fistFire(f, n) {
    const pts = Robot.points(f);
    flames(pts.handF.x, pts.handF.y, n, 0.7 * f.size, 60);
    if (Math.random() < 0.6) flames(pts.handB.x, pts.handB.y, 1, 0.6 * f.size, 60);
  }
  function drawFlameCol(x, base, w, h, a) {
    if (h <= 2) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a == null ? 1 : a;
    const layer = (ww, hh, c0, c1, ph) => {
      const top = base - hh, sway = Math.sin(time * 18 + ph) * ww * 0.25;
      const g = ctx.createLinearGradient(0, base, 0, top); g.addColorStop(0, c0); g.addColorStop(1, c1);
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - ww, base);
      ctx.quadraticCurveTo(x - ww * 1.1, base - hh * 0.5, x + sway, top);
      ctx.quadraticCurveTo(x + ww * 1.1, base - hh * 0.5, x + ww, base); ctx.closePath(); ctx.fill();
    };
    layer(w, h, 'rgba(255,90,20,0.85)', 'rgba(255,40,0,0)', 0);
    layer(w * 0.62, h * 0.8, 'rgba(255,190,40,0.9)', 'rgba(255,120,0,0)', 1.7);
    layer(w * 0.3, h * 0.55, 'rgba(255,255,210,0.95)', 'rgba(255,230,120,0)', 3.1);
    ctx.restore();
  }
  function floatText(x, y, text, c, size) { floats.push({ x, y, text: String(text), c, size: size || 26, life: 1, max: 1 }); }
  function showBanner(text, f) { banner = { text, c: f.isP ? '#ffe14d' : '#ff8a8a', life: 1.3, max: 1.3 }; }

  // ───────────── 👊 Penumbuk gergasi (ROBOT MEGA) ─────────────
  function drawFist(x, y, r, F, d, glowA) {
    ctx.save(); ctx.translate(x, y); ctx.scale(F, 1);
    if (glowA > 0) {
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 2.2); g.addColorStop(0, `rgba(${rgbOf(d.glow)},${0.55 * glowA})`); g.addColorStop(1, `rgba(${rgbOf(d.glow)},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    const lw = Math.max(3, r * 0.09);
    ctx.lineWidth = lw; ctx.strokeStyle = '#141a2c'; ctx.lineJoin = 'round';
    Robot.rr(ctx, -r * 1.3, -r * 0.6, r * 0.62, r * 1.2, r * 0.16); ctx.fillStyle = d.accent; ctx.fill(); ctx.stroke();
    Robot.rr(ctx, -r * 0.78, -r * 0.86, r * 1.72, r * 1.72, r * 0.5); ctx.fillStyle = d.main; ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.28)'; Robot.rr(ctx, -r * 0.55, -r * 0.72, r * 1.1, r * 0.34, r * 0.17); ctx.fill();
    ctx.beginPath();
    for (let i = 1; i <= 3; i++) { const yy = -r * 0.86 + i * r * 0.43; ctx.moveTo(r * 0.3, yy); ctx.lineTo(r * 0.92, yy); }
    ctx.stroke();
    Robot.rr(ctx, -r * 0.35, r * 0.08, r * 0.8, r * 0.46, r * 0.22); ctx.fillStyle = Robot.mix ? Robot.mix(d.main, '#ffffff', 0.18) : d.main; ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  function megaShock(x, y, s) {
    ring(x, y, 'rgba(255,255,255,', 220 * s); ring(x, y, 'rgba(255,176,46,', 320 * s);
    sparks(x, y, '#ffd23f', Math.round(16 * s), 600); sparks(x, y, '#ffffff', Math.round(8 * s), 450);
    dust(x, GROUND, Math.round(10 * s), 2);
  }

  // ───────────── 🪼 Jellyfish: tembak ke atas, jatuh menyengat musuh ─────────────
  const JELLY_C = ['#7df9ff', '#ff7ad9', '#b388ff', '#7dff9b'];
  function shootJelly(f, o, x, y, dmg, name, i) {
    projs.push({ t: 'jelly', ph: 'up', x, y, vx: f.facing * rnd(10, 70), vy: -1150, owner: f, tgt: o, life: 4, dmg, name, r: 15 * f.size, a: rnd(0, 6), col: JELLY_C[(i || 0) % JELLY_C.length], wait: 0.08 + (i || 0) * 0.07 });
    sparks(x, y, '#ffffff', 5, 260); Sfx.play('shoot', 0.7);
  }
  function jellyHit(p, tg) {
    p.life = 0;
    applyHit(p.owner, tg, { dmg: p.dmg, push: 90, stun: 0.5, blockMul: 0.3, shake: 5, x: p.x, y: p.y, sfx: 'zap', stop: 0.04, en: 3, name: p.name });
    sparks(p.x, p.y, p.col, 10, 380);
    parts.push({ t: 'zap', x: p.x, y: p.y - 30, x2: p.x + rnd(-25, 25), y2: p.y + 40, c: p.col, life: 0.15, max: 0.15 });
  }
  function drawJelly(x, y, r, col, ph) {
    const rgb = rgbOf(col);
    ctx.save(); ctx.translate(x, y);
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2.4);
    g.addColorStop(0, `rgba(${rgb},0.5)`); g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.lineCap = 'round'; ctx.strokeStyle = `rgba(${rgb},0.9)`; ctx.lineWidth = Math.max(2, r * 0.17);
    for (let i = 0; i < 5; i++) {
      const tx = (-0.6 + i * 0.3) * r;
      ctx.beginPath(); ctx.moveTo(tx, r * 0.1);
      for (let k = 1; k <= 4; k++) ctx.lineTo(tx + Math.sin(ph * 2 + i + k) * r * 0.25, r * 0.1 + k * r * 0.45);
      ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(-r, r * 0.15); ctx.bezierCurveTo(-r, -r * 1.25, r, -r * 1.25, r, r * 0.15);
    for (let i = 0; i < 4; i++) { const x0 = r - i * r / 2; ctx.quadraticCurveTo(x0 - r / 4, r * 0.42, x0 - r / 2, r * 0.15); }
    ctx.closePath();
    const bg = ctx.createLinearGradient(0, -r, 0, r * 0.3);
    bg.addColorStop(0, 'rgba(255,255,255,0.95)'); bg.addColorStop(0.5, `rgba(${rgb},0.88)`); bg.addColorStop(1, `rgba(${rgb},0.62)`);
    ctx.fillStyle = bg; ctx.fill(); ctx.lineWidth = Math.max(1.5, r * 0.1); ctx.strokeStyle = '#ffffff'; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.ellipse(-r * 0.38, -r * 0.42, r * 0.17, r * 0.27, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // ───────────── ⚠️ Bos 2 fasa (INFECTED SKY → INFECTED SKY 2) ─────────────
  function bossPhase2(f, o) {
    const q = f.ph2Data; f.ph2 = true;
    f.name = '👑 ' + q.nama;
    f.d = Object.assign({}, f.d, { main: q.main, accent: q.accent, glow: q.glow });
    f.power = q.power; f.supPower = q.power;
    f.dmgMult *= 1.15; f.spdMult *= 1.12;
    f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.1);
    f.superE = Math.min(100, (f.superE || 0) + 50);
    f.invuln = Math.max(f.invuln, 1); f.flash = 0.4;
    if (o && o.state !== 'ko') { const s = o.x >= f.x ? 1 : -1; o.vx = s * 520; }
    Sfx.play('superCharge'); Sfx.play('explode'); flash = Math.max(flash, 0.45); shake = Math.max(shake, 20);
    const cx = f.x, cy = f.y - 180 * f.size;
    ring(cx, cy, 'rgba(125,255,74,', 420); ring(cx, GROUND - 6, 'rgba(182,255,0,', 360);
    sparks(cx, cy, '#b6ff00', 30, 700); sparks(cx, cy, '#ffffff', 16, 500);
    for (let i = 0; i < 8; i++) parts.push({ t: 'zap', x: cx + rnd(-40, 40), y: cy + rnd(-60, 60), x2: cx + rnd(-260, 260), y2: cy + rnd(-200, 160), c: '#7dff4a', big: true, life: 0.35, max: 0.35 });
    floatText(clamp(cx, 180, W - 180), cy - 160 * f.size, 'LEBIH KUAT!', '#b6ff00', 34);
    if (f.canIce) raiseIce(f, true);
    showBanner(`⚠️ ${q.nama}! ⚠️`, f);
  }

  // ───────────── ❄️ Pelindung Ais ─────────────
  // robot ais (KRISTAL dll.) dapat pelindung lebih kuat & lebih lama
  function iceStats(f) {
    const pro = f.power === 'ais' || f.supPower === 'ais';
    if (!f.isP) return { hp: f.maxHp * 0.14, t: 5, cd: 16 };
    return pro ? { hp: f.maxHp * 0.42, t: 8, cd: 12 } : { hp: f.maxHp * 0.3, t: 6, cd: 15 };
  }
  function castIce(f) {
    if (f.state === 'ko' || f.state === 'frozen' || f.state === 'held' || f.state === 'super' || f.state === 'down') return false;
    if (!f.canIce || f.iceSh > 0 || f.iceCd > 0) return true;
    raiseIce(f, false);
    return true;
  }
  // bina kubah ais (bonus = hadiah SUPER 1200 Pelindung Ais, tanpa masa menunggu)
  function raiseIce(f, bonus) {
    const s = iceStats(f);
    f.iceOn = true; f.iceSh = f.iceMax = s.hp; f.iceT = s.t; f.iceIn = 0; f.iceHit = 0;
    if (!bonus) { f.iceCd = f.iceCdMax = s.cd; }
    f.iceCr = [];
    for (let i = 0; i < 6; i++) {
      const a = rnd(0, Math.PI * 2), r0 = rnd(0.15, 0.5), pts = [[Math.cos(a) * r0, Math.sin(a) * r0]];
      let px = pts[0][0], py = pts[0][1];
      for (let j = 0; j < 4; j++) { const b = a + rnd(-0.7, 0.7); px += Math.cos(b) * 0.16; py += Math.sin(b) * 0.16; pts.push([px, py]); }
      f.iceCr.push(pts);
    }
    const cy = f.y - 160 * f.size;
    ice(f.x, cy, 10); ring(f.x, cy, 'rgba(190,245,255,', 170); sparks(f.x, cy, '#dff8ff', 14, 420);
    Sfx.play('freeze');
    showBanner(bonus ? '❄️ PELINDUNG AIS PERCUMA! ❄️' : '❄️ PELINDUNG AIS! ❄️', f);
  }
  // ───────────── 🌐 Pelindung Kawasan Besar ─────────────
  // kubah tenaga gergasi yang tidak bergerak: musuh terpelanting keluar, peluru musuh hancur
  const ZONE_T = 7, ZONE_CD = 22;
  const SHIELD_PRICE = { ais: 1200, kawasan: 1050 };
  const zoneH = (z, x) => { const u = (x - z.x) / z.rx; return Math.abs(u) >= 1 ? 0 : z.ry * Math.sqrt(1 - u * u); };
  const inZone = (f, z) => !!z && Math.abs(f.x - z.x) < z.r;
  function castZone(f) {
    if (f.state === 'ko' || f.state === 'frozen' || f.state === 'held' || f.state === 'super' || f.state === 'down') return false;
    if (!f.canZone || f.zone || f.zoneCd > 0) return true;
    const o = f === P ? E : P;
    const s = o && o.x !== f.x ? Math.sign(o.x - f.x) : f.facing;
    const room = s > 0 ? RIGHT - 30 - f.x : f.x - (LEFT + 30);
    const r = clamp(room - 60, 110, 300);
    f.zone = { x: f.x, r, rx: Math.max(r + 20, 155 * f.size), ry: clamp(r * 1.25, 345 * f.size, 375), t: ZONE_T, in: 0, hit: 0, zapT: 0 };
    f.zoneCd = f.zoneCdMax = ZONE_CD;
    Sfx.play('superCharge');
    ring(f.x, GROUND - 10, 'rgba(255,215,90,', r + 40); sparks(f.x, GROUND - 160, '#ffe27a', 20, 520);
    shake += 4;
    showBanner('🌐 PELINDUNG KAWASAN BESAR! 🌐', f);
    return true;
  }
  function zoneEnd(f, loud) {
    const z = f.zone;
    if (!z) return;
    f.zone = null;
    for (let i = -4; i <= 4; i++) sparks(z.x + i * z.r / 4, GROUND - zoneH(z, z.x + i * z.r / 4), '#ffe27a', 3, 300);
    Sfx.play(loud ? 'shatter' : 'whoosh', loud ? 1 : 0.6);
    if (loud) floatText(z.x, GROUND - z.ry - 20, '🌐 PECAH!', '#ffe27a', 28);
  }
  function zoneStep(f, o, dt) {
    const z = f.zone;
    z.t -= dt; z.in = Math.min(1, z.in + dt * 3); z.hit = Math.max(0, z.hit - dt); z.zapT -= dt;
    if (z.t <= 0 || f.state === 'ko') { zoneEnd(f, false); return; }
    if (!o || o.state === 'ko' || o.state === 'super' || o.state === 'held' || o.z > 150 || (o.state === 'air' && o.z > 0)) return;
    const pad = 38 * o.size;
    if (Math.abs(o.x - z.x) >= z.r + pad) return;
    const s = o.x === z.x ? -f.facing || 1 : Math.sign(o.x - z.x);
    const edge = z.x + s * (z.r + pad);
    if (edge < LEFT + 30 || edge > RIGHT - 30) {
      // tiada ruang (musuh tersepit di dinding): musuh terpelanting MELINTASI kubah ke sebelah sana
      if (z.zapT <= 0) {
        z.zapT = 0.7; z.hit = 0.25;
        applyHit(f, o, { dmg: 3, push: 0, stun: 0.35, unblockable: true, noScale: true, sfx: 'zap', shake: 5, x: o.x, y: o.y - 150 * o.size, stop: 0.03, en: 0 });
        if (o.state !== 'ko') { setState(o, 'air', true); o.z = Math.max(o.z, 1); o.vz = 1050; o.vx = -s * 600; o.vehicle = false; }
        sparks(o.x, o.y - 150 * o.size, '#ffe27a', 14, 480);
        floatText(clamp(o.x, 130, W - 130), o.y - 330 * o.size, 'TERPELANTING!', '#ffe27a', 24);
      }
      return;
    }
    o.x = clamp(edge, LEFT + 30, RIGHT - 30);
    if (z.zapT <= 0) {
      z.zapT = 0.7; z.hit = 0.25;
      const hx = z.x + s * z.r, hy = o.y - 150 * o.size;
      applyHit(f, o, { dmg: 3, push: 480, stun: 0.35, unblockable: true, noScale: true, sfx: 'zap', shake: 4, x: hx, y: hy, stop: 0.03, en: 0 });
      if (o.state !== 'ko') o.vx = s * 480;
      sparks(hx, hy, '#ffe27a', 12, 460);
      for (let i = 0; i < 3; i++) parts.push({ t: 'zap', x: hx + rnd(-15, 15), y: hy - 110 + i * 70, x2: hx + rnd(-15, 15), y2: hy - 40 + i * 70, c: '#ffe27a', life: 0.2, max: 0.2 });
    } else if (o.vx * s < 0) o.vx = 0;
  }

  // pecahkan kubah ais. Jika pecah kerana dipukul (a), serpihan ais bekukan penyerang yang dekat
  function iceBreak(f, a) {
    if (!f.iceOn) return;
    f.iceOn = false; f.iceSh = 0; f.iceT = 0;
    const cy = f.y - 160 * f.size;
    ice(f.x, cy, a ? 28 : 14); sparks(f.x, cy, '#dff8ff', a ? 22 : 10, 560);
    ring(f.x, cy, 'rgba(190,245,255,', a ? 240 : 150);
    Sfx.play('shatter');
    if (!a) return;
    shake += 7; flash = Math.max(flash, 0.12);
    floatText(f.x, cy - 150 * f.size, '❄️ PECAH!', '#bdf3ff', 30);
    if (f.isP && a.state !== 'ko' && a.state !== 'super' && Math.abs(a.x - f.x) < 340 && a.z < 140) {
      applyHit(f, a, { dmg: 6, freeze: 1.4, push: 0, unblockable: true, noScale: true, shake: 6, x: a.x, y: a.y - 200 * a.size, sfx: 'shatter', stop: 0.06, en: 0 });
    }
  }

  // ───────────── Logik pejuang ─────────────
  function tryAction(f, a) {
    if (a === 'transform') {
      if (!f.veh) return true;
      setState(f, 'transform', true);
      f.tfTo = !f.vehicle; f.tfDone = false; f.invuln = Math.max(f.invuln, 0.3); f.vx = 0;
      Sfx.play('transform');
      return true;
    }
    if (f.vehicle) {
      if ((a === 'special' && f.energy >= 100) || (a === 'super' && f.superE >= 100)) {
        f.vehicle = false; sparks(f.x, f.y - 120 * f.size, f.d.glow, 14, 420); Sfx.play('transform');
      } else if (a === 'punch') {
        const vh = VEHICLES[f.veh];
        startMove(f, (f.ctrl.dir || 0) > 0 ? vh.dash : vh.w1);
        return true;
      } else if (a === 'kick') {
        const vh = VEHICLES[f.veh];
        startMove(f, vh.w2); showBanner(`${vh.i2} ${vh.n2.toUpperCase()}!`, f);
        return true;
      }
    }
    if (a === 'super') {
      if (f.superE < 100 || !(f === P ? E : P)) { if (f.isP) f.hintS = 1.4; return true; }
      startSuper(f); return true;
    }
    if (a === 'special') {
      if (f.energy < 100) { if (f.isP) f.hint = 1.2; return true; }
      f.energy = 0;
      f.curPower = f.power === 'rawak' ? pick(POWER_IDS) : f.power === 'semua' ? POWER_IDS[(f.powerIdx++) % POWER_IDS.length] : f.power;
      startMove(f, 'special');
      const pw = POWERS[f.curPower];
      showBanner(pw.ikon + ' ' + pw.nama.toUpperCase() + '!', f);
      return true;
    }
    if (a === 'dodge') {
      if (f.dodgeCd > 0) return false;
      setState(f, 'dodge', true);
      f.vx = -f.facing * 640; f.invuln = 0.32; f.dodgeCd = 0.9; f.thrust = 1;
      Sfx.play('dodge');
      return true;
    }
    if (a === 'jump') {
      setState(f, 'jump', true);
      f.vz = 1000; f.vx = (f.ctrl.move || 0) * 270 * f.spdMult; f.airUsed = 0;
      Sfx.play('jump'); dust(f.x, GROUND, 6);
      return true;
    }
    const dir = f.ctrl.dir || 0;
    if (a === 'punch') { startMove(f, dir > 0 ? anyMove(f.fp, 'fp') : dir < 0 ? 'throw' : 'jab'); return true; }
    if (a === 'kick') { startMove(f, dir > 0 ? anyMove(f.fk, 'fk') : dir < 0 ? 'sweep' : 'kick'); return true; }
    return false;
  }
  function startMove(f, m) {
    setState(f, m, true);
    f.dove = false; f.burrow = false;
    f.hitDone = false; f.lastHitOk = false; f.phaseA = 'wind'; f.aiChain = false; f.aiNext = null; f.pwCount = 0; f.pwFired = false; f.hits = 0;
    if (m === 'special') {
      const id = f.curPower;
      Sfx.play(id === 'pedang' || id === 'cakera' ? 'saber' : id === 'petir' || id === 'magnet' ? 'zap' : id === 'ais' ? 'freeze' : id === 'kosmik' ? 'superCharge' : 'charge');
      if (id === 'kosmik') { f.coreLit = 0; f.coreGlow = 0; }
      if (id === 'gempa') { f.vz = 1050; f.vx = f.facing * 160; Sfx.play('jump'); }
    } else Sfx.play(MOVES[m].name ? 'swoosh' : 'whoosh', 0.6);
  }

  function footstep(f) {
    const pts = Robot.points(f);
    dust(pts.footF.x, GROUND, 3);
    shake = Math.max(shake, 1.6 * f.size);
    Sfx.play('step', f.isP ? 0.8 : 0.55);
  }

  function land(f, impact) {
    if (f.state === 'jump' || f.state === 'airPunch' || f.state === 'heli' || f.state === 'flykick' || f.state === 'diveKick' || f.state === 'kneejet' || f.state === 'airstrike') {
      if (f.state === 'jump' || f.state === 'airPunch' || f.state === 'heli') setState(f, 'idle', true);
      const hard = impact < -800;
      dust(f.x, GROUND, hard ? 14 : 7, 1.2); Sfx.play('step', hard ? 1 : 0.6);
      if (hard) shake += 6;
      f.vx *= 0.3;
      return;
    }
    if (f.state === 'air') {
      if (f.slammed) {
        f.slammed = false; f.vz = 520; f.z = 1;
        shake += 18; dust(f.x, GROUND, 26, 2.2); ring(f.x, GROUND, 'rgba(255,220,150,', 200);
        Sfx.play('explode');
        return;
      }
      setState(f, 'down', true);
      f.koA = 0.9; f.rot = 0; f.invuln = 1.05; f.vx *= 0.4;
      shake += 10; dust(f.x - f.facing * 100 * f.size, GROUND, 18, 1.6); Sfx.play('kick');
    } else if (f.state === 'special' && f.curPower === 'gempa' && !f.pwFired) {
      f.pwFired = true; f.stateT = POWERS.gempa.wind; f.vx = 0;
      projs.push({ t: 'shock', x: f.x + f.facing * 70 * f.size, dir: f.facing, owner: f, tgt: f === P ? E : P, hit: false, life: 1.3 });
      shake += 22; flash = Math.max(flash, 0.3);
      dust(f.x, GROUND, 34, 2.6); ring(f.x, GROUND, 'rgba(255,200,120,', 260);
      Sfx.play('explode');
    } else if (f.state === 'ko') {
      dust(f.x, GROUND, 14, 1.4); shake += 8;
    } else if (impact < -900) {
      shake += 8; dust(f.x, GROUND, 14, 1.5); Sfx.play('step', 1);
    } else {
      dust(f.x, GROUND, 6); Sfx.play('step', 0.6);
    }
  }

  function stepFighter(f, o, dt, ctl) {
    f.t += dt; f.stateT += dt;
    f.flash = Math.max(0, f.flash - dt); f.invuln -= dt; f.dodgeCd -= dt;
    f.comboT -= dt; if (f.comboT <= 0) f.combo = 0;
    f.thrust = Math.max(0, f.thrust - dt * 2.2);
    f.hint = Math.max(0, f.hint - dt); f.hintS = Math.max(0, f.hintS - dt);
    f.iceCd = Math.max(0, f.iceCd - dt); f.iceHit = Math.max(0, f.iceHit - dt); f.zoneCd = Math.max(0, f.zoneCd - dt);
    if (f.zone) zoneStep(f, o, dt);
    if (f.iceSh > 0) { f.iceT -= dt; f.iceIn = Math.min(1, f.iceIn + dt * 4); if (f.iceT <= 0 || f.state === 'ko') iceBreak(f, null); }
    f.hpHold -= dt;
    if (f.state !== 'ko' && f.state !== 'win' && phase === 'fight') f.energy = Math.min(100, f.energy + dt * 1.5 * f.enMult);
    const c = ctl ? f.ctrl : NOCTRL;
    let used = false;
    if (isFree(f) && o) f.facing = o.x >= f.x ? 1 : -1;
    if (c.action === 'iceshield') used = castIce(f);
    else if (c.action === 'zone') used = castZone(f);
    else if (c.action) {
      if (isFree(f)) used = tryAction(f, c.action);
      else if (f.state === 'jump') {
        if ((c.action === 'punch' || c.action === 'kick') && f.airUsed < 2 && !f.vehicle) { f.airUsed++; startMove(f, c.action === 'punch' ? 'airPunch' : 'diveKick'); used = true; }
      } else if (MOVES[f.state]) {
        // sambungan kombo
        const m = MOVES[f.state];
        let nx = m.next && m.next[c.action];
        if (nx === 'SIG') nx = anyMove(f.sig, 'sig');
        if (nx && f.stateT >= m.wind + m.act * 0.5) { startMove(f, nx); used = true; }
      } else if (f.state === 'dodge' && c.action === 'punch' && f.stateT > 0.04) {
        startMove(f, 'jet'); used = true;
      }
    }

    if (isFree(f)) {
      if (c.block && !f.vehicle) setState(f, 'block');
      else if (c.move) setState(f, 'walk');
      else setState(f, 'idle');
    }
    if (f.state === 'walk') {
      const fwd = c.move === f.facing;
      f.x += c.move * 210 * f.spdMult * (fwd ? 1 : 0.72) * (f.vehicle ? VEHICLES[f.veh].spd : 1) * dt;
      const prev = Math.sin(f.walkPh);
      f.walkPh += dt * 7.5 * f.spdMult * (fwd ? 1 : -1);
      const now = Math.sin(f.walkPh);
      if ((prev < 0) !== (now < 0) && !f.vehicle) footstep(f);
      if (f.vehicle) { f.thrust = Math.max(f.thrust, 0.35); if (Math.random() < 0.25) dust(f.x - f.facing * 90 * f.size, GROUND, 1); }
    }
    if (isAttack(f)) attackUpdate(f, o, dt);
    else if (f.state === 'hurt') { if (f.stateT >= f.stun) setState(f, 'idle'); }
    else if (f.state === 'transform') {
      if (!f.tfDone && f.stateT >= 0.22) {
        f.tfDone = true; f.vehicle = f.tfTo;
        if (f.vehicle && f.isP) { const vh = VEHICLES[f.veh]; banner = { text: `${vh.ikon} 👊 ${vh.n1}  •  🦶 ${vh.n2}`, c: '#ffe14d', life: 2.2, max: 2.2 }; }
        sparks(f.x, f.y - 100 * f.size, f.d.glow, 16, 420); ring(f.x, f.y - 100 * f.size, 'rgba(255,255,255,', 120); shake += 3;
      }
      if (f.stateT >= 0.45) setState(f, 'idle');
    }
    else if (f.state === 'jump') { if (c.move) f.vx += (c.move * 270 * f.spdMult - f.vx) * Math.min(1, dt * 3); }
    else if (f.state === 'held') {
      const a = f.heldBy;
      if (!a || !(a.state === 'throw' || a.state === 'suplex')) { setState(f, 'air', true); f.vz = 250; f.z = Math.max(f.z, 1); }
      else {
        const u = Math.min(1, f.stateT / 0.4);
        f.x = a.x + a.facing * (40 - u * 95) * a.size;
        f.z = Math.sin(u * Math.PI) * 210 * a.size + 6;
        f.rot = u * 3.0; f.vz = 0; f.vx = 0;
        if (f.stateT >= 0.4) { setState(f, 'air', true); f.slammed = true; f.vz = -1400; f.vx = f.throwDir * 260; f.juggle = 0; shake += 6; }
      }
    }
    else if (f.state === 'frozen') {
      if (f.stateT >= f.stun) { setState(f, 'idle'); ice(f.x, f.y - 160 * f.size, 18); Sfx.play('shatter'); }
    } else if (f.state === 'dodge' || f.state === 'jet') {
      // dikendalikan di bawah (jejak bayang)
    } else if (f.state === 'air') {
      if (f.rot < 0.9) f.rot = Math.min(0.9, f.rot + dt * 2.6);
    } else if (f.state === 'down') {
      f.koA = Math.min(1.45, f.koA + dt * 6);
      if (f.stateT >= 0.55) setState(f, 'getup', true);
    } else if (f.state === 'getup') {
      f.koA = Math.max(0, f.koA - dt * 4.5);
      if (f.stateT >= 0.38) { f.koA = 0; f.invuln = Math.max(f.invuln, 0.15); setState(f, 'idle'); }
    } else if (f.state === 'ko') {
      f.koA = Math.min(1.45, f.koA + dt * (1.2 + f.koA * 3));
      if (f.koA >= 1.45 && !f.koLanded && f.z <= 0) {
        f.koLanded = true; shake += 14; dust(f.x - f.facing * 120 * f.size, GROUND, 16); Sfx.play('kick');
      }
    }
    if (f.state === 'dodge') {
      if (f.stateT >= 0.38) setState(f, 'idle');
    }
    if (f.state !== 'charge' && !(MOVES[f.state] && MOVES[f.state].armorMove)) f.armor = false;
    if (f.state !== 'tunnel' && !(f.state === 'special' && f.curPower === 'gerudi')) f.burrow = false;
    f.muzzle = Math.max(0, f.muzzle - dt);
    if (f.state !== 'wheelie' && !(MOVES[f.state] && MOVES[f.state].tilt)) f.vtilt *= Math.exp(-dt * 10);
    if (f.vehicle) f.wheelA += (f.x - f.prevX) / 22;
    f.prevX = f.x;
    if (f.state !== 'teleport') f.vanish = 0;
    if (f.state !== 'special') { f.coreLit = null; f.coreGlow = 0; }
    if (f.state === 'dodge' || f.state === 'jet' || f.state === 'flip' || f.state === 'heli' || f.state === 'shadow' || f.state === 'charge' || f.state === 'kneejet' || f.state === 'flykick' || f.state === 'slide' ||
      f.state === 'ram' || f.state === 'nitro' || f.state === 'sawdash' || f.state === 'talon' || (f.state === 'special' && f.curPower === 'pedang' && f.phaseA === 'act')) {
      f.trailT -= dt;
      if (f.trailT <= 0) { f.trailT = 0.045; f.trail.push({ x: f.x, y: f.y, rot: f.rot, pose: Object.assign({}, f.pose), facing: f.facing, life: 0.25, vehicle: f.vehicle, veh: f.veh }); }
    }
    for (const g of f.trail) g.life -= dt;
    f.trail = f.trail.filter(g => g.life > 0);

    // putaran badan
    if (f.state === 'flip') {
      const m = MOVES.flip, u = clamp((f.stateT - m.wind) / (m.act + m.rec * 0.7), 0, 1);
      f.rot = (1 - Math.pow(1 - u, 2)) * Math.PI * 2;
    } else if (f.state === 'heli') {
      f.rot = f.rotBase + Math.max(0, f.stateT - MOVES.heli.wind) * 15;
    } else if (f.state !== 'air' && f.state !== 'held') {
      const TAU = Math.PI * 2;
      f.rot = ((f.rot % TAU) + TAU) % TAU;
      if (f.rot > Math.PI) f.rot -= TAU;
      f.rot *= Math.exp(-dt * 18);
      if (Math.abs(f.rot) < 0.001) f.rot = 0;
    }
    if (!(f.state === 'ko' || f.state === 'down' || f.state === 'getup' || f.state === 'slide')) f.koA = 0;

    // fizik
    f.x += f.vx * dt;
    const fr = f.z > 0 ? 1.2 : f.state === 'frozen' ? 9 : 7;
    f.vx *= Math.exp(-dt * fr);
    f.x = clamp(f.x, LEFT + 30, RIGHT - 30);
    if (f.state !== 'held' && (f.z > 0 || f.vz > 0)) {
      f.vz -= GRAV * dt;
      f.z += f.vz * dt;
      if (f.z <= 0) { f.z = 0; const imp = f.vz; f.vz = 0; land(f, imp); }
    }
    f.y = GROUND - f.z;
    if (f.hpShow > f.hp && f.hpHold <= 0) f.hpShow = Math.max(f.hp, f.hpShow - dt * f.maxHp * 0.4);
    if (f.state !== 'frozen') animPose(f, dt);
    return used;
  }

  function attackUpdate(f, o, dt) {
    const m = moveData(f), t = f.stateT;
    const ph = t < m.wind ? 'wind' : t < m.wind + m.act ? 'act' : 'rec';
    if (ph !== f.phaseA) {
      f.phaseA = ph;
      if (ph === 'act') onActStart(f, o, m);
    }
    if (f.state === 'special') powerUpdate(f, o, m, t, dt);
    else if (m.multi) { if (ph !== 'wind' && o) multiUpdate(f, o, m, t); }
    else if (ph === 'act' && !f.hitDone && o && !m.noMelee) {
      let ok = t >= m.wind + 0.03;
      if (f.state === 'meteor') ok = f.vz < 260;
      if (ok) meleeHit(f, o, m);
    }
    if (o && MOVE_TICK[f.state]) MOVE_TICK[f.state](f, o, m, t, dt, ph);
    if (m.dashV && ph === 'act' && (m.multi || !f.hitDone)) { f.vx = f.facing * m.dashV; f.thrust = 1; }
    if (m.armorMove) f.armor = ph === 'act';
    if (FIRE_FISTS[f.state] && Math.random() < 0.8) fistFire(f, ph === 'wind' ? 1 : 2);
    if (f.state === 'jet' && ph === 'act') { f.thrust = 1; if (Math.random() < 0.6) smoke(f.x - f.facing * 60, f.y - 200 * f.size, 1, '200,200,210', 0.8); }
    if ((f.state === 'meteor' || m.hold || m.dive) && f.z > 0 && f.stateT > m.wind + m.act - 0.02) f.stateT = m.wind + m.act - 0.02; // tunggu mendarat
    if (f.stateT >= m.wind + m.act + m.rec) setState(f, f.z > 0 ? 'jump' : 'idle');
  }

  function multiUpdate(f, o, m, t) {
    const at = t - m.wind, M = m.multi, n = M.times.length;
    while (f.hits <= n) {
      const last = f.hits === n, tm = last ? M.lastT : M.times[f.hits];
      if (at < tm) break;
      f.hits++;
      arc(f, M.arc || (m.fx === 'kick' ? 'kick' : m.fx === 'slash' ? 'down' : 'kick'));
      Sfx.play(m.fx === 'slash' ? 'slash' : 'whoosh', 0.5);
      if (f.state === 'kilat') sparks(f.x + f.facing * 120 * f.size, f.y - 170 * f.size, '#9fe0ff', 5, 300);
      if (f.state === 'tinjuapi') flames(f.x + f.facing * 135 * f.size, f.y - 190 * f.size, 5, 0.9, 160);
      if (f.state === 'blizzard') ice(f.x + f.facing * 90 * f.size, f.y - 120 * f.size, 3);
      const dx = (o.x - f.x) * f.facing, dz = o.z - f.z;
      if (dx > -30 && dx < m.range * f.size + (o.size - 1) * 45 && dz > -160 && dz < 290) {
        const base = last ? Object.assign({ stun: 0.45 }, M.last) : { dmg: M.dmg, push: M.push != null ? M.push : 30, stun: 0.36 };
        applyHit(f, o, Object.assign({
          en: 3, sfx: m.fx === 'kick' ? 'kick' : m.fx === 'slash' ? 'slash' : 'punch', stop: last ? 0.09 : 0.03, shake: last ? 10 : 3,
          x: o.x - f.facing * 40 * o.size, y: o.y - (m.fx === 'kick' ? 170 : 205) * o.size, name: last ? m.name : undefined, big: last
        }, base));
      }
    }
  }

  // Kelakuan khas setiap bingkai untuk jurus tertentu
  const MOVE_TICK = {
    talon(f, o, m, t, dt, ph) {
      if (ph === 'act' && !f.dove && t - m.wind > 0.26) { f.dove = true; f.vz = -1500; f.vx = f.facing * 820; arc(f, 'kick'); Sfx.play('swoosh'); }
    },
    bombrun(f, o, m, t, dt, ph) {
      if (ph !== 'act') return;
      const want = Math.min(3, Math.floor((t - m.wind - 0.1) / 0.13) + 1);
      while (f.pwCount < want) {
        f.pwCount++;
        // bidik supaya bom jatuh tepat pada musuh
        const y0 = f.y - 40, vy0 = 150, hgt = Math.max(20, o.y - 120 * o.size - y0);
        const T = (-vy0 + Math.sqrt(vy0 * vy0 + 2 * 1400 * hgt)) / 1400;
        projs.push({ t: 'bomb', x: f.x, y: y0, vx: clamp((o.x - f.x) / T, -900, 900), vy: vy0, owner: f, tgt: o, life: 3, name: m.name });
        Sfx.play('whoosh', 0.6);
      }
    },
    wheelie(f, o, m, t, dt, ph) { if (ph !== 'rec') f.vtilt += (0.45 - f.vtilt) * Math.min(1, dt * 12); },
    tunnel(f, o, m, t, dt, ph) {
      if (ph !== 'act') return;
      const at = t - m.wind;
      if (at < 0.45) {
        f.burrow = true; f.invuln = Math.max(f.invuln, 0.1);
        const dx = o.x - f.x; if (Math.abs(dx) > 20) f.x += Math.sign(dx) * Math.min(Math.abs(dx), 900 * dt);
        if (Math.random() < 0.8) parts.push({ t: 'debris', x: f.x + rnd(-30, 30), y: GROUND - 4, vx: rnd(-120, 120), vy: rnd(-320, -120), a: rnd(0, 6), va: rnd(-10, 10), s: rnd(5, 10), life: 0.7, max: 0.7, c: '#7a6a58' });
      } else if (!f.hitDone) {
        f.hitDone = true; f.burrow = false; f.vz = 650;
        shake += 12; dust(f.x, GROUND, 24, 2); Sfx.play('explode');
        for (let j = 0; j < 12; j++) parts.push({ t: 'debris', x: f.x + rnd(-40, 40), y: GROUND - 10, vx: rnd(-300, 300), vy: rnd(-800, -400), a: rnd(0, 6), va: rnd(-12, 12), s: rnd(8, 15), life: 1.2, max: 1.2, c: '#7a6a58' });
        if (Math.abs(o.x - f.x) < 110 * o.size && o.z < 120) applyHit(f, o, { dmg: m.dmg, push: 120, launch: 900, unblockable: true, shake: 12, x: o.x, y: GROUND - 80, sfx: 'boom', stop: 0.1, big: true, en: m.en, name: m.name });
      }
    },
    // 🐾 jurus bentuk haiwan
    bsembur(f, o, m, t, dt, ph) {
      if (ph !== 'act') return;
      const want = Math.min(8, Math.floor((t - m.wind) / 0.06) + 1);
      while (f.pwCount < want) {
        const i = f.pwCount++, mp = mountPos(f, 'gun');
        shootWater(f, o, mp.x, mp.y + rnd(-5, 5), i === 7 ? 4 : 1.6, i === 7, i === 0 ? 'SEMBURAN AIR!' : null);
        if (i % 3 === 0) Sfx.play('whoosh', 0.5);
      }
    },
    bhentak(f, o, m, t, dt, ph) {
      if (ph === 'wind') f.vtilt = Math.min(0.45, (t / m.wind) * 0.55);
      else { f.vtilt = 0; if (!f.pwFired) { f.pwFired = true; dust(f.x + f.facing * 60 * f.size, GROUND, 10, 1.4); ring(f.x + f.facing * 60 * f.size, GROUND - 6, 'rgba(255,255,255,', 140); } }
    },
    baum(f, o, m, t, dt, ph) {
      if (ph !== 'act' || f.pwCount) return;
      f.pwCount = 1; const mp = mountPos(f, 'gun');
      projs.push({ t: 'roar', x: mp.x, y: mp.y, vx: f.facing * 760, r: 34 * f.size, dmg: 9, owner: f, tgt: o, life: 0.9, name: m.name });
      Sfx.play('swoosh'); shake += 5;
    },
    bmadu(f, o, m, t, dt, ph) {
      if (ph !== 'act') return;
      const want = Math.min(2, Math.floor((t - m.wind) / 0.14) + 1);
      while (f.pwCount < want) { const i = f.pwCount++, mp = mountPos(f, 'gun'); shootHoney(f, o, mp.x, mp.y, 6, i === 0 ? m.name : null, i ? 1.3 : 1); }
    },
    btampar(f, o, m, t, dt, ph) {
      if (ph === 'wind') f.vtilt = Math.min(0.85, (t / m.wind) * 1.0);
      else if (ph === 'act') { f.vtilt = Math.max(0, 0.85 * (1 - (t - m.wind) / (m.act * 0.6))); if (!f.pwFired && f.vtilt < 0.1) { f.pwFired = true; shake += 8; dust(f.x + f.facing * 90 * f.size, GROUND, 12, 1.5); ring(f.x + f.facing * 100 * f.size, GROUND - 6, 'rgba(255,200,90,', 150); Sfx.play('kick'); } }
      else f.vtilt = 0;
    },
    bguling(f, o, m, t, dt, ph) { if (ph === 'act' && Math.random() < 0.6) dust(f.x - f.facing * 40, GROUND, 1, 0.8); },
    bcakar(f, o, m, t, dt, ph) { if (ph === 'act' && Math.random() < 0.6) dust(f.x - f.facing * 60, GROUND, 1, 0.8); },
    // 🛻 kereta monster
    vlendir(f, o, m, t, dt, ph) {
      if (ph !== 'act') return;
      const want = Math.min(4, Math.floor((t - m.wind) / 0.09) + 1);
      while (f.pwCount < want) {
        const i = f.pwCount++, mp = mountPos(f, 'gun');
        projs.push({ t: 'ball', x: mp.x, y: mp.y, vx: f.facing * 900, r: 13, c: '#9dff3a', dmg: 3, push: 60, stun: 0.35, owner: f, tgt: o, life: 1.3, name: i === 0 ? m.name : undefined });
        Sfx.play('shoot', 0.6);
      }
    },
    vmonsterjump(f, o, m, t, dt, ph) {
      if (ph === 'act' && f.z > 1) f.vtilt = 0.22;
      else f.vtilt = 0;
      if (ph === 'act' && !f.pwFired && t > m.wind + 0.12 && f.z <= 0.5) {
        f.pwFired = true; shake += 14; dust(f.x, GROUND, 22, 2.2); ring(f.x, GROUND - 6, 'rgba(180,255,90,', 240); Sfx.play('boom');
        if (Math.abs(o.x - f.x) < 240 * f.size && o.z < 80 && !f.hitDone) { f.hitDone = true; applyHit(f, o, { dmg: m.dmg, push: m.push, launch: m.launch, blockMul: 0.3, shake: 12, x: o.x, y: o.y - 120 * o.size, sfx: 'boom', stop: 0.08, big: true, en: m.en, name: m.name }); }
      }
    },
    vgun(f, o, m, t, dt, ph) {
      if (ph !== 'act') return;
      const want = Math.min(6, Math.floor((t - m.wind) / 0.075) + 1);
      while (f.pwCount < want) {
        f.pwCount++;
        const mp = mountPos(f, 'gun');
        projs.push({ t: 'ball', x: mp.x, y: mp.y + rnd(-3, 3), vx: f.facing * 1150, r: 7, c: '#ffe066', dmg: 2, push: 30, stun: 0.25, owner: f, tgt: o, life: 1.2 });
        f.muzzle = 0.05; f.muzzleKey = 'gun'; f.vx -= f.facing * 30;
        Sfx.play('shoot', 0.6);
      }
    },
    vlaser(f, o, m, t, dt, ph) {
      if (ph !== 'act') return;
      const want = Math.min(4, Math.floor((t - m.wind) / 0.09) + 1);
      while (f.pwCount < want) {
        f.pwCount++;
        const mp = mountPos(f, 'gun');
        projs.push({ t: 'ball', x: mp.x, y: mp.y, vx: f.facing * 1300, r: 10, c: '#7df9ff', dmg: 3, push: 40, stun: 0.28, owner: f, tgt: o, life: 1.2 });
        f.muzzle = 0.05; f.muzzleKey = 'gun';
        Sfx.play('beam', 0.4);
      }
    },
    vmissile(f, o, m, t, dt, ph) {
      if (ph !== 'act') return;
      const want = Math.min(2, Math.floor((t - m.wind) / 0.1) + 1);
      while (f.pwCount < want) {
        f.pwCount++;
        const mp = mountPos(f, 'pod');
        projs.push({ t: 'missile', x: mp.x, y: mp.y, vx: f.facing * 420, vy: -320, age: 0.15, life: 3, owner: f, tgt: o, smokeT: 0, dmg: 7 });
        f.muzzle = 0.08; f.muzzleKey = 'pod';
        Sfx.play('missile');
      }
    },
    vrocket(f, o, m, t, dt, ph) {
      if (ph !== 'act') return;
      const want = Math.min(3, Math.floor((t - m.wind) / 0.08) + 1);
      while (f.pwCount < want) {
        f.pwCount++;
        const mp = mountPos(f, 'gun');
        projs.push({ t: 'missile', x: mp.x, y: mp.y, vx: f.facing * 700, vy: -260, age: 0.25, life: 3, owner: f, tgt: o, smokeT: 0, dmg: 5 });
        f.muzzle = 0.06; f.muzzleKey = 'gun';
        Sfx.play('missile');
      }
    },
    rocketpods(f, o, m, t, dt, ph) {
      if (ph !== 'act') return;
      const want = Math.min(4, Math.floor((t - m.wind) / 0.08) + 1);
      while (f.pwCount < want) {
        f.pwCount++;
        const mp = mountPos(f, 'pod');
        projs.push({ t: 'missile', x: mp.x, y: mp.y, vx: f.facing * 650, vy: -rnd(80, 220), age: 0.3, life: 3, owner: f, tgt: o, smokeT: 0, dmg: 3 });
        f.muzzle = 0.06; f.muzzleKey = 'pod';
        Sfx.play('missile');
      }
    },
    teleport(f, o, m, t, dt, ph) { f.vanish = ph === 'wind' ? clamp((t - m.wind * 0.35) / (m.wind * 0.6), 0, 1) : 0; },
    slide(f, o, m, t, dt, ph) {
      const tg = ph === 'act' ? 0.8 : 0;
      f.koA += (tg - f.koA) * Math.min(1, dt * 18);
      if (ph === 'act') { if (!f.hitDone) f.vx = f.facing * 720; if (Math.random() < 0.6) dust(f.x, GROUND, 1); }
    },
    charge(f, o, m, t, dt, ph) {
      f.armor = ph === 'act';
      if (ph === 'act') { f.vx = f.hitDone ? f.vx : f.facing * 760; f.thrust = 1; if (Math.random() < 0.5) dust(f.x - f.facing * 40, GROUND, 1); }
    },
    shadow(f, o, m, t, dt, ph) {
      if (ph === 'act') {
        const u = clamp((t - m.wind) / m.act, 0, 1), prevX = f.x;
        f.x = f.dashFrom + (f.dashTo - f.dashFrom) * u; f.vx = 0;
        if (!f.hitDone && o.z < 220 && ((prevX - o.x) * (f.x - o.x) <= 0 || Math.abs(f.x - o.x) < 40)) {
          f.hitDone = true;
          applyHit(f, o, { dmg: m.dmg, push: 80, stun: 0.6, en: m.en, sfx: 'slash', stop: 0.08, shake: 8, x: o.x, y: o.y - 190 * o.size, name: m.name });
          parts.push({ t: 'slash', x: o.x, y: o.y - 190 * o.size, a: rnd(-0.4, 0.4), life: 0.4, max: 0.4, c: f.d.glow });
        }
      } else if (ph === 'rec') f.facing = o.x >= f.x ? 1 : -1;
    },
    airstrike(f, o, m, t, dt, ph) {
      if (ph === 'wind') return;
      const want = Math.min(4, Math.max(0, Math.floor((t - m.wind - 0.1) / 0.08) + 1));
      while (f.pwCount < want) {
        f.pwCount++;
        projs.push({ t: 'missile', x: f.x - f.facing * 30 * f.size + rnd(-10, 10), y: f.y - 300 * f.size, vx: f.facing * rnd(50, 200), vy: -rnd(450, 600), age: 0, life: 3, owner: f, tgt: o, smokeT: 0, dmg: 4 });
        Sfx.play('missile');
      }
    },
  };

  function spawnProj(f, o, m) {
    const pts = Robot.points(f), hx = pts.handF.x, hy = pts.handF.y;
    const base = { owner: f, tgt: o, name: m.name, life: 2.5 };
    if (m.proj === 'ball') { projs.push(Object.assign(base, { t: 'ball', x: hx + f.facing * 20, y: hy, vx: f.facing * 640, r: 22 * f.size, c: f.d.glow, dmg: 9 })); Sfx.play('shoot'); }
    else if (m.proj === 'wave') { projs.push(Object.assign(base, { t: 'wave', x: hx + f.facing * 30, y: f.y - 190 * f.size, vx: f.facing * 820, r: 46 * f.size, c: f.d.glow, dmg: 10 })); Sfx.play('slash'); }
    else if (m.proj === 'shard') { projs.push(Object.assign(base, { t: 'shard', x: hx + f.facing * 20, y: hy, vx: f.facing * 740, r: 16, c: '#dff8ff', dmg: 7, freeze: 0.9 })); Sfx.play('freeze'); }
    else if (m.proj === 'jellyup') shootJelly(f, o, hx, hy - 10, 8, m.name, 1);
    else if (m.proj === 'cannon') {
      // lambungan yang dibidik ke arah musuh
      const x0 = hx, y0 = hy - 10, vy = -520, yt = o.y - 150 * o.size;
      const T = (-vy + Math.sqrt(vy * vy + 4 * 650 * Math.max(0, yt - y0))) / 1300;
      const vx = clamp(Math.abs(o.x - x0) / T, 200, 720) * f.facing;
      projs.push(Object.assign(base, { t: 'cannon', x: x0, y: y0, vx, vy, r: 15, dmg: 11 }));
      Sfx.play('kick'); smoke(hx, hy, 4, '200,200,200', 0.7);
    }
    else if (m.proj === 'grenade') {
      const dist = Math.abs(o.x - f.x);
      projs.push(Object.assign(base, { t: 'grenade', x: hx, y: hy - 10, vx: f.facing * clamp(dist / 0.85, 250, 650), vy: -650, age: 0, dmg: 10 }));
      Sfx.play('whoosh');
    } else if (m.proj === 'saw') {
      projs.push(Object.assign(base, { t: 'saw', x: hx + f.facing * 20, y: hy, vx: f.facing * 820, vy: 0, age: 0, outT: 0.45, spin: 0, dmg: 5, r: 20 }));
      Sfx.play('slash');
    } else if (m.proj === 'shell') {
      const mp = f.vehicle ? mountPos(f, 'pod') : { x: f.x + f.facing * 150 * f.size, y: f.y - 100 * f.size };
      projs.push(Object.assign(base, { t: 'shell', x: mp.x, y: mp.y, vx: f.facing * 950, dmg: 12, drill: !!m.drill }));
      Sfx.play('kick'); smoke(mp.x, mp.y, 5, '200,200,200', 0.8); f.vx -= f.facing * 160; shake += 4; f.muzzle = 0.08; f.muzzleKey = 'pod';
    }
    else if (m.proj === 'efire' || m.proj === 'eice') shootEball(f, o, hx + f.facing * 20, hy, m.proj === 'efire' ? 'fire' : 'ice', m.proj === 'efire' ? 9 : 7, m.name);
    else if (m.proj === 'fireball') {
      projs.push(Object.assign(base, { t: 'ball', fire: true, x: hx + f.facing * 20, y: hy, vx: f.facing * 680, r: 24 * f.size, c: '#ff7a1a', dmg: 9 }));
      flames(hx, hy, 8, 0.9); Sfx.play('shoot');
    } else if (m.proj === 'firequake') {
      projs.push({ t: 'shock', fire: true, x: f.x + f.facing * 70 * f.size, dir: f.facing, owner: f, tgt: o, hit: false, life: 0.6, dmg: 10, launch: 560, small: true, name: m.name });
      shake += 10; flames(f.x + f.facing * 90 * f.size, GROUND - 10, 16, 1.3, 220); Sfx.play('boom');
    }
    else if (m.proj === 'quake') {
      projs.push({ t: 'shock', x: f.x + f.facing * 70 * f.size, dir: f.facing, owner: f, tgt: o, hit: false, life: 0.55, dmg: 10, launch: 520, small: true, name: m.name });
      shake += 10; dust(f.x + f.facing * 40, GROUND, 14, 1.5); Sfx.play('kick');
    } else if (m.proj === 'roar') {
      projs.push(Object.assign(base, { t: 'roar', x: pts.head.x + f.facing * 50 * f.size, y: pts.head.y + 20 * f.size, vx: f.facing * 760, r: 34 * f.size, dmg: 9, life: 0.9 }));
      Sfx.play('swoosh'); shake += 5;
    } else if (m.proj === 'honey') shootHoney(f, o, hx, hy - 10, 9, m.name, 1);
    else if (m.proj === 'rspike') {
      projs.push({ t: 'rspike', x: clamp(o.x + o.vx * 0.2, LEFT + 40, RIGHT - 40), delay: 0.34, h: 190, w: 66, owner: f, tgt: o, fired: false, life: 0.5, max: 0.5, dmg: 10, launch: 760, name: m.name, hoi: true });
    } else if (m.proj === 'spike') {
      projs.push({ t: 'spike', x: clamp(o.x + o.vx * 0.2, LEFT + 40, RIGHT - 40), delay: 0.38, owner: f, tgt: o, fired: false, life: 0.45, max: 0.45, dmg: 10, name: m.name });
      Sfx.play('freeze');
    }
  }

  function onActStart(f, o, m) {
    const s = f.state;
    if (m.proj && o) spawnProj(f, o, m);
    if (s === 'talon') { f.vz = 950; f.vx = f.facing * 150; Sfx.play('jump'); }
    else if (s === 'bombrun') { f.vz = 900; f.vx = f.facing * 780; f.thrust = 1; Sfx.play('jump'); }
    else if (s === 'wheelie') { f.vz = 760; f.vx = f.facing * 620; Sfx.play('jump'); }
    else if (s === 'bterkam') { f.vz = 680; f.vx = f.facing * 820; Sfx.play('jump'); }
    else if (s === 'blompat') { f.vz = 820; f.vx = f.facing * 580; Sfx.play('jump'); dust(f.x, GROUND, 8, 1.2); }
    else if (s === 'blaju') { f.vz = 380; Sfx.play('jump'); }
    else if (s === 'vmonsterjump') { f.vz = 900; f.vx = f.facing * 520; Sfx.play('jump'); dust(f.x, GROUND, 10, 1.4); }
    else if (s === 'tunnel') { f.burrow = true; f.invuln = 0.6; dust(f.x, GROUND, 18, 1.6); Sfx.play('kick'); }
    else if (s === 'nitro') { Sfx.play('dodge'); boom(f.x - f.facing * 110 * f.size, f.y - 40, 0.4); }
    else if (s === 'ram') Sfx.play('swoosh');
    else if (s === 'hammer') { const px = f.x + f.facing * 160 * f.size; dust(px, GROUND, 14, 1.4); ring(px, GROUND, 'rgba(255,220,150,', 140); shake += 6; }
    else if (s === 'whip' || s === 'magpull') {
      const pts = Robot.points(f), dist = o ? Math.abs(o.x - f.x) : 999, inFront = o && (o.x - f.x) * f.facing > 0;
      const reach = s === 'whip' ? 330 : 650, tx = inFront && dist < reach ? o.x - f.facing * 30 : f.x + f.facing * reach * f.size;
      parts.push({ t: 'zap', x: pts.handF.x, y: pts.handF.y, x2: tx, y2: (inFront && dist < reach ? o.y - 180 * o.size : pts.handF.y + 10), c: s === 'whip' ? '#9fe0ff' : '#ff5a5a', life: 0.25, max: 0.25 });
      Sfx.play('zap');
      if (s === 'magpull' && inFront && dist < reach && o.z < 200) {
        if (applyHit(f, o, { dmg: 4, push: 10, stun: 0.6, blockMul: 0.5, shake: 4, x: o.x, y: o.y - 180 * o.size, sfx: 'punch', stop: 0.03, en: m.en, name: m.name })) {
          o.vx = -f.facing * clamp((dist - 150) * 7, 300, 3800);
          parts.push({ t: 'zap', x: pts.handF.x, y: pts.handF.y + 8, x2: o.x - f.facing * 30, y2: o.y - 170 * o.size, c: '#5aa0ff', life: 0.3, max: 0.3 });
        }
      }
    }
    if (s === 'upper') { f.vz = m.hop; arc(f, 'up'); }
    else if (s === 'flip') { f.vz = m.jump; f.vx = -f.facing * 120; Sfx.play('jump'); }
    else if (s === 'meteor') {
      const dist = o ? Math.abs(o.x - f.x) : 200;
      f.vz = m.jump; f.vx = f.facing * clamp((dist - 120) * 2.2, 0, 750); Sfx.play('jump');
    } else if (s === 'jet') { f.vx = f.facing * m.dash; f.thrust = 1; Sfx.play('dodge'); }
    else if (s === 'spin') { arc(f, 'spin'); Sfx.play('swoosh'); f.vx += f.facing * 60; }
    else if (s === 'jab' || s === 'cross') f.vx += f.facing * 90;
    else if (s === 'kick') { f.vx += f.facing * 60; arc(f, 'kick'); }
    else if (s === 'airPunch') f.vz = Math.max(f.vz, 150);
    else if (s === 'diveKick') { f.vx = f.facing * 640; f.vz = -950; arc(f, 'kick'); Sfx.play('swoosh'); }
    else if (s === 'heli') { f.vz = Math.max(f.vz, 380); f.rotBase = f.rot; Sfx.play('swoosh'); }
    else if (s === 'throw' || s === 'suplex') f.vx += f.facing * 60;
    else if (s === 'sweep') { arc(f, 'low'); Sfx.play('swoosh'); }
    else if (s === 'flykick') { f.vz = 560; f.vx = f.facing * 720; Sfx.play('jump'); }
    else if (s === 'terkam') { f.vz = 520; f.vx = f.facing * 820; Sfx.play('jump'); }
    else if (s === 'tendangkanggaru') { f.vz = 600; f.vx = f.facing * 640; Sfx.play('jump'); dust(f.x, GROUND, 6, 1); }
    else if (s === 'kneejet') { f.vz = 320; f.vx = f.facing * 900; f.thrust = 1; Sfx.play('dodge'); }
    else if (s === 'charge') { f.vx = f.facing * 780; Sfx.play('swoosh'); }
    else if (s === 'slide') { f.vx = f.facing * 840; Sfx.play('dodge'); dust(f.x, GROUND, 8); }
    else if (s === 'airstrike') { f.vz = 380; arc(f, 'up'); }
    else if (s === 'teleport') {
      if (o) {
        const side = o.x >= f.x ? 1 : -1;
        sparks(f.x, f.y - 170 * f.size, '#bfe9ff', 12, 400);
        let nx = o.x + side * 150 * o.size;
        if (nx < LEFT + 30 || nx > RIGHT - 30) nx = o.x - side * 150 * o.size;
        f.x = nx; f.facing = o.x >= f.x ? 1 : -1;
        sparks(f.x, f.y - 170 * f.size, '#bfe9ff', 12, 400); ring(f.x, f.y - 170 * f.size, 'rgba(190,230,255,', 120);
        Sfx.play('zap');
      }
      f.vanish = 0;
    } else if (s === 'shadow') {
      if (o) { const side = o.x >= f.x ? 1 : -1; f.dashFrom = f.x; f.dashTo = clamp(o.x + side * 180 * o.size, LEFT + 30, RIGHT - 30); }
      f.hitDone = false; Sfx.play('slash');
    }
    else if (s === 'special') {
      const id = f.curPower;
      if (id === 'laser') { Sfx.play('beam'); shake += 6; f.thrust = 1; }
      else if (id === 'ais') { Sfx.play('beam'); shake += 3; }
      else if (id === 'petir') { dark = 1; }
    }
  }

  function meleeHit(a, d, m) {
    const dx = (d.x - a.x) * a.facing;
    const reach = m.range * a.size + (d.size - 1) * 45;
    const dz = d.z - a.z;
    if (dx < -20 || dx > reach || dz < -140 || dz > (m.zr || 270)) return;
    if (m.low && d.z > 35) return; // musuh melompat — terlepas
    if (m.grab) {
      if (d.z > 10 || d.state === 'held' || d.state === 'down' || d.state === 'getup' || d.state === 'ko' || d.invuln > 0) return;
      const g = applyHit(a, d, { dmg: m.dmg, grab: true, unblockable: true, en: m.en, sfx: 'punch', stop: 0.06, shake: 6, x: d.x - a.facing * 30 * d.size, y: d.y - 200 * d.size, name: m.name, big: m.big });
      if (g) a.hitDone = true;
      return;
    }
    const hy = d.vehicle ? d.y - 60 * d.size : d.y - (m.fx === 'kick' ? 170 : m.fx === 'upper' ? 235 : m.fx === 'low' ? 70 : 210) * d.size;
    const r = applyHit(a, d, {
      dmg: m.dmg, push: m.push, stun: m.stun || 0.4, launch: m.launch, slam: m.slam, shake: m.shake, en: m.en,
      x: d.x - a.facing * 45 * d.size, y: hy, sfx: m.fx === 'punch' ? 'punch' : m.fx === 'upper' ? 'upper' : 'kick',
      stop: m.name ? 0.09 : m.fx === 'kick' ? 0.07 : 0.05, name: m.name
    });
    if (r) { a.hitDone = true; if (m.dive) { a.vz = 520; a.vx = -a.facing * 220; } }
  }

  /**
   * Kenakan serangan pada d.
   * h: { dmg, push, stun, launch, slam, freeze, blockMul, unblockable, shake, en, x, y, sfx, stop, name, big }
   */
  function applyHit(a, d, h) {
    if (d.state === 'ko' || (d.invuln > 0 && !h.pierce)) return false;
    const blocked = !h.unblockable && d.state === 'block' && d.facing === -a.facing && d.z <= 0;
    const scale = !h.noScale && a.comboT > 0 ? Math.max(0.55, 1 - 0.07 * a.combo) : 1;
    let dmg = h.dmg * a.dmgMult * scale;
    // ✖️ KAIN X: tumbukan biasa jauh lebih kuat
    const kx = a.kainX && !h.isSuper && !a.vehicle && KAINX_MOVES[a.state] && h.dmg === MOVES[a.state].dmg;
    if (kx) { dmg *= KAINX.dmg; h = Object.assign({}, h, { shake: (h.shake || 4) + 6, stop: Math.max(h.stop || 0, 0.07) }, h.launch ? { launch: h.launch * KAINX.launch } : {}); }
    const hx = h.x != null ? h.x : d.x, hy = h.y != null ? h.y : d.y - 200 * d.size;
    if (d.zone && inZone(d, d.zone) && !h.isSuper) {
      // 🌐 kubah kawasan tahan serangan dari luar
      const z = d.zone, ex = z.x + Math.sign((a.x - z.x) || 1) * z.r, ey = clamp(hy, GROUND - zoneH(z, ex) - 40, GROUND - 20);
      z.hit = 0.25; sparks(ex, ey, '#ffe27a', 10, 380); ring(ex, ey, 'rgba(255,220,100,', 60);
      Sfx.play('block'); hitStop = Math.max(hitStop, 0.02);
      floatText(ex, ey - 30, '🌐', '#ffe27a', 26);
      a.lastHitOk = false;
      return 'block';
    }
    if (d.iceSh > 0 && !h.isSuper) {
      // ❄️ kubah ais serap pukulan
      d.iceSh -= dmg * d.defMult; d.iceHit = 0.15; d.vx = a.facing * (h.push || 100) * 0.25;
      sparks(hx, hy, '#dff8ff', 10, 380); ice(hx, hy, 3); ring(hx, hy, 'rgba(200,245,255,', 60);
      Sfx.play('block');
      hitStop = Math.max(hitStop, 0.03); shake += (h.shake || 4) * 0.35;
      floatText(hx, hy - 30, '❄️', '#bdf3ff', 26);
      a.lastHitOk = false;
      if (h.en != null) a.energy = Math.min(100, a.energy + h.en * 0.5 * a.enMult);
      if (d.iceSh <= 0) iceBreak(d, a);
      return 'block';
    }
    if (blocked) {
      dmg *= (h.blockMul != null ? h.blockMul : 0.15) * d.defMult;
      d.hp -= dmg; d.vx = a.facing * (h.push || 100) * 0.35; d.hpHold = 0.45;
      d.energy = Math.min(100, d.energy + 5 * d.enMult);
      Sfx.play('block');
      sparks(hx, hy, '#9ff3ff', 12, 420); ring(hx, hy, 'rgba(160,245,255,', 70);
      hitStop = Math.max(hitStop, 0.03); shake += (h.shake || 4) * 0.4;
      floatText(hx, hy - 30, '🛡️', '#9ff3ff', 26);
      a.lastHitOk = false;
    } else {
      dmg *= d.defMult;
      d.hp -= dmg; d.flash = 0.09; d.hpHold = 0.5;
      if (kx) {
        // KEPUM! letupan X merah jambu
        sparks(hx, hy, '#ff2a6d', 16, 620); ring(hx, hy, 'rgba(255,42,109,', 110); ring(hx, hy, 'rgba(255,255,255,', 60);
        parts.push({ t: 'xmark', x: hx, y: hy, life: 0.35, max: 0.35, s: a.state === 'upper' ? 1.5 : 1.1 });
        floatText(hx, hy - (a.state === 'upper' ? 130 : 50), a.state === 'upper' ? 'KEPUM!!' : 'KEPUM!', '#ff4f8b', a.state === 'upper' ? 40 : 30);
        Sfx.play('boom', 0.45);
      }
      if (h.grab) {
        setState(d, 'held', true); d.heldBy = a; d.throwDir = -a.facing; d.vx = 0; d.vz = 0; d.koA = 0;
      } else if (d.armor && !h.isSuper) {
        d.vx += a.facing * 40; sparks(hx, hy, '#ffffff', 6, 300);
      } else if (d.state === 'frozen') {
        ice(hx, hy, 4); d.vx += a.facing * 30;
      } else if (h.freeze) {
        setState(d, 'frozen', true); d.stun = h.freeze; d.vx = a.facing * 60; d.vz = Math.min(d.vz, 0);
        ice(hx, hy, 10); Sfx.play('freeze');
      } else if (h.slam && d.z > 0) {
        setState(d, 'air', true); d.slammed = true; d.vz = -1500; d.vx = a.facing * 60;
      } else if (h.launch || d.z > 0) {
        d.juggle = d.state === 'air' ? d.juggle + 1 : 0;
        const lv = (h.launch || 450) * Math.max(0.3, 1 - d.juggle * 0.2);
        setState(d, 'air', true);
        d.vz = Math.max(d.vz * 0.3, lv); if (d.z <= 0) d.z = 1;
        d.vx = a.facing * (h.push || 150);
        if (d.juggle >= 1 && a.isP) floatText(d.x, d.y - 320 * d.size, 'KOMBO UDARA!', '#7df9ff', 24);
      } else {
        setState(d, 'hurt', true); d.stun = h.stun || 0.4; d.vx = a.facing * (h.push || 150);
      }
      if (d.vehicle && (d.state === 'air' || d.state === 'held' || d.state === 'frozen')) {
        d.vehicle = false; sparks(d.x, d.y - 100 * d.size, '#ffffff', 12, 400); Sfx.play('transform');
      }
      a.combo = (a.comboT > 0 ? a.combo : 0) + 1; a.comboT = 1.0;
      Sfx.play(h.sfx || 'punch');
      sparks(hx, hy, '#ffd34d', h.name ? 18 : 11, h.name ? 650 : 540);
      parts.push({ t: 'flare', x: hx, y: hy, r: h.name || h.big ? 120 : 75, life: 0.2, max: 0.2, a: rnd(0, 6) });
      ring(hx, hy, 'rgba(255,255,255,', h.name || h.big ? 130 : 70);
      if (h.big) boom(hx, hy, 0.9);
      hitStop = Math.max(hitStop, h.stop || 0.05);
      shake += h.shake || 4;
      floatText(hx, hy - 24, Math.max(1, Math.round(dmg)), a.isP ? '#ffe14d' : '#ff7070', h.name || h.big ? 38 : 28);
      if (h.name) showBanner(h.name, a);
      if (a.combo >= 2) { floats = floats.filter(t => !t.combo || t.owner !== a); floats.push({ x: a.isP ? 150 : W - 150, y: 136, text: a.combo + ' KOMBO!', c: '#ff9f1c', size: 30 + Math.min(14, a.combo * 2), life: 1.1, max: 1.1, combo: true, owner: a }); }
      d.energy = Math.min(100, d.energy + dmg * 0.55 * d.enMult);
      a.lastHitOk = true;
    }
    if (h.en != null) a.energy = Math.min(100, a.energy + (h.en + dmg * 0.4) * a.enMult);
    if (!h.isSuper) {
      a.superE = Math.min(100, a.superE + (dmg * (blocked ? 0.3 : 0.6) + (h.name && !blocked ? 5 : 0)) * a.superMult);
      d.superE = Math.min(100, d.superE + dmg * 0.4 * d.superMult);
    }
    d.hp = Math.max(0, d.hp);
    if (d.hp <= 0) doKO(d);
    return blocked ? 'block' : 'hit';
  }

  // ───────────── Kuasa khas ─────────────
  function beamOrigin(f) {
    const pts = Robot.points(f);
    if (f.curPower === 'ais') return { x: pts.handF.x + f.facing * 8, y: pts.handF.y };
    return { x: (pts.handF.x + pts.handB.x) / 2 + f.facing * 10, y: (pts.handF.y + pts.handB.y) / 2 };
  }
  function powerUpdate(f, o, m, t, dt) {
    const id = f.curPower, at = t - m.wind;
    if (!o) return;
    if (id === 'gatling') {
      if (f.phaseA === 'act') {
        const want = Math.min(14, Math.floor(at / 0.07) + 1), pts = Robot.points(f);
        while (f.pwCount < want) {
          f.pwCount++;
          projs.push({ t: 'ball', x: pts.handF.x + f.facing * 16, y: pts.handF.y + rnd(-8, 8), vx: f.facing * 1100, r: 9, c: f.d.glow, dmg: 2, push: 40, stun: 0.25, owner: f, tgt: o, life: 1.5 });
          sparks(pts.handF.x + f.facing * 14, pts.handF.y, '#ffffff', 3, 250);
          Sfx.play('shoot', 0.5); shake = Math.max(shake, 2);
        }
      }
      return;
    }
    if (id === 'tornado') {
      if (f.phaseA === 'act' && f.pwCount === 0) {
        f.pwCount = 1;
        projs.push({ t: 'tornado', x: f.x + f.facing * 120 * f.size, dir: f.facing, owner: f, tgt: o, life: 2.2, hitT: 0, hits: 0, spin: 0 });
        Sfx.play('swoosh');
      }
      return;
    }
    if (id === 'magnet') {
      if (f.phaseA === 'act') {
        const dist = Math.abs(o.x - f.x), inFront = (o.x - f.x) * f.facing > 0;
        f.magBeam = at < 0.6;
        if (at < 0.55 && inFront && dist < 760 && o.state !== 'ko' && o.invuln <= 0 && !(o.iceSh > 0) && !inZone(o, o.zone)) {
          if (dist > 150) o.x -= f.facing * Math.min(dist - 150, 720 * dt);
          if (o.state !== 'air' && o.state !== 'hurt') { setState(o, 'hurt', true); o.stun = 0.3; }
          if (o.state === 'hurt') o.stun = Math.max(o.stun, o.stateT + 0.2);
          if (Math.random() < 0.5) Sfx.play('tick');
        }
        if (at >= 0.55 && !f.hitDone) {
          f.hitDone = true; f.magBeam = false;
          if (inFront && dist < 320) applyHit(f, o, { dmg: 24, push: 500, launch: 750, blockMul: 0.35, shake: 16, x: o.x - f.facing * 30, y: o.y - 190 * o.size, sfx: 'superHit', stop: 0.12, big: true });
        }
      } else f.magBeam = false;
      return;
    }
    if (id === 'api') {
      dark = Math.max(dark, 0.45);
      if (f.phaseA === 'wind') { if (Math.random() < 0.9) fistFire(f, 2); return; }
      if (f.phaseA === 'act') {
        const want = Math.min(3, Math.floor(at / 0.3) + 1);
        while (f.pwCount < want) {
          f.pwCount++;
          const last = f.pwCount === 3;
          projs.push({ t: 'firecol', x: clamp(o.x + o.vx * 0.15, LEFT + 40, RIGHT - 40), delay: 0.3, owner: f, tgt: o, fired: false, life: 0.6, max: 0.6, dmg: last ? 10 : 6, launch: last ? 820 : 520, name: last ? 'TIANG API!' : null });
          Sfx.play('whoosh');
        }
        if (at >= 1.0 && !f.hitDone) {
          f.hitDone = true;
          const pts = Robot.points(f);
          projs.push({ t: 'ball', fire: true, x: pts.handF.x + f.facing * 20, y: pts.handF.y, vx: f.facing * 760, r: 36 * f.size, c: '#ff5a1a', dmg: 8, push: 380, stun: 0.5, owner: f, tgt: o, life: 1.6, name: 'BOLA API GERGASI!' });
          flames(pts.handF.x, pts.handF.y, 16, 1.4); Sfx.play('boom');
        } else if (!f.hitDone) fistFire(f, 2);
      }
      return;
    }
    if (id === 'mega') {
      f.megaK = f.phaseA === 'wind' ? 1 + Math.min(1, t / m.wind) * 1.6 : f.phaseA === 'act' ? 2.6 : Math.max(1, 2.6 - (t - m.wind - m.act) * 6);
      const pts = Robot.points(f);
      if (f.phaseA === 'wind' && Math.random() < 0.6) { const a = rnd(0, Math.PI * 2), dd = rnd(60, 110); parts.push({ t: 'spark', x: pts.handF.x + Math.cos(a) * dd, y: pts.handF.y + Math.sin(a) * dd, vx: -Math.cos(a) * dd * 4, vy: -Math.sin(a) * dd * 4, life: 0.2, max: 0.4, c: f.d.glow, w: 3 }); }
      if (f.phaseA === 'act') {
        const dist = (o.x - f.x) * f.facing;
        if (at < 0.12 && dist > 230 * f.size) { f.x += f.facing * 1500 * dt; f.thrust = 1; }
        if (!f.pwFired && at >= 0.12) {
          f.pwFired = true;
          const fx = pts.handF.x + f.facing * 40 * f.size, fy = pts.handF.y;
          megaShock(fx, fy, 1); Sfx.play('boom'); shake = Math.max(shake, 14);
          const dx = (o.x - f.x) * f.facing;
          if (dx > -20 && dx < 300 * f.size && o.z < 260) {
            applyHit(f, o, { dmg: 22, push: 700, launch: 520, blockMul: 0.35, shake: 16, x: o.x - f.facing * 40 * o.size, y: o.y - 200 * o.size, sfx: 'kick', stop: 0.12, big: true, name: 'TUMBUKAN BESAR!' });
          } else {
            projs.push({ t: 'megawave', x: fx, y: GROUND - 120 * f.size, vx: f.facing * 950, owner: f, tgt: o, life: 0.7, r: 60 * f.size, F: f.facing });
          }
        }
      }
      return;
    }
    if (id === 'boostspike') {
      // 🔺 BOOST SPIKE: boost meluru, kemudian 3 spike merah (sederhana) — HOI! HOI! HOI!
      if (f.phaseA === 'wind') { if (Math.random() < 0.7) flames(f.x - f.facing * 50 * f.size, f.y - 210 * f.size, 1, 0.6, 80); return; }
      if (f.phaseA === 'act') {
        const dist = (o.x - f.x) * f.facing;
        if (at < 0.25 && dist > 260 * f.size) { f.x += f.facing * 1300 * dt; f.thrust = 1; if (Math.random() < 0.8) dust(f.x - f.facing * 40, GROUND, 1, 0.8); }
        const want = Math.min(3, Math.floor(at / 0.18) + 1);
        while (f.pwCount < want) {
          const i = f.pwCount++, last = i === 2;
          projs.push({ t: 'rspike', x: clamp(o.x + o.vx * 0.15, LEFT + 40, RIGHT - 40), delay: 0.22, h: last ? 235 : 170, w: last ? 82 : 62, owner: f, tgt: o, fired: false, life: 0.5, max: 0.5, dmg: last ? 10 : 6, launch: last ? 820 : 480, name: last ? 'BOOST SPIKE!' : null, hoi: true });
        }
      }
      return;
    }
    if (id === 'apiais') {
      const pts = Robot.points(f);
      if (f.phaseA === 'wind') {
        if (Math.random() < 0.8) flames(pts.handF.x, pts.handF.y, 1, 0.7 * f.size, 60);
        if (Math.random() < 0.8) frost(pts.handB.x, pts.handB.y, 1);
        return;
      }
      if (f.phaseA === 'act') {
        const want = Math.min(6, Math.floor(at / 0.13) + 1);
        while (f.pwCount < want) {
          const i = f.pwCount++, fire = i % 2 === 0, hand = fire ? pts.handF : pts.handB;
          if (i === 5) {
            // ❄️ bola terakhir: BOLA AIS PALING BESAR
            shootEball(f, o, hand.x + f.facing * 40, hand.y - 10, 'ice', 6, 'BOLA AIS GERGASI!', 720, 1.0);
            const b = projs[projs.length - 1]; b.r *= 2.3; shake = Math.max(shake, 8);
          } else shootEball(f, o, hand.x + f.facing * 20, hand.y + rnd(-10, 10), fire ? 'fire' : 'ice', fire ? 4.5 : 3, i === 0 ? 'BOLA API 1000!' : i === 1 ? 'BOLA AIS 1000!' : null, 880, 0.6);
        }
      }
      return;
    }
    if (id === 'zombie') {
      // 🧟 TANGAN ZOMBIE: 3 tangan robot muncul dari tanah di bawah musuh
      if (f.phaseA === 'act') {
        const times = [0.05, 0.32, 0.6];
        while (f.pwCount < times.length && at >= times[f.pwCount]) {
          const i = f.pwCount++, last = i === 2;
          projs.push({ t: 'zhand', x: clamp(o.x + rnd(-20, 20), LEFT, RIGHT), age: 0, life: 0.85, big: last, dmg: last ? 9 : 6, owner: f, tgt: o, hit: false, name: i === 0 ? 'TANGAN ZOMBIE!' : last ? 'TANGKAPAN ZOMBIE!' : null });
          Sfx.play('step'); shake = Math.max(shake, 5);
        }
      }
      return;
    }
    if (id === 'belalai') {
      // 🐘 SEMBURAN BELALAI: pancutan air dari belalai
      const pts = Robot.points(f), tx = pts.head.x + f.facing * 58 * f.size, ty = pts.head.y + 58 * f.size;
      if (f.phaseA === 'wind') { if (Math.random() < 0.6) parts.push({ t: 'spark', x: tx, y: ty, vx: rnd(-50, 50), vy: -rnd(80, 200), life: 0.3, max: 0.3, c: '#9fe3ff', w: 3 }); return; }
      if (f.phaseA === 'act') {
        const want = Math.min(13, Math.floor(at / 0.055) + 1);
        while (f.pwCount < want) {
          const i = f.pwCount++, last = i === 12;
          shootWater(f, o, tx, ty + rnd(-6, 6), last ? 6 : 1.5, last, i === 0 ? 'SEMBURAN BELALAI!' : last ? 'PANCUTAN GERGASI!' : null);
          if (i % 3 === 0) Sfx.play('whoosh', 0.5);
        }
        shake = Math.max(shake, 2);
      }
      return;
    }
    if (id === 'gerudi') {
      // ⛏️ GERUDI BAWAH TANAH: masuk ke dalam tanah, gerak ke bawah musuh, kemudian keluar & gerudi ke atas
      if (f.phaseA !== 'act') return;
      if (at < 0.5) {
        if (!f.burrow) { f.burrow = true; dust(f.x, GROUND, 18, 1.6); Sfx.play('kick'); floatText(clamp(f.x, 140, W - 140), GROUND - 160, 'VRRRM!', '#ffd27a', 28); }
        f.invuln = Math.max(f.invuln, 0.1);
        const dx = o.x - f.x; if (Math.abs(dx) > 10) f.x += Math.sign(dx) * Math.min(Math.abs(dx), 1100 * dt);
        if (Math.random() < 0.8) parts.push({ t: 'debris', x: f.x + rnd(-30, 30), y: GROUND - 4, vx: rnd(-120, 120), vy: rnd(-320, -120), a: rnd(0, 6), va: rnd(-10, 10), s: rnd(5, 10), life: 0.7, max: 0.7, c: '#7a6a58' });
      } else {
        if (f.burrow) {
          f.burrow = false; f.vz = 760; shake += 12; dust(f.x, GROUND, 24, 2); Sfx.play('explode');
          for (let j = 0; j < 12; j++) parts.push({ t: 'debris', x: f.x + rnd(-40, 40), y: GROUND - 10, vx: rnd(-300, 300), vy: rnd(-800, -400), a: rnd(0, 6), va: rnd(-12, 12), s: rnd(8, 15), life: 1.2, max: 1.2, c: '#7a6a58' });
        }
        const times = [0.5, 0.6, 0.7, 0.82];
        while (f.hits < times.length && at >= times[f.hits]) {
          const last = f.hits === times.length - 1;
          f.hits++;
          const hx = o.x, hy = o.y - 160 * o.size;
          if (Math.abs(o.x - f.x) < 70 * (o.size + f.size) + 40 && o.z < 300) {
            sparks(hx, hy, '#ffd27a', last ? 22 : 9, 560);
            applyHit(f, o, last
              ? { dmg: 12, push: 140, launch: 900, unblockable: true, shake: 12, x: hx, y: hy, sfx: 'boom', stop: 0.1, big: true, name: 'GERUDI BAWAH TANAH!' }
              : { dmg: 4, push: 0, stun: 0.45, unblockable: true, shake: 5, x: hx, y: hy, sfx: 'punch', stop: 0.03 });
          }
        }
      }
      return;
    }
    if (id === 'cakar') {
      // 🐯 CAKAR HARIMAU: meluru & 3 cakaran
      if (f.phaseA === 'act') {
        const dist = Math.abs(o.x - f.x);
        if (at < 0.2 && dist > 170 * f.size) { f.x += f.facing * 1500 * dt; f.thrust = 1; if (Math.random() < 0.7) dust(f.x - f.facing * 40, GROUND, 1, 0.7); }
        const times = [0.2, 0.36, 0.55];
        while (f.hits < times.length && at >= times[f.hits]) {
          const last = f.hits === times.length - 1;
          f.hits++;
          arc(f, last ? 'big' : f.hits % 2 ? 'down' : 'up'); Sfx.play('slash');
          const dx = (o.x - f.x) * f.facing, hx = o.x - f.facing * 30 * o.size, hy = o.y - 200 * o.size;
          if (dx > -20 && dx < 250 * f.size && o.z < 300) {
            clawMarks(hx, hy, f.facing, last ? 1.5 : 1.1, last ? '#ffb347' : '#ffd27a');
            applyHit(f, o, last
              ? { dmg: 11, push: 320, launch: 760, blockMul: 0.3, shake: 10, x: hx, y: hy, sfx: 'kick', stop: 0.1, big: true, name: 'CAKAR HARIMAU!' }
              : { dmg: 6, push: 70, stun: 0.4, blockMul: 0.3, shake: 4, x: hx, y: hy, sfx: 'punch', stop: 0.04 });
          }
        }
      }
      return;
    }
    if (id === 'madu') {
      // 🍯 BOLA MADU: 3 periuk madu, yang terakhir paling besar
      if (f.phaseA === 'act') {
        const want = Math.min(3, Math.floor(at / 0.2) + 1), pts = Robot.points(f);
        while (f.pwCount < want) {
          const i = f.pwCount++, last = i === 2;
          shootHoney(f, o, pts.handF.x, pts.handF.y - 10, last ? 10 : 6, i === 0 ? 'BOLA MADU!' : last ? 'PERIUK MADU GERGASI!' : null, last ? 1.7 : 1);
        }
      }
      return;
    }
    if (id === 'lompat') {
      // 🦘 LOMPATAN KANGGARU: 3 lompatan BOING, kemudian tendangan berkembar
      if (f.phaseA !== 'act') return;
      const HOP = 0.36;
      if (at < HOP * 3) {
        const k = Math.floor(at / HOP), u = (at - k * HOP) / HOP;
        f.z = Math.sin(u * Math.PI) * (150 + k * 30); f.vz = 0;
        const tx = o.x - f.facing * 190 * o.size, dx = tx - f.x;
        if (dx * f.facing > 0) f.x += f.facing * Math.min(Math.abs(dx), 900 * dt);
        while (f.pwCount < k) { f.pwCount++; hopLand(f, o); }
      } else {
        while (f.pwCount < 3) { f.pwCount++; hopLand(f, o); }
        f.z = 0; f.vz = 0;
        if (!f.hitDone && at >= HOP * 3 + 0.06) {
          f.hitDone = true; arc(f, 'kick'); Sfx.play('swoosh');
          const dx = (o.x - f.x) * f.facing, hx = o.x - f.facing * 30 * o.size, hy = o.y - 170 * o.size;
          if (dx > -20 && dx < 280 * f.size && o.z < 280) {
            applyHit(f, o, { dmg: 12, push: 520, launch: 820, blockMul: 0.3, shake: 12, x: hx, y: hy, sfx: 'kick', stop: 0.1, big: true, name: 'TENDANGAN BERKEMBAR!' });
            ring(hx, hy, 'rgba(255,230,100,', 140);
          }
        }
      }
      return;
    }
    if (id === 'jelly') {
      if (f.phaseA === 'act') {
        const want = Math.min(5, Math.floor(at / 0.12) + 1), pts = Robot.points(f);
        while (f.pwCount < want) { shootJelly(f, o, pts.handF.x, pts.handF.y - 10, 5, null, f.pwCount); f.pwCount++; }
      }
      return;
    }
    if (id === 'cakera') {
      if (f.phaseA === 'act' && f.pwCount === 0) {
        f.pwCount = 1;
        const pts = Robot.points(f);
        [-0.38, -0.19, 0, 0.19, 0.38].forEach((a, i) => projs.push({ t: 'saw', x: pts.handF.x, y: pts.handF.y, vx: f.facing * rnd(620, 780), vy: a * 900, age: -i * 0.04, outT: 0.5, spin: 0, dmg: 3, r: 18, owner: f, tgt: o, life: 3 }));
        Sfx.play('slash'); Sfx.play('saber');
      }
      return;
    }
    if (id === 'kosmik') {
      dark = Math.max(dark, f.phaseA === 'wind' ? 0.8 * t / m.wind : 0.8);
      if (f.phaseA === 'wind') {
        const lit = Math.min(6, Math.floor(t / (m.wind / 6.5)));
        while (f.pwCount < lit) { Sfx.play('core' + f.pwCount); f.pwCount++; }
        f.coreLit = f.pwCount; f.coreGlow = t / m.wind;
      } else if (f.phaseA === 'act') {
        f.coreLit = 6; f.coreGlow = 1;
        const times = [0, 0.13, 0.26, 0.39, 0.52, 0.65];
        while (f.hits < 6 && at >= times[f.hits]) coreStrike(f, o, f.hits++);
        if (f.hits === 6 && at >= 0.9 && !f.hitDone) { f.hitDone = true; cosmicPunch(f, o); }
      }
      return;
    }
    if (id === 'laser' || id === 'ais') {
      if (f.phaseA === 'act' && !f.hitDone && at < 0.14) {
        const dx = (o.x - f.x) * f.facing;
        if (dx > 0 && o.z < 320) {
          const org = beamOrigin(f);
          const r = applyHit(f, o, id === 'laser'
            ? { dmg: 28, push: 520, launch: 600, blockMul: 0.35, shake: 14, x: o.x - f.facing * 30 * o.size, y: org.y, sfx: 'boom', stop: 0.14, big: true }
            : { dmg: 10, freeze: 2.1, blockMul: 0.3, shake: 6, x: o.x - f.facing * 30 * o.size, y: org.y, sfx: 'punch', stop: 0.08 });
          if (r) f.hitDone = true;
        }
      }
    } else if (id === 'roket') {
      if (f.phaseA === 'act') {
        const want = Math.min(6, Math.floor(at / 0.09) + 1);
        while (f.pwCount < want) {
          f.pwCount++;
          const side = f.pwCount % 2 ? 1 : -1;
          projs.push({
            t: 'missile', x: f.x - f.facing * 40 * f.size + side * 14, y: f.y - 285 * f.size,
            vx: -f.facing * rnd(60, 220), vy: -rnd(480, 680), age: 0, life: 3, owner: f, tgt: o, smokeT: 0
          });
          Sfx.play('missile');
        }
      }
    } else if (id === 'gempa') {
      if (f.phaseA === 'wind' && t > 0.28 && f.vz < 200) f.vz = Math.min(f.vz, -1900);
    } else if (id === 'pedang') {
      if (f.phaseA === 'act') {
        const dist = Math.abs(o.x - f.x);
        if (at < 0.22 && dist > 165) { f.x += f.facing * 1300 * dt; f.thrust = 1; }
        const times = [0.22, 0.4, 0.58, 0.76, 0.98];
        while (f.hits < times.length && at >= times[f.hits]) {
          const last = f.hits === times.length - 1;
          f.hits++;
          arc(f, last ? 'big' : f.hits % 2 ? 'down' : 'up');
          Sfx.play('slash');
          const dx = (o.x - f.x) * f.facing;
          if (dx > -20 && dx < 260 * f.size && o.z < 300) {
            applyHit(f, o, last
              ? { dmg: 12, push: 300, launch: 750, blockMul: 0.3, shake: 10, x: o.x - f.facing * 40 * o.size, y: o.y - 210 * o.size, sfx: 'kick', stop: 0.1, big: true }
              : { dmg: 6, push: 60, stun: 0.35, blockMul: 0.3, shake: 4, x: o.x - f.facing * 40 * o.size, y: o.y - 200 * o.size, sfx: 'punch', stop: 0.04 });
          }
        }
      }
    } else if (id === 'petir') {
      dark = Math.max(dark, f.phaseA === 'wind' ? t / m.wind : 1);
      if (f.phaseA === 'act') {
        const want = Math.min(3, Math.floor(at / 0.42) + 1);
        while (f.pwCount < want) {
          f.pwCount++;
          const pts = [];
          projs.push({ t: 'strike', x: clamp(o.x + o.vx * 0.15, LEFT + 40, RIGHT - 40), delay: 0.38, owner: f, tgt: o, fired: false, life: 0.25, last: f.pwCount === 3, pts });
          Sfx.play('tick');
        }
      }
    }
  }

  function coreStrike(f, o, i) {
    const C = CORES[i], pts = Robot.points(f);
    const sx = pts.handF.x, sy = pts.handF.y, tx = o.x - f.facing * 20 * o.size, ty = o.y - rnd(120, 260) * o.size;
    parts.push({ t: 'zap', x: sx, y: sy, x2: tx, y2: ty, c: C.c, life: 0.25, max: 0.25 });
    Sfx.play('core' + i);
    if (i === 0) sparks(tx, ty, C.c, 10, 400);
    else if (i === 1) boom(tx, ty, 0.45);
    else if (i === 2) { for (let j = 0; j < 6; j++) parts.push({ t: 'debris', x: tx, y: ty, vx: rnd(-250, 250), vy: rnd(-450, -150), a: rnd(0, 6), va: rnd(-10, 10), s: rnd(6, 12), life: 1, max: 1, c: '#7a5040' }); }
    else if (i === 3) parts.push({ t: 'slash', x: tx, y: ty, a: rnd(-0.8, 0.8), life: 0.35, max: 0.35, c: C.c });
    else if (i === 4) sparks(tx, ty, '#fff7a8', 14, 500);
    else ice(tx, ty, 8);
    applyHit(f, o, { dmg: 3.5, push: 50, stun: 0.4, blockMul: 0.3, shake: 4, x: tx, y: ty, sfx: 'punch', stop: 0.02, en: 0, noScale: true });
  }
  function cosmicPunch(f, o) {
    const pts = Robot.points(f), hx = o.x - f.facing * 30 * o.size, hy = o.y - 190 * o.size;
    parts.push({ t: 'zap', x: pts.handF.x, y: pts.handF.y, x2: hx, y2: hy, c: '#ffffff', big: true, life: 0.35, max: 0.35 });
    CORES.forEach((C, i) => parts.push({ t: 'ring', x: hx, y: hy, r: 10, R: 120 + i * 40, life: 0.55, max: 0.55, c: `rgba(${rgbOf(C.c)},` }));
    boom(hx, hy, 1.3); flash = Math.max(flash, 0.7);
    applyHit(f, o, { dmg: 14, push: 400, launch: 900, blockMul: 0.4, shake: 22, x: hx, y: hy, sfx: 'superHit', stop: 0.16, big: true, name: '🧤 TINJU KOSMIK!', noScale: true });
  }

  function updateProjs(dt) {
    // 🌐 peluru musuh hancur bila masuk kubah kawasan
    for (const p of projs) {
      const tg = p.tgt, z = tg && tg.zone;
      if (!z || p.x == null || !inZone(tg, z) || Math.abs(p.x - z.x) > z.r - 6) continue;
      if (p.y != null && p.y < GROUND - zoneH(z, p.x) - 10) continue;
      p.life = 0; z.hit = 0.25;
      const py = p.y != null ? p.y : GROUND - 120;
      sparks(p.x, py, '#ffe27a', 10, 400); ring(p.x, py, 'rgba(255,220,100,', 70); Sfx.play('block', 0.7);
    }
    projs = projs.filter(p => p.life > 0);
    for (const p of projs) {
      if (p.t === 'grenade') {
        p.vy += 1500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.age += dt;
        if (p.y > GROUND - 8) { p.y = GROUND - 8; p.vy *= -0.45; p.vx *= 0.6; if (Math.abs(p.vy) > 80) Sfx.play('step', 0.3); }
        const tg = p.tgt, hitBody = tg.state !== 'ko' && Math.abs(p.x - tg.x) < 55 * tg.size && p.y > bodyTop(tg) && p.y < tg.y;
        if (hitBody || p.age > 1.1) {
          boom(p.x, p.y, 0.9); Sfx.play('boom', 0.8); shake += 6; p.life = 0;
          if (hitBody || (Math.abs(tg.x - p.x) < 110 * tg.size && tg.z < 120)) applyHit(p.owner, tg, { dmg: p.dmg, push: 200, launch: 450, blockMul: 0.3, shake: 8, x: p.x, y: p.y, sfx: 'boom', stop: 0.06, en: 4, name: p.name });
        }
        continue;
      }
      if (p.t === 'saw') {
        p.age += dt; p.spin += dt * 30; p.life -= dt;
        if (p.age < 0) continue;
        if (!p.back && p.age > p.outT) p.back = true;
        if (p.back) {
          const ow = p.owner, dx = ow.x - p.x, dy = ow.y - 200 * ow.size - p.y, dist = Math.hypot(dx, dy) || 1, k2 = Math.min(1, dt * 6);
          p.vx += (dx / dist * 950 - p.vx) * k2; p.vy += (dy / dist * 950 - p.vy) * k2;
          if (dist < 50 || p.age > 3) p.life = 0;
        } else { p.vx *= Math.exp(-dt * 1.4); p.vy *= Math.exp(-dt * 2.5); }
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.x < -60 || p.x > W + 60) p.back = true;
        const tg = p.tgt, key = p.back ? 'hb' : 'ho';
        if (!p[key] && tg.state !== 'ko' && Math.abs(p.x - tg.x) < 55 * tg.size && p.y > bodyTop(tg) && p.y < tg.y + 5) {
          if (applyHit(p.owner, tg, { dmg: p.dmg, push: 80, stun: 0.35, blockMul: 0.25, shake: 4, x: p.x, y: p.y, sfx: 'slash', stop: 0.03, en: 3, name: p.name })) { p[key] = true; sparks(p.x, p.y, '#e0e6f0', 8, 350); }
        }
        continue;
      }
      if (p.t === 'shell') {
        p.x += p.vx * dt; p.life -= dt;
        if (Math.random() < 0.8) parts.push({ t: 'smoke', x: p.x, y: p.y, vx: 0, vy: -10, r: 6, life: 0.35, max: 0.6, c: '200,200,210' });
        const tg = p.tgt;
        if (tg.state !== 'ko' && Math.abs(p.x - tg.x) < 60 * tg.size && p.y > bodyTop(tg) - 40 && p.y < tg.y + 5) {
          if (applyHit(p.owner, tg, { dmg: p.dmg, push: 300, launch: 450, blockMul: 0.3, shake: 10, x: p.x, y: p.y, sfx: 'boom', stop: 0.08, big: true, en: 4, name: p.name })) { boom(p.x, p.y, 0.9); p.life = 0; }
        }
        if (p.x < -80 || p.x > W + 80) p.life = 0;
        continue;
      }
      if (p.t === 'bomb') {
        p.vy += 1400 * dt; p.life -= dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        const tg = p.tgt, hitBody = tg.state !== 'ko' && Math.abs(p.x - tg.x) < 60 * tg.size && p.y > bodyTop(tg) && p.y < tg.y;
        if (hitBody || p.y > GROUND - 6) {
          boom(p.x, Math.min(p.y, GROUND - 8), 0.7); Sfx.play('boom', 0.7); shake += 5; p.life = 0;
          if (hitBody || (Math.abs(tg.x - p.x) < 95 * tg.size && tg.z < 80)) applyHit(p.owner, tg, { dmg: 6, push: 70, stun: 0.4, blockMul: 0.4, shake: 6, x: p.x, y: Math.min(p.y, GROUND - 60), sfx: 'boom', stop: 0.04, en: 3, name: p.name });
        }
        continue;
      }
      if (p.t === 'tornado') {
        p.x += p.dir * (p.caught ? 50 : 270) * dt; p.life -= dt; p.spin += dt * 12; p.hitT -= dt;
        if (p.caught && p.tgt.state === 'air') { p.tgt.x += (p.x - p.tgt.x) * Math.min(1, dt * 6); p.tgt.vx *= 0.5; }
        if (Math.random() < 0.7) parts.push({ t: 'debris', x: p.x + rnd(-40, 40), y: GROUND - rnd(0, 60), vx: rnd(-60, 60), vy: rnd(-500, -200), a: rnd(0, 6), va: rnd(-14, 14), s: rnd(4, 8), life: 0.7, max: 0.7, c: '#8a9aa8' });
        const tg = p.tgt, near = tg.state !== 'ko' && Math.abs(p.x - tg.x) < 75 * tg.size && tg.z < 420;
        if (near && p.hitT <= 0 && p.hits < 8 && tg.invuln <= 0) {
          p.hitT = 0.16; p.hits++; p.caught = true;
          applyHit(p.owner, tg, { dmg: 2.5, push: 20, launch: 420, blockMul: 0.3, shake: 3, x: tg.x, y: tg.y - 150 * tg.size, sfx: 'punch', stop: 0.02, en: 2, noScale: true });
          tg.juggle = 0; tg.x += (p.x - tg.x) * 0.3;
        }
        if ((p.life <= 0 || p.hits >= 8) && !p.done) {
          p.done = true; p.life = 0;
          if (near) applyHit(p.owner, tg, { dmg: 6, push: 300 * p.dir * p.owner.facing, launch: 800, blockMul: 0.3, shake: 10, x: tg.x, y: tg.y - 150 * tg.size, sfx: 'boom', stop: 0.08, big: true, noScale: true, name: '🌪️ PUTING BELIUNG!' });
        }
        if (p.x < LEFT - 60 || p.x > RIGHT + 60) p.life = 0;
        continue;
      }
      if (p.t === 'missile') {
        const tg = p.tgt, tx = tg.x, ty = tg.y - 180 * tg.size;
        p.age += dt; p.life -= dt;
        if (p.age > 0.22) {
          const dx = tx - p.x, dy = ty - p.y, dist = Math.hypot(dx, dy) || 1;
          const sp = Math.min(780, 320 + p.age * 900), s = Math.min(1, dt * 5);
          p.vx += (dx / dist * sp - p.vx) * s; p.vy += (dy / dist * sp - p.vy) * s;
        } else p.vy += 900 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.smokeT -= dt;
        if (p.smokeT <= 0) { p.smokeT = 0.025; parts.push({ t: 'smoke', x: p.x, y: p.y, vx: 0, vy: -10, r: 5, life: 0.45, max: 0.6, c: '210,210,220' }); }
        const inside = Math.abs(p.x - tg.x) < 48 * tg.size && p.y > bodyTop(tg) && p.y < tg.y + 5;
        if (inside && tg.state !== 'ko') {
          applyHit(p.owner, tg, { dmg: p.dmg || 6, push: 90, stun: 0.28, blockMul: 0.3, shake: 5, x: p.x, y: p.y, sfx: 'boom', stop: 0.03, en: 2 });
          boom(p.x, p.y, 0.45); p.life = 0;
        } else if (p.y > GROUND - 4) { boom(p.x, GROUND - 6, 0.4); Sfx.play('boom', 0.4); p.life = 0; }
      } else if (p.t === 'eball') {
        p.x += p.vx * dt; p.life -= dt; p.a += dt * 8;
        if (p.el === 'fire') flames(p.x - Math.sign(p.vx) * p.r * 0.5, p.y, 2, p.r / 22, 40);
        else if (Math.random() < 0.9) parts.push({ t: 'spark', x: p.x - Math.sign(p.vx) * p.r * 0.6, y: p.y + rnd(-8, 8), vx: -p.vx * 0.15, vy: rnd(-60, 60), life: 0.3, max: 0.3, c: '#bff6ff', w: 3 });
        const tg = p.tgt;
        if (tg.state !== 'ko' && Math.abs(p.x - tg.x) < 50 * tg.size + Math.max(0, p.r - 30) && p.y + p.r * 0.5 > bodyTop(tg) && p.y < tg.y + 5) {
          const fire = p.el === 'fire';
          const r = applyHit(p.owner, tg, { dmg: p.dmg, push: fire ? 240 : 120, stun: 0.45, blockMul: 0.2, freeze: p.freeze || 0, shake: 6, x: p.x, y: p.y, sfx: fire ? 'boom' : 'shatter', stop: 0.05, en: 4, name: p.name });
          if (r) {
            p.life = 0;
            if (fire) { flames(p.x, p.y, 10, 1.1, 180); boom(p.x, p.y, 0.5); } else { ice(p.x, p.y, 7); sparks(p.x, p.y, '#dff8ff', 12, 420); }
            ring(p.x, p.y, fire ? 'rgba(255,160,60,' : 'rgba(190,245,255,', 80);
          }
        }
        if (p.x < -80 || p.x > W + 80) p.life = 0;
      } else if (p.t === 'ball' || p.t === 'wave' || p.t === 'shard') {
        p.x += p.vx * dt; p.life -= dt;
        if (Math.random() < 0.8) parts.push({ t: 'spark', x: p.x - Math.sign(p.vx) * 10, y: p.y + rnd(-6, 6), vx: -p.vx * 0.2, vy: rnd(-40, 40), life: 0.25, max: 0.3, c: p.c, w: 3 });
        if (p.fire) flames(p.x - Math.sign(p.vx) * p.r * 0.5, p.y, 2, p.r / 22, 40);
        const tg = p.tgt;
        if (tg.state !== 'ko' && Math.abs(p.x - tg.x) < 50 * tg.size && p.y > bodyTop(tg) && p.y < tg.y + 5) {
          const r = applyHit(p.owner, tg, { dmg: p.dmg, push: p.push || 220, stun: p.stun || 0.45, blockMul: 0.2, freeze: p.freeze, shake: 6, x: p.x, y: p.y, sfx: p.t === 'shard' ? 'shatter' : 'boom', stop: 0.05, en: 4, name: p.name });
          if (r) { p.life = 0; sparks(p.x, p.y, p.c, 14, 450); ring(p.x, p.y, 'rgba(255,255,255,', 80); if (p.t === 'shard') ice(p.x, p.y, 6); }
        }
        if (p.x < -80 || p.x > W + 80) p.life = 0;
      } else if (p.t === 'megawave') {
        p.life -= dt; p.x += p.vx * dt;
        const tg = p.tgt;
        if (Math.random() < 0.5) dust(p.x, GROUND, 1, 1);
        if (tg.state !== 'ko' && !(tg.invuln > 0) && Math.abs(p.x - tg.x) < 60 * tg.size && tg.z < 160) {
          p.life = 0;
          applyHit(p.owner, tg, { dmg: 10, push: 460, launch: 320, blockMul: 0.3, shake: 9, x: p.x, y: tg.y - 180 * tg.size, sfx: 'kick', stop: 0.06 });
          megaShock(p.x, tg.y - 180 * tg.size, 0.6);
        } else if (p.x < LEFT - 60 || p.x > RIGHT + 60) p.life = 0;
      } else if (p.t === 'jelly') {
        p.life -= dt; p.a += dt * 6;
        const tg = p.tgt;
        if (p.ph === 'up') {
          p.x += p.vx * dt; p.y += p.vy * dt;
          // tembak ke atas: kena musuh yang melompat di atas kepala
          if (tg.state !== 'ko' && !(tg.invuln > 0) && tg.z > 40 && Math.abs(p.x - tg.x) < 50 * tg.size && p.y > bodyTop(tg) && p.y < tg.y - 20) jellyHit(p, tg);
          else if (p.y < -70) { p.ph = 'wait'; p.wt = p.wait; }
        } else if (p.ph === 'wait') {
          p.wt -= dt;
          if (p.wt <= 0) { p.ph = 'down'; p.x = clamp(tg.x + tg.vx * 0.25 + rnd(-35, 35), LEFT, RIGHT); p.y = -60; p.vy = 420; }
        } else {
          p.vy = Math.min(p.vy + 900 * dt, 950); p.y += p.vy * dt; p.x += Math.sin(p.a) * 30 * dt;
          if (tg.state !== 'ko' && !(tg.invuln > 0) && Math.abs(p.x - tg.x) < 52 * tg.size && p.y > bodyTop(tg) && p.y < tg.y + 5) jellyHit(p, tg);
          else if (p.y > GROUND - 8) { p.life = 0; sparks(p.x, GROUND - 8, p.col, 8, 300); ring(p.x, GROUND - 8, 'rgba(255,255,255,', 50); Sfx.play('zap', 0.35); }
        }
      } else if (p.t === 'zhand') {
        p.age += dt; p.life -= dt;
        if (p.age < 0.15 && Math.random() < 0.8) parts.push({ t: 'debris', x: p.x + rnd(-40, 40), y: GROUND - 4, vx: rnd(-160, 160), vy: rnd(-420, -160), a: rnd(0, 6), va: rnd(-10, 10), s: rnd(5, 10), life: 0.7, max: 0.7, c: '#6b5a48' });
        const tg = p.tgt;
        if (!p.hit && p.age > 0.1 && tg.state !== 'ko') {
          p.hit = true;
          if (Math.abs(tg.x - p.x) < 85 * tg.size && tg.z < 140) {
            applyHit(p.owner, tg, p.big
              ? { dmg: p.dmg, push: 120, launch: 760, blockMul: 0.3, shake: 10, x: p.x, y: GROUND - 120, sfx: 'kick', stop: 0.08, big: true, en: 4, name: p.name }
              : { dmg: p.dmg, push: 60, stun: 0.55, blockMul: 0.3, shake: 6, x: p.x, y: GROUND - 90, sfx: 'punch', stop: 0.05, en: 3, name: p.name });
            sparks(p.x, GROUND - 100, '#b6ff3a', 10, 360);
          }
        }
      } else if (p.t === 'water') {
        p.vy += 260 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
        if (Math.random() < 0.7) parts.push({ t: 'spark', x: p.x - Math.sign(p.vx) * p.r, y: p.y + rnd(-5, 5), vx: -p.vx * 0.1, vy: rnd(-40, 40), life: 0.25, max: 0.25, c: '#bfeaff', w: 3 });
        const tg = p.tgt;
        if (tg.state !== 'ko' && Math.abs(p.x - tg.x) < 52 * tg.size && p.y > bodyTop(tg) && p.y < tg.y + 5) {
          applyHit(p.owner, tg, p.big
            ? { dmg: p.dmg, push: 460, launch: 380, stun: 0.4, blockMul: 0.25, shake: 8, x: p.x, y: p.y, sfx: 'kick', stop: 0.06, en: 3, name: p.name }
            : { dmg: p.dmg, push: 70, stun: 0.3, blockMul: 0.25, shake: 2, x: p.x, y: p.y, sfx: 'tick', stop: 0.01, en: 1, name: p.name });
          p.life = 0; splash(p.x, p.y, p.big ? 16 : 5, '#7fd4ff');
          if (p.big) ring(p.x, p.y, 'rgba(160,225,255,', 110);
        }
        if (p.y > GROUND - 4) { p.life = 0; splash(p.x, GROUND - 4, 4, '#7fd4ff'); }
        if (p.x < -80 || p.x > W + 80) p.life = 0;
      } else if (p.t === 'honey') {
        p.vy += 1500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.age += dt; p.a += dt * 5 * Math.sign(p.vx);
        if (Math.random() < 0.4) parts.push({ t: 'spark', x: p.x, y: p.y + p.r * 0.6, vx: rnd(-20, 20), vy: rnd(40, 120), life: 0.35, max: 0.35, c: '#ffb000', w: 4 });
        const tg = p.tgt, hitBody = tg.state !== 'ko' && Math.abs(p.x - tg.x) < 55 * tg.size && p.y > bodyTop(tg) && p.y < tg.y;
        if (hitBody || p.y > GROUND - 10) {
          const yy = Math.min(p.y, GROUND - 10), k = p.r / 17;
          p.life = 0; splash(p.x, yy, Math.round(12 * Math.min(2, k)), '#ffb000'); ring(p.x, yy, 'rgba(255,190,60,', 90 * k); Sfx.play('step', 0.8);
          if (hitBody || (Math.abs(tg.x - p.x) < 100 * tg.size && tg.z < 90 && tg.state !== 'ko')) {
            const r = applyHit(p.owner, tg, { dmg: p.dmg, push: 110, stun: 0.85, blockMul: 0.25, shake: 6, x: p.x, y: Math.min(yy, tg.y - 120 * tg.size), sfx: 'punch', stop: 0.05, en: 4, name: p.name });
            if (r) floatText(tg.x, tg.y - 340 * tg.size, '🍯 MELEKIT!', '#ffc84a', 26);
          }
        }
      } else if (p.t === 'roar') {
        p.x += p.vx * dt; p.r += 90 * dt; p.life -= dt;
        const tg = p.tgt;
        if (!p.hit && tg.state !== 'ko' && Math.abs(p.x - tg.x) < 60 * tg.size && tg.z < 260) {
          p.hit = true;
          applyHit(p.owner, tg, { dmg: p.dmg, push: 320, stun: 0.7, blockMul: 0.3, shake: 7, x: p.x, y: tg.y - 220 * tg.size, sfx: 'kick', stop: 0.05, en: 4, name: p.name });
          ring(p.x, tg.y - 200 * tg.size, 'rgba(255,170,60,', 130);
        }
        if (p.x < -80 || p.x > W + 80) p.life = 0;
      } else if (p.t === 'cannon') {
        p.vy += 1300 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
        if (Math.random() < 0.7) parts.push({ t: 'smoke', x: p.x, y: p.y, vx: 0, vy: -10, r: 5, life: 0.4, max: 0.6, c: '150,150,160' });
        const tg = p.tgt;
        const hitBody = tg.state !== 'ko' && Math.abs(p.x - tg.x) < 55 * tg.size && p.y > tg.y - 320 * tg.size && p.y < tg.y;
        if (hitBody || p.y > GROUND - 6) {
          const ex = p.x, ey = Math.min(p.y, GROUND - 8);
          boom(ex, ey, 0.8); Sfx.play('boom', 0.8); shake += 6; p.life = 0;
          if (hitBody || (Math.abs(tg.x - ex) < 95 * tg.size && tg.z < 60)) applyHit(p.owner, tg, { dmg: p.dmg, push: 160, launch: 450, blockMul: 0.25, shake: 8, x: ex, y: ey, sfx: 'boom', stop: 0.06, en: 4, name: p.name });
        }
      } else if (p.t === 'firecol') {
        if (!p.fired) {
          p.delay -= dt;
          if (Math.random() < 0.6) flames(p.x + rnd(-40, 40), GROUND - 4, 1, 0.5, 40);
          if (p.delay <= 0) {
            p.fired = true; Sfx.play('boom', 0.8); shake += 7;
            flames(p.x, GROUND - 20, 18, 1.4, 320);
            const tg = p.tgt;
            if (tg.state !== 'ko' && Math.abs(tg.x - p.x) < 85 * tg.size && tg.z < 160) applyHit(p.owner, tg, { dmg: p.dmg, push: 60, launch: p.launch || 700, blockMul: 0.4, shake: 9, x: tg.x, y: GROUND - 120, sfx: 'boom', stop: 0.07, en: 4, name: p.name });
          }
        } else {
          p.life -= dt;
          const u = Math.max(0, p.life / p.max);
          for (let i = 0; i < 2; i++) flames(p.x + rnd(-26, 26), GROUND - rnd(0, 240) * u, 1, 1.1, 220);
        }
      } else if (p.t === 'rspike') {
        if (!p.fired) {
          p.delay -= dt;
          if (p.delay <= 0) {
            p.fired = true; Sfx.play('kick'); Sfx.play('slash', 0.6); shake += 7;
            dust(p.x, GROUND, 6, 1.1);
            for (let i = 0; i < 6; i++) parts.push({ t: 'debris', x: p.x + rnd(-30, 30), y: GROUND - 4, vx: rnd(-260, 260), vy: rnd(-620, -260), a: rnd(0, 6), va: rnd(-12, 12), s: rnd(6, 12), life: 0.9, max: 0.9, c: '#7a6a58' });
            if (p.hoi) floatText(p.x + rnd(-20, 20), GROUND - p.h - 40, 'HOI!', '#ff5a5a', 30);
            const tg = p.tgt;
            if (Math.abs(tg.x - p.x) < p.w * 0.6 + 40 * tg.size && tg.z < p.h * 0.6) applyHit(p.owner, tg, { dmg: p.dmg, push: 60, launch: p.launch || 700, blockMul: 0.4, shake: 9, x: tg.x, y: GROUND - p.h * 0.5, sfx: 'kick', stop: 0.07, en: 4, name: p.name });
          }
        } else p.life -= dt;
      } else if (p.t === 'spike') {
        if (!p.fired) {
          p.delay -= dt;
          if (p.delay <= 0) {
            p.fired = true; Sfx.play('shatter'); shake += 6;
            ice(p.x, GROUND - 60, 10);
            const tg = p.tgt;
            if (Math.abs(tg.x - p.x) < 80 * tg.size && tg.z < 90) applyHit(p.owner, tg, { dmg: p.dmg, push: 60, launch: 760, blockMul: 0.4, shake: 9, x: tg.x, y: GROUND - 100, sfx: 'kick', stop: 0.07, en: 4, name: p.name });
          }
        } else p.life -= dt;
      } else if (p.t === 'shock') {
        p.x += p.dir * 820 * dt; p.life -= dt;
        if (p.fire) flames(p.x + rnd(-20, 20), GROUND - 8, 3, 1.2, 260);
        else if (Math.random() < (p.small ? 0.5 : 0.9)) parts.push({ t: 'debris', x: p.x + rnd(-20, 20), y: GROUND - 4, vx: rnd(-80, 80) + p.dir * 120, vy: rnd(-650, -300), a: rnd(0, 6), va: rnd(-12, 12), s: rnd(6, 14), life: 1, max: 1, c: '#7a6a58' });
        if (Math.random() < 0.7) dust(p.x, GROUND, 2, 0.8);
        shake = Math.max(shake, 5);
        const tg = p.tgt;
        if (!p.hit && Math.abs(p.x - tg.x) < 60 * tg.size && tg.z < 70) {
          if (applyHit(p.owner, tg, { dmg: p.dmg || 24, push: 200, launch: p.launch || 800, unblockable: true, shake: p.small ? 8 : 14, x: tg.x, y: GROUND - 60, sfx: 'boom', stop: p.small ? 0.06 : 0.12, big: !p.small, name: p.name })) p.hit = true;
        }
        if (p.x < LEFT - 40 || p.x > RIGHT + 40) p.life = 0;
      } else if (p.t === 'strike') {
        if (!p.fired) {
          p.delay -= dt;
          if (p.delay <= 0) {
            p.fired = true;
            let x = p.x, y = -20; p.pts.push([x, y]);
            while (y < GROUND) { x += rnd(-28, 28); y += rnd(30, 60); p.pts.push([x, Math.min(y, GROUND)]); }
            p.pts[p.pts.length - 1][0] = p.x;
            Sfx.play('thunder'); Sfx.play('boom', 0.7);
            flash = Math.max(flash, 0.35); shake += 10;
            sparks(p.x, GROUND - 10, '#e8f4ff', 16, 600); ring(p.x, GROUND - 10, 'rgba(200,230,255,', 110);
            const tg = p.tgt;
            if (Math.abs(tg.x - p.x) < 80 * tg.size) {
              applyHit(p.owner, tg, p.last
                ? { dmg: 12, push: 120, launch: 700, blockMul: 0.5, shake: 10, x: tg.x, y: tg.y - 200 * tg.size, sfx: 'boom', stop: 0.1, big: true }
                : { dmg: 10, push: 60, stun: 0.55, blockMul: 0.5, shake: 6, x: tg.x, y: tg.y - 200 * tg.size, sfx: 'punch', stop: 0.06 });
            }
          }
        } else p.life -= dt;
      }
    }
    projs = projs.filter(p => p.life > 0);
  }

  // ───────────── Serangan Super (sinematik, ikut kuasa yang dipakai) ─────────────
  const GOLD = '#ffd23f';
  const SUPERS = {
    laser: { nama: 'MERIAM LASER', ikon: '⚡', col: null, desc: 'Laser gergasi berterusan yang menolak musuh ke dinding' },
    roket: { nama: 'HUJAN ROKET', ikon: '🚀', col: '#ff9f1c', desc: '15 roket jatuh dari langit ke atas musuh' },
    gempa: { nama: 'GEMPA GERGASI', ikon: '🌋', col: '#ff7b2e', desc: 'Hentakan dari langit, tiang batu meletus dari tanah' },
    pedang: { nama: 'TETAKAN SERIBU', ikon: '🗡️', col: '#ff4df0', desc: 'Tetak dari semua arah, kemudian pedang gergasi' },
    petir: { nama: 'RIBUT PETIR', ikon: '🌩️', col: '#7fd4ff', desc: 'Terapung di langit & panggil 9 petir' },
    ais: { nama: 'ZAMAN AIS', ikon: '❄️', col: '#bff6ff', desc: 'Bekukan musuh dalam kristal gergasi, kemudian pecahkan!' },
    nova: { nama: 'NOVA GERGASI', ikon: '⭐', col: GOLD, desc: 'Terbang ke langit & menjunam macam komet' },
    kosmik: { nama: 'NOVA KOSMIK', ikon: '🧤', col: '#d65cff', desc: 'Sarung Tangan Kosmik: terbang & menjunam dengan kuasa 6 teras' },
    gatling: { nama: 'SERBUAN HELANG', ikon: '🦅', col: '#ffb020', desc: 'Terbang menyerbu 3 kali sambil menembak, kemudian cakar junam' },
    tornado: { nama: 'TAUFAN GERGASI', ikon: '🌪️', col: '#9ffcff', desc: 'Taufan gergasi sedut & pusingkan musuh di udara, kemudian tendangan hempas' },
    magnet: { nama: 'MEDAN MAGNET', ikon: '🧲', col: '#7fb8ff', desc: 'Magnet raksasa tarik besi buruk ke musuh, tarik musuh, kemudian TOLAK!' },
    cakera: { nama: 'GERGAJI RAKSASA', ikon: '⚙️', col: '#ffb347', desc: 'Gergaji gergasi mengisar musuh, membesar & meletup' },
    gerhana: { nama: 'GERHANA PENUH', ikon: '🌑', col: '#ff1744', desc: 'Gerhana di langit, 10 bayang robot menyerang, kemudian sinar gerhana' },
    api: { nama: 'TINJU BERAPI MAKSIMUM', ikon: '🔥', col: '#ff7a1a', desc: 'Penumbuk menyala, 10 tumbukan api, uppercut, kemudian HENTAKAN API gergasi dari langit!' },
    api1000: { nama: '1000 KAWAL API', ikon: '🔥', col: '#ff5a1a', desc: 'Langit jadi merah, 1000 bola api jatuh ke atas musuh, kemudian BOLA API GERGASI!' },
    boostspike: { nama: 'MEGA SPIKE', ikon: '🔺', col: '#ff3d3d', desc: 'HOI! HOI! HOI! Lompat tinggi & hentak bumi, spike merah meluru, kemudian SATU SPIKE MEGA paling besar!' },
    apiais: { nama: 'PANAWAN PETI MAKSIMUM', ikon: '⚔️', col: '#ff9a3c', desc: 'Langit api & ais, 1000 bola api & 1000 bola ais, BOLA AIS PALING BESAR + TUMBUKAN MEGA — serangan MAKSIMUM 1000 DAMAGE!' },
    mega: { nama: 'TUMBUKAN MEGA', ikon: '👊', col: '#ffb02e', desc: 'Penumbuk membesar jadi SANGAT GERGASI, kemudian SATU tumbukan sahaja — KEPUM!' },
    jelly: { nama: 'HENTAKAN ERASE JELLYFISH', ikon: '🪼', col: '#ff7ad9', desc: 'Hujan jellyfish menyengat musuh, kemudian JELLYFISH GERGASI menghentak & ERASE musuh!' },
    ais1200: { nama: '1200 PELINDUNG AIS', ikon: '❄️', col: '#bff6ff', desc: 'Kubah ais gergasi, 1200 perisai ais terbang ke musuh, musuh beku, kemudian PERISAI AIS GERGASI! Dapat Pelindung Ais percuma selepas itu!' },
    laser1000: { nama: 'HENTAKAN 1000 LASER', ikon: '💥', col: '#5ff6ff', desc: 'Hentak bumi, 1000 laser menembak musuh dari langit, kemudian HENTAKAN gergasi dengan tiang-tiang laser!' },
    gerhana1000: { nama: '1000 TUMBUKAN SUPER WARNA GERHANA', ikon: '👊', col: '#ff1744', desc: 'HYPER paling istimewa: gerhana di langit, 1000 tumbukan pelbagai warna, kemudian penumbuk gerhana gergasi!' },
    pedangkilat: { nama: 'PEDANG HALILINTAR', ikon: '⚡', col: '#9fe0ff', desc: 'HYPER khas: petir masuk ke pedang, 5 tetakan kilat, kemudian tetakan halilintar gergasi!' },
    zombie: { nama: 'SERBUAN KING ZOMBIE', ikon: '👑', col: '#9dff3a', desc: 'GRRRR! King Zombie panggil tangan zombie robot dari tanah untuk tangkap musuh, kemudian MONSTER SWAT jadi kereta monster & HENTAK dari langit!' },
    belalai: { nama: 'TSUNAMI GAJAH', ikon: '🐘', col: '#5fc8ff', desc: 'PRUUUT! Gajah panggil ombak air gergasi, kemudian TAPAK KAKI GAJAH GERGASI menghentak musuh!' },
    cakar: { nama: 'AUMAN HARIMAU MALAYA', ikon: '🐯', col: '#ff9f1c', desc: 'AUMMM! Harimau meluru sepantas kilat 6 kali, kemudian CAKARAN GERGASI!' },
    madu: { nama: 'HUJAN MADU', ikon: '🍯', col: '#ffb000', desc: 'Periuk madu gergasi tuang hujan madu — musuh melekit, kemudian HENTAKAN PERUT BERUANG — BOING!' },
    lompat: { nama: 'LOMPATAN BULAN', ikon: '🦘', col: '#ffe066', desc: 'BOING BOING BOING! Kanggaru melompat sampai ke bulan, kemudian jatuh dengan TENDANGAN BERKEMBAR GERGASI!' },
    gerudi: { nama: 'TUMBUKAN GERUDI LANGIT', ikon: '⛏️', col: '#ffb000', desc: 'VRRRRM! 6 tumbukan gerudi, uppercut gerudi terbang sampai ke AWAN, kemudian menjunam dari langit & GERUDI musuh — KABOOM!' },
    duper: { nama: 'SERANGAN 1000 PENDEKAR', ikon: '🌟', col: '#ffe066', desc: '1000 pendekar mini pelangi menyerbu musuh, kemudian Tumbukan SUPER DUPER!' },
  };
  const SUP_NAMA = { gerhana: 'Gerhana Penuh', duper: 'Serangan 1000 Pendekar', api1000: '1000 Kawal Api', ais1200: '1200 Pelindung Ais', gerhana1000: '1000 Tumbukan Super Warna Gerhana', laser1000: 'Hentakan 1000 Laser', pedangkilat: 'Pedang Halilintar' };
  const RAINBOW = ['#ff3b3b', '#ff9f1c', '#ffe066', '#7dff6b', '#00d1ff', '#7c4dff', '#ff4df0'];
  Object.assign(POSE, {
    magnetUp: { lean: -0.12, head: -0.3, fs: 2.75, fe: 0.3, bs: 2.65, be: 0.3, fh: 0.45, fk: -0.6, bh: -0.5, bk: -0.15 },
    kilatW: { lean: -0.1, head: -0.25, fs: 2.05, fe: 0.15, bs: 0.3, be: 1.8, fh: 0.45, fk: -0.6, bh: -0.45, bk: -0.15 },
    tolakA: { lean: 0.22, head: -0.05, fs: 1.5, fe: 0.06, bs: 1.4, be: 0.1, fh: 0.55, fk: -0.65, bh: -0.6, bk: -0.12, dx: 14 },
  });
  // ⛏️ pose GERUDI PERKASA
  Object.assign(POSE, {
    gerudiW: CROUCH, gerudiA: POSE.upperA,
    tumbukgerudiW: POSE.jabW, tumbukgerudiA: POSE.jabA, tumbukgerudiB: POSE.jabA, tumbukgerudiL: POSE.upperA,
    gerudiroketW: CROUCH, gerudiroketA: POSE.upperA,
    gerudiberkembarW: POSE.jabW, gerudiberkembarA: POSE.jabA, gerudiberkembarB: POSE.crossA, gerudiberkembarL: POSE.upperA,
  });
  // 🧟 pose MONSTER SWAT
  Object.assign(POSE, {
    zombieW: POSE.superUp, zombieA: POSE.stompA, perisaiswatW: POSE.chargeW, perisaiswatA: POSE.chargeA,
    hentakzombieW: POSE.stompW, hentakzombieA: POSE.stompA,
    cakarzombieW: POSE.pedangW, cakarzombieA: POSE.pedangA, cakarzombieB: POSE.pedangB, cakarzombieL: POSE.upperA,
  });
  // 🐾 pose HAIWAN PERKASA
  Object.assign(POSE, {
    belalaiW: POSE.superUp, belalaiA: POSE.tolakA, cakarW: CROUCH, cakarA: POSE.pedangA,
    maduW: POSE.throwW, maduA: POSE.cannonA, lompatW: CROUCH, lompatA: POSE.flykickA,
    belalaihayunW: POSE.throwW, belalaihayunA: POSE.hammerA, hentakgajahW: POSE.stompW, hentakgajahA: POSE.stompA,
    rempuhgajahW: POSE.chargeW, rempuhgajahA: POSE.chargeA, terkamW: CROUCH, terkamA: POSE.jetA,
    aumW: POSE.chargeW, aumA: POSE.tolakA,
    cakarbelangW: POSE.pedangW, cakarbelangA: POSE.pedangA, cakarbelangB: POSE.pedangB, cakarbelangL: POSE.upperA,
    pelukberuangW: POSE.throwW, pelukberuangA: POSE.throwA, balingmaduW: POSE.cannonW, balingmaduA: POSE.cannonA,
    tamparberuangA: POSE.jabA, tamparberuangB: POSE.crossA, tamparberuangL: POSE.upperA,
    tinjukanggaruA: POSE.jabA, tinjukanggaruB: POSE.crossA, tinjukanggaruL: POSE.upperA,
    tendangkanggaruW: CROUCH, tendangkanggaruA: POSE.flykickA, ekorkanggaruW: POSE.spinW, ekorkanggaruA: POSE.spinA,
  });
  function rgbOf(hex) { const n = parseInt(hex.replace('#', ''), 16); return `${n >> 16 & 255},${n >> 8 & 255},${n & 255}`; }

  function startSuper(f) {
    const o = f === P ? E : P;
    f.superE = 0;
    f.facing = o.x >= f.x ? 1 : -1;
    // SUPER ikut robot (bukan ikut sarung tangan) — setiap robot ada SUPER sendiri
    let type = f.supPower || f.power;
    if (type === 'rawak') type = pick([...POWER_IDS, 'gerhana', 'nova']);
    if (type === 'semua') type = 'gerhana';
    if (!SUPERS[type]) type = 'nova';
    const D = SUPERS[type];
    const total = (f.isP ? 45 + o.maxHp * 0.12 : 28 + o.maxHp * 0.08) / f.dmgMult * (f.isP ? 1 + (f.dmgMult - 1) * 0.6 : 1);
    superSeq = { f, o, t: 0, type, col: D.col || f.d.glow, total, stage: 0, n1: 0, n2: 0, p: [], pose: 'superW', sx: 0 };
    setState(f, 'super', true);
    f.vx = 0; f.vz = 0; f.rot = 0; f.trail = [];
    if (o.iceSh > 0) { iceBreak(o, null); floatText(o.x, o.y - 330 * o.size, '❄️ PECAH!', '#bdf3ff', 28); }
    if (o.zone) zoneEnd(o, true);
    if (isAttack(o) || o.state === 'block' || o.state === 'walk' || o.state === 'dodge') setState(o, 'idle', true);
    o.vx = 0;
    projs = [];
    if (f.isP) clearInput();
    banner = { text: `${D.ikon} HYPER ${D.nama}! ${D.ikon}`, c: f.isP ? GOLD : '#ff8a8a', life: 2.4, max: 2.4 };
    Sfx.play('superCharge');
    flash = Math.max(flash, 0.4);
  }

  function superHit(S, frac, h) {
    const f = S.f, o = S.o;
    return applyHit(f, o, Object.assign({
      dmg: S.total * frac, unblockable: true, pierce: true, noScale: true, isSuper: true, en: 0,
      push: 60, stun: 0.35, sfx: 'punch', stop: 0.03, shake: 5,
      x: o.x - f.facing * 30 * o.size, y: o.y - 190 * o.size
    }, h));
  }
  function superFinal(S, frac, h) {
    const o = S.o;
    if (o.state === 'frozen' || o.state === 'down' || o.state === 'getup') { o.koA = 0; setState(o, 'idle', true); }
    const hx = o.x - S.f.facing * 30 * o.size, hy = o.y - 180 * o.size;
    superHit(S, frac, Object.assign({ launch: 1000, push: 280, big: true, sfx: 'superHit', stop: 0.22, shake: 32, x: hx, y: hy }, h));
    boom(hx, hy, 1.7); boom(hx + rnd(-60, 60), hy + rnd(-80, 40), 1.1);
    ring(hx, hy, `rgba(${rgbOf(S.col)},`, 320); ring(hx, hy, 'rgba(255,255,255,', 200);
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; parts.push({ t: 'spark', x: hx, y: hy, vx: Math.cos(a) * 900, vy: Math.sin(a) * 900, life: 0.5, max: 0.5, c: S.col, w: 5 }); }
    flash = 1;
    if (phase === 'fight') { slow = 0.35; slowT = 0.9; }
    floatText(o.x, o.y - 360 * o.size, 'HYPER!', GOLD, 48);
  }
  function superEnd() {
    const S = superSeq;
    if (!S) return;
    superSeq = null;
    const f = S.f;
    f.rot = 0; f.trail = []; f.drillFast = false;
    setState(f, 'idle', true);
    if (f.z > 0) f.vz = Math.min(f.vz, 0);
  }

  function updateSuper(dt) {
    const S = superSeq, f = S.f, o = S.o;
    S.t += dt; f.t += dt;
    for (const g of f.trail) g.life -= dt;
    f.trail = f.trail.filter(g => g.life > 0);
    if (S.t < 0.9) {
      // fasa cas: gelap, zum, aura
      S.pose = 'superW';
      dark = Math.min(1.5, S.t / 0.25);
      shake = Math.max(shake, 2.5);
      const cx = f.x, cy = f.y - 170 * f.size;
      for (let i = 0; i < 3; i++) {
        const a = rnd(0, Math.PI * 2), r = rnd(60, 160) * f.size;
        parts.push({ t: 'spark', x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * 1.3, vx: rnd(-30, 30), vy: rnd(-420, -200), life: rnd(0.3, 0.6), max: 0.6, c: i ? S.col : '#ffffff', w: rnd(2, 4) });
      }
    } else {
      const tt = S.t - 0.9;
      SUPER_UPD[S.type](S, tt, dt);
      if (!superSeq) return;
      if (S.type !== 'nova' && S.type !== 'kosmik') stepFighter(o, f, dt, false);
      if (S.hold) holdFoe(S, o);
      updateSuperParts(S, dt);
    }
    if (!superSeq) return;
    f.y = GROUND - f.z;
    animPose(f, dt);
  }

  function addBolt(S, x, big) {
    const pts = []; let bx = x, by = -30; pts.push([bx, by]);
    while (by < GROUND) { bx += rnd(-30, 30); by += rnd(30, 60); pts.push([bx, Math.min(by, GROUND)]); }
    pts[pts.length - 1][0] = x;
    parts.push({ t: 'bolt', pts, life: big ? 0.45 : 0.22, max: big ? 0.45 : 0.22, big });
    sparks(x, GROUND - 10, '#e8f4ff', big ? 30 : 12, big ? 800 : 500);
    ring(x, GROUND - 10, 'rgba(200,230,255,', big ? 220 : 100);
    flash = Math.max(flash, big ? 0.9 : 0.25);
  }

  function addBoltTo(x, y, big) {
    const pts = []; let bx = x + rnd(-60, 60), by = -30; pts.push([bx, by]);
    while (by < y) { bx += rnd(-30, 30); by += rnd(30, 60); pts.push([bx, Math.min(by, y)]); }
    pts[pts.length - 1][0] = x;
    parts.push({ t: 'bolt', pts, life: big ? 0.4 : 0.22, max: big ? 0.4 : 0.22, big });
    sparks(x, y, '#e8f4ff', big ? 22 : 10, big ? 700 : 450);
    flash = Math.max(flash, big ? 0.7 : 0.25);
  }
  // hujung pedang (untuk petir masuk ke pedang)
  function swordTip(f, S) {
    const pts = Robot.points(f);
    let dx = pts.handF.x - pts.elbowF.x, dy = pts.handF.y - pts.elbowF.y;
    const l = Math.hypot(dx, dy) || 1, len = 130 * f.size * (S.sword || 0) * (1.4 + (S.big || 0) * 2.2);
    return { x: pts.handF.x + (dx / l) * len, y: pts.handF.y + (dy / l) * len, hx: pts.handF.x, hy: pts.handF.y };
  }

  const SUPER_UPD = {
    laser(S, tt, dt) {
      const f = S.f, o = S.o;
      if (tt < 0.25) { S.pose = 'laserW'; if (!S.stage) { S.stage = 1; Sfx.play('charge'); } S.beam = 0; }
      else if (tt < 1.45) {
        S.pose = 'laserA'; S.beam = 1;
        if (S.stage === 1) { S.stage = 2; Sfx.play('beam'); Sfx.play('superDive'); }
        shake = Math.max(shake, 7);
        S.tick = (S.tick || 0) - dt;
        if (S.tick <= 0 && S.n1 < 10) { S.tick = 0.11; S.n1++; superHit(S, 0.05, { push: 160, stun: 0.4, stop: 0.015, shake: 4 }); }
      } else {
        S.beam = Math.max(0, 1 - (tt - 1.45) / 0.4);
        if (S.stage === 2) { S.stage = 3; superFinal(S, 0.5); }
      }
      dark = 1.5;
      if (tt > 1.95) superEnd();
    },
    roket(S, tt, dt) {
      const f = S.f, o = S.o;
      S.pose = 'roketA';
      if (tt < 0.6) {
        while (S.n1 < Math.floor(tt / 0.035) && S.n1 < 16) {
          S.n1++;
          S.p.push({ k: 'up', x: f.x - f.facing * 40 * f.size + rnd(-16, 16), y: f.y - 285 * f.size, vx: rnd(-80, 80), vy: -1150 });
          if (S.n1 % 3 === 0) Sfx.play('missile');
        }
      }
      if (tt > 0.75) {
        const want = Math.min(14, Math.floor((tt - 0.75) / 0.075) + 1);
        while (S.n2 < want) { S.n2++; S.p.push({ k: 'down', x: o.x + rnd(-120, 120), y: -80, vx: 0, vy: 1100 }); }
      }
      if (tt > 1.95 && S.stage === 0) { S.stage = 1; S.p.push({ k: 'big', x: o.x, y: -200, vx: 0, vy: 1500 }); Sfx.play('superDive'); }
      dark = 1.2;
      if (tt > 2.7 && !S.p.some(q => q.k === 'big')) superEnd();
    },
    gempa(S, tt, dt) {
      const f = S.f, o = S.o;
      if (tt < 0.4) {
        S.pose = 'gempaW';
        if (S.stage === 0) { S.stage = 1; Sfx.play('jump'); dust(f.x, GROUND, 20, 2); S.tx = clamp(o.x - f.facing * 240, LEFT + 30, RIGHT - 30); }
        const u = tt / 0.4; f.z = (1 - (1 - u) * (1 - u)) * 900;
      } else if (tt < 0.62) {
        S.pose = 'gempaA';
        const u = (tt - 0.4) / 0.22; f.z = 900 * (1 - u * u);
        f.x += (S.tx - f.x) * Math.min(1, dt * 12);
      } else {
        if (S.stage === 1) {
          S.stage = 2; f.z = 0;
          shake += 34; flash = 0.8; Sfx.play('explode');
          dust(f.x, GROUND, 40, 3); ring(f.x, GROUND, 'rgba(255,190,110,', 380);
          parts.push({ t: 'crack', x: f.x, life: 2.6, max: 2.6, pts: [-1, 1].map(dir => { const a = [[f.x, GROUND + 4]]; let x = f.x; while (x > -20 && x < W + 20) { x += dir * rnd(30, 60); a.push([x, GROUND + 4 + rnd(-4, 26)]); } return a; }) });
        }
        shake = Math.max(shake, 6);
        const times = [0.8, 1.02, 1.26], fr = [0.2, 0.25, 0.55], ln = [480, 560, 950];
        while (S.n1 < 3 && tt >= times[S.n1]) {
          const i = S.n1++;
          parts.push({ t: 'pillar', x: o.x + rnd(-10, 10), life: 0.75, max: 0.75, h: 170 + i * 70 });
          if (i < 2) superHit(S, fr[i], { launch: ln[i], push: 40, sfx: 'boom', stop: 0.06, shake: 12 });
          else superFinal(S, fr[i], { launch: ln[i] });
          Sfx.play('explode');
          for (let j = 0; j < 10; j++) parts.push({ t: 'debris', x: o.x + rnd(-40, 40), y: GROUND - 10, vx: rnd(-300, 300), vy: rnd(-800, -400), a: rnd(0, 6), va: rnd(-12, 12), s: rnd(8, 16), life: 1.3, max: 1.3, c: '#7a6a58' });
        }
      }
      dark = 1.2;
      if (tt > 2.05) superEnd();
    },
    pedang(S, tt, dt) {
      const f = S.f, o = S.o;
      if (tt < 0.3) { S.pose = 'pedangW'; S.sword = tt / 0.3; S.big = 0; if (S.stage === 0) { S.stage = 1; Sfx.play('saber'); } }
      else if (tt < 1.5) {
        S.sword = 1;
        const want = Math.min(6, Math.floor((tt - 0.3) / 0.2) + 1);
        while (S.n1 < want) {
          S.n1++;
          f.trail.push({ x: f.x, y: f.y, rot: 0, pose: Object.assign({}, f.pose), facing: f.facing, life: 0.3 });
          const side = f.x < o.x ? 1 : -1;
          f.x = clamp(o.x + side * 175 * o.size, LEFT + 30, RIGHT - 30);
          f.facing = o.x >= f.x ? 1 : -1;
          S.pose = S.n1 % 2 ? 'pedangA' : 'pedangB';
          parts.push({ t: 'slash', x: o.x, y: o.y - 190 * o.size, a: rnd(-0.9, 0.9), life: 0.45, max: 0.45, c: S.col });
          Sfx.play('slash');
          superHit(S, 0.07, { push: 0, stun: 0.45, stop: 0.03, shake: 6 });
        }
      } else if (tt < 1.8) {
        S.pose = 'pedangB'; S.big = Math.min(1, (tt - 1.5) / 0.25);
        f.facing = o.x >= f.x ? 1 : -1;
        if (S.stage === 1) { S.stage = 2; Sfx.play('saber'); }
      } else {
        S.pose = 'pedangA';
        if (S.stage === 2) {
          S.stage = 3; Sfx.play('slash');
          parts.push({ t: 'slash', x: o.x, y: o.y - 190 * o.size, a: Math.PI / 2 - 0.15 * f.facing, life: 0.7, max: 0.7, big: true, c: S.col });
          superFinal(S, 0.58, { launch: 900 });
        }
      }
      dark = 1.3;
      if (tt > 2.35) superEnd();
    },
    petir(S, tt, dt) {
      const f = S.f, o = S.o;
      S.pose = 'petirA';
      f.z = tt < 0.4 ? (tt / 0.4) * 110 : 110 + Math.sin(tt * 6) * 8;
      dark = 1.8;
      while (S.n1 < 8 && tt >= 0.4 + S.n1 * 0.15) {
        S.n1++;
        addBolt(S, o.x + rnd(-25, 25), false);
        Sfx.play('zap'); Sfx.play('boom', 0.4);
        superHit(S, 0.05, { push: 40, stun: 0.4, stop: 0.02, shake: 7, y: o.y - 200 * o.size });
      }
      if (tt >= 1.85 && S.stage === 0) {
        S.stage = 1; addBolt(S, o.x, true); Sfx.play('thunder');
        superFinal(S, 0.6);
      }
      if (tt > 2.4) superEnd();
    },
    ais(S, tt, dt) {
      const f = S.f, o = S.o;
      S.snow = Math.min(1, S.t / 0.6);
      for (let i = 0; i < 4; i++) parts.push({ t: 'spark', x: rnd(-50, W + 50), y: rnd(-40, 300), vx: -f.facing * rnd(250, 450), vy: rnd(100, 260), life: 0.6, max: 0.6, c: '#ffffff', w: rnd(1.5, 3) });
      if (tt < 0.5) S.pose = 'aisW';
      else if (tt < 0.8) {
        S.pose = 'aisA';
        if (S.stage === 0) { S.stage = 1; Sfx.play('beam'); S.wx0 = f.x; }
        S.waveX = S.wx0 + (o.x - S.wx0) * ((tt - 0.5) / 0.3);
        if (Math.random() < 0.9) parts.push({ t: 'debris', x: S.waveX, y: GROUND - 6, vx: rnd(-80, 80), vy: rnd(-500, -250), a: rnd(0, 6), va: rnd(-10, 10), s: rnd(6, 12), life: 0.8, max: 0.8, c: '#d8f7ff' });
      }
      if (tt >= 0.8 && S.stage === 1) {
        S.stage = 2; S.waveX = null;
        superHit(S, 0.2, { freeze: 3.5, push: 0, stop: 0.08, shake: 10 });
        S.crystal = 1; Sfx.play('freeze'); ice(o.x, o.y - 160 * o.size, 16);
      }
      if (tt >= 0.95 && tt < 1.4) {
        S.pose = 'jetA'; f.thrust = 1;
        const tx = clamp(o.x - f.facing * 140 * o.size, LEFT + 30, RIGHT - 30);
        f.x += (tx - f.x) * Math.min(1, dt * 9);
      } else if (tt >= 1.4 && tt < 1.5) S.pose = 'crossA';
      if (tt >= 1.5 && S.stage === 2) {
        S.stage = 3; S.crystal = 0;
        superFinal(S, 0.8);
        ice(o.x, o.y - 160 * o.size, 60); Sfx.play('shatter');
      }
      dark = 1.0;
      if (tt > 2.15) superEnd();
    },
    nova(S, tt, dt) {
      const f = S.f, o = S.o;
      if (tt < 0.4) {
        S.pose = 'superUp';
        if (S.stage === 0) { S.stage = 1; Sfx.play('jump'); Sfx.play('swoosh'); dust(f.x, GROUND, 24, 2); ring(f.x, GROUND, 'rgba(255,220,120,', 220); shake += 8; }
        const u = tt / 0.4; f.z = u * u * 800; f.thrust = 1;
        if (Math.random() < 0.8) parts.push({ t: 'fire', x: f.x + rnd(-20, 20), y: f.y - rnd(0, 60), vx: rnd(-40, 40), vy: rnd(100, 300), r: rnd(10, 20), life: 0.5, max: 0.75 });
      } else if (tt < 0.88) {
        S.pose = 'jetA';
        if (S.stage === 1) { S.stage = 2; Sfx.play('superDive'); S.sx = clamp(o.x - f.facing * 460, LEFT - 160, RIGHT + 160); }
        const u = (tt - 0.4) / 0.48, e = Math.pow(u, 1.5);
        const ex = o.x - f.facing * 100 * o.size;
        f.x = S.sx + (ex - S.sx) * e;
        f.z = 480 + (Math.max(o.z, 40) + 30 - 480) * e;
        f.rot = -0.65; f.thrust = 1;
        for (let i = 0; i < 3; i++) parts.push({ t: 'fire', x: f.x - f.facing * rnd(0, 60), y: f.y - 180 * f.size + rnd(-40, 40), vx: -f.facing * rnd(100, 300), vy: rnd(-200, -60), r: rnd(14, 28), life: 0.45, max: 0.75 });
        sparks(f.x, f.y - 180 * f.size, GOLD, 2, 300);
      } else {
        if (o.state === 'air' || o.state === 'down' || o.state === 'getup' || o.state === 'frozen' || o.state === 'hurt') { o.koA = 0; setState(o, 'idle', true); }
        superFinal(S, 1, { launch: 1000 });
        superEnd();
        f.vz = 420; f.vx = -f.facing * 260; f.thrust = 1;
        return;
      }
      dark = 1.5;
    },
  };

  SUPER_UPD.kosmik = SUPER_UPD.nova;

  // ── SUPER khas robot baharu ──
  const edgeX = d => (d > 0 ? RIGHT + 170 : LEFT - 170);
  // pegang musuh di udara (taufan / magnet)
  function holdFoe(S, o) {
    if (o.state === 'ko') return;
    if (o.state !== 'hurt') setState(o, 'hurt', true);
    o.stun = 9; o.vehicle = false; o.burrow = false; o.juggle = 0;
    o.x = clamp(S.hx, LEFT + 30, RIGHT - 30); o.z = Math.max(20, S.hz); o.vz = 0; o.vx = 0; o.y = GROUND - o.z;
    o.rot = S.hrot != null ? S.hrot : 0;
  }
  function releaseFoe(S, o) {
    S.hold = false; S.hrot = null;
    const TAU = Math.PI * 2; o.rot = ((o.rot % TAU) + TAU) % TAU; if (o.rot > Math.PI) o.rot -= TAU;
    o.stun = 0.3; o.juggle = 0;
  }

  Object.assign(SUPER_UPD, {
    // 🌟 SUPER TAKKAN 1000 PENDEKAR: 1000 pendekar mini menyerbu, kemudian Tumbukan Super Duper pelangi
    duper(S, tt, dt) {
      const f = S.f, o = S.o;
      if (!S.init) {
        S.init = 1; S.F = f.facing; S.army = []; S.count = 0;
        S.designs = RAINBOW.map(c => ({ main: c, metal: '#2b2b3e', accent: '#ffffff', glow: '#ffffff', head: 'pendekar', bulk: 0.95, sword: true }));
      }
      const F = S.F;
      dark = 1.4;
      if (tt < 0.5) {
        S.pose = 'superUp';
        if (S.stage === 0) { S.stage = 1; Sfx.play('superCharge'); }
        f.z = (tt / 0.5) * 150; f.thrust = 1;
      } else if (tt < 2.05) {
        S.pose = 'win'; f.z = 150 + Math.sin(tt * 4) * 8; f.thrust = 1;
        const want = Math.min(40, Math.floor((tt - 0.5) / 0.035) + 1);
        while (S.n2 < want) {
          const i = S.n2++, from = i % 3;
          S.army.push({
            sx: from === 0 ? LEFT - 120 : from === 1 ? RIGHT + 120 : o.x + rnd(-280, 280), sy: from === 2 ? -80 : GROUND,
            t: 0, dur: rnd(0.32, 0.42), d: S.designs[i % S.designs.length], lift: rnd(30, 160), hit: i % 2 === 0, from,
            pose: Object.assign({}, BASE, POSE[i % 2 ? 'pedangA' : 'flykickA'])
          });
          if (i % 4 === 0) Sfx.play('swoosh');
        }
        S.count = Math.min(1000, Math.round(((tt - 0.5) / 1.45) * 1000));
      } else if (tt < 2.4) {
        S.count = 1000;
        if (S.stage === 1) { S.stage = 2; Sfx.play('superDive'); Sfx.play('swoosh'); S.fx0 = f.x; S.fz0 = f.z; }
        const u = (tt - 2.05) / 0.35, e = u * u;
        S.pose = 'jetA'; f.thrust = 1;
        f.x = S.fx0 + (o.x - F * 130 * o.size - S.fx0) * e;
        f.z = S.fz0 + (Math.max(o.z, 0) - S.fz0) * e;
        for (let i = 0; i < 3; i++) parts.push({ t: 'spark', x: f.x - F * rnd(0, 80), y: f.y - rnd(80, 260) * f.size, vx: -F * rnd(200, 500), vy: rnd(-80, 80), life: 0.4, max: 0.4, c: pick(RAINBOW), w: rnd(3, 6) });
      } else {
        if (S.stage === 2) {
          S.stage = 3;
          if (o.state === 'down' || o.state === 'getup') { o.koA = 0; setState(o, 'idle', true); }
          const hx = o.x, hy = o.y - 170 * o.size;
          superFinal(S, 0.5, { launch: 1100, push: 420 });
          RAINBOW.forEach((c, i) => ring(hx, hy, `rgba(${rgbOf(c)},`, 160 + i * 70));
          if (!superSeq) return;
          floatText(hx, hy - 240, 'SUPER DUPER!', '#ffe066', 56);
        }
        S.pose = 'crossA'; f.z = Math.max(0, f.z - 900 * dt);
        if (tt > 2.95) superEnd();
      }
      for (const a of S.army) {
        if (a.done) continue;
        a.t += dt; const u = Math.min(1, a.t / a.dur);
        const tx = o.x + (a.from === 1 ? 40 : a.from === 0 ? -40 : 0), ty = o.y - 60 * o.size;
        a.x = a.sx + (tx - a.sx) * u; a.y = a.sy + (ty - a.sy) * u - Math.sin(u * Math.PI) * a.lift;
        a.facing = tx >= a.sx ? 1 : -1;
        if (u >= 1) {
          a.done = true;
          const hx = o.x + rnd(-30, 30), hy = o.y - rnd(80, 280) * o.size;
          parts.push({ t: 'slash', x: hx, y: hy, a: rnd(-1, 1), life: 0.3, max: 0.3, c: a.d.main });
          sparks(hx, hy, a.d.main, 6, 400);
          if (a.hit && S.n1 < 20) { S.n1++; superHit(S, 0.025, { push: 0, stun: 0.5, stop: 0.01, shake: 4, x: hx, y: hy, sfx: S.n1 % 2 ? 'slash' : 'punch' }); if (!superSeq) return; }
        }
      }
    },

    // 🦅 HELANG BESI: 3 serbuan udara sambil menembak, kemudian cakar junam
    gatling(S, tt, dt) {
      const f = S.f, o = S.o;
      if (!S.init) { S.init = 1; S.F = f.facing; S.x0 = f.x; S.pass = -1; }
      const F = S.F;
      dark = 1.3;
      if (tt < 0.3) {
        S.pose = 'superUp';
        if (S.stage === 0) { S.stage = 1; Sfx.play('jump'); Sfx.play('swoosh'); dust(f.x, GROUND, 20, 2); }
        const u = tt / 0.3; f.z = (1 - (1 - u) * (1 - u)) * 250; f.thrust = 1;
        return;
      }
      if (tt < 1.65) {
        const i = Math.min(2, Math.floor((tt - 0.3) / 0.45)), u = clamp((tt - 0.3 - i * 0.45) / 0.45, 0, 1);
        const d = i % 2 ? -F : F;
        if (S.pass !== i) { S.pass = i; Sfx.play('superDive'); }
        const xs = i === 0 ? S.x0 : edgeX(-d), xe = edgeX(d);
        f.x = xs + (xe - xs) * u;
        f.z = 250 - Math.sin(u * Math.PI) * 60;
        f.facing = d; f.rot = -1.1; f.thrust = 1; S.pose = 'jetA';
        if (Math.random() < 0.7) parts.push({ t: 'fire', x: f.x - d * rnd(40, 80), y: f.y - 170 * f.size + rnd(-20, 20), vx: -d * rnd(100, 250), vy: rnd(-60, 60), r: rnd(8, 16), life: 0.3, max: 0.5 });
        const dx = Math.abs(f.x - o.x);
        S.fireT = (S.fireT || 0) - dt;
        if (dx < 460 && S.fireT <= 0) {
          S.fireT = 0.03;
          const pt = Robot.points(f).handF;
          const tx = o.x + rnd(-45, 45), ty = o.y - rnd(50, 320) * o.size;
          const a = Math.atan2(ty - pt.y, tx - pt.x), sp = 2400;
          S.p.push({ k: 'tr', x: pt.x, y: pt.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: Math.hypot(tx - pt.x, ty - pt.y) / sp });
          f.muzzle = 0.05;
          if (Math.random() < 0.45) Sfx.play('shoot');
        }
        S.hitT = (S.hitT || 0) - dt;
        if (dx < 420 && S.hitT <= 0 && S.n1 < (i + 1) * 5) { S.hitT = 0.05; S.n1++; superHit(S, 0.024, { push: 20, stun: 0.5, stop: 0.012, shake: 4 }); }
        return;
      }
      if (tt < 1.92) {
        if (S.stage === 1) { S.stage = 2; f.facing = F; S.dx0 = o.x - F * 220; Sfx.play('superDive'); Sfx.play('swoosh'); }
        S.pose = 'diveKickA'; f.rot = 0; f.thrust = 1;
        const u = (tt - 1.65) / 0.27, e = u * u;
        f.x = S.dx0 + (o.x - F * 70 * o.size - S.dx0) * e;
        f.z = 640 + (Math.max(o.z, 0) + 50 - 640) * e;
        for (let i = 0; i < 2; i++) parts.push({ t: 'fire', x: f.x + rnd(-25, 25), y: f.y - rnd(150, 260) * f.size, vx: rnd(-40, 40), vy: rnd(-300, -120), r: rnd(12, 24), life: 0.4, max: 0.6 });
        return;
      }
      if (o.state === 'down' || o.state === 'getup') { o.koA = 0; setState(o, 'idle', true); }
      superFinal(S, 0.64, { launch: 950 });
      for (let i = 0; i < 3; i++) parts.push({ t: 'slash', x: o.x + (i - 1) * 26, y: o.y - 190 * o.size, a: Math.PI / 2 - 0.25 * F, life: 0.45, max: 0.45, c: '#ffe066' });
      superEnd();
      f.vz = 420; f.vx = -F * 260; f.thrust = 1;
    },

    // 🌪️ PUSARAN: taufan gergasi sedut & pusingkan musuh, kemudian tendangan hempas
    tornado(S, tt, dt) {
      const f = S.f, o = S.o;
      if (!S.init) { S.init = 1; S.F = f.facing; S.tx = clamp(o.x, LEFT + 100, RIGHT - 100); }
      const F = S.F;
      dark = 1.3;
      S.tw = tt < 0.5 ? tt / 0.5 : tt < 2.05 ? 1 : Math.max(0, 1 - (tt - 2.05) / 0.4);
      if (S.tw > 0.3 && S.n2 < 16 && Math.random() < 0.5) {
        S.n2++;
        S.p.push({ k: 'orb', a: rnd(0, 6.3), h: rnd(20, 440), rr: rnd(0.75, 1.15), va: rnd(5, 9) * (Math.random() < 0.5 ? 1 : -1), sa: rnd(0, 6), s: rnd(7, 15), c: pick(['#7a6a58', '#8d99ae', '#5c4a3a', '#b5651d', '#4f6d7a']), life: 9 });
      }
      S.swT = (S.swT || 0) - dt;
      if (S.swT <= 0 && tt < 2.0) { S.swT = 0.28; Sfx.play('swoosh'); }
      shake = Math.max(shake, 3);
      if (tt < 0.5) {
        S.pose = 'magnetUp';
        if (S.stage === 0) { S.stage = 1; Sfx.play('whoosh'); }
        o.vx += (S.tx - o.x) * dt * 8;
      } else if (tt < 1.75) {
        S.pose = 'magnetUp';
        if (S.stage === 1) { S.stage = 2; superHit(S, 0.04, { launch: 300, push: 0, stop: 0.04, shake: 8, sfx: 'kick' }); if (!superSeq) return; S.hold = true; }
        const u = Math.min(1, (tt - 0.5) / 0.5);
        S.hz = 40 + (1 - (1 - u) * (1 - u)) * 120 + Math.sin(tt * 5) * 14;
        S.hx = S.tx + Math.sin(tt * 7) * 55;
        S.hrot = (tt - 0.5) * 13;
        const want = tt < 0.62 ? 0 : Math.min(10, Math.floor((tt - 0.62) / 0.11) + 1);
        while (S.n1 < want) { S.n1++; superHit(S, 0.04, { push: 0, stun: 0.5, stop: 0.012, shake: 4, sfx: 'kick' }); if (!superSeq) return; }
      } else if (tt < 2.05) {
        if (S.stage === 2) { S.stage = 3; S.fx0 = f.x; Sfx.play('jump'); Sfx.play('swoosh'); }
        const u = (tt - 1.75) / 0.3;
        S.hx = S.tx; S.hrot = (tt - 0.5) * 13;
        S.pose = 'kickA';
        f.x = S.fx0 + (S.tx - F * 115 * o.size - S.fx0) * u;
        f.z = (S.hz + 80) * Math.sin(u * Math.PI / 2);
        f.rot = -0.75 * u; f.thrust = 1;
      } else {
        if (S.stage === 3) {
          S.stage = 4; releaseFoe(S, o);
          superFinal(S, 0.56, { slam: true, push: 120 });
          if (!superSeq) return;
          ring(o.x, o.y - 120 * o.size, 'rgba(160,255,255,', 320);
        }
        S.pose = 'kickA'; f.rot *= Math.exp(-dt * 8);
        f.z = Math.max(0, f.z - 1300 * dt);
        if (tt > 2.45) superEnd();
      }
    },

    // 🧲 MAGNETRON: magnet raksasa tarik besi buruk, tarik musuh, kemudian TOLAK!
    magnet(S, tt, dt) {
      const f = S.f, o = S.o;
      if (!S.init) { S.init = 1; S.F = f.facing; }
      const F = S.F;
      dark = 1.3;
      S.mag = Math.min(1, tt / 0.35);
      if (tt < 1.4) {
        S.pose = 'magnetUp';
        if (S.stage === 0) { S.stage = 1; Sfx.play('zap'); Sfx.play('charge'); }
        if (tt > 0.35) {
          const want = Math.min(12, Math.floor((tt - 0.35) / 0.07) + 1);
          while (S.n2 < want) {
            S.n2++;
            const side = S.n2 % 3 === 0 ? 0 : (S.n2 % 2 ? 1 : -1);
            const sx = side ? edgeX(side) : o.x + rnd(-320, 320), sy = side ? rnd(120, 420) : -80;
            S.p.push({ k: 'scrap', sx, sy, x: sx, y: sy, t: 0, dur: 0.32, ox: rnd(-55, 55), oy: rnd(-115, 115), a: rnd(0, 6), va: rnd(-14, 14), s: rnd(14, 24), shape: S.n2 % 3, life: 9 });
            if (S.n2 % 2) Sfx.play('whoosh');
          }
        }
      } else if (tt < 1.75) {
        if (S.stage === 1) { S.stage = 2; S.hold = true; S.px0 = o.x; S.hx = o.x; S.hz = Math.max(20, o.z); Sfx.play('superDive'); Sfx.play('zap'); }
        const u = (tt - 1.4) / 0.35, e = u * u;
        S.hx = S.px0 + (f.x + F * 125 * f.size - S.px0) * e;
        S.hz = 25 + Math.sin(u * Math.PI) * 55;
        S.pose = 'crossW';
      } else {
        if (S.stage === 2) {
          S.stage = 3; releaseFoe(S, o);
          floatText(f.x + F * 60, f.y - 340 * f.size, 'TOLAK!', '#ff5a5a', 46);
          for (const q of S.p) if (q.k === 'scrap') { q.k = 'out'; q.vx = F * rnd(300, 900) + rnd(-200, 200); q.vy = rnd(-700, -200); q.life = 0.55; q.va = rnd(-16, 16); }
          superFinal(S, 0.7, { launch: 650, push: 750 });
          if (!superSeq) return;
          const rx = f.x + F * 90, ry = f.y - 170 * f.size;
          ring(rx, ry, 'rgba(255,90,90,', 420); ring(rx, ry, 'rgba(120,180,255,', 280);
          Sfx.play('zap');
        }
        S.pose = 'tolakA';
        if (tt > 2.3) superEnd();
      }
    },

    // 🔥 TINJU BERAPI MAKSIMUM: penumbuk menyala, 10 tumbukan api, uppercut api, kemudian hentakan api dari langit
    api(S, tt, dt) {
      const f = S.f, o = S.o;
      if (!S.init) { S.init = 1; S.F = f.facing; S.cols = []; S.big = 0; }
      const F = S.F;
      dark = 1.2;
      S.fist = Math.min(1, tt / 0.45);
      for (const c of S.cols) { c.life -= dt; if (c.life > 0 && Math.random() < 0.8) flames(c.x + rnd(-30, 30), GROUND - rnd(0, 300) * Math.min(1, c.life / 0.6), 1, 1.2, 240); }
      S.cols = S.cols.filter(c => c.life > 0);
      if (tt < 0.5) {
        S.pose = 'superW';
        if (S.stage === 0) { S.stage = 1; Sfx.play('charge'); floatText(f.x, f.y - 290 * f.size, 'KAWAL API!', '#ff7a1a', 44); }
        if (Math.random() < 0.9) flames(f.x + rnd(-110, 110) * f.size, GROUND - 6, 2, 1.1, 200);
        fistFire(f, 3);
      } else if (tt < 0.72) {
        S.pose = 'jetA'; f.thrust = 1;
        const tx = clamp(o.x - F * 165 * o.size, LEFT + 30, RIGHT - 30);
        f.x += (tx - f.x) * Math.min(1, dt * 14);
        flames(f.x - F * 60 * f.size, f.y - 150 * f.size, 2, 1, 80);
      } else if (tt < 1.72) {
        const want = Math.min(10, Math.floor((tt - 0.72) / 0.095) + 1);
        while (S.n1 < want) {
          S.n1++;
          S.pose = S.n1 % 2 ? 'jabA' : 'crossA';
          const hx = o.x - F * 30 * o.size, hy = o.y - rnd(150, 240) * o.size;
          superHit(S, 0.035, { push: 20, stun: 0.5, sfx: S.n1 % 3 ? 'punch' : 'kick', shake: 6, x: hx, y: hy });
          if (!superSeq) return;
          flames(hx, hy, 9, 1.1, 160); sparks(hx, hy, '#ffcf4a', 6, 380);
        }
        const tx = clamp(o.x - F * 160 * o.size, LEFT + 30, RIGHT - 30);
        f.x += (tx - f.x) * Math.min(1, dt * 10);
        fistFire(f, 2);
      } else if (tt < 1.95) {
        if (S.stage === 1) {
          S.stage = 2; S.pose = 'upperA';
          superHit(S, 0.1, { push: 0, sfx: 'kick', shake: 12, stop: 0.06 });
          if (!superSeq) return;
          S.hold = true; S.hx = o.x; S.h0 = Math.max(20, o.z); S.hz = S.h0;
          flames(o.x, o.y - 120 * o.size, 20, 1.5, 300); Sfx.play('whoosh');
          floatText(o.x, o.y - 330 * o.size, 'UPPERCUT API!', '#ffb000', 34);
        }
        const u = (tt - 1.72) / 0.23;
        S.hz = S.h0 + (165 - S.h0) * (1 - (1 - u) * (1 - u)); S.hrot = -F * u * 0.5;
        f.z = Math.sin(u * Math.PI) * 50;
      } else if (tt < 2.4) {
        if (S.stage === 2) { S.stage = 3; Sfx.play('charge'); }
        S.pose = 'crossW';
        const u = (tt - 1.95) / 0.45, e = 1 - (1 - u) * (1 - u);
        f.z = 70 * e;
        f.x += (clamp(S.hx - F * 175 * f.size, LEFT + 30, RIGHT - 30) - f.x) * Math.min(1, dt * 8);
        S.hz = 165 + Math.sin(u * Math.PI) * 18;
        S.big = e;
        fistFire(f, 3);
      } else {
        if (S.stage === 3) {
          S.stage = 4; releaseFoe(S, o);
          floatText(S.hx, GROUND - 330, 'HENTAKAN API!', '#ff5a1a', 50);
          superFinal(S, 0.55, { slam: true, push: 120 });
          if (!superSeq) return;
          Sfx.play('superDive');
        }
        S.pose = 'hammerA';
        f.z = Math.max(0, f.z - 900 * dt);
        if (f.z === 0 && S.stage === 4) {
          S.stage = 5; shake += 30; flash = Math.max(flash, 0.7); Sfx.play('explode');
          for (let i = -3; i <= 3; i++) S.cols.push({ x: clamp(o.x + i * 120, LEFT, RIGHT), life: 0.9 + Math.abs(i) * 0.06, max: 1 });
          ring(f.x, GROUND, 'rgba(255,140,40,', 420); flames(f.x, GROUND - 10, 30, 2, 300);
        }
        S.big = Math.max(0, S.big - dt * 1.6);
        if (tt > 3.55) superEnd();
      }
    },

    // 🔺 MEGA SPIKE (TOPI PELANGI, lukisan Syahmi): HOI HOI HOI, hentak bumi, spike meluru, SATU SPIKE MEGA
    boostspike(S, tt, dt) {
      const f = S.f, o = S.o;
      if (!S.init) { S.init = 1; S.F = f.facing; S.sp = []; S.warn = 0; S.big = null; S.stamp = 0; S.wx = o.x; }
      const F = S.F;
      for (const q of S.sp) q.t += dt;
      S.sp = S.sp.filter(q => q.t < q.dur);
      if (S.stage < 3 && o.state !== 'ko') { o.vx = 0; S.wx = clamp(o.x, LEFT + 60, RIGHT - 60); }
      if (tt < 0.75) {
        S.pose = 'superUp'; f.thrust = 1;
        const u = tt / 0.75; f.z = Math.sin(u * Math.PI / 2) * 240;
        const want = Math.min(3, Math.floor(tt / 0.25) + 1);
        while (S.n2 < want) { S.n2++; floatText(clamp(f.x + rnd(-40, 40), 120, W - 120), GROUND - 330 - S.n2 * 40, 'HOI!', S.n2 === 3 ? '#ffe14d' : '#ff5a5a', 34 + S.n2 * 8); Sfx.play('whoosh'); }
        S.warn = u * 0.6;
      } else if (tt < 0.95) {
        S.pose = 'stompA'; f.z = Math.max(0, 240 * (1 - (tt - 0.75) / 0.2));
      } else if (tt < 1.6) {
        if (S.stage === 0) { S.stage = 1; f.z = 0; Sfx.play('boom'); shake = Math.max(shake, 22); dust(f.x, GROUND, 18, 1.8); ring(f.x, GROUND - 6, 'rgba(255,90,90,', 260); }
        S.pose = 'stompA';
        const want = Math.min(5, Math.floor((tt - 0.95) / 0.11) + 1);
        while (S.n1 < want) {
          const i = S.n1++, x0 = f.x + F * 110 * f.size, x1 = S.wx - F * 50 * o.size;
          const x = x0 + (x1 - x0) * (i / 4);
          S.sp.push({ x, h: 110 + i * 28, w: 50 + i * 6, t: 0, dur: 0.55 });
          Sfx.play('kick', 0.7); dust(x, GROUND, 4, 0.9); shake = Math.max(shake, 6);
          superHit(S, 0.04, { push: 0, stun: 0.6, sfx: 'punch', stop: 0.01, shake: 3, x: S.wx, y: GROUND - 120 });
          if (!superSeq) return;
        }
        S.warn = 0.6 + Math.min(0.4, ((tt - 0.95) / 0.65) * 0.4);
      } else if (tt < 1.8) {
        S.pose = 'superW'; S.warn = 1; shake = Math.max(shake, 10);
        if (S.stage === 1) { S.stage = 2; Sfx.play('charge'); }
        if (Math.random() < 0.6) dust(S.wx + rnd(-80, 80), GROUND, 1, 1);
      } else {
        if (S.stage < 3) {
          S.stage = 3; S.warn = 0;
          // 🔺 SATU SPIKE MEGA — paling besar!
          S.big = { x: S.wx, h: 0, w: 210, t: 0 };
          while (S.n1 < 5) { S.n1++; superHit(S, 0.04, { push: 0, stun: 0.5, stop: 0, shake: 2 }); if (!superSeq) return; }
          superFinal(S, 0.8, { launch: 1500, push: 90, sfx: 'boom', x: S.wx, y: GROUND - 160 });
          if (!superSeq) return;
          for (let i = floats.length - 1; i >= 0; i--) if (floats[i].text === 'HYPER!') { floats.splice(i, 1); break; }
          Sfx.play('explode'); Sfx.play('kick');
          flash = Math.max(flash, 0.6); shake = Math.max(shake, 36);
          ring(S.wx, GROUND - 6, 'rgba(255,80,80,', 620); ring(S.wx, GROUND - 6, 'rgba(255,255,255,', 420);
          for (let i = 0; i < 26; i++) parts.push({ t: 'debris', x: S.wx + rnd(-110, 110), y: GROUND - 4, vx: rnd(-620, 620), vy: rnd(-1000, -380), a: rnd(0, 6), va: rnd(-12, 12), s: rnd(8, 18), life: 1.3, max: 1.3, c: '#6b5a48' });
          dust(S.wx, GROUND, 24, 2.2);
          S.stamp = 1.5;
        }
        const b = S.big;
        if (b) { b.t += dt; b.h = b.t < 0.14 ? (b.t / 0.14) * 470 : b.t < 0.95 ? 470 : Math.max(0, 470 * (1 - (b.t - 0.95) / 0.3)); }
        S.stamp = Math.max(0, S.stamp - dt);
        S.pose = tt > 2.2 ? 'win' : 'superUp';
        if (tt > 3.1) { superEnd(); return; }
      }
    },
    // 🧟 SERBUAN ZOMBIE MONSTER: GRRRR! tangan zombie tangkap musuh, kemudian kereta monster hentak dari langit
    zombie(S, tt, dt) {
      const f = S.f, o = S.o;
      if (!S.init) { S.init = 1; S.F = f.facing; S.stampT = 0; S.hands = []; S.truck = null; S.fx0 = f.x; S.landT = 0; }
      const F = S.F;
      S.stampT = Math.max(0, S.stampT - dt);
      if (o.state !== 'ko' && S.stage < 3) { o.vx = 0; if (o.state === 'hurt') o.stun = Math.max(o.stun, o.stateT + 0.3); }
      for (const h of S.hands) h.age += dt;
      if (tt < 0.6) {
        S.pose = 'superUp'; dark = Math.max(dark, 0.5);
        if (S.stage === 0) { S.stage = 1; floatText(clamp(f.x, 160, W - 160), Math.max(150, f.y - 400 * f.size), 'GRRRR!', '#b6ff3a', 56); Sfx.play('thunder'); }
        if (Math.random() < 0.6) smoke(f.x + rnd(-160, 160), GROUND - 10, 1, '150,255,90', 1.6);
      } else if (tt < 1.6) {
        S.pose = 'stompA'; shake = Math.max(shake, 3);
        const want = Math.min(6, Math.floor((tt - 0.6) / 0.15) + 1);
        while (S.n1 < want) {
          const i = S.n1++;
          S.hands.push({ x: clamp(o.x + (i % 2 ? 1 : -1) * (26 + i * 16) * o.size, LEFT, RIGHT), age: 0, k: rnd(0.95, 1.25) });
          dust(o.x, GROUND, 6, 1); Sfx.play('step');
          if (i < 5) { superHit(S, 0.06, { push: 0, stun: 0.6, sfx: 'punch', stop: 0.02, shake: 5, x: o.x + rnd(-30, 30), y: o.y - rnd(60, 160) * o.size }); if (!superSeq) return; }
        }
      } else if (tt < 2.4) {
        if (S.stage === 1) {
          S.stage = 2;
          while (S.n1 < 6) { const i = S.n1++; if (i < 5) { superHit(S, 0.06, { push: 0, stun: 0.6, stop: 0, shake: 2 }); if (!superSeq) return; } }
          S.hideF = f; S.truck = { x: f.x, z: 0, tilt: 0.3 };
          sparks(f.x, f.y - 200 * f.size, f.d.glow, 22, 520); ring(f.x, f.y - 200 * f.size, 'rgba(180,255,90,', 220); Sfx.play('transform'); Sfx.play('jump');
        }
        const u = (tt - 1.6) / 0.8;
        S.truck.x = S.fx0 + (o.x - S.fx0) * u; S.truck.z = Math.sin(u * Math.PI) * 230; S.truck.tilt = 0.3 - u * 0.55;
        if (Math.random() < 0.5) smoke(S.truck.x - F * 120, GROUND - S.truck.z - 150, 1, '150,255,90', 1);
      } else {
        if (S.stage === 2) {
          S.stage = 3; S.truck.x = o.x; S.truck.z = 0; S.truck.tilt = 0; S.landT = 0;
          superFinal(S, 0.7, { launch: 1100, push: 620, sfx: 'boom', x: o.x, y: GROUND - 140 });
          if (!superSeq) return;
          killSuperFloat(); animalStamp(S, 'KING ZOMBIE!', '👑 MONSTER SWAT! 🧟', '#b6ff3a', '#ffffff', '#16330c');
          Sfx.play('explode'); shake = Math.max(shake, 32); flash = Math.max(flash, 0.35);
          dust(o.x, GROUND, 28, 2.4); ring(o.x, GROUND - 6, 'rgba(180,255,90,', 540); ring(o.x, GROUND - 6, 'rgba(255,255,255,', 420);
        }
        S.landT += dt;
        if (S.truck) S.truck.z = Math.sin(Math.min(1, S.landT / 0.45) * Math.PI) * 70;
        if (tt > 3.0 && S.hideF) {
          S.hideF = null; f.x = clamp(S.truck.x, LEFT + 30, RIGHT - 30); f.facing = o.x >= f.x ? 1 : -1; S.truck = null;
          sparks(f.x, f.y - 200 * f.size, f.d.glow, 18, 460); ring(f.x, f.y - 200 * f.size, 'rgba(180,255,90,', 200); Sfx.play('transform');
        }
        S.pose = tt > 3.1 ? 'win' : 'superUp';
        if (tt > 3.7) { superEnd(); return; }
      }
    },
    // 🐘 TSUNAMI GAJAH: PRUUUT! ombak air gergasi, kemudian tapak kaki gajah gergasi
    belalai(S, tt, dt) {
      const f = S.f, o = S.o;
      if (!S.init) { S.init = 1; S.F = f.facing; S.wave = null; S.foot = null; S.stampT = 0; S.hits = 0; S.ht = 0; }
      const F = S.F;
      S.stampT = Math.max(0, S.stampT - dt);
      if (o.state !== 'ko' && S.stage < 4) { o.vx = 0; if (o.state === 'hurt') o.stun = Math.max(o.stun, o.stateT + 0.3); }
      const head = Robot.points(f).head;
      if (tt < 0.6) {
        S.pose = 'superUp';
        if (S.stage === 0) { S.stage = 1; floatText(clamp(head.x, 160, W - 160), head.y - 70, 'PRUUUT!', '#9fe3ff', 48); Sfx.play('charge'); }
        if (Math.random() < 0.3) ring(head.x + F * 40, head.y - 20, 'rgba(160,225,255,', 150);
        shake = Math.max(shake, 4);
      } else if (tt < 1.9) {
        if (S.stage === 1) { S.stage = 2; S.wave = { x: f.x + F * 80, h: 0 }; Sfx.play('whoosh'); Sfx.play('thunder'); }
        S.pose = 'tolakA';
        const w = S.wave; w.x += F * 640 * dt; w.h = Math.min(300, w.h + 900 * dt);
        if (Math.random() < 0.8) splash(w.x, GROUND - w.h * 0.8, 2, '#bfeaff');
        shake = Math.max(shake, 6);
        S.ht -= dt;
        if (Math.abs(w.x - o.x) < 160 && S.hits < 5 && S.ht <= 0) {
          S.ht = 0.1; S.hits++;
          superHit(S, 0.06, { push: 0, stun: 0.6, sfx: 'punch', stop: 0.01, shake: 4, x: o.x, y: o.y - 150 * o.size });
          if (!superSeq) return;
          splash(o.x, o.y - 160 * o.size, 10, '#7fd4ff');
        }
      } else if (tt < 2.5) {
        if (S.stage === 2) {
          S.stage = 3;
          while (S.hits < 5) { S.hits++; superHit(S, 0.06, { push: 0, stun: 0.6, stop: 0, shake: 2 }); if (!superSeq) return; }
          S.foot = { x: clamp(o.x, LEFT + 90, RIGHT - 90), y: -60, slam: 0 }; Sfx.play('charge');
        }
        S.pose = 'superUp';
        const u = (tt - 1.9) / 0.6, ft = S.foot;
        ft.x = clamp(o.x, LEFT + 90, RIGHT - 90);
        ft.y = -60 + (o.y - 330 * o.size + 60) * u * u;
        if (Math.random() < 0.4) dust(ft.x + rnd(-120, 120), GROUND, 1, 1);
        shake = Math.max(shake, 3 + u * 6);
      } else {
        if (S.stage === 3) {
          S.stage = 4; S.foot.y = GROUND - 26;
          superFinal(S, 0.7, { launch: 520, push: 760, sfx: 'boom', x: S.foot.x, y: GROUND - 120 });
          if (!superSeq) return;
          killSuperFloat(); animalStamp(S, 'HENTAKAN GAJAH!', 'PRUUUT! 🐘', '#9fe3ff', '#ffffff', '#0b2a4a');
          Sfx.play('explode'); shake = Math.max(shake, 34); flash = Math.max(flash, 0.5);
          dust(S.foot.x, GROUND, 26, 2.4); ring(S.foot.x, GROUND - 6, 'rgba(255,255,255,', 520); ring(S.foot.x, GROUND - 6, 'rgba(120,200,255,', 640);
          splash(S.foot.x, GROUND - 10, 30, '#7fd4ff');
        }
        S.foot.slam += dt;
        if (S.foot.slam > 0.5) S.foot.y -= 1100 * dt;
        S.pose = tt > 2.9 ? 'win' : 'superUp';
        if (tt > 3.6) { superEnd(); return; }
      }
    },
    // 🐯 AUMAN HARIMAU MALAYA: AUMMM! 6 lintasan kilat, kemudian cakaran gergasi
    cakar(S, tt, dt) {
      const f = S.f, o = S.o;
      if (!S.init) { S.init = 1; S.F = f.facing; S.stampT = 0; S.claw = 0; }
      S.stampT = Math.max(0, S.stampT - dt);
      if (o.state !== 'ko' && S.stage < 3) { o.vx = 0; if (o.state === 'hurt') o.stun = Math.max(o.stun, o.stateT + 0.3); }
      if (tt < 0.7) {
        S.pose = 'tolakA'; dark = Math.max(dark, 0.6); shake = Math.max(shake, 9);
        const h = Robot.points(f).head;
        if (S.stage === 0) { S.stage = 1; floatText(clamp(h.x + S.F * 40, 160, W - 160), h.y - 70, 'AUMMM!', '#ff9f1c', 58); Sfx.play('thunder'); Sfx.play('charge'); }
        if (Math.random() < 0.35) ring(h.x + S.F * 50, h.y, 'rgba(255,170,60,', 260);
      } else if (tt < 1.9) {
        const want = Math.min(6, Math.floor((tt - 0.7) / 0.2) + 1);
        while (S.n1 < want) {
          const i = S.n1++, side = i % 2 === 0 ? S.F : -S.F;
          f.trail.push({ x: f.x, y: f.y, rot: 0, pose: Object.assign({}, f.pose), facing: f.facing, life: 0.3 });
          f.x = clamp(o.x + side * 210 * o.size, LEFT + 30, RIGHT - 30); f.facing = o.x >= f.x ? 1 : -1;
          const hx = o.x, hy = o.y - rnd(150, 240) * o.size;
          clawMarks(hx, hy, -f.facing, 1.3, '#ffb347'); Sfx.play('slash');
          superHit(S, 0.06, { push: 0, stun: 0.6, sfx: 'punch', stop: 0.02, shake: 6, x: hx, y: hy });
          if (!superSeq) return;
        }
        S.pose = S.n1 % 2 ? 'pedangA' : 'pedangB'; f.thrust = 1;
      } else if (tt < 2.3) {
        if (S.stage === 1) { S.stage = 2; Sfx.play('charge'); f.facing = o.x >= f.x ? 1 : -1; }
        S.pose = 'superUp'; f.z = Math.sin(((tt - 1.9) / 0.4) * Math.PI / 2) * 260;
      } else {
        if (S.stage === 2) {
          S.stage = 3; S.claw = 1; S.cx = o.x; S.cy = o.y - 200 * o.size; S.cF = f.facing;
          while (S.n1 < 6) { S.n1++; superHit(S, 0.06, { push: 0, stun: 0.5, stop: 0, shake: 2 }); if (!superSeq) return; }
          superFinal(S, 0.64, { launch: 1150, push: 420, sfx: 'boom', x: S.cx, y: S.cy });
          if (!superSeq) return;
          killSuperFloat(); animalStamp(S, 'AUMMM!', 'CAKAR HARIMAU MALAYA! 🐯', '#ffb347', '#ffffff', '#3a1a00');
          Sfx.play('slash'); Sfx.play('explode'); shake = Math.max(shake, 30);
        }
        S.claw = Math.max(0, S.claw - dt * 1.1);
        f.z = Math.max(0, f.z - 1400 * dt);
        S.pose = tt > 2.8 ? 'win' : 'pedangA';
        if (tt > 3.4) { superEnd(); return; }
      }
    },
    // 🍯 HUJAN MADU: periuk madu gergasi tuang madu, kemudian hentakan perut beruang — BOING!
    madu(S, tt, dt) {
      const f = S.f, o = S.o;
      if (!S.init) { S.init = 1; S.F = f.facing; S.stampT = 0; S.pot = 0; S.drops = []; S.sticky = 0; S.px = clamp(o.x, LEFT + 120, RIGHT - 120); }
      S.stampT = Math.max(0, S.stampT - dt);
      if (o.state !== 'ko' && S.stage < 3) { o.vx = 0; if (o.state === 'hurt') o.stun = Math.max(o.stun, o.stateT + 0.3); }
      for (const q of S.drops) {
        q.vy += 1400 * dt; q.y += q.vy * dt;
        if (q.y > bodyTop(o) + 30 && Math.abs(q.x - o.x) < 70 * o.size) { q.dead = true; splash(q.x, q.y, 3, '#ffb000'); }
        else if (q.y > GROUND - 6) { q.dead = true; splash(q.x, GROUND - 6, 3, '#ffb000'); }
      }
      S.drops = S.drops.filter(q => !q.dead);
      if (tt < 0.5) {
        S.pose = 'superUp'; S.pot = tt / 0.5;
        if (S.stage === 0) { S.stage = 1; floatText(clamp(f.x, 200, W - 200), GROUND - 330, 'HUJAN MADU!', '#ffc84a', 44); Sfx.play('charge'); }
      } else if (tt < 1.7) {
        S.pose = 'superUp'; S.pot = 1;
        S.px += (clamp(o.x, LEFT + 120, RIGHT - 120) - S.px) * Math.min(1, dt * 3);
        for (let i = 0; i < 2; i++) S.drops.push({ x: S.px + rnd(-32, 32), y: 192, vy: rnd(100, 300), r: rnd(7, 12) });
        S.sticky = Math.min(1, S.sticky + dt * 1.2);
        const want = Math.min(8, Math.floor((tt - 0.5) / 0.15) + 1);
        while (S.n1 < want) { S.n1++; superHit(S, 0.04, { push: 0, stun: 0.6, sfx: 'tick', stop: 0, shake: 2, x: o.x + rnd(-30, 30), y: bodyTop(o) + 40 }); if (!superSeq) return; Sfx.play('step', 0.5); }
      } else if (tt < 2.25) {
        if (S.stage === 1) { S.stage = 2; Sfx.play('jump'); S.fx0 = f.x; while (S.n1 < 8) { S.n1++; superHit(S, 0.04, { push: 0, stun: 0.6, stop: 0, shake: 1 }); if (!superSeq) return; } }
        S.pot = Math.max(0, 1 - (tt - 1.7) / 0.3);
        const u = (tt - 1.7) / 0.55, tx = clamp(o.x - S.F * 150 * o.size, LEFT + 30, RIGHT - 30);
        S.pose = 'jump'; f.x = S.fx0 + (tx - S.fx0) * u; f.z = Math.sin(u * Math.PI) * 260;
      } else {
        if (S.stage === 2) {
          S.stage = 3; f.z = 0;
          superFinal(S, 1 - 8 * 0.04, { launch: 1050, push: 640, sfx: 'boom' });
          if (!superSeq) return;
          killSuperFloat(); animalStamp(S, 'BOING!', 'HUJAN MADU! 🍯', '#ffc84a', '#ffffff', '#4a2a00');
          Sfx.play('explode'); shake = Math.max(shake, 28); splash(o.x, o.y - 150 * o.size, 30, '#ffb000');
        }
        S.sticky = Math.max(0, S.sticky - dt * 2);
        S.pose = tt > 2.7 ? 'win' : 'chargeA';
        if (tt > 3.3) { superEnd(); return; }
      }
    },
    // 🦘 LOMPATAN BULAN: BOING BOING BOING, lompat sampai ke bulan, jatuh dengan tendangan berkembar
    lompat(S, tt, dt) {
      const f = S.f, o = S.o;
      if (!S.init) { S.init = 1; S.F = f.facing; S.stampT = 0; S.moon = 0; S.warn = 0; }
      S.stampT = Math.max(0, S.stampT - dt);
      if (o.state !== 'ko' && S.stage < 4) { o.vx = 0; if (o.state === 'hurt') o.stun = Math.max(o.stun, o.stateT + 0.3); }
      if (tt < 0.9) {
        const k = Math.min(2, Math.floor(tt / 0.3)), u = (tt - k * 0.3) / 0.3;
        f.z = Math.sin(u * Math.PI) * (90 + k * 60); S.pose = 'jump'; S.moon = Math.min(1, tt / 0.9);
        if (S.n2 < k + 1) { S.n2++; floatText(clamp(f.x, 120, W - 120), GROUND - 300 - S.n2 * 30, 'BOING!', '#ffe066', 30 + S.n2 * 8); Sfx.play('jump'); dust(f.x, GROUND, 6, 1); }
      } else if (tt < 1.35) {
        if (S.stage === 0) { S.stage = 1; Sfx.play('swoosh'); dust(f.x, GROUND, 14, 1.6); }
        const u = (tt - 0.9) / 0.45; f.z = u * u * 1000; f.thrust = 1; S.pose = 'superUp'; S.moon = 1;
      } else if (tt < 1.85) {
        if (S.stage === 1) { S.stage = 2; S.kx = clamp(o.x - S.F * 90 * o.size, LEFT + 30, RIGHT - 30); }
        f.z = 1100; f.x = S.kx; S.pose = 'superUp'; S.moon = 1; S.warn = (tt - 1.35) / 0.5; S.wx = o.x;
      } else if (tt < 2.05) {
        if (S.stage === 2) { S.stage = 3; Sfx.play('swoosh'); f.facing = o.x >= f.x ? 1 : -1; }
        const u = (tt - 1.85) / 0.2; f.z = 1100 * (1 - u) + Math.max(o.z, 0) * u; S.pose = 'flykickA'; S.warn = 1; S.wx = o.x;
        f.trail.push({ x: f.x, y: f.y, rot: 0, pose: Object.assign({}, f.pose), facing: f.facing, life: 0.2 });
      } else {
        if (S.stage === 3) {
          S.stage = 4; S.warn = 0; f.z = Math.max(0, o.z);
          superHit(S, 0.06, { push: 0, stun: 0.5, sfx: 'kick', stop: 0.02, shake: 8 }); if (!superSeq) return;
          superHit(S, 0.06, { push: 0, stun: 0.5, sfx: 'kick', stop: 0.02, shake: 8 }); if (!superSeq) return;
          superFinal(S, 0.88, { launch: 1250, push: 520, sfx: 'boom' });
          if (!superSeq) return;
          killSuperFloat(); animalStamp(S, 'LOMPATAN BULAN!', 'BOING BOING! 🦘', '#ffe066', '#ffffff', '#3a2a00');
          Sfx.play('explode'); shake = Math.max(shake, 32); dust(f.x, GROUND, 24, 2.2); ring(o.x, GROUND - 6, 'rgba(255,240,150,', 520);
        }
        S.moon = Math.max(0, S.moon - dt); f.z = Math.max(0, f.z - 1200 * dt);
        S.pose = tt > 2.6 ? 'win' : 'flykickA';
        if (tt > 3.3) { superEnd(); return; }
      }
    },
    // ⛏️ TUMBUKAN GERUDI LANGIT (GERUDI PERKASA): 6 tumbukan gerudi, uppercut terbang sampai ke awan,
    // kemudian menjunam terbalik dari awan & gerudi musuh dari atas
    gerudi(S, tt, dt) {
      const f = S.f, o = S.o;
      if (!S.init) { S.init = 1; S.F = f.facing; S.cloud = 0; S.warn = 0; S.glint = 0; S.stampT = 0; f.drillFast = true; }
      S.stampT = Math.max(0, S.stampT - dt);
      dark = Math.max(0.45, dark - dt * 3);
      if (o.state !== 'ko' && S.stage < 7) { o.vx = 0; if (o.state === 'hurt') o.stun = Math.max(o.stun, o.stateT + 0.3); }
      const drillSparks = n => { const pts = Robot.points(f); sparks(pts.handF.x + S.F * 40 * f.size, pts.handF.y, '#ffd27a', n, 520); };
      if (tt < 0.3) {
        S.pose = 'chargeA'; f.thrust = 1;
        const tx = o.x - S.F * 70 * (f.size + o.size);
        f.x += clamp(tx - f.x, -1600 * dt, 1600 * dt);
        if (S.stage === 0) { S.stage = 1; Sfx.play('swoosh'); floatText(clamp(f.x, 160, W - 160), GROUND - 330, 'VRRRRRM!', '#ffd27a', 36); }
        if (Math.random() < 0.6) dust(f.x - S.F * 40, GROUND, 1, 0.8);
      } else if (tt < 0.9) {
        const want = Math.min(6, Math.floor((tt - 0.3) / 0.1) + 1);
        while (S.n1 < want) {
          S.n1++; S.pose = S.n1 % 2 ? 'jabA' : 'crossA';
          superHit(S, 0.035, { push: 10, stun: 0.5, sfx: 'punch', stop: 0.02, shake: 5 }); if (!superSeq) return;
          drillSparks(8);
        }
        shake = Math.max(shake, 3);
      } else if (tt < 1.05) {
        if (S.stage === 1) {
          S.stage = 2; S.pose = 'upperA';
          superHit(S, 0.05, { push: 0, stun: 1.4, sfx: 'kick', stop: 0.06, shake: 12 }); if (!superSeq) return;
          drillSparks(18); Sfx.play('swoosh');
          S.ox = clamp(o.x, 250, W - 250); // musuh terhuyung-hayang ke tengah supaya junaman nampak
        }
        f.z = ((tt - 0.9) / 0.15) * 80; f.thrust = 1;
      } else if (tt < 1.45) {
        // ⬆️ terbang sampai ke awan
        if (S.stage === 2) { S.stage = 3; floatText(clamp(f.x, 160, W - 160), 175, 'KE AWAN!', '#ffffff', 44); dust(f.x, GROUND, 16, 1.8); }
        const u = (tt - 1.05) / 0.4; f.z = 80 + u * u * 1120; f.thrust = 1; S.pose = 'superUp';
        S.cloud = Math.min(1, S.cloud + dt * 4);
        f.trail.push({ x: f.x, y: f.y, rot: 0, pose: Object.assign({}, f.pose), facing: f.facing, life: 0.22 });
        if (GROUND - f.z < 230 && !S.burst) { S.burst = 1; cloudBurst(f.x, 70, 26); Sfx.play('boom', 0.6); shake = Math.max(shake, 10); }
        o.x += (S.ox - o.x) * Math.min(1, dt * 5);
      } else if (tt < 2.0) {
        // ☁️ di dalam awan: gerudi berkilat (amaran), bayang di bawah musuh
        o.x += (S.ox - o.x) * Math.min(1, dt * 6);
        if (S.stage === 3) { S.stage = 4; Sfx.play('charge'); }
        S.kx = clamp(o.x - S.F * 430, LEFT + 40, RIGHT - 40);
        f.z = 1250; f.x = S.kx; S.pose = 'superUp'; S.cloud = 1;
        S.warn = (tt - 1.45) / 0.55; S.wx = o.x; S.glint = S.warn;
        shake = Math.max(shake, 2 + S.warn * 4);
      } else if (tt < 2.25) {
        // ⬇️ menjunam menyerong dari awan macam komet, gerudi ke depan
        if (S.stage === 4) { S.stage = 5; Sfx.play('superDive'); S.glint = 0; cloudBurst(S.kx, 80, 16); f.facing = o.x >= S.kx ? 1 : -1; S.F = f.facing; S.ex = o.x - S.F * 120 * o.size; }
        const u = (tt - 2.0) / 0.25, e = Math.pow(u, 1.4);
        f.x = S.kx + (S.ex - S.kx) * e; f.z = 1250 + (95 - 1250) * e;
        f.rot = -0.85; S.pose = 'jabA'; S.warn = 1; S.wx = o.x; f.thrust = 1;
        f.trail.push({ x: f.x, y: f.y, rot: f.rot, pose: Object.assign({}, f.pose), facing: f.facing, life: 0.22 });
        if (Math.random() < 0.9) parts.push({ t: 'smoke', x: f.x - S.F * rnd(0, 60), y: f.y - 180 * f.size + rnd(-40, 40), vx: -S.F * rnd(60, 200), vy: rnd(-120, -30), r: rnd(12, 22), life: 0.5, max: 0.7, c: '245,248,255' });
      } else if (tt < 2.75) {
        // gerudi musuh 6 kali (dua tangan gerudi bergilir)
        if (S.stage === 5) { S.stage = 6; S.warn = 0; Sfx.play('explode'); shake = Math.max(shake, 18); floatText(clamp(o.x, 160, W - 160), 150, 'VRRRRRRR!', '#ffd27a', 40); }
        f.rot = -0.7 + Math.sin(tt * 70) * 0.03; f.z = 95 + Math.sin(tt * 60) * 4; f.x = S.ex;
        const want = Math.min(6, Math.floor((tt - 2.25) / 0.075) + 1);
        while (S.n2 < want) {
          S.n2++; S.pose = S.n2 % 2 ? 'crossA' : 'jabA';
          const hy = o.y - 230 * o.size;
          superHit(S, 0.03, { push: 0, stun: 0.6, sfx: 'punch', stop: 0.015, shake: 7, x: o.x - S.F * 30 * o.size, y: hy }); if (!superSeq) return;
          sparks(o.x - S.F * 30 * o.size, hy, '#ffd27a', 10, 600);
          for (let j = 0; j < 3; j++) parts.push({ t: 'debris', x: o.x + rnd(-30, 30), y: hy, vx: rnd(-320, 320), vy: rnd(-520, -200), a: rnd(0, 6), va: rnd(-12, 12), s: rnd(5, 9), life: 0.8, max: 0.8, c: '#9aa5b8' });
        }
      } else {
        if (S.stage === 6) {
          S.stage = 7;
          superFinal(S, 0.56, { launch: 1150, push: 420, sfx: 'boom' });
          if (!superSeq) return;
          killSuperFloat(); animalStamp(S, 'TUMBUKAN GERUDI LANGIT!', 'VRRRRM! KABOOM! ⛏️', '#ffd23f', '#ffffff', '#3a2400');
          Sfx.play('explode'); shake = Math.max(shake, 30); dust(f.x, GROUND, 26, 2.4); ring(f.x, GROUND - 6, 'rgba(255,210,120,', 520);
          for (let j = 0; j < 16; j++) parts.push({ t: 'debris', x: f.x + rnd(-60, 60), y: GROUND - 10, vx: rnd(-420, 420), vy: rnd(-900, -400), a: rnd(0, 6), va: rnd(-12, 12), s: rnd(8, 16), life: 1.3, max: 1.3, c: '#7a6a58' });
        }
        f.rot = f.rot < 0 ? Math.min(0, f.rot + dt * 4) : 0; f.z = Math.max(0, f.z - 900 * dt);
        S.cloud = Math.max(0, S.cloud - dt * 1.2);
        S.pose = tt > 3.2 ? 'win' : 'jump';
        if (tt > 3.7) { f.drillFast = false; superEnd(); return; }
      }
    },
    // ⚔️ PANAWAN PETI MAKSIMUM (ROBOT 1000 PENDEKAR): langit api & ais, 1000 bola api + 1000 bola ais,
    // kemudian serangan MAKSIMUM — 1000 damage (bila pemain guna)
    apiais(S, tt, dt) {
      const f = S.f, o = S.o;
      if (!S.init) { S.init = 1; S.F = f.facing; S.fb = []; S.count = 0; S.orb = 0; S.sky = 0; S.maks = 0; }
      dark = 1.2; S.sky = Math.min(1, S.sky + dt * 2.5);
      const HITS = 16, FR = 0.028;
      if (S.stage < 5 && o.state !== 'ko') o.vx = 0;
      if (tt < 0.5) {
        S.pose = 'superUp'; f.thrust = 1;
        if (S.stage === 0) { S.stage = 1; Sfx.play('charge'); floatText(clamp(f.x, 240, W - 240), GROUND - 340, 'PANAWAN PETI MAKSIMUM!', '#ffe14d', 38); }
        f.z = (tt / 0.5) * 80;
        const pts = Robot.points(f);
        flames(pts.handF.x, pts.handF.y, 2, 0.8 * f.size, 80); frost(pts.handB.x, pts.handB.y, 2);
      } else if (tt < 2.0) {
        S.pose = 'petirA'; f.z = 80 + Math.sin(tt * 5) * 6; f.thrust = 1;
        const pts = Robot.points(f);
        flames(pts.handF.x, pts.handF.y, 1, 0.7 * f.size, 60); frost(pts.handB.x, pts.handB.y, 1);
        const want = Math.min(56, Math.floor((tt - 0.5) / 0.026) + 1);
        while (S.n2 < want) {
          const i = S.n2++, el = i % 2 ? 'ice' : 'fire', hit = i % 3 === 1 && S.fb.filter(b => b.hit).length + S.n1 < HITS;
          const tx = hit ? o.x + rnd(-35, 35) : clamp(o.x + rnd(-330, 330), LEFT, RIGHT);
          const ty = hit ? o.y - rnd(110, 250) * o.size : GROUND - 4;
          // bola api datang dari kiri, bola ais dari kanan
          S.fb.push({ el, sx: tx + (el === 'fire' ? -1 : 1) * rnd(120, 320), sy: rnd(-90, -30), tx, ty, t: 0, dur: rnd(0.32, 0.46), r: rnd(13, 22), hit, a: rnd(0, 6) });
          if (i % 5 === 0) Sfx.play(el === 'ice' ? 'freeze' : 'whoosh', 0.6);
        }
        S.count = Math.min(1000, Math.round(((tt - 0.5) / 1.4) * 1000));
      } else if (tt < 2.6) {
        // ⚡ cas: BOLA AIS PALING BESAR + bola api gergasi di atas kepala, penumbuk jadi MEGA
        S.count = 1000;
        if (S.stage < 3) {
          S.stage = 3; Sfx.play('superCharge');
          while (S.n1 < HITS) { S.n1++; superHit(S, FR, { push: 20, stun: 0.5, sfx: 'boom', stop: 0.01, shake: 4 }); if (!superSeq) return; }
        }
        const u = (tt - 2.0) / 0.6;
        S.pose = 'megaW'; f.thrust = 1; f.z = Math.max(0, 80 * (1 - u * 1.4));
        S.orb = Math.min(1, u * 1.6); S.k = 1 + Math.pow(Math.max(0, (u - 0.45) / 0.55), 1.2) * 6.5;
        S.ox = clamp(f.x + S.F * 40, 210, W - 210); S.oy = 135;
        // undur sedikit supaya ada ruang untuk meluru
        const bx = clamp(o.x - S.F * 400 * o.size, LEFT + 30, RIGHT - 30);
        f.x += (bx - f.x) * Math.min(1, dt * 3);
        flames(S.ox - 50 * S.orb, S.oy + rnd(-40, 40) * S.orb, 2, 1.4, 160); frost(S.ox + 55 * S.orb, S.oy + rnd(-40, 40) * S.orb, 3);
        shake = Math.max(shake, 3 + u * 9);
        if (S.stage === 3 && u > 0.5) { S.stage = 3.5; Sfx.play('charge'); }
      } else if (tt < 2.85) {
        // 🚀 meluru dengan penumbuk mega, bola api & ais terbang bersama
        if (S.stage < 4) { S.stage = 4; Sfx.play('swoosh'); Sfx.play('whoosh'); S.ox0 = S.ox; S.oy0 = S.oy; }
        S.pose = 'jetA'; f.thrust = 1; f.z = 0; S.k = 7.5;
        const tx = clamp(o.x - S.F * 250 * o.size, LEFT + 30, RIGHT - 30);
        f.x += (tx - f.x) * Math.min(1, dt * 16);
        const u = (tt - 2.6) / 0.25, e = u * u;
        S.ox = S.ox0 + (o.x - S.ox0) * e; S.oy = S.oy0 + (o.y - 170 * o.size - S.oy0) * e;
        S.orb = 1 + u * 0.35;
        flames(S.ox - 40, S.oy, 3, 1.6, 140); frost(S.ox + 40, S.oy, 3);
      } else {
        if (S.stage === 4) {
          S.stage = 5; S.orb = 0; S.pose = 'megaA';
          while (S.n1 < HITS) { S.n1++; superHit(S, FR, { push: 0, stun: 0.5, stop: 0, shake: 2 }); if (!superSeq) return; }
          // 💥 MAKSIMUM: serangan PALING BESAR — pemain = tepat 1000 damage
          const h = { launch: 1250, push: 520, sfx: 'boom', stop: 0.3 };
          if (f.isP) h.dmg = 1000 / (f.dmgMult * o.defMult);
          superFinal(S, 1 - HITS * FR, h);
          if (!superSeq) return;
          for (let i = floats.length - 1; i >= 0; i--) if (floats[i].text === 'HYPER!') { floats.splice(i, 1); break; }
          Sfx.play('explode'); Sfx.play('freeze'); Sfx.play('kick');
          flash = Math.max(flash, 0.85); shake = Math.max(shake, 42);
          const hx = o.x, hy = o.y - 170 * o.size;
          megaShock(hx, hy, 3.6);
          flames(hx - 50, hy, 50, 2.6, 420); ice(hx + 50, hy, 30);
          ring(hx, hy, 'rgba(255,120,30,', 700); ring(hx, hy, 'rgba(150,230,255,', 560); ring(hx, GROUND - 6, 'rgba(255,255,255,', 820); ring(hx, hy, 'rgba(255,255,255,', 380);
          for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; parts.push({ t: 'spark', x: hx, y: hy, vx: Math.cos(a) * 1250, vy: Math.sin(a) * 1250, life: 0.7, max: 0.7, c: i % 2 ? '#bff6ff' : '#ff9a3c', w: 8 }); }
          for (let i = 0; i < 22; i++) parts.push({ t: 'debris', x: hx + rnd(-90, 90), y: GROUND - 4, vx: rnd(-560, 560), vy: rnd(-900, -300), a: rnd(0, 6), va: rnd(-10, 10), s: rnd(7, 16), life: 1.2, max: 1.2, c: '#6b5a48' });
          S.maks = 1.6; S.mx = W / 2 + clamp(hx - W / 2, -50, 50);
        }
        S.maks = Math.max(0, S.maks - dt);
        S.k = Math.max(1, (S.k || 1) - dt * 8);
        if (tt > 3.4) S.pose = 'win';
        if (tt > 4.2) { superEnd(); return; }
      }
      // bola api & bola ais jatuh
      for (const b of S.fb) {
        b.t += dt; b.a += dt * 6; const u = Math.min(1, b.t / b.dur);
        b.x = b.sx + (b.tx - b.sx) * u; b.y = b.sy + (b.ty - b.sy) * u;
        if (b.el === 'fire') { if (Math.random() < 0.5) flames(b.x, b.y, 1, 0.8, 60); } else if (Math.random() < 0.4) frost(b.x, b.y, 1);
        if (u >= 1) {
          b.dead = true;
          if (b.el === 'fire') flames(b.x, b.y, 6, 1, 200); else ice(b.x, b.y, 3);
          if (b.hit && S.n1 < HITS) {
            S.n1++;
            superHit(S, FR, b.el === 'ice' ? { freeze: 0.5, push: 0, sfx: 'shatter', stop: 0.01, shake: 4, x: b.x, y: b.y } : { push: 15, stun: 0.5, sfx: 'boom', stop: 0.01, shake: 5, x: b.x, y: b.y });
            if (!superSeq) return;
          } else if (Math.random() < 0.3) Sfx.play(b.el === 'ice' ? 'shatter' : 'boom', 0.25);
        }
      }
      S.fb = S.fb.filter(b => !b.dead);
    },
    // 🔥 1000 KAWAL API: langit merah, 1000 bola api jatuh, kemudian bola api gergasi
    api1000(S, tt, dt) {
      const f = S.f, o = S.o;
      if (!S.init) { S.init = 1; S.F = f.facing; S.fb = []; S.cols = []; S.count = 0; S.orb = 0; S.sky = 0; }
      const F = S.F;
      dark = 1.3; S.sky = Math.min(1, S.sky + dt * 2.5);
      for (const c of S.cols) { c.life -= dt; if (c.life > 0 && Math.random() < 0.7) flames(c.x + rnd(-30, 30), GROUND - rnd(0, 300) * Math.min(1, c.life / 0.6), 1, 1.2, 240); }
      S.cols = S.cols.filter(c => c.life > 0);
      const HITS = 14;
      if (tt < 0.5) {
        S.pose = 'superUp'; f.thrust = 1;
        if (S.stage === 0) { S.stage = 1; Sfx.play('charge'); floatText(clamp(f.x, 200, W - 200), GROUND - 330, '1000 KAWAL API!', '#ff7a1a', 46); }
        f.z = (tt / 0.5) * 70;
        if (Math.random() < 0.9) flames(f.x + rnd(-120, 120) * f.size, GROUND - 6, 2, 1.1, 220);
        fistFire(f, 3);
      } else if (tt < 2.05) {
        S.pose = 'petirA'; f.z = 70 + Math.sin(tt * 5) * 6; f.thrust = 1;
        fistFire(f, 2);
        const want = Math.min(52, Math.floor((tt - 0.5) / 0.03) + 1);
        while (S.n2 < want) {
          const i = S.n2++, hit = i % 3 === 1 && S.fb.filter(b => b.hit).length + S.n1 < HITS;
          const tx = hit ? o.x + rnd(-35, 35) : clamp(o.x + rnd(-330, 330), LEFT, RIGHT);
          const ty = hit ? o.y - rnd(110, 250) * o.size : GROUND - 4;
          S.fb.push({ sx: tx + rnd(-220, 220), sy: rnd(-90, -30), tx, ty, t: 0, dur: rnd(0.34, 0.48), r: rnd(13, 24), hit });
          if (i % 5 === 0) Sfx.play('whoosh');
        }
        S.count = Math.min(1000, Math.round(((tt - 0.5) / 1.45) * 1000));
        if (S.stage === 1 && tt > 1.1) { S.stage = 2; for (let i = -1; i <= 1; i++) S.cols.push({ x: clamp(o.x + i * 190, LEFT, RIGHT), life: 0.8, max: 0.8 }); Sfx.play('boom', 0.6); }
      } else if (tt < 2.55) {
        S.count = 1000;
        if (S.stage < 3) {
          S.stage = 3; Sfx.play('superCharge');
          while (S.n1 < HITS) { S.n1++; superHit(S, 0.03, { push: 20, stun: 0.5, sfx: 'boom', stop: 0.01, shake: 4 }); if (!superSeq) return; }
          floatText(clamp(f.x, 210, W - 210), GROUND - 240, 'BOLA API GERGASI!', '#ffb000', 40);
        }
        S.pose = 'superUp'; f.z = 70; f.thrust = 1;
        S.orb = Math.min(1, (tt - 2.05) / 0.4);
        S.ox = f.x; S.oy = f.y - 250 * f.size;
        flames(S.ox + rnd(-60, 60) * S.orb, S.oy + rnd(-40, 40) * S.orb, 2, 1.4, 160);
      } else if (tt < 2.85) {
        if (S.stage === 3) { S.stage = 4; Sfx.play('swoosh'); S.ox0 = S.ox; S.oy0 = S.oy; }
        S.pose = 'throwA';
        const u = (tt - 2.55) / 0.3, e = u * u;
        S.ox = S.ox0 + (o.x - S.ox0) * e; S.oy = S.oy0 + (o.y - 150 * o.size - S.oy0) * e;
        S.orb = 1 + u * 0.25;
        flames(S.ox, S.oy, 3, 1.5, 120);
      } else {
        if (S.stage === 4) {
          S.stage = 5; S.orb = 0;
          if (S.n1 < HITS) { while (S.n1 < HITS) { S.n1++; superHit(S, 0.03, { push: 0, stun: 0.5, stop: 0, shake: 2 }); if (!superSeq) return; } }
          superFinal(S, 0.58, { launch: 950, push: 300 });
          if (!superSeq) return;
          Sfx.play('explode');
          for (let i = -3; i <= 3; i++) S.cols.push({ x: clamp(o.x + i * 120, LEFT, RIGHT), life: 0.9 + Math.abs(i) * 0.06, max: 1 });
          ring(o.x, GROUND, 'rgba(255,120,30,', 460); flames(o.x, o.y - 150 * o.size, 40, 2.2, 360);
          floatText(clamp(f.x, 160, W - 160), GROUND - 250, '1000 API!', '#ff5a1a', 50);
        }
        S.pose = 'win'; f.z = Math.max(0, f.z - 500 * dt);
        if (tt > 3.6) superEnd();
      }
      // bola api jatuh
      for (const b of S.fb) {
        b.t += dt; const u = Math.min(1, b.t / b.dur);
        b.x = b.sx + (b.tx - b.sx) * u; b.y = b.sy + (b.ty - b.sy) * u;
        if (Math.random() < 0.5) flames(b.x, b.y, 1, 0.8, 60);
        if (u >= 1) {
          b.dead = true;
          flames(b.x, b.y, 6, 1, 200);
          if (b.hit && S.n1 < HITS) {
            S.n1++;
            superHit(S, 0.03, { push: 15, stun: 0.5, sfx: S.n1 % 2 ? 'boom' : 'punch', stop: 0.01, shake: 5, x: b.x, y: b.y });
            if (!superSeq) return;
            sparks(b.x, b.y, '#ffcf4a', 6, 380);
          } else if (Math.random() < 0.3) Sfx.play('boom', 0.25);
        }
      }
      S.fb = S.fb.filter(b => !b.dead);
    },

    // 👊 TUMBUKAN MEGA: penumbuk membesar jadi SANGAT GERGASI, kemudian SATU tumbukan sahaja — KEPUM!
    mega(S, tt, dt) {
      const f = S.f, o = S.o;
      if (!S.init) { S.init = 1; S.F = f.facing; S.k = 1; S.kepum = 0; }
      const F = S.F;
      dark = 1.3;
      const hand = () => Robot.points(f).handF;
      if (o.state === 'hurt' || o.state === 'idle' || o.state === 'walk') { o.vx = 0; if (o.state === 'hurt') o.stun = Math.max(o.stun, o.stateT + 0.3); }
      if (tt < 1.1) {
        // kumpul tenaga: penumbuk membesar
        S.pose = 'megaW'; S.k = 1 + Math.pow(tt / 1.1, 1.3) * 5;
        if (S.stage === 0) { S.stage = 1; Sfx.play('charge'); }
        if (tt > 0.55 && S.stage === 1) { S.stage = 2; Sfx.play('superCharge'); }
        if (Math.random() < 0.95) { const h = hand(), a = rnd(0, Math.PI * 2), dd = rnd(110, 210); parts.push({ t: 'spark', x: h.x + Math.cos(a) * dd, y: h.y + Math.sin(a) * dd, vx: -Math.cos(a) * dd * 5, vy: -Math.sin(a) * dd * 5, life: 0.2, max: 0.4, c: Math.random() < 0.5 ? '#ffd23f' : '#ffffff', w: 4 }); }
        shake = Math.max(shake, 2 + tt * 6);
        const tx = clamp(o.x - F * 330 * o.size, LEFT + 30, RIGHT - 30);
        f.x += (tx - f.x) * Math.min(1, dt * 4);
      } else if (tt < 1.3) {
        // meluru ke depan
        S.pose = 'jetA'; f.thrust = 1; S.k = 6;
        const tx = clamp(o.x - F * 250 * o.size, LEFT + 30, RIGHT - 30);
        f.x += (tx - f.x) * Math.min(1, dt * 16);
      } else {
        if (S.stage === 2) {
          // 💥 KEPUM! satu tumbukan sahaja
          S.stage = 3; S.pose = 'megaA';
          const hx = o.x - F * 40 * o.size, hy = o.y - 190 * o.size;
          superFinal(S, 1.0, { launch: 1100, push: 820, sfx: 'boom' });
          if (!superSeq) return;
          // KEPUM! ganti tulisan 'HYPER!' supaya tak bertindih
          for (let i = floats.length - 1; i >= 0; i--) if (floats[i].text === 'HYPER!') { floats.splice(i, 1); break; }
          Sfx.play('explode'); Sfx.play('kick'); flash = Math.max(flash, 0.5); shake = Math.max(shake, 30);
          megaShock(hx, hy, 2.6); ring(hx, GROUND - 6, 'rgba(255,255,255,', 560); ring(hx, hy, 'rgba(255,122,26,', 460);
          for (let i = 0; i < 18; i++) parts.push({ t: 'debris', x: hx + rnd(-70, 70), y: GROUND - 4, vx: rnd(-460, 460), vy: rnd(-760, -260), a: rnd(0, 6), va: rnd(-10, 10), s: rnd(6, 14), life: 1.1, max: 1.1, c: '#6b5a48' });
          S.kepum = 1.1; S.kx = clamp(hx + F * 60, 170, W - 170);
        }
        S.kepum = Math.max(0, S.kepum - dt);
        S.k = Math.max(1, S.k - dt * 7);
        if (tt > 1.9) S.pose = 'win';
        if (tt > 2.6) { superEnd(); return; }
      }
    },

    // 🪼 HENTAKAN ERASE JELLYFISH: tembak jellyfish ke atas, hujan jellyfish menyengat, jellyfish gergasi menghentak & 'erase' musuh
    jelly(S, tt, dt) {
      const f = S.f, o = S.o;
      if (!S.init) { S.init = 1; S.up = []; S.fall = []; S.count = 0; S.big = 0; S.n3 = 0; S.bx = o.x; S.by = -160; }
      const HITS = 14;
      dark = 1.4;
      const sting = (x, y) => {
        S.n1++;
        superHit(S, 0.03, { push: 12, stun: 0.5, sfx: S.n1 % 2 ? 'zap' : 'punch', stop: 0.01, shake: 4, x, y });
        if (!superSeq) return false;
        parts.push({ t: 'zap', x, y: y - 40, x2: x + rnd(-25, 25), y2: y + 40, c: pick(JELLY_C), life: 0.15, max: 0.15 });
        return true;
      };
      if (tt < 0.45) { S.pose = 'superUp'; f.z = (tt / 0.45) * 60; }
      else if (tt < 2.2) {
        S.pose = Math.floor(tt * 8) % 2 ? 'superUp' : 'jellyA'; f.z = 60 + Math.sin(tt * 4) * 8;
        const wantUp = Math.min(34, Math.floor((tt - 0.45) / 0.05) + 1), pts = Robot.points(f);
        while (S.n2 < wantUp) { S.n2++; S.up.push({ x: pts.handF.x + rnd(-12, 12), y: pts.handF.y, vy: -rnd(1200, 1550), r: rnd(10, 16), c: pick(JELLY_C), a: rnd(0, 6) }); if (S.n2 % 3 === 0) Sfx.play('shoot', 0.5); }
        if (tt > 0.8) {
          const wantF = Math.min(42, Math.floor((tt - 0.8) / 0.033) + 1);
          while (S.n3 < wantF) {
            const i = S.n3++, hit = i % 3 === 1 && S.fall.filter(b => b.hit).length + S.n1 < HITS;
            const tx = hit ? o.x + rnd(-30, 30) : clamp(o.x + rnd(-320, 320), LEFT, RIGHT);
            const ty = hit ? o.y - rnd(110, 250) * o.size : GROUND - 8;
            S.fall.push({ x: tx + rnd(-50, 50), y: rnd(-90, -30), tx, ty, vy: rnd(450, 650), r: rnd(12, 20), c: pick(JELLY_C), a: rnd(0, 6), hit });
          }
        }
        S.count = Math.min(500, Math.round(((tt - 0.45) / 1.75) * 500));
      } else if (tt < 2.95) {
        S.count = 500;
        if (S.stage < 3) { S.stage = 3; Sfx.play('superCharge'); while (S.n1 < HITS) { if (!sting(o.x, o.y - 190 * o.size)) return; } }
        S.pose = 'superUp'; f.z = Math.max(0, f.z - 150 * dt);
        // jellyfish gergasi turun, naik sedikit, kemudian HENTAK ke bawah atas musuh
        S.big = Math.min(1, (tt - 2.2) / 0.4);
        const hov = o.y - 430 * o.size, slamY = o.y - 150 * o.size;
        S.bx = o.x;
        if (tt < 2.62) S.by = -160 + (hov + 160) * (1 - Math.pow(1 - S.big, 2));
        else if (tt < 2.82) S.by = hov - 45 * Math.sin(((tt - 2.62) / 0.2) * Math.PI / 2);
        else { const u = Math.min(1, (tt - 2.82) / 0.13); S.by = hov - 45 + (slamY - hov + 45) * u * u; if (!S.slamSfx) { S.slamSfx = 1; Sfx.play('superCharge'); } }
        if (o.state === 'hurt') o.stun = Math.max(o.stun, o.stateT + 0.3);
        if (S.big > 0.6 && Math.random() < dt * 14) {
          parts.push({ t: 'zap', x: S.bx + rnd(-70, 70), y: S.by + 80, x2: o.x + rnd(-30, 30), y2: o.y - rnd(80, 260) * o.size, c: pick(JELLY_C), life: 0.15, max: 0.15 });
          if (Math.random() < 0.5) Sfx.play('zap', 0.5);
        }
      } else {
        if (S.stage === 3) {
          S.stage = 4;
          while (S.n1 < HITS) { if (!sting(o.x, o.y - 190 * o.size)) return; }
          const ex = o.x, ey = o.y - 170 * o.size;
          superFinal(S, 0.58, { launch: 900, push: 260, sfx: 'zap' });
          if (!superSeq) return;
          // 💥 HENTAKAN: gegaran tanah + gelombang
          Sfx.play('explode'); Sfx.play('shatter', 0.7); flash = Math.max(flash, 0.3); shake = Math.max(shake, 22);
          for (let i = 0; i < 10; i++) parts.push({ t: 'zap', x: S.bx + rnd(-90, 90), y: S.by + 60, x2: ex + rnd(-60, 60), y2: GROUND - rnd(0, 300) * o.size, c: pick(JELLY_C), big: true, life: 0.3, max: 0.3 });
          ring(ex, GROUND - 6, 'rgba(255,255,255,', 460); ring(ex, GROUND - 6, 'rgba(255,122,217,', 320);
          sparks(ex, GROUND - 10, '#ffd6f5', 22, 700);
          // ✖ ERASE: musuh "dipadam" sekejap — pecah jadi kepingan piksel
          S.erase = 0.01; S.px = [];
          for (let i = 0; i < 46; i++) S.px.push({ x: ex + rnd(-55, 55) * o.size, y: ey + rnd(-150, 150) * o.size, vx: rnd(-420, 420), vy: rnd(-520, 120), s: rnd(7, 15), c: pick(['#ffffff', '#ffffff', '#ff7ad9', '#7df9ff', o.d.main]), life: rnd(0.5, 0.9) });
          floatText(clamp(f.x, 200, W - 200), GROUND - 260, 'HENTAKAN ERASE!', '#ff7ad9', 40);
          S.stamp = 0.9; S.sx2 = clamp(ex, 150, W - 150);
        }
        // musuh hilang (erase) kemudian muncul semula
        if (S.erase > 0) S.erase = tt < 3.0 ? Math.min(1, S.erase + dt * 9) : tt < 3.3 ? 1 : Math.max(0, 1 - (tt - 3.3) / 0.25);
        for (const q of S.px || []) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 900 * dt; q.life -= dt; }
        if (S.px) S.px = S.px.filter(q => q.life > 0);
        S.stamp = Math.max(0, (S.stamp || 0) - dt);
        S.big = Math.max(0, S.big - dt * 2.5); S.by -= 500 * dt;
        S.pose = 'win'; f.z = Math.max(0, f.z - 400 * dt);
        if (tt > 3.65) { superEnd(); return; }
      }
      for (const b of S.up) { b.y += b.vy * dt; b.a += dt * 6; }
      S.up = S.up.filter(b => b.y > -80);
      for (const b of S.fall) {
        b.a += dt * 6; b.vy = Math.min(b.vy + 600 * dt, 1000);
        b.x += (b.tx - b.x) * Math.min(1, dt * 3); b.y += b.vy * dt;
        if (b.y >= b.ty) {
          b.dead = true; sparks(b.x, b.y, b.c, 5, 300);
          if (b.hit && S.n1 < HITS) { if (!sting(b.x, b.y)) return; }
          else if (Math.random() < 0.25) Sfx.play('zap', 0.25);
        }
      }
      S.fall = S.fall.filter(b => !b.dead);
    },

    // ❄️ 1200 PELINDUNG AIS: kubah ais, 1200 perisai ais terbang, musuh beku, perisai ais gergasi
    ais1200(S, tt, dt) {
      const f = S.f, o = S.o;
      if (!S.init) { S.init = 1; S.F = f.facing; S.sh = []; S.count = 0; S.dome = 0; S.snow = 0; S.big = 0; S.cage = 0; }
      const F = S.F, HITS = 14;
      dark = 1.1; S.snow = Math.min(1, S.snow + dt * 2);
      const hitOne = (x, y) => {
        S.n1++;
        superHit(S, 0.03, S.n1 >= HITS ? { freeze: 1.6, push: 0, sfx: 'shatter', stop: 0.03, shake: 7, x, y } : { push: 12, stun: 0.5, sfx: S.n1 % 2 ? 'shatter' : 'punch', stop: 0.01, shake: 4, x, y });
        return !!superSeq;
      };
      if (tt < 0.5) {
        S.pose = 'superUp';
        if (S.stage === 0) { S.stage = 1; Sfx.play('freeze'); }
        S.dome = Math.min(1, tt / 0.35);
        if (Math.random() < 0.6) ice(f.x + rnd(-120, 120) * f.size, GROUND - rnd(20, 300) * f.size, 1);
      } else if (tt < 2.1) {
        S.pose = Math.floor(tt * 7) % 2 ? 'aisA' : 'aisW';
        S.dome = 1;
        const want = Math.min(48, Math.floor((tt - 0.5) / 0.033) + 1);
        while (S.n2 < want) {
          const i = S.n2++, hit = i % 3 === 1 && S.sh.filter(b => b.hit).length + S.n1 < HITS;
          const a = rnd(-1.3, 1.3), sx = f.x + F * Math.cos(a) * 120 * f.size, sy = f.y - 170 * f.size + Math.sin(a) * 170 * f.size;
          const tx = hit ? o.x + rnd(-30, 30) : clamp(o.x + rnd(-260, 260), LEFT, RIGHT);
          const ty = hit ? o.y - rnd(90, 260) * o.size : GROUND - rnd(150, 420);
          S.sh.push({ sx, sy, tx, ty, t: 0, dur: rnd(0.3, 0.45), r: rnd(12, 22), a: rnd(0, 6), va: rnd(-14, 14), lift: rnd(60, 160), hit });
          if (i % 4 === 0) Sfx.play('whoosh', 0.6);
        }
        S.count = Math.min(1200, Math.round(((tt - 0.5) / 1.5) * 1200));
      } else if (tt < 2.65) {
        S.count = 1200;
        if (S.stage < 3) {
          S.stage = 3; Sfx.play('superCharge');
          while (S.n1 < HITS) { if (!hitOne(o.x, o.y - 190 * o.size)) return; }
        }
        S.pose = 'aisA';
        S.dome = Math.max(0, 1 - (tt - 2.1) / 0.3);
        S.cage = Math.min(1, (tt - 2.1) / 0.35);
        S.big = Math.min(1, (tt - 2.1) / 0.45);
        S.bx = f.x + F * 135 * f.size; S.by = f.y - 205 * f.size; S.ba = (S.ba || 0) + dt * 3;
        if (Math.random() < 0.5) sparks(S.bx + rnd(-90, 90) * S.big, S.by + rnd(-90, 90) * S.big, '#dff8ff', 1, 200);
      } else if (tt < 2.95) {
        if (S.stage === 3) { S.stage = 4; Sfx.play('swoosh'); S.bx0 = S.bx; S.by0 = S.by; }
        S.pose = 'throwA';
        const u = (tt - 2.65) / 0.3, e = u * u;
        S.bx = S.bx0 + (o.x - S.bx0) * e; S.by = S.by0 + (o.y - 170 * o.size - S.by0) * e; S.ba += dt * 18;
        S.big = 1 + u * 0.2;
      } else {
        if (S.stage === 4) {
          S.stage = 5; S.big = 0; S.cage = 0;
          while (S.n1 < HITS) { if (!hitOne(o.x, o.y - 190 * o.size)) return; }
          superFinal(S, 0.58, { launch: 950, push: 300, sfx: 'shatter' });
          if (!superSeq) return;
          Sfx.play('explode'); Sfx.play('freeze');
          ice(o.x, o.y - 160 * o.size, 40); ice(o.x, GROUND - 60, 16);
          ring(o.x, o.y - 160 * o.size, 'rgba(200,245,255,', 480); sparks(o.x, o.y - 160 * o.size, '#ffffff', 30, 700);
          flash = Math.max(flash, 0.35);
          floatText(clamp(f.x, 160, W - 160), GROUND - 260, '1200 AIS!', '#bff6ff', 50);
        }
        S.pose = 'win';
        if (tt > 3.6) {
          superEnd();
          if (f.state !== 'ko') raiseIce(f, true);
          return;
        }
      }
      // perisai ais kecil terbang
      for (const b of S.sh) {
        b.t += dt; const u = Math.min(1, b.t / b.dur);
        b.x = b.sx + (b.tx - b.sx) * u; b.y = b.sy + (b.ty - b.sy) * u - Math.sin(u * Math.PI) * b.lift; b.a += b.va * dt;
        if (u >= 1) {
          b.dead = true;
          ice(b.x, b.y, 2);
          if (b.hit && S.n1 < HITS) {
            if (!hitOne(b.x, b.y)) return;
            sparks(b.x, b.y, '#dff8ff', 6, 380);
          } else if (Math.random() < 0.25) Sfx.play('shatter', 0.3);
        }
      }
      S.sh = S.sh.filter(b => !b.dead);
    },

    // 💥 HENTAKAN 1000 LASER: hentak bumi, 1000 laser dari langit, hentakan gergasi + tiang laser
    laser1000(S, tt, dt) {
      const f = S.f, o = S.o;
      if (!S.init) { S.init = 1; S.F = f.facing; S.beams = []; S.count = 0; }
      const F = S.F, HITS = 10, LC = ['#5ff6ff', '#ff4df0', '#7dff6b', '#ffe066', '#ffffff'];
      dark = 1.6;
      for (const b of S.beams) b.life -= dt;
      S.beams = S.beams.filter(b => b.life > 0);
      const slam = (frac, big) => {
        shake += big ? 26 : 16; flash = Math.max(flash, big ? 0.6 : 0.35); Sfx.play('explode');
        ring(f.x, GROUND, 'rgba(95,246,255,', big ? 460 : 300); sparks(f.x, GROUND - 6, '#5ff6ff', big ? 30 : 18, 700);
        parts.push({ t: 'crack', x: f.x, life: 2.6, max: 2.6, pts: [-1, 1].map(dir => { const a = [[f.x, GROUND + 4]]; let x = f.x; while (x > -20 && x < W + 20) { x += dir * rnd(30, 60); a.push([x, GROUND + 4 + rnd(-4, 26)]); } return a; }) });
      };
      if (tt < 0.45) {
        S.pose = 'superUp'; f.thrust = 1;
        if (S.stage === 0) { S.stage = 1; Sfx.play('charge'); floatText(clamp(f.x, 230, W - 230), GROUND - 340, 'HENTAKAN 1000 LASER!', '#5ff6ff', 44); }
        f.z = Math.sin(Math.min(1, tt / 0.45) * Math.PI / 2) * 110;
      } else if (tt < 0.7) {
        S.pose = 'hammerA';
        f.z = Math.max(0, 110 * (1 - (tt - 0.45) / 0.2));
        if (f.z === 0 && S.stage === 1) {
          S.stage = 2; slam(0.12, false);
          superHit(S, 0.12, { push: 30, stun: 0.6, sfx: 'boom', shake: 10, stop: 0.05 });
          if (!superSeq) return;
          floatText(clamp(f.x, 160, W - 160), GROUND - 200, 'HENTAKAN!', '#ffffff', 40);
        }
      } else if (tt < 2.05) {
        if (S.stage === 1) { S.stage = 2; superHit(S, 0.12, { push: 0, stun: 0.6, stop: 0, shake: 2 }); if (!superSeq) return; }
        f.z = 0; S.pose = 'petirA';
        S.count = Math.min(1000, Math.round(((tt - 0.7) / 1.3) * 1000));
        const want = Math.min(45, Math.floor((tt - 0.7) / 0.03) + 1);
        while (S.n2 < want) {
          S.n2++;
          const tx = o.x + rnd(-40, 40), ty = o.y - rnd(70, 260) * o.size, sx = clamp(o.x + rnd(-380, 380), -40, W + 40);
          S.beams.push({ x0: sx, y0: -30, x1: tx, y1: ty, life: 0.14, max: 0.14, w: rnd(5, 10), c: pick(LC) });
          if (S.n2 % 3 === 0) { const pt = Robot.points(f).handF; S.beams.push({ x0: pt.x, y0: pt.y, x1: tx, y1: ty, life: 0.12, max: 0.12, w: 7, c: pick(LC) }); }
          sparks(tx, ty, '#ffffff', 2, 300);
          if (S.n2 % 4 === 0) Sfx.play('zap');
        }
        const hw = Math.min(HITS, Math.floor((tt - 0.7) / 0.13) + 1);
        while (S.n1 < hw) {
          S.n1++;
          superHit(S, 0.03, { push: 10, stun: 0.5, stop: 0.01, shake: 4, sfx: 'zap' });
          if (!superSeq) return;
        }
      } else if (tt < 2.5) {
        S.count = 1000;
        if (S.stage === 2) {
          S.stage = 3; Sfx.play('superCharge');
          while (S.n1 < HITS) { S.n1++; superHit(S, 0.03, { push: 0, stun: 0.5, stop: 0, shake: 2 }); if (!superSeq) return; }
          floatText(clamp(f.x, 200, W - 200), GROUND - 200, 'HENTAKAN GERGASI!', '#ffe066', 40);
        }
        S.pose = 'superUp'; f.thrust = 1;
        f.z = Math.sin(Math.min(1, (tt - 2.05) / 0.35) * Math.PI / 2) * 100;
        f.x += (clamp(o.x - F * 150 * o.size, LEFT + 30, RIGHT - 30) - f.x) * Math.min(1, dt * 6);
        const pt = Robot.points(f).handF; sparks(pt.x, pt.y, pick(LC), 2, 300);
      } else {
        S.pose = 'hammerA';
        f.z = Math.max(0, f.z - 1100 * dt);
        if (f.z === 0 && S.stage === 3) {
          S.stage = 4; slam(0.58, true);
          for (let i = -3; i <= 3; i++) S.beams.push({ x0: clamp(o.x + i * 120, LEFT, RIGHT), y0: -40, x1: clamp(o.x + i * 120, LEFT, RIGHT), y1: GROUND, life: 0.8 + Math.abs(i) * 0.05, max: 0.9, w: i ? 26 : 46, c: LC[(i + 3) % LC.length], pillar: true });
          superFinal(S, 0.58, { launch: 1000, push: 300 });
          if (!superSeq) return;
          floatText(clamp(f.x, 200, W - 200), GROUND - 250, '1000 LASER!', '#5ff6ff', 50);
        }
        if (tt > 3.4) superEnd();
      }
    },

    // 👊 1000 TUMBUKAN SUPER WARNA GERHANA: gerhana, 1000 tumbukan berwarna, penumbuk gerhana gergasi
    gerhana1000(S, tt, dt) {
      const f = S.f, o = S.o;
      if (!S.init) { S.init = 1; S.F = f.facing; S.ex = clamp((f.x + o.x) / 2, 220, W - 220); S.ey = 140; S.count = 0; S.big = 0; S.fist = 0; }
      const F = S.F, HITS = 14;
      dark = 2;
      S.fist = Math.min(1, tt / 0.5);
      if (tt < 0.6) {
        S.pose = 'superW';
        if (S.stage === 0) { S.stage = 1; Sfx.play('superCharge'); floatText(clamp(f.x, 200, W - 200), GROUND - 330, '1000 TUMBUKAN!', '#ff4df0', 46); }
        if (Math.random() < 0.8) { const pt = Robot.points(f).handF; sparks(pt.x, pt.y, pick(RAINBOW), 2, 260); }
      } else if (tt < 0.8) {
        S.pose = 'jetA'; f.thrust = 1;
        const tx = clamp(o.x - F * 160 * o.size, LEFT + 30, RIGHT - 30);
        f.x += (tx - f.x) * Math.min(1, dt * 14);
      } else if (tt < 2.1) {
        const tx = clamp(o.x - F * 160 * o.size, LEFT + 30, RIGHT - 30);
        f.x += (tx - f.x) * Math.min(1, dt * 10);
        S.pose = Math.floor(tt / 0.05) % 2 ? 'jabA' : 'crossA';
        S.count = Math.min(1000, Math.round(((tt - 0.8) / 1.25) * 1000));
        const hx = o.x - F * rnd(10, 50) * o.size, hy = o.y - rnd(110, 260) * o.size, c = pick(RAINBOW);
        parts.push({ t: 'spark', x: hx, y: hy, vx: -F * rnd(-200, 500), vy: rnd(-300, 300), life: 0.25, max: 0.25, c, w: rnd(3, 6) });
        const want = Math.min(HITS, Math.floor((tt - 0.8) / 0.09) + 1);
        while (S.n1 < want) {
          S.n1++;
          superHit(S, 0.03, { push: 0, stun: 0.5, stop: 0.01, shake: 5, sfx: S.n1 % 2 ? 'punch' : 'kick', x: hx, y: hy });
          if (!superSeq) return;
          ring(hx, hy, `rgba(${rgbOf(c)},`, 90); sparks(hx, hy, c, 6, 420);
        }
      } else if (tt < 2.5) {
        S.count = 1000;
        if (S.stage === 1) {
          S.stage = 2; Sfx.play('charge');
          while (S.n1 < HITS) { S.n1++; superHit(S, 0.03, { push: 0, stun: 0.5, stop: 0, shake: 2 }); if (!superSeq) return; }
        }
        S.pose = 'crossW'; S.big = Math.min(1, (tt - 2.1) / 0.3);
        f.x += (clamp(o.x - F * 190 * o.size, LEFT + 30, RIGHT - 30) - f.x) * Math.min(1, dt * 8);
      } else {
        S.pose = 'crossA';
        if (S.stage === 2) {
          S.stage = 3;
          const hx = o.x, hy = o.y - 170 * o.size;
          superFinal(S, 0.58, { launch: 1100, push: 420 });
          if (!superSeq) return;
          RAINBOW.forEach((c, i) => ring(hx, hy, `rgba(${rgbOf(c)},`, 160 + i * 70));
          floatText(clamp(f.x, 260, W - 260), GROUND - 250, 'SUPER WARNA GERHANA!', '#ffe066', 44);
        }
        S.big = Math.max(0, S.big - dt * 2);
        if (tt > 3.25) superEnd();
      }
    },

    // ⚡ PEDANG HALILINTAR: petir masuk pedang, 5 tetakan kilat, tetakan halilintar
    pedangkilat(S, tt, dt) {
      const f = S.f, o = S.o;
      if (!S.init) { S.init = 1; S.sword = 0; S.big = 0; }
      dark = 1.7;
      if (tt < 0.65) {
        S.pose = 'superUp';
        if (S.stage === 0) { S.stage = 1; Sfx.play('saber'); floatText(clamp(f.x, 230, W - 230), GROUND - 340, 'PEDANG HALILINTAR!', '#9fe0ff', 46); }
        S.sword = Math.min(1, tt / 0.35);
        if (tt > 0.3 && S.n2 < 1) { S.n2 = 1; const tp = swordTip(f, S); addBoltTo(tp.x, tp.y, true); Sfx.play('thunder'); shake += 10; }
        if (tt > 0.5 && S.n2 < 2) { S.n2 = 2; const tp = swordTip(f, S); addBoltTo(tp.x, tp.y, false); Sfx.play('zap'); }
      } else if (tt < 1.65) {
        S.sword = 1;
        const want = Math.min(5, Math.floor((tt - 0.65) / 0.2) + 1);
        while (S.n1 < want) {
          S.n1++;
          f.trail.push({ x: f.x, y: f.y, rot: 0, pose: Object.assign({}, f.pose), facing: f.facing, life: 0.35 });
          const side = f.x < o.x ? 1 : -1;
          f.x = clamp(o.x + side * 175 * o.size, LEFT + 30, RIGHT - 30);
          f.facing = o.x >= f.x ? 1 : -1;
          S.pose = S.n1 % 2 ? 'pedangA' : 'pedangB';
          parts.push({ t: 'slash', x: o.x, y: o.y - 190 * o.size, a: rnd(-0.9, 0.9), life: 0.45, max: 0.45, c: S.col });
          addBolt(S, o.x + rnd(-20, 20), false);
          Sfx.play('slash'); Sfx.play('zap');
          superHit(S, 0.06, { push: 0, stun: 0.5, stop: 0.03, shake: 7 });
          if (!superSeq) return;
        }
      } else if (tt < 2.15) {
        if (S.stage === 1) { S.stage = 2; Sfx.play('saber'); f.x = clamp(o.x - f.facing * 200 * o.size, LEFT + 30, RIGHT - 30); f.facing = o.x >= f.x ? 1 : -1; }
        const u = (tt - 1.65) / 0.5;
        S.pose = 'kilatW'; f.z = Math.sin(Math.min(1, u * 1.4) * Math.PI / 2) * 40; f.thrust = 1;
        S.big = Math.min(0.8, u * 1.1);
        const want = u > 0.75 ? 2 : u > 0.35 ? 1 : 0;
        while ((S.n3 || 0) < want) {
          S.n3 = (S.n3 || 0) + 1;
          const tp = swordTip(f, S); addBoltTo(tp.x, Math.max(10, tp.y), true);
          addBolt(S, o.x + rnd(-40, 40), false);
          Sfx.play('thunder');
          superHit(S, 0.06, { push: 0, stun: 0.6, stop: 0.03, shake: 9, y: o.y - 200 * o.size });
          if (!superSeq) return;
        }
      } else {
        S.pose = 'pedangA';
        if (S.stage === 2) {
          S.stage = 3;
          while (S.n1 < 5) { S.n1++; superHit(S, 0.06, { push: 0, stun: 0.5, stop: 0, shake: 2 }); if (!superSeq) return; }
          while ((S.n3 || 0) < 2) { S.n3 = (S.n3 || 0) + 1; superHit(S, 0.06, { push: 0, stun: 0.5, stop: 0, shake: 2 }); if (!superSeq) return; }
          Sfx.play('slash'); Sfx.play('thunder');
          parts.push({ t: 'slash', x: o.x, y: o.y - 190 * o.size, a: Math.PI / 2 - 0.15 * f.facing, life: 0.8, max: 0.8, big: true, c: S.col });
          addBolt(S, o.x, true); addBolt(S, o.x - 110, false); addBolt(S, o.x + 110, false);
          superFinal(S, 0.58, { launch: 950, slam: true });
          if (!superSeq) return;
          floatText(clamp(f.x, 200, W - 200), GROUND - 250, 'HALILINTAR!', '#ffffff', 50);
        }
        f.z = Math.max(0, f.z - 700 * dt);
        if (tt > 2.6 && S.stage === 3) { S.stage = 4; addBolt(S, f.x + rnd(-200, 200), false); }
        if (tt > 2.85) superEnd();
      }
      if (S.sword > 0.5 && Math.random() < 0.7) {
        const tp = swordTip(f, S), k = Math.random();
        parts.push({ t: 'spark', x: tp.hx + (tp.x - tp.hx) * k, y: tp.hy + (tp.y - tp.hy) * k, vx: rnd(-300, 300), vy: rnd(-300, 300), life: 0.2, max: 0.2, c: '#cfefff', w: rnd(2, 4) });
      }
    },

    // ⚙️ GERGAJI: gergaji gergasi mengisar musuh, membesar & meletup
    cakera(S, tt, dt) {
      const f = S.f, o = S.o;
      if (!S.init) { S.init = 1; S.F = f.facing; S.saw = { x: f.x, y: f.y - 340 * f.size, r: 0, a: 0, spd: 8, glow: 0.15 }; }
      const F = S.F, sw = S.saw;
      dark = 1.3;
      if (sw) sw.a += sw.spd * dt;
      const rim = n => { for (let i = 0; i < n; i++) { const a = rnd(0, Math.PI * 2); parts.push({ t: 'spark', x: sw.x + Math.cos(a) * sw.r, y: sw.y + Math.sin(a) * sw.r, vx: -Math.sin(a) * 700 + rnd(-80, 80), vy: Math.cos(a) * 700 + rnd(0, 200), life: 0.3, max: 0.3, c: pick(['#ffd27a', '#ff9f1c', '#ffffff']), w: rnd(2, 4) }); } };
      if (tt < 0.4) {
        S.pose = 'magnetUp';
        if (S.stage === 0) { S.stage = 1; Sfx.play('saber'); Sfx.play('charge'); }
        sw.x = f.x + F * 8; sw.y = f.y - 345 * f.size; sw.r = 115 * (tt / 0.4); sw.spd = 8 + tt * 50;
        if (Math.random() < 0.6) rim(1);
      } else if (tt < 0.7) {
        S.pose = 'crossA';
        if (S.stage === 1) { S.stage = 2; Sfx.play('swoosh'); S.sx0 = sw.x; S.sy0 = sw.y; }
        const u = (tt - 0.4) / 0.3;
        sw.x = S.sx0 + (o.x - S.sx0) * u; sw.y = S.sy0 + (o.y - 170 * o.size - S.sy0) * u; sw.r = 115; sw.spd = 30;
      } else if (tt < 1.75) {
        S.pose = 'tolakA';
        sw.x = o.x - F * 10; sw.y = o.y - 170 * o.size; sw.spd = 34; sw.glow = 0.3;
        shake = Math.max(shake, 4);
        rim(3);
        const want = Math.min(10, Math.floor((tt - 0.7) / 0.1) + 1);
        while (S.n1 < want) { S.n1++; superHit(S, 0.035, { push: 15, stun: 0.5, stop: 0.012, shake: 5, sfx: S.n1 % 3 ? 'slash' : 'saber' }); if (!superSeq) return; }
      } else if (tt < 2.05) {
        S.pose = 'tolakA';
        if (S.stage === 2) { S.stage = 3; Sfx.play('charge'); }
        const u = (tt - 1.75) / 0.3;
        sw.x = o.x - F * 10; sw.y = o.y - 170 * o.size; sw.r = 115 + u * 65; sw.spd = 34 + u * 30; sw.glow = 0.3 + u * 0.5;
        shake = Math.max(shake, 6);
        rim(5);
      } else {
        if (S.stage === 3) {
          S.stage = 4;
          const bx = sw.x, by = sw.y;
          S.saw = null;
          for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; S.p.push({ k: 'out', disc: true, x: bx, y: by, vx: Math.cos(a) * rnd(600, 900), vy: Math.sin(a) * rnd(600, 900) - 250, a: 0, va: 30, s: 26, life: 0.45 }); }
          Sfx.play('shatter');
          superFinal(S, 0.65, { launch: 950 });
          if (!superSeq) return;
        }
        S.pose = 'tolakA';
        if (tt > 2.5) superEnd();
      }
    },

    // 🌑 RAJA GERHANA: gerhana di langit, 10 bayang robot menyerang, kemudian sinar gerhana
    gerhana(S, tt, dt) {
      const f = S.f, o = S.o;
      if (!S.init) {
        S.init = 1; S.F = f.facing;
        S.ex = clamp((f.x + o.x) / 2, 220, W - 220); S.ey = 140;
        const poses = ['jetA', 'flykickA', 'crossA'];
        S.g = CHARS.filter(c => c.power !== 'semua' && !c.secret).map((c, i) => ({
          d: Object.assign({}, c.d), ikon: c.ikon, t0: 0.65 + i * 0.13, dir: i % 2 ? -1 : 1, hit: false, started: false,
          pose: Object.assign({}, BASE, POSE[poses[i % 3]]), lift: i % 3 === 1 ? 60 : 0
        }));
      }
      dark = 2;
      f.z = Math.min(1, tt / 0.4) * 130 + Math.sin(tt * 4) * 8;
      if (tt < 0.6) {
        S.pose = 'superUp';
        if (S.stage === 0) { S.stage = 1; Sfx.play('superCharge'); }
      } else if (tt < 2.1) {
        S.pose = 'win';
        for (const g of S.g) {
          const u = (tt - g.t0) / 0.3;
          if (u >= 0 && !g.started) { g.started = true; Sfx.play('swoosh'); }
          if (u >= 0.5 && !g.hit) {
            g.hit = true;
            superHit(S, 0.04, { push: 0, stun: 0.5, stop: 0.02, shake: 6 });
            if (!superSeq) return;
            floatText(o.x + rnd(-30, 30), o.y - 330 * o.size, g.ikon, '#ffffff', 40);
          }
        }
      } else if (tt < 2.45) {
        S.pose = 'petirA';
        if (S.stage === 1) { S.stage = 2; Sfx.play('beam'); Sfx.play('thunder'); }
        S.beam = Math.min(1, (tt - 2.1) / 0.12);
        shake = Math.max(shake, 8);
        if (Math.random() < 0.8) sparks(o.x + rnd(-40, 40), o.y - rnd(40, 300) * o.size, '#ff5a7a', 2, 400);
      } else {
        if (S.stage === 2) {
          S.stage = 3;
          if (o.state === 'down' || o.state === 'getup') { o.koA = 0; setState(o, 'idle', true); }
          superFinal(S, 0.6, { launch: 1000 });
          if (!superSeq) return;
        }
        S.beam = Math.max(0, 1 - (tt - 2.45) / 0.35);
        S.pose = 'win';
        if (tt > 2.9) superEnd();
      }
    },
  });

  function updateSuperParts(S, dt) {
    const o = S.o;
    for (const q of S.p) {
      if (q.k === 'up') { q.x += q.vx * dt; q.y += q.vy * dt; if (q.y < -120) q.dead = true; if (Math.random() < 0.5) parts.push({ t: 'smoke', x: q.x, y: q.y + 10, vx: 0, vy: 30, r: 5, life: 0.4, max: 0.6, c: '220,220,230' }); }
      else if (q.k === 'down' || q.k === 'big') {
        q.vx = (o.x - q.x) * 3;
        q.x += q.vx * dt; q.y += q.vy * dt;
        if (Math.random() < 0.6) parts.push({ t: 'smoke', x: q.x, y: q.y - 16, vx: 0, vy: -30, r: q.k === 'big' ? 12 : 5, life: 0.4, max: 0.6, c: '220,220,230' });
        const hitY = o.y - (q.k === 'big' ? 260 : 300) * o.size;
        if (q.y >= hitY && Math.abs(q.x - o.x) < (q.k === 'big' ? 120 : 75) * o.size) {
          q.dead = true;
          if (q.k === 'down') { superHit(S, 0.035, { push: 40, stun: 0.4, sfx: 'boom', stop: 0.015, shake: 5, x: q.x, y: q.y }); boom(q.x, q.y, 0.55); }
          else superFinal(S, 0.51);
        } else if (q.y > GROUND) { q.dead = true; boom(q.x, GROUND - 6, 0.5); }
      } else if (q.k === 'tr') {
        q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt;
        if (q.life <= 0) { q.dead = true; sparks(q.x, q.y, '#ffe066', 2, 260); }
      } else if (q.k === 'orb') {
        q.a += q.va * dt; q.sa += 8 * dt;
        if (S.tw <= 0) q.dead = true;
      } else if (q.k === 'scrap') {
        q.a += q.va * dt;
        const tx = o.x + q.ox * o.size, ty = o.y - 190 * o.size + q.oy * o.size;
        if (!q.stuck) {
          q.t += dt; const u = Math.min(1, q.t / q.dur), e = u * u;
          q.x = q.sx + (tx - q.sx) * e; q.y = q.sy + (ty - q.sy) * e;
          if (u >= 1) {
            q.stuck = true; q.va *= 0.1;
            sparks(tx, ty, '#cfe0ff', 6, 300);
            superHit(S, 0.025, { push: 0, stun: 0.6, stop: 0.015, shake: 4, sfx: 'block', x: tx, y: ty });
          }
        } else { q.x = tx; q.y = ty; }
      } else if (q.k === 'out') {
        q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 1800 * dt; q.a += q.va * dt; q.life -= dt;
        if (q.life <= 0 || q.y > GROUND + 20) q.dead = true;
      } else { q.life -= dt; if (q.life <= 0) q.dead = true; }
    }
    S.p = S.p.filter(q => !q.dead);
  }

  function doKO(l) {
    if (phase === 'ko') return;
    if (superSeq) superEnd();
    phase = 'ko'; phaseT = 0;
    loser = l; winner = l === P ? E : P;
    setState(l, 'ko', true);
    l.vehicle = false; l.burrow = false;
    l.vx = (l.x < winner.x ? -1 : 1) * 200;
    l.facing = l.x < winner.x ? 1 : -1;
    l.rot = 0;
    slow = 0.3; shake = 20; flash = 0.6;
    Sfx.play('explode');
    boom(l.x, l.y - 200 * l.size, 1.6);
  }

  function timeOver() {
    timeUp = true;
    const pp = P.hp / P.maxHp, ep = E.hp / E.maxHp;
    doKO(pp >= ep ? E : P);
  }

  function animPose(f, dt) {
    const tp = poseFor(f);
    const rate = isAttack(f) || f.state === 'super' ? 42 : f.state === 'hurt' || f.state === 'dodge' || f.state === 'air' ? 30 : 13;
    const a = 1 - Math.exp(-dt * rate);
    for (const kk in tp) f.pose[kk] += (tp[kk] - f.pose[kk]) * a;
  }
  function poseFor(f) {
    const p = Object.assign({}, BASE);
    const br = Math.sin(f.t * 3.2) * 0.04;
    switch (f.state) {
      case 'idle': p.fs += br; p.bs -= br; p.lean += br * 0.3; break;
      case 'walk': {
        const s = Math.sin(f.walkPh), c = Math.cos(f.walkPh);
        p.fh = 0.08 + s * 0.42; p.fk = -0.25 - Math.max(0, c) * 0.7;
        p.bh = 0.08 - s * 0.42; p.bk = -0.25 - Math.max(0, -c) * 0.7;
        p.fs = 0.45 - s * 0.15; p.bs = 0.15 + s * 0.15; p.lean = 0.08;
        break;
      }
      case 'block': Object.assign(p, POSE.block); break;
      case 'hurt': Object.assign(p, POSE.hurt); break;
      case 'air': Object.assign(p, POSE.air); break;
      case 'down': Object.assign(p, POSE.ko); break;
      case 'getup': Object.assign(p, POSE.getup); break;
      case 'dodge': Object.assign(p, POSE.dodge); break;
      case 'jump': Object.assign(p, POSE.jump); break;
      case 'held': Object.assign(p, POSE.held); break;
      case 'win': Object.assign(p, POSE.win); p.fs += Math.sin(f.t * 6) * 0.08; break;
      case 'ko': Object.assign(p, POSE.ko); break;
      case 'super': {
        const S = superSeq && superSeq.f === f ? superSeq : null;
        const key = !S || S.t < 0.9 ? 'superW' : S.pose;
        Object.assign(p, POSE[key] || POSE.superW);
        if (key === 'superW') { p.fs += Math.sin(f.t * 50) * 0.03; p.bs -= Math.sin(f.t * 50) * 0.03; }
        break;
      }
      default: {
        if (!isAttack(f)) break;
        const m = moveData(f), key = f.state === 'special' ? f.curPower : f.state;
        if (f.phaseA === 'wind') Object.assign(p, POSE[key + 'W'] || {});
        else if (f.state === 'special' && key === 'pedang' && f.phaseA === 'act') Object.assign(p, f.hits % 2 ? POSE.pedangA : POSE.pedangB);
        else if (m.multi && f.phaseA === 'act') Object.assign(p, (f.hits > m.multi.times.length ? (POSE[key + 'L'] || POSE[key + 'A']) : f.hits % 2 ? POSE[key + 'A'] : (POSE[key + 'B'] || POSE[key + 'A'])) || {});
        else if (f.phaseA === 'act' || f.stateT < m.wind + m.act + m.rec * 0.4 || f.z > 0) Object.assign(p, POSE[key + 'A'] || {});
        if (f.state === 'special' && f.phaseA === 'wind') p.head += Math.sin(f.t * 40) * 0.03;
      }
    }
    return p;
  }

  // ───────────── AI musuh ─────────────
  function aiBrain(e, p, dt) {
    const c = e.ctrl, A = e.ai;
    c.action = null; c.dir = 0;
    // sambung kombo jika serangan tadi kena
    if (MOVES[e.state]) {
      const nx = MOVES[e.state].next;
      if (nx && e.lastHitOk && !e.aiChain) { e.aiChain = true; e.aiNext = Math.random() < A.chainP ? pick(Object.keys(nx)) : null; }
      c.action = e.aiNext || null; c.move = 0; c.block = false;
      return;
    }
    if (e.vehicle && isFree(e)) {
      const dist = Math.abs(p.x - e.x), toward = p.x > e.x ? 1 : -1;
      c.move = dist > 170 ? toward : 0; c.block = false;
      if (e.iceAI && e.iceCd <= 0 && !e.iceOn && isAttack(p) && dist < 520 && Math.random() < dt * 3) { c.action = 'iceshield'; return; }
      if (dist < 650 && Math.random() < dt * 1.8) { const r = Math.random(); c.action = r < 0.55 ? 'punch' : 'kick'; if (r < 0.15 && dist < 300) c.dir = 1; return; }
      if ((dist < 200 && Math.random() < dt * 1.2) || Math.random() < dt * 0.25) c.action = 'transform';
      return;
    }
    if (e.state === 'jump') {
      c.move = p.x > e.x ? 1 : -1;
      if (e.airUsed < 1 && Math.abs(p.x - e.x) < 260 && Math.random() < dt * 5) c.action = Math.random() < 0.5 ? 'kick' : 'punch';
      return;
    }
    if (!isFree(e)) { c.move = 0; c.block = false; e.aiBlockT = 0; return; }
    const dist = Math.abs(p.x - e.x), toward = p.x > e.x ? 1 : -1;
    if (isAttack(p) && p.phaseA === 'wind') {
      if (!e.aiSaw) {
        e.aiSaw = true;
        const r = Math.random();
        if (e.iceAI && e.iceCd <= 0 && !(e.iceSh > 0) && dist < 520 && Math.random() < 0.45) { c.action = 'iceshield'; return; }
        if (p.state === 'special') {
          if (r < A.dodgeP + (p.curPower === 'gempa' || p.curPower === 'petir' ? 0.1 : 0)) { c.action = 'dodge'; return; }
          if (r < A.dodgeP + A.blockP + 0.1) e.aiBlockT = 1.15;
        } else if (dist < moveData(p).range * p.size + 30 && r < A.blockP) e.aiBlockT = 0.5;
      }
    } else if (!isAttack(p)) e.aiSaw = false;
    if (e.aiBlockT > 0) {
      e.aiBlockT -= dt; c.block = true; c.move = 0;
      // 🔴 Sukar/🟡 Sederhana: lepas menahan, terus balas bila pemain sedang pulih
      if (A.punish && isAttack(p) && p.phaseA === 'rec' && dist < MOVES.jab.range * e.size + 40 && Math.random() < A.punish) {
        e.aiBlockT = 0; c.block = false; c.action = Math.random() < 0.6 ? 'punch' : 'kick'; e.aiPunT = 0.5;
      }
      return;
    }
    c.block = false;
    // balas serangan: pemain terlepas tumbukan (fasa pulih) & dekat → serang segera
    e.aiPunT = Math.max(0, (e.aiPunT || 0) - dt);
    if (A.punish && !e.aiPunT && isAttack(p) && p.phaseA === 'rec' && !p.hitDone && dist < MOVES.jab.range * e.size + 60) {
      e.aiPunT = 0.6;
      if (Math.random() < A.punish) { c.move = toward; c.action = e.energy >= 100 && Math.random() < 0.3 ? 'special' : Math.random() < 0.5 ? 'punch' : 'kick'; if (Math.random() < A.cmdP) c.dir = 1; return; }
    }
    // pemain melompat dekat → tendangan anti-udara
    if (A.punish && p.z > 60 && dist < 260 && !e.aiAirT && Math.random() < A.punish * 0.5) { e.aiAirT = 0.8; c.action = 'kick'; c.dir = 1; return; }
    e.aiAirT = Math.max(0, (e.aiAirT || 0) - dt);
    if (e.superE >= 100 && Math.random() < dt * (A.superRate || 0.7)) { c.action = 'super'; return; }
    if (e.energy >= 100 && Math.random() < A.specialP * dt * 3) { c.action = 'special'; return; }
    e.aiT -= dt;
    const reach = MOVES.jab.range * e.size;
    if (e.aiT <= 0) {
      e.aiT = A.react * (0.55 + Math.random() * 0.9);
      const r = Math.random();
      if (dist > reach - 10) {
        if (r < A.cmdP) { c.dir = 1; c.action = Math.random() < 0.5 ? 'punch' : 'kick'; e.aiPlan = 'wait'; return; }
        if (r < A.cmdP + A.jumpP) { c.action = 'jump'; c.move = toward; e.aiPlan = 'approach'; return; }
        if (dist > 360 && r < A.cmdP + A.jumpP + A.transP) { c.action = 'transform'; return; }
        e.aiPlan = r < 0.82 ? 'approach' : 'wait';
      } else if (r < A.aggr) {
        const r2 = Math.random();
        if (r2 < A.throwP || (p.state === 'block' && r2 < A.throwP * 3)) { c.dir = -1; c.action = 'punch'; }
        else if (r2 < A.throwP + A.cmdP * 0.5) { c.dir = Math.random() < 0.5 ? -1 : 1; c.action = 'kick'; }
        else c.action = Math.random() < 0.62 ? 'punch' : 'kick';
        e.aiPlan = 'wait'; return;
      }
      else if (r < A.aggr + 0.18) e.aiPlan = 'retreat';
      else e.aiPlan = 'wait';
    }
    if (e.aiPlan === 'approach') {
      c.move = dist > reach - 30 ? toward : 0;
      if (!c.move) e.aiT = Math.min(e.aiT, 0.12);
    } else if (e.aiPlan === 'retreat') c.move = dist < 360 ? -toward : 0;
    else c.move = 0;
  }

  function separate() {
    if (P.state === 'held' || E.state === 'held' || P.state === 'shadow' || E.state === 'shadow' || P.burrow || E.burrow || Math.max(P.z, E.z) > 110) return;
    const minD = 118 * (P.size + E.size) / 2;
    const dx = E.x - P.x;
    if (Math.abs(dx) < minD) {
      const s = dx === 0 ? 1 : Math.sign(dx), push = (minD - Math.abs(dx)) / 2;
      P.x = clamp(P.x - s * push, LEFT + 30, RIGHT - 30);
      E.x = clamp(E.x + s * push, LEFT + 30, RIGHT - 30);
      if (Math.abs(E.x - P.x) < minD - 1) {
        if (P.x <= LEFT + 31 || P.x >= RIGHT - 31) E.x = P.x + s * minD; else P.x = E.x - s * minD;
      }
    }
  }

  // ───────────── Kemas kini ─────────────
  function update(dtReal) {
    time += dtReal;
    updateAmbience(dtReal);
    if (paused || frozen) return;
    updateGabungFx(dtReal);
    if (scene !== 'fight') {
      if (P) stepFighter(P, null, dtReal, false);
      updateParts(dtReal);
      shake *= Math.exp(-dtReal * 10);
      return;
    }
    const dt = dtReal * slow;
    phaseT += dtReal;
    if (!superSeq && !(P.state === 'special' && P.curPower === 'petir') && !(E.state === 'special' && E.curPower === 'petir')) dark = Math.max(0, dark - dtReal * 2);
    // kamera zum semasa serangan super
    const zt = superSeq && superSeq.t < 0.9 ? 1.35 : 1;
    camZ += (zt - camZ) * Math.min(1, dtReal * 7);
    if (superSeq) { camX += (superSeq.f.x - camX) * Math.min(1, dtReal * 8); camY += (superSeq.f.y - 170 - camY) * Math.min(1, dtReal * 8); }
    if (phase === 'intro') {
      const idx = phaseT < 1.5 ? -1 : phaseT < 2.1 ? 0 : phaseT < 2.7 ? 1 : phaseT < 3.3 ? 2 : 3;
      if (idx !== beepIdx) { beepIdx = idx; if (idx >= 0 && idx < 3) Sfx.play('beep'); if (idx === 3) Sfx.play('go'); }
      if (phaseT >= 3.3) phase = 'fight';
      stepFighter(P, E, dt, false); stepFighter(E, P, dt, false);
    } else if (phase === 'fight') {
      if (resumeT > 0) {
        resumeT -= dtReal;
        stepFighter(P, E, dt, false); stepFighter(E, P, dt, false);
      } else if (superSeq) {
        if (hitStop > 0) hitStop -= dtReal; else updateSuper(dtReal);
      } else {
        if (slowT > 0) { slowT -= dtReal; if (slowT <= 0) slow = 1; }
        roundT -= dt;
        if (roundT <= 0) { roundT = 0; timeOver(); }
        P.ctrl.move = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        P.ctrl.block = input.block;
        P.ctrl.action = input.buf && time - input.buf.t < 0.35 ? input.buf.a : null;
        P.ctrl.dir = P.ctrl.action ? bufDir(input.buf) * P.facing : 0;
        if (input.buf && time - input.buf.t >= 0.35) input.buf = null;
        aiBrain(E, P, dt);
        if (hitStop > 0) hitStop -= dtReal;
        else {
          if (stepFighter(P, E, dt, true)) input.buf = null;
          if (phase === 'fight') stepFighter(E, P, dt, true);
          if (phase === 'fight') updateProjs(dt);
          separate();
          if (phase === 'fight' && E.ph2Data && !E.ph2 && !superSeq && E.hp > 0 && E.hp <= E.maxHp * 0.5) bossPhase2(E, P);
        }
      }
    } else if (phase === 'ko') {
      if (phaseT > 1.1) slow = 1;
      // pastikan robot yang tumbang kelihatan di dalam skrin (seperti kamera bergerak)
      const away = loser.x < winner.x ? -1 : 1;
      const over = away > 0 ? loser.x + 300 * loser.size - (W - 10) : 10 - (loser.x - 300 * loser.size);
      if (over > 0 && loser.koA > 0.2) { const mv = Math.min(over, 320 * dtReal) * -away; loser.x += mv; winner.x += mv; }
      if (hitStop > 0) hitStop -= dtReal;
      stepFighter(winner, loser, dt, false);
      stepFighter(loser, winner, dt, false);
      projs = [];
      if (phaseT > 0.4 && phaseT < 2.6 && Math.random() < dtReal * 5) {
        boom(loser.x + rnd(-110, 110) * loser.size, GROUND - rnd(20, 120) * loser.size, rnd(0.5, 0.9));
        Sfx.play('boom', 0.5); shake += 4;
      }
      if (phaseT > 1.5 && winner.state !== 'win' && winner.z <= 0) { setState(winner, 'win', true); if (winner === P) Sfx.play('win'); else Sfx.play('lose'); }
      if (phaseT > 3.8 && !resultSent) {
        resultSent = true; phase = 'done';
        if (cb.onResult) cb.onResult({ win: winner === P, level, hpPct: P.hp / P.maxHp, timeUp, enemy: E.name });
      }
    } else if (phase === 'done') {
      stepFighter(winner, loser, dtReal, false);
      stepFighter(loser, winner, dtReal, false);
    }
    updateParts(dt);
    if (banner) { banner.life -= dtReal; if (banner.life <= 0) banner = null; }
    shake *= Math.exp(-dtReal * 9);
    flash = Math.max(0, flash - dtReal * 1.5);
  }

  function updateAmbience(dt) {
    for (const c of clouds) { c.x += c.v * dt; if (c.x > W + 160) { c.x = -160; c.y = rnd(50, 230); } }
    if (heli) { heli.x += heli.v * dt; if (heli.x > W + 80 || heli.x < -80) { heli.v = -heli.v; heli.y = rnd(120, 210); } }
    if (THEMES[theme].bubbles || THEMES[theme].embers || THEMES[theme].jellies) {
      for (const d of drops) { d.y -= d.v * dt; d.x += Math.sin(time * 2 + d.ph) * 12 * dt; if (d.y < -10) { d.y = GROUND + rnd(0, 20); d.x = rnd(0, W); } }
    } else for (const d of drops) { d.y += d.v * dt; d.x -= d.v * 0.18 * dt; if (d.y > H) { d.y = rnd(-40, 0); d.x = rnd(0, W + 100); } }
    if (THEMES[theme].rain && scene !== 'garage') {
      nextBolt -= dt;
      if (nextBolt <= 0) { nextBolt = rnd(5, 10); bolt = 0.35; Sfx.play('thunder'); }
    }
    bolt = Math.max(0, bolt - dt);
  }

  function updateParts(dt) {
    for (const p of parts) {
      p.life -= dt;
      if (p.t === 'spark') { p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      else if (p.t === 'smoke') { p.x += p.vx * dt; p.y += p.vy * dt; p.r += dt * 22; p.vx *= 0.97; }
      else if (p.t === 'fire') { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy = p.vy * 0.92 - 30 * dt; }
      else if (p.t === 'ring') { p.r += (p.R - p.r) * Math.min(1, dt * 14); }
      else if (p.t === 'debris') {
        p.vy += 1100 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt;
        if (p.y > GROUND + 20) { p.y = GROUND + 20; p.vy *= -0.35; p.vx *= 0.6; p.va *= 0.5; }
      }
    }
    parts = parts.filter(p => p.life > 0);
    if (parts.length > 500) parts.splice(0, parts.length - 500);
    for (const f of floats) { f.life -= dt; f.y -= (f.combo ? 8 : 50) * dt; }
    floats = floats.filter(f => f.life > 0);
  }

  // ───────────── Latar belakang ─────────────
  function mulberry(seed) {
    return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  const M = 14; // jidar untuk gegaran skrin
  // kabus jauh: lapisan jauh pudar ke warna langit (rasa dalam / 3D)
  function haze(g, T, y0, y1, a) {
    const hg = g.createLinearGradient(0, y0, 0, y1);
    hg.addColorStop(0, `rgba(${rgbOf(T.sky[1])},0)`); hg.addColorStop(1, `rgba(${rgbOf(T.sky[1])},${a})`);
    g.fillStyle = hg; g.fillRect(-M, y0, W + M * 2, y1 - y0);
  }
  function groundShade(g) {
    const gg = g.createLinearGradient(0, GROUND - 8, 0, H + M);
    gg.addColorStop(0, 'rgba(255,255,255,.07)'); gg.addColorStop(0.15, 'rgba(0,0,0,0)'); gg.addColorStop(1, 'rgba(0,0,0,.38)');
    g.fillStyle = gg; g.fillRect(-M, GROUND - 8, W + M * 2, H - GROUND + 8 + M);
  }
  function makeBg(th, kk) {
    kk = kk || k;
    const c = document.createElement('canvas');
    c.width = Math.round((W + M * 2) * kk); c.height = Math.round((H + M * 2) * kk);
    const g = c.getContext('2d');
    g.setTransform(kk, 0, 0, kk, M * kk, M * kk);
    const T = THEMES[th], r = mulberry(th * 977 + 13);
    const sg = g.createLinearGradient(0, -M, 0, GROUND);
    sg.addColorStop(0, T.sky[0]); sg.addColorStop(1, T.sky[1]);
    g.fillStyle = sg; g.fillRect(-M, -M, W + M * 2, H + M * 2);
    if (T.stars) for (let i = 0; i < 140; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; const s = r() < 0.1 ? 2.5 : 1.5; g.fillRect(r() * W, r() * 330, s, s); }
    if (T.sun) {
      const rg = g.createRadialGradient(T.sun.x, T.sun.y, T.sun.r * 0.6, T.sun.x, T.sun.y, T.sun.r * 3);
      rg.addColorStop(0, 'rgba(255,240,180,.6)'); rg.addColorStop(1, 'rgba(255,240,180,0)');
      g.fillStyle = rg; g.fillRect(0, 0, W, GROUND);
      g.save(); g.globalAlpha = 0.07; g.fillStyle = '#fff4c8';
      for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + 0.2, L = 700; g.beginPath(); g.moveTo(T.sun.x, T.sun.y); g.lineTo(T.sun.x + Math.cos(a - 0.07) * L, T.sun.y + Math.sin(a - 0.07) * L); g.lineTo(T.sun.x + Math.cos(a + 0.07) * L, T.sun.y + Math.sin(a + 0.07) * L); g.closePath(); g.fill(); }
      g.restore();
      g.beginPath(); g.arc(T.sun.x, T.sun.y, T.sun.r, 0, Math.PI * 2); g.fillStyle = T.sun.c; g.fill();
    }
    if (T.moon) {
      g.beginPath(); g.arc(T.moon.x, T.moon.y, T.moon.r, 0, Math.PI * 2); g.fillStyle = '#f3f1d8'; g.fill();
      for (const [dx, dy, rr2] of [[-10, -6, 6], [8, 10, 4], [10, -12, 3]]) { g.beginPath(); g.arc(T.moon.x + dx, T.moon.y + dy, rr2, 0, Math.PI * 2); g.fillStyle = '#dcd9bd'; g.fill(); }
    }
    if (T.kind) { drawWorldBg(g, T, r); return c; }
    // latar jauh
    let x = -M;
    while (x < W + M) {
      const w = 26 + r() * 48, h = 110 + r() * 210;
      g.fillStyle = T.far; g.fillRect(x, GROUND - 40 - h, w, h + 40);
      if (r() < 0.25) { g.fillRect(x + w / 2 - 1.5, GROUND - 40 - h - 26, 3, 26); }
      x += w + r() * 8;
    }
    haze(g, T, GROUND - 330, GROUND - 20, 0.55);
    // bangunan tengah dengan tingkap
    x = -M - 10;
    while (x < W + M) {
      const w = 50 + r() * 70, h = 80 + r() * 150, top = GROUND - 14 - h;
      g.fillStyle = T.mid; g.fillRect(x, top, w, h + 14);
      g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(x + w - 8, top, 8, h + 14);
      for (let wy = top + 10; wy < GROUND - 30; wy += 16)
        for (let wx = x + 7; wx < x + w - 12; wx += 12) {
          const on = r() < T.lit;
          if (on && T.lit >= 0.5) { g.fillStyle = 'rgba(255,220,120,.16)'; g.fillRect(wx - 3, wy - 3, 12, 15); }
          g.fillStyle = on ? T.win : T.winOff; g.fillRect(wx, wy, 6, 9);
        }
      if (r() < 0.3) { g.fillStyle = T.mid; g.fillRect(x + w * 0.3, top - 12, w * 0.4, 12); }
      x += w + 4 + r() * 14;
    }
    haze(g, T, GROUND - 200, GROUND - 10, 0.22);
    // rumah & pokok kecil (menunjukkan robot sangat besar!)
    x = -M;
    while (x < W + M) {
      const kind = r();
      if (kind < 0.55) {
        const w = 18 + r() * 22, h = 12 + r() * 16, base = GROUND - 14;
        g.fillStyle = T.house; g.fillRect(x, base - h, w, h);
        g.fillStyle = T.roof; g.beginPath(); g.moveTo(x - 3, base - h); g.lineTo(x + w / 2, base - h - 10); g.lineTo(x + w + 3, base - h); g.closePath(); g.fill();
        g.fillStyle = r() < 0.5 ? T.win : T.winOff; g.fillRect(x + 4, base - h + 4, 4, 4);
        x += w + 4 + r() * 8;
      } else {
        const base = GROUND - 14;
        g.fillStyle = '#3c2a1e'; g.fillRect(x + 4, base - 10, 3, 10);
        g.fillStyle = th === 2 ? '#1d4a3a' : th === 1 ? '#5b4a3a' : '#3f8f4f';
        g.beginPath(); g.arc(x + 5.5, base - 14, 8, 0, Math.PI * 2); g.fill();
        x += 14 + r() * 8;
      }
    }
    // jalan raya
    g.fillStyle = T.curb; g.fillRect(-M, GROUND - 16, W + M * 2, 8);
    g.fillStyle = T.road; g.fillRect(-M, GROUND - 8, W + M * 2, H - GROUND + 8 + M);
    g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(-M, GROUND - 8, W + M * 2, 3);
    g.fillStyle = 'rgba(255,230,120,.6)';
    for (let lx = -M; lx < W + M; lx += 70) g.fillRect(lx, GROUND + 30, 36, 5);
    groundShade(g);
    return c;
  }
  // latar dunia pengembaraan (gurun, laut, gunung berapi, angkasa)
  function drawWorldBg(g, T, r) {
    const hills = (col, base, amp, n, seed) => {
      g.fillStyle = col; g.beginPath(); g.moveTo(-M, H + M);
      for (let x = -M; x <= W + M; x += 12) g.lineTo(x, base - Math.abs(Math.sin(x / n + seed)) * amp - Math.sin(x / (n * 0.37) + seed * 2) * amp * 0.2);
      g.lineTo(W + M, H + M); g.closePath(); g.fill();
    };
    const tri = (x, base, w, h, col, shade) => {
      g.fillStyle = col; g.beginPath(); g.moveTo(x - w / 2, base); g.lineTo(x, base - h); g.lineTo(x + w / 2, base); g.closePath(); g.fill();
      if (shade) { g.fillStyle = shade; g.beginPath(); g.moveTo(x, base - h); g.lineTo(x + w / 2, base); g.lineTo(x + w * 0.1, base); g.closePath(); g.fill(); }
    };
    if (T.kind === 'gurun') {
      hills(T.far, GROUND - 90, 70, 140, 1.3);
      haze(g, T, GROUND - 200, GROUND - 30, 0.5);
      for (const [px, w, h] of [[170, 230, 150], [330, 150, 95], [640, 260, 175], [800, 120, 75]]) tri(px + r() * 30, GROUND - 40, w, h, T.mid, 'rgba(0,0,0,.18)');
      hills('#e9b97a', GROUND - 20, 26, 90, 0.4);
      for (let i = 0; i < 7; i++) {
        const x = r() * W, h = 26 + r() * 22, base = GROUND - 14;
        g.fillStyle = '#3f8f4f'; g.fillRect(x - 4, base - h, 8, h);
        g.fillRect(x - 13, base - h * 0.7, 9, 5); g.fillRect(x - 13, base - h * 0.7 - 10, 5, 12);
        g.fillRect(x + 4, base - h * 0.5, 9, 5); g.fillRect(x + 8, base - h * 0.5 - 12, 5, 14);
      }
    } else if (T.kind === 'laut') {
      g.save(); g.globalAlpha = 0.12; g.fillStyle = '#ffffff';
      for (let i = 0; i < 6; i++) { const x = r() * W; g.beginPath(); g.moveTo(x, -M); g.lineTo(x + 40, -M); g.lineTo(x - 120, GROUND); g.lineTo(x - 190, GROUND); g.closePath(); g.fill(); }
      g.restore();
      hills(T.far, GROUND - 110, 90, 110, 2.1);
      haze(g, T, GROUND - 260, GROUND - 40, 0.55);
      hills(T.mid, GROUND - 45, 45, 70, 0.7);
      for (let i = 0; i < 16; i++) {
        const x = r() * W, h = 40 + r() * 70, base = GROUND - 12;
        g.strokeStyle = r() < 0.5 ? '#2fa35a' : '#1f7a45'; g.lineWidth = 5; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x, base); for (let y = 0; y <= h; y += 8) g.lineTo(x + Math.sin(y / 9 + i) * 6, base - y); g.stroke();
      }
      for (let i = 0; i < 6; i++) {
        const x = r() * W, base = GROUND - 12, c = ['#ff6f91', '#ffb347', '#ff4df0'][i % 3];
        g.strokeStyle = c; g.lineWidth = 4;
        for (let b = -1; b <= 1; b++) { g.beginPath(); g.moveTo(x, base); g.quadraticCurveTo(x + b * 10, base - 18, x + b * 16, base - 30 - r() * 10); g.stroke(); }
      }
      for (let i = 0; i < 5; i++) {
        const x = 60 + r() * (W - 120), y = 120 + r() * 200, s = 0.8 + r() * 0.6, c = ['#ffd23f', '#ff7a1a', '#5ff6ff'][i % 3], d = r() < 0.5 ? 1 : -1;
        g.fillStyle = c; g.beginPath(); g.ellipse(x, y, 12 * s, 6 * s, 0, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.moveTo(x - d * 10 * s, y); g.lineTo(x - d * 18 * s, y - 6 * s); g.lineTo(x - d * 18 * s, y + 6 * s); g.closePath(); g.fill();
      }
    } else if (T.kind === 'gunung') {
      for (const [px, w, h] of [[230, 420, 260], [700, 380, 210]]) {
        tri(px, GROUND - 30, w, h, T.far, 'rgba(0,0,0,.25)');
        const top = GROUND - 30 - h;
        const lg = g.createRadialGradient(px, top, 4, px, top, 90);
        lg.addColorStop(0, 'rgba(255,200,60,.9)'); lg.addColorStop(1, 'rgba(255,80,20,0)');
        g.fillStyle = lg; g.beginPath(); g.arc(px, top, 90, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#ff6a1a'; g.lineWidth = 5; g.lineCap = 'round';
        for (const dir of [-1, 1]) { g.beginPath(); g.moveTo(px, top + 6); let x = px, y = top + 6; while (y < GROUND - 40) { x += dir * (6 + r() * 10); y += 14 + r() * 10; g.lineTo(x, y); } g.stroke(); }
      }
      haze(g, T, GROUND - 260, GROUND - 30, 0.35);
      hills(T.mid, GROUND - 30, 40, 60, 1.7);
      for (let i = 0; i < 5; i++) {
        const x = r() * W, w = 30 + r() * 40;
        const lg = g.createRadialGradient(x, GROUND - 14, 2, x, GROUND - 14, w);
        lg.addColorStop(0, 'rgba(255,170,40,.95)'); lg.addColorStop(1, 'rgba(255,60,0,0)');
        g.fillStyle = lg; g.beginPath(); g.ellipse(x, GROUND - 14, w, 8, 0, 0, Math.PI * 2); g.fill();
      }
    } else if (T.kind === 'fayyadh') {
      // 🪼 DUNIA FAYYADH: lagun jellyfish bercahaya waktu senja
      const bgJelly = (x, y, rad, rgb, al) => {
        g.save(); g.globalAlpha = al; g.lineCap = 'round';
        const gl = g.createRadialGradient(x, y, 0, x, y, rad * 2.3); gl.addColorStop(0, `rgba(${rgb},.85)`); gl.addColorStop(1, `rgba(${rgb},0)`);
        g.fillStyle = gl; g.beginPath(); g.arc(x, y, rad * 2.3, 0, Math.PI * 2); g.fill();
        g.strokeStyle = `rgb(${rgb})`; g.lineWidth = Math.max(1.5, rad * 0.12);
        for (let i = 0; i < 5; i++) { const tx = x + (-0.6 + i * 0.3) * rad; g.beginPath(); g.moveTo(tx, y + rad * 0.1); for (let q = 1; q <= 5; q++) g.lineTo(tx + Math.sin(i * 1.7 + q) * rad * 0.22, y + rad * 0.1 + q * rad * 0.5); g.stroke(); }
        g.fillStyle = `rgb(${rgb})`; g.beginPath(); g.moveTo(x - rad, y + rad * 0.15); g.bezierCurveTo(x - rad, y - rad * 1.25, x + rad, y - rad * 1.25, x + rad, y + rad * 0.15);
        for (let i = 0; i < 4; i++) { const x0 = x + rad - i * rad / 2; g.quadraticCurveTo(x0 - rad / 4, y + rad * 0.4, x0 - rad / 2, y + rad * 0.15); }
        g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(x - rad * 0.38, y - rad * 0.42, rad * 0.16, rad * 0.26, -0.5, 0, Math.PI * 2); g.fill();
        g.restore();
      };
      // bulan merah jambu besar
      const mx = 795, my = 100, mr = 46;
      const mg = g.createRadialGradient(mx, my, mr * 0.8, mx, my, mr * 3.2); mg.addColorStop(0, 'rgba(255,190,240,.45)'); mg.addColorStop(1, 'rgba(255,190,240,0)');
      g.fillStyle = mg; g.fillRect(0, 0, W, GROUND);
      g.fillStyle = '#ffe6f7'; g.beginPath(); g.arc(mx, my, mr, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,170,225,.55)';
      for (const [dx, dy, r2] of [[-14, -8, 8], [12, 12, 6], [16, -16, 4]]) { g.beginPath(); g.arc(mx + dx, my + dy, r2, 0, Math.PI * 2); g.fill(); }
      // langit "dijangkiti": urat cahaya hijau & awan ribut
      g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
      for (const [x0, y0] of [[250, 30], [540, 18], [690, 60]]) {
        const ig = g.createRadialGradient(x0, y0 + 30, 4, x0, y0 + 30, 110); ig.addColorStop(0, 'rgba(160,255,60,.22)'); ig.addColorStop(1, 'rgba(160,255,60,0)');
        g.fillStyle = ig; g.beginPath(); g.arc(x0, y0 + 30, 110, 0, Math.PI * 2); g.fill();
        g.shadowColor = '#7dff4a'; g.shadowBlur = 10; g.strokeStyle = 'rgba(182,255,80,.75)'; g.lineWidth = 2.5;
        for (let b = 0; b < 3; b++) { let x = x0, y = y0; g.beginPath(); g.moveTo(x, y); for (let q = 0; q < 6; q++) { x += (r() - 0.5) * 50 + (b - 1) * 10; y += 10 + r() * 14; g.lineTo(x, y); } g.stroke(); }
      }
      g.restore();
      g.fillStyle = 'rgba(40,15,70,.55)';
      for (let i = 0; i < 7; i++) { const x = i * 150 - 40 + r() * 40, y = 8 + r() * 26; g.beginPath(); g.ellipse(x, y, 110, 26, 0, 0, Math.PI * 2); g.fill(); }
      // jellyfish gergasi lutsinar di langit
      for (const [x, y, s, c] of [[140, 115, 1.35, '125,249,255'], [345, 66, 0.75, '255,122,217'], [600, 150, 1.0, '179,136,255'], [905, 230, 0.6, '125,255,155']]) bgJelly(x, y, 34 * s, c, 0.26);
      // pulau jauh
      hills(T.far, GROUND - 100, 70, 120, 2.6);
      haze(g, T, GROUND - 250, GROUND - 30, 0.45);
      // papan tanda neon "DUNIA FAYYADH" di atas pulau
      const sx = 480, sy = GROUND - 205, bw = 330, bh = 78;
      g.fillStyle = '#140a2c'; g.fillRect(sx - bw * 0.36, sy + bh / 2, 9, 120); g.fillRect(sx + bw * 0.36 - 9, sy + bh / 2, 9, 120);
      g.save();
      g.shadowColor = '#ff7ad9'; g.shadowBlur = 22;
      g.fillStyle = 'rgba(30,10,60,.92)'; g.strokeStyle = '#7df9ff'; g.lineWidth = 4;
      g.beginPath(); g.roundRect ? g.roundRect(sx - bw / 2, sy - bh / 2, bw, bh, 18) : g.rect(sx - bw / 2, sy - bh / 2, bw, bh); g.fill(); g.stroke();
      g.font = `900 34px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 6; g.strokeStyle = '#ff2fb3'; g.strokeText('DUNIA FAYYADH', sx, sy - 8, bw - 70);
      g.shadowBlur = 12; g.fillStyle = '#ffe6f7'; g.fillText('DUNIA FAYYADH', sx, sy - 8, bw - 70);
      g.font = `900 17px ${FONT}`; g.shadowColor = '#7dff4a'; g.fillStyle = '#c8ff7a'; g.fillText('🚀 KE ANGKASA! 🌪️', sx, sy + 22, bw - 60);
      g.restore();
      bgJelly(sx - bw / 2 + 2, sy - bh / 2 - 6, 13, '125,249,255', 0.95);
      bgJelly(sx + bw / 2 - 2, sy - bh / 2 - 6, 13, '255,122,217', 0.95);
      for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#7df9ff' : '#ff7ad9'; g.beginPath(); g.arc(sx - bw / 2 + 24 + i * (bw - 48) / 8, sy + bh / 2 - 2, 3, 0, Math.PI * 2); g.fill(); }
      hills(T.mid, GROUND - 36, 34, 80, 0.3);
      // pokok karang bercahaya
      const branch = (x, y, len, ang, w, col, d) => {
        const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
        g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
        if (d > 0) { branch(x2, y2, len * 0.72, ang - 0.45 - r() * 0.2, w * 0.7, col, d - 1); branch(x2, y2, len * 0.72, ang + 0.45 + r() * 0.2, w * 0.7, col, d - 1); }
        else { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x2, y2, 2.4, 0, Math.PI * 2); g.fill(); }
      };
      g.lineCap = 'round';
      for (let i = 0; i < 9; i++) {
        const x = 30 + i * 112 + r() * 40, col = ['#ff7ad9', '#7df9ff', '#b388ff'][i % 3];
        g.save(); g.shadowColor = col; g.shadowBlur = 10; branch(x, GROUND - 12, 18 + r() * 12, -Math.PI / 2 + (r() - 0.5) * 0.4, 6, col, 3); g.restore();
      }
      // cangkerang & bintang laut kecil
      for (let i = 0; i < 6; i++) {
        const x = r() * W, y = GROUND - 14, rad = 6 + r() * 4;
        g.fillStyle = ['#ffd23f', '#ff6f91', '#ffb347'][i % 3]; g.beginPath();
        for (let q = 0; q < 10; q++) { const a = -Math.PI / 2 + q * Math.PI / 5, rr2 = q % 2 ? rad * 0.45 : rad; g.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); }
        g.closePath(); g.fill();
      }
    } else if (T.kind === 'angkasa') {
      for (const [x, y, rr, c] of [[220, 160, 120, 'rgba(124,77,255,.18)'], [700, 230, 150, 'rgba(255,77,240,.12)']]) {
        const ng = g.createRadialGradient(x, y, 5, x, y, rr); ng.addColorStop(0, c); ng.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = ng; g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); g.fill();
      }
      const px = 760, py = 130, pr = 58;
      const pg = g.createLinearGradient(px - pr, py - pr, px + pr, py + pr); pg.addColorStop(0, '#ffb35f'); pg.addColorStop(1, '#a0522d');
      g.fillStyle = pg; g.beginPath(); g.arc(px, py, pr, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(255,230,180,.8)'; g.lineWidth = 6; g.beginPath(); g.ellipse(px, py, pr * 1.7, pr * 0.35, -0.3, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#5fa8ff'; g.beginPath(); g.arc(150, 90, 22, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#3fbf5f'; g.beginPath(); g.arc(144, 86, 9, 0, Math.PI * 2); g.arc(158, 98, 6, 0, Math.PI * 2); g.fill();
      hills(T.far, GROUND - 40, 30, 120, 0.9);
      for (let i = 0; i < 9; i++) { const x = r() * W, w = 10 + r() * 22; g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x, GROUND - 22 + r() * 8, w, w * 0.3, 0, 0, Math.PI * 2); g.fill(); }
    }
    // tanah
    g.fillStyle = T.curb; g.fillRect(-M, GROUND - 16, W + M * 2, 8);
    g.fillStyle = T.road; g.fillRect(-M, GROUND - 8, W + M * 2, H - GROUND + 8 + M);
    g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(-M, GROUND - 8, W + M * 2, 3);
    if (T.kind === 'gunung') {
      g.strokeStyle = 'rgba(255,110,30,.8)'; g.lineWidth = 3;
      for (let i = 0; i < 8; i++) { let x = r() * W, y = GROUND + 6 + r() * 30; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) { x += 10 + r() * 16; y += r() * 10 - 5; g.lineTo(x, y); } g.stroke(); }
    } else if (T.kind === 'fayyadh') {
      // air cetek bercahaya
      for (let i = 0; i < 18; i++) { const x = r() * W, y = GROUND + 8 + r() * 44; g.fillStyle = i % 2 ? 'rgba(125,249,255,.28)' : 'rgba(255,122,217,.28)'; g.fillRect(x, y, 22 + r() * 30, 2.5); }
      for (let i = 0; i < 10; i++) { const x = r() * W, y = GROUND + 6 + r() * 46; g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(x, y, 1.6, 0, Math.PI * 2); g.fill(); }
    } else if (T.kind === 'angkasa') {
      for (let i = 0; i < 12; i++) { const x = r() * W, y = GROUND + 10 + r() * 40, w = 8 + r() * 18; g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(x, y, w, w * 0.3, 0, 0, Math.PI * 2); g.fill(); }
    } else {
      g.fillStyle = 'rgba(255,255,255,.12)';
      for (let i = 0; i < 14; i++) { const x = r() * W, y = GROUND + 12 + r() * 40; g.fillRect(x, y, 26 + r() * 20, 2); }
    }
    groundShade(g);
  }
  // gambar kecil latar dunia untuk kad peta
  const thumbs = {};
  function worldThumb(th) {
    if (!thumbs[th]) { try { thumbs[th] = makeBg(th, 0.32).toDataURL('image/jpeg', 0.75); } catch (e) { thumbs[th] = ''; } }
    return thumbs[th];
  }
  // lapisan cahaya: warna suasana dunia + vignet (dicache)
  let lightCv = null, lightKey = '';
  function drawLight() {
    const T = THEMES[theme], key = theme + ':' + pw;
    if (lightKey !== key || !lightCv) {
      lightKey = key; lightCv = document.createElement('canvas');
      const kk = Math.min(k, 1.5);
      lightCv.width = Math.round(W * kk); lightCv.height = Math.round(H * kk);
      const g = lightCv.getContext('2d'); g.setTransform(kk, 0, 0, kk, 0, 0);
      if (T.tint) { const tg = g.createLinearGradient(0, 0, 0, H); tg.addColorStop(0, T.tint[0]); tg.addColorStop(1, T.tint[1]); g.fillStyle = tg; g.fillRect(0, 0, W, H); }
      const vg = g.createRadialGradient(W / 2, H * 0.48, H * 0.42, W / 2, H * 0.48, W * 0.62);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,10,.34)');
      g.fillStyle = vg; g.fillRect(0, 0, W, H);
    }
    ctx.drawImage(lightCv, 0, 0, W, H);
    if (T.bubbles) {
      // cahaya bergerak di bawah laut
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(180,240,255,.05)';
      for (let i = 0; i < 4; i++) {
        const x = (i * 260 + time * 18) % (W + 300) - 150, sw = Math.sin(time * 0.7 + i) * 40;
        ctx.beginPath(); ctx.moveTo(x, -10); ctx.lineTo(x + 70, -10); ctx.lineTo(x - 90 + sw, GROUND); ctx.lineTo(x - 190 + sw, GROUND); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    } else if (T.jellies) {
      const a = 0.07 + 0.04 * Math.sin(time * 1.6);
      const lg = ctx.createLinearGradient(0, GROUND - 140, 0, H);
      lg.addColorStop(0, 'rgba(255,122,217,0)'); lg.addColorStop(1, `rgba(125,249,255,${a})`);
      ctx.fillStyle = lg; ctx.fillRect(0, GROUND - 140, W, H - GROUND + 140);
    } else if (T.embers) {
      const a = 0.08 + 0.05 * Math.sin(time * 2.2);
      const lg = ctx.createLinearGradient(0, GROUND - 160, 0, H);
      lg.addColorStop(0, 'rgba(255,90,20,0)'); lg.addColorStop(1, `rgba(255,110,30,${a})`);
      ctx.fillStyle = lg; ctx.fillRect(0, GROUND - 160, W, H - GROUND + 160);
    }
  }
  function ensureBg() {
    const key = theme + ':' + pw;
    if (bgKey !== key || !bg) { bg = makeBg(theme); bgKey = key; }
  }

  // ───────────── Lukisan ─────────────
  function drawClouds() {
    const T = THEMES[theme];
    for (const c of clouds) {
      ctx.fillStyle = 'rgba(0,0,30,.07)';
      ctx.beginPath(); ctx.ellipse(c.x + 4, c.y + 7 * c.s, 52 * c.s, 13 * c.s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = T.cloud;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, 50 * c.s, 16 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x + 26 * c.s, c.y - 10 * c.s, 30 * c.s, 18 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x - 24 * c.s, c.y - 6 * c.s, 24 * c.s, 13 * c.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (heli) {
      const hx = heli.x, hy = heli.y, s = heli.v > 0 ? 1 : -1;
      ctx.save(); ctx.translate(hx, hy); ctx.scale(s, 1);
      ctx.fillStyle = theme === 2 ? '#0a0d22' : 'rgba(30,35,50,.8)';
      ctx.beginPath(); ctx.ellipse(0, 0, 11, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(-22, -1.5, 14, 3);
      ctx.fillRect(-14, -9, 28, 1.5);
      ctx.fillStyle = Math.sin(time * 8) > 0 ? '#ff4040' : 'rgba(0,0,0,0)';
      ctx.fillRect(-23, -3, 3, 3);
      ctx.restore();
    }
  }
  let shadowSpr = null;
  function softShadow(x, y, rx, ry, a) {
    if (!shadowSpr) {
      shadowSpr = document.createElement('canvas'); shadowSpr.width = 128; shadowSpr.height = 32;
      const g = shadowSpr.getContext('2d'), rg = g.createRadialGradient(64, 16, 2, 64, 16, 64);
      rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(0.55, 'rgba(0,0,0,.75)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.setTransform(1, 0, 0, 0.25, 0, 12); g.fillStyle = rg; g.fillRect(0, -64, 128, 128);
    }
    ctx.save(); ctx.globalAlpha = a; ctx.drawImage(shadowSpr, x - rx * 1.25, y - ry * 1.6, rx * 2.5, ry * 3.2); ctx.restore();
  }
  function drawShadow(f) {
    if (f.burrow || (superSeq && superSeq.hideF === f)) return;
    const lift = Math.min(0.65, (f.z || 0) / 450);
    if (f.vehicle && f.state !== 'transform') {
      softShadow(f.x, GROUND + 3, 125 * f.size * (1 - lift), 12, 0.5 * (1 - lift * 0.6));
      return;
    }
    const ox = f.koA ? f.facing * -80 * f.size * f.koA / 1.45 : 0;
    softShadow(f.x + ox, GROUND + 3, (70 + (f.koA ? 90 : 0)) * f.size * (1 - lift), 11 * (1 - lift * 0.5), 0.55 * (1 - lift * 0.6));
  }
  function drawSword(f) {
    const m = POWERS.pedang;
    const S = superSeq && superSeq.f === f && (superSeq.type === 'pedang' || superSeq.type === 'pedangkilat') && superSeq.t >= 0.9 ? superSeq : null;
    const kilat = !!S && S.type === 'pedangkilat';
    const swordMove = (f.state === 'crescent' || f.state === 'shadow' || f.state === 'tari') && !(f.phaseA === 'rec' && f.stateT > moveData(f).wind + moveData(f).act + 0.12);
    if (!S && !swordMove && !(f.state === 'special' && f.curPower === 'pedang')) return;
    if (!S && !swordMove && f.phaseA === 'rec' && f.stateT > m.wind + m.act + 0.15) return;
    const pts = Robot.points(f);
    let dx = pts.handF.x - pts.elbowF.x, dy = pts.handF.y - pts.elbowF.y;
    const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    const grow = S ? (S.sword || 0) : swordMove ? 1 : f.phaseA === 'wind' ? clamp(f.stateT / m.wind, 0, 1) : 1;
    const len = 130 * f.size * grow * (S ? 1.4 + (S.big || 0) * 2.2 : 1);
    const x0 = pts.handF.x - dx * 6, y0 = pts.handF.y - dy * 6, x1 = x0 + dx * len, y1 = y0 + dy * len;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#2a2f45'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(x0 - dx * 18, y0 - dy * 18); ctx.lineTo(x0, y0); ctx.stroke();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = kilat ? '#6fc8ff' : f.d.glow; ctx.globalAlpha = kilat ? 0.7 : 0.45; ctx.lineWidth = kilat ? 20 + (S.big || 0) * 26 : 20;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.globalAlpha = 1; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = kilat ? 6 + (S.big || 0) * 6 : 6;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    if (kilat && len > 20) {
      // kilat zig-zag di sekeliling bilah
      const nx = -dy, ny = dx, seg = 9, wob = 10 + (S.big || 0) * 14;
      for (let k = 0; k < 2; k++) {
        ctx.strokeStyle = k ? 'rgba(255,255,255,0.9)' : 'rgba(160,220,255,0.85)'; ctx.lineWidth = k ? 2 : 4;
        ctx.beginPath(); ctx.moveTo(x0, y0);
        for (let i = 1; i <= seg; i++) { const q = i / seg, w = i === seg ? 0 : rnd(-wob, wob); ctx.lineTo(x0 + dx * len * q + nx * w, y0 + dy * len * q + ny * w); }
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  // senjata yang dipegang semasa jurus tertentu (tukul, gerudi, gergaji)
  function drawHeldWeapon(f) {
    const st = f.state, saw = st === 'sawdash' || st === 'gergaji' || (st === 'disc' && f.phaseA === 'wind');
    if (!(st === 'hammer' || st === 'drillpunch' || saw)) return;
    const pts = Robot.points(f);
    let dx = pts.handF.x - pts.elbowF.x, dy = pts.handF.y - pts.elbowF.y;
    const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    const hx = pts.handF.x, hy = pts.handF.y, s = f.size;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (st === 'hammer') {
      ctx.strokeStyle = '#141a2c'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(hx - dx * 10, hy - dy * 10); ctx.lineTo(hx + dx * 90 * s, hy + dy * 90 * s); ctx.stroke();
      ctx.strokeStyle = '#8a6a4a'; ctx.lineWidth = 6; ctx.stroke();
      ctx.translate(hx + dx * 100 * s, hy + dy * 100 * s); ctx.rotate(Math.atan2(dy, dx));
      Robot.rr(ctx, -22 * s, -34 * s, 44 * s, 68 * s, 8 * s); ctx.fillStyle = f.d.metal || '#9aa5b8'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#141a2c'; ctx.stroke();
      Robot.rr(ctx, -22 * s, -10 * s, 44 * s, 20 * s, 4 * s); ctx.fillStyle = f.d.accent; ctx.fill(); ctx.stroke();
    } else if (st === 'drillpunch') {
      ctx.translate(hx, hy); ctx.rotate(Math.atan2(dy, dx));
      ctx.beginPath(); ctx.moveTo(4, -18 * s); ctx.lineTo(74 * s, 0); ctx.lineTo(4, 18 * s); ctx.closePath();
      ctx.fillStyle = '#c9d0dc'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#141a2c'; ctx.stroke();
      ctx.save(); ctx.clip(); ctx.strokeStyle = '#7a8496'; ctx.lineWidth = 4;
      const off = (time * 300) % 14;
      for (let x = -off; x < 80; x += 14) { ctx.beginPath(); ctx.moveTo(x, -20); ctx.lineTo(x + 10, 20); ctx.stroke(); }
      ctx.restore();
    } else {
      ctx.translate(hx + dx * 26 * s, hy + dy * 26 * s); ctx.rotate(time * 30);
      ctx.beginPath();
      for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = (i % 2 ? 22 : 32) * s; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
      ctx.closePath(); ctx.fillStyle = '#dfe5ee'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#141a2c'; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 7 * s, 0, Math.PI * 2); ctx.fillStyle = f.d.accent; ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
  function drawIce(f) {
    if (f.state !== 'frozen' || (superSeq && superSeq.crystal && superSeq.o === f)) return;
    const s = f.size, x = f.x - 78 * s, y = f.y - 330 * s, w = 156 * s, h = 336 * s;
    const left = clamp(1 - f.stateT / f.stun, 0, 1);
    ctx.save();
    ctx.globalAlpha = 0.35 + 0.25 * left;
    ctx.fillStyle = '#bdf3ff'; Robot.rr(ctx, x, y, w, h, 18 * s); ctx.fill();
    ctx.globalAlpha = 0.9; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.stroke();
    ctx.globalAlpha = 0.6; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + w * 0.2, y + 20); ctx.lineTo(x + w * 0.35, y + h * 0.45); ctx.moveTo(x + w * 0.7, y + 30); ctx.lineTo(x + w * 0.55, y + h * 0.3);
    ctx.moveTo(x + w * 0.8, y + h * 0.6); ctx.lineTo(x + w * 0.65, y + h * 0.85); ctx.stroke();
    ctx.restore();
    if (!(superSeq && superSeq.type === 'ais1200')) outlinedText('❄️ BEKU!', f.x, y - 18, 22, '#bdf3ff');
  }
  // 🌐 kubah pelindung kawasan besar
  function drawZone(f) {
    const z = f.zone;
    if (!z) return;
    const g = 1 - Math.pow(1 - z.in, 3), rx = z.rx * (0.2 + 0.8 * g), ry = z.ry * g;
    let al = 1;
    if (z.t < 1.5) al = Math.sin(time * 24) > 0 ? 1 : 0.4;
    ctx.save();
    ctx.globalAlpha = al;
    ctx.beginPath(); ctx.ellipse(z.x, GROUND, rx, ry, 0, Math.PI, 0); ctx.closePath();
    const gr = ctx.createRadialGradient(z.x, GROUND, 0, z.x, GROUND, Math.max(rx, ry));
    gr.addColorStop(0, 'rgba(255,240,170,0.04)'); gr.addColorStop(0.7, 'rgba(255,210,80,0.10)');
    gr.addColorStop(1, `rgba(255,200,60,${Math.min(0.6, 0.3 + z.hit * 1.6)})`);
    ctx.fillStyle = gr; ctx.fill();
    ctx.save(); ctx.clip();
    // corak heksagon tenaga bergerak ke atas
    const hs = 34, hw = hs * Math.sqrt(3), off = (time * 40) % (hs * 3);
    ctx.beginPath();
    for (let yy = GROUND + hs * 2 - off; yy > GROUND - ry - hs * 3; yy -= hs * 1.5) {
      const row = Math.round((GROUND - yy) / (hs * 1.5));
      for (let xx = z.x - rx - hw + ((row & 1) ? hw / 2 : 0); xx < z.x + rx + hw; xx += hw) {
        for (let i = 0; i <= 6; i++) { const an = Math.PI / 6 + i * Math.PI / 3; ctx[i ? 'lineTo' : 'moveTo'](xx + Math.cos(an) * hs, yy + Math.sin(an) * hs); }
      }
    }
    ctx.strokeStyle = `rgba(255,230,140,${0.18 + z.hit * 0.8})`; ctx.lineWidth = 1.6; ctx.stroke();
    // jalur cahaya menyapu
    const sw = ((time * 0.6) % 1) * 2 - 1, sx = z.x + sw * rx;
    const lg = ctx.createLinearGradient(sx - 60, 0, sx + 60, 0);
    lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, 'rgba(255,250,220,0.22)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = lg; ctx.fillRect(sx - 60, GROUND - ry, 120, ry);
    ctx.restore();
    ctx.beginPath(); ctx.ellipse(z.x, GROUND, rx, ry, 0, Math.PI, 0);
    ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(255,200,60,0.3)'; ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,245,200,0.95)'; ctx.stroke();
    ctx.lineCap = 'round'; ctx.beginPath(); ctx.ellipse(z.x, GROUND, rx * 0.9, ry * 0.92, 0, Math.PI * 1.15, Math.PI * 1.4);
    ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.stroke(); ctx.lineCap = 'butt';
    // gelang bercahaya di tanah
    ctx.beginPath(); ctx.ellipse(z.x, GROUND + 4, rx, 16, 0, 0, Math.PI * 2);
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(255,215,90,0.55)'; ctx.stroke();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,230,0.95)'; ctx.stroke();
    const pr = (time * 0.9) % 1;
    ctx.beginPath(); ctx.ellipse(z.x, GROUND + 4, rx * pr, 16 * pr, 0, 0, Math.PI * 2);
    ctx.globalAlpha = al * (1 - pr) * 0.8; ctx.lineWidth = 3; ctx.strokeStyle = '#ffe27a'; ctx.stroke();
    ctx.restore();
  }
  // ❄️ kubah pelindung ais
  function drawIceShield(f) {
    if (!(f.iceSh > 0) || f.burrow) return;
    const s = f.size, top = bodyTop(f) - 24 * s, bot = f.y + 10;
    const cx = f.x, cy = (top + bot) / 2, ry = (bot - top) / 2, rx = (f.vehicle ? 175 : 122) * s;
    const g = 1 - Math.pow(1 - f.iceIn, 3), sc = 0.3 + 0.7 * g + Math.sin(f.iceIn * Math.PI) * 0.08;
    const fr = clamp(f.iceSh / f.iceMax, 0, 1);
    let al = 1;
    if (f.iceT < 1.5) al = Math.sin(time * 26) > 0 ? 1 : 0.45;
    ctx.save();
    ctx.globalAlpha = al;
    ctx.translate(cx, cy); ctx.scale(sc, sc);
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    const gr = ctx.createRadialGradient(-rx * 0.3, -ry * 0.35, 0, 0, 0, Math.max(rx, ry));
    gr.addColorStop(0, 'rgba(240,253,255,0.10)'); gr.addColorStop(0.65, 'rgba(150,225,255,0.16)');
    gr.addColorStop(1, `rgba(190,240,255,${Math.min(0.85, 0.42 + f.iceHit * 3)})`);
    ctx.fillStyle = gr; ctx.fill();
    ctx.save(); ctx.clip();
    // corak kristal heksagon
    const hs = 30 * s, hw = hs * Math.sqrt(3), off = (time * 6) % (hs * 3);
    ctx.beginPath();
    for (let row = -Math.ceil(ry / (hs * 1.5)) - 2, ri = 0; row * hs * 1.5 < ry + hs * 3; row++, ri++) {
      const yy = row * hs * 1.5 - off * 0.5;
      for (let xx = -rx - hw + ((row & 1) ? hw / 2 : 0); xx < rx + hw; xx += hw) {
        for (let i = 0; i <= 6; i++) { const an = Math.PI / 6 + i * Math.PI / 3; ctx[i ? 'lineTo' : 'moveTo'](xx + Math.cos(an) * hs, yy + Math.sin(an) * hs); }
      }
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1.5; ctx.stroke();
    // retak bila kubah makin lemah
    const nc = fr < 0.85 ? Math.min(f.iceCr.length, Math.ceil((1 - fr) * f.iceCr.length)) : 0;
    if (nc) {
      ctx.beginPath();
      for (let i = 0; i < nc; i++) { const c = f.iceCr[i]; c.forEach((p, j) => ctx[j ? 'lineTo' : 'moveTo'](p[0] * rx * 1.6, p[1] * ry * 1.6)); }
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.strokeStyle = 'rgba(60,150,220,0.5)'; ctx.lineWidth = 1; ctx.stroke();
    }
    ctx.restore();
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(120,225,255,0.35)'; ctx.stroke();
    ctx.lineWidth = 2.8; ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.stroke();
    // kilauan
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.84, ry * 0.88, 0, Math.PI * 1.1, Math.PI * 1.42);
    ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.84, ry * 0.88, 0, Math.PI * 1.5, Math.PI * 1.56);
    ctx.lineWidth = 5; ctx.stroke();
    ctx.lineCap = 'butt';
    // bintang berkelip mengelilingi kubah
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 4; i++) {
      const an = time * 1.3 + i * Math.PI / 2, px = Math.cos(an) * rx, py = Math.sin(an) * ry, r = (7 + 3 * Math.sin(time * 9 + i * 2)) * s;
      ctx.beginPath(); ctx.moveTo(px, py - r); ctx.quadraticCurveTo(px, py, px + r, py); ctx.quadraticCurveTo(px, py, px, py + r);
      ctx.quadraticCurveTo(px, py, px - r, py); ctx.quadraticCurveTo(px, py, px, py - r); ctx.fill();
    }
    ctx.restore();
    // kristal ais di tanah
    if (f.z <= 2) {
      ctx.save(); ctx.globalAlpha = al * g;
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      for (let i = -3; i <= 3; i++) {
        const bx = cx + i * rx * 0.3 * sc, hh = (i & 1 ? 16 : 26) * s * g, ww = 8 * s;
        ctx.fillStyle = i & 1 ? 'rgba(170,235,255,0.85)' : 'rgba(215,248,255,0.9)';
        ctx.beginPath(); ctx.moveTo(bx - ww, GROUND + 4); ctx.lineTo(bx - ww * 0.3, GROUND - hh); ctx.lineTo(bx + ww * 0.4, GROUND - hh * 0.8); ctx.lineTo(bx + ww, GROUND + 4); ctx.closePath();
        ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }
  }
  function drawFighter(f) {
    if (superSeq && superSeq.hideF === f) return;
    for (const g of f.trail) {
      ctx.globalAlpha = Math.max(0, g.life / 0.25) * 0.35;
      const gf = { x: g.x, y: g.y, facing: g.facing, size: f.size, pose: g.pose, d: f.d, t: f.t, energy: 0, thrust: 0, koA: 0, rot: g.rot, veh: g.veh };
      if (g.vehicle) Robot.drawVehicle(ctx, gf, 'ghost'); else Robot.draw(ctx, gf, 'ghost');
    }
    ctx.globalAlpha = 1;
    if (f.burrow) {
      // timbunan tanah yang bergerak di bawah tanah
      ctx.fillStyle = '#6b5a48'; ctx.strokeStyle = '#141a2c'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(f.x, GROUND + 2, 70, 22 + Math.sin(time * 30) * 3, 0, Math.PI, 0); ctx.fill(); ctx.stroke();
      return;
    }
    const mode = f.flash > 0 ? 'flash' : undefined;
    if (f.state === 'transform') {
      // animasi tukar bentuk: bentuk lama mengecil, bentuk baharu membesar
      const u = clamp(f.stateT / 0.45, 0, 1), first = u < 0.5, k2 = first ? 1 - u * 2 * 0.75 : 0.25 + (u - 0.5) * 2 * 0.75;
      const showVeh = first ? !f.tfTo : f.tfTo;
      ctx.save();
      ctx.translate(f.x, f.y); ctx.scale(first ? 1 + u * 0.4 : 1.2 - (u - 0.5) * 0.4, k2); ctx.translate(-f.x, -f.y);
      if (showVeh) Robot.drawVehicle(ctx, f, mode); else Robot.draw(ctx, f, mode);
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 * (1 - Math.abs(u - 0.5) * 2);
      if (showVeh) Robot.drawVehicle(ctx, f, 'ghost'); else Robot.draw(ctx, f, 'ghost');
      ctx.restore();
      if (Math.random() < 0.6) sparks(f.x + rnd(-80, 80), f.y - rnd(20, 200) * f.size, f.d.glow, 1, 200);
      return;
    }
    if (f.vehicle) {
      if (f.vanish > 0) ctx.globalAlpha = 1 - f.vanish * 0.92;
      Robot.drawVehicle(ctx, f, mode);
      ctx.globalAlpha = 1;
      return;
    }
    let df = f;
    if (f.state === 'gasing' && f.phaseA === 'act') df = Object.assign({}, f, { facing: Math.sin(f.stateT * 40) > 0 ? f.facing : -f.facing });
    if (f.state === 'spin' && f.phaseA === 'wind' && f.stateT > MOVES.spin.wind * 0.3) df = Object.assign({}, f, { facing: -f.facing });
    if (f.vanish > 0) ctx.globalAlpha = 1 - f.vanish * 0.92;
    if (superSeq && superSeq.type === 'jelly' && superSeq.o === f && superSeq.erase > 0) ctx.globalAlpha = Math.min(ctx.globalAlpha, 1 - superSeq.erase * 0.96);
    Robot.draw(ctx, df, f.flash > 0 ? 'flash' : undefined);
    ctx.globalAlpha = 1;
    drawSword(f);
    drawHeldWeapon(f);
    drawIce(f);
    if (f.state === 'block') {
      const sx = f.x + f.facing * 92 * f.size, sy = f.y - 205 * f.size;
      const a = 0.45 + Math.sin(time * 14) * 0.12;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(140,240,255,${a})`; ctx.lineWidth = 4;
      ctx.fillStyle = `rgba(120,220,255,${a * 0.25})`;
      ctx.beginPath(); ctx.ellipse(sx, sy, 20 * f.size, 92 * f.size, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.lineWidth = 2;
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(sx - 14 * f.size, sy + i * 30 * f.size); ctx.lineTo(sx + 14 * f.size, sy + i * 30 * f.size); ctx.stroke(); }
      ctx.restore();
    }
  }
  function drawPowerFx(f) {
    if (f.state === 'megapunch' || (f.state === 'special' && f.curPower === 'mega')) {
      const pts = Robot.points(f), k = f.state === 'megapunch' ? (f.phaseA === 'wind' ? 1 + Math.min(1, f.stateT / MOVES.megapunch.wind) * 0.9 : f.phaseA === 'act' ? 1.9 : 1.5) : (f.megaK || 1);
      drawFist(pts.handF.x + f.facing * 6 * k * f.size, pts.handF.y, 22 * f.size * k, f.facing, f.d, Math.min(1, (k - 1) * 0.8));
      if (f.state === 'megapunch') return;
    }
    if (f.state !== 'special') return;
    const id = f.curPower, m = POWERS[id], t = f.stateT, glow = f.d.glow;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (id === 'laser' || id === 'ais') {
      const o = beamOrigin(f), ox = o.x, oy = o.y;
      const col = id === 'ais' ? '#9ff0ff' : glow;
      if (t < m.wind) {
        const u = t / m.wind, r = (6 + u * (id === 'ais' ? 18 : 26)) * f.size;
        const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, r * 2.2);
        g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, col); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ox, oy, r * 2.2, 0, Math.PI * 2); ctx.fill();
        if (Math.random() < 0.7) {
          const a = rnd(0, Math.PI * 2), d = rnd(70, 130);
          parts.push({ t: 'spark', x: ox + Math.cos(a) * d, y: oy + Math.sin(a) * d, vx: -Math.cos(a) * d * 4, vy: -Math.sin(a) * d * 4, life: 0.22, max: 0.45, c: col, w: 3 });
        }
      } else if (t < m.wind + m.act + 0.08) {
        const u = (t - m.wind) / m.act;
        const base = id === 'ais' ? 20 : 46;
        const w = Math.max(0, (base * (1 - Math.pow(Math.min(1, u), 3)) + Math.sin(time * 70) * (id === 'ais' ? 2 : 5))) * f.size;
        const ex = f.facing > 0 ? W + 40 : -40;
        const x0 = Math.min(ox, ex), x1 = Math.max(ox, ex);
        const g = ctx.createLinearGradient(0, oy - w, 0, oy + w);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.3, col); g.addColorStop(0.5, '#ffffff'); g.addColorStop(0.7, col); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.fillRect(x0, oy - w, x1 - x0, w * 2);
        if (id === 'ais') {
          ctx.fillStyle = 'rgba(220,250,255,.8)';
          for (let x = ox; f.facing > 0 ? x < W : x > 0; x += f.facing * 46) {
            const yy = oy + Math.sin(x * 0.05 + time * 20) * w * 0.9;
            ctx.beginPath(); ctx.moveTo(x, yy - 6); ctx.lineTo(x + 5, yy); ctx.lineTo(x, yy + 6); ctx.lineTo(x - 5, yy); ctx.closePath(); ctx.fill();
          }
        }
        const rg = ctx.createRadialGradient(ox, oy, 0, ox, oy, w * 1.8);
        rg.addColorStop(0, '#ffffff'); rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(ox, oy, w * 1.8, 0, Math.PI * 2); ctx.fill();
      }
    } else if (id === 'magnet' && f.magBeam) {
      const pts = Robot.points(f), hx = pts.handF.x, hy = pts.handF.y, o = f === P ? E : P;
      const tx = o ? o.x : hx + f.facing * 500, ty = o ? o.y - 170 * o.size : hy;
      for (let i = 0; i < 5; i++) {
        const u = ((time * 2 + i / 5) % 1), x = tx + (hx - tx) * u, y = ty + (hy - ty) * u, r = 30 * (1 - u) + 10;
        ctx.strokeStyle = i % 2 ? 'rgba(255,90,90,.85)' : 'rgba(90,150,255,.85)'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(200,220,255,.5)'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(tx, ty); ctx.stroke();
    } else if (id === 'kosmik') {
      const pts = Robot.points(f), hx = pts.handF.x, hy = pts.handF.y;
      const lit = f.coreLit || 0, col = CORES[Math.max(0, Math.min(5, lit - 1))].c;
      const r = (18 + (f.coreGlow || 0) * 26 + Math.sin(time * 30) * 4) * f.size;
      const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, r * 2.4);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, col); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(hx, hy, r * 2.4, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < lit; i++) {
        const an = time * 4 + i * Math.PI / 3, ox = hx + Math.cos(an) * r * 1.9, oy = hy + Math.sin(an) * r * 1.9;
        const gg = ctx.createRadialGradient(ox, oy, 0, ox, oy, 14);
        gg.addColorStop(0, '#ffffff'); gg.addColorStop(0.4, CORES[i].c); gg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(ox, oy, 14, 0, Math.PI * 2); ctx.fill();
      }
    } else if (id === 'petir') {
      const pts = Robot.points(f), hx = pts.handF.x, hy = pts.handF.y;
      const r = (14 + Math.sin(time * 30) * 4) * f.size;
      const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, r * 2.5);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, '#9fd8ff'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(hx, hy, r * 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#dff1ff'; ctx.lineWidth = 2.5;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath(); let x = hx, y = hy; ctx.moveTo(x, y);
        for (let j = 0; j < 5; j++) { x += rnd(-22, 22); y -= rnd(16, 34); ctx.lineTo(x, y); }
        ctx.stroke();
      }
    } else if (id === 'roket' && t < m.wind + m.act) {
      const x = f.x - f.facing * 40 * f.size, y = f.y - 285 * f.size;
      const g = ctx.createRadialGradient(x, y, 0, x, y, 30 * f.size);
      g.addColorStop(0, 'rgba(255,220,140,.9)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 30 * f.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  function drawProjs() {
    for (const p of projs) {
      if (p.t === 'jelly') { if (p.ph !== 'wait') drawJelly(p.x, p.y, p.r, p.col, p.a); continue; }
      if (p.t === 'rspike') {
        if (!p.fired) drawSpikeWarn(p.x, p.w, 1 - p.delay / 0.4);
        else { const u = clamp(p.life / p.max, 0, 1), grow = u > 0.75 ? (1 - u) / 0.25 : u < 0.3 ? u / 0.3 : 1; drawRedSpike(p.x, p.h * grow, p.w); }
        continue;
      }
      if (p.t === 'zhand') { const u = p.age < 0.15 ? p.age / 0.15 : p.life < 0.25 ? p.life / 0.25 : 1; drawZHand(p.x, (p.big ? 1.35 : 1) * p.owner.size, u, p.owner.d); continue; }
      if (p.t === 'water') { drawDrop(p.x, p.y, p.r, p.vx, p.vy); continue; }
      if (p.t === 'honey') { drawHoneyPot(p.x, p.y, p.r, p.a); continue; }
      if (p.t === 'roar') { drawRoar(p.x, p.y, p.r, Math.sign(p.vx), p.life * 2.5); continue; }
      if (p.t === 'eball') { if (p.el === 'fire') drawFireOrb(p.x, p.y, p.r * 1.25); else drawIceOrb(p.x, p.y, p.r * 1.15, p.a); continue; }
      if (p.t === 'megawave') {
        const al = Math.min(1, p.life * 3);
        ctx.save(); ctx.globalAlpha = 0.55 * al; ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 10;
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(p.x - p.F * i * 26, p.y, 26 - i * 4, p.r * (1 - i * 0.18), 0, -Math.PI / 2, Math.PI / 2, p.F < 0); ctx.stroke(); }
        ctx.restore();
        ctx.save(); ctx.globalAlpha = 0.75 * al; drawFist(p.x, p.y, p.r * 0.55, p.F, p.owner.d, 0.8); ctx.restore();
        continue;
      }
      if (p.t === 'grenade' || p.t === 'bomb') {
        ctx.save(); ctx.translate(p.x, p.y);
        ctx.beginPath(); ctx.arc(0, 0, p.t === 'bomb' ? 13 : 11, 0, Math.PI * 2); ctx.fillStyle = p.t === 'bomb' ? '#2b2f3a' : '#3f6b2e'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#141a2c'; ctx.stroke();
        ctx.fillStyle = '#ffcf4a'; ctx.beginPath(); ctx.arc(4, -10, 3 + Math.random() * 2, 0, Math.PI * 2); ctx.fill();
        ctx.restore(); continue;
      }
      if (p.t === 'saw') {
        if (p.age < 0) continue;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.spin);
        ctx.beginPath();
        for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? p.r * 0.68 : p.r; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
        ctx.closePath(); ctx.fillStyle = '#e4e9f1'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#141a2c'; ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, p.r * 0.25, 0, Math.PI * 2); ctx.fillStyle = p.owner.d.accent; ctx.fill(); ctx.stroke();
        ctx.restore(); continue;
      }
      if (p.t === 'shell') {
        ctx.save(); ctx.translate(p.x, p.y); ctx.scale(Math.sign(p.vx), 1);
        ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,190,90,.8)';
        ctx.beginPath(); ctx.moveTo(-14, -6); ctx.lineTo(-44 - Math.random() * 10, 0); ctx.lineTo(-14, 6); ctx.closePath(); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        if (p.drill) { ctx.beginPath(); ctx.moveTo(-16, -14); ctx.lineTo(30, 0); ctx.lineTo(-16, 14); ctx.closePath(); ctx.fillStyle = '#c9d0dc'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#141a2c'; ctx.stroke(); }
        else { Robot.rr(ctx, -16, -8, 30, 16, 7); ctx.fillStyle = '#c9b27a'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#141a2c'; ctx.stroke(); }
        ctx.restore(); continue;
      }
      if (p.t === 'tornado') {
        ctx.save();
        for (let i = 0; i < 9; i++) {
          const y = GROUND - i * 34, w = 22 + i * 13, off = Math.sin(p.spin + i * 0.7) * (8 + i * 2);
          ctx.globalAlpha = 0.55; ctx.strokeStyle = i % 2 ? '#dfe9f3' : '#9fb3c8'; ctx.lineWidth = 7;
          ctx.beginPath(); ctx.ellipse(p.x + off, y, w, 9 + i, 0, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.restore(); continue;
      }
      if (p.t === 'missile') {
        const a = Math.atan2(p.vy, p.vx);
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(a);
        ctx.globalCompositeOperation = 'lighter';
        const fl = 16 + Math.random() * 10;
        ctx.fillStyle = 'rgba(255,170,60,.9)';
        ctx.beginPath(); ctx.moveTo(-12, -5); ctx.lineTo(-12 - fl, 0); ctx.lineTo(-12, 5); ctx.closePath(); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        Robot.rr(ctx, -13, -5.5, 24, 11, 5); ctx.fillStyle = '#e9edf3'; ctx.fill();
        ctx.lineWidth = 2.5; ctx.strokeStyle = '#141a2c'; ctx.stroke();
        ctx.fillStyle = p.owner.d.accent; ctx.beginPath(); ctx.moveTo(11, -5.5); ctx.quadraticCurveTo(20, 0, 11, 5.5); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      } else if (p.t === 'shock') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(p.x, GROUND, 0, p.x, GROUND, 90);
        g.addColorStop(0, 'rgba(255,230,160,.95)'); g.addColorStop(0.5, 'rgba(255,140,40,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(p.x, GROUND, 90, 60, 0, Math.PI, 0); ctx.fill();
        ctx.restore();
        ctx.fillStyle = '#6b5a48'; ctx.strokeStyle = '#141a2c'; ctx.lineWidth = 3;
        for (let i = 0; i < 4; i++) {
          const x = p.x - p.dir * i * 34, hgt = (60 - i * 13) * (0.8 + Math.sin(time * 40 + i) * 0.2);
          ctx.beginPath(); ctx.moveTo(x - 14, GROUND); ctx.lineTo(x + p.dir * 4, GROUND - hgt); ctx.lineTo(x + 14, GROUND); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
      } else if (p.t === 'firecol') {
        if (!p.fired) {
          ctx.save();
          ctx.strokeStyle = `rgba(255,140,40,${0.5 + 0.5 * Math.sin(time * 40)})`; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.ellipse(p.x, GROUND + 2, 70, 13, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = 'rgba(255,100,20,.25)'; ctx.fill();
          ctx.restore();
        } else {
          const u = clamp(p.life / p.max, 0, 1), grow = u > 0.8 ? (1 - u) / 0.2 : u < 0.3 ? u / 0.3 : 1;
          drawFlameCol(p.x, GROUND + 6, 48, 300 * grow, 1);
        }
      } else if (p.t === 'strike') {
        if (!p.fired) {
          const u = 1 - clamp(p.delay / 0.38, 0, 1);
          ctx.save();
          ctx.strokeStyle = `rgba(255,240,120,${0.5 + 0.5 * Math.sin(time * 40)})`; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.ellipse(p.x, GROUND + 2, 80 * (1.2 - u * 0.4), 14, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = `rgba(255,240,120,${0.15 + u * 0.25})`; ctx.fill();
          ctx.restore();
        } else {
          const a = clamp(p.life / 0.25, 0, 1);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = `rgba(150,200,255,${a * 0.7})`; ctx.lineWidth = 18; ctx.lineJoin = 'round';
          ctx.beginPath(); p.pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
          ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 6; ctx.stroke();
          ctx.restore();
        }
      }
    }
  }
  let flareSpr = null;
  function drawParts() {
    if (!flareSpr) {
      flareSpr = document.createElement('canvas'); flareSpr.width = flareSpr.height = 128;
      const g = flareSpr.getContext('2d'), rg = g.createRadialGradient(64, 64, 2, 64, 64, 64);
      rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.25, 'rgba(255,240,170,.85)'); rg.addColorStop(0.6, 'rgba(255,170,60,.25)'); rg.addColorStop(1, 'rgba(255,120,0,0)');
      g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
    }
    for (const p of parts) {
      const a = Math.max(0, p.life / p.max);
      if (p.t === 'flare') {
        const R = p.r * (1.15 - a * 0.4);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, a * 1.6);
        ctx.drawImage(flareSpr, p.x - R, p.y - R, R * 2, R * 2);
        // bintang pecah (gaya komik)
        ctx.fillStyle = 'rgba(255,250,220,.9)'; ctx.beginPath();
        for (let i = 0; i < 16; i++) { const an = p.a + i / 16 * Math.PI * 2, rr2 = (i % 2 ? 0.22 : 0.62) * R; i ? ctx.lineTo(p.x + Math.cos(an) * rr2, p.y + Math.sin(an) * rr2) : ctx.moveTo(p.x + Math.cos(an) * rr2, p.y + Math.sin(an) * rr2); }
        ctx.closePath(); ctx.fill();
        ctx.restore();
      } else if (p.t === 'spark') {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = p.c; ctx.globalAlpha = Math.min(1, a * 2); ctx.lineWidth = p.w;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); ctx.stroke();
        ctx.restore();
      } else if (p.t === 'smoke') {
        ctx.fillStyle = `rgba(${p.c},${a * 0.45})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      } else if (p.t === 'fire') {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const col = a > 0.6 ? '255,240,180' : a > 0.35 ? '255,160,50' : '200,60,20';
        ctx.fillStyle = `rgba(${col},${Math.min(1, a * 1.4)})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.6 + a * 0.6), 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (p.t === 'ring') {
        ctx.strokeStyle = p.c + a + ')'; ctx.lineWidth = 5 * a + 1;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke();
      } else if (p.t === 'zap') {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        const n = 7, zp = [];
        for (let i = 0; i <= n; i++) { const u = i / n, j = i && i < n ? 12 : 0; zp.push([p.x + (p.x2 - p.x) * u + rnd(-j, j), p.y + (p.y2 - p.y) * u + rnd(-j, j)]); }
        ctx.globalAlpha = a; ctx.strokeStyle = p.c; ctx.lineWidth = p.big ? 26 : 10;
        ctx.beginPath(); zp.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = p.big ? 8 : 3; ctx.stroke();
        ctx.restore();
      } else if (p.t === 'claw') {
        const L = 70 * p.s * (0.55 + 0.45 * Math.min(1, (1 - a) * 6));
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.lineCap = 'round'; ctx.globalAlpha = Math.min(1, a * 2);
        for (let i = -1; i <= 1; i++) {
          const x0 = i * 18 * p.s;
          ctx.beginPath(); ctx.moveTo(x0 - 6, -L); ctx.quadraticCurveTo(x0 + 12, 0, x0 - 6, L);
          ctx.lineWidth = 12 * p.s; ctx.strokeStyle = 'rgba(40,10,0,.5)'; ctx.stroke();
          ctx.lineWidth = 7 * p.s; ctx.strokeStyle = p.c; ctx.stroke();
          ctx.lineWidth = 2.5 * p.s; ctx.strokeStyle = '#ffffff'; ctx.stroke();
        }
        ctx.restore();
      } else if (p.t === 'slash') {
        const L = p.big ? 1100 : 760, wv = (p.big ? 26 : 12) * Math.min(1, a * 1.6);
        const dx = Math.cos(p.a) * L / 2, dy = Math.sin(p.a) * L / 2;
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
        ctx.globalAlpha = a; ctx.strokeStyle = p.c; ctx.lineWidth = wv * 2.2;
        ctx.beginPath(); ctx.moveTo(p.x - dx, p.y - dy); ctx.lineTo(p.x + dx, p.y + dy); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = wv * 0.7; ctx.stroke();
        ctx.restore();
      } else if (p.t === 'xmark') {
        // ✖️ letupan X (Kain X — KEPUM!)
        const k = p.s * (0.7 + (1 - a) * 0.9), R = 46 * k;
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.globalAlpha = Math.min(1, a * 1.8);
        ctx.beginPath(); ctx.moveTo(p.x - R, p.y - R); ctx.lineTo(p.x + R, p.y + R); ctx.moveTo(p.x + R, p.y - R); ctx.lineTo(p.x - R, p.y + R);
        ctx.strokeStyle = '#ff2a6d'; ctx.lineWidth = 20 * k; ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6 * k; ctx.stroke();
        ctx.restore();
      } else if (p.t === 'bolt') {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round';
        ctx.strokeStyle = `rgba(150,200,255,${a * 0.7})`; ctx.lineWidth = p.big ? 46 : 18;
        ctx.beginPath(); p.pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
        ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = p.big ? 14 : 6; ctx.stroke();
        ctx.restore();
      } else if (p.t === 'arc') {
        const R = { kick: 115, spin: 150, up: 120, down: 120, big: 165, low: 125 }[p.kind] * p.size;
        const [a0, a1] = { kick: [-0.9, 0.7], spin: [-1.7, 1.1], up: [1.3, -1.5], down: [-1.5, 1.3], big: [-2.3, 1.6], low: [-0.5, 0.9] }[p.kind];
        const cy = p.y - ({ kick: 175, spin: 200, up: 215, down: 200, big: 200, low: 95 }[p.kind]) * p.size;
        ctx.save(); ctx.translate(p.x, cy); ctx.scale(p.facing, 1);
        ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
        const n = 10;
        for (let i = 0; i < n; i++) {
          const u0 = i / n, u1 = (i + 1) / n;
          ctx.globalAlpha = a * (0.15 + 0.85 * u1);
          ctx.strokeStyle = i > n - 3 ? '#ffffff' : p.c; ctx.lineWidth = (4 + u1 * 14) * p.size;
          ctx.beginPath(); ctx.arc(30 * p.size, 0, R, a0 + (a1 - a0) * u0, a0 + (a1 - a0) * u1, a1 < a0); ctx.stroke();
        }
        ctx.restore();
      } else if (p.t === 'debris') {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
        ctx.globalAlpha = Math.min(1, a * 3); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.7);
        ctx.restore();
      }
    }
  }
  function outlinedText(text, x, y, size, fill, align, stroke, maxW) {
    ctx.font = `900 ${size}px ${FONT}`;
    if (maxW) { const w = ctx.measureText(text).width; if (w > maxW) { size *= maxW / w; ctx.font = `900 ${size}px ${FONT}`; } }
    ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(3, size / 7); ctx.strokeStyle = stroke || '#12162a';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = fill; ctx.fillText(text, x, y);
  }
  function drawFloats() {
    for (const f of floats) {
      ctx.globalAlpha = Math.min(1, f.life * 2.5);
      const s = f.size * (1 + (1 - f.life) * 0.15);
      outlinedText(f.text, f.x, f.y, s, f.c);
    }
    ctx.globalAlpha = 1;
  }
  function drawFloaters() {
    const T = THEMES[theme];
    ctx.save();
    if (T.embers) ctx.globalCompositeOperation = 'lighter';
    for (const d of drops) {
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r * (T.embers ? 0.6 : 1), 0, Math.PI * 2);
      if (T.bubbles) { ctx.strokeStyle = 'rgba(220,250,255,.55)'; ctx.lineWidth = 1.5; ctx.stroke(); }
      else { ctx.fillStyle = `rgba(255,${120 + Math.round(80 * Math.sin(time * 5 + d.ph))},30,${0.5 + 0.4 * Math.sin(time * 7 + d.ph)})`; ctx.fill(); }
    }
    ctx.restore();
  }
  // 🌪️ puting beliung (twister) di kiri & kanan latar Dunia Fayyadh
  function drawTwisters() {
    ctx.save(); ctx.lineCap = 'round';
    for (const [bx, ph, sc] of [[95, 0, 1], [872, 2.1, 0.86]]) {
      const top = 70, bot = GROUND - 10, n = 22, L = [], R = [];
      const at = u => ({ x: bx + Math.sin(time * 1.2 + ph + u * 3.2) * 30 * u * sc, y: bot - (bot - top) * u, rx: (12 + Math.pow(u, 1.7) * 105) * sc });
      for (let i = 0; i <= n; i++) { const p = at(i / n); L.push([p.x - p.rx, p.y]); R.push([p.x + p.rx, p.y]); }
      const gr = ctx.createLinearGradient(0, top, 0, bot);
      gr.addColorStop(0, 'rgba(120,105,175,.58)'); gr.addColorStop(1, 'rgba(180,170,220,.32)');
      ctx.fillStyle = gr; ctx.beginPath(); L.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); for (let i = R.length - 1; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]); ctx.closePath(); ctx.fill();
      // jalur angin berpusing
      for (let k = 0; k < 16; k++) {
        const u = ((k / 16) + time * 0.12) % 1, p = at(u), a = time * 7 + k * 1.9;
        if (Math.sin(a) < 0) continue;
        const x1 = p.x + Math.cos(a) * p.rx, x2 = p.x + Math.cos(a + 0.9) * p.rx;
        ctx.strokeStyle = `rgba(235,230,255,${0.25 + 0.3 * Math.sin(a)})`; ctx.lineWidth = 3 * sc;
        ctx.beginPath(); ctx.moveTo(x1, p.y); ctx.quadraticCurveTo((x1 + x2) / 2, p.y + 5 * sc, x2, p.y + 2); ctx.stroke();
      }
      // serpihan berterbangan
      for (let j = 0; j < 9; j++) {
        const u = ((j / 9) + time * 0.18 + ph) % 1, p = at(u), a = time * 5 + j * 2.3, s2 = (3 + (j % 3) * 2) * sc;
        ctx.fillStyle = j % 3 ? 'rgba(90,70,110,.8)' : 'rgba(182,255,0,.7)';
        ctx.fillRect(p.x + Math.cos(a) * p.rx * 1.15 - s2 / 2, p.y + Math.sin(a) * 8 - s2 / 2, s2, s2);
      }
      // debu di kaki puting beliung
      ctx.fillStyle = 'rgba(200,190,230,.18)'; ctx.beginPath(); ctx.ellipse(at(0).x, bot + 2, 60 * sc, 10 * sc, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  // 🪼 jellyfish kecil bercahaya terapung naik di latar Dunia Fayyadh
  function drawSkyJellies() {
    ctx.save(); ctx.lineCap = 'round';
    for (const d of drops) {
      const r = d.r, x = d.x, y = d.y, a = 0.35 + 0.2 * Math.sin(time * 2 + d.ph), pu = 1 + 0.08 * Math.sin(time * 3 + d.ph);
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(${d.c},${a * 0.35})`;
      ctx.beginPath(); ctx.arc(x, y, r * 2.1, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = `rgba(${d.c},${a})`; ctx.lineWidth = Math.max(1.2, r * 0.16);
      for (let i = 0; i < 3; i++) { const tx = x + (i - 1) * r * 0.5; ctx.beginPath(); ctx.moveTo(tx, y); ctx.quadraticCurveTo(tx + Math.sin(time * 3 + d.ph + i) * r * 0.5, y + r, tx, y + r * 2); ctx.stroke(); }
      ctx.fillStyle = `rgba(${d.c},${a + 0.25})`;
      ctx.beginPath(); ctx.moveTo(x - r * pu, y + r * 0.1); ctx.bezierCurveTo(x - r * pu, y - r * 1.2, x + r * pu, y - r * 1.2, x + r * pu, y + r * 0.1); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  function drawRain() {
    ctx.strokeStyle = 'rgba(200,220,255,.35)'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (const d of drops) { ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + 5, d.y - 22); }
    ctx.stroke();
  }
  function drawBolt() {
    if (bolt <= 0) return;
    ctx.fillStyle = `rgba(230,240,255,${bolt * 0.9})`; ctx.fillRect(-M, -M, W + M * 2, H + M * 2);
    if (bolt > 0.2) {
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
      ctx.beginPath(); let x = 300 + (nextBolt * 97) % 400, y = 0; ctx.moveTo(x, y);
      while (y < 300) { x += rnd(-30, 30); y += rnd(20, 40); ctx.lineTo(x, y); }
      ctx.stroke();
    }
  }

  function hudFrame(x, y, w, h, r) {
    const fg = ctx.createLinearGradient(0, y, 0, y + h);
    fg.addColorStop(0, 'rgba(30,38,70,.92)'); fg.addColorStop(1, 'rgba(8,10,24,.92)');
    ctx.fillStyle = fg; Robot.rr(ctx, x, y, w, h, r); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,210,63,.75)'; ctx.stroke();
  }
  function hpBar(x, y, w, h, f, right) {
    hudFrame(x - 5, y - 5, w + 10, h + 10, 10);
    const pct = clamp(f.hp / f.maxHp, 0, 1), gh = clamp(f.hpShow / f.maxHp, 0, 1);
    const draw = (p, c1, c2) => {
      if (p <= 0) return;
      const bw = w * p, bx = right ? x + w - bw : x;
      const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, c1); g.addColorStop(1, c2);
      ctx.fillStyle = g; Robot.rr(ctx, bx, y, bw, h, 6); ctx.fill();
    };
    draw(gh, '#ffd0a0', '#ff7a4a');
    if (pct > 0.5) draw(pct, '#8dff9f', '#1fae4f'); else if (pct > 0.25) draw(pct, '#ffe680', '#e59a12'); else draw(pct, '#ff9a8a', '#d42a2a');
    ctx.fillStyle = 'rgba(255,255,255,.32)';
    if (pct > 0) { const bw = w * pct; Robot.rr(ctx, right ? x + w - bw : x, y + 2, bw, h * 0.32, 4); ctx.fill(); }
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    for (let i = 1; i < 10; i++) ctx.fillRect(x + (w * i) / 10 - 1, y + h * 0.55, 2, h * 0.45);
  }
  function enBar(x, y, w, h, f, right) {
    hudFrame(x - 3, y - 3, w + 6, h + 6, 6);
    const p = clamp(f.energy / 100, 0, 1), full = p >= 1;
    const bw = w * p, bx = right ? x + w - bw : x;
    if (bw > 0) {
      const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#9be8ff'); g.addColorStop(1, '#1f8fe0');
      ctx.fillStyle = full ? (Math.sin(time * 12) > 0 ? '#ffffff' : f.d.glow) : g;
      Robot.rr(ctx, bx, y, bw, h, 4); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.3)'; Robot.rr(ctx, bx, y + 1, bw, h * 0.35, 3); ctx.fill();
    }
  }
  function fmt(s) { s = Math.max(0, Math.ceil(s)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
  function superBar(x, y, w, h, f, right) {
    hudFrame(x - 3, y - 3, w + 6, h + 6, 6);
    const p = clamp(f.superE / 100, 0, 1), bw = w * p;
    if (bw > 0) {
      const g = ctx.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, '#ff9f1c'); g.addColorStop(1, '#ffe066');
      ctx.fillStyle = p >= 1 && Math.sin(time * 12) > 0 ? '#ffffff' : g;
      Robot.rr(ctx, right ? x + w - bw : x, y, bw, h, 4); ctx.fill();
    }
  }

  function drawHUD() {
    const bw = 350;
    outlinedText(P.name, 22, 20, 18, '#ffffff', 'left', null, 400);
    outlinedText(E.name, W - 22, 20, 18, '#ffffff', 'right', null, 400);
    hpBar(22, 34, bw, 24, P, false);
    hpBar(W - 22 - bw, 34, bw, 24, E, true);
    for (const [f, rt] of [[P, false], [E, true]]) {
      if (!f.zone) continue;
      const x = rt ? W - 22 - bw : 22, ww = bw * clamp(f.zone.t / ZONE_T, 0, 1);
      ctx.fillStyle = f.zone.t < 1.5 && Math.sin(time * 24) < 0 ? '#ffb020' : '#ffe27a'; Robot.rr(ctx, rt ? x + bw - ww : x, 29, ww, 4, 2); ctx.fill();
    }
    for (const [f, rt] of [[P, false], [E, true]]) {
      if (!(f.iceSh > 0)) continue;
      const x = rt ? W - 22 - bw : 22, ww = bw * clamp(f.iceSh / f.iceMax, 0, 1);
      ctx.fillStyle = 'rgba(10,20,40,.65)'; Robot.rr(ctx, x, 60, bw, 6, 3); ctx.fill();
      ctx.fillStyle = f.iceT < 1.5 && Math.sin(time * 26) < 0 ? '#7fd8ff' : '#c8f6ff'; Robot.rr(ctx, rt ? x + bw - ww : x, 60, ww, 6, 3); ctx.fill();
      outlinedText('❄️', rt ? x - 6 : x + bw + 6, 64, 13, '#c8f6ff', rt ? 'right' : 'left');
    }
    enBar(22, 68, 220, 11, P, false);
    enBar(W - 22 - 220, 68, 220, 11, E, true);
    outlinedText(P.power === 'semua' ? POWERS[POWER_IDS[P.powerIdx % POWER_IDS.length]].ikon : POWERS[P.power] ? POWERS[P.power].ikon : '⚡', 250, 73, 17, '#ffe14d', 'left');
    outlinedText(E.power === 'rawak' ? '🎲' : (POWERS[E.power] ? POWERS[E.power].ikon : '⚡'), W - 250, 73, 17, '#ffe14d', 'right');
    if (P.energy >= 100) outlinedText('PENUH! Tekan ⚡', 276, 74, 14, Math.sin(time * 10) > 0 ? '#ffe14d' : '#ffffff', 'left');
    else if (P.hint > 0) outlinedText('Belum penuh!', 276, 74, 14, '#ff9d9d', 'left');
    superBar(22, 88, 220, 8, P, false);
    if (E.superMult > 0) superBar(W - 22 - 220, 88, 220, 8, E, true);
    outlinedText('⭐', 250, 92, 15, GOLD, 'left');
    if (E.superMult > 0) outlinedText('⭐', W - 250, 92, 15, GOLD, 'right');
    if (P.superE >= 100) outlinedText('HYPER SEDIA!', 274, 93, 14, Math.sin(time * 12) > 0 ? GOLD : '#ffffff', 'left');
    else if (P.hintS > 0) outlinedText('Belum penuh!', 274, 93, 14, '#ff9d9d', 'left');
    // pemasa pusingan
    const tg = ctx.createRadialGradient(W / 2, 34, 4, W / 2, 44, 34);
    tg.addColorStop(0, '#2c3770'); tg.addColorStop(1, '#0a0e22');
    ctx.fillStyle = tg; ctx.beginPath(); ctx.arc(W / 2, 44, 32, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,210,63,.3)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(W / 2, 44, 29, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = roundT <= 10 ? '#ff6b6b' : '#ffd23f'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(W / 2, 44, 29, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(roundT / 90, 0, 1)); ctx.stroke(); ctx.lineCap = 'butt';
    outlinedText(String(Math.ceil(roundT)), W / 2, 46, 30, roundT <= 10 ? '#ff6b6b' : '#ffffff');
    { const D = DIFF[E.diff] || diffNow(); outlinedText('PERINGKAT ' + level + ' • ' + D.ikon + ' ' + D.nama.toUpperCase(), W / 2, 90, 13, D.c); }
    // kiraan masa rehat
    if (typeof Rehat !== 'undefined') {
      const rem = Rehat.remaining();
      const txt = '⏰ Rehat ' + fmt(rem);
      ctx.font = `900 13px ${FONT}`;
      const tw = ctx.measureText(txt).width + 18;
      ctx.fillStyle = rem < 60 ? 'rgba(220,60,60,.85)' : 'rgba(10,14,30,.7)';
      Robot.rr(ctx, W / 2 - tw / 2, 102, tw, 22, 11); ctx.fill();
      outlinedText(txt, W / 2, 114, 13, '#ffffff');
    }
  }

  function drawBanner() {
    if (phase === 'intro' || (phase === 'fight' && phaseT < 4.1)) {
      if (phaseT < 0) {
        // 🤝 animasi gabung sedang berjalan
      } else if (phaseT < 1.5) {
        const u = Math.min(1, phaseT / 0.3);
        outlinedText((levelInfo(level).boss ? '👑 BOS • ' : '') + 'PERINGKAT ' + level, W / 2 + (1 - u) * -400, 210, 64, '#ffd23f', 'center', null, 900);
        outlinedText(P.name + '  VS  ' + E.name, W / 2 + (1 - u) * 400, 275, 30, '#ffffff', 'center', null, 900);
        { const D = diffNow(); outlinedText(D.ikon + ' TAHAP ' + D.nama.toUpperCase(), W / 2 + (1 - u) * -400, 152, 26, D.c, 'center', null, 900); }
        if (tip) outlinedText('💡 Tip: ' + tip, W / 2, 330, 22, '#7df9ff');
      } else if (phaseT < 3.3) {
        const n = 3 - Math.floor((phaseT - 1.5) / 0.6), u = ((phaseT - 1.5) % 0.6) / 0.6;
        outlinedText(String(n), W / 2, 240, 110 * (1.3 - u * 0.3), '#ffffff');
      } else {
        const u = (phaseT - 3.3) / 0.8;
        ctx.globalAlpha = 1 - Math.max(0, u - 0.6) / 0.4;
        outlinedText('LAWAN!', W / 2, 240, 100 * (1 + u * 0.15), '#ff5e3a');
        ctx.globalAlpha = 1;
      }
    }
    if (banner && (phase === 'fight' || phase === 'ko')) {
      const u = 1 - banner.life / banner.max;
      const sc = u < 0.12 ? 0.6 + u / 0.12 * 0.5 : u < 0.2 ? 1.1 - (u - 0.12) / 0.08 * 0.1 : 1;
      ctx.globalAlpha = Math.min(1, banner.life * 3);
      outlinedText(banner.text, W / 2, 196, 34 * sc, banner.c, 'center', '#12162a', 900);
      ctx.globalAlpha = 1;
    }
    if (phase === 'fight' && resumeT > 0) {
      if (resumeT > 0.7) outlinedText('SEDIA...', W / 2, 240, 70, '#ffd23f');
      else outlinedText('LAWAN!', W / 2, 240, 100, '#ff5e3a');
    }
    if (phase === 'ko' || phase === 'done') {
      const u = Math.min(1, phaseT / 0.25);
      const txt = timeUp ? 'MASA TAMAT!' : 'K.O.!';
      outlinedText(txt, W / 2, 220, (timeUp ? 70 : 120) * (2 - u), '#ff3d3d', 'center', '#ffffff');
      if (phaseT > 1.5) {
        const win = winner === P;
        outlinedText(win ? 'KAMU MENANG! 🏆' : 'ALAMAK, KALAH!', W / 2, 310, 42, win ? '#ffe14d' : '#9ecbff');
      }
    }
  }

  function drawGarage() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#26304a'); g.addColorStop(1, '#0c111d');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,.04)';
    for (let x = 0; x < W; x += 80) ctx.fillRect(x, 0, 4, GROUND);
    ctx.fillStyle = 'rgba(255,255,255,.05)';
    for (let y = 60; y < GROUND; y += 90) ctx.fillRect(0, y, W, 3);
    // lampu sorot
    const sg = ctx.createRadialGradient(250, 120, 10, 250, 380, 330);
    sg.addColorStop(0, 'rgba(255,255,220,.28)'); sg.addColorStop(1, 'rgba(255,255,220,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(200, 0); ctx.lineTo(300, 0); ctx.lineTo(470, GROUND); ctx.lineTo(30, GROUND); ctx.closePath(); ctx.fill();
    // lantai
    ctx.fillStyle = '#1a2030'; ctx.fillRect(0, GROUND - 8, W, H);
    for (let x = -40; x < W; x += 40) {
      ctx.fillStyle = '#ffcc00'; ctx.beginPath(); ctx.moveTo(x, H - 18); ctx.lineTo(x + 20, H - 18); ctx.lineTo(x + 40, H); ctx.lineTo(x + 20, H); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.moveTo(x + 20, H - 18); ctx.lineTo(x + 40, H - 18); ctx.lineTo(x + 60, H); ctx.lineTo(x + 40, H); ctx.closePath(); ctx.fill();
    }
    // pelantar
    ctx.fillStyle = '#3a4560'; ctx.beginPath(); ctx.ellipse(250, GROUND + 6, 160, 26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = P ? P.d.glow : '#5ff6ff'; ctx.lineWidth = 3; ctx.globalAlpha = 0.6 + Math.sin(time * 3) * 0.3;
    ctx.beginPath(); ctx.ellipse(250, GROUND + 6, 150, 22, 0, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
    if (P) {
      // robot 🏔️ super gergasi dikecilkan sedikit dalam garaj supaya kepala tidak terpotong
      const gk = P.vehicle ? 1 : Math.min(1, 1.26 / P.size);
      ctx.save(); if (gk < 1) { ctx.translate(P.x, GROUND); ctx.scale(gk, gk); ctx.translate(-P.x, -GROUND); }
      drawShadow(P); if (P.vehicle) Robot.drawVehicle(ctx, P); else Robot.draw(ctx, P);
      drawGabungFx();
      ctx.restore();
    }
    drawParts();
  }

  function drawSuperBack() {
    if (!superSeq) return;
    const S = superSeq, f = S.f, tt = S.t - 0.9, rgb = rgbOf(S.col);
    const cx = f.x, cy = f.y - 170 * f.size;
    if (S.type === 'gerhana' || S.type === 'gerhana1000') drawEclipse(S);
    ctx.save();
    if (S.type === 'tornado' && S.tw > 0) drawTornado(S);
    if (S.type === 'api1000' && S.sky) {
      const g = ctx.createLinearGradient(0, 0, 0, GROUND);
      g.addColorStop(0, `rgba(255,40,0,${0.45 * S.sky})`); g.addColorStop(1, `rgba(255,140,20,${0.18 * S.sky})`);
      ctx.fillStyle = g; ctx.fillRect(-M * 3, -M * 3, W + M * 6, GROUND + M * 3);
    }
    if (S.type === 'boostspike') {
      if (S.warn > 0) drawSpikeWarn(S.wx, 90 + 170 * S.warn, S.warn);
      for (const q of S.sp || []) { const grow = q.t < 0.1 ? q.t / 0.1 : q.t > q.dur - 0.15 ? (q.dur - q.t) / 0.15 : 1; drawRedSpike(q.x, q.h * grow, q.w); }
      if (S.big && S.big.h > 2) {
        const b = S.big, k = b.h / 470;
        drawRedSpike(b.x - b.w * 0.55, 190 * k, 90); drawRedSpike(b.x + b.w * 0.55, 210 * k, 96);
        drawRedSpike(b.x, b.h, b.w);
      }
    }
    if (S.type === 'gerudi' && S.warn > 0) { ctx.save(); ctx.fillStyle = `rgba(0,0,0,${0.4 * S.warn})`; ctx.beginPath(); ctx.ellipse(S.wx, GROUND + 2, 40 + 90 * S.warn, 10 + 10 * S.warn, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    if (S.type === 'lompat') {
      if (S.moon > 0) drawMoon(W - 190, 118, 78, S.moon);
      if (S.warn > 0) { ctx.save(); ctx.fillStyle = `rgba(0,0,0,${0.35 * S.warn})`; ctx.beginPath(); ctx.ellipse(S.wx, GROUND + 2, 40 + 90 * S.warn, 10 + 10 * S.warn, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    }
    if (S.type === 'apiais' && S.sky) {
      // langit separuh api (kiri) separuh ais (kanan)
      const g = ctx.createLinearGradient(0, 0, W, 0);
      g.addColorStop(0, `rgba(255,50,0,${0.45 * S.sky})`); g.addColorStop(0.44, `rgba(255,130,30,${0.3 * S.sky})`);
      g.addColorStop(0.56, `rgba(90,190,255,${0.3 * S.sky})`); g.addColorStop(1, `rgba(60,140,255,${0.45 * S.sky})`);
      ctx.fillStyle = g; ctx.fillRect(-M * 3, -M * 3, W + M * 6, GROUND + M * 3);
    }
    if ((S.type === 'ais' || S.type === 'ais1200') && S.snow) { ctx.fillStyle = `rgba(190,235,255,${0.22 * S.snow})`; ctx.fillRect(-M * 3, -M * 3, W + M * 6, H + M * 6); }
    ctx.globalCompositeOperation = 'lighter';
    const novaLike = S.type === 'nova' || S.type === 'kosmik';
    const charging = S.t < 0.9 || (novaLike && tt < 0.4);
    if (charging) {
      const pw = S.t < 0.9 ? Math.min(1, S.t / 0.3) : 1 - tt / 0.4;
      const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, 260 * f.size);
      g.addColorStop(0, `rgba(255,255,230,${0.8 * pw})`); g.addColorStop(0.5, `rgba(${rgb},${0.4 * pw})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 260 * f.size, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(${rgb},${0.3 * pw})`;
      for (let i = 0; i < 14; i++) {
        const a = time * 1.6 + (i / 14) * Math.PI * 2, L = 420 * f.size;
        ctx.beginPath(); ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a - 0.08) * L, cy + Math.sin(a - 0.08) * L);
        ctx.lineTo(cx + Math.cos(a + 0.08) * L, cy + Math.sin(a + 0.08) * L);
        ctx.closePath(); ctx.fill();
      }
    } else if (novaLike && tt >= 0.4) {
      const tx = S.sx - f.facing * 120, ty = GROUND - 600 - 180 * f.size;
      const g = ctx.createLinearGradient(f.x, f.y - 180 * f.size, tx, ty);
      g.addColorStop(0, 'rgba(255,250,210,.95)'); g.addColorStop(0.3, 'rgba(255,190,40,.6)'); g.addColorStop(1, 'rgba(255,120,0,0)');
      ctx.strokeStyle = g; ctx.lineCap = 'round';
      ctx.lineWidth = 120 * f.size; ctx.globalAlpha = 0.5;
      ctx.beginPath(); ctx.moveTo(f.x, f.y - 180 * f.size); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.lineWidth = 50 * f.size; ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.moveTo(f.x, f.y - 180 * f.size); ctx.lineTo(tx, ty); ctx.stroke();
    } else if (S.type === 'petir' || S.type === 'pedangkilat') {
      // aura elektrik
      const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, 200 * f.size);
      g.addColorStop(0, 'rgba(200,235,255,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 200 * f.size, 0, Math.PI * 2); ctx.fill();
    }
    if (S.type === 'ais' && S.waveX != null) {
      const x0 = Math.min(S.wx0, S.waveX), x1 = Math.max(S.wx0, S.waveX);
      ctx.fillStyle = 'rgba(200,245,255,.55)';
      for (let x = x0; x <= x1; x += 26) {
        const h = 26 + ((x * 13) % 30);
        ctx.beginPath(); ctx.moveTo(x - 12, GROUND); ctx.lineTo(x, GROUND - h); ctx.lineTo(x + 12, GROUND); ctx.closePath(); ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawMissile(x, y, vx, vy, accent, sc) {
    const a = Math.atan2(vy, vx);
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(sc, sc);
    ctx.globalCompositeOperation = 'lighter';
    const fl = 16 + Math.random() * 10;
    ctx.fillStyle = 'rgba(255,170,60,.9)';
    ctx.beginPath(); ctx.moveTo(-12, -5); ctx.lineTo(-12 - fl, 0); ctx.lineTo(-12, 5); ctx.closePath(); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    Robot.rr(ctx, -13, -5.5, 24, 11, 5); ctx.fillStyle = '#e9edf3'; ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = '#141a2c'; ctx.stroke();
    ctx.fillStyle = accent; ctx.beginPath(); ctx.moveTo(11, -5.5); ctx.quadraticCurveTo(20, 0, 11, 5.5); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawEclipse(S) {
    const tt = S.t - 0.9, m = clamp(tt / 0.6, 0, 1);
    ctx.save();
    ctx.fillStyle = `rgba(0,0,0,${0.5 * Math.min(1, S.t / 0.6)})`;
    ctx.fillRect(-M * 3, -M * 3, W + M * 6, H + M * 6);
    if (tt < 0 || S.ex == null) { ctx.restore(); return; }
    const ex = S.ex, ey = S.ey, R = 58;
    ctx.globalCompositeOperation = 'lighter';
    const cr = R + 40 * m + Math.sin(time * 6) * 5;
    const g = ctx.createRadialGradient(ex, ey, R * 0.8, ex, ey, cr * 2.3);
    g.addColorStop(0, `rgba(255,${(210 - 150 * m) | 0},${(140 - 110 * m) | 0},0.95)`);
    g.addColorStop(0.35, `rgba(255,40,70,${0.35 + 0.35 * m})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ex, ey, cr * 2.3, 0, Math.PI * 2); ctx.fill();
    if (m >= 1) {
      ctx.fillStyle = 'rgba(255,60,90,.55)';
      for (let i = 0; i < 14; i++) {
        const a = time * 0.6 + (i / 14) * Math.PI * 2, L = R + 55 + Math.sin(time * 5 + i * 2) * 22;
        ctx.beginPath();
        ctx.moveTo(ex + Math.cos(a - 0.07) * R, ey + Math.sin(a - 0.07) * R);
        ctx.lineTo(ex + Math.cos(a) * L, ey + Math.sin(a) * L);
        ctx.lineTo(ex + Math.cos(a + 0.07) * R, ey + Math.sin(a + 0.07) * R);
        ctx.closePath(); ctx.fill();
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(ex, ey, R - 2, 0, Math.PI * 2); ctx.fill();
    const mx = ex + (1 - m) * 150;
    ctx.fillStyle = '#06060d'; ctx.beginPath(); ctx.arc(mx, ey, R, 0, Math.PI * 2); ctx.fill();
    if (m >= 1) { ctx.strokeStyle = 'rgba(255,40,80,.9)'; ctx.lineWidth = 3; ctx.stroke(); }
    ctx.restore();
  }

  function tornadoW(fr) { return 26 + fr * fr * 170 + fr * 30; }
  function drawTornado(S) {
    const tw = S.tw, Ht = 520 * tw, x0 = S.tx, N = 22;
    // badan corong
    ctx.fillStyle = `rgba(170,240,255,${0.13 * tw})`;
    ctx.beginPath();
    for (let i = 0; i <= N; i++) { const fr = i / N; ctx.lineTo(x0 + Math.sin(time * 5 + fr * 6) * 16 * fr - tornadoW(fr) * tw, GROUND - fr * Ht); }
    for (let i = N; i >= 0; i--) { const fr = i / N; ctx.lineTo(x0 + Math.sin(time * 5 + fr * 6) * 16 * fr + tornadoW(fr) * tw, GROUND - fr * Ht); }
    ctx.closePath(); ctx.fill();
    // gelang angin berpusing
    ctx.lineWidth = 5;
    for (let i = 0; i <= N; i++) {
      const fr = i / N, w = tornadoW(fr) * tw, y = GROUND - fr * Ht, xc = x0 + Math.sin(time * 5 + fr * 6) * 16 * fr;
      ctx.strokeStyle = `rgba(200,255,255,${(0.16 + 0.3 * (1 - fr)) * tw})`;
      ctx.setLineDash([w * 0.7, w * 0.5]); ctx.lineDashOffset = -time * 600 - i * 30;
      ctx.beginPath(); ctx.ellipse(xc, y, w, Math.max(4, w * 0.16), 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.setLineDash([]);
    // debu di kaki taufan
    if (Math.random() < 0.5 * tw) parts.push({ t: 'smoke', x: x0 + rnd(-60, 60), y: GROUND - 6, vx: rnd(-160, 160), vy: rnd(-90, -20), r: rnd(8, 14), life: 0.5, max: 0.6, c: '200,190,170' });
  }

  function drawSaw(x, y, r, a, glow, hub) {
    if (r < 2) return;
    ctx.save(); ctx.translate(x, y);
    if (glow > 0) {
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 1.35);
      g.addColorStop(0, `rgba(255,200,110,${glow})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.rotate(a);
    const n = Math.max(10, Math.round(r / 5)), T = Math.PI * 2;
    ctx.beginPath();
    for (let i = 0; i < n; i++) { const a0 = (i / n) * T, a1 = ((i + 0.6) / n) * T; ctx.lineTo(Math.cos(a0) * r, Math.sin(a0) * r); ctx.lineTo(Math.cos(a1) * r * 0.82, Math.sin(a1) * r * 0.82); }
    ctx.closePath(); ctx.fillStyle = '#d6dce6'; ctx.fill();
    ctx.lineWidth = Math.max(2, r * 0.035); ctx.strokeStyle = '#141a2c'; ctx.stroke();
    ctx.fillStyle = '#9aa5b4'; ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, T); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3a3f4f';
    for (let i = 0; i < 4; i++) { const b = (i / 4) * T; ctx.beginPath(); ctx.arc(Math.cos(b) * r * 0.38, Math.sin(b) * r * 0.38, r * 0.1, 0, T); ctx.fill(); }
    ctx.fillStyle = hub || '#e07a1f'; ctx.beginPath(); ctx.arc(0, 0, r * 0.18, 0, T); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawScrap(q) {
    ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.a);
    ctx.lineWidth = 3; ctx.strokeStyle = '#141a2c';
    const s = q.s;
    if (q.shape === 0) {
      ctx.fillStyle = '#9aa5b4'; ctx.beginPath();
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, rr = i % 2 ? s * 0.75 : s; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#3a3f4f'; ctx.beginPath(); ctx.arc(0, 0, s * 0.3, 0, Math.PI * 2); ctx.fill();
    } else if (q.shape === 1) {
      Robot.rr(ctx, -s, -s * 0.55, s * 2, s * 1.1, 4); ctx.fillStyle = '#7d8794'; ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#c3ccd8'; ctx.fillRect(-s * 0.7, -s * 0.3, s * 0.5, s * 0.25);
    } else {
      Robot.rr(ctx, -s * 0.35, -s, s * 0.7, s * 2, 3); ctx.fillStyle = '#b8a24a'; ctx.fill(); ctx.stroke();
      Robot.rr(ctx, -s * 0.6, -s, s * 1.2, s * 0.5, 3); ctx.fillStyle = '#8d7b3a'; ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  function drawMagnet(S, f, o) {
    const tt = S.t - 0.9, mx = f.x, my = f.y - 395 * f.size + Math.sin(time * 8) * 4, R = 62 * S.mag;
    const tolak = tt >= 1.75, ta = Math.atan2(o.y - 170 * o.size - my, o.x - mx);
    // garis medan magnet
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.lineWidth = 4; ctx.setLineDash([14, 12]); ctx.lineDashOffset = (tolak ? 1 : -1) * time * 260;
    ctx.strokeStyle = tolak ? 'rgba(255,90,90,.7)' : 'rgba(120,190,255,.7)';
    const ox = o.x, oy = o.y - 170 * o.size;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(mx + Math.cos(ta) * R, my + Math.sin(ta) * R);
      ctx.quadraticCurveTo((mx + ox) / 2 + i * 30, (my + oy) / 2 - 80 + i * 60, ox, oy + i * 40);
      ctx.stroke();
    }
    ctx.restore();
    // ladam magnet raksasa
    ctx.save(); ctx.translate(mx, my); ctx.rotate(ta);
    ctx.lineCap = 'butt';
    ctx.strokeStyle = '#141a2c'; ctx.lineWidth = 40 * S.mag;
    ctx.beginPath(); ctx.arc(0, 0, R, Math.PI / 2, Math.PI * 1.5); ctx.moveTo(0, -R); ctx.lineTo(R * 0.8, -R); ctx.moveTo(0, R); ctx.lineTo(R * 0.8, R); ctx.stroke();
    ctx.strokeStyle = '#e63946'; ctx.lineWidth = 32 * S.mag;
    ctx.beginPath(); ctx.arc(0, 0, R, Math.PI / 2, Math.PI * 1.5); ctx.moveTo(0, -R); ctx.lineTo(R * 0.55, -R); ctx.moveTo(0, R); ctx.lineTo(R * 0.55, R); ctx.stroke();
    ctx.strokeStyle = '#e8eef5';
    ctx.beginPath(); ctx.moveTo(R * 0.55, -R); ctx.lineTo(R * 0.8, -R); ctx.moveTo(R * 0.55, R); ctx.lineTo(R * 0.8, R); ctx.stroke();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = tolak ? 'rgba(255,90,90,.5)' : 'rgba(120,190,255,.5)';
    for (const sy of [-R, R]) { ctx.beginPath(); ctx.arc(R * 0.9, sy, 22 + Math.sin(time * 20) * 4, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }

  // bola api bercahaya (penumbuk menyala)
  function drawFireOrb(x, y, r) {
    if (!(r > 2)) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const R = r * (1 + Math.sin(time * 30) * 0.06);
    const g = ctx.createRadialGradient(x, y, R * 0.1, x, y, R);
    g.addColorStop(0, 'rgba(255,255,220,0.95)'); g.addColorStop(0.35, 'rgba(255,200,60,0.85)'); g.addColorStop(0.7, 'rgba(255,90,20,0.5)'); g.addColorStop(1, 'rgba(255,40,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,120,20,0.5)';
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.45 + Math.sin(time * 14 + i) * 0.15, L = R * (1.15 + 0.35 * Math.sin(time * 20 + i * 2));
      ctx.beginPath(); ctx.moveTo(x + Math.cos(a - 0.35) * R * 0.6, y + Math.sin(a - 0.35) * R * 0.6);
      ctx.quadraticCurveTo(x + Math.cos(a) * L * 1.25, y + Math.sin(a) * L * 1.25, x + Math.cos(a + 0.35) * R * 0.6, y + Math.sin(a + 0.35) * R * 0.6); ctx.fill();
    }
    ctx.restore();
  }
  // ❄️ bola ais dengan kepingan salji
  function drawIceOrb(x, y, r, a) {
    if (!(r > 2)) return;
    const R = r * (1 + Math.sin(time * 24) * 0.05);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(x, y, R * 0.1, x, y, R * 1.3);
    g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.4, 'rgba(190,245,255,0.8)'); g.addColorStop(0.75, 'rgba(80,190,255,0.4)'); g.addColorStop(1, 'rgba(40,120,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R * 1.3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // bola ais pejal (supaya nampak jelas walaupun atas langit cerah)
    ctx.save();
    const sg = ctx.createRadialGradient(x - R * 0.3, y - R * 0.35, R * 0.1, x, y, R);
    sg.addColorStop(0, 'rgba(235,252,255,0.9)'); sg.addColorStop(0.6, 'rgba(120,205,255,0.75)'); sg.addColorStop(1, 'rgba(50,140,235,0.8)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(x, y, R * 0.92, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = Math.max(2, R * 0.07); ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.stroke();
    ctx.restore();
    ctx.save(); ctx.translate(x, y); ctx.rotate(a != null ? a : time * 3);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = Math.max(2, R * 0.12); ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const an = i * Math.PI / 3, c = Math.cos(an), sn = Math.sin(an), bx = c * R * 0.5, by = sn * R * 0.5;
      ctx.moveTo(0, 0); ctx.lineTo(c * R * 0.8, sn * R * 0.8);
      ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(an + 0.7) * R * 0.25, by + Math.sin(an + 0.7) * R * 0.25);
      ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(an - 0.7) * R * 0.25, by + Math.sin(an - 0.7) * R * 0.25);
    }
    ctx.stroke(); ctx.restore();
  }
  // 🔺 spike merah (robot TOPI PELANGI)
  function drawSpikeWarn(x, w, a) {
    ctx.save();
    ctx.strokeStyle = `rgba(255,70,70,${(0.5 + 0.5 * Math.sin(time * 40)) * Math.min(1, a + 0.3)})`; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(x, GROUND + 2, w * 0.75, 13, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = `rgba(255,40,40,${0.15 + a * 0.3})`; ctx.fill();
    ctx.restore();
  }
  function drawRedSpike(x, h, w) {
    if (!(h > 2)) return;
    ctx.save();
    const g = ctx.createLinearGradient(x, GROUND - h, x, GROUND);
    g.addColorStop(0, '#ffb3a8'); g.addColorStop(0.25, '#ff3d3d'); g.addColorStop(1, '#8e0f1a');
    ctx.beginPath(); ctx.moveTo(x - w / 2, GROUND + 4); ctx.quadraticCurveTo(x - w * 0.18, GROUND - h * 0.55, x, GROUND - h); ctx.quadraticCurveTo(x + w * 0.18, GROUND - h * 0.55, x + w / 2, GROUND + 4); ctx.closePath();
    ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#141a2c'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - w * 0.12, GROUND - h * 0.2); ctx.quadraticCurveTo(x - w * 0.06, GROUND - h * 0.6, x - 2, GROUND - h * 0.9);
    ctx.lineWidth = Math.max(2, w * 0.06); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.stroke();
    ctx.fillStyle = '#6b5a48'; ctx.strokeStyle = '#141a2c'; ctx.lineWidth = 3;
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + sd * w * 0.35, GROUND + 4); ctx.lineTo(x + sd * w * 0.6, GROUND - Math.min(26, h * 0.18)); ctx.lineTo(x + sd * w * 0.85, GROUND + 4); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.restore();
  }
  // ❄️ perisai ais heksagon (untuk SUPER 1200 Pelindung Ais)
  function drawHexShield(x, y, r, a, al) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.globalAlpha = al == null ? 1 : al;
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) { const an = Math.PI / 6 + i * Math.PI / 3; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(an) * r, Math.sin(an) * r); }
    const g = ctx.createLinearGradient(-r, -r, r, r);
    g.addColorStop(0, 'rgba(240,253,255,0.95)'); g.addColorStop(0.55, 'rgba(150,225,255,0.8)'); g.addColorStop(1, 'rgba(70,160,230,0.85)');
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = Math.max(1.5, r * 0.09); ctx.strokeStyle = '#ffffff'; ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) { const an = Math.PI / 6 + i * Math.PI / 3; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(an) * r * 0.58, Math.sin(an) * r * 0.58); }
    ctx.lineWidth = Math.max(1, r * 0.05); ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-r * 0.45, -r * 0.5); ctx.lineTo(-r * 0.1, -r * 0.62); ctx.lineWidth = Math.max(1.5, r * 0.1); ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.stroke();
    ctx.restore();
  }
  function drawSuperExtras(S, f, o) {
    const tt = S.t - 0.9;
    if (S.type === 'zombie') {
      for (const h of S.hands || []) { const u = S.stage >= 3 ? Math.max(0, 1 - S.landT / 0.35) : Math.min(1, h.age / 0.15); if (u > 0) drawZHand(h.x, h.k * 1.1, u, f.d); }
      if (S.truck) Robot.drawVehicle(ctx, { x: S.truck.x, y: GROUND - S.truck.z, facing: S.F, d: f.d, t: f.t, veh: 'monster', wheelA: S.truck.x / 22, vtilt: S.truck.tilt, thrust: 1, state: 'idle', size: f.size * 0.85 });
    }
    if (S.type === 'belalai') {
      if (S.wave && tt < 2.1) drawWave(S.wave.x, S.wave.h * (tt > 1.9 ? Math.max(0, 1 - (tt - 1.9) / 0.2) : 1), S.F);
      if (S.foot && S.foot.y > -60) drawElephantFoot(S.foot.x, S.foot.y, f.d);
    }
    if (S.type === 'cakar' && S.claw > 0) drawGiantClaw(S.cx, S.cy, S.cF, S.claw);
    if (S.type === 'madu') {
      for (const q of S.drops || []) {
        ctx.fillStyle = '#ffb000'; ctx.beginPath(); ctx.ellipse(q.x, q.y, q.r * 0.8, q.r * 1.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(q.x - q.r * 0.25, q.y - q.r * 0.3, q.r * 0.25, 0, Math.PI * 2); ctx.fill();
      }
      if (S.sticky > 0.02 && o.state !== 'ko') {
        const top = bodyTop(o) + 30;
        ctx.save(); ctx.globalAlpha = 0.85 * S.sticky; ctx.fillStyle = '#ffb000';
        ctx.beginPath(); ctx.ellipse(o.x, top, 72 * o.size, 26 * o.size, 0, 0, Math.PI * 2); ctx.fill();
        for (let i = 0; i < 6; i++) {
          const x = o.x + (i - 2.5) * 22 * o.size, L = (40 + (i * 37) % 50) * S.sticky * o.size;
          ctx.beginPath(); ctx.moveTo(x - 7, top); ctx.lineTo(x - 6, top + L); ctx.arc(x, top + L, 6, Math.PI, 0, true); ctx.lineTo(x + 7, top); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      }
      if (S.pot > 0.02) { const tl = tt > 0.5 && tt < 1.8 ? 1 : 0; drawHoneyPot(S.px - 48 * tl, 150, 66 * S.pot, 2.2 * tl); }
    }
    if (S.type === 'api') {
      const pts = Robot.points(f), k = S.fist || 0, big = S.big || 0;
      if (big > 0.05) {
        // penumbuk api gergasi
        const R = 80 * big * f.size, h = pts.handF;
        ctx.save(); ctx.translate(h.x, h.y + R * 0.25);
        ctx.fillStyle = f.d.main; ctx.strokeStyle = '#141a2c'; ctx.lineWidth = 5;
        const w = R * 1.4, hh = R * 1.15, r = R * 0.35, x0 = -w / 2, y0 = -hh / 2;
        ctx.beginPath(); ctx.moveTo(x0 + r, y0); ctx.lineTo(x0 + w - r, y0); ctx.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r); ctx.lineTo(x0 + w, y0 + hh - r); ctx.quadraticCurveTo(x0 + w, y0 + hh, x0 + w - r, y0 + hh);
        ctx.lineTo(x0 + r, y0 + hh); ctx.quadraticCurveTo(x0, y0 + hh, x0, y0 + hh - r); ctx.lineTo(x0, y0 + r); ctx.quadraticCurveTo(x0, y0, x0 + r, y0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.lineWidth = 4;
        for (let i = 1; i < 4; i++) { const x = x0 + (w * i) / 4; ctx.beginPath(); ctx.moveTo(x, y0 + hh * 0.35); ctx.lineTo(x, y0 + hh); ctx.stroke(); }
        ctx.restore();
        drawFireOrb(h.x, h.y + R * 0.25, R * 1.45);
      }
      drawFireOrb(pts.handF.x, pts.handF.y, 30 * k * f.size);
      drawFireOrb(pts.handB.x, pts.handB.y, 22 * k * f.size);
      for (const c of S.cols || []) drawFlameCol(c.x, GROUND + 6, 52, 330 * clamp(Math.min(c.life / 0.25, (c.max - c.life) / 0.12 + 0.2), 0, 1), 1);
    }
    if (S.type === 'laser1000') {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      for (const b of S.beams || []) {
        const a = clamp(b.life / Math.min(0.12, b.max), 0, 1);
        ctx.globalAlpha = a * 0.55; ctx.strokeStyle = b.c; ctx.lineWidth = b.w * 2.6;
        ctx.beginPath(); ctx.moveTo(b.x0, b.y0); ctx.lineTo(b.x1, b.y1); ctx.stroke();
        ctx.globalAlpha = a; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = b.w * 0.8; ctx.stroke();
      }
      ctx.restore(); ctx.globalAlpha = 1;
      if (tt >= 0.7 && S.stage < 4) {
        const pulse = 1 + Math.sin(time * 18) * 0.04;
        outlinedText(`${S.count} LASER!`, W / 2, banner ? 128 : 175, 44 * pulse, Math.floor(time * 10) % 2 ? '#5ff6ff' : '#ff4df0', 'center', '#12162a', 760);
      }
    }
    if (S.type === 'gerhana1000') {
      const pts = Robot.points(f), k = S.fist || 0, big = S.big || 0, c = RAINBOW[Math.floor(time * 12) % RAINBOW.length];
      const orb = (x, y, r) => {
        if (!(r > 2)) return;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
        g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.4, `rgba(${rgbOf(c)},0.8)`); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      };
      if (big > 0.05) {
        const R = 80 * big * f.size, h = pts.handF;
        orb(h.x, h.y, R * 1.7);
        ctx.save(); ctx.translate(h.x, h.y);
        ctx.fillStyle = '#12162a'; ctx.strokeStyle = c; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(0, 0, R * 0.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.lineWidth = 3;
        RAINBOW.forEach((rc, i) => { ctx.strokeStyle = rc; ctx.beginPath(); ctx.arc(0, 0, R * (0.85 + i * 0.07), time * 4 + i, time * 4 + i + 2.2); ctx.stroke(); });
        ctx.restore();
      }
      orb(pts.handF.x, pts.handF.y, 30 * k * f.size);
      orb(pts.handB.x, pts.handB.y, 22 * k * f.size);
      if (tt >= 0.8 && S.stage < 3) {
        const pulse = 1 + Math.sin(time * 18) * 0.04;
        outlinedText(`${S.count} TUMBUKAN!`, W / 2, banner ? 128 : 175, 44 * pulse, c, 'center', '#12162a', 760);
      }
    }
    if (S.type === 'mega') {
      const h = Robot.points(f).handF;
      drawFist(h.x + S.F * 8 * (S.k || 1) * f.size, h.y, 22 * f.size * (S.k || 1), S.F, f.d, Math.min(1, ((S.k || 1) - 1) * 0.4));
      if (S.stage >= 1 && S.stage < 3) outlinedText('TUMBUKAN MEGA...', W / 2, 150, 38, '#fff3b0', 'center', '#3a1606', 560);
      if (S.kepum > 0) {
        const u = 1.1 - S.kepum, k = u < 0.12 ? 0.4 + u / 0.12 * 0.9 : 1.3 - Math.min(0.3, (u - 0.12) * 1.5);
        ctx.save(); ctx.translate(S.kx, GROUND - 330); ctx.rotate(-0.08 * S.F); ctx.globalAlpha = Math.min(1, S.kepum * 3);
        outlinedText('KEPUM!', 0, 0, 92 * k, '#ffe14d', 'center', '#b3260b', 520);
        ctx.restore(); ctx.globalAlpha = 1;
      }
    }
    if (S.type === 'jelly') {
      for (const b of S.up || []) drawJelly(b.x, b.y, b.r, b.c, b.a);
      for (const b of S.fall || []) drawJelly(b.x, b.y, b.r, b.c, b.a);
      if (S.big > 0.02) {
        const sq = S.stage === 3 && tt > 2.85 ? Math.min(1, (tt - 2.85) / 0.1) : S.stage === 4 ? Math.max(0, 1 - (tt - 2.95) / 0.2) : 0;
        ctx.save(); ctx.translate(S.bx, S.by); ctx.scale(1 + sq * 0.28, 1 - sq * 0.3);
        drawJelly(0, 0, 100 * S.big, '#ff7ad9', time * 3); ctx.restore();
      }
      for (const q of S.px || []) { ctx.globalAlpha = Math.min(1, q.life * 2); ctx.fillStyle = q.c; ctx.fillRect(q.x - q.s / 2, q.y - q.s / 2, q.s, q.s); ctx.strokeStyle = '#2a0a3a'; ctx.lineWidth = 2; ctx.strokeRect(q.x - q.s / 2, q.y - q.s / 2, q.s, q.s); }
      ctx.globalAlpha = 1;
      if (S.stamp > 0) {
        const k = 1 + Math.max(0, S.stamp - 0.75) * 4;
        ctx.save(); ctx.translate(S.sx2, GROUND - 75); ctx.rotate(-0.1); ctx.globalAlpha = Math.min(1, S.stamp * 3);
        outlinedText('ERASE!', 0, 0, 58 * k, '#ffffff', 'center', '#ff2fb3', 400);
        ctx.restore(); ctx.globalAlpha = 1;
      }
      if (S.stage === 3) outlinedText(tt > 2.62 ? 'HENTAKAN JELLYFISH!' : 'JELLYFISH GERGASI!', W / 2, 150, 36, '#ffd6f5', 'center', '#2a0a3a', 560);
      else if (tt >= 0.45 && S.stage < 3) {
        const pulse = 1 + Math.sin(time * 18) * 0.04;
        outlinedText(`${S.count} JELLYFISH!`, W / 2, banner ? 128 : 175, 44 * pulse, Math.floor(time * 10) % 2 ? '#ff7ad9' : '#7df9ff', 'center', '#2a0a3a', 760);
      }
    }
    if (S.type === 'ais1200') {
      if (S.dome > 0.02) drawIceShield(Object.assign({}, f, { iceSh: 1, iceMax: 1, iceT: 9, iceIn: S.dome, iceHit: 0.1, iceCr: [], burrow: false }));
      for (const b of S.sh || []) if (b.x != null) drawHexShield(b.x, b.y, b.r, b.a);
      if (S.cage > 0.02 && o.state !== 'ko') {
        const cy = o.y - 170 * o.size, R = (260 - 120 * S.cage) * o.size;
        for (let i = 0; i < 6; i++) { const an = time * 2.5 + i * Math.PI / 3; drawHexShield(o.x + Math.cos(an) * R * 0.75, cy + Math.sin(an) * R, 30 * o.size, an, S.cage); }
      }
      if (S.big > 0.02) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const gr = ctx.createRadialGradient(S.bx, S.by, 10, S.bx, S.by, 170 * S.big);
        gr.addColorStop(0, 'rgba(220,250,255,0.7)'); gr.addColorStop(1, 'rgba(120,220,255,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(S.bx, S.by, 170 * S.big, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        drawHexShield(S.bx, S.by, 105 * S.big, S.ba);
      }
      if (S.stage === 3 || S.stage === 4) outlinedText('PERISAI AIS GERGASI!', W / 2, 150, 36, '#dff8ff', 'center', '#0a2a4a', 520);
      else if (tt >= 0.5 && S.stage < 3) {
        const pulse = 1 + Math.sin(time * 18) * 0.04;
        outlinedText(`${S.count} PELINDUNG AIS!`, W / 2, banner ? 128 : 175, 44 * pulse, Math.floor(time * 10) % 2 ? '#ffffff' : '#9feaff', 'center', '#0a2a4a', 760);
      }
    }
    if (S.type === 'apiais') {
      for (const b of S.fb || []) if (b.x != null) { if (b.el === 'fire') drawFireOrb(b.x, b.y, b.r); else drawIceOrb(b.x, b.y, b.r, b.a); }
      const pts = Robot.points(f);
      // 👊 penumbuk MEGA
      if ((S.k || 1) > 1.05) drawFist(pts.handF.x + S.F * 8 * S.k * f.size, pts.handF.y, 22 * f.size * S.k, S.F, f.d, Math.min(1, (S.k - 1) * 0.4));
      else if (S.stage < 3) { drawFireOrb(pts.handF.x, pts.handF.y, 24 * f.size); drawIceOrb(pts.handB.x, pts.handB.y, 18 * f.size, time * 5); }
      // ❄️ BOLA AIS PALING BESAR + 🔥 bola api gergasi
      if (S.orb > 0.02) { drawFireOrb(S.ox - 70 * S.orb, S.oy, 95 * S.orb); drawIceOrb(S.ox + 70 * S.orb, S.oy, 120 * S.orb, time * 4); }
      if (S.stage >= 3 && S.stage < 5) outlinedText('BOLA AIS PALING BESAR + TUMBUKAN MEGA...', W / 2, GROUND + 22, 30, '#fff3b0', 'center', '#3a1606', 760);
      if (tt >= 0.5 && S.stage < 3) {
        const pulse = 1 + Math.sin(time * 18) * 0.04, y = banner ? 128 : 165;
        outlinedText(`${S.count} BOLA API!`, W / 2, y, 36 * pulse, '#ffb000', 'center', '#2a0a00', 600);
        outlinedText(`${S.count} BOLA AIS!`, W / 2, y + 42, 36 * pulse, '#bff6ff', 'center', '#0a1f3a', 600);
      }
    }
    if (S.type === 'api1000') {
      for (const c of S.cols || []) drawFlameCol(c.x, GROUND + 6, 52, 330 * clamp(Math.min(c.life / 0.25, (c.max - c.life) / 0.12 + 0.2), 0, 1), 1);
      for (const b of S.fb || []) if (b.x != null) drawFireOrb(b.x, b.y, b.r);
      if (S.orb > 0.02) drawFireOrb(S.ox, S.oy, 85 * S.orb);
      const pts = Robot.points(f);
      drawFireOrb(pts.handF.x, pts.handF.y, 26 * f.size); drawFireOrb(pts.handB.x, pts.handB.y, 22 * f.size);
      if (tt >= 0.5 && S.stage < 5) {
        const pulse = 1 + Math.sin(time * 18) * 0.04;
        outlinedText(`${S.count} BOLA API!`, W / 2, banner ? 128 : 175, 44 * pulse, Math.floor(time * 10) % 2 ? '#ffb000' : '#ff5a1a', 'center', '#2a0a00', 760);
      }
    }
    if (S.type === 'tornado' && S.tw > 0) {
      for (const q of S.p) if (q.k === 'orb') {
        const fr = q.h / 520, r = tornadoW(fr) * q.rr * S.tw;
        const x = S.tx + Math.sin(time * 5 + fr * 6) * 16 * fr + Math.cos(q.a) * r, y = GROUND - q.h * S.tw + Math.sin(q.a) * r * 0.16;
        ctx.save(); ctx.translate(x, y); ctx.rotate(q.sa);
        ctx.fillStyle = q.c; ctx.strokeStyle = '#141a2c'; ctx.lineWidth = 2;
        ctx.fillRect(-q.s / 2, -q.s / 2, q.s, q.s * 0.7); ctx.strokeRect(-q.s / 2, -q.s / 2, q.s, q.s * 0.7);
        ctx.restore();
      }
    }
    if (S.type === 'magnet' && S.mag > 0) drawMagnet(S, f, o);
    for (const q of S.p) {
      if (q.k === 'scrap') drawScrap(q);
      else if (q.k === 'out') { if (q.disc) drawSaw(q.x, q.y, q.s, q.a, 0.25, '#e07a1f'); else drawScrap(q); }
    }
    if (S.p.some(q => q.k === 'tr')) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 3.5;
      ctx.beginPath();
      for (const q of S.p) if (q.k === 'tr') { ctx.moveTo(q.x - q.vx * 0.03, q.y - q.vy * 0.03); ctx.lineTo(q.x, q.y); }
      ctx.stroke(); ctx.restore();
    }
    if (S.type === 'duper') {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = 7;
      const hx = f.x, hy = f.y - 170 * f.size;
      RAINBOW.forEach((c, i) => { ctx.strokeStyle = c; ctx.globalAlpha = 0.45; ctx.beginPath(); ctx.arc(hx, hy, (150 + i * 9) * f.size + Math.sin(time * 6 + i) * 4, 0, Math.PI * 2); ctx.stroke(); });
      ctx.restore(); ctx.globalAlpha = 1;
      for (const a of S.army || []) {
        if (a.done || a.x == null) continue;
        Robot.draw(ctx, { x: a.x, y: a.y, facing: a.facing, size: 0.5, pose: a.pose, d: a.d, t: time, energy: 0, thrust: 0, koA: 0, rot: 0 });
      }
      if (tt >= 0.5) {
        const pulse = 1 + Math.sin(time * 18) * 0.04;
        outlinedText(`${S.count} PENDEKAR!`, W / 2, banner ? 128 : 175, 44 * pulse, RAINBOW[Math.floor(time * 10) % RAINBOW.length], 'center', '#12162a', 760);
      }
    }
    if (S.type === 'cakera' && S.saw) drawSaw(S.saw.x, S.saw.y, S.saw.r, S.saw.a, S.saw.glow, f.d.main);
    if (S.type === 'gerhana' && S.g) {
      for (const g of S.g) {
        const u = (tt - g.t0) / 0.3;
        if (u < -0.05 || u > 1.05) continue;
        for (let k2 = 3; k2 >= 0; k2--) {
          const uu = u - k2 * 0.05; if (uu < 0 || uu > 1) continue;
          const gx = o.x - g.dir * 650 + g.dir * 1300 * uu;
          const gf = { x: gx, y: GROUND - g.lift - Math.max(0, o.z), facing: g.dir, size: 1, pose: g.pose, d: g.d, t: time, energy: 0, thrust: 1, koA: 0, rot: 0 };
          ctx.save();
          if (k2) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 - k2 * 0.08; Robot.draw(ctx, gf, 'ghost'); }
          else { ctx.globalAlpha = 0.85; Robot.draw(ctx, gf); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35; Robot.draw(ctx, gf, 'ghost'); }
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;
      if (S.beam > 0) {
        const tx = o.x, ty = o.y - 150 * o.size, w = 70 * S.beam * (1 + Math.sin(time * 50) * 0.08);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(255,30,70,.55)'; ctx.lineWidth = w * 2;
        ctx.beginPath(); ctx.moveTo(S.ex, S.ey); ctx.lineTo(tx, ty); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,220,230,.9)'; ctx.lineWidth = w * 0.7;
        ctx.beginPath(); ctx.moveTo(S.ex, S.ey); ctx.lineTo(tx, ty); ctx.stroke();
        ctx.restore();
      }
    }
  }

  function drawSuperFront() {
    if (!superSeq) return;
    const S = superSeq, f = S.f, o = S.o;
    // aura berwarna pada robot
    if (!f._supD || f._supD.src !== f.d || f._supD.glow !== S.col) f._supD = Object.assign({}, f.d, { glow: S.col, _p: null, src: f.d });
    if (S.hideF !== f) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.28 + 0.14 * Math.sin(time * 25);
      Robot.draw(ctx, Object.assign({}, f, { d: f._supD }), 'ghost');
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    if (S.type === 'gerudi' && S.cloud > 0) drawCloudBand(S);
    // laser hiper
    if (S.type === 'laser' && S.beam > 0) {
      const pts = Robot.points(f);
      const ox = (pts.handF.x + pts.handB.x) / 2 + f.facing * 10, oy = (pts.handF.y + pts.handB.y) / 2;
      const w = (95 + Math.sin(time * 60) * 10) * S.beam * f.size;
      const ex = f.facing > 0 ? W + 60 : -60, x0 = Math.min(ox, ex), x1 = Math.max(ox, ex);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(0, oy - w, 0, oy + w);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.25, S.col); g.addColorStop(0.5, '#ffffff'); g.addColorStop(0.75, S.col); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(x0, oy - w, x1 - x0, w * 2);
      ctx.fillStyle = 'rgba(255,255,255,.7)';
      for (let i = 0; i < 6; i++) { const x = x0 + Math.random() * (x1 - x0), y = oy + rnd(-w, w) * 0.8; ctx.fillRect(x, y, 40, 3); }
      const rg = ctx.createRadialGradient(ox, oy, 0, ox, oy, w * 1.6);
      rg.addColorStop(0, '#ffffff'); rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(ox, oy, w * 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    // roket
    for (const q of S.p) {
      if (q.k === 'up') drawMissile(q.x, q.y, q.vx, q.vy, f.d.accent, 1.1);
      else if (q.k === 'down') drawMissile(q.x, q.y, q.vx, q.vy, f.d.accent, 1.2);
      else if (q.k === 'big') drawMissile(q.x, q.y, q.vx, q.vy, f.d.accent, 3.2);
    }
    // kristal ais gergasi
    if (S.type === 'ais' && S.crystal) {
      const s = o.size, cx = o.x, top = o.y - 380 * s, bot = o.y + 4, w = 120 * s;
      ctx.save();
      ctx.globalAlpha = 0.55;
      const g = ctx.createLinearGradient(cx - w, top, cx + w, bot);
      g.addColorStop(0, '#e9fbff'); g.addColorStop(0.5, '#9fe7ff'); g.addColorStop(1, '#d4f6ff');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(cx, top - 40 * s); ctx.lineTo(cx + w, top + 60 * s); ctx.lineTo(cx + w * 0.9, bot - 20 * s);
      ctx.lineTo(cx, bot); ctx.lineTo(cx - w * 0.9, bot - 20 * s); ctx.lineTo(cx - w, top + 60 * s); ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 0.95; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.stroke();
      ctx.globalAlpha = 0.6; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx, top - 40 * s); ctx.lineTo(cx, bot); ctx.moveTo(cx - w, top + 60 * s); ctx.lineTo(cx + w * 0.3, bot - 60 * s); ctx.stroke();
      ctx.restore();
      if (Math.random() < 0.4) sparks(cx + rnd(-w, w), rnd(top, bot), '#ffffff', 1, 80);
    }
    drawSuperExtras(S, f, o);
  }

  // cop besar di atas asap & letupan (SUPER Panawan Peti Maksimum)
  function drawSuperStamp() {
    const S = superSeq;
    if (S && S.st && S.stampT > 0) {
      const u = 1.5 - S.stampT, k = u < 0.12 ? 0.4 + u / 0.12 * 0.9 : 1.3 - Math.min(0.3, (u - 0.12) * 1.5);
      ctx.save(); ctx.translate(W / 2, 165); ctx.rotate(-0.05 * (S.F || 1)); ctx.globalAlpha = Math.min(1, S.stampT * 3);
      outlinedText(S.st.a, 0, 0, 92 * k, S.st.c1, 'center', S.st.o, 820);
      if (S.st.b) outlinedText(S.st.b, 0, 76 * k, 42 * k, S.st.c2, 'center', S.st.o, 600);
      ctx.restore();
      return;
    }
    if (S && S.type === 'boostspike' && S.stamp > 0) {
      const u = 1.5 - S.stamp, k = u < 0.12 ? 0.4 + u / 0.12 * 0.9 : 1.3 - Math.min(0.3, (u - 0.12) * 1.5);
      ctx.save(); ctx.translate(W / 2, 165); ctx.rotate(-0.05 * S.F); ctx.globalAlpha = Math.min(1, S.stamp * 3);
      outlinedText('MEGA SPIKE!', 0, 0, 96 * k, '#ff5a5a', 'center', '#3a0a0a', 760);
      outlinedText('HOI! HOI! HOI!', 0, 78 * k, 44 * k, '#ffe14d', 'center', '#3a0a0a', 520);
      ctx.restore();
      return;
    }
    if (!S || S.type !== 'apiais' || !(S.maks > 0)) return;
    const u = 1.6 - S.maks, k = u < 0.12 ? 0.4 + u / 0.12 * 0.9 : 1.3 - Math.min(0.3, (u - 0.12) * 1.5);
    ctx.save(); ctx.translate(S.mx, GROUND - 345); ctx.rotate(-0.06 * S.F); ctx.globalAlpha = Math.min(1, S.maks * 3);
    outlinedText('MAKSIMUM!', 0, 0, 112 * k, '#ffe14d', 'center', '#b3260b', 860);
    outlinedText('1000 DAMAGE!', 0, 88 * k, 54 * k, '#bff6ff', 'center', '#0a2a5a', 560);
    ctx.restore();
  }

  function drawGroundParts() {
    for (const p of parts) {
      const a = Math.max(0, p.life / p.max);
      if (p.t === 'crack') {
        ctx.save(); ctx.globalAlpha = Math.min(1, a * 2);
        ctx.strokeStyle = '#1a140f'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
        for (const line of p.pts) { ctx.beginPath(); line.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); }
        ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,120,40,.6)'; ctx.lineWidth = 2;
        for (const line of p.pts) { ctx.beginPath(); line.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); }
        ctx.restore();
      } else if (p.t === 'pillar') {
        const u = 1 - a, grow = u < 0.15 ? u / 0.15 : u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1;
        const h = p.h * grow, w = 60;
        ctx.save();
        ctx.fillStyle = '#7a6550'; ctx.strokeStyle = '#141a2c'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(p.x - w, GROUND + 4); ctx.lineTo(p.x - w * 0.45, GROUND - h * 0.7); ctx.lineTo(p.x, GROUND - h); ctx.lineTo(p.x + w * 0.5, GROUND - h * 0.65); ctx.lineTo(p.x + w, GROUND + 4); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#9b8468'; ctx.beginPath(); ctx.moveTo(p.x - w * 0.3, GROUND); ctx.lineTo(p.x, GROUND - h * 0.9); ctx.lineTo(p.x + w * 0.15, GROUND); ctx.closePath(); ctx.fill();
        ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,140,40,${0.5 * grow})`;
        ctx.beginPath(); ctx.ellipse(p.x, GROUND, w * 1.3, 16, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
  }

  function render() {
    if (!ctx) return;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    if (scene === 'garage') { drawGarage(); return; }
    ensureBg();
    const sx = shake > 0.3 ? rnd(-shake, shake) * 0.6 : 0, sy = shake > 0.3 ? rnd(-shake, shake) * 0.6 : 0;
    ctx.save();
    ctx.translate(clamp(sx, -M, M), clamp(sy, -M, M));
    if (camZ > 1.001) { ctx.translate(camX, camY); ctx.scale(camZ, camZ); ctx.translate(-camX, -camY); }
    ctx.drawImage(bg, -M, -M, W + M * 2, H + M * 2);
    drawClouds();
    if (THEMES[theme].twisters) drawTwisters();
    if (THEMES[theme].jellies) drawSkyJellies();
    drawBolt();
    if (dark > 0) { ctx.fillStyle = `rgba(8,10,30,${Math.min(0.78, dark * 0.5)})`; ctx.fillRect(-M * 3, -M * 3, W + M * 6, H + M * 6); }
    if (E) drawShadow(E);
    if (P) drawShadow(P);
    const order = [E, P].filter(Boolean);
    if (phase === 'ko' || phase === 'done') order.sort((a, b) => (a === loser ? -1 : 1));
    drawGroundParts();
    drawSuperBack();
    for (const f of order) drawFighter(f);
    drawGabungFx();
    for (const f of order) drawIceShield(f);
    for (const f of order) drawZone(f);
    drawSuperFront();
    for (const f of order) drawPowerFx(f);
    drawProjs();
    drawParts();
    if (THEMES[theme].rain) drawRain();
    if (THEMES[theme].bubbles || THEMES[theme].embers) drawFloaters();
    ctx.restore();
    drawLight();
    ctx.save();
    ctx.translate(clamp(sx, -M, M), clamp(sy, -M, M));
    if (camZ > 1.001) { ctx.translate(camX, camY); ctx.scale(camZ, camZ); ctx.translate(-camX, -camY); }
    drawSuperStamp();
    drawFloats();
    ctx.restore();
    if (scene === 'fight' && P && E) { drawHUD(); drawBanner(); }
    if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${flash * 0.6})`; ctx.fillRect(0, 0, W, H); }
  }

  function resize(cssW, cssH, dpr) {
    k = (cssW * dpr) / W;
    pw = Math.round(W * k); ph = Math.round(H * k);
    cv.width = pw; cv.height = ph;
    cv.style.width = cssW + 'px'; cv.style.height = cssH + 'px';
    bg = null;
  }
  function init(canvas) {
    cv = canvas; ctx = cv.getContext('2d');
    showMenu();
  }

  return {
    init, resize, update, render, startLevel, showMenu, showGarage, refreshLook, key, clearInput,
    enemyInfo, DIFF, diffNow, levelInfo, worldThumb, WORLDS, LEVELS, SKINS, MUSUH, POWERS, POWER_IDS, COMBOS, CHARS, MOVES, CORES, VEHICLES, playerStats, cb, BUILD, SUPERS,
    powerOwner: pw => CHARS.find(c => c.power === pw) || CHARS[0],
    // pratonton robot ciptaan di bengkel (draf belum disimpan)
    previewCustom(draft, vehMode, fx, id = 'custom') {
      customDraft = draft ? { id, data: JSON.parse(JSON.stringify(draft)) } : null;
      showGarage(id);
      P.vehicle = !!vehMode;
      if (fx) { sparks(250, GROUND - 170, P.d.glow, 16, 420); ring(250, GROUND - 170, 'rgba(255,255,255,', 120); }
    },
    endCustomPreview() { customDraft = null; },
    // 🤝 pratonton robot gabungan (draf) & main animasi gabung
    previewGabung(draft, anim) {
      gabungDraft = draft ? JSON.parse(JSON.stringify(draft)) : null;
      showGarage('gabung');
      if (anim) startGabungFx(P); else { sparks(250, GROUND - 190, P.d.glow, 12, 380); }
    },
    endGabungPreview() { gabungDraft = null; },
    playGabung() { if (P && charById(P.char).gabung) startGabungFx(P); },
    GB_PARTS, GB_DEF,
    // 🎨 pratonton ubah suai robot sedia ada
    previewPaint(id, data, fx) {
      paintDraft = data ? { id, data: JSON.parse(JSON.stringify(data)) } : null;
      showGarage(id);
      if (fx) { sparks(250, GROUND - 170, P.d.glow, 14, 400); ring(250, GROUND - 170, 'rgba(255,255,255,', 110); }
    },
    endPaintPreview() { paintDraft = null; },
    baseChar: id => CHARS.find(c => c.id === id) || null,
    charInfo(id) {
      const c = charById(id);
      if (c.power === 'semua') {
        const others = CHARS.filter(x => x.power !== 'semua' && !x.secret), names = slot => others.map(x => MOVES[x[slot]].name.replace(/!$/, '').toLowerCase()).join(', ');
        const vh = VEHICLES[c.veh] || VEHICLES.car, sS = c.sup && SUPERS[c.sup] ? c.sup : 'gerhana';
        return Object.assign({}, c, {
          vehName: vh.nama, vehIkon: vh.ikon, vehGun: vh.n1, vehWeapon: vh.n2,
          fpName: 'SEMUA JURUS ▶👊!', fpDesc: 'Rawak: ' + names('fp'), fkName: 'SEMUA JURUS ▶🦶!', fkDesc: 'Rawak: ' + names('fk'),
          sigName: 'SEMUA KOMBO KHAS!', sigDesc: 'Rawak: ' + names('sig'),
          powerName: 'Semua Kuasa', powerIkon: '👑', powerDesc: 'Setiap tekan ⚡ guna kuasa seterusnya: ' + POWER_IDS.map(id => POWERS[id].ikon).join(' '),
          superName: SUP_NAMA[sS] || (POWERS[sS] && POWERS[sS].sup) || SUPERS[sS].nama, superIkon: SUPERS[sS].ikon, superDesc: SUPERS[sS].desc
        });
      }
      const pw = POWERS[c.power], vh = VEHICLES[c.veh] || VEHICLES.car;
      const st = c.sup && SUPERS[c.sup] ? c.sup : c.power, sp = SUPERS[st] || SUPERS.nova;
      const supName = st === c.power ? pw.sup : ((POWERS[st] && POWERS[st].sup) || SUP_NAMA[st] || sp.nama);
      return Object.assign({}, c, { vehName: vh.nama, vehIkon: vh.ikon, vehGun: vh.n1, vehWeapon: vh.n2, fpName: MOVES[c.fp].name, fkName: MOVES[c.fk].name, sigName: MOVES[c.sig].name, fpDesc: MOVE_DESC[c.fp], fkDesc: MOVE_DESC[c.fk], sigDesc: MOVE_DESC[c.sig], powerName: pw.nama, powerIkon: pw.ikon, powerDesc: pw.desc, superName: supName, superIkon: sp.ikon, superDesc: sp.desc });
    },
    setPaused(v) { paused = !!v; if (v) clearInput(); },
    setFrozen(v) { const was = frozen; frozen = !!v; if (v) clearInput(); if (was && !v && scene === 'fight' && phase === 'fight') resumeT = 1.6; },
    get scene() { return scene; }, get phase() { return phase; }, get paused() { return paused; }, get level() { return level; },
    debug: () => ({ P, E, projs, sup: superSeq }),
    superReady: () => !!(P && scene === 'fight' && P.superE >= 100),
    iceHud: () => (P && scene === 'fight' ? { on: P.iceSh > 0, cd: P.iceCd, max: P.iceCdMax } : null),
    SHIELD_PRICE,
    zoneHud: () => (P && scene === 'fight' ? { on: !!P.zone, cd: P.zoneCd, max: P.zoneCdMax } : null),
    vehHud: () => (P && scene === 'fight' && P.vehicle ? VEHICLES[P.veh] : null)
  };
})();
