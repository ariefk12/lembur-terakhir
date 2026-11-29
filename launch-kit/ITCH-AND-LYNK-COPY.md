# itch.io, Lynk.id (QRIS) & Trakteer/Saweria Storefront Copy — *Lembur Terakhir* (`v89.0.0`)

Ready-to-paste copy and exact publishing settings for direct-to-player web, global indie (itch.io), Indonesian instant QRIS checkout (Lynk.id), and creator tip jars (Trakteer / Saweria).

---

## 1. itch.io Store Page Copy (Web Free Demo + Paid PC Full Edition $5.99)

### Project Metadata
- **Title:** `Lembur Terakhir: The Last Overtime`
- **Project URL slug:** `lembur-terakhir`
- **Short description / tagline:** `The Exit 8 meets Indonesian folklore office horror. Spot 100+ anomalies, survive 50 haunted missions, and collect your final Slip Gaji.`
- **Classification:** `Games`
- **Kind of project:** `HTML` *(embeds the Free Web Demo directly on the page while selling downloadable Windows/macOS Full Edition files below!)*
- **Pricing:** `Paid` → Minimum price **`$5.99 USD`** *(or set as `$0 or donate` for demo page + separate Paid Full Edition download with "Demo" checkbox checked on the HTML5 zip so players can play the HTML5 demo for free right in the browser and pay $5.99 to unlock the Desktop Full Edition zips).*
- **Genre:** `Horror` / `Adventure`
- **Tags (max 10):** `horror`, `indonesian`, `exit-8`, `anomaly`, `first-person`, `psychological-horror`, `folklore`, `mystery`, `3d`, `singleplayer`

### Exact itch.io HTML5 Embed Settings
Configure these exact options under **Edit Game → Embed options** for `dist-demo.zip` (`index.html` at root of zip):

| Setting | Exact Value | Why |
| :--- | :--- | :--- |
| **Embed in page** | **Selected** | Zero-friction instant play drives 3–5× higher conversion to Full Edition |
| **Viewport dimensions** | **`1280` × `720`** | Crisp 16:9 desktop framing for 3D Three.js HUD & subtitles |
| **Mobile friendly** | **ON (Checked)** | Enables touch joystick & responsive mobile HUD automatically |
| **Automatically start on page load** | **OFF (Unchecked)** | Required so browsers unlock Web Audio API cleanly on user click ("Run game") |
| **Fullscreen button** | **ON (Checked)** | Essential for first-person Pointer Lock & immersive horror play |
| **Enable scrollbars** | **OFF (Unchecked)** | Prevents accidental page scroll during mouse/touch camera movement |
| **SharedArrayBuffer support** | **OFF (Unchecked)** | Three.js + Web Audio runs cleanly without COOP/COEP headers; keeping it OFF avoids cross-origin itch iframe/embed restrictions |

> **Upload Tip (Butler CLI):**
> ```bash
> # Free Browser Demo (HTML5)
> npm run build:demo
> butler push dist-demo YOUR_ITCH_USER/lembur-terakhir:html5-demo --userversion 89.0.0
>
> # Paid Full Edition Desktop Builds
> npm run package:full:windows
> butler push release/lembur-terakhir-full-win32-x64 YOUR_ITCH_USER/lembur-terakhir:windows-full --userversion 89.0.0
> npm run package:full:mac
> butler push release/lembur-terakhir-full-darwin-arm64 YOUR_ITCH_USER/lembur-terakhir:mac-full --userversion 89.0.0
> ```

### Ready-to-Paste itch.io Page Description

```markdown
## Overtime is mandatory. Survival is optional.

Play the **Free Browser Demo** right above—no download required (loads in seconds!).

**Lembur Terakhir: The Last Overtime** blends *The Exit 8*-style anomaly hunting with rich **Indonesian folklore office horror**. It's past midnight, the office lights are humming, and a colleague's name has vanished from the reception ledger.

---

### Free Web Demo vs. Full Desktop Edition ($5.99)

| Feature | Free Web Demo | Full Desktop Edition ($5.99) |
| :--- | :---: | :---: |
| Play instantly in browser (~1.2 MB) | ✅ | — |
| Offline Windows & macOS Native App (Electron) | — | ✅ |
| Classic Shift Anomaly Mode (100+ anomalies) | Sample Shift | ✅ Full 100+ Pool |
| *Penunggu Jam Nol* 50-Mission Story Campaign | Opening Act | ✅ Complete 50 Missions + Multiple Endings |
| Bus → Terminal → Transit Hotel Journey | — | ✅ Full Continuous Route |
| 27 Interconnected Regions & Bonus Folklore Cases | Preview | ✅ All 27 Regions Unlocked |
| Polaroid Album, Slip Gaji Receipt & Chapter Select | Limited | ✅ Full + Backup Export |
| 100% DMCA-Free Procedural Audio & English / ID | ✅ | ✅ |

---

### Meet the Midnight Watchers (*Tiga Penunggu*)
* **Pocong (Employee Parking):** When its burial shroud pulls tight, snap your camera straight at it to halt its advance—and track its landing spot if it leaps.
* **Kuntilanak (Atrium):** Her head turns before her shoulders and hair follow. Read her movement tells before stepping into the open.
* **Night Guard / Satpam (Night Reception):** Toss a stray bolt to bait him, then watch where his flashlight swings before slipping past.

### Built for Creators & Streamers
* **100% DMCA-Free Audio:** All ambient drones, footsteps, and horror stings are generated procedurally via Web Audio—completely safe for YouTube, Twitch, and TikTok monetization.
* **Directional Audio Captions:** Toggle visual sound cues in Settings for silent play or accessibility.
* **Bilingual (English & Bahasa Indonesia):** Switch languages anytime in the menu.

**Controls:** `WASD` Move · `Mouse` Look · `E / Click` Interact · `C` Polaroid Camera · `M` Region Map · `Esc` Pause · Full Gamepad & Touch Support.

*Looking for Indonesian QRIS payment (Rp 49.000)? Grab it directly via our **Lynk.id** storefront!*
```

---

## 2. Lynk.id (QRIS) Indonesian Product Page Copy — Rp 49.000

### Product Metadata
- **Nama Produk:** `Lembur Terakhir (v89.0.0) — PC Full Edition (Windows & macOS) | Game Horor Kantor Indonesia`
- **Harga:** **`Rp 49.000`** *(Coret harga normal `Rp 55.000` — Promo Direct QRIS)*
- **Tipe Produk:** Digital Download (Direct Link / Google Drive + Cloudflare R2 mirror PDF panduan unduh)
- **Metode Pembayaran Aktif:** **QRIS** (GoPay, OVO, DANA, ShopeePay, BCA Mobile, Livin' Mandiri, BRImo, SeaBank, Jago)

### Ready-to-Paste Deskripsi Produk Lynk.id

```markdown
🏢 **LEMBUR TERAKHIR — PC FULL EDITION (v89.0.0)**
*Game Horor 3D Kantor & Folklor Indonesia · Tanpa Langganan · Main Offline Selamanya!*

Pernah merasa lantai kantor terasa berbeda lewat tengah malam? Di **Lembur Terakhir**, shift lemburmu berubah jadi mimpi buruk penuh anomali, misteri hilangnya nama Laras, dan perjalanan pulang lewat Bus Terakhir hingga Penginapan Transit.

---

### 🔥 Apa Saja yang Kamu Dapat di Full Edition (Rp 49.000)?
✅ **Classic Shift (100+ Anomali):** Nuansa *The Exit 8* versi kantor Indonesia—cek ruang kerja, pantry, resepsionis, hingga parkir karyawan.
✅ **Kampanye Cerita "Penunggu Jam Nol" (50 Misi):** 6 babak penuh, 27 wilayah saling terhubung, keputusan radio bercabang, dan banyak ending.
✅ **Satu Perjalanan Pulang:** Naik Bus Terakhir → turun di Terminal → selidiki penitipan bagasi → buka gang Penginapan Transit.
✅ **3 Penunggu Utama + Puluhan Kasus Folklor:** Hadapi **Pocong**, **Kuntilanak**, dan **Satpam Malam** dengan mekanik counterplay nyata, plus kasus Bengkel Gerabah, Pasar Malam, Pabrik Es, Sanggar Batik, Rumah Susun, dan Bel Penitipan Anak 00.13!
✅ **Kamera Polaroid & Struk Slip Gaji:** Potret bukti horor ke Album Polaroid dan cetak struk **Slip Gaji** satir di akhir shift buat pamer di TikTok/IG Story.
✅ **100% Bebas DMCA & Dwibahasa (ID / EN):** Aman untuk konten YouTube/TikTok Live, ringan di laptop kentang, dan bisa dimainkan **100% OFFLINE** tanpa internet!

---

### ⚡ Cara Unduh & Instal Instan (Setelah Bayar QRIS)
1. Klik **Beli Sekarang** dan scan **QRIS** pakai e-wallet atau m-banking favoritmu.
2. Link unduhan **langsung muncul di layar & dikirim otomatis ke emailmu** dalam hitungan detik.
3. Pilih paket sesuai perangkatmu:
   - **Windows (64-bit):** Unduh `LemburTerakhir-v89-Full-Win64.zip` → Klik kanan *Extract All* → Jalankan `Lembur Terakhir.exe`. *(Jika muncul Windows SmartScreen biru, klik **More info → Run anyway** karena aplikasi indie belum memakai sertifikat EV Microsoft).*
   - **macOS (Apple Silicon M1/M2/M3/M4):** Unduh `LemburTerakhir-v89-Full-macOS-arm64.zip` → Ekstrak → Buka `Lembur Terakhir.app`. *(Jika muncul peringatan Gatekeeper, klik kanan aplikasi → pilih **Open**).*
4. **Gratis Update!** Semua patch minor seri `v89.x` dapat diunduh ulang lewat link yang sama.

🎁 **Mau coba gratis dulu sebelum beli?** Mainkan demo instan langsung di browser tanpa install:
👉 `https://lembur-terakhir.ariepologeek.workers.dev/`

📩 Ada kendala download? Hubungi kami via DM/Email yang tertera di halaman konfirmasi pembelian — dibalas cepat oleh developer langsung!
```

### Margin & Payment Gateway Strategy: Why BI QRIS (0% MDR ≤ Rp 100k) Beats Xendit/Midtrans

For Indonesian indie games priced under **Rp 100.000**, payment gateway fees can quietly eat **8–10%** of your revenue if you choose Virtual Account (VA) or flat-fee gateways.

| Payment Channel | Fee Structure on Rp 49.000 Sale | Fee Deducted | Net Revenue to Dev | Effective Fee % |
| :--- | :--- | :---: | :---: | :---: |
| **BI QRIS (Usaha Mikro, ≤ Rp 100.000)** *(direct merchant / QRIS statis-dinamis)* | **0% MDR** *(Bank Indonesia policy for UMI ≤ Rp 100k)* | **Rp 0** | **Rp 49.000** | **0.0%** |
| **Lynk.id + QRIS** *(convenience platform fee)* | ~0.7%–5% platform/disbursement *(varies by Lynk plan; Pro reduces fee)* | ~Rp 343 – Rp 2.450 | **Rp 46.550 – Rp 48.657** | **0.7% – 5.0%** |
| **Xendit / Midtrans Virtual Account (VA)** | **Rp 4.000 – Rp 4.500 flat + 11% PPN** per transaksi | **Rp 4.440 – Rp 4.995** | Rp 44.005 – Rp 44.560 | **9.1% – 10.2%** |
| **Steam (Indonesia Rp 55.000)** | 30% platform cut (+ bank wire fee) | Rp 16.500 | Rp 38.500 *(before wire)* | **30.0%+** |

**Key Takeaway:**
- Selling at **Rp 49.000 via QRIS** gives Indonesian buyers a **cheaper price than Steam (Rp 55.000)** while netting you **~Rp 46.500–Rp 49.000 per copy**—over **Rp 8.000–10.500 more net profit per sale** than Steam, and **~Rp 4.000+ more per sale** than a Xendit/Midtrans flat VA fee!
- Always keep your Indonesia direct checkout priced **≤ Rp 100.000** (e.g., Rp 49.000 base, Rp 89.000 Complete Bundle) to stay eligible for **Bank Indonesia's 0% MDR Usaha Mikro QRIS bracket** whenever using your own QRIS merchant account.

---

## 3. Trakteer & Saweria Supporter Copy

Use this for your **Trakteer.id** / **Saweria.co** profile linked from the Web Free Demo title screen, credits, and Slip Gaji share card.

### Profile Bio (Short — Ready to Paste)
> Halo! Aku developer indie di balik **Lembur Terakhir** — game horor kantor & folklor Indonesia yang bisa kamu mainkan gratis di browser. Semua dukunganmu dipakai buat biaya server, update kasus baru, dan jatah kopi biar gak ikutan jadi penunggu kantor tengah malam! ☕👻

### Trakteer / Saweria Supporter Tiers

#### Tier 1 — ☕ **Kopi Gula Aren** (`Rp 15.000`)
- **Label Unit / Nama Paket:** `Kopi Gula Aren`
- **Deskripsi:**
  > Biar developer tetap melek nulis skrip anomali dan ngecek suara Pocong jam 2 pagi. Kamu resmi jadi **Rekan Shift Malam**!
- **Benefit:** Nama masuk daftar ucapan terima kasih (Credits "Rekan Shift Malam") + ucapan terima kasih langsung.

#### Tier 2 — 🥟 **Gorengan Mas Dika** (`Rp 35.000`)
- **Label Unit / Nama Paket:** `Gorengan Mas Dika`
- **Deskripsi:**
  > Sepiring bakwan, tahu isi, dan cabai rawit penyelamat nyawa di Pantry Karyawan. Membantu biaya hosting demo web & pengembangan kasus folklor berikutnya!
- **Benefit:** Semua benefit *Kopi Gula Aren* + **Akses Awal (Early Preview Build)** untuk kasus/bab baru sebelum rilis publik + role eksklusif di komunitas.

#### Tier 3 — 💼 **THR Lembur** (`Rp 75.000`)
- **Label Unit / Nama Paket:** `THR Lembur`
- **Deskripsi:**
  > Tunjangan Hari Raya yang selama ini cuma jadi mitos di HRD! Paket dukungan tertinggi untuk mempercepat rilis Steam, Android Google Play, dan ekspansi *Penunggu Jam Nol*.
- **Benefit:** Semua benefit *Gorengan Mas Dika* + **1× Key PC Full Edition (itch.io / Steam saat rilis)** + **Namamu (atau nama PT fiktif pilihanmu) tercatat di Papan Absen / Kredit VIP "Donatur HRD"!**

### Auto-Reply Thank You Message (Saweria / Trakteer Alert)
> **Makasih banyak sudah kirim amunisi lembur!** 🙏☕ Jangan lupa cek buku absen sebelum pulang, dan kalau dengar kain menegang di Parkir Karyawan… cepat menoleh!
