export type GhostKind = 'kuntilanak' | 'pocong' | 'satpam';
export type GhostPhase = 'present' | 'vanishing' | 'hidden' | 'returning';
export interface GhostState {
  phase: GhostPhase;
  age: number;
  phaseAge: number;
  stare: number;
  opacity: number;
  cueCooldown: number;
}
export interface GhostSenses {
  active: boolean;
  clear: boolean;
  distance: number;
  watched: boolean;
  lit: boolean;
}
export const createGhostState = (): GhostState => ({
  phase: 'present', age: 0, phaseAge: 0, stare: 0, opacity: 1, cueCooldown: 0,
});

/** No damage, teleport attacks or real-time timers: session pause freezes the encounter. */
export function tickGhost(state: GhostState, dt: number, senses: GhostSenses): {
  cue?: 'whisper' | 'vanish'; move: boolean; returned: boolean;
} {
  if (!senses.active || !Number.isFinite(dt) || dt <= 0) return { move: false, returned: false };
  const step = Math.min(dt, .1);
  state.age += step; state.phaseAge += step; state.cueCooldown = Math.max(0, state.cueCooldown-step);
  if (state.phase === 'hidden') {
    if (state.phaseAge >= 3 && senses.distance > 1.5) {
      state.phase = 'returning'; state.phaseAge = 0;
      return { move: false, returned: true };
    }
    return { move: false, returned: false };
  }
  if (state.phase === 'vanishing') {
    state.opacity = Math.max(0, 1-state.phaseAge/1.1);
    if (state.opacity === 0) { state.phase = 'hidden'; state.phaseAge = 0; }
    return { move: false, returned: false };
  }
  if (state.phase === 'returning') {
    state.opacity = Math.min(1, state.phaseAge/1.5);
    if (state.opacity === 1) { state.phase = 'present'; state.phaseAge = 0; state.stare = 0; }
    return { move: false, returned: false };
  }
  state.stare = senses.clear && senses.watched && senses.lit ? state.stare+step : 0;
  // The default torch used to erase the first encounter before players reached it.
  // Keep ghosts visible while watched; only retreat after a close, unobserved encounter.
  if (senses.clear && state.phaseAge > 6 && !senses.watched && senses.distance < 1.4) {
    state.phase = 'vanishing'; state.phaseAge = 0; state.stare = 0;
    return { cue: 'vanish', move: false, returned: false };
  }
  let cue: 'whisper' | undefined;
  if (senses.clear && senses.distance < 9 && state.age > .8 && state.cueCooldown === 0) {
    cue = 'whisper'; state.cueCooldown = 20;
  }
  return { cue, move: senses.clear && !senses.watched && senses.distance > 2.5 && senses.distance < 8, returned: false };
}
