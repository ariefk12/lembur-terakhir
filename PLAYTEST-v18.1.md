# Lembur Terakhir — demo playtest v18.1

Demo ini dibuat di atas versi Antigravity v18 tanggal 14 November 2026. Tujuannya menguji apakah pemain memahami dan menikmati putaran utama sebelum menambah biaya produksi atau pemasaran.

## Menjalankan

```sh
npm run dev -- --host 127.0.0.1 --port 5186 --strictPort
```

- Demo: http://127.0.0.1:5186/?demo=1
- Permainan lengkap: http://127.0.0.1:5186/
- Build: `npm run build`; pratinjau hasil build: `npm run preview -- --host 127.0.0.1 --port 4186 --strictPort`, lalu buka `http://127.0.0.1:4186/?demo=1`.
- Ini build browser lokal. Paket Steam/Windows, halaman toko, dan publikasi belum termasuk.

## Yang dimainkan

Empat keputusan dari lantai 5 ke lobi. Lantai pertama selalu normal; kejanggalan demo berada di kantor utama. Pada lantai normal, selesaikan laptop lalu pilih lift. Jika ada anomali, pintu darurat bisa dipakai tanpa mengerjakan laptop. Salah memilih mengembalikan pemain ke lantai awal dan mengurangi kewarasan.

Krisis otomatis, sidak, dan telepon acak tidak dijadwalkan pada demo. Eksplorasi ruangan serta misi yang dipilih pemain tetap tersedia. Finale permainan lengkap tidak dijalankan; sesi berakhir dengan feedback. Pola demo sengaja tetap agar hasil antar pemain dapat dibandingkan. Ini bukan sampel semua variasi dan tingkat kesulitan permainan lengkap.

Profil, pengaturan, tutorial, koleksi, serta checkpoint demo memakai ruang penyimpanan tersendiri. Cadangan demo dan permainan lengkap ditandai berbeda dan tidak dapat diimpor silang. Cadangan lama tanpa penanda dianggap cadangan permainan lengkap. Jangan menghapus data browser saat masih membutuhkan progres.

## Instruksi singkat untuk pemain

> Kamu lembur sendirian di kantor yang mulai berubah. Kenali kantor di lantai pertama, selesaikan tugas jika aman, lalu pilih jalan pulang. Mainkan dengan suara jika nyaman. Gunakan Pengaturan untuk mengurangi efek atau mengubah kontrol. Kamu boleh berhenti kapan saja lewat P / Jeda → Akhiri demo & beri feedback. Setelah bermain, unduh hasil dan bagikan secara manual jika bersedia. Tidak perlu menulis nama atau kontak dalam komentar.

Jangan beri daftar jawaban anomali sebelum mereka bermain. Rekam layar atau suara hanya jika pemain setuju. Tidak ada data yang dikirim otomatis oleh fitur feedback.

## Rencana uji 20 pemain

1. Mulai dari lima pemain yang belum melihat game: amati tanpa memberi petunjuk kecuali mereka benar-benar terhenti. Catat waktu menemukan laptop, salah memahami aturan, dan alasan berhenti.
2. Perbaiki hambatan yang berulang. Bekukan satu versi sebelum menguji 15 pemain berikutnya, supaya hasil dapat dibandingkan.
3. Cari pemain yang memang menyukai horor pengamatan. Pisahkan hasil teman dekat, penggemar genre, dan orang yang jarang bermain; jangan gabungkan menjadi klaim pasar umum.
4. Catat semua yang mulai, termasuk yang menutup tab tanpa mengunduh laporan. Rasio penyelesaian memakai jumlah yang mulai sebagai penyebut, bukan hanya pengirim feedback.

Target awal durasi 15–20 menit perlu diukur pada manusia; belum menjadi janji durasi. Ambang kerja awal, bukan tolok ukur industri: dari 20 pemain, minimal 14 selesai tanpa bantuan dan 10 ingin melanjutkan. Bila aturan sering membingungkan atau mayoritas berhenti karena bosan, perbaiki putaran permainan sebelum memperluas konten. Sampel kecil hanya memberi arah.

## Feedback dan metrik

Laporan JSON berisi versi/protokol, waktu bermain aktif menurut jam game (jeda tidak dihitung), urutan pilihan, jumlah benar/salah, revisi, hasil selesai/gagal/berhenti, tiga penilaian 1–5, keinginan melanjutkan, minat pada hipotesis harga Rp49.000, dan komentar opsional. Tidak mengekspor profil, nama pemain/perusahaan, foto, kontak, atau identitas perangkat. Komentar bebas dapat memuat apa pun yang pemain tulis; minta mereka tidak memasukkan informasi pribadi.

Waktu game dapat lebih rendah dari waktu nyata pada perangkat sangat lambat karena pembatasan langkah simulasi. Catat waktu nyata secara manual untuk menilai durasi dan performa. File hasil uji otomatis bertanda `AUTOMATED TEST ONLY` harus dikeluarkan dari analisis pemain.

Minat membeli bukan transaksi. Harga Rp49.000 hanya hipotesis untuk ditanyakan. Bukti berikutnya untuk menilai potensi penghasilan adalah pemain yang kembali, permintaan versi lengkap, lalu konversi halaman toko ketika produk benar-benar siap. Belum ada klaim penjualan atau keuntungan dari demo ini.

## Catatan untuk pengembang (berisi spoiler)

- Lantai 5 normal → 4 monitor revisi merah → 3 normal → 2 pocong di meeting → lobi.
- Parameter `?demo=1` menentukan rute; seed dan mode pilihan tidak mengubah protokol demo.
- Konfigurasi: `src/demo-config.ts`; penyimpanan: `src/game-storage.ts`; laporan/UI: `src/demo-ui.ts` dan `src/demo.css`.
- Namespace demo: `lt_demo_v1:`. Kunci permainan lengkap tidak diganti.
- Pemeriksaan baru mencakup checkpoint, pemisahan cadangan, keputusan benar/salah, akhir sesi, serta feedback. Pengujian otomatis tidak menggantikan pengujian manusia atau perangkat fisik.
