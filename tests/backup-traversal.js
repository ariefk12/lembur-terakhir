import { createScopedStorage } from '../src/game-storage';
import { CHECKPOINT_KEY, checkpointProfileStamp } from '../src/checkpoint';
import { DEMO_STORAGE_PREFIX } from '../src/demo-config';
import { ALBUM_IMAGE_PREFIX } from '../src/investigation-album';
import { exportProgress, importProgress } from '../src/save-transfer';
import { checkpoint, profile } from './checkpoint-fixture.js';

function equal(actual, expected, label) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw Error(label + ': expected ' + JSON.stringify(expected) + ', got ' + JSON.stringify(actual));
}
const quality = 'lembur_terakhir_graphics_quality_v4';
const sorted = entries => Object.fromEntries(Object.entries(entries).sort(([a], [b]) => a.localeCompare(b)));
function gameEntries(count, walletRp) {
  const player = { ...profile, walletRp };
  const cp = checkpoint(100);
  cp.profileStamp = checkpointProfileStamp(player);
  const entries = {
    lembur_terakhir_player_profile_v3: JSON.stringify(player, null, 2) + '\r\n',
    [CHECKPOINT_KEY]: JSON.stringify(cp), [quality]: 'high', lembur_terakhir_comfort_v16: '{}',
  };
  for (let i = 0; i < count - 4; i++) entries[ALBUM_IMAGE_PREFIX + 'photo-a-' + i.toString(16)] = 'data:image/png;base64,AAAA';
  return entries;
}

// An indexed, in-memory Storage. Counts belong to the underlying origin, outside the game's views.
function countedOrigin(entries) {
  const data = new Map(Object.entries(entries)), keys = [...data.keys()];
  const counts = { length: 0, key: 0 };
  const storage = {
    get length() { counts.length++; return keys.length; },
    key(i) { counts.key++; return keys[i] ?? null; },
    getItem(k) { return data.get(k) ?? null; },
    setItem(k, v) { if (!data.has(k)) keys.push(k); data.set(k, v); },
    removeItem(k) { if (data.delete(k)) keys.splice(keys.indexOf(k), 1); },
    clear() { keys.length = 0; data.clear(); },
  };
  return { storage, contents: () => sorted(Object.fromEntries(data)), takeCounts() {
    const result = { ...counts };
    counts.length = counts.key = 0;
    return result;
  } };
}

export async function checkBackupTraversal(scope, useOrigin, exportFile, restoreFile) {
  const full = gameEntries(24, 50), demo = gameEntries(16, 75);
  const prefix = scope === 'demo' ? DEMO_STORAGE_PREFIX : '';
  const expected = scope === 'demo' ? demo : full;
  const measurements = [];
  for (const n of [64, 128]) {
    const entries = { ...full };
    for (const [key, value] of Object.entries(demo)) entries[DEMO_STORAGE_PREFIX + key] = value;
    for (let i = 0; i < 8; i++) entries[DEMO_STORAGE_PREFIX + 'other-' + i] = 'unrelated demo data';
    for (let i = 48; i < n; i++) entries['other-app:' + i] = 'unrelated origin data';
    const origin = countedOrigin(entries), raw = origin.storage;
    useOrigin(raw);
    const file = await exportFile();
    const exp = origin.takeCounts();
    equal(sorted(JSON.parse(file).entries), sorted(expected), 'exported scope and bytes');

    // Edit directly on the origin between operations, including one deletion and one insertion.
    const removed = ALBUM_IMAGE_PREFIX + 'photo-a-0', added = 'lembur_terakhir_new_preference';
    raw.removeItem(prefix + removed);
    raw.setItem(prefix + added, 'new value');
    raw.setItem(prefix + quality, 'low');
    const edited = { ...expected, [quality]: 'low', [added]: 'new value' };
    delete edited[removed];
    equal(sorted(JSON.parse(await exportFile()).entries), sorted(edited), 'next export sees direct edits');

    const before = origin.contents(), write = raw.setItem;
    let refusedAfterDeletion = false;
    raw.setItem = (key, value) => {
      if (key === prefix + removed) {
        refusedAfterDeletion = raw.getItem(prefix + added) === null;
        throw new DOMException('Synthetic write refusal', 'QuotaExceededError');
      }
      write(key, value);
    };
    const failed = await restoreFile(file);
    equal([failed.confirmations.length, failed.reloads, refusedAfterDeletion], [1, 0, true], 'restore refused after a prior mutation');
    equal(origin.contents(), before, 'refused restore rolled back all affected bytes');
    raw.setItem = write;
    origin.takeCounts();
    const restored = await restoreFile(file);
    const imp = origin.takeCounts();
    equal([restored.confirmations.length, restored.reloads], [1, 1], 'accepted Settings restore');
    equal(origin.contents(), sorted(entries), 'round trip preserves full, demo and unrelated origin data');
    measurements.push({ n, exp, imp });
  }

  const report = scope + ' origin enumeration ' + JSON.stringify(measurements);
  for (const { n, exp, imp } of measurements) {
    equal([exp, imp], [{ length: 1, key: n }, { length: 1, key: n }], report);
  }

  // Plain Storage callers and scoped views of another view use the same transfer functions.
  const plain = countedOrigin({ [quality]: 'high', ['outer:game:' + quality]: 'nested' });
  equal(JSON.parse(exportProgress(plain.storage)).entries, { [quality]: 'high' }, 'standard Storage export');
  importProgress(plain.storage, { [quality]: 'low' });
  const outer = createScopedStorage(() => plain.storage, 'outer:');
  const nested = createScopedStorage(() => outer, 'game:');
  plain.takeCounts();
  equal(JSON.parse(exportProgress(nested)).entries, { [quality]: 'nested' }, 'nested scoped export');
  equal(plain.takeCounts(), { length: 1, key: 2 }, 'nested views enumerate the origin once');
  nested.setItem('other', 'value');
  equal([nested.length, nested.key(0), nested.key(1), nested.key(2)], [2, quality, 'other', null], 'standard Storage enumeration');
  nested.removeItem('other'); nested.clear();
  equal(plain.contents(), { [quality]: 'low' }, 'scoped clear only removes scoped keys');
  let denied = true;
  const guarded = createScopedStorage(() => {
    if (denied) throw new DOMException('Synthetic access refusal', 'SecurityError');
    return plain.storage;
  });
  for (const operation of [() => exportProgress(guarded), () => importProgress(guarded, { [quality]: 'medium' })]) {
    let error;
    try { operation(); } catch (failure) { error = failure; }
    equal(error?.name, 'SecurityError', 'storage access refusal reaches the caller');
  }
  denied = false;
  equal(JSON.parse(exportProgress(guarded)).entries, { [quality]: 'low' }, 'fresh access after refusal preserves progress');
  return report;
}
