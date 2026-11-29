import { version as BUILD_VERSION } from '../package.json';
import { normalizeHotelCase, hotelObjective } from './hotel-case';
import {normalizeBaggageCase,baggageObjective} from './baggage-case';
import {pendingStop,readJourney} from './journey-progress';
import { checkpointSummary } from './checkpoint-summary';
import {normalizeTerminalState,terminalObjective} from './terminal-chapter';
import {normalizeBusState,busObjective,busLocation} from './bus-chapter';
import {normalizeOutdoor,outdoorObjective} from './outdoor-chapter';
import { gameStorage, updateStorage } from './game-storage';
import { CHECKPOINT_KEY, normalizeCheckpoint, type RunCheckpoint, type CheckpointStorage } from './checkpoint';
import { getRoomAt, ROOM_DEFINITIONS, type RoomId } from './rooms';
import { normalizeEpisode, episodeObjective, episodeVariant } from './episode';

export type SaveSlotId = 1 | 2 | 3;
export const SAVE_SLOT_IDS: readonly SaveSlotId[] = [1, 2, 3];
export const SAVE_SLOTS_KEY = 'lembur_terakhir_slots_v21';
export const SAVE_REWARDS_KEY = 'lembur_terakhir_reward_claims_v21';
export const slotStorageKey = (id: SaveSlotId, backup = false) => `lembur_terakhir_slot_${id}_v21${backup ? '_backup' : ''}`;
export interface SaveSlotMeta {
  id: SaveSlotId; label: string; active: boolean; status: 'empty' | 'ready' | 'backup' | 'corrupt';
  savedAt: number | null; runId: string | null; buildVersion: string; playerName: string;
  seed: string; roomId: RoomId | null; roomName: string; objective: string; episode: boolean;
  lastChange: string; nextAction: string; hasBackup: boolean; backupSavedAt: number | null;kind:'episode'|'classic'|'bus'|'terminal'|'baggage'|'hotel';chapterTitle:string;
}
interface SlotEnvelope { version: 1; buildVersion: string; checksum: string; checkpoint: RunCheckpoint }
interface SlotIndex { version: 1; active: SaveSlotId; migrated: boolean }
type Claims = Record<string, { at: number; keys: string[] }>;
export interface SlotReadOptions { profileStamp?: string; anomalyIds?: string[]; allowBackup?: boolean; backupOnly?: boolean }
export interface SlotContents { readonly primary: string | null; readonly backup: string | null }
export const sameSlotContents = (current: SlotContents | null, reviewed: SlotContents): boolean =>
  current !== null && current.primary === reviewed.primary && current.backup === reviewed.backup;
export interface SaveSlotOptions { buildVersion?: string; validate?: (raw: unknown, anomalyIds?: string[]) => RunCheckpoint | null }
const isSlot = (id: unknown): id is SaveSlotId => id === 1 || id === 2 || id === 3;
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const checksum = (raw: string) => { let h = 2166136261; for (let i = 0; i < raw.length; i++) h = Math.imul(h ^ raw.charCodeAt(i), 16777619); return `${raw.length}:${(h >>> 0).toString(16)}`; };
const safeKey = (value: unknown) => typeof value === 'string' && value.length > 0 && value.length <= 240 && !['__proto__', 'constructor', 'prototype'].includes(value);

export function decodeSlotEnvelope(
  raw: string | null,
  validate: NonNullable<SaveSlotOptions['validate']> = normalizeCheckpoint,
  anomalyIds?: string[],
): SlotEnvelope | null {
  if (!raw || raw.length > 340_000) return null;
  try {
    const parsed = JSON.parse(raw) as SlotEnvelope;
    if (parsed?.version !== 1 || typeof parsed.buildVersion !== 'string' || parsed.buildVersion.length > 40
      || typeof parsed.checksum !== 'string' || checksum(JSON.stringify(parsed.checkpoint)) !== parsed.checksum) return null;
    const checkpoint = validate(parsed.checkpoint, anomalyIds);
    return checkpoint ? { ...parsed, checkpoint } : null;
  } catch { return null; }
}

/** Three independent snapshots; profile finances always remain owned by the current profile. */
export class SaveSlotStore {
  lastError = '';
  private index: SlotIndex = { version: 1, active: 1, migrated: false };
  private validate: NonNullable<SaveSlotOptions['validate']>;
  private version: string;
  constructor(private storage: CheckpointStorage = gameStorage, options: SaveSlotOptions = {}) {
    this.validate = options.validate ?? normalizeCheckpoint;
    this.version = options.buildVersion ?? BUILD_VERSION;
    try { const raw = JSON.parse(storage.getItem(SAVE_SLOTS_KEY) || 'null');
      if (raw?.version === 1 && isSlot(raw.active)) this.index = { version: 1, active: raw.active, migrated: raw.migrated === true };
    } catch { this.lastError = 'Indeks slot belum dapat dibaca; isi slot tetap diperiksa satu per satu.'; }
  }
  get activeId(): SaveSlotId { return this.index.active; }
  getActive(): SaveSlotId { return this.activeId; }
  private persistIndex(index: SlotIndex): boolean {
    try { this.storage.setItem(SAVE_SLOTS_KEY, JSON.stringify(index)); this.index = index; return true; }
    catch { this.lastError = 'Penyimpanan perangkat penuh atau tidak tersedia.'; return false; }
  }
  select(id: SaveSlotId): boolean {
    if (!isSlot(id)) return false;
    return this.persistIndex({ ...this.index, active: id });
  }
  private commitActiveSlot(id: SaveSlotId, changes: Record<string, string | null>): void {
    const index: SlotIndex = { ...this.index, active: id };
    updateStorage(this.storage, { ...changes, [SAVE_SLOTS_KEY]: JSON.stringify(index) });
    this.index = index;
  }
  private envelope(id: SaveSlotId, backup = false, anomalyIds?: string[]): SlotEnvelope | null {
    try {
      return decodeSlotEnvelope(this.storage.getItem(slotStorageKey(id, backup)), this.validate, anomalyIds);
    } catch { return null; }
  }
  private encode(cp: RunCheckpoint, version = this.version): string {
    return JSON.stringify({ version: 1, buildVersion: version, checksum: checksum(JSON.stringify(cp)), checkpoint: cp } satisfies SlotEnvelope);
  }
  read(id: SaveSlotId = this.activeId, options: SlotReadOptions = {}): RunCheckpoint | null {
    if (!isSlot(id)) return null;
    const envelope = options.backupOnly ? this.envelope(id, true, options.anomalyIds) : this.envelope(id, false, options.anomalyIds) ?? (options.allowBackup === false ? null : this.envelope(id, true, options.anomalyIds));
    if (!envelope) return null;
    const cp = clone(envelope.checkpoint);
    // A slot never credits/restores the wallet; the loading pipeline synchronizes the live profile.
    if (options.profileStamp !== undefined) cp.profileStamp = options.profileStamp;
    return cp;
  }
  activate(id: SaveSlotId, options: SlotReadOptions = {}): RunCheckpoint | null {
    const cp = this.read(id, options); if (!cp) { this.lastError = 'Slot tidak mempunyai simpanan yang dapat dimuat.'; return null; }
    try { this.commitActiveSlot(id, { [CHECKPOINT_KEY]: JSON.stringify(cp) }); return cp; }
    catch { this.lastError = 'Slot aman, tetapi simpanan aktif belum dapat ditulis.'; return null; }
  }
  contents(id: SaveSlotId): SlotContents | null {
    try {
      return { primary: this.storage.getItem(slotStorageKey(id)), backup: this.storage.getItem(slotStorageKey(id, true)) };
    } catch { return null; }
  }
  list(): SaveSlotMeta[] {
    return SAVE_SLOT_IDS.map(id => this.describe(id));
  }
  describe(id: SaveSlotId, contents = this.contents(id)): SaveSlotMeta {
    const primary = contents ? decodeSlotEnvelope(contents.primary, this.validate) : this.envelope(id);
    const backup = contents ? decodeSlotEnvelope(contents.backup, this.validate) : this.envelope(id, true);
    const found = primary ?? backup;
    const any = contents !== null && (contents.primary !== null || contents.backup !== null);
    const cp = found?.checkpoint, episode = cp ? normalizeEpisode(cp.extras.episode,!cp.extras.replay) : null, outdoor=normalizeOutdoor(cp?.extras.outdoor);
    const savedBus=normalizeBusState(cp?.extras.bus), savedTerminal=normalizeTerminalState(cp?.extras.terminal);
    const bus=savedBus?.active ? savedBus : null, terminal=savedTerminal?.active ? savedTerminal : null;
    const stop=pendingStop(readJourney(cp?.extras.journey),savedBus,savedTerminal);
    const baggage=normalizeBaggageCase(cp?.extras.baggage);
    const hotel = normalizeHotelCase(cp?.extras.hotel);
    const activeHotel = hotel?.active ? hotel : null;
    const activeBaggage=baggage?.active?baggage:null;
    const summary = cp ? checkpointSummary(cp) : null;
    const roomId = cp ? getRoomAt(cp.game.playerPos.x, cp.game.playerPos.z) : null;
    return { id, label: `Slot ${id}`, active: id === this.activeId,
      status: primary ? 'ready' : backup ? 'backup' : any ? 'corrupt' : 'empty', savedAt: cp?.savedAt ?? null,
      kind:stop ? (stop==='bus'?'bus':'terminal') : activeHotel?'hotel':activeBaggage?'baggage':terminal?'terminal':bus?'bus':episode?.enabled?'episode':'classic',chapterTitle:summary?.chapterTitle ?? 'Belum ada perjalanan',
      lastChange: summary?.lastChange ?? '', nextAction: summary?.nextAction ?? '',
      runId: cp?.runId ?? null, buildVersion: found?.buildVersion ?? '', playerName: cp?.config.playerName ?? '',
      seed: activeHotel?.seed??activeBaggage?.seed??terminal?.seed??bus?.seed??cp?.game.challengeSeed ?? '', roomId:stop||activeHotel||activeBaggage||bus||terminal?null:roomId, roomName: summary?.roomName ?? (terminal?`Terminal · ${terminal.era==='past'?'Sebelum tutup':'Menjelang subuh'}`:bus&&cp?({bus:'Interior Bus Malam',warung:'Warung Persinggahan',depo:'Depo Trayek'}[busLocation(cp.game.playerPos)]):ROOM_DEFINITIONS.find(r => r.id === roomId)?.name ?? ''),
      objective: stop && summary ? summary.nextAction : activeHotel?hotelObjective(activeHotel).title:activeBaggage?baggageObjective(activeBaggage).title:terminal?terminalObjective(terminal).title:bus?busObjective(bus).title:cp?.extras.finale ? 'Lobi pagi · selesaikan serah terima' : outdoor.active ? outdoorObjective(outdoor).title : episode?.enabled ? (episode.campaignLength===50 && summary ? summary.nextAction : episodeObjective(episode).title) : cp ? `Shift klasik · lantai ${cp.game.floor}` : 'Belum ada perjalanan',
      episode: !!stop||!!activeHotel||!!activeBaggage||!!terminal||!!bus||episode?.enabled === true, hasBackup: !!backup, backupSavedAt: backup?.checkpoint.savedAt ?? null };
  }
  write(checkpoint: RunCheckpoint, id: SaveSlotId = this.activeId): boolean {
    return this.saveSnapshot(checkpoint, id);
  }
  private saveSnapshot(checkpoint: RunCheckpoint, id: SaveSlotId, migratedIndex?: SlotIndex): boolean {
    this.lastError = ''; if (!isSlot(id)) return false;
    const cp = this.validate(checkpoint); if (!cp || JSON.stringify(cp).length > 300_000) { this.lastError = 'Checkpoint tidak valid; simpanan sebelumnya dipertahankan.'; return false; }
    try {
      // Seed monotonic reward claims before a backup could permit replaying an earlier stage.
      if (!this.seedRewardClaims(cp)) return false;
      const previous = this.envelope(id);
      const changes: Record<string, string | null> = { [slotStorageKey(id)]: this.encode(cp) };
      if (previous) {
        changes[slotStorageKey(id, true)] = previous.checkpoint.runId === cp.runId
          ? this.encode(previous.checkpoint, previous.buildVersion) : null;
      }
      if (id === this.activeId || migratedIndex) changes[CHECKPOINT_KEY] = JSON.stringify(cp);
      if (migratedIndex) changes[SAVE_SLOTS_KEY] = JSON.stringify(migratedIndex);
      updateStorage(this.storage, changes);
      if (migratedIndex) this.index = migratedIndex;
      return true;
    } catch { this.lastError = 'Checkpoint baru belum tersimpan. Simpanan atau cadangan sebelumnya tetap tersedia.'; return false; }
  }
  recover(id: SaveSlotId, options: SlotReadOptions = {}, reviewed?: SlotContents): RunCheckpoint | null {
    const contents = this.contents(id);
    if (reviewed && !sameSlotContents(contents, reviewed)) { this.lastError = 'Isi slot sudah berubah.'; return null; }
    const backup = decodeSlotEnvelope(contents?.backup ?? null, this.validate, options.anomalyIds); if (!backup) { this.lastError = 'Tidak ada cadangan valid untuk slot ini.'; return null; }
    const cp = clone(backup.checkpoint); if (options.profileStamp !== undefined) cp.profileStamp = options.profileStamp;
    try {
      this.commitActiveSlot(id, {
        [slotStorageKey(id)]: this.encode(cp, backup.buildVersion),
        [CHECKPOINT_KEY]: JSON.stringify(cp),
      });
      return cp;
    } catch { this.lastError = 'Cadangan masih aman, tetapi pemulihan belum dapat ditulis.'; return null; }
  }
  clear(id: SaveSlotId = this.activeId): boolean {
    if (!isSlot(id)) return false;
    try {
      const changes: Record<string, string | null> = { [slotStorageKey(id)]: null, [slotStorageKey(id, true)]: null };
      if (id === this.activeId) changes[CHECKPOINT_KEY] = null;
      updateStorage(this.storage, changes);
      return true;
    } catch { this.lastError = 'Slot belum dapat dikosongkan.'; return false; }
  }
  createNew(id: SaveSlotId, confirmOverwrite = false, reviewed?: SlotContents): { ok: boolean; needsOverwrite: boolean } {
    if (!isSlot(id)) return { ok: false, needsOverwrite: false };
    const contents = this.contents(id);
    if (!contents) { this.lastError = 'Slot belum dapat disiapkan untuk perjalanan baru.'; return { ok: false, needsOverwrite: false }; }
    if ((reviewed && !sameSlotContents(contents, reviewed)) ||
        (!confirmOverwrite && (contents.primary !== null || contents.backup !== null))) return { ok: false, needsOverwrite: true };
    try {
      this.commitActiveSlot(id, { [slotStorageKey(id)]: null, [slotStorageKey(id, true)]: null, [CHECKPOINT_KEY]: null });
    } catch {
      this.lastError = 'Slot belum dapat disiapkan untuk perjalanan baru.';
      return { ok: false, needsOverwrite: false };
    }
    return { ok: true, needsOverwrite: false };
  }
  migrateLegacy(): { imported: boolean; slot: SaveSlotId | null } {
    if (this.index.migrated) return { imported: false, slot: null };
    try {
      const raw = this.storage.getItem(CHECKPOINT_KEY), cp = raw && raw.length <= 300_000 ? this.validate(JSON.parse(raw)) : null;
      if (!cp) {
        this.persistIndex({ ...this.index, migrated: true });
        return { imported: false, slot: null };
      }
      const existing = this.list().find(slot => slot.runId === cp.runId);
      if (existing) {
        const saved = this.persistIndex({ ...this.index, active: existing.id, migrated: true });
        return { imported: false, slot: saved ? existing.id : null };
      }
      const empty = this.list().find(slot => slot.status === 'empty'); if (!empty) return { imported: false, slot: null };
      const index = { ...this.index, active: empty.id, migrated: true };
      const imported = this.saveSnapshot(cp, empty.id, index);
      return { imported, slot: imported ? empty.id : null };
    } catch { this.lastError = 'Simpanan lama belum dapat dipindahkan; data aslinya dipertahankan.'; return { imported: false, slot: null }; }
  }
  private rewardClaims(): Claims | null {
    let present=false;
    for(const key of [SAVE_REWARDS_KEY,SAVE_REWARDS_KEY+'_backup'])try {
      const raw = this.storage.getItem(key); if(!raw)continue;present=true;if(raw.length>240_000)continue;
      const value = JSON.parse(raw), claims: Claims = Object.create(null);
      if (value?.version !== 1 || !value.runs || typeof value.runs !== 'object' || Array.isArray(value.runs)) continue;
      let valid = true;
      for (const [run, row] of Object.entries(value.runs) as Array<[string, { at: number; keys: string[] }]>) {
        if (!safeKey(run) || !Number.isFinite(row?.at) || !Array.isArray(row.keys) || row.keys.length > 256 || !row.keys.every(safeKey)) {
          valid = false;
          break;
        }
        claims[run] = { at: row.at, keys: [...new Set(row.keys)] };
      }
      if (valid) return claims;
    } catch { present=true; }
    if(present){this.lastError='Catatan hadiah rusak; kredit ulang dihentikan sampai catatan dipulihkan.';return null;}return Object.create(null) as Claims;
  }
  private writeClaims(claims: Claims): boolean {
    try {
      const protectedRuns = new Set(this.list().map(slot => slot.runId).filter(Boolean));
      for (const id of SAVE_SLOT_IDS) { const backup = this.envelope(id, true); if (backup) protectedRuns.add(backup.checkpoint.runId); }
      const all = Object.keys(claims).sort((a, b) => claims[b].at - claims[a].at);
      for (const run of all.slice(200)) if (!protectedRuns.has(run)) delete claims[run];
      const encoded=JSON.stringify({version:1,runs:claims});
      // Both reward copies contain the newest watermark, unlike gameplay snapshots.
      updateStorage(this.storage, { [SAVE_REWARDS_KEY + '_backup']: encoded, [SAVE_REWARDS_KEY]: encoded });
      return true;
    } catch { this.lastError = 'Pencatatan hadiah belum tersimpan; hadiah tidak dikreditkan ulang.'; return false; }
  }
  /** Call before crediting money. Recovering an older snapshot does not reset these claims. */
  claimReward(runId: string, key: string): boolean {
    if (!safeKey(runId) || !safeKey(key)) return false;
    const claims = this.rewardClaims();if(!claims)return false;const row = claims[runId] ?? { at: Date.now(), keys: [] };
    if (row.keys.includes(key) || row.keys.length >= 256) return false;
    row.keys.push(key); row.at = Date.now(); claims[runId] = row; return this.writeClaims(claims);
  }
  private seedRewardClaims(cp: RunCheckpoint): boolean {
    const episode = normalizeEpisode(cp.extras.episode,!cp.extras.replay); if (!episode?.enabled) return true;
    const keys: string[] = [], variant = episodeVariant(episode.seed);
    const add = (condition: boolean, action: string, station = action) => { if (condition) keys.push(`action:${action}:${station}`); };
    add(episode.register, 'register'); add(episode.powered, 'install'); add(episode.card, 'witness', variant.witnessId);
    add(episode.tape, 'tape'); add(episode.report, 'report'); add(episode.named, 'name'); add(episode.antenna, 'tune'); add(episode.finished, 'depart');
    episode.photos.forEach(id => keys.push(`photo:${id}`));
    if (cp.telemetry.photoBonusClaimed) keys.push(`photo-bonus:${cp.game.totalFloorsVisited}`);
    for (const [id, status] of Object.entries(episode.crew)) if (status === 'safe') keys.push(`crew-safe:${id}`);
    const outdoor=normalizeOutdoor(cp.extras.outdoor);if(outdoor.pass)keys.push('outdoor:pass');if(outdoor.gate)keys.push('outdoor:gate');if(outdoor.finished)keys.push('outdoor:board');
    if (!keys.length) return true;
    const claims = this.rewardClaims();if(!claims)return false;const row = claims[cp.runId] ?? { at: cp.savedAt, keys: [] };
    const merged = [...new Set([...row.keys, ...keys])];
    if (merged.length === row.keys.length && claims[cp.runId]) return true;
    claims[cp.runId] = { at: cp.savedAt, keys: merged.slice(0, 256) }; return this.writeClaims(claims);
  }
}
