import { gameStorage } from './game-storage';
const STORAGE_KEY = 'lembur_terakhir_focus_hud_v12';
const MODE_STORAGE_KEY = 'lembur_terakhir_panel_mode_v26';
type PanelMode = 'full' | 'transparent' | 'hidden';
const MODE_LABEL: Record<PanelMode, string> = { full: 'Lengkap', transparent: 'Transparan', hidden: 'Ringkas' };

export interface FocusUIState {
  sanity: number;
  caffeine: number;
  visible: boolean;
  danger?: boolean;
}

/** A reversible HUD preference: movement controls, interaction and dialogs stay usable. */
export class FocusUI {
  private root: HTMLDivElement;
  private button: HTMLButtonElement;
  private label: HTMLSpanElement;
  private vitals: HTMLDivElement;
  private sanity: HTMLSpanElement;
  private caffeine: HTMLSpanElement;
  private mode: PanelMode = 'full';
  private shownMode: 'full' | 'transparent' = 'full';
  private options: HTMLButtonElement;
  private modeLabel: HTMLSpanElement;
  private menu: HTMLDivElement;
  private menuOpen = false;
  private lastRender = '';
  private visible = false;
  private observer: MutationObserver;
  private objectivePeek: HTMLDivElement;
  private encounterCue: HTMLDivElement;
  private encounterCueUntil = 0;
  private objectiveText = '';
  private readonly touchHUD = window.matchMedia('(pointer: coarse)').matches;
  private announcedObjective = '';
  private hintUntil=0;
  private briefHint='';
  private objectiveNoticeUntil = 0;
  private holdTimer: number | null = null;
  private holdPointer: number | null = null;
  private pointerPeek = false;
  private keyboardPeek = false;
  private ignorePointerClick = false;

  constructor() {
    if (this.touchHUD) this.mode = 'hidden';
    try {
      const saved = gameStorage.getItem(STORAGE_KEY);
      if (saved !== null) this.mode = saved === '1' || saved === 'true' ? 'hidden' : 'full';
      const storedMode = gameStorage.getItem(MODE_STORAGE_KEY);
      if (storedMode) {
        const stored = JSON.parse(storedMode);
        if (stored.mode === 'full' || stored.mode === 'transparent' || stored.mode === 'hidden') this.mode = stored.mode;
        if (stored.shownMode === 'full' || stored.shownMode === 'transparent') this.shownMode = stored.shownMode;
      }
      if (this.mode !== 'hidden') this.shownMode = this.mode;
    } catch { /* The toggle also works when storage is unavailable. */ }
    this.injectStyles();
    this.root = document.createElement('div');
    this.root.id = 'lt-focus-ui';
    this.root.hidden = true;
    this.root.innerHTML = `
      <div id="lt-focus-vitals" class="lt-focus-vitals" hidden>
        <span><span aria-hidden="true">🧠</span> <b id="lt-focus-sanity">100%</b></span>
        <span><span aria-hidden="true">☕</span> <b id="lt-focus-caffeine">100%</b></span>
      </div>
      <button id="lt-focus-toggle" type="button" aria-label="Sembunyikan panel" aria-pressed="false">
        <span aria-hidden="true">◫</span><span id="lt-focus-label">Sembunyikan panel</span><span id="lt-focus-mobile-label" aria-hidden="true">Panel</span><kbd>H</kbd>
      </button>
      <button id="lt-panel-options" type="button" data-panel-options aria-label="Tampilan panel: Lengkap" aria-haspopup="menu" aria-controls="lt-panel-menu" aria-expanded="false"><span aria-hidden="true">◐</span><span id="lt-panel-mode-label">Lengkap</span></button>
      <div id="lt-panel-menu" role="menu" aria-label="Tampilan panel" hidden>
        <span class="lt-panel-menu-title">Tampilan panel</span>
        <button type="button" role="menuitemradio" data-panel-mode="full" aria-checked="true"><b>Lengkap</b><small>Semua petunjuk dan status</small></button>
        <button type="button" role="menuitemradio" data-panel-mode="transparent" data-panel-transparent aria-checked="false"><b>Transparan</b><small>Petunjuk samar, tombol tetap jelas</small></button>
        <button type="button" role="menuitemradio" data-panel-mode="hidden" aria-checked="false"><b>Ringkas</b><small>Tahan Panel atau K untuk intip tujuan</small></button>
        <button type="button" role="menuitem" data-panel-hotel-notes data-hotel-shortcut="notes">Tas / Catatan</button>
        <button type="button" role="menuitem" data-hotel-shortcut="map">Peta perjalanan</button>
        <button type="button" role="menuitem" data-hotel-shortcut="postcard">Kartu pos</button>
        <button type="button" role="menuitem" data-hotel-shortcut="home">Simpan / menu</button>
      </div>
      <div id="lt-focus-status">
        <div id="lt-focus-objective-peek" role="status" aria-live="polite" hidden></div>
        <div id="lt-encounter-cue" role="status" aria-live="polite" aria-atomic="true" translate="no"></div>
      </div>
    `;
    this.button = this.root.querySelector<HTMLButtonElement>('#lt-focus-toggle')!;
    this.options = this.root.querySelector<HTMLButtonElement>('#lt-panel-options')!;
    this.modeLabel = this.root.querySelector<HTMLSpanElement>('#lt-panel-mode-label')!;
    this.menu = this.root.querySelector<HTMLDivElement>('#lt-panel-menu')!;
    this.objectivePeek = this.root.querySelector<HTMLDivElement>('#lt-focus-objective-peek')!;
    this.encounterCue = this.root.querySelector<HTMLDivElement>('#lt-encounter-cue')!;
    this.label = this.root.querySelector<HTMLSpanElement>('#lt-focus-label')!;
    this.vitals = this.root.querySelector<HTMLDivElement>('#lt-focus-vitals')!;
    this.sanity = this.root.querySelector<HTMLSpanElement>('#lt-focus-sanity')!;
    this.caffeine = this.root.querySelector<HTMLSpanElement>('#lt-focus-caffeine')!;
    (document.getElementById('ui-root') || document.body).appendChild(this.root);
    for (const event of ['pointerdown', 'pointerup', 'mousedown', 'touchstart']) {
      this.root.addEventListener(event, (event) => event.stopPropagation(), { passive: true });
    }
    this.button.addEventListener('click', (event) => {
      event.stopPropagation();
      if (this.ignorePointerClick && event.detail !== 0) {
        this.ignorePointerClick = false;
        return;
      }
      if (this.visible && !this.hasDialog()) this.toggle();
    });
    this.button.addEventListener('pointerdown', event => {
      if (event.button !== 0 || this.holdPointer !== null) return;
      this.ignorePointerClick = false;
      if (this.mode !== 'hidden' || !this.visible || this.hasDialog()) return;
      this.holdPointer = event.pointerId;
      try { this.button.setPointerCapture(event.pointerId); } catch { /* The pointer can end before capture. */ }
      this.holdTimer = window.setTimeout(() => {
        this.holdTimer = null;
        if (this.holdPointer !== event.pointerId || !this.canPeek()) return;
        this.pointerPeek = true;
        this.menuOpen = false;
        this.sync();
      }, 320);
    });
    this.button.addEventListener('pointerup', event => this.endPointerPeek(event.pointerId));
    this.button.addEventListener('pointercancel', event => this.endPointerPeek(event.pointerId, true));
    this.button.addEventListener('lostpointercapture', event => this.endPointerPeek(event.pointerId, true));
    this.button.addEventListener('contextmenu', event => {
      if (this.holdPointer !== null || this.pointerPeek) event.preventDefault();
    });
    this.options.addEventListener('click', event => {
      event.stopPropagation();
      if (!this.visible || this.hasDialog()) return;
      this.cancelPeek();
      this.menuOpen = !this.menuOpen;
      this.sync();
      if (this.menuOpen && event.detail === 0) {
        this.menu.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus();
      }
    });
    this.menu.addEventListener('click', event => {
      if (!this.visible || this.hasDialog()) return;
      const shortcut = (event.target as Element).closest<HTMLButtonElement>('button[data-hotel-shortcut]');
      if (shortcut) {
        event.stopPropagation();
        this.menuOpen = false;
        this.sync();
        this.options.focus({ preventScroll: true });
        document.querySelector<HTMLButtonElement>(`#lt27-hotel-hud [data-hotel-${shortcut.dataset.hotelShortcut}]`)?.click();
        return;
      }
      const button = (event.target as Element).closest<HTMLButtonElement>('button[data-panel-mode]');
      if (!button) return;
      event.stopPropagation();
      this.setMode(button.dataset.panelMode as PanelMode);
      this.options.focus({ preventScroll: true });
    });
    document.addEventListener('pointerdown', event => {
      if (this.menuOpen && !this.root.contains(event.target as Node)) {
        this.menuOpen = false;
        this.sync();
      }
    });
    this.root.addEventListener('keydown', (event) => {
      const menuKey = ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key);
      if (menuKey && (event.target === this.options || this.menu.contains(event.target as Node))) {
        event.stopPropagation();
        event.preventDefault();
        if (!this.menuOpen) {
          this.menuOpen = true;
          this.sync();
        }
        const items = [...this.menu.querySelectorAll('button')].filter(item => item.getClientRects().length);
        if (!items.length) return;
        const index = items.indexOf(document.activeElement as HTMLButtonElement);
        const last = items.length - 1;
        let next = event.key === 'ArrowUp' ? (index <= 0 ? last : index - 1) : (index + 1) % items.length;
        if (event.key === 'Home') next = 0;
        if (event.key === 'End') next = last;
        items[next].focus();
        return;
      }
      if (event.code === 'Enter' || event.code === 'Space' || event.key === 'Enter' || event.key === ' ') {
        event.stopPropagation();
        if (event.repeat) event.preventDefault();
      }
    });
    window.addEventListener('keydown', (event) => {
      if (this.menuOpen && event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        this.menuOpen = false;
        this.sync();
        this.options.focus({ preventScroll: true });
        return;
      }
      if (event.repeat || event.isComposing || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
      const peekKey = event.code === 'KeyK' || event.key.toLowerCase() === 'k';
      const toggleKey = event.code === 'KeyH' || event.key.toLowerCase() === 'h';
      if (!peekKey && !toggleKey) return;
      const target = event.target instanceof HTMLElement ? event.target : document.activeElement;
      if (target instanceof HTMLElement && (target.isContentEditable
        || target.closest('input, textarea, select, [role="textbox"]'))) return;
      if (!this.visible || this.hasDialog()) return;
      if (peekKey) {
        if (!this.canPeek()) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        this.keyboardPeek = true;
        this.menuOpen = false;
        this.sync();
        return;
      }
      event.preventDefault();
      this.toggle();
    }, true);
    window.addEventListener('keyup', event => {
      if ((event.code === 'KeyK' || event.key.toLowerCase() === 'k') && this.keyboardPeek) {
        event.preventDefault();
        this.keyboardPeek = false;
        this.sync();
      }
    }, true);
    window.addEventListener('blur', () => { this.cancelPeek(); this.sync(); });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { this.cancelPeek(); this.sync(); }
    });
    // Observe modal containers directly, avoiding the HUD's per-frame text updates.
    this.observer = new MutationObserver(() => this.sync());
    this.observer.observe(document.body, { childList: true });
    const uiRoot = document.getElementById('ui-root');
    if (uiRoot) this.observer.observe(uiRoot, { childList: true });
    document.querySelectorAll('.lt-modal-layer').forEach((layer) => {
      this.observer.observe(layer, { childList: true });
    });
    this.sync();
  }

  update(state: FocusUIState): void {
    this.visible = state.visible;
    const percent = (value: number) => `${Math.round(Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0)))}%`;
    const sanity = percent(state.sanity), caffeine = percent(state.caffeine);
    if (this.sanity.textContent !== sanity) this.sanity.textContent = sanity;
    if (this.caffeine.textContent !== caffeine) this.caffeine.textContent = caffeine;
    const vitalsLabel = `Kewarasan ${sanity}, kafein ${caffeine}`;
    if (this.vitals.getAttribute('aria-label') !== vitalsLabel) this.vitals.setAttribute('aria-label', vitalsLabel);
    this.vitals.classList.toggle('is-danger', Boolean(state.danger) || state.sanity < 25 || state.caffeine < 15);
    this.sync();
  }

  get compactTouch():boolean{return this.touchHUD&&this.mode==='hidden';}

  showBriefHint(text:string):void{this.briefHint=text;this.hintUntil=performance.now()+5000;this.sync();}

  // An encounter unfolds while the player may still be reading a story notice.
  showEncounterCue(message: string): void {
    this.encounterCueUntil = performance.now() + 3200;
    this.encounterCue.textContent = message;
  }

  repeatObjective():void{this.announcedObjective='';}

  updateObjective(text: string): void {
    this.objectiveText = text.replace(/\s+/g, ' ').trim().slice(0, 300);
    if (this.pointerPeek || this.keyboardPeek) this.sync();
  }

  private canPeek(): boolean {
    return this.mode === 'hidden' && this.visible && !this.hasDialog();
  }

  private endPointerPeek(pointerId: number, cancelled = false): void {
    if (this.holdPointer !== pointerId) return;
    this.ignorePointerClick = this.pointerPeek || cancelled;
    if (this.holdTimer !== null) window.clearTimeout(this.holdTimer);
    this.holdTimer = null;
    this.holdPointer = null;
    this.pointerPeek = false;
    this.sync();
  }

  private cancelPeek(): void {
    if (this.holdPointer !== null) this.ignorePointerClick = true;
    if (this.holdTimer !== null) window.clearTimeout(this.holdTimer);
    this.holdTimer = null;
    this.holdPointer = null;
    this.pointerPeek = false;
    this.keyboardPeek = false;
  }

  private currentObjective(): string {
    if (this.objectiveText) return this.objectiveText;
    const panels = '#lt27-hotel-hud,#lt26-baggage-hud,#lt23-terminal-objective,#lt22-bus-objective,#lt25-aula-hud,#lt23-print-hud,#lt20-objective';
    for (const panel of document.querySelectorAll<HTMLElement>(panels)) {
      if (panel.hidden || !panel.getClientRects().length || getComputedStyle(panel).display === 'none') continue;
      const text = panel.querySelector('strong,p')?.textContent?.replace(/\s+/g, ' ').trim();
      if (text) return text;
    }
    return 'Dekati benda bertanda untuk melanjutkan perjalanan.';
  }

  private toggle(): void {
    this.setMode(this.mode === 'hidden' ? this.shownMode : 'hidden');
  }

  private setMode(mode: PanelMode): void {
    this.cancelPeek();
    this.objectiveNoticeUntil = 0;
    this.mode = mode;
    if (mode !== 'hidden') this.shownMode = mode;
    this.menuOpen = false;
    try {
      gameStorage.setItem(STORAGE_KEY, mode === 'hidden' ? '1' : '0');
      gameStorage.setItem(MODE_STORAGE_KEY, JSON.stringify({ mode, shownMode: this.shownMode }));
    } catch { /* Optional persistence. */ }
    this.sync();
  }

  private hasDialog(): boolean {
    if (document.body.classList.contains('is-security-console')) return true;
    const selector = '[role="dialog"], [aria-modal="true"], dialog[open], .lt-modal-layer > *, #lt-security-modal, #lt-settings-modal, #lt-laptop-modal, #lt-boss-modal, #lt-photo-lightbox, .lt-dossier-overlay';
    return [...document.querySelectorAll<HTMLElement>(selector)].some((element) => {
      if (element.hidden || !element.getClientRects().length) return false;
      const style = getComputedStyle(element);
      return style.display !== 'none' && style.visibility !== 'hidden';
    });
  }

  private sync(): void {
    const focused = this.mode === 'hidden';
    document.body.classList.toggle('is-focus-mode', this.visible && focused);
    document.body.classList.toggle('is-panel-transparent', this.visible && this.mode === 'transparent');
    const unavailable = !this.visible || this.hasDialog();
    if (unavailable) { this.menuOpen = false; this.cancelPeek(); }
    if (this.encounterCue.textContent && (unavailable || document.hidden || performance.now() >= this.encounterCueUntil)) {
      this.encounterCue.textContent = '';
    }
    if (!unavailable && this.objectiveText !== this.announcedObjective) {
      this.announcedObjective = this.objectiveText;
      this.objectiveNoticeUntil = this.touchHUD && focused && this.objectiveText ? performance.now() + 4000 : 0;
    }
    const held = this.pointerPeek || this.keyboardPeek;
    const brief=this.compactTouch&&performance.now()<this.hintUntil&&!held;
    const peeking = focused && !unavailable && !this.menuOpen && (held || brief || performance.now() < this.objectiveNoticeUntil);
    const objective = peeking ? (brief?this.briefHint:this.currentObjective()) : '';
    // The game calls update each frame. Rewrite the toolbar only when its visible state changes.
    const render = `${this.mode}|${unavailable}|${this.menuOpen}|${held}|${objective}`;
    if (render === this.lastRender) return;
    this.lastRender = render;
    this.root.hidden = unavailable;
    this.root.classList.toggle('is-focused', focused);
    this.root.classList.toggle('is-panel-menu-open', this.menuOpen);
    this.root.dataset.panelMode = this.mode;
    this.vitals.hidden = !focused;
    const text = focused ? 'Tampilkan panel' : 'Sembunyikan panel';
    if (this.label.textContent !== text) this.label.textContent = text;
    this.button.setAttribute('aria-label', text);
    this.button.setAttribute('aria-pressed', String(focused));
    this.button.title = focused ? 'Ketuk untuk tampilkan panel [H] · Tahan untuk intip tujuan [K]' : `${text} misi dan HUD [H]`;
    this.button.setAttribute('aria-description', focused ? 'Tahan tombol ini atau tombol K untuk membaca tujuan sementara.' : 'Tekan H untuk menyembunyikan panel.');
    this.objectivePeek.hidden = !peeking;
    this.objectivePeek.classList.toggle('is-held', held);
    if (peeking) {
      if (this.objectivePeek.textContent !== objective) this.objectivePeek.textContent = objective;
      this.objectivePeek.title = objective;
    }
    if (this.modeLabel.textContent !== MODE_LABEL[this.mode]) this.modeLabel.textContent = MODE_LABEL[this.mode];
    this.options.setAttribute('aria-label', `Tampilan panel: ${MODE_LABEL[this.mode]}`);
    this.options.setAttribute('aria-expanded', String(this.menuOpen));
    this.options.title = 'Pilih tampilan panel: Lengkap, Transparan, atau Ringkas';
    this.menu.hidden = !this.menuOpen;
    this.menu.querySelectorAll<HTMLButtonElement>('[data-panel-mode]').forEach(button => {
      button.setAttribute('aria-checked', String(button.dataset.panelMode === this.mode));
    });
  }

  private injectStyles(): void {
    if (document.getElementById('lt-focus-styles')) return;
    const style = document.createElement('style');
    style.id = 'lt-focus-styles';
    style.textContent = `
      #lt-focus-ui{position:fixed;top:calc(env(safe-area-inset-top,0px) + 7px);left:50%;transform:translateX(-50%);z-index:36;display:flex;align-items:center;gap:7px;max-width:calc(100vw - max(12px,env(safe-area-inset-left,0px)) - max(12px,env(safe-area-inset-right,0px)));pointer-events:none;font-family:'JetBrains Mono','Courier New',monospace}
      body:not(.is-hotel27) #lt-panel-menu [data-hotel-shortcut],
      body:not(:has(#lt27-hotel-hud [data-hotel-postcard])) #lt-panel-menu [data-hotel-shortcut="postcard"]{display:none}
      #lt-focus-ui[hidden],#lt-focus-vitals[hidden],#lt-panel-menu[hidden],#lt-focus-objective-peek[hidden]{display:none!important}
      #lt-focus-status{position:absolute;left:50%;top:calc(100% + 6px);transform:translateX(-50%);width:min(560px,calc(100vw - 24px));display:grid;justify-items:center;gap:6px;pointer-events:none}
      #lt-focus-objective-peek{width:100%;box-sizing:border-box;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;border:1px solid #8fa28a;border-radius:5px;padding:7px 10px;background:#102a25d9;color:#e7dfbc;font:11px/1.4 monospace;text-shadow:0 1px 2px #000}
      body.lt-comfort-large-text #lt-focus-objective-peek{font-size:13px}
      #lt-focus-objective-peek.is-held{white-space:normal;overflow-wrap:anywhere}
      #lt-encounter-cue:not(:empty){box-sizing:border-box;max-width:100%;padding:6px 10px;border:1px solid #8fa28a;border-radius:5px;background:#102a25f5;color:#f3e8c6;font:700 12px/1.4 monospace;text-align:center;overflow-wrap:anywhere}
      body.lt-comfort-large-text #lt-encounter-cue:not(:empty){font-size:16px}
      #lt-focus-toggle,#lt-panel-options{display:inline-flex;align-items:center;justify-content:center;gap:6px;flex-shrink:0;min-height:36px;max-width:100%;padding:7px 10px;background:rgba(15,35,33,.96);border:1px solid #8ba18b;border-radius:6px;color:#e1e4cd;font:700 10px 'JetBrains Mono','Courier New',monospace;line-height:1.25;white-space:nowrap;cursor:pointer;pointer-events:auto;touch-action:manipulation;box-shadow:0 3px 12px #0006}
      #lt-focus-toggle>span:first-child{font-size:17px;color:#b9c9a9;line-height:1}
      #lt-focus-toggle{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
      #lt-focus-toggle kbd{padding:1px 4px;border:1px solid #657d69;border-radius:3px;color:#afc2a5;font:9px monospace}
      #lt-focus-mobile-label{display:none}
      #lt-focus-toggle:hover,#lt-panel-options:hover{background:#2b4437;border-color:#c2cfab}
      #lt-focus-toggle:focus-visible,#lt-panel-options:focus-visible,#lt-panel-menu button:focus-visible{outline:2px solid #ead7a0;outline-offset:3px}
      #lt-panel-options{gap:4px;padding:7px 8px;font-size:9px}
      #lt-panel-options>span:first-child{font-size:15px;line-height:1}
      #lt-focus-ui.is-panel-menu-open{z-index:80}
      #lt-panel-menu{position:absolute;z-index:1;top:calc(100% + 7px);left:50%;transform:translateX(-50%);width:min(270px,calc(100vw - 24px));max-height:calc(100dvh - 64px);overflow:auto;box-sizing:border-box;padding:7px;border:1px solid #8fa28a;border-radius:7px;background:#102a25fa;box-shadow:0 8px 24px #0009;color:#e1e4cd;pointer-events:auto;font:11px/1.4 monospace}
      .lt-panel-menu-title{display:block;padding:5px 7px;color:#aabf9f;font-size:10px}
      #lt-panel-menu button{display:block;width:100%;padding:8px 24px 8px 8px;border:1px solid transparent;border-radius:4px;background:transparent;color:#e4e8cf;cursor:pointer;text-align:left;position:relative;min-height:48px;font:11px/1.4 monospace;touch-action:manipulation}
      #lt-panel-menu button small{display:block;color:#bacbb3;font:9px/1.4 monospace}
      #lt-panel-menu button[aria-checked=true]{background:#31523f;border-color:#91aa7e}
      #lt-panel-menu button[aria-checked=true]:after{content:'✓';position:absolute;right:9px;top:12px;color:#e9e5b8}
      .lt-focus-vitals{display:flex;align-items:center;gap:9px;min-height:34px;padding:7px 9px;border:1px solid #58766a;border-radius:6px;background:rgba(10,29,28,.91);color:#cad9c1;font-size:10px;line-height:1.25;white-space:nowrap;pointer-events:none}
      .lt-focus-vitals>span{display:inline-flex;align-items:center;gap:3px}.lt-focus-vitals b{font-weight:700;font-variant-numeric:tabular-nums;min-width:26px}.lt-focus-vitals.is-danger{border-color:#c08169;background:rgba(66,34,28,.95);color:#efd2ae}
      body.is-focus-mode .lt-hud-top,body.is-focus-mode #lt-crew-toggle,body.is-focus-mode #lt-crisis-toggle,body.is-focus-mode #lt-investigation-toggle,body.is-focus-mode #lt-nightwatch-toggle,body.is-focus-mode #lt-room-map-toggle,body.is-focus-mode .lt-wa-popup,body.is-focus-mode .lt-ach-toast,body.is-focus-mode #lt-sidak-banner{display:none!important}
      body.is-focus-mode #lt-touch-controls{margin-top:auto!important}
      body.is-focus-mode .lt-toast-banner{max-width:min(360px,calc(100vw - 26px))}
      body.is-focus-mode #lt-stealth21{background:transparent!important;border-color:transparent!important;box-shadow:none!important;padding:0!important;pointer-events:none!important}
      body.is-focus-mode #lt-stealth21 :is(.stealth21-line,.stealth21-meter,[data-stealth-phase]){display:none!important}
      body.is-focus-mode #lt-stealth21 button{pointer-events:auto}
      body.is-panel-transparent :is(.lt-led-board,.lt-bars-box,.lt-sensor-box,.lt-minimap-card,.lt-checklist-card,.lt-tutorial-chip,#lt-stealth21){background:rgba(12,32,27,.16)!important;border-color:rgba(164,189,148,.25)!important;box-shadow:none!important}
      body.is-panel-transparent .lt-tutorial-chip :is(p,span){color:rgba(216,227,196,.68)!important;text-shadow:0 1px 2px #000}
      body.is-panel-transparent .lt-tutorial-chip button{background:rgba(25,55,39,.86);color:#edf0d8}
      body.is-panel-transparent #lt-stealth21 :is(.stealth21-line,[data-stealth-phase]){color:rgba(216,227,196,.68)!important;text-shadow:0 1px 2px #000}
      body.is-panel-transparent #lt-stealth21 button{background:rgba(25,55,39,.86);color:#edf0d8}
      body.is-security-console #lt-focus-ui{display:none!important}
      @media(pointer:coarse){
        body.is-hotel27.is-focus-mode #lt27-hotel-hud{display:none!important}
        #lt-focus-toggle,#lt-panel-options{min-height:44px;padding:8px 10px}
        #lt-focus-toggle kbd{display:none}
      }
      @media(pointer:coarse),(max-width:640px){#lt-focus-ui{gap:5px}#lt-focus-label,#lt-focus-toggle>span:first-child{display:none!important}#lt-focus-mobile-label{display:inline}#lt-focus-toggle{min-width:44px;padding:7px 6px}#lt-panel-options{padding:7px 6px;font-size:9px}.lt-focus-vitals{gap:5px;padding:7px 6px;font-size:9px}}
      @media(max-width:360px){#lt-focus-ui{gap:5px}.lt-focus-vitals{gap:6px;padding:7px;font-size:9px}#lt-focus-toggle{font-size:9px;padding:7px 8px}}
      @media(max-height:500px) and (orientation:landscape){#lt-focus-ui{top:calc(env(safe-area-inset-top,0px) + 5px)}#lt-focus-toggle{min-height:32px;padding:5px 9px}.lt-focus-vitals{min-height:30px;padding:5px 8px}}
      @media(pointer:coarse) and (orientation:landscape){#lt-focus-toggle{min-height:44px}}
    `;
    document.head.appendChild(style);
  }
}
