import assert from 'node:assert/strict';
import { once } from 'node:events';
import { app, BrowserWindow } from 'electron';
import { setTimeout as delay } from 'node:timers/promises';
import { createServer } from 'vite';

const comfortKey = 'lembur_terakhir_comfort_v16';
const demoKey = 'lt_demo_v1:' + comfortKey;
const home = '#lt-home-settings', panel = '#lt-settings-modal';
const prefs = host => host + ' .lt-comfort-settings';
const field = (host, name) => prefs(host) + ' [data-comfort="' + name + '"]';
const evaluate = (win, fn, ...args) => win.webContents.executeJavaScript(`(${fn})(...${JSON.stringify(args)})`);

async function waitFor(win, selector) {
  const deadline = Date.now() + 12000;
  do {
    if (await evaluate(win, s => document.querySelector(s)?.checkVisibility(), selector)) return;
    await delay(30);
  } while (Date.now() < deadline);
  throw Error('Control unavailable: ' + selector);
}

async function click(win, selector) {
  await waitFor(win, selector);
  await evaluate(win, s => document.querySelector(s).click(), selector);
}

async function openHome(win) {
  await click(win, home + ' summary');
  await waitFor(win, prefs(home));
}

async function openShiftSettings(win, demo) {
  await click(win, '#lt-btn-start');
  if (!demo) await click(win, '[data-slot-new="1"]');
  await showShiftSettings(win);
}

async function showShiftSettings(win) {
  await waitFor(win, '#lt-session-pause');
  const drawer = '#lt-hud-drawer-toggle[aria-expanded="false"]';
  if (await evaluate(win, s => document.querySelector(s)?.checkVisibility(), drawer)) await click(win, drawer);
  await click(win, '#lt-hud-btn-settings');
  await waitFor(win, prefs(panel));
}

const stored = (win, key) => evaluate(win, k => localStorage.getItem(k), key);
const seed = (win, key, value) => evaluate(win, (k, raw) => localStorage.setItem(k, raw), key, value);
const settled = (win, key) => evaluate(win, k => navigator.locks.request(k, () => {}), key);
const volume = (win, host, channel, value) => evaluate(win, (selector, value) => {
  const slider = document.querySelector(selector);
  if (!slider?.checkVisibility()) throw Error('Volume slider unavailable: ' + selector);
  slider.value = value;
  slider.dispatchEvent(new Event('input', { bubbles: true }));
  slider.dispatchEvent(new Event('change', { bubbles: true }));
}, prefs(host) + ' [data-comfort-volume="' + channel + '"]', value);
const controls = (win, host) => evaluate(win, s => {
  const settings = document.querySelector(s);
  return {
    captions: settings.querySelector('[data-comfort="audioCaptions"]').checked,
    reduced: settings.querySelector('[data-comfort="reducedEffects"]').checked,
    volumes: Object.fromEntries([...settings.querySelectorAll('[data-comfort-volume]')].map(input => [input.dataset.comfortVolume, Number(input.value)])),
  };
}, prefs(host));
const saveStatus = (win, host) => evaluate(win, s => {
  const status = document.querySelector(s);
  return status?.checkVisibility() ? status.textContent : null;
}, prefs(host) + ' [data-comfort-save-status]');
const block = (win, key, method) => evaluate(win, (k, name) => {
  const original = Storage.prototype[name];
  Storage.prototype[name] = function (key, ...args) {
    if (key === k) throw new DOMException('Synthetic storage refusal', 'SecurityError');
    return original.call(this, key, ...args);
  };
  window.restoreStorage = () => { Storage.prototype[name] = original; };
}, key, method);

async function check(origin, lang, demo) {
  const key = demo ? demoKey : comfortKey;
  const otherKey = demo ? comfortKey : demoKey;
  const otherRecord = '{"version":1,"audioCaptions":true,"volumes":{"effects":0.17}}';
  const defaults = { captions: false, reduced: false, volumes: { ambient: 100, radio: 100, effects: 100 } };
  const writeFailure = lang === 'en' ? 'Changes apply in this window but could not be saved.' :
    'Perubahan berlaku di jendela ini, tetapi belum tersimpan.';
  const partition = 'comfort-settings-' + lang + '-' + (demo ? 'demo' : 'full');
  const windows = Array.from({ length: 3 }, () => new BrowserWindow({
    show: false, width: 520, height: 480, webPreferences: { partition, backgroundThrottling: false },
  }));
  const [a, b, fresh] = windows;
  const appOrigin = new URL(origin).origin;
  const url = new URL('/?haunted=0&lang=' + lang + (demo ? '&demo=1' : ''), origin).href;
  a.webContents.session.webRequest.onBeforeRequest(({ url }, done) => {
    done({ cancel: /^https?:/.test(url) && new URL(url).origin !== appOrigin });
  });
  async function verify(expected, label, reopen = false) {
    await Promise.all([settled(a, key), settled(b, key)]);
    if (reopen) {
      await fresh.loadURL(url);
      await openHome(fresh);
      assert.deepEqual(await controls(fresh, home), expected, label + ' after fresh load');
    }
    const read = async () => {
      const settings = JSON.parse(await stored(fresh, key));
      if (!settings) return null;
      return {
        captions: settings.audioCaptions === true,
        reduced: settings.reducedEffects === true,
        volumes: Object.fromEntries(Object.keys(defaults.volumes).map(channel =>
          [channel, Math.round((settings.volumes?.[channel] ?? 1) * 100)])),
      };
    };
    const deadline = Date.now() + 2000;
    for (;;) {
      const result = await read();
      if (JSON.stringify(result) === JSON.stringify(expected) || Date.now() >= deadline) {
        assert.deepEqual(result, expected, label + ' in storage');
        break;
      }
      await delay(25);
    }
    assert.equal(await stored(fresh, otherKey), otherRecord, 'the other game mode keeps its exact settings bytes');
  }
  try {
    // Both instances load their initial settings before either one changes a control.
    await a.loadURL(url);
    await openHome(a);
    await seed(a, otherKey, otherRecord);
    await b.loadURL(url);
    await openShiftSettings(b, demo);
    await click(a, field(home, 'audioCaptions'));
    await click(b, field(panel, 'reducedEffects'));
    const independent = { ...defaults, captions: true, reduced: true };
    await verify(independent, 'fresh game retains independent caption and motion edits', true);

    await Promise.all([volume(a, home, 'ambient', 27), volume(b, panel, 'radio', 42)]);
    await Promise.all([settled(a, key), settled(b, key)]);
    await volume(b, panel, 'effects', 68);
    const mixed = { ...independent, volumes: { ambient: 27, radio: 42, effects: 68 } };
    await verify(mixed, 'each channel survives overlapping edits and a later volume change', true);
    await click(b, '#lt-settings-close');
    await click(b, '#lt-session-pause');
    await click(b, '#lt-session-resume');
    await showShiftSettings(b);
    assert.deepEqual(await controls(b, panel), mixed, 'Pause and Resume keep live Settings');

    await click(a, prefs(home) + ' [data-comfort-reset]');
    await verify(defaults, 'Reset restores all accessibility and volume defaults', true);
    await volume(b, panel, 'effects', 31);
    await settled(b, key);
    assert.equal(JSON.parse(await stored(b, key)).volumes.effects, 0.31);
    await click(fresh, prefs(home) + ' [data-comfort-reset]');
    await settled(fresh, key);
    await verify(defaults, 'Reset still applies when its local controls are already at defaults');

    for (const method of ['getItem', 'setItem']) {
      const before = await stored(b, key);
      await block(a, key, method);
      await click(a, field(home, 'reducedEffects'));
      await settled(a, key);
      assert.equal((await controls(a, home)).reduced, true, method + ' refusal keeps the session control');
      assert.equal(await evaluate(a, () => document.body.classList.contains('lt-comfort-reduced-effects')), true);
      assert.equal(await saveStatus(a, home), writeFailure);
      assert.equal(await stored(b, key), before, method + ' refusal leaves stored settings intact');
      await volume(b, panel, 'radio', method === 'getItem' ? 49 : 63);
      await settled(b, key);
      await evaluate(a, () => window.restoreStorage());
      await click(a, field(home, 'audioCaptions'));
      await settled(a, key);
      assert.equal(await saveStatus(a, home), null);
      await verify({ ...independent, volumes: { ...defaults.volumes, radio: method === 'getItem' ? 49 : 63 } },
        method + ' recovery keeps the pending edit and the peer’s channel');
      await click(a, prefs(home) + ' [data-comfort-reset]');
      await verify(defaults, 'Reset after recovery');
    }

    const invalidRecords = ['{"unfinished"', '{"version":99,"volumes":{"radio":0.71}}'];
    for (const [index, unreadable] of invalidRecords.entries()) {
      await seed(b, key, unreadable);
      await volume(a, home, 'ambient', 34 + index);
      await settled(a, key);
      assert.equal(await saveStatus(a, home), writeFailure);
      assert.equal((await controls(a, home)).volumes.ambient, 34 + index);
      assert.equal(await stored(b, key), unreadable, 'attempted patch keeps unreadable record byte-for-byte');
    }
    await seed(b, key, '{"audioCaptions":true,"volumes":{"radio":0.24}}');
    await click(a, field(home, 'reducedEffects'));
    const legacyMerged = { ...independent, volumes: { ambient: 35, radio: 24, effects: 100 } };
    await verify(legacyMerged,
      'retry merges pending edits into readable legacy settings');

    const reloaded = once(a.webContents, 'did-finish-load');
    await evaluate(a, s => { document.querySelector(s).click(); location.reload(); }, field(home, 'audioCaptions'));
    await reloaded;
    await openHome(a);
    assert.deepEqual(await controls(a, home), { ...legacyMerged, captions: false }, 'edit immediately before reload');

    const opposite = new URL(url);
    if (demo) opposite.searchParams.delete('demo');
    else opposite.searchParams.set('demo', '1');
    await fresh.loadURL(opposite.href);
    await openHome(fresh);
    assert.deepEqual(await controls(fresh, home), { ...defaults, captions: true, volumes: { ...defaults.volumes, effects: 17 } });
  } finally {
    for (const win of windows) win.destroy();
  }
}

app.on('window-all-closed', () => {});
const timeout = setTimeout(() => { console.error('Timed out testing Comfort settings'); app.exit(1); }, 180000);
app.whenReady().then(async () => {
  const server = await createServer({ configFile: false,
    server: { host: '127.0.0.1', hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
  try {
    await server.listen();
    for (const demo of [false, true]) {
      for (const lang of ['id', 'en']) {
        await check(server.resolvedUrls.local[0], lang, demo);
        console.log(`PASS Comfort settings (${demo ? 'demo route' : 'full'}, ${lang})`);
      }
    }
  } finally {
    await server.close();
    clearTimeout(timeout);
  }
}).then(() => app.exit(0)).catch(error => { console.error(error); app.exit(1); });
