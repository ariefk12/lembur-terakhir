import assert from 'node:assert/strict';
import { once } from 'node:events';

export async function runTest(web, lang) {
  const evalPage = (fn, ...args) => web.executeJavaScript(`(${fn})(...${JSON.stringify(args)})`);
  const editor = '[data-album-edit-note]';
  const read = () => evalPage(s => document.querySelector(s)?.value ?? null, editor);
  const click = selector => evalPage(s => {
    const button = document.querySelector(s);
    if (!button?.checkVisibility()) throw Error('Control unavailable: ' + s);
    button.click();
  }, selector);
  const record = id => evalPage(i => fixture.record(i), id);
  const bytes = id => evalPage(i => fixture.bytes(i), id);
  const indexes = () => evalPage(() => fixture.indexes());
  const operations = () => evalPage(() => fixture.operations());
  const connections = () => evalPage(() => fixture.connections());
  const writes = () => evalPage(() => fixture.writes());
  const block = mode => evalPage(value => fixture.block(value), mode);
  const focused = selector => evalPage(s => document.activeElement === document.querySelector(s), selector);
  const focus = selector => evalPage(s => {
    const control = document.querySelector(s);
    if (!control?.checkVisibility()) throw Error('Control unavailable: ' + s);
    control.focus();
  }, selector);
  async function attachInput() {
    web.debugger.attach();
    await web.debugger.sendCommand('Emulation.setFocusEmulationEnabled', { enabled: true });
  }
  async function prepareInput() {
    web.focus();
    await evalPage(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  }
  async function sendKey(code, type, autoRepeat = false) {
    const key = code === 'Space' ? ' ' : code;
    const text = type === 'keyDown' ? { Enter: '\r', Space: ' ' }[code] : undefined;
    await web.debugger.sendCommand('Input.dispatchKeyEvent', {
      type, key, code, windowsVirtualKeyCode: { Enter: 13, Escape: 27, Tab: 9, Space: 32 }[code],
      autoRepeat, text, unmodifiedText: text,
    });
  }
  async function press(code, repeat = false) {
    await prepareInput();
    await sendKey(code, 'keyDown');
    if (repeat) await sendKey(code, 'keyDown', true);
    await sendKey(code, 'keyUp');
  }
  const escape = repeat => press('Escape', repeat);
  async function pointerClick(selector) {
    await prepareInput();
    const point = await evalPage(s => {
      const button = document.querySelector(s);
      if (!button?.checkVisibility()) throw Error('Control unavailable: ' + s);
      button.scrollIntoView({ block: 'center' });
      const rect = button.getBoundingClientRect();
      return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
    }, selector);
    for (const type of ['mousePressed', 'mouseReleased']) {
      await web.debugger.sendCommand('Input.dispatchMouseEvent', { ...point, type, button: 'left', clickCount: 1 });
    }
  }
  async function enter(selector) {
    assert.equal(await focused(selector), true, 'keyboard action starts on ' + selector);
    await press('Enter');
  }
  async function assertCancelled(deleteButton, draft) {
    assert.equal(await read(), draft, 'cancelling keeps the active detail and its exact draft');
    assert.equal(await evalPage(() => !!document.querySelector('[data-album-confirm-delete]')), false, 'only the confirmation closed');
    assert.equal(await focused(deleteButton), true, 'the initiating delete action regains focus');
  }
  async function cancelWithButton(deleteButton, cancel, draft) {
    await enter(deleteButton);
    await press('Tab');
    await enter(cancel);
    await assertCancelled(deleteButton, draft);
  }
  async function toastAfter(selector, act = click) {
    await evalPage(() => fixture.clearNotices());
    await act(selector);
    return evalPage(async () => {
      await new Promise(requestAnimationFrame);
      return document.querySelector('.lt-toast-banner.is-visible')?.textContent;
    });
  }
  async function type(value) {
    await evalPage(s => {
      const field = document.querySelector(s);
      field.focus();
      field.select();
    }, editor);
    await web.insertText(value);
    assert.equal(await read(), value, 'text inserted into the real annotation editor');
  }

  await evalPage(() => setup());
  await attachInput();
  assert.equal(await evalPage(() => document.documentElement.lang), lang);
  const en = lang === 'en';
  const { note, other, foreign, photo, neighbor, clue, run, otherRun } = await evalPage(() => {
    const { note, other, foreign, photo, neighbor, clue, run, otherRun } = fixture;
    return { note, other, foreign, photo, neighbor, clue, run, otherRun };
  });
  const deleteNote = '[data-album-delete-note]', deletePhoto = '[data-album-delete]';
  const confirm = '[data-album-confirm-delete]', cancel = '[data-album-cancel-delete]';
  const save = '[data-album-save-note]', boardTab = '[data-album-tab="board"]';
  const albumTab = '[data-album-tab="album"]', back = '[data-album-back]';
  const progress = () => evalPage(() => fixture.progress());
  const beforeProgress = await progress();
  assert.ok(beforeProgress.every(Boolean), 'the fixture has unrelated profile, checkpoint and both save copies');
  const reviewBytes = () => evalPage(() => JSON.stringify([
    ...fixture.indexes(), fixture.bytes(fixture.photo), fixture.bytes(fixture.neighbor), ...fixture.progress(),
  ]));
  await evalPage(() => window.addEventListener('keydown', event => {
    if (event.code === 'Enter' || event.code === 'Space') window.reviewKeydowns?.push([event.code, event.isTrusted, event.repeat]);
  }, true));
  async function checkHeldReview(deleteButton, draft) {
    const before = await reviewBytes(), beforeOperations = await operations();
    async function expectUnchanged() {
      assert.equal(await reviewBytes() === before, true, 'both index copies, the images and unrelated saves are byte-identical');
      assert.deepEqual(await operations(), beforeOperations, 'review and cancellation make no storage writes or removals');
    }
    for (const code of ['Enter', 'Space']) {
      await focus(deleteButton);
      await prepareInput();
      await evalPage(() => { window.reviewKeydowns = []; });
      await sendKey(code, 'keyDown');
      assert.equal(await focused(code === 'Enter' ? confirm : deleteButton), true, code + ' opens review at its native activation point');
      await sendKey(code, 'keyDown', true);
      await sendKey(code, 'keyDown', true);
      await sendKey(code, 'keyUp');
      assert.deepEqual(await evalPage(() => { const events = window.reviewKeydowns; delete window.reviewKeydowns; return events; }),
        [[code, true, false], [code, true, true], [code, true, true]], 'the renderer receives the genuine key hold and repeats');
      await expectUnchanged();
      assert.equal(await focused(confirm), true, code + ' leaves confirmation open and focused');
      assert.equal(await read(), draft, 'review retains the unsaved annotation');
      await press('Tab');
      assert.equal(await focused(cancel), true, 'Tab reaches Cancel');
      await press(code, true);
      await assertCancelled(deleteButton, draft);
      await expectUnchanged();
    }

    await prepareInput();
    await sendKey('Enter', 'keyDown');
    assert.equal(await focused(confirm), true, 'a fresh Enter reopens review');
    await press('Tab');
    await sendKey('Enter', 'keyDown', true);
    assert.equal(await focused(cancel), true, 'moving to Cancel while Enter is held leaves the review open');
    await expectUnchanged();
    await escape(true);
    await sendKey('Enter', 'keyDown', true);
    await sendKey('Enter', 'keyUp');
    await assertCancelled(deleteButton, draft);
    await expectUnchanged();
  }
  const view = id => `[data-album-view="${id}"]`;
  const action = id => `.lt21-album-actions ${view(id)}`;
  const thumbnail = id => `.lt21-album-card > ${view(id)}`;
  async function pressEnter(selector) {
    await focus(selector);
    await enter(selector);
  }
  async function openCard(selector) {
    await pressEnter(selector);
    assert.equal(await evalPage(() => document.activeElement.matches('[data-album-back]') ? 'Back' : document.activeElement.tagName), 'Back',
      'keyboard activation from ' + selector + ' focuses Back in the detail');
  }
  async function roundTrip(selector, leave) {
    await openCard(selector);
    await leave();
    assert.equal(await focused(selector), true, 'leaving detail restores the exact opener ' + selector);
  }
  assert.equal(await focused(back), true, 'a direct evidence link opens with focus on Back');
  await escape();
  assert.equal(await focused(boardTab), true, 'a direct link returns to the active tab when it has no card opener');
  await pressEnter(albumTab);
  const secondPhoto = await evalPage(() => document.querySelectorAll('[data-album-evidence]')[1]?.dataset.albumEvidence);
  assert.ok(secondPhoto, 'Album has a second photo');
  await roundTrip(action(secondPhoto), () => enter(back));
  await roundTrip(thumbnail(secondPhoto), () => escape(true));
  await pressEnter(boardTab);
  await roundTrip(action(photo), () => escape());
  await roundTrip(thumbnail(photo), () => enter(back));
  await roundTrip(`[data-album-records] ${action(clue)}`, () => enter(back));
  assert.equal(await writes(), 0, 'detail navigation never writes evidence');
  await escape();
  assert.equal(await focused('#album-fixture-opener'), true, 'Escape on the list closes the modal and restores the external opener');
  await evalPage((r, id) => fixture.open(r, id), run, note);
  const saveFailure = en ? 'Album could not be saved. The mission progress remains separate from the picture.' :
    'Album belum dapat disimpan. Progres misi tetap terpisah dari gambar.';
  const noteDeleteFailure = en ? 'The private note could not be deleted. Try again.' : 'Catatan pribadi belum dapat dihapus. Coba lagi.';
  const savedToast = en ? 'Saved note.' : 'Catatan tersimpan.';
  async function refuseNoteDelete(expectedDraft) {
    const [primary] = await indexes();
    const savedNote = await record(note), savedLinks = await connections();
    await click(deleteNote);
    const toast = await toastAfter(confirm, enter);
    assert.deepEqual(await operations(), [['backup'], ['primary']], 'note deletion reaches the refused primary write');
    assert.equal(await read(), expectedDraft, 'failed note deletion leaves the same editor and draft');
    assert.deepEqual(await record(note), savedNote, 'failed note deletion keeps the stored note');
    assert.equal((await indexes())[0], primary, 'failed note deletion keeps the exact primary index');
    assert.deepEqual(await connections(), savedLinks, 'failed note deletion retains all saved links');
    assert.deepEqual(await evalPage(selector => {
      const warning = document.querySelector('[data-album-delete-error]');
      return {
        message: warning?.textContent ?? null, role: warning?.getAttribute('role') ?? null,
        visible: warning?.checkVisibility() ?? false, retryFocused: document.activeElement === document.querySelector(selector),
        focus: document.activeElement?.tagName,
      };
    }, deleteNote), {
      message: noteDeleteFailure, role: 'status', visible: true, retryFocused: true, focus: 'BUTTON',
    }, 'a failed note deletion has an in-dialog status and focus on the retry action');
    assert.equal(toast, undefined, 'the dialog announces the failure once');
  }
  const beforeNoteCancellation = await indexes();
  const draft = '  Compare <clock> & log\nFictional entry.  ';
  await type(draft);
  await checkHeldReview(deleteNote, draft);
  await click(deleteNote);
  const whenOpened = await read();
  const amended = draft + 'Entry amended while the prompt is visible.';
  await type(amended);
  assert.equal(whenOpened, draft, 'opening confirmation preserves the draft');
  await escape(true);
  await assertCancelled(deleteNote, amended);
  await cancelWithButton(deleteNote, cancel, amended);
  assert.deepEqual(await indexes(), beforeNoteCancellation, 'neither note cancellation changes either index');
  assert.deepEqual(await operations(), [], 'neither note cancellation attempts a storage mutation');
  assert.equal((await record(note)).note, 'Original note');
  assert.equal(await writes(), 0, 'delete prompt and cancel do not write');

  await evalPage(s => {
    const field = document.querySelector(s);
    field.focus();
    field.setSelectionRange(2, 6);
    fixture.refresh();
  }, editor);
  assert.equal(await read(), amended, 'refresh retains the same record’s annotation draft');
  assert.deepEqual(await evalPage(s => {
    const field = document.querySelector(s);
    return [document.activeElement === field, field.selectionStart, field.selectionEnd];
  }, editor), [true, 2, 6], 'same-item refresh keeps typing position');
  assert.equal(await writes(), 0, 'refresh does not write');

  await block('index');
  await refuseNoteDelete(amended);
  assert.equal(await toastAfter(save), saveFailure);
  assert.equal(await read(), amended, 'failed note save leaves the draft');
  assert.equal((await record(note)).note, 'Original note');
  await block('');
  const beforeSave = await writes();
  assert.equal(await toastAfter(save), savedToast);
  assert.equal((await record(note)).note, amended.trim());
  await click(save);
  await evalPage(() => fixture.refresh());
  assert.equal(await read(), amended.trim(), 'clean editor shows the stored annotation after refresh');
  assert.equal(await writes(), beforeSave + 1, 'explicit save writes once');

  await type('Draft for this record only');
  await click(deleteNote);
  await escape();
  await assertCancelled(deleteNote, 'Draft for this record only');
  await escape();
  assert.equal(await read(), null, 'the next Escape returns to the board');
  assert.equal(await evalPage(() => document.querySelector('[data-album-tab="board"]')?.getAttribute('aria-pressed')), 'true');
  await press('Tab');
  assert.equal(await evalPage(() => document.querySelector('#lt21-investigation-album').contains(document.activeElement)), true,
    'the surrounding album still contains keyboard navigation');
  await click('[data-album-view="' + other + '"]');
  assert.equal(await read(), 'Other record');
  await click('[data-album-back]');
  await click('[data-album-view="' + note + '"]');
  assert.equal(await read(), amended.trim(), 'reopening the record starts from its saved annotation');
  await type('Draft for this run only');
  await click('[data-album-close]');
  await evalPage((r, id) => fixture.open(r, id), otherRun, foreign);
  assert.equal(await read(), 'Other run record');
  await click('[data-album-close]');
  await evalPage((r, id) => fixture.open(r, id), run, note);
  assert.equal(await read(), amended.trim(), 'closing the album clears its draft');
  assert.equal(await writes(), beforeSave + 1, 'navigation does not write annotations');

  const beforeRetryLinks = await connections();
  const noteLinks = beforeRetryLinks.filter(({ from, to }) => from === note || to === note);
  const unrelatedIds = [other, foreign, clue, photo, neighbor];
  const unrelatedRecords = await Promise.all(unrelatedIds.map(record));
  assert.equal(noteLinks.length, 2, 'the private note has two saved links');
  const retryDraft = '  Unsubmitted annotation on the retry\nKeep this until deletion is confirmed.  ';
  await type(retryDraft);
  await block('index');
  await refuseNoteDelete(retryDraft);
  await block('');
  await enter(deleteNote);
  assert.equal(await focused(confirm), true, 'the deliberate note confirmation is focused');
  await press('Enter', true);
  assert.equal(await read(), null, 'successful personal-note delete returns to the board');
  assert.equal(await focused(boardTab), true, 'successful keyboard retry focuses the Board tab');
  assert.equal(await evalPage(s => document.querySelector(s)?.getAttribute('aria-pressed'), boardTab), 'true');
  assert.deepEqual(await operations(), [['backup'], ['primary']], 'explicit retry writes the note and link removal once');
  assert.equal(await evalPage(() => !!document.querySelector('.lt21-album-warning:not([hidden])')), false,
    'successful retry clears the delete warning');
  assert.equal(await record(note), null);
  const retainedLinks = await connections();
  assert.deepEqual(retainedLinks, beforeRetryLinks.filter(link => !noteLinks.includes(link)), 'successful retry removes only the note’s links');
  assert.deepEqual(await Promise.all(unrelatedIds.map(record)), unrelatedRecords, 'unrelated evidence and images survive exactly');

  const beforeProtected = await indexes(), beforeProtectedOperations = await operations();
  await click('[data-album-view="' + clue + '"]');
  assert.equal(await read(), 'Synthetic mission evidence');
  assert.equal(await evalPage(() => !!document.querySelector('[data-album-delete-note], [data-album-delete], [data-album-confirm-delete]')),
    false, 'the mission clue exposes no delete control');
  assert.deepEqual(await evalPage((clue, photo) => [fixture.tryDeleteEvidence(clue), fixture.tryDeleteEvidence(photo)], clue, photo),
    [false, false], 'the note deletion path rejects mission clues and photos');
  assert.deepEqual(await indexes(), beforeProtected, 'protected evidence rejection leaves both indexes unchanged');
  assert.deepEqual(await operations(), beforeProtectedOperations, 'protected evidence rejection performs no storage operation');
  assert.deepEqual(await connections(), retainedLinks, 'protected evidence rejection preserves its links');
  await click('[data-album-back]');

  await click('[data-album-tab="album"]');
  await click('[data-album-view="' + photo + '"]');
  const originalImage = await bytes(photo), neighborImage = await bytes(neighbor);
  const originalRecord = await record(photo), neighborRecord = await record(neighbor);
  assert.ok(originalRecord.pinned && originalRecord.imageDataUrl === originalImage && originalImage !== neighborImage);
  const photoDraft = '  Compare the image with the clock\nSynthetic annotation.  ';
  const beforePhotoCancellation = await indexes();
  const beforePhotoOperations = await operations();
  await type(photoDraft);
  await checkHeldReview(deletePhoto, photoDraft);
  await click(deletePhoto);
  assert.equal(await read(), photoDraft);
  await escape();
  await assertCancelled(deletePhoto, photoDraft);
  await cancelWithButton(deletePhoto, cancel, photoDraft);
  assert.deepEqual(await record(photo), originalRecord, 'cancel preserves the image and stored annotation');
  assert.deepEqual(await indexes(), beforePhotoCancellation, 'neither photo cancellation changes either index');
  assert.deepEqual(await operations(), beforePhotoOperations, 'neither photo cancellation attempts a storage mutation');
  assert.equal(await bytes(photo), originalImage);
  await click('[data-album-back]');
  assert.equal(await read(), null, 'Back still returns from photo detail to the album');
  assert.equal(await evalPage(() => document.querySelector('[data-album-tab="album"]')?.getAttribute('aria-pressed')), 'true');
  await escape();
  assert.equal(await evalPage(() => !!document.querySelector('#lt21-investigation-album')), false);
  assert.equal(await focused('#album-fixture-opener'), true, 'closing the album returns focus to its opener');
  await evalPage((r, id) => fixture.open(r, id), run, photo);
  assert.equal(await read(), originalRecord.note, 'leaving the detail discards only its unsaved draft');
  await type(photoDraft);

  const imageFailure = en ? 'Image has not been deleted.' : 'Gambar belum dapat dihapus.';
  async function refusePhotoDelete() {
    await click(deletePhoto);
    assert.equal(await toastAfter(confirm, enter), undefined, 'photo refusal uses an inline status in the modal');
    assert.deepEqual(await evalPage(s => {
      const warning = document.querySelector('[data-album-delete-error]');
      return [warning?.textContent, warning?.getAttribute('role'), warning?.checkVisibility(),
        document.activeElement === document.querySelector(s)];
    }, deletePhoto), [imageFailure, 'status', true, true], 'localized warning and keyboard retry target');
  }
  for (const [mode, expected] of [['index', [['backup'], ['primary']]], ['backup', [['backup']]]]) {
    const [primary, backup] = await indexes();
    await block(mode);
    await refusePhotoDelete();
    assert.equal(await bytes(photo), originalImage, mode + ' refusal retains the exact selected image bytes');
    assert.deepEqual(await record(photo), originalRecord, mode + ' refusal preserves the cold record');
    assert.deepEqual(await operations(), expected, mode + ' refusal never attempts to remove an image');
    assert.equal((await indexes())[0], primary, mode + ' refusal left the primary unchanged');
    if (mode === 'backup') assert.equal((await indexes())[1], backup, 'backup refusal left the backup unchanged');
    assert.equal(await read(), photoDraft, 'the same draft remains available for retry');
  }

  await block('image');
  await refusePhotoDelete();
  assert.equal(await read(), photoDraft, 'refused image removal keeps its annotation draft');
  assert.equal(await bytes(photo), originalImage);
  assert.deepEqual(await record(photo), originalRecord, 'refused removal rolls the staged flag back');
  assert.deepEqual(await operations(), [['backup'], ['primary'], ['remove', photo], ['primary']], 'stage, remove, then restore only the primary');

  await block('image-and-rollback');
  await refusePhotoDelete();
  assert.equal(await bytes(photo), originalImage, 'a refused rollback still retains the exact image');
  const [staged, recovery] = await indexes();
  assert.equal(JSON.parse(staged).evidence.find(item => item.id === photo).imageRemoved, true, 'primary contains the staged flag');
  assert.equal(JSON.parse(recovery).evidence.find(item => item.id === photo).imageRemoved, false, 'backup keeps the last readable index');
  assert.equal((await record(photo)).imageAvailable, true, 'cold reload trusts actual image availability');
  assert.deepEqual(await record(neighbor), neighborRecord);
  assert.deepEqual(await connections(), retainedLinks);
  web.debugger.detach();
  const loaded = once(web, 'did-finish-load');
  web.reload();
  await loaded;
  await evalPage(ids => setup(ids), { note, other, foreign, photo, neighbor });
  await attachInput();
  assert.equal(await read(), originalRecord.note, 'browser reload reopens the stored annotation');
  assert.equal(await evalPage(() => document.querySelector('.lt21-album-detail img')?.getAttribute('src')), originalImage,
    'browser reload shows the exact image despite the interrupted flag');
  await type(photoDraft);
  const reloadedIndexes = await indexes();
  await click(deletePhoto);
  await escape();
  await assertCancelled(deletePhoto, photoDraft);
  assert.deepEqual(await indexes(), reloadedIndexes, 'cancelling after reload leaves both index copies intact');

  await block('image');
  await refusePhotoDelete();
  assert.deepEqual(await record(photo), originalRecord, 'the next writable rollback repairs a staged flag left by an earlier failure');
  await block('');
  await enter(deletePhoto);
  const removed = await toastAfter(confirm, async selector => {
    assert.equal(await focused(selector), true, 'the deliberate photo confirmation is focused');
    await press('Space', true);
  });
  assert.equal(removed, en ? 'Saved Changes. The game progress is kept up.' : 'Perubahan tersimpan. Progres permainan tetap dipertahankan.');
  assert.deepEqual(await operations(), [['backup'], ['primary'], ['remove', photo]], 'retry removes only the selected bytes after both index writes');
  assert.equal(await read(), photoDraft, 'deleting only the image keeps the open record and draft');
  const afterDelete = await record(photo);
  assert.deepEqual(afterDelete, { ...originalRecord, imageDataUrl: '', imageAvailable: false, imageRemoved: true });
  assert.equal(await bytes(photo), null);
  assert.equal(await bytes(neighbor), neighborImage);
  assert.deepEqual(await connections(), retainedLinks, 'image removal preserves the pinned record and its link');
  assert.equal(await evalPage(() => document.querySelector('.lt21-photo-placeholder')?.checkVisibility()), true, 'detail reflects the removed image');
  assert.equal(await toastAfter(save), savedToast);
  assert.equal((await record(photo)).note, photoDraft.trim(), 'explicit save persists the photo annotation after image removal');

  await pressEnter(back);
  await pressEnter(albumTab);
  await openCard(thumbnail(neighbor));
  await pointerClick(deletePhoto);
  assert.equal(await focused(confirm), true, 'pointer activation opens the photo review');
  await pointerClick(cancel);
  assert.equal(await focused(deletePhoto), true, 'pointer Cancel restores focus');
  assert.equal(await bytes(neighbor), neighborImage, 'pointer Cancel keeps the image');
  await pointerClick(deletePhoto);
  await pointerClick(confirm);
  assert.equal(await bytes(neighbor), null, 'the separate image was removed through the ordinary detail control');
  await pressEnter(back);
  assert.equal(await focused(action(neighbor)), true, 'a removed thumbnail falls back to the same photo’s text action');

  await pressEnter(boardTab);
  for (const refresh of [false, true]) {
    const temporary = await evalPage(() => { const id = fixture.addTemporaryNote(); fixture.refresh(); return id; });
    assert.ok(temporary, 'created disposable evidence for the missing-item case');
    await openCard(action(temporary));
    assert.equal(await evalPage(id => fixture.tryDeleteEvidence(id), temporary), true, 'the selected evidence disappears from the store');
    if (refresh) await evalPage(() => fixture.refresh());
    else await enter(back);
    assert.equal(await focused(boardTab), true, 'missing evidence falls back to the active Board tab');
  }
  await escape();
  assert.equal(await focused('#album-fixture-opener'), true, 'after a missing-item refresh, Escape closes the board normally');
  assert.deepEqual(await progress(), beforeProgress, 'review, retry and deliberate deletion preserve unrelated game progress');
  web.debugger.detach();
  return 'Held Enter and Space preserved notes, links and photo bytes. Fresh keyboard and pointer actions, Escape, reopen, and unrelated saves passed.';
}
