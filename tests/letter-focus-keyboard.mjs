import assert from 'node:assert/strict';

export async function runTest(web, lang) {
  const evaluate = (fn, ...args) => web.mainFrame.executeJavaScript(`(${fn})(...${JSON.stringify(args)})`, true);
  const keys = { Tab: 9, Enter: 13, Escape: 27 };
  async function press(key, shift = false) {
    const event = { key, code: key, windowsVirtualKeyCode: keys[key], modifiers: shift ? 8 : 0 };
    await web.debugger.sendCommand('Input.dispatchKeyEvent', { ...event, type: 'keyDown', text: key === 'Enter' ? '\r' : '' });
    await web.debugger.sendCommand('Input.dispatchKeyEvent', { ...event, type: 'keyUp' });
  }
  async function expectFocus(selector) {
    const actual = await evaluate(s => document.activeElement.matches(s) ? true : document.activeElement.cloneNode(false).outerHTML, selector);
    assert.equal(actual, true, 'Expected focus on ' + selector + ', got ' + actual);
  }
  async function tabTo(selector, shift = false) {
    for (let i = 0; i < 18 && !await evaluate(s => document.activeElement.matches(s), selector); i++) await press('Tab', shift);
    await expectFocus(selector);
  }
  const text = selector => evaluate(s => document.querySelector(s)?.innerText, selector);
  const close = '[data-letter-close]', verify = '[data-letter-verify]', flip = '[data-letter-flip]', hint = '[data-letter-hint]';
  const en = lang === 'en';
  await evaluate(() => window.prepareLetter());
  assert.equal(await evaluate(() => document.documentElement.lang), lang);
  web.debugger.attach();
  try {
    await web.debugger.sendCommand('Emulation.setFocusEmulationEnabled', { enabled: true });
    await tabTo('#opener');
    await press('Enter');
    await expectFocus(close);
    await tabTo(verify, true);
    await press('Enter');
    assert.equal(await evaluate(() => letter.state.solved), false);
    await expectFocus(verify);
    assert.match(await text('[role="status"]'), en ? /^Cap and fold are not connected/ : /^Cap dan lipatan belum tersambung/);

    await press('Tab');
    await expectFocus(hint);
    await press('Enter');
    await expectFocus(hint);
    assert.equal(await evaluate(() => letter.state.hints), 1);
    assert.match(await text('[role="status"]'), en ? /^Match letters/ : /^Cocokkan huruf/);

    const rotate = '[data-letter-rotate="-1"]';
    await tabTo(rotate, true);
    await press('Enter');
    await expectFocus(rotate);
    await tabTo(verify);
    await press('Enter');
    assert.deepEqual(await evaluate(() => [letter.state.solved, letter.state.read]), [true, false]);
    assert.equal(await evaluate(s => !!document.querySelector(s), verify), false);
    await expectFocus(flip);
    assert.equal(await text(flip), en ? 'Turn around and read the recipient' : 'Balik dan baca penerima');

    await press('Enter');
    await expectFocus(flip);
    assert.deepEqual(await evaluate(() => [letter.state.face, letter.state.read, letter.reveals]), ['back', true, 1]);
    assert.match(await text('.lt24-letter-back'), en ? /^To Laras’s family/ : /^Untuk keluarga Laras/);
    assert.equal(await text(flip), en ? 'Look at the front' : 'Lihat sisi depan');
    await press('Enter');
    await expectFocus(flip);
    assert.deepEqual(await evaluate(() => [letter.state.face, letter.state.read, !!document.querySelector('.lt24-letter-complete')]), ['front', true, true]);
    await press('Enter');
    await expectFocus(flip);
    assert.equal(await evaluate(() => letter.reveals), 1);

    await press('Escape');
    await expectFocus('#opener');
    await press('Enter');
    await expectFocus(close);
    await press('Enter');
    await expectFocus('#opener');
    assert.deepEqual(await evaluate(() => letter.modalChanges), [true, false, true, false]);
    assert.equal(await evaluate(() => !!document.querySelector('[role="dialog"]')), false);
  } finally {
    web.debugger.detach();
  }
}
