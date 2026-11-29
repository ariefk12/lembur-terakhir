import {displayLocale} from './language';
import { SECURITY_CAMERAS, SecurityCameraId, SecurityState } from './security';
import { NIGHTWATCH_CREW, NightwatchCrewId, NightwatchState } from './nightwatch';
import { POWER_SECTORS, PowerState, isSecurityCameraPowered } from './power';

export interface SecurityUICallbacks {
  onOpenChange(open: boolean): void;
  onCamera(id: SecurityCameraId): void;
  onBroadcast(): void;
  onOrder(id: NightwatchCrewId, order: 'hold' | 'resume'): void;
}
const esc = (text: string) => text.replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]!));
const CREW_STATUS = { waiting: 'Ajak langsung', evacuating: 'Berjalan ke titik aman', holding: 'Menunggu perintah', safe: 'Sudah aman' };
const THREAT = { dormant: 'Patroli belum aktif', grace: 'Persiapan evakuasi', patrol: 'Patroli bergerak', investigate: 'Memeriksa sumber suara', chase: 'PENGAWAS MENGEJAR TUBUHMU', cooldown: 'Patroli menjauh sementara' };

/** Live console overlay only. The controller renders the selected security camera and owns every action. */
export class SecurityUI {
  private overlay: HTMLElement | null = null;
  private previousFocus: HTMLElement | null = null;
  private security: SecurityState | null = null;
  private nightwatch: NightwatchState | null = null;
  private power: PowerState | undefined;
  private lastStateKey = '';
  private lastClock = '';

  constructor(private callbacks: SecurityUICallbacks) {
    this.injectStyles();
    document.addEventListener('keydown', (event) => {
      if (!this.overlay) return;
      // Keep camera shortcuts and radio keys away from the first-person controls.
      event.stopImmediatePropagation();
      if (event.key === 'Tab') {
        const controls = Array.from(this.overlay.querySelectorAll<HTMLElement>('button:not([disabled]),input:not([disabled]),[tabindex="0"]'));
        const first = controls[0]; const last = controls[controls.length - 1];
        if (first && event.shiftKey && (document.activeElement === first || !this.overlay.contains(document.activeElement))) {
          event.preventDefault(); last.focus();
        } else if (last && !event.shiftKey && (document.activeElement === last || !this.overlay.contains(document.activeElement))) {
          event.preventDefault(); first.focus();
        }
        return;
      }
      const typing = event.target instanceof Element && Boolean(event.target.closest('input,textarea,select,[contenteditable="true"]'));
      if (event.repeat) {
        if (event.key === 'Enter' || event.key === ' ' || event.code === 'Space') event.preventDefault();
        return;
      }
      if (event.ctrlKey || event.metaKey || event.altKey || typing || event.isComposing) return;
      if (event.key === 'Escape' || event.code === 'KeyE') {
        event.preventDefault(); this.close();
      } else if (/^[1-8]$/.test(event.key)) {
        const target = SECURITY_CAMERAS[Number(event.key) - 1];
        if (target) { event.preventDefault(); this.callbacks.onCamera(target.id); }
      }
    }, true);
  }

  isOpen(): boolean { return this.overlay !== null; }

  getViewRect(): { x: number; y: number; width: number; height: number } | null {
    const view = this.overlay?.querySelector('.lt-security-window');
    if (!view) return null;
    const rect = view.getBoundingClientRect();
    return { x: rect.left + 1, y: rect.top + 1, width: Math.max(1, rect.width - 2), height: Math.max(1, rect.height - 2) };
  }

  open(security: SecurityState, nightwatch: NightwatchState, power?: PowerState): void {
    if (this.overlay) { this.update(security, nightwatch, power); return; }
    if (document.querySelector('[role="dialog"][aria-modal="true"],.lt-dossier-overlay,.lt-laptop-overlay,.lt-boss-overlay')) return;
    this.security = security; this.nightwatch = nightwatch; this.power = power;
    this.previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overlay = document.createElement('div');
    overlay.id = 'lt-security-modal'; overlay.className = 'lt-security-overlay interactive-ui';
    overlay.setAttribute('role', 'dialog'); overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'lt-security-title'); overlay.setAttribute('aria-describedby', 'lt-security-live-warning');
    overlay.innerHTML = `<header class="lt-security-header"><div class="lt-security-title-row"><div><span class="lt-security-kicker">POS KENDALI KEAMANAN · SIARAN LANGSUNG</span><h2 id="lt-security-title">Jaringan CCTV Gedung</h2></div><div class="lt-security-header-status"><span class="lt-security-live">● LIVE</span><time id="lt-security-clock"></time><button type="button" data-security-close>Keluar <kbd>E / Esc</kbd></button></div></div><nav class="lt-security-cameras" aria-label="Pilih kamera CCTV">${SECURITY_CAMERAS.map((camera, index) => `<button type="button" data-security-camera="${camera.id}" aria-pressed="false"><kbd>${index + 1}</kbd><span>${esc(camera.name.replace('CCTV ', ''))}</span></button>`).join('')}</nav></header><div class="lt-security-layout"><section class="lt-security-window" aria-label="Tayangan langsung kamera terpilih"><div id="lt-security-loss" class="lt-security-loss" role="status" hidden><span>CAM NETWORK · OFFLINE</span><strong>SINYAL TERPUTUS</strong><p id="lt-security-loss-location"></p><small>Datangi panel fisik untuk memulihkan daya.<br>Radio rekan tetap berfungsi dengan baterai.</small></div><div class="lt-security-feed-top"><span>REC ● <b id="lt-security-camera-name"></b></span><span id="lt-security-floor"></span></div><div class="lt-security-feed-bottom"><span>GEDUNG KORPORAT · CAM NETWORK</span><span>SIARAN LANGSUNG</span></div></section><aside class="lt-security-controls"><section class="lt-security-warning" id="lt-security-live-warning"><strong>WAKTU TETAP BERJALAN</strong><p>Tubuhmu tetap di pos. Patroli, pengikut, dan kebutuhan tubuh terus bergerak selama kamu mengawasi kamera.</p><div id="lt-security-threat" role="status"></div><div id="lt-security-power-status" hidden></div></section><section class="lt-security-pa"><span class="lt-security-section-title">PENGERAS SUARA AREA</span><div class="lt-security-pa-budget"><strong id="lt-security-charges">3 / 3</strong><span id="lt-security-cooldown">Siap</span></div><button type="button" id="lt-security-broadcast" disabled>📢 Alihkan perhatian ke speaker</button><p id="lt-security-pa-help">Aktif selama operasi evakuasi. Bunyi berasal dari area kamera terpilih.</p></section><section class="lt-security-radio"><span class="lt-security-section-title">RADIO REKAN EVAKUASI</span><p>Panggil rekan secara langsung terlebih dahulu. Perintah radio tidak membuka pintu di jalur mereka. Radio memakai baterai dan tetap aktif saat listrik padam.</p>${NIGHTWATCH_CREW.map((person) => `<article class="lt-security-person" data-security-person="${person.id}"><div><span class="lt-security-person-color" style="background:#${person.color.toString(16).padStart(6,'0')}"></span><strong>${esc(person.name)}</strong><small data-security-crew-status="${person.id}">Ajak langsung</small></div><button type="button" data-security-order="${person.id}" disabled>Ajak langsung</button></article>`).join('')}</section></aside></div><footer class="lt-security-footer"><span>1–${SECURITY_CAMERAS.length} Ganti kamera · E / Esc Keluar</span><span id="lt-security-camera-hint">Kamera mengamati; tubuhmu tetap di pos keamanan.</span></footer>`;
    this.overlay = overlay; this.lastStateKey = ''; this.lastClock = '';
    (document.getElementById('ui-root') || document.body).appendChild(overlay);
    document.body.classList.add('is-security-console');
    overlay.querySelector('[data-security-close]')!.addEventListener('click', () => this.close());
    overlay.querySelectorAll<HTMLButtonElement>('[data-security-camera]').forEach((button) => button.addEventListener('click', () => {
      if (this.overlay) this.callbacks.onCamera(button.dataset.securityCamera as SecurityCameraId);
    }));
    overlay.querySelector('#lt-security-broadcast')!.addEventListener('click', () => {
      if (!this.security || (this.power && !isSecurityCameraPowered(this.power, this.security.cameraId)) || !this.nightwatch || this.nightwatch.status !== 'active' || this.nightwatch.floor !== this.security.floor || this.security.remainingCalls <= 0 || this.security.cooldownSec > 0) return;
      this.callbacks.onBroadcast();
    });
    overlay.querySelectorAll<HTMLButtonElement>('[data-security-order]').forEach((button) => button.addEventListener('click', () => {
      if (!this.overlay || !this.nightwatch || this.nightwatch.status !== 'active') return;
      const id = button.dataset.securityOrder as NightwatchCrewId;
      const status = this.nightwatch.crew[id];
      if (status === 'evacuating') this.callbacks.onOrder(id, 'hold');
      else if (status === 'holding') this.callbacks.onOrder(id, 'resume');
    }));
    overlay.addEventListener('pointerdown', (event) => event.stopPropagation());
    this.update(security, nightwatch, power);
    this.callbacks.onOpenChange(true);
    (overlay.querySelector('[data-security-close]') as HTMLButtonElement).focus({ preventScroll: true });
  }

  update(security: SecurityState, nightwatch: NightwatchState, power?: PowerState): void {
    this.security = security; this.nightwatch = nightwatch; this.power = power;
    if (!this.overlay) return;
    const clock = new Date().toLocaleTimeString(displayLocale, { hour12: false });
    if (clock !== this.lastClock) { this.lastClock = clock; this.overlay.querySelector('#lt-security-clock')!.textContent = clock; }
    const cooldown = Math.max(0, Math.ceil(security.cooldownSec));
    const alert = Math.round(Math.max(0,Math.min(1,nightwatch.threat.alert)) * 20) * 5;
    const powered = !power || isSecurityCameraPowered(power, security.cameraId);
    const powerKey = power ? `${power.armed}|${power.tripped}|${power.restored.join(',')}` : '';
    const key = `${powerKey}|${security.floor}|${security.cameraId}|${security.remainingCalls}|${cooldown}|${nightwatch.floor}|${nightwatch.status}|${Object.values(nightwatch.crew).join(',')}|${nightwatch.threat.mode}|${alert}`;
    if (key === this.lastStateKey) return;
    this.lastStateKey = key;
    const camera = SECURITY_CAMERAS.find((candidate) => candidate.id === security.cameraId)!;
    this.overlay.querySelector('#lt-security-camera-name')!.textContent = camera.name;
    this.overlay.querySelector('#lt-security-floor')!.textContent = `LT ${security.floor}`;
    this.overlay.querySelectorAll<HTMLButtonElement>('[data-security-camera]').forEach((button) => {
      const selected = button.dataset.securityCamera === security.cameraId;
      const cameraId = button.dataset.securityCamera as SecurityCameraId;
      const available = !power || isSecurityCameraPowered(power, cameraId);
      button.classList.toggle('is-offline', !available);
      const name = SECURITY_CAMERAS.find((item) => item.id === cameraId)!.name;
      button.setAttribute('aria-label', `${name}${available ? '' : ' · offline, pulihkan panel sektor'}`);
      button.classList.toggle('is-selected', selected); button.setAttribute('aria-pressed', String(selected));
    });
    const sector = POWER_SECTORS.find((item) => item.cameraIds.includes(security.cameraId));
    const loss = this.overlay.querySelector('#lt-security-loss') as HTMLElement;
    loss.hidden = powered;
    this.overlay.querySelector('.lt-security-window')!.classList.toggle('is-offline', !powered);
    this.overlay.querySelector('#lt-security-loss-location')!.textContent = sector ? `${sector.name} · ${sector.location}` : 'Panel sektor belum pulih.';
    const powerStatus = this.overlay.querySelector('#lt-security-power-status') as HTMLElement;
    powerStatus.hidden = !power?.armed;
    powerStatus.textContent = power?.armed ? `DAYA ${power.restored.length}/${POWER_SECTORS.length} · ${POWER_SECTORS.map((item) => `${power.restored.includes(item.id) ? '✓' : '○'} ${item.name}`).join(' · ')}` : '';
    this.overlay.querySelector('#lt-security-charges')!.textContent = `${security.remainingCalls} / 3`;
    this.overlay.querySelector('#lt-security-cooldown')!.textContent = !powered ? 'Daya terputus' : cooldown > 0 ? `Jeda ${cooldown} dtk` : security.remainingCalls > 0 ? 'Speaker siap' : 'Kuota lantai habis';
    this.overlay.querySelector('#lt-security-camera-hint')!.textContent = powered ? 'Kamera mengamati; tubuhmu tetap di pos keamanan.' : 'Sinyal terputus. Pulihkan panel fisik sektor kamera ini.';
    const active = nightwatch.status === 'active' && nightwatch.floor === security.floor;
    const broadcast = this.overlay.querySelector('#lt-security-broadcast') as HTMLButtonElement;
    broadcast.disabled = !powered || !active || security.remainingCalls <= 0 || cooldown > 0;
    broadcast.textContent = !powered ? 'Speaker mati · pulihkan daya sektor' : cooldown > 0 ? `Tunggu ${cooldown} dtk` : security.remainingCalls <= 0 ? 'Kuota panggilan habis' : '📢 Bunyikan speaker area ini';
    this.overlay.querySelector('#lt-security-pa-help')!.textContent = !powered ? `CCTV dan speaker ${sector?.name || 'sektor ini'} kehilangan daya. Pulihkan panel fisik: ${sector?.location || 'lihat panduan interkom'}. Radio rekan tetap aktif.` : active
      ? `Bunyi muncul di ${camera.name.replace('CCTV ', '')}. Maksimal 3 panggilan per lantai, jeda 12 detik. Pandangan langsung pengawas tetap lebih kuat daripada pengalih perhatian.`
      : 'Speaker pengalih perhatian tersedia saat operasi evakuasi aktif. Mulai operasinya dari interkom fisik.';
    this.overlay.querySelector('#lt-security-threat')!.textContent = `${THREAT[nightwatch.threat.mode]}${active ? ` · deteksi ${alert}%` : ''}`;
    this.overlay.classList.toggle('is-danger', nightwatch.threat.mode === 'chase');
    NIGHTWATCH_CREW.forEach((person) => {
      const status = nightwatch.crew[person.id];
      this.overlay!.querySelector(`[data-security-crew-status="${person.id}"]`)!.textContent = CREW_STATUS[status];
      const card = this.overlay!.querySelector(`[data-security-person="${person.id}"]`)!;
      card.classList.toggle('is-safe', status === 'safe'); card.classList.toggle('is-holding', status === 'holding');
      const button = this.overlay!.querySelector(`[data-security-order="${person.id}"]`) as HTMLButtonElement;
      button.disabled = !active || (status !== 'evacuating' && status !== 'holding');
      button.textContent = status === 'evacuating' ? 'Tahan posisi' : status === 'holding' ? 'Lanjut jalan' : status === 'safe' ? 'Aman' : 'Ajak langsung';
      button.setAttribute('aria-label', `${person.name}: ${button.textContent}`);
    });
  }

  close(): void {
    if (!this.overlay) return;
    this.overlay.remove(); this.overlay = null; this.lastStateKey = ''; this.lastClock = '';
    document.body.classList.remove('is-security-console');
    const previous = this.previousFocus; this.previousFocus = null;
    if (previous?.isConnected) previous.focus({ preventScroll: true });
    this.callbacks.onOpenChange(false);
  }

  private injectStyles(): void {
    if (document.getElementById('lt-security-styles')) return;
    const style = document.createElement('style'); style.id = 'lt-security-styles';
    style.textContent = `
      body.is-security-console .lt-hud,body.is-security-console .lt-notif-layer,body.is-security-console .lt-nightwatch-hiding,body.is-security-console .lt-session-pause{visibility:hidden!important;pointer-events:none!important}body.is-security-console #game-canvas{filter:brightness(1.3) grayscale(.7)}body.is-security-console #vhs-overlay{opacity:.35}
      .lt-security-overlay{position:absolute;inset:0;z-index:105;display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;gap:10px;padding:max(12px,var(--safe-top,0px)) max(12px,var(--safe-right,0px)) max(12px,var(--safe-bottom,0px)) max(12px,var(--safe-left,0px));box-sizing:border-box;color:#d1ddd0;font-family:'JetBrains Mono','Courier New',monospace;pointer-events:auto;background:rgba(5,14,16,.08);overflow:hidden;touch-action:pan-y}.lt-security-header{min-width:0;border:1px solid #678d7c;border-radius:7px;background:rgba(8,25,23,.96);padding:13px 15px}.lt-security-title-row{display:flex;justify-content:space-between;align-items:center;gap:15px}.lt-security-kicker{display:block;font-size:9px;letter-spacing:1.4px;color:#8ebba8;font-weight:700}.lt-security-header h2{font-family:'Space Grotesk',sans-serif;font-size:22px;color:#dce9ce;margin:5px 0 0}.lt-security-header-status{display:flex;align-items:center;gap:14px;flex-shrink:0}.lt-security-live{color:#d3b49b;font-size:11px;white-space:nowrap}.lt-security-header-status time{font-size:13px;color:#a8c8b7;white-space:nowrap}.lt-security-header-status [data-security-close]{min-height:36px;padding:8px 11px;border:1px solid #8ea58b;border-radius:4px;background:#294432;color:#e0e5c9;font:700 10px 'JetBrains Mono','Courier New',monospace;cursor:pointer;white-space:nowrap}.lt-security-header-status kbd{font:inherit;font-size:9px;margin-left:5px;color:#afc4a2}.lt-security-cameras{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin-top:13px;max-width:100%}.lt-security-cameras button{display:flex;align-items:center;justify-content:center;gap:6px;min-width:0;max-width:100%;min-height:35px;padding:6px 8px;border:1px solid #446b58;border-radius:4px;background:#162f24;color:#a7c3ac;font:700 10px 'JetBrains Mono','Courier New',monospace;cursor:pointer;line-height:1.35;overflow:hidden;box-sizing:border-box}.lt-security-cameras button span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lt-security-cameras button kbd{font:inherit;font-size:9px;border:1px solid #50755d;padding:1px 4px;border-radius:3px;color:#c8d6ba;flex-shrink:0}.lt-security-cameras button:hover{border-color:#d0c992}.lt-security-cameras button.is-selected{border-color:#bec58f;background:#3d5131;color:#e2dfb4}
      .lt-security-layout{min-height:0;display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:12px}.lt-security-window{position:relative;min-height:0;overflow:hidden;border:1px solid rgba(156,194,171,.65);border-radius:5px;pointer-events:none;background:rgba(9,24,20,.02)}.lt-security-window::after{content:'';position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(transparent 0,transparent 3px,rgba(7,17,13,.06) 3px,rgba(7,17,13,.06) 4px)}.lt-security-feed-top,.lt-security-feed-bottom{position:absolute;left:13px;right:13px;display:flex;justify-content:space-between;gap:12px;font-size:10px;line-height:1.6;color:#d2e7c9;text-shadow:0 1px 4px #000;background:rgba(6,21,16,.6);padding:5px 7px;border-radius:3px;z-index:1}.lt-security-feed-top{top:12px}.lt-security-feed-top b{font-weight:700}.lt-security-feed-bottom{bottom:12px;font-size:10px;color:#aac9ad;background:rgba(6,21,16,.45)}.lt-security-controls{min-height:0;overflow:auto;overscroll-behavior:contain;touch-action:pan-y;background:rgba(8,25,21,.97);border:1px solid #55775d;border-radius:6px;padding:14px}.lt-security-warning{border:1px solid #718066;background:#263c27;border-radius:5px;padding:11px}.lt-security-warning strong{display:block;color:#d7d2a7;font-size:10px;letter-spacing:.8px}.lt-security-warning p{font-size:9px;color:#afc4a6;line-height:1.8;margin:8px 0}.lt-security-warning #lt-security-threat{font-size:9px;color:#d2cca4;line-height:1.7;border-top:1px solid #516547;padding-top:8px}.lt-security-overlay.is-danger .lt-security-warning{border-color:#c18b70;background:#442e26}.lt-security-overlay.is-danger #lt-security-threat{color:#f0c29f}.lt-security-pa,.lt-security-radio{margin-top:16px;border-top:1px solid #3b6045;padding-top:14px}.lt-security-section-title{display:block;font-size:9px;letter-spacing:1px;font-weight:700;color:#a3c49e}.lt-security-pa-budget{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:12px 0}.lt-security-pa-budget strong{font-size:24px;color:#d4d7af}.lt-security-pa-budget>span{font-size:9px;color:#a1c293}.lt-security-pa>button{width:100%;min-height:43px;border:1px solid #b5bf87;border-radius:5px;background:#c3c999;color:#203820;font:700 10px 'JetBrains Mono','Courier New',monospace;cursor:pointer;padding:9px;line-height:1.6}.lt-security-pa>button:disabled{opacity:.4;cursor:default}.lt-security-pa>p,.lt-security-radio>p{font-size:9px;color:#97b294;line-height:1.8;margin:10px 0 0}.lt-security-person{border:1px solid #496d48;background:#1d3622;border-radius:5px;padding:11px;margin-top:10px}.lt-security-person>div{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.lt-security-person-color{width:8px;height:8px;border-radius:50%;flex-shrink:0}.lt-security-person strong{font-size:12px;color:#cddbaf}.lt-security-person small{font-size:9px;color:#a2b798;margin-left:auto;text-align:right}.lt-security-person>button{width:100%;min-height:34px;border:1px solid #8b9e6d;border-radius:4px;background:#405333;color:#dce0b6;font:700 9px 'JetBrains Mono','Courier New',monospace;margin-top:9px;cursor:pointer;padding:7px}.lt-security-person>button:disabled{opacity:.38;cursor:default}.lt-security-person.is-holding{border-color:#89aaa0;background:#243f34}.lt-security-person.is-safe{border-color:#83975b}.lt-security-footer{display:flex;justify-content:space-between;align-items:center;gap:14px;background:rgba(7,24,19,.96);border:1px solid #4d7558;border-radius:4px;padding:8px 12px;color:#96b493;font-size:9px;line-height:1.6}.lt-security-overlay button:focus-visible{outline:2px solid #e0d59d;outline-offset:3px}
      .lt-security-loss[hidden],#lt-security-power-status[hidden]{display:none}.lt-security-loss{position:absolute;inset:0;z-index:2;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:40px 20px;background:#091410;color:#b4c1a4;gap:12px;line-height:1.8}.lt-security-loss>span{font-size:9px;letter-spacing:1.4px;color:#7e967b}.lt-security-loss>strong{font-size:22px;letter-spacing:2px;color:#cfc39b}.lt-security-loss>p{font-size:11px;margin:0;max-width:360px;color:#bac9ae}.lt-security-loss>small{font-size:9px;color:#8fa58b;max-width:360px}.lt-security-cameras button.is-offline{border-style:dashed;color:#849783}.lt-security-cameras button.is-offline span::after{content:' · OFF';font-size:9px;color:#c7b389}.lt-security-cameras button.is-offline.is-selected{border-color:#c6ab80;background:#3c3928}.lt-security-warning #lt-security-power-status{font-size:9px;line-height:1.9;color:#b8c29a;border-top:1px solid #516547;padding-top:8px;margin-top:8px}.lt-security-window.is-offline .lt-security-feed-top,.lt-security-window.is-offline .lt-security-feed-bottom{visibility:hidden}
      @media(max-width:640px) and (orientation:portrait){.lt-security-overlay{padding:max(8px,var(--safe-top,0px)) max(8px,var(--safe-right,0px)) max(8px,var(--safe-bottom,0px)) max(8px,var(--safe-left,0px));gap:8px}.lt-security-header{padding:10px}.lt-security-title-row{gap:10px;align-items:flex-start}.lt-security-kicker{font-size:9px;letter-spacing:.6px}.lt-security-header h2{font-size:17px;margin-top:6px}.lt-security-header-status{gap:7px;flex-wrap:wrap;justify-content:flex-end;max-width:105px}.lt-security-live{font-size:9px}.lt-security-header-status time{font-size:9px}.lt-security-header-status [data-security-close]{min-height:31px;font-size:9px;padding:6px 9px;width:100%}.lt-security-header-status kbd{font-size:9px}.lt-security-cameras{grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;margin-top:8px}.lt-security-cameras button{font-size:8px;min-height:36px;gap:3px;padding:4px;justify-content:flex-start;text-align:left;line-height:1.2}.lt-security-cameras button span{white-space:normal;overflow-wrap:break-word;text-overflow:clip;overflow:visible}.lt-security-cameras button kbd{font-size:8px;padding:1px 3px}.lt-security-layout{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(155px,.8fr) minmax(0,1fr);gap:8px}.lt-security-feed-top,.lt-security-feed-bottom{left:8px;right:8px;padding:4px 5px;font-size:9px;gap:7px}.lt-security-feed-top{top:8px}.lt-security-feed-bottom{bottom:8px;font-size:9px}.lt-security-controls{padding:11px}.lt-security-warning{padding:9px}.lt-security-warning strong{font-size:9px}.lt-security-warning p{font-size:9px}.lt-security-pa,.lt-security-radio{margin-top:13px;padding-top:12px}.lt-security-radio{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}.lt-security-radio>.lt-security-section-title,.lt-security-radio>p{grid-column:1/-1}.lt-security-person{padding:8px;margin-top:0}.lt-security-person>div{gap:5px}.lt-security-person strong{font-size:10px}.lt-security-person small{margin-left:0;text-align:left;font-size:9px;width:100%;min-height:25px;line-height:1.6}.lt-security-person>button{font-size:9px;min-height:38px;padding:5px;margin-top:6px}.lt-security-footer{padding:6px 8px;font-size:9px;gap:10px}.lt-security-footer>span:last-child{max-width:50%;text-align:right}}
      @media(max-width:640px){.lt-security-loss{padding:20px 14px;gap:7px}.lt-security-loss>strong{font-size:16px;letter-spacing:1px}.lt-security-loss>p{font-size:9px}.lt-security-loss>small{font-size:9px}.lt-security-loss>span{font-size:9px}.lt-security-cameras button.is-offline span::after{font-size:8px}}
      @media(max-height:500px) and (orientation:landscape){.lt-security-overlay{padding:7px max(10px,var(--safe-right,0px)) 7px max(10px,var(--safe-left,0px));gap:6px}.lt-security-header{padding:8px 10px}.lt-security-header h2{font-size:16px;margin-top:2px}.lt-security-kicker{font-size:8.5px;letter-spacing:.8px}.lt-security-header-status{gap:9px}.lt-security-live{font-size:9px}.lt-security-header-status time{font-size:10px}.lt-security-header-status [data-security-close]{min-height:28px;font-size:9px;padding:5px 9px}.lt-security-cameras{grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;margin-top:6px}.lt-security-cameras button{font-size:9px;min-height:26px;padding:3px 6px;gap:4px}.lt-security-cameras button kbd{font-size:8.5px;padding:1px 3px}.lt-security-layout{grid-template-columns:minmax(0,1fr) 265px;gap:8px}.lt-security-controls{padding:10px}.lt-security-warning{padding:9px}.lt-security-warning strong{font-size:9px}.lt-security-warning p{font-size:9px;margin:6px 0}.lt-security-feed-top{top:8px}.lt-security-feed-bottom{bottom:8px}.lt-security-feed-top,.lt-security-feed-bottom{left:8px;right:8px;font-size:9px}.lt-security-footer{font-size:9px;padding:5px 9px}.lt-security-pa,.lt-security-radio{margin-top:12px;padding-top:11px}}
    `;
    document.head.appendChild(style);
  }
}
