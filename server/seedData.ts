import crypto from 'node:crypto';
import type { LibraryDatabase } from '../src/types/library.ts';
import type { SampleBookSpec } from './pdfGenerator.ts';

export function hashPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

export function verifyPassword(password: string, hash: string, salt: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const stored = Buffer.from(hash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

export const SAMPLE_PDF_SPECS: SampleBookSpec[] = [
  {
    filename: 'alquran-hadis-xi.pdf',
    title: "Al-Qur'an Hadis: Ilmu Tafsir & Ulumul Hadis",
    author: 'Ust. Ahmad Fauzi, S.Ag., M.Pd.I',
    subject: "Al-Qur'an Hadis",
    grade: 'XI IPA 1',
    semester: 'Ganjil',
    year: 2025,
    chapters: [
      {
        heading: "Pengantar Ulumul Qur'an dan Sejarah Kodifikasi",
        paragraphs: [
          "Ulumul Qur'an adalah ilmu-ilmu yang membahas berbagai aspek yang berkaitan dengan Al-Qur'an, mulai dari sejarah turunnya wahyu (Nuzulul Qur'an), sebab turunnya ayat (Asbabun Nuzul), hingga metode penafsiran yang muktabar.",
          "Kodifikasi Al-Qur'an dilakukan dalam tiga fase utama: pencatatan pada masa Rasulullah SAW, pengumpulan lembaran mushaf pada masa Khalifah Abu Bakar Ash-Shiddiq atas usulan Umar bin Khattab, dan penyatuan rasm mushaf pada masa Khalifah Utsman bin Affan.",
          "Pemahaman terhadap sejarah kodifikasi menumbuhkan keyakinan kuat terhadap keotentikan wahyu Allah SWT yang senantiasa terjaga sepanjang masa."
        ],
        keyPoints: [
          "Wahyu pertama turun di Gua Hira adalah QS. Al-'Alaq ayat 1-5.",
          "Zaid bin Tsabit memimpin tim penghimpunan mushaf pada masa Abu Bakar dan Utsman.",
          "Asbabun Nuzul membantu memahami konteks historis dan hukum suatu ayat."
        ]
      },
      {
        heading: 'Klasifikasi Hadis: Sahih, Hasan, dan Daif',
        paragraphs: [
          "Hadis merupakan sumber hukum Islam kedua setelah Al-Qur'an yang mencakup perkataan (qauliyah), perbuatan (fi'liyah), dan ketetapan (taqririyah) Nabi Muhammad SAW.",
          "Para ulama hadis menetapkan lima syarat utama Hadis Sahih: sanadnya bersambung (ittishal al-sanad), perawinya adil, perawinya dhabit (kuat hafalan), tidak terdapat syadz (kejanggalan), dan terbebas dari illat (cacat tersembunyi).",
          "Sementara Hadis Hasan memenuhi semua syarat Hadis Sahih kecuali tingkat kedhabitan perawinya sedikit lebih rendah, sedangkan Hadis Daif tidak memenuhi salah satu atau lebih syarat penerimaan hadis."
        ],
        keyPoints: [
          "Unsur utama hadis terdiri atas Sanad, Matan, dan Rawi.",
          "Imam Bukhari dan Imam Muslim menyusun kitab hadis paling sahih (Ash-Shahihain).",
          "Penelitian sanad dan matan (Takhrij Hadis) menjaga kemurnian ajaran Islam."
        ]
      },
      {
        heading: 'Birrul Walidain dan Etika Pergaulan Remaja',
        paragraphs: [
          "Dalam QS. Al-Isra ayat 23-24, Allah SWT menggandengkan perintah bertauhid dengan kewajiban berbuat baik kepada kedua orang tua (Birrul Walidain). Santri dan siswa madrasah wajib bertutur kata lembut serta mendoakan keduanya.",
          "Etika pergaulan dalam Islam dibangun atas dasar menjaga kehormatan diri (iffah), saling menasihati dalam kebenaran, serta menghindari ghibah dan prasangka buruk."
        ],
        keyPoints: [
          "Larangan mengucapkan kata 'ah' merupakan simbol penghormatan tertinggi kepada orang tua.",
          "Ridha Allah terletak pada ridha kedua orang tua (HR. Tirmidzi).",
          "Pergaulan sehat menumbuhkan semangat belajar dan akhlakul karimah."
        ]
      },
      {
        heading: 'Semangat Menuntut Ilmu dalam Perspektif Wahyu',
        paragraphs: [
          "Islam menempatkan orang-orang berilmu pada derajat yang mulia sebagaimana termaktub dalam QS. Al-Mujadilah ayat 11. Menuntut ilmu adalah kewajiban setiap Muslim dan Muslimah.",
          "Rasulullah SAW bersabda bahwa barang siapa menempuh jalan untuk mencari ilmu, maka Allah akan memudahkan baginya jalan menuju surga (HR. Muslim)."
        ],
        keyPoints: [
          "Ilmu harus diamalkan dan disertai adab kepada guru serta kitab.",
          "Literasi digital di madrasah merupakan wujud ikhtiar menuntut ilmu di era modern."
        ]
      }
    ]
  },
  {
    filename: 'fikih-muamalah-xi.pdf',
    title: 'Fikih Ibadah & Muamalah Kontemporer',
    author: 'Ust. Ahmad Fauzi, S.Ag., M.Pd.I',
    subject: 'Fikih',
    grade: 'XI Agama',
    semester: 'Ganjil',
    year: 2025,
    chapters: [
      {
        heading: 'Konsep Maqashid Syariah dalam Hukum Islam',
        paragraphs: [
          "Maqashid Syariah adalah tujuan-tujuan luhur yang dikehendaki syariat Islam demi kemaslahatan manusia di dunia dan akhirat. Imam Asy-Syathibi merumuskan lima pokok perlindungan (Al-Kulliyat Al-Khams).",
          "Kelima prinsip tersebut adalah menjaga agama (Hifzh ad-Din), menjaga jiwa (Hifzh an-Nafs), menjaga akal (Hifzh al-Aql), menjaga keturunan (Hifzh an-Nasl), dan menjaga harta (Hifzh al-Mal)."
        ],
        keyPoints: [
          "Tingkatan maslahat terbagi menjadi Dharuriyat, Hajiyat, dan Tahsiniyat.",
          "Setiap ketentuan fikih bertujuan menarik kemaslahatan dan menolak kemudaratan."
        ]
      },
      {
        heading: 'Zakat, Infak, Sedekah, dan Wakaf Produktif',
        paragraphs: [
          "Zakat adalah harta tertentu yang wajib dikeluarkan oleh seorang Muslim apabila telah mencapai nisab dan haulnya untuk diberikan kepada delapan golongan penerima (asnaf) sesuai QS. At-Taubah ayat 60.",
          "Wakaf produktif di era modern dapat dikelola untuk mendanai pendidikan madrasah, layanan kesehatan umat, serta pemberdayaan ekonomi mikro berbasis syariah."
        ],
        keyPoints: [
          "Zakat fitrah wajib ditunaikan sebelum pelaksanaan shalat Idul Fitri.",
          "Nisab zakat emas adalah 85 gram dengan kadar zakat 2,5 persen.",
          "Wakaf bersifat kekal pokok hartanya dan terus mengalir manfaatnya."
        ]
      },
      {
        heading: 'Prinsip Jual Beli dan Transaksi Ekonomi Digital',
        paragraphs: [
          "Hukum asal muamalah adalah mubah (boleh) selama tidak terdapat dalil yang mengharamkannya. Transaksi jual beli (Al-Bai') sah apabila memenuhi rukun: penjual, pembeli, objek transaksi yang halal, serta ijab dan kabul.",
          "Dalam transaksi e-commerce modern, prinsip kejujuran spesifikasi produk, kejelasan harga, serta larangan gharar (ketidakjelasan), maysir (judi), dan riba wajib dipenuhi."
        ],
        keyPoints: [
          "Akad Salam dan Istishna' menjadi landasan transaksi pemesanan daring.",
          "Khiyar memberi hak pilih bagi pembeli untuk membatalkan transaksi jika barang cacat."
        ]
      },
      {
        heading: 'Perbankan Syariah dan Akad Mudharabah',
        paragraphs: [
          "Lembaga keuangan syariah beroperasi dengan prinsip bagi hasil dan keadilan tanpa bunga (riba). Akad Mudharabah merupakan kerja sama antara pemilik modal (shahibul maal) dan pengelola usaha (mudharib).",
          "Selain Mudharabah, dikenal pula akad Musyarakah (kongsi modal bersama) dan Murabahah (jual beli dengan margin keuntungan yang disepakati transparan)."
        ],
        keyPoints: [
          "Keuntungan Mudharabah dibagi sesuai nisbah yang disepakati di awal akad.",
          "Transparansi akad melindungi hak semua pihak yang bermuamalah."
        ]
      }
    ]
  },
  {
    filename: 'akidah-akhlak-x.pdf',
    title: 'Akidah Akhlak: Penguatan Tauhid & Tasawuf Modern',
    author: 'Ust. Ahmad Fauzi, S.Ag., M.Pd.I',
    subject: 'Akidah Akhlak',
    grade: 'X IPA 1',
    semester: 'Ganjil',
    year: 2025,
    chapters: [
      {
        heading: 'Hakikat Akidah Islam dan Pilar Keimanan',
        paragraphs: [
          "Akidah secara bahasa berarti ikatan yang kokoh. Secara istilah, akidah Islam adalah keyakinan hati yang teguh tanpa keraguan terhadap rukun iman yang enam berdasarkan dalil naqli dan aqli.",
          "Akidah yang lurus melahirkan ketenangan jiwa, keberanian membela kebenaran, serta keikhlasan dalam menuntut ilmu dan beramal saleh."
        ],
        keyPoints: [
          "Dalil naqli bersumber dari Al-Qur'an dan Hadis sahih.",
          "Dalil aqli bersumber dari penalaran akal sehat terhadap ciptaan Allah."
        ]
      },
      {
        heading: 'Asmaul Husna dan Implementasinya dalam Kehidupan',
        paragraphs: [
          "Mengenal Allah melalui Asmaul Husna seperti Al-Karim (Maha Mulia), Al-Mu'min (Maha Pemberi Keamanan), Al-Wakil (Maha Mewakili), dan Al-Adl (Maha Adil) membentuk karakter pelajar madrasah yang berintegritas.",
          "Meneladani sifat Al-Adl mendorong siswa bersikap objektif, jujur saat ujian, serta tidak membeda-bedakan teman dalam pergaulan."
        ],
        keyPoints: [
          "Jumlah Asmaul Husna yang masyhur adalah 99 nama agung Allah SWT.",
          "Penghayatan Asmaul Husna tercermin dalam akhlak sehari-hari."
        ]
      },
      {
        heading: 'Menghindari Akhlak Tercela di Era Media Sosial',
        paragraphs: [
          "Penyakit hati seperti hasad (iri dengki), riya' (pamer amal), ujub (bangga diri), dan ghibah kini sering muncul dalam bentuk unggahan media sosial yang tidak bijak.",
          "Konsep tabayyun (verifikasi informasi) dalam QS. Al-Hujurat ayat 6 menjadi pedoman literasi digital agar siswa tidak menyebarkan berita bohong."
        ],
        keyPoints: [
          "Tabayyun wajib dilakukan sebelum membagikan informasi di ruang digital.",
          "Syukur dan qana'ah menjadi penawar utama sifat hasad."
        ]
      },
      {
        heading: 'Adab Pelajar terhadap Guru dan Ilmu Pengetahuan',
        paragraphs: [
          "Kitab Ta'limul Muta'allim karya Imam Az-Zarnuji menekankan bahwa keberkahan ilmu sangat dipengaruhi oleh kemuliaan adab seorang murid terhadap gurunya.",
          "Sikap tawadhu, menyimak pelajaran dengan sungguh-sungguh, serta menjaga kebersihan buku merupakan tradisi luhur pesantren dan madrasah."
        ],
        keyPoints: [
          "Adab didahulukan sebelum ilmu agar pengetahuan membawa manfaat luas.",
          "Doa guru menjadi kunci keberkahan perjalanan akademik siswa."
        ]
      }
    ]
  },
  {
    filename: 'ski-peradaban-islam-xi.pdf',
    title: 'Sejarah Kebudayaan Islam: Kejayaan Ilmu & Nusantara',
    author: 'Hendra Wijaya, M.Pd.',
    subject: 'Sejarah Kebudayaan Islam',
    grade: 'XI IPS 1',
    semester: 'Ganjil',
    year: 2025,
    chapters: [
      {
        heading: 'Dinasti Abbasiyah dan Bayt al-Hikmah Baghdad',
        paragraphs: [
          "Masa pemerintahan Dinasti Abbasiyah (750-1258 M), khususnya era Khalifah Harun ar-Rasyid dan Al-Ma'mun, dikenal sebagai Masa Keemasan Islam (Golden Age of Islam).",
          "Bayt al-Hikmah di Baghdad berfungsi sebagai perpustakaan agung, pusat penerjemahan karya filsafat dan sains, serta akademi riset lintas disiplin yang melahirkan banyak ilmuwan besar."
        ],
        keyPoints: [
          "Al-Khwarizmi merintis ilmu Aljabar dan konsep algoritma modern.",
          "Ibnu Sina menulis Al-Qanun fi al-Thibb yang menjadi rujukan kedokteran Eropa selama berabad-abad.",
          "Ibnu al-Haytham meletakkan dasar metode ilmiah eksperimental dan ilmu optik."
        ]
      },
      {
        heading: 'Peradaban Islam di Andalusia: Cordoba dan Granada',
        paragraphs: [
          "Di Semenanjung Iberia, Cordoba berkembang menjadi kota termaju di Eropa dengan ratusan perpustakaan, penerangan jalan, serta universitas yang terbuka bagi pelajar dari berbagai bangsa.",
          "Ilmuwan besar seperti Ibnu Rusyd, Al-Zahrawi (bapak ilmu bedah modern), dan Abbas bin Firnas menunjukkan harmoninya iman dan pengembangan ilmu pengetahuan."
        ],
        keyPoints: [
          "Perpustakaan Al-Hakam II di Cordoba mengoleksi ratusan ribu manuskrip.",
          "Warisan arsitektur Istana Alhambra di Granada mencerminkan keindahan geometri Islam."
        ]
      },
      {
        heading: 'Masuknya Islam ke Nusantara dan Peran Wali Songo',
        paragraphs: [
          "Islam masuk ke Nusantara secara damai melalui jalur perdagangan, pernikahan, pendidikan pesantren, serta dakwah kultural yang menghargai kearifan lokal.",
          "Wali Songo di Pulau Jawa—seperti Sunan Ampel, Sunan Kalijaga, Sunan Kudus, dan Sunan Gunung Jati—memanfaatkan seni, aksara, dan pesantren untuk menyebarkan ajaran Islam rahmatan lil 'alamin."
        ],
        keyPoints: [
          "Kerajaan Samudra Pasai di Aceh merupakan kesultanan Islam pertama di Nusantara.",
          "Pesantren menjadi benteng pendidikan, literasi kitab kuning, dan perjuangan kemerdekaan."
        ]
      },
      {
        heading: 'Peran Ulama dan Santri dalam Kemerdekaan Indonesia',
        paragraphs: [
          "Para ulama dan santri berperan aktif mempertahankan kemerdekaan Republik Indonesia, termasuk melalui Resolusi Jihad 22 Oktober 1945 yang digelorakan KH. Hasyim Asy'ari.",
          "Semangat cinta tanah air bagian dari iman (Hubbul Wathan Minal Iman) terus diwariskan di madrasah-madrasah seluruh Indonesia, termasuk MA Mafatihul Huda Cipari."
        ],
        keyPoints: [
          "Hari Santri Nasional diperingati setiap tanggal 22 Oktober.",
          "Generasi madrasah masa kini melanjutkan perjuangan melalui penguasaan sains dan teknologi."
        ]
      }
    ]
  },
  {
    filename: 'matematika-kalkulus-xi.pdf',
    title: 'Matematika Peminatan: Fungsi, Limit & Turunan',
    author: 'Siti Rahmawati, S.Pd., M.Si.',
    subject: 'Matematika',
    grade: 'XI IPA 1',
    semester: 'Ganjil',
    year: 2025,
    chapters: [
      {
        heading: 'Konsep Matriks dan Transformasi Geometri',
        paragraphs: [
          "Matriks adalah susunan bilangan berbentuk persegi panjang yang diatur menurut baris dan kolom. Operasi penjumlahan, pengurangan, perkalian matriks, dan determinan banyak diterapkan dalam grafika komputer dan analisis data.",
          "Transformasi geometri seperti translasi, refleksi, rotasi, dan dilatasi dapat dinyatakan secara ringkas menggunakan perkalian matriks 2x2 terhadap koordinat titik."
        ],
        keyPoints: [
          "Determinan matriks 2x2 [[a, b], [c, d]] adalah (a*d - b*c).",
          "Matriks memiliki invers apabila nilai determinannya tidak sama dengan nol."
        ]
      },
      {
        heading: 'Pengertian dan Sifat-Sifat Limit Fungsi Aljabar',
        paragraphs: [
          "Limit fungsi menggambarkan perilaku nilai f(x) ketika x mendekati suatu bilangan c dari arah kiri maupun kanan. Jika substitusi langsung menghasilkan bentuk tak tentu 0/0, kita menggunakan metode pemfaktoran atau perkalian sekawan.",
          "Pemahaman limit menjadi jembatan konseptual menuju kalkulus diferensial dan integral."
        ],
        keyPoints: [
          "Limit ada jika dan hanya jika limit kiri sama dengan limit kanan.",
          "Sifat linearitas memungkinkan penjumlahan dan perkalian konstanta dipisah dalam limit."
        ]
      },
      {
        heading: 'Turunan Fungsi (Diferensial) dan Aturan Rantai',
        paragraphs: [
          "Turunan pertama fungsi f(x) menyatakan laju perubahan sesaat serta kemiringan garis singgung kurva pada titik tertentu. Untuk fungsi pangkat f(x) = a * x^n, turunannya adalah f'(x) = a * n * x^(n-1).",
          "Aturan rantai digunakan untuk menurunkan fungsi komposisi f(g(x)) dengan mengalikan turunan fungsi luar terhadap fungsi dalam dengan turunan fungsi dalam."
        ],
        keyPoints: [
          "Gradien garis singgung kurva di x = a adalah m = f'(a).",
          "Fungsi naik terjadi ketika f'(x) > 0, dan fungsi turun ketika f'(x) < 0."
        ]
      },
      {
        heading: 'Aplikasi Turunan dalam Optimasi Nyata',
        paragraphs: [
          "Nilai stasioner dicapai ketika turunan pertama f'(x) = 0. Pengujian turunan kedua f''(x) menentukan apakah titik tersebut merupakan maksimum lokal atau minimum lokal.",
          "Penerapan optimasi digunakan untuk menghitung luas maksimum lahan, biaya produksi minimum, dan kecepatan sesaat benda bergerak."
        ],
        keyPoints: [
          "Jika f'(c) = 0 dan f''(c) < 0, maka x = c adalah titik maksimum lokal.",
          "Jika f'(c) = 0 dan f''(c) > 0, maka x = c adalah titik minimum lokal."
        ]
      }
    ]
  },
  {
    filename: 'bahasa-arab-x.pdf',
    title: 'Bahasa Arab Madrasah: Qawaid, Nahwu & Muhadatsah',
    author: 'Hendra Wijaya, M.Pd.',
    subject: 'Bahasa Arab',
    grade: 'X IPS 1',
    semester: 'Ganjil',
    year: 2025,
    chapters: [
      {
        heading: 'Pembagian Kata (Aqsamul Kalimah): Isim, Fiil, dan Huruf',
        paragraphs: [
          "Dalam tata bahasa Arab (Nahwu), setiap kata (kalimah) terbagi menjadi tiga jenis pokok: Isim (kata benda/sifat), Fi'il (kata kerja), dan Harf (kata depan/penghubung).",
          "Tanda-tanda Isim antara lain dapat menerima tanwin, diawali Alif Lam (Al-), serta dapat dimasuki huruf jar seperti fi, min, ila, dan 'ala."
        ],
        keyPoints: [
          "Fi'il terbagi menjadi Fi'il Madhi (lampau), Mudhari' (sedang/akan), dan Amr (perintah).",
          "Mengenali jenis kata mempermudah membaca teks Arab gundul dan memahami ayat Al-Qur'an."
        ]
      },
      {
        heading: 'Jumlah Ismiyah: Mubtada dan Khabar',
        paragraphs: [
          "Jumlah Ismiyah adalah kalimat sempurna yang diawali oleh Isim. Unsur utamanya terdiri dari Mubtada (subjek di awal kalimat) dan Khabar (predikat yang melengkapi makna).",
          "Hukum i'rab dasar bagi Mubtada dan Khabar adalah Marfu' (umumnya berharakat dhammah), serta harus selaras dalam jenis (mudzakkar/muannats) dan bilangan."
        ],
        keyPoints: [
          "Contoh: Al-Madrasatu Jamilatun (Madrasah itu indah).",
          "Mubtada umumnya berbentuk Isim Ma'rifat, sedangkan Khabar berbentuk Isim Nakirah."
        ]
      },
      {
        heading: 'Jumlah Filiyah: Fiil, Fail, dan Maful Bih',
        paragraphs: [
          "Jumlah Fi'liyah adalah kalimat yang dimulai dengan kata kerja (Fi'il), diikuti oleh pelaku (Fa'il) yang berstatus Marfu', dan objek (Maf'ul Bih) yang berstatus Manshub.",
          "Penguasaan pola kalimat ini sangat efektif untuk menyusun karangan pendek (Insya') dan percakapan sehari-hari."
        ],
        keyPoints: [
          "Contoh: Qara'a At-Thalibu Al-Kitaba (Siswa itu membaca buku).",
          "Fa'il selalu berada setelah Fi'il dalam struktur Jumlah Fi'liyah."
        ]
      },
      {
        heading: 'Muhadatsah Sehari-hari di Lingkungan Madrasah',
        paragraphs: [
          "Latihan percakapan (Muhadatsah) membiasakan siswa berkomunikasi aktif menggunakan kosakata seputar perpustakaan (Al-Maktabah), ruang kelas (Al-Fashl), dan aktivitas belajar.",
          "Pembiasaan salam, menyapa guru, dan meminjam buku dengan Bahasa Arab memperkuat ekosistem madrasah unggul."
        ],
        keyPoints: [
          "Kosakata penting: Al-Maktabah (Perpustakaan), Al-Kitab (Buku), Al-Qalam (Pena).",
          "Praktik rutin 10 menit sehari meningkatkan kelancaran berbicara."
        ]
      }
    ]
  },
  {
    filename: 'biologi-sel-genetika-xi.pdf',
    title: 'Biologi Sel, Jaringan Tumbuhan & Sistem Tubuh',
    author: 'Siti Rahmawati, S.Pd., M.Si.',
    subject: 'Biologi',
    grade: 'XI IPA 1',
    semester: 'Ganjil',
    year: 2025,
    chapters: [
      {
        heading: 'Struktur dan Fungsi Organel Sel Eukariotik',
        paragraphs: [
          "Sel adalah unit struktural dan fungsional terkecil penyusun makhluk hidup. Sel eukariotik memiliki membran inti sejati serta organel bermembran seperti mitokondria, retikulum endoplasma, badan Golgi, dan lisosom.",
          "Mitokondria berperan sebagai pusat respirasi seluler yang menghasilkan energi dalam bentuk ATP, sedangkan ribosom berfungsi menyintesis protein."
        ],
        keyPoints: [
          "Sel tumbuhan memiliki dinding sel selulosa, kloroplas, dan vakuola besar.",
          "Membran plasma bersifat selektif permeabel untuk mengatur transpor zat."
        ]
      },
      {
        heading: 'Transpor Membran: Difusi, Osmosis, dan Transpor Aktif',
        paragraphs: [
          "Difusi adalah perpindahan molekul dari konsentrasi tinggi ke rendah tanpa energi ATP. Osmosis adalah difusi air melewati membran semipermeabel dari larutan hipotonik ke hipertonik.",
          "Transpor aktif memerlukan energi ATP karena memindahkan molekul melawan gradien konsentrasi, seperti pompa ion Natrium-Kalium."
        ],
        keyPoints: [
          "Sel tumbuhan dalam larutan hipertonik mengalami plasmolisis.",
          "Endositosis dan eksositosis digunakan untuk mengangkut makromolekul."
        ]
      },
      {
        heading: 'Jaringan Meristem dan Pengangkut pada Tumbuhan',
        paragraphs: [
          "Jaringan meristem tersusun atas sel-sel yang aktif membelah sehingga menyebabkan pertumbuhan primer (memanjang) dan sekunder (membesar).",
          "Jaringan pengangkut terdiri atas Xilem yang mengangkut air dan mineral dari akar ke daun, serta Floem yang mengedarkan hasil fotosintesis ke seluruh tubuh tumbuhan."
        ],
        keyPoints: [
          "Stomata pada epidermis daun mengatur pertukaran gas CO2 dan O2.",
          "Kambium vaskuler membentuk xilem sekunder ke dalam dan floem sekunder ke luar."
        ]
      },
      {
        heading: 'Sistem Peredaran Darah Manusia',
        paragraphs: [
          "Sistem peredaran darah manusia bersifat tertutup dan ganda, terdiri atas jantung beruang empat, pembuluh arteri, vena, kapiler, serta komponen darah (eritrosit, leukosit, trombosit, plasma).",
          "Menjaga pola makan halal thayyib dan olahraga teratur merupakan bentuk syukur menjaga kesehatan organ jantung."
        ],
        keyPoints: [
          "Hemoglobin pada eritrosit mengikat oksigen dari paru-paru.",
          "Leukosit berperan utama dalam sistem pertahanan tubuh melawan patogen."
        ]
      }
    ]
  },
  {
    filename: 'fisika-mekanika-x.pdf',
    title: 'Fisika Dasar: Kinematika, Hukum Newton & Energi',
    author: 'Siti Rahmawati, S.Pd., M.Si.',
    subject: 'Fisika',
    grade: 'X IPA 1',
    semester: 'Ganjil',
    year: 2025,
    chapters: [
      {
        heading: 'Besaran, Satuan SI, dan Pengukuran Presisi',
        paragraphs: [
          "Fisika dibangun di atas pengukuran objektif terhadap fenomena alam. Sistem Internasional (SI) menetapkan tujuh besaran pokok meliputi panjang (meter), massa (kilogram), waktu (sekon), suhu (kelvin), kuat arus (ampere), intensitas cahaya (kandela), dan jumlah zat (mol).",
          "Alat ukur panjang presisi seperti jangka sorong (ketelitian 0,1 mm) dan mikrometer sekrup (ketelitian 0,01 mm) digunakan dalam praktikum laboratorium."
        ],
        keyPoints: [
          "Angka penting menunjukkan tingkat ketelitian suatu hasil pengukuran.",
          "Analisis dimensi memastikan kebenaran kesetaraan persamaan fisika."
        ]
      },
      {
        heading: 'Gerak Lurus Beraturan (GLB) dan Berubah Beraturan (GLBB)',
        paragraphs: [
          "Pada GLB, benda bergerak dengan kecepatan tetap sehingga percepatannya nol (s = v * t). Pada GLBB, benda mengalami percepatan konstan seperti gerak jatuh bebas akibat gravitasi bumi.",
          "Tiga persamaan pokok GLBB adalah v_t = v_0 + a*t, s = v_0*t + 1/2*a*t^2, dan v_t^2 = v_0^2 + 2*a*s."
        ],
        keyPoints: [
          "Luas daerah di bawah grafik kecepatan terhadap waktu (v-t) menyatakan perpindahan.",
          "Percepatan gravitasi standar di permukaan bumi sekitar 9,8 m/s^2."
        ]
      },
      {
        heading: 'Tiga Hukum Gerak Newton dan Gaya Gesek',
        paragraphs: [
          "Hukum I Newton menjelaskan sifat kelembaman benda (Sigma F = 0). Hukum II Newton menyatakan percepatan sebanding dengan resultan gaya dan berbanding terbalik dengan massa (Sigma F = m * a).",
          "Hukum III Newton menjelaskan pasangan gaya aksi dan reaksi yang sama besar namun berlawanan arah pada dua benda berbeda."
        ],
        keyPoints: [
          "Gaya berat W = m * g selalu mengarah ke pusat bumi.",
          "Gaya gesek statis menahan benda agar tetap diam hingga batas maksimumnya terlampaui."
        ]
      },
      {
        heading: 'Usaha, Energi Mekanik, dan Hukum Kekekalan Energi',
        paragraphs: [
          "Usaha dilakukan apabila gaya menyebabkan perpindahan searah komponen gaya (W = F * s * cos theta). Energi mekanik merupakan penjumlahan energi kinetik (1/2 m v^2) dan energi potensial (m g h).",
          "Apabila hanya gaya konservatif yang bekerja, maka energi mekanik total sistem selalu kekal."
        ],
        keyPoints: [
          "Satuan SI untuk usaha dan energi adalah Joule (J).",
          "Daya adalah laju melakukan usaha per satuan waktu (P = W / t) dalam Watt."
        ]
      }
    ]
  },
  {
    filename: 'bahasa-indonesia-xii.pdf',
    title: 'Bahasa Indonesia: Literasi Ilmiah & Sastra Kritis',
    author: 'Hendra Wijaya, M.Pd.',
    subject: 'Bahasa Indonesia',
    grade: 'XII IPA 1',
    semester: 'Ganjil',
    year: 2025,
    chapters: [
      {
        heading: 'Menulis Karya Ilmiah dan Artikel Akademik',
        paragraphs: [
          "Karya tulis ilmiah menyajikan gagasan berbasis data, fakta, dan metode penelitian yang sistematis serta objektif. Struktur utamanya meliputi judul, abstrak, pendahuluan, tinjauan pustaka, metodologi, hasil pembahasan, simpulan, dan daftar pustaka.",
          "Penggunaan ragam bahasa baku sesuai EYD Edisi V serta pengutipan sumber secara etis mencegah plagiarisme di lingkungan madrasah."
        ],
        keyPoints: [
          "Kalimat efektif harus lugas, hemat kata, logis, dan tidak ambigu.",
          "Daftar pustaka disusun alfabetis sesuai gaya sitasi yang konsisten."
        ]
      },
      {
        heading: 'Teks Editorial dan Analisis Opini Publik',
        paragraphs: [
          "Teks editorial memuat pandangan redaksi terhadap isu aktual yang penting bagi masyarakat. Pembaca kritis mampu membedakan antara fakta objektif yang terverifikasi dengan opini argumentatif.",
          "Struktur teks editorial meliputi pengenalan isu (tesis), penyampaian argumen pendukung berbasis data, dan penegasan ulang disertai rekomendasi."
        ],
        keyPoints: [
          "Fakta menjawab pertanyaan apa, siapa, kapan, di mana secara terukur.",
          "Opini sering ditandai kata modalitas seperti sebaiknya, seharusnya, atau menurut."
        ]
      },
      {
        heading: 'Apresiasi Novel, Cerpen, dan Nilai Kebangsaan',
        paragraphs: [
          "Karya sastra mengandung unsur intrinsik (tema, alur, tokoh, latar, sudut pandang, amanat) serta unsur ekstrinsik seperti nilai religius, moral, sosial, dan budaya.",
          "Membaca sastra Indonesia memperkaya empati, kepekaan bahasa, serta wawasan sejarah bangsa."
        ],
        keyPoints: [
          "Konflik dalam alur membangun dinamika perkembangan karakter tokoh.",
          "Resensi buku membantu pembaca menimbang keunggulan dan isi karya secara objektif."
        ]
      },
      {
        heading: 'Surat Lamaran Kerja dan Komunikasi Profesional',
        paragraphs: [
          "Siswa kelas XII perlu menguasai penyusunan surat resmi dan surat lamaran pekerjaan yang sopan, terstruktur, dan jelas dalam menyampaikan kualifikasi diri.",
          "Bagian penting surat meliputi tempat tanggal, lampiran, alamat tujuan, salam pembuka, alinea isi, daftar lampiran, dan tanda tangan."
        ],
        keyPoints: [
          "Gunakan bahasa formal, santun, dan bebas kesalahan ketik.",
          "Sertakan daftar riwayat hidup (CV) yang ringkas dan relevan."
        ]
      }
    ]
  },
  {
    filename: 'bahasa-inggris-xii.pdf',
    title: 'Bahasa Inggris Akademik: Reading & Analytical Exposition',
    author: 'Hendra Wijaya, M.Pd.',
    subject: 'Bahasa Inggris',
    grade: 'XII IPS 1',
    semester: 'Ganjil',
    year: 2025,
    chapters: [
      {
        heading: 'Strategi Membaca Cepat: Skimming dan Scanning',
        paragraphs: [
          "Skimming adalah teknik membaca cepat untuk menangkap gagasan utama (main idea) sebuah teks akademik dalam bahasa Inggris dengan memperhatikan judul, kalimat topik paragraf, dan kesimpulan.",
          "Scanning dilakukan untuk menemukan informasi spesifik seperti angka, tahun, nama tokoh, atau istilah kunci tanpa membaca seluruh teks kata demi kata."
        ],
        keyPoints: [
          "Main idea sering terletak pada kalimat pertama (deduktif) atau terakhir (induktif) paragraf.",
          "Context clues membantu menebak arti kosakata baru dari kalimat di sekitarnya."
        ]
      },
      {
        heading: 'Analytical Exposition Text untuk Esai Akademik',
        paragraphs: [
          "Analytical Exposition adalah jenis teks argumentatif yang bertujuan meyakinkan pembaca bahwa suatu topik penting untuk diperhatikan. Strukturnya terdiri atas Thesis, Arguments, dan Reiteration.",
          "Ciri kebahasaan utamanya meliputi Simple Present Tense, kata hubung kausal (therefore, because, consequently), serta internal conjunctions (firstly, furthermore, in addition)."
        ],
        keyPoints: [
          "Thesis memperkenalkan posisi penulis terhadap suatu isu.",
          "Setiap argumen sebaiknya didukung fakta, contoh konkret, atau data statistik."
        ]
      },
      {
        heading: 'Passive Voice dan Conditional Sentences',
        paragraphs: [
          "Kalimat pasif (Passive Voice) menggunakan pola to be + Past Participle (V3) untuk menekankan objek atau hasil tindakan, sangat umum digunakan dalam laporan sains dan berita.",
          "Conditional Sentences (Type 0, 1, 2, dan 3) menyatakan hubungan sebab-akibat yang nyata, pengandaian masa kini, hingga penyesalan atas kejadian masa lampau."
        ],
        keyPoints: [
          "Contoh Passive: Digital books are accessed by students every day.",
          "Type 1: If you study consistently, you will achieve great results."
        ]
      },
      {
        heading: 'Academic Presentation and Global Islamic Literacy',
        paragraphs: [
          "Kemampuan presentasi berbahasa Inggris membuka peluang beasiswa internasional dan kolaborasi ilmiah bagi lulusan MA Mafatihul Huda Cipari.",
          "Susunlah presentasi yang jelas: Opening Greeting, Signposting, Core Slides with Key Visuals, dan Q&A Session yang percaya diri."
        ],
        keyPoints: [
          "Gunakan ungkapan transisi seperti 'Moving on to the next point' agar alur mudah diikuti.",
          "Latihan pelafalan dan kontak mata meningkatkan kualitas penyampaian."
        ]
      }
    ]
  }
];

export function createInitialDatabase(): LibraryDatabase {
  const now = new Date().toISOString();
  const demoPass = hashPassword('madrasah2026');

  // If INITIAL_ADMIN_PASSWORD env var is configured, hash it on the server; otherwise admin is unclaimed until setup form or Google Sign-In
  const envAdminPass = process.env.INITIAL_ADMIN_PASSWORD?.trim();
  const adminCreds = envAdminPass ? hashPassword(envAdminPass) : null;

  const users: LibraryDatabase['users'] = [
    {
      id: 'usr-admin-1',
      username: 'admin.mafatihulhuda',
      email: 'admin@mafatihulhuda.sch.id',
      fullName: 'H. Faisol Jati Waluyo, M.Pd.',
      role: 'admin',
      isActive: true,
      avatarColor: '#047857',
      phone: '0812-2601-4400',
      createdAt: '2026-07-01T07:00:00.000Z',
      lastLoginAt: now,
      ...(adminCreds ? { passwordHash: adminCreds.hash, passwordSalt: adminCreds.salt } : {}),
    },
    // 3 Guru
    {
      id: 'usr-guru-1',
      username: 'ust.ahmad',
      email: 'ust.ahmad@mafatihulhuda.sch.id',
      fullName: 'Ust. Ahmad Fauzi, S.Ag., M.Pd.I',
      role: 'guru',
      isActive: true,
      avatarColor: '#065F46',
      phone: '0813-2702-1101',
      createdAt: '2026-07-02T07:00:00.000Z',
      lastLoginAt: '2026-11-29T08:15:00.000Z',
      passwordHash: demoPass.hash,
      passwordSalt: demoPass.salt,
    },
    {
      id: 'usr-guru-2',
      username: 'ibu.siti',
      email: 'ibu.siti@mafatihulhuda.sch.id',
      fullName: 'Siti Rahmawati, S.Pd., M.Si.',
      role: 'guru',
      isActive: true,
      avatarColor: '#0F766E',
      phone: '0813-2702-1102',
      createdAt: '2026-07-02T07:05:00.000Z',
      lastLoginAt: '2026-11-30T07:45:00.000Z',
      passwordHash: demoPass.hash,
      passwordSalt: demoPass.salt,
    },
    {
      id: 'usr-guru-3',
      username: 'pak.hendra',
      email: 'pak.hendra@mafatihulhuda.sch.id',
      fullName: 'Hendra Wijaya, M.Pd.',
      role: 'guru',
      isActive: true,
      avatarColor: '#B45309',
      phone: '0813-2702-1103',
      createdAt: '2026-07-02T07:10:00.000Z',
      lastLoginAt: '2026-11-28T13:20:00.000Z',
      passwordHash: demoPass.hash,
      passwordSalt: demoPass.salt,
    },
    // 10 Siswa
    {
      id: 'usr-siswa-1',
      username: 'aisyah.hidayah',
      email: 'aisyah.hidayah@siswa.mafatihulhuda.sch.id',
      fullName: 'Aisyah Nurul Hidayah',
      role: 'siswa',
      isActive: true,
      avatarColor: '#059669',
      phone: '0856-4700-0101',
      createdAt: '2026-07-10T07:00:00.000Z',
      lastLoginAt: '2026-11-30T09:10:00.000Z',
      passwordHash: demoPass.hash,
      passwordSalt: demoPass.salt,
    },
    {
      id: 'usr-siswa-2',
      username: 'rizki.pratama',
      email: 'rizki.pratama@siswa.mafatihulhuda.sch.id',
      fullName: 'Muhammad Rizki Pratama',
      role: 'siswa',
      isActive: true,
      avatarColor: '#047857',
      phone: '0856-4700-0102',
      createdAt: '2026-07-10T07:05:00.000Z',
      lastLoginAt: '2026-11-29T16:40:00.000Z',
      passwordHash: demoPass.hash,
      passwordSalt: demoPass.salt,
    },
    {
      id: 'usr-siswa-3',
      username: 'fatimah.azzahra',
      email: 'fatimah.azzahra@siswa.mafatihulhuda.sch.id',
      fullName: 'Fatimah Az-Zahra',
      role: 'siswa',
      isActive: true,
      avatarColor: '#0D9488',
      createdAt: '2026-07-10T07:10:00.000Z',
      lastLoginAt: '2026-11-30T08:00:00.000Z',
      passwordHash: demoPass.hash,
      passwordSalt: demoPass.salt,
    },
    {
      id: 'usr-siswa-4',
      username: 'zaki.mubarok',
      email: 'zaki.mubarok@siswa.mafatihulhuda.sch.id',
      fullName: 'Ahmad Zaki Mubarok',
      role: 'siswa',
      isActive: true,
      avatarColor: '#15803D',
      createdAt: '2026-07-10T07:15:00.000Z',
      lastLoginAt: '2026-11-28T19:15:00.000Z',
      passwordHash: demoPass.hash,
      passwordSalt: demoPass.salt,
    },
    {
      id: 'usr-siswa-5',
      username: 'nabila.safitri',
      email: 'nabila.safitri@siswa.mafatihulhuda.sch.id',
      fullName: 'Nabila Putri Safitri',
      role: 'siswa',
      isActive: true,
      avatarColor: '#B45309',
      createdAt: '2026-07-10T07:20:00.000Z',
      lastLoginAt: '2026-11-29T14:00:00.000Z',
      passwordHash: demoPass.hash,
      passwordSalt: demoPass.salt,
    },
    {
      id: 'usr-siswa-6',
      username: 'farhan.yusuf',
      email: 'farhan.yusuf@siswa.mafatihulhuda.sch.id',
      fullName: 'Farhan Maulana Yusuf',
      role: 'siswa',
      isActive: true,
      avatarColor: '#047857',
      createdAt: '2026-07-10T07:25:00.000Z',
      lastLoginAt: '2026-11-27T11:30:00.000Z',
      passwordHash: demoPass.hash,
      passwordSalt: demoPass.salt,
    },
    {
      id: 'usr-siswa-7',
      username: 'zahra.khairunnisa',
      email: 'zahra.khairunnisa@siswa.mafatihulhuda.sch.id',
      fullName: 'Zahra Khairunnisa',
      role: 'siswa',
      isActive: true,
      avatarColor: '#0F766E',
      createdAt: '2026-07-10T07:30:00.000Z',
      lastLoginAt: '2026-11-30T06:50:00.000Z',
      passwordHash: demoPass.hash,
      passwordSalt: demoPass.salt,
    },
    {
      id: 'usr-siswa-8',
      username: 'luthfi.hakim',
      email: 'luthfi.hakim@siswa.mafatihulhuda.sch.id',
      fullName: 'Luthfi Hakim Ramadhan',
      role: 'siswa',
      isActive: true,
      avatarColor: '#1D4ED8',
      createdAt: '2026-07-10T07:35:00.000Z',
      lastLoginAt: '2026-11-26T20:10:00.000Z',
      passwordHash: demoPass.hash,
      passwordSalt: demoPass.salt,
    },
    {
      id: 'usr-siswa-9',
      username: 'salma.rahmah',
      email: 'salma.rahmah@siswa.mafatihulhuda.sch.id',
      fullName: 'Salma Aulia Rahmah',
      role: 'siswa',
      isActive: true,
      avatarColor: '#059669',
      createdAt: '2026-07-10T07:40:00.000Z',
      lastLoginAt: '2026-11-29T18:20:00.000Z',
      passwordHash: demoPass.hash,
      passwordSalt: demoPass.salt,
    },
    {
      id: 'usr-siswa-10',
      username: 'raihan.alfaruq',
      email: 'raihan.alfaruq@siswa.mafatihulhuda.sch.id',
      fullName: 'Raihan Al-Faruq',
      role: 'siswa',
      isActive: true,
      avatarColor: '#065F46',
      createdAt: '2026-07-10T07:45:00.000Z',
      lastLoginAt: '2026-11-28T09:45:00.000Z',
      passwordHash: demoPass.hash,
      passwordSalt: demoPass.salt,
    },
  ];

  const classes: LibraryDatabase['classes'] = [
    { id: 'cls-x-ipa-1', name: 'X IPA 1', gradeLevel: 'X', major: 'IPA', academicYear: '2026/2027', homeroomTeacher: 'Siti Rahmawati, S.Pd., M.Si.' },
    { id: 'cls-x-ips-1', name: 'X IPS 1', gradeLevel: 'X', major: 'IPS', academicYear: '2026/2027', homeroomTeacher: 'Hendra Wijaya, M.Pd.' },
    { id: 'cls-xi-ipa-1', name: 'XI IPA 1', gradeLevel: 'XI', major: 'IPA', academicYear: '2026/2027', homeroomTeacher: 'Ust. Ahmad Fauzi, S.Ag., M.Pd.I' },
    { id: 'cls-xi-ips-1', name: 'XI IPS 1', gradeLevel: 'XI', major: 'IPS', academicYear: '2026/2027', homeroomTeacher: 'Hendra Wijaya, M.Pd.' },
    { id: 'cls-xi-agama', name: 'XI Agama', gradeLevel: 'XI', major: 'Keagamaan', academicYear: '2026/2027', homeroomTeacher: 'Ust. Ahmad Fauzi, S.Ag., M.Pd.I' },
    { id: 'cls-xii-ipa-1', name: 'XII IPA 1', gradeLevel: 'XII', major: 'IPA', academicYear: '2026/2027', homeroomTeacher: 'Siti Rahmawati, S.Pd., M.Si.' },
    { id: 'cls-xii-ips-1', name: 'XII IPS 1', gradeLevel: 'XII', major: 'IPS', academicYear: '2026/2027', homeroomTeacher: 'Hendra Wijaya, M.Pd.' },
  ];

  const subjects: LibraryDatabase['subjects'] = [
    { id: 'sub-qh', code: 'PAI-01', name: "Al-Qur'an Hadis", group: 'PAI & Bahasa Arab', description: "Kajian ilmu Al-Qur'an, tafsir tematik, dan ilmu hadis." },
    { id: 'sub-fikih', code: 'PAI-02', name: 'Fikih', group: 'PAI & Bahasa Arab', description: 'Hukum ibadah, muamalah kontemporer, dan ushul fikih.' },
    { id: 'sub-akidah', code: 'PAI-03', name: 'Akidah Akhlak', group: 'PAI & Bahasa Arab', description: 'Penguatan tauhid, tasawuf, dan adab pelajar Muslim.' },
    { id: 'sub-ski', code: 'PAI-04', name: 'Sejarah Kebudayaan Islam', group: 'PAI & Bahasa Arab', description: 'Peradaban Islam klasik, masa keemasan ilmu, hingga Islam Nusantara.' },
    { id: 'sub-arab', code: 'BHS-01', name: 'Bahasa Arab', group: 'PAI & Bahasa Arab', description: 'Qawaid, nahwu sharaf, qiraah, dan muhadatsah madrasah.' },
    { id: 'sub-mtk', code: 'MIPA-01', name: 'Matematika', group: 'MIPA', description: 'Matriks, limit fungsi, kalkulus diferensial, dan pemecahan masalah.' },
    { id: 'sub-bio', code: 'MIPA-02', name: 'Biologi', group: 'MIPA', description: 'Biologi sel, jaringan tumbuhan, dan fisiologi sistem organ.' },
    { id: 'sub-fis', code: 'MIPA-03', name: 'Fisika', group: 'MIPA', description: 'Pengukuran, kinematika gerak, dinamika Newton, dan energi.' },
    { id: 'sub-bindo', code: 'BHS-02', name: 'Bahasa Indonesia', group: 'Bahasa & Literasi', description: 'Karya ilmiah, teks editorial, dan apresiasi sastra Indonesia.' },
    { id: 'sub-bing', code: 'BHS-03', name: 'Bahasa Inggris', group: 'Bahasa & Literasi', description: 'Academic reading, analytical exposition, dan komunikasi global.' },
  ];

  const ebook_categories: LibraryDatabase['ebook_categories'] = [
    { id: 'cat-pai', name: 'Pendidikan Agama Islam', slug: 'pendidikan-agama-islam', description: 'Buku teks dan kitab kajian keislaman Madrasah Aliyah.' },
    { id: 'cat-sains', name: 'Sains & Matematika', slug: 'sains-matematika', description: 'Modul MIPA berbasis eksperimen dan pemecahan masalah.' },
    { id: 'cat-bahasa', name: 'Bahasa & Sastra', slug: 'bahasa-sastra', description: 'Penguasaan Bahasa Arab, Indonesia, dan Inggris akademik.' },
    { id: 'cat-sejarah', name: 'Sejarah & Peradaban', slug: 'sejarah-peradaban', description: 'Kajian historis peradaban Islam dan kebangsaan.' },
    { id: 'cat-modul', name: 'Modul Persiapan Ujian', slug: 'modul-persiapan-ujian', description: 'Ringkasan materi dan latihan evaluasi akhir semester.' },
    { id: 'cat-pesantren', name: 'Literasi Pesantren', slug: 'literasi-pesantren', description: 'Khazanah kitab kuning dan pembentukan akhlakul karimah.' },
  ];

  const student_profiles: LibraryDatabase['student_profiles'] = [
    { userId: 'usr-siswa-1', nisn: '0084512901', classId: 'cls-xi-ipa-1', weeklyTargetPages: 25, points: 320, streakDays: 6 },
    { userId: 'usr-siswa-2', nisn: '0084512902', classId: 'cls-xi-ipa-1', weeklyTargetPages: 20, points: 275, streakDays: 5 },
    { userId: 'usr-siswa-3', nisn: '0084512903', classId: 'cls-xi-agama', weeklyTargetPages: 30, points: 360, streakDays: 7 },
    { userId: 'usr-siswa-4', nisn: '0084512904', classId: 'cls-x-ipa-1', weeklyTargetPages: 20, points: 195, streakDays: 3 },
    { userId: 'usr-siswa-5', nisn: '0084512905', classId: 'cls-xi-ips-1', weeklyTargetPages: 20, points: 240, streakDays: 4 },
    { userId: 'usr-siswa-6', nisn: '0084512906', classId: 'cls-xii-ipa-1', weeklyTargetPages: 25, points: 210, streakDays: 3 },
    { userId: 'usr-siswa-7', nisn: '0084512907', classId: 'cls-x-ips-1', weeklyTargetPages: 20, points: 290, streakDays: 5 },
    { userId: 'usr-siswa-8', nisn: '0084512908', classId: 'cls-xii-ips-1', weeklyTargetPages: 18, points: 165, streakDays: 2 },
    { userId: 'usr-siswa-9', nisn: '0084512909', classId: 'cls-xi-agama', weeklyTargetPages: 25, points: 310, streakDays: 6 },
    { userId: 'usr-siswa-10', nisn: '0084512910', classId: 'cls-x-ipa-1', weeklyTargetPages: 20, points: 180, streakDays: 3 },
  ];

  const teacher_profiles: LibraryDatabase['teacher_profiles'] = [
    {
      userId: 'usr-guru-1',
      nip: '197904122005011004',
      subjectIds: ['sub-qh', 'sub-fikih', 'sub-akidah'],
      classIds: ['cls-x-ipa-1', 'cls-xi-ipa-1', 'cls-xi-agama'],
      canUploadEbook: true,
      canCreateQuiz: true,
      canSendAnnouncement: true,
    },
    {
      userId: 'usr-guru-2',
      nip: '198408232009022007',
      subjectIds: ['sub-mtk', 'sub-bio', 'sub-fis'],
      classIds: ['cls-x-ipa-1', 'cls-xi-ipa-1', 'cls-xii-ipa-1'],
      canUploadEbook: true,
      canCreateQuiz: true,
      canSendAnnouncement: true,
    },
    {
      userId: 'usr-guru-3',
      nip: '198211052008011009',
      subjectIds: ['sub-ski', 'sub-arab', 'sub-bindo', 'sub-bing'],
      classIds: ['cls-x-ips-1', 'cls-xi-ips-1', 'cls-xii-ips-1'],
      canUploadEbook: true,
      canCreateQuiz: true,
      canSendAnnouncement: true,
    },
  ];

  const bookMeta: {
    id: string;
    subjectId: string;
    categoryId: string;
    classId: string;
    coverUrl: string;
    coverAccent: string;
    uploadedBy: string;
    status: 'approved' | 'pending';
    readCount: number;
    description: string;
  }[] = [
    {
      id: 'ebk-1',
      subjectId: 'sub-qh',
      categoryId: 'cat-pai',
      classId: 'cls-xi-ipa-1',
      coverUrl: '/src/assets/images/cover_alquran_hadis_1796098027180.jpg',
      coverAccent: '#047857',
      uploadedBy: 'usr-guru-1',
      status: 'approved',
      readCount: 148,
      description: "Modul lengkap Al-Qur'an Hadis membahas Ulumul Qur'an, sejarah kodifikasi mushaf, klasifikasi hadis sahih-hasan-daif, serta implementasi Birrul Walidain dan semangat literasi dalam Islam.",
    },
    {
      id: 'ebk-2',
      subjectId: 'sub-fikih',
      categoryId: 'cat-pai',
      classId: 'cls-xi-agama',
      coverUrl: '/src/assets/images/cover_fikih_ibadah_1796098027390.jpg',
      coverAccent: '#065F46',
      uploadedBy: 'usr-guru-1',
      status: 'approved',
      readCount: 132,
      description: 'Kajian fikih ibadah dan muamalah modern meliputi Maqashid Syariah, zakat & wakaf produktif, fikih jual beli digital, serta akad perbankan syariah.',
    },
    {
      id: 'ebk-3',
      subjectId: 'sub-akidah',
      categoryId: 'cat-pesantren',
      classId: 'cls-x-ipa-1',
      coverUrl: '',
      coverAccent: '#0F766E',
      uploadedBy: 'usr-guru-1',
      status: 'approved',
      readCount: 119,
      description: 'Penguatan akidah Ahlussunnah wal Jamaah, penghayatan Asmaul Husna, adab pelajar terhadap guru sesuai tradisi pesantren, dan etika bermedia sosial.',
    },
    {
      id: 'ebk-4',
      subjectId: 'sub-ski',
      categoryId: 'cat-sejarah',
      classId: 'cls-xi-ips-1',
      coverUrl: '/src/assets/images/cover_sejarah_islam_1796098026898.jpg',
      coverAccent: '#115E59',
      uploadedBy: 'usr-guru-3',
      status: 'approved',
      readCount: 126,
      description: 'Menelusuri kejayaan ilmu pengetahuan di Bayt al-Hikmah Baghdad, Andalusia, dakwah kultural Wali Songo, serta kontribusi ulama dan santri bagi kemerdekaan Indonesia.',
    },
    {
      id: 'ebk-5',
      subjectId: 'sub-mtk',
      categoryId: 'cat-sains',
      classId: 'cls-xi-ipa-1',
      coverUrl: '/src/assets/images/cover_matematika_sains_1796098027101.jpg',
      coverAccent: '#047857',
      uploadedBy: 'usr-guru-2',
      status: 'approved',
      readCount: 141,
      description: 'Panduan sistematis Matematika Peminatan kelas XI mencakup matriks transformasi geometri, limit fungsi aljabar, turunan dengan aturan rantai, dan optimasi masalah nyata.',
    },
    {
      id: 'ebk-6',
      subjectId: 'sub-arab',
      categoryId: 'cat-bahasa',
      classId: 'cls-x-ips-1',
      coverUrl: '/src/assets/images/cover_bahasa_arab_1796098027378.jpg',
      coverAccent: '#0D9488',
      uploadedBy: 'usr-guru-3',
      status: 'approved',
      readCount: 109,
      description: 'Buku ajar Bahasa Arab interaktif mengupas pembagian kata (Isim, Fiil, Harf), struktur Jumlah Ismiyah dan Filiyah, hingga praktik muhadatsah harian di madrasah.',
    },
    {
      id: 'ebk-7',
      subjectId: 'sub-bio',
      categoryId: 'cat-sains',
      classId: 'cls-xi-ipa-1',
      coverUrl: '',
      coverAccent: '#15803D',
      uploadedBy: 'usr-guru-2',
      status: 'approved',
      readCount: 98,
      description: 'Eksplorasi struktur organel sel eukariotik, mekanisme difusi-osmosis, jaringan pengangkut xilem-floem tumbuhan, serta sistem peredaran darah manusia.',
    },
    {
      id: 'ebk-8',
      subjectId: 'sub-fis',
      categoryId: 'cat-sains',
      classId: 'cls-x-ipa-1',
      coverUrl: '',
      coverAccent: '#1E3A5F',
      uploadedBy: 'usr-guru-2',
      status: 'approved',
      readCount: 91,
      description: 'Konsep dasar Fisika Madrasah Aliyah: pengukuran presisi dengan jangka sorong & mikrometer, gerak lurus GLB/GLBB, tiga Hukum Newton, serta kekekalan energi mekanik.',
    },
    {
      id: 'ebk-9',
      subjectId: 'sub-bindo',
      categoryId: 'cat-bahasa',
      classId: 'cls-xii-ipa-1',
      coverUrl: '',
      coverAccent: '#9A3412',
      uploadedBy: 'usr-guru-3',
      status: 'approved',
      readCount: 84,
      description: 'Modul Bahasa Indonesia kelas XII untuk mengasah kemampuan menulis karya ilmiah baku, membedah teks editorial, apresiasi sastra, dan surat lamaran profesional.',
    },
    {
      id: 'ebk-10',
      subjectId: 'sub-bing',
      categoryId: 'cat-modul',
      classId: 'cls-xii-ips-1',
      coverUrl: '',
      coverAccent: '#3730A3',
      uploadedBy: 'usr-guru-3',
      status: 'pending',
      readCount: 62,
      description: 'Modul pengayaan Bahasa Inggris akademik berfokus pada teknik skimming-scanning, penulisan Analytical Exposition, Passive Voice, dan presentasi ilmiah global.',
    },
  ];

  const ebooks: LibraryDatabase['ebooks'] = SAMPLE_PDF_SPECS.map((spec, i) => {
    const meta = bookMeta[i];
    return {
      id: meta.id,
      title: spec.title,
      author: spec.author,
      subjectId: meta.subjectId,
      categoryId: meta.categoryId,
      classId: meta.classId,
      semester: spec.semester as 'Ganjil' | 'Genap',
      publishYear: spec.year,
      description: meta.description,
      coverUrl: meta.coverUrl,
      coverAccent: meta.coverAccent,
      pdfFilename: spec.filename,
      totalPages: 2 + spec.chapters.length,
      tableOfContents: [
        { title: 'Sampul & Identitas Modul', page: 1 },
        { title: 'Daftar Isi & Petunjuk Belajar', page: 2 },
        ...spec.chapters.map((ch, idx) => ({
          title: `Bab ${idx + 1}. ${ch.heading}`,
          page: idx + 3,
        })),
      ],
      uploadedBy: meta.uploadedBy,
      status: meta.status,
      readCount: meta.readCount,
      createdAt: `2026-08-${String(i + 5).padStart(2, '0')}T08:00:00.000Z`,
      updatedAt: '2026-11-20T08:00:00.000Z',
    };
  });

  const quizzes: LibraryDatabase['quizzes'] = [
    {
      id: 'quiz-1',
      title: "Evaluasi Ulumul Qur'an & Klasifikasi Hadis",
      description: "Uji pemahaman materi kodifikasi mushaf, syarat hadis sahih, serta adab menuntut ilmu dari e-book Al-Qur'an Hadis.",
      ebookId: 'ebk-1',
      subjectId: 'sub-qh',
      classId: 'cls-xi-ipa-1',
      timeLimitMinutes: 15,
      passingScore: 75,
      isPublished: true,
      createdBy: 'usr-guru-1',
      createdAt: '2026-09-01T08:00:00.000Z',
      updatedAt: '2026-11-10T08:00:00.000Z',
    },
    {
      id: 'quiz-2',
      title: 'Kuis Fikih Muamalah & Maqashid Syariah',
      description: 'Latihan soal interaktif tentang lima pokok Maqashid Syariah, zakat produktif, dan prinsip transaksi ekonomi digital halal.',
      ebookId: 'ebk-2',
      subjectId: 'sub-fikih',
      classId: 'cls-xi-agama',
      timeLimitMinutes: 15,
      passingScore: 75,
      isPublished: true,
      createdBy: 'usr-guru-1',
      createdAt: '2026-09-05T08:00:00.000Z',
      updatedAt: '2026-11-12T08:00:00.000Z',
    },
    {
      id: 'quiz-3',
      title: 'Kuis Matematika: Matriks, Limit & Turunan',
      description: 'Pengujian konsep determinan matriks, sifat limit aljabar, aturan turunan, dan titik stasioner.',
      ebookId: 'ebk-5',
      subjectId: 'sub-mtk',
      classId: 'cls-xi-ipa-1',
      timeLimitMinutes: 20,
      passingScore: 75,
      isPublished: true,
      createdBy: 'usr-guru-2',
      createdAt: '2026-09-10T08:00:00.000Z',
      updatedAt: '2026-11-14T08:00:00.000Z',
    },
    {
      id: 'quiz-4',
      title: 'Kuis Sejarah Peradaban Islam & Nusantara',
      description: 'Evaluasi kejayaan Bayt al-Hikmah Baghdad, ilmuwan Muslim klasik, dakwah Wali Songo, dan Resolusi Jihad.',
      ebookId: 'ebk-4',
      subjectId: 'sub-ski',
      classId: 'cls-xi-ips-1',
      timeLimitMinutes: 15,
      passingScore: 75,
      isPublished: true,
      createdBy: 'usr-guru-3',
      createdAt: '2026-09-12T08:00:00.000Z',
      updatedAt: '2026-11-15T08:00:00.000Z',
    },
    {
      id: 'quiz-5',
      title: 'Kuis Qawaid & Struktur Kalimat Bahasa Arab',
      description: 'Latihan mengenali Isim, Fiil, Harf, Mubtada-Khabar, serta kosakata lingkungan madrasah.',
      ebookId: 'ebk-6',
      subjectId: 'sub-arab',
      classId: 'cls-x-ips-1',
      timeLimitMinutes: 12,
      passingScore: 70,
      isPublished: true,
      createdBy: 'usr-guru-3',
      createdAt: '2026-09-15T08:00:00.000Z',
      updatedAt: '2026-11-16T08:00:00.000Z',
    },
  ];

  const questions: LibraryDatabase['questions'] = [
    // Quiz 1
    {
      id: 'q-101',
      quizId: 'quiz-1',
      type: 'multiple_choice',
      prompt: "Siapakah sahabat Nabi yang memimpin tim penghimpunan mushaf Al-Qur'an pada masa Khalifah Abu Bakar dan Utsman?",
      options: ['Zaid bin Tsabit', 'Khalid bin Walid', 'Bilal bin Rabah', 'Salman Al-Farisi'],
      correctAnswer: 'Zaid bin Tsabit',
      explanation: 'Zaid bin Tsabit dipercaya sebagai ketua tim penghimpunan dan penyalinan mushaf karena ketelitian dan hafalannya.',
      points: 25,
      orderIndex: 1,
    },
    {
      id: 'q-102',
      quizId: 'quiz-1',
      type: 'multiple_choice',
      prompt: 'Tiga unsur utama yang wajib dipelajari dalam ilmu hadis adalah...',
      options: ['Sanad, Matan, dan Rawi', 'Tajwid, Makhraj, dan Waqaf', 'Rukun, Syarat, dan Sunnah', 'Qiyas, Ijma, dan Istihsan'],
      correctAnswer: 'Sanad, Matan, dan Rawi',
      explanation: 'Sanad adalah mata rantai periwayat, Matan adalah isi redaksi hadis, dan Rawi adalah periwayat hadis.',
      points: 25,
      orderIndex: 2,
    },
    {
      id: 'q-103',
      quizId: 'quiz-1',
      type: 'true_false',
      prompt: 'Hadis Sahih mensyaratkan sanad yang bersambung, perawi adil, dhabit, tidak syadz, serta bebas dari illat.',
      options: ['Benar', 'Salah'],
      correctAnswer: 'Benar',
      explanation: 'Kelima syarat tersebut merupakan standar baku ulama hadis untuk menetapkan kesahihan sebuah hadis.',
      points: 25,
      orderIndex: 3,
    },
    {
      id: 'q-104',
      quizId: 'quiz-1',
      type: 'short_answer',
      prompt: 'Apa istilah ilmu yang mempelajari sebab-sebab historis turunnya suatu ayat Al-Qur\'an?',
      correctAnswer: 'Asbabun Nuzul',
      acceptedAnswers: ['Asbab al-Nuzul', 'Asbabunnuzul'],
      explanation: 'Asbabun Nuzul adalah peristiwa atau pertanyaan yang melatarbelakangi turunnya ayat Al-Qur\'an.',
      points: 25,
      orderIndex: 4,
    },
    // Quiz 2
    {
      id: 'q-201',
      quizId: 'quiz-2',
      type: 'multiple_choice',
      prompt: 'Berikut ini yang BUKAN termasuk lima pokok Maqashid Syariah (Al-Kulliyat Al-Khams) adalah...',
      options: ['Hifzh ad-Din (Menjaga Agama)', 'Hifzh al-Aql (Menjaga Akal)', 'Hifzh al-Mal (Menjaga Harta)', 'Hifzh as-Suhrah (Menjaga Popularitas)'],
      correctAnswer: 'Hifzh as-Suhrah (Menjaga Popularitas)',
      explanation: 'Lima pokok Maqashid Syariah adalah menjaga agama, jiwa, akal, keturunan, dan harta.',
      points: 25,
      orderIndex: 1,
    },
    {
      id: 'q-202',
      quizId: 'quiz-2',
      type: 'true_false',
      prompt: 'Dalam akad Mudharabah, keuntungan dibagi berdasarkan nisbah yang telah disepakati di awal akad.',
      options: ['Benar', 'Salah'],
      correctAnswer: 'Benar',
      explanation: 'Akad Mudharabah menetapkan pembagian keuntungan secara proporsional (nisbah) sejak awal perjanjian.',
      points: 25,
      orderIndex: 2,
    },
    {
      id: 'q-203',
      quizId: 'quiz-2',
      type: 'multiple_choice',
      prompt: 'Berapakah nisab zakat emas menurut mayoritas ulama fikih?',
      options: ['50 gram', '85 gram', '120 gram', '200 gram'],
      correctAnswer: '85 gram',
      explanation: 'Nisab zakat emas setara 85 gram emas murni dengan kadar zakat 2,5 persen setelah mencapai haul satu tahun.',
      points: 25,
      orderIndex: 3,
    },
    {
      id: 'q-204',
      quizId: 'quiz-2',
      type: 'short_answer',
      prompt: 'Sebutkan istilah hak pilih bagi pembeli untuk meneruskan atau membatalkan transaksi jika barang terdapat cacat!',
      correctAnswer: 'Khiyar',
      acceptedAnswers: ['Khiyar Aib', 'Al-Khiyar'],
      explanation: 'Khiyar melindungi hak konsumen dan penjual agar transaksi terbebas dari kerugian.',
      points: 25,
      orderIndex: 4,
    },
    // Quiz 3
    {
      id: 'q-301',
      quizId: 'quiz-3',
      type: 'multiple_choice',
      prompt: 'Jika f(x) = 3x^4 - 5x^2 + 7, maka turunan pertama f\'(x) adalah...',
      options: ['12x^3 - 10x', '12x^3 - 5x', '3x^3 - 10x', '12x^4 - 10x'],
      correctAnswer: '12x^3 - 10x',
      explanation: 'Menggunakan aturan pangkat: d/dx(3x^4) = 12x^3, d/dx(-5x^2) = -10x, dan turunan konstanta 7 adalah 0.',
      points: 25,
      orderIndex: 1,
    },
    {
      id: 'q-302',
      quizId: 'quiz-3',
      type: 'true_false',
      prompt: 'Sebuah matriks persegi 2x2 selalu memiliki invers meskipun nilai determinannya sama dengan 0.',
      options: ['Benar', 'Salah'],
      correctAnswer: 'Salah',
      explanation: 'Matriks dengan determinan 0 disebut matriks singular dan tidak memiliki invers.',
      points: 25,
      orderIndex: 2,
    },
    {
      id: 'q-303',
      quizId: 'quiz-3',
      type: 'multiple_choice',
      prompt: 'Syarat sebuah titik x = c menjadi titik stasioner fungsi f(x) adalah...',
      options: ["f'(c) = 0", "f'(c) > 0", "f(c) = 1", "f''(c) = 0"],
      correctAnswer: "f'(c) = 0",
      explanation: 'Titik stasioner terjadi saat gradien garis singgung atau turunan pertama bernilai nol.',
      points: 25,
      orderIndex: 3,
    },
    {
      id: 'q-304',
      quizId: 'quiz-3',
      type: 'short_answer',
      prompt: 'Hitung nilai determinan dari matriks 2x2 dengan baris pertama [4, 2] dan baris kedua [3, 5]!',
      correctAnswer: '14',
      acceptedAnswers: ['14', 'empat belas'],
      explanation: 'Determinan = (4 * 5) - (2 * 3) = 20 - 6 = 14.',
      points: 25,
      orderIndex: 4,
    },
    // Quiz 4
    {
      id: 'q-401',
      quizId: 'quiz-4',
      type: 'multiple_choice',
      prompt: 'Pusat perpustakaan dan akademi riset legendaris di Baghdad pada masa Dinasti Abbasiyah bernama...',
      options: ['Bayt al-Hikmah', 'Al-Azhar', 'Istana Alhambra', 'Darul Arqam'],
      correctAnswer: 'Bayt al-Hikmah',
      explanation: 'Bayt al-Hikmah menjadi pusat penerjemahan dan pengembangan sains dunia pada masa Abbasiyah.',
      points: 25,
      orderIndex: 1,
    },
    {
      id: 'q-402',
      quizId: 'quiz-4',
      type: 'true_false',
      prompt: 'Hari Santri Nasional diperingati setiap tanggal 22 Oktober untuk mengenang Resolusi Jihad 1945.',
      options: ['Benar', 'Salah'],
      correctAnswer: 'Benar',
      explanation: 'Resolusi Jihad 22 Oktober 1945 menggerakkan semangat perjuangan mempertahankan kemerdekaan RI.',
      points: 25,
      orderIndex: 2,
    },
    {
      id: 'q-403',
      quizId: 'quiz-4',
      type: 'multiple_choice',
      prompt: 'Ilmuwan Muslim yang menulis kitab kedokteran monumental Al-Qanun fi al-Thibb adalah...',
      options: ['Ibnu Sina', 'Al-Khwarizmi', 'Ibnu Khaldun', 'Al-Farabi'],
      correctAnswer: 'Ibnu Sina',
      explanation: 'Ibnu Sina (Avicenna) menulis Al-Qanun fi al-Thibb yang menjadi rujukan kedokteran dunia.',
      points: 25,
      orderIndex: 3,
    },
    {
      id: 'q-404',
      quizId: 'quiz-4',
      type: 'short_answer',
      prompt: 'Kesultanan Islam pertama yang berdiri di wilayah Nusantara (Aceh) adalah...',
      correctAnswer: 'Samudra Pasai',
      acceptedAnswers: ['Samudera Pasai', 'Kerajaan Samudra Pasai', 'Kesultanan Samudra Pasai'],
      explanation: 'Kesultanan Samudra Pasai merupakan kerajaan Islam pertama di Nusantara pada abad ke-13 M.',
      points: 25,
      orderIndex: 4,
    },
    // Quiz 5
    {
      id: 'q-501',
      quizId: 'quiz-5',
      type: 'multiple_choice',
      prompt: 'Kalimat bahasa Arab yang diawali oleh kata benda (Isim) dan tersusun atas Mubtada serta Khabar disebut...',
      options: ['Jumlah Ismiyah', "Jumlah Fi'liyah", 'Idhafah', 'Naat Manut'],
      correctAnswer: 'Jumlah Ismiyah',
      explanation: 'Jumlah Ismiyah diawali Isim dengan struktur inti Mubtada dan Khabar.',
      points: 35,
      orderIndex: 1,
    },
    {
      id: 'q-502',
      quizId: 'quiz-5',
      type: 'true_false',
      prompt: 'Kata kerja bentuk perintah dalam Bahasa Arab disebut Fi\'il Amr.',
      options: ['Benar', 'Salah'],
      correctAnswer: 'Benar',
      explanation: "Fi'il terbagi menjadi Madhi (lampau), Mudhari' (sedang/akan), dan Amr (perintah).",
      points: 30,
      orderIndex: 2,
    },
    {
      id: 'q-503',
      quizId: 'quiz-5',
      type: 'short_answer',
      prompt: 'Apa arti kata Bahasa Arab "Al-Maktabah" dalam Bahasa Indonesia?',
      correctAnswer: 'Perpustakaan',
      acceptedAnswers: ['Perpustakaan', 'Toko Buku'],
      explanation: 'Al-Maktabah berarti perpustakaan dalam kosakata sehari-hari di madrasah.',
      points: 35,
      orderIndex: 3,
    },
  ];

  const reading_progress: LibraryDatabase['reading_progress'] = [
    { id: 'rp-1', userId: 'usr-siswa-1', ebookId: 'ebk-1', currentPage: 6, totalPages: 6, percentage: 100, pagesReadCount: 6, completed: true, startedAt: '2026-11-22T08:00:00.000Z', lastReadAt: '2026-11-29T10:15:00.000Z' },
    { id: 'rp-2', userId: 'usr-siswa-1', ebookId: 'ebk-5', currentPage: 4, totalPages: 6, percentage: 67, pagesReadCount: 4, completed: false, startedAt: '2026-11-28T13:00:00.000Z', lastReadAt: '2026-11-30T08:40:00.000Z' },
    { id: 'rp-3', userId: 'usr-siswa-1', ebookId: 'ebk-2', currentPage: 6, totalPages: 6, percentage: 100, pagesReadCount: 6, completed: true, startedAt: '2026-11-18T09:00:00.000Z', lastReadAt: '2026-11-25T15:00:00.000Z' },
    { id: 'rp-4', userId: 'usr-siswa-2', ebookId: 'ebk-5', currentPage: 6, totalPages: 6, percentage: 100, pagesReadCount: 6, completed: true, startedAt: '2026-11-20T09:00:00.000Z', lastReadAt: '2026-11-28T16:00:00.000Z' },
    { id: 'rp-5', userId: 'usr-siswa-2', ebookId: 'ebk-7', currentPage: 3, totalPages: 6, percentage: 50, pagesReadCount: 3, completed: false, startedAt: '2026-11-27T10:00:00.000Z', lastReadAt: '2026-11-29T16:30:00.000Z' },
    { id: 'rp-6', userId: 'usr-siswa-3', ebookId: 'ebk-2', currentPage: 6, totalPages: 6, percentage: 100, pagesReadCount: 6, completed: true, startedAt: '2026-11-19T07:30:00.000Z', lastReadAt: '2026-11-24T11:00:00.000Z' },
    { id: 'rp-7', userId: 'usr-siswa-3', ebookId: 'ebk-1', currentPage: 6, totalPages: 6, percentage: 100, pagesReadCount: 6, completed: true, startedAt: '2026-11-25T08:00:00.000Z', lastReadAt: '2026-11-29T19:00:00.000Z' },
    { id: 'rp-8', userId: 'usr-siswa-3', ebookId: 'ebk-4', currentPage: 6, totalPages: 6, percentage: 100, pagesReadCount: 6, completed: true, startedAt: '2026-11-26T08:00:00.000Z', lastReadAt: '2026-11-30T07:45:00.000Z' },
    { id: 'rp-9', userId: 'usr-siswa-4', ebookId: 'ebk-3', currentPage: 5, totalPages: 6, percentage: 83, pagesReadCount: 5, completed: false, startedAt: '2026-11-24T14:00:00.000Z', lastReadAt: '2026-11-28T19:00:00.000Z' },
    { id: 'rp-10', userId: 'usr-siswa-5', ebookId: 'ebk-4', currentPage: 6, totalPages: 6, percentage: 100, pagesReadCount: 6, completed: true, startedAt: '2026-11-23T10:00:00.000Z', lastReadAt: '2026-11-29T13:50:00.000Z' },
    { id: 'rp-11', userId: 'usr-siswa-7', ebookId: 'ebk-6', currentPage: 6, totalPages: 6, percentage: 100, pagesReadCount: 6, completed: true, startedAt: '2026-11-21T09:00:00.000Z', lastReadAt: '2026-11-30T06:45:00.000Z' },
    { id: 'rp-12', userId: 'usr-siswa-9', ebookId: 'ebk-2', currentPage: 6, totalPages: 6, percentage: 100, pagesReadCount: 6, completed: true, startedAt: '2026-11-22T09:00:00.000Z', lastReadAt: '2026-11-29T18:10:00.000Z' },
  ];

  const bookmarks: LibraryDatabase['bookmarks'] = [
    { id: 'bm-1', userId: 'usr-siswa-1', ebookId: 'ebk-1', pageNumber: 4, label: 'Syarat 5 Hadis Sahih (Penting untuk UAS)', createdAt: '2026-11-28T10:00:00.000Z' },
    { id: 'bm-2', userId: 'usr-siswa-1', ebookId: 'ebk-5', pageNumber: 4, label: 'Rumus Limit & Pemfaktoran', createdAt: '2026-11-30T08:30:00.000Z' },
  ];

  const favorites: LibraryDatabase['favorites'] = [
    { id: 'fav-1', userId: 'usr-siswa-1', ebookId: 'ebk-1', createdAt: '2026-11-22T08:10:00.000Z' },
    { id: 'fav-2', userId: 'usr-siswa-1', ebookId: 'ebk-5', createdAt: '2026-11-28T13:10:00.000Z' },
    { id: 'fav-3', userId: 'usr-siswa-3', ebookId: 'ebk-2', createdAt: '2026-11-19T08:00:00.000Z' },
  ];

  const reading_notes: LibraryDatabase['reading_notes'] = [
    {
      id: 'note-1',
      userId: 'usr-siswa-1',
      ebookId: 'ebk-1',
      pageNumber: 3,
      content: 'Tiga tahap kodifikasi mushaf: Masa Rasulullah SAW, Abu Bakar Ash-Shiddiq, dan Utsman bin Affan.',
      highlightText: 'Zaid bin Tsabit memimpin tim penghimpunan mushaf',
      highlightColor: 'emerald',
      createdAt: '2026-11-28T10:15:00.000Z',
    },
    {
      id: 'note-2',
      userId: 'usr-siswa-1',
      ebookId: 'ebk-5',
      pageNumber: 3,
      content: 'Ingat rumus determinan matriks 2x2: ad - bc. Jika 0 berarti singular (tidak ada invers).',
      highlightText: 'Matriks memiliki invers apabila nilai determinannya tidak sama dengan nol.',
      highlightColor: 'amber',
      createdAt: '2026-11-30T08:35:00.000Z',
    },
  ];

  const quiz_attempts: LibraryDatabase['quiz_attempts'] = [
    { id: 'qa-1', quizId: 'quiz-1', userId: 'usr-siswa-1', score: 100, earnedPoints: 100, maxPoints: 100, correctCount: 4, totalQuestions: 4, passed: true, durationSeconds: 245, submittedAt: '2026-11-29T10:30:00.000Z' },
    { id: 'qa-2', quizId: 'quiz-2', userId: 'usr-siswa-3', score: 100, earnedPoints: 100, maxPoints: 100, correctCount: 4, totalQuestions: 4, passed: true, durationSeconds: 210, submittedAt: '2026-11-28T11:20:00.000Z' },
    { id: 'qa-3', quizId: 'quiz-3', userId: 'usr-siswa-2', score: 75, earnedPoints: 75, maxPoints: 100, correctCount: 3, totalQuestions: 4, passed: true, durationSeconds: 320, submittedAt: '2026-11-28T16:45:00.000Z' },
    { id: 'qa-4', quizId: 'quiz-4', userId: 'usr-siswa-5', score: 100, earnedPoints: 100, maxPoints: 100, correctCount: 4, totalQuestions: 4, passed: true, durationSeconds: 195, submittedAt: '2026-11-29T14:15:00.000Z' },
    { id: 'qa-5', quizId: 'quiz-5', userId: 'usr-siswa-7', score: 100, earnedPoints: 100, maxPoints: 100, correctCount: 3, totalQuestions: 3, passed: true, durationSeconds: 160, submittedAt: '2026-11-30T07:05:00.000Z' },
    { id: 'qa-6', quizId: 'quiz-2', userId: 'usr-siswa-9', score: 75, earnedPoints: 75, maxPoints: 100, correctCount: 3, totalQuestions: 4, passed: true, durationSeconds: 280, submittedAt: '2026-11-29T18:30:00.000Z' },
  ];

  const announcements: LibraryDatabase['announcements'] = [
    {
      id: 'ann-1',
      title: 'Pekan Literasi Digital & Tantangan Membaca Semester Ganjil',
      content: 'Seluruh siswa MA Mafatihul Huda Cipari diharapkan menuntaskan minimal 2 e-book mata pelajaran dan mengerjakan kuis interaktif sebelum pelaksanaan Penilaian Akhir Semester (PAS). Siswa dengan poin tertinggi akan menerima piagam penghargaan dari Kepala Madrasah.',
      authorId: 'usr-admin-1',
      authorName: 'H. Faisol Jati Waluyo, M.Pd.',
      authorRole: 'admin',
      targetClassId: 'all',
      priority: 'penting',
      createdAt: '2026-11-28T07:30:00.000Z',
    },
    {
      id: 'ann-2',
      title: "Tugas Membaca & Kuis Al-Qur'an Hadis Bab 1-2",
      content: "Assalamu'alaikum anak-anak kelas XI IPA 1. Silakan pelajari E-Book Al-Qur'an Hadis Bab 1 dan 2, buat catatan pribadi poin inti, lalu kerjakan Kuis Evaluasi Ulumul Qur'an paling lambat Jumat pukul 16.00 WIB.",
      authorId: 'usr-guru-1',
      authorName: 'Ust. Ahmad Fauzi, S.Ag., M.Pd.I',
      authorRole: 'guru',
      targetClassId: 'cls-xi-ipa-1',
      priority: 'normal',
      createdAt: '2026-11-29T08:00:00.000Z',
    },
    {
      id: 'ann-3',
      title: 'Modul Baru Matematika Peminatan: Limit & Turunan',
      content: 'Modul Matematika Peminatan sudah dapat dibaca secara interaktif. Pastikan mencoba latihan determinan matriks dan turunan fungsi sebelum pertemuan tatap muka hari Rabu.',
      authorId: 'usr-guru-2',
      authorName: 'Siti Rahmawati, S.Pd., M.Si.',
      authorRole: 'guru',
      targetClassId: 'all',
      priority: 'normal',
      createdAt: '2026-11-30T07:15:00.000Z',
    },
  ];

  const activity_logs: LibraryDatabase['activity_logs'] = [
    {
      id: 'log-1',
      userId: 'usr-admin-1',
      userName: 'H. Faisol Jati Waluyo, M.Pd.',
      userRole: 'admin',
      action: 'PUBLISH_ANNOUNCEMENT',
      targetType: 'announcement',
      targetId: 'ann-1',
      details: 'Menerbitkan pengumuman Pekan Literasi Digital Semester Ganjil',
      createdAt: '2026-11-28T07:30:00.000Z',
    },
    {
      id: 'log-2',
      userId: 'usr-guru-1',
      userName: 'Ust. Ahmad Fauzi, S.Ag., M.Pd.I',
      userRole: 'guru',
      action: 'UPLOAD_EBOOK',
      targetType: 'ebook',
      targetId: 'ebk-1',
      details: "Mengunggah e-book Al-Qur'an Hadis: Ilmu Tafsir & Ulumul Hadis",
      createdAt: '2026-11-28T09:10:00.000Z',
    },
    {
      id: 'log-3',
      userId: 'usr-siswa-1',
      userName: 'Aisyah Nurul Hidayah',
      userRole: 'siswa',
      action: 'COMPLETE_QUIZ',
      targetType: 'quiz',
      targetId: 'quiz-1',
      details: "Menyelesaikan Evaluasi Ulumul Qur'an dengan nilai 100",
      createdAt: '2026-11-29T10:30:00.000Z',
    },
    {
      id: 'log-4',
      userId: 'usr-guru-3',
      userName: 'Hendra Wijaya, M.Pd.',
      userRole: 'guru',
      action: 'SUBMIT_EBOOK_MODERATION',
      targetType: 'ebook',
      targetId: 'ebk-10',
      details: 'Mengajukan moderasi e-book Bahasa Inggris Akademik',
      createdAt: '2026-11-29T13:20:00.000Z',
    },
  ];

  return {
    users,
    student_profiles,
    teacher_profiles,
    classes,
    subjects,
    ebook_categories,
    ebooks,
    reading_progress,
    bookmarks,
    favorites,
    reading_notes,
    quizzes,
    questions,
    quiz_attempts,
    quiz_answers: [],
    announcements,
    achievements: [],
    activity_logs,
    school_settings: {
      id: 'main',
      schoolName: 'MA Mafatihul Huda Cipari',
      appName: 'Mafatihul Huda Digital Library',
      tagline: 'Platform E-Book Interaktif & Pembelajaran Digital Madrasah Aliyah',
      npsn: '20364812',
      accreditation: 'Terakreditasi A',
      address: 'Jl. Raya Cipari No. 42, Kec. Cipari, Kab. Cilacap, Jawa Tengah 53262',
      phone: '(0280) 6261420',
      email: 'perpustakaan@mafatihulhuda.sch.id',
      website: 'https://mafatihulhuda.sch.id',
      principalName: 'H. Faisol Jati Waluyo, M.Pd.',
      logoUrl: '',
      publicCatalogEnabled: true,
      academicYear: '2026/2027',
      updatedAt: now,
    },
    adminClaimed: Boolean(adminCreds),
  };
}
