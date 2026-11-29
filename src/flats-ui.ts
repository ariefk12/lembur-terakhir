import {displayText} from './language';
import {sites,type Site} from './flats-layout';
import {cargo,choices,goalHook,isClear,objective,ropeSite,type FlatsState,type RopeSite} from './flats-case';
import {line,type Copy} from './flats-script';
import './flats.css';

const word=(key:Copy)=>displayText(line(key));
function button(label:string,click:()=>void){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=click;return b;}
export class FlatsUI {
 private dialog=document.createElement('dialog');private title=document.createElement('h2');private hint=document.createElement('p');
 private sketch=document.createElement('canvas');private actions=document.createElement('div');private feedback=document.createElement('p');private signature='';
 private hud=document.createElement('aside');private ropeActions=document.createElement('div');private caption=document.createElement('span');
 private meter=document.createElement('progress');private toggle:HTMLButtonElement;private ropeKey='';private compact=false;private clock=0;
 private current:Site|null=null;private controlsAt:RopeSite|null=null;private follow=0;private lastNotice:Copy|null=null;private noticeUntil=0;
 constructor(private state:()=>FlatsState,private act:(id:Site,key:Copy)=>void,private modal:(open:boolean)=>void,private look:()=>void,private reduced:()=>boolean){
  this.dialog.className='exhibit74-dialog flats77-dialog';this.dialog.id='flats77-dialog';this.dialog.translate=false;this.title.id='flats77-title';this.dialog.setAttribute('aria-labelledby',this.title.id);
  this.actions.className='exhibit74-actions';this.feedback.setAttribute('role','status');this.feedback.className='exhibit74-feedback';
  this.sketch.width=480;this.sketch.height=132;this.sketch.setAttribute('role','img');
  const close=button(word('close'),()=>this.close());close.dataset.flatsClose='';
  this.dialog.append(this.title,this.hint,this.sketch,this.actions,this.feedback,close);document.body.append(this.dialog);this.dialog.oncancel=e=>{e.preventDefault();this.close();};
  this.dialog.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();this.close();}};
  this.hud.hidden=true;this.hud.translate=false;this.hud.id='flats77-hud';this.hud.setAttribute('aria-label',word('target'));this.meter.max=2;this.meter.setAttribute('aria-label',word('moving'));
  const row=document.createElement('div');row.className='flats77-row';this.toggle=button('−',()=>{this.compact=!this.compact;this.drawRope();});row.append(this.toggle,this.caption);
  this.ropeActions.className='flats77-pad';this.hud.append(row,this.meter,this.ropeActions);document.body.append(this.hud);
  let touchX=0,touchY=0;
  window.addEventListener('pointerdown',e=>{touchX=e.clientX;touchY=e.clientY;},{passive:true});
  window.addEventListener('pointermove',e=>{if(this.follow&&(document.pointerLockElement&&(e.movementX||e.movementY)||e.buttons&&Math.hypot(e.clientX-touchX,e.clientY-touchY)>3))this.follow=0;},{passive:true});
  window.addEventListener('keydown',e=>{
   if(this.hud.hidden||this.isOpen||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target instanceof HTMLInputElement)return;
   const key:Copy|undefined=({Digit1:'near',Digit2:'far',Digit3:'filled',KeyF:'send',KeyX:'pull',KeyC:'brake',KeyV:'focus',KeyB:'decoy',KeyO:'assist',KeyL:'close'} as Record<string,Copy>)[e.code];
   if(key&&this.ropeActions.querySelector('[data-flats-act="'+key+'"]')){e.preventDefault();e.stopImmediatePropagation();this.doRope(key);}
  },true);
 }
 get hauling(){return !!this.controlsAt;}
 get isOpen(){return this.dialog.open;}
 open(id:Site){
  if(id===ropeSite(this.state())){this.controlsAt=id as RopeSite;this.ropeKey='';this.lastNotice=null;this.hud.hidden=false;this.drawRope();return;}
  this.current=id;this.signature='';this.feedback.textContent='';this.title.textContent=displayText(sites[id].label);
  this.hint.textContent=displayText(objective(this.state(),sites[id].room).detail);
  this.modal(true);this.dialog.showModal();this.drawDialog();
 }
 close(){if(this.isOpen){this.dialog.close();this.modal(false);}this.current=null;this.controlsAt=null;this.follow=0;this.hud.hidden=true;document.body.classList.remove('flats77-hauling');}
 notice(key:Copy){this.lastNotice=key;this.noticeUntil=performance.now()+3000;if(this.isOpen)this.feedback.textContent=word(key);}
 private doRope(key:Copy){if(key==='focus'){this.look();this.follow=this.reduced()?0:1.5;}else if(key==='close')this.close();else if(this.controlsAt)this.act(this.controlsAt,key);}
 private drawRope(){
  const s=this.state();if(!this.controlsAt)return;
  const next:Copy=s.phase==='blocked'?'pull':s.phase==='moving'?Math.abs(s.progress-goalHook(s))<.22?'brakeNow':'moving':s.phase==='docked'?'retrieve':s.phase==='return'||s.phase==='sugarBack'?'returning':s.anchor?(isClear(s)?'clear':'elbows'):'again';
  this.caption.hidden=this.compact;this.caption.textContent=word(this.lastNotice&&performance.now()<this.noticeUntil?this.lastNotice:next);
  this.toggle.textContent=this.compact?'＋':'−';this.toggle.setAttribute('aria-label',word(this.compact?'show':'hide'));this.meter.value=s.progress;
  const keys:Copy[]=[];
  if(s.phase==='idle'){
   if(s.step===2&&!s.filled)keys.push('filled');else keys.push('near','far','send');
   if(s.step===7&&!s.decoy)keys.push('decoy');
  }else if(s.phase==='moving')keys.push('brake','pull');else if(s.phase==='blocked'||s.phase==='docked')keys.push('pull');
  keys.push('assist','focus','close');
  const signature=keys.join('.')+s.target+s.auto;if(signature===this.ropeKey)return;this.ropeKey=signature;this.ropeActions.replaceChildren();
  for(const key of keys){const b=button(word(key),()=>this.doRope(key));b.dataset.flatsAct=key;
   const shortcut=({near:'1',far:'2',filled:'3',send:'F',pull:'X',brake:'C',focus:'V',decoy:'B',assist:'O',close:'L'} as Partial<Record<Copy,string>>)[key];
   if(shortcut&&matchMedia('(pointer:fine)').matches){const kbd=document.createElement('kbd');kbd.textContent=shortcut;b.append(' ',kbd);}
   if(key==='near'||key==='far'||key==='assist')b.setAttribute('aria-pressed',String(key==='assist'?s.auto:s.target===(key==='near'?1:2)));
   this.ropeActions.append(b);}
 }
 private drawDialog(){
  const id=this.current;if(!id)return;const s=this.state(),keys=choices(s,id),sig=keys.join('.');this.hint.textContent=displayText(objective(s,sites[id].room).detail);
  if(sig!==this.signature){this.signature=sig;this.actions.replaceChildren();for(const key of keys){const b=button(word(key),()=>{this.act(id,key);if(this.isOpen)this.drawDialog();});b.dataset.flatsAct=key;this.actions.append(b);}}
  const c=this.sketch.getContext('2d');if(!c)return;const w=480,h=132;c.clearRect(0,0,w,h);c.fillStyle='#203c3d';c.fillRect(0,0,w,h);
  const rect=(x:number,y:number,width:number,height:number,color:string)=>{c.fillStyle=color;c.fillRect(x,y,width,height);};
  const oval=(x:number,y:number,rx:number,ry:number,col:string)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();};
  const path=(pts:number[][],color:string,width:number)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();};
  let alt=displayText(sites[id].label);
  if(id==='cloth'){
   const bad=s.patches^5,first=[0,1,2].find(i=>bad&(1<<i));
   for(let i=0;i<3;i++){const x=28+i*143,ok=!(bad&(1<<i)),a=i%2?80:42,b=i%2?42:80;rect(x,18,142,95,i===1?'#92786d':'#af8a77');
    path([[x,ok?a:b],[x+71,(a+b)/2+(ok?0:12)],[x+142,ok?b:a]],'#ffebba',5);
    if(i===first){path([[x+117,18],[x+142,42],[x+118,42],[x+117,18]],'#fff3cd',3);}}
   alt=word(bad?'seamHint':'aligned');
  }else if(id==='tray'){
   c.save();c.translate(238,68);c.rotate(s.tilt*.095);rect(-141,-47,282,94,'#b5c5bf');rect(-132,-38,264,76,'#637d82');path([[-130,17],[-5,-12],[131,-27]],'#f4d69e',3);
   if(s.tilt===2){oval(42,-11,21,16,'#dcb094');for(let i=0;i<4;i++)rect(23+i*9,-3,6,16,'#e7b99b');}else{rect(-72+s.tilt*29,-38,87,75,'#d9c6b1');}c.restore();alt=word(s.tilt===2?'hand':'trayHint');
  }else if(id==='grille'){
   for(const x of [128,346]){rect(x-57,12,114,110,'#a57d5d');rect(x-43,25,86,77,'#314646');const flipped=s.saucer&&x===346;oval(x,81,flipped?14:31,flipped?29:6,'#ecdfbc');}
   if(s.saucer)alt=word('proof');
  }else{
   rect(60,72,360,12,'#a77c53');for(const x of [155,324]){oval(x,72,40,8,'#e6cda2');if(s.tea){rect(x-17,45,34,24,'#86b7bd');oval(x,45,17,5,'#324d50');}}
   if(s.tea>=3){oval(155,45,14,3,'#bd7947');if(s.tea>=4)oval(324,45,14,3,'#bd7947');}
   alt=word(s.tea===3?'teaWait':s.tea>=4?'teaReady':'set');
  }
  this.sketch.setAttribute('aria-label',alt);
 }
 update(active:boolean,room:string,dt:number){
  const s=this.state();if(this.controlsAt&&this.follow>0&&active){this.follow-=dt;this.look();}if(this.controlsAt&&(!active||sites[this.controlsAt].room!==room||this.controlsAt!==ropeSite(s)))this.close();
  document.body.classList.toggle('flats77-hauling',!!this.controlsAt&&!this.hud.hidden);
  if(!this.controlsAt&&!this.isOpen)return;this.clock+=dt;if(this.clock<.09)return;this.clock=0;
  if(this.isOpen)this.drawDialog();else this.drawRope();
 }
}
