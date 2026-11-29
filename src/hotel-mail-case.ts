import type { HotelEffect, HotelState } from './hotel-case';
import {
  MAIL_LOKETS, MAIL_POINTS as P, mailGhostPath, mailOnGhostRoute,
  type MailDestination, type MailPoint,
} from './hotel-mail-layout';

export type MailAction = 'briefing' | 'demo' | 'destination1' | 'destination2' | 'destination3'
  | 'envelope' | 'book' | 'address1' | 'address2' | 'address3'
  | 'deliver1' | 'deliver2' | 'deliver3' | 'retrieve' | 'receipt' | 'exit' | 'shortcut' | 'report';
export interface MailCommand { kind: 'mail'; action: MailAction }
export interface MailState {
  started: boolean;
  briefed: boolean;
  demo: 'new' | 'watch' | 'done';
  demoClock: number;
  board: { target: MailDestination; settled: MailDestination; remaining: number };
  ghost: MailPoint & { yaw: number };
  grace: number;
  letter: 'none' | 'held' | 'tray' | 'delivered';
  envelopeRead: boolean;
  bookRead: boolean;
  address: 0 | 2;
  wrongReturns: number;
  receiptTaken: boolean;
  exitOpen: boolean;
  shortcutOpen: boolean;
  reportRead: boolean;
}

export const MAIL_ENVELOPE_CLUES = { origin: 'KAPAS', route: '7' } as const;
export const MAIL_ROUTE_ROWS = [
  { destination: 1, number: '11', origin: 'KAPAS', route: '4' },
  { destination: 2, number: '12', origin: 'KAPAS', route: '7' },
  { destination: 3, number: '13', origin: 'MELATI', route: '7' },
] as const;
export const MAIL_ENVELOPE = 'SURAT PERTAMA SHIFT PAGI · 06.15\nCAP ASAL · KAPAS\nKODE YANG TERSISA · RUTE 7\nNomor kotak tujuan terhapus. Periksa buku distribusi. Cocokkan cap asal dan rute pada baris yang sama.';
export const MAIL_BOOK = 'BUKU DISTRIBUSI SHIFT PAGI\n' + MAIL_ROUTE_ROWS.map(row => 'KOTAK ' + row.number + ' · ASAL ' + row.origin + ' · RUTE ' + row.route).join('\n') + '\nNomor kotak hanya cocok jika cap asal dan rute keduanya sesuai.';
export const MAIL_ADDRESS = 'Kotak 12 · Kantor Distribusi · Kapas / Rute 7';

export function newMail(): MailState {
  return {
    started: false, briefed: false, demo: 'new', demoClock: 0,
    board: { target: 1, settled: 1, remaining: 0 },
    ghost: { x: MAIL_LOKETS[1].x, z: MAIL_LOKETS[1].z, yaw: 0 }, grace: 0,
    letter: 'none', envelopeRead: false, bookRead: false, address: 0,
    wrongReturns: 0, receiptTaken: false, exitOpen: false, shortcutOpen: false, reportRead: false,
  };
}

const numberIn = (value: unknown, low: number, high: number) => typeof value === 'number' && Number.isFinite(value) && value >= low && value <= high;
const destination = (value: unknown): value is MailDestination => value === 1 || value === 2 || value === 3;

export function validMail(v: MailState): boolean {
  if (!v || typeof v !== 'object' || !v.board || !v.ghost) return false;
  if (![v.started, v.briefed, v.envelopeRead, v.bookRead, v.receiptTaken, v.exitOpen, v.shortcutOpen, v.reportRead].every(b => typeof b === 'boolean')) return false;
  if (!['new', 'watch', 'done'].includes(v.demo) || !['none', 'held', 'tray', 'delivered'].includes(v.letter)) return false;
  if (!numberIn(v.demoClock, 0, 6) || !numberIn(v.grace, 0, 4) || !numberIn(v.board.remaining, 0, 1)) return false;
  if (!destination(v.board.target) || !destination(v.board.settled) || v.board.remaining === 0 && v.board.target !== v.board.settled) return false;
  if (!numberIn(v.ghost.x, 86, 102) || !numberIn(v.ghost.z, 22, 26) || !numberIn(v.ghost.yaw, -Math.PI, Math.PI) || !mailOnGhostRoute(v.ghost)) return false;
  if ((v.demo === 'done') !== (v.demoClock === 6) || v.demo === 'new' && v.demoClock !== 0) return false;
  if ((!v.started && v.briefed) || (!v.briefed && (v.demo !== 'new' || v.letter !== 'none' || v.shortcutOpen))) return false;
  if (v.demo === 'new' && (v.board.target !== 1 || v.board.settled !== 1 || v.board.remaining !== 0 || v.ghost.x !== 86 || v.ghost.z !== 26)) return false;
  if (v.demo === 'watch' && v.board.target !== 2) return false;
  if ((v.briefed && v.letter === 'none') || v.envelopeRead && !v.briefed || v.bookRead && v.demo !== 'done') return false;
  if (v.address !== 0 && v.address !== 2 || v.address === 2 && (!v.envelopeRead || !v.bookRead)) return false;
  if (!Number.isSafeInteger(v.wrongReturns) || v.wrongReturns < 0 || v.wrongReturns > 1e8 || v.letter === 'tray' && v.wrongReturns === 0) return false;
  if ((v.letter === 'tray' || v.letter === 'delivered') && (v.demo !== 'done' || v.address !== 2)) return false;
  if ((v.receiptTaken && v.letter !== 'delivered') || (v.exitOpen && !v.receiptTaken) || (v.reportRead && !v.exitOpen)) return false;
  return true;
}

function effect(message: string, id?: string, title?: string): HotelEffect {
  return { ok: true, message, evidence: id ? { id: `mail_${id}34`, title: title!, note: message } : undefined };
}
const reject = (message: string): HotelEffect => ({ ok: false, message });

export function mailReceiverStatus(v: MailState): { phase: 'board' | 'moving' | 'waiting' | 'finished'; number: string; text: string } {
  const target = MAIL_LOKETS[v.board.target];
  if (v.letter === 'delivered') return { phase: 'finished', number: target.number, text: 'Pengiriman selesai. Penerima sudah berhenti menunggu.' };
  if (v.board.remaining > 0) return { phase: 'board', number: target.number, text: 'Papan beralih ke ' + target.number + '. Tunggu papan berhenti, lalu amati sosok mulai berjalan.' };
  const arrived = Math.hypot(v.ghost.x - target.x, v.ghost.z - target.z) <= .02;
  return arrived
    ? { phase: 'waiting', number: target.number, text: 'Penerima menunggu di Loket ' + target.number + '. Periksa lintasan sebelum menyeberang.' }
    : { phase: 'moving', number: target.number, text: 'Penerima sedang menuju Loket ' + target.number + '. Ia masih dapat melintasi lorong.' };
}

export function mailReport(v: MailState): string {
  return v.reportRead
    ? 'DISTRIBUSI SELESAI · 06.30\nSurat pertama shift pagi sudah diterima Kotak 12. Cap Kapas dan Rute 7 sesuai buku distribusi. Tanda terima dibawa petugas. Penerima Kosong selesai menunggu. Pintu kurir pagi terbuka.'
    : 'Kantor distribusi menunggu alamat lengkap dan tanda terima surat pertama shift pagi.';
}

export function mailAction(state: HotelState, action: MailAction, player?: MailPoint): HotelEffect {
  const v = state.mail;
  if (!state.active) return reject('Lanjutkan perjalanan sebelum memakai alat distribusi.');
  if (player && Math.hypot(player.x - P[action].x, player.z - P[action].z) > 2.1) return reject('Dekati alat atau meja pemeriksaan di kantor distribusi.');
  if (action === 'briefing') {
    if (v.briefed) return effect('Surat pertama shift pagi menunggu alamatnya. Amati papan tujuan dari bilik aman, lalu cocokkan amplop dengan buku distribusi.');
    if (!v.started && !state.water.letterReceived) return reject('Terima surat dari kurir di pos drainase dahulu.');
    v.started = v.briefed = true;
    v.letter = 'held';
    return effect('Nomor tujuan surat terhapus. Baca cap dan kode di meja surat. Dari tanda aman di samping kaca, amati sosok yang mengikuti nomor loket.', 'brief', 'Surat Tanpa Alamat');
  }
  if (!v.briefed) return reject('Baca tugas kantor distribusi di loket masuk dahulu.');
  switch (action) {
    case 'envelope':
      v.envelopeRead = true;
      return effect(MAIL_ENVELOPE, 'envelope', 'Cap Kapas · Rute 7');
    case 'shortcut':
      v.shortcutOpen = true;
      return { ...effect('Gerendel jalan pintas terbuka. Gang barat menghubungkan kantor dengan jalur kembali ke bengkel.'), cue: 'door', cuePosition: { ...P.shortcut, y: 1.1 } };
    case 'demo':
      if (v.demo !== 'new') return effect(v.demo === 'watch' ? 'Amati papan berganti ke 12, lalu ikuti kepala dan langkah sosok dari balik kaca.' : 'Penerima berjalan ke nomor yang dipilih papan. Alihkan ke 11 atau 13 sebelum masuk cabang buku distribusi.');
      v.demo = 'watch';
      v.board.target = 2;
      v.board.remaining = 1;
      return effect('Papan berputar ke 12. Perhatikan kepala sosok menoleh sebelum ia berjalan ke loket baru. Tetap di bilik aman.');
  }
  if (v.demo !== 'done') return reject('Selesaikan pengamatan dari bilik aman sebelum masuk lorong distribusi.');
  if (action === 'destination1' || action === 'destination2' || action === 'destination3') {
    if (v.letter === 'delivered') return reject('Pengiriman selesai. Penerima sudah berhenti menunggu.');
    const next = Number(action.slice(-1)) as MailDestination;
    if (v.board.target === next) return effect(mailReceiverStatus(v).text);
    v.board.target = next;
    v.board.remaining = 1;
    return { ...effect('Papan berputar ke ' + MAIL_LOKETS[next].number + '. Penerima akan mengikuti nomor setelah papan berhenti.'), cue: 'door', cuePosition: { ...P[action], y: 1.4 } };
  }
  if (action === 'book') {
    v.bookRead = true;
    return effect(MAIL_BOOK, 'book', 'Buku Distribusi Pagi');
  }
  if (action === 'address1' || action === 'address2' || action === 'address3') {
    if (!v.envelopeRead || !v.bookRead) return reject('Baca amplop dan buku distribusi sebelum menyimpulkan alamat.');
    if (action !== 'address2') return reject(action === 'address1' ? 'Kotak 11 menerima asal Kapas, tetapi rutenya 4. Amplop ini mencantumkan Rute 7.' : 'Kotak 13 menerima Rute 7, tetapi cap asalnya Melati. Amplop ini berasal dari Kapas.');
    v.address = 2;
    return effect('Alamat cocok. Cap KAPAS dan RUTE 7 berada pada baris Kotak 12. Alamat lengkap tercatat di Tas.', 'address', MAIL_ADDRESS);
  }
  if (action === 'deliver1' || action === 'deliver2' || action === 'deliver3') {
    if (v.letter === 'delivered') return effect('Surat sudah berada di Kotak 12. Ambil tanda terima di baki bilik aman.');
    if (v.letter !== 'held') return reject('Surat kembali ke baki bilik aman. Ambil kembali sebelum memilih kotak.');
    if (v.address !== 2) return reject('Cocokkan cap dan kode pada amplop dengan buku distribusi, lalu catat alamatnya dahulu.');
    if (action !== 'deliver2') {
      v.letter = 'tray';
      v.wrongReturns = Math.min(1e8, v.wrongReturns + 1);
      return effect('Nomor kotak tidak cocok. Surat dikembalikan ke baki bilik aman. Ambil kembali dan cocokkan dengan alamat di Tas.', 'returned', 'Surat Kembali ke Baki');
    }
    v.letter = 'delivered';
    return effect('Kotak 12 menerima surat. Tanda terima muncul pada baki bilik aman. Penerima Kosong selesai menunggu.', 'delivered', 'Surat Sampai di Kotak 12');
  }
  switch (action) {
    case 'retrieve':
      if (v.letter !== 'tray') return reject('Baki tidak menyimpan surat yang dikembalikan.');
      v.letter = 'held';
      return effect('Surat diambil kembali. Alamat di Tas menunjukkan Kotak 12.');
    case 'receipt':
      if (v.letter !== 'delivered') return reject('Antar surat ke kotak yang sesuai sebelum mengambil tanda terima.');
      v.receiptTaken = true;
      return effect('Tanda terima Kotak 12 diambil. Buka pintu kurir pagi di selatan bilik aman.', 'receipt', 'Tanda Terima Kotak 12');
    case 'exit':
      if (!v.receiptTaken) return reject('Ambil tanda terima di baki bilik aman dahulu.');
      v.exitOpen = true;
      return { ...effect('Pintu kurir pagi terbuka. Catat pengiriman pukul 06.30 di meja halaman.'), cue: 'door', cuePosition: { ...P.exit, y: 1.2 } };
    case 'report':
      if (!v.exitOpen) return reject('Selesaikan pengiriman, ambil tanda terima dan buka pintu kurir pagi dahulu.');
      v.reportRead = true;
      return effect(mailReport(v), 'report', 'Alamat yang Hilang · Laporan 06.30');
  }
}

function approach(value: number, target: number, distance: number): number {
  if (Math.abs(target - value) <= distance + 1e-8) return target;
  return value + Math.sign(target - value) * distance;
}

function advanceBoard(v: MailState, dt: number): number {
  if (v.board.remaining === 0) return dt;
  const spent = Math.min(dt, v.board.remaining);
  v.board.remaining = approach(v.board.remaining, 0, spent);
  if (v.board.remaining === 0) v.board.settled = v.board.target;
  return dt - spent;
}

function advanceGhost(v: MailState, distance: number, canWalk?: (point: MailPoint) => boolean): void {
  for (const target of mailGhostPath(v.ghost, v.board.settled)) {
    const dx = target.x - v.ghost.x, dz = target.z - v.ghost.z;
    const length = Math.hypot(dx, dz);
    if (length === 0) continue;
    v.ghost.yaw = Math.atan2(dx, dz);
    const amount = Math.min(distance, length);
    const next = amount === length ? target : { x: v.ghost.x + dx / length * amount, z: v.ghost.z + dz / length * amount };
    if (canWalk && !canWalk(next)) return;
    v.ghost.x = next.x;
    v.ghost.z = next.z;
    distance -= amount;
    if (distance <= 1e-8) return;
  }
}

export function tickMail(state: HotelState, rawDt: number, player: MailPoint, canWalk?: (point: MailPoint) => boolean): HotelEffect | null {
  if (!state.active || !Number.isFinite(rawDt) || rawDt <= 0) return null;
  const v = state.mail;
  if (v.demo === 'new' || v.letter === 'delivered') return null;
  const dt = Math.min(rawDt, .2);
  const movingTime = advanceBoard(v, dt);
  advanceGhost(v, movingTime * (v.demo === 'watch' ? 3.4 : state.difficulty === 'hard' ? 2.6 : 2), canWalk);
  if (v.demo === 'watch') {
    v.demoClock = approach(v.demoClock, 6, dt);
    if (v.demoClock < 6) return null;
    v.demo = 'done';
    v.grace = 4;
    return effect('Sosok berhenti di Loket 12. Putar papan ke 11 atau 13 dari bilik aman sebelum mengambil buku distribusi di cabang tengah.', 'rule', 'Nomor Mengarahkan Penerima');
  }
  v.grace = approach(v.grace, 0, dt);
  if (v.grace > 0 || state.difficulty === 'explore' || Math.hypot(player.x - v.ghost.x, player.z - v.ghost.z) > .78) return null;
  state.caught++;
  v.grace = 4;
  return {
    ...effect('Kamu berpapasan dengan Penerima Kosong. Kamu kembali ke bilik aman bersama surat dan bukti yang sudah ditemukan. Alihkan nomor loket sebelum menyeberang.'),
    caught: true, recovery: { ...P.recovery }, sanityPenalty: state.difficulty === 'hard' ? 8 : 4,
  };
}

export function mailNextAction(v: MailState): MailAction {
  if (!v.briefed) return 'briefing';
  if (!v.envelopeRead) return 'envelope';
  if (v.demo !== 'done') return 'demo';
  if (!v.bookRead) return v.board.target === 2 ? 'destination1' : 'book';
  if (!v.address) return 'book';
  if (v.letter === 'tray') return 'retrieve';
  if (v.letter !== 'delivered') return 'deliver2';
  if (!v.receiptTaken) return 'receipt';
  if (!v.exitOpen) return 'exit';
  return 'report';
}

export function mailObjective(v: MailState): { title: string; detail: string } {
  if (v.reportRead) return { title: 'Alamat yang Hilang selesai · 06.30', detail: v.shortcutOpen ? 'Surat diterima Kotak 12 dan tanda terima tersimpan di Tas. Pintu kurir pagi serta jalan pintas barat menghubungkan kembali kantor dengan pos dan bengkel.' : 'Surat diterima Kotak 12 dan tanda terima tersimpan di Tas. Pintu kurir pagi terbuka. Gerendel jalan pintas barat bisa dibuka dari dalam kantor untuk kembali ke pos dan bengkel.' };
  switch (mailNextAction(v)) {
    case 'briefing': return { title: 'Temukan kantor distribusi', detail: 'Dari gerbang selatan pos drainase, lewati cabang gang menuju pintu Kantor Distribusi. Baca papan di loket masuk.' };
    case 'envelope': return { title: 'Periksa amplop pertama shift pagi', detail: 'Meja surat berada di bilik aman. Perbesar cap asal dan kode rute yang masih terbaca.' };
    case 'demo': return { title: 'Amati Penerima dari balik kaca', detail: 'Berdirilah di tanda aman di sisi barat bilik. Ikuti papan, kepala dan kaki sosok saat ia berpindah loket.' };
    case 'destination1': return { title: 'Alihkan Penerima dari loket tengah', detail: mailReceiverStatus(v).text + ' Dari bilik aman, pilih 11 atau 13 pada engkol papan tujuan.' };
    case 'book': return v.bookRead
      ? { title: 'Cocokkan cap asal dan rute', detail: 'Pada buku distribusi, bandingkan cap KAPAS dan RUTE 7 di amplop. Pilih alamat yang sesuai dengan kedua petunjuk.' }
      : { title: 'Ambil informasi buku distribusi', detail: mailReceiverStatus(v).text + ' Buku distribusi berada di cabang tengah. Lewati pintu bilik di selatan kaca setelah sosok meninggalkan jalurmu.' };
    case 'retrieve': return { title: 'Ambil kembali surat yang dikembalikan', detail: 'Baki pengembalian berada di sisi selatan bilik aman. Alamat yang sesuai tetap tercatat di Tas.' };
    case 'deliver2': return { title: 'Antar surat ke Kotak 12', detail: 'Gunakan lorong belakang kotak surat. Kotak 12 menerima asal Kapas dan Rute 7. Amati posisi sosok sebelum melintas.' };
    case 'receipt': return { title: 'Ambil tanda terima Kotak 12', detail: 'Tanda terima sudah muncul pada baki di sisi selatan bilik aman.' };
    case 'exit': return { title: 'Buka pintu kurir pagi', detail: 'Setelah tanda terima diambil, buka gerendel di ujung selatan bilik aman.' };
    case 'report': return { title: 'Catat distribusi 06.30', detail: 'Keluar melalui pintu kurir pagi. Buku laporan berada di meja halaman selatan.' };
    default: return { title: 'Periksa alat distribusi', detail: 'Kembali ke bilik aman untuk membaca temuan dan menyiapkan jalur.' };
  }
}
