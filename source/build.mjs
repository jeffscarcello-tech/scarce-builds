// Builds dist/app.json + dist/build.txt (for scarce-updater), dist/index.html (preview) and dist/worker.js (the site Worker).
// Run: node build.mjs   (Claude runs this; Jeff never needs to)
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { whatsNew } from './whatsnew.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), out = path.join(here, '..', 'dist'); fs.mkdirSync(out, { recursive: true });
const rd = f => fs.readFileSync(path.join(here, f), 'utf8');
const { build, label } = JSON.parse(rd('version.json'));
if (!/^[A-Za-z0-9._-]{3,40}$/.test(build)) throw new Error('bad build name');
if (/['"]/.test(label)) throw new Error('no quotes in label');
const news = whatsNew(here, build, 'sw.lastBuild');   // the lines at Update now (news.json)
const sub = t => t.split('__BUILD__').join(build).split('__LABEL__').join(label);
const css = sub(rd('src/app.css')), js = sub(rd('src/app.js')).replace(/<\/script/gi, '<\\/script');
const html = sub(rd('src/index.html')).replace('__CSS__', () => css).replace('__JS__', () => js).replace('</head>', () => news.head + '</head>');
const sw = sub(rd('sw.js')) + news.sw, svg = rd('icon.svg');
for (const t of [html, sw]) if (/__BUILD__|__LABEL__|__CSS__|__JS__/.test(t)) throw new Error('placeholder left in build');
const png = (size, square) => execFileSync('rsvg-convert', ['-w', String(size), '-h', String(size)], { input: square ? svg.replace(' rx="112"', '') : svg }).toString('base64');
const manifest = JSON.stringify({ name: 'Scarce Woodwork', short_name: 'Scarce Woodwork', description: 'Pieces, places and sales for Scarce Woodwork', start_url: '/', scope: '/', display: 'standalone', orientation: 'portrait',
  background_color: '#0E3040', theme_color: '#0E3040',
  icons: [{ src: `/icon-192.png?v=${build}`, sizes: '192x192', type: 'image/png' }, { src: `/icon-512.png?v=${build}`, sizes: '512x512', type: 'image/png', purpose: 'any maskable' }] });
const font = f => ({ type: 'font/woff2', b64: fs.readFileSync(path.join(here, 'vendor', f)).toString('base64') });
const files = {}; for (const f of fs.readdirSync(path.join(here, 'vendor'))) files['/' + f] = font(f);
const app = { app: 'scarce', build, label, html, sw, manifest, icon_svg: svg, i192: png(192), i512: png(512, true), apple: png(180, true), files };
fs.writeFileSync(path.join(out, 'app.json'), JSON.stringify(app));
fs.writeFileSync(path.join(out, 'build.txt'), build + '\n');
fs.writeFileSync(path.join(out, 'index.html'), html);
fs.copyFileSync(path.join(here, 'workers', 'loader.js'), path.join(out, 'worker.js'));
fs.copyFileSync(path.join(here, 'workers', 'updater.js'), path.join(out, 'updater.js'));
console.log('built', build, label, JSON.stringify(app).length, 'bytes');
