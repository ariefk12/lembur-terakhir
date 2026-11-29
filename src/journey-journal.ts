import type { CasebookEntry } from './casebook';
import type { HotelState } from './hotel-case';
import { HOTEL_CASES, HOTEL_FOCUS, hotelCaseProgress, hotelFocus, type HotelFocus } from './hotel-focus';
import { displayText, text } from './language';
import type { JourneyArea } from './journey-map';

interface JournalContext {
  area: JourneyArea;
  officeDone: boolean;
  busDone: boolean;
  terminalDone: boolean;
  baggageDone: boolean;
  hotel: HotelState | null;
  cases: CasebookEntry[];
  mission: string;
  tracked: string | null;
  canTrack: boolean;
  markOffice(id: string): void;
  markHotel(id: HotelFocus): void;
  followStory(): void;
  ride?: { label: string; go(): void };
}

function paragraph(value: string): HTMLParagraphElement {
  const p = document.createElement('p');
  p.textContent = value;
  return p;
}

function action(label: string, click: () => void): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button'; button.textContent = label;
  button.addEventListener('click', click);
  return button;
}

interface CaseOption { id: string; title: string; status: string; next?: string; complete: boolean }
function casePicker(label: string, options: CaseOption[], selected: string | null, mark?: (id: string) => void): HTMLElement {
  const details = document.createElement('details'), summary = document.createElement('summary');
  const complete = options.filter(item => item.complete).length;
  summary.textContent = label + ' · ' + complete + '/' + options.length;
  const select = document.createElement('select');
  select.setAttribute('aria-label', label);
  for (const item of options) select.add(new Option((item.complete ? '✓ ' : '') + displayText(item.title), item.id));
  if (options.some(item => item.id === selected)) select.value = selected!;
  const status = paragraph(''), next = paragraph('');
  function show(): void {
    const item = options[select.selectedIndex];
    status.textContent = displayText(item.status);
    next.textContent = item.next ? displayText(item.next) : '';
    next.hidden = !next.textContent;
  }
  select.addEventListener('change', show);
  details.append(summary, select, status, next);
  if (mark) details.append(action(text('Ikuti kasus ini','Track this case'), () => mark(select.value)));
  show();
  return details;
}

export function journeyJournal(c: JournalContext): HTMLDetailsElement {
  const panel = document.createElement('details'), summary = document.createElement('summary');
  panel.id = 'lt-journey-journal'; panel.translate = false;
  summary.textContent = text('Perjalanan saya','My journey');
  panel.append(summary);
  const stops: [JourneyArea, string, boolean][] = [
    ['office',text('Gedung dan lobi pagi','Office and morning lobby'),c.officeDone],
    ['bus',displayText('Bus Terakhir'),c.busDone],
    ['terminal',displayText('Terminal Sebelum Subuh'),c.terminalDone],
    ['baggage',displayText('Bagasi Tanpa Pemilik'),c.baggageDone],
    ['hotel',text('Penginapan sampai laporan pukul 14.00','Transit Hotel through the 2 pm report'),!!c.hotel?.transit.reported],
  ];
  const list = document.createElement('ul');
  for (const [id,title,done] of stops) {
    const row = document.createElement('li');
    row.textContent = (done ? '✓ ' : '') + title;
    if (id === c.area) { row.setAttribute('aria-current','location'); row.append(' · '+text('Kamu di sini','You are here')); }
    list.append(row);
  }
  panel.append(list, paragraph(displayText(c.mission)));
  if (c.ride) panel.append(action(c.ride.label,c.ride.go));
  panel.append(casePicker(text('Kasus gedung','Office cases'), c.cases.map(entry => ({
    ...entry, status: entry.finding,
  })), c.tracked, c.area === 'office' && c.canTrack ? c.markOffice : undefined));
  if (c.area === 'office' && c.tracked) panel.append(action(text('Ikuti cerita utama','Follow the main story'), c.followStory));
  const hotelCases = HOTEL_FOCUS.filter(id => id !== 'auto').map(id => {
    const status = c.hotel ? hotelCaseProgress(c.hotel,id) : 'Belum dimulai';
    return {id, title: HOTEL_CASES.find(item => item.id === id)!.title, status, complete: status.startsWith('Selesai')};
  });
  panel.append(casePicker(text('Kasus penginapan dan peron','Hotel and platform cases'), hotelCases, c.hotel ? hotelFocus(c.hotel) : null,
    c.area === 'hotel' ? id => c.markHotel(id as HotelFocus) : undefined));
  if (c.area === 'hotel') panel.append(action(text('Ikuti urutan kasus','Follow the case sequence'), () => c.markHotel('auto')));
  return panel;
}
