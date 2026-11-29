import type { NightwatchState } from './nightwatch';
import type { RoomId } from './rooms';
import type { SecurityCameraId } from './security';

export type PowerSectorId = 'server' | 'north' | 'services' | 'west';

export interface PowerSectorDef {
  id: PowerSectorId;
  name: string;
  room: RoomId;
  location: string;
  position: { x: number; z: number };
  approach: { x: number; z: number };
  cameraIds: SecurityCameraId[];
  lightKeys: string[];
  sequenceLength: number;
}

export const POWER_SECTORS: PowerSectorDef[] = [
  {
    id: 'server', name: 'Sayap Timur & Genset', room: 'server',
    location: 'Panel di dinding timur Ruang Server',
    position: { x: 18.43, z: -1.4 }, approach: { x: 17.65, z: -1.4 },
    cameraIds: ['east_wing', 'genset'],
    lightKeys: ['annexHall', 'annexServer', 'annexArchive', 'annexVault', 'annexPassage', 'gensetBay'],
    sequenceLength: 3,
  },
  {
    id: 'north', name: 'Divisi Utara', room: 'hrd',
    location: 'Panel di dinding timur Ruang HRD',
    position: { x: 15.24, z: -16.6 }, approach: { x: 14.5, z: -16.6 },
    cameraIds: ['hrd', 'creative', 'hall_west'],
    lightKeys: ['roomsNorthHall', 'roomsNorthOffices'],
    sequenceLength: 4,
  },
  {
    id: 'services', name: 'Fasilitas Selatan', room: 'lounge',
    location: 'Panel di dinding utara Ruang Istirahat',
    position: { x: 28.35, z: -11.84 }, approach: { x: 28.4, z: -11.1 },
    cameraIds: ['lounge', 'hall_east'],
    lightKeys: ['roomsSouthServices'],
    sequenceLength: 4,
  },
  {
    id: 'west', name: 'Sayap Barat', room: 'storage',
    location: 'Panel di dinding timur Gudang ATK',
    position: { x: 9.82, z: -16.8 }, approach: { x: 9.0, z: -16.8 },
    cameraIds: ['west_hall'],
    lightKeys: ['westRoomsHall', 'westRoomsPods'],
    sequenceLength: 4,
  },
];

export interface PowerPuzzle {
  sectorId: PowerSectorId;
  /** Relay buttons are numbered 1–4; no zero-based button values. */
  sequence: number[];
  phase: 'idle' | 'playback' | 'input' | 'cooldown';
  progress: number;
  playbackIndex: number;
  playbackRemainingSec: number;
  highlight: number | null;
  cooldownSec: number;
}

export interface PowerFloorRecord {
  seed: string;
  armed: boolean;
  tripped: boolean;
  tripRemainingSec: number;
  restored: PowerSectorId[];
  rewardClaimed: boolean;
  cooldowns: Record<PowerSectorId, number>;
}

export interface PowerState extends PowerFloorRecord {
  floor: number;
  history: Record<string, PowerFloorRecord>;
  activePuzzle: PowerPuzzle | null;
  totalRepairs: number;
  totalBonusRp: number;
}

export interface PowerEffect {
  type: 'trip' | 'repair' | 'mistake' | 'reward';
  sectorId?: PowerSectorId;
  message: string;
  bonusRp: number;
  noise?: { position: { x: number; z: number }; strength: number };
}

const sectorDef = (id: PowerSectorId) => POWER_SECTORS.find((sector) => sector.id === id);
const freshCooldowns = (): Record<PowerSectorId, number> => ({ server: 0, north: 0, services: 0, west: 0 });

function saveFloor(state: PowerState): void {
  state.history[String(state.floor)] = {
    seed: state.seed, armed: state.armed, tripped: state.tripped,
    tripRemainingSec: state.tripRemainingSec, restored: [...state.restored],
    rewardClaimed: state.rewardClaimed, cooldowns: { ...state.cooldowns },
  };
}

export function createPowerState(): PowerState {
  return {
    floor: 0, seed: '', armed: false, tripped: false, tripRemainingSec: 8,
    restored: [], rewardClaimed: false, cooldowns: freshCooldowns(), history: {},
    activePuzzle: null, totalRepairs: 0, totalBonusRp: 0,
  };
}

export function beginPowerFloor(state: PowerState, floor: number, seed: string): void {
  const record = state.history[String(floor)];
  state.floor = floor;
  state.seed = record?.seed ?? seed;
  state.armed = record?.armed ?? false;
  state.tripped = record?.tripped ?? false;
  state.tripRemainingSec = record?.tripRemainingSec ?? 8;
  state.restored = record ? [...record.restored] : [];
  state.rewardClaimed = record?.rewardClaimed ?? false;
  state.cooldowns = record ? { ...freshCooldowns(), ...record.cooldowns } : freshCooldowns();
  state.activePuzzle = null;
  saveFloor(state);
}

/** Returns eligibility for an idle operation; rearming never clears saved work. */
export function startPowerChallenge(state: PowerState, nightwatch: NightwatchState): boolean {
  if (nightwatch.status !== 'idle' || nightwatch.floor !== state.floor || state.rewardClaimed) return false;
  if (state.armed) return true;
  state.armed = true;
  state.tripRemainingSec = 8;
  saveFloor(state);
  return true;
}

export function isPowerChallengeUnresolved(state: PowerState): boolean {
  return state.armed && !POWER_SECTORS.every((sector) => state.restored.includes(sector.id));
}

export function isSecurityCameraPowered(state: PowerState, id: SecurityCameraId): boolean {
  if (!state.armed || !state.tripped) return true;
  const sector = POWER_SECTORS.find((definition) => definition.cameraIds.includes(id));
  return Boolean(sector && state.restored.includes(sector.id));
}

/** Independent stream: neither repairs nor replay consume anomaly/crisis RNG. */
export function buildPowerSequence(seed: string, floor: number, id: PowerSectorId): number[] {
  const definition = sectorDef(id);
  if (!definition) return [];
  const key = `${seed}|power-v13|${floor}|${id}`;
  let value = 2166136261;
  for (let i = 0; i < key.length; i++) value = Math.imul(value ^ key.charCodeAt(i), 16777619);
  const random = () => {
    value = (value + 0x6d2b79f5) | 0;
    let mixed = Math.imul(value ^ (value >>> 15), 1 | value);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
  const sequence: number[] = [];
  for (let i = 0; i < definition.sequenceLength; i++) {
    const choices = [1, 2, 3, 4].filter((button) => button !== sequence[i - 1]);
    sequence.push(choices[Math.floor(random() * choices.length)]);
  }
  return sequence;
}

export function openPowerPuzzle(state: PowerState, id: PowerSectorId): boolean {
  if (!state.armed || !state.tripped || !sectorDef(id) || state.restored.includes(id)) return false;
  if (state.activePuzzle?.sectorId === id) return true;
  const cooldownSec = state.cooldowns[id];
  state.activePuzzle = {
    sectorId: id, sequence: buildPowerSequence(state.seed, state.floor, id),
    phase: cooldownSec > 0 ? 'cooldown' : 'idle', progress: 0,
    playbackIndex: 0, playbackRemainingSec: 0, highlight: null, cooldownSec,
  };
  return true;
}

export function closePowerPuzzle(state: PowerState): void {
  state.activePuzzle = null;
}

export function replayPowerPuzzle(state: PowerState): boolean {
  const puzzle = state.activePuzzle;
  if (!puzzle || !state.armed || !state.tripped || state.restored.includes(puzzle.sectorId)
    || state.cooldowns[puzzle.sectorId] > 0 || puzzle.phase === 'playback') return false;
  puzzle.progress = 0;
  puzzle.phase = 'playback';
  puzzle.playbackIndex = 0;
  puzzle.playbackRemainingSec = 0.55;
  puzzle.highlight = puzzle.sequence[0];
  puzzle.cooldownSec = 0;
  return true;
}

export function tickPower(state: PowerState, dt: number): PowerEffect | null {
  if (!state.armed || !Number.isFinite(dt) || dt <= 0) return null;
  for (const sector of POWER_SECTORS) state.cooldowns[sector.id] = Math.max(0, state.cooldowns[sector.id] - dt);
  if (!state.tripped) {
    state.tripRemainingSec = Math.max(0, state.tripRemainingSec - dt);
    if (state.tripRemainingSec === 0) {
      state.tripped = true;
      saveFloor(state);
      return {
        type: 'trip', bonusRp: 0,
        message: '⚡ Empat sirkuit padam. Pulihkan panel Sayap Timur & Genset, Divisi Utara, Fasilitas Selatan, dan Sayap Barat. CCTV serta PA sektor yang belum pulih sedang offline.',
      };
    }
  }
  const puzzle = state.activePuzzle;
  if (puzzle) {
    puzzle.cooldownSec = state.cooldowns[puzzle.sectorId];
    if (puzzle.phase === 'cooldown' && puzzle.cooldownSec === 0) puzzle.phase = 'idle';
    let remaining = dt;
    while (puzzle.phase === 'playback' && remaining >= puzzle.playbackRemainingSec) {
      remaining -= puzzle.playbackRemainingSec;
      if (puzzle.highlight !== null) {
        puzzle.highlight = null;
        puzzle.playbackRemainingSec = 0.2;
      } else {
        puzzle.playbackIndex += 1;
        if (puzzle.playbackIndex >= puzzle.sequence.length) {
          puzzle.phase = 'input';
          puzzle.playbackRemainingSec = 0;
          break;
        }
        puzzle.highlight = puzzle.sequence[puzzle.playbackIndex];
        puzzle.playbackRemainingSec = 0.55;
      }
    }
    if (puzzle.phase === 'playback') puzzle.playbackRemainingSec -= remaining;
  }
  saveFloor(state);
  return null;
}

export function inputPowerPuzzle(state: PowerState, button: number): PowerEffect | null {
  const puzzle = state.activePuzzle;
  if (!state.armed || !state.tripped || !puzzle || puzzle.phase !== 'input'
    || state.cooldowns[puzzle.sectorId] > 0 || !Number.isInteger(button) || button < 1 || button > 4
    || state.restored.includes(puzzle.sectorId)) return null;
  const definition = sectorDef(puzzle.sectorId)!;
  if (button !== puzzle.sequence[puzzle.progress]) {
    puzzle.progress = 0;
    puzzle.phase = 'cooldown';
    puzzle.highlight = null;
    puzzle.cooldownSec = 3;
    state.cooldowns[puzzle.sectorId] = 3;
    saveFloor(state);
    return {
      type: 'mistake', sectorId: definition.id, bonusRp: 0,
      // The relay sounds at its wall mount; investigation aims at the clear
      // service stance so navigation can reach the source without entering a wall.
      noise: { position: { ...definition.approach }, strength: 12 },
      message: `🔌 Urutan panel ${definition.name} belum cocok. Bunyinya bisa menarik pengawas. Tunggu 3 detik, lalu tampilkan polanya lagi.`,
    };
  }
  puzzle.progress += 1;
  if (puzzle.progress < puzzle.sequence.length) return null;
  state.restored.push(definition.id);
  state.totalRepairs += 1;
  state.cooldowns[definition.id] = 0;
  state.activePuzzle = null;
  saveFloor(state);
  return {
    type: 'repair', sectorId: definition.id, bonusRp: 0,
    message: `💡 Sirkuit ${definition.name} pulih. Lampu, CCTV, dan pengeras suara pada sirkuit ini tersedia kembali.`,
  };
}

export function claimPowerReward(state: PowerState, nightwatch: NightwatchState): PowerEffect | null {
  if (!state.armed || !state.tripped || isPowerChallengeUnresolved(state) || state.rewardClaimed
    || nightwatch.floor !== state.floor || (nightwatch.status !== 'ready' && nightwatch.status !== 'completed')
    || !(['mira', 'anton', 'tia'] as const).every((id) => nightwatch.crew[id] === 'safe')) return null;
  state.rewardClaimed = true;
  state.totalBonusRp += 30000;
  saveFloor(state);
  return {
    type: 'reward', bonusRp: 30000,
    message: '🤝 Empat sirkuit pulih dan ketiga rekan aman. Bonus tantangan Blackout +Rp 30.000 dicatat sekali untuk lantai ini.',
  };
}
