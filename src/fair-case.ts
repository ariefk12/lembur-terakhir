import {sites,point,type Site,type FairDoor} from './fair-layout';
import {line,isCopy,type Copy} from './fair-script';
export type Pos={x:number;z:number};
export const boards:Pos[]=[{x:-14,z:-186.7},{x:-14,z:-183.3}];
export const stall={x:-15.2,z:-189.2},farBank={x:12.2,z:-184.5},gateLine={x:16.5,z:-202},outside={x:19.15,z:-202};
export const distance=(a:Pos,b:Pos)=>Math.hypot(a.x-b.x,a.z-b.z);
export function newFair(){return {step:0,tracks:false,entered:false,count:false,platform:0,looking:false,wedge:0,hand:false,boards:0,turned:false,
 plate:'number' as 'number'|'blank'|'cart',tears:0,ripTime:0,catches:0,route:'' as ''|'organ'|'screen',adjust:0,gap:false,rails:0,bell:false,crossed:false,
 panels:0,cart:0,propped:false,choice:'' as ''|'parade'|'rest',unbell:false,follow:false,x:-15.5,z:-201,yaw:0,safeX:stall.x,safeZ:stall.z,arrived:false,
 last:null as Copy|null,history:[] as Copy[]};}
export type FairState=ReturnType<typeof newFair>;
export function readFair(raw:unknown){const s=newFair();if(!raw||typeof raw!=='object')return s;const o=raw as Partial<FairState>;
 const limits={step:12,platform:5,wedge:2,boards:2,tears:3,catches:999,adjust:3,rails:3,panels:3,cart:3};
 for(const k of Object.keys(limits) as (keyof typeof limits)[]){const v=o[k];if(typeof v==='number'&&Number.isFinite(v))s[k]=Math.max(0,Math.min(limits[k],Math.floor(v)));}
 for(const k of ['tracks','entered','count','looking','hand','turned','gap','bell','crossed','propped','unbell','follow','arrived'] as const)s[k]=o[k]===true;
 for(const k of ['x','z','safeX','safeZ','yaw'] as const){const v=o[k];if(typeof v==='number'&&Number.isFinite(v)&&(k==='yaw'||(k==='x'||k==='safeX'?v>=-32&&v<=22:v>=-208&&v<=-172)))s[k]=v;}
 if(typeof o.ripTime==='number'&&Number.isFinite(o.ripTime))s.ripTime=Math.max(0,Math.min(5,o.ripTime));
 if(o.plate==='blank'||o.plate==='cart')s.plate=o.plate;if(o.route==='organ'||o.route==='screen')s.route=o.route;
 if(o.choice==='rest'||o.choice==='parade')s.choice=o.choice;if(isCopy(o.last))s.last=o.last;
 if(Array.isArray(o.history))s.history=o.history.filter(isCopy).slice(-60);return s;}
export const ending=(s:FairState)=>s.step===12?line(s.choice==='parade'?'endingP':'endingR'):'';
export function gate(s:FairState,id:FairDoor){
 switch(id){case 'admit82':return s.step>=1;case 'shed82':return s.step>=2;
 case 'music82':return s.route==='organ'||s.step>=8;case 'silk82':return s.route==='screen'||s.step>=8;
 case 'organSpan82':return s.step>=7&&(s.route==='organ'||s.step>=8);case 'screenSpan82':return s.step>=7&&(s.route==='screen'||s.step>=8);
 case 'prop82':return s.step>=8;case 'shortcut82':return s.step>=9;case 'exit82':return s.step>=10;}}
export function goalSite(s:FairState):Site{
 const goals:Site[]=[!s.tracks?'tracks':!s.entered?'entry':'rack','ride',s.wedge===2?'plate':'bench','palm','photo','booth',!s.route?'booth':s.route==='organ'?'roll':'silk',!s.gap||s.rails!==3?'rails':'bell','mural','cart','gate',s.choice==='rest'?'rest':s.choice==='parade'?'parade':'decision','back'];return goals[s.step];
}
export function objective(s:FairState,room=''){let p=point(room==='parking'&&s.entered&&s.step<12?'entry':goalSite(s));
 if(s.step===3&&s.hand&&s.boards<2)p={...p,...boards[s.boards]};
 if(s.step===7&&s.bell)p={...p,...(s.follow?farBank:{x:s.x,z:s.z})};
 return {...p,title:s.step===12?line(s.choice==='parade'?'starGift':'bellGift'):line(('m'+(s.step+1)) as Copy),
 detail:ending(s)||line(s.step===7&&s.bell?'fetch':s.step===10&&s.propped?'aside':('h'+(s.step+1)) as Copy)};}
export function available(s:FairState,id:Site){
 if(id==='tracks')return !s.tracks;if(id==='entry')return s.tracks;if(id==='back')return true;if(id==='relic')return s.step===12;
 return id===goalSite(s)||s.step===7&&(id==='rails'||id==='bell');}
export function choices(s:FairState,id:Site):Copy[]{
 switch(id){case 'rack':return s.count?['open']:['count'];case 'ride':return ['next',s.looking?'out':'down','land'];case 'bench':return [s.wedge?'pin':'base'];case 'plate':return ['lift'];
 case 'palm':return ['hand'];case 'photo':return s.turned?['tent','star']:['turn'];case 'booth':return s.step===6?['music','shade']:['flip','bait','expose'];
 case 'roll':return s.adjust===0?['splice','test']:s.adjust===1?['empty','test']:['test'];
 case 'silk':return [...(s.adjust&1?[]:['first'] as const),...(s.adjust&2?[]:['second'] as const),'lamp'];
 case 'rails':return [...(s.rails&1?[]:['left'] as const),...(s.rails&2?[]:['right'] as const)];
 case 'bell':return ['hang'];case 'mural':return s.panels===0?['round','socket']:s.panels===1?['unroll']:['align'];
 case 'cart':return [(['mount','number','watch'] as const)[s.cart]??'watch'];case 'gate':return ['prop'];
 case 'decision':return ['paradeEnd','restEnd'];case 'parade':return ['march'];case 'rest':return [s.unbell?'sit':'unbell'];default:return [];}}
export type Result={msg?:Copy;changed?:boolean;close?:boolean;travel?:'fair'|'parking';clue?:Copy};
function say(msg:Copy,close=false):Result{return {msg,changed:true,close};}
function advance(s:FairState,msg:Copy,clue?:Copy):Result{s.step++;return {...say(msg,true),clue};}
export function log(s:FairState,msg:Copy){s.last=msg;if(s.history[s.history.length-1]!==msg){s.history.push(msg);if(s.history.length>60)s.history.shift();}}
export function callFour(s:FairState,p:Pos):Result{
 if(!s.hand||s.step<3||s.step>=12||s.propped&&s.step===10)return {};
 if(s.follow){s.follow=false;return say('waiting');}
 if(distance(s,p)>3.3)return say('closer');if(s.step===7&&s.gap&&!s.bell)return say('gap');
 s.follow=true;return say('ready');
}
export function act(s:FairState,id:Site,k:Copy|'use'):Result{
 if(!available(s,id))return {};
 if(k==='use'){
  if(id==='tracks'){s.tracks=true;return say('notice');}
  if(id==='entry'){s.entered=true;return {...say('welcome'),travel:'fair'};}
  if(id==='back')return {changed:true,travel:'parking'};
  if(id==='relic')return say(s.choice==='parade'?'endingP':'endingR');return {};
 }
 if(!choices(s,id).includes(k))return {};
 switch(id){
 case 'rack':if(k==='count'){s.count=true;return say('five');}return advance(s,'admitted');
 case 'ride':if(k==='next'){s.platform=(s.platform+1)%6;return {changed:true};}if(k==='down'||k==='out'){s.looking=k==='down';return {changed:true};}
  return s.looking&&s.platform===3?advance(s,'found'):say('lookPlate');
 case 'bench':s.wedge++;return s.wedge===2?say('wedged',true):{changed:true};
 case 'plate':return advance(s,'freed');
 case 'palm':if(!s.arrived)return say('approaching');s.hand=true;return say('narti',true);
 case 'photo':if(k==='turn'){s.turned=true;return {changed:true};}return k==='star'?advance(s,'history','history'):say('wrongPhoto');
 case 'booth':
  if(s.step===6){s.route=k==='music'?'organ':'screen';return say(s.route==='organ'?'repeat':'loom',true);}
  if(distance(s,sites.booth)>4.3)return say('bring',true);
  if(k==='expose'){s.tears=3;s.ripTime=0;s.catches++;s.follow=false;s.x=s.safeX;s.z=s.safeZ;return say('caught',true);}
  s.tears=2;s.plate=k==='flip'?'blank':'cart';return advance(s,'safe');
 case 'roll':if(k==='test')return s.adjust===2?advance(s,'songClear'):say('tryAgain');
  s.adjust=k==='splice'?1:2;return {changed:true};
 case 'silk':if(k==='lamp')return s.adjust===3?advance(s,'shadowClear'):say('tryAgain');s.adjust|=k==='first'?1:2;return {changed:true};
 case 'rails':if(!s.gap)return say('bring',true);s.rails|=k==='left'?1:2;return {changed:true,close:s.rails===3};
 case 'bell':if(!s.gap||s.rails!==3)return say('tryAgain');s.bell=true;return say('fetch',true);
 case 'mural':if(k==='round')return say('wrongPhoto');s.panels++;return s.panels===3?advance(s,'painted','painted'):{changed:true};
 case 'cart':s.cart++;if(s.cart===2)s.plate='cart';return s.cart===3?advance(s,'fooled'):{changed:true};
 case 'gate':if(distance(s,gateLine)>4.25)return say('bring',true);s.follow=false;s.propped=true;return say('aside',true);
 case 'decision':s.choice=k==='paradeEnd'?'parade':'rest';return say(s.choice==='parade'?'paradeEnd':'restEnd',true);
 case 'parade':case 'rest':if(distance(s,sites[id])>4)return say('bring',true);
  if(k==='unbell'){s.unbell=true;return {changed:true};}
  s.follow=false;return advance(s,id==='parade'?'endingP':'endingR',id==='parade'?'starGift':'bellGift');
 default:return {};
 }}
/** Companion navigation uses the same open doorways and collisions as the player. */
export function tick(s:FairState,p:Pos,dt:number,move:(target:Pos,dt:number)=>void):Result|null{
 if(dt<=0||s.step<3||s.step>=12)return null;
 if(!s.arrived){move(stall,dt);if(distance(s,stall)<.45){s.arrived=true;return {changed:true};}return null;}
 if(s.step===10&&s.propped){if(distance(p,gateLine)<1.85)return null;move(outside,dt);if(distance(s,outside)<.5)return advance(s,'outside');return null;}
 if(s.step===5&&s.follow&&distance(s,sites.booth)<3.8){
  s.ripTime+=dt;s.tears=Math.min(2,1+Math.floor(s.ripTime/1.5));
  if(s.ripTime>=4.8&&p.x>sites.booth.x+.8)return act(s,'booth','expose');
 }
 if(!s.follow)return null;
 let target=p;
 if(s.step===7&&!s.bell&&p.x>7.45&&p.z>=-196&&p.z<=-172){target={x:7.5,z:Math.max(-192,Math.min(-176,p.z))};}
 if(s.step===7&&s.bell&&p.x>9.6&&s.x<10.4){
  target={x:Math.abs(s.z+184.4)>.7&&s.x<8.3?7.65:11.2,z:-184.4};
 }
 if(distance(s,target)>(target===p?1.12:.18))move(target,dt);
 if(s.step===7&&!s.gap&&s.x>6.9&&s.z>-196&&s.z<-172&&p.x>7.45){s.follow=false;s.gap=true;s.safeX=s.x;s.safeZ=s.z;return say('gap');}
 if(s.step===7&&s.bell&&s.x>10.8&&p.x>10.8&&s.z>-196&&s.z<-172){s.crossed=true;s.safeX=s.x;s.safeZ=s.z;return advance(s,'crossed');}
 if(s.step===3&&s.hand&&s.boards<2&&distance(s,boards[s.boards])<1.65){s.boards++;
  if(s.boards===2){s.safeX=s.x;s.safeZ=s.z;return advance(s,'trusted');}return say('boardOne');}
 return null;
}
