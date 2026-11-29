import {displayText} from './language';
import {line,type Copy} from './kite-script';
import type {KiteState} from './kite-case';
import type {Site} from './kite-layout';
const navy='#203c50',cream='#fff0c5',leaf='#42645e',red='#be6050',gold='#f0b951';
export const word=(k:Copy)=>displayText(line(k));
export function birdPose(dip:number,time:number){
 const t=Math.max(0,Math.min(1,time/2)),drop=Math.sin(Math.PI*t);
 return {x:102+dip*151+t*81,y:45+drop*32-4*t,tilt:Math.cos(Math.PI*t)*drop*.79,drop};
}
function stroke(c:CanvasRenderingContext2D,points:number[][],col:string,w=2,fill=false){
 c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(fill){c.closePath();c.fillStyle=col;c.fill();}else{c.strokeStyle=col;c.lineWidth=w;c.stroke();}
}
function dot(c:CanvasRenderingContext2D,x:number,y:number,r:number,col:string){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();}
function txt(c:CanvasRenderingContext2D,v:string,x:number,y:number,size=15,col=cream){c.font='600 '+size+'px system-ui';c.fillStyle=col;c.textAlign='center';c.fillText(v,x,y);}
export function drawBird(c:CanvasRenderingContext2D,x:number,y:number,angle=0,size=1,sag=0){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
 stroke(c,[[-26,-18+sag],[-7,-7],[20,-9],[28,-4],[18,0],[0,12],[-23,19+sag],[-14,2]],red,1,true);
 stroke(c,[[-26,-18+sag],[-2,2],[20,-9]],cream,2);stroke(c,[[-23,19+sag],[-2,2],[21,-5]],gold,2);
 stroke(c,[[-11,4],[-23,10+sag],[-30,5+sag],[-40,17+sag]],navy,1.6);
 for(let i=0;i<3;i++)stroke(c,[[-20-i*8,6+sag+i*2],[-17-i*8,11+sag+i*2],[-24-i*8,13+sag+i*2]],gold,1,true);
 dot(c,16,-6,1.5,navy);c.restore();
}
export function drawView(c:CanvasRenderingContext2D,fromHut:boolean,dip:number,time:number,fix:''|'slat'|'stand'='',reduced=false){
 const W=c.canvas.width,H=c.canvas.height;c.save();c.scale(W/420,H/170);
 const sky=c.createLinearGradient(0,0,0,170);sky.addColorStop(0,'#65859a');sky.addColorStop(.74,'#edc99f');sky.addColorStop(1,'#b99172');c.fillStyle=sky;c.fillRect(0,0,420,170);
 dot(c,363,42,13,'#f7dfad');stroke(c,[[0,134],[35,118],[64,126],[98,102],[130,116],[181,96],[213,115],[254,89],[289,111],[333,100],[370,113],[420,101],[420,170],[0,170]],'#73837c',1,true);
 for(const x of [65,91])stroke(c,[[x,64],[x-4,132]],navy,3);c.fillStyle=leaf;c.fillRect(61,42,34,30);c.fillRect(59,41,38,4);
 stroke(c,[[336,124],[336,29],[326,29],[349,29]],navy,2);stroke(c,[[324,37],[349,37]],navy);
 if(!fromHut){c.fillStyle='#827969';c.fillRect(104,91,96,36);}
 const pose=birdPose(dip,reduced&&time<2?Math.floor(time*3)/3:time),x=pose.x+(fix==='stand'?98:0);
 stroke(c,[[25,159],[x*.56,120],[x,pose.y]],'#5b5047',1);drawBird(c,x,pose.y,pose.tilt,.66);
 if(fromHut){c.fillStyle='#596668';c.fillRect(105,fix==='slat'?87:39,93,fix==='slat'?9:63);
  for(let i=0;i<6;i++)stroke(c,[[107+i*16,fix==='slat'?87:40],[107+i*16,fix==='slat'?95:101]],'#81908b',1);
  stroke(c,[[116,102],[116,151]],navy,3);stroke(c,[[185,102],[185,150]],navy,3);
  c.fillStyle='#655545';c.fillRect(0,0,7,170);c.fillRect(413,0,7,170);c.fillRect(0,148,420,10);}
 c.restore();
}
export function drawStation(c:CanvasRenderingContext2D,id:Site,s:KiteState,reduced:boolean){
 if(id==='porchLamp'||id==='hutLamp'){
  const w=c.canvas.width,h=c.canvas.height;c.save();c.fillStyle=navy;c.fillRect(0,0,w,h);
  c.fillStyle='#805b47';c.fillRect(94,25,223,112);c.fillStyle='#394d54';c.fillRect(101,32,209,94);
  for(let i=0;i<2;i++){const on=i===0?(s.film>.08&&(reduced||s.film<.9)):s.film>1.1;dot(c,157+i*90,65,20,on?gold:'#526760');txt(c,word(i?'lights2':'lights1'),157+i*90,111,11);}
  stroke(c,[[185,137],[186,151],[209,151],[210,137]],cream,4);c.restore();return;
 }
 if(id==='demo'||id==='chair'||id==='board'){
  const dip=id==='board'?0:Math.min(1,s.observed);drawView(c,id!=='demo',dip,s.film>=2?1:s.film,id==='board'?s.fix:'',reduced);return;
 }
 const w=c.canvas.width,h=c.canvas.height;c.save();c.scale(w/420,h/170);c.fillStyle=navy;c.fillRect(0,0,420,170);
 if(id==='fan'){
  dot(c,79,84,54,'#5a7880');for(let i=0;i<4;i++){const a=i*Math.PI/2+s.knot*.2;stroke(c,[[79,84],[79+Math.cos(a)*39,84+Math.sin(a)*39],[79+Math.cos(a+.6)*31,84+Math.sin(a+.6)*31]],cream,1,true);}
  drawBird(c,267,62,(2-s.knot)*-.28,1.75);for(let i=0;i<3;i++){dot(c,236+i*26,130,5,i===s.knot?gold:cream);if(i===s.knot)stroke(c,[[236+i*26,132],[231+i*26,148],[239+i*26,143]],red,2);}
 }else if(id==='vane'){
  for(let i=0;i<3;i++){const y=40+i*42;stroke(c,[[86,y],[86,y+31]],cream,3);const active=s.film>i*.54;
   stroke(c,[[87,y],[active?164:106,active?y-3:y+30],[active?221:116,active?y+4:y+33]],i===0?gold:i===1?'#cf8875':'#96baaf',5);txt(c,([word('high'),'·',word('low')])[i],310,y+8);}
 }else if(id==='fold'||id==='decision'){drawBird(c,160,79,s.folded?.45:0,s.folded?.8:1.5);c.fillStyle=cream;c.fillRect(259,78,48,39);stroke(c,[[309,82],[323,82],[323,100],[308,103]],gold,4);}
 else{for(const x of [158,247]){c.fillStyle='#a47750';c.fillRect(x,43,13,73);}c.fillStyle=gold;c.fillRect(170,58,78,45);
  for(let j=0;j<15;j++)stroke(c,[[171+j*5,59],[174+j*5,102]],'#cf9054',1);
  stroke(c,[[240,100],[268,120],[310,122],[350,88]],cream,2);drawBird(c,350,78,.13,.62);}
 c.restore();
}
export function kitePicture(title:string){
 const cup=title===line('cup')||title===word('cup');if(!cup&&title!==line('wood')&&title!==word('wood'))return '';
 const object=cup?'<path d="M83 51h95v31q0 21-43 21T83 82z" fill="#e1d9b7"/><path d="M179 57q34-3 20 21l-18 6" fill="none" stroke="#dbc7a1" stroke-width="6"/><ellipse cx="131" cy="51" rx="49" ry="8" fill="#639295"/><circle cx="131" cy="45" r="5" fill="#ede0b5"/>':'<path fill="#b08460" d="M76 25h14v64H76zm95 0h14v64h-14z"/><path fill="#ebbd70" d="M90 38h81v39H90z"/><path d="m109 46 7 11 7-11m9 0 7 11 7-11" stroke="#79543d" stroke-width="4" fill="none"/>';
 return '<svg role="img" aria-label="'+word(cup?'cup':'wood')+'" viewBox="0 0 270 120"><rect width="270" height="120" fill="#294854"/>'+object+'</svg>';
}
