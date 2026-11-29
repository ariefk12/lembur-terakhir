import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { app, BrowserWindow } from 'electron';
import { createServer } from 'vite';

const checkpointKey = 'lembur_terakhir_checkpoint_v14';
const profileKey = 'lembur_terakhir_player_profile_v3';
const rewardKey = 'lembur_terakhir_reward_claims_v21';
const albumKey = 'lembur_terakhir_album_v21';
const albumImagePrefix = 'lembur_terakhir_album_image_v21:';
const pocongId = 'hantu_pocong_parkir';
const pose = checkpoint => checkpoint.game.playerPos;
const keys = { Enter: 13, Escape: 27, KeyA: 65, KeyC: 67, KeyD: 68, KeyE: 69, KeyG: 71, KeyM: 77, KeyN: 78,
  KeyP: 80, KeyQ: 81, KeyS: 83, KeyW: 87, BracketRight: 221, ControlLeft: 17, Space: 32 };

export async function route(origin, lang, options = {}) {
  const english = lang === 'en';
  const names = english ? {
    office: 'Main Office', corridor: 'South Atrium Passage', atrium: 'Atrium & Garden',
    reception: 'Night Reception', book: 'Zero Hour attendance record', parking: 'Employee Parking', parkingMap: 'Staff Car Park',
    through: 'Go through the door to ',
  } : {
    office: 'Kantor Utama', corridor: 'Akses Atrium Selatan', atrium: 'Atrium & Taman Terbuka',
    reception: 'Resepsionis Malam', book: 'Catatan Absen Jam Nol', parking: 'Parkir Karyawan', parkingMap: 'Parkir Karyawan',
    through: 'Lewati pintu ke ',
  };
  const win = new BrowserWindow({ show: false, width: 1080, height: 720, useContentSize: !!options.beforeHome, webPreferences: {
    partition: 'parking-route-' + randomUUID(), backgroundThrottling: false,
  } });
  const web = win.webContents;
  const js = (fn, ...args) => web.executeJavaScript(`(${fn})(...${JSON.stringify(args)})`);
  const send = (method, params) => web.debugger.sendCommand(method, params);
  const appOrigin = new URL(origin).origin;
  web.session.webRequest.onBeforeRequest(({ url }, done) =>
    done({ cancel: /^https?:/.test(url) && new URL(url).origin !== appOrigin }));

  async function wait(label, probe, ms = 10000) {
    const deadline = Date.now() + ms;
    do {
      const value = await probe();
      if (value) return value;
      await delay(30);
    } while (Date.now() < deadline);
    throw Error('Timed out waiting for ' + label);
  }
  const visible = selector => wait(selector, () => js(s => document.querySelector(s)?.checkVisibility(), selector));
  const frames = () => js(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))));
  const input = (code, type) => send('Input.dispatchKeyEvent', {
    type, code, key: code.startsWith('Key') ? code.slice(-1).toLowerCase() : code === 'BracketRight' ? ']' : code === 'Space' ? ' ' : code === 'ControlLeft' ? 'Control' : code,
    windowsVirtualKeyCode: keys[code],
    ...(code === 'Enter' && type === 'keyDown' ? { text: '\r' } : {}),
  });
  async function press(code) {
    await input(code, 'keyDown');
    await input(code, 'keyUp');
  }
  async function activate(selector, code = 'Enter') {
    await visible(selector);
    assert.equal(await js(s => {
      const control = document.querySelector(s);
      control.focus();
      return document.activeElement === control;
    }, selector), true, 'Control receives focus ' + selector);
    await press(code);
  }
  const read = () => js(key => JSON.parse(localStorage.getItem(key) ?? 'null'), checkpointKey);
  let last, current;
  // Observe the pose from the game's own Pause save to calibrate subsequent real key holds.
  async function inspectShift() {
    await press('KeyP');
    await visible('#lt-session-resume');
    const status = await js(() => document.getElementById('lt-session-save-status').textContent);
    assert.match(status, /✓/, 'Pause saved the current player state');
    const checkpoint = await read();
    assert.ok(checkpoint?.game.playerPos && (options.cameraCase === 'print' ? checkpoint.extras.hotel?.active : checkpoint.extras.episode.enabled),
      'Pause wrote the active chapter checkpoint');
    if (last) assert.equal(checkpoint.runId, last.runId, 'the same new shift remains active');
    last = checkpoint;
    current = pose(last);
    await press('KeyP');
    await visible('#lt-session-pause');
    await frames();
  }
  // The benchmark observes the real rendered camera so Pause never splits its timed windows.
  async function locate() {
    if (options.pose) current = await wait('rendered player pose', () => options.pose(js));
    else await inspectShift();
  }
  async function mapLocation() {
    await press('KeyM');
    await visible('[data-map-current]');
    const name = await js(() => document.querySelector('[data-map-current]').textContent);
    await press('Escape');
    await frames();
    return name;
  }
  async function hold(code, ms) {
    await input(code, 'keyDown');
    try { await delay(ms); } finally { await input(code, 'keyUp'); }
  }
  async function walk(axis, goal, tolerance = .23) {
    for (let step = 0; step < 8; step++) {
      const point = current, remainder = goal - point[axis];
      if (Math.abs(remainder) <= tolerance) return;
      const direction = Math.sign(remainder);
      const yaw = point.yaw;
      const forward = axis === 'x' ? -Math.sin(yaw) : -Math.cos(yaw);
      const right = axis === 'x' ? Math.cos(yaw) : -Math.sin(yaw);
      const [code, projection] = [['KeyW', forward], ['KeyS', -forward], ['KeyD', right], ['KeyA', -right]]
        .sort((a, b) => direction * (b[1] - a[1]))[0];
      assert.ok(Math.abs(projection) > .99, 'Walk inputs need a cardinal heading');
      const speed = 3.45 * (.82 + .28 * last.game.caffeine / 100);
      await hold(code, Math.max(40, Math.min(2300, (Math.abs(remainder) - tolerance / 3) / speed * 1000)));
      if (options.pose) await frames();
      await locate();
    }
    assert.fail('Could not walk ' + axis + ' to ' + goal + ' from ' + JSON.stringify(current));
  }
  const angle = value => Math.atan2(Math.sin(value), Math.cos(value));
  async function face(yaw) {
    let pixels = Math.round(-angle(yaw - current.yaw) / (.0024 * 1.65));
    while (Math.abs(pixels) >= 16) {
      const point = await js(remaining => {
        const x = Math.round(innerWidth * .5);
        const dx = Math.sign(remaining) * Math.min(245, Math.abs(remaining), x - 10);
        for (const height of [.48, .32, .64, .22, .74]) {
          const y = Math.round(innerHeight * height);
          if (document.elementFromPoint(x, y)?.id === 'game-canvas') return { x, y, dx };
        }
        return null;
      }, pixels);
      assert.ok(point, 'Look gesture starts on the unobstructed game canvas');
      const { x, y, dx } = point;
      await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ id: 1, x, y }] });
      await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ id: 1, x: point.x + dx, y: point.y }] });
      await frames();
      await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      pixels -= dx;
    }
    await locate();
    assert.ok(Math.abs(angle(yaw - current.yaw)) < .015, 'Look gesture changes heading ' + JSON.stringify(current));
  }
  const prompt = () => js(() => {
    const label = document.getElementById('lt-interact-label');
    return label?.checkVisibility({ visibilityProperty: true }) ? label.textContent : '';
  });
  async function interact(label, expected) {
    for (let attempt = 0; attempt < 4; attempt++) {
      const shown = await prompt();
      if (shown.includes(expected)) {
        await press('KeyE');
        await frames();
        return shown;
      }
      await press('BracketRight');
      await delay(60);
    }
    assert.fail('No interaction for ' + label + ' at ' + JSON.stringify(current) + '. Prompt was ' + await prompt());
  }
  async function markParking() {
    await press('KeyM');
    await visible('[data-map-current]');
    await activate('[data-map-search-toggle]');
    await web.insertText(names.parking);
    await activate('[data-map-results] [data-room-select="parking"]');
    await activate('[data-map-destination="parking"]');
    assert.equal(await js(() => document.querySelector('[data-map-destination="parking"]').getAttribute('aria-pressed')), 'true');
    // Selecting a destination refreshes the map and can replace the focused summary.
    await frames();
    for (let attempt = 0; attempt < 3; attempt++) {
      if (await js(() => document.querySelector('[data-map-path]')?.open)) break;
      await activate('[data-map-path] summary');
      await frames();
    }
    await visible('[data-map-path][open] li');
    const steps = await js(() => [...document.querySelectorAll('[data-map-path] li')].map(step => step.textContent));
    assert.deepEqual(steps, [names.reception, names.parking], 'map shows the actual Reception and Parking doors');
    await press('Escape');
    await frames();
  }
  async function guide() {
    await visible('#lt25-door-guide:not([hidden])');
    await press('KeyN');
    return wait('active door guide', () => js(() => document.querySelector('#lt25-door-guide [role="status"]:not([hidden])')?.textContent));
  }
  const cameraRecords = () => js(({ checkpointKey, profileKey, rewardKey, albumKey, albumImagePrefix }) => {
    const checkpoint = JSON.parse(localStorage.getItem(checkpointKey));
    const profile = JSON.parse(localStorage.getItem(profileKey));
    const album = JSON.parse(localStorage.getItem(albumKey));
    const evidence = album?.evidence.filter(item => item.runId === checkpoint.runId) ?? [];
    const images = evidence.filter(item => item.kind === 'photo'
      && localStorage.getItem(albumImagePrefix + item.id)?.startsWith('data:image/')).map(item => item.id);
    return { runId: checkpoint.runId, shots: checkpoint.game.cameraBattery, photos: checkpoint.game.photosTaken, earnings: checkpoint.game.overtimeBonusRp,
      wallet: profile?.walletRp ?? 0, claims: localStorage.getItem(rewardKey), missionPhotos: checkpoint.extras.episode.photos,
      evidence, images,
      desktop: document.getElementById('lt-hud-btn-photo').textContent.trim(),
      touch: document.getElementById('lt-touch-photo-lbl').textContent.trim() };
  }, { checkpointKey, profileKey, rewardKey, albumKey, albumImagePrefix });
  async function checkExhaustedCamera() {
    await wait('previous photo flash clears', () => js(() => !document.querySelector('.lt-cam-flash-overlay')));
    const before = await cameraRecords();
    assert.equal(before.shots, 0);
    assert.ok(before.desktop.endsWith(options.cameraCase === 'perk' ? '0/4' : '0/2'));
    assert.equal(before.touch, english ? 'PHOTO (0)' : 'FOTO (0)');
    assert.ok(before.evidence.some(item => item.kind === 'photo'), 'The run has real album evidence to compare');
    await press('KeyC');
    const message = await wait('visible camera quota message', () => js(() => {
      const toast = document.querySelector('.lt-toast-banner.is-visible');
      const value = toast?.checkVisibility() ? toast.textContent.trim() : '';
      return value.startsWith('📵') ? value : '';
    }), 18000);
    const expected = options.cameraCase === 'print'
      ? (english ? '📵 No camera shots left in the print chapter. Continue does not restore any shots.'
        : '📵 Jatah foto bab percetakan sudah habis. Memilih Lanjutkan tidak mengisi ulang jatah foto.')
      : (english ? '📵 No camera shots remaining.' : '📵 Tidak ada jatah foto yang tersisa.');
    assert.equal(message, expected, 'The entire camera quota notice is localized');
    assert.equal(await js(() => !!document.querySelector('.lt-cam-flash-overlay')), false, 'Rejected shot has no camera flash');
    await inspectShift();
    const after = await cameraRecords();
    assert.deepEqual(after, before, 'Rejected shot keeps the saved count, evidence and money');
    console.log(`PASS exhausted camera (${lang}, ${options.cameraCase})`, message, { shots: after.shots, photos: after.photos, wallet: after.wallet });
    return after;
  }
  const shutterFeedback = () => js(() => ({
    badge: document.querySelector('.lt-cam-badge')?.textContent.trim(),
    message: document.querySelector('.lt-cam-msg')?.textContent.trim(),
  }));
  const visibleToast = () => js(() => {
    const toast = document.querySelector('.lt-toast-banner.is-visible');
    return toast?.checkVisibility() ? toast.textContent.trim() : '';
  });
  async function verifyPrintReferral() {
    async function objective() {
      await activate('#lt27-hotel-hud [data-hotel-notes]', 'Space');
      const selector = '#lt27-hotel-modal article > strong';
      await visible(selector);
      const line = await js(s => document.querySelector(s).textContent.trim(), selector);
      await activate('#lt27-hotel-modal [data-hotel-close]');
      await frames();
      return line;
    }
    const promptText = english ? 'Read the Printing House referral' : 'Baca Rujukan Percetakan';
    const title = english ? 'Printing House Referral' : 'Rujukan Rumah Percetakan';
    const original = 'Rujukan diterima. Cari tujuan pengiriman perintah Adiwangsa melalui register distribusi; surat asli tetap tercatat di Rumah Pemusnahan.';
    const detail = english
      ? 'Referral received. Check the distribution register to find where Adiwangsa’s order was sent. The original order remains on record at the House of Destruction.'
      : original;
    const gate = await js(async state => {
      const { printActionAvailability } = await import('/src/hotel-print-case.ts');
      const { displayText } = await import('/src/language.ts');
      const action = printActionAvailability(state, 'instructions');
      return { enabled: action.enabled, reason: displayText(action.reason),
        controlsVisible: document.querySelector('#lt47-print-controls')?.checkVisibility() ?? false };
    }, last.extras.hotel.print);
    assert.deepEqual(gate, { enabled: false, controlsVisible: false,
      reason: english ? 'Read the Printing House referral first.' : 'Baca rujukan Rumah Percetakan dahulu.' });
    assert.equal(await objective(), english ? promptText : 'Baca rujukan Rumah Percetakan');
    assert.equal(await interact('print briefing', promptText), promptText, 'The visible prompt names the referral before E');
    const result = await wait('visible referral result', async () => {
      const notice = await visibleToast();
      return notice.includes(english ? 'distribution register' : 'register distribusi') && notice;
    }, 18000);
    assert.equal(result, detail);
    assert.match(await objective(), english ? /\bprinting[- ]press\b/i : /\baturan\b.*\bmesin cetak\b/i,
      'Reading the referral advances to the printing-press rules');
    await press('KeyP');
    await activate('#lt83-message-history');
    const history = await js(() => [...document.querySelector('#lt-shift-messages article').querySelectorAll('strong,p')]
      .map(element => element.textContent.trim()));
    assert.deepEqual(history, [title, detail]);
    await activate('#lt-shift-messages article:first-of-type button:first-of-type');
    await visible('.lt21-album-detail h3');
    assert.equal(await js(() => document.querySelector('.lt21-album-detail h3').textContent.trim()), title);
    const evidence = await js(key => {
      const editor = document.querySelector('[data-album-edit-note]');
      const [runId, id] = JSON.parse(editor.dataset.albumEditNote);
      const saved = JSON.parse(localStorage.getItem(key)).evidence.find(row => row.id === id && row.runId === runId);
      return { visibleNote: editor.value, storedNote: saved?.note, storedTitle: saved?.title };
    }, albumKey);
    assert.deepEqual(evidence, { visibleNote: detail, storedNote: original, storedTitle: 'Rujukan Rumah Percetakan' });
    await activate('[data-album-close]');
    await activate('#lt-session-resume');
    console.log(`PASS Print referral (${lang})`, promptText, title, result);
  }
  async function verifyCameraReadback(scene) {
    const mode = english ? 'non-image' : 'throw';
    const before = await cameraRecords();
    await js(mode => {
      const original = HTMLCanvasElement.prototype.toDataURL;
      window.failedCameraReadbacks = 0;
      HTMLCanvasElement.prototype.toDataURL = function (type, ...args) {
        if (this.id !== 'game-canvas' || type !== 'image/jpeg') return original.call(this, type, ...args);
        HTMLCanvasElement.prototype.toDataURL = original;
        window.failedCameraReadbacks++;
        if (mode === 'throw') throw new DOMException('Synthetic JPEG failure', 'SecurityError');
        return 'data:,';
      };
    }, mode);
    await press('KeyC');
    await frames();
    const feedback = await shutterFeedback();
    assert.equal(await js(() => window.failedCameraReadbacks), 1);
    const remaining = before.shots - 1;
    const failureMessage = english ? `📷 Photo image could not be saved. (Shots remaining: ${remaining})`
      : `📷 Gambar foto tidak tersimpan. (Sisa jepret: ${remaining})`;
    const detection = scene === 'blank' ? '' : english ? ' Anomaly detected.' : ' Penampakan terdeteksi.';
    const bonus = scene === 'pocong' ? (english ? ' — Overtime bonus + Rp 75,000!' : ' — Bonus Lembur +Rp 75.000!') : '';
    assert.deepEqual(feedback, { badge: english ? '📷 PHOTO NOT SAVED' : '📷 FOTO TIDAK TERSIMPAN',
      message: failureMessage + detection + bonus }, 'Readback failure appears in the shutter overlay');
    await wait('same readback failure in the toast', async () => await visibleToast() === feedback.message, 18000);
    await inspectShift();
    const after = await cameraRecords();
    assert.equal(after.shots, remaining);
    assert.equal(after.photos, before.photos + 1);
    assert.deepEqual(after.evidence, before.evidence, 'Unavailable image creates no album entry');
    assert.deepEqual(after.images, before.images);
    const reward = scene === 'pocong' ? 80000 : 0;
    assert.equal(after.wallet - before.wallet, reward);
    assert.equal(after.earnings - before.earnings, reward);
    if (scene === 'pocong') {
      assert.deepEqual(after.missionPhotos, [pocongId]);
      assert.deepEqual(JSON.parse(after.claims).runs[after.runId].keys,
        [...JSON.parse(before.claims).runs[before.runId].keys, `photo:${pocongId}`, 'photo-bonus:1']);
    } else {
      assert.deepEqual(after.missionPhotos, before.missionPhotos);
      assert.equal(after.claims, before.claims);
    }

    await press('KeyC');
    const savedCopy = scene === 'blank' ? (english ? 'Photo saved. No anomaly detected in this shot.' : 'Bidikan tersimpan')
      : scene === 'pocong' ? (english ? 'Evidence saved.' : 'Bukti tersimpan.')
        : (english ? 'Photo of the printer operator saved to the album.' : 'Foto Juru Cetak tersimpan di album.');
    const retryFeedback = await wait('shutter reports a saved image after the retry', async () => {
      const retry = await shutterFeedback();
      return retry.message?.includes(savedCopy) && retry;
    });
    assert.notEqual(retryFeedback.badge, feedback.badge);
    await wait('successful retry replaces the failed toast', async () => await visibleToast() === retryFeedback.message, 18000);
    await inspectShift();
    const retry = await wait('retry saves a real image to the album', async () => {
      const records = await cameraRecords();
      return records.images.length === after.images.length + 1 && records;
    });
    assert.equal(retry.evidence.length, after.evidence.length + 1);
    assert.equal(retry.shots, after.shots - 1);
    assert.equal(retry.photos, after.photos + 1);
    assert.deepEqual([retry.wallet, retry.earnings, retry.claims, retry.missionPhotos],
      [after.wallet, after.earnings, after.claims, after.missionPhotos]);
    assert.equal(await visibleToast(), retryFeedback.message, 'The successful retry stays visible after the image write');
    console.log(`PASS camera readback (${lang}, ${scene}, ${mode})`, feedback.message,
      { shots: [before.shots, after.shots, retry.shots], images: [before.images.length, after.images.length, retry.images.length], reward });
  }
  // Defer only the decoder for a valid oversized PNG. All normal shutter and album code still runs.
  async function holdCameraDecode(seed) {
    await js(seed => {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 192;
      const ctx = canvas.getContext('2d'), pixels = ctx.createImageData(canvas.width, canvas.height);
      for (let i = 0; i < pixels.data.length; i += 4) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        pixels.data[i] = seed >>> 24;
        pixels.data[i + 1] = seed >>> 16 & 255;
        pixels.data[i + 2] = seed >>> 8 & 255;
        pixels.data[i + 3] = 255;
      }
      ctx.putImageData(pixels, 0, 0);
      const photo = canvas.toDataURL('image/png');
      if (photo.length <= 110000) throw Error('Fixture PNG did not reach production compression');

      const source = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
      Object.defineProperty(HTMLImageElement.prototype, 'src', {
        ...source, set(value) {
          if (value !== photo) return source.set.call(this, value);
          Object.defineProperty(HTMLImageElement.prototype, 'src', source);
          window.cameraStorage.release = () => source.set.call(this, value);
        },
      });

      const read = HTMLCanvasElement.prototype.toDataURL;
      HTMLCanvasElement.prototype.toDataURL = function (type, ...args) {
        if (this.id !== 'game-canvas' || type !== 'image/jpeg') return read.call(this, type, ...args);
        HTMLCanvasElement.prototype.toDataURL = read;
        return photo;
      };
      window.cameraStorage.release = null;
    }, seed);
  }
  async function verifyCameraStorage(scene) {
    const print = scene === 'print';
    const before = await cameraRecords();
    const failedBadge = english ? '📷 PHOTO NOT SAVED' : '📷 FOTO TIDAK TERSIMPAN';
    const pendingBadge = english ? '📷 SAVING PHOTO…' : '📷 MENYIMPAN FOTO…';
    const expectedFailure = (shots, details = '') => english
      ? '📷 Photo could not be saved to the album. (Shots remaining: ' + shots + ')' + details
      : '📷 Gambar foto tidak tersimpan di album. (Sisa jepret: ' + shots + ')' + details;
    const awaitToast = async (message, label) => {
      await wait(label, async () => await visibleToast() === message, 18000);
      assert.equal(await js(() => document.querySelector('.lt-toast-banner.is-visible')?.getAttribute('role')), 'status',
        label + ' uses the accessible status');
    };
    const awaitDecode = () => wait('image decode held', () => js(() => typeof window.cameraStorage.release === 'function'));
    const release = (block = false) => js(block => {
      window.cameraStorage.block = block;
      window.cameraStorage.release();
      window.cameraStorage.release = null;
    }, block);
    const waitForImage = count => wait('new saved image is readable', async () => {
      const records = await cameraRecords();
      return records.images.length === count && records;
    });
    await js(prefix => {
      const write = Storage.prototype.setItem;
      window.cameraStorage = { denied: 0, block: true, release: null };
      Storage.prototype.setItem = function (key, value) {
        if (window.cameraStorage.block && key.startsWith(prefix)) {
          window.cameraStorage.denied++;
          throw new DOMException('Synthetic album write refusal', 'QuotaExceededError');
        }
        return write.call(this, key, value);
      };
    }, albumImagePrefix);

    // The first refusal uses the untouched renderer canvas and blocks only the real image write.
    await press('KeyC');
    await wait('actual album image write was refused', () => js(() => window.cameraStorage.denied === 1));
    await frames();
    const failure = await shutterFeedback();
    const detection = english ? ' Anomaly detected.' : ' Penampakan terdeteksi.';
    const bonus = print ? '' : english ? ' — Overtime bonus + Rp 75,000!' : ' — Bonus Lembur +Rp 75.000!';
    assert.deepEqual(failure, { badge: failedBadge, message: expectedFailure(before.shots - 1, detection + bonus) },
      scene + ' shutter after storage refusal');
    await awaitToast(failure.message, 'failed save toast');
    await inspectShift();
    const after = await cameraRecords();
    assert.deepEqual(after.images, before.images, 'refused capture added no image bytes');
    assert.equal(after.evidence.length, before.evidence.length + 1, 'the refused photo retained its album metadata');
    assert.ok(after.evidence.some(item => item.kind === 'photo' && item.imageRemoved && item.hasAnomaly));
    assert.equal(after.shots, before.shots - 1);
    assert.equal(after.photos, before.photos + 1);
    const reward = print ? 0 : 80000;
    assert.equal(after.wallet - before.wallet, reward);
    assert.equal(after.earnings - before.earnings, reward);
    assert.deepEqual(after.missionPhotos, print ? before.missionPhotos : [pocongId]);
    if (print) assert.equal(after.claims, before.claims);
    else assert.deepEqual(JSON.parse(after.claims).runs[after.runId].keys,
      [...JSON.parse(before.claims).runs[before.runId].keys, `photo:${pocongId}`, 'photo-bonus:1']);
    await js(() => { window.cameraStorage.block = false; });

    if (print) await holdCameraDecode(191);
    await press('KeyC');
    if (print) {
      await awaitDecode();
      await frames();
      const pending = await shutterFeedback();
      const message = english ? '📷 Saving photo to the album… (Shots remaining: 0) Anomaly detected.'
        : '📷 Menyimpan foto ke album… (Sisa jepret: 0) Penampakan terdeteksi.';
      assert.deepEqual(pending, { badge: pendingBadge, message }, 'Print shutter exposes a pending save');
      await awaitToast(message, 'pending save toast');
      const duringDecode = await cameraRecords();
      assert.deepEqual(duringDecode.images, after.images, 'pending decode has no image bytes yet');
      assert.ok(duringDecode.desktop.endsWith('0/2'), 'HUD consumes the shot immediately during compression');
      await js(() => { window.pendingCameraOverlay = document.querySelector('.lt-cam-flash-overlay'); });
      await release();
    }
    await waitForImage(after.images.length + 1);
    await frames();
    const retry = await shutterFeedback();
    assert.equal(retry.badge, english ? '📸 ANOMALY EVIDENCE CAPTURED!' : '📸 BUKTI ANOMALI TERTANGKAP!');
    if (print) {
      const savedWithTrim = english
        ? '📸 Photo of the printer operator saved to the album. Location: Printing House. Unpinned old images are blanked to make space. Note and progress remain.'
        : '📸 Foto Juru Cetak tersimpan di album. Lokasi: Rumah Percetakan. Gambar lama yang tidak disematkan dikosongkan untuk memberi ruang. Catatan dan progresnya tetap ada.';
      assert.equal(retry.message, savedWithTrim, 'the shutter confirms the stored photo and visible trim warning');
      assert.equal(await js(() => document.querySelector('.lt-cam-flash-overlay') === window.pendingCameraOverlay), true,
        'saving finishes in the same shutter overlay without a second flash');
      assert.equal(await js(prefix => localStorage.getItem(prefix + 'photo-1-1'), albumImagePrefix), null,
        'the successful retry actually trimmed the old image described in the warning');
    } else {
      assert.match(retry.message, english ? /Evidence saved\./ : /Bukti tersimpan\./);
      assert.doesNotMatch(retry.message, /\bRp\s*\d/iu, 'retry announces no repeated payout');
    }
    await awaitToast(retry.message, 'successful retry toast');
    await inspectShift();
    const saved = await cameraRecords();
    assert.equal(saved.shots, after.shots - 1);
    assert.equal(saved.photos, after.photos + 1);
    assert.deepEqual([saved.wallet, saved.earnings, saved.claims, saved.missionPhotos],
      [after.wallet, after.earnings, after.claims, after.missionPhotos]);
    console.log(`PASS camera storage (${lang}, ${scene})`, failure.message, retry.message,
      { shots: [before.shots, after.shots, saved.shots], images: [before.images.length, after.images.length, saved.images.length], reward });
    if (print) return;

    await face(Math.PI / 2);
    await holdCameraDecode(227);
    await press('KeyC');
    await awaitDecode();
    await js(() => { window.cameraStorage.older = window.cameraStorage.release; });
    await holdCameraDecode(293);
    await press('KeyC');
    await awaitDecode();
    await frames();
    const latest = await shutterFeedback();
    const latestMessage = english ? '📷 Saving photo to the album… (Shots remaining: 0)'
      : '📷 Menyimpan foto ke album… (Sisa jepret: 0)';
    assert.deepEqual(latest, { badge: pendingBadge, message: latestMessage }, 'newer blank shutter owns the overlay');
    await awaitToast(latestMessage, 'newer blank pending toast');
    await js(() => {
      window.cameraStorage.block = true;
      window.cameraStorage.older();
    });
    await wait('older decode reached the refused image write', () => js(() => window.cameraStorage.denied === 2));
    await frames();
    assert.deepEqual(await shutterFeedback(), latest, 'late failure does not replace the newer shutter');
    assert.equal(await visibleToast(), latestMessage, 'late failure does not replace the newer toast');

    await press('KeyP');
    await activate('#lt-session-menu');
    await visible('#lt-session-continue');
    assert.equal((await shutterFeedback()).badge, undefined, 'Home clears the pending shutter');
    await activate('#lt-btn-start');
    await activate('[data-slot-new="2"]');
    await visible('#lt-session-pause');
    await press('KeyP');
    await visible('#lt-session-resume');
    const newShift = await read();
    assert.notEqual(newShift.runId, saved.runId);
    await press('KeyP');
    await visible('#lt-session-pause');
    await release();
    await wait('previous shift photo really finishes saving', () => js(({ albumKey, albumImagePrefix, runId }) => {
      const album = JSON.parse(localStorage.getItem(albumKey));
      return album.evidence.filter(item => item.runId === runId && item.kind === 'photo'
        && localStorage.getItem(albumImagePrefix + item.id)?.startsWith('data:image/')).length === 2;
    }, { albumKey, albumImagePrefix, runId: saved.runId }));
    await frames();
    assert.equal((await shutterFeedback()).badge, undefined, 'previous shift result does not restore any shutter');
    assert.doesNotMatch(await visibleToast(), /(?:could not be saved|tidak tersimpan|saving photo|menyimpan foto|photo saved|bidikan tersimpan)/iu);
    assert.deepEqual((await read()).game.cameraBattery, newShift.game.cameraBattery, 'previous shift result leaves new shift untouched');
    console.log(`PASS stale camera saves (${lang})`, latestMessage, 'newer shutter and new shift kept their own feedback');
  }
  const browser = { win, web, js, send, wait, visible, frames, press, activate, walk, face };

  try {
    web.setAudioMuted(true);
    await win.loadURL('about:blank');
    web.debugger.attach();
    await send('Emulation.setFocusEmulationEnabled', { enabled: true });
    await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 });
    if (options.cameraStorage && options.cameraCase === 'print') {
      await win.loadURL(new URL('/manifest.json', origin).href);
      await js(({ albumKey, albumImagePrefix }) => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 2;
        const ctx = canvas.getContext('2d');
        const evidence = Array.from({ length: 24 }, (_, i) => {
          const id = 'photo-1-' + (i + 1).toString(16);
          ctx.fillStyle = 'rgb(' + i + ',60,150)';
          ctx.fillRect(0, 0, 2, 2);
          localStorage.setItem(albumImagePrefix + id, canvas.toDataURL('image/png'));
          return { id, kind: 'photo', runId: 'fictional-trim-fixture', room: 'fixture', title: 'Fixture ' + i,
            note: '', capturedAt: i + 1, timestamp: '', floor: 1, hasAnomaly: false, pinned: false };
        });
        localStorage.setItem(albumKey, JSON.stringify({ version: 1, sequence: evidence.length, evidence, connections: [] }));
      }, { albumKey, albumImagePrefix });
    }
    if (options.cameraCase === 'perk') {
      await win.loadURL(new URL('/manifest.json', origin).href);
      await js(key => localStorage.setItem(key, JSON.stringify({
        walletRp: 0, ownedPerks: ['perk_kamera_pro'], activePerks: ['perk_kamera_pro'],
      })), profileKey);
    }
    const url = new URL('/?lang=' + lang, origin);
    if (options.seed) url.searchParams.set('seed', options.seed);
    await options.beforeHome?.(browser);
    await win.loadURL(url.href);
    await visible('#lt-btn-start');
    assert.deepEqual(await js(() => [document.documentElement.lang, document.getElementById('lt20-play-style').value,
      !!document.getElementById('lt-session-continue'), Object.keys(localStorage).filter(key => /^lembur_terakhir_slot_\d/.test(key))]),
      [lang, 'episode', false, []], 'fresh Home has no Continue and no saved slot');
    assert.equal(await read(), null);
    await options.home?.(browser);
    if (options.cameraCase === 'replay' || options.cameraCase === 'print') {
      await activate('#lt22-expansion-home summary');
      if (options.cameraCase === 'print') await activate('#lt47-print-open');
      else {
        await activate('#lt22-replay-open');
        await activate('[data-replay-start]');
      }
      await activate('[data-slot-new="1"]');
    } else await activate('#lt-btn-start');
    await visible('#lt-session-pause');
    await activate('#lt-panel-options');
    await activate('[data-panel-mode="full"]');
    await options.shift?.(browser);
    if (options.cameraCase === 'print') {
      await inspectShift();
      assert.equal(last.extras.hotel.print.briefed, false);
      await walk('z', 550.6, .13);
      await verifyPrintReferral();
      await inspectShift();
      const owner = `${last.runId}:hotel_print47`;
      assert.equal(last.extras.hotel.print.briefed, true);
      assert.equal(last.extras.hotel.print.copyOwned, true);
      assert.equal(last.extras.hotelPhotoQuotaOwner, owner);
      assert.equal(last.game.cameraBattery, 2);
      if (options.cameraStorage) await verifyCameraStorage('print');
      else if (options.cameraReadback) await verifyCameraReadback('print');
      else {
        for (let shots = 1; shots >= 0; shots--) {
          await press('KeyC');
          await frames();
          await inspectShift();
          assert.equal(last.game.cameraBattery, shots, 'C spends one shot in Print');
          assert.equal(last.game.photosTaken, 2 - shots);
        }
      }
      const exhausted = await checkExhaustedCamera();
      await press('KeyP');
      await activate('#lt-session-menu');
      await visible('#lt-session-continue');
      await win.loadURL(url.href);
      await activate('#lt-session-continue');
      await activate('#lt-session-resume');
      await inspectShift();
      assert.equal(last.extras.hotelPhotoQuotaOwner, owner);
      assert.equal(last.game.cameraBattery, 0, 'Continue preserves the chapter quota');
      assert.deepEqual(await cameraRecords(), exhausted, 'Continue preserves the photos, evidence and wallet');
      await checkExhaustedCamera();
      return last;
    }
    await options.camera?.(browser, 'ready');
    if (options.cameraCase === 'replay') {
      await inspectShift();
      assert.equal(last.extras.replay?.config.chapter, 'office');
      await face(Math.PI / 2);
      await options.camera(browser, 'framed');
      await press('KeyC');
      await options.camera(browser, 'captured');
      await inspectShift();
      assert.deepEqual(last.extras.episode.photos, ['hantu_satpam_resepsionis']);
      return last;
    }
    const office = await mapLocation();
    assert.equal(office, names.office);
    await inspectShift();
    assert.equal(last.extras.episode.register, false, 'the attendance book begins unread');
    const startGuide = await guide();
    await walk('z', 12.38, .15);
    const corridor = await mapLocation();
    const entryGuide = await guide();
    await options.southAtrium?.(browser);

    await walk('z', 14.8);
    const atrium = await mapLocation();
    assert.equal(atrium, names.atrium);
    // Take the clear north side of the planters before lining up with Reception.
    await walk('x', 10.85);
    // The locker just inside Reception blocks the middle of the doorway approach.
    await walk('z', 17.07, .08);
    await walk('x', 12.3);
    await face(-Math.PI / 2);
    const door = id => last.doors.find(door => door.id === id);
    assert.equal(door('atrium_reception').open, false);
    await interact('reception door', names.reception);
    await delay(400);
    await inspectShift();
    assert.ok(door('atrium_reception').open, 'Reception door state ' + JSON.stringify(door('atrium_reception')) + ' prompt ' + await prompt()
      + ' notice ' + await js(() => document.querySelector('.lt-toast-banner.is-visible')?.textContent));
    await walk('x', 18.9);
    const reception = await mapLocation();
    assert.equal(reception, names.reception);
    await options.reception?.(browser, 'before-register');
    await interact('attendance book', names.book);
    await inspectShift();
    assert.equal(last.extras.episode.register, true, 'reading the desk book completes the first story objective');
    await options.reception?.(browser, 'after-register');
    await markParking();

    await walk('z', 17.07, .08);
    await walk('x', 11.05);
    assert.equal(await mapLocation(), atrium, 'parking route returns through the Atrium');
    await walk('z', 28.1);
    await walk('x', 1);
    await face(Math.PI);
    assert.equal(door('atrium_parking').open, false);
    await options.parkingApproach?.(browser);
    await interact('parking door', names.parking);
    if (!options.pose) await inspectShift();
    await walk('z', 30.64);
    await options.parking?.(browser);
    const parking = await mapLocation();
    assert.equal(parking, names.parkingMap);
    assert.deepEqual(last.extras.episode.photos, [], 'no photo evidence was supplied or taken earlier');
    if (options.cameraStorage) {
      await inspectShift();
      await verifyCameraStorage('pocong');
      return last;
    }
    if (options.cameraReadback) {
      await inspectShift();
      await verifyCameraReadback('pocong');
      await face(Math.PI / 2);
      await verifyCameraReadback('blank');
      await checkExhaustedCamera();
      return last;
    }
    await options.camera?.(browser, 'framed');
    await press('KeyC');
    await options.camera?.(browser, 'captured');
    await inspectShift();
    assert.ok(door('atrium_parking').open, 'interaction opened the parking door');
    assert.deepEqual(last.extras.episode.photos, [pocongId],
      'the Parkir encounter is reachable and can be photographed from the new game');
    if (options.camera) {
      await press('KeyC');
      await options.camera(browser, 'repeated');
      await inspectShift();
      assert.deepEqual(last.extras.episode.photos, [pocongId], 'A second photo keeps one mission evidence record');
      if (options.cameraCase === 'perk') {
        await face(Math.PI / 2);
        for (const [stage, remaining] of [['scan', 1], ['last-scan', 0]]) {
          await press('KeyC');
          await options.camera(browser, stage);
          await inspectShift();
          assert.equal(last.game.cameraBattery, remaining, 'A blank scan consumes one shot in the saved run');
          assert.deepEqual(last.extras.episode.photos, [pocongId], 'A normal scan does not add anomaly evidence');
        }
      }
      await checkExhaustedCamera();
    }
    const locations = [office, corridor, atrium, reception, atrium, parking].join(' → ');
    const labels = [startGuide, corridor, entryGuide];
    console.log(lang + ' reached and photographed Pocong: ' + locations, pose(last), labels);
    assert.equal(startGuide, names.through + names.corridor);
    assert.equal(corridor, names.corridor);
    assert.equal(entryGuide, names.through + names.atrium);
    console.log('PASS Parkir route (' + lang + ')');
    return last;
  } finally {
    win.destroy();
  }
}

async function verifyEvidenceCamera({ frames, js, wait }, lang, stage, cameraCase, readings) {
  await frames();
  if (stage !== 'ready' && stage !== 'framed') {
    await wait('camera save settles for ' + stage, () => js(() => {
      const badge = document.querySelector('.lt-cam-badge')?.textContent;
      return badge && !badge.startsWith('📷 MENYIMPAN FOTO') && !badge.startsWith('📷 SAVING PHOTO');
    }));
  }
  const hud = await js(({ checkpointKey, profileKey, rewardKey }) => {
    const control = selector => {
      const node = document.querySelector(selector);
      return { shown: !!node?.checkVisibility(), text: node?.textContent.trim().replace(/\s+/g, ' ') ?? '', title: node?.title ?? '' };
    };
    const checkpoint = JSON.parse(localStorage.getItem(checkpointKey) ?? 'null');
    const profile = JSON.parse(localStorage.getItem(profileKey) ?? 'null');
    const ledger = JSON.parse(localStorage.getItem(rewardKey) ?? 'null');
    return { desktop: control('#lt-hud-btn-photo'), touch: control('#lt-touch-photo'),
      guide: control('#lt-ghost-guide p'), badge: control('.lt-cam-badge'), feedback: control('.lt-cam-msg'),
      normalScan: !!document.querySelector('.lt-cam-viewfinder.is-normal'),
      anomalyCapture: !!document.querySelector('.lt-cam-viewfinder.is-anomaly'),
      wallet: profile?.walletRp ?? 0, claims: ledger?.runs?.[checkpoint?.runId]?.keys ?? [] };
  }, { checkpointKey, profileKey, rewardKey });
  const english = lang === 'en';
  const maxCharges = cameraCase === 'perk' ? 4 : 2;
  const charges = maxCharges - ({ captured: 1, repeated: 2, scan: 3, 'last-scan': 4 }[stage] ?? 0);
  const blankScan = stage === 'scan' || stage === 'last-scan';
  assert.deepEqual(hud.desktop, { shown: true, text: `📸 ${english ? 'Evidence photo' : 'Foto'} [C]: ${charges}/${maxCharges}`,
    title: english ? 'HR Evidence Camera (Key C)' : 'Kamera Bukti HRD (Tombol C)' }, 'Desktop evidence camera label');
  assert.deepEqual(hud.touch, { shown: true, text: `📸 ${english ? 'PHOTO' : 'FOTO'} (${charges})`,
    title: english ? 'Take an evidence photo [C]' : 'Jepret Foto Bukti Anomali HRD [C]' }, 'Touch evidence camera label and instruction');
  if (stage === 'framed') {
    assert.ok(hud.guide.shown, 'The live encounter guide is visible');
    assert.match(hud.guide.text, english ? /\bC(?:: take photo| to take a photo)\b/ : /\bC: foto\b/);
    readings.before = hud;
  }
  if (stage === 'captured') {
    assert.ok(hud.feedback.text.includes(english ? 'Evidence saved in your bag.' : 'Bukti tersimpan di tas.'), hud.feedback.text);
    const floorBonus = cameraCase === 'perk' ? 75000 : 50000;
    if (cameraCase === 'replay') {
      assert.equal(hud.wallet, readings.before.wallet, 'Replay capture earns no profile money');
      assert.doesNotMatch(hud.feedback.text, /\bRp\s*\d/iu, 'Replay feedback contains no payout');
    } else {
      const amount = floorBonus.toLocaleString(english ? 'en-GB' : 'id-ID');
      const rewardText = english ? `Overtime bonus + Rp ${amount}!` : `Bonus Lembur +Rp ${amount}!`;
      assert.ok(hud.feedback.text.includes(rewardText), hud.feedback.text);
      assert.equal(hud.wallet - readings.before.wallet, floorBonus + 5000, 'The wallet adds the floor bonus and the separate first evidence reward');
      assert.deepEqual(hud.claims, [...readings.before.claims, `photo:${pocongId}`, 'photo-bonus:1']);
    }
    readings.first = hud;
  }
  if (stage === 'repeated' || blankScan) {
    assert.equal(hud.wallet, readings.first.wallet, 'No further money is awarded');
    assert.deepEqual(hud.claims, readings.first.claims, 'No further reward is recorded');
    assert.doesNotMatch(hud.feedback.text, /\bRp\s*\d/iu, 'Feedback contains no payout');
  }
  if (stage === 'captured' || stage === 'repeated') {
    assert.ok(hud.anomalyCapture && hud.badge.shown && hud.feedback.shown, 'The anomaly confirmation is visible');
    assert.equal(hud.badge.text, english ? '📸 ANOMALY EVIDENCE CAPTURED!' : '📸 BUKTI ANOMALI TERTANGKAP!');
  }
  if (blankScan) {
    assert.ok(hud.normalScan && hud.badge.shown && hud.feedback.shown, 'A normal scan displays the scan overlay');
    const expected = english
      ? `📸 Photo saved. No anomaly detected in this shot. Center the suspected anomaly in the frame and move closer if needed. (Shots remaining: ${charges})`
      : `📸 Bidikan tersimpan — belum ada kejanggalan di frame ini. Arahkan tepat & lebih dekat ke objek mencurigakan bila ada! (Sisa jepret: ${charges})`;
    assert.equal(hud.feedback.text, expected, 'A blank scan shows the complete advice and the remaining shot count');
    assert.doesNotMatch(hud.badge.text, /\bRp\s*\d/iu);
  }
  if (stage !== 'ready' && stage !== 'framed') {
    console.log(`PASS evidence camera (${lang}, ${cameraCase}, ${stage})`, hud.desktop.text, hud.badge.text, hud.feedback.text, `wallet Rp ${hud.wallet}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const profiles = mkdtempSync(join(tmpdir(), 'lembur-parking-route-'));
  app.setPath('userData', profiles);
  app.on('window-all-closed', () => {});
  function exit(status) {
    try { rmSync(profiles, { recursive: true, force: true }); } finally { app.exit(status); }
  }
  const timeout = setTimeout(() => { console.error('Timed out testing Parkir route'); exit(1); }, 150000);
  app.whenReady().then(async () => {
    const server = await createServer({ cacheDir: join(profiles, 'vite-cache'),
      server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
    try {
      await server.listen();
      const cameraReadback = process.argv.includes('--camera-readback');
      const cameraStorage = process.argv.includes('--camera-storage');
      const cameraCase = process.argv.includes('--print-camera') ? 'print' : process.argv.includes('--replay-camera') ? 'replay'
        : cameraReadback || cameraStorage || process.argv.includes('--camera-perk') ? 'perk' : 'standard';
      for (const lang of process.argv.includes('--id') ? ['id'] : ['id', 'en']) {
        const readings = {};
        await route(server.resolvedUrls.local[0], lang, { cameraCase, cameraReadback, cameraStorage,
          camera: (browser, stage) => verifyEvidenceCamera(browser, lang, stage, cameraCase, readings) });
      }
    } finally {
      await server.close();
      clearTimeout(timeout);
    }
  }).then(() => exit(0)).catch(error => { console.error(error); exit(1); });
}
