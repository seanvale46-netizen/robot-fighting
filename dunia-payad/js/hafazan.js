'use strict';
// Rehat hafazan: setiap beberapa minit bermain, permainan berhenti seketika untuk
// latihan menghafaz surah pendek. Teks surah ada dalam js/quran-data.js.

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const arNum = n => String(n).split('').map(d => AR_DIGITS[+d]).join('');

const Hafazan = {
  st: null,          // tetapan & kemajuan (disimpan)
  ses: null,         // sesi latihan semasa
  timer: 0,
  audio: null,
  audioFailed: false,

  load() {
    this.st = Object.assign({ played: 0, stars: 0, due: false, surah: 0, interval: 10, reps: 3, rumi: true, sessions: {},
      rotateAfter: 3, streak: 0 },
      Store.getJSON('hafazan') || {});
    if (this.st.surah >= HAFAZAN_SURAHS.length) this.st.surah = 0;
  },
  save() { Store.setJSON('hafazan', this.st); },
  enabled() { return this.st.interval > 0; },

  // Dipanggil setiap bingkai semasa kanak-kanak berada dalam dunia permainan
  tick(dt, game) {
    if (!this.enabled()) return;
    const s = this.st, iv = s.interval * 60, before = s.played;
    s.played += dt;
    if (iv > 120 && before < iv - 60 && s.played >= iv - 60) UI.toast(t('hzWarn'), 4000);
    if (s.played >= iv) { s.due = true; this.save(); game.startHafazan(); }
    else if (Math.floor(before / 15) !== Math.floor(s.played / 15)) this.save();
  },

  surah() { return HAFAZAN_SURAHS[this.st.surah]; },

  // ---------- Paparan latihan ----------
  start() {
    this.ses = { step: 'intro', ayah: 0, rep: 0 };
    Sound.play('chime');
    $('hafazan').classList.remove('hidden');
    this.render();
  },

  close() {
    clearInterval(this.timer);
    this.stopAudio();
    $('hafazan').classList.add('hidden');
    this.ses = null;
  },

  // masa menunggu sebelum butang ⭐ aktif (masa untuk membaca ayat)
  waitFor(text) { return Math.max(2.5, Math.min(9, text.split(/\s+/).length * 0.8)); },

  render() {
    const ses = this.ses, S = this.surah(), body = $('hz-body');
    clearInterval(this.timer);
    this.stopAudio();
    $('hz-title').textContent = t('hzTitle');
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
    body.innerHTML = '';
    const head = el('div', 'hz-surah');
    head.appendChild(el('div', 'hz-ar-name', 'سورة ' + S.ar));
    head.appendChild(el('div', 'hz-name', 'Surah ' + S.name));
    if (ses.step === 'intro') {
      body.appendChild(el('div', 'hz-big', t('hzBreak')));
      body.appendChild(el('p', 'hz-text', t('hzIntro')));
      body.appendChild(head);
      body.appendChild(el('p', 'hz-about', surahAbout(S)));
      body.appendChild(el('p', 'hz-text small', t('hzPlan', { n: this.st.reps })));
      const go = el('button', 'btn green hz-go', t('hzStart'));
      go.onclick = () => { Sound.play('click'); ses.step = 'ayah'; ses.ayah = 0; ses.rep = 0; this.render(); };
      body.appendChild(go);
    } else if (ses.step === 'ayah') {
      const A = S.ayat[ses.ayah];
      body.appendChild(head);
      const prog = el('div', 'hz-prog');
      prog.appendChild(el('span', '', t('hzAyahOf', { a: ses.ayah + 1, n: S.ayat.length })));
      const stars = el('span', 'hz-stars', '');
      for (let i = 0; i < this.st.reps; i++) stars.appendChild(el('span', i < ses.rep ? 'on' : '', '★'));
      prog.appendChild(stars);
      body.appendChild(prog);
      if (ses.ayah === 0 && S.n !== 1) body.appendChild(el('div', 'hz-basmalah', QURAN_BASMALAH));
      body.appendChild(this.ayahLine(A.t, ses.ayah + 1, 'hz-arabic'));
      if (this.st.rumi) body.appendChild(el('div', 'hz-rumi', A.r));
      const row = el('div', 'row');
      const listen = this.listenButton(S.n, [ses.ayah + 1]);
      if (listen) row.appendChild(listen);
      const ok = el('button', 'btn green hz-ok');
      ok.innerHTML = '<span class="fill"></span><span class="lbl"></span>';
      ok.querySelector('.lbl').textContent = t('hzRead');
      row.appendChild(ok);
      body.appendChild(row);
      body.appendChild(this.rumiToggle());
      this.armButton(ok, this.waitFor(A.t), () => {
        ses.rep++;
        Sound.play('click');
        if (ses.rep >= this.st.reps) {
          ses.rep = 0; ses.ayah++;
          if (ses.ayah >= S.ayat.length) ses.step = 'full';
        }
        this.render();
      });
    } else if (ses.step === 'full') {
      body.appendChild(head);
      body.appendChild(el('p', 'hz-text', t('hzFullIntro')));
      const box = el('div', 'hz-full');
      if (S.n !== 1) box.appendChild(el('div', 'hz-basmalah', QURAN_BASMALAH));
      const para = el('div', 'hz-arabic hz-para');
      S.ayat.forEach((A, i) => { para.appendChild(this.ayahLine(A.t, i + 1, 'hz-inline')); para.appendChild(document.createTextNode(' ')); });
      box.appendChild(para);
      body.appendChild(box);
      const row = el('div', 'row');
      const listen = this.listenButton(S.n, S.ayat.map((_, i) => i + 1));
      if (listen) row.appendChild(listen);
      const ok = el('button', 'btn green hz-ok');
      ok.innerHTML = '<span class="fill"></span><span class="lbl"></span>';
      ok.querySelector('.lbl').textContent = t('hzReadAll');
      row.appendChild(ok);
      body.appendChild(row);
      const total = S.ayat.reduce((t, A) => t + this.waitFor(A.t), 0);
      this.armButton(ok, Math.min(30, total * 0.7), () => { ses.step = 'done'; this.finish(); this.render(); });
    } else if (ses.step === 'done') {
      const done = ses.doneSurah || S;
      body.appendChild(el('div', 'hz-big', t('hzGreat')));
      body.appendChild(el('p', 'hz-text', t('hzPracticed', { s: done.name })));
      if (ses.switched) {
        const sw = el('div', 'hz-next');
        sw.textContent = t('hzSwitched', { s: done.name, n: this.st.rotateAfter, next: this.surah().name });
        body.appendChild(sw);
      } else if (this.st.rotateAfter > 0) {
        body.appendChild(el('p', 'hz-text small', t('hzStreak', { s: done.name, k: this.st.streak, n: this.st.rotateAfter })));
      }
      const st = el('div', 'hz-total');
      st.textContent = t('hzStars', { n: this.st.stars });
      body.appendChild(st);
      body.appendChild(el('p', 'hz-text small', t('hzDrink')));
      const go = el('button', 'btn green hz-go', t('hzContinue'));
      go.onclick = () => { Sound.play('click'); this.close(); Game.endHafazan(); };
      body.appendChild(go);
    }
    $('hz-foot').textContent = t('hzFoot');
  },

  ayahLine(text, n, cls) {
    const e = document.createElement('span');
    e.className = cls;
    e.dir = 'rtl';
    e.lang = 'ar';
    e.appendChild(document.createTextNode(text + ' '));
    const no = document.createElement('span');
    no.className = 'ayah-no';
    no.textContent = arNum(n);
    e.appendChild(no);
    if (cls === 'hz-arabic') { const d = document.createElement('div'); d.className = 'hz-ayah'; d.appendChild(e); return d; }
    return e;
  },

  rumiToggle() {
    const b = document.createElement('button');
    b.className = 'hz-link';
    b.textContent = this.st.rumi ? t('hzRumiHide') : t('hzRumiShow');
    b.onclick = () => { this.st.rumi = !this.st.rumi; this.save(); this.render(); };
    return b;
  },

  // Butang ⭐ hanya aktif selepas beberapa saat (masa untuk membaca ayat dengan tenang)
  armButton(btn, secs, onPress) {
    const fill = btn.querySelector('.fill');
    const t0 = performance.now();
    btn.disabled = true;
    const upd = () => {
      const f = Math.min(1, (performance.now() - t0) / (secs * 1000));
      fill.style.width = (f * 100) + '%';
      if (f >= 1) { clearInterval(this.timer); btn.disabled = false; btn.classList.add('ready'); }
    };
    upd();
    this.timer = setInterval(upd, 100);
    btn.onclick = () => { if (!btn.disabled) onPress(); };
  },

  // ---------- Audio bacaan (pilihan, perlukan internet) ----------
  listenButton(surahNo, ayat) {
    if (this.audioFailed) {
      const n = document.createElement('span');
      n.className = 'hz-note';
      n.textContent = t('hzNoAudio');
      return n;
    }
    const b = document.createElement('button');
    b.className = 'btn blue';
    b.textContent = t('hzListen');
    b.onclick = () => { Sound.play('click'); this.playList(surahNo, ayat.slice(), b); };
    return b;
  },

  playList(surahNo, ayat, btn) {
    this.stopAudio();
    const pad = x => String(x).padStart(3, '0');
    const next = () => {
      if (!ayat.length || !this.ses) { if (btn) btn.textContent = t('hzListen'); return; }
      const a = ayat.shift();
      const id = pad(surahNo) + pad(a);
      const urls = [`https://everyayah.com/data/Alafasy_128kbps/${id}.mp3`, `https://verses.quran.com/Alafasy/mp3/${id}.mp3`];
      const tryUrl = i => {
        if (i >= urls.length) { this.audioFailed = true; UI.toast(t('hzAudioFail'), 3000); this.render(); return; }
        const au = new Audio(urls[i]);
        this.audio = au;
        au.onended = next;
        au.onerror = () => { if (this.audio === au) tryUrl(i + 1); };
        const p = au.play();
        if (p && p.catch) p.catch(() => { if (this.audio === au) tryUrl(i + 1); });
      };
      if (btn) btn.textContent = '🔊 ...';
      tryUrl(0);
    };
    next();
  },

  stopAudio() {
    if (this.audio) { const a = this.audio; this.audio = null; a.onended = a.onerror = null; try { a.pause(); } catch (e) { /* */ } }
  },

  finish() {
    const s = this.st;
    s.stars++;
    s.played = 0;
    s.due = false;
    const cur = this.surah();
    s.sessions[cur.n] = (s.sessions[cur.n] || 0) + 1;
    s.streak = (s.streak || 0) + 1;
    this.ses.doneSurah = cur;
    this.ses.switched = false;
    if (s.rotateAfter > 0 && s.streak >= s.rotateAfter) {
      s.surah = (s.surah + 1) % HAFAZAN_SURAHS.length;
      s.streak = 0;
      this.ses.switched = true;
    }
    this.save();
    Sound.play('star');
  },

  // Ibu bapa tamatkan rehat (tanpa bintang)
  skip() {
    this.st.played = 0;
    this.st.due = false;
    this.save();
    this.close();
    Game.endHafazan();
  },

  // ---------- Kunci ibu bapa ----------
  parentGate(onPass, onCancel) {
    const a = 6 + Math.floor(Math.random() * 4), b = 6 + Math.floor(Math.random() * 4);
    let val = '';
    $('pg-q').textContent = `${a} × ${b} = ?`;
    const show = () => { $('pg-a').textContent = val || '…'; };
    show();
    const pad = $('pg-pad');
    pad.innerHTML = '';
    for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK']) {
      const btn = document.createElement('button');
      btn.textContent = k;
      btn.className = k === 'OK' ? 'ok' : '';
      btn.onclick = () => {
        Sound.play('click');
        if (k === '⌫') val = val.slice(0, -1);
        else if (k === 'OK') {
          if (+val === a * b) { $('parentgate').classList.add('hidden'); onPass(); return; }
          val = ''; $('pg-q').textContent = `${a} × ${b} = ?  ✖`;
        } else if (val.length < 3) val += k;
        show();
      };
      pad.appendChild(btn);
    }
    $('pg-cancel').onclick = () => { Sound.play('click'); $('parentgate').classList.add('hidden'); if (onCancel) onCancel(); };
    $('parentgate').classList.remove('hidden');
  },

  // ---------- Tetapan ibu bapa ----------
  openParentSettings(fromBreak) {
    const box = $('ps-body');
    box.innerHTML = '';
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
    const sec = (title) => { const h = el('h3', '', title); box.appendChild(h); };
    sec(t('psEvery'));
    const seg = el('div', 'seg');
    for (const m of [0, 5, 10, 15, 20, 30]) {
      const b = el('button', this.st.interval === m ? 'on' : '', m ? t('minutes', { n: m }) : t('off'));
      b.onclick = () => { this.st.interval = m; if (this.st.played > m * 60) this.st.played = 0; this.save(); this.openParentSettings(fromBreak); };
      seg.appendChild(b);
    }
    box.appendChild(seg);
    sec(t('psRepeat'));
    const seg2 = el('div', 'seg');
    for (const r of [1, 2, 3, 5]) {
      const b = el('button', this.st.reps === r ? 'on' : '', t('times', { n: r }));
      b.onclick = () => { this.st.reps = r; this.save(); this.openParentSettings(fromBreak); };
      seg2.appendChild(b);
    }
    box.appendChild(seg2);
    sec(t('psRotate'));
    const seg3 = el('div', 'seg');
    for (const r of [1, 2, 3, 5, 0]) {
      const b = el('button', this.st.rotateAfter === r ? 'on' : '', r ? t('times', { n: r }) : t('dontSwitch'));
      b.onclick = () => { this.st.rotateAfter = r; this.st.streak = 0; this.save(); this.openParentSettings(fromBreak); };
      seg3.appendChild(b);
    }
    box.appendChild(seg3);
    sec(t('psSurah'));
    const grid = el('div', 'ps-surahs');
    HAFAZAN_SURAHS.forEach((S, i) => {
      const b = el('button', 'ps-surah' + (i === this.st.surah ? ' on' : ''));
      b.appendChild(el('b', '', S.name));
      b.appendChild(el('span', 'ar', S.ar));
      const n = this.st.sessions[S.n] || 0;
      b.appendChild(el('small', '', t('ayatCount', { n: S.ayat.length }) + (n ? t('practiced', { n }) : '')));
      b.onclick = () => { this.st.surah = i; this.st.streak = 0; this.save(); Sound.play('click'); this.openParentSettings(fromBreak); if (this.ses && this.ses.step !== 'done') this.render(); };
      grid.appendChild(b);
    });
    box.appendChild(grid);
    const info = el('p', 'hint', t('psInfo', { s: this.st.stars, m: Math.floor(this.st.played / 60) }));
    box.appendChild(info);
    if (fromBreak) {
      const skip = el('button', 'btn orange small', t('psSkip'));
      skip.onclick = () => { Sound.play('click'); $('parentset').classList.add('hidden'); this.skip(); };
      box.appendChild(skip);
    }
    $('parentset').classList.remove('hidden');
  },
};
