import type {HotelState} from './hotel-case';
import {keyReport,firstSlip,secondSlip} from './keyroom-case';
import {gaugeRoute} from './gauge-ui';
import {archivedMarks,patrolClockRecord,guardNames,markNames,patrolReport,type PatrolAction,type PatrolState} from './patrol-case';
export type PatrolPanel='patrolReference'|'patrolFirst'|'patrolSecond'|'patrolHook'|'patrolDiscs'|'patrolArchive'|'patrolDesk';
export const patrolRoute='<button type="button" data-map-route="h:patrol/entrance">Tandai Halaman Ronda</button>';
const card=(tag:string,body:string)=>'<section class="pay54-card"><small>'+tag+'</small><p>'+body+'</p></section>';
const button=(op:PatrolAction,label:string,selected=false)=>'<button type="button" data-patrol="'+op+'"'+(selected?' aria-pressed="true"':'')+'>'+(selected?'✓ ':'')+label+'</button>';
const glyph=(mark:'P'|'M')=>'<b class="pat59-glyph" aria-hidden="true">'+(mark==='P'?'◎':'≡')+'</b>';
function diskFace(marks:readonly ('P'|'M')[],label:string){
  const stamps=marks.map((mark,i)=>{
    const angle=i*Math.PI/6,x=50+37*Math.sin(angle),y=50-37*Math.cos(angle);
    return '<span style="left:'+x.toFixed(1)+'%;top:'+y.toFixed(1)+'%">'+(mark==='P'?'◎':'≡')+'</span>';
  }).join('');
  return '<div class="pat59-face" aria-hidden="true"><strong>R-03</strong><small>'+label+'</small>'+stamps+'</div>';
}
function practice(p:PatrolState){
  return p.discs.map((disc,i)=>'<details class="pat59-disk"'+(i===p.discs.length-1?' open':'')+'><summary>Cakram latihan '+(i+1)+' · '+disc.length+'/12</summary>'+diskFace(Array.from(disc) as ('P'|'M')[],'LATIHAN')+(disc?'<ol>'+Array.from(disc,c=>{
    const m=c as 'P'|'M';return '<li>'+glyph(m)+' '+guardNames[m==='P'?'pump':'loading']+' · '+markNames[m]+'</li>';
  }).join('')+'</ol>':'<p>Cakram masih kosong.</p>')+'</details>').join('');
}
const archive=()=>card('AMPLOP ARSIP · R-03','Pos jaga loket K · Shift malam Darman')+diskFace(archivedMarks.map(x=>x.mark),'ARSIP')+'<ol class="pat59-archive">'+archivedMarks.map(({time,mark})=>'<li>'+time+'　'+glyph(mark)+' '+markNames[mark]+'</li>').join('')+'</ol>';
export type CapSelection={sample:string;archive:number};
function comparison(p:PatrolState,selection:CapSelection){
  if(!p.archive||!p.discs.some(d=>d.length))return '';
  const samples=p.discs.flatMap((disc,d)=>Array.from(disc,(mark,i)=>({id:d+'-'+i,mark:mark as 'P'|'M',label:'C'+(d+1)+' · cap '+(i+1)})));
  const sample=samples.find(m=>m.id===selection.sample)??samples[0];
  const record=archivedMarks[selection.archive]??archivedMarks[0];
  const option=(value:string,label:string,selected:boolean)=>'<option value="'+value+'"'+(selected?' selected':'')+'>'+label+'</option>';
  return '<section class="g60-compare"><h3>Bandingkan dua cap</h3><div>'+
    '<label>Latihan<select data-cap-pick="sample">'+samples.map(s=>option(s.id,s.label,s.id===sample.id)).join('')+'</select>'+glyph(sample.mark)+'<span>'+guardNames[sample.mark==='P'?'pump':'loading']+'</span><small>'+markNames[sample.mark]+'</small></label>'+
    '<label>Arsip<select data-cap-pick="archive">'+archivedMarks.map((m,i)=>option(String(i),m.time,m===record)).join('')+'</select>'+glyph(record.mark)+'<span>'+record.time+'</span><small>'+markNames[record.mark]+'</small></label></div></section>';
}
export function patrolPanel(panel:PatrolPanel,s:HotelState,bag:boolean,selection:CapSelection={sample:'',archive:0}){
 const p=s.patrol;
 switch(panel){
  case 'patrolReference':return {title:'Rujukan awal · Laporan 12.15',content:card('LOKET KUNCI MALAM',keyReport),buttons:patrolRoute};
  case 'patrolFirst':case 'patrolSecond':return {title:panel==='patrolFirst'?'Salinan carik I':'Salinan carik II',content:card('RUJUKAN AWAL · LOKET K',panel==='patrolFirst'?firstSlip:secondSlip),buttons:''};
  case 'patrolDiscs':return {title:'Cakram latihan jam ronda',content:card('JAM R-03',patrolClockRecord(p))+practice(p),buttons:''};
  case 'patrolArchive':return {title:'Cakram shift malam',content:archive(),buttons:''};
  case 'patrolHook':{
    let buttons='';
    if(p.clock==='hook'&&(p.arrival<0||p.opened))buttons=button('take',p.discs.length?'Ambil kembali jam':'Ambil jam dan pasang cakram');
    if(p.clock==='hand'){
      if(p.discs[p.discs.length-1].length===12)buttons+=button('fresh','Pasang cakram baru');
      if(p.opposite)buttons+=button('return','Kembalikan jam ke gantungan');
    }
    const status=p.arrival>=0&&!p.opened?'Jam sudah tergantung. Lihat gantungan jas di sebelah pos.':p.clock==='hook'?'Jam R-03 tergantung di kait. Tersedia cakram latihan untuk dua gardu.':p.clock==='hand'?'Jam ada di tanganmu. Pasang pada dudukan di salah satu gardu lalu tarik tuas.':'Jam masih berada pada dudukan '+guardNames[p.clock]+'.';
    return {title:'Gantungan pos jaga',content:card('JAM RONDA PORTABEL',status)+practice(p),buttons};
  }
  case 'patrolDesk':{
    let content=p.reported?card('LAPORAN 12.30',patrolReport):'<p>Cap mana yang dibuat di antara dua pengembalian kunci?</p>';
    content+=comparison(p,selection);
    if(s.keyroom.first||p.reference)content+=card(s.keyroom.first?'CARIK I':'CARIK I · RUJUKAN AWAL',firstSlip);
    if(s.keyroom.second||p.reference)content+=card(s.keyroom.second?'CARIK II':'CARIK II · RUJUKAN AWAL',secondSlip);
    if(p.archive)content+=archive();
    content+=practice(p);
    if(p.reported||bag)return {title:'Laporan ronda · 12.30',content,buttons:p.reported?gaugeRoute:''};
    const group=(name:string,choices:[PatrolAction,string,boolean][])=>'<fieldset><legend>'+name+'</legend>'+choices.map(([op,label,on])=>button(op,label,on)).join('')+'</fieldset>';
    content+=group('Asal cap',[['choosePump','Gardu Pompa',p.station==='pump'],['chooseLoading','Gardu Muat',p.station==='loading']])+group('Waktu kejadian',[['t10','23.10',p.time==='23.10'],['t18','23.18',p.time==='23.18'],['t26','23.26',p.time==='23.26']])+group('Shift cakram',[['day','Pagi',p.shift==='pagi'],['night','Malam Darman',p.shift==='malam']]);
    return {title:'Meja pembanding ronda',content,buttons:button('certify','Sahkan laporan 12.30')};
  }
 }
}
export function darmanTimeline(s:HotelState){
  const p=s.patrol,k=s.keyroom;
  if(!p.reference&&!s.gauge.reference&&!k.first&&!k.second&&!p.archive&&!s.gauge.reported&&!s.screen.reference&&!s.screen.reported&&!s.dock.reference&&!s.dock.reported)return '';
  const row=(time:string,fact:string,panel:string,ref=false)=>'<li><strong>'+time+'</strong> · '+fact+'<br><small>'+(ref?'Rujukan awal':'Ditemukan di shift ini')+'</small> <button type="button" data-darman-source="'+panel+'" data-hotel-panel="'+panel+'">Baca sumber</button></li>';
  const first=k.first||p.reference?row('23.10','Pengembalian B-42',k.first?'keyFirst':'patrolFirst',!k.first):s.gauge.reference?row('23.10','Pengembalian B-42','gaugeReference',true):'';
  const middle=p.archive?row('23.18',p.reported?'Cap Gardu Pompa':'Cap pada cakram R-03','patrolArchive'):s.gauge.reference?row('23.18','Cap Gardu Pompa','gaugeReference',true):'';
  const last=k.second||p.reference?row('23.26','Pengembalian B-17',k.second?'keySecond':'patrolSecond',!k.second):s.gauge.reference?row('23.26','Pengembalian B-17','gaugeReference',true):'';
  const interval=s.gauge.reported?row('23.19–23.24','Air pernah melewati ambang Pintu Bawah','gaugeDesk'):s.screen.reference?row('23.19–23.24','Air pernah melewati ambang Pintu Bawah','screenReference',true):s.dock.reference?row('23.19–23.24','Air pernah melewati ambang Pintu Bawah','dockHeightReport',true):'';
  const upstream=s.screen.reported?row('23.19–23.24','Air pernah mengalir dari saluran buang menuju ruang ukur','screenDesk'):s.dock.reference?row('23.19–23.24','Aliran pernah menuju ruang ukur','dockReference',true):'';
  const impact=s.dock.reported?row('23.20–23.23','Benturan pada bantalan tiang timur','dockDesk'):'';
  return '<details data-darman-timeline><summary>Urutan kejadian · Perkara P-08</summary><ol>'+first+middle+interval+upstream+impact+last+'</ol></details>';
}
export const patrolStyles=`
#lt27-hotel-modal .g60-compare>div{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.4rem}.g60-compare label{display:flex;flex-direction:column;align-items:center;gap:.3rem;text-align:center;padding:.4rem;background:#e5d6b3;color:#232d28;overflow-wrap:anywhere}.g60-compare select{max-width:100%;min-height:44px;font:inherit}.g60-compare .pat59-glyph{font-size:2.6rem}#lt27-hotel-modal  :is([data-gauge],[data-screen],[data-dock],[data-screen-review],[data-gauge-review]){min-height:44px;margin:.12rem}
body:has(#lt-session-modal) #lt60-watch{visibility:hidden}#lt60-watch{position:fixed;z-index:1120;right:max(9px,env(safe-area-inset-right));top:32%;min-height:44px;border:1px solid #a5b796;border-radius:6px;background:#172d26df;color:#f6e8bd;padding:.45rem .65rem;pointer-events:auto;font:inherit}#lt60-watch[hidden]{display:none}

#lt27-hotel-modal [data-patrol],#lt27-hotel-modal [data-darman-source]{min-height:44px;max-width:100%;margin:.14rem}
.pat59-face{position:relative;width:min(9.5rem,80%);aspect-ratio:1;margin:.6rem auto;border-radius:50%;border:5px double #7c6950;box-shadow:inset 0 0 0 2px #c0ac7d;background:radial-gradient(circle at center,#ead7a7 0 44%,transparent 45%),repeating-conic-gradient(from -15deg,#e0cda0 0deg 29deg,#aa9975 29deg 30deg);color:#352c21;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.1}.pat59-face small{font-size:.6rem;color:#544733}.pat59-face span{position:absolute;transform:translate(-50%,-50%);font:bold 1.25rem monospace}
.pat59-glyph{font-size:1.55em;line-height:1.1}.pat59-archive,.pat59-disk ol{background:#decfac;color:#2b3028;padding:.6rem .55rem .6rem 2rem}.pat59-archive li,.pat59-disk li{padding:.23rem 0;overflow-wrap:anywhere}
#lt27-hotel-modal [data-darman-timeline] li{margin-block:.6rem}#lt27-hotel-modal .pat59-disk summary{padding:.35rem}
`;
