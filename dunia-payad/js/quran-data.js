'use strict';
// =====================================================================
// Data hafazan: 15 surah pendek yang sesuai untuk kanak-kanak.
//
// Teks Al-Quran (Rasm Uthmani, riwayat Hafs) disalin tepat, tanpa diubah, daripada
//   QUL – Quranic Universal Library (Tarteel) melalui pakej npm "quran-validator" 1.3.0,
// dan disemak silang huruf demi huruf dengan dua sumber lain:
//   - QuranEnc (Mushaf Madinah) melalui pakej npm "quran-json" 3.1.2
//   - Tanzil.net (Uthmani minimal 1.1) melalui pakej npm "@muslims-community/quran" 1.1.0
// Transliterasi: Tanzil.net (en.transliteration) melalui "quran-json" (CC BY-SA 4.0);
//   huruf "AA" (ain) ditulis sebagai ‘ supaya lebih mudah dibaca.
// Ringkasan makna dalam Bahasa Melayu ialah ringkasan mudah untuk kanak-kanak,
//   BUKAN terjemahan ayat.
// Fail data ini dikongsi di bawah lesen CC BY-SA 4.0.
// JANGAN ubah teks Arab dengan tangan. Jana semula dengan skrip jika perlu.
// =====================================================================
const QURAN_BASMALAH = "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ";
const HAFAZAN_SURAHS = [
 {
  "n": 1,
  "name": "Al-Fatihah",
  "ar": "الفاتحة",
  "about": "Surah pembukaan. Kita memuji Allah dan memohon ditunjukkan jalan yang lurus.",
  "ayat": [
   {
    "t": "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ",
    "r": "Bismi Allahi alrrahmani alrraheemi"
   },
   {
    "t": "ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ",
    "r": "Alhamdu lillahi rabbi al‘alameena"
   },
   {
    "t": "ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ",
    "r": "Alrrahmani alrraheemi"
   },
   {
    "t": "مَـٰلِكِ يَوْمِ ٱلدِّينِ",
    "r": "Maliki yawmi alddeeni"
   },
   {
    "t": "إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ",
    "r": "Iyyaka na‘budu waiyyaka nasta‘eenu"
   },
   {
    "t": "ٱهْدِنَا ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ",
    "r": "Ihdina alssirata almustaqeema"
   },
   {
    "t": "صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ ٱلْمَغْضُوبِ عَلَيْهِمْ وَلَا ٱلضَّآلِّينَ",
    "r": "Sirata allatheena an‘amta ‘alayhim ghayri almaghdoobi ‘alayhim wala alddalleena"
   }
  ]
 },
 {
  "n": 114,
  "name": "An-Nas",
  "ar": "الناس",
  "about": "Kita memohon perlindungan Allah daripada bisikan jahat.",
  "ayat": [
   {
    "t": "قُلْ أَعُوذُ بِرَبِّ ٱلنَّاسِ",
    "r": "Qul a‘oothu birabbi alnnasi"
   },
   {
    "t": "مَلِكِ ٱلنَّاسِ",
    "r": "Maliki alnnasi"
   },
   {
    "t": "إِلَـٰهِ ٱلنَّاسِ",
    "r": "Ilahi alnnasi"
   },
   {
    "t": "مِن شَرِّ ٱلْوَسْوَاسِ ٱلْخَنَّاسِ",
    "r": "Min sharri alwaswasi alkhannasi"
   },
   {
    "t": "ٱلَّذِى يُوَسْوِسُ فِى صُدُورِ ٱلنَّاسِ",
    "r": "Allathee yuwaswisu fee sudoori alnnasi"
   },
   {
    "t": "مِنَ ٱلْجِنَّةِ وَٱلنَّاسِ",
    "r": "Mina aljinnati wa alnnasm"
   }
  ]
 },
 {
  "n": 113,
  "name": "Al-Falaq",
  "ar": "الفلق",
  "about": "Kita memohon perlindungan Allah daripada segala kejahatan.",
  "ayat": [
   {
    "t": "قُلْ أَعُوذُ بِرَبِّ ٱلْفَلَقِ",
    "r": "Qul a‘oothu birabbi alfalaqi"
   },
   {
    "t": "مِن شَرِّ مَا خَلَقَ",
    "r": "Min sharri ma khalaqa"
   },
   {
    "t": "وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ",
    "r": "Wamin sharri ghasiqin itha waqaba"
   },
   {
    "t": "وَمِن شَرِّ ٱلنَّفَّـٰثَـٰتِ فِى ٱلْعُقَدِ",
    "r": "Wamin sharri alnnaffathati fee al‘uqadi"
   },
   {
    "t": "وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ",
    "r": "Wamin sharri hasidin itha hasada"
   }
  ]
 },
 {
  "n": 112,
  "name": "Al-Ikhlas",
  "ar": "الإخلاص",
  "about": "Allah itu Esa (satu). Tiada sesiapa pun yang setara dengan-Nya.",
  "ayat": [
   {
    "t": "قُلْ هُوَ ٱللَّهُ أَحَدٌ",
    "r": "Qul huwa Allahu ahadun"
   },
   {
    "t": "ٱللَّهُ ٱلصَّمَدُ",
    "r": "Allahu alssamadu"
   },
   {
    "t": "لَمْ يَلِدْ وَلَمْ يُولَدْ",
    "r": "Lam yalid walam yooladu"
   },
   {
    "t": "وَلَمْ يَكُن لَّهُۥ كُفُوًا أَحَدٌۢ",
    "r": "Walam yakun lahu kufuwan ahadun"
   }
  ]
 },
 {
  "n": 111,
  "name": "Al-Masad",
  "ar": "المسد",
  "about": "Kisah Abu Lahab dan isterinya yang menentang Nabi Muhammad SAW.",
  "ayat": [
   {
    "t": "تَبَّتْ يَدَآ أَبِى لَهَبٍ وَتَبَّ",
    "r": "Tabbat yada abee lahabin watabba"
   },
   {
    "t": "مَآ أَغْنَىٰ عَنْهُ مَالُهُۥ وَمَا كَسَبَ",
    "r": "Ma aghna ‘anhu maluhu wama kasaba"
   },
   {
    "t": "سَيَصْلَىٰ نَارًا ذَاتَ لَهَبٍ",
    "r": "Sayasla naran thata lahabin"
   },
   {
    "t": "وَٱمْرَأَتُهُۥ حَمَّالَةَ ٱلْحَطَبِ",
    "r": "Waimraatuhu hammalata alhatabi"
   },
   {
    "t": "فِى جِيدِهَا حَبْلٌ مِّن مَّسَدٍۭ",
    "r": "Fee jeediha hablun min masadin"
   }
  ]
 },
 {
  "n": 110,
  "name": "An-Nasr",
  "ar": "النصر",
  "about": "Apabila datang pertolongan Allah dan kemenangan, bertasbihlah dan mohonlah ampun kepada-Nya.",
  "ayat": [
   {
    "t": "إِذَا جَآءَ نَصْرُ ٱللَّهِ وَٱلْفَتْحُ",
    "r": "Itha jaa nasru Allahi waalfathu"
   },
   {
    "t": "وَرَأَيْتَ ٱلنَّاسَ يَدْخُلُونَ فِى دِينِ ٱللَّهِ أَفْوَاجًا",
    "r": "Waraayta alnnasa yadkhuloona fee deeni Allahi afwajan"
   },
   {
    "t": "فَسَبِّحْ بِحَمْدِ رَبِّكَ وَٱسْتَغْفِرْهُ ۚ إِنَّهُۥ كَانَ تَوَّابًۢا",
    "r": "Fasabbih bihamdi rabbika waistaghfirhu innahu kana tawwaban"
   }
  ]
 },
 {
  "n": 109,
  "name": "Al-Kafirun",
  "ar": "الكافرون",
  "about": "Bagi kamu agama kamu, dan bagiku agamaku.",
  "ayat": [
   {
    "t": "قُلْ يَـٰٓأَيُّهَا ٱلْكَـٰفِرُونَ",
    "r": "Qul ya ayyuha alkafiroona"
   },
   {
    "t": "لَآ أَعْبُدُ مَا تَعْبُدُونَ",
    "r": "La a‘budu ma ta‘budoona"
   },
   {
    "t": "وَلَآ أَنتُمْ عَـٰبِدُونَ مَآ أَعْبُدُ",
    "r": "Wala antum ‘abidoona ma a‘budu"
   },
   {
    "t": "وَلَآ أَنَا۠ عَابِدٌ مَّا عَبَدتُّمْ",
    "r": "Wala ana ‘abidun ma ‘abadtum"
   },
   {
    "t": "وَلَآ أَنتُمْ عَـٰبِدُونَ مَآ أَعْبُدُ",
    "r": "Wala antum ‘abidoona ma a‘budu"
   },
   {
    "t": "لَكُمْ دِينُكُمْ وَلِىَ دِينِ",
    "r": "Lakum deenukum waliya deeni"
   }
  ]
 },
 {
  "n": 108,
  "name": "Al-Kauthar",
  "ar": "الكوثر",
  "about": "Allah memberi nikmat yang banyak kepada Nabi SAW, maka solat dan berkorbanlah kerana Allah.",
  "ayat": [
   {
    "t": "إِنَّآ أَعْطَيْنَـٰكَ ٱلْكَوْثَرَ",
    "r": "Inna a‘taynaka alkawthara"
   },
   {
    "t": "فَصَلِّ لِرَبِّكَ وَٱنْحَرْ",
    "r": "Fasalli lirabbika wainhar"
   },
   {
    "t": "إِنَّ شَانِئَكَ هُوَ ٱلْأَبْتَرُ",
    "r": "Inna shaniaka huwa alabtaru"
   }
  ]
 },
 {
  "n": 107,
  "name": "Al-Ma'un",
  "ar": "الماعون",
  "about": "Sayangilah anak yatim, bantulah orang miskin dan jagalah solat.",
  "ayat": [
   {
    "t": "أَرَءَيْتَ ٱلَّذِى يُكَذِّبُ بِٱلدِّينِ",
    "r": "Araayta allathee yukaththibu bialddeeni"
   },
   {
    "t": "فَذَٰلِكَ ٱلَّذِى يَدُعُّ ٱلْيَتِيمَ",
    "r": "Fathalika allathee yadu‘‘u alyateema"
   },
   {
    "t": "وَلَا يَحُضُّ عَلَىٰ طَعَامِ ٱلْمِسْكِينِ",
    "r": "Wala yahuddu ‘ala ta‘ami almiskeeni"
   },
   {
    "t": "فَوَيْلٌ لِّلْمُصَلِّينَ",
    "r": "Fawaylun lilmusalleena"
   },
   {
    "t": "ٱلَّذِينَ هُمْ عَن صَلَاتِهِمْ سَاهُونَ",
    "r": "Allatheena hum ‘an salatihim sahoona"
   },
   {
    "t": "ٱلَّذِينَ هُمْ يُرَآءُونَ",
    "r": "Allatheena hum yuraoona"
   },
   {
    "t": "وَيَمْنَعُونَ ٱلْمَاعُونَ",
    "r": "Wayamna‘oona alma‘oona"
   }
  ]
 },
 {
  "n": 106,
  "name": "Quraisy",
  "ar": "قريش",
  "about": "Sembahlah Allah yang memberi makanan dan keamanan.",
  "ayat": [
   {
    "t": "لِإِيلَـٰفِ قُرَيْشٍ",
    "r": "Lieelafi qurayshin"
   },
   {
    "t": "إِۦلَـٰفِهِمْ رِحْلَةَ ٱلشِّتَآءِ وَٱلصَّيْفِ",
    "r": "Eelafihim rihlata alshshitai waalssayfi"
   },
   {
    "t": "فَلْيَعْبُدُوا۟ رَبَّ هَـٰذَا ٱلْبَيْتِ",
    "r": "Falya‘budoo rabba hatha albayti"
   },
   {
    "t": "ٱلَّذِىٓ أَطْعَمَهُم مِّن جُوعٍ وَءَامَنَهُم مِّنْ خَوْفٍۭ",
    "r": "Allathee at‘amahum min joo‘in waamanahum min khawfin"
   }
  ]
 },
 {
  "n": 105,
  "name": "Al-Fil",
  "ar": "الفيل",
  "about": "Kisah tentera bergajah yang dikalahkan Allah dengan burung-burung Ababil.",
  "ayat": [
   {
    "t": "أَلَمْ تَرَ كَيْفَ فَعَلَ رَبُّكَ بِأَصْحَـٰبِ ٱلْفِيلِ",
    "r": "Alam tara kayfa fa‘ala rabbuka biashabi alfeeli"
   },
   {
    "t": "أَلَمْ يَجْعَلْ كَيْدَهُمْ فِى تَضْلِيلٍ",
    "r": "Alam yaj‘al kaydahum fee tadleelin"
   },
   {
    "t": "وَأَرْسَلَ عَلَيْهِمْ طَيْرًا أَبَابِيلَ",
    "r": "Waarsala ‘alayhim tayran ababeela"
   },
   {
    "t": "تَرْمِيهِم بِحِجَارَةٍ مِّن سِجِّيلٍ",
    "r": "Tarmeehim bihijaratin min sijjeelin"
   },
   {
    "t": "فَجَعَلَهُمْ كَعَصْفٍ مَّأْكُولٍۭ",
    "r": "Faja‘alahum ka‘asfin makoolin"
   }
  ]
 },
 {
  "n": 104,
  "name": "Al-Humazah",
  "ar": "الهمزة",
  "about": "Jangan suka mengumpat, mengejek dan terlalu sayangkan harta.",
  "ayat": [
   {
    "t": "وَيْلٌ لِّكُلِّ هُمَزَةٍ لُّمَزَةٍ",
    "r": "Waylun likulli humazatin lumazatin"
   },
   {
    "t": "ٱلَّذِى جَمَعَ مَالًا وَعَدَّدَهُۥ",
    "r": "Allathee jama‘a malan wa‘addadahu"
   },
   {
    "t": "يَحْسَبُ أَنَّ مَالَهُۥٓ أَخْلَدَهُۥ",
    "r": "Yahsabu anna malahu akhladahu"
   },
   {
    "t": "كَلَّا ۖ لَيُنۢبَذَنَّ فِى ٱلْحُطَمَةِ",
    "r": "Kalla layunbathanna fee alhutamati"
   },
   {
    "t": "وَمَآ أَدْرَىٰكَ مَا ٱلْحُطَمَةُ",
    "r": "Wama adraka ma alhutamatu"
   },
   {
    "t": "نَارُ ٱللَّهِ ٱلْمُوقَدَةُ",
    "r": "Naru Allahi almooqadatu"
   },
   {
    "t": "ٱلَّتِى تَطَّلِعُ عَلَى ٱلْأَفْـِٔدَةِ",
    "r": "Allatee tattali‘u ‘ala alafidati"
   },
   {
    "t": "إِنَّهَا عَلَيْهِم مُّؤْصَدَةٌ",
    "r": "lnnaha ‘alayhim musadatun"
   },
   {
    "t": "فِى عَمَدٍ مُّمَدَّدَةٍۭ",
    "r": "Fee ‘amadin mumaddadatin"
   }
  ]
 },
 {
  "n": 103,
  "name": "Al-'Asr",
  "ar": "العصر",
  "about": "Demi masa! Orang yang beruntung ialah yang beriman, berbuat baik dan saling menasihati.",
  "ayat": [
   {
    "t": "وَٱلْعَصْرِ",
    "r": "Waal‘asri"
   },
   {
    "t": "إِنَّ ٱلْإِنسَـٰنَ لَفِى خُسْرٍ",
    "r": "Inna alinsana lafee khusrin"
   },
   {
    "t": "إِلَّا ٱلَّذِينَ ءَامَنُوا۟ وَعَمِلُوا۟ ٱلصَّـٰلِحَـٰتِ وَتَوَاصَوْا۟ بِٱلْحَقِّ وَتَوَاصَوْا۟ بِٱلصَّبْرِ",
    "r": "Illa allatheena amanoo wa‘amiloo alssalihati watawasaw bialhaqqi watawasaw bialssabri"
   }
  ]
 },
 {
  "n": 102,
  "name": "At-Takathur",
  "ar": "التكاثر",
  "about": "Jangan sibuk bermegah-megah dengan harta sehingga lalai.",
  "ayat": [
   {
    "t": "أَلْهَىٰكُمُ ٱلتَّكَاثُرُ",
    "r": "Alhakumu alttakathuru"
   },
   {
    "t": "حَتَّىٰ زُرْتُمُ ٱلْمَقَابِرَ",
    "r": "Hatta zurtumu almaqabira"
   },
   {
    "t": "كَلَّا سَوْفَ تَعْلَمُونَ",
    "r": "Kalla sawfa ta‘lamoona"
   },
   {
    "t": "ثُمَّ كَلَّا سَوْفَ تَعْلَمُونَ",
    "r": "Thumma kalla sawfa ta‘lamoona"
   },
   {
    "t": "كَلَّا لَوْ تَعْلَمُونَ عِلْمَ ٱلْيَقِينِ",
    "r": "Kalla law ta‘lamoona ‘ilma alyaqeeni"
   },
   {
    "t": "لَتَرَوُنَّ ٱلْجَحِيمَ",
    "r": "Latarawunna aljaheema"
   },
   {
    "t": "ثُمَّ لَتَرَوُنَّهَا عَيْنَ ٱلْيَقِينِ",
    "r": "Thumma latarawunnaha ‘ayna alyaqeeni"
   },
   {
    "t": "ثُمَّ لَتُسْـَٔلُنَّ يَوْمَئِذٍ عَنِ ٱلنَّعِيمِ",
    "r": "Thumma latusalunna yawmaithin ‘ani alnna‘eemi"
   }
  ]
 },
 {
  "n": 101,
  "name": "Al-Qari'ah",
  "ar": "القارعة",
  "about": "Tentang hari kiamat. Orang yang banyak amal baiknya akan hidup senang.",
  "ayat": [
   {
    "t": "ٱلْقَارِعَةُ",
    "r": "Alqari‘atu"
   },
   {
    "t": "مَا ٱلْقَارِعَةُ",
    "r": "Ma alqari‘atu"
   },
   {
    "t": "وَمَآ أَدْرَىٰكَ مَا ٱلْقَارِعَةُ",
    "r": "Wama adraka ma alqari‘atu"
   },
   {
    "t": "يَوْمَ يَكُونُ ٱلنَّاسُ كَٱلْفَرَاشِ ٱلْمَبْثُوثِ",
    "r": "Yawma yakoonu alnnasu kaalfarashi almabthoothi"
   },
   {
    "t": "وَتَكُونُ ٱلْجِبَالُ كَٱلْعِهْنِ ٱلْمَنفُوشِ",
    "r": "Watakoonu aljibalu kaal‘ihni almanfooshi"
   },
   {
    "t": "فَأَمَّا مَن ثَقُلَتْ مَوَٰزِينُهُۥ",
    "r": "Faamma man thaqulat mawazeenuhu"
   },
   {
    "t": "فَهُوَ فِى عِيشَةٍ رَّاضِيَةٍ",
    "r": "Fahuwa fee ‘eeshatin radiyatin"
   },
   {
    "t": "وَأَمَّا مَنْ خَفَّتْ مَوَٰزِينُهُۥ",
    "r": "Waamma man khaffat mawazeenuhu"
   },
   {
    "t": "فَأُمُّهُۥ هَاوِيَةٌ",
    "r": "Faommuhu hawiyatun"
   },
   {
    "t": "وَمَآ أَدْرَىٰكَ مَا هِيَهْ",
    "r": "Wama adraka ma hiyah"
   },
   {
    "t": "نَارٌ حَامِيَةٌۢ",
    "r": "Narun hamiyatun"
   }
  ]
 }
];
