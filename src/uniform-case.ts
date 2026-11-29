import { puzzleSeed } from './episode-puzzles';
import type { RoomId } from './rooms';

export const UNIFORM_TITLE = 'Seragam Tanpa Pemilik';
export const UNIFORM_STEPS = 7;
export type UniformRoom = 'wardrobe69' | 'press69' | 'claim69';
export const inUniformWing = (room:RoomId): room is UniformRoom => room==='wardrobe69'||room==='press69'||room==='claim69';
const station = (room:UniformRoom,x:number,y:number,z:number,label:string,verb:string) => ({room,x,y,z,label,verb});
export const uniformStations = {
  docket: station('wardrobe69',-11.2,1.25,-17.5,'Bon seragam Diah','BACA'),
  tag: station('wardrobe69',-16.35,.65,-17.55,'Label di bawah rel baju','AMBIL'),
  valve: station('press69',-20.6,1.25,-17.45,'Katup balik uap','PUTAR'),
  stamp: station('press69',-26.55,1.15,-17.05,'Mesin cap kain','CAP'),
  carbon: station('claim69',-26.55,1.12,-4.9,'Baki karbon di loket','TARIK'),
  moon: station('claim69',-20.25,1.48,-2.0,'Cantolan Bulan','PERIKSA'),
  star: station('claim69',-22.95,1.48,-2.0,'Cantolan Bintang','PERIKSA'),
  sun: station('claim69',-25.65,1.48,-2.0,'Cantolan Matahari','PERIKSA'),
  return: station('wardrobe69',-12.9,1.45,-10.2,'Pasak nama Diah','GANTUNG'),
};
export type UniformStation = keyof typeof uniformStations;
const hooks = ['moon','star','sun'] as const;
const symbols = {moon:'Bulan',star:'Bintang',sun:'Matahari'} as const;
export const uniformHook = (seed:string) => hooks[puzzleSeed(seed)%hooks.length];
export function readUniformStep(value:unknown) {
  return typeof value==='number'&&Number.isInteger(value)&&value>=0&&value<=UNIFORM_STEPS?value:0;
}
export function steamClear(elapsed:number) { return elapsed%10>=4; }
const objectives = [
  ['Baca bon seragam Diah','Dari kantor, masuk Sayap Barat di sebelah lift. Belok kiri di ujung lorong. Bon tergantung di Depo Seragam.'],
  ['Ambil label dari rel baju','Ibu Kelim menurunkan lengannya saat kamu berdiri. Merunduk di depan deretan baju lalu ambil label.'],
  ['Putar katup balik uap','Lewati pintu ke Ruang Setrika Uap. Putar katup kuningan di sisi masuk untuk mengatur semburan.'],
  ['Cap label di belakang tirai uap','Tunggu palang terangkat dan tulisan LEWAT terlihat. Seberangi garis lantai dan gunakan mesin cap.'],
  ['Tarik kertas karbon dari loket','Masuk Loket Barang Temuan. Penjaga Nomor menutup baki saat disorot. Padamkan senter lalu tarik karbon.'],
  ['Cocokkan tanda dengan cantolan','Bandingkan tanda pada karbon dengan ketiga cantolan di bawah plang barang temuan.'],
  ['Kembalikan seragam kepada Diah','Bawa seragam kembali melalui ruang setrika. Gantung di pasak nama Diah pada dinding depo.'],
  ['Diah pulang dengan seragamnya','Catatan serah terima tersedia di Album. Pintu keluar depo membawa kamu kembali ke Sayap Barat.'],
];
const actions:UniformStation[]=['docket','tag','valve','stamp','carbon','moon','return','return'];
export function uniformObjective(step:number,seed:string) {
  const hook=uniformHook(seed), id=step===5?hook:actions[step];
  const [title,hint]=objectives[step];
  return {...uniformStations[id],stationId:'uniform69_'+id,title,
    detail:step===5?hint+' Karbonmu bertanda '+symbols[hook]+'.':hint};
}
export function inspectUniform(step:number,id:UniformStation,seed:string,senses:{crouching:boolean;light:boolean;elapsed:number}) {
  const hook=uniformHook(seed), symbol=symbols[hook];
  const findings=[
    'Bon 04.17. Diah menitipkan seragam sebelum sirene berbunyi. Ibu Kelim masih memegang label di bawah rel baju.',
    'Di balik kelim ada potongan label milik Diah. Tintanya baru terbaca jika dicap di ruang setrika.',
    'Katup berbunyi. Si Penyetrika mengangkat palang setiap uap surut. Lihat tulisan LEWAT sebelum menyeberang.',
    'Cap menampakkan separuh tanda. Si Penyetrika menggantung sarung tangannya. Ambil pasangannya di baki loket.',
    'Dua potongan tanda bertemu pada karbon: '+symbol+'. Cari cantolan dengan lambang yang sama.',
    'Namanya dijahit di bagian dalam kerah. Bawa seragam Diah ke pasak kosong di depo.',
    'Diah menyelipkan tangannya ke lengan seragam. Di bon yang tadi kosong, kini ada tanda tangan penerima.',
  ];
  const index=hooks.some(h=>h===id)?5:actions.indexOf(id);
  const stay=(message:string)=>({step,message});
  if(index>step)return stay(uniformObjective(step,seed).detail);
  if(index===5&&id!==hook)return stay('Pada kerah ini tidak ada nama Diah. Karbonmu bertanda '+symbol+'.');
  if(index<step)return stay(findings[index]);
  if(id==='tag'&&!senses.crouching)return stay('Ibu Kelim merentangkan lengan di atas label. Tekan Merunduk atau Ctrl, lalu ambil dari bawah rel.');
  if(id==='stamp'&&!steamClear(senses.elapsed))return stay('Setrika turun menutup bantalan. Tunggu lengannya terangkat dan plang menunjukkan LEWAT, lalu tekan Cap.');
  if(id==='carbon'&&senses.light)return stay('Penjaga Nomor menahan baki begitu disorot. Matikan senter dan tarik lagi.');
  return {step:step+1,message:findings[index]};
}
