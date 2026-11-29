import type {HotelEffect,HotelState} from './hotel-case';
import {SHADE_POINTS as P,SHADE_CANOPY_SIZE,SHADE_CANOPY_Z,SHADE_CANOPY_STOPS,SHADE_SUN_OFFSET,SHADE_SOURCE,SHADE_GATE,SHADE_ORIGIN,SHADE_DEMO_TARGET,SHADE_DEPARTURE,SHADE_DESTINATIONS,shadeInside,type ShadePoint,type ShadeRect,type ShadeCanopy,type ShadeDestination} from './hotel-shade-layout';
export {SHADE_DESTINATIONS} from './hotel-shade-layout';
export type ShadeAction='briefing'|'demo'|'ticket'|'book'|'inspect1'|'inspect2'|'inspect3'|'choose1'|'choose2'|'choose3'|'aLeft'|'aRight'|'aLock'|'bLeft'|'bRight'|'bLock'|'reset'|'call'|'token'|'record'|'exit'|'shortcut'|'report'|'inspectA'|'inspectB'|`noteHoles${ShadeDestination}`|`noteSeal${ShadeDestination}`;
export interface ShadeCommand{kind:'shade';action:ShadeAction}
export interface ShadeState{
 started:boolean;briefed:boolean;cardOwned:boolean;cardFromBrake:boolean;
 demo:'new'|'watch'|'done';demoStep:'return'|'setup'|'forward'|'done';demoClock:number;grace:number;
 canopies:Record<ShadeCanopy,{x:number;target:100|106|112;locked:boolean;blocked:boolean}>;
 ghost:{x:number;z:number;targetX:number;targetZ:number;phase:'idle'|'windup'|'walking'|'blocked';windup:number;blocked:'none'|'light'|'body'};
 ticketRead:boolean;bookRead:boolean;seen:[boolean,boolean,boolean];identified:0|2;
 notes:{holes:[boolean,boolean,boolean];seal:[boolean,boolean,boolean]};
 called:boolean;departed:boolean;tokenTaken:boolean;recorded:boolean;exitOpen:boolean;shortcutOpen:boolean;reportRead:boolean;
}
export const SHADE_TICKET='KARCIS PENJEMPUTAN · 07.15\nTIGA POSISI LUBANG: ● ○ ●\nBULAT HITAM = BERLUBANG · BULAT KOSONG = UTUH\nPosisi dibaca dari kiri ke kanan dengan ujung segitiga karcis menghadap atas. Nomor tujuan terhapus. Periksa pola pada baki penjemputan dan cocokkan juga segelnya dengan buku keberangkatan.';
export const SHADE_BOOK='BUKU KEBERANGKATAN · SHIFT PAGI\nKartu keluar Rumah Troli masih berlaku untuk satu penjemputan.\nPenjemput shift ini memakai SEGEL BELAH KETUPAT ◇. Pola lubang pada karcis harus sama dengan baki. Satu ciri saja tidak cukup: bandingkan POLA LUBANG dan BENTUK SEGEL pada tempat yang diperiksa.\nBayangan mengikuti teduh kanopi yang tersambung ke pos gelap. Cahaya pagi tetap memutus jalurnya; senter dan UV hanya membantu melihat.';
const EPS=1e-7,RADIUS=.28;
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const approach=(v:number,t:number,d:number)=>Math.abs(t-v)<=d+EPS?t:v+Math.sign(t-v)*d;
const distance=(a:ShadePoint,b:ShadePoint)=>Math.hypot(a.x-b.x,a.z-b.z);
const reject=(message:string):HotelEffect=>({ok:false,message});
function effect(message:string,id?:string,title?:string):HotelEffect{return{ok:true,message,evidence:id?{id:'shade_'+id+'37',title:title!,note:message}:undefined};}
export function newShade():ShadeState{return{
 started:false,briefed:false,cardOwned:false,cardFromBrake:false,demo:'new',demoStep:'setup',demoClock:0,grace:0,
 canopies:{a:{x:100,target:100,locked:false,blocked:false},b:{x:112,target:112,locked:false,blocked:false}},
 ghost:{...SHADE_ORIGIN,targetX:SHADE_ORIGIN.x,targetZ:SHADE_ORIGIN.z,phase:'idle',windup:0,blocked:'none'},
 ticketRead:false,bookRead:false,seen:[false,false,false],identified:0,notes:{holes:[false,false,false],seal:[false,false,false]},called:false,departed:false,tokenTaken:false,recorded:false,exitOpen:false,shortcutOpen:false,reportRead:false,
};}
export function shadeCanopyRect(v:ShadeState,key:ShadeCanopy,xOverride=v.canopies[key].x):ShadeRect{return{minX:xOverride+SHADE_SUN_OFFSET.x-SHADE_CANOPY_SIZE.width/2,maxX:xOverride+SHADE_SUN_OFFSET.x+SHADE_CANOPY_SIZE.width/2,minZ:SHADE_CANOPY_Z[key]+SHADE_SUN_OFFSET.z-SHADE_CANOPY_SIZE.depth/2,maxZ:SHADE_CANOPY_Z[key]+SHADE_SUN_OFFSET.z+SHADE_CANOPY_SIZE.depth/2};}
export function shadeCanopyPosts(v:ShadeState,key:ShadeCanopy,xOverride=v.canopies[key].x):ShadePoint[]{return[-2.85,2.85].flatMap(dx=>[-4.85,4.85].map(dz=>({x:xOverride+dx,z:SHADE_CANOPY_Z[key]+dz})));}
export function shadeRects(v:ShadeState):ShadeRect[]{return[SHADE_SOURCE,shadeCanopyRect(v,'a'),shadeCanopyRect(v,'b'),SHADE_GATE];}
export function shadeCovered(v:ShadeState,p:ShadePoint,margin=RADIUS):boolean{return shadeRects(v).some(r=>shadeInside(p,r,margin));}
export function shadeGhostPoint(v:ShadeState):ShadePoint&{yaw:number}{const g=v.ghost;return{x:g.x,z:g.z,yaw:Math.atan2(g.targetX-g.x,g.targetZ-g.z)};}
export function shadeActionPoint(_v:ShadeState,action:ShadeAction):ShadePoint{return P[action==='inspectA'?'aLock':action==='inspectB'?'bLock':action.startsWith('note')?'choose1':action as keyof typeof P];}
function clearSegment(v:ShadeState,a:ShadePoint,b:ShadePoint,canWalk?:(p:ShadePoint)=>boolean,covered=true):boolean{
 const n=Math.max(1,Math.ceil(distance(a,b)/.08));
 for(let i=1;i<=n;i++){const p={x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n};if(covered&&!shadeCovered(v,p)||canWalk&&!canWalk(p))return false;}return true;
}
/** The same projected floor fields feed rendering, reachability and movement. */
function route(v:ShadeState,start:ShadePoint,target:ShadePoint,canWalk?:(p:ShadePoint)=>boolean):{next:ShadePoint;reached:boolean;distance:number}|null{
 if(!shadeCovered(v,start))return null;
 const minX=96,minZ=84,width=57,height=61,total=width*height;
 const point=(i:number)=>({x:minX+(i%width)*.5,z:minZ+Math.floor(i/width)*.5});
 const cell=(p:ShadePoint)=>Math.round((p.z-minZ)*2)*width+Math.round((p.x-minX)*2);
 const seed=cell(start),parent=new Int32Array(total).fill(-1),queue=new Int32Array(total);let head=0,tail=0,first=-1;
 for(const off of[0,-1,1,-width,width,-width-1,-width+1,width-1,width+1]){const i=seed+off;if(i<0||i>=total||parent[i]>=0)continue;const p=point(i);if(distance(start,p)>.8||!clearSegment(v,start,p,canWalk))continue;parent[i]=i;queue[tail++]=i;if(first<0)first=i;}
 if(first<0)return null;
 let best=first,bestDist=distance(point(first),target),end=-1;
 while(head<tail){const here=queue[head++],p=point(here),d=distance(p,target);
  if(d<bestDist){bestDist=d;best=here;}
  if(d<=.72&&clearSegment(v,p,target,canWalk)){best=here;end=here;break;}
  for(const next of[here-1,here+1,here-width,here+width]){if(next<0||next>=total||parent[next]>=0)continue;const q=point(next);if(distance(p,q)>.51||!clearSegment(v,p,q,canWalk))continue;parent[next]=here;queue[tail++]=next;}
 }
 const path:ShadePoint[]=[];for(let at=best;;at=parent[at]){path.push(point(at));if(parent[at]===at)break;}path.reverse();
 const direct=end>=0&&distance(start,target)<=.8&&clearSegment(v,start,target,canWalk);
 const next=direct?target:path.find(p=>distance(p,start)>.13)??(end>=0?target:start);
 return{next,reached:end>=0,distance:bestDist};
}
export function shadeConnected(v:ShadeState,p:ShadePoint):boolean{return!!route(v,SHADE_ORIGIN,p)?.reached;}
export function shadeRouteReady(v:ShadeState):boolean{return shadeConnected(v,SHADE_DEPARTURE);}
export function shadeCanopyBlockers(v:ShadeState,key:ShadeCanopy,player:ShadePoint,nextX=approach(v.canopies[key].x,v.canopies[key].target,.08)){
 const before=shadeCanopyPosts(v,key),after=shadeCanopyPosts(v,key,nextX);
 const blocks=(p:ShadePoint,r:number)=>before.some((a,i)=>p.x>Math.min(a.x,after[i].x)-r-.06&&p.x<Math.max(a.x,after[i].x)+r+.06&&Math.abs(p.z-a.z)<r+.06);
 const p=blocks(player,.4),g=!v.departed&&blocks(v.ghost,RADIUS);return{player:p,ghost:g,blocked:p||g};
}
export const shadeNotch=(x:number):string=>Math.abs(x-100)<EPS?'I':Math.abs(x-106)<EPS?'II':Math.abs(x-112)<EPS?'III':'di antara takik';
export function shadeCanopyReading(v:ShadeState,key:ShadeCanopy,player?:ShadePoint){
 const c=v.canopies[key],moving=c.x!==c.target,blocks=shadeCanopyBlockers(v,key,player??{x:-999,z:-999},c.target);
 const current=shadeNotch(c.x),target=shadeNotch(c.target);
 const phase=c.blocked&&moving?'tertahan':moving?'bergerak':c.locked?'terkunci':'belum terkunci';
 const reason=phase==='tertahan'?(blocks.player&&blocks.ghost?'Pemain dan sosok menghalangi tiang.':blocks.player?'Pemain menghalangi tiang.':blocks.ghost?'Sosok menghalangi tiang.':player?'Lintasan sudah lapang; gerak akan dilanjutkan.':'Periksa posisi pemain dan sosok di lintasan tiang.'):moving?'Tunggu dari selasar terang sampai kanopi tiba.':c.locked?'Pengunci terpasang. Lepas untuk menggeser.':'Kanopi sudah diam. Pengunci dapat dipasang.';
 const title='Kanopi '+key.toUpperCase()+' · '+(moving?'menuju takik '+target:'di takik '+current);
 return{current,target,moving,phase,reason,blocks,title,metres:(c.x-100).toFixed(1),lines:[title,'Posisi '+(moving?(c.x-100).toFixed(1)+' m dari takik I':current)+' → tujuan '+target,'Keadaan: '+phase,reason]};
}
export function shadeCanopyStatus(v:ShadeState,key:ShadeCanopy):string{const r=shadeCanopyReading(v,key);return r.title+' · '+r.phase;}
export function normalizeShade(raw:unknown):ShadeState|null{
 if(!raw||typeof raw!=='object')return null;
 const value=structuredClone(raw) as ShadeState;
 if(!Object.prototype.hasOwnProperty.call(value,'notes'))value.notes={holes:[false,false,false],seal:[false,false,false]};
 return validShade(value)?value:null;
}
function beginWindup(v:ShadeState){v.ghost.phase='windup';v.ghost.windup=1.4;v.ghost.blocked='none';}
function idle(v:ShadeState){v.ghost.phase='idle';v.ghost.windup=0;v.ghost.blocked='none';}
export function shadeAction(state:HotelState,action:ShadeAction,player?:ShadePoint):HotelEffect{
 const v=state.shade;if(!state.active)return reject('Lanjutkan perjalanan sebelum memakai pos penjemputan.');
 if(player&&distance(player,shadeActionPoint(v,action))>2.1)return reject('Dekati papan, engkol atau baki penjemputan yang ingin diperiksa.');
 if(action==='briefing'){
  if(v.briefed)return effect('Amati dari pos terang. Kanopi membentuk jalan teduh; cocokkan pola karcis dan bentuk segel sebelum memanggil penjemputan.');
  if(!v.started&&!state.brake.recorded)return reject('Catat kartu keluar bersama salinan Seno di Rumah Troli dahulu.');
  v.started=v.briefed=v.cardOwned=true;v.cardFromBrake=state.brake.recorded;
  return effect(v.cardFromBrake?'Kartu keluar Rumah Troli diterima. Ikuti tanda pengamatan di utara pos untuk melihat batas bayangan.':'Pos menyediakan salinan kartu keluar awal. Amati bayangan dari tanda aman sebelum mengubah kanopi.','brief','Halaman Penjemputan · Kartu Keluar');
 }
 if(!v.briefed)return reject('Baca tugas pada pos kanopi dahulu.');
 if(action==='shortcut'){if(player&&player.z<=83.5)return reject('Buka gerendel jalan pintas dari dalam halaman.');v.shortcutOpen=true;return{...effect('Jalan pintas dibuka dari dalam menuju halaman Rumah Troli.'),cue:'door',cuePosition:{...P.shortcut,y:1.2}};}
 if(action==='demo'){
  if(v.departed)return effect('Bayangan sudah berangkat. Atur kanopi untuk menghubungkan teduh; bidang terang memutus jalurnya.');
  if(v.called)return reject('Keberangkatan sedang berlangsung. Selesaikan jalur menuju gerbang dahulu.');
  if(v.demo==='watch')return effect('Amati siluet memanjang sebelum sosok bergerak. Ia berhenti saat jalur teduh berakhir.');
  if(!shadeConnected(v,v.ghost))return reject('Sambungkan kembali teduh dari sosok ke pos gelap sebelum mengulang contoh. Gunakan engkol dari selasar terang.');
  v.demo='watch';v.demoClock=0;v.demoStep=distance(v.ghost,SHADE_ORIGIN)>.03?'return':'setup';idle(v);
  if(v.demoStep==='return'){v.ghost.targetX=SHADE_ORIGIN.x;v.ghost.targetZ=SHADE_ORIGIN.z;beginWindup(v);}else{v.canopies.a.locked=v.canopies.b.locked=false;v.canopies.a.target=100;v.canopies.b.target=112;}
  return effect('Tetap pada tanda terang. Bayangan kembali melalui teduh, kanopi disiapkan, lalu sosok menyusul siluet dan berhenti di batas cahaya pagi. Senter serta UV membantu melihat; batas berasal dari cahaya pagi dan kanopi.');
 }
 if(v.demo==='new')return reject('Amati contoh dari tanda aman di utara pos dahulu.');
 if(action==='ticket'){v.ticketRead=true;return effect(SHADE_TICKET,'ticket','Karcis · Tiga Posisi Lubang');}
 if(action==='book'){v.bookRead=true;return effect(SHADE_BOOK,'book','Buku Keberangkatan · Segel Tujuan');}
 if(action==='inspectA'||action==='inspectB')return effect(shadeCanopyReading(v,action==='inspectA'?'a':'b',player).lines.join('\n'));
 if(/^note(Holes|Seal)[123]$/.test(action)){
  const index=Number(action.slice(-1))-1,holes=action.startsWith('noteHoles');
  if(!v.seen[index]||!(holes?v.ticketRead:v.bookRead))return reject('Temukan petunjuk dan periksa tempat ini sebelum menandai kecocokannya.');
  const marks=holes?v.notes.holes:v.notes.seal;marks[index]=!marks[index];
  return effect('Catatan pribadi tempat '+SHADE_DESTINATIONS[index].number+' diperbarui. Catatan tidak menetapkan jawaban.');
 }
 if(action.startsWith('inspect')){const id=Number(action.slice(-1)) as ShadeDestination,d=SHADE_DESTINATIONS[id-1];v.seen[id-1]=true;return effect('BAKI '+d.number+'\nPOLA LUBANG '+d.holes+'\nSEGEL '+d.seal+'\nCocokkan kedua tanda dengan karcis serta buku keberangkatan.','bay'+id,'Baki Penjemputan '+d.number);}
 if(action.startsWith('choose')){
  if(!v.ticketRead||!v.bookRead)return reject('Baca karcis dan buku keberangkatan sebelum menetapkan tempat penjemputan.');
  const id=Number(action.slice(-1)) as ShadeDestination;if(!v.seen[id-1])return reject('Periksa baki tempat itu secara langsung sebelum memilih tujuannya.');
  if(id!==2)return reject(id===1?'Pola lubang baki 21 sesuai, tetapi segelnya segitiga. Bandingkan bentuk segel dengan buku keberangkatan.':'Segel baki 23 sesuai, tetapi dua lubang pertamanya bersebelahan. Karcis mempunyai satu posisi utuh di tengah.');
  v.identified=2;return effect('Pola ● ○ ● serta segel belah ketupat cocok pada baki 22. Siapkan jalan teduh ke gerbang tempat 22, lalu panggil dari pos.','match','Tempat 22 · Dua Tanda Cocok');
 }
 if(v.demo==='watch')return reject('Tunggu contoh aman selesai sebelum mengubah kanopi atau memanggil keberangkatan.');
 if(action==='token'){if(!v.departed)return reject('Tunggu bayangan benar-benar melewati gerbang tempat penjemputan.');v.tokenTaken=true;return effect('Tanda keberangkatan diambil dari baki 22. Catat bersama kartu keluar Rumah Troli pada pos.','token','Tanda Keberangkatan 07.15');}
 if(action==='record'){if(!v.tokenTaken||!v.cardOwned)return reject('Bawa tanda keberangkatan dan kartu keluar ke pos dahulu.');v.recorded=true;return effect('Tanda keberangkatan dan kartu keluar dicatat. Gerendel laporan 07.15 dapat dibuka.','record','Pencatatan Penjemputan Selesai');}
 if(action==='exit'){if(!v.recorded)return reject('Catat tanda keberangkatan bersama kartu keluar dahulu.');v.exitOpen=true;return{...effect('Gerendel menuju halaman laporan 07.15 terbuka.'),cue:'door',cuePosition:{...P.exit,y:1.2}};}
 if(action==='report'){if(!v.exitOpen)return reject('Buka gerendel laporan setelah pencatatan selesai.');v.reportRead=true;return effect(shadeReport(v),'report','Bayangan Kedua · Laporan 07.15');}
 if(v.departed)return reject('Bayangan sudah melewati gerbang. Ambil tanda keberangkatan dan tutup pencatatan.');
 if(action==='reset'){if(v.canopies.a.locked||v.canopies.b.locked)return reject('Lepas kedua pengunci sebelum mengembalikan kanopi.');v.canopies.a.target=100;v.canopies.b.target=112;return effect('Kanopi kembali bertahap ke susunan awal. Bukti dan pilihan tujuan tetap tersimpan.');}
 if(action==='call'){
  if(v.identified!==2)return reject('Buktikan tempat penjemputan dengan dua tanda dahulu.');
  if(!Object.values(v.canopies).every(c=>c.locked&&c.x===c.target))return reject('Tunggu kedua kanopi diam dan pasang kedua pengunci sebelum memanggil.');
  if(!shadeConnected(v,v.ghost)||!shadeRouteReady(v))return reject('Teduh belum menyambung dari pos gelap sampai gerbang 22. Atur kedua kanopi dari selasar terang.');
  v.called=true;v.ghost.targetX=SHADE_DEPARTURE.x;v.ghost.targetZ=SHADE_DEPARTURE.z;beginWindup(v);return effect('Panggilan tempat 22 terdengar. Bayangan memanjang lebih dulu, lalu sosok mengikuti teduh ke gerbang. Jaga jalurnya tetap tersambung dan lapang.');
 }
 if(/^[ab](Left|Right|Lock)$/.test(action)){
  const key=action[0] as ShadeCanopy,c=v.canopies[key];
  if(action.endsWith('Lock')){if(c.x!==c.target)return reject('Tunggu kanopi benar-benar diam sebelum memasang pengunci.');c.locked=!c.locked;return effect('Pengunci kanopi '+key.toUpperCase()+(c.locked?' dipasang.':' dilepas.'));}
  if(c.locked)return reject('Lepas pengunci kanopi '+key.toUpperCase()+' sebelum menggeser.');
  const at=SHADE_CANOPY_STOPS.indexOf(c.target),index=clamp(at+(action.endsWith('Right')?1:-1),0,2);c.target=SHADE_CANOPY_STOPS[index];c.blocked=false;
  return effect('Kanopi '+key.toUpperCase()+' menuju takik '+(index+1)+'. Tepi teduh mengikuti bingkai yang bergeser; tunggu dari selasar terang.');
 }
 return reject('Periksa papan, engkol atau baki penjemputan.');
}
function moveGhost(v:ShadeState,dt:number,target:ShadePoint,canWalk?:(p:ShadePoint)=>boolean):boolean{
 const g=v.ghost;g.targetX=target.x;g.targetZ=target.z;
 if(!shadeConnected(v,g)){g.phase='blocked';g.blocked='light';return false;}
 const path=route(v,g,target,canWalk);if(!path){g.phase='blocked';g.blocked=shadeCovered(v,g)?'body':'light';return false;}
 if(distance(g,path.next)<.015){g.phase='blocked';g.blocked=path.reached?'body':'light';return false;}
 const len=distance(g,path.next),amount=Math.min(len,dt*1.25),next={x:g.x+(path.next.x-g.x)*amount/len,z:g.z+(path.next.z-g.z)*amount/len};
 if(!clearSegment(v,g,next,canWalk)){g.phase='blocked';g.blocked='body';return false;}
 g.x=next.x;g.z=next.z;g.phase='walking';g.blocked='none';return true;
}
export function tickShade(state:HotelState,rawDt:number,player:ShadePoint,canWalk?:(p:ShadePoint)=>boolean):HotelEffect|null{
 if(!state.active||!Number.isFinite(rawDt)||rawDt<=0)return null;
 const v=state.shade;if(v.demo==='new'||v.reportRead)return null;
 const dt=Math.min(rawDt,.2);v.grace=approach(v.grace,0,dt);
 for(const key of['a','b'] as const){const c=v.canopies[key];if(c.x===c.target){c.blocked=false;continue;}const next=approach(c.x,c.target,dt*1.4);c.blocked=shadeCanopyBlockers(v,key,player,next).blocked;if(!c.blocked)c.x=next;}
 if(v.departed)return null;
 if(v.demo==='watch'){
  v.demoClock=Math.min(11.9,v.demoClock+dt);
  if(v.demoStep==='setup'){
   if(v.canopies.a.x===100&&v.canopies.b.x===112){v.demoStep='forward';v.ghost.targetX=SHADE_DEMO_TARGET.x;v.ghost.targetZ=SHADE_DEMO_TARGET.z;beginWindup(v);}return null;
  }
  if(v.ghost.phase==='windup'){v.ghost.windup=approach(v.ghost.windup,0,dt);if(v.ghost.windup>0)return null;v.ghost.phase='walking';}
  const target=v.demoStep==='return'?SHADE_ORIGIN:SHADE_DEMO_TARGET;
  if(distance(v.ghost,target)<.035&&v.demoStep==='return'){
   v.ghost.x=SHADE_ORIGIN.x;v.ghost.z=SHADE_ORIGIN.z;v.demoStep='setup';idle(v);v.canopies.a.locked=v.canopies.b.locked=false;v.canopies.a.target=100;v.canopies.b.target=112;return null;
  }
  const moved=moveGhost(v,dt,target,canWalk);
  if(!moved&&v.demoStep==='forward'&&v.ghost.blocked==='light'){
   v.demo='done';v.demoStep='done';v.demoClock=12;v.grace=3;
   return effect('Sosok berhenti tepat di batas terang. Hanya teduh yang tersambung ke pos gelap memberi jalan; ubah kanopi dari selasar untuk memutus atau menyambungkan lintasannya.','rule','Bayangan Kedua · Batas Cahaya Pagi');
  }
  return null;
 }
 if(!v.called&&!shadeConnected(v,player)){
  if(shadeConnected(v,v.ghost))idle(v);else{v.ghost.phase='blocked';v.ghost.windup=0;v.ghost.blocked='light';}
  return null;
 }
 const target=v.called?SHADE_DEPARTURE:player;
 if(v.ghost.phase==='windup'){v.ghost.windup=approach(v.ghost.windup,0,dt);if(v.ghost.windup>0)return null;v.ghost.phase='walking';}
 else if(v.ghost.phase==='idle'&&distance(v.ghost,target)>.4&&shadeConnected(v,target)){beginWindup(v);return effect('Bayangan memanjang lebih dulu. Sosok bersiap menyusuri teduh yang tersambung.');}
 if(v.called||v.ghost.phase!=='idle')moveGhost(v,dt,target,canWalk);
 if(v.called&&distance(v.ghost,SHADE_DEPARTURE)<.035){v.ghost.x=SHADE_DEPARTURE.x;v.ghost.z=SHADE_DEPARTURE.z;v.departed=true;idle(v);return effect('Bayangan melewati gerbang tempat 22. Tanda keberangkatan tertinggal pada baki di sisi terang.','departure','Bayangan Melewati Gerbang Penjemputan');}
 if(!v.called&&v.grace===0&&state.difficulty!=='explore'&&distance(v.ghost,player)<.7&&shadeConnected(v,player)){
  state.caught++;v.grace=4;idle(v);return{...effect('Bayangan menyentuh langkahmu. Kamu kembali ke pos terang bersama semua bukti. Putus sambungan teduh sebelum mendekati halaman.'),caught:true,recovery:{...P.recovery},sanityPenalty:state.difficulty==='hard'?8:4};
 }
 return null;
}
export function shadeReport(v:ShadeState):string{return v.reportRead?'HALAMAN PENJEMPUTAN · LAPORAN 07.15\nKarcis dan segel terbukti cocok pada tempat 22. Kanopi membentuk jalan teduh yang tersambung; bayangan berjalan melewati gerbang. Tanda keberangkatan dicatat bersama kartu keluar Rumah Troli. Shift penjemputan selesai.':'Halaman menunggu pembuktian dua tanda, susunan kanopi dan keberangkatan bayangan.';}
export function shadeNextAction(v:ShadeState):ShadeAction{
 if(!v.briefed)return'briefing';if(v.demo!=='done')return'demo';if(!v.ticketRead)return'ticket';if(!v.bookRead)return'book';
 if(!v.identified){for(const id of[1,2,3] as const)if(!v.seen[id-1])return('inspect'+id) as ShadeAction;return'choose1';}
 if(v.departed)return!v.tokenTaken?'token':!v.recorded?'record':!v.exitOpen?'exit':'report';
 if(v.called&&v.ghost.blocked!=='light')return'call';
 if(v.canopies.a.x!==106||v.canopies.a.target!==106||v.canopies.b.x!==106||v.canopies.b.target!==106||!shadeRouteReady(v)||!shadeConnected(v,v.ghost)){
  const key=v.canopies.a.x!==106||v.canopies.a.target!==106?'a':'b',c=v.canopies[key];
  if(c.x!==c.target&&c.target===106)return key==='a'?'inspectA':'inspectB';
  if(c.locked)return key==='a'?'aLock':'bLock';
  return (key+(c.target>106?'Left':'Right')) as ShadeAction;
 }
 if(v.called)return'call';if(!v.canopies.a.locked)return'aLock';if(!v.canopies.b.locked)return'bLock';return'call';
}
export function shadeObjective(v:ShadeState):{title:string;detail:string}{
 if(v.reportRead)return{title:'Bayangan Kedua selesai · 07.15',detail:'Bayangan berangkat melalui teduh. Tanda keberangkatan dan kartu keluar dicatat; bukti dapat dibaca lagi melalui Tas. Jalan pintas kembali ke Rumah Troli.'};
 if(v.demo==='watch')return{title:'Amati bayangan dari tanda terang',detail:'Siluet memanjang sebelum sosok berjalan. Amati tepi teduh dan tempat sosok berhenti; cahaya pagi tetap memutus jalur, senter dan UV membantu melihat.'};
 if(v.called&&!v.departed)return{title:v.ghost.blocked==='light'?'Sambungkan kembali jalan teduh':v.ghost.blocked==='body'?'Lapangkan jalan menuju gerbang':'Tunggu bayangan melewati gerbang',detail:'Tetap di selasar terang. Bila kanopi memutus jalur atau tubuh menghalangi, sosok berhenti dan melanjutkan setelah jalurnya tersedia.'};
 const action=shadeNextAction(v);
 switch(action){
 case'briefing':return{title:'Temukan pos Halaman Penjemputan',detail:'Dari halaman laporan 07.00, ikuti papan HALAMAN PENJEMPUTAN ke selatan dan bawa kartu keluar ke pos kanopi.'};
 case'demo':return{title:'Amati contoh aman dari utara pos',detail:'Tanda pengamatan ada di ambang utara halaman. Sosok merambat melalui teduh dan berhenti di batas cahaya pagi.'};
 case'ticket':return{title:'Baca pola lubang pada karcis',detail:'Karcis berada di meja pos, sisi barat halaman. Pola dibaca dari kiri ke kanan dengan ujung segitiga di atas.'};
 case'book':return{title:'Baca segel tujuan pada buku',detail:'Buku keberangkatan di sebelah karcis menjelaskan bentuk segel shift ini. Cocokkan bersama pola lubang karcis.'};
 case'inspect1':case'inspect2':case'inspect3':return{title:'Periksa baki di tiga tempat penjemputan',detail:'Ikuti selasar terang lalu memutari halaman dari sisi selatan. Periksa pola lubang dan bentuk segel setiap baki.'};
 case'choose1':return{title:'Bandingkan dua tanda dan pilih tujuan',detail:'Buka pencocokan tujuan melalui Tas. Hanya satu baki cocok dengan pola karcis dan bentuk segel sekaligus; panduan tidak memilih jawaban.'};
 case'inspectA':case'inspectB':return{title:'Tunggu kanopi menuju takik II',detail:shadeCanopyReading(v,action==='inspectA'?'a':'b').reason+' Jangan memberi perintah geser lagi sebelum tiba.'};
 case'aLeft':case'aRight':case'bLeft':case'bRight':return{title:'Susun sambungan teduh menuju tujuan',detail:'Geser kanopi A dan B dari engkol di selasar barat. Hubungkan teduh dari pos gelap hingga gerbang tempat yang telah terbukti. Tepi bayangan mengikuti posisi kanopi.'};
 case'aLock':case'bLock':return{title:'Kunci kedua kanopi yang telah diam',detail:'Tunggu gerak selesai lalu pasang kedua pengunci. Jalan terang di sisi barat tetap menjadi tempat kembali.'};
 case'call':return{title:'Panggil penjemputan dari pos',detail:'Tujuan terbukti dan kanopi telah terkunci. Tekan panggilan di pos, lalu amati sosok mengikuti jalur teduh.'};
 case'token':return{title:'Ambil tanda keberangkatan di baki',detail:'Sosok sudah melewati gerbang. Ambil tanda dari baki 22 pada jalur terang di sisi selatan.'};
 case'record':return{title:'Catat tanda bersama kartu keluar',detail:'Kembali ke buku pos gerbang di selasar barat. Kedua dokumen menutup perjalanan penjemputan.'};
 case'exit':return{title:'Buka gerendel halaman laporan',detail:'Pencatatan selesai. Buka pintu di ujung selasar barat untuk mencapai buku laporan.'};
 default:return{title:'Baca laporan 07.15',detail:'Meja laporan berada di halaman setelah pintu pos. Keadaan akhir serta bukti tetap tersimpan setelah Lanjutkan.'};
 }
}
const num=(v:unknown,a:number,b:number)=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b;
export function validShade(v:ShadeState):boolean{
 if(!v||typeof v!=='object'||!v.notes||Object.keys(v.notes).length!==2||!Array.isArray(v.notes.holes)||!Array.isArray(v.notes.seal)||v.notes.holes.length!==3||v.notes.seal.length!==3||![...v.notes.holes,...v.notes.seal].every(x=>typeof x==='boolean')||!v.canopies?.a||!v.canopies?.b||Object.keys(v.canopies).length!==2||!v.ghost||!Array.isArray(v.seen)||v.seen.length!==3)return false;
 if(![v.started,v.briefed,v.cardOwned,v.cardFromBrake,v.ticketRead,v.bookRead,...v.seen,v.called,v.departed,v.tokenTaken,v.recorded,v.exitOpen,v.shortcutOpen,v.reportRead,...Object.values(v.canopies).flatMap(c=>[c.locked,c.blocked])].every(b=>typeof b==='boolean'))return false;
 if(!['new','watch','done'].includes(v.demo)||!['return','setup','forward','done'].includes(v.demoStep)||!num(v.demoClock,0,12)||!num(v.grace,0,4))return false;
 if(v.demo==='new'&&(v.demoClock!==0||v.demoStep!=='setup')||v.demo==='done'&&(v.demoClock!==12||v.demoStep!=='done')||v.demo==='watch'&&(v.demoClock>=12||v.demoStep==='done'))return false;
 for(const c of Object.values(v.canopies))if(!num(c.x,100,112)||!SHADE_CANOPY_STOPS.includes(c.target)||c.locked&&c.x!==c.target||c.blocked&&c.x===c.target)return false;
 const g=v.ghost;if(!num(g.x,98,122)||!num(g.z,84,114)||!num(g.targetX,-1000,1000)||!num(g.targetZ,-1000,1000)||!num(g.windup,0,1.4)||!['idle','windup','walking','blocked'].includes(g.phase)||!['none','light','body'].includes(g.blocked))return false;
 if(g.phase==='windup'&&g.windup===0||g.phase!=='windup'&&g.windup!==0||g.phase==='blocked'&&g.blocked==='none'||g.phase!=='blocked'&&g.blocked!=='none')return false;
 if(v.notes.holes.some((x,i)=>x&&(!v.ticketRead||!v.seen[i]))||v.notes.seal.some((x,i)=>x&&(!v.bookRead||!v.seen[i])))return false;
 if(v.briefed!==v.cardOwned||v.briefed&&!v.started||v.cardFromBrake&&!v.cardOwned||![0,2].includes(v.identified))return false;
 if(v.identified&&(!v.ticketRead||!v.bookRead||!v.seen[1])||v.called&&!v.identified||v.departed&&!v.called||v.tokenTaken&&!v.departed||v.recorded&&(!v.tokenTaken||!v.cardOwned)||v.exitOpen&&!v.recorded||v.reportRead&&!v.exitOpen)return false;
 if(v.departed&&(distance(g,SHADE_DEPARTURE)>EPS||g.phase!=='idle'))return false;
 if(!v.briefed&&(v.demo!=='new'||v.shortcutOpen||v.ticketRead||v.bookRead))return false;
 if(v.demo==='new'&&(distance(g,SHADE_ORIGIN)>EPS||g.phase!=='idle'||v.canopies.a.x!==100||v.canopies.a.target!==100||v.canopies.b.x!==112||v.canopies.b.target!==112||v.canopies.a.locked||v.canopies.b.locked||v.ticketRead||v.bookRead||v.seen.some(Boolean)||v.identified||v.called||v.grace!==0))return false;
 if(v.demo==='watch'&&v.called)return false;
 return true;
}
