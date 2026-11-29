export interface MailPoint { x: number; z: number }
export interface MailRect { minX: number; maxX: number; minZ: number; maxZ: number }
export type MailDestination = 1 | 2 | 3;

export const MAIL_AREAS = {
  entrance: { minX: 77, maxX: 82, minZ: 12, maxZ: 18 },
  lobby: { minX: 76, maxX: 82, minZ: 16, maxZ: 31 },
  hall: { minX: 82, maxX: 105, minZ: 18, maxZ: 24 },
  bay1: { minX: 84, maxX: 88, minZ: 24, maxZ: 30 },
  bay2: { minX: 92, maxX: 96, minZ: 24, maxZ: 30 },
  bay3: { minX: 100, maxX: 104, minZ: 24, maxZ: 30 },
  rear: { minX: 82, maxX: 105, minZ: 29, maxZ: 32 },
  shortcut: { minX: 70, maxX: 77, minZ: 15, maxZ: 18 },
  shortcutLane: { minX: 70, maxX: 73, minZ: 12, maxZ: 18 },
  courtyard: { minX: 76, maxX: 82, minZ: 31, maxZ: 35 },
} satisfies Record<string, MailRect>;

export const MAIL_LOKETS: Record<MailDestination, MailPoint & { number: string }> = {
  1: { x: 86, z: 26, number: '11' },
  2: { x: 94, z: 26, number: '12' },
  3: { x: 102, z: 26, number: '13' },
};

export const MAIL_POINTS = {
  entry: { x: 79.5, z: 15, yaw: Math.PI },
  briefing: { x: 79.5, z: 16.6 },
  demo: { x: 77.8, z: 18.8 },
  demoAim: { x: 88, z: 23.7 },
  destination1: { x: 80.65, z: 19.6 },
  destination2: { x: 80.65, z: 20 },
  destination3: { x: 80.65, z: 20.4 },
  envelope: { x: 79.3, z: 18.2 },
  book: { x: 94, z: 26.9 },
  address1: { x: 94, z: 26.9 },
  address2: { x: 94, z: 26.9 },
  address3: { x: 94, z: 26.9 },
  deliver1: { x: 86, z: 30 },
  deliver2: { x: 94, z: 30 },
  deliver3: { x: 102, z: 30 },
  retrieve: { x: 80, z: 28.1 },
  receipt: { x: 80, z: 28.1 },
  exit: { x: 79.5, z: 30.7 },
  shortcut: { x: 76.1, z: 16.8 },
  report: { x: 79.5, z: 33.4 },
  recovery: { x: 79.5, z: 19.1, yaw: -Math.PI / 2 },
};

export function mailInside(point: MailPoint, rect: MailRect): boolean {
  return point.x >= rect.minX && point.x <= rect.maxX && point.z >= rect.minZ && point.z <= rect.maxZ;
}

export function mailHeight(point: MailPoint): number | null {
  return Object.values(MAIL_AREAS).some(rect => mailInside(point, rect)) ? 0 : null;
}

export function mailLocation(point: MailPoint): string | null {
  if (mailInside(point, MAIL_AREAS.courtyard)) return 'Halaman Kurir Pagi · 06.30';
  if (mailInside(point, MAIL_AREAS.shortcut) || mailInside(point, MAIL_AREAS.shortcutLane)) return 'Jalan Pintas Kantor Distribusi';
  if (mailInside(point, MAIL_AREAS.rear)) return 'Lorong Kotak Surat';
  if (mailInside(point, MAIL_AREAS.bay1)) return 'Loket 11 · Kapas / Rute 4';
  if (mailInside(point, MAIL_AREAS.bay2)) return 'Loket 12 · Kapas / Rute 7';
  if (mailInside(point, MAIL_AREAS.bay3)) return 'Loket 13 · Melati / Rute 7';
  if (mailInside(point, MAIL_AREAS.hall)) return 'Lorong Penerima Kosong';
  if (mailInside(point, MAIL_AREAS.lobby)) return 'Bilik Aman · Kantor Distribusi';
  if (mailInside(point, MAIL_AREAS.entrance)) return 'Penerimaan Surat · Kantor Distribusi';
  return null;
}

/** The receiver follows the cross-corridor, then the selected counter branch. */
export function mailGhostPath(from: MailPoint, destination: MailDestination): MailPoint[] {
  const target = MAIL_LOKETS[destination];
  if (from.x === target.x) return [{ x: target.x, z: target.z }];
  return [{ x: from.x, z: 22 }, { x: target.x, z: 22 }, { x: target.x, z: target.z }];
}

export function mailOnGhostRoute(point: MailPoint): boolean {
  const onCrossing = point.x >= 86 && point.x <= 102 && Math.abs(point.z - 22) < 1e-6;
  return onCrossing || Object.values(MAIL_LOKETS).some(loket => Math.abs(point.x - loket.x) < 1e-6 && point.z >= 22 && point.z <= 26);
}
