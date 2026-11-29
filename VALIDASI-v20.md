# Validasi Penunggu Jam Nol — 14 November 2026

Rilis publik terakhir: **v20.0.1**, 100% pada Worker yang sama. Alamat pembaruan: https://lembur-terakhir.ariepologeek.workers.dev/?update=jamnol-v20.

## Hasil yang sudah diperiksa

| Pemeriksaan | Hasil dan batas |
|---|---|
| Build lengkap + demo | `npm run build:all` lulus TypeScript dan dua build; demo tidak memuat modul episode penuh. |
| Aturan misi dan variasi | 2.358 tindakan pada 100 seed lulus, termasuk urutan salah, hadiah satu kali, kode antena, tiga keputusan, dan pemulihan. |
| Perjalanan kontrol biasa | Build produksi v20.0.0 ditamatkan melalui mouse, W/E/C sampai Pulang Bersama. Referensi permainan dan rute hanya dibaca; posisi, sumber daya, jawaban, dan waktu tidak diubah. Patch 20.0.1 mengoreksi ringkasan ending dan hitungan foto; regresinya diuji terpisah. |
| Tiga jalur keputusan | Fixture fisik menyelesaikan Lindungi Tim, Siarkan Bukti, dan Bebaskan Laras sampai victory. Fixture memakai posisi diagnostik dan percepatan simulasi, sehingga tidak disebut playtest manusia. |
| Simpan–lanjutkan | Posisi, barang, kewarasan/saldo, pintu, dan keadaan misi dipertahankan. Reload diuji di B2 setelah dua putaran katup, di rooftop sebelum gerbang dibuka, serta saat bersembunyi. Format simpanan lama tetap dimuat sebagai shift klasik. |
| Pemulihan | Kamera habis dapat diisi; teh mengembalikan tenaga; waktu tunggu berlaku; keluar dari bilik mengembalikan kontrol dan senter. |
| Penunggu | Tatapan menghentikan gerak, pocong memberi tanda lompatan, satpam menyelidiki bunyi/mencari. Pengujian collider membuktikan pintu tertutup menahan jalur; pintu terbuka memungkinkan perpindahan. |
| Audio | Buffer tawa/bisikan/kain berisi sampel valid, panner HRTF, serta mute/jeda bekerja. Ini verifikasi teknis, bukan evaluasi pendengaran oleh pemain. |
| Kontrol sentuh | Viewport 390×844 dan 844×390: tas, tujuan, dan tiga tab denah dapat dioperasikan dengan tap. |
| Publik v20.0.1 | Seluruh 18 aset publik cocok checksum dengan `dist`; mulai dari beranda, kuntilanak terlihat, C menghasilkan foto yang tercatat di tas, dan tab B2/rooftop berfungsi pada desktop serta viewport HP. Tidak menyisipkan akses debug pada pemeriksaan publik ini. |
| Cache lama | Service worker v19.1.1 berpindah ke v20.0.1 melalui tautan pembaruan, cache lama dibersihkan, penanda progres lokal tetap ada. |
| Tampilan akhir | Patch memisahkan epilog episode dari epilog shift klasik dan menghitung satu bukti per jenis penunggu. |

Laporan rinci, screenshot, serta identitas/checksum publikasi disimpan di `artifacts/v20`. Cadangan source dan Worker sebelum v20 juga tersedia di folder itu. Versi Worker publik: `1a0c57e7-c253-40ca-8549-cd0b4d6f6754`; SHA-256 paket: `65168e689b5cb262c73fa265cdfa1ed6172170e9c235c781d249c34866f95a0d`.

## Belum divalidasi

Playtest lima pemain baru, performa pada HP fisik, dan target durasi pemain 15–25 menit masih memerlukan pelaksanaan. Browser pengujian menggunakan Chromium headless/software renderer; hasilnya tidak mewakili FPS perangkat pengguna. Kooperasi dua pemain dikecualikan sesuai lingkup yang dipilih.
