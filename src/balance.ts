import type { GameMode } from './types';

/** Rates are per simulated second, independent of rendering FPS or wall time. */
export const EXHAUSTION_SANITY_PER_SEC = 0.65;
export interface ShiftPacing {
  mode: GameMode;
  floor: number;
  operationActive: boolean;
  sprinting: boolean;
  moving: boolean;
}

export function getCaffeineDrainRate(pacing: ShiftPacing): number {
  // Normal gives about 7.5 minutes of walking from a full cup. A 3–5 minute
  // optional rescue can be funded with the existing one-use coffee/vending.
  const base = pacing.mode === 'sprint' ? 0.32 : pacing.mode === 'daily' ? 0.25
    : pacing.mode === 'endless' ? Math.min(0.36, 0.26 + Math.max(0, pacing.floor - 1) * 0.004) : 0.22;
  const operation = pacing.operationActive ? 0.8 : 1;
  return base * operation + (pacing.moving && pacing.sprinting ? 0.12 : 0);
}
