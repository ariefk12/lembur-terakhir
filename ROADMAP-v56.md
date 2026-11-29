# v56.0.0 · Nomor yang Dilewati

Di akhir v55, laporan 11.30 membuktikan Biro Pengaduan menerima perkara P-08 milik Darman. Status terakhirnya **Menunggu pemeriksaan**. Di v56, dispenser karcis yang sudah ada di ruang tunggu menjadi awal penyelidikan. Apakah nomor antrean Darman pernah muncul di atas loket?

v56 sudah terbit di [alamat utama game](https://lembur-terakhir.ariepologeek.workers.dev/). Mulai dari **Pilih bab → Mulai Nomor yang Dilewati**, atau lanjutkan slot 11.30 dan ikuti plang di samping dispenser.

## Perbaikan pengalaman pemain

| Urutan | Perubahan | Cara mengujinya |
| --- | --- | --- |
| 1 | **Petunjuk keluar setelah laporan.** Saat pemain menutup laporan 11.30, plang di samping dispenser membuka arah ke Galeri Antrean. Beri tombol **Tandai pintu** pada laporan agar pemain yang kembali besok bisa menemukan belokan yang sama. | Tutup laporan dengan panel Ringkas, ikuti plang dari meja, lalu ulangi dari simpanan lama lewat Tas. Arah tetap terlihat di ruangan dan area joystick bebas. |
| 2 | **Baca ulang bekas ketikan dari Tas.** Di v55, tombol perbesar dan kontras tersedia di meja lampu. Izinkan pemain memakai keduanya pada salinan bagian yang sudah ditandai. Pilihan tampilan salinan berdiri sendiri, sementara arah lampu tetap tersimpan di meja. | Tandai hanya kepala formulir. Dari aula, buka Tas pada lebar 320 piksel, perbesar sampai nomor slip terbaca, lalu kembali ke entri semula. Isi keberatan baru ikut tersalin setelah ditemukan. |
| 3 | **Bunyi mesin tik sebagai penunjuk ruang.** Ketukan terdengar dari balik kisi. Saat kereta mencapai ujung, bel berbunyi sekali dan tuas luar terangkat. Sesudah baris terakhir, bunyi berganti menjadi gesekan baki di sisi kiri. | Dari kursi tunggu, temukan mesin dan baki dengan suara aktif. Ulangi dengan suara mati dan efek gerak rendah menggunakan posisi tuas serta gerakan baki. Saat pemain berhenti di menu jeda, bunyi juga berhenti. |

## Fitur bab baru

| Urutan | Fitur | Cara mengujinya |
| --- | --- | --- |
| 4 | **Galeri Antrean Malam.** Ambil karcis kunjungan dari dispenser, buka pintu di sebelahnya, lalu telusuri lorong kursi lipat sampai ke loket kaca dan bilik mesin panggil. Grendel di bilik membuka jalan pendek kembali ke Biro Pengaduan. | Berjalan dari slot v55 yang telah mencapai 11.30 sampai kembali ke meja laporan. Mulai langsung dari Pilih Bab menyediakan laporan 11.30 sebagai rujukan. Karcis kunjungan dan bukti lama Darman memiliki label terpisah. |
| 5 | **Papan panggil yang melompati satu nomor.** Pasang pita panggilan arsip dari shift Darman pada pembaca berengkol. Setiap takik menggerakkan satu pelat angka. Di antara C-23 dan C-25 ada satu takik tanpa lubang cetak. Pemain bisa membalik arah, memeriksa takik itu dan menandai kedua angka yang mengapitnya. | Pemain dapat memperagakan lompatan dengan satu jari atau tombol panah, memperbaiki tanda yang salah, dan melanjutkan dari takik yang sama setelah memuat ulang. Pita arsip tetap utuh selama diputar. |
| 6 | **Hantu Penjaga Giliran.** Dari pintu galeri, pemain melihat penjaga berseragam menyusuri kursi sambil menengadahkan tangan. Jika pemain menyelinap melintasi tali antrean, ia menghadang. Jika karcis kunjungan diletakkan di penjepit pada ujung barisan, ia melubanginya, membuka tali, dan mempersilakan pemain ke bilik. | Kedua perilaku bisa diamati dari lorong. Sesudah dihadang, pemain dapat mundur dan mencoba lewat penjepit dengan bukti tetap tersimpan. Jalur yang sudah dibuka tetap bisa dilalui saat pemain selesai membaca atau kembali dari jeda. |
| 7 | **Laporan 11.45 tentang giliran Darman.** Buku penerbitan memasangkan P-08 dengan karcis C-24 pada shift yang sama. Pemain mencocokkan entri itu dengan dua nomor berurutan pada pita arsip. Kesimpulan yang bisa disahkan adalah bahwa giliran Darman terlewati saat pemanggilan. Penyebab lompatan masih terbuka. | Buku saja cukup untuk mengetahui nomor Darman. Laporan baru bisa disahkan setelah urutan pada pita diperiksa. Sesudah muat ulang, laporan 11.30 dan 11.45 serta kedua sumber dapat dibaca dari Tas. |

## Pengujian

- Perjalanan dari Pilih Bab pada desktop dan dari simpanan v55 pada layar sentuh 320 piksel mencapai 11.45. Kedua perjalanan mencoba memotong antrean, menyerahkan karcis, menandai takik yang salah, memuat ulang, memperbaiki satu tanda dan kembali ke biro lewat pintasan. Laporan 11.30 dan 11.45 masih bisa dibaca dari Tas. [Desktop](artifacts/v56/desktop-journey.json) · [Sentuh](artifacts/v56/touch-journey.json)
- Pengujian di Biro Pengaduan memeriksa satu bagian lembar alas dari Tas, mencatat bunyi mesin melalui audio spasial, tiga bel ujung baris dan gesekan baki di sisi kiri. Selama jeda permainan, mesin berhenti berbunyi. [Mesin tik dan salinan](artifacts/v56/typist.json)
- Pembaruan cache v55 ke v56 mempertahankan data slot. Bab yang telah diunduh bisa dibuka kembali saat offline di 11.30. [Uji offline](artifacts/v56/offline.json) · [Aturan kasus dan simpanan](artifacts/v56/rules.json)
- Di web publik, WebKit membuka bab baru dari Pilih Bab dan menandai pintu dari Tas. Perjalanan sentuh kedua meneruskan simpanan v55 hingga 11.45 dan membuka kembali laporan setelah muat ulang. Beranda dan 22 berkas publik cocok dengan paket rilis. [Mulai dari web](artifacts/v56/public-start.json) · [Perjalanan publik](artifacts/v56/public-journey.json) · [Verifikasi berkas](artifacts/v56/public-assets.json)
- Pengujian HP memakai emulasi browser. [Versi Cloudflare aktif](artifacts/v56/deployment.json)
