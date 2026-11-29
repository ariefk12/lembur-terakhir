import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { app, BrowserWindow } from 'electron';
import { build, preview } from 'vite';

async function waitFor(label, probe) {
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    if (await probe()) return;
    await delay(50);
  }
  throw Error('Timed out waiting for ' + label);
}

async function play(origin, lang, serve) {
  serve('A');
  const options = { show: false, webPreferences: {
    partition: 'install-update-live-' + lang, backgroundThrottling: false,
  } };
  const win = new BrowserWindow(options);
  const firstClient = new BrowserWindow(options);
  const web = win.webContents;
  const js = code => web.executeJavaScript(code);
  const visible = selector => waitFor(selector, () => js(`document.querySelector(${JSON.stringify(selector)})?.checkVisibility()`));
  const click = async selector => {
    await visible(selector);
    await js(`document.querySelector(${JSON.stringify(selector)}).click()`);
  };
  const release = () => js('document.querySelector("meta[name=fixture-release]").content');
  const slot = () => js('localStorage.getItem("lembur_terakhir_slot_1_v21")');
  let loads = 0;
  web.on('did-finish-load', () => loads++);
  web.session.webRequest.onBeforeRequest(({ url }, done) => {
    done({ cancel: /^https?:/.test(url) && new URL(url).origin !== origin });
  });

  async function stage(revision, selector, label = lang === 'en' ? 'Apply update' : 'Terapkan pembaruan') {
    serve(revision);
    await js('navigator.serviceWorker.ready.then(registration => registration.update()).then(() => true)');
    await waitFor('installed waiting worker and enabled update control', () => js(`(async () => {
      const registration = await navigator.serviceWorker.getRegistration();
      const action = document.querySelector(${JSON.stringify(selector)});
      return registration.waiting?.state === 'installed' && registration.active === navigator.serviceWorker.controller
        && registration.waiting !== registration.active && action?.checkVisibility() && !action.disabled
        && action.textContent === ${JSON.stringify(label)};
    })()`));
    // Record the actual takeover before the document can unload. Neither worker nor navigation is mocked.
    await js(`(async () => {
      const waiting = (await navigator.serviceWorker.getRegistration()).waiting;
      sessionStorage.removeItem('takeover');
      navigator.serviceWorker.addEventListener('controllerchange', event => {
        sessionStorage.setItem('takeover', JSON.stringify({
          trusted: event.isTrusted, matches: navigator.serviceWorker.controller === waiting,
          home: !!document.querySelector('#lt-btn-start'),
          playing: !!document.querySelector('.lt-hud')?.checkVisibility() && !document.body.classList.contains('is-session-paused')
        }));
      }, {once: true});
    })()`);
  }

  try {
    const url = origin + '/?haunted=0&lang=' + lang;
    const setup = code => firstClient.webContents.executeJavaScript(code);
    await firstClient.loadURL(url);
    await waitFor('incumbent controller', () => setup("navigator.serviceWorker.controller?.state === 'activated'"));
    serve('held');
    await setup('navigator.serviceWorker.ready.then(reg => reg.update()).then(() => true)');
    await waitFor('waiting worker before the game opens', () => setup("navigator.serviceWorker.ready.then(reg => reg.waiting?.state === 'installed')"));
    await win.loadURL(url);
    await visible('#lt-btn-start');
    await waitFor('first worker controlling the game', () => js("navigator.serviceWorker.controller?.state === 'activated'"));
    firstClient.destroy();
    assert.equal(await release(), 'A');
    assert.equal(await js('document.documentElement.lang'), lang);
    assert.equal(loads, 1);
    // Create a real, resumable classic save through the game on this empty origin.
    await js(`document.querySelector('#lt-input-player').value = 'Update Tester';
      const style = document.querySelector('#lt20-play-style');
      style.value = 'classic'; style.dispatchEvent(new Event('change'));`);
    await click('#lt-btn-start');
    await click('[data-slot-new="1"]');
    await click('#lt-session-pause');
    await click('#lt-session-menu');
    await visible('#lt-session-continue');
    const saved = await slot();
    const { checkpoint } = JSON.parse(saved);
    assert.equal(checkpoint.config.playerName, 'Update Tester');

    const banner = '[data-home-update-action]', settings = '#lt-home-settings [data-install-update]';
    await click('#lt-home-settings summary');
    await js(`(async () => {
      const held = (await navigator.serviceWorker.getRegistration()).waiting;
      const incumbent = navigator.serviceWorker.controller;
      window.heldRequests = 0;
      navigator.serviceWorker.addEventListener('message', event => {
        if (event.source === held && event.data === 'fixture-accepted') window.heldRequests++;
      });
      held.addEventListener('statechange', event => {
        if (held.state === 'redundant') window.retiredBeforeTakeover = event.isTrusted && navigator.serviceWorker.controller === incumbent;
      });
    })()`);
    await click(lang === 'en' ? settings : banner);
    await waitFor('waiting worker received Apply', () => js('window.heldRequests === 1'));
    const retry = lang === 'en' ? banner : settings;
    await stage('B', retry, lang === 'en' ? 'Try again' : 'Coba lagi');
    assert.deepEqual(await js('[window.heldRequests, window.retiredBeforeTakeover]'), [1, true], 'native redundant event with the incumbent still controlling');
    assert.equal(loads, 1);
    assert.equal(await slot(), saved, 'retiring the waiting worker preserves the saved slot');
    await click(retry);
    await waitFor('one completed Home reload', () => loads >= 2);
    await visible('#lt-session-continue');
    assert.equal(await release(), 'B');
    const nav = await js("performance.getEntriesByType('navigation').map(e => [e.type, e.workerStart > 0])");
    assert.deepEqual(nav, [['reload', true]]);
    assert.deepEqual(await js("JSON.parse(sessionStorage.getItem('takeover'))"),
      {trusted: true, matches: true, home: true, playing: false});
    assert.equal(await slot(), saved, 'Home reload preserves the complete saved slot');
    assert.equal(loads, 2);

    await click('#lt-home-settings summary');
    await stage('A', settings);
    const timeOrigin = await js('performance.timeOrigin');
    // Enter the saved shift in the same input turn as Apply, before Chromium dispatches controllerchange.
    await js(`document.querySelector('${settings}').click();
      document.querySelector('#lt-session-continue').click();
      document.querySelector('#lt-session-resume').click();`);
    await waitFor('takeover inside the running shift', () => js("sessionStorage.getItem('takeover') !== null && navigator.serviceWorker.controller.state === 'activated'"));
    assert.deepEqual(await js("JSON.parse(sessionStorage.getItem('takeover'))"),
      {trusted: true, matches: true, home: false, playing: true});
    await click('#lt-session-pause');
    await click('#lt-session-resume');
    await click('#lt-session-pause');
    await click('#lt-session-menu');
    await visible('#lt-session-continue');
    assert.equal(JSON.parse(await slot()).checkpoint.runId, checkpoint.runId);
    assert.equal(await js('performance.timeOrigin'), timeOrigin);
    assert.equal(await release(), 'B', 'the active document survived the return to Home');
    assert.equal(loads, 2);
    console.log(`PASS live update (${lang}): already-waiting worker received Apply and became redundant; explicit retry A→B, one worker-served reload, identical slot; Settings B→A, live shift, zero reloads, same saved run.`);
  } finally {
    if (!firstClient.isDestroyed()) firstClient.destroy();
    win.destroy();
  }
}

async function run() {
  const root = await mkdtemp(join(tmpdir(), 'lembur-update-'));
  let server;
  try {
    for (const revision of ['A', 'B']) {
      await build({ logLevel: 'error', build: { outDir: join(root, revision) }, plugins: [{
        name: 'mark-test-release',
        transformIndexHtml: () => [{ tag: 'meta', attrs: { name: 'fixture-release', content: revision } }],
      }] });
    }
    let revision = 'A';
    server = await preview({ configFile: false, root, build: { outDir: '.' }, logLevel: 'error',
      preview: { host: '127.0.0.1', port: 0, strictPort: true, headers: { 'Cache-Control': 'no-store' } },
      plugins: [{ name: 'select-test-release', configurePreviewServer({ middlewares }) {
        middlewares.use((req, res, next) => {
          const url = new URL(req.url, 'http://localhost');
          if (revision === 'held' && url.pathname === '/sw.js') {
            // Accept the real message without skipWaiting so Chromium can retire this worker on the next install.
            res.writeHead(200, { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-store' });
            res.end("self.onmessage = e => { if (e.data === 'ACTIVATE_UPDATE') e.source.postMessage('fixture-accepted'); };");
            return;
          }
          req.url = '/' + (revision === 'held' ? 'A' : revision) + (url.pathname === '/' ? '/index.html' : url.pathname) + url.search;
          next();
        });
      } }],
    });
    const origin = 'http://127.0.0.1:' + server.httpServer.address().port;
    for (const lang of ['id', 'en']) await play(origin, lang, next => { revision = next; });
  } finally {
    await server?.close();
    await rm(root, { recursive: true, force: true });
  }
}

// Keep the runner alive between isolated language windows and until temporary releases are removed.
app.on('window-all-closed', () => {});
app.whenReady().then(run).then(() => app.exit(0)).catch(error => { console.error(error); app.exit(1); });
