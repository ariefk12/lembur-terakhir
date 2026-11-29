import {kitePicture} from './kite-art';
import {auctionPicture} from './auction-art';
import {batikPicture} from './batik-art';
import {ticketPicture} from './planet-ui';
import {rallyPicture} from './rally-ui';
import {albumPicture} from './daycare-ui';
import {displayLocale, displayText, language, text} from './language';
import { getPublicShareBase, trackCommercialEvent } from './commercial-config';
import { renderPolaroidShareBlob } from './share-cards';
import { ALBUM_CONFLICT_WARNING, ALBUM_LIMITS, type AlbumConnection, type AlbumPhoto, type AlbumState, type InvestigationAlbumStore } from './investigation-album';
import type { RoomId } from './rooms';
const esc = (value: string) => value.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const albumTitle = (entry: AlbumPhoto) => entry.kind === 'note' && !entry.defaultTitle ? entry.title : displayText(entry.title);
const albumNote = (entry: AlbumPhoto) => entry.noteSource === 'game' ? displayText(entry.note) : entry.note;
interface LinkDraft { from: string; to: string; label: string }
const LINK_VIEW_WARNING = 'Bukti yang dipilih tidak tersedia dalam tampilan ini. Ubah filter atau pilih bukti lain.';
const writeControls = '[data-album-pin], [data-album-save-note], [data-album-add-note], [data-album-connect], [data-album-unlink], [data-album-confirm-delete]';
function readLinkDraft(form: HTMLFormElement): LinkDraft {
  return {
    from: form.querySelector<HTMLSelectElement>('[data-album-from]')!.value,
    to: form.querySelector<HTMLSelectElement>('[data-album-to]')!.value,
    label: form.querySelector<HTMLInputElement>('[data-album-link-label]')!.value,
  };
}
export interface InvestigationAlbumCallbacks { destinationFor?(entry: AlbumPhoto): RoomId | null; onMarkRoom?(room: RoomId, clue: string): void; canDeduce?():boolean; onDeductions?():void; onGhostNotebook?():void; onMessages?():void; onModalChange?(open: boolean): void; onToast?(text: string): void }
export class InvestigationAlbumUI {
  private modal: HTMLElement | null = null;
  private lastFocus: HTMLElement | null = null;
  private tab: 'album' | 'board' = 'album';
  private selected: string | null = null;
  private detailOpener: { id: string; isAction: boolean } | null = null;
  private runId: string | undefined;
  private filterRun = false;
  private deleteId: string | null = null;
  private reviewedPhoto: string | undefined;
  private reviewedDelete: AlbumState | undefined;
  private renderedNote: AlbumPhoto | undefined;
  private boardLinks: AlbumConnection[] = [];
  private linkDraft: LinkDraft | undefined;
  private pendingWrites = new WeakSet<HTMLButtonElement>();
  constructor(private store: InvestigationAlbumStore, private callbacks: InvestigationAlbumCallbacks = {}) {
    const style = document.createElement('style'); style.textContent = `
      .lt21-album-overlay{position:fixed;inset:0;z-index:2150;display:grid;place-items:center;padding:14px;background:#06120fe8;backdrop-filter:blur(4px);color:#d1dfbf;font:12px/1.7 monospace;pointer-events:auto}.lt21-album-panel{width:min(940px,100%);max-height:calc(100dvh - 28px);overflow:auto;background:#142d24;border:1px solid #8ca37c;border-radius:8px;padding:20px}.lt21-album-panel header{display:flex;gap:12px;align-items:center;justify-content:space-between}.lt21-album-panel h2{font-size:21px;margin:0;color:#eedfb7}.lt21-album-panel h3{font-size:14px;color:#e7d6ad;margin:12px 0}.lt21-album-panel button,.lt21-album-panel select,.lt21-album-panel input,.lt21-album-panel textarea{font:11px/1.5 monospace;color:#e0e5c4;background:#244434;border:1px solid #7c9773;border-radius:4px;padding:8px;min-height:36px;max-width:100%}.lt21-album-panel button{cursor:pointer}.lt21-album-panel button:focus-visible,.lt21-album-panel input:focus-visible,.lt21-album-panel textarea:focus-visible,.lt21-album-panel select:focus-visible{outline:2px solid #e6cc94;outline-offset:2px}.lt21-album-panel textarea{width:100%;min-height:90px;resize:vertical}.lt21-album-panel label{display:block;font-size:10px;margin:8px 0}.lt21-album-tabs,.lt21-album-actions{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}.lt21-album-tabs button[aria-pressed="true"]{background:#687f4e;color:#faf0ca}.lt21-album-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.lt21-album-card{border:1px solid #4e715a;border-radius:5px;background:#1c392b;padding:8px;min-width:0}.lt21-album-card.is-pinned{border-color:#d1c485}.lt21-album-card img{display:block;width:100%;height:140px;object-fit:cover;border-radius:3px;background:#071711}.lt21-album-card .lt21-photo-placeholder{display:grid;place-items:center;min-height:95px;padding:14px;background:#10271c;color:#a7bfa0;font-size:10px}.lt21-album-card b{display:block;font-size:11px;margin-top:6px;overflow-wrap:anywhere}.lt21-album-card small{font-size:9px;color:#9bb99f}.lt21-album-card p{font-size:10px;margin:5px 0;white-space:pre-wrap;overflow-wrap:anywhere}.lt21-album-detail img{display:block;width:auto;max-width:100%;max-height:55dvh;object-fit:contain;margin:12px auto;background:#06140e}.lt21-album-detail p{white-space:pre-wrap;overflow-wrap:anywhere}.lt21-album-board{border:1px dashed #8c9870;border-radius:5px;padding:12px;background:#2c3925}.lt21-album-board .lt21-album-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.lt21-album-links{padding:0;list-style:none}.lt21-album-links li{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:10px;border-bottom:1px solid #4c6b50;font-size:11px}.lt21-album-link-form{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0}.lt21-album-link-form label{margin:0}.lt21-album-link-form label:last-of-type{grid-column:1/-1}.lt21-album-link-form select,.lt21-album-link-form input{width:100%}.lt21-album-warning{border:1px solid #d4b47c;background:#493e29;color:#ecd8ad;padding:12px;border-radius:4px}.lt21-album-note-form{margin:14px 0;padding:12px;border:1px solid #4d7056;border-radius:5px}.lt21-album-empty{color:#acc3a4;padding:20px;background:#1a3527;border-radius:5px}
      @media(max-width:640px){.lt21-album-panel{padding:13px}.lt21-album-panel h2{font-size:17px}.lt21-album-grid,.lt21-album-board .lt21-album-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.lt21-album-card img{height:105px}.lt21-album-card .lt21-album-actions button{font-size:10px;padding:6px}.lt21-album-link-form{grid-template-columns:1fr}.lt21-album-link-form label:last-of-type{grid-column:auto}.lt21-album-links li{align-items:flex-start}.lt21-album-panel button{min-height:40px}}
    `; document.head.append(style);
    document.addEventListener('keydown', event => {
      if (!this.modal) return;
      // A button can move focus to a different action before the held key repeats.
      if (event.repeat && (event.key === 'Enter' || event.key === ' ') &&
          event.target instanceof HTMLButtonElement && this.modal.contains(event.target)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (event.repeat) return;
        if (this.deleteId && this.deleteId === this.selected) this.cancelDelete();
        else if (this.selected) this.returnToList();
        else this.close();
      }
      else if (event.key === 'Tab') {
        const controls = [...this.modal.querySelectorAll<HTMLElement>('button:not([disabled]),input,textarea,select')].filter(el => !el.closest('[hidden]')), first = controls[0], last = controls[controls.length - 1];
        if(!this.modal.contains(document.activeElement)){event.preventDefault();(event.shiftKey?last:first)?.focus();}
        else if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); } event.stopPropagation();
      }
    }, true);
  }
  isOpen(): boolean { return !!this.modal; }
  open(runId?: string, evidenceId?: string): void {
    if (this.modal) return; this.runId = runId; this.tab = 'album'; this.selected = null; this.deleteId = null; this.filterRun = false;
    this.store.reload();
    if (evidenceId && this.store.get(evidenceId)?.runId === runId) { this.tab = 'board'; this.selected = evidenceId; }
    this.lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.modal = document.createElement('div'); this.modal.id = 'lt21-investigation-album'; this.modal.className = 'lt21-album-overlay interactive-ui';
    this.modal.innerHTML = `<section class="lt21-album-panel" role="dialog" aria-modal="true" aria-label="Album dan papan investigasi">
      <header><h2>Album & Papan Investigasi</h2><button type="button" data-album-close aria-label="Tutup album">✕</button></header>
      <div data-album-body>
        <div data-album-content></div>
        <form class="lt21-album-note-form" hidden>
          <h3>Tambah catatan pribadi</h3>
          <label>Judul<input data-album-note-title maxlength="160" placeholder="Dugaan tentang Laras"/></label>
          <label>Catatan<textarea data-album-note-text maxlength="1200"></textarea></label>
          <button type="button" data-album-add-note>Simpan dan sematkan</button>
          <p data-album-note-error class="lt21-album-warning" role="status" hidden></p>
        </form>
        <div data-album-records></div>
      </div></section>`;
    (document.getElementById('ui-root') ?? document.body).append(this.modal);
    this.modal.addEventListener('pointerdown', event => event.stopPropagation());
    this.modal.addEventListener('submit',event=>event.preventDefault());
    this.modal.addEventListener('click', event => {
      if (event.target === this.modal) this.close();
      else this.handleClick(event);
    });
    this.render(); this.callbacks.onModalChange?.(true);
    this.modal.querySelector<HTMLButtonElement>(this.selected ? '[data-album-back]' : '[data-album-close]')?.focus();
  }
  close(): void {
    if (!this.modal) return;
    this.modal.remove();
    this.modal = null;
    this.clearDetail();
    this.detailOpener = null;
    this.renderedNote = undefined;
    this.boardLinks = [];
    this.linkDraft = undefined;
    this.callbacks.onModalChange?.(false);
    this.lastFocus?.focus({ preventScroll: true });
  }
  refresh(): void { if (this.modal) this.render(); }
  private entries(): AlbumPhoto[] { return this.store.list(this.filterRun ? this.runId : undefined).sort((a, b) => b.capturedAt - a.capturedAt); }
  private card(entry: AlbumPhoto): string {
    const note = albumNote(entry);
    return `<article class="lt21-album-card ${entry.pinned ? 'is-pinned' : ''}" data-album-evidence="${esc(entry.id)}">${entry.kind === 'photo' ? entry.imageAvailable ? `<button type="button" data-album-view="${esc(entry.id)}" aria-label="Lihat ${esc(entry.title)}" style="display:block;padding:0;width:100%;border:0"><img src="${entry.imageDataUrl}" alt="${esc(entry.title)}" loading="lazy"/></button>` : '<div class="lt21-photo-placeholder">Gambar dikosongkan · catatan dan bukti misi tetap ada</div>' : `${albumPicture(entry.title)||rallyPicture(entry.title)||ticketPicture(entry.title)||batikPicture(entry.title)||auctionPicture(entry.title)||kitePicture(entry.title)}<small>${entry.kind === 'clue' ? 'BERKAS MISI' : 'CATATAN PRIBADI'}</small>`}<b translate="no">${entry.pinned ? '● ' : ''}${esc(albumTitle(entry))}</b><small>${esc(entry.room)} ${esc(entry.timestamp)}${entry.hasAnomaly ? ' · BUKTI PENUNGGU' : ''}</small>${entry.note ? `<p translate="no">${esc(note.slice(0, 140))}${note.length > 140 ? '…' : ''}</p>` : ''}<div class="lt21-album-actions"><button type="button" data-album-view="${esc(entry.id)}">${entry.kind === 'photo' ? 'Lihat & catat' : 'Baca & catat'}</button><button type="button" data-album-pin="${esc(entry.id)}" aria-pressed="${entry.pinned}">${entry.pinned ? 'Lepas sematan' : 'Sematkan'}</button></div></article>`;
  }
  private linkForm(entries: AlbumPhoto[], draft?: LinkDraft): string {
    const [first, second] = entries;
    const options = (selected: string) => {
      const unavailable = entries.some(e => e.id === selected) ? ''
        : `<option value="${esc(selected)}" selected disabled>Bukti tidak tersedia dalam tampilan ini</option>`;
      return unavailable + entries.map(e =>
        `<option translate="no" value="${esc(e.id)}" ${e.id === selected ? 'selected' : ''}>${esc(albumTitle(e))}</option>`
      ).join('');
    };
    return `<form class="lt21-album-link-form" data-album-link-form data-default-from="${esc(first.id)}" data-default-to="${esc(second.id)}">
      <label>Bukti pertama<select data-album-from>${options(draft?.from ?? first.id)}</select></label>
      <label>Bukti kedua<select data-album-to>${options(draft?.to ?? second.id)}</select></label>
      <label>Hubungannya<input data-album-link-label maxlength="160" value="${esc(draft?.label ?? '')}" placeholder="Contoh: nama pada daftar cocok dengan rekaman"/></label>
      <button type="button" data-album-connect>Hubungkan bukti</button>
      <p data-album-link-error class="lt21-album-warning" role="status" hidden></p>
    </form>`;
  }
  private render(resetLinkDraft = false): void {
    if (!this.modal) return;
    const body = this.modal.querySelector('[data-album-content]')!;
    const records = this.modal.querySelector('[data-album-records]')!;
    const form = body.querySelector<HTMLFormElement>('[data-album-link-form]');
    const active = document.activeElement;
    const linkField = ['[data-album-from]', '[data-album-to]', '[data-album-link-label]', '[data-album-connect]']
      .find(selector => form?.querySelector(selector) === active);
    if (resetLinkDraft) this.linkDraft = undefined;
    else if (form) {
      const draft = readLinkDraft(form);
      if (this.linkDraft || draft.label || draft.from !== form.dataset.defaultFrom || draft.to !== form.dataset.defaultTo) {
        this.linkDraft = draft;
      }
    }
    const selected = this.selected ? this.store.get(this.selected) : null;
    const missingDetail = this.selected !== null && !selected;
    if (missingDetail) this.clearDetail();
    this.modal.querySelector<HTMLFormElement>('.lt21-album-note-form')!.hidden = this.tab !== 'board' || !!selected;
    if (selected) {
      this.renderDetail(body, selected);
      records.replaceChildren();
      return;
    }
    const entries = this.entries(), photos = entries.filter(e => e.kind === 'photo'), state = this.store.snapshot(), pinned = entries.filter(e => e.pinned);
    if (this.tab === 'board') this.boardLinks = state.connections;
    let linkEditor = '';
    if (this.tab === 'board') {
      if (entries.length >= 2) linkEditor = this.linkForm(entries, this.linkDraft);
      else if (this.linkDraft) linkEditor = `<p class="lt21-album-warning" role="status">${LINK_VIEW_WARNING}</p>`;
    }
    body.innerHTML = `<nav class="lt21-album-tabs" aria-label="Pilih album atau papan">${this.callbacks.onGhostNotebook?'<button type="button" data-album-ghosts>Buku Penunggu</button>':''}${this.callbacks.onMessages?'<button type="button" data-album-history>Riwayat percakapan</button>':''}${this.callbacks.canDeduce?.() ? '<button type="button" data-album-deductions>Deduksi Kasus Jam Nol</button>' : ''}<button type="button" data-album-tab="album" aria-pressed="${this.tab === 'album'}">Album · ${photos.length}</button><button type="button" data-album-tab="board" aria-pressed="${this.tab === 'board'}">Papan · ${pinned.length} sematan</button>${this.runId ? `<button type="button" data-album-filter aria-pressed="${this.filterRun}">${this.filterRun ? 'Perjalanan ini' : 'Semua perjalanan'}</button>` : ''}</nav>${this.tab === 'album' ? `<p>Foto dan catatan tersimpan di perangkat ini. Maksimal ${ALBUM_LIMITS.images} gambar ringkas; sematkan foto penting agar tidak dikosongkan otomatis.</p>${photos.length ? `<div class="lt21-album-grid">${photos.map(e => this.card(e)).join('')}</div>` : '<p class="lt21-album-empty">Belum ada foto. Gunakan kamera di dalam permainan.</p>'}` : `<p>Sematkan bukti, tulis dugaan, dan hubungkan dua catatan secara manual. Papan menyimpan penyelidikanmu; mengeditnya tidak mengubah jawaban puzzle atau hadiah.</p><div class="lt21-album-board"><h3>Bukti tersemat</h3>${pinned.length ? `<div class="lt21-album-grid">${pinned.map(e => this.card(e)).join('')}</div>` : '<p class="lt21-album-empty">Sematkan foto dari album atau tambahkan catatan.</p>'}<h3>Hubungan bukti</h3><ul class="lt21-album-links">${state.connections.filter(c => entries.some(e => e.id === c.from) && entries.some(e => e.id === c.to)).map(c => `<li><span translate="no">${esc(albumTitle(entries.find(e => e.id === c.from)!))} ↔ ${esc(albumTitle(entries.find(e => e.id === c.to)!))}<br><b>${esc(c.defaultLabel ? displayText(c.label) : c.label)}</b></span><button type="button" data-album-unlink="${esc(c.id)}" aria-label="Hapus hubungan ini">✕</button></li>`).join('') || '<li>Belum ada hubungan yang dicatat.</li>'}</ul>${linkEditor}</div>`}`;
    records.innerHTML = `${this.tab === 'board' ? `<h3>Berkas dan catatan lain</h3><div class="lt21-album-grid">${entries.filter(e => e.kind !== 'photo' && !e.pinned).map(e => this.card(e)).join('') || '<p>Semua catatan sudah tersemat, atau belum ada berkas.</p>'}</div>` : ''}${this.store.lastWarning ? `<p class="lt21-album-warning" role="status">${esc(this.store.lastWarning)}</p>` : ''}`;
    if (linkField && this.tab === 'board') {
      const replacement = body.querySelector<HTMLElement>(linkField);
      (replacement ?? body.querySelector<HTMLButtonElement>('[data-album-tab="board"]'))?.focus({ preventScroll: true });
      if (active instanceof HTMLInputElement && replacement instanceof HTMLInputElement) {
        replacement.setSelectionRange(active.selectionStart, active.selectionEnd, active.selectionDirection ?? undefined);
      }
    }
    if (missingDetail) this.restoreListFocus();
  }
  private clearDetail(): void {
    this.selected = null;
    this.deleteId = null;
    this.reviewedPhoto = undefined;
    this.reviewedDelete = undefined;
  }
  private returnToList(): void {
    this.clearDetail();
    this.render();
    this.restoreListFocus();
  }
  private restoreListFocus(): void {
    if (!this.modal) return;
    const opener = this.detailOpener;
    this.detailOpener = null;
    const choices = opener ? [...this.modal.querySelectorAll<HTMLButtonElement>('[data-album-view]')]
      .filter(button => button.dataset.albumView === opener.id) : [];
    const sameControl = choices.find(button => !!button.closest('.lt21-album-actions') === opener?.isAction);
    (sameControl ?? choices[0] ?? this.modal.querySelector<HTMLButtonElement>(`[data-album-tab="${this.tab}"]`))?.focus();
  }
  private renderDetail(body: Element, entry: AlbumPhoto): void {
    this.renderedNote = entry;
    const previous = body.querySelector<HTMLTextAreaElement>('[data-album-edit-note]');
    const focused = previous === document.activeElement;
    body.innerHTML = this.detail(entry);
    const editor = body.querySelector<HTMLTextAreaElement>('[data-album-edit-note]')!;
    if (!previous || previous.dataset.albumEditNote !== editor.dataset.albumEditNote) return;
    // Carry a dirty value forward while keeping the latest stored note as the baseline.
    if (previous.value !== previous.defaultValue) editor.value = previous.value;
    if (focused) {
      editor.focus({ preventScroll: true });
      editor.setSelectionRange(previous.selectionStart, previous.selectionEnd, previous.selectionDirection);
    }
  }
  private detail(e: AlbumPhoto): string {
    const note = albumNote(e);
    const translation = language === 'en' && !e.noteSource && e.kind !== 'note' && e.note ? displayText(e.note) : '';
    const legacyReading = translation && translation !== note
      ? `<details translate="no"><summary>Read an English translation</summary><p>${esc(translation)}</p></details>`
      : '';
    return `<div class="lt21-album-detail"><button type="button" data-album-back>← Kembali ke ${this.tab === 'album' ? 'album' : 'papan'}</button><h3 translate="no">${esc(albumTitle(e))}</h3>${this.callbacks.destinationFor?.(e) ? '<button type="button" data-album-mark-room>Tandai di denah</button>' : ''}<small>${esc(e.room)} · ${esc(e.timestamp)} · ${new Date(e.capturedAt).toLocaleDateString(displayLocale)}</small>${albumPicture(e.title)||rallyPicture(e.title)||ticketPicture(e.title)||batikPicture(e.title)||auctionPicture(e.title)||kitePicture(e.title)}${e.imageAvailable ? `<img src="${e.imageDataUrl}" alt="${esc(e.title)}"/>` : e.kind === 'photo' ? '<p class="lt21-photo-placeholder">Gambar tidak disimpan lagi. Catatan, hubungan, dan progres bukti tetap tersedia.</p>' : ''}<label>Catatan penyelidikan<textarea data-album-edit-note="${esc(JSON.stringify([e.runId, e.id]))}" maxlength="1200">${esc(note)}</textarea></label>${legacyReading}<div class="lt21-album-actions"><button type="button" data-album-save-note="${esc(e.id)}">Simpan catatan</button><button type="button" data-album-pin="${esc(e.id)}" aria-pressed="${e.pinned}">${e.pinned ? 'Lepas sematan' : 'Sematkan ke papan'}</button>${e.kind === 'photo' && e.imageAvailable ? `<button type="button" data-album-share-polaroid="${esc(e.id)}">📲 Bagikan Polaroid (+QR)</button><button type="button" data-album-delete="${esc(e.id)}">Hapus gambar saja</button>` : e.kind === 'note' ? `<button type="button" data-album-delete-note="${esc(e.id)}">Hapus catatan pribadi</button>` : ''}</div>
      <p data-album-edit-conflict class="lt21-album-warning" role="status" hidden></p>
      ${e.kind === 'photo' || e.kind === 'note' ? '<p data-album-delete-error class="lt21-album-warning" role="status" hidden></p>' : ''}
      ${this.deleteId === e.id ? `<section class="lt21-album-warning" role="alert"><p>${e.kind === 'photo' ? 'Hapus gambar ini dari perangkat? Catatan, hubungan, dan progres misi tetap ada.' : 'Hapus catatan pribadi beserta hubungan yang memakai catatan ini?'}</p><button type="button" data-album-confirm-delete="${esc(e.id)}">Ya, hapus ${e.kind === 'photo' ? 'gambar' : 'catatan'}</button><button type="button" data-album-cancel-delete>Batal</button></section>` : ''}</div>`;
  }
  private cancelDelete(): void {
    this.deleteId = null;
    this.reviewedPhoto = undefined;
    this.reviewedDelete = undefined;
    this.render();
    this.focusDeleteAction();
  }
  private focusDeleteAction(): void {
    const target = this.modal?.querySelector<HTMLButtonElement>('[data-album-delete], [data-album-delete-note]')
      ?? this.modal?.querySelector<HTMLButtonElement>('[data-album-back]')
      ?? this.modal?.querySelector<HTMLButtonElement>('[data-album-close]');
    target?.focus({ preventScroll: true });
  }
  private notify(ok: boolean, message: string): void { this.callbacks.onToast?.(ok ? message : this.store.lastWarning || 'Perubahan belum tersimpan.'); }
  private handleClick(event: MouseEvent): void {
    const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('button') : null;
    if (!button?.matches(writeControls)) {
      this.click(event);
      return;
    }
    if (this.pendingWrites.has(button)) return;
    const root = button.closest('form') ?? button.closest('.lt21-album-detail');
    const fields = [...(root?.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('input,select,textarea') ?? [])];
    const values = fields.map(field => field.value);
    this.pendingWrites.add(button);
    void this.store.write(() => {
      this.pendingWrites.delete(button);
      if (!this.modal?.contains(button) || fields.some((field, i) => field.value !== values[i])) return;
      this.click(event);
    });
  }
  private click(event: MouseEvent): void {
    const button = event.target instanceof Element ? event.target.closest<HTMLElement>('button') : null; if (!button) return;
    if (button.hasAttribute('data-album-mark-room') && this.selected) {
      const entry = this.store.get(this.selected);
      const room = entry && this.callbacks.destinationFor?.(entry);
      if (entry && room) { this.close(); this.callbacks.onMarkRoom?.(room, albumNote(entry)); }
      return;
    }
    if(button.hasAttribute('data-album-ghosts')){this.close();this.callbacks.onGhostNotebook?.();return;}
    if(button.hasAttribute('data-album-history')){this.close();this.callbacks.onMessages?.();return;}
    if(button.hasAttribute('data-album-deductions')){this.close();this.callbacks.onDeductions?.();return;}
    if (button.hasAttribute('data-album-close')) { this.close(); return; }
    const tab = button.dataset.albumTab; if (tab === 'album' || tab === 'board') { this.tab = tab; this.selected = null; this.render(); return; }
    if (button.hasAttribute('data-album-filter')) {
      const focused = document.activeElement === button;
      this.filterRun = !this.filterRun;
      this.render();
      if (focused) this.modal?.querySelector<HTMLButtonElement>('[data-album-filter]')?.focus({ preventScroll: true });
      return;
    }
    if (button.dataset.albumView) {
      this.selected = button.dataset.albumView;
      this.detailOpener = { id: this.selected, isAction: !!button.closest('.lt21-album-actions') };
      this.deleteId = null;
      this.render();
      this.modal?.querySelector<HTMLButtonElement>('[data-album-back]')?.focus();
      return;
    }
    if (button.hasAttribute('data-album-back')) { this.returnToList(); return; }
    if (button.dataset.albumSharePolaroid) {
      const entry = this.store.get(button.dataset.albumSharePolaroid);
      if (entry && entry.kind === 'photo' && entry.imageAvailable && entry.imageDataUrl) {
        trackCommercialEvent('album_polaroid_share', { anomaly: entry.hasAnomaly });
        void (async () => {
          const blob = await renderPolaroidShareBlob({
            imageDataUrl: entry.imageDataUrl!,
            floorLabel: entry.room,
            title: albumTitle(entry),
            timestamp: entry.timestamp,
            hasAnomaly: entry.hasAnomaly,
            lang: language,
            shareUrl: getPublicShareBase(),
          });
          if (!blob) return;
          const file = new File([blob], `polaroid-bukti-${entry.id.slice(0, 12)}.png`, { type: 'image/png' });
          try {
            if (navigator.canShare && navigator.canShare({ files: [file] })) {
              await navigator.share({
                title: 'Lembur Terakhir',
                text: text(`Bukti investigasi: ${albumTitle(entry)}`, `Investigation evidence: ${albumTitle(entry)}`),
                url: getPublicShareBase(),
                files: [file],
              });
              this.callbacks.onToast?.('📲 Kartu Polaroid (+QR) berhasil dibagikan!');
              return;
            }
          } catch { /* fallback to download */ }
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a'); a.href = url; a.download = `polaroid-bukti-${entry.id.slice(0, 12)}.png`; a.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          this.callbacks.onToast?.('📥 Kartu Polaroid (+QR) disimpan! Siap bagikan ke IG/TikTok/WA.');
        })();
      }
      return;
    }
    if (button.dataset.albumPin) {
      const id = button.dataset.albumPin;
      const focused = document.activeElement === button && this.tab === 'board' && !this.selected;
      this.notify(this.store.togglePinned(id, button.getAttribute('aria-pressed') === 'true'), 'Sematan diperbarui.');
      this.render();
      if (focused && this.modal) {
        const pin = [...this.modal.querySelectorAll<HTMLButtonElement>('[data-album-pin]')].find(el => el.dataset.albumPin === id);
        (pin ?? this.modal.querySelector<HTMLButtonElement>('[data-album-tab="board"]'))?.focus({ preventScroll: true });
      }
      return;
    }
    if (button.dataset.albumSaveNote) {
      const editor = this.modal?.querySelector<HTMLTextAreaElement>('[data-album-edit-note]');
      if (editor) {
        const saved = editor.value === editor.defaultValue || this.store.setNote(button.dataset.albumSaveNote, editor.value, 'player', this.renderedNote);
        if (saved) {
          editor.defaultValue = editor.value;
          this.renderedNote = this.store.get(button.dataset.albumSaveNote) ?? undefined;
          const warning = this.modal?.querySelector<HTMLElement>('[data-album-edit-conflict]');
          if (warning) warning.hidden = true;
        }
        else {
          const current = this.store.get(button.dataset.albumSaveNote);
          if (current) {
            this.render();
            this.modal?.querySelector<HTMLButtonElement>('[data-album-save-note]')?.focus({ preventScroll: true });
          } else this.returnToList();
          const warning = this.modal?.querySelector<HTMLElement>('[data-album-edit-conflict]');
          if (current && warning && this.store.lastWarning === ALBUM_CONFLICT_WARNING) {
            const savedNote = document.createElement('span');
            savedNote.translate = false;
            savedNote.textContent = albumNote(current) || '—';
            warning.textContent = ALBUM_CONFLICT_WARNING + ' Catatan tersimpan saat ini: ';
            warning.append(savedNote);
            warning.hidden = false;
            return;
          }
        }
        this.notify(saved, 'Catatan tersimpan.');
      }
      return;
    }
    if (button.hasAttribute('data-album-add-note')) {
      const form = button.closest('form')!;
      const text = form.querySelector<HTMLTextAreaElement>('[data-album-note-text]')!.value;
      const title = form.querySelector<HTMLInputElement>('[data-album-note-title]')!.value;
      const hasText = Boolean(text.trim());
      if (hasText && this.store.addNote(text, this.runId, title)) {
        form.reset();
        form.querySelector<HTMLElement>('[data-album-note-error]')!.hidden = true;
        this.callbacks.onToast?.('Catatan disematkan ke papan.');
        this.render();
      } else {
        const message = hasText ? this.store.lastWarning : 'Isi catatan terlebih dahulu.';
        const status = form.querySelector<HTMLElement>('[data-album-note-error]')!;
        status.textContent = message;
        status.hidden = false;
        this.callbacks.onToast?.(message);
      }
      return;
    }
    if (button.hasAttribute('data-album-connect')) {
      const form = button.closest('form')!;
      const { from, to, label } = readLinkDraft(form);
      const unavailable = form.querySelector('option:checked:disabled');
      const result = unavailable ? { ok: false, message: LINK_VIEW_WARNING } as const : this.store.saveConnection(from, to, label, this.boardLinks);
      if (result.ok) {
        this.callbacks.onToast?.('Hubungan bukti tersimpan.');
        this.render(true);
      } else {
        if (result.message === ALBUM_CONFLICT_WARNING) this.render();
        const status = this.modal?.querySelector<HTMLElement>('[data-album-link-error]');
        if (status) {
          status.textContent = result.message;
          status.hidden = false;
        }
        this.callbacks.onToast?.(result.message);
      }
      return;
    }
    if (button.dataset.albumUnlink) {
      const id = button.dataset.albumUnlink;
      this.notify(this.store.removeConnection(id, this.boardLinks.find(link => link.id === id)), 'Hubungan dihapus.');
      this.render();
      return;
    }
    if (button.dataset.albumDelete || button.dataset.albumDeleteNote) {
      this.deleteId = button.dataset.albumDelete || button.dataset.albumDeleteNote || null;
      this.reviewedPhoto = button.dataset.albumDelete ? this.store.get(button.dataset.albumDelete)?.imageDataUrl : undefined;
      this.reviewedDelete = button.dataset.albumDeleteNote ? this.store.snapshot() : undefined;
      this.render();
      this.modal?.querySelector<HTMLButtonElement>('[data-album-confirm-delete]')?.focus();
      return;
    }
    if (button.hasAttribute('data-album-cancel-delete')) { this.cancelDelete(); return; }
    if (button.dataset.albumConfirmDelete) {
      const id = button.dataset.albumConfirmDelete;
      if (id !== this.deleteId || id !== this.selected) return;
      const kind = this.store.get(id)?.kind;
      if (kind !== 'note' && kind !== 'photo') {
        this.cancelDelete();
        return;
      }
      const ok = kind === 'photo' ? this.store.deletePhoto(id, this.reviewedPhoto) : this.store.deleteEvidence(id, this.reviewedDelete);
      this.deleteId = null;
      this.reviewedPhoto = undefined;
      this.reviewedDelete = undefined;
      if ((ok && kind === 'note') || !this.store.get(id)) this.returnToList();
      else this.render();
      const status = !ok ? this.modal?.querySelector<HTMLElement>('[data-album-delete-error]') : null;
      if (status) {
        status.hidden = false;
        status.textContent = this.store.lastWarning;
        this.focusDeleteAction();
      } else this.notify(ok, 'Perubahan tersimpan. Progres permainan tetap dipertahankan.');
    }
  }
}
