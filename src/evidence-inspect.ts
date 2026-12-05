/**
 * Close-up inspection for paper evidence (letters, tickets, case sheets, Polaroids).
 * A sheet "lifts" toward the player when it opens and tilts under a mouse as if
 * held up to the flashlight. Pure CSS transforms on existing elements: text stays
 * selectable, scrollable and readable by assistive tech, and touch scrolling is
 * never hijacked (tilt follows mouse pointers only).
 */
const SELECTOR = '.film50-paper,.claim55-paper,.mail34-document,.queue57-ticket,.lt-lightbox-polaroid';

export class EvidenceInspect {
  private active: HTMLElement | null = null;
  private frame = 0;
  private pending: { el: HTMLElement; x: number; y: number } | null = null;

  constructor(onReveal?: () => void) {
    this.injectStyles();
    if (onReveal) {
      let lastReveal = 0;
      new MutationObserver(records => {
        const now = performance.now();
        if (now - lastReveal < 400) return;
        for (const record of records) for (const node of record.addedNodes) {
          if (node instanceof Element && (node.matches(SELECTOR) || node.querySelector(SELECTOR))) { lastReveal = now; onReveal(); return; }
        }
      }).observe(document.getElementById('ui-root') || document.body, { childList: true, subtree: true });
    }
    document.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || document.body.classList.contains('lt-comfort-reduced-effects')) return;
      const target = (event.target as Element | null)?.closest?.(SELECTOR) as HTMLElement | null;
      if (target !== this.active) { this.reset(); this.active = target; }
      if (!target) return;
      const rect = target.getBoundingClientRect();
      if (rect.width < 40 || rect.height < 30) return;
      this.pending = { el: target, x: (event.clientX - rect.left) / rect.width - 0.5, y: (event.clientY - rect.top) / rect.height - 0.5 };
      if (!this.frame) this.frame = requestAnimationFrame(() => this.flush());
    }, { passive: true });
    document.addEventListener('pointerleave', () => this.reset(), { passive: true });
  }

  private flush(): void {
    this.frame = 0;
    const p = this.pending;
    if (!p) return;
    p.el.style.setProperty('--lt-tilt-x', (-p.y * 5).toFixed(2) + 'deg');
    p.el.style.setProperty('--lt-tilt-y', (p.x * 6).toFixed(2) + 'deg');
    p.el.style.setProperty('--lt-sheen', (0.5 + p.x * 0.5).toFixed(3));
    p.el.classList.add('lt-inspecting');
  }

  private reset(): void {
    if (!this.active) return;
    this.active.classList.remove('lt-inspecting');
    this.active.style.removeProperty('--lt-tilt-x');
    this.active.style.removeProperty('--lt-tilt-y');
    this.active = null;
  }

  private injectStyles(): void {
    if (document.getElementById('lt-evidence-inspect-style')) return;
    const style = document.createElement('style');
    style.id = 'lt-evidence-inspect-style';
    style.textContent = `
      :is(${SELECTOR}){transform-origin:50% 55%;transform:perspective(1100px) rotateX(var(--lt-tilt-x,0deg)) rotateY(var(--lt-tilt-y,0deg));
        transition:transform .28s cubic-bezier(.2,.7,.2,1),box-shadow .28s ease;box-shadow:0 10px 26px rgba(0,0,0,.34),0 2px 0 rgba(0,0,0,.18);
        animation:lt-evidence-lift .48s cubic-bezier(.2,.75,.2,1) both}
      :is(${SELECTOR}).lt-inspecting{box-shadow:calc(var(--lt-sheen,.5) * -18px + 9px) 16px 34px rgba(0,0,0,.42),0 2px 0 rgba(0,0,0,.2)}
      @keyframes lt-evidence-lift{from{opacity:.35;transform:perspective(1100px) translateY(14px) rotateX(14deg) scale(.965)}to{opacity:1}}
      body.lt-comfort-reduced-effects :is(${SELECTOR}){animation:none;transform:none;transition:none}
      @media (prefers-reduced-motion: reduce){:is(${SELECTOR}){animation:none;transform:none;transition:none}}
    `;
    document.head.append(style);
  }
}
