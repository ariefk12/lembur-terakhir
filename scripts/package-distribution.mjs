import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const target = process.argv[2] || 'all';
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const releaseDir = path.resolve('release');
fs.mkdirSync(releaseDir, { recursive: true });

const bundles = [
  {
    id: 'itch',
    src: 'dist-demo',
    out: path.join(releaseDir, `lembur-terakhir-itch-demo-v${pkg.version}.zip`),
    buildHint: 'npm run build:demo',
  },
  {
    id: 'portal',
    src: 'dist-portal',
    out: path.join(releaseDir, `lembur-terakhir-portal-arcade-v${pkg.version}.zip`),
    buildHint: 'npm run build:portal',
  },
  {
    id: 'yandex',
    src: 'dist-yandex',
    out: path.join(releaseDir, `lembur-terakhir-yandex-playhop-v${pkg.version}.zip`),
    buildHint: 'npm run build:yandex',
  },
  {
    id: 'web-full',
    src: 'dist',
    out: path.join(releaseDir, `lembur-terakhir-full-web-v${pkg.version}.zip`),
    buildHint: 'npm run build',
  },
];

const selected = target === 'all' ? bundles : bundles.filter((b) => b.id === target);
if (!selected.length) {
  console.error(`Unknown target "${target}". Use: all | itch | portal | web-full`);
  process.exit(1);
}

const results = [];
for (const bundle of selected) {
  const srcAbs = path.resolve(bundle.src);
  if (!fs.existsSync(srcAbs)) {
    throw new Error(`Missing "${bundle.src}". Run "${bundle.buildHint}" first.`);
  }
  if (fs.existsSync(bundle.out)) fs.unlinkSync(bundle.out);
  execFileSync('zip', ['-rq', bundle.out, '.'], { cwd: srcAbs });
  const bytes = fs.statSync(bundle.out).size;
  results.push({ id: bundle.id, file: path.relative(process.cwd(), bundle.out), bytes, mb: Number((bytes / 1048576).toFixed(2)) });
}

console.log(JSON.stringify({ packaged: results }, null, 2));
