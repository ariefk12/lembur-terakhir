import assert from 'node:assert/strict';
import { app, BrowserWindow } from 'electron';
import { setTimeout as delay } from 'node:timers/promises';
import { createServer } from 'vite';

const key = 'lembur_terakhir_ghost_notebook_v83', demoKey = 'lt_demo_v1:' + key;
const atrium = 'hantu_kuntilanak_atrium', parkir = 'hantu_pocong_parkir';
const foreman = 'ice84_foreman', guard = 'hantu_satpam_resepsionis', photographer = 'studio68';
const book = '#lt83-ghost-book';
const evaluate = (win, fn, ...args) => win.webContents.executeJavaScript(`(${fn})(...${JSON.stringify(args)})`);
const see = (win, id, place, learned, time) => evaluate(win, (id, place, learned, time) => {
  const now = Date.now;
  Date.now = () => time;
  try { fixture.notebook.see(id, place, learned); } finally { Date.now = now; }
}, id, place, learned, time);
const stored = (win, key) => evaluate(win, k => localStorage.getItem(k), key);
const seed = (win, key, value) => evaluate(win, (key, value) => localStorage.setItem(key, value), key, value);
const settled = (win, scope = key) => evaluate(win, scope => navigator.locks.request(scope, () => {}), scope);

async function loadFixture(win, url) {
  await win.loadURL(url);
  const deadline = Date.now() + 12000;
  do {
    if (await evaluate(win, () => !!window.fixture)) return;
    await delay(30);
  } while (Date.now() < deadline);
  throw Error('Notebook fixture did not finish loading ' + url);
}

async function click(win, selector) {
  const deadline = Date.now() + 12000;
  do {
    if (await evaluate(win, s => {
      const button = document.querySelector(s);
      if (!button?.checkVisibility()) return false;
      button.click();
      return true;
    }, selector)) return;
    await delay(30);
  } while (Date.now() < deadline);
  throw Error('Control unavailable: ' + selector);
}

async function openFromEvidence(win, selector = '#open-evidence') {
  await click(win, selector);
  await click(win, '[data-album-ghosts]');
}

const readSeen = win => evaluate(win, selector => {
  const dialog = document.querySelector(selector);
  if (!dialog?.open) throw Error('Notebook is not open');
  const filter = dialog.querySelector('select');
  filter.value = 'seen';
  filter.dispatchEvent(new Event('change'));
  return [...dialog.querySelectorAll('article')].map(card => {
    const [place, ...details] = card.querySelectorAll('p');
    return { name: card.querySelector('h3').textContent, place: place.textContent, details: details.map(p => p.textContent) };
  });
}, book);
const closeBook = win => evaluate(win, selector => new Promise(resolve => {
  const dialog = document.querySelector(selector);
  dialog.addEventListener('close', () => resolve(true), { once: true });
  dialog.querySelector('header button').click();
}), book);
const expectedCard = (win, id, place) => evaluate(win, (id, place) => {
  const { ghostPage, displayText } = fixture;
  const page = ghostPage(id);
  return { name: displayText(page.name), place: displayText(page.chapter) + ' · ' + displayText(place),
    cue: page.cue && displayText(page.cue), response: page.response && displayText(page.response) };
}, id, place);

function assertCard(cards, expected, showResponse, label) {
  const card = cards.find(card => card.name === expected.name);
  assert.ok(card, label + ' appears in Seen');
  assert.equal(card.place, expected.place, label + ' location');
  assert.deepEqual(card.details, [expected.cue, showResponse && expected.response].filter(Boolean), label + ' cue and learned response');
}

const block = (win, method) => evaluate(win, (method, key) => {
  const original = Storage.prototype[method];
  Storage.prototype[method] = function (name, ...args) {
    if (name === key) throw new DOMException('Synthetic notebook storage refusal', 'SecurityError');
    return original.call(this, name, ...args);
  };
  window.restoreNotebookStorage = () => { Storage.prototype[method] = original; };
}, method, key);
const restore = win => evaluate(win, () => window.restoreNotebookStorage());

async function check(origin, lang) {
  const windows = Array.from({ length: 3 }, () => new BrowserWindow({ show: false,
    webPreferences: { partition: 'ghost-notebook-' + lang, backgroundThrottling: false } }));
  const [a, b, fresh] = windows;
  const url = new URL('/tests/ghost-notebook.html?lang=' + lang, origin);
  const appOrigin = url.origin;
  a.webContents.session.webRequest.onBeforeRequest(({ url }, done) => {
    done({ cancel: /^https?:/.test(url) && new URL(url).origin !== appOrigin });
  });
  try {
    await Promise.all([loadFixture(a, url.href), loadFixture(b, url.href)]);
    assert.deepEqual(await Promise.all([a, b].map(win => evaluate(win, () => [!!fixture, document.documentElement.lang]))),
      [[true, lang], [true, lang]]);
    await see(a, atrium, 'Fixture-Atrium', true, 100);
    await see(b, parkir, 'Fixture-Parking', false, 200);
    await Promise.all([settled(a), settled(b)]);
    await loadFixture(fresh, url.href);
    const records = JSON.parse(await stored(fresh, key));
    assert.deepEqual(Object.keys(records).sort(), [atrium, parkir].sort(), 'cold load retains both windows’ discoveries');
    assert.equal(records[atrium].learned, true);
    const parkingCard = await expectedCard(a, parkir, 'Fixture-Parking');
    const atriumCard = await expectedCard(a, atrium, 'Fixture-Atrium');
    await openFromEvidence(a);
    const cards = await readSeen(a);
    assert.equal(cards.length, 2, 'already-open window refreshes entries from its peer on notebook open');
    assertCard(cards, atriumCard, true, 'Atrium');
    assertCard(cards, parkingCard, true, 'Parkir');
    await closeBook(a);

    await Promise.all([
      see(a, foreman, 'Fixture-Ice', false, 300),
      see(b, atrium, 'Fixture-Atrium-East', false, 310),
    ]);
    await Promise.all([settled(a), settled(b)]);
    const afterRevisit = JSON.parse(await stored(a, key));
    assert.deepEqual(afterRevisit[atrium], { location: 'Fixture-Atrium-East', time: 310, learned: true });
    assert.equal(afterRevisit[foreman].learned, false, 'overlapping writes preserve distinct and existing records');
    const iceCard = await expectedCard(a, foreman, 'Fixture-Ice');
    await openFromEvidence(a);
    assertCard(await readSeen(a), iceCard, false, 'Unlearned Foreman');
    await closeBook(a);

    const beforeReadFailure = await stored(b, key);
    await block(a, 'getItem');
    await see(a, foreman, 'Fixture-Ice-Learned', true, 400);
    await settled(a);
    assert.equal(await stored(b, key), beforeReadFailure, 'read refusal keeps existing bytes');
    await openFromEvidence(a);
    assertCard(await readSeen(a), await expectedCard(a, foreman, 'Fixture-Ice-Learned'), true, 'Session-only learning');
    await closeBook(a);
    await settled(a);
    await see(b, foreman, 'Fixture-Ice-Revisit', false, 500);
    await settled(b);
    await restore(a);
    await openFromEvidence(a);
    const learnedCard = await expectedCard(a, foreman, 'Fixture-Ice-Revisit');
    assertCard(await readSeen(a), learnedCard, true, 'Pending learning and newer peer location');
    await closeBook(a);
    await settled(a);
    assert.deepEqual(JSON.parse(await stored(a, key))[foreman], { location: 'Fixture-Ice-Revisit', time: 500, learned: true });

    const beforeWriteFailure = await stored(a, key);
    await block(b, 'setItem');
    await see(b, guard, 'Fixture-Guard', false, 600);
    await settled(b);
    assert.equal(await stored(a, key), beforeWriteFailure, 'write refusal keeps existing bytes');
    await openFromEvidence(b);
    assertCard(await readSeen(b), await expectedCard(b, guard, 'Fixture-Guard'), true, 'Session-only discovery');
    await closeBook(b);
    await settled(b);
    await restore(b);
    await see(b, guard, 'Fixture-Guard', false, 700);
    await settled(b);
    assert.deepEqual(JSON.parse(await stored(b, key))[guard], { location: 'Fixture-Guard', time: 600, learned: false },
      'seeing the same ghost again retries the original discovery');

    const readable = await stored(b, key);
    await seed(b, key, '{"unreadable"');
    await see(b, photographer, 'Fixture-Studio', false, 800);
    await settled(b);
    assert.equal(await stored(b, key), '{"unreadable"', 'corrupt JSON is not overwritten');
    await seed(b, key, readable);
    await openFromEvidence(b);
    await closeBook(b);
    await settled(b);
    const fullRaw = await stored(b, key);
    assert.deepEqual(JSON.parse(fullRaw), { ...JSON.parse(readable),
      [photographer]: { location: 'Fixture-Studio', time: 800, learned: false } }, 'retry preserves all prior discoveries');

    const demo = new URL(url);
    demo.searchParams.set('demo', '1');
    await loadFixture(fresh, demo.href);
    await openFromEvidence(fresh);
    assert.deepEqual(await readSeen(fresh), [], 'demo starts without any full-game discoveries on the same origin');
    await closeBook(fresh);
    await see(fresh, parkir, 'Fixture-Demo', false, 900);
    await settled(fresh, demoKey);
    assert.deepEqual(JSON.parse(await stored(fresh, demoKey)), { [parkir]: { location: 'Fixture-Demo', time: 900, learned: false } });
    assert.equal(await stored(fresh, key), fullRaw, 'demo writes preserve the full notebook bytes');
    await openFromEvidence(fresh);
    assertCard(await readSeen(fresh), await expectedCard(fresh, parkir, 'Fixture-Demo'), true, 'Demo-only discovery');
    assert.equal((await readSeen(fresh)).length, 1);
    await closeBook(fresh);

    const home = new URL('/?haunted=0&lang=' + lang, origin);
    await fresh.loadURL(home.href);
    await click(fresh, '#lt83-home-ghosts');
    assert.equal(await evaluate(fresh, () => document.querySelector('#lt83-ghost-title').textContent),
      lang === 'en' ? 'Ghost Notebook' : 'Buku Penunggu');
    assertCard(await readSeen(fresh), learnedCard, true, 'Learned guide visible through the real Home notebook');
    await closeBook(fresh);
    await click(fresh, '#lt-btn-start');
    await click(fresh, '[data-slot-new="1"]');
    await click(fresh, '#lt-session-pause');
    const albumLabel = await evaluate(a, () => fixture.displayText('Album Investigasi'));
    const opened = await evaluate(fresh, label => {
      const button = [...document.querySelectorAll('.lt-session-card button')]
        .find(button => button.textContent.trim() === label);
      if (!button?.checkVisibility()) return false;
      button.click();
      return true;
    }, albumLabel);
    assert.equal(opened, true, 'Pause’s real album control opened');
    await click(fresh, '[data-album-ghosts]');
    const fromPause = await readSeen(fresh);
    assert.equal(fromPause.length, 5);
    assertCard(fromPause, parkingCard, true, 'Parkir through the real Pause and album controls');
    assertCard(fromPause, learnedCard, true, 'Learned guide through the real Pause and album controls');
  } finally {
    for (const win of windows) win.destroy();
  }
}

app.on('window-all-closed', () => {});
const timeout = setTimeout(() => { console.error('Timed out testing GhostNotebook'); app.exit(1); }, 90000);
app.whenReady().then(async () => {
  const server = await createServer({ configFile: false,
    server: { host: '127.0.0.1', hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
  try {
    await server.listen();
    for (const lang of ['id', 'en']) {
      await check(server.resolvedUrls.local[0], lang);
      console.log('PASS GhostNotebook (' + lang + ')');
    }
  } finally {
    await server.close();
    clearTimeout(timeout);
  }
}).then(() => app.exit(0)).catch(error => { console.error(error); app.exit(1); });
