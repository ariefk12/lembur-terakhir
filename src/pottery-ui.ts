import {available,canBrake,choices,nextHint,objective,tiltCue,type Pos,type PotteryState} from './pottery-case';
import {inPottery,sites,type Site} from './pottery-layout';
import {displayText} from './language';
import {gameStorage} from './game-storage';
import {paint,word} from './pottery-art';
import type {Copy} from './pottery-script';

const fontKey='lembur_terakhir_pottery_large_text';
function button(key:string,text:string,action:()=>void){
  const b=document.createElement('button');b.type='button';b.dataset.potteryAct=key;b.textContent=text;b.onclick=action;return b;
}
const write=(el:HTMLElement,value:string)=>{if(el.textContent!==value)el.textContent=value;};
export class PotteryUI {
  private readonly dialog=document.createElement('dialog');
  private readonly title=document.createElement('h2');
  private readonly content=document.createElement('section');
  private readonly picture=document.createElement('canvas');
  private readonly detail=document.createElement('p');
  private readonly cue=document.createElement('p');
  private readonly feedback=document.createElement('p');
  private readonly actions=document.createElement('div');
  private readonly hud=document.createElement('aside');
  private readonly goal=document.createElement('span');
  private readonly danger=document.createElement('span');
  private readonly note:HTMLButtonElement;
  private readonly hint:HTMLButtonElement;
  private readonly near:HTMLButtonElement;
  private readonly toggle:HTMLButtonElement;
  private readonly font:HTMLButtonElement;
  private station:Site|'news'|'hint'|null=null;
  private nearby:Site|null=null;
  private message:Copy|null=null;
  private level:HTMLButtonElement;
  private put:HTMLButtonElement;
  private brake:HTMLButtonElement;
  holding=false;
  private alerted:Copy|null=null;
  private alertTime=0;
  private hintLevel=1;
  private signature='';
  private frame=0;
  private hidden=false;
  private large=false;

  constructor(private state:()=>PotteryState,private action:(id:Site,key:Copy)=>void,private use:(id:Site)=>void,
    private modal:(open:boolean)=>void,private portable:(key:'level'|'put')=>void){
    try{this.large=gameStorage.getItem(fontKey)==='1';}catch{/* the panel can still resize */}
    this.dialog.id='pottery87-dialog';this.dialog.translate=false;this.title.id='pottery87-title';
    this.dialog.setAttribute('aria-labelledby',this.title.id);
    this.content.className='sign-content';this.content.tabIndex=0;this.content.setAttribute('aria-labelledby',this.title.id);
    this.picture.width=440;this.picture.height=146;this.picture.setAttribute('aria-hidden','true');
    this.feedback.setAttribute('role','status');this.cue.className='sign-cue';this.actions.className='sign-actions';
    this.content.append(this.picture,this.detail,this.cue,this.feedback,this.actions);
    const toolbar=document.createElement('footer');toolbar.className='sign-toolbar';
    this.font=button('size','',()=>{
      this.large=!this.large;
      try{gameStorage.setItem(fontKey,this.large?'1':'0');}catch{/* the preference still applies this session */}
      this.setFont();
    });
    toolbar.append(this.font,button('close',word('close'),()=>this.close()));
    this.dialog.append(this.title,this.content,toolbar);
    this.dialog.oncancel=e=>{e.preventDefault();this.close();};
    this.dialog.onkeydown=e=>e.stopPropagation();
    document.body.append(this.dialog);this.setFont();

    this.hud.id='pottery87-hud';this.hud.translate=false;this.hud.hidden=true;
    this.goal.className='sign-goal';this.danger.className='sign-danger';this.danger.setAttribute('role','status');
    this.toggle=button('toggle','',()=>{this.hidden=!this.hidden;this.showGoal();});
    this.near=button('near','',()=>{if(this.nearby)this.use(this.nearby);});
    this.note=button('note',word('note'),()=>this.open('news'));
    this.hint=button('hint',word('hint'),()=>this.open('hint'));
    this.note.setAttribute('aria-keyshortcuts','N');this.hint.setAttribute('aria-keyshortcuts','H');
    const first=document.createElement('div');first.append(this.goal,this.toggle,this.near);
    const second=document.createElement('div');second.append(this.note,this.hint,this.danger);
    this.level=button('level',word('level'),()=>this.portable('level'));
    this.put=button('put',word('put'),()=>this.portable('put'));
    this.brake=this.holdButton();
    const load=document.createElement('div');load.append(this.level,this.put,this.brake);
    this.hud.append(first,second,load);document.body.append(this.hud);
  }
  private holdButton(){
    const b=button('hold',word('hold'),()=>{});b.style.touchAction='none';
    b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);this.holding=true;};
    b.onpointerup=b.onlostpointercapture=b.onpointercancel=()=>{this.holding=false;};
    b.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();this.holding=true;}};
    b.onkeyup=b.onblur=()=>{this.holding=false;};return b;
  }
  get isOpen(){return this.dialog.open;}
  open(id:Site|'news'|'hint'){
    if(this.isOpen)return;
    this.station=id;this.message=null;this.signature='';this.hintLevel=1;this.frame=0;
    this.hud.hidden=true;this.modal(true);this.dialog.showModal();this.content.scrollTop=0;this.draw();
  }
  close(){
    if(this.dialog.open){this.dialog.close();this.modal(false);}
    this.station=null;this.holding=false;
  }
  notice(key:Copy){this.alerted=key;this.alertTime=3;if(this.isOpen){this.message=key;this.draw();}}
  private setFont(){
    this.dialog.classList.toggle('sign-large',this.large);write(this.font,word(this.large?'smaller':'larger'));
    this.font.setAttribute('aria-pressed',String(this.large));
  }
  private showGoal(){
    this.goal.hidden=this.hidden;write(this.toggle,this.hidden?'▸':'▾');
    this.toggle.setAttribute('aria-expanded',String(!this.hidden));
    this.toggle.setAttribute('aria-label',word(this.hidden?'showGoal':'hideGoal'));
  }
  private draw(){
    if(!this.station)return;
    const id=this.station,s=this.state(),goal=objective(s);
    this.picture.hidden=id==='news'||id==='hint';
    if(id==='news'||id==='hint'){
      write(this.title,word(id==='news'?'notes':'hint'));write(this.cue,'');
      if(id==='news'){
        write(this.detail,s.history.length?s.history.slice().reverse().map(word).join('\n\n'):displayText(goal.detail));
        write(this.feedback,'');this.actions.replaceChildren();return;
      }
      write(this.detail,displayText(sites[goal.site].label));
      write(this.feedback,this.hintLevel===2?displayText(goal.detail)+'\n\n'+word(nextHint(s)):'');
      if(this.signature!=='hint'){this.signature='hint';this.actions.replaceChildren(button('more',word('more'),()=>{this.hintLevel=2;this.draw();}));}
      return;
    }
    const ctx=this.picture.getContext('2d');if(ctx)paint(ctx,id,s);
    write(this.title,displayText(sites[id].label));write(this.detail,displayText(goal.detail));
    const canHold=s.atMark||id==='safeMat'&&s.observed;
    const cue=canHold?word('shoulder')+' · '+Math.round(s.brake*100)+'%':
      id==='cart'?word(s.load===0?'straight':s.load<0?'leftLean':'rightLean')+' '+Math.abs(s.load):'';
    write(this.cue,cue);write(this.feedback,this.message?word(this.message):'');
    const keys=choices(s,id),signature=id+'|'+keys.join('/');
    if(signature===this.signature)return;
    this.signature=signature;const focus=this.actions.contains(document.activeElement);
    const buttons=keys.map(key=>key==='hold'?this.holdButton():button(key,word(key),()=>{
      this.message=null;this.action(id,key);if(this.isOpen)this.draw();
    }));
    this.actions.replaceChildren(...buttons);
    if(focus)(this.actions.querySelector<HTMLButtonElement>('[aria-pressed="true"]')??this.actions.querySelector('button')??
      this.dialog.querySelector<HTMLButtonElement>('[data-pottery-act=close]'))?.focus({preventScroll:true});
  }
  update(live:boolean,desk:boolean,room:string,p:Pos,dt:number){
    const s=this.state();
    if(this.isOpen&&!desk)this.close();
    if(desk&&this.station!=='news'&&this.station!=='hint'){
      this.frame+=dt;if(this.frame>=.12){this.frame=0;this.draw();}
    }
    const office=room==='pantry'&&Math.hypot(p.x-sites.entry.x,p.z-sites.entry.z)<2;
    this.hud.hidden=!(live&&(inPottery(room)||office));
    document.body.classList.toggle('pottery87-walking',!this.hud.hidden);
    if(this.hud.hidden)return;
    this.showGoal();const goal=displayText(objective(s,room).title);write(this.goal,goal);this.goal.title=goal;
    this.nearby=null;let distance=1.68;
    for(const [id,site] of Object.entries(sites) as [Site,typeof sites[Site]][]){
      if(site.room!==room||!available(s,id))continue;
      const d=Math.hypot(p.x-site.x,p.z-site.z);
      if(d<distance){distance=d;this.nearby=id;}
    }
    const label=this.nearby?displayText(sites[this.nearby].label):'';
    this.near.hidden=!label;write(this.near,label);this.near.title=label;
    this.note.hidden=!s.history.length;
    this.level.hidden=this.put.hidden=!s.carrying;
    this.brake.hidden=!canBrake(s,room,p);
    if(this.brake.hidden)this.holding=false;
    this.alertTime-=dt;
    const warning=!this.brake.hidden?word(this.holding?'braking':'shoulder')+' '+Math.round(s.brake*100)+'%':
      s.chase?word('crumb'):s.carrying?word(tiltCue(s)):s.pushing&&s.joints<2&&room==='service87'?word(s.joints?'alignRight':'alignLeft'):
      this.alertTime>0&&this.alerted?word(this.alerted):'';
    write(this.danger,warning);this.danger.title=warning;
  }
}
