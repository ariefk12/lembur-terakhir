import { text } from './language';
import { TouchLayout } from './touch-layout';
import { DEMO_STORAGE_PREFIX, IS_DEMO } from './demo-config';
import { COMFORT_STORAGE_KEY, loadComfortSettings, mergeComfortPatch, saveComfortSettings, normalizeComfortSettings,
  type ComfortPatch, type ComfortSettings, type AudioCaption } from './comfort';

const comfortLock = (IS_DEMO ? DEMO_STORAGE_PREFIX : '') + COMFORT_STORAGE_KEY;
/** Settings stay inside existing panels. Only explicitly enabled sound captions overlay play. */
export class ComfortUI {
  private settings = loadComfortSettings();
  private readonly queuedChanges = new Set<ComfortPatch>();
  private unsavedChanges: ComfortPatch = {};
  private saveFailed = false;
  private touchLayout = new TouchLayout();
  private observer: MutationObserver;
  private caption: HTMLElement;
  private captionUntil = 0;
  private nextCaption = 0;
  private lastCaptionKind?: AudioCaption['kind'];
  private context = { visible: false, paused: false, muted: false };
  constructor(private callbacks: { onChange?(settings: ComfortSettings): void } = {}) {
    this.injectStyles(); this.applyClasses();
    this.caption = document.createElement('div'); this.caption.id = 'lt-audio-caption';
    this.caption.className = 'lt-audio-caption'; this.caption.hidden = true;
    this.caption.setAttribute('role', 'status'); this.caption.setAttribute('aria-live', 'polite');
    (document.getElementById('ui-root') || document.body).appendChild(this.caption);
    this.observer = new MutationObserver(records => {
      if (records.some(record=>Array.from(record.addedNodes).some(node=>node instanceof Element && (node.id==='lt-touch-controls'||node.querySelector('#lt-touch-controls'))))) this.touchLayout.attach();
      if (records.some(record => Array.from(record.addedNodes).some(node => node instanceof Element
        && (node.matches('#lt-home-settings,#lt-settings-modal') || Boolean(node.querySelector('#lt-home-settings,#lt-settings-modal')))))) this.attach();
    });
    this.observer.observe(document.getElementById('ui-root') || document.body, { childList: true, subtree: true });
    this.attach(); this.touchLayout.attach();
    window.addEventListener('pagehide', () => {
      // An immediate reload can discard the page before its lock callbacks run.
      for (const change of this.queuedChanges) this.writeChanges(change);
    });
  }
  getSettings(): ComfortSettings { return normalizeComfortSettings(this.settings); }
  setSettings(patch: ComfortPatch, reset = false): void {
    if (!this.applySettings(normalizeComfortSettings(mergeComfortPatch(this.settings, patch))) && !reset) return;
    this.queuedChanges.add(patch);
    const write = () => this.writeChanges(patch);
    try {
      if (navigator.locks) {
        void navigator.locks.request(comfortLock, write).catch(write);
        return;
      }
    } catch { /* Fall back to a synchronous read and merge when locks are unavailable. */ }
    write();
  }
  private writeChanges(patch: ComfortPatch): void {
    if (!this.queuedChanges.delete(patch)) return;
    this.unsavedChanges = mergeComfortPatch(this.unsavedChanges, patch);
    let saved: ComfortSettings;
    try {
      saved = saveComfortSettings(this.unsavedChanges);
    } catch {
      this.saveFailed = true;
      this.syncSaveStatus();
      return;
    }
    this.unsavedChanges = {};
    this.saveFailed = false;
    // Keep newer edits visible while their writes are queued.
    this.applySettings(normalizeComfortSettings([...this.queuedChanges].reduce(mergeComfortPatch, saved)));
    this.syncSaveStatus();
  }
  private applySettings(next: ComfortSettings): boolean {
    if (JSON.stringify(next) === JSON.stringify(this.settings)) return false;
    this.settings = next; this.applyClasses(); this.touchLayout.attach(); this.syncControls();
    if (!next.audioCaptions) this.clearCaption();
    this.callbacks.onChange?.(this.getSettings());
    return true;
  }
  /** Explicit attach is also safe after a UI rebuild; existing range nodes retain focus. */
  attach(): void {
    for (const [host, prefix] of [
      [document.querySelector('#lt-home-settings .lt-home-detail-body'), 'home'],
      [document.querySelector('#lt-settings-modal .lt-settings-body'), 'modal'],
    ] as const) {
      if (!host || host.querySelector('.lt-comfort-settings')) continue;
      const section = document.createElement('section'); section.className = 'lt-comfort-settings';
      section.setAttribute('aria-label', 'Kenyamanan dan audio');
      const select = (key: string, label: string, choices: string) => `<label for="lt-comfort-${prefix}-${key}">${label}<select id="lt-comfort-${prefix}-${key}" data-comfort="${key}">${choices}</select></label>`;
      const checkbox = (key: string, label: string) => `<label class="lt-comfort-check"><input type="checkbox" data-comfort="${key}"><span>${label}</span></label>`;
      section.innerHTML = `<h4>Kenyamanan &amp; audio</h4><div class="lt-comfort-grid">${select('touchButtonSize', 'Ukuran tombol sentuh', '<option value="standard">Standar</option><option value="large">Besar</option>')}${select('textSize', 'Ukuran teks', '<option value="standard">Standar</option><option value="large">Lebih besar</option>')}${select('patrolCamera','Kamera penunggu ronda','<option value="auto">Arahkan otomatis</option><option value="manual">Lihat sendiri</option>')}${select('readingMode', 'Waktu baca cerita', '<option value="auto">Otomatis sesuai panjang pesan</option><option value="manual">Sampai menekan Lanjut</option>')}${checkbox('leftHanded', 'Tangan kiri · joystick di kanan')}${checkbox('reducedEffects', 'Kurangi kilatan & gerakan kamera')}${checkbox('batterySaver', 'Hemat baterai · 30 FPS dan pantulan lebih ringan')}${checkbox('audioCaptions', 'Teks arah suara · tanpa identitas sumber')}</div><p>Teks arah hanya mengikuti suara yang terdengar; tidak menandai anomali.</p><div class="lt-comfort-volumes">${(['ambient', 'radio', 'effects'] as const).map(key => `<label for="lt-comfort-${prefix}-${key}"><span>${key === 'ambient' ? 'Suasana gedung' : key === 'radio' ? 'Radio' : 'Efek & langkah'}</span><output data-comfort-output="${key}"></output><input id="lt-comfort-${prefix}-${key}" type="range" min="0" max="100" step="1" data-comfort-volume="${key}" aria-label="Volume ${key === 'ambient' ? 'suasana gedung' : key === 'radio' ? 'radio' : 'efek dan langkah'}"></label>`).join('')}</div><button type="button" data-comfort-reset>Atur ulang kenyamanan</button>`;
      const change = (event: Event) => {
        const input = event.target;
        if (!(input instanceof HTMLInputElement || input instanceof HTMLSelectElement)) return;
        const key = input.dataset.comfort;
        if (key) this.setSettings({ [key]: input instanceof HTMLInputElement ? input.checked : input.value });
        const channel = input.dataset.comfortVolume;
        if (channel) this.setSettings({ volumes: { [channel]: Number(input.value) / 100 } });
      };
      const layout=document.createElement('button');layout.type='button';layout.dataset.touchLayout='';layout.textContent='Atur posisi kontrol sentuh';
      layout.addEventListener('click',()=>this.touchLayout.open(layout));
      section.querySelector('.lt-comfort-grid')!.after(layout);
      section.addEventListener('input', change); section.addEventListener('change', change);
      section.querySelector('[data-comfort-reset]')!.addEventListener('click', () => this.setSettings(normalizeComfortSettings(null), true));
      const status = document.createElement('p');
      status.dataset.comfortSaveStatus = '';
      status.setAttribute('role', 'status');
      status.translate = false;
      status.textContent = text(
        'Perubahan berlaku di jendela ini, tetapi belum tersimpan.',
        'Changes apply in this window but could not be saved.',
      );
      section.appendChild(status);
      section.addEventListener('pointerdown', event => event.stopPropagation());
      host.appendChild(section);
    }
    this.syncControls();
    this.syncSaveStatus();
  }
  update(context: { visible: boolean; paused?: boolean; muted?: boolean }): void {
    this.context = { visible: context.visible, paused: Boolean(context.paused), muted: Boolean(context.muted) };
    if (!this.canCaption() || performance.now() >= this.captionUntil) this.caption.hidden = true;
    else if (!this.caption.hidden) this.positionCaption();
  }
  showCaption(caption: AudioCaption): void {
    const now = performance.now();
    // A landing can replace its warning. Repeated landings still use the cooldown.
    const replacesCaption = caption.kind === 'landing' && this.lastCaptionKind !== 'landing';
    if (!this.canCaption() || (now < this.nextCaption && !replacesCaption)) return;
    const labels: Record<AudioCaption['kind'], [string, string]> = {
      landing:['Benturan di lantai','A thud on the floor'], footstep:['Langkah','Footsteps'],
      door:['Pintu','A door moves'], knock:['Ketukan','Knocking'], whisper:['Bisikan','Whispering'],
      laugh:['Tawa','Laughter'], cloth:['Gesekan kain','Rustling fabric'], ring:['Telepon berdering','Phone ringing'],
      applause:['Tepuk tangan','Applause'], typekey:['Ketikan','Typing'],
      margin:['Bel mesin tik','Typewriter bell'], traySlide:['Gesekan baki','A tray slides'],
    };
    const directions = {depan:'ahead',belakang:'behind you',kiri:'on your left',kanan:'on your right'};
    this.caption.translate = false;
    this.caption.textContent = [
      text(...labels[caption.kind]), text(caption.direction,directions[caption.direction]),
      text(caption.distance,caption.distance==='dekat'?'nearby':'far away'),
      ...(caption.occluded ? [text('teredam','muffled')] : []),
    ].join(' · ');
    this.caption.hidden = false; this.captionUntil = now + 2200; this.nextCaption = now + 1800;
    this.lastCaptionKind = caption.kind;
    this.positionCaption();
  }
  private positionCaption(): void {
    if (this.caption.closest('#lt26-hud-dock')) return;
    let bottom = window.innerHeight <= 500 && window.innerWidth > window.innerHeight ? 130 : 174;
    const toast = document.querySelector('.lt-toast-banner.is-visible');
    if (toast) { const rect = toast.getBoundingClientRect();
      if (rect.top > 80 && rect.top < window.innerHeight) bottom = Math.max(bottom, window.innerHeight - rect.top + 8); }
    this.caption.style.bottom = `calc(${Math.ceil(bottom)}px + var(--safe-bottom,0px))`;
  }
  private canCaption(): boolean {
    return this.settings.audioCaptions && this.context.visible && !this.context.paused
      && ![...document.querySelectorAll('[role="dialog"][aria-modal="true"],.lt-dossier-overlay,.lt-laptop-overlay,.lt-boss-overlay')]
        .some(modal => modal.getClientRects().length > 0);
  }
  private clearCaption(): void { this.caption.hidden = true; this.captionUntil = 0; }
  private applyClasses(): void {
    document.body.classList.toggle('lt-comfort-left-handed', this.settings.leftHanded);
    document.body.classList.toggle('lt-comfort-large-touch', this.settings.touchButtonSize === 'large');
    document.body.classList.toggle('lt-comfort-large-text', this.settings.textSize === 'large');
    document.body.classList.toggle('lt-comfort-reduced-effects', this.settings.reducedEffects);
  }
  private syncControls(): void {
    document.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-comfort]').forEach(input => {
      const key = input.dataset.comfort as keyof ComfortSettings;
      if (input instanceof HTMLInputElement) input.checked = this.settings[key] === true;
      else input.value = String(this.settings[key]);
    });
    document.querySelectorAll<HTMLInputElement>('[data-comfort-volume]').forEach(input => {
      const key = input.dataset.comfortVolume as keyof ComfortSettings['volumes']; input.value = String(Math.round(this.settings.volumes[key] * 100));
    });
    document.querySelectorAll<HTMLOutputElement>('[data-comfort-output]').forEach(output => {
      const key = output.dataset.comfortOutput as keyof ComfortSettings['volumes']; output.value = `${Math.round(this.settings.volumes[key] * 100)}%`;
    });
  }
  private syncSaveStatus(): void {
    document.querySelectorAll<HTMLElement>('[data-comfort-save-status]').forEach(status => { status.hidden = !this.saveFailed; });
  }
  private injectStyles(): void {
    if (document.getElementById('lt-comfort-styles')) return;
    const style = document.createElement('style'); style.id = 'lt-comfort-styles';
    style.textContent = `
      .lt-comfort-settings{grid-column:1/-1;min-width:0;padding:16px 0 2px;border-top:1px solid #526c5a;color:#c7d4bd;font:12px 'JetBrains Mono',monospace}.lt-comfort-settings h4{margin:0 0 14px;color:#e1dfbf;font-size:14px}.lt-comfort-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.lt-comfort-settings label{min-width:0;font-size:11px;line-height:1.6;color:#c3d0b8}.lt-comfort-settings select{display:block;width:100%;min-height:43px;margin-top:6px;border:1px solid #698066;border-radius:4px;background:#14291e;color:#e0e4ce;padding:8px;font:16px monospace}.lt-comfort-check{display:flex;align-items:center;gap:9px;min-height:42px}.lt-comfort-check input{width:21px;height:21px;flex-shrink:0;accent-color:#b8c492}.lt-comfort-check:last-child{grid-column:1/-1}.lt-comfort-settings>p{font-size:10px;line-height:1.7;color:#9fb49d}.lt-comfort-volumes{display:grid;gap:14px;margin:16px 0}.lt-comfort-volumes label{display:grid;grid-template-columns:1fr auto;gap:3px 10px}.lt-comfort-volumes input{grid-column:1/-1;width:100%;min-height:32px;accent-color:#aebd8b;touch-action:pan-y}.lt-comfort-volumes output{color:#d8d5b1}.lt-comfort-settings button{min-height:40px;border:1px solid #6e8768;border-radius:4px;background:#273d2d;color:#d1dcbd;padding:8px 11px;font:11px monospace;cursor:pointer}.lt-comfort-settings :is(button,select,input):focus-visible{outline:2px solid #e3cf96;outline-offset:3px}
      body.lt-comfort-left-handed #lt-touch-controls{flex-direction:row-reverse}body.lt-comfort-left-handed #lt-touch-controls .lt-mobile-actions{align-items:flex-start}
      body.lt-comfort-large-touch #lt-touch-controls{gap:8px}body.lt-comfort-large-touch #lt-touch-controls .lt-joystick-zone{width:100px;min-width:100px;height:132px}body.lt-comfort-large-touch #lt-touch-controls .lt-joystick-base{width:88px;height:88px}body.lt-comfort-large-touch #lt-touch-controls .lt-mobile-actions{gap:6px}body.lt-comfort-large-touch #lt-touch-controls :is(.lt-mobile-sub-row,.lt-mobile-main-row){gap:4px}body.lt-comfort-large-touch #lt-touch-controls .lt-mob-btn{width:52px;height:52px;min-width:52px}body.lt-comfort-large-touch #lt-touch-controls .lt-mob-turn180{width:58px;height:58px}body.lt-comfort-large-touch #lt-touch-controls .lt-mob-interact{width:70px;height:70px}body.lt-comfort-large-touch #lt-touch-controls .lt-mob-icon{font-size:19px}body.lt-comfort-large-touch #lt-touch-controls .lt-mob-lbl{font-size:8px}body.lt-comfort-large-touch #lt-touch-controls .lt-mob-interact.is-ready{transform:scale(1.025)}
      body.lt-comfort-large-text #ui-root :is([role="dialog"],.lt-dossier-overlay,.lt-laptop-overlay,.lt-boss-overlay,.lt-home-detail-body) :is(p,li,label,small){font-size:clamp(13px,1em,17px)!important;line-height:1.7!important}body.lt-comfort-large-text #ui-root :is([role="dialog"],.lt-dossier-overlay,.lt-laptop-overlay,.lt-boss-overlay,.lt-home-detail-body) button{font-size:14px!important}body.lt-comfort-large-text #ui-root select{font-size:16px!important}body.lt-comfort-large-text #ui-root :is(.lt-checklist-item,.lt-bar-label,.lt-nightwatch-objective){font-size:11px!important}
      body.lt-comfort-reduced-effects #camera-flash-overlay{opacity:0!important}body.lt-comfort-reduced-effects :is(.lt-cam-flash-overlay,.lt-jumpscare-flash){animation:none!important;background:#102019e8!important}body.lt-comfort-reduced-effects :is(.lt-boss-frame,.lt-sidak-banner,.lt-sanity-vignette,#vhs-overlay,.lt-jumpscare-box){animation:none!important}body.lt-comfort-reduced-effects #vhs-overlay{opacity:.12!important}body.lt-comfort-reduced-effects .lt-sanity-vignette.is-active{opacity:.32!important}
      .lt-audio-caption{position:absolute;left:50%;bottom:calc(174px + var(--safe-bottom,0px));transform:translateX(-50%);max-width:calc(100vw - 28px);padding:7px 11px;border:1px solid #8b9d86;border-radius:5px;background:#11251fe8;color:#e0e6ce;font:11px/1.5 monospace;text-align:center;pointer-events:none;z-index:34}.lt-audio-caption[hidden]{display:none!important}body.lt-comfort-large-text .lt-audio-caption{font-size:13px}
      @media(max-width:359px){body.lt-comfort-large-touch #lt-touch-controls .lt-joystick-zone{width:78px;min-width:78px}body.lt-comfort-large-touch #lt-touch-controls .lt-joystick-base{width:72px;height:72px}body.lt-comfort-large-touch #lt-touch-controls .lt-mob-btn{width:48px;height:48px;min-width:48px}}
      @media(max-width:520px){.lt-comfort-grid{grid-template-columns:1fr}.lt-comfort-check:last-child{grid-column:auto}}
      @media(max-height:500px) and (orientation:landscape){.lt-audio-caption{bottom:130px}body.lt-comfort-large-touch #lt-touch-controls .lt-joystick-zone{height:126px}}
    `;
    document.head.appendChild(style);
  }
}
