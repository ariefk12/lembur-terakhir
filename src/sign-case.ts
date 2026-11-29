import {galleryBoards,passageNodes,point,relayPath,sites,trialStart,trialStops,type SignDoor,type Site} from './sign-layout';
import {isCopy,line,type Copy} from './sign-script';

type Route=''|'passage'|'gallery';
type End=''|'gate'|'lina';
export type Pos={x:number;z:number};
const headings=['blank','left','right'] as const;
const relayHeadings=['blank','outward','inward'] as const;
export const directionStations=['trial','signA','signB','relayA','relayB'] as const;
type DirectionSite=typeof directionStations[number];
const pocket=['piece1','piece2','piece3'] as const;
const vertices=Object.values(passageNodes);
export const headingFor=(s:SignState,id:DirectionSite)=>s.directions[directionStations.indexOf(id)];
export const headingKeys=(id:DirectionSite)=>id==='relayA'||id==='relayB'?relayHeadings:headings;
export const isDirection=(id:Site):id is DirectionSite=>(directionStations as readonly string[]).includes(id);

export function newSign(){
  return {
    step:0,stencil:false,entered:false,matched:false,directions:[0,0,0,0,0],
    study:0,studyTime:0,trialX:trialStart.x,trialStop:trialStart.x,trialFacing:0,observed:false,
    mapSet:false,route:'' as Route,opened:0,trained:false,nooks:0,safe:0,
    passNode:0,passTarget:0,passTime:0,passX:passageNodes.start.x,passZ:passageNodes.start.z,
    swingTime:[-1,-1],locks:0,pillar:false,evidence:0,firstEvidence:0,
    parts:[0,0,0],assembled:false,views:0,turned:false,readBack:false,
    relay:0,relayTime:0,finalX:relayPath[0].x as number,finalZ:relayPath[0].z as number,shortcut:false,
    choice:'' as End,gateOpen:false,nameFit:false,paintTime:0,catches:0,protect:0,
    history:[] as Copy[],
  };
}
export type SignState=ReturnType<typeof newSign>;
export function readSign(value:unknown):SignState {
  const s=newSign();
  if(!value||typeof value!=='object')return s;
  const v=value as Partial<SignState>;
  for(const key of Object.keys(s) as (keyof SignState)[]){
    const raw=v[key],initial=s[key];
    if(typeof initial==='boolean'&&typeof raw==='boolean')Object.assign(s,{[key]:raw});
  }
  const ints={step:12,study:3,trialFacing:2,opened:3,nooks:3,safe:2,passNode:4,passTarget:4,locks:3,evidence:3,firstEvidence:2,views:3,relay:4,catches:1000000};
  for(const [key,max] of Object.entries(ints) as [keyof typeof ints,number][]){
    const n=v[key];if(typeof n==='number'&&Number.isFinite(n))s[key]=Math.max(0,Math.min(max,Math.floor(n)));
  }
  const floats={studyTime:[0,6],trialX:[-20.0,-12.0],trialStop:[-20.0,-12.0],passTime:[0,12],passX:[7,23],passZ:[-319,-309],
    relayTime:[0,8],finalX:[29.5,33.5],finalZ:[-305,-284.3],paintTime:[0,6],protect:[0,6]};
  for(const [key,[lo,hi]] of Object.entries(floats) as [keyof typeof floats,[number,number]][]){
    const n=v[key];if(typeof n==='number'&&Number.isFinite(n))s[key]=Math.max(lo,Math.min(hi,n));
  }
  if(v.route==='passage'||v.route==='gallery')s.route=v.route;
  if(v.choice==='gate'||v.choice==='lina')s.choice=v.choice;
  if(Array.isArray(v.directions)&&v.directions.length===5&&v.directions.every(n=>Number.isInteger(n)&&n>=0&&n<=2))s.directions=[...v.directions];
  if(Array.isArray(v.swingTime)&&v.swingTime.length===2&&v.swingTime.every(n=>Number.isFinite(n)))s.swingTime=v.swingTime.map(n=>Math.max(-1,Math.min(6,n)));
  if(Array.isArray(v.parts)&&v.parts.length===3&&v.parts.every(n=>Number.isInteger(n)&&n>=0&&n<=3)){
    s.parts=v.parts.map((n,i)=>n&&v.parts!.indexOf(n)!==i?0:n);
    if(!s.parts.every((n,i)=>n===[3,1,2][i]))s.assembled=false;
  }
  if(Array.isArray(v.history))s.history=v.history.filter(isCopy).slice(-56);
  return s;
}

export function gate(s:SignState,id:SignDoor){
  switch(id){
    case 'trialDoor86':return s.step>=1;
    case 'plansDoor86':return s.step>=2;
    case 'passDoor86':return s.step>=12||!!(s.opened&1);
    case 'galleryDoor86':return s.step>=12||!!(s.opened&2);
    case 'passLetters86':return s.step>=12||!!(s.evidence&1);
    case 'galleryLetters86':return s.step>=12||!!(s.evidence&2);
    case 'anglesDoor86':return s.step>=7;
    case 'yardDoor86':return s.step>=10||s.step===9&&s.directions[3]===1||s.relay>0;
  }
}
export const ending=(s:SignState)=>s.step===12?line(s.choice==='gate'?'endGate':'endLina'):'';
export function objective(s:SignState,room?:string){
  let site:Site;
  switch(s.step){
    case 0:site=s.entered&&room!=='storage'?'loan':'entry';break;
    case 1:site=s.study===1&&!s.observed?'watchMat':'trial';break;
    case 2:site=s.mapSet?'floor':'diagram';break;
    case 3:site=s.route==='passage'?'signA':'diagram';break;
    case 4:site=s.route==='gallery'?(s.locks&1?s.pillar?'latchB':'pillar':'latchA'):
      s.directions[1]!==1?'signA':s.directions[2]!==1?'signB':!(s.nooks&1)?'nearNook':!(s.nooks&2)?'farNook':'plate';break;
    case 5:site=s.route==='gallery'?'bolts':'plate';break;
    case 6:site='bench';break;
    case 7:site=s.views&1?'anglePath':'angleBench';break;
    case 8:site='hinge';break;
    case 9:site=s.directions[3]!==1?'relayA':s.directions[4]!==1?'relayB':'shortcut';break;
    case 10:site='decision';break;
    case 11:site=s.choice==='gate'?'gate':'name';break;
    default:site=!(s.evidence&1)?'plate':!(s.evidence&2)?'bolts':'shortcut';
  }
  return {...point(site),site,title:line(s.step===12?(s.evidence===3?'complete':'finished'):(('m'+(s.step+1)) as Copy)),
    detail:line(s.step===12?(s.evidence===3?'complete':'collectOther'):(('h'+(s.step+1)) as Copy))};
}
export function nextHint(s:SignState):Copy{
  switch(s.step){
    case 0:return s.entered?(s.matched?'borrow':'jagged'):s.stencil?'enter':'readStencil';
    case 1:return s.observed?'blank':s.study===1?'observe':'right';
    case 2:return s.mapSet?'markFloor':'moveMap';
    case 3:return s.route==='gallery'?'trainLatch':s.route==='passage'?'left':'h4';
    case 4:return s.route==='gallery'?(s.locks&1&&!s.pillar?'secure':'ready'):
      s.directions[1]!==1||s.directions[2]!==1?'left':!(s.nooks&1)?'nearNook':!(s.nooks&2)?'farNook':'waitAtGate';
    case 5:return s.route==='gallery'?'copyBolts':'copyPlate';
    case 6:return s.assembled?'mount17':'h7';
    case 7:return s.views&1?'fromPath':'fromShop';
    case 8:return s.turned?(s.readBack?'identifyReturn':'linaWriting'):'turnMount';
    case 9:return s.directions[3]!==1||s.directions[4]!==1?'outward':'waitAtGate';
    case 10:return 'h11';
    case 11:return s.choice==='gate'?'openGate':s.nameFit?'brush':'fitName';
    default:return 'collectOther';
  }
}
export function available(s:SignState,id:Site){
  switch(id){
    case 'entry':return true;
    case 'loan':return s.entered&&s.step===0;
    case 'back':return s.entered;
    case 'yardLink':return s.shortcut;
    case 'trial':case 'watchMat':return s.step===1;
    case 'diagram':return s.step>=2;
    case 'floor':return s.step===2&&s.mapSet;
    case 'signA':case 'signB':case 'nearNook':case 'farNook':case 'plate':return gate(s,'passDoor86');
    case 'latchA':case 'pillar':case 'latchB':case 'bolts':return gate(s,'galleryDoor86');
    case 'bench':return s.step===6;
    case 'angleBench':case 'anglePath':case 'viewDesk':return s.step===7;
    case 'hinge':return s.step===8;
    case 'relayA':case 'relayB':return s.step===9;
    case 'shortcut':return s.step>=9;
    case 'decision':return s.step===10||s.step===11&&!s.gateOpen&&s.paintTime===0;
    case 'gate':return s.step===12||s.step===11&&s.choice==='gate';
    case 'name':return s.step===12||s.step===11&&s.choice==='lina';
  }
}
export function choices(s:SignState,id:Site):Copy[]{
  if(isDirection(id))return [...headingKeys(id)];
  switch(id){
    case 'entry':return [s.stencil?'enter':'readStencil'];
    case 'loan':return s.matched?['borrow']:['jagged','round'];
    case 'watchMat':return ['observe'];
    case 'diagram':return s.step===2?['moveMap']:['choosePassage','chooseGallery',...(s.route==='gallery'&&!s.trained?['trainLatch'] as const:[])];
    case 'floor':return ['markFloor'];
    case 'latchA':case 'latchB':return s.locks&(id==='latchA'?1:2)?[]:['watchSwing','lock'];
    case 'pillar':return ['secure'];
    case 'plate':return ['copyPlate'];
    case 'bolts':return ['copyBolts'];
    case 'bench':return s.assembled?['mount17','mount71','reassemble']:[...pocket,'checkLetters','reassemble'];
    case 'viewDesk':return ['fromShop','fromPath'];
    case 'hinge':return !s.turned?['turnMount']:!s.readBack?['linaWriting']:['identifyReturn','identifyLoading'];
    case 'decision':return ['chooseGate','chooseLina'];
    case 'gate':return s.step===11&&!s.gateOpen?['openGate']:[];
    case 'name':return s.step===11&&s.paintTime===0?[s.nameFit?'brush':'fitName']:[];
    default:return [];
  }
}
export function latchCue(s:SignState,i:number,explore:boolean):Copy{
  if(s.locks&(1<<i))return 'locked';
  const t=s.swingTime[i];
  return t<1.2?'lean':t<2.7?'swing':t<4.95||explore?'ready':'swing';
}
export type Result={msg?:Copy;changed?:boolean;close?:boolean;travel?:'counter'|'office'|'yard'|'shelter';clue?:Copy;
  seen?:'follower'|'lifter'|'lina';learn?:boolean;sound?:'board'|'chain'|'step';failure?:boolean};
const say=(msg:Copy,close=false):Result=>({msg,changed:true,close});
function advance(s:SignState,msg:Copy,clue?:Copy,close=true):Result{s.step++;return {...say(msg,close),clue};}
export function record(s:SignState,k:Copy){if(s.history[s.history.length-1]!==k)s.history=[...s.history.slice(-55),k];}

function setDirection(s:SignState,id:DirectionSite,key:Copy):Result{
  const index=directionStations.indexOf(id),direction=headingKeys(id).findIndex(option=>option===key);
  s.directions[index]=direction;
  if(id==='trial'){
    if(direction){
      s.study=1;s.studyTime=0;s.trialFacing=direction;
      s.trialX=trialStart.x;s.observed=false;
    }else if(s.study===1){
      s.study=2;s.studyTime=0;
      const endpoint=trialStops[Math.max(0,s.trialFacing-1)],middle=(trialStart.x+endpoint)*.5;
      s.trialStop=Math.abs(s.trialX-trialStart.x)<Math.abs(middle-trialStart.x)-.03?middle:endpoint;
    }else if(s.study===0)return say('stopped');
  }
  if(id==='signA'&&s.step===3&&direction){s.route='passage';return {...advance(s,'turnNext'),sound:'board'};}
  return {...say(id==='trial'?direction?'pointed':'stopped':index>=3?'relaySet':'turnNext',id!=='trial'),sound:'board'};
}
function proof(s:SignState,route:1|2):Result{
  const fresh=!(s.evidence&route);s.evidence|=route;
  const msg=route===1?'foundPlate':'foundBolts',clue=route===1?'supportClue':'boltClue';
  if(s.step===5){s.firstEvidence=route;return advance(s,msg,clue);}
  return {...say(msg,true),clue:fresh?clue:undefined};
}
function readAngle(s:SignState,bit:1|2):Result {
  const msg=bit===1?'lookShop':'lookPath';
  if(!(s.views&bit))record(s,msg);
  s.views|=bit;return s.views===3?advance(s,'bothViews'):say(msg,true);
}
export function act(s:SignState,id:Site,key:Copy,explore:boolean):Result {
  if(!available(s,id))return {};
  if(key==='use'){
    switch(id){
      case 'back':return {travel:'office'};
      case 'yardLink':return {travel:'yard'};
      case 'shortcut':
        if(s.shortcut)return {travel:'counter'};
        if(s.relay<3)return say('waitAtGate');
        s.shortcut=true;return advance(s,'shortcutOpen');
      case 'nearNook':case 'farNook':
        s.safe=id==='nearNook'?1:2;s.nooks|=s.safe;
        return say('shelter',true);
      case 'angleBench':case 'anglePath':return readAngle(s,id==='angleBench'?1:2);
      case 'gate':case 'name':return s.step===12?say(s.choice==='gate'?'endGate':'endLina'):say(s.choice==='gate'?'stepAside':'paintWait');
      case 'latchA':case 'latchB':return say('locked');
      default:return {};
    }
  }
  if(!choices(s,id).includes(key))return {};
  if(isDirection(id))return setDirection(s,id,key);
  switch(id){
    case 'entry':
      if(key==='readStencil'){s.stencil=true;return {...say('foundStencil'),sound:'board'};}
      s.entered=true;return {travel:'counter'};
    case 'loan':
      if(key==='round')return say('wrongEdge');
      if(key==='jagged'){s.matched=true;return say('matched');}
      return advance(s,'borrowed');
    case 'watchMat':
      if(s.study!==1||Math.abs(s.trialX-trialStart.x)<.8)return say('observeWait');
      s.observed=true;return {...say('seenWalk',true),seen:'follower'};
    case 'diagram':
      if(key==='moveMap'){s.mapSet=true;return {...say('mapShift',true),seen:'lina'};}
      if(key==='choosePassage'){s.route='passage';s.opened|=1;return say('passageOpen',true);}
      if(key==='chooseGallery'){s.route='gallery';return say('testLatch',s.trained);}
      s.opened|=2;s.trained=true;
      return s.step===3?advance(s,'galleryOpen'):say('galleryOpen',true);
    case 'floor':return {...advance(s,'mapFound'),seen:'lina'};
    case 'plate':
      if(s.passNode!==3||s.directions[1]!==1||s.directions[2]!==1||s.nooks!==3)return say('needBay');
      return proof(s,1);
    case 'latchA':case 'latchB':{
      const i=id==='latchA'?0:1;
      if(i===1&&!s.pillar)return say('footing');
      if(key==='watchSwing'){if(s.swingTime[i]<0)s.swingTime[i]=0;return {...say('lean'),sound:'chain'};}
      if(latchCue(s,i,explore)!=='ready')return say('earlyLatch');
      s.locks|=1<<i;
      if(i===0)return {...say('lockFirst',true),seen:'lifter',sound:'chain'};
      if(s.step===4){s.route='gallery';return {...advance(s,'locksReady'),seen:'lifter',learn:true};}
      return {...say('locksReady',true),seen:'lifter',learn:true};
    }
    case 'pillar':
      if(!(s.locks&1))return say('earlyLatch');
      s.pillar=true;return say('footing',true);
    case 'bolts':return s.locks===3&&s.pillar?proof(s,2):say('earlyLatch');
    case 'bench':
      if(key==='reassemble'){s.parts=[0,0,0];s.assembled=false;return {changed:true};}
      if(key==='checkLetters'){
        s.assembled=s.parts.every((n,i)=>n===[3,1,2][i]);return say(s.assembled?'goodLetters':'badLetters');
      }
      if(key==='mount71')return say('badMount');
      if(key==='mount17')return advance(s,'mountedSign');
      {
        const i=pocket.indexOf(key as typeof pocket[number]),old=s.parts[i],next=old%3+1,other=s.parts.indexOf(next);
        if(other>=0)s.parts[other]=old;s.parts[i]=next;return {changed:true};
      }
    case 'viewDesk':return readAngle(s,key==='fromShop'?1:2);
    case 'hinge':
      if(key==='turnMount'){s.turned=true;return {...say('linaWriting'),sound:'board'};}
      if(key==='linaWriting'){s.readBack=true;return {...say('linaWriting'),seen:'lina'};}
      if(key==='identifyLoading')return say('badSign');
      return advance(s,'proven','origin');
    case 'decision':
      s.choice=key==='chooseGate'?'gate':'lina';
      return s.step===10?advance(s,s.choice==='gate'?'takeOriginal':'keepOriginal'):say(s.choice==='gate'?'takeOriginal':'keepOriginal',true);
    case 'gate':
      s.gateOpen=true;s.relayTime=0;return {...say('stepAside',true),sound:'board'};
    case 'name':
      if(key==='fitName'){s.nameFit=true;return say('keepOriginal');}
      s.paintTime=.001;return say('paintWait',true);
    default:return {};
  }
}

const dist=(a:Pos,b:Pos)=>Math.hypot(a.x-b.x,a.z-b.z);
function moveAlong(from:Pos,to:Pos,step:number):Pos{
  const n=dist(from,to);
  if(n<=step)return to;
  return {x:from.x+step*(to.x-from.x)/n,z:from.z+step*(to.z-from.z)/n};
}
function tickTrial(s:SignState,dt:number):Result|null{
  if(s.study===0)return null;
  s.studyTime+=dt;
  const end=trialStops[Math.max(0,s.trialFacing-1)];
  if(s.study===1&&s.studyTime>.72)s.trialX=moveAlong({x:s.trialX,z:0},{x:end,z:0},1.8*dt).x;
  if(s.study===2){
    s.trialX=moveAlong({x:s.trialX,z:0},{x:s.trialStop,z:0},2.2*dt).x;
    if(s.studyTime>=.85&&Math.abs(s.trialX-s.trialStop)<.05){
      if(!s.observed){s.study=0;return say('observeWait');}
      s.study=3;return {...advance(s,'seenStop'),seen:'follower',learn:true};
    }
  }
  return null;
}
function nextPassage(s:SignState){
  const a=s.directions[1],b=s.directions[2];
  switch(s.passNode){
    case 0:return a===1?1:a===2?2:0;
    case 1:return b===1?3:b===2?4:1;
    case 2:return b===1?1:b===2?4:2;
    case 3:return a===2||b===2?0:3;
    default:return a===1&&b===1?0:4;
  }
}
function tickPassage(s:SignState,p:Pos,dt:number,explore:boolean,panel:boolean):Result|null{
  if(s.passTarget===s.passNode){
    const next=nextPassage(s);
    if(next!==s.passNode){s.passTarget=next;s.passTime=0;}
  }
  if(s.passTarget!==s.passNode){
    s.passTime=Math.min(8,s.passTime+dt);
    if(s.passTime>=.85){
      const end=vertices[s.passTarget],pose=moveAlong({x:s.passX,z:s.passZ},end,(explore?1.75:2.55)*dt);
      s.passX=pose.x;s.passZ=pose.z;
      if(pose===end)s.passNode=s.passTarget;
    }
  }
  const near=dist(p,sites.nearNook)<1.28,far=dist(p,sites.farNook)<1.28;
  if(!panel&&(near||far)){
    const bit=near?1:2;
    if(s.safe!==bit||!(s.nooks&bit)){s.safe=bit;s.nooks|=bit;return {changed:true};}
  }
  if(s.step===4&&s.passNode===3&&s.nooks===3){s.route='passage';return advance(s,'bayReached');}
  if(panel||near||far||s.protect>0||s.passTime<.85||s.passNode===3||!s.directions[1]||
    dist(p,{x:s.passX,z:s.passZ})>(explore?.76:1.16))return null;
  s.catches++;s.protect=4.5;
  return {...say('caught',true),travel:'shelter',seen:'follower',sound:'step'};
}
function tickRelay(s:SignState,dt:number,p:Pos,room:string,explore:boolean):Result|null{
  const a=s.directions[3]===1,b=s.directions[4]===1;
  if(s.relay===0&&!a||s.relay===2&&!b||s.relay===3&&!s.gateOpen||s.relay>=4)return null;
  s.relayTime=Math.min(8,s.relayTime+dt);
  if(s.relayTime<=.7)return null;
  if(s.relay===3&&room==='yard86'&&dist(p,{x:s.finalX,z:s.finalZ})<1.08)return null;
  const goal=relayPath[s.relay===3?3:s.relay===2?2:1],start={x:s.finalX,z:s.finalZ};
  const pose=moveAlong(start,goal,(explore?2.7:2.4)*dt);s.finalX=pose.x;s.finalZ=pose.z;
  if(s.relay===0&&s.finalZ>-303.0)s.relay=1;
  if(pose!==goal)return null;
  s.relay=s.relay===1?2:s.relay===2?3:4;s.relayTime=0;
  if(s.relay===4)return advance(s,'endGate','gateClue');
  return {...say(s.relay===3?'waitAtGate':'relaySet'),seen:'follower'};
}
export function tick(s:SignState,room:string,p:Pos,dt:number,explore:boolean,panel:boolean):Result|null{
  if(dt<=0||s.step===12&&s.evidence===3)return null;
  if(!panel)s.protect=Math.max(0,s.protect-dt);
  if(room==='trial86'&&s.step===1)return tickTrial(s,dt);
  if(room==='passage86'&&s.step>=3&&gate(s,'passDoor86'))return tickPassage(s,p,dt,explore,panel);
  if(room==='gallery86'&&s.step>=4){
    for(let i=0;i<2;i++){
      if(s.swingTime[i]<0||s.locks&(1<<i))continue;
      const was=s.swingTime[i],next=was+dt;
      s.swingTime[i]=explore?Math.min(3.25,next):next%6;
      if(was<.72&&next>=.72)return {seen:'lifter'};
      if(!panel&&!explore&&s.protect===0&&next>1.35&&next<2.68&&Math.abs(p.z-galleryBoards[i].z)<.85){
        s.catches++;s.protect=4;return {...say('caught',true),travel:'shelter',seen:'lifter',sound:'chain'};
      }
    }
  }
  if((room==='angles86'||room==='yard86')&&s.step>=9&&s.step<12){
    if(s.paintTime>0){
      s.paintTime+=dt;
      if(s.paintTime>=3.1)return {...advance(s,'endLina','linaClue'),seen:'lina'};
    }
    return tickRelay(s,dt,p,room,explore);
  }
  return null;
}
export function safeSite(s:SignState,room:string):Site{
  if(room==='gallery86')return s.pillar?'pillar':'latchA';
  return s.safe===2?'farNook':'nearNook';
}
export function isReadingDirection(s:SignState,room:string){
  if(room==='trial86')return s.study===1&&s.studyTime<.72;
  if(room==='passage86')return s.passTarget!==s.passNode&&s.passTime<.85;
  return (room==='angles86'||room==='yard86')&&s.step>=9&&s.relayTime>0&&s.relayTime<.7;
}
