import type {HotelEffect,HotelState} from './hotel-case';

export const transitArea={minX:329.2,maxX:347.75,minZ:640,maxZ:654};
export const inTransit=(x:number,z:number)=>x>=transitArea.minX&&x<=transitArea.maxX&&z>=640&&z<=654;
export const transitEntry={x:346.4,z:641.65,yaw:Math.PI};
export const transitStations={
  gate:{x:346.55,z:639.98,title:'Buka pintu transit'},
  slip:{x:346.75,z:643.65,title:'Baca slip loket'},
  rail:{x:344.45,z:645.7,title:'Gunakan kendali rel'},
  desk:{x:339,z:642.35,title:'Periksa tujuan kiriman'},
  latch:{x:340.45,z:640.1,title:'Lepas kait ke rak pengering'},
};
export type Rack=1|2|3;
export type Pocket=`${Rack}${'W'|'E'}`;
export const pockets:Pocket[]=['1W','1E','2W','2E','3W','3E'];
export const pocketName=(id:Pocket)=>'Rak '+id[0]+' · '+(id[1]==='E'?'timur':'barat');
const tickets:Record<Pocket,string>={'1W':'T11','1E':'T12','2W':'T16','2E':'T17','3W':'T19','3E':'T20'};
export const slotX=(slot:number)=>331+3*slot;
export const rackSlot=(rack:Rack,gap:number)=>rack-1+(gap<rack?1:0);
export function pocketPoint(id:Pocket,gap:number){
  const slot=rackSlot(Number(id[0]) as Rack,gap),side=id[1]==='E'?1:-1;
  return {x:slotX(slot)+side*1.26,z:649.85,open:slot+side===gap,title:'Periksa kantong '+pocketName(id)};
}
export const transitReport='14.00 · Slip loket mencatat kiriman B-04/T17 pukul 23.26. Tanda terima T17 ditemukan di kantong timur rak 2. Kiriman B-04 diterima di sisi itu. Nama pengantarnya tidak tercantum.';
export const transitSlip='23.26 · Kiriman B-04 · T17. Kolom tujuan dibiarkan kosong.';
export const transitReceipt='T17 · Diterima. Tanda terima ini diambil dari kantong timur rak 2.';
export const newTransit=()=>({reference:false,entered:false,shortcut:false,gap:0,slip:false,read:[] as Pocket[],matched:false,choice:null as Pocket|null,ghost:'idle' as 'idle'|'waiting'|'visible'|'after',reported:false});
export type TransitState=ReturnType<typeof newTransit>;
export type TransitAction=keyof typeof transitStations|`move${Rack}`|`read${Pocket}`|`pick${Pocket}`|'match17'|'match16'|'file';
export type TransitCommand={kind:'transit';action:TransitAction};
export const transitAvailable=(s:HotelState)=>s.transit.reference||s.bottle.reported;
export function validTransit(v:TransitState){
  if(!v||!['reference','entered','shortcut','slip','matched','reported'].every(k=>typeof v[k as keyof TransitState]==='boolean'))return false;
  if(!Number.isInteger(v.gap)||v.gap<0||v.gap>3||!Array.isArray(v.read)||!v.read.every(id=>pockets.includes(id))||new Set(v.read).size!==v.read.length||v.choice!==null&&!pockets.includes(v.choice))return false;
  if(!['idle','waiting','visible','after'].includes(v.ghost)||(v.gap===2)!==(v.ghost!=='idle'))return false;
  if(!v.entered&&(v.reference||v.shortcut||v.gap||v.slip||v.read.length||v.choice))return false;
  return (!v.matched||v.slip&&v.read.includes('2E'))&&(!v.reported||v.matched&&v.choice==='2E');
}
export function transitNext(v:TransitState){
  if(!v.entered)return transitStations.gate;
  if(!v.slip)return transitStations.slip;
  if(v.read.includes('2E'))return transitStations.desk;
  if(v.gap===2)return {...pocketPoint('2E',2),x:slotX(2),title:'Periksa kantong di lorong terbuka'};
  return transitStations.rail;
}
export function transitObjective(v:TransitState){
  if(v.reported)return {title:'Laporan 14.00 selesai',detail:'Slip dan tanda terima tersimpan di Tas. Kait dalam bilik membuka tangga rak pengering.'};
  return {title:transitNext(v).title,detail:!v.entered?'Buka pintu di samping meja segel sumur.':!v.slip?'Periksa slip kiriman di loket penerimaan.':v.read.includes('2E')?'Bawa slip dan tanda terima ke bilik pemeriksa.':'Geser rak di ujung rel, lalu masuki lorong kosong untuk mencari tanda terima T17.'};
}
export function transitAction(s:HotelState,op:TransitAction,p?:{x:number;z:number}):HotelEffect{
  const v=s.transit,ok=(message='')=>({ok:true,message}),fail=(message:string)=>({ok:false,message});
  if(!transitAvailable(s)||(!v.entered&&op!=='gate'))return fail('Laporan 13.45 membuka pintu di sebelah meja segel.');
  const pocket=op.startsWith('read')?op.slice(4) as Pocket:null;
  if(pocket&&!pockets.includes(pocket))return fail('Kantong tidak dikenal.');
  const station=pocket?pocketPoint(pocket,v.gap):op.startsWith('move')?transitStations.rail:transitStations[op as keyof typeof transitStations]??transitStations.desk;
  if(!p||s.dock.aboard||Math.hypot(p.x-station.x,p.z-station.z)>2.05)return fail('Dekati tempat pemeriksaan.');
  s.focus='transit';
  if(pocket){
    if(!pocketPoint(pocket,v.gap).open||Math.abs(p.x-slotX(v.gap))>1.4)return fail('Masuki lorong yang menghadap kantong itu.');
    if(!v.read.includes(pocket))v.read.push(pocket);
    return ok(pocketName(pocket)+' · tanda terima '+tickets[pocket]+'.');
  }
  if(op.startsWith('move')){
    const slot=rackSlot(Number(op.slice(-1)) as Rack,v.gap);
    if(Math.abs(slot-v.gap)!==1)return fail('Rel terhalang. Pilih rak yang berbatasan dengan petak kosong.');
    v.gap=slot;v.ghost=slot===2?'waiting':'idle';
    return ok(slot===2?'Rel berhenti. Sepasang sepatu muncul di antara rak 1 dan 2.':'Rak bergeser. Lorong terbuka pada petak '+(slot+1)+'.');
  }
  if(op.startsWith('pick')){
    if(!v.reported)v.choice=op.slice(4) as Pocket;
    return ok();
  }
  switch(op){
    case 'gate':v.entered=true;return ok('Pintu transit terbuka. Slip kiriman ada di loket.');
    case 'slip':v.slip=true;return ok();
    case 'rail':case 'desk':return ok();
    case 'latch':if(p.z<640.48)return fail('Lepaskan kait dari dalam bilik.');v.shortcut=true;return ok('Pintu dan tangga balik terbuka menuju rak pengering.');
    case 'match16':case 'match17':
      if(!v.slip||!v.read.includes('2E'))return fail('Temukan slip loket dan tanda terima yang sesuai.');
      if(op!=='match17')return fail('Nomor ini berbeda dari nomor kiriman B-04.');
      v.matched=true;return ok('T17 cocok pada kedua dokumen.');
    case 'file':
      if(v.reported)return ok();
      if(!v.matched)return fail('Cocokkan nomor pada kedua dokumen dahulu.');
      if(v.choice!=='2E')return fail('Periksa kembali sisi rak tempat tanda terima ditemukan. Pilihanmu masih tersimpan.');
      v.reported=true;return {ok:true,message:'Laporan 14.00 tersimpan di Tas.',evidence:{id:'transit65_report',title:'Laporan ruang transit · 14.00',note:transitReport}};
  }
  return fail('Tindakan tidak tersedia.');
}
