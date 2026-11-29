/**
 * Captures real 1280x720 3D WebGL screenshots from the built full & demo bundles using Electron,
 * ready for itch.io, Lynk.id, Steam, and CrazyGames store pages.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { app, BrowserWindow } from 'electron';

const root = process.cwd();
const outDir = path.join(root, 'launch-kit');
fs.mkdirSync(outDir, { recursive: true });

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.glb': 'model/gltf-binary',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
};

function serveDir(dir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const clean = (req.url || '/').split('?')[0];
      const rel = clean === '/' ? 'index.html' : clean.replace(/^\/+/, '');
      const full = path.join(dir, rel);
      if (fs.existsSync(full) && fs.statSync(full).isFile()) {
        res.writeHead(200, { 'Content-Type': mime[path.extname(full)] || 'application/octet-stream' });
        fs.createReadStream(full).pipe(res);
      } else {
        res.writeHead(404);
        res.end('Not found');
      }
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}/` });
    });
  });
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

app.whenReady().then(async () => {
  const fullSrv = await serveDir(path.join(root, 'dist'));
  const demoSrv = await serveDir(path.join(root, 'dist-demo'));
  const win = new BrowserWindow({
    width: 1280,
    height: 720,
    useContentSize: true,
    show: false,
    backgroundColor: '#07120f',
    webPreferences: { contextIsolation: true, nodeIntegration: false },
  });

  const snap = async (filename) => {
    const img = await win.webContents.capturePage();
    const target = path.join(outDir, filename);
    fs.writeFileSync(target, img.toPNG());
    console.log('Captured:', filename, fs.statSync(target).size, 'bytes');
  };

  try {
    // 1. Full game Home Screen (with 3D office backdrop)
    await win.loadURL(fullSrv.url + '?lang=id');
    await wait(2400);
    await snap('screenshot-1-home.png');

    // 2. Classic Shift 3D Office Gameplay
    await win.webContents.executeJavaScript(`
      const btn = document.querySelector('#lt-quick-classic');
      if (btn) btn.click();
    `);
    await wait(2600);
    await snap('screenshot-2-office-3d.png');

    // 3. Episode Atrium Haunted Opening + TikTok Live HUD Showcase
    await win.loadURL(fullSrv.url + '?lang=id');
    await wait(2000);
    await win.webContents.executeJavaScript(`
      document.body.dataset.tiktokLive = '1';
      document.body.classList.add('lt-streamer-mode');
      const start = document.querySelector('#lt-btn-start');
      if (start) start.click();
    `);
    await wait(2600);
    await snap('screenshot-3-haunted-live.png');

    // 4. Public Demo 3D Gameplay (English)
    await win.loadURL(demoSrv.url + '?lang=en');
    await wait(2000);
    await win.webContents.executeJavaScript(`
      const start = document.querySelector('#pd-start');
      if (start) start.click();
    `);
    await wait(2400);
    await snap('screenshot-4-demo-en.png');
  } finally {
    win.destroy();
    fullSrv.server.close();
    demoSrv.server.close();
    app.quit();
  }
});
