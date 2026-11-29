import type { GameState } from './types';
import { DEMO_BUILD, DEMO_DECISIONS, type DemoOutcome } from './demo-config';
import { COMMERCIAL, submitPlaytestFeedback, trackCommercialEvent } from './commercial-config';
import './demo.css';

/** Deliberately excludes player/company names, saved profiles, photos and device identifiers. */
export function createDemoReport(state: GameState, outcome: DemoOutcome, answers: Record<string, string>) {
  const rating = (key: string) => /^[1-5]$/.test(answers[key] ?? '') ? Number(answers[key]) : null;
  const choice = (key: string) => ['yes', 'maybe', 'no', 'unsure'].includes(answers[key]) ? answers[key] : null;
  return {
    game: 'lembur-terakhir', schemaVersion: 1, build: DEMO_BUILD,
    protocol: 'four-decisions-v1', exportedAt: new Date().toISOString(), outcome,
    metrics: {
      activeSeconds: Math.max(0, Math.round(state.runDurationSec ?? 0)),
      correctDecisions: state.correctDecisions, wrongDecisions: state.wrongDecisions,
      revisionsCompleted: state.revisionsCompleted,
      decisions: state.history.map(item => ({ floor: item.floor, choice: item.playerChoice, correct: item.correct })),
    },
    feedback: {
      clarity: rating('clarity'), enjoyment: rating('enjoyment'), tension: rating('tension'),
      wouldContinue: choice('continue'), wouldBuyAt49000IDR: choice('buy'),
      comment: (answers.comment ?? '').trim().slice(0, 1200),
    },
  };
}

export function createDemoEndScreen(state: GameState, outcome: DemoOutcome, onMenu: () => void): HTMLElement {
  const screen = document.createElement('div');
  screen.className = 'lt-start-screen lt-home lt-demo-end interactive-ui';
  const completed = outcome === 'completed';
  const seconds = Math.max(0, Math.round(state.runDurationSec ?? 0));
  const ratingField = (id: string, label: string, low: string, high: string) => `
    <label>${label}<select name="${id}"><option value="">Pilih (opsional)</option>
      <option value="1">1 · ${low}</option><option value="2">2</option><option value="3">3</option>
      <option value="4">4</option><option value="5">5 · ${high}</option></select></label>`;
  const choiceField = (id: string, label: string) => `
    <label>${label}<select name="${id}"><option value="">Pilih (opsional)</option>
      <option value="yes">Ya</option><option value="maybe">Mungkin</option>
      <option value="no">Tidak</option><option value="unsure">Belum tahu</option></select></label>`;
  screen.innerHTML = `
    <main class="lt-home-shell" aria-labelledby="lt-demo-end-title">
      <div class="lt-home-meta"><span>LEMBUR TERAKHIR · PLAYTEST</span><span>v${DEMO_BUILD}</span></div>
      <header class="lt-demo-heading"><h1 id="lt-demo-end-title" tabindex="-1">${completed ? 'Kamu boleh pulang.' : 'Shift berhenti di sini.'}</h1>
        <p>${completed ? `${DEMO_DECISIONS} keputusan terakhir berhasil. Demo selesai.` : outcome === 'quit' ? 'Demo diakhiri. Ceritakan bagian yang membuatmu berhenti.' : 'Kewarasan habis. Pengalamanmu tetap berguna untuk memperbaiki demo.'}</p>
        <p class="lt-demo-stats">Waktu bermain aktif: ${Math.floor(seconds / 60)}m ${seconds % 60}d · ${state.correctDecisions} pilihan tepat · ${state.wrongDecisions} keliru</p>
      </header>
      <section class="lt-demo-store" aria-label="Versi Lengkap Lembur Terakhir">
        <h2>Lanjutkan ke Versi Lengkap</h2>
        <p>Buka 100+ anomali kantor, Shift Harian Nasional, cerita lengkap Penunggu Jam Nol (50 misi), Bus Terakhir, Terminal Subuh, dan arsip investigasi penuh — tanpa iklan.</p>
        <div class="lt-demo-store-actions">
          <a class="lt-btn lt-btn-primary" href="${COMMERCIAL.lynkBuyUrl}" target="_blank" rel="noopener noreferrer" data-store-cta="lynk">Beli PC Lengkap · ${COMMERCIAL.priceIdrLabel} (QRIS)</a>
          <a class="lt-btn lt-btn-secondary" href="${COMMERCIAL.steamWishlistUrl}" target="_blank" rel="noopener noreferrer" data-store-cta="steam">Wishlist di Steam</a>
          <a class="lt-btn lt-btn-secondary" href="${COMMERCIAL.itchUrl}" target="_blank" rel="noopener noreferrer" data-store-cta="itch">Beli di itch.io (${COMMERCIAL.priceUsdLabel})</a>
          <a class="lt-btn lt-btn-secondary" href="${COMMERCIAL.trakteerUrl}" target="_blank" rel="noopener noreferrer" data-store-cta="trakteer">Traktir Kopi Lembur</a>
        </div>
      </section>
      <form id="lt-demo-feedback" class="lt-demo-form">
        <h2>Kirim Masukan Singkat (Opsional)</h2><p>Bantu kami menyempurnakan versi penuh. Tidak perlu menulis nama atau kontak.</p>
        <div class="lt-demo-ratings">
          ${ratingField('clarity', 'Aturannya jelas?', 'Membingungkan', 'Sangat jelas')}
          ${ratingField('enjoyment', 'Seberapa seru?', 'Tidak seru', 'Sangat seru')}
          ${ratingField('tension', 'Seberapa menegangkan?', 'Tidak tegang', 'Sangat tegang')}
        </div>
        ${choiceField('continue', 'Ingin melanjutkan ke versi lengkap?')}
        ${choiceField('buy', `Tertarik membeli versi lengkap di ${COMMERCIAL.priceIdrLabel}?`)}
        <label>Bagian terbaik, membingungkan, atau alasan berhenti<textarea name="comment" rows="3" maxlength="1200" placeholder="Tulis pengalamanmu (opsional)"></textarea></label>
        <button class="lt-btn lt-btn-secondary" type="submit" id="lt-demo-download">Kirim &amp; unduh feedback</button>
        <p id="lt-demo-report-status" role="status" aria-live="polite"></p>
      </form>
      <button class="lt-btn lt-btn-secondary" type="button" id="lt-demo-menu">Kembali ke menu demo</button>
    </main>`;
  screen.querySelectorAll<HTMLAnchorElement>('[data-store-cta]').forEach(link => {
    link.addEventListener('click', () => trackCommercialEvent('demo_store_cta', { target: link.dataset.storeCta || 'unknown', outcome }));
  });
  screen.querySelector('form')!.addEventListener('submit', event => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const answers = Object.fromEntries(new FormData(form).entries()) as Record<string, string>;
    const report = createDemoReport(state, outcome, answers);
    void submitPlaytestFeedback(report);
    const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `lembur-terakhir-demo-${Date.now()}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    screen.querySelector('#lt-demo-report-status')!.textContent = 'Terima kasih! Masukan dikirim & salinan laporan tersimpan di perangkatmu.';
  });
  screen.querySelector('#lt-demo-menu')!.addEventListener('click', onMenu);
  screen.addEventListener('pointerdown', event => event.stopPropagation());
  queueMicrotask(() => screen.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true }));
  return screen;
}
