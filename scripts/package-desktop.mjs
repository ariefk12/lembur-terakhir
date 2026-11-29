import {packager} from '@electron/packager';
import {cp,writeFile,readFile,mkdtemp,rm,access} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const pkg=JSON.parse(await readFile(path.join(root,'package.json'),'utf8'));
const edition=process.argv[2]||'demo';
const target=process.argv[3]||'darwin-arm64';
if(!['demo','full'].includes(edition)||!['darwin-arm64','win32-x64'].includes(target))throw Error('Usage: node scripts/package-desktop.mjs demo|full darwin-arm64|win32-x64');
const [platform,arch]=target.split('-');
const zipName=`electron-v${pkg.devDependencies.electron}-${platform}-${arch}.zip`;
let electronZipDir;
try{
  await access(path.join(root,'.electron-cache',zipName));
  const checksums=JSON.parse(await readFile(path.join(root,'node_modules/electron/checksums.json'),'utf8'));
  const digest=createHash('sha256').update(await readFile(path.join(root,'.electron-cache',zipName))).digest('hex');
  if(digest!==checksums[zipName])throw Error('Electron archive checksum mismatch: '+zipName);
  electronZipDir=path.join(root,'.electron-cache');
}catch(error){if(error.code!=='ENOENT')throw error}
const staging=await mkdtemp(path.join(tmpdir(),'lembur-package-'));
try{
  await cp(path.join(root,edition==='demo'?'dist-demo':'dist'),path.join(staging,'web'),{recursive:true});
  await cp(path.join(root,'desktop/main.cjs'),path.join(staging,'main.cjs'));
  await cp(path.join(root,'desktop/steamworks-bridge.cjs'),path.join(staging,'steamworks-bridge.cjs'));
  await writeFile(path.join(staging,'package.json'),JSON.stringify({name:'lembur-terakhir-'+edition,productName:edition==='demo'?'Lembur Terakhir Demo':'Lembur Terakhir',author:'Lembur Terakhir',version:pkg.version,edition,main:'main.cjs',private:true},null,2));
  const name=edition==='demo'?'LemburTerakhirDemo':'LemburTerakhir';
  const output=await packager({dir:staging,out:path.join(root,'desktop-builds'),name,platform,arch,electronVersion:pkg.devDependencies.electron,electronZipDir,appVersion:pkg.version,buildVersion:pkg.version,appBundleId:'com.lemburterakhir.'+edition,appCategoryType:'public.app-category.adventure-games',asar:true,prune:false,overwrite:true,osxSign:undefined,win32metadata:{ProductName:name,FileDescription:'Indonesian office anomaly horror game'}, ...(platform==='win32'?{win32metadata:{ProductName:name,FileDescription:'Indonesian office anomaly horror game'},windowsSign:undefined}: {})});
  for(const dir of output){
    await writeFile(path.join(dir,'MULAI-DI-SINI.txt'),`LEMBUR TERAKHIR ${edition.toUpperCase()} v${pkg.version}\n\n${platform==='win32'?'Extract the entire ZIP, then open '+name+'.exe. Keep all companion files together.\nEkstrak seluruh ZIP, lalu buka '+name+'.exe. Jangan pisahkan file pendamping.':'Open '+name+'.app. / Buka '+name+'.app.'}\n\nWASD move / jalan; mouse look / melihat; E interact / interaksi; F flashlight / senter; P pause / jeda; F11 fullscreen.\nWorks offline. Saves stay on this device; demo and full game use separate profiles.\n${edition==='demo'?'Choose Bahasa Indonesia or English in Settings on the main menu.\nFeedback is an optional local JSON download; share it with the developer manually if willing.':'Internal QA build. Story and full-game interface currently in Bahasa Indonesia.'}\n\nPRE-RELEASE / BELUM RILIS\nUnsigned ${platform==='win32'?'Windows x64 build. Packaged on macOS; native Windows testing is still required.':'macOS Apple Silicon build. Not notarized for public distribution.'}\nNo Steam account, purchase or internet connection needed to play this test build.\n`);
  }
  console.log(JSON.stringify({edition,version:pkg.version,target,output},null,2));
}finally{await rm(staging,{recursive:true,force:true})}
