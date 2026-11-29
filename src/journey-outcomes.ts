import type { BaggageCaseState } from './baggage-case';
import { gameStorage } from './game-storage';

interface BaggageDelivery {
  runId: string;
  seed: string;
  ending: NonNullable<BaggageCaseState['ending']>;
}

export interface BaggageOutcome extends BaggageDelivery {
  completedAt: number;
}

const STORAGE_KEY = 'lembur_terakhir_journey_outcomes_v28';
const MAX_RECORD_SIZE = 1_500_000; // Same per-value limit as save-transfer.
type OutcomeStorage = Pick<Storage, 'getItem' | 'setItem'>;

function validDelivery(value: unknown): value is BaggageDelivery {
  if (!value || typeof value !== 'object') return false;
  const delivery = value as Partial<BaggageDelivery>;
  return typeof delivery.runId === 'string' && delivery.runId.trim().length > 0
    && delivery.runId.length <= 100 && typeof delivery.seed === 'string' && delivery.seed.length <= 80
    && (delivery.ending === 'rini' || delivery.ending === 'clerk');
}

function validTime(time: unknown): time is number {
  return typeof time === 'number' && Number.isSafeInteger(time) && time >= 0 && time <= 1e14;
}

function readOutcomes(storage: OutcomeStorage): BaggageOutcome[] {
  const raw = storage.getItem(STORAGE_KEY);
  if (raw === null) return [];
  if (raw.length >= MAX_RECORD_SIZE) throw new Error('Riwayat perjalanan terlalu besar.');
  const envelope = JSON.parse(raw);
  if (envelope?.version !== 1 || !Array.isArray(envelope.records)) {
    throw new Error('Format riwayat perjalanan tidak dikenal.');
  }
  const records: BaggageOutcome[] = [];
  const seen = new Set<string>();
  for (const value of envelope.records) {
    const completedAt: unknown = value?.completedAt;
    if (!validTime(completedAt) || !validDelivery(value) || seen.has(value.runId)) continue;
    const { runId, seed, ending } = value;
    records.push({ runId, seed, ending, completedAt });
    seen.add(runId);
  }
  return records;
}

function mostRecent(records: BaggageOutcome[]): BaggageOutcome | null {
  let latest: BaggageOutcome | null = null;
  for (const entry of records) {
    if (!latest || entry.completedAt > latest.completedAt
      || (entry.completedAt === latest.completedAt && entry.runId > latest.runId)) latest = entry;
  }
  return latest;
}

/** One backup-compatible storage entry contains the first completed delivery for each journey. */
export class JourneyOutcomesStore {
  constructor(private readonly storage: OutcomeStorage = gameStorage) {}

  getBaggage(): BaggageOutcome | null {
    try {
      return mostRecent(readOutcomes(this.storage));
    } catch {
      return null;
    }
  }

  /** Supply the original checkpoint time when importing an already-completed legacy delivery. */
  recordBaggage(delivery: BaggageDelivery, completedAt?: number): boolean {
    if (!validDelivery(delivery) || (completedAt !== undefined && !validTime(completedAt))) return false;
    const { runId, seed, ending } = delivery;
    try {
      const records = readOutcomes(this.storage);
      const existing = records.find(entry => entry.runId === runId);
      if (existing) return existing.ending === ending && existing.seed === seed;
      const time = completedAt ?? Math.max(Date.now(), (mostRecent(records)?.completedAt ?? 0) + 1);
      if (!validTime(time)) return false;
      records.push({ runId, seed, ending, completedAt: time });
      const encoded = JSON.stringify({ version: 1, records });
      if (encoded.length >= MAX_RECORD_SIZE) return false;
      this.storage.setItem(STORAGE_KEY, encoded);
      return true;
    } catch {
      return false;
    }
  }
}
