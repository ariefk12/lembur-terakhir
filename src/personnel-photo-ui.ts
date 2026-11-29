import {photoNext,type PersonnelPhoto,type PhotoAction} from './personnel-photo';

export function openPrintDesk(state:PersonnelPhoto,act:(a:PhotoAction)=>string,onModal:(open:boolean)=>void){
  if(document.getElementById('lt-photo68'))return;
  const dialog=document.createElement('dialog');
  dialog.id='lt-photo68';dialog.className='lt20-card interactive-ui';dialog.setAttribute('aria-labelledby','lt-photo68-title');
  dialog.innerHTML='<header><h2 id="lt-photo68-title">Meja cetak personalia</h2><button type="button" aria-label="Tutup meja cetak">Tutup</button></header><p>Slip shift malam mencatat tiga potret. Pada cetakan IV, ketiga tanda berdiri tampak kosong.</p><div class="lt-photo-strips"></div><p role="status" aria-live="polite"></p><div class="lt20-actions"></div>';
  const gallery=dialog.querySelector('.lt-photo-strips')!,actions=dialog.querySelector('.lt20-actions')!,status=dialog.querySelector('[role=status]')!;
  function render(message:string){
    gallery.replaceChildren();actions.replaceChildren();status.textContent=message;
    const prints=[['Cetakan IV','Ⅱ','Dua garis',true],['Latihan timer','•••','Tiga titik',state.timer],['Latihan pedal','Ⅱ','Dua garis',state.pedal]] as const;
    for(const [label,symbol,description,ready] of prints){
      const strip=document.createElement('figure'),area=document.createElement('div'),caption=document.createElement('figcaption');
      area.className='lt-photo-paper'+(ready?'':' empty');area.textContent=ready?symbol:'—';area.setAttribute('aria-label',ready?description:'Belum dicetak');
      caption.textContent=label;strip.append(area,caption);gallery.append(strip);
    }
    function button(a:PhotoAction,label:string){
      const b=document.createElement('button');b.type='button';b.dataset.photo68=a;b.textContent=label;
      b.onclick=()=>{render(act(a));(actions.querySelector('button')??dialog.querySelector('button'))?.focus();};actions.append(b);
    }
    if(state.timer&&state.pedal&&!state.solved){button('answerTimer','Rana dipicu timer');button('answerPedal','Rana dipicu pedal');}
    if(state.solved&&!state.version){button('original','Serahkan cetakan asli');button('redacted','Tutupi nama pegawai');}
  }
  render(photoNext(state));document.body.append(dialog);onModal(true);dialog.showModal();
  function dismiss(){if(!dialog.isConnected)return;dialog.close();dialog.remove();onModal(false);}
  dialog.querySelector('header button')!.addEventListener('click',dismiss);
  dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
}

// A contact print keeps its evidence marks and privacy choice legible in the Album.
export function personnelPrint(redacted:boolean):string {
  const paper=document.createElement('canvas');paper.width=480;paper.height=356;
  const ctx=paper.getContext('2d')!;
  ctx.fillStyle='#d8d0b9';ctx.fillRect(0,0,480,356);
  const light=ctx.createRadialGradient(190,75,6,240,170,265);
  light.addColorStop(0,'#929388');light.addColorStop(1,'#424843');
  ctx.fillStyle=light;ctx.fillRect(18,18,444,246);
  ctx.fillStyle='#565851';ctx.fillRect(18,187,444,77);
  ctx.fillStyle='#b2ac94';
  for(const x of [98,215,332])ctx.fillRect(x,225,44,4);
  ctx.fillStyle='#292e2a';ctx.font='bold 18px monospace';ctx.fillText('PERSONALIA  /  CETAK IV',19,292);
  ctx.fillRect(426,278,4,19);ctx.fillRect(435,278,4,19);
  ctx.font='16px monospace';ctx.fillText('Pegawai:',19,324);
  if(redacted)ctx.fillRect(106,307,118,19);else ctx.fillText('LARAS',107,324);
  return paper.toDataURL('image/jpeg',.8);
}
