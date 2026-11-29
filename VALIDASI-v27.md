# Validasi v27.0.0 — Tamu Kamar 307

Rilis dipublikasikan pada 15 November 2026 pukul 11.10 WIB ke [alamat utama](https://lembur-terakhir.ariepologeek.workers.dev/). Worker `lembur-terakhir` memakai versi `9ad3814a-0637-4cea-944b-4224b1d1ac74` pada 100% trafik. Deployment `96785470-eaad-4044-bbbc-5fa313339ba4` dikonfirmasi melalui API.

Entry akhir adalah `/assets/index-By7EC-Ls.js`, dengan 18 berkas dalam paket. Sumber Worker berukuran 1.362.892 byte dan gzip 1.030.743 byte. SHA-256 paket adalah `78010878bf756f3e0cf3b8676359e2c02c66b6abf12736f05550532d88c60cd9`.

## Pengujian

- `npm run build:all` serta pengemasan Worker lulus untuk game lengkap dan demo. Build mempertahankan peringatan ukuran chunk dan CSS font yang diselesaikan saat runtime. Seluruh berkas font disertakan dalam pemeriksaan aset.
- Domain penginapan lulus 613 assertion untuk progres, penolakan aksi, pengamatan penampakan, tiga ketukan, pemulihan setelah tertangkap, jendela unik, penutupan pintu 301 ketika pemain sudah menjauh, keberangkatan, kunci, dan normalisasi simpanan.
- Checkpoint, ringkasan beranda, dan slot diuji menggunakan fixture domain penginapan pada simpanan perjalanan v22 yang direkam dari permainan sebenarnya. Sembilan kelompok pemeriksaan mencakup simpanan lama, lantai atas, fase ketukan, petunjuk, tangga servis, keberangkatan, hasil selesai, serta penolakan data dan koordinat yang salah.
- Pengujian geometri memeriksa jalur antarruang, pintu tertutup, batas aperture, kedua ramp, jalur keberangkatan, serta keselarasan jam dan menara yang hanya cocok dari 302.
- Permainan dijalankan dari beranda memakai Jelajah dan kontrol W/mouse/E biasa hingga buku tamu, tangga tamu, lubang intip, kartu pos, kait servis, dan peron. Simpan/reload di lantai tiga mempertahankan tinggi kamera serta temuan. Setelah reload di peron, tangga servis dilalui kembali menuju lantai tiga. Run ini memakai durasi pengamatan 0,55 detik sebelum penyesuaian akhir menjadi dua detik.
- Alur kasus lengkap memakai mode Cerita, posisi berdiri yang bebas tabrakan sebagai fixture, serta tombol E dan UI sebenarnya. Tidak ada progres, waktu, atau sumber daya yang diubah melalui fixture. Pemain memeriksa jendela 301/303 sebelum 302, mengambil daftar, membuka servis, reload di lantai atas, memanggil Budi, menunggu keberangkatan pada kecepatan simulasi normal, membaca buku tamu, lalu reload hasil selesai.
- Regresi visual pada source akhir memuat simpanan asli dari alur tersebut. Penampakan diulang lewat E dan dilihat melalui aperture dengan durasi dua detik. Wajah dan pemandangan jendela diperiksa melalui screenshot. Model Budi setelah Continue berada di peron pada [32, 0, 11] dan kunci tetap tampak di rak.
- Integrasi Terminal–Penginapan lulus delapan pemeriksaan. Setup terminal memakai factory dan aksi domain yang sah sebagai fixture. Sesudah setup, portal, buku tamu, kait servis, keluar/masuk ulang, dan reload menggunakan E/UI sebenarnya. Seed, riwayat, era, dan kait terminal induk dipertahankan, dengan posisi kembali di peron.
- Modul Panel lulus uji hold, lepas, pointercancel, blur, dialog, keyboard K, dan sentuhan kedua. Pengujian aplikasi memeriksa peta kelima bab, gerak joystick sambil menahan Panel, mode tersimpan, serta rotasi layar. Build akhir diuji pada kantor dan penginapan melalui UI normal. J masih membuka jurnal. Simpanan penginapan selesai yang direkam sebelumnya dapat dilanjutkan dan menampilkan Budi, kunci, serta jam keluar 05.10 tanpa global debug.
- Pembaruan v26.1 ke v27 diuji menggunakan kedua aplikasi build dan service worker sebenarnya pada satu alamat lokal tetap tanpa query. Tombol beranda Terapkan pembaruan mengaktifkan versi baru. Checkpoint dan slot utama/cadangan tetap identik byte demi byte, cache lama dibersihkan, dan Bagasi lama dapat dilanjutkan.
- Seluruh 18 aset preview cocok byte demi byte dengan build akhir.

Pengujian langsung di alamat publik lulus untuk kantor, entri penginapan baru, tahan Panel/K, jurnal J, peta, pilihan mode, simpan/reload/Lanjutkan, serta simpanan penginapan selesai yang direkam dari alur kasus. Seluruh 18 aset publik cocok byte demi byte dengan build akhir. Tidak ada error JavaScript atau global debug. Laporan tambahan berada di `public-navigation-office-hotel-report.json` dan `public-asset-report.json`.

## Bukti dan batas

Laporan serta screenshot berada di `artifacts/v27`. Laporan utama adalah `hotel-domain-report.json`, `hotel-geometry-report.json`, `hotel-walk-report.json`, `hotel-case-report.json`, `hotel-visual-report.json`, `checkpoint-report.json`, `terminal-hotel-report.json`, `focus-peek-report.json`, `dev-navigation-report.json`, `preview-navigation-office-hotel-report.json`, `stable-update-report.json`, dan laporan aset. `validation-summary.json` mengumpulkan hasil akhir.

Pengujian browser memakai Chromium desktop dan emulasi sentuh HP. HP fisik serta FPS perangkat nyata belum diukur. Pengujian fixture posisi dan transisi dibedakan dalam metode laporan dari run berjalan biasa.

Salinan sumber serta Worker v26.1 tersedia di folder bukti. Versi rollback adalah `17e40694-a66b-4a6f-a599-8c04ff782b6a`. Tampilan Ringkas tetap dipilih melalui preferensi pemain, dengan tindakan tahan Panel atau K untuk membaca tujuan sementara.
