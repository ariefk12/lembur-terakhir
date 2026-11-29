import { gameStorage } from './game-storage';
import { DEMO_STORAGE_PREFIX, IS_DEMO } from './demo-config';
import { deletePhotoFromIdb, getCachedIdbPhoto, hydrateIdbPhotoCache, mirrorPhotoToIdb } from './album-idb';
import type { CapturedPhoto } from './types';
import type { CheckpointStorage } from './checkpoint';
export const ALBUM_KEY = 'lembur_terakhir_album_v21';
export const ALBUM_BACKUP_KEY = ALBUM_KEY + '_backup';
export const ALBUM_IMAGE_PREFIX = 'lembur_terakhir_album_image_v21:';
export const ALBUM_LIMITS = { entries: 120, images: 24, totalImageChars: 900_000, singleImageChars: 110_000, connections: 64 } as const;
export interface AlbumContext { runId: string; room: string; anomalyId?: string; capturedAt?: number }
export interface AlbumEvidence {
  id: string; kind: 'photo' | 'clue' | 'note'; runId: string; room: string; title: string; note: string;
  capturedAt: number; timestamp: string; floor: number; hasAnomaly: boolean; anomalyId?: string;
  pinned: boolean; imageRemoved?: boolean; noteSource?: 'game' | 'player'; defaultTitle?: true;
}
export interface AlbumConnection { id: string; from: string; to: string; label: string; defaultLabel?: true }
export interface AlbumState { version: 1; sequence: number; evidence: AlbumEvidence[]; connections: AlbumConnection[] }
export interface AlbumPhoto extends AlbumEvidence { imageDataUrl: string; imageAvailable: boolean }
export interface AlbumWriteResult { ok: boolean; id: string | null; imageStored: boolean; warning?: string; evictedImageIds: string[] }
const fresh = (): AlbumState => ({ version: 1, sequence: 0, evidence: [], connections: [] });
const SAVE_WARNING = 'Album belum dapat disimpan. Progres misi tetap terpisah dari gambar.';
export const ALBUM_CONFLICT_WARNING = 'Album berubah di tab lain. Periksa perubahan lalu coba lagi.';
const albumLock = (IS_DEMO ? DEMO_STORAGE_PREFIX : '') + ALBUM_KEY;
const DELETE_IMAGE_WARNING = 'Gambar belum dapat dihapus.';
const DELETE_NOTE_WARNING = 'Catatan pribadi belum dapat dihapus. Coba lagi.';
const CAPACITY_WARNING = 'Batas catatan album tercapai. Hapus catatan pribadi yang tidak diperlukan atau kosongkan gambar dan catatan foto lama. Progres misi tetap aman.';
const IMAGE_WARNING = 'Catatan foto tersimpan, tetapi gambarnya belum tersimpan karena batas penyimpanan. Bukti misi tetap tercatat.';
const EVICTION_WARNING = 'Gambar lama yang tidak disematkan dikosongkan untuk memberi ruang. Catatan dan progresnya tetap ada.';
const TRIM_WARNING = 'Foto baru tersimpan, tetapi sebagian gambar lama belum dapat dikosongkan.';
const cut = (value: unknown, length: number) => typeof value === 'string' ? value.trim().slice(0, length) : '';
const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
export const isPhotoImageDataUrl = (value: unknown): value is string => typeof value === 'string' && /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=\r\n]+$/.test(value);
const isImage = (value: unknown): value is string => typeof value === 'string' && value.length <= ALBUM_LIMITS.singleImageChars && isPhotoImageDataUrl(value);
export function isAlbumImageEntry(key: string, value: unknown): boolean {
  return key.startsWith(ALBUM_IMAGE_PREFIX)
    && /^photo-[\da-f]{1,8}-[\da-f]{1,8}$/.test(key.slice(ALBUM_IMAGE_PREFIX.length))
    && isImage(value);
}
const hash = (value: string) => { let n = 2166136261; for (let i = 0; i < value.length; i++) n = Math.imul(n ^ value.charCodeAt(i), 16777619); return (n >>> 0).toString(16); };
const photoId = (runId: string, context: AlbumContext, photo: CapturedPhoto, image: string) =>
  `photo-${hash(runId)}-${hash((context.anomalyId || 'environment') + '|' + photo.hasAnomaly + '|' + hash(image))}`;
export function albumClueId(runId: string, key: string): string {
  return `clue-${hash(runId)}-${hash(key)}`;
}
export function normalizeAlbum(raw: unknown): AlbumState | null {
  if (!raw || typeof raw !== 'object') return null; const state = raw as AlbumState;
  if (state.version !== 1 || !Number.isSafeInteger(state.sequence) || state.sequence < 0 || !Array.isArray(state.evidence) || state.evidence.length > ALBUM_LIMITS.entries
    || !Array.isArray(state.connections) || state.connections.length > ALBUM_LIMITS.connections) return null;
  const ids = new Set<string>();
  for (const e of state.evidence) {
    if (!e || !['photo', 'clue', 'note'].includes(e.kind) || !e.id || typeof e.id !== 'string' || e.id.length > 180 || ids.has(e.id)
      || typeof e.runId !== 'string' || e.runId.length > 100 || typeof e.room !== 'string' || e.room.length > 100 || typeof e.title !== 'string' || e.title.length > 160
      || typeof e.note !== 'string' || e.note.length > 1200 || !Number.isFinite(e.capturedAt) || e.capturedAt < 0 || typeof e.timestamp !== 'string' || e.timestamp.length > 60
      || !Number.isFinite(e.floor) || typeof e.hasAnomaly !== 'boolean' || typeof e.pinned !== 'boolean'
      || !(e.anomalyId === undefined || typeof e.anomalyId === 'string' && e.anomalyId.length < 200)
      || !(e.noteSource === undefined || e.noteSource === 'game' || e.noteSource === 'player')
      || !(e.defaultTitle === undefined || e.defaultTitle === true)
      || !(e.imageRemoved === undefined || typeof e.imageRemoved === 'boolean')) return null;
    ids.add(e.id);
  }
  const edges = new Set<string>();
  for (const link of state.connections) {
    if (!link || typeof link.id !== 'string' || link.id.length > 180 || edges.has(link.id) || !ids.has(link.from) || !ids.has(link.to) || link.from === link.to
      || !(link.defaultLabel === undefined || link.defaultLabel === true) || typeof link.label !== 'string' || link.label.length > 160) return null; edges.add(link.id);
  }
  return copy(state);
}

function decodeIndex(raw: string | null): AlbumState | null {
  try { return raw && raw.length <= 260_000 ? normalizeAlbum(JSON.parse(raw)) : null; }
  catch { return null; }
}

interface AlbumRevision {
  primary: string | null;
  recovery?: string | null;
}

const sameRecord = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

/** Images are kept outside checkpoints. Removing an image never removes mission flags or rewards. */
export class InvestigationAlbumStore {
  private state: AlbumState = fresh();
  private revision: AlbumRevision = { primary: null, recovery: null };
  lastWarning = '';
  constructor(private storage: CheckpointStorage = gameStorage) {
    if (storage === gameStorage) hydrateIdbPhotoCache();
    this.reload();
  }
  reload(): void {
    this.state = fresh();
    for (const key of [ALBUM_KEY, ALBUM_BACKUP_KEY]) try {
      const normalized = decodeIndex(this.storage.getItem(key));
      if (normalized) { this.state = normalized; return; }
    } catch { /* another valid index/empty state remains usable */ }
  }
  /** Serialize game mutations across tabs. Injected fixture storage stays synchronous. */
  write<T>(operation: () => T): T | Promise<T> {
    if (this.storage !== gameStorage || typeof navigator === 'undefined') return operation();
    try {
      const locks = navigator.locks;
      if (locks) {
        let started = false;
        return locks.request(albumLock, () => {
          started = true;
          return operation();
        }).catch(error => {
          if (started) throw error;
          return operation();
        });
      }
    } catch { /* Continue with the index and payload checks where Web Locks are unavailable. */ }
    return operation();
  }
  recentClues(runId: string): AlbumEvidence[] {
    return this.state.evidence.filter(e => e.runId === runId && e.kind === 'clue').sort((a,b) => a.capturedAt - b.capturedAt);
  }
  hasClue(id: string, runId: string): boolean {
    return this.state.evidence.some(e => e.kind === 'clue' && e.id === id && e.runId === runId);
  }
  snapshot(): AlbumState { return copy(this.state); }
  list(runId?: string): AlbumPhoto[] {
    return this.state.evidence.filter(e => !runId || e.runId === runId).map(e => ({ ...copy(e), imageDataUrl: this.readImage(e.id), imageAvailable: !!this.readImage(e.id) }));
  }
  photosForRun(runId: string): CapturedPhoto[] {
    return this.list(runId).filter(e => e.kind === 'photo' && e.imageAvailable).map(e => ({ floor: e.floor, timestamp: e.timestamp, imageDataUrl: e.imageDataUrl, hasAnomaly: e.hasAnomaly, anomalyTitle: e.hasAnomaly ? e.title : undefined }));
  }
  get(id: string): AlbumPhoto | null { return this.list().find(e => e.id === id) ?? null; }
  private readImage(id: string): string {
    try {
      const image = this.storage.getItem(ALBUM_IMAGE_PREFIX + id);
      if (isImage(image)) return image;
      if (this.storage === gameStorage) {
        const entry = this.state.evidence.find((e) => e.id === id);
        if (entry && !entry.imageRemoved) {
          const cached = getCachedIdbPhoto(id);
          if (isImage(cached)) return cached;
        }
      }
      return '';
    } catch { return ''; }
  }
  private beginMutation(): boolean {
    this.lastWarning = '';
    try {
      const primary = this.storage.getItem(ALBUM_KEY);
      const current = decodeIndex(primary);
      if (current) {
        this.revision = { primary };
        this.state = current;
        return true;
      }
      const recovery = this.storage.getItem(ALBUM_BACKUP_KEY);
      const fallback = decodeIndex(recovery);
      if (fallback || (primary === null && recovery === null)) {
        this.revision = { primary, recovery };
        this.state = fallback ?? fresh();
        return true;
      }
    } catch { /* Preserve the known state if the durable index cannot be read safely. */ }
    this.lastWarning = SAVE_WARNING;
    return false;
  }
  private indexUnchanged(): boolean {
    const { primary, recovery } = this.revision;
    return this.storage.getItem(ALBUM_KEY) === primary
      && (recovery === undefined || this.storage.getItem(ALBUM_BACKUP_KEY) === recovery);
  }
  private conflict(): false {
    this.lastWarning = ALBUM_CONFLICT_WARNING;
    return false;
  }
  private checkRevision(): boolean {
    if (this.indexUnchanged()) return true;
    this.reload();
    return this.conflict();
  }
  private persist(next: AlbumState): boolean {
    try {
      if (!this.checkRevision()) return false;
      if (this.revision.recovery === undefined && this.revision.primary !== null) {
        this.storage.setItem(ALBUM_BACKUP_KEY, this.revision.primary);
        if (!this.checkRevision()) return false;
      }
      const primary = JSON.stringify(next);
      this.storage.setItem(ALBUM_KEY, primary);
      this.revision = { primary };
      this.state = next;
      return true;
    } catch { this.lastWarning = SAVE_WARNING; return false; }
  }
  private nextId(prefix: string): string { return `${prefix}-${Date.now().toString(36)}-${this.state.sequence + 1}`; }
  private makeRoom(next: AlbumState): void {
    while (next.evidence.length >= ALBUM_LIMITS.entries) {
      const victim = next.evidence.find(e => {
        if (e.kind !== 'photo' || e.pinned || e.note || !e.imageRemoved || next.connections.some(c => c.from === e.id || c.to === e.id)) return false;
        // A recovered index can predate the image write. Verify the payload before pruning its record.
        try { return !isImage(this.storage.getItem(ALBUM_IMAGE_PREFIX + e.id)); }
        catch { return false; }
      });
      if (!victim) break;
      next.evidence = next.evidence.filter(e => e.id !== victim.id);
    }
  }
  private planEvictions(charsNeeded: number, exclude: string): { id: string; image: string }[] | null {
    let total = charsNeeded;
    const images: { entry: AlbumEvidence; image: string }[] = [];
    try {
      for (const entry of this.state.evidence) {
        if (entry.kind !== 'photo' || entry.id === exclude) continue;
        const image = this.storage.getItem(ALBUM_IMAGE_PREFIX + entry.id);
        if (!isImage(image)) continue;
        total += image.length;
        images.push({ entry, image });
      }
    } catch { return null; }

    const victims: { id: string; image: string }[] = [];
    for (const { entry, image } of images.sort((a, b) => a.entry.capturedAt - b.entry.capturedAt)) {
      if (total <= ALBUM_LIMITS.totalImageChars && images.length - victims.length < ALBUM_LIMITS.images) break;
      if (entry.pinned) continue;
      victims.push({ id: entry.id, image });
      total -= image.length;
    }
    return total <= ALBUM_LIMITS.totalImageChars && images.length - victims.length < ALBUM_LIMITS.images ? victims : null;
  }
  private removeCurrentImage(id: string, image: string | null): boolean {
    const key = ALBUM_IMAGE_PREFIX + id;
    if (!this.checkRevision()) return false;
    if (this.storage.getItem(key) !== image) return this.conflict();
    if (!this.checkRevision()) return false;
    this.storage.removeItem(key);
    return true;
  }
  private unavailablePhoto(warning: string, id: string | null = null): AlbumWriteResult {
    this.lastWarning = warning;
    return { ok: id !== null, id, imageStored: false, warning, evictedImageIds: [] };
  }
  add(photo: CapturedPhoto, context: AlbumContext, identityImage = photo.imageDataUrl): AlbumWriteResult {
    if (!this.beginMutation()) return this.unavailablePhoto(this.lastWarning);
    return this.addCurrent(photo, context, identityImage);
  }
  private addCurrent(photo: CapturedPhoto, context: AlbumContext, identityImage: string): AlbumWriteResult {
    const runId = cut(context.runId, 100);
    if (!runId) return this.unavailablePhoto('Perjalanan foto belum diketahui.');
    const original = typeof photo.imageDataUrl === 'string' ? photo.imageDataUrl : '';
    const id = photoId(runId, context, photo, typeof identityImage === 'string' ? identityImage : original);
    const duplicate = this.state.evidence.find(e => e.id === id && e.runId === runId);
    const key = ALBUM_IMAGE_PREFIX + id;
    let existingImage: string | null;
    try { existingImage = this.storage.getItem(key); }
    catch { return this.unavailablePhoto(SAVE_WARNING); }
    if (duplicate && isImage(existingImage)) return { ok: true, id, imageStored: true, evictedImageIds: [] };

    const next = copy(this.state);
    const needsRoom = !duplicate && next.evidence.length >= ALBUM_LIMITS.entries;
    if (!duplicate) {
      this.makeRoom(next);
      if (next.evidence.length >= ALBUM_LIMITS.entries) return this.unavailablePhoto(CAPACITY_WARNING);
      next.sequence++;
      next.evidence.push({ id, kind: 'photo', runId, room: cut(context.room, 100),
        title: cut(photo.anomalyTitle, 160) || (photo.hasAnomaly ? 'Penampakan terdokumentasi' : 'Foto lingkungan'), note: '',
        capturedAt: Number.isFinite(context.capturedAt) ? Math.max(0, context.capturedAt!) : Date.now(),
        timestamp: cut(photo.timestamp, 60), floor: Number.isFinite(photo.floor) ? photo.floor : 13,
        hasAnomaly: photo.hasAnomaly === true, anomalyId: cut(context.anomalyId, 190) || undefined, pinned: false, imageRemoved: true });
    }

    const hasImage = isImage(original);
    // A photo at the metadata limit only replaces an old record once its new image can be indexed.
    const staged = !needsRoom || !hasImage;
    if (staged && !duplicate && !this.persist(next)) return this.unavailablePhoto(this.lastWarning);
    if (!hasImage) return this.unavailablePhoto(IMAGE_WARNING, id);

    const admittedImage = isImage(existingImage) ? existingImage : original;
    const victims = this.planEvictions(admittedImage.length, id);
    if (!victims) return this.unavailablePhoto(staged ? IMAGE_WARNING : SAVE_WARNING, staged ? id : null);
    const ownsImage = existingImage === null;
    try {
      // Native quota can be tighter than the album limit. Keep the old images until admission succeeds.
      if (!this.checkRevision() || this.storage.getItem(key) !== existingImage || (!ownsImage && !isImage(existingImage))) {
        return this.unavailablePhoto(ALBUM_CONFLICT_WARNING, staged ? id : null);
      }
      if (ownsImage) this.storage.setItem(key, original);
    } catch {
      return this.unavailablePhoto(staged ? IMAGE_WARNING : SAVE_WARNING, staged ? id : null);
    }

    const admitted = copy(next);
    admitted.evidence.find(e => e.id === id)!.imageRemoved = false;
    const planned = new Set(victims.map(victim => victim.id));
    for (const entry of admitted.evidence) {
      if (planned.has(entry.id)) entry.imageRemoved = true;
    }
    if (!this.persist(admitted)) {
      if (!ownsImage || this.lastWarning === ALBUM_CONFLICT_WARNING) return this.unavailablePhoto(this.lastWarning, staged ? id : null);
      try { this.removeCurrentImage(id, original); } catch {
        // A staged record can still show the bytes if storage also refuses to roll back the image.
        if (staged && this.readImage(id)) return { ok: true, id, imageStored: true, warning: SAVE_WARNING, evictedImageIds: [] };
      }
      return this.unavailablePhoto(this.lastWarning, staged ? id : null);
    }

    const evicted: string[] = [];
    for (const victim of victims) {
      try { if (!this.removeCurrentImage(victim.id, victim.image)) break; }
      catch { break; }
      evicted.push(victim.id);
    }
    let warning: string | undefined;
    if (evicted.length < victims.length) {
      if (this.lastWarning !== ALBUM_CONFLICT_WARNING) {
        const retained = new Set(victims.slice(evicted.length).map(victim => victim.id));
        const corrected = copy(this.state);
        for (const entry of corrected.evidence) {
          if (retained.has(entry.id)) entry.imageRemoved = false;
        }
        this.persist(corrected);
      }
      warning = TRIM_WARNING;
    } else if (evicted.length) {
      warning = EVICTION_WARNING;
    }
    if (warning) this.lastWarning = warning;
    if (this.storage === gameStorage) {
      mirrorPhotoToIdb(id, admittedImage);
      for (const victimId of evicted) deletePhotoFromIdb(victimId);
    }
    return { ok: true, id, imageStored: true, warning, evictedImageIds: evicted };
  }
  async savePhoto(photo: CapturedPhoto, context: AlbumContext): Promise<AlbumWriteResult> {
    const source = photo.imageDataUrl;
    if (isImage(source) || !isPhotoImageDataUrl(source)) return this.write(() => this.add(photo, context));

    const runId = cut(context.runId, 100);
    if (!runId) return this.unavailablePhoto('Perjalanan foto belum diketahui.');
    const id = photoId(runId, context, photo, source);
    // Keep metadata during decode when doing so does not replace another record.
    const staged = await this.write(() => {
      if (!this.beginMutation()) return this.unavailablePhoto(this.lastWarning);
      if (this.state.evidence.length < ALBUM_LIMITS.entries || this.state.evidence.some(e => e.id === id && e.runId === runId)) {
        return this.addCurrent({ ...photo, imageDataUrl: '' }, context, source);
      }
    });
    if (staged && (!staged.ok || staged.imageStored)) return staged;
    const imageDataUrl = await compressAlbumImage(source);
    if (!imageDataUrl) return staged ?? this.unavailablePhoto(CAPACITY_WARNING);
    return this.write(() => {
      if (!this.beginMutation()) return this.unavailablePhoto(this.lastWarning);
      if (staged && !this.state.evidence.some(entry => entry.id === id)) return this.unavailablePhoto(ALBUM_CONFLICT_WARNING);
      return this.addCurrent({ ...photo, imageDataUrl }, context, source);
    });
  }
  upsertClue(input: { id: string; runId: string; title: string; body: string; room?: string; timestamp?: string }): boolean {
    if (!this.beginMutation()) return false;
    const id = albumClueId(input.runId, input.id), next = copy(this.state), existing = next.evidence.find(e => e.id === id);
    const body = cut(input.body, 1200);
    if (existing) {
      // Earlier versions stored edits and original clue text in the same field.
      if (existing.noteSource === 'game' || (!existing.noteSource && existing.note === body)) {
        existing.note = body; existing.noteSource = 'game';
      }
      existing.title = cut(input.title, 160);
      return this.persist(next);
    }
    this.makeRoom(next); if (next.evidence.length >= ALBUM_LIMITS.entries) return false;
    next.sequence++; next.evidence.push({ id, kind: 'clue', runId: cut(input.runId, 100), title: cut(input.title, 160), note: body, noteSource: 'game', room: cut(input.room, 100), timestamp: cut(input.timestamp, 60), capturedAt: Date.now(), floor: 0, hasAnomaly: false, pinned: false }); return this.persist(next);
  }
  addNote(text: string, runId = '', title = ''): string | null {
    const note = cut(text, 1200);
    if (!note || !this.beginMutation()) return null;
    const next = copy(this.state);
    this.makeRoom(next);
    if (next.evidence.length >= ALBUM_LIMITS.entries) {
      this.lastWarning = CAPACITY_WARNING;
      return null;
    }
    const id = this.nextId('note'), heading = cut(title, 160);
    next.sequence++;
    next.evidence.push({ id, kind: 'note', runId: cut(runId, 100), room: '', title: heading || 'Catatan penyelidikan',
      defaultTitle: !heading || undefined, note, capturedAt: Date.now(), timestamp: '', floor: 0, hasAnomaly: false, pinned: true });
    if (!this.persist(next)) return null;
    if (this.lastWarning === SAVE_WARNING || this.lastWarning === CAPACITY_WARNING) this.lastWarning = '';
    return id;
  }
  setNote(id: string, note: string, source: 'player' | 'game' = 'player',
    reviewed: Pick<AlbumEvidence, 'note' | 'noteSource'> | undefined = this.state.evidence.find(e => e.id === id)): boolean {
    if (!this.beginMutation()) return false;
    const next = copy(this.state), entry = next.evidence.find(e => e.id === id);
    if (!entry || !reviewed) return this.conflict();
    const value = cut(note, 1200);
    if (source === 'player' && (entry.note !== reviewed.note || entry.noteSource !== reviewed.noteSource)) return this.conflict();
    if (source === 'game' && (entry.noteSource === 'player' || (!entry.noteSource && entry.note && entry.note !== value))) return true;
    entry.note = value; entry.noteSource = source;
    return this.persist(next);
  }
  togglePinned(id: string, reviewed = this.state.evidence.find(e => e.id === id)?.pinned): boolean {
    if (!this.beginMutation()) return false;
    const next = copy(this.state), entry = next.evidence.find(e => e.id === id);
    if (!entry || reviewed === undefined || entry.pinned !== reviewed) return this.conflict();
    entry.pinned = !reviewed;
    return this.persist(next);
  }
  deletePhoto(id: string, reviewedImage?: string): boolean {
    const reviewed = this.state.evidence.find(e => e.id === id && e.kind === 'photo');
    if (!this.beginMutation()) return false;
    const previous = this.state;
    const photo = previous.evidence.find(e => e.id === id && e.kind === 'photo');
    if (reviewed && (!photo || photo.runId !== reviewed.runId || photo.capturedAt !== reviewed.capturedAt)) return this.conflict();
    if (!photo) {
      this.lastWarning = DELETE_IMAGE_WARNING;
      return false;
    }
    let image: string | null;
    try { image = this.storage.getItem(ALBUM_IMAGE_PREFIX + id); }
    catch { this.lastWarning = DELETE_IMAGE_WARNING; return false; }
    if (reviewedImage !== undefined && (image ?? '') !== reviewedImage) return this.conflict();
    const pending = copy(previous);
    pending.evidence.find(e => e.id === id)!.imageRemoved = true;
    if (!this.persist(pending)) {
      if (this.lastWarning !== ALBUM_CONFLICT_WARNING) this.lastWarning = DELETE_IMAGE_WARNING;
      return false;
    }

    try {
      if (this.removeCurrentImage(id, image)) return true;
    } catch {
      this.lastWarning = DELETE_IMAGE_WARNING;
    }
    try {
      // Leave a newer index alone. A retained payload remains visible if repair is refused.
      if (this.indexUnchanged()) {
        if (photo.imageRemoved && this.readImage(id)) photo.imageRemoved = false;
        this.state = previous;
        this.storage.setItem(ALBUM_KEY, JSON.stringify(previous));
      }
    } catch { /* Keep the last readable evidence and payload. */ }
    return false;
  }
  deleteEvidence(id: string, reviewed = this.state): boolean {
    const note = reviewed.evidence.find(e => e.id === id && e.kind === 'note');
    if (!note || !this.beginMutation()) return false;
    const linked = (state: AlbumState) => state.connections.filter(c => c.from === id || c.to === id);
    if (!sameRecord(note, this.state.evidence.find(e => e.id === id)) || !sameRecord(linked(reviewed), linked(this.state))) {
      return this.conflict();
    }
    const next = copy(this.state);
    next.evidence = next.evidence.filter(e => e.id !== id);
    next.connections = next.connections.filter(c => c.from !== id && c.to !== id);
    if (!this.persist(next)) {
      if (this.lastWarning !== ALBUM_CONFLICT_WARNING) this.lastWarning = DELETE_NOTE_WARNING;
      return false;
    }
    if (this.lastWarning === DELETE_NOTE_WARNING || this.lastWarning === SAVE_WARNING) this.lastWarning = '';
    return true;
  }
  connect(from: string, to: string, label = ''): boolean {
    return this.saveConnection(from, to, label).ok;
  }
  saveConnection(from: string, to: string, label = '', reviewed = this.state.connections): { ok: true } | { ok: false; message: string } {
    if (!this.beginMutation()) return { ok: false, message: 'Hubungan belum tersimpan. Coba simpan lagi.' };
    if (!this.state.evidence.some(e => e.id === from) || !this.state.evidence.some(e => e.id === to)) {
      return { ok: false, message: 'Bukti yang dipilih tidak tersedia. Buka kembali papan dan pilih dua bukti dari album.' };
    }
    if (from === to) return { ok: false, message: 'Pilih dua bukti yang berbeda.' };
    const id = `link-${hash([from, to].sort().join('|'))}`, next = copy(this.state), existing = next.connections.find(link => link.id === id);
    if (!sameRecord(existing, reviewed.find(link => link.id === id))) {
      this.conflict();
      return { ok: false, message: this.lastWarning };
    }
    const custom = cut(label, 160);
    const connection = { id, from, to, label: custom || 'Terhubung', defaultLabel: custom ? undefined : true as const };
    if (existing) Object.assign(existing, connection);
    else {
      if (next.connections.length >= ALBUM_LIMITS.connections) {
        return { ok: false, message: 'Batas hubungan bukti tercapai. Hapus satu hubungan sebelum menambah yang baru.' };
      }
      next.connections.push(connection);
    }
    if (!this.persist(next)) return { ok: false,
      message: this.lastWarning === ALBUM_CONFLICT_WARNING ? this.lastWarning : 'Hubungan belum tersimpan. Coba simpan lagi.' };
    if (this.lastWarning === SAVE_WARNING) this.lastWarning = '';
    return { ok: true };
  }
  removeConnection(id: string, reviewed = this.state.connections.find(c => c.id === id)): boolean {
    if (!this.beginMutation()) return false;
    const next = copy(this.state);
    if (!reviewed || !sameRecord(reviewed, next.connections.find(c => c.id === id))) return this.conflict();
    next.connections = next.connections.filter(c => c.id !== id);
    return this.persist(next);
  }
}

/** Bounded JPEG copies avoid filling local storage with full-resolution canvas captures. */
export async function compressAlbumImage(source: string): Promise<string> {
  if (!/^data:image\/(?:jpeg|png|webp);base64,/.test(source) || source.length > 4_000_000) return '';
  if (typeof document === 'undefined' || typeof Image === 'undefined') return isImage(source) ? source : '';
  try {
    const image = new Image(); image.src = source;
    await new Promise<void>((resolve, reject) => { if (image.complete && image.naturalWidth) { resolve(); return; } image.onload = () => resolve(); image.onerror = reject; });
    const canvas = document.createElement('canvas'), scale = Math.min(1, 640 / image.naturalWidth, 480 / image.naturalHeight); canvas.width = Math.max(1, Math.round(image.naturalWidth * scale)); canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const ctx = canvas.getContext('2d'); if (!ctx) return isImage(source) ? source : '';
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    for (const quality of [.55, .4, .25]) { const result = canvas.toDataURL('image/jpeg', quality); if (isImage(result)) return result; }
    return '';
  } catch { return isImage(source) ? source : ''; }
}
