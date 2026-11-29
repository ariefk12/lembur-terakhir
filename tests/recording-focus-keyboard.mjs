import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';

export async function runTest(web, lang) {
  const evaluate = (fn, ...args) => web.executeJavaScript(`(${fn})(...${JSON.stringify(args)})`);
  async function wait(label, probe) {
    const deadline = Date.now() + 4000;
    do {
      const result = await probe();
      if (result) return result;
      await delay(20);
    } while (Date.now() < deadline);
    throw Error('Timed out waiting for ' + label);
  }
  const keys = { Enter: 13, Escape: 27, Tab: 9, ArrowRight: 39 };
  async function press(key) {
    web.focus();
    await evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const input = { key, code: key, windowsVirtualKeyCode: keys[key] };
    await web.debugger.sendCommand('Input.dispatchKeyEvent', { ...input, type: key === 'Enter' ? 'rawKeyDown' : 'keyDown' });
    if (key === 'Enter') await web.debugger.sendCommand('Input.dispatchKeyEvent', { ...input, type: 'char', text: '\r', unmodifiedText: '\r' });
    await web.debugger.sendCommand('Input.dispatchKeyEvent', { ...input, type: 'keyUp' });
  }
  const play = channel => '[data-recording-play="' + channel + '"]';
  const step = op => '[data-recording="' + op + '"]';
  const playText = lang === 'en' ? 'Play' : 'Putar';
  const pauseText = lang === 'en' ? 'Pause' : 'Jeda';
  const state = () => evaluate(() => fixture.state());
  const frames = async () => { const { a, b } = await state(); return [a, b]; };
  const focus = selector => evaluate(selector => {
    const control = document.querySelector(selector);
    if (!control?.checkVisibility() || control.disabled) throw Error('Control unavailable: ' + selector);
    control.focus({ preventScroll: true });
  }, selector);
  async function expectFocus(selector, message) {
    const actual = await evaluate(selector => {
      const active = document.activeElement;
      return active?.matches(selector) && !active.disabled ? true : active?.cloneNode(false).outerHTML;
    }, selector);
    assert.equal(actual, true, message);
  }
  async function open(a, b) {
    await evaluate((a, b) => fixture.setup(a, b), a, b);
    await press('Enter');
    await expectFocus('[data-hotel-close]', 'opening the deck keeps keyboard focus in the dialog');
  }
  async function close() {
    await press('Escape');
    await expectFocus('#recording-opener', 'closing the deck restores its opener');
  }
  async function expectLabels(channel, { playing = false, synced = false } = {}) {
    const cameras = synced ? (lang === 'en' ? 'Cameras A and B' : 'Kamera A dan B')
      : (lang === 'en' ? 'Camera ' : 'Kamera ') + channel;
    const action = playing ? pauseText : playText;
    const labels = await evaluate(selectors => selectors.map(selector => {
      const button = document.querySelector(selector);
      return [button?.checkVisibility(), button?.textContent.trim(), button?.getAttribute('aria-label')];
    }), [step('back' + channel), play(channel), step('next' + channel)]);
    assert.deepEqual(labels, [
      [true, '◀', lang === 'en' ? 'Step ' + cameras + ' back one frame' : 'Mundurkan ' + cameras],
      [true, action, action + ' ' + cameras],
      [true, '▶', lang === 'en' ? 'Step ' + cameras + ' forward one frame' : 'Majukan ' + cameras],
    ], 'rendered playback labels for ' + cameras);
  }
  async function start(channel) {
    await focus(play(channel));
    await press('Enter');
    await expectLabels(channel, { playing: true, synced: (await state()).synced });
    await expectFocus(play(channel), 'the playback control keeps focus while playing');
  }
  async function complete(channel, expectedFrames, expectedFocus = step('back' + channel)) {
    await wait('camera ' + channel + ' playback completes', () => evaluate(selector => document.querySelector(selector)?.disabled, play(channel)));
    assert.deepEqual(await frames(), expectedFrames, 'playback reaches the actual final frame');
    await expectLabels(channel, { synced: (await state()).synced });
    await expectFocus(expectedFocus, 'natural completion keeps focus on ' + expectedFocus);
  }
  async function replay(channel, beforeEnd, end) {
    await press('Enter');
    assert.deepEqual(await frames(), beforeEnd, 'the focused rewind control backs up the expected camera(s)');
    await press('Tab');
    await expectFocus(play(channel), 'Tab returns to the enabled playback control');
    await press('Enter');
    await complete(channel, end);
  }

  await wait('localized recording fixture', () => evaluate(() => !!window.fixture));
  assert.equal(await evaluate(() => document.documentElement.lang), lang);
  assert.equal(await evaluate(() => document.getElementById('generic-turn').textContent), lang === 'en' ? 'Turn' : 'Putar',
    'the generic rotation label keeps its usual translation');
  const { A, B } = await evaluate(() => fixture.clips);
  web.debugger.attach();
  try {
    await web.debugger.sendCommand('Emulation.setFocusEmulationEnabled', { enabled: true });
    await open(A.last - 1, B.first);
    await expectLabels('A');
    await expectLabels('B');
    await start('A');
    await complete('A', [A.last, B.first]);
    await replay('A', [A.last - 1, B.first], [A.last, B.first]);
    await close();

    await open(A.first, B.last - 1);
    await start('B');
    await complete('B', [A.first, B.last]);
    await replay('B', [A.first, B.last - 1], [A.first, B.last]);
    await close();

    await open(A.lamp, B.lamp);
    await focus(step('sync'));
    await press('Enter');
    assert.equal((await state()).synced, true, 'synchronizing through the real control succeeds at the matching lamps');
    assert.equal(await evaluate(() => !!document.querySelector('.rec52-clip[data-channel="B"] .rec52-player')), false,
      'camera B has no independent controls after synchronization');
    await expectLabels('A', { synced: true });
    await focus(step('nextA'));
    for (let i = A.lamp; i < A.last - 1; i++) {
      await press('ArrowRight');
      if (await evaluate(selector => !!document.querySelector(selector), step('label'))) {
        await focus(step('label'));
        await press('Enter');
        assert.equal((await state()).label, true, 'the visible crate label can still be recorded');
        await focus(step('nextA'));
      }
    }
    assert.equal((await state()).label, true, 'synchronized stepping reached the label window');
    await start('A');
    await complete('A', [A.last, B.last]);
    await replay('A', [A.last - 1, B.last - 1], [A.last, B.last]);
    const { synced, label } = await state();
    assert.deepEqual([synced, label], [true, true], 'replay keeps synchronization and the recorded evidence');
    await close();

    await open(A.last - 1, B.first);
    await start('A');
    await press('Tab');
    await press('Tab');
    await expectFocus(step('backB'), 'the user can move to camera B during camera A playback');
    await complete('A', [A.last, B.first], step('backB'));
    await close();

    await open(A.first, B.first);
    await start('B');
    await press('Enter');
    await expectLabels('B');
    await expectFocus(play('B'), 'manually pausing keeps focus on that camera');
    await close();

    await open(A.last - 1, B.first);
    await start('A');
    const beforeHidden = await state();
    await evaluate(() => fixture.hideTab(true));
    await wait('playback stops while the page is hidden', () => evaluate((selector, label) =>
      document.querySelector(selector)?.textContent === label, play('A'), playText));
    assert.deepEqual(await frames(), [A.last - 1, B.first], 'a hidden tab does not advance the recording');
    assert.deepEqual((await state()).actions, beforeHidden.actions, 'the hidden playback tick issues no chapter action');
    await expectLabels('A');
    await expectFocus(play('A'), 'a hidden-tab stop preserves the still-usable playback control');
    await evaluate(() => fixture.hideTab(false));
    await start('A');
    await complete('A', [A.last, B.first]);
    await close();
  } finally {
    web.debugger.detach();
  }
}
