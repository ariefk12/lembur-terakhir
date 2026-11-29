export interface PlatformPoint { x: number; z: number }
/** This wing stays at street height and does not overlap the hotel ramps. */
export const PLATFORM_AREAS = {
  alley: { minX: 29, maxX: 32.25, minZ: -2, maxZ: 11 },
  north: { minX: 29, maxX: 42.5, minZ: -2, maxZ: 2.2 },
  post: { minX: 32, maxX: 38, minZ: 2, maxZ: 9.2 },
  porch: { minX: 33.5, maxX: 36.5, minZ: 9, maxZ: 11 },
  lane: { minX: 38, maxX: 42.5, minZ: 2, maxZ: 10.2 },
  yard: { minX: 42.3, maxX: 48, minZ: 2, maxZ: 10.2 },
};
export const PLATFORM_POINTS = {
  briefing: { x: 33.4, z: 7.9 },
  demo: { x: 37.2, z: 7.9 },
  tray: { x: 37.2, z: 6.4 },
  weight: { x: 36.6, z: 3.8 },
  seal: { x: 37.2, z: 3.3 },
  report: { x: 34, z: 0.1 },
  plate: { x: 40.5, z: 6.4 },
  gate: { x: 40.25, z: 3.4 },
  recovery: { x: 35, z: 7.6, yaw: -Math.PI / 2 },
};
export const PLATFORM_HUMAN_PATH: readonly PlatformPoint[] = [PLATFORM_POINTS.plate, { x: 40.5, z: 0 }, { x: 34, z: 0 }];
export const PLATFORM_GHOST_PATH: readonly PlatformPoint[] = [PLATFORM_POINTS.plate, { x: 40.5, z: 0 }, { x: 30.5, z: 0 }, { x: 30.5, z: 11 }];
export const PLATFORM_HUMAN_APPROACH: readonly PlatformPoint[] = [{ x: 44.2, z: 7.5 }, { x: 42.5, z: 7.5 }, PLATFORM_POINTS.plate];
export const PLATFORM_MIMIC_APPROACH: readonly PlatformPoint[] = [{ x: 46.1, z: 7.5 }, { x: 42.5, z: 7.5 }, PLATFORM_POINTS.plate];
export const PLATFORM_GATE_DISTANCE = 3;
export const pathLength = (path: readonly PlatformPoint[]): number => path.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - path[i].x, p.z - path[i].z), 0);
export const PLATFORM_HUMAN_END = pathLength(PLATFORM_HUMAN_PATH);
export const PLATFORM_GHOST_END = pathLength(PLATFORM_GHOST_PATH);
export function pointAt(path: readonly PlatformPoint[], distance: number): PlatformPoint {
  let remaining = Math.max(0, distance);
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], length = Math.hypot(b.x - a.x, b.z - a.z);
    if (remaining <= length && length > 0) return { x: a.x + (b.x - a.x) * remaining / length, z: a.z + (b.z - a.z) * remaining / length };
    remaining -= length;
  }
  return { ...path[path.length - 1] };
}
export function platformInside(p: PlatformPoint, key: keyof typeof PLATFORM_AREAS): boolean {
  const a = PLATFORM_AREAS[key];
  return p.x >= a.minX && p.x <= a.maxX && p.z >= a.minZ && p.z <= a.maxZ;
}
export function platformHeight(p: PlatformPoint): number | null {
  return Object.keys(PLATFORM_AREAS).some(key => platformInside(p, key as keyof typeof PLATFORM_AREAS)) ? 0 : null;
}
export function platformLocation(p: PlatformPoint): string | null {
  if (platformInside(p, 'post')) return 'Pos Pemeriksaan Peron';
  if (platformInside(p, 'lane')) return 'Papan Pijak · Pemeriksaan';
  if (platformInside(p, 'yard')) return 'Antrean Peron';
  if (platformInside(p, 'north')) return 'Penyeberangan · Bangku Aman';
  if (platformInside(p, 'alley') && p.z < 9) return 'Gang Samping Pos';
  return null;
}
/** Closest point along the ghost's unobstructed passage. The post walls remain safe. */
export function platformRailProjection(p: PlatformPoint): { distance: number; gap: number } {
  let best = Infinity, distance = 0, accumulated = 0;
  for (let i = 1; i < PLATFORM_GHOST_PATH.length; i++) {
    const a = PLATFORM_GHOST_PATH[i - 1], b = PLATFORM_GHOST_PATH[i], dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz);
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (length * length)));
    const gap = Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t);
    if (gap < best) { best = gap; distance = accumulated + t * length; }
    accumulated += length;
  }
  return { distance, gap: best };
}
