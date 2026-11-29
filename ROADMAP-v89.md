# Usulan v89 · Gerak dan suara tiga penunggu

Mulai dari v88.1.0. Targetnya, pemain bisa mengenali tindakan Pocong, Kuntilanak, dan Satpam dari cara mereka bergerak dan bersuara. Contoh pertamanya ada di parkiran. Saat pemain membelakangi Pocong, terdengar kain menegang. Jika pemain cepat menoleh, Pocong tertahan. Jika pemain terus berjalan, terdengar satu benturan dari tempat Pocong mendarat.

## Urutan pengerjaan

| Tahap | Pekerjaan | Cara memeriksa hasilnya |
| --- | --- | --- |
| 1. Rekam versi sekarang | Mainkan rute Kantor Utama → Atrium → Parkir, lalu uji Satpam di Resepsionis. Rekam layar, waktu per frame dan ukuran unduhan awal. Gunakan titik mulai, arah kamera, perangkat dan setelan grafis yang sama untuk perbandingan. | Tersedia rekaman pembanding untuk tiap hantu. Catat lonjakan saat hantu pertama muncul dan saat denah dibuka kembali. |
| 2. Buat satu adegan Pocong lengkap | Buat pose ancang-ancang, lompatan dan pendaratan di Blender. Hubungkan klip dengan keadaan Pocong di Three.js. Saat tatapan pemain memutus lompatan, hentikan gerak maju dan kembalikan tubuh ke pose diam dengan kaki di tanah. | Coba membelakangi, menoleh saat ancang-ancang, lalu menoleh di tengah lompatan. Bunyi benturan hanya diputar sekali saat terjadi pendaratan. Simpan dan lanjutkan permainan di parkiran untuk memeriksa posisi. |
| 3. Bedakan dua penunggu lainnya | Di Atrium, buat kepala Kuntilanak menoleh dulu, lalu bahu dan rambut menyusul. Saat disorot, pemain bisa melihat ia sudah lebih dekat. Di Resepsionis, buat Satpam menghentikan langkah dan menoleh ke sumber bunyi sebelum menyelidiki. Saat mulai mengejar, panjang langkah harus cocok dengan kecepatannya. | Dekati masing-masing lewat pintu asli. Coba tatap dan berpaling dari Kuntilanak. Pancing Satpam dengan baut dari dua arah, lalu bersembunyi. Pastikan gerak tubuh menunjukkan lokasi bunyi dan tempat yang benar-benar ia periksa. |
| 4. Selaraskan suara dan petunjuk | Pakai audio spasial yang sudah ada untuk desis kain, pendaratan dan sepatu Satpam. Kaitkan bunyi ke kejadian atau saat kaki menyentuh lantai. Sediakan petunjuk Indonesia dan Inggris untuk kejadian di luar pandangan. Dalam mode efek rendah, pertahankan pose dan tanda bahaya yang mudah dibaca. | Uji dengan headphone, speaker HP, lalu suara mati. Pemain tetap punya kesempatan untuk menoleh atau berlindung. Coba jeda dan lanjutkan saat bunyi akan diputar untuk memeriksa bunyi ganda. |
| 5. Optimalkan dan uji kandidat rilis | Periksa ukuran model GLB, tekstur dan animasi. Muat aset menjelang pertemuan pertama. Gunakan sosok yang ada selama aset dimuat. Jalankan build penuh dan demo, lalu ulangi rute pertama dari beranda dan dari simpanan v88.1. | Bandingkan tiga kali percobaan per versi. Sasaran awal untuk HP uji di kualitas rendah adalah 95% frame selesai dalam 33 ms. Catat hasil perangkat fisik dan emulasi secara terpisah. Uji juga kontrol sentuh, denah, foto bukti, serta pembaruan dari versi lama. |

## Alat dan titik masuk

- **Blender MCP** untuk membuat pose dan klip. Gunakan **Three.js** untuk memadukan klip sesuai keputusan hantu. Posisi dan waktu serangan tetap dikendalikan oleh logika permainan. Mulai dari [perilaku hantu](src/ghost-brain.ts) dan [model serta gerak penunggu](src/ghost-world.ts).
- **FFmpeg** untuk menyiapkan efek bunyi. Sumber, arah dan jaraknya mengikuti [audio spasial](src/spatial-audio.ts).
- **Playwright** untuk mengulang interaksi dan ukuran layar. **Chrome DevTools MCP** dapat ditambahkan untuk merekam bagian adegan yang tersendat. Gunakan **glTF Transform CLI** saat model GLB pertama siap diukur. Anggaran tambahan untuk perangkat lunak dan aset dalam rencana ini **Rp0**.

**Hasil pertama yang bisa dimainkan** adalah pertemuan Pocong di Parkir Karyawan dengan animasi, suara, respons tatapan dan uji performa. Gunakan rekamannya untuk menilai gerak yang perlu direvisi sebelum mengerjakan dua hantu berikutnya. Sesudah pengujian tiga pertemuan selesai, kandidat v89 dapat diterbitkan di link game yang sama dengan persetujuan publikasi.
