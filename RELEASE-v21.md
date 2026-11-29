# Lembur Terakhir v21.0.0 — Jalan Pulang

Seluruh sebelas improvement pada ROADMAP-v21.md masuk ke pengembangan episode solo ini. Kooperasi tetap di luar lingkup. Rilis mempertahankan pilihan Shift Klasik dan memigrasikan simpanan v20.

## Masuk permainan

Alamat pembaruan: https://lembur-terakhir.ariepologeek.workers.dev/?update=jalanpulang-v21.

Beranda menampilkan v21.0.0. **Mulai Penunggu Jam Nol** membuka pemilihan tiga slot; slot terisi meminta konfirmasi penggantian yang menyebut perjalanan tersebut. **Lanjutkan** memuat slot aktif. Menu slot juga tersedia di tas dan saat jeda. Saldo profil tetap menjadi saldo terkini saat berganti slot.

## Perubahan permainan

1. **Ritme horor mengikuti misi.** Penunggu memakai satu pengatur fase: pengamatan, kegelisahan, peringatan, pengejaran, pemulihan. Satu penyerang mendapat giliran aktif; perpindahan lift, keberhasilan puzzle, dan sergapan memberi jeda. Suasana gedung tetap memakai sistem sebelumnya dan menghormati jeda.
2. **Sosok lebih terbaca.** Pose mendengar, mencari, berjalan, dan menyerang diperjelas; sergapan memberi pertanda. Jelajah tetap memperlihatkan gerakan penunggu tanpa penalti tangkapan. Aturan kuntilanak, pocong, dan satpam tetap berbeda.
3. **Investigasi fisik.** B2 memakai dua katup, diagram aliran, meter tekanan, serta verifikasi. Antena dibaca lewat pemindaian pulsa kanal A/B/C dengan suara dan transkrip visual. Tombol bantuan bergerak dari lokasi ke cara kerja, kemudian solusi bila pemain memintanya. Simpanan v20 mempertahankan aturan puzzle lamanya.
4. **Stealth.** Ctrl atau tombol Merunduk menurunkan postur dan kebisingan; Z/V atau tombol tahan untuk mengintip. Dinding dan ketinggian tutupan memengaruhi pandangan. Gang servis mempunyai jalur pipa opsional yang memerlukan crouch; berdiri kembali memerlukan ruang kepala.
5. **Perintah rekan.** Dekati Mira, Anton, atau Tia, lalu gunakan tas untuk Ikut/Tunggu/Berlindung/Bantu tugas. Ikut mengikuti pemain sampai masuk helipad. Mira membantu gerbang, Anton membaca penerima, dan Tia mempercepat tim. Posisi, perintah, serta bantuan tersimpan.
6. **Akibat pilihan lebih awal.** Segel/salin bukti mengubah lokasi kesaksian dan respons penunggu. Membantu tim atau memakai jalur cepat memberi akibat pada rute dan evakuasi sebelum keputusan radio terakhir. Ringkasannya muncul di tas dan bukti dapat dicatat pada papan investigasi.
7. **Variasi perjalanan.** Seed memilih log klinik/studio/pantry, petunjuk loker, lokasi saksi, solusi tekanan, pola pulsa, serta awal rute patroli. Jalur servis dibuka menurut pilihan atau log yang diperiksa; aturan penunggu tetap dapat dipelajari.
8. **Album permanen.** Foto, lokasi/waktu, catatan, sematan, dan hubungan bukti tersedia setelah reload/offline. Gambar mempunyai batas penyimpanan dan penanganan kuota. Menghapus gambar tidak menghapus bukti misi, saldo, atau pencapaian.
9. **Tiga slot dan cadangan.** Snapshot terpisah, pemeriksaan integritas, pemulihan cadangan, dan catatan hadiah mencegah pembayaran ulang saat mengulang aksi dari cadangan. Pemulihan memakai cadangan yang ditinjau pemain.
10. **Bab luar gedung.** Setelah rooftop, lift evakuasi menuju gang servis, gerbang, dan halte Jam Nol. Cari surat jalan serta baterai, nyalakan gerbang, baca aturan lampu, lalu dekati angkutan pagi. Petugas Halte mencari cahaya dan langkah ketika merah; diam, senter padam, dan halte beratap membantu menghindarinya. Ada jalan kembali ke rooftop. Penyelesaian berlanjut ke lobi dan ending pilihan radio.
11. **Kenyamanan HP.** Postur/kebisingan memiliki kontrol sentuh; daftar benda dekat dalam tas membantu memilih panel tanpa langsung mengaktifkannya. HUD landscape diringkas di antara kedua zona kontrol agar tidak menutupi statistik, joystick, atau Interaksi. Gambar album dikompresi dan jumlahnya dibatasi.

Dunia lengkap sekarang berisi **28 ruangan, 9 koridor, dan 34 pintu**. Tiga lokasi Jalan Pulang adalah dua area dan satu koridor tambahan. Demo tetap dibangun melalui graph terpisah.

## Kontrol tambahan

- **I / Tas:** barang, bantuan bertahap, konsekuensi, perintah rekan, pilihan benda dekat, album, slot.
- **Ctrl / Merunduk:** postur rendah; **Z/V:** tahan untuk mengintip kiri/kanan.
- **M / Tandai denah:** Kompleks, B2, Rooftop, dan Jalan Pulang.
- **E / Interaksi:** menggunakan benda yang dipilih; pemilihan dari daftar saja tidak memicu lift/puzzle.
- **C / Foto**, **G / Baut**, **P / Jeda** mempertahankan fungsi sebelumnya.

## Pemeriksaan dan batas

Laporan berada di artifacts/v21 dan dirangkum pada VALIDASI-v21.md. Uji fixture dipisahkan dari perjalanan melalui kontrol biasa. Migrasi, hadiah satu kali, tekanan, pulsa, perintah, tutupan, serta jalur luar diuji tersendiri.

Pengujian iPhone fisik telah dicoba. Xcode yang sudah terpasang berhasil dipakai lewat lingkungan proses tanpa mengubah pilihan sistem, tetapi runtime tidak mencapai READY karena iPhone tidak terdeteksi tersambung. Pengujian responsif/touch di browser tidak dianggap sebagai pengukuran HP fisik. Playtest lima pemain baru dan target FPS perangkat nyata tetap memerlukan pelaksanaan; tidak dicatat sebagai sudah lulus.

Publikasi v21.0.0 telah diverifikasi: 18 checksum aset cocok dan UI desktop/portrait/landscape, album setelah reload, serta migrasi cache lulus.
