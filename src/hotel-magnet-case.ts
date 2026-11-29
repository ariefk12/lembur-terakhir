import type {HotelEffect,HotelState} from './hotel-case';
import {MAGNET_POINTS as P,MAGNET_COILS,MAGNET_RANGE,MAGNET_RAILS,MAGNET_BAY,magnetInside,type MagnetBodyId,type MagnetPoint} from './hotel-magnet-layout';
export type MagnetPole='N'|'S';
export type MagnetCoil='off'|MagnetPole;
export type MagnetBlocker='none'|'player'|'ghost'|'plateA'|'plateB'|'gate';
export type MagnetAction='briefing'|'demo'|'instructions'|'inspect'|'plates'|'aOff'|'aN'|'aS'|'bOff'|'bN'|'bS'|'off'|'pinA'|'pinB'|'gate'|'check'|'shortcut'|'token'|'record'|'exit'|'report';
export interface MagnetCommand {kind:'magnet';action:MagnetAction}
export interface MagnetBody {x:number;velocity:number;pole:MagnetPole;pinned:boolean;blocked:MagnetBlocker}
export interface MagnetState {
 started:boolean;briefed:boolean;copyOwned:boolean;copyFromClock:boolean;instructionsRead:boolean;platesRead:boolean;
 demo:'new'|'watch'|'done';demoStage:'push'|'coastPush'|'pull'|'coastPull';demoClock:number;demoAborted:boolean;grace:number;
 coils:{a:MagnetCoil;b:MagnetCoil};bodies:Record<MagnetBodyId,MagnetBody>;
 gate:{open:number;target:0|1;blocked:MagnetBlocker};eastVisited:boolean;shortcutOpen:boolean;
 checked:boolean;tokenTaken:boolean;recorded:boolean;exitOpen:boolean;reportRead:boolean;
}
export interface MagnetBodyPose extends MagnetPoint {velocity:number;pole:MagnetPole;pinned:boolean}
export type MagnetMoveSweep=(id:MagnetBodyId,before:MagnetBodyPose,next:MagnetBodyPose,player:MagnetPoint)=>true|false|Exclude<MagnetBlocker,'none'>;
export type MagnetGateSweep=(beforeOpen:number,nextOpen:number,player:MagnetPoint)=>true|false|Exclude<MagnetBlocker,'none'>;
export const MAGNET_INSTRUCTIONS='HALAMAN DINAMO · 07.45–08.00\nKutub sejenis MENOLAK; berlawanan MENARIK. Dua medan dijumlah menurut jarak dan posisi. MATI memutus gaya, tetapi benda masih melambat.\nPelat I bertanda N, pelat II bertanda S; keduanya perlu sampai takik kanan dan dipin satu per satu. Pin hanya masuk saat dua kumparan mati, pelat diam dan lubang sejajar. Pelat terpin tetap ketika medan dibalik.\nBuka pintas dari dalam. Arahkan penunggu N ke bilik kanan, matikan dua medan, tunggu diam, lalu tutup sekat dari luar dan periksa.';
export const MAGNET_BODY_IDS:MagnetBodyId[]=['plateA','plateB','ghost'];
export const MAGNET_MAX_SPEED=1.35,MAGNET_OFF_BRAKE=.6,MAGNET_DRAG=.65,MAGNET_COIL_STRENGTH=1.6;
const EPS=1e-8,SOCKET_TOLERANCE=.04;
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
const dist=(a:MagnetPoint,b:MagnetPoint)=>Math.hypot(a.x-b.x,a.z-b.z);
const toward=(n:number,t:number,d:number)=>Math.abs(t-n)<=d+EPS?t:n+Math.sign(t-n)*d;
const reject=(message:string):HotelEffect=>({ok:false,message});
function effect(message:string,id?:string,title?:string):HotelEffect{return{ok:true,message,evidence:id?{id:'magnet_'+id+'40',title:title!,note:message}:undefined};}
function body(x:number,pole:MagnetPole):MagnetBody{return{x,velocity:0,pole,pinned:false,blocked:'none'};}
export function newMagnet():MagnetState{return{
 started:false,briefed:false,copyOwned:false,copyFromClock:false,instructionsRead:false,platesRead:false,
 demo:'new',demoStage:'push',demoClock:0,demoAborted:false,grace:0,coils:{a:'off',b:'off'},
 bodies:{plateA:body(139,'N'),plateB:body(143,'S'),ghost:body(141,'N')},gate:{open:1,target:1,blocked:'none'},eastVisited:false,shortcutOpen:false,
 checked:false,tokenTaken:false,recorded:false,exitOpen:false,reportRead:false,
};}
export function magnetPowerOff(v:MagnetState):boolean{return v.coils.a==='off'&&v.coils.b==='off';}
export function magnetAllStopped(v:MagnetState):boolean{return MAGNET_BODY_IDS.every(id=>v.bodies[id].velocity===0);}
export function magnetBodyPoint(v:MagnetState,id:MagnetBodyId):MagnetBodyPose{return{x:v.bodies[id].x,z:MAGNET_RAILS[id].z,velocity:v.bodies[id].velocity,pole:v.bodies[id].pole,pinned:v.bodies[id].pinned};}
export function magnetGhostPoint(v:MagnetState):MagnetBodyPose&{yaw:number}{return{...magnetBodyPoint(v,'ghost'),yaw:-Math.PI/2};}
export function magnetForces(v:MagnetState,id:MagnetBodyId):{a:number;b:number;net:number}{
 const p=magnetBodyPoint(v,id),values=(['a','b']as const).map(key=>{
  const pole=v.coils[key],c=MAGNET_COILS[key];if(pole==='off')return 0;
  const dx=p.x-c.x,d=Math.hypot(dx,p.z-c.z);if(d>=MAGNET_RANGE||d<EPS)return 0;
  const direction=pole===p.pole?1:-1,falloff=1-d/MAGNET_RANGE;
  return direction*dx/Math.max(d,1.8)*MAGNET_COIL_STRENGTH*falloff*falloff;
 });return{a:values[0],b:values[1],net:values[0]+values[1]};
}
export function magnetBodyForce(v:MagnetState,id:MagnetBodyId):number{return magnetForces(v,id).net;}
export function magnetControlPoint(_v:MagnetState,player?:MagnetPoint):MagnetPoint{const controls=[P.westControl,P.eastControl,P.southControl];return player?controls.reduce((a,b)=>dist(player,a)<=dist(player,b)?a:b):P.westControl;}
export function magnetActionPoint(v:MagnetState,action:MagnetAction,player?:MagnetPoint):MagnetPoint{
 if(['aOff','aN','aS','bOff','bN','bS','off','inspect'].includes(action))return magnetControlPoint(v,player);
 if(action==='plates'&&player)return dist(player,P.pinA)<=dist(player,P.pinB)?P.pinA:P.pinB;
 return P[action];
}
export function magnetSocketAligned(v:MagnetState,id:'plateA'|'plateB'):boolean{return Math.abs(v.bodies[id].x-MAGNET_RAILS[id].socketX)<=SOCKET_TOLERANCE;}
export function magnetInsideBay(v:MagnetState):boolean{const g=v.bodies.ghost;return g.x-.38>MAGNET_BAY.minX+.08&&g.x+.38<MAGNET_BAY.maxX-.08;}
export function magnetPinReason(v:MagnetState,id:'plateA'|'plateB'):string{
 if(!magnetPowerOff(v))return'Matikan KEDUA kumparan sebelum memasang atau melepas pin.';
 if(v.bodies[id].velocity!==0)return'Pelat masih melambat; tunggu laju benar-benar nol.';
 if(!magnetSocketAligned(v,id))return'Lubang belum sejajar takik kanan. Atur medan dan bawa pelat sampai batas rel.';
 return v.bodies[id].pinned?'Pin terpasang; pelat tetap di tempat saat medan dibalik.':'Daya mati, pelat diam dan lubang sejajar; pin dapat dipasang.';
}
export function magnetPlateInspection(v:MagnetState):string{return'PELAT SERVIS · dua kutub permanen\n'+(['plateA','plateB']as const).map((id,i)=>'Pelat '+(i+1)+' · '+v.bodies[id].pole+' · '+(v.bodies[id].pinned?'TERPIN':'BEBAS')+' · x '+v.bodies[id].x.toFixed(2)+' m · laju '+v.bodies[id].velocity.toFixed(2)+' m/detik\n'+magnetPinReason(v,id)).join('\n')+'\nKedua takik di ujung kanan x151 m. Pin dapat dilepas untuk memperbaiki susunan; komponen tidak hilang.';}
export function magnetInspection(v:MagnetState):string{
 const rows=MAGNET_BODY_IDS.map(id=>{const b=v.bodies[id],f=magnetBodyForce(v,id);return(id==='ghost'?'PENUNGGU N':id==='plateA'?'PELAT I N':'PELAT II S')+' · '+(b.pinned?'TERPIN':b.blocked!=='none'?'TERTAHAN '+b.blocked.toUpperCase():Math.abs(f)<.0001?b.velocity!==0?'MELAMBAT':'DIAM / GAYA BERIMBANG':'MEDAN AKTIF')+' · gaya '+f.toFixed(2)+' / laju '+b.velocity.toFixed(2);});
 return'KUMPARAN A '+v.coils.a.toUpperCase()+' / B '+v.coils.b.toUpperCase()+'\n'+rows.join('\n')+'\nPanah gaya = jumlah dua medan; panah gerak = laju sebenarnya. Medan mati tidak langsung menghapus laju.\nSekat '+Math.round(v.gate.open*100)+'% terbuka'+(v.gate.blocked!=='none'?' · TERTAHAN '+v.gate.blocked:'')+'; pemeriksaan '+(v.checked?'SAH':'belum sah')+'.';
}
export interface MagnetReadyRow {id:string;label:string;ok:boolean}
/** Readonly readiness, derived from the same predicates as the physical check. */
export function magnetIsolationChecklist(v:MagnetState):MagnetReadyRow[]{return[
 {id:'pinA',label:'Pelat I terkunci di takik',ok:v.bodies.plateA.pinned},
 {id:'pinB',label:'Pelat II terkunci di takik',ok:v.bodies.plateB.pinned},
 {id:'shortcut',label:'Pintas kembali sudah dibuka',ok:v.shortcutOpen},
 {id:'fields',label:'Kedua medan mati',ok:magnetPowerOff(v)},
 {id:'stopped',label:'Penunggu benar-benar diam',ok:v.bodies.ghost.velocity===0},
 {id:'inside',label:'Seluruh tubuh Penunggu di dalam bilik',ok:magnetInsideBay(v)},
 {id:'gate',label:'Sekat selesai menutup',ok:v.gate.open===0&&v.gate.target===0},
];}
export function magnetCoilOptions(v:MagnetState):{action:MagnetAction;coil:'a'|'b'|'both';mode:'off'|'N'|'S';label:string;active:boolean;reason:string}[]{return(['aOff','aN','aS','bOff','bN','bS','off']as MagnetAction[]).map(action=>{
 const coil=action==='off'?'both':action[0]as'a'|'b',mode=action==='off'||action.endsWith('Off')?'off':action.endsWith('N')?'N':'S';
 const reason=!v.briefed?'Baca tugas pos dahulu.':v.checked?'Isolasi sudah sah; medan dipertahankan mati.':action==='off'?'':v.demo!=='done'?'Amati contoh sampai selesai; pemutus dua medan tetap tersedia.':mode!=='off'&&(v.gate.open!==1||v.gate.target!==1)?'Buka sekat penuh sebelum menyalakan atau membalik medan.':'';
 return{action,coil,mode,label:coil==='both'?'Matikan keduanya':mode==='off'?'Mati':mode==='N'?'N △':'S □',active:coil==='both'?magnetPowerOff(v):v.coils[coil]===mode,reason};
});}
export function magnetAction(state:HotelState,action:MagnetAction,player?:MagnetPoint):HotelEffect{
 const v=state.magnet;
 if(!state.active)return reject('Lanjutkan perjalanan Halaman Dinamo dahulu.');
 if(player&&dist(player,magnetActionPoint(v,action,player))>2.1)return reject('Dekati pos kumparan, pin atau sekat yang ingin digunakan.');
 if(action==='briefing'){
  if(v.briefed)return effect('Kunci kedua pelat pada takik, buka pintas lalu isolasi Penunggu dengan daya padam dan tubuh diam.');
  if(!v.started&&!state.clock.recorded)return reject('Catat lembar pergantian Rumah Jam sebelum membawa salinan ke Halaman Dinamo.');
  v.started=v.briefed=v.copyOwned=true;v.copyFromClock=state.clock.recorded;
  return effect(v.copyFromClock?'Lembar pencatatan asli 07.45 diterima di pos dinamo. Amati tanda kutub sebelum menyalakan medan.':'Pos menyediakan salinan awal lembar pencatatan. Amati Penunggu dari pagar aman sebelum menyalakan medan.','brief','Halaman Dinamo · Salinan Pencatatan');
 }
 if(!v.briefed)return reject('Baca tugas pos dinamo dahulu.');
 if(action==='instructions'){v.instructionsRead=true;return effect(MAGNET_INSTRUCTIONS,'instructions','Instruksi Kutub Berlawanan');}
 if(action==='inspect')return effect(magnetInspection(v));
 if(action==='plates'){v.platesRead=true;return effect(magnetPlateInspection(v),'plates','Dua Pelat Servis');}
 if(action==='off'){
  v.coils.a=v.coils.b='off';if(v.demo==='watch'){v.demoStage='coastPull';v.demoClock=0;v.demoAborted=true;}
  return effect('Kedua medan diputus. Panah gaya padam; laju tidak dihapus. Tunggu benda melambat sampai benar-benar diam.');
 }
 if(action==='demo'){
  if(v.checked)return effect('Penunggu sudah diam di balik sekat. Tanda kutub tetap dapat dilihat melalui jendela.');
  if(v.demo==='watch')return effect(v.demoAborted?'Contoh sudah diputus. Tunggu sisa gerak berhenti sebelum mengulang dari posisi sebenarnya.':'Tetap di pagar. Amati penolakan N, tarikan S dan sisa gerak sesudah daya mati.');
  if(!magnetPowerOff(v)||!magnetAllStopped(v)||v.gate.open!==1||v.gate.target!==1)return reject('Matikan medan, tunggu seluruh benda diam dan buka sekat penuh sebelum mengulang contoh.');
  v.demo='watch';v.demoStage='push';v.demoClock=0;v.demoAborted=false;v.coils.a='N';v.coils.b='off';
  return effect('Contoh dari posisi sebenarnya: kumparan A bertanda N menolak magnet N pada dada. Lalu daya diputus, benda melambat dan kutub S menariknya kembali.');
 }
 if(v.demo!=='done')return reject(v.demo==='watch'?'Amati contoh aman sampai tarikan dan perlambatan selesai.':'Amati contoh Penunggu dari pagar dahulu.');
 if(action==='shortcut'){
  if(!v.eastVisited||player&&player.x<=141)return reject('Buka gerendel pintas dari sisi dalam timur lapangan setelah mengitari rel.');v.shortcutOpen=true;
  return{...effect('Pintu pintas utara terbuka dari dalam menuju pos dan Rumah Jam.'),cue:'door',cuePosition:{...P.shortcut,y:1.2}};
 }
 if(action==='token'){if(!v.checked)return reject('Sahkan isolasi setelah kedua pin, medan padam, tubuh diam dan sekat tertutup.');v.tokenTaken=true;return effect('Lembar pemeriksaan muncul pada baki jalan pagi. Ambil untuk pencatatan akhir.','token','Lembar Pemeriksaan Dinamo');}
 if(action==='record'){if(!v.tokenTaken||!v.checked)return reject('Bawa lembar pemeriksaan isolasi yang sah dahulu.');v.recorded=true;return effect('Lembar pemeriksaan serta salinan 07.45 dicatat. Gerbang jalan pagi dapat dibuka.','record','Pencatatan Dinamo Selesai');}
 if(action==='exit'){if(!v.recorded)return reject('Catat lembar pemeriksaan di pos pagi dahulu.');v.exitOpen=true;return{...effect('Gerbang jalan pagi terbuka menuju laporan 08.00.'),cue:'door',cuePosition:{...P.exit,y:1.2}};}
 if(action==='report'){if(!v.exitOpen)return reject('Buka gerbang jalan pagi sesudah pencatatan.');v.reportRead=true;return effect(magnetReport(v),'report','Kutub Berlawanan · 08.00');}
 if(v.checked)return reject('Isolasi sudah disahkan; medan dan sekat dipertahankan aman. Lanjutkan pencatatan pagi.');
 if(['aOff','aN','aS','bOff','bN','bS'].includes(action)){
  const coil=action[0]as'a'|'b',pole=action.endsWith('Off')?'off':action.endsWith('N')?'N':'S';
  if(pole!=='off'&&(v.gate.open!==1||v.gate.target!==1))return reject('Buka sekat isolasi penuh sebelum menyalakan atau membalik medan.');
  v.coils[coil]=pole;return effect('Kumparan '+coil.toUpperCase()+' → '+(pole==='off'?'MATI. Gaya dari kumparan lain tetap berlaku; sisa laju masih melambat.':pole+'. Panah memperlihatkan jumlah pengaruh dua medan menurut posisi serta kutub permanen.'));
 }
 if(action==='pinA'||action==='pinB'){
  const id=action==='pinA'?'plateA':'plateB',b=v.bodies[id];if(!magnetPowerOff(v)||b.velocity!==0||!magnetSocketAligned(v,id))return reject(magnetPinReason(v,id));
  b.pinned=!b.pinned;b.blocked='none';return effect('Pin pelat '+(id==='plateA'?'I':'II')+(b.pinned?' masuk. Pelat tetap pada takik walau medan dibalik.':' dilepas. Pelat kembali dapat bergerak dengan medan.'),b.pinned?id:undefined,b.pinned?'Pelat '+(id==='plateA'?'I':'II')+' Terkunci':undefined);
 }
 if(action==='gate'){
  if(v.gate.target===0){v.gate.target=1;v.gate.blocked='none';return effect('Sekat dibuka kembali. Tunggu terbuka penuh sebelum mengatur medan.');}
  if(!v.bodies.plateA.pinned||!v.bodies.plateB.pinned)return reject('Kunci kedua pelat pada takik servis sebelum menutup isolasi.');
  if(!v.shortcutOpen)return reject('Buka pintas dari dalam agar jalan kembali tersedia sebelum isolasi.');
  if(!magnetPowerOff(v))return reject('Matikan KEDUA medan sebelum menutup sekat isolasi.');
  if(v.bodies.ghost.velocity!==0)return reject('Penunggu masih melambat; tunggu laju benar-benar nol sebelum menutup sekat.');
  if(!magnetInsideBay(v))return reject('Tubuh Penunggu belum seluruhnya di dalam tanda aman bilik. Atur medan kembali dengan sekat terbuka.');
  if(player&&magnetInside(player,MAGNET_BAY))return reject('Keluar dari bilik dan gunakan tuas sekat dari luar.');
  v.gate.target=0;v.gate.blocked='none';return effect('Sekat menutup bertahap dari luar. Tubuh yang melintang atau berada di dalam menahan penutupan. Penunggu tetap terlihat melalui jendela.');
 }
 if(action==='check'){
  if(!v.bodies.plateA.pinned||!v.bodies.plateB.pinned)return reject('Kedua pelat belum terkunci pada takik servis.');
  if(!magnetPowerOff(v)||v.bodies.ghost.velocity!==0)return reject('Pemeriksaan menunggu kedua medan mati dan Penunggu diam.');
  if(!magnetInsideBay(v)||v.gate.open!==0||v.gate.target!==0)return reject('Pastikan Penunggu seluruhnya di dalam bilik dan sekat benar-benar tertutup.');
  v.checked=true;return effect('Isolasi sah: kedua pelat terpin, medan padam, Penunggu diam di balik sekat. Lembar pemeriksaan muncul di baki pos pagi.','checked','Isolasi Dinamo Sah');
 }
 return reject('Periksa kutub, gaya, laju atau pin pelat.');
}
function stepBody(v:MagnetState,id:MagnetBodyId,dt:number,player:MagnetPoint,canMove?:MagnetMoveSweep){
 const b=v.bodies[id],rail=MAGNET_RAILS[id];if(b.pinned){b.velocity=0;b.blocked='none';return;}
 const before=magnetBodyPoint(v,id),force=magnetBodyForce(v,id);
 let velocity=Math.abs(force)<.0001?toward(b.velocity,0,dt*MAGNET_OFF_BRAKE):clamp(b.velocity+(force-MAGNET_DRAG*b.velocity)*dt,-MAGNET_MAX_SPEED,MAGNET_MAX_SPEED);
 if(Math.abs(velocity)<EPS)velocity=0;
 let x=clamp(b.x+velocity*dt,rail.minX,rail.maxX);if(x===rail.minX&&velocity<0||x===rail.maxX&&velocity>0)velocity=0;
 const next={...before,x,velocity},safe=canMove?.(id,before,next,player)??true;
 if(safe===true){b.x=x;b.velocity=velocity;b.blocked='none';}
 else{b.velocity=0;b.blocked=safe===false?'player':safe;}
}
export function tickMagnet(state:HotelState,rawDt:number,player:MagnetPoint,canMove?:MagnetMoveSweep,canGate?:MagnetGateSweep):HotelEffect|null{
 if(!state.active||!Number.isFinite(rawDt)||rawDt<=0)return null;const v=state.magnet;if(!v.briefed||v.reportRead)return null;
 if(player.x>142&&player.x<158&&player.z>203&&player.z<228)v.eastVisited=true;
 let remaining=Math.min(rawDt,.25),result:HotelEffect|null=null;
 while(remaining>EPS){const dt=Math.min(.02,remaining);remaining-=dt;v.grace=Math.max(0,v.grace-dt);
  for(const id of MAGNET_BODY_IDS)stepBody(v,id,dt,player,canMove);
  if(v.gate.open!==v.gate.target){
   const next=toward(v.gate.open,v.gate.target,dt*.7),closing=next<v.gate.open;
   const playerInBay=player.x+.38>MAGNET_BAY.minX&&player.x-.38<MAGNET_BAY.maxX&&player.z+.38>MAGNET_BAY.minZ&&player.z-.38<MAGNET_BAY.maxZ;
   const safe=closing&&playerInBay?'player':canGate?.(v.gate.open,next,player)??true;
   if(safe===true){v.gate.open=next;v.gate.blocked='none';}else v.gate.blocked=safe===false?'player':safe;
  }else v.gate.blocked='none';
  if(v.demo==='watch'){
   v.demoClock+=dt;
   if(v.demoStage==='push'&&v.demoClock>=2.4){v.coils.a='off';v.coils.b='off';v.demoStage='coastPush';v.demoClock=0;}
   else if(v.demoStage==='coastPush'&&magnetAllStopped(v)&&v.demoClock>=.4){v.coils.a='S';v.coils.b='off';v.demoStage='pull';v.demoClock=0;}
   else if(v.demoStage==='pull'&&v.demoClock>=2.8){v.coils.a='off';v.coils.b='off';v.demoStage='coastPull';v.demoClock=0;}
   else if(v.demoStage==='coastPull'&&magnetAllStopped(v)&&v.demoClock>=.4){const aborted=v.demoAborted;v.demo=aborted?'new':'done';v.demoStage='push';v.demoClock=0;v.demoAborted=false;v.grace=aborted?0:3;result=aborted?effect('Contoh dihentikan aman. Seluruh benda sudah diam di posisi sebenarnya; ulangi dari pagar untuk mengamati kedua arah sebelum memakai alat.'):effect('Kutub sejenis menolak, berlawanan menarik. Sesudah medan diputus, tubuh serta pelat masih melambat sebelum diam. Jumlah dua medan berlaku menurut posisi, termasuk ketika saling mengimbangi.','rule','Aturan Tarik Tolak Dinamo');}
  }
 }
 const ghost=magnetGhostPoint(v);
 if(v.demo!=='watch'&&!v.checked&&v.grace===0&&dist(player,ghost)<1.05&&state.difficulty!=='explore'){
  state.caught++;v.grace=4;v.coils.a=v.coils.b='off';v.gate.target=1;v.gate.blocked='none';
  return{...effect('Serpihan Penunggu menyentuhmu. Pengaman memutus kedua medan dan mengembalikanmu ke pos bersama temuan. Laju benda tidak dihapus: semuanya tetap melambat, pin tetap terpasang dan posisi tidak diulang.'),caught:true,recovery:{...P.recovery},sanityPenalty:state.difficulty==='hard'?8:4};
 }
 return result;
}
function driveAction(v:MagnetState,direction:'right'|'left'):MagnetAction{
 const a=direction==='right'?'N':'S',b=direction==='right'?'S':'N';
 if(v.coils.a!==a)return a==='N'?'aN':'aS';if(v.coils.b!==b)return b==='N'?'bN':'bS';return'inspect';
}
export function magnetNextAction(v:MagnetState,_player?:MagnetPoint):MagnetAction{
 if(!v.briefed)return'briefing';if(v.demo!=='done')return'demo';
 if(v.checked)return!v.tokenTaken?'token':!v.recorded?'record':!v.exitOpen?'exit':'report';
 const progressed=v.eastVisited||v.shortcutOpen||v.bodies.plateA.pinned||v.bodies.plateB.pinned;
 if(!progressed){if(!v.instructionsRead)return'instructions';if(!v.platesRead)return'plates';}
 for(const [id,pin,direction]of[['plateA','pinA','right'],['plateB','pinB','left']]as const){
  const b=v.bodies[id];if(b.pinned)continue;
  if(magnetSocketAligned(v,id)){if(!magnetPowerOff(v))return'off';if(b.velocity!==0)return'inspect';return pin;}
  if(magnetPowerOff(v)&&b.velocity!==0)return'inspect';return driveAction(v,direction);
 }
 if(!v.shortcutOpen)return'shortcut';
 const g=v.bodies.ghost;
 if(!magnetInsideBay(v))return magnetPowerOff(v)&&g.velocity!==0?'inspect':driveAction(v,'right');
 if(!magnetPowerOff(v))return'off';if(g.velocity!==0)return'inspect';
 if(v.gate.open!==0)return v.gate.target===0?'inspect':'gate';
 return'check';
}
export function magnetGuideTarget(v:MagnetState,player:MagnetPoint):{point:MagnetPoint;label:string;radius?:number}|null{
 if(!v.briefed||v.demo!=='done'||v.checked)return null;
 if(v.gate.open!==v.gate.target)return{point:P.gate,label:v.gate.blocked==='none'?'Tunggu sekat dari luar bilik':'Lapangkan pintu dan keluar dari bilik',radius:.6};
 const action=magnetNextAction(v,player);
 if(action==='inspect')return{point:magnetControlPoint(v,player),label:magnetPowerOff(v)?'Tunggu sisa gerak berhenti di pos aman':'Amati gaya serta laju dari pos aman',radius:.7};
 return null;
}
export function magnetObjective(v:MagnetState,player?:MagnetPoint):{title:string;detail:string}{
 if(v.reportRead)return{title:'Kutub Berlawanan selesai · 08.00',detail:'Dua pelat dipin pada takik. Medan padam, Penunggu diam di balik sekat dan lembar pemeriksaan tercatat. Jendela bilik tetap memperlihatkan sosok.'};
 if(v.demo==='watch'&&v.demoAborted)return{title:'Tunggu sisa gerak setelah contoh dihentikan',detail:'Pemutus memadamkan kedua medan. Sesudah benda diam, ulangi contoh dari posisi sebenarnya untuk mengamati kedua arah; aturan belum dinyatakan selesai.'};
 if(v.demo==='watch')return{title:'Amati tarik, tolak dan sisa gerak',detail:'Tetap di pagar. Kumparan A berganti N lalu S; kutub N pada dada tetap. Saat mati, panah gaya padam tetapi tubuh dan pelat masih melambat.'};
 if(v.gate.open!==v.gate.target)return{title:v.gate.blocked==='none'?'Tunggu sekat bergerak dari luar bilik':'Lapangkan lintasan sekat isolasi',detail:'Daya sudah padam dan Penunggu berada di bilik. Tubuh pada pintu atau di dalam menahan penutupan. Buka kembali bila ingin mengatur posisi.'};
 switch(magnetNextAction(v,player)){
  case'briefing':return{title:'Temukan Halaman Dinamo',detail:'Dari halaman laporan 07.45, lewati bukaan selatan ke pos kumparan dan terima salinan pencatatan.'};
  case'demo':return{title:'Amati Penunggu Serpih Besi dari pagar',detail:'Tanda dada N tetap. Contoh memperlihatkan N menolak, S menarik, lalu gerak masih melambat setelah medan diputus.'};
  case'instructions':return{title:'Baca aturan dua medan dan pin',detail:'Dua pengaruh dijumlah menurut posisi serta jarak. Mati menghapus gaya, bukan laju. Pin memerlukan daya padam, laju nol dan takik sejajar.'};
  case'plates':return{title:'Periksa kutub dan takik kedua pelat',detail:'Pelat I bertanda N, pelat II S. Keduanya harus mencapai ujung kanan lalu dipin satu per satu. Diagram keadaan dapat dibaca lagi melalui Tas.'};
  case'pinA':case'pinB':return{title:'Pasang pin pelat yang sudah sejajar',detail:magnetPlateInspection(v)};
  case'aN':case'aS':case'bN':case'bS':return{title:!v.bodies.plateA.pinned?'Arahkan pelat N ke takik kanan':!v.bodies.plateB.pinned?'Balik medan untuk membawa pelat S ke kanan':'Arahkan Penunggu N ke bilik kanan',detail:'Kutub sejenis menolak, berlawanan menarik. Atur kedua kumparan dari pos aman. Panah gaya memperlihatkan jumlah yang sebenarnya; pin yang terpasang menahan pelat saat medan dibalik.'};
  case'off':return{title:'Matikan kedua medan dan amati perlambatan',detail:'Pemutus darurat tersedia pada pos aman. Panah gaya padam; tunggu laju nol sebelum pin atau sekat digunakan.'};
  case'inspect':return{title:magnetPowerOff(v)?'Tunggu benda benar-benar berhenti':'Amati gerak menuju takik dari pos aman',detail:magnetInspection(v)};
  case'shortcut':return{title:'Buka pintas dari sisi dalam timur',detail:'Setelah mengitari rel, gunakan gerendel timur pada sekat jalur utara. Pintu ini kembali menuju pos dan Rumah Jam.'};
  case'gate':return{title:'Tutup sekat isolasi dari luar',detail:'Kedua pelat terpin, pintas terbuka, medan padam dan Penunggu diam seluruhnya di bilik. Gunakan tuas luar; tubuh pada lintasan menahan sekat.'};
  case'check':return{title:'Sahkan isolasi dinamo',detail:'Pemeriksaan memerlukan kedua pin, dua medan mati, Penunggu diam di dalam dan sekat tertutup penuh. Lembar muncul setelah syarat nyata terpenuhi.'};
  case'token':return{title:'Ambil lembar pemeriksaan di baki pagi',detail:'Isolasi sudah sah; lembar fisik menunggu pada baki sebelum pencatatan.'};
  case'record':return{title:'Catat lembar dan salinan 07.45',detail:'Gunakan buku pos pagi setelah membawa lembar pemeriksaan isolasi.'};
  case'exit':return{title:'Buka gerbang jalan pagi',detail:'Pencatatan selesai; gerbang selatan mengarah ke halaman laporan 08.00.'};
  default:return{title:'Baca laporan 08.00',detail:'Buku akhir di halaman jalan pagi menjelaskan serpihan magnet permanen pada tubuh petugas. Posisi, laju, pin dan sekat tetap tersimpan.'};
 }
}
export function magnetReport(v:MagnetState):string{return v.reportRead?'HALAMAN DINAMO · LAPORAN 08.00\nSerpihan pada tubuh petugas mempertahankan kutubnya setelah shift; dua kumparan menggabungkan gaya menurut jarak, bukan menurut tujuan yang dipilih. Dua pelat dikunci satu per satu. Penunggu diarahkan ke bilik, medan diputus dan sisa geraknya berhenti sebelum sekat menutup. Lembar pemeriksaan tercatat; gerbang jalan pagi terbuka. Penunggu tetap terlihat melalui jendela.':'Halaman Dinamo menunggu kedua pin, medan padam, Penunggu diam di dalam bilik serta sekat tertutup dan pencatatan akhir.';}
const num=(n:unknown,a:number,b:number)=>typeof n==='number'&&Number.isFinite(n)&&n>=a&&n<=b;
export function validMagnet(v:MagnetState):boolean{
 if(!v||typeof v!=='object'||!v.coils||!v.bodies||!v.gate)return false;
 if(![v.started,v.briefed,v.copyOwned,v.copyFromClock,v.instructionsRead,v.platesRead,v.demoAborted,v.eastVisited,v.shortcutOpen,v.checked,v.tokenTaken,v.recorded,v.exitOpen,v.reportRead].every(b=>typeof b==='boolean'))return false;
 if(!['new','watch','done'].includes(v.demo)||!['push','coastPush','pull','coastPull'].includes(v.demoStage)||!num(v.demoClock,0,1000)||!num(v.grace,0,4)||!['off','N','S'].includes(v.coils.a)||!['off','N','S'].includes(v.coils.b))return false;
 if(v.demo!=='watch'&&(v.demoStage!=='push'||v.demoClock!==0||v.demoAborted)||v.demoAborted&&(v.demo!=='watch'||v.demoStage!=='coastPull'))return false;
 if(v.demo==='watch'&&(v.gate.open!==1||v.gate.target!==1||v.coils.b!=='off'||v.demoStage==='push'&&v.coils.a!=='N'||v.demoStage==='pull'&&v.coils.a!=='S'||['coastPush','coastPull'].includes(v.demoStage)&&!magnetPowerOff(v)))return false;
 for(const id of MAGNET_BODY_IDS){const b=v.bodies[id],r=MAGNET_RAILS[id];if(!b||!num(b.x,r.minX,r.maxX)||!num(b.velocity,-MAGNET_MAX_SPEED,MAGNET_MAX_SPEED)||b.pole!==r.pole||typeof b.pinned!=='boolean'||!['none','player','ghost','plateA','plateB','gate'].includes(b.blocked))return false;
  if(b.pinned&&(id==='ghost'||b.velocity!==0||b.blocked!=='none'||!magnetSocketAligned(v,id)))return false;
  if(b.blocked!=='none'&&b.velocity!==0||b.x===r.minX&&b.velocity<0||b.x===r.maxX&&b.velocity>0)return false;
 }
 if(!num(v.gate.open,0,1)||![0,1].includes(v.gate.target)||!['none','player','ghost','plateA','plateB','gate'].includes(v.gate.blocked)||v.gate.open===v.gate.target&&v.gate.blocked!=='none')return false;
 if(v.gate.open!==1||v.gate.target!==1){if(!magnetPowerOff(v))return false;if(v.gate.target===0&&(!v.bodies.plateA.pinned||!v.bodies.plateB.pinned||!v.shortcutOpen||v.bodies.ghost.velocity!==0||!magnetInsideBay(v)))return false;}
 if(v.briefed!==v.copyOwned||v.briefed&&!v.started||v.copyFromClock&&!v.copyOwned||v.shortcutOpen&&!v.eastVisited)return false;
 if(v.checked&&(!v.bodies.plateA.pinned||!v.bodies.plateB.pinned||!v.shortcutOpen||!magnetPowerOff(v)||v.bodies.ghost.velocity!==0||!magnetInsideBay(v)||v.gate.open!==0||v.gate.target!==0)||v.tokenTaken&&!v.checked||v.recorded&&(!v.checked||!v.tokenTaken)||v.exitOpen&&!v.recorded||v.reportRead&&!v.exitOpen)return false;
 if(!v.briefed&&(v.demo!=='new'||v.instructionsRead||v.platesRead||v.eastVisited||v.shortcutOpen||v.checked))return false;
 if(v.demo==='new'&&(!magnetPowerOff(v)||!magnetAllStopped(v)||v.gate.open!==1||v.gate.target!==1))return false;
 if(!v.briefed&&(v.bodies.plateA.x!==139||v.bodies.plateB.x!==143||v.bodies.ghost.x!==141||v.bodies.plateA.pinned||v.bodies.plateB.pinned||v.grace!==0))return false;
 return true;
}
