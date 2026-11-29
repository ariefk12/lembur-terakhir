import type { RoomId } from './rooms';

export type RoomActivityId = 'hrd' | 'director' | 'creative' | 'meeting';
export type RoomActivityAnswer = string | string[];
export interface RoomActivityCompletion { choiceId: string; rewardRp: number; clue: string }
export interface RoomActivitiesState {
  floor: number; seed: string;
  records: Record<string, { seed: string; completed: Partial<Record<RoomActivityId, RoomActivityCompletion>> }>;
  totalCompleted: number; totalBonusRp: number;
}
export interface RoomActivityEffect { rewardRp: number; sanityDelta: number; caffeineDelta: number; clue: string }
export interface RoomActivityResult { ok: boolean; completed: boolean; feedback: string; effect?: RoomActivityEffect }
export interface RoomActivityChoice { id: string; label: string; detail?: string; minutes?: number }
export interface RoomActivityChallenge {
  id: RoomActivityId; title: string; kind: 'policy' | 'code' | 'sequence' | 'agenda';
  intro: string; clues: string[]; choices: RoomActivityChoice[]; rewardLabel: string;
  answerLength?: number; budgetMinutes?: number;
}
export const ROOM_ACTIVITIES: Array<{ id: RoomActivityId; room: RoomId; title: string; position: { x: number; z: number }; clue: string }> = [
  { id: 'hrd', room: 'hrd', title: 'Audit Jadwal HRD', position: { x: 12.7, z: -17.45 }, clue: 'Catatan HRD: bantuan rekan baru tersedia setelah permintaan pribadi mereka diselesaikan. Bicara langsung dengan Sari, Raka, dan Bayu.' },
  { id: 'director', room: 'director', title: 'Verifikasi Agenda Direksi', position: { x: 18.1, z: -19.6 }, clue: 'Agenda Direksi: petunjuk brankas dibaca dalam urutan A–B–C. Arsip rahasia berada di sayap timur dekat Bayu.' },
  { id: 'creative', room: 'creative', title: 'Susun Brief Kreatif', position: { x: 23.5, z: -21.6 }, clue: 'Catatan Kreatif: CCTV dan speaker mengikuti daya sektornya. Radio rekan memakai baterai dan tetap bekerja saat blackout.' },
  { id: 'meeting', room: 'meeting', title: 'Tutup Rapat Malam', position: { x: 29, z: -17 }, clue: 'Notulen: pintu tertutup menghentikan pengikut dan patroli. Radio dapat menahan posisi rekan sebelum kamu membuka jalur.' },
];
const definition = (id: RoomActivityId) => ROOM_ACTIVITIES.find((item) => item.id === id)!;
const rewards = (id: RoomActivityId, choice = 'done'): RoomActivityEffect => ({
  rewardRp: id === 'hrd' ? choice === 'rotation' ? 12000 : 6000 : id === 'director' ? 14000 : id === 'creative' ? 10000 : 8000,
  sanityDelta: id === 'hrd' ? choice === 'rotation' ? 2 : 7 : id === 'director' ? 2 : id === 'meeting' ? 3 : 0,
  caffeineDelta: id === 'creative' ? 3 : id === 'meeting' ? 4 : 0,
  clue: definition(id).clue,
});
function randomFor(state: RoomActivitiesState, id: RoomActivityId): () => number {
  const seed = `${state.seed}|room-activities-v14|${state.floor}|${id}`;
  let value = 2166136261;
  for (let i = 0; i < seed.length; i++) value = Math.imul(value ^ seed.charCodeAt(i), 16777619);
  return () => { value = (value + 0x6d2b79f5) | 0; let mix = Math.imul(value ^ value >>> 15, 1 | value); mix ^= mix + Math.imul(mix ^ mix >>> 7, 61 | mix); return ((mix ^ mix >>> 14) >>> 0) / 4294967296; };
}
function shuffle<T>(values: T[], random: () => number): T[] {
  const copy = [...values];
  for (let i = copy.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [copy[i], copy[j]] = [copy[j], copy[i]]; }
  return copy;
}
const workflows = [
  { subject: 'poster pintu darurat', labels: ['Pahami brief', 'Buat sketsa', 'Cek kontras & keterbacaan', 'Ekspor poster'], notes: ['Sketsa dibuat setelah brief disetujui.', 'Kontras diperiksa pada sketsa; ekspor hanya sesudah pemeriksaan.'] },
  { subject: 'pesan audio evakuasi', labels: ['Baca naskah', 'Rekam suara', 'Bersihkan noise', 'Ekspor audio'], notes: ['Rekam setelah membaca naskah; jangan mengubah urutan pesannya.', 'Bersihkan rekaman sebelum ekspor agar instruksi terdengar jelas.'] },
  { subject: 'alur aplikasi absensi', labels: ['Pahami kebutuhan', 'Buat wireframe', 'Uji alur pengguna', 'Simpan prototipe final'], notes: ['Kebutuhan menentukan wireframe.', 'Uji wireframe sebelum menyimpan prototipe final.'] },
];
function scenario(state: RoomActivitiesState, id: RoomActivityId): { challenge: RoomActivityChallenge; solution: string | string[] } {
  const random = randomFor(state, id), title = definition(id).title;
  if (id === 'hrd') {
    const name = ['Dina', 'Yoga', 'Nia'][Math.floor(random() * 3)];
    return { solution: ['rest', 'rotation'], challenge: { id, title, kind: 'policy', intro: `${name} mengajukan revisi jadwal setelah tiga malam lembur. Kedua kebijakan ini sah; pilih prioritasmu untuk shift ini. Keputusan langsung dikunci setelah ditandatangani.`, clues: ['Insentif lebih besar memberi pemulihan lebih kecil. Tidak ada pilihan yang mengurangi resource.'], choices: [{ id: 'rest', label: 'Prioritaskan pemulihan tim', detail: 'Rp 6.000 · +7% kewarasan' }, { id: 'rotation', label: 'Atur rotasi dengan insentif', detail: 'Rp 12.000 · +2% kewarasan' }], rewardLabel: 'Pilih satu kebijakan · sekali per lantai' } };
  }
  if (id === 'director') {
    const digits = Array.from({ length: 3 }, () => String(1 + Math.floor(random() * 9)));
    return { solution: digits.join(''), challenge: { id, title, kind: 'code', intro: 'Lemari agenda terkunci dengan nomor rapat tiga digit. Cocokkan tiga catatan di bawah. Ini nomor agenda lokal, terpisah dari brankas arsip.', clues: [`A · Digit pertama: ${digits[0]} map menunggu tanda tangan.`, `B · Digit kedua: ${digits[1]} revisi anggaran disetujui.`, `C · Digit terakhir: ${digits[2]} divisi menerima salinan.`], choices: [], answerLength: 3, rewardLabel: 'Rp 14.000 · +2% kewarasan' } };
  }
  if (id === 'creative') {
    const workflow = workflows[Math.floor(random() * workflows.length)];
    const ordered = workflow.labels.map((label, index) => ({ id: `work-${index}`, label }));
    return { solution: ordered.map((item) => item.id), challenge: { id, title, kind: 'sequence', intro: `Susun empat tahap untuk ${workflow.subject}. Tekan kartu sesuai urutan; gunakan Reset untuk mulai ulang.`, clues: workflow.notes, choices: shuffle(ordered, random), answerLength: 4, rewardLabel: 'Rp 10.000 · +3% kafein' } };
  }
  const budget = [18, 20, 25][Math.floor(random() * 3)];
  const choices = [{ id: 'blocker', label: 'Putuskan blocker malam ini', detail: 'Keputusan yang dibutuhkan sebelum pulang', minutes: budget - 6 }, { id: 'handoff', label: 'Tetapkan pemilik & tenggat', detail: 'Serah terima setelah keputusan', minutes: 6 }, { id: 'status', label: 'Bacakan seluruh laporan status', detail: 'Bisa dikirim tertulis', minutes: 15 }, { id: 'followup', label: 'Rencanakan rapat tambahan', detail: 'Belum ada keputusan yang dibutuhkan', minutes: 12 }];
  return { solution: ['blocker', 'handoff'], challenge: { id, title, kind: 'agenda', intro: `Sisa waktu rapat hanya ${budget} menit. Pilih agenda yang benar-benar harus dibahas agar semua orang bisa pulang.`, clues: ['Malam ini hanya blocker dan serah terima yang membutuhkan keputusan bersama.', 'Laporan status dikirim tertulis. Rapat lanjutan tidak diperlukan.'], choices: shuffle(choices, random), budgetMinutes: budget, answerLength: 2, rewardLabel: 'Rp 8.000 · +3% kewarasan · +4% kafein' } };
}
export function createRoomActivitiesState(): RoomActivitiesState { return { floor: 0, seed: '', records: {}, totalCompleted: 0, totalBonusRp: 0 }; }
export function beginRoomActivitiesFloor(state: RoomActivitiesState, floor: number, seed: string): void {
  state.floor = Math.max(0, Math.floor(floor));
  const key = String(state.floor), record = state.records[key];
  state.seed = record?.seed ?? seed.slice(0, 128);
  if (!record) state.records[key] = { seed: state.seed, completed: {} };
}
export function getRoomActivityCompletion(state: RoomActivitiesState, id: RoomActivityId): RoomActivityCompletion | null { return state.records[String(state.floor)]?.completed[id] ?? null; }
export function buildRoomActivity(state: RoomActivitiesState, id: RoomActivityId): RoomActivityChallenge { return scenario(state, id).challenge; }
export function submitRoomActivity(state: RoomActivitiesState, id: RoomActivityId, answer: RoomActivityAnswer): RoomActivityResult {
  if (!ROOM_ACTIVITIES.some((item) => item.id === id)) return { ok: false, completed: false, feedback: 'Aktivitas tidak ditemukan.' };
  if (state.floor < 1) return { ok: false, completed: false, feedback: 'Mulai shift sebelum memakai meja divisi.' };
  const existing = getRoomActivityCompletion(state, id);
  if (existing) return { ok: false, completed: true, feedback: 'Sudah diselesaikan di lantai ini. Insentif tidak dapat diklaim ulang.' };
  if (!state.records[String(state.floor)]) beginRoomActivitiesFloor(state, state.floor, state.seed);
  const { challenge, solution } = scenario(state, id);
  let valid = false, choice = 'done';
  if (challenge.kind === 'policy') { valid = typeof answer === 'string' && (solution as string[]).includes(answer); choice = typeof answer === 'string' ? answer : ''; }
  else if (challenge.kind === 'code') valid = typeof answer === 'string' && /^\d{3}$/.test(answer) && answer === solution;
  else if (challenge.kind === 'sequence') valid = Array.isArray(answer) && answer.length === (solution as string[]).length && answer.every((item, index) => item === solution[index]);
  else if (Array.isArray(answer)) {
    const unique = [...new Set(answer)];
    const minutes = unique.reduce((sum, value) => sum + (challenge.choices.find((item) => item.id === value)?.minutes ?? 999), 0);
    valid = unique.length === 2 && unique.length === answer.length && (solution as string[]).every((item) => unique.includes(item)) && minutes <= challenge.budgetMinutes!;
  }
  if (!valid) return { ok: false, completed: false, feedback: challenge.kind === 'code' ? 'Nomor agenda belum cocok. Baca petunjuk A, B, dan C lalu coba lagi.' : challenge.kind === 'agenda' ? 'Pilih keputusan blocker dan serah terima dalam batas waktu. Status bisa dikirim tertulis.' : 'Urutan belum cocok. Periksa catatan brief, lalu susun ulang.', };
  const effect = rewards(id, choice);
  state.records[String(state.floor)].completed[id] = { choiceId: choice, rewardRp: effect.rewardRp, clue: effect.clue };
  state.totalCompleted += 1; state.totalBonusRp += effect.rewardRp;
  return { ok: true, completed: true, feedback: '✓ Aktivitas selesai. Insentif dan catatan ruangan tersimpan untuk lantai ini.', effect };
}
export function normalizeRoomActivities(value: unknown): RoomActivitiesState {
  const state = createRoomActivitiesState();
  if (!value || typeof value !== 'object') return state;
  const input = value as Partial<RoomActivitiesState>;
  state.floor = typeof input.floor === 'number' && Number.isFinite(input.floor) ? Math.max(0, Math.min(99999, Math.floor(input.floor))) : 0;
  state.seed = typeof input.seed === 'string' ? input.seed.slice(0, 128) : '';
  if (input.records && typeof input.records === 'object' && !Array.isArray(input.records)) {
    Object.entries(input.records).slice(0, 10000).forEach(([key, record]) => {
      if (!/^\d{1,5}$/.test(key) || !record || typeof record !== 'object') return;
      const clean: RoomActivitiesState['records'][string] = { seed: typeof record.seed === 'string' ? record.seed.slice(0, 128) : state.seed, completed: {} };
      ROOM_ACTIVITIES.forEach(({ id }) => {
        const item = record.completed?.[id];
        if (!item || typeof item !== 'object' || (id === 'hrd' ? !['rest', 'rotation'].includes(item.choiceId) : item.choiceId !== 'done')) return;
        const effect = rewards(id, item.choiceId);
        clean.completed[id] = { choiceId: item.choiceId, rewardRp: effect.rewardRp, clue: effect.clue };
        state.totalCompleted += 1; state.totalBonusRp += effect.rewardRp;
      });
      state.records[key] = clean;
    });
  }
  if (state.records[String(state.floor)]) state.seed = state.records[String(state.floor)].seed;
  return state;
}
export function serializeRoomActivities(state: RoomActivitiesState): RoomActivitiesState { return normalizeRoomActivities(JSON.parse(JSON.stringify(state))); }
