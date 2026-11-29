import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { app, BrowserWindow } from 'electron';
import { createServer } from 'vite';

const profile = mkdtempSync(join(tmpdir(), 'lembur-chapter-picker-'));
app.setPath('userData', profile);
app.on('window-all-closed', () => {});

async function check(origin, lang) {
  const win = new BrowserWindow({ show: false, width: 1080, height: 720, webPreferences: {
    partition: `chapter-picker-${lang}`, backgroundThrottling: false,
  } });
  const web = win.webContents;
  web.setAudioMuted(true);
  web.session.webRequest.onBeforeRequest(({ url }, done) => {
    done({ cancel: /^https?:/.test(url) && new URL(url).origin !== origin });
  });
  const evaluate = (fn, ...args) => web.mainFrame.executeJavaScript(`(${fn})(...${JSON.stringify(args)})`, true);
  const send = (method, args) => web.debugger.sendCommand(method, args);
  const english = lang === 'en';
  const search = '[data-chapter-search]', filter = '[data-chapter-filter]';
  const transit = 'lt65-transit-open';
  const matching = english ? 'Sample Transit Room' : 'Ruang Transit Sampel';
  const resultText = count => count === 0 ? (english ? 'No matching chapters.' : 'Tidak ada bab yang cocok.')
    : english ? `${count} matching ${count === 1 ? 'chapter' : 'chapters'}.` : `${count} bab ditemukan.`;
  const observations = [];

  async function wait(label, probe) {
    const until = Date.now() + 12_000;
    do {
      const result = await probe();
      if (result) return result;
      await delay(25);
    } while (Date.now() < until);
    throw Error('Timed out waiting for ' + label);
  }
  const visible = selector => wait(selector, () => evaluate(s => document.querySelector(s)?.checkVisibility(), selector));
  async function focus(selector, select = false) {
    await visible(selector);
    assert.equal(await evaluate((s, select) => {
      const control = document.querySelector(s);
      control.focus();
      if (select) control.select();
      return document.activeElement === control;
    }, selector, select), true, 'focus reaches ' + selector);
  }
  async function press(key, code, windowsVirtualKeyCode, text) {
    web.focus();
    await evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const input = { key, code, windowsVirtualKeyCode };
    await send('Input.dispatchKeyEvent', { ...input, type: 'keyDown', text });
    await send('Input.dispatchKeyEvent', { ...input, type: 'keyUp' });
  }
  async function activate(selector) {
    await focus(selector);
    await press('Enter', 'Enter', 13, '\r');
  }
  async function query(value) {
    await focus(search, true);
    if (value) await web.insertText(value);
    else await press('Backspace', 'Backspace', 8);
    assert.equal(await evaluate(s => document.querySelector(s).value, search), value);
  }
  async function choose(value) {
    await focus(search); // Start a new native type-ahead selection after leaving the select.
    await focus(filter);
    const key = await evaluate((s, v) => [...document.querySelector(s).options].find(option => option.value === v).text[0].toLowerCase(), filter, value);
    await press(key, 'Key' + key.toUpperCase(), key.toUpperCase().charCodeAt(0), key);
    assert.equal(await evaluate(s => document.querySelector(s).value, filter), value, 'native availability selection');
  }
  const snapshot = () => evaluate(() => {
    const catalog = document.querySelector('#lt22-expansion-home .lt-home-chapters');
    const status = catalog.querySelector('.lt49-chapter-search [role="status"]');
    const cards = [...catalog.querySelectorAll('button')].filter(button => !button.closest('.lt49-chapter-search') && button.checkVisibility());
    return { cards: cards.map(button => [button.id, button.disabled]), status: status.textContent, statusVisible: status.checkVisibility() };
  });
  async function observe(label, cards, control) {
    const state = await snapshot();
    assert.deepEqual(state.cards, cards, label + ' displays the expected cards');
    assert.equal(await evaluate(s => document.activeElement.matches(s), control), true, label + ' preserves focus');
    observations.push({ label, count: cards.length, status: state.status, visible: state.statusVisible });
  }

  try {
    await win.loadURL(new URL('/?lang=' + lang, origin).href);
    await visible('#lt-btn-start');
    web.debugger.attach();
    await send('Emulation.setFocusEmulationEnabled', { enabled: true });
    assert.deepEqual(await evaluate(() => [document.documentElement.lang, !!document.querySelector('#lt-session-continue')]), [lang, false]);
    await activate('#lt22-expansion-home summary');
    await visible(search);
    const initial = await snapshot();
    assert.equal(initial.status, '', 'untouched Home catalog stays quiet');
    const ready = initial.cards.filter(([, disabled]) => !disabled);
    const locked = initial.cards.filter(([, disabled]) => disabled);
    assert.ok(ready.length > 1);
    assert.deepEqual(locked.map(([id]) => id), ['lt22-bus-open', 'lt23-terminal-open'], 'fresh Home keeps the journey prerequisites');

    await query(matching);
    await observe('one text match', [[transit, false]], search);
    await query('SYNTHETIC-NO-CHAPTER-9812');
    await observe('no text match', [], search);
    await query('');
    await observe('search cleared', initial.cards, search);
    await choose('ready');
    await observe('playable filter', ready, filter);
    await choose('locked');
    await observe('locked filter', locked, filter);
    await query(matching);
    await observe('search and locked filter', [], search);
    await choose('all');
    await observe('all availability with search', [[transit, false]], filter);

    console.log(lang, observations.map(({ label, count, status }) => `${label} (${count}) ${JSON.stringify(status)}`).join(' | '));
    assert.deepEqual(observations.map(({ status, visible }) => [status, visible]),
      observations.map(({ count }) => [resultText(count), true]), 'localized live status follows the actual list');
    const { root } = await send('DOM.getDocument');
    const { nodeId } = await send('DOM.querySelector', { nodeId: root.nodeId, selector: '.lt49-chapter-search [role="status"]' });
    const { nodes: [status] } = await send('Accessibility.getPartialAXTree', { nodeId, fetchRelatives: false });
    assert.equal(status?.role.value, 'status');
    assert.equal(status?.properties.find(property => property.name === 'live')?.value.value, 'polite', 'the accessibility tree exposes a polite status');

    await activate('#' + transit);
    await activate('[data-slot-new="1"]');
    await visible('#lt-session-pause');
    await activate('#lt-session-pause');
    await visible('#lt-session-resume');
    assert.deepEqual(await evaluate(() => {
      const hotel = JSON.parse(localStorage.getItem('lembur_terakhir_checkpoint_v14'))?.extras.hotel;
      return [hotel?.active, hotel?.focus];
    }), [true, 'transit'], 'launching a filtered result starts the selected chapter through the normal slot');
  } finally {
    if (web.debugger.isAttached()) web.debugger.detach();
    win.destroy();
  }
}

const timeout = setTimeout(() => { console.error('Chapter picker fixture timed out'); finish(1); }, 60_000);
app.whenReady().then(async () => {
  const server = await createServer({ cacheDir: join(profile, 'vite-cache'),
    server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
  try {
    await server.listen();
    const origin = new URL(server.resolvedUrls.local[0]).origin;
    for (const lang of ['id', 'en']) {
      await check(origin, lang);
      console.log(`PASS chapter picker (${lang})`);
    }
  } finally {
    await server.close();
  }
}).then(() => finish(0), error => { console.error(error); finish(1); });

function finish(code) {
  clearTimeout(timeout);
  try { rmSync(profile, { recursive: true, force: true }); } finally { app.exit(code); }
}
