import type {HotelState} from './hotel-case';
import {keyRoute} from './keyroom-ui';
import {queueReport,tapeText} from './queue-case';
import {archiveId,cardRecords,workshopReport,type WorkshopAction} from './workshop-case';
export type WorkshopPanel='workshopReference'|'workshopArchive'|'workshopMachine'|'workshopLamp'|'workshopCard'|'workshopDesk';
const card=(label:string,body:string)=>'<section class="pay54-card"><small>'+label+'</small><p>'+body+'</p></section>';
const button=(action:WorkshopAction,label:string,selected=false)=>'<button type="button" data-workshop="'+action+'"'+(selected?' aria-pressed="true"':'')+'>'+label+'</button>';
const marks=(tape:string)=>'<div class="work57-strip">'+Array.from({length:3},(_,i)=>'<span><b>'+({P:'●',F:'▬'}[tape[i]]??'·')+'</b>'+({P:'Lubang',F:'Utuh'}[tape[i]]??'Belum maju')+'</span>').join('')+'</div>';
const archive=()=>card('LABEL GULUNGAN · '+archiveId,tapeText)+'<p>Urutan lima takik pada gulungan C</p><ol><li>C-22</li><li>C-23 · cap register I</li><li>Utuh</li><li>C-25 · cap register II</li><li>C-26</li></ol>';
const recorder=()=>card('KARTU PENCATAT · PP-04','Shift malam Darman · Gulungan C. Cap register I dan II dipindahkan dari tepi pita saat pemasangan.')+'<ol>'+cardRecords.map((r,i)=>'<li>'+r+(i===1?' · cap I':i===3?' · cap II':'')+'</li>').join('')+'</ol>';
export function workshopPanel(panel:WorkshopPanel,s:HotelState,bag:boolean){
  const w=s.workshop;let content='',buttons='';
  switch(panel){
    case 'workshopReference':return {title:'Rujukan awal · Laporan 11.45',content:card('GALERI ANTREAN',queueReport),buttons:'<button data-map-route="h:workshop/entrance">Tandai pintu jembatan</button>'};
    case 'workshopArchive':return {title:'Pita arsip · Gulungan C',content:archive(),buttons:''};
    case 'workshopCard':return {title:'Kartu pencatat injakan',content:recorder(),buttons:''};
    case 'workshopMachine':
      content=card('PP-04 · MEJA PEDAL',w.power?'Daya menyala. Setiap injakan memajukan kertas satu takik.':'Daya padam. Sakelar berada di sebelah timur meja.');
      if(w.mounted)content+=card('GULUNGAN TERPASANG','Langkah pada pita latihan saat ini.')+marks(w.tape);
      if(w.lastTape)content+='<details><summary>Lihat contoh latihan sebelumnya</summary>'+marks(w.lastTape)+'</details>';
      buttons=button('mount',w.mounted?'Ganti pita latihan':'Pasang pita latihan');
      if(w.mounted&&w.power&&w.tape.length<3)buttons+=button('punch','Pedal kiri · Lubangi dan majukan')+button('feed','Pedal kanan · Maju saja');
      if(w.tape.length===3)content+='<p>Bawa hasilnya ke lampu periksa di dinding barat.</p>';
      return {title:'Mesin dua pedal',content,buttons};
    case 'workshopLamp':
      content=card('LAMPU PERIKSA',bag?'Contoh tersimpan dari percobaanmu.':'Periksa urutan dari kiri ke kanan. Lubang meneruskan cahaya, kertas utuh menahannya.')+marks(bag?'PFP':w.tape);
      if(!bag&&w.tape)content+='<div class="hotel-buttons">'+Array.from(w.tape,(v,i)=>'<button data-notch-read="'+i+'">Takik '+(i+1)+'</button>').join('')+'</div><p data-notch-result role="status">Pilih satu takik untuk memeriksa cahaya.</p>';
      if(w.sample)content+=card('DUGAAN','Satu injakan maju saja bisa menjelaskan takik kosong. Bandingkan dengan arsip shift Darman.');
      return {title:'Pita latihan di bawah lampu',content,buttons:bag?'':button('inspect','Catat hasil pemeriksaan')};
    case 'workshopDesk':
      if(w.reported)return {title:'Laporan 12.00 · Satu Takik Tanpa Bunyi',content:card('BUKTI SHIFT MALAM',workshopReport)+archive()+recorder(),buttons:keyRoute};
      content=archive();
      if(!w.card)return {title:'Meja penyandingan',content:content+'<p>Cari kartu pencatat di gudang gulungan.</p>',buttons:''};
      const document=(id:string,label:string,body:string)=>'<button type="button" data-work-doc="'+id+'">'+label+'</button><dialog data-work-paper="'+id+'" aria-label="'+label+'"><h3>'+label+'</h3>'+body+'<button type="button" data-paper-close>Kembali ke penyandingan</button></dialog>';
      content='<div class="hotel-buttons">'+document('archive','Baca pita lengkap',archive())+document('card','Baca kartu lengkap',recorder())+'</div>';
      const group=(title:string,choices:[WorkshopAction,string,boolean][])=>'<fieldset><legend>'+title+'</legend>'+choices.map(([id,label,on])=>button(id,(on?'✓ ':'')+label,on)).join(' ')+'</fieldset>';
      content+=group('Mesin pada kedua sumber',[['pp04','PP-04',w.machineId==='PP-04'],['pp09','PP-09',w.machineId==='PP-09']])+group('Shift pada kedua sumber',[['day','Pagi',w.shift==='pagi'],['night','Malam Darman',w.shift==='malam']]);
      const excerpt=(side:'left'|'right',caption:string)=>'<div><strong>'+caption+'</strong><span>'+(w[side]?'Baris '+w[side]+' · '+cardRecords[w[side]-1]+(w[side]===2?' · cap I':w[side]===4?' · cap II':' · tanpa cap'):'Pilih baris kartu')+'</span></div>';
      content+='<section class="work58-match" aria-label="Dua patokan">'+excerpt('left','Pita C-23 · cap I')+excerpt('right','Pita C-25 · cap II')+'</section>';
      for(const [side,caption] of [['left','C-23 · cap I'],['right','C-25 · cap II']] as const)content+=group('Baris kartu sejajar '+caption,([1,2,3,4,5] as const).map(i=>[`${side}${i}`,String(i),w[side]===i]));
      return {title:'Meja penyandingan',content,buttons:button('certify','Sahkan laporan 12.00')};
  }
}
export const workshopStyles=`
#lt27-hotel-modal .work58-match{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.35rem;margin:.6rem 0}.work58-match>div{padding:.45rem;background:#3a4d40;overflow-wrap:anywhere}.work58-match span{display:block}
#lt27-hotel-modal dialog[data-work-paper]{max-width:min(30rem,calc(100vw - 2rem));max-height:78dvh;overflow:auto;background:#223a30;color:#f4ebd1;border:1px solid #c6ae82;padding:1rem}dialog[data-work-paper]::backdrop{background:#080f0cbb}
#lt27-hotel-modal [data-notch-read]{min-height:44px}
#lt27-hotel-modal .work57-strip{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));text-align:center;background:#eddeb5;color:#302b23;border-block:3px dotted #826f50;margin:.75em 0}
.work57-strip span{min-width:0;padding:.45em .1em;overflow-wrap:anywhere}.work57-strip b{display:block;font: bold 1.6em monospace}
#lt27-hotel-modal [data-workshop]{min-height:44px;margin:.12em}#lt27-hotel-modal fieldset{min-width:0;margin:.7em 0}#lt27-hotel-modal .work57-sign{font-size:1.3em;overflow-wrap:anywhere;line-height:1.55}
`;
