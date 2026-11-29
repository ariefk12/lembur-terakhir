# Validasi v21.0.0 — Jalan Pulang

Tanggal: 14 November 2026. Seluruh sebelas improvement telah diimplementasikan untuk episode solo. Pengujian otomatis dan pemeriksaan publik dicatat terpisah dari pengujian manusia/perangkat nyata.

## Pemeriksaan yang lulus

| Bagian | Bukti dan batas metode |
|---|---|
| Build lengkap dan demo | `npm run build:all` lulus TypeScript dan kedua build. Demo memakai graph terpisah yang diperiksa plugin build. |
| Puzzle dan variasi | 240 seed, 9.728 tindakan, tiga cabang log, sembilan target tekanan, dan 62 pola antena. Solusi tekanan unik pada rentang kedua katup 0–4; hadiah dan urutan tindakan diperiksa. |
| Horor dan stealth | Pengatur ritme, satu penyerang, pertanda, jeda aman, gerak Jelajah, serta variasi patroli diuji. Crouch/peek dan pemilihan benda diuji dengan kontrol browser dan collider nyata. |
| Tiga keputusan ending | Fixture fisik mencapai Pulang Bersama, Whistleblower, dan Resign Elegan melalui episode, area luar, serta lobi. Fixture memindahkan posisi untuk memeriksa benda dan mempercepat simulasi; bukan playtest manusia. |
| Ikut/Tunggu/Berlindung | Perintah dan posisi bertahan setelah reload. Saat pemain masih di rooftop, tiga rekan berkumpul dekat pemain dan tetap belum aman; mereka baru dinyatakan aman setelah pemain masuk helipad dan mereka berjalan ke titik aman. |
| Perjalanan produksi dengan kontrol biasa | Mouse/W/E/C/Ctrl/Z dan UI menyelesaikan jalur Studio, B2, rooftop, pengawalan, gang, gerbang, halte, dan lobi sampai Pulang Bersama. Setelah menemukan masalah Bayu menghalangi lorong, perjalanan dilanjutkan dari checkpoint sah yang disimpan melalui UI. Tidak mengubah posisi, sumber daya, jawaban, atau waktu simulasi. |
| Rekan memberi jalan | Repro checkpoint perjalanan biasa membuktikan pemain dapat berjalan melalui lorong setelah Bayu menepi. Tugas asli, target menepi, pause, percakapan, dan reload dipertahankan. |
| Checkpoint | Putaran katup parsial, rekan bersembunyi, surat jalan luar, dan lobi dimuat ulang. Pengujian tambahan di bawah pipa mempertahankan posisi serta crouch; berdiri ditolak sampai pemain keluar dari bawah pipa. |
| Album dan tiga slot | Slot independen, konfirmasi penggantian, migrasi simpanan lama, cadangan rusak/valid, watermark hadiah, dan saldo profil diuji. Gambar, catatan, sematan, hubungan bukti, dan penghapusan gambar diuji setelah reload, termasuk batas kuota. |
| Area luar dan penunggu | Pandangan dihentikan collider/pintu; tutupan dan tempat berteduh berfungsi; peringatan mendahului sergapan; area berbeda tidak mengaktifkan ancaman. Semua stasiun dan jalur wajib dapat didekati, termasuk boarding angkutan. |
| Responsif dan sentuh | Desktop, portrait 390×844, landscape 844×390; kontrol postur, pilihan panel, tas, album, slot, dan denah diperiksa. HUD landscape dipindah agar tidak menutupi statistik dan kontrol gerak/interaksi. |

Laporan dan screenshot berada di `artifacts/v21`. Metode perjalanan kontrol biasa dijelaskan di `real-input-report.json`; fixture tiga ending ada di `integration-*-report.json`. Modul persistence mempunyai laporan storage/UI/game terpisah dalam subfolder `persistence`.

## Publikasi

Worker publik: `f55348f2-1998-48aa-86c3-39c28aca901d`, aktif 100% pada alamat yang sama. Paket Worker SHA-256: `96484a48229f233acd5be93cca4810c52c070313b289c00282a42f5451108d6f`.

Alamat pembaruan: https://lembur-terakhir.ariepologeek.workers.dev/?update=jalanpulang-v21.

Verifikasi checksum seluruh 18 aset dan migrasi service worker v20.0.1→v21.0.0 sudah lulus; cache lama diganti dan data lokal tetap ada. Pemeriksaan UI publik tanpa penyisipan akses game juga lulus pada desktop 1280×800, portrait 390×844, dan landscape 844×390: Mulai → slot → hantu terlihat → foto → gambar dan catatan album tetap ada setelah reload/Lanjutkan. Empat tab denah, postur, dan tata letak kontrol diperiksa; tidak ada error JavaScript. Hasil lengkap dicatat pada `public-report.json`. Identitas publikasi dan manifest tersimpan di `deployment.json`. Cadangan source/Worker sebelum v21 tersedia pada folder yang sama.

## Belum dinyatakan lulus

- **HP fisik:** runtime iPhone dicoba. Xcode yang sudah terpasang berhasil dijalankan dengan lingkungan proses, tanpa mengubah konfigurasi developer sistem. Perangkat yang dikonfigurasi belum terdeteksi tersambung, sehingga runtime tidak mencapai READY. Tidak ada angka FPS HP fisik yang diklaim.
- **Playtest lima pemain baru:** belum dilakukan. Agen/perjalanan otomatis tidak dihitung sebagai peserta manusia.
- **Target 30 FPS pada dua HP dan durasi pemain 15–25 menit:** tetap memerlukan pengukuran pada perangkat/pemain yang dicatat. Waktu simulasi driver tidak menggantikan durasi manusia.
- **Kooperasi:** tetap opsi terpisah, sesuai batas lingkup pekerjaan ini.
