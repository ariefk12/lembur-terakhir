import {point,sites,type Site,type FlatsDoor} from './flats-layout';
import {line,type Copy} from './flats-script';
type Pos={x:number;z:number};
export type RopeSite='practice'|'sugar'|'winch'|'sendInvite';
type Phase='idle'|'moving'|'blocked'|'return'|'docked'|'sugarBack';
export function newFlats(){return {
 step:0,practiceDocked:false,entered:false,descent:0,traced:0,patches:0,tilt:0,sling:false,bird:false,filled:false,sugarBack:false,
 wrapped:false,marked:false,auto:true,target:0,anchor:0,progress:0,phase:'idle' as Phase,decoy:false,sheetClock:0,
 knock:0,echoTime:0,lastWords:'' as ''|'anyone'|'turn',replyTime:0,repeated:false,saucer:false,pointed:false,shortcut:false,tea:0,teaTime:0,story:'' as ''|'cupStory'|'nightStory',
 ending:'' as ''|'windowEnd'|'landingEnd',invites:false
};}
export type FlatsState=ReturnType<typeof newFlats>;
export function readFlats(raw:unknown):FlatsState{
 const s=newFlats();if(!raw||typeof raw!=='object')return s;const o=raw as Record<string,unknown>;
 for(const [key,v] of Object.entries(s)){
  const a=o[key];if(typeof v==='boolean'&&typeof a==='boolean'||typeof v==='number'&&typeof a==='number'&&Number.isFinite(a))Object.assign(s,{[key]:a});
 }
 s.step=Math.max(0,Math.min(12,Math.floor(s.step)));s.traced&=3;s.patches&=7;s.tilt=Math.max(-2,Math.min(2,Math.round(s.tilt)));
 if(o.ending==='landingEnd'||o.ending==='windowEnd')s.ending=o.ending;
 if(o.lastWords==='anyone'||o.lastWords==='turn')s.lastWords=o.lastWords;
 if(o.story==='cupStory'||o.story==='nightStory')s.story=o.story;
 s.anchor=s.anchor===1?1:0;s.progress=s.anchor;s.phase='idle';
 if(s.step===1&&s.practiceDocked){s.phase='docked';s.progress=1;}
 return s;
}
export function gate(s:FlatsState,id:FlatsDoor){switch(id){
 case 'cook77':return s.step>=2;case 'court77':return s.step>=3;
 case 'thread77':case 'water77':return s.step>=4;
 case 'linen77':case 'linenBack77':return s.step>=6;
 case 'flight77':return s.step>=8;case 'home77':return s.step>=10;
}}
export const ending=(s:FlatsState)=>s.step===12?line(s.ending==='landingEnd'?'partyEnd':'quietEnd'):'';
export function objective(s:FlatsState,room=''){
 const side:Site=s.sling?'tray':s.bird?'cloth':room==='wash77'?'tray':'cloth';
 const goals:Site[]=[!s.entered||room==='canteen'?'entry':'cup','practice',s.sugarBack?'window':'sugar',s.traced&1?'archB':'archA',side,side,
  !s.wrapped?'wrap':!s.marked?'peg':'winch','winch',!s.knock?'doorA':!s.saucer?'grille':'doorB','invite','table',!s.ending?'table':s.ending==='landingEnd'&&!s.invites?'sendInvite':'back'];
 const i=Math.min(11,s.step);
 return {...point(goals[i]),title:line(('m'+(i+1)) as Copy),detail:line(('h'+(i+1)) as Copy)};
}
export function available(s:FlatsState,id:Site){
 switch(id){case 'entry':case 'back':return true;case 'cup':return s.step===0;case 'practice':return s.step===1;
 case 'sugar':return s.step===2&&!s.sugarBack;case 'window':return s.step===2;
 case 'archA':case 'archB':return s.step===3;case 'cloth':return s.step>=4&&!s.sling;case 'tray':return s.step>=4&&!s.bird;
 case 'wrap':return s.step===6&&!s.wrapped;case 'peg':return s.wrapped&&!s.marked;case 'winch':return s.marked&&(s.step===6||s.step===7);
 case 'doorA':case 'doorB':case 'grille':return s.step===8;case 'invite':return s.step===9;
 case 'latch':return s.step>=9;case 'stairs':return s.shortcut;case 'table':return s.step===10||s.step===11&&!s.ending;
 case 'sendInvite':return s.ending==='landingEnd'&&!s.invites;
 }}
export function ropeSite(s:FlatsState):RopeSite|null{return s.step===1?'practice':s.step===2&&!s.sugarBack?'sugar':s.marked&&(s.step===6||s.step===7)?'winch':s.ending==='landingEnd'&&!s.invites?'sendInvite':null;}
export function cargo(s:FlatsState):Copy{return s.step===1?'tin':s.step===2?'blue':s.step===6?'empty':s.step===7?'pot':'card';}
export const isClear=(s:FlatsState)=>s.decoy||s.sheetClock%7>=3.3&&s.sheetClock%7<=6.3;
export function choices(s:FlatsState,id:Site):Copy[]{
 switch(id){case 'cloth':return ['flipA','flipB','flipC','stitch'];case 'tray':return ['tiltL','tiltR','signal'];
 case 'grille':return ['anyone','turn'];case 'table':return s.step===11?['windowEnd','landingEnd']:s.tea===0?['set']:s.tea===1?['sit']:s.tea===2?['pour']:s.tea<4?[]:['askCup','askNight'];default:return [];}
}
export type Result={msg?:Copy,changed?:boolean,clue?:Copy,travel?:'post'|'canteen'|'yard'|'landing',close?:boolean,sound?:'answerKnock'};
const say=(msg:Copy,changed=false):Result=>({msg,changed});
function reset(s:FlatsState){s.anchor=0;s.progress=0;s.phase='idle';s.target=0;s.decoy=false;}
function next(s:FlatsState,msg:Copy):Result{s.step++;reset(s);return {msg,clue:msg,changed:true,close:true};}
export function act(s:FlatsState,id:Site,key:Copy|'use'):Result{
 if(!available(s,id))return {};
 if(id===ropeSite(s))return pulley(s,key);
 switch(id){
 case 'entry':s.entered=true;return {travel:'post',changed:true,msg:'call'};
 case 'back':return {...(s.step===11&&(s.ending==='windowEnd'||s.invites)?next(s,s.invites?'partyEnd':'quietEnd'):{}),travel:'canteen'};
 case 'cup':return s.descent>=2.3?next(s,'caught'):say('waitCup');
 case 'window':return s.sugarBack?next(s,'intact'):say('h3');
 case 'archA':case 'archB':s.traced|=id==='archA'?1:2;return s.traced===3?next(s,'bothLines'):say('oneLine',true);
 case 'cloth':{const bits={flipA:1,flipB:2,flipC:4};if(key==='flipA'||key==='flipB'||key==='flipC'){s.patches^=bits[key];return say(s.patches===5?'aligned':'seamHint',true);}
  if(key!=='stitch'||s.patches!==5)return say('seamHint');s.sling=true;return next(s,'sling');}
 case 'tray':if(key==='tiltL'||key==='tiltR'){s.tilt=Math.min(2,Math.max(-2,s.tilt+(key==='tiltR'?1:-1)));return say(s.tilt===2?'hand':'trayHint',true);}
  if(key!=='signal'||s.tilt!==2)return say('trayHint');s.bird=true;return next(s,'bird');
 case 'wrap':s.wrapped=true;return say('wrapped',true);case 'peg':s.marked=true;return say('marked',true);
 case 'doorA':case 'doorB':if(id==='doorB'&&s.saucer)return next(s,'rightDoor');s.knock=id==='doorA'?1:2;s.echoTime=3;return say('echo',true);
 case 'grille':if(!s.knock)return say('h9');if(key!=='anyone'&&key!=='turn')return {};
  s.lastWords=key;s.replyTime=0;s.repeated=false;s.echoTime=0;return say('yourCall',true);
 case 'invite':s.pointed=true;return say('giveRoom',true);
 case 'latch':if(s.shortcut)return {travel:'yard'};s.shortcut=true;return say('shortcut',true);
 case 'stairs':return {travel:'landing'};
 case 'table':
  if(s.step===11&&(key==='windowEnd'||key==='landingEnd')){s.ending=key;return {msg:key==='windowEnd'?'private':'public',changed:true,close:true};}
  if(key==='set'&&s.tea===0){s.tea=1;return say('cupsReady',true);}
  if(key==='sit'&&s.tea===1){s.tea=2;return say('sitting',true);}
  if(key==='pour'&&s.tea===2){s.tea=3;s.teaTime=0;return say('teaWait',true);}
  if(s.tea===4&&(key==='askCup'||key==='askNight')){s.story=key==='askCup'?'cupStory':'nightStory';return {...next(s,s.story),close:false};}return {};
 default:return {};
 }}
function arrive(s:FlatsState):Result{
 if(s.step===1&&s.target===1){s.practiceDocked=true;s.progress=1;s.phase='docked';return say('retrieve',true);}
 if(s.step===7&&s.anchor===0&&s.target===2){s.anchor=1;s.progress=1;s.phase='idle';return say('mid',true);}
 if(s.target!==2||s.step===1){s.phase='blocked';return say('wrongHook',true);}
 if(s.step===2){s.phase='sugarBack';s.progress=2;return say('sugarWait',true);}
 if(s.step===6)return next(s,'tested');if(s.step===7)return next(s,'delivered');
 s.invites=true;reset(s);return {msg:'sent',clue:'sent',changed:true,close:true};
}
export function goalHook(s:FlatsState){return s.step===7&&!s.anchor?1:s.target;}
function pulley(s:FlatsState,key:Copy|'use'):Result{
 if(key==='filled'&&s.step===2){s.filled=true;return say('again',true);}
 if(key==='assist'){s.auto=!s.auto;return {changed:true};}
 if(key==='pull'&&s.phase!=='idle'&&s.phase!=='sugarBack'){s.phase='return';return say('returning',true);}
 if(key==='brake'&&s.phase==='moving'){return Math.abs(s.progress-goalHook(s))<=.22?arrive(s):say('early');}
 if(s.phase!=='idle')return {};
 if(key==='near'||key==='far'){s.target=key==='near'?1:2;return {changed:true};}
 if(key==='decoy'&&s.step===7){s.decoy=true;return say('decoyed',true);}
 if(key!=='send')return {};
 if(!s.target)return say('again');if(s.step===2&&!s.filled)return say('h3');
 if(s.step===7&&s.anchor&&s.target===2&&!isClear(s)){s.progress=1.34;s.phase='blocked';return say('snag',true);}
 s.phase='moving';return say('moving',true);
}
export function tick(s:FlatsState,p:Pos,room:string,dt:number):Result|undefined{
 if(dt<=0)return;
 if(room==='post77'&&s.step===0)s.descent=Math.min(3,s.descent+dt);
 if(room==='gallery77')s.sheetClock=(s.sheetClock+dt)%7;
 if(s.echoTime>0){const was=s.echoTime;s.echoTime=Math.max(0,s.echoTime-dt);if(was>2.42&&s.echoTime<=2.42)return {sound:'answerKnock'};}
 if(room==='landing77'&&s.step===8&&s.lastWords){
  s.replyTime+=dt;
  if(!s.repeated&&s.replyTime>=1.35){s.repeated=true;return say(s.lastWords==='turn'?'echoTurn':'echoCall',true);}
  if(s.lastWords==='turn'&&!s.saucer&&s.replyTime>=2.9){s.saucer=true;return {msg:'proof',clue:'proof',changed:true};}
 }
 if(room==='landing77'&&s.step===9&&s.pointed&&Math.hypot(p.x-sites.invite.x,p.z-sites.invite.z)>2.5)return next(s,'invited');
 if(room==='flat77'&&s.tea===3){s.teaTime+=dt;if(s.teaTime>=2.6){s.tea=4;return say('teaReady',true);}}
 if(s.phase==='moving'){
  s.progress+=dt*.55;const goal=goalHook(s);
  if(s.auto&&s.progress>=goal)return arrive(s);
  if(s.progress>goal+.23){s.phase='blocked';return say('past',true);}
 }else if(s.phase==='return'||s.phase==='sugarBack'){
  s.progress=Math.max(s.anchor,s.progress-dt*(s.phase==='sugarBack'?.48:.9));
  if(s.progress<=s.anchor){const back=s.phase;s.phase='idle';
   if(back==='sugarBack'){s.sugarBack=true;return {msg:'lookWindow',changed:true,close:true};}
   if(s.step===1&&s.target===1&&s.practiceDocked)return next(s,'learned');
   return say('home',true);}
 }
}
