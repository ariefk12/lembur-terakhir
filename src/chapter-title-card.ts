import { text } from './language';

export type TitleCardChapter = 'office' | 'bus' | 'terminal' | 'hotel' | 'baggage' | 'finale';

export interface TitleCardContent { kicker: string; title: string; subtitle: string }

/** Atmospheric copy for each leg of the journey. Times follow the story clock. */
export function titleCardContent(chapter: TitleCardChapter, options: { episode: boolean; time: string }): TitleCardContent {
  const time = options.time.replace(':', '.');
  switch (chapter) {
    case 'bus':
      return { kicker: text(`BAB II · ${time} WIB`, `CHAPTER II · ${time}`), title: text('Bus Terakhir', 'The Last Bus'),
        subtitle: text('Simpan karcismu. Jangan duduk di kursi yang kosong.', 'Keep your ticket. Don’t take the empty seat.') };
    case 'terminal':
      return { kicker: text(`BAB III · ${time} WIB`, `CHAPTER III · ${time}`), title: text('Terminal Sebelum Subuh', 'The Terminal Before Dawn'),
        subtitle: text('Satu nama dicoret dari buku kedatangan.', 'One name is crossed out of the arrivals book.') };
    case 'baggage':
      return { kicker: text(`PENITIPAN · ${time} WIB`, `LEFT LUGGAGE · ${time}`), title: text('Bagasi Tanpa Pemilik', 'Unclaimed Baggage'),
        subtitle: text('Tak ada yang datang mengambilnya. Sampai malam ini.', 'Nobody ever came for it. Until tonight.') };
    case 'hotel':
      return { kicker: text(`PENGINAPAN TRANSIT · ${time} WIB`, `TRANSIT INN · ${time}`), title: text('Penginapan Transit', 'The Transit Inn'),
        subtitle: text('Setiap kamar menyimpan satu laporan yang belum selesai.', 'Every room keeps a report nobody finished.') };
    case 'finale':
      return { kicker: text('MENJELANG PAGI', 'TOWARD MORNING'), title: text('Lobi', 'The Lobby'),
        subtitle: text('Serah terima terakhir sebelum shift pagi.', 'The last handover before the morning shift.') };
    default:
      return options.episode
        ? { kicker: text(`BAB I · ${time} WIB`, `CHAPTER I · ${time}`), title: text('Penunggu Jam Nol', 'The Zero Hour Keeper'),
          subtitle: text('Nama Laras hilang dari daftar shift.', 'Laras’s name is missing from the shift roster.') }
        : { kicker: text(`LANTAI 13 · ${time} WIB`, `FLOOR 13 · ${time}`), title: text('Lembur Terakhir', 'The Last Overtime'),
          subtitle: text('Amati. Catat. Jangan menoleh terlalu lama.', 'Watch. Report. Don’t look back too long.') };
  }
}

/**
 * Decorative chapter card: letterbox bars, a short kicker, title and one line.
 * It never takes focus or pointer events and is hidden from assistive tech,
 * because the HUD already announces the same objective in text.
 */
export class ChapterTitleCard {
  private root: HTMLDivElement;
  private timer = 0;
  private lastShown = '';
  constructor() {
    this.injectStyles();
    this.root = document.createElement('div');
    this.root.id = 'lt-chapter-card';
    this.root.className = 'lt-chapter-card';
    this.root.setAttribute('aria-hidden', 'true');
    this.root.innerHTML = '<div class="lt-chapter-card-bar is-top"></div><div class="lt-chapter-card-copy"><p class="lt-chapter-card-kicker"></p><h2 class="lt-chapter-card-title"></h2><p class="lt-chapter-card-subtitle"></p></div><div class="lt-chapter-card-bar is-bottom"></div>';
    (document.getElementById('ui-root') || document.body).appendChild(this.root);
  }

  show(content: TitleCardContent, options: { reduced: boolean; key: string }): boolean {
    if (options.key === this.lastShown) return false;
    this.lastShown = options.key;
    this.root.querySelector('.lt-chapter-card-kicker')!.textContent = content.kicker;
    this.root.querySelector('.lt-chapter-card-title')!.textContent = content.title;
    this.root.querySelector('.lt-chapter-card-subtitle')!.textContent = content.subtitle;
    this.root.classList.toggle('is-reduced', options.reduced);
    this.root.classList.remove('is-visible');
    void this.root.offsetWidth;
    this.root.classList.add('is-visible');
    // The HUD steps back while the card plays, then fades in: an opening shot, not a dashboard.
    document.body.classList.add('lt-cinematic-intro');
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.hide(), 4300);
    return true;
  }

  /** Forget the last card so re-entering the same chapter from the menu shows it again. */
  reset(): void { this.lastShown = ''; this.hide(); }

  hide(): void {
    window.clearTimeout(this.timer);
    this.root.classList.remove('is-visible');
    document.body.classList.remove('lt-cinematic-intro');
  }

  private injectStyles(): void {
    if (document.getElementById('lt-chapter-card-style')) return;
    const style = document.createElement('style');
    style.id = 'lt-chapter-card-style';
    style.textContent = `
      .lt-chapter-card{position:fixed;inset:0;z-index:150;pointer-events:none;display:grid;place-items:center;opacity:0;visibility:hidden;transition:opacity .9s ease,visibility 0s linear .9s}
      .lt-chapter-card.is-visible{opacity:1;visibility:visible;transition:opacity .9s ease}
      .lt-chapter-card::before{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at 50% 52%,rgba(4,7,9,.5) 0%,rgba(4,7,9,.7) 60%,rgba(2,3,4,.88) 100%)}
      .lt-chapter-card-bar{position:absolute;left:0;right:0;height:9vh;background:#020304;transform:scaleY(0);transition:transform 1.1s cubic-bezier(.2,.7,.1,1)}
      .lt-chapter-card-bar.is-top{top:0;transform-origin:top}
      .lt-chapter-card-bar.is-bottom{bottom:0;transform-origin:bottom}
      .lt-chapter-card.is-visible .lt-chapter-card-bar{transform:scaleY(1)}
      .lt-chapter-card-copy{position:relative;text-align:center;padding:0 24px;max-width:min(92vw,760px);transform:translateY(8px);transition:transform 2.6s cubic-bezier(.2,.7,.1,1)}
      .lt-chapter-card.is-visible .lt-chapter-card-copy{transform:none}
      .lt-chapter-card-kicker{margin:0 0 10px;color:#b9a774;font:600 12px/1.4 ui-monospace,Menlo,monospace;letter-spacing:.32em;text-transform:uppercase;opacity:.95;text-shadow:0 1px 6px rgba(0,0,0,.9)}
      .lt-chapter-card-title{margin:0;color:#ece6d2;font:700 clamp(30px,6vw,64px)/1.02 "Space Grotesk",system-ui,sans-serif;letter-spacing:-.01em;text-shadow:0 0 28px rgba(201,183,122,.18),0 2px 0 rgba(0,0,0,.5)}
      .lt-chapter-card-subtitle{margin:14px 0 0;color:#c4ccbf;font:400 clamp(13px,1.8vw,17px)/1.5 ui-monospace,Menlo,monospace;letter-spacing:.02em;opacity:.92;text-shadow:0 1px 8px rgba(0,0,0,.9)}
      .lt-chapter-card.is-reduced,.lt-chapter-card.is-reduced .lt-chapter-card-bar,.lt-chapter-card.is-reduced .lt-chapter-card-copy{transition-duration:.01s,0s}
      .lt-chapter-card.is-reduced .lt-chapter-card-bar{transform:scaleY(1)}
      .lt-chapter-card.is-reduced .lt-chapter-card-copy{transform:none}
      @media (prefers-reduced-motion: reduce){.lt-chapter-card-bar,.lt-chapter-card-copy{transition:none!important}}
      .lt-hud-top,.lt-hud-left,.lt-hud-right,.lt-minimap-card,#lt26-hud-dock,#lt-focus-ui{transition:opacity .9s ease}
      body.lt-cinematic-intro .lt-hud-top,body.lt-cinematic-intro .lt-hud-left,body.lt-cinematic-intro .lt-hud-right,
      body.lt-cinematic-intro .lt-minimap-card,body.lt-cinematic-intro #lt26-hud-dock,body.lt-cinematic-intro #lt-focus-ui{opacity:0;transition:opacity .35s ease}
    `;
    document.head.append(style);
  }
}
