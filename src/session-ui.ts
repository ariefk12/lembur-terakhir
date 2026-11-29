import {languagePicker,displayLocale} from './language';
import { activeMissionCard, missionJournal, type StoryProgress } from './story-missions';
import type { ShiftMessage } from './shift-messages';
import { checkpointSummary } from './checkpoint-summary';
import type { RunCheckpoint } from './checkpoint';

/** UI timers use a pause-aware monotonic clock rather than wall-clock deadlines. */
export class SessionClock {
  private pausedAt: number | null = null;
  private pausedTotal = 0;
  private nextId = 1;
  private timers = new Map<number, { callback: () => void; due: number; interval: number | null; native: number | null }>();

  now(): number { return (this.pausedAt ?? performance.now()) - this.pausedTotal; }
  setPaused(paused: boolean): void {
    if (paused === (this.pausedAt !== null)) return;
    if (paused) {
      this.pausedAt = performance.now();
      this.timers.forEach((timer) => { if (timer.native !== null) window.clearTimeout(timer.native); timer.native = null; });
    } else {
      this.pausedTotal += performance.now() - this.pausedAt!;
      this.pausedAt = null;
      this.timers.forEach((_timer, id) => this.schedule(id));
    }
  }
  private schedule(id: number): void {
    const timer = this.timers.get(id);
    if (!timer || this.pausedAt !== null) return;
    timer.native = window.setTimeout(() => {
      if (this.pausedAt !== null || !this.timers.has(id)) return;
      if (timer.interval === null) this.timers.delete(id);
      else timer.due = this.now() + timer.interval;
      timer.callback();
      if (timer.interval !== null && this.timers.has(id)) this.schedule(id);
    }, Math.max(0, timer.due - this.now()));
  }
  setTimeout(callback: () => void, delay = 0): number {
    const id = this.nextId++;
    this.timers.set(id, { callback, due: this.now() + Math.max(0, delay), interval: null, native: null });
    this.schedule(id); return id;
  }
  clearTimeout(id: number): void {
    const timer = this.timers.get(id);
    if (timer?.native !== null && timer?.native !== undefined) window.clearTimeout(timer.native);
    this.timers.delete(id);
  }
  setInterval(callback: () => void, delay: number): number {
    const id = this.nextId++;
    this.timers.set(id, { callback, due: this.now() + Math.max(1, delay), interval: Math.max(1, delay), native: null });
    this.schedule(id); return id;
  }
  clearInterval(id: number): void { this.clearTimeout(id); }
}

interface SessionUICallbacks {
  onMission():void;
  journey?(): HTMLDetailsElement | undefined;
  missions?(): StoryProgress | undefined;
  onPause(): void;
  onResume(): void;
  onSaveMenu(): void;
  onContinue(): void;
  onDiscard(checkpoint:RunCheckpoint): void;
  onSlots?(): void;
  onAlbum?(): void;
  messages?(): ShiftMessage[];
  pin?():ShiftMessage|null;
  setPin?(message:ShiftMessage|null):void;
  openEvidence?(id: string): void;
  onEndDemo?(): void;
}

export class SessionUI {
  private pauseButton: HTMLButtonElement;
  private overlay: HTMLElement | null = null;
  private previousFocus: HTMLElement | null = null;
  private paused = false;
  private visible = false;
  private lastLayoutAt = -Infinity;
  private lastLayoutMode = '';

  constructor(private callbacks: SessionUICallbacks) {
    const style = document.createElement('style');
    style.textContent = `
      .lt-session-pause{position:fixed;left:calc(50% - 22px);top:max(5px,env(safe-area-inset-top));z-index:36;flex-shrink:0;width:44px;min-width:44px;min-height:38px;padding:7px 0;border:1px solid #82947c;border-radius:5px;background:#172b25e8;color:#dce4c8;font:700 17px monospace;pointer-events:auto;cursor:pointer}#lt-focus-ui.lt-session-tools{top:calc(env(safe-area-inset-top,0px) + 5px)}#lt-focus-ui.lt-session-compact:not(.is-focused) #lt-focus-toggle{min-width:44px;padding:7px 4px;gap:0}#lt-focus-ui.lt-session-compact:not(.is-focused) #lt-focus-toggle>span:first-child{display:none}body.lt-hud-below-tools .lt-hud-top{margin-top:42px}@media(max-height:500px) and (orientation:landscape){body.lt-hud-below-tools .lt-hud-top{margin-top:38px}}
      .lt-session-overlay{position:absolute;inset:0;z-index:2000;display:grid;place-items:center;padding:20px;background:#07120fe8;color:#dce4c8;pointer-events:auto;backdrop-filter:blur(6px);font-family:monospace}.lt-session-card{width:min(450px,100%);max-height:calc(100dvh - 40px);overflow:auto;padding:27px;border:1px solid #7f9678;border-radius:8px;background:#162b23;box-shadow:0 20px 100px #0009}.lt-session-card h2{font-size:25px;margin:0 0 15px}.lt-session-card p{font-size:11px;line-height:1.9;color:#acbda6}.lt-session-card button,.lt-session-home button{min-height:43px;padding:10px 15px;border:1px solid #a5b58b;border-radius:5px;background:#bcc89e;color:#21362a;font:700 12px monospace;cursor:pointer}.lt-session-card button{display:block;width:100%;margin-top:12px}.lt-session-card button+button{background:#263f31;color:#c5d2b8}.lt-session-card [role=status]{min-height:22px;color:#d1bc8e}.lt-session-home{display:flex;align-items:center;gap:15px;margin:0 0 12px;padding:12px;border:1px solid #829778;border-radius:6px;background:#263c2b}.lt-session-home div{flex:1;min-width:0}.lt-session-home p{font:10px/1.7 monospace;color:#c4d2ba;margin:8px 0}.lt-session-home strong{display:block;font-size:12px;color:#dde1be}.lt-session-home small{display:block;margin-top:5px;font-size:9px;line-height:1.6;color:#afbea3}.lt-session-home .lt-session-discard{min-width:30px;min-height:32px;padding:6px;background:transparent;color:#aeb99f;border-color:#687c62;font-size:15px}.lt-session-overlay button:focus-visible,.lt-session-pause:focus-visible,.lt-session-home button:focus-visible{outline:2px solid #e4d2a2;outline-offset:4px}body.is-session-paused .lt-hud,body.is-session-paused .lt-notif-layer{visibility:hidden!important;pointer-events:none!important}
      body.is-session-paused:has(#lt21-investigation-album,#lt-room-map-modal) .lt-session-overlay{display:none}#lt-shift-messages{padding:.75rem 0;font:13px/1.55 monospace}#lt-shift-messages article{border-bottom:1px solid #617965;padding:.65rem 0;overflow-wrap:anywhere}#lt-shift-messages p{white-space:pre-line;font-size:inherit;color:#dce4c8}
      #lt-journey-journal{margin:.7rem 0;border:1px solid #6b886f;border-radius:5px;padding:0 .7rem;overflow-wrap:anywhere;color:#e6ebd5}
      #lt-journey-journal summary{min-height:44px;box-sizing:border-box;padding:12px 0;cursor:pointer;font-weight:bold}
      #lt-journey-journal ul{padding-left:1.25rem}#lt-journey-journal [aria-current]{color:#f7dd95}
      #lt-journey-journal select{display:block;width:100%;min-width:0;min-height:44px;font:inherit;font-size:16px;background:#183f32;color:#fff2ce}
      #lt-journey-journal button{min-height:44px;white-space:normal}#lt-journey-journal details{border-top:1px solid #4b6658}
      @media(max-width:640px){.lt-session-home{gap:9px;padding:10px;flex-wrap:wrap}.lt-session-home>div{flex-basis:100%}.lt-session-home button{font-size:10px;padding:9px 11px}.lt-session-card{padding:23px}}
    `;
    document.head.appendChild(style);
    this.pauseButton = document.createElement('button');
    this.pauseButton.type = 'button'; this.pauseButton.id = 'lt-session-pause';
    this.pauseButton.className = 'lt-session-pause interactive-ui'; this.pauseButton.textContent = 'Ⅱ';
    this.pauseButton.title = 'Jeda permainan [P]';
    this.pauseButton.setAttribute('aria-label', 'Jeda permainan, pintasan P');
    this.pauseButton.hidden = true;
    (document.getElementById('ui-root') || document.body).appendChild(this.pauseButton);
    this.pauseButton.addEventListener('click', () => callbacks.onPause());
    window.addEventListener('keydown', (event) => {
      const target = event.target as Element | null;
      const typing = target?.closest?.('input,textarea,select,[contenteditable="true"]');
      if (this.paused && !this.overlay?.getClientRects().length) return;
      if (this.paused) {
        if (event.key === 'Tab') { this.trapFocus(event); return; }
        event.stopImmediatePropagation();
        if (typing) return;
        if (event.code === 'KeyP' && !event.repeat && !typing) { event.preventDefault(); callbacks.onResume(); }
        else if ((event.key === 'Enter' || event.key === ' ')
          && target?.closest?.('#lt-session-modal button,#lt-session-modal summary')) { if (event.repeat) event.preventDefault(); }
        else if (event.key !== 'F5' && !(event.metaKey || event.ctrlKey)) event.preventDefault();
        return;
      }
      if (!this.visible || typing || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const dialog = document.querySelector('[role="dialog"],.lt-laptop-overlay,.lt-boss-overlay,.lt-dossier-overlay');
      const hiding = document.getElementById('lt-nightwatch-hiding');
      if (event.code === 'KeyP' || (event.key === 'Escape' && !dialog && (!hiding || hiding.hidden))) {
        event.preventDefault(); event.stopImmediatePropagation(); callbacks.onPause();
      }
    }, true);
  }

  update(visible: boolean): void {
    if (visible !== this.visible) this.lastLayoutAt = -Infinity;
    this.visible = visible; this.pauseButton.hidden = !visible || this.paused;
    if (!visible || this.paused) {
      document.body.classList.remove('lt-hud-below-tools');
      return;
    }
    const hudTopCheck = document.querySelector('.lt-hud-top') as HTMLElement | null;
    const hudTopShown = Boolean(hudTopCheck && hudTopCheck.offsetWidth && getComputedStyle(hudTopCheck).visibility !== 'hidden');
    const layoutMode = `${document.body.classList.contains('is-focus-mode')}|${document.body.classList.contains('is-panel-transparent')}|${document.body.classList.contains('is-security-console')}|${document.body.classList.contains('is-finale')}|${hudTopShown}|${window.innerWidth}|${window.innerHeight}|${Boolean(document.querySelector('[role="dialog"]'))}`;
    if (layoutMode !== this.lastLayoutMode) { this.lastLayoutMode = layoutMode; this.lastLayoutAt = -Infinity; }
    const now = performance.now();
    if (now - this.lastLayoutAt < 200) return;
    this.lastLayoutAt = now;
    // Run after the frame updates Focus visibility and vitals, before paint.
    // This also prevents a stale position during normal ↔ Focus transitions.
    queueMicrotask(() => {
    if (!this.visible || this.paused) {
      document.body.classList.remove('lt-hud-below-tools');
      return;
    }
    const focus = document.getElementById('lt-focus-ui');
    const modal = document.querySelector('[role="dialog"],.lt-laptop-overlay,.lt-boss-overlay,.lt-dossier-overlay');
    if (focus && !focus.hidden && !modal && !document.body.classList.contains('is-security-console')) {
      if (this.pauseButton.parentElement !== focus) focus.appendChild(this.pauseButton);
      this.pauseButton.style.position = 'static';
      focus.classList.add('lt-session-tools');
      focus.classList.remove('lt-session-compact');
      const pillRow = document.querySelector('.lt-cctv-pill-row') as HTMLElement | null;
      const hudLeft = document.querySelector('.lt-hud-left') as HTMLElement | null;
      const toolbar = document.querySelector('.lt-hud-toolbar') as HTMLElement | null;
      const hudRight = document.querySelector('.lt-hud-right') as HTMLElement | null;
      const hudTop = document.querySelector('.lt-hud-top') as HTMLElement | null;
      const isVisibleEl = (el: HTMLElement | null): el is HTMLElement =>
        Boolean(el && el.offsetWidth && getComputedStyle(el).visibility !== 'hidden');
      const leftCandidates = [pillRow, hudLeft].filter(isVisibleEl).map((el) => el.getBoundingClientRect().right);
      const rightCandidates = [toolbar, hudRight].filter(isVisibleEl).map((el) => el.getBoundingClientRect().left);
      const left = leftCandidates.length ? Math.max(...leftCandidates) + 6 : 8;
      const right = rightCandidates.length ? Math.min(...rightCandidates) - 6 : window.innerWidth - 8;
      const fullWidth = focus.getBoundingClientRect().width;
      const gap = right - left;
      if (fullWidth > gap) focus.classList.add('lt-session-compact');
      const compactWidth = focus.getBoundingClientRect().width;
      if (isVisibleEl(hudTop) && gap < compactWidth + 12) {
        if (fullWidth <= window.innerWidth - 16) focus.classList.remove('lt-session-compact');
        document.body.classList.add('lt-hud-below-tools');
        focus.style.left = '50%';
      } else {
        document.body.classList.remove('lt-hud-below-tools');
        const centre = Math.max(left + compactWidth / 2, Math.min(window.innerWidth / 2, right - compactWidth / 2));
        focus.style.left = `${centre}px`;
      }
    } else {
      document.body.classList.remove('lt-hud-below-tools');
      const root = document.getElementById('ui-root') || document.body;
      if (this.pauseButton.parentElement !== root) root.appendChild(this.pauseButton);
      this.pauseButton.style.position = 'fixed';
      this.pauseButton.style.left = `${(window.innerWidth - 44) / 2}px`;
      if (focus) focus.style.left = '50%';
    }
    });
  }
  showPause(reason: string, saved: boolean, checkpoint?:RunCheckpoint|null,evidence:string[]=[]): void {
    const saveStatus = saved ? '✓ Checkpoint tersimpan di perangkat ini.' : 'Penyimpanan tidak tersedia. Kamu masih bisa melanjutkan shift ini.';
    if (this.overlay) {
      this.overlay.querySelector('#lt-session-reason')!.textContent = reason;
      this.overlay.querySelector('#lt-session-save-status')!.textContent = saveStatus;
      return;
    }
    this.paused = true; this.pauseButton.hidden = true;
    this.previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overlay = document.createElement('div'); overlay.className = 'lt-session-overlay interactive-ui'; overlay.id = 'lt-session-modal';
    overlay.innerHTML = `<section class="lt-session-card" role="dialog" aria-modal="true" aria-labelledby="lt-session-title"><h2 id="lt-session-title">Shift dijeda</h2><p id="lt-session-reason"></p><p>Waktu, kebutuhan tubuh, patroli, dan hitungan mini-game berhenti. Kembali ke tab ini tidak melanjutkan permainan otomatis.</p><p id="lt-session-save-status" role="status"></p><button type="button" id="lt-session-resume">Lanjutkan <small>[P]</small></button><button type="button" id="lt-session-menu">Simpan &amp; kembali ke menu</button><p>Checkpoint menyimpan progres misi dan posisi. Saat memuat ulang, percakapan ditutup, pola panel diputar ulang, dan mini-game yang belum selesai dimulai lagi. Foto disimpan terpisah dalam Album pada perangkat ini.</p></section>`;
    if(saved)overlay.querySelector('#lt-session-title')?.after(languagePicker());
    if(checkpoint){
      const recap=document.createElement('details'),label=document.createElement('summary');
      label.textContent='Ringkasan perjalanan';
      recap.open=reason.startsWith('Checkpoint dimuat.');
      recap.append(label,this.recap(checkpoint,evidence));
      overlay.querySelector('#lt-session-reason')?.after(recap);
    }
    const mission = this.callbacks.missions?.();
    if (mission) {
      const active=activeMissionCard(mission,()=>{this.callbacks.onResume();this.callbacks.onMission();});
      overlay.querySelector('#lt-session-title')!.after(active,missionJournal(mission));
    }
    const journey = this.callbacks.journey?.();
    if (journey) overlay.querySelector('#lt-session-title')!.after(journey);
    overlay.querySelector('#lt-session-reason')!.textContent = reason;
    overlay.querySelector('#lt-session-save-status')!.textContent = saveStatus;
    overlay.querySelector('#lt-session-resume')!.addEventListener('click', () => this.callbacks.onResume());
    overlay.querySelector('#lt-session-menu')!.addEventListener('click', () => this.callbacks.onSaveMenu());
    if (this.callbacks.messages) {
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.textContent = 'Pesan terakhir';
      toggle.id='lt83-message-history';
      toggle.setAttribute('aria-expanded', 'false');
      const history = document.createElement('section');
      history.hidden = true;
      history.id = 'lt-shift-messages';
      history.setAttribute('aria-label', 'Pesan pada shift ini');
      toggle.setAttribute('aria-controls', history.id);
      toggle.addEventListener('click', () => {
        history.hidden = !history.hidden;
        toggle.setAttribute('aria-expanded', String(!history.hidden));
        if (history.hidden) return;
        history.replaceChildren();
        const messages = this.callbacks.messages!().slice().reverse();
        const pinned=this.callbacks.pin?.();
        if(pinned&&!messages.some(m=>m.text===pinned.text&&m.source===pinned.source))messages.unshift(pinned);
        if (!messages.length) history.textContent = 'Belum ada percakapan atau pesan WA pada shift ini.';
        for (const message of messages) {
          const item = document.createElement('article');
          const source = document.createElement('strong');
          source.textContent = message.source;
          const copy = document.createElement('p');
          copy.textContent = message.text;
          item.append(source, copy);
          if (message.evidenceId) {
            const open = document.createElement('button');
            open.type = 'button'; open.textContent = 'Buka bukti di Papan Investigasi';
            open.addEventListener('click', () => this.callbacks.openEvidence?.(message.evidenceId!));
            item.append(open);
          }
          const pin=document.createElement('button');pin.type='button';
          const selected=pinned?.source===message.source&&pinned.text===message.text;
          pin.textContent=selected?'Lepas sematan':'Sematkan ke Tas';pin.dataset.shiftPin='';
          pin.setAttribute('aria-pressed',String(selected));
          pin.onclick=()=>{
            const remove=pin.getAttribute('aria-pressed')==='true';
            this.callbacks.setPin?.(remove?null:message);
            for(const other of history.querySelectorAll<HTMLButtonElement>('[data-shift-pin]')){
              const active=other===pin&&!remove;other.setAttribute('aria-pressed',String(active));other.textContent=active?'Lepas sematan':'Sematkan ke Tas';
            }
          };
          item.append(pin);history.append(item);
        }
        history.scrollTop = 0;
      });
      overlay.querySelector('#lt-session-resume')!.after(toggle, history);
    }
    for (const [label, action] of [['Slot Simpanan', this.callbacks.onSlots], ['Album Investigasi', this.callbacks.onAlbum]] as const) {
      if (!action) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.slotsManage = '1';
      button.textContent = label;
      button.addEventListener('click', action);
      overlay.querySelector('.lt-session-card')!.append(button);
    }
    if (this.callbacks.onEndDemo) {
      const finish = document.createElement('button');
      finish.type = 'button'; finish.id = 'lt-demo-finish';
      finish.textContent = 'Akhiri demo & beri feedback';
      finish.addEventListener('click', () => this.callbacks.onEndDemo?.());
      overlay.querySelector('#lt-session-menu')!.after(finish);
    }
    overlay.addEventListener('pointerdown', (event) => event.stopPropagation());
    this.overlay = overlay; document.body.classList.add('is-session-paused');
    (document.getElementById('ui-root') || document.body).appendChild(overlay);
    (overlay.querySelector('#lt-session-resume') as HTMLElement).focus({ preventScroll: true });
  }
  closePause(): void {
    this.overlay?.remove(); this.overlay = null; this.paused = false;
    document.body.classList.remove('is-session-paused'); this.pauseButton.hidden = !this.visible;
    if (this.previousFocus?.isConnected) this.previousFocus.focus({ preventScroll: true });
    this.previousFocus = null;
  }
  private recap(checkpoint:RunCheckpoint,evidence:string[]):HTMLElement{
    const summary=checkpointSummary(checkpoint),recap=document.createElement('dl');
    recap.className='lt83-recap';recap.dataset.resumeRecap='';
    for(const [key,label,value] of [
      ['last','Terakhir terjadi',summary.lastChange],
      ['evidence','Bukti terakhir',evidence.length?evidence.join(' · '):summary.evidence],
      ['next','Tujuan berikutnya',summary.nextAction],
    ]){
      const term=document.createElement('dt'),detail=document.createElement('dd');
      term.textContent=label;detail.dataset['resume'+key[0].toUpperCase()+key.slice(1)]=key;detail.textContent=value;
      recap.append(term,detail);
    }
    return recap;
  }
  openHistory():void{
    const toggle=this.overlay?.querySelector<HTMLButtonElement>('#lt83-message-history');
    if(!toggle)return;
    if(toggle.getAttribute('aria-expanded')!=='true')toggle.click();
    this.overlay?.querySelector('#lt-shift-messages')?.scrollIntoView({block:'nearest'});
    toggle.focus({preventScroll:true});
  }
  private trapFocus(event: KeyboardEvent): void {
    event.stopImmediatePropagation();
    const buttons = this.overlay?.querySelectorAll<HTMLElement>('button:not(:disabled),summary,select:not(:disabled)');
    if (!buttons?.length) return;
    const first = buttons[0], last = buttons[buttons.length - 1];
    if (event.shiftKey && (document.activeElement === first || !this.overlay?.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && (document.activeElement === last || !this.overlay?.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
  }
  showHome(checkpoint: RunCheckpoint | null,evidence:string[]=[]): void {
    document.getElementById('lt-session-home')?.remove();
    document.querySelector('.lt-session-new-hint')?.remove();
    if (!checkpoint) return;
    const start = document.getElementById('lt-btn-start');
    if (!start) return;
    const card = document.createElement('div'); card.id = 'lt-session-home'; card.className = 'lt-session-home';
    const copy = document.createElement('div'), title = document.createElement('strong'), detail = document.createElement('small');
    const summary = checkpointSummary(checkpoint);
    title.textContent = `Lanjutkan ${summary.chapterTitle}`;
    const history=document.createElement('details'),historyLabel=document.createElement('summary');
    history.className='lt-resume-history';historyLabel.textContent='Detail simpanan';
    detail.textContent=summary.roomName+' · '+new Date(checkpoint.savedAt).toLocaleString(displayLocale,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
    history.append(historyLabel,detail,this.recap(checkpoint,evidence));
    copy.append(title,detail.cloneNode(true));
    const resume = document.createElement('button'); resume.type = 'button'; resume.id = 'lt-session-continue'; resume.textContent = 'Lanjutkan';
    resume.addEventListener('click', () => this.callbacks.onContinue());
    const discard=document.createElement('button');discard.type='button';discard.className='lt-session-discard';discard.textContent='Hapus simpanan…';
    const confirm=document.createElement('div'),warning=document.createElement('p');
    confirm.hidden=true;confirm.className='lt-resume-confirm';
    warning.textContent='Hapus perjalanan '+summary.chapterTitle+' di '+summary.roomName+' beserta cadangan slot ini?';
    const cancel=document.createElement('button'),remove=document.createElement('button');
    cancel.type=remove.type='button';cancel.textContent='Batal';remove.textContent='Ya, hapus perjalanan';
    discard.addEventListener('click',()=>{confirm.hidden=false;discard.hidden=true;cancel.focus();});
    const keep=()=>{confirm.hidden=true;discard.hidden=false;};
    const cancelDelete=()=>{keep();discard.focus();};
    cancel.addEventListener('click',cancelDelete);
    confirm.addEventListener('keydown',event=>{
      if(event.key==='Escape'){event.preventDefault();event.stopPropagation();cancelDelete();}
    });
    history.addEventListener('toggle',()=>{if(!history.open)keep();});
    remove.addEventListener('click',()=>this.callbacks.onDiscard(checkpoint));
    confirm.append(warning,cancel,remove);history.append(discard,confirm);
    card.append(copy,resume,history);start.before(card);
    const hint = document.createElement('small'); hint.className = 'lt-session-new-hint';
    hint.textContent = 'Pilih slot kosong untuk menyimpan perjalanan baru.';
    hint.style.cssText = 'display:block;font:9px monospace;color:#a7b39a;margin:6px 0 10px';
    document.querySelector('.lt-session-new-hint')?.remove(); start.after(hint);
  }
}
