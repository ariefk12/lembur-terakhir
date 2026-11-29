import type { JournalEntry, JournalSnapshot, JournalTab } from './journal';

export type JournalNavigationTarget = 'team' | 'operations' | 'case' | 'evacuation' | 'map';
export interface JournalUICallbacks {
  onModalChange(open: boolean): void;
  onGhostNotebook?():void;
  onMessages?():void;
  canViewFair?():boolean;
  onFairNotes?():void;
  canViewKite?():boolean;
  onKiteSketch?():void;
  onNavigate?(target: JournalNavigationTarget): void;
}
const TABS: Array<{ id: JournalTab; label: string }> = [{ id: 'summary', label: 'Ringkasan' }, { id: 'notes', label: 'Catatan' }, { id: 'crew', label: 'Rekan' }];
const NAVIGATION: Array<{ id: JournalNavigationTarget; label: string }> = [{ id: 'team', label: 'Tugas rekan' }, { id: 'operations', label: 'Operasional' }, { id: 'case', label: 'Berkas rahasia' }, { id: 'evacuation', label: 'Evakuasi' }, { id: 'map', label: 'Denah ruangan' }];
const esc = (value: string) => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!));

/** One on-demand, read-only journal. Main owns the existing TUGAS/Jurnal button and physical actions. */
export class JournalUI {
  private modal: HTMLElement | null = null;
  private previousFocus: HTMLElement | null = null;
  private snapshot: JournalSnapshot | null = null;
  private visible = false;
  private tab: JournalTab = 'summary';
  private renderedRevision = '';
  private renderedTab: JournalTab | null = null;
  constructor(private callbacks: JournalUICallbacks) {
    this.injectStyles();
    document.addEventListener('keydown', (event) => {
      const typing = event.target instanceof Element && Boolean(event.target.closest('input,textarea,select,[contenteditable="true"],[role="textbox"]'));
      if (this.modal) {
        if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); this.close(); return; }
        if (event.key === 'Tab') { this.trapFocus(event); return; }
        if (!typing && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey && (event.code === 'KeyJ' || event.key.toLowerCase() === 'j')) {
          event.preventDefault(); event.stopImmediatePropagation(); this.close(); return;
        }
        if (event.repeat && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); event.stopImmediatePropagation(); }
        return;
      }
      if (!this.visible || typing || event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.isComposing || this.hasOtherDialog()) return;
      if (event.code === 'KeyJ' || event.key.toLowerCase() === 'j') { event.preventDefault(); event.stopImmediatePropagation(); this.open(); }
    }, true);
  }
  isOpen(): boolean { return this.modal !== null; }
  update(snapshot: JournalSnapshot, visible: boolean): void {
    this.snapshot = snapshot; this.visible = visible;
    if (!visible && this.modal) { this.close(); return; }
    if (this.modal && this.renderedRevision !== snapshot.revision) this.render();
  }
  open(tab: JournalTab = 'summary'): void {
    if (!this.visible || !this.snapshot || (!this.modal && this.hasOtherDialog())) return;
    this.tab = TABS.some((item) => item.id === tab) ? tab : 'summary';
    if (this.modal) { this.render(); return; }
    this.previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const modal = document.createElement('div'); modal.id = 'lt-journal-modal'; modal.className = 'lt-journal-overlay interactive-ui';
    modal.innerHTML = `<section class="lt-journal-panel" role="dialog" aria-modal="true" aria-labelledby="lt-journal-title" aria-describedby="lt-journal-intro"><header><div><span class="lt-journal-kicker">CATATAN SHIFT · BACA SAJA</span><h2 id="lt-journal-title">Jurnal Lembur</h2><p id="lt-journal-meta"></p></div><button type="button" data-journal-close aria-label="Tutup jurnal">Tutup <kbd>J / Esc</kbd></button></header><p id="lt-journal-intro"></p><nav class="lt-journal-tabs" role="tablist" aria-label="Bagian jurnal">${TABS.map((item) => `<button type="button" id="lt-journal-tab-${item.id}" role="tab" data-journal-tab="${item.id}" aria-controls="lt-journal-content" aria-selected="false" tabindex="-1">${item.label}</button>`).join('')}</nav><div id="lt-journal-content" class="lt-journal-content" role="tabpanel" tabindex="0"></div><footer><span>J / Esc Tutup · ← → Ganti tab</span><span>Tugas, keputusan, dan hadiah tetap di objek fisiknya.</span></footer></section>`;
    this.modal = modal; this.renderedRevision = ''; this.renderedTab = null;
    (document.getElementById('ui-root') || document.body).appendChild(modal);
    modal.querySelector('[data-journal-close]')!.addEventListener('click', () => this.close());
    modal.querySelectorAll<HTMLButtonElement>('[data-journal-tab]').forEach((button) => {
      button.addEventListener('click', () => { this.tab = button.dataset.journalTab as JournalTab; this.render(); });
      button.addEventListener('keydown', (event) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault(); event.stopImmediatePropagation();
        const index = TABS.findIndex((item) => item.id === this.tab);
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? TABS.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + TABS.length) % TABS.length;
        this.tab = TABS[next].id; this.render();
        (modal.querySelector(`[data-journal-tab="${this.tab}"]`) as HTMLButtonElement).focus({ preventScroll: true });
      });
    });
    modal.addEventListener('pointerdown', (event) => event.stopPropagation());
    modal.addEventListener('click', (event) => { if (event.target === modal) this.close(); });
    this.render(); this.callbacks.onModalChange(true);
    (modal.querySelector(`[data-journal-tab="${this.tab}"]`) as HTMLButtonElement).focus({ preventScroll: true });
  }
  private entry(entry: JournalEntry): string {
    const locked = entry.locked === true;
    const body = !locked && entry.body?.length ? `<details data-journal-note="${esc(entry.id)}"><summary>Baca catatan</summary><div>${entry.body.map((paragraph) => `<p>${esc(paragraph)}</p>`).join('')}</div></details>` : '';
    return `<article data-journal-entry="${esc(entry.id)}" class="lt-journal-entry is-${entry.tone ?? 'normal'}${locked ? ' is-locked' : ''}"><div class="lt-journal-entry-title"><h4>${esc(entry.title)}</h4>${entry.status ? `<span>${esc(entry.status)}</span>` : ''}</div><p>${esc(entry.text)}</p>${entry.location ? `<small class="lt-journal-location">Lokasi · ${esc(entry.location)}</small>` : ''}${body}</article>`;
  }
  private controlSelector(control: Element): string | undefined {
    if (control.matches('summary')) {
      const note = control.parentElement?.dataset.journalNote;
      if (note !== undefined) return `[data-journal-note="${CSS.escape(note)}"] > summary`;
    }
    if (control instanceof HTMLButtonElement) {
      const action = Array.from(control.attributes).find(attr => attr.name.startsWith('data-journal-'));
      if (action) return `button[${action.name}="${CSS.escape(action.value)}"]`;
    }
  }
  private render(): void {
    if (!this.modal || !this.snapshot) return;
    const snapshot = this.snapshot, content = this.modal.querySelector('#lt-journal-content') as HTMLElement;
    this.modal.querySelector('#lt-journal-meta')!.textContent = `Lantai ${snapshot.floor} · Shift ${snapshot.mode} · Rp ${snapshot.walletRp.toLocaleString('id-ID')}`;
    this.modal.querySelector('#lt-journal-intro')!.textContent = snapshot.headline;
    this.modal.querySelectorAll<HTMLButtonElement>('[data-journal-tab]').forEach((button) => {
      const active = button.dataset.journalTab === this.tab;
      button.setAttribute('aria-selected', String(active)); button.tabIndex = active ? 0 : -1;
    });
    content.setAttribute('aria-labelledby', `lt-journal-tab-${this.tab}`);
    if (this.renderedRevision === snapshot.revision && this.renderedTab === this.tab) return;
    const sameTab = this.renderedTab === this.tab, scrollTop = sameTab ? content.scrollTop : 0;
    const active = document.activeElement;
    const replacedFocus = active && active !== content && content.contains(active);
    const selector = replacedFocus && sameTab ? this.controlSelector(active) : undefined;
    const openNotes = sameTab ? new Set(Array.from(content.querySelectorAll<HTMLDetailsElement>('details[open]')).map((item) => item.dataset.journalNote)) : new Set<string>();
    const shortcuts = this.tab === 'summary' && this.callbacks.onNavigate ? `<nav class="lt-journal-shortcuts" aria-label="Buka panduan lain">${NAVIGATION.map((item) => `<button type="button" data-journal-navigate="${item.id}">${item.label}<span aria-hidden="true">↗</span></button>`).join('')}</nav>` : '';
    const fairLink=this.callbacks.canViewFair?.()?'<button type="button" data-journal-fair>Catatan pasar malam</button>':'';
    const kiteLink=this.callbacks.canViewKite?.()?'<button type="button" data-journal-kite>Sketsa teras dan gardu</button>':'';
    const ghosts=this.callbacks.onGhostNotebook?'<button type="button" data-journal-ghosts>Buku Penunggu</button>':'';
    const messages=this.callbacks.onMessages?'<button type="button" data-journal-messages>Riwayat percakapan</button>':'';
    content.innerHTML = `${ghosts}${messages}${fairLink}${kiteLink}${shortcuts}${snapshot.tabs[this.tab].map((section) => `<section class="lt-journal-section" data-journal-section="${esc(section.id)}"><h3>${esc(section.title)}</h3>${section.description ? `<p class="lt-journal-section-description">${esc(section.description)}</p>` : ''}<div class="lt-journal-entries">${section.entries.map((entry) => this.entry(entry)).join('')}</div></section>`).join('')}`;
    content.querySelectorAll<HTMLDetailsElement>('details').forEach((detail) => { if (openNotes.has(detail.dataset.journalNote)) detail.open = true; });
    content.querySelector('[data-journal-ghosts]')?.addEventListener('click',()=>{this.close();this.callbacks.onGhostNotebook?.();});
    content.querySelector('[data-journal-messages]')?.addEventListener('click',()=>{this.close();this.callbacks.onMessages?.();});
    content.querySelector('[data-journal-fair]')?.addEventListener('click',()=>{this.close();this.callbacks.onFairNotes?.();});
    content.querySelector('[data-journal-kite]')?.addEventListener('click',()=>{this.close();this.callbacks.onKiteSketch?.();});
    content.querySelectorAll<HTMLButtonElement>('[data-journal-navigate]').forEach((button) => button.addEventListener('click', () => {
      const target = button.dataset.journalNavigate as JournalNavigationTarget;
      if (!NAVIGATION.some((item) => item.id === target)) return;
      this.close(); this.callbacks.onNavigate?.(target);
    }));
    content.scrollTop = scrollTop; this.renderedRevision = snapshot.revision; this.renderedTab = this.tab;
    if (replacedFocus) {
      const item = selector ? content.querySelector<HTMLElement>(selector) : null;
      const target = item ?? this.modal.querySelector<HTMLButtonElement>('[role="tab"][aria-selected="true"]')!;
      target.focus({ preventScroll: true });
    }
  }
  private hasOtherDialog(): boolean {
    return Array.from(document.querySelectorAll('[role="dialog"][aria-modal="true"],.lt-dossier-overlay,.lt-laptop-overlay,.lt-boss-overlay')).some((dialog) => !this.modal?.contains(dialog));
  }
  private trapFocus(event: KeyboardEvent): void {
    if (!this.modal) return;
    event.stopImmediatePropagation();
    const controls = Array.from(this.modal.querySelectorAll<HTMLElement>('button:not([disabled]):not([tabindex="-1"]),summary,[tabindex="0"]'));
    const first = controls[0], last = controls[controls.length - 1];
    if (first && event.shiftKey && (document.activeElement === first || !this.modal.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
    else if (last && !event.shiftKey && (document.activeElement === last || !this.modal.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
  }
  close(): void {
    if (!this.modal) return;
    this.modal.remove(); this.modal = null; this.renderedRevision = ''; this.renderedTab = null;
    const previous = this.previousFocus; this.previousFocus = null;
    if (previous?.isConnected) previous.focus({ preventScroll: true });
    this.callbacks.onModalChange(false);
  }
  private injectStyles(): void {
    if (document.getElementById('lt-journal-styles')) return;
    const style = document.createElement('style'); style.id = 'lt-journal-styles';
    style.textContent = `
      .lt-journal-overlay{position:absolute;inset:0;z-index:110;display:flex;align-items:center;justify-content:center;padding:max(16px,var(--safe-top,0px)) max(16px,var(--safe-right,0px)) max(16px,var(--safe-bottom,0px)) max(16px,var(--safe-left,0px));background:#07120fe8;backdrop-filter:blur(5px);color:#cbd8c3;font-family:'JetBrains Mono','Courier New',monospace;pointer-events:auto;touch-action:pan-y}.lt-journal-panel{width:min(860px,100%);max-height:calc(100dvh - 32px);display:flex;flex-direction:column;overflow:hidden;border:1px solid #829777;border-radius:8px;background:#16291f;box-shadow:0 25px 100px #0008}.lt-journal-panel>header{display:flex;justify-content:space-between;align-items:center;gap:18px;padding:20px 24px;background:#2a4131;border-bottom:1px solid #566f4d;flex-shrink:0}.lt-journal-kicker{font-size:10px;letter-spacing:1.2px;color:#aec19a;font-weight:700}.lt-journal-panel h2{font:700 27px 'Space Grotesk',sans-serif;margin:6px 0;color:#e5e6c8}.lt-journal-panel #lt-journal-meta{font-size:9px;color:#a9bc9a;margin:0;line-height:1.7}.lt-journal-panel [data-journal-close]{min-width:91px;min-height:39px;border:1px solid #91a77b;border-radius:4px;background:#354c32;color:#d8e1ba;font:700 10px 'JetBrains Mono','Courier New',monospace;cursor:pointer;padding:8px 10px;flex-shrink:0}.lt-journal-panel [data-journal-close] kbd{font:inherit;font-size:9px;color:#a9bf96;display:block;margin-top:4px}.lt-journal-panel #lt-journal-intro{padding:12px 24px 0;margin:0;color:#c8d4af;font-size:10px;line-height:1.8;flex-shrink:0}.lt-journal-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:13px 24px 14px;border-bottom:1px solid #415f40;flex-shrink:0}.lt-journal-tabs button{border:1px solid #6b855b;border-radius:4px;background:#213a26;color:#aabd98;font:700 11px 'JetBrains Mono','Courier New',monospace;min-height:38px;cursor:pointer;padding:9px}.lt-journal-tabs button[aria-selected=true]{border-color:#cec792;background:#c0c99f;color:#253b26}.lt-journal-content{padding:20px 24px;min-height:0;overflow:auto;overscroll-behavior:contain;touch-action:pan-y;-webkit-overflow-scrolling:touch}.lt-journal-content:focus{outline:none}.lt-journal-section+.lt-journal-section{margin-top:24px;border-top:1px solid #486140;padding-top:21px}.lt-journal-section h3{font:700 19px 'Space Grotesk',sans-serif;color:#dce3bd;margin:0 0 11px}.lt-journal-section-description{font-size:9px;line-height:1.9;color:#9fb68e;margin:0 0 13px}.lt-journal-entries{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.lt-journal-entry{min-width:0;border:1px solid #526f48;border-radius:5px;background:#203823;padding:13px}.lt-journal-entry-title{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;flex-wrap:wrap}.lt-journal-entry h4{font-size:12px;line-height:1.6;color:#d3dfb6;margin:0}.lt-journal-entry-title>span{font-size:9px;line-height:1.7;color:#c5b982}.lt-journal-entry>p{font-size:10px;line-height:1.9;color:#afc39e;margin:9px 0 0}.lt-journal-location{display:block;color:#94b38b;font-size:9px;line-height:1.9;margin-top:9px}.lt-journal-entry.is-done{border-color:#8a9f67}.lt-journal-entry.is-urgent{border-color:#b89968;background:#3b3524}.lt-journal-entry.is-urgent h4{color:#e5d2a6}.lt-journal-entry.is-locked{background:#1b2e21;border-style:dashed}.lt-journal-entry.is-locked h4{color:#94aa89}.lt-journal-entry details{margin-top:11px;border-top:1px solid #47613d;padding-top:10px}.lt-journal-entry summary{font-size:9px;line-height:1.8;color:#d2c891;cursor:pointer;padding:4px 0;min-height:28px}.lt-journal-entry details>div>p{font-size:10px;line-height:1.95;color:#c5d1b0;margin:9px 0 0;overflow-wrap:anywhere}.lt-journal-shortcuts{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px;margin-bottom:23px}.lt-journal-shortcuts button{display:flex;align-items:center;justify-content:space-between;gap:6px;border:1px solid #7a8f64;border-radius:4px;background:#30472d;color:#cad8ae;min-height:36px;padding:8px;font:700 9px 'JetBrains Mono','Courier New',monospace;cursor:pointer;line-height:1.7;text-align:left}.lt-journal-shortcuts button>span{color:#acbd8d}.lt-journal-panel>footer{display:flex;justify-content:space-between;gap:15px;padding:12px 24px;border-top:1px solid #4b6543;color:#8da67c;font-size:9px;line-height:1.7;flex-shrink:0}.lt-journal-panel>footer>span:last-child{max-width:55%;text-align:right}.lt-journal-overlay button:focus-visible,.lt-journal-overlay summary:focus-visible{outline:2px solid #e2d49a;outline-offset:3px}
      @media(max-width:640px){.lt-journal-overlay{padding:max(9px,var(--safe-top,0px)) 9px max(9px,var(--safe-bottom,0px))}.lt-journal-panel{max-height:calc(100dvh - 18px)}.lt-journal-panel>header{padding:15px;gap:12px}.lt-journal-kicker{font-size:9px;letter-spacing:.8px}.lt-journal-panel h2{font-size:23px}.lt-journal-panel #lt-journal-meta{font-size:9px}.lt-journal-panel [data-journal-close]{min-width:67px;min-height:38px;font-size:9px;padding:7px 8px}.lt-journal-panel #lt-journal-intro{padding:11px 15px 0;font-size:9px}.lt-journal-tabs{padding:11px 15px 12px;gap:6px}.lt-journal-tabs button{font-size:10px;min-height:37px;padding:8px}.lt-journal-content{padding:16px 15px}.lt-journal-entries{grid-template-columns:1fr;gap:9px}.lt-journal-entry{padding:12px}.lt-journal-entry h4{font-size:12px}.lt-journal-entry>p{font-size:10px}.lt-journal-entry-title>span{font-size:9px}.lt-journal-shortcuts{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-bottom:20px}.lt-journal-shortcuts button{font-size:9px;min-height:36px;padding:7px}.lt-journal-section h3{font-size:18px}.lt-journal-section-description{font-size:9px}.lt-journal-panel>footer{padding:10px 15px;font-size:9px;gap:10px}.lt-journal-entry details>div>p{font-size:10px}}
      @media(max-height:500px) and (orientation:landscape){.lt-journal-overlay{padding:7px max(10px,var(--safe-right,0px)) 7px max(10px,var(--safe-left,0px))}.lt-journal-panel{max-height:calc(100dvh - 14px)}.lt-journal-panel>header{padding:10px 18px}.lt-journal-panel h2{font-size:21px;margin:4px 0}.lt-journal-panel [data-journal-close]{min-height:34px}.lt-journal-panel #lt-journal-intro{padding:8px 18px 0;font-size:9px}.lt-journal-tabs{padding:8px 18px 10px;gap:7px}.lt-journal-tabs button{min-height:32px;padding:7px;font-size:10px}.lt-journal-content{padding:14px 18px}.lt-journal-panel>footer{padding:8px 18px}.lt-journal-shortcuts{margin-bottom:17px}}
    `;
    document.head.appendChild(style);
  }
}
