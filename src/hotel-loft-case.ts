import type{HotelState,HotelEffect}from'./hotel-case';
import{LOFT_POINTS as P,LOFT_LADDERS,LOFT_UPPER_Y,LOFT_UPPER_AREAS,LOFT_BRIDGE_AREA,LOFT_GHOST_HOME,LOFT_GHOST_PEN,LOFT_GRID,loftLadderPoint,loftInside,type LoftPoint,type LoftXYZ,type LoftPlayer,type LoftLadderId}from'./hotel-loft-layout';
export type LoftAction='briefing'|'instructions'|'maintenance'|'underside'|'upper'|'inspect'|'demo'|'call'|'cancel'|'deploy'|'fold'|'lock'|'unlock'|'climbUp'|'climbDown'|'reverse'|'bridgeOpen'|'bridgeClose'|'bridgeLock'|'bridgeUnlock'|'select'|'openCompartment'|'archive'|'register'|'exit'|'report'|'markMaintenance'|'markStructure'|'sketchStart'|'sketchAdd'|'sketchErase'|'sketchUndo'|'sketchClear';
export interface LoftCommand{kind:'loft';action:LoftAction;ladder?:LoftLadderId;row?:number;col?:number;nodeId?:string}
export type LoftBlock='none'|'player'|'ghost'|'wall';
export type LoftGhostPhase='idle'|'turn'|'approach'|'reach'|'descend'|'toPen'|'wait'|'toLadder'|'ascend'|'return';
export interface LoftHinge{open:number;target:0|1;locked:boolean;blocked:LoftBlock}
export interface LoftSketchSnapshot{start:string|null;path:string[]}
export interface LoftSketch extends LoftSketchSnapshot{history:LoftSketchSnapshot[]}
export interface LoftState{
 sketch:LoftSketch;
 started:boolean;briefed:boolean;copyOwned:boolean;copyFromCollar:boolean;instructionsRead:boolean;maintenanceRead:boolean;undersideRead:boolean;upperRead:boolean;notes:{maintenance:boolean;structure:boolean};
 demo:'new'|'watch'|'done';demoReachedBottom:boolean;ladders:Record<LoftLadderId,LoftHinge>;bridge:LoftHinge;
 player:{level:0|1;climb:null|{ladder:LoftLadderId;progress:number;direction:1|-1;blocked:LoftBlock;entry:LoftXYZ;boarding:number;boardDirection:1|-1}};
 ghost:{phase:LoftGhostPhase;point:LoftXYZ;yaw:number;clock:number;progress:number;blocked:LoftBlock};grace:number;insideVisited:boolean;
 selected:null|{row:number;col:number};checked:string[];opened:null|string;archive:'compartment'|'held'|'filed';archiveRead:boolean;recorded:boolean;exitOpen:boolean;reportRead:boolean;
}
export interface LoftPose{point:LoftXYZ;yaw:number;phase:LoftGhostPhase;progress:number;grip:number;stride:number}
export interface LoftHooks{
 canGhostMove?:(before:LoftXYZ,next:LoftXYZ,beforePose:LoftPose,nextPose:LoftPose)=>true|'player'|'wall';
 canPlayerMove?:(before:LoftXYZ,next:LoftXYZ)=>true|'ghost'|'wall';
 canHinge?:(kind:LoftLadderId|'bridge',before:number,next:number)=>true|'player'|'ghost'|'wall';
 onPlayerMove?:(next:LoftXYZ)=>void;
}
const hinge=():LoftHinge=>({open:0,target:0,locked:false,blocked:'none'});
export function newLoft():LoftState{return{sketch:{start:null,path:[],history:[]},started:false,briefed:false,copyOwned:false,copyFromCollar:false,instructionsRead:false,maintenanceRead:false,undersideRead:false,upperRead:false,notes:{maintenance:false,structure:false},demo:'new',demoReachedBottom:false,ladders:{A:hinge(),B:hinge()},bridge:hinge(),player:{level:0,climb:null},ghost:{phase:'idle',point:{...LOFT_GHOST_HOME},yaw:Math.PI,clock:0,progress:1,blocked:'none'},grace:0,insideVisited:false,selected:null,checked:[],opened:null,archive:'compartment',archiveRead:false,recorded:false,exitOpen:false,reportRead:false};}
const dist=(a:LoftPoint,b:LoftPoint)=>Math.hypot(a.x-b.x,a.z-b.z);
const dist3=(a:LoftXYZ,b:LoftXYZ)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const effect=(message:string,id?:string,title?:string):HotelEffect=>({ok:true,message,evidence:id?{id:'loft_'+id+'45',title:title!,note:message}:undefined});
const reject=(message:string):HotelEffect=>({ok:false,message});
const cmd=(a:LoftAction,ladder?:LoftLadderId):LoftCommand=>({kind:'loft',action:a,...ladder?{ladder}:{}});
const command=(c:LoftAction|LoftCommand):LoftCommand=>typeof c==='string'?cmd(c):c;
export function loftLadderReady(v:LoftState,id:LoftLadderId){const h=v.ladders[id];return h.open===1&&h.target===1&&h.locked;}
export function loftBridgeReady(v:LoftState){return v.bridge.open===1&&v.bridge.target===1&&v.bridge.locked;}
export function loftGhostDown(v:LoftState){return ['toPen','wait','toLadder'].includes(v.ghost.phase)&&v.ghost.point.y===0;}
export function loftSecured(v:LoftState){return loftGhostDown(v)&&v.ladders.B.open===0&&v.ladders.B.target===0;}
export function loftLadderOccupied(v:LoftState,id:LoftLadderId){return v.player.climb?.ladder===id||id==='B'&&['reach','descend','ascend'].includes(v.ghost.phase);}
export function loftBridgeOccupied(v:LoftState,player?:LoftPlayer){return !!player&&v.player.level===1&&!v.player.climb&&loftInside(player,LOFT_BRIDGE_AREA,-.6)||v.ghost.point.y>4&&loftInside(v.ghost.point,LOFT_BRIDGE_AREA,-.6);}
export function loftPlayerPose(v:LoftState,player:LoftPlayer=P.recovery):LoftXYZ{const c=v.player.climb;if(!c)return{x:player.x,y:v.player.level===1?LOFT_UPPER_Y:0,z:player.z};if(c.boarding<1){const end=loftLadderPoint(c.ladder,v.player.level===1?1:0),t=c.boarding;return{x:c.entry.x+(end.x-c.entry.x)*t,y:c.entry.y+(end.y-c.entry.y)*t,z:c.entry.z+(end.z-c.entry.z)*t};}return loftLadderPoint(c.ladder,c.progress);}
export function loftGroundHeight(v:LoftState,p:LoftPlayer):number{return loftPlayerPose(v,p).y;}
export function loftUpperWalkable(v:LoftState,p:LoftPoint,radius=.38):boolean{if(v.player.climb)return true;const w=LOFT_UPPER_AREAS.west,e=LOFT_UPPER_AREAS.east;if(loftInside(p,w,radius)||loftInside(p,e,radius))return true;if(!loftBridgeReady(v))return false;return p.x>=w.minX+radius&&p.x<=e.maxX-radius&&p.z>=LOFT_BRIDGE_AREA.minZ+radius&&p.z<=LOFT_BRIDGE_AREA.maxZ-radius;}
export function loftPose(v:LoftState):LoftPose{const g=v.ghost,climbing=g.phase==='descend'||g.phase==='ascend',grip=g.phase==='reach'?g.clock/.9:climbing?1:0;return{point:{...g.point},yaw:g.yaw,phase:g.phase,progress:g.phase==='turn'?g.clock/.8:g.progress,grip:Math.max(0,Math.min(1,grip)),stride:climbing?g.progress*22:Math.hypot(g.point.x-LOFT_GHOST_HOME.x,g.point.z-LOFT_GHOST_HOME.z)*2.5};}
export const loftGhostPose=loftPose;
export const LOFT_INSTRUCTIONS='LANGKAH DI ATAS · BENGKEL DAN LOTENG\nTangga A menuju loteng barat. Tangga B menghubungkan balkon timur dengan pos bawah berpagar; pos itu terpisah dari A. Penghubung atas adalah satu-satunya jalur barat–timur.\nBuka tangga sampai kedua ujung bertumpu, kemudian kunci. Amati Penunggu Balok turun dan kembali melalui B dari luar pagar. Setelah contoh selesai, panggil lagi; tunggu seluruh tubuh turun, lipat B, gunakan A lalu buka dan kunci penghubung untuk menjangkau arsip. Membuka penghubung atas tidak menyambungkan pos bawah berpagar ke A.\nGunakan tombol naik/turun. Saat memanjat, tombol Balik arah mengembalikanmu lewat tangga yang sama; pandangan tetap bebas. Pengunci atau alat yang sedang menopang tubuh tidak dapat dilepas. Kedua ujung A serta penghubung mempunyai kendali pulang.\nBaca catatan perawatan dan hubungan balok dari bawah, lalu cocokkan tanda atas pada struktur yang sama. Pilih sendiri baris dan kolom kompartemen; tanda manual tidak memilih jawaban. Ambil satu catatan lembur asli Darman, bawa turun, catat dan baca laporan09.15. Tas hanya untuk membaca dan catatan.';
export function loftInstructions(_v?:LoftState){return LOFT_INSTRUCTIONS;}
export function loftMaintenanceText(v:LoftState){return v.maintenanceRead?'CATATAN PERAWATAN DARMAN\nMulai dari balok bernomor07. Ikuti sambungan SIKU satu petak ke UTARA; dari petak itu ikuti sambungan GANDA ke TIMUR. Arsip berada di ujung hubungan itu, bukan pada nomor asal. Utara ialah sisi gang09.00. Angka berada di bawah balok; tanda baris/kolom dicat di atas struktur yang sama.':'Catatan perawatan belum dibaca di bengkel bawah.';}
export function loftStructureText(v:LoftState){return v.undersideRead?'PENGAMATAN BALOK DARI BAWAH\nUtara menuju gang09.00; kolom dihitung dari barat ke timur. Baris utara: 11—14═17—20. Baris tengah: 12—07—18—21. Baris selatan: 13—16—19—22. Sambungan siku menghubungkan07 dengan14; sambungan ganda menghubungkan14 dengan17 dan18 dengan19. Diagram menunjukkan balok yang sama dengan lantai atas. Bandingkan lintasan catatan perawatan sendiri.':'Nomor dan hubungan balok belum diamati dari pos bawah.';}
export function loftUpperText(v:LoftState){return v.upperRead?'PENANDA ATAS · STRUKTUR YANG SAMA\nU = baris utara, T = tengah, S = selatan. Kolom1 sampai4 dihitung dari barat. Setiap tanda berada tepat di atas nomor baloknya. Ada dua belas kompartemen; tentukan baris dan kolom dengan menghubungkan petunjuk dari bawah. Penanda tidak menyebut kompartemen milik Darman.':'Penanda baris dan kolom belum diperiksa di balkon timur.';}
export function loftArchiveText(v:LoftState){return v.archiveRead?'CATATAN LEMBUR ASLI · DARMAN\nDaftar kerja: penguat balok, pemeriksaan sambungan dan pengamanan tangga servis. Pekerjaan tetap disalin setiap pergantian shift; kolom petugas sengaja dikosongkan setelah nama Darman dihapus. Catatan asli di antara balok masih memuat nama, tanggal serta tanda tangan Darman. Bawa lembar yang sama ke meja pencatatan.':'Catatan lembur asli belum diambil dari kompartemen.';}
export function loftInspection(v:LoftState){const h=(id:LoftLadderId)=>{const x=v.ladders[id];return'Tangga '+id+': '+Math.round(x.open*100)+'% '+(x.locked?'terkunci':x.open===1?'bertumpu · belum dikunci':'belum tersambung')+(x.blocked==='none'?'':' · tertahan '+x.blocked);};const c=v.player.climb;return'LANGKAH DI ATAS\n'+h('A')+'\n'+h('B')+'\nPenghubung: '+Math.round(v.bridge.open*100)+'% '+(v.bridge.locked?'terkunci':'belum dikunci')+(v.bridge.blocked==='none'?'':' · tertahan '+v.bridge.blocked)+'\nPemain: '+(c?'memanjat '+c.ladder+' · '+Math.round(c.progress*100)+'% · '+(c.direction===1?'naik':'turun')+(c.blocked==='none'?'':' · tertahan '+c.blocked):v.player.level===1?'lantai atas':'lantai bawah')+'\nPenunggu: '+({idle:'menunggu di balkon timur',turn:'menoleh ke tangga B',approach:'mendekati ujung atas B',reach:'mencari pegangan B',descend:'menuruni anak tangga B',toPen:'melangkah ke pos bawah',wait:'menunggu di pos bawah berpagar',toLadder:'kembali ke kaki B',ascend:'menaiki B',return:'kembali ke balkon timur'}[v.ghost.phase])+(v.ghost.blocked==='none'?'':' · tertahan '+v.ghost.blocked)+'\nArsip asli: '+({compartment:'di kompartemen',held:'dibawa',filed:'tercatat'}[v.archive])+'.';}
export function loftActionPoint(v:LoftState,input:LoftAction|LoftCommand,player?:LoftPlayer):LoftXYZ{const c=command(input),a=c.action;if(a.startsWith('mark')||a.startsWith('sketch')||a==='reverse')return loftPlayerPose(v,player);if(['deploy','fold','lock','unlock'].includes(a)){const l=LOFT_LADDERS[c.ladder??'A'];return v.player.level===1?l.upperControl:('lowerInsideControl'in l&&player&&player.x>230?l.lowerInsideControl:l.lowerControl);}if(a==='climbUp')return LOFT_LADDERS[c.ladder??'A'].bottom;if(a==='climbDown')return LOFT_LADDERS[c.ladder??'A'].top;if(a.startsWith('bridge'))return player&&player.x>222?P.bridgeEast:P.bridgeWest;if(a==='select')return P.upper;if(a==='openCompartment'){const cell=c.nodeId?LOFT_GRID.find(x=>x.id===c.nodeId):LOFT_GRID.find(x=>x.row===(c.row??v.selected?.row)&&x.col===(c.col??v.selected?.col));return cell?{x:cell.x,y:cell.y,z:cell.z}:P.upper;}return(P as Record<string,LoftXYZ>)[a]??P.inspect;}
export function loftActionAvailability(v:LoftState,input:LoftAction|LoftCommand,player?:LoftPlayer):{enabled:boolean;reason:string}{
 const c=command(input),a=c.action,no=(reason:string)=>({enabled:false,reason}),yes={enabled:true,reason:''};
 if(a==='briefing')return yes;
 if(a.startsWith('sketch')){if(!['sketchStart','sketchAdd','sketchErase','sketchUndo','sketchClear'].includes(a))return no('Tindakan sketsa tidak dikenal.');if(!v.undersideRead)return no('Amati nomor balok dari bawah sebelum membuat sketsa.');if((a==='sketchStart'||a==='sketchAdd'||a==='sketchErase')&&!LOFT_GRID.some(n=>n.id===c.nodeId))return no('Pilih petak pada diagram yang sudah diamati.');if(a==='sketchUndo'&&!v.sketch?.history.length)return no('Belum ada perubahan sketsa untuk dibatalkan.');return yes;}
 if(!v.briefed)return no('Baca tugas bengkel di pos penerimaan dahulu.');
 if(a.startsWith('mark'))return(a==='markMaintenance'?v.maintenanceRead:v.undersideRead&&v.upperRead)?yes:no('Baca sumber asli sebelum membuat tanda manual.');
 if(['instructions','maintenance','underside','inspect','report'].includes(a))return a==='report'&&!v.exitOpen?no('Buka gerbang setelah pencatatan selesai.'):yes;
 if(a==='reverse')return v.player.climb?yes:no('Kamu sedang berdiri pada landasan; belum memanjat.');
 if(v.player.climb)return no('Selesaikan perpindahan atau gunakan Balik arah pada tangga yang sama.');
 if(['deploy','fold','lock','unlock','climbUp','climbDown'].includes(a)){
  const id=c.ladder??'A',h=v.ladders[id];if(!h)return no('Pilih tangga A atau B.');
  if(['fold','unlock'].includes(a)&&loftLadderOccupied(v,id))return no('Tangga '+id+' sedang menopang '+'seluruh tubuh Penunggu'+'; tunggu sampai pemakai mencapai landasan.');
  if(a==='deploy')return h.open===1&&h.target===1?no('Tangga sudah terbuka penuh.'):yes;
  if(a==='fold')return h.open===0&&h.target===0?no('Tangga sudah terlipat.'):yes;
  if(a==='lock')return h.open!==1||h.target!==1?no('Tunggu kedua ujung tangga benar-benar bertumpu sebelum mengunci.'):h.locked?no('Pengunci sudah terpasang.'):yes;
  if(a==='unlock')return h.locked?yes:no('Pengunci sudah terlepas.');
  if(player&&(a==='climbUp'||a==='climbDown')&&dist3(loftPlayerPose(v,player),a==='climbUp'?LOFT_LADDERS[id].bottom:LOFT_LADDERS[id].top)>.55)return no('Dekati tanda pijakan tangga dalam jarak setengah meter sebelum mulai memanjat.');
  if(!loftLadderReady(v,id))return no('Buka penuh dan kunci tangga '+id+' sebelum tubuh memakainya.');
  if(id==='B'&&['reach','descend','ascend'].includes(v.ghost.phase))return no('Penunggu sedang memakai tangga B; tunggu landasan lapang.');
  if(a==='climbUp'&&v.player.level!==0||a==='climbDown'&&v.player.level!==1)return no(a==='climbUp'?'Kamu sudah berada di lantai atas.':'Turun hanya dimulai dari ujung atas tangga.');
  return yes;
 }
 if(a.startsWith('bridge')){
  if(v.player.level!==1)return no('Kendali penghubung berada di kedua sisi lantai atas.');
  if((a==='bridgeClose'||a==='bridgeUnlock')&&loftBridgeOccupied(v,player))return no('Penghubung sedang menopang tubuh; pindah sepenuhnya ke salah satu landasan.');
  if(a==='bridgeOpen')return v.bridge.open===1&&v.bridge.target===1?no('Penghubung sudah terbuka penuh.'):yes;
  if(a==='bridgeClose')return v.bridge.open===0&&v.bridge.target===0?no('Penghubung sudah tertutup.'):yes;
  if(a==='bridgeLock')return v.bridge.open!==1||v.bridge.target!==1?no('Tunggu penghubung bertumpu pada kedua landasan.'):v.bridge.locked?no('Penghubung sudah terkunci.'):yes;
  if(a==='bridgeUnlock')return v.bridge.locked?yes:no('Pengunci penghubung sudah terlepas.');
 }
 if(a==='demo'||a==='call'){
  if(a==='call'&&v.demo!=='done')return no('Amati contoh turun dan kembali terlebih dahulu.');
  if(v.ghost.phase!=='idle')return no('Penunggu masih bergerak; tunggu ia kembali ke balkon.');
  if(!loftLadderReady(v,'B'))return no('Buka penuh serta kunci B supaya kedua landasannya benar-benar tersambung.');
  return yes;
 }
 if(a==='cancel')return v.ghost.phase==='idle'?no('Penunggu sudah berada di balkon.'):yes;
 if(a==='upper'||a==='select'||a==='openCompartment'||a==='archive'){
  if(v.player.level!==1)return no('Periksa dari balkon timur lantai atas; tanda di bawah tidak mengoperasikan kompartemen.');
  if(a==='select'&&!v.upperRead)return no('Baca penanda atas dahulu sebelum menandai baris dan kolom.');
  if(a==='openCompartment'){
   if(!v.maintenanceRead||!v.undersideRead||!v.upperRead)return no('Periksa catatan perawatan, struktur bawah dan tanda atas terlebih dahulu.');
   if(!loftSecured(v))return no('Amankan seluruh tubuh Penunggu di pos bawah dengan melipat B dahulu.');
   if(!loftBridgeReady(v))return no('Penghubung harus terbuka penuh dan terkunci untuk akses arsip yang aman.');
   const selection=c.nodeId?LOFT_GRID.find(n=>n.id===c.nodeId):LOFT_GRID.find(n=>n.row===(c.row??v.selected?.row)&&n.col===(c.col??v.selected?.col));
   if(!selection)return no('Tentukan sendiri satu baris dan kolom kompartemen.');
  }
  if(a==='archive')return v.opened!=='U3'?no('Temukan dan buka kompartemen yang sesuai hubungan struktur dahulu.'):v.archive!=='compartment'?no('Satu catatan asli sudah dipindahkan dari kompartemen.'):!loftSecured(v)?no('Amankan kembali B sebelum mengambil catatan dari balkon.'):yes;
  return yes;
 }
 if(a==='register')return v.archive==='held'?yes:no('Bawa catatan lembur asli dari balkon ke meja pencatatan.');
 if(a==='exit')return v.recorded?yes:no('Catat lembar asli Darman sebelum membuka gerbang09.15.');
 return no('Tindakan bengkel tidak dikenali.');
}
export function loftAction(state:HotelState,input:LoftAction|LoftCommand,player?:LoftPlayer):HotelEffect{
 const c=command(input),a=c.action,v=state.loft;if(!state.active)return reject('Lanjutkan perjalanan bengkel dahulu.');
 if(!v)return reject('Data loteng belum tersedia.');
 const point=loftActionPoint(v,c,player),manual=a.startsWith('mark')||a.startsWith('sketch')||a==='reverse';
 if(player&&!manual&&dist3(loftPlayerPose(v,player),point)>2.65)return reject('Dekati kendali atau sumber pada lantai yang sama; tangga dan kompartemen tidak dioperasikan dari jauh.');
 if(a==='briefing'){
  if(v.briefed)return effect('Periksa struktur bengkel dan amati tangga B dari luar pagar. Rujukan serta arsip lama tetap di tempatnya.');
  if(!v.started&&(!state.collar.recorded||!state.collar.reportRead))return reject('Catat bukti rumah seragam dan baca laporan09.00 sebelum menerima rujukan loteng.');
  v.started=v.briefed=v.copyOwned=true;v.copyFromCollar=state.collar.recorded&&state.collar.reportRead;
  return effect(v.copyFromCollar?'Rujukan Rumah Seragam diterima. Bukti pengeluaran asli tetap tercatat di sana. Selidiki pekerjaan Darman pada struktur loteng.':'Pos menyediakan rujukan awal Darman. Kasus serta arsip sebelumnya tetap seperti semula.','brief','Langkah di Atas · Rujukan Loteng');
 }
 const availability=loftActionAvailability(v,c,player);if(!availability.enabled)return reject(availability.reason);
 if(a.startsWith('sketch')){const t=v.sketch;if(a==='sketchUndo'){const old=t.history.pop()!;t.start=old.start;t.path=[...old.path];}else{const old={start:t.start,path:[...t.path]};let path=[...t.path];if(a==='sketchStart')path=[c.nodeId!];if(a==='sketchAdd'){if(path.length>=24)return reject('Sketsa berisi24tanda; hapus atau batalkan satu tanda dahulu.');path.push(c.nodeId!);}if(a==='sketchErase')path=path.filter(id=>id!==c.nodeId);if(a==='sketchClear')path=[];t.history.push(old);if(t.history.length>16)t.history.shift();t.path=path;t.start=path[0]??null;}return effect('Sketsa manual tersimpan. Ini dugaanmu sendiri; kompartemen serta alat tidak diubah.');}
 if(a==='instructions'){v.instructionsRead=true;return effect(LOFT_INSTRUCTIONS,'instructions','Aturan Tangga dan Penunggu Balok');}
 if(a==='maintenance'){v.maintenanceRead=true;return effect(loftMaintenanceText(v),'maintenance','Catatan Perawatan Darman');}
 if(a==='underside'){v.undersideRead=true;return effect(loftStructureText(v),'structure','Hubungan Balok dari Bawah');}
 if(a==='upper'){v.upperRead=true;return effect(loftUpperText(v),'upper','Penanda Struktur Lantai Atas');}
 if(a==='inspect')return effect(loftInspection(v));
 if(a==='markMaintenance'||a==='markStructure'){const key=a==='markMaintenance'?'maintenance':'structure';v.notes[key]=!v.notes[key];return effect('Tanda manual tersimpan. Jalur hubungan dan pilihan kompartemen tetap kamu tentukan.');}
 if(a==='reverse'){const c=v.player.climb!;if(c.boarding<1)c.boardDirection=c.boardDirection===1?-1:1;else c.direction=c.direction===1?-1:1;c.blocked='none';return effect('Arah panjat dibalik pada tangga yang sama. Ketinggian tidak berubah seketika; pandangan tetap bebas.');}
 if(['deploy','fold','lock','unlock','climbUp','climbDown'].includes(a)){
  const id=c.ladder??'A',h=v.ladders[id];
  if(a==='deploy'){h.target=1;h.blocked='none';return effect('Tangga '+id+' mulai dibuka pada engsel tetap. Tunggu kedua ujung bertumpu lalu kunci.');}
  if(a==='fold'){h.target=0;h.locked=false;h.blocked='none';return effect('Pengunci dilepas dan tangga '+id+' mulai dilipat. Geraknya menunggu bila tubuh menghalangi engsel.');}
  if(a==='lock'){h.locked=true;return effect('Tangga '+id+' terkunci pada kedua landasan; anak tangga dapat dipakai.');}
  if(a==='unlock'){h.locked=false;return effect('Pengunci tangga '+id+' dilepas; tubuh belum dapat memakainya.');}
  v.player.climb={ladder:id,progress:a==='climbUp'?0:1,direction:a==='climbUp'?1:-1,blocked:'none',entry:loftPlayerPose(v,player??(a==='climbUp'?LOFT_LADDERS[id].bottom:LOFT_LADDERS[id].top)),boarding:0,boardDirection:1};
  return effect('Mulai '+(a==='climbUp'?'menaiki':'menuruni')+' tangga '+id+'. Balik arah tersedia selama memanjat; kamera tetap bebas.');
 }
 if(a.startsWith('bridge')){
  const h=v.bridge;if(a==='bridgeOpen'){h.target=1;h.blocked='none';return effect('Penghubung mulai dibuka dari sisi yang kamu capai. Tunggu bertumpu lalu kunci sebelum menyeberang.');}
  if(a==='bridgeClose'){h.target=0;h.locked=false;h.blocked='none';return effect('Penghubung ditutup setelah tubuh meninggalkan bentangnya. Kendali kedua ujung tetap dapat dijangkau.');}
  if(a==='bridgeLock'){h.locked=true;return effect('Penghubung terkunci pada dua landasan; loteng barat dan balkon timur tersambung.');}
  h.locked=false;return effect('Pengunci penghubung dilepas; bentang tidak dapat dipakai sebelum dikunci kembali.');
 }
 if(a==='demo'||a==='call'){if(a==='demo'){v.demo='watch';v.demoReachedBottom=false;}v.ghost.phase='turn';v.ghost.clock=0;v.ghost.blocked='none';return effect(a==='demo'?'Amati satu Penunggu yang sama: ia menoleh, meraih pegangan, turun seluruh tubuh dan kembali naik B. Contoh tidak mengambil atau mencatat arsip.':'Panggilan diterima. Penunggu memakai B hanya ketika terbuka penuh dan terkunci. Tunggu seluruh tubuh mencapai pos bawah, lalu lipat B dari kendali di luar pagar.');}
 if(a==='cancel'){
  const g=v.ghost;if(['turn','approach','reach'].includes(g.phase)){g.phase='return';g.clock=0;g.blocked='none';}else if(['descend','ascend'].includes(g.phase)){g.phase='ascend';g.clock=0;g.blocked='none';}else if(['toPen','wait','toLadder'].includes(g.phase)){g.phase='toLadder';g.clock=0;g.blocked='none';}
  return effect('Panggilan dibatalkan. Penunggu kembali melalui posisi serta tangga yang sama ketika jalurnya tersambung; arsip dan temuan tidak berubah.');
 }
 if(a==='select'||a==='openCompartment'){
  const cell=c.nodeId?LOFT_GRID.find(n=>n.id===c.nodeId):LOFT_GRID.find(n=>n.row===(c.row??v.selected?.row)&&n.col===(c.col??v.selected?.col));if(!cell)return reject('Pilih baris1–3 dan kolom1–4 yang ada pada struktur.');
  v.selected={row:cell.row,col:cell.col};if(a==='select')return effect('Tanda manual: '+cell.id+'. Dekati kompartemen itu untuk memeriksa; pilihan tidak dinilai otomatis.');
  if(!v.checked.includes(cell.id))v.checked.push(cell.id);
  if(cell.id!=='U3')return reject('Kompartemen '+cell.id+' berisi catatan perawatan umum, tanpa lembar Darman. Kamu dapat memeriksa kembali nomor serta hubungan yang sama; arsip belum dipindahkan.');
  if(v.opened==='U3')return effect(v.archive==='compartment'?'Kompartemen sudah terbuka; satu lembar asli masih berada di dalamnya.':'Kompartemen tetap terbuka dan kosong setelah lembar asli dipindahkan.');
  v.opened='U3';return effect('Kompartemen sesuai hubungan balok terbuka. Satu catatan lembur bertanda tangan Darman masih berada di dalamnya. Ambil lembar yang sama secara fisik.','compartment','Kompartemen Arsip Darman');
 }
 if(a==='archive'){v.archive='held';v.archiveRead=true;return effect(loftArchiveText(v),'archive','Catatan Lembur Asli Darman');}
 if(a==='register'){v.archive='filed';v.recorded=true;return effect('Catatan lembur asli Darman tercatat. Pekerjaannya terus disalin, tetapi nama petugas sengaja dihapus dari daftar. Lembar asli mengembalikan hubungan antara pekerjaan dan pemiliknya.','recorded','Pekerjaan Darman Kembali Bernama');}
 if(a==='exit'){v.exitOpen=true;return{...effect('Gerbang bengkel terbuka menuju laporan09.15.'),cue:'door',cuePosition:{...P.exit,y:1.2}};}
 if(a==='report'){v.reportRead=true;return effect(loftReport(v),'report','Langkah di Atas · Laporan09.15');}
 return reject('Pilih kendali, petunjuk atau pencatatan yang tersedia.');
}
function setPhase(v:LoftState,p:LoftGhostPhase){v.ghost.phase=p;v.ghost.clock=0;v.ghost.blocked='none';}
function tryGhost(v:LoftState,next:LoftState['ghost'],player:LoftPlayer,hooks:LoftHooks):true|'player'|'wall'{
 const before=loftPose(v),after=loftPose({...v,ghost:next}),p=loftPlayerPose(v,player),blocked=hooks.canGhostMove?.(v.ghost.point,next.point,before,after)??(Math.abs(next.point.y-p.y)<1.65&&dist(next.point,p)<.72?'player':true);
 if(blocked!==true){v.ghost.blocked=blocked;return blocked;}v.ghost=next;v.ghost.blocked='none';return true;
}
function ghostStep(v:LoftState,target:LoftXYZ,dt:number,player:LoftPlayer,hooks:LoftHooks):true|'moving'|'player'|'wall'{
 const g=v.ghost,length=dist3(g.point,target);
 const desired=length<1e-8?(g.phase==='return'||g.phase==='toLadder'?Math.PI:0):Math.atan2(g.point.x-target.x,g.point.z-target.z),delta=Math.atan2(Math.sin(desired-g.yaw),Math.cos(desired-g.yaw));
 // A change of walking direction is a saved, collision-checked turn at the
 // current landing. Translation starts only after the actual body faces it.
 if(Math.abs(delta)>1e-7){const step=Math.min(Math.abs(delta),dt*Math.PI/.8),yaw=Math.abs(delta)<=step?desired:Math.atan2(Math.sin(g.yaw+Math.sign(delta)*step),Math.cos(g.yaw+Math.sign(delta)*step)),safe=tryGhost(v,{...g,yaw},player,hooks);return safe===true?'moving':safe;}
 if(length<1e-8){g.point={...target};g.blocked='none';return true;}
 const t=Math.min(1,dt*1.32/length),next={...g,point:{x:g.point.x+(target.x-g.point.x)*t,y:g.point.y+(target.y-g.point.y)*t,z:g.point.z+(target.z-g.point.z)*t},yaw:desired};
 const safe=tryGhost(v,next,player,hooks);return safe===true?(t===1?true:'moving'):safe;
}
function catchPlayer(state:HotelState):HotelEffect{const v=state.loft;v.grace=3;v.player.level=0;v.player.climb=null;state.caught++;return{...effect('Penunggu menyentuhmu di lintasan fisiknya. Kamu dipulihkan ke pos luar pagar pada lantai bawah; tangga, posisi Penunggu, catatan, arsip serta seluruh kasus lama tetap. Lapangkan lintasan dan lanjutkan dari sana.'),caught:true,recovery:{x:P.recovery.x,z:P.recovery.z,yaw:P.recovery.yaw},sanityPenalty:state.difficulty==='hard'?6:3};}
export function tickLoft(state:HotelState,rawDt:number,player:LoftPlayer=P.recovery,hooks:LoftHooks={}):HotelEffect|null{
 const v=state.loft;if(!v||!state.active||!v.briefed||!Number.isFinite(rawDt)||rawDt<=0)return null;
 if(player.x>200&&player.x<244&&player.z>432&&player.z<474)v.insideVisited=true;
 let left=Math.min(rawDt,.25),result:HotelEffect|null=null;
 while(left>1e-8){const dt=Math.min(.025,left);left-=dt;v.grace=Math.max(0,v.grace-dt);
  for(const id of['A','B','bridge']as const){const h=id==='bridge'?v.bridge:v.ladders[id];if(h.open===h.target){h.blocked='none';continue;}const occupied=id==='bridge'?loftBridgeOccupied(v,player):loftLadderOccupied(v,id);if(occupied){h.blocked=id==='bridge'?'player':v.player.climb?.ladder===id?'player':'ghost';continue;}const next=h.target===1?Math.min(1,h.open+dt/2.8):Math.max(0,h.open-dt/2.8),safe=hooks.canHinge?.(id,h.open,next)??true;if(safe!==true){h.blocked=safe;continue;}h.open=Math.abs(next-h.target)<1e-8?h.target:next;h.blocked='none';}
  const climb=v.player.climb;if(climb){
   const before=loftPlayerPose(v,player);let nextProgress=climb.progress,nextBoarding=climb.boarding,next:LoftXYZ;
   if(climb.boarding<1){const dock=loftLadderPoint(climb.ladder,v.player.level===1?1:0),length=dist3(climb.entry,dock);nextBoarding=Math.max(0,Math.min(1,climb.boarding+climb.boardDirection*dt*1.32/Math.max(.04,length)));next={x:climb.entry.x+(dock.x-climb.entry.x)*nextBoarding,y:climb.entry.y+(dock.y-climb.entry.y)*nextBoarding,z:climb.entry.z+(dock.z-climb.entry.z)*nextBoarding};}
   else{nextProgress=Math.max(0,Math.min(1,climb.progress+climb.direction*dt/8));next=loftLadderPoint(climb.ladder,nextProgress);}
   const safe=loftLadderReady(v,climb.ladder)?hooks.canPlayerMove?.(before,next)??true:'wall';if(safe!==true)climb.blocked=safe;else{climb.blocked='none';const wasBoarding=climb.boarding<1;climb.boarding=nextBoarding;climb.progress=nextProgress;
    if(wasBoarding&&nextBoarding===0&&climb.boardDirection===-1){v.player.climb=null;result=effect('Kamu kembali ke pijakan awal sebelum memanjat; ketinggian serta barang tetap.');}
    else if(!wasBoarding&&(nextProgress===0||nextProgress===1)){v.player.level=nextProgress===1?1:0;v.player.climb=null;result=effect(nextProgress===1?'Kedua kaki mencapai landasan atas. A dan penghubung dapat dikendalikan dari sisi yang kamu capai.':'Kedua kaki mencapai lantai bawah; catatan yang dibawa tetap di tangan.');}
    hooks.onPlayerMove?.(next);
   }
  }
  const g=v.ghost;
  if(g.phase==='idle')continue;
  let moved:true|'moving'|'player'|'wall'='moving';
  if(g.phase==='turn'){const next=Math.min(.8,g.clock+dt),safe=tryGhost(v,{...g,clock:next,yaw:g.yaw*(1-(next-g.clock)/Math.max(1e-9,.8-g.clock))},player,hooks);moved=safe;if(safe===true&&next===.8)setPhase(v,'approach');}
  else if(g.phase==='approach'){moved=ghostStep(v,LOFT_LADDERS.B.top,dt,player,hooks);if(moved===true&&loftLadderReady(v,'B'))setPhase(v,'reach');else if(moved===true)v.ghost.blocked='wall';}
  else if(g.phase==='reach'){if(!loftLadderReady(v,'B')){g.blocked='wall';continue;}const next=Math.min(.9,g.clock+dt);moved=tryGhost(v,{...g,clock:next,yaw:next/.9*Math.PI},player,hooks);if(moved===true&&next===.9){setPhase(v,'descend');v.ghost.progress=1;}}
  else if(g.phase==='descend'||g.phase==='ascend'){
   if(!loftLadderReady(v,'B')){g.blocked='wall';continue;}
   const progress=Math.max(0,Math.min(1,g.progress+(g.phase==='descend'?-1:1)*dt/8)),next={...g,progress,point:loftLadderPoint('B',progress),yaw:Math.PI};moved=tryGhost(v,next,player,hooks);
   if(moved===true&&progress===0){if(v.demo==='watch')v.demoReachedBottom=true;setPhase(v,'toPen');}
   else if(moved===true&&progress===1)setPhase(v,'return');
  }
  else if(g.phase==='toPen'){moved=ghostStep(v,LOFT_GHOST_PEN,dt,player,hooks);if(moved===true)setPhase(v,'wait');}
  else if(g.phase==='wait'){g.clock=Math.min(v.demo==='watch'?2:6,g.clock+dt);g.blocked='none';if(g.clock===(v.demo==='watch'?2:6)&&loftLadderReady(v,'B')&&v.player.climb?.ladder!=='B')setPhase(v,'toLadder');}
  else if(g.phase==='toLadder'){moved=ghostStep(v,LOFT_LADDERS.B.bottom,dt,player,hooks);if(moved===true&&loftLadderReady(v,'B')&&v.player.climb?.ladder!=='B'){setPhase(v,'ascend');v.ghost.progress=0;}else if(moved===true)v.ghost.blocked='wall';}
  else if(g.phase==='return'){moved=ghostStep(v,LOFT_GHOST_HOME,dt,player,hooks);if(moved===true){setPhase(v,'idle');v.ghost.progress=1;if(v.demo==='watch'){v.demo=v.demoReachedBottom?'done':'new';result=effect(v.demo==='done'?'Contoh selesai: satu tubuh yang sama turun penuh ke pos berpagar lalu naik B dan kembali ke balkon. Contoh tidak mengambil atau mencatat arsip.':'Contoh dibatalkan sebelum mencapai lantai bawah; ulangi pengamatan gerak dua arah.','rule','Pengamatan Tangga B');}else result=effect('Penunggu kembali ke balkon melalui B. Arsip serta seluruh temuan tetap.');}}
  if(moved==='player'&&v.grace===0){result=catchPlayer(state);}
 }
 return result;
}
export function loftNextAction(v:LoftState,player?:LoftPlayer):LoftCommand{
 if(!v.briefed)return cmd('briefing');if(v.player.climb)return cmd('reverse');
 if(v.player.level===0&&player&&player.x>230&&player.x<242&&player.z>434&&player.z<452)return !loftLadderReady(v,'B')?cmd(v.ladders.B.open===1?'lock':'deploy','B'):cmd('climbUp','B');
 const needsLower=!v.instructionsRead||v.demo!=='done'||!v.maintenanceRead||!v.undersideRead||!loftSecured(v)&&v.archive==='compartment'||v.recorded;
 if(v.player.level===1&&needsLower){if(player&&player.x>222&&!loftBridgeReady(v))return cmd(v.bridge.open===1?'bridgeLock':'bridgeOpen');return!loftLadderReady(v,'A')?cmd(v.ladders.A.open===1?'lock':'deploy','A'):cmd('climbDown','A');}
 if(!v.instructionsRead)return cmd('instructions');if(v.reportRead)return cmd('report');if(v.archive==='held'){if(v.player.level===0)return cmd('register');if(player&&player.x>222&&!loftBridgeReady(v))return cmd(v.bridge.open===1?'bridgeLock':'bridgeOpen');return!loftLadderReady(v,'A')?cmd(v.ladders.A.open===1?'lock':'deploy','A'):cmd('climbDown','A');}
 if(v.recorded)return cmd(v.exitOpen?'report':'exit');
 if(v.demo!=='done'){if(v.demo==='watch')return cmd('inspect');if(!loftLadderReady(v,'B'))return cmd(v.ladders.B.open===1?'lock':'deploy','B');return cmd('demo');}
 if(!v.maintenanceRead)return cmd('maintenance');if(!v.undersideRead)return cmd('underside');
 if(!loftSecured(v)){if(loftGhostDown(v))return cmd('fold','B');if(v.ghost.phase!=='idle')return cmd('inspect');if(!loftLadderReady(v,'B'))return cmd(v.ladders.B.open===1?'lock':'deploy','B');return cmd('call');}
 if(v.player.level===0)return!loftLadderReady(v,'A')?cmd(v.ladders.A.open===1?'lock':'deploy','A'):cmd('climbUp','A');
 if(!loftBridgeReady(v))return cmd(v.bridge.open===1?'bridgeLock':'bridgeOpen');if(player&&player.x<222)return cmd('upper');
 if(!v.upperRead)return cmd('upper');if(v.opened==='U3')return cmd('archive');if(!v.selected)return cmd('select');return{kind:'loft',action:'openCompartment',row:v.selected.row,col:v.selected.col};
}
export function loftGuideTarget(v:LoftState,player?:LoftPlayer):{point:LoftXYZ;label:string;radius?:number}|null{
 if(v.player.climb)return{point:loftPlayerPose(v,player),label:v.player.climb.blocked==='none'?'Memanjat bertahap; pandangan bebas dan Balik arah tersedia':'Perpindahan tertahan; tunggu penghalang atau balik arah',radius:.2};
 if(v.demo==='watch'&&v.player.level===0)return{point:P.demo,label:'Amati gerak turun dan kembali dari luar pagar B',radius:1};
 if(v.ghost.phase!=='idle'&&!loftGhostDown(v)&&v.player.level===0)return{point:P.demo,label:'Tetap di luar lintasan; tunggu seluruh tubuh mencapai pos bawah',radius:1};
 if(v.archive==='held'&&v.player.level===1&&player&&player.x>222)return{point:loftBridgeReady(v)?P.bridgeWest:P.bridgeEast,label:'Kembali melalui penghubung ke loteng barat dan turun A; arsip tetap dibawa',radius:.8};
 if(v.player.level===1&&loftSecured(v)&&loftBridgeReady(v)&&player&&player.x<222&&['upper','select','openCompartment','archive'].includes(loftNextAction(v,player).action))return{point:P.bridgeEast,label:'Seberangi bentang yang terkunci menuju penanda struktur timur',radius:.8};
 if(v.upperRead&&!v.selected&&v.player.level===1&&loftNextAction(v,player).action==='select')return{point:P.upper,label:'Cocokkan hubungan bawah dan tanda atas; tentukan baris serta kolom sendiri',radius:1.2};
 const c=loftNextAction(v,player);return{point:loftActionPoint(v,c,player),label:loftObjective(v,player).title,radius:c.action==='openCompartment'?.8:1};
}
export function loftObjective(v:LoftState,player?:LoftPlayer):{title:string;detail:string}{if(v.reportRead)return{title:'Langkah di Atas selesai · 09.15',detail:'Catatan lembur asli Darman kembali mempunyai pemilik. Penunggu serta alat tetap berada pada posisi fisiknya; kasus lama tetap utuh.'};const c=loftNextAction(v,player),names:Partial<Record<LoftAction,string>>={briefing:'Temukan pos Bengkel Loteng',instructions:'Baca aturan dua tangga dan penghubung',deploy:'Buka penuh tangga '+(c.ladder??''),lock:'Kunci tangga '+(c.ladder??''),demo:'Amati Penunggu turun dan kembali melalui B',maintenance:'Baca catatan perawatan Darman',underside:'Amati nomor serta hubungan balok dari bawah',call:'Panggil Penunggu melalui tangga B',fold:'Lipat B setelah seluruh tubuh turun',climbUp:'Naiki A menuju loteng barat',climbDown:'Bawa arsip turun melalui A',bridgeOpen:'Buka penghubung dari sisi yang kamu capai',bridgeLock:'Kunci penghubung pada kedua landasan',upper:'Periksa penanda atas pada struktur yang sama',select:'Tentukan baris dan kolom kompartemen sendiri',openCompartment:'Periksa kompartemen pilihanmu',archive:'Ambil satu catatan lembur asli',register:'Catat lembar asli Darman',exit:'Buka gerbang Bengkel Loteng',report:'Baca laporan09.15',reverse:'Memanjat · Balik arah tersedia',inspect:'Amati gerak fisik dari pos aman'};return{title:names[c.action]??'Periksa keadaan loteng serta alat',detail:loftInspection(v)};}
export function loftReport(v:LoftState){return v.reportRead?'LANGKAH DI ATAS · LAPORAN09.15\nDARMAN · PETUGAS PERAWATAN\nPenguat, sambungan dan tangga servis terus diperiksa atas pekerjaan yang sama. Daftar shift menyalin tugasnya tetapi mengosongkan nama petugas. Catatan bertanda tangan di dalam struktur menghubungkan pekerjaan itu dengan Darman kembali. Lembar asli yang sama dibawa dari kompartemen, diturunkan dan dicatat. Bukti Rumah Seragam tetap di arsip sebelumnya. Penunggu Balok tidak menghilang; dua landasan serta pagar menentukan jalan yang benar-benar dapat ia tempuh.':'Laporan menunggu kompartemen dibaca, lembar asli dibawa turun dan pencatatan selesai.';}
const finite=(n:unknown,a:number,b:number)=>typeof n==='number'&&Number.isFinite(n)&&n>=a&&n<=b;
const validPoint=(p:unknown):p is LoftXYZ=>!!p&&typeof p==='object'&&finite((p as LoftXYZ).x,200,244)&&finite((p as LoftXYZ).z,432,474)&&finite((p as LoftXYZ).y,0,LOFT_UPPER_Y);
const validHinge=(h:LoftHinge)=>!!h&&typeof h==='object'&&finite(h.open,0,1)&&[0,1].includes(h.target)&&typeof h.locked==='boolean'&&['none','player','ghost','wall'].includes(h.blocked)&&(!h.locked||h.open===1&&h.target===1)&&(h.open!==h.target||h.blocked==='none');
export function validLoft(v:LoftState):boolean{
 if(!v||typeof v!=='object'||!validLoftSketch(v.sketch)||!v.notes||!v.ladders||!v.player||!v.ghost)return false;
 if(![v.started,v.briefed,v.copyOwned,v.copyFromCollar,v.instructionsRead,v.maintenanceRead,v.undersideRead,v.upperRead,v.notes.maintenance,v.notes.structure,v.demoReachedBottom,v.insideVisited,v.archiveRead,v.recorded,v.exitOpen,v.reportRead].every(x=>typeof x==='boolean'))return false;
 if(!['new','watch','done'].includes(v.demo)||!validHinge(v.ladders.A)||!validHinge(v.ladders.B)||!validHinge(v.bridge)||![0,1].includes(v.player.level)||!finite(v.grace,0,3))return false;
 if(v.player.climb!==null){const c=v.player.climb;if(!c||!['A','B'].includes(c.ladder)||!finite(c.progress,0,1)||!validPoint(c.entry)||!finite(c.boarding,0,1)||![-1,1].includes(c.boardDirection)||![-1,1].includes(c.direction)||!['none','player','ghost','wall'].includes(c.blocked)||!loftLadderReady(v,c.ladder))return false;}
 const g=v.ghost;if(!['idle','turn','approach','reach','descend','toPen','wait','toLadder','ascend','return'].includes(g.phase)||!validPoint(g.point)||!finite(g.yaw,-Math.PI,Math.PI)||!finite(g.clock,0,6)||!finite(g.progress,0,1)||!['none','player','ghost','wall'].includes(g.blocked))return false;
 const times:Record<LoftGhostPhase,number>={idle:0,turn:.8,approach:0,reach:.9,descend:0,toPen:0,wait:v.demo==='watch'?2:6,toLadder:0,ascend:0,return:0};if(g.clock>times[g.phase]+1e-7)return false;
 if(['idle','turn'].includes(g.phase)&&dist3(g.point,LOFT_GHOST_HOME)>1e-6||g.phase==='reach'&&dist3(g.point,LOFT_LADDERS.B.top)>1e-6||g.phase==='wait'&&dist3(g.point,LOFT_GHOST_PEN)>1e-6)return false;
 if(['idle','turn','approach','reach','return'].includes(g.phase)&&g.point.y!==LOFT_UPPER_Y||['toPen','wait','toLadder'].includes(g.phase)&&g.point.y!==0)return false;
 if(['descend','ascend'].includes(g.phase)&&(dist3(g.point,loftLadderPoint('B',g.progress))>1e-6||!loftLadderReady(v,'B')))return false;
 if(g.phase==='reach'&&!loftLadderReady(v,'B'))return false;
 if(v.demo==='watch'&&g.phase==='idle'||v.demo==='done'&&!v.demoReachedBottom||v.demo==='new'&&g.phase!=='idle')return false;
 if(v.selected!==null&&(!v.selected||!LOFT_GRID.some(n=>n.row===v.selected!.row&&n.col===v.selected!.col)))return false;
 if(!Array.isArray(v.checked)||new Set(v.checked).size!==v.checked.length||v.checked.some(id=>!LOFT_GRID.some(n=>n.id===id)))return false;
 if(v.opened!==null&&v.opened!=='U3'||!['compartment','held','filed'].includes(v.archive))return false;
 if(v.opened!==null&&(!v.maintenanceRead||!v.undersideRead||!v.upperRead||!v.checked.includes('U3')))return false;
 if(v.archive!=='compartment'&&v.opened!=='U3'||v.archiveRead!==(v.archive!=='compartment')||v.recorded!==(v.archive==='filed')||v.exitOpen&&!v.recorded||v.reportRead&&!v.exitOpen)return false;
 if(v.briefed!==v.copyOwned||v.briefed&&!v.started||v.copyFromCollar&&!v.briefed||v.notes.maintenance&&!v.maintenanceRead||v.notes.structure&&(!v.undersideRead||!v.upperRead))return false;
 if(!v.undersideRead&&(v.sketch.path.length||v.sketch.history.length))return false;
 if(!v.briefed&&(v.instructionsRead||v.maintenanceRead||v.undersideRead||v.upperRead||v.insideVisited||v.demo!=='new'||v.demoReachedBottom||v.ladders.A.open!==0||v.ladders.B.open!==0||v.bridge.open!==0||v.player.level!==0||v.player.climb||g.phase!=='idle'||v.selected||v.checked.length||v.opened||v.archive!=='compartment'||v.recorded||v.exitOpen||v.reportRead))return false;
 return true;
}

const validSketchSnapshot=(v:unknown):v is LoftSketchSnapshot=>!!v&&typeof v==='object'&&Array.isArray((v as LoftSketchSnapshot).path)&&(v as LoftSketchSnapshot).path.length<=24&&(v as LoftSketchSnapshot).path.every(id=>LOFT_GRID.some(n=>n.id===id))&&((v as LoftSketchSnapshot).start===((v as LoftSketchSnapshot).path[0]??null));
export function validLoftSketch(v:unknown):v is LoftSketch{return validSketchSnapshot(v)&&Array.isArray((v as LoftSketch).history)&&(v as LoftSketch).history.length<=16&&(v as LoftSketch).history.every(validSketchSnapshot);}
export function normalizeLoft(raw:unknown):LoftState|null{if(!raw||typeof raw!=='object')return null;const v=structuredClone(raw) as LoftState;if(!('sketch' in raw))v.sketch={start:null,path:[],history:[]};return validLoft(v)?v:null;}
