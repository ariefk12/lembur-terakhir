# Validasi v26.0.0 — Bagasi Tanpa Pemilik

Pemeriksaan dilakukan pada 15 November 2026. Laporan di artifacts/v26 membedakan perjalanan dengan kontrol biasa, pengujian melalui posisi fisik yang disiapkan, dan pengujian modul dengan waktu dipercepat.

| Bagian | Pemeriksaan |
|---|---|
| Tampilan adaptif | Aplikasi lengkap pada 320 × 568, 390 × 844, dan 844 × 390, masing-masing standar serta teks/tombol besar dan tangan kiri. Nama benda, aksi, dan pergantian sasaran berada dalam area yang dapat dibaca serta disentuh. Petunjuk diperluas, rotasi mempertahankan draf/caret, pergantian HUD mempertahankan referensi, Tas/denah tersedia di aula/percetakan, dan konteks bus/terminal/bagasi memakai area yang sama. hud-adaptive-report.json. |
| Caption dan panel tertutup | Panel dialog yang masih disimpan dalam DOM saat tersembunyi dapat dilewati oleh pemeriksaan caption dan pintasan. Dialog yang terlihat tetap menahan input yang berkaitan. hud-caption-report.json serta casebook-integration-report.json. |
| Daftar kasus | Enam kasus memakai snapshot progres yang sesuai dan tidak menampilkan kasus yang belum ditemukan. Temuan, catatan selesai, tujuan, serta pergantian slot diperiksa melalui modul EpisodeUI yang sebenarnya. casebook-report.json. |
| Kasus dalam aplikasi | E menemukan telepon, foto percetakan, dan loket G-13 dari posisi bebas collider yang disiapkan. I, detail kasus, rotasi, penandaan denah, Save/Continue, dan slot baru diperiksa melalui UI biasa. Tujuan memakai langkah aktual kasus, termasuk ketika sosok G-13 sudah sempat terlihat. casebook-integration-report.json. |
| Aturan koper | 550 pemeriksaan mencakup lokasi tunggal, antrean rak, kiriman salah dan lintasan balik, stop/resume, carry/drop, timbangan, dasar ganda, bukti klaim, pemulihan, dua penerima, gerak Rini, serta putaran normalisasi. baggage-domain-report.json. |
| Codec dan slot | 112 pemeriksaan mencakup delapan tahap, lokasi di luar footprint kantor, dua siklus pemuatan tiga slot, cadangan, dan isolasi slot. Data bagasi aktif yang rusak atau pose di luar scene ditolak. Checkpoint Bus v22 dari perjalanan biasa dan fixture Terminal 23.55 juga diperiksa. baggage-checkpoint-report.json. |
| Dunia dan UI bagasi | Sepuluh kelompok pemeriksaan memakai collider dan navigator yang sebenarnya. E/UI memeriksa pickup/drop, timbangan, ban, teralis, pandangan demonstrasi, penunggu yang mendekati koper, peringatan/sergapan, kedua penerima, dan tanda terima. Posisi/state disiapkan sebagai fixture dan tick 0,1 detik dipercepat. baggage-world-report.json. |
| Perjalanan fisik | W, mouse, E, pemilihan sasaran, dan UI berjalan dari beranda/slot melalui ruang tunggu, manifest, koper, timbangan, konsol, pengamatan sosok, gudang, kait staf, dan peron. Save/Menu, reload/Continue di lorong di luar footprint kantor, serta jalan kembali melalui pintu staf lulus. Pose, progres, waktu, dan sumber daya dibaca oleh driver. baggage-walk-report.json. |
| Kasus lengkap | Beranda dan slot memulai perjalanan. Posisi fisik bebas collider disiapkan, kemudian E/UI biasa menjalankan contoh aman, carry/reload, salah kirim, lintasan balik, jeda ban, reload di tengah ban, hasil 5 kg dan 9 kg, klaim, serta label. Kedua penerima dilanjutkan dari salinan simpanan sah sebelum pilihan yang dibuat oleh alur tersebut. Tidak ada pengubahan progres atau percepatan waktu. baggage-case-integration-report.json. |
| Terminal dan bagasi | Checkpoint Bus lama menjadi dasar fixture Terminal yang dinyatakan. E memakai pintu penitipan, rotasi koper tersimpan otomatis saat dialog masih terbuka, Continue mempertahankan koper serta terminal asal, dan pintu kembali meletakkan satu koper dengan aman. HUD/kontrol terminal pulih, lalu masuk ulang mempertahankan lokasi koper. terminal-baggage-report.json. |

Pengujian sentuh menggunakan emulasi browser. Perangkat HP fisik dan playtest pemain baru masih memerlukan pemeriksaan langsung.

Build lengkap dan demo lulus melalui npm run build:all. Build demo memakai graph 26 modul yang terpisah dari 139 modul game lengkap. Paket Worker final berisi 18 aset dengan entry index-kzZh4we4.js.

Migrasi cache v25 ke v26 lulus melalui siklus service worker sebenarnya. Rendering modul dinonaktifkan khusus pada harness siklus cache. Query bagasi-v26 mengaktifkan entry final, menghapus cache offline lama, dan mempertahankan penyimpanan progres lokal. cache-migration-report.json.

Preview hasil kompilasi tanpa instrumentasi lulus pada desktop 1280 × 800, portrait 390 × 844, landscape 844 × 390, serta satu konteks portrait yang memuat salinan utuh simpanan bagasi dari permainan pengujian. Seluruh 18 aset cocok dengan dist. Konteks bagasi membuktikan Continue, catatan, penyembunyian denah kantor, simpan ulang/reload, dan permulaan bab melalui beranda ke slot kosong. preview-report.json.

Worker 55d5e818-7cbd-4934-a442-18997e78f5c5 aktif 100% melalui deployment 40b9a98f-203e-4c7f-bb4f-393b486427ee sejak 15 November 2026 pukul 09.24 WIB. HTML publik memuat v26.0.0 dan index-kzZh4we4.js. [Main Bagasi Tanpa Pemilik](https://lembur-terakhir.ariepologeek.workers.dev/?update=bagasi-v26).

Paket Worker berisi source 1.334.992 byte dengan script terkompresi 1.009.579 byte. SHA-256 ab16db85901bcb9ec392036a184e8e7778ad0b7036dfc7fc7af5e5c5069e5b42.

Alamat publik lulus pada keempat konteks yang sama. Seluruh 18 aset publik cocok byte demi byte dengan dist. Kontrol kantor, Tas/daftar kasus, petunjuk pintu, denah/catatan, Continue bagasi, simpan ulang, dan masuk bab baru ke slot kosong bekerja tanpa error JavaScript maupun global debug. public-report.json dan validation-summary.json.

Cadangan sebelum pengerjaan tersedia di artifacts/v26/before-v26-source.tar.gz dan before-v26-worker.mjs. Worker v25 sebelumnya adalah 7eede69d-5449-4ff1-bb5c-e36c8c930160.
