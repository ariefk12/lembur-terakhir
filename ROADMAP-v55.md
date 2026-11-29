# v55.0.0 · Tembusan yang Tertinggal

Laporan 11.15 menetapkan bahwa slip U-17 ditandai lunas, saldo kas tetap Rp360.000, dan amplop upah Darman ditemukan tersegel di lemari retur. Di bab ini, pemain menelusuri apakah Darman sempat mengajukan keberatan dan apakah kantor pernah menerimanya.

v55.0.0 sudah terbit di [web utama](https://lembur-terakhir.ariepologeek.workers.dev/). Masuk lewat **Pilih bab → Mulai Tembusan yang Tertinggal**, atau lanjutkan slot dengan laporan kas **11.15** dan ikuti plang **Biro Pengaduan** di pintu selatan aula kas.

## Perbaikan pengalaman pemain

| Urutan | Perubahan | Cara mengujinya |
| --- | --- | --- |
| 1 | **Koreksi satu tanda di gulungan kas.** Tombol **Sebelum** dan **Sesudah** langsung membuka baris yang ditandai. Pemain dapat memeriksa baris tetangga dan mengganti satu tanda. | Di HP selebar 320 piksel, tandai baris yang keliru, kembali ke sana dengan satu ketukan, lalu koreksi. Tanda pasangannya bertahan, termasuk setelah memuat ulang. |
| 2 | **Pelat laci pelanggan.** Pemain dapat membaca status laci di muka loket sambil berjalan di aula. Saat pita masuk, pelat bertuliskan **Pita diterima**. Saat Kasir mengambil amplop, pelat berbalik ke **Sedang dicari**. Ketika amplop benar-benar tiba, laci terbuka dengan tulisan **Siap diambil**. | Dengan suara mati dan panel tersembunyi, pemain dapat melihat kapan harus mendekat. Jika pergi lalu kembali, laci mengikuti posisi amplop dan hanya menyerahkannya satu kali. |
| 3 | **Asal bukti di Tas.** Kronologi memberi label **Rujukan awal** pada laporan bawaan Pilih Bab dan **Ditemukan di shift ini** pada bukti yang diperoleh saat bermain. Menutup sumber mengembalikan pemain ke entri yang tadi dibaca. | Bandingkan dua slot. Slot yang mulai langsung di v54 mendapat rujukan 11.00. Slot yang benar-benar mengesahkan absensi di gudang mencatat penemuan tersebut. Setelah membaca sumber lama, kronologi tetap terbuka pada entri yang sama. |

## Fitur bab baru

| Urutan | Fitur | Cara mengujinya |
| --- | --- | --- |
| 4 | **Biro Pengaduan Shift Malam.** Pintu samping aula kas mengarah ke selasar, ruang tunggu bertiket, dan bilik pengetikan. Dari kursi tunggu, pemain sudah dapat melihat mesin tik bergerak di balik kisi. Pintu pengembalian berkas menyediakan jalan pendek kembali ke aula. | Mulai dari simpanan 11.15, temukan biro dengan mengikuti plang dan berjalan kaki. Mulai langsung dari Pilih Bab memberi salinan laporan kas yang ditandai sebagai rujukan. |
| 5 | **Baca bekas tekanan pada lembar alas.** Formulir teratas sudah hilang. Putar lampu meja ke samping agar alur ketikan pada lembar di bawahnya membentuk huruf. Dari satu arah terbaca nomor perkara dan slip U-17. Dari arah lain terbaca nama pemohon dan potongan kalimat keberatan. Pemain menandai sendiri kedua bagian. | Gunakan tombol sentuh atau panah keyboard untuk mengatur arah. Periksa hasil dengan perbesaran dan kontras tinggi. Arah yang keliru dapat diubah. Saat kembali dari Tas, arah lampu dan tanda terakhir masih tersimpan. |
| 6 | **Hantu Juru Ketik.** Setiap kali kereta mesin mencapai ujung baris, jemarinya terus mengetuk huruf terakhir dan kepalanya perlahan menoleh ke kisi. Dari luar bilik, pemain bisa menarik tuas pengembali untuk pindah baris. Sesudah baris terakhir selesai, Juru Ketik membuka laci arsip dan mendorong baki berisi sobekan tanda terima lama ke ruang tunggu. | Ujung baris terlihat dari posisi kereta dan lipatan kertas saat suara mati. Pemain boleh mengamati siklus berulang dari kursi tunggu. Menarik tuas terlalu dini memberi kesempatan mencoba lagi tanpa menghapus hasil pemeriksaan lembar alas. |
| 7 | **Laporan 11.30 tentang keberatan U-17.** Periksa nomor perkara pada lembar alas dan sobekan tanda terima dalam baki. Nomor yang sama di kedua sumber membuktikan bahwa kantor menerima keberatan Darman. Status perkara pada sobekan masih **Menunggu pemeriksaan**. | Satu sumber cukup untuk mencatat dugaan. Pengesahan membutuhkan dua sumber. Setelah memuat ulang, pemain dapat membaca laporan kas 11.15, laporan pengaduan 11.30, dan alasan kesimpulannya. |

## Hasil pengujian lokal

- **Mulai langsung di desktop.** Pemain masuk lewat Pilih Bab, membaca rujukan 11.15, berjalan ke ruang tunggu, menandai kedua bagian lembar alas, lalu menyelesaikan perkara. Setelah memuat ulang, laporan 11.30, rujukan, dan pintasan tetap tersedia. [Perjalanan desktop](artifacts/v55/desktop-journey.json)
- **Lanjut dari v54 di layar sentuh.** Slot dengan laporan kas yang diperoleh saat bermain berhasil masuk melalui selasar. Uji memakai joystick, sapuan kamera, dan tombol interaksi pada lebar 320 piksel dengan suara mati. Pemain membuka pintasan dari dalam dan kembali ke aula. [Perjalanan sentuh](artifacts/v55/touch-journey.json)
- **Kantor Kas.** Uji memperbaiki satu tanda sesudah memuat ulang, mengikuti tulisan pelat dari penyerahan pita sampai amplop siap diambil, dan kembali ke laci setelah pengambilan. [Hasil uji loket](artifacts/v55/kas-sentuh.json)
- **Pembacaan di WebKit.** Pada lebar 320 piksel, sumber dibuka lewat menu sentuh Tas. Tombol Tas, Tutup, dan Escape mengembalikan fokus ke entri asal. [Hasil uji WebKit](artifacts/v55/webkit.json)
- **Pembaruan offline.** Setelah paket bab diunduh di v55, browser bisa melanjutkan slot v54 pada 11.15 tanpa jaringan. Isi penyimpanan identik saat cache berganti. [Pembaruan offline](artifacts/v55/offline.json)
- **Aturan perkara.** Tuas yang ditarik terlalu awal bisa dicoba lagi. Pemain dapat menyimpan dugaan dari satu sumber, sementara pengesahan memerlukan kedua sumber. Pengambilan ulang baki hanya memberi satu tanda terima. [Hasil uji aturan](artifacts/v55/rules.json)

Pengujian HP memakai emulasi browser. Perangkat fisik belum diuji untuk versi ini.

## Publikasi web

Pada 19 November 2026, Cloudflare mengaktifkan v55 untuk 100% trafik di alamat game yang sama. Halaman utama dan 22 berkas publik cocok dengan paket yang diuji. Dari sesi browser baru berukuran HP, tombol Pilih bab berhasil memulai Tembusan yang Tertinggal dan laporan kas 11.15 dapat dibuka dari Tas. [Deployment](artifacts/v55/deployment.json) · [Berkas publik](artifacts/v55/public-assets.json) · [Uji mulai dari web](artifacts/v55/public-start.json)
