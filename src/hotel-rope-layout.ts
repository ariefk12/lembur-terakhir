export interface RopePoint { x: number; z: number }
export interface RopeRect { minX: number; maxX: number; minZ: number; maxZ: number }
export const ROPE_AREAS = {
  entrance: { minX: 77, maxX: 82, minZ: 34.5, maxZ: 39 },
  lobby: { minX: 76, maxX: 82, minZ: 35, maxZ: 54 },
  hall: { minX: 82, maxX: 106, minZ: 38, maxZ: 56 },
  shortcut: { minX: 86, maxX: 89, minZ: 32, maxZ: 39 },
  courtyard: { minX: 76, maxX: 82, minZ: 54, maxZ: 58 },
} satisfies Record<string, RopeRect>;

export const ROPE_ANCHOR_Y = 3.5;
export const ROPE_WAIST_Y = 1.1;
export const ROPE_RAIL_Z = 43;
export const ROPE_ANCHOR_LEFT = 90;
export const ROPE_ANCHOR_RIGHT = 100;
export const ROPE_SHORT = 3.5;
export const ROPE_LONG = 8;
export const ROPE_BAR_X = [92, 94, 96] as const;
export const ROPE_BAR_YAW = [-Math.PI / 2, 0, Math.PI / 2] as const;
export const ROPE_CRATE_START = { x: 94, z: 49 };
export const ROPE_CRATE_END = { x: 94, z: 54 };
export const ROPE_DEPARTURE_END = { x: 105.6, z: 53.5 };

export const ROPE_POINTS = {
  entry: { x: 79.5, z: 36.2, yaw: Math.PI },
  briefing: { x: 79.5, z: 37.5 },
  demo: { x: 78, z: 39 },
  demoAim: { x: 88, z: 45 },
  anchorLeft: { x: 80.6, z: 40 }, anchorRight: { x: 80.6, z: 40.5 },
  short: { x: 80.6, z: 41.4 }, long: { x: 80.6, z: 41.9 },
  barLeft: { x: 92, z: 47.3 }, barRight: { x: 92.5, z: 47.3 },
  rotateLeft: { x: 93, z: 47.3 }, rotateRight: { x: 93.5, z: 47.3 },
  hook1: { x: 93.2, z: 49 }, hook2: { x: 94.8, z: 49 },
  haul: { x: 94, z: 47.3 },
  openCrate: { x: 94, z: 53.4 }, original: { x: 94, z: 53.4 },
  placeOriginal: { x: 80.3, z: 50 }, placeReceipt: { x: 80.3, z: 50.6 },
  stamp: { x: 80.3, z: 51.2 }, copy: { x: 80.3, z: 52 },
  exit: { x: 79.5, z: 53.82 }, shortcut: { x: 87.5, z: 35.2 },
  report: { x: 79.5, z: 56.4 },
  recovery: { x: 79, z: 39, yaw: -Math.PI / 2 },
};

export function ropeHorizontalReach(length: number): number {
  return Math.sqrt(Math.max(0, length * length - (ROPE_ANCHOR_Y - ROPE_WAIST_Y) ** 2));
}
export function ropeCratePoint(travel: number): RopePoint {
  return { x: ROPE_CRATE_START.x, z: ROPE_CRATE_START.z + Math.max(0, Math.min(1, travel)) * 5 };
}
export function ropeHookPoints(value: { bar: { slide: number; yaw: number }; crate: { travel: number } }): [RopePoint, RopePoint] {
  const angle = ROPE_BAR_YAW[value.bar.yaw], x = ROPE_BAR_X[value.bar.slide], z = ropeCratePoint(value.crate.travel).z;
  return [-.8, .8].map(offset => ({ x: x + Math.cos(angle) * offset, z: z + Math.sin(angle) * offset })) as [RopePoint, RopePoint];
}
export function ropeInside(p: RopePoint, r: RopeRect): boolean {
  return p.x >= r.minX && p.x <= r.maxX && p.z >= r.minZ && p.z <= r.maxZ;
}
export function ropeHeight(p: RopePoint): number | null {
  return Object.values(ROPE_AREAS).some(r => ropeInside(p, r)) ? 0 : null;
}
export function ropeLocation(p: RopePoint): string | null {
  if (ropeInside(p, ROPE_AREAS.courtyard)) return 'Gerbang Porter · 06.45';
  if (ropeInside(p, ROPE_AREAS.shortcut)) return 'Pintu Pintas Balai Muat';
  if (ropeInside(p, ROPE_AREAS.lobby)) return p.z > 48 ? 'Baki Serah Terima Porter' : 'Pos Pengerek Aman';
  if (ropeInside(p, ROPE_AREAS.hall)) return p.z > 47 ? 'Meja Peti Dua Kait' : 'Aula Penunggu Katrol';
  if (ropeInside(p, ROPE_AREAS.entrance)) return 'Balai Muat Pagi';
  return null;
}
