import type {HotelEffect, HotelState} from './hotel-case';

export const workshopAreas={
  bridge:{minX:371.8,maxX:375.2,minZ:605,maxZ:613},
  pedal:{minX:370,maxX:382,minZ:613,maxZ:629},
  store:{minX:382,maxX:391,minZ:613,maxZ:629},
  passage:{minX:385.5,maxX:388.5,minZ:605,maxZ:613},
};
export const workshopEntry={x:373.5,z:603.4,yaw:Math.PI};
export const workshopStations={
  door:{x:373.5,z:605,title:'Buka pintu jembatan servis'},
  machine:{x:374.5,z:618.4,title:'Operasikan mesin dua pedal'},
  lamp:{x:371.3,z:623.6,title:'Periksa pita di bawah lampu'},
  power:{x:379.4,z:618.4,title:'Sakelar daya mesin'},
  drawer:{x:388.8,z:626.8,title:'Buka laci kartu pencatat'},
  desk:{x:388.8,z:618.8,title:'Sejajarkan kartu dan pita arsip'},
  latch:{x:387,z:606,title:'Geser grendel ke galeri'},
};
export const cardRecords=['Lubang + maju','Lubang + maju','Maju saja','Lubang + maju','Lubang + maju'];
export const archiveId='PP-04 · Shift malam Darman · Gulungan C';
export const workshopReport='12.00 · Pada PP-04, kartu pencatat shift malam Darman merekam injakan pedal maju saja di antara cetakan C-23 dan C-25. Kertas maju satu takik tanpa membuat lubang untuk C-24. Kartu tidak mencatat nama operator.';
export function newWorkshop(){return {reference:false,entered:false,mounted:false,tape:'',lastTape:'',sample:false,power:true,walk:0,card:false,shortcut:false,machineId:'',shift:'',left:0,right:0,reported:false};}
export type WorkshopState=ReturnType<typeof newWorkshop>;
export type WorkshopStation=keyof typeof workshopStations;
export type WorkshopAction=WorkshopStation|'mount'|'punch'|'feed'|'inspect'|'pp04'|'pp09'|'night'|'day'|`left${1|2|3|4|5}`|`right${1|2|3|4|5}`|'certify';
export type WorkshopCommand={kind:'workshop';action:WorkshopAction};
export const workshopAvailable=(s:HotelState)=>s.workshop.reference||s.queue.reported;
export const walkSeconds=8;
const matched=(w:WorkshopState)=>w.card&&w.machineId==='PP-04'&&w.shift==='malam'&&w.left===2&&w.right===4;
export function validWorkshop(w:WorkshopState){
  return !!w&&['reference','entered','mounted','sample','power','card','shortcut','reported'].every(k=>typeof w[k as keyof WorkshopState]==='boolean')
    &&typeof w.lastTape==='string'&&/^[PF]{0,3}$/.test(w.lastTape)&&(!w.lastTape||w.mounted)
    &&typeof w.tape==='string'&&/^[PF]{0,3}$/.test(w.tape)&&(!w.tape||w.mounted)&&(!w.sample||w.mounted)
    &&Number.isFinite(w.walk)&&w.walk>=0&&w.walk<=walkSeconds&&(!w.power||w.walk===0)
    &&['','PP-04','PP-09'].includes(w.machineId)&&['','malam','pagi'].includes(w.shift)&&[w.left,w.right].every(v=>Number.isInteger(v)&&v>=0&&v<=5)
    &&(!(w.left||w.right||w.machineId||w.shift)||w.card)&&(!w.reported||matched(w))
    &&(w.entered||(!w.mounted&&w.power&&!w.card&&!w.shortcut));
}
export function stationFor(op:WorkshopAction):WorkshopStation{
  if(op in workshopStations)return op as WorkshopStation;
  if(['mount','punch','feed'].includes(op))return 'machine';
  return op==='inspect'?'lamp':'desk';
}
export function workshopNext(w:WorkshopState):WorkshopStation{
  if(w.reported)return 'desk';
  if(!w.entered)return 'door';
  if(!w.sample)return w.tape==='PFP'?'lamp':'machine';
  if(!w.card)return w.power?'power':'drawer';
  return 'desk';
}
export function workshopObjective(w:WorkshopState){
  const hints={door:'Di belakang pembaca pita, buka pintu menuju jembatan beratap.',machine:'Pasang gulungan latihan. Coba buat dua lubang yang mengapit satu takik utuh.',lamp:'Bawa pita latihan ke lampu periksa di dinding barat.',power:'Matikan daya. Perhatikan sepatu di bawah meja pedal.',drawer:'Ikuti bekas tapak yang melewati rak sampai laci di ujung gudang.',desk:'Cocokkan label gulungan dan kartu. Temukan baris untuk kedua cetakan di meja arsip.',latch:'Geser grendel dari dalam lorong gudang.'};
  const key=workshopNext(w);
  return w.reported?{title:'Satu Takik Tanpa Bunyi selesai · 12.00',detail:'Baca kembali laporan dan kedua sumbernya di Tas.'}:{title:workshopStations[key].title,detail:hints[key]};
}
export function workshopAction(s:HotelState,op:WorkshopAction,p?:{x:number;z:number;y?:number}):HotelEffect{
  const w=s.workshop,station=stationFor(op),at=workshopStations[station];
  const fail=(message:string)=>({ok:false,message}),ok=(message='')=>({ok:true,message});
  const found=(id:string,title:string,note:string)=>({ok:true,message:note,evidence:{id:'workshop57_'+id,title,note}});
  if(!workshopAvailable(s))return fail('Baca laporan pemanggilan 11.45 dahulu.');
  if(!p||Math.abs(p.y??0)>.85||Math.hypot(p.x-at.x,p.z-at.z)>2.45)return fail('Dekati '+at.title.toLowerCase()+'.');
  if(station!=='door'&&!w.entered)return fail('Masuk melalui pintu belakang bilik.');
  s.focus='workshop';
  switch(op){
    case 'door':w.entered=true;return ok('Jembatan servis terbuka. Di ujungnya tampak kaca bengkel.');
    case 'machine':case 'desk':case 'lamp':return ok();
    case 'mount':if(w.tape)w.lastTape=w.tape;w.mounted=true;w.tape='';return ok('Gulungan latihan kosong terpasang.');
    case 'punch':case 'feed':
      if(!w.power)return fail('Nyalakan daya mesin untuk menggerakkan pedal.');
      if(!w.mounted||w.tape.length===3)return fail('Pasang gulungan latihan kosong.');
      w.tape+=op==='punch'?'P':'F';return ok(op==='punch'?'Pelubang turun. Kertas maju satu takik.':'Kertas maju satu takik.');
    case 'inspect':
      if(w.tape!=='PFP')return fail('Lampu belum memperlihatkan lubang–utuh–lubang. Coba pita baru di mesin.');
      if(w.sample)return ok('Pita uji menunjukkan satu langkah maju tanpa cetakan.');
      w.sample=true;return found('sample','Dugaan dari pita latihan','Pedal maju saja dapat meninggalkan satu takik utuh di antara dua lubang.');
    case 'power':w.power=!w.power;w.walk=0;return ok(w.power?'Mesin hidup. Sepatu kembali ke pedal.':'Pedal berhenti. Sepatu Operator Tanpa Kursi melangkah sendiri.');
    case 'drawer':
      if(w.card)return ok();
      if(w.power||w.walk<walkSeconds)return fail('Laci-laci serupa tertutup debu. Ikuti sepatu sampai berhenti.');
      w.card=true;return found('card','Kartu pencatat injakan',archiveId+' · Lima baris injakan, dua cap register.');
    case 'latch':
      if(p.z<605.3)return fail('Grendel berada di sisi gudang.');
      w.shortcut=true;return ok('Grendel terbuka. Lorong ini kembali ke galeri.');
  }
  if(!w.card||!(s.queue.archived||w.reference))return fail('Bawa kartu pencatat dan pita arsip shift ini ke meja.');
  if(w.reported)return ok();
  if(op==='certify'){
    if(!matched(w))return fail('Periksa nomor mesin, shift serta baris yang berimpit dengan C-23 dan C-25.');
    w.reported=true;return found('report','Laporan 12.00 · Satu Takik Tanpa Bunyi',workshopReport);
  }
  if(op==='pp04'||op==='pp09')w.machineId=op==='pp04'?'PP-04':'PP-09';
  else if(op==='day'||op==='night')w.shift=op==='night'?'malam':'pagi';
  else if(op.startsWith('left'))w.left=Number(op.slice(4));
  else if(op.startsWith('right'))w.right=Number(op.slice(5));
  return ok();
}
