import {point,type AuctionDoor,type Site} from './auction-layout';
import {isCopy,line,type Copy} from './auction-script';

export function newAuction(){return {
 step:0,entered:false,lesson:0,side:false,held:false,raised:false,unstacked:false,crate:0,turns:[0,0,0],sample:0,tara:0,loaded:false,
 stairs:false,cart:0,cartTime:0,route:'' as ''|'upper'|'lower',crossed:false,chair:0,dx:-2,dy:1,misses:0,evidence:false,
 shortcut:false,lot:0,announced:false,buyer:0,decision:'' as ''|'boat'|'sale',speech:'' as ''|Copy,last:'' as ''|Copy
};}
export type AuctionState=ReturnType<typeof newAuction>;
export type Act=Copy|'use';
export type Result={msg?:Copy;clue?:Copy;close?:boolean;travel?:'market'|'dock'|'bay';changed?:boolean};
export function readAuction(raw:unknown){
 const s=newAuction();if(!raw||typeof raw!=='object')return s;const o=raw as Partial<AuctionState>;
 const bounds={step:[0,12],lesson:[0,2],crate:[0,2],sample:[0,3],tara:[0,3],cart:[0,4],cartTime:[0,5],chair:[0,2],dx:[-3,3],dy:[-2,2],misses:[0,2],lot:[0,4],buyer:[0,2]} as const;
 for(const name of Object.keys(bounds) as (keyof typeof bounds)[]){const v=o[name];if(typeof v==='number'&&Number.isFinite(v)){const [lo,hi]=bounds[name];s[name]=Math.max(lo,Math.min(hi,name==='cartTime'?v:Math.floor(v)));}}
 for(const name of ['entered','side','held','raised','unstacked','loaded','stairs','crossed','evidence','shortcut','announced'] as const)s[name]=o[name]===true;
 if(Array.isArray(o.turns)&&o.turns.length===3&&o.turns.every(n=>Number.isInteger(n)&&n>=0&&n<=3))s.turns=[...o.turns];
 if(o.route==='upper'||o.route==='lower')s.route=o.route;if(o.decision==='boat'||o.decision==='sale')s.decision=o.decision;if(isCopy(o.last))s.last=o.last;if(isCopy(o.speech))s.speech=o.speech;return s;
}
export const ending=(s:AuctionState)=>s.step===12?line(s.decision==='boat'?'endingBoat':'endingSale'):'';
const gates:Record<AuctionDoor,number>={hallDoor80:1,storeDoor80:3,scaleDoor80:4,laneDoor80:5,sortDoor80:6,quayDoor80:7,boothDoor80:7,gate80:12};
export const gate=(s:AuctionState,id:AuctionDoor)=>id==='gate80'?s.shortcut:s.step>=gates[id];
export function objective(s:AuctionState,room=''){
 const list:Site[]=['lid',!s.entered||room==='loading'?'entry':'practice','bench','stack','scale',s.cart>=3?'unload':s.stairs&&s.cart===0?'signal':'flag','stool','copies','hear',s.shortcut?'rostrum':'gate','rostrum','deliver','back'];
 const id=room==='loading'&&s.step>0&&s.step<12?'entry':list[s.step];
 return {...point(id),title:s.step===12?line(s.decision==='boat'?'supper':'receipt'):line(('m'+(s.step+1)) as Copy),detail:ending(s)||line(('h'+(s.step+1)) as Copy)};
}
export function available(s:AuctionState,id:Site){
 switch(id){
 case 'lid':return !s.step;case 'entry':return s.step>0;case 'back':return true;case 'keepsake':return s.step===12;
 case 'practice':return s.step===1;case 'bench':return s.step===2;case 'stack':return s.step===3;case 'scale':return s.step===4;
 case 'flag':return s.step===5&&(s.cart===0||s.cart===2);case 'overlook':return s.step===5&&!s.stairs&&s.cart===0;
 case 'signal':return s.step===5&&s.stairs&&s.cart===0;case 'unload':return s.step===5&&s.cart===4;
 case 'stool':return s.step===6;case 'copies':return s.step===7;case 'hear':return s.step===8;
 case 'gate':return s.step>=9&&!s.shortcut;case 'rostrum':return s.shortcut&&(s.step===9||s.step===10);case 'deliver':return s.step===11;
 }}
export function choices(s:AuctionState,id:Site):Copy[]{
 switch(id){
 case 'practice':return !s.lesson?['bid','flip']:['flip',s.side?'bars':'bid'];
 case 'bench':return s.raised?['bars','number']:s.held?['call','confirm']:['hold','confirm'];
 case 'stack':return s.unstacked?['prev','next','rotate','pick']:['separate'];
 case 'scale':return ['full','empty','ice','tare','read'];
 case 'flag':return s.cart===0?['bay']:['send'];case 'overlook':return ['stairs'];
 case 'stool':return !s.chair?['lift']:s.chair===1?['sit']:['flip','slide'];
 case 'copies':return ['left','right','up','down','check',...(s.misses>=2?['assist' as const]:[])];
 case 'hear':return s.evidence?['six','eleven']:['number','stripes'];
 case 'rostrum':if(s.step===10)return !s.announced?['announce']:!s.buyer?['withdraw','reopen']:s.buyer===1?['show','confirm']:['confirm'];
  return ([['four','weighAgain'],['confirm'],['seven','weighAgain'],['seven'],['confirm']] as Copy[][])[s.lot];
 case 'deliver':return [s.decision==='boat'?'handCrate':'handCash'];default:return [];
 }}
export function cartPose(s:AuctionState){
 const t=Math.min(1,Math.max(0,(s.cartTime-.75)/3));
 if(s.cart===1)return {x:13.1-1.4*t,z:-119.9+1.4*t};
 if(s.cart===2)return {x:11.7,z:-118.5};
 if(s.cart===3){const high=s.route==='upper';return {x:(high?13.1:11.7)+(5.65-(high?13.1:11.7))*t,z:high?-119.9:-118.5-1.4*t};}
 return {x:s.cart===4?5.65:13.1,z:-119.9};
}
export function act(s:AuctionState,id:Site,k:Act):Result{
 if(!available(s,id))return {};
 const say=(msg:Copy,close=false):Result=>({msg,changed:true,close});
 const advance=(msg:Copy,clue?:Copy):Result=>{s.step++;return {...say(msg,true),clue};};
 if(k==='use'){
  if(id==='lid')return advance('opened');
  if(id==='entry'){s.entered=true;return {travel:'market',...say('welcome')};}
  if(id==='back')return {travel:'dock',...(s.step===12?say(s.decision==='sale'?'endingSale':'endingBoat'):{})};
  if(id==='keepsake')return say(s.decision==='boat'?'endingBoat':'endingSale');
  if(id==='signal'){s.route='upper';s.cart=3;s.cartTime=0;return say('moving');}
  if(id==='unload')return s.crossed?advance('received'):say(s.route==='upper'?'crossAbove':'crossBelow');
  if(id==='gate'){s.shortcut=true;return say('shortcut');}
  return {};
 }
 if(!choices(s,id).includes(k))return {};
 switch(id){
 case 'practice':
  if(k==='flip'){s.side=!s.side;return say('tutor');}
  if(k==='bid'&&!s.side){s.lesson=1;return say('bidOk');}
  if(k==='bars'&&s.side&&s.lesson){s.side=false;return advance('ridgeOk');}return say('tutor');
 case 'bench':
  if(k==='confirm'){s.held=s.raised=false;return say('repeat');}
  if(k==='hold'){s.held=true;return say('stopped');}
  if(k==='call'){s.raised=true;return say('turned');}
  return k==='bars'?advance('turned','turned'):say('turned');
 case 'stack':
  if(k==='separate'){s.unstacked=true;return say('separated');}
  if(k==='pick')return s.crate===1&&s.turns[1]===2?advance('found','found'):say('wrongCrate');
  if(k==='rotate')s.turns[s.crate]=(s.turns[s.crate]+1)%4;else s.crate=(s.crate+(k==='prev'?2:1))%3;return {changed:true};
 case 'scale':
  if(k==='full'){s.loaded=true;s.sample=1;return say('gross');}
  if(k==='empty'||k==='ice'){s.sample=k==='empty'?2:3;return {changed:true};}
  if(k==='tare'){if(s.sample<2)return say('tareHint');s.tara|=s.sample===2?1:2;s.sample=1;return {changed:true};}
  return s.loaded&&s.tara===3&&s.sample===1?advance('net','net'):say('tareHint');
 case 'flag':
  if(k==='bay'){s.route='lower';s.cart=1;s.cartTime=0;return say('wheel',true);}
  if(s.cart!==2)return say('waitCart');s.cart=3;s.cartTime=0;return say('moving',true);
 case 'overlook':s.stairs=true;return say('upper',true);
 case 'stool':
  if(k==='flip'){s.side=!s.side;return {changed:true};}
  if(k==='lift'||k==='sit'){s.chair++;return say(s.chair===2?'seated':'stool');}
  return s.side?advance('signal','signal'):say('seated');
 case 'copies':
  if(k==='assist'){s.dx=s.dy=0;return {changed:true};}
  if(k==='check'){if(s.dx===0&&s.dy===0)return advance('copyOk','copyOk');s.misses=Math.min(2,s.misses+1);return say('miss');}
  s.dx=Math.max(-3,Math.min(3,s.dx+Number(k==='right')-Number(k==='left')));
  s.dy=Math.max(-2,Math.min(2,s.dy+Number(k==='down')-Number(k==='up')));return {changed:true};
 case 'hear':
  if(k==='stripes'){s.evidence=true;return say('net');}
  if(k==='six')return advance('story','story');return say('askProof');
 case 'rostrum':
  if(s.step===9){
   if(k==='four'||k==='seven'&&s.lot===3){s.lot++;return say('accepted');}
   if(k==='weighAgain'&&s.lot===2){s.lot++;return say('rechecked');}
   if(k==='confirm'){if(s.lot===4)return advance('finalLot');s.lot++;return say('lotB');}
   return say(s.lot===0?'lotA':'lotB');
  }
  if(k==='announce'){s.announced=true;return say('declared');}
  if(k==='reopen'){s.buyer=1;return say('newBid');}
  if(k==='show'){s.buyer=2;return say('valid');}
  if(k==='confirm'&&s.buyer===1)return say('newBid');
  s.decision=k==='withdraw'?'boat':'sale';return advance(s.decision==='boat'?'pulled':'sold');
 case 'deliver':return s.decision==='boat'?advance('endingBoat','supper'):advance('endingSale','receipt');
 default:return {};
 }}
export function tick(s:AuctionState,p:{x:number;z:number},room:string,dt:number):Result|null{
 if(room!=='lane80'||s.step!==5)return null;
 const onWalkway=p.z<-122.75&&p.x<11.2&&p.x>7;
 if(!s.crossed&&((s.route==='upper'&&onWalkway)||(s.route==='lower'&&p.x>7&&p.x<10.6&&p.z>=-122.75)))s.crossed=true;
 if(s.cart!==1&&s.cart!==3)return null;s.cartTime=Math.min(4,s.cartTime+dt);
 const pos=cartPose(s);
 if(s.cartTime>.75&&s.cartTime<3.65&&Math.hypot(pos.x-p.x,pos.z-p.z)<.67){s.cart=0;s.cartTime=0;s.route='';s.crossed=false;return {changed:true,msg:'caught',travel:'bay'};}
 if(s.cartTime<3.75)return null;s.cart=s.cart===1?2:4;return {changed:true,msg:s.cart===2?'wheel':'arrived'};
}
