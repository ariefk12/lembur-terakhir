import assert from 'node:assert/strict';

export async function runTest(web, lang) {
  const evaluate = (fn, ...args) => web.mainFrame.executeJavaScript(`(${fn})(...${JSON.stringify(args)})`, true);
  const keys = { Enter: 13, Space: 32, Escape: 27, Tab: 9 };
  async function press(code) {
    const event = { code, key: code === 'Space' ? ' ' : code, windowsVirtualKeyCode: keys[code] };
    await web.debugger.sendCommand('Input.dispatchKeyEvent', { ...event, type: 'keyDown', text: code === 'Enter' ? '\r' : code === 'Space' ? ' ' : '' });
    await web.debugger.sendCommand('Input.dispatchKeyEvent', { ...event, type: 'keyUp' });
  }
  async function expectFocus(selector) {
    const actual = await evaluate(s => document.activeElement.matches(s) ? true : document.activeElement.cloneNode(false).outerHTML, selector);
    assert.equal(actual, true, 'Expected focus on ' + selector + ', got ' + actual);
  }
  const progress = () => evaluate(() => fixture.progress());
  const scores = () => evaluate(() => fixture.scores());
  const exit = '[data-replay-exit]', again = '[data-replay-again]', en = lang === 'en';
  await evaluate(() => window.prepareResult());
  assert.equal(await evaluate(() => document.documentElement.lang), lang);
  const original = await progress(), oldScores = await scores(), id = await evaluate(() => fixture.runId);
  assert.equal(oldScores.length, 1);
  web.debugger.attach();
  try {
    await web.debugger.sendCommand('Emulation.setFocusEmulationEnabled', { enabled: true });
    await press('Tab');
    await expectFocus('#opener');
    const calls = [];
    for (const key of ['Enter', 'Space', 'Escape']) {
      await press('Enter');
      assert.deepEqual(await evaluate(() => fixture.outcome()), [false, null, false, calls.length + 1], 'valid run with a rejected score write');
      await expectFocus(exit);
      assert.deepEqual(await evaluate(() => [...document.querySelectorAll('[role="dialog"] button')].map(b => b.innerText)),
        [en ? 'Return to menu' : 'Kembali ke menu']);
      const message = await evaluate(() => document.querySelector('[role="dialog"] p').innerText);
      assert.equal(message, en ? 'The score is not saved yet; resolution can be tried again.' : 'Skor belum tersimpan; penyelesaian dapat dicoba lagi.');
      await press(key);
      await expectFocus('#opener');
      calls.push('exit');
      assert.deepEqual(await evaluate(() => fixture.calls), calls, key + ' exits exactly once');
      assert.equal(await evaluate(() => !!document.querySelector('[role="dialog"]')), false);
      assert.deepEqual(await progress(), original, 'saved slot bytes survive failure and dismissal');
      assert.deepEqual(await scores(), oldScores, 'prior score survives');
    }

    await evaluate(() => fixture.unblock());
    await press('Enter');
    assert.deepEqual(await evaluate(() => fixture.outcome()), [true, id, true, 3], 'same checkpoint finishes after storage recovers');
    await expectFocus(again);
    assert.equal(await evaluate(() => document.querySelector('[role="dialog"] h2').innerText), en ? 'Challenge complete' : 'Tantangan selesai');
    const saved = await scores();
    assert.deepEqual(saved.filter(s => s.runId === id).map(s => [s.config.seed, s.elapsed]), [['RETRY-SYNTHETIC', 123]]);
    assert.deepEqual(saved.filter(s => s.runId !== id), oldScores);
    assert.equal(await evaluate(() => document.querySelector('.lt22-replay-score').innerText), saved.find(s => s.runId === id).score.toLocaleString('id-ID'));
    await press('Space');
    await expectFocus('#opener');
    calls.push('RETRY-SYNTHETIC');
    assert.deepEqual(await evaluate(() => fixture.calls), calls, 'repeat starts the same challenge exactly once');
    await press('Enter');
    await expectFocus(again);
    await press('Tab');
    await expectFocus(exit);
    await press('Enter');
    await expectFocus('#opener');
    calls.push('exit');
    assert.deepEqual(await evaluate(() => fixture.calls), calls, 'successful result exits exactly once');
    assert.deepEqual(await scores(), saved, 'repeated completion keeps one score per run');
  } finally {
    web.debugger.detach();
  }
}
