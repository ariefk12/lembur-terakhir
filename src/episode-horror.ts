import type { EpisodeState } from './episode';

export type HorrorRhythm = 'intro' | 'unease' | 'warning' | 'hunt' | 'recovery';
export interface GhostPacing {
  canAttack: boolean;
  phase: HorrorRhythm;
  speedScale: number;
  warningScale: number;
  calmRemaining: number;
}
export interface EpisodeHorrorSnapshot {
  version: 1; seed: string; elapsed: number; phase: HorrorRhythm; phaseAge: number;
  calmUntil: number; cycle: number; owner: string | null; ownerUntil: number;
  progressKey: string; lastReason: string;
}
export interface EpisodeHorrorContext {
  episode: EpisodeState; active: boolean; transitioning?: boolean; hidden?: boolean; outdoorThreat?: boolean;
}
const phases: HorrorRhythm[] = ['intro', 'unease', 'warning', 'hunt', 'recovery'];
function noise(seed: string, cycle: number) {
  let hash = 2166136261;
  for (const char of `${seed}:${cycle}`) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return (hash >>> 0) / 4294967296;
}
function progressKey(episode: EpisodeState) {
  return [episode.register, episode.powered, episode.card, episode.valveTurns === 3, episode.tape,
    episode.report, episode.antenna, episode.choice, episode.named,
    Object.values(episode.crew).filter(person => person === 'safe').length].join('|');
}

/** One session clock and one attack lease coordinate every interior penunggu. */
export class EpisodeHorrorDirector {
  private state: EpisodeHorrorSnapshot;
  private suspended = true;
  private hidden = false;
  private stage = 0;
  constructor(seed = '') { this.state = this.initial(seed); }
  private initial(seed: string): EpisodeHorrorSnapshot {
    return { version: 1, seed: seed.slice(0,80), elapsed: 0, phase: 'intro', phaseAge: 0,
      calmUntil: 0, cycle: 0, owner: null, ownerUntil: 0, progressKey: '', lastReason: 'intro' };
  }
  reset(seed: string, elapsed = 0) {
    this.state = this.initial(seed); this.state.elapsed = Math.max(0, Number.isFinite(elapsed) ? elapsed : 0);
    this.suspended = true; this.hidden = false; this.stage = 0;
  }
  capture(): EpisodeHorrorSnapshot { return structuredClone(this.state); }
  restore(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const value = raw as EpisodeHorrorSnapshot;
    if (value.version !== 1 || typeof value.seed !== 'string' || value.seed.length > 80
      || !phases.includes(value.phase) || typeof value.progressKey !== 'string' || value.progressKey.length > 300
      || typeof value.lastReason !== 'string' || value.lastReason.length > 80
      || !(value.owner === null || typeof value.owner === 'string' && value.owner.length < 100)
      || ![value.elapsed,value.phaseAge,value.calmUntil,value.ownerUntil].every(n => Number.isFinite(n) && n >= 0)
      || !Number.isInteger(value.cycle) || value.cycle < 0 || value.cycle > 100000) return false;
    this.state = structuredClone(value); this.suspended = true; return true;
  }
  grantCalm(reason: string, seconds?: number) {
    const duration = seconds ?? (reason === 'caught' ? 16 : reason === 'lift' ? 9 : reason === 'puzzle' ? 8 : 6);
    this.state.calmUntil = Math.max(this.state.calmUntil, this.state.elapsed + Math.max(0, Math.min(40,duration)));
    this.state.owner = null; this.state.ownerUntil = 0; this.state.lastReason = reason.slice(0,80);
    this.changePhase('recovery');
  }
  private changePhase(phase: HorrorRhythm) {
    if (this.state.phase === phase) return;
    this.state.phase = phase; this.state.phaseAge = 0;
  }
  tick(dt: number, context: EpisodeHorrorContext) {
    this.hidden = !!context.hidden;
    this.suspended = !context.active || !context.episode.enabled || !!context.transitioning || !!context.outdoorThreat;
    if (this.suspended || !Number.isFinite(dt) || dt <= 0) return;
    const s = this.state, episode = context.episode;
    s.elapsed += Math.min(dt,.1); s.phaseAge += Math.min(dt,.1);
    this.stage = [episode.powered,episode.card,episode.tape,episode.report,episode.antenna].filter(Boolean).length;
    const key = progressKey(episode);
    if (!s.progressKey) s.progressKey = key;
    else if (s.progressKey !== key) { s.progressKey = key; this.grantCalm('progress', episode.antenna || episode.tape ? 9 : 6); }
    if (!episode.register) { this.changePhase('intro'); s.owner = null; return; }
    if (s.owner && s.elapsed > s.ownerUntil) { s.owner = null; s.ownerUntil = 0; }
    if (s.elapsed < s.calmUntil) { this.changePhase('recovery'); return; }
    if (s.phase === 'intro' || s.phase === 'recovery') { this.changePhase('unease'); return; }
    const quietDuration = 19 - this.stage * 1.3 + noise(s.seed,s.cycle) * 9;
    if (s.phase === 'unease' && s.phaseAge >= quietDuration) this.changePhase('warning');
    else if (s.phase === 'warning' && s.phaseAge >= (episode.difficulty === 'hard' ? 3.2 : 4.8)) this.changePhase('hunt');
    else if (s.phase === 'hunt' && s.phaseAge >= 12 + this.stage) {
      s.cycle++; s.owner = null; s.ownerUntil = 0; this.grantCalm('encounter', 10);
    }
  }
  sense(id: string, distance: number, clear: boolean): GhostPacing {
    const s = this.state, permitted = !this.suspended && !this.hidden && s.phase === 'hunt' && s.elapsed >= s.calmUntil;
    if (permitted && clear && distance < 11) {
      if (!s.owner || s.elapsed >= s.ownerUntil) { s.owner = id; s.ownerUntil = s.elapsed + 2.5; }
      if (s.owner === id) s.ownerUntil = s.elapsed + 2.5;
    }
    return { canAttack: permitted && s.owner === id, phase: s.phase,
      speedScale: s.phase === 'hunt' ? 1 : .72, warningScale: s.phase === 'warning' ? 1.35 : 1,
      calmRemaining: Math.max(0,s.calmUntil-s.elapsed) };
  }
  getSummary() {
    const s = this.state;
    return { phase: s.phase, owner: s.owner, calmRemaining: Math.max(0,s.calmUntil-s.elapsed),
      suppressAmbience: this.suspended || s.phase === 'recovery' || s.phase === 'intro' || !!s.owner,
      strength: s.phase === 'warning' ? .65 : s.phase === 'hunt' ? 1 : .3,
      label: s.phase === 'intro' ? 'Amati penunggu pertama' : s.phase === 'recovery' ? 'Suasana mereda'
        : s.phase === 'warning' ? 'Tanda penunggu menguat' : s.phase === 'hunt' ? 'Penunggu sedang mencari' : 'Dengarkan sekitar' };
  }
}
