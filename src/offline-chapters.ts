import {SIDE_CHAPTERS,sideChapters,type SideChapter} from './side-chapters';
type OptionalChapter = SideChapter|'bus'|'terminal'|'baggage'|'hotel';
type Chapter = 'office'|OptionalChapter;
type Action = 'status'|'download'|'remove';
interface Pack {id:Chapter;ready:boolean;bytes:number;downloadedBytes:number;missingBytes:number;removableBytes:number}
interface Progress {loaded:number;total:number}
const names = {
  ...Object.fromEntries(sideChapters.map(id=>[id,SIDE_CHAPTERS[id].title])),
  office:'Kantor dan berkas dasar',bus:'Bus Terakhir',terminal:'Terminal Sebelum Subuh',baggage:'Bagasi Tanpa Pemilik',hotel:'Penginapan Transit',
} as Record<Chapter,string>;
const entry = () => document.querySelector<HTMLScriptElement>('script[type=module][src]')?.src??'';
const size=(n:number)=>n>=1024*1024?(n/1024/1024).toLocaleString('id-ID',{maximumFractionDigits:2})+' MiB':n>=1024?(n/1024).toLocaleString('id-ID',{maximumFractionDigits:1})+' KiB':n+' B';

export function cacheVisitedChapter(id:OptionalChapter):void {
  if(!import.meta.env.PROD||!('serviceWorker' in navigator))return;
  const pageEntry=entry();
  void navigator.serviceWorker.ready.then(registration=>{
    registration.active?.postMessage({type:'OFFLINE_CHAPTERS',entry:pageEntry,action:'visit',id});
  }).catch(()=>{});
}

function request(worker:ServiceWorker,action:Action,id:Chapter|undefined,onProgress?:(value:Progress)=>void):Promise<Pack[]> {
  return new Promise((resolve,reject)=>{
    const channel=new MessageChannel();
    let timer=0;
    const finish=()=>{clearTimeout(timer);channel.port1.close();};
    const timeout=()=>{
      clearTimeout(timer);
      timer=window.setTimeout(()=>{finish();reject(Error('Pengelola belum menjawab. Periksa koneksi atau pembaruan di beranda, lalu coba lagi.'));},action==='download'?80000:15000);
    };
    channel.port1.onmessage=e=>{
      if(e.data?.progress){timeout();onProgress?.(e.data);return;}
      finish();
      if(Array.isArray(e.data?.chapters))resolve(e.data.chapters);
      else reject(Error(e.data?.error||'Daftar bab belum tersedia.'));
    };
    timeout();
    try{worker.postMessage({type:'OFFLINE_CHAPTERS',action,id,entry:entry()},[channel.port2]);}
    catch(error){finish();reject(error);}
  });
}

/** Settings can exist on home and in game. Operations survive closing either disclosure. */
export class OfflineChaptersUI {
  private packs:Pack[]=[];
  private worker:ServiceWorker|null=null;
  private status='Menyiapkan penyimpanan offline…';
  private busy:Chapter|null=null;
  private progress:Progress|null=null;
  private revision=0;
  private needsRefresh=false;
  private canRetryInstall=false;

  constructor(private retryInstall:()=>void){
    if(!import.meta.env.PROD){this.status='Pengelola bab tersedia pada versi web yang dipublikasikan.';return;}
    if(!('serviceWorker' in navigator)){this.status='Browser ini belum mendukung penyimpanan bab offline.';return;}
    navigator.serviceWorker.addEventListener('message',e=>{
      if(e.data?.type==='OFFLINE_CHAPTERS_CHANGED'&&(!e.source||e.source===this.worker)&&this.isOpen())void this.sync();
    });
    navigator.serviceWorker.addEventListener('controllerchange',()=>this.useWorker(navigator.serviceWorker.controller));
    window.addEventListener('offline',()=>this.render());
    window.addEventListener('online',()=>{if(this.isOpen())void this.sync();else this.render();});
  }

  useWorker(worker:ServiceWorker|null):void {
    if(!worker||worker===this.worker)return;
    this.worker=worker;this.packs=[];this.status='Memeriksa bab tersimpan…';this.revision++;
    this.busy=null;this.progress=null;this.needsRefresh=false;
    this.render();
    if(this.isOpen())void this.sync();
  }
  preparing():void {
    if(this.worker)return;
    this.canRetryInstall=false;this.status='Menyiapkan penyimpanan offline…';this.render();
  }
  unavailable():void {
    if(this.worker)return;
    this.canRetryInstall=true;this.status='Pemasangan offline gagal. Periksa koneksi dan ruang penyimpanan, lalu coba lagi.';this.render();
  }

  attach(host:HTMLElement):void {
    const details=document.createElement('details');details.dataset.offlineChapters='';
    details.style.cssText='margin:12px 0;padding:8px;border:1px solid #68836d;border-radius:5px;background:#162a20';
    details.innerHTML='<summary style="min-height:36px;cursor:pointer;font-weight:bold">Kelola bab offline</summary><div data-offline-list></div><p data-offline-report role="status" aria-live="polite"></p><button type="button" class="lt-btn lt-btn-small" data-offline-refresh>Periksa unduhan</button>';
    details.addEventListener('toggle',()=>{if(details.open)void this.sync();});
    details.addEventListener('click',e=>{
      const btn=(e.target as Element).closest<HTMLButtonElement>('button');
      if(!btn)return;
      if(btn.hasAttribute('data-offline-refresh')){
        if(this.worker)void this.sync();
        else if(this.canRetryInstall)this.retryInstall();
      }
      else if(btn.dataset.offlineDownload)void this.change('download',btn.dataset.offlineDownload as Chapter);
      else if(btn.dataset.offlineRemove)void this.change('remove',btn.dataset.offlineRemove as Chapter);
    });
    const anchor=host.querySelector('[data-install-help]');
    if(anchor)anchor.after(details);else host.append(details);
    this.render();
  }
  private isOpen():boolean{return !!document.querySelector('details[data-offline-chapters][open]');}
  private async sync(operationMessage=''):Promise<void>{
    if(this.busy){this.needsRefresh=true;return;}
    if(!this.worker){this.render();return;}
    const ticket=++this.revision;
    try{
      const packs=await request(this.worker,'status',undefined);
      if(ticket!==this.revision)return;
      this.packs=packs;this.status=operationMessage;
    }catch(error){
      if(ticket!==this.revision)return;
      this.packs=[];this.status=operationMessage||(error instanceof Error?error.message:'Gagal membaca daftar bab.');
    }
    this.render();
  }
  private async change(action:'download'|'remove',id:Chapter):Promise<void>{
    const worker=this.worker;if(this.busy||!worker)return;
    const ticket=++this.revision;
    this.busy=id;this.progress=null;this.needsRefresh=false;
    this.status=(action==='download'?'Mengunduh ':'Menghapus ')+names[id]+'…';this.render();
    try{
      const packs=await request(worker,action,id,progress=>{
        if(ticket!==this.revision)return;
        this.progress=progress;this.render();
      });
      if(ticket!==this.revision)return;
      this.packs=packs;this.status=action==='remove'?'Unduhan '+names[id]+' dihapus.':names[id]+' siap dimainkan offline.';
    }catch(error){
      if(ticket!==this.revision)return;
      this.needsRefresh=true;
      this.status=error instanceof Error?error.message:'Operasi gagal. Coba lagi.';
    }
    this.busy=null;this.progress=null;
    if(this.needsRefresh){
      this.needsRefresh=false;
      await this.sync(this.status);
    }else this.render();
  }
  private render():void{
    for(const host of document.querySelectorAll<HTMLElement>('[data-offline-chapters]')){
      const list=host.querySelector<HTMLElement>('[data-offline-list]')!;
      for(const row of list.querySelectorAll<HTMLElement>('[data-pack]'))if(!this.packs.some(p=>p.id===row.dataset.pack))row.remove();
      for(const pack of this.packs){
        let row=list.querySelector<HTMLElement>('[data-pack="'+pack.id+'"]');
        if(!row){
          row=document.createElement('article');row.dataset.pack=pack.id;row.style.cssText='padding:8px 0;border-top:1px solid #49634e;line-height:1.5';
          row.innerHTML='<strong></strong><div data-pack-status></div><progress max="100" hidden></progress><div><button type="button" class="lt-btn lt-btn-small" data-download>Unduh</button> <button type="button" class="lt-btn lt-btn-small" data-remove>Hapus unduhan</button></div>';
          row.querySelector('strong')!.textContent=names[pack.id];list.append(row);
        }
        const dl=row.querySelector<HTMLButtonElement>('[data-download]')!,rm=row.querySelector<HTMLButtonElement>('[data-remove]')!;
        dl.dataset.offlineDownload=pack.id;rm.dataset.offlineRemove=pack.id;
        dl.hidden=pack.ready;dl.disabled=!!this.busy||!navigator.onLine;
        rm.hidden=!pack.removableBytes;rm.disabled=!!this.busy;
        const info=row.querySelector<HTMLElement>('[data-pack-status]')!;
        info.textContent=pack.ready?'Siap offline · '+size(pack.bytes)
          :pack.downloadedBytes?'Belum lengkap · '+size(pack.downloadedBytes)+' tersimpan · '+size(pack.missingBytes)+' lagi'
          :'Belum diunduh · '+size(pack.missingBytes);
        const meter=row.querySelector<HTMLProgressElement>('progress')!,progress=this.busy===pack.id&&this.progress;
        meter.hidden=!progress;
        if(progress){meter.max=Math.max(1,progress.total);meter.value=progress.loaded;meter.setAttribute('aria-label','Mengunduh '+names[pack.id]);info.textContent='Mengunduh '+size(progress.loaded)+' / '+size(progress.total);}
      }
      host.querySelector<HTMLElement>('[data-offline-report]')!.textContent=this.status||(!navigator.onLine?'Sedang offline. Bab yang siap bisa dimainkan.':'Ukuran berkas ditampilkan sebelum kompresi jaringan.');
      const refresh=host.querySelector<HTMLButtonElement>('[data-offline-refresh]')!;
      refresh.disabled=!!this.busy||(!this.worker&&!this.canRetryInstall);
      refresh.textContent=!this.worker&&this.canRetryInstall?'Coba lagi':'Periksa unduhan';
    }
  }
}
