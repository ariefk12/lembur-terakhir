import {displayLocale} from './language';
import { SAVE_SLOT_IDS, sameSlotContents, type SlotContents, type SaveSlotId, type SaveSlotMeta, type SaveSlotStore } from './save-slots';
const esc = (value: string) => value.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const date = (at: number | null) => at === null ? '' : new Date(at).toLocaleString(displayLocale, { dateStyle: 'short', timeStyle: 'short' });
export interface SaveSlotsUICallbacks {
  onSelect(id: SaveSlotId): void;
  onNew(id: SaveSlotId, overwriteConfirmed: boolean, reviewed: SlotContents): void;
  onRecover(id: SaveSlotId, reviewed: SlotContents): void;
  /** Root owns pausing/resuming; this UI never changes the gameplay phase itself. */
  onModalChange?(open: boolean, close?: { applying: boolean; preserveHome: boolean }): void;
}

/** Concrete per-slot review: occupied slots require a second, named overwrite action. */
export class SaveSlotsUI {
  private modal: HTMLElement | null = null;
  private lastFocus: HTMLElement | null = null;
  private mode: 'load' | 'new' | 'manage' = 'manage';
  private confirmation: { id: SaveSlotId; action: 'new' | 'recover'; contents: SlotContents } | null = null;
  private changedSlot: SaveSlotId | null = null;
  private home: HTMLElement | null = null;
  private homeKey = '';
  private renderedMarkup = new WeakMap<Element, string>();
  constructor(private store: SaveSlotStore, private callbacks: SaveSlotsUICallbacks) {
    const style = document.createElement('style'); style.textContent = `
      .lt21-slots-home{margin:14px 0;padding:12px;border:1px solid #67866f;border-radius:6px;background:#182e27;font:11px/1.6 monospace;color:#c8d7b9}.lt21-slots-home>div{display:flex;gap:10px;justify-content:space-between;align-items:center}.lt21-slots-home p{font-size:10px;margin:6px 0 0;color:#a9c2ae}.lt21-slots-home button,.lt21-slots-modal button{font:11px monospace;min-height:38px;border:1px solid #849e79;border-radius:5px;padding:8px 12px;background:#2a4739;color:#e2e4c5;cursor:pointer}.lt21-slots-home button:focus-visible,.lt21-slots-modal button:focus-visible,.lt21-slot h3:focus-visible{outline:2px solid #f4d394;outline-offset:3px}.lt21-slots-modal{position:fixed;inset:0;z-index:2100;display:grid;place-items:center;padding:14px;background:#05110fe8;color:#d1dfbe;font:12px/1.7 monospace;pointer-events:auto}.lt21-slots-panel{width:min(720px,100%);max-height:calc(100dvh - 28px);overflow:auto;border:1px solid #88a27c;background:#173026;border-radius:8px;padding:20px}.lt21-slots-panel header{display:flex;gap:12px;align-items:center;justify-content:space-between}.lt21-slots-panel h2{font-size:20px;margin:0;color:#ecd9af}.lt21-slot{border:1px solid #4c6e58;padding:12px;margin:12px 0;border-radius:6px;background:#1d382c}.lt21-slot.is-active{border-color:#b4c68b}.lt21-slot h3{margin:0;font-size:13px;color:#e1dab3}.lt21-slot p{margin:6px 0;font-size:11px}.lt21-slot small{font-size:10px;color:#9cb89f}.lt21-slot-actions{display:flex;gap:7px;flex-wrap:wrap;margin-top:10px}.lt21-slot-warning{padding:12px;background:#493d28;border:1px solid #d4b979;border-radius:5px;color:#f0ddb6}.lt21-slots-panel .lt21-slot-danger{background:#5b3930;border-color:#c99c7b}.lt21-slots-panel button:disabled{opacity:.5;cursor:default}
      @media(max-width:640px){.lt21-slots-panel{padding:14px}.lt21-slot{padding:10px}.lt21-slots-panel h2{font-size:17px}.lt21-slots-home>div{align-items:flex-start}.lt21-slot-actions button{flex:1 1 120px}}
    `; document.head.append(style);
    document.addEventListener('keydown', event => {
      // Opening a warning can move focus to Confirm during the initial keydown.
      if (event.repeat && (event.key === 'Enter' || event.key === ' ') &&
          (this.modal || this.home?.contains(document.activeElement))) {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
      if (!this.modal) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (event.repeat) return;
        if (this.confirmation) this.cancelConfirmation();
        else this.close();
      }
      else if (event.key === 'Tab') {
        const controls = [...this.modal.querySelectorAll<HTMLElement>('button:not([disabled])')], first = controls[0], last = controls[controls.length - 1];
        if(!this.modal.contains(document.activeElement)){event.preventDefault();(event.shiftKey?last:first)?.focus();}
        else if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); } event.stopPropagation();
      }
    }, true);
  }
  isOpen(): boolean { return this.modal !== null; }
  mountHome(parent?: HTMLElement | null): void {
    const anchor = parent ?? document.querySelector<HTMLElement>('.lt-home-launch'); if (!anchor) return;
    if (!this.home || !this.home.isConnected) {
      this.home = document.createElement('section'); this.home.id = 'lt21-save-slots-home'; this.home.className = 'lt21-slots-home interactive-ui'; anchor.prepend(this.home);
      this.home.innerHTML = '<div><strong></strong><button type="button" data-slot-open>Kelola slot</button></div><p></p>';
      this.home.addEventListener('click', event => {
        const opener = (event.target as Element).closest('[data-slot-open]');
        if (opener) this.open('manage', opener);
      });
      this.homeKey = '';
    }
    this.refreshHome();
  }
  refreshHome(): void {
    if (!this.home?.isConnected) return;
    const slots = this.store.list(), active = slots.find(s => s.active)!, key = JSON.stringify(slots); if (key === this.homeKey) return; this.homeKey = key;
    const occupied = slots.filter(slot => slot.status !== 'empty').length;
    this.updateMarkup(this.home.querySelector('strong')!, `${active.label} aktif · ${occupied}/${SAVE_SLOT_IDS.length} simpanan`);
    this.updateMarkup(this.home.querySelector('p')!, active.status === 'empty' ? 'Permainan baru disimpan di slot ini. Slot lain tetap dipertahankan.' : active.status === 'corrupt' ? 'Simpanan tidak dapat dibaca. Buka Kelola slot untuk meninjau isinya.' : `${esc(active.chapterTitle)} · ${esc(active.roomName)}<br>${esc(active.lastChange)}<br>Berikutnya · ${esc(active.nextAction)}`);
  }
  open(mode: 'load' | 'new' | 'manage' = 'manage', opener = document.activeElement): void {
    if (this.modal) return; this.mode = mode; this.confirmation = null; this.changedSlot = null; this.lastFocus = opener instanceof HTMLElement ? opener : null;
    this.modal = document.createElement('div'); this.modal.id = 'lt21-save-slots'; this.modal.className = 'lt21-slots-modal interactive-ui';
    this.modal.innerHTML = '<section class="lt21-slots-panel" role="dialog" aria-modal="true" aria-label="Kelola tiga slot simpanan"><header><h2>Slot perjalanan</h2><button type="button" data-slots-close aria-label="Tutup slot simpanan">✕</button></header><div data-slots-body></div></section>';
    (document.getElementById('ui-root') ?? document.body).append(this.modal);
    this.modal.addEventListener('pointerdown', event => event.stopPropagation());
    this.modal.addEventListener('click', event => { if (event.target === this.modal) { this.close(); return; } this.handleClick(event); });
    this.render(); this.callbacks.onModalChange?.(true); this.modal.querySelector<HTMLButtonElement>('[data-slots-close]')?.focus();
  }
  close(action: 'dismiss' | 'select' | 'apply' = 'dismiss'): void {
    if (!this.modal) return;
    const opener = this.lastFocus;
    const preserveHome = action === 'dismiss' && opener?.isConnected === true && this.home?.contains(opener) === true;
    this.modal.remove();
    this.modal = null;
    this.confirmation = null;
    this.refreshHome();
    this.callbacks.onModalChange?.(false, { applying: action === 'apply', preserveHome });
    opener?.focus({ preventScroll: true });
  }
  refresh(): void { this.refreshHome(); if (this.modal) this.render(); }
  reviewChangedSlot(id: SaveSlotId): void {
    if (!this.modal) this.open(this.mode);
    this.confirmation = null;
    this.changedSlot = id;
    this.render();
    this.modal?.querySelector<HTMLElement>('[data-slot-changed]')?.focus();
  }
  private slotCopy(slot: SaveSlotMeta): string {
    if (slot.status === 'empty') return '<p>Slot kosong · siap untuk perjalanan baru.</p>';
    if (slot.status === 'corrupt') return '<p>Data slot tidak dapat dibaca. Memulai baru akan mengganti isi slot ini.</p>';
    return `<p><span translate="no">${esc(slot.playerName)}</span> · ${esc(slot.chapterTitle)}<br><b>${esc(slot.roomName)}</b></p><p data-slot-last>${esc(slot.lastChange)}</p><p data-slot-next>Berikutnya · ${esc(slot.nextAction)}</p><small>${esc(date(slot.savedAt))} · ${esc(slot.buildVersion)} · Seed ${esc(slot.seed)}${slot.status === 'backup' ? '<br>Checkpoint utama rusak; cadangan valid tersedia.' : ''}${slot.hasBackup ? `<br>Cadangan: ${esc(date(slot.backupSavedAt))}` : ''}</small>`;
  }
  private updateMarkup(element: Element, html: string): void {
    // The language observer may have translated the live DOM since the last render.
    if (this.renderedMarkup.get(element) === html) return;
    element.innerHTML = html;
    this.renderedMarkup.set(element, html);
  }
  private updateActions(group: Element, slot: SaveSlotMeta): void {
    const canSelect = this.mode !== 'new' && ['ready', 'backup'].includes(slot.status);
    const labels = [
      ['select', canSelect ? `Lanjutkan ${slot.label}` : null],
      ['new', this.mode !== 'load' ? `${slot.status === 'empty' ? 'Mulai' : 'Mulai baru'} di ${slot.label}` : null],
      ['recover', slot.hasBackup ? 'Pulihkan cadangan' : null],
    ] as const;
    let previous: HTMLButtonElement | null = null;
    for (const [action, label] of labels) {
      const attribute = `data-slot-${action}`;
      let button = group.querySelector<HTMLButtonElement>(`[${attribute}]`);
      if (label === null) { button?.remove(); continue; }
      if (!button) {
        button = document.createElement('button');
        button.type = 'button';
        button.setAttribute(attribute, String(slot.id));
        if (previous) previous.after(button); else group.prepend(button);
      }
      this.updateMarkup(button, label);
      previous = button;
    }
  }
  private render(): void {
    const body = this.modal?.querySelector('[data-slots-body]'); if (!body) return;
    if (!body.firstElementChild) {
      body.innerHTML = `<p>Setiap slot menyimpan perjalanan sendiri. Saldo dan pencapaian profil tidak diputar ulang saat memuat simpanan.</p>${SAVE_SLOT_IDS.map(id => `<article class="lt21-slot" data-slot="${id}"><h3 tabindex="-1"></h3><div data-slot-details></div><div class="lt21-slot-actions"></div></article>`).join('')}<div data-slot-warning></div><div data-slot-error></div>`;
    }
    let warning = '';
    for (const id of SAVE_SLOT_IDS) {
      const review = this.confirmation?.id === id ? this.confirmation : null;
      const slot = this.store.describe(id, review?.contents);
      const row = body.querySelector(`[data-slot="${id}"]`)!;
      row.classList.toggle('is-active', slot.active);
      this.updateMarkup(row.querySelector('h3')!, slot.label + (slot.active ? ' · AKTIF' : ''));
      const change = this.changedSlot === id ? '<p data-slot-changed role="alert" tabindex="-1">Isi slot atau cadangannya berubah. Periksa simpanan terbaru, lalu pilih tindakan lagi.</p>' : '';
      this.updateMarkup(row.querySelector('[data-slot-details]')!, change + this.slotCopy(slot));
      this.updateActions(row.querySelector('.lt21-slot-actions')!, slot);
      if (review) warning = this.confirmMarkup(slot);
    }
    this.updateMarkup(body.querySelector('[data-slot-warning]')!, warning);
    this.updateMarkup(body.querySelector('[data-slot-error]')!, this.store.lastError ? `<p role="status">${esc(this.store.lastError)}</p>` : '');
  }
  private confirmMarkup(slot: SaveSlotMeta): string {
    const { action, contents } = this.confirmation!;
    const recover = action === 'recover';
    const backup = slot.hasBackup ? this.store.describe(slot.id, { primary: null, backup: contents.backup }) : null;
    const backupSummary = backup ? `<p data-slot-backup-review>Cadangan: <span translate="no">${esc(backup.playerName)}</span> · ${esc(backup.roomName)} · ${esc(backup.objective)}</p>` : '';
    return `<section class="lt21-slot-warning" role="alert"><b>${recover ? `Pulihkan cadangan ${slot.label}?` : `Ganti perjalanan di ${slot.label}?`}</b><p>${recover ? `Kembali ke cadangan ${esc(date(slot.backupSavedAt))}. Hadiah yang sudah dibayar tetap tercatat.` : `${esc(slot.roomName)} · ${esc(slot.objective)} akan diganti perjalanan baru. Slot lain tetap tersedia.`}</p>${backupSummary}<div class="lt21-slot-actions"><button type="button" data-slot-confirm class="lt21-slot-danger">${recover ? 'Pulihkan' : 'Ganti dan mulai'} ${slot.label}</button><button type="button" data-slot-cancel>Batal</button></div></section>`;
  }
  private cancelConfirmation(): void {
    if (!this.confirmation) return;
    const { id, action } = this.confirmation;
    this.confirmation = null;
    this.render();
    const row = this.modal?.querySelector(`[data-slot="${id}"]`);
    const origin = row?.querySelector<HTMLButtonElement>(`[data-slot-${action}]:enabled`);
    const fallback = row?.querySelector('button:enabled') ? row.querySelector('h3') : this.modal?.querySelector<HTMLButtonElement>('[data-slots-close]');
    (origin ?? fallback)?.focus();
  }
  private handleClick(event: MouseEvent): void {
    const target = event.target instanceof Element ? event.target.closest<HTMLElement>('button') : null; if (!target) return;
    if (target.hasAttribute('data-slots-close')) { this.close(); return; }
    if (target.hasAttribute('data-slot-cancel')) { this.cancelConfirmation(); return; }
    if (target.hasAttribute('data-slot-confirm') && this.confirmation) {
      const { id, action, contents } = this.confirmation;
      if (!sameSlotContents(this.store.contents(id), contents)) { this.reviewChangedSlot(id); return; }
      this.close('apply');
      if (action === 'recover') this.callbacks.onRecover(id, contents); else this.callbacks.onNew(id, true, contents);
      return;
    }
    const select = Number(target.dataset.slotSelect), fresh = Number(target.dataset.slotNew), recover = Number(target.dataset.slotRecover);
    if (SAVE_SLOT_IDS.includes(select as SaveSlotId)) { this.close('select'); this.callbacks.onSelect(select as SaveSlotId); }
    else if (SAVE_SLOT_IDS.includes(fresh as SaveSlotId) || SAVE_SLOT_IDS.includes(recover as SaveSlotId)) {
      const action = target.hasAttribute('data-slot-new') ? 'new' : 'recover';
      const id = (action === 'new' ? fresh : recover) as SaveSlotId;
      const contents = this.store.contents(id);
      if (!contents || (action === 'recover' && !this.store.describe(id, contents).hasBackup)) { this.reviewChangedSlot(id); return; }
      this.changedSlot = null;
      if (action === 'new' && contents.primary === null && contents.backup === null) {
        this.close('apply'); this.callbacks.onNew(id, false, contents); return;
      }
      this.confirmation = { id, action, contents };
      this.render();
      this.modal?.querySelector<HTMLButtonElement>('[data-slot-confirm]')?.focus();
    }
  }
}
