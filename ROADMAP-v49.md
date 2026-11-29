# v49.0.0 · Tabung Tanpa Pengirim

**Sudah terbit di [web utama](https://lembur-terakhir.ariepologeek.workers.dev/).** Masuk dari Pilih Bab atau lanjutkan simpanan dengan laporan percetakan 09.45.

Register percetakan pada laporan 09.45 menyebut **Biro Arsip Pusat** dan penerima **S. Wiratma**. Bab ini dimulai dengan sebuah tabung yang kembali dari biro itu dalam keadaan kosong. Pemain menyelidiki pertanyaan yang masih terbuka setelah membaca register. Ke loket mana Wiratma meneruskan perintah penghapusan nama Darman?

## Perbaikan pengalaman pemain

| Urutan | Usulan | Cara mengujinya |
| --- | --- | --- |
| 1 | Pasang plang dua arah di persimpangan penting, dimulai dari jalur resepsionis–pos satpam–Gudang ATK. Pakai nama ruangan dan simbol yang sama dengan denah. | Pemain baru bisa berjalan ke gudang dan kembali ke resepsionis dengan membaca plang dari kedua arah, termasuk saat panel Ringkas dan penunjuk pintu dimatikan. |
| 2 | Izinkan pemain menyematkan satu pesan per slot. Di Ringkas, tombol Tas menampilkan ikon penanda kecil. Ketuk untuk membuka kutipan asli beserta sumbernya, lalu tutup dengan satu sentuhan. | Sematkan catatan absen, terima beberapa WA, lalu simpan dan lanjutkan. Petunjuk loker yang benar tetap dapat dibuka dan joystick tetap dapat dipakai saat kutipan ditutup. |
| 3 | Tambahkan pencarian dan filter ke Pilih Bab, serta tombol untuk kembali ke bab terakhir pada slot aktif. Tampilkan prasyarat bab terkunci di hasil pencarian. | Ketik “cetakan” di HP, buka hasilnya, lalu kembali ke daftar. Melanjutkan slot lama membawa pemain ke checkpoint yang sudah dimiliki. |

## Fitur bab baru

| Urutan | Usulan | Cara mengujinya |
| --- | --- | --- |
| 4 | Sambungkan pintu belakang Rumah Percetakan ke loket penerimaan Biro Arsip Pusat, galeri pipa, dan ruang retur. Dari ruang retur, pemain dapat membuka pintas kembali ke loket. | Tempuh seluruh rute dengan berjalan kaki lalu kembali melalui pintas. Setelah Jeda dan Lanjutkan, posisi pemain serta keadaan pintu sesuai dengan simpanan. |
| 5 | Buat teka-teki pengiriman tabung pneumatik. Pemain mengatur dua percabangan pipa dan mengirim satu tabung uji. Jendela intip memperlihatkan lintasannya. Salah arah mengantar tabung ke baki yang bisa didatangi untuk mengambilnya kembali. | Coba rute keliru lalu perbaiki. Tabung muncul di baki sesuai posisi tuas saat pengiriman. Simpan saat tabung bergerak lalu lanjutkan tanpa kehilangan atau menggandakannya. |
| 6 | Hadirkan **Petugas Retur**, hantu yang mendatangi loket tempat bel kedatangan berbunyi. Pemain bisa mengirim tabung ke loket kosong untuk memancingnya menjauh. Lampu loket ikut berkedip agar perilakunya dapat dipelajari saat audio mati. | Amati dua pengiriman ke loket berbeda. Petugas berjalan mengikuti bel masing-masing dan pemain dapat membaca tanda kedatangannya dari tempat aman. |
| 7 | Tutup kasus dengan menyandingkan register 09.45 dan slip pengalihan asli. Pemain menentukan loket penerusan dari nomor kiriman dan cap penerima. Pilihan keliru memperbolehkan pemeriksaan ulang. Pilihan yang didukung kedua dokumen membuka laporan **10.00**. | Pemain bisa membuka kedua sumber berdampingan di HP, mengoreksi pilihannya, lalu membaca kembali laporan dari simpanan. Register lama tetap tercatat di percetakan. |

Uji perjalanan sentuh dimulai dari simpanan percetakan lama. Pemain berjalan melewati pintu belakang, mengirim tabung ke kedua baki, memuat ulang saat tabung bergerak, membuka pintas, memancing petugas menjauh, dan mengoreksi pilihan loket hingga laporan 10.00. [Perjalanan di web publik](artifacts/v49/public-journey.json) · [Aturan keempat rute pipa](artifacts/v49/rules.json)

Tujuh lokasi di jalur kantor memiliki plang di kedua sisi. Penanda R, P, dan G juga muncul di denah. [Pemeriksaan plang di web publik](artifacts/v49/signs.json)

Pencarian bab, filter dan melanjutkan slot aktif diuji di browser. Catatan Laras yang disematkan bertahan saat memuat ulang. Tata letak catatan tetap terbaca dalam 30 kombinasi tampilan. Paket offline lama juga bisa diperbarui lalu melanjutkan simpanan percetakan. [Menu publik di WebKit](artifacts/v49/public-webkit-home.json) · [Sematan per slot](artifacts/v49/pin.json) · [Tata letak](artifacts/v49/layout.json) · [Pembaruan offline](artifacts/v49/offline.json)

Penerapan v49 menerima seluruh trafik. Halaman utama dan 22 berkas di manifest rilis diperiksa dari URL publik dan cocok dengan build lokal. [Penerapan produksi](artifacts/v49/deployment.json) · [Pemeriksaan berkas publik](artifacts/v49/public-assets.json)

Pengujian Safari dan tautan Instagram pada iPhone fisik masih merupakan tindak lanjut v48. Rincian pengujian browser dan simulator tersedia di [validasi v48](VALIDASI-v48.md).

Uji perjalanan memakai Chromium dalam emulasi sentuh. Alat uji membaca posisi dan sasaran interaksi untuk menggerakkan joystick dan kamera. Progres bab diperoleh melalui kendali pemain. Pengujian menu publik di WebKit memakai halaman produksi langsung.
