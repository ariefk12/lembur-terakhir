import assert from 'node:assert/strict';
import { app, BrowserWindow } from 'electron';
import { createServer } from 'vite';

const key = 'lt_public_demo_settings_v1';
const evaluate = (win, fn, ...args) => win.webContents.executeJavaScript(`(${fn})(...${JSON.stringify(args)})`, true);
const click = (win, selector) => evaluate(win, s => document.querySelector(s).click(), selector);
const settled = win => evaluate(win, k => navigator.locks.request(k, () => {}), key);
const stored = async win => {
  await settled(win);
  return evaluate(win, k => JSON.parse(localStorage.getItem(k)), key);
};
const quality = (win, value) => evaluate(win, v => {
  const select = document.querySelector('#pd-quality');
  select.value = v;
  select.dispatchEvent(new Event('change', { bubbles: true }));
}, value);
const controls = win => evaluate(win, () => {
  const panel = document.querySelector('.pd-settings');
  if (!panel.open) panel.querySelector('summary').click();
  return {
    quality: panel.querySelector('#pd-quality').value,
    muted: panel.querySelector('#pd-muted').checked,
    reduced: panel.querySelector('#pd-reduced').checked,
  };
});
const blockStorage = (win, method) => evaluate(win, (k, name) => {
  const original = Storage.prototype[name];
  Storage.prototype[name] = function (item, ...args) {
    if (item === k) throw new DOMException('Synthetic storage block', 'SecurityError');
    return original.call(this, item, ...args);
  };
  window.allowSettings = () => { Storage.prototype[name] = original; };
}, key, method);
const emulate = (win, reduce) => win.webContents.debugger.sendCommand('Emulation.setEmulatedMedia', {
  features: [{ name: 'prefers-reduced-motion', value: reduce ? 'reduce' : 'no-preference' }],
});

async function check(origin, lang) {
  const url = new URL('?lang=' + lang, origin).href;
  const options = { show: false, width: 440, height: 480,
    webPreferences: { partition: 'demo-settings-' + lang, backgroundThrottling: false } };
  const [a, b, fresh] = Array.from({ length: 3 }, () => new BrowserWindow(options));
  const windows = [a, b, fresh];
  async function reset(reduce) {
    await evaluate(fresh, k => localStorage.removeItem(k), key);
    await Promise.all(windows.map(win => emulate(win, reduce)));
    await Promise.all([a, b].map(win => win.loadURL(url)));
    await controls(a); // A stays on Home. B edits from Pause.
    await evaluate(b, () => {
      const resume = document.querySelector('#pd-continue');
      (resume.hidden ? document.querySelector('#pd-start') : resume).click();
      document.querySelector('#pd-pause').click();
    });
    await controls(b);
  }
  async function checkFresh(expected, label, persisted = expected) {
    await Promise.all([settled(a), settled(b)]);
    // Chromium delivers localStorage changes to other renderers asynchronously.
    // Reload after this observer has received the edits, including both when they overlap.
    const observed = await evaluate(fresh, (key, expected) => new Promise(resolve => {
      const inspect = () => {
        const value = JSON.parse(localStorage.getItem(key));
        if (value && Object.entries(expected).every(([field, wanted]) => value[field] === wanted)) finish(value);
      };
      const finish = value => {
        clearTimeout(timer);
        window.removeEventListener('storage', inspect);
        resolve(value);
      };
      const timer = setTimeout(() => finish(JSON.parse(localStorage.getItem(key))), 2000);
      window.addEventListener('storage', inspect);
      inspect();
    }), key, persisted);
    assert.deepEqual(observed, persisted, label + ' in shared storage');
    await fresh.loadURL(url);
    const result = await controls(fresh);
    assert.deepEqual(result, expected, `${label}: stored ${JSON.stringify(observed)}, fresh controls ${JSON.stringify(result)}`);
  }
  try {
    await Promise.all(windows.map(win => win.loadURL('about:blank')));
    for (const win of windows) win.webContents.debugger.attach();
    await fresh.loadURL(url);

    await reset(false);
    await click(a, '#pd-reduced');
    assert.equal((await stored(a)).reduced, true);
    await quality(b, 'low');
    await checkFresh({ quality: 'low', muted: false, reduced: true }, 'A enables reduced effects, B sets quality');
    await click(a, '#pd-muted');
    await checkFresh({ quality: 'low', muted: true, reduced: true }, 'mute preserves both earlier edits');

    await reset(true);
    await quality(b, 'low');
    await click(b, '#pd-muted');
    await click(a, '#pd-reduced'); // Explicit false, against the emulated OS preference.
    await checkFresh({ quality: 'low', muted: true, reduced: false }, 'quality and mute first, motion last');
    await quality(a, 'high');
    await quality(b, 'medium');
    await click(a, '#pd-reduced');
    await checkFresh({ quality: 'medium', muted: true, reduced: true }, 'most recent quality edit survives a later motion edit');

    await reset(false);
    await Promise.all([click(a, '#pd-reduced'), quality(b, 'low')]);
    await checkFresh({ quality: 'low', muted: false, reduced: true }, 'overlapping edits preserve both fields');

    await reset(false);
    await quality(a, 'low');
    await click(b, '#pd-muted');
    const inherited = { quality: 'low', muted: true };
    assert.deepEqual(await stored(fresh), inherited, 'unrelated edits created a motion override');
    for (const reduced of [false, true]) {
      await emulate(fresh, reduced);
      await checkFresh({ ...inherited, reduced }, 'fresh window follows its OS', inherited);
    }

    for (const method of ['getItem', 'setItem']) {
      await a.loadURL(url); // Reload with the persisted values before blocking access.
      await controls(a);
      await blockStorage(a, method);
      await quality(a, 'high');
      await click(a, '#pd-muted');
      await click(a, '#pd-reduced');
      await click(a, '#pd-continue');
      await click(a, '#pd-pause');
      assert.deepEqual(await controls(a), { quality: 'high', muted: false, reduced: true }, method + ' blocked: session controls');
      assert.deepEqual(await stored(fresh), inherited, method + ' blocked: stored settings');
    }
    await reset(false);
    await blockStorage(a, 'setItem');
    await click(a, '#pd-reduced');
    await settled(a);
    assert.equal((await controls(a)).reduced, true);
    assert.equal(await stored(fresh), null);
    await click(b, '#pd-muted');
    assert.deepEqual(await stored(b), { quality: 'medium', muted: true });
    await evaluate(a, () => window.allowSettings());
    await quality(a, 'high');
    await checkFresh({ quality: 'high', muted: true, reduced: true }, 'retry keeps pending motion and peer mute');
    const reloaded = new Promise(resolve => a.webContents.once('did-finish-load', resolve));
    await evaluate(a, () => {
      document.querySelector('#pd-reduced').click();
      location.reload();
    });
    await reloaded;
    assert.deepEqual(await controls(a), { quality: 'high', muted: true, reduced: false }, 'edit immediately before reload');
    console.log(`PASS demo settings (${lang}): both edit orders, overlapping edits, latest quality, OS fallback, denied reads/writes, recovery with a peer edit, immediate reload`);
  } finally {
    for (const win of windows) win.destroy();
  }
}

app.on('window-all-closed', () => {});
const timeout = setTimeout(() => { console.error('Timed out testing demo settings'); app.exit(1); }, 90000);
app.whenReady().then(async () => {
  const server = await createServer({ mode: 'demo', server: { host: '127.0.0.1', hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
  try {
    await server.listen();
    for (const lang of ['id', 'en']) await check(server.resolvedUrls.local[0], lang);
  } finally {
    await server.close();
    clearTimeout(timeout);
  }
}).then(() => app.exit(0)).catch(error => { console.error(error); app.exit(1); });
