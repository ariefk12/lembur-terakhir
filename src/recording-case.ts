import type { HotelEffect, HotelState } from './hotel-case';

export const RECORDING_AREA = {minX:304,maxX:340,minZ:548,maxZ:572};
export const RECORDING_ENTRY = {x:306.35,z:575.7,yaw:-.9};
export const RECORDING_DOOR = {x:306.4,z:572};
export const RECORDING_SHORTCUT = {x:333,z:572};
export const RECORDING_SAFE = {x:314.7,z:565.3,yaw:0};
export const recordingStations = {
  manifest:{x:307.8,z:574.55,title:'Baca daftar rekaman S-4'},
  deck:{x:310.5,z:567.3,title:'Buka dua rekaman pukul 10.08'},
  monitor:{x:314.7,z:563.6,title:'Aktifkan pantauan lorong'},
  desk:{x:332.7,z:559.4,title:'Baca slip di meja pengalihan'},
  latch:{x:333,z:570.3,title:'Buka grendel ke Sayap Renovasi'},
} as const;
export type RecordingStation = keyof typeof recordingStations;
export type Channel = 'A'|'B';
export type RecordingStep = `back${Channel}`|`next${Channel}`;
export type RecordingAction = RecordingStation | RecordingStep | 'sync' | 'label'
  | 'answer17' | 'answer43' | 'answer82' | 'report';
export type RecordingCommand = {kind:'recording'; action:RecordingAction};
export const clips = {
  A:{name:'Pintu S-4',first:0,lamp:5,last:19},
  B:{name:'Meja pengalihan',first:0,lamp:8,last:22},
} as const;
export const clockSeparation = clips.B.lamp-clips.A.lamp;
export const SHIPMENT_BOX = 'K-43';
const labelWindow = {first:7,last:10};
export const lightAt = (channel:Channel, frame:number) => frame===clips[channel].lamp;
export const moment = (channel:Channel, frame:number) => frame-clips[channel].lamp;
export const labelVisible = (channel:Channel,frame:number) =>
  channel==='B' && moment(channel,frame)>=labelWindow.first && moment(channel,frame)<=labelWindow.last;

export interface RecordingState {
  started:boolean; listed:boolean; monitored:boolean;
  a:number; b:number; synced:boolean; label:boolean;
  slips:boolean; shortcut:boolean; matched:boolean; reported:boolean;
}
export function newRecording():RecordingState {
  return {started:false,listed:false,monitored:false,a:0,b:0,synced:false,label:false,
    slips:false,shortcut:false,matched:false,reported:false};
}
export function validRecording(raw:unknown):raw is RecordingState {
  if(!raw||typeof raw!=='object')return false;
  const r=raw as RecordingState;
  return (['started','listed','monitored','synced','label','slips','shortcut','matched','reported'] as const).every(k=>typeof r[k]==='boolean')
    && Number.isInteger(r.a)&&r.a>=0&&r.a<=clips.A.last && Number.isInteger(r.b)&&r.b>=0&&r.b<=clips.B.last
    && (!r.listed||r.started) && (!(r.a||r.b||r.monitored||r.slips||r.shortcut||r.synced)||r.listed)
    && (!r.synced||r.b===r.a+clockSeparation) && (!r.label||r.synced)
    && (!r.matched||r.label&&r.slips) && (!r.reported||r.matched);
}
export const recordingAvailable = (s:HotelState) => s.recording.started || s.renovation.reported;
export const manifestNote = 'Daftar pukul 10.08 · Kamera A menghadap pintu S-4. Kamera B menghadap meja pengalihan. Jam alat sempat diatur ulang. Gunakan lampu pintu yang sama di kedua gambar untuk menyetarakan rekaman.';
export const monitorNote = 'Pantauan lorong berbeda dari rekaman 10.08. Saat Penjaga tampak di layar, tunggu dari bilik. Ia segera muncul di lorong antara pintu bilik dan meja pengalihan.';
export const labelNote = 'Rekaman 10.08 · Kotak bersegel '+SHIPMENT_BOX+' keluar dari S-4, lalu labelnya terbaca ketika diletakkan di meja pengalihan.';
export const slips = [
  {no:'17',code:'K-17',item:'Perlengkapan perawatan',dest:'Lemari Perkakas Pusat'},
  {no:'43',code:SHIPMENT_BOX,item:'Bundel absensi asli shift Darman',dest:'Gudang Berita Acara'},
  {no:'82',code:'K-82',item:'Baki stempel pengganti',dest:'Kantor Persediaan'},
] as const;
const slipNote=slips.map(s=>s.code+' · '+s.item+' · '+s.dest).join(' / ');
export const recordingReport = '10.45 · Dua sudut rekaman 10.08 menelusuri kotak bersegel K-43 dari S-4 ke meja pengalihan. Slip K-43 mencatat bundel absensi asli shift Darman dikirim ke Gudang Berita Acara. Salinan 061 tercatat sebagai titipan di S-4 pada laporan 10.30.';
export function nextRecording(r:RecordingState):RecordingStation {
  if(!r.listed)return 'manifest';
  if(!r.label)return 'deck';
  if(!r.monitored&&!r.slips)return 'monitor';
  return 'desk';
}
export function recordingObjective(r:RecordingState) {
  if(r.reported)return {title:'Sudut yang Hilang selesai · 10.45',detail:r.shortcut?'Rekaman 10.08 dan laporan 10.45 tersedia di Tas. Pintas ke Sayap Renovasi terbuka.':'Rekaman 10.08 dan laporan 10.45 tersedia di Tas. Dekati grendel dekat meja untuk membuka pintas.'};
  const title=recordingStations[nextRecording(r)].title;
  if(!r.listed)return {title,detail:'Lihat daftar kamera di ujung ruang simpan S-4 setelah laporan 10.30.'};
  if(!r.synced)return {title,detail:'Temukan satu nyala lampu pintu pada masing-masing kamera lalu sejajarkan waktunya.'};
  if(!r.label)return {title,detail:'Majukan rekaman bersama dan catat label kotak saat terlihat di Kamera B.'};
  if(!r.monitored&&!r.slips)return {title,detail:'Baca pantauan di bilik untuk melihat tanda sebelum Penjaga menyeberang.'};
  return {title,detail:r.matched?'Catat laporan 10.45 di meja.':'Ikuti lorong menuju meja pengalihan dan cocokkan label dengan slip fisik.'};
}
export const isRecordingStep=(op:RecordingAction):op is RecordingStep=>/^(back|next)[AB]$/.test(op);
export function recordingAction(s:HotelState, op:RecordingAction, p?:{x:number;z:number;y?:number}):HotelEffect {
  const r=s.recording;
  const atDeck=isRecordingStep(op)||op==='label'||op==='sync';
  const atDesk=op.startsWith('answer')||op==='report';
  const target=recordingStations[atDeck?'deck':atDesk?'desk':op as RecordingStation];
  const reject=(message:string)=>({ok:false,message});
  const ok=(message=''):HotelEffect=>({ok:true,message});
  const evidence=(id:string,title:string,note:string):HotelEffect=>({ok:true,message:note,evidence:{id:'recording52_'+id,title,note}});
  if(!p||!target||Math.abs(p.y??0)>.85||Math.hypot(p.x-target.x,p.z-target.z)>2.45)
    return reject('Dekati '+(target?.title.toLowerCase()??'perangkat rekaman')+'.');
  if(!recordingAvailable(s))return reject('Baca laporan 10.30 di meja ruang simpan dahulu.');
  if(op==='manifest'){
    r.started=r.listed=true;s.focus='recording';
    return evidence('manifest','Daftar rekaman keamanan',manifestNote);
  }
  if(!r.listed)return reject('Baca daftar rekaman di ujung S-4 dahulu.');
  if(isRecordingStep(op)){
    const key=op.endsWith('A')?'a':'b', delta=op.startsWith('back')?-1:1;
    const step=(n:number,max:number)=>Math.min(max,Math.max(0,n+delta));
    if(r.synced){r.a=step(r.a,clips.A.last);r.b=r.a+clockSeparation;}
    else if(key==='a')r.a=step(r.a,clips.A.last);
    else r.b=step(r.b,clips.B.last);
    return ok();
  }
  switch(op){
    case 'deck':return ok();
    case 'sync':
      if(r.synced)return ok('Kedua rekaman sudah sejajar.');
      if(!lightAt('A',r.a)||!lightAt('B',r.b))return reject('Kejadiannya belum sejajar. Cari lampu pintu yang menyala di kedua kamera.');
      r.synced=true;
      return ok('Waktu kedua rekaman sejajar. Kedua bingkai kini bergerak bersama.');
    case 'label':
      if(!r.synced||!labelVisible('B',r.b))return reject('Sejajarkan rekaman dan periksa kotak saat label menghadap Kamera B.');
      r.label=true;return evidence('label','Label kotak · Rekaman 10.08',labelNote);
    case 'monitor':
      r.monitored=true;return ok(monitorNote);
    case 'desk':
      r.slips=true;return evidence('slips','Slip pengalihan fisik',slipNote);
    case 'latch':
      if(p.z>=571.6)return reject('Grendel hanya dapat dibuka dari dalam Pos Rekaman.');
      r.shortcut=true;return ok('Pintas dari Pos Rekaman ke Sayap Renovasi terbuka.');
    case 'answer17':case 'answer43':case 'answer82':
      if(!r.label||!r.slips)return reject('Catat label dari rekaman dan baca slip di meja.');
      if(op!=='answer43')return reject('Nomor slip itu berbeda dari label di Kamera B. Periksa lagi kedua sumber.');
      r.matched=true;return ok('Label dan slip cocok. Laporan siap dicatat.');
    case 'report':
      if(!r.matched)return reject('Cocokkan label kotak dan slip pengalihan lebih dahulu.');
      r.reported=true;return evidence('report','Laporan 10.45 · Sudut yang Hilang',recordingReport);
  }
  return reject('Pilih tindakan yang tersedia.');
}

export const MONITOR_PERIOD=19;
export const GUARD_X=322;
export function monitorPhase(t:number){
  const now=t%MONITOR_PERIOD;
  const z=(time:number)=>564-Math.max(0,Math.min(1,(time-8)/6))*10;
  return {warning:now>=5&&now<8,crossing:now>=8&&now<14,z:z(now),forecastZ:z(now+3)};
}
