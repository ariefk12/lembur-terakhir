import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { app } from 'electron';
import { build, preview } from 'vite';
import { route } from './parking-route.mjs';

const profile = mkdtempSync(join(tmpdir(), 'lembur-parking-prompt-browser-'));
app.setPath('userData', profile);
app.on('window-all-closed', () => {});

const baseline = process.argv.includes('--baseline');
const args = process.argv.slice(2).filter(arg => !arg.startsWith('--'));
const evidence = args[0] ? resolve(args[0]) : null;

// Read the actual model's projected Face mesh and camera from Three's production scene.
async function observe() {
  const threeLink = [...document.querySelectorAll('link[rel="modulepreload"]')].find(link => /\/three-[^/]+\.js$/.test(link.href));
  const three = await import(threeLink.href);
  const Scene = Object.values(three).find(value => typeof value === 'function' && /\bthis\.isScene\s*=(?!=)/.test(String(value)));
  const original = Scene.prototype.onAfterRender;
  let actor, face, world, projected;
  Scene.prototype.onAfterRender = function (renderer, scene, camera) {
    original.call(this, renderer, scene, camera);
    if (!scene.children.some(child => child.name === 'officeWorldRoot')) return;
    const pose = { x: camera.position.x, z: camera.position.z, yaw: camera.rotation.y };
    if (pose.z < 25) { window.parkingLayout = { pose }; return; }
    if (!actor?.parent) actor = scene.getObjectByName('hantu_pocong_parkir');
    face ??= actor?.getObjectByName('Parking shroud')?.getObjectByName('Face');
    let projection = null;
    if (face) {
      const bounds = face.geometry.boundingBox;
      if (!bounds) face.geometry.computeBoundingBox();
      const { min, max } = face.geometry.boundingBox;
      const canvas = renderer.domElement.getBoundingClientRect();
      world ??= face.position.clone(); projected ??= world.clone();
      const corners = [];
      for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) {
        world.set(x, y, z).applyMatrix4(face.matrixWorld);
        if (projected.copy(world).applyMatrix4(camera.matrixWorldInverse).z >= 0) continue;
        projected.copy(world).project(camera);
        corners.push([canvas.left + (projected.x + 1) * canvas.width / 2, canvas.top + (1 - projected.y) * canvas.height / 2]);
      }
      if (corners.length === 8) projection = {
        left: Math.min(...corners.map(v => v[0])), right: Math.max(...corners.map(v => v[0])),
        top: Math.min(...corners.map(v => v[1])), bottom: Math.max(...corners.map(v => v[1])),
      };
    }
    window.parkingLayout = { pose, projection, mode: actor?.userData.ghostMode };
  };
}

function geometry() {
  const { pose, projection, mode } = window.parkingLayout;
  const dock = document.getElementById('lt26-hud-dock');
  const prompt = document.getElementById('lt-interact-prompt');
  const label = document.getElementById('lt-interact-label');
  const action = document.getElementById('lt-interact-btn');
  const rect = element => element.getBoundingClientRect().toJSON();
  const overlap = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
    Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  const clipped = element => {
    const box = rect(element), frame = rect(dock);
    return { left: Math.max(box.left, frame.left), top: Math.max(box.top, frame.top),
      right: Math.min(box.right, frame.right), bottom: Math.min(box.bottom, frame.bottom) };
  };
  const visible = element => element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const size = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
  const inView = !!projection && visible(document.getElementById('game-canvas')) && overlap(projection, size) > 0;
  const area = inView ? overlap(projection, size) : 0;
  const covered = [...dock.children].filter(visible).map(element => [element.id || element.className,
    area ? Math.round(overlap(projection, clipped(element)) / area * 100) : 0]);
  const button = rect(action), name = rect(label);
  const x = (button.left + button.right) / 2, y = (button.top + button.bottom) / 2;
  return { viewport: [innerWidth, innerHeight], coarse: matchMedia('(pointer:coarse)').matches,
    pose, mode, face: projection, inView, covered, dock: rect(dock), prompt: rect(prompt),
    promptVisible: visible(prompt), label: label.textContent, labelFullyShown: visible(label) && overlap(name, clipped(prompt)) >= name.width * name.height - 1,
    button: { x, y, width: button.width, height: button.height, ready: visible(action) && action.contains(document.elementFromPoint(x, y)) } };
}

const readFrames = (js, duration) => js((source, ms) => {
  const measure = new Function(`return (${source})`)();
  return new Promise(resolve => {
    const start = performance.now(), samples = [];
    function sample(now) {
      samples.push(measure());
      if (now - start < ms) requestAnimationFrame(sample);
      else resolve(samples);
    }
    requestAnimationFrame(sample);
  });
}, String(geometry), duration);

async function exercise(origin, narrow, lang) {
  const size = narrow ? [390, 844] : [1080, 720];
  const tag = narrow ? 'narrow' : 'desktop';
  const row = { viewport: size, lang };
  const open = lang === 'en' ? /Open/i : /Buka/;
  const close = lang === 'en' ? /Close/i : /Tutup/;
  const atrium = lang === 'en' ? /Atrium/i : /Atrium/;
  let approach;
  const result = await route(origin, lang, {
    seed: 'V89-PARKING-BASELINE',
    async beforeHome({ send }) {
      await send('Emulation.setDeviceMetricsOverride', { width: size[0], height: size[1], mobile: narrow, deviceScaleFactor: 1 });
    },
    home: ({ js }) => js(observe),
    async shift({ activate, js }) {
      if (narrow) await activate('#lt-hud-drawer-toggle', 'Space');
      await activate('#lt-hud-btn-settings');
      await activate('#lt-quality-group [data-quality="low"]');
      await activate('#lt-settings-close');
      if (narrow && await js(() => document.getElementById('lt-hud-drawer-toggle').getAttribute('aria-expanded') === 'true')) {
        await activate('#lt-hud-drawer-toggle', 'Space');
      }
    },
    pose: js => js(() => window.parkingLayout?.pose),
    parkingApproach({ js }) { approach = readFrames(js, 2200); },
    async parking({ activate, frames, js, press, send, wait, walk, web }) {
      const screen = () => js(geometry);
      const aim = () => wait('Pocong GLB in view beside the active parking door', async () => {
        const state = await screen();
        return state.inView && state.promptVisible && close.test(state.label) && atrium.test(state.label) && state;
      });
      function summarize(samples) {
        const seen = samples.filter(s => s.pose.z > 29.6 && s.inView && s.promptVisible && atrium.test(s.label));
        const overlaps = {};
        for (const sample of seen) for (const [panel, percent] of sample.covered) {
          if (percent > 0) overlaps[panel] = { frames: (overlaps[panel]?.frames ?? 0) + 1, maxPercent: Math.max(overlaps[panel]?.maxPercent ?? 0, percent) };
        }
        return { frames: seen.length, overlaps };
      }
      async function capture(name, coarse) {
        await delay(170);
        row[name] = await aim();
        const state = row[name];
        assert.deepEqual(state.viewport, size);
        assert.equal(state.coarse, coarse, tag + ' CSS pointer mode');
        state.sample = summarize(await readFrames(js, 400));
        console.log(tag, name, 'face coverage:', JSON.stringify(state.covered));
        if (evidence) await writeFile(join(evidence, `${tag}-${name}.png`), (await web.capturePage()).toPNG());
      }
      row.approach = summarize(await approach);
      if (!narrow) {
        await capture('touchFull', true);
        await activate('#lt-panel-options');
        await activate('[data-panel-mode="hidden"]');
        await capture('touchCompact', true);
        await activate('#lt-panel-options');
        await activate('[data-panel-mode="full"]');
        await activate('#lt-hud-btn-settings', 'Space');
        await activate('#lt-toggle-touch-btn');
        await activate('#lt-settings-close');
        await send('Emulation.setTouchEmulationEnabled', { enabled: false });
      }
      await wait('transient arrival toast to clear', () => js(() => !document.querySelector('#lt26-hud-dock .lt-toast-banner.is-visible')));
      await capture('full', narrow);
      await activate('#lt-panel-options');
      await activate('[data-panel-mode="hidden"]');
      await capture('compact', narrow);
      await press('KeyM');
      await wait('Parking map above gameplay', () => js(() => document.querySelector('[data-map-current]')?.checkVisibility()));
      row.map = await screen();
      assert.equal(row.map.promptVisible, false, 'modal map hides the gameplay dock');
      if (evidence) await writeFile(join(evidence, `${tag}-map.png`), (await web.capturePage()).toPNG());
      await press('Escape');
      await aim();
      if (baseline) return;

      await press('KeyQ');
      row.windup = await wait('Pocong wind-up after looking away', async () => {
        const state = await screen(); return state.mode === 'telegraph' && Math.cos(state.pose.yaw) > .99999 && state;
      }, 5500);
      assert.equal(row.windup.inView, false, 'turning away places the winding-up model outside the viewport');
      await delay(90); // Allow the real 180° turn to finish before pressing the same action again.
      await press('KeyQ');
      await wait('Pocong held when looking back', async () => (await aim()).mode === 'held');

      await walk('x', 0.1, .16);
      await walk('z', 32.0, .18);
      row.walked = await screen();
      assert.ok(!row.walked.promptVisible || !atrium.test(row.walked.label), 'the door leaves interaction range on foot');
      await walk('z', 30.68, .09);
      await walk('x', 1, .14);
      await aim();
      await press('KeyQ');
      await wait('facing the parking doorway for E', async () => Math.cos((await screen()).pose.yaw) > .99999);
      await delay(100);
      const eStart = await screen();
      await press('KeyE');
      await wait('normal E closes the parking door from ' + JSON.stringify({ pose: eStart.pose, label: eStart.label }), async () => {
        const state = await screen(); return state.promptVisible && open.test(state.label) && atrium.test(state.label);
      });
      const action = await wait('reopen button receives pointer input', async () => {
        const state = await screen(); return state.button.ready && state.button;
      });
      const { x, y } = action;
      await js(() => {
        window.parkingActionClicked = false;
        document.getElementById('lt-interact-btn').addEventListener('click', event => { window.parkingActionClicked = event.isTrusted; }, { once: true });
      });
      if (narrow) {
        await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      } else {
        await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
        await send('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', x, y, clickCount: 1 });
        await send('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', x, y, clickCount: 1 });
      }
      await frames();
      await wait('trusted click on the door action at ' + JSON.stringify(action), () => js(() => window.parkingActionClicked));
      await wait('door reopens from its visible action', async () => close.test((await screen()).label));
      await press('KeyQ');
      await wait('turn toward the center of Parking finishes', async () => Math.cos((await screen()).pose.yaw) < -.99999);
      await delay(90);
      await aim();
      row.doorRoundTrip = true;
    },
  });
  assert.deepEqual(result.extras.episode.photos, ['hantu_pocong_parkir']);
  return row;
}

async function run() {
  const work = await mkdtemp(join(tmpdir(), 'lembur-parking-prompt-build-'));
  let server;
  try {
    if (evidence) await mkdir(evidence);
    await build({ mode: 'production', logLevel: 'silent', build: { outDir: work, emptyOutDir: true } });
    server = await preview({ configFile: false, build: { outDir: work }, preview: { host: '127.0.0.1', port: 0 } });
    const origin = server.resolvedUrls.local[0];
    const cases = [await exercise(origin, false, 'id'), await exercise(origin, true, 'en')];
    if (evidence) await writeFile(join(evidence, 'rectangles.json'), JSON.stringify(cases, null, 2) + '\n');
    if (!baseline) for (const row of cases) {
      assert.ok(row.approach.frames > 0, 'sampled visible prompted frames while entering');
      assert.deepEqual(row.approach.overlaps, {}, 'doorway approach leaves the face clear');
      for (const mode of ['full', 'compact', 'touchFull', 'touchCompact'].filter(mode => row[mode])) {
        const state = row[mode];
        assert.ok(state.sample.frames >= 5, `sampled gameplay in ${row.viewport}/${mode}`);
        assert.deepEqual(state.sample.overlaps, {}, `dock covers Pocong in ${row.viewport}/${mode}`);
        assert.ok(state.labelFullyShown && state.button.ready, `door text and hit target remain usable in ${row.viewport}/${mode}`);
      }
    }
  } finally {
    if (server) await new Promise(done => server.httpServer.close(done));
    await rm(work, { recursive: true, force: true });
  }
}

const timeout = setTimeout(() => { console.error('Parking prompt fixture timed out'); app.exit(1); }, 150000);
app.whenReady().then(run).then(() => { clearTimeout(timeout); app.exit(0); })
  .catch(error => { clearTimeout(timeout); console.error(error); app.exit(1); });
