import type { NightwatchState } from './nightwatch';
import type { RoomId } from './rooms';

export type SecurityCameraId = 'hrd' | 'creative' | 'lounge' | 'hall_west' | 'hall_east' | 'east_wing' | 'west_hall' | 'genset';

export interface SecurityCameraDef {
  id: SecurityCameraId;
  name: string;
  room: RoomId;
  position: { x: number; y: number; z: number };
  lookAt: { x: number; y: number; z: number };
  speaker: { x: number; z: number };
}

export const SECURITY_CAMERAS: SecurityCameraDef[] = [
  {
    id: 'hrd', name: 'CCTV Ruang HRD', room: 'hrd',
    position: { x: 10.55, y: 3.05, z: -15.85 }, lookAt: { x: 12.9, y: 1.1, z: -19.3 },
    speaker: { x: 10.9, z: -16.2 },
  },
  {
    id: 'creative', name: 'CCTV Studio Creative', room: 'creative',
    position: { x: 25.65, y: 3.05, z: -15.9 }, lookAt: { x: 23.5, y: 1, z: -20.2 },
    speaker: { x: 25.2, z: -16.35 },
  },
  {
    id: 'lounge', name: 'CCTV Ruang Istirahat', room: 'lounge',
    position: { x: 31.15, y: 3.05, z: -11.35 }, lookAt: { x: 29.8, y: 1.1, z: -7.9 },
    speaker: { x: 30.25, z: -11.25 },
  },
  {
    id: 'hall_west', name: 'CCTV Lorong Utara', room: 'north_hall',
    position: { x: 10.65, y: 3.05, z: -14.6 }, lookAt: { x: 18.5, y: 1.3, z: -13.6 },
    speaker: { x: 11.1, z: -13.1 },
  },
  {
    id: 'hall_east', name: 'CCTV Koridor Timur', room: 'north_hall',
    position: { x: 31.15, y: 3.05, z: -12.55 }, lookAt: { x: 24.5, y: 1.2, z: -13.6 },
    speaker: { x: 30.9, z: -13.6 },
  },
  {
    id: 'east_wing', name: 'CCTV Sayap Arsip', room: 'east_hall',
    position: { x: 22.7, y: 3.05, z: -8.35 }, lookAt: { x: 16.5, y: 1.25, z: -6.4 },
    speaker: { x: 22.3, z: -7.9 },
  },
  {
    id: 'west_hall', name: 'CCTV Koridor Barat', room: 'west_hall',
    position: { x: -9.0, y: 3.05, z: -14.6 }, lookAt: { x: 2.0, y: 1.25, z: -13.6 },
    speaker: { x: -8.4, z: -13.6 },
  },
  {
    id: 'genset', name: 'CCTV Ruang Genset', room: 'genset',
    position: { x: 22.8, y: 3.05, z: 9.0 }, lookAt: { x: 17.4, y: 1.15, z: 5.2 },
    speaker: { x: 22.2, z: 8.5 },
  },
];

export const SECURITY_CONSOLE = {
  id: 'security_console',
  position: { x: 6.5, z: -8.3 },
  radius: 1.9,
};

export interface SecurityState {
  floor: number;
  cameraId: SecurityCameraId;
  remainingCalls: number;
  cooldownSec: number;
  history: Record<string, { used: number; cooldownSec?: number }>;
  totalCalls: number;
}

export interface SecurityBroadcastEffect {
  cameraId: SecurityCameraId;
  position: { x: number; z: number };
  strength: number;
  message: string;
}

export function createSecurityState(): SecurityState {
  return {
    floor: 0, cameraId: 'hrd', remainingCalls: 3, cooldownSec: 0,
    history: {}, totalCalls: 0,
  };
}

export function beginSecurityFloor(state: SecurityState, floor: number): void {
  state.floor = floor;
  const history = state.history[String(floor)];
  const used = Math.max(0, Math.min(3, history?.used ?? 0));
  const cooldownSec = Math.max(0, history?.cooldownSec ?? 0);
  state.remainingCalls = 3 - used;
  state.cooldownSec = cooldownSec;
  state.history[String(floor)] = { used, cooldownSec };
}

export function selectSecurityCamera(state: SecurityState, id: SecurityCameraId): boolean {
  if (!SECURITY_CAMERAS.some((camera) => camera.id === id) || state.cameraId === id) return false;
  state.cameraId = id;
  return true;
}

export function tickSecurity(state: SecurityState, dt: number): void {
  if (!Number.isFinite(dt) || dt <= 0) return;
  state.cooldownSec = Math.max(0, state.cooldownSec - dt);
  const previous = state.history[String(state.floor)];
  state.history[String(state.floor)] = {
    used: previous?.used ?? 3 - state.remainingCalls,
    cooldownSec: state.cooldownSec,
  };
}

export function broadcastSecurity(
  state: SecurityState,
  nightwatch: NightwatchState
): SecurityBroadcastEffect | null {
  if (nightwatch.status !== 'active' || nightwatch.floor !== state.floor
    || state.remainingCalls <= 0 || state.cooldownSec > 0) return null;
  const camera = SECURITY_CAMERAS.find((candidate) => candidate.id === state.cameraId);
  const previous = state.history[String(state.floor)];
  if (!camera || (previous?.used ?? 0) >= 3 || (previous?.cooldownSec ?? 0) > 0) return null;

  const used = (previous?.used ?? 3 - state.remainingCalls) + 1;
  state.remainingCalls = 3 - used;
  state.cooldownSec = 12;
  state.history[String(state.floor)] = { used, cooldownSec: 12 };
  state.totalCalls += 1;
  return {
    cameraId: camera.id,
    position: { ...camera.speaker },
    strength: 18,
    message: `📢 Pengeras suara ${camera.name.replace('CCTV ', '')} aktif. Pengawas dapat menyelidiki sumber bunyi jika terdengar; pandangan langsung tetap lebih kuat daripada pengalih perhatian.`,
  };
}
