// Starts the real site Worker locally (Miniflare) with the built app installed, for browser tests.
// node tests/browser/serve.mjs [port]
import { Miniflare } from '../../../tools/node_modules/miniflare/dist/src/index.js';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), dist = path.resolve(here, '..', '..', '..', 'dist');
const port = +(process.argv[2] || 8787);
const mf = new Miniflare({ modules: true, scriptPath: path.join(dist, 'worker.js'), modulesRoot: dist, compatibilityDate: '2026-08-01', d1Databases: ['DB'], bindings: { APP_KEY: 'k_main_test_1234567890abcdef', ADMIN_PASSWORD: 'pw-test', MAIN_NAME: 'Jeff' }, port, host: '127.0.0.1' });
const url = await mf.ready;
const install = async file => { const fd = new FormData(); fd.append('pw', 'pw-test'); fd.append('f', new Blob([fs.readFileSync(file)]), 'app.json'); return (await fetch(url + 'admin', { method: 'POST', body: fd })).text(); };
console.log('install', await install(process.env.APPFILE || path.join(dist, 'app.json')));
process.stdin.on('data', async d => { const f = String(d).trim(); if (f) console.log('install', await install(f)); });   // write a file path to stdin to switch builds
console.log('READY', url.href);
process.on('SIGTERM', async () => { await mf.dispose(); process.exit(0); });
