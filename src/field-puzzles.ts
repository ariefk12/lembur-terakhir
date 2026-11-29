import type { RoomId } from './rooms';

export type FieldPuzzleId = 'tape' | 'carbon';
export type FieldActionId = 'take_tape' | 'insert_tape' | 'rewind' | 'play' | 'copy' | 'take_form' | 'press_form' | 'deliver_audit' | 'deliver_team' | 'help_tape' | 'help_carbon';
export interface FieldPuzzlesState {
  version: 1;
  seed: string;
  tapeStage: 'waiting' | 'carrying' | 'inserted' | 'completed';
  tapeStep: number;
  carbonStage: 'waiting' | 'blank' | 'copy' | 'completed';
  handoff: 'audit' | 'protect' | null;
  rewarded: FieldPuzzleId[];
  totalBonusRp: number;
}
export interface FieldPuzzleEffect {
  kind: 'progress' | 'mistake' | 'completed' | 'hint';
  puzzleId: FieldPuzzleId;
  message: string;
  rewardRp: number;
  sanityDelta: number;
  caffeineDelta: number;
  narrative?: 'audit' | 'protect';
}
export interface FieldStation {
  action: FieldActionId; puzzleId: FieldPuzzleId; room: RoomId; label: string;
  position: { x: number; y: number; z: number }; approach: { x: number; z: number }; radius: number;
}
export const FIELD_STATIONS: FieldStation[] = [
  { action: 'take_tape', puzzleId: 'tape', room: 'server', label: 'Ambil Kaset Backup', position: { x: 18.4, y: 1.3, z: .45 }, approach: { x: 17.6, z: .45 }, radius: 1.55 },
  { action: 'insert_tape', puzzleId: 'tape', room: 'archive', label: 'Masukkan Kaset ke Pembaca Arsip', position: { x: 19.55, y: 1.43, z: -5.03 }, approach: { x: 19.8, z: -4.4 }, radius: 1.55 },
  { action: 'rewind', puzzleId: 'tape', room: 'archive', label: 'Pembaca Kaset · 1 PUTAR BALIK', position: { x: 19.32, y: 1.08, z: -4.98 }, approach: { x: 19.8, z: -4.4 }, radius: 1.3 },
  { action: 'play', puzzleId: 'tape', room: 'archive', label: 'Pembaca Kaset · 2 PUTAR', position: { x: 19.55, y: 1.08, z: -4.98 }, approach: { x: 19.8, z: -4.4 }, radius: 1.3 },
  { action: 'copy', puzzleId: 'tape', room: 'archive', label: 'Pembaca Kaset · 3 SALIN', position: { x: 19.78, y: 1.08, z: -4.98 }, approach: { x: 19.8, z: -4.4 }, radius: 1.3 },
  { action: 'take_form', puzzleId: 'carbon', room: 'hrd', label: 'Ambil Formulir Berstempel HRD', position: { x: 13.35, y: .93, z: -18.4 }, approach: { x: 14.1, z: -18.4 }, radius: 1.65 },
  { action: 'press_form', puzzleId: 'carbon', room: 'creative', label: 'Gunakan Formulir pada Mesin Salin Creative', position: { x: 22.1, y: 1.02, z: -20.35 }, approach: { x: 22.1, z: -19.1 }, radius: 1.65 },
  { action: 'deliver_audit', puzzleId: 'carbon', room: 'director', label: 'Serahkan Salinan ke Baki Audit Direksi', position: { x: 18.9, y: .98, z: -21.4 }, approach: { x: 19.95, z: -21.4 }, radius: 1.65 },
  { action: 'deliver_team', puzzleId: 'carbon', room: 'meeting', label: 'Serahkan Salinan ke Baki Perlindungan Tim', position: { x: 29.6, y: .98, z: -18.2 }, approach: { x: 30.4, z: -18.2 }, radius: 1.65 },
];
export interface FieldPuzzleSummary { id: FieldPuzzleId; title: string; stage: string; completed: boolean; objective: string; carried: string | null; rewardLabel: string; steps: string[]; outcome: string | null }
export const TAPE_ORDER: FieldActionId[] = ['rewind', 'play', 'copy'];
const REWARDS = { tape: 20000, carbon: 25000 };
const validSeed = (seed: unknown) => typeof seed === 'string' ? seed.slice(0, 80) : '';
export function createFieldPuzzlesState(seed = ''): FieldPuzzlesState {
  return { version: 1, seed: validSeed(seed), tapeStage: 'waiting', tapeStep: 0, carbonStage: 'waiting', handoff: null, rewarded: [], totalBonusRp: 0 };
}
function effect(puzzleId: FieldPuzzleId, kind: FieldPuzzleEffect['kind'], message: string): FieldPuzzleEffect {
  return { kind, puzzleId, message, rewardRp: 0, sanityDelta: 0, caffeineDelta: 0 };
}
function finish(state: FieldPuzzlesState, id: FieldPuzzleId, message: string): FieldPuzzleEffect {
  const output = effect(id, 'completed', message);
  if (!state.rewarded.includes(id)) {
    state.rewarded.push(id); state.totalBonusRp += REWARDS[id];
    output.rewardRp = REWARDS[id]; output.sanityDelta = id === 'tape' ? 6 : 8;
  }
  return output;
}
/** Every advancing action comes from a physical station; no floor reset refills progress. */
export function interactFieldPuzzle(state: FieldPuzzlesState, action: FieldActionId): FieldPuzzleEffect | null {
  if (action === 'help_tape' || action === 'help_carbon') return effect(action === 'help_tape' ? 'tape' : 'carbon', 'hint', getFieldPuzzleSummary(state, action === 'help_tape' ? 'tape' : 'carbon').objective);
  if (action === 'take_tape') {
    if (state.tapeStage !== 'waiting') return effect('tape', 'hint', getFieldPuzzleSummary(state, 'tape').objective);
    state.tapeStage = 'carrying'; return effect('tape', 'progress', 'Kaset backup dibawa. Antar secara fisik ke pembaca di dinding utara Ruang Arsip; kaset ini terpisah dari master bukti brankas.');
  }
  if (action === 'insert_tape') {
    if (state.tapeStage !== 'carrying') return effect('tape', 'hint', getFieldPuzzleSummary(state, 'tape').objective);
    state.tapeStage = 'inserted'; state.tapeStep = 0;
    return effect('tape', 'progress', 'Kaset terpasang. Arahkan pandangan pada tiga tombol fisik di bawah layar: PUTAR BALIK → PUTAR → SALIN.');
  }
  if (TAPE_ORDER.includes(action)) {
    if (state.tapeStage !== 'inserted') return effect('tape', 'hint', getFieldPuzzleSummary(state, 'tape').objective);
    if (action !== TAPE_ORDER[state.tapeStep]) {
      state.tapeStep = 0; return effect('tape', 'mistake', 'Transport kaset kembali ke awal. Tekan tombol fisik PUTAR BALIK, kemudian PUTAR, lalu SALIN. Tidak ada potongan resource.');
    }
    state.tapeStep++;
    if (state.tapeStep < TAPE_ORDER.length) return effect('tape', 'progress', state.tapeStep === 1 ? 'Pita selesai diputar balik. Tekan PUTAR pada tombol tengah.' : 'Rekaman siap. Tekan SALIN pada tombol kanan.');
    state.tapeStage = 'completed';
    return finish(state, 'tape', 'Salinan rekaman selesai. Slot Arsip menyimpan kaset dan salinan; +Rp 20.000, +6 kewarasan sekali dalam shift ini.');
  }
  if (action === 'take_form') {
    if (state.carbonStage !== 'waiting') return effect('carbon', 'hint', getFieldPuzzleSummary(state, 'carbon').objective);
    state.carbonStage = 'blank'; return effect('carbon', 'progress', 'Formulir dan stempel HRD dibawa. Gunakan mesin salin pada meja kiri Studio Creative untuk membuat salinan yang bisa diserahkan.');
  }
  if (action === 'press_form') {
    if (state.carbonStage !== 'blank') return effect('carbon', 'hint', getFieldPuzzleSummary(state, 'carbon').objective);
    state.carbonStage = 'copy'; return effect('carbon', 'progress', 'Salinan berstempel sudah jadi. Bawa ke baki AUDIT di meja Direksi, atau baki LINDUNGI TIM di meja Rapat. Pilih satu tujuan fisik; keduanya memberi insentif yang sama.');
  }
  if (action === 'deliver_audit' || action === 'deliver_team') {
    if (state.carbonStage !== 'copy') return effect('carbon', 'hint', getFieldPuzzleSummary(state, 'carbon').objective);
    state.carbonStage = 'completed'; state.handoff = action === 'deliver_audit' ? 'audit' : 'protect';
    const output = finish(state, 'carbon', `Salinan diserahkan ke ${state.handoff === 'audit' ? 'baki audit Direksi' : 'baki perlindungan tim di Rapat'}. +Rp 25.000, +8 kewarasan sekali dalam shift ini. Penyerahan dokumen tidak menghitung siapa pun sebagai sudah dievakuasi.`);
    output.narrative = state.handoff; return output;
  }
  return null;
}
export function getFieldPuzzleSummary(state: FieldPuzzlesState, id: FieldPuzzleId): FieldPuzzleSummary {
  if (id === 'tape') return { id, title: 'Pita yang Tidak Ikut Dihapus', stage: state.tapeStage, completed: state.tapeStage === 'completed',
    objective: state.tapeStage === 'waiting' ? 'Ambil kaset backup pada recorder dinding timur Ruang Server.'
      : state.tapeStage === 'carrying' ? 'Bawa kaset ke pembaca dinding utara Ruang Arsip dan masukkan ke slot.'
      : state.tapeStage === 'inserted' ? `Tekan tombol fisik ${['PUTAR BALIK', 'PUTAR', 'SALIN'][state.tapeStep] ?? 'SALIN'} pada pembaca Arsip (${state.tapeStep}/3).`
      : 'Kaset dan salinan tersimpan di pembaca Arsip. Insentif sudah diterima.',
    carried: state.tapeStage === 'carrying' ? 'Kaset backup Server' : null, rewardLabel: 'Rp 20.000 · +6 kewarasan · sekali / shift',
    steps: ['Ambil kaset di Server', 'Masukkan ke pembaca Arsip', 'Tekan PUTAR BALIK → PUTAR → SALIN pada tombol 3D'], outcome: state.tapeStage === 'completed' ? 'Rekaman disalin; tidak mengubah bukti atau keputusan anomali.' : null };
  return { id: 'carbon', title: 'Karbon Serah Terima', stage: state.carbonStage, completed: state.carbonStage === 'completed',
    objective: state.carbonStage === 'waiting' ? 'Ambil formulir berstempel pada ujung kanan meja wawancara HRD.'
      : state.carbonStage === 'blank' ? 'Bawa formulir ke mesin salin pada meja kiri Creative.'
      : state.carbonStage === 'copy' ? 'Pilih baki fisik: AUDIT di Direksi atau LINDUNGI TIM di Rapat. Setelah diserahkan, pilihan tidak dapat diganti pada shift ini.'
      : `Salinan sudah diserahkan; ${state.handoff === 'audit' ? 'tujuan audit Direksi' : state.handoff === 'protect' ? 'tujuan perlindungan tim' : 'tujuan tidak tercatat pada simpanan ini'}. Insentif sudah diterima.`,
    carried: state.carbonStage === 'blank' ? 'Formulir dan stempel HRD' : state.carbonStage === 'copy' ? 'Salinan karbon berstempel' : null,
    rewardLabel: 'Rp 25.000 · +8 kewarasan · sekali / shift', steps: ['Ambil formulir di HRD', 'Buat salinan fisik di Creative', 'Bawa salinan ke salah satu baki: Direksi / Rapat'],
    outcome: state.carbonStage === 'completed' ? `Penyerahan: ${state.handoff === 'audit' ? 'audit' : state.handoff === 'protect' ? 'lindungi tim' : 'tujuan tidak tercatat'}. Penyelamatan rekan tetap harus dilakukan lewat evakuasi.` : null };
}
export function getFieldPuzzlesSummary(state: FieldPuzzlesState): FieldPuzzleSummary[] { return [getFieldPuzzleSummary(state, 'tape'), getFieldPuzzleSummary(state, 'carbon')]; }
export function normalizeFieldPuzzles(value: unknown): FieldPuzzlesState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return createFieldPuzzlesState();
  const input = value as Partial<FieldPuzzlesState>;
  if (input.version !== 1) return createFieldPuzzlesState();
  const state = createFieldPuzzlesState(input.seed);
  if (['waiting', 'carrying', 'inserted', 'completed'].includes(input.tapeStage ?? '')) state.tapeStage = input.tapeStage!;
  if (['waiting', 'blank', 'copy', 'completed'].includes(input.carbonStage ?? '')) state.carbonStage = input.carbonStage!;
  state.handoff = input.handoff === 'audit' || input.handoff === 'protect' ? input.handoff : null;
  // Completion is monotonic: lost/partial redundant flags cannot reopen a paid task.
  if (Array.isArray(input.rewarded) && input.rewarded.includes('tape')) state.tapeStage = 'completed';
  if (Array.isArray(input.rewarded) && input.rewarded.includes('carbon')) state.carbonStage = 'completed';
  if (state.carbonStage !== 'completed') state.handoff = null;
  state.tapeStep = state.tapeStage === 'completed' ? 3 : state.tapeStage === 'inserted' && typeof input.tapeStep === 'number' && Number.isFinite(input.tapeStep) ? Math.max(0, Math.min(2, Math.floor(input.tapeStep))) : 0;
  state.rewarded = (['tape', 'carbon'] as FieldPuzzleId[]).filter((id) => (id === 'tape' ? state.tapeStage : state.carbonStage) === 'completed');
  state.totalBonusRp = state.rewarded.reduce((sum, id) => sum + REWARDS[id], 0); return state;
}
export function serializeFieldPuzzles(state: FieldPuzzlesState): FieldPuzzlesState { return normalizeFieldPuzzles(state); }
