import { gameStorage } from './game-storage';
export const TUTORIAL_STORAGE_KEY = 'lembur_terakhir_tutorial_v14';
export interface TutorialState {
  step: 'laptop' | 'observe' | 'exit' | 'complete';
  dismissed: boolean;
  intercomExplained: boolean;
  completed: boolean;
}
export interface TutorialSnapshot {
  visible: boolean;
  firstShift?: boolean;
  floor: number;
  taskCompleted: boolean;
  nearIntercom?: boolean;
  paused?: boolean;
}
const fresh = (): TutorialState => ({ step: 'laptop', dismissed: false, intercomExplained: false, completed: false });
const copy = (state: TutorialState): TutorialState => ({ ...state });
export function normalizeTutorialState(value: unknown): TutorialState {
  const state = fresh();
  if (!value || typeof value !== 'object') return state;
  const input = value as Partial<TutorialState>;
  if (['laptop', 'observe', 'exit', 'complete'].includes(input.step ?? '')) state.step = input.step!;
  state.completed = input.completed === true || input.step === 'complete';
  state.dismissed = input.dismissed === true; state.intercomExplained = input.intercomExplained === true;
  return state;
}

/** One dismissible first-shift hint, independent of optional mission HUDs. No game action is triggered. */
export class TutorialUI {
  private chip: HTMLElement;
  private state: TutorialState;
  private snapshot: TutorialSnapshot | null = null;
  private initialFloor: number | null = null;
  private manuallyOpened = false;
  private kind: 'guide' | 'intercom' = 'guide';
  private lastKey = '';
  constructor(private callbacks: { onChange?(state: TutorialState): void } = {}) {
    try { this.state = normalizeTutorialState(JSON.parse(gameStorage.getItem(TUTORIAL_STORAGE_KEY) || 'null')); } catch { this.state = fresh(); }
    this.injectStyles();
    this.chip = document.createElement('div'); this.chip.id = 'lt-tutorial-chip'; this.chip.className = 'lt-tutorial-chip interactive-ui'; this.chip.hidden = true;
    this.chip.setAttribute('role', 'region'); this.chip.setAttribute('aria-label', 'Panduan shift pertama');
    this.chip.innerHTML = '<span id="lt-tutorial-step"></span><p id="lt-tutorial-text"></p><button type="button" id="lt-tutorial-next" hidden>Sudah dicek</button><button type="button" id="lt-tutorial-dismiss" aria-label="Sembunyikan panduan">✕</button>';
    (document.getElementById('ui-root') || document.body).appendChild(this.chip);
    this.chip.querySelector('#lt-tutorial-dismiss')!.addEventListener('click', () => this.dismiss());
    this.chip.querySelector('#lt-tutorial-next')!.addEventListener('click', () => {
      if (this.kind !== 'guide' || this.state.step !== 'observe') return;
      this.state.step = 'exit'; this.persist(); this.render();
    });
    this.chip.addEventListener('pointerdown', (event) => event.stopPropagation());
  }
  beginShift(floor: number): void { this.initialFloor = floor; this.manuallyOpened = false; this.lastKey = ''; }
  getState(): TutorialState { return copy(this.state); }
  restore(value: unknown): void { this.state = normalizeTutorialState(value); this.lastKey = ''; this.persist(); this.render(); }
  /** Settings may call this while open; the chip waits until all dialogs have closed. */
  reopen(): void {
    this.manuallyOpened = true; this.state.dismissed = false;
    this.state.step = this.snapshot?.taskCompleted ? 'observe' : 'laptop';
    this.lastKey = ''; this.persist(); this.render();
  }
  dismiss(): void {
    if (this.kind === 'intercom') this.state.intercomExplained = true;
    else { this.state.dismissed = true; this.manuallyOpened = false; }
    this.persist(); this.render();
  }
  update(snapshot: TutorialSnapshot): void {
    this.snapshot = snapshot;
    if (snapshot.visible && this.initialFloor === null) this.initialFloor = snapshot.floor;
    if (!this.state.completed && snapshot.visible && this.initialFloor !== null && snapshot.floor !== this.initialFloor && this.state.step !== 'complete') {
      this.state.step = 'complete'; this.state.completed = true; this.manuallyOpened = false; this.persist();
    } else if (snapshot.taskCompleted && this.state.step === 'laptop') { this.state.step = 'observe'; this.persist(); }
    this.render();
  }
  private persist(): void {
    try { gameStorage.setItem(TUTORIAL_STORAGE_KEY, JSON.stringify(this.state)); } catch { /* Private browsing can deny local storage. */ }
    this.callbacks.onChange?.(copy(this.state));
  }
  private render(): void {
    const snapshot = this.snapshot;
    const obstructed = document.body.classList.contains('is-focus-mode') || Boolean(document.querySelector('[role="dialog"][aria-modal="true"],.lt-dossier-overlay,.lt-laptop-overlay,.lt-boss-overlay,.lt-toast-banner.is-visible'));
    const eligible = Boolean(snapshot && (snapshot.firstShift !== false || this.manuallyOpened));
    const optional = eligible && snapshot?.nearIntercom && !this.state.intercomExplained;
    this.kind = optional ? 'intercom' : 'guide';
    const show = Boolean(snapshot?.visible && !snapshot.paused && !obstructed && eligible && (optional || (!this.state.dismissed && this.state.step !== 'complete' && (!this.state.completed || this.manuallyOpened))));
    const key = `${show}|${this.kind}|${this.state.step}|${this.state.dismissed}`;
    if (key === this.lastKey) return;
    this.lastKey = key; this.chip.hidden = !show;
    if (!show) return;
    const step = this.chip.querySelector('#lt-tutorial-step')!;
    const text = this.chip.querySelector('#lt-tutorial-text')!;
    const next = this.chip.querySelector('#lt-tutorial-next') as HTMLButtonElement;
    next.hidden = optional || this.state.step !== 'observe';
    step.textContent = optional ? 'OPSIONAL' : this.state.step === 'laptop' ? '1 / 3' : this.state.step === 'observe' ? '2 / 3' : '3 / 3';
    text.textContent = optional ? 'Interkom opsional: evakuasi + blackout. Revisi tetap tujuan utama.'
      : this.state.step === 'laptop' ? 'Laptop kantor utama → E / Interaksi → selesaikan revisi.'
      : this.state.step === 'observe' ? 'Bandingkan ruangan dengan lantai normal. Cari kejanggalan.'
      : 'Aman → revisi laptop lalu Lift. Ada anomali → langsung Darurat.';
  }
  private injectStyles(): void {
    if (document.getElementById('lt-tutorial-styles')) return;
    const style = document.createElement('style'); style.id = 'lt-tutorial-styles';
    style.textContent = `
      .lt-tutorial-chip[hidden],body.is-focus-mode .lt-tutorial-chip{display:none!important}.lt-tutorial-chip{position:absolute;left:50%;bottom:218px;transform:translateX(-50%);z-index:26;width:min(560px,calc(100vw - 24px));display:flex;align-items:center;gap:10px;padding:9px 11px;background:#172b23f5;border:1px solid #92a17b;border-radius:6px;color:#cdd9b8;font-family:'JetBrains Mono','Courier New',monospace;box-shadow:0 5px 20px #0005;pointer-events:auto}.lt-tutorial-chip>span{font-size:8px;font-weight:700;color:#d8c994;white-space:nowrap;flex-shrink:0}.lt-tutorial-chip>p{font-size:9px;line-height:1.7;margin:0;flex:1;min-width:0}.lt-tutorial-chip button{min-width:29px;min-height:30px;border:1px solid #6f865b;border-radius:4px;background:#2b442e;color:#d3dfb9;font:700 8px 'JetBrains Mono','Courier New',monospace;cursor:pointer;padding:5px 7px;flex-shrink:0}.lt-tutorial-chip #lt-tutorial-next[hidden]{display:none}.lt-tutorial-chip button:focus-visible{outline:2px solid #e4d79d;outline-offset:2px}
      @media(max-width:640px){.lt-tutorial-chip{bottom:calc(211px + var(--safe-bottom,0px));gap:7px;padding:8px;width:calc(100vw - 20px)}.lt-tutorial-chip>p{font-size:8px;line-height:1.65}.lt-tutorial-chip>span{font-size:7px}.lt-tutorial-chip #lt-tutorial-next{font-size:7px;max-width:58px;padding:5px;line-height:1.6}.lt-tutorial-chip button{min-width:28px;min-height:30px}}
      @media(max-height:500px) and (orientation:landscape){.lt-tutorial-chip{bottom:112px;width:min(500px,calc(100vw - 230px));padding:6px 8px;gap:7px}.lt-tutorial-chip>p{font-size:8px}.lt-tutorial-chip button{min-height:27px}}
    `;
    document.head.appendChild(style);
  }
}
