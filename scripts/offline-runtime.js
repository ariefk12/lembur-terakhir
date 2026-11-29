// BUILD, FILES, INITIAL, PACKS and METADATA are generated from the final Rollup graph.
const explicitUpdate=client=>['kompleks-v19','hantu-v19','jamnol-v20','jalanpulang-v21','jejak-v22','subuh-v23','sambungan-v24','kursi-v25','bagasi-v26'].includes(new URL(client.url).searchParams.get('update'));
const scope=new URL(self.registration.scope);
// Cache Storage is shared by every service worker on the origin, including the demo.
// The new prefix also protects these downloads from older workers' broad cleanup.
const cachePrefix='lembur-offline:'+encodeURIComponent(scope.pathname)+':';
const CACHE=cachePrefix+BUILD;
const revision=new Map();
let pending=Promise.resolve();
function serialized(task) {
  const result=pending.then(task);
  pending=result.catch(()=>{});
  return result;
}
function filePath(value) {
  try {
    const url=new URL(value,scope);
    return url.origin===scope.origin&&url.pathname.startsWith(scope.pathname)?url.pathname.slice(scope.pathname.length):'';
  }catch{return '';}
}
const required=id=>[...INITIAL,...PACKS[id]];
const bytes=files=>files.reduce((n,path)=>n+METADATA[path].size,0);
function removable(id) {
  return PACKS[id].filter(path=>!INITIAL.includes(path)&&!Object.keys(PACKS).some(other=>other!==id&&PACKS[other].includes(path)));
}
async function inventory(cache) {
  const paths=new Set((await cache.keys()).map(key=>filePath(key.url)));
  return Object.keys(PACKS).map(id=>{
    const missing=required(id).filter(path=>!paths.has(path));
    const own=id==='office'?required(id):PACKS[id];
    return {id,ready:!missing.length,bytes:bytes(own),downloadedBytes:bytes(own.filter(path=>paths.has(path))),missingBytes:bytes(missing),removableBytes:bytes(removable(id).filter(path=>paths.has(path)))};
  });
}
async function notifyChange() {
  const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  for(const client of clients)client.postMessage({type:'OFFLINE_CHAPTERS_CHANGED',build:CACHE});
}
async function verifyResponse(path,response,onBytes) {
  if(!response.ok||response.redirected||!response.body)throw Error('Berkas bab belum tersedia. Periksa koneksi lalu coba lagi.');
  const expected=METADATA[path],data=new Uint8Array(expected.size);
  const reader=response.clone().body.getReader();let length=0;
  while(true){
    const part=await reader.read();if(part.done)break;
    if(length+part.value.length>data.length){void reader.cancel().catch(()=>{});throw Error('Berkas tidak cocok dengan versi game ini.');}
    data.set(part.value,length);length+=part.value.length;onBytes?.(part.value.length);
  }
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('');
  if(length!==expected.size||hash!==expected.hash)throw Error('Berkas tidak cocok dengan versi game ini. Muat ulang lalu coba lagi.');
}
async function verifiedFile(path,onBytes) {
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),60000);
  try{
    const response=await fetch(new URL(path,scope),{cache:'reload',signal:abort.signal});
    await verifyResponse(path,response,onBytes);
    return response;
  }catch(error){abort.abort();throw error;}
  finally{clearTimeout(timer);}
}
async function download(cache,id,send){
  const missing=[];
  for(const path of required(id))if(!await cache.match(path,{ignoreVary:true}))missing.push(path);
  const total=bytes(missing),inserted=[];let loaded=0;
  send?.({progress:true,loaded,total});
  try{
    for(const path of missing){
      const response=await verifiedFile(path,count=>{loaded+=count;send?.({progress:true,loaded,total});});
      await cache.put(path,response);
      inserted.push(path);
    }
  }catch(error){
    await Promise.all(inserted.map(path=>cache.delete(path,{ignoreVary:true})));
    if(error.name==='QuotaExceededError')throw Error('Penyimpanan penuh. Hapus unduhan bab lain lalu coba lagi.');
    if(error.name==='TypeError'||error.name==='AbortError')throw Error('Unduhan terputus. Periksa koneksi lalu coba lagi.');
    throw error;
  }
  if(inserted.length)await notifyChange();
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const core=INITIAL.map(path=>{
    const digest=METADATA[path].hash.match(/../g).map(pair=>parseInt(pair,16));
    return new Request(new URL(path,scope),{cache:'default',integrity:'sha256-'+btoa(String.fromCharCode(...digest))});
  });
  await caches.open(CACHE).then(cache=>cache.addAll(core));
  const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  if(clients.some(explicitUpdate))await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys()){
    if(name.startsWith(cachePrefix)&&name!==CACHE){
      await caches.delete(name);
    }else if(/^lembur-offline-[0-9a-f]{12}$/.test(name)){
      const previous=await caches.open(name);
      const pages=(await previous.keys()).filter(request=>new URL(request.url).pathname.endsWith('/index.html'));
      if(pages.length===1&&pages[0].url===new URL('index.html',scope).href)await caches.delete(name);
    }
  }
  await self.clients.claim();
  for(const client of await self.clients.matchAll({type:'window'}))if(explicitUpdate(client))client.navigate(client.url).catch(()=>{});
})()));
self.addEventListener('message',event=>{
  if(event.data==='ACTIVATE_UPDATE'){event.waitUntil(self.skipWaiting());return;}
  const message=event.data,port=event.ports[0];
  if(message?.type!=='OFFLINE_CHAPTERS')return;
  const send=response=>{try{port?.postMessage(response);}catch{/* Caller navigated away. */}};
  if(!INITIAL.includes(filePath(message.entry))){send({error:'Versi halaman berbeda. Terapkan pembaruan di beranda atau muat ulang.'});return;}
  event.waitUntil(serialized(async()=>{
    const cache=await caches.open(CACHE),id=message.id;
    if(message.action==='status'){send({chapters:await inventory(cache),build:CACHE});return;}
    if(!Object.hasOwn(PACKS,id))throw Error('Bab tidak tersedia di versi ini.');
    if(message.action==='download'||message.action==='visit')await download(cache,id,port?send:null);
    else if(message.action==='remove'){
      for(const path of removable(id)){
        revision.set(path,(revision.get(path)||0)+1);
        await cache.delete(path,{ignoreVary:true});
      }
      await notifyChange();
    }else throw Error('Pilihan pengelola offline tidak dikenali.');
    if(port)send({chapters:await inventory(cache),build:CACHE});
  }).catch(error=>send({error:error.message||'Penyimpanan offline belum tersedia.'})));
});
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==self.location.origin||url.pathname.endsWith('/sw.js'))return;
  const path=filePath(url),epoch=revision.get(path)||0;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    if(request.mode==='navigate')return (await cache.match('index.html',{ignoreVary:true}))||(await fetch(request).catch(()=>null))||new Response('',{status:504});
    const saved=await cache.match(request,{ignoreSearch:true,ignoreVary:true});
    if(saved)return saved;
    try{
      const response=await fetch(request);
      if(response.ok&&FILES.includes(path))try{
        await verifyResponse(path,response);
        await serialized(async()=>{
          if(epoch!==(revision.get(path)||0))return;
          await cache.put(path,response.clone());
          if(!INITIAL.includes(path))await notifyChange();
        });
      }catch{/* Online play continues when the cache is full. */}
      return response;
    }catch{return new Response('',{status:504});}
  })());
});
