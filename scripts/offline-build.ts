import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import type { Plugin } from 'vite';

const chapterModules = {
  office: 'pocong-visual', pottery: 'pottery-world',
  sign: 'sign-world',
  library: 'library-world',
  ice: 'ice-world',
  fair: 'fair-world', kite: 'kite-world', auction: 'auction-world', batik: 'batik-world', planet: 'planet-world', flats: 'flats-world', rally: 'rally-world', daycare: 'daycare-world', exhibit: 'exhibit-world', training: 'training-world',
  bus: 'bus-chapter-world', terminal: 'terminal-chapter-world', baggage: 'baggage-world', hotel: 'hotel-world',
};

export function offlineBuild(): Plugin {
  let resolvedOutDir=resolve('dist'), runtimeFile='';
  const initial = new Set<string>(), chapters:Record<string,string[]> = {};
  return {
    name:'lembur-offline',apply:'build',
    configResolved(config) {
      resolvedOutDir=resolve(config.root,config.build.outDir||'dist');
      runtimeFile=resolve(config.root,'scripts/offline-runtime.js');
    },
    generateBundle(_options,bundle) {
      initial.clear();
      for(const id of Object.keys(chapters))delete chapters[id];
      function collect(name:string, found:Set<string>) {
        if(found.has(name))return;
        found.add(name);
        const chunk=bundle[name];
        if(chunk?.type!=='chunk')return;
        for(const dependency of [...chunk.imports,...chunk.referencedFiles]) collect(dependency,found);
        chunk.viteMetadata?.importedCss.forEach(path=>found.add(path));
        chunk.viteMetadata?.importedAssets.forEach(path=>found.add(path));
      }
      for(const chunk of Object.values(bundle)){
        if(chunk.type!=='chunk')continue;
        if(chunk.isEntry)collect(chunk.fileName,initial);
        for(const [id,file] of Object.entries(chapterModules)){
          if(chunk.facadeModuleId?.replace(/\\/g,'/').endsWith('/src/'+file+'.ts')){
            const found=new Set<string>();collect(chunk.fileName,found);chapters[id]=[...found].sort();
          }
        }
      }
    },
    closeBundle() {
      const files:string[]=[];
      function walk(dir:string,prefix=''){
        for(const item of readdirSync(dir,{withFileTypes:true})){
          const name=prefix+item.name;
          if(item.isDirectory())walk(join(dir,item.name),name+'/');
          else if(name!=='sw.js'&&!name.endsWith('.map'))files.push(name);
        }
      }
      walk(resolvedOutDir);files.sort();
      const chapterAssets=new Set(Object.values(chapters).flat());
      const skipPrecache=(name:string)=>/^assets\/en-[^/]+\.json$/.test(name)||name==='og-image.jpg'||name==='robots.txt'||name==='sitemap.xml';
      const core=files.filter(name=>!skipPrecache(name)&&(initial.has(name)||(!name.endsWith('.js')&&!chapterAssets.has(name))));
      const metadata:Record<string,{size:number;hash:string}>={};
      for(const name of files){
        const bytes=readFileSync(join(resolvedOutDir,name));
        metadata[name]={size:bytes.length,hash:createHash('sha256').update(bytes).digest('hex')};
      }
      const packs:Record<string,string[]>={office:[]};
      for(const [id,dependencies] of Object.entries(chapters))packs[id]=dependencies.filter(name=>files.includes(name)&&!core.includes(name));
      const runtime=readFileSync(runtimeFile,'utf8');
      const build=createHash('sha256').update(JSON.stringify([metadata,packs,core])).update(runtime).digest('hex').slice(0,12);
      writeFileSync(join(resolvedOutDir,'sw.js'),`const BUILD='${build}';
const FILES=${JSON.stringify(files)};
const INITIAL=${JSON.stringify(core)};
const PACKS=${JSON.stringify(packs)};
const METADATA=${JSON.stringify(metadata)};
${runtime}`);
    },
  };
}
