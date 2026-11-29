import type {CustomConfig} from './types';

type NameField = 'playerName' | 'bossName' | 'companyName';
type Names = Pick<CustomConfig, NameField>;
let activeNames: (() => Names) | undefined;
export function useDisplayedNames(getNames: () => Names): void { activeNames = getNames; }

// Each pair surrounds an actual name slot in Classic dialogue or notices. A player's
// name can also be an ordinary word elsewhere in the very same line.
const slots: Record<NameField, readonly (readonly [string, string])[]> = {
  playerName: [
    ['] Bro ', ', mulai dari revisi laptop.'], ['"Bro ', ', log CCTV lantai '],
    ['"Santai bro ', ', sejauh pantauanku'], ['"Halo ', '! Di monitor pos satpam'],
    ['"Halo ', ', pantauan CCTV Lobi'], ['', ', font di slide 14 kurang "pop"'],
    ['Mas/Mba ', ' masih di Lantai '], ['"', ', tolong ON-CAM'], ['Selamat kepada ', ', terpilih jadi'],
  ],
  companyName: [
    ['TARGET OKR Q4 ', ': 1)'], ['menembus gedung ', ' hingga Lobi Lantai 1'],
    ['Gaji bulanan Anda dari ', ' telah masuk'],
  ],
  bossName: [
    ['minimalis dan estetik. — ', '"'], ['Dimarahin ', ', Kewarasan -'],
    ['Sidang Exit Interview ', ' ('], ['habis diteror revisi ', '.'],
    ['WA · ', ' — '], ['💬 WhatsApp - ', ' (23:59 WIB)'],
  ],
};

export function translateWithClassicNames(input: string, translate: (value: string) => string): string {
  if (!activeNames) return translate(input);
  const names = activeNames();
  if (input === 'WA · ' + names.bossName) return input;
  const spans: { start: number; end: number }[] = [];
  for (const field of ['playerName', 'bossName', 'companyName'] as const) {
    const name = names[field];
    if (!name || !input.includes(name)) continue;
    for (const [before, after] of slots[field]) {
      const i = input.indexOf(before + name + after);
      if (i >= 0) spans.push({ start: i + before.length, end: i + before.length + name.length });
    }
  }
  if (!spans.length) return translate(input);
  spans.sort((a, b) => a.start - b.start);
  let end = 0, result = '';
  for (const span of spans) {
    if (span.start < end) continue;
    result += translate(input.slice(end, span.start)) + input.slice(span.start, span.end);
    end = span.end;
  }
  return result + translate(input.slice(end));
}
