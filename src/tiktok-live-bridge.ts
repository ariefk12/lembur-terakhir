/**
 * TikTok Live Interactive Horror Bridge ("Ganggu vs Bantu" / Haunt vs Protect).
 * - Desktop / Localhost (`ws://127.0.0.1:21213`): Connects directly to TikFinity Desktop WebSocket
 *   to turn real TikTok Live gifts & comments into in-game office hauntings or rescues.
 * - HTTPS Browser / Demo: Provides a built-in Interactive Simulator panel so streamers can preview
 *   and test viewer events before running the Desktop Full Edition live.
 */
import { trackCommercialEvent } from './commercial-config';

export type LiveHorrorAction =
  | 'blackout'      // Rose / Mawar / !lampu -> flicker & blackout lights
  | 'boss_call'     // Coffee / Kopi / !bos -> eerie boss phone ring + sanity drain
  | 'spawn_ghost'   // Tier-2 Gift / !kunti / !pocong -> jumpscare sting + fear pulse + ghost surge
  | 'help_rescue';  // Help gift / !bantu -> +20% caffeine, +12% sanity, +1 camera battery

export interface LiveEventPayload {
  action: LiveHorrorAction;
  viewer: string;
  triggerLabel: string;
  team: 'ganggu' | 'bantu';
}

export interface TikTokLiveCallbacks {
  onAction: (payload: LiveEventPayload) => void;
}

const DEFAULT_WS_URL = 'ws://127.0.0.1:21213';
const DEBOUNCE_MS = 2200;

export class TikTokLiveBridge {
  private ws: WebSocket | null = null;
  private reconnectTimer: number | null = null;
  private active = false;
  private connected = false;
  private lastActionAt = 0;
  private hudEl: HTMLElement | null = null;
  private feedEl: HTMLElement | null = null;
  private statusEl: HTMLElement | null = null;
  private hauntCount = 0;
  private helpCount = 0;

  constructor(private callbacks: TikTokLiveCallbacks) {}

  isLocalWebSocketAllowed(): boolean {
    if (typeof window === 'undefined') return false;
    const { protocol, hostname } = window.location;
    return protocol === 'lembur:' || protocol === 'http:' || hostname === '127.0.0.1' || hostname === 'localhost';
  }

  isActive(): boolean {
    return this.active;
  }

  start(): void {
    if (this.active) return;
    this.active = true;
    this.mountHud();
    trackCommercialEvent('tiktok_live_mode_start', { localWs: this.isLocalWebSocketAllowed() });
    if (this.isLocalWebSocketAllowed()) {
      this.connectWebSocket();
    } else {
      this.setStatus('MODE SIMULATOR (Buka Full Edition Desktop untuk Live TikFinity ws://127.0.0.1:21213)');
    }
  }

  stop(): void {
    this.active = false;
    this.connected = false;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    try {
      this.ws?.close();
    } catch {
      // ignore
    }
    this.ws = null;
    this.hudEl?.remove();
    this.hudEl = null;
    this.feedEl = null;
    this.statusEl = null;
  }

  simulate(action: LiveHorrorAction, viewer = 'PenontonLive'): void {
    const labels: Record<LiveHorrorAction, { label: string; team: 'ganggu' | 'bantu' }> = {
      blackout: { label: '🌹 Mawar (!lampu) → LAMPU PADAM!', team: 'ganggu' },
      boss_call: { label: '☕ Kopi (!bos) → TELEPON PAK BOS!', team: 'ganggu' },
      spawn_ghost: { label: '👻 Gift Hantu (!pocong) → PENUNGGU MENYERANG!', team: 'ganggu' },
      help_rescue: { label: '⚡ Gift Bantu (!bantu) → +KAFEIN & SENTER!', team: 'bantu' },
    };
    const meta = labels[action];
    this.dispatch({ action, viewer, triggerLabel: meta.label, team: meta.team }, true);
  }

  private connectWebSocket(): void {
    if (!this.active) return;
    this.setStatus('Menghubungkan TikFinity (ws://127.0.0.1:21213)…');
    try {
      const ws = new WebSocket(DEFAULT_WS_URL);
      this.ws = ws;
      ws.onopen = () => {
        if (!this.active) { ws.close(); return; }
        this.connected = true;
        this.setStatus('🟢 LIVE TERHUBUNG · TikFinity Aktif');
      };
      ws.onmessage = (event) => {
        this.handleRawMessage(String(event.data || ''));
      };
      ws.onerror = () => {
        this.connected = false;
      };
      ws.onclose = () => {
        this.connected = false;
        if (!this.active) return;
        this.setStatus('🟡 Menunggu TikFinity Desktop (Simulator tetap bisa dipakai)');
        this.reconnectTimer = window.setTimeout(() => this.connectWebSocket(), 5000);
      };
    } catch {
      this.setStatus('🟡 TikFinity belum berjalan · Gunakan tombol Simulator di bawah');
    }
  }

  private handleRawMessage(raw: string): void {
    try {
      const msg = JSON.parse(raw) as {
        event?: string;
        data?: {
          uniqueId?: string;
          nickname?: string;
          comment?: string;
          giftName?: string;
          diamondCount?: number;
        };
      };
      const viewer = (msg.data?.nickname || msg.data?.uniqueId || 'Penonton').slice(0, 22);
      if (msg.event === 'gift') {
        const gift = (msg.data?.giftName || 'Gift').toLowerCase();
        const diamonds = Number(msg.data?.diamondCount) || 1;
        if (gift.includes('heart') || gift.includes('love') || gift.includes('finger') || gift.includes('hati')) {
          this.dispatch({ action: 'help_rescue', viewer, triggerLabel: `⚡ ${msg.data?.giftName || 'Gift'} → BANTU STREAMER!`, team: 'bantu' });
        } else if (diamonds >= 10 || gift.includes('ghost') || gift.includes('hantu') || gift.includes('donut') || gift.includes('perfume')) {
          this.dispatch({ action: 'spawn_ghost', viewer, triggerLabel: `👻 ${msg.data?.giftName || 'Gift'} → HANTU MENYERANG!`, team: 'ganggu' });
        } else if (gift.includes('coffee') || gift.includes('kopi') || gift.includes('ice')) {
          this.dispatch({ action: 'boss_call', viewer, triggerLabel: `☕ ${msg.data?.giftName || 'Kopi'} → TELEPON PAK BOS!`, team: 'ganggu' });
        } else {
          this.dispatch({ action: 'blackout', viewer, triggerLabel: `🌹 ${msg.data?.giftName || 'Rose'} → LAMPU PADAM!`, team: 'ganggu' });
        }
        return;
      }
      if (msg.event === 'chat') {
        const text = (msg.data?.comment || '').trim().toLowerCase();
        if (text.startsWith('!lampu') || text.startsWith('!gelap')) {
          this.dispatch({ action: 'blackout', viewer, triggerLabel: '💬 !lampu → LAMPU BERKEDIP!', team: 'ganggu' });
        } else if (text.startsWith('!bos') || text.startsWith('!telpon')) {
          this.dispatch({ action: 'boss_call', viewer, triggerLabel: '💬 !bos → TELEPON PAK BOS!', team: 'ganggu' });
        } else if (text.startsWith('!pocong') || text.startsWith('!kunti') || text.startsWith('!hantu')) {
          this.dispatch({ action: 'spawn_ghost', viewer, triggerLabel: '💬 !hantu → PENUNGGU MENDEKAT!', team: 'ganggu' });
        } else if (text.startsWith('!bantu') || text.startsWith('!kopi')) {
          this.dispatch({ action: 'help_rescue', viewer, triggerLabel: '💬 !bantu → BANTUAN STAMINA!', team: 'bantu' });
        }
      }
    } catch {
      // Ignore non-JSON frames from TikFinity.
    }
  }

  private dispatch(payload: LiveEventPayload, force = false): void {
    const now = Date.now();
    if (!force && now - this.lastActionAt < DEBOUNCE_MS) return;
    this.lastActionAt = now;
    if (payload.team === 'ganggu') this.hauntCount++;
    else this.helpCount++;
    this.appendFeed(payload);
    this.callbacks.onAction(payload);
  }

  private setStatus(text: string): void {
    if (this.statusEl) this.statusEl.textContent = text;
  }

  private appendFeed(payload: LiveEventPayload): void {
    if (!this.feedEl) return;
    const item = document.createElement('div');
    item.className = `lt-live-item is-${payload.team}`;
    item.textContent = `@${payload.viewer}: ${payload.triggerLabel}`;
    this.feedEl.prepend(item);
    while (this.feedEl.children.length > 4) this.feedEl.lastElementChild?.remove();
    const score = this.hudEl?.querySelector('#lt-live-score');
    if (score) score.textContent = `👻 Ganggu ${this.hauntCount} · ⚡ Bantu ${this.helpCount}`;
  }

  private mountHud(): void {
    this.hudEl?.remove();
    if (!document.getElementById('lt-tiktok-live-style')) {
      const style = document.createElement('style');
      style.id = 'lt-tiktok-live-style';
      style.textContent = `
        #lt-tiktok-live-hud{position:fixed;left:12px;bottom:14px;z-index:45;width:min(310px,calc(100vw - 24px));padding:10px 12px;border:1px solid rgba(239,68,68,.55);border-radius:8px;background:rgba(7,14,13,.88);color:#e2e8f0;font:10px/1.5 'JetBrains Mono',monospace;pointer-events:auto;backdrop-filter:blur(4px)}
        #lt-tiktok-live-hud header{display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px;color:#fecaca;font-weight:800}
        #lt-tiktok-live-hud .lt-live-status{font-size:9px;color:#a7f3d0;margin-bottom:6px}
        #lt-tiktok-live-hud .lt-live-feed{display:grid;gap:4px;margin-bottom:7px;max-height:82px;overflow:hidden}
        #lt-tiktok-live-hud .lt-live-item{padding:4px 6px;border-radius:4px;font-size:9.5px;border-left:3px solid #ef4444;background:rgba(127,29,29,.35)}
        #lt-tiktok-live-hud .lt-live-item.is-bantu{border-left-color:#10b981;background:rgba(6,78,59,.45)}
        #lt-tiktok-live-hud .lt-live-sim{display:grid;grid-template-columns:1fr 1fr;gap:5px}
        #lt-tiktok-live-hud button{font:700 9.5px/1.3 'JetBrains Mono',monospace;padding:6px;border-radius:4px;border:1px solid #475569;background:#1e293b;color:#f1f5f9;cursor:pointer}
        #lt-tiktok-live-hud button:hover{background:#334155}
      `;
      document.head.append(style);
    }
    const hud = document.createElement('aside');
    hud.id = 'lt-tiktok-live-hud';
    hud.className = 'interactive-ui';
    hud.setAttribute('aria-label', 'TikTok Live Interactive HUD');
    hud.innerHTML = `
      <header>
        <span>📺 TIKTOK LIVE · GANGGU vs BANTU</span>
        <span id="lt-live-score">👻 0 · ⚡ 0</span>
      </header>
      <div class="lt-live-status" id="lt-live-status">Menyiapkan koneksi…</div>
      <div class="lt-live-feed" id="lt-live-feed"></div>
      <div class="lt-live-sim">
        <button type="button" data-live-sim="blackout">🌹 !lampu</button>
        <button type="button" data-live-sim="boss_call">☕ !bos</button>
        <button type="button" data-live-sim="spawn_ghost">👻 !pocong</button>
        <button type="button" data-live-sim="help_rescue">⚡ !bantu</button>
      </div>
    `;
    hud.addEventListener('pointerdown', (e) => e.stopPropagation());
    hud.querySelectorAll<HTMLButtonElement>('[data-live-sim]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.liveSim as LiveHorrorAction;
        this.simulate(action, this.connected ? 'HostTest' : 'SimPenonton');
      });
    });
    (document.getElementById('ui-root') || document.body).append(hud);
    this.hudEl = hud;
    this.feedEl = hud.querySelector('#lt-live-feed');
    this.statusEl = hud.querySelector('#lt-live-status');
  }
}
