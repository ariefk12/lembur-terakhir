import assert from 'node:assert/strict';

export async function runTest(web, lang) {
  const evaluate = (fn, ...args) => web.mainFrame.executeJavaScript(`(${fn})(...${JSON.stringify(args)})`, true);
  const focus = (selector, inGame = false) => evaluate((s, inGame) => {
    const doc = inGame ? window.homeGame.frame.contentDocument : document;
    const control = doc.querySelector(s);
    if (!control) throw Error('Control unavailable: ' + s);
    control.focus();
  }, selector, inGame);
  async function expectFocus(selector, label) {
    const actual = await evaluate(s => document.activeElement.matches(s) ? true : document.activeElement.outerHTML.slice(0, 100), selector);
    assert.equal(actual, true, label + ' expected ' + selector + ', saw ' + actual);
  }
  async function prepareInput() {
    web.focus();
    await evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  }
  async function sendKey(key, type, autoRepeat = false) {
    const code = key === ' ' ? 'Space' : key;
    const text = type === 'keyDown' ? { Enter: '\r', Space: ' ' }[code] : undefined;
    await web.debugger.sendCommand('Input.dispatchKeyEvent', {
      type, key, code, windowsVirtualKeyCode: { Tab: 9, Enter: 13, Escape: 27, Space: 32 }[code],
      autoRepeat, text, unmodifiedText: text,
    });
  }
  async function press(key, repeat = false) {
    await prepareInput();
    await sendKey(key, 'keyDown');
    if (repeat) await sendKey(key, 'keyDown', true);
    await sendKey(key, 'keyUp');
  }
  const seed = () => evaluate(() => { fixture.write(90); fixture.write(80); });
  const snapshot = () => evaluate(() => [fixture.store.contents(2), fixture.calls.length]);
  async function openReview(action, moveToCancel = true) {
    await focus(`[data-slot-${action}="2"]`);
    await press('Enter');
    await expectFocus('[data-slot-confirm]', 'opened warning');
    if (!moveToCancel) return;
    await press('Tab');
    await expectFocus('[data-slot-cancel]', 'native Tab to Cancel');
    assert.equal(await evaluate(() => document.activeElement.textContent), lang === 'id' ? 'Batal' : 'Cancel');
  }
  async function cancel(expected) {
    const before = await snapshot();
    await evaluate(() => { window.trustedCancel = false; });
    await press('Enter');
    assert.deepEqual(await snapshot(), before, 'cancel changed the slot or invoked a callback');
    assert.deepEqual(await evaluate(() => [fixture.ui.isOpen(), !!document.querySelector('[data-slot-confirm]'), window.trustedCancel]), [true, false, true]);
    await expectFocus(expected, 'cancel destination');
  }
  async function escapeReview(expected, repeat = false) {
    const before = await snapshot();
    await evaluate(() => { window.escapeEvents = []; });
    await press('Escape', repeat);
    assert.deepEqual(await snapshot(), before, 'Escape changed the slot or invoked a callback');
    assert.deepEqual(await evaluate(() => window.escapeEvents), repeat ? [[true, false], [true, true]] : [[true, false]],
      'browser delivered trusted Escape keydowns with the expected repeat flag');
    assert.deepEqual(await evaluate(() => [fixture.ui.isOpen(), !!document.querySelector('[data-slot-confirm]')]), [true, false],
      'Escape cancels only the pending review, even when held');
    await expectFocus(expected, 'Escape destination');
  }
  async function checkHeldConfirmation() {
    async function expectUnchanged([before, beforeCount], label) {
      const [after, count] = await snapshot();
      assert.deepEqual([after.primary === before.primary, after.backup === before.backup, count], [true, true, beforeCount], label);
    }
    async function expectApplied(action, [before, beforeCount]) {
      const [after, count] = await snapshot();
      const expectedBytes = action === 'new' ? null : before.backup;
      assert.deepEqual([after.primary === expectedBytes, after.backup === expectedBytes, count], [true, true, beforeCount + 1],
        `explicit ${action} applied the expected save bytes exactly once`);
      await expectFocus('[data-slot-open]', 'confirmation returned focus to the fixture opener');
    }
    for (const action of ['new', 'recover']) {
      const origin = `[data-slot-${action}="2"]`;
      for (const key of ['Enter', ' ']) {
        const label = key === ' ' ? 'Space' : key;
        await seed();
        const before = await snapshot();
        await press('Enter');
        await focus(origin);
        await prepareInput();
        await evaluate(() => { window.activationKeys = []; });
        await sendKey(key, 'keyDown');
        await expectFocus(key === 'Enter' ? '[data-slot-confirm]' : origin, `${label} uses its native activation timing`);
        await sendKey(key, 'keyDown', true);
        await sendKey(key, 'keyDown', true);
        await sendKey(key, 'keyUp');
        await expectUnchanged(before, `holding ${label} kept both ${action} copies and callback count unchanged`);
        assert.deepEqual(await evaluate(() => window.activationKeys), [[key, true, false], [key, true, true], [key, true, true]],
          `${label} and its repeats reached the browser as trusted keydowns`);
        await expectFocus('[data-slot-confirm]', `holding ${label} leaves the warning pending`);
        await press(key, true);
        await expectApplied(action, before);
      }
      await seed();
      const before = await snapshot();
      await press('Enter');
      await focus(origin);
      await prepareInput();
      await sendKey('Enter', 'keyDown');
      await expectFocus('[data-slot-confirm]', 'warning is open before Escape');
      await press('Escape');
      await sendKey('Enter', 'keyDown', true);
      await sendKey('Enter', 'keyUp');
      assert.equal(await evaluate(() => fixture.ui.isOpen() && !document.querySelector('[data-slot-confirm]')), true,
        'Enter repeats after Escape leave the review canceled');
      await expectFocus(origin, 'Escape returns to the initiating slot');
      await expectUnchanged(before, 'Escape during the hold kept both save copies and callback count unchanged');

      await press('Enter');
      await expectFocus('[data-slot-confirm]', 'fresh Enter can reopen the warning after Escape');
      if (action === 'new') {
        const point = await evaluate(() => {
          const button = document.querySelector('[data-slot-confirm]');
          button.scrollIntoView({ block: 'center' });
          const rect = button.getBoundingClientRect();
          return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
        });
        for (const type of ['mousePressed', 'mouseReleased']) {
          await web.debugger.sendCommand('Input.dispatchMouseEvent', { ...point, type, button: 'left', clickCount: 1 });
        }
      } else {
        await evaluate(() => document.querySelector('[data-slot-confirm]').click());
      }
      await expectApplied(action, before);
    }
  }
  async function checkHomeDismissal() {
    await evaluate(async lang => {
      const { mountSlotGameFixture } = await import('/tests/save-slot-preparation.js');
      window.homeGame = await mountSlotGameFixture(lang);
    }, lang);
    try {
      const opener = '#lt-home-saves [data-slot-open]';
      const inGame = selector => evaluate(s => !!homeGame.find(s), selector);
      const saveBytes = () => evaluate(() => [homeGame.snapshot(1), homeGame.snapshot(2)]);
      const before = await saveBytes();
      assert.equal(await evaluate(() => homeGame.frame.contentDocument.documentElement.lang), lang);
      await focus('#lt-home-saves summary', true);
      await press('Enter');
      assert.equal(await inGame('#lt-home-saves[open]'), true, 'Enter expands the real Home save disclosure');
      await focus(opener, true);
      for (const afterWarning of [true, false]) {
        for (const closeKey of ['Escape', 'Enter']) {
          await press('Enter', true);
          assert.equal(await inGame('#lt21-save-slots'), true, 'Enter on the Home opener shows the chooser');
          if (afterWarning) {
            await focus('[data-slot-new="2"]', true);
            await press('Enter', true);
            assert.equal(await inGame('[data-slot-confirm]'), true, 'occupied slot shows the warning');
            await press('Escape');
            assert.deepEqual(await evaluate(() => [!!homeGame.find('[data-slot-confirm]'),
              homeGame.frame.contentDocument.activeElement.matches('[data-slot-new="2"]')]), [false, true]);
          }
          if (closeKey === 'Enter') await focus('[data-slots-close]', true);
          await press(closeKey, closeKey === 'Enter');
          const actual = await evaluate(s => {
            const active = homeGame.frame.contentDocument.activeElement;
            return [!!homeGame.find('#lt21-save-slots'), !!homeGame.find('#lt-home-saves[open]'),
              !!homeGame.find(s)?.checkVisibility(), active.matches(s) ? 'Manage slots' : active.tagName];
          }, opener);
          assert.deepEqual(actual, [false, true, true, 'Manage slots'], `${closeKey} restores ordinary Home (warning: ${afterWarning})`);
          assert.deepEqual(await saveBytes(), before, 'Home dismissal preserves the checkpoint copies and reward data');
        }
      }
      await press('Enter');
      await focus('[data-slot-select="2"]', true);
      await press('Enter');
      assert.equal(await evaluate(async () => {
        await homeGame.visible('#lt-session-resume');
        const { SaveSlotStore } = await import('/src/save-slots.ts');
        return new SaveSlotStore(homeGame.storage).activeId;
      }), 2, 'choosing Continue still loads the selected slot into Pause');
      await evaluate(async () => {
        const { checkpoint } = await import('/tests/checkpoint-fixture.js');
        homeGame.write(1, checkpoint(101));
      });
      await focus('#lt-session-modal [data-slots-manage]', true);
      await press('Enter', true);
      assert.equal(await inGame('#lt21-save-slots'), true, 'holding Enter on Pause opens the chooser once');
      const beforeRecovery = await saveBytes();
      await focus('[data-slot-recover="1"]', true);
      await press('Enter', true);
      assert.equal(await inGame('[data-slot-confirm]'), true, 'holding Enter on Pause leaves its recovery warning pending');
      await press('Escape');
      await press('Escape');
      assert.equal(await evaluate(async () => !!await homeGame.visible('#lt-session-resume')), true, 'canceling recovery returns to Pause');
      assert.deepEqual(await saveBytes(), beforeRecovery, 'held Enter and Escape in Pause preserved both save copies and rewards');
    } finally {
      await evaluate(() => { window.homeGame.dispose(); delete window.homeGame; });
    }
  }

  await evaluate(async () => {
    window.fixture = await window.createSlotFixture();
    document.addEventListener('click', e => {
      if (e.target.closest('[data-slot-cancel]')) window.trustedCancel = e.isTrusted && e.detail === 0;
    }, true);
    window.addEventListener('keydown', e => {
      if (e.key === 'Escape') window.escapeEvents?.push([e.isTrusted, e.repeat]);
      if (e.key === 'Enter' || e.key === ' ') window.activationKeys?.push([e.key, e.isTrusted, e.repeat]);
    }, true);
    fixture.write(90); fixture.write(80);
    fixture.ui.mountHome(document.querySelector('#ui-root'));
    document.querySelector('[data-slot-open]').focus();
  });
  web.debugger.attach();
  try {
    await web.debugger.sendCommand('Emulation.setFocusEmulationEnabled', { enabled: true });
    await press('Enter');
    for (const action of ['new', 'recover']) {
      await seed();
      await openReview(action);
      await cancel(`[data-slot-${action}="2"]`);
      await openReview(action, false);
      await escapeReview(`[data-slot-${action}="2"]`, true);
      const beforeClose = await snapshot();
      await press('Escape');
      assert.equal(await evaluate(() => fixture.ui.isOpen()), false, 'a separate Escape closes the chooser');
      assert.deepEqual(await snapshot(), beforeClose, 'closing the chooser changed the save');
      await expectFocus('[data-slot-open]', 'chooser Escape restores the Home opener');
      await press('Enter');
    }
    for (const cancelReview of [cancel, escapeReview]) {
      await seed();
      await evaluate(() => fixture.ui.refresh());
      await openReview('recover');
      await evaluate(async () => {
        const { slotStorageKey } = await import('/src/save-slots.ts');
        fixture.peerStorage.removeItem(slotStorageKey(2, true));
      });
      await cancelReview('[data-slot="2"] h3');
      await press('Tab');
      await expectFocus('[data-slot-select="2"]', 'next action after fallback');
    }

    await seed();
    await openReview('new');
    assert.equal(await evaluate(() => {
      const before = document.activeElement;
      fixture.write(60, 3);
      fixture.ui.refresh();
      return document.activeElement === before;
    }), true, 'unrelated slot update replaced the focused Cancel button');
    await expectFocus('[data-slot-cancel]', 'refresh while reviewing');
    await cancel('[data-slot-new="2"]');
    await focus('[data-slot-new="3"]');
    await evaluate(() => { fixture.write(60, 1); fixture.ui.refresh(); });
    await expectFocus('[data-slot-new="3"]', 'refresh on another slot');
    assert.equal(await evaluate(() => {
      const before = document.activeElement;
      fixture.write(65, 3); // A recovery button appears beside the focused New button.
      fixture.ui.refresh();
      return document.activeElement === before;
    }), true, 'adding another action displaced focus');
    await focus('[data-slots-close]');
    await evaluate(() => fixture.ui.refresh());
    await expectFocus('[data-slots-close]', 'refresh outside the redrawn list');
    await openReview('new', false);
    const beforeClose = await snapshot();
    await focus('[data-slots-close]');
    await press('Enter');
    assert.equal(await evaluate(() => fixture.ui.isOpen()), false, 'Close button dismisses the chooser during review');
    assert.deepEqual(await snapshot(), beforeClose, 'Close button changed the save');
    await expectFocus('[data-slot-open]', 'Close button restores the Home opener');

    for (const cancelReview of [cancel, escapeReview]) {
      await seed();
      await evaluate(() => { fixture.ui.close(); fixture.ui.open('load'); });
      await openReview('recover');
      await evaluate(() => { fixture.peer.clear(2); });
      await cancelReview('[data-slots-close]');
    }
    await evaluate(() => { fixture.ui.close(); fixture.ui.mountHome(document.querySelector('#ui-root')); });
    await focus('[data-slot-open]');
    await evaluate(() => { fixture.peer.clear(3); fixture.ui.refresh(); });
    await expectFocus('[data-slot-open]', 'Home summary refresh');
    assert.equal(await evaluate(() => fixture.calls.length), 0);
    await checkHeldConfirmation();
    await checkHomeDismissal();
  } finally {
    web.debugger.detach();
  }
  return 'Held Enter and Space preserve both save copies for overwrite and recovery. Fresh actions, pointer and click activation, Escape, and real Home and Pause are covered.';
}
