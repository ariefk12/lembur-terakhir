import {bottleReport} from './bottle-case';
import {pockets,pocketName,rackSlot,transitReport,transitSlip,transitReceipt,type Rack,type TransitAction,type TransitState} from './transit-case';
export type TransitPanel='transitReference'|'transitSlip'|'transitReceipt'|'transitRail'|'transitDesk'|'transitReport';
export const transitRoute='<button data-map-route="h:transit/gate">Tandai pintu transit</button>';
const button=(op:TransitAction,label:string)=>'<button type="button" data-transit="'+op+'">'+label+'</button>';
export function transitPanel(panel:TransitPanel,v:TransitState){
  let title='',content='',buttons='';
  switch(panel){
    case 'transitReference':title='Rujukan awal · Laporan 13.45';content='<p>'+bottleReport+'</p>';buttons=transitRoute;break;
    case 'transitSlip':title='Slip loket penerimaan';content='<p>'+transitSlip+'</p>';break;
    case 'transitReceipt':title='Tanda terima T17';content='<p>'+transitReceipt+'</p>';break;
    case 'transitReport':title='Laporan ruang transit · 14.00';content='<p>'+transitReport+'</p>';break;
    case 'transitRail':{
      title='Kendali rel';const rackIds=[1,2,3] as Rack[];
      const cells=[0,1,2,3].map(i=>{const rack=rackIds.find(r=>rackSlot(r,v.gap)===i);return '<span>'+(rack?'Rak '+rack:'Lorong')+'</span>';}).join('');
      content='<p>Barat ← rel → Timur</p><div class="transit-track">'+cells+'</div><p>Geser satu rak ke petak kosong, lalu berjalan ke kantong di sisinya.</p>';
      if(v.ghost==='waiting')content+='<p>Sepasang sepatu tampak di antara rak 1 dan 2. Lihat kolongnya dari ujung rel.</p>';
      buttons=rackIds.map(r=>button(('move'+r) as TransitAction,'Geser rak '+r)).join('');break;
    }
    case 'transitDesk':
      title='Bilik pemeriksa';
      if(v.reported){content='<p>'+transitReport+'</p>';break;}
      content=(v.slip?'<p>'+transitSlip+'</p>':'<p>Ambil slip di loket.</p>')+(v.read.includes('2E')?'<p>Tanda terima · T17</p>':'<p>Cari tanda terima di kantong rak.</p>');
      if(v.matched)content+='<p>✓ Nomor kiriman cocok</p>';
      else if(v.slip&&v.read.includes('2E'))content+='<p>Nomor mana yang menghubungkan kedua dokumen?</p><div class="hotel-buttons">'+button('match16','T16')+button('match17','T17')+'</div>';
      content+='<p>Tempat penerimaan · '+(v.choice?pocketName(v.choice):'pilih sisi rak')+'</p>';
      buttons=pockets.map(id=>button(('pick'+id) as TransitAction,pocketName(id))).join('')+button('file','Sahkan laporan 14.00');break;
  }
  return {title,content,buttons};
}
