import {choices,objective,type Daycare,type Interaction} from './daycare-case';
import {sites} from './daycare-layout';
import {line,type Copy} from './daycare-script';
import {displayText} from './language';
import './exhibit.css';
const word=(key:Copy)=>displayText(line(key));
export function albumPicture(title:string){
 const page=title===line('napArt')?'left':title===line('playArt')?'right':title===line('spread')?'both':'';
 if(!page)return '';
 const duck='<path fill="#f5bd51" stroke="#614936" stroke-width="3" d="M17 54q17 12 33-3q-5-22 9-25q19-2 19 17l10 4-12 5q-1 21-28 23-24 0-31-21Z"/><circle cx="68" cy="36" r="2.6"/>';
 const left='<g><rect x="2" y="2" width="116" height="92" rx="7" fill="#cab49b"/><path d="M5 67q45-38 108 4v19H5" fill="#6c9b91"/>'+duck+'<path d="M16 64q30 15 48-1l-8 17-35-1Z" fill="#df9c92"/><path d="m90 17 5 7 8-1-6 6 1 8-8-4-7 3 2-8-5-5 7-1Z" fill="#fff2bd"/></g>';
 const right='<g transform="translate(120)"><rect x="2" y="2" width="116" height="92" rx="7" fill="#e5d5ae"/>'+duck+'<path d="M5 64q10-6 20 0t20 0t20 0t20 0t25 0v23H5Z" fill="#689fa6"/><path d="m66 65 38-1-9 10H75Z" fill="#a56354"/></g>';
 return '<svg role="img" aria-label="'+displayText(title)+'" style="display:block;width:100%;max-height:9rem" viewBox="'+(page==='right'?'120 0 120 96':page==='left'?'0 0 120 96':'0 0 240 96')+'">'+(page!=='right'?left:'')+(page!=='left'?right:'')+'</svg>';
}
export class DaycareUI{
 private dialog=document.createElement('dialog');private title=document.createElement('h2');private hint=document.createElement('p');
 private status=document.createElement('p');private diagram=document.createElement('div');private keys=document.createElement('div');private button=document.createElement('button');
 private current:Interaction|null=null;
 constructor(private state:()=>Daycare,private action:(id:Interaction,key:Copy)=>string,private signal:()=>void,private modal:(open:boolean)=>void){
  this.dialog.className='exhibit74-dialog';this.dialog.id='daycare75-dialog';this.dialog.translate=false;this.title.id='daycare75-current';
  this.dialog.setAttribute('aria-labelledby',this.title.id);this.status.setAttribute('role','status');this.status.className='exhibit74-feedback';
  this.diagram.className='daycare75-diagram';this.keys.className='exhibit74-actions';const close=document.createElement('button');close.textContent=word('close');close.dataset.dayClose='';close.onclick=()=>this.close();
  this.dialog.append(this.title,this.hint,this.diagram,this.keys,this.status,close);document.body.append(this.dialog);
  this.dialog.oncancel=e=>{e.preventDefault();this.close();};this.dialog.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();this.close();}};
  window.addEventListener('keydown',e=>{if(e.code==='KeyY'&&!e.repeat&&!this.button.hidden&&!this.isOpen){e.preventDefault();this.signal();}});
  this.button.type='button';this.button.id='daycare75-signal';this.button.translate=false;this.button.hidden=true;this.button.onclick=()=>this.signal();document.body.append(this.button);
 }
 get isOpen(){return this.dialog.open;}
 update(visible:boolean,s:Daycare){
  this.button.hidden=!visible||this.isOpen;
  if(visible){const label='✋ '+word('gesture')+(matchMedia('(pointer:fine)').matches?' [Y]':'')+(s.queue.length?' · '+word('walking'):s.ack>0?' · '+word('palm'):s.step===5&&!s.curtain?' · '+word('cloth'):'');if(this.button.textContent!==label)this.button.textContent=label;}
 }
 open(id:Interaction){
  if(this.isOpen)return;this.current=id;this.title.textContent=id==='gesture'?word('gesture'):displayText(sites[id].label);
  this.status.textContent=id==='switches'?word(this.state().pulse%2?'unlit':'lit'):'';
  this.keys.replaceChildren();for(const key of choices(this.state(),id)){
   const b=document.createElement('button');b.type='button';b.textContent=word(key);b.dataset.dayAct=key;
   b.onclick=()=>{const msg=this.action(id,key);if(!this.isOpen)return;this.status.textContent=displayText(msg);this.render();
    if(id==='gesture')this.close();};this.keys.append(b);
  }
  this.render();this.modal(true);this.dialog.showModal();
 }
 private render(){
  const s=this.state(),id=this.current;this.hint.textContent=displayText(objective(s).detail);
  const arrows=['↑','→','↓','←'];
  this.diagram.textContent=id==='trays'?'☀   '+arrows[s.mine]+'   │   '+arrows[s.hers]+'   ☀':id==='switches'?(s.pulse%2?'○':'●')+'   │   '+s.pulse+' / 4':
   id==='soles'?((s.flips&1?'║':'?')+'   │   '+(s.flips&2?'A ║   B ∴':'?')):id==='papers'?((s.sheets&1?'☑':'□')+'   16.20     '+(s.sheets&2?'☑':'□')+'   —'):
   id==='duck'?'⚙   ━━━┳━━   ♫':id==='rug'?'▧   '+(s.runner?'━━━━':'····')+'   ▧':'';
  this.diagram.hidden=!this.diagram.textContent;
 }
 close(){if(!this.isOpen)return;this.current=null;this.dialog.close();this.modal(false);}
}
