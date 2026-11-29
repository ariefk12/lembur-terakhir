import { gameStorage } from './game-storage';

const STORE = 'lembur_terakhir_touch_layout_v28';
const controls = [
  ['lt-joystick-zone', 'Joystick'], ['lt-touch-sprint', 'Lari'], ['lt-touch-flashlight', 'Senter'],
  ['lt-touch-uv', 'UV'], ['lt-touch-photo', 'Foto'], ['lt-touch-turn180', '180°'], ['lt-touch-interact', 'Interaksi'],
] as const;
type Control = typeof controls[number][0];
type Orientation = 'portrait' | 'landscape';
type Position = { x:number; y:number };
type Layout = Partial<Record<Control, Position>>;
type Saved = Record<Orientation, Layout>;
const bounded = (n:number, min:number, max:number) => Math.max(min, Math.min(max, n));
const orientation = ():Orientation => innerWidth > innerHeight ? 'landscape' : 'portrait';
const leftHanded = () => document.body.classList.contains('lt-comfort-left-handed');

function readLayout():Saved {
  const layouts:Saved = {portrait:{}, landscape:{}};
  try {
    const data=JSON.parse(gameStorage.getItem(STORE)||'null');
    for(const key of ['portrait','landscape'] as const) for(const [id] of controls) {
      const pos=data?.[key]?.[id];
      if(Number.isFinite(pos?.x)&&Number.isFinite(pos?.y)) layouts[key][id]={x:bounded(pos.x,0,1),y:bounded(pos.y,0,1)};
    }
  } catch { /* Use the standard arrangement until the next save. */ }
  return layouts;
}

export class TouchLayout {
  private saved = readLayout();
  private host:HTMLElement|null=null;
  private applied=new Map<Control,Position>();
  private resizeObserver=new ResizeObserver(()=>this.schedule());
  private frame=0;
  private dialog:HTMLDialogElement|null=null;
  private refreshEditor: (()=>void)|null=null;
  constructor() {
    window.addEventListener('resize',()=>{this.apply();this.refreshEditor?.();});
    window.visualViewport?.addEventListener('resize',()=>this.schedule());
    const style=document.createElement('style');
    style.textContent=`
      #lt-touch-controls.lt28-arranged .lt-mobile-actions{pointer-events:none}
      #lt-touch-controls.lt28-arranged .lt-mob-btn{pointer-events:auto}
      #lt28-touch-editor{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;box-sizing:border-box;border:0;padding:0;color:#e5e8da;background:#101e1cf7;overflow:hidden;font:13px/1.35 monospace;touch-action:none}
      #lt28-touch-editor::backdrop{background:#091311}
      #lt28-touch-editor .lt28-editor-toolbar{position:absolute;top:max(6px,env(safe-area-inset-top));left:6px;right:6px;z-index:2;pointer-events:none}
      #lt28-touch-editor header{display:flex;align-items:center;flex-wrap:wrap;gap:5px}
      #lt28-touch-editor header strong{margin-right:auto}#lt28-touch-editor button{border:1px solid #8eaa98;background:#223e35;color:#f2eece;border-radius:7px;min-height:36px;padding:5px 8px;cursor:pointer;touch-action:none;pointer-events:auto;font:inherit}
      #lt28-touch-editor .lt28-pad{position:absolute;transform:translate(-50%,-50%);border-radius:50%;user-select:none;-webkit-user-select:none;padding:0;font:700 10px monospace;box-shadow:0 4px 16px #0006}
      #lt28-touch-editor .lt28-pad:focus-visible{outline:3px solid #f7d795}
      #lt28-touch-editor .lt28-editor-hint{margin:8px 4px 0;color:#bfd2c5;font:11px/1.4 monospace}
    `;
    document.head.append(style);
  }

  /** Track HUD reconstruction, resize and handedness without moving the original input listeners. */
  attach():void {
    const host = document.getElementById('lt-touch-controls');
    if(host!==this.host){
      this.resizeObserver.disconnect();this.applied.clear();this.host=host;
      if(host){this.resizeObserver.observe(host);for(const [id] of controls){const node=document.getElementById(id);if(node)this.resizeObserver.observe(node);}}
    }
    this.schedule();
  }
  private schedule():void {
    if(this.frame)return;
    this.frame=requestAnimationFrame(()=>{this.frame=0;this.apply();});
  }
  private apply():void {
    const host=this.host;
    if(!host||!host.isConnected||!host.getClientRects().length)return;
    const layout=this.saved[orientation()];
    host.classList.toggle('lt28-arranged',Object.keys(layout).length>0);
    for(const [id] of controls) {
      const node=document.getElementById(id);
      if(!node)continue;
      const pos=layout[id];
      if(!pos){if(this.applied.delete(id))node.style.removeProperty('translate');continue;}
      const rect=node.getBoundingClientRect(),previous=this.applied.get(id)??{x:0,y:0};
      const x=bounded((leftHanded()?1-pos.x:pos.x)*innerWidth,rect.width/2+4,innerWidth-rect.width/2-4);
      const y=bounded(pos.y*innerHeight,rect.height/2+4,innerHeight-rect.height/2-4);
      const shift={x:Math.round(x-rect.left-rect.width/2+previous.x),y:Math.round(y-rect.top-rect.height/2+previous.y)};
      node.style.translate=shift.x+'px '+shift.y+'px';this.applied.set(id,shift);
    }
  }

  open(trigger:HTMLElement):void {
    if(this.dialog)return;
    const draft:Saved=structuredClone(this.saved);
    const dialog=document.createElement('dialog');dialog.id='lt28-touch-editor';
    dialog.setAttribute('aria-label','Atur posisi kontrol sentuh');
    dialog.innerHTML=`<div class="lt28-editor-toolbar"><header><strong></strong>
      <button type="button" data-layout-reset>Reset</button><button type="button" data-layout-cancel>Batal</button>
      <button type="button" data-layout-save>Simpan</button><button type="button" data-layout-session hidden>Gunakan untuk sesi ini</button>
      </header><p class="lt28-editor-hint" role="status">Geser tombol ke tempat yang nyaman. Putar HP untuk mengatur orientasi lain.</p></div>`;
    this.dialog=dialog;document.body.append(dialog);dialog.showModal();
    const buttons=new Map<Control,HTMLButtonElement>();
    const remember=(id:Control,x:number,y:number)=>{
      draft[orientation()][id]={x:bounded(leftHanded()?1-x/innerWidth:x/innerWidth,0,1),y:bounded(y/innerHeight,0,1)};
    };
    const draw=()=>{
      const key=orientation(), mirrored=leftHanded();
      dialog.querySelector('strong')!.textContent=key==='portrait'?'Kontrol · Tegak':'Kontrol · Mendatar';
      for(const [index,[id]] of controls.entries()) {
        const button=buttons.get(id)!;
        const real=document.getElementById(id)?.getBoundingClientRect();
        const large=document.body.classList.contains('lt-comfort-large-touch');
        const size=real?.width|| (index===0?100:index===6?68:large?52:44);
        const height=real?.height||size;
        button.style.width=size+'px';button.style.height=height+'px';
        const rowGap=large?56:50;
        const fallbackX=index===0?size/2+14:index<5?innerWidth-34-(4-index)*rowGap:index===5?innerWidth-102:innerWidth-45;
        const fallbackY=innerHeight-(index===0?76:index<5?108:45);
        const prior=this.applied.get(id)??{x:0,y:0},pos=draft[key][id];
        const naturalX=real?.width?real.left+real.width/2-prior.x:(mirrored?innerWidth-fallbackX:fallbackX);
        const naturalY=real?.height?real.top+real.height/2-prior.y:fallbackY;
        const x=pos?(mirrored?1-pos.x:pos.x)*innerWidth:naturalX;
        const y=pos?pos.y*innerHeight:naturalY;
        button.style.left=bounded(x,size/2+4,innerWidth-size/2-4)+'px';
        button.style.top=bounded(y,height/2+4,innerHeight-height/2-4)+'px';
      }
    };
    const overlaps = (button:HTMLElement) => {
      const r=button.getBoundingClientRect();
      return [...buttons.values()].some(other=>{
        if(other===button)return false;
        const q=other.getBoundingClientRect();
        return r.left+2<q.right && q.left+2<r.right && r.top+2<q.bottom && q.top+2<r.bottom;
      });
    };
    const previewMove=(button:HTMLElement,x:number,y:number):Position=>{
      const r=button.getBoundingClientRect(),toolbar=dialog.querySelector('header')!.getBoundingClientRect();
      x=bounded(x,r.width/2+4,innerWidth-r.width/2-4);y=bounded(y,toolbar.bottom+r.height/2+4,innerHeight-r.height/2-4);
      button.style.left=x+'px';button.style.top=y+'px';
      return {x,y};
    };
    const commitMove=(id:Control,button:HTMLElement,x:number,y:number)=>{
      const position=previewMove(button,x,y);
      if(!overlaps(button)){
        remember(id,position.x,position.y);
        return;
      }
      draw();dialog.querySelector('.lt28-editor-hint')!.textContent='Tempat itu ditempati kontrol lain. Geser ke bagian layar yang kosong.';
    };
    let drag: {
      button: HTMLButtonElement;
      pointerId: number;
      dx: number;
      dy: number;
      orientation: Orientation;
      moved: boolean;
    } | null = null;
    const cancelDrag = () => {
      if (!drag) return;
      const { button, pointerId } = drag;
      drag = null;
      if (button.hasPointerCapture(pointerId)) button.releasePointerCapture(pointerId);
      draw();
    };
    for(const [id,label] of controls) {
      const button=document.createElement('button');button.type='button';button.textContent=label;button.className='lt28-pad';button.dataset.layoutControl=id;
      button.setAttribute('aria-label','Geser '+label);dialog.append(button);buttons.set(id,button);
      button.addEventListener('pointerdown', e => {
        if (drag || e.button !== 0) return;
        const rect = button.getBoundingClientRect();
        button.setPointerCapture(e.pointerId);
        drag = {
          button, pointerId: e.pointerId,
          dx: e.clientX - rect.left - rect.width / 2,
          dy: e.clientY - rect.top - rect.height / 2,
          orientation: orientation(), moved: false,
        };
      });
      button.addEventListener('pointermove', e => {
        if (drag?.pointerId !== e.pointerId || drag.button !== button) return;
        if (drag.orientation !== orientation()) {
          cancelDrag();
          return;
        }
        previewMove(button, e.clientX - drag.dx, e.clientY - drag.dy);
        drag.moved = true;
      });
      button.addEventListener('pointerup', e => {
        if (drag?.pointerId !== e.pointerId || drag.button !== button) return;
        if (drag.orientation !== orientation()) {
          cancelDrag();
          return;
        }
        const { dx, dy, moved } = drag;
        drag = null;
        if (moved) commitMove(id, button, e.clientX - dx, e.clientY - dy);
      });
      const cancelPointer = (e: PointerEvent) => {
        if (drag?.pointerId === e.pointerId && drag.button === button) cancelDrag();
      };
      button.addEventListener('pointercancel', cancelPointer);
      button.addEventListener('lostpointercapture', cancelPointer);
      button.addEventListener('keydown',e=>{
        if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
        e.preventDefault();e.stopPropagation();cancelDrag();
        const r=button.getBoundingClientRect();
        commitMove(id,button,r.left+r.width/2+(e.key==='ArrowRight'?8:e.key==='ArrowLeft'?-8:0),r.top+r.height/2+(e.key==='ArrowDown'?8:e.key==='ArrowUp'?-8:0));
      });
    }
    const close=()=>{dialog.close();dialog.remove();this.dialog=null;this.refreshEditor=null;trigger.focus({preventScroll:true});};
    const applyDraft=()=>{this.saved=draft;close();this.attach();};
    const save=dialog.querySelector<HTMLButtonElement>('[data-layout-save]')!;
    const session=dialog.querySelector<HTMLButtonElement>('[data-layout-session]')!;
    dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
    dialog.addEventListener('keydown',e=>e.stopPropagation());
    dialog.querySelector('[data-layout-reset]')!.addEventListener('click',()=>{cancelDrag();draft[orientation()]={};draw();});
    dialog.querySelector('[data-layout-cancel]')!.addEventListener('click',close);
    session.addEventListener('click',applyDraft);
    save.addEventListener('click',()=>{
      cancelDrag();
      try{gameStorage.setItem(STORE,JSON.stringify(draft));}
      catch {
        dialog.querySelector('.lt28-editor-hint')!.textContent='Susunan kontrol belum tersimpan di perangkat ini. Coba simpan lagi, atau gunakan susunan ini sampai halaman dimuat ulang.';
        session.hidden=false;
        save.focus();
        return;
      }
      applyDraft();
    });
    this.refreshEditor = () => {
      if (drag && drag.orientation !== orientation()) cancelDrag();
      else draw();
    };
    draw();save.focus();
  }
}
