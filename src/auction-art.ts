import {displayText} from './language';
import {line,type Copy} from './auction-script';
import type {AuctionState} from './auction-case';
import type {Site} from './auction-layout';
const ink='#173537',paper='#efdfb8',tide='#346263',gold='#efb965',rust='#ac6650',wood='#785846';
const word=(k:Copy)=>displayText(line(k));
export function drawAuction(c:CanvasRenderingContext2D,id:Site,s:AuctionState,zoom=false){
 const rect=(x:number,y:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
 const oval=(x:number,y:number,rx:number,ry:number,col:string)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*Math.PI);c.fill();};
 const path=(pts:number[][],col:string,w=3)=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=col;c.lineWidth=w;c.stroke();};
 const text=(v:string,x:number,y:number,size=18,col=paper)=>{c.fillStyle=col;c.font='bold '+size+'px system-ui';c.textAlign='center';c.fillText(v,x,y);};
 function paddle(x:number,y:number,n:number,back:boolean,scale=1){
  c.save();c.translate(x,y);c.scale(scale,scale);rect(-5,18,10,46,wood);oval(0,0,32,37,gold);oval(0,0,28,33,back?tide:paper);
  if(back){for(const xx of [-9,5]){rect(xx-2,-16,6,34,ink);rect(xx,-18,6,33,paper);}}else text(String(n),0,11,34,ink);
  oval(-3,49,13,10,'#b98467');path([[-38,71],[-14,51],[3,51]],'#b98467',12);c.restore();
 }
 function crate(x:number,y:number,w:number,h:number,mark=0){
  rect(x,y,w,h,wood);for(let j=1;j<4;j++)rect(x+3,y+j*h/4,w-6,2,'#b5946a');
  path([[x+7,y+h-5],[x+w-7,y+5]],'#c0946e',6);
  if(mark===2){oval(x+w*.52,y+h*.51,16,18,gold);oval(x+w*.56,y+h*.47,14,16,wood);}
  if(mark===1||mark===3){const cx=x+w/2,cy=y+h/2;path(mark===1?[[cx-10,cy],[cx+10,cy]]:[[cx-9,cy-10],[cx+8,cy+10],[cx+12,cy-8]],paper,4);}
 }
 function fish(x:number,y:number){oval(x,y,19,7,'#c6d4b6');path([[x-16,y],[x-27,y-6],[x-25,y+6],[x-16,y]],paper,3);oval(x+11,y-1,2,2,ink);}
 c.save();rect(0,0,480,200,ink);
 for(let y=19;y<200;y+=22)path([[0,y],[480,y-10]],'#234347',1);
 if(['practice','bench','hear','stool','rostrum'].includes(id)){
  const low=id==='stool'&&s.chair===2;if(zoom){c.translate(-68,-22);c.scale(1.35,1.35);}
  const showBack=id==='bench'?s.raised:id==='stool'||id==='practice'?s.side:id==='hear'||s.step===9&&s.lot===2;
  rect(0,145,480,10,wood);rect(74,115,110,60,'#685448');
  oval(125,57,17,21,'#bc9277');path([[105,110],[113,78],[136,77],[151,107]],'#a58c72',16);
  const raised=s.held||s.lot===1||s.lot===4||s.buyer===2;
  c.save();c.translate(157,98);c.rotate(raised?-.95:.30);rect(0,-3,45,6,gold);rect(35,-11,15,21,wood);c.restore();
  if(id==='rostrum'&&s.step===9&&s.lot>=2)paddle(201,91,7,false,.77);
  const last=id==='rostrum'&&s.step===10;
  paddle(278,low?76:97,last||id==='rostrum'&&s.lot<2?4:9,showBack,zoom?1.12:1);
  if(id==='bench'&&!s.raised){rect(231,111,104,35,wood);rect(232,110,102,4,gold);}
  if(low){oval(363,79,20,24,'#bd9676');rect(342,55,43,8,ink);oval(355,78,2,2,ink);oval(371,78,2,2,ink);}
  if(id==='rostrum')text(word('lot')+' '+(s.step===10?'3':s.lot<2?'1':'2'),67,34,17,gold);
 }else if(id==='stack'){
  if(!s.unstacked)for(let i=0;i<3;i++)crate(148+i*8,115-i*33,162,42);
  else{const n=s.turns[s.crate];crate(163,52,n%2?90:154,90,n===2?s.crate+1:0);text((s.crate+1)+' / 3',240,174); }
  rect(33,42,85,100,paper);oval(74,90,18,22,wood);oval(81,84,16,19,paper);
 }else if(id==='scale'){
  rect(75,134,265,11,gold);rect(136,145,139,29,tide);if(s.sample===1||s.sample===2){crate(121,87,150,47);if(s.sample===1){fish(167,81);fish(214,77);}}
  if(s.sample===3){rect(145,100,40,34,'#b5d2d2');rect(194,105,42,29,'#d6e4d9');}
  const kg=s.sample===0?0:s.sample===2?2:s.sample===3?3:11-(s.tara&1?2:0)-(s.tara&2?3:0);
  rect(324,45,120,54,paper);text(kg+' kg',384,82,25,ink);text('− '+((s.tara&1?2:0)+(s.tara&2?3:0))+' kg',382,141,17,gold);
 }else if(id==='copies'){
  const sheet=(x:number,y:number,col:string,k:Copy)=>{rect(x,y,219,116,col);text(word(k),x+108,y+24,15,ink);
   for(let i=0;i<3;i++)path([[x+20,y+39+i*23],[x+204,y+39+i*23]],wood,1);};
  sheet(83,41,paper,'original');const x=110+s.dx*19,y=54+s.dy*16;
  c.globalAlpha=.77;sheet(x,y,'#a6bec5','duplicate');c.globalAlpha=1;
  for(const off of [0,152]){c.strokeStyle=ink;c.lineWidth=3;c.beginPath();c.arc(132+off,90,8,0,Math.PI*2);c.stroke();oval(x+22+off,y+36,3,3,rust);}
  text(word('reweigh'),x+83,y+65,14,ink);text(word('sale'),x+164,y+90,14,ink);
 }else if(id==='deliver'){path([[57,106],[108,155],[365,152],[421,92],[57,106]],gold,6);if(s.decision==='boat'){crate(187,56,94,45);fish(227,49);}else{rect(184,53,111,54,paper);path([[184,54],[239,86],[294,54]],wood,3);}}
 else {crate(105,68,117,61);for(const x of [128,204])oval(x,144,14,14,gold);path([[247,143],[281,62],[281,145]],paper,4);rect(282,58,64,31,rust);text(s.route==='upper'?'▧':'◎',312,81,22);}
 c.restore();
}
export function auctionPicture(title:string){
 const boat=title===line('supper')||title===word('supper');if(!boat&&title!==line('receipt')&&title!==word('receipt'))return '';
 const motif=boat?'<path d="M58 51h152q-13 54-76 54T58 51" fill="#b9cbbb"/><ellipse cx="134" cy="51" rx="76" ry="13" fill="#e0bf80"/><path d="M121 31q-12-10-3-20m23 20q11-12 1-22" fill="none" stroke="#d8dfcb" stroke-width="3"/>':'<path fill="#ecdab3" d="M76 13h127v91H76z"/><path stroke="#667976" d="M88 33h99M88 44h99M88 55h72"/><text x="139" y="84" text-anchor="middle" fill="#203c42" font-family="cursive" font-size="21">Samin</text>';
 return '<svg role="img" aria-label="'+word(boat?'supper':'receipt')+'" viewBox="0 0 270 120"><rect width="270" height="120" fill="#305452"/>'+motif+'</svg>';
}
