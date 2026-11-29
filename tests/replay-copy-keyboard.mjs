import assert from 'node:assert/strict';

export async function runTest(web, lang) {
  const evaluate = (fn, ...args) => web.mainFrame.executeJavaScript(`(${fn})(...${JSON.stringify(args)})`, true);
  const copy = '[data-replay-copy]', share = '[data-replay-share]', seed = '[data-replay-seed]';
  const chapter = '[data-replay-chapter]', difficulty = '[data-replay-difficulty]';
  const importField = '[data-replay-import]', readConfig = '[data-replay-parse]';
  const modifier = '[data-replay-mod][value="limited_supplies"]';
  const idle = lang === 'en' ? 'Copy challenge link' : 'Salin tautan tantangan';
  const copied = lang === 'en' ? 'Link copied' : 'Tautan tersalin';
  const manual = lang === 'en' ? 'Select and copy the link below' : 'Pilih dan salin tautan di bawah';
  const keys = { Enter: 13, Escape: 27, Tab: 9, Space: 32 };
  async function press(code, shift = false) {
    const key = code === 'Space' ? ' ' : code;
    const event = { key, code, windowsVirtualKeyCode: keys[code], modifiers: shift ? 8 : 0 };
    await web.debugger.sendCommand('Input.dispatchKeyEvent', { ...event, type: 'keyDown', text: code === 'Enter' ? '\r' : code === 'Space' ? ' ' : '' });
    await web.debugger.sendCommand('Input.dispatchKeyEvent', { ...event, type: 'keyUp' });
  }
  const focus = selector => evaluate(s => {
    const element = document.querySelector(s);
    if (!element) throw Error('Missing control ' + s + ' at ' + location.href + ', focused ' + document.activeElement.outerHTML.slice(0, 120));
    element.focus();
  }, selector);
  async function chooseOption(selector, value) {
    const key = await evaluate((s, value) => document.querySelector(s).querySelector('option[value="' + value + '"]').text[0].toLowerCase(), selector, value);
    const event = { key, code: 'Key' + key.toUpperCase(), windowsVirtualKeyCode: key.toUpperCase().charCodeAt(0) };
    await web.debugger.sendCommand('Input.dispatchKeyEvent', { ...event, type: 'keyDown', text: key });
    await web.debugger.sendCommand('Input.dispatchKeyEvent', { ...event, type: 'keyUp' });
    assert.equal(await evaluate(s => document.querySelector(s).value, selector), value, 'selected option by typing');
  }
  async function activate(selector) { await focus(selector); await press('Enter'); }
  async function type(selector, value) {
    await evaluate(s => { const field = document.querySelector(s); field.focus(); field.select(); }, selector);
    await web.insertText(value);
  }
  const url = (...args) => evaluate((...values) => fixture.url(...values), ...args);
  async function begin(expectedUrl) {
    const i = await evaluate(() => fixture.requests.length);
    await activate(copy);
    assert.equal(await evaluate(i => fixture.requests[i]?.url, i), expectedUrl, 'clipboard receives current URL');
    return i;
  }
  const settle = (i, ok) => evaluate((i, ok) => {
    const request = fixture.requests[i];
    if (ok) request.resolve(); else request.reject(new DOMException('Synthetic denial', 'NotAllowedError'));
  }, i, ok);
  async function check(expectedUrl, label, selector, fullySelected = false) {
    const state = await evaluate((copy, share, selector) => {
      const field = document.querySelector(share);
      return { url: field.value, label: document.querySelector(copy).innerText, focused: document.activeElement.matches(selector),
        selected: field.value.slice(field.selectionStart, field.selectionEnd) };
    }, copy, share, selector);
    assert.equal(state.url, expectedUrl, 'URL displayed on the board');
    assert.equal(state.label, label, 'localized copy feedback');
    assert.equal(state.focused, true, 'focus should be on ' + selector);
    if (fullySelected) assert.equal(state.selected, expectedUrl, 'whole current URL selected for manual copy');
  }
  const feedback = () => evaluate(() => {
    const status = document.querySelector('[data-replay-import-status]');
    return [status.textContent, status === fixture.importStatus, status.getAttribute('role')];
  });
  const form = () => evaluate(() => [
    document.querySelector('[data-replay-chapter]').value, document.querySelector('[data-replay-difficulty]').value,
    document.querySelector('[data-replay-seed]').value, [...document.querySelectorAll('[data-replay-mod]:checked')].map(rule => rule.value),
    document.querySelector('[data-replay-start]').disabled,
  ]);
  const saved = () => evaluate(() => JSON.stringify(fixture.progress()));

  await evaluate(() => window.prepareReplay());
  web.debugger.attach();
  const network = offline => web.debugger.sendCommand('Network.emulateNetworkConditions', {
    offline, latency: 0, downloadThroughput: -1, uploadThroughput: -1,
  });
  try {
    await web.debugger.sendCommand('Emulation.setFocusEmulationEnabled', { enabled: true });
    await network(true);
    assert.deepEqual(await evaluate(() => [document.documentElement.lang, navigator.onLine]), [lang, false]);
    await activate('#opener');
    const old = await url('OLD-SYNTHETIC'), edited = await url('NEW-SYNTHETIC');
    const first = await begin(old);
    await type(seed, 'NEW-SYNTHETIC');
    await press('Tab');
    await settle(first, false);
    assert.deepEqual(await evaluate(() => [
      fixture.decodeReplayConfig(document.querySelector('[data-replay-share]').value).seed,
      document.activeElement.hasAttribute('data-replay-mod'),
    ]), ['NEW-SYNTHETIC', true], 'late denial after seed edit and Tab');
    await check(edited, idle, modifier);

    const sameUrl = await begin(edited);
    await type(seed, 'new-synthetic'); // Normalizes to the same URL while the player is typing.
    await settle(sameUrl, false);
    await check(edited, idle, seed);
    const editing = await begin(edited);
    await type(seed, 'TYPING-SYNTHETIC');
    await settle(editing, true);
    await check(await url('TYPING-SYNTHETIC'), idle, seed);
    await press('Tab');

    let current = await url('TYPING-SYNTHETIC');
    for (const [control, option, next, ok] of [
      ['[data-replay-difficulty]', 'hard', await url('TYPING-SYNTHETIC', 'hard'), false],
      ['[data-replay-chapter]', 'basement', await url('TYPING-SYNTHETIC', 'hard', 'basement'), true],
      [modifier, null, await url('TYPING-SYNTHETIC', 'hard', 'basement', ['limited_supplies']), false],
    ]) {
      const pending = await begin(current);
      await focus(control);
      if (option) await chooseOption(control, option); else await press('Space');
      await settle(pending, ok);
      await check(next, idle, control);
      current = next;
    }

    // Reverse completion order on the very same URL in both directions.
    const olderDenied = await begin(current), newerOK = await begin(current);
    await settle(newerOK, true);
    await settle(olderDenied, false);
    await check(current, copied, copy);
    const olderOK = await begin(current), newerDenied = await begin(current);
    await settle(newerDenied, false);
    await check(current, manual, share, true);
    await settle(olderOK, true);
    await check(current, manual, share, true);
    await press('Tab', true);
    assert.equal(await evaluate(s => document.activeElement.matches(s), copy), true, 'Shift+Tab returns to Copy');
    const retry = await begin(current);
    await settle(retry, true);
    await check(current, copied, copy);
    await type(seed, 'AFTER-COPY');
    current = await url('AFTER-COPY', 'hard', 'basement', ['limited_supplies']);
    await check(current, idle, seed);

    // Import through the normal Read configuration button while an older copy is pending.
    const beforeImports = await saved();
    await evaluate(() => { fixture.importStatus = document.querySelector('[data-replay-import-status]'); });
    const imported = await url('IMPORTED-SYNTHETIC', 'hard', 'office', ['limited_supplies']);
    const beforeParse = await begin(current);
    await type(importField, imported);
    await activate(readConfig);
    await settle(beforeParse, false);
    const applied = lang === 'en' ? 'Configuration applied. Zero Hour Complex · Seed IMPORTED-SYNTHETIC · Hard · Limited set.' :
      'Konfigurasi diterapkan. Kompleks Jam Nol · Seed IMPORTED-SYNTHETIC · Sulit · Perlengkapan terbatas.';
    assert.deepEqual(await feedback(), [applied, true, 'status'], 'a successful import updates the existing live region');
    assert.deepEqual(await form(), ['office', 'hard', 'IMPORTED-SYNTHETIC', ['limited_supplies'], false]);
    await check(imported, idle, chapter);
    await press('Tab');
    assert.equal(await evaluate(s => document.activeElement.matches(s), difficulty), true, 'Tab continues reviewing the applied settings');

    const invalid = 'LT22.FICTIONAL-INVALID';
    await type(importField, invalid);
    await activate(readConfig);
    assert.equal(await evaluate(s => document.activeElement.matches(s) && document.activeElement.value === 'LT22.FICTIONAL-INVALID', importField),
      true, 'invalid input stays editable with the original text');
    assert.match((await feedback())[0], lang === 'en' ? /^Invalid code/ : /^Kode tidak valid/);
    assert.deepEqual(await form(), ['office', 'hard', 'IMPORTED-SYNTHETIC', ['limited_supplies'], false]);

    const locked = await url('KANTOR-SYNTHETIC', 'story', 'basement');
    await type(importField, new URL(locked).searchParams.get('replay'));
    await activate(readConfig);
    const lockedFeedback = lang === 'en' ? 'Configuration applied. B2 Basement Archive · Seed KANTOR-SYNTHETIC · Story. This chapter is still locked. Reach it in the main story to unlock it.' :
      'Konfigurasi diterapkan. Arsip Basement B2 · Seed KANTOR-SYNTHETIC · Cerita. Bab ini masih terkunci. Capai lokasinya dalam episode utama dahulu.';
    assert.deepEqual(await feedback(), [lockedFeedback, true, 'status'], 'a valid locked import is applied for review and explains the lock');
    assert.deepEqual(await form(), ['basement', 'story', 'KANTOR-SYNTHETIC', [], true], 'a read configuration cannot unlock its chapter');
    await check(locked, idle, chapter);
    await type(seed, 'REVIEW-EDIT');
    assert.equal((await feedback())[0], '', 'manual editing clears outdated import feedback');

    await type(importField, imported);
    await activate(readConfig);
    assert.deepEqual(await feedback(), [applied, true, 'status'], 'another successful import updates the same region');
    assert.deepEqual(await form(), ['office', 'hard', 'IMPORTED-SYNTHETIC', ['limited_supplies'], false]);
    await check(imported, idle, chapter);
    assert.equal(await saved() === beforeImports, true, 'valid, invalid and locked imports preserve every saved byte');
    assert.deepEqual(await evaluate(() => fixture.started), [], 'reading configuration never starts a challenge');
    for (const ok of [false, true]) {
      const pending = await begin(ok ? old : imported);
      await press('Escape');
      assert.equal(await evaluate(() => document.activeElement.id), 'opener');
      await press('Enter');
      await settle(pending, ok);
      await check(old, idle, '[data-replay-close]');
    }
    const beforeStart = await begin(old);
    await activate('[data-replay-start]');
    await settle(beforeStart, false);
    assert.deepEqual(await evaluate(() => [document.activeElement.id, !!document.querySelector('#lt22-replay'), fixture.started]), ['opener', false, ['OLD-SYNTHETIC']]);
    return 'Keyboard import reports the applied configuration, preserves locks and saved progress, and supports retries in the same dialog.';
  } finally {
    await network(false);
    web.debugger.detach();
  }
}
