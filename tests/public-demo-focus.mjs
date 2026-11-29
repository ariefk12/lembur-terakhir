import assert from 'node:assert/strict';
import { app, BrowserWindow } from 'electron';
import { createServer } from 'vite';

const checkpoint = {
  schema: 1, protocol: 'public-demo-1', savedAt: '2026-01-01T00:00:00.000Z',
  pose: { x: 2, z: -4, yaw: Math.PI }, // In interaction range of the laptop.
  run: { floor: 5, sanity: 80, caffeine: 60, task: false, coffee: false, cat: false,
    activeSeconds: 40, decisions: [], revisions: 0, firstLaptopSeconds: null },
};
const keys = {
  Tab: ['Tab', 9], Enter: ['Enter', 13, '\r'], ' ': ['Space', 32, ' '],
  p: ['KeyP', 80], e: ['KeyE', 69], Escape: ['Escape', 27],
};

async function check(origin, lang, embedded) {
  const context = embedded ? 'embedded' : 'standalone';
  const win = new BrowserWindow({ show: false, width: 700, height: 600,
    webPreferences: { partition: `demo-focus-${lang}-${context}`, backgroundThrottling: false } });
  const web = win.webContents;
  const evaluate = (fn, ...args) => {
    const frame = embedded ? web.mainFrame.frames[0] : web.mainFrame;
    return frame.executeJavaScript(`(${fn})(...${JSON.stringify(args)})`, true);
  };
  const focus = selector => evaluate(s => document.querySelector(s).focus(), selector);
  async function active() {
    if (embedded) {
      const outer = await web.executeJavaScript('document.activeElement.id');
      if (outer !== 'demo') return outer;
    }
    return evaluate(() => {
      const el = document.activeElement;
      return el.id || (el.dataset.step ? 'step' + el.dataset.step : el.localName);
    });
  }
  async function press(key, modifiers = 0) {
    const [code, windowsVirtualKeyCode, text = ''] = keys[key];
    const event = { key, code, windowsVirtualKeyCode, modifiers };
    await web.debugger.sendCommand('Input.dispatchKeyEvent', { ...event, type: 'keyDown', text });
    await web.debugger.sendCommand('Input.dispatchKeyEvent', { ...event, type: 'keyUp' });
  }
  async function tab(modifiers = 0) {
    await evaluate(() => { window.lastTab = null; });
    await press('Tab', modifiers);
    const event = await evaluate(() => window.lastTab);
    assert.equal(event?.trusted, true, 'Chromium delivered a trusted Tab');
    return event.prevented;
  }
  async function edges(lastSelector) {
    await evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)));
    await tab(8); // Shift
    const backward = await active();
    await focus(lastSelector);
    await tab();
    return [backward, await active()];
  }
  async function laptop() {
    await evaluate(async () => {
      const prompt = document.querySelector('#pd-interact');
      for (let i = 0; i < 120 && !prompt.checkVisibility(); i++) await new Promise(requestAnimationFrame);
      if (!prompt.checkVisibility()) throw Error('Laptop interaction did not appear');
    });
    await press('e');
    assert.equal(await active(), 'step1');
  }
  try {
    const url = new URL('?lang=' + lang, origin).href;
    // The two host buttons make focus leaving the genuine Vite demo observable in Electron.
    await win.loadURL(embedded ? new URL('tests/public-demo-focus.html', origin).href : url);
    await evaluate(value => localStorage.setItem('lt_public_demo_checkpoint_v1', JSON.stringify(value)), checkpoint);
    if (embedded) {
      await web.executeJavaScript(`new Promise(resolve => {
        const frame = document.querySelector('#demo');
        frame.addEventListener('load', () => resolve(true), { once: true });
        frame.src = ${JSON.stringify(url)};
      })`);
    } else {
      await win.loadURL(url);
    }
    web.debugger.attach();
    await evaluate(() => window.addEventListener('keydown', e => {
      if (e.key === 'Tab') window.lastTab = { trusted: e.isTrusted, prevented: e.defaultPrevented };
    }));
    await focus('.pd-home summary');
    assert.equal(await tab(), false, 'Home allows Tab to leave its last control');
    if (embedded) assert.equal(await active(), 'after');
    await focus('#pd-continue');
    await press('Enter');
    await press('p');
    assert.equal(await active(), 'pd-resume');
    const pauseEdges = await edges('summary');
    await focus('#pd-resume');
    await press('Escape');
    assert.equal(await evaluate(() => document.querySelector('.pd-modal').hidden), true);
    await laptop();
    const laptopEdges = await edges('#pd-cancel-task');
    assert.deepEqual({ pauseEdges, laptopEdges }, {
      pauseEdges: ['summary', 'pd-resume'], laptopEdges: ['pd-cancel-task', 'step1'],
    }, 'Shift+Tab from the first action and Tab from the last');

    await press('Enter');
    assert.equal(await active(), 'step2');
    await press('p');
    assert.equal(await active(), 'pd-resume');
    assert.equal(await evaluate(() => document.querySelector('.pd-task').checkVisibility()), false);
    await tab(8);
    assert.equal(await active(), 'summary', 'Pause above the laptop owns focus');
    await press('Enter');
    assert.equal(await evaluate(() => document.querySelector('.pd-settings').open), true);
    for (const id of ['pd-language', 'pd-quality', 'pd-muted', 'pd-reduced']) {
      assert.equal(await tab(), false, 'native Tab within expanded settings');
      assert.equal(await active(), id);
    }
    const reduced = () => evaluate(() => document.querySelector('#pd-reduced').checked);
    const before = await reduced();
    await press(' ');
    assert.equal(await reduced(), !before, 'Space toggles the focused checkbox');
    await tab();
    assert.equal(await active(), 'pd-resume');
    await tab(8);
    assert.equal(await active(), 'pd-reduced');
    for (const modifier of [1, 2, 4]) { // Alt, Control, Meta with Shift+Tab at the first action.
      await focus('#pd-resume');
      assert.equal(await tab(modifier | 8), false, 'modified shortcut remains available');
    }
    await focus('#pd-resume');
    await press('Enter');
    assert.equal(await active(), 'step2', 'Resume restores the enabled step');
    assert.deepEqual(await edges('#pd-cancel-task'), ['pd-cancel-task', 'step2']);
    await press('Enter');
    assert.equal(await active(), 'step3');
    await tab();
    assert.equal(await active(), 'pd-cancel-task');
    await press('Enter');
    assert.equal(await evaluate(() => document.querySelector('.pd-modal').hidden), true);
    await laptop(); // Deliberate cancel returns to gameplay and a new revision starts at step one.
    await press('p');
    await tab();
    assert.equal(await active(), 'pd-menu');
    await tab();
    assert.equal(await active(), 'pd-stop');
    await press('Enter');
    assert.equal(await active(), 'pd-end-title');
    await focus('#pd-replay');
    assert.equal(await tab(), false, 'Results allows Tab to leave its last control');
    if (embedded) assert.equal(await active(), 'after');
    console.log(`PASS public demo keyboard focus (${lang}, ${context})`);
  } finally {
    win.destroy();
  }
}

app.on('window-all-closed', () => {});
const timeout = setTimeout(() => { console.error('Timed out checking keyboard focus'); app.exit(1); }, 90000);
app.whenReady().then(async () => {
  const server = await createServer({ mode: 'demo', server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
  try {
    await server.listen();
    for (const lang of ['en', 'id']) {
      for (const embedded of [false, true]) await check(server.resolvedUrls.local[0], lang, embedded);
    }
  } finally {
    await server.close();
    clearTimeout(timeout);
  }
}).then(() => app.exit(0)).catch(error => { console.error(error); app.exit(1); });
