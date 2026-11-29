# Validasi v25.0.0 — Kursi G-13

Pemeriksaan pada 15 November 2026 memakai aplikasi browser dan harness yang mengimpor kode game. Laporan di artifacts/v25 mencatat metode setiap pemeriksaan.

| Bagian | Pemeriksaan |
|---|---|
| Bantuan pintu dan pilihan sasaran | Keyboard, klik, dan tiga ukuran layar pada kontrol/wayfinding sebenarnya. Pintu terbuka, pintu tertutup, sasaran di belakang, alasan akses terkunci, serta pilihan benda tanpa menjalankan aksi. Pemilihan lewat tombol diikuti E, pembaruan UI, crouch, ramp, dan reset kamera. controls-guide-report.json. |
| Bantuan pada kantor sebenarnya | N saat menghadap arah sebaliknya menunjukkan pintu selatan kantor. Mengganti gagang/kapur melalui tombol dan keyboard menunggu E. Label buka/lewati, keluar ke atrium, jeda, Save/Continue lulus. Segmen lanjutan driver lama ke resepsionis dikecualikan karena pengemudi mengulang toggle saat animasi pintu belum selesai. first-door-walk-report.json mencatat batas ini. Perjalanan penuh memakai driver aula pada baris berikut. |
| Penempatan bantuan pada HP | Posisi dekat kusen disiapkan sebagai fixture pada aplikasi lengkap. Tombol, label petunjuk, dan prompt interaksi sebenarnya diperiksa pada desktop, portrait, dan landscape, termasuk arah sebaliknya melalui Q. Batas elemen berada di dalam viewport dan tombol/label bantuan bebas dari prompt aktif. guide-visuals-report.json dan enam gambar guide-final. |
| Jalur aula dan panggung | Collider kampus, percetakan, operator, pintu, serta aula digabung. Jalur parkir–loket–kursi–panggung, set salah/benar, keluar lewat kait, dan jalur loading dock dua arah. W menaiki ramp dengan tinggi mata 1,65 ke 2,35 meter lalu turun lagi. Orientasi awal set disiapkan sebagai fixture. aula-layout-report.json. |
| Perjalanan di aplikasi lengkap | W, mouse, E, serta UI biasa dari kantor ke parkir, kaca loket, ramp/bilik, tuas set, bukaan fisik, lembar Laras, kait, selasar, dan loading dock. State dan navigator dibaca untuk mengemudi. Pose, waktu, sumber daya, serta progres misi tidak diubah oleh harness. Save/Menu, reload, dan Continue di bilik yang ditinggikan lulus. aula-walk-report.json. |
| Aturan kasus dan penunggu | Penampakan menunggu pandangan, kursi melipat, pemanggilan ulang, demonstrasi batas tiga sorot, putus/sambung lampu, jeda, pengejaran pada cahaya, persembunyian, mode Jelajah, pemulihan tertangkap, putaran terhalang, aba-aba salah yang dapat diperbaiki, daftar kru berulang, serta normalisasi simpanan. Tick 0,1 detik dipercepat pada scene modul dengan collider yang sebenarnya. aula-case-report.json. |
| Kasus lengkap | Posisi fisik bebas collider disiapkan dekat benda. E dan klik/tap menjalankan kasus pada desktop dan portrait, memakai waktu simulasi berjalan biasa. Contoh sorot parsial disimpan, reload/Continue, pelajaran selesai, set diputar, lembar diambil, urutan pertunjukan diselesaikan, daftar dibaca ulang setelah reload, dan dua pintu pulang tetap terbuka. Progres misi dan waktu tidak diubah oleh harness. case-integration-report.json. |
| Tampilan terkini dan landscape | Bilik memakai konsol tiga sakelar fisik. Menutup panel mengarahkan pandangan ke panggung, HUD berada di antara kontrol, kartu Continue menampilkan Kursi G-13, dan halaman tidak melebar pada 844 × 390. aula-final-ui-report.json. Pemeriksaan G-13 lewat kaca dengan H/F pada posisi fixture memperlihatkan sosok tanpa prompt menutupinya. g13-visual-report.json. |
| Audio tepuk tangan | AudioContext browser, buffer 1,8 detik, HRTF, koordinat sumber, caption arah, redaman dinding, jeda, mute, dan volume efek nol. Pemeriksaan mengukur graph dan sampel audio. applause-audio-report.json. |
| Simpanan sebelum v25 | Checkpoint bus v22 dari perjalanan biasa dan fixture terminal 23.55 dilanjutkan melalui Continue, disimpan, lalu dimuat dan disimpan ulang. Bab serta era pada beranda sesuai. resume-legacy-report.json. |

Build lengkap dan demo diperiksa melalui npm run build:all. Pengukuran FPS HP fisik serta playtest pemain baru memerlukan perangkat dan peserta langsung. Pengujian sentuh menggunakan emulasi browser.

Migrasi cache v24 ke v25 memakai siklus service worker sebenarnya. Rendering modul dinonaktifkan khusus pada harness siklus cache. Query kursi-v25 mengaktifkan index-B0SuWkDs.js, membuang cache offline lama, dan mempertahankan localStorage. cache-migration-report.json.

Paket final hasil kompilasi tanpa instrumentasi lulus pada desktop 1280 × 800, portrait 390 × 844, dan landscape 844 × 390. Seluruh 18 aset cocok dengan dist. Tombol bantuan, alasan prasyarat tujuan terkunci, dua catatan kapur, tujuan pribadi, jeda, reload, dan Continue lulus tanpa error JavaScript atau global debug. preview-report.json.

Worker 7eede69d-5449-4ff1-bb5c-e36c8c930160 aktif 100% melalui deployment e8175228-aa31-49fd-8b56-da3bbc22b188 sejak 15 November 2026 pukul 08.29 WIB. HTML publik memuat v25.0.0 dan index-B0SuWkDs.js. [Main Kursi G-13](https://lembur-terakhir.ariepologeek.workers.dev/?update=kursi-v25).

Paket Worker berisi 18 aset, source 1.302.504 byte, dan script terkompresi 984.934 byte. SHA-256 0668ced67a5a9fa787fb999a6dd8fc2493c0061201f23e145a672d17f550d6a2.

Alamat publik lulus pada desktop, portrait, dan landscape melalui aplikasi hasil kompilasi tanpa instrumentasi. Seluruh 18 aset publik cocok byte demi byte dengan dist. Bantuan pintu, alasan prasyarat, denah aula, dua tanda/catatan kapur, tujuan pribadi, jeda, dan reload/Continue lulus tanpa error JavaScript. public-report.json dan validation-summary.json.

Cadangan sebelum pengerjaan tersedia di artifacts/v25/before-v25-source.tar.gz dan before-v25-worker.mjs. Versi Worker sebelumnya adalah 24a41ca0-4e10-47e4-a7ed-5dbc08913e12.
