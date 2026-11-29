export type ServiceFloor = 1 | 2 | 4;
export type ServicePoint = { x: number; z: number };
export const SERVICE_HEIGHT = { 1: 0, 2: 3.3, 4: 7.5 };
export const SERVICE_AREAS = {
  lift: { minX: 17.4, maxX: 20.6, minZ: 13.9, maxZ: 18.1 },
  laundry: { minX: 12, maxX: 24, minZ: 18, maxZ: 29 },
  machine: { minX: 4, maxX: 12, minZ: 21, maxZ: 29 },
  laundryRamp: { minX: 5, maxX: 8, minZ: 13.9, maxZ: 21.1 },
  roofWalk: { minX: 20.5, maxX: 30, minZ: 14.3, maxZ: 17.7 },
  roof: { minX: 25, maxX: 36, minZ: 14.3, maxZ: 28 },
  roofLanding: { minX: 35.5, maxX: 39, minZ: 24.9, maxZ: 28 },
  roofRamp: { minX: 36, maxX: 39, minZ: 11, maxZ: 25.1 },
  peron: { minX: 30, maxX: 39, minZ: 10, maxZ: 13 },
};
export const SERVICE_POINTS = {
  lift: { x: 19, z: 16 },
  hall1: { x: 19, z: 13 },
  hall2: { x: 19, z: 19 },
  hall4: { x: 21.7, z: 16 },
  witness: { x: 21.8, z: 20.7 },
  demo: { x: 19.5, z: 24.2 },
  release: { x: 13, z: 24.7 },
  machine: { x: 7.7, z: 25.5 },
  laundryLatch: { x: 6.5, z: 21.8 },
  roofNote: { x: 29, z: 23 },
  roofLatch: { x: 36.4, z: 26.5 },
};
export function insideService(point: ServicePoint, area: keyof typeof SERVICE_AREAS): boolean {
  const { minX, maxX, minZ, maxZ } = SERVICE_AREAS[area];
  return point.x >= minX && point.x <= maxX && point.z >= minZ && point.z <= maxZ;
}
export function serviceLocation(point: ServicePoint): string | null {
  if (insideService(point, 'lift') && point.z >= 14) return 'Lift Servis';
  if (insideService(point, 'machine')) return 'Ruang Mesin · Lantai 2';
  if (insideService(point, 'laundry')) return 'Laundry · Lantai 2';
  if (insideService(point, 'laundryRamp') && point.z > 14) return 'Tangga Belakang Laundry';
  if (insideService(point, 'roofRamp') && point.z > 13 && point.z < 25) return 'Tangga Kebakaran · Peron';
  if (insideService(point, 'roofWalk') || insideService(point, 'roof') || insideService(point, 'roofLanding'))
    return 'Teras Atap';
  return null;
}
export function serviceHeight(point: ServicePoint, liftHeight: number): number | null {
  if (insideService(point, 'lift') && point.z >= 14 && point.z <= 18 && point.x <= 20.5) return liftHeight;
  if (insideService(point, 'laundry') || insideService(point, 'machine')) return SERVICE_HEIGHT[2];
  if (insideService(point, 'laundryRamp')) return Math.min(1, Math.max(0, (point.z - 14) / 7)) * SERVICE_HEIGHT[2];
  if (insideService(point, 'roofRamp')) return Math.min(1, Math.max(0, (point.z - 12) / 13)) * SERVICE_HEIGHT[4];
  if (insideService(point, 'roofWalk') || insideService(point, 'roof') || insideService(point, 'roofLanding'))
    return SERVICE_HEIGHT[4];
  return null;
}
export const MIRROR_RAIL = [19.5, 16.9, 14.3] as const;
export const MIRROR_Z = 26.6;
export const mirrorYaw = (rotation: number) => Math.PI - (rotation * Math.PI) / 12;
export function guardianPoint(progress: number): ServicePoint {
  return { x: 21.1 - progress * 4.4, z: 21.6 + progress * 3.2 };
}
