import assert from 'node:assert/strict';
import { once } from 'node:events';

export async function runTest(web, lang) {
  const evaluate = (fn, ...args) => web.mainFrame.executeJavaScript(`(${fn})(...${JSON.stringify(args)})`, true);
  const frames = () => evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  const keys = { Enter: 13, ArrowRight: 39, ArrowUp: 38 };
  async function press(code) {
    const event = { key: code, code, windowsVirtualKeyCode: keys[code] };
    await web.debugger.sendCommand('Input.dispatchKeyEvent', { ...event, type: 'keyDown', text: code === 'Enter' ? '\r' : '' });
    await web.debugger.sendCommand('Input.dispatchKeyEvent', { ...event, type: 'keyUp' });
  }
  async function click(selector) {
    const { x, y } = await evaluate(s => {
      const button = document.querySelector(s);
      button.scrollIntoView({ block: 'nearest' });
      const r = button.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (!button.contains(document.elementFromPoint(x, y))) throw Error('Cannot click ' + s);
      return { x, y };
    }, selector);
    await web.debugger.sendCommand('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await web.debugger.sendCommand('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  }
  async function rotate(portrait) {
    const width = portrait ? 390 : 844, height = portrait ? 844 : 390;
    await web.debugger.sendCommand('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
    await frames();
    assert.deepEqual(await evaluate(() => [innerWidth, innerHeight]), [width, height]);
  }
  const id = 'lt-joystick-zone', pad = '[data-layout-control="' + id + '"]', hud = '#' + id;
  const save = '[data-layout-save]', cancel = '[data-layout-cancel]', reset = '[data-layout-reset]', session = '[data-layout-session]';
  const home = '#lt-home-settings [data-touch-layout]', shift = '#lt-settings-modal [data-touch-layout]';
  const stored = () => evaluate(() => fixture.stored());
  const pos = selector => evaluate(s => {
    const rect = document.querySelector(s).getBoundingClientRect();
    return [rect.left + rect.width / 2, rect.top + rect.height / 2];
  }, selector);
  async function touch(type, position) {
    const touchPoints = position ? [{ id: 1, x: position[0], y: position[1] }] : [];
    await web.debugger.sendCommand('Input.dispatchTouchEvent', { type, touchPoints });
    await frames();
  }
  async function watchPointer() {
    await evaluate(s => {
      const button = document.querySelector(s);
      window.layoutEvents = [];
      for (const type of ['pointerdown', 'pointerup', 'pointercancel', 'lostpointercapture']) {
        button.addEventListener(type, event => {
          layoutEvents.push([event.type, event.pointerId, event.isTrusted && event.pointerType === 'touch']);
        });
      }
    }, pad);
  }
  const pointerEvents = () => evaluate(() => window.layoutEvents);
  const clearPointerEvents = () => evaluate(() => { window.layoutEvents.length = 0; });
  async function nudge(...moves) {
    await evaluate(s => document.querySelector(s).focus(), pad);
    for (const key of moves) await press(key);
  }
  async function reload() {
    assert.deepEqual(await evaluate(() => fixture.unrelated()), [[], 'synthetic profile']);
    const loaded = once(web, 'did-finish-load');
    web.reload(); await loaded;
    await evaluate(() => window.prepareLayout()); await frames();
  }
  async function closedAt(opener) {
    assert.deepEqual(await evaluate(s => [!!document.querySelector('#lt28-touch-editor'), document.activeElement.matches(s)], opener),
      [false, true], 'editor closed and restored opener focus');
  }
  const portrait = { [id]: { x: 72 / 390, y: 760 / 844 } };
  const landscape = { [id]: { x: 80 / 844, y: 298 / 390 } };
  const expected = { portrait, landscape };
  await evaluate(() => window.prepareLayout());
  assert.equal(await evaluate(() => document.documentElement.lang), lang);
  web.debugger.attach();
  try {
    await web.debugger.sendCommand('Emulation.setFocusEmulationEnabled', { enabled: true });
    await rotate(true); await click(home);
    assert.deepEqual(await pos(pad), [64, 768]);
    await nudge('ArrowRight', 'ArrowUp');
    assert.deepEqual(await pos(pad), [72, 760]);
    await rotate(false);
    await nudge('ArrowRight', 'ArrowRight', 'ArrowUp', 'ArrowUp');
    assert.deepEqual(await pos(pad), [80, 298]);
    await click(save);
    assert.deepEqual(await evaluate(() => [fixture.attempts.length, fixture.stored(), !!document.querySelector('#lt28-touch-editor[open]')]),
      [1, null, true], 'refused layout write leaves draft open for retry');
    assert.deepEqual(JSON.parse(await evaluate(() => fixture.attempts[0])), expected);
    const en = lang === 'en';
    assert.equal(await evaluate(() => document.querySelector('#lt28-touch-editor [role="status"]').innerText),
      en ? 'The control layout could not be saved on this device. Try Save again, or use this layout until you reload.' :
        'Susunan kontrol belum tersimpan di perangkat ini. Coba simpan lagi, atau gunakan susunan ini sampai halaman dimuat ulang.');
    assert.equal(await evaluate(s => document.querySelector(s).innerText, session), en ? 'Use for this session' : 'Gunakan untuk sesi ini');
    assert.deepEqual(await pos(pad), [80, 298]);
    await rotate(true);
    assert.deepEqual(await pos(pad), [72, 760]);
    assert.equal(await evaluate(s => document.activeElement.matches(s), save), true, 'Save retains keyboard focus');
    await evaluate(() => fixture.block(false));
    await press('Enter');
    await closedAt(home);
    const raw = await stored();
    assert.deepEqual(await evaluate(() => fixture.attempts), [raw, raw], 'retry writes byte-identical draft for both orientations');
    assert.deepEqual(JSON.parse(raw), expected);
    await reload(); await click(shift);
    assert.deepEqual(await pos(pad), [72, 760], 'portrait restored after reload');
    await rotate(false);
    assert.deepEqual(await pos(pad), [80, 298], 'landscape restored after reload');

    await nudge('ArrowUp'); await click(save); await click(cancel);
    await closedAt(shift); await frames();
    assert.deepEqual(await pos(hud), [80, 298], 'Cancel discards failed edit');
    assert.equal(await stored(), raw);
    await click(home); await nudge('ArrowUp'); await click(save); await click(session);
    await closedAt(home); await frames();
    assert.deepEqual(await pos(hud), [80, 290], 'session-only layout applied to joystick');
    assert.equal(await stored(), raw, 'session choice preserves last saved layout');
    await click(shift);
    assert.deepEqual(await pos(pad), [80, 290], 'session layout available on reopening');
    await click(reset);
    assert.deepEqual(await pos(pad), [64, 314], 'Reset previews standard layout');
    await click(cancel); await frames();
    assert.deepEqual(await pos(hud), [80, 290], 'cancelled reset keeps session layout');
    await reload(); await click(home);
    assert.deepEqual(await pos(pad), [80, 298], 'reload returns to durable coordinates');
    await click(reset); await rotate(true);
    assert.deepEqual(await pos(pad), [72, 760], 'landscape reset preserves portrait');
    await evaluate(() => fixture.block(false));
    await click(save); await closedAt(home);
    assert.deepEqual(JSON.parse(await stored()), { portrait, landscape: {} }, 'explicit reset saved for landscape only');
    assert.deepEqual(await evaluate(() => fixture.unrelated()), [[], 'synthetic profile']);
    await click(shift);
    const heading = () => evaluate(() => document.querySelector('#lt28-touch-editor header strong').innerText);
    assert.equal(await heading(), en ? 'Controls · Portrait' : 'Kontrol · Tegak');
    await rotate(false);
    assert.equal(await heading(), en ? 'Controls · Landscape' : 'Kontrol · Mendatar');
    assert.deepEqual(await pos(pad), [64, 314], 'reopened landscape uses reset coordinates');
    await click(cancel);

    await click(home);
    await nudge('ArrowRight', 'ArrowUp');
    await click(save);
    const beforeTouch = JSON.parse(await stored());
    await web.debugger.sendCommand('Emulation.setTouchEmulationEnabled', { enabled: true });
    await rotate(true); await click(home);
    await watchPointer();
    const overSprint = await pos('[data-layout-control="lt-touch-sprint"]');
    await touch('touchStart', await pos(pad));
    await touch('touchMove', overSprint);
    assert.deepEqual(await pos(pad), overSprint, 'portrait touch previews an overlapping placement');
    await rotate(false);
    const oldLandscape = [beforeTouch.landscape[id].x * 844, beforeTouch.landscape[id].y * 390];
    await touch('touchMove', [210, 210]);
    assert.deepEqual(await pos(pad), oldLandscape, 'a contact carried through rotation cannot move the landscape control');
    await touch('touchCancel');
    const rotatedEvents = await pointerEvents();
    assert.ok(rotatedEvents.some(([type, , trustedTouch]) =>
      trustedTouch && (type === 'pointercancel' || type === 'lostpointercapture')), 'browser ended the captured contact on rotation/cancel');
    assert.equal(rotatedEvents.some(([type]) => type === 'pointerup'), false);
    await click(save);
    assert.deepEqual(JSON.parse(await stored()), beforeTouch, 'rotating and cancelling preserves both saved maps');

    await rotate(true); await click(shift);
    const oldPortrait = [beforeTouch.portrait[id].x * 390, beforeTouch.portrait[id].y * 844];
    const free = [145, 510];
    await watchPointer();
    await touch('touchStart', oldPortrait);
    await touch('touchMove', free);
    assert.deepEqual(await pos(pad), free, 'touch moves the preview over free space');
    await touch('touchCancel');
    assert.ok((await pointerEvents()).some(([type, , trustedTouch]) => type === 'pointercancel' && trustedTouch));
    assert.deepEqual(await pos(pad), oldPortrait, 'native cancellation reverts even a valid preview');

    await clearPointerEvents();
    await touch('touchStart', oldPortrait);
    await touch('touchMove', free);
    const down = (await pointerEvents()).find(([type, , trustedTouch]) => type === 'pointerdown' && trustedTouch);
    assert.ok(down, 'captured contact began with a trusted pointerdown');
    await evaluate((s, id) => {
      const button = document.querySelector(s);
      if (!button.hasPointerCapture(id)) throw Error('Touch control did not own the contact');
      button.releasePointerCapture(id);
    }, pad, down[1]);
    await touch('touchMove', [free[0] + 12, free[1]]);
    assert.ok((await pointerEvents()).some(([type, id, trustedTouch]) =>
      type === 'lostpointercapture' && id === down[1] && trustedTouch));
    assert.deepEqual(await pos(pad), oldPortrait, 'explicitly releasing capture reverts the preview');
    await touch('touchEnd');

    await touch('touchStart', oldPortrait);
    await touch('touchMove', overSprint);
    await touch('touchEnd');
    assert.deepEqual(await pos(pad), oldPortrait, 'releasing over an occupied spot rejects the move');
    assert.equal(await evaluate(() => document.querySelector('#lt28-touch-editor [role="status"]').textContent),
      en ? 'The place is occupied with other controls. Move to the empty screen.' :
        'Tempat itu ditempati kontrol lain. Geser ke bagian layar yang kosong.');

    await clearPointerEvents();
    await touch('touchStart', oldPortrait);
    await touch('touchMove', free);
    await touch('touchEnd');
    assert.ok((await pointerEvents()).some(([type, , trustedTouch]) => type === 'pointerup' && trustedTouch));
    assert.deepEqual(await pos(pad), free, 'a completed valid drag commits its preview');
    await evaluate(() => fixture.block(true));
    await click(save);
    const attemptedDrag = { ...beforeTouch, portrait: { ...beforeTouch.portrait, [id]: { x: free[0] / 390, y: free[1] / 844 } } };
    assert.deepEqual(JSON.parse(await evaluate(() => fixture.attempts.at(-1))), attemptedDrag);
    assert.deepEqual(JSON.parse(await stored()), beforeTouch, 'refused write leaves both durable maps untouched');
    assert.deepEqual(await pos(pad), free, 'refused write keeps the completed drag ready to retry');
    await evaluate(() => fixture.block(false));
    await click(save); await closedAt(shift);
    assert.deepEqual(JSON.parse(await stored()), attemptedDrag);
    await click(home);
    assert.deepEqual(await pos(pad), free, 'reopened portrait shows the completed drag');
    await rotate(false);
    assert.deepEqual(await pos(pad), oldLandscape, 'reopened landscape shows its previous position');
    await click(cancel);
  } finally {
    await web.debugger.sendCommand('Emulation.setTouchEmulationEnabled', { enabled: false });
    await web.debugger.sendCommand('Emulation.clearDeviceMetricsOverride');
    web.debugger.detach();
  }
}
