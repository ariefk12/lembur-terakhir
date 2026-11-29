export interface GhostGuideSnapshot {
  episode?: boolean;
  key: string;
  title: string;
  room: string;
  distance: number;
  direction: string;
  visible: boolean;
}

/** A persistent, dismissible location hint for the currently active apparition. */
export class GhostGuideUI {
  private element: HTMLElement;
  private dismissed = new Set<string>();
  private currentKey = '';
  private lastText = '';
  private framingTimer?: number;
  constructor(onFaceGhost: () => boolean) {
    this.element = document.createElement('div');
    this.element.id = 'lt-ghost-guide';
    this.element.className = 'lt-tutorial-chip interactive-ui';
    this.element.hidden = true;
    this.element.setAttribute('role','region');
    this.element.setAttribute('aria-label','Petunjuk lokasi hantu');
    this.element.innerHTML = '<span>PENAMPAKAN</span><p></p><button type="button" data-face-ghost>Hadap</button><button type="button" data-dismiss-ghost aria-label="Sembunyikan petunjuk hantu">✕</button>';
    const face = this.element.querySelector<HTMLButtonElement>('[data-face-ghost]')!;
    if (window.matchMedia('(pointer: coarse)').matches) face.textContent = 'Lihat penunggu';
    face.addEventListener('click',()=>{
      if (!onFaceGhost()) return;
      this.stopFraming();
      document.body.classList.add('lt-framing-apparition');
      this.framingTimer = window.setTimeout(() => this.stopFraming(), 3200);
    });
    this.element.querySelector('[data-dismiss-ghost]')!.addEventListener('click',()=>{
      this.dismissed.add(this.currentKey);this.element.hidden=true;
    });
    this.element.addEventListener('pointerdown',event=>event.stopPropagation());
    (document.getElementById('ui-root')||document.body).append(this.element);
  }
  update(snapshot: GhostGuideSnapshot | null): void {
    if (this.framingTimer !== undefined && snapshot?.key !== this.currentKey) this.stopFraming();
    this.element.hidden = !snapshot || this.dismissed.has(snapshot.key);
    if(!snapshot)return;
    this.currentKey=snapshot.key;
    const text=snapshot.visible
      ? `${snapshot.title} · ${snapshot.room} · ${Math.round(snapshot.distance)} m · ${snapshot.direction}. ${snapshot.episode?'C: foto · I: cara menghadapi penunggu.':'C: foto. Ada hantu → pintu darurat.'}`
      : `${snapshot.title} memudar. Mundur dua langkah; wujudnya akan kembali.`;
    if(text!==this.lastText){this.element.querySelector('p')!.textContent=text;this.lastText=text;}
  }
  private stopFraming(): void {
    window.clearTimeout(this.framingTimer);
    this.framingTimer = undefined;
    document.body.classList.remove('lt-framing-apparition');
  }
}
