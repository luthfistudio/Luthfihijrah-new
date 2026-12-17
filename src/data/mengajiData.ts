export interface HijaiyahLetter {
  id: number;
  letter: string;
  name: string;
  latin: string;
  makhraj: string;
  fathahSound: string;
  kasrahSound: string;
  dhammahSound: string;
}

export const HIJAIYAH_LETTERS: HijaiyahLetter[] = [
  { id: 1, letter: 'ا', name: 'Alif', latin: 'A', makhraj: 'Rongga tenggorokan (Al-Jauf)', fathahSound: 'A', kasrahSound: 'I', dhammahSound: 'U' },
  { id: 2, letter: 'ب', name: 'Ba', latin: 'B', makhraj: 'Kedua bibir dirapatkan (Asy-Syafatain)', fathahSound: 'Ba', kasrahSound: 'Bi', dhammahSound: 'Bu' },
  { id: 3, letter: 'ت', name: 'Ta', latin: 'T', makhraj: 'Ujung lidah menyentuh pangkal gigi seri atas', fathahSound: 'Ta', kasrahSound: 'Ti', dhammahSound: 'Tu' },
  { id: 4, letter: 'ث', name: 'Tsa', latin: 'Ts', makhraj: 'Ujung lidah di antara ujung gigi seri atas', fathahSound: 'Tsa', kasrahSound: 'Tsi', dhammahSound: 'Tsu' },
  { id: 5, letter: 'ج', name: 'Jim', latin: 'J', makhraj: 'Tengah lidah menyentuh langit-langit atas', fathahSound: 'Ja', kasrahSound: 'Ji', dhammahSound: 'Ju' },
  { id: 6, letter: 'ح', name: 'Ha', latin: 'H', makhraj: 'Tengah tenggorokan (bersih tanpa serak)', fathahSound: 'Ha', kasrahSound: 'Hi', dhammahSound: 'Hu' },
  { id: 7, letter: 'خ', name: 'Kha', latin: 'Kh', makhraj: 'Tenggorokan atas (agak berdengkur halus)', fathahSound: 'Kha', kasrahSound: 'Khi', dhammahSound: 'Khu' },
  { id: 8, letter: 'د', name: 'Dal', latin: 'D', makhraj: 'Ujung lidah menyentuh pangkal gigi seri atas', fathahSound: 'Da', kasrahSound: 'Di', dhammahSound: 'Du' },
  { id: 9, letter: 'ذ', name: 'Dzal', latin: 'Dz', makhraj: 'Ujung lidah menempel ujung gigi seri atas', fathahSound: 'Dza', kasrahSound: 'Dzi', dhammahSound: 'Dzu' },
  { id: 10, letter: 'ر', name: 'Ra', latin: 'R', makhraj: 'Punggung ujung lidah menyentuh gusi atas', fathahSound: 'Ra', kasrahSound: 'Ri', dhammahSound: 'Ru' },
  { id: 11, letter: 'ز', name: 'Zai', latin: 'Z', makhraj: 'Ujung lidah dekat gigi seri bawah', fathahSound: 'Za', kasrahSound: 'Zi', dhammahSound: 'Zu' },
  { id: 12, letter: 'س', name: 'Sin', latin: 'S', makhraj: 'Ujung lidah di antara gigi seri atas & bawah', fathahSound: 'Sa', kasrahSound: 'Si', dhammahSound: 'Su' },
  { id: 13, letter: 'ش', name: 'Syin', latin: 'Sy', makhraj: 'Tengah lidah ke langit-langit atas menyebar', fathahSound: 'Sya', kasrahSound: 'Syi', dhammahSound: 'Syu' },
  { id: 14, letter: 'ص', name: 'Shad', latin: 'Sh', makhraj: 'Ujung lidah di gigi bawah dengan suara tebal', fathahSound: 'Sha', kasrahSound: 'Shi', dhammahSound: 'Shu' },
  { id: 15, letter: 'ض', name: 'Dhad', latin: 'Dh', makhraj: 'Sisi lidah menempel gigi geraham atas', fathahSound: 'Dha', kasrahSound: 'Dhi', dhammahSound: 'Dhu' },
  { id: 16, letter: 'ط', name: 'Tha', latin: 'Th', makhraj: 'Ujung lidah di pangkal gigi seri atas (tebal)', fathahSound: 'Tha', kasrahSound: 'Thi', dhammahSound: 'Thu' },
  { id: 17, letter: 'ظ', name: 'Zha', latin: 'Zh', makhraj: 'Ujung lidah di ujung gigi atas (tebal)', fathahSound: 'Zha', kasrahSound: 'Zhi', dhammahSound: 'Zhu' },
  { id: 18, letter: 'ع', name: 'Ain', latin: "'A", makhraj: 'Tengah tenggorokan ditekan lembut', fathahSound: "'A", kasrahSound: "'I", dhammahSound: "'U" },
  { id: 19, letter: 'غ', name: 'Ghain', latin: 'Gh', makhraj: 'Tenggorokan atas bagian luar', fathahSound: 'Gha', kasrahSound: 'Ghi', dhammahSound: 'Ghu' },
  { id: 20, letter: 'ف', name: 'Fa', latin: 'F', makhraj: 'Bibir bawah bagian dalam bertemu gigi seri atas', fathahSound: 'Fa', kasrahSound: 'Fi', dhammahSound: 'Fu' },
  { id: 21, letter: 'ق', name: 'Qaf', latin: 'Q', makhraj: 'Pangkal lidah menempel langit-langit lunak', fathahSound: 'Qa', kasrahSound: 'Qi', dhammahSound: 'Qu' },
  { id: 22, letter: 'ك', name: 'Kaf', latin: 'K', makhraj: 'Pangkal lidah sedikit lebih depan dari Qaf', fathahSound: 'Ka', kasrahSound: 'Ki', dhammahSound: 'Ku' },
  { id: 23, letter: 'ل', name: 'Lam', latin: 'L', makhraj: 'Ujung tepi lidah menyentuh gusi atas', fathahSound: 'La', kasrahSound: 'Li', dhammahSound: 'Lu' },
  { id: 24, letter: 'م', name: 'Mim', latin: 'M', makhraj: 'Kedua bibir dirapatkan disertai dengung ringan', fathahSound: 'Ma', kasrahSound: 'Mi', dhammahSound: 'Mu' },
  { id: 25, letter: 'ن', name: 'Nun', latin: 'N', makhraj: 'Ujung lidah menyentuh gusi gigi seri atas', fathahSound: 'Na', kasrahSound: 'Ni', dhammahSound: 'Nu' },
  { id: 26, letter: 'و', name: 'Wau', latin: 'W', makhraj: 'Kedua bibir dimonyongkan membentuk lingkaran', fathahSound: 'Wa', kasrahSound: 'Wi', dhammahSound: 'Wu' },
  { id: 27, letter: 'ه', name: 'Ha Besar', latin: 'H', makhraj: 'Pangkal tenggorokan (dada)', fathahSound: 'Ha', kasrahSound: 'Hi', dhammahSound: 'Hu' },
  { id: 28, letter: 'ء', name: 'Hamzah', latin: "'A", makhraj: 'Pangkal tenggorokan tegas', fathahSound: 'A', kasrahSound: 'I', dhammahSound: 'U' },
  { id: 29, letter: 'ي', name: 'Ya', latin: 'Y', makhraj: 'Tengah lidah ke arah langit-langit atas', fathahSound: 'Ya', kasrahSound: 'Yi', dhammahSound: 'Yu' },
];

export interface IqraLesson {
  jilid: number;
  title: string;
  subtitle: string;
  items: {
    arabic: string;
    latin: string;
    note: string;
  }[];
}

export const IQRA_LESSONS: IqraLesson[] = [
  {
    jilid: 1,
    title: 'Iqra Jilid 1 — Pengenalan Huruf & Harakat Fathah',
    subtitle: 'Membaca huruf hijaiyah tunggal berharakat Fathah secara pendek dan tegas.',
    items: [
      { arabic: 'بَ تَ ثَ', latin: 'Ba - Ta - Tsa', note: 'Baca pendek dan jelas tanpa dipanjangkan' },
      { arabic: 'جَ حَ خَ', latin: 'Ja - Ha - Kha', note: 'Bedakan Ha (tengah tenggorokan) dan Kha' },
      { arabic: 'دَ ذَ رَ', latin: 'Da - Dza - Ra', note: 'Ujung lidah lembut untuk Dzal' },
      { arabic: 'سَ شَ صَ', latin: 'Sa - Sya - Sha', note: 'Shad diucapkan lebih tebal' },
      { arabic: 'ضَ طَ ظَ', latin: 'Dha - Tha - Zha', note: 'Huruf isti’la dibaca tebal penuh' },
      { arabic: 'عَ غَ فَ', latin: "'A - Gha - Fa", note: "Ain keluar dari tengah tenggorokan" },
    ],
  },
  {
    jilid: 2,
    title: 'Iqra Jilid 2 — Huruf Bersambung & Mad Asli',
    subtitle: 'Mengenal perubahan bentuk huruf ketika disambung di awal, tengah, dan akhir.',
    items: [
      { arabic: 'كَتَبَ', latin: 'Ka-ta-ba', note: 'Tiga huruf bersambung pendek' },
      { arabic: 'ذَهَبَ', latin: 'Dza-ha-ba', note: 'Dzal tidak bisa disambung ke kiri' },
      { arabic: 'قَالَ', latin: 'Qaa-la', note: 'Alif sesudah Fathah dibaca panjang 2 harakat' },
      { arabic: 'سَمِعَ', latin: 'Sa-mi-a', note: 'Latihan kelancaran huruf sambung' },
      { arabic: 'عَمِلَ', latin: 'A-mi-la', note: 'Ain di awal kata berharakat fathah' },
      { arabic: 'كِتَابَ', latin: 'Ki-taa-ba', note: 'Taa dibaca panjang 2 ketukan' },
    ],
  },
  {
    jilid: 3,
    title: 'Iqra Jilid 3 — Kasrah, Dhammah & Mad Ya/Wau',
    subtitle: 'Memadukan harakat Fathah (a), Kasrah (i), dan Dhammah (u) secara seimbang.',
    items: [
      { arabic: 'بِسْمِ', latin: 'Bis-mi', note: 'Kasrah dibaca i dengan rahang turun' },
      { arabic: 'كُتُبٌ', latin: 'Ku-tu-bun', note: 'Dhammah dengan bibir membulat' },
      { arabic: 'عَلِيمٌ', latin: 'A-lii-mun', note: 'Ya sukun setelah kasrah panjang 2 harakat' },
      { arabic: 'غَفُورٌ', latin: 'Gha-fuu-run', note: 'Wau sukun setelah dhammah panjang 2 harakat' },
      { arabic: 'رَحِيمٌ', latin: 'Ra-hii-mun', note: 'Kombinasi Fathah, Kasrah, Mad Ya' },
      { arabic: 'يُؤْمِنُ', latin: 'Yu-mi-nu', note: 'Hamzah sukun ditekan singkat' },
    ],
  },
  {
    jilid: 4,
    title: 'Iqra Jilid 4 — Tanwin, Sukun & Qalqalah Dasar',
    subtitle: 'Mengenal bunyi an, in, un serta pantulan huruf Qalqalah saat sukun.',
    items: [
      { arabic: 'أَحَدٌ', latin: 'A-ha-dun', note: 'Dhammatain dibaca -un' },
      { arabic: 'مِنْ خَوْفٍ', latin: 'Min khau-fin', note: 'Nun sukun bertemu Kha dibaca jelas (Izhar)' },
      { arabic: 'أَبْتَرُ', latin: 'Ab-ta-ru', note: 'Ba sukun memantul ringan (Qalqalah)' },
      { arabic: 'يَدْخُلُ', latin: 'Yad-khu-lu', note: 'Dal sukun dipantulkan dengan jelas' },
      { arabic: 'شَيْئًا', latin: 'Syai-an', note: 'Fathatain diiringi alif' },
      { arabic: 'مُبِينٍ', latin: 'Mu-bii-nin', note: 'Kasratain di akhir kata' },
    ],
  },
  {
    jilid: 5,
    title: 'Iqra Jilid 5 — Tasydid, Alif Lam & Waqaf',
    subtitle: 'Penekanan huruf bertasydid, Alif Lam Syamsiyah/Qamariyah, dan cara berhenti.',
    items: [
      { arabic: 'إِيَّاكَ', latin: 'Iy-yaa-ka', note: 'Tasydid pada Ya ditahan sejenak' },
      { arabic: 'الشَّمْسُ', latin: 'Asy-syam-su', note: 'Alif Lam Syamsiyah melebur ke Syin' },
      { arabic: 'الْقَمَرُ', latin: 'Al-qa-ma-ru', note: 'Alif Lam Qamariyah dibaca jelas Al-' },
      { arabic: 'رَبِّ الْعَالَمِينَ', latin: 'Rab-bil ‘aa-la-miin', note: 'Waqaf di akhir ayat' },
      { arabic: 'الضَّالِّينَ', latin: 'Adh-dhaaaal-liin', note: 'Mad Lazim Mutsaqqal Kilmi 6 harakat' },
      { arabic: 'إِنَّ اللَّهَ', latin: 'In-nal-laa-ha', note: 'Ghunnah musyaddadah ditahan 2 harakat' },
    ],
  },
  {
    jilid: 6,
    title: 'Iqra Jilid 6 — Hukum Nun Sukun, Mim Sukun & Waqaf',
    subtitle: 'Penerapan lengkap tajwid sebelum masuk ke tilawah mushaf Al-Qur’an 30 Juz.',
    items: [
      { arabic: 'مَنْ يَقُولُ', latin: 'May-ya-quu-lu', note: 'Idgham Bighunnah: lebur + dengung 2 harakat' },
      { arabic: 'مِنْ رَبِّهِمْ', latin: 'Mir-rab-bi-him', note: 'Idgham Bilaghunnah: lebur tanpa dengung' },
      { arabic: 'مِنْ بَعْدِ', latin: 'Mim-ba’di', note: 'Iqlab: Nun sukun berubah menjadi bunyi Mim' },
      { arabic: 'أَنْفُسَهُمْ', latin: 'An-fu-sa-hum', note: 'Ikhfa Haqiqi: samar disertai dengung' },
      { arabic: 'لَهُمْ مَغْفِرَةٌ', latin: 'La-hum-magh-fi-rah', note: 'Idgham Mimi: Mim sukun bertemu Mim' },
      { arabic: 'قُلْ هُوَ اللَّهُ أَحَدٌ', latin: 'Qul hu-wal-laa-hu a-had', note: 'Qalqalah Kubra pada waqaf di akhir ayat' },
    ],
  },
];

export interface TajwidRule {
  id: string;
  category: 'Nun Sukun & Tanwin' | 'Mim Sukun' | 'Hukum Mad' | 'Qalqalah & Alif Lam';
  name: string;
  arabicTitle: string;
  letters: string;
  explanation: string;
  exampleArabic: string;
  exampleLatin: string;
}

export const TAJWID_RULES: TajwidRule[] = [
  {
    id: 'izhar-halqi',
    category: 'Nun Sukun & Tanwin',
    name: 'Izhar Halqi',
    arabicTitle: 'إظهار حلقي',
    letters: 'ء هـ ع ح غ خ',
    explanation: 'Nun sukun atau tanwin dibaca jelas dan terang tanpa dengung apabila bertemu salah satu dari 6 huruf tenggorokan.',
    exampleArabic: 'مَنْ خَافَ',
    exampleLatin: 'Man khaafa',
  },
  {
    id: 'idgham-bighunnah',
    category: 'Nun Sukun & Tanwin',
    name: 'Idgham Bighunnah',
    arabicTitle: 'إدغام بغنة',
    letters: 'ي ن م و',
    explanation: 'Nun sukun atau tanwin dileburkan ke huruf berikutnya disertai dengung (ghunnah) selama 2 harakat.',
    exampleArabic: 'مَنْ يَعْمَلْ',
    exampleLatin: 'May ya’mal',
  },
  {
    id: 'idgham-bilaghunnah',
    category: 'Nun Sukun & Tanwin',
    name: 'Idgham Bilaghunnah',
    arabicTitle: 'إدغام بلا غنة',
    letters: 'ل ر',
    explanation: 'Nun sukun atau tanwin dileburkan sempurna ke huruf Lam atau Ra tanpa dengung.',
    exampleArabic: 'مِنْ رَبِّكُمْ',
    exampleLatin: 'Mir rabbikum',
  },
  {
    id: 'iqlab',
    category: 'Nun Sukun & Tanwin',
    name: 'Iqlab',
    arabicTitle: 'إقلاب',
    letters: 'ب',
    explanation: 'Nun sukun atau tanwin bertukar menjadi bunyi huruf Mim ringan disertai dengung 2 harakat ketika bertemu Ba.',
    exampleArabic: 'مِنْ بَعْدِ',
    exampleLatin: 'Mim ba’di',
  },
  {
    id: 'ikhfa-haqiqi',
    category: 'Nun Sukun & Tanwin',
    name: 'Ikhfa Haqiqi',
    arabicTitle: 'إخفاء حقيقي',
    letters: 'ت ث ج د ذ ز س ش ص ض ط ظ ف ق ك',
    explanation: 'Nun sukun atau tanwin dibaca samar-samar antara Izhar dan Idgham disertai dengung 2 harakat.',
    exampleArabic: 'مِنْ شَرِّ',
    exampleLatin: 'Min syarri',
  },
  {
    id: 'ikhfa-syafawi',
    category: 'Mim Sukun',
    name: 'Ikhfa Syafawi',
    arabicTitle: 'إخفاء شفوي',
    letters: 'ب',
    explanation: 'Mim sukun dibaca samar di bibir disertai dengung 2 harakat saat bertemu huruf Ba.',
    exampleArabic: 'تَرْمِيهِمْ بِحِجَارَةٍ',
    exampleLatin: 'Tarmiihim bihijaarah',
  },
  {
    id: 'idgham-mimi',
    category: 'Mim Sukun',
    name: 'Idgham Mimi (Mutamatsilain)',
    arabicTitle: 'إدغام ميمي',
    letters: 'م',
    explanation: 'Mim sukun bertemu huruf Mim berharakat dilebur menjadi satu Mim bertasydid dengan dengung 2 harakat.',
    exampleArabic: 'لَهُمْ مَا يَشَاءُونَ',
    exampleLatin: 'Lahum maa yasyaa-uun',
  },
  {
    id: 'izhar-syafawi',
    category: 'Mim Sukun',
    name: 'Izhar Syafawi',
    arabicTitle: 'إظهار شفوي',
    letters: 'Semua huruf selain م dan ب',
    explanation: 'Mim sukun dibaca jelas dengan bibir terkatup rapat tanpa dengung panjang.',
    exampleArabic: 'أَنْعَمْتَ عَلَيْهِمْ',
    exampleLatin: 'An’amta ‘alaihim',
  },
  {
    id: 'mad-thabii',
    category: 'Hukum Mad',
    name: 'Mad Thabi’i (Mad Asli)',
    arabicTitle: 'مد طبيعي',
    letters: 'ا و ي',
    explanation: 'Bacaan panjang tepat 2 harakat (1 alif): Fathah diikuti Alif, Kasrah diikuti Ya sukun, Dhammah diikuti Wau sukun.',
    exampleArabic: 'نُوحِيهَا',
    exampleLatin: 'Nuu-hii-haa',
  },
  {
    id: 'mad-wajib',
    category: 'Hukum Mad',
    name: 'Mad Wajib Muttashil',
    arabicTitle: 'مد واجب متصل',
    letters: 'Mad + ء dalam satu kata',
    explanation: 'Mad Thabi’i bertemu Hamzah dalam satu kata yang sama, wajib dipanjangkan 4 hingga 5 harakat.',
    exampleArabic: 'إِذَا جَاءَ',
    exampleLatin: 'Idzaa jaaaa-a',
  },
  {
    id: 'mad-jaiz',
    category: 'Hukum Mad',
    name: 'Mad Jaiz Munfashil',
    arabicTitle: 'مد جائز منفصل',
    letters: 'Mad + ء di kata berikutnya',
    explanation: 'Mad Thabi’i bertemu Hamzah pada awal kata berikutnya, dibaca panjang 2, 4, atau 5 harakat.',
    exampleArabic: 'إِنَّا أَعْطَيْنَاكَ',
    exampleLatin: 'Innaaa a’thainaaka',
  },
  {
    id: 'qalqalah',
    category: 'Qalqalah & Alif Lam',
    name: 'Qalqalah (Sughra & Kubra)',
    arabicTitle: 'قلقلة',
    letters: 'ق ط ب ج د',
    explanation: 'Bunyi pantulan saat huruf Qalqalah berharakat sukun. Sughra di tengah kata (pantulan ringan), Kubra di akhir kalimat/waqaf (pantulan kuat).',
    exampleArabic: 'قُلْ هُوَ اللَّهُ أَحَدٌ',
    exampleLatin: 'Qul huwallahu ahad(e)',
  },
  {
    id: 'alif-lam',
    category: 'Qalqalah & Alif Lam',
    name: 'Alif Lam Qamariyah & Syamsiyah',
    arabicTitle: 'ال القمرية والشمسية',
    letters: '14 huruf Qamariyah / 14 Syamsiyah',
    explanation: 'Qamariyah: Lam dibaca jelas (الْحَمْدُ). Syamsiyah: Lam lebur ke huruf bertasydid berikutnya (الرَّحْمَنِ).',
    exampleArabic: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
    exampleLatin: 'Al-hamdu lillaahi rabbil ‘aalamiin',
  },
];
