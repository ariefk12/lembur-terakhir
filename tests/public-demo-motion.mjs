import assert from 'node:assert/strict';
import { app, BrowserWindow } from 'electron';
import { createServer } from 'vite';

const settingsKey = 'lt_public_demo_settings_v1';
let phase = 'starting Electron';

// Sample the camera passed to the renderer and the UV uniform on the screen pass.
// The eight controlled frames advance the game's clock by 50 ms apiece.
async function sampleEffects() {
  const gl = document.querySelector('#game-canvas').getContext('webgl2');
  const { OfficeVisuals } = await import('/src/visuals.ts');
  const render = OfficeVisuals.prototype.render;
  let height;
  OfficeVisuals.prototype.render = function (scene, camera, elapsed) {
    render.call(this, scene, camera, elapsed);
    height = camera.position.y;
  };
  const frame = () => new Promise(requestAnimationFrame);
  const key = (type, code) => document.body.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
  const toggleUV = () => { key('keydown', 'KeyU'); key('keyup', 'KeyU'); };
  const realNow = performance.now.bind(performance);
  let time = realNow();
  performance.now = () => time;
  await frame();
  toggleUV();
  key('keydown', 'KeyW');
  try {
    const heights = [];
    for (let i = 0; i < 8; i++) {
      time += 50;
      await frame();
      heights.push(height);
    }
    const screen = gl.getParameter(gl.CURRENT_PROGRAM);
    const uv = gl.getUniform(screen, gl.getUniformLocation(screen, 'uUvTint'));
    return { bob: Math.max(...heights) - Math.min(...heights), uv };
  } finally {
    key('keyup', 'KeyW');
    toggleUV();
    OfficeVisuals.prototype.render = render;
    // Restore the browser clock without letting the next game frame go backwards.
    if (time > realNow()) await new Promise(resolve => setTimeout(resolve, Math.ceil(time - realNow())));
    delete performance.now;
  }
}

async function check(origin, lang, reduce) {
  const win = new BrowserWindow({ show: false, width: 640, height: 480,
    webPreferences: { backgroundThrottling: false, partition: `demo-motion-${lang}-${reduce}` } });
  const web = win.webContents;
  const evaluate = (fn, ...args) => web.executeJavaScript(`(${fn})(...${JSON.stringify(args)})`, true);
  const url = new URL('?lang=' + lang, origin).href;
  const reload = () => win.loadURL(url);
  const click = selector => evaluate(s => document.querySelector(s).click(), selector);
  const quality = value => evaluate(v => {
    const select = document.querySelector('#pd-quality');
    select.value = v;
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);
  const stored = () => evaluate(k => navigator.locks.request(k, () => JSON.parse(localStorage.getItem(k))), settingsKey);
  const emulate = value => web.debugger.sendCommand('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: value ? 'reduce' : 'no-preference' }],
  });
  const systemReduced = () => evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const label = lang === 'id' ? 'Kurangi kedipan dan gerakan kamera' : 'Reduce flashing and camera motion';
  async function control() {
    return evaluate(() => {
      const panel = document.querySelector('.pd-settings');
      if (!panel.open) panel.querySelector('summary').click();
      const checkbox = panel.querySelector('#pd-reduced');
      return [checkbox.labels[0].textContent.trim(), checkbox.checked];
    });
  }
  async function system(value) {
    await emulate(value);
    await evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.equal(await systemReduced(), value);
  }
  function expectEffects(sample, expected) {
    assert.ok(expected ? sample.bob === 0 : sample.bob > 0.04, 'walking camera range: ' + sample.bob);
    assert.ok(expected ? sample.uv === 0 : sample.uv > 0.8, 'UV tint: ' + sample.uv);
  }

  try {
    const scenario = `${lang}, system reduce=${reduce}`;
    phase = `initializing the renderer (${scenario})`;
    // A new BrowserWindow can accept a debugger attachment before it has a renderer
    // to answer the media command. Commit a blank document before attaching.
    await win.loadURL('about:blank');
    web.debugger.attach();
    phase = `setting the initial media preference (${scenario})`;
    await emulate(reduce);
    phase = `loading ${url}`;
    await reload();
    assert.equal(await systemReduced(), reduce);
    phase = `checking motion settings and rendered frames (${scenario})`;
    assert.equal(await stored(), null);
    const home = await control();
    await click('#pd-start');
    const sample = await evaluate(sampleEffects);
    await click('#pd-pause');
    const paused = await control();
    console.log(`${lang} system reduce=${reduce}: Home=${home[1]}, Pause=${paused[1]}, camera range=${sample.bob.toFixed(5)}, UV tint=${sample.uv.toFixed(5)}`);
    assert.deepEqual(home, [label, reduce]);
    assert.deepEqual(paused, [label, reduce]);
    expectEffects(sample, reduce);
    await system(!reduce);
    assert.deepEqual(await control(), [label, !reduce], 'open Pause follows the OS');
    assert.equal(await stored(), null);
    await system(reduce);

    // Other settings must survive a reload without persisting the OS default.
    await quality('low');
    assert.deepEqual(await stored(), { quality: 'low', muted: false });
    await click('#pd-menu');
    await control();
    await click('#pd-muted');
    assert.deepEqual(await stored(), { quality: 'low', muted: true });
    await system(!reduce);
    assert.deepEqual(await control(), [label, !reduce]);
    await reload();
    assert.deepEqual(await control(), [label, !reduce]);
    assert.equal(await evaluate(() => document.querySelector('#pd-quality').value), 'low');
    assert.equal(await evaluate(() => document.querySelector('#pd-muted').checked), true);

    await quality('medium'); // Enable the screen pass for the override checks.
    await click('#pd-reduced'); // Explicit Home choice.
    assert.equal((await stored()).reduced, reduce);
    await reload();
    assert.deepEqual(await control(), [label, reduce]);
    await click('#pd-continue');
    expectEffects(await evaluate(sampleEffects), reduce);
    await click('#pd-pause');
    assert.deepEqual(await control(), [label, reduce]);
    await system(reduce);
    await click('#pd-reduced'); // Explicit Pause choice, opposite the OS.
    assert.equal((await stored()).reduced, !reduce);
    await system(!reduce);
    await system(reduce);
    assert.deepEqual(await control(), [label, !reduce], 'open Pause retains the explicit choice');
    await click('#pd-muted');
    assert.deepEqual(await stored(), { quality: 'medium', reduced: !reduce, muted: false });
    await click('#pd-resume');
    expectEffects(await evaluate(sampleEffects), !reduce);
    await click('#pd-pause');
    await click('#pd-menu');
    await reload();
    assert.deepEqual(await control(), [label, !reduce]);

    // Existing v1 settings: only a real boolean can identify a saved choice.
    for (const legacy of [{}, { reduced: 'false' }, { reduced: !reduce }]) {
      await evaluate((k, value) => localStorage.setItem(k, JSON.stringify(value)), settingsKey,
        { quality: 'medium', muted: true, ...legacy });
      await reload();
      const expected = typeof legacy.reduced === 'boolean' ? legacy.reduced : reduce;
      assert.deepEqual(await control(), [label, expected]);
      await click('#pd-continue');
      expectEffects(await evaluate(sampleEffects), expected);
      await click('#pd-pause');
      assert.deepEqual(await control(), [label, expected]);
      await click('#pd-menu');
    }
  } finally {
    win.destroy();
  }
}

app.on('window-all-closed', () => {});
const timeout = setTimeout(() => { console.error(`Motion test timed out while ${phase}`); app.exit(1); }, 120000);
app.whenReady().then(async () => {
  phase = 'starting Vite';
  const server = await createServer({ mode: 'demo', server: { host: '127.0.0.1', hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
  try {
    await server.listen();
    const origin = server.resolvedUrls.local[0];
    console.log(`Testing standalone demo at ${origin}`);
    for (const lang of ['en', 'id']) {
      for (const reduce of [true, false]) await check(origin, lang, reduce);
    }
  } finally {
    await server.close();
    clearTimeout(timeout);
  }
}).then(() => app.exit(0)).catch(error => { console.error(error); app.exit(1); });
