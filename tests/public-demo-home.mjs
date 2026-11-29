import assert from 'node:assert/strict';
import { app, BrowserWindow } from 'electron';
import { createServer } from 'vite';

const key = 'lt_public_demo_checkpoint_v1';
const checkpoint = (floor, pose) => ({
  schema: 1, protocol: 'public-demo-1', savedAt: '2026-01-01T00:00:00.000Z', pose,
  run: { floor, sanity: 75, caffeine: 60, task: true, coffee: false, cat: false, activeSeconds: 40,
    decisions: [], revisions: 1, firstLaptopSeconds: 12 },
});
const older = checkpoint(5, { x: 0, z: -7.5, yaw: 0.25 });
const newer = checkpoint(3, { x: 0.5, z: -7.3, yaw: -1.125 });
const evaluate = (win, fn, ...args) => win.webContents.executeJavaScript(`(${fn})(...${JSON.stringify(args)})`, true);
const read = win => evaluate(win, k => JSON.parse(localStorage.getItem(k)), key);
const write = (win, value) => evaluate(win, (k, v) => {
  if (v === null) localStorage.removeItem(k);
  else localStorage.setItem(k, JSON.stringify(v));
}, key, value);
const click = (win, selector) => evaluate(win, s => document.querySelector(s).click(), selector);
async function press(win, key, keyCode) {
  const input = win.webContents.debugger;
  input.attach();
  try {
    const event = { key, code: key, windowsVirtualKeyCode: keyCode };
    await input.sendCommand('Input.dispatchKeyEvent', { ...event, type: 'keyDown', text: key === 'Enter' ? '\r' : '' });
    await input.sendCommand('Input.dispatchKeyEvent', { ...event, type: 'keyUp' });
  } finally {
    input.detach();
  }
}

async function check(origin, lang) {
  // Two top-level demo windows share only this test's in-memory browser session.
  const options = { show: false, webPreferences: { partition: 'demo-home-test-' + lang, backgroundThrottling: false } };
  const home = new BrowserWindow(options);
  const writer = new BrowserWindow(options);
  const url = new URL('?lang=' + lang, origin).href;
  const label = floor => (lang === 'en' ? 'Continue on floor ' : 'Lanjutkan lantai ') + floor;
  const startLabel = (saved) => (saved
    ? (lang === 'en' ? 'Start a new demo' : 'Mulai demo baru')
    : (lang === 'en' ? 'Start your shift' : 'Mulai shift')) + ' →';

  // A click in the capture phase also checks what happens before the Home UI
  // processes the browser's storage notification.
  async function changeFromWriter(change, earlyClick) {
    await evaluate(home, (k, selector) => {
      window.storageHandled = new Promise(resolve => {
        function onChange(event) {
          if (event.storageArea !== localStorage || (event.key !== k && event.key !== null)) return;
          window.removeEventListener('storage', onChange, true);
          if (selector) document.querySelector(selector).click();
          setTimeout(resolve, 0);
        }
        window.addEventListener('storage', onChange, true);
      });
    }, key, earlyClick ?? null);
    await change();
    await evaluate(home, () => window.storageHandled);
  }
  async function buttons() {
    return evaluate(home, () => {
      const resume = document.querySelector('#pd-continue');
      return [resume?.checkVisibility() ? resume.textContent : null, document.querySelector('#pd-start').textContent.trim()];
    });
  }
  try {
    await writer.loadURL(url);
    await write(writer, older);
    await home.loadURL(url);
    assert.deepEqual(await buttons(), [label(5), startLabel(true)]);
    await evaluate(home, () => {
      document.querySelector('.pd-settings').open = true;
      document.querySelector('#pd-quality').focus();
      window.prompts = [];
      window.confirm = message => { window.prompts.push(message); return false; };
    });

    // The writer loads and saves the other checkpoint via the real demo UI.
    await changeFromWriter(() => write(writer, newer));
    await writer.loadURL(url);
    await click(writer, '#pd-continue');
    await click(writer, '#pd-pause');
    await click(writer, '#pd-menu');
    const latest = await read(writer);
    assert.equal(latest.run.floor, 3);
    assert.deepEqual(latest.pose, newer.pose);
    const updatedButtons = await buttons();
    const keptFocus = await evaluate(home, () => document.querySelector('.pd-settings').open && document.activeElement.id === 'pd-quality');
    await evaluate(home, k => {
      window.resumedWrites = [];
      const writeItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function (name, value) {
        if (name === k) window.resumedWrites.push(JSON.parse(value));
        return writeItem.call(this, name, value);
      };
      const resume = document.querySelector('#pd-continue');
      resume.focus();
      // Pause in the same input event so no animation frame changes the restored run.
      resume.addEventListener('click', () => document.querySelector('#pd-pause').click(), { once: true });
    }, key);
    await press(home, 'Enter', 13);
    assert.ok(await evaluate(home, () => document.querySelector('#pd-resume')?.checkVisibility()), 'Enter did not resume the shift');
    const resumed = await read(home);
    assert.deepEqual({ floor: resumed.run.floor, pose: resumed.pose }, { floor: 3, pose: newer.pose }, 'Continue wrote the wrong checkpoint');
    assert.deepEqual(resumed.run, latest.run);
    for (const write of await evaluate(home, () => window.resumedWrites)) {
      assert.equal(write.run.floor, 3);
      assert.deepEqual(write.pose, newer.pose);
    }
    assert.deepEqual(updatedButtons, [label(3), startLabel(true)]);
    assert.ok(keptFocus, 'checkpoint update displaced the focused setting');

    await changeFromWriter(() => write(writer, older));
    assert.ok(await evaluate(home, () => document.querySelector('#pd-resume').checkVisibility()), 'paused shift was displaced');
    await click(home, '#pd-menu');
    assert.deepEqual((await read(home)).pose, newer.pose, 'paused shift retained its position');

    // Activate while the button still describes floor 3 but storage already has floor 5.
    await changeFromWriter(() => write(writer, older), '#pd-continue');
    await click(home, '#pd-pause');
    await click(home, '#pd-menu');
    const raced = await read(home);
    assert.equal(raced.run.floor, older.run.floor);
    assert.deepEqual(raced.pose, older.pose);

    await evaluate(home, () => document.querySelector('#pd-continue').focus());
    await changeFromWriter(() => write(writer, null), '#pd-continue');
    assert.equal(await read(home), null, 'stale Continue resurrected a removed save');
    assert.deepEqual(await buttons(), [null, startLabel(false)]);
    assert.equal(await evaluate(home, () => document.activeElement.id), 'pd-start');

    await changeFromWriter(() => write(writer, newer), '#pd-start');
    assert.deepEqual(await buttons(), [label(3), startLabel(true)]);
    assert.deepEqual(await evaluate(home, () => window.prompts), [lang === 'en'
      ? 'Replace the saved demo progress with a new shift?' : 'Ganti progres demo tersimpan dengan shift baru?']);
    assert.equal(await evaluate(home, k => localStorage.getItem(k), key), JSON.stringify(newer), 'canceling replacement changed the save');
    assert.equal(await evaluate(home, () => document.activeElement.id), 'pd-start');

    await evaluate(home, () => document.querySelector('#pd-continue').focus());
    await press(home, 'Tab', 9);
    assert.equal(await evaluate(home, () => document.activeElement.id), 'pd-start', 'Tab order after checkpoint creation');
    await changeFromWriter(() => evaluate(writer, () => localStorage.clear()), '#pd-start');
    assert.equal(await evaluate(home, () => window.prompts.length), 1, 'New Shift prompted after a clear');
    const fresh = await read(home);
    assert.equal(fresh.run.floor, 5, 'New Shift did not start');
    await changeFromWriter(() => write(writer, newer));
    await click(home, '#pd-pause');
    const live = await read(home);
    assert.equal(live.run.floor, fresh.run.floor, 'remote save displaced the active shift');
    assert.deepEqual(live.pose, fresh.pose);
  } finally {
    writer.destroy();
    home.destroy();
  }
}

app.on('window-all-closed', () => {}); // Each language uses a fresh session.
const timeout = setTimeout(() => { console.error('Timed out checking demo Home'); app.exit(1); }, 90000);
app.whenReady().then(async () => {
  const server = await createServer({ mode: 'demo', server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
  try {
    await server.listen();
    for (const lang of ['id', 'en']) {
      await check(server.resolvedUrls.local[0], lang);
      console.log(`PASS public demo Home across two windows (${lang})`);
    }
  } finally {
    await server.close();
    clearTimeout(timeout);
  }
}).then(() => app.exit(0)).catch(error => { console.error(error); app.exit(1); });
