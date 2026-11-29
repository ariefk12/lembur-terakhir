import {displayText} from './language';
import {line,type Copy} from './fair-script';
import type {FairState} from './fair-case';
import type {Site} from './fair-layout';
export const word=(k:Copy)=>displayText(line(k));
type Brush=CanvasRenderingContext2D;
const ink='#28323e',cream='#f4db9b',teal='#4e8d87',rust='#bd6652',plum='#665365';
function poly(c:Brush,color:string,pts:number[][]){c.fillStyle=color;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();}
function disc(c:Brush,color:string,x:number,y:number,r:number){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,7);c.fill();}
function star(c:Brush,x:number,y:number,r:number){poly(c,cream,Array.from({length:10},(_,i)=>[x+Math.sin(i*Math.PI/5)*(i%2?r*.45:r),y-Math.cos(i*Math.PI/5)*(i%2?r*.45:r)]));}
function horse(c:Brush,x:number,y:number,size:number,fear=false){
 c.save();c.translate(x,y);c.scale(size,size);
 poly(c,ink,[[-41,-11],[-49,3],[-60,17],[-55,-10],[-45,-21]]);poly(c,'#c18a59',[[-44,-18],[-11,-22],[8,-18],[22,-45],[43,-47],[51,-33],[64,-23],[59,-15],[42,-17],[28,-2],[21,10],[-32,9]]);
 poly(c,plum,[[5,-23],[16,-49],[40,-54],[35,-44],[23,-39],[15,-17]]);poly(c,cream,[[31,-45],[fear?18:35,-62],[40,-47]]);disc(c,ink,43,-35,2.6);
 poly(c,teal,[[-31,-21],[-4,-21],[1,-9],[-27,-8]]);star(c,-14,-14,6);
 for(const k of [-31,16]){poly(c,'#a87850',[[k,4],[k+10,4],[k+7,24],[k,24]]);disc(c,ink,k+3,24,7);disc(c,cream,k+3,24,2);}
 c.restore();}
export function panorama(c:Brush,id:Site|'journal',s:FairState,t:number,calm:boolean){
 const w=440,h=172;c.clearRect(0,0,w,h);const sky=c.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#202a3b');sky.addColorStop(1,'#a98171');c.fillStyle=sky;c.fillRect(0,0,w,h);
 disc(c,cream,382,31,11);for(let i=0;i<23;i++)disc(c,cream,12+(i*71)%420,9+(i*13)%54,i%3===0?1.6:.8);
 for(let i=0;i<7;i++){const x=i*72-14;poly(c,i%2?plum:teal,[[x-24,99],[x+15,63+i%2*12],[x+54,99]]);c.fillStyle=ink;c.fillRect(x-16,99,63,24);}
 c.fillStyle='#776655';c.fillRect(0,122,w,50);
 if(id==='ride'||id==='plate'){
  const p=s.platform;
  if(!s.looking||calm){const offset=calm?0:p*25;for(let i=0;i<7;i++){const x=(i*69+offset)%465-13;c.fillStyle=cream;c.fillRect(x,35,3,90);if((i+p)%6!==3)horse(c,x,103,.40);else{c.fillStyle=rust;c.fillRect(x-9,84,19,5);}}
   for(let i=0;i<12;i++)poly(c,i%2?rust:cream,[[i*38-10,6],[(i+1)*38-10,6],[(i+1)*38,35],[i*38,35]]);}
  if(s.looking||id==='plate'){const lift=p===3?(calm?8:4+4*Math.cos(t*4)):0;poly(c,'#392f32',[[110,124],[299,124],[345,165],[62,165]]);
   poly(c,'#bd9869',[[108,123-lift],[301,123-lift],[336,151-lift],[76,151-lift]]);if(p===3){for(let i=0;i<4;i++)disc(c,cream,166+i*29,135-lift,4);disc(c,ink,275,155,8);}}
  c.fillStyle=ink;c.fillRect(9,44,66,22);c.fillStyle=cream;c.font='bold 15px monospace';c.fillText((p+1)+' / 6',17,60);return;
 }
 if(id==='booth'||id==='rack'||id==='cart'){
  c.fillStyle=teal;c.fillRect(51,30,338,91);c.fillStyle=ink;c.fillRect(66,42,308,67);
  for(let i=0;i<(id==='rack'?6:2+(s.tears===3?1:0));i++){const x=86+i*43;poly(c,cream,[[x,38],[x+28,38],[x+28,77],[x+20,73],[x+11,78],[x,73]]);c.fillStyle=rust;c.fillRect(x+6,48,17,3);}
  if(id!=='rack'){const dx=s.plate==='cart'?40:0;poly(c,'#b48878',[[285,40],[304,40],[282+dx,86],[236+dx,105],[222+dx,118],[215+dx,115],[228+dx,96],[246+dx,80]]);for(let i=0;i<4;i++)poly(c,'#b48878',[[243+dx,87+i*4],[221+dx,92+i*5],[205+dx,103+i*5],[216+dx,99+i*5]]);}
 }else if(id==='roll'){for(let i=0;i<8;i++){c.fillStyle=i%2?cream:'#b18e66';c.fillRect(85+i*33,46+(i%4)*8,17,69-(i%4)*8);
  const x=93+i*33,y=41+(i%4)*8;c.save();c.translate(x,y);c.rotate(s.adjust>=2?0:calm?i:t*2+i);for(let j=0;j<4;j++){poly(c,teal,[[0,0],[3,-12],[8,-5]]);c.rotate(Math.PI/2);}c.restore();}
  c.fillStyle=cream;c.fillRect(77,118,280,18);for(let i=0;i<20;i++){c.fillStyle=ink;c.fillRect(80+i*13,121+i%3*4,5,4);}disc(c,rust,s.adjust<2?91:338,128,15);}
 else if(id==='silk'){for(let i=0;i<2;i++){c.fillStyle=i?cream:'#dac7ad';const x=88+116*i+(s.adjust&(1<<i)?(i?42:-42):0);c.fillRect(x,39,120,96);c.fillStyle=plum;c.fillRect(x-4,33,5,117);}
  c.strokeStyle=ink;c.lineWidth=6;c.beginPath();c.moveTo(211,126);c.lineTo(211,80);c.arc(222,80,11,Math.PI,0);c.stroke();if(s.adjust!==3)poly(c,ink,[[169,128],[190,85],[205,86],[219,129]]);else poly(c,rust,[[184,126],[211,91],[238,126]]);}
 else if(id==='rails'||id==='bell'){for(let i=0;i<9;i++){const x=48+i*41;c.fillStyle=i%2?'#a58a66':'#bf9e71';c.fillRect(x,84,32,69);}for(let i=0;i<2;i++)if(s.rails&(1<<i)){c.fillStyle=cream;c.fillRect(44,96+30*i,352,9);}horse(c,72,101,.54,!s.bell);if(s.bell){disc(c,cream,367,70,10);}}
 else if(id==='mural'||id==='photo'||id==='palm'||id==='rest'||id==='decision'){
  for(let i=0;i<3;i++){c.fillStyle=['#927577','#79928a','#ae8868'][i];c.fillRect(43+i*119,31+(id==='mural'&&s.panels<3&&i===2?17:0),113,112);}
  horse(c,190,111,.77);disc(c,'#c69c83',288,70,16);poly(c,plum,[[270,65],[273,48],[294,47],[306,66]]);poly(c,teal,[[275,87],[297,84],[313,134],[265,134]]);poly(c,'#c69c83',[[275,91],[276,101],[248,106],[232,91],[238,87],[252,97]]);
  if(s.panels>=3||s.turned)star(c,181,94,11);
 }else if(id==='bench'){poly(c,'#b68a59',[[102,122],[270,64],[279,122]]);if(s.wedge)poly(c,cream,[[231,64],[252,64],[248,123],[235,123]]);}
 else{horse(c,214,109,1.14,s.gap&&!s.bell);if(s.choice==='parade'||id==='parade')star(c,286,68,18);}
}
