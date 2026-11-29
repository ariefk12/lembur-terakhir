# v58.0.0 · Kunci yang Pulang Dua Kali

Laporan 12.00 menetapkan bahwa pedal **maju saja** pada PP-04 meninggalkan takik C-24 tetap utuh. Kartu mesin tidak menyimpan nama operator. Petunjuk berikutnya ada pada kunci pintu bengkel. Di loket penitipan ada dua carik pengembalian untuk satu pintu pada shift Darman. Mengapa kuncinya tercatat pulang dua kali?

v58 tersedia di [web Lembur Terakhir](https://lembur-terakhir.ariepologeek.workers.dev/). Mulai lewat **Pilih Bab** atau lanjutkan laporan bengkel **12.00** dan ikuti penanda ke pintu Gudang Gulungan.

## Perbaikan untuk pemain

| Urutan | Perubahan | Kriteria selesai |
| --- | --- | --- |
| 1 | **Umpan balik lampu periksa.** Saat pita latihan keliru, pemain bisa mengetuk masing-masing takik untuk melihat apa yang terjadi pada kertas. Misalnya, pada urutan lubang–lubang–lubang, cahaya menembus takik tengah. Contoh terakhir tetap bisa dibuka di mesin ketika pemain memasang pita baru. | Buat pita yang keliru, periksa takik tengah, ganti gulungan, lalu muat ulang. Contoh lama dan latihan yang sedang dikerjakan tetap bisa dibedakan. Pita arsip tetap menyimpan urutan asli. |
| 2 | **Dua sumber dalam satu pandangan.** Di meja PP-04, tampilkan cuplikan pita dan baris kartu pilihan tepat di atas tombol penyandingan. Saat pemain berpindah antara C-23 dan C-25, pilihan sebelumnya tetap terlihat. Kedua dokumen lengkap tetap bisa dibuka. | Pada lebar 320 piksel dan teks besar, ubah hanya pilihan C-25, baca kedua cap sampai tuntas dan kembali dari dokumen tanpa kehilangan posisi. |
| 3 | **Jejak Operator lebih mudah diikuti.** Beri tapak sepatu bentuk tumit dan ujung kaki yang jelas di persimpangan rak. Saat disorot senter, debu di tepinya tampak lebih terang. Pemain yang berpaling saat sepatu berjalan bisa menemukan arah lagi dari lantai. | Dengan audio mati, efek gerak rendah dan panel Ringkas, pemain bisa kembali ke lintasan setelah salah belok dan menemukan laci. Jejak bertahan selama daya padam. |

## Fitur bab baru

| Urutan | Fitur | Kriteria selesai |
| --- | --- | --- |
| 4 | **Lorong penitipan dan Loket Kunci Malam.** Pintu samping Gudang Gulungan menuju lorong loker, loket berkaca dan ruang gantungan di belakangnya. Dari ruang gantungan, pemain membuka pintasan kembali ke lampu periksa. Pada laporan 12.00 tersedia tindakan **Tandai loket kunci**. | Lanjutkan slot v57 dan tempuh rute pulang-pergi dengan berjalan kaki. Mulai dari Pilih Bab menyediakan laporan 12.00 berlabel **Rujukan awal**. |
| 5 | **Rekonstruksi papan pinjam-kembali.** Setiap kunci punya keping bernomor seri. Saat kunci dipinjam, petugas menggantinya di kait dengan tanda peminjam. Pemain memakai replika untuk memutar ulang urutan shift, memindahkan kunci dan tanda di antara dua kait dan baki. Pada pengembalian pertama, pemain harus memperhitungkan bahwa satu kunci masih dipinjam. | Jalankan rekonstruksi sampai pengembalian pertama, simpan, lalu lanjutkan. Setiap keping berada di satu tempat. Pemain bisa mundur satu kejadian dan memperbaiki susunannya lewat ketuk atau keyboard. |
| 6 | **Hantu Juru Kunci di Balik Kaca.** Ketuk kaca dari depan loket. Sosok petugas muncul dan menggantung kunci. Saat ia pergi, pantulan tangannya masih berada di kaca, menunjuk ke bawah baki pengembalian. Pemain bisa mengitari loket dan menarik baki untuk menemukan carik kedua. | Sosok dan tangan terlihat dari posisi mengetuk, termasuk saat suara mati. Pantulan menunggu sampai baki diperiksa. Mengetuk lagi mengulang penampakan tanpa menggandakan bukti. |
| 7 | **Laporan 12.15 tentang akses bengkel.** Buku inventaris memasangkan dua nomor seri dengan pintu bengkel PP-04, masing-masing untuk kunci utama dan cadangan. Pemain mencocokkan seri pada kedua carik pengembalian dengan inventaris dan shift. Kesimpulannya, dua kunci berbeda untuk pintu itu dikembalikan pada malam yang sama. Identitas orang yang menginjak pedal masih terbuka. | Satu carik atau rekonstruksi saja belum cukup untuk mengesahkan laporan. Pemain dapat mengoreksi pasangan seri, mengesahkan hasilnya, lalu membaca kembali sumber serta laporan 12.00 dan 12.15 dari Tas setelah muat ulang. |

## Pengujian

- Dari slot v57 dengan laporan 12.00 dan dari Pilih Bab, pemain berjalan dari gudang sampai loket, mengetuk kaca, mengitari loket untuk menarik baki, menyusun replika, lalu kembali lewat pintasan. Papan dimuat ulang setelah pengembalian pertama. Kedua jalur menguji jawaban yang keliru sebelum menyelesaikan laporan. [Desktop dari slot v57](artifacts/v58/final-local-journey.json) · [Layar sentuh 320 piksel](artifacts/v58/touch-journey.json)
- Di bengkel, pemain membuat tiga lubang, membaca takik tengah, menyimpan contoh lama, lalu menggantinya dengan pita baru. Setelah muat ulang, contoh terdahulu masih bisa dibuka. Pengujian membuka dan menutup kedua sumber lengkap di meja PP-04 serta memeriksa pilihan dan posisi baca. [Uji bengkel](artifacts/v58/bengkel-journey.json)
- Pemeriksaan aturan menguji seri yang tertukar, perbedaan shift, pengambilan carik dari belakang loket, pemutaran ulang penampakan, serta sorotan senter pada tepi jejak. Pembaruan unduhan v57 ke v58 memuat kembali slot 12.00 saat jaringan dimatikan. [Aturan kasus](artifacts/v58/rules.json) · [Pembaruan offline](artifacts/v58/offline.json)
- Di situs publik, WebKit membuka bab dan menandai pintu dari Tas. Perjalanan dengan kontrol sentuh mencapai laporan 12.15, memuat ulang, dan membaca kembali kedua laporan. Halaman utama dan 22 berkas publik cocok dengan paket rilis. [WebKit](artifacts/v58/public-start.json) · [Perjalanan publik](artifacts/v58/public-journey.json) · [Berkas publik](artifacts/v58/public-assets.json) · [Rilis aktif](artifacts/v58/deployment.json)

Pengujian sentuh menggunakan emulasi browser.
