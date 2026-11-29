import { app, BrowserWindow } from 'electron';
import { createServer } from 'vite';

const testName = process.argv[2];
const demo = process.argv.includes('--demo');
const publicDemo = process.argv.includes('--public-demo');
const production = process.argv.includes('--production');
if (production) process.env.NODE_ENV = 'production';
setTimeout(() => {
  console.error(`Timed out waiting for ${testName}.`);
  app.exit(1);
}, publicDemo ? 90000 : 30000);

async function run() {
  const server = await createServer({
    ...(publicDemo ? { mode: 'demo' } : { configFile: false }),
    ...(production ? { mode: 'production' } : {}),
    server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
  try {
    await server.listen();
    const keyboard = process.argv.includes('--keyboard') ? await import(`./${testName}-keyboard.mjs`) : null;
    const win = new BrowserWindow({
      show: false,
      webPreferences: { partition: 'game-ui-tests', backgroundThrottling: false },
    });
    for (const lang of ['id', 'en']) {
      const url = new URL(`tests/${testName}.html`, server.resolvedUrls.local[0]);
      url.searchParams.set('lang', lang);
      if (demo) url.searchParams.set('demo', '1');
      await win.loadURL(url.href);
      const result = keyboard ? await keyboard.runTest(win.webContents, lang) : await win.webContents.executeJavaScript('window.runTest()');
      console.log(`PASS ${testName}${keyboard ? ' keyboard' : ''} (${lang}${demo ? ', demo' : ''})`);
      if (typeof result === 'string') console.log(result);
    }
  } finally {
    await server.close();
  }
}

app.whenReady().then(run).then(() => app.exit(0)).catch(error => {
  console.error(error);
  app.exit(1);
});
