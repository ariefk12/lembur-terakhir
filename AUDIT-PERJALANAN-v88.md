# Audit perjalanan pemain · Lembur Terakhir v88.0.0

Pemain sekarang bisa mengikuti cerita gedung hingga lobi pagi, naik bus, turun di terminal dan berjalan ke pintu Bagasi atau Penginapan dalam satu slot. Gerbang dan teka-teki di setiap lokasi tetap menentukan kapan pemain bisa lewat. [Mainkan Lembur Terakhir](https://lembur-terakhir.ariepologeek.workers.dev/)

## Apa yang ditemukan dan diperbaiki

| Bagian | Temuan saat audit | Hasil di v88 |
| --- | --- | --- |
| Akhir cerita gedung | Lobi menghapus checkpoint setelah pemain menyelesaikan cerita. Bus harus dimulai dari beranda. | Tombol **Naik Bus Terakhir** ada di bawah judul penutup. Memuat ulang pada layar itu juga membawa pemain ke bus. |
| Bus dan Rini | Memulai terminal dari beranda membuat perjalanan baru. Hubungan dengan akhir bus bergantung pada riwayat profil. | Akhir bus di slot itu menentukan siapa atau apa yang menyambut pemain. Tiga kemungkinan pembukanya ialah Rini, tas titipan atau petugas depo. |
| Peron setelah fajar | Menamatkan terminal menghapus checkpoint. Pemain bisa kehilangan jalan ke pintu cabang setelah membaca penutup. | **Jelajahi peron** membuka kembali peron yang sudah diselesaikan. Pintu Bagasi dan gang Penginapan tetap bisa dilalui. Pintu **FAJAR** mengantar pemain ke kantor untuk menuntaskan kasus yang terlewat. |
| Kasus dari beranda | Pintu keluar Penginapan atau Bagasi yang dimulai sendiri mengembalikan pemain ke menu. | Pintu itu menuju Bus Terakhir. Setelah rute bus selesai, terminal menghubungkan pemain kembali ke cabang tadi. Tombol **Simpan / menu** tetap tersedia untuk mengakhiri sesi. |
| Bukti dan konsekuensi | Penginapan yang dimasuki dari peron bisa mengambil hasil penyerahan koper terakhir milik slot lain. Riwayat bus juga dibuang saat memasuki beberapa lokasi. | Penginapan yang terhubung ke terminal membaca keputusan koper dari perjalanan yang sama, termasuk bila Bagasi baru diselesaikan setelah kunjungan pertama. Album dan kasus tetap terkait dengan identitas perjalanan. |
| Navigasi dan jurnal | Beberapa catatan masih mengarahkan pemain ke beranda. Denah tidak mengenali sambungan fisik dari Ruang Arsip ke Brankas Jam Nol. | Peta menjelaskan sambungan antararea. Rute ke brankas menunjuk panel kode saat terkunci. **Jeda → Perjalanan saya** memuat progres 24 kasus gedung serta 38 kasus penginapan dan peron. Pemain bisa mengikuti kasus dari lokasinya. |

## Cara mengikuti perjalanan

1. Pilih **Mulai Cerita Utama**. Ikuti misi gedung dari buku absen resepsionis sampai serah terima di lobi. Kasus gedung bisa diselidiki di sepanjang jalan atau dikunjungi kembali sesudah terminal.
2. Pilih **Naik Bus Terakhir**. Selesaikan urusan karcis, depo dan trayek. Keputusan tentang Rini terbawa saat turun di terminal.
3. Di terminal pukul 04.55, pintu penitipan di ruang tunggu menuju Bagasi. Untuk mencapai Penginapan, cari kait peron pada 23.55, kembali ke 04.55, lalu ikuti gang dari peron.
4. Di Penginapan, **Ikuti urutan kasus** menunjukkan tujuan berikutnya. Pemain juga bisa memilih kasus tertentu untuk melihat syaratnya. Laporan pukul 14.00 menutup rangkaian penginapan. Pos Sinyal merupakan penyelidikan tambahan di dermaga.
5. Sesudah penutup terminal, gunakan **Jelajahi peron** untuk kembali ke pintu-pintu cabang. Dari kantor, **Jeda → Perjalanan saya → Kembali ke peron** melanjutkan slot yang sama.

## Cakupan pengujian

| Pemeriksaan | Yang diperiksa |
| --- | --- |
| Denah gedung | 175 ruangan dan koridor, 180 definisi pintu, serta 14 pintu masuk ekspansi. Setiap lokasi memiliki rute petunjuk dari dan ke kantor. Akses brankas diuji dalam keadaan terkunci dan terbuka. [Rincian per lokasi](artifacts/v88/world-audit.json) |
| Cerita dan pilihan | Urutan 50 langkah diperiksa pada tiga pilihan radio. Satu lintasan juga dimainkan dengan kontrol browser dari resepsionis sampai pintu keluar lobi. Ketiga akhir bus diperiksa terhadap pembukaan terminalnya. [Lintasan cerita](artifacts/v88/local-journey.json) |
| Perpindahan dan simpanan | Browser desktop memuat checkpoint lobi dari build v87. Pengujian desktop dan layar sentuh mencakup muat ulang di peralihan bab, pintu cabang dua arah, kunjungan ulang ke kantor, identitas slot, pilihan cerita dan hadiah penyelesaian. [Desktop](artifacts/v88/local-id.json) · [Layar sentuh](artifacts/v88/local-en.json) |
| Mulai langsung dan unduhan terputus | Bagasi dan Penginapan diuji dari **Pilih Bab** hingga naik bus. Unduhan bus sengaja diputus saat keluar dari Bagasi. Setelah memuat ulang, manifes dan slot semula bisa dilanjutkan. [Bagasi](artifacts/v88/local-direct-id.json) · [Penginapan](artifacts/v88/local-direct-en.json) |
| Rilis publik | Build penuh dan demo berhasil dibuat. Seluruh 39 alamat halaman dan aset cocok dengan paket rilis. Beranda diuji dalam dua bahasa. Alur lobi, bus, terminal, dua cabang dan antar-jemput kantor juga lulus di alamat publik pada layar sentuh emulasi. [Aset publik](artifacts/v88/public-assets.json) · [Beranda publik](artifacts/v88/public-home.json) · [Perjalanan publik](artifacts/v88/public-en.json) |

Pengujian seluruh denah memeriksa data rute. Uji dengan kontrol pemain berfokus pada cerita utama dan sambungan antararea. Pengujian layar sentuh memakai emulasi Chromium. Mode klasik, tantangan harian, main ulang dan demo tetap memiliki aturan penyelesaian masing-masing. Migrasi memerlukan checkpoint yang masih tersimpan. Untuk slot yang sudah kosong saat versi lama menutup bab, pemain dapat memakai bab yang sudah terbuka di beranda.
