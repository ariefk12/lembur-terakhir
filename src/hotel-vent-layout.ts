export type VentPoint = { x: number; z: number };
export const VENT_DEPTH = -2.7;
export const VENT_AREAS = {
  stair: { minX: 16.5, maxX: 20.1, minZ: 28.9, maxZ: 40.1 },
  fan: { minX: 12, maxX: 24, minZ: 40, maxZ: 48 },
  corridor: { minX: 24, maxX: 42, minZ: 40, maxZ: 48 },
  post: { minX: 42, maxX: 49, minZ: 40, maxZ: 48 },
  escapeThroat: { minX: 30.9, maxX: 34.1, minZ: 47.9, maxZ: 51.6 },
  escapeHall: { minX: 31, maxX: 53, minZ: 49, maxZ: 52.8 },
  escapeRamp: { minX: 49.7, maxX: 53, minZ: 11.9, maxZ: 49.3 },
  peronLink: { minX: 38, maxX: 53, minZ: 10, maxZ: 13 },
};
export const VENT_POINTS = {
  stairs: { x: 18.3, z: 29 },
  cabinet: { x: 14, z: 44.1 },
  demo: { x: 21.6, z: 44 },
  panelA: { x: 22.4, z: 46.6 },
  panelB: { x: 32.4, z: 46.4 },
  scope: { x: 40.9, z: 46.25 },
  release: { x: 40.85, z: 44.15 },
  tech: { x: 46.25, z: 44.25 },
  escape: { x: 32.5, z: 47.6 },
  note: { x: 10.1, z: 8.8 },
};
export function ventInside(p: VentPoint, area: keyof typeof VENT_AREAS): boolean {
  const a = VENT_AREAS[area];
  return p.x >= a.minX && p.x <= a.maxX && p.z >= a.minZ && p.z <= a.maxZ;
}
export function ventHeight(p: VentPoint): number | null {
  if (ventInside(p, 'stair')) return 3.3 - 6 * Math.min(1, Math.max(0, (p.z - 29) / 11));
  if (ventInside(p, 'escapeRamp')) return VENT_DEPTH * Math.min(1, Math.max(0, (p.z - 12) / 37));
  if (ventInside(p, 'peronLink')) return 0;
  return (['fan', 'corridor', 'post', 'escapeThroat', 'escapeHall'] as const).some((a) => ventInside(p, a))
    ? VENT_DEPTH
    : null;
}
export function ventLocation(p: VentPoint): string | null {
  if (ventInside(p, 'stair') && p.z > 29) return 'Tangga Bawah Laundry';
  if (ventInside(p, 'fan')) return 'Ruang Kipas · B1';
  if (ventInside(p, 'corridor')) return 'Lorong Kisi · B1';
  if (ventInside(p, 'post')) return 'Pos Teknisi · B1';
  if (ventInside(p, 'escapeHall') || ventInside(p, 'escapeThroat')) return 'Pintu Evakuasi · B1';
  if (ventInside(p, 'escapeRamp') && p.z > 13) return 'Terowongan Peron';
  return null;
}
// The escort goes back through the secured second grille before taking the marked exit.
export const ESCORT_PATH: VentPoint[] = [
  VENT_POINTS.tech,
  { x: 43.1, z: 44.1 },
  { x: 40, z: 44.15 },
  { x: 32.5, z: 44.15 },
  { x: 32.5, z: 50.6 },
  { x: 51.3, z: 50.6 },
  { x: 51.3, z: 48.8 },
  { x: 51.3, z: 12 },
  { x: 38, z: 12 },
  { x: 30, z: 11.6 },
  { x: 18, z: 11.6 },
  { x: 16, z: 8.8 },
  VENT_POINTS.note,
];
export const pathLength = (p: readonly VentPoint[]) =>
  p.slice(1).reduce((len, v, i) => len + Math.hypot(v.x - p[i].x, v.z - p[i].z), 0);
export const ESCORT_END = pathLength(ESCORT_PATH);
export function pathAt(path: readonly VentPoint[], distance: number): VentPoint {
  let d = Math.max(0, distance);
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i],
      len = Math.hypot(b.x - a.x, b.z - a.z);
    if (d <= len) return { x: a.x + ((b.x - a.x) * d) / len, z: a.z + ((b.z - a.z) * d) / len };
    d -= len;
  }
  return { ...path[path.length - 1] };
}
export function escortLead(p: VentPoint): number | null {
  let best = Infinity,
    along = 0,
    len = 0;
  for (let i = 1; i < ESCORT_PATH.length; i++) {
    const a = ESCORT_PATH[i - 1],
      b = ESCORT_PATH[i],
      dx = b.x - a.x,
      dz = b.z - a.z,
      l = Math.hypot(dx, dz);
    const t = Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (l * l)));
    const d = Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t);
    if (d < best) {
      best = d;
      along = len + t * l;
    }
    len += l;
  }
  return best < 3.4 ? along : null;
}
export function airflowPoint(t: number, first: boolean, second: boolean): VentPoint {
  const a = first ? 41.25 : 44.3,
    b = second ? 41.25 : 44.3;
  const diagonal = Math.hypot(4, b - a);
  let distance = Math.max(0, Math.min(1, t)) * (4.9 + diagonal + 7.3);
  if (distance <= 4.9) return { x: 24.6 + distance, z: a };
  distance -= 4.9;
  if (distance <= diagonal) return { x: 29.5 + (4 * distance) / diagonal, z: a + ((b - a) * distance) / diagonal };
  return { x: 33.5 + distance - diagonal, z: b };
}
