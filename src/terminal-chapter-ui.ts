import { renderJourneyMap } from './journey-map';
import {
  TERMINAL_STATIONS, terminalOpeningAction, terminalOpeningTitle, terminalObjective, terminalEpilogue,
  type TerminalAction, type TerminalPoint, type TerminalState,
} from './terminal-chapter';

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]!));

export class TerminalChapterUI {
  private hud: HTMLElement;
  private modal: HTMLElement | null = null;
  private ending: HTMLElement | null = null;
  private state: TerminalState | null = null;
  private player?: TerminalPoint;
  private visible = false;
  private key = '';
  constructor(private callbacks: {
    onAction(id: TerminalAction): void;
    onExit(): void;
    onContinue(): void;
    onReplay?(): void;
    onModalChange?(open: boolean): void;
  }) {
    const style = document.createElement('style');
    style.textContent = `
      .lt23-terminal-hud,.lt23-terminal-modal,.lt23-terminal-modal *{box-sizing:border-box}
      .lt23-terminal-hud{position:fixed;top:85px;left:12px;z-index:38;width:295px;padding:12px;background:#132e2ced;border:1px solid #9fae94;border-radius:7px;color:#e0e4cf;font:11px/1.65 monospace;pointer-events:auto}
      .lt23-terminal-hud[hidden]{display:none}.lt23-terminal-hud strong{display:block;font-size:13px;color:#f1d5a6}.lt23-terminal-hud p{font-size:10px;margin:6px 0}
      .lt23-terminal-time{display:block;font-weight:bold;color:#e7d48f;margin-top:5px}.lt23-terminal-actions{display:flex;gap:6px;flex-wrap:wrap}
      .lt23-terminal-hud button,.lt23-terminal-modal button{font:11px monospace;min-height:36px;padding:8px 10px;border:1px solid #8b9e86;border-radius:4px;background:#294940;color:#e5e6cd;cursor:pointer}
      .lt23-terminal-modal{position:fixed;inset:0;z-index:2250;display:grid;place-items:center;padding:14px;background:#051312ed;color:#dce3ce;font:12px/1.8 monospace;pointer-events:auto}
      .lt23-terminal-card{width:min(660px,100%);max-height:calc(100dvh - 28px);overflow:auto;padding:22px;border:1px solid #a6ae8e;border-radius:7px;background:#193b32}
      .lt23-terminal-card header{display:flex;justify-content:space-between;align-items:center;gap:12px}.lt23-terminal-card h2{font-size:23px;color:#ebd0a0;margin:0 0 10px}.lt23-terminal-card h3{font-size:13px;color:#e4d49f;margin:0 0 7px}
      .lt23-terminal-card p{margin:7px 0}.lt23-terminal-card article{padding:11px;border:1px solid #657e67;background:#234a3b;border-radius:4px;margin:11px 0}
      .lt23-terminal-modal button:focus-visible,.lt23-terminal-hud button:focus-visible{outline:2px solid #e5c681;outline-offset:3px}
      @media(max-width:640px){.lt23-terminal-hud{top:auto;bottom:calc(142px + env(safe-area-inset-bottom,0px));left:8px;width:calc(100% - 16px);padding:8px}.lt23-terminal-hud strong{font-size:11px}.lt23-terminal-hud p{font-size:9px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.lt23-terminal-time{font-size:10px}.lt23-terminal-card{padding:15px}.lt23-terminal-card h2{font-size:19px}}
      @media(max-height:500px){.lt23-terminal-hud{top:67px;bottom:auto;width:240px;padding:8px}.lt23-terminal-hud p{font-size:9px;max-height:50px;overflow:auto}}
    `;
    document.head.append(style);
    this.hud = document.createElement('aside'); this.hud.id = 'lt23-terminal-objective';
    this.hud.className = 'lt23-terminal-hud interactive-ui'; this.hud.hidden = true;
    (document.getElementById('ui-root') || document.body).append(this.hud);
    this.hud.addEventListener('pointerdown', event => event.stopPropagation());
    this.hud.addEventListener('click', event => {
      const button = (event.target as Element).closest<HTMLElement>('button');
      if (button?.hasAttribute('data-terminal-notes')) this.openNotes();
      if (button?.hasAttribute('data-terminal-home')) this.callbacks.onExit();
    });
    document.addEventListener('keydown', event => {
      if (this.modal) {
        if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); this.closeNotes(); }
        else if (event.key === 'Tab') this.trap(event, this.modal);
        return;
      }
      if (this.ending) { if (event.key === 'Tab') this.trap(event, this.ending); return; }
      if (this.visible && !event.repeat && event.code === 'KeyI'
        && !(event.target instanceof Element && event.target.closest('input,textarea,select'))
        && ![...document.querySelectorAll<HTMLElement>('[role="dialog"][aria-modal="true"]')].some(dialog=>dialog.getClientRects().length>0)) {
        event.preventDefault(); event.stopImmediatePropagation(); this.openNotes();
      }
    }, true);
  }
  update(state: TerminalState, visible: boolean, player?: TerminalPoint): void {
    this.state = state; this.player = player; this.visible = visible; this.hud.hidden = !visible;
    const objective = terminalObjective(state), key = [objective.title, objective.detail, state.era, objective.step].join('|');
    if (this.key === key) return;
    this.key = key;
    this.hud.innerHTML = `<small>TERMINAL SEBELUM SUBUH · ${objective.step}/${objective.total}</small><strong>${escapeHtml(objective.title)}</strong><span class="lt23-terminal-time">${state.era === 'past' ? '23.55 · Sebelum loket tutup' : '04.55 · Menjelang fajar'}</span><p>${escapeHtml(objective.detail)}</p><div class="lt23-terminal-actions"><button type="button" data-terminal-notes>Catatan [I]</button><button type="button" data-terminal-home>Simpan / menu</button></div>`;
  }
  private trap(event: KeyboardEvent, root: HTMLElement): void {
    const buttons = [...root.querySelectorAll<HTMLElement>('button:not(:disabled)')];
    const first = buttons[0], last = buttons[buttons.length - 1];
    if (!root.contains(document.activeElement)) { event.preventDefault(); (event.shiftKey ? last : first)?.focus(); }
    else if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    event.stopPropagation();
  }
  openNotes(): void {
    if (!this.state || !this.visible || this.modal) return;
    const state = this.state;
    const objective = terminalObjective(state);
    const nearby = this.player && !state.finished ? TERMINAL_STATIONS.filter(station => {
      if (['rini', 'parcel', 'inspector'].includes(station.id) && station.id !== terminalOpeningAction(state)) return false;
      if (station.id === 'clerk' && state.era !== 'past') return false;
      const position = station.id === 'rini' ? state.companion : station;
      return Math.hypot(position.x - this.player!.x, position.z - this.player!.z) <= station.radius + .15;
    }) : [];
    this.modal = document.createElement('div'); this.modal.id = 'lt23-terminal-notes'; this.modal.className = 'lt23-terminal-modal interactive-ui';
    this.modal.innerHTML = `<section class="lt23-terminal-card" role="dialog" aria-modal="true" aria-label="Catatan Terminal Sebelum Subuh"><header><h2>Catatan Terminal</h2><button type="button" data-terminal-close aria-label="Tutup catatan terminal">✕</button></header><article><h3>${escapeHtml(terminalOpeningTitle(state.sourceEnding))}</h3><p>${escapeHtml(objective.detail)}</p></article>${renderJourneyMap({area:'terminal',terminalEra:state.era,terminalPeronOpen:state.latch})}<article><h3>Tempat dan dua waktu</h3><p>Ruang tunggu di selatan, loket di barat, peron di timur. Bukaan tengah menghubungkan ruang tunggu dengan loket. Teralis kanan loket menghubungkan peron.</p>${state.instructions ? '<p>Jam loket berganti antara 23.55 dan 04.55. Bicara kepada petugas pada 23.55, lepas kait teralis, lalu kembali ke 04.55 untuk melewatinya. Jam tetap tersedia di dekat bukaan ruang tunggu.</p>' : '<p>Catatan di dekat jam dinding menjelaskan mengapa loket menunjukkan dua waktu.</p>'}</article>${state.waiting ? '<article><h3>Buku kedatangan</h3><p>RINI dicoret pada 23.55. Salinan asli ditinggalkan di meja peron.</p></article>' : ''}${state.clerk ? '<article><h3>Keterangan petugas lama</h3><p>Rini menunggu penjemputan. Kait teralis dapat dilepas sebelum loket tutup.</p></article>' : ''}${state.ledger ? '<article><h3>Lembar asli</h3><p>RINI — MENUNGGU PENJEMPUTAN, 23.55. Meja pengumuman di ruang tunggu dapat memulihkan catatan ini.</p></article>' : ''}${nearby.length ? `<article><h3>Benda yang bisa dijangkau</h3><div class="lt23-terminal-actions">${nearby.map(station => `<button type="button" data-terminal-action="${station.id}">${escapeHtml(station.label)}</button>`).join('')}</div></article>` : ''}${state.finished ? '' : `<button type="button" data-terminal-hint>Bantuan bertahap (${state.hints}/3)</button>`}</section>`;
    (document.getElementById('ui-root') || document.body).append(this.modal);
    this.modal.addEventListener('pointerdown', event => event.stopPropagation());
    this.modal.addEventListener('click', event => {
      const button = (event.target as Element).closest<HTMLElement>('button');
      if (event.target === this.modal || button?.hasAttribute('data-terminal-close')) this.closeNotes();
      else if (button?.hasAttribute('data-terminal-hint')) { this.closeNotes(); this.callbacks.onAction('hint'); }
      else if (button?.dataset.terminalAction) { const action = button.dataset.terminalAction as TerminalAction; this.closeNotes(); this.callbacks.onAction(action); }
    });
    this.callbacks.onModalChange?.(true); this.modal.querySelector<HTMLButtonElement>('button')?.focus();
  }
  closeNotes(): void {
    if (!this.modal) return;
    this.modal.remove(); this.modal = null; this.callbacks.onModalChange?.(false);
  }
  showEnding(state: TerminalState): void {
    this.state = state; this.closeNotes(); this.hud.hidden = true; this.visible = false;
    this.closeEnding(); this.ending = document.createElement('div');
    this.ending.id = 'lt23-terminal-ending'; this.ending.className = 'lt23-terminal-modal interactive-ui';
    this.ending.innerHTML = `<section class="lt23-terminal-card" role="dialog" aria-modal="true" aria-label="Akhir Terminal Sebelum Subuh"><small>TERMINAL SEBELUM SUBUH · SELESAI</small><h2>Nama yang Kembali</h2><p>${escapeHtml(terminalEpilogue(state))}</p><article><p>${escapeHtml(terminalOpeningTitle(state.sourceEnding))}</p><p>Waktu ${Math.floor(state.elapsed / 60)}:${String(Math.floor(state.elapsed % 60)).padStart(2, '0')} · Bantuan ${state.hints}/3</p></article><div class="lt23-terminal-actions"><button type="button" data-terminal-onward>Jelajahi peron</button>${this.callbacks.onReplay ? '<button type="button" data-terminal-replay>Ulang perjalanan</button>' : ''}<button type="button" data-terminal-return>Kembali ke menu</button></div></section>`;
    (document.getElementById('ui-root') || document.body).append(this.ending);
    this.ending.addEventListener('pointerdown', event => event.stopPropagation());
    this.ending.querySelector('[data-terminal-onward]')!.addEventListener('click', () => this.callbacks.onContinue());
    this.ending.querySelector('[data-terminal-return]')!.addEventListener('click', () => this.callbacks.onExit());
    this.ending.querySelector('[data-terminal-replay]')?.addEventListener('click', () => { this.closeEnding(); this.callbacks.onReplay?.(); });
    this.ending.querySelector<HTMLButtonElement>('button')?.focus();
  }
  closeEnding(): void { this.ending?.remove(); this.ending = null; }
  reset(): void { this.closeNotes(); this.closeEnding(); this.hud.hidden = true; this.visible = false; this.state = null; this.key = ''; }
}
