# Lembur Terakhir v22.0.0 — Jejak Jam Nol

Seluruh sepuluh improvement dari `ROADMAP-v22.md` digabung dalam rilis solo ini, termasuk fitur yang semula dibagi ke paket v23/v24. Publikasi v22.0.0 dan 18 aset publik telah diverifikasi. [Main versi terbaru](https://lembur-terakhir.ariepologeek.workers.dev/?update=jejak-v22). Hasil serta batas pemeriksaan dicatat di `VALIDASI-v22.md`.

## Mulai dan melanjutkan

Beranda menampilkan v22.0.0. Mulai Penunggu Jam Nol pada slot kosong untuk memainkan seluruh tantangan akhir baru. Simpanan v20/v21 mempertahankan kontrak puzzle dan jalur penutupnya, serta mendapat akses ke investigasi sampingan dan alat bertahan baru.

Menu **Ulang Bab & Aturan Khusus** menyediakan bab yang sudah dicapai. **Bus Terakhir** terbuka setelah episode gedung ditamatkan; riwayat penyelesaian episode lama ikut diperiksa. Kedua pilihan memakai pemilihan slot dan konfirmasi penggantian perjalanan yang sama dengan game utama.

## Sepuluh perubahan

1. **Persembunyian fisik.** Loker teknisi di resepsionis dan bawah meja arsip kantor mempunyai celah serta dua sisi keluar. Penunggu hanya memeriksa jejak yang disaksikan atau suara yang benar-benar terdengar. Pemeriksaan memberi tanda, waktu untuk keluar, dan pemulihan jika ditemukan. Posisi, postur, celah, serta pengetahuan penunggu ikut checkpoint.
2. **Papan deduksi.** Tas menyediakan tiga pertanyaan investigasi. Hubungkan bukti yang ditemukan dalam perjalanan slot itu, pilih kesimpulan, dan tinjau alasan atau bantuan bertahap. Album mempunyai akses langsung ke deduksi. Kesimpulan memberi peluang tambahan untuk menyiarkan bukti atau membebaskan Laras.
3. **Tiga tantangan penutup.** Lindungi Tim memerlukan suar evakuasi dan pengawalan nyata. Siarkan Bukti memakai dua relai dan transmisi yang dapat terganggu. Bebaskan Laras mengembalikan tiga fragmen identitas di atrium. Penunggu penutup merespons bel dan sumber suara pada wilayah yang sama; kegagalan dapat dipulihkan.
4. **Kisah pribadi rekan.** Mira memeriksa identitas keluarga, Anton memisahkan rekaman, dan Tia meninjau jalur evakuasi. Percakapan serta pilihan memberi bantuan berbeda. Panik terlihat di Tas, dapat dipulihkan lewat pendampingan atau perintah berlindung, dan memengaruhi gerak rekan.
5. **Pengalihan daya dan CCTV.** Panel Genset, B2, dan Rooftop memilih dua dari tiga sirkuit. Jalur Pulang menyalakan lampu dan misi; Pantau Gedung menyalakan lampu serta CCTV; Operasi Senyap menyalakan CCTV dan misi dengan lampu redup. Lift kembali memakai daya darurat. Pos Satpam menyediakan empat tayangan kamera nyata dan speaker pengalih; tubuh pemain tetap di pos, sementara dunia berjalan.
6. **Penunggu peniru rekan.** Pertemuan B2 mengajarkan perbedaan kartu T-03/tiga ketukan dan kartu 03-T/dua ketukan. Periksa tanda, dengarkan atau baca balasan, tolak panggilan palsu, atau kembali ke radio asli. Pertemuan pertama aman; Jelajah menjaga jarak tanpa penalti sergapan.
7. **Alat lingkungan.** Troli bergerak pada jalur bertanda sebagai tutupan; ganjal menahan pintu atrium terbuka; bel resepsionis mengalihkan penunggu. Benda memakai collider nyata, dapat dikembalikan, dan menyimpan keadaannya. Troli berhenti bila pemain masuk jalur geraknya.
8. **Tiga misteri ruangan.** Pasangkan catatan pasien dan gelang di klinik, rekonstruksi urutan suara studio, serta periksa pesan tersembunyi pantry. Ketiganya mempunyai pilihan penutup dan akibat pada bukti, ketenangan, atau bantuan. Rangkaian ini terpisah dari pencarian log misi utama.
9. **Ulang bab dengan aturan khusus.** Pilih Kompleks, B2, Rooftop, atau Jalan Pulang dengan keadaan awal dan prasyarat yang sah. Aturan mencakup perlengkapan terbatas, langkah tenang, tanpa penanda tujuan, dan tanpa sergapan. Kode berbagi menyertakan seed, versi, bab, kesulitan, serta aturan. Skor dan lencana bab tersimpan terpisah dari saldo serta kemenangan cerita.
10. **Bus Terakhir.** Episode tersendiri menyambungkan interior bus, warung persinggahan, dan depo. Baca manifest, bawa karcis, susun rangkaian starter, lalu cocokkan warna karcis dengan nomor trayek. Kondektur memeriksa karcis; T atau tombol sentuh memperlihatkannya. Rini berjalan secara fisik menuju bus, dan keadaan penumpang memengaruhi penutup. Tersedia tiga hasil perjalanan dan checkpoint slot.

Kompleks utama tetap memakai denah 28 ruangan dan 9 koridor. Tiga lokasi Bus Terakhir berada pada scene tersendiri dengan jalur pejalan kaki yang tersambung.

## Kontrol dan lokasi fitur

- **I / Tas:** tujuan, papan deduksi, misteri, percakapan/perintah rekan, album, dan slot.
- **E / Interaksi:** panel dan benda fisik. Saat beberapa benda berdekatan, pilih dari daftar benda dekat di Tas.
- **Persembunyian:** tombol Celah, Keluar Kiri, dan Keluar Kanan tetap tersedia ketika gerak dinonaktifkan.
- **Bus:** I membuka catatan, T memperlihatkan karcis; tombol padanan tersedia di HP.
- WASD/joystick, mouse/geser layar, C foto, Ctrl merunduk, Z/V mengintip, dan P jeda mempertahankan fungsi sebelumnya.

## Pemeriksaan

Build lengkap/demo, aturan domain, pemeriksaan collider, perjalanan melalui kontrol browser, dan pemeriksaan simpanan dilaporkan sesuai metodenya di `VALIDASI-v22.md`. Uji HP fisik ditunda sesuai jawaban pengguna. Pengujian browser tidak dicatat sebagai pengukuran FPS perangkat fisik atau playtest manusia.
