# Usulan improvement setelah v21.0.0 — Jalan Pulang

Disusun 14 November 2026 berdasarkan `RELEASE-v21.md`, `VALIDASI-v21.md`, serta modul episode, hantu, album, rekan, listrik, CCTV, dan variasi shift. **Status: seluruh sepuluh improvement telah diimplementasikan bersama dan dipublikasikan pada v22.0.0.** Lingkup hasil ada di `RELEASE-v22.md`, bukti serta batas pengujian ada di `VALIDASI-v22.md`. Pembagian versi di bawah menyimpan usulan awal.

## Arah pengembangan

v21 sudah mempunyai dunia 28 ruangan, 9 koridor, dan 34 pintu; puzzle tekanan dan antena; variasi rute; crouch/peek; perintah rekan; album; tiga slot; serta bab gang–gerbang–halte. Prioritas berikutnya memperdalam keputusan ketika menjelajah, bersembunyi, menyelidiki, dan menyelamatkan orang.

Sistem lama juga sudah menyediakan bilik persembunyian, CCTV dengan pengeras suara, perbaikan listrik sektor, permintaan rekan, toko/perk, koleksi ending, tantangan harian, serta tautan seed. Usulan yang menyentuh sistem tersebut menjelaskan tambahan perilakunya secara khusus.

## Sepuluh improvement

| No. | Fitur | Pengalaman baru untuk pemain | Ukuran selesai |
|---|---|---|---|
| 1 | **Persembunyian yang bisa diperiksa** | Masuk loker atau bawah meja, mengamati lewat celah, dan keluar lewat sisi yang aman. Penunggu dapat memeriksa tempat yang ia lihat dimasuki pemain atau yang mengeluarkan suara. | Ada sedikitnya dua jenis tempat berlindung dengan kelebihan berbeda. Pemeriksaan mengikuti jejak yang benar-benar diketahui hantu, memberi pertanda, dan membuka kesempatan meloloskan diri. Keluar/masuk, posisi, serta tahap pencarian bertahan setelah reload. |
| 2 | **Deduksi pada papan investigasi** | Gabungkan foto, rekaman, dan dokumen untuk menjawab pertanyaan tentang Laras dan Jam Nol. Kesimpulan yang didukung bukti membuka dialog, akses, atau cara penyelesaian tambahan. | Sedikitnya tiga deduksi memakai bukti dari lebih dari satu lokasi. Pemain dapat meninjau alasan, memperbaiki kesimpulan, serta meminta bantuan bertahap. Hubungan buatan pemain tetap tersimpan; deduksi diakui berdasarkan bukti yang benar-benar ditemukan dalam perjalanan tersebut. |
| 3 | **Tantangan akhir berbeda untuk setiap keputusan** | Lindungi Tim berfokus pada pengawalan; Siarkan Bukti pada menjaga transmisi sambil mengalihkan penunggu; Bebaskan Laras pada mengembalikan bukti identitas di tengah gangguan. | Masing-masing cabang mempunyai tujuan, tindakan, dan pertemuan penutup sendiri sebelum epilog. Ada checkpoint sebelum tantangan, cara memulihkan kegagalan, dan pengujian sampai selesai dengan kontrol biasa. |
| 4 | **Kisah pribadi dan ketenangan rekan** | Mira, Anton, dan Tia mempunyai percakapan bercabang serta persoalan pribadi. Mendampingi atau menenangkan rekan memengaruhi bantuan dan keberanian mereka saat evakuasi. | Ketiga tokoh mempunyai satu rangkaian cerita opsional dengan akibat yang terlihat. Rekan yang panik memberi tanda dan dapat ditenangkan; bantuan yang tersedia tetap terbaca. Pilihan, percakapan, serta keadaan rekan ikut slot simpanan. |
| 5 | **Pengalihan daya dan CCTV untuk strategi episode** | Dari panel fisik, pilih penggunaan daya terbatas untuk penerangan jalur, CCTV/speaker, atau perangkat misi. Pengamatan kamera membantu menentukan kapan menyeberang dan mengawal rekan. | Ada sedikitnya dua susunan daya yang layak dipilih dengan akibat berbeda. Tampilan menjelaskan sektor dan perangkat yang terpengaruh. Selalu tersedia jalur darurat atau cara mengalihkan daya kembali; pintu dan rekan tetap dapat dipulihkan saat listrik berubah. |
| 6 | **Penunggu peniru rekan** | Satu sosok baru meniru panggilan radio atau penampilan rekan untuk memancing pemain. Keaslian dapat diperiksa lewat tanda pengenal, pantulan, atau pola jawaban yang dipelajari. | Pertemuan pertama mengajarkan aturan dengan aman. Sedikitnya dua tanda yang konsisten dapat membedakan peniru; tersedia padanan visual untuk petunjuk suara. Rekan asli dan jalur penting tetap dapat ditemukan setelah pemain salah mengikuti panggilan. |
| 7 | **Benda lingkungan sebagai alat bertahan** | Dorong troli pada jalur yang disediakan untuk tutupan sementara, pasang ganjal pada pintu bertanda, atau aktifkan benda berbunyi untuk membuka kesempatan lewat. | Sedikitnya tiga interaksi mempunyai manfaat dan biaya yang terbaca. Penunggu bereaksi terhadap penghalang dan sumber bunyi secara fisik. Titik penempatan diuji untuk jalur pemain/rekan; ganjal dapat dicabut dan troli dapat dikembalikan. Keadaan benda bertahan setelah reload. |
| 8 | **Misteri sampingan untuk ruangan lama** | Klinik menyimpan catatan pasien yang terhapus, studio menyimpan suara shift sebelumnya, dan pantry menyimpan pesan terakhir. Tiap kasus mempunyai pemeriksaan lingkungan, pilihan, dan penutup. | Tiga kasus opsional mempunyai lebih dari sekadar mengambil barang. Penyelesaian menambah pemahaman cerita atau peluang bantuan/rute. Pemain bisa menamatkan episode tanpa mengambil semuanya; kasus yang dipilih tercatat beserta akibatnya. |
| 9 | **Ulang bab dan tantangan buatan pemain** | Setelah tamat, pilih bab yang sudah terbuka dan tentukan aturan seperti perlengkapan terbatas atau evakuasi senyap. Bagikan seed beserta aturan tantangannya. | Pilihan bab menyediakan keadaan awal yang sah dan perlengkapan wajib. Skor mencatat seed, versi, kesulitan, serta aturan yang sama untuk perbandingan. Mengulang bab memakai progres tantangan terpisah dan hadiah sekali jalan yang tidak bisa dibayar berulang. |
| 10 | **Episode lanjutan “Bus Terakhir”** | Perjalanan baru yang terbuka setelah ending: interior bus malam, warung persinggahan, dan depo. Papan tujuan serta penumpang menjadi bagian dari misteri perjalanan. | Satu episode pendek mempunyai pembukaan, tujuan, puzzle khas transportasi, aturan penunggu, checkpoint, dan penutup sendiri. Ketiga lokasi mempunyai fungsi serta jalur yang dapat dimainkan sampai selesai. Aksesnya muncul dari menu setelah syarat pembukaan terpenuhi. |

## Urutan pengerjaan yang disarankan

**Paket v22 — Investigasi dan puncak horor:** nomor **1, 2, dan 3**. Ini prioritas pertama karena langsung memberi kedalaman pada persembunyian, album, dan pilihan cerita yang sudah dimainkan.

**Paket v23 — Gedung yang bereaksi:** nomor **4, 5, 6, 7, dan 8**. Kerjakan cerita serta pemulihan rekan terlebih dahulu, kemudian daya, benda lingkungan, dan peniru. Pertemuan peniru perlu memakai tanda serta identitas rekan yang sudah jelas.

**Paket v24 — Permainan ulang dan perjalanan baru:** nomor **9 dan 10**. Ulang bab mengikuti bentuk akhir cabang cerita; Bus Terakhir dimulai sebagai satu episode lengkap dengan lingkup tiga lokasi di atas.

Kooperasi dua pemain tetap kandidat paket terpisah. Pengembangan tersebut membutuhkan rancangan sinkronisasi, peran, simpanan, dan pemulihan koneksi tersendiri.

## Pemeriksaan yang mengikuti setiap paket

- Jalankan seluruh cabang dengan kontrol permainan biasa, termasuk pemulihan jika pemain gagal atau perlengkapan habis.
- Uji muat ulang ketika di persembunyian, deduksi parsial, daya dialihkan, rekan panik, dan benda lingkungan sedang menghalangi jalur.
- Pastikan petunjuk audio mempunyai padanan visual dan pengaturan pengurangan efek tetap berfungsi.
- Pertahankan kompatibilitas tiga slot, cadangan, album, dan hadiah satu kali melalui migrasi yang diuji.
- Lakukan playtest lima pemain baru untuk menilai kejelasan tujuan, aturan hantu, bagian yang membingungkan, dan ritme permainan. Pengujian otomatis dilaporkan terpisah.
- Lanjutkan pemeriksaan browser desktop serta HP portrait/landscape. Uji HP fisik ditunda sesuai jawaban pengguna sampai perangkat tersedia; target 30 FPS pada dua HP masih perlu diukur.
- Setelah paket dipublikasikan, periksa versi, aset, pergantian cache, dan simpanan lama pada alamat publik.
