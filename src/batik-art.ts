import {goalPath,foldSequence,pieces,type BatikState} from './batik-case';
import type {Site} from './batik-layout';
import {line,type Copy} from './batik-script';
import {displayText} from './language';

const ivory='#f8e9bf',blue='#243f50',clay='#aa6848',gold='#dcb779',ink='#302d35',teal='#618c89';
const word=(key:Copy)=>displayText(line(key));
type C=CanvasRenderingContext2D;
function rect(c:C,x:number,y:number,w:number,h:number,color:string){c.fillStyle=color;c.fillRect(x,y,w,h);}
function oval(c:C,x:number,y:number,rx:number,ry:number,color:string){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();}
function stroke(c:C,points:number[][],color:string,width=2){c.strokeStyle=color;c.lineWidth=width;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();}
function label(c:C,str:string,x:number,y:number,w=135,size=15){c.fillStyle=ivory;c.textAlign='center';c.font='600 '+size+'px system-ui';c.fillText(str,x,y,w);}
export function textile(c:C,w:number,h:number,variant=0){
 rect(c,0,0,w,h,[blue,clay,'#536d68'][variant%3]);
 for(let y=-12;y<h+20;y+=30)for(let x=-20+(y%60===18?15:0);x<w+20;x+=34){
  c.save();c.translate(x,y);c.strokeStyle=variant===1?'#ebbc8c':'#90a49b';c.lineWidth=1.3;
  for(let j=0;j<4;j++){c.rotate(Math.PI/2);c.beginPath();c.ellipse(6,0,6,2.9,0,0,Math.PI*2);c.stroke();}oval(c,0,0,1.6,1.6,gold);c.restore();}
 stroke(c,[[0,4],[w,4]],ivory,3);stroke(c,[[0,h-5],[w,h-5]],gold,3);
}
function person(c:C,x:number,y:number,scale:number,skirt:boolean){
 c.save();c.translate(x,y);c.scale(scale,scale);oval(c,0,-30,6,7,ink);oval(c,1,-28,4.6,5.2,gold);
 stroke(c,[[-3,-19],[-7,-8],[-12,-10]],ivory,3);stroke(c,[[3,-20],[9,-14],[13,-18]],gold,3);
 if(skirt){c.fillStyle=clay;c.beginPath();c.moveTo(-3,-23);c.lineTo(-9,-1);c.lineTo(9,-1);c.lineTo(3,-23);c.fill();
 for(let i=0;i<3;i++)stroke(c,[[-5,-5-i*4],[5,-7-i*4]],gold,1);}
 else rect(c,-5,-22,11,15,teal);
 stroke(c,[[-3,-6],[-5,4],[-10,5]],ivory,2.8);stroke(c,[[3,-6],[6,3],[10,4]],ivory,2.8);c.restore();
}
export function mural(c:C,s:BatikState,side=false){
 textile(c,480,220,0);
 if(side){rect(c,80,45,320,123,'#dbbe8b');rect(c,92,54,296,100,'#573e36');label(c,word('label'),240,95,278,14);label(c,'NINGSIH',240,134,230,20);return;}
 rect(c,20,36,440,146,'#3d5359');
 for(let i=0;i<6;i++){const x=23+i*70;rect(c,x,75,57,47,'#886750');stroke(c,[[x-3,76],[x+22,55],[x+61,76]],gold,4);rect(c,x+8,90,12,12,blue);}
 stroke(c,[[24,160],[140,143],[245,159],[352,139],[451,147]],ivory,9);
 for(let i=0;i<3;i++)person(c,60+i*91+(s.label>=2?23:0),147+(i%2)*8,1.05,false);
 rect(c,416,83,15,64,clay);if(!s.hung)person(c,390,144,1.12,true);
}
export function doorPrint(c:C,x:number,y:number,w:number,h:number,chipLeft:boolean,hingeRight:boolean,mode:'both'|'chip'|'hinge'='both'){
 const a=x+w*.12,b=x+w*.88,top=y+h*.12,bottom=y+h*.83;
 rect(c,x,y,w,h,'#ded1ac');for(let j=0;j<h;j+=6)stroke(c,[[x,y+j],[x+w,y+j]],'#c4b695',.6);
 if(mode!=='chip'){
  stroke(c,[[a,bottom],[a,top],[b,top],[b,bottom]],ink,3);
  const hinge=hingeRight?b:a;for(const q of [.31,.50])rect(c,hinge-5,y+h*q,10,5,clay);
 }
 if(mode!=='hinge'){const chip=chipLeft?a+w*.12:b-w*.12;stroke(c,[[a,bottom],[chip-6,bottom],[chip,bottom-8],[chip+6,bottom],[b,bottom]],ink,4);}
 else{stroke(c,[[a,bottom+4],[a+w*.26,bottom+4],[a+w*.36,bottom-3],[b,bottom-3]],blue,3);}
}
export const grid={x:24,y:14,w:144,h:64};
export function cellAt(x:number,y:number){const col=Math.floor((x-grid.x)/grid.w),row=Math.floor((y-grid.y)/grid.h);return col>=0&&row>=0&&col<3&&row<3?row*3+col:-1;}
function center(n:number){return [grid.x+(n%3+.5)*grid.w,grid.y+(Math.floor(n/3)+.5)*grid.h];}
function footprints(c:C,x:number,y:number,facing=1){
 c.save();c.translate(x,y);c.scale(facing,1);oval(c,-5,3,5,2.3,ink);oval(c,3,-3,5,2.3,ink);oval(c,8,-4,1.6,1.9,ink);c.restore();
}
function waxDrawing(c:C,s:BatikState,id:Site,example:boolean){
 const path=goalPath(s),vat=id==='vat',wet=vat&&s.bath!=='raw'&&s.bath!=='dyed',inDye=vat&&s.bath==='dyed';
 for(let n=0;n<9;n++){const [x,y]=center(n),wax=s.wax.includes(n),white=example?path.includes(n):wax;
  rect(c,x-grid.w/2+2,y-grid.h/2+2,grid.w-4,grid.h-4,inDye?'#354954':white?ivory:wet?blue:'#957c65');
  for(let j=-24;j<24;j+=7)stroke(c,[[x-grid.w/2+5,y+j],[x+grid.w/2-5,y+j+(white?0:4)]],white?'#c4ae83':wet?'#748991':'#af9981',.85);
  if(!vat) {c.fillStyle=ink;c.font='16px monospace';c.textAlign='left';c.fillText(String(n+1),x-grid.w/2+8,y-9);}
 }
 if(!inDye){c.setLineDash(vat?[]:[3,6]);stroke(c,path.map(center),vat?'#bda77b':'#3c3535',vat?1.3:2.7);c.setLineDash([]);}
 const [a,b]=center(path[0]),[e,f]=center(path[path.length-1]);oval(c,a-18,b,7,7,teal);rect(c,e+8,f-2,23,5,ink);rect(c,e+10,f+2,3,7,ink);rect(c,e+28,f-8,3,17,ink);
 if(wet){const i=Math.min(s.foot,path.length-1),[x,y]=center(path[i]);if(s.bath==='gap'){stroke(c,[[x-9,y-10],[x+9,y+9]],clay,4);stroke(c,[[x+9,y-10],[x-9,y+9]],clay,4);}
  const [px,py]=center(path[Math.max(0,Math.min(path.length-1,s.foot-1))]);footprints(c,px,py+11);person(c,px+3,py, .70,true);}
}
export function drawBatik(c:C,id:Site,s:BatikState,opt:{example?:boolean;evidence?:boolean;zoom?:boolean;focus?:number}={}){
 c.save();c.clearRect(0,0,480,220);rect(c,0,0,480,220,'#263b40');
 if(id==='frame')mural(c,s,s.label===1);
 else if(id==='desk'||id==='repair'||id==='vat')waxDrawing(c,s,id,!!opt.example);
 else if(id==='rack'||id==='sample'){
  for(let i=0;i<3;i++){const x=36+i*143;c.save();c.translate(x,24);textile(c,110,133,i);c.restore();const cuts=id==='sample'?2:i;
   for(let j=0;j<cuts;j++){const a=x+30+j*40;c.fillStyle='#263b40';c.beginPath();c.moveTo(a,158);c.lineTo(a+9,131);c.lineTo(a+22,158);c.fill();}label(c,String(i+1),x+55,187);}
 }else if(id==='cabinet'||id==='doors'){
  if(id==='doors'&&opt.evidence){const w=opt.zoom?198:149,h=opt.zoom?147:115;
   if(opt.focus===0||opt.focus===1){doorPrint(c,48,8,384,200,opt.focus===0,opt.focus===1,opt.focus===0?'chip':'hinge');}
   else{doorPrint(c,122-w/2,28,w,h,true,false,'chip');doorPrint(c,358-w/2,28,w,h,false,true,'hinge');}}
  else{for(let i=0;i<3;i++){const x=20+i*154;const chip=id==='doors'?i!==2:i===1;doorPrint(c,x,36,132,125,chip,i!==0,id==='cabinet'?'chip':'both');
    if((id==='cabinet'?s.stamp:s.door)===i)stroke(c,[[x,171],[x+132,171]],gold,5);label(c,String(i+1),x+66,198);}
   if(id==='cabinet'&&s.paper){const x=33+s.stamp*154;stroke(c,[[x,24],[x+23,31],[x+46,21]],clay,8);}}
 }else if(id==='stitch'){if(s.step===9){
  const edge=[[.70,.30],[.30,.58],[.58,.36]];
  s.order.forEach((p,i)=>{const x=8+i*155;rect(c,x,27,150,143,[clay,blue,teal][p]);stroke(c,[[x,49+edge[p][0]*126],[x+72,60+edge[p][0]*110],[x+150,49+edge[p][1]*126]],ivory,9);
   if(p===0)oval(c,x+32,60,10,10,gold);if(p===2)stroke(c,[[x+72,83],[x+72,48],[x+111,48],[x+111,83]],gold,4);label(c,word(pieces[p]),x+75,197);
   if(i>0&&edge[s.order[i-1]][1]!==edge[p][0])label(c,'×',x,137,25,27);});}
  else {stroke(c,[[24,176],[150,130],[245,126],[360,90],[456,55]],ivory,9);for(const [i,x] of [135,250,360].entries()){stroke(c,[[x-39,58],[x,127],[x+35,64]],gold,3);if(s.fold===i)footprints(c,x,108,foldSequence[i]==='foldL'?-1:1);}
   const t=s.fold+(s.walk>0?1-s.walk:0);person(c,104+t*98,146-t*18,1.08,true);}}
 else mural(c,s);
 c.restore();
}
export function batikPicture(title:string){
 const framed=title===line('framed')||title===word('framed');if(!framed&&title!==line('curtain')&&title!==word('curtain'))return '';
 const cloth=framed?'<rect x="56" y="18" width="210" height="80" fill="#a6764f"/><rect x="62" y="24" width="198" height="68" fill="#345664"/><path d="M74 77q54-30 100-6t77-14" stroke="#f2dfaf" stroke-width="6" fill="none"/><text x="159" y="112" fill="#f2dfaf" text-anchor="middle" font-family="serif">NINGSIH</text>':'<path d="M75 14h174v90l-65-33-30-22-43 50-36 10z" fill="#a66545"/><path d="M85 17q12 53 29 70m28-70q10 36 19 40m37-41q5 49 37 77" fill="none" stroke="#f1db9e" stroke-width="4"/><g fill="#e4c797"><ellipse cx="157" cy="94" rx="4" ry="7"/><ellipse cx="169" cy="104" rx="4" ry="7"/></g>';
 return '<svg viewBox="0 0 320 120" role="img" aria-label="'+word(framed?'framed':'curtain')+'"><rect width="320" height="120" fill="#273c41"/>'+cloth+'</svg>';
}
