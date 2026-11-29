import type { PerformanceDiagnostics } from './performance';

/** Optional controls live inside Settings, never over the playable scene. */
export class PerformanceSettingsUI {
  private attached: Element | null = null;
  private line: HTMLElement | null = null;
  private lastText = '';
  constructor(private callbacks: { onAutomatic(enabled: boolean): void; onTutorial(): void }) {}

  update(diagnostics: PerformanceDiagnostics): void {
    const modal = document.getElementById('lt-settings-modal');
    if (!modal) { this.attached = null; this.line = null; return; }
    if (modal !== this.attached) {
      this.attached = modal;
      const section = document.createElement('div');
      section.className = 'lt-setting-row'; section.id = 'lt-performance-settings';
      section.innerHTML = `<label style="display:flex;align-items:center;gap:10px;cursor:pointer"><input type="checkbox" id="lt-auto-resolution" style="width:20px;height:20px" /> Sesuaikan resolusi otomatis</label><p style="font-size:11px;line-height:1.7;color:#a7b7b2">Turunkan resolusi saat permainan berat, lalu pulihkan saat lancar. Pilihan kualitas cahaya tetap mengikuti pengaturanmu.</p><p id="lt-performance-reading" style="font-size:11px;color:#a7b7b2"></p><button type="button" id="lt-repeat-tutorial" class="lt-btn lt-btn-small">Tampilkan panduan shift pertama</button>`;
      modal.querySelector('.lt-settings-body')?.appendChild(section);
      const checkbox = section.querySelector<HTMLInputElement>('#lt-auto-resolution')!;
      checkbox.checked = diagnostics.automatic;
      checkbox.addEventListener('change', () => this.callbacks.onAutomatic(checkbox.checked));
      section.querySelector('#lt-repeat-tutorial')!.addEventListener('click', () => {
        modal.querySelector<HTMLButtonElement>('#lt-settings-close')?.click();
        this.callbacks.onTutorial();
      });
      this.line = section.querySelector('#lt-performance-reading'); this.lastText = '';
    }
    const text = `${diagnostics.fps === null ? 'Mengukur kelancaran…' : `${diagnostics.fps} FPS`} · Resolusi ${Math.round(diagnostics.pixelRatio / diagnostics.basePixelRatio * 100)}% · ${diagnostics.automatic ? 'Otomatis' : 'Manual'}`;
    if (this.line && text !== this.lastText) { this.line.textContent = text; this.lastText = text; }
  }
}
