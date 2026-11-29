export interface InvoiceScenario {
  id: string;
  vendor: string;
  item: string;
  amount: string;
  notes: string;
  isValid: boolean;
  reason: string;
}

export interface BossChatScenario {
  chat: string;
  time: string;
  politeReply: string;
  savageReply: string;
}

export interface InboxEmailScenario {
  sender: string;
  subject: string;
  preview: string;
  isSpam: boolean;
}

export interface MeetingCallOption {
  text: string;
  isDiplomatic: boolean;
  feedback: string;
}

export interface MeetingCallScenario {
  prompt: string;
  context: string;
  options: MeetingCallOption[];
}

export function hashScenarioSeed(input: string | number): number {
  const str = String(input);
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0 || 0x9e3779b9;
}

export function createSeededRng(seed: string | number): () => number {
  let state = hashScenarioSeed(seed);
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickSeeded<T>(items: readonly T[], rng: () => number): T {
  const idx = Math.floor(rng() * items.length);
  return items[Math.max(0, Math.min(items.length - 1, idx))];
}

export function shuffleSeeded<T>(items: readonly T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const INVOICE_SCENARIOS: InvoiceScenario[] = [
  {
    id: 'INV/OPS/2026/104',
    vendor: 'Depot Sumber Segar & Kopi Susu SCBD',
    item: 'Galon & Kopi Pantry Lantai 4 - Rp 185.000 (Nota lengkap)',
    amount: 'Rp 185.000',
    notes: 'Refill 5 galon + kopi hitam shift malam. Struk fisik, cap toko, & tanda tangan OB terlampir.',
    isValid: true,
    reason: 'Belanja logistik pantry resmi dengan struk asli & nominal wajar untuk tim lembur.',
  },
  {
    id: 'INV/MYS/2026/888',
    vendor: 'Padepokan Mustika Klenik Nusantara',
    item: 'Batu Akik Aura Direksi - Rp 18.500.000 (Tanpa PO)',
    amount: 'Rp 18.500.000',
    notes: 'Diklaim untuk meningkatkan kharisma saat rapat Q4. Tanpa Purchase Order & cuma kirim foto WA.',
    isValid: false,
    reason: 'Pengeluaran fiktif/pribadi tanpa PO dan tidak ada kaitan dengan operasional kantor.',
  },
  {
    id: 'INV/IT/2026/207',
    vendor: 'PT Kabel & Toner Nusantara',
    item: 'Toner Printer LaserJet Divisi Finance + Kertas A4 (3 Rim)',
    amount: 'Rp 640.000',
    notes: 'Pengadaan rutin cetak laporan audit akhir bulan. PO #4412 & surat jalan gudang cocok.',
    isValid: true,
    reason: 'Pengadaan ATK resmi dengan nomor PO aktif & berita acara serah terima barang.',
  },
  {
    id: 'INV/HRD/2026/404',
    vendor: 'Kedai Kopi Kenangan Mantan Cab. Sudirman',
    item: 'Reimbursement 24 Cup Es Kopi Penawar Galau Lembur',
    amount: 'Rp 528.000',
    notes: 'Diajukan staf kreatif agar lupa mantan sudah sebar undangan. Tidak ada daftar hadir lembur.',
    isValid: false,
    reason: 'Klaim konsumsi pribadi tanpa lampiran daftar lembur resmi tidak memenuhi syarat Finance.',
  },
  {
    id: 'INV/GA/2026/319',
    vendor: 'CV Cahaya Elektrik Gedung',
    item: 'Penggantian 12 Lampu LED Koridor Lantai 7 & 9',
    amount: 'Rp 960.000',
    notes: 'Perbaikan koridor gelap dekat ruang server. SPK maintenance gedung & garansi toko 1 tahun terlampir.',
    isValid: true,
    reason: 'Perawatan keselamatan kerja kantor dilengkapi SPK resmi & faktur ber-NPWP.',
  },
  {
    id: 'INV/GA/2026/013',
    vendor: 'PetShop Sultan Kemang',
    item: 'Kursi Gaming RGB & Kalung Emas untuk Kucing Lobi',
    amount: 'Rp 3.450.000',
    notes: 'Alasan: menaikkan KPI kebahagiaan kucing satpam. Invoice ditulis tangan di tisu makan.',
    isValid: false,
    reason: 'Belanja hewan peliharaan di luar pos anggaran perusahaan & bukti nota tidak sah.',
  },
  {
    id: 'INV/OPS/2026/512',
    vendor: 'Warung Bakmi & Nasi Goreng Paket Lembur Resmi',
    item: 'Konsumsi Lembur Tim Audit (8 Pax x Rp 45.000)',
    amount: 'Rp 360.000',
    notes: 'Tiket lembur disetujui Manajer Operasional. Struk kasir bertanggal hari ini + daftar nama 8 staf.',
    isValid: true,
    reason: 'Jatah makan lembur resmi sesuai plafon Rp 45.000/orang & ada otorisasi manajer.',
  },
  {
    id: 'INV/DIR/2026/777',
    vendor: 'SkyVIP Heli Charter Jakarta',
    item: 'Sewa Helikopter Pribadi Hindari Macet Semanggi',
    amount: 'Rp 48.500.000',
    notes: 'Dipakai Komisaris agar tidak telat tee-off golf jam 07.00. Ditagihkan ke biaya operasional tim IT.',
    isValid: false,
    reason: 'Pemborosan ekstrem untuk kepentingan pribadi non-dinas & salah pembebanan anggaran.',
  },
  {
    id: 'INV/IT/2026/615',
    vendor: 'CloudIndo Server & SSL Renewals',
    item: 'Perpanjangan Sertifikat SSL & Backup Harian Portal Klien',
    amount: 'Rp 1.490.000',
    notes: 'Tagihan tahunan domain produksi. Invoice e-Faktur resmi, nomor kontrak IT-2026-09 valid.',
    isValid: true,
    reason: 'Biaya infrastruktur TI vital dengan e-Faktur pajak & kontrak aktif yang terverifikasi.',
  },
  {
    id: 'INV/MKT/2026/902',
    vendor: 'Studio Ramal Bintang SCBD',
    item: 'Jasa Konsultasi Fengshui & Tarot Penentuan Warna Tombol App',
    amount: 'Rp 7.200.000',
    notes: 'Dibayar tunai tanpa kwitansi bermaterai maupun persetujuan VP Product.',
    isValid: false,
    reason: 'Jasa non-profesional tanpa vendor terdaftar, tanpa PO, dan tanpa persetujuan atasan.',
  },
  {
    id: 'INV/FIN/2026/331',
    vendor: 'Ekspedisi Kilat Dokumen Pajak',
    item: 'Kurir Same-Day Pengiriman Berkas Fisik SPT & Kontrak Bank',
    amount: 'Rp 145.000',
    notes: 'Resi pengiriman tercatat ke KPP & Bank Mitra, lengkap dengan bukti serah terima kurir.',
    isValid: true,
    reason: 'Biaya kirim dokumen legal penting dengan resi pelacakan & bukti terima valid.',
  },
  {
    id: 'INV/SEC/2026/666',
    vendor: 'Klinik Dukun Digital Anti-Deadline',
    item: 'Paket Kemenyan & Garam Ruqyah Laptop Karyawan',
    amount: 'Rp 4.100.000',
    notes: 'Mengusir aura revisi klien jam 2 pagi. Rekening tujuan atas nama pribadi tanpa NPWP usaha.',
    isValid: false,
    reason: 'Nota fiktif berkedok mistis tanpa legalitas vendor dan berisiko temuan audit.',
  },
  {
    id: 'INV/HRD/2026/718',
    vendor: 'Apotek Sehat Sentosa 24 Jam',
    item: 'Isi Ulang Kotak P3K (Plester, Antiseptik, Obat Maag & Tolak Angin)',
    amount: 'Rp 275.000',
    notes: 'Audit K3 bulanan menemukan kotak P3K lantai 6 kosong. Struk apotek resmi & foto barang terlampir.',
    isValid: true,
    reason: 'Kepatuhan K3 standar kantor dengan rincian item medis ringan & struk apotek asli.',
  },
  {
    id: 'INV/FIN/2026/991',
    vendor: 'PT Kosong Melompong Abadi (Alamat Fiktif)',
    item: 'Biaya Seminar Motivasi "Ikhlas Tanpa Uang Lembur"',
    amount: 'Rp 15.000.000',
    notes: 'Tidak ada daftar peserta, gedung acara tidak ditemukan di peta, tapi diminta transfer malam ini juga.',
    isValid: false,
    reason: 'Indikasi kuat vendor fiktif / invoice ganda mendesak tanpa verifikasi acara.',
  },
];

export const BOSS_CHAT_SCENARIOS: BossChatScenario[] = [
  {
    chat: 'Tolong deck presentasi 85 halaman diubah font-nya jadi Comic Sans semua ya malam ini. Kita kan keluarga! 🙏',
    time: '23:42 WIB',
    politeReply: 'Siap Pak/Bu, segera saya sesuaikan sesuai arahan malam ini 🙏✨',
    savageReply: 'Gaji UMR disuruh kerjaan direktur, keluarga kok hobi menyiksa!',
  },
  {
    chat: 'Revisi kemarin kayaknya lebih bagus versi pertama banget deh (V1). Balikin ke V1 tapi tambahin animasi naga 3D ya sebelum subuh!',
    time: '00:15 WIB',
    politeReply: 'Baik Pak/Bu, noted dengan penuh semangat! Segera saya eksekusi 🙏🔥',
    savageReply: 'Bapak kira laptop kantor ini studio animasi Hollywood?!',
  },
  {
    chat: 'Sebelum pulang matikan AC, kunci pintu, sama buatkan laporan proyeksi 5 tahun ke depan ya. Singkat aja 40 halaman.',
    time: '01:08 WIB',
    politeReply: 'Siap laksanakan Pak/Bu, terima kasih atas kepercayaannya 🙏😊',
    savageReply: 'Saya staf operasional Pak, bukan peramal masa depan!',
  },
  {
    chat: 'Kok di CCTV meja kamu agak berantakan? Sambil nunggu render selesai, sekalian lap kaca ruang meeting ya biar kinclong.',
    time: '02:19 WIB',
    politeReply: 'Siap Pak/Bu, segera saya rapikan demi kenyamanan kantor bersama 🙏',
    savageReply: 'Sekalian aja Pak saya ngepel satu gedung SCBD sampai subuh!',
  },
  {
    chat: 'Besok jam 07.00 kita meeting sarapan sama investor ya. Oh iya, materi barunya belum saya kirim, coba kamu nebak dulu maunya apa.',
    time: '00:47 WIB',
    politeReply: 'Siap Pak/Bu, saya siapkan draft kerangka awal sambil menunggu arahan 🙏📊',
    savageReply: 'Maaf Pak, skill telepati belum masuk deskripsi kerja pas tanda tangan kontrak.',
  },
  {
    chat: 'HRD lagi evaluasi loyalitas nih. Coba status WA kamu tulis "Lembur itu Ibadah" biar direksi adem bacanya.',
    time: '01:33 WIB',
    politeReply: 'Baik Pak/Bu, fokus saya malam ini menyelesaikan target kerja dulu ya 🙏💼',
    savageReply: 'Ibadah dapat pahala Pak, lembur tak berbayar cuma dapat asam lambung!',
  },
  {
    chat: 'Klien minta aplikasi web kantor punya tombol "Auto Kaya" sebelum jam 6 pagi. Gampang kan cuma tambah satu tombol?',
    time: '02:04 WIB',
    politeReply: 'Noted Pak/Bu, saya petakan dulu cakupan teknis & timeline realistisnya ya 🙏🛠️',
    savageReply: 'Kalau tombol itu beneran ada, saya udah pencet dari tahun lalu Pak!',
  },
  {
    chat: 'Maaf baru balas chat izin sakitmu kemarin. Kebetulan sekarang lagi butuh orang, jadi masuk aja ya hitung-hitung olahraga.',
    time: '23:55 WIB',
    politeReply: 'Terima kasih perhatiannya Pak/Bu, kondisi saya saya pantau terus demi kelancaran tim 🙏',
    savageReply: 'Tipes bukan lari pagi Pak, dokter aja geleng-geleng baca chat ini!',
  },
  {
    chat: 'Laptop kantor lemot? Coba sambil dikipas pakai map plastik, budget upgrade baru turun kalau target Q4 tembus 300%.',
    time: '01:51 WIB',
    politeReply: 'Siap Pak/Bu, saya optimalkan dulu cache & file kerja agar tetap lancar 🙏💻',
    savageReply: 'Ini kipas prosesor udah teriak minta pensiun dini Pak!',
  },
  {
    chat: 'Weekend besok kita ada "Gathering Wajib Tidak Dibayar" di Puncak jam 5 pagi. Yang absen dianggap kurang cinta perusahaan!',
    time: '03:12 WIB',
    politeReply: 'Baik Pak/Bu, terima kasih infonya, saya sesuaikan jadwal dengan kondisi kerja 🙏',
    savageReply: 'Cinta perusahaan nggak bisa dipakai bayar cicilan motor Pak!',
  },
  {
    chat: 'Barusan saya kepikiran ide brilian di kamar mandi! Ubah seluruh tema warna jadi hijau neon biar "fresh" kayak jeruk nipis.',
    time: '02:44 WIB',
    politeReply: 'Ide menarik Pak/Bu! Saya buatkan preview satu slide pembanding dulu ya 🙏🎨',
    savageReply: 'Mata tim QA belum tentu selamat melihat hijau neon jam 3 pagi Pak!',
  },
  {
    chat: 'Kenapa belum centang biru padahal sudah 12 detik sejak saya chat? Kamu ketiduran di pantry ya?',
    time: '03:38 WIB',
    politeReply: 'Maaf Pak/Bu, baru saja selesai verifikasi data laporan di meja sebelah 🙏📄',
    savageReply: 'Saya ke toilet 1 menit Pak, masa harus live streaming juga?!',
  },
];

export const INBOX_WORK_EMAILS: InboxEmailScenario[] = [
  {
    sender: 'Divisi Finance & Audit',
    subject: '[URGENT] Lampiran Rekap Lembur & Slip Pajak Q4',
    preview: 'Mohon diverifikasi sebelum jam 06:00 WIB agar transfer gaji tidak tertunda.',
    isSpam: false,
  },
  {
    sender: 'Operasional Gedung Lantai 13',
    subject: 'SOP Keamanan Lift & Absensi Shift Malam',
    preview: 'Pastikan tap kartu akses & matikan panel AC sebelum meninggalkan lantai.',
    isSpam: false,
  },
  {
    sender: 'Client Utama Corp',
    subject: 'RE: Revisi Final Deck Presentasi Besok Pagi',
    preview: 'Tolong kirimkan versi PDF ter-approve sebelum rapat komite jam 08.30 WIB.',
    isSpam: false,
  },
  {
    sender: 'Tim DevOps & Infrastruktur',
    subject: '[P1] Jendela Maintenance Sertifikat SSL Portal',
    preview: 'Catat kode verifikasi deploy sebelum sesi backup otomatis pukul 05.00 WIB.',
    isSpam: false,
  },
  {
    sender: 'Legal & Kepatuhan Kantor',
    subject: 'Draft Addendum Kontrak Vendor Logistik Q1',
    preview: 'Periksa pasal denda keterlambatan pada halaman 4 sebelum diserahkan ke VP.',
    isSpam: false,
  },
  {
    sender: 'Resepsionis & Kurir Lobi',
    subject: 'Konfirmasi Paket Dokumen Asli Bank Mitra',
    preview: 'Berkas bermaterai sudah tiba di loker lantai 1 untuk ditandatangani pagi ini.',
    isSpam: false,
  },
  {
    sender: 'HRD Payroll Resmi (@perusahaan.co.id)',
    subject: 'Validasi Rekening Tunjangan Shift Malam',
    preview: 'Cocokkan 4 digit akhir rekening payroll di portal internal tanpa memasukkan OTP.',
    isSpam: false,
  },
  {
    sender: 'Komite K3 & Keselamatan Kerja',
    subject: 'Laporan Inspeksi Jalur Evakuasi Darurat',
    preview: 'Mohon arsipkan checklist pintu darurat tiap lantai untuk audit pagi.',
    isSpam: false,
  },
  {
    sender: 'Project Manager - Tim Produk',
    subject: 'Handover Notes Shift Malam -> Tim Pagi',
    preview: 'Cantumkan status bug blocker terakhir agar tim pagi langsung mengeksekusi.',
    isSpam: false,
  },
];

export const INBOX_SPAM_EMAILS: InboxEmailScenario[] = [
  {
    sender: 'KOPERASI_CEPAT_CAIR@pinjol-gaib.xyz',
    subject: '🎁 Selamat Anda Dapat Undian Pinjol Tanpa Bunga Rp 50 Juta!',
    preview: 'Cukup upload foto KTP & lanyard kantor, langsung cair dalam 3 detik!',
    isSpam: true,
  },
  {
    sender: 'HRD_PALSU_SUPPORT@hrd-bodong.net',
    subject: '🚨 DARURAT: Gaji Anda Dibekukan! Klik Link Verifikasi Password',
    preview: 'Masukkan PIN M-Banking & kode OTP WA Anda di bit.ly/gaji-hangus-13.',
    isSpam: true,
  },
  {
    sender: 'Pangeran_Nigeria_SCBD@mail-spam.co',
    subject: '💸 Warisan Komisaris Rp 12 Miliar Menunggu Anda Malam Ini',
    preview: 'Transfer biaya admin Rp 500rb dulu via e-wallet untuk mencairkan dana hibah.',
    isSpam: true,
  },
  {
    sender: 'Promo_Tiket_Resign@virus-trojan.id',
    subject: '🔥 GRATIS Voucher Resign Instan & Liburan Bali (Download .EXE)',
    preview: 'Buka lampiran Surat_Resign_Auto_Kaya.exe sekarang juga di komputer kantor!',
    isSpam: true,
  },
  {
    sender: 'Admin_Pajak_Kilat@tagihan-palsu.ru',
    subject: '⚠️ Denda Tunggakan Absensi Rp 4.800.000 — Unduh Slip_Virus.zip',
    preview: 'Jika tidak membuka macro Excel dalam 10 menit, akun kantor akan disita.',
    isSpam: true,
  },
  {
    sender: 'Crypto_Direksi_VIP@airdrop-tipu.io',
    subject: '🚀 Token "LEMBURCOIN" Naik 9000%! Hubungkan Dompet Anda',
    preview: 'Masukkan 12 kata seed phrase tabungan Anda untuk klaim bonus akhir tahun.',
    isSpam: true,
  },
  {
    sender: 'IT_HELPDESK_CLONE@gmai1-support.com',
    subject: '🔧 Update Wajib WiFi Kantor (Install Sertifikat_MataMata.bat)',
    preview: 'Matikan antivirus kantor lalu jalankan skrip agar koneksi lembur ngebut.',
    isSpam: true,
  },
  {
    sender: 'Biro_Jodoh_Korporat@cinta-scam.biz',
    subject: '💘 Seorang VP Misterius Lantai 18 Mengagumimu Diam-Diam',
    preview: 'Login pakai email & password SSO kantor untuk melihat profil lengkapnya!',
    isSpam: true,
  },
  {
    sender: 'Undian_Kulkas_Kantor@hadiah-hoax.pw',
    subject: '🎉 Karyawan Ter-Lembur Menang Emas Batangan 100 Gram!',
    preview: 'Klik link aneh ini & izinkan akses remote desktop agar hadiah dikirim.',
    isSpam: true,
  },
];

export const URGENT_EMAILS: InboxEmailScenario[] = [...INBOX_WORK_EMAILS, ...INBOX_SPAM_EMAILS];

export const MEETING_CALL_SCENARIOS: MeetingCallScenario[] = [
  {
    prompt: 'Bisa join call revisi 15 menit lagi? Penting!',
    context: 'Google Meet Dadakan — Klien & Direksi sudah standby di lobby call',
    options: [
      {
        text: 'Siap Pak/Bu, saya finalkan summary deck & angka revisinya dulu agar call 15 menit lagi langsung solutif 🙏📊',
        isDiplomatic: true,
        feedback: '✅ Jawaban korporat elegan! Bos terkesan & tidak jadi mengomel.',
      },
      {
        text: 'Waduh Pak, saya baru nyeduh Indomie kuah di pantry, nanti ketumpahan keyboard pas share screen.',
        isDiplomatic: false,
        feedback: '⚠️ Terlalu jujur! Bos mencatat alasan mie instan ke evaluasi KPI!',
      },
      {
        text: 'Ini sudah tengah malam Pak! Bahkan hantu gedung aja sudah jam pulang kerja!',
        isDiplomatic: false,
        feedback: '🚨 Hampir kena SP-2! Pilih alasan korporat yang lebih diplomatis!',
      },
    ],
  },
  {
    prompt: 'Klien minta ubah warna tombol utama jadi lebih "pop" dan elegan sekarang juga!',
    context: 'Panggilan Mendadak Teams — Status Bos: "Typing..."',
    options: [
      {
        text: 'Baik Pak/Bu, 15 menit lagi saya join dengan 3 opsi palet warna siap approve di layar 🙏🎨',
        isDiplomatic: true,
        feedback: '✅ Proaktif & elegan! Bos puas tanpa memperpanjang lembur.',
      },
      {
        text: 'Laptop saya lagi kesurupan Pak, barusan ngetik sendiri "TOLONG PULANG".',
        isDiplomatic: false,
        feedback: '⚠️ Bos mengira kamu halu kebanyakan kopi! Pilih alasan profesional!',
      },
      {
        text: 'Ganti warna doang ngapain call jam segini Pak? Chat WA aja kan bisa!',
        isDiplomatic: false,
        feedback: '🚨 Bos langsung membalas dengan tanda seru merah! Pilih jawaban diplomatis!',
      },
    ],
  },
  {
    prompt: 'Wajib on-cam ya 10 menit lagi biar klien lihat semangat tim lembur kita!',
    context: 'Undangan Call Tengah Malam — Wajib Kamera Menyala',
    options: [
      {
        text: 'Noted Pak/Bu, saya siapkan catatan poin revisi dan segera standby sebelum call dimulai 🙏💼',
        isDiplomatic: true,
        feedback: '✅ Elegan dan aman! Bos menganggapmu kandidat Karyawan Teladan.',
      },
      {
        text: 'Muka saya udah mirip poster horor lantai 13 Pak kalau on-cam jam segini.',
        isDiplomatic: false,
        feedback: '⚠️ Bos tidak suka candaan jam 1 pagi! Pilih jawaban korporat!',
      },
      {
        text: 'Maaf Pak, sinyal WiFi kantor cuma kuat buat kirim surat resign.',
        isDiplomatic: false,
        feedback: '🚨 HRD langsung melirik berkasmu! Pilih alasan yang lebih aman!',
      },
    ],
  },
  {
    prompt: 'Server demo klien mendadak timeout pas mereka coba klik tombol checkout jam 01.00!',
    context: 'Hotline Darurat Klien — VP Engineering Ikut Mendengarkan',
    options: [
      {
        text: 'Siap Pak/Bu, tim sudah mengisolasi log error dan menyiapkan rollback aman sebelum sesi cek ulang dimulai 🙏🛡️',
        isDiplomatic: true,
        feedback: '✅ Tenang & terstruktur! Klien merasa ditangani profesional.',
      },
      {
        text: 'Salah klien sendiri Pak, ngapain ngetes aplikasi jam segini pas server lagi tidur!',
        isDiplomatic: false,
        feedback: '🚨 Klien langsung eskalasi ke Direktur Utama! Pilih jawaban diplomatis!',
      },
      {
        text: 'Bentar Pak, saya lagi niup router WiFi pantry biar sinyalnya adem.',
        isDiplomatic: false,
        feedback: '⚠️ Jawaban tidak teknis membuat panik di call! Coba opsi profesional!',
      },
    ],
  },
  {
    prompt: 'Logo perusahaan di spanduk peluncuran kelihatan kurang besar! Bisa digandakan ukurannya?',
    context: 'Voice Note Panik Account Executive — Deadline Cetak Subuh',
    options: [
      {
        text: 'Baik Kak, saya sesuaikan hierarki visualnya supaya logo tetap menonjol tanpa merusak keterbacaan teks utama 🙏📐',
        isDiplomatic: true,
        feedback: '✅ Bahasa desain kelas tinggi! Klien setuju tanpa revisi ke-19.',
      },
      {
        text: 'Kalau digedein lagi, seluruh spanduk isinya cuma logo doang tanpa tulisan, Kak.',
        isDiplomatic: false,
        feedback: '⚠️ Terlalu sarkas di depan tim klien! Gunakan bahasa diplomatis!',
      },
      {
        text: 'Ini jam 2 pagi, cetak spanduknya juga percetakannya masih tutup kali!',
        isDiplomatic: false,
        feedback: '🚨 Bos langsung memotong bonus lembur kalau nada bicara begitu!',
      },
    ],
  },
  {
    prompt: 'Klien nanya apakah fitur laporan Excel bisa langsung disulap jadi AI Blockchain sebelum rapat jam 8?',
    context: 'Conference Call Mendadak — Klien Baru Baca Berita Teknologi',
    options: [
      {
        text: 'Kami catat antusiasmenya! Untuk rilis pagi ini kita fokus ke ekspor stabil dulu, lalu modul AI kita petakan di fase berikut 🙏🗺️',
        isDiplomatic: true,
        feedback: '✅ Seni berkata "tidak" ala konsultan top! Klien mengangguk setuju.',
      },
      {
        text: 'Yang Bapak sebut barusan itu tiga hal berbeda yang butuh 6 bulan riset, bukan semalam!',
        isDiplomatic: false,
        feedback: '⚠️ Terlalu blak-blakan di depan sponsor proyek! Haluskan bahasamu!',
      },
      {
        text: 'Boleh aja Pak, tapi harganya naik 10 kali lipat dan kerjanya tahun depan ya!',
        isDiplomatic: false,
        feedback: '🚨 Sales Manager langsung tersedak kopi! Pilih kalimat diplomatis!',
      },
    ],
  },
  {
    prompt: 'Slide presentasi investor halaman 12 angkanya beda Rp 500 perak sama lampiran PDF!',
    context: 'Panggilan Audit Mendadak — CFO Sudah Masuk Room',
    options: [
      {
        text: 'Terima kasih temuannya Bu/Pak, itu efek pembulatan desimal — segera saya sinkronkan di kedua dokumen agar konsisten 🙏🧮',
        isDiplomatic: true,
        feedback: '✅ Cepat, akurat, tanpa panik! CFO langsung memberi jempol.',
      },
      {
        text: 'Rp 500 perak mah cuma buat bayar parkir gerbang depan kantor Bu!',
        isDiplomatic: false,
        feedback: '🚨 Audit paling anti meremehkan selisih angka! Pilih jawaban profesional!',
      },
      {
        text: 'Saya tambahin aja Rp 500 dari dompet pribadi biar beres malam ini ya Bu?',
        isDiplomatic: false,
        feedback: '⚠️ Candaan garing di ruang CFO bikin suasana membeku!',
      },
    ],
  },
  {
    prompt: 'Investor luar negeri mau join call dadakan dan minta seluruh deck diterjemahkan ke 3 bahasa!',
    context: 'Zoom Call Lintas Zona Waktu — Timer Hampir Habis',
    options: [
      {
        text: 'Siap Pak/Bu, versi English ringkas sudah siap untuk sesi utama dan materi lokal menyusul rapi pasca-call 🙏🌐',
        isDiplomatic: true,
        feedback: '✅ Solusi bertahap yang realistis & menenangkan semua pihak!',
      },
      {
        text: 'Saya tinggal copy-paste semua ke Google Translate, nanti hasilnya aneh tanggung sendiri ya Pak!',
        isDiplomatic: false,
        feedback: '⚠️ Ancaman pasif-agresif bikin Bos naik darah! Pilih yang elegan!',
      },
      {
        text: 'Maaf Pak, bahasa Inggris saya malam ini sisa "Yes", "No", dan "Resign".',
        isDiplomatic: false,
        feedback: '🚨 HRD mencatat sikap tidak kooperatif! Pilih jawaban korporat!',
      },
    ],
  },
  {
    prompt: 'Video company profile musik latarnya dirasa kurang "nendang & futuristik", bisa ganti sebelum fajar?',
    context: 'Brief Tengah Malam Tim Brand — Bos Nunggu Link Render',
    options: [
      {
        text: 'Noted Pak/Bu, saya siapkan 2 track berlisensi resmi dengan tempo lebih dinamis agar tetap aman hak cipta 🙏🎵',
        isDiplomatic: true,
        feedback: '✅ Menjawab cepat sekaligus menjaga legalitas lisensi audio!',
      },
      {
        text: 'Nanti saya nyanyi a capella aja jadi backsound biar gratis & super nendang, Pak!',
        isDiplomatic: false,
        feedback: '⚠️ Bukan waktunya audisi di panggilan klien! Pilih opsi serius!',
      },
      {
        text: 'Telinga saya udah berdenging denger lagu yang sama 40 kali dari sore Pak!',
        isDiplomatic: false,
        feedback: '🚨 Keluhan terbuka saat call bikin nilai tim turun!',
      },
    ],
  },
  {
    prompt: 'Klien baru ingat mereka butuh dashboard versi cetak ukuran poster A0 buat dipajang jam 07.30!',
    context: 'Telepon Mendesak Tim Event — Kurir Cetak Menunggu File',
    options: [
      {
        text: 'Baik Pak/Bu, saya ekspor PDF resolusi tinggi CMYK siap cetak untuk metrik utama agar tetap tajam di ukuran A0 🙏🖨️',
        isDiplomatic: true,
        feedback: '✅ Cekatan & paham standar cetak! Bos merasa terselamatkan.',
      },
      {
        text: 'Dashboard web dicetak jadi poster gimana cara nge-klik filternya nanti Pak?!',
        isDiplomatic: false,
        feedback: '⚠️ Benar secara logika, tapi salah waktu saat Bos lagi panik!',
      },
      {
        text: 'Printer kantor cuma muat kertas A4, sisanya suruh klien nyambung pakai lakban ya Pak!',
        isDiplomatic: false,
        feedback: '🚨 Klien langsung mengeluh ke direksi! Pilih opsi yang aman!',
      },
    ],
  },
];

export const CLIENT_PANIC_CALLS = MEETING_CALL_SCENARIOS;

export interface LaptopScenarioSelection {
  invoice: InvoiceScenario;
  bossChat: BossChatScenario;
  workEmail: InboxEmailScenario;
  spamEmails: InboxEmailScenario[];
  inboxList: InboxEmailScenario[];
  meetingCall: MeetingCallScenario;
  meetingOptions: MeetingCallOption[];
}

export function selectLaptopScenarioSet(
  seed?: number | string,
  floor = 1,
  attempt = 0,
  gameType = 0
): LaptopScenarioSelection {
  const rng =
    seed !== undefined
      ? createSeededRng(`${seed}:laptop:${floor}:${attempt}:${gameType}`)
      : () => Math.random();

  const invoice = pickSeeded(INVOICE_SCENARIOS, rng);
  const bossChat = pickSeeded(BOSS_CHAT_SCENARIOS, rng);
  const workEmail = pickSeeded(INBOX_WORK_EMAILS, rng);
  const spamEmails = shuffleSeeded(INBOX_SPAM_EMAILS, rng).slice(0, 2);
  const inboxList = shuffleSeeded([workEmail, ...spamEmails], rng);
  const meetingCall = pickSeeded(MEETING_CALL_SCENARIOS, rng);
  const meetingOptions = shuffleSeeded(meetingCall.options, rng);

  return {
    invoice,
    bossChat,
    workEmail,
    spamEmails,
    inboxList,
    meetingCall,
    meetingOptions,
  };
}
