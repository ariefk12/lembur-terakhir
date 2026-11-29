import type { RoomId } from './rooms';
export type OutdoorAction='pass'|'cell'|'gate'|'signal'|'board'|'return'|'rest';
export interface OutdoorState {version:1;active:boolean;started:boolean;pass:boolean;cell:boolean;gate:boolean;signal:boolean;finished:boolean;elapsed:number;warning:number;caughtAt:number;restAt:number;photo:boolean;guardian:{x:number;z:number};mode:'watch'|'warn'|'chase'|'return';}
export const OUTDOOR_ENTRY={x:42,z:43,yaw:-Math.PI/2};
export const OUTDOOR_STATIONS:Array<{id:OutdoorAction;label:string;room:RoomId;x:number;z:number}>=[
 {id:'pass',label:'Pos Kurir · Ambil Surat Jalan',room:'service_alley',x:40.4,z:47.5},
 {id:'cell',label:'Baterai Jalur Gerbang',room:'service_alley',x:62.5,z:46.3},
 {id:'gate',label:'Panel Gerbang Jalan Pulang',room:'street_gate',x:48,z:53.7},
 {id:'signal',label:'Papan Aturan Halte Jam Nol',room:'night_stop',x:41.5,z:59},
 {id:'board',label:'Naik Angkutan Pagi',room:'night_stop',x:62,z:64.3},
 {id:'return',label:'Lift Evakuasi · Kembali ke Rooftop',room:'service_alley',x:40.3,z:41.2},
 {id:'rest',label:'Bangku Istirahat & Powerbank',room:'service_alley',x:44.6,z:41.8},
];
export const createOutdoor=():OutdoorState=>({version:1,active:false,started:false,pass:false,cell:false,gate:false,signal:false,finished:false,elapsed:0,warning:0,caughtAt:-100,restAt:-100,photo:false,guardian:{x:58,z:61},mode:'watch'});
export function normalizeOutdoor(raw:unknown):OutdoorState {
 if(!raw||typeof raw!=='object')return createOutdoor();const s=raw as OutdoorState;
 if(s.version!==1||!['active','started','pass','cell','gate','signal','finished','photo'].every(k=>typeof (s as any)[k]==='boolean')
   ||![s.elapsed,s.warning,s.caughtAt,s.restAt,s.guardian?.x,s.guardian?.z].every(Number.isFinite)
   ||s.elapsed<0||s.elapsed>1e8||s.warning<0||s.caughtAt< -100||s.caughtAt>s.elapsed||s.restAt< -100||s.restAt>s.elapsed
   ||s.guardian.x<38.5||s.guardian.x>65.5||s.guardian.z<40.5||s.guardian.z>66.5
   ||!['watch','warn','chase','return'].includes(s.mode)||s.active&&!s.started||s.pass&&!s.started||s.cell&&!s.pass
   ||s.gate&&(!s.pass||!s.cell)||s.signal&&!s.gate||s.finished&&(!s.signal||s.active)||s.photo&&!s.started)return createOutdoor();
 return {...structuredClone(s),warning:Math.min(3,s.warning)};
}
export function outdoorSignal(s:OutdoorState){const phase=s.elapsed%14;return {green:phase<7,remaining:Math.ceil(phase<7?7-phase:14-phase)};}
export function outdoorObjective(s:OutdoorState){const id:OutdoorAction=!s.pass?'pass':!s.cell?'cell':!s.gate?'gate':!s.signal?'signal':'board',p=OUTDOOR_STATIONS.find(p=>p.id===id)!;return {title:p.label,detail:id==='pass'?'Bawa salinan bukti menuju gerbang. Pos kurir menyediakan surat jalan.':id==='cell'?'Temukan baterai di sisi timur gang untuk menyalakan gerbang.':id==='gate'?'Surat dan baterai siap. Nyalakan panel, lalu buka pintu gerbang fisik.':id==='signal'?'Baca aturan lampu sebelum melintas. Tempat berteduh di sisi barat memutus pandangan penunggu.':'Saat merah, padamkan senter dan berhenti; berjalan saat hijau. Dekati angkutan pada ujung halte.',stationId:'outdoor_'+id,step:12,...p};}
export function outdoorAction(s:OutdoorState,id:OutdoorAction):{ok:boolean;message:string;reward?:number;finish?:boolean;travel?:'roof';recover?:boolean}{
 const no=(message:string)=>({ok:false,message});if(!s.active||!s.started||s.finished)return no('Jalur luar gedung belum dibuka atau perjalanan sudah selesai.');
 if(id==='return')return {ok:true,message:'Lift kembali ke rooftop; surat jalan dan baterai tetap dibawa.',travel:'roof'};
 if(id==='rest'){if(s.elapsed-s.restAt<25)return no('Powerbank dan termos sedang disiapkan. Tunggu sebentar.');s.restAt=s.elapsed;return {ok:true,message:'Kamu beristirahat di bawah lampu pos dan mengisi kamera.',recover:true};}
 if(id==='pass'){const fresh=!s.pass;s.pass=true;return {ok:true,message:'Surat jalan ditemukan. Petugas terakhir mencatat: penunggu halte mencari cahaya dan langkah ketika lampu merah.',reward:fresh?3000:0};}
 if(id==='cell'){if(!s.pass)return no('Baca surat jalan di pos kurir terlebih dahulu.');s.cell=true;return {ok:true,message:'Baterai gerbang dibawa. Pasang pada panel di koridor gerbang.'};}
 if(id==='gate'){if(!s.pass||!s.cell)return no('Panel memerlukan surat jalan dan baterai jalur gerbang.');const fresh=!s.gate;s.gate=true;return {ok:true,message:'Jalur gerbang menyala. Buka pintu menuju halte, kemudian baca papan aturan lampunya.',reward:fresh?5000:0};}
 if(id==='signal'){if(!s.gate)return no('Nyalakan panel gerbang dahulu.');s.signal=true;return {ok:true,message:'Lampu hijau: berjalan. Lampu merah: berhenti dan matikan senter. Bilik halte melindungimu; penunggu memberi peringatan sebelum mendekat.'};}
 if(id==='board'){if(!s.signal||!s.gate)return no('Baca aturan halte dan buka jalur gerbang sebelum berangkat.');if(s.finished)return no('Perjalanan ini sudah selesai.');s.finished=true;s.active=false;return {ok:true,message:'Angkutan pagi tiba. Surat jalan diterima; kamu menuju lobi serah terima bersama rekan yang berhasil dievakuasi.',reward:10000,finish:true};}
 return no('Dekati perlengkapan jalur luar gedung.');
}
