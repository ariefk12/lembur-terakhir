/**
 * Unified monetization, portal lifecycle, and native Android bridge adapter.
 * - Direct / Steam / Paid PC: strictly ZERO ads, external links allowed.
 * - Web Portals (CrazyGames SDK v3 / Poki SDK): Rewarded + cooled-down midgame ads, external links suppressed for QA compliance.
 * - Android F2P Hybrid (Capacitor + window.LemburNativeBridge): Rewarded Ads (AppLovin MAX / AdMob) + Google Play Billing IAP.
 */
import { trackCommercialEvent } from './commercial-config';

export type DistributionChannel = 'direct' | 'crazygames' | 'poki' | 'portal' | 'android';

export interface NativeAndroidBridge {
  showRewardedAd(placement: string): Promise<boolean> | boolean;
  showInterstitialAd?(placement: string): Promise<void> | void;
  purchaseSku(sku: string): Promise<boolean> | boolean;
  restorePurchases?(): Promise<string[]> | string[];
  isFullUnlocked?(): boolean;
}

interface CrazyGamesSDK {
  init?: () => Promise<void>;
  game?: {
    gameplayStart?: () => void;
    gameplayStop?: () => void;
    happytime?: () => void;
  };
  ad?: {
    requestAd?: (
      type: 'midgame' | 'rewarded',
      callbacks?: {
        adStarted?: () => void;
        adFinished?: () => void;
        adError?: (error: unknown) => void;
      },
    ) => void;
  };
}

interface PokiSDKGlobal {
  init?: () => Promise<void>;
  gameLoadingFinished?: () => void;
  gameplayStart?: () => void;
  gameplayStop?: () => void;
  commercialBreak?: (onStart?: () => void) => Promise<void>;
  rewardedBreak?: (onStart?: () => void) => Promise<boolean>;
}

declare global {
  interface Window {
    CrazyGames?: { SDK?: CrazyGamesSDK };
    PokiSDK?: PokiSDKGlobal;
    LemburNativeBridge?: NativeAndroidBridge;
  }
}

const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
const BUILD_CHANNEL = (env.VITE_CHANNEL || 'direct').toLowerCase();
const UNLOCK_STORAGE_KEY = 'lt_android_full_unlocked_v1';
const MIDGAME_COOLDOWN_MS = 185_000; // Strictly > 3 minutes for CrazyGames / Poki QA compliance

export interface AdAudioHooks {
  onMuteAudio?: () => void;
  onUnmuteAudio?: () => void;
}

class MonetizationManager {
  private initialized = false;
  private gameplayActive = false;
  private lastCommercialAt = 0;

  detectChannel(): DistributionChannel {
    if (typeof window !== 'undefined') {
      if (window.CrazyGames?.SDK) return 'crazygames';
      if (window.PokiSDK) return 'poki';
      if (window.LemburNativeBridge) return 'android';
    }
    if (BUILD_CHANNEL === 'portal') return 'portal';
    if (BUILD_CHANNEL === 'android') return 'android';
    return 'direct';
  }

  isPortalArcadeBuild(): boolean {
    const ch = this.detectChannel();
    return ch === 'crazygames' || ch === 'poki' || ch === 'portal';
  }

  isExternalLinksAllowed(): boolean {
    return !this.isPortalArcadeBuild();
  }

  isFullUnlocked(): boolean {
    const ch = this.detectChannel();
    if (ch === 'direct') return true;
    if (typeof window !== 'undefined' && window.LemburNativeBridge?.isFullUnlocked) {
      try {
        if (window.LemburNativeBridge.isFullUnlocked()) return true;
      } catch {
        // ignore bridge error
      }
    }
    try {
      return localStorage.getItem(UNLOCK_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  }

  canShowRewardedAds(): boolean {
    const ch = this.detectChannel();
    if (ch === 'direct') return false;
    if (ch === 'android' && this.isFullUnlocked()) return false;
    return ch === 'crazygames' || ch === 'poki' || ch === 'portal' || ch === 'android';
  }

  async init(): Promise<void> {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;
    const ch = this.detectChannel();
    try {
      if (ch === 'crazygames') {
        await window.CrazyGames?.SDK?.init?.();
      } else if (ch === 'poki') {
        await window.PokiSDK?.init?.();
        window.PokiSDK?.gameLoadingFinished?.();
      }
    } catch {
      // Never block game boot on ad-blocker or SDK failure.
    }
  }

  gameplayStart(): void {
    if (this.gameplayActive || typeof window === 'undefined') return;
    this.gameplayActive = true;
    const ch = this.detectChannel();
    try {
      if (ch === 'crazygames') window.CrazyGames?.SDK?.game?.gameplayStart?.();
      else if (ch === 'poki') window.PokiSDK?.gameplayStart?.();
    } catch {
      // silent
    }
  }

  gameplayStop(): void {
    if (!this.gameplayActive || typeof window === 'undefined') return;
    this.gameplayActive = false;
    const ch = this.detectChannel();
    try {
      if (ch === 'crazygames') window.CrazyGames?.SDK?.game?.gameplayStop?.();
      else if (ch === 'poki') window.PokiSDK?.gameplayStop?.();
    } catch {
      // silent
    }
  }

  happytime(): void {
    if (typeof window === 'undefined') return;
    try {
      if (this.detectChannel() === 'crazygames') window.CrazyGames?.SDK?.game?.happytime?.();
    } catch {
      // silent
    }
  }

  async requestRewardedAd(placement: string, hooks: AdAudioHooks = {}): Promise<boolean> {
    if (!this.canShowRewardedAds()) return false;
    const ch = this.detectChannel();
    trackCommercialEvent('rewarded_ad_request', { channel: ch, placement });

    this.gameplayStop();
    hooks.onMuteAudio?.();
    try {
      if (ch === 'crazygames' && window.CrazyGames?.SDK?.ad?.requestAd) {
        const rewarded = await new Promise<boolean>((resolve) => {
          window.CrazyGames!.SDK!.ad!.requestAd!('rewarded', {
            adStarted: () => hooks.onMuteAudio?.(),
            adFinished: () => resolve(true),
            adError: () => resolve(false),
          });
        });
        trackCommercialEvent('rewarded_ad_result', { channel: ch, placement, rewarded });
        return rewarded;
      }
      if (ch === 'poki' && window.PokiSDK?.rewardedBreak) {
        const rewarded = Boolean(await window.PokiSDK.rewardedBreak(() => hooks.onMuteAudio?.()));
        trackCommercialEvent('rewarded_ad_result', { channel: ch, placement, rewarded });
        return rewarded;
      }
      if (ch === 'android' && window.LemburNativeBridge?.showRewardedAd) {
        const rewarded = Boolean(await window.LemburNativeBridge.showRewardedAd(placement));
        trackCommercialEvent('rewarded_ad_result', { channel: ch, placement, rewarded });
        return rewarded;
      }
      // Portal QA preview mode (no live ad network injected yet) -> grant safely only when explicitly built as portal preview.
      return false;
    } catch {
      return false;
    } finally {
      hooks.onUnmuteAudio?.();
    }
  }

  async requestCommercialBreak(placement: string, hooks: AdAudioHooks = {}): Promise<void> {
    if (!this.canShowRewardedAds()) return;
    const now = Date.now();
    if (now - this.lastCommercialAt < MIDGAME_COOLDOWN_MS) return;
    this.lastCommercialAt = now;
    const ch = this.detectChannel();

    this.gameplayStop();
    hooks.onMuteAudio?.();
    try {
      if (ch === 'crazygames' && window.CrazyGames?.SDK?.ad?.requestAd) {
        await new Promise<void>((resolve) => {
          window.CrazyGames!.SDK!.ad!.requestAd!('midgame', {
            adStarted: () => hooks.onMuteAudio?.(),
            adFinished: () => resolve(),
            adError: () => resolve(),
          });
        });
      } else if (ch === 'poki' && window.PokiSDK?.commercialBreak) {
        await window.PokiSDK.commercialBreak(() => hooks.onMuteAudio?.());
      } else if (ch === 'android' && window.LemburNativeBridge?.showInterstitialAd) {
        await window.LemburNativeBridge.showInterstitialAd(placement);
      }
    } catch {
      // Never block gameplay on ad failure.
    } finally {
      hooks.onUnmuteAudio?.();
    }
  }

  async purchaseSku(sku: 'lembur_full_unlock' | 'lembur_dlc_vol1' | 'lembur_dlc_vol2' | 'lembur_skin_pack'): Promise<boolean> {
    if (typeof window === 'undefined' || !window.LemburNativeBridge?.purchaseSku) return false;
    trackCommercialEvent('iap_purchase_start', { sku });
    try {
      const ok = Boolean(await window.LemburNativeBridge.purchaseSku(sku));
      if (ok && sku === 'lembur_full_unlock') {
        try { localStorage.setItem(UNLOCK_STORAGE_KEY, '1'); } catch {}
      }
      trackCommercialEvent('iap_purchase_result', { sku, ok });
      return ok;
    } catch {
      return false;
    }
  }
}

export const monetization = new MonetizationManager();
