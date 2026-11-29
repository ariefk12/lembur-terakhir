import {piasRoutes} from './pias-ui';
import type {HotelState} from './hotel-case';
import {screenReport} from './screen-case';
import {gaugeReport} from './gauge-case';
import {notchName,litSide,reflectionNote,signalPhoto,signalFinding} from './signal-case';
import {dockDocs} from './dock-case';
export type DockPanel='dockReference'|'dockHeightReport'|'dockHull'|'dockPost'|'dockLog'|'dockPhoto'|'dockDesk'|'dockSignalLamp'|'dockSignalBook'|'dockSignalPrint';
export const dockRoute='<button type="button" data-map-route="h:dock/entrance">Tandai tangga dermaga</button>';
const paper=(title:string,body:string)=>'<section class="pay54-card"><small>'+title+'</small><p>'+body+'</p></section>';
function image(rotation:number,overlay:boolean,zoom=false){
 const strokes='M-24 -36v72 M24 -36v12 m0 13v47';
 return '<svg viewBox="'+(zoom?'45 12 110 96':'0 0 200 120')+'" style="display:block;width:min(100%,320px);max-height:28dvh;margin:.25em auto;background:#c8c2a9" role="img" aria-label="Foto dua alur vertikal. Celah di bagian atas garis kanan.'+(overlay?' Sketsa diputar '+rotation*90+' derajat.':'')+'"><g transform="translate(100 60)" fill="none"><path d="'+strokes+'" stroke="#363934" stroke-width="8"/>'+(overlay?'<g transform="rotate('+rotation*90+')"><path d="'+strokes+'" stroke="#99392c" stroke-width="3" stroke-dasharray="4 2"/></g>':'')+'</g></svg>';
}
const button=(action:string,title:string)=>'<button type="button" data-dock="'+action+'">'+title+'</button>';
const printFigure='<svg viewBox="0 0 238 85" role="img" aria-label="Foto 23.22. Penunjuk di takik segitiga dan celah penutup terbuka." style="display:block;width:100%;max-height:18dvh;background:#cac7b2"><g fill="none" stroke="#39423e" stroke-width="3"><path d="M28 59h78V26H28z M44 30h43v9H44z M43 45h46 M43 50h46"/><path d="M136 55l12-21 12 21z M185 35h20v20h-20z M151 68l-3-13"/></g><text x="9" y="78" font-size="10" fill="#353a32">POS SINYAL · 23.22</text></svg>';
function fieldNotes(v:HotelState['dock']['signal']){
  const rows=(['triangle','square'] as const).map(notch=>{
    const cells=(['west','east'] as const).map(side=>'<td>'+(!v.observations.includes(`${notch}-${side}`)?'Belum diamati':litSide(notch)===side?'Celah terang':'Punggung seng')+'</td>');
    return '<tr><th scope="row">'+notchName[notch]+'</th>'+cells.join('')+'</tr>';
  });
  return '<table class="pias-sightings"><thead><tr><th>Takik</th><th scope="col">Barat</th><th scope="col">Timur</th></tr></thead><tbody>'+rows.join('')+'</tbody></table>'+(v.sawReflection?'<p>'+reflectionNote+'</p>':'');
}
export function dockPanel(id:DockPanel,s:HotelState,bag:boolean, sketch={overlay:true,zoom:false}){
 const v=s.dock;
 switch(id){
 case 'dockReference':return {title:'Rujukan awal · Laporan 13.00',content:paper('GALERI SARINGAN',screenReport),buttons:dockRoute};
 case 'dockHeightReport':return {title:'Rujukan awal · Laporan 12.45',content:paper('PINTU BAWAH',gaugeReport),buttons:''};
 case 'dockHull':return {title:'Haluan perahu P-03',content:paper('POS BARAT',dockDocs.hull),buttons:''};
 case 'dockPost':return {title:'Bantalan tiang timur',content:paper('KAPUR PEMERIKSAAN',dockDocs.post),buttons:''};
 case 'dockLog':return {title:'Buku jaga dermaga',content:paper('LEMBAR SHIFT MALAM',dockDocs.log),buttons:''};
 case 'dockPhoto':return {title:'Foto tiang timur',content:image(0,false)+paper('CETAKAN · 23.23',dockDocs.photo),buttons:''};
 case 'dockSignalLamp':{
  const lamp=v.signal;
  return {title:'Kap lentera · Pos Sinyal',content:paper('PENUNJUK KAP',notchName[lamp.notch]+' · Penutup '+(lamp.open?'terbuka':'tertutup'))+'<p>Uji kap dari kedua pelataran. Sesudah melihat celah terang, kembali dan tutup lentera. Perhatikan air di bawah pagar.</p>',buttons:bag?'':button('turnCap','Putar ke '+notchName[lamp.notch==='triangle'?'square':'triangle'])+button('shutter',lamp.open?'Tutup penutup':'Buka penutup')};
 }
 case 'dockSignalPrint':return {title:'Foto perawatan · 23.22',content:printFigure+paper('POS SINYAL',signalPhoto),buttons:''};
 case 'dockSignalBook':{
  const lamp=v.signal;
  let content=lamp.filed?paper('LAMPIRAN LAPORAN 13.15',signalFinding):'<p>Pelataran mana yang menghadap celah pada pukul 23.22?</p>';
  if(lamp.photo)content+='<details'+(lamp.filed||bag?'':' open')+'><summary>Lihat lagi foto 23.22</summary>'+printFigure+paper('FOTO PERAWATAN',signalPhoto)+'</details>';
  else if(!bag)content+=button('readPrint','Periksa foto perawatan 23.22');
  content+='<h3>Pengamatan lapangan</h3>'+fieldNotes(lamp);
  return {title:lamp.filed?'Lampiran 13.15 · Garis pandang':'Buku lapangan Pos Sinyal',content,buttons:lamp.filed?piasRoutes:bag?'':button('answerWest','Tandai pelataran barat')+button('answerEast','Tandai pelataran timur')};
 }
 case 'dockDesk':{
  let content=v.reported?paper('LAPORAN 13.15',dockDocs.report):'<p>Putar sketsa sampai kedua celah bertemu.</p>';
  if(v.photo){
    content+=image(v.rotation,v.hull&&sketch.overlay,sketch.zoom)+'<div class="hotel-buttons">';
    if(v.hull&&!bag&&!v.reported)content+=button('rotate','Putar sketsa 90°');
    if(v.hull)content+='<button data-dock-view="overlay" aria-pressed="'+sketch.overlay+'">'+(sketch.overlay?'Dengan sketsa':'Foto saja')+'</button>';
    content+='<button data-dock-view="zoom" aria-pressed="'+sketch.zoom+'">'+(sketch.zoom?'Ukuran awal':'Perbesar foto')+'</button></div>';
    if(v.hull&&sketch.overlay)content+='<p>Sketsa '+v.rotation*90+'° · celah di '+['kanan atas','kanan bawah','kiri bawah','kiri atas'][v.rotation]+'.</p>';
  }
  for(const key of ['hull','post','log','photo'] as const)if(v[key])content+='<details><summary>'+({hull:'Haluan P-03',post:'Tiang timur',log:'Buku jaga',photo:'Foto tiang'})[key]+'</summary><p>'+dockDocs[key]+'</p></details>';
  const buttons=v.reported?'<button data-map-route="h:dock/signalGate">Tandai pintu Pos Sinyal</button><button data-map-route="h:pias/entrance">Menuju Rumah Pias</button>':bag?'':button('certify','Sahkan laporan 13.15');
  return {title:'Meja rumah jaga · 13.15',content,buttons};
 }}
}
