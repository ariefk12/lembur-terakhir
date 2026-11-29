import type {HotelEffect,HotelState} from './hotel-case';

export const patrolAreas={
  post:{minX:370,maxX:391,minZ:645,maxZ:653},
  yard:{minX:370,maxX:391,minZ:653,maxZ:666},
};
export const patrolEntry={x:375,z:643.45,yaw:Math.PI};
export const patrolStations={
  door:{x:375,z:645,title:'Buka pintu Halaman Ronda'},
  hook:{x:376.9,z:649.8,title:'Gantungan jam ronda'},
  pump:{x:373.45,z:659.4,title:'Stempel Gardu Pompa'},
  loading:{x:387.55,z:659.4,title:'Stempel Gardu Muat'},
  pocket:{x:379.85,z:651.15,title:'Periksa saku jas hujan'},
  desk:{x:383.8,z:649.4,title:'Bandingkan cakram ronda'},
  latch:{x:387,z:645.6,title:'Geser grendel ke loket kunci'},
};
export type Guardhouse='pump'|'loading';
export const guardNames={pump:'Gardu Pompa',loading:'Gardu Muat'};
export const markNames={P:'Lingkar ganda',M:'Tiga garis'};
export const archivedMarks=[{time:'22.56',mark:'M'},{time:'23.18',mark:'P'},{time:'23.34',mark:'M'}] as const;
export const coatSeconds=6;
export const patrolReport='12.30 · Cakram ronda shift malam Darman mencatat cap lingkar ganda Gardu Pompa pukul 23.18. Jam dicap sesudah B-42 kembali pukul 23.10 dan sebelum B-17 kembali pukul 23.26. Identitas pembawa jam dan pemegang kunci utama saat itu masih terbuka.';
export function newPatrol(){return {reference:false,entered:false,shortcut:false,clock:'hook' as 'hook'|'hand'|Guardhouse,discs:[] as string[],opposite:'' as ''|Guardhouse,arrival:-1,archive:false,opened:false,station:'',time:'',shift:'',reported:false};}
export type PatrolState=ReturnType<typeof newPatrol>;
export type PatrolStation=keyof typeof patrolStations;
export type PatrolAction=PatrolStation|'take'|'return'|'fresh'|'choosePump'|'chooseLoading'|'t10'|'t18'|'t26'|'night'|'day'|'certify';
export type PatrolCommand={kind:'patrol';action:PatrolAction};
export const patrolAvailable=(s:HotelState)=>s.patrol.reference||s.keyroom.reported;
export const hasMark=(p:PatrolState,mark:'P'|'M')=>p.discs.some(d=>d.includes(mark));
const both=(p:PatrolState)=>hasMark(p,'P')&&hasMark(p,'M');
const matched=(p:PatrolState)=>p.station==='pump'&&p.time==='23.18'&&p.shift==='malam';
export function validPatrol(p:PatrolState){
  return !!p&&['reference','entered','shortcut','archive','opened','reported'].every(k=>typeof p[k as keyof PatrolState]==='boolean')
    &&['hand','hook','pump','loading'].includes(p.clock)&&Array.isArray(p.discs)
    &&p.discs.every((d,i)=>typeof d==='string'&&/^[PM]{0,12}$/.test(d)&&(i===p.discs.length-1||d.length===12))
    &&['','pump','loading'].includes(p.opposite)&&Number.isFinite(p.arrival)&&(p.arrival===-1||p.arrival>=0&&p.arrival<=coatSeconds)
    &&(p.clock==='hook'||p.discs.length>0)&&(p.arrival<0||p.clock==='hook'&&!!p.opposite)
    &&(!p.opposite||p.discs.some(d=>d.length>0))&&(!p.archive||p.discs.some(d=>d.length>0))
    &&(!p.opened||p.archive&&p.arrival===coatSeconds)
    &&['','pump','loading'].includes(p.station)&&['','23.10','23.18','23.26'].includes(p.time)&&['','malam','pagi'].includes(p.shift)
    &&(!p.reported||p.archive&&both(p)&&matched(p))
    &&(p.entered||!(p.discs.length||p.shortcut||p.station||p.time||p.shift));
}
export function patrolClockHint(p:PatrolState){
  if(p.clock==='pump'||p.clock==='loading')return 'Jam di '+guardNames[p.clock]+' · tarik tuas.';
  if(p.clock==='hand')return p.discs[p.discs.length-1]?.length===12?'Jam di tangan · ganti cakram di pos.':'Jam di tangan · pasang pada dudukan gardu.';
  if(p.arrival>=0&&!p.opened)return 'Jam di gantungan · lihat jas di pos.';
  return 'Jam di gantungan pos · ambil di kait.';
}
export function patrolClockRecord(p:PatrolState){
  const latest=p.discs.slice().reverse().find(d=>d.length);
  const mark=latest?.slice(-1);
  return patrolClockHint(p)+' Cap terakhir · '+(mark?guardNames[mark==='P'?'pump':'loading']:'belum ada')+'. '+(p.discs.length?(12-p.discs[p.discs.length-1].length)+' tempat tersisa pada cakram.':'Cakram belum terpasang.');
}
export function patrolStationFor(op:PatrolAction):PatrolStation{
  if(op in patrolStations)return op as PatrolStation;
  return op==='take'||op==='fresh'||op==='return'?'hook':'desk';
}
export function patrolNext(p:PatrolState):PatrolStation{
  if(!p.entered)return 'door';
  if(p.reported)return 'desk';
  if(p.arrival>=0&&!p.opened)return 'pocket';
  if(p.clock==='pump'||p.clock==='loading')return p.clock;
  if(p.archive&&both(p))return 'desk';
  if(p.clock==='hook')return 'hook';
  if(p.discs[p.discs.length-1]?.length===12&&!both(p))return 'hook';
  if(!hasMark(p,'P'))return 'pump';
  return hasMark(p,'M')?'hook':'loading';
}
export function patrolObjective(p:PatrolState){
  if(p.reported)return {title:'Cap di Gardu Kosong selesai · 12.30',detail:'Baca laporan ronda dan kedua carik pada Tas.'};
  if(p.clock==='hand'&&!p.discs.some(d=>d.length))return {title:'Coba gardu pilihanmu',detail:'Ikuti pipa di barat atau kanopi troli di timur. Pasang jam dan tarik tuas.'};
  const id=patrolNext(p);
  const hints={door:'Di Ruang Gantungan, cari pintu belakang menuju pos jaga.',hook:p.clock==='hook'?'Ambil jam dan pasang cakram latihan di pos.':p.discs[p.discs.length-1]?.length===12&&!both(p)?'Cakram penuh. Pasang cakram latihan baru di gantungan pos.':'Kembalikan jam ke gantungan dan lihat siapa yang menyusul.',pump:'Cari pipa besar di sisi barat. Pasang jam ke dudukan lalu tarik tuas.',loading:'Cari kanopi seng dan troli di sisi timur. Pasang jam lalu tarik tuas.',pocket:p.arrival<coatSeconds?'Tunggu di pos. Perhatikan jas dan lentera yang mendekat.':'Di gantungan sebelah jam, periksa amplop di saku jas.',desk:'Cocokkan bentuk cap, waktu, shift dan dua carik dari loket.',latch:'Buka pintasan dari sisi halaman.'};
  return {title:patrolStations[id].title,detail:hints[id]};
}
export function patrolAction(s:HotelState,op:PatrolAction,pos?:{x:number;z:number;y?:number}):HotelEffect{
  const p=s.patrol,id=patrolStationFor(op),at=patrolStations[id];
  const ok=(message='')=>({ok:true,message}),fail=(message:string)=>({ok:false,message});
  const found=(id:string,title:string,note:string)=>({ok:true,message:note,evidence:{id:'patrol59_'+id,title,note}});
  if(!patrolAvailable(s))return fail('Baca laporan loket kunci 12.15 dahulu.');
  if(!pos||Math.abs(pos.y??0)>.85||Math.hypot(pos.x-at.x,pos.z-at.z)>2.45)return fail('Dekati '+at.title.toLowerCase()+'.');
  if(id!=='door'&&!p.entered)return fail('Masuk melalui pintu belakang Ruang Gantungan.');
  s.focus='patrol';
  const current=p.discs.length-1;
  switch(op){
    case 'door':p.entered=true;return ok('Halaman terbuka. Jam ronda tergantung di pos jaga.');
    case 'latch':if(pos.z<645.3)return fail('Geser grendel dari dalam halaman.');p.shortcut=true;return ok('Pintasan terbuka ke Loket Kunci Malam.');
    case 'desk':case 'hook':return ok();
    case 'take':
      if(p.arrival>=0&&!p.opened)return fail('Tunggu penunggu selesai absen, lalu periksa saku jas.');
      if(p.clock!=='hook')return fail('Jam sudah diambil.');
      if(!p.discs.length)p.discs.push('');
      p.clock='hand';p.arrival=-1;p.opposite='';p.opened=false;return ok('Jam dan cakram latihan siap dibawa.');
    case 'fresh':
      if(p.clock!=='hand'||p.discs[current]?.length!==12)return fail('Ganti cakram penuh saat memegang jam di pos.');
      p.discs.push('');return ok('Cakram baru terpasang. Cakram penuh tersimpan di Tas.');
    case 'pump':case 'loading':{
      if(p.clock==='hook')return fail('Ambil jam dari gantungan pos dahulu.');
      if(p.clock!=='hand'&&p.clock!==op)return fail('Jam masih terpasang di '+guardNames[p.clock]+'.');
      if(p.discs[current].length===12)return fail('Cakram penuh. Pasang cakram baru di pos.');
      if(p.clock=== 'hand'){p.clock=op;return ok('Jam masuk dudukan. Tarik tuas untuk mencetak satu cap.');}
      p.discs[current]+=op==='pump'?'P':'M';p.opposite=op==='pump'?'loading':'pump';p.clock='hand';
      return ok('Cap tercetak. Jam kembali ke tanganmu.');
    }
    case 'return':
      if(p.clock!=='hand'||!p.opposite)return fail('Ambil jam dan cetak sedikitnya satu cap sebelum mengembalikannya.');
      p.clock='hook';p.arrival=0;p.opened=false;return ok('Jam tergantung. Lentera bergerak menuju pos.');
    case 'pocket':
      if(p.arrival!==coatSeconds)return fail(p.arrival<0?'Gantungan jas masih kosong.':'Juru ronda sedang mendekat.');
      p.opened=true;if(p.archive)return ok();p.archive=true;return found('disc','Cakram arsip jam ronda','Amplop loket K · jam R-03 · shift malam Darman. Tiga bekas cap tersimpan di cakram.');
  }
  if(p.reported)return ok();
  if(op==='certify'){
    if(!p.archive||!both(p)||!(s.keyroom.first&&s.keyroom.second||p.reference))return fail('Bawa cakram arsip, cap dari kedua gardu dan dua carik pengembalian.');
    if(!matched(p))return fail('Bandingkan bentuk cap yang jatuh di antara kedua jam pengembalian dan baca label shift.');
    p.reported=true;return found('report','Laporan 12.30 · Cap di Gardu Kosong',patrolReport);
  }
  if(op==='choosePump'||op==='chooseLoading')p.station=op==='choosePump'?'pump':'loading';
  else if(op==='night'||op==='day')p.shift=op==='night'?'malam':'pagi';
  else if(op==='t10'||op==='t18'||op==='t26')p.time='23.'+op.slice(1);
  return ok();
}
