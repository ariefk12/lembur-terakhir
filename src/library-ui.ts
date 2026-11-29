import {available,choices,monitorWarning,nextHint,objective,portableChoices,turnReady,type LibraryState,type Position} from './library-case';
import {inLibrary,sites,type Site} from './library-layout';
import {displayText} from './language';
import {gameStorage} from './game-storage';
import {paint,word} from './library-art';
import type {Copy} from './library-script';
import './library.css';

const fontKey='lembur_terakhir_library_large_text';
function button(key:string,text:string,action:()=>void){
  const control=document.createElement('button');
  control.type='button';control.dataset.libraryAct=key;control.textContent=text;control.onclick=action;
  return control;
}
export class LibraryUI {
  private readonly dialog=document.createElement('dialog');
  private readonly title=document.createElement('h2');
  private readonly content=document.createElement('section');
  private readonly picture=document.createElement('canvas');
  private readonly detail=document.createElement('p');
  private readonly cue=document.createElement('p');
  private readonly message=document.createElement('p');
  private readonly actions=document.createElement('div');
  private readonly hud=document.createElement('aside');
  private readonly goal=document.createElement('span');
  private readonly danger=document.createElement('span');
  private readonly book=document.createElement('span');
  private readonly row=document.createElement('div');
  private readonly note:HTMLButtonElement;
  private readonly hint:HTMLButtonElement;
  private readonly near:HTMLButtonElement;
  private readonly toggle:HTMLButtonElement;
  private readonly font:HTMLButtonElement;
  private readonly portableControls:HTMLButtonElement[];
  private station:Site|'news'|'hint'|null=null;
  private nearby:Site|null=null;
  private feedback:Copy|null=null;
  private hintLevel=1;
  private signature='';
  private frame=0;
  private hidden=false;
  private large=false;
  constructor(private state:()=>LibraryState,private action:(id:Site,k:Copy)=>void,private use:(id:Site)=>void,
    private bookAction:(key:Copy)=>void,private modal:(open:boolean)=>void,private explore:()=>boolean){
    try{this.large=gameStorage.getItem(fontKey)==='1';}catch{/* layout remains available */}
    this.dialog.id='library85-dialog';this.dialog.translate=false;this.title.id='library85-title';
    this.dialog.setAttribute('aria-labelledby',this.title.id);
    this.picture.width=440;this.picture.height=146;this.picture.setAttribute('aria-hidden','true');
    this.cue.className='library-cue';this.message.setAttribute('role','status');
    this.actions.className='library-actions';
    const toolbar=document.createElement('footer');toolbar.className='library-toolbar';
    this.font=button('size','',()=>{
      this.large=!this.large;
      try{gameStorage.setItem(fontKey,this.large?'1':'0');}catch{/* the open panel can still resize */}
      this.setFont();
    });
    toolbar.append(this.font,button('close',word('close'),()=>this.close()));
    this.content.className='library-content';this.content.tabIndex=0;this.content.setAttribute('aria-labelledby',this.title.id);
    this.content.append(this.picture,this.detail,this.cue,this.message,this.actions);
    this.dialog.append(this.title,this.content,toolbar);
    this.dialog.oncancel=e=>{e.preventDefault();this.close();};
    this.dialog.onkeydown=e=>e.stopPropagation();
    document.body.append(this.dialog);this.setFont();
    this.hud.id='library85-hud';this.hud.hidden=true;this.hud.translate=false;
    this.goal.className='library-goal';this.book.className='library-book';
    this.danger.className='library-danger';this.danger.setAttribute('role','status');
    this.toggle=button('toggle','▾',()=>{this.hidden=!this.hidden;this.showGoal();});
    this.near=button('near','',()=>{if(this.nearby)this.use(this.nearby);});
    this.note=button('note',word('readNote'),()=>this.open('news'));
    this.hint=button('hint',word('hint'),()=>this.open('hint'));
    this.portableControls=(['open','clip','shut'] as const).map(key=>button('book-'+key,word(key),()=>this.bookAction(key)));
    this.note.setAttribute('aria-keyshortcuts','N');this.note.title=word('readNote')+' [N]';
    this.hint.setAttribute('aria-keyshortcuts','H');this.hint.title=word('hint')+' [H]';
    for(const [i,key] of ['B','K','B'].entries()){
      const control=this.portableControls[i];control.setAttribute('aria-keyshortcuts',key);control.title=control.textContent+' ['+key+']';
    }
    this.row.append(this.goal,this.toggle,this.near);
    const actions=document.createElement('div');actions.append(this.book,...this.portableControls);
    const notes=document.createElement('div');notes.append(this.note,this.hint,this.danger);
    this.hud.append(this.row,actions,notes);document.body.append(this.hud);
  }
  get isOpen(){return this.dialog.open;}
  open(id:Site|'news'|'hint'){
    if(this.isOpen)return;
    this.station=id;this.feedback=null;this.signature='';this.frame=0;this.hintLevel=1;
    this.hud.hidden=true;this.modal(true);this.dialog.showModal();this.content.scrollTop=0;this.draw();
  }
  close(){
    if(this.dialog.open){this.dialog.close();this.modal(false);}
    this.station=null;
  }
  notice(key:Copy){if(this.isOpen){this.feedback=key;this.draw();}}
  private setFont(){
    this.dialog.classList.toggle('library-large',this.large);
    this.font.textContent=word(this.large?'smaller':'larger');
    this.font.setAttribute('aria-pressed',String(this.large));
  }
  private showGoal(){
    this.goal.hidden=this.hidden;this.toggle.textContent=this.hidden?'▸':'▾';
    this.toggle.setAttribute('aria-expanded',String(!this.hidden));this.toggle.setAttribute('aria-label',word(this.hidden?'goalShow':'goalHide'));
  }
  private setText(node:HTMLElement,value:string){if(node.textContent!==value)node.textContent=value;}
  private draw(){
    if(!this.station)return;
    const id=this.station,s=this.state(),explore=this.explore(),goal=objective(s);
    this.picture.hidden=id==='news'||id==='hint';
    if(id==='news'){
      this.setText(this.title,word('noteTitle'));
      this.setText(this.detail,s.history.length?s.history.slice().reverse().map(word).join('\n\n'):goal.detail);
      this.setText(this.message,'');this.setText(this.cue,'');this.actions.replaceChildren();return;
    }
    if(id==='hint'){
      this.setText(this.title,word('hint'));
      this.setText(this.detail,displayText(sites[goal.site].label));
      this.setText(this.message,this.hintLevel===2?displayText(goal.detail)+'\n\n'+word(nextHint(s)):'');
      this.setText(this.cue,'');
      if(this.signature!=='hint'){
        this.signature='hint';
        this.actions.append(button('more',word('hintMore'),()=>{this.hintLevel=2;this.draw();}));
      }
      return;
    }
    const ctx=this.picture.getContext('2d');if(ctx)paint(ctx,id,s,explore);
    this.setText(this.title,displayText(sites[id].label));
    this.setText(this.detail,displayText(goal.detail));
    const turn=s.turnSite===id,ready=turn&&turnReady(s,explore);
    let cue:Copy|null=turn?(ready?'pauseCue':s.turnTime>=5.55?'lateCue':'waitCue'):null;
    if(id==='practice'&&s.study===1)cue=s.studyTime>=1.85?'waitFigure':'foldNear';
    if(!cue&&(id==='practice'||id==='question'))cue=s.open?'openCue':'shutCue';
    this.setText(this.cue,cue?word(cue):'');
    this.setText(this.message,this.feedback?word(this.feedback):'');
    const keys=choices(s,id),signature=id+keys.join('|');
    if(signature===this.signature)return;
    this.signature=signature;const focused=this.actions.contains(document.activeElement);
    this.actions.replaceChildren(...keys.map(k=>button(k,word(k),()=>{
      this.feedback=null;this.action(id,k);if(this.isOpen)this.draw();
    })));
    if(focused)(this.actions.querySelector('button')??this.dialog.querySelector<HTMLButtonElement>('[data-library-act=close]'))?.focus({preventScroll:true});
  }
  update(live:boolean,panel:boolean,room:string,p:Position,dt:number){
    const s=this.state();
    if(this.isOpen&&!panel)this.close();
    if(panel&&this.station!=='news'&&this.station!=='hint'){
      this.frame+=dt;if(this.frame>=.12){this.frame=0;this.draw();}
    }
    this.hud.hidden=!(live&&(inLibrary(room)||room==='clinic'&&Math.hypot(p.x-sites.entry.x,p.z-sites.entry.z)<2.1));
    document.body.classList.toggle('library85-walking',!this.hud.hidden);
    if(this.hud.hidden)return;
    this.showGoal();
    const goal=displayText(objective(s,room).title);this.setText(this.goal,goal);this.goal.title=goal;
    this.nearby=null;let best=1.65;
    for(const [id,q] of Object.entries(sites) as [Site,typeof sites[Site]][]){
      if(q.room!==room||!available(s,id))continue;
      const distance=Math.hypot(p.x-q.x,p.z-q.z);
      if(distance<best){this.nearby=id;best=distance;}
    }
    const near=this.nearby?displayText(sites[this.nearby].label):'';
    this.near.hidden=!near;this.setText(this.near,near);this.near.title=near;
    const carry=inLibrary(room)?portableChoices(s):[];
    this.book.hidden=!carry.length;this.setText(this.book,word(s.open?'openCue':'shutCue'));
    this.portableControls.forEach(control=>{control.hidden=!carry.includes(control.dataset.libraryAct!.slice(5) as Copy);});
    this.note.hidden=!s.history.length;
    const latest=s.history[s.history.length-1];
    const danger=latest==='caught'?'catchCue':monitorWarning(s,room)?'hushCue':
      s.open&&(room==='stacks85'||room==='pictures85')?'foldNear':null;
    this.setText(this.danger,danger?word(danger):'');
  }
}
