/**
 * Unified monetization, portal lifecycle, and native Android bridge adapter.
 * - Direct / Steam / Paid PC: strictly ZERO ads, external links allowed.
 * - CrazyGames SDK v3 / Poki SDK / Yandex Games & Playhop / GameDistribution:
 *   Rewarded + cooled-down midgame ads, external links suppressed for portal QA compliance.
 * - Android F2P Hybrid (Capacitor + window.LemburNativeBridge): Rewarded Ads + Google Play Billing IAP.
 */
import { trackCommercialEvent } from './commercial-config';

export type DistributionChannel = 'direct' | 'crazygames' | 'poki' | 'yandex' | 'gamedistribution' | 'portal' | 'android';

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

interface YandexSDKInstance {
  features?: {
    LoadingAPI?: { ready?: () => void };
    GameplayAPI?: { start?: () => void; stop?: () => void };
  };
  adv?: {
    showFullscreenAdv?: (opts: { callbacks?: { onOpen?: () => void; onClose?: () => void; onError?: () => void } }) => void;
    showRewardedVideo?: (opts: {
      callbacks?: { onOpen?: () => void; onRewarded?: () => void; onClose?: () => void; onError?: () => void };
    }) => void;
  };
}

interface GameDistributionSDK {
  showAd?: (type?: 'rewarded' | 'interstitial') => Promise<void>;
}

declare global {
  interface Window {
    CrazyGames?: { SDK?: CrazyGamesSDK };
    PokiSDK?: PokiSDKGlobal;
    YaGames?: { init: () => Promise<YandexSDKInstance> };
    gdsdk?: GameDistributionSDK;
    LemburNativeBridge?: NativeAndroidBridge;
  }
}

const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
const BUILD_CHANNEL = (env.VITE_CHANNEL || 'direct').toLowerCase();
const UNLOCK_STORAGE_KEY = 'lt_android_full_unlocked_v1';
const MIDGAME_COOLDOWN_MS = 185_000; // Strictly > 3 minutes for CrazyGames / Poki / Yandex QA compliance

export interface AdAudioHooks {
  onMuteAudio?: () => void;
  onUnmuteAudio?: () => void;
}

class MonetizationManager {
  private initialized = false;
  private gameplayActive = false;
  private lastCommercialAt = 0;
  private yandexSdk: YandexSDKInstance | null = null;

  detectChannel(): DistributionChannel {
    if (typeof window !== 'undefined') {
      if (window.CrazyGames?.SDK) return 'crazygames';
      if (window.YaGames) return 'yandex';
      if (window.PokiSDK) return 'poki';
      if (window.gdsdk) return 'gamedistribution';
      if (window.LemburNativeBridge) return 'android';
    }
    if (BUILD_CHANNEL === 'yandex') return 'yandex';
    if (BUILD_CHANNEL === 'portal') return 'portal';
    if (BUILD_CHANNEL === 'android') return 'android';
    return 'direct';
  }

  isPortalArcadeBuild(): boolean {
    const ch = this.detectChannel();
    return ch === 'crazygames' || ch === 'poki' || ch === 'yandex' || ch === 'gamedistribution' || ch === 'portal';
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
    return ['crazygames', 'poki', 'yandex', 'gamedistribution', 'portal', 'android'].includes(ch);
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
      } else if (ch === 'yandex' && window.YaGames?.init) {
        this.yandexSdk = await window.YaGames.init();
        this.yandexSdk.features?.LoadingAPI?.ready?.();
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
      else if (ch === 'yandex') this.yandexSdk?.features?.GameplayAPI?.start?.();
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
      else if (ch === 'yandex') this.yandexSdk?.features?.GameplayAPI?.stop?.();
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
      if (ch === 'yandex' && this.yandexSdk?.adv?.showRewardedVideo) {
        const rewarded = await new Promise<boolean>((resolve) => {
          let earned = false;
          this.yandexSdk!.adv!.showRewardedVideo!({
            callbacks: {
              onOpen: () => hooks.onMuteAudio?.(),
              onRewarded: () => { earned = true; },
              onClose: () => resolve(earned),
              onError: () => resolve(false),
            },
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
      if (ch === 'gamedistribution' && window.gdsdk?.showAd) {
        await window.gdsdk.showAd('rewarded');
        trackCommercialEvent('rewarded_ad_result', { channel: ch, placement, rewarded: true });
        return true;
      }
      if (ch === 'android' && window.LemburNativeBridge?.showRewardedAd) {
        const rewarded = Boolean(await window.LemburNativeBridge.showRewardedAd(placement));
        trackCommercialEvent('rewarded_ad_result', { channel: ch, placement, rewarded });
        return rewarded;
      }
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
      } else if (ch === 'yandex' && this.yandexSdk?.adv?.showFullscreenAdv) {
        await new Promise<void>((resolve) => {
          this.yandexSdk!.adv!.showFullscreenAdv!({
            callbacks: {
              onOpen: () => hooks.onMuteAudio?.(),
              onClose: () => resolve(),
              onError: () => resolve(),
            },
          });
        });
      } else if (ch === 'poki' && window.PokiSDK?.commercialBreak) {
        await window.PokiSDK.commercialBreak(() => hooks.onMuteAudio?.());
      } else if (ch === 'gamedistribution' && window.gdsdk?.showAd) {
        await window.gdsdk.showAd('interstitial');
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
