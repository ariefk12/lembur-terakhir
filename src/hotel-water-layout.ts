export interface WaterPoint { x: number; z: number }
export interface WaterRect { minX: number; maxX: number; minZ: number; maxZ: number }
export const WATER_AREAS = {
  yard: { minX: 76, maxX: 106, minZ: -3, maxZ: 10 },
  westReturn: { minX: 50, maxX: 54, minZ: 10, maxZ: 11.9 },
  returnLane: { minX: 54, maxX: 106, minZ: 10, maxZ: 13 },
};
export const WATER_RECTS = {
  a: { minX: 88, maxX: 98, minZ: 2, maxZ: 4 },
  b: { minX: 88, maxX: 98, minZ: 6, maxZ: 9 },
  pool: { minX: 82, maxX: 88, minZ: 6, maxZ: 9 },
  northLink: { minX: 98, maxX: 100, minZ: 2, maxZ: 4.5 },
  source: { minX: 98, maxX: 100, minZ: 4.5, maxZ: 5.5 },
  southLink: { minX: 98, maxX: 100, minZ: 5.5, maxZ: 9 },
};
export const WATER_POINTS = {
  entry: { x: 74.3, z: 5.8, yaw: -Math.PI / 2 },
  briefing: { x: 78.7, z: 4.8 }, demo: { x: 89, z: 1.2 }, demoAim: { x: 89, z: 2.12 },
  divert: { x: 85, z: 0 }, screen: { x: 92, z: 5 }, latch: { x: 81.5, z: 6.2 },
  bell: { x: 79, z: 7.5 }, letter: { x: 79.5, z: 7.5 }, gate: { x: 79.5, z: 9.4 }, report: { x: 79, z: 8.3 },
  source: { x: 99, z: 5 }, recovery: { x: 89, z: .8, yaw: Math.PI },
};
export const WATER_COURIER_END = 22.5;
export const WATER_CONNECTED_LEVEL = .58;
export function waterCourierPoint(distance: number): WaterPoint {
  return { x: 102 - Math.max(0, Math.min(WATER_COURIER_END, distance)), z: 7.5 };
}
export function waterInside(p: WaterPoint, r: WaterRect): boolean {
  return p.x >= r.minX && p.x <= r.maxX && p.z >= r.minZ && p.z <= r.maxZ;
}
export function waterHeight(p: WaterPoint): number | null {
  return Object.values(WATER_AREAS).some(area => waterInside(p, area)) ? 0 : null;
}
export function waterLocation(p: WaterPoint): string | null {
  if (waterInside(p, WATER_AREAS.returnLane) || waterInside(p, WATER_AREAS.westReturn)) return 'Gang Gerbang Penerimaan';
  if (!waterInside(p, WATER_AREAS.yard)) return null;
  if (p.x <= 82 && p.z >= 6) return 'Pos Penerimaan Pagi';
  if (waterInside(p, WATER_RECTS.pool)) return 'Jembatan Apung · Kolam Servis';
  if (p.x >= 100) return 'Pelataran Kurir';
  if (p.z <= 1.6 && p.x >= 82 && p.x <= 87) return 'Rumah Pompa';
  if (waterInside(p, WATER_RECTS.a)) return 'Parit A · Limpasan Utara';
  if (waterInside(p, WATER_RECTS.b)) return 'Parit B · Jalur Kurir';
  return 'Titian Inspeksi · Halaman Drainase';
}
