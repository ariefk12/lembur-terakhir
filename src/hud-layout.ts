import {gameStorage} from './game-storage';
import {displayText} from './language';
import './hud-mobile.css';

const CONTEXT_PANELS = '#lt20-objective,#lt23-print-hud,#lt25-aula-hud,#lt22-bus-objective,#lt23-terminal-objective,#lt26-baggage-hud,#lt27-hotel-hud';
const DOCK_PANELS = `#lt-interact-prompt,#lt-audio-caption,.lt-toast-banner,#lt-ghost-guide,#lt25-door-guide,${CONTEXT_PANELS}`;

/** Live information shares a measured, scrollable area above or between the thumb controls. */
export class HudLayout {
  private dock: HTMLElement;
  private currentHud: HTMLElement | null = null;
  private prompt: HTMLElement | null = null;
  private active = false;
  private episodeEnabled = false;
  private episodeActions: HTMLElement;
  private dirty = true;
  private lastLayout = -1000;
  private lastTarget = '';
  private expanded = new WeakMap<HTMLElement, boolean>();
  private observer: MutationObserver;
  private compact = document.createElement('div');
  private objectiveLabel=document.createElement('span');
  private toggle=document.createElement('button');
  private showObjective=true;

  constructor(callbacks: { onBag?(): void; onMap?(): void } = {}) {
    this.installStyles();
    try{this.showObjective=gameStorage.getItem('lembur_terakhir_mobile_objective_v83')!=='hidden';}catch{ /* storage may be blocked */ }
    this.dock = document.createElement('section');
    this.dock.id = 'lt26-hud-dock';
    this.dock.className = 'interactive-ui';
    this.dock.setAttribute('aria-label', 'Tujuan dan interaksi');
    this.dock.hidden = true;
    this.compact.className='lt83-mobile-objective';
    this.objectiveLabel.id='lt83-objective-line';
    this.toggle.type='button';
    this.toggle.setAttribute('aria-controls',this.objectiveLabel.id);
    this.toggle.onclick=()=>{
      this.showObjective=!this.showObjective;
      try{gameStorage.setItem('lembur_terakhir_mobile_objective_v83',this.showObjective?'shown':'hidden');}catch{ /* preference still applies for this session */ }
      this.syncCompactObjective();
    };
    this.compact.append(this.objectiveLabel,this.toggle);
    this.dock.append(this.compact);
    this.episodeActions = document.createElement('nav');
    this.episodeActions.className = 'lt26-episode-actions';
    this.episodeActions.setAttribute('aria-label', 'Catatan dan denah');
    this.episodeActions.hidden = true;
    this.episodeActions.innerHTML = '<button type="button" data-hud-bag>Tas &amp; kasus</button><button type="button" data-hud-map>Denah</button>';
    this.episodeActions.querySelector('[data-hud-bag]')!.addEventListener('click', () => callbacks.onBag?.());
    this.episodeActions.querySelector('[data-hud-map]')!.addEventListener('click', () => callbacks.onMap?.());
    this.dock.append(this.episodeActions);
    this.dock.addEventListener('pointerdown', event => event.stopPropagation());
    (document.getElementById('ui-root') || document.body).append(this.dock);
    this.observer = new MutationObserver(() => { this.dirty = true; });
    this.observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'class', 'style'] });
    window.addEventListener('resize', () => this.resize());
    window.visualViewport?.addEventListener('resize', () => this.resize());
    window.visualViewport?.addEventListener('scroll', () => this.resize(),{passive:true});
  }

  update(active: boolean, episodeEnabled = false): void {
    this.active = active;
    this.episodeEnabled = episodeEnabled;
    this.dock.hidden = !active;
    document.body.classList.toggle('lt26-hud-managed', active);
    const now = performance.now();
    if (!this.dirty && now - this.lastLayout < 250) return;
    if (now - this.lastLayout < 90) return;
    this.lastLayout = now;
    this.dirty = false;
    this.adoptPanels();
    this.syncCompactObjective();
    const objective = document.getElementById('lt20-objective');
    const print = document.getElementById('lt23-print-hud');
    const hasPrintNavigation = !!print && !print.hidden && getComputedStyle(print).display !== 'none';
    this.episodeActions.hidden = !active || !this.episodeEnabled || hasPrintNavigation || !!objective && !objective.hidden && getComputedStyle(objective).display !== 'none';
    if (active) {
      this.layout();
      const target = this.prompt && this.prompt.style.display !== 'none' ? this.prompt.querySelector('#lt-interact-label')?.textContent ?? '' : '';
      if (target && target !== this.lastTarget) this.dock.scrollTop = 0;
      this.lastTarget = target;
    }
  }

  private syncCompactObjective(){
    const selector=CONTEXT_PANELS.split(',').map(id=>id+':not([hidden])').join(',');
    const panel=this.dock.querySelector<HTMLElement>(selector);
    const objective=panel?.querySelector('strong,[data-hud-copy]')?.textContent?.trim();
    this.compact.hidden=!objective;
    this.objectiveLabel.hidden=!this.showObjective;
    if(objective&&this.objectiveLabel.textContent!==objective){
      this.objectiveLabel.textContent=objective;this.objectiveLabel.title=objective;
    }
    this.toggle.setAttribute('aria-expanded',String(this.showObjective));
    const label=displayText(this.showObjective?'Sembunyikan tujuan':'Tampilkan tujuan');
    if(this.toggle.getAttribute('aria-label')!==label)this.toggle.setAttribute('aria-label',label);
    const text=this.showObjective?'−':displayText('Tujuan');
    if(this.toggle.textContent!==text)this.toggle.textContent=text;
    document.body.classList.toggle('lt83-mobile-objective-active',this.active&&!!objective&&matchMedia('(pointer:coarse),(max-width:640px)').matches);
  }

  private resize(): void {
    this.dirty = true;
    if (this.active) requestAnimationFrame(() => { this.adoptPanels(); this.layout(); });
  }

  private adoptPanels(): void {
    const hud = document.querySelector<HTMLElement>('.lt-hud');
    const newPrompt = hud?.querySelector<HTMLElement>('#lt-interact-prompt');
    if (hud !== this.currentHud) {
      if (newPrompt && this.prompt !== newPrompt) this.prompt?.remove();
      this.currentHud = hud;
      hud?.querySelector('.lt-cctv-pill-row')?.classList.add('interactive-ui');
    }
    if (newPrompt) this.prompt = newPrompt;
    if (!hud) this.prompt?.remove();
    const interaction = this.prompt?.querySelector<HTMLButtonElement>('#lt-interact-btn');
    if (interaction && interaction.title !== interaction.textContent) interaction.title = interaction.textContent ?? 'Interaksi [E]';
    for (const panel of document.querySelectorAll<HTMLElement>(DOCK_PANELS)) {
      if (panel.classList.contains('lt-toast-banner') && !this.active) {
        document.querySelector('.lt-notif-layer')?.append(panel);
        panel.classList.remove('lt26-docked');
        continue;
      }
      if (panel.parentElement !== this.dock) this.dock.append(panel);
      panel.classList.add('lt26-docked');
      if (panel.matches(CONTEXT_PANELS)) this.prepareContext(panel);
    }
  }

  private prepareContext(panel: HTMLElement): void {
    let copies = [...panel.querySelectorAll<HTMLElement>('p,[data-hud-copy],#lt23-print-hud>span')];
    if (!copies.length) {
      const text = [...panel.childNodes].filter(node => node.nodeType === Node.TEXT_NODE && node.textContent?.trim());
      if (text.length) {
        const copy = document.createElement('span'); copy.dataset.hudCopy = '';
        text[0].before(copy);
        for (const node of text) copy.append(node);
        copies = [copy];
      }
    }
    const long = copies.some(copy => (copy.textContent?.trim().length ?? 0) > 85);
    let button = panel.querySelector<HTMLButtonElement>('[data-hud-expand]');
    if (long && !button) {
      button = document.createElement('button'); button.type = 'button'; button.dataset.hudExpand = '';
      button.addEventListener('click', () => {
        const open = !this.expanded.get(panel);
        this.expanded.set(panel, open);
        panel.classList.toggle('lt26-expanded', open);
        button!.textContent = open ? 'Ringkas petunjuk' : 'Petunjuk lengkap';
        button!.setAttribute('aria-expanded', String(open));
        this.dirty = true;
      });
      panel.append(button);
    }
    if (button) {
      button.hidden = !long;
      const open = this.expanded.get(panel) ?? false;
      panel.classList.toggle('lt26-expanded', open);
      button.textContent = open ? 'Ringkas petunjuk' : 'Petunjuk lengkap';
      button.setAttribute('aria-expanded', String(open));
    }
    copies.forEach(copy => copy.classList.add('lt26-hud-copy'));
    for (const child of panel.children) {
      child.classList.toggle('lt26-context-info', child.tagName !== 'BUTTON' && !child.querySelector('button'));
    }
    // Ringkas keeps each chapter's real actions, including Bagasi notes and carrying controls.
    panel.classList.toggle('lt26-no-actions', !panel.querySelector('button:not([data-hud-expand]):not([hidden])'));
  }

  private rect(selector: string): DOMRect | null {
    const node = document.querySelector<HTMLElement>(selector);
    if (!node || node.hidden || getComputedStyle(node).display === 'none' || getComputedStyle(node).visibility === 'hidden') return null;
    const rect = node.getBoundingClientRect();
    return rect.width && rect.height ? rect : null;
  }

  private layout(): void {
    const width = window.innerWidth, height = window.visualViewport?.height ?? window.innerHeight;
    const landscape = width > height && height <= 540;
    const compact = document.body.classList.contains('is-focus-mode');
    const gap = 8;
    const viewportTop=Math.max(0,window.visualViewport?.offsetTop??0),viewportBottom=viewportTop+height;
    let left = gap, right = width - gap, bottom = viewportBottom - gap, top = viewportTop + gap;
    if (landscape) {
      for (const selector of ['.lt-hud-left', '#lt-joystick-zone', '.lt-mobile-actions', '#lt-stealth21']) {
        const rect = this.rect(selector);
        if (!rect) continue;
        if (rect.x + rect.width / 2 < width / 2) left = Math.max(left, rect.right + gap);
        else right = Math.min(right, rect.left - gap);
      }
      top = viewportTop+Math.max(50, height - Math.min(height * .65, height - 60));
    } else {
      const controls = this.rect('#lt-touch-controls');
      if (controls) bottom = Math.min(bottom, controls.top - gap);
      const header = this.rect('.lt-hud-top');
      if (header) top = Math.max(top, header.bottom + gap);
      const stealth = compact && this.rect('#lt-stealth21');
      if (stealth && stealth.bottom < bottom) top = Math.max(top, stealth.bottom + gap);
      const maxWidth = Math.min(560, width - gap * 2);
      left = (width - maxWidth) / 2;
      right = left + maxWidth;
      top = Math.max(top, bottom - height * .5);
    }
    this.dock.style.left = `${Math.round(left)}px`;
    // Anchor the compact actions directly above the controls, leaving no empty HUD sheet.
    this.dock.style.top = compact ? 'auto' : `${Math.round(top)}px`;
    this.dock.style.bottom = compact ? `${Math.max(0, Math.round(window.innerHeight - bottom))}px` : 'auto';
    this.dock.style.width = `${Math.max(120, Math.round(right - left))}px`;
    this.dock.style.maxHeight = `${Math.max(0,Math.round(bottom-top))}px`;
    // Leave the encounter sightline open while reserving room for the door action above touch controls.
    const parkingTop = Math.max(viewportTop + gap, Math.min(viewportTop + height * .62, bottom - 112));
    this.dock.style.setProperty('--lt26-parking-top', `${Math.round(parkingTop)}px`);
    this.dock.style.setProperty('--lt26-parking-height', `${Math.max(0, Math.round(bottom - parkingTop))}px`);
    const notice = this.dock.querySelector<HTMLElement>('.lt-toast-banner.is-visible');
    notice?.classList.toggle('lt83-scroll-text',notice.scrollHeight>notice.clientHeight+2);
    // Let a finger scroll an unusually tall message. Short notices let swipes reach the game.
    this.dock.classList.toggle('lt26-scroll-notice', !!notice && notice.offsetHeight > this.dock.clientHeight);
  }

  private installStyles(): void {
    if (document.getElementById('lt26-hud-layout-style')) return;
    const style = document.createElement('style'); style.id = 'lt26-hud-layout-style';
    style.textContent = `
      #lt26-hud-dock{position:fixed;z-index:45;display:flex;flex-direction:column;gap:6px;overflow:auto;overscroll-behavior:contain;scrollbar-gutter:stable;pointer-events:none!important;box-sizing:border-box;font:11px/1.45 monospace;touch-action:pan-y;isolation:isolate}
      #lt26-hud-dock[hidden]{display:none!important}
      #lt26-hud-dock:has(>#lt-interact-prompt.is-parking-door){top:var(--lt26-parking-top,62vh)!important;bottom:auto!important;max-height:var(--lt26-parking-height,30vh)!important}
      #lt26-hud-dock>.lt26-docked{position:relative!important;inset:auto!important;transform:none!important;width:100%!important;min-width:0!important;max-width:none!important;margin:0!important;box-sizing:border-box;flex:none;pointer-events:auto}
      #lt26-hud-dock>.lt26-docked[hidden]{display:none!important}
      #lt26-hud-dock .lt26-episode-actions{pointer-events:none}
      #lt26-hud-dock button{pointer-events:auto;touch-action:manipulation}
      body.is-focus-mode #lt26-hud-dock{gap:5px;scrollbar-gutter:auto}
      body.is-focus-mode #lt26-hud-dock :is(#lt-ghost-guide,#lt25-door-guide){display:none!important}
      @media(pointer:coarse){
        body.is-focus-mode #lt26-hud-dock #lt-ghost-guide:not([hidden]){display:flex!important;width:max-content!important;align-self:flex-end;background:transparent;border:0;box-shadow:none;padding:0}
        body.is-focus-mode #lt-ghost-guide :is(p,span,[data-dismiss-ghost]){display:none}
      }
      body.lt-framing-apparition #lt26-hud-dock>:not(#lt-audio-caption):not(.lt-toast-banner){visibility:hidden;pointer-events:none!important}
      body.is-focus-mode #lt26-hud-dock>.lt26-docked{pointer-events:none!important}
      body.is-focus-mode #lt26-hud-dock :is(${CONTEXT_PANELS}){background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important;pointer-events:none!important}
      body.is-focus-mode #lt26-hud-dock :is(${CONTEXT_PANELS}).lt26-no-actions{display:none!important}
      body.is-focus-mode #lt26-hud-dock :is(${CONTEXT_PANELS}) :is(strong,small,p,.lt26-context-info,[data-hud-copy],.lt26-hud-copy,.lt20-kicker,.lt20-progress,.lt20-key,[data-hud-expand]){display:none!important}
      body.is-focus-mode #lt26-hud-dock :is(${CONTEXT_PANELS}) button{background:rgba(25,55,39,.86)!important;color:#edf0d8!important;box-shadow:0 1px 4px #0006}
      body.is-focus-mode #lt26-hud-dock #lt-interact-prompt[style*="display: flex"]{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr);gap:4px;padding:5px 7px}
      body.is-focus-mode #lt26-hud-dock #lt-interact-label{grid-column:1/-1;font-size:11px;line-height:1.3}
      body.is-focus-mode #lt26-hud-dock #lt-interact-prompt #lt-interact-btn{font-size:0!important;min-height:32px;padding:5px}
      body.is-focus-mode #lt26-hud-dock #lt-interact-prompt #lt-interact-btn:after{content:'Interaksi [E]';font:700 10px/1.3 monospace}
      @media(pointer:coarse){body.is-focus-mode #lt26-hud-dock #lt-interact-prompt #lt-interact-btn:after{content:'Interaksi'}}
      @media(pointer:coarse){body.is-focus-mode #lt26-hud-dock #lt-interact-prompt.has-short-action{display:none!important}}
      body.is-focus-mode #lt26-hud-dock #lt25-target-picker{font-size:9px!important;min-height:32px;padding:5px}
      body.is-focus-mode #lt26-hud-dock #lt-interact-prompt:not(:has(#lt25-target-picker:not([hidden]))) #lt-interact-btn{grid-column:1/-1}
      body.is-focus-mode.lt-comfort-large-text #lt26-hud-dock #lt-interact-label{font-size:13px}
      body.is-focus-mode.lt-comfort-large-text #lt26-hud-dock #lt-interact-btn:after{font-size:12px}
      body.is-focus-mode.lt-comfort-large-text #lt26-hud-dock #lt25-target-picker{font-size:11px!important}
      body.is-focus-mode #lt26-hud-dock #lt-interact-prompt{background:rgba(12,32,27,.48)!important;border-color:rgba(165,185,141,.45)!important}
      body.is-focus-mode #lt26-hud-dock button{pointer-events:auto!important}
      body.is-panel-transparent #lt26-hud-dock>.lt26-docked:not(.lt-toast-banner){background:rgba(12,32,27,.14)!important;border-color:rgba(164,189,148,.25)!important;box-shadow:none!important;pointer-events:none}
      body.is-panel-transparent #lt26-hud-dock :is(.lt26-hud-copy,p,strong,small,#lt-interact-label){color:rgba(225,231,204,.7)!important;text-shadow:0 1px 3px #000,0 0 1px #000}
      body.is-panel-transparent #lt26-hud-dock button{background:rgba(25,55,39,.86)!important;color:#edf0d8!important;border-color:#91a77a!important;pointer-events:auto}
      body.is-panel-transparent #lt26-hud-dock #lt-interact-prompt{background:rgba(12,32,27,.38)!important}
      body.is-panel-transparent #lt26-hud-dock #lt-interact-label{color:#e1e7cc!important}
      #lt26-hud-dock #lt-interact-prompt{order:0;padding:7px 9px;align-items:stretch;max-height:none;gap:5px}
      #lt26-hud-dock #lt-interact-prompt.is-parking-door{order:-2}
      #lt26-hud-dock #lt-interact-label{font:700 12px/1.4 monospace;white-space:normal;overflow-wrap:anywhere;text-align:left}
      #lt26-hud-dock #lt-interact-btn{font:700 11px/1.4 monospace;white-space:normal;min-height:34px;padding:6px 9px}
      #lt26-hud-dock #lt-audio-caption{order:1;font-size:11px;padding:6px 9px}
      #lt26-hud-dock .lt-toast-banner{order:-1;opacity:1;padding:5px 9px;font-weight:600;pointer-events:none}
      #lt26-hud-dock.lt26-scroll-notice>.lt-toast-banner.is-visible{pointer-events:auto!important;touch-action:pan-y}
      #lt26-hud-dock .lt-toast-banner:not(.is-visible){display:none!important}
      #lt26-hud-dock .lt26-episode-actions{order:2;display:flex;flex-wrap:wrap;gap:6px}
      #lt26-hud-dock .lt26-episode-actions[hidden]{display:none}
      #lt26-hud-dock .lt26-episode-actions button{min-height:34px;padding:6px 10px;background:#244735;border:1px solid #a1b48c;border-radius:4px;color:#e2e7c9;font:11px monospace;cursor:pointer}
      #lt26-hud-dock #lt-ghost-guide{order:2;display:flex;flex-wrap:wrap;gap:5px;padding:6px 8px;font-size:10px}
      #lt26-hud-dock #lt-ghost-guide p{flex:1;min-width:120px;margin:0;font-size:10px;line-height:1.4}
      #lt26-hud-dock #lt-ghost-guide button{min-height:30px;font-size:10px}
      #lt26-hud-dock #lt25-door-guide{order:3;text-align:left}
      #lt26-hud-dock :is(${CONTEXT_PANELS}){order:4;padding:8px 10px;font-size:10px;white-space:normal!important}
      #lt26-hud-dock :is(${CONTEXT_PANELS}) strong{font-size:11px;line-height:1.4;white-space:normal!important}
      #lt26-hud-dock :is(${CONTEXT_PANELS}) .lt26-hud-copy{display:-webkit-box!important;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;white-space:normal!important;max-height:none!important;line-height:1.5;font-size:10px;margin:4px 0}
      #lt26-hud-dock :is(${CONTEXT_PANELS}).lt26-expanded .lt26-hud-copy{display:block!important;overflow:visible;-webkit-line-clamp:unset}
      #lt26-hud-dock :is(${CONTEXT_PANELS}) :is(.lt20-kicker,.lt20-progress,.lt20-key){display:none}
      #lt26-hud-dock :is(${CONTEXT_PANELS}) button{font-size:10px;min-height:30px;padding:5px 8px;white-space:normal;flex:none}
      #lt26-hud-dock [data-hud-expand]{margin-top:5px}
      body.lt-comfort-large-text #lt26-hud-dock #lt-interact-label{font-size:14px}
      body.lt-comfort-large-text #lt26-hud-dock :is(.lt26-hud-copy,p,button,#lt-interact-btn){font-size:12px!important}
      body.lt-comfort-large-touch #lt26-hud-dock button{min-height:42px!important}
      body.lt26-hud-managed .lt-hud-left{gap:3px}
      @media(max-width:640px){body.lt26-hud-managed .lt-hud-left{gap:3px}body.lt26-hud-managed .lt-cctv-pill-row{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;pointer-events:auto;touch-action:pan-x}body.lt26-hud-managed .lt-cctv-pill-row>*{flex:none}body.lt26-hud-managed .lt-led-board{padding:3px 6px;gap:5px}body.lt26-hud-managed .lt-led-floor{font-size:16px}body.lt26-hud-managed .lt-led-time{font-size:9px}body.lt26-hud-managed .lt-bars-box{padding:4px 6px;gap:3px}body.lt26-hud-managed .lt-bar-label{font-size:9px}body.lt26-hud-managed .lt-bar-track{height:5px}body.lt26-hud-managed .lt-sensor-box{padding:3px 6px}}
      @media(max-height:540px) and (orientation:landscape){body.lt26-hud-managed .lt-hud-left{width:min(220px,28vw)!important}body.lt26-hud-managed #lt-stealth21{width:min(162px,24vw)}#lt26-hud-dock{gap:4px}#lt26-hud-dock #lt-interact-prompt{padding:5px 7px}#lt26-hud-dock :is(${CONTEXT_PANELS}){padding:5px 7px}}
    `;
    document.head.append(style);
  }
}
