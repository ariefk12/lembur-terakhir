# Lembur Terakhir v13 — Evakuasi Saat Blackout

Tantangan evakuasi baru menghubungkan penjelajahan ruangan, listrik, CCTV, dan pengawas. Beranda ringkas dan tombol Panel / Mode Fokus tetap tersedia. Tidak ada panel HUD permanen baru.

## Cara bermain

1. Datangi interkom dekat Pak Bayu dan lift di kantor utama. Pilih **Evakuasi saat blackout**. Evakuasi normal tetap tersedia.
2. Setelah 8 detik persiapan, tiga sirkuit padam. Kantor utama tetap menjadi titik aman. Gunakan senter dan penanda lantai untuk mencari panel.
3. Pulihkan panel di dinding timur **Ruang Server**, dinding timur **HRD**, dan dinding utara **Ruang Istirahat**. Denah **M** menandai ketiganya dengan simbol listrik.
4. Tekan **E / Interaksi**, pilih **Tampilkan pola**, lalu ulangi urutan tombol A–D. Desktop memakai angka **1–4**, **R** untuk mengulang pola, dan **E / Esc** untuk keluar. Tombol sentuh tersedia di HP.
5. Ajak Mira, Anton, dan Tia, buka pintu sepanjang jalur, lalu pastikan mereka berjalan sampai titik kumpul. Pengawas baru mundur setelah seluruh rekan aman **dan** ketiga sirkuit pulih.
6. Kembali ke interkom untuk menyerahkan laporan evakuasi **Rp45.000** dan laporan pemulihan **Rp30.000**. Laporan pemulihan membuka lencana **Terang Sampai Pulang**.

## Risiko dan alat bantu

Panel menampilkan pola 3 atau 4 tombol sesuai sektor. Pola tetap sama untuk seed, lantai, dan sektor yang sama. Pola boleh diputar ulang tanpa biaya. Salah urutan membunyikan panel dan memerlukan jeda 3 detik; pengawas dapat menyelidiki bunyi tersebut.

**Waktu tetap berjalan saat mengoperasikan panel dan CCTV.** Pengawas, rekan, kafein, dan kewarasan tetap diperbarui. Tutup panel untuk menghindar. Jika tertangkap, panel otomatis menutup dan kontrol bergerak kembali.

Lampu meredup dan pulih bertahap. Senter dan penanda darurat tetap membantu orientasi. CCTV dan speaker PA pada sirkuit yang padam tidak berfungsi sampai panelnya dipulihkan. Radio rekan memakai baterai dan tetap tersedia. Memilih kamera offline menampilkan lokasi panel yang perlu diperbaiki; tidak menghabiskan kuota PA.

| Panel | Sirkuit yang dipulihkan | CCTV |
| --- | --- | --- |
| Server | Sayap timur dan akses utara | Sayap Arsip |
| HRD | Ruangan divisi utara dan penerangan koridor | HRD, Creative, Koridor Barat |
| Ruang Istirahat | Pantry, ruang istirahat, perangkat koridor timur | Ruang Istirahat, Koridor Timur |

## Progres

Panel yang telah pulih, jeda akibat kesalahan, rekan yang telah aman, dan laporan yang sudah dibayar tersimpan untuk setiap lantai **selama shift yang sama**. Mengunjungi ulang lantai tidak mengulang hadiah atau menghapus panel yang telah selesai. Shift baru mengulang tantangan. Progres tantangan di tengah shift belum menjadi fitur lanjutkan permainan setelah halaman dimuat ulang; lencana dan saldo profil tetap mengikuti penyimpanan profil yang ada.

## Implementasi dan pemeriksaan

Swarm membagi pekerjaan menjadi domain/persistensi dalam shift, perangkat dan pencahayaan 3D, serta UI. Integrasi utama menambahkan aturan kedekatan fisik, denah, lifecycle, hadiah, dan gerbang penyelesaian evakuasi. Pola memakai aliran seed tersendiri sehingga tidak mengubah pemilihan 80 anomali.

Pencahayaan diterapkan hanya saat rendering dan dipulihkan dengan `finally`. Perubahan anomali, kualitas grafis, foto, dan reset lantai tetap membaca nilai cahaya asli. Ambient mengikuti area pandang saat berada dalam sektor padam; kantor utama tidak ikut dipadamkan.

Snapshot sebelum perubahan tersedia di workspace Codex: `backups/lembur-terakhir-before-swarm-v13-2026-11-13.tar.gz`. Skrip, laporan pemeriksaan, screenshot, dan patch tersedia di workspace yang sama. Pengujian HP memakai emulasi browser.

Build produksi v13 lulus. Pemeriksaan domain 1.000 seed, tiga panel dan jalur pintu, pemulihan CCTV/PA, penyelesaian evakuasi, bonus sekali per lantai, serta penyelidikan suara dan penangkapan pengawas nyata lulus. UI dan build produksi diperiksa pada desktop dan simulasi HP portrait/landscape tanpa error runtime. Regresi CCTV/radio/evakuasi normal juga lulus. Laporan gabungan: `artifacts/v13-release-verification.json`.
