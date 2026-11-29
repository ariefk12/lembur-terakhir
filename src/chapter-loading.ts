import {SIDE_CHAPTERS,sideChapters,type SideChapter} from './side-chapters';
export type LoadableChapter = 'bus' | 'terminal' | 'baggage' | 'hotel';
type Chapter = LoadableChapter|SideChapter;

const names = {
  ...Object.fromEntries(sideChapters.map(id=>[id,SIDE_CHAPTERS[id].title])),
  bus: 'Bus Terakhir',
  terminal: 'Terminal Sebelum Subuh',
  baggage: 'Bagasi Tanpa Pemilik',
  hotel: 'Penginapan Transit',
} as Record<Chapter,string>;

/** A blocking status only while a chapter's module and physical scene are prepared. */
export class ChapterLoadingUI {
  private element: HTMLElement | null = null;
  private previousFocus: HTMLElement | null = null;

  open(chapter: Chapter): void {
    this.close();
    this.previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const element = document.createElement('div');
    element.id = 'lt28-chapter-loading';
    element.className = 'interactive-ui';
    element.setAttribute('role', 'dialog');
    element.setAttribute('aria-modal', 'true');
    element.setAttribute('aria-label', 'Membuka ' + names[chapter]);
    element.style.cssText = 'position:fixed;inset:0;z-index:4000;display:grid;place-items:center;padding:24px;background:#07130ff5;color:#e4e5cc;font:14px/1.8 monospace;pointer-events:auto';
    element.innerHTML = '<section style="width:min(360px,100%)"><h2></h2><p role="status">Mengunduh bab…</p><progress max="3" value="1" aria-label="Progres membuka bab" style="width:100%;accent-color:#b9c48d"></progress></section>';
    element.querySelector('h2')!.textContent = names[chapter];
    element.tabIndex = -1;
    element.addEventListener('keydown', event => {
      const buttons = [...element.querySelectorAll<HTMLButtonElement>('button')];
      if (event.key === 'Escape') {
        event.preventDefault();
        buttons[buttons.length - 1]?.click();
      }
      if (event.key === 'Tab') {
        event.preventDefault();
        const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
        const next = event.shiftKey ? index - 1 : index + 1;
        buttons[(next + buttons.length) % buttons.length]?.focus();
      }
      event.stopPropagation();
    });
    element.addEventListener('pointerdown', event => event.stopPropagation());
    document.body.append(element);
    this.element = element;
    element.focus();
  }

  preparing(): void {
    if (!this.element) return;
    this.element.querySelector('p')!.textContent = 'Menyiapkan ruangan…';
    this.element.querySelector('progress')!.value = 2;
  }

  failed(): Promise<boolean> {
    if (!this.element) return Promise.resolve(false);
    this.element.querySelector('progress')?.remove();
    this.element.querySelector('p')!.textContent = 'Bab belum berhasil diunduh. Periksa koneksi, lalu muat ulang untuk mencoba lagi.';
    return new Promise(resolve => {
      const actions = document.createElement('div');
      actions.style.cssText = 'display:flex;gap:12px;flex-wrap:wrap';
      for (const [label, retry] of [['Muat ulang & coba lagi', true], ['Kembali', false]] as const) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = label;
        button.style.cssText = 'min-height:44px;padding:10px;color:#ecedd5;background:#294736;border:1px solid #a6b88a;border-radius:5px;font:inherit';
        button.addEventListener('click', () => resolve(retry), { once: true });
        actions.append(button);
      }
      this.element!.querySelector('section')!.append(actions);
      actions.querySelector('button')!.focus();
    });
  }

  close(): void {
    this.element?.remove();
    this.element = null;
    if (this.previousFocus?.isConnected) this.previousFocus.focus({ preventScroll: true });
    this.previousFocus = null;
  }
}
