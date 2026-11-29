import {wellRoute} from './bottle-ui';
import {pattern,piasReport,type PiasAction,type PiasMark,type PiasState} from './pias-case';
import {dockDocs} from './dock-case';
export type PiasPanel='piasReference'|'piasFloat'|'piasDrum'|'piasArchive'|'piasSamples'|'piasReport';
const button=(op:PiasAction,label:string,disabled=false)=>'<button type="button" data-pias="'+op+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
export const piasRoutes='<button data-map-route="h:pias/home">Kembali ke rumah jaga</button><button data-map-route="h:pias/entrance">Menuju Rumah Pias</button>';
const route='<button data-map-route="h:pias/entrance">Menuju Rumah Pias</button>';
function strip(marks:PiasMark[],name:string,bracket=false){
  const x=(n:number)=>18+n*19,y=(n:number)=>53-10*n;
  const holes=new Map<number,number>();let ink='';
  marks.forEach((m,i)=>{
    holes.set(m.x,(holes.get(m.x)??0)+1);
    if(!m.ink)return;
    const last=marks[i-1];
    if(last?.ink)ink+='<path d="M'+x(last.x)+' '+y(last.level)+'L'+x(m.x)+' '+y(m.level)+'" stroke="#294943" stroke-width="2"/>';
    ink+='<circle cx="'+x(m.x)+'" cy="'+y(m.level)+'" r="2" fill="#294943"/>';
  });
  const punches=[...holes].map(([pos,count])=>'<circle cx="'+x(pos)+'" cy="16" r="3.8" fill="#2a312e"/>'+(count>1?'<text x="'+x(pos)+'" y="35" text-anchor="middle" fill="#292b25" font-size="12" font-weight="bold">×'+count+'</text>':'')).join('');
  const selected=marks.slice(-3);let guide='';
  if(bracket&&selected.length){
    const left=x(selected[0].x)-7,right=x(selected[selected.length-1].x)+7;
    guide='<path d="M'+left+' 10V5H'+right+'V10" fill="none" stroke="#262c29" stroke-width="2.2"/>';
  }
  return '<svg role="img" aria-label="'+name+' · '+marks.length+' tarikan, '+holes.size+' posisi lubang." viewBox="0 0 270 65" style="display:block;width:100%;max-height:17dvh;background:#d5cab0"><path d="M5 24h260M5 43h260" stroke="#a99c84" stroke-dasharray="3 3"/>'+guide+punches+ink+'</svg>';
}
function lastPunches(v:PiasState){
  const last=v.marks.slice(-3),kind=pattern(last);
  const groups=new Map<number,number>();
  for(const m of last)groups.set(m.x,(groups.get(m.x)??0)+1);
  const detail=[...groups].map(([pos,n])=>'posisi '+pos+' ×'+n).join(', ');
  let blank=0;for(let i=last.length-1;i>=0&&!last[i].ink;i--)blank++;
  const status=kind?'Siap disimpan · '+(kind==='moving'?'berderet':'bertumpuk'):blank<3?blank+' dari 3 tarikan dengan pena terangkat.':'Jarak lubang berubah. Pertahankan penggerak untuk tiga tarikan.';
  return '<p data-pias-selection>'+status+(detail?'<br>Dalam kurung · '+detail:'')+'</p>';

}
function samples(v:PiasState){
  return (['moving','stopped'] as const).map(kind=>{
    const row=v[kind];if(!row.length)return '';
    const name=kind==='moving'?'Contoh berderet':'Contoh bertumpuk',first=row[0].x;
    return '<details><summary>'+name+'</summary>'+strip(row.map(m=>({...m,x:m.x-first})),name)+'<p>'+ (kind==='moving'?'Tiga tusukan di tiga posisi.':'Tiga tusukan di satu posisi. Tepi lubang melebar.')+'</p></details>';
  }).join('');
}
const minutes=['23.21','23.22','23.23','23.24'];
const lensNotes=['Cap awal. Garis tinta berakhir di bawah tusukan pertama.','Satu lubang bulat, bergeser ke kanan. Bidang pencatat air kosong.','Tusukan berikutnya berada lebih ke kanan. Bidang pencatat air masih kosong.','Cap akhir. Garis tinta muncul lagi di bawah tusukan keempat.'];
function original(lens:number){
  const markX=24+lens*74;
  return '<svg viewBox="0 0 270 76" role="img" aria-label="Lembar asli. Kaca pembesar pada '+minutes[lens]+'." style="width:100%;max-height:20dvh;display:block;background:#d5cab0"><path d="M0 55l13-4 11 2m222-8 12-4 12 1" stroke="#294943" stroke-width="3" fill="none"/><path d="M0 27h270" stroke="#a99c84" stroke-dasharray="3 2"/>'+minutes.map((t,i)=>'<circle cx="'+(24+i*74)+'" cy="18" r="3.5" fill="#293833"/><text x="'+(24+i*74)+'" y="71" text-anchor="middle" fill="#303c33" font-size="10">'+t+'</text>').join('')+'<g fill="none" stroke="#78522b" stroke-width="3"><circle cx="'+markX+'" cy="20" r="13"/><path d="M'+(markX+9)+' 30l12 12"/></g></svg>';
}
export function previewPiasLens(slider:HTMLInputElement){
  const minute=slider.valueAsNumber,article=slider.closest('article');
  const window=article?.querySelector('[data-pias-window]'),caption=article?.querySelector('[data-pias-caption]');
  if(!window||!caption||!Number.isInteger(minute)||minute<0||minute>3)return;
  window.innerHTML=original(minute);caption.textContent=minutes[minute]+' · '+lensNotes[minute];
  slider.setAttribute('aria-valuetext',minutes[minute]);
}
export function piasPanel(id:PiasPanel,v:PiasState,bag:boolean){
  let title='',content='',buttons='';
  switch(id){
    case 'piasReference':title='Rujukan awal · Laporan 13.15';content='<p>'+dockDocs.report+'</p>';buttons=route;break;
    case 'piasFloat':
      title='Bilik pelampung';content='<p>Pelampung pada tingkat '+(v.level+1)+' dari 3. Kabelnya menggerakkan pena di meja drum.</p>';
      if(!bag)buttons=button('lower','Turunkan pelampung',v.level===0)+button('raise','Naikkan pelampung',v.level===2);break;
    case 'piasDrum':
      title='Drum latihan';content=strip(v.marks,'Lembar latihan',true)+lastPunches(v)+'<p>Menit '+v.marks.length+' / 12 · Pena '+(v.penDown?'menempel':'terangkat')+' · Drum '+(v.drive?'terkait':'lepas')+' · Pelampung '+(v.level+1)+'</p>';
      if(!bag)buttons=button('pen',v.penDown?'Angkat pena':'Turunkan pena')+button('clutch',v.drive?'Lepas penggerak':'Kaitkan penggerak')+button('tick','Tarik tuas · 1 menit',v.marks.length>=12)+button('sample','Simpan 3 tusukan terakhir')+(v.previousSheet?button('undoSheet','Kembalikan lembar tadi'):button('refit','Pasang lembar baru'));
      content+='<details><summary>Petunjuk latihan</summary><p>Angkat pena dan tarik tuas tiga kali. Simpan contoh, ubah posisi penggerak, lalu ulangi. Setiap tarikan memajukan jam satu menit.</p></details>'+samples(v);break;
    case 'piasSamples':title='Contoh pias latihan';content=samples(v);break;
    case 'piasReport':
      title='Laporan Rumah Pias · 13.30';buttons=wellRoute;content='<p>'+piasReport+'</p>'+original(v.lens)+samples(v);break;
    case 'piasArchive':
      title=v.reported&&!bag?'Laporan Rumah Pias · 13.30':'Lembar shift malam';
      if(v.reported&&!bag)content='<p>'+piasReport+'</p>';
      content+='<div data-pias-window>'+original(v.lens)+'</div>';
      if(!bag)content+='<label>Geser kaca pembesar <input style="width:100%;min-height:44px" type="range" min="0" max="3" step="1" data-pias-lens aria-label="Posisi kaca pembesar" value="'+v.lens+'" aria-valuetext="'+minutes[v.lens]+'"></label>';
      content+='<p data-pias-caption>'+minutes[v.lens]+' · '+lensNotes[v.lens]+'</p>';
      if(!bag)content+='<div class="pias-minutes">'+minutes.map((m,i)=>button(('minute'+i) as PiasAction,m+(v.inspected.includes(i)?' ✓':''))).join('')+'</div>';
      content+='<p>'+v.inspected.length+' dari 4 dibaca</p>';
      if(bag)content+=v.inspected.filter(i=>i!==v.lens).sort((a,b)=>a-b).map(i=>'<p>'+minutes[i]+' · '+lensNotes[i]+'</p>').join('');
      content+=samples(v);
      if(!bag&&v.reported)buttons=wellRoute;
      if(!bag&&!v.reported)buttons=button('fileStill','Drum berhenti sepanjang jeda')+button('fileMoving','Kertas sempat bergerak');
      break;
  }
  return {title,content,buttons};
}
