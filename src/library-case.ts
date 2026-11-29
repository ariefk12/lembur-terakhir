import {foldHomes,foldup,monitorHomes,point,porchTables,sites,type LibraryDoor,type Site} from './library-layout';
import {isCopy,line,type Copy} from './library-script';

type Route=''|'stacks'|'porch';
type Ending=''|'shared'|'nala';
export type Position={x:number;z:number};
const turnSites=['lesson',...porchTables,'question','publicTable'] as const;
type TurnSite=typeof turnSites[number];
const safeSites=['practice','lesson','nookNear','nookFar',...porchTables,'lastDesk','publicTable'] as const;
type SafeSite=typeof safeSites[number];
const indexLines=['line1','line2','line3'] as const;
const rackActions=['rackLeft','rackMiddle','rackRight'] as const;
const pieces=['none','bird','window','kite'] as const;
const tablePieces=['window','bird','kite'] as const;
const slotActions=['slot1','slot2','slot3'] as const;
export const pieceName=(index:number)=>pieces[index]??'none';

export function newLibrary(){
  return {
    step:0,inspected:false,entered:false,matched:false,open:false,page:0,row:1,markerPage:-1,markerRow:0,closedPractice:false,
    study:0,studyTime:0,turnSite:'' as TurnSite|'',turnTime:0,monitorSite:'' as TurnSite|'',monitorTime:0,
    route:'' as Route,opened:0,evidence:0,rack:0,nooks:0,guide:false,tables:0,tableImages:0,
    bindings:0,flipped:false,picture:[0,0,0],safe:'' as SafeSite|'',crossing:false,shortcut:false,
    choice:'' as Ending,sharedRead:false,reply:0,tucked:false,catches:0,protect:0,history:[] as Copy[],
  };
}
export type LibraryState=ReturnType<typeof newLibrary>;
export function readLibrary(value:unknown):LibraryState{
  const s=newLibrary();
  if(!value||typeof value!=='object')return s;
  const v=value as Partial<LibraryState>;
  for(const key of Object.keys(s) as (keyof LibraryState)[]){
    const initial=s[key],raw=v[key];
    if(typeof initial==='boolean'&&typeof raw==='boolean')Object.assign(s,{[key]:raw});
  }
  const ints={step:[0,12],page:[0,3],row:[1,3],markerPage:[-1,3],markerRow:[0,3],study:[0,3],opened:[0,3],
    evidence:[0,3],rack:[0,2],nooks:[0,3],tables:[0,7],tableImages:[0,7],bindings:[0,3],reply:[0,3],catches:[0,1000000]};
  for(const [key,[min,max]] of Object.entries(ints) as [keyof typeof ints,[number,number]][]){
    const n=v[key];if(typeof n==='number'&&Number.isFinite(n))s[key]=Math.max(min,Math.min(max,Math.floor(n)));
  }
  for(const [key,max] of [['studyTime',5],['turnTime',12],['monitorTime',12],['protect',5]] as const){
    const n=v[key];if(typeof n==='number'&&Number.isFinite(n))s[key]=Math.max(0,Math.min(max,n));
  }
  if(v.route==='stacks'||v.route==='porch')s.route=v.route;
  if(v.choice==='shared'||v.choice==='nala')s.choice=v.choice;
  if(v.turnSite&&turnSites.includes(v.turnSite))s.turnSite=v.turnSite;
  if(v.monitorSite&&turnSites.includes(v.monitorSite))s.monitorSite=v.monitorSite;
  if(v.safe&&safeSites.includes(v.safe))s.safe=v.safe;
  if(Array.isArray(v.picture)&&v.picture.length===3&&v.picture.every(n=>Number.isInteger(n)&&n>=0&&n<=3)){
    const used=new Set<number>();
    s.picture=v.picture.map(n=>{if(used.has(n))return 0;if(n)used.add(n);return n;});
  }
  if(Array.isArray(v.history))s.history=v.history.filter(isCopy).slice(-52);
  return s;
}

export function gate(s:LibraryState,id:LibraryDoor){
  switch(id){
    case 'coversDoor85':return s.step>=1;
    case 'boothDoor85':return s.step>=3;
    case 'stacksDoor85':return s.step>=12||!!(s.opened&1);
    case 'porchDoor85':return s.step>=12||!!(s.opened&2);
    case 'stacksBind85':return s.step>=12||!!(s.evidence&1);
    case 'porchBind85':return s.step>=12||!!(s.evidence&2);
    case 'picturesDoor85':return s.step>=7;
    case 'terraceDoor85':return s.step>=10||s.crossing;
  }
}
export const ending=(s:LibraryState)=>s.step===12?line(s.choice==='shared'?'endShared':'endPrivate'):'';
export function objective(s:LibraryState,room?:string){
  let site:Site;
  switch(s.step){
    case 0:site=s.entered&&room!=='clinic'?'van':'entry';break;
    case 1:case 2:site='practice';break;
    case 3:site='lesson';break;
    case 4:site=s.route==='stacks'?'wheel':s.route==='porch'?'tableA':'lesson';break;
    case 5:site=s.route==='stacks'?(s.rack!==2?'wheel':s.nooks===3?'catalog':s.nooks&1?'nookFar':'nookNear'):
      s.tables===7?'porchProof':porchTables[s.tables&1?(s.tables&2?2:1):0];break;
    case 6:site='binding';break;
    case 7:site='pocket';break;
    case 8:site='question';break;
    case 9:site=s.crossing?'shortcut':'lastDesk';break;
    case 10:site='choice';break;
    case 11:site=s.choice==='shared'?'publicTable':'bench';break;
    default:site=!(s.evidence&1)?'catalog':!(s.evidence&2)?'porchProof':'garageShortcut';
  }
  const title=s.step===12?line(s.evidence===3?'allProof':'complete'):line(('m'+(s.step+1)) as Copy);
  const detail=s.step===12?line(s.evidence===3?'allProof':'completeDetail'):line(('h'+(s.step+1)) as Copy);
  return {...point(site),site,title,detail};
}
export function nextHint(s:LibraryState):Copy{
  switch(s.step){
    case 0:return s.entered?(s.matched?'unlockGlove':'matchSeal'):s.inspected?'enter':'inspect';
    case 1:return !s.open?'open':s.markerPage===s.page?'shut':'clip';
    case 2:return !s.open?'open':s.study===0?'watch':'shut';
    case 3:return s.turnSite?'listen':'readLine';
    case 4:return s.route==='stacks'?'rackRight':s.route==='porch'?'setGuide':'stackRoute';
    case 5:
      if(s.route==='stacks')return s.rack!==2?'rackRight':s.nooks!==3?(s.open?'shut':s.nooks&1?'nookFar':'nookNear'):s.open?'getCatalog':'open';
      if(s.tables===7)return 'collectCopy';
      return s.turnSite?'listen':tablePieces[s.tables&1?s.tables&2?2:1:0];
    case 6:return !(s.bindings&1)?'firstCover':!(s.bindings&2)?'otherCover':s.flipped?'pickBlank':'turnLeaf';
    case 7:return s.picture.every((n,i)=>n===[2,1,3][i])?'fitPicture':'h8';
    case 8:return s.markerPage!==2||s.markerRow!==2?(s.row===2?'clip':'line2'):'listen';
    case 9:return s.crossing?'shortcut':s.safe!=='lastDesk'?'markDesk':'shut';
    case 10:return 'h11';
    case 11:return s.choice==='shared'?(s.sharedRead?'leaveOpen':s.turnSite?'listen':'readLine'):s.tucked?'placeBench':s.reply?'tuckReply':'h12';
    default:return 'completeDetail';
  }
}
export function available(s:LibraryState,id:Site){
  switch(id){
    case 'entry':return true;
    case 'exit':return s.entered;
    case 'van':return s.entered&&s.step===0;
    case 'garageShortcut':return s.shortcut;
    case 'practice':return s.step===1||s.step===2;
    case 'lesson':return s.step>=3;
    case 'wheel':case 'nookNear':case 'nookFar':case 'catalog':return gate(s,'stacksDoor85');
    case 'tableA':case 'tableB':case 'tableC':case 'porchProof':return gate(s,'porchDoor85');
    case 'binding':return s.step===6;
    case 'pocket':return s.step===7;
    case 'question':return s.step===8;
    case 'lastDesk':return s.step===9;
    case 'shortcut':return s.step>=9;
    case 'choice':return s.step===10||s.step===11;
    case 'publicTable':case 'bench':return s.step===12||s.step===11&&(id==='publicTable'&&s.choice==='shared'||id==='bench'&&s.choice==='nala');
  }
}
export function portableChoices(s:LibraryState):Copy[]{
  if(!s.entered||s.step<1||s.step===12&&s.evidence===3)return [];
  if(!s.open)return ['open'];
  return [ ...(s.markerPage===s.page&&s.markerRow===s.row?[]:['clip'] as const),'shut'];
}
export function choices(s:LibraryState,id:Site):Copy[]{
  switch(id){
    case 'entry':return [s.inspected?'enter':'inspect'];
    case 'van':return s.matched?['unlockGlove']:['matchSeal','wrongSeal'];
    case 'practice':
      return s.open?(s.step===1?[...indexLines,'clip','shut']:[...(s.study===0?['watch'] as const:[]),'shut']):['open'];
    case 'lesson':return s.step===3?['readLine','listen']:['stackRoute','porchRoute'];
    case 'wheel':return [...rackActions];
    case 'catalog':return ['getCatalog'];
    case 'tableA':case 'tableB':case 'tableC':{
      if(!s.guide)return id==='tableA'?['setGuide']:[];
      const bit=1<<porchTables.indexOf(id);
      return s.tables&bit?[]:s.tableImages&bit?['readLine','listen']:[...tablePieces];
    }
    case 'porchProof':return ['collectCopy'];
    case 'binding':return ['firstCover','otherCover',...(s.bindings===3?['turnLeaf'] as const:[]),...(s.flipped?['pickBlank','pickPrinted'] as const:[])];
    case 'pocket':return [...slotActions,'resetPicture','fitPicture'];
    case 'question':return s.open?[...indexLines,'clip','listen']:['open'];
    case 'lastDesk':return s.safe==='lastDesk'?(s.open?['shut']:[]):['markDesk'];
    case 'choice':return ['common','private'];
    case 'publicTable':return s.step===12?[]:s.sharedRead?['leaveOpen']:['readLine','listen'];
    case 'bench':return s.step===12?[]:s.tucked?['placeBench']:s.reply?['tuckReply',...tablePieces]:[...tablePieces];
    default:return [];
  }
}

export type Result={msg?:Copy;changed?:boolean;close?:boolean;travel?:'garage'|'clinic'|'terrace'|'shelter';clue?:Copy;
  seen?:'ratna'|'fold'|'warden';learn?:boolean;audio?:'turn'|'paper'|'catch'|'stamp';voice?:Copy};
const say=(msg:Copy,close=false):Result=>({msg,changed:true,close});
function advance(s:LibraryState,msg:Copy,clue?:Copy,close=true):Result{s.step++;return {...say(msg,close),clue};}
export function record(s:LibraryState,id:Copy){if(s.history[s.history.length-1]!==id)s.history=[...s.history.slice(-51),id];}
function openBook(s:LibraryState){
  s.open=true;
  if(s.markerPage===s.page)s.row=s.markerRow||1;
  if(s.step===1&&s.closedPractice&&s.markerPage===s.page)return advance(s,'marked',undefined,false);
  return say('openCue');
}
function shutBook(s:LibraryState){
  s.open=false;
  if(s.step===1&&s.markerPage===s.page){s.closedPractice=true;return say('closeTest');}
  if(s.step===2&&s.study===1){
    if(s.studyTime>=1.85){s.study=2;s.studyTime=0;return say('shutCue');}
    s.study=0;s.studyTime=0;return say('waitFigure');
  }
  if(s.step===9&&s.safe==='lastDesk'&&!s.crossing){s.crossing=true;return say('closedRoute',true);}
  return say('shutCue');
}
export function portable(s:LibraryState,key:Copy):Result{
  if(!portableChoices(s).includes(key))return {};
  if(key==='open')return openBook(s);
  if(key==='shut')return shutBook(s);
  s.markerPage=s.page;s.markerRow=s.row;return {...say('holdPage'),audio:'paper'};
}
function pickLine(s:LibraryState,key:Copy):Result{
  s.row=indexLines.indexOf(key as typeof indexLines[number])+1;
  return {changed:true};
}
function startTurn(s:LibraryState,id:TurnSite):Result{
  s.open=true;
  if(s.turnSite===id&&s.turnTime<5.55){
    s.monitorSite=id;s.monitorTime=0;
    return {...say('wardenWarn'),audio:'stamp'};
  }
  s.turnSite=id;s.turnTime=.001;
  return {...say('storyLine'),voice:'storyLine',audio:'turn'};
}
export function turnReady(s:LibraryState,explore:boolean){
  return !!s.turnSite&&s.turnTime>=1.35&&(explore||s.turnTime<5.55);
}
function listenTurn(s:LibraryState,id:TurnSite,explore:boolean):Result|null{
  if(s.turnSite!==id||!turnReady(s,explore))return say(s.turnTime>=5.55?'lateCue':'listenEarly');
  s.turnSite='';s.turnTime=0;s.monitorSite='';s.monitorTime=0;
  return null;
}
function routeProof(s:LibraryState,route:Exclude<Route,''>):Result{
  const r=route==='stacks',bit=r?1:2,msg=r?'gotCatalog':'gotPorch',clue=r?'stackClue':'porchClue';
  const fresh=!(s.evidence&bit);s.evidence|=bit;s.open=false;
  if(s.step===5){s.route=route;return advance(s,msg,clue);}
  return {...say(msg,true),clue:fresh?clue:undefined};
}
function clearTurn(s:LibraryState){s.turnSite='';s.turnTime=0;s.monitorSite='';s.monitorTime=0;}

export function act(s:LibraryState,id:Site,key:Copy,explore:boolean):Result{
  if(!available(s,id))return {};
  if(key==='use'){
    switch(id){
      case 'exit':s.open=false;return {travel:'clinic'};
      case 'garageShortcut':s.open=false;return {travel:'terrace'};
      case 'shortcut':
        if(s.shortcut)return {travel:'garage'};
        if(!s.crossing)return say('h10');
        s.shortcut=true;return advance(s,'shortcutOpened');
      case 'lastDesk':
        if(s.safe==='lastDesk'&&!s.open&&!s.crossing){s.crossing=true;return say('closedRoute',true);}
        return say('nearDesk');
      case 'nookNear':case 'nookFar':
        s.nooks|=id==='nookNear'?1:2;s.safe=id;return say('sheltered',true);
      case 'publicTable':case 'bench':return say(s.choice==='shared'?'endShared':'endPrivate');
      case 'tableA':case 'tableB':case 'tableC':return say(s.guide?'tableDone':'waitPrevious');
      default:return {};
    }
  }
  if(!choices(s,id).includes(key))return {};
  switch(id){
    case 'entry':
      if(key==='inspect'){s.inspected=true;return {...say('paperMessage'),audio:'paper'};}
      s.entered=true;return {travel:'garage'};
    case 'van':
      if(key==='wrongSeal')return say('wrongVan');
      if(key==='matchSeal'){s.matched=true;return say('matched');}
      s.safe='practice';return advance(s,'welcome');
    case 'practice':
      if(key==='watch'){s.study=1;s.studyTime=0;return {...say('foldCue'),seen:'fold',audio:'paper'};}
      if(indexLines.includes(key as typeof indexLines[number]))return pickLine(s,key);
      return portable(s,key);
    case 'lesson':
      if(key==='stackRoute'||key==='porchRoute'){
        s.route=key==='stackRoute'?'stacks':'porch';s.opened|=s.route==='stacks'?1:2;
        return say(s.route==='stacks'?'stackOpen':'porchOpen',true);
      }
      s.safe='lesson';
      if(key==='readLine')return startTurn(s,id);
      return listenTurn(s,id,explore)??{...advance(s,'ratnaLine',undefined,false),seen:'ratna',voice:'ratnaLine'};
    case 'wheel':
      s.rack=rackActions.indexOf(key as typeof rackActions[number]);
      if(s.rack!==2)return say('railWrong');
      if(s.step===4){s.route='stacks';return advance(s,'railClear');}
      return say('railClear',true);
    case 'catalog':
      if(s.rack!==2||s.nooks!==3)return say('needNooks');
      return s.open?routeProof(s,'stacks'):say('needOpen');
    case 'tableA':case 'tableB':case 'tableC':{
      const index=porchTables.indexOf(id),bit=1<<index;
      if(key==='setGuide'){
        s.guide=true;s.safe='tableA';
        if(s.step===4){s.route='porch';return advance(s,'guidePlaced',undefined,false);}
        return say('guidePlaced');
      }
      if(index>0&&!(s.tables&(1<<(index-1))))return say('waitPrevious');
      if(key==='readLine')return startTurn(s,id);
      if(key==='listen'){
        const failed=listenTurn(s,id,explore);if(failed)return failed;
        s.tables|=bit;s.safe=id;s.open=false;
        return {...say(s.tables===7?'porchReady':'tableDone',true),seen:'ratna',voice:'ratnaLine'};
      }
      if(key!==tablePieces[index])return say('wrongImage');
      s.tableImages|=bit;return say('matchedImage');
    }
    case 'porchProof':return s.tables===7?routeProof(s,'porch'):say('waitPrevious');
    case 'binding':
      if(key==='firstCover'||key==='otherCover'){s.bindings|=key==='firstCover'?1:2;return say(key==='firstCover'?'threeHoles':'freshGlue');}
      if(key==='turnLeaf'){s.flipped=true;return {...say('glueUnder'),audio:'paper'};}
      if(key==='pickPrinted')return say('wrongLeaf');
      s.page=1;s.row=1;s.open=true;return advance(s,'authentic','originClue');
    case 'pocket':
      if(key==='resetPicture'){s.picture=[0,0,0];return {changed:true};}
      if(key==='fitPicture'){
        if(s.picture[0]!==2||s.picture[1]!==1||s.picture[2]!==3)return say('pictureWrong');
        s.page=2;s.row=1;s.open=true;return advance(s,'pictureFit');
      }
      {
        const slot=slotActions.indexOf(key as typeof slotActions[number]),old=s.picture[slot],next=old%3+1,other=s.picture.indexOf(next);
        if(other!==-1&&other!==slot)s.picture[other]=old;
        s.picture[slot]=next;return {changed:true};
      }
    case 'question':
      if(indexLines.includes(key as typeof indexLines[number]))return pickLine(s,key);
      if(key==='open'||key==='clip')return portable(s,key);
      if(s.markerPage!==2||s.markerRow!==2||s.row!==2)return say('lastWrong');
      if(s.turnSite!==id){s.turnSite=id;s.turnTime=.001;return {...say('listenEarly'),audio:'turn'};}
      if(!turnReady(s,explore)){
        if(s.turnTime>=5.55)s.turnTime=.001;return say('listenEarly');
      }
      clearTurn(s);return {...advance(s,'lastLine'),voice:'lastLine',seen:'ratna'};
    case 'lastDesk':
      if(key==='shut')return shutBook(s);
      s.safe='lastDesk';if(!s.open)s.crossing=true;return say('nearDesk',s.crossing);
    case 'choice':
      s.choice=key==='common'?'shared':'nala';s.page=3;s.row=1;s.open=false;clearTurn(s);
      if(s.step===10)return advance(s,s.choice==='shared'?'sharedReady':'personalReady');
      return say(s.choice==='shared'?'sharedReady':'personalReady',true);
    case 'publicTable':
      s.safe='publicTable';
      if(key==='readLine')return startTurn(s,id);
      if(key==='listen'){
        const failed=listenTurn(s,id,explore);if(failed)return failed;
        s.sharedRead=true;return {...say('lastShared'),seen:'ratna',voice:'lastShared'};
      }
      return {...advance(s,'endShared','sharedClue'),seen:'ratna'};
    case 'bench':
      if(key==='tuckReply'){s.tucked=true;s.open=false;return say('replyTucked');}
      if(key==='placeBench')return advance(s,'endPrivate','nalaClue');
      s.reply=pieces.indexOf(key as typeof pieces[number]);return say('replyDrawn');
    default:return {};
  }
}

export function safeSite(s:LibraryState,room:string):Site{
  if(s.safe&&sites[s.safe].room===room)return s.safe;
  switch(room){
    case 'stacks85':return 'nookNear';
    case 'porch85':return 'tableA';
    case 'pictures85':return 'lastDesk';
    case 'terrace85':return 'publicTable';
    case 'covers85':return 'practice';
    default:return 'lesson';
  }
}
export const monitorWarning=(s:LibraryState,room:string)=>!!s.monitorSite&&sites[s.monitorSite].room===room&&s.monitorTime<1.9;
const distance=(a:Position,b:Position)=>Math.hypot(a.x-b.x,a.z-b.z);
export type CreatureMotion={room:string;fold:Position;monitor:Position};
export const newMotion=():CreatureMotion=>({room:'',fold:{x:0,z:0},monitor:{x:0,z:0}});
export function syncMotion(s:LibraryState,motion:CreatureMotion,room:string){
  if(room===motion.room)return;
  motion.room=room;
  const f=foldHomes[room as keyof typeof foldHomes]??foldup,m=monitorHomes[room as keyof typeof monitorHomes]??sites.lesson;
  Object.assign(motion.fold,f);Object.assign(motion.monitor,m);
  if(s.monitorSite&&sites[s.monitorSite].room!==room){s.monitorSite='';s.monitorTime=0;}
}
export function tick(s:LibraryState,motion:CreatureMotion,room:string,p:Position,dt:number,explore:boolean,panel:boolean,
  move:(actor:'fold'|'monitor',target:Position,speed:number)=>void):Result|null{
  if(dt<=0||s.step===12&&s.evidence===3)return null;
  syncMotion(s,motion,room);
  if(s.turnSite&&sites[s.turnSite].room===room){
    const was=s.turnTime;s.turnTime=Math.min(12,s.turnTime+dt);
    if(was<1.35&&s.turnTime>=1.35)return {seen:'ratna',audio:'turn'};
  }
  if(room==='covers85'&&s.step===2&&s.study>0){
    s.studyTime+=dt;
    if(s.study===2&&s.studyTime>=1.05){s.study=3;s.studyTime=1.05;return {...advance(s,'retreat',undefined,false),seen:'fold',learn:true};}
  }
  const target=s.monitorSite&&sites[s.monitorSite];
  if(target&&target.room===room){
    const was=s.monitorTime;s.monitorTime=Math.min(12,s.monitorTime+dt);
    if(was<.75&&s.monitorTime>=.75)return {seen:'warden'};
    if(s.monitorTime>=1.9)move('monitor',target,explore?1.05:1.8);
  }else if(room in monitorHomes){
    const home=monitorHomes[room as keyof typeof monitorHomes];
    move('monitor',home,2.4);
  }
  const foldHome=foldHomes[room as keyof typeof foldHomes];
  const shelter=room==='stacks85'&&[sites.nookNear,sites.nookFar].some(a=>distance(p,a)<1.45)
    ||room==='pictures85'&&distance(p,sites.lastDesk)<1.45;
  if(foldHome&&s.step>=4&&(s.step<12||room==='stacks85')){
    const approaching=s.open&&!shelter&&!panel;
    move('fold',approaching?p:foldHome,approaching?(explore?1.0:2.15):2.5);
  }
  if(panel)return null;
  s.protect=Math.max(0,s.protect-dt);
  if(room==='stacks85'){
    for(const [id,bit] of [['nookNear',1],['nookFar',2]] as const){
      if(distance(p,sites[id])<1.15&&(s.safe!==id||!(s.nooks&bit))){
        s.safe=id;s.nooks|=bit;return {changed:true};
      }
    }
  }
  if(s.protect>0)return null;
  const fold=s.open&&foldHome&&(s.step<12||room==='stacks85')&&!shelter&&distance(p,motion.fold)<(explore?.70:1.10);
  const monitor=target&&target.room===room&&s.monitorTime>=1.9&&distance(p,motion.monitor)<(explore?.70:1.12);
  if(!fold&&!monitor)return null;
  s.catches++;s.protect=4;s.open=false;clearTurn(s);
  return {...say('caught',true),travel:'shelter',seen:fold?'fold':'warden',audio:'catch'};
}
