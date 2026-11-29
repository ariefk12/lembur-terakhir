# Lembur Terakhir v8.0 — Krisis Shift Malam

Update 13 November 2026, melanjutkan Tim Lembur v7 pada project Antigravity yang sama.

## Gameplay baru

Tiga krisis operasional dapat muncul di lantai setelah lantai patokan, dengan waktu 70 detik selama menjelajah. Pilih penanganan lewat tombol **OPERASIONAL**. Timer berhenti saat membaca dialog atau mengerjakan puzzle; durasi shift tetap dihitung.

| Krisis | Rute lapangan | Rekan pendukung |
| --- | --- | --- |
| Payroll terkunci | Lemari Arsip Darurat → Terminal Backup IT | Mbak Sari |
| Deck presentasi menghilang | Terminal Backup IT → Lemari Arsip Darurat | Raka |
| Jalur daya cadangan terputus | Panel Kontrol K3 → Terminal Backup IT | Pak Bayu |

Pilihan manual membutuhkan kunjungan langsung ke dua lokasi dan menyelesaikan puzzle jalur jaringan 3×3, dengan insentif Rp35.000, +6 kewarasan, dan +10 solidaritas. Jalur puzzle memiliki simpul tertutup, harus tersambung horizontal/vertikal, dan menyediakan undo/reset. Menutup puzzle sebelum menyimpan tidak menyelesaikan titik tersebut.

Dukungan rekan terbuka setelah pemain pernah menyelesaikan permintaan mereka dalam shift yang sama. Setiap rekan dapat membantu sekali per shift: krisis langsung teratasi, insentif Rp15.000, +5 kewarasan dan +5 solidaritas. Vendor merupakan alternatif langsung dengan biaya Rp20.000 dari dompet, tanpa insentif. Pemain boleh beralih ke dukungan/vendor setelah memulai penanganan lapangan.

Kehabisan waktu atau meninggalkan lantai sebelum krisis beres memberi penalti satu kali: −8 kewarasan, −10 kafein, dan −10 solidaritas. Satu krisis nyata per nomor lantai yang sudah dimulai, agar retry tidak bisa dipakai menghasilkan hadiah berulang. Krisis memakai seed tersendiri sehingga urutan anomali challenge tetap terpisah.

**Latihan tanpa batas waktu** tersedia lewat OPERASIONAL di lantai patokan awal. Ketiga skenario bisa dicoba tanpa hadiah, penalti krisis, atau konsumsi dukungan rekan. Aktivitas menjelajah tetap mengikuti resource permainan biasa. Latihan tidak dihitung sebagai keberhasilan krisis nyata.

Lemari arsip dan terminal backup menjadi properti kantor permanen, dengan collider, interaksi, layar status dan penanda target amber. Panel K3 lama dipakai ulang; tidak menambah interaksi ganda. Marker tidak memicu hotspot EMF dan mengikuti blackout/boss. Denah mendapat pin A/T/K. Riwayat krisis dan biaya vendor tampil pada panel operasional serta hasil shift. Tiga krisis nyata yang teratasi membuka lencana **Manajer Krisis Shift Malam**.

## Source

- `src/crisis.ts`: jadwal, state, konsekuensi, dukungan dan generator puzzle.
- `src/crisis-world.ts`: properti, collider dan marker lapangan.
- `src/crisis-ui.ts`: briefing, pilihan, latihan, riwayat, puzzle jaringan.
- Integrasi pada `main.ts`, `world.ts`, `types.ts`, `ui.ts`; versi package/halaman 8.0.0.
- Tidak menambah dependensi atau mengubah data profil lama.

## Verifikasi

- `npm run build` berhasil.
- `verify-crisis-domain.cjs`: seed konsisten, baseline aman, urutan tujuan, guard dompet/dukungan, idempotensi hadiah dan penalti, retry, latihan, batas riwayat, serta 1.000 seed puzzle.
- `verify-crisis.mjs`: tiga latihan, rute fisik, invalid jump, cancel/reopen, manual/support/vendor, eskalasi, sekali dukungan, timeout/abandon, retry, lencana, reset shift, serta HP portrait/landscape.
- Regresi: misi tiga rekan kerja dan 80 anomali apply/update/cleanup/reset.
- `verify-v8-production.mjs`: halaman build produksi dan alur latihan.
- Browser otomatis memakai Chromium WebGL SwiftShader; belum mengukur FPS pada GPU/perangkat HP fisik.

Artefak tersimpan di workspace Codex `/Users/arifkurniawan/Documents/Codex/2026-11-13-kamu-bisa-cek-kan-di-mac`: `artifacts/crisis-verification.json`, screenshot `artifacts/v8-*.png`, dan patch `artifacts/crisis-update.patch`. Snapshot sebelum edit: `backups/lembur-terakhir-before-crisis-2026-11-13.tar.gz` (source/config/build v7, tanpa node_modules atau localStorage pengguna).

Mainkan build lokal melalui `http://localhost:4173/?v=8`. Di lantai awal, pilih OPERASIONAL untuk mencoba latihan. Untuk menjalankan dari folder project: `npm run dev -- --host 127.0.0.1`. Dev server pengujian port5178 dihentikan setelah verifikasi; server build produksi 4173 tetap tersedia.
