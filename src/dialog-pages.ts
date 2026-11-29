/** Page boundaries follow actual text wrapping; keep a word offset when the viewport changes. */
export function manualDialog(toast:HTMLElement,text:string,advance:()=>void,onPin:()=>boolean|undefined,position:{word:number}){
  const words=text.trim().split(/\s+/u);
  const copy=document.createElement('div');copy.className='lt54-dialog-copy';
  // The caller translates the complete message before measuring individual pages.
  copy.translate=false;
  const controls=document.createElement('div');controls.className='lt54-dialog-controls';
  const count=document.createElement('small');count.setAttribute('aria-label','Halaman');
  const control=(title:string)=>{
    const b=document.createElement('button');b.type='button';b.textContent=title;return b;
  };
  const back=control('Kembali'),next=control('Lanjut'),pin=control('Sematkan');
  next.className='lt-read-next';next.setAttribute('aria-keyshortcuts','Enter');
  pin.className='lt-pin-reading';
  pin.onclick=()=>{if(onPin()){pin.textContent='Disematkan';pin.disabled=true;}};
  controls.append(back,count,next,pin);toast.replaceChildren(copy,controls);
  let pages=[0],key='',frame=0,disposed=false;
  const show=()=>{
    const after=pages.findIndex(start=>start>position.word);
    const i=after<0?pages.length-1:Math.max(0,after-1);
    copy.textContent=words.slice(pages[i],pages[i+1]??words.length).join(' ');
    count.textContent=(i+1)+'/'+pages.length;back.disabled=i===0;
    back.onclick=()=>{if(i){position.word=pages[i-1];show();}};
    next.onclick=()=>{
      if(i+1===pages.length){advance();return;}
      position.word=pages[i+1];show();
    };
  };
  const layout=(force=false)=>{
    if(disposed)return;
    const css=getComputedStyle(copy),dock=toast.closest('#lt26-hud-dock');
    const dockHeight=dock?parseFloat(getComputedStyle(dock).maxHeight):innerHeight*.36;
    const line=parseFloat(css.lineHeight)||parseFloat(css.fontSize)*1.45;
    const available=Math.min(dockHeight-controls.offsetHeight-18,innerHeight*.16);
    const lines=Math.max(1,Math.min(5,Math.floor(available/line)));
    const nextKey=[copy.clientWidth,css.fontSize,line,lines].join('/');
    if((key===nextKey&&!force)||copy.clientWidth<=0)return;
    // Keep both edges of the displayed page when a font loads or the dock widens.
    // Otherwise Next can skip words that just moved onto the previous page.
    const anchor=position.word;
    const nextAnchor=pages.find(start=>start>anchor)??words.length;
    key=nextKey;pages=[];
    for(let start=0;start<words.length;){
      pages.push(start);
      let lo=start+1,hi=start<anchor?anchor:start<nextAnchor?nextAnchor:words.length;
      while(lo<hi){
        const mid=Math.ceil((lo+hi)/2);
        copy.textContent=words.slice(start,mid).join(' ');
        if(copy.offsetHeight<=line*lines+1)lo=mid;else hi=mid-1;
      }
      start=lo;
    }
    if(!pages.length)pages=[0];
    show();
  };
  const queue=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>layout());};
  copy.textContent=text;
  const ro=new ResizeObserver(queue);ro.observe(toast);
  const dock=document.getElementById('lt26-hud-dock');if(dock)ro.observe(dock);
  const mo=new MutationObserver(queue);mo.observe(document.body,{attributes:true,attributeFilter:['class']});
  window.addEventListener('resize',queue);window.visualViewport?.addEventListener('resize',queue);
  layout();queue();
  void document.fonts?.ready.then(()=>layout(true));
  return ()=>{disposed=true;ro.disconnect();mo.disconnect();cancelAnimationFrame(frame);window.removeEventListener('resize',queue);window.visualViewport?.removeEventListener('resize',queue);};
}
