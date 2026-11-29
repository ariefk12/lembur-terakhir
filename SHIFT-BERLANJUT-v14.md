# Lembur Terakhir v14 — Shift Berlanjut

Pembaruan ini menyelesaikan sembilan pekerjaan lanjutan: checkpoint, jeda, optimasi resolusi, keseimbangan resource, panduan kontekstual, audio spasial, aktivitas divisi, reaksi rekan, dan variasi evakuasi. Beranda tetap ringkas; fitur tambahan dibuka saat dibutuhkan.

## Cara memakai fitur baru

- **Jeda / P** menghentikan waktu, resource, AI, audio, dan timer mini-game. Berpindah tab atau kehilangan fokus otomatis menjeda permainan. Kembali ke game memerlukan tombol **Lanjutkan**.
- Pilih **Simpan & kembali ke menu**, lalu **Lanjutkan** di beranda untuk meneruskan shift. Autosave berjalan berkala dan setelah tindakan. Simpanan berlaku pada browser/perangkat dan alamat yang sama.
- Datangi meja kerja **HRD**, **Direksi**, **Creative**, atau **Meeting** dan tekan **E / Interaksi**. Masing-masing punya aktivitas, bonus, dan catatan cerita. Semuanya opsional; revisi laptop tetap wajib.
- **Settings → Sesuaikan resolusi otomatis** menyesuaikan resolusi saat frame rate turun dan memulihkannya setelah stabil. Pilihan kualitas grafis tetap bisa diatur manual. Pembacaan FPS hanya muncul di Settings.
- **Settings → Tampilkan panduan shift pertama** membuka kembali petunjuk singkat laptop → periksa kantor → pilih jalan keluar. Panduan bisa ditutup dan disembunyikan oleh Mode Fokus.
- Interkom menawarkan evakuasi normal atau blackout. Baca pengarahan: seed kini menentukan lokasi rekan, rute pengawas, dan karakter operasi. Menu Evakuasi menunjukkan lokasi rekan yang sesuai shift.

## Progres yang disimpan

Checkpoint menyimpan lantai, anomali, posisi pemain, posisi pengikut/pengawas, pintu termasuk bukaan sebagian, resource, revisi, bantuan rekan, krisis, investigasi, evakuasi, panel listrik, CCTV/radio, aktivitas divisi, tutorial, dan penghitung shift. Kunci hadiah dipulihkan sehingga aktivitas yang telah dibayar tidak bisa diklaim ulang di lantai yang sama.

Mini-game, percakapan, dan urutan panel yang belum selesai dimulai ulang saat checkpoint dimuat. Audit bos dimulai dari ronde pertama. Gambar foto tidak disimpan ke checkpoint agar penyimpanan tetap kecil; jumlah foto/bukti dan klaim bonus tetap tersimpan. Simpanan dibuat sebelum keluar lewat menu; menutup paksa browser dapat kehilangan beberapa detik sejak autosave terakhir.

Saldo profil tetap menjadi sumber utama. Checkpoint dengan versi/data tidak valid atau profil finansial yang tidak cocok ditolak, tanpa memundurkan saldo. Shift Daily dari tanggal sebelumnya boleh diteruskan, tetapi tidak menggantikan skor Daily hari ini. Shift baru mengganti checkpoint; kemenangan/kekalahan mengakhirinya.

## Aktivitas divisi

| Ruangan | Aktivitas | Hasil |
| --- | --- | --- |
| HRD | Pilih kebijakan jadwal: pemulihan atau rotasi | Rp6.000 +7 kewarasan, atau Rp12.000 +2 kewarasan |
| Direksi | Pecahkan nomor agenda tiga digit dari petunjuk A–B–C | Rp14.000 +2 kewarasan |
| Creative | Urutkan empat tahap pekerjaan berdasarkan brief | Rp10.000 +3 kafein |
| Meeting | Pilih agenda penting dalam batas waktu rapat | Rp8.000 +3 kewarasan +4 kafein |

Jawaban salah memberi umpan balik dan bisa dicoba kembali. Hadiah hanya sekali per ruangan per lantai dalam shift. Soal deterministik mengikuti seed tersendiri, tanpa mengubah pemilihan 80 anomali.

## Atmosfer, variasi, dan resource

Langkah serta ketukan pintu mengikuti arah dan jarak sumber suara. Dinding atau pintu tertutup meredam suara; membuka pintu mengubah akustiknya. Suara berbagi pengaturan mute dan jeda, dengan maksimum delapan suara spasial aktif.

Mira, Anton, dan Tia bereaksi terhadap listrik padam, ancaman dekat, serta pintu yang menghambat perjalanan. Gerakan dan komentar dibatasi agar tidak membanjiri layar. Lokasi menunggu memiliki enam kemungkinan ruangan: HRD/Direksi, Creative/Meeting, Istirahat/Pantry. Seed juga memilih tiga rute dan tiga profil operasi dengan perbedaan waktu persiapan, sensitivitas suara, serta kecepatan pengikut. Pintu dan jalur fisik tetap berlaku.

Kafein normal turun 0,22 poin/detik; Sprint 0,32; Daily 0,25; Endless meningkat bertahap sampai 0,36. Operasi aktif memberi faktor 0,8 dan berlari menambah 0,12. Solidaritas tim tetap memberi penghematan. Kehabisan kafein mengurangi kewarasan 0,65 poin/detik. Kopi/vending tetap berguna; menunda tanpa suplai tetap berisiko.

Resolusi otomatis memiliki empat tingkat: 100%, 85%, 70%, dan 55% dari batas kualitas. Sampel frame yang dijeda, tersembunyi, atau sedang berpindah lantai diabaikan. Render target efek visual ikut diubah, sehingga penurunan resolusi juga mengurangi beban render scene. Kamera bukti tetap menghasilkan gambar saat buffer tidak dipertahankan antar-frame.

## Pemeriksaan dan batas pengujian

Snapshot sebelum perubahan: `backups/lembur-terakhir-before-swarm-v14-2026-11-13.tar.gz` di workspace Codex. Skrip dan laporan tersedia di folder workspace yang sama; laporan rilis gabungan berada di `artifacts/v14-release-verification.json`.

Pemeriksaan mencakup validasi checkpoint rusak, pemulihan progres/hadiah/aktor/pintu, jeda timer laptop dan audio, aktivitas empat ruangan, tutorial, varian evakuasi melalui jalur fisik, akustik pintu, serta perubahan ukuran buffer render dan foto pada kualitas medium/high. Keseimbangan diuji dengan simulasi resource untuk empat mode; ini bukan pengukuran durasi pemain manusia.

Uji perangkat memakai Chromium desktop dan emulasi layar sentuh portrait/landscape. Sesuai arahan pengguna, pengujian dilanjutkan tanpa HP fisik; panas, konsumsi baterai, dan FPS pada HP nyata belum diukur. Checkpoint lokal bukan sinkronisasi lintas perangkat.
