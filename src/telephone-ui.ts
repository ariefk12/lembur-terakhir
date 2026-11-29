import {
  TELEPHONE_LABELS, telephoneObjective, type TelephoneAction, type TelephoneCaseState,
  type TelephoneSource,
} from './telephone-case';

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]!));

/** A physical patchboard has a source lead and a destination socket. */
export class TelephoneUI {
  private modal: HTMLElement | null = null;
  private feedback = '';
  private lastFocus: HTMLElement | null = null;
  private state: TelephoneCaseState | null = null;
  private letterReady = false;
  constructor(private callbacks: {
    onAction(id: TelephoneAction): void;
    onModalChange?(open: boolean): void;
  }) {
    const style = document.createElement('style');
    style.textContent = `
      .lt24-phone-modal,.lt24-phone-modal *{box-sizing:border-box}
      .lt24-phone-modal{position:fixed;inset:0;z-index:2260;display:grid;place-items:center;padding:14px;background:#061411ed;color:#dce3c8;font:12px/1.65 monospace;pointer-events:auto}
      .lt24-phone-card{width:min(710px,100%);max-height:calc(100dvh - 28px);overflow:auto;padding:21px;border:1px solid #a3b08c;border-radius:7px;background:#193b31}
      .lt24-phone-card header{display:flex;justify-content:space-between;align-items:center;gap:12px}.lt24-phone-card h2{margin:0;color:#ead5a5;font-size:23px}
      .lt24-phone-card h3{margin:12px 0 6px;font-size:13px;color:#e5d5ac}.lt24-phone-card p{margin:8px 0}
      .lt24-phone-card button{min-height:42px;padding:9px 11px;font:11px monospace;border:1px solid #8b9e7b;border-radius:5px;background:#294c3a;color:#edf0cd;cursor:pointer}
      .lt24-phone-card button:focus-visible{outline:2px solid #eed28e;outline-offset:3px}.lt24-phone-card button[aria-pressed=true]{background:#80683c;border-color:#f5dd99}
      .lt24-phone-sockets{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}.lt24-phone-sockets button{display:flex;flex-direction:column;align-items:center;gap:5px}
      .lt24-phone-hole{display:block;width:25px;height:25px;border:5px solid #b4ac83;border-radius:50%;background:#091b18}.lt24-phone-card [aria-pressed=true] .lt24-phone-hole{background:#efbd69}
      .lt24-phone-wire{padding:13px;background:#10291f;border:1px solid #7e9673;margin:12px 0;color:#efd9a1}.lt24-phone-wire strong{display:block}
      .lt24-phone-feedback{padding:10px;background:#294b36;border-left:3px solid #d2c38e;min-height:45px}.lt24-phone-actions{display:flex;gap:7px;flex-wrap:wrap;margin:10px 0}
      .lt24-phone-warning{border:1px solid #d4ab77;padding:10px;background:#4c3526;color:#f0dbb6}
      @media(max-width:640px){.lt24-phone-card{padding:14px}.lt24-phone-card h2{font-size:19px}.lt24-phone-sockets{grid-template-columns:1fr}.lt24-phone-sockets button{flex-direction:row;justify-content:flex-start;font-size:11px}.lt24-phone-hole{width:21px;height:21px;flex-shrink:0}}
    `;
    document.head.append(style);
    document.addEventListener('keydown', event => {
      if (!this.modal) return;
      if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); this.close(); }
      if (event.key === 'Tab') {
        const buttons = [...this.modal.querySelectorAll<HTMLButtonElement>('button:not([disabled])')];
        const first = buttons[0], last = buttons[buttons.length - 1];
        if (!this.modal.contains(document.activeElement)) { event.preventDefault(); first?.focus(); }
        else if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
        event.stopPropagation();
      }
    }, true);
  }
  isOpen(): boolean { return !!this.modal; }
  open(state: TelephoneCaseState, letterReady: boolean): void {
    this.state = state; this.letterReady = letterReady;
    if (this.modal) { this.render(); return; }
    this.lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.modal = document.createElement('div'); this.modal.id = 'lt24-phone-board';
    this.modal.className = 'lt24-phone-modal interactive-ui';
    this.modal.addEventListener('pointerdown', event => event.stopPropagation());
    this.modal.addEventListener('click', event => {
      const button = (event.target as Element).closest<HTMLElement>('button');
      if (event.target === this.modal || button?.hasAttribute('data-phone-close')) { this.close(); return; }
      if (button?.dataset.phoneAction) this.callbacks.onAction(button.dataset.phoneAction as TelephoneAction);
    });
    document.body.append(this.modal); this.render(); this.callbacks.onModalChange?.(true);
    this.modal.querySelector<HTMLButtonElement>('button')?.focus();
  }
  update(state: TelephoneCaseState, letterReady: boolean, feedback?: string): void {
    this.state = state; this.letterReady = letterReady;
    if (feedback) this.feedback = feedback;
    if (this.modal) this.render();
  }
  close(): void {
    if (!this.modal) return;
    this.modal.remove(); this.modal = null; this.callbacks.onModalChange?.(false);
    if (this.lastFocus?.isConnected) this.lastFocus.focus();
  }
  private render(): void {
    if (!this.modal || !this.state) return;
    const s = this.state, focused = document.activeElement instanceof HTMLElement ? document.activeElement.dataset.phoneAction : undefined;
    const sourceName = (id: TelephoneSource) => id === 'zero' ? '000 · Saluran Nol' : TELEPHONE_LABELS[id];
    const objective = telephoneObjective(s, this.letterReady);
    this.modal.innerHTML = `<section class="lt24-phone-card" role="dialog" aria-modal="true" aria-label="Papan sambungan telepon"><header><h2>Papan Sambungan</h2><button type="button" data-phone-close aria-label="Tutup papan">✕</button></header><p>${escapeHtml(objective.detail)}</p><h3>Pilih kabel panggilan masuk</h3><div class="lt24-phone-sockets">${(['reception','print','zero'] as TelephoneSource[]).map(id => `<button type="button" data-phone-action="source_${id}24" aria-pressed="${s.selected === id}"><span class="lt24-phone-hole"></span>${escapeHtml(sourceName(id))}</button>`).join('')}</div><h3>Pasang ujung kabel ke ekstensi</h3><div class="lt24-phone-sockets">${(['reception','print','operator'] as const).map(id => `<button type="button" data-phone-action="plug_${id}24" aria-pressed="${s.route?.output === id}"><span class="lt24-phone-hole"></span>${escapeHtml(TELEPHONE_LABELS[id])}</button>`).join('')}</div><div class="lt24-phone-wire"><strong>${s.route ? `${escapeHtml(sourceName(s.route.source))} ───── ${escapeHtml(TELEPHONE_LABELS[s.route.output])}` : 'Kabel belum terpasang'}</strong><span>101 ${s.handsets.reception?'TERANGKAT':'DITARUH'} · 203 ${s.handsets.print?'TERANGKAT':'DITARUH'} · Bilik ${s.handsets.operator?'TERANGKAT':'DITARUH'}</span></div><div class="lt24-phone-actions"><button type="button" data-phone-action="unplug24">Cabut kabel</button><button type="button" data-phone-action="phone_operator24">${s.handsets.operator?'Taruh':'Angkat'} gagang bilik uji</button><button type="button" data-phone-action="phone_hint24">Bantuan (${s.hints}/3)</button></div><p class="lt24-phone-warning">Saluran 000 menyalakan tiga lampu sebelum operator muncul di pesawat yang gagangnya terangkat. Bilik di balik kaca menjadi tempat mengamati aturan ini. Cabut kabel atau taruh gagang tujuan untuk memutus jalan.</p><h3>Pesan terakhir Laras</h3><p>${s.joined?'Kedua saksi telah mencocokkan pesannya.':'Hubungkan 101 dan 203 agar kedua saksi saling mendengar.'} ${this.letterReady?'Surat utuh sudah dibaca.':'Surat pada meja sortir percetakan masih perlu disusun dan dibalik.'}</p><div class="lt24-phone-actions"><button type="button" data-phone-action="send_family24" ${s.decision?'disabled':''}>Kirim kepada keluarga</button><button type="button" data-phone-action="send_pos24" ${s.decision?'disabled':''}>Kirim sebagai kesaksian pos</button></div>${s.decision?`<p>Pesan terkirim ${s.decision==='family'?'kepada keluarga':'sebagai kesaksian pos'}. Balasannya menunggu di resepsionis.</p>`:''}<p class="lt24-phone-feedback" role="status">${escapeHtml(this.feedback || 'Pilih kabel masuk, lalu lubang tujuan. Gagang pesawat berada di ruangan masing-masing.')}</p></section>`;
    if (focused) this.modal.querySelector<HTMLButtonElement>(`[data-phone-action="${focused}"]`)?.focus();
  }
}
