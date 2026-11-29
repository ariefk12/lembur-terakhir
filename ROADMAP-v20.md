# Roadmap Lembur Terakhir setelah v19.1.1

Status 14 November 2026: enam fitur utama, kesulitan, dan variasi shift telah diimplementasikan sebagai v20.0.1. Lihat RELEASE-v20.md untuk lingkup akhir dan pengujian. Kooperasi tidak termasuk pekerjaan ini. Ukuran penerimaan yang memerlukan lima pemain baru dan HP fisik belum divalidasi.

Dokumen di bawah menyimpan rancangan awal. Implementasi akhirnya mencakup ketiga penunggu, basement, dan rooftop dalam satu episode solo terpisah dari Shift Klasik; pilihan ini menggantikan urutan rilis bertahap yang diusulkan semula.

Arah: horor kantor Indonesia dengan eksplorasi, penunggu yang punya aturan, dan misteri yang terhubung ke Proyek Jam Nol. Pemain punya alasan memasuki setiap tempat dan dapat memahami apa yang harus dilakukan saat terancam.

## Dasar yang sudah tersedia

- 21 ruangan, 7 koridor, 28 pintu, dan 117 anomali.
- Kuntilanak, pocong, dan satpam tanpa wajah; gerak sederhana, foto bukti, serta petunjuk posisi.
- Kamera, EMF, senter biasa/UV, sanity, kafein, dan uang lembur.
- CCTV, panel listrik, patroli/pencarian Pengawas, tempat bersembunyi, serta evakuasi rekan.
- Ronda kompleks, aktivitas divisi, puzzle kaset/formulir, jurnal, pilihan cerita, dan lima ending.
- Checkpoint, progres lokal/offline, ekspor/impor, serta kontrol sentuh.

Pengembangan berikutnya menyambungkan dan memperdalam sistem tersebut. Fitur yang sudah ada perlu diperluas, bukan dibangun ulang dengan nama lain.

## Urutan pengembangan

| Tahap | Tambahan atau pengembangan | Hasil untuk pemain | Ukuran selesai |
|---|---|---|---|
| 1 — Arah permainan | Satu tujuan utama aktif, tombol tandai lokasi pada denah, penjelasan posisi saat melanjutkan simpanan, dan pilihan pembukaan yang jelas | Tahu sedang mengerjakan apa, menuju ke mana, dan apakah melanjutkan progres atau memulai pertemuan baru | Minimal 4 dari 5 pemain baru menemukan tujuan serta penampakan pertama tanpa arahan pengembang |
| 2 — Identitas penunggu | Perilaku berbeda untuk tiga hantu, fase peringatan/pencarian/pengejaran, model serta animasi yang lebih terbaca, dan suara dari posisi hantu | Bisa mempelajari cara menghadapi setiap sosok | Perbedaan perilaku terlihat lewat tindakan pemain; pintu, dinding, jeda, dan tempat berlindung berfungsi konsisten |
| 3 — Misteri kompleks | Rangkaian misi baru di resepsionis, gudang ATK, genset, atrium, dan parkir; bukti tentang penunggu terhubung ke arsip Jam Nol | Menjelajah menghasilkan kemajuan cerita dan perubahan keadaan gedung | Satu rangkaian dapat selesai dari awal sampai akhir, termasuk setelah reload di tengah misi |
| 4 — Barang dan interaksi | Inventaris ringkas untuk kartu akses, sekring, dan bukti; pintu servis, loker, pengalih perhatian, serta penggunaan barang pada benda fisik | Memilih rute dan memakai lingkungan untuk menyelesaikan masalah | Barang penting tidak hilang, tidak dapat diklaim dua kali, dan tidak membuat progres buntu |
| 5 — Wilayah baru | Basement servis terlebih dahulu, kemudian rooftop; sambungan lift/tangga dengan perpindahan yang jelas | Setiap lokasi memiliki suasana, tugas, dan ancaman tersendiri | Satu lokasi baru punya misi lengkap, jalur kembali, checkpoint, dan performa yang sudah diukur |
| 6 — Akibat dan pengulangan | Pilihan terkait penunggu memengaruhi ending yang ada; variasi rute, petunjuk, dan gangguan per shift | Cerita terasa berubah akibat keputusan pemain dan menarik dimainkan kembali | Akibat pilihan terlihat di dunia serta epilog; variasi selalu dapat diselesaikan dan tidak mengubah aturan hantu diam-diam |

## Perilaku hantu yang diusulkan

**Kuntilanak — arah pandang dan suara.** Mengintai dari tempat yang dapat dilihat, lalu berpindah lewat jalur yang masuk akal ketika perhatian pemain teralihkan. Tawa memberi petunjuk lokasi. Tatapan/senter memperlambat pendekatannya dan memberi kesempatan mengambil foto. Pertemuan pertama menyediakan waktu pengamatan yang cukup.

**Pocong — pengamatan dan ruang gerak.** Bergerak dengan lompatan ketika tidak dilihat. Bunyi kain serta jeda sebelum lompatan memberi kesempatan bereaksi. Pemain dapat mundur ke jalur yang terang atau memutus jalurnya lewat pintu yang sudah dikenal.

**Satpam tanpa wajah — suara dan pengejaran.** Menyelidiki sumber bunyi, memeriksa lokasi terakhir pemain, lalu kembali berpatroli setelah kehilangan jejak. Pemain dapat berjalan pelan, menutup pintu, bersembunyi, atau membuat suara pengalih. Gunakan fondasi navigasi Pengawas yang sudah ada.

Untuk ketiganya, bahaya yang memengaruhi keputusan keluar lantai harus konsisten dengan aturan anomali. Petunjuk bantuan dapat dipilih pemain. Penanda lokasi hantu pada pembukaan langsung tetap tersedia untuk mengenalkan fitur dan memeriksa hasil publikasi.

## Paket v20 yang disarankan

Nama kerja: **Penunggu Jam Nol**. Target awal satu episode sekitar 15–25 menit; ini sasaran desain yang harus diukur lewat playtest.

Lingkup awal:

1. Satu tujuan utama yang terus terlihat dan bisa ditandai pada denah.
2. Satu rangkaian misi kompleks yang lengkap.
3. Kuntilanak dengan perilaku lebih dalam, model/animasi yang terbaca, serta suara 3D.
4. Dua barang misi: kartu akses servis dan sekring cadangan.
5. Checkpoint yang menyimpan tujuan, barang, pintu, serta fase pertemuan.

Contoh alur episode:

1. **Resepsionis:** temukan catatan absen tengah malam dan tugas untuk memeriksa jalur servis.
2. **Gudang ATK:** temukan sekring serta petunjuk lokasi panel yang sesuai.
3. **Genset:** pulihkan jalur kompleks melalui pengembangan sistem listrik yang sudah ada. Lampu serta perangkat terkait benar-benar berubah.
4. **Atrium:** hadapi kuntilanak, ambil foto, dan cocokkan bukti dengan catatan absen.
5. **Parkir:** temukan kesaksian terakhir dan buka jalur kembali yang lebih singkat.
6. **Kantor:** tentukan penyerahan bukti melalui jalur cerita Jam Nol yang sudah ada.

Misi ini menjadi cabang cerita sepanjang shift. Gerbang parkir sebagai jalan pulang baru, bila dipakai, dibuka pada tahap akhir cerita agar progres lantai tetap memiliki arti.

Versi berikutnya memperdalam pocong dan satpam, kemudian menambah basement. Setiap perluasan lokasi mengikuti keberhasilan episode sebelumnya dalam playtest.

## Pemeriksaan sebelum setiap rilis

- Uji versi produksi dari tombol Mulai sampai tujuan selesai melalui kontrol biasa. Posisi pemain dan jawaban puzzle tidak diubah oleh alat pengujian pada rangkaian ini.
- Uji terpisah untuk Lanjutkan: pemain kembali ke posisi, tujuan, barang, dan keadaan pintu yang tersimpan.
- Periksa kondisi gagal dan pemulihannya: tertangkap, salah urutan barang, baterai/kafein menipis, serta pintu tertutup.
- Ukur pengalaman pada desktop dan perangkat HP nyata; target awal gameplay minimal 30 FPS yang stabil pada perangkat uji yang dicatat.
- Setelah publikasi, periksa build yang benar, pembaruan cache, serta penampakan dan tujuan yang bisa dicapai di alamat publik.
- Lakukan playtest awal dengan lima pemain baru. Catat waktu menuju tujuan pertama, penampakan pertama, penyelesaian episode, dan alasan berhenti.

## Pengembangan lanjutan

- Profil kesulitan: Jelajah, Cerita, dan Sulit, dengan perbedaan yang dijelaskan sebelum mulai.
- Investigasi replay: petunjuk serta jalur bervariasi berdasarkan seed, sementara aturan setiap penunggu tetap dapat dipelajari.
- Kooperasi dua pemain: kandidat setelah episode solo stabil; memerlukan rancangan sinkronisasi progres, AI, pintu, dan pemulihan koneksi.

Urutan implementasi yang direkomendasikan: tujuan dan navigasi → episode misi → kuntilanak serta audio → inventaris kecil → uji pemain → penunggu berikutnya → wilayah baru.
