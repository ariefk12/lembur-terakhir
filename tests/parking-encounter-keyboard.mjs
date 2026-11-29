import assert from 'node:assert/strict';

export async function runTest(web, lang) {
  const evaluate = (fn, ...args) => web.executeJavaScript(`(${fn})(...${JSON.stringify(args)})`);
  const send = (method, params) => web.debugger.sendCommand(method, params);
  const sample = () => evaluate(() => fixture.sample());
  const frame = () => evaluate(() => fixture.frame());
  const cues = () => evaluate(() => fixture.audio());
  async function click(selector) {
    const point = await evaluate(selector => {
      const button = document.querySelector(selector);
      if (!button?.checkVisibility()) return null;
      button.scrollIntoView({ block: 'center' });
      const rect = button.getBoundingClientRect();
      const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
      return button.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
    }, selector);
    assert.ok(point, 'Control unavailable ' + selector);
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...point, button: 'left', clickCount: 1 });
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...point, button: 'left', clickCount: 1 });
  }
  async function wait(label, probe) {
    const deadline = Date.now() + 6000;
    do {
      if (await probe()) return;
      await new Promise(resolve => setTimeout(resolve, 30));
    } while (Date.now() < deadline);
    throw Error('Timed out waiting for ' + label);
  }
  const visible = selector => wait(selector, () => evaluate(s => document.querySelector(s)?.checkVisibility(), selector));
  async function until(label, predicate, limit = 90) {
    let current = await sample();
    for (let i = 0; i < limit; i++) {
      const previous = current;
      current = await frame();
      if (predicate(current, previous)) return current;
    }
    throw Error(label + ' ' + JSON.stringify(current));
  }
  async function turn() {
    const key = { code: 'KeyQ', key: 'q', windowsVirtualKeyCode: 81 };
    await send('Input.dispatchKeyEvent', { type: 'keyDown', ...key, text: 'q' });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', ...key });
  }
  const walk = type => send('Input.dispatchKeyEvent', { type, code: 'KeyW', key: 'w', windowsVirtualKeyCode: 87 });
  async function resume() {
    await visible('#lt-session-continue'); await click('#lt-session-continue');
    await visible('#lt-session-resume'); await click('#lt-session-resume');
    await visible('#lt-session-pause');
    await wait('local GLB', async () => (await sample())?.model);
  }
  async function saveAndHome() {
    await click('#lt-session-pause');
    await visible('#lt-session-menu');
    const focused = await evaluate(() => {
      const button = document.getElementById('lt-session-menu');
      window.parkSaveClicks = [];
      button.addEventListener('click', event => window.parkSaveClicks.push(event.isTrusted));
      button.focus();
      return document.activeElement === button;
    });
    assert.equal(focused, true, 'Save and return button receives keyboard focus');
    // Activate the Pause action without relying on the position of translated text in its scroll panel.
    const enter = { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 };
    await send('Input.dispatchKeyEvent', { type: 'keyDown', text: '\r', ...enter });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', ...enter });
    assert.deepEqual(await evaluate(() => window.parkSaveClicks), [true], 'one trusted click reached Save and return');
    try {
      await visible('#lt-session-continue');
    } catch (error) {
      const state = await evaluate(() => ({
        pauseStatus: document.getElementById('lt-session-save-status')?.textContent ?? null,
        home: !!document.getElementById('lt-btn-start'),
      }));
      throw Error('Save and return was activated but Continue did not appear ' + JSON.stringify(state), { cause: error });
    }
  }
  const grounded = row => Math.abs(row.lift) < 1e-5;
  const idle = row => grounded(row) && Math.abs(row.heightScale - 1) < 1e-6;
  function assertImpact(impact, pose, reduced) {
    assert.deepEqual(impact, {
      type: 'landing', source: 'ghost:land', intensity: reduced ? .25 : .6,
      position: [pose.position[0], 1.08, pose.position[1]], played: true, starts: [12000],
    });
    assert.ok(grounded(pose), 'landing occurs when the loaded shroud is grounded');
  }
  async function mutedCaptions() {
    const en = lang === 'en';
    const fabric = en ? 'Rustling fabric · behind you · nearby' : 'Gesekan kain · belakang · dekat';
    const contact = en ? 'A thud on the floor · behind you · nearby' : 'Benturan di lantai · belakang · dekat';
    const readCaption = () => evaluate(() => fixture.caption());
    const lastCue = () => evaluate(() => fixture.captionCues().at(-1));
    const advanceCooldown = () => evaluate(() => fixture.advanceCaptionClock(1900));
    const captionsControl = '#lt-home-settings [data-comfort="audioCaptions"]';
    await visible('#lt-session-continue');
    await evaluate(() => fixture.beginCaptionClock());
    await click('#lt-home-settings summary');
    await click(captionsControl);
    assert.equal(await evaluate(() => fixture.reseed(true)), true);
    await resume();
    await until('Facing Pocong with mute active', row => row.mode === 'held' && row.modelDraws > 0, 10);
    await advanceCooldown();
    await turn();
    await until('Authentic cloth cue', row => row.mode === 'telegraph');
    const warning = await lastCue();
    assert.equal(warning.text, fabric, 'muted cloth caption carries direction and distance');
    assert.deepEqual([warning.kind, warning.played, warning.starts], ['cloth', false, 0]);
    const beforeRepeat = await readCaption();
    await evaluate(() => { fixture.repeatCue('cloth'); fixture.repeatCue('cloth'); });
    assert.deepEqual(await readCaption(), beforeRepeat, 'repeated routine sounds do not rewrite the live region');

    await until('Authentic landing cue', row => row.mode === 'hop' && !row.hopLeft);
    const landing = await lastCue();
    assert.deepEqual([landing.kind, landing.played, landing.starts], ['landing', false, 0]);
    const delay = Math.round(landing.at - warning.at);
    assert.ok(delay >= 1500 && delay < 1800, 'landing is inside the old caption cooldown: ' + delay);
    assert.equal(landing.text, contact, 'muted landing replaces the visible cloth caption after ' + delay + ' ms');
    const afterLanding = await readCaption();
    await evaluate(() => { fixture.repeatCue('landing'); fixture.repeatCue('cloth'); });
    assert.deepEqual(await readCaption(), afterLanding, 'landing and routine repeats cannot displace the impact');

    await advanceCooldown();
    const nextWindup = await until('Another cloth cue before cancellation', row => row.mode === 'telegraph');
    assert.equal((await lastCue()).text, fabric);
    await turn();
    const cancelled = await until('Turn toward Pocong during windup', row => row.mode === 'held' && row.gaze > .9 && idle(row), 15);
    assert.equal(cancelled.landings, nextWindup.landings, 'cancelled windup has no landing to caption');
    assert.equal((await readCaption()).text, fabric, 'windup cancellation produces no thud caption');

    // Crossing the gaze threshold can precede the end of the quick turn by two frames.
    await frame();
    await frame();
    await advanceCooldown();
    await turn();
    await until('Cloth cue before pause', row => row.mode === 'telegraph');
    const pausedWarning = await lastCue();
    assert.equal(pausedWarning.text, fabric);
    const airborne = await until('Airborne before pause', row => row.mode === 'hop' && row.hopLeft > .2 && !grounded(row));
    await click('#lt-session-pause');
    await visible('#lt-session-resume');
    const pausedFrame = await frame();
    assert.deepEqual([pausedFrame.hopLeft, pausedFrame.landings], [airborne.hopLeft, airborne.landings], 'pause holds the pending impact');
    const pausedCaption = await readCaption();
    assert.equal(pausedCaption.text, null, 'Pause hides the existing caption');
    await evaluate(() => fixture.repeatCue('landing'));
    assert.deepEqual(await readCaption(), pausedCaption, 'no new caption while paused');
    await click('#lt-session-resume');
    await frame();
    assert.deepEqual(await readCaption(), pausedCaption, 'Resume does not replay the warning');
    await until('Real landing after resume', row => row.landings > pausedFrame.landings, 12);
    const resumedImpact = await lastCue();
    assert.deepEqual([resumedImpact.kind, resumedImpact.text, resumedImpact.played, resumedImpact.starts], ['landing', contact, false, 0]);
    assert.ok(resumedImpact.at - pausedWarning.at < 1800, 'the resumed contact is still inside the old cooldown');

    await saveAndHome();
    await click('#lt-home-settings summary');
    await click(captionsControl);
    assert.equal(await evaluate(() => fixture.reseed(true)), true);
    await resume();
    await advanceCooldown();
    const disabled = await readCaption();
    assert.equal(disabled.text, null);
    await turn();
    await until('Windup with captions disabled', row => row.mode === 'telegraph');
    const disabledCloth = await lastCue();
    assert.deepEqual([disabledCloth.kind, disabledCloth.text], ['cloth', null]);
    await until('Landing with captions disabled', row => row.mode === 'hop' && !row.hopLeft);
    const disabledLanding = await lastCue();
    assert.deepEqual([disabledLanding.kind, disabledLanding.text], ['landing', null]);
    assert.deepEqual(await readCaption(), disabled, 'caption-off setting leaves the live region untouched');
    console.log(`Muted Parkir (${lang}) cloth → contact in ${delay} ms. After Pause/Resume ${Math.round(resumedImpact.at - pausedWarning.at)} ms. No repeat or caption-off writes.`);
  }
  async function encounter(reduced) {
    const start = await until('Facing the rendered model', row => row.mode === 'held' && row.modelDraws > 0, 10);
    assert.equal(start.room, 'parking');
    assert.equal(start.reduced, reduced);
    assert.ok(start.visible && start.gaze > .9 && idle(start));
    await turn();
    const warning = await until('Look away into windup', row => row.mode === 'telegraph' && row.heightScale < .98);
    assert.ok(warning.gaze < -.9 && Math.abs(warning.lift) < .015, 'windup crouches before advancing');
    assert.deepEqual(warning.position, start.position);
    const warningCues = (await cues()).slice(start.audio);
    assert.equal(warningCues.length, 1);
    assert.equal(warningCues[0].type, 'cloth');
    assert.equal(warningCues[0].played, true);
    assert.equal(warningCues[0].starts.length, 1);
    assert.equal(await evaluate(() => document.querySelector('.lt-toast-banner.is-visible')?.textContent),
      lang === 'en' ? 'The shroud pulls tight. Face the spirit or get behind a door.' :
        'Kain menegang. Tatap Pocong atau berlindung di balik pintu.');

    await turn();
    const cancelled = await until('Windup cancelled and standing', row => row.gaze > .9 && row.mode === 'held' && idle(row), 15);
    assert.deepEqual(cancelled.position, start.position, 'gaze during windup prevents the advance');
    assert.equal(cancelled.landings, start.landings, 'windup cancellation never takes off or lands');

    // The gaze crosses the threshold just before the quick-turn animation ends.
    await frame();
    await turn();
    const airborne = row => row.mode === 'hop' && row.hopLeft > 0 && row.hopLeft < .3;
    const takeoff = await until('Look away into airborne hop', airborne);
    assert.ok(takeoff.position[0] < cancelled.position[0]);
    assert.equal(takeoff.landings, cancelled.landings, 'no impact before touchdown');
    if (reduced) {
      assert.ok(grounded(takeoff) && takeoff.heightScale < .9, 'reduced effects uses the low crouched GLB pose in flight');
    } else {
      assert.ok(takeoff.lift > .15, 'standard effects raises the loaded shroud mid-hop');
    }
    await turn();
    const braking = await until('Gaze interrupts an in-flight hop', (row, previous) => {
      if (row.landings > previous.landings) assert.ok(grounded(row), 'contact follows the interrupted descent');
      if (row.gaze <= .62) return false;
      assert.equal(previous.mode, 'hop');
      assert.ok(previous.hopLeft > 0, 'look before the scheduled touchdown');
      assert.equal(row.mode, 'held');
      assert.equal(row.hopLeft, 0);
      assert.deepEqual(row.position, previous.position, 'no forward advance on the first viewed frame');
      return true;
    }, 8);
    const settled = await until('Interrupted hop settles to idle on the ground', (row, previous) => {
      assert.deepEqual(row.position, braking.position);
      assert.equal(row.mode, 'held');
      if (row.landings > previous.landings) assert.ok(grounded(row), 'interrupted descent signals actual contact');
      return idle(row) && row.modelDraws > takeoff.modelDraws;
    }, 15);
    assert.ok(settled.landings - takeoff.landings <= 1, 'interrupted descent cannot duplicate the impact');

    await turn();
    const completed = [];
    let walkedAway;
    for (let hop = 0; hop < 2; hop++) {
      const lift = await until('Unwatched takeoff', airborne);
      if (hop === 1) await walk('keyDown');
      const impact = await until('Unwatched touchdown', (row, previous) => {
        assert.ok(row.gaze < -.62, 'player continues looking away');
        if (row.hopLeft > 0) {
          assert.equal(row.landings, previous.landings, 'no duplicate or early impact during flight');
          return false;
        }
        assert.equal(row.mode, 'hop', 'hop reaches its natural end');
        assert.equal(row.landings, previous.landings + 1);
        return true;
      }, 12);
      if (hop === 1) {
        await walk('keyUp');
        walkedAway = lift.player[0] - impact.player[0];
        assert.ok(walkedAway > .5 && impact.room === 'parking', 'the player keeps walking away through touchdown');
      }
      const recorded = (await cues()).slice(lift.audio).filter(cue => cue.type === 'landing');
      assert.equal(recorded.length, 1);
      assertImpact(recorded[0], impact, reduced);
      completed.push(impact.position);
      const cooldown = await until('Landing recovery settles', idle, 12);
      assert.equal(cooldown.landings, impact.landings, 'recovery never repeats the impact');
    }
    return { mode: reduced ? 'reduced' : 'standard', midHopLift: takeoff.lift, midHopHeightScale: takeoff.heightScale,
      interruptedContacts: settled.landings - takeoff.landings, completedContacts: completed, walkedAway };
  }

  web.setAudioMuted(true);
  web.debugger.attach();
  try {
    await send('Emulation.setFocusEmulationEnabled', { enabled: true });
    if (process.argv.includes('--captions')) {
      await mutedCaptions();
      return;
    }
    await resume();
    const standard = await encounter(false);
    await turn();
    const beforeSave = await until('Facing Pocong before save', row => row.gaze > .9 && row.mode === 'held', 10);
    await saveAndHome();
    await resume();
    const restored = await until('After resuming the saved Parkir checkpoint', row => row.mode === 'held' && idle(row), 10);
    assert.equal(restored.room, 'parking');
    assert.deepEqual(restored.position, beforeSave.position, 'Pause save and Continue restore the ghost position');
    assert.deepEqual(restored.player, beforeSave.player, 'Pause save and Continue restore the player position');

    await saveAndHome();
    assert.equal(await evaluate(() => fixture.reseed()), true);
    await click('#lt-home-settings summary');
    await click('#lt-home-settings [data-comfort="reducedEffects"]');
    await resume();
    const reduced = await encounter(true);
    console.log(JSON.stringify({ lang, standard, reduced, savedPosition: restored.position }));
  } finally {
    web.debugger.detach();
  }
}
