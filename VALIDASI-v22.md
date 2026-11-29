# Validasi v22.0.0 — Jejak Jam Nol

Tanggal pengerjaan: 15 November 2026. Status: seluruh sepuluh fitur telah diimplementasikan, diperiksa, dan dipublikasikan. Laporan otomatis berada di `artifacts/v22`.

## Pemeriksaan yang sudah lulus

| Bagian | Bukti dan batas metode |
|---|---|
| Build lengkap dan demo | `npm run build:all` lulus TypeScript serta kedua bundel. Plugin demo memeriksa pemisahan graph game lengkap. Build akhir akan dicatat bersama manifest publikasi. |
| Deduksi, kasus, rekan, dan penutup | Uji domain pada 60 seed mencakup 180 deduksi, 180 misteri, 180 rangkaian rekan, cabang penutup, gangguan transmisi, panik/pemulihan, migrasi v21, serta prasyarat ulang bab. `episode-casework-domain-report.json`. |
| Tiga jalur ending dalam fixture | Expose, Protect, dan Release mencapai area luar, lobi, dan kemenangan. Fixture memakai posisi awal buatan serta percepatan simulasi yang disebutkan dalam laporannya; dipisahkan dari perjalanan produksi dengan kontrol biasa. `integration-expose-report.json`, `integration-protect-report.json`, `integration-release-report.json`. |
| Daya dan CCTV | Semua susunan dua sirkuit, batas speaker, cooldown, data rusak, dan lift darurat lulus uji domain. Browser desktop, portrait, landscape memeriksa tindakan E/UI dari posisi fixture, waktu yang tetap berjalan, tubuh tidak berpindah ketika kamera diganti, serta keadaan setelah reload. `routing-domain-report.json`, `routing-browser-report.json`. |
| Alat bertahan dan peniru | Desktop 1280×800, portrait 390×844, landscape 844×390 memeriksa kedua persembunyian, celah, checkpoint, sisi keluar, troli, ganjal, bel, petunjuk peniru dan penolakannya. Collider dinonaktifkan dalam mode klasik. `stealth-browser-report.json`, `stealth-domain-report.json`. |
| Pemeriksaan tempat sembunyi | Posisi penunggu disiapkan sebagai fixture; tindakan masuk/keluar memakai E/UI. Pengetahuan dan fase peringatan bertahan setelah reload. Keluar membiarkan penunggu memeriksa tempat kosong; tetap di dalam memberi lima detik pertanda sebelum satu sergapan serta pemulihan aman. `hide-inspection-browser-report.json`. |
| Bus dan ulang bab dalam domain | 100 seed mencakup variasi puzzle bus, ketiga hasil perjalanan, pemeriksaan karcis, pemulihan, migrasi, persiapan bab, kode aturan, skor/lencana terpisah dan penanganan kuota. `replay-bus-domain-report.json`. |
| Ketiga jalur produksi melalui kontrol biasa | Protect, Expose, dan Release tamat sampai area luar dan lobi dengan W/mouse/E/C/Ctrl/Z serta UI. Driver membaca pose dan navigasi; tidak mengubah posisi, jawaban, sumber daya, atau waktu. Pressure dibaca dari diagram dan antena dari pulsa. Protect juga memulihkan panik ketiga rekan; Release memulihkan satu gangguan penutup. `real-input-*-report.json`. |
| CCTV, rekan, dan papan pada source akhir | Fixture yang dinyatakan secara eksplisit memeriksa lure kamera ke sumber suara yang nyata, kedaluwarsa dan checkpoint, rekan panik berhenti/tenang/berjalan, serta hubungan bukti berulang dan checkpoint. `episode-focused-report.json`. |
| Pemulihan posisi alat | Kedua posisi troli dimuat sebelum pemeriksaan collision pemain. Posisi tubuh pada bekas jalur troli, keadaan alat, dan kontrol bertahan setelah reload. Bel serta troli yang sedang bergerak kembali mengeluarkan suara setelah reload. `trolley-checkpoint-report.json`, `tools-resume-report.json`. |
| Integrasi ulang bab | Empat titik mulai dipilih melalui UI dan slot. Perlengkapan, aturan kode berbagi, checkpoint, hasil bab melalui E, saldo/kemenangan yang tetap, serta hasil 390px lulus. Pengujian batas memakai keadaan prasyarat sah dan posisi fixture, bukan perjalanan penuh alami. `replay-whole-report.json`. |
| Bus pada scene tersendiri | Gerak W/mouse melalui bus–warung–depo–bus, semua perangkat, kedatangan fisik Rini, serta tampilan catatan/ending 390px. `bus-world-report.json`. |

## Publikasi dan pemeriksaan akhir

Integrasi Bus Terakhir lulus dua siklus Save/Menu/Continue, pemeriksaan penumpang dan puzzle, serta saldo/kemenangan yang tetap. Pemeriksaan produksi tambahan memakai checkpoint sah pada UI hasil kompilasi tanpa global game yang disisipkan: HUD bertuliskan BUS, catatan membekukan dunia, reload mempertahankan keadaan/posisi, dan penyimpanan berikutnya berhasil. Laporan: `whole-persistence-report.json` dan `bus-production-smoke-report.json`.

Worker **14bb677c-0884-49f1-8fcc-2a99be23b3a8** aktif 100%, deployment **5f95f45a-af99-4019-ae60-739aff6fcb0f**, sejak 15 November 2026 pukul 06:50 WIB. [Main v22.0.0](https://lembur-terakhir.ariepologeek.workers.dev/?update=jejak-v22).

Paket Worker SHA-256: `3977489eb16069e6441feb66eb2278d4d6761200b6d52c7bb97423e3cbad7510`; entry akhir `index-HgM0erzp.js`; 1.225.076 byte source dan 926.391 byte terkompresi. Seluruh **18 aset publik** cocok dengan dist.

UI publik tanpa instrumentasi lulus pada desktop 1280×800, portrait 390×844, dan landscape 844×390: Mulai/slot, penampakan, foto, album dan gambar setelah reload, catatan, Continue/Resume, empat tab denah, postur, Album→tiga kartu deduksi, bantuan/reopen, serta ketiadaan error JavaScript. Migrasi service worker v21→v22 mempertahankan localStorage dan menghapus cache lama. Bukti: `public-report.json`, `cache-migration-report.json`, `final-preview-asset-report.json`, `deployment.json`, dan `validation-summary.json`.

## Batas pengujian

- Pengujian iPhone fisik ditunda atas jawaban pengguna karena perangkat belum tersedia. Target 30 FPS pada dua HP masih memerlukan pengukuran langsung.
- Playtest lima pemain baru belum dilakukan. Agen dan driver browser tidak dihitung sebagai peserta manusia.
- Waktu simulasi pada driver tidak mewakili durasi bermain manusia.
- Kooperasi tetap di luar lingkup sepuluh fitur solo ini.

## Cadangan

Source dan Worker v21 sebelum perubahan disimpan pada `artifacts/v22/before-v22-source.tar.gz`, `before-v22-worker.mjs`, serta `before-v22-worker-manifest.json`. Versi Worker v21 yang terakhir diverifikasi: `f55348f2-1998-48aa-86c3-39c28aca901d`.

## Pembedaan build

Perjalanan produksi tiga jalur mencatat bundel awal v22 `index-RU_uQPGS.js`. Perbaikan sesudahnya mencakup UI papan, petunjuk, integrasi suara/CCTV, pemulihan collider troli, dan metadata simpanan Bus; bagian terkait diperiksa tersendiri pada source terbaru. Checksum aset dan pemeriksaan UI tanpa instrumentasi memakai paket rilis akhir yang identitasnya dicatat saat publikasi.
