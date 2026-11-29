# Lembur Terakhir v48.0.0 · Membaca petunjuk saat bermain

Saat pengujian v48, web publik menjalankan v47.0.1. Perubahan v48 kemudian terbit bersama [v49](ROADMAP-v49.md).

## Perubahan untuk pemain

- Saat membaca cerita atau WA, menyalakan senter dan mengganti alat tidak menggantikan pesan. Jika peringatan penunggu menyela, pesan kembali setelah bahaya reda dengan waktu baca penuh.
- **Jeda → Pesan terakhir** menampilkan sampai 32 pesan dari shift yang sedang dimainkan, beserta sumbernya. Riwayat ikut tersimpan saat melanjutkan slot. Untuk simpanan lama, riwayat dapat memulihkan catatan bukti yang sebelumnya sudah tercatat.
- Di **Kenyamanan & audio → Waktu baca cerita**, mode otomatis menyesuaikan durasi dengan panjang pesan. Mode manual menyediakan tombol **Lanjut** dengan sentuhan atau Enter.
- Dari riwayat, pilih **Buka bukti di Papan Investigasi → Tandai di denah**. Catatan absen mengarahkan pemain ke Gudang ATK dan mempertahankan petunjuk loker A atau B pada shift itu. Tombol juga tersedia untuk bukti lain yang memiliki tujuan pasti.
- Antarmuka Bus dan Terminal dimuat saat memasuki babnya. Adegan akhir dibangun saat diperlukan. Enam berkas font web dikompresi dalam format WOFF2.

## Pengujian

Pemeriksaan dua variasi loker memakai posisi interaksi yang disiapkan agar kedua hasil bisa diulang. Uji mencakup interupsi peringatan, senter, riwayat WA, pembukaan bukti, denah gudang sebelum dikunjungi, simpan dan lanjutkan, serta pemisahan riwayat antar-slot. [Chromium](artifacts/v48/chromium-reading.json) · [WebKit](artifacts/v48/webkit-reading.json) · [Durasi dan prioritas pesan](artifacts/v48/notice.json)

Pengujian pembaruan dari v47.0.1 mempertahankan 16 entri penyimpanan dan tiga foto. Setelah paket hotel diunduh, permainan dibuka ulang tanpa jaringan dan berhasil melanjutkan kasus percetakan pukul 09.45. Bagasi, Bus, dan Terminal diuji dari pemilihan bab hingga melanjutkan simpanan. [Pembaruan dan offline](artifacts/v48/offline.json) · [Pengujian bab](artifacts/v48/chapters.json) · [Kantor, hotel, dan demo](artifacts/v48/office.json)

Dalam uji perjalanan terpisah, pemain berjalan dari atrium, membuka pintu resepsionis, membaca catatan pertama, menyegel bukti, lalu menghubungi tim di pos satpam. Pemain membuka akses sayap barat dan pintu gudang sebelum mengambil sekring di loker B. Seluruh perjalanan memakai joystick, putaran kamera, dan tombol sentuh di Chromium. Layar diubah dari potret ke lanskap setelah membaca riwayat. [Rekaman langkah dan input](artifacts/v48/journey.json)

Catatan pada tangkapan layar diuji dengan tombol Lanjut, dua ukuran teks, ketiga mode panel dan lima ukuran layar. Ketiga puluh kombinasi menampilkan semua baris tanpa menimpa tombol permainan, termasuk Merunduk pada layar 320 × 568. [Pengukuran tata letak](artifacts/v48/layout.json) · [Tangkapan layar mode Ringkas](artifacts/v48/layout-jn861.png)

Pada Simulator iOS dengan profil iPhone 17e, Safari menampilkan catatan JN-861 dalam tiga baris dengan teks besar, mode Ringkas dan bilah alamat terbuka. Kalimat terakhir terlihat sampai “jalur kompleks.”, tombol Lanjut berada di bawahnya, dan catatan dapat dibuka lagi dari Jeda. Uji ini menggunakan posisi awal di resepsionis dan menjalankan tombol lewat DOM. [Tangkapan layar Safari](artifacts/v48/safari-simulator.png) · [Pengukuran Safari](artifacts/v48/safari-simulator.json)

## Waktu dari buka tautan sampai joystick merespons

Tiga kali percobaan per versi memakai profil Chromium mobile baru, server lokal dengan gzip, batas unduh 480.000 byte per detik dan latensi 70 ms. Setiap percobaan membuka beranda, menekan Mulai, membuat slot dan menggeser joystick. Median sampai joystick merespons turun dari **14,45 detik menjadi 14,05 detik**. Isi respons sumber daya yang selesai diunduh saat itu turun dari **1.159.784 menjadi 1.082.134 byte**, atau **6,7%**. Pengukuran berlaku untuk kondisi simulasi tersebut. [Enam percobaan dan metode](artifacts/v48/loading.json)

## Perangkat fisik

Uji Safari dan pembukaan tautan dari Instagram di iPhone fisik masih tertunda. Xcode mengenali iPhone 17 Pro yang dipasangkan melalui Wi-Fi. SafariDriver melaporkan Web Inspector belum aktif. iPhone Use belum menemukan sambungan USB. Pengujian Chromium dan WebKit berjalan di Mac dengan emulasi layar sentuh.
