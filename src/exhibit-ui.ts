import {buttons,objective,goalFurniture,type ExhibitState,type Console} from './exhibit-case';
import {spots} from './exhibit-layout';
import {line,type Copy} from './exhibit-script';
import {displayText} from './language';
import './exhibit.css';

const word=(k:Copy)=>displayText(line(k));
function diagram(canvas:HTMLCanvasElement,id:Console,s:ExhibitState){
 const c=canvas.getContext('2d')!;const w=560,h=170;
 c.clearRect(0,0,w,h);c.fillStyle='#17312e';c.fillRect(0,0,w,h);c.strokeStyle='#304c46';c.lineWidth=1;
 for(let x=0;x<w;x+=20){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke();}
 for(let y=0;y<h;y+=20){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();}
 const gold='#ffd183',cream='#eeead2',aqua='#8ce0ce';
 function box(x:number,y:number,ww:number,hh:number,color:string){c.fillStyle=color;c.fillRect(x,y,ww,hh);}
 function stroke(x:number,y:number,xx:number,yy:number,color:string,width=3){c.lineWidth=width;c.strokeStyle=color;c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.stroke();}
 function label(str:string,x:number,y:number,color=cream,size=16){c.fillStyle=color;c.font='bold '+size+'px monospace';c.fillText(str,x,y,245);}
 function outline(x:number,y:number,color:string){
   c.strokeStyle=color;c.lineWidth=3;c.strokeRect(x,y,290,67);c.strokeRect(x+173,y+22,14,14);
   for(let i=0;i<5;i++)stroke(x+18+i*9,y+9,x+18+i*9,y+37,color,2);
 }
 if(id==='plans'){
   outline(126,48,cream);c.setLineDash([7,4]);outline(126+(s.planX-2)*17,48+(s.planZ-1)*18,aqua);c.setLineDash([]);
   stroke(335,111,377,111,gold,6);label('① □   ② ▥',19,26);
 }else if(id==='model'){
   const mirrored=s.step>=6,preview=mirrored?s.twinPreview:s.preview,actual=mirrored?s.twin:s.module;
   for(const [left,v,txt,color] of [[18,actual,'now',cream],[297,preview,'preview',gold]] as const){
     label(word(txt),left,25,color);
     if(mirrored){
       for(let i=0;i<3;i++){box(left+24+i*72,71,48,5,aqua);box(left+24+i*72,123,48,5,aqua);}
       box(left+39+v*72,46,16,22,cream);box(left+39+(2-v)*72,99,16,22,gold);label('△',left+181,151,gold);
     }else{
       stroke(left+16,104,left+206,104,aqua,3);c.save();c.translate(left+100,102);c.rotate((v-1)*Math.PI/3);box(-57,-5,114,10,color);c.restore();label('→',left+202,110);
     }
   }
 }else if(id==='rack'||id==='pullHandle'){
   stroke(65,117,458,117,cream);stroke(245,117,390,61,s.side?gold:aqua);
   for(let j=0;j<5;j++)stroke(372+j*13,48,383+j*13,66,gold,2);
   const x=66+s.rail*162,y=s.side&&s.rail===2?61:117;box(x-21,y-35,48,30,aqua);box(x-17,y-4,8,8,cream);box(x+17,y-4,8,8,cream);
   label(word(s.side?'siding':'straight'),20,28);label(s.rail+' / 2',465,150);
 }else if(id==='plate'){
   box(54,32,452,104,'#d7c9a7');c.save();c.beginPath();c.rect(54,32,452*s.rub/4,104);c.clip();
   label(word('rest'),85,77,'#3d4136',25);label('R. W.',87,113,'#534b3a',27);c.restore();
   label(s.rub+' / 4',457,155);
 }else if(id==='furniture'){
   function plan(left:number,values:{bench:number;table:number;flask:number},txt:Copy){
     label(word(txt),left,25);const icons=['▬','▦','◉'];
     (['bench','table','flask'] as const).forEach((k,i)=>{
       const x=left+22+i*66;
       for(let j=0;j<3;j++)box(x,54+j*34,32,2,'#83958b');
       label(icons[i],x+3,60+values[k]*34,k==='flask'?gold:aqua,25);
     });
   }
   plan(23,goalFurniture,'reference');plan(297,s,'live');
 }else if(id==='ledger'){
   [word('print'),word('name'),word('ticket')].forEach((t,i)=>{label((s.evidence&(1<<i)?'☑ ':'□ ')+t,34,42+i*43,i===2?cream:gold,20);});
 }else{
   const choice=s.hinge;label(word('preview'),24,29);stroke(230,90,280,90,cream,7);
   stroke(280,90,470,48,choice==='gallery'?gold:'#66867a',choice==='gallery'?7:2);
   stroke(280,90,470,131,choice==='staff'?gold:'#66867a',choice==='staff'?7:2);
   label(word('gallerySide'),330,35);label(word('serviceSide'),315,159);box(272,82,16,16,cream);
 }
}
export class ExhibitUI{
 private dialog=document.createElement('dialog');
 private hud=document.createElement('aside');
 private drawing=document.createElement('canvas');
 private controls=document.createElement('div');
 private feedback=document.createElement('p');
 private title=document.createElement('h2');
 private hint=document.createElement('p');
 private current:Console|null=null;
 private held=0;
 private drag=0;
 private hudExpanded=false;
 private hudHidden=false;
 private hudKey='';
 constructor(private state:()=>ExhibitState,private action:(id:Console,key:Copy)=>string,private modal:(open:boolean)=>void){
   this.dialog.className='exhibit74-dialog';this.dialog.id='exhibit74-workbench';this.dialog.translate=false;
   this.dialog.setAttribute('aria-labelledby','exhibit74-name');this.title.id='exhibit74-name';
   this.drawing.width=560;this.drawing.height=170;this.drawing.setAttribute('role','img');
   this.controls.className='exhibit74-actions';this.feedback.setAttribute('role','status');this.feedback.className='exhibit74-feedback';
   const done=document.createElement('button');done.type='button';done.textContent=word('done');done.dataset.exhibitClose='';done.onclick=()=>this.close();
   this.dialog.append(this.title,this.hint,this.drawing,this.controls,this.feedback,done);document.body.append(this.dialog);
   this.dialog.addEventListener('cancel',e=>{e.preventDefault();this.close();});
   this.dialog.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();this.close();}});
   const stop=()=>{window.clearInterval(this.held);this.held=0;this.drag=0;};
   this.controls.addEventListener('pointerdown',e=>{
     const target=(e.target as HTMLElement).closest<HTMLElement>('[data-act="rub"]');
     if(!target)return;target.setPointerCapture(e.pointerId);
     stop();this.held=window.setInterval(()=>{if(this.current==='plate'&&this.state().step===5)this.perform('rub');else stop();},320);
   });
   for(const k of ['pointerup','lostpointercapture','pointercancel'])this.controls.addEventListener(k,stop);
   this.drawing.onpointerdown=e=>{if(this.current!=='plate')return;this.drawing.setPointerCapture(e.pointerId);this.drag=1;};
   this.drawing.onpointermove=e=>{if(this.drag&&this.current==='plate'){this.drag+=Math.hypot(e.movementX,e.movementY);if(this.drag>=24){this.drag=1;this.perform('rub');}}};
   this.drawing.onpointerup=this.drawing.onpointercancel=stop;
   this.hud.className='exhibit74-hud';this.hud.translate=false;this.hud.hidden=true;document.body.append(this.hud);
 }
 get isOpen(){return this.dialog.open;}
 private render(){
   if(!this.current)return;
   const id=this.current,s=this.state(),keys=buttons(s,id);
   this.title.textContent=displayText(spots[id].label);this.hint.textContent=displayText(objective(s).detail);
   diagram(this.drawing,id,s);
   this.drawing.setAttribute('aria-label',this.title.textContent+' · '+this.hint.textContent);
   if(this.controls.dataset.keys!==keys.join('|')){
     this.controls.dataset.keys=keys.join('|');this.controls.replaceChildren();
     keys.forEach(key=>{const el=document.createElement('button');el.type='button';el.dataset.act=key;el.textContent=word(key);el.onclick=()=>this.perform(key);this.controls.append(el);});
   }
   for(const e of this.controls.querySelectorAll<HTMLButtonElement>('button')){
     const bit=({print:1,name:2,ticket:4} as Record<string,number>)[e.dataset.act!];
     if(bit)e.setAttribute('aria-pressed',String(!!(s.evidence&bit)));
   }
 }
 private perform(key:Copy){
   if(!this.current)return;const msg=this.action(this.current,key);
   if(msg)this.feedback.textContent=displayText(msg);
   this.render();
 }
 open(id:Console){
   if(this.isOpen)return;this.current=id;this.feedback.textContent='';this.controls.dataset.keys='';this.controls.replaceChildren();
   this.render();this.modal(true);this.dialog.showModal();
 }
 close(){
   if(!this.isOpen)return;window.clearInterval(this.held);this.held=0;this.drag=0;this.current=null;this.dialog.close();this.modal(false);
 }
 updateHud(active:boolean,s:ExhibitState,cue?:Copy){
   this.hud.hidden=!active||this.isOpen;document.body.classList.toggle('is-exhibit74-hud',!this.hud.hidden);
   this.hud.classList.toggle('is-by-rack',s.step===3||s.step===4);if(this.hud.hidden)return;
   const key=[s.step,this.hudExpanded,this.hudHidden,cue].join('|');if(key===this.hudKey)return;this.hudKey=key;this.hud.replaceChildren();
   const toggle=(txt:string,fn:()=>void)=>{const b=document.createElement('button');b.textContent=txt;b.onclick=()=>{fn();this.hudKey='';this.updateHud(true,s,cue);};this.hud.append(b);};
   if(!this.hudHidden){const goal=objective(s);toggle(displayText(goal.title),()=>this.hudExpanded=!this.hudExpanded);
     if(cue){const p=document.createElement('p');p.textContent=word(cue);this.hud.append(p);}
     if(this.hudExpanded){const p=document.createElement('p');p.textContent=displayText(goal.detail);this.hud.append(p);}
   }
   toggle(word(this.hudHidden?'show':'hide'),()=>{this.hudHidden=!this.hudHidden;this.hudExpanded=false;});
 }
}
