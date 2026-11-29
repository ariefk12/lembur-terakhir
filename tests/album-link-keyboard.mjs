import assert from 'node:assert/strict';
import { once } from 'node:events';

export async function runTest(web, lang) {
  await web.executeJavaScript('window.openFixture()');
  const label = '  Saksi <A> & log  ';
  await web.insertText(label);
  const expected = await web.executeJavaScript(`window.retryLink(${JSON.stringify(label)})`);

  const loaded = once(web, 'did-finish-load');
  web.reload();
  await loaded;
  await web.executeJavaScript(`window.openFixture(${JSON.stringify(expected)})`);

  const draftUrl = new URL(web.getURL());
  draftUrl.searchParams.set('draft', '1');
  await web.loadURL(draftUrl.href);
  await web.executeJavaScript('window.openFixture()');
  const board = (fn, ...args) => web.executeJavaScript(`(${fn})(window.linkDraftFixture, ...${JSON.stringify(args)})`);
  const { first, second, separate, outside } = await board(fixture => {
    const { first, second, separate, outside } = fixture;
    return { first, second, separate, outside };
  });
  const values = () => board(fixture => fixture.values());
  const state = () => board(fixture => fixture.state());
  const attempts = () => board(fixture => fixture.writes());
  const pin = '[data-album-pin="' + separate + '"]', filter = '[data-album-filter]';
  const unavailable = lang === 'en' ? 'Evidence unavailable in this view' : 'Bukti tidak tersedia dalam tampilan ini';
  const unavailableWarning = lang === 'en' ? 'The selected evidence is unavailable in this view. Change the filter or choose another item.'
    : 'Bukti yang dipilih tidak tersedia dalam tampilan ini. Ubah filter atau pilih bukti lain.';
  const saved = lang === 'en' ? 'Evidence connection saved.' : 'Hubungan bukti tersimpan.';
  async function activate(selector) {
    assert.equal(await board((fixture, selector) => {
      const target = fixture.find(selector);
      if (!target?.checkVisibility() || target.disabled) return false;
      const controller = new AbortController(), events = [];
      for (const type of ['keydown', 'keypress', 'keyup', 'click']) {
        document.addEventListener(type, event => events.push({
          type, key: event.key, detail: event.detail, trusted: event.isTrusted, original: event.target === target,
        }), { capture: true, signal: controller.signal });
      }
      fixture.activation = { target, controller, events };
      target.focus({ preventScroll: true });
      return document.activeElement === target;
    }, selector), true, 'the visible control receives focus before Enter');
    // DOM focus can update before the hidden WebContents is ready to route input.
    web.focus();
    assert.equal(await board(fixture => new Promise(resolve => {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        resolve(document.activeElement === fixture.activation.target);
      }));
    })), true, 'the intended control stays focused after the renderer processes focus');
    const enter = { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 };
    // Split Return into key and character events so the button receives its native activation.
    await web.debugger.sendCommand('Input.dispatchKeyEvent', { ...enter, type: 'rawKeyDown' });
    await web.debugger.sendCommand('Input.dispatchKeyEvent', { ...enter, type: 'char', text: '\r', unmodifiedText: '\r' });
    await web.debugger.sendCommand('Input.dispatchKeyEvent', { ...enter, type: 'keyUp' });
    const activation = await board(async (fixture, selector) => {
      const { target, controller, events } = fixture.activation;
      try {
        const deadline = performance.now() + 1000;
        while (target.isConnected && performance.now() < deadline) {
          await new Promise(resolve => setTimeout(resolve, 10));
        }
        const replacement = fixture.find(selector);
        return {
          documentFocused: document.hasFocus(), events,
          replaced: !!replacement && replacement !== target && !target.isConnected,
          focused: document.activeElement === replacement,
        };
      } finally {
        controller.abort();
        delete fixture.activation;
      }
    }, selector);
    const clicks = activation.events.filter(event => event.type === 'click');
    assert.deepEqual(clicks.map(({ detail, trusted, original }) => [detail, trusted, original]), [[0, true, true]],
      'Enter produces one trusted keyboard click on ' + selector + ' ' + JSON.stringify(activation));
    assert.equal(activation.replaced, true, 'the keyboard action rerenders the board');
    assert.equal(activation.focused, true, 'focus returns to the replacement control');
  }
  async function assertUnavailable(pair) {
    assert.deepEqual(await values(), pair, 'unavailable endpoint is retained without substituting a default');
    assert.deepEqual(await board(fixture => fixture.fields().slice(0, 2).map(field => {
      const selected = field.selectedOptions[0];
      return [selected.disabled, selected.textContent];
    })), [[true, unavailable], [false, 'First local item']], 'placeholder describes the unavailable endpoint');
    const before = await attempts();
    assert.equal(await board(fixture => fixture.submit()), unavailableWarning);
    await board((fixture, message) => fixture.checkError(message), unavailableWarning);
    assert.equal(await attempts(), before, 'connecting with an unavailable endpoint performs no write');
    assert.deepEqual((await state()).connections, [], 'unavailable draft creates no connection');
  }

  web.debugger.attach();
  await web.debugger.sendCommand('Emulation.setFocusEmulationEnabled', { enabled: true });
  const unsaved = '  Uncommitted <route> & log  ';
  const pending = [second, first, unsaved];
  await web.insertText(unsaved);
  assert.deepEqual(await values(), pending);
  await activate(pin);
  assert.deepEqual(await values(), pending, 'unpinning a separate card retains the pair and exact label');
  const unpinned = await state();
  assert.equal(unpinned.evidence.find(item => item.id === separate).pinned, false);
  assert.deepEqual(unpinned.connections, [], 'unpinning creates no connection');

  await board(fixture => fixture.block(true));
  const beforeFailure = await attempts();
  await activate(pin);
  assert.equal(await attempts(), beforeFailure + 1, 'the unrelated pin write was actually attempted');
  assert.deepEqual(await state(), unpinned, 'refused pin leaves the saved board intact');
  assert.deepEqual(await values(), pending, 'refused pin keeps the draft');
  await board(fixture => fixture.block(false));
  await activate(pin);
  assert.equal((await state()).evidence.find(item => item.id === separate).pinned, true);
  assert.deepEqual(await values(), pending, 'successful pin keeps the draft');

  const beforeRefresh = await attempts();
  await board(fixture => {
    const label = fixture.fields()[2];
    label.focus();
    label.setSelectionRange(3, 8, 'backward');
    fixture.refresh();
  });
  assert.deepEqual(await values(), pending, 'refresh keeps the draft');
  assert.deepEqual(await board(fixture => {
    const label = fixture.fields()[2];
    return [document.activeElement === label, label.selectionStart, label.selectionEnd, label.selectionDirection];
  }), [true, 3, 8, 'backward'], 'refresh retains label focus and selection');
  assert.equal(await attempts(), beforeRefresh, 'refresh performs no write');

  await activate(filter);
  assert.deepEqual(await values(), pending, 'filter change retains a fully visible pair');
  await activate(filter);
  const crossJourney = [outside, first, unsaved];
  await board((fixture, draft) => fixture.fill(draft), crossJourney);
  await activate(filter);
  await assertUnavailable(crossJourney);
  await activate(filter);
  assert.deepEqual(await values(), crossJourney, 'expanding the filter makes the original pair available again');
  assert.equal(await board(fixture => fixture.fields()[0].selectedOptions[0].disabled), false);

  await board((fixture, id) => {
    if (!fixture.remove(id)) throw Error('Could not remove the synthetic endpoint');
    fixture.refresh();
  }, outside);
  await assertUnavailable(crossJourney);
  await board((fixture, draft) => fixture.fill(draft), pending);
  const defaults = await board(fixture => {
    const available = field => [...field.options].filter(option => !option.disabled);
    const [from, to] = fixture.fields();
    return [available(from)[0].value, available(to)[1].value, ''];
  });
  assert.equal(await board(fixture => fixture.submit()), saved);
  assert.deepEqual(await values(), defaults, 'explicit commit resets the form');
  const committed = (await state()).connections;
  assert.deepEqual(committed.map(({ from, to, label }) => [from, to, label]), [[second, first, unsaved.trim()]]);

  await board(fixture => fixture.fields()[2].focus());
  await web.insertText('Fresh-open draft');
  await board(fixture => { fixture.close(); fixture.openBoard('empty-synthetic-journey'); });
  assert.deepEqual(await values(), defaults, 'reopening starts from a clean draft');
  await activate(filter);
  assert.equal(await board(fixture => fixture.find('.lt21-album-board [role="status"]') === null), true,
    'a clean form has no unavailable-draft warning');
  await activate(filter);
  await board((fixture, draft) => fixture.fill(draft), pending);
  await activate(filter);
  assert.deepEqual(await board(fixture => [
    fixture.find('[data-album-link-form]') === null, fixture.find('.lt21-album-board [role="status"]')?.textContent,
  ]), [true, unavailableWarning], 'a view with too few endpoints explains the unavailable draft');
  await activate(filter);
  assert.deepEqual(await values(), pending, 'returning to enough visible entries restores the whole draft');
  assert.deepEqual((await state()).connections, committed, 'navigation and unfinished edits leave the saved link intact');
  web.debugger.detach();
}
