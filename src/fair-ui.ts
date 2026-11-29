import {displayText} from './language';
import {choices,available,objective,type FairState} from './fair-case';
import {sites,inFair,type Site} from './fair-layout';
import {type Copy} from './fair-script';
import {panorama,word} from './fair-art';
import './fair.css';
function btn(k:string,text:string,action:()=>void){const b=document.createElement('button');b.type='button';b.dataset.fairAct=k;b.textContent=text;b.onclick=action;return b;}
export class FairUI{
 private ui=document.createElement('dialog');private title=document.createElement('h2');private pic=document.createElement('canvas');private caption=document.createElement('p');private msg=document.createElement('p');private options=document.createElement('div');
 private hud=document.createElement('aside');private hint:HTMLButtonElement;private call:HTMLButtonElement;private toggle:HTMLButtonElement;
 private station:Site|'journal'|null=null;private message:Copy|null=null;private hidden=false;private sig='';private time=0;private frame=0;private auto=0;private manual=false;private calm=false;
 constructor(private state:()=>FairState,private action:(id:Site,k:Copy)=>void,follow:()=>void,private modal:(v:boolean)=>void,private knock:()=>void){
  this.ui.id='fair82-dialog';this.ui.translate=false;this.title.id='fair82-title';this.ui.setAttribute('aria-labelledby',this.title.id);this.pic.width=440;this.pic.height=172;this.pic.setAttribute('role','img');this.msg.setAttribute('role','status');
  this.ui.append(this.title,this.pic,this.caption,this.msg,this.options,btn('close',word('close'),()=>this.close()));document.body.append(this.ui);
  this.ui.oncancel=e=>{e.preventDefault();this.close();};this.ui.onkeydown=e=>e.stopPropagation();
  this.hud.id='fair82-companion';this.hud.hidden=true;this.hud.translate=false;
  this.call=btn('call',word('follow'),follow);this.hint=btn('help',word('notes'),()=>this.open('journal'));
  this.toggle=btn('toggle','▾',()=>{this.hidden=!this.hidden;this.setHint();});this.hud.append(this.call,this.hint,this.toggle);document.body.append(this.hud);
 }
 get atMural(){return this.station==='palm';}
 get isOpen(){return this.ui.open;}
 open(id:Site|'journal'){this.station=id;this.message=null;this.sig='';this.manual=false;this.auto=0;this.hud.hidden=true;this.modal(true);this.ui.showModal();document.body.classList.add('fair82-working');this.draw();}
 close(){if(this.isOpen){this.ui.close();this.modal(false);}this.station=null;document.body.classList.remove('fair82-working');}
 notice(k:Copy){if(this.isOpen){this.message=k;this.draw();}}
 private setHint(){const s=this.state();this.hint.hidden=this.hidden;this.toggle.textContent=this.hidden?'▸':'▾';this.toggle.setAttribute('aria-label',word(this.hidden?'show':'hide'));this.toggle.setAttribute('aria-expanded',String(!this.hidden));
  const text=s.gap&&!s.bell&&s.step===7?word('gap'):s.step===10&&s.propped?word('aside'):displayText(objective(s).title);
  if(this.hint.textContent!==text)this.hint.textContent=text;const command=word(s.follow?'wait':'follow');if(this.call.textContent!==command)this.call.textContent=command;
  this.call.hidden=!s.hand||s.step>=12||s.propped&&s.step===10;}
 private draw(){const id=this.station;if(!id)return;const s=this.state(),journal=id==='journal',ctx=this.pic.getContext('2d');
  this.title.textContent=journal?word('notes'):displayText(sites[id].label);
  this.pic.hidden=journal;if(ctx&&!journal)panorama(ctx,id,s,this.time,this.calm);
  this.caption.textContent=id==='ride'?word('platform')+' '+(s.platform+1)+'/6 · '+(s.looking?word(s.platform===3?'knocks':'quiet'):word('out')):displayText(objective(s).detail);
  this.pic.setAttribute('aria-label',this.caption.textContent);
  this.msg.textContent=journal?s.history.map(word).join('\n\n'):this.message?word(this.message):id==='booth'&&s.step===5?'✂  ▧  ▧  ···':id==='palm'?word('narti'):'';
  const keys=journal?[]:choices(s,id),signature=id+'|'+keys.join('/');if(signature===this.sig)return;this.sig=signature;
  const focused=this.options.contains(document.activeElement);this.options.replaceChildren();
  for(const k of keys)this.options.append(btn(k,word(k),()=>{if(id==='journal')return;if(k==='next')this.manual=true;this.message=null;this.action(id,k);if(id==='ride'&&s.looking&&s.platform===3)this.knock();if(this.isOpen)this.draw();}));
  if(focused)(this.options.querySelector('button')??this.ui.querySelector<HTMLButtonElement>('[data-fair-act=close]'))?.focus({preventScroll:true});
 }
 update(active:boolean,live:boolean,room:string,dt:number,calm:boolean){this.calm=calm;const s=this.state(),id=this.station;
  if(this.isOpen&&(!active||id&&id!=='journal'&&(sites[id].room!==room||!available(s,id))))this.close();
  this.hud.hidden=!(live&&inFair(room)&&s.step>=3&&s.step<12&&!this.isOpen);document.body.classList.toggle('fair82-walking',!this.hud.hidden);if(!this.hud.hidden)this.setHint();
  if(!this.isOpen||!dt)return;this.time+=dt;this.frame+=dt;
  if(id==='ride'&&!this.calm&&!this.manual){this.auto+=dt;if(this.auto>=2.4){s.platform=(s.platform+1)%6;this.auto=0;if(s.platform===3)this.knock();}}
  if(this.frame>.14&&id!=='journal'){this.frame=0;this.draw();}
 }
}
