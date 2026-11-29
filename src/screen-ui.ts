import {dockRoute} from './dock-ui';
import type {HotelState} from './hotel-case';
import {gaugeReport} from './gauge-case';
import {installCard,frameArrow,frameCatch,screenReport,type ScreenAction} from './screen-case';

export type ScreenPanel='screenReference'|'screenLever'|'screenSamples'|'screenRim'|'screenSeam'|'screenCard'|'screenDesk';
export const screenRoute='<button type="button" data-map-route="h:screen/entrance">Tandai Pintu Bawah</button>';
const paper=(label:string,body:string)=>'<section class="pay54-card"><small>'+label+'</small><p>'+body+'</p></section>';
const button=(op:ScreenAction,name:string,selected=false)=>'<button type="button" data-screen="'+op+'" aria-pressed="'+selected+'">'+(selected?'✓ ':'')+name+'</button>';
const group=(label:string,choices:string)=>'<fieldset><legend>'+label+'</legend>'+choices+'</fieldset>';
export function screenPanel(panel:ScreenPanel,s:HotelState,bag:boolean,review=false){
  const v=s.screen;
  const flow={off:'Berhenti',room:'Ruang ukur → saluran buang',drain:'Saluran buang → ruang ukur'};
  const counts='Jahitan lurus · '+v.straight+' daun. Jahitan silang · '+v.cross+' daun.';
  switch(panel){
    case 'screenReference':return {title:'Rujukan awal · Laporan 12.45',content:paper('PINTU BAWAH · MISTAR PB-02',gaugeReport),buttons:screenRoute};
    case 'screenLever':return {title:'Tuas talang uji',content:paper('ARAH AIR',flow[v.flow]+'. '+(v.leaf==='off'?'Gabus tersedia di rak pelepas.':'Satu daun berada di talang.')),buttons:button('fromRoom','Dari ruang ukur',v.flow==='room')+button('stop','Hentikan air',v.flow==='off')+button('fromDrain','Dari saluran buang',v.flow==='drain')};
    case 'screenSamples':return {title:'Bingkai latihan T-01',content:paper(v.flipped?'BINGKAI DIBALIK':'BINGKAI TERPASANG',counts)+paper('CATATAN PERCOBAAN',[v.straight?'Dari ruang ukur, daun masuk kantong jahitan lurus.':'',v.cross?'Dari saluran buang, daun masuk kantong jahitan silang.':''].filter(Boolean).join(' ')||'Kedua kantong masih kosong.'),buttons:''};
    case 'screenRim':return {title:'Panah bingkai S-02',content:paper('DUDUKAN ASLI · SISI PANAH',frameArrow),buttons:''};
    case 'screenSeam':return {title:'Kantong asli S-02',content:paper('DUDUKAN ASLI · SISI JAHITAN',frameCatch),buttons:''};
    case 'screenCard':return {title:'Kartu pemasangan S-02',content:paper('BILIK PENGANGKAT · SHIFT MALAM',installCard),buttons:''};
    case 'screenDesk':{
      let content=v.reported?paper('LAPORAN 13.00',screenReport):'<p>Ke arah mana air pernah mengalir saat S-02 terpasang?</p>';
      if(v.straight||v.cross)content+=paper('TALANG UJI T-01',counts+(v.straight?' Dari ruang ukur → jahitan lurus.':'')+(v.cross?' Dari saluran buang → jahitan silang.':''));
      if(v.rim)content+=paper('PANAH PADA DUDUKAN',frameArrow);
      if(v.seam)content+=paper('KANTONG ASLI',frameCatch);
      if(v.card)content+=paper('KARTU PEMASANGAN',installCard);
      if(v.reported||bag)return {title:'Laporan galeri saringan · 13.00',content,buttons:v.reported?dockRoute:''};
      content+=group('Bingkai shift malam',button('idTest','T-01',v.meter==='T-01')+button('idOriginal','S-02',v.meter==='S-02'))
        +group('Kantong yang berisi daun asli',button('straightSeam','Jahitan lurus',v.stitch==='straight')+button('crossSeam','Jahitan silang',v.stitch==='cross'))
        +group('Arah aliran yang terbukti',button('towardDrain',flow.room,v.direction==='drain')+button('towardRoom',flow.drain,v.direction==='room'));
      if(review&&v.rim&&v.seam&&v.card&&v.straight&&v.cross){
        const error=v.meter!=='S-02'?[v.meter?'idTest':'idOriginal','pelat identitas',frameArrow]:v.stitch!=='cross'?[v.stitch?'straightSeam':'crossSeam','kantong asli',frameCatch]:v.direction!=='room'?[v.direction?'towardDrain':'towardRoom','hasil percobaan',counts+' Dari ruang ukur → jahitan lurus. Dari saluran buang → jahitan silang.']:null;
        if(error){const [control,title,body]=error;content+='<button data-screen-review="'+control+'">Periksa '+title+'</button><dialog data-screen-source aria-label="'+title+'">'+paper(title,body)+'<button data-paper-close>Kembali ke pilihan</button></dialog>';}
      }
      return {title:'Meja laporan galeri',content,buttons:button('certify','Sahkan laporan 13.00')};
    }
  }
}
