# v52.0.0 · Sudut yang Hilang

**Build v52 tersedia di proyek.** Mulai dari **Pilih bab → Mulai Sudut yang Hilang**, atau baca daftar rekaman di ujung S-4 setelah laporan 10.30.

Laporan 10.30 di *Dinding yang Tidak Tercatat* mencatat bahwa ruang S-4 terakhir dibuka pukul 10.08 saat salinan kiriman 061 dititipkan. Di v52, daftar rekaman keamanan yang ditemukan di ruang simpan mengarah ke dua kamera dengan jam berbeda. Satu kamera merekam pintu S-4. Kamera lain merekam meja pengalihan. Pemain menyelidiki barang apa yang keluar saat pintu dibuka dan ke mana barang itu dibawa.

## Perbaikan untuk pemain

| Urutan | Usulan | Kriteria uji |
| --- | --- | --- |
| 1 | **Urungkan satu langkah penyelarasan denah v51.** Tambahkan tombol **Urungkan** untuk membatalkan geseran atau putaran terakhir. | Geser, putar, lalu tekan **Urungkan** dua kali. Kedua tahap bisa dikembalikan satu per satu, termasuk setelah membuka kembali simpanan ketika denah masih dalam pengerjaan. Denah yang sudah disahkan tetap bisa dibaca di Tas. |
| 2 | **Tandai tujuan langsung dari denah.** Tambahkan tombol **Rute ke sini** pada pintu dan titik yang sudah ditemukan. Gunakan penunjuk yang berpindah dari satu simpang ke simpang berikutnya. | Tandai Loket B dari Lorong Mikrofilm dengan grendel masih tertutup. Penunjuk menuntun lewat Ruang Retur. Setelah grendel dibuka, rute dapat memakai pintas. Penunjuk bisa dibatalkan dari denah. |
| 3 | **Berkas bab aktif di bagian atas Tas.** Tampilkan rujukan, temuan, dan laporan yang sudah didapat untuk kasus yang sedang dimainkan. Sediakan **Semua berkas** untuk membuka bab sebelumnya. | Dari Sayap Renovasi, pemain bisa membuka hasil ukur dan laporan dengan sedikit ketukan. Saat kembali dari berkas bab lama, posisi baca tetap pulih dan fokus kasus aktif tetap terlihat. |

## Fitur bab baru

| Urutan | Fitur | Pengalaman pemain dan kriteria uji |
| --- | --- | --- |
| 4 | **Pos Rekaman.** Pintu di ujung S-4 menuju bilik monitor, lorong kabel, dan meja pengalihan. Grendel di sisi meja membuka pintasan ke Sayap Renovasi. | Pemain dari simpanan 10.30 bisa menemukan jalan lewat daftar rekaman di S-4. Pemain yang masuk lewat **Pilih bab** mendapat ringkasan bukti awal yang diperlukan. Pintu pintas bisa dilalui dari kedua sisi setelah dibuka. |
| 5 | **Sinkronkan dua rekaman pukul 10.08.** Jeda dan majukan tiap rekaman satu bingkai. Gunakan lampu indikator pintu yang terlihat dari kedua sudut sebagai penanda kejadian yang sama. Setelah waktunya sejajar, ikuti perpindahan kotak hingga labelnya terlihat di kamera kedua. | Pemain dapat menyetarakan waktu lewat tombol sentuh atau keyboard, mengoreksi selisih yang salah, dan melanjutkan dari posisi rekaman yang tersimpan. Kejadian penanda tetap jelas dengan suara dimatikan. |
| 6 | **Hantu Penjaga Monitor.** Pada monitor pantauan lorong, sosoknya terlihat beberapa detik sebelum benar-benar muncul. Pemain mengamati dari bilik aman, lalu memilih waktu menyeberang ke meja pengalihan. | Pantauan lorong punya label dan layar tersendiri. Pemain dapat mempelajari selang kemunculan hantu dengan suara mati dan efek gerak rendah. Jika tertangkap, pemain kembali ke bilik dengan posisi rekaman dan bukti yang masih tersimpan. |
| 7 | **Laporan 10.45.** Temukan slip pengalihan fisik yang nomornya cocok dengan label kotak. Gunakan kedua rekaman dan slip untuk mencatat barang apa yang keluar dari S-4 serta tujuan berikutnya. | Pilihan slip yang keliru bisa diperbaiki dengan membuka lagi rekaman dan pembanding. Laporan 10.30 dan 10.45 serta bukti 10.08 tersedia di Tas setelah memuat ulang. |

## Urutan pengerjaan dan uji

Mulai dari tombol **Urungkan** dan susunan Tas agar bukti lama lebih cepat dibuka. Buat prototipe dua rekaman dengan satu penanda visual dan uji apakah pemain bisa menyelaraskannya pada HP tanpa petunjuk yang menyebut selisih jam. Setelah itu, sambungkan Pos Rekaman, jalur hantu, pilihan rute di denah, dan laporan.

Uji lewat simpanan v51 dan dari **Pilih bab**, pada desktop dan HP potret. Muat ulang saat rekaman belum sejajar, setelah menemukan label kotak, dan setelah mencatat laporan. Periksa rute sebelum dan sesudah grendel dibuka, serta jalankan teka-teki dengan suara mati dan efek gerak rendah.

## Hasil pengujian

- Perjalanan dengan joystick dimulai dari simpanan v51. Posisi klip pulih sebelum sinkron dan setelah label ditemukan. Pemain menyelaraskan dua rekaman dengan suara mati, kembali ke bilik ketika tertangkap, mengoreksi pilihan slip, dan menuntaskan laporan 10.45. Setelah pintas dilalui dan permainan dimuat ulang, laporan 10.30 dan 10.45 bisa dibuka kembali. [Perjalanan sentuh](artifacts/v52/touch-journey.json)
- Bab bisa dimulai langsung lewat Pilih bab dan dituntaskan dengan keyboard serta mouse. [Perjalanan desktop](artifacts/v52/desktop-final-journey.json)
- Pada layar 320 piksel, dua langkah denah bisa diurungkan setelah muat ulang. Tas mengelompokkan berkas aktif dan mengembalikan posisi baca berkas lama. Pintu tertutup mengarahkan rute memutar. Pintu terbuka mengarahkan pemain langsung ke Loket B. Pembatalan berfungsi dari denah. [Chromium](artifacts/v52/chromium-improvements.json) · [WebKit](artifacts/v52/webkit-improvements.json)
- Rute saat grendel mikrofilm tertutup mencapai Loket B dalam delapan penanda dengan melewati pintu Ruang Retur. [Jejak penanda](artifacts/v52/chromium-route.json)
- Pemutaran setelah pembaruan offline memulihkan slot v51 dan laporan 10.30. Build penuh dan demo lulus. [Uji offline](artifacts/v52/offline.json) · [Manifest paket v52](artifacts/v52/candidate/worker-manifest.json)
