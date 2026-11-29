import {point,ringPosition,sites,type KiteDoor,type Site} from './kite-layout';
import {line,isKiteCopy,type Copy} from './kite-script';
export function newKite(){return {
 step:0,turned:false,entered:false,flying:false,tension:1,down:false,knot:0,wind:0,windRead:false,
 route:'' as ''|'roof'|'slats',encounter:false,quiet:0,waiting:false,stolen:false,trick:'' as ''|'still'|'decoy',
 recess:0,exposure:0,sheltered:false,vent:0,shadow:0,observed:0,identified:false,film:0,rolling:false,tested:false,
 fix:'' as ''|'slat'|'stand',dips:0,reply:0,choice:'' as ''|'kitchen'|'hut',folded:false,last:'' as ''|Copy
};}
export type KiteState=ReturnType<typeof newKite>;
export function readKite(raw:unknown){
 const s=newKite();if(!raw||typeof raw!=='object')return s;const o=raw as Partial<KiteState>;
 const limits={step:12,tension:2,knot:2,wind:7,quiet:2.2,exposure:1.5,recess:3,vent:2,shadow:2,observed:2,film:2,reply:4};
 for(const k of Object.keys(limits) as (keyof typeof limits)[]){const v=o[k];if(typeof v==='number'&&Number.isFinite(v))s[k]=Math.max(0,Math.min(limits[k],['wind','quiet','exposure','shadow','film','reply'].includes(k)?v:Math.floor(v)));}
 for(const k of ['turned','entered','flying','down','windRead','encounter','waiting','stolen','sheltered','identified','rolling','tested','folded'] as const)s[k]=o[k]===true;
 if(o.route==='roof'||o.route==='slats')s.route=o.route;if(o.trick==='still'||o.trick==='decoy')s.trick=o.trick;
 if(o.fix==='slat'||o.fix==='stand')s.fix=o.fix;if(o.choice==='hut'||o.choice==='kitchen')s.choice=o.choice;
 if(typeof o.dips==='number'&&Number.isFinite(o.dips))s.dips=Math.min(2,Math.max(0,Math.floor(o.dips)));
 if(isKiteCopy(o.last))s.last=o.last;return s;
}
export const gust=(s:KiteState)=>s.wind>=4.9;
export const ending=(s:KiteState)=>s.step===12?line(s.choice==='hut'?'endingH':'endingK'):'';
export const tallies=['nook1','nook2','nook3'] as const;
export function gate(s:KiteState,id:KiteDoor){
 switch(id){case 'work81':return s.step>=2;case 'loft81':return s.step>=3;
 case 'ridge81':return s.route==='roof'||s.step>=7;case 'descent81':return s.route==='slats'||s.step>=7;
 case 'roofKitchen81':return s.step>=6&&s.route==='roof'||s.step>=7;
 case 'slatKitchen81':return s.step>=6;case 'balcony81':case 'watch81':return s.step>=7;case 'side81':return s.step>=11;}
}
export function objective(s:KiteState,room=''){
 const goals:Site[]=['spool',!s.entered?'entry':'lesson','fan','vane',s.stolen?(s.route==='roof'?'roofTail':'lowTail'):(s.route==='roof'?'roofGhost':'lowGhost'),
 s.route==='roof'?tallies[Math.min(2,s.recess)]:(s.vent?'vent2':'vent1'),'demo','chair','board','launchPost','launchPost',s.choice==='kitchen'?'fold':s.choice==='hut'?'teach':'decision','back'];
 const id=room==='guard_post'&&s.step>0&&s.step<12?'entry':goals[s.step];
 const target=s.step===9&&s.flying?{...point(id),...ringPosition(s.fix)}:point(id);
 return {...target,title:s.step===12?line(s.choice==='hut'?'wood':'cup'):line(('m'+(s.step+1)) as Copy),
  detail:ending(s)||(s.step===10&&s.dips===1?line('oneDip'):line(('h'+(s.step+1)) as Copy))};
}
export function available(s:KiteState,id:Site){
 switch(id){
 case 'porchLamp':case 'hutLamp':return s.step>=11;case 'spool':return s.step===0;case 'entry':return s.step>0;case 'relic':return s.step===12;case 'back':return true;
 case 'lesson':return s.step===1;case 'fan':return s.step===2;case 'vane':return s.step===3;
 case 'roofGhost':case 'lowGhost':return s.step===4&&!s.stolen&&id===(s.route==='roof'?'roofGhost':'lowGhost');
 case 'roofTail':case 'lowTail':return s.step===4&&s.stolen&&id===(s.route==='roof'?'roofTail':'lowTail');
 case 'nook1':case 'nook2':case 'nook3':return s.step===5&&s.route==='roof'&&id===tallies[s.recess];
 case 'vent1':case 'vent2':return s.step===5&&s.route==='slats'&&id===(s.vent?'vent2':'vent1');
 case 'demo':return s.step===6;case 'chair':return s.step===7;case 'board':return s.step===8;
 case 'launchPost':return s.step===9||s.step===10;case 'decision':return s.step===11&&!s.choice;
 case 'fold':return s.step===11&&s.choice==='kitchen';case 'teach':return s.step===11&&s.choice==='hut';
 }}
export type Result={msg?:Copy;clue?:Copy;changed?:boolean;close?:boolean;travel?:'lane'|'office'|'shelter';look?:boolean};
export const isFilm=(id:Site)=>id==='demo'||id==='chair';
export function choices(s:KiteState,id:Site):Copy[]{
 switch(id){
 case 'porchLamp':case 'hutLamp':return [s.rolling?'watch':'again'];case 'spool':return s.turned?['read']:['turn'];case 'fan':return ['left','middle','right','test'];
 case 'vane':return s.windRead?['top','bottom']:s.film>=2?['high','low','again']:s.rolling?[]:['watch'];
 case 'demo':case 'chair':return s.observed===2&&id==='chair'?['steel','antenna']:s.film>=2?['mark','lost','again']:s.rolling?[]:['startFilm'];
 case 'board':return ['slat','stand','pole'];case 'decision':return ['kitchenEnd','hutEnd'];case 'fold':return [s.folded?'foldRight':'foldLeft'];
 default:return [];
 }}
export const flightRoom=(s:KiteState,room:string)=>s.flying&&(s.step===1&&room==='yard81'||(s.step===4||s.step===5)&&room===(s.route==='roof'?'roof81':'slats81')||(s.step===9||s.step===10)&&room==='board81'||s.step===11&&s.choice==='hut'&&room==='hut81');
const say=(msg:Copy,close=false):Result=>({msg,close,changed:true});
function advance(s:KiteState,msg:Copy,clue?:Copy):Result{s.step++;s.last=msg;return {...say(msg,true),clue};}
export function act(s:KiteState,id:Site,k:Copy|'use'):Result{
 if(!available(s,id))return {};
 if(k==='use'){
  switch(id){
  case 'entry':s.entered=true;return {...say('welcome'),travel:'lane'};
  case 'back':return {travel:'office',...(s.step===12?say(s.choice==='hut'?'endingH':'endingK'):{})};
  case 'relic':return say(s.choice==='hut'?'endingH':'endingK');
  case 'lesson':s.flying=true;return {...say('tutor'),look:true};
  case 'launchPost':if(!s.flying){s.flying=true;s.tension=1;s.down=false;s.wind=0;}return {...say(s.dips===1?'oneDip':s.step===10?'steady':'launched'),look:true};
  case 'roofGhost':case 'lowGhost':s.encounter=true;s.flying=true;return say('warn');
  case 'roofTail':case 'lowTail':s.stolen=false;s.waiting=false;s.quiet=0;return say('restored');
  case 'nook1':case 'nook2':case 'nook3':s.sheltered=true;s.tension=2;return say('shelter');
  case 'vent1':s.vent=1;s.shadow=0;return say('shadowMoving');
  case 'vent2':if(s.shadow<2)return say('waitShadow');s.vent=2;s.flying=false;return advance(s,'delivered');
  case 'teach':s.flying=true;return {...say('toWorker'),look:true};
  default:return {};
  }
 }
 if(!choices(s,id).includes(k))return {};
 if(id==='spool'){if(k==='turn'){s.turned=true;return say('message');}return advance(s,'opened','message');}
 if(id==='fan'){if(k!=='test'){s.knot=['left','middle','right'].indexOf(k);return {changed:true};}return s.knot===2?advance(s,'balanced'):say('leftWing');}
 if(id==='porchLamp'||id==='hutLamp'){s.film=0;s.rolling=true;return {changed:true};}
 if(k==='watch'||k==='startFilm'||k==='again'){s.film=0;s.rolling=true;return {changed:true};}
 if(id==='vane'){
  if(k==='low')return say('windWrong');if(k==='high'){s.windRead=true;return say('windRead');}
  s.route=k==='top'?'roof':'slats';s.film=0;s.rolling=false;return advance(s,k==='top'?'toRoof':'toSlats');
 }
 if(isFilm(id)){
  if(s.observed===2){if(k!=='steel')return say('checkView');s.identified=true;return advance(s,'blocked','blocked');}
  const obscured=id==='chair'&&s.observed===0;if((k==='lost')!==obscured)return say('checkView');
  s.observed++;s.film=0;s.rolling=false;
  if(s.observed===2&&id==='demo'){s.observed=0;return advance(s,'firstView','firstView');}
  return {changed:true};
 }
 if(id==='board'){
  if(k==='pole'){if(!s.fix)return say('noView');s.tested=true;return advance(s,'clear','clear');}
  s.fix=k==='stand'?'stand':'slat';return {changed:true};
 }
 if(id==='decision'){s.choice=k==='kitchenEnd'?'kitchen':'hut';s.down=false;s.tension=1;return say(s.choice==='hut'?'toWorker':'toKitchen',true);}
 if(id==='fold'){if(!s.folded){s.folded=true;return {changed:true};}return advance(s,'endingK','cup');}
 return {};
}
const clearCollector=(s:KiteState,trick:'still'|'decoy')=>{s.trick=trick;s.waiting=false;s.encounter=false;s.tension=1;return advance(s,trick==='still'?'quiet':'lured');};
export function fly(s:KiteState,k:'ease'|'reel'|'hold'|'decoy',room:string,p:{x:number;z:number}):Result{
 if(!flightRoom(s,room))return {};
 if(s.step===4){
  if(s.stolen||!s.encounter)return {};
  if(k==='decoy')return clearCollector(s,'decoy');
  if(k==='hold'){s.waiting=true;return {changed:true};}
  s.stolen=true;s.waiting=false;s.quiet=0;return say('stolen');
 }
 if(k==='decoy')return {};
 if(s.step===5){
  if(s.route==='slats'){s.tension=k==='hold'?s.tension:Math.max(0,Math.min(2,s.tension+(k==='reel'?1:-1)));return {changed:true};}
  if(k==='ease'&&s.sheltered){const t=sites[tallies[s.recess]];
   if(Math.hypot(t.x-p.x,t.z-p.z)>2.15)return say('shelter');
   s.tension=1;s.exposure=0;s.sheltered=false;s.recess++;if(s.recess===3){s.flying=false;return advance(s,'delivered');}return say('nextNook');}
  s.tension=k==='hold'?s.tension:Math.max(0,Math.min(2,s.tension+(k==='reel'?1:-1)));return {changed:true};
 }
 if(s.step===10&&s.dips===2)return {};
 const pos=ringPosition(s.fix);
 if((s.step===9||s.step===10)&&Math.hypot(p.x-pos.x,p.z-pos.z)>1.05)return say('standHere');
 if(s.step===9&&k==='hold'&&s.tension===1&&!gust(s))return advance(s,'steady');
 if(k==='hold')return say(s.tension===0?'slack':s.tension===2?'tight':'level');
 const prev=s.tension;s.tension=Math.max(0,Math.min(2,prev+(k==='ease'?-1:1)));
 if(k==='ease'){s.down=s.tension===0&&(s.down||prev===1)&&(!gust(s)||s.step!==10);return {changed:true};}
 if(s.tension===1&&s.down){s.down=false;
  if(s.step===1){s.flying=false;return advance(s,'practiceOk');}
  if(s.step===11){s.flying=false;return advance(s,'endingH','wood');}
  if(s.step===10&&!gust(s)){s.dips++;return say(s.dips===2?'twoDips':'oneDip');}
 }
 return {changed:true};
}
export function tick(s:KiteState,room:string,dt:number,filmSite:Site|null,p:{x:number;z:number}):Result|null{
 if(filmSite){if(s.rolling&&(filmSite==='vane'||filmSite==='porchLamp'||filmSite==='hutLamp'||isFilm(filmSite))){s.film=Math.min(2,s.film+dt);if(s.film===2){s.rolling=false;return {changed:true};}}return null;}
 if(!(s.step===10&&s.dips===2)&&!flightRoom(s,room))return null;
 const wasGust=gust(s);s.wind=(s.wind+dt)%7;
 if(s.step===5&&s.route==='roof'){
  const covered=tallies.some(id=>Math.hypot(p.x-sites[id].x,p.z-sites[id].z)<2.15);
  if(gust(s)&&!wasGust&&!covered)s.tension=2;
  if(gust(s)&&!covered&&s.tension===2){
   s.exposure+=dt;if(s.exposure>=1.45){s.exposure=0;s.wind=0;s.tension=1;s.sheltered=false;return {...say('gustPull'),travel:'shelter'};}
  }else s.exposure=0;
 }
 if(s.step===4&&s.waiting&&!s.stolen){s.quiet+=dt;if(s.quiet>=2.2){s.quiet=2.2;return clearCollector(s,'still');}}
 if(s.step===5&&s.vent===1&&s.shadow<2&&s.tension===1){s.shadow=Math.min(2,s.shadow+dt);if(s.shadow===2)return {changed:true};}
 if(s.step===10&&s.dips===2){s.reply=Math.min(4,s.reply+dt);if(s.reply===4){s.flying=false;return advance(s,'answer','answer');}}
 return null;
}
