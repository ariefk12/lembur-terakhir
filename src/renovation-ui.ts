import { bays, bayDistance, planNote, type Bay, type RenovationState } from './renovation-case';

const pins = [
  {label:'P-1',x:-32,y:14,color:'#d9aa58'},
  {label:'Bak kontrol',x:38,y:-22,color:'#8bdbbd'},
] as const;

export const planKeys: Record<string,string> = {
  ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',KeyQ:'rotateLeft',KeyE:'rotateRight',KeyZ:'undo',
};
function pinMatches(r:RenovationState,index:number){
  const p=pins[index], angle=r.turn*Math.PI/2;
  return Math.abs(p.x*Math.cos(angle)-p.y*Math.sin(angle)+r.x*18-p.x)<1
    && Math.abs(p.x*Math.sin(angle)+p.y*Math.cos(angle)+r.z*18-p.y)<1;
}
export function planPanel(r:RenovationState, physical:boolean) {
  const status = r.aligned ? planNote : 'Tumpuk pilar P-1 dan bak kontrol pada kedua lembar.';
  const content='<p>'+status+'</p><canvas class="renovation51-plan" data-renovation-plan width="400" height="296" role="img" aria-label="Denah baru bergaris penuh dan denah lama bergaris putus. Dua tanda bangunan dipakai untuk menyelaraskan kertas."></canvas>'
    +'<p class="renovation51-legend">Garis penuh · denah baru <span>Garis putus · denah lama</span></p>'
    +'<p aria-live="polite">'+pins.map((pin,i)=>pin.label+' '+(pinMatches(r,i)?'sejajar':'bergeser')).join(' · ')+'</p>'
    +(r.measured.length?'<p>Hasil ukur · '+bays.filter(bay=>r.measured.includes(bay)).map(b=>b+' '+bayDistance(b)+' m').join(' · ')+'</p>':'')
    +(r.marked?'<p>Ditandai · Panel '+r.marked+'</p>':'');
  const buttons = physical && !r.aligned ?
    '<div class="renovation51-nudge">'+[
      ['left','← Geser kiri'],['right','Geser kanan →'],['up','↑ Geser atas'],['down','↓ Geser bawah'],
      ['rotateLeft','↶ Putar kiri'],['rotateRight','Putar kanan ↷'],['undo','Urungkan'],['align','Periksa tumpukan'],
    ].map(([action,label])=>'<button data-renovation="'+action+'"'+(action==='undo'&&!r.undo.length?' disabled':'')+'>'+label+'</button>').join('')+'</div>' : '';
  return {content,buttons};
}
export function bayPanel(r:RenovationState,bay:Bay) {
  const btn = r.opened?'':r.marked===bay?'<button data-renovation="openBay">Coba buka panel '+bay+'</button>':'<button data-renovation="mark'+bay+'">Tandai panel '+bay+' di denah</button>';
  return {
    content:'<p>Panel '+bay+' berjarak <b>'+bayDistance(bay)+' m</b> ke utara dari pilar P-1.</p><p>'+planNote+'</p>',
    buttons:btn,
  };
}
export function drawRenovationPlan(canvas:HTMLCanvasElement|null,r:RenovationState){
  const c=canvas?.getContext('2d');
  if(!canvas||!c)return;
  c.fillStyle='#162c2d';c.fillRect(0,0,canvas.width,canvas.height);
  c.save();c.translate(200,148);c.scale(1.13,1.13);
  for(const old of [false,true]){
    c.save();
    if(old){c.translate(r.x*18,r.z*18);c.rotate(r.turn*Math.PI/2);}
    c.strokeStyle=old?'#f2d39b':'#a1c5c3';c.lineWidth=old?2.5:3;
    c.setLineDash(old?[6,5]:[]);
    c.strokeRect(-68,-53,136,110);
    c.beginPath();c.moveTo(-41,57);c.lineTo(-41,-53);c.moveTo(-41,27);c.lineTo(68,27);c.stroke();
    if(old){c.strokeRect(-68,-47,27,24);c.fillStyle='#f5d092';c.font='bold 14px monospace';c.fillText('S-4',-113,-29);}
    c.setLineDash([]);
    for(const pin of pins){
      c.strokeStyle=pin.color;c.fillStyle=pin.color;c.lineWidth=3;
      if(old){c.beginPath();c.arc(pin.x,pin.y,4,0,Math.PI*2);c.fill();}
      else {c.strokeRect(pin.x-7,pin.y-7,14,14);c.font='bold 15px monospace';c.fillText(pin.label,pin.x+10,pin.y-7);}
    }
    c.restore();
  }
  c.restore();
}
