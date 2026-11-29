# v57.0.0 · Satu Takik Tanpa Bunyi

Laporan 11.45 menetapkan dua fakta. Karcis C-24 diterbitkan untuk perkara P-08 milik Darman. Pada pita panggilan shift itu ada satu takik utuh tanpa lubang di antara C-23 dan C-25. Bab ini mengajak pemain berjalan dari mesin yang **membaca** pita di galeri ke mesin yang dulu **membuat** pita tersebut.

Versi ini sudah tersedia di [web Lembur Terakhir](https://lembur-terakhir.ariepologeek.workers.dev/). Pilih **Mulai Satu Takik Tanpa Bunyi** atau ikuti pintu belakang Bilik Mesin Panggil setelah laporan 11.45.

## Perbaikan untuk pemain

| Urutan | Fitur | Kriteria uji |
| --- | --- | --- |
| 1 | **Tiga takik terlihat dalam satu pandangan.** Pada pembaca v56, tambahkan jendela kecil yang memperlihatkan takik sebelumnya, takik di bawah jarum, dan takik berikutnya. Saat engkol maju melewati bagian kosong, kertas ikut bergeser sementara papan masih menunjukkan C-23. Pemain tetap memilih sendiri tanda sebelum dan sesudah. | Putar maju dan mundur dengan satu jari pada layar 320 piksel. Lubang, bagian utuh, dan posisi jarum bisa dibedakan lewat bentuk saat suara mati. Mode kurangi gerakan menampilkan perpindahan per langkah. |
| 2 | **Petunjuk interaksi mengikuti posisi karcis.** Dispenser menawarkan **Ambil K-01** sekali. Sesudah itu pemain bisa **Lihat karcis**. Di penjepit, tindakan berubah menjadi **Serahkan K-01**, **Lihat Penjaga**, lalu **Periksa bekas lubang**. Jika pemain kembali selepas jeda, bekas lubang dan tali terbuka menjelaskan apa yang sudah terjadi. | Coba setiap tindakan sebelum menyerahkan karcis, ketika Penjaga berjalan, dan setelah tali terbuka. Muat ulang di tengah proses. Satu kunjungan tetap menghasilkan satu karcis. |
| 3 | **Baca plang dari tempat berdiri.** Saat pemain mengarahkan pandangan ke plang yang terlihat di galeri atau bengkel, tombol Interaksi bisa membuka salinan tulisan dalam ukuran baca. Tutup sekali untuk kembali ke arah pandang semula. Panel Ringkas tetap menyediakan tindakan ini. | Pada HP potret dengan teks besar, baca nama tempat dan arah sampai kata terakhir. Joystick dan tombol Interaksi kembali berfungsi setelah ditutup. Plang di balik dinding tetap harus ditemukan dengan berjalan. |

## Fitur bab baru

| Urutan | Fitur | Kriteria uji |
| --- | --- | --- |
| 4 | **Jembatan servis ke Bengkel Pita Panggil.** Pintu belakang bilik v56 mengarah ke jembatan beratap di atas halaman, lalu ke ruang pedal dan gudang gulungan. Nomor mesin di balik kaca menjadi patokan dari ujung jembatan. Grendel di gudang membuka jalur singkat kembali ke galeri. | Lanjutkan slot dengan laporan 11.45 dan tempuh rute pulang-pergi. Mulai dari Pilih Bab memberi salinan laporan 11.45 berlabel **Rujukan awal**. |
| 5 | **Mesin dua pedal.** Pemain memasang pita latihan kosong dan mencoba dua pedal. Satu melubangi kertas sekaligus memajukannya satu takik. Satu lagi hanya memajukan kertas. Buat pita uji dengan dua lubang yang mengapit satu takik kosong, lalu baca hasilnya di bawah lampu. | Kedua pedal memberi hasil berbeda pada kertas dan bisa dioperasikan lewat sentuhan atau keyboard. Pemain bisa mengganti pita latihan yang keliru. Pita arsip shift Darman tetap utuh, dan hasil latihan tersimpan saat keluar ke menu. |
| 6 | **Hantu Operator Tanpa Kursi.** Kursi operator tergantung di dinding, tetapi sepasang sepatu di bawah meja masih menginjak pedal. Jika pemain mematikan mesin, pedal berhenti. Sepatunya justru melangkah sendiri melewati rak dan berhenti di depan laci kartu pencatat. Jejak debu bisa diikuti selama listrik padam. | Sepatu terlihat dari ambang ruang pedal. Pemain dengan suara mati atau efek gerak rendah bisa mengikuti jejak tanpa batas waktu. Menyalakan lalu mematikan mesin mengulang penampakan. Kartu yang sudah diambil tetap tersimpan. |
| 7 | **Laporan 12.00 tentang takik C-24.** Kartu pencatat lama di laci merekam pedal mana yang ditekan pada setiap takik. Pemain mencocokkan identitas mesin dan shift, lalu menyejajarkan kartu dengan C-23 dan C-25 pada pita arsip. Di posisi C-24 tercatat satu injakan pedal **maju saja**. Identitas orang yang menginjaknya masih terbuka. | Pita latihan cukup untuk mengajukan dugaan tentang cara kerja mesin. Pengesahan membutuhkan pita arsip dan kartu pencatat dari shift yang sama. Pemain bisa membetulkan posisi yang keliru dan membaca kembali laporan 11.45 serta 12.00 setelah memuat ulang. Pada jalur Pilih Bab, salinan pita arsip tersedia bersama rujukan 11.45. |

## Pengujian

- Simpanan asli v56 dibuka pada 11.45. Pemain berjalan ke bengkel, membuat pita latihan, mengambil kartu dan memperbaiki tanda yang keliru sebelum mengesahkan laporan 12.00. Jalur pulang diuji lewat grendel gudang. [Perjalanan dari simpanan v56](artifacts/v57/final-local-journey.json)
- Pada layar sentuh 320 piksel dengan suara mati dan efek gerak rendah, pemain membaca plang dari tempat berdiri, mengikuti sepatu, membuka pintasan dan membaca laporan dari Tas setelah muat ulang. [Perjalanan sentuh dari Pilih Bab](artifacts/v57/touch-journey.json)
- Pemeriksaan aturan menguji mesin, shift dan kedua patokan secara terpisah. Memutus daya untuk kedua kalinya memulai ulang penampakan dan mempertahankan kartu yang telah diambil. Sebuah dinding di antara kamera dan plang menggagalkan pembacaan. [Hasil pengujian aturan](artifacts/v57/rules.json)
- Pembaruan offline v56 ke v57 mempertahankan slot 11.45. WebKit membuka bab di web publik, membaca rujukan awal dan menandai pintu jembatan. Halaman utama dan 22 berkas cocok dengan paket rilis. [Uji offline](artifacts/v57/offline.json) · [WebKit](artifacts/v57/public-start.json) · [Berkas publik](artifacts/v57/public-assets.json) · [Rilis aktif](artifacts/v57/deployment.json)
- Di galeri v56, karcis utuh, penjepit yang sedang dilayani, dan karcis berlubang dapat diperiksa. Pembaca pita menahan C-23 ketika jarum melewati takik utuh. Di web publik, perjalanan sentuh dari Pilih Bab mencapai 12.00 dan membuka kembali laporan setelah muat ulang. [Uji galeri](artifacts/v57/galeri-journey.json) · [Perjalanan publik](artifacts/v57/public-journey.json)

Pengujian sentuh menggunakan browser dengan viewport HP.
