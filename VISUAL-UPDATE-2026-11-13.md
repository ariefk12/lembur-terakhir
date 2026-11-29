# Lembur Terakhir — visual dan atmosfer horor

Project ditemukan di `/Users/arifkurniawan/.gemini/antigravity/scratch/lembur-terakhir`.
Baseline Antigravity: build 13 November 2026 sekitar 09.24 WIB, Three.js + TypeScript + Vite, 80 anomali.

Perubahan:

- Pencahayaan kantor lebih redup dan berlapis: neon dingin, pantry amber, pintu darurat merah. Fixture neon mengikuti warna dan intensitas sumber cahaya, termasuk blackout dan flicker.
- Tekstur cat, plafon, lantai dan partisi diperbaiki; warna CanvasTexture dunia dan anomali menggunakan sRGB secara konsisten.
- Hujan bergerak di tiga jendela, proyeksi cahaya jendela di lantai, ventilasi, conduit dan noda usia bangunan. Dekor tetap sama pada tiap lantai agar tidak menyerupai anomali baru.
- Satu pass kamera untuk grade warna, glow ringan, grain halus dan vignette; scanline lama dikurangi agar detail lebih terbaca. Foto HP memakai hasil render yang sama.
- Ultra memakai bayangan senter pada furnitur; shadow PointLight lama yang tidak memiliki caster dihilangkan. Hemat Baterai merender langsung dan menonaktifkan hujan/proyeksi/debu/bayangan.
- Pergantian kualitas tidak lagi menimpa fog atau intensitas cahaya event anomali, blackout, dan boss.

File utama: `src/atmosphere.ts`, `src/visuals.ts`, `src/world.ts`; integrasi pada `main.ts`, `controls.ts`, `style.css`, `ui.ts` dan anotasi warna di `anomalies.ts`. Tidak menambah dependensi.

Verifikasi:

- `npm run build` berhasil (TypeScript + build produksi).
- Browser Chromium WebGL: foto, UV, tiga kualitas, resize, desktop 1440×900, simulasi HP portrait 390×844 dan landscape 844×390; tidak ada error console/page.
- Semua 80 anomali lolos apply/update/cleanup/reset, tanpa objek anomali tertinggal.
- High: 142 mesh furnitur caster, nol shadow PointLight; semua 8 tabung neon menjadi hitam saat blackout.
- Quality switching mempertahankan intensitas event; render blackout, boss dan Low berhasil.
- Build produksi di `http://localhost:4173` juga diperiksa setelah build.
- Belum diuji pada perangkat HP fisik atau diukur FPS pada GPU perangkat asli; browser otomatis memakai SwiftShader.

Artefak verifikasi dan backup berada di workspace Codex:
`/Users/arifkurniawan/Documents/Codex/2026-11-13-kamu-bisa-cek-kan-di-mac`.

- `backups/lembur-terakhir-before-visual-2026-11-13.tar.gz`: snapshot source/config/build sebelum edit visual; tidak mencakup node_modules atau data localStorage pengguna.
- `artifacts/verification.json`: hasil pemeriksaan.
- `artifacts/visual-update.patch`: diff terhadap snapshot.
- `artifacts/before-scene.png`, `artifacts/visual-scene.png`, `artifacts/after-window.png`: gambar sebelum/sesudah.
- `verify-visuals.mjs`: pemeriksaan browser, membutuhkan dev server lokal port 5178 dan Playwright lokal yang sudah terpasang.

Jalankan dari folder project dengan `npm run dev -- --host 127.0.0.1`. Untuk build, gunakan `npm run build` lalu `npm run preview -- --host 127.0.0.1` (port 4173). Server produksi 4173 sudah berjalan pada sesi pekerjaan ini. Dev server sementara port 5178 dihentikan setelah verifikasi.
