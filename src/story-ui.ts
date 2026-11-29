import type { CrewId } from './crew';
import { getStoryConversation, type StoryState, type StoryContext, type StoryChoiceId, type StoryConversation } from './story';

export interface StoryUICallbacks {
  onRead?(source: string, text: string): void;
  onChoice(id: CrewId, choice: StoryChoiceId): void;
  onAssist(id: CrewId): void;
  onCrewTask(id: CrewId): void;
  onModalChange(open: boolean): void;
}
const escape = (text: string) => text.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!));

/** Physical conversations only. Journal consumers receive the read-only summary. */
export class StoryUI {
  private overlay: HTMLElement | null = null;
  private id: CrewId | null = null;
  private state: StoryState | null = null;
  private context: StoryContext | null = null;
  private signature = '';
  private previousFocus: HTMLElement | null = null;
  private inFlight = false;

  constructor(private callbacks: StoryUICallbacks) {
    this.injectStyles();
    document.addEventListener('keydown', (event) => {
      if (!this.overlay) return;
      if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); this.close(); return; }
      if (event.key === 'Tab') { this.trapFocus(event); return; }
      const typing = event.target instanceof Element && event.target.closest('input,textarea,select,[contenteditable="true"]');
      if (typing || event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return;
      if (event.repeat) {
        if (event.key === 'Enter' || event.key === ' ' || event.code === 'Space') event.preventDefault();
        event.stopImmediatePropagation(); return;
      }
      if (event.key === '1' || event.key === '2') {
        event.preventDefault(); event.stopImmediatePropagation();
        const button = this.overlay.querySelectorAll<HTMLButtonElement>('[data-story-choice]')[Number(event.key) - 1];
        button?.click();
      }
    }, true);
  }

  isOpen(): boolean { return this.overlay !== null; }
  openConversation(id: CrewId, state: StoryState, context: StoryContext): void {
    if (this.overlay) { if (id === this.id) this.update(state, context); return; }
    if (document.querySelector('[role="dialog"],.lt-laptop-overlay,.lt-boss-overlay,.lt-dossier-overlay')) return;
    const model = getStoryConversation(state, id, context); if (!model) return;
    this.id = id; this.state = state; this.context = context;
    this.previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overlay = document.createElement('div'); overlay.id = 'lt-story-modal'; overlay.className = 'lt-story-overlay interactive-ui';
    overlay.innerHTML = `<section class="lt-story-panel" role="dialog" aria-modal="true" aria-labelledby="lt-story-title"><header><div><span class="lt-story-kicker">CATATAN SHIFT · PERCAKAPAN LANGSUNG</span><h2 id="lt-story-title"></h2><p id="lt-story-role"></p></div><button type="button" id="lt-story-close" aria-label="Tutup percakapan">Kembali <small>Esc</small></button></header><div class="lt-story-content"></div><footer>Cerita dan bantuan ini opsional.<span>Revisi laptop dan pemeriksaan lantai tetap tujuan utama.</span></footer></section>`;
    this.overlay = overlay; this.signature = '';
    (document.getElementById('ui-root') || document.body).appendChild(overlay);
    overlay.querySelector('#lt-story-close')!.addEventListener('click', () => this.close());
    overlay.addEventListener('pointerdown', (event) => event.stopPropagation());
    this.render(model);
    this.callbacks.onModalChange(true);
    (overlay.querySelector('#lt-story-close') as HTMLButtonElement).focus({ preventScroll: true });
  }

  update(state: StoryState, context: StoryContext): void {
    this.state = state; this.context = context;
    if (!this.overlay || !this.id) return;
    const model = getStoryConversation(state, this.id, context);
    if (model) this.render(model);
  }
  private render(model: StoryConversation): void {
    if (!this.overlay) return;
    const signature = JSON.stringify(model);
    if (signature === this.signature) return;
    this.signature = signature;
    this.callbacks.onRead?.(model.name, model.paragraphs.join('\n\n'));
    const content = this.overlay.querySelector('.lt-story-content') as HTMLElement;
    const scrollTop = content.scrollTop;
    const focused = document.activeElement instanceof HTMLElement ? document.activeElement.dataset.storyChoice : undefined;
    this.overlay.querySelector('#lt-story-title')!.textContent = model.name;
    this.overlay.querySelector('#lt-story-role')!.textContent = model.role;
    content.innerHTML = `
      <p class="lt-story-chapter">BAB ${model.chapter.index + 1} / 4 · ${escape(model.chapter.title)}</p>
      <div class="lt-story-words">${model.paragraphs.map((paragraph) => `<p>“${escape(paragraph)}”</p>`).join('')}</div>
      ${model.lockedReason ? `<p class="lt-story-locked">${escape(model.lockedReason)}</p>` : ''}
      ${model.chosenLabel ? `<div class="lt-story-committed" role="status"><span>KEPUTUSAN TERSIMPAN</span><strong>${escape(model.chosenLabel)}</strong><small>Keputusan dan pemulihannya berlaku sekali dalam shift ini, termasuk setelah memuat checkpoint.</small></div>` : ''}
      ${model.choices.length ? `<section class="lt-story-choices" aria-label="Pilih tanggapan"><p>Pilih satu tanggapan. Keputusan langsung dicatat.</p>${model.choices.map((choice, index) => `<button type="button" data-story-choice="${choice.id}"><span><kbd>${index + 1}</kbd><strong>${escape(choice.label)}</strong></span><small>${escape(choice.detail)}</small><em>${escape(choice.effectLabel)}</em></button>`).join('')}</section>` : ''}
      <section class="lt-story-assist" aria-labelledby="lt-story-assist-title"><div><span>BANTUAN SAAT TERDESAK · SEKALI / SHIFT</span><h3 id="lt-story-assist-title">${escape(model.assist.label)}</h3><p>${escape(model.assist.detail)}</p><p id="lt-story-assist-reason">${escape(model.assist.reason)}</p></div><button type="button" id="lt-story-assist" ${model.assist.available ? '' : 'disabled'} aria-describedby="lt-story-assist-reason">${model.assist.status === 'used' ? 'Sudah dipakai' : 'Minta bantuan'}</button></section>
      <div class="lt-story-task"><p>Permintaan bantuan kerja dan insentif rekan tetap tersedia melalui percakapan tugas.</p><button type="button" id="lt-story-crew-task">Buka bantuan lembur ${escape(model.name)}</button></div>
      <p id="lt-story-feedback" class="lt-story-feedback" role="status" aria-live="polite"></p>`;
    content.scrollTop = scrollTop;
    content.querySelectorAll<HTMLButtonElement>('[data-story-choice]').forEach((button) => button.addEventListener('click', () => {
      if (this.inFlight || !this.id || !this.state || !this.context) return;
      this.inFlight = true; button.disabled = true;
      try { this.callbacks.onChoice(this.id, button.dataset.storyChoice as StoryChoiceId); }
      finally { this.inFlight = false; }
      if (this.overlay && this.state && this.context) {
        this.update(this.state, this.context);
        if (button.isConnected) button.disabled = false;
      }
    }));
    content.querySelector('#lt-story-assist')!.addEventListener('click', () => {
      if (this.inFlight || !this.id || !this.state || !this.context || !model.assist.available) return;
      this.inFlight = true;
      try { this.callbacks.onAssist(this.id); } finally { this.inFlight = false; }
      if (this.overlay && this.state && this.context) this.update(this.state, this.context);
    });
    content.querySelector('#lt-story-crew-task')!.addEventListener('click', () => {
      if (this.inFlight || !this.id) return;
      const id = this.id; this.close(); this.callbacks.onCrewTask(id);
    });
    if (focused) {
      const next = content.querySelector(`[data-story-choice="${focused}"]`) as HTMLElement | null;
      (next ?? this.overlay.querySelector('#lt-story-close') as HTMLElement).focus({ preventScroll: true });
    }
  }

  private trapFocus(event: KeyboardEvent): void {
    event.stopImmediatePropagation();
    const controls = this.overlay?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
    if (!controls?.length) return;
    const first = controls[0], last = controls[controls.length - 1];
    if (event.shiftKey && (document.activeElement === first || !this.overlay?.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && (document.activeElement === last || !this.overlay?.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
  }
  close(): void {
    if (!this.overlay) return;
    this.overlay.remove(); this.overlay = null; this.id = null; this.signature = ''; this.inFlight = false;
    const focus = this.previousFocus; this.previousFocus = null;
    if (focus?.isConnected) focus.focus({ preventScroll: true });
    this.callbacks.onModalChange(false);
  }
  private injectStyles(): void {
    if (document.getElementById('lt-story-styles')) return;
    const style = document.createElement('style'); style.id = 'lt-story-styles';
    style.textContent = `
      .lt-story-overlay{position:absolute;inset:0;z-index:113;display:grid;place-items:center;padding:max(18px,var(--safe-top,0px)) max(18px,var(--safe-right,0px)) max(18px,var(--safe-bottom,0px)) max(18px,var(--safe-left,0px));pointer-events:auto;background:#07120fe0;color:#d3dec8;backdrop-filter:blur(5px);font-family:'JetBrains Mono',monospace}.lt-story-panel{display:flex;flex-direction:column;width:min(690px,100%);max-height:calc(100dvh - 36px);overflow:hidden;border:1px solid #7d9474;border-radius:8px;background:#182d23;box-shadow:0 20px 100px #000a}.lt-story-panel>header{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:21px 24px;border-bottom:1px solid #4b6548;background:#243b2c;flex-shrink:0}.lt-story-kicker{font-size:8px;color:#a9b998;letter-spacing:.8px}.lt-story-panel h2{margin:7px 0;font:700 27px 'Space Grotesk',sans-serif;color:#e4e3bc}.lt-story-panel header p{font-size:10px;color:#b2c1a0;margin:0}.lt-story-panel button{font-family:inherit;cursor:pointer;touch-action:manipulation}.lt-story-panel button:focus-visible{outline:2px solid #ecdaa5;outline-offset:3px}.lt-story-panel #lt-story-close{min-height:44px;padding:9px 13px;border:1px solid #83996e;border-radius:5px;background:#334d32;color:#d1ddba;font:700 10px monospace;flex-shrink:0}.lt-story-panel #lt-story-close small{display:block;font-size:8px;color:#a2b98e;margin-top:4px}.lt-story-content{overflow:auto;overscroll-behavior:contain;min-height:0;padding:21px 24px}.lt-story-chapter{font-size:8px;letter-spacing:.7px;color:#b7ba8c;margin:0 0 15px}.lt-story-words{border-left:3px solid #9cae7d;padding:1px 0 1px 16px}.lt-story-words p{font-size:12px;line-height:1.95;color:#d2ddc5;margin:6px 0}.lt-story-locked{font-size:10px;line-height:1.9;padding:12px 14px;background:#2e3626;border:1px solid #7b7e53;border-radius:5px;color:#d1c799;margin:17px 0}.lt-story-committed{display:grid;gap:8px;margin:18px 0;padding:14px;border:1px solid #75915f;border-radius:5px;background:#29422c}.lt-story-committed span{font-size:8px;color:#b6c69f;letter-spacing:1px}.lt-story-committed strong{font-size:12px;color:#d9dfb9}.lt-story-committed small{font-size:9px;line-height:1.8;color:#a4b991}.lt-story-choices{display:grid;gap:10px;margin:19px 0}.lt-story-choices>p{font-size:9px;color:#b0bd9a;margin:0 0 2px}.lt-story-choices button{display:grid;gap:9px;min-height:90px;text-align:left;padding:14px;border:1px solid #83986b;border-radius:5px;background:#30482f;color:#d5dfb9}.lt-story-choices button:hover{background:#3c5536;border-color:#bfd19d}.lt-story-choices button>span{display:flex;gap:9px;align-items:baseline}.lt-story-choices strong{font-size:12px}.lt-story-choices kbd{font:9px monospace;border:1px solid #8ca46c;border-radius:3px;padding:2px 4px;color:#bbcb9c}.lt-story-choices small{font-size:10px;line-height:1.8;color:#b9c9a4}.lt-story-choices em{font-size:9px;font-style:normal;color:#e0cf9b}.lt-story-assist{display:flex;align-items:center;gap:15px;margin-top:19px;padding:15px;border:1px solid #746e4d;border-radius:5px;background:#303424}.lt-story-assist>div{flex:1}.lt-story-assist span{font-size:7px;letter-spacing:.7px;color:#b4af82}.lt-story-assist h3{font-size:13px;margin:8px 0;color:#ddd0a0}.lt-story-assist p{font-size:9px;line-height:1.85;color:#b6bb99;margin:6px 0}.lt-story-assist button,.lt-story-task button{min-height:44px;border:1px solid #a5b17b;border-radius:5px;background:#aebb8d;color:#243b29;font:700 10px monospace;padding:10px 13px}.lt-story-assist button:disabled{opacity:.5;cursor:default}.lt-story-task{margin:20px 0 0;padding-top:16px;border-top:1px solid #496043}.lt-story-task p{font-size:9px;line-height:1.8;color:#b1bf9c;margin:0 0 10px}.lt-story-task button{background:#28442c;color:#c3d3a6;border-color:#7e9765}.lt-story-feedback{font-size:10px;line-height:1.8;color:#d9c79b;margin:10px 0 0}.lt-story-panel>footer{display:flex;justify-content:space-between;gap:12px;padding:12px 24px;font-size:8px;line-height:1.7;color:#a3b78e;border-top:1px solid #46613e;flex-shrink:0}.lt-story-panel>footer span{max-width:54%;text-align:right}
      @media(max-width:640px){.lt-story-overlay{padding:10px}.lt-story-panel{max-height:calc(100dvh - 20px)}.lt-story-panel>header{padding:16px}.lt-story-panel h2{font-size:23px}.lt-story-kicker{font-size:7px;letter-spacing:.4px}.lt-story-panel header p{font-size:8px;line-height:1.7}.lt-story-content{padding:17px 16px}.lt-story-words{padding-left:12px}.lt-story-words p{font-size:11px}.lt-story-choices strong{font-size:11px}.lt-story-choices small{font-size:9px}.lt-story-choices button{padding:12px}.lt-story-assist{display:block;padding:13px}.lt-story-assist button{width:100%;margin-top:8px}.lt-story-panel>footer{padding:10px 16px;font-size:7px}.lt-story-chapter{font-size:7px;line-height:1.8}}
      @media(max-height:500px) and (orientation:landscape){.lt-story-overlay{padding:8px 12px}.lt-story-panel{max-height:calc(100dvh - 16px)}.lt-story-panel>header{padding:11px 18px}.lt-story-panel h2{font-size:20px;margin:5px 0}.lt-story-content{padding:15px 18px}.lt-story-panel>footer{padding:9px 18px}}
    `;
    document.head.appendChild(style);
  }
}
