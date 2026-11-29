# Lembur Terakhir setelah v22 — usulan pengembangan

Dasar usulan ini adalah [rilis Jejak Jam Nol](RELEASE-v22.md) dan dua pengalaman yang dilaporkan pemain, yaitu kesulitan menemukan jalan keluar dan melewatkan penampakan. V22 sudah punya denah empat wilayah, penunjuk tujuan, tombol Hadap, album foto, dan tiga akhir Bus Terakhir. Urutan berikut mendahulukan pengalaman pada menit pertama. Seluruh delapan fitur telah diimplementasikan dan dipublikasikan pada v23.0.0. Rincian hasil ada di RELEASE-v23.md dan bukti beserta batas pengujian ada di VALIDASI-v23.md. Sasaran playtest manusia masih menunggu pelaksanaan.

## Prioritas 1 · Pintu pertama dan penampakan

| No. | Fitur | Yang dialami pemain | Target penerimaan |
|---|---|---|---|
| 1 | Pintu menunjukkan tujuannya | Dari kantor, pemain bisa membaca plang **Atrium** di atas pintu eksplorasi dan melihat taman di balik bukaan. Di persimpangan berikutnya, plang **Resepsionis** dan ikon buku absen meneruskan petunjuk. Pintu darurat punya tanda khusus untuk melapor. | Dari sisi kantor maupun atrium, tujuan berikutnya terbaca pada layar HP. Sasaran playtest bersama fitur 2 adalah minimal 4 dari 5 pemain baru mencapai resepsionis dan bisa menyebut lokasi penampakan dalam 90 detik tanpa arahan penguji. |
| 2 | Penampakan yang bisa disusul | Di jalur menuju buku absen, lampu meja resepsionis menyala. Kuntilanak melintasi bukaan lalu berhenti sebentar di balik kaca. Jika pemain tadi membelakangi kaca, bel meja bisa memancingnya kembali sekali. | Pertemuan memakai sosok yang sama dengan penunggu atrium. Pemain bebas bergerak, peristiwa tetap terbaca dengan audio mati, dan melewatkannya tidak mengunci pintu atau misi. |
| 3 | Pilih sendiri tujuan di denah | Ketuk ruangan yang ingin dikunjungi untuk melihat urutan pintunya. Jika akses masih terkunci, denah menjelaskan syarat yang sudah diketahui pemain. Tujuan pribadi bisa dihapus agar panduan kembali ke misi. | Rute memperhitungkan pintu dan lift yang dapat dipakai. Uji tujuan opsional, tujuan terkunci, dan perjalanan lintas wilayah dengan mouse dan sentuhan. |

## Prioritas 2 · Gedung seberang

| No. | Fitur | Yang dialami pemain | Target penerimaan |
|---|---|---|---|
| 4 | Jembatan kaca dan gedung percetakan | Dari kompleks kantor, pemain menyeberang ke percetakan lama, menjelajahi ruang cetak dan kamar gelap, lalu membuka selasar servis dari dalam sebagai jalan pulang ke loading dock. Bangunan seberang sudah tampak sebelum pemain mencapai jembatan. | Seluruh putaran bisa ditempuh dengan berjalan sejak awal episode gedung. Lanjut dari simpanan di kamar gelap mempertahankan posisi dan status pintu pintas. |
| 5 | Penunggu Jejak Basah | Atap percetakan bocor. Setelah menginjak genangan, sepatu pemain meninggalkan tapak yang diikuti penunggu sampai jejak terakhir. Pemain bisa mengeringkan sepatu di keset atau sengaja membuat jejak buntu lalu keluar lewat lantai kering. | Dari balik kaca pemain dapat mengamati pencarian pertama dengan aman. Mengambil dua jalur berbeda membuat penunggu mengakhiri pencarian di dua titik berbeda. Tapak tetap terbaca saat efek visual dikurangi. |
| 6 | Foto lama yang bisa disejajarkan | Pemain menemukan hasil cetak foto Laras dan mengangkatnya di depan ruangan sekarang. Saat kusen dan mesin cetak pada kedua gambar sejajar, terlihat adegan singkat yang mengungkap laci tersembunyi. Pemain kemudian bisa membuka laci itu sendiri. | Satu kasus bisa diselesaikan dari mengambil foto hingga membuka laci. Pencocokan memberi toleransi sudut serta bantuan sentuh. Penemuan tercatat di album dan bisa dilanjutkan setelah memuat ulang. |

## Prioritas 3 · Terminal Sebelum Subuh

| No. | Fitur | Yang dialami pemain | Target penerimaan |
|---|---|---|---|
| 7 | Bab lanjutan dengan tiga pembuka | Jika Rini ikut pulang, ia mengantar pemain ke loket. Jika kursinya kosong, pemain menelusuri barang titipan miliknya. Jika manifest dilaporkan, petugas meminta pemain mencocokkan catatan kedatangan. Ketiga pembuka bertemu di ruang tunggu terminal. | Setiap akhir Bus Terakhir menghasilkan satu pembuka yang bisa dimainkan sampai ke ruang tunggu. Pemain dengan beberapa akhir dapat memilih riwayat yang ingin dilanjutkan. |
| 8 | Loket Dua Waktu | Putar jam dinding untuk melihat terminal sebelum tutup. Saat petugas lama membuka loket, pemain bisa melepas kait teralis. Kembali ke masa kini, bukaan itu menjadi jalan masuk ke peron yang terkunci. | Satu teka-teki utuh memakai dua keadaan ruangan. Dampak perubahan langsung terlihat, jam selalu bisa dijangkau kembali, dan simpanan memulihkan waktu, posisi aman, serta keadaan teralis. |

Prototipe pertama cukup memakai jalur kantor–atrium–resepsionis untuk menguji nomor 1 dan 2 bersama. Pakai hasil pengamatan pemain untuk memilih titik yang perlu diperjelas sebelum memperluas penunjuk ke seluruh gedung. Pemeriksaan browser desktop dan sentuh bisa dilakukan lebih dahulu. Target playtest di atas perlu diukur dengan pemain baru.
