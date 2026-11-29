import type { HotelEffect, HotelState } from './hotel-case';
import {
  WATER_CONNECTED_LEVEL, WATER_COURIER_END, WATER_POINTS as P, WATER_RECTS,
  waterCourierPoint, waterInside, type WaterPoint,
} from './hotel-water-layout';

export type WaterAction = 'briefing' | 'demo' | 'divert' | 'screen' | 'latch' | 'bell' | 'letter' | 'gate' | 'report';
export interface WaterCommand { kind: 'water'; action: WaterAction }
export interface WaterState {
  started: boolean;
  briefed: boolean;
  demo: 'new' | 'watch' | 'done';
  demoClock: number;
  gutter: 'a' | 'b';
  a: number;
  b: number;
  pool: number;
  screenClear: boolean;
  bridgeLatched: boolean;
  ghost: WaterPoint;
  submerged: number;
  grace: number;
  signalled: boolean;
  courier: 'waiting' | 'walking' | 'arrived';
  courierDistance: number;
  letterReceived: boolean;
  gateOpen: boolean;
  reportRead: boolean;
}
export function newWater(): WaterState {
  return {
    started: false, briefed: false, demo: 'new', demoClock: 0,
    gutter: 'a', a: 1, b: .30, pool: 0, screenClear: false, bridgeLatched: false,
    ghost: { ...P.source }, submerged: 0, grace: 0, signalled: false, courier: 'waiting',
    courierDistance: 0, letterReceived: false, gateOpen: false, reportRead: false,
  };
}
const numberIn = (value: unknown, low: number, high: number) => typeof value === 'number' && Number.isFinite(value) && value >= low && value <= high;
const cells = [WATER_RECTS.a, WATER_RECTS.northLink, WATER_RECTS.source, WATER_RECTS.southLink, WATER_RECTS.b, WATER_RECTS.pool];
const sourceCell = 2;
// Each portal sits on the shared boundary of adjacent rectangles. Both rectangles
// must contain water before a swimmer can use the portal.
const portals = [{ x: 98, z: 3 }, { x: 99, z: 4.5 }, { x: 99, z: 5.5 }, { x: 98, z: 7.5 }, { x: 88, z: 7.5 }];
function cellAt(p: WaterPoint): number { return cells.findIndex(rect => waterInside(p, rect)); }
function cellLevel(v: WaterState, index: number): number {
  if (index === 5) return v.pool;
  if (index === sourceCell) return 1;
  return index < sourceCell ? v.a : v.b;
}
function connected(v: WaterState, index: number): boolean {
  if (index < 0) return false;
  for (let i = Math.min(index, sourceCell); i <= Math.max(index, sourceCell); i++) {
    if (cellLevel(v, i) < WATER_CONNECTED_LEVEL) return false;
  }
  return true;
}
export function waterBridgeHeight(v: WaterState): number { return v.bridgeLatched ? 1 : v.pool; }
export function waterPlayerConnected(v: WaterState, p: WaterPoint): boolean {
  if (waterInside(p, WATER_RECTS.pool) && p.z >= 7 && p.z <= 8 && (v.bridgeLatched || v.pool >= .96)) return false;
  return connected(v, cellAt(p));
}
export function waterRouteReady(v: WaterState): boolean {
  return v.bridgeLatched && v.screenClear && v.gutter === 'a' && v.b <= .12;
}
export function waterCourierWaitReason(v: WaterState): { action: WaterAction; message: string; label: string; target: WaterPoint } | null {
  if (v.courier === 'arrived') return null;
  if (!v.bridgeLatched) {
    if (v.pool >= .96) return { action: 'latch', message: 'Kait jembatan belum terpasang.', label: 'KAIT BELUM TERPASANG', target: P.latch };
    if (v.gutter !== 'b') return { action: 'divert', message: 'Kolam belum penuh. Alihkan talang ke B.', label: 'ALIH TALANG KE B', target: P.divert };
    return { action: 'latch', message: 'Jembatan belum sejajar. Tunggu kolam naik.', label: 'TUNGGU KOLAM NAIK', target: P.latch };
  }
  if (v.gutter !== 'a') return { action: 'divert', message: 'Limpasan masih ke B. Alihkan talang ke A.', label: 'ALIH TALANG KE A', target: P.divert };
  if (!v.screenClear) return {
    action: 'screen',
    message: v.b > .45 ? 'Arus B masih kuat. Tunggu air surut.' : 'Saringan B masih tersumbat. Angkat dari titian.',
    label: v.b > .45 ? 'TUNGGU ARUS B SURUT' : 'ANGKAT SARINGAN B',
    target: P.screen,
  };
  if (v.b > .12) return { action: 'bell', message: 'Parit B masih tergenang. Tunggu air surut.', label: 'TUNGGU PARIT B KERING', target: { x: 93, z: 7.5 } };
  return null;
}
export function waterGhostPoint(v: WaterState): WaterPoint | null {
  if (v.demo === 'new' || v.submerged > 0 || v.reportRead) return null;
  return { ...v.ghost };
}
export function validWater(v: WaterState): boolean {
  if (!v || typeof v !== 'object' || !v.ghost || ![v.started, v.briefed, v.screenClear, v.bridgeLatched, v.signalled, v.letterReceived, v.gateOpen, v.reportRead].every(b => typeof b === 'boolean')) return false;
  if (!['a', 'b'].includes(v.gutter) || !['new', 'watch', 'done'].includes(v.demo) || !['waiting', 'walking', 'arrived'].includes(v.courier)) return false;
  if (![v.a, v.b, v.pool].every(n => numberIn(n, 0, 1)) || !numberIn(v.demoClock, 0, 6) || !numberIn(v.grace, 0, 4) || !numberIn(v.submerged, 0, 1) || !numberIn(v.courierDistance, 0, WATER_COURIER_END)) return false;
  if (typeof v.ghost.x !== 'number' || typeof v.ghost.z !== 'number' || cellAt(v.ghost) < 0) return false;
  if ((v.demo === 'done') !== (v.demoClock === 6) || (v.demo === 'new' && v.demoClock !== 0)) return false;
  if ((!v.started && v.briefed) || (!v.briefed && v.demo !== 'new')) return false;
  if (v.demo !== 'done' && (v.screenClear || v.bridgeLatched || v.signalled || v.gutter !== 'a' || v.a !== 1 || v.b !== .3 || v.pool !== 0)) return false;
  if (!v.signalled && (v.courierDistance !== 0 || v.courier !== 'waiting')) return false;
  if ((v.courierDistance === WATER_COURIER_END) !== (v.courier === 'arrived')) return false;
  if (v.courierDistance > 0 && (!v.bridgeLatched || !v.screenClear)) return false;
  if ((v.letterReceived && v.courier !== 'arrived') || (v.gateOpen && !v.letterReceived) || (v.reportRead && !v.gateOpen)) return false;
  return true;
}
export function waterReport(v: WaterState): string {
  return v.reportRead ? 'SERAH TERIMA · 06.15\nKurir tiba melalui jalur kering dan jembatan berkait. Surat pertama shift pagi diterima. Gerbang pos terbuka menuju gang bengkel.' : 'Pos penerimaan menunggu kurir dan surat pertama shift pagi.';
}
function effect(message: string, id?: string, title?: string): HotelEffect {
  return { ok: true, message, evidence: id ? { id: `water_${id}33`, title: title!, note: message } : undefined };
}
const reject = (message: string): HotelEffect => ({ ok: false, message });
export function waterAction(state: HotelState, action: WaterAction, _player?: WaterPoint): HotelEffect {
  const v = state.water;
  if (action === 'briefing') {
    v.started = v.briefed = true;
    return effect('Bel berbunyi dari pos. Kurir terjebak di seberang parit B. Periksa garis kuning pada titian di sisi utara dari rumah pompa untuk melihat apa yang bergerak di air.', 'brief', 'Titipan Shift Pagi');
  }
  if (!v.briefed) return reject('Baca papan serah terima di pintu halaman drainase dahulu.');
  if (action === 'demo') {
    if (v.demo === 'new') v.demo = 'watch';
    return effect(v.demo === 'done' ? 'Riak berhenti di tepi beton. Air yang terpisah dari sumber aman dari Penunggu Genangan.' : 'Berdirilah di titian kering. Ikuti riak dari cabang utara sampai tangan mencapai batas beton.');
  }
  if (v.demo !== 'done') return reject('Amati riak pertama dari titian kering sebelum mengoperasikan aliran.');
  switch (action) {
    case 'divert':
      v.gutter = v.gutter === 'a' ? 'b' : 'a';
      return { ...effect(v.gutter === 'b' ? 'Talang mengarah ke B. Kolam mulai terisi. Saat lantai jembatan sejajar dengan dermaga, pasang kait.' : 'Talang mengarah ke A. Periksa saringan B dari titian tengah agar jalur kurir bisa kering.'), cue: 'door', cuePosition: { ...P.divert, y: 1 } };
    case 'screen':
      if (v.screenClear) return effect('Saringan sudah bersih. Parit B dapat mengering saat limpasan dialihkan ke A.');
      if (v.gutter === 'b' || v.b > .45) return reject('Arus B masih kuat. Arahkan talang ke A dan tunggu garis air turun sebelum mengangkat saringan.');
      v.screenClear = true;
      return effect('Sampah diangkat. Sisa genangan B sekarang dapat mengalir keluar.', 'screen', 'Saringan Parit B');
    case 'latch':
      if (v.bridgeLatched) return effect('Jembatan terkunci sejajar dermaga. Air boleh dialihkan.');
      if (v.pool < .96) return reject('Jembatan masih di bawah tanda kait. Arahkan talang ke B sampai kolam penuh.');
      v.bridgeLatched = true;
      return effect('Kait masuk. Jembatan akan tetap sejajar dermaga saat kolam turun. Kembalikan aliran ke A agar parit B mengering.', 'bridge', 'Jembatan Apung Dikaitkan');
    case 'bell': {
      v.signalled = true;
      const reason = waterCourierWaitReason(v);
      const message = v.courier === 'arrived' ? 'Kurir sudah tiba di meja pos.'
        : reason ? 'Kurir menunggu. ' + reason.message
          : v.courier === 'walking' ? 'Kurir sedang menuju pos melalui jalur kering.' : 'Kurir mendengar bel dan menyeberang menuju pos.';
      return { ...effect(message), cue: 'bell', cuePosition: { ...P.bell, y: 1.4 } };
    }
    case 'letter':
      if (v.courier !== 'arrived') return reject('Kurir masih membawa surat. Siapkan jalur dan bunyikan bel dari pos.');
      v.letterReceived = true;
      return effect('Surat pertama shift pagi diterima dari kurir. Gerendel gerbang penerimaan sekarang boleh dibuka.', 'letter', 'Surat Pertama Shift Pagi');
    case 'gate':
      if (!v.letterReceived) return reject('Terima surat dari tangan kurir sebelum membuka gerbang penerimaan.');
      v.gateOpen = true;
      return { ...effect('Gerbang gang bengkel terbuka. Catat serah terima pukul 06.15 di meja pos.'), cue: 'door', cuePosition: { ...P.gate, y: 1.2 } };
    case 'report':
      if (!v.gateOpen) return reject('Selesaikan serah terima dan buka gerbang penerimaan dahulu.');
      v.reportRead = true;
      return effect(waterReport(v), 'report', 'Serah Terima · 06.15');
  }
}

function approach(value: number, target: number, step: number): number {
  if (Math.abs(target - value) <= step + 1e-8) return target;
  return value + Math.sign(target - value) * step;
}
function movePoint(from: WaterPoint, to: WaterPoint, budget: number): number {
  const distance = Math.hypot(to.x - from.x, to.z - from.z);
  if (distance <= budget) { from.x = to.x; from.z = to.z; return budget - distance; }
  from.x += (to.x - from.x) * budget / distance;
  from.z += (to.z - from.z) * budget / distance;
  return 0;
}
function swim(v: WaterState, target: WaterPoint, budget: number): void {
  const from = cellAt(v.ghost), to = cellAt(target);
  if (!connected(v, from) || !connected(v, to)) return;
  const direction = Math.sign(to - from);
  for (let i = from; i !== to; i += direction) {
    const portal = portals[Math.min(i, i + direction)];
    budget = movePoint(v.ghost, portal, budget);
    if (budget <= 0) return;
  }
  movePoint(v.ghost, target, budget);
}
function demoPoint(clock: number): WaterPoint {
  const p: WaterPoint = { ...P.source };
  let distance = clock * 2.65;
  for (const target of [{ x: 99, z: 3 }, { x: 89, z: 3 }, P.demoAim]) {
    distance = movePoint(p, target, distance);
    if (distance <= 0) break;
  }
  return p;
}
function followWater(v: WaterState, dt: number, player: WaterPoint, difficulty: HotelState['difficulty']): boolean {
  if (v.reportRead) return false;
  if (v.submerged > 0) {
    v.submerged = approach(v.submerged, 0, dt);
    return false;
  }
  if (!connected(v, cellAt(v.ghost))) {
    // The drying branch loses its surface. The next ripple starts at the spring.
    v.submerged = .9;
    v.ghost = { ...P.source };
    return false;
  }
  const vulnerable = waterPlayerConnected(v, player);
  swim(v, vulnerable ? player : P.source, dt * (difficulty === 'hard' ? 3.5 : 2.7));
  return vulnerable && difficulty !== 'explore' && v.grace === 0 && Math.hypot(v.ghost.x - player.x, v.ghost.z - player.z) <= .72;
}
function advanceCourier(v: WaterState, dt: number): HotelEffect | null {
  if (!v.signalled || v.courier === 'arrived') return null;
  const previous = v.courier;
  if (!waterRouteReady(v)) {
    // The bell can sound before the route opens. If the valve changes during a
    // crossing, the courier can reach the nearest bank before B fills again.
    const eastBank = 100.45, bridgeBank = 87.55;
    const x = waterCourierPoint(v.courierDistance).x;
    if (x > bridgeBank && x < eastBank) {
      const nearest = eastBank - x <= x - bridgeBank ? eastBank : bridgeBank;
      const bankDistance = 102 - nearest;
      v.courierDistance = approach(v.courierDistance, bankDistance, dt * 4);
      v.courier = v.courierDistance === bankDistance ? 'waiting' : 'walking';
    } else {
      v.courier = 'waiting';
    }
    if (previous === 'walking' && v.courier === 'waiting') return effect('Kurir sudah menepi. ' + waterCourierWaitReason(v)!.message);
    return null;
  }
  v.courier = 'walking';
  const resuming = previous === 'waiting' && v.courierDistance > 0;
  v.courierDistance = approach(v.courierDistance, WATER_COURIER_END, dt * 1.7);
  if (v.courierDistance < WATER_COURIER_END) return resuming ? effect('Jalur sudah aman. Kurir melanjutkan perjalanan ke pos.') : null;
  v.courier = 'arrived';
  return effect('Kurir sudah tiba di pos melalui parit kering dan jembatan. Ia mengulurkan surat shift pagi.', 'arrived', 'Kurir Tiba di Pos');
}
export function tickWater(state: HotelState, rawDt: number, player: WaterPoint): HotelEffect | null {
  if (!state.active || !Number.isFinite(rawDt) || rawDt <= 0) return null;
  const v = state.water;
  if (v.demo === 'new') return null;
  const dt = Math.min(rawDt, .2);
  if (v.demo === 'watch') {
    v.demoClock = approach(v.demoClock, 6, dt);
    v.ghost = demoPoint(v.demoClock);
    if (v.demoClock < 6) return null;
    v.demo = 'done';
    v.grace = 4;
    return effect('Tangan berhenti di tepi beton. Penunggu mengikuti air yang tersambung ke sumber. Arahkan talang ke B untuk mengangkat jembatan.', 'ripple', 'Batas Penunggu Genangan');
  }
  v.grace = approach(v.grace, 0, dt);
  v.a = approach(v.a, v.gutter === 'a' ? 1 : 0, dt * .26);
  let bTarget = 1;
  if (v.gutter === 'a') bTarget = v.screenClear ? 0 : .30;
  v.b = approach(v.b, bTarget, dt * .24);
  v.pool = approach(v.pool, v.gutter === 'b' ? 1 : 0, dt * .18);
  const courierEffect = advanceCourier(v, dt);
  if (followWater(v, dt, player, state.difficulty)) {
    state.caught++;
    v.grace = 4;
    v.ghost = { ...P.source };
    v.submerged = .9;
    return { ...effect('Riak mencapai kakimu melalui aliran yang menyatu. Kamu kembali ke titian kering. Gunakan pemisah beton sebelum mendekati arus.'), caught: true, recovery: { ...P.recovery }, sanityPenalty: state.difficulty === 'hard' ? 8 : 4 };
  }
  return courierEffect;
}
export function waterNextAction(v: WaterState): WaterAction {
  if (!v.briefed) return 'briefing';
  if (v.demo !== 'done') return 'demo';
  const reason = waterCourierWaitReason(v);
  if (reason) return reason.action;
  if (!v.signalled) return 'bell';
  if (!v.letterReceived) return 'letter';
  if (!v.gateOpen) return 'gate';
  return 'report';
}
export function waterObjective(v: WaterState): { title: string; detail: string } {
  if (v.reportRead) return { title: 'Serah terima selesai · 06.15', detail: 'Surat shift pagi sudah tercatat. Dari gerbang pos di selatan, gang mengarah kembali ke bengkel.' };
  switch (waterNextAction(v)) {
    case 'briefing': return { title: 'Temukan pos drainase', detail: 'Dari halaman bongkar, masuk bukaan timur lalu baca papan serah terima di titian masuk.' };
    case 'demo': return { title: 'Amati riak dari titian kering', detail: 'Ikuti tanda telapak di tepian utara parit A, di sebelah timur rumah pompa. Perhatikan tangan yang berhenti di tepi beton.' };
    case 'divert': return v.bridgeLatched
      ? { title: 'Keringkan jalur kurir', detail: 'Di rumah pompa, putar talang kembali ke A. Kait menahan jembatan saat kolam turun.' }
      : { title: 'Isi kolam jembatan', detail: 'Putar talang di rumah pompa ke parit B. Daun dan garis ukur memperlihatkan kolam di ujung B terisi.' };
    case 'latch': return v.pool < .96
      ? { title: 'Tunggu jembatan sejajar', detail: 'Kolam masih naik. Tunggu di beton sisi barat sampai tanda kait tegak dan bertuliskan SIAP, lalu pasang kait.' }
      : { title: 'Jembatan sejajar · Pasang kait', detail: 'Kait di sisi barat kolam sudah bertanda SIAP. Pasang kait sebelum mengalihkan air.' };
    case 'screen': return v.b > .45
      ? { title: 'Tunggu arus B surut', detail: 'Talang sudah ke A. Tunggu di titian tengah sampai tanda saringan bertuliskan SIAP, lalu angkat saringan.' }
      : { title: 'Saringan siap dibersihkan', detail: 'Arus B sudah surut. Angkat saringan bertanda SIAP dari titian tengah di antara dua parit.' };
    case 'bell': return v.b > .12
      ? { title: 'Tunggu parit B mengering', detail: 'Saringan sudah terbuka. Pertahankan talang ke A dan tunggu di pos. ' + (v.signalled ? 'Kurir sudah mendengar bel dan akan berjalan saat aman.' : 'Bel boleh dibunyikan sekarang agar kurir bersiap.') }
      : { title: 'Jalur siap · Panggil kurir', detail: 'Bunyikan bel pos di barat jembatan. Parit B sudah kering dan jembatan terkunci.' };
    case 'letter': return v.courier === 'arrived'
      ? { title: 'Terima surat shift pagi', detail: 'Di meja pos, ambil surat yang dibawa kurir.' }
      : { title: 'Tunggu kurir di pos', detail: 'Pertahankan aliran ke A. Lihat kurir menyeberangi parit B dan jembatan untuk menyerahkan surat.' };
    case 'gate': return { title: 'Buka gerbang penerimaan', detail: 'Gunakan gerendel di sisi selatan pos untuk membuka gang menuju bengkel.' };
    case 'report': return { title: 'Catat serah terima 06.15', detail: 'Baca buku penerimaan di meja pos dan catat surat pertama shift pagi.' };
  }
}
