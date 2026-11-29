import { ROOM_ACTIVITIES, buildRoomActivity, getRoomActivityCompletion, RoomActivitiesState, RoomActivityAnswer, RoomActivityId, RoomActivityResult } from './room-activities';

export interface RoomActivitiesUICallbacks {
  onSubmit(id: RoomActivityId, answer: RoomActivityAnswer): void;
  onModalChange(open: boolean): void;
}
const esc = (value: string) => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!));

/** Physical room workstation only; no remote completion or new permanent HUD. */
export class RoomActivitiesUI {
  private modal: HTMLElement | null = null;
  private previousFocus: HTMLElement | null = null;
  private state: RoomActivitiesState | null = null;
  private id: RoomActivityId | null = null;
  private selected: string[] = [];
  private lastKey = '';
  private feedback = '';
  private submitting = false;
  constructor(private callbacks: RoomActivitiesUICallbacks) {
    this.injectStyles();
    document.addEventListener('keydown', (event) => {
      if (!this.modal) return;
      event.stopImmediatePropagation();
      if (event.key === 'Escape') { event.preventDefault(); this.close(); return; }
      if (event.repeat && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); return; }
      if (event.key !== 'Tab') return;
      const controls = Array.from(this.modal.querySelectorAll<HTMLElement>('button:not([disabled]),input:not([disabled]),[tabindex="0"]'));
      const first = controls[0], last = controls[controls.length - 1];
      if (first && event.shiftKey && (document.activeElement === first || !this.modal.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
      else if (last && !event.shiftKey && (document.activeElement === last || !this.modal.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
    }, true);
  }
  isOpen(): boolean { return this.modal !== null; }
  open(id: RoomActivityId, state: RoomActivitiesState): void {
    if (!ROOM_ACTIVITIES.some((item) => item.id === id)) return;
    if (!this.modal && document.querySelector('[role="dialog"][aria-modal="true"],.lt-dossier-overlay,.lt-laptop-overlay,.lt-boss-overlay')) return;
    if (this.modal) this.close();
    this.id = id; this.state = state; this.selected = []; this.feedback = ''; this.lastKey = '';
    this.previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const modal = document.createElement('div'); modal.id = 'lt-room-activity-modal'; modal.className = 'lt-room-activity-overlay interactive-ui';
    modal.innerHTML = `<section class="lt-room-activity-panel" role="dialog" aria-modal="true" aria-labelledby="lt-room-activity-title"><header><div><span>MEJA KERJA DIVISI · LANTAI ${state.floor}</span><h2 id="lt-room-activity-title"></h2></div><button type="button" data-room-activity-close aria-label="Tutup aktivitas ruangan">✕</button></header><div class="lt-room-activity-content"></div><footer><span>Opsional · sekali per ruangan per lantai</span><span id="lt-room-activity-totals"></span></footer></section>`;
    this.modal = modal; (document.getElementById('ui-root') || document.body).appendChild(modal);
    modal.querySelector('[data-room-activity-close]')!.addEventListener('click', () => this.close());
    modal.addEventListener('pointerdown', (event) => event.stopPropagation());
    modal.addEventListener('click', (event) => { if (event.target === modal) this.close(); });
    this.render(); this.callbacks.onModalChange(true);
    (modal.querySelector('[data-room-activity-close]') as HTMLButtonElement).focus({ preventScroll: true });
  }
  update(state: RoomActivitiesState): void {
    this.state = state;
    if (!this.modal || !this.id) return;
    const completion = getRoomActivityCompletion(state, this.id);
    const key = `${state.floor}|${this.id}|${completion?.choiceId ?? ''}|${state.totalCompleted}|${state.totalBonusRp}`;
    if (key !== this.lastKey) this.render();
  }
  showResult(result: RoomActivityResult): void {
    this.feedback = result.feedback;
    if (!this.modal || !this.id || !this.state) return;
    if (result.completed) this.render();
    else {
      if (buildRoomActivity(this.state, this.id).kind === 'sequence') this.selected = [];
      this.updateSelection();
      this.modal.querySelector('#lt-room-activity-feedback')!.textContent = result.feedback;
    }
  }
  private render(): void {
    if (!this.modal || !this.state || !this.id) return;
    const challenge = buildRoomActivity(this.state, this.id), completion = getRoomActivityCompletion(this.state, this.id);
    const completedOnFloor = Object.keys(this.state.records[String(this.state.floor)]?.completed ?? {}).length;
    this.lastKey = `${this.state.floor}|${this.id}|${completion?.choiceId ?? ''}|${this.state.totalCompleted}|${this.state.totalBonusRp}`;
    this.modal.querySelector('#lt-room-activity-title')!.textContent = challenge.title;
    this.modal.querySelector('#lt-room-activity-totals')!.textContent = `${completedOnFloor}/4 ruangan selesai · Rp ${this.state.totalBonusRp.toLocaleString('id-ID')}`;
    const content = this.modal.querySelector('.lt-room-activity-content')!;
    if (completion) {
      content.innerHTML = `<div class="lt-room-activity-complete"><span>✓ TERCATAT DI LANTAI INI</span><h3>Aktivitas selesai</h3><p>Insentif Rp ${completion.rewardRp.toLocaleString('id-ID')} sudah diberikan. Mengunjungi ulang atau melanjutkan checkpoint tidak memberi hadiah kedua.</p></div><section class="lt-room-activity-clue"><span>CATATAN YANG DITEMUKAN</span><p>${esc(completion.clue)}</p></section><p id="lt-room-activity-feedback" role="status">${esc(this.feedback)}</p><button type="button" class="lt-room-activity-primary" data-room-activity-return>Kembali ke kantor</button>`;
      content.querySelector('[data-room-activity-return]')!.addEventListener('click', () => this.close()); return;
    }
    const fields = challenge.kind === 'code' ? `<form id="lt-room-activity-form"><label for="lt-room-activity-code">Nomor agenda A–B–C</label><input id="lt-room-activity-code" inputmode="numeric" autocomplete="off" pattern="[0-9]{3}" maxlength="3" aria-label="Nomor agenda tiga digit"/><button type="submit" id="lt-room-activity-submit" class="lt-room-activity-primary">Verifikasi agenda</button></form>`
      : `<div class="lt-room-activity-choices ${challenge.kind === 'policy' ? 'is-policy' : ''}">${challenge.choices.map((choice) => `<button type="button" data-room-activity-choice="${choice.id}" aria-pressed="false"><span>${esc(choice.label)}</span>${choice.minutes !== undefined ? `<strong>${choice.minutes} menit</strong>` : ''}${choice.detail ? `<small>${esc(choice.detail)}</small>` : ''}<b data-choice-order aria-hidden="true"></b></button>`).join('')}</div>${challenge.kind !== 'policy' ? `<div class="lt-room-activity-selection" id="lt-room-activity-selection"></div><div class="lt-room-activity-actions"><button type="button" id="lt-room-activity-submit" class="lt-room-activity-primary">${challenge.kind === 'agenda' ? 'Tutup agenda rapat' : 'Verifikasi urutan'}</button><button type="button" id="lt-room-activity-reset">Reset pilihan</button></div>` : ''}`;
    content.innerHTML = `<p class="lt-room-activity-intro">${esc(challenge.intro)}</p><ul class="lt-room-activity-notes">${challenge.clues.map((clue) => `<li>${esc(clue)}</li>`).join('')}</ul><p class="lt-room-activity-reward">${esc(challenge.rewardLabel)}</p>${fields}<p id="lt-room-activity-feedback" role="status" aria-live="polite">${esc(this.feedback)}</p><p class="lt-room-activity-safe">Tidak ada batas waktu di meja ini. Salah jawaban tidak mengurangi uang atau resource.</p>`;
    content.querySelectorAll<HTMLButtonElement>('[data-room-activity-choice]').forEach((button) => button.addEventListener('click', () => {
      const value = button.dataset.roomActivityChoice!;
      if (challenge.kind === 'policy') { this.submit(value); return; }
      const index = this.selected.indexOf(value);
      if (index >= 0) this.selected.splice(index, 1); else this.selected.push(value);
      this.updateSelection();
    }));
    content.querySelector('#lt-room-activity-form')?.addEventListener('submit', (event) => { event.preventDefault(); const input = content.querySelector('#lt-room-activity-code') as HTMLInputElement; this.submit(input.value); });
    const code = content.querySelector('#lt-room-activity-code') as HTMLInputElement | null;
    code?.addEventListener('input', () => { code.value = code.value.replace(/\D/g, '').slice(0, 3); });
    if (challenge.kind !== 'code') content.querySelector('#lt-room-activity-submit')?.addEventListener('click', () => this.submit([...this.selected]));
    content.querySelector('#lt-room-activity-reset')?.addEventListener('click', () => { this.selected = []; this.updateSelection(); });
    this.updateSelection();
  }
  private updateSelection(): void {
    if (!this.modal || !this.state || !this.id) return;
    const challenge = buildRoomActivity(this.state, this.id);
    this.modal.querySelectorAll<HTMLButtonElement>('[data-room-activity-choice]').forEach((button) => {
      const index = this.selected.indexOf(button.dataset.roomActivityChoice!);
      button.classList.toggle('is-selected', index >= 0); button.setAttribute('aria-pressed', String(index >= 0));
      button.querySelector('[data-choice-order]')!.textContent = index < 0 ? '' : challenge.kind === 'sequence' ? String(index + 1) : '✓';
    });
    const summary = this.modal.querySelector('#lt-room-activity-selection');
    if (summary) {
      const minutes = this.selected.reduce((sum, id) => sum + (challenge.choices.find((item) => item.id === id)?.minutes ?? 0), 0);
      summary.textContent = challenge.kind === 'agenda' ? `${this.selected.length} agenda · ${minutes} / ${challenge.budgetMinutes} menit` : `${this.selected.length} / ${challenge.answerLength} tahap dipilih`;
      summary.classList.toggle('is-over', challenge.kind === 'agenda' && minutes > challenge.budgetMinutes!);
    }
    const submit = this.modal.querySelector('#lt-room-activity-submit') as HTMLButtonElement | null;
    if (submit && challenge.kind !== 'code') submit.disabled = challenge.kind === 'sequence' ? this.selected.length !== challenge.answerLength : this.selected.length === 0;
  }
  private submit(answer: RoomActivityAnswer): void {
    if (!this.state || !this.id || this.submitting || getRoomActivityCompletion(this.state, this.id)) return;
    this.submitting = true;
    try { this.callbacks.onSubmit(this.id, answer); } finally { this.submitting = false; }
  }
  close(): void {
    if (!this.modal) return;
    this.modal.remove(); this.modal = null; this.id = null; this.lastKey = ''; this.selected = [];
    const previous = this.previousFocus; this.previousFocus = null;
    if (previous?.isConnected) previous.focus({ preventScroll: true });
    this.callbacks.onModalChange(false);
  }
  private injectStyles(): void {
    if (document.getElementById('lt-room-activity-styles')) return;
    const style = document.createElement('style'); style.id = 'lt-room-activity-styles';
    style.textContent = `
      .lt-room-activity-overlay{position:absolute;inset:0;z-index:107;display:flex;align-items:center;justify-content:center;padding:max(12px,var(--safe-top,0px)) max(12px,var(--safe-right,0px)) max(12px,var(--safe-bottom,0px)) max(12px,var(--safe-left,0px));background:#07120fdd;backdrop-filter:blur(4px);color:#cbd8c1;pointer-events:auto;touch-action:pan-y;font-family:'JetBrains Mono','Courier New',monospace}.lt-room-activity-panel{width:min(650px,100%);max-height:calc(100dvh - 24px);display:flex;flex-direction:column;overflow:hidden;background:#16291f;border:1px solid #809376;border-radius:7px;box-shadow:0 20px 80px #0008}.lt-room-activity-panel>header{padding:18px 21px;display:flex;align-items:center;justify-content:space-between;gap:15px;background:#2a4030;border-bottom:1px solid #526b4c;flex-shrink:0}.lt-room-activity-panel header span{font-size:8px;letter-spacing:1px;color:#a6ba95}.lt-room-activity-panel h2{font:700 23px 'Space Grotesk',sans-serif;margin:6px 0 0;color:#e2e4c6}.lt-room-activity-panel [data-room-activity-close]{width:37px;height:37px;flex-shrink:0;border:1px solid #8ca17a;background:#344b32;color:#d9e2bd;border-radius:4px;cursor:pointer;font-size:17px}.lt-room-activity-content{padding:19px 21px;min-height:0;overflow:auto;overscroll-behavior:contain;touch-action:pan-y}.lt-room-activity-intro{font-size:11px;line-height:1.9;color:#bccdad;margin:0 0 14px}.lt-room-activity-notes{margin:0;padding:13px 14px 13px 28px;border:1px solid #647651;border-radius:5px;background:#293b27;font-size:10px;line-height:1.9;color:#c5d1ac}.lt-room-activity-notes li+li{margin-top:7px}.lt-room-activity-reward{font-size:10px;color:#dfce9c;margin:15px 0}.lt-room-activity-choices{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.lt-room-activity-choices button{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:7px;text-align:left;min-height:70px;border:1px solid #6d845c;border-radius:5px;background:#2c432c;color:#d4dfb9;padding:13px 35px 13px 13px;font:700 11px 'JetBrains Mono','Courier New',monospace;cursor:pointer;line-height:1.6}.lt-room-activity-choices button small{font-size:9px;font-weight:400;color:#a8bf93}.lt-room-activity-choices button strong{font-size:10px;color:#d4c18c}.lt-room-activity-choices button b{position:absolute;right:10px;top:10px;font-size:11px;color:#e2d6a4}.lt-room-activity-choices button.is-selected{border-color:#d9cf9a;background:#455333}.lt-room-activity-selection{font-size:10px;line-height:1.8;margin-top:12px;color:#b6c6a0}.lt-room-activity-selection.is-over{color:#e0a58c}.lt-room-activity-actions{display:flex;gap:9px;margin-top:12px}.lt-room-activity-content button.lt-room-activity-primary,.lt-room-activity-actions>button{min-height:42px;padding:10px 13px;border:1px solid #a7b480;border-radius:5px;background:#c4cca0;color:#243b24;font:700 10px 'JetBrains Mono','Courier New',monospace;cursor:pointer}.lt-room-activity-actions>button:last-child{background:#2e452d;color:#c6d4ab;border-color:#718b5d}.lt-room-activity-actions>button:disabled{opacity:.4;cursor:default}.lt-room-activity-content #lt-room-activity-feedback{font-size:10px;line-height:1.8;color:#e1c89c;min-height:18px;margin:13px 0 0}.lt-room-activity-safe{font-size:8px;line-height:1.8;color:#88a179;margin:12px 0 0}.lt-room-activity-content form{display:grid;gap:11px}.lt-room-activity-content form label{font-size:10px;color:#b5c7a1}.lt-room-activity-content input{width:100%;min-height:52px;background:#0e2017;border:1px solid #a1b384;border-radius:4px;color:#e4dfb6;text-align:center;letter-spacing:12px;font:700 25px 'JetBrains Mono','Courier New',monospace;padding:9px 10px}.lt-room-activity-complete>span,.lt-room-activity-clue>span{font-size:8px;letter-spacing:1px;color:#b6c99b}.lt-room-activity-complete h3{font:700 24px 'Space Grotesk',sans-serif;margin:9px 0;color:#dce5c4}.lt-room-activity-complete p,.lt-room-activity-clue p{font-size:11px;line-height:1.9;color:#b9ccaa}.lt-room-activity-clue{border:1px solid #8d8158;background:#343b26;border-radius:5px;padding:15px;margin:17px 0}.lt-room-activity-clue p{margin:9px 0 0;color:#d2cc9f}.lt-room-activity-panel>footer{display:flex;justify-content:space-between;gap:15px;padding:11px 21px;border-top:1px solid #526b4c;color:#8fa67d;font-size:7px;line-height:1.7;flex-shrink:0}.lt-room-activity-overlay button:focus-visible,.lt-room-activity-overlay input:focus-visible{outline:2px solid #e4d79f;outline-offset:3px}
      @media(max-width:640px){.lt-room-activity-overlay{padding:9px}.lt-room-activity-panel{max-height:calc(100dvh - 18px)}.lt-room-activity-panel>header{padding:14px}.lt-room-activity-panel h2{font-size:20px}.lt-room-activity-content{padding:15px}.lt-room-activity-intro{font-size:10px}.lt-room-activity-notes{font-size:9px;padding:11px 11px 11px 25px}.lt-room-activity-choices{grid-template-columns:1fr;gap:8px}.lt-room-activity-choices button{min-height:59px;padding:11px 34px 11px 11px;font-size:10px}.lt-room-activity-choices.is-policy button{min-height:77px}.lt-room-activity-panel>footer{padding:9px 14px;font-size:6px;gap:8px}.lt-room-activity-actions>button{flex:1;font-size:9px}.lt-room-activity-complete p,.lt-room-activity-clue p{font-size:10px}}
      @media(max-height:500px) and (orientation:landscape){.lt-room-activity-overlay{padding:7px}.lt-room-activity-panel{max-height:calc(100dvh - 14px);width:min(730px,100%)}.lt-room-activity-panel>header{padding:10px 17px}.lt-room-activity-panel h2{font-size:18px;margin-top:4px}.lt-room-activity-content{padding:13px 17px}.lt-room-activity-intro{font-size:10px}.lt-room-activity-choices button{min-height:60px}.lt-room-activity-panel>footer{padding:8px 17px}}
    `;
    document.head.appendChild(style);
  }
}
