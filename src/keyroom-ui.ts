import {patrolRoute} from './patrol-ui';
import type {HotelState} from './hotel-case';
import {workshopReport} from './workshop-case';
import {firstSlip,secondSlip,inventoryText,keyReport,events,type KeyAction,type KeyState} from './keyroom-case';
export type KeyPanel='keyReference'|'keyFirst'|'keySecond'|'keyInventory'|'keyBoard'|'keyDesk';
const card=(label:string,body:string)=>'<section class="pay54-card"><small>'+label+'</small><p>'+body+'</p></section>';
const button=(op:KeyAction,title:string,on=false)=>'<button type="button" data-keyroom="'+op+'"'+(on?' aria-pressed="true"':'')+'>'+(on?'✓ ':'')+title.replace(/B-(17|42)/g,'<span class="key58-serial">$&</span>')+'</button>';
export const keyRoute='<button type="button" data-map-route="h:keyroom/entrance">Tandai loket kunci</button>';
function replica(k:KeyState){
  const pieces=([['A','B-17','○'],['B','B-42','△']] as const).map(([side,serial,shape])=>{
    const hook=side==='A'?k.hookA:k.hookB;
    const parts=(['key','tag'] as const).map(kind=>({label:(kind==='key'?'Kunci ':'Tanda ')+serial,op:(kind+side) as KeyAction,on:hook===kind}));
    return {name:shape+' Kait '+serial,parts};
  });
  const move=(item:{op:KeyAction;label:string})=>button(item.op,item.label);
  return '<div class="key58-board">'+pieces.map(({name,parts})=>'<section><strong>'+name+'</strong>'+ (parts.filter(p=>p.on).map(move).join('')||'<i>Kosong</i>')+'</section>').join('')+'</div><section class="key58-tray"><strong>Baki replika</strong><div>'+pieces.flatMap(s=>s.parts.filter(p=>!p.on)).map(move).join(' ')+'</div></section>';
}
export function keyPanel(panel:KeyPanel,s:HotelState,bag:boolean){
 const k=s.keyroom;
 switch(panel){
  case 'keyReference':return {title:'Rujukan awal · Laporan 12.00',content:card('BENGKEL PITA PANGGIL',workshopReport),buttons:keyRoute};
  case 'keyFirst':return {title:'Carik pengembalian I',content:card('LOKER · CARIK I',firstSlip),buttons:''};
  case 'keySecond':return {title:'Carik pengembalian II',content:card('BAWAH BAKI · CARIK II',secondSlip),buttons:''};
  case 'keyInventory':return {title:'Buku inventaris kunci',content:card('HALAMAN PP-04',inventoryText),buttons:''};
  case 'keyBoard':{
    if(bag)return {title:'Rekonstruksi kait',content:card('PENGEMBALIAN PERTAMA','B-42 berada di kait segitiga. Tanda B-17 masih menggantung di kait bundar.'),buttons:''};
    if(!k.first||!k.inventory)return {title:'Papan pinjam-kembali',content:card('REPLIKA','Bawa carik I dari lorong loker dan baca buku inventaris di ruang ini.'),buttons:''};
    const question=k.stage===3&&!k.answered;
    const note=k.stage===4?'Kedua kunci kembali ke kait. Bawa hasilnya ke meja laporan.':question?'Pengembalian pertama selesai. Kunci mana yang masih dipinjam?':events[k.stage];
    let actions=question?button('stillA','B-17 · utama')+button('stillB','B-42 · cadangan'):k.stage<4?button('confirm','Periksa susunan'):'';
    if(k.lastPiece)actions+=button('undoPiece','Urungkan keping');
    actions+=button('undo',k.stage?'Mundur satu kejadian':'Kembalikan susunan awal');
    return {title:'Papan pinjam-kembali',content:card(k.stage===4?'REKONSTRUKSI SELESAI':'CATATAN SHIFT · '+(question?'SESUDAH CARIK I':(k.stage+1)+' / 4'),note)+replica(k)+(k.stage<4&&!question?'<p>Ketuk keping di kait untuk menaruhnya di baki. Ketuk keping di baki untuk menggantungnya.</p>':'')+(k.stage===2?card('CARIK I',firstSlip):k.stage===3&&k.second&&!question?card('CARIK II',secondSlip):''),buttons:actions};
  }
  case 'keyDesk':{
    let content=k.reported?card('LAPORAN 12.15',keyReport):'<p>Cocokkan kunci yang kembali pada masing-masing carik dengan inventaris pintu PP-04.</p>';
    if(k.first)content+=card('CARIK I',firstSlip);
    if(k.second)content+=card('CARIK II',secondSlip);
    if(k.inventory)content+=card('BUKU INVENTARIS',inventoryText);
    if(k.reported||bag)return {title:'Laporan akses bengkel · 12.15',content,buttons:k.reported?patrolRoute:''};
    content+=card('REKONSTRUKSI PAPAN',k.solved?'Urutan pengembalian diperiksa.':'Belum selesai.');
    for(const [label,field,a,b] of [['Seri carik I','firstSerial','first17','first42'],['Seri carik II','secondSerial','second17','second42']] as const)
      content+='<fieldset><legend>'+label+'</legend>'+button(a,'B-17',k[field]==='B-17')+button(b,'B-42',k[field]==='B-42')+'</fieldset>';
    content+='<fieldset><legend>Shift pengembalian</legend>'+button('day','Pagi',k.shift==='pagi')+button('night','Malam Darman',k.shift==='malam')+'</fieldset>';
    return {title:'Meja laporan akses bengkel',content,buttons:button('certify','Sahkan laporan 12.15')};
  }
 }
}
export const keyStyles=`
#lt27-hotel-modal .key58-board{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.4rem}
.key58-serial{white-space:nowrap}.key58-board section,.key58-tray{padding:.55rem;background:#334437;border:1px solid #ad9366}.key58-board section strong,.key58-tray strong{display:block}.key58-tray{margin-top:.5rem;background:#493e31}
#lt27-hotel-modal [data-keyroom]{min-height:44px;max-width:100%;white-space:normal;overflow-wrap:anywhere;margin:.15rem}
`;
