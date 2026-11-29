import {point,sites,height,type BatikDoor,type Site} from './batik-layout';
import {line,isBatikCopy,type Copy} from './batik-script';

export const practicePath=[3,4,1,2],thresholdPath=[6,7,4,5,2],foldSequence=['foldR','foldL','foldR'] as const;
export const pieces=['yard','alley','sill'] as const;
type Bath='raw'|'dyed'|'walking'|'gap'|'passed';
export type Act=Copy|'use'|`wax${number}`;
export function newBatik(){return {
 step:0,label:0,entered:false,unfolded:false,wax:[] as number[],bath:'raw' as Bath,foot:0,footTime:0,
 original:false,rail:0,sawHands:false,separated:false,route:'' as ''|'upper'|'lower',stamp:0,carried:false,paper:false,returned:false,
 spread:false,drain:0,hinge:0,door:-1,shortcut:false,order:[2,0,1],fold:0,walk:0,hung:false,exitTime:0,
 ending:'' as ''|'framed'|'curtain',last:'' as Copy|''
};}
export type BatikState=ReturnType<typeof newBatik>;
export function readBatik(raw:unknown){
 const s=newBatik();if(!raw||typeof raw!=='object')return s;
 const o=raw as Record<string,unknown>;
 for(const [k,v] of Object.entries(s)){const a=o[k];if(typeof v==='boolean'&&typeof a==='boolean'||typeof v==='number'&&typeof a==='number'&&Number.isFinite(a))Object.assign(s,{[k]:a});}
 const int=(i:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,Math.floor(i)));
 s.step=int(s.step,0,12);s.label=int(s.label,0,2);s.foot=int(s.foot,0,5);s.footTime=Math.max(0,Math.min(.65,s.footTime));
 s.wax=Array.isArray(o.wax)?[...new Set(o.wax.filter((n):n is number=>Number.isInteger(n)&&n>=0&&n<9))]:[];
 if(Array.isArray(o.order)&&o.order.length===3&&new Set(o.order).size===3&&o.order.every(n=>[0,1,2].includes(n)))s.order=[...o.order];
 if(['raw','dyed','walking','gap','passed'].includes(String(o.bath)))s.bath=o.bath as Bath;
 s.rail=Math.abs(s.rail)%10;s.drain=int(s.drain,0,2);s.hinge=int(s.hinge,0,2);s.stamp=int(s.stamp,0,2);s.door=int(s.door,-1,2);s.fold=int(s.fold,0,3);
 s.walk=Math.max(0,Math.min(1,s.walk));s.exitTime=Math.max(0,Math.min(3,s.exitTime));
 if(o.ending==='framed'||o.ending==='curtain')s.ending=o.ending;if(o.route==='lower'||o.route==='upper')s.route=o.route;
 if(isBatikCopy(o.last))s.last=o.last;
 return s;
}
export const goalPath=(s:BatikState)=>s.step>=8?thresholdPath:practicePath;
export const wetContact=(s:BatikState)=>!s.separated&&s.rail%5>=1.55&&s.rail%5<=3.65;
export function palmX(s:BatikState){
 const distance=Math.max(0,Math.min(1,(s.rail%5-1.55)/2.1));
 return 9.35+4.48*(s.rail<5?distance:1-distance);
}
export const ending=(s:BatikState)=>s.ending?line(s.ending==='framed'?'endingF':'endingC'):'';
export const gate=(s:BatikState,id:BatikDoor)=>id==='pola79'?s.unfolded:id==='selot79'?s.shortcut:s.step>=({bak79:2,rel79:3,cap79:5,talang79:6,jahit79:7,galeri79:7}[id]);
export function objective(s:BatikState,room=''){
 const goals:Site[]=['frame',!s.entered||room==='hrd'?'entry':s.unfolded?'desk':'sample',s.bath==='gap'?'repair':'vat','rack','landing','cabinet',
 !s.spread?'line':s.drain!==2?'gutterA':s.hinge!==1?'gutterB':'line',s.door===1?'latch':'doors',s.bath==='gap'||s.bath==='raw'&&!s.wax.length?'repair':'vat','stitch',s.fold===3?'hang':'stitch','finish'];
 if(s.step===12)return {...point('back'),title:line(s.ending==='framed'?'framed':'curtain'),detail:ending(s)};
 return {...point(goals[s.step]),title:line(('m'+(s.step+1)) as Copy),detail:line(('h'+(s.step+1)) as Copy)};
}
export function available(s:BatikState,id:Site){
 switch(id){
 case 'frame':return s.step===0||s.step===12&&s.ending==='framed';case 'entry':return s.step>0;case 'back':return true;case 'sample':return s.entered&&!s.unfolded;
 case 'desk':case 'repair':return (s.step===1||s.step===2||s.step===8)&&(s.bath==='raw'||s.bath==='gap');
 case 'vat':return s.step===2||s.step===8;case 'rack':return s.step===3;case 'lever':return s.step===4;case 'landing':return s.step===4;
 case 'cabinet':return s.step===5;case 'line':case 'gutterA':case 'gutterB':return s.step===6;
 case 'doors':return s.step===7&&s.door!==1;case 'latch':return s.step===7&&s.door===1;
 case 'stitch':return s.step===9||s.step===10&&s.fold<3;case 'hang':return s.step===10&&s.fold===3&&!s.hung;case 'finish':return s.step===11;
 }}
export function choices(s:BatikState,id:Site):Copy[]{
 switch(id){
 case 'frame':return s.step===12?[]:s.label===0?['read']:s.label===1?['front']:['first','last'];
 case 'desk':case 'repair':return s.bath==='gap'?['compare','undo','mend','ready']:['compare','undo','ready'];
 case 'vat':return s.bath==='raw'?['dip']:s.bath==='dyed'?['strip']:s.bath==='walking'?[]:['window'];
 case 'rack':return ['one','two','three'];case 'cabinet':return ['one','two','three',s.paper?'rub':'paper',...(!s.carried&&!s.paper?['take' as const]:[])];
 case 'doors':return ['evidence','one','two','three'];
 case 'stitch':return s.step===9?['swapA','swapB','sew']:['foldL','foldR'];
 case 'finish':return ['frameEnd','curtainEnd'];default:return [];
 }}
export type Result={msg?:Copy,clue?:Copy,changed?:boolean,close?:boolean,travel?:'lobby'|'hrd'|'dry'};
const say=(msg:Copy,changed=false):Result=>({msg,changed});
const next=(s:BatikState,msg:Copy,clue:Copy=msg):Result=>{s.step++;return {msg,clue,changed:true,close:true};};
const selection=(k:Act)=>k==='one'?0:k==='two'?1:k==='three'?2:-1;
export function act(s:BatikState,id:Site,k:Act):Result{
 if(!available(s,id))return {};
 switch(id){
 case 'frame':
  if(s.step===12)return say(s.ending==='framed'?'endingF':'endingC');
  if(k==='read'){s.label=1;return say('label',true);}if(k==='front'&&s.label===1){s.label=2;return say('moved',true);}
  return s.label===2&&k==='last'?next(s,'found'):say('moved');
 case 'entry':s.entered=true;return {travel:'lobby',msg:'welcome',changed:true};
 case 'back':return {travel:'hrd',msg:s.ending?(s.ending==='framed'?'endingF':'endingC'):undefined};case 'sample':s.unfolded=true;return {msg:'unfolded',clue:'unfolded',changed:true};
 case 'desk':case 'repair':{
  if(k.startsWith('wax')){const n=Number(k.slice(3));if(!Number.isInteger(n)||n<0||n>8||s.wax.includes(n))return {};if(s.wax.length>=goalPath(s).length)return say('full');s.wax.push(n);return {changed:true};}
  if(k==='mend'){s.wax=s.wax.filter(n=>goalPath(s).includes(n));return {changed:true};}
  if(k==='undo'){s.wax.pop();return {changed:true};}if(k==='compare')return say('guide');
  if(k==='ready'){if(!s.wax.length)return say('empty');s.bath='raw';s.foot=0;return s.step===1?next(s,'prepared'):{...say('prepared',true),close:true};}return {};}
 case 'vat':
  if(k==='dip'&&s.bath==='raw'){if(!s.wax.length)return say('empty');s.bath='dyed';return say('dipped',true);}
  if(k==='strip'&&s.bath==='dyed'){s.bath='walking';s.foot=0;s.footTime=0;return say('walking',true);}
  if(k==='window'&&s.bath==='passed')return next(s,s.step===2?'bench':'patched');
  if(k==='window'&&s.bath==='gap')return {...say('gap'),close:true};return {};
 case 'rack':if(k==='three'){s.original=true;return next(s,'hemRight');}return say('hemWrong');
 case 'lever':if(!s.sawHands)return say('h5');s.separated=true;return say('apart',true);
 case 'landing':return s.sawHands&&s.route?next(s,'crossed'):say('h5');
 case 'cabinet':{
  const n=selection(k);if(n>=0){s.stamp=n;s.paper=s.carried=false;return {changed:true};}
  if(k==='take'){s.carried=true;return {...say('borrow',true),close:true};}
  if(k==='paper'){s.paper=true;s.carried=false;return say('held',true);}
  if(k==='rub'&&s.paper){if(s.stamp===1)return next(s,'rubbing');return say('otherStamp');}return {};}
 case 'gutterA':case 'gutterB':{const field=id==='gutterA'?'drain':'hinge';s[field]=(s[field]+1)%3;return say('spout',true);}
 case 'line':if(!s.spread){s.spread=true;return {changed:true,msg:'spread'};}return s.drain===2&&s.hinge===1?next(s,'print'):say('rainWait');
 case 'doors':{const n=selection(k);if(n<0)return {};s.door=n;return n===1?{...say('holes',true),clue:'holes',close:true}:say('wrongDoor',true);}
 case 'latch':s.shortcut=true;s.wax=[];s.bath='raw';s.foot=0;return next(s,'unlatched');
 case 'stitch':
  if(s.step===9){if(k==='swapA'||k==='swapB'){const i=k==='swapA'?0:1;[s.order[i],s.order[i+1]]=[s.order[i+1],s.order[i]];return {changed:true};}
   return k==='sew'&&s.order.every((p,i)=>p===i)?{...next(s,'joined'),close:false}:say('broken');}
  if(s.walk>0)return say('waiting');if(k===foldSequence[s.fold]){s.walk=1;return say('waiting',true);}return say('knock');
 case 'hang':s.hung=true;s.exitTime=0;return say('waiting',true);
 case 'finish':if(k==='frameEnd'||k==='curtainEnd'){s.ending=k==='frameEnd'?'framed':'curtain';return next(s,s.ending==='framed'?'endingF':'endingC',s.ending);}return {};
 }}
export function tick(s:BatikState,p:{x:number;z:number;yaw:number},room:string,dt:number):Result|undefined{
 if(dt<=0)return;
 if(room==='baths79'&&s.bath==='walking'){
  s.footTime+=dt;if(s.footTime>=.57){s.footTime=0;const path=goalPath(s);
   if(!s.wax.includes(path[s.foot])){s.bath='gap';return say('gap',true);}
   if(++s.foot===path.length){s.bath='passed';return {changed:true};}return {changed:true};}
 }
 if(room==='rails79'&&s.step===4){
  if(!s.separated)s.rail=(s.rail+dt)%10;
  if(!s.sawHands&&wetContact(s)){s.sawHands=true;return say('touch',true);}
  const raised=height(room,p)>1;
  if(!raised&&wetContact(s)&&Math.abs(p.x-palmX(s))<.83&&Math.abs(p.z+104.92)<1.4){s.rail=0;s.route='';return {msg:'caught',changed:true,travel:'dry'};}
  if(!s.route&&p.x>=11.4&&p.x<=13.8){if(raised)s.route='upper';else if(s.separated&&Math.abs(p.z+104)<1.7)s.route='lower';if(s.route)return {changed:true};}
  if(p.x>14.4&&p.z> -102.65&&s.route&&s.sawHands)return act(s,'landing','use');
 }
 if(s.carried){const t=sites.cabinet,dx=t.x-p.x,dz=t.z-p.z,d=Math.hypot(dx,dz);
  if(room!=='stamps79'||d>3.4||d>.3&&(-Math.sin(p.yaw)*dx-Math.cos(p.yaw)*dz)/d<-.12){
   s.carried=false;s.returned=true;return say('returned',true);}
 }
 if(room==='seams79'&&s.step===10&&s.walk>0){s.walk=Math.max(0,s.walk-dt/.95);if(!s.walk){s.fold++;return s.fold===3?{...say('threshold',true),close:true}:{changed:true};}}
 if(room==='gallery79'&&s.step===10&&s.hung){s.exitTime=Math.min(3,s.exitTime+dt);if(s.exitTime>=3)return next(s,'stepped');}
}
