# Validasi v27.1.0

Perbaikan tujuh temuan pada [audit pemain](AUDIT-PEMAIN-v27.md).

Dipublikasikan pada 15 November 2026 pukul 13.57 WIB ke [alamat utama](https://lembur-terakhir.ariepologeek.workers.dev/). Versi Worker `ae877842-4353-4cf0-a5eb-c6ac6728da82` aktif pada 100% trafik. Deployment `205951b2-1506-4ec0-988c-8b23c6f50033` dikonfirmasi melalui API. Paket berisi 18 berkas dengan SHA-256 `330210da3fc4c4c52cdd541ea6e5ba4cda593cb5696ae7f4378b6dd8e2e27ba9`.

## Hasil

- Build game lengkap dan demo lulus. Peringatan build mencakup ukuran chunk dan stylesheet font yang dibaca saat runtime. Semua 18 berkas paket, termasuk font, cocok byte demi byte dengan preview.
- Beranda diuji pada profil baru di 320 × 568 dan 390 × 844. Batas bawah tombol Mulai berada pada sekitar 238 dan 241 piksel. Tombol hotel dapat dibuka lewat Pilih bab lalu dipakai melalui pilihan slot biasa. Profil sentuh baru memakai Ringkas. Mode Klasik/Harian dan demo juga dapat dimulai.
- Simpanan hotel selesai dari v27 dapat dilanjutkan melalui antarmuka. Pada 320 × 568, batas bawah tombol Lanjutkan sekitar 345 piksel. Tas menampilkan hasil Budi pada 05.10.
- Jalur kantor dimainkan dengan joystick sentuh dari beranda ke atrium, Hadap, dan kusen resepsionis. Satu ketukan membuka pintu tanpa membuka denah, kemudian pemain berjalan masuk dan membaca buku absen. Sasaran pengembalian nama tersembunyi sebelum rekaman. Sesudah run biasa, dua fixture keadaan tersimpan memeriksa target saat rekaman tersedia dan belum tersedia.
- Fixture modul kontrol memakai pintu serta kusen sebenarnya. Sasaran awal pintu tertutup didahulukan, kapur tetap dapat dipilih secara eksplisit, dan kapur kembali menjadi pilihan setelah pintu terbuka. Enam keadaan preferensi memeriksa HP baru, desktop baru, Lengkap, Transparan, serta preferensi lama.
- Jalur hotel dari beranda, slot, peron, buku tamu, tangga, hingga lubang intip dimainkan dengan W/mouse/E/C. Run development hanya membaca posisi dan hasil untuk membantu pengukuran. Run build akhir pada preview membaca DOM serta metadata album tanpa akses ke global aplikasi atau injeksi. Foto sosok tercatat sebagai Tamu Kamar 307, lantai 3, Penginapan Transit · Kamar Jaga · Aman. Foto berikutnya saat menghadap menjauh menjadi Foto lingkungan pada lokasi yang sama. Keduanya menyimpan gambar.
- Fixture geometri dan audio hotel memeriksa bidikan melalui aperture, tembok, arah belakang, dan pintu tertutup. Hanya bidikan yang terlihat menghasilkan identifikasi. Panel memudar saat penampakan dan kembali sesudahnya. Tiga peristiwa gerak gagang masing-masing menghasilkan satu sampel ketukan sepanjang 105 milidetik. Penggunaan efek ketukan lama mempertahankan durasi 340 milidetik.
- Pembaruan v27 ke v27.1 memakai kedua paket dan service worker sebenarnya pada satu alamat lokal tanpa query. Tombol Terapkan pembaruan mengaktifkan versi baru, mempertahankan checkpoint dan slot/cadangan identik byte demi byte, serta membersihkan cache lama. Perjalanan Bagasi lama dapat dilanjutkan.

Seluruh 18 aset publik dan HTML alamat utama cocok byte demi byte dengan paket. Uji antarmuka langsung pada URL publik lulus untuk mulai hotel melalui pilihan bab pada dua ukuran HP, Ringkas, mode Klasik/Harian, demo, serta Lanjutkan simpanan hotel v27. Tidak ada error JavaScript.

Laporan berada di `artifacts/v27.1` dan `artifacts/audit-pemain/hotel`. Pengujian HP memakai emulasi browser. Performa HP fisik dan ending baru tidak diukur dalam rilis perbaikan ini.
