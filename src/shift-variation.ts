import type { RoomId } from './rooms';
import type { NightwatchCrewId } from './nightwatch';

export interface ShiftVariation {
  version: 1;
  key: string;
  seed: string;
  floor: number;
  crewLocations: Record<NightwatchCrewId, { room: RoomId; position: { x: number; z: number } }>;
  patrolPoints: Array<{ x: number; z: number }>;
  objective: 'quiet' | 'together' | 'recovery';
  objectiveLabel: string;
  graceSec: number;
  noiseMultiplier: number;
  crewSpeed: number;
}

/** Independent RNG stream: never consumes the anomaly/crisis sequence. */
export function createShiftVariation(seed: string, floor: number): ShiftVariation {
  const safeSeed = String(seed).slice(0, 80);
  const safeFloor = Math.max(1, Math.floor(Number.isFinite(floor) ? floor : 1));
  const key = `${safeSeed}|shift-v14|${safeFloor}`;
  let value = 2166136261;
  for (let i = 0; i < key.length; i++) value = Math.imul(value ^ key.charCodeAt(i), 16777619);
  const random = () => {
    value = (value + 0x6d2b79f5) | 0;
    let result = Math.imul(value ^ (value >>> 15), 1 | value);
    result ^= result + Math.imul(result ^ (result >>> 7), 61 | result);
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
  const pick = <T>(list: T[]) => list[Math.floor(random() * list.length)];
  const crewLocations: ShiftVariation['crewLocations'] = {
    mira: pick([{ room: 'hrd' as const, position: { x: 14.2, z: -17 } },
      { room: 'director' as const, position: { x: 18.5, z: -17.5 } }]),
    anton: pick([{ room: 'creative' as const, position: { x: 23.5, z: -17.9 } },
      { room: 'meeting' as const, position: { x: 27.1, z: -16.4 } }]),
    tia: pick([{ room: 'lounge' as const, position: { x: 29.7, z: -9.1 } },
      { room: 'pantry' as const, position: { x: 26.7, z: -10.7 } }]),
  };
  const routes = [
    [{ x: 18, z: -13.6 }, { x: 29, z: -13.6 }, { x: 21, z: -10.5 }, { x: 16, z: -6.5 }, { x: 16.2, z: 5.2 }, { x: 16, z: -6.5 }, { x: 21, z: -10.5 }],
    [{ x: 29, z: -13.6 }, { x: 12.7, z: -13.8 }, { x: 4.5, z: -13.6 }, { x: 18, z: -13.6 }, { x: 21, z: -10.5 }, { x: 22.2, z: -6.5 }],
    [{ x: 12.7, z: -13.8 }, { x: 29.8, z: -13.5 }, { x: 21, z: -10.5 }, { x: 17.3, z: -7.2 }, { x: 16.2, z: 5.2 }, { x: 17.3, z: -7.2 }],
    [{ x: 12.7, z: -13.8 }, { x: 4.5, z: -13.6 }, { x: -4.5, z: -13.6 }, { x: 4.5, z: -13.6 }, { x: 18, z: -13.6 }, { x: 21, z: -10.5 }, { x: 16, z: -6.5 }],
  ];
  const objective = pick(['quiet', 'together', 'recovery'] as const as Array<'quiet' | 'together' | 'recovery'>);
  const settings = {
    quiet: { objectiveLabel: 'Jalur senyap · langkah lebih pelan, pengawas lebih peka', graceSec: 10, noiseMultiplier: 1.12, crewSpeed: 1.8 },
    together: { objectiveLabel: 'Pulang bersama · rekan bergerak lebih cepat', graceSec: 8, noiseMultiplier: 1, crewSpeed: 2.05 },
    recovery: { objectiveLabel: 'Pemulihan shift · persiapan lebih lama, suara lebih terkendali', graceSec: 12, noiseMultiplier: 0.92, crewSpeed: 1.9 },
  }[objective];
  return { version: 1, key, seed: safeSeed, floor: safeFloor, crewLocations,
    patrolPoints: pick(routes), objective, ...settings };
}

/** Regenerate preset positions rather than trusting serialized coordinates. */
export function normalizeShiftVariation(raw: unknown): ShiftVariation | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const value = raw as Partial<ShiftVariation>;
  if (value.version !== 1 || typeof value.seed !== 'string' || value.seed.length > 80
    || !Number.isInteger(value.floor) || (value.floor ?? 0) < 1) return undefined;
  return createShiftVariation(value.seed, value.floor!);
}
