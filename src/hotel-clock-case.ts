import type {HotelEffect,HotelState} from './hotel-case';
import {CLOCK_POINTS as P,CLOCK_PATROL,CLOCK_TRIAL_PATH,CLOCK_GEAR_INPUT,CLOCK_GEAR_SLOTS,CLOCK_GEAR_SPECS,CLOCK_BEAT_SECONDS,type ClockPoint} from './hotel-clock-layout';
export type ClockGear='small'|'medium'|'large';
export type ClockAction='briefing'|'demo'|'instructions'|'inspect'|'run'|'hold'|'beat'|'small'|'medium'|'large'|'slotA'|'slotB'|'slotC'|'removeA'|'removeB'|'removeC'|'gears'|'clutch'|'crank'|'trial'|'reset'|'shortcut'|'token'|'record'|'exit'|'report';
export interface ClockCommand {kind:'clock';action:ClockAction}
export type ClockBlocker='none'|'player'|'ghost'|'grateA'|'grateB';
export interface ClockState {
 started:boolean;briefed:boolean;copyOwned:boolean;copyFromTurn:boolean;instructionsRead:boolean;gearDiagramRead:boolean;
 demo:'new'|'watch'|'done';demoStage:'run'|'hold'|'resume';demoClock:number;grace:number;
 machine:{beat:number;phase:number;mode:'hold'|'run'|'single';blocked:ClockBlocker};
 gears:{found:Record<ClockGear,boolean>;slots:[ClockGear|null,ClockGear|null,ClockGear|null];selected:ClockGear|null;clutch:boolean;driveAngle:number;crankRemaining:number};
 trial:{status:'idle'|'running'|'passed'|'failed';beats:number;start:ClockPoint;startBeat:number};
 workshopVisited:boolean;galleryVisited:boolean;shortcutOpen:boolean;tokenTaken:boolean;recorded:boolean;exitOpen:boolean;reportRead:boolean;
}
export interface ClockPose extends ClockPoint {yaw:number}
export interface ClockMotion {beat:number;phase:number;ghost:ClockPose;grates:[number,number]}
export type ClockSweep=(before:ClockMotion,next:ClockMotion,player:ClockPoint)=>true|Exclude<ClockBlocker,'none'>|false;
export const CLOCK_INSTRUCTIONS='RUMAH JAM GERBANG · 07.30–07.45\nPenjaga bergerak satu ruas setiap ketukan. JALANKAN berulang, TAHAN membekukan fase sebenarnya, SATU KETUKAN berhenti di batas berikut. Kisi I/II bergantian; tunggu terbuka.\nLepas kopling dan tahan mesin untuk memasang tiga roda. Jarak poros harus sama dengan jumlah jari-jari. Setiap pasangan membalik arah; besar roda mengubah laju. Keluaran harus berbalik 1:1 dan tanda cakram menghadap segitiga. Buka pintas galeri, lalu uji tiga ketukan dari pos.';
const TAU=Math.PI*2,EPS=1e-8,STEP_START=.4,STEP_END=.9,CRANK_SPEED=Math.PI/3.6,ids:ClockGear[]=['small','medium','large'];
const clamp=(n:number,a=0,b=1)=>Math.max(a,Math.min(b,n));
const mod=(n:number)=>((n%TAU)+TAU)%TAU;
const dist=(a:ClockPoint,b:ClockPoint)=>Math.hypot(a.x-b.x,a.z-b.z);
const mix=(a:number,b:number,f:number)=>a+(b-a)*f;
const smooth=(f:number)=>{const t=clamp(f);return t*t*(3-2*t);};
const reject=(message:string):HotelEffect=>({ok:false,message});
function effect(message:string,id?:string,title?:string):HotelEffect{return{ok:true,message,evidence:id?{id:'clock_'+id+'39',title:title!,note:message}:undefined};}
export function newClock():ClockState{return{
 started:false,briefed:false,copyOwned:false,copyFromTurn:false,instructionsRead:false,gearDiagramRead:false,
 demo:'new',demoStage:'run',demoClock:0,grace:0,machine:{beat:0,phase:0,mode:'hold',blocked:'none'},
 gears:{found:{small:false,medium:false,large:false},slots:[null,null,null],selected:null,clutch:false,driveAngle:0,crankRemaining:0},
 trial:{status:'idle',beats:0,start:{...CLOCK_PATROL[0]},startBeat:0},
 workshopVisited:false,galleryVisited:false,shortcutOpen:false,tokenTaken:false,recorded:false,exitOpen:false,reportRead:false,
};}
export const CLOCK_GEAR_TRAY:Record<ClockGear,ClockPoint>={small:{x:136.1,z:158.6},medium:{x:137.1,z:158.6},large:{x:138.1,z:158.6}};
export function clockGearLocation(v:ClockState,id:ClockGear):'rack'|'tray'|'slotA'|'slotB'|'slotC'{const slot=v.gears.slots.indexOf(id);return slot>=0?('slot'+String.fromCharCode(65+slot))as 'slotA'|'slotB'|'slotC':v.gears.found[id]?'tray':'rack';}
export function clockGearPoint(v:ClockState,id:ClockGear):ClockPoint{const loc=clockGearLocation(v,id);return loc==='rack'?P[id]:loc==='tray'?CLOCK_GEAR_TRAY[id]:P[loc];}
type ClockRegion='west'|'workshop'|'gallery';
const clockRegion=(p:ClockPoint):ClockRegion=>p.x<128?'west':p.z<168?'workshop':'gallery';
/** A normal-height body must clear the actual rising grate before a console
 * across that wall is considered reachable. The open inside shortcut is a separate edge. */
export function clockReachableControls(v:ClockState,player:ClockPoint):ClockPoint[]{
 const edges:{a:ClockRegion;b:ClockRegion;p:ClockPoint;open:boolean}[]=[{a:'west',b:'workshop',p:{x:128,z:164},open:clockGrateOpen(v,0)*3.55>1.85},{a:'workshop',b:'gallery',p:{x:136,z:168},open:clockGrateOpen(v,1)*3.55>1.85},{a:'west',b:'gallery',p:{x:128,z:176},open:v.shortcutOpen}];
 const controls=[{region:'west' as const,p:P.westControl},{region:'workshop' as const,p:P.eastControl},{region:'gallery' as const,p:P.galleryControl}],start=clockRegion(player);
 const cost=(goal:ClockRegion):number=>{let best=Infinity;const visit=(region:ClockRegion,p:ClockPoint,n:number,seen:ClockRegion[])=>{if(region===goal){best=Math.min(best,n+dist(p,controls.find(c=>c.region===goal)!.p));return;}for(const e of edges){if(!e.open)continue;const next=e.a===region?e.b:e.b===region?e.a:null;if(next&&!seen.includes(next))visit(next,e.p,n+dist(p,e.p),[...seen,next]);}};visit(start,player,0,[start]);return best;};
 return controls.map(c=>({point:c.p,cost:cost(c.region)})).filter(c=>Number.isFinite(c.cost)).sort((a,b)=>a.cost-b.cost).map(c=>c.point);
}
export function clockControlPoint(v:ClockState,player?:ClockPoint):ClockPoint{return player?clockReachableControls(v,player)[0]??P.westControl:P.westControl;}
export function clockActionPoint(v:ClockState,action:ClockAction,player?:ClockPoint):ClockPoint{return['run','hold','beat','inspect'].includes(action)?clockControlPoint(v,player):ids.includes(action as ClockGear)?clockGearPoint(v,action as ClockGear):P[action];}
export type ClockMotorAction='run'|'hold'|'beat'|'inspect';
export function clockMotorReason(v:ClockState,a:ClockMotorAction):string|null{
 if(a==='inspect')return null;if(v.demo!=='done')return'Selesaikan contoh pengamatan dahulu.';if(v.trial.status==='passed')return'Uji sudah selesai; lanjutkan pencatatan.';
 if(a==='hold')return v.machine.mode==='hold'?'Mesin sudah ditahan pada fase ini.':null;
 if(v.gears.crankRemaining>0)return'Tunggu engkol uji berhenti.';
 if(v.machine.mode==='single')return'Satu ketukan sedang diselesaikan. Tunggu batas atau gunakan Tahan.';
 if(v.machine.mode==='run')return'Jam sedang berjalan. Gunakan Tahan sebelum memilih mode lain.';
 return null;
}
export function clockPreferredMotorAction(v:ClockState):ClockMotorAction{return v.machine.mode==='run'?'hold':v.machine.mode==='single'?'hold':'run';}
export function clockMotorOptions(v:ClockState){const preferred=clockPreferredMotorAction(v);return(['run','hold','beat','inspect']as const).map(action=>({action,label:action==='run'?'Jalankan jam':action==='hold'?'Tahan fase mesin':action==='beat'?'Majukan satu ketukan':'Periksa mesin',reason:clockMotorReason(v,action),preferred:action===preferred}));}
export function clockTrialChecklist(v:ClockState){const t=clockGearTrain(v),rows=[{id:'held',label:'Mesin ditahan',ok:v.machine.mode==='hold'},{id:'boundary',label:'Tepat di batas ketukan',ok:v.machine.phase===0},{id:'crank',label:'Engkol sudah diam',ok:v.gears.crankRemaining===0},{id:'contacts',label:'Ketiga pasangan gigi bersinggungan',ok:t.connected},{id:'ratio',label:'Keluaran berbalik 1:1',ok:t.connected&&Math.abs(t.ratio+1)<EPS},{id:'dial',label:'Cakram sejajar ke segitiga',ok:t.aligned},{id:'clutch',label:'Kopling terpasang',ok:v.gears.clutch},{id:'shortcut',label:'Pintas galeri terbuka',ok:v.shortcutOpen}];return{rows,ready:rows.every(r=>r.ok),missing:rows.filter(r=>!r.ok).map(r=>r.label)};}
export function clockGrateOpen(v:ClockState,index:0|1):number{
 const m=v.machine;
 if(v.trial.status==='running'||v.trial.status==='passed'){
  if(v.trial.beats>0||v.trial.status==='passed')return 1;
  const initial=(v.trial.startBeat%2===0)===(index===0)?1:0;
  return mix(initial,1,smooth((m.phase-.08)/.24));
 }
 const initial=(m.beat%2===0)===(index===0)?1:0;
 return mix(initial,1-initial,smooth((m.phase-.18)/.24));
}
export function clockGhostPoint(v:ClockState):ClockPose{
 const trial=v.trial.status==='running'||v.trial.status==='passed';
 let a:ClockPoint,b:ClockPoint;
 if(trial){const n=v.trial.beats;if(n>=3)return{...CLOCK_TRIAL_PATH[2],yaw:0};a=n===0?v.trial.start:CLOCK_TRIAL_PATH[n-1];b=CLOCK_TRIAL_PATH[n];}
 else {a=CLOCK_PATROL[v.machine.beat%CLOCK_PATROL.length];b=CLOCK_PATROL[(v.machine.beat+1)%CLOCK_PATROL.length];}
 const f=smooth((v.machine.phase-STEP_START)/(STEP_END-STEP_START));
 return{x:mix(a.x,b.x,f),z:mix(a.z,b.z,f),yaw:Math.atan2(b.x-a.x,b.z-a.z)};
}
export function clockMotion(v:ClockState):ClockMotion{return{beat:v.machine.beat,phase:v.machine.phase,ghost:clockGhostPoint(v),grates:[clockGrateOpen(v,0),clockGrateOpen(v,1)]};}
export function clockPendulumAngle(v:ClockState):number{return Math.cos((v.machine.beat+v.machine.phase)*Math.PI)*.5;}
export function clockGearTrain(v:ClockState):{contacts:[boolean,boolean,boolean];connected:boolean;ratio:number;direction:-1|0|1;angles:[number,number,number];diskAngle:number;aligned:boolean}{
 const g=v.gears;let radius:number=CLOCK_GEAR_INPUT.radius,angle=g.driveAngle,connected=true,ratio=1;
 const contacts:[boolean,boolean,boolean]=[false,false,false],angles:[number,number,number]=[0,0,0];
 for(let i=0;i<3;i++){
  const id=g.slots[i],previous=i===0?CLOCK_GEAR_INPUT:CLOCK_GEAR_SLOTS[i-1],slot=CLOCK_GEAR_SLOTS[i];
  contacts[i]=!!id&&Math.abs(Math.hypot(slot.x-previous.x,slot.z-previous.z)-(radius+(id?CLOCK_GEAR_SPECS[id].radius:0)))<1e-6;
  connected=connected&&contacts[i];
  if(id){const nextRadius=CLOCK_GEAR_SPECS[id].radius;if(connected){ratio*=-radius/nextRadius;angle=-angle*radius/nextRadius;angles[i]=angle;}else angle=0;radius=nextRadius;}
  else{connected=false;angle=0;radius=0;}
 }
 const diskAngle=mod(angles[2]),aligned=connected&&Math.abs(Math.atan2(Math.sin(diskAngle-Math.PI),Math.cos(diskAngle-Math.PI)))<1e-6;
 return{contacts,connected,ratio:connected?ratio:0,direction:connected?(ratio<0?-1:1):0,angles,diskAngle,aligned};
}
export function clockGearAngles(v:ClockState):[number,number,number]{return clockGearTrain(v).angles;}
export function clockDiskAligned(v:ClockState):boolean{return clockGearTrain(v).aligned;}
export function clockGearInspection(v:ClockState):string{
 const t=clockGearTrain(v),g=v.gears;
 return'DIAGRAM TRANSMISI · tiga poros tetap\nJarak: 1,350 m → 1,575 m → 1,125 m. Jari-jari kecil 0,450 m; sedang 0,675 m; besar 0,900 m.\n'+g.slots.map((id,i)=>String.fromCharCode(65+i)+': '+(id?CLOCK_GEAR_SPECS[id].label:'kosong')+' · '+(t.contacts[i]?'gigi bersinggungan':'belum bersinggungan')).join('\n')+'\nKeluaran '+(t.connected?(t.direction===-1?'← BERBALIK':'→ SEARAH')+' · '+Math.abs(t.ratio).toFixed(2)+':1':'belum tersambung')+'; sasaran ← BERBALIK 1:1.\nCakram '+Math.round(t.diskAngle*180/Math.PI)+'°; sasaran segitiga 180°'+(t.aligned?' · SEJAJAR':'')+'. Engkol uji memajukan masukan ke garis 90° berikut.\nKopling '+(g.clutch?'TERPASANG':'LEPAS')+'; '+(g.crankRemaining>0?'engkol bergerak':'engkol diam')+'. Tahan mesin dan lepas kopling sebelum mengubah roda.';
}
export function clockTrialProgress(v:ClockState):string{const m=v.machine,blocked={none:'',player:'pemain di lintasan',ghost:'jalur Penjaga terhalang',grateA:'tubuh di kisi I',grateB:'tubuh di kisi II'}[m.blocked];return'Uji '+({idle:'belum dimulai',running:'berjalan',passed:'lulus',failed:'belum siap'}[v.trial.status])+' · '+v.trial.beats+'/3 ketukan · '+(v.trial.status==='passed'?'Penjaga tiba di pos':blocked?'Tertahan: '+blocked:v.trial.status==='running'?(m.phase<STEP_START?'peringatan sebelum langkah':m.phase<STEP_END?'Penjaga sedang berjalan':'Penjaga tiba pada ruas ini'):'periksa checklist sebelum Uji');}
export function clockInspection(v:ClockState):string{
 const m=v.machine,blocked={none:'',player:'PEMAIN',ghost:'JALUR PENJAGA',grateA:'TUBUH DI KISI I',grateB:'TUBUH DI KISI II'}[m.blocked];
 return['JAM GERBANG · ketukan '+m.beat+' · fase '+Math.round(m.phase*100)+'%',blocked?'TERTAHAN · '+blocked:m.mode==='hold'?'DITAHAN PEMAIN':m.mode==='single'?'MAJU SATU KETUKAN':'BERJALAN BERULANG','Kisi I '+Math.round(clockGrateOpen(v,0)*100)+'% / Kisi II '+Math.round(clockGrateOpen(v,1)*100)+'% terbuka.',(m.phase<.18?'PERINGATAN KISI':m.phase<STEP_START?'KISI BERPINDAH':m.phase<STEP_END?'PENJAGA MELANGKAH':'LANGKAH TIBA')+' · satu fase menggerakkan pendulum, kisi dan penjaga.',clockTrialProgress(v)].join('\n');
}
export function gearEditable(v:ClockState):boolean{return v.machine.mode==='hold'&&!v.gears.clutch&&v.gears.crankRemaining===0&&v.trial.status!=='running'&&v.trial.status!=='passed';}
export function clockAction(state:HotelState,action:ClockAction,player?:ClockPoint):HotelEffect{
 const v=state.clock,m=v.machine,g=v.gears;
 if(!state.active)return reject('Lanjutkan perjalanan Rumah Jam dahulu.');
 if(player&&dist(player,clockActionPoint(v,action,player))>2.1)return reject('Dekati kendali atau dudukan roda yang ingin digunakan.');
 if(action==='briefing'){
  if(v.briefed)return effect('Atur ketukan dari ceruk, perbaiki transmisi dan sejajarkan cakram sebelum uji tiga ketukan.');
  if(!v.started&&!state.turn.recorded)return reject('Catat serah terima Paviliun Gerbang sebelum membawa salinan ke Rumah Jam.');
  v.started=v.briefed=v.copyOwned=true;v.copyFromTurn=state.turn.recorded;
  return effect(v.copyFromTurn?'Salinan serah terima 07.30 diterima. Rumah Jam kehilangan satu ketukan; amati Penjaga Detik dari balik pagar.':'Pos menyediakan salinan awal serah terima. Amati Penjaga Detik dari ceruk pengamatan sebelum mengoperasikan jam.','brief','Rumah Jam · Serah Terima');
 }
 if(!v.briefed)return reject('Baca tugas pos jam dahulu.');
 if(action==='inspect')return effect(clockInspection(v));
 if(action==='instructions'){v.instructionsRead=true;return effect(CLOCK_INSTRUCTIONS,'instructions','Instruksi Jam Gerbang');}
 if(action==='gears'){v.gearDiagramRead=true;return effect(clockGearInspection(v),'diagram','Diagram Transmisi Jam');}
 if(action==='demo'){
  if(v.trial.status==='running'||v.trial.status==='passed')return reject('Uji akhir sudah dimulai; lanjutkan urutan ketukan dari pos.');
  if(v.demo==='watch')return effect('Tetap di ceruk. Amati pendulum, kisi dan kaki Penjaga saat contoh ditahan lalu dilanjutkan.');
  if(m.mode!=='hold'||m.phase!==0||g.crankRemaining>0||g.clutch)return reject('Tahan mesin tepat di batas ketukan dan lepas kopling sebelum mengulang contoh. Gunakan Satu Ketukan untuk mencapai batas.');
  v.demo='watch';v.demoStage='run';v.demoClock=0;m.mode='run';m.blocked='none';
  return effect('Jam berjalan dari batas ketukan. Perhatikan ancang-ancang, kisi dan satu langkah Penjaga; contoh menahan fase di tengah lalu melanjutkan.');
 }
 if(v.demo!=='done'&&v.demo!=='watch')return reject('Amati contoh aman Penjaga Detik dahulu.');
 if(v.demo==='watch')return reject('Amati contoh sampai ditahan, dilanjutkan dan berhenti pada batas berikut.');
 if(action==='shortcut'){
  if(!v.galleryVisited||player&&player.x<128)return reject('Buka gerendel pintas dari dalam galeri setelah melewati kisi II.');v.shortcutOpen=true;
  return{...effect('Jalan pintas galeri terbuka menuju pos jam dan Paviliun Gerbang.'),cue:'door',cuePosition:{...P.shortcut,y:1.2}};
 }
 if(action==='token'){if(v.trial.status!=='passed')return reject('Selesaikan tiga ketukan dan tunggu Penjaga benar-benar tiba di pos.');v.tokenTaken=true;return effect('Lembar pencatat muncul di baki pergantian. Ambil untuk menutup ketukan yang tertinggal.','token','Lembar Pencatat Jam');}
 if(action==='record'){if(!v.tokenTaken||v.trial.status!=='passed')return reject('Bawa lembar pencatat setelah Penjaga tiba.');v.recorded=true;return effect('Tiga ketukan dan kedatangan Penjaga dicatat bersama salinan serah terima. Gerbang halaman dapat dibuka.','record','Pencatatan Jam Selesai');}
 if(action==='exit'){if(!v.recorded)return reject('Catat lembar jam pada pos pergantian dahulu.');v.exitOpen=true;return{...effect('Gerbang halaman terbuka menuju laporan 07.45.'),cue:'door',cuePosition:{...P.exit,y:1.2}};}
 if(action==='report'){if(!v.exitOpen)return reject('Buka gerbang setelah pencatatan selesai.');v.reportRead=true;return effect(clockReport(v),'report','Detik yang Tertinggal · 07.45');}
 if(v.trial.status==='passed')return reject('Uji jam sudah sah; ambil lembar dan lanjutkan pencatatan akhir.');
 if(['run','hold','beat'].includes(action)){const reason=clockMotorReason(v,action as ClockMotorAction);if(reason)return reject(reason);}
 if(action==='hold'){m.mode='hold';m.blocked='none';return effect('Mesin ditahan pada fase sebenarnya. Pendulum, kisi dan langkah berhenti bersama; Jalankan atau Satu Ketukan melanjutkan dari sini.');}
 if(action==='run'||action==='beat'){
  if(g.crankRemaining>0)return reject('Tunggu engkol uji berhenti sebelum menggerakkan jam.');
  m.mode=action==='run'?'run':'single';m.blocked='none';return effect(action==='run'?'Jam melanjutkan berulang dari fase saat ini. Kisi memberi peringatan sebelum berpindah.':'Mesin maju sampai batas ketukan berikut, lalu ditahan otomatis. Kisi terbuka penuh di batas; tidak perlu mengejar selang waktu sempit.');
 }
 if(ids.includes(action as ClockGear)){
  const id=action as ClockGear;if(!gearEditable(v))return reject('Tahan mesin, tunggu engkol berhenti dan lepas kopling sebelum mengambil atau memilih roda.');
  if(g.slots.includes(id))return reject('Roda itu masih terpasang. Lepas dari dudukannya sebelum memilihnya di baki kerja.');
  const first=!g.found[id];g.found[id]=true;g.selected=id;return effect('Roda '+CLOCK_GEAR_SPECS[id].label+(first?' ditemukan dan dipindahkan ke baki kerja.':' dipilih dari baki kerja.')+' Pilih dudukan tetap; roda yang dilepas kembali ke baki.',id,'Roda Gigi · '+CLOCK_GEAR_SPECS[id].label);
 }
 if(action.startsWith('slot')||action.startsWith('remove')){
  if(!gearEditable(v))return reject('Tahan mesin, lepas kopling dan tunggu engkol diam sebelum mengubah roda.');
  const index=action.charCodeAt(action.length-1)-65;if(index<0||index>2)return reject('Pilih salah satu dudukan A, B atau C.');
  if(action.startsWith('remove')){if(!g.slots[index])return reject('Dudukan ini sudah kosong.');g.selected=g.slots[index];g.slots[index]=null;}
  else{if(!g.selected||!g.found[g.selected])return reject('Pilih roda yang sudah ditemukan pada baki kerja terlebih dahulu.');if(g.slots.includes(g.selected))return reject('Satu roda hanya dapat menempati satu dudukan.');g.slots[index]=g.selected;g.selected=null;}
  g.driveAngle=0;v.trial.status='idle';return effect('Dudukan '+String.fromCharCode(65+index)+' diubah. Engkol kembali ke garis nol; periksa kontak gigi, arah serta laju keluaran.');
 }
 if(action==='crank'){
  if(m.mode!=='hold'||g.clutch||v.trial.status==='running')return reject('Tahan jam dan lepas kopling sebelum menguji transmisi dengan engkol.');
  if(g.crankRemaining>0)return reject('Engkol masih bergerak menuju seperempat putaran.');
  g.crankRemaining=Math.PI/2-((g.driveAngle%(Math.PI/2)+Math.PI/2)%(Math.PI/2));if(g.crankRemaining<EPS)g.crankRemaining=Math.PI/2;return effect('Engkol memajukan masukan ke garis 90° berikut. Roda yang bersinggungan bergerak dengan perbandingan jari-jari; cakram keluaran memperlihatkan hasilnya.');
 }
 if(action==='clutch'){
  if(m.mode!=='hold'||g.crankRemaining>0||v.trial.status==='running')return reject('Tahan jam dan tunggu engkol diam sebelum mengubah kopling.');
  if(g.clutch){g.clutch=false;return effect('Kopling dilepas. Roda dapat diubah saat jam tetap ditahan.');}
  const t=clockGearTrain(v);if(!t.connected||Math.abs(t.ratio+1)>EPS)return reject('Kopling belum dapat terpasang: seluruh gigi harus bersinggungan dan keluaran berbalik 1:1. Periksa jarak serta jari-jari roda.');
  if(!t.aligned)return reject('Sejajarkan tanda cakram ke segitiga 180° dengan engkol uji sebelum memasang kopling.');
  g.clutch=true;return effect('Kopling masuk. Keluaran berbalik 1:1 dan cakram sejajar; pos dapat memulai uji tiga ketukan.');
 }
 if(action==='trial'){
  if(v.trial.status==='running')return effect('Uji sedang berjalan. Tahan bila perlu, lalu jalankan untuk melanjutkan fase yang sama. Lapangkan jalur Penjaga.');
  const readiness=clockTrialChecklist(v);if(!readiness.ready)return reject('Uji belum siap: '+readiness.missing.slice(0,3).join('; ')+'. Perbaiki syarat ini lalu coba Uji; percobaan belum dimulai.');
  v.trial={status:'running',beats:0,start:{x:clockGhostPoint(v).x,z:clockGhostPoint(v).z},startBeat:m.beat};m.mode='run';m.blocked='none';
  return effect('Uji tiga ketukan dimulai. Kisi dibuka sebelum langkah pertama; Penjaga berangkat dari tempatnya yang sebenarnya. Tahan dapat menghentikan seluruh fase tanpa mengulang.');
 }
 if(action==='reset'){
  if(v.trial.status==='running')return reject('Uji yang berjalan tetap tersimpan. Tahan lalu lanjutkan; tidak perlu mengembalikan Penjaga atau mengulang komponen.');
  if(m.mode!=='hold'||g.crankRemaining>0)return reject('Tahan mesin dan tunggu engkol diam sebelum menyiapkan ulang.');
  v.trial.status='idle';v.trial.beats=0;m.blocked='none';return effect('Uji disiapkan ulang. Roda, petunjuk, posisi pendulum dan Penjaga tetap tersimpan. Perbaiki susunan lalu coba kembali.');
 }
 return reject('Periksa pendulum, kisi atau diagram transmisi.');
}
export function tickClock(state:HotelState,rawDt:number,player:ClockPoint,canAdvance?:ClockSweep):HotelEffect|null{
 if(!state.active||!Number.isFinite(rawDt)||rawDt<=0)return null;const v=state.clock;if(!v.briefed||v.reportRead)return null;
 const m=v.machine,g=v.gears;let time=Math.min(rawDt,.25),result:HotelEffect|null=null;
 if(player.x>129&&player.x<143&&player.z>153&&player.z<168)v.workshopVisited=true;
 if(player.x>129&&player.x<143&&player.z>168&&player.z<183)v.galleryVisited=true;
 while(time>EPS){const dt=Math.min(time,.04);time-=dt;v.grace=Math.max(0,v.grace-dt);
  if(g.crankRemaining>0){const step=Math.min(g.crankRemaining,dt*CRANK_SPEED);g.driveAngle+=step;g.crankRemaining=Math.max(0,g.crankRemaining-step);if(g.crankRemaining<EPS){g.crankRemaining=0;result=effect('Engkol tiba di seperempat putaran. Periksa kontak roda, arah dan tanda cakram.');}}
  if(v.demo==='watch'&&v.demoStage==='hold'){
   v.demoClock+=dt;if(v.demoClock>=1.5){v.demoClock=0;v.demoStage='resume';m.mode='run';}
   continue;
  }
  if(m.mode==='hold'){m.blocked='none';continue;}
  const before=clockMotion(v),oldPhase=m.phase,oldBeat=m.beat,oldTrialBeats=v.trial.beats,oldTrialStatus=v.trial.status,oldMode=m.mode;
  const limit=v.demo==='watch'&&v.demoStage==='run'?.64:1,nextPhase=Math.min(limit,m.phase+dt/CLOCK_BEAT_SECONDS),advance=nextPhase-m.phase;
  m.phase=nextPhase;
  if(m.phase>=1-EPS){m.phase=0;m.beat++;if(v.trial.status==='running')v.trial.beats++;
   if(v.trial.status==='running'&&v.trial.beats===3){v.trial.status='passed';m.mode='hold';}
   else if(oldMode==='single')m.mode='hold';
  }
  const proposed=clockMotion(v),safe=canAdvance?.(before,proposed,player)??true;
  if(safe!==true){m.phase=oldPhase;m.beat=oldBeat;m.mode=oldMode;v.trial.beats=oldTrialBeats;v.trial.status=oldTrialStatus;m.blocked=safe===false?'player':safe;}
  else{
   m.blocked='none';if(g.clutch)g.driveAngle+=advance*TAU/3;
   if(v.demo==='watch'&&v.demoStage==='run'&&m.phase>=.64-EPS){m.phase=.64;m.mode='hold';v.demoStage='hold';v.demoClock=0;result=effect('Contoh ditahan: pendulum, kisi dan langkah membeku pada fase yang sama. Sesaat lagi mekanisme dilanjutkan.');}
   else if(v.demo==='watch'&&v.demoStage==='resume'&&m.phase===0){v.demo='done';v.demoStage='run';v.demoClock=0;m.mode='hold';v.grace=3;result=effect('Satu langkah selesai setelah ditahan lalu dilanjutkan. Gunakan Satu Ketukan untuk menukar bukaan kisi tanpa mengejar waktu.','rule','Aturan Penjaga Detik');}
   else if(v.trial.status==='passed'&&oldTrialStatus==='running')result=effect('Tiga ketukan sah. Penjaga tiba di pos pergantian; lembar pencatat muncul pada baki.','trial','Uji Tiga Ketukan Sah');
   else if(m.mode==='hold'&&oldMode==='single'&&m.phase===0)result=effect('Satu ketukan selesai. Mesin ditahan tepat di batas dan kisi berhenti pada bukaan yang baru.');
  }
 }
 const ghost=clockGhostPoint(v);
 if(v.demo!=='watch'&&v.trial.status!=='passed'&&v.grace===0&&dist(player,ghost)<1.05&&state.difficulty!=='explore'){
  state.caught++;v.grace=4;m.mode='hold';m.blocked='none';
  return{...effect('Langkah Penjaga menyentuhmu. Kamu kembali ke pos bersama temuan; mesin ditahan pada fase yang sama. Gunakan ceruk dan satu ketukan sebelum masuk jalur.'),caught:true,recovery:{...P.recovery},sanityPenalty:state.difficulty==='hard'?8:4};
 }
 return result;
}
export function clockNextAction(v:ClockState,player?:ClockPoint):ClockAction{
 if(!v.briefed)return'briefing';if(v.demo!=='done')return'demo';if(!v.instructionsRead)return'instructions';
 if(v.trial.status==='passed')return!v.tokenTaken?'token':!v.recorded?'record':!v.exitOpen?'exit':'report';
 if(v.trial.status==='running')return v.machine.mode==='hold'?'run':'inspect';
 if(v.gears.crankRemaining>0)return'gears';
 if(v.machine.mode!=='hold')return v.machine.mode==='single'?'inspect':'hold';
 if(!v.workshopVisited&&clockGrateOpen(v,0)<1-EPS)return'beat';
 if(!v.gearDiagramRead)return'gears';
 for(const id of ids)if(!v.gears.found[id])return id;
 const desired:ClockGear[]=['large','medium','small'];
 for(let i=0;i<3;i++)if(v.gears.slots[i]!==desired[i]){
  if(v.gears.clutch)return'clutch';
  const id=desired[i],existing=v.gears.slots.indexOf(id);if(existing>=0)return('remove'+String.fromCharCode(65+existing))as ClockAction;
  if(v.gears.selected!==id)return id;return('slot'+String.fromCharCode(65+i))as ClockAction;
 }
 if(!v.galleryVisited)return v.gears.clutch?'clutch':clockGrateOpen(v,1)<1-EPS?'beat':'shortcut';
 if(!v.shortcutOpen)return'shortcut';
 if(!clockDiskAligned(v))return v.gears.clutch?'clutch':'crank';
 if(!v.gears.clutch)return'clutch';
 if(v.machine.phase!==0)return'beat';
 return'trial';
}
export function clockGuideTarget(v:ClockState,player:ClockPoint):{point:ClockPoint;label:string;radius?:number}|null{
 if(!v.briefed||v.demo!=='done'||v.trial.status==='passed')return null;
 if(v.gears.crankRemaining>0)return{point:clockControlPoint(v,player),label:'Amati roda dan cakram sampai engkol berhenti'};
 if(v.machine.mode!=='hold')return{point:clockControlPoint(v,player),label:v.machine.blocked==='none'?(v.machine.mode==='single'?'Tunggu satu ketukan di ceruk kendali':'Ceruk kendali · tahan mesin dari sisi aman'):'Tahan mesin dari kendali yang dapat dicapai, lalu lapangkan penghalang'};
 if(clockRegion(player)==='workshop'&&ids.every(id=>v.gears.found[id])&&!clockGearTrain(v).connected)return{point:P.gears,label:'Periksa jarak poros, pilih roda dan uji susunan'};
 const next=clockNextAction(v,player);
 const target=clockActionPoint(v,next,player),regions=clockReachableControls(v,player).map(clockRegion);if(!regions.includes(clockRegion(target)))return{point:clockControlPoint(v,player),label:'Konsol sisi ini · buka kisi menuju '+(clockRegion(target)==='gallery'?'galeri':'bengkel')};
 if(!v.workshopVisited&&next!=='beat'&&next!=='instructions'&&clockGrateOpen(v,0)>=1-EPS)return{point:{x:player.x<127.3&&dist(player,{x:127.2,z:164})>.55?127.2:129.4,z:164},label:'Masuk bengkel melalui tengah kisi I yang terbuka',radius:.35};
 if(!v.galleryVisited&&next==='shortcut'&&clockGrateOpen(v,1)>=1-EPS)return{point:{x:136,z:player.z<167.3&&dist(player,{x:136,z:167.2})>.55?167.2:170},label:'Lewati tengah kisi II, lalu buka gerendel pintas',radius:.35};
 return null;
}
export function clockObjective(v:ClockState,player?:ClockPoint):{title:string;detail:string}{
 if(v.reportRead)return{title:'Detik yang Tertinggal selesai · 07.45',detail:'Transmisi berbalik 1:1, cakram sejajar, tiga ketukan diuji dan Penjaga tiba di pos. Lembar pencatat serta salinan serah terima menutup laporan.'};
 if(v.demo==='watch')return{title:'Amati ketukan yang ditahan dan dilanjutkan',detail:'Tetap di ceruk di balik pagar. Pendulum, dua kisi dan satu langkah Penjaga memakai fase yang sama, termasuk ketika berhenti di tengah.'};
 if(v.machine.blocked!=='none')return{title:'Lapangkan lintasan mesin jam',detail:clockInspection(v)+' Tahan mesin bila ingin memeriksa; jalankan melanjutkan fase sebenarnya setelah lintasan lapang.'};
 if(v.trial.status==='running')return{title:v.machine.mode==='hold'?'Lanjutkan uji dari fase yang ditahan':'Amati uji tiga ketukan dari pos aman',detail:clockInspection(v)+' Penjaga harus benar-benar tiba sebelum lembar muncul; tubuh yang menghalangi menahan seluruh fase.'};
 if(v.machine.mode!=='hold')return{title:v.machine.mode==='single'?'Tunggu satu ketukan sampai batas':'Tahan jam untuk menyiapkan transmisi',detail:clockInspection(v)+' Satu Ketukan berhenti otomatis; Tahan dapat membekukan fase sebenarnya bila diperlukan.'};
 switch(clockNextAction(v,player)){
  case'briefing':return{title:'Temukan Rumah Jam Gerbang',detail:'Dari halaman laporan 07.30, ikuti bukaan selatan menuju pos jam dan terima tugas pergantian.'};
  case'demo':return{title:'Amati Penjaga Detik dari ceruk',detail:'Pagar pengamatan di barat memperlihatkan tubuh utuh. Contoh menjalankan jam, menahan langkah di tengah lalu melanjutkan ke batas ketukan.'};
  case'instructions':return{title:'Baca aturan ketukan dan transmisi',detail:'Instruksi pos menjelaskan Jalankan, Tahan dan Satu Ketukan. Kisi bergantian; tidak perlu mengejar selang sempit.'};
  case'beat':return{title:'Majukan satu ketukan untuk menukar bukaan',detail:'Gunakan kendali terdekat. Mesin berhenti otomatis di batas berikut; kisi I terbuka pada ketukan genap, kisi II pada ganjil. Lewati tengah bukaan setelah terbuka penuh.'};
  case'hold':return{title:'Tahan mesin sebelum mengubah roda',detail:'Tahan membekukan pendulum, kisi dan langkah pada fase sebenarnya. Lepas kopling dan tunggu engkol diam sebelum memasang roda.'};
  case'gears':return{title:v.gears.crankRemaining>0?'Amati roda dan cakram saat engkol bergerak':'Periksa diagram transmisi di bengkel',detail:clockGearInspection(v)};
  case'small':case'medium':case'large':return{title:'Temukan roda lalu pilih dari baki kerja',detail:'Tiga ukuran mempunyai 12, 18 dan 24 gigi. Roda yang ditemukan terkumpul di baki kerja. Pilih dari baki lalu dudukan; roda dapat dilepas dan ditukar tanpa menghabiskan komponen.'};
  case'slotA':case'slotB':case'slotC':case'removeA':case'removeB':case'removeC':return{title:'Susun roda agar gigi bersinggungan',detail:'Jarak poros harus sama dengan jumlah jari-jari kedua roda. Setiap kontak membalik arah; keluaran perlu berbalik 1:1. Gunakan diagram dan engkol untuk melihat hasil.'};
  case'crank':return{title:'Sejajarkan tanda cakram dengan engkol uji',detail:'Masukan maju ke garis 90° berikut tiap engkol. Perhatikan keluaran berbalik 1:1; segitiga sasaran berada pada 180°. Tahan jam dan lepas kopling.'};
  case'clutch':return{title:v.gears.clutch?'Lepas kopling sebelum memperbaiki susunan':'Pasang kopling setelah cakram sejajar',detail:'Semua kontak, arah berbalik 1:1 serta tanda cakram diperiksa secara mekanis sebelum kopling dapat masuk.'};
  case'shortcut':return{title:'Masuk galeri dan buka pintas dari dalam',detail:'Kisi II terbuka pada batas ketukan ganjil. Lewati tengah bukaan dari bengkel, lalu buka gerendel barat galeri untuk kembali ke pos aman.'};
  case'trial':return{title:'Uji tiga ketukan dari pos aman',detail:'Tahan di batas ketukan, pastikan kopling terpasang dan pintas terbuka. Kisi dibuka sebelum Penjaga berjalan tiga ruas menuju pos pergantian.'};
  case'reset':return{title:'Siapkan ulang uji yang belum siap',detail:'Tahan mesin dan gunakan Siapkan Ulang. Roda serta petunjuk tetap dimiliki; perbaiki kontak, arah, cakram atau pintas sesuai alasan penolakan.'};
  case'token':return{title:'Ambil lembar di baki pergantian',detail:'Penjaga sudah tiba setelah tiga ketukan. Lembar fisik pada baki menutup ketukan yang sebelumnya tertinggal.'};
  case'record':return{title:'Catat lembar dan salinan serah terima',detail:'Gunakan buku pos pergantian sebelum membuka gerbang halaman akhir.'};
  case'exit':return{title:'Buka gerbang halaman jam',detail:'Pencatatan selesai; gerbang selatan galeri mengarah ke laporan 07.45.'};
  default:return{title:'Baca laporan 07.45',detail:'Buku akhir di halaman selatan menjelaskan ketukan yang hilang. Keadaan jam, roda dan hasil uji tetap tersimpan.'};
 }
}
export function clockReport(v:ClockState):string{return v.reportRead?'RUMAH JAM GERBANG · LAPORAN 07.45\nKetukan yang tertinggal berasal dari transmisi yang putus dan cakram yang belum sejajar. Tiga roda bersinggungan, keluaran berbalik 1:1 dan tanda cakram kembali ke segitiga. Pendulum, kisi dan langkah berjalan dalam tiga ketukan yang sama. Penjaga tiba di pos pergantian; lembar pencatat serta salinan serah terima menutup jam gerbang.':'Rumah Jam menunggu transmisi tersambung, cakram sejajar, tiga ketukan sah dan lembar pencatat setelah Penjaga tiba.';}
const num=(n:unknown,a:number,b:number)=>typeof n==='number'&&Number.isFinite(n)&&n>=a&&n<=b;
export function validClock(v:ClockState):boolean{
 if(!v||typeof v!=='object'||!v.machine||!v.gears||!v.gears.found||!Array.isArray(v.gears.slots)||!v.trial||!v.trial.start)return false;
 if(![v.started,v.briefed,v.copyOwned,v.copyFromTurn,v.instructionsRead,v.gearDiagramRead,v.workshopVisited,v.galleryVisited,v.shortcutOpen,v.tokenTaken,v.recorded,v.exitOpen,v.reportRead,v.gears.clutch,...ids.map(id=>v.gears.found[id])].every(b=>typeof b==='boolean'))return false;
 if(!['new','watch','done'].includes(v.demo)||!['run','hold','resume'].includes(v.demoStage)||!num(v.demoClock,0,1.5)||!num(v.grace,0,4))return false;
 if(v.demo!=='watch'&&(v.demoStage!=='run'||v.demoClock!==0)||v.demo==='watch'&&v.demoStage==='hold'&&(v.machine.mode!=='hold'||v.machine.phase!==.64)||v.demo==='watch'&&v.demoStage!=='hold'&&(v.machine.mode!=='run'||v.demoClock!==0))return false;
 const m=v.machine,g=v.gears,t=v.trial;
 if(!Number.isInteger(m.beat)||!num(m.beat,0,100000000)||!num(m.phase,0,1)||m.phase===1||!['hold','run','single'].includes(m.mode)||!['none','player','ghost','grateA','grateB'].includes(m.blocked)||m.mode==='hold'&&m.blocked!=='none')return false;
 if(g.slots.length!==3||g.slots.some(id=>id!==null&&!ids.includes(id))||new Set(g.slots.filter(Boolean)).size!==g.slots.filter(Boolean).length||g.slots.some(id=>id!==null&&!g.found[id])||g.selected!==null&&(!ids.includes(g.selected)||!g.found[g.selected]||g.slots.includes(g.selected))||!num(g.driveAngle,0,1e9)||!num(g.crankRemaining,0,Math.PI/2))return false;
 if(g.crankRemaining>0&&(m.mode!=='hold'||g.clutch||t.status==='running'||t.status==='passed'))return false;
 const train=clockGearTrain(v);if(g.clutch&&(!train.connected||Math.abs(train.ratio+1)>EPS))return false;
 if(!['idle','running','passed','failed'].includes(t.status)||!Number.isInteger(t.beats)||!num(t.beats,0,3)||!Number.isInteger(t.startBeat)||!num(t.startBeat,0,100000000)||!num(t.start.x,128,143)||!num(t.start.z,153,183))return false;
 if((t.status==='idle'||t.status==='failed')&&t.beats!==0||t.status==='running'&&(t.beats>=3||!g.clutch||!v.shortcutOpen||m.beat!==t.startBeat+t.beats)||t.status==='passed'&&(t.beats!==3||m.mode!=='hold'||m.phase!==0||!g.clutch||!v.shortcutOpen||m.beat!==t.startBeat+3))return false;
 if(v.briefed!==v.copyOwned||v.briefed&&!v.started||v.copyFromTurn&&!v.copyOwned||v.shortcutOpen&&!v.galleryVisited||v.tokenTaken&&t.status!=='passed'||v.recorded&&(!v.tokenTaken||t.status!=='passed')||v.exitOpen&&!v.recorded||v.reportRead&&!v.exitOpen)return false;
 if(!v.briefed&&(v.demo!=='new'||v.instructionsRead||v.gearDiagramRead||v.workshopVisited||v.galleryVisited||v.shortcutOpen||ids.some(id=>g.found[id])))return false;
 if(v.demo==='new'&&(m.beat!==0||m.phase!==0||m.mode!=='hold'||v.grace!==0||g.clutch||g.driveAngle!==0||g.crankRemaining!==0||g.slots.some(Boolean)||t.status!=='idle'))return false;
 if(v.demo==='watch'&&(g.clutch||g.crankRemaining!==0||t.status!=='idle'))return false;
 return true;
}
