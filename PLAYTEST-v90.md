# Panduan uji kandidat v90 · HP fisik dan 60 detik pertama

Dua pemeriksaan ini harus dilakukan manusia sebelum versi dinaikkan ke 90.0.0. Hasil emulasi dan otomatisasi ada di [AUDIT-VISUAL-v90.md](AUDIT-VISUAL-v90.md).

## 1. Uji HP fisik (±20 menit)

**Siapkan build** di Mac, dengan HP dan Mac di Wi-Fi yang sama:

```bash
npm run build && npx vite preview --host
```

Buka alamat `Network:` yang dicetak Vite di Chrome Android atau Safari iPhone. Untuk APK, ikuti [mobile/README-ANDROID-RELEASE.md](mobile/README-ANDROID-RELEASE.md).

**Uji pada kualitas Standar (bawaan), lalu Hemat Baterai:**

| Langkah | Yang dicatat | Lulus bila |
| --- | --- | --- |
| Beranda selama 30 detik | Menu terbaca dan diorama bergerak halus | Tidak tersendat, teks tidak terpotong |
| **Mulai Cerita Utama**, berjalan ke resepsionis | Kesan kelancaran. Buka **Pengaturan → Kualitas Grafis**: angka resolusi otomatis | Terasa ≥30 fps. Resolusi boleh turun otomatis |
| Nyalakan dan matikan senter, lihat lorong ke atrium | Berkas senter, debu, kedip saat dekat Kuntilanak | Efek terlihat dan HP tidak cepat panas dalam 5 menit |
| Pilih Bab → Penginapan (setelah bab terbuka) | Kelancaran di area terbuka | Terasa ≥30 fps |
| Aktifkan **Kurangi efek** | Kamera tidak mengayun, tanpa kilat atau kedip | Semua gerak kamera dan kilat berhenti |
| Matikan **Pendar lampu / Butiran film / Efek lensa** | Perubahan visual | Masing-masing langsung berlaku |

Jika Standar terasa di bawah 30 fps pada HP kelas menengah, jadikan **Hemat Baterai** bawaan untuk `pointer: coarse`. Bagian yang perlu diubah adalah `loadGraphicsQuality()` di [main.ts](src/main.ts), yang saat ini selalu mengembalikan `medium`.

## 2. Playtest 60 detik pertama (5 pemain baru)

**Persiapan**
- Gunakan pemain yang belum pernah memainkan Lembur Terakhir, dengan headphone jika ada.
- Buka game dengan **`?playtest=1`** di akhir alamat (contoh: `http://192.168.1.20:4173/?playtest=1`). Perekam hanya mencatat di perangkat itu dan tidak mengirim data apa pun.
- Gunakan profil browser baru atau slot kosong agar pemain mulai dari beranda.

**Instruksi untuk pemain (bacakan persis):** "Ini game horor. Mainkan seperti biasa. Ceritakan apa yang kamu pikirkan sambil bermain." Jangan menjelaskan kontrol atau tujuan.

**Selama bermain**, penguji hanya mengamati dan mencatat:

| Waktu | Amati |
| --- | --- |
| 0–5 detik | Apakah kartu judul dibaca? Apakah pemain menunggu HUD atau langsung menekan tombol? |
| 5–30 detik | Apakah pemain tahu harus ke resepsionis? Apakah ia melihat Kuntilanak di lorong atau lampu TL yang berkedip? |
| 30–60 detik | Apakah pemain menyebut HUD yang memudar saat berjalan? Bingung atau justru nyaman? |
| Saat membaca buku absen | Reaksi pertama, misalnya ucapan, jeda, atau menoleh |

Perekam berhenti saat buku absen dibaca atau setelah 180 detik. Panel **Hasil playtest** lalu muncul. Tekan **Salin hasil** dan tempel ke tabel di bawah. Sesi juga tersimpan di `localStorage` dengan kunci `lembur_terakhir_playtest_v90` (maksimal 20 sesi).

**Tiga pertanyaan setelah bermain**
1. "Apa yang harus kamu lakukan pertama kali?"
2. "Momen apa yang paling membuatmu tidak nyaman, dan kenapa?"
3. "Apakah ada tulisan atau tombol yang mengganggu?"

**Kriteria lulus**

| Ukuran | Target |
| --- | --- |
| Tiba di resepsionis | ≥4 dari 5 pemain dalam 90 detik |
| Membaca buku absen | ≥4 dari 5 pemain dalam 3 menit |
| Bingung karena HUD memudar | Paling banyak 1 dari 5 pemain |
| Menyebut rasa takut atau tegang tanpa ditanya | ≥3 dari 5 pemain |

**Tabel hasil**

| Pemain | Perangkat | Langkah pertama | Resepsionis | Buku absen | Jeda / Denah / Petunjuk | Catatan penguji |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | | | | | | |
| 2 | | | | | | |
| 3 | | | | | | |
| 4 | | | | | | |
| 5 | | | | | | |

Jika kriteria tidak terpenuhi, catat momen yang paling sering membingungkan. Kandidat perbaikannya: durasi kartu judul (4,3 detik, di [chapter-title-card.ts](src/chapter-title-card.ts)), tingkat redup HUD (34%, di [hud-calm.ts](src/hud-calm.ts)), atau penanda tujuan pertama.

## 3. Naik versi ke 90.0.0 (sudah dilakukan)

Nomor versi sudah diubah dari `89.0.0` menjadi `90.0.0` di file berikut. `versionName` dan `versionCode` di `mobile/android/app/build.gradle` masih `1.0` dan `1` sejak sebelum v90. Ubah keduanya sesuai panduan Android saat pertama kali mengunggah ke Play.

| File | Bagian |
| --- | --- |
| `package.json`, `package-lock.json` | `"version"` (nomor ini juga tampil di beranda dan demo) |
| `mobile/package.json`, `mobile/package-lock.json` | `"version"` |
| `mobile/README-ANDROID-RELEASE.md` | `versionName "90.0.0"`, `versionCode 90000` |
| `README.md` | Judul baris pertama, lalu ganti "Kandidat v90.0.0" menjadi "v90.0.0" |
| `launch-kit/*.md`, `launch-kit/creator-link-generator.html` | Nama versi di salinan toko, perintah `butler --userversion`, dan nama ZIP rilis |

Build, seluruh `npm run test:*` (kini termasuk `test:first-minutes`), dan `npm run bench:visual -- v90-rc` sudah diulang. Unggah atau publikasikan rilis hanya setelah bagian 1 dan 2 lulus dan ada persetujuan.
