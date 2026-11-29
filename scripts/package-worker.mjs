import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';

// Default to packaging the Public Demo to prevent accidental free full-game leaks.
// Pass `--edition=full` explicitly only for private QA deployments.
const args = process.argv.slice(2);
const fullFlag = args.includes('--edition=full') || args.includes('full');
const edition = fullFlag ? 'full' : 'demo';
const sourceDir = fullFlag ? 'dist' : 'dist-demo';
if (!fs.existsSync(sourceDir)) {
  throw new Error(`Build directory "${sourceDir}" not found. Run "${fullFlag ? 'npm run build' : 'npm run build:demo'}" first.`);
}

const types = {
  '.glb': 'model/gltf-binary',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
};

const entries = {};
function walk(dir, prefix = '') {
  for (const file of fs.readdirSync(dir, { withFileTypes: true })) {
    const name = prefix + file.name;
    if (file.isDirectory()) walk(path.join(dir, file.name), name + '/');
    else {
      const raw = fs.readFileSync(path.join(dir, file.name));
      entries['/' + name] = {
        type: types[path.extname(name)] || 'application/octet-stream',
        gzip: zlib.gzipSync(raw, { level: 9 }).toString('base64'),
        etag: '"' + crypto.createHash('sha256').update(raw).digest('hex').slice(0, 24) + '"',
        cache: name.startsWith('assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
      };
    }
  }
}
walk(sourceDir);

const code = `const files=${JSON.stringify(entries)};
const decoded=new Map();
const escAttr=v=>String(v||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const jsonRes=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
async function gunzipText(bytes){return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();}
async function handleApi(request,url,env){
  if(url.pathname==='/api/events'&&request.method==='POST'){
    const body=await request.text().catch(()=>'');
    if(body.length>4096)return jsonRes({ok:false},413);
    if(env?.LEMBUR_KV){
      try{
        const parsed=JSON.parse(body);
        const day=new Date(Date.now()+7*3600*1000).toISOString().slice(0,10);
        const key='evt:'+day+':'+String(parsed.event||'unknown').replace(/[^a-z0-9_:-]/gi,'').slice(0,40);
        const prev=Number(await env.LEMBUR_KV.get(key))||0;
        await env.LEMBUR_KV.put(key,String(prev+1),{expirationTtl:86400*90});
      }catch{}
    }
    return jsonRes({ok:true});
  }
  if(url.pathname==='/api/feedback'&&request.method==='POST'){
    const body=await request.text().catch(()=>'');
    if(body.length>16384)return jsonRes({ok:false},413);
    if(env?.LEMBUR_KV){
      const id='fb:'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
      await env.LEMBUR_KV.put(id,body,{expirationTtl:86400*180});
      return jsonRes({ok:true,stored:true,id});
    }
    return jsonRes({ok:true,stored:false});
  }
  if(url.pathname==='/api/daily-leaderboard'){
    const today=new Date(Date.now()+7*3600*1000).toISOString().slice(0,10);
    const date=(url.searchParams.get('date')||today).replace(/[^0-9-]/g,'').slice(0,10)||today;
    const key='daily:'+date;
    if(request.method==='GET'){
      const list=env?.LEMBUR_KV?JSON.parse((await env.LEMBUR_KV.get(key))||'[]'):[];
      return jsonRes({date,entries:list.slice(0,50)});
    }
    if(request.method==='POST'){
      try{
        const p=await request.json();
        const name=String(p.name||'Karyawan').trim().slice(0,28)||'Karyawan';
        const company=String(p.company||'').trim().slice(0,32);
        const timeSec=Math.max(10,Math.min(86400,Math.round(Number(p.timeSec)||0)));
        const bonusRp=Math.max(0,Math.min(50000000,Math.round(Number(p.bonusRp)||0)));
        const won=Boolean(p.won);
        if(!env?.LEMBUR_KV)return jsonRes({ok:true,stored:false,date});
        const list=JSON.parse((await env.LEMBUR_KV.get(key))||'[]');
        list.push({name,company,timeSec,bonusRp,won,at:Date.now()});
        list.sort((a,b)=>Number(b.won)-Number(a.won)||a.timeSec-b.timeSec||b.bonusRp-a.bonusRp);
        const top=list.slice(0,50);
        await env.LEMBUR_KV.put(key,JSON.stringify(top),{expirationTtl:86400*14});
        return jsonRes({ok:true,stored:true,date,rank:top.findIndex(e=>e.name===name&&e.timeSec===timeSec)+1,entries:top.slice(0,20)});
      }catch{return jsonRes({ok:false},400);}
    }
  }
  return jsonRes({ok:false,error:'Not found'},404);
}
export default {async fetch(request,env){
 const url=new URL(request.url);
 if(url.pathname.startsWith('/api/'))return handleApi(request,url,env);
 const name=url.pathname==='/'?'/index.html':url.pathname,asset=files[name];
 if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405,headers:{Allow:'GET, HEAD'}});
 if(!asset)return new Response('Not found',{status:404});
 const headers={'Content-Type':asset.type,'Cache-Control':asset.cache,'ETag':asset.etag,'X-Content-Type-Options':'nosniff','X-Frame-Options':'SAMEORIGIN','Referrer-Policy':'strict-origin-when-cross-origin','Vary':'Accept-Encoding'};
 if(name==='/sw.js')headers['Service-Worker-Allowed']='/';
 if(name==='/index.html'){
  headers['Content-Security-Policy']="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; media-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'self'";
 }
 let bytes=decoded.get(name);if(!bytes){bytes=Uint8Array.from(atob(asset.gzip),c=>c.charCodeAt(0));decoded.set(name,bytes)}
 const pt=url.searchParams.get('pt'),boss=url.searchParams.get('boss'),seed=url.searchParams.get('seed'),lang=url.searchParams.get('lang');
 if(name==='/index.html'&&(pt||boss||seed||lang==='en')&&request.method==='GET'){
  let html=await gunzipText(bytes);
  const ogTitle=pt
    ?(lang==='en'?'Overtime Challenge at '+pt+' — Lembur Terakhir':'Berani Lembur di '+pt+'? — Lembur Terakhir')
    :(lang==='en'?'Lembur Terakhir: The Last Overtime — Free Horror Demo':'Lembur Terakhir — Horor Shift Malam Kantor Indonesia');
  const ogDesc=pt||boss
    ?(lang==='en'?'Survive night shift'+(boss?' under '+boss:'')+(seed?' (Seed #'+seed+')':'')+'. Spot Pocong & Kuntilanak in your browser!':'Tantangan lembur'+(boss?' bareng '+boss:'')+(seed?' (Seed #'+seed+')':'')+'. Deteksi Pocong & Kuntilanak gratis di browser!')
    :(lang==='en'?'Indonesian folklore office anomaly horror. Spot Pocong & Kuntilanak, survive overtime, and escape to the lobby.':'Selesaikan revisi, deteksi anomali Pocong & Kuntilanak di gedung kantor, lalu cari jalan pulang.');
  html=html
    .replace(/<meta\\s+property="og:title"[\\s\\S]*?content="[^"]*"\\s*\\/?>/,'<meta property="og:title" content="'+escAttr(ogTitle)+'" />')
    .replace(/<meta\\s+property="og:description"[\\s\\S]*?content="[^"]*"\\s*\\/?>/,'<meta property="og:description" content="'+escAttr(ogDesc)+'" />')
    .replace(/<meta\\s+name="twitter:title"[\\s\\S]*?content="[^"]*"\\s*\\/?>/,'<meta name="twitter:title" content="'+escAttr(ogTitle)+'" />')
    .replace(/<meta\\s+name="twitter:description"[\\s\\S]*?content="[^"]*"\\s*\\/?>/,'<meta name="twitter:description" content="'+escAttr(ogDesc)+'" />');
  headers['Cache-Control']='no-cache';
  delete headers['ETag'];
  return new Response(html,{headers});
 }
 if((request.headers.get('If-None-Match')||'').split(',').some(tag=>tag.trim()==='*'||tag.trim().replace(/^W\\//,'')===asset.etag))return new Response(null,{status:304,headers});
 const encodings=(request.headers.get('Accept-Encoding')||'').split(',').map(value=>{const parts=value.trim().toLowerCase().split(';');const q=parts.slice(1).map(p=>p.trim()).find(p=>p.startsWith('q='));return{name:parts[0],q:q?Number(q.slice(2)):1}});
 const preference=encodings.find(e=>e.name==='gzip')||encodings.find(e=>e.name==='*');
 const gzip=Boolean(preference&&preference.q>0);
 if(gzip)headers['Content-Encoding']='gzip';
 const body=request.method==='HEAD'?null:gzip?bytes:new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
 return new Response(body,{headers,encodeBody:'manual'});
}};`;

fs.mkdirSync('release', { recursive: true });
fs.writeFileSync('release/worker.mjs', code);
fs.writeFileSync(
  'release/worker-manifest.json',
  JSON.stringify(
    {
      name: 'lembur-terakhir',
      edition,
      version: JSON.parse(fs.readFileSync('package.json', 'utf8')).version,
      files: Object.keys(entries),
      sourceBytes: Buffer.byteLength(code),
      compressedScriptBytes: zlib.gzipSync(code).byteLength,
      sha256: crypto.createHash('sha256').update(code).digest('hex'),
    },
    null,
    2,
  ),
);
console.log(
  JSON.stringify({
    edition,
    sourceDir,
    files: Object.keys(entries).length,
    sourceBytes: Buffer.byteLength(code),
    compressedScriptBytes: zlib.gzipSync(code).byteLength,
  }),
);
