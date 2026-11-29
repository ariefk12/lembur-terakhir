import assert from 'node:assert/strict';

export async function runTest(web, lang) {
  const evaluate = fn => web.mainFrame.executeJavaScript(`(${fn})()`, true);
  const saved = () => evaluate(() => canteen.saved());
  const open = () => evaluate(() => canteen.interact('shop'));
  const feedback = () => evaluate(() => document.querySelector('#lt-shop-feedback').textContent);
  const waterTaken = lang === 'id' ? '💧 Jatah Air Galon Kantor di lantai ini sudah diambil.' : '💧 You’ve already had your free water on this floor.';
  const stats = () => evaluate(() => [...document.querySelectorAll('#lt-shop-pills strong')].slice(0, 2).map(el => parseInt(el.textContent, 10)));
  async function press(key) {
    const code = key === 'Escape' ? key : 'Digit' + key;
    const event = { key, code, windowsVirtualKeyCode: key === 'Escape' ? 27 : key.charCodeAt(0) };
    await web.debugger.sendCommand('Input.dispatchKeyEvent', { ...event, type: 'keyDown' });
    await web.debugger.sendCommand('Input.dispatchKeyEvent', { ...event, type: 'keyUp' });
  }
  async function water(taken) {
    const state = await evaluate(() => {
      const button = document.querySelector('[data-shop-item="air_galon"]');
      return [button.disabled, button.getAttribute('aria-disabled'), button.textContent.trim(), button.closest('article').querySelector('.lt-shop-afford-tag').textContent];
    });
    const id = lang === 'id';
    assert.deepEqual(state.slice(0, 3), [taken, taken ? 'true' : null, taken
      ? (id ? 'Sudah Diambil' : 'Already collected') : (id ? '💧 Ambil Gratis (Rp 0)' : '💧 Take free water (Rp 0)')], 'water card on this floor');
    if (taken) assert.equal(state[3], id ? 'Sudah Diambil di Lantai Ini' : 'Already collected on this floor');
  }
  const coffeeDisabled = () => evaluate(() => document.querySelector('[data-shop-item="kopi_aren"]').disabled);
  web.debugger.attach();
  try {
    await web.debugger.sendCommand('Emulation.setFocusEmulationEnabled', { enabled: true });
    await evaluate(() => canteen.resume());
    await open();
    await water(false);
    assert.equal(await evaluate(() => document.querySelector('[data-shop-card="air_galon"] .lt-shop-effect').textContent),
      lang === 'id' ? '+18% Kafein, +10% Kewarasan. Gratis sekali per lantai.' : '+18% caffeine, +10% sanity. One free drink per floor.');
    const [caffeine, sanity] = await stats();
    await press('5');
    await water(true);
    assert.deepEqual(await stats(), [caffeine + 18, sanity + 10]);
    assert.deepEqual(await saved(), [3, true, false, 16000, 16000], 'free drink checkpoint');

    await press('Escape');
    await open();
    await water(true);
    assert.equal(await feedback(), waterTaken, 'opening status knows the drink was claimed');
    const before = await stats();
    await press('5');
    assert.deepEqual(await stats(), before, 'repeat drink has no effect');
    assert.equal(await feedback(), waterTaken, 'shortcut rejects the spent serving in the menu');
    assert.equal(await coffeeDisabled(), false, 'free water leaves paid choice available');
    await press('1');
    assert.deepEqual(await saved(), [3, true, true, 8000, 8000], 'one paid coffee');
    await press('1');
    assert.deepEqual(await saved(), [3, true, true, 8000, 8000], 'paid limit still enforced');
    await press('Escape');
    await evaluate(() => canteen.home());
    await evaluate(() => canteen.resume());
    await open();
    await water(true);
    assert.equal(await feedback(), waterTaken, 'opening status after restoring both allowances');
    assert.equal(await coffeeDisabled(), true, 'both allowances restored from checkpoint');

    await press('Escape');
    await evaluate(async () => { await canteen.home(); canteen.positionAt('lift'); await canteen.resume(); await canteen.interact('lift'); });
    assert.deepEqual(await saved(), [2, false, false, 8000, 8000], 'floor change reset both allowances');
    await evaluate(async () => { await canteen.home(); canteen.positionAt('shop'); await canteen.resume(); });
    await open();
    await water(false);
    await press('1');
    await press('Escape');
    await open();
    await water(false);
    await press('5');
    await water(true);
    assert.deepEqual(await saved(), [2, true, true, 0, 0], 'paid-first floor still grants free water');
  } finally {
    web.debugger.detach();
  }
}
