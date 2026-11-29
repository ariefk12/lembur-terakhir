import type {HotelState} from './hotel-case';
import {complaintReport} from './complaint-case';
import {calls,issueText,tapeText,queueReport,type QueueAction} from './queue-case';

export type QueuePanel='queueBoard'|'queueBook'|'queueDesk'|'queueReference'|'queueTicket';
const button=(op:QueueAction,text:string,disabled=false)=>'<button type="button" data-queue="'+op+'"'+(disabled?' disabled':'')+'>'+text+'</button>';
const card=(tag:string,text:string)=>'<section class="pay54-card"><small>'+tag+'</small><p>'+text+'</p></section>';
export const galleryRouteButton='<button type="button" data-map-route="h:queue/entrance">Tandai pintu Galeri Antrean</button>';

export function queuePanel(panel:QueuePanel,s:HotelState,fromBag:boolean){
  const q=s.queue;
  if(panel==='queueReference')return {title:'Rujukan pengaduan · 11.30',content:card('BIRO PENGADUAN',complaintReport),buttons:galleryRouteButton};
  if(panel==='queueTicket')return {title:'Karcis kunjungan',content:'<div class="queue57-ticket"><strong>K-01</strong><span>'+ (q.service>=1?'◉　Bekas lubang':'▧　Tepi utuh')+'</span></div>'+card('KUNJUNGAN HARI INI',q.service>=1?'Penjaga telah melubangi karcismu.':q.offered?'Karcis berada di penjepit.':'Simpan untuk penjepit di ujung antrean.'),buttons:''};
  if(panel==='queueBook')return {title:'Buku penerbitan karcis',content:card('ARSIP · SHIFT MALAM','P-07 · C-23<br><strong>'+issueText+'</strong><br>P-09 · C-25'),buttons:''};
  let content='',buttons='';
  if(panel==='queueBoard'){
    if(fromBag)return {title:'Salinan urutan panggil',content:card('PITA ARSIP',tapeText),buttons:''};
    if(!q.mounted)return {title:'Pembaca pita panggilan',content:card('PITA ARSIP','Gulungan bertanda “Shift malam Darman” terikat di samping engkol.'),buttons:button('mount','Pasang pita arsip')};
    const value=calls[q.index];
    const plate=value??calls[q.index-1];
    content='<div class="queue56-machine"><small>PAPAN PANGGIL</small><strong>'+plate+'</strong></div>'+
      '<div class="queue56-tape" data-notch="'+q.index+'"><small>▼ JARUM · TAKIK '+(q.index+1)+' / '+calls.length+'</small><div class="queue57-window">'+[-1,0,1].map(offset=>{
        const i=q.index+offset,edge=i<0||i>=calls.length;
        return '<span class="'+(offset===0?'under-needle':'')+'"><small>'+(['Sebelum','Di jarum','Sesudah'][offset+1])+'</small><b>'+(edge?'—':calls[i]?'●':'▬')+'</b>'+ (edge?'Tepi':calls[i]??'Utuh')+'</span>';
      }).join('')+'</div><small>'+(value?'Lubang cetak · '+value:'Tanpa lubang cetak')+'</small></div>'+
      '<div class="hotel-buttons">'+button('prev','◀ Mundur',q.index===0)+button('next','Maju ▶',q.index===calls.length-1)+'</div>'+
      card('TANDA PEMERIKSAAN','Sebelum · '+(calls[q.before]??'—')+'<br>Sesudah · '+(calls[q.after]??'—')+'<br>Takik kosong · '+(q.blank?'diperiksa':'belum diperiksa'));
    if(q.archived)content+=card('SALINAN TERSIMPAN',tapeText);
    else buttons=button('inspect','Periksa takik')+button('before','Tandai sebelum')+button('after','Tandai sesudah')+button('archive','Simpan urutan');
    return {title:'Pembaca pita panggilan',content,buttons};
  }
  if(q.book)content+=card('BUKU PENERBITAN',issueText);
  if(q.archived)content+=card('PITA PANGGIL',tapeText);
  if(q.reported)content+=card('LAPORAN 11.45',queueReport);
  else if(q.archived&&q.book&&!fromBag){content+='<p>Apa yang terbukti tentang giliran Darman?</p>';buttons=button('abandoned','Darman meninggalkan antrean')+button('skipped','Nomor Darman terlewati saat pemanggilan');}
  else content+='<p>Untuk mengesahkan laporan, cocokkan karcis di buku dengan urutan dari pita arsip.</p>';
  if(q.reported)buttons='<button data-map-route="h:workshop/entrance">Tandai pintu jembatan servis</button>';
  return {title:'Meja laporan pemanggilan',content,buttons};
}
export const queueStyles=`
#lt27-hotel-modal .queue56-machine,#lt27-hotel-modal .queue56-tape{display:grid;gap:.45rem;text-align:center;margin:.8rem 0;padding:.8rem;line-height:1.45}
#lt27-hotel-modal .queue56-machine{background:#26372e;border:2px solid #b49b68;color:#ffeab7}
#lt27-hotel-modal .queue56-machine strong{font:bold 2rem monospace;letter-spacing:.16em}
#lt27-hotel-modal .queue56-tape{background:#e6d6af;color:#2f2c24;border-block:3px dotted #7d7157}
#lt27-hotel-modal .queue56-tape small{color:#504632}
.queue57-window{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:stretch}.queue57-window span{padding:.25em .1em;border:1px dashed #71674f}.queue57-window b,.queue57-window small{display:block}.queue57-window .under-needle{outline:2px solid #453315;outline-offset:-2px}.queue57-window b{font-size:1.3em}
.queue57-ticket{background:#e7d2a5;color:#292920;display:flex;align-items:center;justify-content:space-between;padding:1rem;border-inline:3px dotted #6e5939}.queue57-ticket strong{font: bold 1.6rem monospace}
@media(prefers-reduced-motion:no-preference){body:not(.lt-comfort-reduced-effects) .queue57-window.advance{animation:q57feed .18s ease-out}body:not(.lt-comfort-reduced-effects) .queue57-window.rewind{animation:q57back .18s ease-out}}
@keyframes q57feed{from{transform:translateX(6%)}}@keyframes q57back{from{transform:translateX(-6%)}}
#lt27-hotel-modal [data-queue],#lt27-hotel-modal [data-copy-pref]{min-height:44px}
`;
