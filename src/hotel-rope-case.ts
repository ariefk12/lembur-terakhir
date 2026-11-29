import type { HotelEffect, HotelState } from './hotel-case';
import {
  ROPE_ANCHOR_LEFT, ROPE_ANCHOR_RIGHT, ROPE_LONG, ROPE_SHORT, ROPE_RAIL_Z,
  ROPE_POINTS as P, ROPE_WAIST_Y, ROPE_ANCHOR_Y, ROPE_DEPARTURE_END,
  ropeHorizontalReach, ropeHookPoints, ropeCratePoint, type RopePoint,
} from './hotel-rope-layout';

export type RopeAction = 'briefing' | 'demo' | 'anchorLeft' | 'anchorRight' | 'short' | 'long'
  | 'barLeft' | 'barRight' | 'rotateLeft' | 'rotateRight' | 'hook1' | 'hook2'
  | 'inspectHook1' | 'inspectHook2'
  | 'haul' | 'openCrate' | 'original' | 'placeOriginal' | 'placeReceipt'
  | 'stamp' | 'copy' | 'exit' | 'shortcut' | 'report';
export interface RopeCommand { kind: 'rope'; action: RopeAction }
export interface RopeState {
  started: boolean;
  briefed: boolean;
  receiptOwned: boolean;
  receiptFromMail: boolean;
  demo: 'new' | 'watch' | 'done';
  demoClock: number;
  anchor: { x: number; target: 90 | 100 };
  rope: { length: number; target: 3.5 | 8 };
  ghost: RopePoint & { yaw: number };
  rigBlocked: boolean;
  grace: number;
  bar: { slide: 0 | 1 | 2; yaw: 0 | 1 | 2 };
  hooks: [boolean, boolean];
  crate: { travel: number; target: 0 | 1; moving: boolean; blocked: boolean; open: boolean };
  originalRead: boolean;
  placedOriginal: boolean;
  placedReceipt: boolean;
  stamped: boolean;
  departureStart: RopePoint;
  departureDistance: number;
  copyTaken: boolean;
  exitOpen: boolean;
  shortcutOpen: boolean;
  reportRead: boolean;
}

export const ROPE_ORIGINAL = 'LEMBAR SERAH TERIMA ASLI\nSENO · PORTER SHIFT PAGI\nKedua mata peti sudah diperiksa sebelum muatan dipindahkan.\nNama Seno dicoret pada salinan, tetapi masih terbaca pada lembar asli. Pasangkan lembar ini dengan tanda terima 06.30 di baki pos, lalu sahkan agar shift porter dapat ditutup.';

export function newRope(): RopeState {
  const start = { x: ROPE_ANCHOR_LEFT - ropeHorizontalReach(ROPE_SHORT), z: ROPE_RAIL_Z };
  return {
    started: false, briefed: false, receiptOwned: false, receiptFromMail: false,
    demo: 'new', demoClock: 0,
    anchor: { x: ROPE_ANCHOR_LEFT, target: ROPE_ANCHOR_LEFT },
    rope: { length: ROPE_SHORT, target: ROPE_SHORT },
    ghost: { ...start, yaw: -Math.PI / 2 }, rigBlocked: false, grace: 0,
    bar: { slide: 0, yaw: 0 }, hooks: [false, false],
    crate: { travel: 0, target: 0, moving: false, blocked: false, open: false },
    originalRead: false, placedOriginal: false, placedReceipt: false, stamped: false,
    departureStart: { ...start }, departureDistance: 0,
    copyTaken: false, exitOpen: false, shortcutOpen: false, reportRead: false,
  };
}

export function ropeDistance(value: RopeState): number {
  return Math.hypot(value.ghost.x - value.anchor.x, value.ghost.z - ROPE_RAIL_Z, ROPE_ANCHOR_Y - ROPE_WAIST_Y);
}
export function ropeIsTaut(value: RopeState): boolean {
  return !value.stamped && ropeDistance(value) >= value.rope.length - .09;
}
export function ropePlayerReach(value: RopeState, point: RopePoint): boolean {
  return value.demo !== 'new' && !value.stamped && positionInHall(point)
    && Math.hypot(point.x - value.anchor.x, point.z - ROPE_RAIL_Z) <= ropeHorizontalReach(value.rope.length) + .01;
}
export function ropeHookMatches(value: RopeState, index: 0 | 1): boolean {
  const hook = ropeHookPoints(value)[index], crate = ropeCratePoint(value.crate.travel);
  return Math.hypot(hook.x - (crate.x + (index ? .8 : -.8)), hook.z - crate.z) <= .12;
}
export function ropeHooksAligned(value: RopeState): boolean {
  return ropeHookMatches(value, 0) && ropeHookMatches(value, 1);
}
export function ropeActionPoint(action: RopeAction): RopePoint {
  return P[action === 'inspectHook1' ? 'hook1' : action === 'inspectHook2' ? 'hook2' : action];
}
/** All readings come from the physical pose, so an interrupted command also reads
 * correctly after Continue without adding bookkeeping to the checkpoint. */
export function ropeRigStatus(value: RopeState) {
  const anchorMoving = Math.abs(value.anchor.x - value.anchor.target) > 1e-6;
  const ropeMoving = Math.abs(value.rope.length - value.rope.target) > 1e-6;
  const side = value.anchor.target === ROPE_ANCHOR_LEFT ? 'kiri' : 'kanan';
  const ropeName = value.rope.target === ROPE_SHORT ? 'pendek' : 'panjang';
  const blocked = value.rigBlocked && (anchorMoving || ropeMoving);
  return {
    anchorMoving, ropeMoving, blocked,
    anchor: (blocked && anchorMoving ? '! ' : anchorMoving ? '↔ ' : '✓ ') + (anchorMoving ? 'Tambat menuju ' : 'Tambat sudah di ') + side,
    rope: (blocked && ropeMoving ? '! ' : ropeMoving ? '↻ ' : '✓ ') + (ropeMoving ? value.rope.target < value.rope.length ? 'Tali sedang menggulung' : 'Tali sedang diulur' : 'Tali ' + ropeName),
    anchorReading: value.anchor.x.toFixed(1) + ' → ' + value.anchor.target.toFixed(1) + ' m',
    ropeReading: value.rope.length.toFixed(1) + ' → ' + value.rope.target.toFixed(1) + ' m',
    note: blocked ? 'Tarikan tertahan · beri porter jalan' : anchorMoving || ropeMoving ? 'Tunggu gerakan selesai dari pos aman' : 'Tambat dan gulungan sudah sampai tujuan',
  };
}
export function ropeHookInspection(value: RopeState, index: 0 | 1) {
  const hook = ropeHookPoints(value)[index], crate = ropeCratePoint(value.crate.travel);
  const socket = { x: crate.x + (index ? .8 : -.8), z: crate.z };
  const distance = Math.hypot(hook.x - socket.x, hook.z - socket.z);
  const slideOffset = (ropeHookPoints(value)[0].x + ropeHookPoints(value)[1].x) / 2 - crate.x;
  const shifted = Math.abs(slideOffset) > .12;
  const angled = Math.abs(ropeHookPoints(value)[1].z - ropeHookPoints(value)[0].z) > .12;
  const slideAdvice = 'Geser palang ' + Math.abs(slideOffset).toFixed(1) + ' m ke ' + (slideOffset < 0 ? 'kanan' : 'kiri') + ' melalui tuas geser.';
  const angleAdvice = 'Putar palang 90° ke ' + (ropeHookPoints(value)[0].z > crate.z ? 'kanan' : 'kiri') + ' melalui tuas putar.';
  const phase = value.hooks[index] ? 'locked' : distance <= .12 ? 'ready' : 'misaligned';
  return { phase, hook, socket, distance, shifted, angled,
    title: phase === 'locked' ? '✓ Terkunci' : phase === 'ready' ? '○ Sejajar · belum terkunci' : '× Belum sejajar',
    detail: phase === 'locked' ? 'Kait sudah turun dan penguncinya menahan mata peti.' : phase === 'ready' ? 'Ujung kait tepat di atas mata peti. Pasang kait untuk mengunci.' : shifted && angled ? 'Posisi dan sudut palang berbeda dari mata peti. ' + slideAdvice + ' ' + angleAdvice : shifted ? 'Posisi palang bergeser dari mata peti. ' + slideAdvice : 'Sudut palang berbeda dari mata peti. ' + angleAdvice,
  };
}
export function ropeCrateBlockers(value: RopeState, player: RopePoint, nextTravel = approach(value.crate.travel, value.crate.target, .032)) {
  const before = ropeCratePoint(value.crate.travel), next = ropeCratePoint(nextTravel);
  const inWay = (point: RopePoint, radius: number) => Math.abs(point.x - next.x) < 1.45 + radius && point.z > Math.min(before.z, next.z) - .78 - radius && point.z < Math.max(before.z, next.z) + .78 + radius;
  const playerBlocked = inWay(player, .4), porterBlocked = inWay(value.ghost, .34);
  return { player: playerBlocked, porter: porterBlocked, blocked: playerBlocked || porterBlocked,
    reason: playerBlocked && porterBlocked ? 'Pemain dan porter menghalangi lintasan' : playerBlocked ? 'Pemain menghalangi lintasan' : porterBlocked ? 'Porter menghalangi lintasan' : 'Lintasan lapang',
  };
}
export function ropeCrateStatus(value: RopeState, player: RopePoint) {
  const blockers = ropeCrateBlockers(value, player);
  return !value.crate.moving ? '✓ Peti di ' + (value.crate.travel === 1 ? 'meja kerja' : 'tanda awal')
    : blockers.blocked ? '! ' + blockers.reason
    : '↔ Peti menuju ' + (value.crate.target === 1 ? 'meja kerja' : 'tanda awal');
}
export function ropeWaitingPoints(value: RopeState): RopePoint[] {
  // These bays sit beyond the full load corridor, including body clearance.
  return [{ x: 97.5, z: 52.3 }, { x: 90.5, z: 52.3 }, { x: 81.1, z: 47.7 }, { x: 81.1, z: 52.3 }]
    .filter(point => !ropePlayerReach(value, point));
}
export function ropeDeparturePath(value: RopeState): RopePoint[] {
  return [value.departureStart, { x: value.departureStart.x, z: 52.3 },
    { x: 103.5, z: 52.3 }, { x: 103.5, z: 53.5 }, ROPE_DEPARTURE_END];
}
export function ropeDepartureLength(value: RopeState): number {
  const path = ropeDeparturePath(value);
  return path.slice(1).reduce((sum, point, index) => sum + Math.hypot(point.x - path[index].x, point.z - path[index].z), 0);
}
export function ropeDeparturePoint(value: RopeState): RopePoint {
  const path = ropeDeparturePath(value);
  let remaining = value.departureDistance;
  for (let index = 1; index < path.length; index++) {
    const from = path[index - 1], to = path[index], length = Math.hypot(to.x - from.x, to.z - from.z);
    if (remaining > length) { remaining -= length; continue; }
    const ratio = length === 0 ? 1 : remaining / length;
    return { x: from.x + (to.x - from.x) * ratio, z: from.z + (to.z - from.z) * ratio };
  }
  return { ...ROPE_DEPARTURE_END };
}
export function ropeDeparted(value: RopeState): boolean {
  return value.stamped && value.departureDistance === ropeDepartureLength(value);
}

const numberIn = (n: unknown, low: number, high: number) => typeof n === 'number' && Number.isFinite(n) && n >= low && n <= high;
const positionInHall = (p: RopePoint) => !!p && numberIn(p.x, 82.4, 105.6) && numberIn(p.z, 38, 55.6);
export function validRope(value: RopeState): boolean {
  if (!value || typeof value !== 'object' || !value.anchor || !value.rope || !value.ghost || !value.bar || !value.crate || !value.departureStart || !Array.isArray(value.hooks) || value.hooks.length !== 2) return false;
  if (![value.started, value.briefed, value.receiptOwned, value.receiptFromMail, value.rigBlocked, value.originalRead, value.placedOriginal, value.placedReceipt, value.stamped, value.copyTaken, value.exitOpen, value.shortcutOpen, value.reportRead, value.crate.moving, value.crate.blocked, value.crate.open, ...value.hooks].every(n => typeof n === 'boolean')) return false;
  if (!['new', 'watch', 'done'].includes(value.demo) || !numberIn(value.demoClock, 0, 6) || !numberIn(value.grace, 0, 4)) return false;
  if (!numberIn(value.anchor.x, 90, 100) || ![90, 100].includes(value.anchor.target) || !numberIn(value.rope.length, ROPE_SHORT, ROPE_LONG) || ![ROPE_SHORT, ROPE_LONG].includes(value.rope.target)) return false;
  if (!positionInHall(value.ghost) || !numberIn(value.ghost.yaw, -Math.PI, Math.PI) || !positionInHall(value.departureStart)) return false;
  if (![0, 1, 2].includes(value.bar.slide) || ![0, 1, 2].includes(value.bar.yaw) || !numberIn(value.crate.travel, 0, 1) || ![0, 1].includes(value.crate.target)) return false;
  if (value.crate.moving !== (value.crate.travel !== value.crate.target)) return false;
  if (value.crate.blocked && !value.crate.moving) return false;
  if (value.hooks.some((locked, index) => locked && !ropeHookMatches(value, index as 0 | 1))) return false;
  if ((value.crate.travel > 0 || value.crate.target === 1 || value.crate.open) && !value.hooks.every(Boolean)) return false;
  if (value.crate.open && (value.crate.travel !== 1 || value.crate.target !== 1 || value.crate.moving)) return false;
  if ((value.demo === 'done') !== (value.demoClock === 6) || value.demo === 'new' && value.demoClock !== 0) return false;
  if (value.demo === 'new' && (value.anchor.x !== ROPE_ANCHOR_LEFT || value.anchor.target !== ROPE_ANCHOR_LEFT || value.rope.length !== ROPE_SHORT || value.rope.target !== ROPE_SHORT || Math.abs(value.ghost.x - (ROPE_ANCHOR_LEFT - ropeHorizontalReach(ROPE_SHORT))) > 1e-6 || value.ghost.z !== ROPE_RAIL_Z || value.grace !== 0 || value.rigBlocked)) return false;
  if (value.briefed !== value.receiptOwned || value.briefed && !value.started || value.receiptFromMail && !value.receiptOwned) return false;
  if (!value.briefed && (value.demo !== 'new' || value.originalRead || value.shortcutOpen)) return false;
  if (value.demo !== 'done' && (value.crate.travel !== 0 || value.crate.open || value.hooks.some(Boolean) || value.bar.slide !== 0 || value.bar.yaw !== 0 || value.originalRead || value.stamped)) return false;
  if (value.originalRead && !value.crate.open || value.placedOriginal && !value.originalRead || value.placedReceipt && !value.receiptOwned || value.stamped && (!value.placedOriginal || !value.placedReceipt)) return false;
  if (!numberIn(value.departureDistance, 0, ropeDepartureLength(value)) || !value.stamped && (value.departureDistance !== 0 || ropeDistance(value) > value.rope.length + 1e-6)) return false;
  if (value.stamped) {
    const expected = ropeDeparturePoint(value);
    if (Math.hypot(value.ghost.x - expected.x, value.ghost.z - expected.z) > 1e-5) return false;
  }
  if (value.copyTaken && !ropeDeparted(value) || value.exitOpen && !value.copyTaken || value.reportRead && !value.exitOpen) return false;
  return true;
}

function effect(message: string, id?: string, title?: string): HotelEffect {
  return { ok: true, message, evidence: id ? { id: `rope_${id}35`, title: title!, note: message } : undefined };
}
const reject = (message: string): HotelEffect => ({ ok: false, message });
export function ropeReport(value: RopeState): string {
  return value.reportRead ? 'SERAH TERIMA BALAI MUAT · 06.45\nNama Seno kembali tercatat pada lembar asli dan tanda terima. Tali pengerek sudah lepas. Porter melewati gerbang pagi. Salinan pengesahan dibawa petugas dan pintu keluar terbuka.' : 'Balai Muat menunggu lembar asli porter dan tanda terima 06.30.';
}

export function ropeAction(state: HotelState, action: RopeAction, player?: RopePoint): HotelEffect {
  const v = state.rope;
  if (!state.active) return reject('Lanjutkan perjalanan sebelum memakai alat balai muat.');
  const point = ropeActionPoint(action);
  if (player && Math.hypot(player.x - point.x, player.z - point.z) > 2.1) return reject('Dekati alat atau meja serah terima di balai muat.');
  if (action === 'briefing') {
    if (v.briefed) return effect('Amati batas tali dari pagar, lalu siapkan kedua kait peti sebelum memindahkan muatan.');
    if (!v.started && !state.mail.receiptTaken) return reject('Ambil tanda terima pengiriman di kantor distribusi dahulu.');
    v.started = v.briefed = v.receiptOwned = true;
    v.receiptFromMail = state.mail.receiptTaken;
    return effect('Porter masih terikat pada katrol. Amati tali pendek dan panjang dari pagar aman. Lembar serah terima asli tersimpan di peti dua kait.', 'brief', 'Balai Muat Pagi');
  }
  if (!v.briefed) return reject('Baca papan serah terima di pintu Balai Muat dahulu.');
  if (action === 'shortcut') {
    v.shortcutOpen = true;
    return { ...effect('Pintu pintas terbuka menuju lorong kotak surat kantor distribusi.'), cue: 'door', cuePosition: { ...P.shortcut, y: 1.2 } };
  }
  if (action === 'demo') {
    if (v.demo !== 'new') return effect(v.demo === 'watch' ? 'Perhatikan tali menegang pada batas pendek, lalu batasnya melebar saat gulungan diulur.' : 'Jangkauan mengikuti titik tambat dan panjang tali. Siapkan jalur ke dua sisi peti dari pos aman.');
    v.demo = 'watch';
    return effect('Tali pendek menahan porter pada busur dekat tambat. Setelah gulungan diulur, perhatikan ia mencapai busur yang lebih jauh. Tetap di balik pagar.');
  }
  if (v.demo !== 'done') return reject('Amati batas tali pendek dan panjang dari pagar aman dahulu.');
  if (action === 'inspectHook1' || action === 'inspectHook2') {
    const inspection = ropeHookInspection(v, action === 'inspectHook1' ? 0 : 1);
    return effect(inspection.title + '. ' + inspection.detail);
  }
  if (action === 'original') {
    if (!v.crate.open) return reject('Tarik peti ke meja kerja dan buka penutupnya dahulu.');
    v.originalRead = true;
    return effect(ROPE_ORIGINAL, 'original', 'Lembar Asli · Seno');
  }
  if (action === 'placeOriginal' || action === 'placeReceipt') {
    if (!v.originalRead) return reject('Ambil lembar asli dari peti yang dibuka di meja kerja dahulu.');
    if (action === 'placeOriginal') v.placedOriginal = true;
    else v.placedReceipt = true;
    return effect(action === 'placeOriginal' ? 'Lembar asli Seno dijepit pada baki. Letakkan tanda terima di sampingnya sebelum menekan cap.' : 'Tanda terima 06.30 dijepit pada baki. Pastikan lembar asli juga terpasang sebelum menekan cap.');
  }
  if (action === 'stamp') {
    if (v.stamped) return effect('Nama Seno sudah disahkan. Tunggu porter melewati gerbang pagi, lalu ambil salinannya.');
    if (!v.placedOriginal || !v.placedReceipt) return reject('Jepit lembar asli dan tanda terima pada dua sisi baki sebelum menekan cap.');
    v.stamped = true;
    v.departureStart = { x: v.ghost.x, z: v.ghost.z };
    v.departureDistance = 0;
    return { ...effect('Cap mengesahkan nama Seno. Tali terlepas dan porter berjalan menuju gerbang pagi.', 'stamp', 'Nama Porter Dipulihkan'), cue: 'key', cuePosition: { ...P.stamp, y: 1 } };
  }
  if (action === 'copy') {
    if (!ropeDeparted(v)) return reject('Porter masih menuju gerbang pagi. Salinan tersedia setelah ia melewatinya.');
    v.copyTaken = true;
    return effect('Salinan serah terima Seno diambil. Buka gerendel keluar dan catat laporan 06.45.', 'copy', 'Salinan Serah Terima Seno');
  }
  if (action === 'exit') {
    if (!v.copyTaken) return reject('Ambil salinan serah terima pada baki pos dahulu.');
    v.exitOpen = true;
    return { ...effect('Gerendel halaman keluar terbuka. Buku laporan 06.45 ada di meja halaman.'), cue: 'door', cuePosition: { ...P.exit, y: 1.2 } };
  }
  if (action === 'report') {
    if (!v.exitOpen) return reject('Buka gerendel keluar setelah mengambil salinan serah terima dahulu.');
    v.reportRead = true;
    return effect(ropeReport(v), 'report', 'Ujung Tali · Laporan 06.45');
  }
  if (v.stamped) return reject('Serah terima sudah disahkan. Tunggu porter keluar lalu ambil salinannya.');
  if (action === 'anchorLeft' || action === 'anchorRight') {
    v.anchor.target = action === 'anchorLeft' ? ROPE_ANCHOR_LEFT : ROPE_ANCHOR_RIGHT;
    v.rigBlocked = false;
    return effect('Tambat bergerak ke ' + (action === 'anchorLeft' ? 'kiri' : 'kanan') + '. Perhatikan perubahan busur jangkauan sebelum mendekati peti.');
  }
  if (action === 'short' || action === 'long') {
    v.rope.target = action === 'short' ? ROPE_SHORT : ROPE_LONG;
    v.rigBlocked = false;
    return effect(action === 'short' ? 'Gulungan menarik tali ke batas pendek. Porter ikut tertarik bertahap menuju tambat.' : 'Gulungan mengulur tali. Jangkauan porter melebar ke busur luar.');
  }
  if (action === 'openCrate') {
    if (v.crate.travel !== 1 || v.crate.moving) return reject('Peti harus tiba di meja kerja sebelum penutup dibuka.');
    v.crate.open = true;
    return effect('Penutup peti terbuka. Ambil lembar serah terima asli yang tersimpan di dalamnya.');
  }
  if (action === 'haul') {
    if (!v.hooks.every(Boolean)) return reject(!v.hooks[0] ? 'Pengunci tarikan menahan engkol. Kait pertama belum masuk ke mata peti.' : 'Pengunci tarikan menahan engkol. Kait kedua belum masuk ke mata peti.');
    if (v.crate.open) return reject('Peti sudah dibuka di meja kerja. Ambil lembar asli dari dalamnya.');
    v.crate.target = v.crate.target === 1 ? 0 : 1;
    v.crate.moving = v.crate.travel !== v.crate.target;
    v.crate.blocked = false;
    return effect(v.crate.target === 1 ? 'Kedua kait menahan peti. Muatan ditarik ke meja kerja. Kosongkan lintasan rel.' : 'Arah tarikan dibalik. Peti kembali menuju tanda awal agar kait dapat diperiksa lagi.');
  }
  if (v.crate.travel > 0 || v.crate.moving || v.crate.open) return reject('Kembalikan peti ke tanda awal sebelum mengatur palang atau kait.');
  if (action === 'hook1' || action === 'hook2') {
    const index = action === 'hook1' ? 0 : 1;
    if (v.hooks[index]) { v.hooks[index] = false; return effect('Kait ' + (index + 1) + ' dilepas. Palang bisa diatur setelah kedua kait bebas.'); }
    if (!ropeHookMatches(v, index)) return reject('Kait ' + (index + 1) + ' belum sejajar. ' + ropeHookInspection(v, index).detail);
    v.hooks[index] = true;
    return effect('Kait ' + (index + 1) + ' turun dan terkunci pada mata peti.');
  }
  if (v.hooks.some(Boolean)) return reject('Lepaskan kedua kait sebelum menggeser atau memutar palang.');
  if (action === 'barLeft' || action === 'barRight') {
    v.bar.slide = Math.max(0, Math.min(2, v.bar.slide + (action === 'barLeft' ? -1 : 1))) as 0 | 1 | 2;
    return effect('Palang bergeser ke takik ' + (v.bar.slide + 1) + '. Bandingkan kedua ujungnya dengan mata peti.');
  }
  if (action === 'rotateLeft' || action === 'rotateRight') {
    v.bar.yaw = Math.max(0, Math.min(2, v.bar.yaw + (action === 'rotateLeft' ? -1 : 1))) as 0 | 1 | 2;
    return effect('Palang berputar. Kedua kait harus berada tepat di atas dua mata peti sebelum diturunkan.');
  }
  return reject('Periksa alat balai muat yang ingin dipakai.');
}

function approach(value: number, target: number, amount: number): number {
  return Math.abs(target - value) <= amount + 1e-8 ? target : value + Math.sign(target - value) * amount;
}
function projectToReach(point: RopePoint, anchorX: number, length: number): RopePoint {
  const dx = point.x - anchorX, dz = point.z - ROPE_RAIL_Z, distance = Math.hypot(dx, dz);
  const scale = Math.min(1, ropeHorizontalReach(length) / Math.max(1e-8, distance));
  return { x: Math.max(82.45, Math.min(105.6, anchorX + dx * scale)), z: Math.max(38, Math.min(55.6, ROPE_RAIL_Z + dz * scale)) };
}
function clearSegment(from: RopePoint, to: RopePoint, canWalk?: (point: RopePoint) => boolean): boolean {
  if (!canWalk) return true;
  const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / .12));
  for (let index = 1; index <= steps; index++) {
    if (!canWalk({ x: from.x + (to.x - from.x) * index / steps, z: from.z + (to.z - from.z) * index / steps })) return false;
  }
  return true;
}
function stepGhost(v: RopeState, target: RopePoint, distance: number, canWalk?: (point: RopePoint) => boolean): boolean {
  const dx = target.x - v.ghost.x, dz = target.z - v.ghost.z, length = Math.hypot(dx, dz);
  if (length < 1e-8) return true;
  const fraction = Math.min(1, distance / length);
  const next = { x: v.ghost.x + dx * fraction, z: v.ghost.z + dz * fraction };
  v.ghost.yaw = Math.atan2(dx, dz);
  if (!clearSegment(v.ghost, next, canWalk)) return false;
  v.ghost.x = next.x; v.ghost.z = next.z;
  return true;
}
function moveRig(v: RopeState, dt: number, player: RopePoint, speed: number, canWalk?: (point: RopePoint) => boolean): HotelEffect | null {
  const anchor = approach(v.anchor.x, v.anchor.target, dt * 1.2);
  const length = approach(v.rope.length, v.rope.target, dt * (v.demo === 'watch' ? 2 : .8));
  const pulled = projectToReach(v.ghost, anchor, length);
  const forced = Math.hypot(pulled.x - v.ghost.x, pulled.z - v.ghost.z);
  const blocked = forced > 1e-8 && (forced > speed * dt + 1e-6 || !clearSegment(v.ghost, pulled, canWalk));
  const wasBlocked = v.rigBlocked;
  v.rigBlocked = blocked;
  if (!blocked) {
    v.anchor.x = anchor; v.rope.length = length;
    if (forced > 1e-8) stepGhost(v, pulled, forced, canWalk);
  }
  const target = projectToReach(player, v.anchor.x, v.rope.length);
  stepGhost(v, target, Math.max(0, speed * dt - (blocked ? 0 : forced)), canWalk);
  return blocked && !wasBlocked ? effect('Tarikan tertahan oleh halangan di lintasan porter. Ubah posisi tambat atau ulur kembali tali dari pos aman.') : null;
}
function moveCrate(v: RopeState, dt: number, player: RopePoint): HotelEffect | null {
  if (!v.crate.moving) return null;
  const travel = approach(v.crate.travel, v.crate.target, dt * .16);
  const blockers = ropeCrateBlockers(v, player, travel), blocked = blockers.blocked;
  const wasBlocked = v.crate.blocked;
  v.crate.blocked = blocked;
  if (blocked) return !wasBlocked ? effect('Tarikan peti tertahan. ' + blockers.reason + '. Kosongkan garis muatan; tarikan akan melanjutkan sendiri.') : null;
  v.crate.travel = travel;
  v.crate.moving = travel !== v.crate.target;
  if (!v.crate.moving) return effect(travel === 1 ? 'Peti tiba di meja kerja. Buka penutup dan ambil lembar asli.' : 'Peti kembali ke tanda awal. Palang dan kedua kait bisa diperiksa lagi.');
  return wasBlocked ? effect('Lintasan lapang. Tarikan peti melanjutkan menuju ' + (v.crate.target === 1 ? 'meja kerja.' : 'tanda awal.')) : null;
}
function moveDeparture(v: RopeState, dt: number, canWalk?: (point: RopePoint) => boolean): void {
  let remaining = dt * 1.8, distance = v.departureDistance;
  const path = ropeDeparturePath(v);
  let offset = 0;
  for (let index = 1; index < path.length; index++) {
    const from = path[index - 1], to = path[index], length = Math.hypot(to.x - from.x, to.z - from.z);
    if (distance >= offset + length - 1e-8) { offset += length; continue; }
    const amount = Math.min(remaining, offset + length - distance);
    if (!stepGhost(v, to, amount, canWalk)) break;
    distance += amount; remaining -= amount;
    if (remaining <= 1e-8) break;
    offset += length;
  }
  v.departureDistance = Math.min(ropeDepartureLength(v), distance);
  if (ropeDepartureLength(v) - v.departureDistance < 1e-7) v.departureDistance = ropeDepartureLength(v);
}

export function tickRope(state: HotelState, rawDt: number, player: RopePoint, canWalk?: (point: RopePoint) => boolean): HotelEffect | null {
  if (!state.active || !Number.isFinite(rawDt) || rawDt <= 0) return null;
  const v = state.rope;
  if (v.demo === 'new' || v.reportRead) return null;
  const dt = Math.min(rawDt, .2);
  if (v.stamped) {
    const arrived = ropeDeparted(v);
    moveDeparture(v, dt, canWalk);
    return !arrived && ropeDeparted(v) ? effect('Seno sudah melewati gerbang pagi. Ambil salinan serah terima pada baki pos.', 'departure', 'Porter Melewati Gerbang') : null;
  }
  if (v.demo === 'watch') {
    v.demoClock = approach(v.demoClock, 6, dt);
    v.rope.target = v.demoClock < 2 ? ROPE_SHORT : ROPE_LONG;
    moveRig(v, dt, { x: 82.45, z: 43 }, 3.4, canWalk);
    if (v.demoClock < 6) return null;
    v.demo = 'done'; v.grace = 4;
    return effect('Tali menegang pada dua busur yang berbeda. Dari pos aman, geser tambat dan atur panjang tali untuk menyiapkan jalur ke kedua kait peti.', 'rule', 'Batas Jangkauan Penunggu Katrol');
  }
  v.grace = approach(v.grace, 0, dt);
  const rigEffect = moveRig(v, dt, player, state.difficulty === 'hard' ? 3.2 : 2.8, canWalk);
  const crateEffect = moveCrate(v, dt, player);
  if (state.difficulty !== 'explore' && v.grace === 0 && Math.hypot(v.ghost.x - player.x, v.ghost.z - player.z) < .78) {
    state.caught++; v.grace = 4;
    return { ...effect('Porter mencapai kakimu sebelum talinya menegang. Kamu kembali ke pos aman bersama bukti yang sudah dibawa. Perhatikan busur tali sebelum melintas.'), caught: true, recovery: { ...P.recovery }, sanityPenalty: state.difficulty === 'hard' ? 8 : 4 };
  }
  return rigEffect ?? crateEffect;
}

export function ropeNextAction(v: RopeState): RopeAction {
  if (!v.briefed) return 'briefing';
  if (v.demo !== 'done') return 'demo';
  if (v.stamped) return !v.copyTaken ? 'copy' : !v.exitOpen ? 'exit' : 'report';
  if (!v.originalRead && [P.barLeft, P.barRight, P.rotateLeft, P.rotateRight, P.haul, P.hook1, P.hook2].some(point => ropePlayerReach(v, point))) return 'short';
  if (!v.hooks.every(Boolean) && v.crate.travel === 0) {
    if (v.bar.slide !== 1) return v.bar.slide > 1 ? 'barLeft' : 'barRight';
    if (v.bar.yaw !== 1) return v.bar.yaw > 1 ? 'rotateLeft' : 'rotateRight';
    return v.hooks[0] ? 'hook2' : 'hook1';
  }
  if (v.crate.travel !== 1) return 'haul';
  if (!v.crate.open) return 'openCrate';
  if (!v.originalRead) return 'original';
  if (!v.placedOriginal) return 'placeOriginal';
  if (!v.placedReceipt) return 'placeReceipt';
  return 'stamp';
}
export function ropeObjective(v: RopeState): { title: string; detail: string } {
  if (v.reportRead) return { title: 'Ujung Tali selesai · 06.45', detail: 'Nama Seno dipulihkan dan salinan pengesahan tersimpan. Pintu keluar terbuka. Pintu pintas di utara aula dapat dibuka dari dalam untuk kembali ke kantor distribusi.' };
  switch (ropeNextAction(v)) {
    case 'briefing': return { title: 'Temukan Balai Muat Pagi', detail: 'Dari Halaman Kurir 06.30, lewati bukaan selatan menuju papan serah terima balai muat.' };
    case 'demo': return { title: 'Amati ujung tali dari pagar aman', detail: 'Dari tanda pengamatan di sisi barat, perhatikan porter berhenti pada busur pendek lalu mencapai busur luar saat gulungan diulur.' };
    case 'short': return { title: v.rope.target === ROPE_SHORT ? 'Tunggu tali menggulung dari pos aman' : 'Siapkan batas tali untuk jalur kerja', detail: v.rigBlocked ? 'Tarikan tertahan. Geser tambat atau ulur kembali tali untuk memberi porter jalan sebelum menggulung lagi.' : 'Dari pos aman, pilih tali pendek dan amati porter tertarik menuju tambat. Engkol tambat juga dapat memindahkan busur jangkauannya.' };
    case 'barLeft': case 'barRight': return { title: 'Sejajarkan posisi palang kait', detail: 'Dari pos pengerek, siapkan batas tali agar jalur kerja dapat dicapai. Pada tuas di utara peti, geser palang sampai kedua kait berada tepat di atas dua mata peti.' };
    case 'rotateLeft': case 'rotateRight': return { title: 'Putar palang mengikuti mata peti', detail: 'Atur putaran palang dari tuas di utara peti. Kedua ujungnya perlu searah dengan dua mata peti.' };
    case 'hook1': case 'hook2': return { title: 'Pasang kedua kait pada mata peti', detail: 'Dekati sisi kait yang belum terkunci. Amati jangkauan tali porter sebelum melintas. Kait yang sejajar akan turun dan mengunci saat dipasang.' };
    case 'haul': return { title: v.crate.moving ? v.crate.target === 1 ? 'Tunggu peti tiba di meja kerja' : 'Tunggu peti kembali ke tanda awal' : 'Tarik peti dengan kedua kait', detail: v.crate.blocked ? 'Kosongkan lintasan rel. Tarikan melanjutkan setelah pemain dan porter berada di luar jalur muatan.' : v.crate.moving ? 'Mundur ke sisi rel sampai peti berhenti. Engkol dapat membalik arah sebelum peti dibuka.' : 'Putar engkol tarikan di utara peti setelah kedua kait terpasang.' };
    case 'openCrate': return { title: 'Buka peti di meja kerja', detail: 'Peti tiba di meja selatan. Dekati penutup dan buka untuk melihat lembar serah terima asli.' };
    case 'original': return { title: 'Ambil lembar asli porter', detail: 'Ambil kertas dari peti yang terbuka. Nama porter masih terbaca pada lembar asli.' };
    case 'placeOriginal': return { title: 'Jepit lembar asli pada baki', detail: 'Kembali ke baki serah terima di sisi selatan pos aman dan pasang lembar Seno pada penjepitnya.' };
    case 'placeReceipt': return { title: 'Pasangkan tanda terima 06.30', detail: 'Letakkan tanda terima di sisi lembar asli sebelum memakai cap pengesahan.' };
    case 'stamp': return { title: 'Sahkan nama porter', detail: 'Kedua dokumen sudah terpasang. Tekan cap pada baki pos dan amati tali terlepas.' };
    case 'copy': return { title: ropeDeparted(v) ? 'Ambil salinan pengesahan' : 'Tunggu porter melewati gerbang pagi', detail: ropeDeparted(v) ? 'Ambil salinan pada baki pos. Gerendel keluar kemudian dapat dibuka.' : 'Seno berjalan melalui sisi selatan aula ke gerbang timur. Biarkan jalur muat tetap lapang.' };
    case 'exit': return { title: 'Buka gerendel halaman keluar', detail: 'Salinan sudah dibawa. Buka pintu di ujung selatan pos aman.' };
    case 'report': return { title: 'Catat serah terima 06.45', detail: 'Buku laporan berada di meja halaman setelah pintu keluar. Catat nama porter yang sudah dipulihkan.' };
    default: return { title: 'Periksa alat balai muat', detail: 'Kembali ke pos aman untuk menyiapkan jangkauan tali dan jalur kerja.' };
  }
}
