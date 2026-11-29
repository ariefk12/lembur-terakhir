import { CHECKPOINT_KEY, normalizeCheckpoint, checkpointProfileStamp } from './checkpoint';
import { storageKeys, updateStorage } from './game-storage';
import { isAlbumImageEntry } from './investigation-album';
import { decodeSlotEnvelope, SAVE_SLOT_IDS, slotStorageKey } from './save-slots';
import type { PlayerProfile } from './types';
const PREFIX = 'lembur_terakhir_';
const PROFILE = 'lembur_terakhir_player_profile_v3';
export type SaveScope = 'full' | 'demo';
export function exportProgress(storage: Storage, scope: SaveScope = 'full', exportedAt = Date.now()): string {
  const entries: Record<string,string> = {};
  for (const key of storageKeys(storage)) {
    if (key.startsWith(PREFIX)) entries[key] = storage.getItem(key)!;
  }
  return JSON.stringify({game:'lembur-terakhir',version:1,scope,exportedAt,entries},null,2);
}
export function parseProgress(text: string, scope: SaveScope = 'full'): Record<string,string> {
  return parseProgressBackup(text, scope).entries;
}
export function parseProgressBackup(text: string, scope: SaveScope): { entries: Record<string,string>; exportedAt: number | null } {
  // Three primary/backup slot pairs and album images can exceed 2 MB together.
  if(text.length>12_000_000) throw Error('File terlalu besar.');
  const value=JSON.parse(text);
  if(value?.game!=='lembur-terakhir'||value.version!==1||!value.entries||typeof value.entries!=='object'||Array.isArray(value.entries))throw Error('Ini bukan cadangan Lembur Terakhir.');
  if ((value.scope ?? 'full') !== scope) throw Error('Cadangan demo dan permainan lengkap tidak bisa saling ditukar. Buka mode yang sesuai.');
  const entries=value.entries as Record<string,unknown>;
  const rows = Object.entries(entries);
  if (rows.length === 0 || rows.length > 128 || !rows.every(([key, val]) =>
    isAlbumImageEntry(key, val) || (
      /^lembur_terakhir_[a-zA-Z0-9_]{1,90}$/.test(key) && typeof val === 'string' && val.length < 1_500_000
    ))) throw Error('Isi cadangan tidak valid.');
  if(Object.prototype.hasOwnProperty.call(entries,PROFILE)) {
    const profile=JSON.parse(entries[PROFILE] as string);
    if(!profile||typeof profile!=='object'||!Number.isFinite(profile.walletRp)||profile.walletRp<0||!['achievements','ownedPerks','activePerks','unlockedBadges','unlockedEndings'].every(key=>Array.isArray(profile[key])&&profile[key].every((id:unknown)=>typeof id==='string')))throw Error('Profil cadangan tidak valid.');
    if(Object.prototype.hasOwnProperty.call(entries,CHECKPOINT_KEY)&&entries[CHECKPOINT_KEY]!=='null') {
      const checkpoint=normalizeCheckpoint(JSON.parse(entries[CHECKPOINT_KEY] as string));
      if(!checkpoint||checkpoint.profileStamp!==checkpointProfileStamp(profile as PlayerProfile))throw Error('Checkpoint dan profil tidak cocok.');
    }
  } else if(Object.prototype.hasOwnProperty.call(entries,CHECKPOINT_KEY)&&entries[CHECKPOINT_KEY]!=='null')throw Error('Profil pendamping checkpoint tidak ditemukan.');
  for (const id of SAVE_SLOT_IDS) {
    const copies = [entries[slotStorageKey(id)], entries[slotStorageKey(id, true)]]
      .filter((raw): raw is string => typeof raw === 'string');
    if (copies.length && !copies.some(raw => decodeSlotEnvelope(raw))) {
      throw Error(`Slot ${id} dan cadangannya tidak dapat dimuat. Pilih file cadangan lain.`);
    }
  }
  const timestamp = value.exportedAt;
  const exportedAt = typeof timestamp === 'number' && Number.isSafeInteger(timestamp) && Number.isFinite(new Date(timestamp).getTime())
    ? timestamp : null;
  return { entries: entries as Record<string,string>, exportedAt };
}
/** Restore only this game's keys, rolling back if storage refuses any write. */
export function importProgress(storage: Storage, entries: Record<string,string>, scope: SaveScope = 'full'): void {
  entries = parseProgress(JSON.stringify({game:'lembur-terakhir',version:1,scope,entries}), scope);
  const changes: Record<string, string | null> = { ...entries };
  for (const key of storageKeys(storage)) {
    if (key.startsWith(PREFIX) && !Object.prototype.hasOwnProperty.call(entries, key)) changes[key] = null;
  }
  updateStorage(storage, changes);
}
