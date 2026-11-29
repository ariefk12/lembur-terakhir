# Lembur Terakhir v15 — Satu Shift Terakhir

Pembaruan ini menghubungkan cerita, eksplorasi, rekan kerja, atmosfer gedung, dan akhir shift. Misi wajib tetap revisi laptop lalu menentukan Lift atau Darurat; cerita tambahan tidak mengunci jalan pulang biasa.

## Cerita dan rekan kerja

Empat bab terbuka mengikuti kemajuan shift pada Normal, Kilat, Harian, dan Abadi. Menyelesaikan aktivitas di HRD, Direksi, Creative, serta Meeting menghasilkan empat catatan yang saling terhubung. Catatan dibaca melalui **Jurnal / J**, bukan popup panjang.

Berbicara langsung dengan Sari, Raka, dan Bayu kini membuka percakapan cerita. Pilihan baru muncul setelah petunjuk dan bab yang sesuai terbuka. Pilihan terkunci setelah dipilih dan tersimpan bersama checkpoint. Tombol tugas rekan tetap membuka bantuan printer, kopi, dan K3 dari versi sebelumnya.

Setelah membantu rekan dan mengambil pilihan ceritanya, bantuan darurat dapat dipakai sekali per rekan per shift ketika kewarasan ≤45, kafein ≤35, atau sedang dikejar. Sari memulihkan 18 kewarasan; Raka menambah 22 kafein; Bayu memberi 8 kewarasan dan dorongan kecepatan 12 detik. Bantuan diminta saat berbicara langsung dengan rekan, tanpa hadiah uang tambahan.

Keputusan dan evakuasi sungguhan memengaruhi epilog. Jalur cerita juga dapat membuka Pulang Bersama atau Whistleblower. Untuk jalur Pulang Bersama baru, kumpulkan empat catatan, tentukan tiga pilihan, pilih pulang bersama Bayu, dan pastikan Mira, Anton, Tia benar-benar mencapai titik aman. Jalur dan ending lama tetap berlaku. Kekalahan, termasuk pada Abadi, menampilkan catatan serah terima tanpa mengklaim pemain berhasil keluar.

## Ruangan, suasana, dan pengawas

- **HRD:** warna cyan, berkas, dan detail administrasi.
- **Direksi:** cahaya amber, kayu, serta kisi dekoratif.
- **Creative:** aksen magenta dan elemen desain/monitor.
- **Meeting:** suasana biru, proyektor, dan bekas rapat.

Identitas ruangan tetap terlihat pada Low. Detail baru memakai batching dan bahan yang mengikuti pemadaman sektornya, tanpa menambah lampu atau mengubah collider/jalur pintu.

Sistem suasana memberi masa tenang awal, lalu hembusan ventilasi, bunyi pipa, dan telepon internal dengan jeda sekitar 35–60 detik. Teror ditunda saat pengejaran, blackout, dan audit bos. Efek berhenti saat jeda dan tidak mengurangi resource. Fixture gedung dan pola suasana yang sama ada pada lantai normal; ini dijelaskan di jurnal agar tidak menjadi bukti anomali palsu. Tidak ada figur manusia palsu atau perubahan objek pemeriksaan yang disisipkan oleh sistem suasana.

Pengawas yang kehilangan pandangan menyisir titik yang benar-benar terjangkau di sekitar lokasi terakhir, maksimal tujuh detik. Ia dapat menemukan pemain kembali atau kembali berpatroli. Pintu tertutup dan dinding tetap membatasi jalur. Gerak kepala/mata dan meter deteksi memberi tanda sebelum pengejaran.

## Jurnal dan layar bermain

Tombol Tugas diganti **Jurnal Shift — Buka [J]**. Tiga tab Ringkasan, Catatan, dan Rekan menyatukan tujuan utama, aktivitas ruangan, bab cerita, arsip, bantuan rekan, dan progres evakuasi/listrik. Isi yang belum ditemukan tetap tersembunyi; jurnal tidak membocorkan apakah lantai saat ini memiliki anomali.

Ringkasan memiliki pintasan ke Tim, Operasional, Arsip, Evakuasi, dan Denah. Kartu sekunder yang sedang tidak aktif disembunyikan dari HUD. Informasi krisis aktif dan ancaman evakuasi tetap tampil. Jurnal hanya menampilkan informasi dan membuka panel; tindakan fisik, hadiah, serta keputusan tetap dilakukan di tempatnya. Mode Fokus dan tombol jeda tetap tersedia.

## Offline, pemasangan, dan pemindahan progres

Buka Pengaturan shift di beranda atau Settings saat bermain. Di sana tersedia pemasangan ke layar utama dan status salinan offline. Setelah pemuatan pertama lengkap, service worker menyimpan game, font, ikon, dan manifest. Mode offline sudah diuji dengan koneksi browser diputus, termasuk memuat ulang dan melanjutkan checkpoint.

Pembaruan baru menunggu dan hanya dapat diterapkan dari beranda, agar tidak memuat ulang shift yang sedang dimainkan. Pemasangan bergantung pada dukungan browser; Safari memakai Bagikan → Tambah ke Layar Utama.

**Alamat browser berbeda memiliki penyimpanan berbeda.** Sebelum berpindah dari link sementara ke alamat tetap, pilih **Ekspor progres** pada alamat lama, lalu **Impor progres** dari beranda alamat baru. Impor meminta konfirmasi penggantian progres game, memeriksa kecocokan profil/checkpoint, dan tidak mengubah storage aplikasi lain. Cadangan juga berguna untuk pindah perangkat.

Alamat tetap: **https://lembur-terakhir.ariepologeek.workers.dev**. Identitas build yang diterbitkan dicatat dalam laporan rilis di workspace Codex. Server lokal dan tunnel lama tetap tersedia selama prosesnya masih berjalan.

## Pemeriksaan dan batas hasil

Swarm membagi domain cerita/percakapan, atmosfer/AI/visual, serta jurnal/pengujian shift. Integrasi utama menghubungkan checkpoint, alur UI, epilog, mode offline, pemindahan progres, dan paket hosting.

Pemeriksaan mencakup empat mode sampai akhir yang sesuai, seluruh tahapan revisi/keputusan/audit, pilihan dan bantuan sekali pakai, save/reload, navigasi pengawas melalui pintu, pola suasana deterministik, visual empat ruangan pada Medium/Low, jurnal pada empat ukuran layar, offline, impor/ekspor, serta seluruh respons aset paket Worker. Pengujian shift menggunakan instrumentasi khusus pengujian untuk posisi interaksi dan pengetahuan anomali; itu menguji jalur mesin permainan, bukan kemampuan manusia mendeteksi anomali. Abadi tidak mempunyai kemenangan terminal; pengujian melanjutkan beberapa lantai lalu mempercepat clock mesin sampai kehabisan resource.

HP fisik belum diuji sesuai arahan pengguna untuk melanjutkan tanpa perangkat. Hasil desktop/emulasi tidak dianggap sebagai ukuran panas, baterai, atau FPS HP nyata.

Snapshot sebelum perubahan: `backups/lembur-terakhir-before-swarm-v15-2026-11-13.tar.gz`. Laporan, screenshot, patch, dan hash build tersedia di `artifacts/v15-release-verification.json` pada workspace Codex.
