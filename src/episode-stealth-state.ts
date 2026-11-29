import type {RoomId,RoomDoorId} from './rooms';
export type PhysicalHideId='locker_reception22'|'underdesk_office22';
export type EpisodeStealthAction='enter_locker22'|'enter_underdesk22'|'hide_slit22'|'hide_left22'|'hide_right22'|'trolley22'|'wedge22'|'bell22';
export interface StealthPose{x:number;y:number;z:number;yaw:number;crouching?:boolean}
export interface PhysicalHideSpot{id:PhysicalHideId;kind:'locker'|'underdesk';label:string;room:RoomId;x:number;z:number;approach:{x:number;z:number};left:StealthPose;right:StealthPose;}
export const PHYSICAL_HIDE_SPOTS:PhysicalHideSpot[]=[
 {id:'locker_reception22',kind:'locker',label:'Loker Teknisi · Celah Pengamatan',room:'reception',x:15.3,z:18.4,approach:{x:15.3,z:17.25},left:{x:14.4,y:1.65,z:17.1,yaw:0},right:{x:16.45,y:1.65,z:17.1,yaw:0}},
 {id:'underdesk_office22',kind:'underdesk',label:'Bawah Meja Arsip · Dua Sisi Keluar',room:'office',x:-5.5,z:5.3,approach:{x:-5.5,z:4.15},left:{x:-6.65,y:1,z:5.3,yaw:-Math.PI/2,crouching:true},right:{x:-4.35,y:1,z:5.3,yaw:Math.PI/2,crouching:true}},
];
export const STEALTH_STATIONS:Array<{id:EpisodeStealthAction;label:string;room:RoomId;x:number;z:number}>=[
 {id:'enter_locker22',label:'Masuk Loker Teknisi',room:'reception',x:15.3,z:17.75},
 {id:'enter_underdesk22',label:'Berlindung di Bawah Meja',room:'office',x:-5.5,z:4.8},
 {id:'trolley22',label:'Troli Tutupan · Dorong / Kembalikan',room:'reception',x:21.2,z:19.9},
 {id:'wedge22',label:'Ganjal Pintu Atrium · Pasang / Cabut',room:'reception',x:14.8,z:17.6},
 {id:'bell22',label:'Bel Pengalih · Bunyi 3 Detik',room:'reception',x:22.4,z:14.4},
];
export interface HideWitness{id:string;distance:number;reason:'seen'|'heard'}
export interface HideInspection{ghostId:string;spotId:PhysicalHideId;reason:'seen'|'heard';phase:'approach'|'warning'|'inspect';age:number;}
export interface GhostHideOrder{spotId:PhysicalHideId;phase:'approach'|'warning'|'inspect';goal:{x:number;z:number}}
export interface EpisodeStealthState{version:1;elapsed:number;activeSpot:PhysicalHideId|null;view:'inside'|'slit';enteredAt:number;trolley:'parked'|'cover';trolleyX:number;wedge:boolean;bellAt:number;hideNoiseAt:number;inspection:HideInspection|null;searches:number;escapes:number;}
export const createEpisodeStealth=():EpisodeStealthState=>({version:1,elapsed:0,activeSpot:null,view:'inside',enteredAt:-100,trolley:'parked',trolleyX:22.2,wedge:false,bellAt:-100,hideNoiseAt:-100,inspection:null,searches:0,escapes:0});
export const isEpisodeStealthHideId=(id:unknown):id is PhysicalHideId=>id==='locker_reception22'||id==='underdesk_office22';
export function normalizeEpisodeStealth(raw:unknown):EpisodeStealthState{
 if(!raw||typeof raw!=='object')return createEpisodeStealth();const s=raw as EpisodeStealthState,i=s.inspection;
 if(s.version!==1||!(s.activeSpot===null||isEpisodeStealthHideId(s.activeSpot))||!['inside','slit'].includes(s.view)||!['parked','cover'].includes(s.trolley)||typeof s.wedge!=='boolean'
  ||![s.elapsed,s.enteredAt,s.bellAt,s.hideNoiseAt,s.trolleyX].every(Number.isFinite)||s.elapsed<0||s.elapsed>1e8||s.trolleyX<20.2||s.trolleyX>22.2||[s.enteredAt,s.bellAt,s.hideNoiseAt].some(n=>n< -100||n>s.elapsed)
  ||![s.searches,s.escapes].every(n=>Number.isSafeInteger(n)&&n>=0)||!(i===null||i&&typeof i.ghostId==='string'&&i.ghostId.length>0&&i.ghostId.length<100&&isEpisodeStealthHideId(i.spotId)&&['seen','heard'].includes(i.reason)&&['approach','warning','inspect'].includes(i.phase)&&Number.isFinite(i.age)&&i.age>=0&&i.age<30))return createEpisodeStealth();
 return structuredClone(s);
}
export function physicalHidePose(s:EpisodeStealthState):StealthPose|null{
 const spot=PHYSICAL_HIDE_SPOTS.find(p=>p.id===s.activeSpot);if(!spot)return null;
 return {x:spot.x,y:spot.kind==='underdesk'?.92:s.view==='slit'?1.52:1.08,z:spot.z-(s.view==='slit'?.19:0),yaw:s.view==='slit'?0:Math.PI,crouching:spot.kind==='underdesk'};
}
export function recordHideWitness(s:EpisodeStealthState,witnesses:HideWitness[],spotId=s.activeSpot):void{
 if(!spotId||s.inspection)return;const witness=witnesses.filter(w=>Number.isFinite(w.distance)&&w.distance<13).sort((a,b)=>a.distance-b.distance)[0];
 if(witness){s.inspection={ghostId:witness.id,spotId,reason:witness.reason,phase:'approach',age:0};s.searches++;}
}
export function getGhostHideOrder(s:EpisodeStealthState,id:string):GhostHideOrder|null{
 const i=s.inspection;if(!i||i.ghostId!==id)return null;const spot=PHYSICAL_HIDE_SPOTS.find(p=>p.id===i.spotId)!;return {spotId:i.spotId,phase:i.phase,goal:{...spot.approach}};
}
export interface StealthEffect{ok:boolean;message:string;pose?:StealthPose;hidden?:PhysicalHideId|null;noise?:{x:number;z:number;radius:number};wedgeOpen?:RoomDoorId;calm?:number;}
export function interactEpisodeStealth(s:EpisodeStealthState,id:EpisodeStealthAction,witnesses:HideWitness[]=[]):StealthEffect{
 const no=(message:string)=>({ok:false,message});
 if(id==='enter_locker22'||id==='enter_underdesk22'){
  if(s.activeSpot)return no('Kamu masih berada di persembunyian. Pilih salah satu sisi untuk keluar.');
  const spot=PHYSICAL_HIDE_SPOTS[id==='enter_locker22'?0:1];s.activeSpot=spot.id;s.view='inside';s.enteredAt=s.elapsed;recordHideWitness(s,witnesses);
  return {ok:true,message:spot.kind==='locker'?'Loker ditutup. Celah memberi pandangan; buka perlahan karena dapat berbunyi. Pilih kiri atau kanan untuk keluar.':'Merunduk di bawah meja. Kamu dapat mengamati celah depan dan keluar lewat dua sisi.',hidden:spot.id,pose:physicalHidePose(s)!};
 }
 if(id==='hide_slit22'){
  if(!s.activeSpot)return no('Masuk loker atau bawah meja dahulu.');s.view=s.view==='inside'?'slit':'inside';s.hideNoiseAt=s.elapsed;
  const spot=PHYSICAL_HIDE_SPOTS.find(p=>p.id===s.activeSpot)!;recordHideWitness(s,witnesses);
  return {ok:true,message:s.view==='slit'?'Celah dibuka. Gesekan kecil dapat terdengar oleh penunggu yang sangat dekat.':'Kamu kembali menghadap bagian dalam.',pose:physicalHidePose(s)!,noise:{x:spot.x,z:spot.z,radius:3.5}};
 }
 if(id==='hide_left22'||id==='hide_right22'){
  const spot=PHYSICAL_HIDE_SPOTS.find(p=>p.id===s.activeSpot);if(!spot)return no('Kamu tidak sedang berada di persembunyian.');
  const pose=id==='hide_left22'?spot.left:spot.right;s.activeSpot=null;s.view='inside';s.escapes++;
  return {ok:true,message:'Kamu keluar perlahan melalui sisi yang dipilih. Pemeriksaan tempat kosong tetap berlangsung.',pose:{...pose},hidden:null,calm:3};
 }
 if(id==='trolley22'){s.trolley=s.trolley==='parked'?'cover':'parked';return {ok:true,message:s.trolley==='cover'?'Troli didorong ke jalur bertanda. Merunduk di belakangnya memutus pandangan; bunyi roda dapat menarik penunggu.':'Troli dikembalikan ke tempat parkir. Jalur kembali terbuka.',noise:{x:s.trolley==='cover'?20.2:22.2,z:19.9,radius:13}};}
 if(id==='wedge22'){s.wedge=!s.wedge;return {ok:true,message:s.wedge?'Ganjal menahan pintu atrium terbuka. Rekan mudah lewat, tetapi penunggu juga dapat mengikutinya. Cabut untuk menutup pintu kembali.':'Ganjal dicabut. Pintu dapat ditutup dengan interaksi biasa.',...(s.wedge?{wedgeOpen:'atrium_reception' as RoomDoorId}:{})};}
 if(id==='bell22'){
  if(s.elapsed-s.bellAt<18)return no('Bel perlu 18 detik untuk siap kembali.');s.bellAt=s.elapsed;
  return {ok:true,message:'Bel berbunyi selama 3 detik di resepsionis. Gunakan jedanya untuk berpindah atau bersembunyi.',noise:{x:22.4,z:14.4,radius:24}};
 }
 return no('Dekati alat bertahan yang ditandai.');
}
export function tickHideInspection(s:EpisodeStealthState,dt:number,ghosts:Array<{id:string;x:number;z:number}>):{warning?:HideInspection;searched?:HideInspection}|null{
 if(!Number.isFinite(dt)||dt<=0)return null;const step=Math.min(dt,.1);s.elapsed+=step;const i=s.inspection;if(!i)return null;i.age+=step;
 const spot=PHYSICAL_HIDE_SPOTS.find(p=>p.id===i.spotId)!,ghost=ghosts.find(g=>g.id===i.ghostId);
 if(i.phase!=='approach'&&(!ghost||Math.hypot(ghost.x-spot.approach.x,ghost.z-spot.approach.z)>1.65)){i.phase='approach';i.age=0;return null;}
 if(i.phase==='approach'){
  if(ghost&&Math.hypot(ghost.x-spot.approach.x,ghost.z-spot.approach.z)<1.2){i.phase='warning';i.age=0;return {warning:{...i}};}
  if(i.age>15)s.inspection=null;
 }else if(i.phase==='warning'&&i.age>=3){i.phase='inspect';i.age=0;}
 else if(i.phase==='inspect'&&i.age>=2){const result={...i};s.inspection=null;return {searched:result};}
 return null;
}
