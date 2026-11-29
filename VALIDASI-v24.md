# Validasi v24.0.0 — Sambungan Terakhir

Pengerjaan pada 15 November 2026. Laporan di artifacts/v24 menyebut metode dan batas setiap pengujian.

| Bagian | Pemeriksaan |
|---|---|
| Ringkasan dan kapur | 300 kasus ringkasan dan 50 putaran simpanan, teks kejadian lama yang sesuai, bab bus/terminal/gedung, dua pintu berbeda, catatan aman, simbol dari kedua sisi, serta DOM pada tiga ukuran layar. resume-chalk-report.json. |
| Kapur dalam game | Posisi dekat kusen disiapkan sebagai fixture, lalu E dan UI mengubah dua pintu. Reload/Continue mempertahankan tanda, catatan, dan kejadian kapur pada beranda. E dari sisi seberang dan pintu kedua, hapus, serta simpan ulang lulus. chalk-integration-report.json. |
| Simpanan lama | Checkpoint bus dari perjalanan v22 dan checkpoint terminal 23.55 yang disiapkan sebagai fixture menampilkan bab yang sesuai. Dua putaran Continue/simpan/reload lulus. resume-legacy-report.json. |
| Ruang dan surat | 100 penyelesaian, 600 putaran normalisasi, data rusak, dan penukaran potongan. Driver W/mouse berjalan dari resepsionis melewati operator/lorong kabel ke meja, memakai E dan UI surat, lalu menyimpan susunan parsial. operator-letter-report.json. |
| Navigasi | Jalur baru dua arah dan akses utara–selatan koridor lama diperiksa melalui collider serta navigator sebenarnya. operator-navigation-report.json. |
| Surat pada HP | Susun/balik lewat UI biasa pada portrait 390 dan landscape 844, tanpa overflow horizontal. letter-final-layout-report.json. |
| Aturan telepon | 65 pemeriksaan domain mencakup dua penerima, normalisasi, demo aman, tiga fase lampu, jeda, cabut kabel, dan data rusak. telephone-domain-report.json. |
| Telepon dalam scene | E dan UI papan pada desktop/portrait, warning yang dipercepat melalui harness, demo bilik, pengejaran fisik dari posisi di samping pesawat, pembatalan, dan kedua hasil. letterReady disiapkan dalam pengujian modul. telephone-world-report.json. |
| Kasus lengkap | Posisi dekat benda disiapkan sebagai fixture, kemudian E dan UI menjalankan seluruh kasus tanpa mengubah progres atau waktu. Kedua pilihan lulus dari 101 ke 203, susunan parsial, reload, surat utuh, kirim pesan, ambil balasan, reload, dan baca ulang. Rotasi memakai jawaban fixture yang diketahui. case-integration-report.json. |
| Pembukaan lama | Kontrol W/mouse/E/C biasa dari kantor ke resepsionis, penampakan/foto, pause, Save/Menu, reload/Continue, dan tujuan denah lulus. Driver hanya membaca pose/navigasi. first-door-walk-report.json. |
| Suara telepon | AudioContext, buffer 1,2 detik, nada 660/880 Hz, HRTF, koordinat pesawat, caption, arah, mute/jeda/volume nol, jarak, dan redaman dinding lulus. Ini pengukuran graph/sampel browser. telephone-audio-report.json. |

Build lengkap dan demo lulus melalui npm run build:all. Preview hasil kompilasi tanpa instrumentasi lulus pada desktop 1280 × 800, portrait 390 × 844, dan landscape 844 × 390. Dua tanda/catatan pintu, tujuan pribadi, penghapusan tujuan, kejadian terakhir pada beranda, serta reload/Continue lulus pada ketiganya. Seluruh 18 aset cocok dengan dist. Laporan preview-report.json.

Migrasi cache v23 ke v24 lulus melalui siklus service worker nyata. Query sambungan-v24 mengaktifkan index-cRARn0n7.js, menghapus cache offline lama, dan mempertahankan localStorage. Render ditekan pada harness ini agar pemeriksaan mengukur siklus cache. Laporan cache-migration-report.json.

Worker 24a41ca0-4e10-47e4-a7ed-5dbc08913e12 aktif 100% melalui deployment c473ae5e-aec8-47f2-99ff-f5a32ec50877 sejak 15 November 2026 pukul 07:47 WIB. [Main Sambungan Terakhir](https://lembur-terakhir.ariepologeek.workers.dev/?update=sambungan-v24).

Paket Worker berisi 18 aset, 1.281.988 byte source, dan 969.433 byte terkompresi. SHA-256 02ae715cbb59405aafb70f442008469130015a26b33c53a0b10e057ece2d94d2. Alamat publik lulus pada desktop, portrait, dan landscape dengan aplikasi hasil kompilasi tanpa instrumentasi. Seluruh 18 aset publik cocok dengan dist. Dua catatan kapur, tujuan denah, kejadian terbaru pada beranda, dan reload/Continue lulus pada ketiganya tanpa error JavaScript. Laporan public-report.json dan validation-summary.json.

Cadangan sebelum perubahan tersedia di artifacts/v24/before-v24-source.tar.gz, before-v24-worker.mjs, dan before-v24-worker-manifest.json. Versi Worker v23 sebelumnya f5462a87-962d-4f6c-ba34-023ac421b2ab.

Uji browser sentuh memakai emulasi. Perangkat HP fisik belum tersedia sesuai jawaban pengguna. Target FPS perangkat dan playtest lima pemain baru memerlukan pemeriksaan langsung.
