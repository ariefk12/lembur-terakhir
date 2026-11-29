export interface EchoPoint { x: number; z: number; yaw?: number }
export interface EchoBounds { minX: number; maxX: number; minZ: number; maxZ: number }
export const ECHO_AREAS = {
  hall: { minX: 29, maxX: 35.2, minZ: -8.1, maxZ: -1.8 },
  booth: { minX: 29, maxX: 35, minZ: -17.1, maxZ: -8 },
  playback: { minX: 29, maxX: 35.2, minZ: -20.8, maxZ: -16.9 },
  archive: { minX: 35, maxX: 48.2, minZ: -20.8, maxZ: -4 },
  east: { minX: 48, maxX: 52, minZ: -20.8, maxZ: -1.8 },
  crossing: { minX: 29, maxX: 52, minZ: -4.1, maxZ: -1.8 },
};
export const ECHO_POINTS = {
  briefing: { x: 32, z: -4.8 },
  recorder: { x: 31.7, z: -8.8 },
  demo: { x: 34.2, z: -11 },
  console: { x: 32, z: -18.3 },
  rackA: { x: 36.4, z: -12 },
  rackB: { x: 45.5, z: -13.1 },
  archive: { x: 38, z: -18.3 },
  shortcut: { x: 49.8, z: -4 },
  broadcast: { x: 39, z: 0.25 },
  report: { x: 32, z: -18.3 },
  knock: { x: 35.1, z: -6.8 },
  recordStart: { x: 38, z: -6 },
  recovery: { x: 31.7, z: -8.8, yaw: -Math.PI / 2 },
};
export const ECHO_RECORD_BOUNDS: EchoBounds = { minX: 35.55, maxX: 47.65, minZ: -14.05, maxZ: -4.45 };
export const ECHO_RACKS = {
  a: { z: -10, fromX: 44, toX: 39, width: 6, depth: 1.2 },
  b: { z: -15, fromX: 39, toX: 44, width: 6, depth: 1.2 },
};
export const ECHO_DEMO_PATH: readonly EchoPoint[] = [{ x: 38, z: -8 }, { x: 38, z: -13 }];
export function echoInside(p: EchoPoint, key: keyof typeof ECHO_AREAS): boolean { return insideBounds(p, ECHO_AREAS[key]); }
export function insideBounds(p: EchoPoint, bounds: EchoBounds, radius = 0): boolean {
  return Number.isFinite(p.x) && Number.isFinite(p.z) && p.x - radius >= bounds.minX && p.x + radius <= bounds.maxX && p.z - radius >= bounds.minZ && p.z + radius <= bounds.maxZ;
}
export function echoHeight(p: EchoPoint): number | null { return Object.values(ECHO_AREAS).some(b => insideBounds(p, b)) ? 0 : null; }
export function echoLocation(p: EchoPoint): string | null {
  if (echoInside(p, 'playback')) return 'Bilik Pemutaran · Ruang Gema';
  if (echoInside(p, 'booth')) return 'Kaca Pengamatan · Ruang Gema';
  if (echoInside(p, 'hall')) return 'Ruang Rekaman · Ruang Gema';
  if (echoInside(p, 'archive')) return p.z < -15.7 && p.x < 42 ? 'Lemari Arsip Asli · Ruang Gema' : 'Lorong Rak · Ruang Gema';
  if (echoInside(p, 'east')) return 'Jalur Pintas · Ruang Gema';
  if (echoInside(p, 'crossing')) return 'Pintu Peron · Ruang Gema';
  return null;
}
export function echoRackBounds(progress: number, key: 'a' | 'b'): EchoBounds {
  const r = ECHO_RACKS[key], x = r.fromX + (r.toX - r.fromX) * progress;
  return { minX: x - r.width / 2, maxX: x + r.width / 2, minZ: r.z - r.depth / 2, maxZ: r.z + r.depth / 2 };
}
export function touchesBounds(p: EchoPoint, b: EchoBounds, radius = 0): boolean {
  return p.x + radius > b.minX && p.x - radius < b.maxX && p.z + radius > b.minZ && p.z - radius < b.maxZ;
}
/** Swept footprint test, including the space between samples rather than just endpoints. */
export function echoSegmentHits(a: EchoPoint, b: EchoPoint, box: EchoBounds, radius = .28): boolean {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / .08));
  for (let i = 0; i <= n; i++) if (touchesBounds({ x: a.x + (b.x - a.x) * i / n, z: a.z + (b.z - a.z) * i / n }, box, radius)) return true;
  return false;
}
