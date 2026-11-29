import type { CrewId, TeamState } from './crew';

export type CrisisId = 'payroll' | 'pitch' | 'power';
export type CrisisStationId = 'archive' | 'backup' | 'breaker';
export type CrisisResponse = 'manual' | 'support' | 'vendor';
export type CrisisOutcome = 'manual' | 'support' | 'vendor' | 'timeout' | 'abandoned' | 'practice';

export interface CrisisDefinition {
  id: CrisisId;
  title: string;
  briefing: string;
  icon: string;
  supportId: CrewId;
  stations: CrisisStationId[];
  manualRewardRp: number;
}

export const CRISIS_DEFINITIONS: Record<CrisisId, CrisisDefinition> = {
  payroll: {
    id: 'payroll',
    title: 'Payroll Terkunci Menjelang Subuh',
    briefing: 'File penggajian berubah menjadi READ_ONLY_FINAL. HRD menyebutnya efisiensi, rekening karyawan menyebutnya bencana. Ambil salinan arsip, lalu sambungkan ke terminal backup sebelum jadwal transfer lewat.',
    icon: '🧾',
    supportId: 'sari',
    stations: ['archive', 'backup'],
    manualRewardRp: 35000,
  },
  pitch: {
    id: 'pitch',
    title: 'Deck Presentasi Menghilang',
    briefing: 'Presentasi untuk rapat pagi tinggal berisi satu slide: “sedang dimuat”. Pulihkan cache di terminal backup, lalu simpan hasilnya ke arsip. Nama file boleh FINAL lagi; isinya jangan sampai kosong.',
    icon: '🎨',
    supportId: 'raka',
    stations: ['backup', 'archive'],
    manualRewardRp: 35000,
  },
  power: {
    id: 'power',
    title: 'Jalur Listrik Cadangan Terputus',
    briefing: 'Indikator jalur cadangan padam tepat saat server menyimpan pekerjaan semua orang. Periksa panel kontrol simulasi, lalu hubungkan pemantauan di terminal backup. Deadline memang mendesak; prosedur K3 tetap berlaku.',
    icon: '⚡',
    supportId: 'bayu',
    stations: ['breaker', 'backup'],
    manualRewardRp: 35000,
  },
};

export interface CrisisStationDef {
  id: CrisisStationId;
  label: string;
  area: string;
  position: { x: number; z: number };
}

export const CRISIS_STATIONS: Record<CrisisStationId, CrisisStationDef> = {
  archive: {
    id: 'archive',
    label: 'Lemari Arsip Darurat',
    area: 'Dinding utara, sebelah kiri lift',
    position: { x: -5.8, z: -8.9 },
  },
  backup: {
    id: 'backup',
    label: 'Terminal Backup IT',
    area: 'Sisi barat, dekat jendela dan kubikel',
    position: { x: -7.7, z: -4.7 },
  },
  breaker: {
    id: 'breaker',
    label: 'Panel Kontrol K3',
    area: 'Dinding timur, di utara ruang meeting',
    position: { x: 9.1, z: -4.5 },
  },
};

export interface CrisisRun {
  id: CrisisId;
  key: string;
  floor: number;
  practice: boolean;
  stage: 'briefing' | 'fieldwork';
  remainingSec: number;
  stationIndex: number;
  puzzleSeed: string;
}

export interface CrisisRecord {
  id: CrisisId;
  floor: number;
  outcome: CrisisOutcome;
  practice: boolean;
}

export interface CrisisState {
  floor: number;
  active: CrisisRun | null;
  scheduled: { id: CrisisId; delaySec: number; puzzleSeed: string } | null;
  handledFloors: number[];
  history: CrisisRecord[];
  resolvedCount: number;
  failedCount: number;
  supportUsed: CrewId[];
  totalBonusRp: number;
  totalSpentRp: number;
  practiceCompleted: boolean;
}

export interface CrisisEffect {
  outcome: CrisisOutcome;
  message: string;
  bonusRp: number;
  costRp: number;
  sanityDelta: number;
  caffeineDelta: number;
  moraleDelta: number;
  supportId?: CrewId;
  practice: boolean;
}

function seededRandom(seed: string): () => number {
  let value = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    value = Math.imul(value ^ seed.charCodeAt(i), 16777619);
  }
  return () => {
    value = (value + 0x6d2b79f5) | 0;
    let result = Math.imul(value ^ (value >>> 15), 1 | value);
    result ^= result + Math.imul(result ^ (result >>> 7), 61 | result);
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

function makeRun(id: CrisisId, floor: number, puzzleSeed: string, practice: boolean): CrisisRun {
  return {
    id,
    key: `${practice ? 'practice' : 'crisis'}:${floor}:${id}:${puzzleSeed}`,
    floor,
    practice,
    stage: 'briefing',
    remainingSec: 70,
    stationIndex: 0,
    puzzleSeed,
  };
}

export function createCrisisState(): CrisisState {
  return {
    floor: 0,
    active: null,
    scheduled: null,
    handledFloors: [],
    history: [],
    resolvedCount: 0,
    failedCount: 0,
    supportUsed: [],
    totalBonusRp: 0,
    totalSpentRp: 0,
    practiceCompleted: false,
  };
}

export function clearCrisis(state: CrisisState): void {
  state.active = null;
  state.scheduled = null;
}

export function beginCrisisFloor(
  state: CrisisState,
  options: { floor: number; seed: string; mode: string; baseline: boolean }
): void {
  clearCrisis(state);
  state.floor = options.floor;
  if (options.baseline || state.handledFloors.includes(options.floor)) return;

  // Its own stream keeps crisis choices independent of anomaly generation.
  const seed = `${options.seed}|${options.mode}|crisis-v8|${options.floor}`;
  const random = seededRandom(seed);
  const ids: CrisisId[] = ['payroll', 'pitch', 'power'];
  const id = ids[Math.floor(random() * ids.length)];
  state.scheduled = {
    id,
    delaySec: 18 + Math.floor(random() * 9),
    puzzleSeed: `${seed}|${id}`,
  };
}

function settleCrisis(
  state: CrisisState,
  outcome: Exclude<CrisisOutcome, 'practice'>,
  message: string,
  values: Partial<Pick<CrisisEffect, 'bonusRp' | 'costRp' | 'sanityDelta' | 'caffeineDelta' | 'moraleDelta'>> = {},
  supportId?: CrewId
): CrisisEffect | null {
  const run = state.active;
  if (!run) return null;
  // Consume the active event before any reward can be requested a second time.
  state.active = null;
  state.scheduled = null;
  const successful = outcome === 'manual' || outcome === 'support' || outcome === 'vendor';
  const effect: CrisisEffect = {
    outcome: run.practice ? 'practice' : outcome,
    message: run.practice
      ? successful
        ? 'Latihan krisis selesai. Prosedurnya sudah kamu kenal; dompet, resource, dan bantuan rekan tidak terpakai.'
        : 'Latihan dihentikan tanpa penalti. Kamu bisa mencoba lagi saat tidak ada krisis terjadwal.'
      : message,
    bonusRp: run.practice ? 0 : values.bonusRp ?? 0,
    costRp: run.practice ? 0 : values.costRp ?? 0,
    sanityDelta: run.practice ? 0 : values.sanityDelta ?? 0,
    caffeineDelta: run.practice ? 0 : values.caffeineDelta ?? 0,
    moraleDelta: run.practice ? 0 : values.moraleDelta ?? 0,
    practice: run.practice,
  };
  if (supportId) effect.supportId = supportId;

  state.history.push({ id: run.id, floor: run.floor, outcome: effect.outcome, practice: run.practice });
  if (state.history.length > 20) state.history.splice(0, state.history.length - 20);
  if (run.practice) {
    if (successful) state.practiceCompleted = true;
    return effect;
  }

  if (!state.handledFloors.includes(run.floor)) state.handledFloors.push(run.floor);
  if (successful) state.resolvedCount += 1;
  else state.failedCount += 1;
  state.totalBonusRp += effect.bonusRp;
  state.totalSpentRp += effect.costRp;
  if (supportId && !state.supportUsed.includes(supportId)) state.supportUsed.push(supportId);
  return effect;
}

function failCrisis(state: CrisisState, outcome: 'timeout' | 'abandoned'): CrisisEffect | null {
  return settleCrisis(
    state,
    outcome,
    outcome === 'timeout'
      ? 'Waktu penanganan krisis habis. Revisi darurat menumpuk: −8 Kewarasan, −10 Kafein, −10 Solidaritas.'
      : 'Krisis ditinggalkan sebelum beres. Tim harus mengulang pekerjaan: −8 Kewarasan, −10 Kafein, −10 Solidaritas.',
    { sanityDelta: -8, caffeineDelta: -10, moraleDelta: -10 }
  );
}

export function tickCrisis(state: CrisisState, dt: number): CrisisEffect | null {
  if (!Number.isFinite(dt) || dt <= 0) return null;
  let remainingDt = dt;
  if (!state.active && state.scheduled) {
    state.scheduled.delaySec -= remainingDt;
    if (state.scheduled.delaySec > 0) return null;
    remainingDt = -state.scheduled.delaySec;
    const scheduled = state.scheduled;
    state.scheduled = null;
    // Mark when the event starts, including events later cleared by run cleanup.
    // A pending event that never started has no failure and may be scheduled on revisit.
    if (state.handledFloors.includes(state.floor)) return null;
    state.active = makeRun(scheduled.id, state.floor, scheduled.puzzleSeed, false);
    state.handledFloors.push(state.floor);
  }
  // Practice has no deadline. Its route remains available until completed or
  // explicitly left, without consuming the real event timer or a floor slot.
  if (!state.active || state.active.practice) return null;
  state.active.remainingSec = Math.max(0, state.active.remainingSec - remainingDt);
  return state.active.remainingSec <= 0 ? failCrisis(state, 'timeout') : null;
}

export function startCrisisPractice(state: CrisisState, id: CrisisId, seed: string): boolean {
  if (state.active || state.scheduled) return false;
  state.active = makeRun(id, state.floor, `${seed}|practice|${id}`, true);
  return true;
}

export function chooseCrisisResponse(
  state: CrisisState,
  response: CrisisResponse,
  context: { walletRp: number; unlockedSupport: CrewId[] }
): CrisisEffect | null {
  const run = state.active;
  if (!run) return null;
  const definition = CRISIS_DEFINITIONS[run.id];
  if (response === 'manual') {
    if (run.stage === 'briefing') run.stage = 'fieldwork';
    return null;
  }
  if (response === 'support') {
    const id = definition.supportId;
    if (!context.unlockedSupport.includes(id) || state.supportUsed.includes(id)) return null;
    return settleCrisis(
      state,
      'support',
      'Rekan seperjuangan turun tangan. Krisis beres: +Rp 15.000, +5 Kewarasan, +5 Solidaritas. Bantuan rekan ini terpakai untuk shift sekarang.',
      { bonusRp: 15000, sanityDelta: 5, moraleDelta: 5 },
      id
    );
  }
  if (response === 'vendor') {
    if (!Number.isFinite(context.walletRp) || context.walletRp < 20000) return null;
    return settleCrisis(
      state,
      'vendor',
      'Vendor darurat menyelesaikan krisis. Biaya Rp 20.000 dibayar dari dompet; tidak ada bonus penanganan.',
      { costRp: 20000 }
    );
  }
  return null;
}

export function completeCrisisStation(state: CrisisState, id: CrisisStationId): CrisisEffect | null {
  const run = state.active;
  if (!run || run.stage !== 'fieldwork') return null;
  const definition = CRISIS_DEFINITIONS[run.id];
  if (definition.stations[run.stationIndex] !== id) return null;
  run.stationIndex += 1;
  if (run.stationIndex < definition.stations.length) return null;
  return settleCrisis(
    state,
    'manual',
    'Dua titik penanganan tersambung. Krisis selesai berkat usahamu: +Rp 35.000, +6 Kewarasan, +10 Solidaritas.',
    { bonusRp: definition.manualRewardRp, sanityDelta: 6, moraleDelta: 10 }
  );
}

export function endCrisisFloor(state: CrisisState): CrisisEffect | null {
  if (state.active) return failCrisis(state, 'abandoned');
  state.scheduled = null;
  return null;
}

export function getCrisisSupport(team: TeamState): CrewId[] {
  const ids: CrewId[] = ['sari', 'raka', 'bayu'];
  return ids.filter((id) => team.completedKeys.some((key) => key.endsWith(`:${id}`)));
}

export function buildCrisisPuzzle(seed: string): {
  size: number;
  start: number;
  end: number;
  blocked: number[];
  solution: number[];
} {
  const random = seededRandom(`${seed}|routing-v8`);
  const size = 3;
  const start = 0;
  const end = 8;
  const solution = [start];
  const visited = new Set<number>(solution);
  const findRoute = (cell: number): boolean => {
    if (cell === end) return true;
    const x = cell % size;
    const y = Math.floor(cell / size);
    const neighbours: number[] = [];
    if (x > 0) neighbours.push(cell - 1);
    if (x < size - 1) neighbours.push(cell + 1);
    if (y > 0) neighbours.push(cell - size);
    if (y < size - 1) neighbours.push(cell + size);
    for (let i = neighbours.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [neighbours[i], neighbours[j]] = [neighbours[j], neighbours[i]];
    }
    for (const next of neighbours) {
      if (visited.has(next)) continue;
      visited.add(next);
      solution.push(next);
      if (findRoute(next)) return true;
      solution.pop();
      visited.delete(next);
    }
    return false;
  };
  findRoute(start);

  const candidates = Array.from({ length: size * size }, (_, i) => i)
    .filter((cell) => !visited.has(cell));
  const blocked = candidates.filter(() => random() < 0.55).slice(0, 2);
  if (blocked.length === 0 && candidates.length > 0) {
    blocked.push(candidates[Math.floor(random() * candidates.length)]);
  }
  return { size, start, end, blocked, solution };
}
