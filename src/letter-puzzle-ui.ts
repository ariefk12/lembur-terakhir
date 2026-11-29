import { LETTER_BACK_TEXT, LETTER_FRONT_LINES, type LetterPieceId, type LetterPuzzleAction, type LetterPuzzleState } from './letter-puzzle';

const fragments = ['SURA', 'T TER', 'AKHI', 'R · L', 'ARAS'];
const positions = ['paling kiri', 'kiri tengah', 'tengah', 'kanan tengah', 'paling kanan'];
const escapeHtml = (text: string) => text.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]!));

export class LetterPuzzleUI {
  private modal: HTMLElement | null = null;
  private state: LetterPuzzleState | null = null;
  private focusBefore: HTMLElement | null = null;
  private texture: HTMLCanvasElement;
  private thumbnails = new Map<string, string>();

  constructor(private callbacks: { onAction(action: LetterPuzzleAction): void; onModalChange(open: boolean): void }) {
    this.texture = document.createElement('canvas');
    this.texture.width = 900; this.texture.height = 340;
    this.drawLetter();
    const style = document.createElement('style');
    style.textContent = `
      .lt24-letter-modal{position:fixed;inset:0;z-index:2300;display:grid;place-items:center;padding:14px;background:#071713ed;pointer-events:auto;color:#e2e6cd;font:12px/1.7 monospace}
      .lt24-letter-card{box-sizing:border-box;width:min(850px,100%);max-height:calc(100dvh - 28px);overflow:auto;overscroll-behavior:contain;padding:20px;border:1px solid #aeb48e;border-radius:7px;background:#18382d}
      .lt24-letter-card *{box-sizing:border-box}.lt24-letter-card header{display:flex;justify-content:space-between;align-items:center;gap:12px}.lt24-letter-card h2{font-size:22px;color:#ecd8ac;margin:0}.lt24-letter-card h3{font-size:13px;margin:15px 0 7px}.lt24-letter-card p{margin:8px 0}.lt24-letter-card button{min-height:40px;padding:8px 10px;border:1px solid #819a79;border-radius:4px;background:#294e38;color:#eee4c6;cursor:pointer;font:11px monospace}.lt24-letter-card button[aria-pressed=true]{border-color:#f1d392;background:#6e6740}.lt24-letter-card button:focus-visible{outline:2px solid #f1d392;outline-offset:2px}.lt24-letter-card button:disabled{opacity:.5;cursor:default}
      .lt24-letter-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}.lt24-letter-piece{min-width:0;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px}.lt24-letter-piece img{display:block;width:100%;height:auto;aspect-ratio:1;object-fit:contain}.lt24-letter-piece small{font-size:10px}.lt24-letter-slot{min-height:130px}.lt24-letter-slot img{width:100%;height:auto;aspect-ratio:1;object-fit:contain}.lt24-letter-slot span{display:block;font-size:9px;line-height:1.4}.lt24-letter-controls{display:flex;flex-wrap:wrap;gap:7px;margin-top:10px}.lt24-letter-preview{display:flex;gap:12px;align-items:center;margin-top:12px;padding:10px;background:#244931}.lt24-letter-preview img{width:125px;max-width:35%;aspect-ratio:1;object-fit:contain}.lt24-letter-message{padding:10px;border:1px solid #8d9874;background:#283f2b}.lt24-letter-back{padding:18px;border:1px solid #8f7950;background:#d2c6a1;color:#3b3a2c;font:15px/1.8 Georgia,serif}.lt24-letter-complete{width:100%;height:auto;display:block}
      @media(max-width:640px){.lt24-letter-card{padding:13px}.lt24-letter-card h2{font-size:18px}.lt24-letter-grid{gap:4px}.lt24-letter-card button{padding:6px;font-size:10px}.lt24-letter-slot{min-height:103px}.lt24-letter-piece small{font-size:8px}.lt24-letter-preview{gap:8px;font-size:11px}.lt24-letter-preview img{width:110px}.lt24-letter-back{font-size:14px;padding:12px}.lt24-letter-card p{font-size:11px}}
      @media(max-height:500px){.lt24-letter-modal{padding:7px}.lt24-letter-card{max-height:calc(100dvh - 14px)}.lt24-letter-piece img{max-height:90px}.lt24-letter-slot{min-height:105px}.lt24-letter-slot img{max-height:80px}}
    `;
    document.head.append(style);
    document.addEventListener('keydown', event => {
      if (!this.modal) return;
      if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); this.close(); }
      if (event.key === 'Tab') this.trapFocus(event);
    }, true);
  }
  private drawLetter() {
    const context = this.texture.getContext('2d')!;
    context.fillStyle = '#d8c9a4'; context.fillRect(0, 0, 900, 340);
    context.strokeStyle = '#b4a581'; context.lineWidth = 2;
    for (const y of [115, 218]) { context.beginPath(); context.moveTo(0, y); context.lineTo(900, y); context.stroke(); }
    context.strokeStyle = '#6d8b6c'; context.lineWidth = 8;
    context.beginPath(); context.arc(448, 200, 125, 0, Math.PI * 2); context.stroke();
    context.strokeStyle = '#91a17e'; context.lineWidth = 2;
    context.beginPath(); context.arc(448, 200, 114, 0, Math.PI * 2); context.stroke();
    context.fillStyle = '#716747'; context.textAlign = 'center'; context.font = 'bold 38px Georgia';
    fragments.forEach((text, index) => context.fillText(text, index * 180 + 90, 55, 170));
    context.font = '29px Georgia'; context.fillStyle = '#443d2d';
    LETTER_FRONT_LINES.slice(1).forEach((line, index) => context.fillText(line, 450, 105 + index * 56, 850));
    context.fillStyle = '#5d795a'; context.font = 'bold 22px monospace'; context.fillText('DITERIMA 23.57', 448, 310);
    context.fillStyle = '#756a4c';
    for (let x = 8; x < 895; x += 14) context.fillRect(x, 7 + (x % 3), 5, 2);
  }
  private pieceImage(piece: LetterPieceId, rotation: number): string {
    const key = `${piece}:${rotation}`;
    if (this.thumbnails.has(key)) return this.thumbnails.get(key)!;
    const canvas = document.createElement('canvas'); canvas.width = 390; canvas.height = 390;
    const context = canvas.getContext('2d')!;
    context.translate(195, 195); context.rotate(rotation * Math.PI / 2);
    context.drawImage(this.texture, piece * 180, 0, 180, 340, -90, -170, 180, 340);
    // Uneven edges make the five separate scraps visible against the sorting table.
    context.strokeStyle = '#977f56'; context.lineWidth = 3;
    context.beginPath(); context.moveTo(-90, -170);
    for (let y = -150; y <= 170; y += 20) context.lineTo(-90 + (y % 40 ? 4 : 0), y);
    context.moveTo(90, -170);
    for (let y = -150; y <= 170; y += 20) context.lineTo(90 - (y % 40 ? 0 : 4), y);
    context.stroke();
    const value = canvas.toDataURL(); this.thumbnails.set(key, value); return value;
  }
  isOpen() { return this.modal !== null; }
  open(state: LetterPuzzleState) {
    if (this.modal) return;
    this.state = state;
    this.focusBefore = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.modal = document.createElement('div'); this.modal.className = 'lt24-letter-modal interactive-ui'; this.modal.id = 'lt24-letter-puzzle';
    (document.getElementById('ui-root') || document.body).append(this.modal);
    this.modal.addEventListener('pointerdown', event => event.stopPropagation());
    this.modal.addEventListener('click', event => this.handleClick(event));
    this.render('Pilih potongan, putar tulisan sampai tegak, lalu tempatkan. Cap bulat dan garis lipatan membantu menyambung sobekan.');
    this.callbacks.onModalChange(true);
    this.modal.querySelector<HTMLButtonElement>('[data-letter-close]')?.focus();
  }
  update(state: LetterPuzzleState, message = '') {
    this.state = state;
    if (this.modal) this.render(message);
  }
  close() {
    if (!this.modal) return;
    this.modal.remove(); this.modal = null;
    this.callbacks.onModalChange(false);
    if (this.focusBefore?.isConnected) this.focusBefore.focus();
  }
  private handleClick(event: MouseEvent) {
    const target = (event.target as Element).closest<HTMLElement>('button');
    if (!target) return;
    if (target.hasAttribute('data-letter-close')) { this.close(); return; }
    let action: LetterPuzzleAction;
    if (target.dataset.letterPiece !== undefined) action = { type: 'select', piece: Number(target.dataset.letterPiece) as LetterPieceId };
    else if (target.dataset.letterSlot !== undefined) action = { type: 'place', slot: Number(target.dataset.letterSlot) };
    else if (target.dataset.letterRotate) action = { type: 'rotate', direction: Number(target.dataset.letterRotate) as -1 | 1 };
    else if (target.hasAttribute('data-letter-unplace')) action = { type: 'unplace' };
    else if (target.hasAttribute('data-letter-verify')) action = { type: 'verify' };
    else if (target.hasAttribute('data-letter-flip')) action = { type: 'flip' };
    else action = { type: 'hint' };
    this.callbacks.onAction(action);
  }
  private render(message: string) {
    if (!this.modal || !this.state) return;
    const state = this.state;
    const focus = document.activeElement instanceof HTMLElement && this.modal.contains(document.activeElement) ? document.activeElement : null;
    const focusAttribute = focus ? [...focus.attributes].find(attribute => attribute.name.startsWith('data-letter-')) : undefined;
    const selected = state.selected;
    const visibleMessage = state.face === 'back' && message === LETTER_BACK_TEXT ? '' : message;
    const pieces = ([3, 0, 4, 1, 2] as LetterPieceId[]).map(piece => `<button type="button" class="lt24-letter-piece" data-letter-piece="${piece}" aria-pressed="${selected === piece}" aria-label="Potongan ${fragments[piece]}, arah ${state.rotations[piece] * 90} derajat"><img alt="Sobekan bertuliskan ${fragments[piece]}" src="${this.pieceImage(piece, state.rotations[piece])}"><small>${state.slots.includes(piece) ? 'Pada surat' : 'Di baki'}</small></button>`).join('');
    const slots = state.slots.map((piece, slot) => `<button type="button" class="lt24-letter-slot" data-letter-slot="${slot}" aria-label="Tempat ${positions[slot]}" ${state.solved ? 'disabled' : ''}>${piece === null ? '<span>Tempatkan<br>potongan</span>' : `<img alt="Potongan ${fragments[piece]}" src="${this.pieceImage(piece, state.rotations[piece])}">`}<span>${positions[slot]}</span></button>`).join('');
    const back = state.face === 'back' ? `<article class="lt24-letter-back"><p>${escapeHtml(LETTER_BACK_TEXT)}</p></article>` : state.solved ? `<img class="lt24-letter-complete" alt="Surat Laras utuh dengan cap dan garis lipatan tersambung" src="${this.texture.toDataURL()}"><p>${LETTER_FRONT_LINES.slice(1).join(' ')}</p>` : `<div class="lt24-letter-grid" aria-label="Lima tempat pada lembar surat">${slots}</div>`;
    this.modal.innerHTML = `<section class="lt24-letter-card" role="dialog" aria-modal="true" aria-labelledby="lt24-letter-title"><header><h2 id="lt24-letter-title">Surat Laras yang Tercabik</h2><button type="button" data-letter-close aria-label="Tutup meja surat">✕</button></header><p>Satukan tepi huruf, cap bulat, dan lipatan mendatar. Periksa susunan sebelum membalik lembar.</p>${back}${!state.solved ? `<h3>Baki potongan</h3><div class="lt24-letter-grid">${pieces}</div>` : ''}${selected !== null && !state.solved ? `<div class="lt24-letter-preview"><img alt="Potongan pilihan dalam ukuran lebih besar" src="${this.pieceImage(selected, state.rotations[selected])}"><p>Potongan bertuliskan <strong>${fragments[selected]}</strong> dipilih. Ketuk tempat di lembar surat untuk memindahkannya.</p></div>` : ''}<div class="lt24-letter-controls">${!state.solved ? `<button type="button" data-letter-rotate="-1" ${selected === null ? 'disabled' : ''}>↶ Putar kiri</button><button type="button" data-letter-rotate="1" ${selected === null ? 'disabled' : ''}>Putar kanan ↷</button><button type="button" data-letter-unplace ${selected === null ? 'disabled' : ''}>Kembali ke baki</button><button type="button" data-letter-verify>Periksa sambungan</button>` : `<button type="button" data-letter-flip>${state.face === 'front' ? 'Balik dan baca penerima' : 'Lihat sisi depan'}</button>`}<button type="button" data-letter-hint>Bantuan (${state.hints}/3)</button></div>${visibleMessage ? `<p class="lt24-letter-message" role="status">${escapeHtml(visibleMessage)}</p>` : ''}</section>`;
    if (focusAttribute) {
      const selector = focusAttribute.name === 'data-letter-verify' && state.solved
        ? '[data-letter-flip]'
        : `[${focusAttribute.name}="${focusAttribute.value}"]`;
      this.modal.querySelector<HTMLButtonElement>(selector)?.focus({ preventScroll: true });
    }
  }
  private trapFocus(event: KeyboardEvent) {
    if (!this.modal) return;
    const buttons = [...this.modal.querySelectorAll<HTMLButtonElement>('button:not([disabled])')];
    const first = buttons[0], last = buttons[buttons.length - 1];
    if (!this.modal.contains(document.activeElement)) { event.preventDefault(); first?.focus(); }
    else if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    event.stopPropagation();
  }
}
