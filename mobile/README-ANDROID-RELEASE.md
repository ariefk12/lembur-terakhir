# Android Google Play Release Guide — *Lembur Terakhir* (`v90.0.0`)

End-to-end engineering and commercial publishing guide for packaging *Lembur Terakhir* (`dist-android`) into a signed Google Play **Android App Bundle (`.aab`)** with **Google Play Billing** and **AppLovin MAX / AdMob Rewarded Mediation**.

---

## 1. Prerequisites

| Tool | Recommended Version | Purpose |
| :--- | :--- | :--- |
| **Node.js** | `20 LTS` or `22 LTS` | Vite build & Capacitor CLI |
| **Java JDK** | `JDK 17` or `JDK 21` (Temurin / Android Studio JBR) | Gradle 8.x & `keytool` signing |
| **Android Studio** | Ladybug / Meerkat+ (SDK API 35 / Android 15 target) | Gradle build, Play API level compliance |
| **Capacitor** | `v6` or `v7` (`@capacitor/core`, `@capacitor/cli`, `@capacitor/android`) | Native WebView wrapper |

> **Google Play Target API Mandate:** New submissions must target **Android 15 (`targetSdkVersion = 35`)** with `minSdkVersion = 24` (Android 7.0+, required for reliable WebGL2 + Web Audio + IndexedDB).

---

## 2. One-Time Capacitor Project Bootstrap

Run from the repository root (`/Users/arifkurniawan/Documents/ChatGPT/lembur terakhir`):

```bash
# 1. Install Capacitor runtime + official plugins
npm install @capacitor/core @capacitor/android @capacitor/splash-screen @capacitor/status-bar
npm install -D @capacitor/cli

# 2. Link/copy Capacitor config to project root (Capacitor CLI reads root capacitor.config.ts)
cp mobile/capacitor.config.ts ./capacitor.config.ts

# 3. Build the Android web bundle (VITE_CHANNEL=android -> dist-android/)
npm run build:android

# 4. Generate the native android/ Gradle project once
npx cap add android
```

### Recommended Android Immersive Fullscreen Activity Settings
In `android/app/src/main/AndroidManifest.xml`, lock or prefer landscape horror framing (or adaptive sensor landscape) and enable hardware acceleration:

```xml
<activity
    android:name=".MainActivity"
    android:exported="true"
    android:screenOrientation="sensorLandscape"
    android:hardwareAccelerated="true"
    android:configChanges="orientation|keyboardHidden|keyboard|screenSize|locale|smallestScreenSize|screenLayout|uiMode">
```

In `MainActivity.kt` (`onCreate`), enable edge-to-edge immersive sticky fullscreen (`WindowInsetsControllerCompat`) so Android navigation/status bars stay hidden during gameplay and never shift the touch joystick.

---

## 3. Daily Build, Sync & Signed `.aab` Release Commands

### A. Sync Web Bundle into Android Project
```bash
# 1. Compile TypeScript + Vite Android build into dist-android/
npm run build:android

# 2. Copy dist-android/ into android/app/src/main/assets/public and sync native plugins
npx cap sync android

# 3. (Optional) Open in Android Studio for emulator/device testing
CAP_DEBUG=1 npx cap sync android && npx cap open android
```

### B. Generate Upload Keystore (One-Time — Back Up Securely!)
Never commit `.jks` or `keystore.properties` to Git. Store the keystore in 2 encrypted backups (e.g., 1Password + encrypted offline drive):

```bash
keytool -genkeypair -v \
  -keystore mobile/lembur-terakhir-upload.jks \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -alias lembur-upload
```

Create `android/keystore.properties` (git-ignored):
```properties
storePassword=YOUR_STRONG_STORE_PASSWORD
keyPassword=YOUR_STRONG_KEY_PASSWORD
keyAlias=lembur-upload
storeFile=../../mobile/lembur-terakhir-upload.jks
```

Configure `signingConfigs.release` in `android/app/build.gradle` to read `keystore.properties` and set:
```gradle
defaultConfig {
    applicationId "id.lemburterakhir.game"
    minSdk 24
    targetSdk 35
    versionCode 90000      // Increment monotonically on every Play upload (e.g. 90001, 90100)
    versionName "90.0.0"
}
```

### C. Build Signed Release `.aab` (Google Play Upload Artifact)
```bash
# Ensure release build (CAP_DEBUG unset -> webContentsDebuggingEnabled: false)
npm run build:android
npx cap sync android

# Compile & sign Android App Bundle
cd android
./gradlew clean bundleRelease
```

The signed upload bundle is generated at:
```text
android/app/build/outputs/bundle/release/app-release.aab
```

Upload `app-release.aab` to **Google Play Console → Testing → Closed Testing** (or **Production**), with **Play App Signing** enabled (Google manages the final distribution key while your `.jks` acts as the upload key).

---

## 4. JS ↔ Native Android WebView Bridge Contract (`window.LemburNativeBridge`)

`src/monetization-sdk.ts` automatically detects `window.LemburNativeBridge` and routes all rewarded ads, interstitial breaks, and Google Play Billing purchases through it.

### Exact TypeScript Contract (Matches `src/monetization-sdk.ts`)
```ts
export interface NativeAndroidBridge {
  /** Show a rewarded video ad. Resolves `true` ONLY when user completes the ad & earns the reward. */
  showRewardedAd(placement: string): Promise<boolean> | boolean;

  /** Show a midgame/transition interstitial ad (already cooldown-guarded at >185s by monetization-sdk.ts). */
  showInterstitialAd?(placement: string): Promise<void> | void;

  /** Launch Google Play Billing purchase flow for one of the 4 SKUs. Resolves `true` after purchase acknowledgement. */
  purchaseSku(sku: string): Promise<boolean> | boolean;

  /** Query Google Play Billing `queryPurchasesAsync(ProductType.INAPP)` and return array of owned SKU IDs. */
  restorePurchases?(): Promise<string[]> | string[];

  /** Synchronous fast-check returning `true` if `lembur_full_unlock` is owned (cached in SharedPreferences). */
  isFullUnlocked?(): boolean;
}
```

### Important Runtime Details from `src/monetization-sdk.ts`
- When `window.LemburNativeBridge` is injected on `window`, `monetization.detectChannel()` returns `'android'`.
- When `purchaseSku('lembur_full_unlock')` resolves `true`, `monetization-sdk.ts` persists `localStorage.setItem('lt_android_full_unlocked_v1', '1')` and `isFullUnlocked()` becomes `true`.
- Once `isFullUnlocked()` is `true` on Android, `canShowRewardedAds()` returns `false`, guaranteeing **zero forced ads** for paying Full Edition users.
- Audio lifecycle: `monetization-sdk.ts` calls `hooks.onMuteAudio()` before invoking `showRewardedAd` / `showInterstitialAd` and `hooks.onUnmuteAudio()` in `finally`. Always resolve/reject your native Promise cleanly on ad close or ad error so game audio resumes reliably.

### Recommended Kotlin ↔ JS Async Bridge Pattern
Android's `@JavascriptInterface` methods are synchronous and cannot return a JS `Promise` directly. Expose a raw Kotlin interface (`window._LemburAndroidNative`) and attach a tiny JS Promise shim inside `WebViewClient.onPageStarted` (or `index.html` head) that creates `window.LemburNativeBridge`:

#### 1. JS Shim (Injected Before Game Scripts Boot)
```js
(function () {
  if (!window._LemburAndroidNative || window.LemburNativeBridge) return;
  const pending = new Map();
  let seq = 0;

  window.__lemburNativeResolve = function (id, value) {
    const entry = pending.get(id);
    if (!entry) return;
    pending.delete(id);
    entry.resolve(value);
  };

  function callAsync(method, arg) {
    return new Promise((resolve) => {
      const id = 'cb_' + (++seq);
      pending.set(id, { resolve });
      try {
        window._LemburAndroidNative[method](id, arg ?? '');
      } catch (e) {
        pending.delete(id);
        resolve(method === 'restorePurchases' ? [] : false);
      }
    });
  }

  window.LemburNativeBridge = {
    showRewardedAd: (placement) => callAsync('showRewardedAd', placement),
    showInterstitialAd: (placement) => callAsync('showInterstitialAd', placement).then(() => undefined),
    purchaseSku: (sku) => callAsync('purchaseSku', sku),
    restorePurchases: () =>
      callAsync('restorePurchases', '').then((json) => (typeof json === 'string' ? JSON.parse(json) : json || [])),
    isFullUnlocked: () => Boolean(window._LemburAndroidNative.isFullUnlocked()),
  };
})();
```

#### 2. Kotlin Bridge Skeleton (`LemburNativeBridge.kt`)
```kotlin
class LemburNativeBridge(
    private val activity: MainActivity,
    private val webView: WebView,
    private val adController: MaxAdController,
    private val billingController: PlayBillingController,
) {
    @JavascriptInterface
    fun isFullUnlocked(): Boolean = billingController.isFullUnlockedCached()

    @JavascriptInterface
    fun showRewardedAd(callbackId: String, placement: String) {
        activity.runOnUiThread {
            adController.showRewarded(placement) { rewarded ->
                resolveJs(callbackId, if (rewarded) "true" else "false")
            }
        }
    }

    @JavascriptInterface
    fun showInterstitialAd(callbackId: String, placement: String) {
        activity.runOnUiThread {
            adController.showInterstitial(placement) {
                resolveJs(callbackId, "true")
            }
        }
    }

    @JavascriptInterface
    fun purchaseSku(callbackId: String, sku: String) {
        activity.runOnUiThread {
            billingController.launchPurchase(activity, sku) { success ->
                resolveJs(callbackId, if (success) "true" else "false")
            }
        }
    }

    @JavascriptInterface
    fun restorePurchases(callbackId: String, unused: String) {
        activity.runOnUiThread {
            billingController.queryOwnedSkus { skus ->
                val json = org.json.JSONArray(skus).toString()
                resolveJs(callbackId, org.json.JSONObject.quote(json))
            }
        }
    }

    private fun resolveJs(callbackId: String, jsLiteral: String) {
        webView.post {
            webView.evaluateJavascript(
                "window.__lemburNativeResolve && window.__lemburNativeResolve('$callbackId', $jsLiteral);",
                null,
            )
        }
    }
}
```
> **Play Billing Rule:** Always call `acknowledgePurchase()` within 3 days (do it immediately upon `Purchase.PurchaseState.PURCHASED`)—otherwise Google Play automatically refunds the player!

---

## 5. Google Play Billing SKU Catalog

Configure these **4 Managed One-Time Products (Non-Consumable)** under **Google Play Console → Monetize → Products → In-app products**:

| Product ID (Exact SKU) | Type | Indonesia Price (IDR) | Global Base Price (USD) | Unlock Entitlement |
| :--- | :--- | :---: | :---: | :--- |
| **`lembur_full_unlock`** | Non-Consumable | **Rp 35.000** | **$3.99** | Full Game Unlock (all 50 missions, 27 regions, Classic Shift 100+ anomalies, Bus/Terminal/Hotel, removes all ads) |
| **`lembur_dlc_vol1`** | Non-Consumable | **Rp 25.000** | **$2.49** | Folklore Case Pack Vol. 1 (Expanded standalone mystery cases) |
| **`lembur_dlc_vol2`** | Non-Consumable | **Rp 25.000** | **$2.49** | Night Shift Expansion Pack Vol. 2 (Extra anomaly pool + story cases) |
| **`lembur_skin_pack`** | Non-Consumable | **Rp 15.000** | **$1.49** | Cosmetic Pack (Polaroid frames, flashlight tints, Slip Gaji stamps) |

> **Why Rp 35.000 on Mobile vs. Rp 49.000–55.000 on PC?** Indonesian Google Play buyers convert sharply better below the **Rp 39.000** psychological ceiling (GoPay / DANA / ShopeePay / Telkomsel carrier billing impulse range), while F2P rewarded ad revenue supplements non-paying players.

---

## 6. Google Play 15% Service Fee Enrollment

By default, Google Play charges a **30%** commission on IAPs. Indie developers making under **$1,000,000 USD/year** qualify for the **15% Service Fee Program**:

- [ ] Go to **Google Play Console → Associated developer accounts** and create your Account Group (even if you only have 1 developer account).
- [ ] Navigate to **Setup → Payments profile / 15% service fee tier** and click **Enroll**.
- [ ] Accept the terms **before** your first paid IAP goes live—the 15% fee applies prospectively from enrollment approval (not retroactively).
- [ ] Complete your Indonesian tax info (**W-8BEN** with 16-digit **NPWP/NIK** in Google Payments Center) so US Play Store sales get the **10% US–Indonesia treaty rate** instead of 30%.

---

## 7. Personal Account 12-Tester / 14-Day Closed Test Checklist

Google Play requires newly created **personal developer accounts** (created after Nov 13, 2023) to pass a closed test before Production access is unlocked:

- [ ] **Recruit 16–20 testers** (never stop at exactly 12—Google requires **at least 12 testers continuously opted-in for 14 consecutive days**, and 2–4 people always drop out or forget to opt in).
  - *Best Indonesian sources:* Indonesian Indie Game Dev Discord / Facebook groups, friends & coworkers, or your TikTok/itch.io demo fans offered a free promo code for `lembur_full_unlock`.
- [ ] Create a **Closed Testing track** (`Testing → Closed testing → Create track`), upload your signed `app-release.aab`, and add tester Gmail addresses (or Google Group).
- [ ] Send testers the **Opt-in URL** (`https://play.google.com/apps/testing/id.lemburterakhir.game`) and verify in Play Console that **≥ 12 testers have actually opted in AND installed the app**.
- [ ] **Maintain genuine engagement for 14 full days:**
  - Ask testers to open the game on 2–3 different days during the 14-day window (avoid day-1-only installs with zero subsequent sessions).
  - Ship **at least 1 real bugfix/polish update** (`versionCode` +1) mid-test based on tester feedback—Google reviewers explicitly check whether you used the closed test to improve the app.
- [ ] **Apply for Production Access (Day 15+):** Answer Google's production readiness questions specifically and concretely (how you recruited testers, 3 real feedback items you fixed—e.g. touch joystick sensitivity, audio ducking on low-end Snapdragon devices, caption sizing—and why the build is ready for public release).

---

## 8. AppLovin MAX / AdMob Rewarded eCPM Mediation Notes (Indonesia vs. Tier-1)

### Expected eCPM Benchmarks (Indicative 2025–2026 Ranges)

| Region | Rewarded Video eCPM (USD) | Interstitial eCPM (USD) | Monetization Priority |
| :--- | :---: | :---: | :--- |
| **Indonesia (`ID`)** | **$1.20 – $3.50** | **$0.50 – $1.50** | High install volume; rely on **opt-in Rewarded + Rp 35k `lembur_full_unlock` IAP** (e-wallet/GoPay) |
| **SEA Mid-Tier (`SG / MY / PH / TH`)** | **$2.50 – $7.50** | **$1.00 – $3.00** | Balanced hybrid Rewarded + IAP |
| **Tier-1 (`US / UK / CA / AU / JP`)** | **$12.00 – $28.00+** | **$6.00 – $14.00** | Massive ad ARPDAU + $3.99 Full Unlock; **Bilingual English (`?lang=en`) directly unlocks Tier-1 fill!** |

### Mediation Stack & Placement Guardrails
1. **Start Simple → Scale to Mediation:**
   - **Launch Phase (< 5,000 DAU):** Start with **Google AdMob** alone (simplest SDK footprint, fastest Indonesian approval, strong Indonesian fill via Google Ads).
   - **Growth Phase (≥ 5,000 DAU or strong Tier-1 traffic):** Switch primary mediation to **AppLovin MAX** mediating **AppLovin + AdMob + Meta Audience Network + Unity Ads + Mintegral** via real-time in-app bidding (+15–35% eCPM lift in Tier-1 & SEA).
2. **High-Converting Horror Rewarded Placements (Non-Intrusive):**
   - `revive_shift`: Second chance after a Pocong / Kuntilanak encounter without losing current shift streak.
   - `hint_compass`: Reveal the direction of the current objective / anomaly clue in *Penunggu Jam Nol*.
   - `extra_polaroid_film`: Refill Polaroid film roll or unlock a bonus archival hint.
   - *Never* gate mandatory story progression behind forced ads—horror tension breaks immediately if a loud ad interrupts mid-stalking!
3. **Interstitial Frequency Caps:**
   - `src/monetization-sdk.ts` enforces a strict **`MIDGAME_COOLDOWN_MS = 185_000` (> 3 minutes)** cooldown.
   - Only trigger `requestCommercialBreak()` on natural scene boundaries (e.g., *after* Slip Gaji summary screen or returning to the main hub)—**never** during active ghost encounters or stealth sequences.
4. **Google Play Compliance:**
   - Declare **Ad ID (`com.google.android.gms.permission.AD_ID`)** accurately in Play Console → App Content → Advertising ID & Data Safety form.
   - Integrate **Google UMP SDK (Consent Management)** for EEA/UK GDPR users before initializing AdMob/MAX.
   - Keep **Content Rating (IARC)** accurate (`12+` / `Teen` horror themes, mild supernatural fear, no gore/gambling) and do **not** target children under 13 (avoids restrictive Google Play Families Ad SDK policies).
