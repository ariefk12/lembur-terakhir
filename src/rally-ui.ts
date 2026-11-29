import {choices,court,objective,replayFrame,type RallyState,type Side} from './rally-case';
import {sites,type Site} from './rally-layout';
import {line,type Copy} from './rally-script';
import {displayText} from './language';
import './rally.css';

const word=(key:Copy)=>displayText(line(key));
export function rallyPicture(title:string){
 if(title!==line('albumMap'))return '';
 return '<svg style="width:100%;max-height:10rem" role="img" aria-label="'+word('albumMap')+'" viewBox="0 0 320 140"><rect width="320" height="140" rx="8" fill="#335e58"/><g fill="none" stroke="#ecdfb8"><rect x="14" y="14" width="244" height="112"/><path d="M136 14v112m-122-56h244m-192-56v112m139-112v112"/></g><g stroke-width="4" fill="none"><path d="M65 43q40 0 48 30t178 25" stroke="#ffc477"/><path d="M190 43q-58-2-53 30t154 25" stroke="#a5dbda" stroke-dasharray="7 4"/></g><path fill="#ebc979" d="M287 77h21v42h-21z"/><circle cx="65" cy="43" r="6" fill="#ffc477"/><circle cx="190" cy="43" r="6" fill="#a5dbda"/></svg>';
}
type SportAction='swing'|'auto'|Side;
export class RallyUI{
 private dialog=document.createElement('dialog');private title=document.createElement('h2');private hint=document.createElement('p');
 private diagram=document.createElement('canvas');private controls=document.createElement('div');private status=document.createElement('p');
 private hud=document.createElement('aside');private objectiveText=document.createElement('span');private hintToggle=document.createElement('button');
 private swingButton=document.createElement('button');private autoButton=document.createElement('button');private sideButtons:HTMLButtonElement[]=[];
 private current:Site|null=null;private lastKeys='';private hudKey='';private compact=false;private clock=0;private feedbackUntil=0;private feedbackKey:Copy='shadow';
 constructor(private state:()=>RallyState,private use:(id:Site,k:Copy)=>string,private play:(a:SportAction)=>void,private modal:(open:boolean)=>void){
  this.dialog.className='exhibit74-dialog rally76-dialog';this.dialog.id='rally76-dialog';this.dialog.translate=false;
  this.title.id='rally76-title';this.dialog.setAttribute('aria-labelledby',this.title.id);this.controls.className='exhibit74-actions';this.status.setAttribute('role','status');
  this.diagram.width=480;this.diagram.height=126;this.diagram.setAttribute('role','img');this.status.className='exhibit74-feedback';
  const close=document.createElement('button');close.textContent=word('close');close.dataset.rallyClose='';close.onclick=()=>this.close();
  this.dialog.append(this.title,this.hint,this.diagram,this.controls,this.status,close);document.body.append(this.dialog);
  this.dialog.oncancel=e=>{e.preventDefault();this.close();};this.dialog.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();this.close();}};
  this.hud.id='rally76-hud';this.hud.hidden=true;this.hud.translate=false;
  const row=document.createElement('div'),pad=document.createElement('div');pad.className='rally76-pad';
  this.hintToggle.onclick=()=>{this.compact=!this.compact;this.hudKey='';};row.append(this.hintToggle,this.objectiveText);
  for(const side of ['left','right'] as const){const b=document.createElement('button');b.textContent=(side==='left'?'◀ ':'▶ ')+word(side);b.dataset.rallySide=side;b.onclick=()=>this.play(side);this.sideButtons.push(b);pad.append(b);}
  this.swingButton.id='rally76-swing';this.swingButton.textContent=word('hit');this.swingButton.onclick=()=>this.play('swing');
  this.autoButton.textContent=word('auto');this.autoButton.id='rally76-auto';this.autoButton.onclick=()=>this.play('auto');
  this.hud.append(row,pad,this.swingButton,this.autoButton);document.body.append(this.hud);
  window.addEventListener('keydown',e=>{if(this.hud.hidden||this.isOpen||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
   const action=e.code==='Comma'?'left':e.code==='Period'?'right':e.code==='Space'?'swing':e.code==='Backslash'?'auto':null;
   if(action){e.preventDefault();this.play(action);}});
 }
 get isOpen(){return this.dialog.open;}
 open(id:Site){if(this.isOpen)return;this.current=id;this.lastKeys='';this.status.textContent='';
  this.title.textContent=displayText(sites[id].label);this.refresh();this.modal(true);this.dialog.showModal();}
 close(){if(!this.isOpen)return;this.current=null;this.dialog.close();this.modal(false);}
 flash(key:Copy){this.feedbackKey=key==='miss'?'retryShot':key==='covered'?'otherSide':key==='demo'?'watchAjeng':key;this.feedbackUntil=performance.now()+1600;this.hudKey='';}
 private refresh(){
  const id=this.current;if(!id)return;const s=this.state(),keys=choices(s,id),signature=keys.join(',');
  this.hint.textContent=id==='report'&&!s.corrected?word('oldReport'):displayText(objective(s,sites[id].room).detail);
  if(signature!==this.lastKeys){this.lastKeys=signature;this.controls.replaceChildren();for(const key of keys){
   const b=document.createElement('button');b.type='button';b.textContent=word(key);b.dataset.rallyAct=key;b.onclick=()=>{const msg=this.use(id,key);this.status.textContent=displayText(msg);this.refresh();};this.controls.append(b);
  }}
  this.draw();
 }
 private draw(){
  const id=this.current;if(!id)return;const s=this.state(),c=this.diagram.getContext('2d');if(!c)return;
  this.diagram.hidden=id==='report';if(this.diagram.hidden)return;
  c.fillStyle='#25403e';c.fillRect(0,0,480,126);c.lineWidth=3;
  const rect=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const label=(t:string,x:number,y:number,w=420)=>{c.fillStyle='#fff0c6';c.font='bold 19px system-ui';c.fillText(t,x,y,w);};
  const replay=replayFrame(s,id==='rail');
  let alt='';
  if(id==='rack'){const a=Math.sin(s.testAge*6)*Math.exp(-s.testAge*.65),x=250+(s.lastTest==='B'?a*80:0);c.strokeStyle='#e3d5af';c.beginPath();c.moveTo(250,8);c.lineTo(x,70);c.stroke();
   c.save();c.translate(x,75);c.rotate(s.lastTest==='A'?s.testAge*8:0);rect(-15,-9,30,18,'#dbae73');rect(-8,-10,3,20,'#443e31');c.restore();alt=s.lastTest?word(s.lastTest==='A'?'spin':'swing'):word('tryBoth');
  }else if(id==='score'){label(word('home'),50,39,145);label(word('away'),285,39,145);c.fillStyle='#f7cc78';c.font='bold 52px monospace';c.fillText(String(s.home),55,100);c.fillText(String(s.away),291,100);alt=s.home+' – '+s.away;
  }else{
   const cards=id==='rail'?s.cards:['lights','rackets','door'] as Copy[],index=replay.index,show=id==='rail'||s.witness===(id==='perch'?'upper':'lower');
   if(!show){label(word('view'),20,66);alt=word('view');}
   else{const k=replay.card,dx=k==='door'&&!replay.broken?replay.motion*210:0;
    rect(18,82,444,3,'#b6c0aa');rect(375,22,36,59,'#c09467');if(k==='door')rect(382,26,25,55,'#152925');
    for(const x of [98,137]){rect(x+dx,44,13,13,'#f5dfb2');rect(x-2+dx,58,17,23,'#80bbaf');rect(x+19,k==='lights'?57:78,k==='lights'?5:26,5,'#e8b65e');}
    if(replay.broken){c.strokeStyle='#f09d80';c.beginPath();c.moveTo(250,17);c.lineTo(236,42);c.lineTo(249,49);c.lineTo(230,77);c.stroke();}
    cards.forEach((v,i)=>{rect(i*160+3,91,154,30,i===index?'#78603d':'#365952');label(word(v),i*160+9,112,140);});alt=word(k);
   }
  }
  this.diagram.setAttribute('aria-label',alt);
 }
 update(active:boolean,room:string,s:RallyState,p:{x:number;z:number;yaw:number},dt:number){
  if(this.isOpen){this.clock+=dt;if(this.clock>.09){this.clock=0;this.draw();}}
  const visible=active&&(s.playing||room==='final76'&&s.step===9);this.hud.hidden=!visible;
  document.body.classList.toggle('is-rally76-playing',visible);if(!visible)return;
  const c=court(s,room),dx=c.x-p.x,dz=c.z-p.z,ahead=-Math.sin(p.yaw)*dx-Math.cos(p.yaw)*dz,right=Math.cos(p.yaw)*dx-Math.sin(p.yaw)*dz;
  const arrow=Math.abs(ahead)>Math.abs(right)?(ahead>0?'↑':'↓'):(right>0?'→':'←');
  const cue=s.step===9&&room==='final76'?'atBench':performance.now()<this.feedbackUntil?this.feedbackKey:s.returning?'returned':Math.hypot(dx,dz)>1.08?'toRing':s.flight>=c.duration*.58?'ready':c.high?'high':'low';
  const direction=cue==='toRing'?arrow+' ':'';
  const sig=[cue,direction,s.aim,s.auto,this.compact].join('/');if(sig===this.hudKey)return;this.hudKey=sig;
  this.hintToggle.textContent=this.compact?'＋':'−';this.hintToggle.setAttribute('aria-label',word(this.compact?'show':'hide'));this.objectiveText.hidden=this.compact;this.objectiveText.textContent=direction+word(cue);
  this.sideButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(s.aim===(i?'right':'left'))));this.autoButton.setAttribute('aria-pressed',String(s.auto));
  this.swingButton.textContent=word('hit')+(matchMedia('(pointer:fine)').matches?' ␣':'');
 }
}
