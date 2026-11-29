import { POWER_SECTORS, PowerSectorId, PowerState } from './power';

export interface PowerUICallbacks {
  onOpenChange(open: boolean): void;
  onInput(button: number): void;
  onReplay(): void;
}
const esc = (value: string) => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!));

/** Physical breaker controls. The controller and domain keep the world and pattern clock running. */
export class PowerUI {
  private overlay: HTMLElement | null = null;
  private previousFocus: HTMLElement | null = null;
  private state: PowerState | null = null;
  private sectorId: PowerSectorId | null = null;
  private lastKey = '';

  constructor(private callbacks: PowerUICallbacks) {
    this.injectStyles();
    document.addEventListener('keydown', (event) => {
      if (!this.overlay) return;
      event.stopImmediatePropagation();
      if (event.key === 'Tab') {
        const controls = Array.from(this.overlay.querySelectorAll<HTMLElement>('button:not([disabled]),[tabindex="0"]'));
        const first = controls[0], last = controls[controls.length - 1];
        if (first && event.shiftKey && (document.activeElement === first || !this.overlay.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
        else if (last && !event.shiftKey && (document.activeElement === last || !this.overlay.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
        return;
      }
      if (event.repeat) { if (event.key === 'Enter' || event.key === ' ' || event.code === 'Space') event.preventDefault(); return; }
      const typing = event.target instanceof Element && Boolean(event.target.closest('input,textarea,select,[contenteditable="true"]'));
      if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing || typing) return;
      if (event.key === 'Escape' || event.code === 'KeyE') { event.preventDefault(); this.close(); }
      else if (/^[1-4]$/.test(event.key)) { event.preventDefault(); this.input(Number(event.key)); }
      else if (event.code === 'KeyR') { event.preventDefault(); this.replay(); }
    }, true);
  }

  isOpen(): boolean { return this.overlay !== null; }

  open(id: PowerSectorId, state: PowerState): void {
    if (this.overlay) { if (id === this.sectorId) this.update(state); return; }
    if (document.querySelector('[role="dialog"][aria-modal="true"],.lt-dossier-overlay,.lt-laptop-overlay,.lt-boss-overlay')) return;
    const sector = POWER_SECTORS.find((candidate) => candidate.id === id);
    if (!sector || state.activePuzzle?.sectorId !== id) return;
    this.state = state; this.sectorId = id;
    this.previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overlay = document.createElement('div');
    overlay.id = 'lt-power-modal'; overlay.className = 'lt-power-overlay interactive-ui';
    overlay.innerHTML = `<section class="lt-power-panel" role="dialog" aria-modal="true" aria-labelledby="lt-power-title" aria-describedby="lt-power-live-warning"><header><div><span class="lt-power-kicker">PEMULIHAN DAYA · PANEL FISIK</span><h2 id="lt-power-title">${esc(sector.name)}</h2><p>${esc(sector.location)}</p></div><button type="button" data-power-close aria-label="Tutup panel listrik">Keluar <small>E / Esc</small></button></header><div class="lt-power-content"><p id="lt-power-live-warning" class="lt-power-warning"><strong>WAKTU TETAP BERJALAN.</strong> Tubuhmu di depan panel; patroli dan kebutuhan tubuh tetap aktif. Tutup panel untuk menghindar.</p><p class="lt-power-instruction">Tampilkan pola, perhatikan tombol yang menyala, lalu ulangi urutannya. Salah urutan membunyikan panel dan menarik perhatian; tunggu 3 detik untuk mencoba lagi.</p><div id="lt-power-status" role="status" aria-live="polite"></div><div id="lt-power-progress" class="lt-power-progress" aria-label="Kemajuan urutan"></div><div class="lt-power-keys" role="group" aria-label="Tombol urutan listrik">${['A', 'B', 'C', 'D'].map((label, index) => `<button type="button" data-power-input="${index + 1}" aria-label="Tombol ${label}, pintasan ${index + 1}" disabled><strong>${label}</strong><span>${index + 1}</span></button>`).join('')}</div><button type="button" id="lt-power-replay">Tampilkan pola <kbd>R</kbd></button><p class="lt-power-repaired" id="lt-power-repaired"></p></div><footer>1–4 Pilih A–D · R Ulang pola <span>Lampu dan CCTV sektor pulih setelah urutan benar.</span></footer></section>`;
    this.overlay = overlay; this.lastKey = '';
    (document.getElementById('ui-root') || document.body).appendChild(overlay);
    document.body.classList.add('is-power-panel');
    overlay.querySelector('[data-power-close]')!.addEventListener('click', () => this.close());
    overlay.querySelectorAll<HTMLButtonElement>('[data-power-input]').forEach((button) => button.addEventListener('click', () => this.input(Number(button.dataset.powerInput))));
    overlay.querySelector('#lt-power-replay')!.addEventListener('click', () => this.replay());
    overlay.addEventListener('pointerdown', (event) => event.stopPropagation());
    this.update(state); this.callbacks.onOpenChange(true);
    (overlay.querySelector('[data-power-close]') as HTMLButtonElement).focus({ preventScroll: true });
  }

  update(state: PowerState): void {
    this.state = state;
    if (!this.overlay || !this.sectorId) return;
    const puzzle = state.activePuzzle?.sectorId === this.sectorId ? state.activePuzzle : null;
    const repaired = state.restored.includes(this.sectorId);
    const key = `${state.floor}|${state.restored.join(',')}|${puzzle?.phase}|${puzzle?.sequence.length}|${puzzle?.progress}|${puzzle?.highlight}|${Math.ceil(puzzle?.cooldownSec ?? 0)}`;
    if (key === this.lastKey) return;
    this.lastKey = key;
    this.overlay.dataset.powerPhase = repaired ? 'repaired' : puzzle?.phase ?? 'inactive';
    this.overlay.dataset.powerHighlight = String(puzzle?.highlight ?? '');
    this.overlay.classList.toggle('is-repaired', repaired);
    const status = this.overlay.querySelector('#lt-power-status')!;
    status.textContent = repaired ? 'DAYA SEKTOR PULIH' : !puzzle ? 'Panel tidak aktif. Keluar untuk melanjutkan.' : puzzle.phase === 'playback' ? `PERHATIKAN POLA${puzzle.highlight ? ` · ${String.fromCharCode(64 + puzzle.highlight)}` : ''}` : puzzle.phase === 'input' ? `ULANGI POLA · ${puzzle.progress} / ${puzzle.sequence.length}` : puzzle.phase === 'cooldown' ? `URUTAN SALAH · tunggu ${Math.ceil(puzzle.cooldownSec)} dtk` : 'SIAP · tekan Tampilkan pola';
    const progress = this.overlay.querySelector('#lt-power-progress')!;
    const count = puzzle?.sequence.length ?? POWER_SECTORS.find((sector) => sector.id === this.sectorId)!.sequenceLength;
    progress.innerHTML = Array.from({ length: count }, (_, index) => `<i class="${repaired || index < (puzzle?.progress ?? 0) ? 'is-done' : ''}" aria-hidden="true"></i>`).join('');
    progress.setAttribute('aria-label', `${repaired ? count : puzzle?.progress ?? 0} dari ${count} langkah benar`);
    this.overlay.querySelectorAll<HTMLButtonElement>('[data-power-input]').forEach((button) => {
      button.disabled = repaired || puzzle?.phase !== 'input';
      const lit = puzzle?.phase === 'playback' && puzzle.highlight === Number(button.dataset.powerInput);
      button.classList.toggle('is-lit', lit); button.setAttribute('aria-pressed', String(lit));
    });
    const replay = this.overlay.querySelector('#lt-power-replay') as HTMLButtonElement;
    replay.disabled = repaired || !puzzle || puzzle.phase === 'playback' || puzzle.phase === 'cooldown';
    replay.innerHTML = `${puzzle?.phase === 'input' ? 'Ulangi tampilan pola' : 'Tampilkan pola'} <kbd>R</kbd>`;
    this.overlay.querySelector('#lt-power-repaired')!.textContent = repaired ? '✓ Panel selesai. Keluar dan lanjutkan evakuasi.' : `${state.restored.length} / ${POWER_SECTORS.length} sektor telah pulih. Tidak ada batas waktu untuk menghafal pola.`;
  }

  private input(button: number): void {
    const puzzle = this.state?.activePuzzle;
    if (!this.overlay || puzzle?.sectorId !== this.sectorId || puzzle?.phase !== 'input') return;
    this.callbacks.onInput(button);
  }
  private replay(): void {
    const puzzle = this.state?.activePuzzle;
    if (!this.overlay || puzzle?.sectorId !== this.sectorId || !puzzle || puzzle.phase === 'playback' || puzzle.phase === 'cooldown' || this.state?.restored.includes(this.sectorId!)) return;
    this.callbacks.onReplay();
  }
  close(): void {
    if (!this.overlay) return;
    this.overlay.remove(); this.overlay = null; this.sectorId = null; this.lastKey = '';
    document.body.classList.remove('is-power-panel');
    const previous = this.previousFocus; this.previousFocus = null;
    if (previous?.isConnected) previous.focus({ preventScroll: true });
    this.callbacks.onOpenChange(false);
  }

  private injectStyles(): void {
    if (document.getElementById('lt-power-styles')) return;
    const style = document.createElement('style'); style.id = 'lt-power-styles';
    style.textContent = `
      body.is-power-panel .lt-hud,body.is-power-panel .lt-notif-layer,body.is-power-panel .lt-nightwatch-hiding{visibility:hidden!important;pointer-events:none!important}
      .lt-power-overlay{position:absolute;inset:0;z-index:106;display:flex;align-items:center;justify-content:center;padding:max(14px,var(--safe-top,0px)) max(14px,var(--safe-right,0px)) max(14px,var(--safe-bottom,0px)) max(14px,var(--safe-left,0px));background:rgba(3,11,13,.45);pointer-events:auto;touch-action:pan-y;color:#cfdbca;font-family:'JetBrains Mono','Courier New',monospace}.lt-power-panel{width:min(550px,100%);max-height:calc(100dvh - 28px);display:flex;flex-direction:column;overflow:hidden;border:1px solid #7f947b;border-radius:7px;background:#13251f;box-shadow:0 20px 80px #0009}.lt-power-panel>header{display:flex;align-items:center;justify-content:space-between;gap:15px;padding:18px 21px;border-bottom:1px solid #4b6953;background:#263d2e;flex-shrink:0}.lt-power-kicker{color:#a7b998;font-size:8px;letter-spacing:1px}.lt-power-panel h2{font:700 24px 'Space Grotesk',sans-serif;margin:6px 0;color:#e0e4c4}.lt-power-panel header p{font-size:9px;color:#aabc9f;margin:0;line-height:1.6}.lt-power-panel [data-power-close]{flex-shrink:0;border:1px solid #8b9d76;border-radius:4px;background:#344e35;color:#d5dfba;padding:9px 12px;min-height:39px;font:700 10px 'JetBrains Mono','Courier New',monospace;cursor:pointer}.lt-power-panel [data-power-close] small{display:block;font-size:8px;margin-top:4px;color:#a8bd96}.lt-power-content{padding:18px 21px;overflow:auto;overscroll-behavior:contain;min-height:0}.lt-power-warning{font-size:9px;line-height:1.8;color:#d3bb95;background:#332e22;border:1px solid #77664b;padding:10px 12px;border-radius:4px;margin:0}.lt-power-warning strong{color:#e3cfa4}.lt-power-instruction{font-size:10px;line-height:1.9;color:#aebfa5;margin:14px 0}.lt-power-content #lt-power-status{font-size:11px;line-height:1.8;color:#e0d4a6;font-weight:700;text-align:center;min-height:22px}.lt-power-progress{display:flex;justify-content:center;gap:8px;margin:12px 0 17px}.lt-power-progress i{width:10px;height:10px;border-radius:50%;border:1px solid #879575;background:#293e2d}.lt-power-progress i.is-done{background:#bed2a3;border-color:#d7e0b8}.lt-power-keys{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.lt-power-keys button{min-height:85px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;border:2px solid #7f9271;border-radius:6px;background:#304a35;color:#d5dfb8;cursor:pointer;font-family:inherit}.lt-power-keys strong{font-size:24px}.lt-power-keys span{font-size:9px;color:#a5ba98}.lt-power-keys button:disabled{cursor:default;opacity:.65}.lt-power-keys button.is-lit{opacity:1;background:#ddd8a6;border-color:#f0e4b6;color:#233a29;box-shadow:0 0 0 3px #c4c99a3b}.lt-power-keys button.is-lit span{color:#3a573a}.lt-power-content #lt-power-replay{width:100%;min-height:42px;margin-top:15px;border:1px solid #a1b285;border-radius:5px;background:#aebd95;color:#213b28;font:700 11px 'JetBrains Mono','Courier New',monospace;cursor:pointer;padding:10px}.lt-power-content #lt-power-replay kbd{font:inherit;font-size:8px;border:1px solid #637b55;border-radius:3px;padding:2px 5px;margin-left:8px}.lt-power-content #lt-power-replay:disabled{opacity:.4;cursor:default}.lt-power-repaired{text-align:center;color:#a5be96;font-size:9px;line-height:1.8;margin:13px 0 0}.lt-power-overlay.is-repaired #lt-power-status{color:#b9d79d}.lt-power-panel>footer{display:flex;justify-content:space-between;gap:15px;padding:10px 21px;border-top:1px solid #4b6953;color:#8ea780;font-size:7px;line-height:1.7;flex-shrink:0}.lt-power-panel>footer>span{max-width:50%;text-align:right}.lt-power-overlay button:focus-visible{outline:2px solid #e8d9a3;outline-offset:3px}
      @media(max-width:640px){.lt-power-overlay{padding:10px}.lt-power-panel{max-height:calc(100dvh - 20px)}.lt-power-panel>header{padding:14px 15px;gap:10px}.lt-power-panel h2{font-size:21px}.lt-power-kicker{font-size:7px;letter-spacing:.5px}.lt-power-content{padding:15px}.lt-power-warning{font-size:8px;padding:9px}.lt-power-instruction{font-size:9px;margin:12px 0}.lt-power-keys{gap:7px}.lt-power-keys button{min-height:76px}.lt-power-panel>footer{padding:9px 15px;font-size:6px;gap:9px}}
      @media(max-height:500px) and (orientation:landscape){.lt-power-overlay{padding:8px}.lt-power-panel{width:min(710px,100%);max-height:calc(100dvh - 16px)}.lt-power-panel>header{padding:10px 15px}.lt-power-panel h2{font-size:19px;margin:4px 0}.lt-power-panel header p{font-size:8px}.lt-power-content{padding:12px 15px;display:grid;grid-template-columns:1fr 1fr;column-gap:18px;align-items:center}.lt-power-warning,.lt-power-instruction{grid-column:1}.lt-power-warning{font-size:8px;padding:8px}.lt-power-instruction{font-size:8px;margin:10px 0 0}.lt-power-content #lt-power-status{grid-column:2;grid-row:1;align-self:start;font-size:10px}.lt-power-progress{grid-column:2;grid-row:1;align-self:end;margin:28px 0 0}.lt-power-keys{grid-column:2;grid-row:2}.lt-power-keys button{min-height:61px}.lt-power-keys strong{font-size:21px}.lt-power-content #lt-power-replay{grid-column:2;margin-top:10px;min-height:35px;font-size:9px}.lt-power-repaired{grid-column:1;grid-row:3;font-size:8px;margin:10px 0 0}.lt-power-panel>footer{padding:7px 15px}}
    `;
    document.head.appendChild(style);
  }
}
