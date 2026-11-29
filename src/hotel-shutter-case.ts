import type { HotelEffect, HotelState } from './hotel-case';
import {
  SHUTTER_POINTS as P, SHUTTER_LOW_HEIGHT, SHUTTER_FULL_HEIGHT, SHUTTER_GHOST_HEIGHT,
  SHUTTER_GHOST_END, SHUTTER_GHOST_STOP, SHUTTER_GHOST_CROSSING,
  shutterHeight, shutterAtThreshold, shutterOnGhostRoute, type ShutterPoint,
} from './hotel-shutter-layout';
export type ShutterAction = 'briefing' | 'demo' | 'low' | 'high' | 'close' | 'clamp' | 'recall'
  | 'impression' | 'bench' | 'blankSteel' | 'blankBrass' | 'file0' | 'file1' | 'file2' | 'file3' | 'file4'
  | 'resetKey' | 'testKey' | 'shortcut' | 'report';
export interface ShutterCommand { kind: 'shutter'; action: ShutterAction }
export type KeyDepth = 0 | 1 | 2;
export interface ShutterState {
  started: boolean; visited: boolean;
  demo: 'new' | 'watch' | 'done'; demoClock: number;
  door: { target: 0 | 1 | 2; opening: number; clamp: boolean; holdClock: number };
  ghost: 'dormant' | 'blocked' | 'loose' | 'returning' | 'contained'; ghostDistance: number;
  breached: boolean; grace: number;
  key: { impression: boolean; blank: 'none' | 'steel' | 'brass'; teeth: [KeyDepth, KeyDepth, KeyDepth, KeyDepth, KeyDepth]; tested: boolean; attempts: number };
  shortcut: boolean; exitOpen: boolean; dawn: boolean; dawnClock: number; reportRead: boolean;
}
export const SHUTTER_KEY_PROFILE = [1, 2, 0, 2, 1] as const;
const KEY_PROFILES: readonly (readonly KeyDepth[])[] = [SHUTTER_KEY_PROFILE, [2, 1, 2, 0, 1], [1, 0, 2, 1, 2]];
export function shutterKeyProfile(seed = ''): readonly KeyDepth[] {
  let hash = 0; for (const c of seed) hash = (hash * 31 + c.charCodeAt(0)) >>> 0;
  return KEY_PROFILES[hash % KEY_PROFILES.length];
}
export const SHUTTER_BRIEFING = 'PINTU SETENGAH · BENGKEL SERVIS\nAmati Penjaga Ambang dari sisi bengkel: tubuhnya terlalu tinggi untuk celah rendah. Dongkrak membuka pintu rol; penjepit menahan ketinggiannya. Lepas penjepit sebelum menaikkan penuh. Rantai panggil menarik sosok kembali ke sisi dalam. Ambil cetakan di rak ruang ambang, lalu salin profil kuningan di meja, bentuk lima takiknya, lalu coba di pintu servis. Jalur balik dibuka dari sisi dalam.';
export function shutterReport(v: ShutterState): string {
  return v.dawn
    ? 'LAPORAN SERVIS · 06.00\nKunci kuningan cocok dengan profil cetakan. Pintu servis terbuka menuju halaman bongkar dan cahaya pagi masuk ke bengkel. '
      + (v.breached ? 'Penjaga Ambang sempat melewati pintu rol; rantai panggil dan celah rendah tetap dapat mengurungnya kembali.' : 'Penjaga Ambang tertahan oleh celah rendah. Penjepit menjaga ruang aman untuk petugas lewat merunduk.')
    : 'PINTU SERVIS · Cahaya pagi belum masuk. Bentuk kunci sesuai cetakan, coba pada kunci pintu, lalu masuk halaman bongkar.';
}
export function newShutter(): ShutterState {
  return { started: false, visited: false, demo: 'new', demoClock: 0,
    door: { target: 0, opening: 0, clamp: false, holdClock: 0 },
    ghost: 'dormant', ghostDistance: 0, breached: false, grace: 0,
    key: { impression: false, blank: 'none', teeth: [0, 0, 0, 0, 0], tested: false, attempts: 0 },
    shortcut: false, exitOpen: false, dawn: false, dawnClock: 0, reportRead: false };
}
const finite = (n: unknown, max: number): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= max;
const int = (n: unknown, max: number): n is number => finite(n, max) && Number.isInteger(n);
export function shutterKeyFits(state: Pick<HotelState, 'seed' | 'shutter'>): boolean {
  const k = state.shutter.key;
  return k.blank === 'brass' && k.impression && k.teeth.every((t, i) => t === shutterKeyProfile(state.seed)[i]);
}
export function validShutter(v: ShutterState, seed?: string): boolean {
  if (!v || !v.door || !v.key || !Array.isArray(v.key.teeth)) return false;
  const d = v.door, k = v.key;
  return [v.started, v.visited, v.breached, v.shortcut, v.exitOpen, v.dawn, v.reportRead, d.clamp, k.impression, k.tested].every(n => typeof n === 'boolean')
    && ['new', 'watch', 'done'].includes(v.demo) && finite(v.demoClock, 6)
    && (v.demo === 'new' ? v.demoClock === 0 : v.demo === 'done' ? v.demoClock === 6 : v.demoClock < 6)
    && [0, 1, 2].includes(d.target) && finite(d.opening, SHUTTER_FULL_HEIGHT) && finite(d.holdClock, 8)
    && (!d.clamp || d.target === 1)
    && ['dormant', 'blocked', 'loose', 'returning', 'contained'].includes(v.ghost) && finite(v.ghostDistance, SHUTTER_GHOST_END)
    && (v.ghost !== 'dormant' || v.ghostDistance === 0)
    && (v.ghost !== 'blocked' || v.ghostDistance <= SHUTTER_GHOST_CROSSING + .6)
    && (v.ghost !== 'contained' || v.ghostDistance <= SHUTTER_GHOST_STOP)
    && (v.demo !== 'new' || (v.ghost === 'dormant' && d.target === 0 && d.opening === 0 && !d.clamp && d.holdClock === 0))
    && (v.demo !== 'watch' || (d.target === 1 && d.clamp && !v.breached))
    && (v.demo === 'done' || !v.breached)
    && (v.started || (v.demo === 'new' && !k.impression && k.blank === 'none' && !v.shortcut && !v.exitOpen))
    && ['none', 'steel', 'brass'].includes(k.blank) && k.teeth.length === 5 && k.teeth.every(n => int(n, 2)) && int(k.attempts, 1e8)
    && (k.blank !== 'none' || (k.teeth.every(n => n === 0) && !k.tested))
    && (k.blank === 'none' || k.impression)
    && (!k.impression || v.demo === 'done')
    && (!k.tested || (k.blank === 'brass' && k.impression && k.attempts > 0 && (seed === undefined || k.teeth.every((n, i) => n === shutterKeyProfile(seed)[i]))))
    && (!v.exitOpen || k.tested) && (!k.tested || v.exitOpen)
    && finite(v.dawnClock, 5) && (v.exitOpen || v.dawnClock === 0)
    && v.dawn === (v.dawnClock === 5) && (!v.reportRead || v.dawn)
    && finite(v.grace, 4);
}
const yes = (message: string, evidence?: HotelEffect['evidence']): HotelEffect => ({ ok: true, message, evidence });
const no = (message: string): HotelEffect => ({ ok: false, message });
const doorEffect = (message: string): HotelEffect => ({ ...yes(message), cue: 'door', cuePosition: { ...P.roller, y: 1 } });
export function shutterAction(state: HotelState, a: ShutterAction, player?: ShutterPoint): HotelEffect {
  const v = state.shutter, d = v.door, k = v.key;
  if (a === 'briefing') {
    v.started = true; v.visited = true;
    return yes(SHUTTER_BRIEFING, { id: 'shutter_brief32', title: 'Bengkel · Pintu Setengah', note: SHUTTER_BRIEFING });
  }
  if (!v.started) return no('Baca papan tugas di pintu bengkel dahulu.');
  if (a === 'demo') {
    if (v.demo === 'new') { v.demo = 'watch'; v.ghost = 'blocked'; d.target = 1; d.clamp = true; d.holdClock = 0; }
    return yes(v.demo === 'done' ? 'Celah 1,28 meter hanya cukup untuk petugas merunduk. Penjaga Ambang setinggi 2,5 meter tertahan.' : 'Dongkrak mengangkat celah rendah dengan penjepit sudah terpasang. Amati sosok tinggi mendekati ambang dari sisi bengkel.');
  }
  if (v.demo !== 'done') return no('Amati Penjaga Ambang tertahan celah rendah sampai uji selesai.');
  switch (a) {
    case 'low': case 'high': case 'close': {
      const target = a === 'low' ? 1 : a === 'high' ? 2 : 0;
      if (d.clamp && target !== 1) return no('Penjepit masih menahan pintu. Lepaskan dahulu sebelum mengubah ketinggian.');
      if (target !== 2 && Math.abs(v.ghostDistance - SHUTTER_GHOST_CROSSING) < .55)
        return no('Penjaga Ambang masih tepat di bawah pintu. Gunakan rantai panggil dan tunggu ia kembali sebelum menurunkan.');
      if (player && shutterAtThreshold(player) && target === 0) return no('Minggir dari bawah pintu sebelum menurunkannya.');
      d.target = target; d.holdClock = 0;
      return doorEffect(a === 'low' ? 'Dongkrak menuju celah 1,28 m. Pasang penjepit agar pintu tidak turun setelah delapan detik.'
        : a === 'high' ? 'Pintu naik penuh. Penjaga Ambang kini dapat melewatinya. Rantai panggil mengembalikannya ke sisi dalam.' : 'Pintu turun. Ambang menahan sosok di sisi yang terpisah.');
    }
    case 'clamp':
      if (d.clamp) { d.clamp = false; d.holdClock = 0; return yes('Penjepit dilepas. Dongkrak rendah bertahan delapan detik sebelum pintu turun sendiri.'); }
      if (d.target !== 1 || Math.abs(d.opening - SHUTTER_LOW_HEIGHT) > .01) return no('Angkat pintu ke celah rendah 1,28 m dan tunggu dongkrak berhenti sebelum memasang penjepit.');
      d.clamp = true; d.holdClock = 0;
      return yes('Penjepit mengunci celah 1,28 m. Merunduk untuk lewat; sosok tinggi tetap tertahan.', { id: 'shutter_clamp32', title: 'Penjepit Pintu Rol', note: 'Penjepit menahan celah rendah secara fisik. Tanpanya, dongkrak melorot setelah delapan detik; pintu berhenti aman jika masih ada tubuh di bawahnya.' });
    case 'recall':
      if (!['loose', 'returning'].includes(v.ghost) && v.ghostDistance <= SHUTTER_GHOST_STOP) return no('Sosok masih tertahan di sisi dalam ambang.');
      v.ghost = 'returning'; v.grace = 4;
      return { ...yes('Rantai panggil berdenting di sisi dalam. Biarkan celah tinggi sampai sosok kembali, lalu turunkan dan pasang penjepit.'), cue: 'knock', cuePosition: { x: 63, y: 1.4, z: 4 } };
    case 'impression':
      if (!player || player.x < 58.5) return no('Lewati celah rendah ke ruang ambang untuk mengambil cetakan kunci.');
      k.impression = true;
      return yes('Cetakan memperlihatkan pangkal kuningan dan lima takik. Bawa bentuknya ke meja pembentuk; setiap kikir hanya memperdalam takik.', { id: 'shutter_profile32', title: 'Cetakan Kunci Servis', note: 'Kunci berwarna kuningan. Profil takik dari pangkal ke ujung: ' + shutterKeyProfile(state.seed).join(' · ') + '. Bandingkan bentuk cetakan di meja. Jika terlanjur terlalu dalam, ambil blanko baru.' });
    case 'bench': return yes(k.impression ? 'Cocokkan warna blanko dan lima takik dengan cetakan kunci. Bawa hasilnya ke kunci pintu servis.' : 'Cetakan kunci ada di rak ruang ambang, di balik pintu rol. Periksa sebelum memilih blanko.');
    case 'blankSteel': case 'blankBrass':
      if (!k.impression) return no('Periksa cetakan kunci di ruang ambang dahulu.');
      if (v.exitOpen) return no('Kunci yang cocok sudah membuka pintu servis.');
      k.blank = a === 'blankSteel' ? 'steel' : 'brass'; k.teeth = [0, 0, 0, 0, 0]; k.tested = false;
      return yes(a === 'blankSteel' ? 'Blanko baja baru dipasang. Bentuk takik bisa dilatih, tetapi cocokkan juga logam dengan cetakan.' : 'Blanko kuningan baru dipasang. Kikir lima takik sesuai cetakan dari pangkal ke ujung.');
    case 'file0': case 'file1': case 'file2': case 'file3': case 'file4': {
      if (k.blank === 'none') return no('Pasang blanko di meja pembentuk dahulu.');
      if (v.exitOpen) return no('Kunci sudah cocok; pintu servis tetap terbuka.');
      const index = Number(a.slice(-1));
      if (k.teeth[index] === 2) return no('Takik ini sudah paling dalam. Ambil blanko baru untuk mengulang bentuknya.');
      k.teeth[index] = (k.teeth[index] + 1) as KeyDepth;
      return yes('Takik ' + (index + 1) + ' diperdalam satu tingkat. Cocokkan siluetnya dengan cetakan.');
    }
    case 'resetKey':
      if (v.exitOpen) return no('Kunci yang cocok sudah membuka pintu servis.');
      if (k.blank === 'none') return no('Pilih blanko kuningan atau baja dahulu.');
      k.teeth = [0, 0, 0, 0, 0]; k.tested = false;
      return yes('Blanko baru dengan logam yang sama dipasang. Lima takik kembali utuh; latihan dapat diulang.');
    case 'testKey':
      if (v.exitOpen) return yes('Kunci pas. Pintu servis tetap terbuka menuju halaman pagi.');
      if (k.blank === 'none') return no('Buat kunci di meja pembentuk terlebih dahulu.');
      k.attempts = Math.min(1e8, k.attempts + 1);
      if (!shutterKeyFits(state)) return yes(k.blank !== 'brass' ? 'Kunci tidak masuk: logam pangkal berbeda dari cetakan. Kembali ke meja dan pilih blanko kuningan.' : 'Kunci masuk tetapi tidak dapat diputar: bentuk takik belum sama. Bandingkan cetakan, lalu kikir lagi atau ambil blanko baru.');
      k.tested = true; v.exitOpen = true;
      return { ...yes('Kunci berputar. Pintu servis terbuka; masuk halaman bongkar untuk menyambut pukul 06.00.', { id: 'shutter_key32', title: 'Kunci Servis Cocok', note: 'Kunci kuningan dan lima takik sesuai cetakan membuka akses fisik ke halaman bongkar.' }), cue: 'key', cuePosition: { ...P.lock, y: 1.1 } };
    case 'shortcut':
      if (!player || player.x < 58.5 || player.z > 7.6) return no('Gerendel jalur balik harus dibuka dari sisi dalam ruang ambang.');
      v.shortcut = true;
      return doorEffect('Gerendel jalur balik dibuka dari dalam. Lorong selatan menghubungkan ambang kembali ke bengkel dan peron.');
    case 'report':
      if (!v.dawn) return no('Masuk halaman yang terbuka dan tunggu cahaya pagi menetap sebelum mencatat laporan 06.00.');
      v.reportRead = true;
      return yes(shutterReport(v), { id: 'shutter_report32', title: 'Pintu Servis · Laporan 06.00', note: shutterReport(v) });
  }
  return no('Perkakas tidak dikenali.');
}
export function shutterGhostPoint(v: ShutterState): ShutterPoint | null {
  return v.ghost === 'dormant' || v.dawn ? null : { x: 63 - v.ghostDistance, z: 4 };
}
const advance = (n: number, dt: number, max: number) => n + dt >= max - 1e-8 ? max : n + dt;
const move = (from: number, to: number, step: number) => from + Math.sign(to - from) * Math.min(Math.abs(to - from), step);
export function tickShutter(state: HotelState, delta: number, player: ShutterPoint): HotelEffect | null {
  if (!state.active || !Number.isFinite(delta) || delta <= 0 || !player || !Number.isFinite(player.x) || !Number.isFinite(player.z)) return null;
  const v = state.shutter, d = v.door, dt = Math.min(.2, delta);
  if (shutterHeight(player) !== null) v.visited = true;
  v.grace = Math.max(0, v.grace - dt);
  if (!v.started || v.demo === 'new') return null;
  if (d.target === 1 && !d.clamp && d.opening === SHUTTER_LOW_HEIGHT) {
    d.holdClock = advance(d.holdClock, dt, 8);
    if (d.holdClock === 8) { d.target = 0; return yes('Dongkrak melorot tanpa penjepit. Pintu mulai turun; tubuh di bawah ambang akan menahannya sampai jalur kosong.'); }
  }
  const targetHeight = d.target === 2 ? SHUTTER_FULL_HEIGHT : d.target === 1 ? SHUTTER_LOW_HEIGHT : 0;
  let nextOpening = move(d.opening, targetHeight, dt * .85);
  if (nextOpening < d.opening) {
    if (shutterAtThreshold(player)) {
      const body = player.crouching || (player.eyeHeight !== undefined && player.eyeHeight < 1.2) ? 1.08 : 1.83;
      nextOpening = Math.max(nextOpening, Math.min(d.opening, body + .12));
    }
    if (Math.abs(v.ghostDistance - SHUTTER_GHOST_CROSSING) < .55) nextOpening = Math.max(nextOpening, Math.min(d.opening, SHUTTER_GHOST_HEIGHT + .1));
  }
  d.opening = nextOpening;
  if (v.demo === 'watch') {
    v.ghostDistance = Math.min(SHUTTER_GHOST_STOP, v.ghostDistance + dt * 1.3);
    v.demoClock = advance(v.demoClock, dt, 6);
    if (v.demoClock === 6) {
      v.demo = 'done'; v.ghost = 'blocked';
      return yes('Penjaga Ambang berhenti di celah rendah: tubuh 2,5 m tidak muat. Penjepit menjaga celah 1,28 m untukmu lewat merunduk.', { id: 'shutter_demo32', title: 'Penjaga Ambang Tertahan', note: 'Uji fisik menunjukkan sosok tinggi berhenti sebelum pintu rendah. Bukaan penuh membiarkannya lewat; gunakan rantai panggil untuk mengembalikannya sebelum mengurung lagi.' });
    }
    return null;
  }
  // The completed dawn scene retires the actor as well as its visible mesh.
  if (v.dawn) return null;
  if (v.ghost === 'returning') {
    const next = Math.max(0, v.ghostDistance - dt * 2.1);
    // A tall body cannot cross the threshold in either direction through a low opening.
    if (d.opening >= SHUTTER_GHOST_HEIGHT + .08 || v.ghostDistance < SHUTTER_GHOST_STOP || next > SHUTTER_GHOST_CROSSING + .6) v.ghostDistance = next;
    if (v.ghostDistance === 0) {
      v.ghost = 'contained';
      return yes('Penjaga Ambang kembali ke ujung ruang. Turunkan pintu ke celah rendah dan pasang penjepit untuk menahannya di dalam.');
    }
  } else if (v.ghost !== 'dormant') {
    const open = d.opening >= SHUTTER_GHOST_HEIGHT + .08;
    const limit = open || v.ghostDistance > SHUTTER_GHOST_CROSSING + .6 ? SHUTTER_GHOST_END : SHUTTER_GHOST_STOP;
    const next = Math.min(limit, v.ghostDistance + dt * (state.difficulty === 'hard' ? 1.65 : 1.35));
    // Never teleport a released actor back through a closing door.
    v.ghostDistance = Math.max(v.ghostDistance, next);
    if (v.ghostDistance > SHUTTER_GHOST_CROSSING + .6) {
      if (!v.breached) {
        v.breached = true; v.ghost = 'loose'; v.grace = 3;
        return yes('Penjaga Ambang melewati bukaan penuh. Mundur dari jalur lurusnya; rantai panggil di bengkel menariknya kembali ke sisi dalam.');
      }
      v.ghost = 'loose';
    } else v.ghost = v.ghost === 'contained' && !open ? 'contained' : 'blocked';
  }
  const ghost = shutterGhostPoint(v);
  if (ghost && v.ghost === 'loose' && v.grace === 0 && state.difficulty !== 'explore' && shutterOnGhostRoute(player) && Math.hypot(ghost.x - player.x, ghost.z - player.z) < .8) {
    state.caught++; v.grace = 4; v.ghost = 'returning';
    return { ...yes('Dingin ambang mendorongmu kembali ke bengkel. Kunci dan kemajuan tetap tersimpan; sosok berbalik ke sisi dalam. Biarkan pintu tinggi sampai ia kembali.'), caught: true, recovery: { ...P.recovery }, sanityPenalty: state.difficulty === 'hard' ? 8 : 4 };
  }
  if (v.exitOpen && player.x >= 68 && player.x <= 76 && player.z >= -2 && player.z <= 10 && v.dawnClock < 5) {
    v.dawnClock = advance(v.dawnClock, dt, 5);
    if (v.dawnClock === 5) {
      v.dawn = true;
      return yes('Cahaya pagi memenuhi halaman. Jam servis mencapai 06.00. Baca laporan di meja halaman; pintu dan jalur balik tetap terbuka.', { id: 'shutter_dawn32', title: 'Halaman Bongkar · 06.00', note: 'Akses fisik ke halaman pagi terbuka. Cahaya menetap setelah petugas keluar dari ruang ambang.' });
    }
  }
  return null;
}
export function shutterObjective(v: ShutterState): { title: string; detail: string } {
  if (!v.started) return { title: 'Temukan bengkel servis timur', detail: 'Dari bangku utara peron, ikuti jalan lurus ke timur menuju BENGKEL PERKAKAS. Baca papan tugas di pintu.' };
  if (v.demo !== 'done') return { title: 'Amati Penjaga Ambang', detail: 'Di sisi bengkel pintu rol, mulai uji celah rendah. Sosok tinggi akan tertahan. Tetap di sisi bengkel selama contoh berlangsung.' };
  if (v.dawn) return { title: v.reportRead ? 'Pintu Setengah selesai · 06.00' : 'Baca laporan servis 06.00', detail: 'Laporan ada di meja halaman bongkar. Pintu servis dan jalur balik tetap terbuka; kemajuan tersimpan saat Lanjutkan.' };
  if (v.ghost === 'loose' || v.ghost === 'returning') return { title: 'Kembalikan Penjaga Ambang', detail: 'Gunakan rantai panggil di sisi bengkel. Biarkan pintu tinggi sampai ia kembali ke ujung ruang, lalu turunkan dan pasang penjepit.' };
  if (!v.key.impression) return { title: 'Periksa cetakan kunci servis', detail: 'Pasang penjepit dan merunduk melewati pintu rol. Cetakan ada pada rak ruang ambang; buka gerendel jalur balik dari dalam untuk kembali ke meja pembentuk.' };
  if (v.key.blank === 'none') return { title: 'Pilih blanko dan bentuk kunci', detail: 'Gunakan meja pembentuk di bengkel. Pilih logam sesuai cetakan dan kikir tiap takik. Blanko baru selalu tersedia untuk mengulang.' };
  if (!v.exitOpen) return { title: 'Coba kunci pada pintu servis', detail: 'Pasang penjepit pada celah rendah pintu rol, merunduk untuk melewatinya, lalu coba kunci di pintu servis ujung timur. Jika takik salah, kembali ke meja.' };
  if (!v.dawn) return { title: 'Masuki halaman menuju pagi', detail: 'Pintu servis di ujung timur sudah terbuka. Lewati pintu dan tunggu cahaya halaman menetap.' };
  return { title: v.reportRead ? 'Pintu Setengah selesai · 06.00' : 'Baca laporan servis 06.00', detail: 'Laporan ada di meja halaman bongkar. Jalur balik selatan dapat dibuka dari sisi dalam ruang ambang; semua kemajuan tersimpan saat Lanjutkan.' };
}
export function shutterHint(v: ShutterState): string { const o = shutterObjective(v); return o.title + '. ' + o.detail; }
