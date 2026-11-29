# Validasi v26.1.0 — Tampilan Panel

Dipublikasikan pada 15 November 2026, 10.43 WIB, ke [alamat utama](https://lembur-terakhir.ariepologeek.workers.dev/) tanpa query versi. Worker `lembur-terakhir` memakai versi `17e40694-a66b-4a6f-a599-8c04ff782b6a` pada 100% trafik; deployment `01d0ce7a-6b77-42c9-b835-df6f44263ad4` dikonfirmasi melalui API.

Build akhir memakai `/assets/index-BR5Wa_t_.js`. Paket berisi 18 berkas, sumber Worker 1.338.248 byte, dan SHA-256 `278121f79492f8be1e46a1cdd809dccae75b2c6aca8f0a300923a86efc99526a`.

## Pemeriksaan lulus

- `npm run build:all` dan pengemasan Worker. Game lengkap serta demo berhasil dibangun. Peringatan ukuran chunk dan resolusi CSS font saat build tetap ada; berkas font hasil paket diperiksa melalui pengujian aset.
- Dua mode pada tiga ukuran layar (320×568, 390×844, 844×390), masing-masing dengan pengaturan standar dan teks/tombol besar plus kidal: 12 kombinasi. Teks misi dan kebisingan tersembunyi dalam Ringkas; latar Transparan memiliki alpha 0,14. Tombol tidak bertabrakan dengan kontrol jempol, dan area kosong panel meneruskan sentuhan.
- Tombol E benar-benar membuka/menutup pintu, Ganti sasaran mengubah pilihan, dan sentuhan joystick, geser pandangan, merunduk, Tas serta denah berfungsi. Drag mouse desktop juga mengubah pandangan. H, tombol Panel, preferensi lama, serta pemuatan ulang mempertahankan pilihan yang benar. Catatan dan posisi caret tetap ada setelah rotasi layar.
- Entri awal Bus, Terminal, dan Bagasi mengaktifkan pilihan panel sebelum frame permainan kantor. Ringkas/Transparan/Lengkap, catatan, dialog, dan jeda diuji melalui tombol sebenarnya. Fixture bab memakai factory dan jalur masuk normal dengan melewati gerbang unlock; pengujian ini tidak mengklaim progres misi bab.
- Build akhir diuji tanpa global debug melalui Mulai/slot kantor dan Mulai Bagasi dari beranda. Pilihan mode, Tas/denah atau catatan, rotasi, simpan, kembali ke beranda, reload, dan Lanjutkan lulus. Pengujian kantor lengkap enam kombinasi sebelum perbaikan lifecycle melengkapi regresi satu layar kantor pada build akhir; geometri CSS tidak berubah pada perbaikan lifecycle.
- Aplikasi v26.0 dan v26.1 beserta service worker sebenarnya diuji pada satu alamat lokal tetap tanpa query. Tombol beranda **Terapkan pembaruan** mengaktifkan versi baru; checkpoint serta slot utama/cadangan identik byte demi byte. Cache lama dibersihkan. Perjalanan Bagasi dengan nama Rini yang sudah dipulihkan dilanjutkan melalui UI asli, dengan preferensi lama menjadi Ringkas.
- Seluruh 18 aset preview dan publik cocok byte demi byte dengan `dist`; HTML pada alamat utama menyajikan v26.1.0 dan entry akhir.

Pengujian langsung di alamat publik juga lulus untuk kantor dan entri Bagasi baru: pilihan tiga mode, tombol penting, catatan/denah, rotasi dialog, simpan, reload, serta Lanjutkan. Tidak ada error JavaScript atau global debug.

## Bukti dan batas

Laporan berada di `artifacts/v26.1`: `panel-adaptive-report.json`, `panel-chapter-report.json`, `preview-panel-office-report.json`, `preview-panel-baggage-report.json`, `stable-update-report.json`, `preview-asset-report.json`, `public-asset-report.json`, `public-panel-smoke-report.json`, dan `deployment.json`. Screenshot menyertai laporan. Hash source pada laporan cocok dengan berkas akhir.

Pengujian menemukan dan memperbaiki area kosong dock yang menangkap sentuhan serta jalur masuk bab terpisah yang melewati pembaruan FocusUI. `preview-panel-report.json` adalah hasil sebelum perbaikan lifecycle; laporan office/baggage terpisah adalah hasil build akhir.

Pengujian memakai emulasi browser Chromium, bukan HP fisik. Performa/FPS perangkat nyata belum diukur. Versi rollback v26.0 adalah `55d5e818-7cbd-4934-a442-18997e78f5c5`; salinan sumber dan Worker sebelum perubahan tersedia di folder bukti tersebut.
