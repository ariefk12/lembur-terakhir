// First-minutes regression: plays the opening with real keyboard input (shared route helper)
// and checks the v90 onboarding beats: title card, HUD returning after it, reaching Reception,
// reading the attendance book, and the opt-in playtest recorder capturing those milestones.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { app } from 'electron';
import { createServer } from 'vite';
import { route } from './parking-route.mjs';

// Harness only: enable the recorder that players normally opt into with ?playtest=1.
function enableRecorder() {
  return { name: 'first-minutes-recorder', enforce: 'pre', transform(code, id) {
    if (!id.endsWith('/src/main.ts')) return;
    assert.ok(code.includes('if (playtestRequested())'), 'Playtest hook is present');
    return code.replace('if (playtestRequested())', 'if (true)');
  } };
}

const profiles = mkdtempSync(join(tmpdir(), 'lembur-first-minutes-'));
app.setPath('userData', profiles);
app.on('window-all-closed', () => {});
const exit = status => { try { rmSync(profiles, { recursive: true, force: true }); } finally { app.exit(status); } };
const timeout = setTimeout(() => { console.error('Timed out testing the first minutes'); exit(1); }, 170000);

app.whenReady().then(async () => {
  const server = await createServer({ cacheDir: join(profiles, 'vite-cache'), plugins: [enableRecorder()],
    server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
  try {
    await server.listen();
    for (const lang of ['id', 'en']) {
      let opening = null, afterCard = null, session = null, panel = '';
      await route(server.resolvedUrls.local[0], lang, {
        seed: 'V90-FIRST-MINUTES',
        async shift({ js }) {
          // The card plays over the opening shot and the HUD steps back while it does.
          opening = await js(() => ({ card: document.getElementById('lt-chapter-card')?.classList.contains('is-visible') ?? false,
            title: document.querySelector('.lt-chapter-card-title')?.textContent ?? '',
            hiddenHud: document.body.classList.contains('lt-cinematic-intro'),
            ariaHidden: document.getElementById('lt-chapter-card')?.getAttribute('aria-hidden') }));
          await new Promise(resolve => setTimeout(resolve, 4800));
          afterCard = await js(() => ({ card: document.getElementById('lt-chapter-card')?.classList.contains('is-visible') ?? false,
            hiddenHud: document.body.classList.contains('lt-cinematic-intro') }));
        },
        async reception(browser, stage) {
          if (stage !== 'after-register') return;
          const read = () => browser.js(() => ({ sessions: JSON.parse(localStorage.getItem('lembur_terakhir_playtest_v90') || '[]'),
            panel: document.querySelector('.lt-playtest-panel pre')?.textContent ?? '' }));
          for (let i = 0; i < 40 && !session; i++) {
            const result = await read();
            session = result.sessions.at(-1) ?? null; panel = result.panel;
            if (!session) await new Promise(resolve => setTimeout(resolve, 100));
          }
          await browser.js(() => { document.querySelector('.lt-playtest-panel button:last-of-type')?.click(); return true; });
        },
      });
      assert.ok(opening?.card, 'The chapter title card is visible as the shift opens ' + JSON.stringify(opening));
      assert.equal(opening.ariaHidden, 'true', 'The decorative card is hidden from assistive tech');
      assert.match(opening.title, lang === 'en' ? /Zero Hour Keeper/ : /Penunggu Jam Nol/);
      assert.ok(opening.hiddenHud, 'The HUD steps back while the card plays');
      assert.ok(afterCard && !afterCard.card && !afterCard.hiddenHud, 'The card ends and the HUD returns ' + JSON.stringify(afterCard));
      assert.ok(session, 'The playtest recorder stored a session');
      const m = session.milestones;
      assert.ok(Number.isFinite(m.firstMove) && Number.isFinite(m.reachedAtrium) && Number.isFinite(m.reachedReception) && Number.isFinite(m.readRegister),
        'All opening milestones were recorded ' + JSON.stringify(m));
      assert.ok(m.firstMove <= m.reachedAtrium && m.reachedAtrium <= m.reachedReception && m.reachedReception <= m.readRegister,
        'Milestones are in story order ' + JSON.stringify(m));
      assert.match(panel, lang === 'en' ? /Read the register: [\d.]+ s/ : /Membaca buku absen: [\d.]+ s/);
      console.log(`PASS first minutes (${lang})`, JSON.stringify({ milestones: m, counts: session.counts, calmSeconds: session.calmSeconds, peakDread: session.peakDread }));
    }
  } finally {
    await server.close();
    clearTimeout(timeout);
  }
}).then(() => exit(0)).catch(error => { console.error(error); exit(1); });
