import {puzzleSeed} from './episode-puzzles';
import type {RoomId} from './rooms';

export const CINEMA_TITLE='Pemutaran Pukul 00.07';
export const CINEMA_TOTAL=8;
export type CinemaRoom='foyer70'|'gallery70'|'foley70'|'projection70';
export function inCinema(room:RoomId):room is CinemaRoom {
  return room==='foyer70'||room==='gallery70'||room==='foley70'||room==='projection70';
}
export type Cue='bell'|'steps'|'keys';
export const cueNames:Record<Cue,string>={bell:'Bel',steps:'Sepatu',keys:'Tuts'};
const permutations:Cue[][]=[
  ['steps','bell','keys'],['keys','steps','bell'],['bell','keys','steps'],
  ['steps','keys','bell'],['keys','bell','steps'],['bell','steps','keys']
];
export const cinemaPattern=(seed:string):readonly Cue[]=>permutations[puzzleSeed(seed)%permutations.length];
export type CinemaEnding='screen'|'family';
export interface CinemaState {
  ticket:boolean; framed:boolean; negative:boolean; heard:boolean; sound:boolean;
  input:number; cart:boolean; loaded:boolean; ending:CinemaEnding|null;
}
export function newCinema():CinemaState {
  return {ticket:false,framed:false,negative:false,heard:false,sound:false,input:0,cart:false,loaded:false,ending:null};
}
export function readCinema(raw:unknown):CinemaState {
  if(!raw||typeof raw!=='object')return newCinema();
  const s=raw as CinemaState;
  if(![s.ticket,s.framed,s.negative,s.heard,s.sound,s.cart,s.loaded].every(v=>typeof v==='boolean')
    ||!Number.isInteger(s.input)||s.input<0||s.input>2||![null,'screen','family'].includes(s.ending)
    ||(!s.ticket&&(s.framed||s.heard))||(!s.framed&&s.negative)||(!s.heard&&s.sound)
    ||(s.input&&(!s.heard||s.sound))||(!(s.negative&&s.sound)&&s.cart)||(!s.cart&&s.loaded)||(!s.loaded&&s.ending))return newCinema();
  return {...s};
}
export const cinemaDone=(s:CinemaState)=>[s.ticket,s.framed,s.negative,s.heard,s.sound,s.cart,s.loaded,s.ending].filter(Boolean).length;
function station(room:CinemaRoom,x:number,y:number,z:number,label:string,verb:string){return {room,x,y,z,label,verb};}
export const cinemaStations={
  ticket:station('foyer70',-12.25,1.28,24.55,'Karcis atas nama Wening','AMBIL'),
  mark:station('gallery70',-19.6,1.36,27.1,'Tanda kamera di lantai','AMATI'),
  negative:station('gallery70',-21.55,1.18,24.72,'Bak negatif film','ANGKAT'),
  deck:station('foley70',-24.25,1.28,24.6,'Mesin pita panduan','PUTAR'),
  steps:station('foley70',-25.75,1.12,28.8,'Sepasang sepatu kayu','KETUK'),
  bell:station('foley70',-28.1,1.15,28.75,'Bel meja','BUNYIKAN'),
  keys:station('foley70',-27.85,1.15,24.68,'Mesin ketik suara','TEKAN'),
  cart:station('projection70',-31.4,1.1,26.65,'Pegangan troli peneduh','DORONG'),
  reel:station('projection70',-34.75,1.43,24.7,'Poros proyektor','PASANG'),
  screen:station('projection70',-34.8,1.3,28.25,'Tuas pemutaran untuk pegawai','PUTAR'),
  family:station('projection70',-32.8,1.25,28.75,'Kotak titipan keluarga Wening','TITIP'),
};
export type CinemaStation=keyof typeof cinemaStations;
export const cinemaEpilogue=(ending:CinemaEnding|null)=>ending==='screen'
  ?'Saat lampu kantor menyala, para pegawai masih mengingat Wening melambaikan tangan di layar bioskop.'
  :ending==='family'?'Kaleng film sampai kepada keluarga Wening. Di dalam tutupnya tertulis “untuk pemutaran pertama di rumah”.':'';
export function cinemaObjective(s:CinemaState,seed:string,room?:RoomId) {
  const cues=cinemaPattern(seed);
  let id:CinemaStation='ticket',title='Ambil karcis pemutaran',detail='Cari pintu BIOSKOP di dinding barat atrium, di sebelah selatan pintu kantin. Bon malam Wening ada di loket.';
  if(s.ending){id=s.ending;title='Salinan Wening telah diserahkan';detail='Pintu KELUAR di Galeri Bayangan kini terhubung ke parkir.';}
  else if(s.loaded){id='screen';title='Tentukan siapa yang menerima rekaman';detail='Tarik tuas layar untuk memutar film bagi pegawai, atau taruh di kotak keluarga untuk pemutaran pribadi.';}
  else if(s.cart){id='reel';title='Sambungkan gambar dan suara';detail='Masuk ke balik troli lalu pasang negatif dan pita pada poros proyektor.';}
  else if(s.negative&&s.sound){id='cart';title='Geser troli ke bawah sorot';detail='Masuk Ruang Proyeksi. Dorong pegangan troli dari sisi pintu untuk menghalangi berkas cahaya.';}
  else if(s.ticket&&(!s.negative&&(room!=='foley70'||s.sound))){
    id=s.framed?'negative':'mark';title=s.framed?'Angkat negatif yang sudah diam':'Bekukan gambar Pemeran Mundur';
    detail=s.framed?'Periksa bak di bawah layar galeri.':'Berdiri di lingkaran kuningan dan tatap sosok di layar sampai tiga tanda menyala. Kamu juga bisa mengerjakan pita suara lebih dulu.';
  }else if(s.ticket){
    id=s.heard?cues[s.input]:'deck';title=s.heard?'Isi tiga bunyi asli pada pita':'Putar pita latihan Wening';
    detail=s.heard?'Urutan pada pita: '+cues.map(c=>cueNames[c]).join(' → ')+'. Abaikan gerakan keempat Si Peniru. Terisi '+s.input+'/3.':'Gunakan mesin pita di Bilik Efek Suara. Perhatikan tulisan dan dengarkan tiga bunyi sebelum gerakan tiruan.';
  }
  return {...cinemaStations[id],id,title,detail,stationId:'cinema70_'+id};
}
export function cinemaAction(s:CinemaState,id:CinemaStation,seed:string) {
  const stay=(message:string)=>({message,changed:false,milestone:false});
  const done=(message:string)=>({message,changed:true,milestone:true});
  if(s.ending)return stay(cinemaEpilogue(s.ending));
  if(id==='ticket'){
    if(s.ticket)return stay('Karcis Wening sudah kamu bawa. Gambar dan suara dapat ditelusuri dalam urutan bebas.');
    s.ticket=true;return done('Satu tiket tak pernah disobek. Pada kursi 07 tertulis Wening. Cari gambar terakhir di galeri dan suaranya di bilik efek.');
  }
  if(!s.ticket)return stay('Ambil karcis Wening dari loket foyer terlebih dahulu.');
  if(id==='mark')return stay(s.framed?'Tiga tanda sudah menyala. Angkat negatifnya.':'Berdiri tepat pada lingkaran kuningan. Tatap Pemeran Mundur di layar sampai tiga tanda menyala.');
  if(id==='negative'){
    if(!s.framed)return stay('Gambar di dalam bak terus berjalan mundur. Tatap pemerannya dari lingkaran lantai sampai ia diam.');
    if(s.negative)return stay('Negatif sudah disimpan.');
    s.negative=true;return done('Negatif memperlihatkan Wening melepas topi seusai syuting. Gambar terakhirnya kini bisa diproyeksikan.');
  }
  const cues=cinemaPattern(seed);
  if(id==='deck'){
    const message='Pita asli berbunyi '+cues.map(c=>cueNames[c]).join(' → ')+'. Bunyi keempat hanya gerak tangan di balik tirai.';
    if(s.heard)return stay(message);
    s.heard=true;return done(message);
  }
  if(id==='steps'||id==='bell'||id==='keys'){
    if(!s.heard)return stay('Putar mesin pita panduan di sudut bilik lebih dulu.');
    if(s.sound)return stay('Tiga bunyi asli sudah tersimpan pada pita.');
    if(id!==cues[s.input]){const changed=s.input!==0;s.input=0;return {changed,milestone:false,message:'Pita melipat dan kembali ke awal. Putar panduan lagi atau ikuti '+cues.map(c=>cueNames[c]).join(' → ')+'.'};}
    if(s.input===2){s.input=0;s.sound=true;return done('Tiga bunyi bertemu dengan suara Wening. Di balik tirai, tangan keempat perlahan berhenti.');}
    s.input++;return {changed:true,milestone:false,message:cueNames[id]+' terekam · '+s.input+'/3.'};
  }
  if(!s.sound||!s.negative)return stay('Ruang proyeksi memerlukan negatif gambar dan pita suara.');
  if(id==='cart'){
    if(s.cart)return stay('Troli sudah menghalangi sorot.');
    s.cart=true;return done('Troli menutup sorot samping. Juru Putar melonggarkan lilitan film yang menutup jalan ke poros.');
  }
  if(!s.cart)return stay('Dorong troli dari sisi pintu sebelum mendekati proyektor.');
  if(id==='reel'){
    if(s.loaded)return stay('Film sudah terpasang. Pilih tuas pemutaran atau kotak titipan keluarga.');
    s.loaded=true;return done('Gambar dan suara bertemu. Pada awal film Wening bertanya, “Kalau aku pulang lebih dulu, siapa yang akan menonton?”');
  }
  if(!s.loaded)return stay('Pasang kedua gulungan pada poros proyektor lebih dulu.');
  s.ending=id;return done(cinemaEpilogue(id)+' Pintu samping galeri menuju parkir sudah terbuka.');
}
