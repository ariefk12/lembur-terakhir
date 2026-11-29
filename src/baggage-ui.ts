import { renderJourneyMap } from './journey-map';
import type { BaggageAction, BaggageState, BagId } from './baggage-case';
import { baggageObjective, baggageLabel } from './baggage-case';

const esc = (value: string) => value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]!));
export type BaggagePanel = 'notes' | 'inspect' | 'conveyor' | 'scale' | 'manifest' | 'delivery' | 'receipt' | 'demo';
export interface BaggageUIContext {
  state: BaggageState;
  active: boolean;
  location: string;
  carried: BagId | null;
  bag?: BagId;
}

/** The same physical actions are used by E and the touch controls. */
export class BaggageUI {
  private hud: HTMLElement | null = null;
  private modal: HTMLElement | null = null;
  private context: BaggageUIContext | null = null;
  private panel: BaggagePanel | null = null;
  private selected: BagId | null = null;
  private message = '';
  private hudKey = '';
  constructor(private callbacks: {
    onAction(action: BaggageAction): void;
    onExit(): void;
    onModalChange?(open: boolean): void;
    onInspect?(bag: BagId): void;
    onDrop?(): void;
  }) {
    document.addEventListener('keydown', event => {
      if (event.target instanceof Element && event.target.closest('input,textarea,select,[contenteditable="true"]')) return;
      if (this.modal && (event.key === 'Escape' || event.code === 'KeyI')) {
        event.preventDefault(); event.stopImmediatePropagation(); this.close(); return;
      }
      if (this.modal && event.key === 'Tab') {
        const buttons = [...this.modal.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
        const first = buttons[0], last = buttons[buttons.length - 1];
        if (!this.modal.contains(document.activeElement)) { event.preventDefault(); (event.shiftKey ? last : first)?.focus(); }
        else if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
        return;
      }
      if (this.context?.active && !this.modal && !event.repeat && event.code === 'KeyI') {
        event.preventDefault(); event.stopImmediatePropagation(); this.open('notes');
      }
    }, true);
  }
  private ensureHUD(): void {
    if (!document.getElementById('lt26-baggage-style')) {
      const style = document.createElement('style'); style.id = 'lt26-baggage-style';
      style.textContent = `
        body.is-baggage26 :is(.lt-minimap-card,.lt-checklist-card){display:none!important}
        #lt26-baggage-hud[hidden],#lt26-baggage-modal[hidden]{display:none!important}
        #lt26-baggage-hud{position:fixed;left:12px;top:90px;z-index:38;width:min(310px,calc(100vw - 24px));padding:12px;background:#142b2aee;color:#e4ddbc;border:1px solid #9eab86;border-radius:6px;font:11px/1.6 monospace;box-sizing:border-box}
        #lt26-baggage-hud strong{display:block;font-size:13px}#lt26-baggage-hud p{margin:7px 0;white-space:pre-line}#lt26-baggage-hud .baggage-actions{display:flex;flex-wrap:wrap;gap:6px}
        #lt26-baggage-hud button,#lt26-baggage-modal button{font:inherit;color:#f0dfae;background:#2a4b40;border:1px solid #a6ae86;padding:8px 10px;min-height:44px;border-radius:4px;cursor:pointer}#lt26-baggage-modal button:disabled{opacity:.5}#lt26-baggage-modal button[aria-pressed=true]{background:#6e754a}
        #lt26-baggage-modal{position:fixed;inset:0;z-index:1900;background:#061511e8;padding:12px;display:grid;place-items:center;color:#e5dfc5;font:13px/1.65 monospace;box-sizing:border-box}
        #lt26-baggage-modal *{box-sizing:border-box}#lt26-baggage-modal article{width:min(660px,100%);max-height:calc(100dvh - 24px);overflow:auto;background:#17342d;border:1px solid #abaf83;padding:20px}#lt26-baggage-modal h2{font-size:20px;margin:0 0 12px}#lt26-baggage-modal p{white-space:pre-line}#lt26-baggage-modal .baggage-buttons{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}#lt26-baggage-modal .baggage-message{border-left:3px solid #d4be80;padding:6px 12px}
        #lt26-baggage-modal .bag-preview{height:150px;display:grid;place-items:center;perspective:550px}#lt26-baggage-modal .bag-model{width:115px;height:85px;background:#887356;border:6px solid #43564b;position:relative;transform-style:preserve-3d;transition:transform .2s}#lt26-baggage-modal .bag-model:before{content:'';position:absolute;left:31px;top:-25px;width:40px;height:20px;border:5px solid #c1b491;border-bottom:0}#lt26-baggage-modal .bag-tag{position:absolute;left:24px;top:-10px;min-width:52px;min-height:36px;border:1px solid #6e694c;background:#ddd0a5;color:#26382d;text-align:center;font-weight:bold}
        body.lt-comfort-large-text #lt26-baggage-modal{font-size:16px}body.lt-comfort-large-text #lt26-baggage-modal h2{font-size:23px}body.lt-comfort-large-touch #lt26-baggage-modal button{min-height:52px}
        @media(max-width:640px){#lt26-baggage-hud{font-size:10px}#lt26-baggage-modal{padding:8px;font-size:12px}body.lt-comfort-large-text #lt26-baggage-modal{font-size:16px}#lt26-baggage-modal article{padding:14px;max-height:calc(100dvh - 16px)}}
      `; document.head.append(style);
    }
    if (!this.hud?.isConnected) {
      this.hud = document.createElement('aside'); this.hud.id = 'lt26-baggage-hud'; this.hud.className = 'interactive-ui'; this.hud.hidden = true;
      this.hud.addEventListener('pointerdown', event => event.stopPropagation());
      this.hud.addEventListener('click', event => {
        const button = (event.target as Element).closest<HTMLElement>('button');
        if (button?.hasAttribute('data-baggage-notes')) this.open('notes');
        else if (button?.hasAttribute('data-baggage-inspect') && this.context?.carried) this.callbacks.onInspect?.(this.context.carried);
        else if (button?.hasAttribute('data-baggage-drop')) this.callbacks.onDrop?.();
        else if (button?.hasAttribute('data-baggage-home')) this.callbacks.onExit();
      });
      document.body.append(this.hud);
    }
  }
  update(context: BaggageUIContext): void {
    const previousCarried = this.context?.carried;
    this.context = context; this.ensureHUD();
    if (this.modal && previousCarried !== context.carried) this.render();
    this.hud!.hidden = !context.active;
    const objective = baggageObjective(context.state);
    const detail = typeof objective === 'string' ? objective : objective.detail;
    const key = JSON.stringify([context.active, context.location, detail, context.carried]);
    if (key !== this.hudKey) {
      this.hudKey = key;
      this.hud!.innerHTML = `<strong>BAGASI TANPA PEMILIK</strong><small>${esc(context.location)}</small><p>${esc(detail)}</p><div class="baggage-actions"><button type="button" data-baggage-notes>Tas / Catatan [I]</button>${context.carried ? '<button type="button" data-baggage-inspect>Periksa koper</button><button type="button" data-baggage-drop>Letakkan</button>' : ''}<button type="button" data-baggage-home>Simpan / menu</button></div>`;
    }
  }
  open(panel: BaggagePanel, message = '', bag?: BagId): void {
    if (!this.context) return;
    this.panel = panel; this.message = message; this.selected = bag ?? this.context.carried;
    if (!this.modal) {
      this.modal = document.createElement('div'); this.modal.id = 'lt26-baggage-modal'; this.modal.className = 'interactive-ui'; this.modal.setAttribute('role', 'dialog'); this.modal.setAttribute('aria-modal', 'true'); this.modal.setAttribute('aria-label', 'Bagasi Tanpa Pemilik');
      this.modal.addEventListener('pointerdown', event => event.stopPropagation());
      this.modal.addEventListener('click', event => {
        const button = (event.target as Element).closest<HTMLButtonElement>('button');
        if (button?.hasAttribute('data-baggage-close')) this.close();
        else if (button?.dataset.baggageKind) {
          const kind = button.dataset.baggageKind;
          const action = { kind, ...(button.dataset.baggageBag ? { bag: button.dataset.baggageBag } : {}), ...(button.dataset.baggageRoute ? { route: button.dataset.baggageRoute } : {}) } as BaggageAction;
          this.callbacks.onAction(action);
        }
      }); document.body.append(this.modal); this.callbacks.onModalChange?.(true);
    }
    this.render(); this.modal.querySelector<HTMLButtonElement>('[data-baggage-close]')?.focus();
  }
  setMessage(message: string): void { this.message = message; if (this.modal) this.render(); }
  private render(): void {
    if (!this.modal || !this.context || !this.panel) return;
    const s = this.context.state;
    const action = (kind: string, label: string, bag?: BagId, route?: string) => `<button type="button" data-baggage-kind="${kind}"${bag ? ` data-baggage-bag="${bag}"` : ''}${route ? ` data-baggage-route="${route}"` : ''}>${esc(label)}</button>`;
    let title = 'Tas · Bagasi Tanpa Pemilik', content = '', buttons = '';
    if (this.panel === 'inspect' && this.selected) {
      title = 'Periksa Koper';
      const bag = s.bags[this.selected];
      content = `<div class="bag-preview"><div class="bag-model" style="transform:rotateY(${bag.yaw * 180 / Math.PI}deg)"><span class="bag-tag">${esc(this.selected === 'blank' ? (s.restored ? 'RINI □03' : '— □03') : this.selected === 'circle' ? '● 1' : '▲ 2')}</span></div></div><p>${esc(baggageLabel(s,this.selected))}. Putar koper untuk memeriksa gagang, cap, dan bagian bawahnya.</p>`;
      buttons = action('rotate', 'Putar koper', this.selected) + action('pickup', 'Ambil', this.selected) + action('open_bottom', 'Periksa dasar ganda', this.selected) + (bag.location === 'rack' && bag.rack !== 'intake' ? action('return_belt','Kirim ke lintasan balik',this.selected) : '');
    } else if (this.panel === 'conveyor') {
      title = 'Konsol Ban Berjalan';
      content = `<p>Wesel sekarang ${s.route}. Ban ${s.beltRunning ? 'berjalan' : 'berhenti'}. Cabang A menuju rak ● 1. Cabang B menuju rak ▲ 2. Cabang yang salah kembali melalui lintasan balik. Koper berlabel kosong menarik perhatian Penunggu Barang Titipan.</p>`;
      buttons = action('toggle_belt', 'Jalankan / Hentikan ban') + action('switch', 'Wesel A · ● 1', undefined, 'A') + action('switch', 'Wesel B · ▲ 2', undefined, 'B');
      if (this.context.carried) buttons += action('place_belt', 'Letakkan koper di ban', this.context.carried);
    } else if (this.panel === 'scale') {
      title = 'Timbangan Bagasi';
      content = '<p>Letakkan satu koper di platform, lalu cocokkan beratnya dengan manifest. Periksa cap dan selisih beban pada koper yang dicurigai mempunyai dasar ganda.</p>';
      if (this.context.carried) buttons = action('place_scale', 'Letakkan pada timbangan', this.context.carried);
    } else if (this.panel === 'manifest') {
      title = 'Manifest Penitipan';
      buttons = action('restore_label','Pulihkan nama pada label');
    } else if (this.panel === 'demo') {
      title = 'Teralis Ruang Sortir';
      content = '<p>Amati dari sisi ini. Jalankan contoh, tutup panel, lalu pandang sosok yang mengikuti koper di balik teralis. Setelah mengenali aturannya, buka teralis untuk menyusul koper.</p>';
      buttons = action('demo', 'Jalankan contoh aman') + action('gate', 'Buka teralis');
    } else if (this.panel === 'delivery') {
      title = 'Loket Serah Terima';
      content = '<p>Pulihkan nama pemilik sebelum menyerahkan koper. Penerima dan letak akhir koper tercatat dalam perjalanan ini.</p>';
      content += '<p>Nama dipulihkan pada meja manifest setelah bukti dasar ganda ditemukan.</p>';
      buttons = action('deliver_rini', 'Serahkan kepada Rini') + action('deliver_clerk', 'Titipkan kepada petugas');
    } else if (this.panel === 'receipt') {
      title = 'Tanda Terima Penitipan';
    } else {
      const objective = baggageObjective(s);
      content = `${renderJourneyMap({area:'baggage',location:this.context.location,baggageStaffOpen:s.staffOpen,returnTo:s.returnTo})}<p>${esc(typeof objective === 'string' ? objective : objective.detail)}</p><p>Ruang tunggu → loket klaim → ruang sortir → gudang. Pintu staf di gudang membuka putaran kembali ke peron. E memakai benda terpilih. Periksa cap bentuk dan nomor pada koper serta rak.</p>`;
      buttons = action('hint', 'Bantuan bertahap');
    }
    const focused = document.activeElement instanceof HTMLButtonElement && this.modal.contains(document.activeElement) ? { ...document.activeElement.dataset } : null;
    this.modal.innerHTML = `<article><h2>${esc(title)}</h2>${content}<div class="baggage-buttons">${buttons}</div><p class="baggage-message" role="status">${esc(this.message)}</p><button type="button" data-baggage-close>Kembali berjalan</button></article>`;
    if (focused) {
      const replacement = [...this.modal.querySelectorAll<HTMLButtonElement>('button')].find(button => button.dataset.baggageKind === focused.baggageKind && button.dataset.baggageBag === focused.baggageBag && button.dataset.baggageRoute === focused.baggageRoute);
      (replacement ?? this.modal.querySelector<HTMLButtonElement>('[data-baggage-close]'))?.focus();
    }
  }
  close(): void {
    if (!this.modal) return;
    this.modal.remove(); this.modal = null; this.panel = null; this.callbacks.onModalChange?.(false);
  }
  isOpen(): boolean { return !!this.modal; }
  reset(): void { this.close(); this.context = null; this.hudKey = ''; if (this.hud) this.hud.hidden = true; }
}
