import type {HotelEffect,HotelState} from './hotel-case';
import {TURN_POINTS as P,TURN_CENTER as C,TURN_RADIUS,TURN_RIDER_RADIUS,TURN_QUARTER as Q,TURN_GHOST_SECTOR,TURN_TRAY_SECTOR,TURN_GHOST_RADIUS,TURN_TRAY_RADIUS,TURN_EXIT_PATH,type TurnPoint,type TurnSector} from './hotel-turn-layout';
export type TurnAction='briefing'|'demo'|'instructions'|'blank'|'load'|'take'|'stamp'|'emboss'|'check'|'cw'|'ccw'|'stop'|'resume'|'lock'|'inspect'|'release'|'token'|'record'|'exit'|'shortcut'|'report';
export interface TurnCommand{kind:'turn';action:TurnAction}
export type TurnBlocker='none'|'player'|'ghost'|'door';
export interface TurnState{
 started:boolean;briefed:boolean;copyOwned:boolean;copyFromShade:boolean;instructionsRead:boolean;
 demo:'new'|'watch'|'done';demoRemaining:number;grace:number;
 rotor:{angle:number;target:number;direction:-1|1;phase:'idle'|'closing'|'windup'|'turning'|'paused';resumePhase:'closing'|'windup'|'turning';warnClock:number;locked:boolean;blocked:TurnBlocker;gates:number};
 press:{kind:'none'|'stamp'|'emboss';phase:'idle'|'down'|'contact'|'up';time:number;applied:boolean;attempt:number};
 paper:{location:'none'|'hand'|'tray'|'intake';feed:number;marks:('stamp'|'emboss')[];damaged:boolean;approved:boolean;attempt:number};
 crossed:boolean;released:boolean;departureDistance:number;tokenTaken:boolean;recorded:boolean;exitOpen:boolean;shortcutOpen:boolean;reportRead:boolean;
}
export type TurnSweep=(beforeAngle:number,nextAngle:number,player:TurnPoint,carriedPlayer:TurnPoint)=>boolean|Exclude<TurnBlocker,'none'>;
export const TURN_INSTRUCTIONS='PAVILIUN GERBANG · 07.15–07.30\nPetugas tetap di kompartemen II. Naik melalui sektor kosong.\nBerkas baki III: CAP BARAT → EMBOS TIMUR → PERIKSA BARAT. Baki di barat pada takik IV, di timur pada takik II. Embos hanya dioperasikan dari timur setelah menyeberang.\nPintu menutup sebelum motor bergerak. Henti/Lanjut bekerja di tengah putaran. Kunci poros ketika sejajar untuk membuka pintu. Sesudah berkas sah, sejajarkan petugas ke pintu timur pada takik I untuk pelepasan.';
const TAU=Math.PI*2,EPS=1e-7,SPEED=.38,WARNING=1.15;
const mod=(n:number)=>((n%TAU)+TAU)%TAU;
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
const approach=(n:number,t:number,d:number)=>Math.abs(t-n)<=d+EPS?t:n+Math.sign(t-n)*d;
const dist=(a:TurnPoint,b:TurnPoint)=>Math.hypot(a.x-b.x,a.z-b.z);
const reject=(message:string):HotelEffect=>({ok:false,message});
function effect(message:string,id?:string,title?:string):HotelEffect{return{ok:true,message,evidence:id?{id:'turn_'+id+'38',title:title!,note:message}:undefined};}
export function newTurn():TurnState{return{
 started:false,briefed:false,copyOwned:false,copyFromShade:false,instructionsRead:false,demo:'new',demoRemaining:0,grace:0,
 rotor:{angle:0,target:0,direction:1,phase:'idle',resumePhase:'turning',warnClock:0,locked:true,blocked:'none',gates:1},
 press:{kind:'none',phase:'idle',time:0,applied:false,attempt:0},
 paper:{location:'none',feed:0,marks:[],damaged:false,approved:false,attempt:0},
 crossed:false,released:false,departureDistance:0,tokenTaken:false,recorded:false,exitOpen:false,shortcutOpen:false,reportRead:false,
};}

export const TURN_PRESS_TIMES={down:.55,contact:.22,up:.55} as const;
const idlePress=():TurnState['press']=>({kind:'none',phase:'idle',time:0,applied:false,attempt:0});
export function normalizeTurn(raw:unknown):TurnState|null{
 if(!raw||typeof raw!=='object')return null;
 const value=structuredClone(raw) as TurnState;
 if(!Object.prototype.hasOwnProperty.call(value,'press'))value.press=idlePress();
 return validTurn(value)?value:null;
}
export function turnPressDepth(v:TurnState):number{const p=v.press;return p.phase==='down'?p.time/TURN_PRESS_TIMES.down:p.phase==='contact'?1:p.phase==='up'?1-p.time/TURN_PRESS_TIMES.up:0;}
export function turnPressStatus(v:TurnState):string{const p=v.press;if(p.phase==='idle')return'Alat cap dan embos siap';const name=p.kind==='stamp'?'Cap barat':'Embos timur';return name+(p.phase==='down'?' sedang turun':p.phase==='contact'?' menyentuh lembar':' sedang kembali ke atas');}
export type TurnMotorAction='cw'|'ccw'|'stop'|'resume'|'lock'|'inspect';
export function turnMotorReason(v:TurnState,a:TurnMotorAction):string|null{
 const r=v.rotor;if(a==='inspect')return null;
 if(v.released)return'Pintu petugas terbuka; motor tetap terkunci.';
 if(v.demo!=='done')return'Selesaikan contoh pengamatan sebelum memakai kendali.';
 if(v.press.phase!=='idle')return turnPressStatus(v)+'. Tunggu kepala kembali ke atas.';
 if(a==='lock')return r.phase!=='idle'||!turnAligned(r.angle)?'Pengunci hanya dapat diubah ketika poros diam tepat di takik.':null;
 if(a==='stop')return ['closing','windup','turning'].includes(r.phase)?null:'Poros dan pintu pengaman tidak sedang bergerak.';
 if(a==='resume')return r.phase==='paused'?null:'Poros tidak sedang dihentikan.';
 if(r.locked)return'Lepas pengunci poros sebelum memilih putaran.';
 if(v.paper.location==='tray'&&v.paper.feed!==1||v.paper.location==='intake'&&v.paper.feed!==0)return'Tunggu laci berkas masuk atau keluar sepenuhnya.';
 return null;
}
export function turnPreferredMotorAction(v:TurnState):TurnMotorAction{return v.press.phase!=='idle'?'inspect':v.rotor.phase==='paused'?'resume':v.rotor.phase!=='idle'?'stop':v.rotor.locked?'lock':'cw';}
export function turnMotorOptions(v:TurnState){const preferred=turnPreferredMotorAction(v);return(['cw','ccw','stop','resume','lock','inspect']as const).map(action=>({action,label:action==='cw'?'Putar searah jarum jam':action==='ccw'?'Putar lawan jarum jam':action==='stop'?'Hentikan putaran poros':action==='resume'?'Lanjutkan putaran poros':action==='inspect'?'Diagram / periksa':(v.rotor.locked?'Lepas':'Pasang')+' pengunci poros',reason:turnMotorReason(v,action),preferred:action===preferred}));}

export function turnAligned(angle:number):boolean{return Math.abs(angle/Q-Math.round(angle/Q))<1e-6;}
export function turnAngleDistance(a:number,b:number):number{return Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));}
export function turnSectorPoint(angle:number,sector:TurnSector,radius=3.2):TurnPoint{const a=Math.PI+sector*Q+angle;return{x:C.x+Math.cos(a)*radius,z:C.z+Math.sin(a)*radius};}
export function turnRiderSector(v:TurnState,p:TurnPoint):TurnSector|null{
 const r=Math.hypot(p.x-C.x,p.z-C.z);if(r<TURN_RIDER_RADIUS.min||r>TURN_RIDER_RADIUS.max)return null;
 return Math.floor(mod(Math.atan2(p.z-C.z,p.x-C.x)-v.rotor.angle-Math.PI+Q/2)/Q)as TurnSector;
}
export function turnPlayerDelta(beforeAngle:number,afterAngle:number,player:TurnPoint):TurnPoint{
 const dx=player.x-C.x,dz=player.z-C.z,r=Math.hypot(dx,dz);if(r<TURN_RIDER_RADIUS.min||r>TURN_RIDER_RADIUS.max)return{x:0,z:0};
 const a=Math.atan2(Math.sin(afterAngle-beforeAngle),Math.cos(afterAngle-beforeAngle)),c=Math.cos(a),s=Math.sin(a);
 return{x:dx*c-dz*s-dx,z:dx*s+dz*c-dz};
}
export function turnControlPoint(v:TurnState,player?:TurnPoint):TurnPoint{
 const sector=player?turnRiderSector(v,player):null;
 if(sector!==null&&sector!==TURN_GHOST_SECTOR)return turnSectorPoint(v.rotor.angle,sector,3.55);
 return player&&player.x>C.x?P.eastControl:P.cw;
}
export function turnActionPoint(v:TurnState,action:TurnAction,player?:TurnPoint):TurnPoint{
 return['cw','ccw','stop','resume','lock','inspect'].includes(action)?turnControlPoint(v,player):P[action];
}
export function turnTrayPoint(v:TurnState):TurnPoint{return turnSectorPoint(v.rotor.angle,TURN_TRAY_SECTOR,TURN_TRAY_RADIUS);}
export function turnPaperPoint(v:TurnState):TurnPoint{
 if(v.paper.location==='tray')return turnSectorPoint(v.rotor.angle,TURN_TRAY_SECTOR,6.2-(6.2-TURN_TRAY_RADIUS)*v.paper.feed);
 if(v.paper.location==='intake')return{x:C.x-6.2+(6.2-TURN_TRAY_RADIUS)*v.paper.feed,z:C.z};
 return v.paper.location==='hand'?P.blank:P.blank;
}
export function turnGhostPoint(v:TurnState):TurnPoint&{yaw:number}{
 if(!v.released){const p=turnSectorPoint(v.rotor.angle,TURN_GHOST_SECTOR,TURN_GHOST_RADIUS);return{...p,yaw:-Math.PI/2-v.rotor.angle};}
 let remaining=v.departureDistance;
 for(let i=1;i<TURN_EXIT_PATH.length;i++){const a=TURN_EXIT_PATH[i-1],b=TURN_EXIT_PATH[i],length=dist(a,b);if(remaining>length){remaining-=length;continue;}const f=length?remaining/length:1;return{x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,yaw:Math.atan2(b.x-a.x,b.z-a.z)};}
 return{...TURN_EXIT_PATH[TURN_EXIT_PATH.length-1],yaw:0};
}
export function turnDepartureLength():number{return TURN_EXIT_PATH.slice(1).reduce((n,p,i)=>n+dist(TURN_EXIT_PATH[i],p),0);}
export function turnDeparted(v:TurnState):boolean{return v.released&&v.departureDistance===turnDepartureLength();}
const westTray=(v:TurnState)=>turnAngleDistance(v.rotor.angle,3*Q)<EPS;
const eastTray=(v:TurnState)=>turnAngleDistance(v.rotor.angle,Q)<EPS;
function machineReady(v:TurnState){return v.rotor.phase==='idle'&&v.rotor.locked&&v.rotor.gates===1;}
function nextTarget(v:TurnState,direction:-1|1){const n=v.rotor.angle/Q;return mod((direction===1?Math.floor(n+EPS)+1:Math.ceil(n-EPS)-1)*Q);}
function begin(v:TurnState,direction:-1|1){const r=v.rotor;r.direction=direction;r.target=nextTarget(v,direction);r.blocked='none';r.phase=r.gates>0?'closing':'windup';r.warnClock=r.phase==='windup'?WARNING:0;}
export function turnInspection(v:TurnState):string{
 const r=v.rotor,n=Math.round(mod(r.angle)/Q)%4,target=Math.round(r.target/Q)%4,roman=['I','II','III','IV'];
 const actual=turnAligned(r.angle)?'Takik '+roman[n]+' sejajar':Math.round(r.angle*180/Math.PI)+'° di antara takik';
 return'POROS · '+(r.blocked!=='none'?'TERTAHAN '+({player:'PEMAIN',ghost:'SOSOK',door:'PINTU PENGAMAN'}[r.blocked]):r.phase==='idle'?r.locked?'TERKUNCI':'DIAM · BELUM TERKUNCI':r.phase==='closing'?'PINTU MENUTUP':r.phase==='windup'?'ANCANG-ANCANG':r.phase==='paused'?'DIHENTIKAN':'BERPUTAR')+'\n'+actual+' → Takik '+roman[target]+' · '+(r.direction===1?'searah':'lawan')+' jarum jam\nPintu pengaman '+Math.round(r.gates*100)+'% terbuka. Kompartemen II selalu mengikuti poros.\n'+turnPressStatus(v);
}
export function turnPaperText(v:TurnState):string{return'LEMBAR BERKAS · '+({none:'BELUM DIAMBIL',hand:'DI TANGAN',tray:'BAKI KOMPARTEMEN III',intake:'BAKI PENERIMAAN'}[v.paper.location])+'\nCAP '+(v.paper.marks.includes('stamp')?'✓':'○')+' → EMBOS '+(v.paper.marks.includes('emboss')?'✓':'○')+' → PERIKSA '+(v.paper.approved?'✓':'○')+'\nBekas: '+(v.paper.marks.length?v.paper.marks.map(m=>m==='stamp'?'CAP BARAT':'EMBOS TIMUR').join(' → '):'masih kosong')+'\n'+(v.press.phase!=='idle'?turnPressStatus(v):v.paper.location==='tray'&&v.paper.feed<1?'Laci sedang mengantar lembar':v.paper.location==='intake'&&v.paper.feed>0?'Laci sedang menerima lembar':v.paper.approved?'SAH · urutan cap lalu embos telah diperiksa.':v.paper.damaged?'URUTAN TIDAK SAH · ambil lalu ganti lembar kosong di pos.':'Bawa melalui cap barat, embos timur, lalu periksa di barat.');}

export function turnAction(state:HotelState,action:TurnAction,player?:TurnPoint):HotelEffect{
 const v=state.turn;if(!state.active)return reject('Lanjutkan perjalanan paviliun dahulu.');
 if(player&&dist(player,turnActionPoint(v,action,player))>2.1)return reject('Dekati kendali, jendela alat atau baki yang ingin digunakan.');
 if(action==='briefing'){
  if(v.briefed)return effect('Pilih kompartemen kosong. Berkas pada baki harus melalui cap barat, embos timur, lalu pemeriksaan barat sebelum petugas dilepas.');
  if(!v.started&&!state.shade.recorded)return reject('Catat tanda keberangkatan di Halaman Penjemputan sebelum membawa berkas ke paviliun.');
  v.started=v.briefed=v.copyOwned=true;v.copyFromShade=state.shade.recorded;
  return effect(v.copyFromShade?'Salinan serah terima 07.15 diterima di paviliun. Amati nomor sektor sebelum masuk pintu putar.':'Pos menyediakan salinan awal serah terima. Amati petugas di kompartemen II dari tanda aman.','brief','Paviliun · Salinan Serah Terima');
 }
 if(!v.briefed)return reject('Baca tugas lobi barat dahulu.');
 if(action==='instructions'){v.instructionsRead=true;return effect(TURN_INSTRUCTIONS,'instructions','Instruksi Cap dan Embos');}
 if(action==='inspect')return effect(turnInspection(v));
 if(action==='shortcut'){
  if(player&&player.x<=C.x)return reject('Buka jalan pintas dari sisi timur paviliun setelah menyeberang.');
  if(!v.crossed)return reject('Seberangi pintu putar ke sisi timur untuk membuka gerendel dari dalam.');v.shortcutOpen=true;
  return{...effect('Jalan pintas utara terbuka dari sisi timur menuju lobi dan Halaman Penjemputan.'),cue:'door',cuePosition:{...P.shortcut,y:1.2}};
 }
 if(v.press.phase!=='idle')return reject(turnPressStatus(v)+'. Tunggu alat kembali ke atas sebelum memindahkan berkas atau poros.');
 if(action==='demo'){
  if(v.released)return effect('Petugas sudah berangkat. Nomor kompartemen tetap mengikuti poros.');
  if(v.demo==='watch')return effect('Amati tangan, kaki dan nomor kompartemen. Sosok tidak berpindah sektor saat poros berputar.');
  if(v.rotor.phase!=='idle'||!turnAligned(v.rotor.angle)||v.paper.location==='tray'||v.paper.location==='intake'&&v.paper.feed>0)return reject('Tunggu poros diam dan ambil berkas dari baki sebelum mengulang contoh.');
  if(turnAngleDistance(v.rotor.angle,0)>EPS)return reject('Kembalikan poros ke takik I untuk mengulang contoh dari tanda aman.');
  v.demo='watch';v.demoRemaining=2;v.rotor.locked=false;begin(v,1);return effect('Tetap di tanda aman. Pintu pengaman menutup, petugas bersiap, lalu kompartemen II terbawa ke takik berikut. Putaran balik mengembalikannya ke semula. Nomor lantai ikut poros.');
 }
 if(v.demo!=='done')return reject('Amati contoh aman sampai selesai sebelum menggunakan poros dan berkas.');
 if(action==='blank'){
  if(v.paper.approved)return reject('Lembar sudah sah; lanjutkan pelepasan petugas.');
  if(v.paper.location==='tray')return reject('Ambil lembar dari baki yang berhenti sebelum menggantinya.');
  v.paper={location:'hand',feed:0,marks:[],damaged:false,approved:false,attempt:v.paper.attempt+1};return effect('Lembar kosong diambil. Sejajarkan baki III dengan jendela barat dan kunci poros sebelum memuat.','blank','Lembar Berkas Kosong');
 }
 if(action==='load'){
  if(!machineReady(v)||!westTray(v))return reject('Sejajarkan baki III dengan jendela barat, kunci poros dan tunggu pintu terbuka.');
  if(v.paper.location!=='hand')return reject('Bawa lembar kosong atau lembar yang sedang diperiksa ke jendela barat.');
  v.paper.location='tray';v.paper.feed=0;return effect('Lembar diletakkan pada laci servis. Laci mengantar berkas ke baki III; tunggu sampai masuk sebelum memutar atau memberi cap.');
 }
 if(action==='take'){
  if(!machineReady(v)||!westTray(v)||v.paper.location!=='tray'||v.paper.feed!==1)return reject('Hentikan baki III di jendela barat dan tunggu laci berkas selesai sebelum mengambil lembar.');
  v.paper.location='hand';v.paper.feed=0;return effect('Lembar diambil dari baki barat. Bekas cap dan embos tetap ada; lembar yang salah dapat diganti di pos.');
 }
 if(action==='stamp'||action==='emboss'){
  if(!machineReady(v)||!(action==='stamp'?westTray(v):eastTray(v)))return reject('Baki III belum sejajar dan terkunci pada stasiun ini.');
  if(v.paper.location!=='tray'||v.paper.feed!==1)return reject('Masukkan lembar ke baki III dan tunggu laci selesai.');
  if(action==='emboss'&&!v.crossed)return reject('Seberangi pintu putar dan gunakan alat embos dari bilik timur.');
  if(v.paper.marks.includes(action))return reject('Bekas alat itu sudah ada pada lembar. Periksa urutannya atau ganti lembar di pos.');
  v.press={kind:action,phase:'down',time:0,applied:false,attempt:v.paper.attempt};
  return effect((action==='stamp'?'Cap barat':'Embos timur')+' mulai turun. Tunggu kepala menyentuh lembar lalu kembali ke atas.');
 }
 if(action==='check'){
  if(!machineReady(v)||!westTray(v)||v.paper.location!=='tray'||v.paper.feed!==1)return reject('Kembalikan baki III ke jendela barat dan kunci poros untuk pemeriksaan.');
  if(v.paper.damaged||v.paper.marks.join(',')!=='stamp,emboss')return reject('Berkas belum sah. Bekas yang benar harus CAP BARAT lalu EMBOS TIMUR. Lembar salah dapat diganti di pos.');
  v.paper.approved=true;v.paper.location='intake';return effect('Urutan cap lalu embos sah. Laci menarik lembar ke baki penerimaan; setelah selesai, sejajarkan kompartemen II dengan pintu timur.','approved','Berkas Cap dan Embos Sah');
 }
 if(action==='release'){
  if(!v.shortcutOpen)return reject('Buka jalan pintas dari sisi timur sebelum melepas petugas agar jalur kembali tetap tersedia.');
  if(!v.paper.approved||v.paper.location!=='intake'||v.paper.feed!==0)return reject('Selesaikan pemeriksaan serta penerimaan kembali berkas dahulu.');
  if(!machineReady(v)||turnAngleDistance(v.rotor.angle,0)>EPS)return reject('Sejajarkan kompartemen II dengan pintu timur pada takik I, lalu kunci poros.');
  if(v.released)return effect('Pintu petugas terbuka. Tunggu sosok benar-benar melewati jalur sebelum mengambil tanda.');
  v.released=true;v.departureDistance=0;return{...effect('Gerendel petugas dibuka. Motor terkunci selama pintu terbuka; petugas berjalan dari kompartemen II ke pos gerbang.'),cue:'door',cuePosition:{x:113.5,y:1.2,z:130}};
 }
 if(action==='token'){if(!turnDeparted(v))return reject('Tunggu petugas melewati batas pos gerbang.');v.tokenTaken=true;return effect('Tanda serah terima petugas diambil. Catat bersama berkas sah pada pos gerbang.','token','Tanda Serah Terima Petugas');}
 if(action==='record'){if(!v.tokenTaken||!v.paper.approved)return reject('Bawa tanda petugas dan pastikan berkas pengesahan sudah sah.');v.recorded=true;return effect('Tanda petugas serta berkas sah dicatat. Gerbang pulang dapat dibuka.','record','Serah Terima Paviliun Selesai');}
 if(action==='exit'){if(!v.recorded)return reject('Catat serah terima pada pos gerbang dahulu.');v.exitOpen=true;return{...effect('Gerbang pulang terbuka menuju laporan 07.30.'),cue:'door',cuePosition:{...P.exit,y:1.2}};}
 if(action==='report'){if(!v.exitOpen)return reject('Buka gerbang pulang setelah pencatatan selesai.');v.reportRead=true;return effect(turnReport(v),'report','Putaran Terakhir · Laporan 07.30');}
 if(v.released)return reject('Pintu petugas terbuka; poros terkunci selama pelepasan.');
 const r=v.rotor;
 if(['cw','ccw','stop','resume','lock'].includes(action)){const reason=turnMotorReason(v,action as TurnMotorAction);if(reason)return reject(reason);}
 if(action==='lock'){
  if(r.phase!=='idle'||!turnAligned(r.angle))return reject('Tunggu poros berhenti tepat di takik sebelum memasang atau melepas pengunci.');
  r.locked=!r.locked;r.blocked='none';return effect(r.locked?'Pengunci poros masuk. Pintu pengaman membuka setelah poros benar-benar diam.':'Pengunci poros dilepas. Pilih arah putaran berikut dari kendali.');
 }
 if(action==='stop'){
  if(r.phase!=='closing'&&r.phase!=='windup'&&r.phase!=='turning')return reject('Poros belum sedang berputar atau bersiap.');
  r.resumePhase=r.phase;r.phase='paused';r.blocked='none';return effect('Poros dihentikan pada kedudukan saat ini. Tekan Lanjut untuk meneruskan, atau pilih arah lain.');
 }
 if(action==='resume'){
  if(r.phase!=='paused')return reject('Poros tidak sedang dihentikan.');r.phase=r.resumePhase;r.blocked='none';return effect('Poros melanjutkan menuju takik yang diminta.');
 }
 if(action==='cw'||action==='ccw'){
  if(r.locked)return reject('Lepas pengunci poros sebelum memilih putaran.');
  if(v.paper.location==='tray'&&v.paper.feed!==1||v.paper.location==='intake'&&v.paper.feed!==0)return reject('Tunggu laci berkas masuk atau keluar sepenuhnya sebelum memutar.');
  begin(v,action==='cw'?1:-1);return effect('Poros menuju takik '+(Math.round(r.target/Q)+1)+' '+(r.direction===1?'searah':'lawan')+' jarum jam. Pintu pengaman menutup sebelum gerak dimulai.');
 }
 return reject('Periksa kendali atau berkas paviliun.');
}
function walkClear(a:TurnPoint,b:TurnPoint,canWalk?:(p:TurnPoint)=>boolean):boolean{
 if(!canWalk)return true;const n=Math.max(1,Math.ceil(dist(a,b)/.08));for(let i=1;i<=n;i++)if(!canWalk({x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n}))return false;return true;
}
function walkOut(v:TurnState,dt:number,canWalk?:(p:TurnPoint)=>boolean){
 const total=turnDepartureLength(),old=v.departureDistance;let distance=old,amount=dt*1.3,offset=0;
 for(let i=1;i<TURN_EXIT_PATH.length&&amount>EPS;i++){const length=dist(TURN_EXIT_PATH[i-1],TURN_EXIT_PATH[i]);if(distance>=offset+length-EPS){offset+=length;continue;}
  const step=Math.min(amount,offset+length-distance),a=turnGhostPoint({...v,departureDistance:distance}),b=turnGhostPoint({...v,departureDistance:distance+step});if(!walkClear(a,b,canWalk))break;distance+=step;amount-=step;offset+=length;
 }
 v.departureDistance=total-distance<EPS?total:distance;return old!==v.departureDistance;
}
export function tickTurn(state:HotelState,rawDt:number,player:TurnPoint,canRotate?:TurnSweep,canWalk?:(p:TurnPoint)=>boolean):HotelEffect|null{
 if(!state.active||!Number.isFinite(rawDt)||rawDt<=0)return null;const v=state.turn;if(!v.briefed||v.reportRead)return null;
 const dt=Math.min(rawDt,.2),r=v.rotor;v.grace=approach(v.grace,0,dt);
 if(player.x>=114&&player.z>123&&player.z<138)v.crossed=true;
 if(v.paper.location==='tray')v.paper.feed=approach(v.paper.feed,1,dt*.85);
 else if(v.paper.location==='intake')v.paper.feed=approach(v.paper.feed,0,dt*.85);
 let result:HotelEffect|null=null;
 const press=v.press;
 if(press.phase!=='idle'){
  press.time=Math.min(TURN_PRESS_TIMES[press.phase],press.time+dt);
  if(press.time===TURN_PRESS_TIMES[press.phase]){
   if(press.phase==='down'){
    press.phase='contact';press.time=0;
    if(!press.applied){v.paper.marks.push(press.kind as 'stamp'|'emboss');v.paper.damaged=v.paper.marks[0]==='emboss';press.applied=true;result=effect((press.kind==='stamp'?'Cap barat':'Embos timur')+' menyentuh lembar dan meninggalkan bekas. '+(v.paper.damaged?'Urutan rusak; ambil lalu ganti lembar.':'Tunggu kepala alat kembali ke atas.'),press.kind,'Berkas · '+(press.kind==='stamp'?'Cap Barat':'Embos Timur'));}
   }else if(press.phase==='contact'){press.phase='up';press.time=0;}
   else{v.press=idlePress();result=effect('Kepala alat kembali ke atas. Berkas dapat dipindahkan atau diperiksa.');}
  }
 }
 if(v.released){const was=turnDeparted(v);walkOut(v,dt,canWalk);if(!was&&turnDeparted(v))return effect('Petugas melewati batas pos gerbang. Tanda serah terima tertinggal pada baki timur.','departed','Petugas Melewati Gerbang');return null;}
 if(r.phase==='idle'){
  r.blocked='none';if(r.locked)r.gates=approach(r.gates,1,dt*1.5);
 }else if(r.phase==='closing'){
  const safe=canRotate?.(r.angle,r.angle,player,player)??true;
  r.blocked=safe===true?'none':safe===false?'door':safe;
  if(safe===true){r.gates=approach(r.gates,0,dt*1.5);if(r.gates===0){r.phase='windup';r.warnClock=WARNING;}}
 }else if(r.phase==='windup'){
  r.blocked='none';r.warnClock=approach(r.warnClock,0,dt);if(r.warnClock===0)r.phase='turning';
 }else if(r.phase==='turning'){
  const remaining=r.direction===1?mod(r.target-r.angle):mod(r.angle-r.target),amount=Math.min(remaining,dt*SPEED);
  const next=remaining<=amount+EPS?r.target:mod(r.angle+r.direction*amount),delta=turnPlayerDelta(r.angle,next,player),carried={x:player.x+delta.x,z:player.z+delta.z};
  const safe=canRotate?.(r.angle,next,player,carried)??true;r.blocked=safe===true?'none':safe===false?'player':safe;
  if(safe===true){r.angle=next;if(turnAngleDistance(r.angle,r.target)<EPS){r.angle=r.target;r.phase='idle';r.warnClock=0;
    if(v.demo==='watch'){
      v.demoRemaining--;if(v.demoRemaining>0)begin(v,-1);else{v.demo='done';r.locked=true;v.grace=3;result=effect('Kompartemen II ikut putaran dan kembali bersama nomor lantainya. Pilih kompartemen kosong, hentikan di takik lalu kunci poros untuk membuka jalan.','rule','Aturan Kompartemen Dua');}
    }else result=effect('Poros tiba di takik. Pasang pengunci agar pintu pengaman membuka dan stasiun dapat dipakai.');
  }}
 }
 const ghost=turnGhostPoint(v),sector=turnRiderSector(v,player);
 if(v.demo!=='watch'&&v.grace===0&&sector===TURN_GHOST_SECTOR&&dist(player,ghost)<1.15&&state.difficulty!=='explore'){
  state.caught++;v.grace=4;
  if(r.phase==='turning'||r.phase==='windup'){r.resumePhase=r.phase;r.phase='paused';r.blocked='none';}
  return{...effect('Kamu memasuki kompartemen II. Petugas menyentuh langkahmu; kamu kembali ke lobi bersama bukti. Pilih kompartemen kosong dan baca nomor yang ikut poros.'),caught:true,recovery:{...P.recovery},sanityPenalty:state.difficulty==='hard'?8:4};
 }
 return result;
}
export function turnNextAction(v:TurnState,player?:TurnPoint):TurnAction{
 if(!v.briefed)return'briefing';if(v.demo!=='done')return'demo';if(!v.instructionsRead)return'instructions';
 if(v.press.phase!=='idle')return'inspect';
 if(v.released)return!turnDeparted(v)?'release':!v.tokenTaken?'token':!v.recorded?'record':!v.exitOpen?'exit':'report';
 if(v.paper.approved)return turnAngleDistance(v.rotor.angle,0)>EPS?v.rotor.locked?'lock':'cw':!v.rotor.locked?'lock':'release';
 if(v.rotor.phase==='paused')return'resume';if(v.rotor.phase!=='idle')return'inspect';
 if(v.paper.location==='none')return'blank';if(v.paper.damaged)return v.paper.location==='tray'?'take':'blank';
 if(v.paper.location==='hand')return westTray(v)?v.rotor.locked?'load':'lock':v.rotor.locked?'lock':'ccw';
 if(v.paper.feed!==1)return'inspect';
 if(v.paper.marks.length===0)return westTray(v)?v.rotor.locked?'stamp':'lock':v.rotor.locked?'lock':'ccw';
 if(v.paper.marks.length===1){
  if(!v.crossed){const sector=player?turnRiderSector(v,player):null;if(sector!==null)return v.rotor.locked?'lock':'cw';if(turnAngleDistance(v.rotor.angle,0)>EPS)return v.rotor.locked?'lock':'cw';return!v.rotor.locked?'lock':'inspect';}
  if(!v.shortcutOpen)return'shortcut';
  return eastTray(v)?v.rotor.locked?'emboss':'lock':v.rotor.locked?'lock':'ccw';
 }
 return westTray(v)?v.rotor.locked?'check':'lock':v.rotor.locked?'lock':'cw';
}
/** Walking targets for boarding and leaving a compartment are separate from machine actions. */
export function turnGuideTarget(v:TurnState,player:TurnPoint):{point:TurnPoint;label:string;radius?:number}|null{
 if(v.demo!=='done'||v.paper.location!=='tray'||v.paper.marks.join(',')!=='stamp'||v.crossed)return null;
 const sector=turnRiderSector(v,player),r=v.rotor;
 if(sector!==null){
  if(r.locked&&r.gates===1&&player.x>C.x+3&&Math.abs(player.z-C.z)<1.8)return{point:{x:player.x<114.2?114.3:115.5,z:130},label:'Keluar melalui tengah bukaan timur',radius:.35};
  return{point:r.phase!=='idle'?turnSectorPoint(r.target,sector,3.55):turnControlPoint(v,player),label:r.phase!=='idle'?'Tetap di kompartemen kosong sampai poros berhenti':r.locked?'Lepas pengunci melalui pegangan dalam':'Putar searah jam menuju pintu timur'};
 }
 if(turnAngleDistance(r.angle,0)>EPS)return{point:P.cw,label:'Sejajarkan kompartemen I ke pintu barat'};
 if(!r.locked||r.gates!==1)return{point:P.lock,label:'Kunci poros lalu tunggu pintu pengaman terbuka'};
 const portal={x:101.7,z:130};if(dist(player,portal)>.55)return{point:portal,label:'Dekati tengah bukaan BARAT',radius:.35};
 return{point:turnSectorPoint(0,0,3.9),label:'Naik lurus ke kompartemen I yang kosong',radius:.35};
}
export function turnObjective(v:TurnState,player?:TurnPoint):{title:string;detail:string}{
 if(v.reportRead)return{title:'Putaran Terakhir selesai · 07.30',detail:'Berkas cap dan embos sah, petugas keluar dari kompartemen II dan tanda serah terima dicatat. Jalan pintas utara kembali ke Halaman Penjemputan.'};
 if(v.demo==='watch')return{title:'Amati nomor yang ikut poros',detail:'Tetap di tanda aman. Petugas terbawa seperempat putaran lalu kembali; kompartemen II tetap sektornya meskipun posisi dunia berubah.'};
 if(v.released&&!turnDeparted(v))return{title:'Tunggu petugas melewati pos timur',detail:'Pintu petugas menahan motor tetap terkunci. Lapangkan jalurnya menuju baki tanda serah terima di pos timur.'};
 if(v.press.phase!=='idle')return{title:'Tunggu kepala alat kembali ke atas',detail:turnPressStatus(v)+'. Bekas muncul saat alat menyentuh lembar; poros dan laci ditahan selama penekanan.'};
 if(v.rotor.phase!=='idle')return{title:v.rotor.blocked!=='none'?'Lapangkan lintasan pintu putar':v.rotor.phase==='paused'?'Lanjutkan putaran yang dihentikan':v.rotor.phase==='closing'?'Tunggu pintu pengaman menutup':v.rotor.phase==='windup'?'Bersiap mengikuti lantai putar':'Tunggu poros sampai di takik',detail:turnInspection(v)};
 if(v.paper.damaged)return{title:'Ganti lembar dengan urutan yang salah',detail:'Kembalikan baki ke jendela barat, kunci poros lalu ambil lembar. Pos menyediakan lembar kosong baru; petunjuk tetap tersimpan.'};
 if(v.paper.location==='tray'&&v.paper.marks.join(',')==='stamp'&&!v.crossed)return{title:'Menyeberang melalui kompartemen kosong',detail:'Sejajarkan kompartemen I ke pintu barat pada takik I. Naik dari barat, lepas kunci melalui pegangan di dalam, putar dua takik searah jam, lalu kunci dan keluar di timur. Pandangan tidak ikut diputar paksa.'};
 switch(turnNextAction(v,player)){
 case'briefing':return{title:'Temukan Paviliun Gerbang',detail:'Dari halaman laporan 07.15, lewati sisi meja menuju bukaan selatan dan baca tugas lobi barat.'};
 case'demo':return{title:'Amati Kompartemen Dua dari tanda aman',detail:'Tanda pengamatan berada di sudut barat daya paviliun. Perhatikan nomor lantai, kaki dan tangan petugas ketika poros bergerak.'};
 case'instructions':return{title:'Baca urutan pengesahan berkas',detail:'Instruksi lobi menjelaskan CAP BARAT → EMBOS TIMUR → PEMERIKSAAN BARAT. Lembar dapat dibaca kembali melalui Tas.'};
 case'blank':return{title:'Ambil lembar kosong di pos barat',detail:'Siapkan lembar pada rak pos, lalu sejajarkan baki III dengan jendela barat pada takik IV.'};
 case'load':return{title:'Masukkan lembar ke baki III',detail:'Baki berada di jendela barat dan poros terkunci. Tunggu laci mengantar lembar sepenuhnya sebelum memberi cap.'};
 case'stamp':return{title:'Cap berkas di stasiun barat',detail:'Gunakan tuas cap setelah baki berhenti di jendela dan pengunci poros terpasang.'};
 case'emboss':return{title:'Embos berkas dari bilik timur',detail:'Baki III harus sejajar dengan jendela timur pada takik II, poros dikunci dan cap barat sudah ada pada lembar.'};
 case'check':return{title:'Kembalikan berkas untuk pemeriksaan barat',detail:'Bawa baki III ke jendela barat pada takik IV, kunci lalu periksa urutan cap dan embos.'};
 case'shortcut':return{title:'Buka jalan pintas dari sisi timur',detail:'Gerendel utara dapat dibuka setelah penyeberangan. Jalan ini kembali ke lobi tanpa mengulang perjalanan melalui rotor.'};
 case'release':return{title:'Lepaskan petugas dari Kompartemen Dua',detail:'Berkas sudah diterima. Sejajarkan petugas ke pintu timur pada takik I, kunci poros lalu buka gerendel pelepasan.'};
 case'token':return{title:'Ambil tanda di baki pos timur',detail:'Petugas telah melewati batas. Ambil tanda serah terima untuk menutup pencatatan.'};
 case'record':return{title:'Catat tanda dan berkas sah',detail:'Bawa tanda ke buku pos gerbang timur. Berkas pengesahan yang sah sudah ada pada baki penerimaan.'};
 case'exit':return{title:'Buka gerbang pulang',detail:'Pencatatan selesai. Gerbang selatan ruang timur mengarah ke laporan 07.30.'};
 case'report':return{title:'Baca laporan 07.30',detail:'Buku akhir berada di halaman sesudah gerbang. Hasil pengesahan serta kedudukan poros ikut simpanan.'};
 case'lock':return{title:v.rotor.locked?'Lepas pengunci sebelum mengatur arah':'Kunci poros di takik yang sejajar',detail:'Pintu pengaman hanya membuka sesudah poros diam dan terkunci. Kendali juga tersedia pada pegangan kompartemen kosong.'};
 default:return{title:'Atur perpindahan baki melalui pintu putar',detail:'Baki III berada di barat pada takik IV dan di timur pada takik II. Gunakan searah/lawan jam, hentikan, lalu kunci di takik yang dibutuhkan.'};
 }
}
export function turnReport(v:TurnState):string{return v.reportRead?'PAVILIUN GERBANG · LAPORAN 07.30\nBerkas melewati cap barat lalu embos timur dan dinyatakan sah di penerimaan. Kompartemen II disejajarkan dengan pintu petugas. Petugas berjalan keluar; tanda serah terima dicatat. Gerbang pulang terbuka.':'Paviliun menunggu berkas sah, pelepasan petugas dan pencatatan gerbang pulang.';}
const num=(n:unknown,a:number,b:number)=>typeof n==='number'&&Number.isFinite(n)&&n>=a&&n<=b;
export function validTurn(v:TurnState):boolean{
 if(!v||typeof v!=='object'||!v.rotor||!v.paper||!Array.isArray(v.paper.marks)||!v.press)return false;
 const h=v.press;if(Object.keys(h).length!==5||!['none','stamp','emboss'].includes(h.kind)||!['idle','down','contact','up'].includes(h.phase)||typeof h.applied!=='boolean'||!Number.isInteger(h.attempt)||!num(h.attempt,0,1000000))return false;
 if(h.phase==='idle'?(h.kind!=='none'||h.time!==0||h.applied||h.attempt!==0):(h.kind==='none'||!num(h.time,0,TURN_PRESS_TIMES[h.phase])||h.time>=TURN_PRESS_TIMES[h.phase]||h.applied!==(h.phase!=='down')))return false;
 if(![v.started,v.briefed,v.copyOwned,v.copyFromShade,v.instructionsRead,v.crossed,v.released,v.tokenTaken,v.recorded,v.exitOpen,v.shortcutOpen,v.reportRead,v.rotor.locked,v.paper.damaged,v.paper.approved].every(b=>typeof b==='boolean'))return false;
 if(!['new','watch','done'].includes(v.demo)||!Number.isInteger(v.demoRemaining)||!num(v.demoRemaining,0,2)||!num(v.grace,0,4))return false;
 if(v.demo==='watch'?(v.demoRemaining<1):(v.demoRemaining!==0))return false;
 const r=v.rotor;if((!num(r.angle,0,TAU)||r.angle>=TAU)||(!num(r.target,0,TAU)||r.target>=TAU)||!turnAligned(r.target)||![-1,1].includes(r.direction)||!['idle','closing','windup','turning','paused'].includes(r.phase)||!['closing','windup','turning'].includes(r.resumePhase)||!num(r.warnClock,0,WARNING)||!num(r.gates,0,1)||!['none','player','ghost','door'].includes(r.blocked))return false;
 if(r.locked&&(r.phase!=='idle'||!turnAligned(r.angle))||r.phase==='idle'&&(!turnAligned(r.angle)||turnAngleDistance(r.angle,r.target)>EPS)||(['windup','turning'].includes(r.phase)||r.phase==='paused'&&r.resumePhase!=='closing')&&r.gates!==0)return false;
 if(r.phase==='windup'&&r.warnClock<=0||r.phase==='turning'&&r.warnClock!==0||r.phase==='paused'&&(r.resumePhase==='windup'?r.warnClock<=0:r.warnClock!==0)||['idle','closing'].includes(r.phase)&&r.warnClock!==0)return false;
 if(r.phase!=='turning'&&r.phase!=='closing'&&r.blocked!=='none')return false;
 const p=v.paper;if(!['none','hand','tray','intake'].includes(p.location)||!num(p.feed,0,1)||!Number.isInteger(p.attempt)||!num(p.attempt,0,1000000)||p.marks.length>2||p.marks.some(m=>m!=='stamp'&&m!=='emboss')||new Set(p.marks).size!==p.marks.length)return false;
 if((p.location==='none'||p.location==='hand')&&p.feed!==0||p.location==='none'&&(p.attempt!==0||p.marks.length||p.damaged||p.approved)||p.location!=='none'&&p.attempt<1)return false;
 if(p.damaged!==(p.marks[0]==='emboss')||p.approved&&(p.location!=='intake'||p.marks.join(',')!=='stamp,emboss'||p.damaged)||p.location==='intake'&&!p.approved)return false;
 if(h.phase!=='idle'&&(!machineReady(v)||p.location!=='tray'||p.feed!==1||p.approved||h.attempt!==p.attempt||(h.kind==='stamp'?!westTray(v):!eastTray(v)||!v.crossed)||p.marks.includes(h.kind as 'stamp'|'emboss')!==h.applied||v.released||v.demo!=='done'))return false;
 if(v.briefed!==v.copyOwned||v.briefed&&!v.started||v.copyFromShade&&!v.copyOwned||!num(v.departureDistance,0,turnDepartureLength()))return false;
 if(v.shortcutOpen&&!v.crossed||!v.released&&v.departureDistance!==0||v.released&&(!p.approved||p.feed!==0||!r.locked||r.phase!=='idle'||turnAngleDistance(r.angle,0)>EPS)||v.tokenTaken&&!turnDeparted(v)||v.recorded&&(!v.tokenTaken||!p.approved)||v.exitOpen&&!v.recorded||v.reportRead&&!v.exitOpen)return false;
 if(!v.briefed&&(v.demo!=='new'||v.instructionsRead||v.shortcutOpen||p.location!=='none'))return false;
 if(v.demo==='new'&&(r.angle!==0||r.target!==0||r.phase!=='idle'||!r.locked||r.gates!==1||p.location!=='none'||v.crossed||v.released||v.grace!==0))return false;
 if(v.demo==='watch'&&(p.location==='tray'||v.released||r.locked))return false;
 return true;
}
