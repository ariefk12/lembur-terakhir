# Lembur Terakhir v9.0 — Sayap Arsip & Proyek Jam Nol

Update 13 November 2026, melanjutkan project Antigravity dan seluruh fitur v8.

## Eksplorasi baru

Kantor kini memiliki lorong nyata melalui dinding timur, dekat Pak Bayu. Lorong menghubungkan ruang server, ruang arsip Finance, dan ruang bukti dengan pintu terkunci. Pemain berjalan ke sana memakai kontrol FPS biasa. Minimap diperluas dengan skala seragam untuk menampilkan kantor, lorong, semua ruang baru, posisi pemain, dan pin berkas.

Area baru mempunyai lantai/plafon berkelanjutan, dinding serta collider, rak server ber-LED, kabinet arsip, kabel, tanda arah, dan lima lampu yang mengikuti blackout serta atmosfer dunia. Pintu ruang bukti bergerak membuka; collider baru dilepas setelah pintu hampir selesai bergeser. Properti dekorasi diulang memakai InstancedMesh. Mode Hemat Baterai mempertahankan ruang dan interaksi.

## Cerita dan progres

Empat bukti mengungkap Proyek Jam Nol: memo awal dekat pintu masuk, log sinkronisasi di ruang server, buku besar Finance di ruang arsip, dan master arsip di ruang terkunci. Tiga bukti awal memuat digit A/B/C untuk panel kode. Kode benar belum bisa dipakai sebelum tiga petunjuk ditemukan. Kesalahan kode tidak mengurangi resource.

Temuan disimpan secara lokal dan dapat dibaca kembali melalui **ARSIP RAHASIA**. Hanya ID berkas yang sudah ditemukan disimpan; storage disaring dan dideduplikasi. Arsip tetap ada setelah reload atau mulai shift baru. Setiap shift baru tetap perlu membuka pintu lagi, dan keputusan cerita diambil ulang melalui master fisik di dalam ruang bukti. Jurnal hanya membaca salinan; tidak bisa mengambil bukti, membuka pintu, atau memilih keputusan dari jauh.

Bukti terakhir menawarkan dua keputusan, sekali per shift:

- **Ekspos Proyek Jam Nol**: menyelesaikan shift membuka jalur ending Whistleblower melalui arsip, sebagai alternatif jalur empat foto lama.
- **Lindungi Tim**: lengkapi bukti, bantu Sari/Raka/Pak Bayu dalam shift tersebut, lalu selesaikan shift untuk ending kelima **Pulang Bersama**.

Investigasi tetap opsional; revisi laptop, pemeriksaan anomali, pilihan pintu, dan perjalanan ke lobi tetap berjalan. Lencana **Pembaca Arsip Jam Nol** terbuka ketika empat bukti lengkap. UI hasil, koleksi ending, dan slip diperbarui untuk v9/lima ending.

## Source

- `src/annex-world.ts`: arsitektur, collider, pencahayaan, berkas fisik, dan animasi pintu.
- `src/investigation.ts`: cerita, petunjuk, normalisasi arsip, kunci, keputusan, dan syarat ending tim.
- `src/investigation-ui.ts`: jurnal, pembaca dokumen, keypad, dan pilihan cerita.
- Integrasi: `world.ts`, `main.ts`, `types.ts`, `ui.ts`, judul/versi package9.0.0. Tidak menambah dependensi.
- Storage baru: `lembur_terakhir_case_archive_v9`. Data profil lama tetap terbaca; ending baru ikut disimpan pada profil yang sama.

## Verifikasi

- `npm run build` berhasil.
- `verify-investigation-domain.cjs`: storage tidak tepercaya, duplikasi, urutan petunjuk, guard berkas induk, kode salah/benar, replay arsip, keputusan sekali, dan syarat tiga rekan.
- `verify-annex.mjs`: BFS area ber-collider, seluruh interaksi, brankas tidak terjangkau saat terkunci dan terjangkau setelah terbuka, tidak ada jalur ke ruang tanpa lantai; 62 langkah integrator gerak dari spawn sampai sayap baru.
- Alur browser mengumpulkan empat bukti, salah kode tanpa penalti, pintu animasi, persistensi setelah reload, dua keputusan, bantuan tiga NPC, ending Pulang Bersama yang tersimpan, serta UI HP portrait/landscape.
- Regresi semua krisis v8 serta 80 anomali apply/update/cleanup/reset lulus. Hasil akhir diuji melalui controller; tidak mengklaim satu permainan manual penuh 13 lantai.
- Smoke test build produksi di `http://localhost:4173/?v=9`.
- Browser otomatis menggunakan Chromium WebGL SwiftShader; belum mengukur FPS pada GPU Mac asli atau perangkat HP fisik.

Script dan bukti ada di workspace Codex `/Users/arifkurniawan/Documents/Codex/2026-11-13-kamu-bisa-cek-kan-di-mac`, terutama `artifacts/annex-verification.json`, `artifacts/v9-*.png`, dan `artifacts/annex-update.patch`.

Snapshot sebelum edit: `backups/lembur-terakhir-before-annex-2026-11-13.tar.gz` berisi source/config/build v8 tanpa node_modules atau localStorage pengguna. Untuk menjalankan project: `npm run dev -- --host 127.0.0.1`. Dev server sementara port5178 dihentikan setelah verifikasi; build lokal tetap tersedia melalui server4173.
