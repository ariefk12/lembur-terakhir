import type { CrewId } from './crew';
import type { GameMode } from './types';
import type { RoomActivityId } from './room-activities';

export type StoryChapterId = 'arrival' | 'pattern' | 'names' | 'handoff';
export type StoryChoiceId = 'protect_names' | 'share_ledger' | 'share_copy' | 'preserve_source' | 'leave_together' | 'lock_records';
export interface StoryContext {
  helpedCrewIds: string[];
  rescuedCrewIds: string[];
  sanity: number;
  caffeine: number;
  threatActive: boolean;
  caseDecision?: 'undecided' | 'protect' | 'expose';
}
export interface StoryState {
  version: 1;
  floor: number;
  mode: GameMode;
  highestProgress: number;
  clues: Partial<Record<RoomActivityId, { floor: number; choiceId: string }>>;
  choices: Partial<Record<CrewId, StoryChoiceId>>;
  assistsUsed: CrewId[];
  onceKeys: string[];
}
export interface StoryEffect {
  kind: 'choice' | 'assist';
  message: string;
  sanityDelta: number;
  caffeineDelta: number;
  speedBuffSec: number;
}
export interface StoryChapter { id: StoryChapterId; title: string; summary: string; index: number; unlocked: boolean }
export interface StoryClue { id: RoomActivityId; title: string; location: string; body: string[]; collected: boolean; floor?: number }
export interface StoryPerson { id: CrewId; name: string; choiceLabel: string | null; assist: 'locked' | 'ready' | 'used'; assistLabel: string }
export interface StorySummary {
  chapter: StoryChapter;
  chapters: StoryChapter[];
  clues: StoryClue[];
  people: StoryPerson[];
  objective: string;
}
export interface StoryDialogueChoice { id: StoryChoiceId; label: string; detail: string; effectLabel: string }
export interface StoryConversation {
  id: CrewId; name: string; role: string; chapter: StoryChapter;
  paragraphs: string[]; choices: StoryDialogueChoice[]; lockedReason: string | null;
  chosenLabel: string | null;
  assist: { status: 'locked' | 'ready' | 'used'; label: string; detail: string; available: boolean; reason: string };
}
export interface StoryEpilogue { id: 'team' | 'testimony' | 'shelter' | 'unfinished' | 'ordinary'; title: string; paragraphs: string[] }

const IDS: CrewId[] = ['sari', 'raka', 'bayu'];
const ACTIVITY_IDS: RoomActivityId[] = ['hrd', 'director', 'creative', 'meeting'];
const RESCUE_IDS = ['mira', 'anton', 'tia'];
const CHAPTERS = [
  { id: 'arrival' as const, title: 'Sebelum Jam Diganti', summary: 'Catatan jadwal di HRD menyimpan jam kerja yang tidak muncul di laporan resmi. Sari mengenali cara angka itu dihapus.', threshold: 0 },
  { id: 'pattern' as const, title: 'Versi yang Disisakan', summary: 'Brief Creative masih memiliki cap waktu asli. Raka menyimpan salinan agar seseorang tidak bisa menyebut semuanya salah ingat.', threshold: .25 },
  { id: 'names' as const, title: 'Nama di Lampiran', summary: 'Agenda Direksi dan notulen rapat menghubungkan perintah dengan daftar orang yang diminta menanggungnya. Bayu mengingat wajah di balik daftar itu.', threshold: .5 },
  { id: 'handoff' as const, title: 'Serah Terima Sebelum Pagi', summary: 'Bukti sudah memiliki urutan. Sekarang tentukan siapa yang menerima salinannya dan siapa yang harus dipastikan berjalan keluar.', threshold: .75 },
];
const CLUES: Record<RoomActivityId, { title: string; location: string; body: string[] }> = {
  hrd: { title: 'Karbon Jadwal yang Dicoret', location: 'HRD · selesaikan Audit Jadwal', body: [
    'Di bawah jadwal yang baru ditandatangani, kertas karbon masih menampilkan jam pulang asli. Kolom lembur pada salinan untuk karyawan dicoret; pada salinan kedua, angkanya tetap dijumlahkan.',
    'Sebuah paraf kecil bertuliskan S. “Jangan buang karbonnya. Kalau sistem lupa, kertas setidaknya tidak ikut rapat.” Sari mungkin tahu untuk siapa salinan kedua dibuat.',
  ] },
  director: { title: 'Agenda untuk Orang yang Tidak Hadir', location: 'Direksi · selesaikan Verifikasi Agenda', body: [
    'Nomor agenda lokal membuka rapat yang judulnya biasa: penyesuaian kapasitas. Isinya meminta daftar karyawan malam dilampirkan pada laporan efisiensi Proyek Jam Nol.',
    'Kolom persetujuan sudah terisi sebelum peserta rapat masuk. Catatan di tepi halaman meminta Security memastikan “semua nama tetap tersedia”. Ini perintah administratif, bukan petunjuk apakah lantai ini beranomali.',
  ] },
  creative: { title: 'Cap Waktu pada Master Brief', location: 'Creative · selesaikan Susun Brief', body: [
    'Versi final poster evakuasi menghapus kalimat “pulang setelah pekerjaan selesai”. Master brief masih menyimpan kalimat itu, beserta cap waktu dan komentar Raka: “Kata pulang jangan ikut direvisi.”',
    'Ada dua slot penyimpanan: salinan kecil yang dapat dibagikan ke rekan, dan master dengan riwayat lengkap. Keduanya berguna, tetapi cara menyimpannya menentukan siapa yang ikut terbaca dalam bukti.',
  ] },
  meeting: { title: 'Notulen yang Tidak Jadi Dihapus', location: 'Rapat · selesaikan Tutup Rapat Malam', body: [
    'Saat agenda yang tidak perlu dicoret, satu keputusan lama terlihat di baliknya: orang terakhir di gedung bertanggung jawab atas semua pekerjaan yang belum diserahkan.',
    'Bayu membubuhkan catatan: “Serah terima harus menyebut penerima, bukan menyisakan satu orang.” Di bawahnya ada tiga nama divisi utara: Mira, Anton, dan Tia. Mereka harus dikabari langsung; laporan tidak akan mengantar siapa pun melewati koridor.',
  ] },
};
interface PersonDef {
  name: string; role: string; chapter: number; required: RoomActivityId[];
  intro: string; waiting: string; after: string;
  choices: Array<StoryDialogueChoice & { effect: Omit<StoryEffect, 'kind' | 'message'> }>;
  assistLabel: string; assistDetail: string; assistEffect: Omit<StoryEffect, 'kind' | 'message'>;
}
const PEOPLE: Record<CrewId, PersonDef> = {
  sari: {
    name: 'Mbak Sari', role: 'Finance · Pemegang Salinan Kedua', chapter: 0, required: ['hrd'],
    intro: 'Angka di karbon itu benar. Yang salah hanya kesimpulan laporan: katanya tidak ada orang yang kehilangan waktu. Aku simpan satu salinan karena besok mereka bisa meminta kita membuktikan malam ini pernah terjadi.',
    waiting: 'Periksa jadwal di HRD dulu. Aku tidak mau menuduh berdasarkan ingatan yang sudah ditambal kopi saset.',
    after: 'Keputusanmu sudah kutulis di map, bukan di grup kantor. Salinan dan nama orang punya akibat yang berbeda saat pagi datang.',
    choices: [
      { id: 'protect_names', label: 'Tutup identitas rekan pada salinan', detail: 'Simpan bukti kerja, lindungi lampiran nama. Pilihan ini memihak perlindungan tim pada serah terima akhir.', effectLabel: '+5 kewarasan', effect: { sanityDelta: 5, caffeineDelta: 0, speedBuffSec: 0 } },
      { id: 'share_ledger', label: 'Siapkan pembukuan untuk jalur audit', detail: 'Sari menyiapkan alur angkanya agar kesaksian dapat diperiksa. Keputusan audit tercatat pada akhir shift.', effectLabel: '+2 kewarasan · +4 kafein', effect: { sanityDelta: 2, caffeineDelta: 4, speedBuffSec: 0 } },
    ],
    assistLabel: 'Tarik napas bersama', assistDetail: 'Sari memandumu menenangkan diri. +18 kewarasan, sekali dalam shift ini.',
    assistEffect: { sanityDelta: 18, caffeineDelta: 0, speedBuffSec: 0 },
  },
  raka: {
    name: 'Raka', role: 'Creative · Penjaga Versi Asli', chapter: 1, required: ['creative'],
    intro: 'Master ini lebih tua daripada pengumuman yang sekarang diputar gedung. Aku tidak tahu siapa yang pertama menghapus kata pulang. Aku tahu kita masih bisa memilih salinan mana yang tidak ikut hilang.',
    waiting: 'Ada master brief di Creative. Bereskan alurnya dulu; versi final yang beredar hanya menyimpan kalimat yang disukai atasan.',
    after: 'Sudah kusimpan sesuai keputusanmu. Nama file-nya sekarang SERAH_TERIMA, tanpa FINAL_FIX di belakang. Biar ada sesuatu yang benar-benar selesai malam ini.',
    choices: [
      { id: 'share_copy', label: 'Bagikan salinan ke para saksi', detail: 'Rekan memegang salinan yang sama. Bersama pembukuan Sari, ini memperkuat jalur kesaksian pada epilog.', effectLabel: '+3 kewarasan · +5 kafein', effect: { sanityDelta: 3, caffeineDelta: 5, speedBuffSec: 0 } },
      { id: 'preserve_source', label: 'Amankan master dan jejak perubahan', detail: 'Pertahankan sumber asli, batasi penyebaran identitas. Jejak penyimpanan ini muncul pada serah terima akhir.', effectLabel: '+6 kewarasan', effect: { sanityDelta: 6, caffeineDelta: 0, speedBuffSec: 0 } },
    ],
    assistLabel: 'Bekal kopi cadangan', assistDetail: 'Raka menyerahkan kopi yang disisihkan. +22 kafein, sekali dalam shift ini.',
    assistEffect: { sanityDelta: 0, caffeineDelta: 22, speedBuffSec: 0 },
  },
  bayu: {
    name: 'Pak Bayu', role: 'Security · Penutup Daftar Piket', chapter: 2, required: ['director', 'meeting'],
    intro: 'Saya pernah diminta menjaga daftar, lalu lupa melihat siapa yang belum keluar. Agenda Direksi dan notulen itu satu rangkaian. Malam ini kita bisa menutupnya dengan nama penerima yang jelas.',
    waiting: 'Cocokkan agenda Direksi dengan notulen ruang Rapat. Satu lembar berisi perintah, lembar lainnya menunjukkan siapa yang ditinggal memikulnya.',
    after: 'Saya pegang keputusan itu. Pintu tetap harus dibuka dan rekan tetap perlu ditemui. Tidak ada tanda tangan yang bisa menggantikan langkah mereka.',
    choices: [
      { id: 'leave_together', label: 'Dahulukan orang sampai titik kumpul', detail: 'Bayu menyiapkan jalur. Jika Mira, Anton, dan Tia benar-benar diselamatkan, rencana ini menjadi akhir cerita bersama.', effectLabel: '+5 kewarasan · gerak ringan 6 detik', effect: { sanityDelta: 5, caffeineDelta: 0, speedBuffSec: 6 } },
      { id: 'lock_records', label: 'Tetapkan penerima bukti yang bertanggung jawab', detail: 'Serah terima dokumen memiliki penerima resmi. Pilihan ini mendukung jalur audit; keselamatan rekan tetap dihitung terpisah.', effectLabel: '+2 kewarasan · +8 kafein', effect: { sanityDelta: 2, caffeineDelta: 8, speedBuffSec: 0 } },
    ],
    assistLabel: 'Pandu jalur singkat', assistDetail: 'Bayu memberi aba-aba jalur. +8 kewarasan dan gerak ringan 12 detik; tetap berjalan sendiri, sekali dalam shift ini.',
    assistEffect: { sanityDelta: 8, caffeineDelta: 0, speedBuffSec: 12 },
  },
};
const DEFAULT_CONTEXT: StoryContext = { helpedCrewIds: [], rescuedCrewIds: [], sanity: 100, caffeine: 100, threatActive: false };
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const record = (value: unknown): value is Record<string, any> => value !== null && typeof value === 'object' && !Array.isArray(value);
const chapterIndex = (state: StoryState) => CHAPTERS.reduce((index, chapter, next) => state.highestProgress >= chapter.threshold ? next : index, 0);
const chosen = (state: StoryState, id: CrewId) => PEOPLE[id].choices.find((choice) => choice.id === state.choices[id]);
const distressed = (ctx: StoryContext) => ctx.threatActive === true || (finite(ctx.sanity) && ctx.sanity <= 45) || (finite(ctx.caffeine) && ctx.caffeine <= 35);
function ready(state: StoryState, id: CrewId, ctx: StoryContext): 'locked' | 'ready' | 'used' {
  if (state.assistsUsed.includes(id)) return 'used';
  return chosen(state, id) && ctx.helpedCrewIds.includes(id) ? 'ready' : 'locked';
}
function choiceUnlocked(state: StoryState, id: CrewId): boolean {
  return state.floor >= 1 && chapterIndex(state) >= PEOPLE[id].chapter && PEOPLE[id].required.every((clue) => Boolean(state.clues[clue]));
}
function keys(state: StoryState): string[] {
  return [...ACTIVITY_IDS.filter((id) => state.clues[id]).map((id) => `clue:${id}`),
    ...IDS.filter((id) => state.choices[id]).map((id) => `choice:${id}`), ...state.assistsUsed.map((id) => `assist:${id}`)];
}
export function createStoryState(): StoryState { return { version: 1, floor: 0, mode: 'normal', highestProgress: 0, clues: {}, choices: {}, assistsUsed: [], onceKeys: [] }; }
export function beginStoryFloor(state: StoryState, options: { floor: number; mode: GameMode }): void {
  if (!finite(options.floor) || options.floor < 1 || !['normal', 'sprint', 'daily', 'endless'].includes(options.mode)) return;
  state.floor = Math.floor(options.floor); state.mode = options.mode;
  const start = options.mode === 'sprint' ? 6 : options.mode === 'daily' ? 8 : 13;
  const progress = options.mode === 'endless' ? (state.floor - 1) / 8 : (start - state.floor) / (start - 1);
  state.highestProgress = Math.max(state.highestProgress, Math.max(0, Math.min(1, progress)));
}
export function recordStoryActivity(state: StoryState, id: RoomActivityId, choiceId = 'done', sourceFloor = state.floor): boolean {
  if (state.floor < 1 || !ACTIVITY_IDS.includes(id) || state.clues[id] || state.onceKeys.includes(`clue:${id}`)
    || (id === 'hrd' ? !['rest', 'rotation', 'done'].includes(choiceId) : choiceId !== 'done')) return false;
  const foundFloor = finite(sourceFloor) ? Math.max(1, Math.min(1_000_000, Math.floor(sourceFloor))) : state.floor;
  state.clues[id] = { floor: foundFloor, choiceId }; state.onceKeys = keys(state); return true;
}
export function chooseStoryOption(state: StoryState, id: CrewId, option: StoryChoiceId, _ctx: StoryContext = DEFAULT_CONTEXT): StoryEffect | null {
  if (!IDS.includes(id) || state.choices[id] || state.onceKeys.includes(`choice:${id}`) || !choiceUnlocked(state, id)) return null;
  const choice = PEOPLE[id].choices.find((entry) => entry.id === option); if (!choice) return null;
  state.choices[id] = choice.id; state.onceKeys = keys(state);
  return { kind: 'choice', message: `${PEOPLE[id].name}: keputusan “${choice.label}” dicatat untuk shift ini.`, ...choice.effect };
}
export function useStoryAssist(state: StoryState, id: CrewId, ctx: StoryContext = DEFAULT_CONTEXT): StoryEffect | null {
  if (!IDS.includes(id) || state.floor < 1 || ready(state, id, ctx) !== 'ready' || !distressed(ctx) || state.onceKeys.includes(`assist:${id}`)) return null;
  state.assistsUsed.push(id); state.onceKeys = keys(state);
  return { kind: 'assist', message: `${PEOPLE[id].name} membantu: ${PEOPLE[id].assistLabel}. Bantuan daruratnya sudah dipakai pada shift ini.`, ...PEOPLE[id].assistEffect };
}
export function getStorySummary(state: StoryState, ctx: StoryContext = DEFAULT_CONTEXT): StorySummary {
  const index = chapterIndex(state);
  const chapters = CHAPTERS.map((chapter, next) => ({ id: chapter.id, title: chapter.title, summary: next <= index ? chapter.summary : '', index: next, unlocked: next <= index }));
  const clues = ACTIVITY_IDS.map((id) => ({ id, title: CLUES[id].title, location: CLUES[id].location,
    body: state.clues[id] ? [...CLUES[id].body] : [], collected: Boolean(state.clues[id]), floor: state.clues[id]?.floor }));
  const people = IDS.map((id) => ({ id, name: PEOPLE[id].name, choiceLabel: chosen(state, id)?.label ?? null, assist: ready(state, id, ctx), assistLabel: PEOPLE[id].assistLabel }));
  const nextClue = ACTIVITY_IDS.find((id) => !state.clues[id]);
  const nextPerson = IDS.find((id) => !state.choices[id] && choiceUnlocked(state, id));
  const objective = nextPerson ? `Bicarakan temuan dengan ${PEOPLE[nextPerson].name} secara langsung.`
    : nextClue ? `Lengkapi aktivitas ${CLUES[nextClue].location}.`
    : IDS.some((id) => !state.choices[id]) ? 'Lanjutkan shift; pembicaraan berikutnya terbuka bersama bab cerita.'
    : 'Keputusan tersimpan. Antar rekan yang masih menunggu dan selesaikan shift untuk membaca serah terima akhirnya.';
  return { chapter: chapters[index], chapters, clues, people, objective };
}
export function getStoryConversation(state: StoryState, id: CrewId, ctx: StoryContext = DEFAULT_CONTEXT): StoryConversation | null {
  if (!IDS.includes(id)) return null;
  const person = PEOPLE[id], unlocked = choiceUnlocked(state, id), selected = chosen(state, id);
  const status = ready(state, id, ctx), emergency = distressed(ctx);
  const missing = person.required.filter((clue) => !state.clues[clue]).map((clue) => CLUES[clue].location);
  const lockedReason = selected || unlocked ? null : missing.length ? `Temukan catatan melalui ${missing.join(' dan ')}.` : `Pembicaraan ini terbuka pada bab ${person.chapter + 1}; lanjutkan perjalanan shift.`;
  return { id, name: person.name, role: person.role, chapter: getStorySummary(state, ctx).chapter,
    paragraphs: [selected ? person.after : unlocked ? person.intro : person.waiting],
    choices: unlocked && !selected ? person.choices.map(({ effect: _effect, ...choice }) => ({ ...choice })) : [],
    lockedReason, chosenLabel: selected?.label ?? null,
    assist: { status, label: person.assistLabel, detail: person.assistDetail, available: status === 'ready' && emergency,
      reason: status === 'used' ? 'Sudah dipakai sekali pada shift ini.' : status === 'locked' ? 'Selesaikan bantuan pribadi rekan ini dan catat satu keputusan percakapan terlebih dahulu.'
        : emergency ? 'Bisa dipakai sekarang.' : 'Disimpan untuk kondisi terdesak: kewarasan ≤45, kafein ≤35, atau sedang dikejar.' } };
}
export function getStoryEpilogue(state: StoryState, ctx: StoryContext = DEFAULT_CONTEXT): StoryEpilogue {
  const rescued = [...new Set(ctx.rescuedCrewIds)].filter((id) => RESCUE_IDS.includes(id));
  const allClues = ACTIVITY_IDS.every((id) => state.clues[id]), allChoices = IDS.every((id) => state.choices[id]);
  const rescueLine = rescued.length === 3 ? 'Mira, Anton, dan Tia benar-benar mencapai titik kumpul. Nama mereka ditutup sebagai orang yang pulang, bukan kapasitas yang masih tersedia.'
    : rescued.length ? `${rescued.map((id) => ({ mira: 'Mira', anton: 'Anton', tia: 'Tia' })[id as 'mira']).join(', ')} mencapai titik kumpul. Nama rekan yang belum dievakuasi tetap menjadi baris terbuka pada serah terima.`
      : 'Tidak ada evakuasi yang tercatat. Berkas boleh tiba di lobi, tetapi cerita ini tidak menganggap tanda tangan sebagai bukti bahwa semua orang sudah aman.';
  if (allClues && allChoices && rescued.length === 3 && state.choices.bayu === 'leave_together') return {
    id: 'team', title: 'Nama-nama di Dalam Lift', paragraphs: [
      'Sari memasukkan karbon jadwal ke map, Raka menyimpan versi asli, dan Bayu menutup daftar piket setelah menghitung orang. Empat catatan divisi akhirnya menjadi satu serah terima yang memiliki penerima.', rescueLine,
      state.choices.sari === 'protect_names' ? 'Lampiran identitas tetap tertutup. Bukti dibawa tanpa menjadikan rekan sebagai lampiran pengorbanan berikutnya.' : 'Pembukuan dibawa ke jalur audit bersama para saksi. Angka efisiensi kini harus menjelaskan orang-orang yang tadinya disembunyikan.',
    ],
  };
  if (allClues && ((state.choices.sari === 'share_ledger' && state.choices.raka === 'share_copy') || ctx.caseDecision === 'expose')) return {
    id: 'testimony', title: 'Salinan yang Sampai Pagi', paragraphs: ['Pembukuan, cap waktu, agenda, dan notulen membentuk alur yang dapat diperiksa. Salinan yang dibagikan membuat keberatan ini tidak lagi bergantung pada satu ingatan yang kelelahan.', rescueLine,
      state.choices.bayu === 'lock_records' ? 'Bayu menulis nama penerima bukti sebelum menutup map. Rapat berikutnya tidak bisa mengaku dokumennya tidak pernah diserahkan.' : 'Jalur audit mendapat bukti. Keselamatan rekan tetap menjadi pekerjaan tersendiri; laporan tidak menggantikannya.'],
  };
  if (state.choices.sari === 'protect_names' || state.choices.raka === 'preserve_source' || (allClues && ctx.caseDecision === 'protect')) return {
    id: 'shelter', title: 'Sumber yang Tidak Ikut Dihapus', paragraphs: ['Master dan identitas disimpan dengan batas yang kamu pilih. Besok masih ada pekerjaan untuk membongkar Jam Nol, tetapi malam ini seseorang memegang sumber aslinya.', rescueLine,
      'Perlindungan bukan berarti melupakan. Sari memberi tanggal pada map agar kalimat “tidak pernah terjadi” memiliki sesuatu untuk dibantah.'],
  };
  if (Object.keys(state.clues).length || Object.keys(state.choices).length) return {
    id: 'unfinished', title: 'Map Serah Terima yang Masih Terbuka', paragraphs: [`${Object.keys(state.clues).length} dari empat catatan divisi disimpan. Beberapa hubungan belum sempat dibicarakan; serah terima ini tidak mengarang keputusan yang belum kamu ambil.`, rescueLine],
  };
  return { id: 'ordinary', title: 'Pagi Tanpa Lampiran', paragraphs: ['Shift selesai melalui jalan yang kamu pilih. Rangkaian catatan divisi belum disentuh; cerita Jam Nol tetap dapat dicari pada shift berikutnya.', rescueLine] };
}

export function normalizeStoryState(value: unknown): StoryState {
  const state = createStoryState(); if (!record(value) || value.version !== 1) return state;
  state.floor = finite(value.floor) ? Math.max(0, Math.min(1_000_000, Math.floor(value.floor))) : 0;
  state.mode = ['normal', 'sprint', 'daily', 'endless'].includes(value.mode) ? value.mode : 'normal';
  state.highestProgress = finite(value.highestProgress) ? Math.max(0, Math.min(1, value.highestProgress)) : 0;
  if (record(value.clues)) for (const id of ACTIVITY_IDS) {
    const clue = value.clues[id];
    if (record(clue) && finite(clue.floor) && clue.floor >= 1 && clue.floor <= 1_000_000
      && (id === 'hrd' ? ['rest', 'rotation', 'done'].includes(clue.choiceId) : clue.choiceId === 'done')) state.clues[id] = { floor: Math.floor(clue.floor), choiceId: clue.choiceId };
  }
  if (record(value.choices)) for (const id of IDS) {
    if (PEOPLE[id].choices.some((choice) => choice.id === value.choices[id]) && choiceUnlocked(state, id)) state.choices[id] = value.choices[id];
  }
  if (Array.isArray(value.assistsUsed)) state.assistsUsed = IDS.filter((id) => value.assistsUsed.includes(id) && state.choices[id]);
  state.onceKeys = keys(state); return state;
}
export function serializeStoryState(state: StoryState): StoryState { return normalizeStoryState(state); }
