import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { app } from 'electron';
import { createServer } from 'vite';
import { route } from './parking-route.mjs';

const seed = 'V89-RECEPTION-0';

// Serve the real entry point with a snapshot reader and observe the original audio call's result.
function observeReception() {
  return { name: 'observe-reception-guard', enforce: 'pre', transform(code, id) {
    if (!id.endsWith('/src/main.ts')) return;
    const boot = '  new LemburTerakhirGame();';
    assert.ok(code.includes(boot), 'Full game startup is available');
    return code.replace(boot, `
  const game = new LemburTerakhirGame();
  const cues = [];
  const requests = [];
  const showToast = game.ui.showToast;
  game.ui.showToast = function(message, duration) {
    requests.push({ at: performance.now(), message, surface: 'notice' });
    return showToast.call(this, message, duration);
  };
  const showEncounterCue = game.focusUI.showEncounterCue;
  game.focusUI.showEncounterCue = function(message) {
    requests.push({ at: performance.now(), message, surface: 'encounter' });
    return showEncounterCue.call(this, message);
  };
  const spatialPlay = game.spatial.play;
  game.spatial.play = function(cue) {
    const played = spatialPlay.call(this, cue);
    if (cue.source === 'episode-decoy' || cue.source?.startsWith('ghost:')) {
      cues.push({ at: performance.now(), source: cue.source, type: cue.type,
        x: cue.position.x, z: cue.position.z, played });
    }
    return played;
  };
  window.receptionCues = () => cues.slice();
  window.receptionNoticeRequests = () => requests.slice();
  window.receptionPose = () => game.controls.getPlayerPos();
  window.receptionSnapshot = () => {
    const container = game.world.props.anomalyContainer;
    const actor = container.getObjectByName('hantu_satpam_resepsionis');
    const head = actor?.getObjectByName('Head');
    const guardState = captureGhosts(container).find(row => row.id === actor?.name)?.state;
    const sight = head && checkAnomalyPhotoFraming({ camera: game.camera, target: head.getWorldPosition(new THREE.Vector3()),
      colliders: game.world.colliders, hasAnomaly: actor.visible, maxDistance: 13, ndcMargin: .95 });
    const notice = document.querySelector('.lt-toast-banner.is-visible');
    const caption = document.getElementById('lt-audio-caption');
    return { at: performance.now(), elapsed: game.episode.elapsed, register: game.episode.register, bolts: game.episode.bolts,
      difficulty: game.episode.difficulty, player: game.controls.getPlayerPos(), noise: game.episodeNoise && { ...game.episodeNoise },
      guard: guardState && { ...guardState.position, yaw: actor.rotation.y, headYaw: head?.rotation.y,
        mode: guardState.brain.mode, timer: guardState.brain.timer, goal: guardState.brain.lastKnown, sight },
      notice: notice?.checkVisibility() ? notice.textContent : '', caption: caption?.checkVisibility() ? caption.textContent : '' };
  };
`);
  } };
}

function sampleFrames(duration) {
  return new Promise(resolve => {
    const until = performance.now() + duration, rows = [];
    function sample(time) {
      rows.push(window.receptionSnapshot());
      if (time < until) requestAnimationFrame(sample);
      else resolve(rows);
    }
    requestAnimationFrame(sample);
  });
}

function watchNotices() {
  const rows = [];
  const previous = new Map();
  function record() {
    for (const [surface, selector] of [['notice', '.lt-toast-banner.is-visible'], ['encounter', '#lt-encounter-cue']]) {
      const element = document.querySelector(selector);
      const text = element?.checkVisibility() ? element.textContent : '';
      if (text && text !== previous.get(surface)) rows.push({ at: performance.now(), text, surface });
      previous.set(surface, text);
    }
  }
  record();
  const observer = new MutationObserver(record);
  observer.observe(document.getElementById('ui-root') || document.body,
    { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class'] });
  window.receptionNotices = () => rows.slice();
  window.stopReceptionNotices = () => observer.disconnect();
}

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const angleTo = (guard, goal) => Math.atan2(goal.x - guard.x, goal.z - guard.z);
const angleError = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

async function exercise(origin, lang, evidence, { prepare, beforeBolt, verifyCue } = {}) {
  const result = { lang, seed };
  const checkpoint = await route(origin, lang, {
    seed,
    async home(browser) {
      const { activate, js } = browser;
      await activate('#lt-home-settings summary');
      if (prepare) await prepare(browser, lang);
      else {
        await activate('#lt-home-settings [data-comfort="audioCaptions"]', 'Space');
        assert.equal(await js(() => document.querySelector('#lt-home-settings [data-comfort="audioCaptions"]').checked), true);
      }
      await activate('#lt-home-settings summary');
    },
    async shift({ activate }) {
      await activate('#lt-hud-btn-settings');
      await activate('#lt-quality-group [data-quality="low"]');
      await activate('#lt-settings-close');
    },
    pose: js => js(() => window.receptionPose()),
    async reception(browser, stage) {
      const { face, frames, js, press, wait, walk, web } = browser;
      await face(Math.PI);
      const read = () => js(() => window.receptionSnapshot());
      if (stage === 'before-register') {
        const before = await wait('visible guard before reading the register', async () => {
          const row = await read(); return row.guard?.sight?.captured && row;
        });
        const idle = await js(sampleFrames, 350);
        assert.equal(before.register, false);
        assert.equal(before.guard.mode, 'patrol');
        assert.ok(idle.every(row => !row.register && distance(row.guard, before.guard) < .01));
        result.before = before;
        if (evidence && !verifyCue) await writeFile(join(evidence, `${lang}-before-register.png`), (await web.capturePage()).toPNG());
        await wait('approach footsteps fade before the register is read', async () => {
          const row = await read(); return !row.noise || row.elapsed - row.noise.at > 2.05;
        });
        await face(-Math.PI / 2);
        return;
      }

      result.atRegister = await read();
      assert.equal(result.atRegister.register, true);
      assert.ok(result.atRegister.guard.mode === 'held' && result.atRegister.guard.sight.captured,
        'Guard holds position while the player is still at the register');
      // Back away quietly past the guard's close-range hold, keeping the camera on him.
      await press('ControlLeft');
      await walk('z', 15.3, .13);
      await press('ControlLeft');
      await frames();
      const moving = await js(sampleFrames, 280);
      const first = moving[0], last = moving.at(-1);
      assert.equal(last.register, true);
      assert.equal(last.guard.mode, 'patrol', 'Patrol before the bolt ' + JSON.stringify(last));
      const priorStride = distance(first.guard, last.guard);
      assert.ok(priorStride > .05, 'Guard takes a patrol step after the register ' + JSON.stringify([first, last]));
      await js(watchNotices);
      await beforeBolt?.(browser, lang);
      const probe = js(sampleFrames, 2200);
      await delay(40);
      await press('KeyG');
      const toast = lang === 'en' ? 'The guard stops. He turns toward the sound.' : 'Langkah Satpam terhenti. Ia menoleh ke arah suara.';
      if (evidence) {
        await wait('guard investigates in the camera view', async () => {
          const row = await read(); return row.guard.mode === 'investigate' && row.guard.timer > .33 && row.guard.sight.captured;
        });
        await writeFile(join(evidence, `${lang}-investigating.png`), (await web.capturePage()).toPNG());
      }
      const trace = await probe;
      assert.equal(trace.at(-1).bolts, last.bolts - 1, 'G spends one of the fresh shift bolts');
      const cues = await js(() => window.receptionCues());
      const bolt = cues.filter(cue => cue.source === 'episode-decoy');
      assert.equal(bolt.length, 1);
      assert.ok(bolt[0].played && bolt[0].type === 'knock', 'The real spatial audio schedules the bolt knock');
      const goal = bolt[0];
      assert.ok(distance(last.player, goal) > 1, 'The bolt sound lands away from the player');
      const investigation = trace.filter(row => row.guard?.mode === 'investigate' && distance(row.guard.goal, goal) < .01);
      assert.ok(investigation.length > 12, 'Real guard entered investigation with the exact bolt coordinates');
      const start = investigation[0];
      const turn = investigation.find(row => row.guard.timer >= .17 && row.guard.timer < .30);
      assert.ok(turn, 'Sampled the turn before the investigation walk');
      const advance = investigation.at(-1);
      const stopDistance = distance(start.guard, turn.guard);
      const beforeTurn = angleError(start.guard.yaw, angleTo(start.guard, goal));
      const afterTurn = angleError(turn.guard.yaw, angleTo(turn.guard, goal));
      const beforeHead = angleError(start.guard.yaw + start.guard.headYaw, angleTo(start.guard, goal));
      const afterHead = angleError(turn.guard.yaw + turn.guard.headYaw, angleTo(turn.guard, goal));
      const towardSound = distance(start.guard, goal) - distance(advance.guard, goal);
      assert.ok(stopDistance < .035 && beforeTurn - afterTurn > .15,
        'Guard stops and turns toward the sound before walking ' + JSON.stringify({ stopDistance, beforeTurn, afterTurn }));
      assert.ok(beforeHead - afterHead > .15, 'The authored head turns toward the noise during the stop');
      assert.ok(towardSound > .2, 'Guard begins walking toward the bolt ' + JSON.stringify({ towardSound, start, advance }));
      assert.ok(investigation.some(row => row.guard.sight.captured), 'The investigating guard is framed and unobstructed');
      const footsteps = cues.filter(cue => cue.source === 'ghost:step' && cue.played && cue.at > start.at &&
        investigation.some(row => Math.abs(row.at - cue.at) < 90 && distance(row.guard, cue) < .14));
      assert.ok(footsteps.length, 'At least one real spatial footstep came from the investigating guard');
      const requests = await js(() => window.receptionNoticeRequests().filter(row => row.at >= window.receptionCues().find(cue => cue.source === 'episode-decoy').at));
      const request = requests.find(row => row.surface === 'encounter' && row.message === toast);
      assert.ok(request, 'The investigation asks the HUD to show the localized reaction');
      const notices = () => js(() => window.receptionNotices());
      let notice;
      try {
        notice = await wait('localized investigation cue', async () =>
          (await notices()).find(row => row.surface === 'encounter' && row.text === toast));
        if (verifyCue) result.presentation = await verifyCue(browser, { lang, goal, toast, requests, notices, investigation });
      } catch (error) {
        throw Error(JSON.stringify({ lang, requestedNotices: requests, actualNotices: await notices() }), { cause: error });
      } finally {
        await js(() => window.stopReceptionNotices());
      }
      result.after = { player: last.player, difficulty: last.difficulty, priorStride, stopDistance, beforeTurn, afterTurn, beforeHead, afterHead,
        towardSound, notice: notice.text, noticeRequestDelayMs: request.at - goal.at, noticeDelayMs: notice.at - goal.at, bolt: goal, footsteps,
        captions: [...new Set(trace.map(row => row.caption).filter(Boolean))], requestedNotices: requests, visibleNotices: await notices() };
      await face(-Math.PI / 2);
    },
  });
  assert.equal(checkpoint.game.challengeSeed, seed);
  assert.equal(checkpoint.extras.episode.register, true);
  assert.deepEqual(checkpoint.extras.episode.photos, ['hantu_pocong_parkir']);
  console.log('Reception guard ' + lang + ' ' + JSON.stringify(result));
  return result;
}

export function runReceptionGuard(options = {}) {
  const profile = mkdtempSync(join(tmpdir(), 'lembur-reception-guard-'));
  const evidence = process.argv[2] ? resolve(process.argv[2]) : null;
  app.setPath('userData', profile);
  app.on('window-all-closed', () => {});

  function exit(status) {
    try { rmSync(profile, { recursive: true, force: true }); } finally { app.exit(status); }
  }

  const timeout = setTimeout(() => { console.error('Reception guard check timed out'); exit(1); }, 160000);
  app.whenReady().then(async () => {
    if (evidence) await mkdir(evidence);
    const server = await createServer({ cacheDir: join(profile, 'vite-cache'), plugins: [observeReception()],
      server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
    try {
      await server.listen();
      const rows = [];
      for (const lang of ['id', 'en']) rows.push(await exercise(server.resolvedUrls.local[0], lang, evidence, options));
      if (evidence) await writeFile(join(evidence, 'receipt.json'), JSON.stringify(rows, null, 2) + '\n');
    } finally {
      clearTimeout(timeout);
      await server.close();
    }
  }).then(() => exit(0)).catch(error => { console.error(error); exit(1); });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) runReceptionGuard();
