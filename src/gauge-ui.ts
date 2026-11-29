import type {HotelState} from './hotel-case';
import {gaugeCard,gaugeRuler,gaugeReport,type GaugeAction} from './gauge-case';
import {screenRoute} from './screen-ui';
import {patrolReport} from './patrol-case';

export type GaugePanel='gaugeReference'|'gaugeCard'|'gaugeRuler'|'gaugeDesk';
export const gaugeRoute='<button type="button" data-map-route="h:gauge/entrance">Tandai pagar servis</button>';
const paper=(heading:string,body:string)=>'<section class="pay54-card"><small>'+heading+'</small><p>'+body+'</p></section>';
const choice=(op:GaugeAction,text:string,on=false)=>'<button type="button" data-gauge="'+op+'" aria-pressed="'+on+'">'+(on?'✓ ':'')+text+'</button>';
export function gaugePanel(panel:GaugePanel,s:HotelState,bag:boolean,review=false){
  const g=s.gauge;
  if(panel==='gaugeReference')return {title:'Rujukan awal · Laporan 12.30',content:paper('GARDU POMPA · RONDA R-03',patrolReport),buttons:gaugeRoute};
  if(panel==='gaugeRuler')return {title:'Mistar pada kusen Pintu Bawah',content:paper('PEMERIKSAAN LAPANGAN',gaugeRuler),buttons:''};
  if(panel==='gaugeCard')return {title:'Kartu inspeksi',content:paper('PB-02 · LEMBAR PETUGAS MALAM',gaugeCard),buttons:''};
  let content=g.reported?paper('LAPORAN 12.45',gaugeReport):'<p>Kapan permukaan air sempat melewati ambang Pintu Bawah?</p>';
  if(g.card)content+=paper('KARTU INSPEKSI',gaugeCard);
  if(g.ruler)content+=paper('MISTAR DI KUSEN',gaugeRuler);
  if(g.reported||bag)return {title:'Laporan Pintu Bawah · 12.45',content,buttons:g.reported?screenRoute:''};
  const group=(name:string,buttons:string)=>'<fieldset><legend>'+name+'</legend>'+buttons+'</fieldset>';
  content+=group('Mistar pada kartu',choice('training','LT-01',g.meter==='LT-01')+choice('original','PB-02',g.meter==='PB-02'))
    +group('Posisi puncak',choice('above','Di atas ambang',g.relation==='above')+choice('below','Di bawah ambang',g.relation==='below'))
    +group('Penanda dinolkan',choice('from18','23.18',g.from==='23.18')+choice('from19','23.19',g.from==='23.19'))
    +group('Penanda dibaca kembali',choice('until24','23.24',g.until==='23.24')+choice('until26','23.26',g.until==='23.26'));
  if(review&&g.card&&g.ruler){
    const wrong=g.meter!=='PB-02'?(g.meter?'training':'original'):g.relation!=='above'?(g.relation?'below':'above'):g.from!=='23.19'?(g.from?'from18':'from19'):g.until!=='23.24'?(g.until?'until26':'until24'):null;
    if(wrong){
      const ruler=['above','below','original','training'].includes(wrong);
      const name=ruler?'mistar PB-02':'kartu inspeksi';
      content+='<button type="button" data-gauge-review="'+wrong+'">Periksa '+name+'</button><dialog data-gauge-source aria-label="'+name+'">'+paper(name.toUpperCase(),ruler?gaugeRuler:gaugeCard)+'<button type="button" data-paper-close>Kembali ke pilihan</button></dialog>';
    }
  }
  return {title:'Meja inspeksi Pintu Bawah',content,buttons:choice('certify','Sahkan laporan 12.45')};
}
