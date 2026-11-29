import { displayLocale, displayText, text } from './language';
import { OfflineChaptersUI } from './offline-chapters';
import { IS_DEMO } from './demo-config';
import { gameStorage } from './game-storage';
import { exportProgress, parseProgress, parseProgressBackup, importProgress } from './save-transfer';
interface InstallPrompt extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }

function backupTimeLabel(exportedAt: number | null): string {
  if (exportedAt === null) return text('Tanggal dan waktu cadangan tidak tersedia.', 'Backup date and time unavailable.');
  const date = new Date(exportedAt);
  const day = new Intl.DateTimeFormat(displayLocale, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(date);
  const time = date.toISOString().split('T')[1].slice(0, -1);
  return `${text('Cadangan dibuat pada', 'Backup created on')} ${day}, ${time} UTC`;
}

/** Installation/update controls live inside existing Settings disclosures. */
export class InstallUI {
  private promptEvent: InstallPrompt | null = null;
  private registration: ServiceWorkerRegistration | null = null;
  private ready = false;
  private offlineChapters = new OfflineChaptersUI(() => this.registerOffline());
  private offlineFailed = false;
  private message = 'Buka menu browser → Tambahkan ke layar utama. Di Safari: Bagikan → Tambah ke Layar Utama.';
  private applyingWorker: ServiceWorker | null = null;
  private updateFailure: 'send' | 'redundant' | null = null;
  private lastUpdateReady = false;
  private lastHome?: boolean;
  private pendingImport?: { input: HTMLInputElement };
  constructor(private isHome: () => boolean, private saveActiveCheckpoint?: () => boolean | undefined,
    private onImportInterrupted?: (message: string) => void) {
    window.addEventListener('beforeinstallprompt', event => { event.preventDefault(); this.promptEvent = event as InstallPrompt; this.refresh(); });
    window.addEventListener('appinstalled', () => { this.promptEvent = null; this.message = 'Game terpasang di layar utama.'; this.refresh(); });
    if (import.meta.env.PROD && 'serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('controllerchange', this.onUpdateWorkerChange);
      navigator.serviceWorker.ready.then(active => { this.ready = true; this.offlineFailed=false; this.offlineChapters.useWorker(active.active); this.refresh(); });
      this.registerOffline();
    }
    window.addEventListener('online', () => this.refresh()); window.addEventListener('offline', () => this.refresh());
  }
  private registerOffline(): void {
    this.offlineChapters.preparing();this.offlineFailed=false;this.refresh();
    const unavailable=()=>{
      if(this.ready||navigator.serviceWorker.controller)return;
      this.offlineFailed=true;this.offlineChapters.unavailable();this.refresh();
    };
    navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(registration=>{
      this.registration=registration;
      const watch=()=>{
        const installer=registration.installing;
        if(!installer){if(!registration.active&&!registration.waiting)unavailable();return;}
        const state=()=>{if(installer.state==='redundant'&&!registration.active)unavailable();this.refresh();};
        installer.addEventListener('statechange',state);
        state();
      };
      registration.addEventListener('updatefound',watch);
      watch();this.refresh();
    }).catch(unavailable);
  }
  private get waitingUpdate(): ServiceWorker | null {
    const worker = this.registration?.waiting;
    return worker && worker.state !== 'redundant' ? worker : null;
  }
  private readonly onUpdateWorkerChange = (event: Event): void => {
    const worker = this.applyingWorker;
    if (worker) {
      const tookControl = event.type === 'controllerchange' && navigator.serviceWorker.controller === worker;
      const retired = worker.state === 'redundant';
      if (retired || tookControl) {
        worker.removeEventListener('statechange', this.onUpdateWorkerChange);
        this.applyingWorker = null;
        this.updateFailure = retired ? 'redundant' : null;
        if (tookControl && !retired && this.isHome()) location.reload();
      }
    }
    this.refresh();
  };
  private applyUpdate(): void {
    const worker = this.waitingUpdate;
    if (!this.isHome() || !worker || this.applyingWorker) return;
    try {
      worker.postMessage('ACTIVATE_UPDATE');
    } catch {
      this.updateFailure = 'send';
      this.refresh();
      return;
    }
    this.applyingWorker = worker;
    worker.addEventListener('statechange', this.onUpdateWorkerChange);
    this.updateFailure = null;
    this.refresh();
  }
  private requireHomeForImport(section: HTMLElement): boolean {
    if (this.isHome()) return true;
    const message = 'Impor dibatalkan karena shift sudah dimulai. Simpan dan kembali ke beranda untuk mengimpor cadangan.';
    section.querySelector('[data-install-help]')!.textContent = message;
    this.onImportInterrupted?.(message);
    return false;
  }
  private mountHomeUpdateBanner(homeShell: HTMLElement): void {
    const banner = document.createElement('aside');
    banner.id = 'lt-home-update-banner';
    banner.setAttribute('role', 'status');
    banner.setAttribute('aria-live', 'polite');
    banner.hidden = !this.waitingUpdate || !this.isHome();
    banner.style.cssText = 'flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 14px;margin:0 0 16px;padding:12px 14px;border:1px solid #8ea86e;border-radius:6px;background:rgba(34,58,38,0.92);color:#e4e5cc;font:11px/1.6 \'JetBrains Mono\',monospace';
    banner.innerHTML = '<div style="flex:1 1 200px;min-width:0"><strong style="display:block;color:#ecebd5;font-size:11px"></strong><span style="display:block;margin-top:2px;color:#bfd0b4;font-size:10px"></span></div><button type="button" class="lt-btn lt-btn-small" data-home-update-action style="flex-shrink:0;min-height:38px;padding:8px 12px;border:1px solid #d4cfa6;border-radius:4px;background:#d6d2ad;color:#1e3423;font:700 11px monospace;cursor:pointer">Terapkan pembaruan</button>';
    banner.querySelector('[data-home-update-action]')!.addEventListener('click', () => this.applyUpdate());
    const launch = homeShell.querySelector('.lt-home-launch');
    if (launch) launch.before(banner);
    else homeShell.prepend(banner);
  }
  update(): void {
    let attached = false;
    const homeShell = document.querySelector<HTMLElement>('.lt-home-shell');
    if (homeShell && !homeShell.querySelector('#lt-home-update-banner')) {
      this.mountHomeUpdateBanner(homeShell);
      attached = true;
    }
    for (const host of document.querySelectorAll('#lt-home-settings .lt-home-detail-body,#lt-settings-modal .lt-settings-body')) {
      if (host.querySelector('.lt-install-section')) continue;
      const section = document.createElement('section'); section.className = 'lt-install-section';
      section.style.cssText = 'border-top:1px solid #62795e;margin-top:16px;padding-top:14px;font:11px/1.7 monospace;color:#bfd0b4';
      section.innerHTML = '<strong>MAIN DI HP & OFFLINE</strong><p data-install-status role="status"></p><button type="button" class="lt-btn lt-btn-small" data-install-action>Pasang ke layar utama</button><button type="button" class="lt-btn lt-btn-small" data-install-update hidden style="margin-top:8px">Terapkan pembaruan</button><p data-install-help></p><p>Pindah alamat atau perangkat: ekspor progres di alamat lama, lalu impor di sini.</p><button type="button" class="lt-btn lt-btn-small" data-save-export>Ekspor progres</button><button type="button" class="lt-btn lt-btn-small" data-save-import style="margin:8px">Impor progres</button><input type="file" data-save-file accept="application/json,.json" hidden /><p data-save-export-status role="status"></p>';
      section.querySelector('[data-install-action]')!.addEventListener('click', async () => {
        if (this.promptEvent) { const prompt = this.promptEvent; this.promptEvent = null; await prompt.prompt(); const choice = await prompt.userChoice; this.message = choice.outcome === 'accepted' ? 'Pemasangan diminta ke browser.' : 'Pemasangan dibatalkan. Kamu tetap bisa bermain di browser.'; }
        section.querySelector('[data-install-help]')!.textContent = this.message; this.refresh();
      });
      section.querySelector('[data-install-update]')!.addEventListener('click', () => this.applyUpdate());
      section.querySelector('[data-save-export]')!.addEventListener('click', () => {
        const status = section.querySelector('[data-save-export-status]')!;
        try {
          const checkpointSaved = this.saveActiveCheckpoint?.();
          const scope = IS_DEMO ? 'demo' : 'full';
          const exportedAt = Date.now();
          const file = exportProgress(gameStorage, scope, exportedAt);
          let restorable = true;
          try { parseProgress(file, scope); } catch { restorable = false; }
          const url = URL.createObjectURL(new Blob([file], { type: 'application/json' }));
          const link = document.createElement('a');
          link.href = url;
          const timestamp = new Date(exportedAt).toISOString().replace(/[:.]/g, '-');
          link.download = `lembur-terakhir-${restorable ? 'progres' : 'recovery'}${IS_DEMO ? '-demo' : ''}-${timestamp}.json`;
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          link.click();
          const validation = restorable ? 'File cadangan ini lolos pemeriksaan impor.' :
            'Game tidak dapat mengimpor file ini. Simpan untuk pemulihan manual dan pilih cadangan lain untuk memulihkan progres.';
          status.textContent = checkpointSaved === false
            ? 'Checkpoint terbaru untuk shift ini gagal disimpan. File ini hanya memuat data yang sudah tersimpan. Tetap di shift ini dan coba ekspor lagi.\n' + validation
            : validation;
        } catch { status.textContent = 'Progres tidak dapat dibaca dari browser ini.'; }
      });
      const input=section.querySelector<HTMLInputElement>('[data-save-file]')!;
      section.querySelector('[data-save-import]')!.addEventListener('click',()=>{if(this.isHome())input.click()});
      input.addEventListener('change', async () => {
        const file = input.files?.[0];
        if (!file) return;
        const selection = { input };
        if (this.pendingImport && this.pendingImport.input !== input) this.pendingImport.input.value = '';
        this.pendingImport = selection;
        try {
          if (!this.requireHomeForImport(section)) return;
          const contents = await file.text();
          if (this.pendingImport !== selection || !this.requireHomeForImport(section)) return;
          const scope = IS_DEMO ? 'demo' : 'full';
          const { entries, exportedAt } = parseProgressBackup(contents, scope);
          const question = displayText('Ganti progres Lembur Terakhir di browser ini dengan cadangan yang dipilih?');
          if (!confirm(`${question}\n\n${backupTimeLabel(exportedAt)}\n${file.name}`)) return;
          if (this.pendingImport !== selection || !this.requireHomeForImport(section)) return;
          importProgress(gameStorage, entries, scope);
          location.reload();
        } catch (error) {
          if (this.pendingImport === selection) {
            section.querySelector('[data-install-help]')!.textContent = error instanceof Error ? error.message : 'Cadangan gagal dimuat.';
          }
        } finally {
          if (this.pendingImport === selection) {
            input.value = '';
            this.pendingImport = undefined;
          }
        }
      });
      if (!IS_DEMO) this.offlineChapters.attach(section);
      host.appendChild(section);
      attached = true;
    }
    const updateReady = Boolean(this.waitingUpdate);
    if (attached || updateReady !== this.lastUpdateReady || this.isHome() !== this.lastHome) this.refresh();
  }
  private refresh(): void {
    const installed = matchMedia('(display-mode: standalone)').matches;
    const updateReady = Boolean(this.waitingUpdate);
    const atHome = this.isHome(), applying = Boolean(this.applyingWorker);
    this.lastUpdateReady = updateReady;
    this.lastHome = atHome;
    const loading = 'Menerapkan pembaruan...';
    let updateNotice = '';
    if (applying) updateNotice = loading;
    else if (this.updateFailure === 'redundant') updateNotice = updateReady
      ? 'Pembaruan sebelumnya sudah diganti. Coba terapkan pembaruan baru dari beranda.'
      : 'Pembaruan ini tidak lagi tersedia. Coba lagi dari beranda saat pembaruan baru siap.';
    else if (this.updateFailure === 'send') updateNotice = updateReady
      ? 'Pembaruan belum dapat dimulai. Coba lagi dari beranda.'
      : 'Pembaruan belum dapat dimulai. Coba lagi dari beranda saat pembaruan tersedia.';
    else if (updateReady) updateNotice = 'Pembaruan siap; terapkan dari beranda setelah menyimpan shift.';
    const homeBanner = document.getElementById('lt-home-update-banner');
    if (homeBanner) {
      homeBanner.hidden = !atHome || !updateNotice;
      homeBanner.style.display = homeBanner.hidden ? 'none' : 'flex';
      homeBanner.querySelector('strong')!.textContent = applying || this.updateFailure ? 'Pembaruan game' : '🔄 Pembaruan game siap diterapkan';
      homeBanner.querySelector('span')!.textContent = applying || this.updateFailure ? updateNotice : 'Versi baru Lembur Terakhir sudah terunduh. Terapkan sebelum memulai shift.';
    }
    document.querySelectorAll<HTMLElement>('[data-install-status]').forEach(node => { node.textContent = `${installed ? 'Terpasang · ' : ''}${navigator.onLine ? 'Online' : 'Offline'} · ${this.ready ? 'Penyimpanan offline aktif.' : this.offlineFailed?'Penyimpanan offline belum terpasang.':'Mode offline disiapkan setelah pemuatan awal.'}${updateNotice ? ' ' + updateNotice : ''}`; });
    document.querySelectorAll<HTMLButtonElement>('[data-save-import]').forEach(button=>{button.disabled=!atHome;button.title=atHome?'Ganti progres dengan file cadangan':'Simpan dan kembali ke beranda untuk mengimpor';});
    document.querySelectorAll<HTMLButtonElement>('[data-install-update],[data-home-update-action]').forEach(button => {
      button.hidden = !updateReady && !applying;
      button.disabled = !atHome || !updateReady || applying;
      button.textContent = applying ? loading : this.updateFailure ? 'Coba lagi' : 'Terapkan pembaruan';
    });
  }
}
