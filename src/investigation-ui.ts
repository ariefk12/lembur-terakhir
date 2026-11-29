import { CASE_FILES, CaseFileId, InvestigationState } from './investigation';
import { CREW_MEMBERS } from './crew';

export interface InvestigationUICallbacks {
  onVaultCode(code: string): void;
  onDecision(decision: 'expose' | 'protect'): void;
  onModalChange(open: boolean): void;
}

type VaultResult = 'missing_clues' | 'wrong' | 'opened' | 'already_open';
const FILE_IDS: CaseFileId[] = ['memo', 'server_log', 'ledger', 'master_tape'];
const CLUE_LABELS: Partial<Record<CaseFileId, string>> = { memo: 'A', server_log: 'B', ledger: 'C' };
const DECISION_LABELS = { undecided: 'Belum diputuskan', expose: 'Ekspos Proyek Jam Nol', protect: 'Lindungi Tim' };
const esc = (text: string) => text.replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]!));

/** Local archive browser. Discovery, persistence, locks, and story consequences belong to the controller. */
export class InvestigationUI {
  private button: HTMLButtonElement;
  private modal: HTMLElement | null = null;
  private previousFocus: HTMLElement | null = null;
  private state: InvestigationState | null = null;
  private helpedCrewIds: string[] = [];
  private modalKind: 'journal' | 'file' | 'vault' | null = null;
  private lastStateKey = '';
  private vaultSubmitting = false;

  constructor(private callbacks: InvestigationUICallbacks) {
    this.injectStyles();
    this.button = document.createElement('button');
    this.button.id = 'lt-investigation-toggle';
    this.button.className = 'lt-investigation-toggle interactive-ui';
    this.button.type = 'button'; this.button.hidden = true;
    this.button.setAttribute('aria-haspopup', 'dialog');
    this.button.setAttribute('aria-expanded', 'false');
    this.button.addEventListener('click', () => { if (this.state) this.openJournal(this.state); });
    document.addEventListener('keydown', (event) => {
      if (!this.modal) return;
      if (event.key === 'Escape') {
        event.preventDefault(); event.stopImmediatePropagation(); this.close(); return;
      }
      if (event.key === 'Tab') {
        const controls = Array.from(this.modal.querySelectorAll<HTMLElement>('button:not([disabled]),input:not([disabled]),[tabindex="0"]'));
        if (!controls.length) return;
        const first = controls[0]; const last = controls[controls.length - 1];
        if (event.shiftKey && (document.activeElement === first || !this.modal.contains(document.activeElement))) {
          event.preventDefault(); last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !this.modal.contains(document.activeElement))) {
          event.preventDefault(); first.focus();
        }
        event.stopPropagation(); return;
      }
      if (this.modalKind === 'vault' && !event.ctrlKey && !event.metaKey && !event.altKey) {
        if (/^\d$/.test(event.key)) {
          event.preventDefault(); event.stopPropagation(); this.changeVaultCode(event.key);
        } else if (event.key === 'Backspace') {
          event.preventDefault(); event.stopPropagation(); this.changeVaultCode('delete');
        } else if (event.key === 'Enter') {
          event.preventDefault(); event.stopPropagation(); this.submitVault();
        }
      }
    }, true);
  }

  update(state: InvestigationState, visible: boolean, helpedCrewIds: string[]): void {
    this.state = state; this.helpedCrewIds = [...helpedCrewIds];
    const hud = document.querySelector('.lt-hud-left');
    if (hud && this.button.parentElement !== hud) hud.appendChild(this.button);
    this.button.hidden = !visible || !hud;
    if (!visible && this.modal) this.close();
    const key = `${state.collected.join(',')}|${state.vaultUnlocked}|${state.decision}|${helpedCrewIds.join(',')}`;
    if (key === this.lastStateKey) return;
    this.lastStateKey = key;
    this.button.innerHTML = `<strong>▤ ARSIP RAHASIA</strong><span>${state.collected.length}/4 ${state.decision !== 'undecided' ? '✓' : ''}</span>`;
    this.button.setAttribute('aria-label', `Buka arsip rahasia. ${state.collected.length} dari 4 berkas tersimpan. ${DECISION_LABELS[state.decision]}.`);
    this.button.classList.toggle('is-complete', state.collected.length === 4);
    if (this.modalKind === 'journal') this.renderJournal(state);
  }

  private openJournal(state: InvestigationState): void {
    this.show('journal', 'Arsip Rahasia', 'BERKAS TEMUAN · TERSIMPAN ANTAR SHIFT');
    this.renderJournal(state);
  }

  private renderJournal(state: InvestigationState): void {
    const content = this.modal?.querySelector('.lt-investigation-content');
    if (!content) return;
    const clueCount = FILE_IDS.slice(0, 3).filter((id) => state.collected.includes(id)).length;
    const objective = state.decision !== 'undecided'
      ? `${DECISION_LABELS[state.decision]} dipilih untuk shift ini. Selesaikan perjalanan menuju lobi.`
      : state.vaultUnlocked
      ? 'Brankas terbuka. Temukan dan baca berkas induk di dalamnya untuk menentukan langkah tim.'
      : clueCount === 3
      ? 'Tiga petunjuk lengkap. Datangi panel brankas di sayap timur, lalu masukkan urutan A → B → C.'
      : 'Temukan memo, log server, dan buku besar. Catat digit A, B, dan C dari berkas yang kamu baca.';
    content.innerHTML = `<div class="lt-investigation-progress"><div><span>ARSIP TERSIMPAN</span><strong>${state.collected.length}<small> / 4</small></strong></div><div><span>KEPUTUSAN SHIFT INI</span><strong class="is-small">${esc(DECISION_LABELS[state.decision])}</strong></div></div>
      <p class="lt-investigation-objective">${esc(objective)}</p>
      <div class="lt-investigation-access"><strong>AKSES SAYAP TIMUR</strong><p>Dekati Pak Bayu, lalu lewati bukaan di dinding timur dekat posnya. Lorong menghubungkan ruang server, arsip HRD, dan brankas.</p><p>Penanda denah: 1 memo, 2 log server, 3 buku besar. Berkas keempat berada di balik pintu brankas.</p></div>
      <div class="lt-investigation-clues" aria-label="Petunjuk verifikasi brankas">${FILE_IDS.slice(0, 3).map((id) => `<div><span>PETUNJUK ${CLUE_LABELS[id]}</span><strong>${state.collected.includes(id) ? esc(CASE_FILES[id].digit!) : '—'}</strong><small>${state.collected.includes(id) ? 'Salinan ditemukan' : 'Belum ditemukan'}</small></div>`).join('')}</div>
      <div class="lt-investigation-file-list">${FILE_IDS.map((id, index) => {
        const found = state.collected.includes(id);
        const file = CASE_FILES[id];
        return `<article class="lt-investigation-file-card ${found ? 'is-found' : ''}"><span class="lt-investigation-file-no">${String(index + 1).padStart(2, '0')}</span><div><span class="lt-investigation-kicker">${found ? 'SALINAN TERSIMPAN' : 'BELUM DITEMUKAN'}</span><h3>${esc(file.title)}</h3><p>${esc(file.location)}</p>${found ? `<button type="button" data-case-file="${id}" class="lt-investigation-read">Baca salinan →</button>` : '<span class="lt-investigation-locked">Temukan berkas fisiknya untuk membaca isi.</span>'}</div></article>`;
      }).join('')}</div>
      <p class="lt-investigation-note">Jurnal hanya menyimpan salinan yang sudah ditemukan. Pintu brankas dan keputusan berkas induk harus diakses langsung di lokasinya. Temuan bertahan antar shift; pilihan cerita ditentukan ulang setiap shift.</p>`;
    content.querySelectorAll<HTMLButtonElement>('[data-case-file]').forEach((button) => button.addEventListener('click', () => {
      const id = button.dataset.caseFile as CaseFileId;
      if (state.collected.includes(id)) this.openFile(id, state, false);
    }));
  }

  openFile(id: CaseFileId, state: InvestigationState, canDecide = false): void {
    this.state = state;
    if (!state.collected.includes(id)) { this.openJournal(state); return; }
    const file = CASE_FILES[id];
    if (!file) return;
    this.show('file', file.title, file.subtitle);
    const content = this.modal!.querySelector('.lt-investigation-content')!;
    const mayChoose = id === 'master_tape' && canDecide && state.completed && state.vaultUnlocked && state.decision === 'undecided';
    content.innerHTML = `<article class="lt-investigation-paper"><div class="lt-investigation-paper-top"><span>PT MENCARI CINTA SEJATI · INTERNAL</span><span>BERKAS ${FILE_IDS.indexOf(id) + 1}/4</span></div><h3>${esc(file.subtitle)}</h3>${file.body.map((paragraph) => `<p>${esc(paragraph)}</p>`).join('')}${file.digit ? `<div class="lt-investigation-digit"><span>PETUNJUK ${CLUE_LABELS[id]}</span><strong>${esc(file.digit)}</strong><small>Urutan panel: A → B → C</small></div>` : ''}<div class="lt-investigation-paper-stamp">SALINAN TEMUAN DISIMPAN</div></article>
      ${id === 'master_tape' ? `<section class="lt-investigation-decision"><span class="lt-investigation-kicker">BERKAS INDUK · LANGKAH SELANJUTNYA</span><h3>${state.decision === 'undecided' ? 'Bukti sudah lengkap. Siapa yang kamu jaga?' : esc(DECISION_LABELS[state.decision])}</h3>
        ${state.decision === 'undecided' ? `<p>Pilihan dicatat satu kali untuk shift ini. Keputusan belum mengakhiri permainan; kamu masih harus menyelesaikan shift dan tiba di lobi.</p><div class="lt-investigation-team-readiness">${CREW_MEMBERS.map((member) => `<span class="${this.helpedCrewIds.includes(member.id) ? 'is-helped' : ''}">${this.helpedCrewIds.includes(member.id) ? '✓' : '○'} ${esc(member.name)} ${this.helpedCrewIds.includes(member.id) ? 'sudah dibantu' : 'belum dibantu'}</span>`).join('')}</div>
          ${mayChoose ? `<div class="lt-investigation-decision-options"><button type="button" data-case-decision="expose"><strong>Ekspos Proyek Jam Nol</strong><span>Siapkan bukti lengkap untuk audit. Menang shift membuka jalan ending Whistleblower.</span></button><button type="button" data-case-decision="protect"><strong>Lindungi Tim</strong><span>Amankan bukti dan identitas rekan. Bantu Sari, Raka, dan Pak Bayu pada shift ini, lalu menang untuk ending Pulang Bersama.</span></button></div>` : '<p class="lt-investigation-decision-location">Untuk memilih, baca berkas induk langsung di dalam brankas yang sudah dibuka. Salinan jurnal tidak mengubah keputusan.</p>'}` : `<p>Keputusanmu tersimpan untuk shift ini. ${state.decision === 'protect' ? 'Pastikan ketiga rekan sudah kamu bantu, lalu tuntaskan perjalanan ke lobi untuk kesempatan Pulang Bersama.' : 'Tuntaskan shift untuk membawa bukti ini keluar dari gedung.'}</p>`}
      </section>` : ''}
      <button type="button" id="lt-investigation-journal-back" class="lt-investigation-secondary">← Kembali ke arsip</button>`;
    let decided = false;
    content.querySelectorAll<HTMLButtonElement>('[data-case-decision]').forEach((button) => button.addEventListener('click', () => {
      if (decided || !mayChoose) return;
      decided = true;
      const decision = button.dataset.caseDecision as 'expose' | 'protect';
      this.close();
      this.callbacks.onDecision(decision);
    }));
    content.querySelector('#lt-investigation-journal-back')!.addEventListener('click', () => this.openJournal(state));
  }

  openVault(state: InvestigationState): void {
    this.state = state; this.vaultSubmitting = false;
    this.show('vault', 'Verifikasi Brankas', 'ARSIP HRD · AKSES FISIK');
    const content = this.modal!.querySelector('.lt-investigation-content')!;
    const clueCount = FILE_IDS.slice(0, 3).filter((id) => state.collected.includes(id)).length;
    content.innerHTML = `<p class="lt-investigation-vault-intro">Panel menunggu tiga digit dari petunjuk <strong>A → B → C</strong>. Kamu sudah menemukan <strong>${clueCount}/3</strong> petunjuk. Kode yang keliru tidak mengurangi kewarasan.</p><form id="lt-vault-form"><label for="lt-vault-code">KODE VERIFIKASI</label><input id="lt-vault-code" type="text" inputmode="numeric" pattern="[0-9]{3}" maxlength="3" autocomplete="off" aria-describedby="lt-vault-feedback" placeholder="— — —" ${state.vaultUnlocked ? 'disabled' : ''}/><div class="lt-vault-keypad">${['1','2','3','4','5','6','7','8','9','clear','0','delete'].map((key) => `<button type="button" data-vault-key="${key}" aria-label="${key === 'clear' ? 'Hapus semua digit' : key === 'delete' ? 'Hapus digit terakhir' : `Angka ${key}`}" ${state.vaultUnlocked ? 'disabled' : ''}>${key === 'clear' ? 'ULANGI' : key === 'delete' ? '⌫' : key}</button>`).join('')}</div><p id="lt-vault-feedback" role="status" aria-live="polite">${state.vaultUnlocked ? 'Brankas sudah terbuka. Masuk dan periksa berkas induknya.' : clueCount === 3 ? 'Petunjuk lengkap. Masukkan tiga digit sesuai urutan.' : 'Temukan memo, log server, dan buku besar agar verifikasi dapat dilakukan.'}</p><button type="submit" id="lt-vault-submit" class="lt-investigation-primary" disabled>Verifikasi kode</button></form>`;
    const input = content.querySelector('#lt-vault-code') as HTMLInputElement;
    input.addEventListener('input', () => { input.value = input.value.replace(/\D/g, '').slice(0, 3); this.refreshVaultSubmit(); });
    content.querySelector('#lt-vault-form')!.addEventListener('submit', (event) => { event.preventDefault(); this.submitVault(); });
    content.querySelectorAll<HTMLButtonElement>('[data-vault-key]').forEach((button) => button.addEventListener('click', () => this.changeVaultCode(button.dataset.vaultKey!)));
    if (!state.vaultUnlocked) input.focus({ preventScroll: true });
  }

  showVaultResult(result: VaultResult): void {
    if (this.modalKind !== 'vault' || !this.modal) return;
    this.vaultSubmitting = false;
    if (result === 'opened' || result === 'already_open') { this.close(); return; }
    const feedback = this.modal.querySelector('#lt-vault-feedback');
    if (feedback) {
      feedback.textContent = result === 'missing_clues'
        ? 'Tiga petunjuk belum lengkap. Temukan memo, log server, dan buku besar terlebih dahulu.'
        : 'Kode belum cocok. Periksa kembali digit A, B, dan C pada salinan arsip. Tidak ada penalti.';
      feedback.classList.add('is-error');
    }
    const input = this.modal.querySelector('#lt-vault-code') as HTMLInputElement;
    if (input) { input.value = ''; input.focus({ preventScroll: true }); }
    this.refreshVaultSubmit();
  }

  private changeVaultCode(key: string): void {
    if (this.modalKind !== 'vault' || this.vaultSubmitting) return;
    const input = this.modal?.querySelector('#lt-vault-code') as HTMLInputElement | null;
    if (!input || input.disabled) return;
    if (key === 'clear') input.value = '';
    else if (key === 'delete') input.value = input.value.slice(0, -1);
    else if (/^\d$/.test(key) && input.value.length < 3) input.value += key;
    this.refreshVaultSubmit();
  }

  private refreshVaultSubmit(): void {
    const input = this.modal?.querySelector('#lt-vault-code') as HTMLInputElement | null;
    const submit = this.modal?.querySelector('#lt-vault-submit') as HTMLButtonElement | null;
    if (input && submit) submit.disabled = this.vaultSubmitting || !/^\d{3}$/.test(input.value) || input.disabled;
  }

  private submitVault(): void {
    if (this.modalKind !== 'vault' || this.vaultSubmitting) return;
    const input = this.modal?.querySelector('#lt-vault-code') as HTMLInputElement | null;
    if (!input || input.disabled || !/^\d{3}$/.test(input.value)) return;
    this.vaultSubmitting = true; this.refreshVaultSubmit();
    this.callbacks.onVaultCode(input.value);
  }

  close(): void {
    if (!this.modal) return;
    this.modal.remove(); this.modal = null; this.modalKind = null; this.vaultSubmitting = false;
    this.button.setAttribute('aria-expanded', 'false');
    const previous = this.previousFocus; this.previousFocus = null;
    if (previous?.isConnected) previous.focus({ preventScroll: true });
    this.callbacks.onModalChange(false);
  }

  private show(kind: 'journal' | 'file' | 'vault', title: string, subtitle: string): void {
    const wasOpen = Boolean(this.modal);
    if (!wasOpen) this.previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.modal?.remove(); this.modalKind = kind;
    const overlay = document.createElement('div');
    overlay.id = 'lt-investigation-modal'; overlay.dataset.kind = kind;
    overlay.className = 'lt-investigation-overlay interactive-ui';
    overlay.innerHTML = `<section class="lt-investigation-panel" role="dialog" aria-modal="true" aria-labelledby="lt-investigation-title" tabindex="-1"><header><div><span class="lt-investigation-kicker">${esc(subtitle)}</span><h2 id="lt-investigation-title">${esc(title)}</h2></div><button type="button" class="lt-investigation-close" data-investigation-close aria-label="Tutup arsip">✕</button></header><div class="lt-investigation-content"></div><footer>PROYEK JAM NOL <span>Waktu yang hilang meninggalkan jejak.</span></footer></section>`;
    this.modal = overlay;
    (document.getElementById('ui-root') || document.body).appendChild(overlay);
    overlay.querySelector('[data-investigation-close]')!.addEventListener('click', () => this.close());
    overlay.addEventListener('click', (event) => { if (event.target === overlay) this.close(); });
    overlay.addEventListener('pointerdown', (event) => event.stopPropagation());
    this.button.setAttribute('aria-expanded', 'true');
    if (!wasOpen) this.callbacks.onModalChange(true);
    (overlay.querySelector('[data-investigation-close]') as HTMLButtonElement).focus({ preventScroll: true });
  }

  private injectStyles(): void {
    if (document.getElementById('lt-investigation-styles')) return;
    const style = document.createElement('style'); style.id = 'lt-investigation-styles';
    style.textContent = `
      .lt-investigation-toggle{display:flex;justify-content:space-between;align-items:center;gap:8px;width:100%;padding:7px 10px;border:1px solid #62624d;border-radius:5px;background:rgba(25,30,26,.94);color:#d6d5b9;font:700 9px 'JetBrains Mono','Courier New',monospace;text-align:left;cursor:pointer;pointer-events:auto}.lt-investigation-toggle[hidden]{display:none}.lt-investigation-toggle strong{letter-spacing:.6px;white-space:nowrap}.lt-investigation-toggle>span{white-space:nowrap;color:#aebda0}.lt-investigation-toggle:hover{border-color:#c3b482}.lt-investigation-toggle.is-complete{border-color:#8ca47e}
      .lt-investigation-overlay{position:absolute;inset:0;z-index:102;display:flex;align-items:center;justify-content:center;padding:max(16px,var(--safe-top,0px)) max(16px,var(--safe-right,0px)) max(16px,var(--safe-bottom,0px)) max(16px,var(--safe-left,0px));background:rgba(4,10,11,.85);backdrop-filter:blur(5px);pointer-events:auto;touch-action:pan-y}.lt-investigation-panel{display:flex;flex-direction:column;width:min(760px,100%);max-height:calc(100dvh - 32px);border:1px solid #79735b;border-radius:9px;background:#151e1c;color:#d8ddce;overflow:hidden;box-shadow:0 30px 100px #000a;font-family:'JetBrains Mono','Courier New',monospace}.lt-investigation-panel>header{display:flex;justify-content:space-between;align-items:center;gap:18px;padding:20px 24px;background:linear-gradient(110deg,#30382b,#192923);border-bottom:1px solid #5a5f47;flex-shrink:0}.lt-investigation-kicker{display:block;font-size:9px;letter-spacing:1px;color:#b9c3a8;font-weight:700}.lt-investigation-panel h2{font-family:'Space Grotesk',sans-serif;font-size:24px;color:#eee8cf;margin:7px 0 0;line-height:1.2}.lt-investigation-close{width:38px;height:38px;min-width:38px;border:1px solid #74785c;border-radius:5px;background:#28362a;color:#e5e4c9;font-size:17px;cursor:pointer}.lt-investigation-content{padding:22px 24px;overflow:auto;min-height:0;overscroll-behavior:contain;touch-action:pan-y;-webkit-overflow-scrolling:touch}.lt-investigation-panel p{font-size:12px;line-height:1.8}
      .lt-investigation-progress{display:grid;grid-template-columns:1fr 2fr;gap:22px;margin-bottom:17px}.lt-investigation-progress span{display:block;color:#9eae93;font-size:9px;letter-spacing:.8px}.lt-investigation-progress strong{display:block;font-size:30px;color:#e4ddbd;margin-top:7px}.lt-investigation-progress strong small{font-size:15px;color:#9fab8f}.lt-investigation-progress .is-small{font-size:17px;line-height:1.5;padding-top:5px}.lt-investigation-objective{color:#e0d5ae;padding:13px 15px;background:#313728;border-left:3px solid #afa16f;margin:0 0 16px}.lt-investigation-access{padding:14px 16px;border:1px solid #4d604b;border-radius:6px;background:#203023}.lt-investigation-access>strong{font-size:10px;color:#c6d4b4;letter-spacing:1px}.lt-investigation-access p{font-size:11px;color:#b3c2a6;margin:8px 0 0}.lt-investigation-clues{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:18px 0}.lt-investigation-clues>div{border:1px solid #5b634b;background:#263322;padding:12px;text-align:center;border-radius:5px}.lt-investigation-clues span,.lt-investigation-clues small{display:block;font-size:8px;color:#aebb99;line-height:1.5}.lt-investigation-clues strong{display:block;color:#e3d4a6;font-size:26px;margin:7px 0}.lt-investigation-file-list{display:grid;gap:11px}.lt-investigation-file-card{display:flex;gap:16px;padding:16px;border:1px solid #3e4f3e;border-radius:6px;background:#1b2920}.lt-investigation-file-card.is-found{border-color:#6e7755}.lt-investigation-file-no{font-size:24px;color:#6f7d62;font-family:'Space Grotesk',sans-serif}.lt-investigation-file-card>div{min-width:0}.lt-investigation-file-card h3{font-size:14px;color:#d6d7bc;margin:7px 0}.lt-investigation-file-card p{font-size:10px;color:#9caf92;margin:0 0 11px}.lt-investigation-read{border:1px solid #778061;border-radius:4px;background:#303d29;color:#ded8b8;font:700 10px 'JetBrains Mono','Courier New',monospace;padding:9px 11px;min-height:36px;cursor:pointer}.lt-investigation-read:hover{border-color:#dfc99c;background:#405036}.lt-investigation-locked{font-size:9px;color:#84977e}.lt-investigation-note{font-size:10px!important;color:#96a98e;margin:17px 0 0}
      .lt-investigation-paper{background:#d9d2b9;color:#2d352b;padding:25px 28px;border-radius:3px;box-shadow:0 4px 15px #0003;border-top:5px solid #8a8260}.lt-investigation-paper-top{display:flex;justify-content:space-between;gap:15px;font-size:8px;color:#5b634b;border-bottom:1px solid #aeb29a;padding-bottom:12px;line-height:1.5}.lt-investigation-paper h3{font-size:13px;letter-spacing:.7px;line-height:1.6;margin:20px 0;color:#3a4634}.lt-investigation-paper p{font-size:13px;line-height:1.95;margin:0 0 18px}.lt-investigation-digit{display:flex;gap:17px;align-items:center;border:1px dashed #728060;padding:14px;margin:20px 0;background:#c9cbb0;flex-wrap:wrap}.lt-investigation-digit>span{font-size:10px;letter-spacing:1px;font-weight:700}.lt-investigation-digit strong{font-size:29px;color:#394a31}.lt-investigation-digit small{font-size:9px;color:#5e6b51}.lt-investigation-paper-stamp{display:inline-block;border:2px solid #748163;color:#63754f;padding:7px 10px;font-size:9px;letter-spacing:1px;font-weight:700;transform:rotate(-2deg);margin:8px 0}
      .lt-investigation-decision{padding:18px;border:1px solid #727455;border-radius:6px;background:#2a3423;margin:20px 0}.lt-investigation-decision h3{font-size:17px;color:#eadaba;margin:10px 0}.lt-investigation-decision p{font-size:11px;color:#bec9ac;margin:0 0 15px}.lt-investigation-team-readiness{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0}.lt-investigation-team-readiness>span{font-size:9px;color:#9fae91;padding:6px 8px;border:1px solid #5c684b;border-radius:4px}.lt-investigation-team-readiness>span.is-helped{color:#d0dfb8;background:#3d4b2e;border-color:#8b9c6a}.lt-investigation-decision-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px;margin-top:17px}.lt-investigation-decision-options>button{background:#d7d3b4;border:1px solid #d0c48d;border-radius:5px;padding:15px;text-align:left;color:#283826;font:inherit;cursor:pointer}.lt-investigation-decision-options>button:last-child{background:#bcc9a3;border-color:#a6ba8a}.lt-investigation-decision-options>button:hover{filter:brightness(1.08)}.lt-investigation-decision-options strong{display:block;font-size:13px;line-height:1.5}.lt-investigation-decision-options span{display:block;font-size:10px;line-height:1.8;margin-top:8px}.lt-investigation-decision-location{padding:11px;background:#35412b;border-left:2px solid #9da775;margin-bottom:0!important}
      .lt-investigation-vault-intro{color:#c1cbb1;margin:0 0 18px}.lt-investigation-vault-intro strong{color:#e7d4a2}#lt-vault-form{max-width:310px;margin:0 auto}#lt-vault-form>label{display:block;text-align:center;font-size:9px;letter-spacing:2px;color:#aabd9d;margin-bottom:10px}#ui-root #lt-vault-code{display:block;width:100%;height:64px;text-align:center;background:#0b1612;border:1px solid #768365;border-radius:5px;color:#e0dcad;font:700 29px 'JetBrains Mono','Courier New',monospace!important;letter-spacing:17px;padding-left:17px;caret-color:#bdc893;outline-offset:3px}.lt-vault-keypad{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin-top:14px}.lt-vault-keypad button{min-height:47px;border:1px solid #6f795d;border-radius:5px;background:#2b3b28;color:#e4dfbf;font:700 16px 'JetBrains Mono','Courier New',monospace;cursor:pointer}.lt-vault-keypad button[data-vault-key="clear"]{font-size:9px}.lt-vault-keypad button:hover:not(:disabled){background:#415338;border-color:#c6bd85}.lt-vault-keypad button:disabled{opacity:.4;cursor:default}#lt-vault-feedback{font-size:10px;color:#b2c09b;min-height:53px;line-height:1.8;margin:14px 0}#lt-vault-feedback.is-error{color:#dfb38d}#lt-vault-submit{width:100%}
      .lt-investigation-primary,.lt-investigation-secondary{min-height:43px;padding:11px 15px;border-radius:5px;font:700 11px 'JetBrains Mono','Courier New',monospace;cursor:pointer}.lt-investigation-primary{background:#d7d0a6;color:#253421;border:1px solid #d2c287}.lt-investigation-primary:hover:not(:disabled){background:#eee1b4}.lt-investigation-primary:disabled{opacity:.4;cursor:default}.lt-investigation-secondary{background:#263728;color:#c1d0ad;border:1px solid #6d7d5a;margin-top:17px}.lt-investigation-secondary:hover{background:#3b4b2e}.lt-investigation-overlay button:focus-visible,.lt-investigation-toggle:focus-visible{outline:2px solid #e4d69e;outline-offset:3px}.lt-investigation-panel>footer{display:flex;justify-content:space-between;gap:12px;font-size:8px;letter-spacing:1px;color:#91a17f;padding:12px 24px;border-top:1px solid #47583e;flex-shrink:0}.lt-investigation-panel>footer>span{letter-spacing:0}
      @media(max-width:640px){.lt-investigation-toggle{padding:6px 7px;font-size:8px}.lt-investigation-toggle strong{letter-spacing:.3px}.lt-investigation-overlay{padding:max(10px,var(--safe-top,0px)) max(10px,var(--safe-right,0px)) max(10px,var(--safe-bottom,0px)) max(10px,var(--safe-left,0px))}.lt-investigation-panel{max-height:calc(100dvh - 20px)}.lt-investigation-panel>header{padding:15px;gap:12px}.lt-investigation-panel h2{font-size:20px}.lt-investigation-content{padding:16px}.lt-investigation-progress{gap:15px}.lt-investigation-progress span{font-size:8px}.lt-investigation-progress .is-small{font-size:13px}.lt-investigation-clues{gap:7px}.lt-investigation-clues>div{padding:9px 5px}.lt-investigation-clues small{font-size:7px}.lt-investigation-file-card{padding:13px;gap:11px}.lt-investigation-file-card h3{font-size:12px}.lt-investigation-paper{padding:18px 16px}.lt-investigation-paper p{font-size:12px;line-height:1.9}.lt-investigation-paper-top{font-size:7px;gap:10px}.lt-investigation-paper h3{font-size:11px}.lt-investigation-decision{padding:14px}.lt-investigation-decision h3{font-size:15px}.lt-investigation-decision-options{grid-template-columns:1fr}.lt-investigation-panel>footer{padding:10px 15px;font-size:7px;gap:10px}.lt-investigation-panel>footer>span{max-width:50%;text-align:right}}
      @media(max-height:500px){.lt-investigation-toggle{padding:5px 7px;font-size:8px}.lt-investigation-overlay{padding:8px max(12px,var(--safe-right,0px)) 8px max(12px,var(--safe-left,0px))}.lt-investigation-panel{max-height:calc(100dvh - 16px)}.lt-investigation-panel>header{padding:10px 18px}.lt-investigation-panel h2{font-size:18px;margin-top:4px}.lt-investigation-content{padding:14px 18px}.lt-investigation-panel>footer{padding:8px 18px}.lt-vault-keypad button{min-height:40px}}
    `;
    document.head.appendChild(style);
  }
}
