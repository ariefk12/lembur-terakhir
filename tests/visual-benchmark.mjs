// Visual benchmark: captures the same camera poses and frame metrics before/after a graphics change.
// Usage: npx electron tests/visual-benchmark.mjs <label> [quality]
//   label   → artifacts/v90/<label>/*.png + metrics.json
//   quality → low | medium | high (defaults to the game's own default)
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { app, BrowserWindow } from 'electron';
import { createServer } from 'vite';

const label = process.argv[2] || 'run';
const quality = ['low', 'medium', 'high'].includes(process.argv[3]) ? process.argv[3] : null;
const outDir = `artifacts/v90/${label}${quality ? '-' + quality : ''}`;
// LT_MOBILE=1 emulates a mid-range Android phone: 390×844 @2.75x, touch input, 4× slower CPU.
// (The GPU cannot be throttled: compare GPU ms between builds, not against a real phone.)
const mobile = process.env.LT_MOBILE === '1';
const W = mobile ? 390 : 1280, H = mobile ? 844 : 720;
// LT_LANG=en checks the English UI; LT_QUICK=1 stops after the home screen and the opening card.
const lang = process.env.LT_LANG === 'en' ? 'en' : 'id';
const quick = process.env.LT_QUICK === '1';
// LT_SCENES=01,03,08 limits the run to those captures (prefix match).
const onlyScenes = (process.env.LT_SCENES || '').split(',').filter(Boolean);
const wanted = name => !onlyScenes.length || onlyScenes.some(prefix => name.startsWith(prefix));
setTimeout(() => { console.error('Benchmark timed out.'); app.exit(1); }, 240000);

function exposeGame() {
  return { name: 'expose-game-benchmark', enforce: 'pre', transform(code, id) {
    if (!id.endsWith('/src/main.ts')) return;
    const boot = '  new LemburTerakhirGame();';
    if (!code.includes(boot)) throw Error('Game boot line not found');
    return code.replace(boot, '  window.__ltGame = new LemburTerakhirGame();');
  } };
}

function installProbe() {
  if (window.__ltProbe) return true;
  const st = { calls: 0, frames: 0, start: performance.now(), deltas: [], last: 0 };
  const P = WebGL2RenderingContext.prototype;
  for (const fn of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
    const orig = P[fn];
    P[fn] = function (...a) { st.calls++; return orig.apply(this, a); };
  }
  const loop = t => { if (st.last) st.deltas.push(t - st.last); st.last = t; st.frames++; requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  // CPU time spent submitting each frame, and GPU time when the timer-query extension is exposed.
  st.cpu = []; st.gpu = []; st.pending = [];
  const visuals = window.__ltGame?.visuals;
  const gl = window.__ltGame?.renderer?.getContext?.();
  const timer = gl?.getExtension?.('EXT_disjoint_timer_query_webgl2');
  if (visuals && !visuals.__probed) {
    const render = visuals.render.bind(visuals);
    visuals.render = (...args) => {
      let query = null;
      if (timer && st.pending.length < 4) { query = gl.createQuery(); gl.beginQuery(timer.TIME_ELAPSED_EXT, query); }
      const t0 = performance.now();
      try { return render(...args); } finally {
        st.cpu.push(performance.now() - t0);
        if (query) { gl.endQuery(timer.TIME_ELAPSED_EXT); st.pending.push(query); }
        st.pending = st.pending.filter(q => {
          if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) return true;
          if (!gl.getParameter(timer.GPU_DISJOINT_EXT)) st.gpu.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6);
          gl.deleteQuery(q); return false;
        });
      }
    };
    visuals.__probed = true;
  }
  window.__ltProbe = {
    reset() { st.calls = 0; st.frames = 0; st.start = performance.now(); st.deltas = []; st.cpu = []; st.gpu = []; },
    read() {
      const s = (performance.now() - st.start) / 1000;
      const sorted = [...st.deltas].sort((a, b) => a - b);
      const p95 = sorted.length ? sorted[Math.floor(sorted.length * 0.95)] : 0;
      const game = window.__ltGame, info = game?.renderer?.info;
      const avg = list => list.length ? +(list.reduce((a, b) => a + b, 0) / list.length).toFixed(2) : null;
      return { fps: +(st.frames / s).toFixed(1), p95FrameMs: +p95.toFixed(1), renderCpuMs: avg(st.cpu), gpuMs: avg(st.gpu),
        drawCallsPerFrame: Math.round(st.calls / Math.max(1, st.frames)),
        programs: info?.programs?.length ?? null, geometries: info?.memory?.geometries ?? null,
        textures: info?.memory?.textures ?? null, quality: game?.config?.graphicsQuality ?? null,
        pixelRatio: game?.renderer?.getPixelRatio?.() ?? null, coarse: matchMedia('(pointer: coarse)').matches,
        adaptive: game?.adaptive?.getDiagnostics?.() ?? null,
        renderPhases: game?.visuals?.getDiagnostics?.().timings ?? null,
        batched: game?.visuals?.getDiagnostics?.().batchedMeshes ?? null,
        state: game && { phase: game.state?.phase, loading: game.loadingChapter, paused: game.sessionPaused,
          overlay: game.uiOverlayOpen, transitioning: game.isTransitioningFloor,
          chapter: game.bus?.active ? 'bus' : game.terminal?.active ? 'terminal' : game.hotel?.active ? 'hotel' : game.baggage?.active ? 'baggage' : 'office',
          dialog: [...document.querySelectorAll('[role=dialog],dialog[open]')].filter(d => d.checkVisibility()).map(d => d.textContent.trim().slice(0, 80)) } };
    },
  };
  return true;
}

// Inclusive per-frame CPU time of every game, UI and world method (LT_PROFILE=1). Nested calls overlap.
function installProfiler() {
  const game = window.__ltGame;
  if (!game || window.__ltProfile) return true;
  const stats = new Map();
  const profile = window.__ltProfile = { stats, frames: 0 };
  const wrap = (obj, label, names) => {
    for (const name of names) {
      let owner = obj, desc = null;
      while (owner && !(desc = Object.getOwnPropertyDescriptor(owner, name))) owner = Object.getPrototypeOf(owner);
      if (!desc || typeof desc.value !== 'function' || desc.value.__prof || name === 'constructor') continue;
      const fn = desc.value, key = label + '.' + name;
      const wrapped = function (...args) {
        const t = performance.now();
        try { return fn.apply(this, args); } finally {
          const s = stats.get(key) ?? { t: 0, n: 0 }; s.t += performance.now() - t; s.n++; stats.set(key, s);
        }
      };
      wrapped.__prof = true;
      obj[name] = wrapped;
    }
  };
  const methods = o => {
    const names = new Set(Object.keys(o).filter(k => typeof o[k] === 'function'));
    for (let p = Object.getPrototypeOf(o); p && p !== Object.prototype; p = Object.getPrototypeOf(p))
      for (const n of Object.getOwnPropertyNames(p)) names.add(n);
    return [...names];
  };
  wrap(game, 'game', methods(game));
  for (const [key, value] of Object.entries(game)) {
    if (!value || typeof value !== 'object' || Array.isArray(value) || value.isObject3D || key === 'renderer' || key === 'state') continue;
    if (value instanceof Map || value instanceof Set || value instanceof HTMLElement) continue;
    try { wrap(value, key, methods(value)); } catch { /* frozen or exotic object */ }
  }
  const tick = () => { profile.frames++; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  return true;
}

async function run() {
  const server = await createServer({ configFile: false, plugins: [exposeGame()],
    server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
  await server.listen();
  const origin = server.resolvedUrls.local[0];
  await mkdir(outDir, { recursive: true });
  const metrics = {};
  try {
    const open = async (unlock = false) => {
      const win = new BrowserWindow({ show: false, width: W, height: H, useContentSize: true,
        webPreferences: { partition: 'bench-' + randomUUID(), backgroundThrottling: false } });
      const web = win.webContents;
      if (mobile) {
        web.debugger.attach();
        await win.loadURL('about:blank');
        await web.debugger.sendCommand('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2.75, mobile: true });
        await web.debugger.sendCommand('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
        await web.debugger.sendCommand('Emulation.setEmitTouchEventsForMouse', { enabled: true, configuration: 'mobile' });
        await web.debugger.sendCommand('Emulation.setCPUThrottlingRate', { rate: 4 });
        await web.debugger.sendCommand('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Linux; Android 13; SM-A346E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Mobile Safari/537.36' });
      }
      const errors = new Map();
      web.on('console-message', (event, level, message) => {
        const text = typeof event === 'object' && event?.message ? event.message : message;
        const lvl = typeof event === 'object' && event?.level ? event.level : level;
        if ((lvl === 'error' || lvl === 3) && text && !errors.has(text)) errors.set(text, true);
      });
      win.__errors = errors;
      const js = (fn, ...args) => web.executeJavaScript(`(${fn})(...${JSON.stringify(args)})`);
      const load = async () => {
        for (let attempt = 0; attempt < 4; attempt++) {
          try { await win.loadURL(new URL('?lang=' + lang, origin).href); return; } catch { await delay(500); }
        }
      };
      await load();
      if (unlock || quality) {
        await js((unlockAll, q) => {
          if (unlockAll) localStorage.setItem('lembur_terakhir_replay_unlocks_v22', JSON.stringify({ version: 1,
            chapters: ['office', 'basement', 'rooftop', 'outdoor'], episodeEndings: ['pulang_bersama'],
            busEndings: ['pagi_pertama'], firstClears: [], oneTimeRewards: [] }));
          if (q) localStorage.setItem('lembur_terakhir_graphics_quality_v4', q);
        }, unlock, quality);
        // The offline service worker may intercept the reload; the boot wait below confirms the page instead.
        await load();
      }
      const wait = async (labelText, probe, ms = 20000) => {
        const deadline = Date.now() + ms;
        do { const v = await js(probe).catch(() => false); if (v) return v; await delay(60); } while (Date.now() < deadline);
        throw Error('Timed out waiting for ' + labelText);
      };
      await wait('game boot', () => !!window.__ltGame && !!document.querySelector('#lt-btn-start'));
      await js(installProbe);
      if (process.env.LT_PROFILE === '1') await js(installProfiler);
      return { win, web, js, wait };
    };
    const measure = async (ctx, name, settle = 2500) => {
      if (!wanted(name)) return;
      await delay(settle);
      await ctx.js(() => { window.__ltProbe.reset(); if (window.__ltProfile) { window.__ltProfile.stats.clear(); window.__ltProfile.frames = 0; } return true; });
      await delay(mobile ? 9000 : 4000);
      metrics[name] = await ctx.js(() => window.__ltProbe.read());
      if (process.env.LT_PROFILE === '1') metrics[name].profile = await ctx.js(() => {
        const p = window.__ltProfile; if (!p) return null;
        return [...p.stats.entries()].map(([k, s]) => [k, +(s.t / Math.max(1, p.frames)).toFixed(3), +(s.n / Math.max(1, p.frames)).toFixed(1)])
          .sort((a, b) => b[1] - a[1]).slice(0, 28);
      });
      const image = await ctx.web.capturePage();
      await writeFile(`${outDir}/${name}.png`, image.toPNG());
      metrics[name].consoleErrors = [...ctx.win.__errors.keys()].slice(0, 5);
      if (process.env.LT_DUMP === '1') metrics[name].dump = await ctx.js(() => {
        const g = window.__ltGame, THREE_ = g.camera.constructor;
        const scene = g.hotel?.active ? g.hotelWorld.scene : g.baggage?.active ? g.baggageWorld.scene : g.terminal?.active ? g.terminalWorld.scene : g.bus?.active ? g.busWorld.scene : g.scene;
        const cam = g.hotel?.active ? g.hotelWorld.getRenderCamera() : g.camera;
        cam.updateMatrixWorld();
        const m = cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse);
        const e = m.elements;
        const planes = [[e[3]-e[0],e[7]-e[4],e[11]-e[8],e[15]-e[12]],[e[3]+e[0],e[7]+e[4],e[11]+e[8],e[15]+e[12]],[e[3]+e[1],e[7]+e[5],e[11]+e[9],e[15]+e[13]],[e[3]-e[1],e[7]-e[5],e[11]-e[9],e[15]-e[13]],[e[3]-e[2],e[7]-e[6],e[11]-e[10],e[15]-e[14]],[e[3]+e[2],e[7]+e[6],e[11]+e[10],e[15]+e[14]]]
          .map(([a,b,c,d]) => { const l = Math.hypot(a,b,c); return [a/l,b/l,c/l,d/l]; });
        const groups = new Map(); let total = 0, instanced = 0;
        scene.traverseVisible(o => {
          if (!o.isMesh && !o.isPoints && !o.isLine) return;
          if (o.frustumCulled !== false && o.geometry) {
            if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
            const bs = o.geometry.boundingSphere, me = o.matrixWorld.elements;
            const cx = me[0]*bs.center.x+me[4]*bs.center.y+me[8]*bs.center.z+me[12], cy = me[1]*bs.center.x+me[5]*bs.center.y+me[9]*bs.center.z+me[13], cz = me[2]*bs.center.x+me[6]*bs.center.y+me[10]*bs.center.z+me[14];
            const r = bs.radius * Math.max(Math.hypot(me[0],me[1],me[2]), Math.hypot(me[4],me[5],me[6]), Math.hypot(me[8],me[9],me[10]));
            if (planes.some(([a,b,c,d]) => a*cx+b*cy+c*cz+d < -r)) return;
          }
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          total += mats.length; if (o.isInstancedMesh) instanced++;
          const key = (o.geometry?.type ?? '?') + ':' + (o.geometry?.uuid ?? '').slice(0,4) + ' | ' + mats.map(x => x.type + '#' + x.uuid.slice(0,4)).join(',');
          const entry = groups.get(key) ?? { n: 0, names: new Set(), parents: new Set() };
          entry.n += mats.length; if (o.name) entry.names.add(o.name); if (o.parent?.name) entry.parents.add(o.parent.name);
          groups.set(key, entry);
        });
        const byGeometryType = {};
        for (const [k, v] of groups) { const t = k.split(':')[0]; byGeometryType[t] = (byGeometryType[t] ?? 0) + v.n; }
        return { total, instanced, uniquePairs: groups.size, byGeometryType,
          top: [...groups.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 18).map(([k, v]) => [v.n, k, [...v.names].slice(0, 3).join('/'), [...v.parents].slice(0, 3).join('/')]) };
      });
      console.log(name, JSON.stringify(metrics[name]));
    };
    const hidePanel = ctx => ctx.js(() => {
      const t = document.getElementById('lt-focus-toggle');
      if (t && t.getAttribute('aria-pressed') !== 'true') t.click();
      return true;
    });
    const pose = (ctx, x, z, yaw, pitch = 0) => ctx.js((x, z, yaw, pitch) => {
      const g = window.__ltGame; const p = g.camera.position.clone().set(x, 1.65, z);
      g.controls.resetPose(p, yaw);
      if (pitch) g.controls.lookTowards?.({ x: x - Math.sin(yaw) * 4, y: 1.65 + Math.tan(pitch) * 4, z: z - Math.cos(yaw) * 4 });
      return true;
    }, x, z, yaw, pitch);

    // 1. Beranda
    let ctx = await open();
    await measure(ctx, '01-beranda');
    // 2-5. Cerita utama: kantor, koridor, resepsionis
    await ctx.js(() => document.querySelector('#lt-btn-start').click());
    await ctx.wait('main story', () => window.__ltGame?.state?.phase === 'playing' && !!document.querySelector('#lt-focus-toggle'));
    await delay(1600);
    await writeFile(`${outDir}/02a-kartu-judul.png`, (await ctx.web.capturePage()).toPNG());
    if (quick) {
      await ctx.js(() => { document.getElementById('lt-hud-btn-settings')?.click(); return true; });
      await delay(700);
      await writeFile(`${outDir}/02b-pengaturan.png`, (await ctx.web.capturePage()).toPNG());
      ctx.win.destroy();
      await writeFile(`${outDir}/metrics.json`, JSON.stringify(metrics, null, 2));
      return;
    }
    await measure(ctx, '02-kantor-awal-hud', 3500);
    await hidePanel(ctx);
    await measure(ctx, '03-kantor-utama', 800);
    await pose(ctx, 3.3, 10.0, Math.PI);
    await measure(ctx, '04-koridor-atrium', 1500);
    await pose(ctx, 14.6, 17.6, -Math.PI / 2);
    await measure(ctx, '05-resepsionis', 1500);
    await pose(ctx, -4.6, -1.2, Math.PI / 2 - 0.25, 0.22);
    await measure(ctx, '05b-jendela-ac', 1500);
    ctx.win.destroy();

    const chapter = async (name, button, activeKey, prepare) => {
      if (!wanted(name)) return;
      const c = await open(true);
      await c.js(id => { const b = document.querySelector(id); b.disabled = false; b.click(); return true; }, button);
      await delay(600);
      await c.js(() => {
        const slot = [...document.querySelectorAll('button')].find(b => /^Mulai (baru )?di Slot/.test(b.textContent.trim()) && b.checkVisibility());
        slot?.click(); return true;
      });
      await c.wait(name + ' active', new Function(`return !!window.__ltGame?.${activeKey}?.active`), 45000);
      if (prepare) await prepare(c);
      await hidePanel(c);
      await measure(c, name, 4000);
      c.win.destroy();
    };
    await chapter('06-bus-terakhir', '#lt22-bus-open', 'bus');
    await chapter('07-terminal', '#lt23-terminal-open', 'terminal');
    await chapter('08-penginapan', '#lt27-hotel-open', 'hotel');
    await chapter('09-bagasi', '#lt26-baggage-open', 'baggage');
    await writeFile(`${outDir}/metrics.json`, JSON.stringify(metrics, null, 2));
    console.log('Saved', outDir);
  } finally {
    await server.close();
  }
}

// Windows are recreated per chapter; keep the app alive between them.
app.on('window-all-closed', () => {});
app.whenReady().then(run).then(() => app.exit(0)).catch(error => { console.error(error); app.exit(1); });
