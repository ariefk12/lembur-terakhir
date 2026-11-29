import type {HotelEffect,HotelState} from './hotel-case';
import {TRAIL_POINTS as P,TRAIL_GHOST_START,TRAIL_DEPARTURE_PATH,TRAIL_GRID,TRAIL_MAX_PRINTS,TRAIL_LINK_DISTANCE,TRAIL_GHOST_SPEED,TRAIL_AREAS,trailInside,trailIsDry,trailIsStampFloor,type TrailPoint} from './hotel-trail-layout';
export type TrailShoeId='A'|'B'|'C';
export type TrailShoeLocation='rack'|'carried'|'bench'|'worn';
export type TrailAction='briefing'|'demo'|'instructions'|'inspect'|'soles'|'repair'|'shoeA'|'shoeB'|'shoeC'|'takeA'|'takeB'|'takeC'|'bench'|'wet'|'mop'|'wipe'|'shortcut'|'exit'|'report'|'mark';
export type TrailCommand={kind:'trail';action:Exclude<TrailAction,'mark'|'wipe'>}|{kind:'trail';action:'wipe';targetId?:number;targetOrder?:number}|{kind:'trail';action:'mark';shoe:TrailShoeId;field:'sole'|'heel';value:boolean};
export interface TrailPrint extends TrailPoint {id:number;yaw:number;order:number}
export type TrailGhostMode='idle'|'look'|'walk'|'blocked'|'wear'|'depart'|'rest';
export interface TrailGhost extends TrailPoint {yaw:number;mode:TrailGhostMode;targetId:number|null;cursor:number;look:number;blocked:'none'|'player'|'wall';wearClock:number;departSegment:number}
export interface TrailState {
 started:boolean;briefed:boolean;copyOwned:boolean;copyFromMagnet:boolean;instructionsRead:boolean;soleRead:boolean;repairRead:boolean;
 demo:'new'|'watch'|'done';demoStage:'out'|'gap'|'return';demoClock:number;wet:boolean;mopOwned:boolean;
 prints:TrailPrint[];order:number;lastPlayer:TrailPoint|null;ghost:TrailGhost;grace:number;
 shoes:Record<TrailShoeId,TrailShoeLocation>;inspected:Record<TrailShoeId,boolean>;marks:Record<TrailShoeId,{sole:boolean;heel:boolean}>;
 insideVisited:boolean;shortcutOpen:boolean;exitOpen:boolean;accepted:boolean;rejected:TrailShoeId|null;recorded:boolean;reportRead:boolean;
}
export type TrailMoveSweep=(before:TrailPoint,next:TrailPoint,player:TrailPoint)=>true|false|'player'|'wall';
export type TrailLinkCheck=(a:TrailPoint,b:TrailPoint)=>boolean;
export const TRAIL_SHOES=[{id:'A',title:'Pasangan A',sole:'V',heel:'polos'},{id:'B',title:'Pasangan B',sole:'garis',heel:'tambal diagonal'},{id:'C',title:'Pasangan C',sole:'V',heel:'tambal diagonal'}] as const;
export const TRAIL_INSTRUCTIONS='RUMAH CUCI SEPATU · 08.00–08.15\nPemungut Jejak mengikuti CAP BASAH TERSAMBUNG di lantai, bukan pemain atau rekaman suara. Kepala menunduk sebelum kaki bergerak. Pada persimpangan ia memilih sambungan PALING BARU; tanda arah pada lantai memperlihatkan pilihannya. Ia berhenti pada celah kering, ujung cap atau tubuh yang menghalangi.\nBasahi telapak pada bak, lalu berjalan untuk meninggalkan cap. Berdiri diam tidak menambah cap. Kisi pengering membuat telapak kering sampai dibasahi lagi. Jejak tidak menghilang karena waktu. Ambil pel di pagar; hapus cap terdekat dari jarak aman untuk memperbaiki sambungan.\nPeriksa lembar cetakan sol dan catatan tambalan; bandingkan tiga pasangan secara fisik. Letakkan pilihan di bangku. Buka pintas dan pintu pulang sebelum menuntun sosok ke bangku; keluar lewat kisi pengering. Pasangan salah dapat diambil lagi. Pasangan benar dikenakan hanya setelah sosok tiba, lalu ia berjalan ke serambi.';
const ids:TrailShoeId[]=['A','B','C'];
const distance=(a:TrailPoint,b:TrailPoint)=>Math.hypot(a.x-b.x,a.z-b.z);
const close=(a:TrailPoint,b:TrailPoint)=>distance(a,b)<.025;
const reject=(message:string):HotelEffect=>({ok:false,message});
const effect=(message:string,id?:string,title?:string):HotelEffect=>({ok:true,message,evidence:id?{id:'trail_'+id+'41',title:title!,note:message}:undefined});
export function newTrail():TrailState{return{started:false,briefed:false,copyOwned:false,copyFromMagnet:false,instructionsRead:false,soleRead:false,repairRead:false,demo:'new',demoStage:'out',demoClock:0,wet:false,mopOwned:false,prints:[],order:0,lastPlayer:null,ghost:{...TRAIL_GHOST_START,yaw:-Math.PI/2,mode:'idle',targetId:null,cursor:0,look:0,blocked:'none',wearClock:0,departSegment:0},grace:0,shoes:{A:'rack',B:'rack',C:'rack'},inspected:{A:false,B:false,C:false},marks:{A:{sole:false,heel:false},B:{sole:false,heel:false},C:{sole:false,heel:false}},insideVisited:false,shortcutOpen:false,exitOpen:false,accepted:false,rejected:null,recorded:false,reportRead:false};}
export function trailGhostPoint(v:TrailState){return{...v.ghost};}
export function trailCarried(v:TrailState):TrailShoeId|null{return ids.find(id=>v.shoes[id]==='carried')??null;}
export function trailBench(v:TrailState):TrailShoeId|null{return ids.find(id=>v.shoes[id]==='bench')??null;}
export function trailNearestPrint(v:TrailState,player:TrailPoint):TrailPrint|null{return v.prints.filter(p=>distance(p,player)<=2.1).sort((a,b)=>distance(a,player)-distance(b,player))[0]??null;}
export const TRAIL_WIPE_RADIUS=.72;
export interface TrailWipePreview {targetId:number;targetOrder:number;point:TrailPoint;radius:number;ids:number[]}
export function trailWipePreview(v:TrailState,player:TrailPoint,expected?:{targetId:number;targetOrder:number}):TrailWipePreview|null{
 const target=expected?v.prints.find(p=>p.id===expected.targetId&&p.order===expected.targetOrder&&distance(p,player)<=2.1):trailNearestPrint(v,player);
 return target?{targetId:target.id,targetOrder:target.order,point:{x:target.x,z:target.z},radius:TRAIL_WIPE_RADIUS,ids:v.prints.filter(p=>distance(p,target)<=TRAIL_WIPE_RADIUS).map(p=>p.id)}:null;
}
export function trailStatus(v:TrailState,canLink?:TrailLinkCheck):string{
 const g=v.ghost;
 if(g.mode==='rest')return'Beristirahat di serambi; laporan 08.15 siap dibaca.';
 if(g.mode==='wear')return'Sedang mengenakan sepatu; tunggu dari sisi aman.';
 if(g.blocked==='player')return'Terhalang tubuhmu; beri ruang pada lintasan petugas.';
 if(g.blocked==='wall')return'Tertahan penghalang; periksa pintu dan sambungan dari sisi aman.';
 if(v.accepted)return'Sedang berjalan pulang; lapangkan jalur ke serambi.';
 if(g.mode==='look')return'Menunduk memilih cap lanjutan paling baru.';
 if(g.mode==='walk')return'Sedang mengikuti sambungan cap basah.';
 if(v.demo==='watch'&&v.demoStage==='gap')return'Contoh berhenti di celah; potongan cap di seberang belum tersambung.';
 if(v.demo!=='done')return'Amati contoh dari pagar untuk mempelajari sambungan cap.';
 if(trailNextPrint(v,canLink))return canLink?'Sambungan baru tersedia; petugas bersiap melangkah.':'Ada cap baru dalam jangkauan; periksa sambungan serta ruang lintasannya.';
 const fresh=v.prints.filter(p=>p.order>g.cursor),near=fresh.filter(p=>distance(p,g)<=TRAIL_LINK_DISTANCE);
 const dry=near.some(p=>!dryLink(g,p)),wall=!!canLink&&near.some(p=>dryLink(g,p)&&!canLink(g,p));
 if(dry&&wall)return'Cap baru di dekat kaki terpisah oleh bagian kering dan penghalang.';
 if(dry)return'Sambungan cap baru terputus oleh bagian kering.';
 if(wall)return'Sambungan cap baru tertahan penghalang.';
 if(fresh.length)return'Cap lanjutan baru belum berada dalam jangkauan petugas.';
 if(v.prints.length)return'Cap yang tersisa sudah diikuti; buat sambungan baru untuk melanjutkan.';
 return'Belum ada cap basah untuk diikuti.';
}
export function trailActionPoint(v:TrailState,action:TrailAction,player?:TrailPoint):TrailPoint {
 if(action==='mark')return player??P.inspect;
 if(action==='wipe')return player?(trailNearestPrint(v,player)??player):P.mop;
 if(action.startsWith('shoe')||action.startsWith('take')){const id=action.slice(-1) as TrailShoeId;return v.shoes[id]==='bench'?P.bench:v.shoes[id]==='worn'?TRAIL_DEPARTURE_PATH[TRAIL_DEPARTURE_PATH.length-1]:P[('shoe'+id)as'shoeA'];}
 return P[action as Exclude<TrailAction,'mark'|'wipe'|'shoeA'|'shoeB'|'shoeC'|'takeA'|'takeB'|'takeC'>];
}
export function trailSoleClue(v:TrailState):string{return v.soleRead?'LEMBAR CETAKAN SOL · PETUGAS PENITIPAN\nDua cap sol membentuk alur V. Garis lurus pada kandidat lain tidak cocok. Cocokkan juga tambalan tumit; pola sol saja belum cukup.':'Lembar cetakan sol belum diperiksa pada pos penitipan.';}
export function trailRepairClue(v:TrailState):string{return v.repairRead?'CATATAN PERBAIKAN\nTumit kanan mendapat tambalan DIAGONAL. Sepatu polos tidak cocok, tetapi tambalan saja belum membuktikan pola telapaknya.':'Catatan perbaikan tumit belum diperiksa.';}
export function trailShoeInspection(v:TrailState,id?:TrailShoeId):string{return'PASANGAN SEPATU · bandingkan dua ciri\n'+(id?TRAIL_SHOES.filter(s=>s.id===id):TRAIL_SHOES).map(s=>s.title+' · '+v.shoes[s.id]+'\n'+(v.inspected[s.id]?'Sol '+s.sole+' / tumit '+s.heel:'Belum diperiksa secara fisik')+'\nCatatanmu: sol '+(v.marks[s.id].sole?'ditandai cocok':'belum ditandai')+', tumit '+(v.marks[s.id].heel?'ditandai cocok':'belum ditandai')).join('\n\n')+'\nCatatan manual bukan jawaban otomatis. Kandidat salah dapat diambil kembali.';}
export function trailInspection(v:TrailState,canLink?:TrailLinkCheck):string{return'TELAPAK '+(v.wet?'BASAH':'KERING')+' · '+v.prints.length+' cap tetap di lantai\nPEMUNGUT JEJAK · '+trailStatus(v,canLink)+'\nPel '+(v.mopOwned?'dibawa; hapus cap terdekat dari jarak aman':'tersedia di pagar')+' · pintas '+(v.shortcutOpen?'terbuka':'tertutup')+' · pintu pulang '+(v.exitOpen?'terbuka':'tertutup')+'\nBangku '+(trailBench(v)??'kosong')+' · dibawa '+(trailCarried(v)??'tidak ada')+'\nJejak tidak pudar karena waktu. Di persimpangan pilih cap tersambung paling baru; kisi kering memutus jejak.';}

function stamp(v:TrailState,p:TrailPoint,yaw:number){
 if(!trailIsStampFloor(p))return;
 const x=Math.round(p.x/TRAIL_GRID)*TRAIL_GRID,z=Math.round(p.z/TRAIL_GRID)*TRAIL_GRID;if(!trailIsStampFloor({x,z}))return;
 const id=Math.round(x/TRAIL_GRID)*1000+Math.round(z/TRAIL_GRID),existing=v.prints.find(q=>q.id===id);
 // Standing in the same cell does not refresh its order every frame.
 if(existing&&v.lastPlayer&&Math.round(v.lastPlayer.x/TRAIL_GRID)===Math.round(p.x/TRAIL_GRID)&&Math.round(v.lastPlayer.z/TRAIL_GRID)===Math.round(p.z/TRAIL_GRID))return;
 if(!existing&&v.prints.length>=TRAIL_MAX_PRINTS)return;
 const next={id,x,z,yaw,order:++v.order};if(existing)Object.assign(existing,next);else v.prints.push(next);
}
function dryLink(a:TrailPoint,b:TrailPoint){const n=Math.max(1,Math.ceil(distance(a,b)/.12));for(let i=0;i<=n;i++){const t=i/n;if(!trailIsStampFloor({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}))return false;}return true;}
export function trailNextPrint(v:TrailState,canLink?:TrailLinkCheck):TrailPrint|null{
 return v.prints.filter(p=>p.order>v.ghost.cursor&&distance(p,v.ghost)<=TRAIL_LINK_DISTANCE&&dryLink(v.ghost,p)&&(!canLink||canLink(v.ghost,p))).sort((a,b)=>b.order-a.order||a.id-b.id)[0]??null;
}
function observeMovement(v:TrailState,player:TrailPoint){
 const prior=v.lastPlayer;
 if(trailIsDry(player))v.wet=false;
 if(prior&&distance(prior,player)>.035&&distance(prior,player)<2.1){const n=Math.max(1,Math.ceil(distance(prior,player)/.16)),yaw=Math.atan2(prior.x-player.x,prior.z-player.z);for(let i=1;i<=n;i++){const p={x:prior.x+(player.x-prior.x)*i/n,z:prior.z+(player.z-prior.z)*i/n};if(trailIsDry(p))v.wet=false;if(v.wet)stamp(v,p,yaw);v.lastPlayer=p;}}
 v.lastPlayer={x:player.x,z:player.z};
}
export function trailAction(state:HotelState,command:TrailCommand|TrailAction,player?:TrailPoint):HotelEffect {
 const action=typeof command==='string'?command:command.action,v=state.trail;
 if(!state.active)return reject('Lanjutkan perjalanan Rumah Cuci Sepatu dahulu.');
 if(action!=='mark'&&player&&distance(player,trailActionPoint(v,action,player))>2.1)return reject('Dekati alat, dokumen atau pasangan sepatu yang ingin digunakan.');
 if(action==='briefing'){
  if(v.briefed)return effect('Ikuti contoh aman, cocokkan sepatu dan tuntun Pemungut Jejak ke bangku melalui cap yang tersambung.');
  if(!v.started&&!state.magnet.recorded)return reject('Catat pemeriksaan dinamo sebelum membawa lembar ke Rumah Cuci Sepatu.');
  v.started=v.briefed=v.copyOwned=true;v.copyFromMagnet=state.magnet.recorded;
  return effect(v.copyFromMagnet?'Lembar pemeriksaan asli 08.00 diterima. Petugas tanpa sepatu menunggu di balik pagar.':'Pos menyediakan salinan awal 08.00. Amati petugas dari pagar sebelum membuat jejak.','brief','Rumah Cuci Sepatu · Salinan Pemeriksaan');
 }
 if(!v.briefed)return reject('Baca tugas pos penitipan dahulu.');
 if(action==='instructions'){v.instructionsRead=true;return effect(TRAIL_INSTRUCTIONS,'instructions','Instruksi Jejak yang Menunggu');}
 if(action==='inspect')return effect(trailInspection(v));
 if(action==='soles'){v.soleRead=true;return effect(trailSoleClue(v),'soles','Cetakan Sol Petugas');}
 if(action==='repair'){v.repairRead=true;return effect(trailRepairClue(v),'repair','Catatan Tambalan Tumit');}
 if(action==='mark'){
  if(typeof command==='string'||command.action!=='mark'||!ids.includes(command.shoe)||!['sole','heel'].includes(command.field)||typeof command.value!=='boolean')return reject('Pilih catatan sepatu yang sah.');
  if(!v.inspected[command.shoe])return reject('Periksa pasangan itu secara fisik sebelum menandai cirinya.');
  v.marks[command.shoe][command.field]=command.value;return effect('Catatan manual pasangan '+command.shoe+' disimpan; pilihan ini tidak mengesahkan jawaban.');
 }
 if(action.startsWith('shoe')){const id=action.slice(-1) as TrailShoeId;v.inspected[id]=true;return effect(trailShoeInspection(v,id),'shoe'+id,'Pemeriksaan Pasangan '+id);}
 if(action==='demo'){
  if(v.demo==='watch')return effect('Amati cap contoh tersambung, celah kering dan perjalanan kembali dari pagar aman.');
  if(v.accepted||!close(v.ghost,TRAIL_GHOST_START))return reject('Contoh dapat diulang saat petugas masih di tanda awal. Sekarang periksa sambungan yang sedang ia ikuti; temuan tidak diulang.');
  v.ghost.cursor=v.order;for(let x=144;x<=150.001;x+=.5)stamp(v,{x,z:254},-Math.PI/2);for(let x=153;x<=154;x+=.5)stamp(v,{x,z:254},-Math.PI/2);
  v.demo='watch';v.demoStage='out';v.demoClock=0;v.ghost.mode='look';v.ghost.look=.6;v.ghost.targetId=null;v.lastPlayer=null;
  return effect('Tapak contoh di lantai menunjukkan sambungan menuju kanan. Kepala menunduk sebelum melangkah. Potongan di seberang celah tidak dapat dicapai; sesudah berhenti ia menelusuri tapak contoh kembali secara fisik.');
 }
 if(v.demo!=='done')return reject('Amati contoh aman hingga sosok berhenti di celah lalu berjalan kembali dahulu.');
 if(action==='mop'){v.mopOwned=true;return effect('Pel dibawa. Dekati cap dari sisi aman lalu pilih Hapus Jejak; hanya cap dalam jangkauan yang dapat dihapus.','mop','Pel Penghapus Jejak');}
 if(action==='wipe'){
  if(!v.mopOwned)return reject('Ambil pel di pagar pengamatan dahulu.');
  if(typeof command!=='string'&&command.action==='wipe'&&(command.targetId!==undefined||command.targetOrder!==undefined)&&(!Number.isSafeInteger(command.targetId)||!Number.isSafeInteger(command.targetOrder)))return reject('Sasaran pratinjau pel tidak lengkap. Pilih kembali cap yang terlihat.');
  const expected=typeof command!=='string'&&command.action==='wipe'&&command.targetId!==undefined?{targetId:command.targetId,targetOrder:command.targetOrder??-1}:undefined;
  const preview=player&&trailWipePreview(v,player,expected);if(!preview)return reject(expected?'Cap pratinjau sudah berubah atau di luar jangkauan. Pilih cap yang terlihat kembali.':'Tidak ada cap dalam jangkauan pel. Dekati sambungan dari sisi aman.');
  v.prints=v.prints.filter(q=>!preview.ids.includes(q.id));if(v.ghost.targetId!==null&&!v.prints.some(q=>q.id===v.ghost.targetId)){v.ghost.targetId=null;v.ghost.mode='idle';v.ghost.look=0;}
  return effect('Cap terdekat dihapus secara setempat. Sosok berhenti bila sambungan berikutnya terputus; cap lain serta posisi tubuh tetap.');
 }
 if(action==='wet'){if(v.accepted)return reject('Petugas sudah menerima sepatu; perjalanan pulang tidak membutuhkan jejak baru.');v.wet=true;v.lastPlayer=player?{...player}:P.wet;return effect('Telapak basah. Berjalan di lantai bilas meninggalkan cap; kisi pengering membuat telapak kering lagi.');}
 if(action==='shortcut'){
  if(!v.insideVisited||player&&player.z<250)return reject('Buka gerendel dari sisi dalam lorong rak setelah mengitari ruang bilas.');v.shortcutOpen=true;return{...effect('Pintas lorong pengering terbuka menuju pos dan halaman 08.00.','shortcut','Pintas Rumah Cuci Sepatu'),cue:'door',cuePosition:{...P.shortcut,y:1.2}};
 }
 if(action==='exit'){if(!v.shortcutOpen)return reject('Buka pintas dari dalam sebelum menyiapkan pintu pulang.');v.exitOpen=true;return{...effect('Pintu menuju serambi terbuka. Lapangkan jalur bangku dan pintu sebelum menuntun petugas.'),cue:'door',cuePosition:{...P.exit,y:1.2}};}
 if(action.startsWith('take')){
  const id=action.slice(-1) as TrailShoeId,loc=v.shoes[id];if(loc==='worn'||v.ghost.mode==='wear')return reject('Sepatu sedang dikenakan petugas dan tidak dapat dipindahkan.');
  if(loc==='carried'){v.shoes[id]='rack';return effect('Pasangan '+id+' dikembalikan ke rak asal; hanya ada satu pasangan fisik.');}
  if(trailCarried(v))return reject('Kembalikan atau letakkan pasangan yang dibawa sebelum mengambil kandidat lain.');
  v.shoes[id]='carried';v.rejected=null;return effect('Pasangan '+id+' dibawa dari '+(loc==='bench'?'bangku':'rak')+'. Periksa kedua cirinya sebelum meletakkan pada bangku.');
 }
 if(action==='bench'){
  const carried=trailCarried(v),at=trailBench(v);if(v.accepted)return reject('Pasangan yang benar sudah dikenakan petugas.');
  if(carried){if(at)return reject('Ambil pasangan di bangku sebelum meletakkan kandidat lain.');v.shoes[carried]='bench';v.rejected=null;return effect('Pasangan '+carried+' diletakkan pada bangku. Pengesahan menunggu sosok benar-benar tiba, bukan saat tombol ditekan.');}
  if(at){v.shoes[at]='carried';v.rejected=null;return effect('Pasangan '+at+' diambil kembali. Jejak dan temuan tetap ada; percobaan dapat diperbaiki.');}
  return reject('Bawa salah satu pasangan dari rak untuk diletakkan di bangku.');
 }
 if(action==='report'){
  if(!v.accepted||v.ghost.mode!=='rest')return reject('Laporan menunggu petugas mengenakan sepatu dan benar-benar mencapai tempat istirahat serambi.');
  v.recorded=v.reportRead=true;return effect(trailReport(v),'report','Jejak yang Menunggu · 08.15');
 }
 return reject('Periksa cap, sepatu atau jalur menuju bangku.');
}
function move(v:TrailState,target:TrailPoint,dt:number,player:TrailPoint,canMove?:TrailMoveSweep,speed=TRAIL_GHOST_SPEED):boolean {
 const g=v.ghost,d=distance(g,target);if(d<.000001)return true;g.yaw=Math.atan2(g.x-target.x,g.z-target.z);const n=Math.min(d,speed*dt),next={x:g.x+(target.x-g.x)*n/d,z:g.z+(target.z-g.z)*n/d};const safe=canMove?.(g,next,player)??true;
 if(safe!==true){g.blocked=safe==='wall'?'wall':'player';g.mode='blocked';return false;}g.x=next.x;g.z=next.z;g.blocked='none';return n>=d-1e-8;
}
function follow(v:TrailState,dt:number,player:TrailPoint,canMove?:TrailMoveSweep,canLink?:TrailLinkCheck):boolean {
 const g=v.ghost;let target=g.targetId===null?null:v.prints.find(p=>p.id===g.targetId&&p.order>g.cursor)??null;
 if(!target){target=trailNextPrint(v,canLink);if(target){g.targetId=target.id;g.look=.55;g.mode='look';}else{g.targetId=null;g.mode='idle';g.blocked='none';return false;}}
 if(g.look>0){g.look=Math.max(0,g.look-dt);g.mode='look';return true;}
 g.mode='walk';if(move(v,target,dt,player,canMove)){g.cursor=target.order;g.targetId=null;g.mode='idle';}return true;
}
function arriveBench(v:TrailState):HotelEffect|null {
 if(distance(v.ghost,P.bench)>.95||v.accepted)return null;
 const at=trailBench(v);if(at&&at!=='C'&&v.rejected!==at){v.rejected=at;v.ghost.mode='idle';return effect('Petugas menunduk, lalu menggeleng pada pasangan '+at+'. Pasangan ini belum cocok; ambil kembali dari bangku dan bandingkan kedua bukti.','rejected','Pasangan Ditolak');}
 if(at==='C'&&v.shortcutOpen&&v.exitOpen){v.ghost.mode='wear';v.ghost.wearClock=0;v.ghost.targetId=null;return effect('Petugas tiba di bangku dan mengenali pola V serta tambalan diagonal. Ia mulai mengenakan pasangan yang benar.');}
 return null;
}
export function tickTrail(state:HotelState,rawDt:number,player:TrailPoint,canMove?:TrailMoveSweep,canLink?:TrailLinkCheck):HotelEffect|null {
 if(!state.active||!Number.isFinite(rawDt)||rawDt<=0)return null;const v=state.trail;if(!v.briefed||v.reportRead)return null;
 if(player.x>160.8&&player.x<166&&player.z>250&&player.z<274)v.insideVisited=true;
 if(v.demo!=='watch'&&!v.accepted)observeMovement(v,player);else v.lastPlayer={...player};
 let left=Math.min(rawDt,.25),result:HotelEffect|null=null;
 while(left>1e-8){const dt=Math.min(.025,left);left-=dt;v.grace=Math.max(0,v.grace-dt);const g=v.ghost;
  if(v.demo==='watch'){
   if(v.demoStage==='gap'){
    v.demoClock+=dt;g.mode='idle';
    if(v.demoClock>=1.4){v.demoStage='return';v.demoClock=0;g.cursor=v.order;g.targetId=null;for(let x=150;x>=143.999;x-=.5)stamp(v,{x,z:254},Math.PI/2);}
   }else if(!follow(v,dt,player,canMove,canLink)){
    if(v.demoStage==='out'&&close(g,{x:150,z:254})){v.demoStage='gap';v.demoClock=0;}
    else if(v.demoStage==='return'&&close(g,TRAIL_GHOST_START)){v.demo='done';v.demoStage='out';v.demoClock=0;g.mode='idle';g.cursor=v.order;g.targetId=null;v.grace=3;result=effect('Contoh selesai: cap tersambung dapat diikuti, potongan di seberang celah tetap terpisah. Sosok kembali dengan berjalan. Basahi telapak untuk membuat jalurmu sendiri; jejak tidak pudar karena waktu.','rule','Aturan Pemungut Jejak');}
   }
   continue;
  }
  if(v.demo!=='done'||g.mode==='rest')continue;
  if(g.mode==='wear'){
   g.wearClock=Math.min(2,g.wearClock+dt);if(g.wearClock===2){v.shoes.C='worn';v.accepted=true;g.mode='depart';g.departSegment=0;result=effect('Pasangan dikenakan; bangku kini kosong. Petugas berjalan sendiri melalui pintu menuju serambi.','accepted','Sepatu Petugas Dikembalikan');}continue;
  }
  if(v.accepted){
   g.mode='depart';const target=TRAIL_DEPARTURE_PATH[g.departSegment];if(!target){g.mode='rest';result=effect('Petugas duduk di serambi dengan sepatu yang telah kembali. Laporan 08.15 kini dapat dibaca.','rest','Petugas Tiba di Serambi');continue;}
   if(move(v,target,dt,player,canMove,.9)){g.departSegment++;if(g.departSegment>=TRAIL_DEPARTURE_PATH.length){g.mode='rest';g.blocked='none';result=effect('Petugas benar-benar melewati pintu dan tiba di serambi. Ia tetap terlihat bersama sepatu yang dikenakan.','rest','Petugas Tiba di Serambi');}}continue;
  }
  const benchResult=arriveBench(v);if(benchResult){result=benchResult;if((g as TrailGhost).mode==='wear')continue;}
  follow(v,dt,player,canMove,canLink);
 }
 const g=v.ghost;if(v.demo!=='watch'&&!v.accepted&&v.grace===0&&distance(player,g)<.78&&state.difficulty!=='explore'){
  state.caught++;v.grace=4;v.wet=false;v.lastPlayer=null;return{...effect('Pemungut Jejak menyentuhmu. Kamu kembali ke pos aman dengan telapak kering. Sepatu, cap, posisi petugas dan temuan tetap pada keadaan sebenarnya.'),caught:true,recovery:{...P.recovery},sanityPenalty:state.difficulty==='hard'?8:4};
 }
 return result;
}
export function trailNextAction(v:TrailState,_player?:TrailPoint):TrailAction {
 if(!v.briefed)return'briefing';if(v.demo!=='done')return'demo';if(v.reportRead||v.accepted)return'report';
 if(!v.soleRead)return'soles';if(!v.repairRead)return'repair';
 if(!v.shortcutOpen)return'shortcut';if(!v.exitOpen)return'exit';
 if(trailCarried(v)||v.rejected&&trailBench(v))return'bench';if(trailBench(v))return v.wet?'inspect':'wet';
 return ('shoe'+(ids.find(id=>!v.inspected[id])??'A'))as TrailAction;
}
export function trailWaitingPoint(player?:TrailPoint):TrailPoint{
 const west={...P.inspect},east={x:162.2,z:267.5};
 if(!player)return west;
 if(player.x>=158&&player.z>=263||player.x>160.8&&player.z>=250)return east;
 return distance(player,east)<distance(player,west)?east:west;
}
export function trailGuideTarget(v:TrailState,player?:TrailPoint):{point:TrailPoint;label:string;radius?:number}|null {
 if(v.ghost.mode==='rest')return{point:P.report,label:'Petugas sudah di serambi; baca laporan 08.15',radius:.6};
 if(v.demo==='watch'||v.ghost.mode==='wear'||v.accepted)return{point:trailWaitingPoint(player),label:'Amati dari sisi aman terdekat; lapangkan jalur petugas',radius:.6};
 if(v.briefed&&v.demo==='done'&&v.soleRead&&v.repairRead&&v.shortcutOpen&&v.exitOpen&&!trailBench(v)&&!trailCarried(v))return{point:{x:161.65,z:P.shoeB.z},label:'Lewati tengah lorong; bandingkan dua ciri lalu pilih pasanganmu',radius:1.2};
 if(trailBench(v)&&!v.rejected&&v.demo==='done')return{point:trailWaitingPoint(player),label:'Susun cap menuju bangku, lalu tunggu di sisi kering terdekat',radius:.6};return null;
}

export function trailObjective(v:TrailState,_player?:TrailPoint):{title:string;detail:string}{
 if(v.reportRead)return{title:'Jejak yang Menunggu selesai · 08.15',detail:'Pasangan sepatu kembali pada pemiliknya. Petugas tetap terlihat di serambi; cap, catatan dan posisi benda mengikuti simpanan.'};
 if(v.accepted)return{title:v.ghost.mode==='rest'?'Baca laporan 08.15':'Lapangkan jalan petugas ke serambi',detail:trailInspection(v)};
 const action=trailNextAction(v);const titles:Partial<Record<TrailAction,string>>={briefing:'Temukan Rumah Cuci Sepatu',demo:'Amati Pemungut Jejak dari pagar',soles:'Periksa cetakan sol penitipan',repair:'Baca catatan tambalan tumit',shoeA:'Bandingkan kedua ciri dan pilih pasangan',shoeB:'Bandingkan kedua ciri dan pilih pasangan',shoeC:'Bandingkan kedua ciri dan pilih pasangan',shortcut:'Buka pintas dari sisi dalam lorong rak',exit:'Siapkan pintu pulang menuju serambi',bench:v.rejected?'Ambil kembali pasangan yang ditolak':'Letakkan pasangan pilihan pada bangku',wet:'Basahi telapak untuk menyambung jejak',inspect:'Tuntun petugas melalui cap menuju bangku',report:'Baca laporan 08.15'};return{title:titles[action]??'Perbaiki susunan pasangan dan jejak',detail:trailBench(v)?'Sambungkan cap ke dekat kaki petugas lalu teruskan ke bangku. Gunakan kisi pengering untuk keluar; cap tidak hilang karena waktu.':trailInspection(v)};
}
export function trailReport(v:TrailState):string{return v.reportRead?'JEJAK YANG MENUNGGU · LAPORAN 08.15\nPetugas menitipkan sepatu untuk menambal tumit sebelum shift berakhir. Ia terus mengikuti jejak orang lain karena pasangan miliknya belum kembali. Cetakan sol V dan tambalan diagonal mengungkap pasangan yang benar. Setelah cap menuntunnya ke bangku, ia mengenakan sepatu dan berjalan sendiri menuju serambi. Petugas tetap terlihat di tempat istirahat; pintas dan jalan pulang terbuka.':'Laporan menunggu pengembalian pasangan yang benar serta kedatangan petugas di serambi.';}
const num=(n:unknown,a:number,b:number)=>typeof n==='number'&&Number.isFinite(n)&&n>=a&&n<=b;
const point=(p:unknown):p is TrailPoint=>!!p&&typeof p==='object'&&num((p as TrailPoint).x,138,166)&&num((p as TrailPoint).z,244,284);
export function validTrail(v:TrailState):boolean {
 if(!v||typeof v!=='object'||!v.ghost||!v.shoes||!v.inspected||!v.marks)return false;
 if(![v.started,v.briefed,v.copyOwned,v.copyFromMagnet,v.instructionsRead,v.soleRead,v.repairRead,v.wet,v.mopOwned,v.insideVisited,v.shortcutOpen,v.exitOpen,v.accepted,v.recorded,v.reportRead].every(x=>typeof x==='boolean'))return false;
 if(!['new','watch','done'].includes(v.demo)||!['out','gap','return'].includes(v.demoStage)||!num(v.demoClock,0,100)||!num(v.grace,0,4)||!num(v.order,0,Number.MAX_SAFE_INTEGER)||!Number.isInteger(v.order))return false;
 if(v.lastPlayer!==null&&(!v.lastPlayer||!num(v.lastPlayer.x,-10000,10000)||!num(v.lastPlayer.z,-10000,10000)))return false;
 if(!Array.isArray(v.prints)||v.prints.length>TRAIL_MAX_PRINTS)return false;const found=new Set<number>(),orders=new Set<number>();for(const p of v.prints){if(!point(p)||!trailIsStampFloor(p)||!num(p.id,0,Number.MAX_SAFE_INTEGER)||!Number.isInteger(p.id)||p.id!==Math.round(p.x/TRAIL_GRID)*1000+Math.round(p.z/TRAIL_GRID)||Math.abs(p.x/TRAIL_GRID-Math.round(p.x/TRAIL_GRID))>1e-8||Math.abs(p.z/TRAIL_GRID-Math.round(p.z/TRAIL_GRID))>1e-8||!num(p.yaw,-Math.PI,Math.PI)||!Number.isInteger(p.order)||p.order<1||p.order>v.order||found.has(p.id)||orders.has(p.order))return false;found.add(p.id);orders.add(p.order);}
 const g=v.ghost;if(!point(g)||!num(g.yaw,-Math.PI,Math.PI)||!['idle','look','walk','blocked','wear','depart','rest'].includes(g.mode)||!num(g.cursor,0,v.order)||!Number.isInteger(g.cursor)||!num(g.look,0,.6)||!num(g.wearClock,0,2)||!Number.isInteger(g.departSegment)||g.departSegment<0||g.departSegment>TRAIL_DEPARTURE_PATH.length||!['none','player','wall'].includes(g.blocked)||g.targetId!==null&&!found.has(g.targetId))return false;
 for(const id of ids){if(!['rack','carried','bench','worn'].includes(v.shoes[id])||typeof v.inspected[id]!=='boolean'||!v.marks[id]||typeof v.marks[id].sole!=='boolean'||typeof v.marks[id].heel!=='boolean'||!v.inspected[id]&&(v.marks[id].sole||v.marks[id].heel))return false;}
 if(ids.filter(id=>v.shoes[id]==='carried').length>1||ids.filter(id=>v.shoes[id]==='bench').length>1||ids.some(id=>id!=='C'&&v.shoes[id]==='worn')||v.rejected!==null&&!ids.includes(v.rejected))return false;
 if(v.briefed!==v.copyOwned||v.briefed&&!v.started||v.copyFromMagnet&&!v.briefed||v.shortcutOpen&&!v.insideVisited||v.exitOpen&&!v.shortcutOpen)return false;
 if(v.demo!=='watch'&&(v.demoStage!=='out'||v.demoClock!==0)||v.demo==='new'&&(v.prints.length>0||v.order!==0))return false;
 if(g.targetId!==null&&!v.prints.some(p=>p.id===g.targetId&&p.order>g.cursor))return false;
 if(g.mode==='depart'&&!v.accepted||g.mode==='walk'&&g.targetId===null||g.mode==='look'&&g.targetId===null&&v.demo!=='watch')return false;
 if(v.rejected!==null&&v.shoes[v.rejected]!=='bench')return false;
 if(v.accepted!==(v.shoes.C==='worn')||v.accepted&&(g.wearClock!==2||!v.shortcutOpen||!v.exitOpen||v.demo!=='done'||!['depart','rest','blocked'].includes(g.mode)))return false;
 if(g.mode==='wear'&&(v.shoes.C!=='bench'||v.accepted||!v.exitOpen||!v.shortcutOpen||distance(g,P.bench)>.95))return false;
 if(g.mode==='rest'&&(!v.accepted||!close(g,TRAIL_DEPARTURE_PATH[TRAIL_DEPARTURE_PATH.length-1])))return false;
 if((v.recorded||v.reportRead)&&(!v.accepted||g.mode!=='rest')||v.reportRead!==v.recorded)return false;
 if(!v.briefed&&(v.demo!=='new'||v.instructionsRead||v.soleRead||v.repairRead||v.mopOwned||v.wet||v.insideVisited||v.shortcutOpen||v.exitOpen||v.accepted||ids.some(id=>v.inspected[id]||v.shoes[id]!=='rack')||g.mode!=='idle'||g.blocked!=='none'||g.wearClock!==0||g.departSegment!==0||g.look!==0||v.grace!==0||!close(g,TRAIL_GHOST_START)))return false;
 return true;
}
