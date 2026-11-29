import assert from 'node:assert/strict';
import { app, BrowserWindow } from 'electron';
import { setTimeout as delay } from 'node:timers/promises';
import { createServer } from 'vite';

const page = (win, fn, ...args) => win.webContents.executeJavaScript(`(${fn})(...${JSON.stringify(args)})`);
const state = win => page(win, () => fixture.primary());
const indexes = win => page(win, () => fixture.indexes());
const settled = win => page(win, () => navigator.locks.request(fixture.lock, () => {}));
const click = (win, selector) => page(win, selector => {
  const button = document.querySelector(selector);
  if (!button?.checkVisibility()) throw Error('Control unavailable: ' + selector);
  button.click();
}, selector);
async function act(win, selector) {
  await click(win, selector);
  await settled(win);
}
async function wait(label, check) {
  const deadline = Date.now() + 6000;
  do {
    const value = await check();
    if (value) return value;
    await delay(20);
  } while (Date.now() < deadline);
  throw Error('Timed out: ' + label);
}
async function load(win, url) {
  await win.loadURL(url);
  await wait('album fixture loaded', () => page(win, () => !!window.fixture));
}
const noteSubmit = '[data-album-add-note]', confirm = '[data-album-confirm-delete]';
const noteDelete = '[data-album-delete-note]', photoDelete = '[data-album-delete]';
const pin = id => '[data-album-pin="' + id + '"]';
const view = id => '[data-album-view="' + id + '"]';
const linkFields = ['[data-album-from]', '[data-album-to]', '[data-album-link-label]'];
const noteFields = ['[data-album-note-title]', '[data-album-note-text]'];
const values = (win, selectors) => page(win, selectors => selectors.map(s => document.querySelector(s)?.value), selectors);
const fill = (win, fields, draft) => page(win, (fields, draft) => {
  fields.forEach((selector, i) => { document.querySelector(selector).value = draft[i]; });
}, fields, draft);
const status = (win, selector) => page(win, async selector => {
  await new Promise(requestAnimationFrame);
  const element = document.querySelector(selector);
  return element?.checkVisibility() ? element.textContent.trim() : '';
}, selector);
async function openBoard(win) {
  if (await page(win, () => !!document.querySelector('[data-album-close]'))) await click(win, '[data-album-close]');
  await click(win, '#open-board');
}
async function add(win, title) {
  await page(win, title => {
    document.querySelector('[data-album-note-title]').value = title;
    document.querySelector('[data-album-note-text]').value = 'Synthetic note body';
  }, title);
  await act(win, noteSubmit);
  return wait('note committed', async () => (await state(win))?.evidence.find(e => e.title === title));
}
async function check(origin, lang) {
  const windows = Array.from({ length: 3 }, () => new BrowserWindow({ show: false,
    webPreferences: { partition: 'album-concurrency-' + lang, backgroundThrottling: false } }));
  const [a, b, cold] = windows;
  a.webContents.session.webRequest.onBeforeRequest(({ url }, done) => {
    done({ cancel: /^https?:/.test(url) && new URL(url).origin !== origin });
  });
  const url = origin + '/tests/album-concurrency.html?lang=' + lang;
  const conflict = lang === 'en' ? 'The album changed in another tab. Review the changes and try again.'
    : 'Album berubah di tab lain. Periksa perubahan lalu coba lagi.';
  const refused = lang === 'en' ? 'Album could not be saved. The mission progress remains separate from the picture.'
    : 'Album belum dapat disimpan. Progres misi tetap terpisah dari gambar.';
  try {
    await load(a, url);
    await openBoard(a);
    const base = await add(a, 'Synthetic base note');
    await load(b, url);
    await openBoard(b);
    const peer = await add(b, 'Newer tab note');
    assert.deepEqual((await state(b)).evidence.map(e => e.id), [base.id, peer.id]);
    assert.equal(await page(a, id => fixture.store.get(id), peer.id), null, 'A still has its older snapshot');
    await act(a, pin(base.id));
    await wait('unpin committed', async () => (await state(b)).evidence.some(e => e.id === base.id && !e.pinned));
    await load(cold, url);
    assert.deepEqual((await state(cold)).evidence.map(e => [e.id, e.pinned]), [[base.id, false], [peer.id, true]],
      'unpinning in the already-open board preserves the newer tab’s note after cold load');

    const [left, right] = await Promise.all([add(a, 'Parallel A note'), add(b, 'Parallel B note')]);
    assert.ok(left.id !== right.id, 'two simultaneously requested additions get distinct IDs');
    assert.deepEqual((await state(cold)).evidence.map(e => e.id).sort(), [base.id, peer.id, left.id, right.id].sort());

    const draft = ['  Pending retry note  ', '  Fictional unsaved text\nSecond line  '];
    await fill(a, noteFields, draft);
    const beforeReadRefusal = await indexes(b);
    await page(a, () => fixture.block('getItem'));
    await act(a, noteSubmit);
    assert.deepEqual(await indexes(b), beforeReadRefusal, 'read refusal leaves both index copies intact');
    assert.equal(await status(a, '[data-album-note-error]'), refused);
    assert.deepEqual(await values(a, noteFields), draft, 'read refusal keeps the exact note draft');
    await page(a, () => { fixture.unblock(); fixture.block('setItem'); });
    await act(a, noteSubmit);
    assert.equal((await indexes(b))[0], beforeReadRefusal[0], 'refused primary write leaves the current index intact');
    assert.deepEqual(await values(a, noteFields), draft, 'write refusal keeps the exact note draft');
    const beforeRetryPeer = await add(b, 'Note saved while A was blocked');
    await page(a, () => fixture.unblock());
    await act(a, noteSubmit);
    const afterRetry = (await state(cold)).evidence;
    assert.equal(afterRetry.filter(e => e.title === draft[0].trim() && e.note === draft[1].trim()).length, 1);
    assert.ok(afterRetry.some(e => e.id === beforeRetryPeer.id), 'retry preserves the peer addition');
    assert.deepEqual(await values(a, noteFields), ['', ''], 'normal success resets the note draft');

    await fill(a, linkFields, [base.id, peer.id, 'Original shared link']);
    await act(a, '[data-album-connect]');
    await openBoard(b);
    const editedLink = [base.id, peer.id, '  Pending edit to a deleted link  '];
    await fill(a, linkFields, editedLink);
    await act(b, '[data-album-unlink]');
    await act(a, '[data-album-connect]');
    assert.equal(await status(a, '[data-album-link-error]'), conflict);
    assert.deepEqual(await values(a, linkFields), editedLink, 'link conflict keeps endpoints and exact label');
    assert.deepEqual((await state(cold)).connections, [], 'a stale link edit cannot resurrect an unlinked relationship');
    await act(a, pin(right.id));
    assert.deepEqual((await state(cold)).connections, [], 'an independent pin change cannot resurrect a removed link');

    await click(b, view(left.id));
    await click(b, noteDelete);
    await act(b, confirm);
    await act(a, pin(base.id));
    assert.ok(!(await state(cold)).evidence.some(e => e.id === left.id), 'a stale board cannot restore evidence another tab deleted');

    await click(a, view(base.id));
    await click(b, view(base.id));
    const editor = ['[data-album-edit-note]'];
    const editA = ['  A pending annotation  '], editB = ['B saved the newer annotation'];
    await fill(a, editor, editA);
    await fill(b, editor, editB);
    await act(b, '[data-album-save-note]');
    await act(a, '[data-album-save-note]');
    assert.match(await status(a, '[data-album-edit-conflict]'), /B saved the newer annotation/);
    assert.deepEqual(await values(a, editor), editA, 'stale note save keeps the draft while showing the newer saved text');
    assert.equal((await state(cold)).evidence.find(e => e.id === base.id).note, editB[0]);

    await click(a, noteDelete);
    await click(b, '[data-album-back]');
    await fill(b, linkFields, [base.id, peer.id, 'New link on the note under review']);
    await act(b, '[data-album-connect]');
    await act(a, confirm);
    assert.equal(await status(a, '[data-album-delete-error]'), conflict);
    assert.deepEqual(await values(a, editor), editA, 'refused stale deletion keeps the current edit available');
    assert.equal((await state(cold)).connections.length, 1, 'stale deletion preserves the peer’s new link');
    await click(a, noteDelete);
    await act(a, confirm);
    assert.deepEqual((await state(cold)).connections, [], 'reviewed retry deletes just the selected note’s links');
    const remaining = (await state(cold)).evidence;
    assert.equal(remaining.some(e => e.id === base.id || e.id === left.id), false);
    assert.ok(remaining.some(e => e.id === peer.id && e.title === 'Newer tab note'));

    const photo = await page(b, () => fixture.capture('orange'));
    assert.equal(photo.imageStored, true);
    await openBoard(a);
    await click(a, '[data-album-tab="album"]');
    await click(a, view(photo.id));
    await click(a, photoDelete);
    const replacement = await page(b, id => fixture.replaceImage(id, 'purple'), photo.id);
    await act(a, confirm);
    assert.equal(await status(a, '[data-album-delete-error]'), conflict);
    assert.equal(await page(cold, id => fixture.image(id), photo.id), replacement, 'stale photo confirmation preserves a replaced payload byte-for-byte');

    const raceBytes = await page(a, () => fixture.interruptAdmission('blue'));
    const raced = await page(a, () => fixture.capture('green'));
    await page(a, () => fixture.unblock());
    assert.ok(raced.id && !raced.imageStored, 'interrupted admission reports a failed image write');
    assert.equal(await page(cold, id => fixture.image(id), raced.id), raceBytes, 'admission rollback preserves a competing payload');
    await load(cold, url);
    assert.deepEqual(await page(cold, (photo, raced) => [fixture.store.get(photo).imageDataUrl, fixture.store.get(raced).imageDataUrl],
      photo.id, raced.id), [replacement, raceBytes], 'both protected payloads remain readable on a cold reload');
    assert.equal(await page(cold, id => fixture.store.get(id), base.id), null, 'deleted note stays absent on a cold reload');

    await openBoard(a);
    const previous = await page(b, () => fixture.corruptPrimary());
    const recovered = await add(a, 'Added from recovery index');
    assert.equal((await indexes(b))[1], previous, 'writing from recovery keeps the valid backup bytes');
    await load(cold, url);
    assert.deepEqual(await page(cold, (recovered, peer, photo) => [
      fixture.store.get(recovered).title, fixture.store.get(peer).title, fixture.store.get(photo).imageDataUrl,
    ], recovered.id, peer.id, photo.id), ['Added from recovery index', 'Newer tab note', replacement]);
    console.log('PASS album concurrency (' + lang + ')');
  } finally {
    for (const win of windows) win.destroy();
  }
}

const timeout = setTimeout(() => { console.error('Album concurrency timed out'); app.exit(1); }, 35000);
app.on('window-all-closed', () => {});
app.whenReady().then(async () => {
  const server = await createServer({ configFile: false,
    server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
  try {
    await server.listen();
    for (const lang of ['id', 'en']) await check(new URL(server.resolvedUrls.local[0]).origin, lang);
  } finally {
    await server.close();
    clearTimeout(timeout);
  }
}).then(() => app.exit(0), error => { console.error(error); app.exit(1); });
