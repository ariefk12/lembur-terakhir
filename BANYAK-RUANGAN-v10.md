# Lembur Terakhir v10.0 — Banyak Ruangan

Kantor sekarang memiliki 10 ruangan yang terhubung secara fisik lewat lorong dan pintu. Pemain membuka pintu lalu berjalan masuk; perpindahan ruangan berlangsung di dalam dunia yang sama.

## Ruangan

- Kantor Utama
- Ruang Server
- Ruang Arsip
- Brankas Jam Nol (tetap memakai kunci investigasi)
- Ruang HRD
- Ruang Direktur
- Studio Creative
- Ruang Meeting Besar
- Pantry Karyawan
- Ruang Istirahat

Enam ruangan baru berada di divisi utara. Masuk melalui pintu sayap timur di dekat Pak Bayu, lalu ikuti akses utara. Tiap ruangan baru memiliki furnitur, penanda, dan catatan yang dapat diperiksa.

## Kontrol dan pintu

- Dekati pintu dan tekan **E / Interaksi** untuk membuka atau menutupnya dari kedua sisi.
- Ada **10 pintu biasa**, ditambah pintu brankas investigasi yang terpisah.
- Daun pintu bergeser dengan animasi. Jalur baru terbuka setelah pintu cukup terbuka.
- Pintu menolak menutup saat pemain berada di ambangnya, dan membuka kembali jika pemain memasuki area penutupan.
- Pintu biasa kembali tertutup saat berganti lantai atau memulai ulang.
- Tekan **M** atau tombol nama ruangan di bawah minimap untuk membuka denah. Denah menunjukkan lokasi pemain dan status pintu; memilih ruangan menampilkan informasinya.
- Pada HP, gunakan tombol **Interaksi** dan tombol nama ruangan untuk denah.

## Verifikasi

- Build produksi: `npm run build` (TypeScript dan Vite).
- Uji struktur: seluruh ruangan terhubung, pintu brankas tidak dapat dilewati sebelum dibuka, collider pintu mengikuti animasi, reset lantai aman.
- Uji browser: berjalan melewati pintu ke semua ruangan biasa, membuka/menutup dari kedua sisi, keselamatan ambang pintu, pergantian kualitas, denah desktop dan simulasi HP.
- Regresi: investigasi, empat berkas, pilihan cerita, tiga misi rekan kerja, ending bersama, tiga skenario krisis, dan seluruh 80 anomali.
- Smoke build produksi: versi v10, denah 10 ruangan/10 pintu, jurnal, kontrol sentuh, portrait/landscape; tanpa error runtime.
- Simulasi HP menguji kontrol sentuh dan tata letak portrait/landscape. Performa pada perangkat HP fisik belum diukur.

Snapshot sebelum perubahan: `backups/lembur-terakhir-before-many-rooms-2026-11-13.tar.gz` di workspace Codex. Laporan, tangkapan layar, dan patch perubahan tersedia di direktori `artifacts` workspace tersebut.
