import assert from 'node:assert/strict';
import { runReceptionGuard } from './reception-guard.mjs';

function observePresentation() {
  const cue = document.getElementById('lt-encounter-cue');
  const visible = node => node?.checkVisibility({ visibilityProperty: true, opacityProperty: true });
  const read = node => visible(node) ? { text: node.textContent.trim(), box: node.getBoundingClientRect().toJSON() } : null;
  function current() {
    return {
      cue: read(cue), story: read(document.querySelector('.lt-toast-banner.is-visible')),
      objective: read(document.getElementById('lt-focus-objective-peek'))
        ?? read(document.getElementById('lt83-objective-line')) ?? read(document.querySelector('#lt20-objective strong')),
      caption: read(document.getElementById('lt-audio-caption')),
      reduced: document.body.classList.contains('lt-comfort-reduced-effects'),
      viewport: { width: innerWidth, height: innerHeight },
      role: cue.getAttribute('role'), live: cue.getAttribute('aria-live'), atomic: cue.getAttribute('aria-atomic'),
      pointerEvents: getComputedStyle(cue).pointerEvents, animation: getComputedStyle(cue).animationName,
    };
  }
  const before = current(), changes = [];
  const observer = new MutationObserver(() => {
    const at = performance.now();
    const { guard } = window.receptionSnapshot();
    changes.push({ at, guardMode: guard.mode, guardTimer: guard.timer, ...current() });
  });
  observer.observe(cue, { childList: true, characterData: true, subtree: true });
  window.readGuardPresentation = () => ({ before, changes, now: current() });
  window.stopGuardPresentation = () => observer.disconnect();
}

const overlap = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

function checkLayout(row) {
  const box = row.cue.box;
  assert.ok(box.width > 0 && box.height > 0 && box.left >= 0 && box.top >= 0
    && box.right <= row.viewport.width && box.bottom <= row.viewport.height, 'Cue fits on screen');
  assert.ok(row.story?.text && !overlap(box, row.story.box), 'Cue leaves the register notice visible');
  assert.ok(row.objective?.text && !overlap(box, row.objective.box), 'Cue leaves the objective visible');
  if (row.caption) assert.ok(!overlap(box, row.caption.box), 'The directional sound caption has its own space');
}

runReceptionGuard({
  async prepare({ activate, js }, lang) {
    const reduced = lang === 'en';
    const toggle = '#lt-home-settings [data-comfort="' + (reduced ? 'reducedEffects' : 'audioCaptions') + '"]';
    await activate(toggle, 'Space');
    assert.deepEqual(await js(() => ['reducedEffects', 'audioCaptions'].map(key =>
      document.querySelector(`#lt-home-settings [data-comfort="${key}"]`).checked)), [reduced, !reduced]);
  },
  beforeBolt: ({ js }) => js(observePresentation),
  async verifyCue({ js, press, send, visible, wait }, { lang, goal, requests, notices, toast, investigation }) {
    const read = () => js(() => window.readGuardPresentation());
    const { before, changes, now } = await read();
    const shown = changes.find(row => row.cue?.text === toast);
    assert.ok(shown, 'The localized cue became visible on its dedicated surface');
    const delayMs = shown.at - goal.at;
    assert.ok(delayMs >= 0 && delayMs < 250 && shown.guardMode === 'investigate' && shown.guardTimer < .32,
      'The text arrives during the guard’s stop and turn ' + JSON.stringify({ delayMs, timer: shown.guardTimer }));
    assert.equal(before.cue?.text, '', 'The live region is idle before the player throws the bolt');
    assert.match(before.story?.text ?? '', /JN-151/);
    assert.equal(shown.story.text, before.story.text);
    assert.equal(shown.objective.text, before.objective.text);
    assert.deepEqual([shown.role, shown.live, shown.atomic, shown.pointerEvents, shown.animation],
      ['status', 'polite', 'true', 'none', 'none']);
    assert.equal(shown.reduced, lang === 'en');
    assert.equal(now.cue?.text, toast, 'The response can be read through the investigation walk');
    checkLayout(shown);
    checkLayout(now);
    const captions = [...new Set(investigation.map(row => row.caption).filter(Boolean))];

    if (lang === 'en') {
      assert.deepEqual(captions, [], 'Directional captions stay off while the gameplay response is visible');
      const input = (key, type) => send('Input.dispatchKeyEvent', { type, key, code: 'Key' + key.toUpperCase(),
        windowsVirtualKeyCode: key.toUpperCase().charCodeAt(0) });
      await input('h', 'keyDown');
      await input('h', 'keyUp');
      await input('k', 'keyDown');
      try {
        await visible('#lt-focus-objective-peek.is-held');
        const compact = (await read()).now;
        assert.equal(compact.cue?.text, toast);
        assert.equal(compact.story.text, before.story.text);
        checkLayout(compact);
      } finally {
        await input('k', 'keyUp');
        await input('h', 'keyDown');
        await input('h', 'keyUp');
      }
      await press('KeyP');
      await visible('#lt-session-resume');
      assert.equal((await read()).now.cue, null, 'Pause hides the gameplay cue');
      await press('KeyP');
      await visible('#lt-session-pause');
      assert.ok(!(await read()).now.cue?.text, 'Resume does not replay the cue');
    } else {
      assert.ok(captions.some(caption => / · (depan|belakang|kiri|kanan) · /.test(caption)),
        'Directional sound captions still appear alongside the gameplay response');
      await wait('cue expires during play', async () => !(await read()).now.cue?.text, 3500);
      const cleared = (await read()).changes.find(row => !row.cue?.text);
      assert.ok(cleared.at - shown.at >= 3100 && cleared.at - shown.at < 3500, 'Cue expires after its bounded reading time');
    }

    assert.equal((await read()).now.story?.text, before.story.text, 'Register reading time survives the cue lifecycle');
    const boltNotice = await wait('queued bolt confirmation after the register', async () => (await notices()).findLast(row =>
      row.surface === 'notice' && row.at > shown.at && row.text !== before.story.text), 15000);
    assert.equal(boltNotice.text, lang === 'en' ? 'Bolt thrown. The guard will investigate if he is close enough to hear it.'
      : 'Baut dilempar. Satpam akan memeriksa sumber suara jika cukup dekat.', 'The HUD shows the complete bolt confirmation');
    const shortConfirmation = await js(async () => (await import('/src/language.ts')).displayText('Baut dilempar.'));
    assert.equal(shortConfirmation, lang === 'en' ? 'Bolt thrown.' : 'Baut dilempar.', 'The standalone bolt confirmation translates correctly');
    const final = await read();
    await js(() => window.stopGuardPresentation());
    assert.equal(final.changes.filter(row => row.cue?.text).length, 1, 'The live region receives one text insertion per trigger');
    assert.deepEqual(requests.filter(row => row.message === toast).map(row => row.surface), ['encounter']);
    assert.equal((await notices()).filter(row => row.text === toast).length, 1, 'The ordinary queue never repeats the investigation cue');
    return { delayMs, shown, cleared: final.changes.find(row => !row.cue?.text), boltNotice, shortConfirmation, captions };
  },
});
