const {app, BrowserWindow, Menu, protocol, session, dialog, shell} = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { initSteamworks } = require('./steamworks-bridge.cjs');
const metadata = require('./package.json');
const edition = metadata.edition === 'demo' ? 'demo' : 'full';
const title = edition === 'demo' ? 'Lembur Terakhir Demo' : 'Lembur Terakhir';
app.setName(title);
const steam = initSteamworks(__dirname);
if(!app.commandLine.hasSwitch('user-data-dir'))app.setPath('userData', path.join(app.getPath('appData'), 'LemburTerakhir-' + edition));
protocol.registerSchemesAsPrivileged([{scheme:'lembur',privileges:{standard:true,secure:true,supportFetchAPI:true,stream:true}}]);
const origin = 'lembur://game';
const root = path.join(__dirname, 'web');
const localURL = value => {try {const u=new URL(value);return u.protocol==='lembur:'&&u.hostname==='game'&&!u.port&&!u.username&&!u.password;} catch {return false;}};
const ALLOWED_EXTERNAL_HOSTS = new Set(['lemburterakhir.id','www.lemburterakhir.id','lynk.id','itch.io','ariefk12.itch.io','lemburterakhir.itch.io','store.steampowered.com','trakteer.id','saweria.co','play.google.com','discord.gg','discord.com']);
const allowedExternalURL = value => {try {const u=new URL(value);return u.protocol==='https:'&&ALLOWED_EXTERNAL_HOSTS.has(u.hostname);} catch {return false;}};
let window;
function createWindow(){
  window = new BrowserWindow({title,width:1280,height:800,minWidth:800,minHeight:540,backgroundColor:'#07120f',show:false,webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true,devTools:!app.isPackaged}});
  window.webContents.setWindowOpenHandler(({url})=>{if(allowedExternalURL(url))void shell.openExternal(url);return {action:'deny'};});
  window.webContents.on('will-navigate',(event,url)=>{if(!localURL(url)){event.preventDefault();if(allowedExternalURL(url))void shell.openExternal(url);}});
  window.webContents.on('will-attach-webview',event=>event.preventDefault());
  window.webContents.on('before-input-event',(event,input)=>{if(input.type==='keyDown'&&input.key==='F11'){event.preventDefault();window.setFullScreen(!window.isFullScreen())}});
  window.once('ready-to-show',()=>window.show());
  window.webContents.on('render-process-gone',()=>dialog.showErrorBox(title,'The game stopped. Please reopen it. / Game berhenti. Silakan buka kembali.'));
  window.loadURL(origin + '/');
}
app.whenReady().then(()=>{
  protocol.handle('lembur',async request=>{
    if(!localURL(request.url)||request.method!=='GET')return new Response('',{status:403});
    let pathname;try{pathname=decodeURIComponent(new URL(request.url).pathname)}catch{return new Response('',{status:400})}
    const target=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
    const relative=path.relative(root,target);
    if(relative.startsWith('..')||path.isAbsolute(relative)||!fs.existsSync(target)||!fs.statSync(target).isFile())return new Response('',{status:404});
    // Read only the bundled web root. A file:// fetch would also hit our network filter.
    const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.ttf':'font/ttf','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'};
    const headers=new Headers({'Content-Type':mime[path.extname(target)]||'application/octet-stream'});
    headers.set('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; media-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-src 'none'");
    return new Response(fs.readFileSync(target),{status:200,headers});
  });
  session.defaultSession.setPermissionRequestHandler((contents,permission,callback)=>callback(localURL(contents.getURL())&&['pointerLock','fullscreen'].includes(permission)));
  session.defaultSession.setPermissionCheckHandler((contents,permission)=>Boolean(contents&&localURL(contents.getURL())&&['pointerLock','fullscreen'].includes(permission)));
  session.defaultSession.webRequest.onBeforeRequest((details,callback)=>callback({cancel:!localURL(details.url)&&!details.url.startsWith('blob:lembur://game/')&&details.url!=='about:blank'}));
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(process.platform==='darwin'?[{label:title,submenu:[{role:'about'},{type:'separator'},{role:'quit'}]}]:[]),
    {label:'Game',submenu:[{label:'Fullscreen / Layar penuh',accelerator:'F11',click:()=>window?.setFullScreen(!window.isFullScreen())},{type:'separator'},{role:'quit',label:'Quit / Keluar'}]},
    {label:'Edit',submenu:[{role:'undo'},{role:'redo'},{type:'separator'},{role:'cut'},{role:'copy'},{role:'paste'},{role:'selectAll'}]},
  ]));
  createWindow();
  app.on('activate',()=>{if(BrowserWindow.getAllWindows().length===0)createWindow()});
});
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit()});
