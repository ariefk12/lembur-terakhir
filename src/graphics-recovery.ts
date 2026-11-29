import {gameStorage} from './game-storage';
const KEY='lembur_terakhir_area_render_v46';
export function readAreaRenderPreference(){try{return gameStorage.getItem(KEY)!=='off';}catch{return true;}}
interface RecoveryCallbacks { onLost():boolean; onRetry():void; onReload():void; onAreaMode(enabled:boolean):void; onDismiss():void }

/** Context loss pauses game state first; restoration never advances or resumes a puzzle. */
export class GraphicsRecovery {
  private lost=false;
  private overlay:HTMLElement|null=null;
  private saved=false;
  private enabled=readAreaRenderPreference();
  constructor(canvas:HTMLCanvasElement,private callbacks:RecoveryCallbacks){
    canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();this.lost=true;this.saved=this.callbacks.onLost();this.show();});
    canvas.addEventListener('webglcontextrestored',()=>{this.lost=false;this.show();});
  }
  isLost(){return this.lost;}
  isBlocking(){return this.lost||!!this.overlay;}
  private show(){
    if(!this.overlay){const el=document.createElement('section');el.id='lt46-graphics-recovery';el.className='interactive-ui';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Pemulihan tampilan');
      el.style.cssText='position:fixed;inset:0;z-index:600;display:grid;place-items:center;padding:20px;background:#091c18e8;color:#f2e3bb;font:14px/1.6 monospace';
      el.addEventListener('pointerdown',e=>e.stopPropagation());el.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Tab'){const buttons=[...el.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];const i=buttons.indexOf(document.activeElement as HTMLButtonElement);e.preventDefault();buttons[(i+(e.shiftKey?-1:1)+buttons.length)%buttons.length]?.focus();}});
      document.body.append(el);this.overlay=el;}
    this.overlay.dataset.graphicsState=this.lost?'lost':'restored';
    this.overlay.innerHTML='<article style="max-width:430px;padding:20px;border:1px solid #95b191;border-radius:8px;background:#18352b"><b>'+(this.lost?'Tampilan grafis terputus':'Tampilan grafis siap kembali')+'</b><p>'+(this.lost?'Permainan dijeda selama tampilan dipulihkan.': 'Permainan tetap dijeda. Lanjutkan saat kamu siap.')+'</p><p>'+(this.saved?'Checkpoint permainan tersimpan.':'Checkpoint terakhir yang tersedia tetap dipertahankan.')+'</p><div style="display:flex;gap:9px;flex-wrap:wrap">'+(this.lost?'<button type="button" data-graphics-retry>Coba pulihkan tampilan</button>':'<button type="button" data-graphics-return>Kembali ke layar jeda</button>')+'<button type="button" data-graphics-reload>Muat ulang dari checkpoint</button></div></article>';
    for(const b of this.overlay.querySelectorAll<HTMLButtonElement>('button'))b.style.cssText='min-height:44px;padding:9px;border:1px solid #a5b58c;background:#2b513b;color:inherit;border-radius:4px;font:inherit';
    this.overlay.querySelector('[data-graphics-retry]')?.addEventListener('click',()=>this.callbacks.onRetry());
    this.overlay.querySelector('[data-graphics-reload]')?.addEventListener('click',()=>this.callbacks.onReload());
    this.overlay.querySelector('[data-graphics-return]')?.addEventListener('click',()=>{this.overlay?.remove();this.overlay=null;this.callbacks.onDismiss();});
    this.overlay.querySelector<HTMLButtonElement>('button')?.focus();
  }
  attachSettings(){
    for(const host of document.querySelectorAll('#lt-home-settings .lt-home-detail-body,#lt-settings-modal .lt-settings-body')){
      if(host.querySelector('[data-area-render-settings]'))continue;
      const label=document.createElement('label');label.dataset.areaRenderSettings='';label.style.cssText='display:flex;gap:9px;align-items:center;min-height:44px;font:12px/1.5 monospace;padding:8px 0';
      const input=document.createElement('input');input.type='checkbox';input.checked=this.enabled;input.dataset.areaRender46='';input.style.cssText='width:22px;height:22px;accent-color:#abc594';
      const text=document.createElement('span');text.textContent='Mode ringan area · kurangi gambar ruang jauh';
      input.addEventListener('change',()=>{this.enabled=input.checked;try{gameStorage.setItem(KEY,this.enabled?'on':'off');}catch{/* keep session preference */}this.callbacks.onAreaMode(this.enabled);for(const box of document.querySelectorAll<HTMLInputElement>('[data-area-render46]'))box.checked=this.enabled;});
      label.append(input,text);host.append(label);
    }
  }
}
