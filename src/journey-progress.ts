import type { BusState } from './bus-chapter';
import type { TerminalState } from './terminal-chapter';

export type JourneyStop = 'bus' | 'terminal' | 'platform';
export interface JourneyProgress {
  officeCleared: boolean;
  pending: JourneyStop | null;
  trackedCase: string | null;
}

export function readJourney(raw?: unknown): JourneyProgress {
  const s = (raw ?? {}) as Partial<JourneyProgress>;
  return {
    officeCleared: s.officeCleared === true,
    pending: s.pending === 'bus' || s.pending === 'terminal' || s.pending === 'platform' ? s.pending : null,
    trackedCase: typeof s.trackedCase === 'string' && /^[a-z]+\d+$/.test(s.trackedCase) ? s.trackedCase : null,
  };
}

export function pendingStop(journey: JourneyProgress, bus: BusState | null, terminal: TerminalState | null): JourneyStop | null {
  if (journey.pending === 'platform' && terminal?.finished) return 'platform';
  if (journey.pending === 'terminal' && bus?.finished && bus.ending) return 'terminal';
  if (journey.pending === 'bus' && journey.officeCleared) return 'bus';
  return null;
}
