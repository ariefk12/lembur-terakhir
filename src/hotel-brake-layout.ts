export interface BrakePoint { x: number; z: number }
export interface BrakeRect { minX: number; maxX: number; minZ: number; maxZ: number }
export type BrakeWheel = 1 | 2 | 3;
export const BRAKE_AREAS = {
  connector: { minX: 82, maxX: 94, minZ: 54.7, maxZ: 60 },
  gallery: { minX: 90, maxX: 100, minZ: 58, maxZ: 79 },
  lane: { minX: 100, maxX: 108, minZ: 58, maxZ: 79 },
  shortcut: { minX: 100, maxX: 103, minZ: 55, maxZ: 60 },
  courtyard: { minX: 90, maxX: 100, minZ: 79, maxZ: 83 },
} satisfies Record<string, BrakeRect>;
export const BRAKE_CART_X = 104;
export const BRAKE_START_Z = 62;
export const BRAKE_END_Z = 77;
export const BRAKE_LINE_Z = 73.2;
export const BRAKE_WHEEL_RADIUS = .32;
export const BRAKE_POINTS = {
  entry: { x: 91.5, z: 57.3, yaw: Math.PI },
  briefing: { x: 93, z: 59 }, demo: { x: 91.5, z: 55.5 }, demoAim: { x: 104, z: 67.4 },
  brakeDown: { x: 99, z: 62 }, brakeUp: { x: 99, z: 63 },
  resetTest: { x: 99, z: 64 }, test: { x: 99, z: 65 },
  chock: { x: 102.3, z: BRAKE_START_Z }, install: { x: 102.3, z: BRAKE_START_Z },
  book: { x: 94, z: 70 }, trace: { x: 96, z: 70 },
  wheel1: { x: 93, z: 73 }, wheel2: { x: 95, z: 73 }, wheel3: { x: 97, z: 73 },
  roll: { x: 95, z: 75 }, print: { x: 95, z: 75 },
  identify1: { x: 95, z: 77 }, identify2: { x: 95, z: 77 }, identify3: { x: 95, z: 77 },
  locker: { x: 97, z: 77 }, card: { x: 102.3, z: BRAKE_START_Z },
  record: { x: 96, z: 78 }, exit: { x: 94.5, z: 78.65 },
  shortcut: { x: 101.5, z: 58.5 }, report: { x: 94.5, z: 81.5 },
  recovery: { x: 97.5, z: 65, yaw: -Math.PI / 2 },
};
export const BRAKE_WHEELS: readonly { id: BrakeWheel; number: string; period: number; missing: number }[] = [
  { id: 1, number: '11', period: 1.2, missing: 1 },
  { id: 2, number: '12', period: 1.6, missing: 2 },
  { id: 3, number: '13', period: 1.6, missing: 3 },
];
export const BRAKE_PASSENGER_END = { x: 107.5, z: 77.8 };
export function brakeInside(p: BrakePoint, r: BrakeRect): boolean {
  return p.x >= r.minX && p.x <= r.maxX && p.z >= r.minZ && p.z <= r.maxZ;
}
export function brakeCartHeight(z: number): number {
  return .45 * (1 - Math.max(0, Math.min(1, (z - BRAKE_START_Z) / (BRAKE_END_Z - BRAKE_START_Z))));
}
export function brakeHeight(p: BrakePoint): number | null {
  if (brakeInside(p, BRAKE_AREAS.lane)) return brakeCartHeight(p.z);
  return Object.values(BRAKE_AREAS).some(r => brakeInside(p, r)) ? 0 : null;
}
export function brakeLocation(p: BrakePoint): string | null {
  if (brakeInside(p, BRAKE_AREAS.courtyard)) return 'Pintu Pagi · Laporan 07.00';
  if (brakeInside(p, BRAKE_AREAS.shortcut)) return 'Pintu Pintas Rumah Troli';
  if (brakeInside(p, BRAKE_AREAS.lane)) return 'Lintasan Penumpang Troli';
  if (brakeInside(p, BRAKE_AREAS.gallery)) return p.z >= 69 ? 'Bengkel Rem · Jejak Roda' : 'Pos Kaca · Rem Lintasan';
  if (brakeInside(p, BRAKE_AREAS.connector)) return 'Rumah Troli · Rem Terakhir';
  return null;
}
