# Lembur Terakhir v12.0 — Pos Kendali Keamanan dan Mode Fokus

## Mode Fokus

Tekan tombol **Panel / Sembunyikan panel**, atau **H** di desktop, untuk menyembunyikan panel misi, tim, operasi, arsip, evakuasi, denah, dan pesan WhatsApp besar. Kontrol bergerak, senter, foto, interaksi, dan reticle tetap tersedia. Indikator kewarasan serta kafein tampil dalam strip kecil.

Pilih **Tampilkan panel** atau tekan **H** lagi untuk mengembalikan panel dengan keadaan lipat sebelumnya. Pilihan tersimpan di browser. Menu utama, dialog, sidang, dan layar akhir tetap bisa dibaca. Notifikasi singkat yang penting tetap tampil. Tombol fokus disembunyikan sementara ketika memakai konsol CCTV atau membaca dialog.

## Enam CCTV langsung

Dekati **Pos Kendali K3** di kantor utama, dekat Pak Bayu dan interkom evakuasi. Penanda **C** pada denah menunjukkan konsol; **I** menunjukkan interkom. Tekan **E / Interaksi** untuk masuk.

Pilih kamera melalui tombol layar atau angka **1–6**: HRD, Studio Creative, Ruang Istirahat, Koridor Barat, Koridor Timur, dan Sayap Arsip. Setiap tayangan memakai kamera 3D sungguhan di dunia yang sama. Jendela tayangan menyesuaikan ukuran desktop, HP portrait, dan landscape. Posisi pemain tidak berpindah saat mengganti kamera.

**Waktu tetap berjalan.** Kafein berkurang, pengawas bergerak, dan rekan melanjutkan perjalanan saat konsol dipakai. Jika tertangkap, konsol menutup dan kontrol kembali agar pemain bisa menghindar. Tekan **E / Escape** atau tombol **Keluar** untuk kembali ke pandangan pemain.

## Pengeras suara PA

Saat Operasi Evakuasi Jam Nol aktif, bunyikan speaker pada area kamera terpilih untuk menarik perhatian pengawas. Sumber bunyi berada di speaker fisik area tersebut; pengawas menyelidikinya jika terdengar. Pandangan langsung tetap lebih kuat daripada pengalih suara, dan pintu tertutup tetap menghalangi jalurnya.

Tersedia **3 panggilan PA per lantai dalam satu shift**, dengan **jeda 12 detik**. Mengulang operasi atau kembali ke lantai yang sama tidak mengisi ulang kuota maupun menghapus jeda. Shift baru mengulang kuota. Kamera boleh digunakan sebelum operasi; PA dan perintah radio tersedia saat operasi aktif.

## Radio rekan

Ajak Mira, Anton, atau Tia secara langsung terlebih dahulu. Dari konsol, pilih **Tahan posisi** agar rekan berhenti di lokasinya, lalu **Lanjut jalan** untuk melanjutkan evakuasi. Rekan menghitung ulang jalur dari posisi terakhir dan menunggu jika pintu masih tertutup. Perintah tidak membuka pintu, memindahkan rekan secara instan, atau menganggap rekan yang menunggu sudah tiba.

Perintah dan PA hanya dapat dilakukan ketika pemain sedang berada di konsol fisik. Berpindah lantai, kembali ke menu, masuk sidang, menang, kalah, atau membuka dialog lain menutup konsol dengan aman.

## Pengembangan dan pemeriksaan

Swarm membagi pekerjaan menjadi aturan dan radio, perangkat/kamera 3D, serta antarmuka. Permintaan tambahan Mode Fokus dikerjakan paralel dan diintegrasikan dengan konsol serta kontrol HP.

Build produksi `npm run build` lulus. Keenam feed CCTV, Low/Medium/High, PA, radio, Mode Fokus, penyimpanan pilihan, simulasi HP, evakuasi, investigasi, krisis, dan seluruh 80 anomali lolos pemeriksaan tanpa error runtime.

Laporan, skrip verifikasi, tangkapan layar, dan patch perubahan tersedia dalam direktori `artifacts` workspace Codex. Snapshot sebelum perubahan: `backups/lembur-terakhir-before-swarm-v12-2026-11-13.tar.gz`. Pengujian HP menggunakan emulasi browser; performa perangkat fisik belum diukur.
