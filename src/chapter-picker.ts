import {displayText,text} from './language';
import {HOTEL_CASES,hotelCaseProgress} from './hotel-focus';
import type {HotelState} from './hotel-case';
import type {EpisodeState} from './episode';
import {SIDE_CHAPTERS,sideChapters} from './side-chapters';
import {chapterGhostNames} from './ghost-notebook';
import './chapter-picker.css';

const chapterPlaces:Record<string,string>={
  transit:'Ruang Transit Sampel',bottle:'Sumur Sampel',pias:'Rumah Pias',dock:'Dermaga Retensi',screen:'Galeri Saringan',gauge:'Ruang Ukur',patrol:'Halaman Ronda',keyroom:'Loket Kunci Malam',workshop:'Bengkel Pita Panggil',queue:'Galeri Antrean Malam',complaint:'Biro Pengaduan Shift Malam',payroll:'Kantor Kas Malam',warehouse:'Gudang Berita Acara',recording:'Pos Rekaman',renovation:'Sayap Renovasi',film:'Lorong Mikrofilm',bureau:'Biro Arsip Pusat',print:'Rumah Percetakan',shred:'Rumah Pemusnahan',
  loft:'Loteng',collar:'Laundry seragam',meal:'Kantin',witness:'Ruang Saksi',trail:'Pos penitipan',
  magnet:'Pos kumparan',clock:'Pos jam',turn:'Lantai putar',shade:'Kanopi',brake:'Balai rem',
  rope:'Pos pengerek',mail:'Loket surat',water:'Titian inspeksi',echo:'Sayap arsip',platform:'Peron',
  shutter:'Pos penyeberangan',guest:'Lobi Penginapan Transit',baggage:'Ruang bagasi',bus:'Bus Terakhir',terminal:'Ruang Tunggu',
};
const catalogAliases:Record<string,string>={'lt27-hotel-open':'shutter','lt30-hotel-legacy':'guest'};
const catalogStyles:Record<string,string>={baggage:'Investigasi & sembunyi',bus:'Investigasi & sembunyi',terminal:'Investigasi & teka-teki',replay:'Tantangan'};
const catalogId=(buttonId:string)=>catalogAliases[buttonId]??buttonId.split('-')[1];
function chapterClues(buttonId:string,state:HotelState|null){
  const id=catalogId(buttonId),place=chapterPlaces[id];
  const tags=place?['Tempat · '+place]:[];
  const chapter=HOTEL_CASES.find(c=>c.id===id);
  if(state&&chapter){
    const clock=hotelCaseProgress(state,chapter.id).match(/^Selesai · (\d{2}\.\d{2})/);
    if(clock)tags.push('Laporan · '+clock[1]);
    if(chapter.id==='guest'&&state.finished)tags.push('Tokoh · Budi');
  }
  if(id==='bureau'&&state?.bureau.register)tags.push('Tokoh · S. Wiratma','Kiriman · 061');
  if(id==='bureau'&&state?.bureau.reported)tags.push('Tempat · Loket B');
  if(id==='print'&&state?.print.reportRead)tags.push('Tokoh · R. Adiwangsa','Tokoh · S. Wiratma','Tokoh · Darman');
  if(id==='transit')tags.push('Tokoh · Si Penyusun','Rak · T17','Tempat · Bilik Pemeriksa','Rujukan · 13.45');
  if(id==='bottle')tags.push('Tokoh · Pengantar Botol','Tempat · Meja Segel','Botol · B-04','Rujukan · 13.30');
  if(id==='pias')tags.push('Tokoh · Juru Pias','Tempat · Rak Pengering');
  if(id==='dock')tags.push('Tokoh · Juru Tambat','Perahu · P-03','Tempat · Pos Sinyal','Perkara · Lampu di Balik Kabut','Tokoh · Penjaga Suar');
  if(id==='screen')tags.push('Tokoh · Penjala di Balik Kisi','Pintu · Pintu Bawah');
  if(id==='gauge')tags.push('Tempat · Pintu Bawah','Tokoh · Penjaga Mistar','Pintu · pagar servis');
  if(id==='patrol'){tags.push('Tempat · Gardu Pompa','Tempat · Gardu Muat');if(state?.patrol.reference||state?.keyroom.reported)tags.push('Rujukan · 12.15');}
  if(id==='keyroom'&&(state?.keyroom.reference||state?.workshop.reported))tags.push('Rujukan · 12.00','Pintu · PP-04','Tempat · Ruang Gantungan');
  if(id==='workshop'&&(state?.workshop.reference||state?.queue.reported))tags.push('Rujukan · 11.45','Mesin · PP-04','Tokoh · Darman');
  if(id==='queue'&&(state?.queue.reference||state?.complaint.reported))tags.push('Rujukan · 11.30','Perkara · P-08','Tokoh · Darman');
  if(id==='complaint'&&(state?.complaint.reference||state?.payroll.reported))tags.push('Rujukan · 11.15','Slip · U-17','Tokoh · Darman');
  if(id==='recording'&&(state?.recording.listed||state?.renovation.reported))tags.push('Rujukan · 10.30','Rekaman · 10.08');
  if(id==='renovation'&&(state?.renovation.note||state?.film.reported))tags.push('Rujukan · 10.15','Tokoh · Ratri Utami');
  if(id==='film'&&(state?.film.indexed||state?.bureau.reported))tags.push('Rujukan · 10.00','Tempat · Loket B','Kiriman · 061');
  if(id==='film'&&state?.film.reported)tags.push('Penerima · Ratri Utami');
  return tags;
}
const normalize=(text:string)=>text.trim().toLocaleLowerCase('id').replace(/(\d):(\d)/g,'$1.$2');
/** Filter the same buttons that launch chapters, keeping slot and unlock checks in one place. */
export function addChapterSearch(section:HTMLElement,episode:EpisodeState|null,resumeLabel:string|null,resume:()=>void,state:HotelState|null){
  const catalog=section.querySelector<HTMLElement>('.lt-home-chapters')!;
  const grid=catalog.querySelector('div')!;
  grid.className='lt83-chapter-grid';
  grid.removeAttribute('style');
  const sideGrid=document.createElement('div');sideGrid.className='lt83-chapter-grid';
  for(const id of sideChapters){
    const button=document.querySelector<HTMLButtonElement>('#lt-start-'+id);
    if(!button)continue;
    const chapter=SIDE_CHAPTERS[id], step=Math.min(episode?.[id].step??0,chapter.total);
    const title=document.createElement('strong');title.textContent=chapter.title;
    const meta=document.createElement('span');meta.textContent=[chapter.place,chapter.style].join(' · ');
    const status=document.createElement('small');status.textContent=step===chapter.total?'Tamat':step?step+'/'+chapter.total+' misi':'Belum dimulai';
    const launch=document.createElement('span');launch.className='lt83-chapter-start';launch.textContent=chapter.launch;
    button.dataset.chapterSide=id;
    button.replaceChildren(title,meta,status,launch);
    sideGrid.append(button);
  }
  const sideHeading=document.createElement('h3');sideHeading.textContent='Kasus di kompleks';
  const chaptersHeading=document.createElement('h3');chaptersHeading.textContent='Perjalanan dan Penginapan Transit';
  grid.before(sideHeading,sideGrid,chaptersHeading);
  const entries=[...catalog.querySelectorAll<HTMLButtonElement>('button')];
  const terminal=catalog.querySelector<HTMLElement>('#lt23-terminal-history')!;
  const bus=catalog.querySelector<HTMLElement>('#lt22-bus-open')!;
  const busHint=bus.parentElement?.nextElementSibling as HTMLElement|null;
  const tools=document.createElement('div');
  tools.className='lt49-chapter-search';
  tools.innerHTML='<label>Cari bab <input type="search" autocomplete="off" placeholder="Bab, tokoh, tempat, jam" data-chapter-search></label><label>Tampilkan <select data-chapter-filter><option value="all">Semua bab</option><option value="ready">Bisa dimainkan</option><option value="locked">Terkunci</option></select></label><small role="status"></small>';
  catalog.prepend(tools);
  if(resumeLabel){const button=document.createElement('button');button.type='button';button.textContent='Lanjutkan · '+resumeLabel;button.dataset.chapterContinue='';button.onclick=resume;tools.prepend(button);}
  const search=tools.querySelector('input')!,filter=tools.querySelector('select')!,status=tools.querySelector('small')!;
  for(const b of entries)if(b.disabled){
    const reason=b.id==='lt22-bus-open'?'Tamatkan Penunggu Jam Nol':b.id==='lt23-terminal-open'?'Tamatkan Bus Terakhir':'Prasyarat bab belum terpenuhi';
    b.textContent=(b.textContent??'').split(' · Terkunci')[0]+' · '+reason;
  }
  const records=entries.map(button=>{
    const title=button.innerText||button.textContent||'',reason=document.createElement('small');
    const side=sideChapters.find(id=>button.dataset.chapterSide===id);
    const tags=side?[SIDE_CHAPTERS[side].place,SIDE_CHAPTERS[side].style].map(text=>'Cari · '+text):chapterClues(button.id,state);
    if(side)button.dataset.chapterTitle=SIDE_CHAPTERS[side].title;
    if(!side){
      const place=tags.find(tag=>tag.startsWith('Tempat · '))?.slice(9);
      const id=catalogId(button.id);
      const chapter=HOTEL_CASES.find(c=>c.id===id);
      if(chapter)button.dataset.chapterTitle=chapter.title;
      else if(id==='bus'||id==='baggage')button.dataset.chapterTitle=id==='bus'?'Bus Terakhir':'Bagasi Tanpa Pemilik';
      const meta=document.createElement('small');meta.className='lt83-chapter-meta';
      const progress=chapter?(state?hotelCaseProgress(state,chapter.id):'Belum dimulai'):button.disabled?'Terkunci':'Bisa dimainkan';
      meta.textContent=[place,chapter?'Investigasi & teka-teki':catalogStyles[id],progress].filter(Boolean).join(' · ');
      if(meta.textContent)button.append(meta);
    }
    if(button.dataset.chapterTitle){
      tags.push('Bab · '+button.dataset.chapterTitle,...chapterGhostNames(button.dataset.chapterTitle).map(name=>'Tokoh · '+name));
    }
    reason.className='lt50-match';button.append(reason);
    return {button,title,reason,tags};
  });
  const refresh=(announce=false)=>{
    const query=normalize(search.value);let count=0;
    for(const {button,title,tags,reason} of records){
      const byTitle=normalize(title).includes(query)||normalize(displayText(title)).includes(query);
      const clue=query?tags.find(tag=>normalize(tag.split(' · ')[1]).includes(query)||normalize(displayText(tag.split(' · ')[1])).includes(query)):null;
      button.hidden=(!byTitle&&!clue)||(filter.value==='ready'&&button.disabled)||(filter.value==='locked'&&!button.disabled);
      reason.textContent=query&&!button.hidden?(clue??'Cocok dengan judul bab'):'';
      reason.hidden=!reason.textContent;
      if(!button.hidden)count++;
    }
    const showHistory=!catalog.querySelector<HTMLButtonElement>('#lt23-terminal-open')!.hidden;
    terminal.hidden=!showHistory;catalog.querySelector<HTMLElement>('label[for="lt23-terminal-history"]')!.hidden=!showHistory;
    if(busHint)busHint.hidden=bus.hidden;
    sideHeading.hidden=!sideGrid.querySelector('button:not([hidden])');
    chaptersHeading.hidden=!grid.querySelector('button:not([hidden])')&&!showHistory;
    if(announce){
      const message = count === 0 ? text('Tidak ada bab yang cocok.', 'No matching chapters.')
        : text(`${count} bab ditemukan.`, `${count} matching ${count === 1 ? 'chapter' : 'chapters'}.`);
      if(status.textContent !== message) status.textContent = message;
    }
  };
  const announceResults=()=>refresh(true);
  search.oninput=announceResults;filter.onchange=announceResults;refresh();
}
