import type {HotelState} from './hotel-case';
import {payrollReport} from './payroll-case';
import {complaintReport,complaintStations,imprintName,imprintNumber,lampDirections,receiptText,
  type ComplaintAction,type ComplaintStation} from './complaint-case';

import {galleryRouteButton} from './queue-ui';

export type ComplaintPanel='claimPad'|'claimTray'|'claimDesk'|'claimReference';
export const complaintPanels:Partial<Record<ComplaintStation,ComplaintPanel>>={pad:'claimPad',tray:'claimTray',desk:'claimDesk'};
const button=(op:ComplaintAction,text:string,pressed?:boolean)=>
  '<button type="button" data-complaint="'+op+'"'+(pressed===undefined?'':' aria-pressed="'+pressed+'"')+'>'+text+'</button>';
const card=(name:string,text:string)=>'<section class="pay54-card"><small>'+name+'</small><p>'+text+'</p></section>';

export function complaintPanel(panel:ComplaintPanel,s:HotelState,p?:{x:number;z:number}|null,fromBag=false){
  const c=s.complaint;
  if(panel==='claimReference')return {title:'Rujukan kas · 11.15',content:card('LAPORAN KAS',payrollReport),buttons:''};
  if(panel==='claimTray')return {title:'Sobekan tanda terima',content:card('ARSIP PENGADUAN',c.receipt?receiptText:'Baki menunggu dari balik kisi.'),buttons:''};
  const target=panel==='claimPad'?complaintStations.pad:complaintStations.desk;
  const near=!!p&&Math.hypot(p.x-target.x,p.z-target.z)<=2.4;
  let content='',buttons='';
  if(panel==='claimPad'){
    if(fromBag){
      const marks=[c.number&&imprintNumber,c.name&&imprintName].filter(Boolean);
      content=marks.length?'<div class="claim55-paper" data-zoom="'+c.copyZoom+'" data-contrast="'+c.copyContrast+'"><small>SALINAN · TANDA PADA LEMBAR</small>'+marks.map(line=>'<section><strong>'+line+'</strong></section>').join('')+'</div>':'<p>Belum ada bagian yang ditandai di meja lampu.</p>';
      if(marks.length)buttons='<button data-copy-pref="copyZoom" aria-pressed="'+c.copyZoom+'">Perbesar salinan</button><button data-copy-pref="copyContrast" aria-pressed="'+c.copyContrast+'">Kontras tinggi</button>';
      return {title:'Salinan lembar alas',content,buttons};
    }
    const head=c.direction===3,body=c.direction===1;
    const section=(name:string,visible:boolean,marked:boolean,text:string,op:ComplaintAction)=>{
      const impression=visible?'<strong class="claim55-impression">'+text+'</strong>':'<span class="claim55-grooves" aria-label="Goresan belum terbaca">╵ ╴ ╵ ╶ ╵ ╴ ╵ ╶</span>';
      return '<section><small>'+name+'</small>'+impression+(marked?'<span class="claim55-mark">✓ Ditandai</span>':'')+
        (near?button(op,'Tandai '+name.toLowerCase()):'')+'</section>';
    };
    content='<p>Lampu dari <b>'+lampDirections[c.direction]+'</b>. Sorot lembar dari samping lalu pilih bagian yang terbaca.</p>'+
      (near?'<div class="hotel-buttons">'+button('left','◀ Putar kiri')+button('right','Putar kanan ▶')+
        button('zoom','Perbesar',c.zoom)+button('contrast','Kontras tinggi',c.contrast)+'</div>':'')+
      '<div class="claim55-paper" data-light="'+c.direction+'" data-zoom="'+c.zoom+'" data-contrast="'+c.contrast+'">'+
      section('Kepala formulir',head,c.number,imprintNumber,'markHead')+section('Isi keberatan',body,c.name,imprintName,'markBody')+'</div>';
    const otherMarks=[c.number&&!head&&imprintNumber,c.name&&!body&&imprintName].filter(Boolean);
    if(otherMarks.length)content+=card('TANDA PADA LEMBAR',otherMarks.join('<br>'));
    return {title:'Lembar alas · Biro Pengaduan',content,buttons};
  }
  if(c.number||c.name)content+=card('LEMBAR ALAS',[c.number&&imprintNumber,c.name&&imprintName].filter(Boolean).join('<br>'));
  if(c.receipt)content+=card('SOBEKAN DARI BAKI',receiptText);
  if(c.hypothesis)content+=card('DUGAAN','P-08 mungkin berkaitan dengan pengaduan upah Darman.');
  if(c.reported){content+=card('LAPORAN 11.30',complaintReport);buttons=galleryRouteButton;}
  else{
    content+='<p>Cocokkan nomor perkara pada kedua sumber. Apa yang terakhir tercatat tentang keberatan Darman?</p>';
    if(near){
      if(!c.hypothesis&&(c.number&&c.name||c.receipt))buttons+=button('hypothesis','Simpan dugaan');
      if(c.number&&c.name&&c.receipt)buttons+=button('resolved','Upah sudah dikembalikan kepada pemohon')+button('pending','Keberatan diterima dan menunggu pemeriksaan');
    }
  }
  return {title:'Meja pengaduan · Pencatatan perkara',content,buttons};
}

export const complaintStyles=`
#lt27-hotel-modal .claim55-paper{--relief:#705d46;background:linear-gradient(105deg,#d9c9a7,#eee4c8 60%,#b9ae90);border:1px solid #93836b;padding:12px 14px;margin:12px 0;color:#37342d;overflow-wrap:anywhere}
#lt27-hotel-modal .claim55-paper[data-light="1"]{background:linear-gradient(270deg,#ffefc2,#c3ab87)}
#lt27-hotel-modal .claim55-paper[data-light="3"]{background:linear-gradient(90deg,#ffefc2,#c3ab87)}
#lt27-hotel-modal .claim55-paper section{display:grid;gap:8px;padding:9px 0;border-bottom:1px dashed #998867}
#lt27-hotel-modal .claim55-paper section:last-child{border-bottom:0}
#lt27-hotel-modal .claim55-paper small{color:#4e493d}
#lt27-hotel-modal .claim55-paper strong{font:700 1.02rem/1.55 monospace;color:#504331;text-shadow:1px 1px #fff4d3,-1px -1px #a28966}
#lt27-hotel-modal .claim55-paper[data-zoom="true"] strong{font-size:1.5rem}
#lt27-hotel-modal .claim55-paper .claim55-grooves{color:var(--relief);letter-spacing:.13em;font-size:1.15rem}
#lt27-hotel-modal .claim55-paper button{justify-self:start;min-height:42px}
#lt27-hotel-modal .claim55-paper[data-contrast="true"]{background:#fff4cc}
#lt27-hotel-modal .claim55-paper[data-contrast="true"] strong{color:#191c18;text-shadow:none}
@media (prefers-contrast:more){#lt27-hotel-modal .claim55-paper strong{color:#101410;text-shadow:none}}
`;
