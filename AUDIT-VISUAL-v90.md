# Audit visual & atmosfer · Lembur Terakhir v90.0.0

Berangkat dari v89.0.0. Fokusnya membuat setiap bab terasa seperti horor indie kelas Steam tanpa mengubah cerita, data simpanan, atau pipeline rilis. Semua efek baru bisa diatur, dan mode **Kurangi efek** (Comfort) tetap mematikan gerak kamera, kilat, kedip lampu, dan efek lensa.

## Temuan audit sebelum perubahan

| Area | Temuan |
| --- | --- |
| Pipeline render | Semua bab (kantor, bus, terminal, penginapan, bagasi, finale, monitor CCTV) sudah lewat satu titik: `OfficeVisuals.render()`. Pascaprosesnya hanya satu pass tanpa bloom sungguhan, kabut kedalaman, atau berkas senter. |
| Performa | `render()` menelusuri seluruh scene (`traverse`) setiap frame untuk anggaran lampu, dan tidak ada pemangkasan objek kecil yang sudah tertelan kabut. Kantor 592 draw call, Penginapan 1.050, Beranda 823. |
| Material | Lantai, dinding, dan properti hampir rata. Material Lambert di ratusan ruangan memakai *emissive* 0,16 sebagai pengganti cahaya, sehingga semuanya tampak terang merata. |
| Senter | Terpaku kaku ke kamera, intensitas kantor 2,2 (hampir tak terlihat), tanpa ayunan atau kedip. |
| Audio | Ambience gedung hanya dua osilator (50 Hz + 100 Hz). Langkah kaki sudah membedakan permukaan, tetapi satu lapis saja. |
| Beranda & 60 detik pertama | Panel menu menutupi diorama 3D. Saat shift dimulai, semua panel HUD muncul sekaligus. |
| **Bug v89** | Memulai **Bus Terakhir, Terminal, Penginapan, atau Bagasi** di slot baru membuat game macet (`this.colliders is not iterable`). `startGame()` memanggil `disposeDetachedChapterWorlds()` dan membuang dunia bab yang baru dimuat oleh `startInSlot()`. |

## Perubahan per pilar

### Pilar 1 · Visual & atmosfer
- **Pipeline sinematik baru** ([visuals.ts](src/visuals.ts)). Pada kualitas Standar dan Ultra: buffer HDR dengan tekstur kedalaman, bloom dua tingkat (½ dan ¼ resolusi, Ultra), kabut tanah berlapis yang menggenang dekat lantai, berkas senter volumetrik (*ray-march* 8/12 langkah dengan *interleaved gradient noise*), partikel debu yang hanya terlihat saat tersorot senter, grading per bab (bayangan dingin TL dan sorotan amber), kurva kontras filmis, vignette, film grain sesuai luminans, dan petir lembut yang jarang muncul. Kualitas Hemat Baterai tetap merender langsung ke kanvas.
- **Detail permukaan prosedural** ([material-detail.ts](src/material-detail.ts)). Dipasang pada prototipe `MeshStandardMaterial` dan `MeshLambertMaterial`, sehingga semua material, termasuk yang dibuat anomali belakangan, mendapat noda, rembesan lembap di bagian bawah dinding, variasi kekasaran, kilap lantai dan meja, serta *micro-bump* dalam ruang dunia. Material tidak di-*clone*, jadi kode anomali yang mengubah warna material bersama tetap bekerja. Emissive palsu pada Lambert dikurangi agar lampu yang membentuk ruang.
- **Pantulan lingkungan prosedural**. PMREM dari "kantor malam" mini (lampu TL, jendela dingin, tanda EXIT merah) sehingga lantai mengilap memantulkan garis lampu tanpa mengunduh tekstur.
- **Lingkungan hidup** ([atmosphere.ts](src/atmosphere.ts)). Lampu TL rusak dengan ritme ballast tak teratur di lorong menuju atrium (stabil dan redup saat Kurangi efek), serta jarum detik jam dinding yang berdetak. Jarum jam dan menit tetap dikendalikan gameplay.

### Pilar 2 · Game feel & kamera
- **Senter genggam** ([flashlight-rig.ts](src/flashlight-rig.ts)) untuk semua bab: dipegang di tangan kanan, tertinggal sedikit saat menoleh lalu memantul kembali, ikut langkah, dan berkedip seperti kontak baterai longgar saat penunggu mendekat. Ultra menambahkan *cookie* LED prosedural. Arah pandang yang dipakai gameplay (cek berkas, foto) tetap memakai kamera asli.
- **Kamera** ([controls.ts](src/controls.ts)): head-bob mengikuti niat gerak, roll kecil per langkah, condong saat *strafe* dan berbelok, anggukan saat berhenti, napas halus saat diam, dan dorongan kecil saat berinteraksi. Semuanya visual. **Posisi dan kecepatan pemain identik dengan v89.** Inersia posisi sempat dicoba, tetapi mengubah presisi titik berhenti (tes `parking-prompt`), jadi diganti dengan rasa berat yang murni visual.
- **Pintu geser** di-*ease* (smootherstep). Nilai `amount` untuk gameplay tetap linear.
- **Inspeksi dekat** ([evidence-inspect.ts](src/evidence-inspect.ts)): kertas bukti, karcis, dokumen, dan Polaroid "terangkat" saat dibuka dan miring mengikuti mouse. Teks tetap bisa dipilih dan di-*scroll*. Layar sentuh tidak dibajak.
- **Kartu judul antarbab** ([chapter-title-card.ts](src/chapter-title-card.ts)): Bab I, Bus Terakhir, Terminal, Penginapan, Bagasi, dan Lobi tampil dengan letterbox. HUD mundur selama kartu tampil, lalu soundscape di-*duck*. Kartu bersifat dekoratif (`aria-hidden`), tidak menerima input, dan langsung hilang saat jeda.

### Pilar 3 · Audio spasial & psikologi horor
- **Soundscape berlapis** ([soundscape.ts](src/soundscape.ts)) di kanal Ambient: dengung ruang/AC/genset, dengung ballast TL 3D yang berpindah ke lampu terdekat dan ikut redup atau berkedip bersama lampunya, hujan di kaca dengan tetesan individual, diesel bus, drone minor-third yang naik bersama tensi, pita "napas" yang menyapu, detak jantung saat tensi tinggi, dan guntur yang tersinkron dengan kilat visual. Mix tiap bab berpindah dengan crossfade. Tidak ada AudioContext yang dibuat sebelum gestur pertama pemain.
- **Foley** ([audio.ts](src/audio.ts)): langkah dua tahap (tumit + jari) dengan variasi acak, gema pendek di lantai keras, derit papan kayu sesekali, suara pintu geser tiga lapis (klik kunci, gemuruh rel, benturan), dan gemeresik kertas saat dokumen dibuka.
- **Tensi** dihitung terpusat di [main.ts](src/main.ts) dari jarak penunggu, pengejaran, Sidak, fase horor episode, dan kewarasan. Nilai itu menggerakkan efek lensa, kedip senter, drone, dan detak jantung.

### Pilar 4 · 60 detik pertama & UI
- **Beranda sinematik** ([home.css](src/home.css)): di layar lebar, menu pindah ke sepertiga kiri dengan panel kaca semi-transparan. Diorama kantor terlihat di kanan dengan kamera genggam yang bergerak pelan, senter, debu, dan lampu TL. Judul berpendar redup seperti neon (mati saat Kurangi efek atau `prefers-reduced-motion`).
- **Pembukaan**: kartu judul "BAB I · 23.00 WIB · Penunggu Jam Nol · Nama Laras hilang dari daftar shift." HUD menyusul setelahnya. Lampu TL rusak berkedip di lorong tempat Kuntilanak berdiri.
- **HUD diegetik** ([hud-calm.ts](src/hud-calm.ts)): panel sekunder memudar ke 34% saat pemain berjalan dan kembali penuh saat berhenti, tegang, atau saat panel disentuh, di-hover, atau difokus keyboard. Hanya opasitas yang berubah, jadi semua kontrol tetap terlihat dan bisa diklik.
- **Pengaturan Efek sinematik** ([cinematic-settings.ts](src/cinematic-settings.ts)): pendar lampu, butiran film, dan efek lensa saat tegang muncul di bawah tombol kualitas grafis, dalam dua bahasa. Disimpan di kunci sendiri (`lembur_terakhir_post_fx_v90`) tanpa menyentuh slot, checkpoint, atau data comfort v16.

### Pilar 5 · Performa & arsitektur
- Lampu dikumpulkan lewat `traverseVisible` (hanya cabang yang terlihat). Lampu baru dari anomali langsung masuk anggaran, sehingga jumlah lampu di shader tidak berubah dan tidak memicu *recompile*.
- **Distance culling** untuk mesh kecil yang ukurannya di layar, setelah tertutup kabut, di bawah 1,6–3,2 piksel. Radius dihitung sekali per refresh, dan visibilitas dipulihkan setelah setiap draw, sehingga logika game tidak terpengaruh.
- Perangkat sentuh di kualitas Standar memakai haze lebih ringan dan melewati noise material lewat cabang *uniform*.
- Disposal: target render, tekstur kedalaman, PMREM, dan material efek punya `dispose()`. Set scene pemakai pantulan memakai `WeakSet` agar scene bab yang sudah dibuang tidak tertahan di memori.
- **Perbaikan bug v89**: `disposeDetachedChapterWorlds(keep)` sekarang mempertahankan dunia bab yang sedang dimulai.

## Before vs after

Benchmark: `npm run bench:visual -- <label>` ([tests/visual-benchmark.mjs](tests/visual-benchmark.mjs)). Tambahkan `LT_PROFILE=1` untuk profil CPU per metode, atau `LT_DUMP=1` untuk komposisi draw di frustum. Pengukuran memakai jendela Electron tersembunyi 1280×720, kualitas Standar, mac ini dengan layar 165 Hz. Pose kamera sama untuk before dan after. *Before* adalah v89 ditambah perbaikan crash saja, karena tanpa perbaikan itu keempat bab perjalanan tidak bisa dirender. Screenshot ada di `artifacts/v90/before/` dan `artifacts/v90/after-v2/`.

| Layar | Draw call | Waktu GPU (ms/frame) | CPU `render()` (ms) |
| --- | --- | --- | --- |
| Beranda | 823 → 609 (−26%) | 1,63 → 2,85 | 2,66 → 3,36 |
| Kantor Utama | 592 → 406 (−31%) | 2,01 → 2,90 | 1,90 → 2,01 |
| Koridor ke atrium | 459 → 332 (−28%) | 2,15 → 3,01 | 1,73 → 1,92 |
| Resepsionis | 489 → 399 (−18%) | 2,10 → 2,84 | 1,93 → 1,97 |
| Bus Terakhir | 122 → 71 (−42%) | 1,77 → 2,34 | 0,42 → 0,49 |
| Terminal | 73 → 77 | 1,65 → 2,06 | 0,36 → 0,41 |
| Penginapan | **1.050 → 359 (−66%)** | 1,92 → 2,66 | 2,39 → 1,96 |
| Bagasi | 356 → 255 (−28%) | 1,93 → 2,34 | 0,74 → 0,80 |

Angka di atas berasal dari run final `npm run bench:visual -- v90-rc` (`artifacts/v90/v90-rc/`). FPS terkunci di 165 (vsync) pada before dan after. Persentil-95 waktu frame tetap 6,6–6,8 ms (v89: 6,5–6,8 ms). Draw call turun 18–66% di semua layar kecuali Terminal, yang naik 4 karena pass bloom, debu, dan komposit. Di Kantor dan Terminal, batching sedang "istirahat" karena mesh berulang yang terlihat terlalu sedikit untuk menutup biayanya. Penurunan di sana berasal dari culling objek kecil. Pipeline sinematik menambah sekitar 1–1,2 ms GPU per frame pada 1280×720, sedangkan waktu CPU untuk mengirim frame setara dengan v89. Ukuran bundle utama naik dari 3.331,5 kB menjadi 3.404,2 kB (gzip +24 kB). Bundle demo publik naik dari 472,7 kB menjadi 506,3 kB (gzip +10 kB). Peringatan ukuran chunk di atas 1 MB sudah ada sejak v89.

## Lanjutan: pekerjaan yang semula tertunda

| Pekerjaan | Hasil |
| --- | --- |
| Profil CPU per frame (`LT_PROFILE=1 npm run bench:visual -- <label>`) | Biaya terbesar adalah pengiriman draw call Three.js (1,8–2,9 ms). Di luar itu: `world.updateWorld` sekitar 0,27 ms, `updateEpisodeUI` sekitar 0,26 ms, dan `controls.hasClearInteractionPath` sekitar 0,29 ms (8× per frame di resepsionis). `ui.updateHUD` sudah murah. |
| Refactor hotspot `world.ts` | [room-doors.ts](src/room-doors.ts) menjalankan `ROOM_DEFINITIONS.find()` dan membangun tiga string untuk 180 pintu di setiap frame. Arah tujuan kini dihitung sekali per pintu, dan string hanya dibangun ulang saat status buka/terhalang/sisi pemain berubah. Teks prompt tetap sama persis. |
| Refactor hotspot kontrol | [controls.ts](src/controls.ts): jalur interaksi menolak collider di luar kotak pembatas segmen sebelum tes slab. `controls.update` di resepsionis turun dari 0,37 menjadi 0,10 ms dengan hasil yang identik. |
| Draw call Penginapan | [render-batcher.ts](src/render-batcher.ts): *instancing* saat render untuk mesh opak berulang dengan geometri dan material yang sama (Penginapan memakai satu kotak unit untuk 950 dari 1.049 draw). Batching bersifat adaptif: ia beristirahat 90 frame bila hanya menggabungkan kurang dari 40 mesh. Mesh asli hanya disembunyikan selama satu draw, sehingga identitas, raycast, perubahan material oleh anomali, dan data save tidak berubah. Berlaku di semua bab. |
| Tirai & kertas | [atmosphere.ts](src/atmosphere.ts): pita kertas di kisi AC (kebiasaan kantor Indonesia) berkibar mengikuti hembusan, dan gorden di tepi jendela mengayun dari bawah. Gorden otomatis melewati pintu di dinding barat seperti Rumah Kaca, ikut transform dan visibilitas jendela, dan diam saat Kurangi efek. |
| Demo publik | [public-demo.ts](src/public-demo.ts): detail material, grade Beranda dan Kantor, berkas senter dan debu, tensi dari kewarasan, soundscape, guntur, dan kartu judul "LANTAI 5" kini aktif. Pipeline, batching, pita AC, dan gorden ikut lewat dunia kantor yang sama. Ke-9 tes demo publik lulus. Screenshot ada di `artifacts/v90/demo/`. |

## Emulasi HP kelas menengah

`LT_MOBILE=1 npm run bench:visual -- <label> <kualitas>` menjalankan layar 390×844 @2,75x dengan input sentuh, CPU 4× lebih lambat, dan user-agent Android. Setiap angka adalah rata-rata 2 run.

| Layar | Standar v89 → v90 | Hemat Baterai v89 → v90 |
| --- | --- | --- |
| Beranda | 106,6 → 89,8 fps | 126,9 → 112,9 fps |
| Kantor Utama | 77,9 → 72,9 fps (p95 18,4 → 18,5 ms) | 88,0 → 80,9 fps |
| Penginapan | 67,2 → 67,4 fps (draw 609 → 255) | 83,8 → 88,3 fps |

- **CPU**: semua layar tetap di atas 60 fps. Profil `animate()` dengan instrumen yang sama menunjukkan v89 dan v90 setara (13,98 vs 13,62 ms per frame di kantor). Selama pengujian ini batching dibuat adaptif (istirahat bila menggabungkan kurang dari 40 mesh) dengan tes frustum murah per mesh, dan culling objek kecil kini dievaluasi ulang tiap 6–20 frame.
- **GPU**: GPU tidak bisa diperlambat di emulasi, jadi yang dibandingkan adalah beban GPU relatif pada resolusi HP. Profil Standar penuh membebani GPU sekitar 1,4–1,7× v89. Karena itu layar sentuh di kualitas Standar kini memakai **profil ringan**: tanpa MSAA (layar HP ber-DPI tinggi menyamarkan aliasing), bloom ¼ resolusi, haze 4 langkah, tanpa pantulan IBL, dan tanpa noise material. Pendar, kabut, berkas senter, debu, grading, dan efek lensa tetap ada.

| Layar (Standar, layar sentuh) | GPU v89 | GPU v90 penuh | GPU v90 ringan | fps v89 → v90 ringan |
| --- | --- | --- | --- | --- |
| Beranda | 1,30 ms | 2,03 ms | 1,41 ms (1,08×) | 106,6 → 100,7 |
| Kantor Utama | 1,57 ms | 2,73 ms | 1,97 ms (1,25×) | 77,9 → 79,0 |
| Penginapan | 1,43 ms | 2,00 ms | 1,42 ms (1,0×) | 67,2 → 76,2 |

Jika HP fisik masih di bawah 30 fps, adaptive resolution akan turun hingga 55%. Fallback terakhirnya adalah menjadikan Hemat Baterai bawaan untuk layar sentuh.

## Verifikasi

| Pemeriksaan | Hasil |
| --- | --- |
| `tsc` | Bersih |
| `npm run build:commercial` (build, demo, portal, yandex, android) pada kode final | Semua lulus |
| Perekam playtest `?playtest=1` | Diuji otomatis: tonggak resepsionis dan buku absen tercatat, sesi tersimpan, panel hasil tampil |
| 39 tes Electron (semua `test:*`, termasuk `test:first-minutes` yang baru, kecuali `install-update-live` yang memerlukan rilis daring) | **39/39 lulus** pada kode final v90.0.0. Selama pengerjaan ditemukan dan diperbaiki dua regresi: `parking-prompt` (inersia posisi diganti rasa berat visual) dan `public-demo-motion` (head-bob mengikuti niat gerak dan tinggi mata *snap* ke target). |
| UI bahasa Inggris | Kartu judul dan toggle *Cinematic effects* tampil dalam bahasa Inggris (`artifacts/v90/en-check/`) |
| Batching | Screenshot before dan after pada pose yang sama tidak menunjukkan objek hilang atau bergeser. Pita z-fighting di pilar pintu koridor justru hilang. |

## Status rilis v90.0.0

Versi sudah dinaikkan ke **90.0.0** di `package.json`, `package-lock.json`, paket `mobile/`, README, panduan Android, dan launch-kit. Build, tes, dan benchmark sudah diulang (lihat Verifikasi). Belum ada yang diunggah atau dipublikasikan.

Yang sudah diverifikasi otomatis:
- **Emulasi HP** (Chromium): layar sentuh, CPU 4× lebih lambat, profil Standar ringan. Lihat bagian Emulasi HP.
- **60 detik pertama** (`npm run test:first-minutes`): input keyboard sungguhan, dua bahasa. Kartu judul tampil, HUD kembali, lalu resepsionis dan buku absen tercapai. Perekam playtest mencatat tonggaknya berurutan.

Yang masih membutuhkan manusia atau perangkat ([PLAYTEST-v90.md](PLAYTEST-v90.md)):
1. **HP fisik**: tidak ada HP yang tersambung ke Mac ini. Uji Standar dan Hemat Baterai di HP kelas menengah sebelum mengunggah ke Play/itch.
2. **Mesin WebKit (Safari/iPhone)**: belum diuji. iOS Simulator butuh Xcode lengkap, dan Safari WebDriver butuh *Allow remote automation*.
3. **Playtest 5 pemain baru** dengan `?playtest=1`. Bot sudah membuktikan alurnya, tetapi rasa takut dan kebingungan hanya bisa dinilai manusia.
4. **Optimasi lanjutan (opsional)**: `updateEpisodeUI` sekitar 0,26 ms per frame. Menurunkan frekuensinya perlu penyesuaian tes per frame.
