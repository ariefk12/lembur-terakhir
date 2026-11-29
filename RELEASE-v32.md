# v32 — Pintu Setengah

Dipublikasikan 15 November 2026 pukul 19.02 WIB ke [alamat yang sama](https://lembur-terakhir.ariepologeek.workers.dev/). Seluruh delapan fitur pada [ROADMAP-v32.md](ROADMAP-v32.md) telah diimplementasikan.

- Perekam memperlihatkan jarak minimum 4 m dan durasi minimum 1 detik. Rekaman diam tidak dianggap layak; Record / Stop / Play serta penghentian otomatis memberi status lokal yang memudar.
- Tas memiliki pilihan fokus Kamar 307, Cermin, Kisi, Peron, Gema dan Pintu Setengah dengan progres tersimpan terpisah.
- Penyeberangan utara tersambung ke bengkel timur, ruang ambang, halaman bongkar, serta jalur pulang dengan kait dari dalam. Bab dapat dimulai tanpa menyelesaikan pemeriksaan peron.
- Collider pintu rol mengikuti tinggi aktual: tertutup, rendah 1,28 m dan penuh 2,8 m. Tubuh berdiri terhalang pada celah rendah; merunduk dapat lewat. Penjepit mencegah dongkrak melorot. Pintu tidak menimpa pemain atau sosok yang masih di bawah ambang.
- Penjaga Ambang setinggi 2,5 m tertahan celah rendah. Bukaan penuh melepasnya; lonceng menariknya kembali. Pemulihan lokal menjaga kemajuan, dengan penalti sesuai kesulitan.
- Cetakan lima takik di sisi dalam, pilihan logam, kikir bertingkat, blanko latihan baru, kunci 3D dan lubang kunci fisik membentuk puzzle akses servis. Profil bervariasi menurut seed.
- Kunci yang cocok membuka akses halaman pagi. Cahaya, gerbang, jam dan laporan 06.00 tersimpan saat Lanjutkan.

Mulai melalui **Pilih bab → Mulai Pintu Setengah**. Ikuti jalur utara peron ke timur; baca papan bengkel lalu amati contoh. **Ctrl** atau tombol kecil **Merunduk** di HP mengatur tinggi tubuh. Cetakan berada di balik pintu rendah, sedangkan meja pembentuk berada di bengkel. Buka kait jalur balik dari sisi dalam untuk kembali ke meja. Pilih **Terapkan pembaruan** di beranda bila masih melihat versi lama.

Rincian pemeriksaan ada di [VALIDASI-v32.md](VALIDASI-v32.md). Pengujian HP memakai emulasi browser dengan input sentuh; iPhone fisik tidak tersedia.

## Identitas paket

- Worker: `lembur-terakhir`, versi `32.0.0`, 22 aset.
- Entry: `/assets/index-BbJxvn9Y.js`; hotel: `/assets/hotel-world-62Pex4NX.js`.
- Worker: 1,475,983 byte; gzip 1,116,175 byte.
- SHA-256: `f79431214e0ebfe319a980e8393de12db7cb4978783b29ded0e076a6f42ab661`.
- Worker version: `60fc9573-e506-46cd-aa5f-d4f45b353453`, 100% traffic.
- Deployment: `813901d8-22ce-429e-8216-bf4282d41d80`.
- Compatibility date: `2026-11-14`; tanpa binding.
- Rollback v31: `219c6dc6-b234-40df-8acf-274fd499edb8`.

Paket dan bukti berada di `artifacts/v32/`: snapshot sebelum perubahan, Worker dan manifest akhir, hash 192 file runtime, laporan domain/dunia/UI/permainan/pembaruan, serta catatan deployment. Versi staging awal yang belum memuat perbaikan kontrol HP tidak diaktifkan.
