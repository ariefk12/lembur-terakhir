import type {HotelEffect, HotelState} from './hotel-case';

export const FILM_AREA = {minX:314,maxX:338,minZ:602,maxZ:628};
export const FILM_ENTRY = {x:315.6,z:623.6,yaw:-Math.PI/2};
export const filmStations = {
  index:{x:319,z:623.6,title:'Baca indeks mikrofilm'},
  reader:{x:325,z:619,title:'Putar roda pembaca'},
  rack1:{x:319,z:609.5,title:'Periksa selongsong J-11'},
  rack2:{x:325,z:609.5,title:'Periksa selongsong K-17'},
  rack3:{x:331,z:609.5,title:'Periksa selongsong L-12'},
  latch:{x:315.8,z:606.7,title:'Buka grendel ke loket'},
  book:{x:309,z:605,title:'Baca buku serah-terima Loket B'},
} as const;
export type FilmStation = keyof typeof filmStations;
type Sleeve = 0|1|2|3;
export type FilmAction = FilmStation|'previous'|'next'|'look'|'return'|'answerRatna'|'answerTati'|'answerRatri'|'report';
export type FilmCommand = {kind:'film';action:FilmAction};
export interface FilmState {
  started:boolean; indexed:boolean; lit:boolean; frame:0|1|2; edge:boolean;
  sleeve:Sleeve; shortcut:boolean; signed:boolean; solved:boolean; reported:boolean;
}
export const filmFrames = [
  {number:'060',aisle:1,text:'Kartu perawatan · rol timur. Jejak tinta memenuhi bidang.'},
  {number:'061',aisle:2,text:'Bidang bening. Di tepi kanan tergores K-17 · RAK 2.'},
  {number:'062',aisle:3,text:'Daftar pengembalian · rol barat. Tepi film masih utuh.'},
] as const;
export const sleeveLabels = ['','J-11 · Daftar lampu, rol 060','K-17 · Penerimaan, kiriman 061','L-12 · Jadwal perawatan, rol 062'];
export const indexNote = 'Loket B menyimpan bukti penerimaan pada gulungan pagi. Cari bingkai 061. Bila bidangnya bening, baca kode di tepi dan cari selongsong itu di rak pengembalian. Dari balik kaca, perhatikan lorong yang didatangi Pemeriksa setiap kali roda diputar.';
export const stripNote = 'Selongsong K-17 · Kiriman 061. Di bawah cap kunci ada paraf R dengan dua garis pendek di bawah huruf. Ekor huruf berbelok ke kiri.';
export const bookNote = 'Buku serah-terima · Loket B. Ratna Sari memakai R berekor kanan dengan satu garis. Tati Wulan memakai T dengan satu garis. Ratri Utami memakai R berekor kiri dengan dua garis pendek.';
export const filmReport = '10.15 · Ratri Utami menandatangani penerimaan kiriman 061 atas nama Darman di Loket B. Dua garis dan ekor kiri pada mikrofilm K-17 cocok dengan contoh paraf di buku serah-terima. Selongsong itu kini tercatat kembali dalam indeks.';
export function newFilm():FilmState {
  return {started:false,indexed:false,lit:false,frame:0,edge:false,sleeve:0,shortcut:false,signed:false,solved:false,reported:false};
}
export function validFilm(raw:unknown):raw is FilmState {
  if(!raw || typeof raw!=='object')return false;
  const f=raw as FilmState;
  return (['started','indexed','lit','edge','shortcut','signed','solved','reported'] as const).every(k=>typeof f[k]==='boolean')
    && [0,1,2].includes(f.frame) && [0,1,2,3].includes(f.sleeve)
    && (!f.indexed||f.started) && (!f.lit||f.indexed) && (!f.edge||f.lit)
    && (!f.sleeve||f.lit) && (f.sleeve!==2||f.edge) && (!f.solved||f.sleeve===2&&f.signed) && (!f.reported||f.solved);
}
export function nextFilm(f:FilmState):FilmStation {
  if(!f.indexed)return 'index';
  if(f.sleeve===1||f.sleeve===3)return f.sleeve===1?'rack1':'rack3';
  if(!f.edge||f.sleeve!==2&&f.frame===1)return 'reader';
  if(f.sleeve!==2)return 'rack2';
  return f.shortcut?'book':'latch';
}
export function filmObjective(f:FilmState){
  const title=filmStations[nextFilm(f)].title;
  if(f.reported)return {title:'Bingkai yang Kosong selesai · 10.15',detail:'Laporan 10.15 dan kedua sumber bisa dibaca kembali di Tas.'};
  if(f.solved)return {title:'Baca laporan 10.15',detail:'Buka laporan di meja buku serah-terima Loket B.'};
  const detail=!f.indexed?'Masuk lewat pintu di sebelah baki B di ruang retur. Baca kartu indeks di meja pertama.'
    :f.sleeve===1||f.sleeve===3?'Periksa label selongsong lalu kembalikan ke rak asal.':!f.edge?'Di bilik kaca, putar roda sampai bingkai 061. Periksa goresan pada tepinya.'
    :f.sleeve===2?'Kembali ke Loket B. Buka grendel dekat rak pertama, lalu cocokkan paraf di dua sumber.'
    :f.frame===1?'Pemeriksa berdiri di lorong 2. Putar ke bingkai lain dari balik kaca agar rak itu aman.'
    :'Lewati ujung kaca. Baca label rak dan ambil selongsong yang kodenya tergores pada bingkai 061.';
  return {title,detail};
}
export function filmAction(state:HotelState,op:FilmAction,p?:{x:number;z:number;y?:number}):HotelEffect {
  const f=state.film;
  const station=op==='previous'||op==='next'||op==='look'?'reader':op==='return'?
    (f.sleeve===1?'rack1':f.sleeve===3?'rack3':'rack2'):op.startsWith('answer')||op==='report'?'book':op as FilmStation;
  const at=filmStations[station], fail=(message:string)=>({ok:false,message}), ok=(message:string)=>({ok:true,message});
  const evidence=(id:string,title:string,note:string)=>({ok:true,message:note,evidence:{id:'film50_'+id,title,note}});
  if(!p||!at||Math.abs(p.y??0)>.85||Math.hypot(p.x-at.x,p.z-at.z)>2.45)return fail('Dekati '+(at?.title.toLowerCase()??'meja mikrofilm')+'.');
  if(!f.started&&!state.bureau.reported)return fail('Baca laporan 10.00 di Biro Arsip Pusat dahulu.');
  if(op==='index'){f.started=true;f.indexed=true;state.focus='film';return evidence('index','Indeks mikrofilm · Loket B',indexNote);}
  if(!f.indexed)return fail('Baca kartu indeks di dalam Lorong Mikrofilm dahulu.');
  switch(op){
    case 'look':return ok('Lorong '+filmFrames[f.frame].aisle+' terlihat dari balik kaca.');
    case 'reader':case 'previous':case 'next':{
      f.lit=true;
      if(op!=='reader')f.frame=((f.frame+(op==='next'?1:2))%3) as FilmState['frame'];
      if(f.frame===1&&!f.edge){f.edge=true;return evidence('edge','Tepi bingkai 061',filmFrames[1].text);}
      return ok(filmFrames[f.frame].text);
    }
    case 'rack1':case 'rack2':case 'rack3':{
      const id=Number(op.slice(-1)) as Sleeve;
      if(f.sleeve===id)return ok(sleeveLabels[id]);
      if(!f.lit)return fail('Nyalakan pembaca di bilik untuk menerangi rak.');
      if(filmFrames[f.frame].aisle===id)return fail('Pemeriksa menutup rak ini. Pindahkan bayangannya dengan roda di bilik.');
      if(f.sleeve)return fail('Kembalikan selongsong '+sleeveLabels[f.sleeve].split(' · ')[0]+' ke rak asal dahulu.');
      if(id===2&&!f.edge)return fail('Nomor penerimaan disamarkan. Periksa dulu tepi bingkai yang tercatat pada indeks.');
      f.sleeve=id;
      return id===2?evidence('strip','Mikrofilm penerimaan 061',stripNote):ok(sleeveLabels[id]+'. Angka pada labelnya berbeda dari indeks.');
    }
    case 'return':
      if(f.sleeve===2||!f.sleeve)return fail('Simpan bukti penerimaan untuk dibawa ke loket.');
      f.sleeve=0;return ok('Selongsong kembali ke rak asal.');
    case 'latch':
      if(p.x<=314.1)return fail('Grendel berada di sisi rak pengembalian.');
      f.shortcut=true;return ok('Grendel terangkat. Lewati pintu ini untuk kembali ke Loket B.');
    case 'book':f.signed=true;return evidence('book','Buku serah-terima Loket B',bookNote);
    case 'answerRatna':case 'answerTati':case 'answerRatri':
      if(!f.signed||f.sleeve!==2)return fail('Bawa selongsong penerimaan dan baca buku serah-terima.');
      if(op!=='answerRatri')return fail('Parafnya berbeda. Bandingkan arah ekor dan jumlah garis di bawah huruf.');
      f.solved=true;return ok('Paraf cocok. Laporan 10.15 siap dicatat.');
    case 'report':
      if(!f.solved)return fail('Cocokkan paraf penerimaan dengan buku loket dahulu.');
      f.reported=true;return evidence('report','Laporan 10.15 · Bingkai yang Kosong',filmReport);
  }
}
