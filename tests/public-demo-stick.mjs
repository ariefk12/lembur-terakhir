import assert from 'node:assert/strict';
import { app, BrowserWindow } from 'electron';
import { createServer } from 'vite';

const key = 'lt_public_demo_checkpoint_v1';
const seed = { schema: 1, protocol: 'public-demo-1', savedAt: '2026-01-01T00:00:00.000Z',
  pose: { x: 0, z: -7.5, yaw: 0 }, run: { floor: 5, sanity: 80, caffeine: 60, task: false,
    coffee: false, cat: false, activeSeconds: 20, decisions: [], revisions: 0, firstLaptopSeconds: null } };

async function check(win, url) {
  const web = win.webContents;
  const evaluate = (fn, ...args) => web.executeJavaScript(`(${fn})(...${JSON.stringify(args)})`, true);
  const send = (method, params) => web.debugger.sendCommand(method, params);
  const touch = async (type, ...touchPoints) => {
    await send('Input.dispatchTouchEvent', { type, touchPoints });
    // Chromium can coalesce a touch move until the next compositor frame.
    await evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  };
  const knob = () => evaluate(() => {
    const value = getComputedStyle(document.querySelector('#pd-stick i')).transform;
    const matrix = value === 'none' ? new DOMMatrix() : new DOMMatrix(value);
    return [matrix.m41, matrix.m42];
  });
  const frames = (count = 4) => evaluate(n => window.advanceFrames(n), count);
  const pause = () => evaluate(k => {
    document.querySelector('#pd-pause').click();
    return JSON.parse(localStorage.getItem(k)).pose;
  }, key);
  const resume = () => evaluate(() => document.querySelector('#pd-resume').click());
  async function start() {
    await win.loadURL(url);
    await evaluate(() => {
      // Native input and compositor work can take any number of real frames.
      // Only the requested simulation frames advance the clock, by 50 ms each.
      let now = performance.now();
      performance.now = () => now;
      window.advanceFrames = async count => {
        for (let i = 0; i < count; i++) {
          now += 50;
          await new Promise(requestAnimationFrame);
        }
      };
      return new Promise(requestAnimationFrame);
    });
    await evaluate(() => document.querySelector('#pd-continue').click());
  }

  await win.loadURL(url);
  await evaluate((k, data) => localStorage.setItem(k, JSON.stringify(data)), key, seed);
  web.debugger.attach();
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await start();
  const center = await evaluate(() => {
    const stick = document.querySelector('#pd-stick');
    const r = stick.getBoundingClientRect();
    if (!stick.checkVisibility() || navigator.maxTouchPoints < 2) throw Error('Multitouch stick unavailable');
    window.contacts = [];
    for (const type of ['pointerdown', 'pointercancel', 'lostpointercapture']) {
      stick.addEventListener(type, e => window.contacts.push([type, e.pointerId, e.isTrusted]), true);
    }
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });
  const point = (id, x, y) => ({ id, x: center.x + x, y: center.y + y });
  const owner = point(1, 36, 0), other = point(2, -36, 0);
  const right = [26, 0], neutral = [0, 0];
  const lastDown = () => evaluate(() => window.contacts.filter(([type]) => type === 'pointerdown').at(-1)[1]);
  const releaseCapture = pointerId => evaluate(id => {
    const stick = document.querySelector('#pd-stick');
    if (!stick.hasPointerCapture(id)) throw Error('Expected stick pointer capture');
    stick.releasePointerCapture(id);
  }, pointerId);
  const saw = (type, pointerId) => evaluate((t, id) => window.contacts.some(
    ([event, pointer, trusted]) => event === t && pointer === id && trusted), type, pointerId);

  // Measure the full-deflection speed with one finger, including auto-sprint.
  await touch('touchStart', owner);
  await frames();
  await touch('touchEnd', owner);
  const solo = await pause();
  assert.ok(solo.x > seed.pose.x + 0.5 && solo.z === seed.pose.z && solo.yaw === seed.pose.yaw, 'single-finger baseline');
  await evaluate((k, data) => {
    document.querySelector('#pd-menu').click();
    localStorage.setItem(k, JSON.stringify(data));
    document.querySelector('#pd-continue').click();
  }, key, seed);

  await touch('touchStart', owner);
  assert.deepEqual(await knob(), right);
  await touch('touchStart', owner, other);
  const onSecondDown = await knob();
  await frames(1);
  await touch('touchMove', owner, point(2, 0, -36));
  const onSecondMove = await knob();
  await frames(1);
  await touch('touchEnd', other);
  const onSecondUp = await knob();
  assert.deepEqual([onSecondDown, onSecondMove, onSecondUp], [right, right, right], 'second down, move and up offsets (px)');

  await touch('touchStart', owner, other);
  const otherId = await lastDown();
  // Capture takes effect on the next pointer event after a down.
  await touch('touchMove', owner, point(2, -10, 0));
  await touch('touchMove', point(1, 0, 36), point(2, -10, 0));
  assert.deepEqual(await knob(), [0, 26], 'owner can steer while another finger is down');
  await touch('touchMove', owner, point(2, -10, 0));
  await releaseCapture(otherId);
  await touch('touchMove', owner, point(2, -40, 0));
  assert.ok(await saw('lostpointercapture', otherId), 'secondary capture loss');
  assert.deepEqual(await knob(), right);
  // CDP cancels all contacts at once. Deliver just the bystander's cancel
  // to the real handler, then lift that contact in Chromium.
  await evaluate(id => document.querySelector('#pd-stick').dispatchEvent(
    new PointerEvent('pointercancel', { bubbles: true, pointerType: 'touch', pointerId: id })), otherId);
  assert.deepEqual(await knob(), right, 'secondary cancellation');
  await frames(1);
  await touch('touchEnd', other);
  await frames(1);
  await touch('touchEnd', owner);
  assert.deepEqual(await knob(), neutral);
  const moved = await pause();
  const dx = moved.x - seed.pose.x;
  assert.ok(Math.abs(moved.x - solo.x) < 1e-9, `four-frame x with interference ${moved.x}, solo ${solo.x}`);
  assert.equal(moved.z, solo.z, 'owner kept the same direction');
  assert.equal(moved.yaw, solo.yaw, 'stick contacts did not turn the player');
  await resume();
  await frames();
  assert.deepEqual(await pause(), moved, 'released stick stopped movement');
  await resume();

  await touch('touchStart', point(2, 0, 0));
  await touch('touchMove', other);
  assert.deepEqual(await knob(), [-26, 0]);
  const cancelled = await lastDown();
  await touch('touchCancel');
  assert.ok(await saw('pointercancel', cancelled), 'browser cancelled owner');
  assert.deepEqual(await knob(), neutral, 'owner cancel');
  await frames();
  assert.deepEqual(await pause(), moved, 'cancel stopped movement');
  await resume();
  await touch('touchStart', owner);
  const ownerId = await lastDown();
  await touch('touchMove', point(1, 12, 0));
  await releaseCapture(ownerId);
  await touch('touchMove', point(1, 40, 0));
  assert.ok(await saw('lostpointercapture', ownerId), 'owner capture loss');
  assert.deepEqual(await knob(), neutral);
  await frames();
  await touch('touchStart', point(1, 40, 0), other);
  await touch('touchEnd', point(1, 40, 0));
  assert.deepEqual(await knob(), [-26, 0], 'new owner kept control through old owner release');
  await touch('touchEnd', other);
  assert.deepEqual(await pause(), moved, 'capture loss stopped movement');

  const stickTouch = point(3, 0, -36);
  const look = { id: 4, x: 420, y: 230 };
  let previous = moved;
  for (const first of [stickTouch, look]) {
    await resume();
    assert.equal(await evaluate(({ x, y }) => document.elementFromPoint(x, y).id, look), 'game-canvas');
    await touch('touchStart', first);
    await touch('touchStart', stickTouch, look);
    await touch('touchMove', stickTouch, { ...look, x: look.x + 60 });
    await frames();
    await touch('touchEnd', { ...look, x: look.x + 60 });
    assert.deepEqual(await knob(), [0, -26], 'look release during movement');
    await touch('touchEnd', stickTouch);
    const pose = await pause();
    const walk = Math.hypot(pose.x - previous.x, pose.z - previous.z);
    const yaw = pose.yaw - previous.yaw;
    assert.ok(walk > 0.5 && yaw < -0.1, `simultaneous walk and canvas look: ${walk} units, ${yaw} rad`);
    console.log(`${first === look ? 'Look' : 'Stick'} first: ${walk.toFixed(4)} units, ${yaw.toFixed(4)} rad`);
    previous = pose;
  }

  await send('Emulation.setTouchEmulationEnabled', { enabled: false });
  await start();
  assert.equal(await evaluate(() => document.querySelector('#pd-stick').checkVisibility()), false);
  const mouse = (type, x, buttons) => send('Input.dispatchMouseEvent', {
    type, x, y: look.y, button: 'left', buttons, clickCount: 1,
  });
  await mouse('mouseMoved', look.x, 0);
  await mouse('mousePressed', look.x, 1);
  await mouse('mouseMoved', look.x + 40, 1);
  await mouse('mouseReleased', look.x + 40, 0);
  const w = { code: 'KeyW', key: 'w', windowsVirtualKeyCode: 87 };
  await send('Input.dispatchKeyEvent', { ...w, type: 'keyDown' });
  await frames();
  await send('Input.dispatchKeyEvent', { ...w, type: 'keyUp' });
  const desktop = await pause();
  const keyboardWalk = Math.hypot(desktop.x - previous.x, desktop.z - previous.z);
  const mouseYaw = desktop.yaw - previous.yaw;
  assert.ok(keyboardWalk > 0.5 && Math.abs(mouseYaw) > 0.05, `desktop W and mouse look: ${keyboardWalk}, ${mouseYaw}`);
  console.log(`PASS stick +${dx.toFixed(4)} x; desktop W ${keyboardWalk.toFixed(4)} units, mouse ${mouseYaw.toFixed(4)} rad`);
}

const timeout = setTimeout(() => { console.error('Timed out testing demo stick'); app.exit(1); }, 90000);
app.whenReady().then(async () => {
  const server = await createServer({ mode: 'demo', server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
  const win = new BrowserWindow({ show: false, width: 760, height: 580,
    webPreferences: { offscreen: true, backgroundThrottling: false, partition: 'demo-stick-test' } });
  try {
    await server.listen();
    await check(win, server.resolvedUrls.local[0] + '?lang=en');
  } finally {
    win.destroy();
    await server.close();
    clearTimeout(timeout);
  }
}).then(() => app.exit(0)).catch(error => { console.error(error); app.exit(1); });
