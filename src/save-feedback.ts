import {displayLocale} from './language';
import type { RunCheckpoint } from './checkpoint';
import { checkpointSummary } from './checkpoint-summary';

/** Save results share the pause controls so the status never covers the world. */
export class SaveFeedback {
  private lastSaved: RunCheckpoint | null = null;
  private failed = false;
  private noticeUntil = 0;
  private detail = '';
  private renderedDetail = '';

  restore(checkpoint: RunCheckpoint | null): void {
    this.lastSaved = checkpoint;
    this.failed = false;
    this.noticeUntil = 0;
    this.prepareDetail();
  }

  saved(checkpoint: RunCheckpoint): void {
    this.lastSaved = checkpoint;
    this.failed = false;
    this.noticeUntil = performance.now() + 2500;
    this.prepareDetail();
  }

  rejected(): void {
    this.failed = true;
    this.prepareDetail();
  }

  private prepareDetail(): void {
    if (!this.lastSaved) {
      this.detail = this.failed ? 'Progres belum dapat disimpan. Halaman ini masih memuat perjalananmu.' : 'Belum ada simpanan untuk perjalanan ini.';
      return;
    }
    const summary = checkpointSummary(this.lastSaved);
    const time = new Date(this.lastSaved.savedAt).toLocaleTimeString(displayLocale, {
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
    });
    this.detail = (this.failed ? 'Percobaan terakhir gagal. Simpanan terakhir yang berhasil' : 'Simpanan terakhir') +
      ' · ' + time + '\n' + summary.chapterTitle + ' · ' + summary.roomName + '\n' + summary.lastChange;
  }

  isCurrentSaved(): boolean {
    return !this.failed && this.lastSaved !== null;
  }

  update(visible: boolean): void {
    const pause = document.getElementById('lt-session-pause');
    if (pause) {
      let badge = pause.querySelector<HTMLElement>('[data-save-feedback]');
      if (!badge) {
        badge = document.createElement('span');
        badge.dataset.saveFeedback = '';
        badge.setAttribute('role', 'status');
        badge.setAttribute('aria-live', 'polite');
        badge.style.cssText = 'font:700 10px monospace;margin-left:3px;pointer-events:none';
        pause.append(badge);
      }
      badge.hidden = !visible || !this.failed && performance.now() >= this.noticeUntil;
      const symbol = this.failed ? '!' : '✓';
      if (badge.textContent !== symbol) {
        badge.textContent = symbol;
        badge.style.color = this.failed ? '#ffca86' : '#bdd99e';
        badge.setAttribute('aria-label', this.failed ? 'Penyimpanan gagal' : 'Progres tersimpan');
        pause.title = this.failed ? 'Jeda · Penyimpanan gagal' : 'Jeda';
      }
    }
    const panel = document.querySelector('.lt-session-card');
    if (!panel) {
      this.renderedDetail = '';
      return;
    }
    let detail = panel.querySelector<HTMLElement>('[data-save-last-detail]');
    if (!detail) {
      detail = document.createElement('p');
      detail.dataset.saveLastDetail = '';
      detail.style.cssText = 'white-space:pre-line;padding:10px;border:1px solid #6e8b71;border-radius:5px';
      panel.querySelector('#lt-session-save-status')?.after(detail);
      this.renderedDetail = '';
    }
    if (this.renderedDetail !== this.detail) {
      detail.textContent = this.detail;
      detail.dataset.saveState = this.failed ? 'failed' : this.lastSaved ? 'saved' : 'empty';
      this.renderedDetail = this.detail;
    }
  }
}
