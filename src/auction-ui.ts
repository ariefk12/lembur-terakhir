import {displayText} from './language';
import {choices,available,objective,type AuctionState,type Act} from './auction-case';
import {drawAuction} from './auction-art';
import {sites,type Site} from './auction-layout';
import {line,type Copy} from './auction-script';
import './auction.css';
const word=(key:Copy)=>displayText(line(key));
export class AuctionUI{
 private dialog=document.createElement('dialog');
 private title=document.createElement('h2');
 private picture=document.createElement('canvas');
 private caption=document.createElement('p');
 private status=document.createElement('p');
 private actions=document.createElement('div');
 private closeButton=document.createElement('button');
 private station:Site|null=null;
 private zoom=false;
 private message:Copy|null=null;
 private signature='';
 constructor(private state:()=>AuctionState,private play:(id:Site,k:Act)=>void,private modal:(open:boolean)=>void){
  this.dialog.id='auction80-dialog';this.dialog.translate=false;this.title.id='auction80-heading';this.dialog.setAttribute('aria-labelledby',this.title.id);
  this.picture.width=480;this.picture.height=200;this.picture.tabIndex=0;this.picture.setAttribute('role','img');this.status.setAttribute('role','status');
  this.closeButton.type='button';this.closeButton.dataset.auctionAct='close';this.closeButton.onclick=()=>this.close();
  this.dialog.append(this.title,this.picture,this.caption,this.status,this.actions,this.closeButton);document.body.append(this.dialog);
  this.dialog.oncancel=e=>{e.preventDefault();this.close();};this.dialog.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();this.close();return;}
   const key=({ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'} as Record<string,Copy>)[e.key];if(key&&!e.repeat){e.preventDefault();this.gesture(key);}};
  let start:{x:number;y:number}|null=null;
  this.picture.onpointerdown=e=>{start={x:e.clientX,y:e.clientY};this.picture.setPointerCapture(e.pointerId);};
  this.picture.onpointercancel=()=>{start=null;};this.picture.onpointerup=e=>{if(!start)return;const dx=e.clientX-start.x,dy=e.clientY-start.y;start=null;
   if(Math.max(Math.abs(dx),Math.abs(dy))<10){if(this.station==='copies')return;this.gesture('right');return;}
   this.gesture(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up');};
 }
 private gesture(k:Copy){const id=this.station;if(!id)return;
  const a=this.state();const key=id==='copies'?k:id==='stack'&&a.unstacked?'rotate':id==='practice'||id==='stool'&&a.chair===2?'flip':null;
  if(key&&choices(a,id).includes(key))this.choose(key);
 }
 get isOpen(){return this.dialog.open;}
 open(id:Site){this.station=id;this.message=null;this.signature='';this.zoom=false;this.modal(true);this.dialog.showModal();document.body.classList.add('auction80-working');this.draw();}
 close(){if(this.isOpen){this.dialog.close();this.modal(false);}this.station=null;document.body.classList.remove('auction80-working');}
 notice(k:Copy){this.message=k;if(this.isOpen)this.draw();}
 private choose(k:Copy){if(k==='look'||k==='wide')this.zoom=!this.zoom;else if(this.station){this.message=null;this.play(this.station,k);}if(this.isOpen)this.draw();}
 private draw(){const id=this.station;if(!id)return;const s=this.state();
  const hint:Copy|null=this.message??(id==='practice'?s.lesson?'bidOk':'tutor':id==='bench'?s.raised?'turned':s.held?'stopped':'nine':id==='rostrum'?s.step===10?s.buyer===2?'valid':s.buyer===1?'newBid':s.announced?'declared':'finalLot':s.lot<2?'lotA':s.lot===2?'lotB':'rechecked':null);
  this.title.textContent=displayText(sites[id].label);this.caption.textContent=displayText(objective(s,sites[id].room).detail);
  this.status.textContent=hint?word(hint):'';this.closeButton.textContent=word('close');
  const ctx=this.picture.getContext('2d');if(ctx)drawAuction(ctx,id,s,this.zoom);this.picture.setAttribute('aria-label',this.status.textContent||this.caption.textContent);
  const keys=choices(s,id);if(['bench','practice','stool','rostrum','hear'].includes(id))keys.push(this.zoom?'wide':'look');
  const signature=keys.join('/');if(signature===this.signature)return;this.signature=signature;
  const focused=this.actions.contains(document.activeElement)?(document.activeElement as HTMLButtonElement).dataset.auctionAct:null;this.actions.replaceChildren();
  for(const key of keys){const b=document.createElement('button');b.type='button';b.dataset.auctionAct=key;b.textContent=word(key);b.onclick=()=>this.choose(key);this.actions.append(b);}
  if(focused)(this.actions.querySelector<HTMLButtonElement>('[data-auction-act="'+focused+'"]')??this.picture).focus({preventScroll:true});
 }
 update(active:boolean,room:string){if(this.station&&(!active||sites[this.station].room!==room||!available(this.state(),this.station)))this.close();}
}
