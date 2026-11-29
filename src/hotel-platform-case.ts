import type { HotelEffect, HotelState } from './hotel-case';
import {
  PLATFORM_POINTS as P, PLATFORM_HUMAN_PATH, PLATFORM_GHOST_PATH, PLATFORM_HUMAN_END,
  PLATFORM_GHOST_END, PLATFORM_GATE_DISTANCE, pointAt, platformInside, platformRailProjection,
  PLATFORM_HUMAN_APPROACH, PLATFORM_MIMIC_APPROACH, pathLength,
  type PlatformPoint,
} from './hotel-platform-layout';

export type PlatformAction = 'briefing' | 'demo' | 'ticket' | 'turn' | 'inspect' | 'weight' | 'recall' | 'seal' | 'report';
export interface PlatformCommand { kind: 'platform'; action: PlatformAction }
export interface PlatformState {
  visited: boolean;
  started: boolean;
  demo: 'new' | 'watch' | 'done';
  demoClock: number;
  plateDepth: number;
  approach: { human: number; mimic: number };
  phase: 'human' | 'mimic' | 'done';
  human: 'waiting' | 'crossing' | 'safe';
  humanDistance: number;
  mimic: 'queued' | 'waiting' | 'crossing' | 'loose' | 'returning' | 'contained';
  ghostDistance: number;
  weight: 0 | 1 | 2;
  gate: number;
  tray: { angle: number; target: 0 | 1; item: 'none' | 'ticket' | 'disc' | 'blank'; exchange: number; checked: boolean };
  breached: boolean;
  reportRead: boolean;
  grace: number;
}
export const PLATFORM_BRIEFING = 'POS PERON · PEMERIKSAAN 05.30\nAmati uji koper dari balik jendela. Periksa papan pijak dan karcis melalui laci sebelum menggeser pemberat palang. Berlindung di dalam pos; gang samping adalah jalur kembali ke penginapan. Penumpang yang sudah diperiksa menunggu di bangku utara.';
export function newPlatform(): PlatformState {
  return {
    visited: false, started: false, demo: 'new', demoClock: 0, plateDepth: 0, approach: { human: 0, mimic: 0 },
    phase: 'human', human: 'waiting', humanDistance: 0, mimic: 'queued', ghostDistance: 0,
    weight: 0, gate: 0, tray: { angle: 0, target: 0, item: 'none', exchange: 0, checked: false },
    breached: false, reportRead: false, grace: 0,
  };
}
const within = (n: unknown, max: number): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= max;
export function validPlatform(s: PlatformState): boolean {
  if (!s || !s.tray || !s.approach) return false;
  const t = s.tray;
  return [s.visited, s.started, s.breached, s.reportRead, t.checked].every(n => typeof n === 'boolean')
    && ['new', 'watch', 'done'].includes(s.demo) && within(s.demoClock, 6)
    && (s.demo === 'new' ? s.demoClock === 0 : s.demo === 'done' ? s.demoClock === 6 : s.demoClock < 6)
    && within(s.plateDepth, 1) && within(s.approach.human, 1) && within(s.approach.mimic, 1)
    && ['human', 'mimic', 'done'].includes(s.phase)
    && ['waiting', 'crossing', 'safe'].includes(s.human) && within(s.humanDistance, PLATFORM_HUMAN_END)
    && (s.human !== 'waiting' || s.humanDistance === 0)
    && (s.human !== 'safe' || s.humanDistance === PLATFORM_HUMAN_END)
    && ['queued', 'waiting', 'crossing', 'loose', 'returning', 'contained'].includes(s.mimic)
    && within(s.ghostDistance, PLATFORM_GHOST_END)
    && (!['queued', 'waiting', 'contained'].includes(s.mimic) || s.ghostDistance === 0)
    && [0, 1, 2].includes(s.weight) && within(s.gate, 1)
    && within(t.angle, 1) && [0, 1].includes(t.target)
    && ['none', 'ticket', 'disc', 'blank'].includes(t.item) && within(t.exchange, 1.2)
    && (!t.checked || ['disc', 'blank'].includes(t.item))
    && (t.item !== 'none' || (t.exchange === 0 && !t.checked && t.angle === 0 && t.target === 0))
    && (!['disc', 'blank'].includes(t.item) || t.exchange === 1.2)
    && (t.item !== 'ticket' || !t.checked)
    && (s.phase !== 'human' || (s.mimic === 'queued' && !s.breached && t.item !== 'blank' && s.approach.mimic === 0))
    && (s.human === 'waiting' || s.approach.human === 1)
    && (['queued', 'waiting'].includes(s.mimic) || s.approach.mimic === 1)
    && (t.item === 'none' || (s.phase === 'human' ? s.approach.human === 1 : s.approach.mimic === 1))
    && (s.phase !== 'human' || s.human === 'waiting' || (t.checked && t.item === 'disc' && s.demo === 'done'))
    && (s.phase === 'human' || (s.human === 'safe' && t.item !== 'disc'))
    && (s.phase !== 'mimic' || !['queued', 'contained'].includes(s.mimic))
    && (!['crossing', 'loose', 'returning'].includes(s.mimic) || (s.phase === 'mimic' && t.checked && t.item === 'blank'))
    && (s.phase !== 'done' || (s.mimic === 'contained' && s.gate === 0 && s.weight !== 2 && t.item === 'blank' && t.checked))
    && (!s.reportRead || s.phase === 'done')
    && (!s.breached || s.phase !== 'human')
    && (s.demo === 'done' || (s.human === 'waiting' && s.phase === 'human' && t.item === 'none' && s.weight === 0 && s.gate === 0 && s.approach.human === 0 && s.approach.mimic === 0))
    && (s.started || (s.demo === 'new' && s.phase === 'human' && !s.reportRead))
    && within(s.grace, 4);
}
const yes = (message: string, evidence?: HotelEffect['evidence']): HotelEffect => ({ ok: true, message, evidence });
const no = (message: string): HotelEffect => ({ ok: false, message });
const move = (from: number, to: number, step: number) => from + Math.sign(to - from) * Math.min(Math.abs(to - from), step);
export function platformReport(v: PlatformState): string {
  return 'LAPORAN PERON · 05.30\nSARI · petugas loket shift pagi · tiba di bangku penyeberangan. Karcis kembali dengan cap lingkaran, papan pijak turun saat diinjak.\n'
    + (v.phase !== 'done' ? 'Masih ada satu sosok menunggu pemeriksaan. Palang belum disegel.'
      : v.breached ? 'Peniru sempat melewati palang. Karcis kosong memancingnya kembali ke papan. Palang ditutup dan gerendel dipasang; peron aman kembali.'
        : 'Sosok kedua tidak menekan papan dan mengembalikan karcis kosong. Gerendel dipasang sebelum ia melewati palang; peniru tertahan di sisi antrean.');
}
export function platformAction(state: HotelState, a: PlatformAction): HotelEffect {
  const v = state.platform, t = v.tray;
  switch (a) {
    case 'briefing':
      v.started = true; v.visited = true;
      return yes(PLATFORM_BRIEFING, { id: 'platform_brief30', title: 'Petunjuk Pos Peron', note: PLATFORM_BRIEFING });
    case 'demo':
      if (!v.started) return no('Baca papan tugas di meja pos dahulu.');
      if (v.demo === 'new') { v.demo = 'watch'; v.demoClock = 0; }
      return yes(v.demo === 'done' ? 'Koper dan manusia menekan papan. Sosok kedua harus diperiksa dengan cara yang sama.' : 'Amati dari jendela aman. Koper uji akan menekan papan dan menggerakkan jarum.');
    case 'ticket':
      if (v.demo !== 'done') return no('Selesaikan uji koper dari jendela aman dahulu.');
      if ((v.phase === 'human' ? v.approach.human : v.approach.mimic) !== 1) return no('Tunggu penumpang berjalan sampai ke papan pemeriksaan.');
      if (v.phase === 'done' || (v.phase === 'human' && v.human !== 'waiting') || (v.phase === 'mimic' && v.mimic !== 'waiting')) return no('Tunggu penumpang berada di papan pemeriksaan.');
      if (t.item !== 'none') return no('Putar baki yang sudah berisi karcis.');
      t.item = 'ticket';
      return yes('Karcis diletakkan di baki dekat. Putar engkol untuk menyerahkannya melalui jendela.');
    case 'turn':
      if (t.item === 'none') return no('Letakkan karcis di baki dahulu.');
      if (t.angle !== t.target) return no('Tunggu baki berhenti berputar.');
      if (t.target === 0 && t.item === 'ticket') { t.target = 1; return yes('Baki berputar ke sisi penumpang. Amati papan dan barang yang dikembalikan.'); }
      if (t.target === 1 && ['disc', 'blank'].includes(t.item)) { t.target = 0; return yes('Baki kembali ke sisi pos. Periksa permukaan karcis di dalamnya.'); }
      return no(t.item === 'ticket' ? 'Tunggu penumpang mengembalikan karcis.' : 'Karcis sudah berada di sisi pos. Periksa capnya.');
    case 'inspect':
      if (t.angle !== 0 || t.target !== 0 || !['disc', 'blank'].includes(t.item)) return no('Putar barang balasan kembali ke sisi pos terlebih dahulu.');
      t.checked = true;
      return yes(t.item === 'disc'
        ? 'Karcis bercap lingkaran. Papan turun di bawah sepatu Sari. Geser pemberat ke takik ketiga untuk mengangkat palang.'
        : 'Karcis kembali kosong. Di bawah sosok itu papan tetap rata. Biarkan palang tertutup, lalu pasang gerendel pengaman.', {
          id: t.item === 'disc' ? 'platform_sari30' : 'platform_mimic30',
          title: t.item === 'disc' ? 'Karcis Sari · Cap Lingkaran' : 'Penumpang Tanpa Berat',
          note: t.item === 'disc' ? 'Sari menekan papan pijak dan mengembalikan karcis bercap lingkaran.' : 'Sosok kedua mengembalikan karcis kosong dan tidak menekan papan. Jika lolos, keluarkan lagi karcis kosong untuk memancingnya kembali sebelum menutup palang.',
        });
    case 'weight':
      if (!t.checked) return no('Periksa karcis yang kembali melalui laci sebelum membuka jalur.');
      if (v.phase === 'done') return no('Gerendel pengaman terpasang. Peniru tetap di sisi antrean.');
      if (v.human === 'crossing') return no('Tunggu Sari sampai ke bangku sebelum menutup palang.');
      if (v.weight === 2 && v.phase === 'mimic' && v.mimic === 'crossing' && Math.abs(v.ghostDistance - PLATFORM_GATE_DISTANCE) < 1.25)
        return no('Sosok berada tepat di bawah palang. Tunggu ia melewati garis engsel sebelum menutup.');
      v.weight = v.weight === 2 ? 0 : (v.weight + 1) as 1 | 2;
      return yes(v.weight === 2 ? 'Pemberat di takik ketiga. Palang terangkat.' : v.weight === 1 ? 'Pemberat di takik tengah. Palang tetap tertutup; geser sekali lagi untuk membuka.' : 'Pemberat kembali ke pangkal. Palang turun.');
    case 'recall':
      if (v.phase !== 'mimic' || !['crossing', 'loose', 'returning'].includes(v.mimic) || t.item !== 'blank' || !t.checked) return no('Karcis kosong hanya dipakai untuk memanggil kembali peniru yang lolos.');
      v.mimic = 'returning'; t.target = 1;
      return yes('Karcis kosong diputar ke sisi luar. Peniru kembali ke papan. Biarkan palang terbuka sampai ia berada di belakangnya.');
    case 'seal':
      if (v.phase === 'done') return yes('Gerendel tetap terpasang. Peniru tertahan di sisi antrean.');
      if (v.phase !== 'mimic' || v.human !== 'safe' || !t.checked || t.item !== 'blank') return no('Selesaikan pemeriksaan penumpang kedua sebelum menyegel palang.');
      if (v.mimic !== 'waiting' || v.ghostDistance !== 0) return no('Peniru masih di sisi penyeberangan. Keluarkan karcis kosong dan tunggu ia kembali ke papan.');
      if (v.weight === 2 || v.gate !== 0) return no('Turunkan palang sepenuhnya sebelum memasang gerendel.');
      v.mimic = 'contained'; v.phase = 'done';
      return yes('Gerendel terpasang. Peniru tertahan di belakang palang. Temui Sari di bangku utara untuk mencatat laporan.', {
        id: 'platform_contained30', title: 'Palang Peron Disegel', note: platformReport(v),
      });
    case 'report':
      if (v.human !== 'safe') return no('Bangku penyeberangan masih kosong.');
      if (v.phase === 'done') v.reportRead = true;
      return yes(platformReport(v), { id: 'platform_report30', title: 'Kesaksian Sari · Peron 05.30', note: platformReport(v) });
  }
}
export function platformHumanPoint(v: PlatformState): PlatformPoint {
  return v.human === 'waiting' ? pointAt(PLATFORM_HUMAN_APPROACH, v.approach.human * pathLength(PLATFORM_HUMAN_APPROACH)) : pointAt(PLATFORM_HUMAN_PATH, v.humanDistance);
}
export function platformActorPoint(v: PlatformState): PlatformPoint {
  if (v.mimic === 'queued') return { ...PLATFORM_MIMIC_APPROACH[0] };
  if (v.mimic === 'waiting') return pointAt(PLATFORM_MIMIC_APPROACH, v.approach.mimic * pathLength(PLATFORM_MIMIC_APPROACH));
  return pointAt(PLATFORM_GHOST_PATH, v.ghostDistance);
}
export function platformCratePoint(v: PlatformState): PlatformPoint {
  const t = v.demoClock;
  const progress = t < 1.5 ? t / 1.5 : t < 4 ? 1 : Math.max(0, 1 - (t - 4) / 1.5);
  return { x: P.plate.x, z: 8.7 - progress * 2.3 };
}
export function platformPlateTarget(v: PlatformState, player?: PlatformPoint): number {
  const playerOn = player && Math.abs(player.x - P.plate.x) < 0.8 && Math.abs(player.z - P.plate.z) < 0.9;
  if (playerOn) return 1;
  if (v.demo === 'watch') return v.demoClock >= 1.3 && v.demoClock <= 4.2 ? 1 : 0;
  if (v.demo !== 'done') return 0;
  const h = platformHumanPoint(v);
  return v.phase === 'human' && Math.abs(h.x - P.plate.x) < 0.8 && Math.abs(h.z - P.plate.z) < 0.9 ? 1 : 0;
}
export function tickPlatform(state: HotelState, delta: number, player: PlatformPoint): HotelEffect | null {
  if (!state.active || !Number.isFinite(delta) || delta <= 0 || !Number.isFinite(player.x) || !Number.isFinite(player.z)) return null;
  const v = state.platform, t = v.tray;
  const dt = Math.max(0, Math.min(0.2, delta));
  if ((Object.keys(PLATFORM_AREAS_FOR_VISIT).some(key => platformInside(player, key as keyof typeof PLATFORM_AREAS_FOR_VISIT)))
    || platformInside(player, 'alley') && player.z < 9) v.visited = true;
  v.grace = Math.max(0, v.grace - dt);
  v.gate = move(v.gate, v.weight === 2 ? 1 : 0, dt * 0.9);
  v.plateDepth = move(v.plateDepth, platformPlateTarget(v, player), dt * 2.8);
  t.angle = move(t.angle, t.target, dt * 0.8);
  if (t.angle === 1 && t.item === 'ticket') {
    t.exchange = Math.min(1.2, t.exchange + dt);
    if (t.exchange === 1.2) {
      t.item = v.phase === 'human' ? 'disc' : 'blank';
      return yes('Barang balasan sudah diletakkan di baki luar. Putar engkol kembali untuk memeriksanya.');
    }
  }
  if (v.demo === 'watch' && Math.hypot(player.x - P.demo.x, player.z - P.demo.z) < 4) {
    v.demoClock = Math.min(6, v.demoClock + dt);
    if (v.demoClock === 6) {
      v.demo = 'done';
      return yes('Koper menekan papan, jarum turun, lalu papan kembali rata. Sari berjalan menuju tanda pemeriksaan. Gunakan laci setelah ia tiba.', {
        id: 'platform_plate30', title: 'Uji Papan Pijak', note: 'Papan berpegas turun di bawah koper dan manusia. Amati gerak papan serta karcis sebelum membuka palang.',
      });
    }
  }
  if (v.phase === 'human') {
    if (v.demo === 'done') v.approach.human = Math.min(1, v.approach.human + dt * 0.65);
    if (v.demo === 'done' && v.approach.human === 1 && v.human === 'waiting' && t.checked && t.item === 'disc' && v.gate === 1) v.human = 'crossing';
    if (v.human === 'crossing') {
      v.humanDistance = Math.min(PLATFORM_HUMAN_END, v.humanDistance + dt * 1.7);
      if (v.humanDistance === PLATFORM_HUMAN_END) {
        v.human = 'safe';
        return yes('Sari tiba di bangku utara. Turunkan palang sebelum memeriksa penumpang berikutnya.', {
          id: 'platform_arrival30', title: 'Sari Tiba di Bangku Aman', note: 'Petugas loket Sari melewati palang dan menunggu di bangku utara. Tutup palang sebelum pemeriksaan kedua.',
        });
      }
    }
    if (v.human === 'safe' && v.gate === 0 && v.weight !== 2) {
      v.phase = 'mimic'; v.mimic = 'waiting'; v.tray = { angle: 0, target: 0, item: 'none', exchange: 0, checked: false };
      return yes('Penumpang kedua maju ke papan. Lakukan pemeriksaan karcis yang sama.');
    }
  } else if (v.phase === 'mimic') {
    v.approach.mimic = Math.min(1, v.approach.mimic + dt * 0.65);
    // The returned token remains outside after a recall. That holds the peniru
    // at the plate until the player closes the gate and fits the latch.
    if (v.mimic === 'waiting' && t.checked && t.item === 'blank' && t.target === 0 && v.gate === 1) v.mimic = 'crossing';
    if (v.mimic === 'crossing') {
      const next = Math.min(PLATFORM_GHOST_END, v.ghostDistance + dt * 1.85);
      if (next < PLATFORM_GATE_DISTANCE - 0.85 || v.gate > 0.95 || v.ghostDistance > PLATFORM_GATE_DISTANCE + 0.85) v.ghostDistance = next;
      if (v.ghostDistance > PLATFORM_GATE_DISTANCE + 1.25) {
        v.mimic = 'loose'; v.breached = true; v.grace = 3;
        return yes('Peniru sudah melewati palang. Masuk pos melalui gang samping dan putar karcis kosong ke luar untuk memanggilnya kembali.');
      }
    } else if (v.mimic === 'returning') {
      const next = Math.max(0, v.ghostDistance - dt * 2.4);
      if (v.ghostDistance < PLATFORM_GATE_DISTANCE - 0.85 || v.gate > 0.95 || next > PLATFORM_GATE_DISTANCE + 0.85) v.ghostDistance = next;
      if (v.ghostDistance === 0) {
        v.mimic = 'waiting';
        return yes('Peniru kembali berdiri di papan. Turunkan palang lalu pasang gerendel di sisi engsel.');
      }
    } else if (v.mimic === 'loose') {
      const projection = platformRailProjection(player);
      const safe = platformInside(player, 'post') || platformInside(player, 'porch');
      if (!safe && projection.gap < 3) {
        const target = Math.max(PLATFORM_GATE_DISTANCE + 1.3, projection.distance);
        v.ghostDistance = move(v.ghostDistance, target, dt * (state.difficulty === 'hard' ? 2.8 : 2.1));
      }
      const ghost = platformActorPoint(v);
      if (!safe && v.grace === 0 && state.difficulty !== 'explore' && Math.hypot(ghost.x - player.x, ghost.z - player.z) < 0.9) {
        state.caught++; v.grace = 4;
        return { ...yes('Dingin mendorongmu kembali ke dalam pos. Peniru masih di luar; keluarkan karcis kosong untuk mengembalikannya.'), caught: true, recovery: { ...P.recovery }, sanityPenalty: state.difficulty === 'hard' ? 8 : 4 };
      }
    }
  }
  return null;
}
// Only actual new rooms start the v30 objective; walking down the old peron does not.
const PLATFORM_AREAS_FOR_VISIT = { post: true, lane: true, yard: true, north: true };
export function platformObjective(v: PlatformState): { title: string; detail: string } {
  if (!v.started) return { title: 'Periksa pos peron', detail: 'Dari peron penginapan, masuk pintu POS PEMERIKSAAN. Baca papan tugas di meja.' };
  if (v.demo !== 'done') return { title: 'Amati uji papan pijak', detail: 'Gunakan tanda uji di jendela pos. Koper akan menekan papan dan jarumnya, lalu kembali ke rak.' };
  if (v.phase === 'done') return { title: v.reportRead ? 'Pemeriksaan peron selesai' : 'Baca kesaksian Sari', detail: 'Gerendel menahan peniru di sisi antrean. Sari menunggu di bangku penyeberangan utara; laporan 05.30 tetap tersimpan.' };
  if (v.phase === 'human' && v.approach.human < 1 || v.phase === 'mimic' && v.approach.mimic < 1) return { title: 'Tunggu penumpang sampai di papan', detail: 'Amati penumpang berjalan dari antrean ke papan pijak melalui jendela pos. Setelah tiba, serahkan karcis dengan laci putar.' };
  if (v.mimic === 'loose' || v.mimic === 'crossing') return { title: 'Pancing peniru kembali', detail: 'Berlindung di pos. Putar karcis kosong ke sisi luar laci. Palang harus terbuka agar ia bisa kembali ke papan.' };
  if (v.mimic === 'returning') return { title: 'Tunggu peniru kembali ke papan', detail: 'Biarkan palang terbuka sampai sosok berhenti di papan pijak, lalu turunkan pemberat dan pasang gerendel.' };
  if (v.human === 'crossing') return { title: 'Tunggu Sari sampai ke bangku', detail: 'Jaga palang terbuka selama Sari berjalan melewati penyeberangan. Bangku aman ada di sisi utara pos.' };
  if (v.phase === 'human' && v.human === 'safe') return { title: 'Tutup palang untuk antrean berikut', detail: 'Geser pemberat ke pangkal. Setelah palang turun, penumpang berikutnya maju ke papan.' };
  if (!v.tray.checked) return { title: 'Periksa karcis melalui laci putar', detail: 'Letakkan karcis, putar baki keluar, tunggu barang balasan, lalu putar kembali dan periksa. Bandingkan gerak papan di bawah penumpang.' };
  if (v.phase === 'human') return { title: 'Bukakan palang untuk Sari', detail: 'Papan turun dan karcis bercap lingkaran. Geser pemberat sampai takik ketiga untuk membuka penyeberangan.' };
  return { title: 'Segel palang sebelum peniru lolos', detail: 'Papan tetap rata dan karcis kembali kosong. Biarkan palang turun, lalu pasang gerendel di samping pemberat.' };
}
