'use strict';
/*
 * Bank soalan Masa Rehat — semua mata pelajaran Darjah 1 (KSSR).
 * Format setiap soalan:
 *   q  : soalan (teks)
 *   b  : jawapan betul
 *   s  : senarai jawapan salah
 *   g  : gambar / emoji besar (pilihan)
 *   sb : sebutan (pilihan, contoh untuk Bahasa Arab)
 *   i  : info / fakta selepas jawab betul (pilihan)
 *   qs : teks untuk dibacakan (pilihan, jika lain daripada q)
 *   au : bunyi untuk soalan muzik (pilihan)
 * Soalan juga boleh ditulis sebagai fungsi yang menjana soalan rawak.
 */
const Subjek = (() => {
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  function shuffle(a) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  // Nombor salah yang hampir dengan jawapan
  function near(ans, spread, min = 0, count = 3) {
    const out = new Set();
    let guard = 0;
    while (out.size < count && guard++ < 200) {
      const v = ans + R(-spread, spread);
      if (v !== ans && v >= min) out.add(v);
    }
    let k = 1;
    while (out.size < count) out.add(ans + spread + k++);
    return [...out].map(String);
  }

  const BENDA = ['🍎', '🍊', '⭐', '🎈', '🐟', '🌸', '⚽', '🍓', '🚗', '🐤'];
  const NAMA_BENDA = { '🍎': 'epal', '🍊': 'oren', '⭐': 'bintang', '🎈': 'belon', '🐟': 'ikan', '🌸': 'bunga', '⚽': 'bola', '🍓': 'strawberi', '🚗': 'kereta', '🐤': 'anak ayam' };
  const PERKATAAN = ['kosong', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'lapan', 'sembilan', 'sepuluh',
    'sebelas', 'dua belas', 'tiga belas', 'empat belas', 'lima belas', 'enam belas', 'tujuh belas', 'lapan belas', 'sembilan belas', 'dua puluh'];
  const EN_NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
    'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
  const VOKAL = 'aeiou';
  // Perkataan sebenar yang tidak boleh dijadikan jawapan salah (supaya tiada dua jawapan betul)
  const BM_REAL = new Set(('kotak kita kata buka bulu batu bila bilik bukan bulan bunga kakak katil kitab tapi topi roti rata susu sisi bola ' +
    'bali balu buku baku beku kaku kuku lagu lagi mata mati bisa ikan ikat itik ayam ayah awan ekor kaki kuda kopi kunci pintu pasar ' +
    'pagi padi pada roda rusa rumah sapu sabun satu suka sudu suku tiga tali tahu tepi tikus telur gula gigi guli gajah jam bas baju ' +
    'kain kaya kayu kasut kasar katak kapal belon bulan balon pisang pasang kucing kacang bunga bangau lebah labah payung pokok ' +
    'kelapa kelopak epal basikal harimau matahari telur arnab').split(' '));
  const EN_REAL = new Set(('cut cot cat big bug beg bog bag peg pug pig hot hit hut hat son sin sun dig dug dog bet bit but bat bee ' +
    'see sea tree free three ball bell bill bull doll dull fan fin fun fish dish moon mean man men pen pan pin top tip tap tin ten ' +
    'tan car cur far for fox box bus bas buzz cow how now bow egg milk silk book look cook star stir hat hot home house mouse lion ' +
    'line apple monkey money duck dock luck lock frog snake zebra orange banana elephant umbrella').split(' '));
  // Ejaan salah yang munasabah (untuk soalan "pilih ejaan yang betul")
  function salahEja(w, n = 3, real = BM_REAL) {
    const out = new Set();
    let guard = 0;
    while (out.size < n && guard++ < 200) {
      const a = w.split(''), r = Math.random(), i = R(0, a.length - 1);
      if (r < 0.35 && a.length > 2) { const j = Math.min(a.length - 1, i + 1); if (a[i] === a[j]) continue; [a[i], a[j]] = [a[j], a[i]]; }
      else if (r < 0.7) { const vi = a.map((c, k) => VOKAL.includes(c) ? k : -1).filter(k => k >= 0); if (!vi.length) continue; const k = pick(vi); a[k] = pick(VOKAL.replace(a[k], '').split('')); }
      else if (r < 0.85) a.splice(i, 0, a[i]);
      else if (a.length > 3) a.splice(i, 1);
      const v = a.join('');
      if (v !== w && !real.has(v)) out.add(v);
    }
    return [...out];
  }
  // Perkataan BM bergambar (dengan suku kata)
  const BM_KATA = [
    ['kucing', '🐱', 'ku-cing'], ['ikan', '🐟', 'i-kan'], ['bola', '⚽', 'bo-la'], ['buku', '📘', 'bu-ku'], ['rumah', '🏠', 'ru-mah'],
    ['kereta', '🚗', 'ke-re-ta'], ['pisang', '🍌', 'pi-sang'], ['bunga', '🌸', 'bu-nga'], ['bulan', '🌙', 'bu-lan'], ['payung', '☂️', 'pa-yung'],
    ['kasut', '👟', 'ka-sut'], ['topi', '🧢', 'to-pi'], ['epal', '🍎', 'e-pal'], ['telur', '🥚', 'te-lur'], ['roti', '🍞', 'ro-ti'],
    ['susu', '🥛', 'su-su'], ['katak', '🐸', 'ka-tak'], ['arnab', '🐰', 'ar-nab'], ['lebah', '🐝', 'le-bah'], ['gajah', '🐘', 'ga-jah'],
    ['harimau', '🐯', 'ha-ri-mau'], ['basikal', '🚲', 'ba-si-kal'], ['matahari', '☀️', 'ma-ta-ha-ri'], ['kelapa', '🥥', 'ke-la-pa'], ['pokok', '🌳', 'po-kok'],
    ['kapal', '🚢', 'ka-pal'], ['kunci', '🔑', 'kun-ci'], ['jam', '⌚', 'jam'], ['bas', '🚌', 'bas'], ['belon', '🎈', 'be-lon'],
  ];
  // Perkataan English bergambar
  const EN_KATA = [
    ['dog', '🐶'], ['cat', '🐱'], ['apple', '🍎'], ['fish', '🐟'], ['sun', '☀️'], ['car', '🚗'], ['egg', '🥚'], ['bee', '🐝'],
    ['ball', '⚽'], ['lion', '🦁'], ['monkey', '🐵'], ['moon', '🌙'], ['star', '⭐'], ['tree', '🌳'], ['house', '🏠'], ['banana', '🍌'],
    ['pig', '🐷'], ['duck', '🦆'], ['umbrella', '☂️'], ['elephant', '🐘'], ['orange', '🍊'], ['snake', '🐍'], ['zebra', '🦓'], ['cow', '🐮'],
    ['bag', '🎒'], ['book', '📘'], ['frog', '🐸'], ['milk', '🥛'], ['bus', '🚌'], ['hat', '👒'],
  ];
  const EN_JAMAK = { '🍎': 'apples', '⭐': 'stars', '🎈': 'balloons', '🐟': 'fish', '🌸': 'flowers', '⚽': 'balls', '🚗': 'cars', '🐤': 'chicks', '🍓': 'strawberries', '🍊': 'oranges' };
  const NAMA = ['Ali', 'Siti', 'Mei Ling', 'Ravi', 'Aminah', 'Kumar', 'Farah', 'Daniel', 'Nurul', 'Adam'];
  const BARANG = [['gula-gula', 'biji'], ['belon', 'biji'], ['buku', 'buah'], ['guli', 'biji'], ['epal', 'biji'], ['pensel', 'batang'], ['bunga', 'kuntum'], ['setem', 'keping']];

  const SENARAI = [
    // ───────────────────────── BAHASA MELAYU ─────────────────────────
    {
      id: 'bm', nama: 'Bahasa Melayu', ikon: '📖', warna: '#e4572e', lang: 'ms-MY',
      bank: [
        { g: '🐱', q: 'Apakah nama haiwan ini?', b: 'kucing', s: ['kambing', 'kuda', 'katak'] },
        { g: '🐟', q: 'Apakah nama haiwan ini?', b: 'ikan', s: ['itik', 'ular', 'ayam'] },
        { g: '🐘', q: 'Apakah nama haiwan ini?', b: 'gajah', s: ['harimau', 'zirafah', 'arnab'] },
        { q: 'Yang manakah huruf vokal?', b: 'a', s: ['b', 'k', 'm'], i: 'Huruf vokal ialah a, e, i, o dan u.' },
        { q: 'Yang manakah huruf vokal?', b: 'o', s: ['t', 's', 'p'], i: 'Huruf vokal ialah a, e, i, o dan u.' },
        { q: 'Yang manakah huruf vokal?', b: 'i', s: ['r', 'g', 'n'], i: 'Huruf vokal ialah a, e, i, o dan u.' },
        { q: 'Gabungkan suku kata:  ba + ju', qs: 'Gabungkan suku kata ba dan ju', b: 'baju', s: ['buju', 'jaba', 'bajo'], i: 'ba + ju = baju 👕' },
        { q: 'Gabungkan suku kata:  bu + ku', qs: 'Gabungkan suku kata bu dan ku', b: 'buku', s: ['kubu', 'baku', 'bika'], i: 'bu + ku = buku 📘' },
        { q: 'Gabungkan suku kata:  ma + ta', qs: 'Gabungkan suku kata ma dan ta', b: 'mata', s: ['tama', 'mati', 'meta'], i: 'ma + ta = mata 👁️' },
        { q: 'Gabungkan suku kata:  bo + la', qs: 'Gabungkan suku kata bo dan la', b: 'bola', s: ['labo', 'bila', 'bulu'], i: 'bo + la = bola ⚽' },
        { g: '🏠', q: 'Lengkapkan perkataan:  ru _ ah', qs: 'Apakah huruf yang hilang dalam perkataan rumah?', b: 'm', s: ['p', 't', 'l'], i: 'r-u-m-a-h = rumah 🏠' },
        { g: '🦆', q: 'Lengkapkan perkataan:  i _ ik', qs: 'Apakah huruf yang hilang dalam perkataan itik?', b: 't', s: ['k', 'p', 's'], i: 'i-t-i-k = itik 🦆' },
        { q: 'Apakah huruf pertama bagi perkataan "ayam"?', b: 'a', s: ['y', 'm', 'e'] },
        { q: 'Apakah huruf pertama bagi perkataan "sekolah"?', b: 's', s: ['k', 'l', 'h'] },
        { q: 'Berapakah suku kata dalam perkataan "kereta"?', b: '3', s: ['2', '4', '1'], i: 'ke - re - ta ada 3 suku kata.' },
        { q: 'Berapakah suku kata dalam perkataan "bola"?', b: '2', s: ['1', '3', '4'], i: 'bo - la ada 2 suku kata.' },
        { q: 'Huruf selepas "b" ialah...', b: 'c', s: ['a', 'd', 'e'], i: 'a, b, c, d, e ...' },
        { g: '🚗', q: 'Ini ialah...', b: 'kereta', s: ['basikal', 'kapal', 'bas'] },
        { g: '🍌', q: 'Ini ialah buah...', b: 'pisang', s: ['epal', 'betik', 'tembikai'] },
        { q: 'Pilih ayat yang betul.', b: 'Ali makan nasi.', s: ['Ali nasi makan.', 'Makan Ali nasi.'] },
        { q: 'Pilih ayat yang betul.', b: 'Siti pergi ke sekolah.', s: ['Sekolah ke Siti pergi.', 'Pergi Siti sekolah ke.'] },
        { q: 'Apakah lawan kata "besar"?', b: 'kecil', s: ['tinggi', 'panjang', 'gemuk'] },
        { q: 'Apakah lawan kata "panas"?', b: 'sejuk', s: ['basah', 'terang', 'manis'] },
        { q: 'Apakah lawan kata "tinggi"?', b: 'rendah', s: ['besar', 'cantik', 'laju'] },
        { g: '☀️', q: 'Ini ialah...', b: 'matahari', s: ['bulan', 'bintang', 'awan'] },
        { q: 'Perkataan manakah bermula dengan huruf "g"?', b: 'gajah', s: ['kucing', 'arnab', 'zirafah'] },
        { g: '👟', q: 'Ini ialah...', b: 'kasut', s: ['baju', 'topi', 'beg'] },
        { q: 'Huruf besar bagi huruf "d" ialah...', b: 'D', s: ['B', 'P', 'Q'] },
        { g: '🐔', q: 'Pilih ejaan yang betul.', b: 'ayam', s: ['aiam', 'ayem', 'ajam'] },
        () => { // gabung suku kata
          const w = pick(BM_KATA.filter(x => x[2].split('-').length === 2)), [a, b] = w[2].split('-');
          const lain = pick(BM_KATA.filter(x => x !== w && x[2].split('-').length === 2))[2].split('-')[1];
          return { q: `Gabungkan suku kata:  ${a} + ${b}`, qs: `Gabungkan suku kata ${a} dan ${b}`, b: w[0], s: [b + a, a + lain, a.slice(0, -1) + (a.endsWith('a') ? 'i' : 'a') + b].filter(x => x !== w[0]), i: `${a} + ${b} = ${w[0]} ${w[1]}` };
        },
        () => { // huruf yang hilang
          const w = pick(BM_KATA.filter(x => x[0].length >= 4)), i = R(1, w[0].length - 2), c = w[0][i];
          const pool = (VOKAL.includes(c) ? VOKAL : 'bcdgkmnprst').replace(c, '').split('')
            .filter(x => !BM_REAL.has(w[0].slice(0, i) + x + w[0].slice(i + 1)));
          const s2 = new Set(); let gd = 0; while (s2.size < Math.min(3, pool.length) && gd++ < 50) s2.add(pick(pool));
          return { g: w[1], q: `Lengkapkan perkataan:  ${w[0].slice(0, i)} _ ${w[0].slice(i + 1)}`, qs: 'Apakah huruf yang hilang?', b: c, s: [...s2], i: `${w[0].split('').join('-')} = ${w[0]} ${w[1]}` };
        },
        () => { // ejaan betul
          const w = pick(BM_KATA);
          return { g: w[1], q: 'Pilih ejaan yang betul.', b: w[0], s: salahEja(w[0]) };
        },
        () => { // bilangan suku kata
          const w = pick(BM_KATA), n = w[2].split('-').length;
          return { g: w[1], q: `Berapakah suku kata dalam perkataan "${w[0]}"?`, b: String(n), s: near(n, 2, 1), i: `${w[2]} ada ${n} suku kata.` };
        },
        () => { // huruf pertama (bunyi awal)
          const w = pick(BM_KATA), c = w[0][0];
          const s2 = new Set(); while (s2.size < 3) { const x = pick('abcdeghijklmnoprstu'.split('')); if (x !== c) s2.add(x); }
          return { g: w[1], q: 'Nama gambar ini bermula dengan huruf...', b: c, s: [...s2], i: `${w[1]} ${w[0]} bermula dengan huruf "${c}".` };
        },
        { q: 'Yang manakah huruf konsonan?', b: 'b', s: ['a', 'e', 'u'], i: 'Selain a, e, i, o, u, huruf lain ialah konsonan.' },
        { q: 'Yang manakah huruf konsonan?', b: 'm', s: ['i', 'o', 'a'], i: 'Selain a, e, i, o, u, huruf lain ialah konsonan.' },
        { q: 'Huruf vokal ada berapa?', b: '5', s: ['3', '4', '6'], i: 'a, e, i, o, u' },
        { q: 'Huruf kecil bagi "B" ialah...', b: 'b', s: ['d', 'p', 'q'] },
        { q: 'Huruf besar bagi "g" ialah...', b: 'G', s: ['C', 'Q', 'J'] },
        { q: 'Huruf sebelum "f" ialah...', b: 'e', s: ['g', 'd', 'h'], i: 'd, e, f, g ...' },
        { g: '🐄', q: 'Ini ialah...', b: 'lembu', s: ['kerbau', 'kambing', 'kuda'] },
        { g: '🌳', q: 'Ini ialah...', b: 'pokok', s: ['bunga', 'rumput', 'daun'] },
        { g: '✏️', q: 'Ini ialah...', b: 'pensel', s: ['pemadam', 'pembaris', 'buku'] },
        { g: '🪑', q: 'Ini ialah...', b: 'kerusi', s: ['meja', 'katil', 'pintu'] },
        { g: '🍉', q: 'Ini ialah buah...', b: 'tembikai', s: ['betik', 'nanas', 'durian'] },
        { g: '🥭', q: 'Ini ialah buah...', b: 'mangga', s: ['pisang', 'rambutan', 'jambu'] },
        { q: 'Apakah lawan kata "siang"?', b: 'malam', s: ['pagi', 'petang', 'tengah hari'] },
        { q: 'Apakah lawan kata "naik"?', b: 'turun', s: ['lompat', 'jalan', 'lari'] },
        { q: 'Apakah lawan kata "buka"?', b: 'tutup', s: ['masuk', 'ambil', 'beri'] },
        { q: 'Apakah lawan kata "gembira"?', b: 'sedih', s: ['suka', 'seronok', 'ketawa'] },
        { q: 'Apakah lawan kata "laju"?', b: 'perlahan', s: ['cepat', 'pantas', 'deras'] },
        { q: 'Apakah lawan kata "bersih"?', b: 'kotor', s: ['cantik', 'kemas', 'wangi'] },
        { q: 'Pilih kata tanya:  "___ nama kamu?"', qs: 'Pilih kata tanya yang betul untuk ayat: nama kamu?', b: 'Siapa', s: ['Bila', 'Berapa', 'Mengapa'], i: 'Siapa nama kamu?' },
        { q: 'Pilih kata tanya:  "___ umur kamu?"', qs: 'Pilih kata tanya yang betul untuk ayat: umur kamu?', b: 'Berapa', s: ['Siapa', 'Di mana', 'Bila'], i: 'Berapa umur kamu?' },
        { q: 'Pilih kata tanya:  "___ kamu tinggal?"', qs: 'Pilih kata tanya yang betul untuk ayat: kamu tinggal?', b: 'Di mana', s: ['Siapa', 'Berapa', 'Bila'], i: 'Di mana kamu tinggal?' },
        { q: 'Ayat ini diakhiri dengan tanda apa?  "Siapakah nama kamu"', b: 'tanda soal ( ? )', s: ['noktah ( . )', 'koma ( , )'], i: 'Ayat tanya diakhiri dengan tanda soal.' },
        { q: 'Ayat ini diakhiri dengan tanda apa?  "Saya suka makan nasi"', b: 'noktah ( . )', s: ['tanda soal ( ? )', 'koma ( , )'], i: 'Ayat penyata diakhiri dengan noktah.' },
        { q: 'Pilih perkataan yang sesuai:  "Saya ___ ke sekolah."', b: 'pergi', s: ['makan', 'tidur', 'minum'] },
        { q: 'Pilih perkataan yang sesuai:  "Adik ___ susu."', b: 'minum', s: ['tulis', 'baca', 'lompat'] },
        { q: 'Pilih perkataan yang sesuai:  "Kakak ___ buku cerita."', b: 'membaca', s: ['memasak', 'berlari', 'mandi'] },
        { q: 'Yang manakah nama benda?', b: 'meja', s: ['lari', 'cantik', 'makan'] },
        { q: 'Yang manakah perbuatan?', b: 'melompat', s: ['kerusi', 'merah', 'besar'] },
        { g: '📖', q: 'Baca: "Ali ada seekor kucing. Kucing Ali berwarna putih."  Apakah warna kucing Ali?', b: 'putih', s: ['hitam', 'oren', 'kelabu'] },
        { g: '📖', q: 'Baca: "Siti pergi ke pasar bersama ibu. Mereka membeli ikan."  Siapakah yang pergi bersama Siti?', b: 'ibu', s: ['ayah', 'abang', 'nenek'] },
        { g: '📖', q: 'Baca: "Hari ini hujan lebat. Amin membawa payung."  Apakah yang Amin bawa?', b: 'payung', s: ['bola', 'beg', 'topi'] },
        { g: '📖', q: 'Baca: "Mei Ling suka makan pisang. Pisang berwarna kuning."  Apakah buah kegemaran Mei Ling?', b: 'pisang', s: ['epal', 'oren', 'anggur'] },
        { g: '📖', q: 'Baca: "Ravi bermain bola di padang pada waktu petang."  Di manakah Ravi bermain bola?', b: 'di padang', s: ['di kelas', 'di dapur', 'di pasar'] },
      ]
    },

    // ───────────────────────── BAHASA INGGERIS ─────────────────────────
    {
      id: 'bi', nama: 'Bahasa Inggeris', ikon: '🔤', warna: '#3a86ff', lang: 'en-GB',
      bank: [
        { g: '🍎', q: 'What colour is this apple?', b: 'red', s: ['blue', 'purple', 'black'] },
        { g: '🐶', q: 'What animal is this?', b: 'dog', s: ['cat', 'cow', 'duck'] },
        { g: '🐘', q: 'What animal is this?', b: 'elephant', s: ['monkey', 'tiger', 'horse'] },
        { g: '🐄', q: 'What animal is this?', b: 'cow', s: ['goat', 'bird', 'fish'] },
        { q: 'Which letter comes after "A"?', b: 'B', s: ['C', 'D', 'Z'] },
        { q: 'Which letter comes after "D"?', b: 'E', s: ['C', 'F', 'B'] },
        { g: '🖐️', q: 'How many fingers are there?', b: 'five', s: ['four', 'six', 'three'] },
        { q: 'What do you say in the morning?', b: 'Good morning', s: ['Good night', 'Goodbye', 'Thank you'] },
        { g: '🍌', q: 'What colour is the banana?', b: 'yellow', s: ['red', 'blue', 'pink'] },
        { g: '🐟', q: '"Fish" begins with the letter...', b: 'f', s: ['s', 'h', 'p'] },
        { q: 'Which word rhymes with "cat"?', b: 'hat', s: ['dog', 'cup', 'sun'], i: 'c-at, h-at — cat and hat rhyme!' },
        { q: 'Which word rhymes with "pen"?', b: 'ten', s: ['pig', 'box', 'bus'], i: 'p-en, t-en — pen and ten rhyme!' },
        { g: '☀️', q: 'This is the...', b: 'sun', s: ['moon', 'star', 'tree'] },
        { q: '"Satu" in English is...', b: 'one', s: ['two', 'ten', 'three'] },
        { q: '"Merah" in English is...', b: 'red', s: ['green', 'blue', 'white'] },
        { g: '👁️', q: 'This is my...', b: 'eye', s: ['ear', 'nose', 'mouth'] },
        { g: '👃', q: 'This is my...', b: 'nose', s: ['eye', 'hand', 'leg'] },
        { q: 'Which one is a fruit?', b: 'mango 🥭', s: ['car 🚗', 'book 📘', 'chair 🪑'] },
        { g: '🔵', q: 'What colour is this?', b: 'blue', s: ['red', 'yellow', 'green'] },
        { q: '"What is your name?"  You answer...', b: 'My name is Ali.', s: ['I am seven.', 'I like cats.', 'Thank you.'] },
        { q: '"How old are you?"  You answer...', b: 'I am seven years old.', s: ['My name is Mei.', 'I like red.', 'Goodbye.'] },
        { q: 'What is the small letter of "G"?', b: 'g', s: ['q', 'p', 'j'] },
        { g: '🐤🐤🐤', q: 'How many chicks?', b: 'three', s: ['two', 'four', 'five'] },
        { q: 'Teacher says "Sit down". You...', b: 'sit down 🪑', s: ['stand up 🧍', 'jump 🦘', 'run 🏃'] },
        { g: '🌳', q: 'This is a...', b: 'tree', s: ['flower', 'house', 'car'] },
        { q: 'Which one is an animal?', b: 'cat 🐱', s: ['pen ✏️', 'ball ⚽', 'bag 🎒'] },
        () => { // nombor dalam English
          const n = R(1, 20), s2 = new Set(); while (s2.size < 3) { const v = R(Math.max(1, n - 4), Math.min(20, n + 4)); if (v !== n) s2.add(EN_NUM[v]); }
          return { q: `How do you say ${n} in English?`, qs: `How do you say ${n} in English?`, b: EN_NUM[n], s: [...s2] };
        },
        () => { // membilang
          const e = pick(Object.keys(EN_JAMAK)), n = R(2, 10), s2 = new Set(); while (s2.size < 3) { const v = R(Math.max(1, n - 3), Math.min(12, n + 3)); if (v !== n) s2.add(EN_NUM[v]); }
          return { g: e.repeat(n), q: `How many ${EN_JAMAK[e]}?`, b: EN_NUM[n], s: [...s2], i: `There are ${EN_NUM[n]} ${EN_JAMAK[e]}.` };
        },
        () => { // huruf seterusnya / sebelum
          const AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', i = R(1, 24), after = Math.random() < 0.6;
          const ans = AB[after ? i + 1 : i - 1], s2 = new Set(); while (s2.size < 3) { const x = AB[R(Math.max(0, i - 3), Math.min(25, i + 3))]; if (x !== ans) s2.add(x); }
          return { q: `Which letter comes ${after ? 'after' : 'before'} "${AB[i]}"?`, b: ans, s: [...s2], i: `${AB[i - 1]}, ${AB[i]}, ${AB[i + 1]}` };
        },
        () => { // huruf besar / kecil
          const AB = 'abcdefghijklmnopqrstuvwxyz', c = pick(AB.split('')), big = Math.random() < 0.5;
          const ans = big ? c.toUpperCase() : c, s2 = new Set(); while (s2.size < 3) { const x = pick(AB.split('')); if (x !== c) s2.add(big ? x.toUpperCase() : x); }
          return big ? { q: `What is the capital letter of "${c}"?`, b: ans, s: [...s2] } : { q: `What is the small letter of "${c.toUpperCase()}"?`, b: ans, s: [...s2] };
        },
        () => { // bunyi awal
          const w = pick(EN_KATA), c = w[0][0], s2 = new Set(); while (s2.size < 3) { const x = pick('abcdefghlmnoprstwz'.split('')); if (x !== c) s2.add(x); }
          return { g: w[1], q: 'This word begins with the letter...', b: c, s: [...s2], i: `${w[1]} ${w[0]} begins with "${c}".` };
        },
        () => { // ejaan betul
          const w = pick(EN_KATA);
          return { g: w[1], q: 'Choose the correct spelling.', b: w[0], s: salahEja(w[0], 3, EN_REAL) };
        },
        () => { // perkataan bergambar
          const w = pick(EN_KATA), s2 = new Set(); while (s2.size < 3) { const x = pick(EN_KATA)[0]; if (x !== w[0]) s2.add(x); }
          return { g: w[1], q: 'What is this?', b: w[0], s: [...s2] };
        },
        { g: '🐸', q: 'What animal is this?', b: 'frog', s: ['fish', 'fox', 'fly'] },
        { g: '🐒', q: 'What animal is this?', b: 'monkey', s: ['donkey', 'mouse', 'lion'] },
        { g: '🦁', q: 'What animal is this?', b: 'lion', s: ['tiger', 'bear', 'cat'] },
        { g: '👂', q: 'This is my...', b: 'ear', s: ['eye', 'arm', 'leg'] },
        { g: '👄', q: 'This is my...', b: 'mouth', s: ['nose', 'hand', 'foot'] },
        { g: '✋', q: 'This is my...', b: 'hand', s: ['head', 'foot', 'hair'] },
        { g: '🟢', q: 'What colour is this?', b: 'green', s: ['red', 'blue', 'brown'] },
        { g: '🟡', q: 'What colour is this?', b: 'yellow', s: ['orange', 'pink', 'white'] },
        { g: '🟣', q: 'What colour is this?', b: 'purple', s: ['black', 'green', 'yellow'] },
        { g: '🟠', q: 'What colour is this?', b: 'orange', s: ['red', 'purple', 'grey'] },
        { g: '⚫', q: 'What colour is this?', b: 'black', s: ['white', 'blue', 'red'] },
        { g: '📏', q: 'This is a...', b: 'ruler', s: ['pencil', 'book', 'chair'] },
        { g: '✏️', q: 'This is a...', b: 'pencil', s: ['ruler', 'eraser', 'bag'] },
        { g: '😀', q: 'This face is...', b: 'happy', s: ['sad', 'angry', 'sleepy'] },
        { g: '😢', q: 'This face is...', b: 'sad', s: ['happy', 'funny', 'hungry'] },
        { q: 'What do you say before you sleep?', b: 'Good night', s: ['Good morning', 'Hello', 'Good afternoon'] },
        { q: 'Your friend says "Thank you". You say...', b: "You're welcome", s: ['Goodbye', 'Sorry', 'Good morning'] },
        { q: '"Ibu" in English is...', b: 'mother', s: ['father', 'sister', 'brother'] },
        { q: '"Ayah" in English is...', b: 'father', s: ['mother', 'baby', 'grandma'] },
        { q: '"Kuning" in English is...', b: 'yellow', s: ['purple', 'green', 'brown'] },
        { q: 'Which letter is a vowel?', b: 'e', s: ['b', 't', 'k'], i: 'The vowels are a, e, i, o, u.' },
        { q: 'Which word begins with "b"?', b: 'ball', s: ['doll', 'cat', 'egg'] },
        { q: 'Which word begins with "s"?', b: 'sun', s: ['moon', 'fish', 'car'] },
        { q: 'Which word rhymes with "bee"?', b: 'tree', s: ['bus', 'cup', 'hat'], i: 'b-ee, tr-ee — bee and tree rhyme!' },
        { q: 'Which word rhymes with "dog"?', b: 'frog', s: ['cat', 'pig', 'sun'], i: 'd-og, fr-og — dog and frog rhyme!' },
        { q: 'Complete:  "I ___ a boy."', b: 'am', s: ['is', 'are'] },
        { q: 'Complete:  "She ___ my sister."', b: 'is', s: ['am', 'are'] },
        { q: 'Complete:  "This ___ a cat."', b: 'is', s: ['am', 'are'] },
        { q: 'Which day comes after Monday?', b: 'Tuesday', s: ['Sunday', 'Friday', 'Wednesday'] },
        { q: 'Which one can fly?', b: 'bird 🐦', s: ['fish 🐟', 'cat 🐱', 'cow 🐄'] },
        { q: 'Which one can swim?', b: 'fish 🐟', s: ['lion 🦁', 'goat 🐐', 'cat 🐱'] },
        { g: '🌧️', q: 'What is the weather like?', b: 'rainy', s: ['sunny', 'windy', 'snowy'] },
        { g: '☀️', q: 'What is the weather like?', b: 'sunny', s: ['rainy', 'cloudy', 'snowy'] },
      ]
    },

    // ───────────────────────── MATEMATIK ─────────────────────────
    {
      id: 'mt', nama: 'Matematik', ikon: '🔢', warna: '#2a9d8f', lang: 'ms-MY',
      bank: [
        () => { // tambah
          const a = R(1, 9), b = R(1, 9), e = pick(BENDA);
          return { q: `${a} + ${b} = ?`, qs: `${a} tambah ${b} sama dengan berapa?`, g: a + b <= 12 ? `${e.repeat(a)} ➕ ${e.repeat(b)}` : null, b: String(a + b), s: near(a + b, 3, 0), i: `${a} tambah ${b} sama dengan ${a + b}.` };
        },
        () => { // tolak
          const a = R(4, 15), b = R(1, a - 1);
          return { q: `${a} − ${b} = ?`, qs: `${a} tolak ${b} sama dengan berapa?`, b: String(a - b), s: near(a - b, 3, 0), i: `${a} tolak ${b} tinggal ${a - b}.` };
        },
        () => { // membilang
          const n = R(3, 12), e = pick(BENDA);
          return { q: `Berapakah bilangan ${NAMA_BENDA[e]}?`, g: e.repeat(n), b: String(n), s: near(n, 2, 1), i: `Ada ${n} ${NAMA_BENDA[e]}.` };
        },
        () => { // puluh
          const a = R(1, 5) * 10, b = R(1, 4) * 10;
          return { q: `${a} + ${b} = ?`, qs: `${a} tambah ${b} sama dengan berapa?`, b: String(a + b), s: [a + b - 10, a + b + 10, a + b + 20].map(String), i: `${a / 10} puluh tambah ${b / 10} puluh = ${(a + b) / 10} puluh.` };
        },
        () => { // nombor selepas
          const n = R(9, 98);
          return { q: `Nombor selepas ${n} ialah...`, b: String(n + 1), s: [n - 1, n + 2, n + 10].map(String), i: `${n}, ${n + 1}, ${n + 2} ...` };
        },
        () => { // nombor sebelum
          const n = R(10, 99);
          return { q: `Nombor sebelum ${n} ialah...`, b: String(n - 1), s: [n + 1, n - 2, n - 10].map(String), i: `${n - 1} datang sebelum ${n}.` };
        },
        () => { // paling besar
          const s = new Set(); while (s.size < 4) s.add(R(1, 100));
          const arr = [...s], mx = Math.max(...arr);
          return { q: 'Nombor manakah paling BESAR?', b: String(mx), s: arr.filter(v => v !== mx).map(String) };
        },
        () => { // paling kecil
          const s = new Set(); while (s.size < 4) s.add(R(1, 100));
          const arr = [...s], mn = Math.min(...arr);
          return { q: 'Nombor manakah paling KECIL?', b: String(mn), s: arr.filter(v => v !== mn).map(String) };
        },
        () => { // perkataan nombor
          const n = R(1, 20), opts = new Set();
          while (opts.size < 3) { const v = R(1, 20); if (v !== n) opts.add(PERKATAAN[v]); }
          return { q: `Nombor ${n} dalam perkataan ialah...`, b: PERKATAAN[n], s: [...opts] };
        },
        () => { // nilai tempat
          const p = R(1, 9), sa = R(0, 9), n = p * 10 + sa;
          return { q: `${n} = ? puluh dan ${sa} sa`, qs: `${n} sama dengan berapa puluh dan ${sa} sa?`, b: String(p), s: near(p, 3, 0), i: `${n} = ${p} puluh dan ${sa} sa.` };
        },
        () => { // wang ringgit
          const notes = [pick([1, 5]), pick([1, 1, 5, 10])];
          if (Math.random() < .5) notes.push(1);
          const tot = notes.reduce((a, b) => a + b, 0);
          return { q: 'Berapakah jumlah wang ini?', g: notes.map(v => `💵RM${v}`).join(' + '), b: `RM${tot}`, s: near(tot, 3, 1).map(v => 'RM' + v), i: `Jumlahnya RM${tot}.` };
        },
        () => { // wang sen
          const c = [pick([10, 20, 50]), pick([10, 20])];
          const tot = c[0] + c[1];
          return { q: 'Berapakah jumlah duit syiling ini?', g: c.map(v => `🪙${v} sen`).join(' + '), b: `${tot} sen`, s: [tot - 10, tot + 10, tot + 20].filter(v => v > 0).concat([tot + 30]).slice(0, 3).map(v => v + ' sen'), i: `${c[0]} sen + ${c[1]} sen = ${tot} sen.` };
        },
        () => { // pola nombor
          const st = R(1, 10), step = pick([1, 2, 5, 10]);
          const seq = [0, 1, 2, 3].map(i => st + i * step), ans = st + 4 * step;
          return { q: `Apakah nombor seterusnya?  ${seq.join(', ')}, ?`, qs: `Apakah nombor seterusnya? ${seq.join(', ')}`, b: String(ans), s: [ans + step, ans - 1, ans + 1].filter(v => v !== ans).map(String), i: `Tambah ${step} setiap kali.` };
        },
        { g: '🔺', q: 'Apakah nama bentuk ini?', b: 'segi tiga', s: ['bulatan', 'segi empat sama', 'segi empat tepat'], i: 'Segi tiga ada 3 sisi.' },
        { g: '🟦', q: 'Apakah nama bentuk ini?', b: 'segi empat sama', s: ['segi tiga', 'bulatan', 'bintang'], i: 'Segi empat sama ada 4 sisi yang sama panjang.' },
        { g: '🔵', q: 'Apakah nama bentuk ini?', b: 'bulatan', s: ['segi tiga', 'segi empat sama', 'segi empat tepat'] },
        { g: '⚽', q: 'Bola berbentuk...', b: 'sfera', s: ['kubus', 'kon', 'silinder'] },
        { g: '🎲', q: 'Dadu berbentuk...', b: 'kubus', s: ['sfera', 'kon', 'silinder'] },
        { g: '🥫', q: 'Tin ini berbentuk...', b: 'silinder', s: ['kubus', 'sfera', 'piramid'] },
        { q: 'Hari selepas Isnin ialah...', b: 'Selasa', s: ['Ahad', 'Rabu', 'Jumaat'], i: 'Isnin, Selasa, Rabu, Khamis, Jumaat, Sabtu, Ahad.' },
        { q: 'Hari sebelum Sabtu ialah...', b: 'Jumaat', s: ['Ahad', 'Khamis', 'Isnin'], i: 'Isnin, Selasa, Rabu, Khamis, Jumaat, Sabtu, Ahad.' },
        { q: 'Seminggu ada berapa hari?', b: '7', s: ['5', '6', '10'] },
        { q: 'Matahari terbit pada waktu...', b: 'pagi', s: ['malam', 'tengah malam', 'petang'] },
        { g: '✏️  🚌', q: 'Yang manakah lebih panjang?', b: 'bas 🚌', s: ['pensel ✏️'] },
        { g: '🐘  🐭', q: 'Yang manakah lebih berat?', b: 'gajah 🐘', s: ['tikus 🐭'] },
        () => { // pasangan nombor 10
          const a = R(1, 9);
          return { q: `${a} + ? = 10`, qs: `${a} tambah berapa jadi 10?`, b: String(10 - a), s: near(10 - a, 3, 0), i: `${a} + ${10 - a} = 10` };
        },
        () => { // nombor yang hilang
          const a = R(2, 10), c = R(a + 1, 20);
          return { q: `${a} + ? = ${c}`, qs: `${a} tambah berapa jadi ${c}?`, b: String(c - a), s: near(c - a, 3, 0), i: `${a} + ${c - a} = ${c}` };
        },
        () => { // tambah 2 digit (tanpa mengumpul semula)
          const t = R(1, 8), o = R(0, 5), b = R(1, 9 - o), a = t * 10 + o;
          return { q: `${a} + ${b} = ?`, qs: `${a} tambah ${b} sama dengan berapa?`, b: String(a + b), s: near(a + b, 4, 0), i: `${a} + ${b} = ${a + b}` };
        },
        () => { // tolak 2 digit (tanpa mengumpul semula)
          const t = R(1, 9), o = R(3, 9), b = R(1, o), a = t * 10 + o;
          return { q: `${a} − ${b} = ?`, qs: `${a} tolak ${b} sama dengan berapa?`, b: String(a - b), s: near(a - b, 4, 0), i: `${a} − ${b} = ${a - b}` };
        },
        () => { // cerita tambah
          const n = pick(NAMA), [br, pj] = pick(BARANG), a = R(2, 9), b = R(1, 9);
          return { q: `${n} ada ${a} ${pj} ${br}. Dia dapat ${b} ${pj} lagi. Berapakah jumlah ${br} ${n} sekarang?`, b: String(a + b), s: near(a + b, 3, 0), i: `${a} + ${b} = ${a + b}` };
        },
        () => { // cerita tolak
          const n = pick(NAMA), [br, pj] = pick(BARANG), a = R(5, 15), b = R(1, a - 1);
          return { q: `${n} ada ${a} ${pj} ${br}. Dia beri ${b} ${pj} kepada kawannya. Berapa ${pj} ${br} yang tinggal?`, b: String(a - b), s: near(a - b, 3, 0), i: `${a} − ${b} = ${a - b}` };
        },
        () => { // banding nombor
          const a = R(1, 99); let b = R(1, 99); if (Math.random() < 0.15) b = a;
          const ans = a < b ? 'lebih kecil daripada' : a > b ? 'lebih besar daripada' : 'sama dengan';
          return { q: `${a} ___ ${b}`, qs: `${a} berbanding ${b}`, b: ans, s: ['lebih kecil daripada', 'lebih besar daripada', 'sama dengan'].filter(x => x !== ans) };
        },
        () => { // waktu pada jam
          const h = R(1, 12), s2 = new Set(); while (s2.size < 3) { const v = R(1, 12); if (v !== h) s2.add(`pukul ${v}`); }
          return { g: String.fromCodePoint(0x1F550 + h - 1), q: 'Pukul berapakah jam ini?', b: `pukul ${h}`, s: [...s2], i: `Jarum pendek tunjuk ${h}, jarum panjang tunjuk 12.` };
        },
        () => { // membilang secara loncat
          const step = pick([2, 5, 10]), st = step * R(0, 4), seq = [0, 1, 2, 3].map(i => st + i * step), ans = st + 4 * step;
          return { q: `Bilang ${step}-${step}: ${seq.join(', ')}, ?`, qs: `Bilang ${step} ${step}. ${seq.join(', ')}`, b: String(ans), s: [ans + 1, ans - 1, ans + step].map(String), i: `Tambah ${step} setiap kali.` };
        },
        () => { // susun nombor
          const s3 = new Set(); while (s3.size < 3) s3.add(R(1, 50));
          const arr = [...s3], asc = arr.slice().sort((x, y) => x - y), ans = asc.join(', ');
          const w1 = asc.slice().reverse().join(', '), w2 = [asc[1], asc[0], asc[2]].join(', ');
          return { q: `Susun dari KECIL ke BESAR:  ${arr.join(', ')}`, b: ans, s: [w1, w2].filter(x => x !== ans) };
        },
        { g: '🍕', q: 'Piza dipotong kepada 2 bahagian yang sama besar. Satu bahagian ialah...', b: 'satu perdua', s: ['satu perempat', 'dua', 'satu'] },
        { g: '🍰', q: 'Kek dipotong kepada 4 bahagian yang sama besar. Satu bahagian ialah...', b: 'satu perempat', s: ['satu perdua', 'empat', 'satu'] },
        { q: 'Setahun ada berapa bulan?', b: '12', s: ['10', '7', '24'], i: 'Januari hingga Disember: 12 bulan.' },
        { q: 'Bulan selepas Mac ialah...', b: 'April', s: ['Mei', 'Februari', 'Jun'] },
        { q: 'Bulan pertama dalam setahun ialah...', b: 'Januari', s: ['Disember', 'Mac', 'Jun'] },
        { q: 'Nombor selepas "kedua" ialah...', b: 'ketiga', s: ['pertama', 'keempat', 'kelima'] },
        { g: '🦒  🐈', q: 'Yang manakah lebih tinggi?', b: 'zirafah 🦒', s: ['kucing 🐈'] },
        { g: '🎈  🧱', q: 'Yang manakah lebih ringan?', b: 'belon 🎈', s: ['bata 🧱'] },
        { g: '🥛  🪣', q: 'Yang manakah boleh diisi lebih banyak air?', b: 'baldi 🪣', s: ['gelas 🥛'] },
        { g: '▲', q: 'Segi tiga ada berapa bucu?', b: '3', s: ['4', '2', '5'] },
        { g: '■', q: 'Segi empat sama ada berapa sisi?', b: '4', s: ['3', '5', '6'] },
      ]
    },

    // ───────────────────────── SAINS ─────────────────────────
    {
      id: 'sn', nama: 'Sains', ikon: '🔬', warna: '#8ac926', lang: 'ms-MY',
      bank: [
        { g: '👁️', q: 'Kita melihat menggunakan...', b: 'mata', s: ['telinga', 'hidung', 'lidah'] },
        { g: '👂', q: 'Kita mendengar menggunakan...', b: 'telinga', s: ['mata', 'kulit', 'lidah'] },
        { g: '👅', q: 'Kita merasa makanan menggunakan...', b: 'lidah', s: ['hidung', 'mata', 'telinga'] },
        { g: '🌸', q: 'Kita menghidu bau bunga menggunakan...', b: 'hidung', s: ['lidah', 'telinga', 'mata'] },
        { q: 'Deria untuk merasa sentuhan (sejuk atau panas) ialah...', b: 'kulit', s: ['mata', 'hidung', 'telinga'] },
        { q: 'Manusia ada berapa deria?', b: '5', s: ['3', '4', '6'], i: 'Mata, telinga, hidung, lidah dan kulit.' },
        { q: 'Haiwan manakah mempunyai sayap?', b: 'burung 🐦', s: ['kucing 🐱', 'ikan 🐟', 'lembu 🐄'] },
        { g: '🐟', q: 'Ikan bernafas menggunakan...', b: 'insang', s: ['paru-paru', 'kulit', 'hidung'] },
        { g: '🐟', q: 'Ikan berenang menggunakan...', b: 'sirip', s: ['sayap', 'kaki', 'paruh'] },
        { g: '🐌', q: 'Siput mempunyai ... untuk melindungi badannya.', b: 'cangkerang', s: ['bulu', 'sirip', 'sayap'] },
        { g: '🐦', q: 'Burung makan menggunakan...', b: 'paruh', s: ['gigi', 'sirip', 'tanduk'] },
        { q: 'Haiwan manakah mempunyai sisik?', b: 'ikan 🐟', s: ['kucing 🐱', 'arnab 🐰', 'kambing 🐐'] },
        { g: '🌱', q: 'Bahagian tumbuhan yang menyerap air daripada tanah ialah...', b: 'akar', s: ['daun', 'bunga', 'buah'] },
        { g: '🌻', q: 'Tumbuhan memerlukan ... untuk hidup.', b: 'air dan cahaya matahari', s: ['gula-gula', 'televisyen', 'kasut'] },
        { g: '🧲', q: 'Magnet boleh menarik...', b: 'paku besi', s: ['kertas', 'kayu', 'getah pemadam'], i: 'Magnet menarik benda yang diperbuat daripada besi dan keluli.' },
        { g: '🧲', q: 'Magnet ini dipanggil magnet...', b: 'ladam', s: ['bar', 'butang', 'gelang'], i: 'Magnet ladam berbentuk seperti huruf U.' },
        { q: 'Kutub magnet ialah...', b: 'utara dan selatan', s: ['atas dan bawah', 'kiri dan kanan', 'depan dan belakang'] },
        { q: 'Benda manakah boleh menyerap air?', b: 'span 🧽', s: ['batu 🪨', 'sudu besi 🥄', 'pinggan kaca'], i: 'Span, tisu dan kain boleh menyerap air.' },
        { q: 'Di dalam bilik sains, kita mesti...', b: 'ikut arahan guru', s: ['berlari-lari', 'makan dan minum', 'bermain bahan kimia'] },
        { q: 'Tumbuhan paling subur ditanam dalam...', b: 'tanah kebun (humus)', s: ['pasir pantai', 'batu', 'simen'] },
        { q: 'Benda hidup memerlukan...', b: 'makanan, air dan udara', s: ['mainan', 'telefon', 'wang'] },
      ]
    },

    // ───────────────────────── PENDIDIKAN ISLAM ─────────────────────────
    {
      id: 'pi', nama: 'Pendidikan Islam', ikon: '🕌', warna: '#1b998b', lang: 'ms-MY',
      bank: [
        { q: 'Rukun Islam ada berapa perkara?', b: '5', s: ['6', '4', '3'] },
        { q: 'Rukun Iman ada berapa perkara?', b: '6', s: ['5', '4', '7'] },
        { q: 'Rukun Islam yang pertama ialah...', b: 'mengucap dua kalimah syahadah', s: ['berpuasa', 'menunaikan haji', 'mengeluarkan zakat'] },
        { q: 'Rukun Iman yang pertama ialah beriman kepada...', b: 'Allah', s: ['malaikat', 'kitab', 'rasul'] },
        { q: 'Sebelum makan, kita membaca...', b: 'Bismillah', s: ['Alhamdulillah', 'Subhanallah', 'Allahu Akbar'] },
        { q: 'Selepas makan, kita mengucapkan...', b: 'Alhamdulillah', s: ['Bismillah', 'Astaghfirullah', 'Insya-Allah'] },
        { q: 'Kita makan menggunakan tangan...', b: 'kanan', s: ['kiri', 'kedua-dua tangan'] },
        { q: 'Nabi Muhammad SAW dilahirkan di...', b: 'Mekah', s: ['Madinah', 'Mesir', 'Malaysia'] },
        { q: 'Ibu Nabi Muhammad SAW bernama...', b: 'Aminah', s: ['Khadijah', 'Fatimah', 'Halimah'] },
        { q: 'Bapa Nabi Muhammad SAW bernama...', b: 'Abdullah', s: ['Abu Talib', 'Abu Bakar', 'Umar'] },
        { q: 'Solat fardu sehari semalam ada berapa waktu?', b: '5', s: ['3', '4', '6'], i: 'Subuh, Zohor, Asar, Maghrib dan Isyak.' },
        { q: 'Huruf hijaiyah yang pertama ialah...', b: 'Alif ( ا )', s: ['Ba ( ب )', 'Ta ( ت )', 'Jim ( ج )'] },
        { g: 'ب', q: 'Apakah nama huruf hijaiyah ini?', b: 'Ba', s: ['Alif', 'Ta', 'Jim'] },
        { g: 'ت', q: 'Apakah nama huruf hijaiyah ini?', b: 'Ta', s: ['Ba', 'Alif', 'Jim'] },
        { q: 'Umat Islam berpuasa pada bulan...', b: 'Ramadan', s: ['Syawal', 'Muharam', 'Rejab'] },
        { q: 'Sebelum solat, kita perlu mengambil...', b: 'wuduk', s: ['makanan', 'mainan', 'gambar'] },
        { q: 'Ucapan apabila berjumpa sesama Islam ialah...', b: 'Assalamualaikum', s: ['Selamat tinggal', 'Alhamdulillah', 'Bismillah'] },
        { q: 'Kitab suci umat Islam ialah...', b: 'Al-Quran', s: ['buku cerita', 'kamus', 'majalah'] },
        { q: 'Malaikat yang menyampaikan wahyu ialah Malaikat...', b: 'Jibril', s: ['Mikail', 'Israfil', 'Izrail'] },
      ]
    },

    // ───────────────────────── PENDIDIKAN MORAL ─────────────────────────
    {
      id: 'pm', nama: 'Pendidikan Moral', ikon: '🤝', warna: '#ff8c42', lang: 'ms-MY',
      bank: [
        { q: 'Kawan kamu terjatuh. Apakah yang patut kamu lakukan?', b: 'Tolong dia bangun', s: ['Ketawakan dia', 'Biarkan sahaja', 'Lari dari situ'], i: 'Nilai baik hati dan tolong-menolong.' },
        { q: 'Kamu terjumpa dompet di sekolah. Apakah yang kamu buat?', b: 'Serahkan kepada guru', s: ['Ambil wangnya', 'Buang dompet itu', 'Sorokkan'], i: 'Nilai jujur.' },
        { q: 'Ibu memanggil kamu. Kamu patut...', b: 'Menyahut dengan sopan', s: ['Buat tidak dengar', 'Marah ibu', 'Menjerit'], i: 'Hormati ibu bapa.' },
        { q: 'Apabila kita melakukan kesilapan, kita perlu...', b: 'Meminta maaf', s: ['Menyalahkan orang lain', 'Menangis', 'Berdiam diri'] },
        { q: 'Selepas bermain, mainan perlu...', b: 'Disimpan dengan kemas', s: ['Dibiarkan bersepah', 'Dibuang', 'Dipijak'], i: 'Nilai bertanggungjawab.' },
        { q: 'Bercakap benar menunjukkan nilai...', b: 'jujur', s: ['malas', 'sombong', 'kedekut'] },
        { q: 'Sampah perlu dibuang ke dalam...', b: 'tong sampah 🗑️', s: ['longkang', 'sungai', 'bawah meja'], i: 'Jaga kebersihan alam sekitar.' },
        { q: 'Bagaimanakah kita menghormati guru?', b: 'Ucap "Selamat pagi, cikgu"', s: ['Bising dalam kelas', 'Tidak hiraukan cikgu', 'Lari dari kelas'] },
        { q: 'Kawan kamu tiada pensel. Kamu boleh...', b: 'Meminjamkan pensel kamu', s: ['Ketawakan dia', 'Sembunyikan pensel', 'Beritahu semua orang'], i: 'Nilai bertimbang rasa.' },
        { q: 'Nenek membawa beg yang berat. Kamu...', b: 'Tolong bawakan beg nenek', s: ['Lari', 'Ketawa', 'Buat tidak nampak'] },
        { q: 'Sebelum meminjam barang orang lain, kita perlu...', b: 'Meminta izin', s: ['Ambil terus', 'Sorokkan dulu', 'Pecahkan'] },
        { q: 'Ada murid baharu di dalam kelas. Kamu...', b: 'Ajak dia berkawan', s: ['Jauhkan diri', 'Ejek dia', 'Marah dia'] },
        { q: 'Abang memberi kamu hadiah. Kamu berkata...', b: 'Terima kasih', s: ['Tak mahu', 'Itu sahaja?', 'Pergi!'], i: 'Nilai berterima kasih.' },
        { q: 'Kelas kita kotor. Apakah yang patut kita lakukan?', b: 'Bergotong-royong membersihkan kelas', s: ['Biarkan kotor', 'Tunggu orang lain', 'Tambah sampah'] },
        { q: 'Bagaimanakah kita menyayangi haiwan peliharaan?', b: 'Beri makan dan minum', s: ['Pukul haiwan', 'Biarkan lapar', 'Tarik ekornya'], i: 'Nilai kasih sayang.' },
      ]
    },

    // ───────────────────────── PENDIDIKAN JASMANI & KESIHATAN ─────────────────────────
    {
      id: 'pjk', nama: 'Pendidikan Jasmani & Kesihatan', ikon: '⚽', warna: '#06aed5', lang: 'ms-MY',
      bank: [
        { g: '🪥', q: 'Kita perlu memberus gigi sekurang-kurangnya...', b: '2 kali sehari', s: ['sekali seminggu', 'tidak perlu', 'sekali sebulan'] },
        { q: 'Makanan manakah lebih sihat?', b: 'buah-buahan 🍎', s: ['gula-gula 🍬', 'kerepek 🍟', 'air bergas 🥤'] },
        { q: 'Sebelum makan, kita perlu...', b: 'mencuci tangan 🧼', s: ['bermain tanah', 'tidur', 'berlari'] },
        { q: 'Pergerakan dari satu tempat ke tempat lain (lokomotor) contohnya...', b: 'berlari 🏃', s: ['duduk', 'tidur', 'berdiri tegak'] },
        { q: 'Pergerakan di tempat yang sama (bukan lokomotor) contohnya...', b: 'meregang badan 🙆', s: ['berlari', 'melompat jauh', 'berjalan'] },
        { q: 'Sebelum bersenam, kita perlu...', b: 'memanaskan badan', s: ['makan banyak', 'tidur', 'minum air bergas'] },
        { q: 'Pakaian yang sesuai untuk bersenam ialah...', b: 'baju sukan dan kasut sukan', s: ['baju tidur', 'baju raya', 'selipar dan baju tebal'] },
        { q: 'Kita melintas jalan di...', b: 'lintasan zebra 🦓', s: ['selekoh', 'tengah jalan raya', 'belakang bas'] },
        { g: '🚦', q: 'Lampu isyarat warna apakah tanda BERHENTI?', b: 'merah 🔴', s: ['hijau 🟢', 'kuning 🟡'] },
        { q: 'Kita perlu tidur yang cukup supaya...', b: 'badan sihat dan cergas', s: ['mata merah', 'lapar', 'penat'] },
        { q: 'Selepas bersenam, minuman yang terbaik ialah...', b: 'air kosong 💧', s: ['air bergas', 'kopi', 'air sirap manis'] },
        { q: 'Orang asing mengajak kamu ikut dia. Kamu patut...', b: 'Kata TIDAK dan beritahu ibu bapa', s: ['Ikut sahaja', 'Ambil gula-gulanya', 'Rahsiakan'], i: 'Keselamatan diri sangat penting!' },
        { q: 'Ubat hanya boleh diambil...', b: 'dengan izin ibu bapa atau doktor', s: ['bila-bila masa', 'sesuka hati', 'daripada orang asing'] },
        { q: 'Berapa kali kita mandi sehari?', b: '2 kali', s: ['sekali seminggu', 'tidak perlu', 'sekali sebulan'] },
      ]
    },

    // ───────────────────────── PENDIDIKAN SENI VISUAL ─────────────────────────
    {
      id: 'psv', nama: 'Pendidikan Seni Visual', ikon: '🎨', warna: '#c77dff', lang: 'ms-MY',
      bank: [
        { g: '🔴 + 🟡', q: 'Merah + Kuning = ?', qs: 'Merah campur kuning menjadi warna apa?', b: 'jingga 🟠', s: ['hijau 🟢', 'ungu 🟣', 'biru 🔵'] },
        { g: '🔵 + 🟡', q: 'Biru + Kuning = ?', qs: 'Biru campur kuning menjadi warna apa?', b: 'hijau 🟢', s: ['jingga 🟠', 'ungu 🟣', 'merah 🔴'] },
        { g: '🔴 + 🔵', q: 'Merah + Biru = ?', qs: 'Merah campur biru menjadi warna apa?', b: 'ungu 🟣', s: ['hijau 🟢', 'jingga 🟠', 'kuning 🟡'] },
        { g: '⚫ + ⚪', q: 'Hitam + Putih = ?', qs: 'Hitam campur putih menjadi warna apa?', b: 'kelabu', s: ['coklat', 'merah jambu', 'hijau'] },
        { g: '🔴 + ⚪', q: 'Merah + Putih = ?', qs: 'Merah campur putih menjadi warna apa?', b: 'merah jambu', s: ['ungu', 'jingga', 'coklat'] },
        { q: 'Yang manakah warna asas?', b: 'merah', s: ['hijau', 'ungu', 'jingga'], i: 'Warna asas ialah merah, kuning dan biru.' },
        { q: 'Yang manakah warna asas?', b: 'biru', s: ['jingga', 'kelabu', 'coklat'], i: 'Warna asas ialah merah, kuning dan biru.' },
        { q: 'Alat untuk mewarna ialah...', b: 'krayon 🖍️', s: ['gunting ✂️', 'pembaris 📏', 'kunci 🔑'] },
        { g: '〰️〰️〰️', q: 'Garisan ini dipanggil garisan...', b: 'beralun', s: ['lurus', 'putus-putus', 'zig-zag'] },
        { g: '/\\/\\/\\/\\', q: 'Garisan ini dipanggil garisan...', b: 'zig-zag', s: ['beralun', 'lurus', 'bulat'] },
        { q: 'Menampal cebisan kertas untuk membentuk gambar dipanggil...', b: 'kolaj', s: ['catan', 'arca', 'origami'] },
        { g: '🪁', q: 'Contoh kraf tradisional Malaysia ialah...', b: 'wau', s: ['robot', 'telefon', 'kereta'] },
        { q: 'Gasing ialah permainan tradisional yang...', b: 'berpusing', s: ['terbang', 'berenang', 'menyanyi'] },
        { g: '🔴🟡🔴🟡🔴 ?', q: 'Apakah warna seterusnya dalam corak ini?', b: 'kuning 🟡', s: ['merah 🔴', 'biru 🔵', 'hijau 🟢'] },
      ]
    },

    // ───────────────────────── PENDIDIKAN MUZIK ─────────────────────────
    {
      id: 'mz', nama: 'Pendidikan Muzik', ikon: '🎵', warna: '#ffbe0b', lang: 'ms-MY',
      bank: [
        () => {
          const low = pick([196, 220, 247, 262]), up = Math.random() < .5;
          const n = up ? [low, low * 2] : [low * 2, low];
          return { q: 'Dengar dua bunyi ini. Bunyi KEDUA lebih tinggi atau lebih rendah?', au: n.map((f, i) => ({ f, t: i * .85, d: .65, v: .32 })), b: up ? 'lebih tinggi ⬆️' : 'lebih rendah ⬇️', s: [up ? 'lebih rendah ⬇️' : 'lebih tinggi ⬆️'], i: 'Bunyi tinggi seperti burung bersiul. Bunyi rendah seperti lembu menguak.' };
        },
        () => {
          const louder = Math.random() < .5, v = louder ? [.05, .45] : [.45, .05];
          return { q: 'Dengar dua bunyi ini. Bunyi KEDUA lebih kuat atau lebih perlahan?', au: v.map((vv, i) => ({ f: 392, t: i * .85, d: .6, v: vv })), b: louder ? 'lebih kuat 🔊' : 'lebih perlahan 🔈', s: [louder ? 'lebih perlahan 🔈' : 'lebih kuat 🔊'] };
        },
        () => {
          const fast = Math.random() < .5, n = fast ? 9 : 4, gap = fast ? .2 : .6;
          const au = []; for (let i = 0; i < n; i++) au.push({ f: 160, t: i * gap, d: .14, v: .5, drum: true });
          return { q: 'Dengar rentak ini. Rentak ini laju atau perlahan?', au, b: fast ? 'laju 🐇' : 'perlahan 🐢', s: [fast ? 'perlahan 🐢' : 'laju 🐇'] };
        },
        { g: '🥁', q: 'Gendang dimainkan dengan cara...', b: 'dipukul', s: ['ditiup', 'dipetik', 'digesek'] },
        { q: 'Seruling dimainkan dengan cara...', b: 'ditiup', s: ['dipukul', 'dipetik', 'digesek'] },
        { g: '🎸', q: 'Gitar dimainkan dengan cara...', b: 'dipetik', s: ['ditiup', 'dipukul', 'digesek'] },
        { g: '🎻', q: 'Biola dimainkan dengan cara...', b: 'digesek', s: ['ditiup', 'dipukul', 'dipetik'] },
        { q: 'Lagu kebangsaan Malaysia ialah...', b: 'Negaraku', s: ['Rasa Sayang', 'Bangau oh Bangau', 'Burung Kakak Tua'] },
        { q: 'Semasa lagu Negaraku dimainkan, kita perlu...', b: 'berdiri tegak', s: ['duduk', 'berlari', 'bercakap'] },
        { q: 'Bunyi manakah paling kuat?', b: 'guruh ⛈️', s: ['bisikan 🤫', 'daun jatuh 🍃', 'kucing tidur 😺'] },
        { q: 'Bunyi manakah lebih tinggi (nyaring)?', b: 'burung berkicau 🐦', s: ['lembu menguak 🐄'] },
        { q: 'Alat muzik tradisional Malaysia ialah...', b: 'kompang', s: ['piano', 'gitar elektrik', 'trompet'] },
        { q: 'Kompang dimainkan dengan cara...', b: 'dipalu dengan tapak tangan', s: ['ditiup', 'dipetik', 'digesek'] },
      ]
    },

    // ───────────────────────── BAHASA ARAB ─────────────────────────
    {
      id: 'ba', nama: 'Bahasa Arab', ikon: '🌙', warna: '#6a4c93', lang: 'ms-MY',
      bank: [
        { g: 'وَاحِد', sb: 'wahid', q: 'Apakah maksud perkataan ini?', qs: 'Apakah maksud wahid?', b: 'satu', s: ['dua', 'tiga', 'sepuluh'] },
        { g: 'اِثْنَان', sb: 'ithnan', q: 'Apakah maksud perkataan ini?', qs: 'Apakah maksud ithnan?', b: 'dua', s: ['satu', 'lima', 'empat'] },
        { g: 'ثَلَاثَة', sb: 'thalathah', q: 'Apakah maksud perkataan ini?', qs: 'Apakah maksud thalathah?', b: 'tiga', s: ['dua', 'enam', 'satu'] },
        { g: 'خَمْسَة', sb: 'khamsah', q: 'Apakah maksud perkataan ini?', qs: 'Apakah maksud khamsah?', b: 'lima', s: ['tiga', 'sepuluh', 'empat'] },
        { g: 'عَشَرَة', sb: "'asyarah", q: 'Apakah maksud perkataan ini?', qs: 'Apakah maksud asyarah?', b: 'sepuluh', s: ['satu', 'lima', 'dua'] },
        { g: 'كِتَاب', sb: 'kitab', q: 'Apakah maksud perkataan ini?', qs: 'Apakah maksud kitab?', b: 'buku 📘', s: ['pen ✏️', 'meja', 'beg 🎒'] },
        { g: 'قَلَم', sb: 'qalam', q: 'Apakah maksud perkataan ini?', qs: 'Apakah maksud qalam?', b: 'pen ✏️', s: ['buku 📘', 'pintu 🚪', 'kerusi 🪑'] },
        { g: 'بَيْت', sb: 'bait', q: 'Apakah maksud perkataan ini?', qs: 'Apakah maksud bait?', b: 'rumah 🏠', s: ['sekolah 🏫', 'kereta 🚗', 'pokok 🌳'] },
        { g: 'بَاب', sb: 'bab', q: 'Apakah maksud perkataan ini?', qs: 'Apakah maksud bab?', b: 'pintu 🚪', s: ['tingkap', 'lantai', 'dinding'] },
        { g: 'كُرْسِيّ', sb: 'kursi', q: 'Apakah maksud perkataan ini?', qs: 'Apakah maksud kursi?', b: 'kerusi 🪑', s: ['meja', 'buku 📘', 'beg 🎒'] },
        { g: 'أُمِّي', sb: 'ummi', q: 'Apakah maksud perkataan ini?', qs: 'Apakah maksud ummi?', b: 'ibu saya', s: ['ayah saya', 'abang saya', 'nenek saya'] },
        { g: 'أَبِي', sb: 'abi', q: 'Apakah maksud perkataan ini?', qs: 'Apakah maksud abi?', b: 'ayah saya', s: ['ibu saya', 'kakak saya', 'datuk saya'] },
        { g: 'شُكْرًا', sb: 'syukran', q: 'Apakah maksud perkataan ini?', qs: 'Apakah maksud syukran?', b: 'terima kasih', s: ['selamat tinggal', 'maaf', 'apa khabar'] },
        { g: 'صَبَاحُ الْخَيْر', sb: 'sabahul khair', q: 'Apakah maksud ucapan ini?', qs: 'Apakah maksud sabahul khair?', b: 'selamat pagi', s: ['selamat malam', 'terima kasih', 'selamat jalan'] },
        { q: 'Jawapan bagi "Assalamualaikum" ialah...', b: 'Waalaikumussalam', s: ['Selamat pagi', 'Terima kasih', 'Syukran'] },
        { q: 'Apakah bahasa Arab bagi "sekolah"?', b: 'مَدْرَسَة (madrasah)', s: ['بَيْت (bait)', 'كِتَاب (kitab)', 'بَاب (bab)'] },
      ]
    },
  ];

  const PUJIAN = ['Hebat!', 'Bagus!', 'Pandai!', 'Syabas!', 'Tahniah!', 'Cemerlang!', 'Betul sekali!'];
  const CUBA = ['Cuba lagi!', 'Hampir betul, cuba lagi!', 'Jangan putus asa, cuba lagi!'];

  const AKTIVITI = [
    { ikon: '🤸', teks: 'Bangun! Buat lompat bintang 10 kali.' },
    { ikon: '🙆', teks: 'Regangkan tangan ke atas tinggi-tinggi dan kira hingga 10.' },
    { ikon: '🏃', teks: 'Lari setempat sambil kira 1 hingga 15.' },
    { ikon: '🧘', teks: 'Tarik nafas dalam-dalam... hembus perlahan-lahan. Buat 5 kali.' },
    { ikon: '💧', teks: 'Pergi minum segelas air kosong.' },
    { ikon: '👀', teks: 'Rehatkan mata. Pandang jauh ke luar tingkap dan kira hingga 20.' },
    { ikon: '🦵', teks: 'Sentuh jari kaki kamu, kemudian berdiri tegak. Buat 8 kali.' },
  ];

  // Pilih satu soalan untuk subjek, elak ulangan sehingga semua soalan sudah ditanya.
  function pilih(subj, asked) {
    const list = asked[subj.id] || (asked[subj.id] = []);
    let avail = subj.bank.map((_, i) => i).filter(i => !list.includes(i));
    if (!avail.length) { list.length = 0; avail = subj.bank.map((_, i) => i); }
    const idx = pick(avail);
    list.push(idx);
    const raw = subj.bank[idx];
    const q = typeof raw === 'function' ? raw() : Object.assign({}, raw);
    q.pilihan = shuffle([...new Set([q.b, ...q.s])]);
    return q;
  }

  return { SENARAI, PUJIAN, CUBA, AKTIVITI, pilih, pick, shuffle };
})();
