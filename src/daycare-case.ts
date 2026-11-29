import {sites,stationPoint,type Site,type DayDoor} from './daycare-layout';
import {line,type Copy} from './daycare-script';

const nodes={
 mat:[-45,-35.6],frame:[-42,-35.6],napDoor:[-40,-39],playDoor:[-40,-31],
 napFar:[-33.3,-39],playFar:[-33.3,-31],napEntry:[-30.6,-39],playEntry:[-30.6,-31],
 curtain:[-30.6,-38.3],hole:[-27.7,-38.3],cord:[-25.9,-38.3],boothDoor:[-24,-39],
 booth:[-20,-37.1],canopy:[-20,-34],star1:[-22.1,-32.6],star2:[-20.6,-30],star3:[-18.1,-28.85],
 porchDoor:[-16,-31],umbrella:[-11.5,-32.6],
} as const;
export type Node=keyof typeof nodes;
export const anchor=(key:Node)=>nodes[key];
type Route='nap'|'play';
type Position={x:number;z:number};
export function newDaycare(){
 return {step:0,bell:false,peek:false,sheets:0,flips:0,waited:false,route:'' as Route|'',art:0,runner:false,wound:false,duckFar:false,
  noise:'' as ''|'window'|'exit'|'boards',lastName:'',curtain:false,gate:false,pulse:0,read:false,stars:0,leading:false,shortcut:false,
  trays:0,mine:0,hers:0,correct:false,threshold:0,book:false,escorted:false,drawing:false,coda:false,
  x:nodes.mat[0] as number,z:nodes.mat[1] as number,node:'mat' as Node,queue:[] as Node[],safe:'mat' as Node,
  tatikX:-20.7,tatikZ:-40.2,escortNode:0,ack:0,unseen:0,trailAge:0,noiseAge:0,napStart:false,playStart:false};
}
export type Daycare=ReturnType<typeof newDaycare>;
export function readDaycare(input:unknown):Daycare{
 const fresh=newDaycare();if(!input||typeof input!=='object')return fresh;
 const data=input as Partial<Daycare>;
 for(const key of Object.keys(fresh) as (keyof Daycare)[]){
  const value=data[key],base=fresh[key];
  if(typeof base==='boolean'&&typeof value==='boolean'||typeof base==='number'&&typeof value==='number'&&Number.isFinite(value))
    Object.assign(fresh,{[key]:value});
 }
 fresh.step=Math.min(12,Math.max(0,Math.floor(fresh.step)));fresh.route=data.route==='nap'||data.route==='play'?data.route:'';
 if(data.noise==='window'||data.noise==='exit'||data.noise==='boards')fresh.noise=data.noise;
 fresh.lastName=data.lastName==='Nisa'||data.lastName==='Tatik'?data.lastName:'';
 const valid=(n:unknown):n is Node=>typeof n==='string'&&Object.prototype.hasOwnProperty.call(nodes,n);
 if(valid(data.node))fresh.node=data.node;if(valid(data.safe))fresh.safe=data.safe;
 if(Array.isArray(data.queue))fresh.queue=data.queue.filter(valid).slice(0,15);
 return fresh;
}
export function gate(s:Daycare,d:DayDoor){
 switch(d){case 'lock75':return s.step>=2;case 'sleep75':case 'toys75':return s.step>=4;
 case 'pillowN75':return !!(s.art&1);case 'pillowS75':return !!(s.art&2);case 'care75':return s.step>=6;
 case 'canopy75':return s.step>=8;case 'porch75':return s.shortcut;}
}
export function objective(s:Daycare){
 const ids:Site[]=[!s.bell?'bell':!s.peek?'hatch':'enter','papers','soles',s.waited?'frame':'mat',s.wound||s.duckFar?'playEnd':s.runner?'napEnd':'rug',
 s.gate?'pass':'curtain','switches','carbon',s.stars===3?'shortcut':'dark','trays',s.correct?'sill':'latch',s.escorted?'back':s.book?'umbrella':'book'];
 const i=Math.min(11,s.step);
 const target=stationPoint(ids[i]);
 if(s.step===8&&s.leading&&s.stars<3){const at=nodes[('star'+Math.min(3,s.stars+1)) as Node];target.x=at[0];target.z=at[1];target.label=line('trail');}
 return {...target,title:line(('m'+(i+1)) as Copy),detail:line(('h'+(i+1)) as Copy)};
}
export function ending(s:Daycare){return s.step===12?line('clock'):'';}
export type Interaction=Site|'gesture';
export function choices(s:Daycare,id:Interaction):Copy[]{
 switch(id){
 case 'gesture':return ['wait','come','lead'];
 case 'papers':return ['childSheet','staffSheet'];
 case 'soles':return ['flipL','flipR','heel','toe'];
 case 'rug':return ['straight','sideways'];
 case 'duck':return ['wind','near','far'];
 case 'switches':return ['repeat','press','release'];
 case 'carbon':return ['read','markChild','markStaff'];
 case 'trays':return ['callNisa','callTatik','leftTray','rightTray','turnMine','turnHers','join'];
 case 'latch':return s.correct?[]:['leftLatch','rightLatch'];
 default:return [];
 }
}
export function available(s:Daycare,id:Site):boolean{
 switch(id){
 case 'bell':return !s.bell;case 'hatch':return s.bell&&!s.peek;case 'enter':return s.peek;case 'back':case 'papers':case 'drawer':return s.step>=1;
 case 'quick':return s.shortcut;case 'soles':return s.step>=2;case 'mat':case 'frame':return s.step===3;
 case 'rug':case 'duck':case 'napEnd':case 'playEnd':return s.step>=4;
 case 'curtain':return s.step===5;case 'pass':return s.step===5&&s.gate;case 'switches':return s.step===6;
 case 'carbon':return s.step>=7;case 'book':return s.step===11&&!s.book;case 'dark':return s.step===8;
 case 'shortcut':return s.step>=8;case 'trays':case 'latch':return s.step>=9&&s.step<=10;
 case 'sill':return s.step===10&&s.correct;case 'umbrella':return s.step>=11;
 }
}
type Travel='counter'|'canteen'|'walk';
export type Result={message?:Copy;travel?:Travel;changed?:boolean;clue?:Copy};
const say=(message:Copy,changed=false):Result=>({message,changed});
function advance(s:Daycare):Result{++s.step;return say(s.step===12?'clock':('f'+s.step) as Copy,true);}
const near=(p:Position,x:number,z:number,d:number)=>Math.hypot(p.x-x,p.z-z)<=d;
export function act(s:Daycare,id:Interaction,key:Copy|'use',p:Position):Result{
 if(id!=='gesture'&&!available(s,id))return {};
 if(id==='gesture'){
  if(s.queue.length)return say('moving');
  if(key==='wait'){s.waited=true;s.ack=2;return say('ack',true);}
  if(s.step===3&&key==='come'){
   if(!s.waited||!near(p,...nodes.frame,1.32))return say('frameHint');
   s.queue=['frame'];s.unseen=0;s.ack=2;return say('ack',true);
  }
  if(s.step===5&&key==='come'){
   if(!s.curtain)return say('blocked');
   if(s.node!=='curtain'||!near(p,sites.curtain.x,sites.curtain.z,2.0))return say('curtainHint');
   s.queue=['hole','cord'];s.ack=2;return say('ack',true);
  }
  if(s.step===8&&key==='lead'){
   if(s.node!=='canopy'&&!s.leading)return say('moving');
   s.leading=true;s.lastName='Nisa';s.trailAge=0;s.ack=2;
   if(!s.stars)s.queue=['star1'];return say(s.stars?'trail':'stars',true);
  }
  return say('hold');
 }
 switch(id){
 case 'bell':s.bell=true;return say('ding',true);
 case 'hatch':s.peek=true;return say('peek',true);
 case 'enter':return {...(s.step===0?advance(s):{}),travel:'counter'};
 case 'back':return {...(s.step===11&&s.escorted?advance(s):{}),travel:'canteen'};
 case 'quick':return {travel:'walk'};
 case 'papers':{
  const child=key==='childSheet',bit=child?1:2,clue=child?'childFact':'staffFact';s.sheets|=bit;s.lastName=child?'Nisa':'Tatik';
  return {...(s.step===1&&s.sheets===3?advance(s):say(clue,true)),clue};
 }
 case 'drawer':s.drawing=true;return {...say('drawing',true),clue:'drawing'};
 case 'soles':
  if(key==='flipL'||key==='flipR'){s.flips|=key==='flipL'?1:2;return say(key==='flipL'?'leftWear':'rightWear',true);}
  if(s.flips!==3)return say('inspect');if(key!=='heel')return say('mismatch');return s.step===2?advance(s):say('f3');
 case 'mat':case 'frame':return say('frameHint');
 case 'rug':s.runner=key==='straight';if(!s.runner){s.noise='boards';s.noiseAge=0;}
  s.napStart=s.runner;return say(s.runner?'rollOk':'wood',true);
 case 'duck':
  if(key==='wind'){s.wound=true;return say('wind',true);}
  if(!s.wound)return say('wind');s.wound=false;s.duckFar=key==='far';s.noise=s.duckFar?'window':'exit';s.noiseAge=0;
  s.playStart=s.duckFar;return say(s.duckFar?'quack':'noiseDoor',true);
 case 'napEnd':case 'playEnd':{
  const nap=id==='napEnd',bit=nap?1:2,clue=nap?'napArt':'playArt';
  if(nap?!s.runner||!s.napStart:!s.duckFar||!s.playStart)return say(nap?'wood':'noiseDoor');
  if(!near(p,sites[id].x,sites[id].z,1.12))return say(nap?'rollOk':'quack');
  s.art|=bit;if(s.step!==4)return {...say(clue,true),clue};
  s.route=nap?'nap':'play';s.queue=nap?['napDoor','napFar','napEntry','curtain']:['playDoor','playFar','playEntry','curtain'];
  return {...advance(s),clue};
 }
 case 'curtain':s.curtain=true;return say('tied',true);
 case 'pass':if(s.step===5&&s.gate&&p.x>=-27.0){s.queue=['boothDoor','booth'];return advance(s);}return {};
 case 'switches':{
  const down=s.pulse%2===0;
  if(key==='repeat'||key!==(down?'press':'release'))return say(down?'lit':'unlit');
  ++s.pulse;return s.pulse===4?advance(s):say(down?'unlit':'lit',true);
 }
 case 'carbon':
  if(key==='read'){s.read=true;return {...say('carbonFact',true),clue:'carbonFact'};}
  if(!s.read||key!=='markStaff')return say('carbonFact');
  if(s.step===7){s.queue.push('canopy');return advance(s);}return say('carbonFact');
 case 'dark':return say('trail');
 case 'shortcut':
  if(s.shortcut)return {travel:'counter'};
  if(s.stars<3||!near(p,...nodes.star3,2.2))return say('trail');
  s.shortcut=true;return advance(s);
 case 'trays':
  if(key==='callNisa'||key==='callTatik'){s.lastName=key==='callNisa'?'Nisa':'Tatik';return say(key,true);}
  if(key==='leftTray'||key==='rightTray'){const left=key==='leftTray';s.trays|=left?1:2;const clue=left?(s.lastName==='Tatik'?'echoTatik':'leftFact'):'rightFact';return {...say(clue,true),clue};}
  if(s.trays!==3)return say('inspect');
  if(key==='turnMine'||key==='turnHers'){if(key==='turnMine')s.mine=(s.mine+1)%4;else s.hers=(s.hers+1)%4;return {changed:true};}
  if(s.mine!==1||s.hers!==3)return say('mismatch');return s.step===9?advance(s):say('f10');
 case 'latch':
  if(s.step!==10)return say('inspect');
  if(key==='leftLatch'){s.correct=false;s.threshold=0;return {message:'retry',travel:'counter',changed:true};}
  if(!s.correct){s.queue=['porchDoor','umbrella'];s.correct=true;}return say('threshold',true);
 case 'sill':return say('threshold');
 case 'book':s.book=true;s.escortNode=0;return say('escort',true);
 case 'umbrella':
  if(s.drawing&&!s.coda){s.coda=true;return {...say('coda',true),clue:'coda'};}
  return say(s.escorted?'escortDone':'escort');
 }
}
function move(p:Position,x:number,z:number,distance:number){
 const dx=x-p.x,dz=z-p.z,length=Math.hypot(dx,dz);if(length<=distance){p.x=x;p.z=z;return true;}
 p.x+=dx/length*distance;p.z+=dz/length*distance;return false;
}
export function releaseCurtain(s:Daycare):Result{
 if(s.step!==5||s.gate||!s.curtain)return {};
 s.curtain=false;
 if(s.queue.some(n=>n==='hole'||n==='cord')&&s.x<-27.7)s.queue=['curtain'];
 return say('released',true);
}
export function tick(s:Daycare,p:Position,room:string,dt:number,childVisible=true):Result|undefined{
 if(dt<=0)return;
 s.ack=Math.max(0,s.ack-dt);s.trailAge=Math.min(120,s.trailAge+dt);s.noiseAge=Math.min(120,s.noiseAge+dt);
 if(s.step===3&&s.queue[0]==='frame'){
  s.unseen=childVisible?0:s.unseen+dt;if(s.unseen>1.1){s.queue=['mat'];s.waited=false;s.unseen=0;return say('lost',true);}
 }
 if(s.queue.length){
  const next=s.queue[0];if(move(s,nodes[next][0],nodes[next][1],dt*(next==='hole'||next==='cord'?.95:1.85))){
   s.node=next;s.queue.shift();
   if(next==='frame'&&s.step===3){s.safe='frame';return advance(s);}
   if(next==='curtain'||next==='canopy')s.safe=next;
   if(next==='cord'){s.gate=true;return say('openedGate',true);}
   if(next.startsWith('star')){s.stars=Number(next.slice(-1));s.safe=next;s.trailAge=0;return {changed:true};}
   return {changed:true};
  }
 }else if(s.step===8&&s.leading&&s.stars>0&&s.stars<3&&near(p,s.x,s.z,1.45)){s.queue=[('star'+(s.stars+1)) as Node];return {changed:true};}
 if(room==='nap75'&&s.step>=4&&s.napStart&&p.x>-38.55&&p.x<-33.5&&Math.abs(p.z+39)>.95){
  s.napStart=false;s.noise='boards';s.noiseAge=0;return say('wood',true);
 }
 if(s.step===5&&s.gate&&room==='tunnel75'&&p.x>=-27&&Math.abs(p.z+35.55)<1.55)return act(s,'pass','use',p);
 if(s.step===10&&s.correct&&room==='terrace75'){
  if(near(p,sites.sill.x,sites.sill.z,1.1)){s.threshold+=dt;if(s.threshold>=1.3&&s.node==='umbrella')return advance(s);}else s.threshold=0;
 }
 if(s.step===11&&s.book&&!s.escorted){
  const path:Node[]=['booth','canopy','porchDoor','umbrella'],key=path[s.escortNode];
  if(key&&near(p,s.tatikX,s.tatikZ,5.2)){
   const pos={x:s.tatikX,z:s.tatikZ},done=move(pos,nodes[key][0],nodes[key][1],dt*1.45);s.tatikX=pos.x;s.tatikZ=pos.z;
   if(done){++s.escortNode;if(s.escortNode===path.length){s.escorted=true;return say('escortDone',true);}return {changed:true};}
  }
 }
}
