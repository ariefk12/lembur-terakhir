# Lembur Terakhir v16 — Kantor Menjelang Pagi

Alamat tetap: **https://lembur-terakhir.ariepologeek.workers.dev**.

Pembaruan ini memperdalam eksplorasi fisik, kehidupan rekan kantor, dan perjalanan terakhir menuju pagi. Beranda tetap menggunakan pilihan shift dan tiga bagian lipat; fitur tambahan dibaca melalui Jurnal atau Pengaturan.

## Rekan, ruangan, dan pengawas

Sari, Raka, dan Bayu meninggalkan tempat duduk untuk memeriksa printer, mengambil kopi, atau memeriksa panel. Mereka memakai jalur yang memperhitungkan collider, ruang kursi, dan posisi pemain. Saat diajak berbicara, menerima tugas, atau ketika terjadi pengejaran, rutinitas menyesuaikan keadaan. Penanda S/R/B pada denah dan lokasi di tab Rekan mengikuti posisi fisiknya.

Kunjungan ke Arsip, Pantry Karyawan, dan Server tersedia ketika seluruh pintu rutenya sudah benar-benar terbuka. Pintu yang ditutup menghalangi perjalanan; rekan tidak membuka pintu dari jauh atau melompati dinding. Bantuan tugas yang sudah diterima tetap dilakukan pada stasiun aslinya. Snapshot rutinitas ikut tersimpan, termasuk saat rekan sedang berada di ruangan annex.

Setelah tugas K3 Bayu selesai pada lantai tersebut, operasi evakuasi aktif dapat membuatnya menjaga akses sayap timur selama sekitar 14 detik. Ia harus mencapai pintu yang sudah terbuka untuk membantu. Bantuan berhenti ketika dijeda atau dikejar. Pintu juga menolak ditutup ketika tubuh rekan masih melintasi ambang.

Tiga profil Pengawas ditentukan oleh seed dan ditampilkan bersama cara menghindarinya: **Penjaga** menjaga jalur dengan reaksi bertahap; **Pendengar** lebih peka terhadap suara dan memiliki jarak pandang lebih pendek; **Penyisir** mencari lebih lama di sekitar jejak terakhir. Pengawas tetap tunduk pada dinding, pintu, garis pandang, dan persembunyian.

## Dua rangkaian puzzle fisik

- **Pita yang Tidak Ikut Dihapus:** ambil kaset backup pada recorder Server, bawa ke pembaca Arsip, masukkan, lalu arahkan pandangan ke tiga tombol 3D PUTAR BALIK → PUTAR → SALIN. Urutan yang keliru mengulang transport kaset tanpa memotong resource. Penyelesaian memberi Rp20.000 dan 6 kewarasan sekali per shift.
- **Karbon Serah Terima:** bawa formulir HRD ke mesin salin Creative, lalu pilih satu baki fisik: Audit di Direksi atau Lindungi Tim di Meeting. Penyerahan terkunci untuk shift itu dan memberi Rp25.000 serta 8 kewarasan sekali per shift. Penyerahan dokumen tidak dianggap sebagai penyelamatan orang.

Kaset dan formulir tampak sebagai benda 3D ketika dibawa. Kemajuan bertahan ketika berpindah lantai, mengulang lantai, atau memuat checkpoint. Jurnal menjelaskan tujuan berikutnya dan keputusan penyerahan; bantuan hanya berisi petunjuk. Kedua rangkaian opsional, sehingga rute biasa menuju audit tetap tersedia.

## Enam anomali annex

Jumlah anomali menjadi **86**. Enam tambahan memakai fixture permanen sebagai pembanding normal: recorder terlepas di Server, map mengorbit pembaca Arsip, struk HRD yang tidak berhenti, jam Direksi berjalan mundur, mata pada papan Creative, dan kartu kehadiran melayang di Meeting.

Setiap tambahan mempunyai sumber fokus dan cleanup sendiri. Benda yang berpindah karena puzzle atau rutinitas rekan merupakan kegiatan biasa. Suara ventilasi, pipa, dan telepon dari versi sebelumnya juga tetap merupakan suasana gedung. Pengawas dan puzzle tidak mengubah jawaban anomali.

Regresi seluruh 86 anomali juga menemukan dan memperbaiki kebocoran pengaturan Canvas2D pada layar BSOD lama. Setelah anomali berakhir, baseline teks kembali seperti semula.

## Dua adegan lobi yang dimainkan

Setelah audit bos, pemain masuk ke lobi pagi dan masih bisa berjalan serta berinteraksi:

- **Serah terima:** serahkan salinan bukti bila ending memenuhi syarat pembuktian, atau kembalikan kartu akses untuk rute pulang biasa, lalu datangi pintu keluar.
- **Pulang bersama:** rekan yang tercatat benar-benar berhasil dievakuasi muncul di lobi. Sapa mereka, berjalan di jalur tengah, dan antar semuanya sampai garis aman sebelum keluar. Mereka menunggu bila pemain terlalu jauh.

Pencatatan kemenangan dan bonus kemenangan baru dilakukan setelah pintu keluar digunakan. Progres lobi bisa dijeda, disimpan, dan dilanjutkan; serah terima yang sudah selesai tidak diulang. Bonus audit yang sudah masuk tidak dikreditkan ulang ketika checkpoint dimuat. Mode Abadi tetap tidak memiliki kemenangan terminal dan menampilkan epilog kekalahan ketika resource habis.

## Kenyamanan, audio, dan sesi panjang

Pengaturan beranda dan saat bermain memiliki ukuran tombol Standar/Besar, tata letak joystick tangan kiri, teks lebih besar, pengurangan gerakan kamera/kilatan UI dan lampu suasana, caption arah suara opsional, serta tiga volume terpisah untuk suasana, radio, dan efek/langkah. Nilai lama mendapat default yang sesuai. Caption tidak mengungkap identitas sumber atau jawaban anomali dan ikut disembunyikan ketika mute, jeda, atau membuka dialog.

Langkah memakai karakter suara permukaan ubin, kayu, karpet, beton, atau logam sesuai ruangan. Pintu mempunyai aksen kayu/logam. Mute dan jeda tetap berlaku pada semua bus audio.

Listener mouse joystick memakai masa hidup HUD sendiri dan dilepas ketika HUD diganti. Pengelola suara spasial digunakan kembali antar lantai dengan batas delapan suara aktif. Fixture tetap dibangun sekali. Ini menghindari penumpukan listener atau instance saat berulang kali restart dan Continue.

Pembaruan service worker menunggu persetujuan dari beranda. Uji migrasi memakai build v15 sebenarnya, memulai shift, memasang pembaruan v16 sambil tetap bermain, menerapkannya dari beranda, lalu melanjutkan checkpoint lama saat offline. Progres dan keuangan dipertahankan. Ekspor dan impor progres tetap tersedia untuk pindah perangkat/alamat.

## Cakupan pemeriksaan

Laporan rilis dan hash build berada di workspace Codex: `artifacts/v16-release-verification.json`. Snapshot sebelum perubahan: `backups/lembur-terakhir-before-v16-2026-11-13.tar.gz`.

Verifikasi fitur mencakup interaksi E pada sembilan stasiun, hadiah sekali pakai, pilihan penyerahan, objek bawaan pada empat bentuk layar, perjalanan rekan dengan collider nyata, pemulihan checkpoint, tiga profil Pengawas, dua adegan lobi, seluruh 86 anomali, serta build produksi desktop dan sentuh.

Pengujian empat mode memakai stance interaksi khusus pengujian dan pengetahuan anomali mesin untuk memeriksa progres. Abadi diuji dengan clock mesin yang dipercepat sampai resource habis. Pengujian perjalanan dengan input pemain biasa dicatat terpisah. Pengujian tersebut merupakan otomatisasi browser dan tidak diklaim sebagai uji pemain manusia baru.

Uji ketahanan memakai **30 menit waktu dinding nyata** pada skenario kantor utama/evakuasi dengan pintu annex tertutup, pengaturan berulang, jeda, resource yang habis secara alami, dan restart dari UI. Kunjungan annex mempunyai pengujian jalur khusus; tidak semua cabang fitur diuji selama 30 menit masing-masing. Laporan menyimpan batas skenario serta asal source yang diuji.

Perpindahan aplikasi diuji melalui event blur/visibility browser yang disimulasikan. HP fisik tetap belum diuji sesuai arahan pengguna. Hasil Chromium/emulasi bukan pengukuran FPS, panas, baterai, atau penghentian proses oleh Android/iOS nyata.
