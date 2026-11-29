import {displayText} from './language';
import {available,choices,foldSequence,objective,type Act,type BatikState} from './batik-case';
import {sites,type Site} from './batik-layout';
import {cellAt,drawBatik} from './batik-art';
import {line,type Copy} from './batik-script';
import './batik.css';
const word=(k:Copy)=>displayText(line(k));
function button(fn:()=>void){const b=document.createElement('button');b.type='button';b.onclick=fn;return b;}
export const isDesk=(id:Site)=>['frame','desk','repair','vat','rack','cabinet','doors','stitch','finish'].includes(id);
export class BatikUI{
 private dialog=document.createElement('dialog');private title=document.createElement('h2');private caption=document.createElement('p');private canvas=document.createElement('canvas');private actions=document.createElement('div');private status=document.createElement('p');private legend=document.createElement('div');private proofFocus=-1;private closeButton=button(()=>this.close());
 private hud=document.createElement('aside');private hint=button(()=>{this.expanded=!this.expanded;this.updateHint();});private detail=document.createElement('div');private expanded=false;
 private station:Site|null=null;private room='';private sig='';private age=0;private example=false;private evidence=false;private enlarged=false;private feedback:Copy|null=null;
 constructor(private state:()=>BatikState,private play:(id:Site,k:Act)=>void,private modal:(open:boolean)=>void){
  this.dialog.id='batik79-dialog';this.dialog.translate=false;this.title.id='batik79-heading';this.dialog.setAttribute('aria-labelledby',this.title.id);
  this.canvas.width=480;this.canvas.height=220;this.canvas.tabIndex=0;this.canvas.setAttribute('role','group');
  this.status.setAttribute('role','status');this.actions.className='batik79-actions';this.closeButton.dataset.batikAct='close';
  this.legend.className='batik79-proofs';this.dialog.append(this.title,this.caption,this.canvas,this.legend,this.status,this.actions,this.closeButton);document.body.append(this.dialog);
  this.dialog.oncancel=e=>{e.preventDefault();this.close();};this.dialog.onkeydown=e=>{e.stopPropagation();if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
   if(this.waxing&&/^[1-9]$/.test(e.key)){e.preventDefault();this.stroke(+e.key-1);}
   if(e.key==='Escape'){e.preventDefault();this.close();}};
  let active:number|null=null;
  const paint=(e:PointerEvent)=>{const b=this.canvas.getBoundingClientRect();const n=cellAt((e.clientX-b.left)*480/b.width,(e.clientY-b.top)*220/b.height);if(n>=0)this.stroke(n);};
  this.canvas.onpointerdown=e=>{if(!this.waxing||active!==null)return;e.preventDefault();active=e.pointerId;this.canvas.setPointerCapture(active);paint(e);};
  this.canvas.onpointermove=e=>{if(e.pointerId===active)paint(e);};this.canvas.onpointercancel=this.canvas.onpointerup=()=>{active=null;};
  this.hud.id='batik79-hint';this.hud.hidden=true;this.hud.translate=false;this.detail.id='batik79-hint-body';this.hint.setAttribute('aria-controls',this.detail.id);this.hud.append(this.hint,this.detail);document.body.append(this.hud);
 }
 get isOpen(){return this.dialog.open;}
 private get waxing(){return this.station==='desk'||this.station==='repair';}
 private stroke(n:number){if(!this.waxing||this.state().wax.includes(n))return;this.example=false;this.play(this.station!,`wax${n}`);this.draw();}
 open(id:Site){this.station=id;this.proofFocus=-1;this.sig='';this.example=this.evidence=this.enlarged=false;this.feedback=null;
  this.title.textContent=displayText(sites[id].label);this.closeButton.textContent=word('close');this.hud.hidden=true;
  this.modal(true);this.dialog.showModal();document.body.classList.add('batik79-working');this.draw();}
 close(){if(this.dialog.open){this.dialog.close();this.modal(false);}this.station=null;this.sig='';document.body.classList.remove('batik79-working');}
 notice(key:Copy){this.feedback=key;if(this.isOpen)this.draw();}
 private choose(k:Copy){
  if(k==='compare')this.example=!this.example;else if(k==='evidence'){this.evidence=!this.evidence;this.enlarged=false;this.proofFocus=-1;}
  else if(k==='zoom'||k==='smaller'){this.enlarged=!this.enlarged;this.proofFocus=-1;}
  else if(this.station){this.feedback=null;this.play(this.station,k);}
  if(this.isOpen)this.draw();
 }
 private draw(){
  const id=this.station;if(!id)return;const s=this.state(),keys=choices(s,id);
  this.caption.textContent=displayText(objective(s,sites[id].room).detail);const ctx=this.canvas.getContext('2d');
  if(ctx)drawBatik(ctx,id,s,{example:this.example,evidence:this.evidence,zoom:this.enlarged,focus:this.proofFocus});
  const staleWait=this.feedback==='waiting'&&!s.walk||this.feedback==='walking'&&s.bath!=='walking';
  const info=(staleWait?null:this.feedback)??(id==='stitch'&&s.step===10?(s.walk?'waiting':foldSequence[s.fold]==='foldL'?'leftFoot':'rightFoot'):id==='vat'&&s.bath==='gap'?'gap':id==='vat'&&s.bath==='walking'?'walking':this.waxing?'guide':null);
  this.status.textContent=info?word(info):'';this.canvas.setAttribute('aria-label',(this.waxing?word('wax')+' (1–9). ':'')+(this.status.textContent||this.title.textContent||''));
  if(id==='doors'&&this.evidence)keys.push(this.enlarged?'smaller':'zoom');
  this.legend.hidden=id!=='doors'||!this.evidence;
  const sig=[id,...keys,this.example,this.enlarged,this.evidence,this.proofFocus].join('.');
  if(sig!==this.sig){this.sig=sig;this.actions.replaceChildren();this.legend.replaceChildren();
   if(!this.legend.hidden)for(const [i,key] of (['rubbing','print'] as const).entries()){
    const b=button(()=>{this.proofFocus=this.proofFocus===i?-1:i;this.draw();});b.dataset.batikProof=String(i);b.textContent=word(key);b.setAttribute('aria-pressed',String(i===this.proofFocus));this.legend.append(b);}
   for(const key of keys){const b=button(()=>this.choose(key));b.textContent=word(key);b.dataset.batikAct=key;
   if(key==='evidence'||key==='compare')b.setAttribute('aria-pressed',String(key==='compare'?this.example:this.evidence));this.actions.append(b);}}
 }
 private updateHint(){const s=this.state();this.hint.textContent=displayText(objective(s,this.room).title)+(this.expanded?' ▴':' ▾');this.hint.setAttribute('aria-expanded',String(this.expanded));
  this.detail.hidden=!this.expanded;this.detail.textContent=displayText(objective(s,this.room).detail)+(s.last?'\n'+word(s.last):'');}
 update(live:boolean,room:string,dt:number){
  if(!live){if(this.isOpen)this.close();this.hud.hidden=true;this.expanded=false;return;}
  const changed=this.room!==room;this.room=room;
  if(this.station&&(sites[this.station].room!==room||!available(this.state(),this.station)))this.close();
  this.hud.hidden=this.isOpen;this.age+=dt;if(!changed&&this.age<.12)return;this.age=0;
  if(this.isOpen)this.draw();else this.updateHint();
 }
}
