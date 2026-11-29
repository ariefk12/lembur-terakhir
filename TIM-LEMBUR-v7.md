# Lembur Terakhir v7.0 — Tim Lembur

Update gameplay 13 November 2026, melanjutkan visual update di project Antigravity yang sama.

## Isi update

Tiga rekan kerja baru membuat kantor lebih hidup, selain Mas Dika yang sudah ada:

| Rekan | Aktivitas & tampilan | Bantuan | Insentif |
| --- | --- | --- | --- |
| Mbak Sari, Finance | Duduk bekerja, hijab, dokumen & kalkulator | Susun tiga halaman di printer, lalu serahkan | Rp25.000 + 8% kewarasan |
| Raka, Creative | Duduk bekerja, kacamata, headphone & sketsa | Racik kopi susu di baki pantry, lalu antar | Rp20.000 + 6% kewarasan |
| Pak Bayu, Security | Berdiri berjaga, seragam, radio & senter | Uji urutan panel latihan K3, lalu lapor | Rp30.000 + 10% kewarasan |

Setiap karakter memiliki dialog, animasi napas/kerja, dan menoleh ketika pemain mendekat. Bantuan opsional: bicara langsung dengan orangnya, terima permintaan, kerjakan tiga langkah di stasiun, lalu kembali untuk menyerahkan hasil. Jurnal tidak bisa menerima atau mencairkan hadiah dari jauh. Kopi pesanan terlihat di tangan sampai diserahkan.

Jurnal **TIM LEMBUR** menampilkan lokasi, status, barang bawaan, jumlah bantuan, insentif dan solidaritas. Penanda S/R/B ditambahkan ke denah. Setiap bantuan meningkatkan solidaritas 20 poin; konsumsi kafein menjadi lebih lambat hingga 30% pada solidaritas 100. Solidaritas bertahan dalam satu shift. Enam bantuan dalam satu shift membuka lencana **Teman Seperjuangan**, tersimpan pada profil. Statistik bantuan juga tampil pada hasil akhir.

Hadiah tiap rekan hanya sekali per nomor lantai dalam satu shift, termasuk ketika lantai diulang akibat salah pintu. Permintaan/pesanan yang belum diserahkan direset ketika berganti lantai; memulai shift baru mengatur ulang solidaritas dan permintaan. Dialog dan puzzle menghentikan konsumsi resource serta kontrol gerak, sementara durasi shift tetap dihitung. Salah urutan puzzle bisa diulang tanpa penalti. Tujuan utama revisi/anomali/pintu tetap berjalan.

## Source

- `src/crew.ts`: karakter, tugas, state tim, hadiah, pencegahan hadiah ganda.
- `src/coworker-world.ts`: model, animasi, collider, stasiun dan kopi bawaan.
- `src/crew-ui.ts`: jurnal, dialog, puzzle, kontrol keyboard/touch.
- Integrasi: `main.ts`, `world.ts`, `types.ts`, `controls.ts`, `ui.ts`.
- Versi rilis lokal: `package.json` dan judul halaman v7.0. Tidak menambah dependensi.

## Verifikasi lokal

Build produksi: `npm run build`.

Pemeriksaan memakai browser Chromium otomatis/WebGL SwiftShader, bukan pengukuran FPS perangkat asli. Termasuk alur tiga bantuan, jumlah insentif, pembatalan/salah urutan, hadiah berulang, retry lantai, pergantian lantai, reset pesanan, solidaritas maksimum, lencana tersimpan, shift baru, serta UI HP portrait dan landscape. Seluruh 80 anomali lama diperiksa apply/update/cleanup/reset. Pemeriksaan mandiri UI mencakup focus trap, Escape, sekali completion, dan scrolling HP.

Artefak dan script di `/Users/arifkurniawan/Documents/Codex/2026-11-13-kamu-bisa-cek-kan-di-mac`:

- `verify-crew-domain.cjs`, `verify-crew.mjs`, `verify-crew-mobile.mjs`, `verify-visuals.mjs`.
- `artifacts/crew-verification.json`, `artifacts/crew-mobile-verification.json`, `artifacts/verification.json`.
- Screenshot `artifacts/v7-sari.png`, `artifacts/v7-raka.png`, `artifacts/v7-bayu.png`, `artifacts/v7-journal.png`.
- Snapshot sebelum update: `backups/lembur-terakhir-before-crew-2026-11-13.tar.gz` (source/config/build v6 visual update; tidak mencakup node_modules atau localStorage pengguna).

Build bisa dibuka melalui server lokal yang sudah tersedia pada `http://localhost:4173`. Untuk menjalankan lagi dari folder project: `npm run dev -- --host 127.0.0.1`. Server dev port5178 hanya dipakai selama verifikasi dan dihentikan setelah selesai.
