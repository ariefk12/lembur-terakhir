import type { StealthState } from './controls';

/** Compact posture controls stay outside the mobile joystick and action-button zones. */
export class StealthUI {
  private element:HTMLElement;
  private crouch:HTMLButtonElement;
  private meter:HTMLElement;
  private status:HTMLElement;
  private phase:HTMLElement;
  private key='';
  private readonly touchHUD=window.matchMedia('(pointer: coarse)').matches;
  constructor(callbacks:{onCrouch():void;onPeek(side:-1|0|1):void}) {
    const style=document.createElement('style');style.textContent=`
      #lt-stealth21[hidden]{display:none}#lt-stealth21{position:fixed;left:12px;bottom:18px;z-index:32;width:206px;border:1px solid #779c84;border-radius:6px;background:#102921ed;color:#d8e3c4;font:9px/1.5 monospace;padding:8px;pointer-events:auto}#lt-stealth21 .stealth21-line{display:flex;justify-content:space-between;gap:8px}#lt-stealth21 [data-stealth-phase]{display:block;font-size:8px;color:#b9c7a4;min-height:12px;margin:4px 0}#lt-stealth21 .stealth21-meter{height:4px;background:#27483a;margin:5px 0 7px;border-radius:3px;overflow:hidden}#lt-stealth21 [data-stealth-noise]{height:100%;display:block;background:#a1c8ab;transition:width .15s}#lt-stealth21 .stealth21-buttons{display:flex;gap:5px}#lt-stealth21 button{min-height:33px;border:1px solid #7a9270;border-radius:4px;background:#244633;color:#dfdfba;font:9px monospace;padding:5px;cursor:pointer;touch-action:none}#lt-stealth21 button:first-child{flex:1}#lt-stealth21 button[aria-pressed=true]{background:#536742;border-color:#d9cf9b}#lt-stealth21 button:focus-visible{outline:2px solid #e5d5a6;outline-offset:2px}
      body.is-hotel27 #lt-stealth21{left:auto;right:8px;top:128px;bottom:auto;width:118px;padding:4px;background:#102921bb}
      body.is-hotel27 #lt-stealth21 :is(.stealth21-line,.stealth21-meter,[data-stealth-phase],[data-stealth-peek]){display:none}
      body.is-hotel27 #lt-stealth21 [data-stealth-crouch]{min-height:44px;font-size:11px}
      @media(max-width:640px) and (min-height:501px){#lt-stealth21{left:auto;right:8px;top:118px;bottom:auto;width:166px;padding:7px;font-size:8px}#lt-stealth21 button{min-height:33px;font-size:8px}#lt-stealth21 [data-stealth-phase]{font-size:7px;max-height:24px;overflow:hidden}}
      @media(max-height:500px) and (orientation:landscape){#lt-stealth21{left:auto;right:8px;top:80px;bottom:auto;width:162px;padding:5px}#lt-stealth21 button{min-height:29px;font-size:8px}#lt-stealth21 [data-stealth-phase]{font-size:7px;margin:2px 0}}
    `;document.head.append(style);
    this.element=document.createElement('aside');this.element.id='lt-stealth21';this.element.className='interactive-ui';this.element.hidden=true;
    this.element.setAttribute('aria-label','Postur dan kebisingan');
    this.element.innerHTML='<div class="stealth21-line"><b>KEBISINGAN</b><span data-stealth-status>Hening</span></div><div class="stealth21-meter" role="meter" aria-label="Kebisingan langkah" aria-valuemin="0" aria-valuemax="100"><i data-stealth-noise></i></div><small data-stealth-phase></small><div class="stealth21-buttons"><button type="button" data-stealth-crouch aria-pressed="false">Merunduk [Ctrl]</button><button type="button" data-stealth-peek="-1" aria-label="Tahan untuk mengintip kiri, Z">◀ Z</button><button type="button" data-stealth-peek="1" aria-label="Tahan untuk mengintip kanan, V">V ▶</button></div>';
    (document.getElementById('ui-root')||document.body).append(this.element);
    this.crouch=this.element.querySelector('[data-stealth-crouch]')!;
    this.meter=this.element.querySelector('[data-stealth-noise]')!;
    this.status=this.element.querySelector('[data-stealth-status]')!;
    this.phase=this.element.querySelector('[data-stealth-phase]')!;
    this.crouch.addEventListener('click',()=>callbacks.onCrouch());
    for(const button of this.element.querySelectorAll<HTMLButtonElement>('[data-stealth-peek]')){
      const side=Number(button.dataset.stealthPeek) as -1|1;
      if(this.touchHUD){button.textContent=side===-1?'◀':'▶';button.setAttribute('aria-label',side===-1?'Tahan untuk mengintip kiri':'Tahan untuk mengintip kanan');}
      button.addEventListener('pointerdown',event=>{event.preventDefault();event.stopPropagation();button.setPointerCapture(event.pointerId);callbacks.onPeek(side);});
      for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,()=>callbacks.onPeek(0));
      button.addEventListener('keydown',event=>{if(event.key===' '||event.key==='Enter'){event.preventDefault();callbacks.onPeek(side);}});
      button.addEventListener('keyup',()=>callbacks.onPeek(0));
      button.addEventListener('blur',()=>callbacks.onPeek(0));
    }
    this.element.addEventListener('pointerdown',event=>event.stopPropagation());
  }
  update(state:StealthState,visible:boolean,phaseLabel='') {
    this.element.hidden=!visible;if(!visible)return;
    const level=Math.max(0,Math.min(1,state.noise)),label=level>.7?'Bising':level>.25?'Langkah':level>.05?'Pelan':'Hening';
    this.meter.style.width=`${Math.round(level*100)}%`;this.meter.style.background=level>.7?'#e3a16b':level>.25?'#cecb8f':'#a1c8ab';
    this.meter.parentElement!.setAttribute('aria-valuenow',String(Math.round(level*100)));
    const key=[state.crouching,state.canStand,state.peeking,label,phaseLabel].join('|');if(key===this.key)return;this.key=key;
    this.status.textContent=label;this.crouch.setAttribute('aria-pressed',String(state.crouching));
    this.crouch.textContent=(state.crouching?'Berdiri':'Merunduk')+(this.touchHUD?'':' [Ctrl]');
    this.crouch.title=state.crouching&&!state.canStand?'Ruang di atas kepala terhalang; bergerak keluar sebelum berdiri.':'Merunduk membuat langkah lebih pelan dan tubuh lebih rendah.';
    this.phase.textContent=state.crouching&&!state.canStand?'Perabot di atas kepala':state.peeking?'Mengintip dari balik sudut':phaseLabel;
    this.element.querySelectorAll<HTMLElement>('[data-stealth-peek]').forEach(button=>button.setAttribute('aria-pressed',String(Number(button.dataset.stealthPeek)===state.peeking)));
  }
}
