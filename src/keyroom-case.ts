import type {HotelEffect,HotelState} from './hotel-case';

export const keyAreas={
  lockers:{minX:382,maxX:391,minZ:629,maxZ:638.5},
  counter:{minX:382,maxX:391,minZ:638.5,maxZ:645},
  hooks:{minX:370,maxX:382,minZ:629,maxZ:645},
};
export const keyEntry={x:386.95,z:627.4,yaw:Math.PI};
export const keyStations={
  door:{x:387,z:629,title:'Buka pintu Lorong Penitipan'},
  slip:{x:389.65,z:634,title:'Baca carik di lorong loker'},
  knock:{x:385.6,z:638.15,title:'Ketuk kaca loket'},
  tray:{x:385.6,z:639.55,title:'Tarik baki di balik loket'},
  inventory:{x:380,z:633,title:'Baca buku inventaris kunci'},
  board:{x:376.1,z:638,title:'Susun papan pinjam-kembali'},
  desk:{x:372.1,z:634.6,title:'Periksa pengembalian kunci'},
  latch:{x:373,z:629.6,title:'Buka grendel ke lampu periksa'},
};
export const inventoryText='Inventaris pintu Bengkel PP-04 · seri B-17 (utama, gelang bundar) dan B-42 (cadangan, gelang segitiga).';
export const firstSlip='Carik I · 23.10 · Shift malam Darman · Kunci masuk B-42 · cap loket K.';
export const secondSlip='Carik II · 23.26 · Shift malam Darman · Kunci masuk B-17 · cap loket K.';
export const keyReport='12.15 · Pada shift malam Darman, loket menerima dua kunci berbeda untuk pintu bengkel PP-04. B-42 cadangan kembali pukul 23.10, lalu B-17 utama pukul 23.26. Carik pengembalian tidak mengidentifikasi orang yang menginjak pedal.';
export const ghostSeconds=4.5;
type Hook='key'|'tag'|'empty';
export function newKeyroom(){return {reference:false,entered:false,first:false,second:false,inventory:false,knocked:false,ghostTime:0,trayOpen:false,shortcut:false,stage:0,hookA:'key' as Hook,hookB:'key' as Hook,lastPiece:'' as ''|'keyA'|'tagA'|'keyB'|'tagB',answered:false,solved:false,firstSerial:'',secondSerial:'',shift:'',reported:false};}
export type KeyState=ReturnType<typeof newKeyroom>;
export type KeyStation=keyof typeof keyStations;
export type KeyAction=KeyStation|'keyA'|'keyB'|'tagA'|'tagB'|'confirm'|'undoPiece'|'undo'|'stillA'|'stillB'|'first17'|'first42'|'second17'|'second42'|'night'|'day'|'certify';
export type KeyCommand={kind:'keyroom';action:KeyAction};
export const keyAvailable=(s:HotelState)=>s.keyroom.reference||s.workshop.reported;
const arrangements:readonly (readonly [Hook,Hook])[]=[['key','key'],['tag','key'],['tag','tag'],['tag','key'],['key','key']];
export const events=['22.40 · Utama dipinjam. Ganti kunci bundar di kait dengan tanda peminjamnya.','22.52 · Cadangan dipinjam. Tukar isi kait segitiga.','23.10 · Pengembalian pertama. Pakai nomor seri pada carik I untuk menentukan kaitnya.','23.26 · Pengembalian kedua. Ikuti nomor seri di carik II.'];
const matched=(k:KeyState)=>k.firstSerial==='B-42'&&k.secondSerial==='B-17'&&k.shift==='malam';
export function validKeyroom(k:KeyState){
  return !!k&&['reference','entered','first','second','inventory','knocked','trayOpen','shortcut','answered','solved','reported'].every(p=>typeof k[p as keyof KeyState]==='boolean')
    &&['','keyA','tagA','keyB','tagB'].includes(k.lastPiece)&&(!k.lastPiece||k.stage<4&&k.first&&k.inventory&&(k.stage!==3||k.answered&&k.second))
    &&Number.isInteger(k.stage)&&k.stage>=0&&k.stage<=4&&[k.hookA,k.hookB].every(v=>['key','tag','empty'].includes(v))
    &&Number.isFinite(k.ghostTime)&&k.ghostTime>=0&&k.ghostTime<=ghostSeconds&&(!k.ghostTime||k.knocked)
    &&(!k.second||k.knocked)&&(!k.trayOpen||k.second&&k.ghostTime===ghostSeconds)
    &&(!k.answered||k.stage>=3)&&(!k.solved||k.first&&k.second&&k.inventory)
    &&(k.stage!==4||k.answered&&k.solved&&k.hookA==='key'&&k.hookB==='key')
    &&((!k.stage&&k.hookA==='key'&&k.hookB==='key')||k.inventory&&k.first)
    &&[k.firstSerial,k.secondSerial].every(v=>['','B-17','B-42'].includes(v))&&['','malam','pagi'].includes(k.shift)
    &&(!k.reported||k.solved&&matched(k))&&(k.entered||!(k.first||k.second||k.inventory||k.shortcut||k.knocked||k.firstSerial||k.secondSerial||k.shift));
}
export function keyStationFor(op:KeyAction):KeyStation{
  if(op in keyStations)return op as KeyStation;
  return ['keyA','keyB','tagA','tagB','confirm','undoPiece','undo','stillA','stillB'].includes(op)?'board':'desk';
}
export function keyNext(k:KeyState):KeyStation{
  if(!k.entered)return 'door';
  if(!k.first)return 'slip';
  if(!k.second)return k.ghostTime===ghostSeconds?'tray':'knock';
  if(!k.inventory)return 'inventory';
  return k.solved?'desk':'board';
}
export function keyObjective(k:KeyState){
  const hints={door:'Dari Gudang Gulungan, cari pintu samping dekat laci register.',slip:'Di lorong, periksa carik pada ujung deret loker.',knock:'Ketuk kaca dari sisi depan. Tunggu sampai petugas selesai menggantung kunci.',tray:'Susuri sisi kanan loket dan tarik baki dari belakang kaca.',inventory:'Lewati ujung sekat menuju ruang gantungan. Cari buku di meja timur.',board:'Di papan replika, tukarkan posisi kunci dan tanda tiap kejadian.',desk:'Di meja sebelah pintasan, cocokkan seri kedua carik dengan inventaris dan shift.',latch:'Geser grendel dari ruang gantungan.'};
  const id=keyNext(k);
  if(id==='knock'&&k.knocked)return {title:'Amati Juru Kunci di balik kaca',detail:'Lihat gelang yang ia gantungkan. Tunggu sampai ia beranjak dari loket.'};
  return k.reported?{title:'Kunci yang Pulang Dua Kali selesai · 12.15',detail:'Laporan dan sumber tersimpan di Tas.'}:{title:keyStations[id].title,detail:hints[id]};
}
export function keyAction(s:HotelState,op:KeyAction,p?:{x:number;z:number;y?:number}):HotelEffect{
  const k=s.keyroom,station=keyStationFor(op),at=keyStations[station];
  const ok=(message='')=>({ok:true,message}),fail=(message:string)=>({ok:false,message});
  const evidence=(id:string,title:string,note:string)=>({ok:true,message:note,evidence:{id:'key58_'+id,title,note}});
  if(!keyAvailable(s))return fail('Periksa laporan bengkel 12.00 dahulu.');
  if(!p||Math.abs(p.y??0)>.85||Math.hypot(p.x-at.x,p.z-at.z)>2.4)return fail('Dekati '+at.title.toLowerCase()+'.');
  if(station!=='door'&&!k.entered)return fail('Buka pintu dari Gudang Gulungan.');
  if(station==='tray'&&p.z<638.95||station==='knock'&&p.z>=638.5)return fail('Gunakan benda ini dari sisi loket yang sesuai.');
  s.focus='keyroom';
  switch(op){
    case 'door':k.entered=true;return ok('Pintu terbuka. Ikuti deretan loker menuju kaca loket.');
    case 'slip':if(k.first)return ok();k.first=true;return evidence('first','Carik pengembalian I',firstSlip);
    case 'inventory':if(k.inventory)return ok();k.inventory=true;return evidence('book','Inventaris pintu PP-04',inventoryText);
    case 'knock':k.knocked=true;k.ghostTime=0;k.trayOpen=false;return ok('Di balik kaca, Juru Kunci mengangkat sebuah gelang.');
    case 'tray':
      if(!k.knocked||k.ghostTime<ghostSeconds)return fail('Baki tertahan. Perhatikan tangan di kaca dari depan loket.');
      k.trayOpen=true;if(k.second)return ok();k.second=true;return evidence('second','Carik pengembalian II',secondSlip);
    case 'latch':if(p.z<629.3)return fail('Grendel berada di sisi ruang gantungan.');k.shortcut=true;return ok('Pintasan terbuka. Lampu periksa berada di seberang pintu.');
    case 'board':case 'desk':return ok();
  }
  if(station==='board'){
    if(!k.first||!k.inventory)return fail('Baca carik I dan buku inventaris untuk menyiapkan replika.');
    if(op==='undoPiece'){
      if(!k.lastPiece)return fail('Belum ada perpindahan keping yang bisa diurungkan.');
      const side=k.lastPiece.endsWith('A')?'hookA':'hookB',piece=k.lastPiece.startsWith('key')?'key':'tag';
      k[side]=k[side]==='empty'?piece:'empty';k.lastPiece='';return ok('Perpindahan keping terakhir diurungkan.');
    }
    if(op==='undo'){
      k.lastPiece='';
      k.stage=Math.max(0,k.stage-1);[k.hookA,k.hookB]=arrangements[k.stage];k.answered=false;return ok();
    }
    if(k.stage===4)return ok('Rekonstruksi selesai. Gunakan Mundur untuk mengulang.');
    if(k.stage===3&&!k.answered){
      if(op!=='stillA')return fail(op==='stillB'?'Carik I mencatat B-42 sudah kembali. Periksa tanda yang masih menggantung.':'Tunjukkan kunci yang masih dipinjam pada pengembalian pertama.');
      k.answered=true;return ok('Benar. Tanda peminjam B-17 masih di kait bundar.');
    }
    if(k.stage===3&&!k.second)return fail('Cari carik II di bawah baki untuk melanjutkan.');
    if(op==='confirm'){
      const [a,b]=arrangements[k.stage+1];
      if(k.hookA!==a||k.hookB!==b)return fail('Isi kait belum cocok dengan catatan kejadian ini.');
      k.lastPiece='';k.stage++;
      if(k.stage===4&&!k.solved){k.solved=true;return evidence('board','Rekonstruksi kait','Sesudah carik I, B-42 sudah di kait dan B-17 masih dipinjam.');}
      return ok();
    }
    if(op==='keyA'||op==='tagA'||op==='keyB'||op==='tagB'){
      const side=op.endsWith('A')?'hookA':'hookB',piece=op.startsWith('key')?'key':'tag';
      if(k[side]===piece)k[side]='empty';
      else if(k[side]==='empty')k[side]=piece;
      else return fail('Pindahkan isi kait ke baki dahulu.');
      k.lastPiece=op;
    }
    return ok();
  }
  if(k.reported)return ok();
  if(op==='certify'){
    if(!k.first||!k.second||!k.inventory||!k.solved)return fail('Lengkapi dua carik, buku inventaris dan rekonstruksi papan.');
    if(!matched(k))return fail('Cek kembali seri yang masuk pada tiap carik dan shift pada cap.');
    k.reported=true;return evidence('report','Laporan 12.15 · Kunci yang Pulang Dua Kali',keyReport);
  }
  if(op==='night'||op==='day')k.shift=op==='night'?'malam':'pagi';
  else if(op==='first17'||op==='first42')k.firstSerial=op==='first17'?'B-17':'B-42';
  else if(op==='second17'||op==='second42')k.secondSerial=op==='second17'?'B-17':'B-42';
  return ok();
}
