type Sheet = readonly [title:string,body:string];

export interface SheetPosition {
  selected: '0'|'1'|null;
  scroll: [number,number];
}
export const readingPanels = ['bureauDesk','filmDesk','renovationDesk','recordingDesk'] as const;
export type ReadingPanel = typeof readingPanels[number];
export type ReadingPositions = Partial<Record<ReadingPanel,SheetPosition>>;
export function isReadingPanel(panel:string): panel is ReadingPanel {
  return (readingPanels as readonly string[]).includes(panel);
}
export function normalizeReading(raw:unknown):ReadingPositions {
  const result:ReadingPositions = {};
  if (!raw || typeof raw!=='object') return result;
  for (const panel of readingPanels) {
    const saved=(raw as ReadingPositions)[panel];
    if (!saved || !Array.isArray(saved.scroll) || saved.scroll.length!==2) continue;
    const fraction=(n:number)=>Number.isFinite(n)?Math.min(1,Math.max(0,n)):0;
    result[panel]={selected:saved.selected==='0'||saved.selected==='1'?saved.selected:null,
      scroll:[fraction(saved.scroll[0]),fraction(saved.scroll[1])]};
  }
  return result;
}

// Text is authored in the case modules. Reading positions belong to the current slot.
export class DocumentReader {
  private view:SheetPosition = {selected:null,scroll:[0,0]};
  bind(positions:ReadingPositions,panel:ReadingPanel){
    this.view=positions[panel]??={selected:null,scroll:[0,0]};
  }
  select(value:string,modal:HTMLElement){
    this.capture(modal);
    this.view.selected=value==='0'||value==='1'?value:null;
  }
  capture(modal:HTMLElement){
    const paper=modal.querySelector<HTMLElement>('[data-sheet-page]');
    if(!paper)return false;
    const max=paper.scrollHeight-paper.clientHeight,index=Number(paper.dataset.sheetPage);
    if(max<=0)return false;
    const next=Math.max(0,Math.min(1,paper.scrollTop/max));
    if(Math.abs(this.view.scroll[index]-next)*max<.75)return false;
    this.view.scroll[index]=next;
    return true;
  }
  start(modal:HTMLElement){
    if(this.view.selected===null)return;
    this.view.scroll[Number(this.view.selected)]=0;
    this.restore(modal);
  }
  restore(modal:HTMLElement){
    const paper=modal.querySelector<HTMLElement>('[data-sheet-page]');
    if(paper)paper.scrollTop=this.view.scroll[Number(paper.dataset.sheetPage)]*(paper.scrollHeight-paper.clientHeight);
  }
  html(sheets:readonly [Sheet,Sheet]){
    if(this.view.selected===null){
      return '<div class="film50-docs">'+sheets.map(([title,body],i)=>
        '<section><h3>'+title+'</h3><div class="film50-body">'+body+'</div><button data-sheet="'+i+'">Perbesar dokumen · '+title+'</button></section>'
      ).join('')+'</div>';
    }
    const i=Number(this.view.selected),[title,body]=sheets[i];
    return '<nav class="film50-sheet-nav" aria-label="Pilih dokumen">'+sheets.map(([name],n)=>
      '<button data-sheet="'+n+'" aria-pressed="'+(i===n)+'">'+name+'</button>'
    ).join('')+'<button data-sheet="both">Lihat keduanya</button><button data-sheet-start>Ke awal</button></nav><section class="film50-paper" data-sheet-page="'+i+'" tabindex="0" aria-label="'+title+'"><h3>'+title+'</h3><div class="film50-body">'+body+'</div></section>';
  }
}

/** Use the same ink strokes for the recovered film and the corresponding ledger specimen. */
export function drawSignatures(modal:HTMLElement){
  for(const canvas of modal.querySelectorAll<HTMLCanvasElement>('canvas[data-signature]')){
    const c=canvas.getContext('2d');
    if(!c)continue;
    const name=canvas.dataset.signature, left=name==='Ratri Utami';
    c.fillStyle='#e9dec1';c.fillRect(0,0,210,93);
    c.strokeStyle='#33433a';c.lineWidth=3.5;c.lineCap='round';c.beginPath();
    c.moveTo(66,62);c.bezierCurveTo(75,43,83,24,85,16);
    if(name==='Tati Wulan'){c.moveTo(58,23);c.lineTo(112,17);}
    else {
      c.moveTo(77,24);c.bezierCurveTo(127,-1,116,37,83,39);
      c.bezierCurveTo(98,42,109,65,left?84:130,56);
    }
    c.moveTo(70,69);c.lineTo(103,65);
    if(left){c.moveTo(73,78);c.lineTo(102,75);}
    c.stroke();
  }
}
export function signatureSample(name:string,caption:string){
  return '<figure class="film50-sign"><canvas data-signature="'+name+'" width="210" height="93" aria-hidden="true"></canvas><figcaption>'+caption+'</figcaption></figure>';
}
