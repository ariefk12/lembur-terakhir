# Usulan improvement setelah v20.0.1

Disusun 14 November 2026 berdasarkan source, RELEASE-v20.md, dan VALIDASI-v20.md. Status: sebelas improvement telah diimplementasikan pada v21.0.0. Lingkup akhirnya ada di RELEASE-v21.md. Dokumen di bawah menyimpan rancangan awal; semua paket solo digabung pada v21, sedangkan kooperasi tetap terpisah. Pemeriksaan HP fisik dan lima pemain baru belum dinyatakan lulus.

## Dasar dan arah

v20 sudah menyediakan tujuan dan denah, inventaris, tiga penunggu, audio spasial, puzzle katup/antena, lift B2/rooftop, evakuasi, ending, kesulitan, serta variasi seed. Pengembangan berikutnya memperdalam perjalanan, investigasi, dan konsekuensi sistem tersebut.

Ruang pengembangan yang terlihat pada source:

- Jalur misi utama masih berurutan; seed terutama mengganti loker sekring, tas saksi, nomor berkas, dan kode antena.
- Katup diselesaikan melalui tiga interaksi, sementara kode antena ditampilkan langsung dalam petunjuk tujuan setelah rekaman didapat.
- Mira, Anton, dan Tia dalam episode mempunyai keadaan menunggu, menuju helipad, dan aman; belum ada perintah taktis selama perjalanan.
- Mode Jelajah menghentikan gerak ketiga penunggu. Mode ini dapat dikembangkan menjadi tempat mempelajari perilaku dengan aman.
- Hitungan bukti tersimpan, tetapi gambar foto tidak ikut checkpoint.
- Pengujian HP fisik dan playtest lima pemain baru masih belum dilakukan.

## Daftar prioritas

| No. | Improvement | Perubahan untuk pemain | Ukuran selesai yang diusulkan |
|---|---|---|---|
| 1 | Ritme teror mengikuti misi | Sistem suasana yang sudah ada mengatur kapan memberi pertanda, mengejar, dan memberi jeda tenang sesuai progres episode. | Ada pertanda sebelum sergapan; ancaman tidak bertumpuk tepat setelah tersergap atau berpindah lift; ritme berhenti saat jeda dan mengikuti checkpoint. |
| 2 | Sosok dan fase hantu lebih terbaca | Pose mendengar, mencari, mengintai, dan menyerang berbeda; transisi gerak lebih halus. Di Jelajah, perilaku tetap terlihat dengan sergapan yang aman. | Pemain baru dapat mengenali satu cara menghadapi setiap penunggu melalui pengamatan. Pengaturan pengurangan efek tetap dihormati. |
| 3 | Puzzle investigasi bertahap | Katup menjadi pengaturan aliran/tekanan; antena membutuhkan pencarian sinyal lewat suara dan indikator. Bantuan dapat dibuka bertahap: ruangan, benda, lalu solusi. | Petunjuk lingkungan cukup untuk menemukan jawaban; tersedia padanan visual untuk petunjuk audio; semua variasi mempunyai solusi dan progres dapat dimuat ulang. |
| 4 | Stealth lebih aktif | Menunduk, mengintip sudut, dan berlindung di balik perabot; indikator kebisingan membantu memilih berjalan, berlari, atau mengalihkan perhatian. | Postur memengaruhi pandangan dan suara secara konsisten. Hantu menghormati dinding, pintu, dan tutupan tanpa terjebak atau kehilangan pemain secara sembarang. |
| 5 | Perintah dan peran rekan dalam episode | Ikut, Tunggu, dan Berlindung untuk Mira, Anton, dan Tia; peran berbeda seperti memegang pintu atau membantu memeriksa panel. | Perintah, posisi, dan tugas bertahan setelah reload. Rekan tidak menghalangi jalur penting dan tersedia pemulihan saat jalur terputus. |
| 6 | Akibat keputusan terasa sebelum ending | Keputusan tentang bukti dan bantuan rekan mengubah dialog, akses jalan, atau sikap penunggu sebelum pilihan radio terakhir. | Sedikitnya dua keputusan menghasilkan perubahan yang terlihat selama bermain; ending dan epilog sesuai keadaan dunia. |
| 7 | Variasi shift mengubah perjalanan | Beberapa cabang misi, jalur alternatif, lokasi petunjuk, dan rute patroli dipilih oleh seed. | Dua seed dapat menghasilkan perjalanan berbeda. Pengujian generasi memastikan tujuan tetap dapat dicapai dan aturan penunggu konsisten. |
| 8 | Album dan papan investigasi permanen | Foto dapat dilihat kembali setelah keluar game, dilengkapi lokasi, waktu, catatan perilaku, dan hubungan dengan bukti lain. | Gambar dan catatan bertahan setelah reload/offline. Ada batas penyimpanan dan cara menghapus gambar tanpa menghapus progres misi atau menggandakan hadiah. |
| 9 | Beberapa slot simpanan | Pisahkan episode/shift dalam beberapa slot, tampilkan tujuan terakhir, dan sediakan cadangan autosave. | Memulai permainan baru tidak menghapus slot lain. Slot rusak dapat dipulihkan dari cadangan; pemuatan tidak menggandakan saldo atau hadiah. |
| 10 | Area luar gedung dengan misi tersendiri | Jalur gang servis menuju gerbang dan halte malam dapat menjadi bab baru, disertai satu penunggu dengan aturan khas. | Area mempunyai alasan cerita, tujuan, jalur kembali/keluar, serta checkpoint. Aturan penunggu dapat dipelajari dan lokasi diuji dengan kontrol biasa sampai selesai. |
| 11 | Kenyamanan bermain di HP | Kurangi penumpukan HUD, perjelas pilihan interaksi saat beberapa benda berdekatan, dan optimalkan berdasarkan pengukuran perangkat nyata. | Catat hasil pada sedikitnya dua HP dengan kemampuan berbeda, termasuk FPS, waktu muat, ketepatan tap, dan sesi bermain berkelanjutan. Target awal 30 FPS perlu dibuktikan pada perangkat yang dicatat. |

## Paket pengerjaan yang disarankan

**v21 — Horor dan investigasi:** nomor 1, 2, 3, dan 8. Nomor 11 serta playtest lima pemain baru menjadi pemeriksaan rilis. Paket ini memperkuat pengalaman episode yang sudah ada.

**v22 — Strategi dan akibat:** nomor 4, 5, 6, dan 9. Perintah rekan perlu stabil sebelum misi bergantung pada bantuan mereka.

**v23 — Perjalanan baru:** nomor 7 dan 10. Mulai dari satu bab luar gedung yang lengkap; variasi rute mengikuti hasil pengujian bab tersebut.

## Opsi tahap lanjutan

Kooperasi dua pemain tetap kandidat terpisah setelah solo stabil. Lingkupnya perlu mencakup pembagian peran, sinkronisasi pintu/AI/puzzle, kepemilikan barang, simpanan, dan pemulihan saat salah satu pemain terputus. Opsi ini tidak termasuk paket inti di atas.

## Pemeriksaan sebelum rilis

- Mainkan alur produksi melalui kontrol biasa sampai selesai; bedakan dari fixture yang memindahkan posisi atau mempercepat waktu.
- Muat ulang ketika sedang mengerjakan puzzle, dikejar, bersembunyi, dan mengantar rekan.
- Periksa seluruh seed/cabang yang dihasilkan serta pemulihan saat kamera, tenaga, atau barang pengalih habis.
- Uji petunjuk melalui audio dan tampilan, dengan pengaturan kenyamanan aktif.
- Catat playtest lima pemain baru: tujuan pertama, pembelajaran hantu, penggunaan bantuan, alasan tersangkut, dan penyelesaian.
- Setelah publikasi, verifikasi versi, aset, migrasi cache, dan progres lama pada alamat publik.
