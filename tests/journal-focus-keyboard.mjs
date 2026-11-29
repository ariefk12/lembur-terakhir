import assert from 'node:assert/strict';

export async function runTest(web, lang) {
  const evaluate = (fn, ...args) => web.mainFrame.executeJavaScript(`(${fn})(...${JSON.stringify(args)})`, true);
  const keys = { Tab: 9, Enter: 13, Escape: 27, ArrowRight: 39, Home: 36, End: 35 };
  async function press(key, shift = false) {
    const event = { key, code: key, windowsVirtualKeyCode: keys[key], modifiers: shift ? 8 : 0 };
    await web.debugger.sendCommand('Input.dispatchKeyEvent', { ...event, type: 'keyDown', text: key === 'Enter' ? '\r' : '' });
    await web.debugger.sendCommand('Input.dispatchKeyEvent', { ...event, type: 'keyUp' });
  }
  const focused = selector => evaluate(s => document.activeElement.matches(s), selector);
  async function expectFocus(selector, label) {
    const actual = await evaluate(s => document.activeElement.matches(s) ? true : document.activeElement.cloneNode(false).outerHTML, selector);
    assert.equal(actual, true, label + ' expected ' + selector + ', saw ' + actual);
  }
  async function tabTo(selector) {
    for (let i = 0; i < 16 && !await focused(selector); i++) await press('Tab');
    await expectFocus(selector, 'Tab navigation');
  }
  const tab = id => '[data-journal-tab="' + id + '"][aria-selected="true"]';
  const team = '[data-journal-navigate="team"]';
  const memo = '[data-journal-note="memo"] > summary';
  const log = `[data-journal-note='log["2"]'] > summary`;
  const refresh = () => evaluate(() => fixture.refresh());

  await evaluate(async () => { window.fixture = await window.createJournalFixture(); });
  web.debugger.attach();
  try {
    await web.debugger.sendCommand('Emulation.setFocusEmulationEnabled', { enabled: true });
    await tabTo('#opener');
    await press('Enter');
    await expectFocus(tab('summary'), 'opened journal');
    await tabTo(team);
    await refresh();
    await expectFocus(team, 'wallet-only refresh');
    assert.match(await evaluate(() => document.querySelector('#lt-journal-meta').textContent), /Rp 102\b/);
    await press('Enter');
    await expectFocus('#opener', 'navigation returns focus to journal opener');
    assert.deepEqual(await evaluate(() => fixture.calls), ['open', 'close', 'team']);

    await press('Enter');
    for (const name of ['ghosts', 'messages', 'fair', 'kite']) {
      const shortcut = '[data-journal-' + name + ']';
      await tabTo(shortcut);
      await refresh();
      await expectFocus(shortcut, name + ' still available');
    }
    await press('Tab', true);
    await expectFocus('[data-journal-fair]', 'back to conditional shortcut');
    await evaluate(() => { fixture.model.fair = false; fixture.refresh(); });
    await expectFocus(tab('summary'), 'removed shortcut');
    await press('ArrowRight');
    await expectFocus(tab('notes'), 'keyboard tab switch');
    await tabTo(memo);
    assert.equal(await evaluate(() => document.activeElement.textContent), lang === 'en' ? 'Read note' : 'Baca catatan');
    await press('Enter');
    await tabTo(log);
    await press('Enter');
    const [before, after] = await evaluate(async () => {
      const panel = document.querySelector('#lt-journal-content');
      panel.scrollTop = 90;
      const before = panel.scrollTop;
      fixture.model.notes.reverse();
      fixture.refresh();
      await new Promise(requestAnimationFrame);
      return [before, panel.scrollTop];
    });
    assert.ok(before > 0, 'panel was scrolled');
    assert.equal(after, before, 'scroll position after refresh');
    await expectFocus(log, 'same note after reordering');
    assert.equal(await evaluate(() => document.querySelectorAll('[data-journal-note][open]').length), 2);
    await press('Enter');
    assert.equal(await evaluate(() => document.activeElement.parentElement.open), false, 'focused disclosure still toggles');
    await evaluate(() => { fixture.model.notes.shift(); fixture.refresh(); });
    await expectFocus(tab('notes'), 'removed note');
    assert.equal(await evaluate(() => document.querySelector('[data-journal-note="memo"]').open), true);
    await press('End');
    await expectFocus(tab('crew'), 'End selects last tab');
    await press('Home');
    await expectFocus(tab('summary'), 'Home selects first tab');
    await press('Tab', true);
    await refresh();
    await expectFocus('[data-journal-close]', 'refresh while Close has focus');
    await press('Escape');
    await expectFocus('#opener', 'dismissal restores original focus');
    assert.deepEqual(await evaluate(() => fixture.calls), ['open', 'close', 'team', 'open', 'close']);
  } finally {
    web.debugger.detach();
  }
}
