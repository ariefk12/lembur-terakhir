export interface ShutterPoint { x: number; z: number; yaw?: number; crouching?: boolean; eyeHeight?: number }
/** Ground-level service wing. The north connector bypasses the peron inspection lane. */
export const SHUTTER_AREAS = {
  connector: { minX: 42.3, maxX: 50, minZ: -2, maxZ: 2.2 },
  workshop: { minX: 48, maxX: 58, minZ: -2, maxZ: 7.5 },
  hall: { minX: 58, maxX: 67, minZ: -2, maxZ: 7.5 },
  courtyard: { minX: 67, maxX: 76, minZ: -2, maxZ: 10 },
  return: { minX: 48, maxX: 67, minZ: 7.5, maxZ: 10 },
};
export const SHUTTER_POINTS = {
  briefing: { x: 50.8, z: .2 }, demo: { x: 56, z: 4 }, jack: { x: 56.5, z: 5.8 },
  clamp: { x: 57.4, z: 5.7 }, recall: { x: 55, z: 5.8 },
  impression: { x: 64.2, z: -.95 }, bench: { x: 54, z: 1.5 },
  roller: { x: 58, z: 4 }, lock: { x: 66.5, z: 4 },
  shortcut: { x: 65, z: 7.3 }, report: { x: 73, z: 4 },
  recovery: { x: 53, z: 5.5, yaw: -Math.PI / 2 },
};
export const SHUTTER_LOW_HEIGHT = 1.28;
export const SHUTTER_FULL_HEIGHT = 2.8;
export const SHUTTER_GHOST_HEIGHT = 2.5;
export const SHUTTER_GHOST_PATH = [{ x: 63, z: 4 }, { x: 55, z: 4 }] as const;
export const SHUTTER_GHOST_END = 8;
/** A tall body stops before its leading edge reaches the low shutter. */
export const SHUTTER_GHOST_STOP = 4.4;
export const SHUTTER_GHOST_CROSSING = 5;
export function shutterInside(p: ShutterPoint, key: keyof typeof SHUTTER_AREAS): boolean {
  const a = SHUTTER_AREAS[key];
  return p.x >= a.minX && p.x <= a.maxX && p.z >= a.minZ && p.z <= a.maxZ;
}
export function shutterHeight(p: ShutterPoint): number | null {
  return Object.keys(SHUTTER_AREAS).some(key => shutterInside(p, key as keyof typeof SHUTTER_AREAS)) ? 0 : null;
}
export function shutterLocation(p: ShutterPoint): string | null {
  if (shutterInside(p, 'courtyard')) return 'Halaman Bongkar · Menuju Pagi';
  if (shutterInside(p, 'return')) return 'Jalur Balik Servis';
  if (shutterInside(p, 'hall')) return 'Ambang Pintu Rol';
  if (shutterInside(p, 'workshop')) return 'Bengkel Perkakas';
  if (shutterInside(p, 'connector')) return 'Jalur Servis Timur';
  return null;
}
export function shutterAtThreshold(p: ShutterPoint): boolean {
  return Math.abs(p.x - SHUTTER_POINTS.roller.x) < .65 && Math.abs(p.z - SHUTTER_POINTS.roller.z) < 2.05;
}
export function shutterOnGhostRoute(p: ShutterPoint): boolean {
  return p.x >= 54.4 && p.x <= 64 && Math.abs(p.z - 4) < 1.05;
}
