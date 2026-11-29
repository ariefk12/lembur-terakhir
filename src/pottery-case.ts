import {point,sites,type PotteryDoor,type Site} from './pottery-layout';
import {isCopy,line,type Copy} from './pottery-script';

type Route=''|'dry'|'cart';
type Ending=''|'drink'|'show';
const stands=['handle','rest','saucer','restA','restB','bench','relay','arrival'] as const;
type Stand=typeof stands[number];
export type Pos={x:number;z:number;yaw?:number};
export const distance=(a:Pos,b:Pos)=>Math.hypot(a.x-b.x,a.z-b.z);
const clamp=(x:number,a:number,b:number)=>Math.min(b,Math.max(a,x));

export function newPottery(){
  return {step:0,inspected:false,entered:false,carrying:false,safe:'handle' as Stand,tilt:0,leveled:false,bent:false,
    wheelTime:0,spinning:false,observed:false,brake:0,markRead:false,route:'' as Route,
    saucer:false,bait:false,rests:0,chase:false,chaseTime:0,gatherX:6.1,gatherZ:-360.7,catches:0,
    load:-2,pushing:false,cartX:sites.cart.x,cartZ:sites.cart.z,joints:0,atMark:false,evidence:0,
    views:0,angle:0,parts:[0,0],tested:false,printKept:false,relay:false,arrived:false,shortcut:false,
    choice:'' as Ending,placed:false,history:[] as Copy[]};
}
export type PotteryState=ReturnType<typeof newPottery>;
export function readPottery(value:unknown):PotteryState {
  const s=newPottery();
  if(!value||typeof value!=='object')return s;
  const v=value as Partial<PotteryState>;
  for(const key of Object.keys(s) as (keyof PotteryState)[]){
    if(typeof s[key]==='boolean'&&typeof v[key]==='boolean')Object.assign(s,{[key]:v[key]});
  }
  const bounds={step:[0,12],rests:[0,3],load:[-2,2],joints:[0,2],evidence:[0,3],views:[0,3],angle:[0,2],catches:[0,100000]};
  const floats={tilt:[-1,1],wheelTime:[0,30],brake:[0,1],chaseTime:[0,60],gatherX:[2.4,23.6],gatherZ:[-363.6,-352.4],cartX:[-5.5,-2.7],cartZ:[-350.45,-341.25]};
  for(const [key,[lo,hi]] of Object.entries({...bounds,...floats})){
    const n=v[key as keyof PotteryState];if(typeof n==='number'&&Number.isFinite(n))Object.assign(s,{[key]:clamp(key in bounds?Math.trunc(n):n,lo,hi)});
  }
  if(v.safe&&stands.includes(v.safe))s.safe=v.safe;
  if(v.route==='dry'||v.route==='cart')s.route=v.route;
  if(v.choice==='drink'||v.choice==='show')s.choice=v.choice;
  if(Array.isArray(v.parts)&&v.parts.length===2&&v.parts.every(n=>n===0||n===1||n===2))s.parts=[...v.parts];
  if(Array.isArray(v.history))s.history=v.history.filter(isCopy).slice(-56);
  return s;
}
export const ending=(s:PotteryState)=>s.step===12?line(s.choice==='drink'?'endDrink':'endShow'):'';
export function gate(s:PotteryState,id:PotteryDoor){
  switch(id){
    case 'wheelDoor87':return s.step>=1;
    case 'marksDoor87':return s.step>=3;
    case 'dryDoor87':return s.route==='dry'||s.step===12;
    case 'serviceDoor87':return s.route==='cart'||s.step===12;
    case 'dryLamp87':return !!(s.evidence&1)||s.step===12;
    case 'cartLamp87':return !!(s.evidence&2)||s.step===12;
    case 'repairDoor87':return s.step>=8;
    case 'patioDoor87':return s.step>=9;
  }
}
function dryTarget(s:PotteryState):Site{
  if(!s.saucer||!s.bait&&!s.carrying&&s.safe==='saucer')return 'saucer';
  if(s.rests!==3&&!s.carrying)return s.safe;
  if(!(s.rests&1))return 'restA';
  if(!s.bait)return 'restA';
  return !(s.rests&2)?'restB':'tag';
}
function cartTarget(s:PotteryState):Site{
  if(!s.pushing&&s.joints<2)return 'cart';
  return s.joints===0?'jointA':s.joints===1?'jointB':'weight';
}
export function objective(s:PotteryState,room?:string){
  let site:Site;
  switch(s.step){
    case 0:site=s.entered&&room!=='pantry'?'rack':'entry';break;
    case 1:site=!s.carrying?s.safe:!s.bent?'bend':'rest';break;
    case 2:site=s.spinning?'safeMat':'wheel';break;
    case 3:site='mark';break;
    case 4:case 5:site=s.route==='cart'?cartTarget(s):dryTarget(s);break;
    case 6:case 7:site='lamp';break;
    case 8:site='bench';break;
    case 9:site=s.arrived?'shortcut':!s.carrying?s.safe:s.relay?'arrival':'relay';break;
    case 10:site='place';break;
    case 11:site=s.choice==='drink'?'waterTable':'display';break;
    default:site=!(s.evidence&1)?'tag':!(s.evidence&2)?'weight':'shortcut';
  }
  return {...point(site),site,title:line(s.step===12?(s.evidence===3?'complete':'other'):'m'+(s.step+1) as Copy),
    detail:line(s.step===12?(s.evidence===3?'complete':'otherHint'):'h'+(s.step+1) as Copy)};
}
export function nextHint(s:PotteryState):Copy{
  if(s.chase&&!s.bait)return 'bait';
  if(s.atMark||s.observed&&s.step===2)return 'hold';
  if(s.carrying&&Math.abs(s.tilt)>.35)return 'level';
  if(s.step===1)return !s.carrying?'lift':!s.leveled?'level':!s.bent?'bend':'put';
  if(s.step===6)return !(s.views&1)?'lookHandle':!(s.views&2)?'lookRim':'pickA';
  if(s.step===8)return !s.tested?'badFit':!s.printKept?'keep':'seal';
  if((s.step===4||s.step===5)&&s.route==='cart')return s.load!==0?'offBalance':s.joints===0?'alignLeft':s.joints===1?'alignRight':'readWeight';
  return objective(s).site==='entry'?'inspect':s.step===12?'otherHint':('h'+(s.step+1)) as Copy;
}
const drying=(s:PotteryState)=>(s.route==='dry'&&s.step>=4||s.step===12)&&!(s.evidence&1);
const service=(s:PotteryState)=>(s.route==='cart'&&s.step>=4||s.step===12)&&!(s.evidence&2);
export function available(s:PotteryState,id:Site){
  switch(id){
    case 'entry':return true;
    case 'back':return s.entered;
    case 'yardLink':return s.shortcut;
    case 'rack':return s.step===0&&s.entered;
    case 'handle':case 'bend':case 'rest':return s.step===1;
    case 'wheel':case 'safeMat':return s.step===2;
    case 'mark':return s.step===3;
    case 'saucer':case 'restA':case 'restB':case 'tag':return drying(s);
    case 'cart':case 'weight':case 'jointA':case 'jointB':return service(s);
    case 'lamp':return s.step===6||s.step===7;
    case 'bench':return s.step===8||s.step===9&&!s.carrying&&s.safe==='bench';
    case 'relay':case 'arrival':return s.step===9&&!s.arrived;
    case 'shortcut':return s.arrived;
    case 'place':return s.step===10;
    case 'waterTable':return s.step===11&&s.choice==='drink';
    case 'display':return s.step===11&&s.choice==='show';
  }
}
function trayActions(s:PotteryState,id:Stand):Copy[]{
  if(s.carrying)return ['put','level'];
  return s.safe===id?[s.step===9?'liftJug':'lift']:[];
}
export function choices(s:PotteryState,id:Site):Copy[]{
  switch(id){
    case 'entry':return [s.inspected?'enter':'inspect'];
    case 'rack':return ['three','ring'];
    case 'handle':case 'rest':case 'relay':case 'arrival':return trayActions(s,id);
    case 'saucer':return !s.saucer?['setup']:[...(!s.bait?['bait'] as const:[]),...trayActions(s,id)];
    case 'restA':case 'restB':return [...trayActions(s,id),...(s.saucer&&!s.bait?['bait'] as const:[])];
    case 'wheel':return ['spin'];
    case 'safeMat':return s.observed?['hold']:['watch'];
    case 'mark':return s.markRead?['chooseDry','chooseCart']:['flat','oval'];
    case 'cart':return s.pushing?[]:s.load===0?['push','moveL','moveR']:['moveL','moveR'];
    case 'jointA':case 'jointB':return s.atMark?['hold']:[];
    case 'tag':return ['readDate'];
    case 'weight':return ['readWeight'];
    case 'lamp':return s.step===7?['oldSeam','freshSeam']:['lookHandle','lookRim',...(s.views===3?['pickA','pickB'] as const:[])];
    case 'bench':return s.step===9?trayActions(s,id):s.tested?s.printKept?['seal']:['keep','fill']:['pointRim','curveRim','curveFoot','pointFoot','dryFit'];
    case 'shortcut':return s.shortcut?[]:['unlatch'];
    case 'place':return ['drink','show'];
    case 'waterTable':return [s.placed?'pour':'setJug'];
    case 'display':return [s.placed?'label':'rotate'];
    default:return [];
  }
}
export type Result={msg?:Copy;changed?:boolean;close?:boolean;travel?:'porch'|'office'|'yard'|'safe';clue?:Copy;seen?:'lastri'|'gatherer'|'turner';learn?:boolean;sound?:'board'|'chain'|'step'};
const notice=(msg:Copy,close=false):Result=>({msg,close,changed:true});
function advance(s:PotteryState,msg:Copy):Result{s.step++;return notice(msg,true);}
export function record(s:PotteryState,k:Copy){if(s.history[s.history.length-1]!==k)s.history=[...s.history.slice(-55),k];}
export function tiltCue(s:PotteryState):Copy{return s.tilt<-.28?'leftLean':s.tilt>.28?'rightLean':'straight';}
export function canBrake(s:PotteryState,room:string,p:Pos){
  return room==='wheel87'&&s.step===2&&s.observed&&distance(p,sites.safeMat)<2||
    room==='service87'&&s.atMark&&distance(p,{x:s.cartX,z:s.cartZ})<2.25;
}
function parking(s:PotteryState,id:Stand):Result{
  if(!s.carrying)return {};
  if(s.step===1&&id==='rest'&&(!s.leveled||!s.bent))return notice(!s.leveled?'needLevel':'h2');
  if(id==='restB'&&!(s.rests&1)||id==='arrival'&&!s.relay)return notice(id==='arrival'?'h10':'h6');
  s.safe=id;s.tilt=0;s.carrying=false;
  if(id==='rest'&&s.step===1)return advance(s,'practiceDone');
  if(id==='restA'){
    s.rests|=1;
    if(!s.bait){s.chase=true;s.chaseTime=0;return {...notice('dropped',true),seen:'gatherer'};}
  }
  if(id==='restB')s.rests|=2;
  if(id==='relay')s.relay=true;
  if(id==='arrival')s.arrived=true;
  return notice('parked',true);
}
export function portable(s:PotteryState,key:'level'|'put',room:string,p:Pos):Result{
  if(!s.carrying)return {};
  if(key==='level'){s.tilt=0;s.leveled=true;return notice('leveled',true);}
  const stand=stands.find(id=>sites[id].room===room&&available(s,id)&&distance(p,sites[id])<1.86);
  return stand?parking(s,stand):notice('needStand');
}
export function act(s:PotteryState,id:Site,key:Copy):Result{
  if(!available(s,id))return {};
  if(key!=='use'&&!choices(s,id).includes(key))return {};
  if(key==='lift'||key==='liftJug'){s.carrying=true;s.tilt=0;return notice('lifted',true);}
  if(key==='put')return parking(s,id as Stand);
  if(key==='level')return portable(s,key,sites[id].room,sites[id]);
  switch(id){
    case 'entry':if(key==='inspect'){s.inspected=true;return notice('trace');}
      if(key==='enter'){s.entered=true;return {travel:'porch',changed:true};}break;
    case 'back':return {travel:'office',changed:true};
    case 'yardLink':return {travel:'yard',changed:true};
    case 'rack':return key==='three'?advance(s,'stamped'):notice('wrongStamp');
    case 'bend':if(s.carrying&&s.leveled){s.bent=true;return notice('turnPassed',true);}return notice('h2');
    case 'wheel':s.spinning=true;s.wheelTime=0;s.observed=false;s.brake=0;return {...notice('wheelStarted',true),sound:'board'};
    case 'safeMat':if(key==='watch'&&s.spinning&&s.wheelTime>=.8){s.observed=true;return {...notice('shoulder'),seen:'turner'};}return notice('waitStripe');
    case 'mark':
      if(key==='oval'){s.markRead=true;return {...notice('imprint'),seen:'lastri'};}
      if(key==='chooseDry'||key==='chooseCart'){s.route=key==='chooseDry'?'dry':'cart';return advance(s,'routeDone');}
      return notice('wrongStamp');
    case 'saucer':case 'restA':case 'restB':
      if(key==='setup'){s.saucer=true;s.safe='saucer';return s.step===4?advance(s,'prepared'):notice('prepared',true);}
      if(key==='bait'){s.bait=true;s.chase=false;s.chaseTime=0;return {...notice('baited'),seen:'gatherer',learn:true,sound:'step'};}break;
    case 'cart':
      if(key==='push'){s.pushing=true;return s.step===4?advance(s,'pushing'):notice('pushing',true);}
      if(key==='moveL'||key==='moveR'){s.load=clamp(s.load+(key==='moveL'?-1:1),-2,2);return notice(s.load===0?'cartReady':'offBalance');}break;
    case 'jointA':case 'jointB':return notice(s.atMark?'shoulder':s.joints?'alignRight':'alignLeft');
    case 'tag':case 'weight':{
      const dry=id==='tag';
      if(dry?(!s.bait||s.rests!==3):s.joints!==2)return notice(dry?'h6':s.atMark?'shoulder':s.joints?'alignRight':'alignLeft');
      s.evidence|=dry?1:2;s.carrying=false;s.pushing=false;
      return {...(s.step===5?advance(s,dry?'dated':'weighed'):notice(dry?'dated':'weighed',true)),clue:dry?'dateClue':'weightClue'};
    }
    case 'lamp':
      if(key==='lookHandle'||key==='lookRim'){s.angle=key==='lookHandle'?1:2;s.views|=s.angle;return notice(key==='lookHandle'?'handleView':'rimView');}
      if(key==='pickA'){s.angle=0;return {...advance(s,'original'),seen:'lastri'};}
      if(key==='oldSeam')return {...advance(s,'seamFound'),clue:'seamClue',seen:'lastri',learn:true};
      return notice(s.step===6?'wrongJug':'wrongSeam');
    case 'bench':
      if(key==='dryFit'){s.tested=s.parts[0]===1&&s.parts[1]===2;return notice(s.tested?'fitOK':'badFit');}
      if(key==='keep'){s.printKept=true;return notice('fitOK');}
      if(key==='fill')return notice('leaveIt');
      if(key==='seal'){s.safe='bench';return {...advance(s,'fixed'),seen:'lastri'};}
      if(['pointRim','curveRim','curveFoot','pointFoot'].includes(key)){
        const n=key.startsWith('point')?1:2,i=key.endsWith('Rim')?0:1;
        if(s.parts[1-i]===n)s.parts[1-i]=0;s.parts[i]=n;return notice(key);
      }break;
    case 'shortcut':if(s.shortcut)return {travel:'porch',changed:true};
      if(key==='unlatch'){s.shortcut=true;return advance(s,'opened');}break;
    case 'place':if(key==='show'||key==='drink'){s.choice=key;return advance(s,'readyEnd');}break;
    case 'waterTable':case 'display':
      if(key==='setJug'||key==='rotate'){s.placed=true;return notice(key);}
      if(s.placed)return {...advance(s,id==='display'?'endShow':'endDrink'),clue:id==='display'?'showClue':'drinkClue',seen:'lastri'};
  }
  return {};
}
export type Motion={last:Pos|null;room:string};
export function tick(s:PotteryState,m:Motion,room:string,p:Pos,dt:number,explore:boolean,desk:boolean,sprint:boolean,braking:boolean):Result|undefined{
  const last=m.room===room?m.last:null;m.room=room;m.last={...p};dt=Math.min(.15,dt);
  if(s.spinning&&room==='wheel87')s.wheelTime=Math.min(30,s.wheelTime+dt);
  if(braking&&canBrake(s,room,p)){
    s.brake=Math.min(1,s.brake+dt*1.4);
    if(s.brake>=1){
      s.brake=0;
      if(room==='wheel87'){s.spinning=false;return {...advance(s,'ruleSeen'),seen:'turner',learn:true,sound:'chain'};}
      s.atMark=false;s.joints++;return {...notice(s.joints===2?'cartDone':'jointDone',true),seen:'turner',learn:true,sound:'chain'};
    }
  }
  if(desk)return;
  if(s.carrying&&last){
    const d=distance(last,p),yaw=(p.yaw??0)-(last.yaw??0),turn=Math.atan2(Math.sin(yaw),Math.cos(yaw));
    const side=((p.x-last.x)*Math.cos(p.yaw??0)-(p.z-last.z)*Math.sin(p.yaw??0));
    s.tilt=clamp(s.tilt*Math.exp(-dt*(d<.006?1.65:.37))+(clamp(turn,-.65,.65)*.42+side*.105+(sprint&&d>.008?d*.38:0))*(explore?.60:1),-1,1);
    if(Math.abs(s.tilt)>.90){
      s.tilt*=.46;
      if(room==='dry87'&&!s.bait&&!s.chase){s.chase=true;s.chaseTime=0;return {...notice('dropped'),seen:'gatherer'};}
      if(room!=='dry87'){s.carrying=false;s.tilt=0;return {...notice('caught',true),travel:'safe'};}
    }
    if(s.step===1&&s.leveled&&!s.bent&&distance(p,sites.bend)<1.25){s.bent=true;return notice('turnPassed');}
  }
  if(room==='dry87'&&(s.chase||s.bait)){
    s.chaseTime=Math.min(60,s.chaseTime+dt);
    const target=s.bait?sites.saucer:p,dist=Math.hypot(target.x-s.gatherX,target.z-s.gatherZ);
    if(s.chaseTime>1.5&&dist>.05){
      const fraction=Math.min(1,dt*(explore?.95:1.35)/dist);s.gatherX+=(target.x-s.gatherX)*fraction;s.gatherZ+=(target.z-s.gatherZ)*fraction;
    }
    const resting=!s.carrying&&sites[s.safe].room===room&&distance(p,sites[s.safe])<1.55;
    if(s.chase&&!resting&&dist<.85&&s.chaseTime>2){
      s.catches++;s.chase=false;s.carrying=false;s.tilt=0;s.gatherX=6.1;s.gatherZ=-360.7;
      return {...notice('caught',true),seen:'gatherer',travel:'safe'};
    }
  }
  if(room==='service87'&&s.pushing&&!s.atMark&&s.joints<2&&distance(p,{x:s.cartX,z:s.cartZ})<2.4){
    const t=s.joints?sites.jointB:sites.jointA;
    s.cartX+=clamp(p.x-s.cartX,-dt*3.0,dt*3.0);s.cartX=clamp(s.cartX,-5.5,-2.7);
    s.cartZ=clamp(s.cartZ+clamp(p.z-s.cartZ,0,dt*3.6),sites.cart.z,t.z);
    if(s.cartZ>=t.z-.18&&Math.abs(s.cartX-t.x)<.52){
      s.cartZ=t.z;s.cartX=t.x;s.atMark=true;s.brake=0;return {...notice('shoulder'),seen:'turner'};
    }
  }
}
