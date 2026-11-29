import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import { arch, cpus, loadavg, release, tmpdir, totalmem } from 'node:os';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const implementation = fileURLToPath(import.meta.url);
const seed = 'V89-PARKING-BASELINE';
const viewport = { width: 1080, height: 720, mobile: false, deviceScaleFactor: 1 };
const beforeMs = 1000, afterMs = 2000;

function observeHome() {
  window.parkingHomeObserver = true;
  performance.setResourceTimingBufferSize(1000);
  function firstReadyFrame() {
    const start = document.getElementById('lt-btn-start');
    if (start && !start.disabled && start.checkVisibility() && !document.getElementById('lt-boot')) {
      window.homeReady = { t: performance.now(), controlled: !!navigator.serviceWorker.controller };
    } else requestAnimationFrame(firstReadyFrame);
  }
  requestAnimationFrame(firstReadyFrame);
}

// The already-loaded production Three module supplies its real Scene callbacks.
// Read the player camera and observe submissions without changing simulation, shaders or WebGL commands.
async function observeDraws() {
  const link = [...document.querySelectorAll('link[rel=modulepreload]')].find(el => /\/three-[^/]+\.js$/.test(el.href));
  const three = await import(link.href);
  const Scene = Object.values(three).find(value => typeof value === 'function' && /\bthis\.isScene\s*=(?!=)/.test(String(value)));
  if (!Scene) throw Error('Production Three Scene export is unavailable');
  const data = window.parkingBenchmark = { raf: [], draws: [], meshes: {} };
  const begin = Scene.prototype.onBeforeRender, end = Scene.prototype.onAfterRender;
  const watched = new WeakSet();
  let ghost, childCount, nextSearch = 0, pending;
  function raf() {
    data.raf.push(performance.now());
    if (data.mapKey !== undefined && data.mapVisible === undefined) {
      const current = document.querySelector('[data-map-current]');
      if (current?.checkVisibility()) data.mapVisible = { t: performance.now(), location: current.textContent };
    }
    requestAnimationFrame(raf);
  }
  requestAnimationFrame(raf);
  window.addEventListener('keydown', event => {
    if (data.mapArmed && event.isTrusted && event.code === 'KeyM' && !event.repeat && data.mapKey === undefined) {
      data.mapKey = performance.now();
    }
  }, true);
  Scene.prototype.onBeforeRender = function (renderer, scene, camera, target) {
    begin.call(this, renderer, scene, camera, target);
    if (target || !scene.children.some(child => child.name === 'officeWorldRoot')) return;
    const t = performance.now();
    pending = t;
    data.pose = { x: camera.position.x, z: camera.position.z, yaw: camera.rotation.y };
    if (!data.format) {
      const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info');
      data.format = { viewport: [innerWidth, innerHeight], windowDpr: devicePixelRatio,
        canvas: [gl.drawingBufferWidth, gl.drawingBufferHeight], rendererPixelRatio: renderer.getPixelRatio(),
        webglVersion: gl.getParameter(gl.VERSION), gpu: info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL),
        gpuVendor: info && gl.getParameter(info.UNMASKED_VENDOR_WEBGL), visibility: document.visibilityState };
    }
    if ((!ghost || !ghost.parent) && t >= nextSearch) {
      ghost = scene.getObjectByName('hantu_pocong_parkir');
      childCount = -1;
      nextSearch = t + 250;
    }
    if (ghost && childCount !== ghost.children.length) {
      childCount = ghost.children.length;
      for (const group of ghost.children) group.traverse(mesh => {
        if (!mesh.isMesh || watched.has(mesh)) return;
        watched.add(mesh);
        const previous = mesh.onBeforeRender;
        const model = group.name === 'Parking shroud' ? 'glb' : 'fallback';
        mesh.onBeforeRender = function (...args) {
          // A frustum submission can still be hidden by level geometry.
          if (data.pose.z >= 27 && Math.abs(data.pose.x - 1) < 1.5 && Math.cos(data.pose.yaw) < -.99) {
            data.meshes[model] ??= { t: performance.now(), pose: data.pose };
          }
          previous.apply(this, args);
        };
      });
    }
  };
  Scene.prototype.onAfterRender = function (renderer, scene, camera) {
    end.call(this, renderer, scene, camera);
    if (pending === undefined) return;
    const t = performance.now();
    data.draws.push([t, t - pending]);
    pending = undefined;
  };
}

function stats(numbers) {
  const samples = [...numbers].sort((a, b) => a - b);
  const round = value => Number(value.toFixed(2));
  const percentile = p => samples.length ? round(samples[Math.ceil(samples.length * p) - 1]) : null;
  return { count: samples.length, p50Ms: percentile(.5), p95Ms: percentile(.95), maxMs: percentile(1),
    over33_33ms: samples.filter(value => value > 1000 / 30).length };
}

function sample(data, eventMs) {
  const raw = segment => {
    const [lo, hi] = segment.map(offset => eventMs + offset);
    const gaps = ticks => ticks.flatMap((t, i) => i && t >= lo && t < hi ? [t - ticks[i - 1]] : []);
    const cpuMs = data.draws.filter(([t]) => t >= lo && t < hi).map(([, ms]) => ms);
    const raf = gaps(data.raf), draws = gaps(data.draws.map(([t]) => t));
    return { relativeWindowMs: segment, rafIntervals: stats(raf), drawIntervals: stats(draws), drawCpu: stats(cpuMs),
      raw: { rafIntervalsMs: raf, drawIntervalsMs: draws, drawCpuMs: cpuMs } };
  };
  return { anchorMsSinceNavigation: eventMs, before: raw([-beforeMs, 0]), after: raw([0, afterMs]) };
}

const pageTotals = rows => rows.reduce((sum, row) => ({ requests: sum.requests + 1,
  encodedBodyBytes: sum.encodedBodyBytes + row.encodedBodyBytes, transferBytes: sum.transferBytes + row.transferBytes,
}), { requests: 0, encodedBodyBytes: 0, transferBytes: 0 });

const httpTotals = rows => ({ requests: rows.length, bodyBytes: rows.reduce((sum, row) => sum + row.bodyBytes, 0) });

async function browserRun(profile, origin, receipt, evidenceDir) {
  const { app, screen } = createRequire(import.meta.url)('electron');
  app.setPath('userData', profile);
  app.on('window-all-closed', () => {});
  try {
    const { route } = await import('../tests/parking-route.mjs');
    await app.whenReady();
    const record = { browser: { electron: process.versions.electron, chromium: process.versions.chrome } };
    const benchmark = {
      seed,
      async beforeHome({ win, send }) {
        win.showInactive();
        record.browser.displayHz = screen.getDisplayMatching(win.getBounds()).displayFrequency;
        await send('Emulation.setDeviceMetricsOverride', viewport);
        await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
        await send('Page.enable');
        await send('Page.addScriptToEvaluateOnNewDocument', { source: `(${observeHome})();` });
      },
      async home({ js, wait }) {
        const home = await js(() => ({ observer: window.parkingHomeObserver, hasReady: !!window.homeReady,
          boot: !!document.getElementById('lt-boot'), disabled: document.getElementById('lt-btn-start')?.disabled, visibility: document.visibilityState }));
        assert.ok(home.observer, 'Home observer injected before navigation: ' + JSON.stringify(home));
        await wait('visible Home frame: ' + JSON.stringify(home), () => js(() => window.homeReady));
        await wait('worker activated', () => js(() => !!navigator.serviceWorker.controller), 15000);
        record.workerActiveMs = await js(() => performance.now());
        await delay(500);
        Object.assign(record, await js(() => {
          const request = r => ({ path: new URL(r.name).pathname, type: r.initiatorType ?? r.entryType,
            startMs: r.startTime, endMs: r.responseEnd, encodedBodyBytes: r.encodedBodySize, transferBytes: r.transferSize,
            workerStartMs: r.workerStart });
          return { timeOrigin: performance.timeOrigin, homeReady: window.homeReady, homeMeasurementEndMs: performance.now(),
            pageResources: [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')]
              .filter(resource => resource.name.startsWith(location.origin + '/')).map(request) };
        }));
        record.homeForeground = pageTotals(record.pageResources.filter(row => row.endMs > 0 && row.endMs <= record.homeReady.t));
        record.homeInitiatedByReady = pageTotals(record.pageResources.filter(row => row.startMs <= record.homeReady.t));
        await js(observeDraws);
      },
      async shift({ js, activate, visible }) {
        await activate('#lt-hud-btn-settings');
        await activate('#lt-quality-group [data-quality="low"]');
        await visible('#lt-auto-resolution');
        if (await js(() => document.getElementById('lt-auto-resolution').checked)) await activate('#lt-auto-resolution', 'Space');
        record.settings = await js(() => ({ quality: document.querySelector('#lt-quality-group .is-active')?.dataset.quality,
          adaptive: document.getElementById('lt-auto-resolution').checked,
          reducedEffects: document.body.classList.contains('lt-comfort-reduced-effects'),
          batterySaver: document.querySelector('#lt-settings-modal [data-comfort="batterySaver"]').checked }));
        assert.deepEqual(record.settings, { quality: 'low', adaptive: false, reducedEffects: false, batterySaver: false });
        await activate('#lt-settings-close');
        await js(() => { window.parkingBenchmark.format = null; });
      },
      pose: js => js(() => window.parkingBenchmark.pose),
      async parking({ js, web, wait, press, activate, frames }) {
        const sighting = await wait('game-recorded Pocong sighting', () => js(() =>
          JSON.parse(localStorage.getItem('lembur_terakhir_ghost_notebook_v83') || '{}').hantu_pocong_parkir));
        const sightMs = sighting.time - record.timeOrigin;
        const glb = await wait('actual Parking GLB submission', () => js(() => window.parkingBenchmark.meshes.glb));
        await wait('end of initial encounter windows', () => js(t => performance.now() >= t, Math.max(sightMs, glb.t) + afterMs));
        if (evidenceDir) await writeFile(join(evidenceDir, '01-parking-after-first-sighting.png'), (await web.capturePage()).toPNG());
        await delay(beforeMs + 250);
        await js(() => { window.parkingBenchmark.mapArmed = true; });
        await press('KeyM');
        const map = await wait('reopened Parking map', () => js(() => window.parkingBenchmark.mapVisible));
        assert.equal(map.location, 'Parkir Karyawan');
        await wait('end of map window', () => js(ms => performance.now() >= window.parkingBenchmark.mapKey + ms, afterMs));
        const data = await js(() => window.parkingBenchmark);
        assert.deepEqual(data.format.viewport, [viewport.width, viewport.height]);
        assert.equal(data.format.rendererPixelRatio, 1);
        assert.equal(data.format.visibility, 'visible');
        if (evidenceDir) await writeFile(join(evidenceDir, '02-map-reopened.png'), (await web.capturePage()).toPNG());
        await press('Escape');
        Object.assign(record, { format: data.format, sighting, meshes: data.meshes,
          firstGlbSubmission: sample(data, glb.t),
          firstSighting: sample(data, sightMs), mapReopen: { ...sample(data, data.mapKey), observedOnRafAfterInputMs: map.t - data.mapKey },
          parkingAssets: await js(() => performance.getEntriesByType('resource').filter(r => /pocong-(visual|parking)-/.test(r.name))
            .map(r => ({ path: new URL(r.name).pathname, startMs: r.startTime, endMs: r.responseEnd,
              workerStartMs: r.workerStart, transferBytes: r.transferSize, encodedBodyBytes: r.encodedBodySize }))) });
        for (const window of [record.firstGlbSubmission, record.firstSighting, record.mapReopen]) {
          for (const segment of [window.before, window.after]) assert.ok(segment.drawIntervals.count > 0 && segment.rafIntervals.count > 0);
        }
        if (evidenceDir) {
          await activate('#lt-panel-options');
          await activate('[data-panel-mode="hidden"]');
          await frames();
          await writeFile(join(evidenceDir, '03-pocong-compact-panel.png'), (await web.capturePage()).toPNG());
        }
      },
    };
    const checkpoint = await route(origin, 'id', benchmark);
    assert.equal(checkpoint.game.challengeSeed, seed);
    record.finalEvidence = { photos: checkpoint.extras.episode.photos, difficulty: checkpoint.extras.episode.difficulty,
      pose: checkpoint.game.playerPos };
    await writeFile(receipt, JSON.stringify(record));
    app.exit(0);
  } catch (error) {
    console.error(error);
    app.exit(1);
  }
}

async function collect(output, repeats) {
  const { build, preview } = await import('vite');
  const electron = createRequire(import.meta.url)('electron');
  assert.ok(Number.isInteger(repeats) && repeats > 0 && repeats <= 10, 'Repeat count must be 1–10');
  await assert.rejects(stat(output), { code: 'ENOENT' }, `Choose a new output directory: ${output}`);
  const working = await mkdtemp(join(tmpdir(), 'lembur-parking-benchmark-'));
  const outDir = join(working, 'build'), evidence = join(working, 'evidence');
  let server;
  try {
    await mkdir(evidence);
    await build({ mode: 'production', build: { outDir, emptyOutDir: true } });
    const requests = [];
    server = await preview({ configFile: false, build: { outDir }, preview: { host: '127.0.0.1', port: 0 }, plugins: [{
      name: 'parking-benchmark-count-http', configurePreviewServer(server) {
        server.middlewares.use((req, res, next) => {
          const startEpochMs = Date.now();
          let bodyBytes = 0;
          const count = (chunk, encoding) => {
            if (typeof chunk === 'string') bodyBytes += Buffer.byteLength(chunk, typeof encoding === 'string' ? encoding : undefined);
            else if (ArrayBuffer.isView(chunk)) bodyBytes += chunk.byteLength;
          };
          // Wrap before Vite's compression middleware so this sees encoded HTTP body chunks.
          const write = res.write, end = res.end;
          res.write = function (chunk, ...args) { count(chunk, args[0]); return write.call(this, chunk, ...args); };
          res.end = function (chunk, ...args) { count(chunk, args[0]); return end.call(this, chunk, ...args); };
          res.on('finish', () => requests.push({ path: req.url, startEpochMs, endEpochMs: Date.now(), status: res.statusCode,
            bodyBytes: res.statusCode === 304 || req.method === 'HEAD' ? 0 : bodyBytes,
            contentLengthHeader: res.getHeader('content-length') ?? null, encoding: res.getHeader('content-encoding') ?? 'identity',
            destination: req.headers['sec-fetch-dest'] ?? '' }));
          next();
        });
      },
    }] });
    const origin = server.resolvedUrls.local[0];
    const host = { cpu: cpus()[0].model, logicalCpus: cpus().length, architecture: arch(), memoryBytes: totalmem(), kernel: release(),
      ...(process.platform === 'darwin' ? { model: execFileSync('sysctl', ['-n', 'hw.model'], { encoding: 'utf8' }).trim(),
        macOS: execFileSync('sw_vers', ['-productVersion'], { encoding: 'utf8' }).trim(),
        power: execFileSync('pmset', ['-g', 'batt'], { encoding: 'utf8' }).split('\n')[0] } : {}) };
    const worker = await readFile(join(outDir, 'sw.js'), 'utf8');
    const summary = { capturedAt: new Date().toISOString(), host, seed, repeats,
      offlineBuild: worker.match(/const BUILD='([^']+)'/)?.[1], files: await readdir(join(outDir, 'assets')), runs: [] };
    for (let index = 1; index <= repeats; index++) {
      const profile = join(working, `profile-${index}`), raw = join(working, `run-${index}.json`);
      await mkdir(profile);
      requests.length = 0;
      const startLoad = loadavg();
      const child = promisify(execFile)(electron, [implementation, '--browser', profile, origin, raw,
        ...(index === 1 ? [evidence] : [])], { timeout: 135000 });
      child.child.stdout.pipe(process.stdout);
      child.child.stderr.pipe(process.stderr);
      await child.catch(error => { throw Error(`Electron run ${index} exited with ${error.code ?? error.signal}`); });
      const result = JSON.parse(await readFile(raw, 'utf8'));
      const relativeRequests = requests.map(({ startEpochMs, endEpochMs, ...row }) =>
        ({ ...row, startMs: startEpochMs - result.timeOrigin, endMs: endEpochMs - result.timeOrigin }));
      for (const row of relativeRequests) {
        if (row.status === 200 && row.contentLengthHeader !== null) assert.equal(row.bodyBytes, Number(row.contentLengthHeader), row.path);
      }
      const homeHTTP = relativeRequests.filter(row => row.startMs <= result.homeMeasurementEndMs);
      result.homeHTTP = { atReady: httpTotals(homeHTTP.filter(row => row.endMs <= result.homeReady.t)),
        settled: httpTotals(homeHTTP), rows: homeHTTP };
      result.parkingHTTP = relativeRequests.filter(row => /pocong-(visual|parking)-/.test(row.path));
      result.background = { hostLoadAverageAtStart: startLoad, hostLoadAverageAtEnd: loadavg() };
      summary.runs.push(result);
      console.log(`Run ${index}/${repeats}: Home ${result.homeForeground.requests} page requests, ${result.homeForeground.transferBytes} transfer bytes; ` +
        `sighting draw p95 ${result.firstSighting.after.drawIntervals.p95Ms} ms; map draw p95 ${result.mapReopen.after.drawIntervals.p95Ms} ms`);
    }
    await writeFile(join(evidence, 'receipt.json'), JSON.stringify(summary, null, 2) + '\n');
    await rename(evidence, output);
    console.log(output);
  } finally {
    if (server) await new Promise(done => server.httpServer.close(done));
    await rm(working, { recursive: true, force: true });
  }
}

const run = process.argv[2] === '--browser' ? browserRun(...process.argv.slice(3))
  : collect(resolve(process.argv[2] ?? 'artifacts/v89/fresh-parking-baseline'), Number(process.argv[3] ?? '2'));
run.catch(error => { console.error(error); process.exitCode = 1; });
