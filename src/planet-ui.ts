import {displayText} from './language';
import {line,type Copy} from './planet-script';
import {sites,type Site} from './planet-layout';
import {aligned,atRoof,available,choices,objective,sightTarget,type PlanetState} from './planet-case';
import './planet.css';

const word=(k:Copy)=>displayText(line(k));
export function ticketPicture(title:string){
 if(title!==line('art')&&title!==word('art'))return '';
 return '<svg viewBox="0 0 320 118" role="img" aria-label="'+word('art')+'"><rect x="4" y="4" width="312" height="110" rx="9" fill="#ebd6a5"/><path d="M26 88V23H244V88Z" fill="#383c58"/><circle cx="153" cy="65" r="23" fill="#ffcc83"/><path d="M26 85V69l34-9 11 6 31-21 54 31 34-17 54 15v14H26Z" fill="#5f656c"/><path d="M88 90v-8q0-12 12-12h8q12 0 12 12v8m-54 0v-8q0-9 8-9h6q8 0 8 9v8" fill="#232b38"/><path d="M257 6v106" stroke="#63523d" stroke-dasharray="4 5"/><g fill="#63523d"><circle cx="287" cy="35" r="5"/><circle cx="287" cy="58" r="5"/><circle cx="287" cy="81" r="5"/></g></svg>';
}
export class PlanetUI{
 private hud=document.createElement('aside');private title=document.createElement('b');private caption=document.createElement('button');
 private pad=document.createElement('div');private diagram=document.createElement('canvas');private status=document.createElement('div');private signature='';
 private station:Site|null=null;private room='';private clock=0;private last:Copy|null=null;private until=0;
 constructor(private state:()=>PlanetState,private play:(id:Site,key:Copy)=>void,private changed:()=>void,private look:()=>void){
  this.hud.id='planet78-hud';this.hud.hidden=true;this.hud.translate=false;this.hud.setAttribute('aria-label',word('short'));
  this.caption.type='button';this.caption.className='planet78-hint';this.caption.setAttribute('aria-expanded','false');
  this.caption.onclick=()=>this.caption.setAttribute('aria-expanded',String(this.caption.getAttribute('aria-expanded')!=='true'));
  this.diagram.width=360;this.diagram.height=90;this.diagram.setAttribute('role','img');this.status.setAttribute('role','status');
  this.hud.append(this.title,this.caption,this.diagram,this.pad,this.status);document.body.append(this.hud);
  let start:number|null=null;this.diagram.onpointerdown=e=>{start=e.clientX;this.diagram.setPointerCapture(e.pointerId);};
  this.diagram.onpointermove=e=>{if(start===null||!this.station)return;const dx=e.clientX-start;if(Math.abs(dx)<16)return;start=e.clientX;const keys=choices(this.state(),this.station);
   const key=dx>0?'right':'left';if(keys.includes(key))this.run(key);else if(keys.includes('turn'))this.run('turn');};
  this.diagram.onpointercancel=this.diagram.onpointerup=()=>{start=null;};
  window.addEventListener('keydown',e=>{if(this.hud.hidden||e.repeat||e.altKey||e.metaKey||e.ctrlKey||e.target instanceof HTMLInputElement)return;
   const i=Number(e.key)-1;if(i<0||i>8||!Number.isInteger(i))return;
   const b=this.pad.querySelectorAll('button')[i];if(b){e.preventDefault();e.stopImmediatePropagation();b.click();}},true);
 }
 get driving(){return this.station==='crank'&&!this.hud.hidden;}
 get isOpen(){return !!this.station&&!this.hud.hidden;}
 close(){this.station=null;this.last=null;this.signature='';this.hud.hidden=true;document.body.classList.remove('planet78-console');}
 open(id:Site){this.caption.setAttribute('aria-expanded','false');this.station=id;this.signature='';this.last=null;this.hud.hidden=false;this.room=sites[id].room;this.draw();}
 notice(k:Copy){this.last=k;this.until=performance.now()+4200;if(!this.hud.hidden)this.draw();}
 private run(k:Copy){const s=this.state();if(k==='close'){this.close();return;}
  if(k==='still'){s.still=!s.still;this.changed();}else if(k==='show'||k==='hide'){s.compact=!s.compact;this.changed();}
  else if(k==='track')this.look();else if(this.station)this.play(this.station,k);
  if(!this.hud.hidden)this.draw();}
 private draw(){
  const s=this.state(),id=this.station,keys:Copy[]=id?[...choices(s,id)]:['still',...(s.dark&&s.step<12?['track' as const]:[])];
  this.title.textContent=id?displayText(sites[id].label):word('dome');
  const note=this.last&&performance.now()<this.until?word(this.last):'';
  let hint=id?displayText(objective(s,this.room).detail):'';
  if(id==='crank')hint=s.step===9&&!s.gripped?word(aligned(s)?'aligned':'wait'):s.step===10?word(s.seated?'seated':s.sun>.66?'late':atRoof(s)?'roof':'h11'):word('palm');
  if(id==='trial'&&s.trial)hint=word('locked');
  if(id==='slitA'||id==='slitB')hint=word('aim');
  this.caption.hidden=s.compact||!id;this.caption.textContent=hint;this.caption.title=hint;
  this.status.hidden=!note||s.compact||hint===note;this.status.textContent=note;
  if(id)keys.push(s.compact?'show':'hide','close');
  const sig=keys.join()+'|'+s.auto+s.still+s.held;
  if(this.signature!==sig){this.signature=sig;this.pad.replaceChildren();for(const [i,k] of keys.entries()){
   const b=document.createElement('button');b.type='button';b.textContent=word(k);b.dataset.planetAct=k;b.onclick=()=>this.run(k);
   if(k==='auto'||k==='still'||k==='hold')b.setAttribute('aria-pressed',String(k==='auto'?s.auto:k==='still'?s.still:s.held));
   if(matchMedia('(pointer:fine)').matches){const key=document.createElement('kbd');key.textContent=String(i+1);b.append(' ',key);}this.pad.append(b);}}
  this.diagram.hidden=!id;if(!id)return;this.diagram.setAttribute('aria-label',hint);
  const c=this.diagram.getContext('2d');if(!c)return;
  c.fillStyle='#19243a';c.fillRect(0,0,360,90);
  const bar=(x:number,y:number,w:number,h:number,color='#edbf81')=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const circ=(x:number,y:number,r:number,filled=true,color='#ffe7b0')=>{c.fillStyle=c.strokeStyle=color;c.lineWidth=3;c.beginPath();c.arc(x,y,r,0,Math.PI*2);filled?c.fill():c.stroke();};
  const path=(x:number,y:number,xx:number,yy:number,color='#ebc388')=>{c.strokeStyle=color;c.lineWidth=3;c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.stroke();};
  const crescent=(x:number,y:number)=>{circ(x,y,8);circ(x+4,y-3,6,true,'#19243a');};
  if(id==='trial'||id==='globe'){
   const n=id==='trial'?s.practice:s.upper,goal=id==='trial'?2:3;circ(60,45,28,false);path(60,45,60+25*Math.sin(n*Math.PI/4),45-25*Math.cos(n*Math.PI/4));
   const y=72-((n-goal+8)%8)*6;path(122,72,285,y-48);circ(121,71,7,n===goal-1||n===goal);circ(285,24,8,n===goal);
   for(let i=0;i<8;i++)bar(102+i*26,80,16,3,i===n?'#fff0b1':'#617591');
  }else if(id==='slitA'||id==='slitB'){
   for(let i=0;i<5;i++)bar(28+i*38,63,2,10);const target=sightTarget(id),pos=28+38*target+Math.sin(s.pass*Math.PI*.5)*12;
   crescent(pos,36);const aim=28+(id==='slitA'?s.aimA:s.aimB)*38;path(aim,12,aim,59,'#a8dace');path(aim-10,38,aim+10,38,'#a8dace');
   for(let i=0;i<3;i++)bar(244+i*38,9,13,12);
   if(s.bearingA>=0)path(220,78,250+(s.bearingA-1)*18+38,21);
   if(s.bearingB>=0)path(346,78,288+(s.bearingB-3)*18,21,'#a8dace');
  }else if(id==='crank'){
   if(s.step===9){circ(65,43,28,false);circ(137,43,28,false);const t=s.phase/3*Math.PI*2;
    path(65,43,65+24*Math.sin(t),43-24*Math.cos(t));path(137,43,137,19);bar(202,37,130,10,'#526277');bar(202,37,s.drive*130,10);}
   else{bar(24,52,215,6,'#bd9987');circ(48+162*s.sun,72-54*s.sun,11);bar(140,22,2,40);bar(263,58,49,7);bar(308,31,6,34);if(s.seated)circ(284,39,9);else circ(241+s.escort*43,39,7,false);}
  }else if(id==='mask'){for(let i=0;i<2;i++){bar(57+i*147,15,97,57,i===s.pane?'#719399':'#485c70');if(!i&&!(s.covered&&!s.pane))circ(105,41,8);if(i)crescent(253,41);}
   if(s.covered)bar(58+s.pane*147,57,93,8,'#282b3c');}
  else if(id==='ticket'){bar(70,15,220,59,'#dbb989');if(s.punched)for(let j=0;j<3;j++)circ(113+65*j,45,8,true,'#19243a');}
  else if(id==='shutters'||id==='morning'){for(let i=0;i<3;i++){bar(36+i*111,17,68,58,'#646d72');const open=i===1?s.found:s.step===7&&s.inspected===i||(i===0?s.open>0:s.open>1);if(!open)for(let j=0;j<4;j++)bar(36+i*111,19+j*14,68,7,'#c39b78');if(i===1)crescent(180,40);}}
  else {circ(75,68-s.phase*7,17);bar(36,64,130,7);circ(265,43,26,false);path(265,43,265+(s.stopped?0:Math.sin(s.phase*2)*22),22);}
 }
 update(active:boolean,room:string,p:{x:number;z:number},dt:number){
  if(!active){if(!this.hud.hidden)this.close();return;}
  if(this.station){const t=sites[this.station];if(room!==t.room||Math.hypot(t.x-p.x,t.z-p.z)>2.2||!available(this.state(),this.station))this.close();}
  this.room=room;const visible=!!this.station||room==='dome78';this.hud.hidden=!visible;
  document.body.classList.toggle('planet78-console',!!this.station&&visible);
  if(!visible)return;this.clock+=dt;if(this.clock>=.09){this.clock=0;this.draw();}
 }
}
