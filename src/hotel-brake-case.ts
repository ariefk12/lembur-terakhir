import type { HotelEffect, HotelState } from './hotel-case';
import {
  BRAKE_CART_X, BRAKE_START_Z, BRAKE_END_Z, BRAKE_LINE_Z, BRAKE_WHEEL_RADIUS,
  BRAKE_POINTS as P, BRAKE_WHEELS, BRAKE_PASSENGER_END, type BrakePoint, type BrakeWheel,
} from './hotel-brake-layout';
export { BRAKE_WHEELS } from './hotel-brake-layout';

export type BrakeAction = 'briefing' | 'demo' | 'brakeUp' | 'brakeDown' | 'chock'
  | 'book' | 'trace' | 'wheel1' | 'wheel2' | 'wheel3' | 'roll' | 'print'
  | 'identify1' | 'identify2' | 'identify3' | 'locker' | 'install'
  | 'resetTest' | 'test' | 'card' | 'record' | 'exit' | 'shortcut' | 'report' | 'inspect';
export interface BrakeCommand { kind: 'brake'; action: BrakeAction }
export interface BrakeState {
  started: boolean; briefed: boolean; copyOwned: boolean; copyFromRope: boolean;
  demo: 'new' | 'watch' | 'done'; demoClock: number; grace: number;
  cart: { z: number; direction: -1 | 1; speed: number; phase: 'idle' | 'windup' | 'rolling' | 'returning'; warnClock: number; wheelAngle: number; cooldown: number; blocked: boolean };
  pressure: { value: number; target: 0 | .5 | 1 };
  chocked: boolean; bookRead: boolean; traceRead: boolean; printRead: boolean;
  bench: { selected: BrakeWheel; travel: number; moving: boolean };
  samples: [boolean, boolean, boolean]; printWheel: 0 | BrakeWheel; identified: 0 | 2;
  shoeOwned: boolean; installed: boolean;
  test: 'idle' | 'resetting' | 'ready' | 'running' | 'failed' | 'passed';
  passengerStart: BrakePoint; passengerDistance: number;
  cardTaken: boolean; recorded: boolean; exitOpen: boolean; shortcutOpen: boolean; reportRead: boolean;
}

export const BRAKE_BOOK = 'BUKU KELUAR RUMAH TROLI\nSHIFT 06.45–07.00 · SENO\nRoda 11: keliling 1,20 m · roda 12: 1,60 m · roda 13: 1,60 m. Nomor sasis ditutup setelah perbaikan.\nPalang cap berulang setiap satu putaran. Empat posisi tapak membagi putaran sama rata; satu tapak hilang pada tiap roda.\nJarak cap saja belum cukup. Gulirkan roda di kertas bengkel, bandingkan juga posisi celah tapaknya dengan jejak lintasan, lalu pilih nomor gerobak di loker sepatu rem.';
export const BRAKE_TRACE = 'LEMBAR JEJAK LINTASAN\nARAH GULIR ↓ · AWAL CAP 0,00 m\nPalang cap berulang di 0,00 · 1,60 · 3,20 m.\nPada setiap putaran, tapak tampak di awal, seperempat dan tiga perempat putaran. Ada satu celah pada setengah putaran: 0,80 m setelah palang pertama.\nCocokkan jarak pengulangan serta posisi celah dengan cetakan roda uji. Kedua tanda harus sesuai; nomor sasis tidak tertulis pada jejak.';
export const BRAKE_TRACE_DATA = { period: 1.6, missing: 2, travel: 3.2 } as const;
export const BRAKE_WINDUP_SECONDS = 2.2;
export const BRAKE_TEST_BRAKING_Z = 67;
const TAU = Math.PI * 2;
const wheel = (id: BrakeWheel) => BRAKE_WHEELS[id - 1];
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));
const approach = (n: number, target: number, amount: number) => Math.abs(target - n) <= amount + 1e-9 ? target : n + Math.sign(target - n) * amount;
const reject = (message: string): HotelEffect => ({ ok: false, message });
function effect(message: string, id?: string, title?: string): HotelEffect {
  return { ok: true, message, evidence: id ? { id: `brake_${id}36`, title: title!, note: message } : undefined };
}

export function newBrake(): BrakeState {
  return {
    started: false, briefed: false, copyOwned: false, copyFromRope: false,
    demo: 'new', demoClock: 0, grace: 0,
    cart: { z: BRAKE_START_Z, direction: 1, speed: 0, phase: 'idle', warnClock: 0, wheelAngle: 0, cooldown: 0, blocked: false },
    pressure: { value: 0, target: 0 }, chocked: false,
    bookRead: false, traceRead: false, printRead: false,
    bench: { selected: 1, travel: 0, moving: false }, samples: [false, false, false], printWheel: 0, identified: 0,
    shoeOwned: false, installed: false, test: 'idle', passengerStart: { x: BRAKE_CART_X, z: BRAKE_START_Z }, passengerDistance: 0,
    cardTaken: false, recorded: false, exitOpen: false, shortcutOpen: false, reportRead: false,
  };
}

/** Actual ink contacts reached by the rolling wheel, in metres from the paper's start. */
export function brakePrintMarks(id: BrakeWheel, travel = wheel(id).period * 2): { at: number; palang: boolean; index: number }[] {
  const spec = wheel(id), step = spec.period / 4, end = clamp(travel, 0, spec.period * 2);
  const marks: { at: number; palang: boolean; index: number }[] = [];
  for (let index = 0; index <= 8; index++) {
    const at = index * step;
    if (at > end + 1e-8) break;
    if (index % 4 !== spec.missing) marks.push({ at, palang: index % 4 === 0, index });
  }
  return marks;
}
export function brakePrintStatus(v: BrakeState): string {
  const id = v.printWheel || v.bench.selected, spec = wheel(id), complete = v.samples[id - 1];
  return `CETAKAN RODA ${spec.number}\n${complete ? 'Dua putaran selesai.' : 'Kertas belum selesai digulir.'}\nPalang berulang setiap ${spec.period.toFixed(2).replace('.', ',')} m. Celah tapak pada bagian ${spec.missing}/4 putaran.\nBandingkan kedua tanda dengan lembar jejak sebelum memilih nomor gerobak di loker.`;
}
export function brakeActionPoint(v: BrakeState, action: BrakeAction): BrakePoint {
  return action === 'inspect' ? { x: BRAKE_CART_X, z: v.cart.z } : action === 'chock' || action === 'install' || action === 'card' ? { x: 102.3, z: v.cart.z } : P[action];
}
export const brakePointFor = brakeActionPoint;
export function brakePassengerPath(v: BrakeState): BrakePoint[] {
  return [v.passengerStart, { x: 106.2, z: v.passengerStart.z }, { x: 106.2, z: 77.8 }, BRAKE_PASSENGER_END];
}
export function brakePassengerLength(v: BrakeState): number {
  const path = brakePassengerPath(v);
  return path.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - path[i].x, p.z - path[i].z), 0);
}
function pathPoint(v: BrakeState, distance: number): BrakePoint {
  const path = brakePassengerPath(v);
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], length = Math.hypot(b.x - a.x, b.z - a.z);
    if (distance > length) { distance -= length; continue; }
    const ratio = length === 0 ? 1 : distance / length;
    return { x: a.x + (b.x - a.x) * ratio, z: a.z + (b.z - a.z) * ratio };
  }
  return { ...BRAKE_PASSENGER_END };
}
export function brakePassengerPoint(v: BrakeState): BrakePoint & { yaw: number } {
  if (v.test !== 'passed') return { x: BRAKE_CART_X, z: v.cart.z, yaw: v.cart.direction > 0 ? 0 : Math.PI };
  const p = pathPoint(v, v.passengerDistance), ahead = pathPoint(v, Math.min(brakePassengerLength(v), v.passengerDistance + .05));
  return { ...p, yaw: Math.hypot(ahead.x - p.x, ahead.z - p.z) < 1e-8 ? Math.PI / 2 : Math.atan2(ahead.x - p.x, ahead.z - p.z) };
}
export function brakeDeparted(v: BrakeState): boolean {
  return v.test === 'passed' && v.passengerDistance === brakePassengerLength(v);
}
/** Readings are derived from the same mechanical state used by the simulation. */
export function brakeInspection(v: BrakeState) {
  const phase = v.cart.blocked ? 'tertahan' : v.cart.phase === 'windup' ? 'ancang-ancang' : v.cart.phase === 'returning' ? 'ditarik kembali' : v.cart.phase === 'rolling' ? v.pressure.value > .05 ? 'mengerem' : 'meluncur' : v.chocked ? 'diganjal' : 'berhenti';
  const reason = v.cart.blocked ? 'Lintasan terhalang; kosongkan jalur troli.' : v.cart.phase !== 'idle' ? 'Tunggu roda diam sebelum menyentuh ganjal atau sepatu.' : !v.shoeOwned ? 'Sepatu pengganti belum diambil dari loker.' : !v.installed && !v.chocked ? 'Pasang ganjal sebelum memasang sepatu rem.' : v.chocked && !v.installed ? 'Sepatu tersedia. Pasang sepatu dahulu; ganjal tetap menahan roda.' : v.chocked ? 'Sepatu terpasang. Ambil ganjal sebelum menyiapkan uji.' : v.test === 'passed' && !brakeDeparted(v) ? 'Tunggu penumpang melewati gerbang dari ceruk aman.' : v.test === 'passed' ? 'Uji lulus. Kartu dapat diambil dari sisi troli.' : 'Roda diam. Kendali uji tersedia dari ceruk.';
  const tests = { idle:'Belum disiapkan', resetting:'Ditarik ke awal', ready:'Siap dimulai', running:'Sedang diuji', failed:'Belum lulus · dapat diulang', passed:'Lulus' };
  return {phase,title:'Troli '+phase,reason,lines:[
    'TROLI · '+phase.toUpperCase(),
    'Tekanan '+Math.round(v.pressure.value*100)+'% → '+Math.round(v.pressure.target*100)+'% · Laju '+v.cart.speed.toFixed(1)+' m/s',
    'Ganjal: '+(v.chocked?'terpasang':'belum terpasang')+' · Sepatu: '+(v.installed?'terpasang':v.shoeOwned?'dibawa':'belum diperoleh'),
    'Uji: '+tests[v.test],reason,
  ]};
}
export function brakePrimaryAction(v: BrakeState): 'install'|'chock' {
  return v.chocked && v.shoeOwned && !v.installed ? 'install' : 'chock';
}
export function brakeCanObserve(player: BrakePoint): boolean {
  return player.x >= 90.3 && player.x <= 99.65 && player.z >= 54.8 && player.z <= 78.6;
}
export function brakeWaitingPoints(): BrakePoint[] {
  return [{x:97.5,z:65},{x:98.4,z:67.5},{x:P.demo.x,z:P.demo.z}];
}
export function brakeGuideWait(v: BrakeState, player: BrakePoint): {point:BrakePoint;label:string}|null {
  if (!v.briefed || v.demo === 'new' || v.reportRead) return null;
  const departing=v.test==='passed'&&!brakeDeparted(v);
  if (v.cart.phase==='idle' && v.demo!=='watch' && !departing) return null;
  const point=brakeWaitingPoints().sort((a,b)=>Math.hypot(a.x-player.x,a.z-player.z)-Math.hypot(b.x-player.x,b.z-player.z))[0];
  return {point,label:departing?'Tunggu penumpang melewati gerbang':'Amati troli dari ceruk aman'};
}
const numberIn = (n: unknown, low: number, high: number) => typeof n === 'number' && Number.isFinite(n) && n >= low && n <= high;
export function validBrake(v: BrakeState): boolean {
  if (!v || typeof v !== 'object' || !v.cart || !v.pressure || !v.bench || !v.passengerStart || !Array.isArray(v.samples) || v.samples.length !== 3) return false;
  if (![v.started, v.briefed, v.copyOwned, v.copyFromRope, v.chocked, v.bookRead, v.traceRead, v.printRead, v.bench.moving, ...v.samples, v.shoeOwned, v.installed, v.cardTaken, v.recorded, v.exitOpen, v.shortcutOpen, v.reportRead, v.cart.blocked].every(n => typeof n === 'boolean')) return false;
  if (!['new', 'watch', 'done'].includes(v.demo) || !numberIn(v.demoClock, 0, 12) || !numberIn(v.grace, 0, 4)) return false;
  if (v.demo === 'new' && v.demoClock !== 0 || v.demo === 'done' && v.demoClock !== 12 || v.demo === 'watch' && v.demoClock >= 12) return false;
  if (!numberIn(v.cart.z, BRAKE_START_Z, BRAKE_END_Z) || ![-1, 1].includes(v.cart.direction) || !numberIn(v.cart.speed, 0, 5.6) || !['idle', 'windup', 'rolling', 'returning'].includes(v.cart.phase)) return false;
  if (!numberIn(v.cart.warnClock, 0, BRAKE_WINDUP_SECONDS) || !numberIn(v.cart.wheelAngle, 0, TAU) || !numberIn(v.cart.cooldown, 0, 3)) return false;
  if ((v.cart.phase === 'idle' || v.cart.phase === 'windup') && v.cart.speed !== 0 || (v.cart.phase === 'rolling' || v.cart.phase === 'returning') && v.cart.speed <= 0) return false;
  if (v.cart.phase !== 'windup' && v.cart.warnClock !== 0 || v.cart.phase === 'windup' && v.cart.warnClock <= 0) return false;
  if (v.cart.blocked && v.cart.phase !== 'rolling' && v.cart.phase !== 'returning') return false;
  if (!numberIn(v.pressure.value, 0, 1) || ![0, .5, 1].includes(v.pressure.target)) return false;
  if (v.chocked && (v.cart.phase !== 'idle' || v.cart.speed !== 0)) return false;
  if (![1, 2, 3].includes(v.bench.selected) || !numberIn(v.bench.travel, 0, wheel(v.bench.selected).period * 2) || v.bench.moving && v.bench.travel >= wheel(v.bench.selected).period * 2) return false;
  if (![0, 1, 2, 3].includes(v.printWheel) || v.printWheel !== 0 && !v.samples[v.printWheel - 1] || v.printRead && v.printWheel === 0 || ![0, 2].includes(v.identified)) return false;
  if (v.identified === 2 && (!v.bookRead || !v.traceRead || !v.printRead || !v.samples[1]) || v.shoeOwned && v.identified !== 2 || v.installed && !v.shoeOwned) return false;
  if (v.briefed !== v.copyOwned || v.briefed && !v.started || v.copyFromRope && !v.copyOwned) return false;
  if (!v.briefed && (v.demo !== 'new' || v.shortcutOpen || v.bookRead || v.traceRead)) return false;
  if (!['idle', 'resetting', 'ready', 'running', 'failed', 'passed'].includes(v.test)) return false;
  if (v.demo === 'watch' && (v.test !== 'idle' || v.chocked || v.cart.phase === 'idle')) return false;
  if (v.cart.phase === 'returning' && v.demo !== 'watch' && v.test !== 'resetting' || v.test === 'resetting' && v.cart.phase !== 'returning') return false;
  if (v.test === 'ready' && (v.cart.phase !== 'idle' || v.cart.z !== BRAKE_START_Z || v.cart.speed !== 0)) return false;
  if (v.test === 'running' && (v.cart.phase !== 'windup' && v.cart.phase !== 'rolling' || v.cart.direction !== 1)) return false;
  if (!numberIn(v.passengerStart.x, BRAKE_CART_X, BRAKE_CART_X) || !numberIn(v.passengerStart.z, BRAKE_START_Z, BRAKE_END_Z) || !numberIn(v.passengerDistance, 0, brakePassengerLength(v))) return false;
  if (v.test === 'passed') {
    if (!v.installed || v.cart.phase !== 'idle' || v.cart.z >= BRAKE_LINE_Z || v.passengerStart.z !== v.cart.z || v.pressure.target !== 1) return false;
  } else if (v.passengerDistance !== 0 || v.passengerStart.z !== BRAKE_START_Z) return false;
  if (v.cardTaken && !brakeDeparted(v) || v.recorded && (!v.cardTaken || !v.copyOwned) || v.exitOpen && !v.recorded || v.reportRead && !v.exitOpen) return false;
  if (v.demo === 'new' && (v.cart.z !== BRAKE_START_Z || v.cart.phase !== 'idle' || v.cart.direction !== 1 || v.cart.cooldown !== 0 || v.cart.blocked || v.cart.wheelAngle !== 0 || v.pressure.value !== 0 || v.pressure.target !== 0 || v.chocked || v.bookRead || v.traceRead || v.bench.travel !== 0 || v.bench.moving || v.bench.selected !== 1 || v.samples.some(Boolean) || v.printWheel !== 0 || v.printRead || v.identified !== 0 || v.shoeOwned || v.test !== 'idle' || v.grace !== 0)) return false;
  return true;
}

export function brakeReport(v: BrakeState): string {
  return v.reportRead ? 'RUMAH TROLI · LAPORAN 07.00\nJejak putaran dan celah tapak cocok dengan gerobak 12. Sepatu rem pengganti terpasang. Uji berhenti selesai sebelum garis larangan. Penumpang turun dan melewati pintu pagi. Kartu keluar dicatat bersama salinan Seno. Gerendel akhir terbuka.' : 'Rumah Troli menunggu pembuktian jejak roda, uji rem dan kartu keluar penumpang.';
}
function startWindup(v: BrakeState, direction: -1 | 1): void {
  v.cart.direction = direction; v.cart.phase = 'windup'; v.cart.speed = 0;
  v.cart.warnClock = BRAKE_WINDUP_SECONDS; v.cart.blocked = false;
}
function stopCart(v: BrakeState): void {
  v.cart.speed = 0; v.cart.phase = 'idle'; v.cart.warnClock = 0; v.cart.cooldown = 3; v.cart.blocked = false;
}
function prepareReturn(v: BrakeState): void {
  v.pressure.target = 0; v.cart.blocked = false; v.cart.warnClock = 0;
  if (v.cart.z === BRAKE_START_Z) {
    stopCart(v);
    if (v.demo === 'watch') startWindup(v, 1);
    else { v.test = 'ready'; v.pressure.target = 1; }
  } else {
    v.cart.direction = -1; v.cart.speed = 1.25; v.cart.phase = 'returning';
  }
}

export function brakeAction(state: HotelState, action: BrakeAction, player?: BrakePoint): HotelEffect {
  const v = state.brake;
  if (!state.active) return reject('Lanjutkan perjalanan sebelum memakai alat rumah troli.');
  const point = brakeActionPoint(v, action);
  const reach=player?(action==='inspect'?Math.min(Math.hypot(player.x-102.3,player.z-v.cart.z),Math.hypot(player.x-105.7,player.z-v.cart.z)):Math.hypot(player.x-point.x,player.z-point.z)):0;
  if (reach > 2.1) return reject('Dekati kendali, meja bengkel atau sisi roda yang ingin diperiksa.');
  if (action === 'briefing') {
    if (v.briefed) return effect('Amati penumpang dari kaca pos. Hentikan roda sebelum memasang ganjal, lalu cocokkan dua tanda jejak di bengkel.');
    if (!v.started && !state.rope.copyTaken) return reject('Ambil salinan serah terima Seno di Balai Muat sebelum memasuki rumah troli.');
    v.started = v.briefed = v.copyOwned = true; v.copyFromRope = state.rope.copyTaken;
    return effect(v.copyFromRope ? 'Salinan Seno diterima di pos. Amati arah roda dan ancang-ancang penumpang dari balik kaca sebelum memasuki lintasan.' : 'Pos menyediakan salinan awal Seno untuk pemeriksaan ini. Amati arah roda dan ancang-ancang penumpang dari balik kaca sebelum memasuki lintasan.', 'brief', 'Rumah Troli · Salinan Seno');
  }
  if (!v.briefed) return reject('Baca papan pemeriksaan di pos kaca dahulu.');
  if (action === 'inspect') return effect(brakeInspection(v).lines.join('\n'));
  if (action === 'shortcut') {
    if (player && player.z <= 57) return reject('Buka pintu pintas dari sisi dalam Rumah Troli.');
    v.shortcutOpen = true;
    return { ...effect('Pintu pintas terbuka dari dalam menuju Balai Muat. Jejak ban menuntun kembali ke bengkel rumah troli.'), cue: 'door', cuePosition: { ...P.shortcut, y: 1.2 } };
  }
  if (action === 'demo') {
    if (v.demo === 'watch') return effect('Perhatikan sosok menunduk dan roda sejajar. Arah gerobak tetap selama meluncur. Tunggu contoh selesai di balik kaca.');
    if (v.test === 'passed') return effect('Penumpang telah turun. Catatan contoh tetap tersimpan: arah terkunci setelah ancang-ancang dan tekanan rem mengurangi laju bertahap.');
    if (v.cart.phase !== 'idle') return reject('Tunggu roda berhenti sebelum mengulang contoh aman.');
    if (v.chocked) return reject('Ambil ganjal dari roda yang diam sebelum mengulang contoh aman. Bukti bengkel tetap tersimpan.');
    v.demo = 'watch'; v.demoClock = 0; v.test = 'idle'; prepareReturn(v);
    return effect('Tetap di balik kaca. Gerobak kembali perlahan ke tanda awal, penumpang menunduk, lalu roda meluncur lurus. Perhatikan bantalan menekan dan roda melambat.');
  }
  if (v.demo === 'new') return reject('Amati contoh aman dari tanda di balik kaca pos dahulu.');
  if (action === 'book') { v.bookRead = true; return effect(BRAKE_BOOK, 'book', 'Buku Keluar · Roda Rumah Troli'); }
  if (action === 'trace') { v.traceRead = true; return effect(BRAKE_TRACE, 'trace', 'Jejak Ban · Dua Tanda'); }
  if (action === 'print') {
    if (!v.printWheel) return reject('Pilih roda kandidat lalu gulirkan dua putaran di atas kertas bengkel dahulu.');
    v.printRead = true; return effect(brakePrintStatus(v), 'print', 'Cetakan Roda Uji');
  }
  if (action.startsWith('identify')) {
    if (!v.bookRead || !v.traceRead || !v.printRead) return reject('Baca buku dan lembar jejak serta periksa cetakan yang benar-benar sudah digulir.');
    const id = Number(action.slice(-1)) as BrakeWheel;
    if (!v.samples[id - 1]) return reject('Gulirkan roda bernomor itu di atas kertas sebelum memilihnya.');
    if (id !== 2) return reject(id === 1 ? 'Jarak pengulangan cetakan roda 11 lebih pendek dari jejak lintasan. Bandingkan kembali palang cap dan celah tapaknya.' : 'Jarak pengulangan roda 13 sesuai, tetapi celah tapaknya berada di tiga perempat putaran. Jejak kehilangan tapak pada setengah putaran.');
    v.identified = 2; return effect('Dua tanda cocok dengan gerobak 12: palang setiap 1,60 m dan celah tapak pada setengah putaran. Loker sepatu rem 12 terbuka.', 'match', 'Gerobak 12 · Jejak Cocok');
  }
  if (action === 'locker') {
    if (v.identified !== 2) return reject('Loker memerlukan nomor gerobak yang dibuktikan oleh dua tanda jejak.');
    v.shoeOwned = true; return effect('Sepatu rem pengganti untuk gerobak 12 diambil. Hentikan roda dan pasang ganjal sebelum memasangnya.', 'shoe', 'Sepatu Rem Pengganti');
  }
  if (v.demo === 'watch') return reject('Tunggu contoh aman selesai sebelum memakai alat bergerak.');
  if (action === 'card') {
    if (!brakeDeparted(v)) return reject('Tunggu penumpang turun dan berjalan melewati pintu pagi. Kartu ditinggalkan pada gerobak.');
    v.cardTaken = true; return effect('Kartu keluar diambil dari tempat duduk gerobak. Pasangkan dengan salinan Seno pada buku pos.', 'card', 'Kartu Keluar Penumpang');
  }
  if (action === 'record') {
    if (!v.cardTaken || !v.copyOwned) return reject('Bawa kartu keluar penumpang dan salinan Seno ke buku pos dahulu.');
    v.recorded = true; return effect('Kartu keluar dan salinan Seno dicatat pada dua kolom buku. Gerendel pintu pagi dapat dibuka.', 'record', 'Pemeriksaan Shift Ditutup');
  }
  if (action === 'exit') {
    if (!v.recorded) return reject('Catat kartu keluar bersama salinan Seno pada buku pos dahulu.');
    v.exitOpen = true; return { ...effect('Gerendel pintu pagi terbuka. Buku laporan 07.00 berada di halaman setelah pintu.'), cue: 'door', cuePosition: { ...P.exit, y: 1.2 } };
  }
  if (action === 'report') {
    if (!v.exitOpen) return reject('Buka gerendel pintu pagi setelah pencatatan kartu selesai.');
    v.reportRead = true; return effect(brakeReport(v), 'report', 'Rem Terakhir · Laporan 07.00');
  }
  if (action === 'wheel1' || action === 'wheel2' || action === 'wheel3') {
    if (v.bench.moving) return reject('Tunggu roda uji menyelesaikan dua putaran sebelum menukar kandidat.');
    v.bench.selected = Number(action.slice(-1)) as BrakeWheel; v.bench.travel = 0;
    return effect(`Roda ${wheel(v.bench.selected).number} dipasang pada jalur kertas. Gulirkan untuk melihat jarak cap dan celah tapaknya.`);
  }
  if (action === 'roll') {
    if (v.bench.moving) return effect('Roda sedang menggulir. Cap bertambah hanya saat tapaknya menyentuh kertas.');
    v.bench.travel = 0; v.bench.moving = true;
    return effect('Roda uji mulai menggulir di atas kertas. Perhatikan dua palang cap berulang dan satu celah pada tiap putaran.');
  }
  if (v.test === 'passed') return reject('Uji selesai dan penumpang sudah turun. Ambil kartu keluar lalu tutup pencatatan shift.');
  if (action === 'brakeUp' || action === 'brakeDown') {
    if (v.test === 'resetting' || v.test === 'running') return reject('Kendali uji memakai tekanan yang sama setiap percobaan. Tunggu roda berhenti untuk mengatur rem manual.');
    v.pressure.target = clamp(v.pressure.target + (action === 'brakeUp' ? .5 : -.5), 0, 1) as 0 | .5 | 1;
    return effect(v.pressure.target === 1 ? 'Engkol meminta tekanan penuh. Bantalan bergerak mendekat; roda memerlukan jarak untuk berhenti.' : v.pressure.target === .5 ? 'Engkol meminta tekanan setengah. Bantalan menyesuaikan bertahap; amati laju roda sebelum mendekati gerobak.' : v.chocked ? 'Tekanan rem dilepas. Ganjal fisik tetap menahan roda.' : 'Tekanan rem dilepas. Gerobak dapat menyiapkan terjangan berikutnya setelah roda diam.');
  }
  if (action === 'chock') {
    if (v.cart.phase !== 'idle' || v.cart.speed !== 0) return reject('Roda belum diam. Tunggu laju nol di luar lintasan sebelum menyentuh ganjal.');
    v.chocked = !v.chocked;
    return effect(v.chocked ? 'Ganjal dipasang rapat pada roda. Gerobak tetap diam saat rem dilonggarkan; sepatu rem dapat diperiksa dari samping.' : 'Ganjal diambil dari roda yang diam. Jaga tekanan rem atau bersiap menyingkir saat gerobak kembali menyiapkan terjangan.');
  }
  if (action === 'install') {
    if (!v.shoeOwned) return reject('Ambil sepatu rem yang sesuai dari loker bengkel dahulu.');
    if (v.cart.phase !== 'idle' || !v.chocked) return reject('Hentikan roda sepenuhnya dan pasang ganjal sebelum memasang sepatu rem.');
    v.installed = true; return effect('Sepatu rem pengganti terpasang pada gerobak yang diganjal. Ambil ganjal, lalu siapkan uji pendek dari kendali di ceruk.', 'install', 'Sepatu Rem Terpasang');
  }
  if (action === 'resetTest') {
    if (v.cart.phase !== 'idle') return reject('Tunggu roda berhenti sebelum mengembalikan gerobak ke tanda awal uji.');
    if (v.chocked) return reject('Ambil ganjal dari roda yang sudah diam sebelum mengembalikan gerobak ke tanda awal.');
    v.test = 'resetting'; prepareReturn(v);
    return effect(v.cart.z === BRAKE_START_Z ? 'Gerobak sudah di tanda awal. Mulai uji dari sisi aman; rem mencengkeram saat melewati patokan uji.' : 'Pengerek uji mengembalikan gerobak perlahan ke tanda awal. Tetap di ceruk sampai roda diam. Bukti dan sepatu rem tetap tersimpan.');
  }
  if (action === 'test') {
    if (v.test !== 'ready') return reject('Siapkan ulang gerobak pada tanda awal uji dahulu.');
    if (v.chocked) return reject('Ambil ganjal dari roda yang diam sebelum memulai uji gerak.');
    v.test = 'running'; v.pressure.target = 0; startWindup(v, 1);
    return effect('Uji dimulai dari sisi aman. Penumpang bersiap, lalu gerobak meluncur. Bantalan otomatis menekan pada patokan; gerobak harus berhenti sebelum garis larangan.');
  }
  return reject('Periksa kendali atau meja bengkel yang ingin dipakai.');
}

function clearSegment(a: BrakePoint, b: BrakePoint, canWalk?: (p: BrakePoint) => boolean): boolean {
  if (!canWalk) return true;
  const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / .1));
  for (let i = 1; i <= steps; i++) if (!canWalk({ x: a.x + (b.x - a.x) * i / steps, z: a.z + (b.z - a.z) * i / steps })) return false;
  return true;
}
function advanceCart(v: BrakeState, distance: number, canWalk?: (p: BrakePoint) => boolean): boolean {
  const nextZ = clamp(v.cart.z + v.cart.direction * distance, BRAKE_START_Z, BRAKE_END_Z);
  const blocked = !clearSegment({ x: BRAKE_CART_X, z: v.cart.z }, { x: BRAKE_CART_X, z: nextZ }, canWalk);
  v.cart.blocked = blocked;
  if (blocked) return false;
  const moved = nextZ - v.cart.z;
  v.cart.z = nextZ;
  v.cart.wheelAngle = ((v.cart.wheelAngle + moved / BRAKE_WHEEL_RADIUS) % TAU + TAU) % TAU;
  return true;
}
function movePassenger(v: BrakeState, dt: number, canWalk?: (p: BrakePoint) => boolean): void {
  const length = brakePassengerLength(v);
  let distance = v.passengerDistance, remaining = dt * 1.55, offset = 0;
  const path = brakePassengerPath(v);
  for (let i = 1; i < path.length && remaining > 1e-9; i++) {
    const a = path[i - 1], b = path[i], segment = Math.hypot(b.x - a.x, b.z - a.z);
    if (distance >= offset + segment - 1e-8) { offset += segment; continue; }
    const amount = Math.min(remaining, offset + segment - distance);
    if (!clearSegment(pathPoint(v, distance), pathPoint(v, distance + amount), canWalk)) break;
    distance += amount; remaining -= amount; offset += segment;
  }
  v.passengerDistance = length - distance < 1e-7 ? length : Math.min(length, distance);
}
function finishMotion(v: BrakeState): HotelEffect | null {
  stopCart(v);
  if (v.demo === 'watch') {
    v.demo = 'done'; v.demoClock = 12; v.pressure.target = 1; v.grace = 4;
    return effect('Arah roda tetap selama gerobak bergerak. Tekanan bertambah sebelum lajunya turun; tunggu roda diam lalu pasang ganjal dari samping. Contoh dapat diulang dari pos kaca.', 'rule', 'Arah Terjangan dan Jarak Berhenti');
  }
  if (v.test === 'running') {
    if (v.installed && v.cart.z < BRAKE_LINE_Z) {
      v.test = 'passed'; v.passengerStart = { x: BRAKE_CART_X, z: v.cart.z }; v.passengerDistance = 0; v.pressure.target = 1;
      return effect('Roda berhenti sebelum garis larangan. Penumpang turun dan berjalan ke pintu pagi; tunggu ia lewat lalu ambil kartu yang ditinggalkan pada kursi.', 'test', 'Uji Rem Berhasil');
    }
    v.test = 'failed';
    return effect('Gerobak belum berhenti sesuai patokan. Tunggu roda diam, periksa sepatu rem lalu siapkan ulang uji. Bukti bengkel tetap dibawa.');
  }
  return effect('Roda berhenti. Dekati dari samping dan pasang ganjal sebelum memeriksa gerobak.');
}

export function tickBrake(state: HotelState, rawDt: number, player: BrakePoint, canWalk?: (p: BrakePoint) => boolean): HotelEffect | null {
  if (!state.active || !Number.isFinite(rawDt) || rawDt <= 0) return null;
  const v = state.brake;
  if (v.demo === 'new' || v.reportRead) return null;
  const dt = Math.min(rawDt, .2);
  v.grace = approach(v.grace, 0, dt);
  v.cart.cooldown = approach(v.cart.cooldown, 0, dt);
  v.pressure.value = approach(v.pressure.value, v.pressure.target, dt * .7);
  let result: HotelEffect | null = null;
  if (v.bench.moving) {
    v.bench.travel = approach(v.bench.travel, wheel(v.bench.selected).period * 2, dt * .7);
    if (v.bench.travel === wheel(v.bench.selected).period * 2) {
      v.bench.moving = false; v.samples[v.bench.selected - 1] = true; v.printWheel = v.bench.selected;
      result = effect('Roda selesai dua putaran. Cetakan bertambah dari sentuhan tapak yang nyata; periksa kertas lalu cocokkan kedua tanda jejak.');
    }
  }
  if (v.test === 'passed') {
    const was = brakeDeparted(v); movePassenger(v, dt, canWalk);
    return !was && brakeDeparted(v) ? effect('Penumpang melewati pintu pagi. Kartu keluar tertinggal pada kursi gerobak; ambil dari sisi roda yang diam.', 'departure', 'Penumpang Melewati Pintu Pagi') : result;
  }
  if (v.cart.phase === 'returning') {
    if (advanceCart(v, v.cart.speed * dt, canWalk) && v.cart.z === BRAKE_START_Z) {
      stopCart(v);
      if (v.demo === 'watch') startWindup(v, 1);
      else { v.test = 'ready'; v.pressure.target = 1; result = effect('Gerobak tiba di tanda awal dan roda diam. Mulai uji dari kendali di ceruk.'); }
    }
  } else if (v.cart.phase === 'windup') {
    v.cart.warnClock = approach(v.cart.warnClock, 0, dt);
    if (v.cart.warnClock === 0) {
      v.cart.phase = 'rolling'; v.cart.speed = v.test === 'running' ? 4 : 3.6;
      result = effect('Roda sudah sejajar. Gerobak meluncur lurus; menyingkirlah ke sisi lintasan sebelum mengatur tekanan.');
    }
  } else if (v.cart.phase === 'rolling') {
    if ((v.demo === 'watch' || v.test === 'running') && v.cart.z >= BRAKE_TEST_BRAKING_Z) v.pressure.target = 1;
    const decel = v.pressure.value * (v.installed ? 4.8 : .85) - (1 - v.pressure.value) * .45;
    const nextSpeed = clamp(v.cart.speed - decel * dt, 0, 5.6);
    const distance = (v.cart.speed + nextSpeed) * .5 * dt;
    const moved = advanceCart(v, distance, canWalk);
    if (moved) {
      v.cart.speed = nextSpeed;
      const buffer = v.cart.direction === 1 ? v.cart.z === BRAKE_END_Z : v.cart.z === BRAKE_START_Z;
      if (v.cart.speed === 0 || buffer) result = finishMotion(v) ?? result;
      else if (v.test === 'running' && v.cart.z >= BRAKE_LINE_Z) {
        v.test = 'failed'; v.pressure.target = 1;
        result = effect('Gerobak melewati garis larangan saat roda masih bergerak. Rem tetap menekan sampai berhenti. Periksa sepatu rem dan siapkan ulang uji dari sisi aman.');
      }
    }
  } else if (!v.chocked && v.demo !== 'watch' && v.test === 'idle' && v.pressure.target === 0 && v.cart.cooldown === 0 && v.grace === 0 && player.x >= 100.7 && player.x <= 107.5 && player.z >= 60 && player.z <= 78.5) {
    const direction: -1 | 1 = v.cart.z <= BRAKE_START_Z + .1 ? 1 : v.cart.z >= BRAKE_END_Z - .1 ? -1 : player.z >= v.cart.z ? 1 : -1;
    startWindup(v, direction);
    result = effect('Penumpang menunduk. Roda menghadap ' + (direction === 1 ? 'ujung selatan' : 'ujung utara') + '; sesudah meluncur, arah itu tetap sampai roda berhenti.');
  }
  if (v.demo === 'watch' && v.cart.phase !== 'returning') v.demoClock = Math.min(11.9, v.demoClock + dt);
  if (v.demo !== 'watch' && v.cart.phase === 'rolling' && v.grace === 0 && state.difficulty !== 'explore' && Math.abs(player.x - BRAKE_CART_X) < 1.15 && Math.abs(player.z - v.cart.z) < 1.1) {
    state.caught++; v.grace = 4; v.pressure.target = 1;
    return { ...effect('Gerobak mencapai lintasanmu. Kamu kembali ke pos kaca bersama semua bukti. Tunggu roda diam dan baca arah ancang-ancang sebelum mendekat lagi.'), caught: true, recovery: { ...P.recovery }, sanityPenalty: state.difficulty === 'hard' ? 8 : 4 };
  }
  return result;
}

export function brakeNextAction(v: BrakeState): BrakeAction {
  if (!v.briefed) return 'briefing';
  if (v.demo !== 'done') return 'demo';
  if (v.test === 'passed') return !v.cardTaken ? 'card' : !v.recorded ? 'record' : !v.exitOpen ? 'exit' : 'report';
  if (v.cart.phase !== 'idle') return 'brakeUp';
  if (!v.chocked && !v.installed) return v.pressure.target < 1 ? 'brakeUp' : 'chock';
  if (!v.bookRead) return 'book';
  if (!v.traceRead) return 'trace';
  if (!v.printWheel) return 'roll';
  if (!v.printRead) return 'print';
  // The guide never chooses a candidate on the player's behalf.
  if (!v.identified) return 'print';
  if (!v.shoeOwned) return 'locker';
  if (!v.installed) return v.chocked ? 'install' : 'chock';
  if (v.chocked) return 'chock';
  if (v.test === 'ready') return 'test';
  return 'resetTest';
}
export function brakeObjective(v: BrakeState): { title: string; detail: string } {
  if (v.reportRead) return { title: 'Rem Terakhir selesai · 07.00', detail: 'Gerobak terbukti lewat dua tanda jejak. Uji rem berhasil, kartu dan salinan Seno dicatat. Bukti dapat dibaca kembali melalui Tas; pintu pintas menuju Balai Muat ada di utara lintasan.' };
  if (v.demo === 'watch') return { title: 'Amati ancang-ancang dari pos kaca', detail: 'Tetap di balik kaca. Gerobak kembali ke tanda awal lalu meluncur; arah roda terkunci selama bergerak. Bantalan menekan bertahap sebelum roda berhenti.' };
  if (v.test === 'resetting') return { title: 'Tunggu gerobak kembali ke tanda awal', detail: v.cart.blocked ? 'Pengerek tertahan oleh halangan. Kosongkan lintasan agar persiapan uji melanjutkan.' : 'Pengerek membawa gerobak perlahan ke utara. Tunggu dari ceruk sampai roda diam.' };
  if (v.test === 'running') return { title: 'Amati jarak berhenti dari ceruk', detail: 'Bantalan menekan pada patokan yang sama. Roda harus berhenti sebelum garis larangan; bila melewatinya, uji dapat disiapkan ulang setelah roda diam.' };
  if (v.test === 'passed' && !brakeDeparted(v)) return { title: 'Tunggu penumpang melewati pintu pagi', detail: 'Sosok turun dari kursi dan berjalan di sisi timur lintasan. Biarkan jalurnya lapang. Kartu akan ditinggalkan pada kursi gerobak.' };
  switch (brakeNextAction(v)) {
    case 'briefing': return { title: 'Temukan Rumah Troli', detail: 'Dari halaman akhir Balai Muat, ikuti jejak roda ke timur lalu masuk pos kaca melalui bukaan selatan.' };
    case 'demo': return { title: 'Amati contoh aman di pos kaca', detail: 'Dekati tanda pengamatan di balik kaca. Perhatikan penumpang menunduk, roda sejajar dan gerobak meluncur lurus.' };
    case 'brakeUp': return { title: v.cart.phase === 'idle' ? 'Tekan bantalan sebelum mendekati roda' : 'Tunggu roda melambat dari ceruk', detail: v.cart.blocked ? 'Lintasan gerobak terhalang. Tetap di sisi aman; gerobak melanjutkan setelah jalur lapang.' : 'Putar engkol menuju tekanan penuh dari sisi barat. Bantalan perlu waktu untuk mencengkeram. Mendekatlah hanya setelah roda benar-benar diam.' };
    case 'chock': return { title: v.chocked ? 'Ambil ganjal sebelum uji gerak' : 'Pasang ganjal pada roda yang diam', detail: v.chocked ? 'Sepatu rem sudah terpasang. Ambil ganjal dari sisi roda, lalu kembali ke kendali persiapan uji di ceruk.' : 'Dekati sisi barat gerobak yang telah berhenti. Pasang ganjal agar roda tetap diam saat tekanan rem dilonggarkan.' };
    case 'book': return { title: 'Baca buku keluar di bengkel', detail: 'Buku mencatat cara membaca jarak pengulangan cap dan celah tapak. Kertas dapat diperbesar dan dibaca kembali melalui Tas.' };
    case 'trace': return { title: 'Periksa dua tanda pada jejak lintasan', detail: 'Amati jarak palang cap serta bagian tapak yang hilang pada lembar jejak bengkel. Cocokkan keduanya lewat percobaan roda.' };
    case 'roll': return { title: v.bench.moving ? 'Tunggu roda mencetak dua putaran' : 'Gulirkan roda kandidat di atas kertas', detail: 'Pilih roda 11, 12 atau 13 pada rak, lalu pakai jalur kertas. Cap muncul sesuai jarak yang benar-benar ditempuh roda.' };
    case 'print': return { title: v.identified ? 'Periksa cetakan roda' : 'Bandingkan cetakan dan pilih nomor gerobak', detail: 'Buka kertas cetakan. Bandingkan jarak pengulangan serta posisi celah dengan jejak, coba roda lain bila perlu, lalu pilih nomor pada loker. Jarak saja belum cukup.' };
    case 'locker': return { title: 'Ambil sepatu rem dari loker yang terbuka', detail: 'Nomor gerobak telah dibuktikan. Ambil sepatu rem pengganti di loker bengkel, lalu bawa ke sisi roda yang diganjal.' };
    case 'install': return { title: 'Pasang sepatu rem pengganti', detail: 'Dekati sisi gerobak yang diganjal. Pasang sepatu rem sebelum mengembalikannya ke tanda awal uji.' };
    case 'resetTest': return { title: v.test === 'failed' ? 'Siapkan ulang uji setelah memeriksa rem' : 'Kembalikan gerobak ke tanda awal uji', detail: 'Pastikan roda diam dan ganjal telah diambil. Gunakan kendali persiapan dari ceruk; gerobak ditarik kembali bertahap.' };
    case 'test': return { title: 'Mulai uji rem dari sisi aman', detail: 'Gerobak siap di tanda awal dan ganjal sudah diambil. Mulai dari ceruk, amati bantalan mencengkeram dan gerobak berhenti sebelum garis larangan.' };
    case 'card': return { title: 'Ambil kartu dari kursi gerobak', detail: 'Penumpang sudah melewati pintu pagi. Dekati sisi barat gerobak yang diam dan ambil kartu yang tertinggal.' };
    case 'record': return { title: 'Catat kartu bersama salinan Seno', detail: 'Bawa kartu keluar ke buku pos di selatan bengkel. Kedua dokumen menutup pemeriksaan shift pagi.' };
    case 'exit': return { title: 'Buka gerendel pintu pagi', detail: 'Pencatatan selesai. Buka pintu di ujung selatan bengkel untuk mencapai halaman laporan.' };
    case 'report': return { title: 'Baca laporan 07.00', detail: 'Buku laporan ada di meja halaman setelah pintu pagi. Temuan dan keadaan akhir tersimpan setelah Lanjutkan.' };
    default: return { title: 'Periksa rumah troli dari sisi aman', detail: 'Gunakan ceruk barat untuk mengamati lintasan dan membaca bantalan rem.' };
  }
}
