# Lembur Terakhir v11.0 — Operasi Evakuasi Jam Nol

Ruangan utara kini memiliki tiga rekan baru yang bisa diajak pulang. Operasi evakuasi membawa ancaman bergerak, rute pengawalan fisik, dan persembunyian ke kantor sepuluh ruangan.

## Memulai operasi

Datangi **Interkom Evakuasi** dekat lift kedatangan dan Pak Bayu. Baca briefing lalu pilih **Mulai operasi**. Misi ini opsional; pengawas tidak aktif sebelum operasi dimulai. Tugas laptop dan pilihan lift/darurat tetap menjadi tujuan shift.

Temui **Mira di HRD**, **Anton di Studio Creative**, dan **Tia di Ruang Istirahat**. Dekati lalu tekan **E / Interaksi**. Mereka berjalan sendiri melalui ruangan, lorong utara, sayap timur, dan pintu kantor utama menuju titik kumpul. Buka pintu di sepanjang jalur. Rekan menunggu jika akses tertutup, lalu melanjutkan perjalanan setelah terbuka.

Setelah ketiganya benar-benar tiba, pengawas mundur. Kembali ke interkom dan serahkan laporan untuk **Rp45.000, +8 kewarasan**, serta pencapaian **Tak Ada yang Tertinggal**. HUD hanya membuka panduan; mulai dan klaim insentif harus dilakukan di interkom fisik.

## Menghindari Pengawas Jam Nol

- Ada **8 detik persiapan** setelah operasi dimulai.
- Pengawas berpatroli secara fisik dan menghormati collider, dinding, serta pintu tertutup.
- Sprint sambil bergerak dan suara pintu dapat menariknya. Berjalan biasa tidak membuat pulsa suara sprint.
- Deteksi visual naik sekitar satu detik sebelum pengejaran. Putus garis pandang dengan dinding atau pintu; ia memeriksa lokasi terakhir sebelum kembali berpatroli.
- Patroli mencoba tujuan berikutnya jika sebuah jalur tetap terhalang. Pintu tertutup tetap menghalangi pengejaran.
- Tertangkap mengurangi **18 kewarasan dan 8 kafein**, lalu pengawas menjauh selama **10 detik**. Penalti tidak berulang setiap frame dan tidak menembus pintu.

## Bersembunyi

Tiga titik perlindungan tersedia saat operasi aktif: **Sekat Privasi HRD**, **Sekat Studio Creative**, dan **Sudut Loker Istirahat**. Dekati dan tekan **E / Interaksi**. Keluar menggunakan **E / Escape** atau tombol di layar HP.

Saat bersembunyi, senter dipadamkan sementara dan kontrol gerak dihentikan. Patroli, pengawalan rekan, dan pengurangan kafein tetap berjalan. Dialog panduan dan denah menjeda permainan seperti dialog lain. Menutup dialog tetap mempertahankan keadaan bersembunyi. Senter dan kontrol dipulihkan saat keluar, termasuk jika rekan terakhir tiba ketika pemain masih berlindung.

## Progres dan keselamatan

- Insentif hanya sekali untuk setiap lantai dalam satu shift, termasuk ketika mengulang lantai yang sama.
- Rekan yang sudah tiba tetap tercatat untuk lantai tersebut selama shift. Rekan yang masih berjalan kembali menunggu ketika lantai ditinggalkan.
- Shift baru mengulang operasi; pencapaian dan uang profil tetap mengikuti penyimpanan permainan.
- Berganti lantai, kembali ke menu, masuk sidang Pak Bos, menang, atau kalah menghentikan ancaman dan membersihkan antarmuka misi.
- NPC baru dan pengawas berada di luar daftar prop anomali sehingga tidak memicu EMF pada lantai patokan.

## Agent swarm dan verifikasi

Pekerjaan dibagi menjadi sistem misi/patroli, karakter/navigasi 3D, dan antarmuka. Integrasi menghubungkan kontrol, suara, sumber daya, hadiah, pencapaian, serta siklus lantai.

Build produksi `npm run build` lulus. Regresi empat arsip investigasi, tiga misi tim lama, tiga krisis, ending bersama, serta seluruh 80 anomali lulus tanpa error runtime.

Tes mencakup aturan misi, pengawalan ketiga rekan terhadap collider hidup, pintu tertutup/dibuka, garis pandang, persembunyian, reset, penundaan patroli, reward, dan antarmuka desktop/HP. Laporan dan tangkapan layar tersedia di `artifacts` workspace Codex. Pengujian HP memakai emulasi browser; performa pada perangkat fisik belum diukur.

Snapshot sebelum perubahan tersedia sebagai `backups/lembur-terakhir-before-swarm-v11-2026-11-13.tar.gz` di workspace Codex.
