import { NIGHTWATCH_HIDING_SPOTS, NightwatchState, getNightwatchCrew, getSupervisorProfile } from './nightwatch';
import { ROOM_DEFINITIONS } from './rooms';
import { POWER_SECTORS, PowerState, isPowerChallengeUnresolved } from './power';

export interface NightwatchUICallbacks {
  onStart(): void;
  onClaim(): void;
  onStartBlackout(): void;
  onClaimPower(): void;
  onModalChange(open: boolean): void;
  onLeaveHiding(): void;
}
const esc = (text: string) => text.replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]!));
const CREW_STATUS = { waiting: 'Belum diajak', evacuating: 'Menuju titik aman', holding: 'Menunggu perintah', safe: 'Sudah aman' };
const THREAT_LABELS = {
  dormant: 'Patroli belum aktif', grace: 'Persiapan', patrol: 'Sedang berpatroli',
  investigate: 'Memeriksa suara', chase: 'Mengejar kamu', cooldown: 'Patroli menjauh',
};
const roomName = (id: string) => ROOM_DEFINITIONS.find((room) => room.id === id)?.name || id;

/** Read-only HUD help and physical-intercom briefing. Hiding never opens a modal or pauses the world. */
export class NightwatchUI {
  private button: HTMLButtonElement;
  private hidingHint: HTMLElement;
  private modal: HTMLElement | null = null;
  private previousFocus: HTMLElement | null = null;
  private state: NightwatchState | null = null;
  private visible = false;
  private power: PowerState | undefined;
  private physicalBriefing = false;
  private lastHudKey = '';
  private lastHidingKey = '';
  private lastDialogKey = '';
  private leavingHiding = false;
  private lastObservedHiding: string | null = null;

  constructor(private callbacks: NightwatchUICallbacks) {
    this.injectStyles();
    this.button = document.createElement('button');
    this.button.id = 'lt-nightwatch-toggle';
    this.button.type = 'button'; this.button.hidden = true;
    this.button.className = 'lt-nightwatch-toggle interactive-ui';
    this.button.setAttribute('aria-haspopup', 'dialog'); this.button.setAttribute('aria-expanded', 'false');
    this.button.addEventListener('click', () => { if (this.visible && this.state && !this.hasOtherDialog()) this.openHelp(this.state); });
    this.hidingHint = document.createElement('div');
    this.hidingHint.id = 'lt-nightwatch-hiding';
    this.hidingHint.className = 'lt-nightwatch-hiding';
    this.hidingHint.hidden = true;
    this.hidingHint.innerHTML = '<div><strong id="lt-nightwatch-hide-title">BERSEMBUNYI</strong><small>Patroli dan kebutuhan tubuh tetap berjalan.</small></div><button type="button" id="lt-nightwatch-leave-hiding">Keluar [E / Esc]</button>';
    (document.getElementById('ui-root') || document.body).appendChild(this.hidingHint);
    this.hidingHint.querySelector('button')!.addEventListener('click', () => this.leaveHiding());
    document.addEventListener('keydown', (event) => {
      if (this.modal && event.key === 'Escape') {
        event.preventDefault(); event.stopImmediatePropagation(); this.close(); return;
      }
      if (this.modal && event.key === 'Tab') {
        const controls = Array.from(this.modal.querySelectorAll<HTMLElement>('button:not([disabled]),[tabindex="0"]'));
        const first = controls[0]; const last = controls[controls.length - 1];
        if (first && event.shiftKey && (document.activeElement === first || !this.modal.contains(document.activeElement))) {
          event.preventDefault(); last.focus();
        } else if (last && !event.shiftKey && (document.activeElement === last || !this.modal.contains(document.activeElement))) {
          event.preventDefault(); first.focus();
        }
        event.stopPropagation(); return;
      }
      const typing = event.target instanceof Element && Boolean(event.target.closest('input,textarea,select,[contenteditable="true"]'));
      if (!this.visible || !this.state?.hiddenAt || typing || this.modal || this.hasOtherDialog()) return;
      if (event.code === 'KeyE' || event.key === 'Escape') {
        event.preventDefault(); event.stopImmediatePropagation();
        if (!event.repeat) this.leaveHiding();
      }
    }, true);
  }

  isOpen(): boolean { return this.modal !== null; }

  update(state: NightwatchState, visible: boolean, power?: PowerState): void {
    this.power = power;
    const previousHide = this.lastObservedHiding;
    this.lastObservedHiding = state.hiddenAt;
    this.state = state; this.visible = visible;
    const hud = document.querySelector('.lt-hud-left');
    if (hud && this.button.parentElement !== hud) hud.appendChild(this.button);
    this.button.hidden = !visible || !hud;
    if (!visible && this.modal) this.close();
    if (!state.hiddenAt || previousHide !== state.hiddenAt) this.leavingHiding = false;
    const supervisor = getSupervisorProfile(state);
    const safe = Object.values(state.crew).filter((status) => status === 'safe').length;
    const alert = Math.round(Math.max(0, Math.min(1, state.threat.alert)) * 100);
    const noise = state.threat.noiseRemainingSec > 0 ? Math.round(Math.max(0, Math.min(1, state.threat.noiseStrength / 18)) * 100) : 0;
    const grace = Math.max(0, Math.ceil(state.threat.graceSec));
    const waiting = getNightwatchCrew(state).find((person) => state.crew[person.id] === 'waiting');
    const walking = getNightwatchCrew(state).find((person) => state.crew[person.id] === 'evacuating');
    const holding = getNightwatchCrew(state).find((person) => state.crew[person.id] === 'holding');
    const pendingPower = power && isPowerChallengeUnresolved(power);
    const objective = state.status === 'idle' ? 'Mulai di interkom dekat lift'
      : safe === 3 && pendingPower ? `Pulihkan listrik: ${power.restored.length}/${POWER_SECTORS.length} panel`
      : state.status === 'ready' ? '3 rekan aman · lapor ke interkom'
      : state.status === 'completed' ? 'Laporan lantai ini sudah diterima'
      : holding ? `${holding.name} menunggu perintah radio`
      : waiting ? `Ajak ${waiting.name} · ${roomName(waiting.room)}`
      : walking ? 'Buka jalur ke kantor utama' : 'Kembali ke titik aman kantor utama';
    const searching = (state.threat.searchRemainingSec ?? 0) > 0;
    const threat = state.threat.mode === 'grace' ? `Persiapan ${grace} dtk`
      : searching ? 'Menyisir jejak terakhir' : THREAT_LABELS[state.threat.mode];
    const powerKey = power ? `${power.armed}|${power.tripped}|${power.restored.join(',')}|${power.rewardClaimed}|${Math.ceil(power.tripRemainingSec)}` : '';
    const hudKey = `${state.variant?.key ?? "default"}|${powerKey}|${state.floor}|${state.status}|${Object.values(state.crew).join(',')}|${state.threat.mode}|${searching}|${grace}|${alert}|${noise}`;
    if (hudKey !== this.lastHudKey) {
      this.lastHudKey = hudKey;
      const active = state.status === 'active';
      this.button.classList.toggle('is-alert', state.threat.mode === 'chase');
      this.button.classList.toggle('is-ready', state.status === 'ready');
      this.button.innerHTML = `<span class="lt-nightwatch-top"><strong>EVAKUASI <span>${safe}/3${power?.armed ? ` · ⚡${power.restored.length}/${POWER_SECTORS.length}` : ''}</span></strong><span>${active ? esc(threat) : state.status === 'ready' ? 'SIAP LAPOR' : state.status === 'completed' ? 'SELESAI' : 'OPSIONAL'}</span></span><span class="lt-nightwatch-objective-line"><span class="lt-nightwatch-objective">${esc(objective)}</span>${active ? `<span class="lt-nightwatch-person-statuses">${getNightwatchCrew(state).map((person) => `<i class="is-${state.crew[person.id]}" title="${esc(person.name)}: ${CREW_STATUS[state.crew[person.id]]}">${person.name.charAt(0)}${state.crew[person.id] === 'safe' ? '✓' : state.crew[person.id] === 'evacuating' ? '→' : state.crew[person.id] === 'holding' ? 'Ⅱ' : '○'}</i>`).join('')}</span>` : ''}</span>${active ? `<span class="lt-nightwatch-meter-line"><span title="Deteksi pengawas">${esc(supervisor.name)} · ${alert}%</span><span>Suara ${noise}%</span></span><span class="lt-nightwatch-meter" role="progressbar" aria-label="Deteksi patroli" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${alert}"><i style="width:${alert}%"></i></span>` : ''}`;
      this.button.setAttribute('aria-label', `Buka panduan evakuasi. ${safe} dari tiga rekan aman. ${objective}. ${active ? `${supervisor.name}. ${threat}` : ''}`);
    }
    const hideKey = `${visible}|${state.hiddenAt}|${this.leavingHiding}|${Boolean(this.modal)}|${this.hasOtherDialog()}`;
    if (hideKey !== this.lastHidingKey) {
      this.lastHidingKey = hideKey;
      this.hidingHint.hidden = !visible || !state.hiddenAt || Boolean(this.modal) || this.hasOtherDialog();
      const spot = NIGHTWATCH_HIDING_SPOTS.find((candidate) => candidate.id === state.hiddenAt);
      this.hidingHint.querySelector('#lt-nightwatch-hide-title')!.textContent = spot ? `BERSEMBUNYI · ${spot.name}` : 'BERSEMBUNYI';
      (this.hidingHint.querySelector('button') as HTMLButtonElement).disabled = this.leavingHiding;
    }
    const dialogKey = this.getDialogKey(state);
    if (this.modal && dialogKey !== this.lastDialogKey) { this.lastDialogKey = dialogKey; this.renderDialog(state); }
  }

  openBriefing(state: NightwatchState, power?: PowerState): void {
    this.state = state; this.power = power;
    this.show(true);
    this.renderDialog(state);
  }

  private openHelp(state: NightwatchState): void {
    this.show(false);
    this.renderDialog(state);
  }

  private show(physical: boolean): void {
    if (!this.modal) this.previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const wasOpen = Boolean(this.modal);
    this.modal?.remove(); this.physicalBriefing = physical;
    const overlay = document.createElement('div');
    overlay.id = 'lt-nightwatch-modal'; overlay.dataset.physical = String(physical);
    overlay.className = 'lt-nightwatch-overlay interactive-ui';
    overlay.innerHTML = `<section class="lt-nightwatch-panel" role="dialog" aria-modal="true" aria-labelledby="lt-nightwatch-title" tabindex="-1"><header><div><span class="lt-nightwatch-kicker">${physical ? 'INTERKOM FISIK · TITIK AMAN KANTOR UTAMA' : 'PANDUAN EVAKUASI · LAPORAN BACA SAJA'}</span><h2 id="lt-nightwatch-title">Operasi Evakuasi Jam Nol</h2></div><button type="button" data-nightwatch-close aria-label="Tutup panduan evakuasi">✕</button></header><div class="lt-nightwatch-content"></div><footer>JANGAN TINGGALKAN REKAN <span>Mulai dan laporkan operasi di interkom.</span></footer></section>`;
    this.modal = overlay; this.lastDialogKey = '';
    (document.getElementById('ui-root') || document.body).appendChild(overlay);
    overlay.querySelector('[data-nightwatch-close]')!.addEventListener('click', () => this.close());
    overlay.addEventListener('click', (event) => { if (event.target === overlay) this.close(); });
    overlay.addEventListener('pointerdown', (event) => event.stopPropagation());
    this.button.setAttribute('aria-expanded', 'true'); this.hidingHint.hidden = true;
    if (!wasOpen) this.callbacks.onModalChange(true);
    (overlay.querySelector('[data-nightwatch-close]') as HTMLButtonElement).focus({ preventScroll: true });
  }

  private getDialogKey(state: NightwatchState): string {
    const power = this.power;
    const powerKey = power ? `${power.armed}|${power.tripped}|${power.restored.join(',')}|${power.rewardClaimed}|${Math.ceil(power.tripRemainingSec)}` : '';
    return `${state.variant?.key ?? 'default'}|${powerKey}|${state.floor}|${state.status}|${Object.values(state.crew).join(',')}|${state.rewardedFloors.join(',')}|${state.totalRescued}|${state.totalBonusRp}|${state.caughtCount}`;
  }

  private renderDialog(state: NightwatchState): void {
    const content = this.modal?.querySelector('.lt-nightwatch-content');
    if (!content) return;
    const power = this.power;
    const supervisor = getSupervisorProfile(state);
    this.lastDialogKey = this.getDialogKey(state);
    const rewarded = state.rewardedFloors.includes(state.floor);
    const canStart = this.physicalBriefing && state.status === 'idle' && !rewarded;
    const canStartBlackout = canStart && Boolean(power) && !power?.armed;
    const canClaimPower = this.physicalBriefing && (state.status === 'ready' || state.status === 'completed') && Boolean(power?.armed && power.tripped && power.restored.length === POWER_SECTORS.length && !power.rewardClaimed) && Object.values(state.crew).every((status) => status === 'safe');
    const powerStatus = !power?.armed ? '' : `<section class="lt-nightwatch-power"><span class="lt-nightwatch-kicker">EVAKUASI SAAT BLACKOUT · ${power.restored.length}/${POWER_SECTORS.length} SEKTOR PULIH</span><p>${power.rewardClaimed ? '✓ Bonus pemulihan Rp 30.000 sudah diterima.' : !power.tripped ? `Listrik akan padam saat persiapan berakhir. Cari panel fisik di ${POWER_SECTORS.length} sektor.` : 'Pulihkan panel fisik agar lampu, CCTV, dan speaker sektornya kembali menyala. Radio rekan tetap memakai baterai.'}</p><div>${POWER_SECTORS.map((sector) => `<span class="${power.restored.includes(sector.id) ? 'is-restored' : ''}"><b>${power.restored.includes(sector.id) ? '✓' : '○'} ${esc(sector.name)}</b><small>${esc(sector.location)}</small></span>`).join('')}</div><p>Ikuti pola A–D pada tiap panel. Panel berjalan langsung: pengawas dan kebutuhan tubuh tetap aktif. Pulihkan seluruh ${POWER_SECTORS.length} panel dan amankan semua rekan, lalu lapor di interkom untuk bonus Rp 30.000.</p></section>`;
    const canClaim = this.physicalBriefing && state.status === 'ready' && !rewarded;
    content.innerHTML = `<p class="lt-nightwatch-intro">Tiga rekan menunggu di beberapa divisi dan fasilitas karyawan. Ajak mereka keluar, buka jalurnya, dan pastikan mereka berjalan sampai titik aman di kantor utama. Operasi ini opsional.</p>${state.variant ? `<p class="lt-nightwatch-readonly">${esc(state.variant.objectiveLabel)}</p>` : ""}<section class="lt-nightwatch-supervisor" data-supervisor-profile="${supervisor.id}"><strong>PENGAWAS · ${esc(supervisor.name)}</strong><p>${esc(supervisor.description)}</p></section>${powerStatus}<div class="lt-nightwatch-reward"><div><span>LAPORAN 3 REKAN AMAN</span><strong>Rp 45.000 <small>+8% kewarasan</small></strong></div><span>Sekali per lantai<br>untuk shift ini</span></div><div class="lt-nightwatch-crew-list">${getNightwatchCrew(state).map((person) => `<article class="is-${state.crew[person.id]}"><span class="lt-nightwatch-person-dot" style="background:#${person.color.toString(16).padStart(6,'0')}"></span><div><h3>${esc(person.name)} <small>${esc(person.role)}</small></h3><p>${esc(roomName(person.room))}</p></div><b>${CREW_STATUS[state.crew[person.id]]}</b></article>`).join('')}</div><section class="lt-nightwatch-plan"><span class="lt-nightwatch-kicker">RENCANAKAN JALUR SEBELUM MULAI</span><ol><li>Dekati setiap rekan dan tekan <strong>E / Interaksi</strong> untuk mengajak. Mereka akan berjalan menuju titik aman.</li><li>Pintu tertutup menghalangi rekan dan patroli. Buka pintu di jalur evakuasi; menutup pintu dapat memutus pandangan pengejar.</li><li>Patroli mendengar <strong>sprint dan suara pintu</strong>. Meter deteksi memberi peringatan sebelum pengejaran; tersedia <strong>${state.variant?.graceSec ?? 8} detik persiapan</strong> setelah operasi dimulai.</li><li>Putus pandangan dengan dinding atau pintu: pengawas mengingat posisi terakhir sekitar ${supervisor.memorySec} detik, lalu menyisir titik sekitar yang bisa dicapai hingga ${supervisor.searchSec} detik sebelum kembali berpatroli. Tempat persembunyian tidak memberinya posisi terbarumu.</li><li>Gunakan <strong>E / Interaksi</strong> pada tempat persembunyian, lalu keluar dengan <strong>E / Esc</strong> atau tombol di layar. Waktu, patroli, kafein, dan kebutuhan tubuh tetap berjalan saat bersembunyi.</li><li>Sesudah ketiganya aman, kembali ke <strong>interkom dekat lift</strong> untuk menyerahkan laporan dan menerima insentif.</li></ol><div class="lt-nightwatch-hide-locations">${NIGHTWATCH_HIDING_SPOTS.map((spot) => `<span>${esc(spot.name)} · ${esc(roomName(spot.room))}</span>`).join('')}</div></section><p class="lt-nightwatch-risk">Tertangkap: −18% kewarasan dan −8% kafein. Rekan yang masih berjalan kembali menunggu saat berganti lantai; rekan yang sudah aman tetap tercatat pada lantai itu selama shift ini. Laporan yang sudah dibayar tidak bisa diklaim ulang.</p><div class="lt-nightwatch-run-summary"><span>Dievakuasi: <strong>${state.totalRescued}</strong></span><span>Insentif: <strong>Rp ${state.totalBonusRp.toLocaleString('id-ID')}</strong></span><span>Tertangkap: <strong>${state.caughtCount}</strong></span></div>${!this.physicalBriefing ? '<p class="lt-nightwatch-readonly">Panel ini hanya panduan. Dekati interkom fisik untuk memulai operasi atau menyerahkan laporan.</p>' : ''}${canStartBlackout ? `<p class="lt-nightwatch-readonly">Normal: 3 rekan, Rp 45.000. Blackout: lampu dan CCTV padam setelah persiapan 8 detik; pulihkan ${POWER_SECTORS.length} panel sambil evakuasi untuk tambahan Rp 30.000. Keduanya opsional.</p>` : ''}<div class="lt-nightwatch-actions">${canStart ? '<button type="button" id="lt-nightwatch-start" class="lt-nightwatch-primary">Evakuasi normal · mulai</button>' : ''}${canStartBlackout ? '<button type="button" id="lt-nightwatch-start-blackout" class="lt-nightwatch-secondary">Evakuasi saat blackout · +Rp 30.000</button>' : ''}${canClaimPower ? '<button type="button" id="lt-nightwatch-claim-power" class="lt-nightwatch-primary">Lapor pemulihan · klaim Rp 30.000</button>' : ''}${canClaim ? '<button type="button" id="lt-nightwatch-claim" class="lt-nightwatch-primary">Serahkan laporan · klaim Rp 45.000</button>' : ''}<button type="button" class="lt-nightwatch-secondary" data-nightwatch-return>${state.status === 'active' ? 'Lanjutkan evakuasi' : 'Kembali ke kantor'}</button></div>${rewarded || state.status === 'completed' ? '<p class="lt-nightwatch-completed">✓ Laporan evakuasi lantai ini sudah tercatat.</p>' : state.status === 'ready' ? '<p class="lt-nightwatch-completed">✓ Ketiga rekan sudah aman. Laporan menunggu di interkom.</p>' : ''}`;
    let acted = false;
    content.querySelector('#lt-nightwatch-start')?.addEventListener('click', () => {
      if (acted || !canStart) return; acted = true; this.close(); this.callbacks.onStart();
    });
    content.querySelector('#lt-nightwatch-start-blackout')?.addEventListener('click', () => {
      if (acted || !canStartBlackout) return; acted = true; this.close(); this.callbacks.onStartBlackout();
    });
    content.querySelector('#lt-nightwatch-claim-power')?.addEventListener('click', () => {
      if (acted || !canClaimPower) return; acted = true; this.close(); this.callbacks.onClaimPower();
    });
    content.querySelector('#lt-nightwatch-claim')?.addEventListener('click', () => {
      if (acted || !canClaim) return; acted = true; this.close(); this.callbacks.onClaim();
    });
    content.querySelector('[data-nightwatch-return]')!.addEventListener('click', () => this.close());
  }

  private hasOtherDialog(): boolean {
    return Array.from(document.querySelectorAll('[role="dialog"][aria-modal="true"],.lt-dossier-overlay,.lt-laptop-overlay,.lt-boss-overlay'))
      .some((dialog) => !this.modal?.contains(dialog));
  }

  private leaveHiding(): void {
    if (!this.visible || !this.state?.hiddenAt || this.leavingHiding || this.modal || this.hasOtherDialog()) return;
    this.leavingHiding = true;
    (this.hidingHint.querySelector('button') as HTMLButtonElement).disabled = true;
    this.callbacks.onLeaveHiding();
  }

  close(): void {
    if (!this.modal) return;
    this.modal.remove(); this.modal = null; this.lastDialogKey = ''; this.lastHidingKey = '';
    this.button.setAttribute('aria-expanded', 'false');
    const previous = this.previousFocus; this.previousFocus = null;
    if (previous?.isConnected) previous.focus({ preventScroll: true });
    this.callbacks.onModalChange(false);
  }

  private injectStyles(): void {
    if (document.getElementById('lt-nightwatch-styles')) return;
    const style = document.createElement('style'); style.id = 'lt-nightwatch-styles';
    style.textContent = `
      .lt-nightwatch-toggle{display:flex;flex-direction:column;gap:4px;width:100%;padding:7px 9px;border:1px solid #506e70;border-radius:5px;background:rgba(17,32,33,.95);color:#cedcd1;font:inherit;text-align:left;cursor:pointer;pointer-events:auto}.lt-nightwatch-toggle[hidden],.lt-nightwatch-hiding[hidden]{display:none}.lt-nightwatch-top{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:9px}.lt-nightwatch-top strong{letter-spacing:.7px;color:#dce2c8;white-space:nowrap}.lt-nightwatch-top strong>span{color:#a7cbc1;letter-spacing:0}.lt-nightwatch-top>span{color:#adc3b7;font-size:9px;text-align:right}.lt-nightwatch-objective{font-size:9px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#aebfad}.lt-nightwatch-meter-line{display:flex;justify-content:space-between;gap:8px;font-size:9px;color:#b9c7aa;margin-top:2px}.lt-nightwatch-meter{display:block;height:3px;background:#31493b;border-radius:3px;overflow:hidden}.lt-nightwatch-meter>i{display:block;height:100%;background:#d0bc83}.lt-nightwatch-toggle.is-alert{border-color:#ae7861;background:#34271f}.lt-nightwatch-toggle.is-alert .lt-nightwatch-meter>i{background:#d49a7a}.lt-nightwatch-toggle.is-ready{border-color:#91b294}.lt-nightwatch-toggle:hover{border-color:#c0cbaa}
      .lt-nightwatch-objective-line{display:flex;align-items:center;justify-content:space-between;gap:7px;min-width:0}.lt-nightwatch-objective{min-width:0;flex:1}.lt-nightwatch-person-statuses{display:flex;gap:4px;flex-shrink:0}.lt-nightwatch-person-statuses i{font-style:normal;font-size:9px;color:#8ea99b}.lt-nightwatch-person-statuses .is-evacuating{color:#d7c08c}.lt-nightwatch-person-statuses .is-safe{color:#bad3a3}.lt-nightwatch-person-statuses .is-holding{color:#a5c9cb}
      .lt-nightwatch-hiding{position:absolute;bottom:26px;left:50%;transform:translateX(-50%);z-index:18;display:flex;align-items:center;gap:12px;max-width:min(440px,90vw);padding:10px 12px;background:rgba(9,24,25,.96);border:1px solid #78917c;border-radius:6px;pointer-events:none;box-shadow:0 4px 20px #0006}.lt-nightwatch-hiding strong{display:block;font:700 9px 'JetBrains Mono','Courier New',monospace;color:#d1debd;line-height:1.6}.lt-nightwatch-hiding small{display:block;color:#9eb6a2;font:9px 'JetBrains Mono','Courier New',monospace;line-height:1.5;margin-top:3px}.lt-nightwatch-hiding button{min-width:105px;min-height:35px;border:1px solid #a0ae86;border-radius:4px;background:#bcc8a5;color:#1f3527;font:700 9px 'JetBrains Mono','Courier New',monospace;cursor:pointer;pointer-events:auto;padding:7px 9px}.lt-nightwatch-hiding button:disabled{opacity:.45;cursor:default}
      .lt-nightwatch-overlay{position:absolute;inset:0;z-index:104;display:flex;align-items:center;justify-content:center;padding:max(16px,var(--safe-top,0px)) max(16px,var(--safe-right,0px)) max(16px,var(--safe-bottom,0px)) max(16px,var(--safe-left,0px));background:rgba(3,10,12,.85);backdrop-filter:blur(5px);pointer-events:auto;touch-action:pan-y}.lt-nightwatch-panel{display:flex;flex-direction:column;width:min(720px,100%);max-height:calc(100dvh - 32px);border:1px solid #6b8779;border-radius:9px;background:#13251f;color:#cddcc6;overflow:hidden;box-shadow:0 30px 100px #000a;font-family:'JetBrains Mono','Courier New',monospace}.lt-nightwatch-panel>header{display:flex;justify-content:space-between;align-items:center;gap:18px;padding:19px 23px;background:linear-gradient(110deg,#284331,#19312c);border-bottom:1px solid #506d55;flex-shrink:0}.lt-nightwatch-kicker{display:block;font-size:9px;letter-spacing:.8px;color:#b6c7a5;font-weight:700}.lt-nightwatch-panel h2{font-family:'Space Grotesk',sans-serif;font-size:23px;color:#e6e8cb;margin:7px 0 0}.lt-nightwatch-panel [data-nightwatch-close]{width:38px;height:38px;min-width:38px;border:1px solid #7b9375;border-radius:5px;background:#2b4330;color:#d9e1c3;font-size:17px;cursor:pointer}.lt-nightwatch-content{padding:20px 23px;overflow:auto;min-height:0;overscroll-behavior:contain;touch-action:pan-y;-webkit-overflow-scrolling:touch}.lt-nightwatch-panel p{font-size:11px;line-height:1.8}.lt-nightwatch-intro{color:#b9cbb0;margin:0 0 16px}.lt-nightwatch-reward{display:flex;justify-content:space-between;gap:12px;align-items:center;border:1px solid #79805c;border-radius:6px;padding:13px 15px;background:#303d27;margin-bottom:16px}.lt-nightwatch-reward span{font-size:10px;letter-spacing:.5px;color:#b6c49c;line-height:1.7}.lt-nightwatch-reward strong{display:block;color:#e8dcae;font-size:20px;margin-top:5px}.lt-nightwatch-reward small{font-size:10px;color:#c5ceab}.lt-nightwatch-reward>span{text-align:right;white-space:nowrap}.lt-nightwatch-crew-list{display:grid;gap:9px}.lt-nightwatch-crew-list article{display:flex;align-items:center;gap:12px;border:1px solid #49654b;border-radius:5px;background:#1f3525;padding:12px}.lt-nightwatch-person-dot{width:10px;height:10px;border-radius:50%;flex-shrink:0}.lt-nightwatch-crew-list article>div{flex:1;min-width:0}.lt-nightwatch-crew-list h3{font-size:13px;color:#d8e1be;margin:0 0 5px}.lt-nightwatch-crew-list h3 small{font-size:9px;color:#a5ba97;font-weight:400}.lt-nightwatch-crew-list p{font-size:9px;margin:0;color:#92af91}.lt-nightwatch-crew-list b{font-size:9px;color:#c5bc97;white-space:nowrap;font-weight:600}.lt-nightwatch-crew-list .is-safe{border-color:#8da56d}.lt-nightwatch-crew-list .is-safe b{color:#c7dbad}.lt-nightwatch-plan{padding:17px 15px;border:1px solid #536a4c;border-radius:6px;margin-top:18px;background:#233b26}.lt-nightwatch-plan ol{padding-left:18px;margin:13px 0 0;display:grid;gap:11px}.lt-nightwatch-plan li{font-size:10px;line-height:1.85;color:#b7caaa;padding-left:4px}.lt-nightwatch-plan li strong{color:#e1dbb2}.lt-nightwatch-hide-locations{display:flex;flex-wrap:wrap;gap:7px;margin-top:16px;border-top:1px solid #476141;padding-top:13px}.lt-nightwatch-hide-locations span{padding:6px 7px;border:1px solid #59764e;border-radius:4px;color:#b3c8a1;font-size:10px;line-height:1.6}.lt-nightwatch-risk{color:#dcba92;margin:16px 0}.lt-nightwatch-run-summary{display:flex;flex-wrap:wrap;gap:8px 16px;font-size:9px;color:#9eb894;padding:12px 0;border-top:1px solid #465f40;border-bottom:1px solid #465f40}.lt-nightwatch-run-summary strong{color:#d0d6ad}.lt-nightwatch-readonly{color:#adc19c;font-size:10px!important;margin:14px 0 0}.lt-nightwatch-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px}.lt-nightwatch-actions button{font:700 10px 'JetBrains Mono','Courier New',monospace;min-height:43px;padding:11px 14px;border-radius:5px;cursor:pointer}.lt-nightwatch-primary{background:#d0d1aa;border:1px solid #c7c58b;color:#233921}.lt-nightwatch-primary:hover{background:#e5dcb1}.lt-nightwatch-secondary{background:#283f2c;border:1px solid #6a875c;color:#bfcea9}.lt-nightwatch-secondary:hover{background:#3a5030}.lt-nightwatch-completed{color:#ccddb4;margin:13px 0 0;font-size:10px!important}.lt-nightwatch-panel>footer{display:flex;justify-content:space-between;gap:12px;font-size:9px;letter-spacing:.7px;color:#91ad85;padding:12px 23px;border-top:1px solid #466340;flex-shrink:0}.lt-nightwatch-panel>footer>span{letter-spacing:0}.lt-nightwatch-overlay button:focus-visible,.lt-nightwatch-toggle:focus-visible,.lt-nightwatch-hiding button:focus-visible{outline:2px solid #dfd49d;outline-offset:3px}
      .lt-nightwatch-supervisor{padding:12px 14px;margin:0 0 15px;border:1px solid #758363;border-radius:5px;background:#283927}.lt-nightwatch-supervisor strong{font-size:9px;letter-spacing:.6px;color:#d3d7ad}.lt-nightwatch-supervisor p{font-size:10px;line-height:1.85;color:#b6c5a5;margin:8px 0 0}
      .lt-nightwatch-power{border:1px solid #8b7e56;border-radius:5px;padding:13px;margin:0 0 16px;background:#2d3223}.lt-nightwatch-power p{font-size:9px;line-height:1.8;margin:10px 0;color:#c3c6a5}.lt-nightwatch-power>div{display:grid;gap:7px}.lt-nightwatch-power>div>span{display:flex;flex-direction:column;gap:4px;border-left:2px solid #81764f;padding-left:9px;font-size:9px;color:#d3c294}.lt-nightwatch-power small{font-size:10px;line-height:1.6;color:#aeb89a}.lt-nightwatch-power .is-restored{color:#bbd2a4;border-color:#a4bb87}
      @media(max-width:640px){.lt-nightwatch-toggle{padding:6px 7px;gap:3px}.lt-nightwatch-top{font-size:9px;gap:5px}.lt-nightwatch-top>span{font-size:9px}.lt-nightwatch-objective{font-size:9px}.lt-nightwatch-hiding{bottom:calc(180px + var(--safe-bottom,0px));max-width:90vw;width:330px;gap:8px;padding:8px 10px}.lt-nightwatch-hiding strong{font-size:9px}.lt-nightwatch-hiding small{font-size:9px}.lt-nightwatch-hiding button{min-width:94px;font-size:9px;min-height:37px}.lt-nightwatch-overlay{padding:max(10px,var(--safe-top,0px)) max(10px,var(--safe-right,0px)) max(10px,var(--safe-bottom,0px)) max(10px,var(--safe-left,0px))}.lt-nightwatch-panel{max-height:calc(100dvh - 20px)}.lt-nightwatch-panel>header{padding:15px;gap:12px}.lt-nightwatch-panel h2{font-size:20px}.lt-nightwatch-content{padding:16px}.lt-nightwatch-reward{padding:12px;gap:8px}.lt-nightwatch-reward strong{font-size:18px}.lt-nightwatch-reward small{display:block;font-size:9px;margin-top:5px}.lt-nightwatch-reward>span{font-size:9px}.lt-nightwatch-crew-list article{gap:9px;padding:11px}.lt-nightwatch-crew-list h3{font-size:12px}.lt-nightwatch-crew-list h3 small{display:block;font-size:9px;margin-top:4px}.lt-nightwatch-crew-list b{font-size:9px;white-space:normal;max-width:92px;text-align:right}.lt-nightwatch-plan{padding:14px 12px}.lt-nightwatch-actions button{flex:1 1 150px}.lt-nightwatch-panel>footer{padding:10px 15px;font-size:9px;gap:10px}.lt-nightwatch-panel>footer>span{max-width:50%;text-align:right}}
      @media(max-height:500px){.lt-nightwatch-toggle{padding:4px 7px;gap:2px}.lt-nightwatch-objective-line{display:none}.lt-nightwatch-meter-line{font-size:9px;margin-top:0}.lt-nightwatch-meter{height:2px}.lt-nightwatch-hiding{bottom:12px;max-width:330px;padding:7px 10px}.lt-nightwatch-overlay{padding:8px max(12px,var(--safe-right,0px)) 8px max(12px,var(--safe-left,0px))}.lt-nightwatch-panel{max-height:calc(100dvh - 16px)}.lt-nightwatch-panel>header{padding:10px 18px}.lt-nightwatch-panel h2{font-size:18px;margin-top:4px}.lt-nightwatch-content{padding:14px 18px}.lt-nightwatch-panel>footer{padding:8px 18px}}
    `;
    document.head.appendChild(style);
  }
}
