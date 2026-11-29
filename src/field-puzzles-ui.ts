import { getFieldPuzzleSummary, type FieldPuzzleId, type FieldPuzzlesState } from './field-puzzles';

/** Instructions only: journal/help cannot collect, press or deliver anything remotely. */
export class FieldPuzzlesUI {
  private modal: HTMLElement | null = null;
  private id: FieldPuzzleId | null = null;
  private signature = '';
  private previous: HTMLElement | null = null;
  constructor(private callbacks: { onModalChange(open: boolean): void }) {
    document.addEventListener('keydown', (event) => {
      if (!this.modal) return;
      if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); this.close(); }
      else if (event.key === 'Tab') { event.preventDefault(); event.stopImmediatePropagation(); (this.modal.querySelector('button') as HTMLButtonElement).focus(); }
    }, true);
  }
  isOpen(): boolean { return this.modal !== null; }
  open(id: FieldPuzzleId, state: FieldPuzzlesState): void {
    if (this.modal || document.querySelector('[role="dialog"],.lt-laptop-overlay,.lt-boss-overlay,.lt-dossier-overlay')) return;
    this.id = id; this.previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const modal = document.createElement('div'); modal.id = 'lt-field-help'; modal.className = 'interactive-ui';
    modal.style.cssText = 'position:absolute;inset:0;z-index:114;background:#08150ee8;display:grid;place-items:center;padding:max(15px,var(--safe-top,0px)) max(15px,var(--safe-right,0px)) max(15px,var(--safe-bottom,0px)) max(15px,var(--safe-left,0px));pointer-events:auto;color:#cdd9be;font:12px/1.9 monospace';
    modal.innerHTML = '<section role="dialog" aria-modal="true" aria-labelledby="lt-field-title" style="width:min(550px,100%);max-height:calc(100dvh - max(30px, var(--safe-top, 0px) + var(--safe-bottom, 0px)));overflow:auto;overscroll-behavior:contain;touch-action:pan-y;-webkit-overflow-scrolling:touch;border:1px solid #7e9871;border-radius:7px;padding:23px;background:#1d3525"><h2 id="lt-field-title" style="font-size:22px;margin:0 0 16px"></h2><p data-field-objective role="status"></p><ol data-field-steps></ol><p data-field-carry></p><p data-field-reward></p><p>Semua langkah dilakukan pada objek 3D di ruangan. Kaset dan formulir yang berpindah karena tindakanmu merupakan progres puzzle, bukan bukti anomali. Kedua puzzle ini opsional dan tidak mengunci pintu keluar.</p><button type="button" style="min-height:44px;padding:9px 18px;background:#bdcba0;color:#233c29;border:1px solid #a5b585;border-radius:5px;font:700 12px monospace;cursor:pointer">Kembali [Esc]</button></section>';
    this.modal = modal; (document.getElementById('ui-root') || document.body).appendChild(modal);
    modal.addEventListener('pointerdown', (e) => e.stopPropagation());
    modal.addEventListener('click', (e) => { if (e.target === modal) this.close(); });
    modal.querySelector('button')!.addEventListener('click', () => this.close()); this.update(state); this.callbacks.onModalChange(true);
    (modal.querySelector('button') as HTMLButtonElement).focus({ preventScroll: true });
  }
  update(state: FieldPuzzlesState): void {
    if (!this.modal || !this.id) return;
    const summary = getFieldPuzzleSummary(state, this.id), signature = JSON.stringify(summary); if (signature === this.signature) return; this.signature = signature;
    this.modal.querySelector('#lt-field-title')!.textContent = summary.title;
    this.modal.querySelector('[data-field-objective]')!.textContent = summary.objective;
    const steps = this.modal.querySelector('[data-field-steps]')!; steps.replaceChildren(...summary.steps.map((step) => { const li = document.createElement('li'); li.textContent = step; return li; }));
    this.modal.querySelector('[data-field-carry]')!.textContent = summary.carried ? `Dibawa: ${summary.carried}` : summary.outcome ?? '';
    this.modal.querySelector('[data-field-reward]')!.textContent = summary.rewardLabel;
  }
  close(): void { if (!this.modal) return; this.modal.remove(); this.modal = null; this.id = null; this.signature = ''; if (this.previous?.isConnected) this.previous.focus({ preventScroll: true }); this.previous = null; this.callbacks.onModalChange(false); }
}
