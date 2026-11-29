import {line as exhibitLine} from './exhibit-script';
import {line as trainingLine} from './training-script';
import {SIDE_CHAPTERS,sideChapters,type SideChapter} from './side-chapters';
import {useDisplayedNames} from './classic-names';
import {language,languagePicker,displayLocale,displayText,text} from './language';
import { type StoryProgress } from './story-missions';
import {manualDialog} from './dialog-pages';
import { DIFFICULTIES } from './episode';
import { gameStorage } from './game-storage';
import { IS_DEMO, HAUNTED_OPENING, EPISODE_DEFAULT, DEMO_BUILD, DEMO_DECISIONS, gameRoute, type DemoOutcome } from './demo-config';
import { createDemoEndScreen } from './demo-ui';
import { COMMERCIAL, getPublicShareBase, trackCommercialEvent } from './commercial-config';
import { fetchDailyLeaderboard, renderDailyLeaderboardHtml } from './daily-leaderboard';
import { buildDailyEmojiShareText, drawQrCode, renderPolaroidShareBlob } from './share-cards';
import { FLASHLIGHT_SKINS, equipFlashlightSkin, loadRetentionMeta, saveRetentionMeta, type FlashlightSkinId } from './cosmetics';
import { isAndroidF2P, openAndroidStoreModal } from './android-store-ui';
import { monetization } from './monetization-sdk';
import { POWER_SECTORS } from './power';
import { NoticeQueue, type ReadingMode, type ShiftMessage } from './shift-messages';
import { SessionClock } from './session-ui';
import {
  ACHIEVEMENTS_LIST,
  AchievementDef,
  AnomalyDef,
  CapturedPhoto,
  CustomConfig,
  ENDINGS_LIST,
  EndingDef,
  EndingType,
  FlashlightMode,
  GameMode,
  GameState,
  GraphicsQuality,
  Interactable,
  KOPERASI_PERKS,
  PerkId,
  PlayerProfile,
  RADIO_STATIONS,
  RunRecord,
  getDailyChallengeSeed,
  getTodayWibDateStr,
} from './types';
import { CREW_MEMBERS, type CrewId } from './crew';
import { SECURITY_CONSOLE } from './security';
import { NIGHTWATCH_INTERCOM } from './nightwatch';
import './home.css';
import { CRISIS_STATIONS } from './crisis';
import { CASE_FILES, InvestigationState } from './investigation';
import { localFloorMap } from './local-map';
import {
  createSeededRng,
  selectLaptopScenarioSet,
  type MeetingCallOption,
} from './laptop-scenarios';
import { selectBossShowdown } from './boss-scenarios';

export interface UICallbacks {
  onPinReading?(text:string,sender?:string):boolean;
  onReadMessage?(message: ShiftMessage): void;
  isReadingInterrupted?(): boolean;
  onStartGame: (config: CustomConfig, entrance?:SideChapter) => void;
  onRestartGame: () => void;
  onCompleteMinigame: (success: boolean) => void;
  onTriggerInteract: () => void;
  onToggleFlashlight: () => void;
  onToggleUvLight?: () => void;
  onMobileMove?: (dx: number, dy: number) => void;
  onMobileLook?: (dx: number, dy: number) => void;
  onTakePhoto?: () => void;
  onToggleSprint?: (sprinting?: boolean) => void;
  onToggleMute?: () => boolean;
  onChangeSensitivity?: (sens: number) => void;
  onChangeGraphicsQuality?: (q: GraphicsQuality) => void;
  // v3.0 callbacks
  onSwitchRadio?: () => { index: number; name: string } | void;
  onGetProfile?: () => PlayerProfile;
  onBuyPerk?: (perkId: PerkId) => { ok: boolean; message: string; profile: PlayerProfile };
  onTogglePerk?: (perkId: PerkId) => { ok: boolean; profile: PlayerProfile };
  onClaimEmergencyLoan?: () => { ok: boolean; message: string; profile: PlayerProfile };
  onGetInitialConfig?: () => CustomConfig;
  // v5.0 callbacks
  onQuickTurn180?: () => void;
  onOpenJournal?: () => void;
  onOverlayToggle?: (open: boolean) => void;
}

const STORAGE_CONFIG_KEY = 'lembur_terakhir_custom_config_v2';
const STORAGE_PROFILE_FALLBACK_KEY = 'lembur_terakhir_player_profile_v3';
type CameraSaveStatus = 'pending' | 'saved' | 'failed';

const DEFAULT_CONFIG: CustomConfig = {
  companyName: 'PT Mencari Cinta Sejati Tbk',
  bossName: 'Pak Bambang (Head of Urgent)',
  playerName: 'Agus (Staff Korban Revisi)',
  gameMode: 'normal',
  lookSensitivity: 1.0,
  audioMuted: false,
  challengeSeed: '',
  radioStation: 1,
  activePerks: [],
  graphicsQuality: 'medium',
};

export class GameUI {
  private hudInputLifetime: AbortController | null = null;
  private crewPositions: Partial<Record<CrewId,{x:number;z:number}>> = {};
  public setCrewPositions(positions: Partial<Record<CrewId,{x:number;z:number}>>): void { this.crewPositions = positions; }
  private sessionClock = new SessionClock();
  private laptopSession = 0;
  public setSessionPaused(paused: boolean): void { this.sessionClock.setPaused(paused); }
  private callbacks: UICallbacks;
  private anomaliesList: AnomalyDef[];
  private root: HTMLElement;

  private currentConfig: CustomConfig = { ...DEFAULT_CONFIG };
  private readHomeConfig?:()=>CustomConfig;
  private activeChallengeSeed = '';
  private currentProfile: PlayerProfile = {
    walletRp: 0,
    careerTitle: 'Anak Magang',
    careerLevel: 1,
    totalWins: 0,
    totalFloorsCleared: 0,
    unlockedBadges: [],
    achievements: [],
    ownedPerks: [],
    activePerks: [],
    emergencyLoanClaimed: false,
    topRuns: [],
    unlockedEndings: [],
  };
  private touchControlsVisible = false;
  private checklistCollapsed = false;
  private minimapCollapsed = false;
  private minimapUserToggled = false;
  private activeOverlayCleanup: (() => void) | null = null;
  private isFlashlightOn = true;
  private flashlightMode: FlashlightMode = 'normal';
  private isSprinting = false;
  private sidakActive = false;
  private joyAutoSprinting = false;
  private laptopAttemptCount = 0;
  private hudDrawerOpen = false;
  private cameraModeReady = false;
  private cameraModeReadyOverride: boolean | null = null;
  private isAudioMuted = false;
  private lookSensitivity = 1.0;
  private graphicsQuality: GraphicsQuality = 'medium';

  private readingAnchor:{text:string;word:number}|null=null;
  private disposeDialogPages?:()=>void;
  private notices = new NoticeQueue(this.sessionClock, (text, manual, sender) => this.renderNotice(text, manual, sender),
    () => this.callbacks.isReadingInterrupted?.() ?? false);
  public setReadingMode(mode: ReadingMode): void { this.notices.setMode(mode); }
  public clearNotices(): void {
    this.readingAnchor = null;
    this.clearCameraFeedback();
    this.notices.clear();
  }
  private jumpscareTimeout: number | null = null;
  private cameraFlashTimeout: number | null = null;
  private cameraFeedbackRevision = 0;
  private transitionTimeout: number | null = null;
  private laptopTimerInterval: number | null = null;
  private bossTimerInterval: number | null = null;
  private bossAdvanceTimeout: number | null = null;
  private achToastTimeout: number | null = null;
  private achToastQueue: AchievementDef[] = [];
  private isShowingAchToast = false;

  // Cached DOM references for fast HUD updates
  private hudContainer: HTMLElement | null = null;
  private sanityVignetteEl: HTMLElement | null = null;
  private floorLedEl: HTMLElement | null = null;
  private timeLedEl: HTMLElement | null = null;
  private modeBadgeEl: HTMLElement | null = null;
  private bonusRpEl: HTMLElement | null = null;
  private comboPillEl: HTMLElement | null = null;
  private seedPillEl: HTMLElement | null = null;
  private buffsRowEl: HTMLElement | null = null;
  private sanityBarEl: HTMLElement | null = null;
  private sanityValEl: HTMLElement | null = null;
  private caffeineBarEl: HTMLElement | null = null;
  private caffeineValEl: HTMLElement | null = null;
  private emfMeterEl: HTMLElement | null = null;
  private emfValEl: HTMLElement | null = null;
  private flashModePillEl: HTMLElement | null = null;
  private sidakBannerEl: HTMLElement | null = null;
  private sidakSecEl: HTMLElement | null = null;
  private checklistBodyEl: HTMLElement | null = null;
  private checklistToggleBtn: HTMLButtonElement | null = null;
  private minimapBodyEl: HTMLElement | null = null;
  private minimapToggleBtnEl: HTMLButtonElement | null = null;
  private minimapCanvasEl: HTMLCanvasElement | null = null;
  private taskStep1El: HTMLElement | null = null;
  private taskStep2El: HTMLElement | null = null;
  private taskStep3El: HTMLElement | null = null;
  private crosshairEl: HTMLElement | null = null;
  private centerReticleEl: HTMLElement | null = null;
  private hudRightEl: HTMLElement | null = null;
  private hudDrawerToggleBtnEl: HTMLButtonElement | null = null;
  private hudDrawerSummaryEl: HTMLElement | null = null;
  private joystickBaseEl: HTMLElement | null = null;
  private interactPromptEl: HTMLElement | null = null;
  private interactLabelEl: HTMLElement | null = null;
  private interactHintEl: HTMLElement | null = null;
  private flashlightBtnEl: HTMLElement | null = null;
  private uvBtnEl: HTMLElement | null = null;
  private radioBtnEl: HTMLButtonElement | null = null;
  private muteBtnEl: HTMLElement | null = null;
  private photoHudBtnEl: HTMLElement | null = null;
  private touchControlsEl: HTMLElement | null = null;
  private touchInteractBtnEl: HTMLButtonElement | null = null;
  private touchTurn180BtnEl: HTMLButtonElement | null = null;
  private touchPhotoBtnEl: HTMLButtonElement | null = null;
  private touchFlashBtnEl: HTMLButtonElement | null = null;
  private touchUvBtnEl: HTMLButtonElement | null = null;
  private touchSprintBtnEl: HTMLButtonElement | null = null;

  // Cached state values to avoid 60fps DOM thrashing in updateHUD
  private lastFloor = -1;
  private lastTimeStr = '';
  private lastSanity = -1;
  private lastSanityLow: boolean | null = null;
  private lastSanityCritical: boolean | null = null;
  private lastCaffeine = -1;
  private lastTaskCompleted: boolean | null = null;
  private lastBonusRp = -1;
  private lastCameraBattery = -1;
  private lastMaxCameraBattery = -1;
  private lastSpeedBuffSec = -1;
  private lastStressShield: boolean | null = null;
  private lastJimatActive: boolean | null = null;
  private lastGameMode: GameMode | null = null;
  private lastRadioStationIndex = -1;
  private lastChallengeSeed = '';
  private lastEmfLevel = -1;
  private lastFlashlightMode: FlashlightMode | null = null;
  private lastCorrectStreak = -1;
  private lastSidakActive: boolean | null = null;
  private lastSidakSec = -1;
  private lastMinimapX = Number.NaN;
  private lastMinimapZ = Number.NaN;
  private lastMinimapYaw = Number.NaN;
  private lastMinimapTask: boolean | null = null;
  private lastMinimapInvestigation = '';

  // Overlay containers
  private modalLayer: HTMLElement;
  private notifLayer: HTMLElement;
  private jumpscareLayer: HTMLElement;

  constructor(callbacks: UICallbacks, anomaliesList: AnomalyDef[] = []) {
    useDisplayedNames(() => this.currentConfig);
    this.callbacks = callbacks;
    this.anomaliesList = anomaliesList;

    this.loadSavedConfig();
    this.injectStyles();

    const existingRoot = document.getElementById('ui-root');
    if (existingRoot) {
      this.root = existingRoot;
    } else {
      this.root = document.createElement('div');
      this.root.id = 'ui-root';
      document.body.appendChild(this.root);
    }

    const isMobileScreen =
      'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 920;
    this.touchControlsVisible = isMobileScreen;
    this.checklistCollapsed = window.innerWidth <= 640 || window.innerHeight <= 500;
    this.minimapCollapsed = window.innerWidth <= 480;

    // Create persistent sub-layers
    this.modalLayer = document.createElement('div');
    this.modalLayer.className = 'lt-modal-layer';

    this.notifLayer = document.createElement('div');
    this.notifLayer.className = 'lt-notif-layer';

    this.jumpscareLayer = document.createElement('div');
    this.jumpscareLayer.className = 'lt-jumpscare-layer';

    document.addEventListener('keydown', event => {
      if (event.key !== 'Enter' || event.repeat || event.isComposing || event.ctrlKey || event.altKey || event.metaKey) return;
      const target = event.target as HTMLElement | null;
      const next = this.root.querySelector<HTMLButtonElement>('.lt-toast-banner.is-visible .lt-read-next');
      if (!next || (target !== next && target?.closest('button,a,input,textarea,select,[contenteditable=true]')) ||
          [...document.querySelectorAll<HTMLElement>('[aria-modal=true]')].some(dialog => dialog.getClientRects().length)) return;
      if (next.getClientRects().length) { event.preventDefault(); event.stopImmediatePropagation(); next.click(); }
    }, true);
    this.root.innerHTML = '';
    this.root.appendChild(this.notifLayer);
    this.root.appendChild(this.modalLayer);
    this.root.appendChild(this.jumpscareLayer);
  }

  public setAnomaliesList(anomaliesList: AnomalyDef[]): void {
    this.anomaliesList = anomaliesList;
  }

  private vibrate(ms = 14): void {
    try {
      navigator.vibrate?.(ms);
    } catch {
      // Ignore on unsupported browsers
    }
  }

  private loadSavedConfig(): void {
    try {
      const raw = gameStorage.getItem(STORAGE_CONFIG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<CustomConfig>;
        this.currentConfig = {
          companyName: parsed.companyName?.trim() || DEFAULT_CONFIG.companyName,
          bossName: parsed.bossName?.trim() || DEFAULT_CONFIG.bossName,
          playerName: parsed.playerName?.trim() || DEFAULT_CONFIG.playerName,
          gameMode: parsed.gameMode || 'normal',
          lookSensitivity:
            typeof parsed.lookSensitivity === 'number' ? parsed.lookSensitivity : 1.0,
          audioMuted: Boolean(parsed.audioMuted),
          radioStation: typeof parsed.radioStation === 'number' ? parsed.radioStation : 1,
          graphicsQuality:
            parsed.graphicsQuality === 'low' ||
            parsed.graphicsQuality === 'medium' ||
            parsed.graphicsQuality === 'high'
              ? parsed.graphicsQuality
              : 'medium',
        };
        this.lookSensitivity = this.currentConfig.lookSensitivity ?? 1.0;
        this.isAudioMuted = Boolean(this.currentConfig.audioMuted);
        this.graphicsQuality = this.currentConfig.graphicsQuality ?? 'medium';
      }
    } catch {
      this.currentConfig = { ...DEFAULT_CONFIG };
    }
  }

  private saveConfig(config: CustomConfig): void {
    this.currentConfig = { ...config };
    try {
      gameStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(this.currentConfig));
    } catch {
      // Ignore storage quota errors
    }
  }

  private loadFallbackProfile(): PlayerProfile {
    try {
      const raw = gameStorage.getItem(STORAGE_PROFILE_FALLBACK_KEY);
      if (raw) {
        const p = JSON.parse(raw) as Partial<PlayerProfile>;
        return {
          walletRp: Math.max(0, Number(p.walletRp || 0)),
          careerTitle: p.careerTitle || 'Anak Magang',
          careerLevel: Math.max(1, Number(p.careerLevel || 1)),
          totalWins: Math.max(0, Number(p.totalWins || 0)),
          totalFloorsCleared: Math.max(0, Number(p.totalFloorsCleared || 0)),
          unlockedBadges: Array.isArray(p.unlockedBadges) ? p.unlockedBadges : [],
          achievements: Array.isArray(p.achievements) ? p.achievements : [],
          ownedPerks: Array.isArray(p.ownedPerks) ? p.ownedPerks : [],
          activePerks: Array.isArray(p.activePerks) ? p.activePerks : [],
          emergencyLoanClaimed: Boolean(p.emergencyLoanClaimed),
          dailyBestScore: p.dailyBestScore,
          topRuns: Array.isArray(p.topRuns) ? (p.topRuns as RunRecord[]) : [],
          unlockedEndings: Array.isArray(p.unlockedEndings) ? (p.unlockedEndings as EndingType[]) : [],
        };
      }
    } catch {
      // ignore
    }
    return {
      walletRp: 0,
      careerTitle: 'Anak Magang',
      careerLevel: 1,
      totalWins: 0,
      totalFloorsCleared: 0,
      unlockedBadges: [],
      achievements: [],
      ownedPerks: [],
      activePerks: [],
      emergencyLoanClaimed: false,
      topRuns: [],
      unlockedEndings: [],
    };
  }

  private saveFallbackProfile(profile: PlayerProfile): void {
    try {
      gameStorage.setItem(STORAGE_PROFILE_FALLBACK_KEY, JSON.stringify(profile));
    } catch {
      // ignore
    }
  }

  // ============================================================================
  // 1. START SCREEN, KOPERASI PERKS, CAREER PROFILE & CHALLENGE BANNER
  // ============================================================================
  private clearFloorTransition(): void {
    if (this.transitionTimeout !== null) {
      this.sessionClock.clearTimeout(this.transitionTimeout);
      this.transitionTimeout = null;
    }
    const existing = document.getElementById('lt-floor-transition');
    if (existing) {
      existing.remove();
    }
  }

  private formatDurationShort(sec: number): string {
    const safe = Math.max(0, Math.round(sec));
    const mins = Math.floor(safe / 60);
    const rem = safe % 60;
    return `${mins}m ${String(rem).padStart(2, '0')}d`;
  }

  public showStartScreen(
    discoveredIds: string[] = [],
    profile?: PlayerProfile,
    prefillConfig?: CustomConfig
  ): void {
    this.closeLaptopMinigame();
    this.closeFinalBossModal();
    this.clearFloorTransition();
    this.hudInputLifetime?.abort(); this.hudInputLifetime=null;
    this.sidakActive = false;
    this.joyAutoSprinting = false;
    this.hudDrawerOpen = false;
    this.cameraModeReady = false;
    this.cameraModeReadyOverride = null;
    if (this.hudContainer) {
      this.hudContainer.remove();
      this.hudContainer = null;
      this.sanityVignetteEl = null;
      this.touchTurn180BtnEl = null;
      this.touchUvBtnEl = null;
      this.emfMeterEl = null;
      this.sidakBannerEl = null;
      this.centerReticleEl = null;
      this.hudRightEl = null;
      this.hudDrawerToggleBtnEl = null;
      this.hudDrawerSummaryEl = null;
      this.joystickBaseEl = null;
    }

    this.currentProfile = profile ?? this.callbacks.onGetProfile?.() ?? this.loadFallbackProfile();
    if (!Array.isArray(this.currentProfile.achievements)) {
      this.currentProfile.achievements = [];
    }
    if (!Array.isArray(this.currentProfile.topRuns)) {
      this.currentProfile.topRuns = [];
    }
    if (!Array.isArray(this.currentProfile.unlockedEndings)) {
      this.currentProfile.unlockedEndings = [];
    }

    const urlSeed = prefillConfig?.challengeSeed?.trim().toUpperCase() || '';
    if (urlSeed) {
      this.activeChallengeSeed = urlSeed;
      this.currentConfig = {
        ...this.currentConfig,
        companyName: prefillConfig?.companyName?.trim() || this.currentConfig.companyName,
        bossName: prefillConfig?.bossName?.trim() || this.currentConfig.bossName,
        gameMode: prefillConfig?.gameMode || this.currentConfig.gameMode,
        challengeSeed: urlSeed,
        radioStation: prefillConfig?.radioStation ?? this.currentConfig.radioStation,
      };
    } else {
      this.activeChallengeSeed = '';
      if (prefillConfig) {
        this.currentConfig = {
          ...this.currentConfig,
          lookSensitivity: prefillConfig.lookSensitivity ?? this.currentConfig.lookSensitivity,
          audioMuted: prefillConfig.audioMuted ?? this.currentConfig.audioMuted,
          radioStation: prefillConfig.radioStation ?? this.currentConfig.radioStation,
          graphicsQuality: prefillConfig.graphicsQuality ?? this.currentConfig.graphicsQuality,
        };
        if (this.currentConfig.graphicsQuality) {
          this.graphicsQuality = this.currentConfig.graphicsQuality;
        }
      }
    }

    const totalAnomalies = Math.max(this.anomaliesList.length, 80);
    const discoveredCount = discoveredIds.length;
    const availableModes: GameMode[] = ['normal', 'sprint', 'daily', 'endless'];
    let selectedGameMode: GameMode = availableModes.includes(this.currentConfig.gameMode as GameMode)
      ? this.currentConfig.gameMode! : 'normal';

    const totalAchCount = ACHIEVEMENTS_LIST.length;

    const totalEndingsCount = ENDINGS_LIST.length;

    const todayWib = getTodayWibDateStr();
    const dailySeed = getDailyChallengeSeed();
    const dailyBest = this.currentProfile.dailyBestScore;
    const hasTodayRecord = Boolean(dailyBest && dailyBest.date === todayWib);
    const dailyRecordHtml =
      hasTodayRecord && dailyBest
        ? dailyBest.won
          ? `<div class="lt-mode-record is-won">🏆 Rekor Hari Ini: LOLOS (${this.formatDurationShort(dailyBest.timeSec)} • ${this.formatRupiah(dailyBest.bonusRp)})</div>`
          : `<div class="lt-mode-record">📊 Rekor Hari Ini: ${this.formatDurationShort(dailyBest.timeSec)} • Bonus ${this.formatRupiah(dailyBest.bonusRp)}</div>`
        : `<div class="lt-mode-record">🆕 Belum ada rekor hari ini • Jadilah yang tercepat!</div>`;

    const screen = document.createElement('div');
    screen.className = 'lt-start-screen lt-home interactive-ui';
    screen.innerHTML = `
      <main class="lt-home-shell" aria-label="Beranda Lembur Terakhir">
        <div class="lt-home-meta"><span><i aria-hidden="true"></i> SHIFT MALAM · JAKARTA</span><span>v${DEMO_BUILD}${IS_DEMO ? ' · DEMO' : ''}</span></div>
        ${this.activeChallengeSeed ? `
          <div id="lt-challenge-banner" class="lt-home-challenge">
            <span>Tantangan teman <code>#${this.escapeHtml(this.activeChallengeSeed)}</code></span>
            <button id="lt-btn-clear-seed" type="button" title="Gunakan seed acak">Acak</button>
          </div>` : ''}
        <header class="lt-home-hero">
          <h1 class="lt-game-title">LEMBUR TERAKHIR</h1>
          <p class="lt-home-company" translate="no">${this.escapeHtml(this.currentConfig.companyName)}</p>
          <p class="lt-home-tagline">Selesaikan revisi. Temukan kejanggalan.<br> Cari jalan pulang.</p>

        </header>
        <section class="lt-home-launch" aria-label="Mulai permainan">
          <button id="lt-btn-start" class="lt-btn lt-btn-primary" type="button">${HAUNTED_OPENING ? 'Mulai · temui hantu' : 'Mulai shift'} <span aria-hidden="true">→</span></button>
          ${!IS_DEMO && isAndroidF2P() && !monetization.isFullUnlocked() ? `<button id="lt-android-unlock-btn" class="lt-btn lt-btn-secondary" type="button" style="margin-top:8px;border-color:#d1c58d;color:#f4e9be">🔓 Buka Semua Bab &amp; Bebas Iklan (Rp 35.000)</button>` : ''}
          ${!IS_DEMO ? `<div class="lt-home-quick-row" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px"><button id="lt-quick-classic" class="lt-btn lt-btn-secondary" type="button" style="font-size:11px;min-height:42px">🏢 Shift Klasik · SCBD</button><button id="lt-quick-daily" class="lt-btn lt-btn-secondary" type="button" style="font-size:11px;min-height:42px">🏆 Shift Harian (${this.escapeHtml(todayWib.slice(5))})</button></div>` : ''}
          ${!IS_DEMO?`<div id="lt-side-chapter-buttons" hidden>${sideChapters.map(id=>`<button id="lt-start-${id}" class="lt-btn" type="button">${SIDE_CHAPTERS[id].launch}</button>`).join('')}</div>`:''}
          <details id="lt-home-adventure" class="lt-home-adventure">
            <summary>Pilih petualangan &amp; kesulitan</summary>
            <div class="lt-home-adventure-body">
          ${!IS_DEMO?`<div class="lt20-home-options"><label for="lt20-play-style">Petualangan</label><select id="lt20-play-style"><option value="episode" ${(this.currentConfig.episodeMode??EPISODE_DEFAULT)?'selected':''}>Penunggu Jam Nol · episode lengkap</option><option value="classic" ${!(this.currentConfig.episodeMode??EPISODE_DEFAULT)?'selected':''}>Shift Klasik · amati anomali per lantai</option></select><label for="lt20-difficulty">Kesulitan episode</label><select id="lt20-difficulty">${Object.entries(DIFFICULTIES).map(([id,d])=>`<option value="${id}" ${(this.currentConfig.difficulty??'story')===id?'selected':''}>${d.name} · ${d.description}</option>`).join('')}</select><p>Ikuti jejak Laras dari kantor hingga halte. Kesulitan juga dipakai saat memulai bab hotel atau bagasi.</p></div>`:''}
          <div id="lt-home-classic-rules"><span class="lt-home-section-label">ATURAN SHIFT KLASIK / SEED HARIAN</span>
          <div id="lt-mode-cards" class="lt-home-modes" role="group" aria-label="Pilih mode permainan">
            <button type="button" data-gamemode="normal" class="lt-mode-card ${selectedGameMode === 'normal' ? 'is-selected' : ''}" aria-pressed="${selectedGameMode === 'normal'}"><span class="lt-mode-name">Normal</span><span class="lt-mode-tag">13 lantai</span></button>
            <button type="button" data-gamemode="sprint" class="lt-mode-card ${selectedGameMode === 'sprint' ? 'is-selected' : ''}" aria-pressed="${selectedGameMode === 'sprint'}"><span class="lt-mode-name">Kilat</span><span class="lt-mode-tag">6 lantai</span></button>
            <button type="button" data-gamemode="daily" class="lt-mode-card ${selectedGameMode === 'daily' ? 'is-selected' : ''}" aria-pressed="${selectedGameMode === 'daily'}"><span class="lt-mode-name">Harian</span><span class="lt-mode-tag">8 lantai</span></button>
            <button type="button" data-gamemode="endless" class="lt-mode-card ${selectedGameMode === 'endless' ? 'is-selected' : ''}" aria-pressed="${selectedGameMode === 'endless'}"><span class="lt-mode-name">Abadi</span><span class="lt-mode-tag">Tanpa batas</span></button>
          </div>
          <p id="lt-home-mode-note" aria-live="polite"></p>
          <div id="lt-home-daily-record" hidden>${dailyRecordHtml}<small>Seed hari ini: ${this.escapeHtml(dailySeed)}</small></div></div>
            </div>
          </details>
          ${!IS_DEMO ? `<a id="lt-haunted-opening" href="${HAUNTED_OPENING ? '?haunted=0' : '?haunted=1'}" style="display:block;text-align:center;margin-top:12px;color:#d5b8ad;font:11px/1.8 monospace">${HAUNTED_OPENING ? 'Pilih pembukaan kantor yang aman' : 'Langsung temui hantu di atrium'}</a>` : ''}
        </section>
        <div class="lt-home-extras">
          ${!IS_DEMO?'<button id="lt83-home-ghosts" class="lt-btn" type="button">Buku Penunggu</button>':''}
          ${!IS_DEMO ? '<details id="lt-home-saves" data-home-disclosure><summary><span>Simpanan perjalanan</span><span aria-hidden="true">+</span></summary><div id="lt-home-save-target" class="lt-home-detail-body"></div></details>' : ''}
          <details id="lt-home-settings" data-home-disclosure>
            <summary><span>Pengaturan shift</span><span aria-hidden="true">+</span></summary>
            <div class="lt-home-detail-body lt-home-settings-grid">
              <label class="lt-field-label" for="lt-input-company">Nama perusahaan
                <input id="lt-input-company" class="lt-input" type="text" maxlength="48" value="${this.escapeHtml(this.currentConfig.companyName)}" autocomplete="organization" />
              </label>
              <label class="lt-field-label" for="lt-input-boss">Nama atasan
                <input id="lt-input-boss" class="lt-input" type="text" maxlength="42" value="${this.escapeHtml(this.currentConfig.bossName)}" />
              </label>
              <label class="lt-field-label" for="lt-input-player">Nama kamu
                <input id="lt-input-player" class="lt-input" type="text" maxlength="42" value="${this.escapeHtml(this.currentConfig.playerName)}" autocomplete="nickname" />
              </label>
              <label class="lt-field-label" for="lt-select-mode">Kontrol
                <select id="lt-select-mode" class="lt-input lt-select">
                  <option value="touch" ${this.touchControlsVisible ? 'selected' : ''}>Layar sentuh</option>
                  <option value="auto" ${!this.touchControlsVisible ? 'selected' : ''}>Keyboard & mouse</option>
                </select>
              </label>
              <label class="lt-field-label" style="grid-column:1/-1;display:flex;align-items:center;gap:10px;cursor:pointer">
                <input id="lt-toggle-streamer" type="checkbox" ${document.body.classList.contains('lt-streamer-mode') ? 'checked' : ''} style="width:18px;height:18px" />
                <span>🎬 Mode Streamer / Kreator <small style="opacity:.8">(Audio 100% Bebas DMCA · HUD aman facecam)</small></span>
              </label>
              <label class="lt-field-label" style="grid-column:1/-1;display:flex;align-items:center;gap:10px;cursor:pointer">
                <input id="lt-toggle-tiktok-live" type="checkbox" ${document.body.dataset.tiktokLive === '1' ? 'checked' : ''} style="width:18px;height:18px" />
                <span>📺 Mode TikTok Live Interaktif <small style="opacity:.8">(TikFinity ws://127.0.0.1:21213 · Ganggu vs Bantu)</small></span>
              </label>
            </div>
          </details>
          <details id="lt-home-guide" data-home-disclosure>
            <summary><span>Cara bermain</span><span aria-hidden="true">+</span></summary>
            <div class="lt-home-detail-body">
              <ol class="lt-home-guide-steps">
                <li><strong>${HAUNTED_OPENING ? 'Penunggu atrium.' : 'Kenali lantai pertama.'}</strong> ${HAUNTED_OPENING ? 'Shift ini dimulai dengan hantu di taman. Foto dari jauh, lalu kembali ke pintu darurat.' : 'Kantor normal menjadi pembanding untuk lantai berikutnya.'}</li>
                <li><strong>Periksa kantor.</strong> Normal: selesaikan revisi laptop lalu turun lewat lift. Ada anomali: langsung pilih pintu darurat; revisi tidak wajib.</li>
                <li><strong>Jaga diri.</strong> Pantau kewarasan dan kafein. Gunakan kopi, senter, dan kamera saat diperlukan.</li>
              </ol>
              <div class="lt-home-guide-controls"><p><strong>HP</strong> Joystick untuk jalan, geser layar untuk menengok, tombol Interaksi untuk memakai objek.</p><p><strong>PC</strong> WASD + mouse · E interaksi · Q putar · F/U senter · C foto · M denah · H panel · P jeda.</p></div>
              <h3>Eksplorasi opsional</h3>
              <p><strong>${exhibitLine('title')}</strong> · ${exhibitLine('h1')}</p>
              <p><strong>${trainingLine('title')}</strong> · ${trainingLine('h1')}</p>
              <p>Ruangan kantor, sayap barat, dan ruang genset terhubung lewat pintu. Bantu Sari, Raka, dan Pak Bayu, atau temukan empat arsip Jam Nol untuk membuka pilihan cerita.</p>
              <p>Interkom dekat Pak Bayu memulai evakuasi Mira, Anton, dan Tia. Pilih tantangan blackout untuk memulihkan ${POWER_SECTORS.length} panel listrik sambil menghindari pengawas. Pos Kendali menyediakan CCTV, radio rekan, dan pengalih suara PA.</p>
              <p>Meja HRD, Direksi, Creative, dan Meeting menyediakan tugas singkat berhadiah. Posisi rekan dan patroli evakuasi mengikuti seed shift.</p>
              <p><strong>Panel</strong> menyembunyikan HUD. <strong>Jeda / P</strong> menghentikan waktu dan menyimpan progres; tombol Lanjutkan di beranda memulihkan shift pada perangkat dan alamat yang sama. Hindari sprint saat sidak CCTV.</p>
            </div>
          </details>
          <details id="lt-home-progress" data-home-disclosure>
            <summary><span>Profil & koleksi</span><span aria-hidden="true">+</span></summary>
            <div class="lt-home-detail-body">
              <nav class="lt-start-tabs" role="tablist" aria-label="Profil dan koleksi">
                <button id="lt-tab-play" class="lt-tab-btn is-active" type="button" role="tab" aria-selected="true" aria-controls="lt-view-play">Profil</button>
                <button id="lt-tab-koperasi" class="lt-tab-btn" type="button" role="tab" aria-selected="false" aria-controls="lt-view-koperasi" tabindex="-1">Koperasi</button>
                <button id="lt-tab-achievements" class="lt-tab-btn" type="button" role="tab" aria-selected="false" aria-controls="lt-view-achievements" tabindex="-1">Lencana</button>
                <button id="lt-tab-records" class="lt-tab-btn" type="button" role="tab" aria-selected="false" aria-controls="lt-view-records" tabindex="-1">Riwayat</button>
              </nav>
              <div id="lt-view-play" role="tabpanel" aria-labelledby="lt-tab-play"><div id="lt-career-card" class="lt-career-card"></div></div>
              <div id="lt-view-koperasi" class="lt-koperasi-view" role="tabpanel" aria-labelledby="lt-tab-koperasi" style="display:none"></div>
              <div id="lt-view-achievements" class="lt-ach-view" role="tabpanel" aria-labelledby="lt-tab-achievements" style="display:none"></div>
              <div id="lt-view-records" class="lt-records-view" role="tabpanel" aria-labelledby="lt-tab-records" style="display:none"></div>
              <button id="lt-btn-dossier" class="lt-btn lt-btn-secondary lt-home-archive" type="button">Arsip anomali <span>${discoveredCount}/${totalAnomalies}</span></button>
            </div>
          </details>
        </div>
        <footer class="lt-home-footer">Horor kantor Indonesia · Satu shift lagi sebelum pulang.</footer>
      </main>
    `;

    screen.querySelector('.lt-home-meta')?.append(languagePicker());
    this.closeActiveOverlay();
    this.modalLayer.innerHTML = '';
    this.modalLayer.appendChild(screen);

    const careerCardEl = screen.querySelector('#lt-career-card') as HTMLElement;
    const koperasiViewEl = screen.querySelector('#lt-view-koperasi') as HTMLElement;
    const achievementsViewEl = screen.querySelector('#lt-view-achievements') as HTMLElement;
    const recordsViewEl = screen.querySelector('#lt-view-records') as HTMLElement;
    const playViewEl = screen.querySelector('#lt-view-play') as HTMLElement;
    const tabPlayBtn = screen.querySelector('#lt-tab-play') as HTMLButtonElement;
    const tabKoperasiBtn = screen.querySelector('#lt-tab-koperasi') as HTMLButtonElement;
    const tabAchievementsBtn = screen.querySelector('#lt-tab-achievements') as HTMLButtonElement;
    const tabRecordsBtn = screen.querySelector('#lt-tab-records') as HTMLButtonElement;
    const clearSeedBtn = screen.querySelector('#lt-btn-clear-seed') as HTMLButtonElement | null;
    const challengeBannerEl = screen.querySelector('#lt-challenge-banner') as HTMLElement | null;

    const companyInput = screen.querySelector('#lt-input-company') as HTMLInputElement;
    const bossInput = screen.querySelector('#lt-input-boss') as HTMLInputElement;
    const playerInput = screen.querySelector('#lt-input-player') as HTMLInputElement;
    const modeCardBtns = screen.querySelectorAll<HTMLButtonElement>('[data-gamemode]');
    const modeSelect = screen.querySelector('#lt-select-mode') as HTMLSelectElement;
    const startBtn = screen.querySelector('#lt-btn-start') as HTMLButtonElement;
    const dossierBtn = screen.querySelector('#lt-btn-dossier') as HTMLButtonElement;

    companyInput.addEventListener('input', () => {
      screen.querySelector('.lt-home-company')!.textContent = companyInput.value.trim() || DEFAULT_CONFIG.companyName;
    });

    const modeNotes: Record<GameMode, string> = {
      normal: '13 lantai · Pengalaman shift lengkap.',
      sprint: '6 lantai · Untuk sesi bermain singkat.',
      daily: '8 lantai · Tantangan yang sama untuk semua pemain hari ini.',
      endless: 'Tanpa batas · Bertahan dan kejar rekor lantai.',
    };
    const updateModeNote = () => {
      screen.querySelector('#lt-home-mode-note')!.textContent = IS_DEMO
        ? 'Lantai pertama aman sebagai pembanding. Salah memilih akan mengulang dari awal.'
        : modeNotes[selectedGameMode];
      (screen.querySelector('#lt-home-daily-record') as HTMLElement).hidden = selectedGameMode !== 'daily';
    };
    updateModeNote();

    const routeLink = document.createElement('a');
    routeLink.className = 'lt-demo-link';
    routeLink.id = 'lt-demo-route';
    routeLink.href = gameRoute(!IS_DEMO);
    routeLink.textContent = IS_DEMO ? 'Kembali ke permainan lengkap' : `Coba demo · ${DEMO_DECISIONS} keputusan`;
    screen.querySelector('#lt-home-adventure')!.after(routeLink);
    if (IS_DEMO) {
      selectedGameMode = 'sprint';
      screen.querySelector<HTMLElement>('#lt-challenge-banner')?.remove();
      screen.querySelector<HTMLElement>('#lt-mode-cards')!.style.display = 'none';
      screen.querySelector<HTMLElement>('#lt-home-progress')!.style.display = 'none';
      screen.querySelector<HTMLElement>('#lt-home-daily-record')!.style.display = 'none';
      screen.querySelector('.lt-home-section-label')!.textContent = 'DEMO PLAYTEST';
      const intro = document.createElement('p');
      intro.className = 'lt-demo-intro';
      intro.innerHTML = '<strong>Kenali kantor. Temukan yang berubah. Pulang.</strong><br>Empat pilihan jalan keluar, dari lantai 5 ke lobi. Kejanggalan demo hanya ada di kantor utama; ruangan lain dan misi rekan opsional. Progres demo tersimpan terpisah. Tekan P / Jeda untuk berhenti dan memberi feedback kapan saja.';
      screen.querySelector('#lt-mode-cards')!.before(intro);
      startBtn.innerHTML = 'Mulai demo <span aria-hidden="true">→</span>';
    }

    const disclosures = screen.querySelectorAll<HTMLDetailsElement>('[data-home-disclosure]');
    disclosures.forEach((section) => section.addEventListener('toggle', () => {
      if (section.open) disclosures.forEach((other) => { if (other !== section) other.open = false; });
    }));

    modeCardBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const gm = btn.dataset.gamemode as GameMode;
        if (!gm) return;
        this.vibrate(10);
        selectedGameMode = gm;
        modeCardBtns.forEach((c) => {
          const sel = c.dataset.gamemode === gm;
          c.classList.toggle('is-selected', sel);
          c.setAttribute('aria-pressed', sel ? 'true' : 'false');
        });
        updateModeNote();
      });
    });

    const switchTab = (tab: 'play' | 'koperasi' | 'achievements' | 'records') => {
      tabPlayBtn.classList.toggle('is-active', tab === 'play');
      tabKoperasiBtn.classList.toggle('is-active', tab === 'koperasi');
      tabAchievementsBtn.classList.toggle('is-active', tab === 'achievements');
      tabRecordsBtn.classList.toggle('is-active', tab === 'records');
      playViewEl.style.display = tab === 'play' ? 'block' : 'none';
      koperasiViewEl.style.display = tab === 'koperasi' ? 'block' : 'none';
      achievementsViewEl.style.display = tab === 'achievements' ? 'block' : 'none';
      recordsViewEl.style.display = tab === 'records' ? 'block' : 'none';
      const tabs = { play: tabPlayBtn, koperasi: tabKoperasiBtn, achievements: tabAchievementsBtn, records: tabRecordsBtn };
      Object.entries(tabs).forEach(([id, button]) => {
        button.setAttribute('aria-selected', String(id === tab));
        button.tabIndex = id === tab ? 0 : -1;
      });
    };
    const profileTabs = [tabPlayBtn, tabKoperasiBtn, tabAchievementsBtn, tabRecordsBtn];
    const profileTabIds = ['play', 'koperasi', 'achievements', 'records'] as const;
    profileTabs.forEach((button, index) => button.addEventListener('keydown', (event) => {
      let next = index;
      if (event.key === 'ArrowRight') next = (index + 1) % profileTabs.length;
      else if (event.key === 'ArrowLeft') next = (index + profileTabs.length - 1) % profileTabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = profileTabs.length - 1;
      else return;
      event.preventDefault(); switchTab(profileTabIds[next]); profileTabs[next].focus();
    }));

    const renderCareerAndShop = () => {
      const p = this.currentProfile;
      const achIds = new Set(p.achievements || []);
      const achUnlockedCount = ACHIEVEMENTS_LIST.filter((a) => achIds.has(a.id)).length;
      const endingIds = new Set(p.unlockedEndings || []);
      const endingUnlockedCount = ENDINGS_LIST.filter((e) => endingIds.has(e.id)).length;
      const badgesHtml =
        p.unlockedBadges.length > 0
          ? p.unlockedBadges
              .map((b) => `<span class="lt-badge-chip">🏅 ${this.escapeHtml(b)}</span>`)
              .join('')
          : `<span class="lt-badge-empty">Belum ada gelar HRD — selesaikan shift untuk mengoleksi badge!</span>`;

      const activePerkChips =
        p.activePerks.length > 0
          ? p.activePerks
              .map((pid) => {
                const def = KOPERASI_PERKS.find((k) => k.id === pid);
                return def ? `<span class="lt-perk-mini-chip">${def.icon} ${this.escapeHtml(def.title)}</span>` : '';
              })
              .join('')
          : `<span class="lt-badge-empty">Belum ada perk aktif</span>`;

      const retentionMeta = loadRetentionMeta();
      careerCardEl.innerHTML = `
        <div class="lt-home-profile-top"><div><span class="lt-home-section-label">LEVEL ${p.careerLevel}</span><h3>${this.escapeHtml(p.careerTitle)}</h3></div><div><span class="lt-home-section-label">SALDO LEMBUR</span><strong>${this.formatRupiah(p.walletRp)}</strong></div></div>
        <div class="lt-home-profile-stats"><span><b>${p.totalWins}</b> shift lolos</span><span><b>${p.totalFloorsCleared}</b> lantai</span><span><b>${achUnlockedCount}/${totalAchCount}</b> lencana</span><span><b>${endingUnlockedCount}/${totalEndingsCount}</b> ending</span>${retentionMeta.dailyStreak > 0 ? `<span>🔥 <b>${retentionMeta.dailyStreak}h</b> streak</span>` : ''}</div>
        <div class="lt-home-profile-perks"><span class="lt-home-section-label">PERLENGKAPAN AKTIF</span><div>${activePerkChips}</div></div>
        <div class="lt-career-badges-row">${badgesHtml}</div>
      `;

      const achPct = Math.round((achUnlockedCount / Math.max(1, totalAchCount)) * 100);
      const achCardsHtml = ACHIEVEMENTS_LIST.map((ach) => {
        const isOpen = achIds.has(ach.id);
        return `
          <div class="lt-ach-card ${isOpen ? 'is-unlocked' : 'is-locked'}">
            <div class="lt-ach-card-top">
              <span class="lt-ach-icon">${this.escapeHtml(ach.icon)}</span>
              <span class="lt-ach-status ${isOpen ? 'is-open' : 'is-locked'}">
                ${isOpen ? '✅ TERBUKA' : '🔒 TERKUNCI'}
              </span>
            </div>
            <div class="lt-ach-title">${this.escapeHtml(ach.title)}</div>
            <div class="lt-ach-desc">${this.escapeHtml(ach.description)}</div>
          </div>
        `;
      }).join('');

      achievementsViewEl.innerHTML = `
        <div class="lt-koperasi-header">
          <div>
            <div class="lt-panel-title">🏅 LENCANA PRESTASI HRD (${achUnlockedCount} / ${totalAchCount})</div>
            <p class="lt-panel-desc">Buktikan ketangguhan mentalmu di kantor berhantu! Buka ${totalAchCount} lencana melalui tantangan di setiap shift.</p>
          </div>
          <div class="lt-ach-progress-pill">${achPct}% Tuntas</div>
        </div>
        <div class="lt-ach-progress-track">
          <div class="lt-ach-progress-fill" style="width: ${achPct}%"></div>
        </div>
        <div class="lt-ach-grid">${achCardsHtml}</div>
      `;

      tabAchievementsBtn.textContent = `Lencana ${achUnlockedCount}/${totalAchCount}`;
      tabRecordsBtn.textContent = 'Riwayat';

      const endingPct = Math.round((endingUnlockedCount / Math.max(1, totalEndingsCount)) * 100);
      const endingCardsHtml = ENDINGS_LIST.map((end) => {
        const isOpen = endingIds.has(end.id);
        return `
          <div class="lt-ending-card ${isOpen ? 'is-unlocked' : 'is-locked'} is-ending-${end.id}">
            <div class="lt-ach-card-top">
              <span class="lt-ach-icon">${end.icon}</span>
              <span class="lt-ach-status ${isOpen ? 'is-open' : 'is-locked'}">
                ${isOpen ? '✅ TERBUKA' : '🔒 TERKUNCI'}
              </span>
            </div>
            <div class="lt-ach-title">${this.escapeHtml(end.title)}</div>
            <div class="lt-ending-sub">${this.escapeHtml(end.subtitle)}</div>
            <div class="lt-ending-req">🎯 <strong>Syarat:</strong> ${this.escapeHtml(end.requirement)}</div>
            <div class="lt-ending-epilogue">
              ${isOpen ? `"${this.escapeHtml(end.epilogue)}"` : '🔒 Epilog lengkap terbuka setelah mencapai ending ini.'}
            </div>
          </div>
        `;
      }).join('');

      const topRunsList = Array.isArray(p.topRuns) ? p.topRuns.slice(0, 5) : [];
      const topRunsHtml =
        topRunsList.length > 0
          ? topRunsList
              .map((run, idx) => {
                const rankIcons = ['🥇', '🥈', '🥉', '#4', '#5'];
                const endDef = ENDINGS_LIST.find((e) => e.id === run.ending) || ENDINGS_LIST[2];
                return `
                  <div class="lt-hof-row ${idx === 0 ? 'is-top1' : ''}">
                    <div class="lt-hof-rank">${rankIcons[idx] || `#${idx + 1}`}</div>
                    <div class="lt-hof-main">
                      <div class="lt-hof-company"><span translate="no">${this.escapeHtml(run.companyName)}</span> <span class="lt-hof-mode">${this.escapeHtml(this.formatGameModeLabel(run.mode))}</span></div>
                      <div class="lt-hof-meta">
                        ⏱️ ${this.formatDurationShort(run.durationSec)} • 🏢 ${run.floorsCleared} Lt • 📅 ${this.escapeHtml(run.date)}
                      </div>
                    </div>
                    <div class="lt-hof-right">
                      <div class="lt-hof-pay">${this.formatRupiah(run.totalPayRp)}</div>
                      <div class="lt-hof-ending">${endDef.icon} ${this.escapeHtml(endDef.title)}</div>
                    </div>
                  </div>
                `;
              })
              .join('')
          : `<div class="lt-hof-empty">📋 Belum ada catatan Hall of Fame. Selesaikan 1 shift lembur (menang maupun tumbang) untuk mencatat rekormu di sini!</div>`;

      recordsViewEl.innerHTML = `
        <div class="lt-koperasi-header">
          <div>
            <div class="lt-panel-title">🎬 KOLEKSI ${totalEndingsCount} ENDING CERITA (${endingUnlockedCount} / ${totalEndingsCount})</div>
            <p class="lt-panel-desc">Setiap gaya bermain di gedung korporat berhantu menghasilkan nasib akhir yang berbeda. Kumpulkan seluruh ending untuk gelar Karyawan Legendaris.</p>
          </div>
          <div class="lt-ach-progress-pill">${endingPct}% Ending</div>
        </div>
        <div class="lt-ach-progress-track">
          <div class="lt-ach-progress-fill" style="width: ${endingPct}%"></div>
        </div>
        <div class="lt-ending-grid">${endingCardsHtml}</div>

        <div class="lt-hof-section">
          <div class="lt-koperasi-header" style="margin-bottom: 8px;">
            <div>
              <div class="lt-panel-title">🏆 TOP 5 HALL OF FAME KARYAWAN (${topRunsList.length} / 5)</div>
              <p class="lt-panel-desc" style="margin-bottom: 0;">5 riwayat shift lembur terbaik berdasarkan Total Slip Gaji, Ending, dan kecepatan lolos.</p>
            </div>
          </div>
          <div class="lt-hof-list">${topRunsHtml}</div>
        </div>
      `;

      const perksHtml = KOPERASI_PERKS.map((perk) => {
        const owned = p.ownedPerks.includes(perk.id);
        const active = p.activePerks.includes(perk.id);
        const canAfford = p.walletRp >= perk.priceRp;
        let btnText = `🛒 BELI (${this.formatRupiah(perk.priceRp)})`;
        let btnClass = canAfford ? 'lt-perk-btn-buy' : 'lt-perk-btn-locked';
        let statusTag = `<span class="lt-perk-status is-price">${this.formatRupiah(perk.priceRp)}</span>`;

        if (owned && active) {
          btnText = '✅ AKTIF (Tap Nonaktifkan)';
          btnClass = 'lt-perk-btn-active';
          statusTag = '<span class="lt-perk-status is-active">TERPASANG</span>';
        } else if (owned && !active) {
          btnText = '⚡ AKTIFKAN PERK';
          btnClass = 'lt-perk-btn-owned';
          statusTag = '<span class="lt-perk-status is-owned">DIMILIKI</span>';
        }

        return `
          <div class="lt-perk-card ${active ? 'is-active' : owned ? 'is-owned' : ''}">
            <div class="lt-perk-head">
              <div class="lt-perk-name">${perk.icon} ${this.escapeHtml(perk.title)}</div>
              ${statusTag}
            </div>
            <div class="lt-perk-desc">${this.escapeHtml(perk.description)}</div>
            <button data-perk-id="${perk.id}" class="lt-btn lt-perk-btn ${btnClass}" type="button">
              ${btnText}
            </button>
          </div>
        `;
      }).join('');

      koperasiViewEl.innerHTML = `
        <div class="lt-koperasi-header">
          <div>
            <div class="lt-panel-title">🛒 KOPERASI KARYAWAN & UPGRADE PERKS</div>
            <p class="lt-panel-desc">Belanjakan uang lemburmu untuk perlengkapan survival permanen! Perk yang sudah dibeli bisa diaktifkan/nonaktifkan kapan saja.</p>
          </div>
          <div class="lt-koperasi-wallet-box">
            <div class="lt-wallet-label">SALDO DOMPET</div>
            <div class="lt-wallet-amount">${this.formatRupiah(p.walletRp)}</div>
          </div>
        </div>

        <div class="lt-loan-banner">
          <div>
            <strong>💸 Bantuan Awal Karyawan Baru:</strong> Butuh modal coba fitur perk? Klaim <em>Pinjaman Dana Darurat HRD +Rp 100.000</em> (Bunga 0%, 1x per akun)!
          </div>
          <button id="lt-btn-claim-loan" class="lt-btn lt-btn-loan" type="button" ${p.emergencyLoanClaimed ? 'disabled' : ''}>
            ${p.emergencyLoanClaimed ? '✅ SUDAH DIKLAIM' : '💸 KLAIM +Rp 100.000'}
          </button>
        </div>

        <div class="lt-perk-grid">${perksHtml}</div>
        <div style="margin-top:16px;padding-top:12px;border-top:1px solid rgba(148,163,184,0.22)">
          <div class="lt-panel-title">🔦 SKIN SENTER KOSMETIK (TANPA PAY-TO-WIN)</div>
          <p class="lt-panel-desc">Ubah warna sorot senter shift malam menggunakan Saldo Lemburmu.</p>
          <div class="lt-perk-grid">
            ${FLASHLIGHT_SKINS.map((skin) => {
              const owned = retentionMeta.ownedSkins.includes(skin.id);
              const equipped = retentionMeta.equippedSkin === skin.id;
              const label = equipped
                ? '✅ TERPASANG'
                : owned
                  ? '🔦 PASANG SKIN'
                  : `🛒 BELI (${this.formatRupiah(skin.priceRp)})`;
              return `
                <div class="lt-perk-card ${equipped ? 'is-active' : owned ? 'is-owned' : ''}">
                  <div class="lt-perk-head">
                    <div class="lt-perk-name"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${skin.cssColor};margin-right:6px"></span>${this.escapeHtml(language === 'en' ? skin.nameEn : skin.name)}</div>
                    <span class="lt-perk-status">${equipped ? 'AKTIF' : owned ? 'DIMILIKI' : this.formatRupiah(skin.priceRp)}</span>
                  </div>
                  <div class="lt-perk-desc">${this.escapeHtml(skin.desc)}</div>
                  <button data-skin-id="${skin.id}" class="lt-btn lt-perk-btn ${equipped ? 'lt-perk-btn-active' : owned ? 'lt-perk-btn-owned' : p.walletRp >= skin.priceRp ? 'lt-perk-btn-buy' : 'lt-perk-btn-locked'}" type="button" ${equipped ? 'disabled' : ''}>${label}</button>
                </div>`;
            }).join('')}
          </div>
        </div>
      `;

      const claimLoanBtn = koperasiViewEl.querySelector('#lt-btn-claim-loan') as HTMLButtonElement | null;
      claimLoanBtn?.addEventListener('click', () => {
        this.vibrate(20);
        if (this.callbacks.onClaimEmergencyLoan) {
          const res = this.callbacks.onClaimEmergencyLoan();
          this.currentProfile = res.profile;
          this.showToast(res.message, 3600);
        } else if (!this.currentProfile.emergencyLoanClaimed) {
          this.currentProfile.emergencyLoanClaimed = true;
          this.currentProfile.walletRp += 100000;
          this.saveFallbackProfile(this.currentProfile);
          this.showToast('💸 Dana Darurat HRD +Rp 100.000 berhasil diklaim!', 3200);
        }
        renderCareerAndShop();
      });

      const perkBtns = koperasiViewEl.querySelectorAll<HTMLButtonElement>('[data-perk-id]');
      perkBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          const perkId = btn.dataset.perkId as PerkId;
          if (!perkId) return;
          this.vibrate(18);
          if (this.callbacks.onBuyPerk) {
            const res = this.callbacks.onBuyPerk(perkId);
            this.currentProfile = res.profile;
            this.showToast(res.message, 3000);
          } else {
            const def = KOPERASI_PERKS.find((k) => k.id === perkId);
            if (def) {
              if (this.currentProfile.ownedPerks.includes(perkId)) {
                const idx = this.currentProfile.activePerks.indexOf(perkId);
                if (idx >= 0) this.currentProfile.activePerks.splice(idx, 1);
                else this.currentProfile.activePerks.push(perkId);
                this.saveFallbackProfile(this.currentProfile);
              } else if (this.currentProfile.walletRp >= def.priceRp) {
                this.currentProfile.walletRp -= def.priceRp;
                this.currentProfile.ownedPerks.push(perkId);
                this.currentProfile.activePerks.push(perkId);
                this.saveFallbackProfile(this.currentProfile);
                this.showToast(`🛒 Berhasil membeli ${def.icon} ${def.title}!`, 2800);
              } else {
                this.showToast(`Saldo kurang! Butuh ${this.formatRupiah(def.priceRp)}.`, 2500);
              }
            }
          }
          renderCareerAndShop();
        });
      });

      koperasiViewEl.querySelectorAll<HTMLButtonElement>('[data-skin-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const skinId = btn.dataset.skinId as FlashlightSkinId;
          const def = FLASHLIGHT_SKINS.find((s) => s.id === skinId);
          if (!def) return;
          const meta = loadRetentionMeta();
          if (meta.ownedSkins.includes(skinId)) {
            equipFlashlightSkin(skinId);
            this.showToast(`🔦 Skin "${def.name}" terpasang untuk shift berikutnya!`, 2800);
          } else if (this.currentProfile.walletRp >= def.priceRp) {
            this.currentProfile.walletRp -= def.priceRp;
            this.saveFallbackProfile(this.currentProfile);
            meta.ownedSkins.push(skinId);
            meta.equippedSkin = skinId;
            saveRetentionMeta(meta);
            this.showToast(`🔦 Berhasil membeli & memasang skin "${def.name}"!`, 3000);
          } else {
            this.showToast(`Saldo kurang! Butuh ${this.formatRupiah(def.priceRp)}.`, 2500);
          }
          renderCareerAndShop();
        });
      });
    };

    renderCareerAndShop();

    tabPlayBtn.addEventListener('click', () => {
      this.vibrate(10);
      switchTab('play');
    });
    tabKoperasiBtn.addEventListener('click', () => {
      this.vibrate(10);
      switchTab('koperasi');
    });
    tabAchievementsBtn.addEventListener('click', () => {
      this.vibrate(10);
      switchTab('achievements');
    });
    tabRecordsBtn.addEventListener('click', () => {
      this.vibrate(10);
      switchTab('records');
    });
    clearSeedBtn?.addEventListener('click', () => {
      this.vibrate(12);
      this.activeChallengeSeed = '';
      this.currentConfig.challengeSeed = '';
      challengeBannerEl?.remove();
      try {
        const cleanUrl = new URL(window.location.href);
        cleanUrl.search = '';
        window.history.replaceState({}, '', cleanUrl.toString());
      } catch {
        // ignore history API errors
      }
      this.showToast('🎲 Mode seed acak baru diaktifkan!', 2400);
    });

    const readFormConfig = (): CustomConfig => {
      const cfg: CustomConfig = {
        companyName: companyInput.value.trim() || DEFAULT_CONFIG.companyName,
        bossName: bossInput.value.trim() || DEFAULT_CONFIG.bossName,
        playerName: playerInput.value.trim() || DEFAULT_CONFIG.playerName,
        episodeMode: !IS_DEMO && (document.getElementById('lt20-play-style') as HTMLSelectElement)?.value==='episode',
        difficulty: ((document.getElementById('lt20-difficulty') as HTMLSelectElement)?.value??'story') as CustomConfig['difficulty'],
        gameMode: selectedGameMode || 'normal',
        lookSensitivity: this.lookSensitivity,
        audioMuted: this.isAudioMuted,
        challengeSeed:
          selectedGameMode === 'daily'
            ? getDailyChallengeSeed()
            : this.activeChallengeSeed || undefined,
        radioStation: this.currentConfig.radioStation ?? 1,
        activePerks: [...this.currentProfile.activePerks],
        graphicsQuality: this.graphicsQuality,
      };
      this.touchControlsVisible = modeSelect.value === 'touch';
      this.saveConfig(cfg);
      return cfg;
    };

    this.readHomeConfig=readFormConfig;
    const tagline = screen.querySelector<HTMLElement>('.lt-home-tagline')!;
    const classicTagline = tagline.innerHTML;
    const refreshEpisodeStart = () => {
      if (IS_DEMO) return;
      const episode = (screen.querySelector('#lt20-play-style') as HTMLSelectElement).value === 'episode';
      if (episode) tagline.textContent = 'Nama Laras hilang dari daftar shift. Mulai dengan membaca buku absen di resepsionis.';
      else tagline.innerHTML = classicTagline;
      startBtn.textContent = episode ? 'Mulai Cerita Utama' : 'Mulai Shift Klasik';
      screen.querySelector<HTMLElement>('#lt-home-classic-rules')!.hidden = episode;
      const steps = screen.querySelector('.lt-home-guide-steps')!;
      if (episode) steps.innerHTML = '<li><strong>Ikuti Laras.</strong> Lewati pintu ATRIUM, lalu baca buku absen di resepsionis.</li><li><strong>Selidiki petunjuk.</strong> Buka Tas atau Jeda untuk melihat misi yang sudah selesai dan tugas berikutnya. Untuk kebun Ningsih, buka pintu RUMAH KACA di sebelah meja Mas Dika di kantor. Cari plang BIOSKOP PEGAWAI di barat atrium untuk memulihkan film Wening. Untuk menyelidiki seragam Diah, ambil pintu Depo Seragam di ujung Sayap Barat.</li><li><strong>Amati penunggu.</strong> Foto sosok saat terlihat. Tahan Panel untuk membaca tujuan sementara dalam tampilan Ringkas.</li>';
      else steps.innerHTML = '<li><strong>Kenali kantor.</strong> Lantai pertama menjadi pembanding untuk perubahan berikutnya.</li><li><strong>Pilih jalan pulang.</strong> Normal: selesaikan revisi laptop lalu turun lewat lift. Ada anomali: pilih pintu darurat.</li><li><strong>Jaga diri.</strong> Pantau kewarasan dan kafein, gunakan kopi dan kamera saat diperlukan.</li>';
    };
    document.getElementById('lt20-play-style')?.addEventListener('change',refreshEpisodeStart);refreshEpisodeStart();
    screen.querySelector<HTMLInputElement>('#lt-toggle-streamer')?.addEventListener('change', (ev) => {
      const active = (ev.currentTarget as HTMLInputElement).checked;
      document.body.classList.toggle('lt-streamer-mode', active);
      trackCommercialEvent('streamer_mode_toggle', { active });
      this.showToast(
        active
          ? '🎬 Mode Streamer aktif — 100% Audio Bebas DMCA & HUD aman facecam.'
          : 'Mode Streamer dimatikan.',
        3000,
      );
    });
    screen.querySelector<HTMLInputElement>('#lt-toggle-tiktok-live')?.addEventListener('change', (ev) => {
      const active = (ev.currentTarget as HTMLInputElement).checked;
      document.body.dataset.tiktokLive = active ? '1' : '0';
      if (active) document.body.classList.add('lt-streamer-mode');
      trackCommercialEvent('tiktok_live_toggle', { active });
      this.showToast(
        active
          ? '📺 Mode TikTok Live Interaktif aktif! Penonton bisa kirim gift/komen (!lampu, !bos, !pocong, !bantu) saat shift dimulai.'
          : 'Mode TikTok Live Interaktif dimatikan.',
        3600,
      );
    });
    let started = false;
    const startFromHome=(entrance?:SideChapter)=>{
      if (started) return;
      started = true;
      startBtn.disabled = true;
      this.vibrate(20);
      const cfg = readFormConfig();
      trackCommercialEvent('shift_start', { episode: Boolean(cfg.episodeMode), mode: cfg.gameMode || 'normal' });
      this.modalLayer.innerHTML = '';
      if(entrance)cfg.episodeMode=true;
      this.callbacks.onStartGame(cfg,entrance);
    };
    screen.querySelector('#lt-quick-classic')?.addEventListener('click', () => {
      const styleSelect = screen.querySelector<HTMLSelectElement>('#lt20-play-style');
      if (styleSelect) styleSelect.value = 'classic';
      selectedGameMode = 'normal';
      startFromHome();
    });
    screen.querySelector('#lt-quick-daily')?.addEventListener('click', () => {
      const styleSelect = screen.querySelector<HTMLSelectElement>('#lt20-play-style');
      if (styleSelect) styleSelect.value = 'classic';
      selectedGameMode = 'daily';
      startFromHome();
    });
    screen.querySelector('#lt-android-unlock-btn')?.addEventListener('click', () => {
      openAndroidStoreModal({
        onToast: (msg) => this.showToast(msg, 3600),
        onUnlocked: () => {
          screen.querySelector('#lt-android-unlock-btn')?.remove();
          renderCareerAndShop();
        },
      });
    });
    startBtn.addEventListener('click',()=>startFromHome());
    for(const id of sideChapters)screen.querySelector('#lt-start-'+id)?.addEventListener('click',()=>startFromHome(id));

    dossierBtn.addEventListener('click', () => {
      this.vibrate(12);
      readFormConfig();
      this.openDossierModal(discoveredIds);
    });
  }

  private closeActiveOverlay(): void {
    const cleanup = this.activeOverlayCleanup;
    this.activeOverlayCleanup = null;
    cleanup?.();
  }

  private mountModalOverlay(
    modal: HTMLElement,
    labelledById: string,
    initialFocusTarget?: HTMLElement | null
  ): () => void {
    this.closeActiveOverlay();
    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', labelledById);
    this.modalLayer.appendChild(modal);

    let closed = false;
    const onPointerDown = (e: Event) => e.stopPropagation();
    const onBackdropClick = (e: MouseEvent) => {
      if (e.target === modal) close();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.getElementById('lt-session-modal')) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        close();
        return;
      }
      const target = e.target;
      const isEditable =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement;
      if (
        !isEditable &&
        ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyC', 'KeyF', 'KeyU', 'KeyE', 'KeyR', 'KeyQ', 'KeyX'].includes(
          e.code
        )
      ) {
        e.stopPropagation();
      }
    };

    const close = () => {
      if (closed) return;
      closed = true;
      modal.removeEventListener('pointerdown', onPointerDown);
      modal.removeEventListener('click', onBackdropClick);
      window.removeEventListener('keydown', onKeyDown, true);
      if (this.activeOverlayCleanup === close) {
        this.activeOverlayCleanup = null;
      }
      modal.remove();
      this.callbacks.onOverlayToggle?.(false);
      if (previousFocus && previousFocus.isConnected) {
        previousFocus.focus();
      }
    };

    modal.addEventListener('pointerdown', onPointerDown);
    modal.addEventListener('click', onBackdropClick);
    window.addEventListener('keydown', onKeyDown, true);
    this.activeOverlayCleanup = close;
    this.callbacks.onOverlayToggle?.(true);
    queueMicrotask(() => {
      if (!closed && modal.isConnected && initialFocusTarget?.isConnected) {
        initialFocusTarget.focus();
      }
    });
    return close;
  }

  private openDossierModal(discoveredIds: string[]): void {
    const discoveredSet = new Set(discoveredIds);
    const modal = document.createElement('div');
    modal.className = 'lt-dossier-overlay interactive-ui';

    const renderList = (revealAll: boolean) => {
      if (this.anomaliesList.length === 0) {
        return `<div class="lt-dossier-empty">Data anomali sedang dimuat oleh departemen HRD...</div>`;
      }
      return this.anomaliesList
        .map((anom, idx) => {
          const unlocked = revealAll || discoveredSet.has(anom.id);
          const catBadge = anom.category.toUpperCase();
          return `
            <div class="lt-dossier-item ${unlocked ? 'is-unlocked' : 'is-locked'}">
              <div class="lt-dossier-item-head">
                <span class="lt-dossier-num">#${String(idx + 1).padStart(2, '0')}</span>
                <span class="lt-dossier-cat lt-cat-${anom.category}">${catBadge}</span>
                <span class="lt-dossier-status">${unlocked ? '✅ TERCATAT' : '🔒 RAHASIA HRD'}</span>
              </div>
              <div class="lt-dossier-item-title">
                ${unlocked ? this.escapeHtml(anom.title) : '??? [ANOMALI BELUM DITEMUKAN]'}
              </div>
              <div class="lt-dossier-item-desc">
                ${
                  unlocked
                    ? this.escapeHtml(anom.description)
                    : 'Temukan kejanggalan ini saat lembur di kantor untuk membuka arsip HRD.'
                }
              </div>
            </div>
          `;
        })
        .join('');
    };

    let spoilerUnlocked = false;

    modal.innerHTML = `
      <div class="lt-dossier-box">
        <div class="lt-dossier-header">
          <div>
            <div class="lt-title-badge">DOKUMEN RAHASIA INTERNAL // <span translate="no">${this.escapeHtml(this.currentConfig.companyName)}</span></div>
            <h3 id="lt-dossier-title">📁 ARSIP KAMUS ANOMALI KANTOR (${discoveredSet.size} / ${Math.max(this.anomaliesList.length, 80)})</h3>
          </div>
          <div class="lt-dossier-header-btns">
            <button id="lt-btn-toggle-spoiler" class="lt-btn lt-btn-small">👁️ Intip Semua Spoiler</button>
            <button id="lt-btn-close-dossier" class="lt-btn lt-btn-small lt-btn-danger">✕ Tutup</button>
          </div>
        </div>
        <div id="lt-dossier-grid" class="lt-dossier-grid">
          ${renderList(false)}
        </div>
      </div>
    `;

    const gridEl = modal.querySelector('#lt-dossier-grid') as HTMLElement;
    const spoilerBtn = modal.querySelector('#lt-btn-toggle-spoiler') as HTMLButtonElement;
    const closeBtn = modal.querySelector('#lt-btn-close-dossier') as HTMLButtonElement;
    const closeDossier = this.mountModalOverlay(modal, 'lt-dossier-title', closeBtn);

    spoilerBtn.addEventListener('click', () => {
      spoilerUnlocked = !spoilerUnlocked;
      spoilerBtn.textContent = spoilerUnlocked ? '🙈 Sembunyikan Spoiler' : '👁️ Intip Semua Spoiler';
      gridEl.innerHTML = renderList(spoilerUnlocked);
    });

    closeBtn.addEventListener('click', closeDossier);
  }

  // ============================================================================
  // 2. IN-GAME HUD (COMPACT MOBILE + ANALOG JOYSTICK + ACTION CLUSTER + CAMERA)
  // ============================================================================
  public getStartConfig():CustomConfig { return this.readHomeConfig?.()??{...this.currentConfig}; }

  public showHUD(state: GameState, config: CustomConfig): void {
    this.hudInputLifetime?.abort(); this.hudInputLifetime=new AbortController();
    this.sidakActive = Boolean(state.sidakActive);
    this.joyAutoSprinting = false;
    this.hudDrawerOpen = false;
    this.cameraModeReady = false;
    this.cameraModeReadyOverride = null;
    this.currentConfig = { ...config };
    if (config.graphicsQuality) {
      this.graphicsQuality = config.graphicsQuality;
    }
    if (!this.minimapUserToggled) {
      this.minimapCollapsed = window.innerWidth <= 480;
    }
    this.closeActiveOverlay();
    this.modalLayer.innerHTML = '';

    if (this.hudContainer) {
      this.hudContainer.remove();
    }

    const maxCam = state.activePerks?.includes('perk_kamera_pro') ? 4 : 2;
    const radioDef = RADIO_STATIONS[state.radioStationIndex ?? 1] || RADIO_STATIONS[0];

    const hud = document.createElement('div');
    hud.className = 'lt-hud';
    hud.innerHTML = `
      <!-- Sanity Low Vignette Red Pulse (behind HUD text/controls) -->
      <div id="lt-sanity-vignette" class="lt-sanity-vignette"></div>

      <!-- Top Bar: Left LED Lift & Compact Bars | Right Collapsible Checklist & Quick Settings -->
      <div class="lt-hud-top">
        <div class="lt-hud-left">
          <div class="lt-cctv-pill-row">
            <div class="lt-cctv-pill">
              <span class="lt-rec-dot"></span>
              <span id="lt-hud-mode-badge">SHIFT NORMAL</span>
            </div>
            <div id="lt-hud-bonus-rp" class="lt-bonus-pill">💰 +Rp 0</div>
            <div id="lt-hud-combo-pill" class="lt-combo-pill" style="display: none;">🔥 COMBO x1</div>
            <div id="lt-hud-seed" class="lt-seed-pill" style="display: ${state.challengeSeed ? 'inline-flex' : 'none'};">
              🎲 #${this.escapeHtml(state.challengeSeed || '')}
            </div>
          </div>

          <div class="lt-led-board">
            <div class="lt-led-floor-wrap">
              <span class="lt-led-arrow">▼</span>
              <span id="lt-hud-floor" class="lt-led-floor">LANTAI ${state.floor}</span>
            </div>
            <div id="lt-hud-time" class="lt-led-time">${this.escapeHtml(state.timeString)} WIB</div>
          </div>

          <div class="lt-bars-box">
            <div class="lt-bar-row">
              <div class="lt-bar-label">
                <span>🧠 KEWARASAN</span>
                <span id="lt-hud-sanity-val">${Math.round(state.sanity)}%</span>
              </div>
              <div class="lt-bar-track">
                <div id="lt-hud-sanity-bar" class="lt-bar-fill lt-bar-sanity" style="width: ${Math.max(0, Math.min(100, state.sanity))}%"></div>
              </div>
            </div>

            <div class="lt-bar-row">
              <div class="lt-bar-label">
                <span>🧋 KAFEIN KOPI</span>
                <span id="lt-hud-caffeine-val">${Math.round(state.caffeine)}%</span>
              </div>
              <div class="lt-bar-track">
                <div id="lt-hud-caffeine-bar" class="lt-bar-fill lt-bar-caffeine" style="width: ${Math.max(0, Math.min(100, state.caffeine))}%"></div>
              </div>
            </div>
          </div>

          <!-- EMF Detector 0-5 & Mode Senter Status -->
          <div class="lt-sensor-box">
            <div class="lt-emf-wrap" title="EMF Detector: Mendekat ke sumber anomali menaikkan sinyal ke level 3-5">
              <span class="lt-emf-lbl">📶 EMF <strong id="lt-emf-val">0</strong></span>
              <div id="lt-emf-meter" class="lt-emf-meter" aria-label="EMF Detector 0 sampai 5">
                <span class="lt-emf-bar is-g" data-level="1"></span>
                <span class="lt-emf-bar is-g" data-level="2"></span>
                <span class="lt-emf-bar is-y" data-level="3"></span>
                <span class="lt-emf-bar is-y" data-level="4"></span>
                <span class="lt-emf-bar is-r" data-level="5"></span>
              </div>
            </div>
            <span id="lt-hud-flash-mode" class="lt-flash-mode-pill is-normal">🔦 PUTIH</span>
          </div>

          <div id="lt-hud-buffs" class="lt-buffs-row"></div>
        </div>

        <div id="lt-hud-right" class="lt-hud-right is-compact-collapsed">
          <div class="lt-hud-drawer-head interactive-ui">
            <span id="lt-hud-drawer-summary" class="lt-hud-drawer-summary">${document.body.classList.contains('is-terminal23')?'TERMINAL':document.body.classList.contains('is-bus22')?'BUS':'LT.'+state.floor} · 🔦 · 📸${state.cameraBattery ?? maxCam}/${maxCam}</span>
            <button id="lt-hud-drawer-toggle" class="lt-hud-drawer-toggle" type="button" aria-expanded="false">
              🧰 Alat ▾
            </button>
          </div>
          <div id="lt-hud-right-drawer" class="lt-hud-right-drawer">
            <div class="lt-hud-toolbar interactive-ui">
              <button id="lt-hud-btn-photo" class="lt-tool-btn lt-tool-photo" title="Kamera Bukti HRD (Tombol C)">
                📸 Foto [C]: ${state.cameraBattery ?? maxCam}/${maxCam}
              </button>
              <button id="lt-hud-btn-flashlight" class="lt-tool-btn is-active" title="Toggle Senter Putih (Tombol F)">
                🔦 PUTIH
              </button>
              <button id="lt-hud-btn-uv" class="lt-tool-btn lt-tool-uv" title="Toggle Senter UV Rahasia (Tombol U)">
                🔮 UV [U]
              </button>
              <button id="lt-hud-btn-radio" class="lt-tool-btn lt-tool-radio ${radioDef.index > 0 ? 'is-on' : ''}" title="Ganti Stasiun Radio Kantor (Tombol R)">
                📻 ${this.escapeHtml(radioDef.shortName)} [R]
              </button>
              <button id="lt-hud-btn-mute" class="lt-tool-btn" title="Mute / Unmute Suara">
                ${this.isAudioMuted ? '🔇' : '🔊'}
              </button>
              <button id="lt-hud-btn-settings" class="lt-tool-btn" title="Pengaturan Sensitivitas & Layar">
                ⚙️
              </button>
            </div>

            <div class="lt-checklist-card interactive-ui">
              <div class="lt-checklist-head">
                <span class="lt-checklist-title">📖 JURNAL SHIFT</span>
                <button id="lt-checklist-toggle" class="lt-checklist-toggle-btn">
                  Buka [J]
                </button>
              </div>
              <div id="lt-checklist-body" class="lt-checklist-body" style="display: ${this.checklistCollapsed ? 'none' : 'block'};">
                <div id="lt-task-step1" class="lt-checklist-item">
                  [ ] 1. Revisi di Laptop Meja Kerja
                </div>
                <div id="lt-task-step2" class="lt-checklist-item">
                  [👁️] 2. Cek Anomali / Foto Bukti [C]
                </div>
                <div id="lt-task-step3" class="lt-checklist-item lt-checklist-decision">
                  [🚪] 3. <strong>Lift Turun</strong> (Aman) / <strong>Pintu Darurat</strong> (Anomali)
                </div>
              </div>
            </div>

            <div class="lt-minimap-card interactive-ui">
              <div class="lt-minimap-head">
                <span class="lt-minimap-title">${text('Denah sekitar','Nearby map')}</span>
                <button id="lt-minimap-toggle" class="lt-checklist-toggle-btn" type="button" aria-expanded="${!this.minimapCollapsed}">
                  ${this.minimapCollapsed ? '▾ Buka' : '▴ Tutup'}
                </button>
              </div>
              <div id="lt-minimap-body" class="lt-minimap-body" style="display: ${this.minimapCollapsed ? 'none' : 'flex'};">
                <canvas id="lt-minimap-canvas" class="lt-minimap-canvas" width="180" height="146" aria-label="${text('Denah sekitar pemain','Map of your surroundings')}"></canvas>
                <div class="lt-minimap-legend" translate="no">▲ ${text('Kamu','You')} · ▪ ${text('Pintu','Door')} · ↑ ${text('Utara','North')}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Sidak CCTV Pak Bos Warning Banner -->
      <div id="lt-sidak-banner" class="lt-sidak-banner" style="display: none;">
        <span class="lt-sidak-text">🚨 SIDAK CCTV PAK BOS — JANGAN LARI!</span>
        <span id="lt-sidak-sec" class="lt-sidak-sec">7s</span>
      </div>

      <!-- Center Crosshair, Viewfinder Framing Cue & Dynamic Interact Prompt -->
      <div id="lt-center-reticle" class="lt-center-reticle">
        <div id="lt-cam-reticle-ring" class="lt-cam-reticle-ring" aria-hidden="true">
          <span class="lt-cam-rc lt-cam-rc-tl"></span>
          <span class="lt-cam-rc lt-cam-rc-tr"></span>
          <span class="lt-cam-rc lt-cam-rc-bl"></span>
          <span class="lt-cam-rc lt-cam-rc-br"></span>
        </div>
        <div id="lt-crosshair" class="lt-crosshair"></div>
        <div id="lt-cam-reticle-tag" class="lt-cam-reticle-tag">📸 BIDIK OBJEK ANEH</div>
        <div id="lt-interact-prompt" class="lt-interact-prompt interactive-ui" style="display: none;">
          <div id="lt-interact-label" class="lt-interact-label">Objek Kantor</div>
          <button id="lt-interact-btn" class="lt-interact-hint">[Tap / E] Interaksi</button>
        </div>
      </div>

      <!-- Bottom Ergonomic Mobile Controls: Left 360° Analog Joystick + Right Circular Action Cluster -->
      <div id="lt-touch-controls" class="lt-touch-controls interactive-ui" style="display: ${this.touchControlsVisible ? 'flex' : 'none'};">
        <!-- Left Analog Virtual Joystick -->
        <div id="lt-joystick-zone" class="lt-joystick-zone">
          <div id="lt-joystick-base" class="lt-joystick-base">
            <div id="lt-joystick-knob" class="lt-joystick-knob"></div>
          </div>
          <div class="lt-joystick-caption">GESER JALAN / LARI</div>
        </div>

        <!-- Right Ergonomic Action Buttons -->
        <div class="lt-mobile-actions">
          <div class="lt-mobile-sub-row">
            <button id="lt-touch-sprint" class="lt-mob-btn lt-mob-sprint" type="button" title="Tahan atau Tap untuk Lari Cepat">
              <span class="lt-mob-icon">🏃</span>
              <span class="lt-mob-lbl">LARI</span>
            </button>
            <button id="lt-touch-flashlight" class="lt-mob-btn lt-mob-flash is-on" type="button" title="Nyalakan/Matikan Senter [F]">
              <span class="lt-mob-icon">🔦</span>
              <span class="lt-mob-lbl">SENTER</span>
            </button>
            <button id="lt-touch-uv" class="lt-mob-btn lt-mob-uv" type="button" title="Senter UV Rahasia [U]">
              <span class="lt-mob-icon">🔮</span>
              <span class="lt-mob-lbl">UV</span>
            </button>
            <button id="lt-touch-photo" class="lt-mob-btn lt-mob-photo" type="button" title="Jepret Foto Bukti Anomali HRD [C]">
              <span class="lt-mob-icon">📸</span>
              <span id="lt-touch-photo-lbl" class="lt-mob-lbl">FOTO (${state.cameraBattery ?? maxCam})</span>
            </button>
          </div>
          <div class="lt-mobile-main-row">
            <button id="lt-touch-turn180" class="lt-mob-btn lt-mob-turn180" type="button" title="Putar Balik 180° Cepat (Shortcut [Q])">
              <span class="lt-mob-icon">↩️</span>
              <span class="lt-mob-lbl">180°</span>
            </button>
            <button id="lt-touch-interact" class="lt-mob-btn lt-mob-interact" type="button">
              <span class="lt-mob-icon">🖐️</span>
              <span id="lt-touch-interact-lbl" class="lt-mob-lbl">INTERAKSI</span>
            </button>
          </div>
        </div>
      </div>
    `;

    this.root.insertBefore(hud, this.notifLayer);
    this.hudContainer = hud;

    // Cache elements
    this.sanityVignetteEl = hud.querySelector('#lt-sanity-vignette');
    this.floorLedEl = hud.querySelector('#lt-hud-floor');
    this.timeLedEl = hud.querySelector('#lt-hud-time');
    this.modeBadgeEl = hud.querySelector('#lt-hud-mode-badge');
    this.bonusRpEl = hud.querySelector('#lt-hud-bonus-rp');
    this.comboPillEl = hud.querySelector('#lt-hud-combo-pill');
    this.seedPillEl = hud.querySelector('#lt-hud-seed');
    this.buffsRowEl = hud.querySelector('#lt-hud-buffs');
    this.sanityBarEl = hud.querySelector('#lt-hud-sanity-bar');
    this.sanityValEl = hud.querySelector('#lt-hud-sanity-val');
    this.caffeineBarEl = hud.querySelector('#lt-hud-caffeine-bar');
    this.caffeineValEl = hud.querySelector('#lt-hud-caffeine-val');
    this.emfMeterEl = hud.querySelector('#lt-emf-meter');
    this.emfValEl = hud.querySelector('#lt-emf-val');
    this.flashModePillEl = hud.querySelector('#lt-hud-flash-mode');
    this.sidakBannerEl = hud.querySelector('#lt-sidak-banner');
    this.sidakSecEl = hud.querySelector('#lt-sidak-sec');
    this.checklistBodyEl = hud.querySelector('#lt-checklist-body');
    this.checklistToggleBtn = hud.querySelector('#lt-checklist-toggle');
    this.minimapBodyEl = hud.querySelector('#lt-minimap-body');
    this.minimapToggleBtnEl = hud.querySelector('#lt-minimap-toggle');
    this.minimapCanvasEl = hud.querySelector('#lt-minimap-canvas');
    this.taskStep1El = hud.querySelector('#lt-task-step1');
    this.taskStep2El = hud.querySelector('#lt-task-step2');
    this.taskStep3El = hud.querySelector('#lt-task-step3');
    this.hudRightEl = hud.querySelector('#lt-hud-right');
    this.hudDrawerToggleBtnEl = hud.querySelector('#lt-hud-drawer-toggle');
    this.hudDrawerSummaryEl = hud.querySelector('#lt-hud-drawer-summary');
    this.joystickBaseEl = hud.querySelector('#lt-joystick-base');
    this.centerReticleEl = hud.querySelector('#lt-center-reticle');
    this.crosshairEl = hud.querySelector('#lt-crosshair');
    this.interactPromptEl = hud.querySelector('#lt-interact-prompt');
    this.interactLabelEl = hud.querySelector('#lt-interact-label');
    this.interactHintEl = hud.querySelector('#lt-interact-btn');
    this.flashlightBtnEl = hud.querySelector('#lt-hud-btn-flashlight');
    this.uvBtnEl = hud.querySelector('#lt-hud-btn-uv');
    this.radioBtnEl = hud.querySelector('#lt-hud-btn-radio');
    this.muteBtnEl = hud.querySelector('#lt-hud-btn-mute');
    this.photoHudBtnEl = hud.querySelector('#lt-hud-btn-photo');
    this.touchControlsEl = hud.querySelector('#lt-touch-controls');
    this.touchInteractBtnEl = hud.querySelector('#lt-touch-interact');
    this.touchTurn180BtnEl = hud.querySelector('#lt-touch-turn180');
    this.touchPhotoBtnEl = hud.querySelector('#lt-touch-photo');
    this.touchFlashBtnEl = hud.querySelector('#lt-touch-flashlight');
    this.touchUvBtnEl = hud.querySelector('#lt-touch-uv');
    this.touchSprintBtnEl = hud.querySelector('#lt-touch-sprint');

    this.lastFloor = -1;
    this.lastTimeStr = '';
    this.lastSanity = -1;
    this.lastSanityLow = null;
    this.lastSanityCritical = null;
    this.lastCaffeine = -1;
    this.lastTaskCompleted = null;
    this.lastBonusRp = -1;
    this.lastCameraBattery = -1;
    this.lastMaxCameraBattery = -1;
    this.lastSpeedBuffSec = -1;
    this.lastStressShield = null;
    this.lastJimatActive = null;
    this.lastGameMode = null;
    this.lastRadioStationIndex = -1;
    this.lastChallengeSeed = '';
    this.lastEmfLevel = -1;
    this.lastFlashlightMode = null;
    this.lastCorrectStreak = -1;
    this.lastSidakActive = null;
    this.lastSidakSec = -1;
    this.lastMinimapX = Number.NaN;
    this.lastMinimapZ = Number.NaN;
    this.lastMinimapYaw = Number.NaN;
    this.lastMinimapTask = null;

    this.bindHudEvents(hud);
    this.updateHUD(state, config);
  }

  private bindHudEvents(hud: HTMLElement): void {
    this.hudInputLifetime ??= new AbortController();
    const hudInputSignal=this.hudInputLifetime.signal;
    const flashBtn = hud.querySelector('#lt-hud-btn-flashlight') as HTMLButtonElement;
    const uvBtn = hud.querySelector('#lt-hud-btn-uv') as HTMLButtonElement;
    const radioBtn = hud.querySelector('#lt-hud-btn-radio') as HTMLButtonElement;
    const muteBtn = hud.querySelector('#lt-hud-btn-mute') as HTMLButtonElement;
    const photoBtn = hud.querySelector('#lt-hud-btn-photo') as HTMLButtonElement;
    const settingsBtn = hud.querySelector('#lt-hud-btn-settings') as HTMLButtonElement;
    const interactBtn = hud.querySelector('#lt-interact-btn') as HTMLButtonElement;

    const toggleFlash = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      this.vibrate(14);
      this.isFlashlightOn = !this.isFlashlightOn;
      this.flashlightMode = this.isFlashlightOn ? 'normal' : 'off';
      this.updateFlashlightButtonUI();
      this.callbacks.onToggleFlashlight();
    };

    const toggleUv = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      this.vibrate(16);
      this.flashlightMode = this.flashlightMode === 'uv' ? 'normal' : 'uv';
      this.isFlashlightOn = true;
      this.updateFlashlightButtonUI();
      this.callbacks.onToggleUvLight?.();
    };

    flashBtn?.addEventListener('click', toggleFlash);
    this.touchFlashBtnEl?.addEventListener('click', toggleFlash);
    uvBtn?.addEventListener('click', toggleUv);
    this.touchUvBtnEl?.addEventListener('click', toggleUv);

    radioBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.vibrate(12);
      const res = this.callbacks.onSwitchRadio?.();
      if (res && typeof res.index === 'number') {
        this.updateRadioButtonUI(res.index);
      }
    });

    const triggerPhoto = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      this.vibrate(22);
      this.callbacks.onTakePhoto?.();
    };

    photoBtn?.addEventListener('click', triggerPhoto);
    this.touchPhotoBtnEl?.addEventListener('click', triggerPhoto);

    muteBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.vibrate(10);
      if (this.callbacks.onToggleMute) {
        this.isAudioMuted = this.callbacks.onToggleMute();
      } else {
        this.isAudioMuted = !this.isAudioMuted;
      }
      if (this.muteBtnEl) {
        this.muteBtnEl.textContent = this.isAudioMuted ? '🔇' : '🔊';
      }
    });

    settingsBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.vibrate(12);
      this.openSettingsModal();
    });

    const syncActiveWaPopup = () => {
      const activeWa = this.notifLayer.querySelector('.lt-wa-popup.is-visible') as HTMLElement | null;
      if (activeWa) {
        this.positionWaPopup(activeWa);
      }
    };

    this.checklistToggleBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (this.callbacks.onOpenJournal) { this.callbacks.onOpenJournal(); return; }
      this.checklistCollapsed = !this.checklistCollapsed;
      if (this.checklistBodyEl) {
        this.checklistBodyEl.style.display = this.checklistCollapsed ? 'none' : 'block';
      }
      if (this.checklistToggleBtn) {
        this.checklistToggleBtn.textContent = this.checklistCollapsed ? '▾ Buka' : '▴ Ringkas';
      }
      syncActiveWaPopup();
    });

    this.minimapToggleBtnEl?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.vibrate(10);
      this.minimapUserToggled = true;
      this.minimapCollapsed = !this.minimapCollapsed;
      if (this.minimapBodyEl) {
        this.minimapBodyEl.style.display = this.minimapCollapsed ? 'none' : 'flex';
      }
      if (this.minimapToggleBtnEl) {
        this.minimapToggleBtnEl.textContent = this.minimapCollapsed ? '▾ Buka' : '▴ Tutup';
        this.minimapToggleBtnEl.setAttribute('aria-expanded', String(!this.minimapCollapsed));
      }
      if (!this.minimapCollapsed) {
        this.lastMinimapX = Number.NaN;
      }
      syncActiveWaPopup();
    });

    this.hudDrawerToggleBtnEl?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.vibrate(10);
      this.hudDrawerOpen = !this.hudDrawerOpen;
      if (this.hudRightEl) {
        this.hudRightEl.classList.toggle('is-compact-open', this.hudDrawerOpen);
        this.hudRightEl.classList.toggle('is-compact-collapsed', !this.hudDrawerOpen);
      }
      if (this.hudDrawerToggleBtnEl) {
        this.hudDrawerToggleBtnEl.textContent = this.hudDrawerOpen ? '🧰 Alat ▴' : '🧰 Alat ▾';
        this.hudDrawerToggleBtnEl.setAttribute('aria-expanded', String(this.hudDrawerOpen));
      }
      if (this.hudDrawerOpen && !this.minimapCollapsed) {
        this.lastMinimapX = Number.NaN;
      }
      syncActiveWaPopup();
    });

    const triggerInteract = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      this.vibrate(18);
      this.callbacks.onTriggerInteract();
    };

    interactBtn?.addEventListener('click', triggerInteract);
    const touchInteract=this.touchInteractBtnEl;
    touchInteract?.addEventListener('touchend',event=>{
      // Browsers can omit the click when another finger is holding the joystick.
      event.preventDefault();
      const landed=Array.from(event.changedTouches).some(t=>touchInteract.contains(document.elementFromPoint(t.clientX,t.clientY)));
      if(landed)triggerInteract(event);
    },{passive:false});
    touchInteract?.addEventListener('click', triggerInteract);

    this.touchTurn180BtnEl?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.vibrate(14);
      this.callbacks.onQuickTurn180?.();
    });

    // Sprint button on mobile (toggle or hold)
    this.touchSprintBtnEl?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.vibrate(12);
      this.isSprinting = !this.isSprinting;
      this.touchSprintBtnEl?.classList.toggle('is-on', this.isSprinting);
      this.callbacks.onToggleSprint?.(this.isSprinting);
    });

    // Bind Multi-Touch 360° Virtual Analog Joystick
    const joyZone = hud.querySelector('#lt-joystick-zone') as HTMLElement | null;
    const joyBase = hud.querySelector('#lt-joystick-base') as HTMLElement | null;
    const joyKnob = hud.querySelector('#lt-joystick-knob') as HTMLElement | null;

    if (joyZone && joyBase && joyKnob) {
      let activeTouchId: number | null = null;
      let isMouseDragging = false;
      let centerX = 0;
      let centerY = 0;
      let maxRadius = 44;

      const syncJoystickGeometry = () => {
        const rect = joyBase.getBoundingClientRect();
        centerX = rect.left + rect.width / 2;
        centerY = rect.top + rect.height / 2;
        if (rect.width > 0) {
          maxRadius = Math.max(24, rect.width / 2 - 8);
        }
      };

      const updateJoystickVector = (clientX: number, clientY: number) => {
        const dx = clientX - centerX;
        const dy = clientY - centerY;
        const dist = Math.hypot(dx, dy);
        const clampedDist = Math.min(dist, maxRadius);
        const angle = Math.atan2(dy, dx);

        const knobX = Math.cos(angle) * clampedDist;
        const knobY = Math.sin(angle) * clampedDist;
        joyKnob.style.transform = `translate(calc(-50% + ${knobX}px), calc(-50% + ${knobY}px))`;

        // Normalize to [-1..1]; screen Y is down, so forward is -dy
        const normX = Math.abs(knobX) < 4 ? 0 : knobX / maxRadius;
        const normY = Math.abs(knobY) < 4 ? 0 : -knobY / maxRadius;

        this.callbacks.onMobileMove?.(normX, normY);

        // Auto-sprint when joystick pulled near edge — suppressed during Sidak CCTV so mobile thumb walk stays safe
        const autoSprint = !this.sidakActive && dist > maxRadius * 0.88;
        joyBase.classList.toggle('is-sprinting', autoSprint);
        if (autoSprint) {
          if (!this.joyAutoSprinting && !this.isSprinting) {
            this.joyAutoSprinting = true;
            this.callbacks.onToggleSprint?.(true);
          }
        } else if (this.joyAutoSprinting) {
          this.joyAutoSprinting = false;
          if (!this.isSprinting) {
            this.callbacks.onToggleSprint?.(false);
          }
        }
      };

      const resetJoystick = () => {
        activeTouchId = null;
        isMouseDragging = false;
        joyKnob.style.transform = 'translate(-50%, -50%)';
        joyBase.classList.remove('is-active', 'is-sprinting');
        this.callbacks.onMobileMove?.(0, 0);
        if (this.joyAutoSprinting) {
          this.joyAutoSprinting = false;
          if (!this.isSprinting) {
            this.callbacks.onToggleSprint?.(false);
          }
        }
      };

      joyZone.addEventListener(
        'touchstart',
        (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (activeTouchId !== null) return;
          const touch = e.changedTouches[0];
          if (!touch) return;
          activeTouchId = touch.identifier;
          syncJoystickGeometry();
          joyBase.classList.add('is-active');
          this.vibrate(10);
          updateJoystickVector(touch.clientX, touch.clientY);
        },
        { passive: false }
      );

      joyZone.addEventListener(
        'touchmove',
        (e) => {
          if (activeTouchId === null) return;
          e.preventDefault();
          e.stopPropagation();
          for (let i = 0; i < e.changedTouches.length; i++) {
            const t = e.changedTouches[i];
            if (t.identifier === activeTouchId) {
              updateJoystickVector(t.clientX, t.clientY);
              break;
            }
          }
        },
        { passive: false }
      );

      const handleTouchEnd = (e: TouchEvent) => {
        if (activeTouchId === null) return;
        for (let i = 0; i < e.changedTouches.length; i++) {
          if (e.changedTouches[i].identifier === activeTouchId) {
            e.preventDefault();
            e.stopPropagation();
            resetJoystick();
            break;
          }
        }
      };

      joyZone.addEventListener('touchend', handleTouchEnd, { passive: false });
      joyZone.addEventListener('touchcancel', handleTouchEnd, { passive: false });

      // Mouse fallback for desktop trackpad / testing
      joyZone.addEventListener('mousedown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        isMouseDragging = true;
        syncJoystickGeometry();
        joyBase.classList.add('is-active');
        updateJoystickVector(e.clientX, e.clientY);
      });

      window.addEventListener('mousemove', (e) => {
        if (!isMouseDragging) return;
        updateJoystickVector(e.clientX, e.clientY);
      }, {signal:hudInputSignal});

      window.addEventListener('mouseup', () => {
        if (isMouseDragging) {
          resetJoystick();
        }
      }, {signal:hudInputSignal});
    }
  }

  private openSettingsModal(): void {
    const existing = document.getElementById('lt-settings-modal');
    if (existing) {
      this.closeActiveOverlay();
      return;
    }

    const isPortrait = window.innerHeight > window.innerWidth;
    const currentRadio =
      RADIO_STATIONS[Math.max(0, this.lastRadioStationIndex)] || RADIO_STATIONS[1];
    const modal = document.createElement('div');
    modal.id = 'lt-settings-modal';
    modal.className = 'lt-dossier-overlay interactive-ui';
    modal.innerHTML = `
      <div class="lt-settings-box">
        <div class="lt-dossier-header">
          <div>
            <div class="lt-title-badge">PENGATURAN KONTROL & AUDIO</div>
            <h3 id="lt-settings-title">⚙️ PENGATURAN LEMBUR</h3>
          </div>
          <button id="lt-settings-close" class="lt-btn lt-btn-small lt-btn-danger">✕ Tutup</button>
        </div>
        <div class="lt-settings-body">
          <div class="lt-setting-row">
            <label>🎯 Sensitivitas Geser Kamera: <strong id="lt-sens-val">${this.lookSensitivity.toFixed(1)}x</strong></label>
            <input id="lt-sens-slider" type="range" min="0.4" max="2.2" step="0.1" value="${this.lookSensitivity}" class="lt-slider" />
          </div>

          <div class="lt-setting-row">
            <label>🎨 Kualitas Grafis 3D & Efek Cahaya:</label>
            <div class="lt-quality-group" id="lt-quality-group">
              <button type="button" data-quality="low" class="lt-quality-btn ${this.graphicsQuality === 'low' ? 'is-active' : ''}">
                🔋 Hemat Baterai
              </button>
              <button type="button" data-quality="medium" class="lt-quality-btn ${this.graphicsQuality === 'medium' ? 'is-active' : ''}">
                ⚖️ Standar
              </button>
              <button type="button" data-quality="high" class="lt-quality-btn ${this.graphicsQuality === 'high' ? 'is-active' : ''}">
                ✨ Ultra
              </button>
            </div>
            <p style="margin-top: 9px; color: #94a3b8; font-size: 11px; line-height: 1.6;">
              Standar: hujan jendela & suasana sinematik. Ultra: tambah bayangan senter.
              Pilih Hemat Baterai agar permainan lebih ringan.
            </p>
          </div>

          <div class="lt-setting-row">
            <label>📻 Radio Kantor Malam ([R]):</label>
            <button id="lt-settings-radio-btn" class="lt-btn lt-btn-small">
              📻 ${this.escapeHtml(currentRadio.name)} (Tap Ganti)
            </button>
          </div>

          <div class="lt-setting-row">
            <label>📱 Tombol & Analog Joystick di Layar:</label>
            <button id="lt-toggle-touch-btn" class="lt-btn lt-btn-small">
              ${this.touchControlsVisible ? '✅ AKTIF (Mode Mobile/Trackpad)' : '❌ SEMBUNYI (Mode PC)'}
            </button>
          </div>

          <div class="lt-setting-row">
            <label>🔊 Efek Suara & Ambient Kantor:</label>
            <button id="lt-toggle-audio-btn" class="lt-btn lt-btn-small">
              ${this.isAudioMuted ? '🔇 SUARA DIMATIKAN (MUTE)' : '🔊 SUARA MENYALA'}
            </button>
          </div>

          <div class="lt-setting-info">
            📐 Orientasi Layar Saat Ini: <strong>${isPortrait ? '📱 Portrait (Vertikal - FOV Otomatis Diperluas)' : '📲 Landscape (Horizontal - Layar Lebar)'}</strong><br/>
            💡 <em>Tips Kontrol:</em> Di PC tekan <strong>[Q] / [X]</strong> (atau tap <strong>↩️ 180°</strong>) untuk putar balik, <strong>[F]</strong> untuk Senter Putih, dan <strong>[U]</strong> (atau tap <strong>🔮 UV</strong>) untuk Senter UV Rahasia! Tap langsung objek 3D (Laptop, Telepon Meja, Loker, Mas Dika IT, Mpus Oren, Radio, Kopi, Vending, Lift, Pintu Darurat).
          </div>
        </div>
      </div>
    `;

    const closeBtn = modal.querySelector('#lt-settings-close') as HTMLButtonElement;
    const closeSettings = this.mountModalOverlay(modal, 'lt-settings-title', closeBtn);
    const sensSlider = modal.querySelector('#lt-sens-slider') as HTMLInputElement;
    const sensVal = modal.querySelector('#lt-sens-val') as HTMLElement;
    const qualityBtns = modal.querySelectorAll<HTMLButtonElement>('[data-quality]');
    const radioSettingsBtn = modal.querySelector('#lt-settings-radio-btn') as HTMLButtonElement;
    const touchBtn = modal.querySelector('#lt-toggle-touch-btn') as HTMLButtonElement;
    const audioBtn = modal.querySelector('#lt-toggle-audio-btn') as HTMLButtonElement;

    closeBtn.addEventListener('click', closeSettings);

    sensSlider.addEventListener('input', () => {
      this.lookSensitivity = parseFloat(sensSlider.value);
      sensVal.textContent = `${this.lookSensitivity.toFixed(1)}x`;
      this.currentConfig.lookSensitivity = this.lookSensitivity;
      this.saveConfig(this.currentConfig);
      this.callbacks.onChangeSensitivity?.(this.lookSensitivity);
    });

    qualityBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const q = btn.dataset.quality as GraphicsQuality;
        if (!q) return;
        this.vibrate(12);
        this.graphicsQuality = q;
        this.currentConfig.graphicsQuality = q;
        this.saveConfig(this.currentConfig);
        qualityBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.quality === q));
        this.callbacks.onChangeGraphicsQuality?.(q);
        const labelMap: Record<GraphicsQuality, string> = {
          low: '🔋 Hemat Baterai',
          medium: '⚖️ Standar',
          high: '✨ Ultra',
        };
        this.showToast(`🎨 Kualitas Grafis: ${labelMap[q]}`, 2000);
      });
    });

    radioSettingsBtn.addEventListener('click', () => {
      const res = this.callbacks.onSwitchRadio?.();
      if (res && typeof res.index === 'number') {
        this.updateRadioButtonUI(res.index);
        radioSettingsBtn.textContent = `📻 ${res.name} (Tap Ganti)`;
      }
    });

    touchBtn.addEventListener('click', () => {
      this.touchControlsVisible = !this.touchControlsVisible;
      touchBtn.textContent = this.touchControlsVisible
        ? '✅ AKTIF (Mode Mobile/Trackpad)'
        : '❌ SEMBUNYI (Mode PC)';
      if (this.touchControlsEl) {
        this.touchControlsEl.style.display = this.touchControlsVisible ? 'flex' : 'none';
      }
    });

    audioBtn.addEventListener('click', () => {
      if (this.callbacks.onToggleMute) {
        this.isAudioMuted = this.callbacks.onToggleMute();
      } else {
        this.isAudioMuted = !this.isAudioMuted;
      }
      audioBtn.textContent = this.isAudioMuted
        ? '🔇 SUARA DIMATIKAN (MUTE)'
        : '🔊 SUARA MENYALA';
      if (this.muteBtnEl) {
        this.muteBtnEl.textContent = this.isAudioMuted ? '🔇' : '🔊';
      }
    });
  }

  public setFlashlightState(isOn: boolean, mode?: FlashlightMode): void {
    this.isFlashlightOn = isOn;
    if (mode) {
      this.flashlightMode = mode;
    } else if (!isOn) {
      this.flashlightMode = 'off';
    } else if (this.flashlightMode === 'off') {
      this.flashlightMode = 'normal';
    }
    this.updateFlashlightButtonUI();
  }

  private updateFlashlightButtonUI(): void {
    const isNormal = this.flashlightMode === 'normal';
    const isUv = this.flashlightMode === 'uv';

    if (this.flashlightBtnEl) {
      this.flashlightBtnEl.textContent =
        this.flashlightMode === 'off' ? '🔦 OFF' : isUv ? '🔦 SENTER' : '🔦 PUTIH';
      this.flashlightBtnEl.classList.toggle('is-active', isNormal);
    }
    if (this.uvBtnEl) {
      this.uvBtnEl.classList.toggle('is-uv-on', isUv);
    }
    if (this.touchFlashBtnEl) {
      this.touchFlashBtnEl.classList.toggle('is-on', isNormal);
    }
    if (this.touchUvBtnEl) {
      this.touchUvBtnEl.classList.toggle('is-on', isUv);
    }
    if (this.flashModePillEl) {
      this.flashModePillEl.className = `lt-flash-mode-pill is-${this.flashlightMode}`;
      this.flashModePillEl.textContent = isUv
        ? '🔮 UV UNGU'
        : isNormal
        ? '🔦 PUTIH'
        : '🔦 MATI';
    }
  }

  private updateRadioButtonUI(stationIndex: number): void {
    this.lastRadioStationIndex = stationIndex;
    const def = RADIO_STATIONS[stationIndex] || RADIO_STATIONS[0];
    if (this.radioBtnEl) {
      this.radioBtnEl.textContent = `📻 ${def.shortName} [R]`;
      this.radioBtnEl.classList.toggle('is-on', def.index > 0);
    }
  }

  public updateHUD(state: GameState, config: CustomConfig): void {
    if (state.phase === 'start' || state.phase === 'victory' || state.phase === 'gameover') {
      return;
    }
    if (!this.hudContainer) {
      this.showHUD(state, config);
      return;
    }

    if (this.modeBadgeEl && this.lastGameMode !== state.gameMode) {
      this.lastGameMode = state.gameMode;
      const modeNames: Record<GameMode, string> = {
        normal: 'SHIFT NORMAL',
        sprint: 'SHIFT KILAT 6 LT',
        daily: 'SHIFT HARIAN 📅',
        endless: 'LEMBUR ABADI ∞',
      };
      this.modeBadgeEl.textContent = IS_DEMO ? 'DEMO · 4 KEPUTUSAN' : config.episodeMode ? 'PENUNGGU JAM NOL' : modeNames[state.gameMode] || 'SHIFT NORMAL';
    }

    const bonusRp = state.overtimeBonusRp || 0;
    if (this.bonusRpEl && this.lastBonusRp !== bonusRp) {
      this.lastBonusRp = bonusRp;
      this.bonusRpEl.textContent = `💰 +Rp ${bonusRp.toLocaleString('id-ID')}`;
    }

    const streak = Math.max(0, Math.round(state.correctStreak || 0));
    if (this.comboPillEl && this.lastCorrectStreak !== streak) {
      this.lastCorrectStreak = streak;
      if (streak > 0) {
        this.comboPillEl.style.display = 'inline-flex';
        this.comboPillEl.textContent = `🔥 COMBO x${streak}`;
        this.comboPillEl.classList.toggle('is-hot', streak >= 3);
      } else {
        this.comboPillEl.style.display = 'none';
        this.comboPillEl.classList.remove('is-hot');
      }
    }

    const resolvedFlashMode: FlashlightMode =
      state.flashlightMode ??
      (state.isUvLightOn ? 'uv' : state.isFlashlightOn === false ? 'off' : 'normal');
    if (this.lastFlashlightMode !== resolvedFlashMode) {
      this.lastFlashlightMode = resolvedFlashMode;
      this.flashlightMode = resolvedFlashMode;
      this.isFlashlightOn = resolvedFlashMode !== 'off';
      this.updateFlashlightButtonUI();
    }

    const emfLvl = Math.max(0, Math.min(5, Math.round(state.emfLevel ?? 0)));
    if (this.lastEmfLevel !== emfLvl) {
      this.lastEmfLevel = emfLvl;
      if (this.emfValEl) {
        this.emfValEl.textContent = String(emfLvl);
      }
      if (this.emfMeterEl) {
        this.emfMeterEl.classList.toggle('is-danger', emfLvl >= 4);
        const bars = this.emfMeterEl.querySelectorAll<HTMLElement>('.lt-emf-bar');
        bars.forEach((bar, idx) => {
          bar.classList.toggle('is-active', idx + 1 <= emfLvl);
        });
      }
    }

    const sidakOn = Boolean(state.sidakActive);
    this.sidakActive = sidakOn;
    if (sidakOn && this.joyAutoSprinting) {
      this.joyAutoSprinting = false;
      this.joystickBaseEl?.classList.remove('is-sprinting');
      if (!this.isSprinting) {
        this.callbacks.onToggleSprint?.(false);
      }
    }
    const sidakSec = Math.max(0, Math.ceil(state.sidakWarningSec || 0));
    if (this.lastSidakActive !== sidakOn || this.lastSidakSec !== sidakSec) {
      this.lastSidakActive = sidakOn;
      this.lastSidakSec = sidakSec;
      this.joystickBaseEl?.classList.toggle('is-sidak-suppressed', sidakOn);
      if (this.sidakBannerEl) {
        this.sidakBannerEl.style.display = sidakOn ? 'flex' : 'none';
        this.sidakBannerEl.classList.toggle('is-active', sidakOn);
      }
      if (this.sidakSecEl) {
        this.sidakSecEl.textContent = sidakSec > 0 ? `${sidakSec}d` : 'CCTV!';
      }
    }

    const seedStr = state.challengeSeed || '';
    if (this.seedPillEl && this.lastChallengeSeed !== seedStr) {
      this.lastChallengeSeed = seedStr;
      if (seedStr) {
        this.seedPillEl.style.display = 'inline-flex';
        this.seedPillEl.textContent = `🎲 #${seedStr}`;
      } else {
        this.seedPillEl.style.display = 'none';
      }
    }

    const radioIdx = typeof state.radioStationIndex === 'number' ? state.radioStationIndex : 1;
    if (this.lastRadioStationIndex !== radioIdx) {
      this.updateRadioButtonUI(radioIdx);
    }

    if (this.floorLedEl && this.lastFloor !== state.floor) {
      this.lastFloor = state.floor;
      if (state.gameMode === 'endless') {
        this.floorLedEl.textContent = `LANTAI #${state.floor}`;
      } else {
        this.floorLedEl.textContent =
          state.floor <= 1 ? 'LANTAI 1 - LOBI' : `LANTAI ${state.floor}`;
      }
    }

    if (this.timeLedEl && this.lastTimeStr !== state.timeString) {
      this.lastTimeStr = state.timeString;
      this.timeLedEl.textContent = `${state.timeString} WIB`;
    }

    const sanityClamped = Math.max(0, Math.min(100, Math.round(state.sanity)));
    if (this.lastSanity !== sanityClamped) {
      this.lastSanity = sanityClamped;
      if (this.sanityValEl) {
        this.sanityValEl.textContent = `${sanityClamped}%`;
      }
      if (this.sanityBarEl) {
        this.sanityBarEl.style.width = `${sanityClamped}%`;
        this.sanityBarEl.classList.toggle('is-low', sanityClamped <= 35);
      }
    }

    const isSanityLow = state.sanity < 35;
    const isSanityCritical = state.sanity < 20;
    if (this.lastSanityLow !== isSanityLow || this.lastSanityCritical !== isSanityCritical) {
      this.lastSanityLow = isSanityLow;
      this.lastSanityCritical = isSanityCritical;
      if (this.sanityVignetteEl) {
        this.sanityVignetteEl.classList.toggle('is-active', isSanityLow);
        this.sanityVignetteEl.classList.toggle('is-critical', isSanityCritical);
      }
    }

    const caffeineClamped = Math.max(0, Math.min(100, Math.round(state.caffeine)));
    if (this.lastCaffeine !== caffeineClamped) {
      this.lastCaffeine = caffeineClamped;
      if (this.caffeineValEl) {
        this.caffeineValEl.textContent = `${caffeineClamped}%`;
      }
      if (this.caffeineBarEl) {
        this.caffeineBarEl.style.width = `${caffeineClamped}%`;
        this.caffeineBarEl.classList.toggle('is-low', caffeineClamped <= 30);
      }
    }

    const maxCam = state.activePerks?.includes('perk_kamera_pro') ? 4 : 2;
    const camBat = state.cameraBattery ?? maxCam;
    if (this.lastCameraBattery !== camBat || this.lastMaxCameraBattery !== maxCam) {
      this.lastCameraBattery = camBat;
      this.lastMaxCameraBattery = maxCam;
      if (this.photoHudBtnEl) {
        this.photoHudBtnEl.textContent = `📸 Foto [C]: ${camBat}/${maxCam}`;
      }
      const mobPhotoLbl = this.hudContainer.querySelector('#lt-touch-photo-lbl');
      if (mobPhotoLbl) {
        mobPhotoLbl.textContent = `FOTO (${camBat})`;
      }
    }
    if (this.hudDrawerSummaryEl) {
      const modeGlyph =
        this.flashlightMode === 'uv' ? '🔮UV' : this.isFlashlightOn ? '🔦' : '🌑';
      const nextSummary = `${document.body.classList.contains('is-terminal23')?'TERMINAL':document.body.classList.contains('is-bus22')?'BUS':'LT.'+state.floor} · ${modeGlyph} · 📸${camBat}/${maxCam}`;
      if (this.hudDrawerSummaryEl.textContent !== nextSummary) {
        this.hudDrawerSummaryEl.textContent = nextSummary;
      }
    }
    const effectiveCamReady =
      this.cameraModeReadyOverride ?? (camBat > 0 && state.phase === 'playing');
    if (effectiveCamReady !== this.cameraModeReady) {
      this.syncCameraModeReadyUI(effectiveCamReady);
    }

    const speedSec = Math.ceil(state.speedBuffRemainingSec || 0);
    const shield = Boolean(state.stressShieldActive);
    const jimat = Boolean(state.jimatReviveAvailable);
    if (
      this.lastSpeedBuffSec !== speedSec ||
      this.lastStressShield !== shield ||
      this.lastJimatActive !== jimat
    ) {
      this.lastSpeedBuffSec = speedSec;
      this.lastStressShield = shield;
      this.lastJimatActive = jimat;
      if (this.buffsRowEl) {
        const pills: string[] = [];
        if (speedSec > 0) {
          pills.push(`<span class="lt-buff-pill lt-buff-speed">⚡ ExtraJoss Sprint ${speedSec}s</span>`);
        }
        if (shield) {
          pills.push(`<span class="lt-buff-pill lt-buff-shield">🛡️ Tolak Angin Shield Aktif</span>`);
        }
        if (jimat) {
          pills.push(`<span class="lt-buff-pill lt-buff-jimat">🧿 Lanyard Jimat HRD (1x Kebal)</span>`);
        }
        this.buffsRowEl.innerHTML = pills.join('');
      }
    }

    if (this.lastTaskCompleted !== state.taskCompleted) {
      this.lastTaskCompleted = state.taskCompleted;
      if (this.taskStep1El) {
        if (state.taskCompleted) {
          this.taskStep1El.innerHTML = `<span class="lt-check-done">✅ 1. Revisi Laptop Selesai!</span>`;
          this.taskStep1El.classList.add('is-done');
        } else {
          this.taskStep1El.innerHTML = `[ ] 1. Kerjakan Revisi di Laptop`;
          this.taskStep1El.classList.remove('is-done');
        }
      }

      if (this.taskStep2El) {
        this.taskStep2El.innerHTML = state.taskCompleted
          ? `🔍 2. Cek Ruangan & Foto Bukti [C]`
          : `[👁️] 2. Cek Kejanggalan / Foto [C]`;
      }

      if (this.taskStep3El) {
        this.taskStep3El.innerHTML = state.taskCompleted
          ? `🚪 3. <span class="lt-highlight-safe">Lift (Aman)</span> / <span class="lt-highlight-danger">Pintu Darurat (Anomali)</span>`
          : `[🚪] 3. <strong>Lift</strong> (Aman) / <strong>Darurat</strong> (Anomali)`;
      }
    }

    // Real-time Minimap K3 Office Floor Plan update
    if (!this.minimapCollapsed && this.minimapCanvasEl && state.playerPos) {
      const px = state.playerPos.x;
      const pz = state.playerPos.z;
      const pyaw = state.playerPos.yaw;
      const investigationKey = `${localFloorMap.minimapKey}|${state.investigation?.collected.join(',')}|${state.investigation?.vaultUnlocked}`;
      const movedEnough =
        Number.isNaN(this.lastMinimapX) ||
        Math.abs(px - this.lastMinimapX) > 0.04 ||
        Math.abs(pz - this.lastMinimapZ) > 0.04 ||
        Math.abs(pyaw - this.lastMinimapYaw) > 0.025 ||
        this.lastMinimapTask !== state.taskCompleted ||
        this.lastMinimapInvestigation !== investigationKey;

      if (movedEnough) {
        this.lastMinimapX = px;
        this.lastMinimapZ = pz;
        this.lastMinimapYaw = pyaw;
        this.lastMinimapTask = state.taskCompleted;
        this.lastMinimapInvestigation = investigationKey;
        this.renderMinimap(px, pz, pyaw, state.taskCompleted, state.investigation);
      }
    }
  }

  private renderMinimap(px: number, pz: number, yaw: number, taskCompleted: boolean, investigation?: InvestigationState): void {
    const canvas = this.minimapCanvasEl;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W=canvas.clientWidth||160, H=canvas.clientHeight||130;
    const dpr=Math.min(window.devicePixelRatio||1,2);
    if(canvas.width!==Math.round(W*dpr)||canvas.height!==Math.round(H*dpr)){
      canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const scale=W/29;
    const toX=(x:number)=>W/2+(x-px)*scale;
    const toY=(z:number)=>H/2+(z-pz)*scale;
    const view={minX:px-W/(2*scale),maxX:px+W/(2*scale),minZ:pz-H/(2*scale),maxZ:pz+H/(2*scale)};
    const nearby=localFloorMap.surroundings(view);
    ctx.fillStyle='#0b1b17';ctx.fillRect(0,0,W,H);
    ctx.strokeStyle='#233b34';ctx.lineWidth=.7;
    ctx.beginPath();
    for(let x=Math.ceil(view.minX/4)*4;x<=view.maxX;x+=4){ctx.moveTo(toX(x),0);ctx.lineTo(toX(x),H);}
    for(let z=Math.ceil(view.minZ/4)*4;z<=view.maxZ;z+=4){ctx.moveTo(0,toY(z));ctx.lineTo(W,toY(z));}
    ctx.stroke();
    for(const b of nearby.shapes){
      const current=b.name===nearby.room;
      ctx.fillStyle=current?'#31564d':'#243b33';ctx.strokeStyle=current?'#8accc8':'#779488';ctx.lineWidth=current?1.5:1;
      ctx.fillRect(toX(b.minX),toY(b.minZ),(b.maxX-b.minX)*scale,(b.maxZ-b.minZ)*scale);
      ctx.strokeRect(toX(b.minX),toY(b.minZ),(b.maxX-b.minX)*scale,(b.maxZ-b.minZ)*scale);
    }
    for(const f of nearby.features){
      ctx.fillStyle=f.kind==='door'?'#e2b791':'#9ac6c3';
      ctx.fillRect(toX(f.x)-2,toY(f.z)-2,4,4);
    }

    // Landmark pins helper
    const drawMarker = (wx: number, wz: number, color: string, label: string, radius = 4.2) => {
      const mx = toX(wx);
      const my = toY(wz);
      if(mx<radius||my<radius||mx>W-radius||my>H-radius)return;
      ctx.beginPath();
      ctx.arc(mx, my, radius + 1.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(2, 6, 23, 0.9)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(mx, my, radius, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();

      ctx.fillStyle = '#020617';
      ctx.font = '800 7px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, mx, my + 0.4);
    };

    if(nearby.office){
      // Key Locations:
      // 1. Lift Turun (North Center)
      drawMarker(0, -8.8, '#22c55e', 'L', 4.8);
      // 2. Pintu Darurat HRD (South-East)
      drawMarker(6.5, 8.8, '#ef4444', 'E', 4.8);
      // 3. Laptop Meja Pemain
      drawMarker(2.0, -2.15, taskCompleted ? '#34d399' : '#fbbf24', 'P', 4.3);
      // 4. Pantry Kopi & Vending Machine
      drawMarker(-5.4, 8.45, '#d97706', '☕', 3.9);
      drawMarker(-8.65, 6.2, '#f97316', 'V', 3.9);
      // 5. Mas Dika (Senior IT)
      drawMarker(-7.18, 0.95, '#a855f7', 'D', 4.1);
      // Live positions follow the same people that can be spoken to in the world.
      for (const member of CREW_MEMBERS) {
        const position = this.crewPositions[member.id] || member.position;
        drawMarker(position.x, position.z,
          `#${member.color.toString(16).padStart(6, '0')}`,
          member.id === 'sari' ? 'S' : member.id === 'raka' ? 'R' : 'B', 3.9);
      }
      for (const station of Object.values(CRISIS_STATIONS)) {
        drawMarker(station.position.x, station.position.z, '#c9b67c',
          station.id === 'archive' ? 'A' : station.id === 'backup' ? 'T' : 'K', 3.5);
      }
      for (const [index, file] of Object.values(CASE_FILES).entries()) {
        const collected = investigation?.collected.includes(file.id);
        if (file.id === 'master_tape' && !investigation?.vaultUnlocked && !collected) continue;
        drawMarker(file.position.x, file.position.z, collected ? '#b0d094' : '#dfc7a1', String(index + 1), 3.5);
      }

      drawMarker(NIGHTWATCH_INTERCOM.position.x, NIGHTWATCH_INTERCOM.position.z, '#c1c8a3', 'I', 2.8);
      drawMarker(SECURITY_CONSOLE.position.x, SECURITY_CONSOLE.position.z, '#8dc9d1', 'C', 2.8);
    }

    // Player Position & Directional FOV Cone + Arrow
    const plX = W/2;
    const plY = H/2;

    ctx.save();
    ctx.translate(plX, plY);
    ctx.rotate(-yaw);

    // Vision cone pointing forward (local -Y)
    const coneGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, 20);
    coneGrad.addColorStop(0, 'rgba(56, 189, 248, 0.45)');
    coneGrad.addColorStop(1, 'rgba(56, 189, 248, 0.02)');
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-10, -19);
    ctx.lineTo(10, -19);
    ctx.closePath();
    ctx.fill();

    // Player directional triangle
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -6.2);
    ctx.lineTo(4.4, 4.4);
    ctx.lineTo(0, 2.2);
    ctx.lineTo(-4.4, 4.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  public setInteractPrompt(interactable: Interactable | null): void {
    if (!this.interactPromptEl || !this.crosshairEl) return;

    const mobInteractLbl = this.hudContainer?.querySelector('#lt-touch-interact-lbl');

    this.interactPromptEl.classList.toggle('is-parking-door', interactable?.id === 'room_door_atrium_parking');
    this.touchInteractBtnEl?.setAttribute('aria-label',interactable?'Interaksi · '+interactable.label:'Interaksi');
    if (!interactable) {
      this.interactPromptEl.style.display = 'none';
      this.crosshairEl.classList.remove('is-active');
      this.centerReticleEl?.classList.remove('has-interact-prompt');
      this.touchInteractBtnEl?.classList.remove('is-ready');
      if (mobInteractLbl) {
        mobInteractLbl.textContent = 'INTERAKSI';
      }
      return;
    }

    this.interactPromptEl.classList.toggle('has-short-action', !!interactable.shortLabel && !!interactable.setTargetOutline);
    this.crosshairEl.classList.add('is-active');
    this.centerReticleEl?.classList.add('has-interact-prompt');
    this.interactPromptEl.style.display = 'flex';
    if (this.interactLabelEl) {
      this.interactLabelEl.textContent = interactable.label;
    }
    if (this.interactHintEl) {
      this.interactHintEl.textContent = interactable.hint || '[Tap / E] Interaksi';
    }

    this.touchInteractBtnEl?.classList.add('is-ready');
    if (mobInteractLbl) {
      mobInteractLbl.textContent = interactable.shortLabel ?? 'INTERAKSI';
    }
  }

  public setCameraModeReady(active: boolean): void {
    this.cameraModeReadyOverride = active;
    this.syncCameraModeReadyUI(active);
  }

  private syncCameraModeReadyUI(active: boolean): void {
    this.cameraModeReady = active;
    this.centerReticleEl?.classList.toggle('is-camera-ready', active);
    this.crosshairEl?.classList.toggle('is-camera-ready', active);
  }

  // ============================================================================
  // 3. MINI-GAME "REVISI TERAKHIR" DI LAPTOP (MODAL CEPAT 3-5 DETIK)
  // ============================================================================
  public openLaptopMinigame(config: CustomConfig, floor: number, seed?: number | string): void {
    this.closeLaptopMinigame();
    this.laptopAttemptCount += 1;
    const session = this.laptopSession;
    const later = (callback: () => void, delay: number) => this.sessionClock.setTimeout(() => {
      if (this.laptopSession === session) callback();
    }, delay);

    const modal = document.createElement('div');
    modal.id = 'lt-laptop-modal';
    modal.className = 'lt-laptop-overlay interactive-ui';

    const effectiveSeed = seed ?? (this.activeChallengeSeed || undefined);
    const typeRng =
      effectiveSeed !== undefined
        ? createSeededRng(`${effectiveSeed}:laptop-type:${floor}:${this.laptopAttemptCount}`)
        : () => Math.random();
    const gameType = Math.floor(typeRng() * 6);
    const picked = selectLaptopScenarioSet(
      effectiveSeed,
      floor,
      this.laptopAttemptCount,
      gameType
    );

    let bodyHtml = '';
    let spamTotal = 0;
    let meetingOptions: MeetingCallOption[] = [];

    if (gameType === 0) {
      const inv = picked.invoice;
      bodyHtml = `
        <div class="lt-laptop-task-badge">TIPE A // AUDIT E-PROCUREMENT & INVOICE</div>
        <div id="lt-invoice-card" class="lt-invoice-card">
          <div class="lt-invoice-header">
            <span>NO: ${this.escapeHtml(inv.id)}</span>
            <span>LANTAI ${floor}</span>
          </div>
          <div class="lt-invoice-title">${this.escapeHtml(inv.item)}</div>
          <div class="lt-invoice-amount">${this.escapeHtml(inv.amount)}</div>
          <div class="lt-invoice-meta">
            <div><strong>Vendor:</strong> ${this.escapeHtml(inv.vendor)}</div>
            <div><strong>Catatan:</strong> ${this.escapeHtml(inv.notes)}</div>
          </div>
          <div class="lt-invoice-sticky">🔍 Teliti vendor, nominal, bukti PO/nota, & relevansi operasional sebelum menyetempel.</div>
        </div>
        <div class="lt-laptop-btn-row">
          <button data-stamp="APPROVE" type="button" class="lt-stamp-btn lt-stamp-approve">
            ✅ STEMPEL: SETUJU
          </button>
          <button data-stamp="REJECT" type="button" class="lt-stamp-btn lt-stamp-reject">
            🚫 STEMPEL: TOLAK (FIKTIF)
          </button>
        </div>
        <div id="lt-laptop-feedback" class="lt-laptop-feedback"></div>
      `;
    } else if (gameType === 1) {
      const chat = picked.bossChat;
      bodyHtml = `
        <div class="lt-laptop-task-badge">TIPE B // BALAS CHAT WA ATASAN DENGAN SOPAN</div>
        <div class="lt-wachat-box">
          <div class="lt-wachat-sender">👔 <span translate="no">${this.escapeHtml(config.bossName)}</span> <span class="lt-wachat-time">${this.escapeHtml(chat.time)}</span></div>
          <div class="lt-wachat-bubble">"${this.escapeHtml(chat.chat)}"</div>
        </div>
        <div class="lt-laptop-prompt-label">Pilih balasan paling korporat agar tidak kena SP-3:</div>
        <div class="lt-chat-choices">
          <button data-reply="polite" class="lt-reply-btn lt-reply-polite">
            🙏 "${this.escapeHtml(chat.politeReply)}"
          </button>
          <button data-reply="savage" class="lt-reply-btn lt-reply-savage">
            💀 "${this.escapeHtml(chat.savageReply)}"
          </button>
        </div>
        <div id="lt-laptop-feedback" class="lt-laptop-feedback"></div>
      `;
    } else if (gameType === 2) {
      const docName = `REVISI_FINAL_FIX_BANGET_V${Math.max(1, 15 - floor)}_BISMILLAH.docx`;
      bodyHtml = `
        <div class="lt-laptop-task-badge">TIPE C // KEJAR DEADLINE DOKUMEN REVISI</div>
        <div class="lt-doc-box">
          <div class="lt-doc-icon">📄 ${docName}</div>
          <div class="lt-doc-sub">Diminta oleh: <strong translate="no">${this.escapeHtml(config.bossName)}</strong> — Tap 3 langkah revisi di bawah:</div>
          <div class="lt-rev-steps">
            <button data-rev-step="1" class="lt-rev-btn">
              1️⃣ APPROVE REVISI BAB 1 (MARGIN & FONT)
            </button>
            <button data-rev-step="2" class="lt-rev-btn">
              2️⃣ TEMPEL TANDA TANGAN DIGITAL DIREKSI
            </button>
            <button data-rev-step="3" class="lt-rev-btn">
              3️⃣ EXPORT PDF & KIRIM KE GRUP KANTOR
            </button>
          </div>
        </div>
        <div id="lt-laptop-feedback" class="lt-laptop-feedback"></div>
      `;
    } else if (gameType === 3) {
      const inboxList = picked.inboxList;
      spamTotal = picked.spamEmails.length;

      bodyHtml = `
        <div class="lt-laptop-task-badge">TIPE D // SORTIR INBOX DARURAT (HAPUS SPAM & PHISHING)</div>
        <div class="lt-inbox-box">
          <div class="lt-doc-sub">🛡️ Waspada Virus Phishing! Klik <strong>🗑️ HAPUS SPAM</strong> hanya pada <strong>${spamTotal} email jebakan pinjol/virus</strong> (jangan hapus email tugas asli!):</div>
          <div class="lt-inbox-list">
            ${inboxList
              .map(
                (mail, idx) => `
              <div class="lt-inbox-item" data-mail-idx="${idx}" data-is-spam="${mail.isSpam ? '1' : '0'}">
                <div class="lt-inbox-meta">
                  <span class="lt-inbox-sender">✉️ ${this.escapeHtml(mail.sender)}</span>
                </div>
                <div class="lt-inbox-subj">${this.escapeHtml(mail.subject)}</div>
                <div class="lt-inbox-prev">${this.escapeHtml(mail.preview)}</div>
                <div class="lt-inbox-actions">
                  <button data-mail-action="delete" data-is-spam="${mail.isSpam ? '1' : '0'}" class="lt-inbox-btn lt-inbox-btn-del" type="button">
                    🗑️ HAPUS SPAM
                  </button>
                  <button data-mail-action="keep" data-is-spam="${mail.isSpam ? '1' : '0'}" class="lt-inbox-btn lt-inbox-btn-keep" type="button">
                    📌 SIMPAN TUGAS
                  </button>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
        <div id="lt-laptop-feedback" class="lt-laptop-feedback"></div>
      `;
    } else if (gameType === 4) {
      const scenario = picked.meetingCall;
      meetingOptions = picked.meetingOptions;

      bodyHtml = `
        <div class="lt-laptop-task-badge">TIPE E // MEETING DADAKAN BOS: PILIH ALASAN ELEGAN</div>
        <div class="lt-meeting-alert">
          <div class="lt-meeting-top">
            <span class="lt-meeting-ring">📞 PANGGILAN MENDADAK ATASAN</span>
            <span id="lt-meeting-timer-txt" class="lt-meeting-timer-txt">⏱️ 12.0s</span>
          </div>
          <div class="lt-meeting-timer-track">
            <div id="lt-meeting-timer-bar" class="lt-meeting-timer-bar" style="width: 100%;"></div>
          </div>
          <div class="lt-meeting-sender">👔 <span translate="no">${this.escapeHtml(config.bossName)}</span></div>
          <div class="lt-meeting-bubble">"${this.escapeHtml(scenario.prompt)}"</div>
          <div class="lt-meeting-ctx">${this.escapeHtml(scenario.context)}</div>
        </div>
        <div class="lt-laptop-prompt-label">Pilih alasan diplomatis korporat sebelum timer habis:</div>
        <div class="lt-chat-choices">
          ${meetingOptions
            .map(
              (opt, idx) => `
            <button data-meeting-opt="${idx}" class="lt-reply-btn lt-meeting-opt-btn" type="button">
              💬 "${this.escapeHtml(opt.text)}"
            </button>
          `
            )
            .join('')}
        </div>
        <div id="lt-laptop-feedback" class="lt-laptop-feedback"></div>
      `;
    } else {
      bodyHtml = `
        <div class="lt-laptop-task-badge">TIPE F // KEJAR TAYANG PITCH DECK DIREKSI</div>
        <div class="lt-pitch-box">
          <div class="lt-doc-icon">📊 Pitch_Deck_Revisi_Bos_Lt${floor}.pptx</div>
          <div class="lt-doc-sub">
            Request mendadak <strong translate="no">${this.escapeHtml(config.bossName)}</strong>: klik <strong>3 langkah desain</strong> sesuai urutan!
          </div>
          <div id="lt-pitch-preview" class="lt-pitch-preview">
            <div class="lt-pitch-slide-logo">🏢 <span translate="no">${this.escapeHtml(config.companyName.slice(0, 22))}</span></div>
            <div class="lt-pitch-slide-title">PROYEKSI CUAN Q4 & SYNERGY</div>
            <div id="lt-pitch-file-status" class="lt-pitch-file-status">📄 Draft_Awal_Belum_Final.pptx</div>
          </div>
          <div class="lt-rev-steps">
            <button data-pitch-step="1" class="lt-rev-btn lt-pitch-btn" type="button">
              1. Perbesar Logo
            </button>
            <button data-pitch-step="2" class="lt-rev-btn lt-pitch-btn" type="button">
              2. Tambah Efek Glowing
            </button>
            <button data-pitch-step="3" class="lt-rev-btn lt-pitch-btn" type="button">
              3. Save_Final_Banget.pptx
            </button>
          </div>
        </div>
        <div id="lt-laptop-feedback" class="lt-laptop-feedback"></div>
      `;
    }

    modal.innerHTML = `
      <div class="lt-laptop-frame">
        <div class="lt-laptop-topbar">
          <div class="lt-laptop-os">💻 WorkOS Corp v6.0 — <span translate="no">${this.escapeHtml(config.companyName)}</span></div>
          <div class="lt-laptop-status">
            <span>📶 WiFi_Kantor</span>
            <button id="lt-laptop-close" class="lt-laptop-close-btn">✕ Tutup</button>
          </div>
        </div>
        <div class="lt-laptop-screen">
          ${bodyHtml}
        </div>
      </div>
    `;

    this.modalLayer.appendChild(modal);

    const feedbackEl = modal.querySelector('#lt-laptop-feedback') as HTMLElement;
    const closeBtn = modal.querySelector('#lt-laptop-close') as HTMLButtonElement;

    closeBtn.addEventListener('click', () => {
      this.vibrate(10);
      this.closeLaptopMinigame();
      this.callbacks.onCompleteMinigame(false);
    });

    const finishSuccess = (msg: string) => {
      this.vibrate(20);
      if (feedbackEl) {
        feedbackEl.textContent = msg;
        feedbackEl.className = 'lt-laptop-feedback is-success';
      }
      later(() => {
        this.closeLaptopMinigame();
        this.callbacks.onCompleteMinigame(true);
      }, 280);
    };

    if (gameType === 0) {
      const inv = picked.invoice;
      const cardEl = modal.querySelector('#lt-invoice-card') as HTMLElement | null;
      const frameEl = modal.querySelector('.lt-laptop-frame') as HTMLElement | null;
      const stampBtns = modal.querySelectorAll<HTMLButtonElement>('[data-stamp]');
      let auditSolved = false;
      stampBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          if (auditSolved || btn.disabled) return;
          const choice = btn.dataset.stamp;
          const clickedApprove = choice === 'APPROVE';
          if (clickedApprove === inv.isValid) {
            auditSolved = true;
            stampBtns.forEach((b) => {
              b.disabled = true;
            });
            btn.classList.add('is-stamped-valid');
            finishSuccess(`✅ STEMPEL SAH! ${inv.reason} Revisi lantai ini beres.`);
            return;
          }

          this.vibrate(45);
          if (cardEl) {
            cardEl.classList.remove('is-wrong-shake');
            void cardEl.offsetWidth;
            cardEl.classList.add('is-wrong-shake');
          }
          if (frameEl) {
            frameEl.classList.remove('is-glitch-flash');
            void frameEl.offsetWidth;
            frameEl.classList.add('is-glitch-flash');
          }
          if (feedbackEl) {
            feedbackEl.textContent = `❌ SALAH STEMPEL! ${inv.reason} — Coba teliti lagi!`;
            feedbackEl.className = 'lt-laptop-feedback is-warn';
          }
          btn.disabled = true;
          later(() => {
            if (!auditSolved && btn.isConnected) {
              btn.disabled = false;
            }
          }, 650);
        });
      });
    } else if (gameType === 1) {
      const politeBtn = modal.querySelector('[data-reply="polite"]') as HTMLButtonElement;
      const savageBtn = modal.querySelector('[data-reply="savage"]') as HTMLButtonElement;

      politeBtn?.addEventListener('click', () => {
        finishSuccess('✅ Balasan sopan terkirim! Bos senang, karir aman.');
      });

      savageBtn?.addEventListener('click', () => {
        this.vibrate(30);
        if (feedbackEl) {
          feedbackEl.textContent =
            '⚠️ Auto-Correct HRD Aktif: Kalimat jujurmu disensor menjadi "Siap Pak, segera saya kerjakan 🙏" demi keselamatan cicilan!';
          feedbackEl.className = 'lt-laptop-feedback is-success';
        }
        later(() => {
          this.closeLaptopMinigame();
          this.callbacks.onCompleteMinigame(true);
        }, 550);
      });
    } else if (gameType === 2) {
      const revBtns = modal.querySelectorAll<HTMLButtonElement>('[data-rev-step]');
      let clickedCount = 0;
      revBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          if (btn.disabled) return;
          this.vibrate(14);
          btn.disabled = true;
          btn.classList.add('is-done');
          btn.textContent = '✅ SELESAI DI-APPROVE!';
          clickedCount++;
          if (clickedCount >= revBtns.length) {
            finishSuccess('🚀 FILE FINAL_FIX_V9 TERKIRIM! Sekarang cek ruangan kantor.');
          }
        });
      });
    } else if (gameType === 3) {
      let spamCleared = 0;
      const items = modal.querySelectorAll<HTMLElement>('.lt-inbox-item');
      items.forEach((card) => {
        const isSpam = card.dataset.isSpam === '1';
        const delBtn = card.querySelector('[data-mail-action="delete"]') as HTMLButtonElement;
        const keepBtn = card.querySelector('[data-mail-action="keep"]') as HTMLButtonElement;

        delBtn?.addEventListener('click', () => {
          if (card.classList.contains('is-cleared')) return;
          if (isSpam) {
            this.vibrate(18);
            card.classList.add('is-cleared');
            delBtn.disabled = true;
            keepBtn.disabled = true;
            delBtn.textContent = '✅ SPAM DIKARANTINA!';
            spamCleared++;
            if (feedbackEl) {
              feedbackEl.textContent = `🛡️ ${spamCleared}/${spamTotal} email phishing berhasil diblokir!`;
              feedbackEl.className = 'lt-laptop-feedback is-success';
            }
            if (spamCleared >= spamTotal) {
              finishSuccess('✅ INBOX BERSIH! Virus phishing HRD & pinjol diblokir.');
            }
          } else {
            this.vibrate(35);
            if (feedbackEl) {
              feedbackEl.textContent =
                '🚨 Eits! Itu email tugas asli dari atasan! Jangan dihapus — hapus jebakan pinjol/phishing!';
              feedbackEl.className = 'lt-laptop-feedback is-warn';
            }
          }
        });

        keepBtn?.addEventListener('click', () => {
          if (card.classList.contains('is-cleared')) return;
          if (!isSpam) {
            this.vibrate(12);
            card.classList.add('is-kept');
            keepBtn.textContent = '📌 AMAN DISIMPAN';
            if (feedbackEl) {
              feedbackEl.textContent = '👍 Betul, itu tugas asli! Sekarang hapus email spam/phishing-nya.';
              feedbackEl.className = 'lt-laptop-feedback is-success';
            }
          } else {
            this.vibrate(35);
            if (feedbackEl) {
              feedbackEl.textContent =
                '⚠️ Hati-hati! Email itu jebakan virus/pinjol palsu! Klik 🗑️ HAPUS SPAM!';
              feedbackEl.className = 'lt-laptop-feedback is-warn';
            }
          }
        });
      });
    } else if (gameType === 4) {
      const totalMs = 12000;
      const startTime = this.sessionClock.now();
      let resolved = false;
      const timerTxt = modal.querySelector('#lt-meeting-timer-txt') as HTMLElement | null;
      const timerBar = modal.querySelector('#lt-meeting-timer-bar') as HTMLElement | null;
      const optBtns = modal.querySelectorAll<HTMLButtonElement>('[data-meeting-opt]');

      this.laptopTimerInterval = this.sessionClock.setInterval(() => {
        if (resolved) return;
        const elapsed = this.sessionClock.now() - startTime;
        const remainMs = Math.max(0, totalMs - elapsed);
        const pct = (remainMs / totalMs) * 100;
        if (timerTxt) {
          timerTxt.textContent = `⏱️ ${(remainMs / 1000).toFixed(1)}s`;
          timerTxt.classList.toggle('is-urgent', remainMs < 4000);
        }
        if (timerBar) {
          timerBar.style.width = `${pct}%`;
          timerBar.classList.toggle('is-urgent', remainMs < 4000);
        }
        if (remainMs <= 0) {
          resolved = true;
          if (this.laptopTimerInterval !== null) {
            this.sessionClock.clearInterval(this.laptopTimerInterval);
            this.laptopTimerInterval = null;
          }
          optBtns.forEach((b) => {
            b.disabled = true;
          });
          this.vibrate(45);
          if (feedbackEl) {
            feedbackEl.textContent =
              '⏰ Waktu habis! Bos keburu spam misscall WA — buka laptop lagi & pilih alasan cepat!';
            feedbackEl.className = 'lt-laptop-feedback is-warn';
          }
          later(() => {
            this.closeLaptopMinigame();
            this.callbacks.onCompleteMinigame(false);
          }, 700);
        }
      }, 100);

      optBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          if (resolved) return;
          const idx = Number(btn.dataset.meetingOpt ?? -1);
          const opt = meetingOptions[idx];
          if (!opt) return;

          if (opt.isDiplomatic) {
            resolved = true;
            if (this.laptopTimerInterval !== null) {
              this.sessionClock.clearInterval(this.laptopTimerInterval);
              this.laptopTimerInterval = null;
            }
            optBtns.forEach((b) => {
              b.disabled = true;
            });
            btn.classList.add('is-correct');
            finishSuccess(opt.feedback);
          } else {
            this.vibrate(35);
            btn.disabled = true;
            btn.classList.add('is-wrong');
            if (feedbackEl) {
              feedbackEl.textContent = opt.feedback;
              feedbackEl.className = 'lt-laptop-feedback is-warn';
            }
          }
        });
      });
    } else {
      let currentStep = 1;
      const pitchBtns = modal.querySelectorAll<HTMLButtonElement>('[data-pitch-step]');
      const previewEl = modal.querySelector('#lt-pitch-preview') as HTMLElement | null;
      const fileStatusEl = modal.querySelector('#lt-pitch-file-status') as HTMLElement | null;

      pitchBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          const step = Number(btn.dataset.pitchStep ?? 0);
          if (btn.disabled) return;

          if (step !== currentStep) {
            this.vibrate(30);
            if (feedbackEl) {
              const expectedLabel =
                currentStep === 1
                  ? '1. Perbesar Logo'
                  : currentStep === 2
                  ? '2. Tambah Efek Glowing'
                  : '3. Save_Final_Banget.pptx';
              feedbackEl.textContent = `⚠️ Urutan desain salah! Klik "${expectedLabel}" dulu biar Bos nggak ngamuk!`;
              feedbackEl.className = 'lt-laptop-feedback is-warn';
            }
            return;
          }

          this.vibrate(16);
          btn.disabled = true;
          btn.classList.add('is-done');
          if (step === 1) {
            btn.textContent = '✅ 1. Logo Diperbesar 400%!';
            previewEl?.classList.add('is-step1');
            if (feedbackEl) {
              feedbackEl.textContent = '✨ Mantap! Logo sudah segede gaban — lanjut klik 2. Tambah Efek Glowing!';
              feedbackEl.className = 'lt-laptop-feedback is-success';
            }
            currentStep = 2;
          } else if (step === 2) {
            btn.textContent = '✅ 2. Efek Glowing Neon Aktif!';
            previewEl?.classList.add('is-step2');
            if (feedbackEl) {
              feedbackEl.textContent = '⚡ Slide sudah menyilaukan mata direksi! Terakhir klik 3. Save_Final_Banget.pptx!';
              feedbackEl.className = 'lt-laptop-feedback is-success';
            }
            currentStep = 3;
          } else {
            btn.textContent = '✅ 3. Save_Final_Banget.pptx Tersimpan!';
            previewEl?.classList.add('is-step3');
            if (fileStatusEl) {
              fileStatusEl.textContent = '✅ Save_Final_Banget.pptx (SIAP PRESENTASI)';
            }
            finishSuccess('🚀 PITCH DECK GLOWING BERES! Bos terharu melihat logo super besar.');
          }
        });
      });
    }
  }

  public closeLaptopMinigame(): void {
    this.laptopSession += 1;
    if (this.laptopTimerInterval !== null) {
      this.sessionClock.clearInterval(this.laptopTimerInterval);
      this.laptopTimerInterval = null;
    }
    const existing = document.getElementById('lt-laptop-modal');
    if (existing) {
      existing.remove();
    }
  }

  // ============================================================================
  // 4. NOTIFICATIONS: TOAST, WHATSAPP, CAMERA FLASH & JUMPSCARE OVERLAY
  // ============================================================================
  public showToast(msg: string, durationMs = 3200): void {
    this.notices.push('status', msg, durationMs);
  }
  public showStory(text: string, source: string, evidenceId?: string, inDocument=false): void {
    this.callbacks.onReadMessage?.({text, source, evidenceId});
    if(!inDocument)this.notices.push('story', text);
  }
  public showDanger(text: string, duration: number): void {
    this.notices.push('danger', text, duration);
  }
  private renderNotice(msg: string, manual: boolean, sender?: string): void {
    this.disposeDialogPages?.();this.disposeDialogPages=undefined;
    const whatsapp = sender !== undefined;
    const showCard = whatsapp && !manual;
    if (!showCard) this.notifLayer.querySelector('.lt-wa-popup.is-visible')?.classList.remove('is-visible');
    let toast = this.root.querySelector('.lt-toast-banner') as HTMLElement | null;
    if (!msg) {
      toast?.classList.remove('is-visible');
      toast?.replaceChildren();
      return;
    }
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'lt-toast-banner';
      toast.setAttribute('role', 'status');
      this.notifLayer.appendChild(toast);
    }
    toast.classList.toggle('lt-wa-alternate', showCard);
    toast.textContent = whatsapp ? `WA · ${sender} — ${msg}` : msg;
    if (showCard) this.renderWhatsApp(sender, msg);
    if (manual) {
      const text=displayText(toast.textContent??msg);
      if(this.readingAnchor?.text!==text)this.readingAnchor={text,word:0};
      this.disposeDialogPages=manualDialog(toast,text,()=>{
        this.readingAnchor=null;this.notices.acknowledge();
      },()=>this.callbacks.onPinReading?.(msg,sender),this.readingAnchor);
    }
    toast.classList.add('is-visible');
    const dock = document.getElementById('lt26-hud-dock');
    if (dock && !dock.hidden) dock.scrollTop = 0;
    if (window.innerWidth <= 960 && window.innerHeight > 500) {
      const waCard = this.notifLayer.querySelector('.lt-wa-popup.is-visible.is-bottom-docked') as HTMLElement | null;
      if (waCard) {
        this.positionWaPopup(waCard);
      }
    }


  }

  public showAchievementToast(ach: AchievementDef): void {
    this.achToastQueue.push(ach);
    if (!this.isShowingAchToast) {
      this.flushNextAchievementToast();
    }
  }

  private flushNextAchievementToast(): void {
    const next = this.achToastQueue.shift();
    if (!next) {
      this.isShowingAchToast = false;
      return;
    }
    this.isShowingAchToast = true;
    this.vibrate(30);

    let card = this.notifLayer.querySelector('.lt-ach-toast') as HTMLElement | null;
    if (!card) {
      card = document.createElement('div');
      card.className = 'lt-ach-toast';
      this.notifLayer.appendChild(card);
    }

    card.innerHTML = `
      <div class="lt-ach-toast-icon">${this.escapeHtml(next.icon)}</div>
      <div class="lt-ach-toast-body">
        <div class="lt-ach-toast-kicker">🏅 LENCANA HRD TERBUKA!</div>
        <div class="lt-ach-toast-title">${this.escapeHtml(next.title)}</div>
        <div class="lt-ach-toast-desc">${this.escapeHtml(next.description)}</div>
      </div>
    `;

    card.classList.remove('is-visible');
    void card.offsetWidth;
    card.classList.add('is-visible');

    if (this.achToastTimeout !== null) {
      this.sessionClock.clearTimeout(this.achToastTimeout);
    }
    this.achToastTimeout = this.sessionClock.setTimeout(() => {
      card?.classList.remove('is-visible');
      this.achToastTimeout = this.sessionClock.setTimeout(() => {
        this.achToastTimeout = null;
        this.flushNextAchievementToast();
      }, 260);
    }, 3300);
  }

  private positionWaPopup(waCard: HTMLElement): void {
    waCard.style.top = '';
    waCard.style.bottom = '';
    waCard.classList.remove('is-bottom-docked');
    if (window.innerWidth > 960 || window.innerHeight <= 500) return;

    const isVisibleEl = (el: HTMLElement | null): el is HTMLElement => {
      if (!el || el.hidden) return false;
      const st = getComputedStyle(el);
      return st.display !== 'none' && st.visibility !== 'hidden' && el.getBoundingClientRect().height > 0;
    };

    const hudLeft = document.querySelector('.lt-hud-left') as HTMLElement | null;
    const hudRight = document.querySelector('.lt-hud-right') as HTMLElement | null;
    const focusUi = document.getElementById('lt-focus-ui') as HTMLElement | null;
    const sidak = this.sidakBannerEl;
    const touch = this.touchControlsEl;
    const tutorialChip = document.getElementById('lt-tutorial-chip') as HTMLElement | null;
    const toast = this.root.querySelector('.lt-toast-banner.is-visible') as HTMLElement | null;

    const focusBottom = isVisibleEl(focusUi) ? focusUi.getBoundingClientRect().bottom : 0;
    const hudLeftBottom = isVisibleEl(hudLeft) ? hudLeft.getBoundingClientRect().bottom : 0;
    const hudRightBottom = isVisibleEl(hudRight) ? hudRight.getBoundingClientRect().bottom : 0;
    const upperTop = Math.max(56, focusBottom + 8, hudLeftBottom + 8, hudRightBottom + 8);

    const crosshair = document.querySelector('.lt-crosshair') as HTMLElement | null;
    const crosshairTop = crosshair ? crosshair.getBoundingClientRect().top : window.innerHeight * 0.5 - 6;
    const sidakVisible = Boolean(sidak && isVisibleEl(sidak) && sidak.textContent?.trim());
    const upperCeiling = Math.min(
      crosshairTop - 10,
      sidakVisible && sidak ? sidak.getBoundingClientRect().top - 8 : Infinity
    );
    const waHeight = waCard.offsetHeight || 92;

    if (upperTop + waHeight <= upperCeiling) {
      waCard.style.top = `${Math.round(upperTop)}px`;
      waCard.style.bottom = 'auto';
      return;
    }

    waCard.classList.add('is-bottom-docked');
    let bottomOffset = isVisibleEl(touch)
      ? Math.max(150, window.innerHeight - touch.getBoundingClientRect().top + 8)
      : 20;
    if (isVisibleEl(toast)) {
      bottomOffset = Math.max(bottomOffset, window.innerHeight - toast.getBoundingClientRect().top + 8);
    }
    if (isVisibleEl(tutorialChip)) {
      bottomOffset = Math.max(
        bottomOffset,
        window.innerHeight - tutorialChip.getBoundingClientRect().top + 8
      );
    }
    waCard.style.bottom = `${Math.round(bottomOffset)}px`;
    waCard.style.top = 'auto';
  }

  public showWhatsApp(sender: string, message: string): void {
    const source = 'WA · ' + sender;
    this.callbacks.onReadMessage?.({source, text: message});
    this.notices.push('story', message, undefined, sender);
  }

  private renderWhatsApp(sender: string, message: string): void {
    let waCard = this.notifLayer.querySelector('.lt-wa-popup') as HTMLElement | null;
    if (!waCard) {
      waCard = document.createElement('div');
      waCard.className = 'lt-wa-popup';
      this.notifLayer.appendChild(waCard);
    }

    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const timeLabel = `${pad(now.getHours())}:${pad(now.getMinutes())}`;

    waCard.innerHTML = `
      <div class="lt-wa-head">
        <span class="lt-wa-icon">💬 Grup WA: <span translate="no">${this.escapeHtml(this.currentConfig.companyName)}</span></span>
        <span class="lt-wa-time">${timeLabel}</span>
      </div>
      <div class="lt-wa-sender"${sender===this.currentConfig.bossName?' translate="no"':''}>${this.escapeHtml(sender)}</div>
      <div class="lt-wa-msg">${this.escapeHtml(message)}</div>
    `;

    this.positionWaPopup(waCard);
    waCard.classList.remove('is-visible');
    void waCard.offsetWidth;
    waCard.classList.add('is-visible');
    requestAnimationFrame(() => {
      if (waCard?.isConnected && waCard.classList.contains('is-visible')) {
        this.positionWaPopup(waCard);
      }
    });

  }

  private clearCameraFeedback(): void {
    this.cameraFeedbackRevision++;
    if (this.cameraFlashTimeout !== null) this.sessionClock.clearTimeout(this.cameraFlashTimeout);
    this.cameraFlashTimeout = null;
    this.jumpscareLayer.querySelector('.lt-cam-flash-overlay')?.remove();
  }

  public triggerCameraFlashOverlay(foundAnomaly: boolean, initialStatus: CameraSaveStatus, initialMessage: string, duration: number) {
    this.clearCameraFeedback();
    const revision = this.cameraFeedbackRevision;
    this.vibrate(foundAnomaly ? 40 : 18);
    if (this.centerReticleEl) {
      this.centerReticleEl.classList.remove('is-shutter-pulse');
      void this.centerReticleEl.offsetWidth;
      this.centerReticleEl.classList.add('is-shutter-pulse');
    }
    this.jumpscareLayer.innerHTML = `
      <div class="lt-cam-flash-overlay" aria-hidden="true">
        <div class="lt-cam-viewfinder ${foundAnomaly ? 'is-anomaly' : 'is-normal'}">
          <div class="lt-cam-corner lt-cam-tl"></div>
          <div class="lt-cam-corner lt-cam-tr"></div>
          <div class="lt-cam-corner lt-cam-bl"></div>
          <div class="lt-cam-corner lt-cam-br"></div>
          <div class="lt-cam-badge"></div>
          <div class="lt-cam-msg"></div>
        </div>
      </div>
    `;

    const overlay = this.jumpscareLayer.firstElementChild!;
    const badge = overlay.querySelector('.lt-cam-badge')!;
    const detail = overlay.querySelector('.lt-cam-msg')!;
    const update = (status: CameraSaveStatus, message: string, warning?: string): void => {
      if (this.cameraFeedbackRevision !== revision) return;
      const feedback = warning ? `${displayText(message)} ${displayText(warning)}` : message;
      if (overlay.isConnected) {
        badge.textContent = status === 'pending' ? '📷 MENYIMPAN FOTO…'
          : status === 'failed' ? '📷 FOTO TIDAK TERSIMPAN'
          : foundAnomaly ? '📸 BUKTI ANOMALI TERTANGKAP!' : '📷 KAMERA BUKTI HRD // SCAN RUANGAN';
        detail.textContent = feedback;
        if (this.cameraFlashTimeout !== null) this.sessionClock.clearTimeout(this.cameraFlashTimeout);
        this.cameraFlashTimeout = this.sessionClock.setTimeout(() => {
          overlay.remove();
          this.cameraFlashTimeout = null;
        }, 1850);
      }
      // The toast's live region also reports results after the visual flash has timed out.
      this.showToast(feedback, duration);
    };
    update(initialStatus, initialMessage);
    return update;
  }

  public triggerGhostAmbushFlash(ghostName: string, reduced = false): void {
    this.clearCameraFeedback();
    this.vibrate(reduced ? 35 : 140);
    const label = language === 'en' ? `${ghostName.toUpperCase()} AMBUSH!` : `SERGAPAN ${ghostName.toUpperCase()}!`;
    this.jumpscareLayer.innerHTML = `
      <div class="lt-ghost-ambush${reduced ? ' is-reduced' : ''}" role="alert" aria-live="assertive">
        <div class="lt-ghost-ambush-vignette"></div>
        <div class="lt-ghost-ambush-text">${this.escapeHtml(label)}</div>
      </div>
    `;
    if (this.jumpscareTimeout) this.sessionClock.clearTimeout(this.jumpscareTimeout);
    const overlay = this.jumpscareLayer.firstElementChild;
    this.jumpscareTimeout = this.sessionClock.setTimeout(() => overlay?.remove(), reduced ? 550 : 720);
  }

  public triggerJumpscareOverlay(msg: string): void {
    this.clearCameraFeedback();
    this.vibrate(80);
    this.jumpscareLayer.innerHTML = `
      <div class="lt-jumpscare-flash">
        <div class="lt-jumpscare-box">
          <div class="lt-jumpscare-code">⚠️ PELANGGARAN PROTOKOL LEMBUR ⚠️</div>
          <div class="lt-jumpscare-title">PENALTI LEMBUR ULANG!</div>
          <div class="lt-jumpscare-msg">${this.escapeHtml(msg)}</div>
        </div>
      </div>
    `;

    if (this.jumpscareTimeout) {
      this.sessionClock.clearTimeout(this.jumpscareTimeout);
    }
    const overlay = this.jumpscareLayer.firstElementChild;
    this.jumpscareTimeout = this.sessionClock.setTimeout(() => overlay?.remove(), 2600);
  }

  public showFloorTransition(fromFloor: number, toFloor: number, penaltyReason?: string): void {
    this.clearFloorTransition();

    const isPenalty = Boolean(penaltyReason && penaltyReason.trim().length > 0);
    const directionLabel =
      toFloor <= 1 && fromFloor > toFloor
        ? 'MENUJU LOBI LANTAI 1...'
        : toFloor > fromFloor
        ? `NAIK KE LANTAI ${toFloor}...`
        : `TURUN KE LANTAI ${toFloor}...`;

    const overlay = document.createElement('div');
    overlay.id = 'lt-floor-transition';
    overlay.className = `lt-floor-transition ${isPenalty ? 'is-penalty' : 'is-safe'}`;
    overlay.innerHTML = `
      <div class="lt-elev-door lt-elev-door-left"></div>
      <div class="lt-elev-door lt-elev-door-right"></div>
      <div class="lt-elev-panel">
        <div class="lt-elev-led-row">
          <span class="lt-elev-floor-tag">LT.${fromFloor} → LT.${toFloor}</span>
          <span class="lt-elev-led-arrow">${toFloor > fromFloor ? '▲' : '▼'}</span>
        </div>
        <div class="lt-elev-led-main">
          ${isPenalty ? `RESET KE LANTAI ${toFloor}...` : directionLabel}
        </div>
        ${
          isPenalty
            ? `
          <div class="lt-elev-penalty-box">
            <div class="lt-elev-penalty-title">⚠️ KESALAHAN PROSEDUR HRD:</div>
            <div class="lt-elev-penalty-msg">${this.escapeHtml(penaltyReason || '')}</div>
          </div>
        `
            : `<div class="lt-elev-sub">Pintu Lift Otomatis Menutup • Memeriksa Lantai Berikutnya</div>`
        }
      </div>
    `;

    this.root.appendChild(overlay);
    requestAnimationFrame(() => {
      overlay.classList.add('is-closed');
    });

    const holdMs = isPenalty ? 2100 : 1250;
    this.transitionTimeout = this.sessionClock.setTimeout(() => {
      overlay.classList.add('is-fading');
      this.transitionTimeout = this.sessionClock.setTimeout(() => {
        overlay.remove();
        this.transitionTimeout = null;
      }, 280);
    }, holdMs);
  }

  // ============================================================================
  // 4B. FINAL BOSS LANTAI 1: SIDANG EXIT INTERVIEW MENDADAK (3 RONDE x 9 DETIK)
  // ============================================================================
  public closeFinalBossModal(): void {
    if (this.bossTimerInterval !== null) {
      this.sessionClock.clearInterval(this.bossTimerInterval);
      this.bossTimerInterval = null;
    }
    if (this.bossAdvanceTimeout !== null) {
      this.sessionClock.clearTimeout(this.bossAdvanceTimeout);
      this.bossAdvanceTimeout = null;
    }
    const existing = document.getElementById('lt-boss-modal');
    if (existing) {
      existing.remove();
    }
  }

  public openFinalBossModal(
    config: CustomConfig,
    onComplete: (passedCount: number, totalQuestions: number) => void,
    options?: {
      seed?: number | string;
      onStageProgress?: (passedCount: number, roundIndex: number, totalRounds: number) => void;
    }
  ): void {
    this.closeLaptopMinigame();
    this.closeFinalBossModal();

    const effectiveSeed = options?.seed ?? (this.activeChallengeSeed || undefined);
    const showdown = selectBossShowdown(effectiveSeed, 3);
    const totalQuestions = showdown.totalRounds;
    let currentRound = 0;
    let passedCount = 0;
    let finished = false;

    const modal = document.createElement('div');
    modal.id = 'lt-boss-modal';
    modal.className = 'lt-boss-overlay interactive-ui';
    modal.innerHTML = `
      <div id="lt-boss-frame" class="lt-boss-frame">
        <div class="lt-boss-topbar">
          <div class="lt-boss-alert-pill">🚨 SIDANG EXIT INTERVIEW MENDADAK — LANTAI 1</div>
          <div id="lt-boss-round-pill" class="lt-boss-round-pill">RONDE 1 / ${totalQuestions}</div>
        </div>
        <div class="lt-boss-body">
          <div class="lt-boss-speaker-row">
            <div id="lt-boss-avatar" class="lt-boss-avatar">👔</div>
            <div class="lt-boss-speaker-meta">
              <div class="lt-boss-speaker-name"><span translate="no">${this.escapeHtml(config.bossName)}</span> & Tim HRD</div>
              <div class="lt-boss-speaker-sub"><span translate="no">${this.escapeHtml(config.companyName)}</span> • Pintu Lobi Terkunci!</div>
            </div>
            <div id="lt-boss-timer-txt" class="lt-boss-timer-txt">⏱️ 9.0s</div>
          </div>

          <div id="lt-boss-hp-card" class="lt-boss-hp-card">
            <div class="lt-boss-hp-head">
              <span class="lt-boss-hp-label">💢 OTORITAS PAK BOS</span>
              <span id="lt-boss-hp-val" class="lt-boss-hp-val">100%</span>
            </div>
            <div id="lt-boss-hp-track" class="lt-boss-hp-track">
              <div id="lt-boss-hp-bar" class="lt-boss-hp-bar" style="width: 100%;"></div>
            </div>
          </div>

          <div class="lt-boss-timer-track">
            <div id="lt-boss-timer-bar" class="lt-boss-timer-bar" style="width: 100%;"></div>
          </div>

          <div id="lt-boss-stage"></div>
          <div id="lt-boss-feedback" class="lt-boss-feedback"></div>
        </div>
      </div>
    `;

    this.modalLayer.appendChild(modal);

    const frameEl = modal.querySelector('#lt-boss-frame') as HTMLElement;
    const avatarEl = modal.querySelector('#lt-boss-avatar') as HTMLElement;
    const hpCardEl = modal.querySelector('#lt-boss-hp-card') as HTMLElement;
    const hpTrackEl = modal.querySelector('#lt-boss-hp-track') as HTMLElement;
    const hpBarEl = modal.querySelector('#lt-boss-hp-bar') as HTMLElement;
    const hpValEl = modal.querySelector('#lt-boss-hp-val') as HTMLElement;
    const roundPillEl = modal.querySelector('#lt-boss-round-pill') as HTMLElement;
    const timerTxtEl = modal.querySelector('#lt-boss-timer-txt') as HTMLElement;
    const timerBarEl = modal.querySelector('#lt-boss-timer-bar') as HTMLElement;
    const stageEl = modal.querySelector('#lt-boss-stage') as HTMLElement;
    const feedbackEl = modal.querySelector('#lt-boss-feedback') as HTMLElement;

    const syncBossIntegrityUI = (roundIdx: number, pulseHit = false) => {
      const hpPct = Math.max(0, Math.round(((totalQuestions - passedCount) / totalQuestions) * 100));
      hpValEl.textContent = `${hpPct}%`;
      hpBarEl.style.width = `${hpPct}%`;
      hpTrackEl.classList.toggle('is-cracked-1', passedCount >= 1);
      hpTrackEl.classList.toggle('is-cracked-2', passedCount >= 2);
      hpTrackEl.classList.toggle('is-cracked-3', passedCount >= 3);
      frameEl.classList.toggle('is-cracked-3', passedCount >= 3);
      avatarEl.textContent =
        passedCount === 0
          ? '👔'
          : passedCount === 1
          ? '😠'
          : passedCount === 2
          ? '😰'
          : passedCount === 3
          ? '🤯'
          : '🫠';
      if (pulseHit) {
        hpCardEl.classList.remove('is-glitch-drop');
        void hpCardEl.offsetWidth;
        hpCardEl.classList.add('is-glitch-drop');
      }
      options?.onStageProgress?.(passedCount, roundIdx, totalQuestions);
    };

    const finishBoss = () => {
      if (finished) return;
      finished = true;
      this.closeFinalBossModal();
      onComplete(passedCount, totalQuestions);
    };

    const renderRound = (idx: number) => {
      if (finished) return;
      currentRound = idx;
      roundPillEl.textContent = `RONDE ${idx + 1} / ${totalQuestions} • LOLOS: ${passedCount}`;
      feedbackEl.textContent = '';
      feedbackEl.className = 'lt-boss-feedback';
      frameEl.classList.remove('is-urgent-shake', 'is-hit-shake');
      syncBossIntegrityUI(idx, false);

      if (this.bossTimerInterval !== null) {
        this.sessionClock.clearInterval(this.bossTimerInterval);
        this.bossTimerInterval = null;
      }

      let roundResolved = false;
      const roundLimitMs = 9500;
      const startedAt = this.sessionClock.now();

      const resolveRound = (passed: boolean, msg: string) => {
        if (roundResolved || finished) return;
        roundResolved = true;
        if (this.bossTimerInterval !== null) {
          this.sessionClock.clearInterval(this.bossTimerInterval);
          this.bossTimerInterval = null;
        }
        frameEl.classList.remove('is-urgent-shake');
        stageEl.querySelectorAll('button').forEach((b) => {
          (b as HTMLButtonElement).disabled = true;
        });

        if (passed) {
          passedCount++;
          this.vibrate(22);
          feedbackEl.textContent = msg;
          feedbackEl.className = 'lt-boss-feedback is-pass';
          syncBossIntegrityUI(idx, true);
        } else {
          this.vibrate(55);
          frameEl.classList.add('is-hit-shake');
          feedbackEl.textContent = msg;
          feedbackEl.className = 'lt-boss-feedback is-fail';
          options?.onStageProgress?.(passedCount, idx, totalQuestions);
        }

        roundPillEl.textContent = `RONDE ${idx + 1} / ${totalQuestions} • LOLOS: ${passedCount}`;

        this.bossAdvanceTimeout = this.sessionClock.setTimeout(() => {
          if (idx + 1 < totalQuestions) {
            renderRound(idx + 1);
          } else {
            finishBoss();
          }
        }, 950);
      };

      if (idx < showdown.questions.length) {
        const data = showdown.questions[idx];
        const roundOpts = data.options;
        stageEl.innerHTML = `
          <div class="lt-boss-question-box">
            "${this.escapeHtml(data.question)}"
          </div>
          <div class="lt-boss-choices">
            ${roundOpts
              .map(
                (opt, optIdx) => `
              <button type="button" data-boss-opt="${optIdx}" class="lt-boss-choice-btn">
                💬 "${this.escapeHtml(opt.text)}"
              </button>
            `
              )
              .join('')}
          </div>
        `;

        const btns = stageEl.querySelectorAll<HTMLButtonElement>('[data-boss-opt]');
        btns.forEach((btn) => {
          btn.addEventListener('click', () => {
            if (roundResolved) return;
            const choiceIdx = Number(btn.dataset.bossOpt ?? -1);
            const chosen = roundOpts[choiceIdx];
            if (!chosen) return;
            btn.classList.add(chosen.isPass ? 'is-pass' : 'is-fail');
            resolveRound(chosen.isPass, chosen.feedback);
          });
        });
      } else {
        const contract = showdown.contract;
        stageEl.innerHTML = `
          <div class="lt-boss-question-box">
            "${this.escapeHtml(contract.prompt)}"
          </div>
          <div class="lt-boss-contract-card">
            <div class="lt-boss-contract-title">📜 ${this.escapeHtml(contract.title)} — <span translate="no">${this.escapeHtml(config.companyName.toUpperCase())}</span></div>
            <div class="lt-boss-contract-body">
              ${this.escapeHtml(contract.body)}
            </div>
          </div>
          <div class="lt-boss-sign-arena">
            <div class="lt-boss-trap-lane">
              <button id="lt-boss-trap-btn" type="button" class="lt-boss-trap-btn">
                ${this.escapeHtml(contract.trapLabel)}
              </button>
            </div>
            <button id="lt-boss-win-btn" type="button" class="lt-boss-win-btn">
              ${this.escapeHtml(contract.winLabel)}
            </button>
          </div>
        `;

        const trapBtn = stageEl.querySelector('#lt-boss-trap-btn') as HTMLButtonElement | null;
        const winBtn = stageEl.querySelector('#lt-boss-win-btn') as HTMLButtonElement | null;

        let dodgeOffset = 1;
        let trapTapCount = 0;
        let suppressNextTrapClick = false;

        const dodgeContractTrap = (fromTap: boolean) => {
          if (!trapBtn || roundResolved) return;
          dodgeOffset *= -1;
          const hopX = dodgeOffset * (fromTap ? 28 + trapTapCount * 10 : 20);
          const hopY = fromTap ? (trapTapCount % 2 === 0 ? -6 : 6) : Math.round((Math.random() - 0.5) * 8);
          trapBtn.classList.add('is-dodging');
          trapBtn.style.setProperty('--lt-dodge-x', `${hopX}px`);
          trapBtn.style.setProperty('--lt-dodge-y', `${hopY}px`);
          if (fromTap) {
            trapTapCount++;
            trapBtn.classList.remove('is-dodge-shake');
            void trapBtn.offsetWidth;
            trapBtn.classList.add('is-dodge-shake');
            this.vibrate(24);
            feedbackEl.textContent = `⚠️ Eh jarimu nyaris kepleset ke Kontrak Abadi! (${trapTapCount}/2 peringatan)`;
            feedbackEl.className = 'lt-boss-feedback is-fail';
          }
        };

        trapBtn?.addEventListener('pointerenter', () => {
          if (roundResolved || trapTapCount >= 2) return;
          dodgeContractTrap(false);
        });

        trapBtn?.addEventListener('pointerdown', (e) => {
          if (roundResolved || trapTapCount >= 2) return;
          e.preventDefault();
          suppressNextTrapClick = true;
          this.sessionClock.setTimeout(() => {
            suppressNextTrapClick = false;
          }, 360);
          dodgeContractTrap(true);
        });

        trapBtn?.addEventListener('click', () => {
          if (roundResolved) return;
          if (suppressNextTrapClick) {
            suppressNextTrapClick = false;
            return;
          }
          if (trapTapCount < 2) {
            dodgeContractTrap(true);
            return;
          }
          trapBtn.classList.add('is-triggered');
          resolveRound(false, contract.trapFeedback);
        });

        winBtn?.addEventListener('click', () => {
          winBtn.classList.add('is-triggered');
          resolveRound(true, contract.winFeedback);
        });
      }

      this.bossTimerInterval = this.sessionClock.setInterval(() => {
        if (roundResolved || finished) return;
        const elapsed = this.sessionClock.now() - startedAt;
        const remainMs = Math.max(0, roundLimitMs - elapsed);
        const pct = (remainMs / roundLimitMs) * 100;
        timerTxtEl.textContent = `⏱️ ${(remainMs / 1000).toFixed(1)}s`;
        timerTxtEl.classList.toggle('is-urgent', remainMs < 3500);
        timerBarEl.style.width = `${pct}%`;
        timerBarEl.classList.toggle('is-urgent', remainMs < 3500);
        frameEl.classList.toggle('is-urgent-shake', remainMs < 3500 && remainMs > 0);

        if (remainMs <= 0) {
          resolveRound(
            false,
            '⏰ WAKTU HABIS! HRD langsung mencentang persetujuan lembur sepihak!'
          );
        }
      }, 90);
    };

    renderRound(0);
  }

  // ============================================================================
  // 5. END SCREEN & VIRAL "STRUK SLIP GAJI" 2D CANVAS + WEB SHARE API
  // ============================================================================
  private formatGameModeLabel(mode: GameMode): string {
    const labels: Record<GameMode, string> = {
      normal: 'SHIFT NORMAL',
      sprint: 'SHIFT KILAT',
      daily: 'SHIFT HARIAN',
      endless: 'LEMBUR ABADI',
    };
    return labels[mode] || 'SHIFT NORMAL';
  }

  private resolveEndingDef(victory: boolean, state: GameState): EndingDef {
    const fallbackType: EndingType = !victory
      ? 'tumbal_proyek'
      : (state.anomalyPhotosCaptured || 0) >= 4
      ? 'whistleblower'
      : state.sanity >= 75 && state.finalBossCompleted !== false
      ? 'resign_elegan'
      : 'budak_abadi';
    const targetId = state.endingType || fallbackType;
    return ENDINGS_LIST.find((e) => e.id === targetId) || ENDINGS_LIST[2];
  }

  public showDemoEndScreen(state: GameState, outcome: DemoOutcome): void {
    this.closeLaptopMinigame();
    this.closeFinalBossModal();
    this.clearFloorTransition();
    this.closeActiveOverlay();
    this.hudInputLifetime?.abort(); this.hudInputLifetime = null;
    this.hudContainer?.remove(); this.hudContainer = null;
    this.sanityVignetteEl = null;
    this.modalLayer.replaceChildren(createDemoEndScreen(state, outcome, () => this.callbacks.onRestartGame()));
  }

  public showEndScreen(
    victory: boolean,
    state: GameState,
    config: CustomConfig,
    allAnomalies: AnomalyDef[] = this.anomaliesList,
    missions?: StoryProgress,
    onward?: {label: string; go(): void}
  ): void {
    this.closeLaptopMinigame();
    this.closeFinalBossModal();
    this.clearFloorTransition();
    this.sanityVignetteEl = null;
    this.touchTurn180BtnEl = null;
    this.touchUvBtnEl = null;
    this.emfMeterEl = null;
    this.sidakBannerEl = null;
    if (this.hudContainer) {
      this.hudContainer.remove();
      this.hudContainer = null;
    }

    const totalAnomalies = Math.max(allAnomalies.length, 80);
    const freshProfile = this.callbacks.onGetProfile?.() ?? this.currentProfile;
    this.currentProfile = freshProfile;
    const totalUnlockedAchIds = freshProfile.achievements || [];
    const newlyUnlockedDefs: AchievementDef[] = state.newlyUnlockedAchievements || [];
    const totalUnlockedAchCount = new Set([
      ...totalUnlockedAchIds,
      ...newlyUnlockedDefs.map((a) => a.id),
    ]).size;
    const rankTitle = this.computeEmployeeRank(victory, state);
    const slipNumbers = this.computeSalarySlipNumbers(victory, state);
    const endingDef = this.resolveEndingDef(victory, state);
    const unlockedEndingsCount = new Set([
      ...(freshProfile.unlockedEndings || []),
      endingDef.id,
    ]).size;
    const bestStreak = Math.max(state.bestStreak || 0, state.correctStreak || 0);
    const challengeSeed = state.challengeSeed || config.challengeSeed || 'LMB-400';
    const capturedPhotos: CapturedPhoto[] = Array.isArray(state.capturedPhotos)
      ? state.capturedPhotos
      : [];

    const buildChallengeUrl = () => {
      try {
        const url = new URL(window.location.href);
        url.search = '';
        url.searchParams.set('seed', challengeSeed);
        if(language==='en')url.searchParams.set('lang','en');
        url.searchParams.set('pt', config.companyName);
        url.searchParams.set('boss', config.bossName);
        url.searchParams.set('mode', state.gameMode || 'normal');
        return url.toString();
      } catch {
        return `${window.location.origin}${window.location.pathname}?seed=${encodeURIComponent(challengeSeed)}&pt=${encodeURIComponent(config.companyName)}&boss=${encodeURIComponent(config.bossName)}&mode=${encodeURIComponent(state.gameMode || 'normal')}${language==='en'?'&lang=en':''}`;
      }
    };

    const overlay = document.createElement('div');
    overlay.className = 'lt-end-screen interactive-ui';

    const historyRows =
      state.history.length > 0
        ? state.history
            .slice(-8)
            .map(
              (h) => `
              <div class="lt-hist-row ${h.correct ? 'is-ok' : 'is-bad'}">
                <span>Lt.${h.floor}</span>
                <span>${h.hadAnomaly ? `⚠️ ${this.escapeHtml(h.anomalyTitle || 'Anomali')}` : '✅ Kantor Normal'}</span>
                <span>${h.correct ? 'TEPAT' : 'SALAH'}</span>
              </div>
            `
            )
            .join('')
        : `<div class="lt-hist-empty">Belum ada catatan lantai.</div>`;

    overlay.innerHTML = `
      <div class="lt-end-container">
        <!-- Left Column: Summary & History -->
        <div class="lt-end-left">
          <div class="lt-end-badge ${victory ? 'is-win' : 'is-lose'}">
            ${victory ? '🌅 JAM 06:00 WIB — BERHASIL PULANG KE LOBI!' : '💀 TUMBANG LEMBUR DI GEDUNG KANTOR'}
          </div>
          <h1 class="lt-end-title">
            ${victory ? (missions ? 'TAMAT · PENUNGGU JAM NOL' : 'SELAMAT! KAMU BEBAS DARI LEMBUR!') : 'EVALUASI AKHIR SHIFT MALAM'}
          </h1>

          ${onward ? '<button id="lt-journey-onward" class="lt-btn lt-btn-primary">'+this.escapeHtml(onward.label)+'</button>' : ''}
          <!-- Ending Cerita Badge & Epilog v6.0 -->
          <div class="lt-end-ending-card is-ending-${endingDef.id}">
            <div class="lt-end-ending-art">${endingDef.icon}</div>
            <div class="lt-end-ending-body">
              <div class="lt-end-ending-top">
                <span class="lt-end-ending-kicker">🎬 ENDING CERITA (${unlockedEndingsCount}/${ENDINGS_LIST.length} KOLEKSI)</span>
                <span class="lt-end-streak-pill">🔥 Best Streak: ${bestStreak}x</span>
              </div>
              <div class="lt-end-ending-title">${this.escapeHtml(endingDef.title)}</div>
              <div class="lt-end-ending-sub">${this.escapeHtml(endingDef.subtitle)}</div>
              <blockquote class="lt-end-ending-epilogue">"${this.escapeHtml(victory && config.episodeMode && state.gameOverReason ? state.gameOverReason : endingDef.epilogue)}"</blockquote>
            </div>
          </div>

          <p class="lt-end-reason">
            ${this.escapeHtml(
              (victory && missions ? `Misi cerita selesai · ${missions.completed}/${missions.total}. Pilihan radio dan rekan yang kamu bawa menentukan akhir shift ini.` : state.gameOverReason) ||
                (victory
                  ? `Kamu berhasil menembus gedung ${config.companyName} hingga Lobi Lantai 1 dengan selamat!`
                  : `Kewarasan atau Kafeinmu habis diteror revisi ${config.bossName}.`)
            )}
          </p>

          <div class="lt-rank-box">
            <div class="lt-rank-top-row">
              <div>
                <div class="lt-rank-label">🏆 PANGKAT EVALUASI HRD:</div>
                <div class="lt-rank-value">${this.escapeHtml(rankTitle)}</div>
              </div>
              <div class="lt-end-seed-chip">🎲 SEED #${this.escapeHtml(challengeSeed)}</div>
            </div>
            <div class="lt-end-career-sub">
              💼 Karir: <strong>${this.escapeHtml(state.careerTitle || 'Anak Magang')} (Lv.${state.careerLevel || 1})</strong> •
              💳 Dompet Lembur: <strong>${this.formatRupiah(state.walletRp || 0)}</strong>
            </div>
          </div>

          <div class="lt-stats-grid">
            <div class="lt-stat-item">
              <span class="lt-stat-num">${state.correctDecisions}</span>
              <span class="lt-stat-lbl">Keputusan Tepat</span>
            </div>
            <div class="lt-stat-item">
              <span class="lt-stat-num">${state.revisionsCompleted}</span>
              <span class="lt-stat-lbl">Revisi Selesai</span>
            </div>
            <div class="lt-stat-item">
              <span class="lt-stat-num">${state.discoveredAnomalyIds.length}/${totalAnomalies}</span>
              <span class="lt-stat-lbl">Koleksi Anomali</span>
            </div>
            <div class="lt-stat-item">
              <span class="lt-stat-num">🔥 ${bestStreak}x</span>
              <span class="lt-stat-lbl">Best Combo Streak</span>
            </div>
            <div class="lt-stat-item">
              <span class="lt-stat-num">${this.formatRupiah(slipNumbers.netPay)}</span>
              <span class="lt-stat-lbl">Total Slip Gaji THP</span>
            </div>
            <div class="lt-stat-item">
              <span class="lt-stat-num">${this.formatDurationShort(state.runDurationSec || 0)}</span>
              <span class="lt-stat-lbl">Durasi Lembur</span>
            </div>
            <div class="lt-stat-item">
              <span class="lt-stat-num">${state.team?.completedCount || 0}</span>
              <span class="lt-stat-lbl">Bantuan Rekan Selesai</span>
            </div>
            <div class="lt-stat-item">
              <span class="lt-stat-num">${this.formatRupiah(state.team?.totalBonusRp || 0)}</span>
              <span class="lt-stat-lbl">Insentif Tim Lembur</span>
            </div>
            <div class="lt-stat-item">
              <span class="lt-stat-num">${state.crisis?.resolvedCount || 0} / ${state.crisis?.failedCount || 0}</span>
              <span class="lt-stat-lbl">Krisis Teratasi / Gagal</span>
            </div>
            <div class="lt-stat-item">
              <span class="lt-stat-num">${this.formatRupiah(state.crisis?.totalSpentRp || 0)}</span>
              <span class="lt-stat-lbl">Biaya Vendor Shift Ini</span>
            </div>
            <div class="lt-stat-item">
              <span class="lt-stat-num">${state.investigation?.collected.length || 0}/4</span>
              <span class="lt-stat-lbl">Arsip Proyek Jam Nol</span>
            </div>
            <div class="lt-stat-item">
              <span class="lt-stat-num" style="font-size:14px">${state.investigation?.decision === 'protect' ? 'Lindungi Tim' : state.investigation?.decision === 'expose' ? 'Ekspos Proyek' : 'Belum Diputuskan'}</span>
              <span class="lt-stat-lbl">Keputusan Berkas Induk</span>
            </div>
          </div>

          <div class="lt-end-ach-section">
            <div class="lt-end-ach-head">
              <span>🏅 LENCANA PRESTASI HRD</span>
              <span class="lt-end-ach-total">${totalUnlockedAchCount} / ${ACHIEVEMENTS_LIST.length} Terbuka</span>
            </div>
            ${
              newlyUnlockedDefs.length > 0
                ? `<div class="lt-end-ach-list">
                    ${newlyUnlockedDefs
                      .map(
                        (ach) => `
                        <div class="lt-end-ach-item">
                          <span class="lt-end-ach-icon">${ach.icon}</span>
                          <div class="lt-end-ach-info">
                            <div class="lt-end-ach-title">BARU TERBUKA: ${this.escapeHtml(ach.title)}</div>
                            <div class="lt-end-ach-desc">${this.escapeHtml(ach.description)}</div>
                          </div>
                        </div>`
                      )
                      .join('')}
                  </div>`
                : `<div class="lt-end-ach-empty">Belum ada lencana baru pada shift ini. Cek panel 🏅 Lencana HRD di lobi!</div>`
            }
          </div>

          <div class="lt-hist-box">
            <div class="lt-hist-title">📜 RIWAYAT LANTAI TERAKHIR:</div>
            <div class="lt-hist-list">${historyRows}</div>
          </div>

          <div class="lt-polaroid-section">
            <div class="lt-polaroid-head">
              <span>📸 ALBUM FOTO BUKTI KEJADIAN NYATA (${capturedPhotos.length})</span>
              <span class="lt-polaroid-sub">Tap foto untuk perbesar / simpan</span>
            </div>
            ${
              capturedPhotos.length > 0
                ? `
              <div class="lt-polaroid-grid">
                ${capturedPhotos
                  .map(
                    (photo, idx) => `
                  <div class="lt-polaroid-card ${photo.hasAnomaly ? 'is-anomaly' : 'is-safe'}" data-photo-idx="${idx}" role="button" tabindex="0">
                    <div class="lt-polaroid-img-wrap">
                      <img src="${this.escapeHtml(photo.imageDataUrl)}" alt="Foto Bukti Lantai ${photo.floor}" loading="lazy" />
                      <span class="lt-polaroid-stamp ${photo.hasAnomaly ? 'is-anomaly' : 'is-safe'}">
                        ${photo.hasAnomaly ? 'TERBUKTI ANOMALI' : 'AMAN / HALU'}
                      </span>
                      <button class="lt-polaroid-dl-mini" data-photo-dl="${idx}" type="button" title="Simpan Foto Bukti">📥</button>
                    </div>
                    <div class="lt-polaroid-cap">
                      <div class="lt-polaroid-meta">Lt.${photo.floor} • ${this.escapeHtml(photo.timestamp)}</div>
                      <div class="lt-polaroid-title">
                        ${
                          photo.hasAnomaly
                            ? this.escapeHtml(photo.anomalyTitle || 'Kejanggalan Terdeteksi')
                            : 'Ruangan Normal / Halu'
                        }
                      </div>
                    </div>
                  </div>
                `
                  )
                  .join('')}
              </div>
            `
                : `<div class="lt-polaroid-empty">📷 Belum ada foto bukti yang dijepret. Pakai Kamera HP <strong>[C / 📸]</strong> saat lembur untuk mengabadikan anomali nyata!</div>`
            }
          </div>

          <!-- Viral Challenge Friend CTA -->
          <div class="lt-challenge-share-box">
            <button id="lt-btn-copy-challenge" class="lt-btn lt-btn-challenge" type="button">
              ⚔️ SALIN LINK TANTANG TEMAN (SEED SAMA)
            </button>
            <div id="lt-challenge-link-hint" class="lt-challenge-link-hint">
              Adu cepat lolos di <span translate="no">${this.escapeHtml(config.companyName)}</span> dengan urutan anomali 100% sama (#${this.escapeHtml(challengeSeed)})!
            </div>
          </div>

          <div class="lt-end-actions">
            <button id="lt-btn-restart" class="lt-btn lt-btn-primary">
              🔄 LEMBUR LAGI (MAIN ULANG)
            </button>
            <button id="lt-btn-end-dossier" class="lt-btn lt-btn-secondary">
              📁 KAMUS ANOMALI (${state.discoveredAnomalyIds.length}/${totalAnomalies})
            </button>
          </div>
        </div>

        <!-- Right Column: Viral 2D Canvas Slip Gaji & Evaluasi HRD -->
        <div class="lt-end-right">
          <div class="lt-slip-header-bar">
            <span>🧾 STRUK SLIP GAJI & SURAT EVALUASI HRD (SIAP SHARE!)</span>
          </div>
          <div class="lt-canvas-wrap">
            <canvas id="lt-slip-canvas" width="720" height="1240"></canvas>
          </div>
          <div class="lt-slip-actions">
            <button id="lt-btn-share-native" class="lt-btn lt-btn-slip-share">
              📲 BAGIKAN KE IG / WA / TIKTOK (SHARE HP)
            </button>
            ${state.gameMode === 'daily' ? `<button id="lt-btn-daily-emoji" class="lt-btn lt-btn-secondary" type="button">🏢 SALIN HASIL EMOJI HARIAN (WORDLE)</button><div id="lt-daily-leaderboard-box" style="margin-top:8px;padding:10px;border:1px solid rgba(148,163,184,0.3);border-radius:6px;background:rgba(7,18,15,0.75)"><div style="font:700 11px/1.4 'JetBrains Mono',monospace;color:#f3e8be">🏆 PAPAN PERINGKAT SHIFT HARIAN NASIONAL</div><div id="lt-daily-leaderboard-body" style="font-size:11px;opacity:.8;margin-top:4px">Memuat peringkat harian…</div></div>` : ''}
            <div class="lt-slip-sub-btns">
              <button id="lt-btn-download-slip" class="lt-btn lt-btn-slip-dl">
                📥 DOWNLOAD .PNG
              </button>
              <button id="lt-btn-copy-slip" class="lt-btn lt-btn-slip-copy">
                📋 COPY GAMBAR
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    this.closeActiveOverlay();
    this.modalLayer.innerHTML = '';
    this.modalLayer.appendChild(overlay);

    const canvas = overlay.querySelector('#lt-slip-canvas') as HTMLCanvasElement;
    this.renderSalarySlipCanvas(canvas, victory, state, config, rankTitle, slipNumbers, allAnomalies);

    if (state.gameMode === 'daily') {
      const lbBody = overlay.querySelector<HTMLElement>('#lt-daily-leaderboard-body');
      if (lbBody) {
        void fetchDailyLeaderboard(getTodayWibDateStr()).then((res) => {
          if (!lbBody.isConnected) return;
          if (!res) {
            lbBody.textContent = text(
              'Papan peringkat online aktif otomatis saat terhubung ke server publik.',
              'Online leaderboard activates automatically when connected to the public server.',
            );
            return;
          }
          lbBody.innerHTML = renderDailyLeaderboardHtml(res.entries, language);
        });
      }
    }

    if (onward) overlay.querySelector('#lt-journey-onward')?.addEventListener('click', onward.go);
    const restartBtn = overlay.querySelector('#lt-btn-restart') as HTMLButtonElement;
    const dossierBtn = overlay.querySelector('#lt-btn-end-dossier') as HTMLButtonElement;
    const copyChallengeBtn = overlay.querySelector('#lt-btn-copy-challenge') as HTMLButtonElement;
    const challengeHintEl = overlay.querySelector('#lt-challenge-link-hint') as HTMLElement;
    const shareNativeBtn = overlay.querySelector('#lt-btn-share-native') as HTMLButtonElement;
    const downloadBtn = overlay.querySelector('#lt-btn-download-slip') as HTMLButtonElement;
    const copyBtn = overlay.querySelector('#lt-btn-copy-slip') as HTMLButtonElement;

    copyChallengeBtn.addEventListener('click', async () => {
      this.vibrate(20);
      const challengeUrl = buildChallengeUrl();
      let copied = false;
      try {
        await navigator.clipboard.writeText(challengeUrl);
        copied = true;
      } catch {
        try {
          const tempInput = document.createElement('input');
          tempInput.value = challengeUrl;
          document.body.appendChild(tempInput);
          tempInput.select();
          copied = document.execCommand('copy');
          tempInput.remove();
        } catch {
          copied = false;
        }
      }

      if (copied) {
        copyChallengeBtn.textContent = `✅ LINK SEED #${challengeSeed} DISALIN!`;
        if (challengeHintEl) {
          challengeHintEl.textContent = `Siap paste ke grup WA kantor! Temanmu akan menghadapi lantai & anomali yang persis sama.`;
        }
        this.showToast(`⚔️ Link Tantang Teman (#${challengeSeed}) berhasil disalin!`, 3600);
      } else if (navigator.share) {
        try {
          await navigator.share({
            title: language==='en' ? `Lembur Terakhir challenge — ${config.companyName}` : `Tantangan Lembur Terakhir - ${config.companyName}`,
            text: language==='en' ? `Can you survive the same night shift at ${config.companyName}? Try seed #${challengeSeed} and see how far you get.` : `Berani adu nyali di ${config.companyName}? Mainkan Seed #${challengeSeed} yang sama persis denganku!`,
            url: challengeUrl,
          });
        } catch {
          // user cancelled
        }
      } else {
        window.prompt(language==='en'?'Copy this challenge link to send to a friend':'Salin link tantangan ini ke teman kantormu:', challengeUrl);
      }
    });

    restartBtn.addEventListener('click', () => {
      this.vibrate(15);
      this.modalLayer.innerHTML = '';
      this.callbacks.onRestartGame();
    });

    dossierBtn.addEventListener('click', () => {
      this.vibrate(12);
      this.openDossierModal(state.discoveredAnomalyIds);
    });

    overlay.querySelectorAll<HTMLElement>('[data-photo-idx]').forEach((card) => {
      card.addEventListener('click', (e) => {
        const target = e.target as HTMLElement;
        if (target.closest('[data-photo-dl]')) return;
        const idx = Number(card.dataset.photoIdx ?? -1);
        const photo = capturedPhotos[idx];
        if (photo) {
          this.vibrate(12);
          this.openPhotoLightbox(photo, config.companyName);
        }
      });
    });

    overlay.querySelectorAll<HTMLButtonElement>('[data-photo-dl]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = Number(btn.dataset.photoDl ?? -1);
        const photo = capturedPhotos[idx];
        if (photo) {
          this.vibrate(15);
          this.downloadCapturedPhoto(photo);
        }
      });
    });

    const triggerDownload = () => {
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      const safeName = config.playerName.replace(/[^a-z0-9]/gi, '_').toLowerCase() || 'karyawan';
      link.download = `slip-gaji-lembur-${safeName}.png`;
      link.href = dataUrl;
      link.click();
      this.showToast('📥 Gambar Struk Slip Gaji berhasil di-download!');
    };

    downloadBtn.addEventListener('click', () => {
      this.vibrate(15);
      trackCommercialEvent('slip_download', { mode: state.gameMode || 'normal', victory });
      triggerDownload();
    });

    overlay.querySelector('#lt-btn-daily-emoji')?.addEventListener('click', async () => {
      this.vibrate(15);
      const emojiText = buildDailyEmojiShareText({
        dateWib: getTodayWibDateStr(),
        timeLabel: this.formatDurationShort(state.runDurationSec || 0),
        history: state.history.map((h) => ({ correct: h.correct, hadAnomaly: h.hadAnomaly })),
        won: victory,
        bonusLabel: this.formatRupiah(slipNumbers.netPay),
        lang: language,
        url: getPublicShareBase(),
      });
      trackCommercialEvent('daily_emoji_share', { victory });
      try {
        await navigator.clipboard.writeText(emojiText);
        this.showToast('🏢 Hasil Shift Harian disalin! Siap paste ke grup WA / X / komentar TikTok.', 3800);
      } catch {
        window.prompt(language === 'en' ? 'Copy your Daily Shift result:' : 'Salin hasil Shift Harian:', emojiText);
      }
    });

    shareNativeBtn.addEventListener('click', () => {
      this.vibrate(20);
      canvas.toBlob(async (blob) => {
        if (!blob) {
          triggerDownload();
          return;
        }
        const safeName = config.playerName.replace(/[^a-z0-9]/gi, '_').toLowerCase() || 'karyawan';
        const file = new File([blob], `slip-gaji-${safeName}.png`, { type: 'image/png' });
        const challengeUrl = buildChallengeUrl();
        const shareData: ShareData = {
          title: language==='en' ? `Overtime payslip — ${config.companyName}` : `Slip Gaji Lembur - ${config.companyName}`,
          text: language==='en' ? `I worked overtime at ${config.companyName} for ${config.bossName}. Ending: ${displayText(endingDef.title)}. Rank: ${displayText(rankTitle)}. Take-home pay: ${this.formatRupiah(slipNumbers.netPay)}. Can you beat my score on seed #${challengeSeed}?` : `Hasil lemburku di ${config.companyName} bareng ${config.bossName}: Ending "${endingDef.title}" & Pangkat "${rankTitle}" (THP: ${this.formatRupiah(slipNumbers.netPay)}, Seed #${challengeSeed})! Coba kalahkan skorku:`,
          url: challengeUrl,
          files: [file],
        };

        try {
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share(shareData);
            this.showToast('📲 Struk Slip Gaji berhasil dibagikan!');
            return;
          }
          if (navigator.share) {
            await navigator.share({
              title: shareData.title,
              text: shareData.text,
              url: challengeUrl,
            });
            return;
          }
        } catch {
          // User cancelled or browser blocked file share -> fallback to download
        }
        triggerDownload();
      }, 'image/png');
    });

    copyBtn.addEventListener('click', () => {
      this.vibrate(15);
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        try {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          this.showToast('📋 Gambar Slip Gaji disalin ke Clipboard! Siap paste ke WA/IG/X.');
        } catch {
          triggerDownload();
        }
      }, 'image/png');
    });
  }

  private downloadCapturedPhoto(photo: CapturedPhoto): void {
    try {
      const link = document.createElement('a');
      const tag = photo.hasAnomaly ? 'anomali' : 'normal';
      link.download = `foto-bukti-lt${photo.floor}-${tag}.jpg`;
      link.href = photo.imageDataUrl;
      link.click();
      this.showToast(`📥 Foto bukti Lantai ${photo.floor} berhasil disimpan!`);
    } catch {
      this.showToast('⚠️ Gagal menyimpan foto bukti di browser ini.');
    }
  }

  private openPhotoLightbox(photo: CapturedPhoto, companyName: string): void {
    const existing = document.getElementById('lt-photo-lightbox');
    if (existing) this.closeActiveOverlay();

    const modal = document.createElement('div');
    modal.id = 'lt-photo-lightbox';
    modal.className = 'lt-dossier-overlay interactive-ui';
    modal.innerHTML = `
      <div class="lt-lightbox-box">
        <div class="lt-dossier-header">
          <div>
            <div class="lt-title-badge">ARSIP BUKTI KAMERA HP // <span translate="no">${this.escapeHtml(companyName)}</span></div>
            <h3 id="lt-lightbox-title">📸 FOTO BUKTI LANTAI ${photo.floor} (${this.escapeHtml(photo.timestamp)})</h3>
          </div>
          <button id="lt-lightbox-close" class="lt-btn lt-btn-small lt-btn-danger" type="button">✕ Tutup</button>
        </div>
        <div class="lt-lightbox-body">
          <div class="lt-lightbox-polaroid">
            <div class="lt-lightbox-img-wrap">
              <img src="${this.escapeHtml(photo.imageDataUrl)}" alt="Foto Bukti Lantai ${photo.floor}" />
              <span class="lt-polaroid-stamp is-large ${photo.hasAnomaly ? 'is-anomaly' : 'is-safe'}">
                ${photo.hasAnomaly ? 'TERBUKTI ANOMALI' : 'AMAN / HALU'}
              </span>
            </div>
            <div class="lt-lightbox-caption">
              <div class="lt-lightbox-cap-title">
                ${
                  photo.hasAnomaly
                    ? `⚠️ ${this.escapeHtml(photo.anomalyTitle || 'Anomali Terdeteksi')}`
                    : '✅ Kondisi Ruangan Normal / Halu Lembur'
                }
              </div>
              <div class="lt-lightbox-cap-meta">
                Lokasi: Lantai ${photo.floor} • Waktu Jepret: ${this.escapeHtml(photo.timestamp)} WIB
              </div>
            </div>
          </div>
          <div class="lt-lightbox-actions">
            <button id="lt-lightbox-polaroid" class="lt-btn lt-btn-primary" type="button">
              📲 BAGIKAN KARTU POLAROID (4:5 + QR)
            </button>
            <button id="lt-lightbox-download" class="lt-btn lt-btn-secondary" type="button">
              📥 SIMPAN FOTO MENTAH (.JPG)
            </button>
          </div>
        </div>
      </div>
    `;

    const closeBtn = modal.querySelector('#lt-lightbox-close') as HTMLButtonElement | null;
    const closeLightbox = this.mountModalOverlay(modal, 'lt-lightbox-title', closeBtn);

    closeBtn?.addEventListener('click', closeLightbox);
    modal.querySelector('#lt-lightbox-polaroid')?.addEventListener('click', async () => {
      this.vibrate(18);
      trackCommercialEvent('polaroid_share', { anomaly: photo.hasAnomaly, floor: photo.floor });
      const blob = await renderPolaroidShareBlob({
        imageDataUrl: photo.imageDataUrl,
        floorLabel: language === 'en' ? `Floor ${photo.floor}` : `Lantai ${photo.floor}`,
        title: photo.hasAnomaly
          ? displayText(photo.anomalyTitle || 'Anomali Terdeteksi')
          : text('Kondisi Ruangan Normal', 'Normal Office Floor'),
        timestamp: photo.timestamp,
        hasAnomaly: photo.hasAnomaly,
        companyName,
        lang: language,
        shareUrl: getPublicShareBase(),
      });
      if (!blob) {
        this.downloadCapturedPhoto(photo);
        return;
      }
      const file = new File([blob], `polaroid-lembur-lt${photo.floor}.png`, { type: 'image/png' });
      try {
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `Lembur Terakhir — ${companyName}`,
            text: text(`Foto bukti lembur Lantai ${photo.floor}! Berani coba?`, `Overtime evidence from Floor ${photo.floor}! Dare to play?`),
            url: getPublicShareBase(),
            files: [file],
          });
          this.showToast('📲 Kartu Polaroid (+QR) berhasil dibagikan!');
          return;
        }
      } catch {
        // Fallback to download
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `polaroid-lembur-lt${photo.floor}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      this.showToast('📥 Kartu Polaroid (+QR) siap post ke IG Story / TikTok / WA!');
    });
    modal.querySelector('#lt-lightbox-download')?.addEventListener('click', () => {
      this.vibrate(15);
      this.downloadCapturedPhoto(photo);
    });
  }

  private computeEmployeeRank(victory: boolean, state: GameState): string {
    if (state.gameMode === 'endless' && state.floor >= 15) {
      return 'CEO GAIB LANTAI TAK TERHINGGA ★';
    }
    if (victory && state.wrongDecisions === 0 && (state.anomalyPhotosCaptured || 0) >= 2) {
      return 'AUDITOR PARANORMAL TELADAN ★';
    }
    if (victory && state.wrongDecisions === 0) {
      return 'KARYAWAN TELADAN ANTI-SANTET ★';
    }
    if (victory && state.discoveredAnomalyIds.length >= 6) {
      return 'DETEKTIF PARANORMAL HRD';
    }
    if (victory) {
      return 'PEJUANG COMMUTER LINE SUBUH';
    }
    if (state.coffeesConsumed >= 4) {
      return 'INVESTOR UTAMA ES KOPI SUSU GULA AREN';
    }
    if (state.wrongDecisions >= 3) {
      return 'TUMBAL PROYEK LANTAI 13';
    }
    return 'BUDAK KORPORAT ABADI (KONTRAK SEUMUR HIDUP)';
  }

  private computeSalarySlipNumbers(victory: boolean, state: GameState) {
    const basePay = victory ? 450000 : 125000;
    const revBonus = state.revisionsCompleted * 35000;
    const anomalyBonus = state.correctDecisions * 50000;
    const extraOvertimeBonus = state.overtimeBonusRp || 0;
    const coffeeAllowance = state.coffeesConsumed * 22000;
    const wrongPenalty = state.wrongDecisions * 95000;
    const adminDeduction = 13000;
    const netPay = Math.max(
      -250000,
      basePay +
        revBonus +
        anomalyBonus +
        extraOvertimeBonus +
        coffeeAllowance -
        wrongPenalty -
        adminDeduction
    );

    return {
      basePay,
      revBonus,
      anomalyBonus,
      extraOvertimeBonus,
      coffeeAllowance,
      wrongPenalty,
      adminDeduction,
      netPay,
    };
  }

  private formatRupiah(amount: number): string {
    const sign = amount < 0 ? '-' : '';
    const abs = Math.abs(amount);
    return `${sign}Rp ${abs.toLocaleString(displayLocale)}`;
  }

  private renderSalarySlipCanvas(
    canvas: HTMLCanvasElement,
    victory: boolean,
    state: GameState,
    config: CustomConfig,
    rankTitle: string,
    nums: ReturnType<GameUI['computeSalarySlipNumbers']>,
    allAnomalies: AnomalyDef[]
  ): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const totalAnomalies = Math.max(allAnomalies.length, 80);
    const seedCode = state.challengeSeed || config.challengeSeed || 'RANDOM';
    const endingDef = this.resolveEndingDef(victory, state);
    const bestStreak = Math.max(state.bestStreak || 0, state.correctStreak || 0);

    const perkLabels: Record<string, string> = {
      perk_tumbler: 'Tumbler SCBD',
      perk_kamera_pro: 'HP Flagship',
      perk_jimat_hrd: 'Lanyard Keramat',
      perk_sepatu_lari: 'Pantofel Racing',
    };
    const activePerkNames =
      state.activePerks && state.activePerks.length > 0
        ? state.activePerks.map((id) => perkLabels[id] || id).join(', ')
        : 'Tidak Ada (Polosan)';

    ctx.fillStyle = '#f8f5eb';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.025)';
    for (let y = 0; y < H; y += 6) {
      ctx.fillRect(0, y, W, 2);
    }

    // Serrated receipt teeth
    ctx.fillStyle = '#0f172a';
    const teeth = 24;
    const toothW = W / teeth;
    for (let i = 0; i < teeth; i++) {
      ctx.beginPath();
      ctx.moveTo(i * toothW, 0);
      ctx.lineTo(i * toothW + toothW / 2, 14);
      ctx.lineTo((i + 1) * toothW, 0);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(i * toothW, H);
      ctx.lineTo(i * toothW + toothW / 2, H - 14);
      ctx.lineTo((i + 1) * toothW, H);
      ctx.fill();
    }

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3;
    ctx.strokeRect(28, 30, W - 56, H - 60);

    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.font = '800 25px "JetBrains Mono", monospace';
    ctx.fillText(config.companyName.toUpperCase().slice(0, 34), W / 2, 80);

    ctx.font = '600 15px "JetBrains Mono", monospace';
    ctx.fillStyle = '#475569';
    ctx.fillText('DIVISI HRD & PENGAWASAN LEMBUR LANTAI 13', W / 2, 106);
    ctx.fillText('STRUK SLIP GAJI & SURAT EVALUASI KARYAWAN', W / 2, 128);

    const drawDashedLine = (y: number) => {
      ctx.save();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(48, y);
      ctx.lineTo(W - 48, y);
      ctx.stroke();
      ctx.restore();
    };

    drawDashedLine(146);

    ctx.textAlign = 'left';
    ctx.font = '700 15.5px "JetBrains Mono", monospace';
    const metaRows = [
      ['NAMA KARYAWAN', `: ${config.playerName.slice(0, 32)}`],
      ['ATASAN LANGSUNG', `: ${config.bossName.slice(0, 32)}`],
      ['PANGKAT KARIR', `: ${(state.careerTitle || 'Anak Magang').slice(0, 26)} (Lv.${state.careerLevel || 1})`],
      [
        'MODE / SHIFT AKHIR',
        `: ${(state.gameMode || 'normal').toUpperCase()} // ${state.timeString} WIB (LT.${state.floor})`,
      ],
      ['KODE SEED TANTANGAN', `: #${seedCode}`],
      ['STATUS EVALUASI', `: ${victory ? 'LOLOS PULANG KE LOBI' : 'TERJEBAK LEMBUR ABADI'}`],
      ['ENDING CERITA', `: ${endingDef.icon} ${endingDef.title.toUpperCase()}`],
      ['BEST STREAK', `: ${bestStreak}x TEBAK BENAR BERUNTUN`],
    ];

    let y = 178;
    for (const [k, v] of metaRows) {
      ctx.fillStyle = '#334155';
      ctx.fillText(k, 52, y);
      ctx.fillStyle = '#0f172a';
      ctx.fillText(v, 276, y);
      y += 26;
    }

    ctx.fillStyle = victory ? '#065f46' : '#7f1d1d';
    ctx.fillRect(48, y + 4, W - 96, 46);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '800 17px "JetBrains Mono", monospace';
    ctx.fillText(`PANGKAT: ${rankTitle}`, W / 2, y + 33);

    y += 70;
    drawDashedLine(y);

    y += 30;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 17px "JetBrains Mono", monospace';
    ctx.fillText('RINCIAN KOMPENSASI & POTONGAN HRD:', 52, y);

    y += 28;
    ctx.font = '600 15.5px "JetBrains Mono", monospace';
    const finRows: Array<[string, string, boolean?]> = [
      ['Upah Pokok Shift Tengah Malam', this.formatRupiah(nums.basePay)],
      [`Bonus Revisi Laptop (${state.revisionsCompleted} dokumen)`, `+ ${this.formatRupiah(nums.revBonus)}`],
      [`Insentif Deteksi Anomali (${state.correctDecisions} tepat)`, `+ ${this.formatRupiah(nums.anomalyBonus)}`],
      [
        `Bonus Foto Bukti HRD & Absen (${state.anomalyPhotosCaptured || 0} foto)`,
        `+ ${this.formatRupiah(nums.extraOvertimeBonus)}`,
      ],
      [`Tunjangan Es Kopi Susu (${state.coffeesConsumed} gelas)`, `+ ${this.formatRupiah(nums.coffeeAllowance)}`],
      [`Denda Salah Lapor / Panik (${state.wrongDecisions}x)`, `- ${this.formatRupiah(nums.wrongPenalty)}`, true],
      ['Potongan Biaya Admin Materai & Senyum HRD', `- ${this.formatRupiah(nums.adminDeduction)}`, true],
    ];

    for (const [label, val, isDeduct] of finRows) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#1e293b';
      ctx.fillText(label, 52, y);
      ctx.textAlign = 'right';
      ctx.fillStyle = isDeduct ? '#b91c1c' : '#047857';
      ctx.fillText(val, W - 52, y);
      y += 26;
    }

    drawDashedLine(y + 4);
    y += 34;

    ctx.fillStyle = '#0f172a';
    ctx.font = '800 21px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('TOTAL TAKE HOME PAY (THP):', 52, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = nums.netPay >= 0 ? '#047857' : '#b91c1c';
    ctx.fillText(this.formatRupiah(nums.netPay), W - 52, y);

    y += 22;
    ctx.textAlign = 'left';
    ctx.font = 'italic 13.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#475569';
    ctx.fillText(
      nums.netPay >= 0
        ? '*Dicairkan dalam bentuk Voucher Kantin & Ucapan "Terima Kasih Kerjasama Tim".'
        : '*Saldo minus otomatis dipotong dari jatah cuti tahunan 2027-2035.',
      52,
      y
    );

    y += 22;
    drawDashedLine(y);
    y += 28;

    ctx.font = '700 14.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#0f172a';
    ctx.fillText(`PERK AKTIF: ${activePerkNames.slice(0, 52)}`, 52, y);
    y += 26;

    ctx.font = '800 16px "JetBrains Mono", monospace';
    ctx.fillStyle = '#0f172a';
    ctx.fillText(
      `KOLEKSI ANOMALI (${state.discoveredAnomalyIds.length} / ${totalAnomalies} TERCATAT):`,
      52,
      y
    );
    y += 24;

    ctx.font = '600 14.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#334155';
    const foundTitles = state.history
      .filter((h) => h.hadAnomaly && h.anomalyTitle)
      .map((h) => `• [Lt.${h.floor}] ${h.anomalyTitle} (${h.correct ? 'Lapor HRD' : 'Terlewat'})`)
      .slice(-4);

    if (foundTitles.length === 0) {
      ctx.fillText('• Belum sempat mencatat anomali (keburu panik di koridor).', 52, y);
      y += 24;
    } else {
      for (const line of foundTitles) {
        ctx.fillText(line.slice(0, 56), 52, y);
        y += 23;
      }
    }

    y += 8;
    drawDashedLine(y);
    y += 30;

    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(48, y - 18, W - 96, 82);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(48, y - 18, W - 96, 82);

    ctx.fillStyle = '#0f172a';
    ctx.font = '800 14.5px "JetBrains Mono", monospace';
    ctx.fillText(
      language === 'en'
        ? `EVALUATION NOTE FROM ${config.bossName.toUpperCase().slice(0, 32)}:`
        : `PESAN EVALUASI DARI ${config.bossName.toUpperCase().slice(0, 32)}:`,
      64,
      y + 6,
    );

    ctx.font = '600 13.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#334155';
    const bossQuote = language === 'en'
      ? (victory
          ? '"Nice job surviving till 6 AM! Remember our 08:30 AM standup, we are family!"'
          : '"Collapsed already? Report to my office tomorrow morning with iced coffee!"')
      : (victory
          ? '"Bagus kamu selamat sampai Lobi jam 6 pagi! Jangan lupa jam 08:30 meeting pagi ya, kita keluarga!"'
          : '"Baru lembur segitu aja udah tumbang! Besok pagi menghadap ruangan saya bawa kopi!"');
    ctx.fillText(bossQuote.slice(0, 54), 64, y + 30);
    ctx.fillText(bossQuote.slice(54), 64, y + 48);

    ctx.save();
    ctx.translate(W - 255, H - 108);
    ctx.rotate(-0.16);
    ctx.strokeStyle = victory ? 'rgba(4, 120, 87, 0.78)' : 'rgba(185, 28, 28, 0.78)';
    ctx.lineWidth = 4;
    ctx.strokeRect(-92, -32, 184, 64);
    ctx.fillStyle = victory ? 'rgba(4, 120, 87, 0.78)' : 'rgba(185, 28, 28, 0.78)';
    ctx.textAlign = 'center';
    ctx.font = '800 19px "JetBrains Mono", monospace';
    ctx.fillText(victory ? 'APPROVED HRD' : (language === 'en' ? 'OVERTIME LOCKED' : 'WAJIB LEMBUR'), 0, -4);
    ctx.font = '700 11.5px "JetBrains Mono", monospace';
    ctx.fillText(config.companyName.toUpperCase().slice(0, 24), 0, 17);
    ctx.restore();

    const qrSize = 104;
    drawQrCode(ctx, getPublicShareBase(), W - qrSize - 44, H - qrSize - 32, qrSize);

    const barcodeY = H - 110;
    ctx.fillStyle = '#0f172a';
    for (let x = 52; x < 312; x += 6) {
      const bw = (x * 7) % 5 === 0 ? 4 : 2;
      ctx.fillRect(x, barcodeY, bw, 24);
    }
    ctx.textAlign = 'left';
    ctx.font = '800 14px "JetBrains Mono", monospace';
    ctx.fillStyle = '#047857';
    ctx.fillText(
      language === 'en' ? `PLAY FREE: ${COMMERCIAL.publicHost}` : `MAIN GRATIS: ${COMMERCIAL.publicHost}`,
      52,
      barcodeY + 42,
    );
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillStyle = '#475569';
    ctx.fillText(`LEMBUR TERAKHIR // SEED #${seedCode}`, 52, barcodeY + 62);
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // ============================================================================
  // SCOPED RETRO VHS / CCTV / MOBILE ANALOG JOYSTICK & RESPONSIVE STYLES
  // ============================================================================
  private injectStyles(): void {
    if (document.getElementById('lt-ui-styles')) return;
    const style = document.createElement('style');
    style.id = 'lt-ui-styles';
    style.textContent = `
      .lt-modal-layer,
      .lt-notif-layer,
      .lt-jumpscare-layer {
        position: absolute;
        inset: 0;
        pointer-events: none;
      }
      .lt-modal-layer { z-index: 160; }
      .lt-notif-layer { z-index: 40; }
      .lt-jumpscare-layer { z-index: 185; }

      /* Start Screen */
      .lt-start-screen {
        position: absolute;
        inset: 0;
        background: radial-gradient(circle at center, rgba(15, 23, 42, 0.86) 0%, rgba(4, 7, 13, 0.97) 100%);
        backdrop-filter: blur(6px);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: flex-start;
        padding: max(14px, env(safe-area-inset-top)) max(14px, env(safe-area-inset-right)) max(28px, env(safe-area-inset-bottom)) max(14px, env(safe-area-inset-left));
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        pointer-events: auto;
      }
      .lt-cctv-header {
        width: 100%;
        max-width: 1020px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 11px;
        color: #94a3b8;
        margin-bottom: 8px;
        letter-spacing: 0.8px;
      }
      .lt-rec-badge {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        color: #f87171;
        font-weight: 700;
      }
      .lt-rec-dot {
        width: 9px;
        height: 9px;
        border-radius: 50%;
        background: #ef4444;
        box-shadow: 0 0 8px #ef4444;
        animation: lt-blink 1.1s infinite;
      }
      @keyframes lt-blink {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.2; }
      }
      .lt-start-card {
        width: 100%;
        max-width: 1020px;
        background: rgba(15, 23, 42, 0.94);
        border: 1px solid rgba(56, 189, 248, 0.35);
        box-shadow: 0 20px 50px rgba(0, 0, 0, 0.75);
        border-radius: 12px;
        padding: 18px 20px;
      }
      .lt-title-badge {
        display: inline-block;
        background: rgba(245, 158, 11, 0.16);
        color: #fbbf24;
        border: 1px solid rgba(245, 158, 11, 0.4);
        font-size: 10.5px;
        font-weight: 700;
        padding: 3px 9px;
        border-radius: 4px;
        letter-spacing: 1px;
        margin-bottom: 5px;
      }
      .lt-game-title {
        font-family: 'Space Grotesk', 'JetBrains Mono', sans-serif;
        font-size: clamp(24px, 4vw, 40px);
        font-weight: 800;
        color: #f8fafc;
        letter-spacing: 1px;
        text-shadow: 0 0 18px rgba(56, 189, 248, 0.45);
      }
      .lt-game-subtitle {
        font-size: clamp(13px, 2vw, 17px);
        color: #38bdf8;
        font-weight: 700;
        margin-bottom: 14px;
      }
      .lt-start-grid {
        display: grid;
        grid-template-columns: 1fr 1.08fr;
        gap: 14px;
        margin-bottom: 14px;
      }
      @media (max-width: 820px) {
        .lt-start-grid { grid-template-columns: 1fr; }
      }
      .lt-panel {
        background: rgba(2, 6, 23, 0.75);
        border: 1px solid rgba(148, 163, 184, 0.22);
        border-radius: 8px;
        padding: 14px;
      }
      .lt-panel-title {
        font-size: 12.5px;
        font-weight: 800;
        color: #38bdf8;
        margin-bottom: 6px;
      }
      .lt-panel-desc {
        font-size: 11.5px;
        color: #94a3b8;
        line-height: 1.4;
        margin-bottom: 10px;
      }
      .lt-field-label {
        display: block;
        font-size: 11.5px;
        font-weight: 600;
        color: #cbd5e1;
        margin-bottom: 3px;
      }
      /* 16px font-size prevents iOS Safari from auto-zooming on input focus */
      .lt-input {
        width: 100%;
        background: rgba(15, 23, 42, 0.95);
        border: 1px solid rgba(56, 189, 248, 0.4);
        color: #f8fafc;
        font-family: inherit;
        font-size: 16px;
        padding: 8px 10px;
        border-radius: 6px;
        margin-bottom: 9px;
        outline: none;
        user-select: text;
        -webkit-user-select: text;
      }
      .lt-input:focus {
        border-color: #fbbf24;
        box-shadow: 0 0 0 2px rgba(251, 191, 36, 0.25);
      }
      .lt-sop-list {
        list-style: none;
        display: flex;
        flex-direction: column;
        gap: 9px;
        font-size: 12px;
        line-height: 1.42;
        color: #e2e8f0;
      }
      .lt-sop-list li {
        display: flex;
        gap: 9px;
        align-items: flex-start;
      }
      .lt-sop-num {
        background: #1e293b;
        color: #38bdf8;
        font-weight: 800;
        font-size: 10.5px;
        padding: 2px 6px;
        border-radius: 4px;
        border: 1px solid rgba(56, 189, 248, 0.35);
      }
      .lt-highlight-safe { color: #34d399; font-weight: 700; }
      .lt-highlight-danger { color: #f87171; font-weight: 700; }
      .lt-controls-hint {
        margin-top: 12px;
        padding-top: 9px;
        border-top: 1px dashed rgba(148, 163, 184, 0.25);
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        font-size: 11px;
        color: #94a3b8;
      }
      .lt-start-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
      }
      .lt-btn {
        cursor: pointer;
        font-family: inherit;
        font-weight: 800;
        font-size: 13.5px;
        padding: 12px 18px;
        border-radius: 8px;
        border: none;
        transition: transform 0.1s ease, background 0.15s ease;
        touch-action: manipulation;
      }
      .lt-btn:active { transform: scale(0.97); }
      .lt-btn-primary {
        flex: 1.4;
        background: linear-gradient(135deg, #10b981 0%, #059669 100%);
        color: #022c22;
        box-shadow: 0 0 18px rgba(16, 185, 129, 0.4);
      }
      .lt-btn-secondary {
        flex: 1;
        background: rgba(30, 41, 59, 0.95);
        color: #38bdf8;
        border: 1px solid rgba(56, 189, 248, 0.45);
      }
      .lt-btn-small {
        padding: 6px 11px;
        font-size: 11.5px;
        background: #1e293b;
        color: #e2e8f0;
        border: 1px solid #475569;
      }
      .lt-btn-danger {
        background: #7f1d1d;
        border-color: #ef4444;
        color: #fecaca;
      }

      /* HRD Dossier & Settings Modals */
      .lt-dossier-overlay {
        position: absolute;
        inset: 0;
        background: rgba(2, 6, 23, 0.88);
        backdrop-filter: blur(6px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: max(14px, var(--safe-top, 0px)) max(14px, var(--safe-right, 0px)) max(14px, var(--safe-bottom, 0px)) max(14px, var(--safe-left, 0px));
        pointer-events: auto;
        z-index: 60;
      }
      .lt-dossier-box, .lt-settings-box {
        width: 100%;
        max-width: 940px;
        max-height: 88dvh;
        background: #0f172a;
        border: 1px solid #38bdf8;
        border-radius: 12px;
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }
      .lt-settings-box { max-width: 520px; }
      .lt-settings-body {
        padding: 18px;
        display: flex;
        flex-direction: column;
        gap: 14px;
        flex: 1 1 auto;
        min-height: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
        touch-action: pan-y;
        -webkit-overflow-scrolling: touch;
      }
      .lt-settings-body > * { flex-shrink: 0; }
      .lt-setting-row {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 13px;
        color: #e2e8f0;
      }
      .lt-slider {
        width: 100%;
        accent-color: #38bdf8;
        height: 28px;
      }
      .lt-setting-info {
        background: rgba(2, 6, 23, 0.7);
        border: 1px solid rgba(56, 189, 248, 0.3);
        padding: 10px 12px;
        border-radius: 6px;
        font-size: 11.5px;
        line-height: 1.45;
        color: #cbd5e1;
      }
      .lt-dossier-header {
        padding: 14px 18px;
        background: #020617;
        border-bottom: 1px solid rgba(56, 189, 248, 0.25);
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
        flex-shrink: 0;
      }
      .lt-dossier-header-btns { display: flex; gap: 8px; }
      .lt-dossier-grid {
        padding: 14px 18px;
        flex: 1 1 auto;
        min-height: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
        touch-action: pan-y;
        -webkit-overflow-scrolling: touch;
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
        gap: 10px;
      }
      .lt-dossier-item {
        background: rgba(2, 6, 23, 0.75);
        border: 1px solid rgba(148, 163, 184, 0.2);
        border-radius: 8px;
        padding: 11px;
      }
      .lt-dossier-item.is-unlocked {
        border-color: rgba(52, 211, 153, 0.5);
        background: rgba(6, 78, 59, 0.18);
      }
      .lt-dossier-item-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 10.5px;
        margin-bottom: 5px;
      }
      .lt-dossier-num { color: #94a3b8; font-weight: 700; }
      .lt-dossier-cat {
        padding: 2px 6px;
        border-radius: 4px;
        font-weight: 700;
        font-size: 9.5px;
      }
      .lt-cat-horror { background: rgba(239, 68, 68, 0.2); color: #fca5a5; }
      .lt-cat-visual { background: rgba(56, 189, 248, 0.2); color: #7dd3fc; }
      .lt-cat-satire { background: rgba(245, 158, 11, 0.2); color: #fcd34d; }
      .lt-cat-audio { background: rgba(168, 85, 247, 0.2); color: #d8b4fe; }
      .lt-dossier-item-title {
        font-size: 12.5px;
        font-weight: 800;
        color: #f8fafc;
        margin-bottom: 4px;
      }
      .lt-dossier-item-desc {
        font-size: 11px;
        color: #94a3b8;
        line-height: 1.38;
      }

      /* In-Game HUD (Safe-Area & Mobile Compact) */
      .lt-hud {
        position: absolute;
        inset: 0;
        pointer-events: none;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        padding: max(10px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right)) max(12px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left));
      }
      .lt-hud-top {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 8px;
      }
      .lt-hud-left {
        display: flex;
        flex-direction: column;
        gap: 6px;
        width: min(260px, 46vw);
      }
      .lt-cctv-pill-row {
        display: flex;
        gap: 6px;
        align-items: center;
        flex-wrap: wrap;
      }
      .lt-cctv-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        background: rgba(2, 6, 23, 0.8);
        border: 1px solid rgba(239, 68, 68, 0.45);
        padding: 3px 8px;
        border-radius: 4px;
        font-size: 10px;
        font-weight: 800;
        color: #fca5a5;
      }
      .lt-bonus-pill {
        background: rgba(6, 78, 59, 0.85);
        border: 1px solid #10b981;
        color: #a7f3d0;
        padding: 3px 7px;
        border-radius: 4px;
        font-size: 10px;
        font-weight: 800;
      }
      .lt-led-board {
        background: #050811;
        border: 1.5px solid #334155;
        border-radius: 6px;
        padding: 6px 10px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        box-shadow: inset 0 0 12px rgba(0, 0, 0, 0.9);
      }
      .lt-led-floor-wrap {
        display: flex;
        align-items: center;
        gap: 5px;
      }
      .lt-led-arrow {
        color: #ef4444;
        font-size: 13px;
        text-shadow: 0 0 6px #ef4444;
      }
      .lt-led-floor {
        font-size: clamp(14px, 3.2vw, 18px);
        font-weight: 800;
        color: #f59e0b;
        letter-spacing: 1px;
        text-shadow: 0 0 8px rgba(245, 158, 11, 0.65);
      }
      .lt-led-time {
        font-size: clamp(11px, 2.5vw, 13px);
        font-weight: 700;
        color: #38bdf8;
      }
      .lt-bars-box {
        background: rgba(2, 6, 23, 0.78);
        border: 1px solid rgba(148, 163, 184, 0.25);
        border-radius: 6px;
        padding: 6px 8px;
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      .lt-bar-row {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .lt-bar-label {
        display: flex;
        justify-content: space-between;
        font-size: 10px;
        font-weight: 700;
        color: #cbd5e1;
      }
      .lt-bar-track {
        width: 100%;
        height: 6px;
        background: rgba(30, 41, 59, 0.9);
        border-radius: 3px;
        overflow: hidden;
      }
      .lt-bar-fill {
        height: 100%;
        transition: width 0.25s ease;
      }
      .lt-bar-sanity { background: linear-gradient(90deg, #06b6d4, #10b981); }
      .lt-bar-sanity.is-low {
        background: linear-gradient(90deg, #dc2626, #f59e0b);
        animation: lt-blink 0.8s infinite;
      }
      .lt-bar-caffeine { background: linear-gradient(90deg, #d97706, #fbbf24); }
      .lt-bar-caffeine.is-low { background: #ef4444; }

      .lt-buffs-row {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }
      .lt-buff-pill {
        font-size: 9.5px;
        font-weight: 800;
        padding: 2px 7px;
        border-radius: 4px;
      }
      .lt-buff-speed {
        background: rgba(245, 158, 11, 0.25);
        border: 1px solid #fbbf24;
        color: #fef08a;
      }
      .lt-buff-shield {
        background: rgba(56, 189, 248, 0.22);
        border: 1px solid #38bdf8;
        color: #bae6fd;
      }

      /* Right HUD Checklist & Toolbar */
      .lt-hud-right {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 6px;
        width: min(300px, 49vw);
      }
      .lt-hud-drawer-head {
        display: none;
        align-items: center;
        justify-content: flex-end;
        gap: 5px;
        pointer-events: auto;
      }
      .lt-hud-drawer-summary {
        background: rgba(2, 6, 23, 0.86);
        border: 1px solid rgba(56, 189, 248, 0.38);
        border-radius: 999px;
        padding: 4px 8px;
        font-size: 9.5px;
        font-weight: 800;
        color: #cbd5e1;
        white-space: nowrap;
      }
      .lt-hud-drawer-toggle {
        cursor: pointer;
        background: rgba(15, 23, 42, 0.92);
        border: 1px solid rgba(251, 191, 36, 0.55);
        color: #fde68a;
        font-family: inherit;
        font-size: 10px;
        font-weight: 800;
        padding: 4px 9px;
        border-radius: 999px;
        white-space: nowrap;
        touch-action: manipulation;
      }
      .lt-hud-right-drawer {
        display: contents;
      }
      .lt-hud-toolbar {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 5px;
        pointer-events: auto;
      }
      .lt-tool-btn {
        cursor: pointer;
        background: rgba(15, 23, 42, 0.88);
        border: 1px solid rgba(148, 163, 184, 0.35);
        color: #cbd5e1;
        font-family: inherit;
        font-size: 10.5px;
        font-weight: 700;
        padding: 5px 8px;
        border-radius: 5px;
        touch-action: manipulation;
      }
      .lt-tool-btn.is-active {
        border-color: #fbbf24;
        color: #fbbf24;
        background: rgba(245, 158, 11, 0.15);
      }
      .lt-tool-photo {
        border-color: #38bdf8;
        color: #7dd3fc;
      }
      .lt-checklist-card {
        width: 100%;
        background: rgba(2, 6, 23, 0.82);
        border: 1px solid rgba(56, 189, 248, 0.35);
        border-radius: 6px;
        padding: 7px 10px;
        font-size: 10.5px;
        line-height: 1.4;
        color: #e2e8f0;
        pointer-events: auto;
      }
      .lt-checklist-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
      .lt-checklist-title {
        font-weight: 800;
        color: #38bdf8;
        font-size: 10.5px;
      }
      .lt-checklist-toggle-btn {
        cursor: pointer;
        background: transparent;
        border: none;
        color: #94a3b8;
        font-family: inherit;
        font-size: 10px;
        font-weight: 700;
      }
      .lt-checklist-body {
        margin-top: 5px;
        border-top: 1px solid rgba(148, 163, 184, 0.18);
        padding-top: 5px;
      }
      .lt-checklist-item {
        margin-bottom: 3px;
        color: #cbd5e1;
      }
      .lt-checklist-item.is-done { color: #34d399; }

      /* Center Crosshair, Camera Viewfinder Ring & Interact Prompt */
      .lt-center-reticle {
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        display: flex;
        flex-direction: column;
        align-items: center;
        pointer-events: none;
      }
      .lt-cam-reticle-ring {
        position: absolute;
        top: 0;
        left: 50%;
        width: 38px;
        height: 38px;
        transform: translate(-50%, calc(-50% + 4px)) scale(0.88);
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.2s ease, transform 0.2s ease;
      }
      .lt-center-reticle.is-camera-ready .lt-cam-reticle-ring {
        opacity: 0.56;
        transform: translate(-50%, calc(-50% + 4px)) scale(1);
      }
      .lt-center-reticle.is-shutter-pulse .lt-cam-reticle-ring {
        opacity: 1;
        transform: translate(-50%, calc(-50% + 4px)) scale(1.28);
      }
      .lt-cam-rc {
        position: absolute;
        width: 9px;
        height: 9px;
        border-color: rgba(125, 211, 252, 0.9);
        border-style: solid;
        border-width: 0;
      }
      .lt-cam-rc-tl { top: 0; left: 0; border-top-width: 2px; border-left-width: 2px; }
      .lt-cam-rc-tr { top: 0; right: 0; border-top-width: 2px; border-right-width: 2px; }
      .lt-cam-rc-bl { bottom: 0; left: 0; border-bottom-width: 2px; border-left-width: 2px; }
      .lt-cam-rc-br { bottom: 0; right: 0; border-bottom-width: 2px; border-right-width: 2px; }
      .lt-cam-reticle-tag {
        margin-top: 20px;
        padding: 2px 7px;
        border-radius: 999px;
        background: rgba(2, 6, 23, 0.62);
        border: 1px solid rgba(56, 189, 248, 0.35);
        color: rgba(186, 230, 253, 0.88);
        font-size: 9px;
        font-weight: 800;
        letter-spacing: 0.45px;
        white-space: nowrap;
        opacity: 0;
        transform: translateY(-2px);
        transition: opacity 0.18s ease, transform 0.18s ease;
      }
      .lt-center-reticle.is-camera-ready .lt-cam-reticle-tag {
        opacity: 0.82;
        transform: translateY(0);
      }
      .lt-center-reticle.has-interact-prompt .lt-cam-reticle-tag {
        opacity: 0 !important;
      }
      .lt-crosshair {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.8);
        border: 1.5px solid rgba(0, 0, 0, 0.85);
        transition: transform 0.15s ease, background 0.15s ease, box-shadow 0.15s ease;
      }
      .lt-crosshair.is-camera-ready:not(.is-active) {
        border-color: rgba(125, 211, 252, 0.85);
      }
      .lt-crosshair.is-active {
        transform: scale(1.8);
        background: #38bdf8;
        box-shadow: 0 0 12px #38bdf8;
      }
      .lt-interact-prompt {
        margin-top: 6px;
        background: rgba(2, 6, 23, 0.92);
        border: 1.5px solid #38bdf8;
        border-radius: 8px;
        padding: 7px 12px;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.75);
        pointer-events: auto;
        max-width: 84vw;
      }
      .lt-interact-label {
        font-size: 11.5px;
        font-weight: 700;
        color: #f8fafc;
        text-align: center;
      }
      .lt-interact-hint {
        cursor: pointer;
        background: #38bdf8;
        color: #020617;
        font-family: inherit;
        font-size: 11.5px;
        font-weight: 800;
        padding: 5px 12px;
        border-radius: 4px;
        border: none;
        touch-action: manipulation;
      }

      /* Bottom Mobile Controls: 360° Analog Virtual Joystick + Circular Action Cluster */
      .lt-touch-controls {
        display: flex;
        justify-content: space-between;
        align-items: flex-end;
        width: 100%;
        pointer-events: none;
        padding-bottom: 2px;
      }
      .lt-joystick-zone {
        width: 132px;
        height: 142px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        pointer-events: auto;
        touch-action: none;
        user-select: none;
      }
      .lt-joystick-base {
        position: relative;
        width: 108px;
        height: 108px;
        border-radius: 50%;
        background: radial-gradient(circle, rgba(15, 23, 42, 0.55) 0%, rgba(2, 6, 23, 0.82) 100%);
        border: 2px solid rgba(56, 189, 248, 0.45);
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.6);
        transition: border-color 0.15s ease, box-shadow 0.15s ease;
      }
      .lt-joystick-base.is-active {
        border-color: #38bdf8;
        box-shadow: 0 0 18px rgba(56, 189, 248, 0.45);
      }
      .lt-joystick-base.is-sprinting {
        border-color: #fbbf24;
        box-shadow: 0 0 22px rgba(245, 158, 11, 0.65);
      }
      .lt-joystick-knob {
        position: absolute;
        top: 50%;
        left: 50%;
        width: 46px;
        height: 46px;
        border-radius: 50%;
        transform: translate(-50%, -50%);
        background: radial-gradient(circle at 35% 35%, #7dd3fc, #0284c7);
        border: 2px solid #e0f2fe;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.7);
        pointer-events: none;
      }
      .lt-joystick-caption {
        margin-top: 4px;
        font-size: 9px;
        font-weight: 800;
        color: rgba(148, 163, 184, 0.85);
        letter-spacing: 0.5px;
      }

      /* Right Action Cluster */
      .lt-mobile-actions {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 8px;
        pointer-events: auto;
        touch-action: manipulation;
      }
      .lt-mobile-sub-row {
        display: flex;
        gap: 8px;
      }
      .lt-mob-btn {
        cursor: pointer;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        border-radius: 50%;
        border: 2px solid rgba(148, 163, 184, 0.4);
        background: rgba(15, 23, 42, 0.85);
        color: #f8fafc;
        font-family: inherit;
        box-shadow: 0 6px 18px rgba(0, 0, 0, 0.65);
        transition: transform 0.1s ease, background 0.15s ease, border-color 0.15s ease;
        touch-action: manipulation;
      }
      .lt-mob-btn:active { transform: scale(0.92); }
      .lt-mob-sprint, .lt-mob-flash, .lt-mob-photo {
        width: 54px;
        height: 54px;
      }
      .lt-mob-sprint.is-on {
        border-color: #34d399;
        background: rgba(6, 78, 59, 0.88);
      }
      .lt-mob-flash.is-on {
        border-color: #fbbf24;
        background: rgba(120, 53, 15, 0.85);
      }
      .lt-mob-photo {
        border-color: #38bdf8;
        background: rgba(12, 74, 110, 0.85);
      }
      .lt-mob-interact {
        width: 74px;
        height: 74px;
        border-radius: 50%;
        background: rgba(30, 41, 59, 0.9);
        border: 2.5px solid rgba(56, 189, 248, 0.55);
      }
      .lt-mob-interact.is-ready {
        background: linear-gradient(135deg, #10b981 0%, #059669 100%);
        border-color: #fef08a;
        color: #022c22;
        transform: scale(1.08);
        box-shadow: 0 0 24px rgba(16, 185, 129, 0.75);
      }
      .lt-mob-icon { font-size: 18px; line-height: 1; }
      .lt-mob-interact .lt-mob-icon { font-size: 24px; }
      .lt-mob-lbl {
        font-size: 8.5px;
        font-weight: 800;
        margin-top: 2px;
        letter-spacing: 0.3px;
      }

      /* Camera Shutter Flash & Viewfinder Overlay */
      .lt-cam-flash-overlay {
        position: absolute;
        inset: 0;
        background: rgba(255, 255, 255, 0.12);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        animation: lt-cam-flash 0.35s ease-out;
      }
      @keyframes lt-cam-flash {
        0% { background: rgba(255, 255, 255, 0.92); }
        100% { background: rgba(255, 255, 255, 0.08); }
      }
      .lt-cam-viewfinder {
        position: relative;
        width: min(520px, 88vw);
        height: min(320px, 56vh);
        border: 2px dashed rgba(255, 255, 255, 0.6);
        border-radius: 12px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: flex-end;
        padding: 18px;
        background: radial-gradient(circle, transparent 40%, rgba(2, 6, 23, 0.75) 100%);
      }
      .lt-cam-viewfinder.is-anomaly { border-color: #34d399; }
      .lt-cam-badge {
        background: rgba(2, 6, 23, 0.92);
        border: 1px solid #38bdf8;
        color: #38bdf8;
        padding: 6px 12px;
        border-radius: 6px;
        font-size: 12px;
        font-weight: 800;
        margin-bottom: 6px;
        text-align: center;
      }
      .lt-cam-viewfinder.is-anomaly .lt-cam-badge {
        border-color: #10b981;
        color: #34d399;
      }
      .lt-cam-msg {
        background: rgba(2, 6, 23, 0.88);
        color: #f8fafc;
        padding: 6px 12px;
        border-radius: 6px;
        font-size: 12px;
        text-align: center;
      }

      /* Laptop Minigame Modal */
      .lt-laptop-overlay {
        position: absolute;
        inset: 0;
        background: rgba(2, 6, 23, 0.84);
        backdrop-filter: blur(4px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 12px;
        pointer-events: auto;
      }
      .lt-laptop-frame {
        width: 100%;
        max-width: 580px;
        max-height: 92dvh;
        overflow-y: auto;
        background: #1e293b;
        border: 2.5px solid #475569;
        border-radius: 12px;
        box-shadow: 0 25px 60px rgba(0, 0, 0, 0.85);
      }
      .lt-laptop-topbar {
        background: #0f172a;
        padding: 9px 12px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 11.5px;
        border-bottom: 1px solid #334155;
      }
      .lt-laptop-os { font-weight: 800; color: #38bdf8; }
      .lt-laptop-status {
        display: flex;
        align-items: center;
        gap: 8px;
        color: #94a3b8;
        font-size: 11px;
      }
      .lt-laptop-close-btn {
        cursor: pointer;
        background: #ef4444;
        color: #fff;
        border: none;
        padding: 5px 10px;
        border-radius: 4px;
        font-family: inherit;
        font-size: 11px;
        font-weight: 700;
      }
      .lt-laptop-screen { padding: 14px; background: #090d16; }
      .lt-laptop-task-badge {
        display: inline-block;
        background: rgba(56, 189, 248, 0.15);
        color: #38bdf8;
        font-size: 10.5px;
        font-weight: 800;
        padding: 3px 8px;
        border-radius: 4px;
        margin-bottom: 10px;
      }
      .lt-laptop-frame.is-glitch-flash {
        animation: lt-laptop-glitch 0.36s ease-out;
      }
      @keyframes lt-laptop-glitch {
        0% { box-shadow: 0 0 0 2px #f43f5e, 0 25px 60px rgba(0, 0, 0, 0.85); filter: hue-rotate(30deg); }
        45% { box-shadow: 0 0 26px rgba(244, 63, 94, 0.8), 0 25px 60px rgba(0, 0, 0, 0.85); filter: contrast(1.22); }
        100% { box-shadow: 0 25px 60px rgba(0, 0, 0, 0.85); filter: none; }
      }
      .lt-invoice-card {
        background: #f8fafc;
        color: #0f172a;
        border-radius: 8px;
        padding: 12px;
        margin-bottom: 12px;
        border-left: 5px solid #f59e0b;
      }
      .lt-invoice-card.is-wrong-shake {
        animation: lt-shake 0.14s 3;
        border-left-color: #dc2626;
        box-shadow: 0 0 18px rgba(239, 68, 68, 0.55);
      }
      .lt-stamp-btn.is-stamped-valid {
        box-shadow: 0 0 20px rgba(16, 185, 129, 0.65);
        transform: scale(1.02);
      }
      .lt-invoice-header {
        display: flex;
        justify-content: space-between;
        font-size: 10.5px;
        color: #64748b;
        font-weight: 700;
        margin-bottom: 4px;
      }
      .lt-invoice-title { font-size: 14px; font-weight: 800; margin-bottom: 4px; }
      .lt-invoice-amount { font-size: 18px; font-weight: 800; color: #b91c1c; margin-bottom: 6px; }
      .lt-invoice-meta { font-size: 11.5px; color: #334155; line-height: 1.38; margin-bottom: 6px; }
      .lt-invoice-sticky {
        background: #fef3c7;
        color: #92400e;
        padding: 6px 9px;
        border-radius: 4px;
        font-size: 11px;
        font-weight: 700;
      }
      .lt-laptop-btn-row { display: flex; gap: 8px; }
      .lt-stamp-btn {
        flex: 1;
        cursor: pointer;
        font-family: inherit;
        font-weight: 800;
        font-size: 12.5px;
        padding: 12px 10px;
        border-radius: 6px;
        border: 2px solid transparent;
        touch-action: manipulation;
      }
      .lt-stamp-approve { background: #059669; color: #fff; border-color: #34d399; }
      .lt-stamp-reject { background: #dc2626; color: #fff; border-color: #f87171; }
      .lt-wachat-box {
        background: #0b141a;
        border: 1px solid #1f2c34;
        border-radius: 8px;
        padding: 10px;
        margin-bottom: 10px;
      }
      .lt-wachat-sender {
        font-size: 11.5px;
        font-weight: 800;
        color: #25d366;
        margin-bottom: 5px;
        display: flex;
        justify-content: space-between;
      }
      .lt-wachat-time { color: #8696a0; font-weight: 400; }
      .lt-wachat-bubble {
        background: #202c33;
        color: #e9edef;
        padding: 9px 11px;
        border-radius: 6px;
        font-size: 12.5px;
        line-height: 1.4;
      }
      .lt-laptop-prompt-label { font-size: 11.5px; color: #cbd5e1; margin-bottom: 7px; }
      .lt-chat-choices { display: flex; flex-direction: column; gap: 7px; }
      .lt-reply-btn {
        cursor: pointer;
        text-align: left;
        font-family: inherit;
        font-size: 12px;
        font-weight: 700;
        padding: 11px;
        border-radius: 6px;
        border: 1px solid;
        touch-action: manipulation;
      }
      .lt-reply-polite { background: rgba(16, 185, 129, 0.18); border-color: #10b981; color: #ecfdf5; }
      .lt-reply-savage { background: rgba(239, 68, 68, 0.16); border-color: #ef4444; color: #fecaca; }
      .lt-doc-box { background: #0f172a; border: 1px solid #334155; border-radius: 8px; padding: 12px; }
      .lt-doc-icon { font-size: 13px; font-weight: 800; color: #fbbf24; margin-bottom: 4px; word-break: break-all; }
      .lt-doc-sub { font-size: 11.5px; color: #94a3b8; margin-bottom: 10px; }
      .lt-rev-steps { display: flex; flex-direction: column; gap: 7px; }
      .lt-rev-btn {
        cursor: pointer;
        font-family: inherit;
        font-size: 12px;
        font-weight: 800;
        padding: 11px;
        border-radius: 6px;
        background: #2563eb;
        color: #fff;
        border: 1px solid #60a5fa;
        touch-action: manipulation;
      }
      .lt-rev-btn.is-done { background: #059669; border-color: #34d399; cursor: default; }
      .lt-laptop-feedback { margin-top: 9px; font-size: 11.5px; font-weight: 700; min-height: 16px; }
      .lt-laptop-feedback.is-success { color: #34d399; }

      /* Toast & WhatsApp Notification Popups */
      .lt-toast-banner {
        position: absolute;
        bottom: 148px;
        left: 50%;
        transform: translateX(-50%) translateY(15px);
        background: rgba(2, 6, 23, 0.92);
        border: 1px solid #fbbf24;
        color: #fef08a;
        padding: 8px 14px;
        border-radius: 6px;
        font-size: 13px;
        line-height: 1.45;
        white-space: normal;
        overflow-wrap: anywhere;
        font-weight: 700;
        opacity: 0;
        transition: opacity 0.2s ease, transform 0.2s ease;
        max-width: 90vw;
        text-align: center;
        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.7);
      }
      body:not(.is-focus-mode) .lt-toast-banner.lt-wa-alternate { display:none!important; }
      .lt54-dialog-copy { white-space:normal; overflow-wrap:anywhere; }
      .lt54-dialog-controls {display:flex;align-items:center;justify-content:center;gap:4px;flex-wrap:wrap;margin-top:4px}
      .lt54-dialog-controls button,.lt54-dialog-controls .lt-read-next,.lt54-dialog-controls .lt-pin-reading{display:inline-block;min-height:34px;margin:0;padding:4px 7px;border:1px solid #c6b678;border-radius:4px;background:#29352b;color:#fff5bc;font:inherit;pointer-events:auto}
      .lt54-dialog-controls button:disabled{opacity:.55}
      .lt-read-next,.lt-pin-reading { display:block; margin:5px auto 0; min-height:40px; padding:4px 18px; border:1px solid #c6b678; border-radius:5px; background:#29352b; color:#fff5bc; font:inherit; cursor:pointer; pointer-events:auto; }
      .lt-toast-banner.is-visible {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }
      body.lt-comfort-large-text .lt-toast-banner { font-size: 16px; }
      .lt-wa-popup {
        position: absolute;
        top: max(56px, calc(var(--safe-top, 0px) + 56px));
        left: 50%;
        transform: translateX(-50%) translateY(-16px);
        width: min(390px, calc(100vw - 24px));
        background: #111b21;
        border: 1px solid #25d366;
        border-left: 5px solid #25d366;
        border-radius: 8px;
        padding: 8px 12px;
        box-shadow: 0 15px 35px rgba(0, 0, 0, 0.8);
        opacity: 0;
        transition: opacity 0.25s ease, transform 0.25s ease;
      }
      .lt-wa-popup.is-visible {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }
      .lt-wa-head {
        display: flex;
        justify-content: space-between;
        font-size: 10px;
        color: #25d366;
        font-weight: 700;
        margin-bottom: 2px;
      }
      .lt-wa-sender { font-size: 11.5px; font-weight: 800; color: #f8fafc; margin-bottom: 2px; }
      .lt-wa-msg { font-size: 11px; color: #d1d7db; line-height: 1.35; }

      /* Jumpscare Overlay */
      .lt-jumpscare-flash {
        position: absolute;
        inset: 0;
        background: radial-gradient(circle, rgba(220, 38, 38, 0.45) 0%, rgba(2, 6, 23, 0.95) 100%);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        animation: lt-shake 0.12s infinite;
      }
      @keyframes lt-shake {
        0% { transform: translate(0, 0); }
        25% { transform: translate(-5px, 4px); }
        50% { transform: translate(5px, -4px); }
        75% { transform: translate(-4px, -3px); }
        100% { transform: translate(0, 0); }
      }
      .lt-jumpscare-box {
        max-width: 580px;
        background: rgba(15, 23, 42, 0.96);
        border: 2px solid #ef4444;
        border-radius: 10px;
        padding: 20px;
        text-align: center;
        box-shadow: 0 0 50px rgba(239, 68, 68, 0.8);
      }
      .lt-jumpscare-code { color: #fca5a5; font-size: 11px; font-weight: 800; margin-bottom: 6px; }
      .lt-jumpscare-title { color: #ef4444; font-size: 22px; font-weight: 800; margin-bottom: 8px; }
      .lt-jumpscare-msg { color: #f8fafc; font-size: 13px; line-height: 1.45; white-space: pre-line; }

      /* End Screen & Viral Slip Gaji */
      .lt-end-screen {
        position: absolute;
        inset: 0;
        background: rgba(2, 6, 23, 0.94);
        backdrop-filter: blur(8px);
        padding: max(14px, env(safe-area-inset-top)) 14px max(24px, env(safe-area-inset-bottom));
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        pointer-events: auto;
        display: flex;
        justify-content: center;
        align-items: flex-start;
      }
      .lt-end-container {
        width: 100%;
        max-width: 1060px;
        display: grid;
        grid-template-columns: 1.05fr 0.95fr;
        gap: 18px;
        background: rgba(15, 23, 42, 0.95);
        border: 1px solid rgba(56, 189, 248, 0.35);
        border-radius: 12px;
        padding: 18px;
      }
      @media (max-width: 860px) {
        .lt-end-container { grid-template-columns: 1fr; }
      }
      .lt-end-badge {
        display: inline-block;
        padding: 4px 9px;
        border-radius: 4px;
        font-size: 11px;
        font-weight: 800;
        margin-bottom: 6px;
      }
      .lt-end-badge.is-win { background: rgba(16, 185, 129, 0.2); color: #34d399; border: 1px solid #10b981; }
      .lt-end-badge.is-lose { background: rgba(239, 68, 68, 0.2); color: #fca5a5; border: 1px solid #ef4444; }
      .lt-end-title { font-size: clamp(18px, 3vw, 24px); font-weight: 800; color: #f8fafc; margin-bottom: 6px; }
      .lt-end-reason { font-size: 12.5px; color: #cbd5e1; line-height: 1.42; margin-bottom: 12px; }
      .lt-rank-box {
        background: rgba(245, 158, 11, 0.14);
        border: 1px solid rgba(245, 158, 11, 0.45);
        border-radius: 8px;
        padding: 10px 12px;
        margin-bottom: 12px;
      }
      .lt-rank-label { font-size: 10.5px; color: #fbbf24; font-weight: 700; }
      .lt-rank-value { font-size: 15.5px; color: #fef08a; font-weight: 800; margin-top: 2px; }
      .lt-stats-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 8px;
        margin-bottom: 12px;
      }
      .lt-stat-item {
        background: rgba(2, 6, 23, 0.7);
        border: 1px solid rgba(148, 163, 184, 0.2);
        border-radius: 6px;
        padding: 8px 10px;
        display: flex;
        flex-direction: column;
      }
      .lt-stat-num { font-size: 16px; font-weight: 800; color: #38bdf8; }
      .lt-stat-lbl { font-size: 10.5px; color: #94a3b8; }
      .lt-hist-box {
        background: rgba(2, 6, 23, 0.7);
        border: 1px solid rgba(148, 163, 184, 0.2);
        border-radius: 6px;
        padding: 9px;
        margin-bottom: 12px;
      }
      .lt-hist-title { font-size: 11px; font-weight: 800; color: #cbd5e1; margin-bottom: 5px; }
      .lt-hist-list { display: flex; flex-direction: column; gap: 4px; font-size: 11px; }
      .lt-hist-row {
        display: flex;
        justify-content: space-between;
        padding: 4px 7px;
        border-radius: 4px;
      }
      .lt-hist-row.is-ok { background: rgba(16, 185, 129, 0.14); color: #a7f3d0; }
      .lt-hist-row.is-bad { background: rgba(239, 68, 68, 0.14); color: #fecaca; }
      .lt-end-actions { display: flex; gap: 8px; flex-wrap: wrap; }
      .lt-end-right {
        display: flex;
        flex-direction: column;
        align-items: center;
      }
      .lt-slip-header-bar {
        font-size: 11.5px;
        font-weight: 800;
        color: #fbbf24;
        margin-bottom: 6px;
        text-align: center;
      }
      .lt-canvas-wrap {
        width: 100%;
        max-width: 340px;
        border-radius: 8px;
        overflow: hidden;
        box-shadow: 0 12px 35px rgba(0, 0, 0, 0.8);
        border: 2px solid #334155;
        margin-bottom: 10px;
      }
      .lt-canvas-wrap canvas {
        width: 100%;
        height: auto;
        display: block;
      }
      .lt-slip-actions {
        width: 100%;
        max-width: 340px;
        display: flex;
        flex-direction: column;
        gap: 7px;
      }
      .lt-btn-slip-share {
        background: linear-gradient(135deg, #25d366 0%, #128c7e 100%);
        color: #022c22;
        width: 100%;
      }
      .lt-slip-sub-btns {
        display: flex;
        gap: 7px;
      }
      .lt-btn-slip-dl { flex: 1; background: #f59e0b; color: #020617; }
      .lt-btn-slip-copy { flex: 1; background: #38bdf8; color: #020617; }

      /* v3.0 Challenge Banner, Career Card, Tabs & Koperasi Shop */
      .lt-challenge-banner {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
        background: linear-gradient(135deg, rgba(234, 88, 12, 0.25) 0%, rgba(185, 28, 28, 0.3) 100%);
        border: 1.5px solid #fb923c;
        border-radius: 8px;
        padding: 10px 12px;
        margin-bottom: 12px;
        box-shadow: 0 0 20px rgba(251, 146, 60, 0.25);
      }
      .lt-challenge-title {
        font-size: 12.5px;
        color: #ffedd5;
        font-weight: 700;
        line-height: 1.38;
      }
      .lt-challenge-title code {
        background: rgba(2, 6, 23, 0.75);
        color: #fbbf24;
        padding: 1px 6px;
        border-radius: 4px;
        font-weight: 800;
      }
      .lt-challenge-sub {
        font-size: 10.5px;
        color: #fed7aa;
        margin-top: 3px;
      }

      .lt-career-card {
        background: rgba(2, 6, 23, 0.85);
        border: 1px solid rgba(251, 191, 36, 0.4);
        border-radius: 9px;
        padding: 11px 13px;
        margin-bottom: 12px;
      }
      .lt-career-top {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 12px;
        flex-wrap: wrap;
      }
      .lt-career-rank-row {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 5px;
      }
      .lt-career-lvl {
        background: #f59e0b;
        color: #020617;
        font-size: 10.5px;
        font-weight: 800;
        padding: 2px 7px;
        border-radius: 4px;
      }
      .lt-career-title {
        font-size: 14px;
        font-weight: 800;
        color: #fef08a;
      }
      .lt-career-ladder {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px;
        font-size: 9.5px;
        color: #64748b;
        margin-bottom: 5px;
      }
      .lt-ladder-step {
        padding: 1px 5px;
        border-radius: 3px;
        background: rgba(30, 41, 59, 0.65);
      }
      .lt-ladder-step.is-passed { color: #34d399; }
      .lt-ladder-step.is-current {
        background: rgba(245, 158, 11, 0.22);
        border: 1px solid #fbbf24;
        color: #fef08a;
        font-weight: 800;
      }
      .lt-career-meta { font-size: 11px; color: #cbd5e1; }
      .lt-career-right {
        text-align: right;
        display: flex;
        flex-direction: column;
        align-items: flex-end;
      }
      .lt-wallet-label {
        font-size: 9.5px;
        font-weight: 800;
        color: #94a3b8;
        letter-spacing: 0.5px;
      }
      .lt-wallet-amount {
        font-size: 17px;
        font-weight: 800;
        color: #34d399;
      }
      .lt-career-active-perks {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        justify-content: flex-end;
        margin-top: 4px;
      }
      .lt-perk-mini-chip {
        background: rgba(56, 189, 248, 0.16);
        border: 1px solid rgba(56, 189, 248, 0.45);
        color: #bae6fd;
        font-size: 9.5px;
        font-weight: 700;
        padding: 2px 6px;
        border-radius: 4px;
      }
      .lt-career-badges-row {
        margin-top: 8px;
        padding-top: 7px;
        border-top: 1px dashed rgba(148, 163, 184, 0.25);
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
      }
      .lt-badge-chip {
        background: rgba(16, 185, 129, 0.16);
        border: 1px solid rgba(16, 185, 129, 0.45);
        color: #a7f3d0;
        font-size: 10px;
        font-weight: 700;
        padding: 2px 7px;
        border-radius: 4px;
      }
      .lt-badge-empty {
        font-size: 10.5px;
        color: #64748b;
        font-style: italic;
      }

      .lt-start-tabs {
        display: flex;
        gap: 8px;
        margin-bottom: 12px;
        flex-wrap: wrap;
      }
      .lt-tab-btn {
        flex: 1;
        min-width: 180px;
        cursor: pointer;
        font-family: inherit;
        font-size: 12px;
        font-weight: 800;
        padding: 9px 12px;
        border-radius: 7px;
        border: 1px solid rgba(148, 163, 184, 0.3);
        background: rgba(2, 6, 23, 0.7);
        color: #94a3b8;
        touch-action: manipulation;
      }
      .lt-tab-btn.is-active {
        background: rgba(56, 189, 248, 0.18);
        border-color: #38bdf8;
        color: #e0f2fe;
      }
      .lt-btn-koperasi {
        flex: 1;
        background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
        color: #020617;
      }

      .lt-koperasi-view {
        background: rgba(2, 6, 23, 0.78);
        border: 1px solid rgba(251, 191, 36, 0.35);
        border-radius: 9px;
        padding: 14px;
        margin-bottom: 14px;
      }
      .lt-koperasi-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 10px;
        flex-wrap: wrap;
        margin-bottom: 10px;
      }
      .lt-koperasi-wallet-box {
        background: rgba(15, 23, 42, 0.9);
        border: 1px solid rgba(52, 211, 153, 0.45);
        border-radius: 7px;
        padding: 6px 12px;
        text-align: right;
      }
      .lt-loan-banner {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
        background: rgba(16, 185, 129, 0.14);
        border: 1px dashed #34d399;
        border-radius: 7px;
        padding: 9px 11px;
        font-size: 11.5px;
        color: #ecfdf5;
        margin-bottom: 12px;
      }
      .lt-btn-loan {
        background: #10b981;
        color: #022c22;
        padding: 8px 13px;
        font-size: 11.5px;
      }
      .lt-btn-loan:disabled {
        background: #334155;
        color: #94a3b8;
        cursor: default;
      }
      .lt-perk-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 10px;
      }
      @media (max-width: 720px) {
        .lt-perk-grid { grid-template-columns: 1fr; }
      }
      .lt-perk-card {
        background: rgba(15, 23, 42, 0.92);
        border: 1px solid rgba(148, 163, 184, 0.25);
        border-radius: 8px;
        padding: 11px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 8px;
      }
      .lt-perk-card.is-active {
        border-color: #34d399;
        background: rgba(6, 78, 59, 0.22);
      }
      .lt-perk-card.is-owned {
        border-color: #38bdf8;
      }
      .lt-perk-head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 8px;
      }
      .lt-perk-name { font-size: 12.5px; font-weight: 800; color: #f8fafc; }
      .lt-perk-status {
        font-size: 9.5px;
        font-weight: 800;
        padding: 2px 6px;
        border-radius: 4px;
        white-space: nowrap;
      }
      .lt-perk-status.is-price { background: rgba(245, 158, 11, 0.2); color: #fbbf24; }
      .lt-perk-status.is-active { background: rgba(16, 185, 129, 0.25); color: #34d399; }
      .lt-perk-status.is-owned { background: rgba(56, 189, 248, 0.2); color: #7dd3fc; }
      .lt-perk-desc { font-size: 11px; color: #94a3b8; line-height: 1.4; }
      .lt-perk-btn { width: 100%; padding: 8px 10px; font-size: 11.5px; }
      .lt-perk-btn-buy { background: #f59e0b; color: #020617; }
      .lt-perk-btn-locked { background: #1e293b; color: #94a3b8; border: 1px solid #475569; }
      .lt-perk-btn-active { background: #059669; color: #ecfdf5; }
      .lt-perk-btn-owned { background: #0284c7; color: #e0f2fe; }

      /* v3.0 HUD Pills & Radio Button */
      .lt-seed-pill {
        background: rgba(124, 45, 18, 0.82);
        border: 1px solid #fb923c;
        color: #ffedd5;
        padding: 3px 7px;
        border-radius: 4px;
        font-size: 10px;
        font-weight: 800;
      }
      .lt-tool-radio {
        border-color: #a855f7;
        color: #e9d5ff;
      }
      .lt-tool-radio.is-on {
        background: rgba(147, 51, 234, 0.28);
        border-color: #c084fc;
        color: #f3e8ff;
      }
      .lt-buff-jimat {
        background: rgba(168, 85, 247, 0.25);
        border: 1px solid #c084fc;
        color: #f3e8ff;
      }

      /* v3.0 Minigame Type D: Sortir Inbox Spam/Phishing */
      .lt-inbox-box {
        background: #0f172a;
        border: 1px solid #334155;
        border-radius: 8px;
        padding: 10px;
      }
      .lt-inbox-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .lt-inbox-item {
        background: #020617;
        border: 1px solid #334155;
        border-radius: 6px;
        padding: 9px;
      }
      .lt-inbox-item.is-cleared {
        border-color: #10b981;
        background: rgba(6, 78, 59, 0.25);
        opacity: 0.72;
      }
      .lt-inbox-item.is-kept {
        border-color: #38bdf8;
      }
      .lt-inbox-meta { font-size: 10.5px; color: #7dd3fc; font-weight: 700; margin-bottom: 2px; word-break: break-all; }
      .lt-inbox-subj { font-size: 12px; font-weight: 800; color: #f8fafc; margin-bottom: 3px; }
      .lt-inbox-prev { font-size: 11px; color: #94a3b8; margin-bottom: 7px; }
      .lt-inbox-actions { display: flex; gap: 6px; }
      .lt-inbox-btn {
        flex: 1;
        cursor: pointer;
        font-family: inherit;
        font-size: 11px;
        font-weight: 800;
        padding: 7px 8px;
        border-radius: 5px;
        border: 1px solid transparent;
        touch-action: manipulation;
      }
      .lt-inbox-btn-del { background: rgba(220, 38, 38, 0.22); border-color: #ef4444; color: #fecaca; }
      .lt-inbox-btn-keep { background: rgba(56, 189, 248, 0.16); border-color: #38bdf8; color: #bae6fd; }
      .lt-laptop-feedback.is-warn { color: #fbbf24; }

      /* v3.0 End Screen Challenge CTA */
      .lt-rank-top-row {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 8px;
        flex-wrap: wrap;
      }
      .lt-end-seed-chip {
        background: rgba(2, 6, 23, 0.75);
        border: 1px solid #fb923c;
        color: #fdba74;
        font-size: 10.5px;
        font-weight: 800;
        padding: 3px 8px;
        border-radius: 4px;
      }
      .lt-end-career-sub {
        margin-top: 6px;
        font-size: 11px;
        color: #fde68a;
      }
      .lt-challenge-share-box {
        background: rgba(234, 88, 12, 0.14);
        border: 1px solid rgba(251, 146, 60, 0.55);
        border-radius: 8px;
        padding: 10px;
        margin-bottom: 10px;
      }
      .lt-btn-challenge {
        width: 100%;
        background: linear-gradient(135deg, #f97316 0%, #dc2626 100%);
        color: #fff;
        box-shadow: 0 0 18px rgba(249, 115, 22, 0.4);
      }
      .lt-challenge-link-hint {
        margin-top: 6px;
        font-size: 10.5px;
        color: #fed7aa;
        text-align: center;
      }

      /* v4.0 Minimap "Denah Evakuasi K3" */
      .lt-minimap-card {
        background: rgba(2, 6, 23, 0.85);
        border: 1px solid rgba(56, 189, 248, 0.42);
        border-radius: 7px;
        padding: 5px 8px;
        pointer-events: auto;
        align-self: flex-end;
        box-shadow: 0 6px 18px rgba(0, 0, 0, 0.55);
      }
      .lt-minimap-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
      }
      .lt-minimap-title {
        font-size: 10px;
        font-weight: 800;
        color: #38bdf8;
        letter-spacing: 0.4px;
      }
      .lt-minimap-body {
        margin-top: 5px;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
      }
      .lt-minimap-canvas {
        width: 160px;
        height: 129.8px;
        border-radius: 4px;
        border: 1px solid rgba(56, 189, 248, 0.35);
        display: block;
      }
      .lt-minimap-legend {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 5px;
        max-width: 166px;
        font-size: 8.5px;
        color: #cbd5e1;
      }
      .lt-minimap-legend span {
        display: inline-flex;
        align-items: center;
        gap: 2px;
      }
      .lt-leg-dot {
        display: inline-block;
        width: 6px;
        height: 6px;
        border-radius: 50%;
      }
      .lt-leg-dot.is-lift { background: #22c55e; }
      .lt-leg-dot.is-exit { background: #ef4444; }
      .lt-leg-dot.is-laptop { background: #fbbf24; }
      .lt-leg-dot.is-pantry { background: #d97706; }
      .lt-leg-dot.is-dika { background: #a855f7; }

      /* v4.0 Elevator Door Floor Transition & Penalty Overlay */
      .lt-floor-transition {
        position: absolute;
        inset: 0;
        z-index: 180;
        pointer-events: none;
        overflow: hidden;
        display: flex;
        justify-content: center;
        align-items: center;
        opacity: 1;
        transition: opacity 0.28s ease;
      }
      .lt-floor-transition.is-fading {
        opacity: 0;
      }
      .lt-elev-door {
        position: absolute;
        top: 0;
        bottom: 0;
        width: 50.5%;
        background:
          repeating-linear-gradient(
            90deg,
            rgba(255, 255, 255, 0.03) 0px,
            rgba(255, 255, 255, 0.03) 2px,
            transparent 2px,
            transparent 7px
          ),
          linear-gradient(180deg, #1e293b 0%, #0f172a 50%, #020617 100%);
        transition: transform 0.34s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .lt-elev-door-left {
        left: 0;
        border-right: 3px solid #475569;
        transform: translateX(-100%);
      }
      .lt-elev-door-right {
        right: 0;
        border-left: 3px solid #475569;
        transform: translateX(100%);
      }
      .lt-floor-transition.is-closed .lt-elev-door-left,
      .lt-floor-transition.is-closed .lt-elev-door-right {
        transform: translateX(0);
      }
      .lt-elev-panel {
        position: relative;
        z-index: 2;
        width: min(460px, 90vw);
        background: rgba(2, 6, 23, 0.94);
        border: 2px solid #38bdf8;
        border-radius: 10px;
        padding: 16px 18px;
        text-align: center;
        box-shadow: 0 18px 50px rgba(0, 0, 0, 0.9);
      }
      .lt-floor-transition.is-penalty .lt-elev-panel {
        border-color: #ef4444;
        box-shadow: 0 0 40px rgba(239, 68, 68, 0.55);
      }
      .lt-elev-led-row {
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 8px;
        margin-bottom: 6px;
      }
      .lt-elev-floor-tag {
        background: rgba(15, 23, 42, 0.95);
        border: 1px solid #475569;
        color: #94a3b8;
        font-size: 11px;
        font-weight: 800;
        padding: 2px 8px;
        border-radius: 4px;
      }
      .lt-elev-led-arrow {
        color: #f59e0b;
        font-size: 15px;
      }
      .lt-floor-transition.is-penalty .lt-elev-led-arrow {
        color: #ef4444;
      }
      .lt-elev-led-main {
        font-size: clamp(18px, 4.2vw, 24px);
        font-weight: 800;
        color: #fbbf24;
        letter-spacing: 1px;
        text-shadow: 0 0 12px rgba(245, 158, 11, 0.65);
        margin-bottom: 8px;
      }
      .lt-floor-transition.is-penalty .lt-elev-led-main {
        color: #f87171;
        text-shadow: 0 0 12px rgba(239, 68, 68, 0.65);
      }
      .lt-elev-sub {
        font-size: 11.5px;
        color: #94a3b8;
      }
      .lt-elev-penalty-box {
        background: rgba(127, 29, 29, 0.65);
        border: 1.5px solid #ef4444;
        border-radius: 7px;
        padding: 10px 12px;
        text-align: left;
      }
      .lt-elev-penalty-title {
        font-size: 11.5px;
        font-weight: 800;
        color: #fca5a5;
        margin-bottom: 4px;
      }
      .lt-elev-penalty-msg {
        font-size: 13px;
        font-weight: 700;
        color: #ffffff;
        line-height: 1.42;
      }

      /* v4.0 Graphics Quality Selector in Settings */
      .lt-quality-group {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 6px;
      }
      .lt-quality-btn {
        cursor: pointer;
        font-family: inherit;
        font-size: 11px;
        font-weight: 800;
        padding: 8px 6px;
        border-radius: 6px;
        border: 1px solid rgba(148, 163, 184, 0.35);
        background: rgba(2, 6, 23, 0.78);
        color: #cbd5e1;
        touch-action: manipulation;
      }
      .lt-quality-btn.is-active {
        background: rgba(56, 189, 248, 0.22);
        border-color: #38bdf8;
        color: #e0f2fe;
        box-shadow: 0 0 10px rgba(56, 189, 248, 0.28);
      }

      /* v4.0 Laptop Minigame Type E: Urgent Meeting Call */
      .lt-meeting-alert {
        background: rgba(15, 23, 42, 0.95);
        border: 1.5px solid #f59e0b;
        border-radius: 8px;
        padding: 11px;
        margin-bottom: 10px;
      }
      .lt-meeting-top {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        margin-bottom: 6px;
      }
      .lt-meeting-ring {
        font-size: 11px;
        font-weight: 800;
        color: #fbbf24;
      }
      .lt-meeting-timer-txt {
        font-size: 12px;
        font-weight: 800;
        color: #38bdf8;
      }
      .lt-meeting-timer-txt.is-urgent {
        color: #ef4444;
        animation: lt-blink 0.55s infinite;
      }
      .lt-meeting-timer-track {
        width: 100%;
        height: 6px;
        background: #1e293b;
        border-radius: 3px;
        overflow: hidden;
        margin-bottom: 8px;
      }
      .lt-meeting-timer-bar {
        height: 100%;
        background: linear-gradient(90deg, #10b981, #fbbf24);
        transition: width 0.1s linear;
      }
      .lt-meeting-timer-bar.is-urgent {
        background: #ef4444;
      }
      .lt-meeting-sender {
        font-size: 11.5px;
        font-weight: 800;
        color: #7dd3fc;
        margin-bottom: 4px;
      }
      .lt-meeting-bubble {
        font-size: 13px;
        font-weight: 700;
        color: #f8fafc;
        line-height: 1.4;
        margin-bottom: 5px;
      }
      .lt-meeting-ctx {
        font-size: 10.5px;
        color: #94a3b8;
      }
      .lt-meeting-opt-btn {
        background: rgba(15, 23, 42, 0.9);
        border: 1px solid rgba(56, 189, 248, 0.4);
        color: #e2e8f0;
      }
      .lt-meeting-opt-btn.is-correct {
        border-color: #10b981;
        background: rgba(6, 78, 59, 0.45);
        color: #a7f3d0;
      }
      .lt-meeting-opt-btn.is-wrong {
        border-color: #ef4444;
        background: rgba(127, 29, 29, 0.35);
        color: #fca5a5;
        opacity: 0.7;
      }

      /* v4.0 Polaroid Evidence Gallery & Lightbox */
      .lt-polaroid-section {
        background: rgba(2, 6, 23, 0.76);
        border: 1px solid rgba(56, 189, 248, 0.35);
        border-radius: 8px;
        padding: 10px;
        margin-bottom: 12px;
      }
      .lt-polaroid-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
        font-size: 11px;
        font-weight: 800;
        color: #7dd3fc;
        margin-bottom: 8px;
      }
      .lt-polaroid-sub {
        font-size: 10px;
        font-weight: 600;
        color: #94a3b8;
      }
      .lt-polaroid-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(126px, 1fr));
        gap: 10px;
      }
      .lt-polaroid-card {
        cursor: pointer;
        background: #f8fafc;
        color: #0f172a;
        border-radius: 4px;
        padding: 6px 6px 8px;
        box-shadow: 0 6px 16px rgba(0, 0, 0, 0.55);
        transform: rotate(-1deg);
        transition: transform 0.16s ease, box-shadow 0.16s ease;
      }
      .lt-polaroid-card:nth-child(even) {
        transform: rotate(1.1deg);
      }
      .lt-polaroid-card:hover {
        transform: rotate(0deg) scale(1.03);
        box-shadow: 0 10px 22px rgba(56, 189, 248, 0.35);
      }
      .lt-polaroid-img-wrap {
        position: relative;
        width: 100%;
        aspect-ratio: 4 / 3;
        background: #020617;
        overflow: hidden;
        border-radius: 2px;
      }
      .lt-polaroid-img-wrap img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }
      .lt-polaroid-stamp {
        position: absolute;
        top: 6px;
        left: 5px;
        padding: 2px 5px;
        font-size: 8.5px;
        font-weight: 800;
        border: 1.5px solid;
        border-radius: 3px;
        transform: rotate(-7deg);
        background: rgba(2, 6, 23, 0.8);
        letter-spacing: 0.3px;
      }
      .lt-polaroid-stamp.is-anomaly {
        color: #f87171;
        border-color: #ef4444;
      }
      .lt-polaroid-stamp.is-safe {
        color: #34d399;
        border-color: #10b981;
      }
      .lt-polaroid-stamp.is-large {
        top: 12px;
        left: 12px;
        font-size: 12px;
        padding: 4px 10px;
        border-width: 2px;
      }
      .lt-polaroid-dl-mini {
        position: absolute;
        right: 4px;
        bottom: 4px;
        width: 24px;
        height: 24px;
        border-radius: 4px;
        border: 1px solid rgba(255, 255, 255, 0.4);
        background: rgba(2, 6, 23, 0.85);
        color: #f8fafc;
        font-size: 12px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .lt-polaroid-cap {
        margin-top: 5px;
      }
      .lt-polaroid-meta {
        font-size: 9px;
        font-weight: 700;
        color: #475569;
      }
      .lt-polaroid-title {
        font-size: 10px;
        font-weight: 800;
        color: #0f172a;
        line-height: 1.25;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      .lt-polaroid-empty {
        font-size: 11px;
        color: #94a3b8;
        line-height: 1.4;
      }
      .lt-lightbox-box {
        width: 100%;
        max-width: 600px;
        max-height: 90dvh;
        background: #0f172a;
        border: 1.5px solid #38bdf8;
        border-radius: 12px;
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }
      .lt-lightbox-body {
        padding: 16px;
        flex: 1 1 auto;
        min-height: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
        touch-action: pan-y;
        -webkit-overflow-scrolling: touch;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
      }
      .lt-lightbox-polaroid {
        width: 100%;
        background: #f8fafc;
        color: #0f172a;
        border-radius: 6px;
        padding: 10px 10px 14px;
        box-shadow: 0 14px 35px rgba(0, 0, 0, 0.7);
      }
      .lt-lightbox-img-wrap {
        position: relative;
        width: 100%;
        background: #020617;
        border-radius: 3px;
        overflow: hidden;
      }
      .lt-lightbox-img-wrap img {
        width: 100%;
        max-height: 55dvh;
        object-fit: contain;
        display: block;
      }
      .lt-lightbox-caption {
        margin-top: 10px;
      }
      .lt-lightbox-cap-title {
        font-size: 14px;
        font-weight: 800;
        color: #0f172a;
      }
      .lt-lightbox-cap-meta {
        font-size: 11px;
        color: #475569;
        margin-top: 2px;
      }
      .lt-lightbox-actions {
        width: 100%;
        display: flex;
        justify-content: center;
      }

      /* Upgrade v5.0 Styles: Mode Cards, Lencana HRD, 180° Quick-Turn, Sanity Vignette, Golden Toast & Final Boss */
      .lt-mode-cards-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
        margin-bottom: 8px;
      }
      .lt-mode-card {
        cursor: pointer;
        text-align: left;
        background: rgba(15, 23, 42, 0.85);
        border: 1.5px solid rgba(71, 85, 105, 0.65);
        border-radius: 9px;
        padding: 9px 11px;
        color: #e2e8f0;
        font-family: inherit;
        transition: border-color 0.15s ease, background 0.15s ease, transform 0.1s ease, box-shadow 0.15s ease;
        touch-action: manipulation;
      }
      .lt-mode-card:hover {
        border-color: rgba(56, 189, 248, 0.7);
        background: rgba(30, 41, 59, 0.92);
      }
      .lt-mode-card:active { transform: scale(0.985); }
      .lt-mode-card.is-selected {
        border-color: #38bdf8;
        background: linear-gradient(135deg, rgba(14, 116, 144, 0.34) 0%, rgba(15, 23, 42, 0.95) 100%);
        box-shadow: 0 0 16px rgba(56, 189, 248, 0.25);
      }
      .lt-mode-daily {
        border-color: rgba(245, 158, 11, 0.45);
      }
      .lt-mode-daily.is-selected {
        border-color: #fbbf24;
        background: linear-gradient(135deg, rgba(146, 64, 14, 0.38) 0%, rgba(15, 23, 42, 0.95) 100%);
        box-shadow: 0 0 18px rgba(245, 158, 11, 0.28);
      }
      .lt-mode-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        margin-bottom: 4px;
      }
      .lt-mode-name {
        font-size: 12.5px;
        font-weight: 800;
        color: #f8fafc;
      }
      .lt-mode-tag {
        font-size: 9.5px;
        font-weight: 800;
        padding: 2px 6px;
        border-radius: 999px;
        background: rgba(56, 189, 248, 0.16);
        color: #7dd3fc;
        border: 1px solid rgba(56, 189, 248, 0.35);
        white-space: nowrap;
      }
      .lt-mode-tag.is-daily {
        background: rgba(245, 158, 11, 0.2);
        color: #fde68a;
        border-color: rgba(251, 191, 36, 0.5);
      }
      .lt-mode-desc {
        font-size: 11px;
        color: #94a3b8;
        line-height: 1.35;
      }
      .lt-mode-desc code {
        color: #fde68a;
        background: rgba(120, 53, 15, 0.45);
        padding: 1px 4px;
        border-radius: 4px;
        font-size: 10px;
      }
      .lt-mode-record {
        font-size: 11.5px;
        font-weight: 700;
        color: #cbd5e1;
        background: rgba(15, 23, 42, 0.78);
        border: 1px dashed rgba(245, 158, 11, 0.45);
        border-radius: 7px;
        padding: 7px 10px;
        margin-bottom: 8px;
      }
      .lt-mode-record.is-won {
        color: #fde68a;
        border-style: solid;
        border-color: rgba(251, 191, 36, 0.65);
        background: rgba(120, 53, 15, 0.28);
      }
      .lt-btn-ach-quick {
        flex: 1;
        background: linear-gradient(135deg, rgba(146, 64, 14, 0.55) 0%, rgba(30, 41, 59, 0.95) 100%);
        color: #fde68a;
        border: 1px solid rgba(251, 191, 36, 0.55);
      }

      /* Lencana Prestasi HRD Panel */
      .lt-ach-view {
        margin-bottom: 12px;
      }
      .lt-ach-progress-pill {
        font-size: 11px;
        font-weight: 800;
        color: #fde68a;
        background: rgba(120, 53, 15, 0.45);
        border: 1px solid rgba(251, 191, 36, 0.5);
        border-radius: 999px;
        padding: 4px 10px;
        white-space: nowrap;
      }
      .lt-ach-progress-track {
        width: 100%;
        height: 8px;
        background: rgba(15, 23, 42, 0.95);
        border: 1px solid rgba(251, 191, 36, 0.28);
        border-radius: 999px;
        overflow: hidden;
        margin: 8px 0 12px;
      }
      .lt-ach-progress-fill {
        height: 100%;
        background: linear-gradient(90deg, #f59e0b 0%, #fde047 100%);
        border-radius: 999px;
        transition: width 0.3s ease;
      }
      .lt-ach-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
        gap: 9px;
        max-height: 360px;
        overflow-y: auto;
        padding-right: 4px;
      }
      .lt-ach-card {
        border-radius: 8px;
        padding: 10px 11px;
        border: 1px solid rgba(71, 85, 105, 0.45);
        background: rgba(15, 23, 42, 0.8);
      }
      .lt-ach-card.is-unlocked {
        border-color: rgba(251, 191, 36, 0.72);
        background: linear-gradient(135deg, rgba(120, 53, 15, 0.34) 0%, rgba(15, 23, 42, 0.94) 100%);
        box-shadow: inset 0 0 18px rgba(245, 158, 11, 0.12);
      }
      .lt-ach-card.is-locked {
        opacity: 0.72;
      }
      .lt-ach-card-top {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 6px;
        margin-bottom: 6px;
      }
      .lt-ach-icon {
        font-size: 20px;
        line-height: 1;
      }
      .lt-ach-status {
        font-size: 9.5px;
        font-weight: 800;
        padding: 2px 7px;
        border-radius: 999px;
      }
      .lt-ach-status.is-open {
        background: rgba(16, 185, 129, 0.22);
        color: #6ee7b7;
        border: 1px solid rgba(52, 211, 153, 0.45);
      }
      .lt-ach-status.is-locked {
        background: rgba(51, 65, 85, 0.65);
        color: #94a3b8;
        border: 1px solid rgba(100, 116, 139, 0.4);
      }
      .lt-ach-title {
        font-size: 12px;
        font-weight: 800;
        color: #f8fafc;
        margin-bottom: 3px;
      }
      .lt-ach-card.is-unlocked .lt-ach-title {
        color: #fef08a;
      }
      .lt-ach-desc {
        font-size: 10.5px;
        color: #cbd5e1;
        line-height: 1.35;
      }

      /* Mobile Quick-Turn 180° & Sanity Low Vignette Pulse */
      .lt-mobile-main-row {
        display: flex;
        align-items: flex-end;
        gap: 8px;
      }
      .lt-mob-turn180 {
        width: 56px;
        height: 56px;
        border-color: #f59e0b;
        background: rgba(120, 53, 15, 0.8);
      }
      .lt-mob-turn180:hover {
        border-color: #fde047;
      }
      .lt-hud-top,
      .lt-touch-controls {
        position: relative;
        z-index: 2;
      }
      .lt-center-reticle {
        z-index: 2;
      }
      .lt-sanity-vignette {
        position: absolute;
        inset: 0;
        pointer-events: none;
        z-index: 1;
        opacity: 0;
        transition: opacity 0.35s ease;
        border: 3px solid rgba(239, 68, 68, 0.45);
        box-shadow: inset 0 0 54px rgba(220, 38, 38, 0.5), inset 0 0 108px rgba(127, 29, 29, 0.38);
      }
      .lt-sanity-vignette.is-active {
        opacity: 0.72;
        animation: lt-sanity-pulse 1.35s ease-in-out infinite;
      }
      .lt-sanity-vignette.is-active.is-critical {
        border-color: rgba(248, 113, 113, 0.72);
        box-shadow: inset 0 0 72px rgba(239, 68, 68, 0.72), inset 0 0 132px rgba(127, 29, 29, 0.56);
        animation-duration: 0.78s;
      }
      @keyframes lt-sanity-pulse {
        0%, 100% { opacity: 0.38; }
        50% { opacity: 0.92; }
      }

      /* Golden Achievement Toast */
      .lt-ach-toast {
        position: absolute;
        top: max(68px, calc(env(safe-area-inset-top) + 56px));
        left: 50%;
        transform: translateX(-50%) translateY(-16px) scale(0.96);
        width: min(360px, 90vw);
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 9px 13px;
        border-radius: 10px;
        background: linear-gradient(135deg, rgba(120, 53, 15, 0.96) 0%, rgba(15, 23, 42, 0.96) 100%);
        border: 1.5px solid #fbbf24;
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.75), 0 0 24px rgba(245, 158, 11, 0.45);
        opacity: 0;
        pointer-events: none;
        z-index: 45;
        transition: opacity 0.25s ease, transform 0.25s ease;
      }
      .lt-ach-toast.is-visible {
        opacity: 1;
        transform: translateX(-50%) translateY(0) scale(1);
      }
      .lt-ach-toast-icon {
        font-size: 24px;
        line-height: 1;
        flex-shrink: 0;
      }
      .lt-ach-toast-body {
        min-width: 0;
      }
      .lt-ach-toast-kicker {
        font-size: 9.5px;
        font-weight: 800;
        color: #fbbf24;
        letter-spacing: 0.6px;
      }
      .lt-ach-toast-title {
        font-size: 13px;
        font-weight: 800;
        color: #fef08a;
        margin-top: 1px;
      }
      .lt-ach-toast-desc {
        font-size: 10.5px;
        color: #f8fafc;
        line-height: 1.3;
        margin-top: 1px;
      }

      /* Final Boss Modal: Sidang Exit Interview Lantai 1 */
      .lt-boss-overlay {
        position: fixed;
        inset: 0;
        z-index: 65;
        background: rgba(2, 6, 23, 0.88);
        backdrop-filter: blur(7px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: max(12px, env(safe-area-inset-top)) 14px max(12px, env(safe-area-inset-bottom));
        pointer-events: auto;
      }
      .lt-boss-frame {
        width: 100%;
        max-width: 600px;
        max-height: 92dvh;
        display: flex;
        flex-direction: column;
        background: linear-gradient(180deg, rgba(30, 11, 18, 0.97) 0%, rgba(15, 23, 42, 0.98) 100%);
        border: 2px solid #ef4444;
        border-radius: 12px;
        box-shadow: 0 20px 55px rgba(0, 0, 0, 0.85), 0 0 36px rgba(239, 68, 68, 0.32);
        overflow: hidden;
      }
      .lt-boss-frame.is-urgent-shake {
        animation: lt-shake 0.32s infinite;
      }
      .lt-boss-frame.is-hit-shake {
        animation: lt-shake 0.14s 3;
      }
      .lt-boss-topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 10px 14px;
        background: linear-gradient(90deg, rgba(153, 27, 27, 0.92) 0%, rgba(127, 29, 29, 0.88) 100%);
        border-bottom: 1px solid rgba(248, 113, 113, 0.45);
      }
      .lt-boss-alert-pill {
        font-size: 11px;
        font-weight: 800;
        color: #fef2f2;
        letter-spacing: 0.4px;
      }
      .lt-boss-round-pill {
        font-size: 10.5px;
        font-weight: 800;
        color: #fde68a;
        background: rgba(15, 23, 42, 0.72);
        border: 1px solid rgba(251, 191, 36, 0.5);
        border-radius: 999px;
        padding: 2px 9px;
        white-space: nowrap;
      }
      .lt-boss-body {
        padding: 14px;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .lt-boss-speaker-row {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .lt-boss-avatar {
        width: 42px;
        height: 42px;
        border-radius: 50%;
        background: rgba(127, 29, 29, 0.75);
        border: 1.5px solid rgba(248, 113, 113, 0.7);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 21px;
        flex-shrink: 0;
      }
      .lt-boss-speaker-meta {
        flex: 1;
        min-width: 0;
      }
      .lt-boss-speaker-name {
        font-size: 13.5px;
        font-weight: 800;
        color: #f8fafc;
      }
      .lt-boss-speaker-sub {
        font-size: 11px;
        color: #fca5a5;
      }
      .lt-boss-hp-card {
        background: rgba(15, 23, 42, 0.72);
        border: 1px solid rgba(248, 113, 113, 0.35);
        border-radius: 8px;
        padding: 7px 10px;
      }
      .lt-boss-hp-card.is-glitch-drop {
        animation: lt-shake 0.12s 2;
        border-color: #38bdf8;
        box-shadow: 0 0 16px rgba(56, 189, 248, 0.45);
      }
      .lt-boss-hp-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 10.5px;
        font-weight: 800;
        margin-bottom: 5px;
        color: #fecaca;
      }
      .lt-boss-hp-val {
        color: #fde68a;
        font-variant-numeric: tabular-nums;
      }
      .lt-boss-hp-track {
        position: relative;
        width: 100%;
        height: 11px;
        border-radius: 999px;
        background: rgba(2, 6, 23, 0.85);
        border: 1px solid rgba(248, 113, 113, 0.45);
        overflow: hidden;
      }
      .lt-boss-hp-bar {
        height: 100%;
        background: linear-gradient(90deg, #dc2626 0%, #f97316 65%, #facc15 100%);
        transition: width 0.35s ease, filter 0.25s ease;
      }
      .lt-boss-hp-track.is-cracked-1::after,
      .lt-boss-hp-track.is-cracked-2::after,
      .lt-boss-hp-track.is-cracked-3::after {
        content: '';
        position: absolute;
        inset: 0;
        pointer-events: none;
        background: repeating-linear-gradient(
          -55deg,
          transparent 0 14px,
          rgba(255, 255, 255, 0.24) 14px 16px
        );
      }
      .lt-boss-hp-track.is-cracked-2 .lt-boss-hp-bar {
        background: linear-gradient(90deg, #b91c1c 0%, #c084fc 100%);
      }
      .lt-boss-hp-track.is-cracked-3 .lt-boss-hp-bar {
        background: linear-gradient(90deg, #6b21a8 0%, #38bdf8 100%);
        filter: saturate(1.3);
      }
      .lt-boss-frame.is-cracked-3 {
        border-color: #c084fc;
        box-shadow: 0 20px 55px rgba(0, 0, 0, 0.85), 0 0 36px rgba(192, 132, 252, 0.4);
      }
      .lt-boss-timer-txt {
        font-size: 13px;
        font-weight: 800;
        color: #fde68a;
        background: rgba(15, 23, 42, 0.85);
        border: 1px solid rgba(251, 191, 36, 0.45);
        border-radius: 7px;
        padding: 4px 8px;
        white-space: nowrap;
      }
      .lt-boss-timer-txt.is-urgent {
        color: #fecaca;
        border-color: #ef4444;
        background: rgba(127, 29, 29, 0.85);
      }
      .lt-boss-timer-track {
        width: 100%;
        height: 7px;
        background: rgba(15, 23, 42, 0.9);
        border-radius: 999px;
        overflow: hidden;
        border: 1px solid rgba(71, 85, 105, 0.55);
      }
      .lt-boss-timer-bar {
        height: 100%;
        background: linear-gradient(90deg, #f59e0b 0%, #38bdf8 100%);
        transition: width 0.08s linear;
      }
      .lt-boss-timer-bar.is-urgent {
        background: linear-gradient(90deg, #dc2626 0%, #f97316 100%);
      }
      .lt-boss-question-box {
        background: rgba(15, 23, 42, 0.88);
        border: 1px solid rgba(248, 113, 113, 0.4);
        border-radius: 9px;
        padding: 12px 13px;
        font-size: 13.5px;
        font-weight: 700;
        color: #f8fafc;
        line-height: 1.45;
      }
      .lt-boss-choices {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .lt-boss-choice-btn {
        cursor: pointer;
        width: 100%;
        text-align: left;
        padding: 10px 12px;
        border-radius: 8px;
        border: 1.5px solid rgba(56, 189, 248, 0.4);
        background: rgba(30, 41, 59, 0.88);
        color: #f1f5f9;
        font-family: inherit;
        font-size: 12.5px;
        font-weight: 700;
        line-height: 1.38;
        transition: transform 0.1s ease, border-color 0.15s ease, background 0.15s ease;
        touch-action: manipulation;
      }
      .lt-boss-choice-btn:hover:not(:disabled) {
        border-color: #7dd3fc;
        background: rgba(30, 58, 138, 0.55);
      }
      .lt-boss-choice-btn:disabled { cursor: default; opacity: 0.92; }
      .lt-boss-choice-btn.is-pass {
        border-color: #34d399;
        background: rgba(6, 78, 59, 0.88);
        color: #d1fae5;
      }
      .lt-boss-choice-btn.is-fail {
        border-color: #f87171;
        background: rgba(127, 29, 29, 0.85);
        color: #fee2e2;
      }
      .lt-boss-contract-card {
        background: #fefce8;
        color: #1e293b;
        border: 2px dashed #b45309;
        border-radius: 8px;
        padding: 10px 12px;
      }
      .lt-boss-contract-title {
        font-size: 11px;
        font-weight: 800;
        color: #991b1b;
        margin-bottom: 4px;
      }
      .lt-boss-contract-body {
        font-size: 11.5px;
        line-height: 1.4;
        color: #334155;
      }
      .lt-boss-sign-arena {
        display: flex;
        flex-direction: column;
        gap: 9px;
      }
      .lt-boss-trap-lane {
        display: flex;
        justify-content: center;
        align-items: center;
        min-height: 50px;
        overflow: hidden;
      }
      .lt-boss-trap-btn {
        cursor: pointer;
        padding: 10px 16px;
        border-radius: 8px;
        border: 1.5px solid #fca5a5;
        background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%);
        color: #fff;
        font-family: inherit;
        font-size: 12.5px;
        font-weight: 800;
        box-shadow: 0 0 16px rgba(220, 38, 38, 0.45);
        translate: var(--lt-dodge-x, 0px) var(--lt-dodge-y, 0px);
        transition: translate 0.14s ease-out;
        animation: lt-trap-dodge 1.5s ease-in-out infinite;
        touch-action: manipulation;
      }
      .lt-boss-trap-btn.is-dodging {
        animation: none;
      }
      .lt-boss-trap-btn.is-dodge-shake {
        animation: lt-shake 0.14s 2;
      }
      @keyframes lt-trap-dodge {
        0%, 100% { transform: translate(0, 0); }
        25% { transform: translate(16px, -3px); }
        50% { transform: translate(-16px, 2px); }
        75% { transform: translate(12px, 3px); }
      }
      .lt-boss-win-btn {
        cursor: pointer;
        width: 100%;
        padding: 12px 14px;
        border-radius: 8px;
        border: 2px solid #6ee7b7;
        background: linear-gradient(135deg, #10b981 0%, #047857 100%);
        color: #ecfdf5;
        font-family: inherit;
        font-size: 13px;
        font-weight: 800;
        box-shadow: 0 0 20px rgba(16, 185, 129, 0.38);
        touch-action: manipulation;
      }
      .lt-boss-win-btn:hover:not(:disabled) {
        filter: brightness(1.08);
      }
      .lt-boss-feedback {
        min-height: 18px;
        font-size: 12px;
        font-weight: 700;
        line-height: 1.35;
        border-radius: 7px;
      }
      .lt-boss-feedback.is-pass {
        padding: 8px 10px;
        background: rgba(6, 78, 59, 0.55);
        border: 1px solid rgba(52, 211, 153, 0.55);
        color: #a7f3d0;
      }
      .lt-boss-feedback.is-fail {
        padding: 8px 10px;
        background: rgba(127, 29, 29, 0.55);
        border: 1px solid rgba(248, 113, 113, 0.55);
        color: #fecaca;
      }

      /* End Screen Lencana HRD Summary */
      .lt-end-ach-section {
        margin: 12px 0;
        background: rgba(15, 23, 42, 0.82);
        border: 1px solid rgba(251, 191, 36, 0.42);
        border-radius: 9px;
        padding: 10px 12px;
      }
      .lt-end-ach-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-size: 11.5px;
        font-weight: 800;
        color: #fde68a;
        margin-bottom: 8px;
      }
      .lt-end-ach-total {
        font-size: 10.5px;
        background: rgba(120, 53, 15, 0.55);
        border: 1px solid rgba(251, 191, 36, 0.5);
        border-radius: 999px;
        padding: 2px 8px;
        color: #fef08a;
      }
      .lt-end-ach-list {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .lt-end-ach-item {
        display: flex;
        align-items: center;
        gap: 9px;
        padding: 7px 9px;
        border-radius: 7px;
        background: linear-gradient(135deg, rgba(146, 64, 14, 0.42) 0%, rgba(30, 41, 59, 0.9) 100%);
        border: 1px solid rgba(251, 191, 36, 0.65);
      }
      .lt-end-ach-icon {
        font-size: 20px;
        line-height: 1;
        flex-shrink: 0;
      }
      .lt-end-ach-info { min-width: 0; }
      .lt-end-ach-title {
        font-size: 11.5px;
        font-weight: 800;
        color: #fef08a;
      }
      .lt-end-ach-desc {
        font-size: 10.5px;
        color: #e2e8f0;
      }
      .lt-end-ach-empty {
        font-size: 11px;
        color: #94a3b8;
        line-height: 1.35;
      }

      /* Extra Compact Mobile Portrait & Landscape Tweaks */
      /* Upgrade v6.0 Styles: EMF Detector, UV Senter, Combo Streak, Sidak CCTV, Rekor & 4 Ending, Pitch Deck */
      .lt-combo-pill {
        background: rgba(124, 45, 18, 0.88);
        border: 1px solid #f97316;
        color: #ffedd5;
        padding: 3px 7px;
        border-radius: 4px;
        font-size: 10px;
        font-weight: 800;
        white-space: nowrap;
      }
      .lt-combo-pill.is-hot {
        background: linear-gradient(135deg, rgba(180, 83, 9, 0.92) 0%, rgba(153, 27, 27, 0.92) 100%);
        border-color: #fbbf24;
        color: #fef08a;
        box-shadow: 0 0 12px rgba(245, 158, 11, 0.5);
      }
      .lt-sensor-box {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        flex-wrap: wrap;
        background: rgba(2, 6, 23, 0.82);
        border: 1px solid rgba(148, 163, 184, 0.25);
        border-radius: 6px;
        padding: 4px 7px;
      }
      .lt-emf-wrap {
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .lt-emf-lbl {
        font-size: 9.5px;
        font-weight: 800;
        color: #cbd5e1;
        white-space: nowrap;
      }
      .lt-emf-lbl strong { color: #f8fafc; }
      .lt-emf-meter {
        display: inline-flex;
        align-items: flex-end;
        gap: 2.5px;
        height: 15px;
      }
      .lt-emf-bar {
        width: 5px;
        border-radius: 1.5px;
        background: rgba(71, 85, 105, 0.45);
        transition: background 0.15s ease, box-shadow 0.15s ease;
      }
      .lt-emf-bar[data-level="1"] { height: 5px; }
      .lt-emf-bar[data-level="2"] { height: 7px; }
      .lt-emf-bar[data-level="3"] { height: 10px; }
      .lt-emf-bar[data-level="4"] { height: 12px; }
      .lt-emf-bar[data-level="5"] { height: 15px; }
      .lt-emf-bar.is-g.is-active {
        background: #22c55e;
        box-shadow: 0 0 6px rgba(34, 197, 94, 0.7);
      }
      .lt-emf-bar.is-y.is-active {
        background: #facc15;
        box-shadow: 0 0 7px rgba(250, 204, 21, 0.75);
      }
      .lt-emf-bar.is-r.is-active {
        background: #ef4444;
        box-shadow: 0 0 9px rgba(239, 68, 68, 0.9);
      }
      .lt-emf-meter.is-danger {
        animation: lt-blink 0.55s infinite;
      }
      .lt-flash-mode-pill {
        font-size: 9px;
        font-weight: 800;
        padding: 2px 6px;
        border-radius: 4px;
        white-space: nowrap;
      }
      .lt-flash-mode-pill.is-normal {
        background: rgba(245, 158, 11, 0.2);
        border: 1px solid rgba(251, 191, 36, 0.55);
        color: #fef08a;
      }
      .lt-flash-mode-pill.is-uv {
        background: rgba(147, 51, 234, 0.36);
        border: 1px solid #c084fc;
        color: #f3e8ff;
        box-shadow: 0 0 10px rgba(168, 85, 247, 0.45);
      }
      .lt-flash-mode-pill.is-off {
        background: rgba(51, 65, 85, 0.55);
        border: 1px solid rgba(100, 116, 139, 0.45);
        color: #94a3b8;
      }
      .lt-tool-uv {
        border-color: rgba(168, 85, 247, 0.55);
        color: #e9d5ff;
      }
      .lt-tool-uv.is-uv-on {
        background: rgba(147, 51, 234, 0.35);
        border-color: #d8b4fe;
        color: #faf5ff;
        box-shadow: 0 0 10px rgba(168, 85, 247, 0.5);
      }
      .lt-mob-uv {
        width: 54px;
        height: 54px;
        border-color: rgba(168, 85, 247, 0.58);
        background: rgba(59, 7, 100, 0.72);
      }
      .lt-mob-uv.is-on {
        border-color: #e879f9;
        background: rgba(126, 34, 206, 0.92);
        box-shadow: 0 0 18px rgba(192, 132, 252, 0.78);
      }
      .lt-sidak-banner {
        position: absolute;
        top: max(12px, env(safe-area-inset-top));
        left: 50%;
        transform: translateX(-50%);
        z-index: 4;
        pointer-events: none;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 7px 14px;
        border-radius: 8px;
        background: rgba(127, 29, 29, 0.94);
        border: 2px solid #f87171;
        color: #fef2f2;
        font-size: 12px;
        font-weight: 800;
        letter-spacing: 0.4px;
        box-shadow: 0 0 24px rgba(239, 68, 68, 0.78);
        max-width: min(460px, 88vw);
        text-align: center;
        animation: lt-sidak-flash 0.5s infinite alternate;
      }
      @keyframes lt-sidak-flash {
        from { background: rgba(127, 29, 29, 0.92); border-color: #f87171; }
        to { background: rgba(220, 38, 38, 0.96); border-color: #fef08a; }
      }
      .lt-sidak-sec {
        background: rgba(2, 6, 23, 0.78);
        border: 1px solid #fca5a5;
        padding: 2px 6px;
        border-radius: 4px;
        font-size: 10.5px;
        color: #fecaca;
        white-space: nowrap;
      }

      /* Rekor & 4 Ending Tab Styles */
      .lt-btn-records-quick {
        flex: 1;
        background: linear-gradient(135deg, rgba(88, 28, 135, 0.55) 0%, rgba(30, 41, 59, 0.95) 100%);
        color: #f3e8ff;
        border: 1px solid rgba(192, 132, 252, 0.55);
      }
      .lt-records-view {
        margin-bottom: 12px;
      }
      .lt-ending-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 9px;
        margin-bottom: 14px;
      }
      .lt-ending-card {
        border-radius: 8px;
        padding: 10px 11px;
        border: 1px solid rgba(71, 85, 105, 0.45);
        background: rgba(15, 23, 42, 0.82);
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .lt-ending-card.is-unlocked {
        border-color: rgba(192, 132, 252, 0.72);
        background: linear-gradient(135deg, rgba(88, 28, 135, 0.34) 0%, rgba(15, 23, 42, 0.94) 100%);
      }
      .lt-ending-card.is-locked {
        opacity: 0.78;
      }
      .lt-ending-sub {
        font-size: 10.5px;
        font-weight: 700;
        color: #c4b5fd;
      }
      .lt-ending-req {
        font-size: 10.5px;
        color: #cbd5e1;
        line-height: 1.35;
      }
      .lt-ending-epilogue {
        font-size: 10.5px;
        font-style: italic;
        color: #e2e8f0;
        background: rgba(2, 6, 23, 0.65);
        border-left: 2px solid rgba(192, 132, 252, 0.5);
        padding: 5px 8px;
        border-radius: 4px;
        margin-top: 2px;
        line-height: 1.35;
      }
      .lt-hof-section {
        background: rgba(2, 6, 23, 0.78);
        border: 1px solid rgba(56, 189, 248, 0.35);
        border-radius: 9px;
        padding: 12px;
      }
      .lt-hof-list {
        display: flex;
        flex-direction: column;
        gap: 7px;
      }
      .lt-hof-row {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 8px 10px;
        border-radius: 7px;
        background: rgba(15, 23, 42, 0.9);
        border: 1px solid rgba(71, 85, 105, 0.45);
      }
      .lt-hof-row.is-top1 {
        border-color: rgba(251, 191, 36, 0.75);
        background: linear-gradient(135deg, rgba(120, 53, 15, 0.32) 0%, rgba(15, 23, 42, 0.95) 100%);
      }
      .lt-hof-rank {
        font-size: 16px;
        font-weight: 800;
        min-width: 30px;
        text-align: center;
        color: #fde68a;
      }
      .lt-hof-main {
        flex: 1;
        min-width: 0;
      }
      .lt-hof-company {
        font-size: 12px;
        font-weight: 800;
        color: #f8fafc;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }
      .lt-hof-mode {
        font-size: 9.5px;
        font-weight: 800;
        padding: 1px 6px;
        border-radius: 999px;
        background: rgba(56, 189, 248, 0.18);
        color: #7dd3fc;
        border: 1px solid rgba(56, 189, 248, 0.35);
      }
      .lt-hof-meta {
        font-size: 10.5px;
        color: #94a3b8;
        margin-top: 2px;
      }
      .lt-hof-right {
        text-align: right;
        flex-shrink: 0;
      }
      .lt-hof-pay {
        font-size: 12px;
        font-weight: 800;
        color: #34d399;
      }
      .lt-hof-ending {
        font-size: 10px;
        color: #e9d5ff;
        font-weight: 700;
        margin-top: 2px;
      }
      .lt-hof-empty {
        font-size: 11.5px;
        color: #94a3b8;
        padding: 8px 4px;
        line-height: 1.4;
      }

      /* End Screen Ending Card */
      .lt-end-ending-card {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        padding: 11px 13px;
        border-radius: 10px;
        margin: 6px 0 11px;
        border: 1.5px solid rgba(192, 132, 252, 0.65);
        background: linear-gradient(135deg, rgba(88, 28, 135, 0.35) 0%, rgba(15, 23, 42, 0.95) 100%);
      }
      .lt-end-ending-card.is-ending-resign_elegan {
        border-color: #34d399;
        background: linear-gradient(135deg, rgba(6, 78, 59, 0.45) 0%, rgba(15, 23, 42, 0.95) 100%);
      }
      .lt-end-ending-card.is-ending-whistleblower {
        border-color: #38bdf8;
        background: linear-gradient(135deg, rgba(12, 74, 110, 0.48) 0%, rgba(15, 23, 42, 0.95) 100%);
      }
      .lt-end-ending-card.is-ending-budak_abadi {
        border-color: #f59e0b;
        background: linear-gradient(135deg, rgba(120, 53, 15, 0.42) 0%, rgba(15, 23, 42, 0.95) 100%);
      }
      .lt-end-ending-card.is-ending-tumbal_proyek {
        border-color: #ef4444;
        background: linear-gradient(135deg, rgba(127, 29, 29, 0.45) 0%, rgba(15, 23, 42, 0.95) 100%);
      }
      .lt-end-ending-art {
        width: 52px;
        height: 52px;
        border-radius: 10px;
        background: rgba(2, 6, 23, 0.65);
        border: 1px solid rgba(255, 255, 255, 0.18);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 30px;
        flex-shrink: 0;
      }
      .lt-end-ending-body { flex: 1; min-width: 0; }
      .lt-end-ending-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 6px;
        margin-bottom: 3px;
      }
      .lt-end-ending-kicker {
        font-size: 9.5px;
        font-weight: 800;
        color: #fde68a;
        letter-spacing: 0.4px;
      }
      .lt-end-streak-pill {
        font-size: 9.5px;
        font-weight: 800;
        padding: 2px 7px;
        border-radius: 999px;
        background: rgba(124, 45, 18, 0.75);
        border: 1px solid #fb923c;
        color: #ffedd5;
      }
      .lt-end-ending-title {
        font-size: 16px;
        font-weight: 800;
        color: #f8fafc;
      }
      .lt-end-ending-sub {
        font-size: 11px;
        font-weight: 700;
        color: #cbd5e1;
        margin-bottom: 5px;
      }
      .lt-end-ending-epilogue {
        margin: 0;
        font-size: 11px;
        font-style: italic;
        color: #e2e8f0;
        line-height: 1.4;
        background: rgba(2, 6, 23, 0.55);
        border-left: 2.5px solid rgba(251, 191, 36, 0.65);
        padding: 5px 8px;
        border-radius: 4px;
      }

      /* Minigame Type F: Pitch Deck Direksi */
      .lt-pitch-box {
        background: #0f172a;
        border: 1px solid #334155;
        border-radius: 8px;
        padding: 12px;
      }
      .lt-pitch-preview {
        background: linear-gradient(135deg, #1e293b 0%, #020617 100%);
        border: 1.5px solid #475569;
        border-radius: 8px;
        padding: 12px;
        text-align: center;
        margin-bottom: 10px;
        transition: all 0.25s ease;
      }
      .lt-pitch-slide-logo {
        font-size: 11px;
        font-weight: 800;
        color: #94a3b8;
        margin-bottom: 4px;
        transition: all 0.25s ease;
      }
      .lt-pitch-slide-title {
        font-size: 13px;
        font-weight: 800;
        color: #f8fafc;
        margin-bottom: 4px;
      }
      .lt-pitch-file-status {
        font-size: 10px;
        color: #94a3b8;
      }
      .lt-pitch-preview.is-step1 .lt-pitch-slide-logo {
        font-size: 20px;
        color: #fbbf24;
        letter-spacing: 1px;
      }
      .lt-pitch-preview.is-step2 {
        border-color: #fbbf24;
        box-shadow: 0 0 24px rgba(251, 191, 36, 0.45), inset 0 0 20px rgba(56, 189, 248, 0.28);
      }
      .lt-pitch-preview.is-step2 .lt-pitch-slide-logo,
      .lt-pitch-preview.is-step2 .lt-pitch-slide-title {
        text-shadow: 0 0 12px rgba(251, 191, 36, 0.85);
      }
      .lt-pitch-preview.is-step3 {
        border-color: #34d399;
        box-shadow: 0 0 24px rgba(16, 185, 129, 0.5);
      }
      .lt-pitch-preview.is-step3 .lt-pitch-file-status {
        color: #34d399;
        font-weight: 800;
      }

      @media (max-width: 900px) {
        .lt-sidak-banner {
          top: auto;
          bottom: calc(50% + 34px);
          font-size: 10.5px;
          padding: 5px 10px;
        }
      }
      @media (max-width: 640px) {
        .lt-minimap-canvas { width: 148px; height: 120px; }
        .lt-minimap-legend { max-width: 152px; font-size: 8px; gap: 4px; }
      }
      @media (max-width: 600px), (max-height: 500px) and (orientation: landscape) {
        .lt-hud-drawer-head {
          display: flex;
          flex-wrap: wrap;
          gap: 4px;
        }
        .lt-hud-drawer-summary {
          font-size: 9px;
          padding: 3px 6px;
        }
        .lt-hud-drawer-toggle {
          font-size: 9.5px;
          padding: 4px 8px;
        }
        .lt-hud-right.is-compact-collapsed {
          width: auto !important;
          max-width: 48vw;
        }
        .lt-hud-right.is-compact-collapsed .lt-hud-right-drawer {
          display: none !important;
        }
        .lt-hud-right.is-compact-open {
          width: auto !important;
          max-width: 48vw;
          z-index: 30;
        }
        .lt-hud-right.is-compact-open .lt-hud-right-drawer {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 5px;
          position: absolute;
          top: calc(100% + 5px);
          right: 0;
          width: min(296px, 84vw);
          max-height: 54vh;
          overflow-y: auto;
          padding: 7px;
          border-radius: 8px;
          background: rgba(2, 6, 23, 0.94);
          border: 1px solid rgba(56, 189, 248, 0.42);
          box-shadow: 0 14px 30px rgba(0, 0, 0, 0.78);
          z-index: 32;
          pointer-events: auto;
        }
        #lt-joystick-base.is-sidak-suppressed {
          border-color: rgba(239, 68, 68, 0.45);
          box-shadow: inset 0 0 10px rgba(239, 68, 68, 0.25);
        }
      }
      @media (max-width: 600px) {
        .lt-mode-cards-grid { grid-template-columns: 1fr; }
        .lt-ach-grid { grid-template-columns: 1fr; }
        .lt-ending-grid { grid-template-columns: 1fr; }
        .lt-start-actions .lt-btn-primary { min-width: 100%; }
        .lt-hud-left { width: 47vw; }
        .lt-joystick-zone { width: 112px; height: 120px; }
        .lt-joystick-base { width: 92px; height: 92px; }
        .lt-joystick-knob { width: 38px; height: 38px; }
        .lt-mobile-sub-row { gap: 6px; }
        .lt-mob-sprint, .lt-mob-flash, .lt-mob-uv, .lt-mob-photo { width: 44px; height: 44px; }
        .lt-mob-turn180 { width: 48px; height: 48px; }
        .lt-mob-interact { width: 64px; height: 64px; }
        .lt-career-right { text-align: left; align-items: flex-start; }
        .lt-career-active-perks { justify-content: flex-start; }
        .lt-hof-row { flex-wrap: wrap; }
        .lt-hof-right { text-align: left; }
      }
      @media (max-height: 500px) and (orientation: landscape) {
        .lt-hud { padding: max(5px, env(safe-area-inset-top)) max(10px, env(safe-area-inset-right)) max(5px, env(safe-area-inset-bottom)) max(10px, env(safe-area-inset-left)); overflow: hidden; }
        .lt-hud-top { gap: 6px; min-height: 0; }
        .lt-hud-left { gap: 3px; width: min(246px, 44vw); }
        .lt-cctv-pill, .lt-bonus-pill, .lt-combo-pill { padding: 2px 5px; font-size: 9px; }
        .lt-led-board { padding: 3px 8px; }
        .lt-bars-box { padding: 3px 7px; gap: 2px; }
        .lt-bar-row { gap: 1px; }
        .lt-bar-label { font-size: 9px; }
        .lt-bar-track { height: 5px; }
        .lt-sensor-box { padding: 2px 6px; gap: 4px; }
        .lt-emf-lbl { font-size: 8.5px; }
        .lt-emf-meter { height: 12px; }
        .lt-flash-mode-pill { font-size: 8.5px; padding: 1px 5px; }
        .lt-hud-right { gap: 3px; }
        .lt-hud-right.is-compact-open .lt-hud-right-drawer { width: min(330px, 52vw); max-height: 64vh; }
        .lt-hud-toolbar { gap: 3px; }
        .lt-tool-btn { padding: 3px 5px; font-size: 9px; }
        .lt-minimap-card { padding: 3px 6px; }
        .lt-minimap-title { font-size: 9px; }
        .lt-minimap-body { margin-top: 3px; gap: 2px; }
        .lt-minimap-canvas { width: 124px; height: 100.6px; }
        .lt-minimap-legend { display: none; }
        .lt-checklist-card { padding: 4px 8px; font-size: 9px; line-height: 1.22; max-height: 88px; overflow-y: auto; }
        .lt-checklist-title { font-size: 9px; }
        .lt-checklist-toggle-btn { font-size: 8.5px; }
        .lt-checklist-body { margin-top: 2px; padding-top: 2px; }
        .lt-checklist-item { margin-bottom: 1.5px; }
        .lt-sidak-banner { top: auto; bottom: 108px; font-size: 10px; padding: 4px 10px; }
        .lt-touch-controls { flex-shrink: 0; padding-bottom: 0; }
        .lt-joystick-zone { width: 96px; height: 96px; }
        .lt-joystick-base { width: 78px; height: 78px; }
        .lt-joystick-knob { width: 34px; height: 34px; }
        .lt-joystick-caption { font-size: 8px; margin-top: 2px; }
        .lt-mobile-actions { gap: 5px; }
        .lt-mobile-sub-row, .lt-mobile-main-row { gap: 5px; }
        .lt-mob-sprint, .lt-mob-flash, .lt-mob-uv, .lt-mob-photo { width: 40px; height: 40px; }
        .lt-mob-turn180 { width: 44px; height: 44px; }
        .lt-mob-interact { width: 54px; height: 54px; }
        .lt-mob-icon { font-size: 14px; }
        .lt-mob-interact .lt-mob-icon { font-size: 20px; }
        .lt-mob-lbl { font-size: 7px; margin-top: 1px; }
        .lt-toast-banner { bottom: 108px; }
        .lt-ach-toast { top: auto; bottom: max(8px, var(--safe-bottom, 0px)); padding: 7px 11px; }
        .lt-boss-topbar { padding: 7px 12px; }
        .lt-boss-body { padding: 10px 12px; gap: 8px; }
        .lt-boss-question-box { padding: 9px 11px; font-size: 12.5px; }
        .lt-boss-choice-btn { padding: 8px 10px; font-size: 12px; }
      }
      @media (max-width: 960px) and (min-height: 501px) {
        .lt-toast-banner {
          bottom: calc(144px + var(--safe-bottom, 0px));
          max-width: min(350px, calc(100vw - 24px));
        }
        body.lt-comfort-large-touch .lt-toast-banner {
          bottom: calc(162px + var(--safe-bottom, 0px));
        }
        .lt-wa-popup {
          top: max(256px, calc(var(--safe-top, 0px) + 256px));
          bottom: auto;
          width: min(350px, calc(100vw - 24px));
          padding: 7px 11px;
          transform: translateX(-50%) translateY(-12px);
        }
        .lt-wa-msg {
          font-size: 10.5px;
          line-height: 1.3;
        }
        .lt-wa-popup.is-bottom-docked {
          top: auto;
          bottom: calc(150px + var(--safe-bottom, 0px));
          transform: translateX(-50%) translateY(16px);
        }
        body.lt-comfort-large-touch .lt-wa-popup.is-bottom-docked {
          bottom: calc(166px + var(--safe-bottom, 0px));
        }
      }
      @media (max-height: 500px) and (orientation: landscape) {
        .lt-wa-popup,
        body.lt-comfort-large-touch .lt-wa-popup {
          top: auto;
          bottom: max(8px, var(--safe-bottom, 0px));
          width: min(320px, max(200px, calc(100vw - 440px)));
          padding: 6px 10px;
          transform: translateX(-50%) translateY(14px);
        }
        .lt-wa-msg {
          font-size: 10px;
          line-height: 1.3;
          display: -webkit-box;
          -webkit-line-clamp: 3;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .lt-ach-toast {
          top: auto;
          bottom: max(8px, var(--safe-bottom, 0px));
          padding: 7px 11px;
        }
      }
    `;
    document.head.appendChild(style);
  }
}
