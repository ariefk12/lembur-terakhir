import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { app } from 'electron';
import { createServer } from 'vite';
import { route } from './parking-route.mjs';

const profile = mkdtempSync(join(tmpdir(), 'lembur-cable-doors-'));
app.setPath('userData', profile);
app.on('window-all-closed', () => {});
const west = 'cable_south_west24', east = 'cable_south_east24';

async function check({ web, js, wait, visible, frames, press, activate, walk, face }, lang) {
  const english = lang === 'en';
  const rooms = english ? {
    south_link: 'South Atrium Passage', cable_west24: 'Printworks Cable Tunnel', cable_mid24: 'Atrium Cable Tunnel',
  } : {
    south_link: 'Akses Atrium Selatan', cable_west24: 'Lorong Kabel · Percetakan', cable_mid24: 'Lorong Kabel · Atrium',
  };
  const names = english ? {
    [west]: `${rooms.cable_west24} / ${rooms.south_link}`, [east]: `${rooms.south_link} / ${rooms.cable_mid24}`,
  } : {
    [west]: 'Lorong Kabel Barat / Akses Atrium', [east]: 'Akses Atrium / Lorong Kabel Tengah',
  };
  const doorOpen = english ? 'Open' : 'Terbuka';

  await press('KeyM');
  await visible('#lt-room-map-modal');
  for (const [room, ids] of [['south_link', [west, east]], ['cable_west24', [west]], ['cable_mid24', [east]]]) {
    await activate('[data-map-search-toggle]');
    await visible('[data-map-search]');
    await js(() => document.querySelector('[data-map-search]').select());
    await web.insertText(rooms[room]);
    await activate(`[data-map-results] button[data-room-select="${room}"]`);
    if (room === 'cable_west24') {
      await activate('[data-map-action="out"]');
      await activate('[data-map-action="out"]');
    }
    await frames();
    if (!await js(() => document.querySelector('[data-map-tools]').open)) await activate('[data-map-tools] summary');
    for (const id of ids) {
      const selector = `[data-chalk-editor] button[data-chalk-door="${id}"]`;
      await activate(selector);
      await wait(`chalk door ${id} selected`, () => js(s => document.querySelector(s)?.getAttribute('aria-pressed') === 'true', selector));
      const result = await js((door, buttonSelector) => {
        const button = document.querySelector(buttonSelector);
        const header = document.querySelector('[data-chalk-editor] p > b');
        const marker = document.querySelector(`[data-map-door="${door}"]`);
        const name = header.textContent;
        const row = [...document.querySelectorAll('[data-map-tools] > ul > li')].find(item => item.textContent.startsWith(`${name} · `));
        const line = marker.querySelector('line');
        const segment = line.getBoundingClientRect(), canvas = marker.ownerSVGElement.getBoundingClientRect();
        return { room: document.querySelector('.lt-room-map-details h3').textContent,
          button: button.textContent, header: name, row: row?.textContent, tooltip: marker.querySelector('title').textContent,
          shown: [button, header, row, line].every(item => item?.checkVisibility()) &&
            segment.left >= canvas.left && segment.right <= canvas.right && segment.top >= canvas.top && segment.bottom <= canvas.bottom };
      }, id, selector);
      console.log(lang, room, id, JSON.stringify(result));
      assert.equal(result.room, rooms[room], 'Selecting a chalk door keeps the selected side');
      assert.equal(result.shown, true, 'Door label, button, list item and SVG marker are live');
      assert.deepEqual(result, { room: rooms[room], button: `○ ${names[id]}`, header: names[id],
        row: `${names[id]} · ${doorOpen}`, tooltip: `${names[id]}: ${doorOpen}`, shown: true });
    }
  }
  await press('Escape');
  await frames();

  // Walk into each cable corridor and turn back toward South Atrium Passage.
  await walk('z', 11.7, .09);
  const closeDoor = english ? 'Close Door' : 'Tutup Pintu';
  async function checkPrompt(destination, from, to) {
    await visible('#lt-interact-label');
    const actual = await js(() => ({ label: document.getElementById('lt-interact-label').textContent,
      hint: document.getElementById('lt-interact-btn').textContent }));
    console.log(lang, 'prompt toward', rooms[destination], JSON.stringify(actual));
    assert.equal(actual.label, `${closeDoor} — ${rooms[destination]}`);
    assert.ok(actual.hint.startsWith(`${rooms[from]} ↔ ${rooms[to]} · `), actual.hint);
  }
  await face(Math.PI / 2);
  await checkPrompt('cable_west24', 'cable_west24', 'south_link');
  await walk('x', 1.12, .1);
  await face(-Math.PI / 2);
  await checkPrompt('south_link', 'cable_west24', 'south_link');
  await walk('x', 3.3, .08);
  await checkPrompt('cable_mid24', 'south_link', 'cable_mid24');
  await walk('x', 5.48, .1);
  await face(Math.PI / 2);
  await checkPrompt('south_link', 'south_link', 'cable_mid24');
  await walk('x', 3.3, .1);
  await face(Math.PI);
}

function exit(status) {
  try { rmSync(profile, { recursive: true, force: true }); } finally { app.exit(status); }
}

const timeout = setTimeout(() => { console.error('Cable-door fixture timed out'); exit(1); }, 170000);
app.whenReady().then(async () => {
  const server = await createServer({ cacheDir: join(profile, 'vite-cache'),
    server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
  try {
    await server.listen();
    for (const lang of ['en', 'id']) {
      await route(server.resolvedUrls.local[0], lang, { southAtrium: browser => check(browser, lang) });
      console.log(`PASS cable doors (${lang})`);
    }
  } finally {
    clearTimeout(timeout);
    await server.close();
  }
}).then(() => exit(0)).catch(error => { console.error(error); exit(1); });
