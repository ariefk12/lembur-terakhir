import { normalizeHotelCase } from './hotel-case';
import { isHotelWalkable } from './hotel-config';
import {normalizeBaggageCase} from './baggage-case';
import {isBaggageWalkable} from './baggage-config';
import type { CustomConfig, GameState, FlashlightMode, PlayerProfile } from './types';
import type { NightwatchState } from './nightwatch';
import type { PowerState } from './power';
import type { SecurityState } from './security';
import { ROOM_DOORS, WALKABLE_FOOTPRINTS, WORLD_MAP_BOUNDS, type RoomDoorStatus } from './rooms';
import { normalizeShiftVariation } from './shift-variation';
import { NIGHTWATCH_HIDE_SPOTS, NIGHTWATCH_PATROL_POINTS } from './nightwatch';

export const CHECKPOINT_KEY = 'lembur_terakhir_checkpoint_v14';
export const CHECKPOINT_VERSION = 1;
const MAX_BYTES = 300_000;

export type CheckpointGame = Omit<GameState, 'activeAnomaly' | 'missedAnomalies' | 'capturedPhotos' | 'newlyUnlockedAchievements'> & {
  activeAnomalyId: string | null;
  missedAnomalyIds: string[];
  newAchievementIds: string[];
};
export interface CheckpointTelemetry {
  elapsed: number; simulationElapsed: number; runUsedAnomalyIds: string[];
  masDikaTalkFloors: number[]; minSanity: number; penalties: number; bossPassedCount: number;
  photoBonusClaimed: boolean; floorSeedNonce: number;
  blackoutDelay: number; blackoutRemaining: number; heartbeatTimer: number;
  sidakDelay: number; sidakGrace: number; sidakPenaltyApplied: boolean;
  emfBeepTimer: number; phoneRingTimer: number; nightwatchAudioSec: number;
  hiddenFlashlight: FlashlightMode | null; bossRestart: boolean;
}
export interface RunCheckpoint {
  version: 1; runId: string; savedAt: number; profileStamp: string;
  config: CustomConfig; game: CheckpointGame; nightwatch: NightwatchState;
  power: PowerState; security: SecurityState; doors: RoomDoorStatus[];
  actors: unknown; telemetry: CheckpointTelemetry; extras: Record<string, unknown>;
}
export interface CheckpointStorage { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void; }

/** Deterministic profile commit fingerprint; loading never rewinds the wallet. */
export function checkpointProfileStamp(profile: PlayerProfile): string {
  const source = JSON.stringify({ walletRp: profile.walletRp, totalFloorsCleared: profile.totalFloorsCleared,
    totalWins: profile.totalWins, emergencyLoanClaimed: profile.emergencyLoanClaimed, ownedPerks: profile.ownedPerks });
  let hash = 2166136261;
  for (let i = 0; i < source.length; i++) hash = Math.imul(hash ^ source.charCodeAt(i), 16777619);
  return `${source.length}:${(hash >>> 0).toString(16)}`;
}
const object = (value: unknown): value is Record<string, any> => value !== null && typeof value === 'object' && !Array.isArray(value);
const finite = (value: unknown, min = -1e10, max = 1e10): value is number => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
const text = (value: unknown, max = 500): value is string => typeof value === 'string' && value.length <= max;
const strings = (value: unknown, max = 2000): value is string[] => Array.isArray(value) && value.length <= max && value.every((entry) => text(entry, 200));
const oneOf = (value: unknown, values: unknown[]) => values.includes(value);
function plain(value: unknown, depth = 0): boolean {
  if (depth > 18) return false;
  if (value === undefined) return true; // JSON omits optional object properties.
  if (value === null || typeof value === 'boolean' || typeof value === 'string') return typeof value !== 'string' || value.length <= 10_000;
  if (typeof value === 'number') return Number.isFinite(value) && Math.abs(value) <= 1e15;
  if (Array.isArray(value)) return value.length <= 4000 && value.every((entry) => plain(entry, depth + 1));
  return object(value) && Object.keys(value).length <= 4000 && Object.entries(value).every(([key, entry]) => !['__proto__', 'prototype', 'constructor'].includes(key) && plain(entry, depth + 1));
}
function point(value: unknown): boolean {
  return object(value) && finite(value.x, WORLD_MAP_BOUNDS.minX, WORLD_MAP_BOUNDS.maxX) && finite(value.z, WORLD_MAP_BOUNDS.minZ, WORLD_MAP_BOUNDS.maxZ)
    && WALKABLE_FOOTPRINTS.some((bounds) => value.x >= bounds.minX && value.x <= bounds.maxX && value.z >= bounds.minZ && value.z <= bounds.maxZ);
}
function floor(value: unknown): value is number { return finite(value, 1, 1_000_000) && Number.isInteger(value); }
const sectorIds = ['server', 'north', 'services', 'west'];
const legacySectorIds = ['server', 'north', 'services'];
function powerRecord(value: any): boolean {
  return object(value) && text(value.seed, 100) && typeof value.armed === 'boolean' && typeof value.tripped === 'boolean'
    && finite(value.tripRemainingSec, 0, 8) && typeof value.rewardClaimed === 'boolean'
    && Array.isArray(value.restored) && value.restored.length <= sectorIds.length && new Set(value.restored).size === value.restored.length
    && value.restored.every((id: unknown) => sectorIds.includes(String(id)))
    && object(value.cooldowns)
    && legacySectorIds.every((id) => finite(value.cooldowns[id], 0, 3))
    && (value.cooldowns.west === undefined || finite(value.cooldowns.west, 0, 3));
}

/** Reject corrupt/incompatible payloads completely rather than inventing progress. */
export function normalizeCheckpoint(value: unknown, anomalyIds?: string[]): RunCheckpoint | null {
  if (!object(value) || !plain(value) || value.version !== CHECKPOINT_VERSION || !text(value.runId, 100)
    || !value.runId || !finite(value.savedAt, 0, 1e14) || !text(value.profileStamp, 100)
    || !object(value.config) || !object(value.game) || !object(value.telemetry) || !object(value.extras)) return null;
  const g = value.game, config = value.config, t = value.telemetry;
  const hotel = normalizeHotelCase(value.extras.hotel);
  if (object(value.extras.hotel) && !hotel) return null;
  const hotelPlayer = !!hotel?.active && object(g.playerPos) && finite(g.playerPos.x) && finite(g.playerPos.z) && isHotelWalkable(g.playerPos.x, g.playerPos.z);
  const baggage=normalizeBaggageCase(value.extras.baggage);
  if(object(value.extras.baggage)&&value.extras.baggage.active===true&&!baggage)return null;
  const baggagePlayer=!!baggage?.active&&object(g.playerPos)&&finite(g.playerPos.x)&&finite(g.playerPos.z)&&isBaggageWalkable(g.playerPos.x,g.playerPos.z);
  if (!['companyName', 'bossName', 'playerName'].every((key) => text(config[key], 250))
    || !oneOf(g.gameMode, ['normal', 'sprint', 'daily', 'endless']) || config.gameMode !== g.gameMode
    || !floor(g.floor) || !text(g.challengeSeed, 100) || config.challengeSeed !== g.challengeSeed
    || !oneOf(g.phase, ['playing']) || (hotel?.active ? !hotelPlayer : baggage?.active ? !baggagePlayer : !point(g.playerPos)) || !finite(g.playerPos.yaw)
    || !finite(g.sanity, 0, 100) || !finite(g.caffeine, 0, 100) || !oneOf(g.flashlightMode, ['off', 'normal', 'uv'])
    || !strings(g.discoveredAnomalyIds) || !strings(g.missedAnomalyIds) || !strings(g.newAchievementIds)
    || !(g.activeAnomalyId === null || text(g.activeAnomalyId, 200))
    || (anomalyIds && g.activeAnomalyId !== null && !anomalyIds.includes(g.activeAnomalyId))) return null;
  for (const key of ['taskCompleted', 'coffeeDrunkOnFloor', 'vendingUsedOnFloor', 'fingerprintScannedOnFloor', 'hasAnomaly', 'stressShieldActive', 'phoneRinging', 'phoneAnsweredOnFloor', 'lockerLootedOnFloor', 'sidakActive']) if (typeof g[key] !== 'boolean') return null;
  for (const key of ['cameraBattery', 'photosTaken', 'anomalyPhotosCaptured', 'overtimeBonusRp', 'speedBuffRemainingSec', 'falseAlarms', 'correctDecisions', 'wrongDecisions', 'revisionsCompleted', 'coffeesConsumed', 'totalFloorsVisited', 'correctStreak', 'bestStreak', 'sidakWarningSec']) if (!finite(g[key], 0)) return null;
  if (g.hasAnomaly !== (g.activeAnomalyId !== null) || !Array.isArray(g.history) || !strings(g.activePerks) || !strings(g.unlockedBadges)) return null;
  const team = g.team, crisis = g.crisis, investigation = g.investigation;
  if (!object(team) || team.floor !== g.floor || !object(team.requests)
    || !['sari', 'raka', 'bayu'].every((id) => oneOf(team.requests[id], ['available', 'active', 'ready', 'completed']))
    || !strings(team.completedKeys) || !finite(team.completedCount, 0) || !finite(team.morale, 0, 100)
    || !finite(team.totalBonusRp, 0) || !(team.carriedItem === null || text(team.carriedItem))) return null;
  if (!object(crisis) || crisis.floor !== g.floor || !Array.isArray(crisis.handledFloors) || !crisis.handledFloors.every(floor)
    || !Array.isArray(crisis.history) || !finite(crisis.resolvedCount, 0) || !finite(crisis.failedCount, 0)
    || !strings(crisis.supportUsed) || !finite(crisis.totalBonusRp, 0) || !finite(crisis.totalSpentRp, 0)
    || typeof crisis.practiceCompleted !== 'boolean') return null;
  if (crisis.active !== null && (!object(crisis.active) || !oneOf(crisis.active.id, ['payroll', 'pitch', 'power'])
    || crisis.active.floor !== g.floor || !text(crisis.active.key) || !text(crisis.active.puzzleSeed)
    || !oneOf(crisis.active.stage, ['briefing', 'fieldwork']) || !finite(crisis.active.remainingSec, 0, 70)
    || !finite(crisis.active.stationIndex, 0, 1) || typeof crisis.active.practice !== 'boolean')) return null;
  if (crisis.scheduled !== null && (!object(crisis.scheduled) || !oneOf(crisis.scheduled.id, ['payroll', 'pitch', 'power']) || !finite(crisis.scheduled.delaySec, 0, 26) || !text(crisis.scheduled.puzzleSeed))) return null;
  if (!object(investigation) || !Array.isArray(investigation.collected) || investigation.collected.length > 4
    || !investigation.collected.every((id: unknown) => oneOf(id, ['memo', 'server_log', 'ledger', 'master_tape']))
    || !oneOf(investigation.decision, ['undecided', 'protect', 'expose']) || typeof investigation.vaultUnlocked !== 'boolean'
    || typeof investigation.completed !== 'boolean' || !finite(investigation.wrongCodes, 0)) return null;
  const nw = value.nightwatch, p = value.power, security = value.security;
  if (!object(nw) || nw.floor !== g.floor || !oneOf(nw.status, ['idle', 'active', 'ready', 'completed'])
    || !object(nw.crew) || !['mira', 'anton', 'tia'].every((id) => oneOf(nw.crew[id], ['waiting', 'evacuating', 'holding', 'safe']))
    || !(nw.hiddenAt === null || text(nw.hiddenAt, 100)) || !Array.isArray(nw.rewardedFloors) || !nw.rewardedFloors.every(floor)
    || !strings(nw.rescuedKeys) || !finite(nw.totalRescued, 0) || !finite(nw.totalBonusRp, 0) || !finite(nw.caughtCount, 0)
    || !object(nw.threat) || !oneOf(nw.threat.mode, ['dormant', 'grace', 'patrol', 'investigate', 'chase', 'cooldown'])) return null;
  for (const key of ['patrolIndex', 'alert', 'graceSec', 'memorySec', 'cooldownSec', 'investigateSec', 'blockedSec', 'noiseRemainingSec', 'noiseStrength']) if (!finite(nw.threat[key], 0)) return null;
  const variant = normalizeShiftVariation(nw.variant);
  if (nw.variant !== undefined && (!variant || variant.floor !== g.floor || variant.seed !== g.challengeSeed.slice(0, 80))) return null;
  if (!Number.isInteger(nw.threat.patrolIndex) || nw.threat.patrolIndex >= (variant?.patrolPoints.length ?? NIGHTWATCH_PATROL_POINTS.length)
    || !finite(nw.threat.alert, 0, 1)) return null;
  for (const key of ['target', 'lastSeen', 'noiseTarget']) if (nw.threat[key] !== null && !point(nw.threat[key])) return null;
  if (nw.threat.searchPoints !== undefined || nw.threat.searchIndex !== undefined || nw.threat.searchRemainingSec !== undefined) {
    if (!Array.isArray(nw.threat.searchPoints) || nw.threat.searchPoints.length > 4 || !nw.threat.searchPoints.every(point)
      || !Number.isInteger(nw.threat.searchIndex) || !finite(nw.threat.searchIndex, 0, nw.threat.searchPoints.length)
      || !finite(nw.threat.searchRemainingSec, 0, 7)) return null;
  }
  const actors = value.actors;
  const actorPoint = (entry: unknown) => point(entry) && object(entry) && finite(entry.yaw);
  if (!object(actors) || actors.version !== 1 || actors.variantKey !== (variant?.key ?? 'default')
    || !object(actors.crew) || !['mira', 'anton', 'tia'].every((id) => actorPoint(actors.crew[id])) || !actorPoint(actors.enemy)) return null;
  if (!powerRecord(p) || p.floor !== g.floor || p.activePuzzle !== null || !object(p.history) || !Object.values(p.history).every(powerRecord)
    || !finite(p.totalRepairs, 0) || !finite(p.totalBonusRp, 0)) return null;
  if (!object(security) || security.floor !== g.floor || !oneOf(security.cameraId, ['hrd', 'creative', 'lounge', 'hall_west', 'hall_east', 'east_wing', 'west_hall', 'genset'])
    || !finite(security.remainingCalls, 0, 3) || !finite(security.cooldownSec, 0, 12) || !finite(security.totalCalls, 0)
    || !object(security.history) || !Object.values(security.history).every((entry) => object(entry) && finite(entry.used, 0, 3) && finite(entry.cooldownSec, 0, 12))) return null;
  if (!Array.isArray(value.doors) || value.doors.length < 10 || value.doors.length > ROOM_DOORS.length
    || new Set(value.doors.map((door: any) => door?.id)).size !== value.doors.length
    || !value.doors.every((door: any) => object(door) && ROOM_DOORS.some((definition) => definition.id === door.id) && typeof door.open === 'boolean' && typeof door.blocked === 'boolean' && finite(door.amount, 0, 1))) return null;
  for (const key of ['elapsed', 'simulationElapsed', 'penalties', 'bossPassedCount', 'heartbeatTimer', 'nightwatchAudioSec']) if (!finite(t[key], 0)) return null;
  for (const key of ['emfBeepTimer', 'phoneRingTimer']) if (!finite(t[key])) return null;
  for (const key of ['blackoutDelay', 'blackoutRemaining', 'sidakDelay', 'sidakGrace', 'floorSeedNonce']) if (!finite(t[key])) return null;
  if (!finite(t.minSanity, 0, 100) || !strings(t.runUsedAnomalyIds) || !Array.isArray(t.masDikaTalkFloors) || !t.masDikaTalkFloors.every(floor)
    || typeof t.photoBonusClaimed !== 'boolean' || typeof t.sidakPenaltyApplied !== 'boolean' || typeof t.bossRestart !== 'boolean'
    || !oneOf(t.hiddenFlashlight, [null, 'off', 'normal', 'uv'])) return null;
  if (nw.hiddenAt !== null && (nw.status !== 'active' || !NIGHTWATCH_HIDE_SPOTS.some((spot) => spot.id === nw.hiddenAt)
    || t.hiddenFlashlight === null || g.flashlightMode !== 'off')) return null;
  if (nw.hiddenAt === null && t.hiddenFlashlight !== null) return null;
  const normalized = JSON.parse(JSON.stringify(value)) as RunCheckpoint;
  if (variant) normalized.nightwatch.variant = variant;
  const padPowerCooldowns = (record: { cooldowns?: Record<string, number> } | undefined) => {
    if (record?.cooldowns && record.cooldowns.west === undefined) record.cooldowns.west = 0;
  };
  padPowerCooldowns(normalized.power);
  Object.values(normalized.power.history ?? {}).forEach((entry) => padPowerCooldowns(entry));
  const doorMap = new Map(normalized.doors.map((door) => [door.id, door]));
  normalized.doors = ROOM_DOORS.map((definition) => doorMap.get(definition.id) ?? {
    id: definition.id, open: Boolean(definition.initiallyOpen), amount: definition.initiallyOpen ? 1 : 0, blocked: false,
  });
  return normalized;
}

export function readCheckpoint(storage: CheckpointStorage, anomalyIds?: string[]): RunCheckpoint | null {
  try { const raw = storage.getItem(CHECKPOINT_KEY); return raw && raw.length <= MAX_BYTES ? normalizeCheckpoint(JSON.parse(raw), anomalyIds) : null; }
  catch { return null; }
}
export function writeCheckpoint(storage: CheckpointStorage, checkpoint: RunCheckpoint): boolean {
  try { const raw = JSON.stringify(checkpoint); if (raw.length > MAX_BYTES || !normalizeCheckpoint(checkpoint)) return false; storage.setItem(CHECKPOINT_KEY, raw); return true; }
  catch { return false; }
}
export function clearCheckpoint(storage: CheckpointStorage): boolean {
  try { storage.removeItem(CHECKPOINT_KEY); return true; }
  catch {
    try { storage.setItem(CHECKPOINT_KEY, 'null'); return true; } catch { return false; }
  }
}
