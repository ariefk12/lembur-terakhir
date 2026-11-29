import {available, choices, flowCue, hook, mayaReady, objective, steamClear, type IceState} from './ice-case';
import {inIce, sites, type Site} from './ice-layout';
import {displayText} from './language';
import {paint, word} from './ice-art';
import type {Copy} from './ice-script';
import './ice.css';

function button(key:string,text:string,action:()=>void) {
  const control=document.createElement('button');
  control.type='button';control.dataset.iceAct=key;control.textContent=text;control.onclick=action;
  return control;
}
type Pos={x:number;z:number};
export class IceUI {
  private readonly dialog=document.createElement('dialog');
  private readonly title=document.createElement('h2');
  private readonly picture=document.createElement('canvas');
  private readonly detail=document.createElement('p');
  private readonly cue=document.createElement('p');
  private readonly message=document.createElement('p');
  private readonly actions=document.createElement('div');
  private readonly hud=document.createElement('aside');
  private readonly goal=document.createElement('span');
  private readonly danger=document.createElement('span');
  private readonly chip:HTMLButtonElement;
  private readonly toggle:HTMLButtonElement;
  private readonly read:HTMLButtonElement;
  private station:Site|'news'|null=null;
  private nearby:Site|null=null;
  private feedback:Copy|null=null;
  private signature='';
  private frame=0;
  private hidden=false;

  constructor(private state:()=>IceState,private action:(id:Site,key:Copy)=>void,private use:(id:Site)=>void,
    private modal:(open:boolean)=>void,private explore:()=>boolean) {
    this.dialog.id='ice84-dialog';this.dialog.translate=false;this.title.id='ice84-title';
    this.dialog.setAttribute('aria-labelledby',this.title.id);
    this.picture.width=440;this.picture.height=146;this.picture.setAttribute('aria-hidden','true');
    this.message.setAttribute('role','status');
    this.cue.className='ice-cue';this.actions.className='ice-actions';
    this.dialog.append(this.title,this.picture,this.detail,this.cue,this.message,this.actions,button('close',word('close'),()=>this.close()));
    this.dialog.oncancel=event=>{event.preventDefault();this.close();};
    this.dialog.onkeydown=event=>event.stopPropagation();
    document.body.append(this.dialog);
    this.hud.id='ice84-hud';this.hud.hidden=true;this.hud.translate=false;
    this.goal.className='ice-goal';this.danger.className='ice-danger';this.danger.setAttribute('role','status');
    this.toggle=button('toggle','',()=>{this.hidden=!this.hidden;this.showGoal();});
    this.chip=button('near','',()=>{if(this.nearby)this.use(this.nearby);});
    this.read=button('read',word('read'),()=>this.open('news'));
    const row=document.createElement('div');row.append(this.goal,this.toggle,this.chip);
    const notes=document.createElement('div');notes.append(this.read,this.danger);
    this.hud.append(row,notes);document.body.append(this.hud);
  }
  get isOpen(){return this.dialog.open;}
  open(id:Site|'news'){
    this.station=id;this.feedback=null;this.signature='';this.frame=0;
    this.hud.hidden=true;this.modal(true);this.dialog.showModal();this.dialog.scrollTop=0;this.draw();
  }
  close(){
    if(this.dialog.open){this.dialog.close();this.modal(false);}
    this.station=null;
  }
  notice(key:Copy){if(this.isOpen){this.feedback=key;this.draw();}}

  private showGoal(){
    this.goal.hidden=this.hidden;
    this.toggle.textContent=this.hidden?'▸':'▾';
    this.toggle.setAttribute('aria-expanded',String(!this.hidden));
    this.toggle.setAttribute('aria-label',word(this.hidden?'show':'toggle'));
  }
  private draw(){
    if(!this.station)return;
    const id=this.station,s=this.state(),explore=this.explore();
    this.picture.hidden=id==='news';
    if(id==='news'){
      this.title.textContent=word('noteTitle');
      this.detail.textContent=word(s.history[s.history.length-1]??'h1');
      this.cue.textContent=this.message.textContent='';
      this.actions.replaceChildren();
      return;
    }
    const ctx=this.picture.getContext('2d');
    if(ctx)paint(ctx,id,s,explore);
    this.title.textContent=displayText(sites[id].label);
    this.detail.textContent=displayText(objective(s).detail);
    let cue:Copy|null=null;
    if(id==='moldDesk'||id==='branch'||id==='block')cue=flowCue(s);
    if(id==='branch'&&s.study===1&&s.studyTime>=2.4)cue='cut';
    if(id==='louvers'||id==='steamProof')cue=steamClear(s)?'steamClear':'steamClosed';
    if(id==='latch'&&s.mayaTime>0)cue=mayaReady(s,explore)?'readyMaya':s.mayaTime>=5.6?'missed':'waitingMaya';
    const cueText=cue?word(cue):'';
    if(this.cue.textContent!==cueText)this.cue.textContent=cueText;
    const message=this.feedback&&!(id==='latch'&&cue==='readyMaya'&&this.feedback==='waitingMaya')?word(this.feedback):'';
    if(this.message.textContent!==message)this.message.textContent=message;
    const keys=choices(s,id),signature=keys.join(',');
    if(this.signature===signature)return;
    this.signature=signature;
    const focused=this.actions.contains(document.activeElement);
    this.actions.replaceChildren(...keys.map(key=>button(key,word(key),()=>{
      this.feedback=null;this.action(id,key);if(this.isOpen)this.draw();
    })));
    if(focused)(this.actions.querySelector('button')??this.dialog.querySelector<HTMLButtonElement>('[data-ice-act=close]'))?.focus({preventScroll:true});
  }
  update(live:boolean,desk:boolean,room:string,p:Pos,dt:number){
    const s=this.state();
    if(this.isOpen&&!desk)this.close();
    if(desk){this.frame+=dt;if(this.frame>=.12){this.frame=0;this.draw();}}
    const office=room==='loading'&&Math.hypot(p.x-sites.entry.x,p.z-sites.entry.z)<2.2;
    this.hud.hidden=!(live&&(inIce(room)||office));
    document.body.classList.toggle('ice84-walking',!this.hud.hidden);
    if(this.hud.hidden)return;
    this.showGoal();
    const goal=displayText(objective(s,room).title);
    if(this.goal.textContent!==goal)this.goal.textContent=goal;
    this.goal.title=goal;
    let best=1.65;this.nearby=null;
    for(const [id,site] of Object.entries(sites) as [Site,typeof sites[Site]][]){
      if(site.room!==room||!available(s,id))continue;
      const distance=Math.hypot(p.x-site.x,p.z-site.z);
      if(distance<best){best=distance;this.nearby=id;}
    }
    const actions=this.nearby?choices(s,this.nearby):[];
    const near=this.nearby?(actions.length===1?word(actions[0]):displayText(sites[this.nearby].label)):'';
    this.chip.hidden=!near;if(this.chip.textContent!==near)this.chip.textContent=near;
    const h=hook(s,room);
    this.read.hidden=!s.history.length;
    const latest=s.history[s.history.length-1];
    const danger=latest==='caught'?word('caughtCue'):h?.warning?word('warning'):h?.stopped?word('stopped'):'';
    if(this.danger.textContent!==danger)this.danger.textContent=danger;
  }
}
