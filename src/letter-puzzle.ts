export type LetterPieceId = 0 | 1 | 2 | 3 | 4;
export interface LetterPuzzleState {
  version: 1;
  slots: Array<LetterPieceId | null>;
  rotations: number[];
  selected: LetterPieceId | null;
  face: 'front' | 'back';
  solved: boolean;
  read: boolean;
  hints: number;
}
export type LetterPuzzleAction =
  | { type: 'select'; piece: LetterPieceId }
  | { type: 'place'; slot: number }
  | { type: 'rotate'; direction: -1 | 1 }
  | { type: 'unplace' }
  | { type: 'verify' }
  | { type: 'flip' }
  | { type: 'hint' };
export const LETTER_BACK_TEXT = 'Untuk keluarga Laras — Ibu, aku masih menunggu di resepsionis. Nama-nama kami dicoret dari daftar, dan jam pulang berhenti bergerak. Ina menyimpan nomor keluargaku, Pak Marno mengetahui sambungan pos untuk kesaksian. Tolong hubungkan keduanya melalui papan operator. Setelah pesanku lengkap, sampaikan kepada keluargaku atau simpan sebagai kesaksian di pos. Jangan biarkan penerimanya ikut dihapus.';
export const LETTER_FRONT_LINES = [
  'SURAT TERAKHIR · LARAS',
  'Tolong sampaikan kabar ini',
  'kepada orang yang menunggu.',
  'Jika namaku kembali dicoret,',
  'balik lembar ini dan baca.',
];
export function createLetterPuzzle(): LetterPuzzleState {
  return { version: 1, slots: [null, null, null, null, null], rotations: [1, 3, 2, 1, 3], selected: null, face: 'front', solved: false, read: false, hints: 0 };
}
const pieceId = (value: unknown): value is LetterPieceId => Number.isInteger(value) && Number(value) >= 0 && Number(value) < 5;
export function letterCorrect(state: LetterPuzzleState): boolean {
  return state.slots.every((piece, slot) => piece === slot) && state.rotations.every(rotation => rotation === 0);
}
export function normalizeLetterPuzzle(raw: unknown): LetterPuzzleState {
  if (!raw || typeof raw !== 'object') return createLetterPuzzle();
  const state = raw as LetterPuzzleState;
  if (state.version !== 1 || !Array.isArray(state.slots) || state.slots.length !== 5
    || !state.slots.every(piece => piece === null || pieceId(piece))
    || new Set(state.slots.filter(piece => piece !== null)).size !== state.slots.filter(piece => piece !== null).length
    || !Array.isArray(state.rotations) || state.rotations.length !== 5
    || !state.rotations.every(rotation => Number.isInteger(rotation) && rotation >= 0 && rotation < 4)
    || !(state.selected === null || pieceId(state.selected)) || !['front', 'back'].includes(state.face)
    || typeof state.solved !== 'boolean' || typeof state.read !== 'boolean'
    || !Number.isInteger(state.hints) || state.hints < 0 || state.hints > 3
    || state.solved && !letterCorrect(state) || state.read && !state.solved || state.face === 'back' && !state.solved) return createLetterPuzzle();
  return structuredClone(state);
}
export function letterPuzzleAction(state: LetterPuzzleState, action: LetterPuzzleAction): { ok: boolean; message: string; revealed?: boolean } {
  if (action.type === 'hint') {
    state.hints = Math.min(3, state.hints + 1);
    return { ok: true, message: state.hints === 1 ? 'Cocokkan huruf pada tepi sobekan dan garis lipatan mendatar. Cap hijau membentuk lingkaran di tengah surat.'
      : state.hints === 2 ? 'Judul berada di tepi atas. Susunan benar membentuk lima baris yang dapat dibaca dari kiri ke kanan. Pilih potongan lalu putar sampai hurufnya tegak.'
        : 'Susunan kiri ke kanan memakai potongan dengan tepi atas bertuliskan SURA, T TER, AKHI, R · L, ARAS. Semua tulisan menghadap ke atas.' };
  }
  if (action.type === 'select') {
    if (!pieceId(action.piece)) return { ok: false, message: 'Pilih salah satu dari lima potongan.' };
    state.selected = action.piece;
    return { ok: true, message: 'Potongan dipilih. Putar bila perlu, lalu ketuk tempatnya pada lembar surat.' };
  }
  if (action.type === 'verify') {
    if (!letterCorrect(state)) return { ok: false, message: 'Cap dan lipatan belum tersambung. Periksa susunan serta arah tulisan, lalu coba lagi.' };
    state.solved = true; state.selected = null;
    return { ok: true, message: 'Cap bulat dan lipatan tersambung. Surat Laras sudah utuh. Balik untuk membaca penerimanya.' };
  }
  if (action.type === 'flip') {
    if (!state.solved) return { ok: false, message: 'Susun dan periksa surat dahulu agar sisi belakangnya bisa dibaca utuh.' };
    state.face = state.face === 'front' ? 'back' : 'front';
    const revealed = !state.read && state.face === 'back';
    if (state.face === 'back') state.read = true;
    return { ok: true, message: state.face === 'back' ? LETTER_BACK_TEXT : 'Sisi depan surat kembali terlihat.', revealed };
  }
  if (state.solved) return { ok: false, message: 'Surat sudah utuh. Balik lembar untuk membacanya kembali.' };
  const selected = state.selected;
  if (selected === null) return { ok: false, message: 'Pilih potongan lebih dahulu.' };
  if (action.type === 'rotate') {
    if (action.direction !== -1 && action.direction !== 1) return { ok: false, message: 'Gunakan tombol putar.' };
    state.rotations[selected] = (state.rotations[selected] + action.direction + 4) % 4;
    return { ok: true, message: 'Potongan diputar seperempat putaran.' };
  }
  const previous = state.slots.indexOf(selected);
  if (action.type === 'unplace') {
    if (previous >= 0) state.slots[previous] = null;
    return { ok: true, message: 'Potongan dikembalikan ke baki.' };
  }
  if (!Number.isInteger(action.slot) || action.slot < 0 || action.slot > 4) return { ok: false, message: 'Pilih tempat pada lembar surat.' };
  const displaced = state.slots[action.slot];
  if (previous >= 0) state.slots[previous] = displaced;
  state.slots[action.slot] = selected;
  return { ok: true, message: displaced === null || displaced === selected ? 'Potongan ditempatkan pada surat.' : 'Kedua potongan bertukar tempat.' };
}
