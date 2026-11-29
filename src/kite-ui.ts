import {displayText} from './language';
import {available,choices,flightRoom,gust,isFilm,objective,type KiteState} from './kite-case';
import {sites,type Site} from './kite-layout';
import {drawStation,drawView,word} from './kite-art';
import type {Copy} from './kite-script';
import './kite.css';
type FlightAction='ease'|'reel'|'hold'|'decoy'|'look';
function button(key:string,text:string,click:()=>void){
 const b=document.createElement('button');b.type='button';b.dataset.kiteAct=key;b.textContent=text;b.onclick=click;return b;
}
export class KiteUI{
 private ui=document.createElement('dialog');private title=document.createElement('h2');private picture=document.createElement('canvas');private caption=document.createElement('p');private msg=document.createElement('p');private options=document.createElement('div');
 private hud=document.createElement('aside');private hint=document.createElement('button');private meter=document.createElement('output');private controls=document.createElement('div');private ghost=document.createElement('button');private toggle=document.createElement('button');
 private station:Site|'notes'|'sketch'|null=null;private message:Copy|null=null;private hidden=false;private currentRoom='';private signature='';private reduced=false;private repaint=0;private cache='';private sketch=0;
 constructor(private state:()=>KiteState,private play:(id:Site,k:Copy)=>void,private flight:(k:FlightAction)=>void,private modal:(open:boolean)=>void){
  this.ui.id='kite81-dialog';this.ui.translate=false;this.title.id='kite81-title';this.ui.setAttribute('aria-labelledby',this.title.id);
  this.picture.width=420;this.picture.height=170;this.picture.setAttribute('role','img');this.msg.setAttribute('role','status');this.options.className='kite81-actions';
  this.ui.append(this.title,this.picture,this.caption,this.msg,this.options,button('close',word('close'),()=>this.close()));document.body.append(this.ui);
  this.ui.oncancel=e=>{e.preventDefault();this.close();};this.ui.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();this.close();}};
  this.hud.id='kite81-flight';this.hud.translate=false;this.hud.hidden=true;this.hint.type=this.toggle.type=this.ghost.type='button';this.hint.dataset.kiteAct='help';this.hint.onclick=()=>this.open('notes');this.hint.title=word('help');
  this.toggle.dataset.kiteAct='toggle';this.toggle.onclick=()=>{this.hidden=!this.hidden;this.cache='';this.refreshHud();};
  this.controls.className='kite81-controls';for(const key of ['ease','reel','hold','look'] as const)this.controls.append(button(key,word(key),()=>this.flight(key)));
  this.ghost.dataset.kiteAct='decoy';this.ghost.textContent=word('decoy');this.ghost.onclick=()=>this.flight('decoy');
  this.hud.append(this.hint,this.toggle,this.meter,this.controls,this.ghost);document.body.append(this.hud);
  window.addEventListener('keydown',e=>{if(this.hud.hidden||e.repeat||e.metaKey||e.altKey||e.ctrlKey||e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable="true"]'))return;
   const key=({ArrowDown:'ease',ArrowUp:'reel',Space:'hold'} as Record<string,FlightAction>)[e.code];
   if(key){e.preventDefault();e.stopImmediatePropagation();this.flight(key);}},true);
 }
 get isOpen(){return this.ui.open;}
 get filmSite(){return this.station==='vane'||this.station==='demo'||this.station==='chair'||this.station==='porchLamp'||this.station==='hutLamp'?this.station:null;}
 open(id:Site|'notes'|'sketch'){
  if(id==='porchLamp'||id==='hutLamp'){this.state().film=0;this.state().rolling=true;}
  this.station=id;this.message=null;this.signature='';this.sketch=0;this.hud.hidden=true;this.modal(true);this.ui.showModal();document.body.classList.add('kite81-working');this.draw();
 }
 close(){if(this.ui.open){this.ui.close();this.modal(false);}this.station=null;document.body.classList.remove('kite81-working');}
 notice(k:Copy){if(this.isOpen){this.message=k;this.draw();}this.cache='';}
 private draw(){
  const id=this.station;if(!id)return;const s=this.state(),g=objective(s,this.currentRoom),ctx=this.picture.getContext('2d');
  this.picture.hidden=id==='notes';let keys:Copy[]=[];
  this.caption.textContent=displayText(g.detail);this.title.textContent=id==='notes'?word('help'):id==='sketch'?word('compare'):displayText(sites[id].label);
  let message=this.message;
  if(id==='notes'){message=s.last||null;if(s.identified)keys=['compare'];}
  else if(id==='sketch'){
   if(ctx){ctx.fillStyle='#203c50';ctx.fillRect(0,0,this.picture.width,this.picture.height);const half=document.createElement('canvas');half.width=420;half.height=170;const hc=half.getContext('2d')!;
    for(let i=0;i<2;i++){drawView(hc,i===1,this.sketch,1);ctx.drawImage(half,i*210,18,210,134);ctx.fillStyle='#203c50';ctx.fillRect(i*210,0,210,23);
     ctx.fillStyle='#fff0c5';ctx.textAlign='center';ctx.font='600 14px system-ui';ctx.fillText(word(i?'hutView':'terraceView'),105+i*210,17);}}
   this.caption.textContent=word(this.sketch===0?'blocked':'firstView');keys=['first','second'];
  }else{
   if(ctx)drawStation(ctx,id,s,this.reduced);keys=choices(s,id);
   if(id==='spool'&&s.turned)message='message';
   if(id==='porchLamp'||id==='hutLamp')this.caption.textContent=word('answer');
   if(isFilm(id))this.caption.textContent=word(s.observed===2?'h8':'watchBird')+' · '+Math.min(2,s.observed+1)+'/2';
  }
  this.msg.textContent=message?word(message):'';this.picture.setAttribute('aria-label',this.caption.textContent||this.title.textContent);
  const sig=id+'/'+keys.join('/')+'/'+(id==='sketch'?this.sketch:'');if(sig===this.signature)return;this.signature=sig;
  const hadFocus=this.options.contains(document.activeElement);this.options.replaceChildren();
  for(const key of keys){const b=button(key,word(key),()=>{this.message=null;
    if(key==='compare'){this.station='sketch';this.signature='';}else if(id==='sketch')this.sketch=key==='first'?0:1;else if(id!=='notes')this.play(id,key);
    if(this.isOpen)this.draw();});if(id==='sketch')b.setAttribute('aria-pressed',String(key===(this.sketch?'second':'first')));this.options.append(b);}
  if(hadFocus)(this.options.querySelector('button')??this.ui.querySelector<HTMLButtonElement>('[data-kite-act="close"]'))?.focus({preventScroll:true});
 }
 private refreshHud(){
  const s=this.state(),goal=objective(s,this.currentRoom);const cue=s.step===4?s.stolen?'stolen':s.waiting?'hold':'warn':s.step===5&&s.route==='slats'?(s.vent===0?'vent1':s.shadow<2?'shadowMoving':'vent2'):s.step===10&&s.dips===2?'twoDips':s.step===10&&s.dips===1?'oneDip':null;
  const meter=[word(gust(s)?'gust':'calm'),word(s.tension===0?'slack':s.tension===2?'tight':'level'),s.step===10?s.dips+'/2':''].filter(Boolean).join(' · ');
  const sig=[s.step,cue,meter,this.hidden,goal.title,s.stolen,s.trick].join('/');if(sig===this.cache)return;this.cache=sig;
  this.hint.textContent=cue?word(cue):displayText(goal.title);this.hint.hidden=this.hidden;this.meter.textContent=meter;this.ghost.hidden=s.step!==4||!s.encounter||s.stolen;
  this.toggle.textContent=this.hidden?'▸':'▾';this.toggle.setAttribute('aria-label',word(this.hidden?'show':'hide'));this.toggle.setAttribute('aria-expanded',String(!this.hidden));
 }
 update(active:boolean,live:boolean,room:string,dt:number,reduced:boolean){
  this.reduced=reduced;this.currentRoom=room;const s=this.state(),id=this.station;
  if(this.isOpen&&(!active||id&&id!=='notes'&&id!=='sketch'&&(sites[id].room!==room||!available(s,id))))this.close();
  const visible=live&&!this.isOpen&&flightRoom(s,room);this.hud.hidden=!visible;document.body.classList.toggle('kite81-flying',visible);
  if(visible)this.refreshHud();
  if(this.isOpen&&this.filmSite){this.repaint+=dt;if(this.repaint>=.10){this.repaint=0;this.draw();}}
 }
}
