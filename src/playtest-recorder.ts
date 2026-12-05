import { text } from './language';

/**
 * Opt-in first-minutes playtest recorder (`?playtest=1`).
 *
 * Records a handful of milestones from the moment a shift becomes playable:
 * first step, reaching the reception, reading the attendance book, pauses and
 * HUD/map/journal use. Nothing leaves the device: sessions are kept in local
 * storage and the tester copies the summary by hand from the panel.
 */
export const PLAYTEST_STORAGE_KEY = 'lembur_terakhir_playtest_v90';

export interface PlaytestSnapshot {
  live: boolean;
  room: string;
  moving: boolean;
  registerRead: boolean;
  paused: boolean;
  hudCalm: boolean;
  dread: number;
}

interface Session {
  version: 1;
  startedAt: string;
  language: string;
  viewport: string;
  touch: boolean;
  milestones: Record<string, number>;
  counts: Record<string, number>;
  calmSeconds: number;
  peakDread: number;
  durationSeconds: number;
}

export function playtestRequested(): boolean {
  try { return new URLSearchParams(location.search).get('playtest') === '1'; } catch { return false; }
}

export class PlaytestRecorder {
  private session: Session | null = null;
  private elapsed = 0;
  private wasPaused = false;
  private finished = false;

  constructor(private languageCode: string) {
    document.addEventListener('click', event => {
      if (!this.session || this.finished) return;
      const button = (event.target as Element | null)?.closest?.('button');
      if (!button) return;
      const id = button.id || button.getAttribute('aria-label') || button.textContent?.trim().slice(0, 24) || 'button';
      if (/focus-toggle|panel/i.test(id)) this.count('hudToggle');
      else if (/minimap|denah|map/i.test(id)) this.count('map');
      else if (/journal|jurnal/i.test(id)) this.count('journal');
      else if (/hint|petunjuk/i.test(id)) this.count('hint');
    }, true);
    document.addEventListener('keydown', event => {
      if (!this.session || this.finished || event.repeat) return;
      if (event.code === 'KeyM') this.count('map');
      else if (event.code === 'KeyJ') this.count('journal');
      else if (event.code === 'KeyH') this.count('hudToggle');
    }, true);
  }

  private count(key: string): void {
    if (!this.session) return;
    this.session.counts[key] = (this.session.counts[key] ?? 0) + 1;
  }

  private mark(key: string): void {
    if (this.session && this.session.milestones[key] === undefined) this.session.milestones[key] = Math.round(this.elapsed * 10) / 10;
  }

  update(dt: number, snapshot: PlaytestSnapshot): void {
    if (this.finished) return;
    if (!this.session) {
      if (!snapshot.live) return;
      this.session = {
        version: 1, startedAt: new Date().toISOString(), language: this.languageCode,
        viewport: `${innerWidth}x${innerHeight}`, touch: matchMedia('(pointer: coarse)').matches,
        milestones: {}, counts: {}, calmSeconds: 0, peakDread: 0, durationSeconds: 0,
      };
    }
    if (snapshot.paused && !this.wasPaused) this.count('pause');
    this.wasPaused = snapshot.paused;
    if (!snapshot.live) return;
    const step = Math.max(0, Math.min(0.1, dt));
    this.elapsed += step;
    const s = this.session;
    if (snapshot.moving) this.mark('firstMove');
    if (snapshot.room === 'atrium') this.mark('reachedAtrium');
    if (snapshot.room === 'reception') this.mark('reachedReception');
    if (snapshot.registerRead) this.mark('readRegister');
    if (snapshot.hudCalm) s.calmSeconds += step;
    s.peakDread = Math.max(s.peakDread, Math.round(snapshot.dread * 100) / 100);
    s.durationSeconds = Math.round(this.elapsed);
    if (snapshot.registerRead || this.elapsed >= 180) this.finish();
  }

  private finish(): void {
    if (this.finished || !this.session) return;
    this.finished = true;
    this.session.calmSeconds = Math.round(this.session.calmSeconds);
    try {
      const stored = JSON.parse(localStorage.getItem(PLAYTEST_STORAGE_KEY) || '[]');
      const sessions = Array.isArray(stored) ? stored.slice(-19) : [];
      sessions.push(this.session);
      localStorage.setItem(PLAYTEST_STORAGE_KEY, JSON.stringify(sessions));
    } catch { /* The on-screen summary still works without storage. */ }
    this.showPanel(this.session);
  }

  private summary(s: Session): string {
    const m = s.milestones, c = s.counts;
    const at = (key: string) => m[key] === undefined ? text('belum', 'not yet') : `${m[key]} s`;
    return [
      `Lembur Terakhir playtest · ${new Date(s.startedAt).toLocaleString(s.language === 'en' ? 'en-GB' : 'id-ID', { dateStyle: 'short', timeStyle: 'short' })} · ${s.language} · ${s.viewport}${s.touch ? ' · touch' : ''}`,
      `${text('Langkah pertama', 'First step')}: ${at('firstMove')}`,
      `${text('Tiba di atrium', 'Reached atrium')}: ${at('reachedAtrium')}`,
      `${text('Tiba di resepsionis', 'Reached reception')}: ${at('reachedReception')}`,
      `${text('Membaca buku absen', 'Read the register')}: ${at('readRegister')}`,
      `${text('Jeda', 'Pauses')}: ${c.pause ?? 0} · ${text('Panel HUD', 'HUD panel')}: ${c.hudToggle ?? 0} · ${text('Denah', 'Map')}: ${c.map ?? 0} · ${text('Jurnal', 'Journal')}: ${c.journal ?? 0} · ${text('Petunjuk', 'Hints')}: ${c.hint ?? 0}`,
      `${text('HUD memudar', 'HUD faded')}: ${s.calmSeconds} s · ${text('Ketegangan puncak', 'Peak dread')}: ${s.peakDread} · ${text('Durasi', 'Duration')}: ${s.durationSeconds} s`,
    ].join('\n');
  }

  private showPanel(s: Session): void {
    const panel = document.createElement('section');
    panel.className = 'lt-playtest-panel';
    panel.setAttribute('aria-label', text('Hasil playtest', 'Playtest result'));
    const title = document.createElement('h2');
    title.textContent = text('Hasil playtest (hanya di perangkat ini)', 'Playtest result (this device only)');
    const pre = document.createElement('pre');
    pre.textContent = this.summary(s);
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.textContent = text('Salin hasil', 'Copy result');
    copy.addEventListener('click', () => {
      void navigator.clipboard?.writeText(pre.textContent ?? '').then(() => { copy.textContent = text('Tersalin', 'Copied'); }, () => {
        const range = document.createRange(); range.selectNodeContents(pre);
        const selection = getSelection(); selection?.removeAllRanges(); selection?.addRange(range);
      });
    });
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = text('Tutup', 'Close');
    close.addEventListener('click', () => panel.remove());
    const actions = document.createElement('div');
    actions.append(copy, close);
    panel.append(title, pre, actions);
    const style = document.createElement('style');
    style.textContent = `.lt-playtest-panel{position:fixed;left:max(12px,env(safe-area-inset-left));bottom:max(12px,env(safe-area-inset-bottom));z-index:2100;max-width:min(92vw,460px);padding:12px 14px;border:1px solid #c9b77a;border-radius:8px;background:#0d1714f2;color:#e2e8d8;font:12px/1.5 ui-monospace,Menlo,monospace;box-shadow:0 12px 30px rgba(0,0,0,.5)}
      .lt-playtest-panel h2{margin:0 0 6px;font-size:12px;color:#c9b77a;letter-spacing:.04em}
      .lt-playtest-panel pre{margin:0 0 10px;white-space:pre-wrap;user-select:text}
      .lt-playtest-panel div{display:flex;gap:8px}
      .lt-playtest-panel button{min-height:36px;padding:6px 12px;border:1px solid #82947c;border-radius:5px;background:#21352c;color:#e2e8d8;font:inherit;cursor:pointer}`;
    panel.prepend(style);
    (document.getElementById('ui-root') || document.body).appendChild(panel);
  }
}
