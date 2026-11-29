/**
 * Centralized commercial, distribution, and viral-funnel configuration.
 * Override any URL at build time via VITE_* environment variables without touching game code.
 */
const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};

export const COMMERCIAL = {
  brandName: 'Lembur Terakhir',
  brandSubtitleEn: 'The Last Overtime',
  publicHost: env.VITE_PUBLIC_HOST || 'lemburterakhir.id',
  publicUrl: env.VITE_PUBLIC_URL || 'https://lemburterakhir.id/',
  lynkBuyUrl: env.VITE_LYNK_BUY_URL || 'https://lynk.id/ariefk12/goxevze1g4xx',
  itchUrl: env.VITE_ITCH_URL || 'https://ariefk12.itch.io/lembur-terakhir-the-last-overtime-demo',
  steamWishlistUrl: env.VITE_STEAM_URL || 'https://store.steampowered.com/search/?term=Lembur+Terakhir',
  trakteerUrl: env.VITE_TRAKTEER_URL || 'https://trakteer.id/lemburterakhir',
  androidUrl: env.VITE_ANDROID_URL || 'https://play.google.com/store/search?q=Lembur+Terakhir&c=apps',
  discordUrl: env.VITE_DISCORD_URL || 'https://discord.gg/lemburterakhir',
  priceIdrLabel: env.VITE_PRICE_IDR || 'Rp 49.000',
  priceUsdLabel: env.VITE_PRICE_USD || 'US$5.99',
  feedbackEndpoint: env.VITE_FEEDBACK_ENDPOINT || '/api/feedback',
  eventsEndpoint: env.VITE_EVENTS_ENDPOINT || '/api/events',
  dailyLeaderboardEndpoint: env.VITE_DAILY_ENDPOINT || '/api/daily-leaderboard',
} as const;

export const ALLOWED_STORE_HOSTS = [
  'lemburterakhir.id',
  'www.lemburterakhir.id',
  'lynk.id',
  'itch.io',
  'ariefk12.itch.io',
  'lemburterakhir.itch.io',
  'store.steampowered.com',
  'trakteer.id',
  'saweria.co',
  'play.google.com',
  'discord.gg',
  'discord.com',
] as const;

export function getPublicShareBase(): string {
  if (typeof window !== 'undefined' && /^https?:$/.test(window.location.protocol)) {
    const host = window.location.hostname;
    if (host && host !== '127.0.0.1' && host !== 'localhost') {
      return `${window.location.origin}${window.location.pathname}`;
    }
  }
  return COMMERCIAL.publicUrl;
}

/**
 * Privacy-first funnel telemetry (no PII, never blocks gameplay, silent no-op offline/Electron).
 */
export function trackCommercialEvent(
  event: string,
  props: Record<string, string | number | boolean | null | undefined> = {},
): void {
  if (typeof window === 'undefined' || !/^https?:$/.test(window.location.protocol)) return;
  try {
    const payload = JSON.stringify({
      event,
      ts: Date.now(),
      path: window.location.pathname,
      props,
    });
    if (navigator.sendBeacon) {
      navigator.sendBeacon(COMMERCIAL.eventsEndpoint, new Blob([payload], { type: 'application/json' }));
    } else {
      void fetch(COMMERCIAL.eventsEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // Telemetry must never interrupt gameplay.
  }
}

export async function submitPlaytestFeedback(report: unknown): Promise<boolean> {
  if (typeof window === 'undefined' || !/^https?:$/.test(window.location.protocol)) return false;
  try {
    const res = await fetch(COMMERCIAL.feedbackEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(report),
    });
    return res.ok;
  } catch {
    return false;
  }
}
