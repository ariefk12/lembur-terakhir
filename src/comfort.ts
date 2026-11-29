import { gameStorage } from './game-storage';
export const COMFORT_STORAGE_KEY = 'lembur_terakhir_comfort_v16';
export interface AudioVolumes { ambient: number; radio: number; effects: number }
export interface ComfortSettings {
  version: 1; touchButtonSize: 'standard' | 'large'; leftHanded: boolean;
  readingMode: 'auto' | 'manual'; patrolCamera:'auto'|'manual';
  textSize: 'standard' | 'large'; reducedEffects: boolean; batterySaver: boolean; audioCaptions: boolean;
  volumes: AudioVolumes;
}
export type ComfortPatch = Partial<Omit<ComfortSettings, 'version' | 'volumes'>> & { volumes?: Partial<AudioVolumes> };
export interface AudioCaption {
  kind: 'landing' | 'footstep' | 'knock' | 'door' | 'whisper' | 'laugh' | 'cloth' | 'ring' | 'applause' | 'typekey' | 'margin' | 'traySlide'; direction: 'depan' | 'belakang' | 'kiri' | 'kanan';
  distance: 'dekat' | 'jauh'; occluded: boolean;
}
export type FootstepSurface = 'tile' | 'carpet' | 'wood' | 'concrete' | 'metal';
export const DEFAULT_COMFORT_SETTINGS: Readonly<ComfortSettings> = {
  version: 1, touchButtonSize: 'standard', leftHanded: false, textSize: 'standard', readingMode: 'auto', patrolCamera:'auto',
  reducedEffects: false, batterySaver: false, audioCaptions: false, volumes: { ambient: 1, radio: 1, effects: 1 },
};
const object = (value: unknown): value is Record<string, unknown> => Boolean(value && typeof value === 'object' && !Array.isArray(value));
const volume = (value: unknown): number => typeof value === 'number' && Number.isFinite(value) ? Math.round(Math.max(0, Math.min(1, value)) * 100) / 100 : 1;
export function normalizeAudioVolumes(value: unknown): AudioVolumes {
  const input = object(value) ? value : {};
  return { ambient: volume(input.ambient), radio: volume(input.radio), effects: volume(input.effects) };
}
/** Missing v16 fields receive defaults; older game/checkpoint data is untouched. */
export function normalizeComfortSettings(value: unknown): ComfortSettings {
  const input = object(value) ? value : {};
  return { version: 1, touchButtonSize: input.touchButtonSize === 'large' ? 'large' : 'standard',
    patrolCamera:input.patrolCamera==='manual'?'manual':'auto',
    readingMode: input.readingMode === 'manual' ? 'manual' : 'auto',
    leftHanded: input.leftHanded === true, textSize: input.textSize === 'large' ? 'large' : 'standard',
    reducedEffects: input.reducedEffects === true, batterySaver: input.batterySaver === true, audioCaptions: input.audioCaptions === true,
    volumes: normalizeAudioVolumes(input.volumes) };
}
export function loadComfortSettings(storage?: Pick<Storage, 'getItem'>): ComfortSettings {
  try { const target = storage ?? gameStorage;
    return normalizeComfortSettings(JSON.parse(target?.getItem(COMFORT_STORAGE_KEY) || 'null'));
  } catch { return normalizeComfortSettings(null); }
}
export function mergeComfortPatch(base: ComfortPatch, patch: ComfortPatch): ComfortPatch {
  return { ...base, ...patch, volumes: { ...base.volumes, ...patch.volumes } };
}
export function saveComfortSettings(patch: ComfortPatch, storage: Pick<Storage, 'getItem' | 'setItem'> = gameStorage): ComfortSettings {
  const raw = storage.getItem(COMFORT_STORAGE_KEY);
  const current: unknown = raw === null ? {} : JSON.parse(raw);
  if (!object(current) || (current.version !== undefined && current.version !== 1)
    || (current.volumes !== undefined && !object(current.volumes))) {
    throw Error('Unreadable comfort settings');
  }
  const updated = { ...current, ...patch, version: 1, volumes: { ...current.volumes, ...patch.volumes } };
  storage.setItem(COMFORT_STORAGE_KEY, JSON.stringify(updated));
  return normalizeComfortSettings(updated);
}
export function getRoomSurface(room: string): FootstepSurface {
  if (['tile', 'carpet', 'wood', 'concrete', 'metal'].includes(room)) return room as FootstepSurface;
  if (['atrium','parking','loading','service_link','basement_hall','basement_control','basement_archive','rooftop','helipad','service_alley','street_gate','night_stop'].includes(room)) return 'concrete';
  if (room === 'server') return 'metal';
  if (room === 'director' || room === 'archive' || room === 'mushola') return 'wood';
  if (room === 'meeting' || room === 'lounge' || room === 'studio') return 'carpet';
  if (room === 'creative' || room === 'vault' || room === 'link' || room === 'storage' || room === 'genset' || room === 'nw_link') return 'concrete';
  return 'tile';
}
