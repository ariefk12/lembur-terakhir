# Validasi v23.0.0 — Sebelum Subuh

Pengerjaan pada 15 November 2026. Delapan fitur pada ROADMAP-v23.md telah diimplementasikan. Laporan pemeriksaan berada di artifacts/v23.

| Bagian | Hasil dan metode |
|---|---|
| Rute dan pembukaan | 210 kasus rute, termasuk akses terkunci, daya, lift, jalur pintas percetakan, dan selasar berbentuk L. Kontrol tujuan denah diuji pada 1280px, 390px, dan 844px. onboarding-domain-report.json. |
| Pintu pertama | Perjalanan game lengkap dengan W/mouse/E/C dari kantor ke atrium hingga membaca buku resepsionis. Driver membaca keadaan/navigasi dan tidak mengubah posisi, waktu, jawaban, atau sumber daya. Sosok yang sama difoto, umur adegan berhenti saat jeda, serta pose/adegan/tujuan bertahan setelah Save/Menu dan reload. first-door-walk-report.json. |
| Jejak dan foto percetakan | 23 pemeriksaan domain mencakup dua jalur jejak berbeda, sepatu kering, tapak terhalang, penguapan, data rusak, serta arah/jarak foto. printworks-domain-report.json. |
| Percetakan dalam game | Desktop dan portrait memakai posisi awal kantin serta posisi di tiap benda sebagai fixture yang dinyatakan. W menyeberangi jembatan, E/UI membuka pintu, foto disejajarkan dengan tombol bantuan, laci tercatat di album. Navigasi collider memverifikasi putaran selasar balik. Checkpoint kamar gelap mempertahankan posisi dan kedua pintu setelah reload. printworks-browser-report.json. |
| Pencarian penunggu | Fixture dua rangkaian tapak dan percepatan panggilan update membuat penunggu bergerak pada collider sebenarnya sampai dua titik akhir berbeda. Pertemuan awal dilindungi sepuluh detik. printworks-search-report.json. |
| Aturan terminal | 100 seed, 300 akhir perjalanan, 3.000 normalisasi simpanan, dan 1.500 penolakan data rusak. terminal-domain-report.json. |
| Perjalanan terminal | Scene tersendiri dimainkan lewat W/mouse dan tombol I/benda dekat. Ketiga pembuka mencapai akhir melalui petugas masa lalu, kait, jam masa kini, catatan peron, dan pemulihan nama. Harness memajukan simulasi secara eksplisit pada 60 Hz. Posisi dan progres dihasilkan lewat kontrol. Kedua waktu disimpan/dipulihkan, catatan menghentikan simulasi, dan UI 390px diuji. terminal-world-report.json. |
| Integrasi terminal dan slot | Pembukaan akses Bus dibuat sebagai fixture, lalu menu/slot dan E pada posisi fisik yang disiapkan dipakai untuk ketiga riwayat. Reload saat 23.55 mempertahankan kait, era, dan posisi. Simpanan berikutnya berhasil, catatan menghentikan waktu, ketiga perjalanan tamat, dan saldo/kemenangan profil sesuai nilai awal. integration-report.json. |

Build lengkap dan demo lulus melalui npm run build:all. Pemeriksaan domain, browser, dan regresi di atas mencatat metode serta batas masing-masing. Foto percetakan juga diuji pada portrait/landscape, termasuk ukuran kanvas dan sasaran tombol Tas/Denah, pada printworks-photo-layout-report.json.

Regresi episode v22 Siarkan Bukti lulus sampai ending Whistleblower melalui 87 tindakan E/menu dan lima pemulihan checkpoint. Posisi awal/pendekatan memakai fixture yang dinyatakan. Tidak ada error JavaScript. Laporan v22-regression-integration-expose-report.json.

Migrasi service worker v22 ke v23 lulus pada entry akhir index-B-bq-kiL.js. Halaman yang dikontrol cache v22 beralih melalui query subuh-v23, menghapus cache offline lama, dan mempertahankan localStorage. Modul render ditekan oleh harness agar pemeriksaan mengukur siklus service worker. Laporan cache-migration-report.json.

Paket akhir berisi 18 aset. Worker SHA-256 fa2b933876375f90b6a825fb9bc4b955f7551e6df8d2097e12f42d9a47dfaa7c, ukuran source 1.253.980 byte, ukuran script terkompresi 948.185 byte. Worker f5462a87-962d-4f6c-ba34-023ac421b2ab aktif 100% melalui deployment d4ef48ac-0137-4fed-acfa-b25f64f6027b sejak 15 November 2026 pukul 07:23 WIB. [Main v23.0.0](https://lembur-terakhir.ariepologeek.workers.dev/?update=subuh-v23).

Pemeriksaan preview memakai hasil kompilasi tanpa instrumentasi pada desktop 1280 × 800, portrait 390 × 844, dan landscape 844 × 390. Start/slot, tujuan pribadi denah, penghapusan tujuan, dan reload/Continue lulus pada ketiganya. Seluruh 18 aset dibandingkan dengan dist. Panel percetakan juga diuji membuka Tas/Denah secara nyata dan tidak bertumpuk dengan panel kebisingan pada desktop/portrait. Laporan preview-report.json dan print-hud-report.json. Pemeriksaan alamat publik juga lulus pada ketiga ukuran layar, memakai aplikasi hasil kompilasi tanpa instrumentasi. Seluruh 18 aset publik cocok dengan dist, tujuan denah bertahan setelah reload/Continue, dan tidak ada error JavaScript. Laporan public-report.json dan validation-summary.json.

Sasaran minimal empat dari lima pemain baru menemukan resepsionis dan penampakan dalam 90 detik masih memerlukan playtest manusia. Uji browser sentuh memakai emulasi. iPhone fisik tetap ditunda sesuai jawaban pengguna, sehingga FPS perangkat fisik belum diukur.

Cadangan v22 sebelum pengerjaan ada di artifacts/v23/before-v23-source.tar.gz dan before-v23-worker.mjs. Versi Worker v22 sebelumnya adalah 14bb677c-0884-49f1-8fcc-2a99be23b3a8.
