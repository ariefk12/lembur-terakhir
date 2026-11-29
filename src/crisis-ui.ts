import {
  CRISIS_DEFINITIONS, CRISIS_STATIONS, CrisisId, CrisisResponse, CrisisRun,
  CrisisState, CrisisStationId, buildCrisisPuzzle, getCrisisSupport,
} from './crisis';
import { CREW_MEMBERS, TeamState } from './crew';

export interface CrisisUICallbacks {
  onResponse(response: CrisisResponse): void;
  onStationComplete(id: CrisisStationId): void;
  onPractice(id: CrisisId): void;
  onModalChange(open: boolean): void;
}

const OUTCOMES: Record<string, string> = {
  manual: 'Ditangani sendiri', support: 'Dibantu rekan', vendor: 'Vendor dipanggil',
  timeout: 'Waktu habis', abandoned: 'Ditinggalkan', practice: 'Latihan selesai',
};
const esc = (text: string) => text.replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]!));
const money = (value: number) => `Rp ${value.toLocaleString('id-ID')}`;
const clock = (run: CrisisRun) => run.practice ? 'LATIHAN' : `${Math.max(0, Math.ceil(run.remainingSec))}d`;

/** Operations journal and local console puzzles. All effects stay in the game controller. */
export class CrisisUI {
  private button: HTMLButtonElement;
  private modal: HTMLElement | null = null;
  private modalKind: 'operations' | 'station' | null = null;
  private previousFocus: HTMLElement | null = null;
  private crisis: CrisisState | null = null;
  private team: TeamState | null = null;
  private walletRp = 0;
  private allowPractice = false;
  private lastHudKey = '';
  private lastModalKey = '';

  constructor(private callbacks: CrisisUICallbacks) {
    this.injectStyles();
    this.button = document.createElement('button');
    this.button.id = 'lt-crisis-toggle';
    this.button.className = 'lt-crisis-toggle interactive-ui';
    this.button.type = 'button';
    this.button.hidden = true;
    this.button.setAttribute('aria-haspopup', 'dialog');
    this.button.setAttribute('aria-expanded', 'false');
    this.button.addEventListener('click', () => {
      if (this.crisis && this.team) this.openBriefing(this.crisis, this.team, this.walletRp);
    });
    document.addEventListener('keydown', (event) => {
      if (!this.modal) return;
      if (event.key === 'Escape') {
        event.preventDefault(); event.stopImmediatePropagation(); this.close();
      } else if (event.key === 'Tab') {
        const controls = Array.from(this.modal.querySelectorAll<HTMLElement>('button:not([disabled]),[tabindex="0"]'));
        if (!controls.length) return;
        const first = controls[0]; const last = controls[controls.length - 1];
        if (event.shiftKey && (document.activeElement === first || !this.modal.contains(document.activeElement))) {
          event.preventDefault(); last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !this.modal.contains(document.activeElement))) {
          event.preventDefault(); first.focus();
        }
        event.stopPropagation();
      }
    }, true);
  }

  update(crisis: CrisisState, team: TeamState, walletRp: number, visible: boolean, allowPractice: boolean): void {
    this.crisis = crisis; this.team = team; this.walletRp = walletRp; this.allowPractice = allowPractice;
    const hud = document.querySelector('.lt-hud-left');
    if (hud && this.button.parentElement !== hud) hud.appendChild(this.button);
    this.button.hidden = !visible || !hud;
    if (!visible && this.modal) this.close();
    const active = crisis.active;
    const definition = active ? CRISIS_DEFINITIONS[active.id] : null;
    const objective = active?.stage === 'fieldwork'
      ? CRISIS_STATIONS[definition!.stations[active.stationIndex]]?.label ?? 'Laporkan hasil'
      : active ? 'Pilih cara menangani' : allowPractice ? 'Latihan & riwayat shift' : 'Riwayat krisis shift';
    const hudKey = `${active?.key}|${active?.stage}|${active?.stationIndex}|${active ? clock(active) : ''}|${crisis.resolvedCount}|${allowPractice}`;
    if (hudKey !== this.lastHudKey) {
      this.lastHudKey = hudKey;
      this.button.classList.toggle('is-active', Boolean(active));
      this.button.classList.toggle('is-urgent', Boolean(active && !active.practice && active.remainingSec <= 25));
      this.button.innerHTML = `<span class="lt-crisis-toggle-top"><strong>${active ? `${definition!.icon} ${esc(definition!.title)}` : 'OPERASIONAL'}</strong><span>${active ? clock(active) : `${crisis.resolvedCount} selesai`}</span></span><span class="lt-crisis-toggle-note">${esc(objective)}</span>`;
      this.button.setAttribute('aria-label', active ? `${definition!.title}, ${clock(active)}. ${objective}. Buka penanganan krisis.` : 'Buka catatan operasional dan latihan krisis');
    }
    if (active) this.modal?.querySelectorAll('.lt-crisis-remaining').forEach((el) => { el.textContent = clock(active); });
    const modalKey = `${active?.key}|${active?.stage}|${active?.stationIndex}|${walletRp}|${team.completedCount}|${crisis.supportUsed.join(',')}|${crisis.history.length}|${allowPractice}`;
    if (this.modalKind === 'operations' && modalKey !== this.lastModalKey) {
      this.lastModalKey = modalKey;
      this.renderOperations(crisis, team, walletRp);
    }
  }

  openBriefing(crisis: CrisisState, team: TeamState, walletRp: number): void {
    this.crisis = crisis; this.team = team; this.walletRp = walletRp;
    this.show('operations', crisis.active ? CRISIS_DEFINITIONS[crisis.active.id].title : 'Operasional Shift Malam', crisis.active?.practice ? 'SIMULASI K3 · TANPA RISIKO' : 'KRISIS KANTOR · TETAP PERIKSA ANOMALI');
    this.renderOperations(crisis, team, walletRp);
    // update() can refresh rewards and availability, but the second-by-second clock never rebuilds buttons.
    this.lastModalKey = `${crisis.active?.key}|${crisis.active?.stage}|${crisis.active?.stationIndex}|${walletRp}|${team.completedCount}|${crisis.supportUsed.join(',')}|${crisis.history.length}|${this.allowPractice}`;
  }

  private renderOperations(crisis: CrisisState, team: TeamState, walletRp: number): void {
    const content = this.modal?.querySelector('.lt-crisis-content');
    if (!content) return;
    const run = crisis.active;
    const definition = run ? CRISIS_DEFINITIONS[run.id] : null;
    const supporter = definition ? CREW_MEMBERS.find((member) => member.id === definition.supportId)! : null;
    const supportUnlocked = supporter ? getCrisisSupport(team).includes(supporter.id) : false;
    const supportUsed = supporter ? crisis.supportUsed.includes(supporter.id) : false;
    const supportAvailable = supportUnlocked && !supportUsed;
    const externalChoices = run && !run.practice ? `<button type="button" id="lt-crisis-support" class="lt-crisis-response" ${supportAvailable ? '' : 'disabled'}><span class="lt-crisis-response-icon">🤝</span><span><strong>Minta bantuan ${esc(supporter!.name)}</strong><small>${!supportUnlocked ? `Bantu permintaan ${esc(supporter!.name)} lebih dulu untuk membuka dukungan.` : supportUsed ? 'Dukungan rekan ini sudah dipakai pada shift ini.' : 'Selesai segera. Dukungan setiap rekan tersedia sekali per shift.'}</small></span><b>+${money(15000)}</b></button><button type="button" id="lt-crisis-vendor" class="lt-crisis-response" ${walletRp >= 20000 ? '' : 'disabled'}><span class="lt-crisis-response-icon">☎</span><span><strong>Panggil vendor</strong><small>${walletRp >= 20000 ? 'Selesai segera; biaya diambil dari dompet lembur.' : `Dompet ${money(walletRp)}. Butuh ${money(20000)} untuk biaya vendor.`}</small></span><b>−${money(20000)}</b></button>` : '';
    content.innerHTML = `
      ${run ? `<div class="lt-crisis-brief"><div class="lt-crisis-brief-top"><span>${definition!.icon} ${run.practice ? 'LATIHAN OPERASIONAL' : 'KEJADIAN OPERASIONAL'}</span><strong class="lt-crisis-remaining">${clock(run)}</strong></div><p>${esc(definition!.briefing)}</p><p class="lt-crisis-not-anomaly">Ini masalah operasional. Kondisi ini tidak menentukan apakah lantai aman atau memiliki anomali.</p></div>
        ${run.stage === 'briefing' ? `
          <p class="lt-crisis-intro">${run.practice ? 'Simulasi: tanpa hadiah atau penalti. Coba kedua terminal untuk mempelajari alur sebelum menghadapi kejadian nyata.' : 'Pilih penanganan. Waktu berhenti saat panel ini terbuka dan berjalan lagi saat kamu kembali menjelajah.'}</p>
          <div class="lt-crisis-response-list">
            <button type="button" id="lt-crisis-manual" class="lt-crisis-response"><span class="lt-crisis-response-icon">🧰</span><span><strong>${run.practice ? 'Mulai latihan lapangan' : 'Tangani sendiri'}</strong><small>Kunjungi dua terminal fisik dan pulihkan jalurnya.</small></span><b>${run.practice ? 'TANPA BIAYA' : `+${money(definition!.manualRewardRp)}`}</b></button>
            ${externalChoices}
          </div>` : `<div class="lt-crisis-fieldwork"><span class="lt-crisis-kicker">${run.practice ? 'LATIHAN BERJALAN' : 'PENANGANAN LAPANGAN'} · ${run.stationIndex + 1} / ${definition!.stations.length}</span><ol>${definition!.stations.map((id, index) => `<li class="${index < run.stationIndex ? 'is-done' : index === run.stationIndex ? 'is-current' : ''}"><span>${index < run.stationIndex ? '✓' : index + 1}</span><div><strong>${esc(CRISIS_STATIONS[id].label)}</strong><small>${esc(CRISIS_STATIONS[id].area)}</small></div></li>`).join('')}</ol><p>Dekati terminal yang ditandai, lalu tekan <strong>E</strong> / <strong>Interaksi</strong>. Terminal hanya bisa dikerjakan dari lokasinya.</p></div>`}
        ${run.stage === 'fieldwork' && !run.practice ? `<p class="lt-crisis-subtle">Butuh jalan keluar lain? Kamu masih bisa menyerahkan penanganan kepada rekan atau vendor.</p><div class="lt-crisis-response-list" style="margin-top:12px">${externalChoices}</div>` : ''}
        ${!run.practice ? '<p class="lt-crisis-warning">Jika waktu habis atau kamu meninggalkan lantai sebelum tuntas: −8% kewarasan, −10% kafein, dan −10% solidaritas.</p>' : '<p class="lt-crisis-subtle">Latihan tidak memberi uang, tidak memakai dukungan rekan, dan tidak dihitung sebagai keberhasilan krisis nyata.</p>'}
        <button type="button" class="lt-crisis-secondary lt-crisis-return" data-crisis-close>${run.stage === 'fieldwork' ? 'Kembali ke kantor & cari terminal' : 'Putuskan nanti'}</button>` : `
        <p class="lt-crisis-intro">Gaji, materi presentasi, dan panel kantor bisa bermasalah saat lembur. Pilih menanganinya sendiri, minta dukungan rekan yang pernah kamu bantu, atau gunakan vendor.</p>
        <div class="lt-crisis-summary"><div><small>TERATASI</small><strong>${crisis.resolvedCount}</strong></div><div><small>GAGAL / DITINGGAL</small><strong>${crisis.failedCount}</strong></div><div><small>BIAYA VENDOR</small><strong>${money(crisis.totalSpentRp)}</strong></div></div>
        <div class="lt-crisis-support-note"><strong>Dukungan rekan</strong><p>${CREW_MEMBERS.map((member) => `${esc(member.name)}: ${crisis.supportUsed.includes(member.id) ? 'sudah digunakan' : getCrisisSupport(team).includes(member.id) ? 'siap membantu' : 'bantu permintaannya dahulu'}`).join('<br>')}</p></div>
        ${this.allowPractice ? `<section class="lt-crisis-practice"><span class="lt-crisis-kicker">LANTAI PATOKAN · LATIHAN AMAN</span><h3>Kenali terminal sebelum darurat</h3><p>Pilih skenario. Tanpa batas waktu, biaya, hadiah, atau penalti.</p><div>${(Object.keys(CRISIS_DEFINITIONS) as CrisisId[]).map((id) => `<button type="button" data-crisis-practice="${id}">${CRISIS_DEFINITIONS[id].icon} ${esc(CRISIS_DEFINITIONS[id].title)}</button>`).join('')}</div></section>` : '<p class="lt-crisis-subtle">Latihan tersedia di lantai patokan awal. Di lantai berikutnya, kejadian operasional dapat muncul selama kamu menjelajah.</p>'}
      `}
      <section class="lt-crisis-history"><span class="lt-crisis-kicker">CATATAN SHIFT</span>${crisis.history.length ? `<ol>${crisis.history.slice(-6).reverse().map((entry) => `<li><span>LT ${entry.floor}</span><div><strong>${esc(CRISIS_DEFINITIONS[entry.id].title)}</strong><small>${esc(OUTCOMES[entry.outcome] || entry.outcome)}${entry.practice ? ' · simulasi' : ''}</small></div></li>`).join('')}</ol>` : '<p>Belum ada kejadian yang ditangani pada shift ini.</p>'}</section>
    `;
    let responded = false;
    const respond = (response: CrisisResponse) => {
      if (responded) return;
      responded = true;
      this.close();
      this.callbacks.onResponse(response);
    };
    content.querySelector('#lt-crisis-manual')?.addEventListener('click', () => respond('manual'));
    content.querySelector('#lt-crisis-support')?.addEventListener('click', () => { if (supportAvailable) respond('support'); });
    content.querySelector('#lt-crisis-vendor')?.addEventListener('click', () => { if (walletRp >= 20000) respond('vendor'); });
    content.querySelectorAll<HTMLElement>('[data-crisis-close]').forEach((button) => button.addEventListener('click', () => this.close()));
    content.querySelectorAll<HTMLButtonElement>('[data-crisis-practice]').forEach((button) => button.addEventListener('click', () => {
      if (responded || !this.allowPractice || crisis.active) return;
      responded = true;
      const id = button.dataset.crisisPractice as CrisisId;
      this.close();
      this.callbacks.onPractice(id);
    }));
  }

  openStation(run: CrisisRun, id: CrisisStationId): void {
    const station = CRISIS_STATIONS[id];
    if (!station) return;
    const puzzle = buildCrisisPuzzle(`${run.puzzleSeed}|${id}|${run.stationIndex}`);
    this.show('station', station.label, `${run.practice ? 'LATIHAN' : 'PEMULIHAN JALUR'} · TERMINAL ${run.stationIndex + 1} / 2`);
    const content = this.modal!.querySelector('.lt-crisis-content')!;
    content.innerHTML = `<p class="lt-crisis-intro">Sambungkan <strong>MULAI</strong> ke <strong>TUJUAN</strong>. Pilih simpul bertetangga secara horizontal atau vertikal. Hindari simpul tertutup; kamu bisa ulangi tanpa penalti.</p><div class="lt-crisis-routing-grid" role="group" aria-label="Jalur terminal tiga kali tiga">${Array.from({ length: puzzle.size * puzzle.size }, (_, index) => {
      const blocked = puzzle.blocked.includes(index);
      const start = index === puzzle.start; const end = index === puzzle.end;
      const label = `Simpul baris ${Math.floor(index / puzzle.size) + 1} kolom ${index % puzzle.size + 1}${start ? ', mulai' : end ? ', tujuan' : blocked ? ', tertutup' : ''}`;
      return `<button type="button" data-crisis-node="${index}" data-blocked="${blocked}" class="lt-crisis-node ${start ? 'is-start' : end ? 'is-end' : blocked ? 'is-blocked' : ''}" ${blocked ? 'disabled' : ''} aria-pressed="false" aria-label="${label}"><small>${index + 1}</small><strong>${start ? 'MULAI' : end ? 'TUJUAN' : blocked ? '×' : '●'}</strong></button>`;
    }).join('')}</div><p id="lt-crisis-route-status" class="lt-crisis-route-status" role="status" aria-live="polite">Pilih simpul MULAI.</p><div class="lt-crisis-route-tools"><button type="button" id="lt-crisis-reset" class="lt-crisis-secondary">Ulangi jalur</button><button type="button" id="lt-crisis-undo" class="lt-crisis-secondary" disabled>Mundur satu</button></div><div class="lt-crisis-actions"><button type="button" id="lt-crisis-finish" class="lt-crisis-primary" disabled>Simpan pemulihan terminal</button><button type="button" class="lt-crisis-secondary" data-crisis-close>Kembali dulu</button></div><p class="lt-crisis-subtle">Waktu krisis berhenti saat terminal ini terbuka. Menutup sebelum menyimpan tidak menyelesaikan terminal.</p>`;
    let path: number[] = [];
    let completed = false;
    const finish = content.querySelector('#lt-crisis-finish') as HTMLButtonElement;
    const undo = content.querySelector('#lt-crisis-undo') as HTMLButtonElement;
    const status = content.querySelector('#lt-crisis-route-status')!;
    const nodes = content.querySelectorAll<HTMLButtonElement>('[data-crisis-node]');
    const refresh = () => {
      nodes.forEach((button) => {
        const selected = path.includes(Number(button.dataset.crisisNode));
        button.classList.toggle('is-selected', selected);
        button.setAttribute('aria-pressed', String(selected));
      });
      finish.disabled = path[path.length - 1] !== puzzle.end;
      undo.disabled = path.length === 0;
      status.classList.remove('is-error');
      status.textContent = !path.length ? 'Pilih simpul MULAI.' : finish.disabled ? `Jalur: ${path.map((index) => index + 1).join(' → ')}. Pilih simpul di sebelahnya.` : 'Jalur tersambung. Simpan hasil untuk menyelesaikan terminal ini.';
    };
    nodes.forEach((button) => button.addEventListener('click', () => {
      if (completed) return;
      const selected = Number(button.dataset.crisisNode);
      if (puzzle.blocked.includes(selected)) return;
      if (!path.length && selected === puzzle.start) { path.push(selected); refresh(); return; }
      const previousIndex = path.indexOf(selected);
      if (previousIndex >= 0) { path = path.slice(0, previousIndex + 1); refresh(); return; }
      const last = path[path.length - 1];
      if (last === puzzle.end) return;
      const adjacent = path.length > 0 && Math.abs(Math.floor(selected / puzzle.size) - Math.floor(last / puzzle.size)) + Math.abs(selected % puzzle.size - last % puzzle.size) === 1;
      if (!adjacent) {
        status.textContent = !path.length ? 'Mulai dari simpul MULAI terlebih dahulu.' : 'Simpul harus tepat di atas, bawah, kiri, atau kanan ujung jalur.';
        status.classList.add('is-error'); return;
      }
      path.push(selected); refresh();
    }));
    content.querySelector('#lt-crisis-reset')!.addEventListener('click', () => { if (!completed) { path = []; refresh(); } });
    undo.addEventListener('click', () => { if (!completed) { path.pop(); refresh(); } });
    finish.addEventListener('click', () => {
      if (completed || path[path.length - 1] !== puzzle.end) return;
      completed = true;
      this.close();
      this.callbacks.onStationComplete(id);
    });
    content.querySelector('[data-crisis-close]')!.addEventListener('click', () => this.close());
  }

  close(): void {
    if (!this.modal) return;
    this.modal.remove(); this.modal = null; this.modalKind = null; this.lastModalKey = '';
    this.button.setAttribute('aria-expanded', 'false');
    const previous = this.previousFocus; this.previousFocus = null;
    if (previous?.isConnected) previous.focus({ preventScroll: true });
    this.callbacks.onModalChange(false);
  }

  private show(kind: 'operations' | 'station', title: string, subtitle: string): void {
    const wasOpen = Boolean(this.modal);
    if (!wasOpen) this.previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.modal?.remove(); this.modalKind = kind;
    const overlay = document.createElement('div');
    overlay.id = 'lt-crisis-modal'; overlay.dataset.kind = kind;
    overlay.className = 'lt-crisis-overlay interactive-ui';
    overlay.innerHTML = `<section class="lt-crisis-panel" role="dialog" aria-modal="true" aria-labelledby="lt-crisis-title" tabindex="-1"><header><div><span class="lt-crisis-kicker">${esc(subtitle)}</span><h2 id="lt-crisis-title">${esc(title)}</h2></div><button type="button" class="lt-crisis-close" data-crisis-close aria-label="Tutup panel operasional">✕</button></header><div class="lt-crisis-content"></div><footer>LEMBUR TERAKHIR <span>Operasional tetap jalan. Semua harus pulang.</span></footer></section>`;
    this.modal = overlay;
    (document.getElementById('ui-root') || document.body).appendChild(overlay);
    overlay.querySelector('[data-crisis-close]')!.addEventListener('click', () => this.close());
    overlay.addEventListener('click', (event) => { if (event.target === overlay) this.close(); });
    overlay.addEventListener('pointerdown', (event) => event.stopPropagation());
    this.button.setAttribute('aria-expanded', 'true');
    if (!wasOpen) this.callbacks.onModalChange(true);
    (overlay.querySelector('[data-crisis-close]') as HTMLButtonElement).focus({ preventScroll: true });
  }

  private injectStyles(): void {
    if (document.getElementById('lt-crisis-styles')) return;
    const style = document.createElement('style'); style.id = 'lt-crisis-styles';
    style.textContent = `
      .lt-crisis-toggle{display:flex;flex-direction:column;gap:4px;width:100%;padding:7px 10px;border:1px solid #54615a;border-radius:6px;background:rgba(21,28,26,.94);color:#c8d3c8;text-align:left;font:inherit;cursor:pointer;pointer-events:auto}
      .lt-crisis-toggle[hidden]{display:none}.lt-crisis-toggle:hover{border-color:#c5ba8c}.lt-crisis-toggle.is-active{border-color:#a58b52;background:#302b1c}.lt-crisis-toggle.is-urgent{border-color:#bb7d67;background:#392620}
      .lt-crisis-toggle-top{display:flex;gap:8px;justify-content:space-between;align-items:center;font-size:10px}.lt-crisis-toggle-top strong{font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lt-crisis-toggle-top>span{font-size:9px;color:#c5b98f;white-space:nowrap}.lt-crisis-toggle-note{font-size:9px;color:#a8b5a7;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .lt-crisis-overlay{position:absolute;inset:0;z-index:101;display:flex;align-items:center;justify-content:center;background:rgba(3,9,12,.82);padding:max(16px,var(--safe-top,0px)) max(16px,var(--safe-right,0px)) max(16px,var(--safe-bottom,0px)) max(16px,var(--safe-left,0px));backdrop-filter:blur(5px);pointer-events:auto;touch-action:pan-y}
      .lt-crisis-panel{display:flex;flex-direction:column;width:min(700px,100%);max-height:calc(100dvh - 32px);border:1px solid #625f46;border-radius:11px;background:#101b1b;color:#d7dfd0;box-shadow:0 25px 90px #0009;overflow:hidden;font-family:'JetBrains Mono','Courier New',monospace}
      .lt-crisis-panel>header{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:20px 24px;border-bottom:1px solid #3f493a;background:linear-gradient(110deg,#2d3324,#152522);flex-shrink:0}.lt-crisis-kicker{font-size:9px;letter-spacing:1px;color:#b4bea1;display:block;font-weight:700}.lt-crisis-panel h2{font-family:'Space Grotesk',sans-serif;font-size:24px;color:#ece7cf;margin:7px 0 0}.lt-crisis-close{width:38px;height:38px;min-width:38px;border:1px solid #63705d;border-radius:6px;background:#202c25;color:#dbe3cf;font-size:17px;cursor:pointer}
      .lt-crisis-content{padding:21px 24px;overflow:auto;min-height:0;overscroll-behavior:contain;touch-action:pan-y;-webkit-overflow-scrolling:touch}.lt-crisis-panel p{font-size:12px;line-height:1.7}.lt-crisis-intro{color:#c3d0c0;margin:0 0 16px}.lt-crisis-subtle{color:#98ae9f;font-size:10px!important;margin:14px 0 0}.lt-crisis-brief{padding:15px 17px;background:#2b3020;border:1px solid #626342;border-radius:7px;margin-bottom:17px}.lt-crisis-brief-top{display:flex;justify-content:space-between;gap:12px;font-size:10px;align-items:center;color:#d9cf9b}.lt-crisis-remaining{font-size:17px;white-space:nowrap;color:#e8d7a0}.lt-crisis-brief p{color:#d7dbc3;margin:12px 0 0}.lt-crisis-not-anomaly{color:#b2c0a5!important;font-size:10px!important;padding-top:11px;border-top:1px solid #4d5439}
      .lt-crisis-response-list{display:grid;gap:10px}.lt-crisis-response{display:flex;align-items:center;gap:13px;padding:15px;border:1px solid #62654b;border-radius:7px;background:#1c2e27;text-align:left;font:inherit;color:#e5e6cd;cursor:pointer}.lt-crisis-response>span:nth-child(2){flex:1;min-width:0}.lt-crisis-response-icon{font-size:23px;flex-shrink:0}.lt-crisis-response strong{font-size:13px;display:block}.lt-crisis-response small{display:block;color:#adbea9;font-size:10px;line-height:1.6;margin-top:5px}.lt-crisis-response b{font-size:12px;white-space:nowrap;color:#e1ce9a}.lt-crisis-response:hover:not(:disabled){border-color:#d7ce94;background:#2a3b2c}.lt-crisis-response:disabled{opacity:.42;cursor:default}.lt-crisis-warning{color:#dfb18d;font-size:10px!important;line-height:1.7;margin:15px 0}.lt-crisis-return{margin-top:15px;width:100%}
      .lt-crisis-summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:18px 0}.lt-crisis-summary small{font-size:8px;color:#a5b29d;letter-spacing:.4px}.lt-crisis-summary strong{display:block;color:#e4dbc0;font-size:21px;margin-top:6px}.lt-crisis-summary>div:last-child strong{font-size:17px;line-height:1.6}.lt-crisis-support-note{padding:13px 15px;border:1px solid #3c5547;border-radius:6px;background:#172821}.lt-crisis-support-note>strong{font-size:11px;color:#c5d1b3}.lt-crisis-support-note p{font-size:10px;margin:8px 0 0;color:#9eb59f}
      .lt-crisis-practice{padding:16px 0;margin-top:16px;border-top:1px solid #3d4b3d}.lt-crisis-practice h3{font-size:15px;color:#e1d4ac;margin:8px 0}.lt-crisis-practice p{font-size:11px;color:#a8b9a3}.lt-crisis-practice>div{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.lt-crisis-practice button{font:700 10px 'JetBrains Mono','Courier New',monospace;border:1px solid #707355;border-radius:5px;background:#2b3626;color:#e1d9b7;padding:11px 12px;min-height:42px;cursor:pointer}.lt-crisis-practice button:hover{border-color:#e1d0a0}
      .lt-crisis-fieldwork{padding:16px;border:1px solid #455a44;border-radius:7px;background:#1b2c22}.lt-crisis-fieldwork ol{list-style:none;padding:0;margin:16px 0;display:grid;gap:13px}.lt-crisis-fieldwork li{display:flex;gap:12px;align-items:center;color:#8ba68e}.lt-crisis-fieldwork li>span{width:27px;height:27px;border-radius:50%;border:1px solid #627354;display:grid;place-items:center;flex-shrink:0;font-size:11px}.lt-crisis-fieldwork li strong{display:block;font-size:12px}.lt-crisis-fieldwork li small{display:block;font-size:10px;line-height:1.6;margin-top:4px}.lt-crisis-fieldwork li.is-current{color:#e2d1a2}.lt-crisis-fieldwork li.is-current>span{border-color:#d1b979}.lt-crisis-fieldwork li.is-done{color:#a7c7a0}.lt-crisis-fieldwork p{font-size:10px;color:#a9bca3;margin:0}
      .lt-crisis-history{margin-top:21px;border-top:1px solid #3a493c;padding-top:15px}.lt-crisis-history p{font-size:10px;color:#8fa58e;margin:10px 0}.lt-crisis-history ol{padding:0;list-style:none;display:grid;gap:10px;margin:14px 0 0}.lt-crisis-history li{display:flex;gap:14px;align-items:baseline}.lt-crisis-history li>span{font-size:9px;color:#9bb69b;white-space:nowrap}.lt-crisis-history strong{font-size:11px;font-weight:600;color:#c6d0b9}.lt-crisis-history small{display:block;color:#8fa68f;font-size:9px;margin-top:4px}
      .lt-crisis-routing-grid{width:min(340px,100%);margin:19px auto;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:13px}.lt-crisis-node{position:relative;min-height:82px;border:1px solid #6d7b62;border-radius:8px;background:#1b3029;color:#c3d4ba;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;font:inherit}.lt-crisis-node>small{position:absolute;top:6px;left:8px;font-size:8px;color:#8ba68f}.lt-crisis-node>strong{font-size:10px;letter-spacing:.7px}.lt-crisis-node:hover:not(:disabled){background:#314432;border-color:#dbc99a}.lt-crisis-node.is-start,.lt-crisis-node.is-end{border-color:#b6b07d;color:#e4d9a9;background:#303721}.lt-crisis-node.is-blocked{background:repeating-linear-gradient(135deg,#1e2420,#1e2420 7px,#293027 7px,#293027 8px);border-color:#3e4b3c;color:#63785f;cursor:default}.lt-crisis-node.is-selected{background:#4c6344;border:2px solid #c9d6ad;color:#f3ebc5;box-shadow:0 0 0 3px #799a5b18}.lt-crisis-route-status{min-height:41px;color:#b8cba8;font-size:11px!important;margin:14px 0;line-height:1.7}.lt-crisis-route-status.is-error{color:#e1b28c}.lt-crisis-route-tools{display:flex;gap:9px}.lt-crisis-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:16px}
      .lt-crisis-primary,.lt-crisis-secondary{font:700 11px 'JetBrains Mono','Courier New',monospace;min-height:42px;padding:11px 14px;border-radius:5px;cursor:pointer}.lt-crisis-primary{background:#d4d5b4;color:#1f3024;border:1px solid #d4c897}.lt-crisis-primary:hover:not(:disabled){background:#eee2b5}.lt-crisis-secondary{background:#1c2e26;color:#bdd0b9;border:1px solid #63705a}.lt-crisis-secondary:hover{background:#2d3d2b}.lt-crisis-primary:disabled,.lt-crisis-secondary:disabled{opacity:.4;cursor:default}.lt-crisis-overlay button:focus-visible,.lt-crisis-toggle:focus-visible{outline:2px solid #e6d39f;outline-offset:3px}.lt-crisis-panel>footer{display:flex;justify-content:space-between;gap:12px;padding:12px 24px;border-top:1px solid #3d4939;font-size:8px;letter-spacing:1px;color:#8e9f85;flex-shrink:0}.lt-crisis-panel>footer>span{letter-spacing:0}
      @media(max-width:640px){.lt-crisis-toggle{padding:6px 7px}.lt-crisis-toggle-top{font-size:9px;gap:4px}.lt-crisis-toggle-top>span,.lt-crisis-toggle-note{font-size:8px}.lt-crisis-overlay{padding:max(10px,var(--safe-top,0px)) max(10px,var(--safe-right,0px)) max(10px,var(--safe-bottom,0px)) max(10px,var(--safe-left,0px))}.lt-crisis-panel{max-height:calc(100dvh - 20px);border-radius:8px}.lt-crisis-panel>header{padding:15px}.lt-crisis-panel h2{font-size:21px}.lt-crisis-content{padding:16px}.lt-crisis-response{flex-wrap:wrap;gap:10px;padding:13px}.lt-crisis-response-icon{font-size:20px}.lt-crisis-response b{margin-left:32px;font-size:11px}.lt-crisis-response strong{font-size:12px}.lt-crisis-summary{gap:8px}.lt-crisis-summary strong{font-size:19px}.lt-crisis-summary>div:last-child strong{font-size:14px}.lt-crisis-actions>button{flex:1 1 145px}.lt-crisis-panel>footer{padding:10px 15px;font-size:7px;gap:10px}.lt-crisis-panel>footer>span{max-width:50%;text-align:right}.lt-crisis-node{min-height:78px}.lt-crisis-practice button{flex:1 1 130px}}
      @media(max-height:500px){.lt-crisis-toggle{padding:5px 7px}.lt-crisis-toggle-note{display:none}.lt-crisis-overlay{padding:8px max(12px,var(--safe-right,0px)) 8px max(12px,var(--safe-left,0px))}.lt-crisis-panel{max-height:calc(100dvh - 16px)}.lt-crisis-panel>header{padding:10px 18px}.lt-crisis-panel h2{font-size:19px;margin-top:4px}.lt-crisis-content{padding:14px 18px}.lt-crisis-panel>footer{padding:8px 18px}.lt-crisis-node{min-height:66px}.lt-crisis-routing-grid{max-width:290px}}
    `;
    document.head.appendChild(style);
  }
}
