import {point,ramp,type Site,type PlanetDoor} from './planet-layout';
import {line,type Copy} from './planet-script';

export function newPlanet(){return {
 step:0,ticket:false,entered:false,punched:false,practice:0,trial:false,trialFoot:false,dark:false,trail:0,
 pane:0,covered:false,tested:0,upper:0,bridge:false,cut:false,alcove:false,span:false,walkerTime:0,
 safe:0,aimA:2,aimB:2,bearingA:-1,bearingB:-1,pass:0,inspected:-1,found:false,shortcut:false,stopped:false,
 phase:0,gripped:false,auto:false,drive:0,sun:0,held:false,escort:0,seated:false,open:0,still:false,compact:false
};}
export type PlanetState=ReturnType<typeof newPlanet>;
export function readPlanet(raw:unknown){
 const s=newPlanet();if(!raw||typeof raw!=='object')return s;
 const o=raw as Record<string,unknown>;
 for(const [k,v] of Object.entries(s)){const n=o[k];if(typeof v==='boolean'?typeof n==='boolean':typeof n==='number'&&Number.isFinite(n))Object.assign(s,{[k]:n});}
 const integer=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,Math.round(n)));
 s.step=integer(s.step,0,12);s.tested&=3;s.open=integer(s.open,0,2);s.safe=integer(s.safe,0,3);
 s.inspected=integer(s.inspected,-1,2);s.pane=integer(s.pane,0,1);s.practice=integer(s.practice,0,7);s.upper=integer(s.upper,0,7);
 s.aimA=integer(s.aimA,0,4);s.aimB=integer(s.aimB,0,4);s.bearingA=integer(s.bearingA,-1,4);s.bearingB=integer(s.bearingB,-1,4);
 s.drive=ramp(s.drive);s.sun=ramp(s.sun);s.escort=ramp(s.escort);s.trail=Math.min(4,Math.max(0,s.trail));
 if(s.step>=5)s.bridge=true;return s;
}
export const gate=(s:PlanetState,id:PlanetDoor)=>s.step>=({work78:1,sky78:2,light78:3,loop78:4,sight78:6,east78:7,film78:8}[id]);
export const ending=(s:PlanetState)=>s.step===12?line('day'):'';
export function objective(s:PlanetState,room=''){
 if(s.step===12)return {...point(room==='terrace78'?'latch':'back'),title:line('art'),detail:line('day')};
 const ids:Site[]=[!s.ticket?'ticketDrawer':room==='creative'||!s.entered?'entry':'ticket',s.trial?'endTrial':'trial',s.dark?'exitSign':'seat','mask','globe',s.cut||s.alcove?'endHall':'frame',s.bearingA!==1?'slitA':'slitB','shutters','ratri','crank','crank','morning'];
 const i=Math.min(11,s.step);return {...point(ids[i]),title:line(('m'+(i+1)) as Copy),detail:line(('h'+(i+1)) as Copy)};
}
export function available(s:PlanetState,id:Site){
 switch(id){
 case 'ticketDrawer':return !s.ticket;case 'entry':return s.ticket;case 'back':return true;case 'shortcut':return s.shortcut;case 'latch':return s.step>=8;
 case 'ticket':return !s.step;case 'trial':return s.step>=1;case 'endTrial':return s.step===1&&s.trial;
 case 'seat':case 'wrongSeat':return s.step===2&&!s.dark;case 'exitSign':return s.step===2&&s.dark;
 case 'mask':return s.step===3;case 'globe':return s.step===4;case 'frame':return s.step===5&&!s.cut;case 'alcove':case 'endHall':return s.step===5;
 case 'slitA':case 'slitB':return s.step===6;case 'shutters':return s.step===7;case 'ratri':return s.step===8;
 case 'crank':return s.step===9||s.step===10;case 'morning':return s.step===11;
 }}
export function choices(s:PlanetState,id:Site):Copy[]{
 switch(id){
 case 'ticket':return [s.punched?'lamp':'punch'];case 'trial':return s.trial?['resetPractice']:['left','right'];case 'globe':return ['left','right'];
 case 'mask':return ['left','right',s.covered?'uncover':'cover','identify'];
 case 'slitA':case 'slitB':return ['left','right','mark','again'];
 case 'shutters':return s.found?['give']:['a','b','c'];
 case 'ratri':return [s.stopped?'offer':'pauseR'];
 case 'crank':return s.step===9&&!s.gripped?['grip']:s.step===10?['turn','auto','hold','rewind']:['turn','auto'];
 case 'morning':return ['openSky'];default:return [];
 }}
export function aligned(s:PlanetState){return s.phase%3<1.05;}
export const atRoof=(s:PlanetState)=>s.sun>=.39&&s.sun<=.66;
export const sightTarget=(id:'slitA'|'slitB')=>id==='slitA'?1:3;
export function walker(s:PlanetState){
 const pts=[[56,-58],[56,-62.9],[53.2,-63.5],[53.2,-58],[56,-58]],t=(s.cut?2.27:(s.walkerTime/3.4)%4),i=Math.floor(t),a=pts[i],b=pts[i+1];
 return {x:a[0]+(b[0]-a[0])*(t-i),z:a[1]+(b[1]-a[1])*(t-i),reveal:ramp(s.walkerTime/2.8)};
}
export function safeLanding(s:PlanetState){return [[28.5,-72],[36.3,-72],[56,-64.4],[56,-55.55]][s.safe];}
export type Result={msg?:Copy,changed?:boolean,clue?:Copy,close?:boolean,travel?:'foyer'|'creative'|'terrace'|'stairs'|'catch'};
const say=(msg:Copy,changed=false):Result=>({msg,changed});
function next(s:PlanetState,msg:Copy,close=true):Result{s.step++;return {msg,clue:msg,changed:true,close};}
function turn(s:PlanetState,d:number):Result{
 if(s.step===9){s.drive=ramp(s.drive+d);if(s.drive>=1){s.auto=false;return next(s,'handed',false);}}
 else if(s.step===10&&!s.held){s.sun=ramp(s.sun+d);if(s.seated&&s.sun>=1){s.auto=false;return next(s,'view');}
 if(!s.seated&&s.sun>.66){s.auto=false;return say('late',true);}}return {changed:true};
}
export function act(s:PlanetState,id:Site,key:Copy|'use'):Result{
 if(!available(s,id))return {};
 switch(id){
 case 'ticketDrawer':s.ticket=true;return say('found',true);
 case 'entry':s.entered=true;return {travel:'foyer',changed:true,msg:'welcome'};
 case 'back':return {travel:'creative'};case 'shortcut':return {travel:'terrace'};
 case 'latch':if(s.shortcut)return {travel:'stairs'};s.shortcut=true;return say('stairs',true);
 case 'ticket':if(key==='punch'){s.punched=true;return {changed:true};}return key==='lamp'&&s.punched?next(s,'three'):{};
 case 'trial':case 'globe':{
  if(id==='trial'&&s.trial){if(key!=='resetPractice')return {};s.trial=false;s.practice=0;s.trialFoot=false;return say('swung',true);}
  if(key!=='right'&&key!=='left')return {};const trial=id==='trial',k=trial?'practice':'upper',goal=trial?2:3;
  const n=s[k]=(s[k]+(key==='right'?1:7))%8;
  if(n===goal){if(trial){s.trial=true;return {...say('bothPins',true),close:true};}s.bridge=true;s.safe=2;return next(s,'loop');}
  return n===goal-1?say('firstPin',true):{changed:true};}
 case 'endTrial':if(s.trialFoot){s.safe=1;return next(s,'crossed');}return say('foot');
 case 'wrongSeat':return say('wrongRow');case 'seat':s.dark=true;s.trail=0;return say('dark',true);
 case 'exitSign':return s.trail>=3?next(s,'last'):say('dark');
 case 'mask':
  if(key==='left'||key==='right'){s.pane=1-s.pane;s.covered=false;return {changed:true};}
  if(key==='cover'){s.covered=true;s.tested|=1<<s.pane;return say(s.pane?'notch':'vanished',true);}
  if(key==='uncover'){s.covered=false;return {changed:true};}
  return key==='identify'&&s.tested===3&&!s.covered&&s.pane===1?next(s,'outside'):say('needMask');
 case 'frame':s.cut=true;return say('cut',true);
 case 'alcove':s.alcove=true;return say('shelter',true);
 case 'endHall':if(s.alcove||s.cut&&s.span){s.safe=3;return next(s,'safe');}return say('h6');
 case 'slitA':case 'slitB':{
  const a=id==='slitA',aim=a?'aimA':'aimB',mark=a?'bearingA':'bearingB';
  if(key==='left'||key==='right'){s[aim]=(s[aim]+(key==='right'?1:4))%5;return {changed:true};}
  if(key==='again'){s.pass=0;return {changed:true};}if(key!=='mark')return {};
  s[mark]=s[aim];if(s.bearingA===1&&s.bearingB===3)return next(s,'meet');
  return say(s.bearingA>=0&&s.bearingB>=0?'miss':'marked',true);}
 case 'shutters':if(key==='give'&&s.found)return next(s,'stub');if(key==='b'){s.inspected=1;s.found=true;return {...say('oneLeft',true),clue:'oneLeft'};}if(key==='a'||key==='c')s.inspected=key==='a'?0:2;return say('wrong',true);
 case 'ratri':if(key==='pauseR'){s.stopped=true;return {...say('frozen',true),clue:'frozen'};}return key==='offer'&&s.stopped?next(s,'spare'):{};
 case 'crank':
  if(key==='grip'&&s.step===9){if(!aligned(s))return say('wait');s.gripped=true;return say('palm',true);}
  if(!s.gripped)return {};
  if(s.step===10&&key==='rewind'){s.auto=false;s.held=false;s.sun=.46;return say('roof',true);}
  if(s.step===10&&key==='hold'){s.auto=false;s.held=!s.held;return say(!atRoof(s)&&!s.seated?'h11':'roof',true);}
  if(key==='auto'){s.auto=!s.auto;s.held=false;return {changed:true};}
  if(key==='turn'){s.held=false;return turn(s,.12);}return {};
 case 'morning':if(key==='openSky'){s.open++;if(s.open===2)return {...next(s,'day'),clue:'art'};return {changed:true};}return {};
 }}
export function tick(s:PlanetState,p:{x:number;z:number},room:string,dt:number,driving:boolean):Result|undefined{
 if(dt<=0)return;const {x,z}=p;
 if(room==='shop78'&&s.step===1&&s.trial){
  if(!s.trialFoot&&Math.abs(z+72)<.92&&Math.abs(x-32.6)<1){s.trialFoot=true;return {changed:true};}
  if(s.trialFoot&&x>=35.65&&Math.abs(z+72)<1)return act(s,'endTrial','use');
 }
 if(room==='shop78'&&s.step>=2){
  if(x<29.25&&s.safe!==0){s.safe=0;return {changed:true};}
  if(x>35.85&&s.safe!==1){s.safe=1;return {changed:true};}
 }
 if(room==='hall78'&&s.bridge&&(z<-62.9||z>-57.55)){const landing=z<-62.9?2:3;if(s.safe!==landing){s.safe=landing;return {changed:true};}}
 if(room==='dome78'&&s.dark)s.trail=Math.min(4,s.trail+dt);
 if(room==='hall78'&&s.step===5){
  s.walkerTime+=dt;const w=walker(s);
  if(!s.cut&&s.walkerTime>2&&Math.hypot(x-w.x,z-w.z)<.76){s.walkerTime=0;s.span=false;return {travel:'catch',msg:'caught',changed:true};}
  if(!s.alcove&&x>59.8&&Math.abs(z+60)<1){s.alcove=true;return say('shelter',true);}
  if(!s.span&&Math.abs(x-56)<1.05&&Math.abs(z+60)<.9){s.span=true;return {changed:true};}
  if(z>-56.1&&(s.alcove||s.cut&&s.span))return act(s,'endHall','use');
 }
 if(room==='tower78')s.pass=(s.pass+dt)%4;
 if(room==='booth78'){
  s.phase=(s.phase+dt)%3;
  if(s.step===10&&s.held&&atRoof(s)&&!s.seated){s.escort=ramp(s.escort+dt/3);if(s.escort===1){s.seated=true;return say('seated',true);}}
  if(driving&&s.auto&&(s.step===9||s.step===10)){const r=turn(s,dt*.14);return r.msg?r:undefined;}
 }
}
