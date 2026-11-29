# Lembur Terakhir v20.0.1 — Penunggu Jam Nol

Enam fitur utama serta kesulitan dan variasi shift masuk versi ini. Episode solo menjadi pilihan awal; Shift Klasik tetap tersedia di beranda. Kooperasi tidak termasuk lingkup ini.

## Bermain

Buka https://lembur-terakhir.ariepologeek.workers.dev/?update=jamnol-v20 dan pastikan beranda menampilkan v20.0.1. Pilih **Penunggu Jam Nol**, kesulitan, lalu Mulai. Simpanan lama dilanjutkan melalui tombol **Lanjutkan**; tombol Mulai mengganti simpanan dengan episode baru.

- **WASD / joystick:** bergerak; mouse/geser layar: melihat; **E / Interaksi:** benda dan pintu.
- **M / Tandai denah:** tujuan berikut, pintu yang perlu dibuka, serta tab Kompleks, Basement B2, Rooftop.
- **I / Tas:** barang, petunjuk Laras, kode antena, dan bukti penunggu.
- **C / Foto:** dokumentasikan sosok yang terlihat. Powerbank di kantin mengisi kuota kembali.
- **G / Baut:** alihkan satpam dengan bunyi di depanmu. Isi ulang dua baut di loker sekring yang benar.
- **P / Jeda:** berhenti atau simpan dan kembali ke menu. Bilik berlindung mematikan senter; tombol Keluar mengembalikan kontrol.

## Alur dan akibat

Catatan resepsionis → sekring gudang ATK → panel jalur kompleks di genset → foto kuntilanak atrium → tas kesaksian parkir → lift servis B2 → katup tekanan → rekaman Laras → laporan kantor → lift rooftop → tiga kanal antena → keputusan radio → helipad → lobi pagi.

Lampu kompleks berubah setelah sekring terpasang. Katup diputar tiga kali pada benda fisik untuk membuka akses arsip; kode antena ada pada rekaman, kemudian masing-masing kanal diubah dan diverifikasi. Lift selalu menyediakan perjalanan kembali. Misi penting dan hadiah tidak berulang setelah dimuat.

Radio **Lindungi Tim** memerlukan Mira, Anton, dan Tia benar-benar berjalan sampai helipad untuk Pulang Bersama. **Siarkan Bukti** membuka jalur Whistleblower. **Bebaskan Laras** memerlukan pengembalian namanya di atrium dan menghasilkan Resign Elegan. Berangkat sebelum rekan aman meninggalkan akibat dalam epilog. Kehabisan kewarasan tetap dapat mengakhiri shift.

Kuntilanak mengintai saat tidak dilihat; tatapan menahannya dan pengembalian nama menenangkannya. Pocong memberi bunyi kain sebelum melompat dan berhenti saat diperhatikan. Satpam berpatroli, menyelidiki suara lari/pintu/baut, mengejar saat melihat pemain, mencari di lokasi terakhir, kemudian kembali. Navigasi menghormati dinding dan pintu tertutup. Bilik memutus deteksi. Tawa, bisikan, kain, serta langkah berasal dari posisi sosok dan mengikuti volume, mute, jeda, serta teks arah suara.

## Kesulitan dan variasi

| Pilihan | Kecepatan penunggu | Penalti tersergap | Pengurasan tenaga |
|---|---:|---:|---:|
| Jelajah | Pengamatan aman | 0 | 25% laju klasik |
| Cerita | 1× | 8 kewarasan | 50% |
| Sulit | 1,3× | 15 kewarasan | 85% |

Pertemuan pertama memberi waktu pengamatan sampai catatan pertama dibaca. Tersergap mengembalikan pemain ke area aman dengan barang tetap utuh, disertai jeda antartangkapan. Teh kantin dapat dipakai kembali setelah 30 detik; powerbank setelah 20 detik. Seed menentukan loker sekring, bay kesaksian, nomor berkas, dan kode antena. Aturan penunggu tetap sama.

## Implementasi dan validasi

Dunia lengkap: **26 ruangan, 8 koridor, 32 pintu**, dengan 117 definisi anomali klasik. Lima ruang baru dan satu koridor membentuk B2 serta rooftop. Lampu aktif terdekat dibatasi berdasarkan kualitas agar wilayah jauh tidak menambah jumlah lampu shader tanpa batas. Demo dibangun terpisah dan tidak memuat modul episode lengkap.

Uji otomatis berada di `artifacts/v20`: aturan misi untuk 100 seed; perjalanan fixture fisik sampai ending; checkpoint, jeda dan pemulihan; tab denah/inventaris pada viewport sentuh; jalur hantu melalui pintu dan buffer audio spasial. Laporan perjalanan kontrol biasa serta verifikasi produksi/publik dicatat terpisah agar berbeda dari fixture yang mengubah posisi atau waktu simulasi.

Pengujian pada HP fisik dan playtest lima pemain baru masih perlu dilakukan. Angka FPS dari browser dengan software renderer tidak digunakan sebagai klaim performa perangkat pengguna. Target durasi 15–25 menit tetap sasaran desain sampai ada pengukuran pemain.

Patch 20.0.1 memastikan layar akhir episode memakai epilog keputusan radio, tanpa ringkasan cerita klasik yang tidak dimainkan. Setiap jenis penunggu hanya menambah satu hitungan bukti, termasuk ketika melanjutkan simpanan awal v20.

Hasil validasi dan batas pengujian dirangkum di VALIDASI-v20.md. Publikasi terakhir terverifikasi di alamat yang sama pada v20.0.1.
