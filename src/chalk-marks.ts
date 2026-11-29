import { ROOM_DOORS, type RoomDoorId } from './rooms';

export type ChalkSymbol = 'home' | 'danger' | 'later';
export interface ChalkMark { doorId: RoomDoorId; symbol: ChalkSymbol; note: string }
export interface ChalkState { version: 1; marks: ChalkMark[] }
export const CHALK_SYMBOLS: ReadonlyArray<{ id: ChalkSymbol; glyph: string; label: string }> = [
  { id: 'home', glyph: '⌂', label: 'Jalan pulang' },
  { id: 'danger', glyph: '!', label: 'Bahaya' },
  { id: 'later', glyph: '↻', label: 'Kembali nanti' },
];
export const createChalkMarks = (): ChalkState => ({ version: 1, marks: [] });
export function normalizeChalkMarks(raw: unknown): ChalkState {
  if (!raw || typeof raw !== 'object') return createChalkMarks();
  const state = raw as ChalkState;
  if (state.version !== 1 || !Array.isArray(state.marks) || state.marks.length > ROOM_DOORS.length) return createChalkMarks();
  const marks = new Map<RoomDoorId, ChalkMark>();
  for (const mark of state.marks) {
    if (!mark || !ROOM_DOORS.some(door => door.id === mark.doorId)
      || !CHALK_SYMBOLS.some(symbol => symbol.id === mark.symbol) || typeof mark.note !== 'string') continue;
    marks.set(mark.doorId, { doorId: mark.doorId, symbol: mark.symbol, note: mark.note.trim().slice(0, 180) });
  }
  return { version: 1, marks: [...marks.values()] };
}
export function setChalkMark(state: ChalkState, doorId: RoomDoorId, symbol: ChalkSymbol, note: string): void {
  if (!ROOM_DOORS.some(door => door.id === doorId) || !CHALK_SYMBOLS.some(item => item.id === symbol)) return;
  const next: ChalkMark = { doorId, symbol, note: note.trim().slice(0, 180) };
  const current = state.marks.findIndex(mark => mark.doorId === doorId);
  if (current < 0) state.marks.push(next); else state.marks[current] = next;
}
export function removeChalkMark(state: ChalkState, doorId: RoomDoorId): void {
  state.marks = state.marks.filter(mark => mark.doorId !== doorId);
}
