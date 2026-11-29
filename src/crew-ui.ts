import {
  CREW_MEMBERS,
  CrewId,
  TeamStationId,
  TeamState,
  RequestStage,
  getSeededStationTask,
  getSeededCrewObjective,
} from './crew';

export interface CrewUICallbacks {
  onAccept(id: CrewId): void;
  onClaim(id: CrewId): void;
  onTaskComplete(station: TeamStationId): void;
  onModalChange(open: boolean): void;
}

const STATUS_LABELS: Record<RequestStage, string> = {
  available: 'Bisa dibantu',
  active: 'Sedang dikerjakan',
  ready: 'Siap dilaporkan',
  completed: 'Sudah dibantu',
};

const AREAS: Record<CrewId, string> = {
  sari: 'Kubikel Finance · sisi kiri, dekat meja pemain',
  raka: 'Kubikel Creative · baris belakang kantor',
  bayu: 'Pos Security · sisi kanan, dekat lift',
};

const STATION_AREAS: Record<TeamStationId, string> = {
  printer: 'Printer di sisi jendela, dekat meja Mas Dika.',
  coffee: 'Baki pesanan di pantry belakang; terpisah dari kopimu sendiri.',
  power: 'Panel latihan K3 di dinding timur, sisi kanan kantor.',
};

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[char]!));
}

function money(value: number): string {
  return `Rp ${value.toLocaleString('id-ID')}`;
}

function portrait(id: CrewId, color: number): string {
  const outfit = `#${color.toString(16).padStart(6, '0')}`;
  const hair = id === 'sari'
    ? `<path d="M18 38Q14 7 32 7Q52 8 46 40L50 55H14Z" fill="${outfit}"/><ellipse cx="32" cy="26" rx="10" ry="13" fill="#d4a27a"/>`
    : `<ellipse cx="32" cy="25" rx="12" ry="15" fill="#c69b79"/><path d="M20 23L18 18Q18 7 32 8Q47 8 46 23L39 17L25 18Z" fill="#202b30"/>`;
  const accessory = id === 'raka'
    ? '<path d="M19 25h12v8H20Zm14 0h12v8H33Z" fill="none" stroke="#1a2730" stroke-width="2"/><path d="M30 28h4M17 25V18Q32 0 47 18v11" fill="none" stroke="#263b42" stroke-width="3"/>'
    : id === 'bayu'
    ? '<path d="M18 17v-5q14-8 28 0v5Z" fill="#263b3a"/><path d="M18 17h29" stroke="#a7c5b0" stroke-width="3"/><path d="M41 45h8v12h-8Z" fill="#253c3c"/>'
    : '<path d="M19 37q13 11 26 0" fill="none" stroke="#8a7399" stroke-width="3"/>';
  return `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect width="64" height="64" rx="14" fill="#152629"/><path d="M9 64v-9q2-14 23-14t23 14v9" fill="${outfit}"/>${hair}<circle cx="28" cy="27" r="1" fill="#253038"/><circle cx="36" cy="27" r="1" fill="#253038"/><path d="M29 34q3 2 6 0" fill="none" stroke="#8e5e4c" stroke-width="1.3"/>${accessory}<path d="M28 44l4 10 4-10" fill="none" stroke="#e2d9be" stroke-width="2"/><rect x="29" y="53" width="7" height="9" rx="1" fill="#e9e5d1"/></svg>`;
}

/** Small independent HUD and conversation layer; gameplay owns every state change. */
export class CrewUI {
  private button: HTMLButtonElement;
  private modal: HTMLElement | null = null;
  private latestTeam: TeamState | null = null;
  private lastSignature = '';
  private previousFocus: HTMLElement | null = null;
  private modalKind: 'journal' | 'dialogue' | 'station' | null = null;

  constructor(private callbacks: CrewUICallbacks) {
    this.injectStyles();
    this.button = document.createElement('button');
    this.button.id = 'lt-crew-toggle';
    this.button.type = 'button';
    this.button.className = 'lt-crew-button interactive-ui';
    this.button.hidden = true;
    this.button.setAttribute('aria-haspopup', 'dialog');
    this.button.setAttribute('aria-expanded', 'false');
    this.button.addEventListener('click', () => {
      if (this.latestTeam) this.openJournal(this.latestTeam);
    });
    document.addEventListener('keydown', (event) => {
      if (!this.modal) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        this.close();
      } else if (event.key === 'Tab') {
        const controls = Array.from(this.modal.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), [tabindex="0"]'
        ));
        if (!controls.length) return;
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && (document.activeElement === first || !this.modal.contains(document.activeElement))) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !this.modal.contains(document.activeElement))) {
          event.preventDefault();
          first.focus();
        }
        event.stopPropagation();
      }
    }, true);
  }

  update(team: TeamState, visible: boolean): void {
    this.latestTeam = team;
    const hud = document.querySelector('.lt-hud-left');
    if (hud && this.button.parentElement !== hud) hud.appendChild(this.button);
    this.button.hidden = !visible || !hud;
    if (!visible && this.modal) this.close();
    const signature = `${team.floor}|${team.taskSeed ?? 0}|${team.morale}|${team.completedCount}|${team.totalBonusRp}|${team.carriedItem}|${Object.values(team.requests).join(',')}`;
    if (signature === this.lastSignature) return;
    this.lastSignature = signature;
    const completed = Object.values(team.requests).filter((stage) => stage === 'completed').length;
    const ready = Object.values(team.requests).filter((stage) => stage === 'ready').length;
    const activeMember = CREW_MEMBERS.find((member) => team.requests[member.id] === 'active');
    const nextLabel = ready > 0
      ? `${ready} bantuan siap dilaporkan`
      : activeMember ? activeMember.requestTitle : 'Sapa Sari, Raka & Pak Bayu';
    this.button.innerHTML = `<span class="lt-crew-button-line"><strong>👥 TIM LEMBUR <span>${completed}/3</span></strong><span>Solidaritas ${team.morale}%</span></span><span class="lt-crew-button-note">${escapeHtml(team.carriedItem ? `☕ ${team.carriedItem}` : nextLabel)}</span>`;
    this.button.setAttribute('aria-label', `Buka jurnal tim lembur. Solidaritas ${team.morale} persen. ${ready > 0 ? `${ready} bantuan siap dilaporkan.` : nextLabel}`);
    this.button.classList.toggle('has-ready', ready > 0);
    if (this.modalKind === 'journal') this.renderJournal(team);
  }

  private openJournal(team: TeamState): void {
    this.show('journal', 'Jurnal Tim Lembur', 'BANTUAN OPSIONAL · SHIFT INI', 'journal');
    this.renderJournal(team);
  }

  private renderJournal(team: TeamState): void {
    const content = this.modal?.querySelector('.lt-crew-content');
    if (!content) return;
    content.innerHTML = `
      <div class="lt-crew-summary">
        <div><span>SOLIDARITAS TIM</span><strong>${team.morale}<small>%</small></strong></div>
        <div><span>BANTUAN SELESAI</span><strong>${team.completedCount}</strong></div>
        <div><span>INSENTIF TIM</span><strong class="lt-crew-money">${money(team.totalBonusRp)}</strong></div>
      </div>
      <div class="lt-crew-morale-track" role="progressbar" aria-label="Solidaritas tim" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${team.morale}"><span style="width:${Math.max(0, Math.min(100, team.morale))}%"></span></div>
      <p class="lt-crew-description">Saling bantu membuat shift terasa lebih ringan. Kafein saat ini berkurang <strong>${Math.round(team.morale * 0.3)}% lebih lambat</strong>; solidaritas bertahan sampai shift berakhir.</p>
      ${team.carriedItem ? `<div class="lt-crew-carry">☕ Sedang membawa <strong>${escapeHtml(team.carriedItem)}</strong>. Temui Raka untuk menyerahkan pesanan.</div>` : ''}
      <div class="lt-crew-journal-list">${CREW_MEMBERS.map((member) => {
        const stage = team.requests[member.id];
        const objective = stage === 'available' ? member.requestTitle
          : stage === 'completed' ? 'Bantuan di lantai ini sudah selesai. Terima kasih sudah saling jaga.'
          : stage === 'ready' ? `Kembali ke ${member.name} untuk menyerahkan hasil & menerima insentif.`
          : getSeededCrewObjective(member.id, team.floor, team.taskSeed ?? 0);
        return `<article class="lt-crew-journal-card is-${stage}" data-crew="${member.id}">
          <div class="lt-crew-member-top"><div class="lt-crew-avatar">${portrait(member.id, member.color)}</div><div><h3>${escapeHtml(member.name)}</h3><p>${escapeHtml(member.role)}</p></div><span class="lt-crew-status is-${stage}">${STATUS_LABELS[stage]}</span></div>
          <p class="lt-crew-location">${escapeHtml(AREAS[member.id])}</p>
          <p class="lt-crew-objective">${escapeHtml(objective)}</p>
          <div class="lt-crew-card-footer"><span>${money(member.rewardRp)} · +${member.sanityReward}% kewarasan</span><span>Denah: ${member.id === 'sari' ? 'S' : member.id === 'raka' ? 'R' : 'B'}</span></div>
        </article>`;
      }).join('')}</div>
      <p class="lt-crew-footnote">Dekati orangnya dan tekan <strong>E</strong> / <strong>Interaksi</strong> untuk mengobrol. Bantuan boleh dilewati; revisi laptop dan pilihan pintu tetap tujuan utama.</p>
    `;
  }

  openDialogue(id: CrewId, team: TeamState): void {
    const member = CREW_MEMBERS.find((candidate) => candidate.id === id);
    if (!member) return;
    const stage = team.requests[id];
    const seed = team.taskSeed ?? 0;
    const station = getSeededStationTask(member.stationId, team.floor, seed);
    const seededObjective = getSeededCrewObjective(member.id, team.floor, seed);
    const availableText = team.floor > 0 ? station.instructions : member.requestText;
    this.show('dialogue', member.name, member.role, id);
    const content = this.modal!.querySelector('.lt-crew-content')!;
    const words = stage === 'available' ? member.intro
      : stage === 'ready' ? member.readyText
      : stage === 'completed' ? member.thanks
      : 'Makasih sudah mau bantu. Aku tunggu di sini; kerjakan pelan-pelan, lalu kembali setelah selesai.';
    content.innerHTML = `
      <div class="lt-crew-conversation"><div class="lt-crew-avatar is-large">${portrait(member.id, member.color)}</div><div><span class="lt-crew-status is-${stage}">${STATUS_LABELS[stage]}</span><blockquote>“${escapeHtml(words)}”</blockquote></div></div>
      <section class="lt-crew-request"><span class="lt-crew-kicker">${stage === 'completed' ? 'CATATAN BANTUAN' : 'PERMINTAAN REKAN KERJA'}</span><h3>${escapeHtml(member.requestTitle)}</h3><p>${escapeHtml(stage === 'available' ? availableText : stage === 'completed' ? 'Insentif bantuan di lantai ini sudah diterima. Lanjutkan perjalanan dengan dukungan tim.' : seededObjective)}</p>
        ${stage === 'active' ? `<p class="lt-crew-location">📍 ${escapeHtml(STATION_AREAS[member.stationId])}</p>` : ''}
        <div class="lt-crew-reward"><span>INSENTIF</span><strong>${money(member.rewardRp)}</strong><span>+${member.sanityReward}% kewarasan · +20% solidaritas</span></div>
      </section>
      <div class="lt-crew-actions">
        ${stage === 'available' ? '<button type="button" id="lt-crew-accept" data-crew-accept class="lt-crew-primary">Aku bantu, ya</button>' : ''}
        ${stage === 'ready' ? '<button type="button" id="lt-crew-claim" data-crew-claim class="lt-crew-primary">Serahkan hasil & terima insentif</button>' : ''}
        <button type="button" id="lt-crew-return" class="lt-crew-secondary">${stage === 'available' ? 'Nanti dulu' : 'Kembali bekerja'}</button>
      </div>
      <p class="lt-crew-footnote">Bantuan bersifat opsional. Batas lantai tetap berlaku; pesanan yang belum selesai tidak dibawa ke lantai berikutnya.</p>
    `;
    let acted = false;
    content.querySelector('#lt-crew-accept')?.addEventListener('click', () => {
      if (acted) return;
      acted = true;
      this.close();
      this.callbacks.onAccept(id);
    });
    content.querySelector('#lt-crew-claim')?.addEventListener('click', () => {
      if (acted) return;
      acted = true;
      this.close();
      this.callbacks.onClaim(id);
    });
    content.querySelector('#lt-crew-return')?.addEventListener('click', () => this.close());
  }

  openStation(id: TeamStationId, team?: TeamState): void {
    const activeTeam = team ?? this.latestTeam;
    const station = getSeededStationTask(id, activeTeam?.floor ?? 0, activeTeam?.taskSeed ?? 0);
    if (!station) return;
    this.show('station', station.title, 'BANTUAN TIM · TANPA BATAS WAKTU', id);
    const content = this.modal!.querySelector('.lt-crew-content')!;
    content.innerHTML = `
      <p class="lt-crew-description">${escapeHtml(station.instructions)}</p>
      <ol class="lt-crew-task-steps">${station.steps.map((label, index) => `<li data-step="${index}"><span>${index + 1}</span>${escapeHtml(label)}</li>`).join('')}</ol>
      <div class="lt-crew-task-choices">${station.choices.map((label, index) => `<button type="button" class="lt-crew-choice" data-choice="${index}" data-team-choice="${escapeHtml(label)}">${escapeHtml(label)}</button>`).join('')}</div>
      <p id="lt-crew-task-status" class="lt-crew-task-status" role="status" aria-live="polite">Pilih langkah pertama untuk mulai.</p>
      <div class="lt-crew-actions"><button type="button" id="lt-crew-task-finish" class="lt-crew-primary" disabled>Selesaikan bantuan</button><button type="button" id="lt-crew-task-cancel" class="lt-crew-secondary">Kembali dulu</button></div>
    `;
    let progress = 0;
    let completed = false;
    const status = content.querySelector('#lt-crew-task-status')!;
    const finish = content.querySelector('#lt-crew-task-finish') as HTMLButtonElement;
    const choices = content.querySelectorAll<HTMLButtonElement>('.lt-crew-choice');
    choices.forEach((button) => button.addEventListener('click', () => {
      if (completed || progress >= station.steps.length) return;
      const choice = station.choices[Number(button.dataset.choice)];
      if (choice === station.steps[progress]) {
        progress += 1;
        status.textContent = progress === station.steps.length
          ? 'Selesai. Simpan hasilnya, lalu kembali ke rekan yang meminta bantuan.'
          : `Langkah ${progress} benar. Lanjutkan langkah ${progress + 1}.`;
        status.classList.remove('is-error');
      } else {
        progress = 0;
        status.textContent = 'Urutannya belum sesuai. Coba lagi dari langkah pertama; tidak ada penalti.';
        status.classList.add('is-error');
      }
      content.querySelectorAll<HTMLElement>('[data-step]').forEach((step) => {
        step.classList.toggle('is-done', Number(step.dataset.step) < progress);
        step.classList.toggle('is-next', Number(step.dataset.step) === progress);
      });
      finish.disabled = progress !== station.steps.length;
      if (!finish.disabled) choices.forEach((choiceButton) => { choiceButton.disabled = true; });
    }));
    finish.addEventListener('click', () => {
      if (completed || progress !== station.steps.length) return;
      completed = true;
      this.close();
      this.callbacks.onTaskComplete(id);
    });
    content.querySelector('#lt-crew-task-cancel')?.addEventListener('click', () => this.close());
    content.querySelector('[data-step="0"]')?.classList.add('is-next');
  }

  close(): void {
    if (!this.modal) return;
    this.modal.remove();
    this.modal = null;
    this.modalKind = null;
    this.button.setAttribute('aria-expanded', 'false');
    const focus = this.previousFocus;
    this.previousFocus = null;
    if (focus?.isConnected) focus.focus({ preventScroll: true });
    this.callbacks.onModalChange(false);
  }

  private show(kind: 'journal' | 'dialogue' | 'station', title: string, subtitle: string, key: string): void {
    const alreadyOpen = Boolean(this.modal);
    if (!alreadyOpen) this.previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.modal?.remove();
    this.modalKind = kind;
    const overlay = document.createElement('div');
    overlay.id = 'lt-crew-modal';
    overlay.className = 'lt-crew-overlay interactive-ui';
    overlay.dataset.kind = kind;
    overlay.dataset.key = key;
    overlay.innerHTML = `<section class="lt-crew-modal" role="dialog" aria-modal="true" aria-labelledby="lt-crew-modal-title" tabindex="-1"><header class="lt-crew-modal-header"><div><span class="lt-crew-kicker">${escapeHtml(subtitle)}</span><h2 id="lt-crew-modal-title">${escapeHtml(title)}</h2></div><button type="button" id="lt-crew-close" data-crew-close class="lt-crew-close" aria-label="Tutup dialog">✕</button></header><div class="lt-crew-content"></div><footer class="lt-crew-modal-footer">LEMBUR TERAKHIR <span>Jaga kerjaan. Jaga teman.</span></footer></section>`;
    this.modal = overlay;
    (document.getElementById('ui-root') || document.body).appendChild(overlay);
    overlay.querySelector('#lt-crew-close')!.addEventListener('click', () => this.close());
    overlay.addEventListener('click', (event) => { if (event.target === overlay) this.close(); });
    overlay.addEventListener('pointerdown', (event) => event.stopPropagation());
    this.button.setAttribute('aria-expanded', 'true');
    if (!alreadyOpen) this.callbacks.onModalChange(true);
    (overlay.querySelector('#lt-crew-close') as HTMLButtonElement).focus({ preventScroll: true });
  }

  private injectStyles(): void {
    if (document.getElementById('lt-crew-styles')) return;
    const style = document.createElement('style');
    style.id = 'lt-crew-styles';
    style.textContent = `
      .lt-crew-button { display:flex; flex-direction:column; gap:5px; width:100%; border:1px solid #45635e; border-radius:6px; background:rgba(9,23,26,.94); color:#d6e6df; padding:8px 10px; text-align:left; cursor:pointer; font:inherit; pointer-events:auto; }
      .lt-crew-button[hidden] { display:none; }
      .lt-crew-button:hover { border-color:#b4cdb7; background:#16312f; }
      .lt-crew-button-line { display:flex; align-items:center; justify-content:space-between; gap:8px; font-size:10px; }
      .lt-crew-button-line strong { letter-spacing:.6px; color:#dce9d5; white-space:nowrap; }
      .lt-crew-button-line strong span { color:#a8d8c4; letter-spacing:0; }
      .lt-crew-button-line>span { font-size:9px; color:#a8bfb7; }
      .lt-crew-button-note { font-size:9px; color:#a8bfb7; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:100%; }
      .lt-crew-button.has-ready { border-color:#81c3a7; }
      .lt-crew-button:focus-visible,.lt-crew-overlay button:focus-visible { outline:2px solid #dfcca0; outline-offset:3px; }
      .lt-crew-overlay { position:absolute; inset:0; z-index:100; display:flex; align-items:center; justify-content:center; background:rgba(2,8,12,.79); padding:max(18px,var(--safe-top)) max(18px,var(--safe-right)) max(18px,var(--safe-bottom)) max(18px,var(--safe-left)); backdrop-filter:blur(5px); pointer-events:auto; touch-action:pan-y; }
      .lt-crew-modal { width:min(700px,100%); max-height:100%; max-height:calc(100dvh - max(36px,env(safe-area-inset-top) + env(safe-area-inset-bottom))); display:flex; flex-direction:column; border:1px solid #4a655f; border-radius:12px; background:#0b171c; color:#d7e4df; box-shadow:0 24px 100px rgba(0,0,0,.7); overflow:hidden; font-family:'JetBrains Mono','Courier New',monospace; }
      .lt-crew-modal-header { display:flex; align-items:center; justify-content:space-between; gap:16px; padding:22px 24px 18px; border-bottom:1px solid #28423e; background:linear-gradient(100deg,#18312f,#0c1b21); flex-shrink:0; }
      .lt-crew-kicker { font-size:9px; letter-spacing:1.3px; font-weight:700; color:#abc5b4; display:block; }
      .lt-crew-modal h2 { margin:7px 0 0; font-family:'Space Grotesk',sans-serif; font-size:25px; color:#f1ebd5; }
      .lt-crew-close { width:38px; height:38px; min-width:38px; border:1px solid #4f6863; border-radius:6px; background:#112524; color:#d3dfd6; cursor:pointer; font-size:17px; }
      .lt-crew-content { min-height:0; overflow:auto; padding:22px 24px; overscroll-behavior:contain; touch-action:pan-y; -webkit-overflow-scrolling:touch; }
      .lt-crew-modal p { font-size:12px; line-height:1.7; }
      .lt-crew-description { color:#b8cac3; margin:0 0 16px; }
      .lt-crew-description strong { color:#e3d4aa; }
      .lt-crew-summary { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:12px; margin-bottom:13px; }
      .lt-crew-summary>div { min-width:0; }
      .lt-crew-summary span { display:block; color:#89a79c; font-size:9px; letter-spacing:.5px; }
      .lt-crew-summary strong { display:block; color:#e8e5d3; font-size:26px; margin-top:5px; }
      .lt-crew-summary strong small { font-size:13px; color:#8da89e; margin-left:3px; }
      .lt-crew-summary strong.lt-crew-money { color:#bad3ba; font-size:19px; padding-top:5px; white-space:nowrap; }
      .lt-crew-morale-track { height:5px; background:#213333; border-radius:4px; overflow:hidden; margin-bottom:12px; }
      .lt-crew-morale-track>span { display:block; height:100%; background:#97bd9c; transition:width .2s ease; }
      .lt-crew-carry { background:#342f22; color:#e5d3a6; border:1px solid #66583c; padding:12px 14px; margin-bottom:16px; border-radius:6px; font-size:12px; line-height:1.6; }
      .lt-crew-journal-list { display:grid; gap:12px; }
      .lt-crew-journal-card { border:1px solid #29413f; border-radius:8px; background:#102025; padding:15px; }
      .lt-crew-journal-card.is-ready { border-color:#719e84; }
      .lt-crew-journal-card.is-completed { opacity:.74; }
      .lt-crew-member-top { display:flex; align-items:center; gap:11px; }
      .lt-crew-avatar { width:46px; height:46px; flex-shrink:0; }
      .lt-crew-avatar svg { display:block; width:100%; height:100%; }
      .lt-crew-member-top h3 { color:#ece7d7; font-size:14px; margin:0 0 4px; }
      .lt-crew-member-top p { color:#8faaa1; font-size:10px; line-height:1.4; margin:0; }
      .lt-crew-status { display:inline-block; border:1px solid #425754; border-radius:4px; padding:4px 6px; font-size:9px; color:#adc1b8; line-height:1.25; }
      .lt-crew-member-top>.lt-crew-status { margin-left:auto; text-align:center; }
      .lt-crew-status.is-active { color:#e3ce9d; border-color:#6b5f42; background:#302e21; }
      .lt-crew-status.is-ready { color:#c3e5c9; border-color:#719e84; background:#203b2e; }
      .lt-crew-location { color:#8ca79f; font-size:10px!important; margin:10px 0 5px; }
      .lt-crew-objective { color:#c7d6cb; margin:0; }
      .lt-crew-card-footer { display:flex; justify-content:space-between; gap:10px; margin-top:12px; padding-top:10px; border-top:1px solid #263b39; color:#b9c9af; font-size:9px; line-height:1.6; }
      .lt-crew-footnote { color:#8da79f; font-size:10px!important; margin:16px 0 0; }
      .lt-crew-conversation { display:flex; gap:18px; align-items:flex-start; margin-bottom:22px; }
      .lt-crew-avatar.is-large { width:80px; height:80px; }
      .lt-crew-conversation blockquote { margin:12px 0 0; font-size:14px; line-height:1.8; color:#e0dfc9; }
      .lt-crew-request { padding:18px; border:1px solid #344d46; border-radius:8px; background:#13251f; }
      .lt-crew-request h3 { font-size:17px; color:#e5d7af; margin:8px 0 10px; }
      .lt-crew-request p { color:#bdcbbd; margin:0; }
      .lt-crew-reward { display:flex; flex-wrap:wrap; align-items:center; gap:8px 12px; padding-top:14px; margin-top:14px; border-top:1px solid #35483b; }
      .lt-crew-reward span { font-size:9px; color:#a0b89e; }
      .lt-crew-reward strong { color:#e8d7a5; font-size:15px; }
      .lt-crew-actions { display:flex; flex-wrap:wrap; gap:10px; margin-top:20px; }
      .lt-crew-actions button { min-height:44px; border-radius:6px; padding:11px 15px; font:700 11px 'JetBrains Mono','Courier New',monospace; cursor:pointer; }
      .lt-crew-primary { border:1px solid #b2be95; color:#16251e; background:#ced3b0; }
      .lt-crew-primary:hover:not(:disabled) { background:#e6e1bc; }
      .lt-crew-secondary { border:1px solid #465f58; color:#c0d3c9; background:#142721; }
      .lt-crew-secondary:hover { background:#213a30; }
      .lt-crew-actions button:disabled { opacity:.4; cursor:default; }
      .lt-crew-modal-footer { display:flex; justify-content:space-between; gap:10px; flex-shrink:0; padding:12px 24px; border-top:1px solid #283f3b; color:#819d90; font-size:8px; letter-spacing:1.2px; }
      .lt-crew-modal-footer span { color:#a4b29c; letter-spacing:0; }
      .lt-crew-task-steps { list-style:none; padding:0; display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; margin:18px 0; }
      .lt-crew-task-steps li { display:flex; align-items:center; gap:8px; border:1px solid #344d49; padding:12px 8px; color:#9db0a8; font-size:10px; line-height:1.5; border-radius:6px; }
      .lt-crew-task-steps li>span { display:grid; place-items:center; width:20px; height:20px; flex-shrink:0; border:1px solid #405d53; border-radius:50%; font-size:10px; }
      .lt-crew-task-steps li.is-next { border-color:#b09b65; color:#e4cf98; }
      .lt-crew-task-steps li.is-done { background:#22392a; border-color:#69866e; color:#b8d5b6; }
      .lt-crew-task-choices { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; }
      .lt-crew-choice { background:#172a2b; color:#d7ded1; border:1px solid #49625b; min-height:49px; padding:10px; font:700 12px 'JetBrains Mono','Courier New',monospace; cursor:pointer; border-radius:6px; line-height:1.6; }
      .lt-crew-choice:hover:not(:disabled) { border-color:#d3c7a0; background:#273a32; }
      .lt-crew-choice:disabled { opacity:.5; cursor:default; }
      .lt-crew-task-status { min-height:40px; margin:16px 0 0; color:#a9cbb7; }
      .lt-crew-task-status.is-error { color:#e7b78b; }
      @media(max-width:640px) {
        .lt-crew-button { padding:7px; gap:4px; }
        .lt-crew-button-line { gap:3px; font-size:9px; }
        .lt-crew-button-line>span { font-size:8px; }
        .lt-crew-button-line strong { letter-spacing:0; }
        .lt-crew-button-note { font-size:8px; }
        .lt-crew-overlay { padding:max(10px,var(--safe-top)) max(10px,var(--safe-right)) max(10px,var(--safe-bottom)) max(10px,var(--safe-left)); }
        .lt-crew-modal { max-height:calc(100dvh - 20px); border-radius:9px; }
        .lt-crew-modal-header { padding:16px; gap:10px; }
        .lt-crew-modal h2 { font-size:22px; }
        .lt-crew-content { padding:16px; }
        .lt-crew-summary { gap:8px; }
        .lt-crew-summary span { font-size:8px; }
        .lt-crew-summary strong { font-size:22px; }
        .lt-crew-summary strong.lt-crew-money { font-size:14px; padding-top:6px; }
        .lt-crew-member-top { flex-wrap:wrap; gap:8px; }
        .lt-crew-member-top>.lt-crew-status { margin-left:54px; margin-top:-1px; }
        .lt-crew-member-top>div:nth-child(2) { flex:1; min-width:120px; }
        .lt-crew-journal-card { padding:12px; }
        .lt-crew-avatar.is-large { width:58px; height:58px; }
        .lt-crew-conversation { gap:12px; }
        .lt-crew-conversation blockquote { font-size:12px; }
        .lt-crew-request { padding:14px; }
        .lt-crew-request h3 { font-size:15px; }
        .lt-crew-actions button { flex:1 1 140px; }
        .lt-crew-modal-footer { padding:10px 16px; font-size:7px; letter-spacing:.8px; }
        .lt-crew-task-steps li { font-size:9px; padding:9px 6px; gap:5px; }
        .lt-crew-task-steps li>span { width:17px; height:17px; font-size:9px; }
        .lt-crew-choice { font-size:11px; }
      }
      @media(max-height:500px) {
        .lt-crew-overlay { padding:8px max(12px,var(--safe-right)) 8px max(12px,var(--safe-left)); }
        .lt-crew-modal { max-height:calc(100dvh - 16px); }
        .lt-crew-modal-header { padding:10px 18px; }
        .lt-crew-modal h2 { font-size:19px; margin-top:4px; }
        .lt-crew-content { padding:14px 18px; }
        .lt-crew-modal-footer { padding:8px 18px; }
        .lt-crew-button { padding:5px 7px; }
        .lt-crew-button-note { display:none; }
      }
      @media(prefers-reduced-motion:reduce) { .lt-crew-morale-track>span { transition:none; } }
    `;
    document.head.appendChild(style);
  }
}
