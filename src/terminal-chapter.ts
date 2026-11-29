import type { EpisodeDifficulty } from './episode';
import type { BusEnding } from './bus-chapter';

export type TerminalEra = 'present' | 'past';
export type TerminalAction = 'rini' | 'parcel' | 'inspector' | 'waiting_book' | 'notice' | 'clock' | 'clerk' | 'unlatch' | 'ledger' | 'verify' | 'depart' | 'hint';
export interface TerminalPoint { x: number; z: number }
export interface TerminalState {
  version: 1;
  active: boolean;
  sourceEnding: BusEnding;
  seed: string;
  difficulty: EpisodeDifficulty;
  elapsed: number;
  era: TerminalEra;
  opening: boolean;
  waiting: boolean;
  instructions: boolean;
  clerk: boolean;
  latch: boolean;
  ledger: boolean;
  verified: boolean;
  finished: boolean;
  ending: 'nama_kembali' | null;
  hints: number;
  companion: TerminalPoint & { arrived: boolean };
}
export const TERMINAL_BOUNDS = { minX: -9.2, maxX: 9.2, minZ: -9.2, maxZ: 9.2 };
export const TERMINAL_SPAWN = { x: 0, z: 8, yaw: 0 };
export const TERMINAL_CLOCK_SAFE = { x: -3.4, z: .6, yaw: 0 };
export const TERMINAL_STATIONS: Array<{ id: TerminalAction; label: string; x: number; z: number; radius: number }> = [
  { id: 'rini', label: 'Ibu Rini · Ikuti ke Ruang Tunggu', x: -5, z: 6, radius: 1.7 },
  { id: 'parcel', label: 'Barang Titipan Rini · Periksa Label', x: 5, z: 6, radius: 1.7 },
  { id: 'inspector', label: 'Petugas Depo · Cocokkan Laporan', x: 0, z: 6, radius: 1.7 },
  { id: 'waiting_book', label: 'Ruang Tunggu · Buka Buku Kedatangan', x: 0, z: 4.1, radius: 1.65 },
  { id: 'notice', label: 'Loket · Baca Catatan Jam Dinding', x: -6.1, z: .4, radius: 1.7 },
  { id: 'clock', label: 'Jam Loket · Putar Jarum Waktu', x: -3.4, z: -.1, radius: 1.7 },
  { id: 'clerk', label: 'Petugas Loket Lama · Tanyakan Nama', x: -6.1, z: -5.5, radius: 1.8 },
  { id: 'unlatch', label: 'Teralis Peron · Lepas Kait', x: .7, z: -2.4, radius: 1.6 },
  { id: 'ledger', label: 'Peron · Ambil Catatan Asli', x: 5.9, z: -6.6, radius: 1.7 },
  { id: 'verify', label: 'Ruang Tunggu · Kembalikan Nama Penumpang', x: -2.1, z: 4.0, radius: 1.7 },
  { id: 'depart', label: 'Pintu Fajar · Tinggalkan Terminal', x: 6, z: -8.1, radius: 1.6 },
];
export function terminalOpeningAction(s: TerminalState): TerminalAction {
  return s.sourceEnding === 'pagi_pertama' ? 'rini' : s.sourceEnding === 'kursi_kosong' ? 'parcel' : 'inspector';
}
export function terminalOpeningTitle(ending: BusEnding): string {
  if (ending === 'pagi_pertama') return 'Rini Menunjukkan Jalan';
  if (ending === 'kursi_kosong') return 'Barang untuk Kursi Kosong';
  return 'Saksi dari Depo';
}
export function createTerminalState(sourceEnding: BusEnding, seed: string, difficulty: EpisodeDifficulty = 'story'): TerminalState {
  return {
    version: 1, active: true, sourceEnding, seed: seed.slice(0, 80), difficulty, elapsed: 0,
    era: 'present', opening: false, waiting: false, instructions: false, clerk: false,
    latch: false, ledger: false, verified: false, finished: false, ending: null, hints: 0,
    companion: { x: -5, z: 6, arrived: false },
  };
}
export function normalizeTerminalState(raw: unknown): TerminalState | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as TerminalState;
  const flags = ['active', 'opening', 'waiting', 'instructions', 'clerk', 'latch', 'ledger', 'verified', 'finished'] as const;
  if (s.version !== 1 || !['pagi_pertama', 'kursi_kosong', 'laporan_depo'].includes(s.sourceEnding)
    || typeof s.seed !== 'string' || s.seed.length > 80 || !['explore', 'story', 'hard'].includes(s.difficulty)
    || !Number.isFinite(s.elapsed) || s.elapsed < 0 || s.elapsed > 1e8
    || !['present', 'past'].includes(s.era) || !flags.every(k => typeof s[k] === 'boolean')
    || !Number.isInteger(s.hints) || s.hints < 0 || s.hints > 3
    || !s.companion || typeof s.companion.arrived !== 'boolean'
    || ![s.companion.x, s.companion.z].every(Number.isFinite)
    || Math.abs(s.companion.x) > 8.8 || Math.abs(s.companion.z) > 8.8
    || !(s.ending === null || s.ending === 'nama_kembali')) return null;
  if (s.waiting && !s.opening || s.instructions && !s.waiting || s.era === 'past' && !s.instructions
    || s.clerk && !s.instructions || s.latch && !s.clerk || s.ledger && !s.latch
    || s.verified && !s.ledger || s.finished && (!s.verified || s.era !== 'present' || !s.ending)
    || !s.finished && (!s.active || s.ending !== null)) return null;
  return structuredClone(s);
}
export function terminalLocation(p: TerminalPoint): string {
  if (p.z > 2) return 'Ruang Tunggu';
  return p.x > 1.3 ? 'Peron Fajar' : 'Loket Dua Waktu';
}
export function terminalObjective(s: TerminalState) {
  if (s.finished) return { title: 'Jelajahi peron', detail: 'Nama Rini sudah kembali. Dari peron, ikuti pintu Penitipan Bagasi atau gang Penginapan Transit.', stationId: 'terminal_hotel27', step: 8, total: 8 };
  let id: TerminalAction;
  let detail: string;
  if (!s.opening) {
    id = terminalOpeningAction(s);
    detail = s.sourceEnding === 'pagi_pertama'
      ? 'Rini menunggu di kiri pintu masuk. Ajak bicara lalu susul langkahnya ke ruang tunggu.'
      : s.sourceEnding === 'kursi_kosong'
        ? 'Sebuah tas berlabel RINI tertinggal di bangku kanan. Labelnya menyimpan tujuan yang belum selesai.'
        : 'Petugas depo membawa salinan laporanmu di depan pintu masuk. Cocokkan cap kedatangan dengannya.';
  } else if (!s.waiting) {
    id = 'waiting_book'; detail = 'Masuki ruang tunggu dan baca buku di meja tengah. Satu nama dicoret pada pukul 23.55.';
  } else if (!s.instructions) {
    id = 'notice'; detail = 'Lewati bukaan kiri menuju loket. Catatan di samping jam menjelaskan dua keadaan terminal.';
  } else if (!s.clerk) {
    id = s.era === 'present' ? 'clock' : 'clerk';
    detail = s.era === 'present' ? 'Putar jam loket ke 23.55. Petugas sebelum penutupan masih mengingat nama yang dicoret.' : 'Di loket belakang, tanyakan nama Rini kepada petugas yang masih berjaga.';
  } else if (!s.latch) {
    id = s.era === 'present' ? 'clock' : 'unlatch';
    detail = 'Kait teralis hanya bisa disentuh pada pukul 23.55. Lepaskan kait di sisi kanan loket, lalu kembali ke jam.';
  } else if (s.era === 'past') {
    id = 'clock'; detail = 'Kait sudah terlepas. Kembalikan jam ke 04.55 untuk melihat jalur peron terbuka pada masa kini.';
  } else if (!s.ledger) {
    id = 'ledger'; detail = 'Lewati teralis yang kini terbuka menuju peron kanan. Ambil catatan asli di meja petugas peron.';
  } else if (!s.verified) {
    id = 'verify'; detail = 'Bawa catatan asli kembali ke meja pengumuman di ruang tunggu. Pulihkan nama Rini pada daftar kedatangan.';
  } else {
    id = 'depart'; detail = 'Daftar kedatangan telah pulih. Kembali ke peron dan buka pintu bertuliskan FAJAR.';
  }
  const station = TERMINAL_STATIONS.find(t => t.id === id)!;
  return { title: station.label, detail, stationId: 'terminal_' + id,
    step: !s.opening ? 1 : !s.waiting ? 2 : !s.instructions ? 3 : !s.clerk ? 4 : !s.latch ? 5 : !s.ledger ? 6 : !s.verified ? 7 : 8, total: 8 };
}
export function terminalEpilogue(s: TerminalState): string {
  const beginning = s.sourceEnding === 'pagi_pertama' ? 'Rini menyimpan buku kedatangan di pangkuannya.'
    : s.sourceEnding === 'kursi_kosong' ? 'Alamat pada tas Rini akhirnya cocok dengan catatan petugas. Sebuah pesan penjemputan dikirim ke warung.'
      : 'Petugas melampirkan catatan asli pada laporan depo yang kamu bawa.';
  return `${beginning} Nama yang dicoret pada 23.55 kembali terbaca menjelang 04.55. Ketika pintu peron dibuka, jam bergerak satu menit untuk pertama kalinya. Perjalanan pulang mempunyai tujuan lagi.`;
}
export interface TerminalEffect { ok: boolean; message: string; finish?: boolean; cue?: 'clock' | 'latch' | 'calm'; recovery?: typeof TERMINAL_CLOCK_SAFE }
export function terminalAction(s: TerminalState, id: TerminalAction, player?: TerminalPoint): TerminalEffect {
  const yes = (message: string): TerminalEffect => ({ ok: true, message });
  const no = (message: string): TerminalEffect => ({ ok: false, message });
  if (!s.active || s.finished) return no('Perjalanan terminal sudah selesai.');
  if (id === 'hint') {
    s.hints = Math.min(3, s.hints + 1);
    return yes(s.hints === 1 ? terminalObjective(s).detail : s.hints === 2
      ? 'Buku ruang tunggu → catatan jam → putar ke 23.55 → petugas lama → kait teralis → jam 04.55 → catatan peron → meja pengumuman → pintu fajar.'
      : 'Pada 23.55, petugas lama di belakang loket memberi izin melepas kait pada teralis kanan. Putar kembali jam di dekat pintu loket, ambil catatan dari peron, lalu kembalikan nama pada meja pengumuman di ruang tunggu.');
  }
  if (['rini', 'parcel', 'inspector'].includes(id)) {
    if (id !== terminalOpeningAction(s)) return no('Awal perjalananmu ditandai oleh riwayat bus yang dipilih.');
    s.opening = true;
    return yes(id === 'rini' ? 'Rini menunjuk buku kedatangan lalu berjalan ke ruang tunggu. “Namaku dicoret sebelum bus itu datang.”'
      : id === 'parcel' ? 'Pada label tas tertulis RINI, LOKET 23.55. Di dalamnya ada kuitansi untuk buku kedatangan di ruang tunggu.'
        : 'Cap laporanmu cocok dengan terminal ini. Petugas menunjuk buku kedatangan di ruang tunggu untuk memeriksa nama yang dicoret.');
  }
  if (id === 'waiting_book') {
    if (!s.opening) return no('Periksa orang atau barang yang menyambut perjalananmu dahulu.');
    s.waiting = true;
    return yes('Nama RINI dicoret pada 23.55. Salinan aslinya disimpan di peron. Catatan jam dinding ada di loket sebelah kiri.');
  }
  if (id === 'notice') {
    if (!s.waiting) return no('Baca buku kedatangan di ruang tunggu dahulu.');
    s.instructions = true;
    return yes('CATATAN PENJAGA — Jarum menunjuk 04.55 sekarang. Putar ke 23.55 untuk berbicara dengan petugas sebelum loket tutup. Kait yang dilepas dahulu akan membuka teralis sekarang. Jam dapat diputar kembali dari sisi loket.');
  }
  if (id === 'clock') {
    if (!s.instructions) return no('Catatan di samping jam menjelaskan cara memakai dua waktu.');
    s.era = s.era === 'present' ? 'past' : 'present';
    const recovery = player && terminalTemporalObstacle(s.era, player) ? TERMINAL_CLOCK_SAFE : undefined;
    return { ...yes(s.era === 'past' ? '23.55 · Lampu loket menguning. Petugas lama terlihat di belakang meja. Jam ini tetap dapat membawamu kembali.' : `04.55 · Loket kembali kosong. ${s.latch ? 'Bekas kait menganga dan teralis peron telah terbuka.' : 'Teralis masih tertahan. Kaitnya bisa dilepas pada 23.55.'}`), cue: 'clock', recovery };
  }
  if (id === 'clerk') {
    if (s.era !== 'past') return no('Loket kosong pada 04.55. Putar jam ke 23.55 untuk menemui petugasnya.');
    s.clerk = true;
    return yes('Petugas berbisik, “Rini menunggu jemputan, belum berangkat. Lepaskan kait teralis di kananmu, lalu cari lembar asli saat fajar.”');
  }
  if (id === 'unlatch') {
    if (s.era !== 'past') return no(s.latch ? 'Bekas kait sudah kosong. Lewati teralis di kanan.' : 'Kait telah berkarat. Putar jam ke 23.55 saat kait masih bisa digerakkan.');
    if (!s.clerk) return no('Tanyakan nama kepada petugas loket dahulu agar ia mengizinkanmu membuka kait.');
    s.latch = true;
    return { ...yes('Kait dilepas dari teralis. Petugas menahan pintu sampai jam penutupan. Putar jam ke 04.55 untuk melewati bukaan yang tersisa.'), cue: 'latch' };
  }
  if (id === 'ledger') {
    if (!s.latch || s.era !== 'present') return no('Catatan asli tersimpan di peron pada 04.55. Lepas kait pada masa lalu lalu kembali ke masa kini.');
    s.ledger = true;
    return yes('Lembar asli menyebut RINI — MENUNGGU PENJEMPUTAN, 23.55. Bawa ke meja pengumuman ruang tunggu untuk memulihkan namanya.');
  }
  if (id === 'verify') {
    if (!s.ledger || s.era !== 'present') return no('Meja pengumuman memerlukan lembar asli dari peron pada 04.55.');
    s.verified = true;
    return { ...yes('Nama Rini kembali pada daftar. Papan FAJAR menyala di ujung peron. Pintu itu sekarang bisa dibuka.'), cue: 'calm' };
  }
  if (id === 'depart') {
    if (!s.verified || s.era !== 'present') return no('Pulihkan nama pada meja pengumuman ruang tunggu dahulu, lalu buka pintu pada 04.55.');
    s.active = false; s.finished = true; s.ending = 'nama_kembali';
    return { ...yes(terminalEpilogue(s)), finish: true };
  }
  return no('Benda terminal belum dikenali.');
}
/** The old records trolley and present fallen sign occupy different ground. */
export function terminalTemporalObstacle(era: TerminalEra, player: TerminalPoint): boolean {
  const x = era === 'past' ? -3.7 : -6.8;
  return Math.abs(player.x - x) < 1.05 && Math.abs(player.z + 3.1) < 1;
}
export interface TerminalSenses { active: boolean; player: TerminalPoint; flashlight?: boolean; reduced?: boolean }
export function tickTerminal(s: TerminalState, rawDt: number, senses: TerminalSenses): void {
  if (!s.active || s.finished || !senses.active || !Number.isFinite(rawDt) || rawDt <= 0) return;
  const dt = Math.min(.1, rawDt); s.elapsed += dt;
  if (s.sourceEnding !== 'pagi_pertama' || !s.opening || s.companion.arrived) return;
  const dx = -2.8 - s.companion.x, dz = 3.1 - s.companion.z, distance = Math.hypot(dx, dz);
  if (distance < .12) { s.companion.arrived = true; return; }
  const step = Math.min(distance, dt * 1.25);
  s.companion.x += dx / distance * step; s.companion.z += dz / distance * step;
}
