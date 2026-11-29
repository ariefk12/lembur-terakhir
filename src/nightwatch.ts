import type { RoomId } from './rooms';
import { createShiftVariation } from './shift-variation';
import type { ShiftVariation } from './shift-variation';

export type NightwatchCrewId = 'mira' | 'anton' | 'tia';
export type NightwatchCrewStatus = 'waiting' | 'evacuating' | 'holding' | 'safe';
export type NightwatchStatus = 'idle' | 'active' | 'ready' | 'completed';
export type NightwatchThreatMode = 'dormant' | 'grace' | 'patrol' | 'investigate' | 'chase' | 'cooldown';

export interface NightwatchPoint { x: number; z: number }

export interface NightwatchCrewDef {
  id: NightwatchCrewId;
  name: string;
  role: string;
  room: RoomId;
  position: NightwatchPoint;
  safePosition: NightwatchPoint;
  color: number;
  intro: string;
}

export const NIGHTWATCH_CREW: NightwatchCrewDef[] = [
  {
    id: 'mira', name: 'Mira', role: 'HRD · Administrasi Shift', room: 'hrd',
    position: { x: 14.2, z: -17 }, safePosition: { x: 2.8, z: -6.2 },
    color: 0xb4a2b9,
    intro: 'Formulir pulang sudah selesai, tapi pengumuman gedung masih meminta semua orang tetap di tempat. Temani aku ke kantor utama. Kali ini aku ingin mendata siapa yang benar-benar sudah aman.',
  },
  {
    id: 'anton', name: 'Anton', role: 'Creative · Editor Malam', room: 'creative',
    position: { x: 23.5, z: -17.9 }, safePosition: { x: 3.6, z: -6.2 },
    color: 0xb49a71,
    intro: 'Render terakhir sudah kusimpan. Yang belum selesai cuma keberanian melewati koridor sendirian. Jalan pelan, ya; suara langkah tadi bukan dari speaker preview-ku.',
  },
  {
    id: 'tia', name: 'Tia', role: 'Operasional · Koordinator Piket', room: 'lounge',
    position: { x: 29.7, z: -9.1 }, safePosition: { x: 4.4, z: -6.2 },
    color: 0x8eafa4,
    intro: 'Aku menunggu kabar dari dua ruangan lain. Kalau jalur sudah bisa dilewati, antar aku sampai kantor utama. Tidak ada orang yang seharusnya jadi penunggu ruang istirahat.',
  },
];

export interface NightwatchHidingSpot {
  id: string;
  name: string;
  room: RoomId;
  position: NightwatchPoint;
}

export const NIGHTWATCH_HIDING_SPOTS: NightwatchHidingSpot[] = [
  { id: 'hrd_screen', name: 'Sekat Privasi HRD', room: 'hrd', position: { x: 11.2, z: -16.4 } },
  { id: 'creative_screen', name: 'Sekat Studio Creative', room: 'creative', position: { x: 25.2, z: -17.1 } },
  { id: 'lounge_locker', name: 'Sudut Loker Istirahat', room: 'lounge', position: { x: 30.5, z: -9.1 } },
  { id: 'mushola_screen', name: 'Sekat Mushola', room: 'mushola', position: { x: -5.85, z: -21.8 } },
  { id: 'storage_rack', name: 'Celah Rak Gudang ATK', room: 'storage', position: { x: 9.1, z: -18.8 } },
];

export const NIGHTWATCH_INTERCOM = {
  id: 'nightwatch_intercom',
  name: 'Interkom Evakuasi Jam Nol',
  position: { x: 4.2, z: -8.6 },
  radius: 1.8,
};

export const NIGHTWATCH_PATROL_POINTS: NightwatchPoint[] = [
  { x: 18, z: -13.6 }, { x: 29, z: -13.6 },
  { x: 21, z: -10.5 }, { x: 16, z: -6.5 },
  { x: 16.2, z: 5.2 }, { x: 16, z: -6.5 },
  { x: 21, z: -10.5 }, { x: 12.7, z: -13.6 },
  { x: 4.5, z: -13.6 }, { x: -4.5, z: -13.6 },
  { x: 4.5, z: -13.6 },
];
// Compatibility names shared with the physical scene builder.
export const NIGHTWATCH_HIDE_SPOTS = NIGHTWATCH_HIDING_SPOTS;
export const NIGHTWATCH_PATROL = NIGHTWATCH_PATROL_POINTS;

export interface NightwatchThreat {
  mode: NightwatchThreatMode;
  target: NightwatchPoint | null;
  patrolIndex: number;
  /** Detection telegraph, from 0 (unaware) to 1 (chasing). */
  alert: number;
  graceSec: number;
  memorySec: number;
  cooldownSec: number;
  investigateSec: number;
  /** Time stalled at a patrol waypoint; closed doors never get bypassed. */
  blockedSec: number;
  lastSeen: NightwatchPoint | null;
  noiseTarget: NightwatchPoint | null;
  noiseRemainingSec: number;
  /** Hearing radius in world metres, supplied by doors or sprinting. */
  noiseStrength: number;
  /** Optional v15 sweep; older saves and domain-only callers keep their old timing. */
  searchPoints?: NightwatchPoint[];
  searchIndex?: number;
  searchRemainingSec?: number;
}

export interface NightwatchState {
  variant?: ShiftVariation;
  floor: number;
  status: NightwatchStatus;
  crew: Record<NightwatchCrewId, NightwatchCrewStatus>;
  hiddenAt: string | null;
  threat: NightwatchThreat;
  rewardedFloors: number[];
  rescuedKeys: string[];
  totalRescued: number;
  totalBonusRp: number;
  caughtCount: number;
}

export interface NightwatchEffect {
  type: 'caught' | 'reward';
  message: string;
  bonusRp: number;
  sanityDelta: number;
  caffeineDelta: number;
}

export interface NightwatchPerception {
  player: NightwatchPoint;
  enemy: NightwatchPoint;
  canSeePlayer: boolean;
  distance: number;
  sprinting: boolean;
  moving: boolean;
  enemyBlocked?: boolean;
  /** Collision-validated nearby points, supplied by the physical navigation world. */
  searchPoints?: NightwatchPoint[];
}

const CREW_IDS: NightwatchCrewId[] = ['mira', 'anton', 'tia'];
const copyPoint = (point: NightwatchPoint): NightwatchPoint => ({ x: point.x, z: point.z });
const finitePoint = (point: NightwatchPoint): boolean => Number.isFinite(point.x) && Number.isFinite(point.z);
const distance = (a: NightwatchPoint, b: NightwatchPoint): number => Math.hypot(a.x - b.x, a.z - b.z);

export function getNightwatchCrew(state: Pick<NightwatchState, 'variant'>): NightwatchCrewDef[] {
  return NIGHTWATCH_CREW.map((person) => {
    const location = state.variant?.crewLocations[person.id];
    return location ? { ...person, room: location.room, position: { ...location.position } } : person;
  });
}

export function getNightwatchPatrol(state: Pick<NightwatchState, 'variant'>): NightwatchPoint[] {
  return state.variant?.patrolPoints ?? NIGHTWATCH_PATROL_POINTS;
}

export interface SupervisorProfile {
  id: 'watcher' | 'listener' | 'tracker'; name: string; description: string;
  visionDistance: number; alertRate: number; hearingMultiplier: number;
  memorySec: number; searchSec: number; patrolSpeed: number; investigateSpeed: number; chaseSpeed: number;
}
export const SUPERVISOR_PROFILES: SupervisorProfile[] = [
  { id: 'watcher', name: 'Penjaga', description: 'Menjaga jalur utama dengan langkah stabil. Reaksinya bertahap: putus pandangan dengan pintu atau dinding sebelum meter deteksi penuh.', visionDistance: 12, alertRate: .8, hearingMultiplier: .85, memorySec: 2.5, searchSec: 5, patrolSpeed: 1.85, investigateSpeed: 2, chaseSpeed: 2.45 },
  { id: 'listener', name: 'Pendengar', description: 'Lebih peka terhadap sprint dan pintu, tetapi jangkauan pandangnya lebih pendek. Jalan pelan; gunakan speaker untuk mengalihkan pemeriksaannya.', visionDistance: 9.5, alertRate: .65, hearingMultiplier: 1.3, memorySec: 2.3, searchSec: 4.5, patrolSpeed: 1.7, investigateSpeed: 2.2, chaseSpeed: 2.5 },
  { id: 'tracker', name: 'Penyisir', description: 'Menyisir lebih lama setelah kehilangan pandangan. Pindah dari jejak terakhir, tutup jalur bila perlu, lalu berlindung; ia tidak mengetahui tempat sembunyimu.', visionDistance: 11, alertRate: .8, hearingMultiplier: 1, memorySec: 3, searchSec: 7, patrolSpeed: 2, investigateSpeed: 1.95, chaseSpeed: 2.55 },
];
const LEGACY_SUPERVISOR: SupervisorProfile = { ...SUPERVISOR_PROFILES[0], alertRate: 1, hearingMultiplier: 1, memorySec: 3, searchSec: 7, patrolSpeed: 2, investigateSpeed: 2.15, chaseSpeed: 2.65 };
/** Existing floor preset provides identity; no shared RNG or additional checkpoint fields. */
export function getSupervisorProfile(state: Pick<NightwatchState, 'variant' | 'floor'>): SupervisorProfile {
  if (!state.variant) return LEGACY_SUPERVISOR;
  const key = `${state.variant.key}|supervisor-v16`; let value = 2166136261;
  for (let i = 0; i < key.length; i++) value = Math.imul(value ^ key.charCodeAt(i), 16777619);
  return SUPERVISOR_PROFILES[(value >>> 0) % SUPERVISOR_PROFILES.length];
}

function dormantThreat(): NightwatchThreat {
  return {
    mode: 'dormant', target: null, patrolIndex: 0, alert: 0,
    graceSec: 0, memorySec: 0, cooldownSec: 0, investigateSec: 0, blockedSec: 0,
    lastSeen: null, noiseTarget: null, noiseRemainingSec: 0, noiseStrength: 0,
  };
}

export function createNightwatchState(): NightwatchState {
  return {
    floor: 0, status: 'idle', crew: { mira: 'waiting', anton: 'waiting', tia: 'waiting' },
    hiddenAt: null, threat: dormantThreat(), rewardedFloors: [], rescuedKeys: [],
    totalRescued: 0, totalBonusRp: 0, caughtCount: 0,
  };
}

export function beginNightwatchFloor(state: NightwatchState, floor: number, seed?: string): void {
  state.variant = seed === undefined ? undefined : createShiftVariation(seed, floor);
  state.floor = floor;
  state.hiddenAt = null;
  state.threat = dormantThreat();
  const paid = state.rewardedFloors.includes(floor);
  for (const id of CREW_IDS) {
    state.crew[id] = paid || state.rescuedKeys.includes(`${floor}:${id}`) ? 'safe' : 'waiting';
  }
  state.status = paid ? 'completed' : CREW_IDS.every((id) => state.crew[id] === 'safe') ? 'ready' : 'idle';
}

export function startNightwatch(state: NightwatchState): boolean {
  if (state.status !== 'idle' || state.rewardedFloors.includes(state.floor)) return false;
  state.status = 'active';
  state.hiddenAt = null;
  state.threat = { ...dormantThreat(), mode: 'grace', graceSec: state.variant?.graceSec ?? 8 };
  return true;
}

export function recruitNightwatchCrew(state: NightwatchState, id: NightwatchCrewId): boolean {
  if (state.status !== 'active' || !CREW_IDS.includes(id) || state.crew[id] !== 'waiting') return false;
  state.crew[id] = 'evacuating';
  return true;
}

export function orderNightwatchCrew(
  state: NightwatchState,
  id: NightwatchCrewId,
  order: 'hold' | 'resume'
): boolean {
  if (state.status !== 'active' || !CREW_IDS.includes(id)) return false;
  if (order === 'hold' && state.crew[id] === 'evacuating') {
    state.crew[id] = 'holding';
    return true;
  }
  if (order === 'resume' && state.crew[id] === 'holding') {
    state.crew[id] = 'evacuating';
    return true;
  }
  return false;
}

export function markNightwatchSafe(state: NightwatchState, id: NightwatchCrewId, allowCompletion = true): boolean {
  if (state.status !== 'active' || !CREW_IDS.includes(id) || state.crew[id] !== 'evacuating') return false;
  state.crew[id] = 'safe';
  const key = `${state.floor}:${id}`;
  if (!state.rescuedKeys.includes(key)) {
    state.rescuedKeys.push(key);
    state.totalRescued += 1;
  }
  finishNightwatchIfSafe(state, allowCompletion);
  return true;
}

/** Optional extra objectives can keep the patrol active after the escorts arrive. */
export function finishNightwatchIfSafe(state: NightwatchState, allowCompletion = true): boolean {
  if (!allowCompletion || state.status !== 'active' || !CREW_IDS.every((id) => state.crew[id] === 'safe')) return false;
  state.status = 'ready';
  state.hiddenAt = null;
  state.threat = dormantThreat();
  return true;
}

/** Caller confirms an unfinished power challenge before resuming a revisited floor. */
export function resumeNightwatchForPower(state: NightwatchState): boolean {
  if ((state.status !== 'idle' && state.status !== 'ready') || state.rewardedFloors.includes(state.floor)) return false;
  if (state.status === 'ready' && !CREW_IDS.every((id) => state.crew[id] === 'safe')) return false;
  state.status = 'idle';
  return startNightwatch(state);
}

export function setNightwatchHiding(state: NightwatchState, id: string | null): boolean {
  if (state.status !== 'active' || state.hiddenAt === id) return false;
  if (id !== null && !NIGHTWATCH_HIDING_SPOTS.some((spot) => spot.id === id)) return false;
  state.hiddenAt = id;
  return true;
}

export function registerNightwatchNoise(state: NightwatchState, point: NightwatchPoint, strength: number): void {
  if (state.status !== 'active' || !finitePoint(point) || !Number.isFinite(strength) || strength <= 0) return;
  const radius = Math.min(18, strength * (state.variant?.noiseMultiplier ?? 1) * getSupervisorProfile(state).hearingMultiplier);
  const threat = state.threat;
  if (threat.noiseRemainingSec <= 0 || radius >= threat.noiseStrength) {
    threat.noiseTarget = copyPoint(point);
    threat.noiseStrength = radius;
    threat.noiseRemainingSec = 3.5;
  }
}

function resumePatrol(state: NightwatchState, enemy: NightwatchPoint): void {
  const threat = state.threat;
  threat.searchPoints = undefined; threat.searchIndex = undefined; threat.searchRemainingSec = undefined;
  const patrol = getNightwatchPatrol(state);
  threat.patrolIndex %= patrol.length;
  threat.mode = 'patrol';
  if (distance(enemy, patrol[threat.patrolIndex]) < 0.65) {
    threat.patrolIndex = (threat.patrolIndex + 1) % patrol.length;
  }
  threat.target = copyPoint(patrol[threat.patrolIndex]);
}

export function tickNightwatch(
  state: NightwatchState,
  dt: number,
  perception: NightwatchPerception
): NightwatchEffect | null {
  if (state.status !== 'active' || !Number.isFinite(dt) || dt <= 0
    || !finitePoint(perception.player) || !finitePoint(perception.enemy)
    || !Number.isFinite(perception.distance) || perception.distance < 0) return null;
  const threat = state.threat;
  const profile = getSupervisorProfile(state);
  let elapsed = dt;

  threat.noiseRemainingSec = Math.max(0, threat.noiseRemainingSec - dt);
  if (threat.noiseRemainingSec === 0) {
    threat.noiseTarget = null;
    threat.noiseStrength = 0;
  }
  if (threat.mode === 'grace') {
    const consumed = Math.min(elapsed, threat.graceSec);
    threat.graceSec -= consumed;
    elapsed -= consumed;
    if (threat.graceSec > 0) return null;
    resumePatrol(state, perception.enemy);
  } else if (threat.mode === 'cooldown') {
    const consumed = Math.min(elapsed, threat.cooldownSec);
    threat.cooldownSec -= consumed;
    elapsed -= consumed;
    if (threat.cooldownSec > 0) return null;
    resumePatrol(state, perception.enemy);
  }
  if (elapsed <= 0) return null;

  if (perception.moving && perception.sprinting && !state.hiddenAt) {
    registerNightwatchNoise(state, perception.player, 5.5);
  }
  const previousMode = threat.mode;
  const previousPatrolIndex = threat.patrolIndex;
  const visible = !state.hiddenAt && perception.canSeePlayer && perception.distance <= profile.visionDistance;
  if (visible) {
    threat.searchPoints = undefined; threat.searchIndex = undefined; threat.searchRemainingSec = undefined;
    threat.alert = Math.min(1, threat.alert + elapsed * profile.alertRate);
    threat.lastSeen = copyPoint(perception.player);
    threat.memorySec = profile.memorySec;
    threat.target = copyPoint(perception.player);
    threat.investigateSec = 4;
    threat.mode = threat.alert >= 1 || threat.mode === 'chase' ? 'chase' : 'investigate';
  } else {
    threat.alert = Math.max(0, threat.alert - elapsed * 0.8);
    if (threat.mode === 'chase' && threat.memorySec > 0) {
      threat.memorySec = Math.max(0, threat.memorySec - elapsed);
      threat.target = threat.lastSeen ? copyPoint(threat.lastSeen) : null;
      if (threat.memorySec === 0) {
        threat.mode = 'investigate';
        threat.investigateSec = 4;
        const points = perception.searchPoints?.filter(finitePoint).slice(0, 4);
        if (points?.length) {
          threat.searchPoints = points.map(copyPoint); threat.searchIndex = 0;
          threat.searchRemainingSec = profile.searchSec; threat.target = copyPoint(points[0]);
        }
      }
    } else if (threat.noiseTarget && threat.noiseRemainingSec > 0
      && distance(perception.enemy, threat.noiseTarget) <= threat.noiseStrength) {
      threat.mode = 'investigate';
      threat.searchPoints = undefined; threat.searchIndex = undefined; threat.searchRemainingSec = undefined;
      threat.target = copyPoint(threat.noiseTarget);
      threat.investigateSec = 4;
      threat.noiseTarget = null;
      threat.noiseRemainingSec = 0;
      threat.noiseStrength = 0;
    } else if (threat.mode === 'investigate' && (threat.searchRemainingSec ?? 0) > 0 && threat.searchPoints?.length) {
      threat.searchRemainingSec = Math.max(0, threat.searchRemainingSec! - elapsed);
      threat.investigateSec = threat.searchRemainingSec;
      const points = threat.searchPoints;
      let index = Math.max(0, Math.min(points.length - 1, threat.searchIndex ?? 0));
      if (!perception.enemyBlocked) threat.blockedSec = 0;
      if (distance(perception.enemy, points[index]) < .55 || perception.enemyBlocked) {
        threat.blockedSec = perception.enemyBlocked ? threat.blockedSec + elapsed : 0;
        if (!perception.enemyBlocked || threat.blockedSec >= 1.2) {
          index++; threat.blockedSec = 0;
        }
      }
      if (threat.searchRemainingSec === 0 || index >= points.length) resumePatrol(state, perception.enemy);
      else { threat.searchIndex = index; threat.target = copyPoint(points[index]); }
    } else if (threat.mode === 'investigate' && threat.investigateSec > 0) {
      threat.investigateSec = Math.max(0, threat.investigateSec - elapsed);
      if (threat.investigateSec === 0) resumePatrol(state, perception.enemy);
    } else {
      resumePatrol(state, perception.enemy);
    }
  }

  // An inaccessible patrol destination should not park the threat forever.
  // Try another waypoint after waiting, while leaving real collision intact.
  // Pursuit and sound investigation keep their target even behind a shut door.
  if (threat.mode === 'patrol' && previousMode === 'patrol'
    && threat.patrolIndex === previousPatrolIndex && perception.enemyBlocked === true) {
    threat.blockedSec += elapsed;
    if (threat.blockedSec >= 3) {
      const patrol = getNightwatchPatrol(state);
      threat.patrolIndex = (threat.patrolIndex + 1) % patrol.length;
      threat.target = copyPoint(patrol[threat.patrolIndex]);
      threat.blockedSec = 0;
    }
  } else if (!(threat.mode === 'investigate' && (threat.searchRemainingSec ?? 0) > 0)) {
    threat.blockedSec = 0;
  }

  // Line of sight is required even at close range, so an opaque closed door
  // or wall cannot inflict damage merely because the XZ distance is small.
  if (threat.mode === 'chase' && visible && perception.distance <= 0.8) {
    state.caughtCount += 1;
    state.threat = {
      ...dormantThreat(), mode: 'cooldown', cooldownSec: 10,
      target: copyPoint(getNightwatchPatrol(state)[0]),
    };
    return {
      type: 'caught', bonusRp: 0, sanityDelta: -18, caffeineDelta: -8,
      message: '🚨 Ketahuan Pengawas Jam Nol! −18 Kewarasan, −8 Kafein. Ia mundur 10 detik; gunakan waktu ini untuk mencari jalur atau tempat berlindung.',
    };
  }
  return null;
}

export function claimNightwatchReward(state: NightwatchState): NightwatchEffect | null {
  if (state.status !== 'ready' || !CREW_IDS.every((id) => state.crew[id] === 'safe')
    || state.rewardedFloors.includes(state.floor)) return null;
  state.rewardedFloors.push(state.floor);
  state.totalBonusRp += 45000;
  state.status = 'completed';
  state.hiddenAt = null;
  state.threat = dormantThreat();
  return {
    type: 'reward', bonusRp: 45000, sanityDelta: 8, caffeineDelta: 0,
    message: '🤝 Mira, Anton, dan Tia sudah tiba di kantor utama. Insentif evakuasi +Rp 45.000, +8 Kewarasan. Tidak ada yang ditinggal sendirian di sayap utara.',
  };
}

export function abandonNightwatch(state: NightwatchState): void {
  if (state.status !== 'active') return;
  state.status = 'idle';
  state.hiddenAt = null;
  state.threat = dormantThreat();
  for (const id of CREW_IDS) {
    if (state.crew[id] === 'evacuating' || state.crew[id] === 'holding') state.crew[id] = 'waiting';
  }
}
