# v50.0.0 · Bingkai yang Kosong

**Sudah terbit di [web utama](https://lembur-terakhir.ariepologeek.workers.dev/).** Pilih **Mulai Bingkai yang Kosong** di daftar bab, atau masuk melalui pintu sebelah baki B setelah membaca laporan 10.00 di biro.

Laporan 10.00 di *Tabung Tanpa Pengirim* memastikan S. Wiratma meneruskan kiriman 061 ke Loket B. Laporan itu belum menyebut siapa yang menandatangani penerimaannya. Di bab ini, pemain menyusuri lorong di belakang loket dan menelusuri jejak tanda tangan itu di arsip mikrofilm.

## Perbaikan untuk pemain

| Urutan | Perubahan yang diusulkan | Kapan dianggap berhasil |
| --- | --- | --- |
| 1 | Tambahkan pilihan **Perbesar dokumen** saat membandingkan bukti. Di HP, satu lembar memenuhi lebar layar. Pemain bisa beralih ke lembar sebelah dan kembali ke baris terakhir yang dibaca. | Di layar potret selebar 320 piksel, nomor 061, cap, dan kalimat terakhir terbaca sampai tuntas. Setelah dokumen ditutup, joystick langsung bisa dipakai lagi. |
| 2 | Pasang indikator pada konsol pipa v49. Gambar tabung dan tulisan pendek menunjukkan apakah tabung siap dikirim, sedang di pipa, atau sudah sampai di salah satu baki. Nama baki muncul setelah tabung tiba. | Pemain yang melewatkan bunyi bel atau kembali setelah memuat simpanan bisa melihat keadaan tabung di konsol. Petunjuk tetap terbaca dengan suara dimatikan dan HUD Ringkas. |
| 3 | Perluas **Pilih Bab** supaya bisa dicari lewat tokoh, tempat, dan jam laporan. Tampilkan alasan kecocokan di bawah hasil. Gunakan informasi yang telah ditemukan pada slot aktif untuk nama dan petunjuk cerita. | Setelah menamatkan v49, pencarian “Wiratma”, “Biro Arsip”, dan “10.00” menemukan bab yang relevan. Pada slot baru, hasil pencarian tetap menjaga rahasia identitas penanda tangan. |

## Fitur kasus baru

| Urutan | Fitur yang diusulkan | Pengalaman pemain |
| --- | --- | --- |
| 4 | **Lorong Mikrofilm.** Pintu belakang Loket B menghubungkan loket, meja indeks, bilik pembaca, dan rak pengembalian. Grendel di sisi rak membuka jalan singkat ke loket. | Setelah laporan 10.00, pemain bisa berjalan dari biro lama ke bilik pembaca, menemukan jalur pulang, dan membawa bukti kembali lewat jalan pintas. |
| 5 | **Teka-teki bingkai 061.** Meja indeks mencatat letak bukti penerimaan. Di posisi itu hanya ada bingkai bening dan nomor selongsong pengganti di tepinya. Pemain memutar gulungan, membaca nomor itu, lalu mencari selongsong pasangannya di rak. | Roda bisa diputar dua arah dengan tombol sentuh atau papan ketik. Tanda pada tepi tetap terbaca saat roda berhenti. Pemain yang salah mengambil selongsong bisa memeriksa labelnya dan mengembalikannya. |
| 6 | **Hantu Pemeriksa Bingkai.** Selama pembaca menyala, ia berdiri di lorong rak bernomor sama dengan bingkai yang diproyeksikan. Pemain melihat bayangan dan nomor lorong lewat kaca bilik, lalu bisa menggeser proyeksi ke lorong lain sebelum keluar mengambil selongsong. | Pada pertemuan pertama, pemain dapat mencoba dua bingkai dari balik kaca dan melihat hantu berpindah. Dengan suara mati dan kilatan dikurangi, arah perpindahannya tetap bisa dibaca. |
| 7 | **Laporan 10.15.** Film dalam selongsong pengganti memperlihatkan paraf penerimaan kiriman 061. Pemain mencocokkan paraf itu dengan contoh tanda tangan di buku serah-terima Loket B dan mencatat identitas penerimanya. | Pilihan keliru membuka kembali kedua sumber. Pilihan benar mengarsipkan kesimpulan beserta buktinya. Laporan 10.00 dan 10.15 bisa dibaca kembali setelah melanjutkan slot. |

## Urutan pengerjaan dan uji rilis yang direncanakan

Mulai dari pembaca dokumen dan indikator pipa karena keduanya bisa langsung dicoba di v49. Bangun jalur Loket B sampai laporan 10.15, lalu uji perilaku hantu terhadap teka-teki yang sudah bisa ditamatkan. Lengkapi pencarian bab dengan nama dan lokasi yang akhirnya masuk ke dalam game.

Sebelum rilis, uji satu perjalanan penuh dari simpanan v49 di browser desktop dan HP potret. Muat ulang saat tabung bergerak, saat bingkai terpilih, dan setelah selongsong diambil. Pastikan pemain masih bisa menuntaskan laporan dari ketiga keadaan itu. Saat iPhone fisik tersedia, periksa juga baris terakhir dokumen dan tombol tutup di Safari serta browser bawaan Instagram.


## Hasil rilis

- Perjalanan dari simpanan v49 berhasil sampai laporan 10.15 dengan kontrol mouse dan keyboard serta joystick sentuh. Pengujian mencakup rak yang dijaga Pemeriksa, pengembalian selongsong yang salah, dan pemulihan bingkai maupun bukti setelah memuat ulang. [Perjalanan desktop](artifacts/v50/desktop-journey.json) · [Perjalanan sentuh](artifacts/v50/touch-journey.json)
- Pada lebar 320 piksel, baris terakhir slip 061 terbaca dan posisi gulir pulih ketika kembali ke lembar sebelumnya. Saat simpanan lama dibuka di tengah pengiriman, konsol menampilkan status di pipa dan kedatangan di baki A. [Uji pembaca dan konsol](artifacts/v50/local-chromium-readability.json)
- Pembaruan offline dari v49 memulihkan slot lama dan laporan 10.00. Halaman utama dan seluruh 22 berkas rilis publik cocok dengan build lokal. [Migrasi offline](artifacts/v50/offline.json) · [Berkas publik](artifacts/v50/public-assets.json) · [Deployment](artifacts/v50/deployment.json)
- Pada web publik, simpanan v49 menuntaskan kasus lewat joystick dan tombol sentuh. Kedua laporan bisa dibuka kembali dari Tas sesudah memuat ulang slot. WebKit juga menampilkan baris terakhir slip pada lebar 320 piksel. Pengujian HP memakai browser dengan emulasi sentuh. iPhone fisik terdeteksi offline. [Perjalanan publik](artifacts/v50/public-journey.json) · [Uji WebKit publik](artifacts/v50/public-webkit-readability.json)
