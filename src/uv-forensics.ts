import { getRoomAt, ROOM_DEFINITIONS, type RoomId } from './rooms';

export type WingZone = 'office' | 'north' | 'east' | 'west';

export interface UvCluePlan {
  floor: number;
  seed: number;
  hasAnomaly: boolean;
  wing: WingZone;
  roomLabel: string;
  trailPoints: Array<[number, number]>;
  plaque: {
    x: number;
    y: number;
    z: number;
    ry: number;
    title: string;
    line: string;
  };
}

interface TrailTemplate {
  points: Array<[number, number]>;
  plaque: { x: number; y: number; z: number; ry: number };
}

interface QuoteEntry {
  title: string;
  line: string;
}

const ROOM_NAME_BY_ID: Record<RoomId, string> = Object.fromEntries(
  ROOM_DEFINITIONS.map((room) => [room.id, room.name])
) as Record<RoomId, string>;

function createSeededPrng(seed: number, floor: number): () => number {
  let state = ((seed | 0) ^ Math.imul((floor | 0) + 1, 0x9e3779b1)) >>> 0;
  if (state === 0) state = 0x6d2b79f5;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickFrom<T>(items: readonly T[], rng: () => number): T {
  const index = Math.min(items.length - 1, Math.floor(rng() * items.length));
  return items[index];
}

function roomIdToWing(roomId: RoomId): WingZone {
  if (roomId === 'office') return 'office';
  if (
    roomId === 'east_hall' ||
    roomId === 'server' ||
    roomId === 'archive' ||
    roomId === 'vault' ||
    roomId === 'genset'
  ) {
    return 'east';
  }
  if (
    roomId === 'nw_link' ||
    roomId === 'west_hall' ||
    roomId === 'mushola' ||
    roomId === 'clinic' ||
    roomId === 'studio' ||
    roomId === 'storage'
  ) {
    return 'west';
  }
  return 'north';
}

// Every waypoint stays strictly inside WALKABLE_FOOTPRINTS (src/rooms.ts) and
// clears walls, desks, cubicles, partitions, NPCs, and closed door leaves.
const OFFICE_TRAILS: readonly TrailTemplate[] = [
  {
    points: [
      [0.35, -6.1],
      [0.35, -4.7],
      [0.35, -3.3],
      [0.35, -1.5],
      [0.35, 0.2],
      [0.35, 2.0],
      [0.35, 3.8],
      [0.55, 5.4],
      [1.2, 6.8],
    ],
    plaque: { x: 2.5, y: 1.52, z: 9.38, ry: Math.PI },
  },
  {
    points: [
      [-0.8, -6.2],
      [-2.5, -5.6],
      [-4.4, -5.0],
      [-5.8, -3.6],
      [-5.9, -1.6],
      [-5.9, 0.4],
      [-5.9, 2.4],
      [-5.9, 4.4],
      [-5.6, 6.2],
    ],
    plaque: { x: -4.0, y: 1.92, z: 9.38, ry: Math.PI },
  },
  {
    points: [
      [1.4, -6.2],
      [3.0, -5.6],
      [3.6, -4.2],
      [3.6, -2.5],
      [3.6, -0.8],
      [3.6, 1.0],
      [3.6, 2.8],
      [4.2, 4.4],
      [5.4, 5.2],
    ],
    plaque: { x: 9.38, y: 1.68, z: 3.9, ry: -Math.PI / 2 },
  },
];

const EAST_TRAILS: readonly TrailTemplate[] = [
  {
    points: [
      [1.8, -6.4],
      [3.6, -6.9],
      [5.2, -7.2],
      [7.3, -6.7],
      [8.8, -6.5],
      [10.4, -6.5],
      [12.0, -6.5],
      [13.6, -6.5],
      [15.2, -6.5],
      [16.8, -6.5],
      [18.5, -6.5],
      [20.2, -6.5],
    ],
    plaque: { x: 16.0, y: 1.65, z: -8.84, ry: 0 },
  },
  {
    points: [
      [2.4, -4.6],
      [4.2, -4.8],
      [6.8, -5.2],
      [7.8, -6.5],
      [9.0, -6.5],
      [10.3, -6.5],
      [11.8, -6.5],
      [13.4, -6.5],
      [15.0, -6.2],
      [16.6, -6.6],
      [18.4, -6.8],
      [20.5, -6.6],
    ],
    plaque: { x: 23.24, y: 1.65, z: -7.0, ry: -Math.PI / 2 },
  },
];

const NORTH_TRAILS: readonly TrailTemplate[] = [
  {
    points: [
      [2.2, -6.4],
      [4.2, -7.0],
      [7.3, -7.0],
      [8.8, -6.5],
      [11.0, -6.5],
      [13.5, -6.5],
      [16.0, -6.7],
      [18.5, -7.1],
      [20.8, -8.0],
      [21.0, -10.1],
      [21.0, -11.5],
      [20.4, -13.5],
      [18.2, -13.6],
      [15.5, -13.6],
    ],
    plaque: { x: 20.8, y: 1.65, z: -15.04, ry: 0 },
  },
  {
    points: [
      [2.0, -4.6],
      [4.0, -4.9],
      [7.2, -5.8],
      [8.8, -6.5],
      [11.2, -6.5],
      [14.0, -6.6],
      [17.2, -7.0],
      [20.6, -7.9],
      [21.0, -10.1],
      [21.0, -11.5],
      [22.4, -13.5],
      [25.0, -13.6],
      [27.8, -13.6],
    ],
    plaque: { x: 18.8, y: 1.65, z: -8.84, ry: 0 },
  },
];

const WEST_TRAILS: readonly TrailTemplate[] = [
  {
    points: [
      [-5.2, -5.8],
      [-6.8, -6.9],
      [-8.2, -8.2],
      [-8.45, -10.3],
      [-8.45, -12.6],
      [-6.5, -13.6],
      [-3.5, -13.6],
      [0.2, -13.6],
      [3.5, -13.6],
    ],
    plaque: { x: -4.7, y: 1.65, z: -15.04, ry: 0 },
  },
  {
    points: [
      [-6.4, -7.2],
      [-8.45, -8.5],
      [-8.45, -10.8],
      [-8.45, -13.1],
      [-5.5, -13.6],
      [-2.5, -13.6],
      [0.8, -13.6],
      [4.0, -13.6],
      [7.2, -13.6],
    ],
    plaque: { x: 5.1, y: 1.65, z: -15.04, ry: 0 },
  },
];

const ANOMALY_QUOTES: Record<WingZone, readonly QuoteEntry[]> = {
  office: [
    {
      title: 'JEJAK FOSFOR KANTOR',
      line: 'SESUATU BERJALAN BOLAK-BALIK DI AREA KANTOR UTAMA...',
    },
    {
      title: 'SIDIK JARI TAK DIKENAL',
      line: 'ADA YANG MENGGESER PROPERTI KANTOR SAAT LAMPU KEDIP.',
    },
    {
      title: 'REKAM JEJAK LEMBUR',
      line: 'JANGAN PERCAYA MEJA YANG TERLIHAT RAPI DI RUANG UTAMA.',
    },
  ],
  east: [
    {
      title: 'RESIDU TINTA ARSIP',
      line: 'JEJAK SEPATU BASAH MENGARAH KE SAYAP TIMUR & SERVER...',
    },
    {
      title: 'LOG AKSES TERLARANG',
      line: 'PINTU SAYAP TIMUR TERBUKA SENDIRI PUKUL 02:47 WIB.',
    },
    {
      title: 'SENSOR UV KORIDOR',
      line: 'TERDETEKSI SERETAN KAKI MENUJU RUANG ARSIP TIMUR.',
    },
  ],
  north: [
    {
      title: 'CATATAN TINTA FOSFOR',
      line: 'JEJAK SEPATU BASAH MENGARAH KE SAYAP UTARA...',
    },
    {
      title: 'JEJAK TANPA ABSEN',
      line: 'ADA YANG MASUK DIVISI UTARA TANPA ABSEN FINGERPRINT.',
    },
    {
      title: 'PERINGATAN K3 MALAM',
      line: 'SUARA NAPAS DINGIN BERASAL DARI LORONG DIVISI UTARA.',
    },
  ],
  west: [
    {
      title: 'RESIDU LORONG BARAT',
      line: 'JEJAK BASAH MELINTASI PENGHUBUNG BARAT MENUJU MUSHOLA & KLINIK...',
    },
    {
      title: 'LAPORAN SHIFT BARAT',
      line: 'LAMPU REKAMAN STUDIO DAN GUDANG ATK KEDIP BERURUTAN.',
    },
    {
      title: 'TINTA PIPA BARAT',
      line: 'CEK KORIDOR SAYAP BARAT — ADA YANG KELUAR TANPA BUKA AKSES.',
    },
  ],
};

const NORMAL_PRANK_QUOTES: readonly QuoteEntry[] = [
  {
    title: 'MEMO RAHASIA HRD',
    line: 'YANG NYOROT SENTER INI FIX BESOK LEMBUR — HRD',
  },
  {
    title: 'CATATAN OB MALAM',
    line: 'BEKAS PEL LANTAI BARU KERING, JANGAN DIINJAK LARI-LARI!',
  },
  {
    title: 'PESAN ANAK IT',
    line: 'JEJAK SEPATU MAS DIKA CARI GORENGAN JAM 01:00 PAGI.',
  },
  {
    title: 'STIKER AUDIT K3',
    line: 'KALAU LANTAI AMAN, TETAP CEK DUA KALI SEBELUM TURUN LIFT.',
  },
  {
    title: 'NOTA PANTRY KOPERASI',
    line: 'KASBON KOPI GULA AREN BULAN LALU BELUM LUNAS — KOPERASI',
  },
  {
    title: 'SIDIK TAPAK MPUS',
    line: 'JEJAK KAKI INI CUMA PATROLI MALAM STAFF KEAMANAN OREN.',
  },
  {
    title: 'TINTA TAK KASAT MATA',
    line: 'SELAMAT! KAMU BARU MEMBUANG BATERAI UV BUAT MEME HRD.',
  },
  {
    title: 'REKAP ABSENSI MALAM',
    line: 'ANGIN AC SENTRAL MEMANG DINGIN, BUKAN BERARTI ADA HANTU.',
  },
];

function selectTrailTemplate(
  wing: WingZone,
  roomId: RoomId,
  rng: () => number
): TrailTemplate {
  if (wing === 'office') {
    return pickFrom(OFFICE_TRAILS, rng);
  }
  if (wing === 'east') {
    return pickFrom(EAST_TRAILS, rng);
  }
  if (wing === 'west') {
    if (roomId === 'studio' || roomId === 'storage') {
      return rng() < 0.78 ? WEST_TRAILS[1] : WEST_TRAILS[0];
    }
    return pickFrom(WEST_TRAILS, rng);
  }
  if (roomId === 'hrd' || roomId === 'director') {
    return rng() < 0.78 ? NORTH_TRAILS[0] : NORTH_TRAILS[1];
  }
  if (
    roomId === 'creative' ||
    roomId === 'meeting' ||
    roomId === 'pantry' ||
    roomId === 'lounge'
  ) {
    return rng() < 0.78 ? NORTH_TRAILS[1] : NORTH_TRAILS[0];
  }
  return pickFrom(NORTH_TRAILS, rng);
}

/**
 * Generates a deterministic UV forensics trail and glowing wall message for the
 * current floor, pointing subtly toward the anomaly wing or playful HRD pranks.
 */
export function createUvCluePlan(params: {
  floor: number;
  seed: number;
  hasAnomaly: boolean;
  focusPoint?: { x: number; y: number; z: number } | null;
}): UvCluePlan {
  const floor = Number.isFinite(params.floor) ? Math.floor(params.floor) : 0;
  const seed = Number.isFinite(params.seed) ? (params.seed | 0) : 0;
  const rng = createSeededPrng(seed, floor);

  let roomId: RoomId = 'office';
  let wing: WingZone = 'office';

  if (
    params.hasAnomaly &&
    params.focusPoint &&
    Number.isFinite(params.focusPoint.x) &&
    Number.isFinite(params.focusPoint.z)
  ) {
    roomId = getRoomAt(params.focusPoint.x, params.focusPoint.z);
    wing = roomIdToWing(roomId);
  } else if (!params.hasAnomaly) {
    const decoyRoll = rng();
    if (decoyRoll < 0.34) {
      roomId = 'office';
      wing = 'office';
    } else if (decoyRoll < 0.56) {
      roomId = 'east_hall';
      wing = 'east';
    } else if (decoyRoll < 0.78) {
      roomId = 'north_hall';
      wing = 'north';
    } else {
      roomId = 'west_hall';
      wing = 'west';
    }
  }

  const roomLabel = ROOM_NAME_BY_ID[roomId] ?? 'Kantor Utama';
  const template = selectTrailTemplate(wing, roomId, rng);
  const quote = params.hasAnomaly
    ? pickFrom(ANOMALY_QUOTES[wing], rng)
    : pickFrom(NORMAL_PRANK_QUOTES, rng);

  return {
    floor,
    seed,
    hasAnomaly: params.hasAnomaly,
    wing,
    roomLabel,
    trailPoints: template.points.map(([x, z]) => [x, z]),
    plaque: {
      x: template.plaque.x,
      y: template.plaque.y,
      z: template.plaque.z,
      ry: template.plaque.ry,
      title: quote.title,
      line: quote.line,
    },
  };
}
