import {line,type Copy} from './rally-script';
import {point,sites,type Site,type RallyDoor} from './rally-layout';

export type Side='left'|'right';
type Pos={x:number;z:number;yaw?:number};
export type RallyState=ReturnType<typeof newRally>;
export function newRally(){
 return {step:0,aligned:false,photo:false,tests:0,lastTest:'' as ''|'A'|'B',testAge:0,
  practice:0,finalHits:0,misses:0,playing:false,practiceRun:true,flight:0,returning:false,auto:false,aim:'left' as Side,lastAim:'left' as Side,
  route:'' as ''|'upper'|'lower',seats:0,mat:false,seen:0,watch:0,witness:'' as ''|'upper'|'lower',cards:['door','lights','rackets'] as Copy[],
  preview:0,home:18,away:19,scoreSet:false,shortcut:false,judgeTime:0,chalkHit:0,chalkZ:64,safeEast:false,
  holding:false,doorTime:0,ajengHolds:false,latched:false,passTime:0,corrected:false,gift:'' as ''|'pair'|'keys',mounted:false,knockTime:0};
}
export function readRally(raw:unknown):RallyState{
 const base=newRally();if(!raw||typeof raw!=='object')return base;const d=raw as Record<string,unknown>;
 for(const [k,v] of Object.entries(base)){
  const a=d[k];if(typeof v==='boolean'&&typeof a==='boolean'||typeof v==='number'&&typeof a==='number'&&Number.isFinite(a)&&a>=0)Object.assign(base,{[k]:a});
 }
 for(const [k,values] of Object.entries({aim:['left','right'],lastAim:['left','right'],route:['upper','lower'],witness:['upper','lower'],gift:['pair','keys'],lastTest:['A','B']}))
  if(values.some(v=>v===d[k]))Object.assign(base,{[k]:d[k]});
 if(Array.isArray(d.cards)&&d.cards.length===3&&['door','lights','rackets'].every(k=>(d.cards as unknown[]).includes(k)))base.cards=[...d.cards] as Copy[];
 base.step=Math.min(12,Math.floor(base.step));return base;
}
export function gate(s:RallyState,id:RallyDoor){
 switch(id){case 'hallGear76':return s.step>=2;case 'gearWarm76':return s.step>=3;
 case 'warmStands76':case 'warmUnder76':return s.step>=4;case 'standsScore76':return !!(s.seen&1);
 case 'underScore76':return !!(s.seen&2);case 'scoreFinal76':return s.step>=8;case 'finalYard76':return s.step>=10;}
}
export function objective(s:RallyState,room=''){
 const goals:Site[]=['window',room==='parking'?'entry':s.aligned?'photo':'tile','rack','serve',room==='under76'?'mat':'seatA',
  (room==='under76'||room!=='stands76'&&s.route==='lower')?'prints':s.seats<2?'seatB':'perch','rail',s.scoreSet?'hook':'score','match','bench',s.ajengHolds?'second':'first',
  s.mounted?'back':s.gift?'cabinet':'report'];
 const i=Math.min(s.step,11);
 return {...point(goals[i]),title:line(('m'+(i+1)) as Copy),detail:line(('h'+(i+1)) as Copy)};
}
export const ending=(s:RallyState)=>s.step===12?line(s.gift==='keys'?'f12b':'f12a'):'';
export function available(s:RallyState,id:Site){
 switch(id){
 case 'window':return s.step===0;case 'entry':case 'back':return s.step>0;
 case 'tile':return s.step===1&&!s.aligned;case 'photo':return s.aligned;case 'rack':return s.step>=2;
 case 'serve':return s.step>=3&&!s.playing;case 'match':return s.step===8&&!s.playing;
 case 'seatA':case 'mat':return s.step>=4;case 'seatB':return s.seats>0;
 case 'perch':return s.seats===2;case 'prints':return s.mat;case 'rail':return s.step>=6;case 'score':return s.step>=7;
 case 'hook':return s.scoreSet;case 'quick':return s.shortcut;case 'bench':return s.step===9;
 case 'first':case 'second':return s.step===10;case 'report':return s.step>=11;case 'cabinet':return !!s.gift;
 }
}
export function choices(s:RallyState,id:Site):Copy[]{
 switch(id){case 'rack':return ['tryA','tryB','takeA','takeB'];case 'perch':return ['view','sideDoor','scoreRoom'];
 case 'prints':return ['replay'];case 'rail':return ['swap12','swap23','replay','check'];case 'score':return ['usePhoto','home','away','setScore'];
 case 'report':return s.corrected?['pair','keys']:['correctReport'];default:return [];}
}
export type Result={msg?:Copy;clue?:Copy;travel?:'hall'|'parking'|'warm'|'booth'|'safe';changed?:boolean};
const say=(msg:Copy,changed=false):Result=>({msg,changed});
function advance(s:RallyState):Result{s.step++;return say(s.step===12?(s.gift==='keys'?'f12b':'f12a'):('f'+s.step) as Copy,true);}
const near=(p:Pos,x:number,z:number,d:number)=>Math.hypot(p.x-x,p.z-z)<=d;
function evidence(s:RallyState,upper:boolean):Result{
 const bit=upper?1:2,clue=upper?'aboveFact':'belowFact';s.seen|=bit;
 return {...(s.step===5?advance(s):say(clue,true)),clue};
}
export function act(s:RallyState,id:Site,key:Copy|'use',p:Pos):Result{
 if(!available(s,id))return {};
 switch(id){
 case 'window':return advance(s);
 case 'entry':return {travel:'hall'};
 case 'back':return {...(s.step===11&&s.mounted?advance(s):{}),travel:'parking'};
 case 'tile':if(!near(p,sites.tile.x,sites.tile.z,.90)||Math.cos(p.yaw??0)<.89)return say('alignHint');
  s.aligned=true;return say('aligned',true);
 case 'photo':s.photo=true;return {...(s.step===1?advance(s):say('f2')),clue:'f2'};
 case 'rack':
  if(key==='tryA'||key==='tryB'){const intact=key==='tryB';s.tests|=intact?2:1;s.lastTest=intact?'B':'A';s.testAge=0;return say(intact?'swing':'spin',true);}
  if(s.tests!==3)return say('tryBoth');if(key!=='takeB')return say('spin');return s.step===2?advance(s):say('swing');
 case 'serve':case 'match':s.playing=true;s.practiceRun=id==='serve';s.returning=false;s.flight=0;if(id==='serve'&&s.practice>=2)s.practice=0;return say('shadow',true);
 case 'seatA':s.seats=Math.max(1,s.seats);if(s.step===4){s.route='upper';return advance(s);}return say('seats',true);
 case 'seatB':s.seats=2;return say('seatsDone',true);
 case 'mat':s.mat=true;if(s.step===4){s.route='lower';return advance(s);}return say('cut',true);
 case 'perch':
  if(key==='view'){s.witness='upper';s.watch=0;return say('view',true);}
  if(s.witness!=='upper'||s.watch<2.5)return say('view');if(key!=='sideDoor')return say('wrongView');
  return evidence(s,true);
 case 'prints':s.witness='lower';s.watch=0;return say('replay',true);
 case 'rail':{
  if(key==='check'){if(s.cards.join('/')!=='lights/rackets/door')return say('broken');return s.step===6?advance(s):say('f7');}
  if(key==='swap12'||key==='swap23'){
   const i=key==='swap12'?0:1;[s.cards[i],s.cards[i+1]]=[s.cards[i+1],s.cards[i]];
  }
  s.preview=0;return {changed:true};
 }
 case 'score':
  if(key==='usePhoto')return say('f2');
  if(s.scoreSet)return say('bolt');
  if(key==='home'||key==='away'){s[key]=18+(s[key]-17)%4;return {changed:true};}
  if(s.home!==20||s.away!==20)return say('askPhoto');s.scoreSet=true;return say('bolt',true);
 case 'hook':if(s.shortcut)return {travel:'warm'};s.shortcut=true;return s.step===7?advance(s):{changed:true};
 case 'quick':return {travel:'booth'};
 case 'bench':s.playing=false;s.knockTime=0;return advance(s);
 case 'first':if(s.ajengHolds)return say('takeover');s.holding=true;return say('holding',true);
 case 'second':if(!s.ajengHolds)return say('holding');s.latched=true;return say('passing',true);
 case 'report':
  if(!s.corrected){s.corrected=true;return say('correctReport',true);}
  if(s.mounted)return say('mounted');if(key==='keys'||key==='pair')s.gift=key;return say('display',true);
 case 'cabinet':s.mounted=true;return say(s.gift==='keys'?'f12b':'f12a',true);
 }
}
export function court(s:RallyState,room:string){
 const final=room==='final76',i=final?s.finalHits:s.practice,center=final?18:-10;
 const high=i%2===0;
 return {final,center,x:center+(high?-1.25:1.25),z:63.25,high,duration:high?3.8:3.2};
}
export function swing(s:RallyState,p:Pos,room:string):Result{
 if(room==='final76'&&s.step===9){s.knockTime=1.3;return say('knock');}
 if(!s.playing||s.returning||room!=='warm76'&&room!=='final76')return {};
 const c=court(s,room);
 if(!near(p,c.x,c.z,1.08)||s.flight<c.duration*.58)return say(s.flight<c.duration*.58?'wait':'shadow');
 if(c.final&&s.aim===s.lastAim){s.flight=0;s.misses++;return say('covered',true);}
 s.lastAim=s.aim;s.returning=true;s.flight=0;return {changed:true};
}
const sequence:Copy[]=['lights','rackets','door'];
export function replayFrame(s:RallyState,booth:boolean){
 const t=booth?s.preview:s.watch,order=booth?s.cards:sequence,slot=Math.min(2,Math.floor(t/1.2));
 const mismatch=booth?order.findIndex((v,i)=>v!==sequence[i]):-1;
 const broken=mismatch>=0&&slot>=mismatch,index=broken?mismatch:slot;
 return {index,broken,card:order[index],motion:Math.max(0,Math.min(1,(t-index*1.2)/1.2))};
}
export function judgeZ(s:RallyState){
 const z=64+2.35*Math.sin(s.judgeTime*1.30);return s.mat?Math.min(z,62.98):z;
}
export function tick(s:RallyState,p:Pos,room:string,dt:number):Result|undefined{
 if(dt<=0)return;
 s.testAge=Math.min(30,s.testAge+dt);s.preview=Math.min(20,s.preview+dt);s.knockTime=Math.max(0,s.knockTime-dt);
 if(room==='hall76'&&s.step===1&&!s.aligned&&Math.abs(p.x-sites.tile.x)<.36&&near(p,sites.tile.x,sites.tile.z,.75)&&Math.cos(p.yaw??Math.PI)>.96){
  s.aligned=true;return say('aligned',true);
 }
 if(s.witness&&(room===(s.witness==='upper'?'stands76':'under76'))){const prev=s.watch;s.watch=Math.min(12,s.watch+dt);
  if(s.witness==='lower'&&prev<3.6&&s.watch>=3.6&&!(s.seen&2))return evidence(s,false);}
 if(room==='under76'&&s.step>=4){
  s.judgeTime=(s.judgeTime+dt)%(Math.PI*2/1.3);s.chalkHit=Math.max(0,s.chalkHit-dt);
  if(p.x<-1.65)s.safeEast=false;else if(p.x>1.65)s.safeEast=true;
  if(!s.chalkHit&&near(p,0,judgeZ(s),.68)){s.chalkHit=2.5;s.chalkZ=p.z;return {msg:'caught',travel:'safe',changed:true};}
 }
 if(s.step===10&&room==='yard76'){
  if(s.holding&&!s.ajengHolds){
   if(!near(p,sites.first.x,sites.first.z,2.1)){s.holding=false;s.doorTime=0;return say('holding',true);}
   s.doorTime+=dt;if(s.doorTime>=2){s.ajengHolds=true;return say('takeover',true);}
  }
  if(s.latched){s.passTime+=dt;if(s.passTime>=5.2)return advance(s);}
 }
 if(!s.playing)return;
 if(room!==(s.practiceRun?'warm76':'final76')){s.playing=false;return {changed:true};}
 const c=court(s,room);s.flight+=dt;
 if(s.returning){if(s.flight<.85)return;s.returning=false;s.flight=0;
  if(c.final)++s.finalHits;else ++s.practice;
  if((c.final?s.finalHits:s.practice)>=2){s.playing=false;if(c.final&&s.step===8||!c.final&&s.step===3)return advance(s);}
  return {changed:true};
 }
 if(s.auto&&s.flight>=c.duration*.66&&near(p,c.x,c.z,1.08))return swing(s,p,room);
 if(s.flight>=c.duration+.45){s.flight=0;++s.misses;return say(s.misses===2?'demo':'miss',true);}
}
