/** Keep startup failures readable even when the 3D renderer cannot create a canvas. */
export function startGame(start: () => void, language: 'id' | 'en' = 'id'): void {
  try {
    start();
    document.getElementById('lt-boot')?.remove();
  } catch (error) {
    console.error('Game initialization failed', error);
    const graphics = error instanceof Error && /creating WebGL context/i.test(error.message);
    const english = language === 'en';
    const screen = document.createElement('main');
    screen.style.cssText = 'position:fixed;inset:0;z-index:10000;display:grid;align-content:center;justify-items:start;gap:12px;padding:clamp(18px,8vw,96px);overflow:auto;background:#07120f;color:#f2ecd9;font:16px/1.5 system-ui;pointer-events:auto';
    const title = document.createElement('h1');
    title.textContent = english ? 'The game could not start' : 'Game belum bisa dibuka';
    const message = document.createElement('p');
    if (graphics) {
      message.textContent = english
        ? 'The 3D display needs WebGL 2. Enable graphics acceleration in your browser or try another browser with WebGL 2 support.'
        : 'Tampilan 3D membutuhkan WebGL 2. Aktifkan akselerasi grafis di browser atau coba browser lain yang mendukung WebGL 2.';
    } else {
      message.textContent = english ? 'Reload to try opening the game again.' : 'Muat ulang untuk mencoba membuka game kembali.';
    }
    const reload = document.createElement('button');
    reload.textContent = english ? 'Reload' : 'Muat ulang';
    reload.style.cssText = 'min-height:44px;padding:8px 20px;font:inherit;cursor:pointer';
    reload.addEventListener('click', () => location.reload());
    screen.append(title, message, reload);
    document.body.replaceChildren(screen);
    reload.focus();
  }
}
