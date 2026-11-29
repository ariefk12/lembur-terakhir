import type { HotelState } from './hotel-case';
import {
  ECHO_CLIPS, echoDeckEvents, echoSoundLabel, echoTraceLength,
  type EchoAction, type EchoCommand,
} from './hotel-echo-case';

type SoundEvent = { t: number; kind: 'step' | 'knock' | 'rack' };
export interface EchoUIContext {
  state: HotelState;
  active: boolean;
  location: string;
  recorderVisible?: boolean;
}
interface EchoUICallbacks {
  onAction(command: EchoCommand): void;
  onModalChange(open: boolean): void;
}
const escapeHtml = (text: string) => text.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const seconds = (n: number) => Math.max(0, n).toFixed(1).replace('.', ',') + ' d';

/** Event-derived waveform: an empty tape stays flat; each captured sound has its own pulse. */
export function echoWavePoints(events: readonly SoundEvent[], duration: number): string {
  const end = Math.max(.1, duration), points: string[] = [];
  for (let i = 0; i <= 120; i++) {
    const time = end * i / 120;
    const amplitude = events.reduce((sum, event) => {
      const age = time - event.t;
      if (age < 0 || age > .22) return sum;
      const height = event.kind === 'knock' ? 13 : event.kind === 'rack' ? 10 : 7;
      return sum + Math.sin(age * 118) * height * Math.exp(-age * 13);
    }, 0);
    points.push((i * 2.5).toFixed(1) + ',' + (17 - Math.max(-14, Math.min(14, amplitude))).toFixed(1));
  }
  return points.join(' ');
}
function timeline(events: readonly SoundEvent[], duration: number, id: string): string {
  const end = Math.max(.1, duration);
  return `<svg viewBox="0 0 300 34" role="img" aria-label="Linimasa rekaman" data-echo-wave="${id}"><line x1="0" y1="17" x2="300" y2="17" stroke="#657c68" stroke-width="1"/><polyline fill="none" stroke="#d7d3a0" stroke-width="1.6" points="${echoWavePoints(events, end)}"/>${events.map(event => `<line x1="${event.t / end * 300}" y1="27" x2="${event.t / end * 300}" y2="33" stroke="${event.kind === 'step' ? '#a5d5d1' : event.kind === 'knock' ? '#efc080' : '#d5b1db'}"><title>${escapeHtml(echoSoundLabel(event.kind))} · ${seconds(event.t)}</title></line>`).join('')}<line data-echo-cursor="${id}" x1="0" y1="0" x2="0" y2="34" stroke="#fbdb77" stroke-width="1.6"/></svg>`;
}

/** Portable recording stays live; only the physical tape deck opens a conversation modal. */
export class EchoUI {
  private context: EchoUIContext | null = null;
  private hud: HTMLElement | null = null;
  private modal: HTMLElement | null = null;
  private collapsed = false;
  private modalKey = '';
  private hudKey = '';
  private lastUpdate = -Infinity;
  private message = '';
  private recorderMessage = '';
  private recorderMessageUntil = 0;
  private previousFocus: HTMLElement | null = null;

  constructor(private callbacks: EchoUICallbacks) {
    document.addEventListener('keydown', event => {
      const typing = event.target instanceof Element && event.target.closest('input,textarea,select,[contenteditable="true"]');
      const echo = this.context?.state.echo;
      if (!this.modal && this.context?.active && echo?.recorder && echo.demo === 'done' && !echo.broadcast
        && !typing && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) {
        const action = event.code === 'KeyO' || event.key.toLowerCase() === 'o' ? echo.trace.mode === 'idle' ? 'record' : 'stop'
          : event.code === 'KeyL' || event.key.toLowerCase() === 'l' ? 'play' : null;
        if (action) {
          event.preventDefault(); event.stopImmediatePropagation();
          if (action === 'play' && !this.recordingReady()) this.setRecorderMessage('Belum layak diputar. Rekam sedikitnya 4 meter langkah dan 1 detik di lorong.');
          else this.callbacks.onAction({kind:'echo',action});
          return;
        }
      }
      if (!this.modal) return;
      if (event.key === 'Escape') {
        event.preventDefault(); event.stopImmediatePropagation(); this.close();
      } else if (event.key === 'Tab') {
        const controls = [...this.modal.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')].filter(node => node.getClientRects().length);
        const first = controls[0], last = controls[controls.length - 1];
        if (!this.modal.contains(document.activeElement)) { event.preventDefault(); (event.shiftKey ? last : first)?.focus(); }
        else if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    }, true);
  }

  private install(): void {
    if (!document.getElementById('lt31-echo-style')) {
      const style = document.createElement('style'); style.id = 'lt31-echo-style';
      style.textContent = `
        #lt31-recorder[hidden],#lt31-echo-modal[hidden]{display:none!important}
        #lt31-recorder{position:fixed;right:8px;top:max(76px,calc(var(--safe-top,0px) + 65px));z-index:47;width:min(218px,calc(100vw - 16px));padding:6px;border:1px solid #a4ab84;border-radius:5px;background:#132c26d9;color:#e9dfb3;font:10px/1.35 monospace;box-sizing:border-box;pointer-events:none}
        #lt31-recorder button{pointer-events:auto;touch-action:manipulation;font:inherit;color:#ede4bd;border:1px solid #8eaa89;border-radius:4px;background:#29483bd9;min-height:34px;padding:4px 7px;cursor:pointer}
        #lt31-recorder button:disabled{opacity:.45;cursor:default}#lt31-recorder [data-echo-toggle]{display:flex;align-items:center;justify-content:space-between;width:100%;min-height:27px;padding:2px 5px;background:transparent;border:0}
        #lt31-recorder .echo31-controls{display:flex;gap:5px;margin-top:4px}#lt31-recorder .echo31-controls button{flex:1}
        #lt31-recorder .echo31-status{display:block;margin:3px 0;color:#d4dcb6}#lt31-recorder svg{display:block;width:100%;height:27px}
        #lt31-recorder .echo32-distance{display:block;color:#d9d1a0;font-size:9px}#lt31-recorder [data-echo-recorder-message]{display:block;margin-top:4px;color:#f4d9a4;line-height:1.4}#lt31-recorder [data-echo-recorder-message]:empty{display:none}
        #lt31-recorder .echo31-caption{display:block;min-height:1.35em;color:#b9d9c7;font-size:9px}
        #lt31-recorder.is-collapsed .echo31-body{display:none}
        body.is-focus-mode #lt31-recorder.is-idle{background:#132c267d;border-color:#a4ab846b}
        body.is-focus-mode #lt31-recorder.is-idle :is(svg,.echo31-caption){display:none}
        #lt31-echo-modal{position:fixed;inset:0;z-index:1905;display:grid;place-items:center;padding:12px;background:#06130fed;color:#e7dfbc;font:13px/1.5 monospace;box-sizing:border-box}
        #lt31-echo-modal *{box-sizing:border-box}#lt31-echo-modal article{width:min(690px,100%);max-height:calc(100dvh - 24px);overflow:auto;overscroll-behavior:contain;touch-action:pan-y;background:#17342a;border:1px solid #b1b28a;padding:18px;border-radius:5px}
        #lt31-echo-modal h2{font-size:20px;margin:0 0 8px}#lt31-echo-modal p{margin:8px 0}#lt31-echo-modal small{display:block;color:#c3cfad}
        #lt31-echo-modal .echo31-clips{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin:10px 0}
        #lt31-echo-modal button{font:inherit;min-height:42px;padding:7px 9px;border:1px solid #8f9e78;border-radius:4px;background:#2a4b39;color:#f0e3b7;cursor:pointer;touch-action:manipulation}
        #lt31-echo-modal button:disabled{opacity:.45;cursor:default}#lt31-echo-modal button[aria-pressed=true]{outline:2px solid #f1d58f;outline-offset:-3px;background:#456347}
        #lt31-echo-modal .echo31-clips button{text-align:left;font-size:11px;min-height:82px}#lt31-echo-modal .echo31-clips b{display:block}
        #lt31-echo-modal .echo31-buttons{display:flex;flex-wrap:wrap;gap:6px;margin:9px 0}#lt31-echo-modal .echo31-transport{border:1px solid #718c70;border-radius:4px;padding:10px;background:#0d251e}
        #lt31-echo-modal svg{display:block;width:100%;height:57px}#lt31-echo-modal [data-echo-tape-status]{min-height:1.5em;color:#f1d89e}#lt31-echo-modal [data-echo-tape-caption]{min-height:1.5em;color:#c0ddd0}
        #lt31-echo-modal .echo31-message{border-left:3px solid #bfb379;padding-left:9px;white-space:pre-line}#lt31-echo-modal .echo31-heard{color:#b3c9a4}
        #lt31-recorder button:focus-visible,#lt31-echo-modal button:focus-visible{outline:2px solid #ffe0a0;outline-offset:2px}
        body.lt-comfort-large-text #lt31-echo-modal{font-size:16px}body.lt-comfort-large-touch :is(#lt31-recorder,#lt31-echo-modal) button{min-height:48px}
        @media(max-width:640px){#lt31-echo-modal{padding:8px;font-size:12px}#lt31-echo-modal article{padding:13px;max-height:calc(100dvh - 16px)}#lt31-echo-modal .echo31-clips{gap:5px}#lt31-echo-modal .echo31-clips button{padding:6px;font-size:10px}#lt31-echo-modal h2{font-size:18px}}
        @media(max-height:500px) and (orientation:landscape){#lt31-recorder{top:58px;right:8px;width:186px;padding:4px}#lt31-recorder button{min-height:28px}#lt31-recorder svg{height:22px}#lt31-recorder .echo31-caption{display:none}#lt31-echo-modal article{max-height:calc(100dvh - 12px);padding:10px}#lt31-echo-modal .echo31-clips button{min-height:61px}#lt31-echo-modal svg{height:40px}}
      `;
      document.head.append(style);
    }
    if (this.hud?.isConnected) return;
    this.hud = document.createElement('aside'); this.hud.id = 'lt31-recorder'; this.hud.className = 'interactive-ui'; this.hud.hidden = true;
    this.hud.setAttribute('aria-label', 'Perekam lapangan');
    this.hud.innerHTML = '<button type="button" data-echo-toggle aria-expanded="true"><b>Perekam lapangan</b><span data-echo-toggle-sign>▾</span></button><div class="echo31-body"><span class="echo31-status" data-echo-record-status></span><span class="echo32-distance" data-echo-record-distance></span><div data-echo-record-wave></div><span class="echo31-caption" data-echo-record-caption></span><div class="echo31-controls"><button type="button" data-echo-action="record" title="O · Rekam / Henti">● Rekam [O]</button><button type="button" data-echo-action="stop" title="O · Hentikan rekaman atau putaran">■ Henti</button><button type="button" data-echo-action="play" title="L · Putar rekaman langkah">▶ Putar [L]</button></div><span data-echo-recorder-message role="status" aria-live="polite"></span></div>';
    this.hud.addEventListener('pointerdown', event => event.stopPropagation());
    this.hud.addEventListener('click', event => {
      const toggle = (event.target as Element).closest('[data-echo-toggle]');
      if (toggle) {
        this.collapsed = !this.collapsed; this.hud!.classList.toggle('is-collapsed', this.collapsed);
        toggle.setAttribute('aria-expanded', String(!this.collapsed)); this.hud!.querySelector('[data-echo-toggle-sign]')!.textContent = this.collapsed ? '▸' : '▾';
        return;
      }
      const action = (event.target as Element).closest<HTMLButtonElement>('[data-echo-action]')?.dataset.echoAction;
      if (action && this.context?.active) this.callbacks.onAction({kind:'echo', action:action as EchoAction});
    });
    document.body.append(this.hud);
  }

  update(context: EchoUIContext): void {
    this.context = context; this.install();
    const echo = context.state.echo;
    this.hud!.hidden = !context.active || !echo?.recorder || !echo.started || context.recorderVisible === false || !!this.modal;
    const now = performance.now();
    if (now - this.lastUpdate < 65) return;
    this.lastUpdate = now;
    if (echo) this.renderRecorder();
    if (this.modal && echo) this.renderDeck();
  }

  private renderRecorder(): void {
    const v = this.context!.state.echo, trace = v.trace;
    this.hud!.classList.toggle('is-idle', trace.mode === 'idle');
    const position = trace.mode === 'recording' ? trace.clock : trace.cursor;
    const total = trace.mode === 'recording' ? 6 : trace.duration;
    const status = v.demo !== 'done' ? 'Amati contoh dari balik kaca dahulu.' : trace.mode === 'recording' ? '● Merekam · ' + seconds(trace.clock) + ' / 6,0 d'
      : trace.mode === 'playing' ? trace.delay > 0 ? '▶ Putar dimulai · tunggu gema' : '▶ Diputar · ' + seconds(trace.cursor)
        : trace.duration > 0 ? (this.recordingReady() ? '✓ Rekaman layak' : echoTraceLength(v) < 4 ? 'Jejak terlalu pendek' : 'Rekaman terlalu singkat') + ' · ' + seconds(trace.duration) : 'Siap merekam · batas 6,0 d';
    this.hud!.querySelector('[data-echo-record-status]')!.textContent = status;
    this.hud!.querySelector('[data-echo-record-distance]')!.textContent = 'Jejak ' + echoTraceLength(v).toFixed(1).replace('.', ',') + ' / 4,0 m · minimum 1,0 d';
    this.hud!.querySelector('[data-echo-recorder-message]')!.textContent = performance.now() < this.recorderMessageUntil ? this.recorderMessage : '';
    const events = trace.events as SoundEvent[], key = JSON.stringify([events, trace.duration, trace.mode === 'recording']);
    if (key !== this.hudKey) {
      this.hudKey = key; this.hud!.querySelector('[data-echo-record-wave]')!.innerHTML = timeline(events, Math.max(6, total), 'recorder');
    }
    this.moveCursor(this.hud!, 'recorder', position, Math.max(6, total));
    const event = [...events].reverse().find(event => event.t <= position && position - event.t <= .85);
    this.hud!.querySelector('[data-echo-record-caption]')!.textContent = trace.blocked && trace.mode === 'playing' ? 'Gema tertahan oleh rak.' : event ? echoSoundLabel(event.kind) : trace.mode === 'recording' ? 'Gerak dan bunyi permainan direkam.' : 'Langkah · Ketukan · Gesekan rak';
    for (const button of this.hud!.querySelectorAll<HTMLButtonElement>('[data-echo-action]')) {
      button.disabled = button.dataset.echoAction === 'record' ? trace.mode === 'recording' || v.broadcast || v.demo !== 'done'
        : button.dataset.echoAction === 'stop' ? trace.mode === 'idle' : trace.mode === 'recording' || !this.recordingReady() || v.broadcast || v.demo !== 'done';
    }
  }

  private recordingReady(): boolean {
    const v = this.context?.state.echo;
    return !!v && v.trace.duration >= 1 && v.trace.samples.length >= 2 && echoTraceLength(v) >= 4;
  }

  /** Portable transport feedback has one local slot; repeats do not extend its lifetime. */
  setRecorderMessage(message: string): void {
    if (!message) return;
    const now = performance.now();
    if (message !== this.recorderMessage || now >= this.recorderMessageUntil) { this.recorderMessage = message; this.recorderMessageUntil = now + 6500; }
    if (this.hud && this.context) this.renderRecorder();
  }

  open(panel: 'deck' = 'deck'): void {
    if (panel !== 'deck' || !this.context?.state.echo) return;
    this.install(); this.message = ''; this.modalKey = '';
    if (!this.modal) {
      this.previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      this.modal = document.createElement('div'); this.modal.id = 'lt31-echo-modal'; this.modal.className = 'interactive-ui';
      this.modal.setAttribute('role','dialog'); this.modal.setAttribute('aria-modal','true'); this.modal.setAttribute('aria-label','Meja rekonstruksi pita');
      this.modal.addEventListener('pointerdown', event => event.stopPropagation());
      this.modal.addEventListener('click', event => {
        const button = (event.target as Element).closest<HTMLButtonElement>('button'); if (!button || button.disabled) return;
        if (button.hasAttribute('data-echo-close')) this.close();
        else if (button.dataset.echoAction) this.callbacks.onAction({kind:'echo',action:button.dataset.echoAction as EchoAction});
      });
      document.body.append(this.modal); this.callbacks.onModalChange(true);
    }
    if (this.hud) this.hud.hidden = true;
    this.renderDeck(); this.modal.querySelector<HTMLButtonElement>('[data-echo-close]')?.focus();
  }

  private renderDeck(): void {
    if (!this.modal || !this.context?.state.echo) return;
    const v = this.context.state.echo, deck = v.deck, events = echoDeckEvents(v), clipId = deck.order[deck.selected], clip = ECHO_CLIPS[clipId];
    const key = JSON.stringify([deck.order, deck.reversed, deck.selected, deck.heard, v.original, v.reconstructed]);
    if (key !== this.modalKey) {
      const focused = this.modal.querySelector<HTMLButtonElement>(':focus')?.dataset.echoAction;
      this.modalKey = key;
      const clips = deck.order.map((id, index) => `<button type="button" data-echo-action="select${index}" aria-pressed="${deck.selected === index}"><b>Slot ${index + 1} · ${escapeHtml(ECHO_CLIPS[id].title)}</b><small>${deck.reversed[index] ? '◀ Mundur' : '▶ Maju'} · ${deck.heard[id] ? '✓ Sudah diputar' : 'Belum diputar penuh'}</small></button>`).join('');
      const allHeard = deck.heard.every(Boolean);
      this.modal.innerHTML = `<article><h2>Meja rekonstruksi pita</h2><p>Putar ketiga potongan sampai selesai. Bandingkan urutan pintu, langkah, dan rak dengan catatan kejadian di ruang arsip.</p><div class="echo31-clips">${clips}</div><div class="echo31-transport"><b>${escapeHtml(clip.title)} · ${deck.reversed[deck.selected] ? 'Mundur' : 'Maju'}</b><div data-echo-tape-wave>${timeline(events, clip.duration, 'deck')}</div><p data-echo-tape-status role="timer"></p><p data-echo-tape-caption aria-live="off"></p><small>${escapeHtml(clip.text)}</small></div><div class="echo31-buttons"><button type="button" data-echo-action="preview"></button><button type="button" data-echo-action="seekBack">−0,4 d</button><button type="button" data-echo-action="seekForward">+0,4 d</button><button type="button" data-echo-action="reverse">Balik arah</button></div><div class="echo31-buttons"><button type="button" data-echo-action="swapLeft" ${deck.selected === 0 ? 'disabled' : ''}>Geser potongan ◀</button><button type="button" data-echo-action="swapRight" ${deck.selected === 2 ? 'disabled' : ''}>Geser potongan ▶</button></div><p class="echo31-heard">${allHeard ? '✓ Ketiga potongan telah diputar penuh.' : 'Penanda bunyi dan teks tetap tersedia saat audio dimatikan.'}${v.original ? ' Pita asli sudah diambil.' : 'Ambil pita asli dari lemari arsip untuk merekonstruksi.'}</p><div class="echo31-buttons"><button type="button" data-echo-action="reconstruct" ${!allHeard || !v.original || v.reconstructed ? 'disabled' : ''}>${v.reconstructed ? '✓ Rekaman asli dipulihkan' : 'Sambung rekaman asli'}</button></div><p class="echo31-message" data-echo-message role="status">${escapeHtml(this.message)}</p><button type="button" data-echo-close>Kembali ke ruangan</button></article>`;
      if (focused) this.modal.querySelector<HTMLButtonElement>(`[data-echo-action="${focused}"]`)?.focus();
    }
    this.moveCursor(this.modal, 'deck', deck.position, clip.duration);
    this.modal.querySelector('[data-echo-tape-status]')!.textContent = (deck.playing ? '▶ Diputar · ' : '■ Berhenti · ') + seconds(deck.position) + ' / ' + seconds(clip.duration);
    this.modal.querySelector<HTMLButtonElement>('[data-echo-action="preview"]')!.textContent = deck.playing ? '■ Hentikan putaran' : '▶ Putar potongan';
    const event = [...events].reverse().find(event => event.t <= deck.position && deck.position - event.t < .7);
    this.modal.querySelector('[data-echo-tape-caption]')!.textContent = event ? echoSoundLabel(event.kind) : deck.position >= clip.duration ? 'Potongan selesai.' : '—';
    this.modal.querySelector('[data-echo-message]')!.textContent = this.message;
  }

  private moveCursor(root: HTMLElement, id: string, position: number, duration: number): void {
    const cursor = root.querySelector(`[data-echo-cursor="${id}"]`), x = Math.max(0, Math.min(300, position / Math.max(.1, duration) * 300));
    cursor?.setAttribute('x1', String(x)); cursor?.setAttribute('x2', String(x));
  }
  setMessage(message: string): void { this.message = message; if (this.modal) this.renderDeck(); }
  isOpen(): boolean { return this.modal !== null; }
  close(): void {
    if (!this.modal) return;
    if (this.context?.state.echo.deck.playing) this.callbacks.onAction({kind:'echo', action:'preview'});
    this.modal.remove(); this.modal = null; this.modalKey = ''; this.callbacks.onModalChange(false);
    if (this.previousFocus?.isConnected) this.previousFocus.focus({preventScroll:true});
  }
  reset(): void { this.close(); this.context = null; this.message = this.recorderMessage = ''; this.recorderMessageUntil = 0; this.lastUpdate = -Infinity; this.hudKey = this.modalKey = ''; if (this.hud) this.hud.hidden = true; }
}
