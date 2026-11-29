import type { SessionClock } from './session-ui';
import { displayText } from './language';

export interface ShiftMessage {
  source: string;
  text: string;
  evidenceId?: string;
}
export type ReadingMode = 'auto' | 'manual';
type Notice = { kind: 'status' | 'story' | 'danger'; text: string; duration: number; sender?: string };

export const MESSAGE_LIMIT = 32;
export function restoreMessages(raw: unknown): ShiftMessage[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(-MESSAGE_LIMIT).flatMap(item => {
    if (!item || typeof item.source !== 'string' || typeof item.text !== 'string' || !item.text.trim()) return [];
    return [{ source: item.source.slice(0, 160), text: item.text.slice(0, 2400),
      evidenceId: typeof item.evidenceId === 'string' ? item.evidenceId.slice(0, 180) : undefined }];
  });
}
export function readingTime(text: string): number {
  return Math.max(3000, 1200 + text.trim().split(/\s+/u).length * 330);
}

/** Danger can interrupt a story. A resumed story gets its full reading time again. */
export class NoticeQueue {
  private current: Notice | null = null;
  private stories: Notice[] = [];
  private status: Notice | null = null;
  private timer: number | null = null;
  private mode: ReadingMode = 'auto';

  constructor(private clock: SessionClock, private render: (text: string, manual: boolean, sender?: string) => void,
    private dangerActive: () => boolean) {}

  setMode(mode: ReadingMode): void {
    if (mode === this.mode) return;
    this.mode = mode;
    if (this.current?.kind === 'story') this.display(this.current);
  }
  clear(): void {
    this.stories = [];
    this.status = null;
    this.display(null);
  }
  acknowledge(): void {
    if (this.current?.kind === 'story' && this.mode === 'manual') this.next();
  }
  push(kind: Notice['kind'], text: string, duration = 3200, sender?: string): void {
    const notice = {kind, text, duration, sender};
    if (this.current?.kind === kind && this.current.text === text && this.current.sender === sender) {
      this.display(notice);
      return;
    }
    if (kind === 'danger') {
      if (this.current?.kind === 'story') this.stories.unshift(this.current);
      this.display(notice);
    } else if (kind === 'story' && this.current && this.current.kind !== 'status') {
      if (!this.stories.some(item => item.text === text && item.sender === sender)) this.stories.push(notice);
      if (this.stories.length > MESSAGE_LIMIT) this.stories.pop();
    } else if (kind === 'status' && this.current && this.current.kind !== 'status') {
      this.status = notice;
    } else {
      this.display(notice);
    }
  }
  private next(): void {
    if (this.current?.kind === 'danger' && this.stories.length && this.dangerActive()) {
      this.timer = this.clock.setTimeout(() => this.next(), 350);
      return;
    }
    const pending = this.stories.shift();
    if (pending) this.display(pending);
    else {
      const status = this.status;
      this.status = null;
      this.display(status);
    }
  }
  private display(notice: Notice | null): void {
    if (this.timer !== null) this.clock.clearTimeout(this.timer);
    this.timer = null;
    this.current = notice;
    const manual = notice?.kind === 'story' && this.mode === 'manual';
    this.render(notice?.text ?? '', manual, notice?.sender);
    if (notice && !manual) {
      const ms = notice.kind === 'story' ? readingTime(displayText(notice.text)) : notice.duration;
      this.timer = this.clock.setTimeout(() => this.next(), ms);
    }
  }
}

export function makePinnedNote(message:ShiftMessage):HTMLElement {
  const card=document.createElement('aside'),source=document.createElement('strong'),text=document.createElement('p');
  card.className='lt49-pin';source.textContent='⚑ '+message.source;text.textContent=message.text;
  card.append(source,text);return card;
}
