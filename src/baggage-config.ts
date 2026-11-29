export interface BaggagePoint { x: number; z: number }
export type BaggageBagId = 'circle' | 'triangle' | 'blank';
export type BagId = BaggageBagId;
export type BaggageRoute = 'A' | 'B';
export type BaggageBeltPath = 'common' | 'A' | 'B' | 'returnA' | 'returnB' | 'demo';

export const BAGGAGE_BOUNDS = { minX: -9.2, maxX: 31, minZ: -15, maxZ: 9.2 };
export const BAGGAGE_FOOTPRINTS = [
  { minX: -9.2, maxX: 9.2, minZ: -15, maxZ: 9.2 },
  { minX: 9.2, maxX: 17, minZ: 2, maxZ: 9.2 },
  { minX: 17, maxX: 31, minZ: -15, maxZ: 9.2 },
  { minX: 9.2, maxX: 17, minZ: -15, maxZ: -9.2 },
];
export const BAGGAGE_SPAWN = { x: 2, z: 7, yaw: -Math.PI / 2 };
export const BAGGAGE_RECOVERY = { ...BAGGAGE_SPAWN };
export const BAGGAGE_GHOST_SPAWN = { x: 24, z: -8.3 };
export const BAGGAGE_POINTS = {
  manifest: { x: 11, z: 7 },
  scale: { x: 13, z: 5 },
  belt: { x: 20, z: 5 },
  switches: { x: 18.7, z: 3.5 },
  demo: { x: 18.3, z: -3 },
  gate: { x: 18.3, z: -5 },
  staffLatch: { x: 13, z: -11 },
  returnPortal: { x: 4, z: -11 },
  rini: { x: 5, z: 5 },
  clerk: { x: 12, z: 3 },
  clerkRack: { x: 15, z: 3 },
  receipt: { x: 11, z: 3 },
} as const;
export const BAGGAGE_RACKS = {
  A: { x: 20, z: -8 },
  B: { x: 28, z: -8 },
  intake: { ...BAGGAGE_POINTS.belt },
} as const;
export const BAGGAGE_BAGS = {
  circle: { title: 'Koper Bundar', stamp: '○ 01', owner: 'Pak Joko', declaredWeight: 5, weight: 5, destination: 'A' as const, color: 0x8e7655, start: { x: 21, z: 8.3 } },
  triangle: { title: 'Koper Segitiga', stamp: '△ 02', owner: 'Bu Sari', declaredWeight: 8, weight: 8, destination: 'B' as const, color: 0x577d78, start: { x: 28, z: 8.3 } },
  blank: { title: 'Koper Berlabel Kosong', stamp: '□ 03', owner: 'Rini', declaredWeight: 7, weight: 9, destination: 'B' as const, color: 0x6e647f, start: { ...BAGGAGE_RACKS.B } },
} as const;
export const BAGGAGE_PATHS: Record<BaggageBeltPath, readonly BaggagePoint[]> = {
  common: [{ x: 20, z: 5 }, { x: 24, z: 1 }],
  A: [{ x: 24, z: 1 }, { x: 20, z: -3 }, { x: 20, z: -8 }],
  B: [{ x: 24, z: 1 }, { x: 28, z: -3 }, { x: 28, z: -8 }],
  returnA: [{ x: 20, z: -8 }, { x: 30, z: -11.5 }, { x: 30, z: -1 }, { x: 30, z: 7 }, { x: 20, z: 7 }, { x: 20, z: 5 }],
  returnB: [{ x: 28, z: -8 }, { x: 30, z: -9.2 }, { x: 30, z: -1 }, { x: 30, z: 7 }, { x: 20, z: 7 }, { x: 20, z: 5 }],
  demo: [{ x: 28, z: -8 }, { x: 24, z: -7 }, { x: 20, z: -8 }],
};
export const BAGGAGE_RINI_PATH: readonly BaggagePoint[] = [{ x: 5, z: 5 }, { x: 5, z: 8 }];

export function baggagePathLength(points: readonly BaggagePoint[]): number {
  return points.slice(1).reduce((length, point, index) => length + Math.hypot(point.x - points[index].x, point.z - points[index].z), 0);
}
export function baggagePathPoint(points: readonly BaggagePoint[], distance: number): BaggagePoint {
  let remaining = Math.max(0, distance);
  for (let index = 1; index < points.length; index++) {
    const start = points[index - 1], end = points[index];
    const length = Math.hypot(end.x - start.x, end.z - start.z);
    if (remaining <= length && length > 0) {
      return { x: start.x + (end.x - start.x) * remaining / length, z: start.z + (end.z - start.z) * remaining / length };
    }
    remaining -= length;
  }
  return { ...points[points.length - 1] };
}
export function baggageWalkable(point: BaggagePoint, radius = 0): boolean {
  return [-radius, radius].every(dx => [-radius, radius].every(dz =>
    BAGGAGE_FOOTPRINTS.some(bounds => point.x + dx >= bounds.minX && point.x + dx <= bounds.maxX
      && point.z + dz >= bounds.minZ && point.z + dz <= bounds.maxZ)));
}
export function isBaggageWalkable(x: number, z: number, radius = 0): boolean {
  return baggageWalkable({ x, z }, radius);
}
