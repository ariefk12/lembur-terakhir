import type { HotelState } from './hotel-case';
import { shutterKeyProfile, type ShutterAction, type ShutterCommand } from './hotel-shutter-case';

export interface ShutterUIContext { state: HotelState; active: boolean; location?: string }
interface ShutterUICallbacks { onAction(command: ShutterCommand): void; onModalChange(open: boolean): void }
const escapeHtml = (text: string) => text.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const depths = ['Utuh', 'Sedang', 'Dalam'];

/** The silhouette matches the five physical cuts on the key mesh at the workbench. */
export function shutterKeySilhouette(teeth: readonly number[], material: string, impression = false): string {
  const points = ['90,48'];
  for (let i = 0; i < 5; i++) {
    const x = 108 + i * 34, y = 48 + Math.max(0, Math.min(2, teeth[i] ?? 0)) * 11;
    points.push(`${x},48`, `${x},${y}`, `${x + 24},${y}`, `${x + 24},48`);
  }
  points.push('300,48', '312,60', '300,76', '90,76');
  const color = impression ? '#aebdb3' : material === 'brass' ? '#d5b661' : '#a0b6bb';
  const title = impression ? 'Cetakan lima takik pada kunci asli' : 'Bentuk kunci yang sedang dikikir';
  return `<svg viewBox="0 0 330 108" role="img" aria-label="${title}" data-shutter-key-shape="${impression ? 'profile' : 'blank'}"><title>${title}</title><circle cx="56" cy="62" r="32" fill="${color}" stroke="#e4dcb6" stroke-width="2"/><rect x="77" y="48" width="20" height="28" fill="${color}"/><polygon points="${points.join(' ')}" fill="${color}" stroke="#e4dcb6" stroke-width="2"/><circle cx="53" cy="62" r="13" fill="#132b25" stroke="#718e80" stroke-width="2"/>${teeth.map((_, i) => `<text x="${120 + i * 34}" y="100" text-anchor="middle" fill="#d1d9c3" font-size="12">${i + 1}</text>`).join('')}</svg>`;
}

/** Only the bench is modal. The actual service lock is tried in the world after closing it. */
export class ShutterUI {
  private context: ShutterUIContext | null = null;
  private modal: HTMLElement | null = null;
  private renderKey = '';
  private message = '';
  private previousFocus: HTMLElement | null = null;

  constructor(private callbacks: ShutterUICallbacks) {
    document.addEventListener('keydown', event => {
      if (!this.modal) return;
      if (event.key === 'Escape') {
        event.preventDefault(); event.stopImmediatePropagation(); this.close();
      } else if (event.key === 'Tab') {
        const buttons = [...this.modal.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')].filter(node => node.getClientRects().length);
        const first = buttons[0], last = buttons[buttons.length - 1];
        if (!this.modal.contains(document.activeElement)) { event.preventDefault(); (event.shiftKey ? last : first)?.focus(); }
        else if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    }, true);
  }

  private install(): void {
    if (document.getElementById('lt32-shutter-style')) return;
    const style = document.createElement('style'); style.id = 'lt32-shutter-style';
    style.textContent = `
      #lt32-shutter-modal{position:fixed;inset:0;z-index:1906;display:grid;align-items:center;justify-items:end;padding:12px;background:linear-gradient(90deg,#06130f20,#06130f72);color:#e8dfbc;font:13px/1.5 monospace;box-sizing:border-box}
      #lt32-shutter-modal *{box-sizing:border-box}#lt32-shutter-modal article{width:min(600px,56vw);max-height:calc(100dvh - 24px);overflow:auto;overscroll-behavior:contain;touch-action:pan-y;background:#17342af2;border:1px solid #b8b187;padding:17px;border-radius:5px}
      #lt32-shutter-modal header{display:flex;align-items:center;justify-content:space-between;gap:10px;position:sticky;top:-17px;z-index:1;padding:5px 0;background:#17342a}#lt32-shutter-modal header button{flex:0 0 44px;font-size:18px}#lt32-shutter-modal h2{font-size:20px;margin:0}#lt32-shutter-modal h3{font-size:13px;margin:0}#lt32-shutter-modal p{margin:8px 0}#lt32-shutter-modal small{color:#c7d1b7}
      #lt32-shutter-modal button{font:inherit;min-height:44px;padding:8px;border:1px solid #8f9e78;border-radius:4px;background:#2a4b39;color:#f0e3b7;cursor:pointer;touch-action:manipulation}
      #lt32-shutter-modal button:disabled{opacity:.45;cursor:default}#lt32-shutter-modal button[aria-pressed=true]{outline:2px solid #f1d58f;outline-offset:-3px;background:#456347}#lt32-shutter-modal button:focus-visible{outline:2px solid #ffe0a0;outline-offset:2px}
      #lt32-shutter-modal .shutter32-shapes{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin:10px 0}#lt32-shutter-modal .shutter32-shape{border:1px solid #708871;border-radius:4px;padding:8px;background:#132b25}#lt32-shutter-modal svg{display:block;width:100%;height:auto}
      #lt32-shutter-modal .shutter32-empty{min-height:100px;display:grid;place-items:center;color:#bac9b2;text-align:center}#lt32-shutter-modal .shutter32-blanks,#lt32-shutter-modal .shutter32-bottom{display:flex;flex-wrap:wrap;gap:7px;margin:9px 0}#lt32-shutter-modal .shutter32-blanks button{flex:1}
      #lt32-shutter-modal .shutter32-teeth{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px;margin:10px 0}#lt32-shutter-modal .shutter32-teeth button{padding:7px 3px;min-width:0;font-size:11px}#lt32-shutter-modal .shutter32-teeth b,#lt32-shutter-modal .shutter32-teeth span{display:block}#lt32-shutter-modal .shutter32-teeth small{display:block;font-size:10px}
      #lt32-shutter-modal [data-shutter-message]{border-left:3px solid #bfb379;padding-left:9px;white-space:pre-line;min-height:1.5em}#lt32-shutter-modal [data-shutter-message]:empty{display:none}#lt32-shutter-modal .shutter32-ready{color:#c5dfac}
      body.lt-comfort-large-text #lt32-shutter-modal{font-size:16px}body.lt-comfort-large-touch #lt32-shutter-modal button{min-height:48px}
      @media(max-width:640px){#lt32-shutter-modal{padding:8px;font-size:12px;align-items:end;background:linear-gradient(#06130f08,#06130f80)}#lt32-shutter-modal article{width:100%;padding:12px;max-height:68dvh}#lt32-shutter-modal h2{font-size:18px}#lt32-shutter-modal .shutter32-shapes{gap:6px}#lt32-shutter-modal .shutter32-shape{padding:6px}#lt32-shutter-modal svg{height:76px}#lt32-shutter-modal .shutter32-empty{min-height:76px}}
      @media(max-height:500px) and (orientation:landscape){#lt32-shutter-modal{padding:6px;font-size:12px}#lt32-shutter-modal article{width:min(570px,68vw);max-height:calc(100dvh - 12px);padding:10px}#lt32-shutter-modal .shutter32-shapes{grid-template-columns:1fr 1fr;margin:6px 0}#lt32-shutter-modal svg{height:75px}#lt32-shutter-modal .shutter32-empty{min-height:75px}}
    `;
    document.head.append(style);
  }

  update(context: ShutterUIContext): void { this.context = context; if (this.modal) this.render(); }

  open(panel: 'bench' = 'bench'): void {
    if (panel !== 'bench' || !this.context?.state.shutter) return;
    this.install(); this.message = ''; this.renderKey = '';
    if (!this.modal) {
      this.previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      this.modal = document.createElement('div'); this.modal.id = 'lt32-shutter-modal'; this.modal.className = 'interactive-ui';
      this.modal.setAttribute('role', 'dialog'); this.modal.setAttribute('aria-modal', 'true'); this.modal.setAttribute('aria-label', 'Meja pembentuk kunci');
      this.modal.addEventListener('pointerdown', event => event.stopPropagation());
      this.modal.addEventListener('click', event => {
        const button = (event.target as Element).closest<HTMLButtonElement>('button'); if (!button || button.disabled) return;
        if (button.hasAttribute('data-shutter-close')) this.close();
        else if (button.dataset.shutterAction) this.callbacks.onAction({kind:'shutter', action:button.dataset.shutterAction as ShutterAction});
      });
      document.body.append(this.modal); this.callbacks.onModalChange(true);
    }
    this.render(); this.modal.querySelector<HTMLButtonElement>('[data-shutter-close]')?.focus({preventScroll:true});
  }

  private render(): void {
    if (!this.modal || !this.context?.state.shutter) return;
    const state = this.context.state, key = state.shutter.key, ready = key.tested;
    const renderKey = JSON.stringify([key, state.seed, this.message]); if (renderKey === this.renderKey) return;
    const focusedButton = this.modal.querySelector<HTMLButtonElement>(':focus');
    const focused = focusedButton?.dataset.shutterAction, focusedClose = focusedButton?.hasAttribute('data-shutter-close');
    const scrollTop = this.modal.querySelector('article')?.scrollTop ?? 0;
    this.renderKey = renderKey;
    const profile = key.impression ? shutterKeySilhouette(shutterKeyProfile(state.seed), 'brass', true) + '<small>Bekas kuningan. Cocokkan bentuk kelima takik dari kiri.</small>' : '<div class="shutter32-empty">Cetakan belum dibawa.<br>Periksa sisi dalam pintu rol.</div>';
    const current = key.blank !== 'none' ? shutterKeySilhouette(key.teeth, key.blank) + `<small>${key.blank === 'brass' ? 'Kuningan' : 'Baja'} · ${ready ? 'Sudah cocok di pintu servis' : 'Belum teruji di pintu servis'}</small>` : '<div class="shutter32-empty">Pilih blanko setelah mengambil cetakan.</div>';
    const teeth = key.teeth.map((depth, index) => `<button type="button" data-shutter-action="file${index}" ${key.blank === 'none' || ready || depth >= 2 ? 'disabled' : ''} aria-label="Kikir takik ${index + 1}, saat ini ${depths[depth].toLowerCase()}"><b>Takik ${index + 1}</b><span>${depths[depth]}</span><small>${depth >= 2 ? 'Batas kikir' : 'Kikir ↓'}</small></button>`).join('');
    this.modal.innerHTML = `<article><header><h2>Meja pembentuk kunci</h2><button type="button" data-shutter-close aria-label="Tutup meja pembentuk kunci">×</button></header><p>Bandingkan cetakan dengan blanko. Setiap kikiran memperdalam satu takik. Jika terlalu dalam, ambil blanko baru.</p><div class="shutter32-shapes"><section class="shutter32-shape"><h3>Cetakan dari pintu</h3>${profile}</section><section class="shutter32-shape"><h3>Kunci di ragum</h3>${current}</section></div><div class="shutter32-blanks"><button type="button" data-shutter-action="blankBrass" aria-pressed="${key.blank === 'brass'}" ${!key.impression || ready ? 'disabled' : ''}>Blanko kuningan</button><button type="button" data-shutter-action="blankSteel" aria-pressed="${key.blank === 'steel'}" ${!key.impression || ready ? 'disabled' : ''}>Blanko baja</button></div><div class="shutter32-teeth">${teeth}</div><div class="shutter32-bottom"><button type="button" data-shutter-action="resetKey" ${key.blank === 'none' || ready ? 'disabled' : ''}>Ambil blanko baru</button></div><p ${ready ? 'class="shutter32-ready"' : ''}>${ready ? '✓ Kunci telah cocok. Pintu servis menuju halaman pagi sudah terbuka.' : key.impression ? 'Selesai mengikir? Bawa kunci ke lubang kunci pintu servis untuk mencobanya. Blanko salah dapat diganti tanpa kehilangan cetakan.' : 'Cetakan ada di sisi dalam pintu rol. Gunakan dongkrak dan penjepit sebelum merunduk melewatinya.'}</p><p data-shutter-message role="status" aria-live="polite">${escapeHtml(this.message)}</p><button type="button" data-shutter-close>Kembali ke bengkel</button></article>`;
    this.modal.querySelector('article')!.scrollTop = scrollTop;
    const restoreFocus = focused ? this.modal.querySelector<HTMLButtonElement>(`[data-shutter-action="${focused}"]:not(:disabled)`) : null;
    if (restoreFocus) restoreFocus.focus({preventScroll:true});
    else if (focused || focusedClose) this.modal.querySelector<HTMLButtonElement>('[data-shutter-close]')?.focus({preventScroll:true});
  }

  setMessage(message: string): void { this.message = message; if (this.modal) this.render(); }
  isOpen(): boolean { return this.modal !== null; }
  close(): void {
    if (!this.modal) return;
    this.modal.remove(); this.modal = null; this.renderKey = ''; this.callbacks.onModalChange(false);
    if (this.previousFocus?.isConnected) this.previousFocus.focus({preventScroll:true});
  }
  reset(): void { this.close(); this.context = null; this.message = ''; this.renderKey = ''; }
}
