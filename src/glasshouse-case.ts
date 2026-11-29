import {puzzleSeed} from './episode-puzzles';
import type {RoomId} from './rooms';

export const GARDEN_TITLE='Kebun yang Mengingat Hujan';
export const GARDEN_TOTAL=9;
export type GardenRoom='veranda71'|'cistern71'|'beds71'|'arbor71'|'herbarium71';
export function inGarden(room:RoomId):room is GardenRoom {
  return room==='veranda71'||room==='cistern71'||room==='beds71'||room==='arbor71'||room==='herbarium71';
}
export type GardenEnding='plant'|'send';
export interface GardenState {
  journal:boolean; valve:number; watered:boolean; dew:boolean; pad:number; trail:boolean; root:boolean;
  planted:boolean; lead:number; escorted:boolean; plate:boolean; ending:GardenEnding|null;
}
export function newGarden():GardenState {
  return {journal:false,valve:0,watered:false,dew:false,pad:0,trail:false,root:false,planted:false,lead:0,escorted:false,plate:false,ending:null};
}
export function readGarden(raw:unknown):GardenState {
  const fresh=newGarden();
  if(!raw||typeof raw!=='object')return fresh;
  const s=raw as GardenState;
  if(![s.journal,s.watered,s.dew,s.trail,s.root,s.planted,s.escorted,s.plate].every(x=>typeof x==='boolean')||
     ![s.valve,s.pad,s.lead].every(Number.isInteger)||s.valve<0||s.valve>2||s.pad<0||s.pad>2||s.lead<0||s.lead>3||
     ![null,'plant','send'].includes(s.ending)||(!s.journal&&(s.valve!==0||s.watered||s.pad!==0||s.trail))||
     (s.trail&&s.pad!==0)||(s.dew&&!s.watered)||(s.root&&!s.trail)||(s.planted&&!(s.dew&&s.root))||
     (s.lead>0&&!s.planted)||(s.escorted!==(s.lead===3))||(s.plate&&!s.escorted)||(s.ending&&!s.plate))return fresh;
  return {...s};
}
export const gardenDone=(s:GardenState)=>[s.journal,s.watered,s.dew,s.trail,s.root,s.planted,s.escorted,s.plate,s.ending].filter(Boolean).length;
export const channels=['Kabut','Gerimis','Hujan'];
export type Stone='leaf'|'shell'|'sun';
export const stoneNames:Record<Stone,string>={leaf:'Daun',shell:'Siput',sun:'Matahari'};
const trails:Stone[][]=[['leaf','shell','sun'],['shell','sun','leaf'],['sun','leaf','shell'],['shell','leaf','sun'],['sun','shell','leaf'],['leaf','sun','shell']];
export function gardenPlan(seed:string){
  const n=puzzleSeed(seed);
  return {channel:n%3,stones:trails[Math.floor(n/3)%trails.length]};
}
function station(room:GardenRoom,x:number,z:number,label:string,verb:string,y=1.15){return {room,x,y,z,label,verb};}
export const gardenStations={
  book:station('veranda71',-12.5,-2.98,'Buku kebun Ningsih','BACA'),
  dial:station('cistern71',-18.5,.12,'Pemilih saluran air','PUTAR'),
  sluice:station('cistern71',-20.7,.12,'Tuas pintu air','ALIRKAN'),
  vial:station('cistern71',-22.3,3.43,'Botol penampung embun','AMBIL'),
  leaf:station('beds71',-18.12,7.13,'Pijakan Daun','INJAK',.08),
  shell:station('beds71',-20.12,8.12,'Pijakan Siput','INJAK',.08),
  sun:station('beds71',-22.05,6.08,'Pijakan Matahari','INJAK',.08),
  bulb:station('beds71',-21.78,8.92,'Akar di bak pasir','ANGKAT'),
  pot:station('arbor71',-25.7,.08,'Pot retak di pergola','TANAM'),
  first:station('arbor71',-25.7,2.2,'Batu panggil I','PANGGIL',.24),
  second:station('arbor71',-27.6,4.35,'Batu panggil II','PANGGIL',.24),
  third:station('arbor71',-28.4,7.4,'Batu panggil III','PANGGIL',.24),
  plate:station('herbarium71',-33.65,.22,'Pelat nama berlumut','PERIKSA'),
  plant:station('herbarium71',-35.95,2.95,'Bedeng pohon induk','TANAM'),
  send:station('herbarium71',-35.2,8.67,'Keranjang untuk warga','KIRIM')
};
export type GardenStation=keyof typeof gardenStations;
export const calls=['first','second','third'] as const;
export function gardenEpilogue(end:GardenEnding|null){
  if(end==='plant')return 'Di rumah kaca tumbuh pohon pertama dengan pelat nama Ningsih. Setiap pagi pegawai menyiramnya sebelum absen.';
  if(end==='send')return 'Kantong benih Ningsih sampai ke kebun warga. Seminggu kemudian, tunas pertama muncul di luar pagar kantor.';
  return '';
}
export function gardenObjective(s:GardenState,seed:string,room?:RoomId){
  const plan=gardenPlan(seed),path=plan.stones.map(x=>stoneNames[x]).join(' → ');
  let id:GardenStation='book',title='Baca buku kebun Ningsih',detail='Dari kantor, cari pintu RUMAH KACA di dinding barat dekat meja Mas Dika. Buku terbuka di beranda.';
  if(s.ending){id=s.ending;title='Kebun Ningsih sudah terjaga';detail=gardenEpilogue(s.ending)+' Kembali ke kantor lewat Beranda Kaca.';}
  else if(s.plate){id='plant';title='Pilih rumah bagi benih Ningsih';detail='Tanam di bedeng pohon induk atau kirim ke kebun warga melalui keranjang.';}
  else if(s.escorted){id='plate';title='Baca nama yang tertutup lumut';detail='Masuk Herbarium, nyalakan UV lalu periksa pelat di meja utara.';}
  else if(s.planted){id=calls[s.lead];title='Tuntun Anak Pot · '+(s.lead+1)+'/3';detail='Ikuti angka di lantai. Berdiri di atas batu berikutnya dan tunggu Anak Pot mendekat. Ia berhenti kalau kamu berlari atau pergi jauh.';}
  else if(s.root&&s.dew){id='pot';title='Bangunkan penghuni pot retak';detail='Satukan akar dan embun di pot pada ujung utara Pergola Akar.';}
  else if(s.journal&&(!s.root&&(room==='beds71'||s.dew||s.pad>0||s.trail))){
    id=s.trail?'bulb':plan.stones[s.pad];title=s.trail?'Angkat akar dari bak pasir':'Ikuti jejak Perangkai Akar';
    detail=s.trail?'Akar yang hidup terangkat dari pasir di sisi selatan.':'Injak lambang satu per satu: '+path+'. Sudah benar '+s.pad+'/3.';
  }else if(s.journal){id=s.watered?'vial':s.valve===plan.channel?'sluice':'dial';title=s.watered?'Ambil embun yang terkumpul':'Alirkan air ke saluran '+channels[plan.channel];
    detail=s.watered?'Ambil botol di cerat sudut barat daya.':'Putar roda sampai plangnya bertuliskan '+channels[plan.channel]+', lalu tarik tuas di sampingnya. Posisi sekarang '+channels[s.valve]+'.';}
  return {...gardenStations[id],id,title,detail,stationId:'garden71_'+id};
}
export function gardenAction(s:GardenState,id:GardenStation,seed:string,uv:boolean){
  const before=gardenDone(s),plan=gardenPlan(seed);
  function result(message:string,changed=false){return {message,changed,milestone:gardenDone(s)>before};}
  if(s.ending)return result(gardenEpilogue(s.ending));
  if(id==='book'){
    const first=!s.journal;s.journal=true;
    return result('Buku Ningsih menyebut saluran '+channels[plan.channel]+' dan tiga jejak: '+plan.stones.map(x=>stoneNames[x]).join(' → ')+'. Pulihkan air dan akar dalam urutan pilihanmu.',first);
  }
  if(!s.journal)return result('Baca buku kebun di beranda lebih dulu.');
  if(id==='dial'){
    if(s.watered)return result('Saluran sudah terkunci pada posisi yang benar.');
    s.valve=(s.valve+1)%3;return result('Roda menunjuk '+channels[s.valve]+'. Buku meminta '+channels[plan.channel]+'.',true);
  }
  if(id==='sluice'){
    if(s.watered)return result('Embun sudah mengalir ke botol.');
    if(s.valve!==plan.channel)return result('Air memukul pipa buntu. Putar roda ke saluran '+channels[plan.channel]+'.');
    s.watered=true;return result('Tukang Kebun Terbalik mengangkat topinya. Embun turun ke cerat barat daya.',true);
  }
  if(id==='vial'){
    if(!s.watered||s.dew)return result(s.dew?'Botol sudah di tas.':'Cerat kering. Cocokkan roda dan buka pintu air.');
    s.dew=true;return result('Botol terisi tetes terakhir yang Ningsih simpan untuk persemaian.',true);
  }
  if(id==='leaf'||id==='shell'||id==='sun'){
    if(s.trail)return result('Tiga jejak sudah menyala.');
    if(id!==plan.stones[s.pad]){const changed=s.pad>0;s.pad=0;return result('Akar menarik kembali jejaknya. Mulai dari '+stoneNames[plan.stones[0]]+'.',changed);}
    if(s.pad<2){s.pad++;return result('Jejak '+stoneNames[id]+' menyala. Berikutnya '+stoneNames[plan.stones[s.pad]]+'.',true);}
    s.pad=0;s.trail=true;return result('Perangkai Akar membuka genggamannya. Ambil akar di bak pasir.',true);
  }
  if(id==='bulb'){
    if(!s.trail||s.root)return result(s.root?'Akar sudah dibawa.':'Akar masih terkunci. Injak tiga jejak seperti di buku.');
    s.root=true;return result('Akar hangat berdenyut di telapakmu. Pot retak menunggu di pergola.',true);
  }
  if(id==='pot'){
    if(!s.root||!s.dew||s.planted)return result(s.planted?'Anak Pot menunggumu di jalur batu panggil.':'Pot memerlukan akar dan sebotol embun.');
    s.planted=true;return result('Dua mata terbuka di bibir pot. Tuntun Anak Pot ke tiga batu bernomor. Ia hanya mendekat jika kamu berada di dekat jalurnya.',true);
  }
  if(id==='first'||id==='second'||id==='third')return result('Berdiri tepat di atas batu '+Math.min(3,s.lead+1)+' sampai Anak Pot menyusul.');
  if(!s.escorted)return result('Tuntun Anak Pot sampai batu ketiga di pergola.');
  if(id==='plate'){
    if(s.plate||!uv)return result(s.plate?'Pelat itu milik Ningsih.':'Tulisan tertutup lumut. Nyalakan senter UV dan periksa lagi.');
    s.plate=true;return result('Di bawah UV terbaca: “Ningsih, perawat kebun malam. Kalau aku tak kembali, pilih tempat benih ini bisa hidup.”',true);
  }
  if(!s.plate)return result('Baca dulu nama pada pelat dengan UV.');
  s.ending=id;return result(gardenEpilogue(id),true);
}
