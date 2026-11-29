# v51.0.0 · Dinding yang Tidak Tercatat

**Sudah terbit di [web utama](https://lembur-terakhir.ariepologeek.workers.dev/).** Mulai dari Pilih bab atau baca catatan Ratri di dekat pintu servis Loket B setelah laporan 10.15.

Laporan 10.15 di *Bingkai yang Kosong* menetapkan bahwa Ratri Utami menerima kiriman 061 atas nama Darman. Bab v51 dimulai saat pemain menemukan catatan serah-terima lanjutan di Loket B. Ratri menulis bahwa salinan 061 dititipkan di ruang simpan S-4. Denah renovasi terbaru tidak mencantumkan ruangan itu.

## Perbaikan untuk pemain

| Urutan | Perubahan | Kriteria uji |
| --- | --- | --- |
| 1 | **Lanjutkan posisi baca dari Tas.** Simpan posisi baca tiap lembar dan lembar yang terakhir dibuka, mulai dari dokumen dua kolom v49 dan v50. Tambahkan tombol **Ke awal** untuk membaca ulang. | Gulir register dan slip ke posisi berbeda, tutup Tas, lalu muat ulang slot. Masing-masing dokumen kembali ke bagian yang dibaca. Posisi itu tetap masuk akal ketika HP diputar, dan slot lain punya posisi bacanya sendiri. |
| 2 | **Status pintu pada denah.** Untuk pintu Biro Arsip dan Lorong Mikrofilm yang sudah ditemukan, tampilkan tujuan serta status **Bisa dilewati**, **Buka dari sisi lain**, atau syarat cerita seperti **Baca laporan 10.00**. Pakai ikon dan teks. | Sebelum grendel mikrofilm dibuka, denah menawarkan jalur lewat ruang retur. Setelah dibuka dan simpanan dimuat ulang, status pintu pintas sesuai dengan jalur yang benar-benar bisa dilalui. |
| 3 | **Kamera tenang saat memutar roda v50.** Pertahankan arah pandang saat pemain menekan **Mundur** atau **Maju**. Nomor lorong aktif tetap terbaca di pembaca. Tombol **Lihat lorong aktif** mengarahkan kamera bila diminta dan mengikuti setelan pengurangan gerak. | Putar beberapa bingkai berturut-turut pada HP dalam mode Ringkas. Kamera tetap di arah pilihan pemain, dan Pemeriksa terlihat saat pemain memilih untuk melihat lorong aktif. |

## Fitur bab baru

| Urutan | Fitur | Pengalaman pemain dan kriteria uji |
| --- | --- | --- |
| 4 | **Sayap Renovasi.** Dari Loket B, pintu servis mengarah ke ruang gambar, koridor renovasi, dan ruang simpan lama. Bukaan servis di ujung ruang simpan menjadi jalan pintas pulang. | Pemain bisa mencapai ruang gambar setelah membaca laporan 10.15, lalu membuka jalan pintas dari dalam setelah menemukan S-4. Mulai bab langsung tetap memberikan rujukan yang diperlukan. |
| 5 | **Tumpuk denah, lalu ukur dinding.** Sejajarkan lembar lama dan terbaru pada dua penanda bangunan yang masih ada. Jejak S-4 di denah lama memberi jarak dari pilar penanda. Gunakan meteran di koridor untuk menguji tiga panel dinding yang tampak serupa. | Denah bisa digeser dan diputar lewat tombol sentuh maupun keyboard. Percobaan salah masih bisa dikoreksi di tempat. Pemain perlu menandai panel dari hasil ukur dan bisa membaca kembali petunjuk yang ditemukan. |
| 6 | **Hantu Juru Ukur.** Ia mengikuti garis koridor lama, menembus dinding yang dibangun belakangan. Goresan kapur pada lantai dan bayangannya mendahului saat ia melintas. Amati polanya dari ceruk, lalu pilih kapan menyeberang. | Rute dapat dipelajari dari posisi aman dan dibaca dengan suara mati. Saat tertangkap, pemain kembali ke ceruk dan dapat memakai lagi denah serta hasil pengukuran yang sudah dikumpulkan. |
| 7 | **Buka ruang S-4 dan catat laporan 10.30.** Gunakan tanda panel dari hasil ukur untuk menemukan bukaan lama. Di dalam, cocokkan nomor pada salinan 061 dengan entri di buku ruang simpan untuk mencatat tempat Ratri menitipkan berkas dan kapan ruang itu terakhir dibuka. | Pemain bisa meninjau ulang kedua sumber jika salah memilih entri. Setelah selesai, Tas memuat laporan 10.15 dan 10.30, bukti pendukung, serta status pintas yang telah dibuka. |

## Urutan pengerjaan dan uji

Mulai dari penyimpanan posisi baca dan status pintu. Untuk bab baru, uji dulu alur menumpuk denah, mengukur, dan menemukan panel lewat kontrol sentuh. Setelah teka-teki terbaca, tempatkan jalur Juru Ukur sehingga pemain memperoleh kesempatan mengamati pola dari ceruk sebelum menyeberang.

Uji perjalanan dari simpanan v50 dan dari **Pilih bab** di desktop serta HP potret. Muat ulang setelah menyelaraskan denah, setelah menandai panel dan setelah mencatat laporan. Periksa juga pergantian slot, suara mati, tampilan Ringkas, dan pengurangan gerak.

## Hasil rilis

- Masuk langsung dari Pilih bab pada desktop dan lanjut dari simpanan v50 pada HP. Denah dan panel yang ditandai pulih setelah muat ulang. Pemain bisa memperbaiki pilihan panel dan entri buku, lalu menuntaskan 10.30 dan memakai pintas. [Perjalanan desktop](artifacts/v51/desktop-final-journey.json) · [Perjalanan sentuh](artifacts/v51/touch-journey.json)
- Saat Juru Ukur menyilang, pemain kembali ke ceruk dengan progres denah yang masih tersimpan. Tiga jarak panel dan syarat akses diperiksa. [Aturan kasus](artifacts/v51/rules.json)
- Pada layar 320 piksel, posisi dua lembar bukti pulih setelah permainan dimuat ulang dan HP diputar. Posisi baca terpisah antar-slot. Roda mikrofilm mempertahankan kamera hingga pemain memilih **Lihat lorong aktif**. Pintu pintas yang tertutup menunjukkan jalur lewat Ruang Retur. [Chromium](artifacts/v51/local-chromium-improvements.json) · [WebKit](artifacts/v51/local-webkit-improvements.json)
- Pembaruan offline v50 ke v51 memulihkan simpanan lama dan laporan 10.15. Build permainan penuh dan demo lulus. Halaman utama dan seluruh 22 berkas publik cocok dengan build lokal. [Berkas publik](artifacts/v51/public-assets.json) · [Uji offline](artifacts/v51/offline.json) · [Deployment](artifacts/v51/deployment.json)
- Perjalanan di web publik dimulai dari simpanan v50 dan selesai di laporan 10.30. Kedua laporan bisa dibaca lagi setelah memuat ulang. Masuk langsung lewat Pilih bab juga diperiksa pada WebKit publik. Pengujian HP memakai emulasi sentuh browser. [Perjalanan publik](artifacts/v51/public-journey.json) · [WebKit publik](artifacts/v51/public-webkit.log)
