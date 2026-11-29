import { createScopedStorage } from '../src/game-storage';
import { SaveSlotStore, slotStorageKey, SAVE_SLOTS_KEY, SAVE_REWARDS_KEY } from '../src/save-slots';
import { CHECKPOINT_KEY } from '../src/checkpoint';
import { createBusState } from '../src/bus-chapter';
import { checkpoint, profile } from './checkpoint-fixture.js';

function assert(ok, message) { if (!ok) throw Error(message); }

// Run the full entry and its real slot callbacks against this fixture's storage.
export async function mountSlotGameFixture(lang) {
  const frame = document.createElement('iframe');
  frame.width = 640;
  frame.height = 480;
  const scope = 'preparation-' + crypto.randomUUID() + ':';
  const storage = createScopedStorage(() => sessionStorage, scope);
  const peer = new SaveSlotStore(storage);
  function write(id, value) { assert(peer.write(value, id), 'Peer could not write fixture'); }
  const snapshot = id => JSON.stringify([slotStorageKey(id), slotStorageKey(id, true), CHECKPOINT_KEY,
    SAVE_SLOTS_KEY, SAVE_REWARDS_KEY, SAVE_REWARDS_KEY + '_backup'].map(key => storage.getItem(key)));
  const find = selector => frame.contentDocument.querySelector(selector);
  async function visible(selector) {
    const until = performance.now() + 12000;
    while (!find(selector)?.checkVisibility()) {
      if (performance.now() > until) throw Error('Timed out waiting for ' + selector);
      await new Promise(requestAnimationFrame);
    }
    return find(selector);
  }
  const click = selector => find(selector).click();
  const dispose = () => { frame.remove(); delete window.slotTestStorage; };
  storage.setItem('lt_language_preference_v1', lang);
  storage.setItem('lembur_terakhir_player_profile_v3', JSON.stringify(profile));
  write(1, checkpoint(100));
  write(2, checkpoint(200));
  assert(peer.claimReward('prep-profile', 'already-paid'), 'seed profile reward');
  window.slotTestStorage = storage;
  try {
    const html = await (await fetch('/')).text();
    assert(html.includes('<head>'), 'full entry can install isolated storage before its scripts');
    frame.srcdoc = html.replace('<head>', '<head><base href="/"><script>Object.defineProperty(window,"localStorage",{value:parent.slotTestStorage})<\/script>');
    document.body.append(frame);
    await visible('#lt-btn-start');
    return { frame, storage, write, snapshot, find, visible, click, dispose };
  } catch (error) {
    dispose();
    throw error;
  }
}

export async function checkSlotPreparation(lang) {
  const { frame, storage, write, snapshot, find, visible, click, dispose } = await mountSlotGameFixture(lang);
  function escapeReviewAndChooser(action) {
    click(action);
    assert(find('[data-slot-confirm]'), 'slot confirmation is open');
    const doc = frame.contentDocument;
    const escape = () => doc.activeElement.dispatchEvent(new frame.contentWindow.KeyboardEvent('keydown', {
      key: 'Escape', code: 'Escape', bubbles: true, cancelable: true,
    }));
    escape();
    assert(find('#lt21-save-slots') && !find('[data-slot-confirm]'), 'first Escape leaves the chooser open');
    assert(doc.activeElement.matches(action), 'first Escape restores the slot action');
    escape();
    assert(!find('#lt21-save-slots'), 'second Escape closes the chooser');
  }
  try {
    click('#lt65-transit-open');
    click('[data-slot-new="2"]');
    click('[data-slot-confirm]');
    assert(find('#lt28-chapter-loading'), 'overwrite is waiting for chapter preparation');
    write(2, checkpoint(201)); // Same input turn, before chapter loading can resume.
    const replacement = snapshot(2);
    await visible('[data-slot="2"] [data-slot-changed]');
    assert(snapshot(2) === replacement, 'preparation overwrote the replacement or changed active progress');
    escapeReviewAndChooser('[data-slot-new="2"]');
    assert(snapshot(2) === replacement, 'returning to Home preserved peer progress');

    (await visible('#lt-session-continue')).click();
    // Continuing a full-game checkpoint opens Pause with the restored shift ready.
    (await visible('[data-slots-manage]')).click();
    // A different destination can change while the controller saves the outgoing
    // shift, after its last UI check. The final store operation must reject it.
    click('[data-slot-new="2"]');
    const writeItem = storage.setItem;
    let peerBytes;
    storage.setItem = (key, value) => {
      writeItem(key, value);
      if (key === slotStorageKey(1) && !peerBytes) {
        write(2, checkpoint(402));
        peerBytes = [storage.getItem(slotStorageKey(2)), storage.getItem(slotStorageKey(2, true))];
      }
    };
    try { click('[data-slot-confirm]'); } finally { storage.setItem = writeItem; }
    await visible('[data-slot="2"] [data-slot-changed]');
    assert(peerBytes && peerBytes.every((raw, i) => raw === storage.getItem(slotStorageKey(2, i === 1))),
      'overwrite committed after the outgoing save changed its destination');

    const bus = checkpoint(300);
    bus.extras.bus = createBusState('synthetic-route');
    write(1, bus);
    write(1, checkpoint(301));
    click('[data-slot-recover="1"]');
    const reviewed = snapshot(1);
    click('[data-slot-confirm]');
    assert(find('#lt28-chapter-loading'), 'recovery is waiting for chapter preparation');
    assert(snapshot(1) === reviewed, 'preloading wrote over the reviewed active slot');
    write(1, checkpoint(302, 5));
    const changed = snapshot(1);
    await visible('[data-slot="1"] [data-slot-changed]');
    assert(snapshot(1) === changed, 'interrupted recovery changed the peer or profile');
    assert(!find('#lt-session-resume')?.checkVisibility(), 'slot review is the only active dialog');

    escapeReviewAndChooser('[data-slot-recover="1"]');
    const resume = await visible('#lt-session-resume');
    assert(snapshot(1) === changed, 'returning to Pause preserved peer progress');
    resume.click();
    await visible('#lt-session-pause');
    assert(!find('#lt-session-resume')?.checkVisibility(), 'original shift resumed');
    assert(/\b1\b/.test(find('#lt-hud-floor').textContent), 'gameplay resumed on the original floor');
  } finally {
    dispose();
  }
}
