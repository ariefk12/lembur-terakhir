import {newSignal,validSignal,signalAreas,signalStations,signalStationFor,operateSignal,signalTarget,type SignalAction} from './signal-case';
import type {HotelEffect,HotelState} from './hotel-case';
type Point={x:number;z:number};
export const dockEntry={x:359,z:627.5,yaw:0};
export const dockAreas={
  ...signalAreas,
  stair:{minX:357,maxX:361,minZ:618,maxZ:626},
  west:{minX:349,maxX:361,minZ:611,maxZ:619},
  water:{minX:354,maxX:369,minZ:607,maxZ:611},
  east:{minX:363.7,maxX:369,minZ:611,maxZ:624},
  path:{minX:365,maxX:368.6,minZ:624,maxZ:644.7},
  foot:{minX:364.5,maxX:368.6,minZ:641.4,maxZ:644.7},
};
const inside=(p:Point,a:typeof dockAreas.west)=>p.x>=a.minX&&p.x<=a.maxX&&p.z>=a.minZ&&p.z<=a.maxZ;
export function dockHeight(p:Point){
  if(inside(p,dockAreas.stair))return -2.4*Math.max(0,(p.z-619)/7);
  if(inside(p,dockAreas.foot))return -2.4;
  if(inside(p,dockAreas.path))return -2.4*Math.min(1,Math.max(0,(p.z-630)/10));
  if(Object.values(dockAreas).some(a=>inside(p,a)))return 0;
  return null;
}
export const dockStations={
  ...signalStations,
  gate:{x:359,z:626,title:'Buka tangga dermaga'},hull:{x:354.7,z:612,title:'Periksa rusuk haluan'},
  board:{x:357,z:611.35,title:'Naik perahu P-03'},post:{x:367.4,z:612.8,title:'Periksa bantalan timur'},
  log:{x:365.0,z:618.2,title:'Baca buku jaga'},photo:{x:367.6,z:618.2,title:'Periksa foto tiang'},
  desk:{x:365.0,z:621.3,title:'Cocokkan sketsa haluan'},shortcut:{x:366.8,z:623.75,title:'Geser grendel jalan pulang'},
};
export type DockStation=keyof typeof dockStations;
export type DockAction=DockStation|SignalAction|'west'|'east'|'stop'|'tie'|'land'|'rotate'|'certify';
export type DockCommand={kind:'dock';action:DockAction};
export const dockDocs={
 hull:'P-03 · Dua rusuk karet pada haluan. Satu rusuk utuh. Rusuk lainnya gompal dekat ujung atas.',
 post:'TIANG TIMUR · Dua alur pada bantalan kapur. Satu alur terputus sebelum ujungnya.',
 log:'23.20 · Bantalan kapur baru, permukaan bersih, dipasang pada tiang timur. Petugas menandatangani lembar pemasangan.',
 photo:'Foto inspeksi · 23.23 · Tiang timur. Dua garis tampak pada kapur, dengan satu celah di bagian atas garis kanan.',
 report:'13.15 · Tiang timur terkena benturan antara 23.20 dan 23.23. Bekas pada bantalan cocok dengan rusuk haluan P-03. Identitas penumpang dan penyebab air naik masih terbuka.',
};
export const newDock=()=>({signal:newSignal(),reference:false,entered:false,shortcut:false,x:357,aboard:false,motion:0,tied:true,apparition:-1,hull:false,post:false,log:false,photo:false,rotation:2,reported:false});
export type DockState=ReturnType<typeof newDock>;
export const dockAvailable=(s:HotelState)=>s.dock.reference||s.screen.reported;
export const boatZ=609.85;
export const berth=(x:number)=>x<=357.28?357:x>=365.72?366:null;
const ready=(v:DockState)=>v.hull&&v.post&&v.log&&v.photo;
export function validDock(v:DockState){
  return !!v&&validSignal(v.signal,v.reported)&&['reference','entered','shortcut','aboard','tied','hull','post','log','photo','reported'].every(k=>typeof v[k as keyof DockState]==='boolean')
    &&Number.isFinite(v.x)&&v.x>=357&&v.x<=366&&[-1,0,1].includes(v.motion)&&(!v.motion||v.aboard&&!v.tied)
    &&(!v.tied||v.x===357||v.x===366)&&(v.aboard||v.tied)
    &&Number.isFinite(v.apparition)&&(v.apparition===-1||v.apparition>=0&&v.apparition<=4)
    &&[0,1,2,3].includes(v.rotation)&&(!v.reported||ready(v)&&v.rotation===0)
    &&(v.entered||(!v.aboard&&!v.shortcut&&!v.hull&&!v.post&&!v.log&&!v.photo&&v.x===357&&v.apparition===-1));
}
export function dockTarget(v:DockState){
  if(!v.entered)return dockStations.gate;
  if(v.aboard&&!v.hull)return v.tied&&v.x===357?{...dockStations.hull,title:'Turun dan periksa haluan P-03'}:{...dockStations.board,x:357,title:berth(v.x)===357?'Tambatkan di pos barat':'Bawa P-03 ke pos barat'};
  if(v.aboard)return {x:v.x,z:boatZ,title:v.tied?'Turun atau tarik tali':berth(v.x)?'Tambatkan cincin':'Tarik tali ke tiang tujuan'};
  if(v.reported)return signalTarget(v.signal);
  if(!v.hull&&v.x===366)return {...dockStations.board,x:v.x,title:'Naik P-03 di timur untuk kembali ke barat'};
  if(!v.hull)return dockStations.hull;
  if(v.x<365.72&&!v.post)return {...dockStations.board,x:v.x};
  if(!v.post)return dockStations.post;
  if(!v.log)return dockStations.log;
  if(!v.photo)return dockStations.photo;
  return dockStations.desk;
}
export function dockObjective(v:DockState){
  if(v.reported){
    if(v.signal.filed)return {title:'Lampiran Pos Sinyal selesai',detail:'Foto 23.22 dan lampiran garis pandang tersimpan di Tas.'};
    return {title:signalTarget(v.signal).title,detail:v.signal.entered?signalTarget(v.signal).title:'Laporan 13.15 selesai. Pintu samping rumah jaga menuju Pos Sinyal.'};
  }
  if(v.entered&&!v.hull&&(v.aboard||v.x===366))return {title:dockTarget(v).title,detail:dockTarget(v).title};
  return {title:dockTarget(v).title,detail:!v.entered?'Susuri sisi saluran buang ke tangga di ujung galeri.':v.aboard?'Tarik tali ke timur atau barat. Hentikan perahu atau tambatkan saat cincin sejajar.':!v.hull?'Periksa dua rusuk pada haluan perahu di pos barat.':!v.post?'Naiki P-03 dan seberangi bak menuju tiang timur.':'Bawa pengamatan tiang, buku dan foto ke meja rumah jaga.'};
}
export function dockTick(v:DockState,dt:number){
  if(!v.entered||dt<=0)return;
  if(v.motion){v.x=Math.max(357,Math.min(366,v.x+v.motion*dt*1.5));if(v.x===357||v.x===366)v.motion=0;}
  if(v.x<365&&v.aboard)v.apparition=-1;
  if(v.apparition>=0)v.apparition=Math.min(4,v.apparition+dt);
}
export function dockAction(s:HotelState,op:DockAction,p?:Point):HotelEffect{
  const v=s.dock,ok=(message='')=>({ok:true,message}),fail=(message:string)=>({ok:false,message});
  if(!p||!dockAvailable(s)||(!v.entered&&op!=='gate'))return fail('Baca laporan 13.00 lalu buka tangga dermaga.');
  const riding=['west','east','stop','tie','land'].includes(op);
  const signalStation=signalStationFor(op);
  const station=signalStation??(op==='rotate'||op==='certify'?'desk':op as DockStation);
  const at=op==='board'?{x:v.x,z:611.35}:dockStations[station];
  if(riding?!v.aboard:(!at||v.aboard||Math.hypot(p.x-at.x,p.z-at.z)>2.45))return fail('Dekati tempat pemeriksaan.');
  s.focus='dock';
  if(signalStation)return operateSignal(v.signal,op as SignalAction,v.reported);
  switch(op){
    case 'gate':v.entered=true;return ok('Tangga terbuka. Pos barat berada di atas.');
    case 'shortcut':if(p.z>624.1)return fail('Grendel berada di rumah jaga.');v.shortcut=true;return ok('Jalan pulang ke bilik pengangkat terbuka.');
    case 'board':v.aboard=true;return ok('Pegang tali pemandu.');
    case 'west':case 'east':v.motion=op==='east'?1:-1;v.tied=false;return ok();
    case 'stop':v.motion=0;return ok();
    case 'tie':{const end=berth(v.x);if(end===null)return fail('Cincin belum sejajar dengan tiang.');if(!v.tied&&end===366&&v.apparition===-1)v.apparition=0;v.x=end;v.motion=0;v.tied=true;return ok('Cincin tertambat.');}
    case 'land':if(!v.tied)return fail('Tambatkan cincin dahulu.');v.aboard=false;return ok('Kembali di titian.');
    case 'hull':case 'post':case 'log':case 'photo':
      if(op==='hull'&&v.x!==357)return fail('Bawa perahu ke pos barat untuk memeriksa haluan.');
      if(v[op])return ok();v[op]=true;return {ok:true,message:'',evidence:{id:'dock62_'+op,title:dockStations[op].title,note:dockDocs[op]}};
    case 'desk':return ok();
    case 'rotate':if(!v.reported)v.rotation=(v.rotation+1)%4;return ok();
    case 'certify':
      if(v.reported)return ok();
      if(!ready(v))return fail('Periksa haluan, tiang timur, buku jaga dan foto.');
      if(v.rotation!==0)return fail('Celah sketsa belum menimpa celah foto. Putar lagi.');
      v.reported=true;return {ok:true,message:'',evidence:{id:'dock62_report',title:'Laporan dermaga 13.15',note:dockDocs.report}};
  }
  return fail('Aksi dermaga tidak tersedia.');
}
