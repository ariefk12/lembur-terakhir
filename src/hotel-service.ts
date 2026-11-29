import { SERVICE_HEIGHT, type ServiceFloor } from './hotel-service-layout';
import type { HotelEffect, HotelState } from './hotel-case';

export type ServiceAction =
  | 'call'
  | 'ride'
  | 'witness'
  | 'demo'
  | 'push'
  | 'pull'
  | 'turn'
  | 'release'
  | 'machine'
  | 'laundryLatch'
  | 'roofNote'
  | 'roofLatch';
export type ServiceCommand = { kind: 'service'; action: ServiceAction; floor?: ServiceFloor };
export interface ServiceState {
  lift: {
    height: number;
    targetFloor: ServiceFloor;
    phase: 'open' | 'closing' | 'travel' | 'opening';
    door: number;
  };
  visited: { laundry: boolean; machine: boolean; roof: boolean };
  witness: boolean;
  demo: 'new' | 'watch' | 'away' | 'return' | 'done';
  observed: number;
  advance: number;
  rail: number;
  rotation: number;
  machineOpen: boolean;
  motor: boolean;
  laundryLatch: boolean;
  roofNote: boolean;
  roofLatch: boolean;
}
export function newService(): ServiceState {
  return {
    lift: { height: 0, targetFloor: 1, phase: 'open', door: 1 },
    visited: { laundry: false, machine: false, roof: false },
    witness: false,
    demo: 'new',
    observed: 0,
    advance: 0,
    rail: 0,
    rotation: 0,
    machineOpen: false,
    motor: false,
    laundryLatch: false,
    roofNote: false,
    roofLatch: false,
  };
}
export function validService(s: ServiceState): boolean {
  const range = (n: number, max: number) => Number.isFinite(n) && n >= 0 && n <= max;
  if (!s || !s.lift || !s.visited) return false;
  const l = s.lift;
  return (
    [1, 2, 4].includes(l.targetFloor) &&
    ['open', 'closing', 'travel', 'opening'].includes(l.phase) &&
    range(l.height, 7.5) &&
    range(l.door, 1) &&
    (l.phase !== 'open' || (l.door === 1 && l.height === SERVICE_HEIGHT[l.targetFloor])) &&
    (l.phase !== 'travel' || l.door === 0) &&
    (l.phase !== 'opening' || l.height === SERVICE_HEIGHT[l.targetFloor]) &&
    (l.phase !== 'closing' || Object.values(SERVICE_HEIGHT).includes(l.height)) &&
    (s.motor || (l.targetFloor !== 4 && l.height <= SERVICE_HEIGHT[2])) &&
    [
      s.visited.laundry,
      s.visited.machine,
      s.visited.roof,
      s.witness,
      s.machineOpen,
      s.motor,
      s.laundryLatch,
      s.roofNote,
      s.roofLatch,
    ].every((n) => typeof n === 'boolean') &&
    ['new', 'watch', 'away', 'return', 'done'].includes(s.demo) &&
    range(s.observed, 2) &&
    range(s.advance, 1) &&
    Number.isInteger(s.rail) &&
    range(s.rail, 2) &&
    Number.isInteger(s.rotation) &&
    s.rotation >= -2 &&
    s.rotation <= 2 &&
    (s.demo === 'done' || (s.rail === 0 && s.rotation === 0)) &&
    (!s.machineOpen || (s.demo === 'done' && s.rail === 2 && s.rotation === 1)) &&
    (!s.motor || s.machineOpen) &&
    (!s.laundryLatch || s.machineOpen) &&
    (!s.roofNote || s.motor) &&
    (!s.roofLatch || s.roofNote)
  );
}
const ok = (message: string, evidence?: HotelEffect['evidence']): HotelEffect => ({ ok: true, message, evidence });
const no = (message: string): HotelEffect => ({ ok: false, message });
export function serviceAction(state: HotelState, c: ServiceCommand, watched: boolean): HotelEffect {
  const s = state.service;
  if (c.action === 'ride' || c.action === 'call') {
    const floor = c.floor;
    if (!floor || ![1, 2, 4].includes(floor)) return no('Pilih lantai tujuan pada panel kabin.');
    if (floor === 4 && !s.motor) return no('Motor angkat atap mati. Periksa ruang mesin di lantai 2.');
    if (s.lift.phase !== 'open') return no('Tunggu pintu terbuka penuh.');
    if (s.lift.targetFloor === floor) return ok('Kabin sudah terbuka di lantai ' + floor + '.');
    s.lift.targetFloor = floor;
    s.lift.phase = 'closing';
    return ok('Pintu menutup. Lift menuju ' + (floor === 4 ? 'teras atap' : 'lantai ' + floor) + '.');
  }
  switch (c.action) {
    case 'witness': {
      s.witness = true;
      const note =
        state.baggageOutcome === 'rini'
          ? 'Rini menunjukkan label setrika merah pada linen 307. “Perhatikan cermin itu dari balik kaca. Ia maju saat kau berpaling.”'
          : state.baggageOutcome === 'clerk'
            ? 'Petugas penitipan menyerahkan kartu perawatan motor D-2. “Saksinya hanya muncul di cermin laundry. Coba dari balik kaca.”'
            : 'Petugas laundry membuka buku perawatan D-2. “Dari balik kaca aman ini, perhatikan sosok di cermin. Lalu coba berpaling.”';
      return ok(note, {
        id: 'hotel_witness28',
        title:
          state.baggageOutcome === 'rini'
            ? 'Kesaksian Rini · Linen 307'
            : state.baggageOutcome === 'clerk'
              ? 'Kesaksian Petugas · Kartu D-2'
              : 'Kesaksian Laundry · Buku D-2',
        note,
      });
    }
    case 'demo':
      if (s.demo === 'new') {
        s.demo = 'watch';
        s.observed = 0;
      }
      return ok(
        s.demo === 'done'
          ? 'Rel di lantai berakhir dekat tuas mesin. Geser dan putar cermin di sana.'
          : 'Lihat wajah di cermin dari balik kaca, berpaling sampai bunyi langkah, lalu lihat lagi.',
      );
    case 'push':
    case 'pull':
    case 'turn':
      if (s.demo !== 'done') return no('Saksikan cara kerjanya dulu dari garis aman di balik kaca.');
      if (s.machineOpen) return ok('Rem troli sudah terkunci. Pintu mesin terbuka.');
      if (c.action === 'turn') {
        s.rotation = s.rotation === 2 ? -2 : s.rotation + 1;
        return ok('Cermin diputar. Periksa pantulannya dari garis kuning di tuas mesin.');
      }
      {
        const rail = Math.max(0, Math.min(2, s.rail + (c.action === 'push' ? 1 : -1)));
        if (rail === s.rail) return no('Roda sudah di ujung rel.');
        s.rail = rail;
        return ok('Troli berhenti pada takik ' + (rail + 1) + ' dari 3.');
      }
    case 'release':
      if (s.demo !== 'done' || s.rail !== 2) return no('Bawa troli ke tanda rel paling dekat tuas.');
      if (s.rotation !== 1 || !watched)
        return no(
          'Tahan wajah penjaga di tengah cermin sambil menarik tuas. Garis kuning pada roda menunjukkan sudut engsel.',
        );
      s.machineOpen = true;
      return ok('Pengunci terlepas. Pintu geser ruang mesin terbuka.');
    case 'machine':
      if (!s.machineOpen) return no('Pintu ruang mesin masih terkunci.');
      s.motor = true;
      return ok(
        'Motor D-2 menyala. Plat perawatan mencatat: antena atap menerima panggilan sesudah hotel tutup.',
        {
          id: 'hotel_motor28',
          title: 'Plat motor D-2',
          note: 'Sakelar D-2 memberi daya ke lantai atap. Catat penerima sinyal di teras.',
        },
      );
    case 'laundryLatch':
      if (!s.machineOpen) return no('Buka kait dari dalam ruang mesin.');
      s.laundryLatch = true;
      return ok('Kait terbuka. Tangga kuning langsung turun ke lobi.');
    case 'roofNote':
      if (!s.motor) return no('Periksa sambungan motor D-2 terlebih dahulu.');
      s.roofNote = true;
      return ok(
        'Buku antena 05.12 merekam panggilan terakhir: “Jemput staf laundry.” Catatan penginapan lengkap.',
        {
          id: 'hotel_roof28',
          title: 'Buku antena · Jemputan 05.12',
          note: 'Sinyal teras berasal dari pesawat radio staf laundry yang tertinggal di penginapan.',
        },
      );
    case 'roofLatch':
      if (!s.roofNote) return no('Baca buku antena di bawah tiang sebelum membuka jalan pulang.');
      s.roofLatch = true;
      return ok('Gerendel teras terbuka. Tangga kebakaran langsung turun ke peron.');
  }
  return no('Panel tidak merespons.');
}
export function tickService(
  state: HotelState,
  dt: number,
  watched: boolean,
  safeDemo: boolean,
  inDanger: boolean,
): HotelEffect | null {
  const s = state.service,
    l = s.lift;
  if (l.phase === 'closing') {
    l.door = Math.max(0, l.door - dt * 1.5);
    if (l.door === 0) l.phase = 'travel';
  } else if (l.phase === 'travel') {
    const dest = SERVICE_HEIGHT[l.targetFloor];
    l.height += Math.sign(dest - l.height) * Math.min(Math.abs(dest - l.height), dt * 1.55);
    if (l.height === dest) l.phase = 'opening';
  } else if (l.phase === 'opening') {
    l.door = Math.min(1, l.door + dt * 1.5);
    if (l.door === 1) {
      l.phase = 'open';
      return ok(
        'Lift tiba. Pintu terbuka di ' + (l.targetFloor === 4 ? 'teras atap' : 'lantai ' + l.targetFloor) + '.',
      );
    }
  }
  if (s.demo === 'watch' && safeDemo) {
    s.observed = watched ? Math.min(2, s.observed + dt) : 0;
    if (s.observed >= 0.6) {
      s.demo = 'away';
      return ok('Saat ditatap, ia diam. Berpaling sebentar dari cermin.');
    }
  } else if (s.demo === 'away' && safeDemo && !watched) {
    s.advance = Math.min(0.35, s.advance + dt * 0.42);
    if (s.advance >= 0.35) {
      s.demo = 'return';
      return { ...ok('Satu langkah terdengar dari balik kaca. Tengok cermin lagi.'), cue: 'step' };
    }
  } else if (s.demo === 'return' && safeDemo && watched) {
    s.demo = 'done';
    return ok(
      'Wajah itu sekarang lebih dekat. Lihat pantulannya untuk menahannya. Dorong troli mengikuti rel menuju tuas.',
      {
        id: 'hotel_mirror_rule28',
        title: 'Aturan Penjaga Cermin',
        note: 'Sosok membeku saat pantulannya terlihat. Di luar garis aman, jaga wajahnya tetap di dalam cermin.',
      },
    );
  } else if (s.demo === 'done' && inDanger && !watched && !s.machineOpen) {
    s.advance = Math.min(1, s.advance + dt / (state.difficulty === 'hard' ? 13 : 24));
    if (s.advance === 1 && state.difficulty !== 'explore') {
      s.advance = 0.35;
      state.caught++;
      return {
        ...ok('Penjaga membawamu ke garis aman. Posisi troli dan temuanmu tersimpan.'),
        caught: true,
        recovery: { x: 19.5, z: 24.2, yaw: Math.PI },
        sanityPenalty: state.difficulty === 'hard' ? 10 : 5,
      };
    }
  }
  return null;
}
export function serviceObjective(s: ServiceState) {
  if (!s.witness)
    return {
      title: 'Periksa sayap laundry',
      detail: 'Lewati rak kunci ke pintu lift servis lobi. Naik ke lantai 2 dan temui petugas laundry.',
    };
  if (s.demo !== 'done')
    return {
      title: 'Amati Penjaga Cermin',
      detail: 'Gunakan tanda JEJAK AMAN di balik kaca. Lihat cermin, berpaling satu langkah, lalu tengok lagi.',
    };
  if (!s.machineOpen)
    return {
      title: 'Buka ruang mesin',
      detail:
        'Dorong troli ke takik ketiga, putar sampai tanda roda sejajar garis kuning. Tatap wajah di cermin sambil menarik tuas.',
    };
  if (!s.motor)
    return {
      title: 'Hidupkan motor lift atap',
      detail: 'Masuk melewati pintu geser dan hidupkan sakelar D-2 di ruang mesin.',
    };
  if (!s.roofNote)
    return {
      title: 'Baca buku antena',
      detail: 'Pilih ATAP dari kabin lift. Buku antena tersimpan di tiang radio teras.',
    };
  if (!s.roofLatch)
    return {
      title: 'Buka jalur pulang ke peron',
      detail: 'Tarik gerendel pada pagar tangga kebakaran di ujung timur teras.',
    };
  return {
    title: 'Jalur servis terbuka',
    detail:
      'Kembali ke peron melalui tangga kebakaran atau turun dengan lift. Kesaksian laundry tersimpan di Tas.',
  };
}
