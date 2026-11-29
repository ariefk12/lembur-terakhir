import type {HotelState,HotelEffect} from './hotel-case';

export const screenArea={minX:348,maxX:364.5,minZ:626,maxZ:646};
export const screenFloor=-2.4;
export const screenEntry={x:351.85,z:647.55,yaw:0};
export const screenStations={
  door:{x:351.85,z:646.12,title:'Buka Pintu Bawah'},
  lever:{x:353.8,z:640.0,title:'Atur tuas arus'},
  cast:{x:355.98,z:640.0,title:'Lepas daun gabus'},
  flip:{x:351.45,z:639.9,title:'Balik bingkai latihan'},
  samples:{x:350.25,z:638.6,title:'Periksa tangkapan'},
  rim:{x:354.5,z:629.68,title:'Baca panah bingkai S-02'},
  seam:{x:354.5,z:631.12,title:'Periksa kantong S-02'},
  drawer:{x:362.15,z:643.8,title:'Periksa laci kartu'},
  desk:{x:349.75,z:630.7,title:'Susun laporan galeri'},
  shortcut:{x:360.22,z:645.7,title:'Geser grendel ke ruang ukur'},
};
export type ScreenStation=keyof typeof screenStations;
export type Flow='room'|'drain'|'off';
export type ScreenAction=ScreenStation|'fromRoom'|'fromDrain'|'stop'|'idOriginal'|'idTest'|'crossSeam'|'straightSeam'|'towardRoom'|'towardDrain'|'certify';
export type ScreenCommand={kind:'screen';action:ScreenAction};
export const installCard='S-02 · Galeri Pintu Bawah · Shift malam. 23.19 — kedua kantong diperiksa kosong dan penutup disegel. 23.24 — bingkai diangkat. Segel penutup masih utuh.';
export const frameArrow='Bingkai asli S-02 masih terpasang pada dudukan pengangkat. Anak panah timbul menunjuk ke pelat RUANG UKUR. Bukaan kantong jahitan silang menghadap SALURAN BUANG.';
export const frameCatch='Segel S-02 utuh. Di sisi jahitan silang, sehelai daun terjepit di dalam kantong. Kantong jahitan lurus kosong.';
export const screenReport='13.00 · Daun pada kantong jahitan silang S-02 menunjukkan bahwa antara 23.19 dan 23.24 air setidaknya sekali mengalir dari saluran buang menuju ruang ukur. Penyebab air naik dan menit persis aliran itu masih terbuka.';
export function newScreen(){return {reference:false,entered:false,shortcut:false,flow:'off' as Flow,leaf:'off' as Flow,progress:0,straight:0,cross:0,flipped:false,ghost:false,coil:-1,drawerOpen:false,card:false,rim:false,seam:false,meter:'',stitch:'',direction:'',reported:false};}
export type ScreenState=ReturnType<typeof newScreen>;
export const screenAvailable=(s:HotelState)=>s.screen.reference||s.gauge.reported;
export const screenInside=(p:{x:number;z:number})=>p.x>=screenArea.minX&&p.x<=screenArea.maxX&&p.z>=screenArea.minZ&&p.z<646;
const correct=(v:ScreenState)=>v.meter==='S-02'&&v.stitch==='cross'&&v.direction==='room';
const samples=(v:ScreenState)=>v.straight>0&&v.cross>0;
const evidenceReady=(v:ScreenState)=>samples(v)&&v.card&&v.rim&&v.seam;
export function validScreen(v:ScreenState){
  return !!v&&['reference','entered','shortcut','flipped','ghost','drawerOpen','card','rim','seam','reported'].every(k=>typeof v[k as keyof ScreenState]==='boolean')
    &&[v.flow,v.leaf].every(k=>['room','drain','off'].includes(k))&&Number.isFinite(v.progress)&&v.progress>=0&&v.progress<1&&(v.leaf!=='off'||v.progress===0)
    &&[v.straight,v.cross].every(n=>Number.isSafeInteger(n)&&n>=0)&&(!v.flipped||v.flow==='off')&&(!v.cross||v.ghost)
    &&Number.isFinite(v.coil)&&(v.coil===-1||v.coil>=0&&v.coil<=3&&v.ghost)&&(!v.drawerOpen||v.ghost)&&(!v.card||v.drawerOpen)
    &&['','S-02','T-01'].includes(v.meter)&&['','straight','cross'].includes(v.stitch)&&['','room','drain'].includes(v.direction)
    &&(!v.reported||evidenceReady(v)&&correct(v))&&(v.entered||!(v.shortcut||v.flow!=='off'||v.leaf!=='off'||v.straight||v.flipped||v.ghost||v.rim||v.seam||v.meter||v.stitch||v.direction));
}
export function screenNext(v:ScreenState):ScreenStation{
  if(!v.entered)return 'door';
  if(!samples(v)){
    if(v.leaf!=='off')return v.flow===v.leaf?'cast':'lever';
    if(v.flow==='off'||v.flow==='room'&&v.straight||v.flow==='drain'&&v.cross)return 'lever';
    return 'cast';
  }
  if(!v.card)return 'drawer';
  if(!v.rim)return 'rim';
  if(!v.seam)return 'seam';
  return 'desk';
}
export function screenObjective(v:ScreenState){
  const station=screenNext(v);
  const details={door:'Cari pintu besi di samping mistar PB-02.',lever:v.leaf!=='off'?'Lanjutkan aliran dari sisi daun untuk menyelesaikan lintasannya.':v.cross?'Coba aliran dari ruang ukur.':v.straight?'Coba aliran balik dari saluran buang.':'Pilih sisi asal air di tuas talang.',cast:v.leaf!=='off'?'Perhatikan daun mendekati mulut kantong.':'Lepaskan daun di mulut talang yang menerima air.',drawer:'Ikuti tali basah di bawah kisi sampai ke bilik pengangkat.',rim:'Baca anak panah pada sisi depan bingkai di ujung galeri.',seam:'Kelilingi dudukan S-02 dan periksa jahitan dari sisi seberang.',desk:'Bandingkan hasil percobaan, bingkai asli dan jam pada kartu.'};
  return v.reported?{title:'Daun yang Kembali ke Hulu selesai · 13.00',detail:'Buka kembali kedua laporan pada urutan kejadian P-08.'}:{title:v.leaf!=='off'&&station==='lever'?'Lanjutkan arus dari '+(v.leaf==='drain'?'saluran buang':'ruang ukur'):v.leaf!=='off'&&station==='cast'?'Amati daun di talang':screenStations[station].title,detail:details[station as keyof typeof details]};
}
// Park a reversed floating leaf at its feed rack. Restoring the flow carries that same leaf to the net.
export function tickScreen(v:ScreenState,dt:number,player:{x:number;z:number}){
  if(!v.entered||!Number.isFinite(dt)||dt<=0)return false;
  let changed=false;
  if(v.leaf!=='off'&&v.flow!=='off'){
    v.progress=Math.max(0,v.progress+dt*(v.flow===v.leaf?1:-1)/5);
    if(v.progress>=1){if(v.leaf==='room')v.straight++;else v.cross++;v.leaf='off';v.progress=0;changed=true;}
  }
  if(v.ghost&&v.coil===-1&&screenInside(player)&&player.x>359&&player.z>640.55&&player.z<646){v.coil=0;changed=true;}
  if(v.coil>=0&&v.coil<3){
    v.coil=Math.min(3,v.coil+dt);
    if(v.coil===3){v.drawerOpen=true;changed=true;}
  }
  return changed;
}
export function screenStationFor(op:ScreenAction):ScreenStation{
  if(Object.prototype.hasOwnProperty.call(screenStations,op))return op as ScreenStation;
  return op==='fromRoom'||op==='fromDrain'||op==='stop'?'lever':'desk';
}
export function screenAction(s:HotelState,op:ScreenAction,pos?:{x:number;z:number;y?:number}):HotelEffect{
  const v=s.screen,id=screenStationFor(op),at=screenStations[id];
  const ok=(message='')=>({ok:true,message}),fail=(message:string)=>({ok:false,message});
  const found=(key:string,title:string,note:string)=>({ok:true,message:note,evidence:{id:'screen61_'+key,title,note}});
  if(!screenAvailable(s))return fail('Baca laporan Pintu Bawah 12.45 dahulu.');
  if(!pos||Math.hypot(pos.x-at.x,pos.z-at.z)>2.45||Math.abs((pos.y??0)-screenFloor)>.8)return fail('Dekati '+at.title.toLowerCase()+'.');
  if(id!=='door'&&!v.entered)return fail('Masuk lewat kusen Pintu Bawah.');
  s.focus='screen';
  switch(op){
    case 'door':v.entered=true;return ok('Pintu terbuka. Ikuti lantai kisi ke talang uji.');
    case 'shortcut':if(pos.z>645.75)return fail('Grendel berada di dalam bilik.');v.shortcut=true;return ok('Jalan pendek ke meja inspeksi terbuka.');
    case 'samples':case 'lever':case 'desk':return ok();
    case 'fromRoom':case 'fromDrain':v.flow=op==='fromRoom'?'room':'drain';v.flipped=false;return ok(v.flow==='room'?'Air mengalir dari ruang ukur.':'Air mengalir dari saluran buang.');
    case 'stop':v.flow='off';return ok('Air berhenti.');
    case 'cast':
      if(v.flow==='off')return fail('Atur arah aliran di tuas dahulu.');
      if(v.leaf!=='off')return fail('Masih ada daun di talang.');
      v.leaf=v.flow;v.progress=0;
      if(v.flow==='drain'){const first=!v.ghost;v.ghost=true;if(v.coil===3)v.coil=-1;if(first)return ok('Jala menegang di bawah kisi, di ujung saluran buang.');}
      return ok('Daun gabus terlepas.');
    case 'flip':
      if(v.flow!=='off')return fail('Hentikan air sebelum membalik bingkai.');
      v.flipped=!v.flipped;return ok(v.flipped?'Bingkai dibalik.':'Bingkai kembali tegak.');
    case 'rim':if(pos.z>630.45)return fail('Lihat dari sisi anak panah.');if(v.rim)return ok();v.rim=true;return found('arrow','Orientasi bingkai S-02',frameArrow);
    case 'seam':if(pos.z<630.6)return fail('Periksa dari sisi kantong.');if(v.seam)return ok();v.seam=true;return found('catch','Daun pada saringan S-02',frameCatch);
    case 'drawer':if(!v.drawerOpen)return fail(v.ghost?'Perhatikan tali dan tunggu laci terbuka.':'Tali pengangkat masih kendur.');if(v.card)return ok();v.card=true;return found('card','Kartu pemasangan S-02',installCard);
  }
  if(v.reported)return ok();
  switch(op){
    case 'idOriginal':case 'idTest':v.meter=op==='idOriginal'?'S-02':'T-01';break;
    case 'crossSeam':case 'straightSeam':v.stitch=op==='crossSeam'?'cross':'straight';break;
    case 'towardRoom':case 'towardDrain':v.direction=op==='towardRoom'?'room':'drain';break;
    case 'certify':
      if(!evidenceReady(v))return fail('Kumpulkan dua contoh aliran, kedua sisi bingkai S-02 dan kartu pemasangan.');
      if(!correct(v))return fail('Bandingkan jahitan yang menangkap daun dengan sisi asal air saat percobaan.');
      v.reported=true;return found('report','Laporan 13.00 · Daun yang Kembali ke Hulu',screenReport);
  }
  return ok();
}
