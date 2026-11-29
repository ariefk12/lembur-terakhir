import {transitRoute} from './transit-ui';
import {bottleReport,groove,nicheName,type Niche,type BottleAction,type BottleState} from './bottle-case';
import {piasReport} from './pias-case';

export type BottlePanel='bottleReference'|'bottleWinch'|'bottleDesk'|'bottleOriginal'|'bottleBook'|'bottleSamples'|'bottleReport';
const button=(op:BottleAction,label:string,disabled=false)=>'<button type="button" data-bottle="'+op+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
export const wellRoute='<button type="button" data-map-route="h:bottle/gate">Tandai tangga sumur</button>';
const entryRows=[['23.21','B-03'],['23.22','B-04'],['23.24','B-05']];
function plate(title:string,kind:Niche){
  const cuts=kind==='upper'?'<path d="M25 18h50" stroke-width="7"/>':'<path d="M25 14h50m-50 8h50" stroke-width="2.6"/>';
  return '<figure class="bottle-plate"><svg viewBox="0 0 100 36" aria-hidden="true"><rect x="2" y="2" width="96" height="32" rx="8" fill="#d3ba8b"/><g stroke="#443c34" stroke-linecap="round">'+cuts+'</g></svg><figcaption>'+title+' · '+groove[kind]+'</figcaption></figure>';
}
const examples=(v:BottleState)=>(['upper','lower'] as const).map(n=>v[n]?plate('Latihan '+nicheName[n],n):'').join('');
const original=()=>'<p>Pada leher botol asli terikat label logam <b>B-04</b>.</p>'+plate('Pelat asli B-04','lower');
const book=()=>'<table class="pias-sightings"><caption>Serah terima shift malam</caption><thead><tr><th>Disegel</th><th>Nomor botol</th></tr></thead><tbody>'+entryRows.map(([t,n])=>'<tr><td>'+t+'</td><td>'+n+'</td></tr>').join('')+'</tbody></table>';
export function bottlePanel(id:BottlePanel,v:BottleState){
  let title='',content='',buttons='';
  switch(id){
    case 'bottleReference':title='Rujukan awal · Laporan Rumah Pias 13.30';content='<p>'+piasReport+'</p>';buttons=wellRoute;break;
    case 'bottleOriginal':title='Botol asli B-04';content=original();break;
    case 'bottleBook':title='Buku serah terima';content=book();break;
    case 'bottleSamples':title='Cetakan latihan sumur';content=examples(v);break;
    case 'bottleReport':buttons=transitRoute;title='Laporan sumur sampel · 13.45';content='<p>'+bottleReport+'</p>';break;
    case 'bottleWinch':
      title='Engkol keranjang';
      content='<p><b>Takik '+v.notch+' / 5</b> · '+(v.latched?'Engkol terkait':v.notch===0?'Keranjang di kepala sumur':'Keranjang di sumur')+'. '+(v.imprint?'Pelat terjepit dan siap diangkat.':'Pelat lunak terpasang.')+'</p><p>Kembali berjalan untuk memeriksa skala dan letak keranjang lewat kaca.</p>';
      buttons=button('descend','Ulur satu takik',v.notch===5)+button('ascend','Tarik satu takik',v.notch===0)+button('press','Tarik tali penutup',!!v.imprint)+button('retrieve','Periksa pelat di atas',v.notch!==0||!v.imprint)+button('park','Kaitkan engkol',v.notch!==0||!!v.imprint||v.latched);
      if(v.scaleUpper||v.scaleLower)content+='<p>Catatan skala</p><ul>'+(['upper','lower'] as const).filter(n=>n==='upper'?v.scaleUpper:v.scaleLower).map(n=>'<li>Takik '+(n==='upper'?1:4)+' · '+nicheName[n]+(v[n]?' · ✓ cetakan di Tas':'')+'</li>').join('')+'</ul>';
      if(v.upper||v.lower)content+='<details><summary>Cetakan di Tas</summary>'+examples(v)+'</details>';
      break;
    case 'bottleDesk':
      title='Meja segel sumur sampel';
      content='<p>Botol yang ditinggalkan di sini masih berpelat. Buku di sampingnya memuat tiga penyerahan.</p>';
      if(v.tag&&!v.compared)content+=original();
      if(v.book)content+=v.matched?'<details><summary>Buku serah terima</summary>'+book()+'</details>':book();
      if(v.book&&v.tag&&!v.matched)content+='<p>Baris mana mencatat penyegelan botol ini?</p><div class="hotel-buttons">'+button('entry21','23.21')+button('entry22','23.22')+button('entry24','23.24')+'</div>';
      if(v.matched)content+='<p>✓ B-04 · disegel pukul 23.22</p>';
      if(v.compared)content+='<div class="bottle-comparison">'+plate('Asli B-04','lower')+plate('Atas','upper')+plate('Bawah','lower')+'</div>';
      buttons=(!v.tag?button('tag','Periksa label dan pelat asli'):'')+(!v.book?button('book','Buka buku serah terima'):'')+(!v.compared?button('compare','Sandingkan tiga pelat'):'');
      if(!v.reported){
        if(v.choice)content+='<p>Pilihanmu · '+nicheName[v.choice]+'</p>';
        buttons+=button('pickUpper','Pilih ceruk atas')+button('pickLower','Pilih ceruk bawah')+button('file','Sahkan laporan 13.45');
      }else {content+='<p>'+bottleReport+'</p>';buttons=transitRoute;}
      break;
  }
  return {title,content,buttons};
}
