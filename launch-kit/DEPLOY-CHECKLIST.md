# 15-Minute Go-Live Runbook — *Lembur Terakhir* (`v89.0.0`)

Zero-fluff launch checklist. Run all commands from the project root:

```bash
cd "/Users/arifkurniawan/Documents/ChatGPT/lembur terakhir"
```

---

## Step 1 — Update Store URLs in `src/commercial-config.ts` *(~1 min)*

Open `src/commercial-config.ts` and replace placeholder defaults (or pass `VITE_*` env vars at build time):

| Key in `COMMERCIAL` | Env Override | Set To |
| :--- | :--- | :--- |
| `publicHost` / `publicUrl` | `VITE_PUBLIC_HOST`, `VITE_PUBLIC_URL` | Live domain (e.g. `lemburterakhir.id` / `https://lemburterakhir.id/`) |
| `lynkBuyUrl` | `VITE_LYNK_BUY_URL` | Published Lynk.id Rp 49.000 product URL |
| `itchUrl` | `VITE_ITCH_URL` | Published itch.io project URL |
| `steamWishlistUrl` | `VITE_STEAM_URL` | Exact Steam App ID URL (`https://store.steampowered.com/app/<APP_ID>/`) |
| `trakteerUrl` | `VITE_TRAKTEER_URL` | Active Trakteer / Saweria tip URL |
| `androidUrl` | `VITE_ANDROID_URL` | Google Play listing / Closed Test opt-in URL |
| `discordUrl` | `VITE_DISCORD_URL` | Permanent Discord invite URL |

- [ ] Verify any new custom domain is also listed in `ALLOWED_STORE_HOSTS` inside `src/commercial-config.ts`.
- [ ] Rebuild all commercial bundles after changing URLs:
  ```bash
  npm run build:commercial
  ```

---

## Step 2 — Deploy Demo-Only Cloudflare Worker + Bind `LEMBUR_KV` *(~2 min)*

1. **Authenticate Wrangler (one-time):**
   ```bash
   npx wrangler login
   ```
2. **Create KV namespace for Daily Leaderboard, Feedback & Funnel Events:**
   ```bash
   npx wrangler kv namespace create LEMBUR_KV
   ```
3. **Bind KV in `release/wrangler.toml`:**
   Uncomment the `[[kv_namespaces]]` block and paste the returned namespace `id`:
   ```toml
   [[kv_namespaces]]
   binding = "LEMBUR_KV"
   id = "PASTE_YOUR_KV_NAMESPACE_ID_HERE"
   ```
   *(Optional: uncomment `routes` once `lemburterakhir.id` DNS is active in Cloudflare.)*
4. **Package Demo-Only Worker & deploy:**
   ```bash
   npm run package:worker && npx wrangler deploy -c release/wrangler.toml
   ```
- [ ] Smoke-test live URL: open demo in incognito, verify `?lang=en` switches cleanly, and check `GET /api/daily-leaderboard` returns `200 OK`.

---

## Step 3 — Upload Free Web Demo to itch.io *(~2 min)*

1. **Rebuild zip (only if Step 1 changed URLs):**
   ```bash
   npm run package:itch
   ```
2. **Create / edit project at `https://itch.io/game/new`:**
   - **HTML5 Demo ZIP:** `release/lembur-terakhir-itch-demo-v89.0.0.zip` *(check **This file will be played in the browser**)*
   - **Cover Image:** `launch-kit/itch-cover-630x500.png` *(630×500)*
   - **Store Copy & Tags:** Paste directly from `launch-kit/ITCH-AND-LYNK-COPY.md` (Section 1).
3. **Exact Embed Options:**
   - Viewport: **`1280` × `720`**
   - Mobile friendly: **ON** · Fullscreen button: **ON**
   - Automatically start on page load: **OFF** · Scrollbars: **OFF** · SharedArrayBuffer: **OFF**
- [ ] Click **Save & View Page** and verify Web Audio unlocks cleanly after clicking **Run game**.

---

## Step 4 — Create Rp 49.000 QRIS PC Product on Lynk.id *(~3 min)*

1. **Package Full Edition PC builds (Windows + macOS):**
   ```bash
   npm run package:full:windows
   npm run package:full:mac
   ```
   Outputs are created in:
   - `desktop-builds/LemburTerakhir-win32-x64/`
   - `desktop-builds/LemburTerakhir-darwin-arm64/`
2. **Zip both desktop builds for delivery:**
   ```bash
   (cd desktop-builds && zip -rq ../release/lembur-terakhir-full-windows-v89.0.0.zip LemburTerakhir-win32-x64)
   (cd desktop-builds && zip -rq ../release/lembur-terakhir-full-mac-v89.0.0.zip LemburTerakhir-darwin-arm64)
   ```
3. **Publish on Lynk.id (`https://lynk.id/`):**
   - **Product Type:** Digital Product (File Download / External Link to hosted ZIPs).
   - **Price:** **`Rp 49.000`** (enable **QRIS**, GoPay, DANA, OVO, Virtual Account).
   - **Thumbnail:** `launch-kit/itch-cover-630x500.png` (or `launch-kit/steam-main-capsule-616x353.jpg`).
   - **Title & Sales Copy:** Paste from `launch-kit/ITCH-AND-LYNK-COPY.md` (Lynk.id section).
   - *(Optional)* Also attach the same two paid Full Edition ZIPs to your itch.io page at **$5.99 USD**.
- [ ] Run a test QRIS checkout (or preview link) and paste the final Lynk.id URL back into `src/commercial-config.ts`.

---

## Step 5 — Submit Portal Arcade Build to CrazyGames & Poki *(~2 min)*

1. **Rebuild portal archive (only if Step 1 changed URLs):**
   ```bash
   npm run package:portal
   ```
2. **Upload artifact:** `release/lembur-terakhir-portal-arcade-v89.0.0.zip` *(built with `VITE_CHANNEL=portal`, `index.html` at root, no external store-link leaks)*.
3. **Submission Portals:**
   - **CrazyGames Developer Portal:** `https://developer.crazygames.com/` → New Game → Upload `release/lembur-terakhir-portal-arcade-v89.0.0.zip` → test in CrazyGames QA tool (verify ad mute/unmute & pause hooks).
   - **Poki for Developers:** `https://developers.poki.com/` → Submit Game → attach playable build link / `release/lembur-terakhir-portal-arcade-v89.0.0.zip` + 15-second gameplay clip.
- [ ] Use `launch-kit/steam-main-capsule-616x353.jpg` or `launch-kit/itch-cover-630x500.png` for portal thumbnails.

---

## Step 6 — Open Steam "Coming Soon" + Next Fest Demo *(~3 min)*

1. **Store Presence (`Steamworks → Store Presence → Edit Store Page`):**
   - Paste English & Bahasa Indonesia **Short Description**, **About This Game (BBCode)**, **20 Tags**, and **Pricing ($6.99 / Rp 55.000)** from `launch-kit/STEAM-STORE-COPY.md`.
2. **Upload Steamworks Graphical Assets (all ready in `launch-kit/`):**
   | Steamworks Slot | Exact Dimensions | Ready File |
   | :--- | :---: | :--- |
   | Header Capsule | `460×215` | `launch-kit/steam-header-460x215.jpg` |
   | Main Capsule | `616×353` | `launch-kit/steam-main-capsule-616x353.jpg` |
   | Small Capsule | `231×87` | `launch-kit/steam-small-capsule-231x87.jpg` |
   | Vertical Capsule | `374×448` | `launch-kit/steam-vertical-capsule-374x448.jpg` |
   | Library Hero | `1920×620` | `launch-kit/steam-library-hero-1920x620.jpg` |
3. **Package Steam Demo Depot (for Next Fest / Public Demo AppID):**
   ```bash
   npm run package:demo:windows
   npm run package:demo:mac
   ```
   Upload `desktop-builds/LemburTerakhirDemo-win32-x64` (Windows depot) and `desktop-builds/LemburTerakhirDemo-darwin-arm64` (macOS depot) via SteamPipe (`steamcmd`), then set the separate Demo Store Page live for Next Fest eligibility.
- [ ] Submit Store Page for Valve review (allow 3–5 business days) → once approved, publish **"Coming Soon"** and copy the final AppID URL into `src/commercial-config.ts`.

---

## Step 7 — Wrap Signed Android `.aab` for Google Play *(~2 min setup / follow guide)*

Follow the full native bridge, billing SKUs, and mediation instructions in `mobile/README-ANDROID-RELEASE.md`. Fast-path release commands:

```bash
# One-time Capacitor bootstrap (skip if android/ already exists)
npm install @capacitor/core @capacitor/android @capacitor/splash-screen @capacitor/status-bar
npm install -D @capacitor/cli
cp mobile/capacitor.config.ts ./capacitor.config.ts
npm run build:android
npx cap add android

# Build & sign release Android App Bundle (.aab)
npm run build:android
npx cap sync android
(cd android && ./gradlew clean bundleRelease)
```

- **Upload Artifact:** `android/app/build/outputs/bundle/release/app-release.aab`
- [ ] Configure the 4 Play Billing SKUs (`lembur_full_unlock` Rp 35.000 / $3.99, `lembur_dlc_vol1`, `lembur_dlc_vol2`, `lembur_skin_pack`) and enroll in the **15% Google Play Service Fee** tier before launch.
- [ ] If using a personal developer account, start the **Closed Testing track** with **16–20 testers** (ensures ≥ 12 stay opted-in for 14 consecutive days) before applying for Production.

---

## Post-Deploy (Minute 15+) — Trigger Creator Seeding Immediately

- [ ] Double-click `launch-kit/creator-link-generator.html` in your browser.
- [ ] Generate custom `?pt=&boss=&seed=` URLs + ready-to-paste DMs using the 1-click presets (**Windah Basudara**, **MiawAug**, **Kreator TikTok Horor ID**, **Global Indie Horror YouTuber**).
- [ ] Send outreach **Tue–Thu 10:00–14:00 WIB** (ID) or **10:00–13:00 EST** (Global) with `launch-kit/CREATOR-OUTREACH-KIT.md`.
