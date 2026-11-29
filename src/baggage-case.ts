import type { EpisodeDifficulty } from './episode';
import {
  BAGGAGE_BAGS, BAGGAGE_PATHS, BAGGAGE_POINTS, BAGGAGE_RACKS, BAGGAGE_RECOVERY,
  BAGGAGE_RINI_PATH, BAGGAGE_GHOST_SPAWN, baggagePathLength, baggagePathPoint, baggageWalkable,
  type BaggageBagId, type BaggageBeltPath, type BaggagePoint, type BaggageRoute,
} from './baggage-config';

export type { BaggageBagId, BaggageBeltPath, BaggagePoint, BaggageRoute } from './baggage-config';
export type { BagId } from './baggage-config';
export type BaggageLocation = 'carried' | 'floor' | 'rack' | 'belt' | 'scale' | 'delivered';
export interface BaggageItem extends BaggagePoint {
  location: BaggageLocation;
  yaw: number;
  inspected: boolean;
  weighed: boolean;
  bottomOpen: boolean;
  belt: { path: BaggageBeltPath; distance: number } | null;
  rack: 'A' | 'B' | 'intake' | null;
}
export interface BaggageCaseState {
  version: 1;
  active: boolean;
  seed: string;
  difficulty: EpisodeDifficulty;
  returnTo: 'home' | 'terminal';
  elapsed: number;
  started: boolean;
  manifest: boolean;
  demo: boolean;
  demoDistance: number;
  taught: boolean;
  gateOpen: boolean;
  staffOpen: boolean;
  beltRunning: boolean;
  route: BaggageRoute;
  bags: Record<BaggageBagId, BaggageItem>;
  selected: BaggageBagId | null;
  scaleBag: BaggageBagId | null;
  claim: boolean;
  restored: boolean;
  ending: 'rini' | 'clerk' | null;
  finished: boolean;
  receiptRead: boolean;
  recipientDistance: number;
  hints: number;
  caught: number;
  lastAction: string;
  ghost: BaggagePoint & { mode: 'idle' | 'follow' | 'warning' | 'recover' | 'settled'; age: number; recovery: number; warningLeft: number };
}
export type BaggageState = BaggageCaseState;
export type BaggageAction =
  | { kind: 'pickup' | 'inspect' | 'rotate' | 'place_belt' | 'place_scale' | 'return_belt' | 'open_bottom'; bag: BaggageBagId }
  | { kind: 'drop'; point: BaggagePoint }
  | { kind: 'switch'; route: BaggageRoute }
  | { kind: 'manifest' | 'demo' | 'observe_demo' | 'gate' | 'staff_latch' | 'toggle_belt' | 'restore_label' | 'deliver_rini' | 'deliver_clerk' | 'receipt' | 'hint' };
export interface BaggageEvidence { id: string; title: string; note: string }
export interface BaggageEffect {
  ok: boolean;
  message: string;
  evidence?: BaggageEvidence;
  cue?: 'bell' | 'warning' | 'calm' | 'switch' | 'receipt';
  caught?: boolean;
  recovery?: typeof BAGGAGE_RECOVERY;
  sanityPenalty?: number;
}
export interface BaggageSenses {
  active: boolean;
  player: BaggagePoint & { yaw?: number };
}
const BAG_IDS: BaggageBagId[] = ['circle', 'triangle', 'blank'];
const BELT_SPEED = 1.8;
export const BAGGAGE_MANIFEST_TEXT = 'MANIFEST TITIPAN\n○ 01 · Pak Joko · 5 kg · Rak A\n△ 02 · Bu Sari · 8 kg · Rak B\n□ 03 · Rini · 7 kg · Rak B\nCap petugas berada di gagang. Timbang koper untuk mencocokkan catatan. Selisih berat dapat menunjukkan barang di bawah dasar koper.\nJalur A dan B bertemu lintasan balik. Salah kirim dikembalikan ke ujung masuk.';
export const BAGGAGE_CLAIM_TEXT = 'BUKTI KLAIM RINI · □ 03\nKoper utama 7 kg. Buku kesaksian 2 kg disimpan di bawah dasar ganda. Total ketika dititipkan 9 kg.\n“Jika namaku kembali hilang dari label, cocokkan cap kotak dan selisih beratnya. Tolong bawa buku ini ikut pulang.”';

export function createBaggageCase(seed = 'BAGASI-TANPA-PEMILIK', difficulty: EpisodeDifficulty = 'story'): BaggageCaseState {
  const bags = Object.fromEntries(BAG_IDS.map(id => [id, {
    ...BAGGAGE_BAGS[id].start, location: id === 'blank' ? 'rack' : 'floor', yaw: 0,
    inspected: false, weighed: false, bottomOpen: false, belt: null, rack: id === 'blank' ? 'B' : null,
  }])) as Record<BaggageBagId, BaggageItem>;
  return {
    version: 1, active: true, seed: seed.slice(0, 80), difficulty, returnTo: 'home',
    elapsed: 0, started: false, manifest: false, demo: false, demoDistance: 0, taught: false,
    gateOpen: false, staffOpen: false, beltRunning: false, route: 'A', bags, selected: null, scaleBag: null,
    claim: false, restored: false, ending: null, finished: false, receiptRead: false, recipientDistance: 0,
    hints: 0, caught: 0, lastAction: '', ghost: { ...BAGGAGE_GHOST_SPAWN, mode: 'idle', age: 0, recovery: 0, warningLeft: 0 },
  };
}
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const isBagId = (value: unknown): value is BaggageBagId => BAG_IDS.includes(value as BaggageBagId);
const samePoint = (a: BaggagePoint, b: BaggagePoint) => Math.hypot(a.x - b.x, a.z - b.z) < .025;
export function normalizeBaggageCase(raw: unknown): BaggageCaseState | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as BaggageCaseState;
  const flags = ['active', 'started', 'manifest', 'demo', 'taught', 'gateOpen', 'staffOpen', 'beltRunning', 'claim', 'restored', 'finished', 'receiptRead'] as const;
  if (s.version !== 1 || !flags.every(key => typeof s[key] === 'boolean')
    || typeof s.seed !== 'string' || s.seed.length > 80 || !['explore', 'story', 'hard'].includes(s.difficulty)
    || !['home', 'terminal'].includes(s.returnTo) || !['A', 'B'].includes(s.route)
    || ![s.elapsed, s.demoDistance, s.recipientDistance].every(finite) || s.elapsed < 0 || s.elapsed > 1e8 || s.demoDistance < 0 || s.demoDistance > 1000 || s.recipientDistance < 0 || s.recipientDistance > baggagePathLength(BAGGAGE_RINI_PATH)
    || !(s.selected === null || isBagId(s.selected)) || !(s.scaleBag === null || isBagId(s.scaleBag))
    || !(s.ending === null || s.ending === 'rini' || s.ending === 'clerk')
    || !Number.isSafeInteger(s.hints) || s.hints < 0 || s.hints > 3 || !Number.isSafeInteger(s.caught) || s.caught < 0
    || typeof s.lastAction !== 'string' || s.lastAction.length > 300 || !s.bags || !s.ghost) return null;
  let carried = 0, onScale = 0, delivered = 0;
  const occupiedRacks = new Set<string>();
  for (const id of BAG_IDS) {
    const bag = s.bags[id];
    if (!bag || !['carried', 'floor', 'rack', 'belt', 'scale', 'delivered'].includes(bag.location)
      || ![bag.x, bag.z, bag.yaw].every(finite) || Math.abs(bag.yaw) > Math.PI * 2 + .01 || !baggageWalkable(bag)
      || !['inspected', 'weighed', 'bottomOpen'].every(key => typeof bag[key as keyof BaggageItem] === 'boolean')
      || !(bag.rack === null || ['A', 'B', 'intake'].includes(bag.rack))) return null;
    if (bag.location === 'carried') carried++;
    if (bag.location === 'scale') {
      onScale++;
      if (s.scaleBag !== id || !bag.weighed || !samePoint(bag, BAGGAGE_POINTS.scale)) return null;
    }
    if (bag.location === 'delivered') {
      delivered++;
      if (id !== 'blank' || !s.finished) return null;
    }
    if (bag.location === 'belt') {
      if (!bag.belt || !Object.prototype.hasOwnProperty.call(BAGGAGE_PATHS, bag.belt.path) || !finite(bag.belt.distance)
        || bag.belt.distance < 0 || bag.belt.distance > baggagePathLength(BAGGAGE_PATHS[bag.belt.path]) + .001
        || !samePoint(bag, baggagePathPoint(BAGGAGE_PATHS[bag.belt.path], bag.belt.distance))) return null;
    } else if (bag.belt !== null) return null;
    if (bag.location === 'rack') {
      if (!bag.rack || occupiedRacks.has(bag.rack) || !samePoint(bag, BAGGAGE_RACKS[bag.rack])) return null;
      occupiedRacks.add(bag.rack);
    } else if (bag.rack !== null) return null;
    if (bag.bottomOpen && (id !== 'blank' || !s.claim || !bag.weighed || !bag.inspected)) return null;
  }
  const g = s.ghost;
  if (carried > 1 || onScale > 1 || delivered > 1 || onScale !== (s.scaleBag === null ? 0 : 1)
    || ![g.x, g.z, g.age, g.recovery, g.warningLeft].every(finite) || !baggageWalkable(g)
    || g.age < 0 || g.age > 1e8 || g.recovery < 0 || g.recovery > 8 || g.warningLeft < 0 || g.warningLeft > 4
    || !['idle', 'follow', 'warning', 'recover', 'settled'].includes(g.mode)
    || s.manifest && !s.started || s.demo && !s.started || s.taught && !s.demo || s.gateOpen && !s.taught || s.claim && (!s.manifest || !s.bags.blank.bottomOpen)
    || s.restored && !s.claim || s.finished !== (s.ending !== null) || s.finished && (!s.restored || delivered !== 1)
    || s.receiptRead && !s.finished || s.restored && g.mode !== 'settled' || g.mode === 'settled' && !s.restored) return null;
  return structuredClone(s);
}

export function carriedBaggage(s: BaggageCaseState): BaggageBagId | null {
  return BAG_IDS.find(id => s.bags[id].location === 'carried') ?? null;
}
export function bagPosition(s: BaggageCaseState, id: BaggageBagId): BaggagePoint {
  const bag = s.bags[id];
  return bag.belt ? baggagePathPoint(BAGGAGE_PATHS[bag.belt.path], bag.belt.distance) : { x: bag.x, z: bag.z };
}
export function baggageLabel(s: BaggageCaseState, id: BaggageBagId): string {
  const definition = BAGGAGE_BAGS[id];
  return `${definition.stamp} · ${id === 'blank' && !s.restored ? 'Nama terhapus' : definition.owner}`;
}
export function baggageReceipt(s: BaggageCaseState): string {
  if (!s.finished) return 'Tanda terima akan ditulis setelah koper □ 03 diserahkan.';
  return s.ending === 'rini'
    ? 'TANDA TERIMA · □ 03\nRini menerima koper dan buku kesaksian. Berat total 9 kg. Penerima berjalan membawa barangnya menuju pintu ruang tunggu. Nama RINI kembali pada label.'
    : 'TANDA TERIMA TITIPAN · □ 03\nPetugas menerima koper 9 kg atas nama Rini. Koper disegel pada rak titipan loket. Buku kesaksian tetap di dalam dasar koper. Bukti penjemputan dapat dibaca kembali.';
}
function yes(s: BaggageCaseState, message: string, evidence?: BaggageEvidence): BaggageEffect {
  s.lastAction = message.slice(0, 300);
  return { ok: true, message, evidence };
}
const no = (message: string): BaggageEffect => ({ ok: false, message });
function relocate(s: BaggageCaseState, id: BaggageBagId, location: BaggageLocation, point: BaggagePoint): void {
  if (s.scaleBag === id) s.scaleBag = null;
  Object.assign(s.bags[id], point, { location, belt: null, rack: null });
}
function startBelt(s: BaggageCaseState, id: BaggageBagId, path: BaggageBeltPath): void {
  relocate(s, id, 'belt', BAGGAGE_PATHS[path][0]);
  s.bags[id].belt = { path, distance: 0 };
}
function occupied(s: BaggageCaseState, point: BaggagePoint, except: BaggageBagId): boolean {
  return BAG_IDS.some(id => id !== except && s.bags[id].location !== 'carried'
    && Math.hypot(s.bags[id].x - point.x, s.bags[id].z - point.z) < .85);
}
export function bagAction(s: BaggageCaseState, action: BaggageAction, context: { player?: BaggagePoint } = {}): BaggageEffect {
  if (!s.active) return no('Lanjutkan bab Bagasi Tanpa Pemilik untuk memakai barangnya.');
  const id = 'bag' in action ? action.bag : null;
  if (id !== null && !isBagId(id)) return no('Koper belum dikenali.');
  const bag = id ? s.bags[id] : null;
  if (action.kind === 'manifest') {
    s.started = true; s.manifest = true;
    return yes(s, BAGGAGE_MANIFEST_TEXT, { id: 'baggage_manifest26', title: 'Manifest Penitipan Terminal', note: BAGGAGE_MANIFEST_TEXT });
  }
  if (action.kind === 'hint') {
    s.hints = Math.min(3, s.hints + 1);
    return yes(s, s.hints === 1 ? baggageObjective(s).detail : s.hints === 2
      ? 'Intip contoh di teralis, ubah wesel A/B untuk mengalihkan koper kosong, lalu bawa kandidat ke timbangan loket. Cocokkan cap dan berat dengan manifest.'
      : 'Koper □ 03 tercatat 7 kg dan timbangan menunjukkan 9 kg. Periksa labelnya, buka dasar ganda, baca bukti klaim, lalu pulihkan nama Rini di meja manifest.');
  }
  if (action.kind === 'demo') {
    if (s.taught) return yes(s, 'Aturan sudah tercatat. Penunggu mengikuti koper □ 03 selama labelnya kosong. Pakai wesel untuk menjauhkannya.');
    if (s.demo) return yes(s, 'Koper kosong sedang bergerak di balik teralis. Perhatikan petugas yang mengikutinya.');
    if (s.bags.blank.location !== 'rack' || s.bags.blank.rack !== 'B') return no('Koper contoh belum berada pada rak B.');
    s.started = true; s.demo = true; s.beltRunning = true; s.demoDistance = 0; s.ghost.mode = 'follow'; s.ghost.age = 0;
    startBelt(s, 'blank', 'demo');
    return { ...yes(s, 'Koper □ 03 bergerak di balik teralis yang tertutup. Petugas mengikuti koper itu. Hadapi sosoknya dan perhatikan sampai koper melewati tanda pertama.'), cue: 'bell' };
  }
  if (action.kind === 'observe_demo') {
    if (!s.demo || s.demoDistance < 2) return no('Perhatikan gerak koper dan petugas di balik teralis sebentar lagi.');
    s.taught = true;
    return yes(s, 'Penunggu terikat pada koper berlabel kosong. Ban dan wesel dapat membawanya menjauh. Kait teralis kini boleh dibuka.', { id: 'baggage_rule26', title: 'Penunggu Mengikuti Koper', note: 'Dari balik teralis tertutup, aku melihat sosok mengikuti koper □ 03. Ia mencari koper kosong, termasuk ketika barang itu bergerak melalui wesel.' });
  }
  if (action.kind === 'gate') {
    if (!s.taught) return no('Amati contoh koper di balik teralis sebelum membuka kait ruang sortir.');
    s.gateOpen = true;
    return yes(s, 'Teralis ruang sortir terbuka. Jalur ban A dan B menuju dua rak gudang. Pemain dapat menyeberang ketika koper kosong membawa penunggu menjauh.');
  }
  if (action.kind === 'staff_latch') {
    s.staffOpen = true;
    return yes(s, 'Kait pintu staf terlepas. Gudang kini tersambung ke koridor staf dan peron. Jalan ini dapat dipakai dari kedua arah.');
  }
  if (action.kind === 'switch') {
    if (!['A', 'B'].includes(action.route)) return no('Jalur wesel belum dikenali.');
    s.route = action.route;
    return { ...yes(s, `Wesel mengarah ke ${action.route}. Koper memilih cabang ketika mencapai percabangan. Cap ○ 01 menuju A, △ 02 dan □ 03 menuju B.`), cue: 'switch' };
  }
  if (action.kind === 'toggle_belt') {
    s.beltRunning = !s.beltRunning;
    return { ...yes(s, s.beltRunning ? 'Ban berjalan. Koper mengikuti jalur wesel saat mencapai cabang.' : 'Ban berhenti. Koper tetap berada pada posisinya. Penunggu menunggu di dekat barang kosong.'), cue: 'switch' };
  }
  if (action.kind === 'pickup' && bag && id) {
    if (bag.location === 'delivered') return no('Koper sudah diterima. Tanda terimanya dapat dibaca di loket.');
    if (carriedBaggage(s)) return no('Letakkan koper yang sedang dibawa sebelum mengambil yang lain.');
    if (bag.location === 'belt' && s.beltRunning) return no('Hentikan ban sebelum mengambil koper yang sedang bergerak.');
    const point = context.player ?? bagPosition(s, id);
    relocate(s, id, 'carried', point); s.selected = id; s.started = true;
    return yes(s, `${BAGGAGE_BAGS[id].title} diangkat. Periksa gagang, letakkan di tempat kosong, atau bawa ke timbangan dan ban.`);
  }
  if (action.kind === 'inspect' && bag && id) {
    bag.inspected = true; s.selected = id; s.started = true;
    return yes(s, `${baggageLabel(s, id)}. Gagang bercap ${BAGGAGE_BAGS[id].stamp}. ${id === 'blank' ? 'Nama terhapus, dan ada garis sambungan pada dasar koper.' : 'Label pemilik masih terbaca.'} Putar koper untuk melihat sisi berikutnya.`);
  }
  if (action.kind === 'rotate' && bag) {
    bag.yaw = (bag.yaw + Math.PI / 2) % (Math.PI * 2);
    return yes(s, 'Koper diputar seperempat putaran. Cap pada gagang dan sambungan dasar dapat diperiksa dari sisi ini.');
  }
  if (action.kind === 'drop') {
    const carried = carriedBaggage(s), point = action.point;
    if (!carried) return no('Belum ada koper di tangan.');
    if (!point || ![point.x, point.z].every(finite) || !baggageWalkable(point, .4)
      || context.player && Math.hypot(point.x - context.player.x, point.z - context.player.z) > 2
      || occupied(s, point, carried)) return no('Cari tempat kosong di dekat kaki sebelum meletakkan koper.');
    relocate(s, carried, 'floor', point);
    return yes(s, 'Koper diletakkan pada lantai yang kosong. Barang tetap dapat diambil kembali.');
  }
  if (action.kind === 'place_scale' && bag && id) {
    if (bag.location !== 'carried') return no('Angkat koper terlebih dahulu untuk meletakkannya pada timbangan.');
    if (s.scaleBag !== null) return no('Ambil koper pada timbangan sebelum menimbang kandidat berikutnya.');
    relocate(s, id, 'scale', BAGGAGE_POINTS.scale); s.scaleBag = id; bag.weighed = true;
    return yes(s, `Timbangan menunjukkan ${BAGGAGE_BAGS[id].weight} kg untuk cap ${BAGGAGE_BAGS[id].stamp}. ${s.manifest ? `Manifest mencatat ${BAGGAGE_BAGS[id].declaredWeight} kg.` : 'Baca manifest di meja sebelah untuk membandingkan.'}`, { id: `baggage_weight26_${id}`, title: `Hasil Timbang · ${BAGGAGE_BAGS[id].stamp}`, note: `Berat terukur ${BAGGAGE_BAGS[id].weight} kg. Cap koper ${BAGGAGE_BAGS[id].stamp}.` });
  }
  if (action.kind === 'place_belt' && bag && id) {
    if (bag.location !== 'carried') return no('Angkat koper sebelum meletakkannya pada ujung ban.');
    if (occupied(s, BAGGAGE_POINTS.belt, id)) return no('Ujung masuk masih terisi. Pindahkan koper itu sebelum memuat barang berikutnya.');
    startBelt(s, id, 'common');
    return yes(s, `Koper dimuat pada ban. Wesel saat ini menuju ${s.route}. ${s.beltRunning ? 'Barang mulai bergerak.' : 'Nyalakan ban melalui panel tuas.'}`);
  }
  if (action.kind === 'return_belt' && bag && id) {
    if (bag.location !== 'rack' || !['A', 'B'].includes(bag.rack ?? '')) return no('Lintasan balik mengambil koper yang sudah berada pada rak A atau B.');
    startBelt(s, id, bag.rack === 'A' ? 'returnA' : 'returnB');
    return yes(s, 'Koper dikirim ke lintasan balik menuju ujung masuk. Nyalakan ban bila masih berhenti.');
  }
  if (action.kind === 'open_bottom' && bag && id) {
    if (!s.manifest || !bag.inspected || !bag.weighed) return no('Baca manifest, periksa cap gagang, dan timbang kandidat ini dahulu. Ketiganya menjelaskan dasar mana yang perlu diperiksa.');
    if (id !== 'blank') return no(`Berat cap ${BAGGAGE_BAGS[id].stamp} cocok dengan manifest. Dasarnya utuh. Periksa kandidat yang mempunyai selisih berat.`);
    bag.bottomOpen = true; s.claim = true;
    return yes(s, BAGGAGE_CLAIM_TEXT, { id: 'baggage_claim26', title: 'Dasar Ganda · Bukti Klaim Rini', note: BAGGAGE_CLAIM_TEXT });
  }
  if (action.kind === 'restore_label') {
    if (!s.claim) return no('Bukti klaim di bawah dasar koper diperlukan untuk memulihkan nama pemilik.');
    s.restored = true; s.ghost.mode = 'settled'; s.ghost.age = 0; s.ghost.warningLeft = 0; s.ghost.recovery = 0;
    return { ...yes(s, 'Nama RINI kembali pada label □ 03. Penunggu menurunkan tangannya dan berhenti mengikuti. Bawa koper ke Rini atau petugas loket.', { id: 'baggage_name26', title: 'Nama pada Label Kembali', note: 'Cap □ 03, catatan 7 kg, dan buku 2 kg mengembalikan nama Rini. Penunggu berhenti mengikuti koper setelah label dipulihkan.' }), cue: 'calm' };
  }
  if (action.kind === 'deliver_rini' || action.kind === 'deliver_clerk') {
    if (s.finished) return no('Koper sudah diserahkan. Bacalah tanda terima untuk melihat penerimanya.');
    if (!s.restored) return no('Pulihkan nama pemilik pada meja manifest sebelum menyerahkan koper.');
    if (carriedBaggage(s) !== 'blank') return no('Bawa koper □ 03 ke penerima untuk melakukan serah terima.');
    s.ending = action.kind === 'deliver_rini' ? 'rini' : 'clerk'; s.finished = true; s.recipientDistance = 0;
    relocate(s, 'blank', 'delivered', s.ending === 'rini' ? BAGGAGE_POINTS.rini : BAGGAGE_POINTS.clerkRack);
    return { ...yes(s, baggageReceipt(s), { id: 'baggage_handover26', title: s.ending === 'rini' ? 'Koper Pulang Bersama Rini' : 'Koper Dititipkan pada Petugas', note: baggageReceipt(s) }), cue: 'receipt' };
  }
  if (action.kind === 'receipt') {
    if (!s.finished) return no('Tanda terima ditulis setelah pemilik koper sudah dipastikan dan serah terima dilakukan.');
    s.receiptRead = true;
    return yes(s, baggageReceipt(s), { id: 'baggage_receipt26', title: 'Tanda Terima · Bagasi Tanpa Pemilik', note: baggageReceipt(s) });
  }
  return no('Tindakan bagasi belum dikenali.');
}

function finishPath(s: BaggageCaseState, id: BaggageBagId): boolean {
  const bag = s.bags[id], path = bag.belt!.path;
  if (path === 'common') { startBelt(s, id, s.route); return true; }
  if (path === 'A' || path === 'B') {
    if (BAGGAGE_BAGS[id].destination !== path) { startBelt(s, id, path === 'A' ? 'returnA' : 'returnB'); return true; }
    if (occupied(s, BAGGAGE_RACKS[path], id)) return false;
    relocate(s, id, 'rack', BAGGAGE_RACKS[path]); bag.rack = path; return true;
  }
  const rack = path === 'demo' ? 'A' : 'intake';
  if (occupied(s, BAGGAGE_RACKS[rack], id)) return false;
  relocate(s, id, 'rack', BAGGAGE_RACKS[rack]); bag.rack = rack; return true;
}
export function tickBaggage(s: BaggageCaseState, rawDt: number, senses: BaggageSenses): void {
  if (!s.active || !senses.active || !finite(rawDt) || rawDt <= 0) return;
  const dt = Math.min(.1, rawDt); s.elapsed += dt; s.ghost.age += dt;
  if (s.ghost.recovery > 0) {
    s.ghost.recovery = Math.max(0, s.ghost.recovery - dt);
    if (s.ghost.recovery === 0 && s.ghost.mode === 'recover') s.ghost.mode = s.restored ? 'settled' : 'idle';
  }
  if (s.ghost.mode === 'warning') s.ghost.warningLeft = Math.max(0, s.ghost.warningLeft - dt);
  const carried = carriedBaggage(s);
  if (carried) { s.bags[carried].x = senses.player.x; s.bags[carried].z = senses.player.z; }
  if (s.beltRunning) for (const id of BAG_IDS) {
    const bag = s.bags[id];
    if (bag.location !== 'belt' || !bag.belt) continue;
    const points = BAGGAGE_PATHS[bag.belt.path], length = baggagePathLength(points);
    const previous = bag.belt.distance;
    const nextDistance = Math.min(length, previous + dt * BELT_SPEED);
    const point = baggagePathPoint(points, nextDistance);
    if (occupied(s, point, id)) continue;
    bag.belt.distance = nextDistance;
    if (bag.belt.path === 'demo') s.demoDistance += bag.belt.distance - previous;
    bag.x = point.x; bag.z = point.z;
    if (bag.belt.distance >= length) finishPath(s, id);
  }
  if (s.finished && s.ending === 'rini') {
    s.recipientDistance = Math.min(baggagePathLength(BAGGAGE_RINI_PATH), s.recipientDistance + dt * .7);
    Object.assign(s.bags.blank, baggagePathPoint(BAGGAGE_RINI_PATH, s.recipientDistance));
  }
}
export function baggageCatch(s: BaggageCaseState): BaggageEffect {
  if (!s.active || s.finished || s.restored || !s.taught || !s.gateOpen || s.ghost.recovery > 0 || s.difficulty === 'explore') return no('Penunggu belum dapat menyergap.');
  s.caught++; s.ghost.mode = 'recover'; s.ghost.recovery = 8; s.ghost.warningLeft = 0; s.ghost.age = 0;
  Object.assign(s.ghost, BAGGAGE_GHOST_SPAWN);
  const carried = carriedBaggage(s);
  if (carried) { s.bags[carried].x = BAGGAGE_RECOVERY.x; s.bags[carried].z = BAGGAGE_RECOVERY.z; }
  return { ...yes(s, 'Penunggu mencapai koper. Kamu kembali ke ruang tunggu dengan barang yang dibawa. Dokumen dan hasil timbangan masih tersimpan. Alihkan koper kosong melalui ban sebelum menyeberang lagi.'), caught: true, recovery: BAGGAGE_RECOVERY, sanityPenalty: s.difficulty === 'hard' ? 15 : 8, cue: 'warning' };
}
export function baggageLocation(point: BaggagePoint): string {
  if (point.x > 17) return point.z < -5 ? 'Gudang Bagasi' : 'Ruang Sortir';
  if (point.x > 9.2) return point.z < -9.2 ? 'Koridor Staf' : 'Loket Klaim';
  return point.z < 2 ? 'Peron Penitipan' : 'Ruang Tunggu Terminal';
}
export function baggageObjective(s: BaggageCaseState) {
  let point: BaggagePoint = BAGGAGE_POINTS.manifest, title = 'Baca manifest penitipan', detail = 'Masuki loket klaim di sebelah timur ruang tunggu. Manifest mencatat cap pemilik, berat, dan rak tujuan.', stationId = 'manifest';
  if (s.finished) {
    point = BAGGAGE_POINTS.receipt; title = 'Baca kembali tanda terima'; detail = baggageReceipt(s); stationId = 'receipt';
  } else if (s.restored) {
    point = BAGGAGE_POINTS.rini; title = 'Serahkan koper □ 03'; detail = 'Angkat koper □ 03. Bawa ke Rini di ruang tunggu, atau ke petugas loket untuk menitipkannya. Nama pada label sudah pulih.'; stationId = 'deliver_rini';
  } else if (s.claim) {
    title = 'Pulihkan nama pada label'; detail = 'Bukti klaim menyebut Rini, cap kotak 03, koper 7 kg dan buku 2 kg. Kembali ke meja manifest untuk menulis label pemilik.'; stationId = 'restore_label';
  } else if (!s.manifest) {
    // Keep the first task at the physical ledger.
  } else if (!s.taught) {
    point = BAGGAGE_POINTS.demo; title = 'Amati contoh di balik teralis'; detail = 'Aktifkan contoh koper □ 03 di panel teralis. Hadapi sosok petugas saat koper bergerak melewati tanda pertama.'; stationId = 'demo';
  } else if (!s.gateOpen) {
    point = BAGGAGE_POINTS.demo; title = 'Buka kait ruang sortir'; detail = 'Aturan penunggu sudah tercatat. Buka teralis, lalu gunakan cabang ban untuk membawa koper kosong menjauhi lintasanmu.'; stationId = 'gate';
  } else if (!s.bags.blank.weighed) {
    point = BAGGAGE_POINTS.scale; title = 'Bandingkan koper pada timbangan'; detail = 'Angkat kandidat dari gudang atau lantai, lalu letakkan pada timbangan loket. Cap pada gagang menghubungkan koper dengan manifest.'; stationId = 'place_scale';
  } else {
    point = bagPosition(s, 'blank'); title = 'Periksa dasar ganda koper □ 03'; detail = 'Cap kotak tercatat 7 kg, tetapi koper terukur 9 kg. Periksa labelnya lalu buka sambungan dasar untuk menemukan selisih 2 kg.'; stationId = 'open_bottom';
  }
  return { title, label: title, detail, stationId, ...point };
}
