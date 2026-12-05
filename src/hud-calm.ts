/**
 * Diegetic HUD rhythm: while the player is simply walking, secondary panels
 * (vitals, tools, mini-map, objective dock) recede so the corridor fills the
 * screen. They return at full strength the moment the player stops, danger
 * rises, a panel is hovered or focused, or a touch lands on the HUD.
 *
 * Opacity only: every control stays visible, focusable and clickable.
 */
export class HudCalm {
  private movingFor = 0;
  private stillFor = 0;
  private calm = false;
  private holdUntil = 0;

  constructor() {
    this.injectStyles();
    const wake = () => { this.holdUntil = performance.now() + 2500; this.apply(false); };
    document.addEventListener('focusin', event => {
      if ((event.target as Element | null)?.closest?.('.lt-hud-left,.lt-hud-right,.lt-minimap-card,#lt26-hud-dock,#lt-focus-ui')) wake();
    });
    document.addEventListener('pointerdown', event => {
      if ((event.target as Element | null)?.closest?.('.lt-hud-left,.lt-hud-right,.lt-minimap-card,#lt26-hud-dock,#lt-focus-ui')) wake();
    }, { passive: true });
  }

  update(dt: number, state: { live: boolean; moving: boolean; dread: number; reduced: boolean }): void {
    const step = Math.max(0, Math.min(0.1, dt));
    if (!state.live || state.dread > 0.45 || performance.now() < this.holdUntil) {
      this.movingFor = 0; this.stillFor = 0; this.apply(false); return;
    }
    if (state.moving) { this.movingFor += step; this.stillFor = 0; }
    else { this.stillFor += step; this.movingFor = 0; }
    if (!this.calm && this.movingFor > 0.8) this.apply(true);
    else if (this.calm && this.stillFor > 0.9) this.apply(false);
  }

  private apply(calm: boolean): void {
    if (calm === this.calm) return;
    this.calm = calm;
    document.body.classList.toggle('lt-hud-calm', calm);
  }

  private injectStyles(): void {
    if (document.getElementById('lt-hud-calm-style')) return;
    const style = document.createElement('style');
    style.id = 'lt-hud-calm-style';
    style.textContent = `
      .lt-hud-left,.lt-hud-right,.lt-minimap-card,#lt26-hud-dock{transition:opacity .35s ease}
      body.lt-hud-calm .lt-hud-left,body.lt-hud-calm .lt-hud-right,body.lt-hud-calm .lt-minimap-card{opacity:.34;transition:opacity 1.1s ease}
      body.lt-hud-calm #lt26-hud-dock{opacity:.62;transition:opacity 1.1s ease}
      body.lt-hud-calm .lt-hud-left:hover,body.lt-hud-calm .lt-hud-right:hover,body.lt-hud-calm .lt-minimap-card:hover,
      body.lt-hud-calm .lt-hud-left:focus-within,body.lt-hud-calm .lt-hud-right:focus-within,body.lt-hud-calm .lt-minimap-card:focus-within,
      body.lt-hud-calm #lt26-hud-dock:hover,body.lt-hud-calm #lt26-hud-dock:focus-within{opacity:1;transition:opacity .2s ease}
      body.lt-comfort-reduced-effects .lt-hud-left,body.lt-comfort-reduced-effects .lt-hud-right,body.lt-comfort-reduced-effects .lt-minimap-card,body.lt-comfort-reduced-effects #lt26-hud-dock{transition:none}
    `;
    document.head.append(style);
  }
}
