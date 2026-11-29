/**
 * Capacitor 6/7 Configuration — Lembur Terakhir (Android Google Play Release)
 *
 * Wraps the `dist-android` Vite bundle (built with `npm run build:android`)
 * inside a hardware-accelerated, edge-to-edge immersive Android WebView.
 *
 * Note: Install Capacitor dependencies before running `npx cap add android`:
 *   npm install -D @capacitor/cli
 *   npm install @capacitor/core @capacitor/android @capacitor/splash-screen @capacitor/status-bar
 */

/** Minimal structural type compatible with Capacitor 6 & 7 (`@capacitor/cli` CapacitorConfig). */
interface CapacitorAppConfig {
  appId: string;
  appName: string;
  webDir: string;
  backgroundColor?: string;
  server?: {
    androidScheme?: 'https' | 'http';
    hostname?: string;
    cleartext?: boolean;
    allowNavigation?: string[];
  };
  android?: {
    backgroundColor?: string;
    allowMixedContent?: boolean;
    captureInput?: boolean;
    webContentsDebuggingEnabled?: boolean;
    initialFocus?: boolean;
    loggingBehavior?: 'none' | 'debug' | 'production';
    useLegacyBridge?: boolean;
  };
  plugins?: {
    SplashScreen?: {
      launchShowDuration?: number;
      launchAutoHide?: boolean;
      launchFadeOutDuration?: number;
      backgroundColor?: string;
      androidSplashResourceName?: string;
      androidScaleType?:
        | 'CENTER'
        | 'CENTER_CROP'
        | 'CENTER_INSIDE'
        | 'FIT_CENTER'
        | 'FIT_END'
        | 'FIT_START'
        | 'FIT_XY'
        | 'MATRIX';
      showSpinner?: boolean;
      splashFullScreen?: boolean;
      splashImmersive?: boolean;
    };
    StatusBar?: {
      overlaysWebView?: boolean;
      style?: 'DARK' | 'LIGHT' | 'DEFAULT';
      backgroundColor?: string;
    };
  };
}

const runtimeEnv = (
  globalThis as unknown as { process?: { env?: Record<string, string | undefined> } }
).process?.env;
const isDebugBuild = runtimeEnv?.CAP_DEBUG === '1';

const config: CapacitorAppConfig = {
  appId: 'id.lemburterakhir.game',
  appName: 'Lembur Terakhir',
  webDir: '../dist-android',
  backgroundColor: '#07090d',

  server: {
    // Serve local bundle over https://localhost so IndexedDB (Polaroid Album),
    // Web Audio API, and secure storage APIs behave identically to production HTTPS.
    androidScheme: 'https',
    hostname: 'lemburterakhir.local',
    cleartext: false,
  },

  android: {
    // Deep midnight backdrop prevents white flash during WebView cold start.
    backgroundColor: '#07090d',
    allowMixedContent: false,
    // Capture hardware keyboard / Bluetooth gamepad inputs directly in WebView.
    captureInput: true,
    // Strictly disabled in release builds; set CAP_DEBUG=1 for Chrome DevTools inspect.
    webContentsDebuggingEnabled: isDebugBuild,
    initialFocus: true,
    loggingBehavior: isDebugBuild ? 'debug' : 'none',
    useLegacyBridge: false,
  },

  plugins: {
    SplashScreen: {
      launchShowDuration: 1600,
      launchAutoHide: true,
      launchFadeOutDuration: 350,
      backgroundColor: '#07090d',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true,
    },
    StatusBar: {
      overlaysWebView: true,
      style: 'DARK',
      backgroundColor: '#07090d',
    },
  },
};

export default config;
