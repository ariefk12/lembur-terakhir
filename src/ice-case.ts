import {iceRooms, point, railTrack, sites, steamTrack, studyTrack, yardTrack, type IceDoor, type Site} from './ice-layout';
import {isCopy, line, type Copy} from './ice-script';

type Flow = 'left'|'right'|'shut';
type End = ''|'witness'|'escort';
type Position = {x:number;z:number};
type Route = ''|'rail'|'steam';
export type IceState = ReturnType<typeof newIce>;
export function newIce() {
  return {
    step:0, slip:false, entered:false, flow:'left' as Flow, handle:0, stamp:1, freed:false,
    returns:0, returnTime:0, rejectedSix:0, study:0, studyTime:0,
    route:'' as Route, opened:0, proof:0, proofRoute:'' as Route, pushed:false, wedge:false, alcoves:0, safe:0,
    louvers:0, steamCold:false, steamTime:0, railTime:0, threatTime:0, protect:0, catches:0,
    compared:false, stamped:false, angle:0, faces:0, prints:0, clipped:false, aligned:false,
    diverted:false, divertTime:0, isolated:false, shortcut:false, thawTime:0, mayaTime:0,
    choice:'' as End, posted:false, given:false, tray:0, history:[] as Copy[],
  };
}
export function readIce(value:unknown):IceState {
  const s=newIce();
  if(!value||typeof value!=='object')return s;
  const v=value as Partial<IceState>;
  for(const key of Object.keys(s) as (keyof IceState)[]){
    const raw=v[key],initial=s[key];
    if(typeof initial==='boolean'&&typeof raw==='boolean')Object.assign(s,{[key]:raw});
  }
  const numbers = {step:12,handle:1,stamp:1,returns:3,returnTime:3,rejectedSix:3,study:2,studyTime:5,opened:3,proof:3,alcoves:3,safe:2,louvers:3,steamTime:6,railTime:12,threatTime:12,protect:5,catches:1000000,angle:1,faces:3,prints:3,divertTime:8,thawTime:5,mayaTime:20,tray:2} as const;
  const continuous = new Set<string>(['handle','stamp','returnTime','rejectedSix','studyTime','steamTime','railTime','threatTime','protect','divertTime','thawTime','mayaTime']);
  for(const [key,max] of Object.entries(numbers) as [keyof typeof numbers,number][]){
    const n=v[key];
    if(typeof n==='number'&&Number.isFinite(n))s[key]=Math.max(0,Math.min(max,continuous.has(key)?n:Math.floor(n)));
  }
  if(v.flow==='left'||v.flow==='right'||v.flow==='shut')s.flow=v.flow;
  if(v.route==='rail'||v.route==='steam')s.route=v.route;
  if(v.proofRoute==='rail'||v.proofRoute==='steam')s.proofRoute=v.proofRoute;
  if(v.choice==='witness'||v.choice==='escort')s.choice=v.choice;
  if(Array.isArray(v.history))s.history=v.history.filter(isCopy).slice(-45);
  return s;
}

export function gate(s:IceState,id:IceDoor){
  switch(id){
    case 'moldDoor84':return s.step>=1;
    case 'valveDoor84':return s.step>=3;
    case 'railDoor84':return s.step>=12||!!(s.opened&1);
    case 'steamDoor84':return s.step>=12||!!(s.opened&2);
    case 'railStock84':return s.step>=12||!!(s.proof&1);
    case 'steamStock84':return s.step>=12||!!(s.proof&2);
    case 'recordDoor84':return s.step>=8;
    case 'yardDoor84':return s.step>=9;
  }
}
export const ending=(s:IceState)=>s.step===12?line(s.choice==='witness'?'endWitness':'endEscort'):'';
export function objective(s:IceState,room?:string){
  let site:Site;
  switch(s.step){
    case 0:site=s.entered&&room!=='loading'?'intakeDesk':'entry';break;
    case 1:site='moldDesk';break;
    case 2:site='returns';break;
    case 3:site='branch';break;
    case 4:site=s.route==='rail'?'trolley':s.route==='steam'?'louvers':'branch';break;
    case 5:site=s.route==='rail'?(s.wedge?(s.alcoves===3?'railProof':s.alcoves&1?'alcoveB':'alcoveA'):'trolley'):s.louvers===3?'steamProof':'louvers';break;
    case 6:site='inspection';break;
    case 7:site='block';break;
    case 8:site='glass';break;
    case 9:site=s.diverted?'yardGrate':'yardValve';break;
    case 10:site='latch';break;
    case 11:site=s.choice==='escort'?(s.tray===1?'dockTray':'handoff'):'report';break;
    default:site=!(s.proof&1)?'railProof':!(s.proof&2)?'steamProof':'yardLink';
  }
  return {...point(site),title:s.step===12?line('done'):line(('m'+(s.step+1)) as Copy),
    detail:s.step===12?line('done'):line(('h'+(s.step+1)) as Copy)};
}
export function available(s:IceState,id:Site){
  switch(id){
    case 'entry':return !(s.step===11&&s.choice==='escort'&&s.tray===1);
    case 'dockTray':return s.step===11&&s.choice==='escort'&&s.tray===1;
    case 'back':return s.entered;
    case 'intakeDesk':return s.entered&&s.step===0;
    case 'yardLink':return s.shortcut;
    case 'moldDesk':return s.step===1;
    case 'returns':return s.step===2;
    case 'branch':return s.step>=3;
    case 'trolley':case 'alcoveA':case 'alcoveB':case 'railProof':return s.step>=4&&gate(s,'railDoor84');
    case 'louvers':case 'steamProof':return s.step>=4&&gate(s,'steamDoor84');
    case 'inspection':return s.step===6;
    case 'block':return s.step===7;
    case 'glass':return s.step===8;
    case 'yardValve':case 'yardGrate':return s.step===9;
    case 'shortcut':return s.step>=9;
    case 'latch':return s.step===10;
    case 'report':case 'handoff':return s.step===11||s.step===12;
  }
}
const flows=['left','right','shut'] as const;
export const flowCue=(s:IceState):Copy=>s.flow==='left'?'leftTeeth':s.flow==='right'?'rightTeeth':'offTeeth';
export const steamClear = (s:IceState) => s.louvers===3&&s.steamTime>=2&&s.steamTime<4.8;
export const mayaReady = (s:IceState,explore:boolean) => s.mayaTime>=2&&(explore||s.mayaTime<5.6);
export function choices(s:IceState,id:Site):Copy[]{
  switch(id){
    case 'entry':return [s.slip?'enter':'findSlip'];
    case 'intakeDesk':return ['matchTag','mismatchTag'];
    case 'moldDesk':return [...flows,...(s.freed?['copyStamp'] as const:['testHandle'] as const)];
    case 'returns':return s.returns===0?['sendBlank']:s.returns===2?['sendStamped']:[];
    case 'branch':return s.step===3?[...flows,'watch','cut']:[...flows,'routeRail','routeSteam'];
    case 'trolley':return [!s.pushed?'push':s.wedge?'remove':'wedge'];
    case 'railProof':return ['chip'];
    case 'louvers':return [...(!(s.louvers&1)?['first'] as const:[]),...(!(s.louvers&2)?['second'] as const:[]),s.steamCold?'roofCold':'floorCold'];
    case 'steamProof':return ['readSteam'];
    case 'inspection':return s.stamped?['slide']:s.compared?['stampRight','stampWrong']:['stampCompare'];
    case 'block':return ['turnBlock',...flows,s.angle===1?'copyHand':'copyBlockStamp'];
    case 'glass':return !s.clipped?['clip']:!s.aligned?['align']:['inside','outside'];
    case 'yardValve':return ['decoy'];
    case 'yardGrate':return ['cover'];
    case 'latch':return s.flow!=='shut'?['shut']:s.thawTime<1.7?['thaw']:s.mayaTime===0?['invite']:['raise','invite'];
    case 'report':return s.step===12?[]:s.choice!=='witness'?['witness']:s.posted?['sign']:['post'];
    case 'handoff':return s.step===12?[]:s.choice!=='escort'?['escort']:!s.given?['give']:s.tray===0?['takeTray']:s.tray===2?['seeLeave']:[];
    default:return [];
  }
}
export type Result={msg?:Copy;changed?:boolean;close?:boolean;travel?:'ice'|'dock'|'yard'|'shelter';clue?:Copy;seen?:'maya'|'foreman'|'clerk';learn?:boolean;sound?:boolean};
const say=(msg:Copy,close=false):Result=>({msg,changed:true,close});
function advance(s:IceState,msg:Copy,clue?:Copy):Result{s.step++;return {...say(msg,true),clue};}
export function record(s:IceState,id:Copy){
  if(s.history[s.history.length-1]!==id){s.history.push(id);if(s.history.length>45)s.history.shift();}
}
function pick(s:IceState,k:Copy){
  if(!flows.includes(k as Flow))return false;
  s.flow=k as Flow;return true;
}
function makeRoute(s:IceState,k:Copy):Result{
  s.route=k==='routeRail'?'rail':'steam';
  s.flow=s.route==='rail'?'left':'right';s.opened|=s.route==='rail'?1:2;
  s.threatTime=0;
  return say(s.route==='rail'?'railOpen':'steamOpen',true);
}
function takeProof(s:IceState,route:'rail'|'steam'):Result{
  const bit=route==='rail'?1:2,msg=route==='rail'?'foundRail':'foundSteam',clue=route==='rail'?'railClue':'steamClue';
  const fresh=!(s.proof&bit);s.proof|=bit;
  if(s.step===5){s.proofRoute=route;return advance(s,msg,clue);}
  return {...say(msg,true),clue:fresh?clue:undefined};
}
export function act(s:IceState,id:Site,key:Copy,explore:boolean):Result{
  if(!available(s,id))return {};
  if(key==='use'){
    switch(id){
      case 'back':return {travel:'dock'};
      case 'yardLink':return {travel:'yard'};
      case 'shortcut':
        if(s.shortcut)return {travel:'ice'};
        s.shortcut=true;return say('shortcutOpened',true);
      case 'dockTray':s.tray=2;return say('trayBack',true);
      case 'alcoveA':case 'alcoveB':
        s.safe=id==='alcoveA'?1:2;s.alcoves|=s.safe;s.protect=2.5;
        return say('shelter',true);
      case 'report':case 'handoff':return say(s.choice==='witness'?'endWitness':'endEscort',true);
      default:return {};
    }
  }
  if(!choices(s,id).includes(key))return {};
  switch(id){
    case 'entry':
      if(key==='findSlip'){s.slip=true;return {...say('wetPrint'),seen:'maya'};}
      s.entered=true;return {travel:s.step===11&&s.tray===2&&s.shortcut?'yard':'ice',changed:true};
    case 'intakeDesk':return key==='matchTag'?advance(s,'welcomed'):say('badTag');
    case 'moldDesk':
      if(pick(s,key))return say(flowCue(s));
      if(key==='testHandle'){
        if(s.handle>.22)return say('stillFrozen');
        s.freed=true;return say('loosened');
      }
      return s.stamp>=.65&&s.freed?advance(s,'trainingCopy'):say('softStamp');
    case 'returns':
      if(key==='sendBlank'){s.returns=1;s.returnTime=0;return {changed:true};}
      s.returns=3;return {...advance(s,'accepted'),seen:'clerk'};
    case 'branch':
      if(pick(s,key))return say(flowCue(s));
      if(key==='watch'){s.study=1;s.studyTime=0;if(s.flow==='shut')s.flow='left';return {...say('waitHook'),sound:true};}
      if(key==='cut'){
        if(s.study!==1||s.studyTime<2.4)return say('mustWatch');
        s.study=2;s.flow='shut';return {...advance(s,'stopHook'),seen:'foreman',learn:true};
      }
      return makeRoute(s,key);
    case 'trolley':
      if(key==='push'){s.pushed=true;return {changed:true};}
      s.wedge=key==='wedge';
      if(!s.wedge){s.railTime=0;s.protect=2;return {...say('railOpen',true),sound:true};}
      s.railTime=Math.min(s.railTime,3.05);if(s.step===4){s.route='rail';return advance(s,'cutRail');}
      return say('cutRail',true);
    case 'railProof':
      return s.alcoves===3&&s.wedge?takeProof(s,'rail'):say('useAlcoves');
    case 'louvers':
      if(key==='floorCold'||key==='roofCold'){
        s.steamCold=key==='floorCold';s.threatTime=0;
        return {...say(s.steamCold?'steamFloor':'steamRoof'),sound:s.steamCold};
      }
      s.louvers|=key==='first'?1:2;
      if(s.louvers===3&&s.step===4){s.route='steam';return advance(s,'steamRoof');}
      return {changed:true};
    case 'steamProof':
      return steamClear(s)?takeProof(s,'steam'):say('waitSteam');
    case 'inspection':
      if(key==='stampCompare'){s.compared=true;return say(s.proofRoute==='rail'?'foundRail':'foundSteam');}
      if(key==='stampWrong'){s.rejectedSix=2.8;return {...say('wrongBlock'),seen:'clerk'};}
      if(key==='stampRight'){s.stamped=true;s.rejectedSix=0;return say('acceptedSix');}
      s.flow='shut';s.stamp=1;return advance(s,'acceptedSix');
    case 'block':
      if(key==='turnBlock'){s.angle=1-s.angle;s.faces|=1<<s.angle;return s.angle?{...say('mayaKnock'),seen:'maya',sound:true}:{changed:true};}
      if(pick(s,key))return say(flowCue(s));
      if(key==='copyHand'){
        if(s.flow!=='left'||s.stamp<.62)return say('thawingHand');
        s.prints|=1;
      }else{
        if(s.faces!==3)return say('wrongFace');s.prints|=2;
      }
      if(s.prints===3)return advance(s,'savedBoth');
      return say(key==='copyHand'?'savedHand':'copyBlockStamp');
    case 'glass':
      if(key==='clip'){s.clipped=true;return {changed:true};}
      if(key==='align'){s.aligned=true;return {changed:true};}
      if(key==='outside')return say('handAngle');
      return advance(s,'proven','proof');
    case 'yardValve':
      if(!s.diverted){s.diverted=true;s.divertTime=0;s.flow='right';}
      return {...say('diverting',true),sound:true};
    case 'yardGrate':
      if(!s.diverted||s.divertTime<2.9)return say('diverting');
      s.isolated=true;return advance(s,'isolate');
    case 'latch':
      if(key==='shut'){s.flow='shut';return say('closedFirst');}
      if(key==='thaw')return say('closedFirst');
      if(key==='invite'){s.mayaTime=.01;return {...say('waitingMaya'),sound:true};}
      if(!mayaReady(s,explore))return say(s.mayaTime>=5.6?'missed':'waitingMaya');
      return advance(s,'ajar');
    case 'report':
      if(key==='witness'){s.choice='witness';return {changed:true};}
      if(key==='post'){s.posted=true;return {...say('knockBoard'),sound:true};}
      return advance(s,'endWitness','witnessClue');
    case 'handoff':
      if(key==='escort'){s.choice='escort';return {changed:true};}
      if(key==='give'){s.given=true;return say('waitingMaya');}
      if(key==='takeTray'){
        s.tray=1;s.shortcut=true;
        return say('dockTray',true);
      }
      return advance(s,'endEscort','escortClue');
    default:return {};
  }
}

const lerp=(a:number,b:number,t:number)=>a+(b-a)*Math.min(1,Math.max(0,t));
export function hook(s:IceState,room:string){
  switch(room){
    case 'valve84':
      if(!s.study)return null;
      return {x:s.study===2?studyTrack.gap+.17:lerp(studyTrack.start,studyTrack.gap+.17,(s.studyTime-.9)/1.5),
        z:studyTrack.z,warning:s.study===1&&s.studyTime<.9,stopped:s.study===2};
    case 'rail84':{
      const cap=s.wedge?railTrack.gap+.2:railTrack.end,p=(s.railTime-1.85)/3.4;
      return {x:lerp(railTrack.start,cap,p),z:railTrack.z,warning:s.railTime<1.85,stopped:s.wedge&&p>=1};
    }
    case 'steam84':
      if(!s.steamCold)return null;
      return {x:lerp(steamTrack.start,steamTrack.end,(s.threatTime-1.85)/3.35),z:steamTrack.z,warning:s.threatTime<1.85,stopped:false};
    case 'yard84':
      if(s.step<9)return null;
      return {x:s.diverted?lerp(yardTrack.gap,yardTrack.end,s.divertTime/2.9):yardTrack.gap,z:yardTrack.z,
        warning:s.diverted&&s.divertTime<.7,stopped:s.isolated||s.divertTime>=2.9};
    default:return null;
  }
}
export function safeSite(s:IceState,room:string):Site {
  return room==='steam84'?'louvers':s.safe===2?'alcoveB':'alcoveA';
}
function distance(p:Position,q:Position){return Math.hypot(p.x-q.x,p.z-q.z);}
export function tick(s:IceState,room:string,p:Position,dt:number,explore:boolean,panel:boolean):Result|null{
  if(dt<=0)return null;
  if(room==='mold84'){
    if(s.step===1){
      s.handle=lerp(0,1,s.handle+(s.flow==='left'?.93:-.72)*dt);
      s.stamp=lerp(0,1,s.stamp+(s.flow==='right'?1.08:-.42)*dt);
    }
    if(s.step===2&&s.returns===1){
      const was=s.returnTime;s.returnTime+=dt;
      if(s.returnTime>=2.3){s.returns=2;return say('rejected');}
      if(was<.44&&s.returnTime>=.44)return {...say('barePrints'),seen:'clerk'};
    }
  }
  if(room==='valve84'&&s.study===1){
    const was=s.studyTime;s.studyTime=Math.min(5,s.studyTime+dt);
    if(was<2.4&&s.studyTime>=2.4)return {seen:'foreman'};
  }
  if(room==='stock84'){
    s.rejectedSix=Math.max(0,s.rejectedSix-dt);
    if(s.step===7)s.stamp=lerp(0,1,s.stamp+(s.flow==='left'?1.1:-.78)*dt);
  }
  if(room==='yard84'){
    if(s.diverted)s.divertTime=Math.min(8,s.divertTime+dt);
    if(s.step===10){
      if(s.flow==='shut')s.thawTime=Math.min(5,s.thawTime+dt);
      if(s.mayaTime>0)s.mayaTime=Math.min(20,s.mayaTime+dt);
    }
  }
  if(room!=='rail84'&&room!=='steam84')return null;
  if(room==='rail84')s.railTime=s.wedge?Math.min(7,s.railTime+dt):(s.railTime+dt)%8.4;
  if(room==='steam84'){
    s.steamTime=(s.steamTime+dt)%6;
    if(s.steamCold)s.threatTime=(s.threatTime+dt)%8.4;
  }
  if(panel||s.step>=12)return null;
  s.protect=Math.max(0,s.protect-dt);
  if(room==='rail84'){
    for(const [id,n] of [['alcoveA',1],['alcoveB',2]] as const){
      if(distance(p,sites[id])<1.22&&(!(s.alcoves&n)||s.safe!==n)){
        s.alcoves|=n;s.safe=n;return {changed:true};
      }
    }
    if(distance(p,sites.alcoveA)<1.5||distance(p,sites.alcoveB)<1.5)return null;
  }
  if(room==='steam84'&&distance(p,sites.louvers)<1.4)return null;
  const h=hook(s,room);
  if(!h||h.warning||s.protect>0||distance(p,h)>(explore?.78:1.32))return null;
  s.catches++;s.protect=4.1;
  return {...say('caught',true),travel:'shelter',seen:'foreman',sound:true};
}
export const roomLabel=(id:string)=>iceRooms.find(r=>r.id===id)?.name;
