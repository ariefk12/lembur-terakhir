import { createSeededRng, pickSeeded, shuffleSeeded } from './laptop-scenarios';

export interface BossInterviewOption {
  text: string;
  isPass: boolean;
  feedback: string;
}

export interface BossInterviewQuestion {
  id: string;
  question: string;
  options: BossInterviewOption[];
}

export interface BossContractVariant {
  id: string;
  prompt: string;
  title: string;
  body: string;
  trapLabel: string;
  winLabel: string;
  trapFeedback: string;
  winFeedback: string;
}

export const BOSS_INTERVIEW_QUESTIONS: BossInterviewQuestion[] = [
  {
    id: 'family-excuse',
    question:
      'Mau pulang tenggo jam 06:00 pagi? Di kantor ini kita kan KELUARGA! Masa keluarga sendiri perhitungan soal lembur gratis?',
    options: [
      {
        text: 'Sesuai UU Ketenagakerjaan & PP 35/2021, hubungan kerja profesional tetap wajib menjamin waktu istirahat serta hak upah lembur yang jelas, Pak/Bu ⚖️📊',
        isPass: true,
        feedback: '✅ Telak dengan dasar hukum! Pak Bos langsung merapikan dasinya dengan gugup.',
      },
      {
        text: 'Kalau kita keluarga, boleh dong saya pinjam sertifikat rumah Bapak buat jaminan KPR?',
        isPass: false,
        feedback: '💀 HRD langsung mencatat komentar sarkas ke berita acara PHK sepihak!',
      },
      {
        text: 'Kereta KRL pagi sudah mau berangkat Pak, nanti saya terpaksa tidur di bawah meja HRD!',
        isPass: false,
        feedback: '🚨 JEBAKAN! Bos membalas: "Bagus! Hemat ongkos & siap kerja jam 07.00!"',
      },
    ],
  },
  {
    id: 'pixel-shift',
    question:
      'Sebelum keluar pintu lobi, revisi logo company profile harus digeser 2 piksel ke kiri! Apa alasanmu menolak eksekusi sekarang?',
    options: [
      {
        text: 'Sudah saya catat di tiket resmi sprint pagi pukul 08:30 WIB agar approval QA & arsip desain tetap terdokumentasi rapi 📋✅',
        isPass: true,
        feedback: '✅ Taktik profesional tanpa cela! Bos kehabisan alasan menahanmu di lobi.',
      },
      {
        text: '2 piksel itu bahkan tidak terlihat kecuali Bapak menempelkan kaca pembesar ke monitor!',
        isPass: false,
        feedback: '🚨 BOS MURKA! "Ini menyangkut ruh filosofis brand kita!!"',
      },
      {
        text: 'Maaf Pak, laptop kantor barusan mati sendiri karena ketumpahan kuah soto pantri!',
        isPass: false,
        feedback: '💀 ALASAN KLASIK! HRD langsung memotong tunjangan aset inventaris!',
      },
    ],
  },
  {
    id: 'ghost-witness',
    question:
      'CCTV mencatat kamu mondar-mandir bawa kamera & senter UV di koridor gelap! Kamu mau membocorkan rahasia gedung ke kompetitor?!',
    options: [
      {
        text: 'Seluruh dokumentasi anomali malam ini bagian dari audit K3 & keamanan operasional gedung untuk laporan resmi manajemen 📸🛡️',
        isPass: true,
        feedback: '✅ Argumen anti-serang! Pak Bos bingung bagaimana menyalahkan kepatuhan K3.',
      },
      {
        text: 'Bukan kompetitor Pak, saya cuma motret hantu manajer lama yang katanya masih nunggu bonus cair!',
        isPass: false,
        feedback: '🚨 Bos langsung memanggil sekuriti & psikolog HRD darurat!',
      },
      {
        text: 'Sumpah Pak, saya cuma nyari colokan listrik buat ngecas HP yang sisa 2%!',
        isPass: false,
        feedback: '💀 HRD menganggapmu tidak disiplin & lalai menjaga fasilitas kantor!',
      },
    ],
  },
  {
    id: 'salary-experience',
    question:
      'Lembur semalaman itu dibayar pakai PENGALAMAN BERHARGA, bukan cuma rupiah! Kenapa masih menuntut uang lembur & hak istirahat?',
    options: [
      {
        text: 'Pengalaman kerja memang penting, namun pasal upah lembur dalam kontrak & peraturan ketenagakerjaan tetap merupakan kewajiban hukum perusahaan ⚖️💼',
        isPass: true,
        feedback: '✅ Jawaban tepat sasaran! HRD diam-diam menutup buku SP-3.',
      },
      {
        text: 'Coba Bapak ke kasir Indomaret lalu bayar galon pakai "pengalaman berharga", pasti diusir satpam!',
        isPass: false,
        feedback: '💀 Terlalu jujur! Bos tersinggung berat dan mengunci akses sidik jari!',
      },
      {
        text: 'Sebenarnya pengalaman saya malam ini cukup jadi konten TikTok horor kantor sih, Pak!',
        isPass: false,
        feedback: '🚨 Pelanggaran NDA! Bos langsung mengancam somasi hukum!',
      },
    ],
  },
  {
    id: 'ac-off-excuse',
    question:
      'AC gedung sengaja dimatikan jam 18:00 demi efisiensi. Kamu tetap betah kan nunggu sampai jam 09:00 buat briefing Direksi tanpa pulang?',
    options: [
      {
        text: 'Sesuai batas maksimum jam lembur harian menurut aturan ketenagakerjaan, saya wajib beristirahat agar performa & keselamatan kerja tetap terjaga 📑🕒',
        isPass: true,
        feedback: '✅ Mengutip batas lembur resmi! Otoritas Pak Bos goyah seketika.',
      },
      {
        text: 'Tidak masalah Pak, keringat saya sudah cukup untuk membanjiri ruang server!',
        isPass: false,
        feedback: '🚨 Bos mengira kamu setuju lembur tambahan sampai siang!',
      },
      {
        text: 'Kalau Bapak mau ikut sauna bareng tanpa AC sampai pagi, hayuk aja!',
        isPass: false,
        feedback: '💀 Etika lisan dianggap tidak sopan oleh panel Exit Interview!',
      },
    ],
  },
  {
    id: 'one-more-deck',
    question:
      'Cuma butuh satu slide ringkasan keuangan Q4 lagi kok — paling cuma 4 jam kerja! Masa nggak bisa berkorban buat visi unicorn?',
    options: [
      {
        text: 'Ringkasan metrik utama sudah saya simpan di folder handover bersama; tim shift pagi siap melanjutkan dengan data akurat sejak pukul 08:00 ✅📂',
        isPass: true,
        feedback: '✅ Handover rapi tanpa membuka celah kerja rodi! Pak Bos mati kutu.',
      },
      {
        text: 'Visi unicorn tapi gaji masih level kuda lumping Pak, saya udah nggak kuat!',
        isPass: false,
        feedback: '💀 Komentar terlalu pedas di depan direksi — penalti mental meluncur!',
      },
      {
        text: 'Bentar Pak, saya minta bantuan asisten AI biar ngarang angka proyeksinya aja!',
        isPass: false,
        feedback: '🚨 Mengarang data audit?! Tim Finance langsung menyalakan sirine!',
      },
    ],
  },
  {
    id: 'loyalty-badge',
    question:
      'Karyawan loyal sejati tidak pernah melihat jam dinding! Kenapa matamu terus melirik jam 06:00 WIB?',
    options: [
      {
        text: 'Disiplin terhadap jadwal shift & batas waktu kerja adalah bentuk profesionalisme agar kelelahan ekstrem tidak memicu human error pada sistem perusahaan ⏱️⚖️',
        isPass: true,
        feedback: '✅ Logika tak terbantahkan! Pak Bos terpaksa mengendurkan cengkeraman.',
      },
      {
        text: 'Soalnya jam dinding di ruangan ini jalannya mundur terus dari jam 3 pagi Pak, serem!',
        isPass: false,
        feedback: '⚠️ Bos mengira kamu halusinasi kurang tidur dan menahanmu di UKS!',
      },
      {
        text: 'Saya bukan lihat jam dinding Pak, lagi ngelirik pintu keluar biar bisa kabur duluan!',
        isPass: false,
        feedback: '💀 Terlalu blak-blakan! HRD langsung menekan tombol kunci darurat!',
      },
    ],
  },
  {
    id: 'no-notice-resign',
    question:
      'Kalau kamu tetap nekat pulang sekarang dan ajukan resign sesuai prosedur, siapa yang mengurus 17 jobdesk sampingan di luar kontrakmu?!',
    options: [
      {
        text: 'Tugas di luar deskripsi kerja resmi tetap menjadi tanggung jawab manajemen untuk didistribusikan sesuai perjanjian kerja tertulis & SOP rekrutmen 📜⚖️',
        isPass: true,
        feedback: '✅ Tegas & sesuai koridor hukum! HRD mengangguk pelan mengakui kebenarannya.',
      },
      {
        text: 'Suruh aja kucing lobi yang kemarin mau dibeliin kursi gaming itu Pak!',
        isPass: false,
        feedback: '💀 Bos meledak marah karena menyindir invoice favorit direksi!',
      },
      {
        text: 'Ya bukan urusan saya lagi Pak, anggap aja bonus kejutan buat anak magang baru!',
        isPass: false,
        feedback: '🚨 Dinilai tidak profesional dalam serah terima pekerjaan!',
      },
    ],
  },
  {
    id: 'wa-always-on',
    question:
      'Kenapa kamu mematikan notifikasi WhatsApp kerja setelah jam shift? Grup kantor itu buka 24 jam nonstop!',
    options: [
      {
        text: 'Hak atas waktu istirahat di luar jam kerja dijamin regulasi ketenagakerjaan; komunikasi darurat resmi tetap bisa melalui tiket eskalasi terjadwal 📵✅',
        isPass: true,
        feedback: '✅ Mengamankan batas sehat kerja & hidup tanpa kehilangan etika korporat!',
      },
      {
        text: 'HP saya langsung panas mendidih tiap Bapak ngirim voice note durasi 14 menit jam 2 pagi!',
        isPass: false,
        feedback: '💀 Bos langsung tersinggung soal gaya kepemimpinan voice note-nya!',
      },
      {
        text: 'Saya blokir sementara biar tenang nonton drama Korea sebelum subuh Pak!',
        isPass: false,
        feedback: '🚨 HRD mencatat pengakuan "lalai siaga" ke dalam berkas sanksi!',
      },
    ],
  },
  {
    id: 'bpjs-promise',
    question:
      'Jangan ribut soal uang lembur dulu! Bulan depan perusahaan janji kasih sertifikat "Pahlawan Lembur Q4" berbingkai emas, cukup kan?',
    options: [
      {
        text: 'Apresiasi simbolis kami hormati, namun hak normatif upah lembur sesuai perhitungan resmi perundang-undangan tetap tidak tergantikan oleh piagam, Pak/Bu ⚖️🧾',
        isPass: true,
        feedback: '✅ Menolak halus jebakan piagam fiktif dengan landasan aturan normatif!',
      },
      {
        text: 'Bingkai emasnya bisa digadai di Pegadaian nggak Pak buat bayar cicilan kosan?',
        isPass: false,
        feedback: '💀 Satire pedas! Bos menghentikan negosiasi dengan nada tinggi!',
      },
      {
        text: 'Wah mantap Pak! Asal namanya ditulis gelar S.Lembur, M.Tenggo ya!',
        isPass: false,
        feedback: '🚨 HRD menganggap jawabanmu meremehkan penghargaan direksi!',
      },
    ],
  },
  {
    id: 'double-duty-kpi',
    question:
      'KPI barumu menuntut efisiensi 200% di tiga divisi sekaligus! Kenapa laporanmu malam ini baru mencakup tugas utamamu saja?',
    options: [
      {
        text: 'Fokus penyelesaian pada ruang lingkup kontrak kerja utama menjamin kualitas output terukur dan mencegah kegagalan kepatuhan lintas divisi 📊✅',
        isPass: true,
        feedback: '✅ Pembelaan berbasis tata kelola kerja! Otoritas Pak Bos kembali retak.',
      },
      {
        text: 'Soalnya saya cuma dikasih satu kepala dan sepuluh jari Pak, bukan gurita!',
        isPass: false,
        feedback: '⚠️ Bos membalas: "Kalau begitu belajar manajemen waktu lebih keras!"',
      },
      {
        text: 'Dua divisi lainnya kan sudah resign massal bulan lalu, masa tinggal saya sendirian?!',
        isPass: false,
        feedback: '🚨 Membongkar turnover kantor di depan tamu panel! Bos panik & marah!',
      },
    ],
  },
  {
    id: 'fingerprint-trap',
    question:
      'Mesin absensi lobi kadang "eror" pas jam pulang sehingga lemburmu tidak tercatat sistem. Kamu ikhlas aja kan datanya nol?',
    options: [
      {
        text: 'Saya sudah mendokumentasikan log aktivitas laptop & bukti kehadiran berstempel waktu sebagai lampiran resmi koreksi absensi ke HRD 🕒📄',
        isPass: true,
        feedback: '✅ Bukti digital tak terbantahkan! HRD batal menghapus jam lemburmu.',
      },
      {
        text: 'Pantesan jari saya tiap nge-tap mesin keluar bunyi ketawa horor terus!',
        isPass: false,
        feedback: '⚠️ Tidak menjawab substansi administrasi — HRD menganggap datamu tidak valid!',
      },
      {
        text: 'Kalau datanya nol terus, besok saya kerja nol persen juga ya Pak biar impas!',
        isPass: false,
        feedback: '💀 Pernyataan indisipliner! Bos langsung menjatuhkan penalti!',
      },
    ],
  },
  {
    id: 'weekend-retreat',
    question:
      'Sabtu-Minggu ada "Outing Pembinaan Mental Lembur" wajib tanpa uang transport! Masih berani izin tidak ikut?',
    options: [
      {
        text: 'Kehadiran di luar hari kerja resmi bersifat sukarela atau wajib dihitung sebagai waktu kerja lembur sesuai ketentuan ketenagakerjaan yang berlaku ⚖️🗓️',
        isPass: true,
        feedback: '✅ Dasar hukum rapi! Pak Bos akhirnya menurunkan intonasi suaranya.',
      },
      {
        text: 'Weekend saya sudah booking jadwal tidur balas dendam 36 jam nonstop Pak!',
        isPass: false,
        feedback: '🚨 Dinilai tidak memiliki semangat tim — Bos menambah poin penalti!',
      },
      {
        text: 'Mental saya udah cukup terlatih setiap kali dengar notifikasi grup WA kantor jam 12 malam!',
        isPass: false,
        feedback: '💀 HRD mencatat pembangkangan pasif pada catatan akhir!',
      },
    ],
  },
  {
    id: 'secret-exit',
    question:
      'Satu langkah lagi menuju gerbang pagi! Berikan satu kalimat penutup kenapa kami HARUS membuka kunci pintu lobi untukmu sekarang!',
    options: [
      {
        text: 'Seluruh tugas darurat lantai telah tuntas diaudit, hak & kewajiban kerja terdokumentasi sah, dan keselamatan pekerja mengharuskan kepulangan tepat waktu 🌅⚖️',
        isPass: true,
        feedback: '✅ Pernyataan penutup sempurna! Gerbang otoritas Bos bergetar hebat!',
      },
      {
        text: 'Karena kalau nggak dibuka sekarang, saya buka paksa pakai kursi pantry Pak!',
        isPass: false,
        feedback: '💀 Ancaman perusakan aset kantor! Sekuriti langsung menahan pintu!',
      },
      {
        text: 'Tukang bubur ayam depan gedung sudah mangkal Pak, nanti keburu kehabisan cakwe!',
        isPass: false,
        feedback: '⚠️ Alasan sepele membuat panel Exit Interview menunda pelepasanmu!',
      },
    ],
  },
];

export const BOSS_CONTRACT_VARIANTS: BossContractVariant[] = [
  {
    id: 'loyalty-2099',
    prompt: 'Tanda tangani surat pernyataan ini sekarang untuk membuka pintu Lobi!',
    title: 'SURAT PERNYATAAN LOYALITAS ABADI',
    body: '"Dengan menekan tombol merah di bawah, karyawan bersedia lembur sukarela tanpa upah tambahan hingga tahun 2099 demi keharmonisan keluarga perusahaan."',
    trapLabel: '✍️ Teken Kontrak Abadi',
    winLabel: '⚖️ Klaim Hak Pulang Sesuai UU Ketenagakerjaan!',
    trapFeedback: '😱 TERJEBAK! Tinta kontrak abadi langsung menempel — HRD memotong bonus akhir shift!',
    winFeedback: '🔓 PINTU LOBI TERBUKA! Pak Bos & HRD terdiam mendengar pasal UU Ketenagakerjaan!',
  },
  {
    id: 'ikhlaskan-lembur',
    prompt: 'Satu tanda tangan digital lagi sebelum kartu aksesmu diaktifkan kembali!',
    title: 'ADENDUM PENGIKHLASAN UPAH LEMBUR Q1-Q4',
    body: '"Pihak Kedua dengan sadar menyerahkan seluruh hak kompensasi lembur malam menjadi tabungan pahala korporat yang tidak dapat dituntut secara hukum."',
    trapLabel: '✍️ Setujui Pengikhlasan Upah',
    winLabel: '⚖️ Tolak Klausul & Klaim Hak UU Ketenagakerjaan!',
    trapFeedback: '😱 TERJEBAK! Klausul pengikhlasan terkunci — slip lemburmu hangus seketika!',
    winFeedback: '🔓 KONTRAK BATAL DEMI HUKUM! Pak Bos mundur dari depan pintu lobi!',
  },
  {
    id: 'nda-infinite',
    prompt: 'HRD memaksa verifikasi biometrik persetujuan lembur permanen di layar ini!',
    title: 'PAKTA SIAGA 24 JAM TANPA BATAS SHIFT',
    body: '"Karyawan wajib membalas chat atasan maksimal 30 detik setiap hari termasuk hari libur nasional dan bersedia dihubungi meski sudah resign."',
    trapLabel: '✍️ Aktifkan Siaga 24 Jam',
    winLabel: '⚖️ Tegakkan Hak Istirahat UU Ketenagakerjaan!',
    trapFeedback: '😱 TERJEBAK! Notifikasi kerja permanen menyala — alarm HP-mu takkan pernah berhenti!',
    winFeedback: '🔓 PAKTA DITOLAK SAH! Gerbang utama lobi terbuka menyambut fajar 06:00 WIB!',
  },
  {
    id: 'ghost-waiver',
    prompt: 'Pilih tombol persetujuan akhir agar sistem mengizinkanmu keluar gedung!',
    title: 'FORMULIR PENGHAPUSAN JEJAK ANOMALI & HAK CUTI',
    body: '"Penandatangan mengakui seluruh kejadian gaib hanyalah kurang minum air putih serta menukar 12 hari cuti tahunan dengan 1 gelas kopi sachet."',
    trapLabel: '✍️ Tukar Cuti Jadi Kopi Sachet',
    winLabel: '⚖️ Tuntut Hak Pulang & Cuti UU Ketenagakerjaan!',
    trapFeedback: '😱 TERJEBAK! 12 hari cutimu resmi ditukar satu sachet kopi tanpa gula!',
    winFeedback: '🔓 HAK PEKERJA MENANG! Siluet Pak Bos retak dan pintu fajar terbuka lebar!',
  },
];

export interface BossShowdownSelection {
  questions: BossInterviewQuestion[];
  contract: BossContractVariant;
  totalRounds: number;
}

export function selectBossShowdown(
  seed?: number | string,
  interviewCount = 3
): BossShowdownSelection {
  const rng =
    seed !== undefined ? createSeededRng(`${seed}:boss-showdown`) : () => Math.random();

  const pickedQuestions = shuffleSeeded(BOSS_INTERVIEW_QUESTIONS, rng)
    .slice(0, interviewCount)
    .map((q) => ({
      ...q,
      options: shuffleSeeded(q.options, rng),
    }));

  const contract = pickSeeded(BOSS_CONTRACT_VARIANTS, rng);

  return {
    questions: pickedQuestions,
    contract,
    totalRounds: pickedQuestions.length + 1,
  };
}
