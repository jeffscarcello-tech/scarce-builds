// Server tests for the Scarce Woodwork site Worker, in a local Cloudflare runtime (Miniflare).
// node tests/server.test.mjs   (after node build.mjs)
import { Miniflare } from '../../tools/node_modules/miniflare/dist/src/index.js';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), dist = path.join(here, '..', '..', 'dist');
const mf = new Miniflare({ modules: true, scriptPath: path.join(dist, 'worker.js'), modulesRoot: dist, compatibilityDate: '2026-08-01', d1Databases: ['DB'], bindings: { APP_KEY: 'k_main_test_1234567890abcdef', ADMIN_PASSWORD: 'pw-test' } });
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FAIL', m); } else console.log('ok', m); };
const F = (p, o) => mf.dispatchFetch('http://x' + p, o);
const H = (key, ip) => ({ 'X-SW-Key': key, 'Content-Type': 'application/json', 'CF-Connecting-IP': ip || '1.1.1.1' });
const MAIN = H('k_main_test_1234567890abcdef');
const post = (p, b, h) => F(p, { method: 'POST', headers: h || MAIN, body: JSON.stringify(b) });
const now = Date.now();
try {
  let r = await F('/api/health'), j = await r.json();
  ok(j.ok === false && j.loader === 'l3' && j.key === true, 'health before install');
  ok((await (await F('/')).text()).includes('Almost ready'), 'almost-ready page');
  // manual install: wrong password, wrong app, right file
  const form = async (pw, file, ip) => { const fd = new FormData(); fd.append('pw', pw); fd.append('f', new Blob([file]), 'app.json'); const q = new Request('http://x/admin', { method: 'POST', body: fd }); return (await F('/admin', { method: 'POST', headers: { 'Content-Type': q.headers.get('content-type'), 'CF-Connecting-IP': ip || '2.2.2.2' }, body: await q.arrayBuffer() })).text(); };
  const appFile = fs.readFileSync(path.join(dist, 'app.json'));
  ok((await form('nope', appFile)) === 'Wrong password', 'admin: wrong password refused');
  ok((await form('pw-test', JSON.stringify({ app: 'parcelpulse', build: 'x', html: 'x' }))).includes('not a Scarce'), 'admin: another app refused');
  ok((await form('pw-test', appFile)).startsWith('Installed'), 'admin: installs');
  j = await (await F('/api/health')).json(); ok(j.ok && j.app === 'scarce' && /^sw-/.test(j.build), 'health after install: ' + j.build);
  r = await F('/'); ok(r.headers.get('X-Frame-Options') === 'DENY' && r.headers.get('ETag'), 'app page: no framing, ETag');
  r = await F('/', { headers: { 'If-None-Match': r.headers.get('ETag') } }); ok(r.status === 304, '304 when unchanged');
  for (const f of ['/sw.js', '/manifest.webmanifest', '/icon-192.png', '/apple-touch-icon.png', '/quicksand-500.woff2', '/figtree-700.woff2']) ok((await F(f)).status === 200, 'serves ' + f);
  j = await (await F('/manifest.webmanifest?k=abcdefghijklmnop1234')).json(); ok(j.start_url === '/#k=abcdefghijklmnop1234', 'home-screen icon keeps the key');
  // keys
  r = await F('/api/me', { headers: H('') }); ok(r.status === 401, 'no key: refused');
  r = await F('/api/me', { headers: H('wrong-key-xxxxxxxxxxxxxxxx') }); ok(r.status === 401, 'wrong key: refused');
  j = await (await F('/api/me', { headers: MAIN })).json(); ok(j.me.id === 'main' && j.me.admin && j.me.name === 'Jeff', 'main phone');
  // sync: newest wins, bad records ignored
  const item = (id, u, price) => ({ id, k: 'item', d: { name: 'Board', price, qty: 1 }, u });
  j = await (await post('/api/sync', { since: 0, changes: [item('itAAAAAA1', now, 50), { id: 'bad id!', k: 'item', d: {}, u: now }, { id: 'itBBBBBB1', k: 'Evil!', d: {}, u: now }, item('itCCCCCC1', now + 9e9, 1)] })).json();
  ok(j.took === 1 && j.rows.length === 1 && j.rows[0].by === 'main', 'sync keeps good records only, stamps who');
  j = await (await post('/api/sync', { since: 0, changes: [item('itAAAAAA1', now - 1000, 40)] })).json();
  ok(j.rows.find(x => x.id === 'itAAAAAA1').d.price === 50, 'older edit loses');
  j = await (await post('/api/sync', { since: 0, changes: [item('itAAAAAA1', now + 1000, 60)] })).json();
  const top = j.top; ok(j.rows.find(x => x.id === 'itAAAAAA1').d.price === 60, 'newer edit wins');
  j = await (await post('/api/sync', { since: top, changes: [] })).json(); ok(j.rows.length === 0, 'nothing new since last time');
  ok((await post('/api/sync', { since: 0, changes: [{ id: 'itDDDDDD1', k: 'item', d: { x: 'y'.repeat(30000) }, u: now }] }).then(r => r.json())).took === 0, 'oversized record refused');
  // paging
  const many = []; for (let i = 0; i < 300; i++) many.push(item('itP' + String(i).padStart(6, '0'), now, i));
  await post('/api/sync', { since: 0, changes: many }); await post('/api/sync', { since: 0, changes: many.map(x => Object.assign({}, x, { id: x.id.replace('itP', 'itQ') })) });
  j = await (await post('/api/sync', { since: 0, changes: [] })).json(); ok(j.rows.length === 500 && j.more, 'pages of 500');
  // photos
  const jpg = new Uint8Array(2000).fill(7);
  r = await F('/api/photo/pAAAAAAAAAAAAAAAAAAAAAA', { method: 'PUT', headers: { 'X-SW-Key': 'nope', 'Content-Type': 'image/jpeg', 'CF-Connecting-IP': '3.3.3.3' }, body: jpg }); ok(r.status === 401, 'photo upload needs a key');
  r = await F('/api/photo/pAAAAAAAAAAAAAAAAAAAAAA', { method: 'PUT', headers: { 'X-SW-Key': 'k_main_test_1234567890abcdef', 'Content-Type': 'text/html' }, body: jpg }); ok(r.status === 400, 'only images');
  r = await F('/api/photo/pAAAAAAAAAAAAAAAAAAAAAA', { method: 'PUT', headers: { 'X-SW-Key': 'k_main_test_1234567890abcdef', 'Content-Type': 'image/jpeg' }, body: jpg }); ok(r.ok, 'photo upload');
  r = await F('/api/photo/pAAAAAAAAAAAAAAAAAAAAAA'); ok(r.ok && (await r.arrayBuffer()).byteLength === 2000 && /immutable/.test(r.headers.get('Cache-Control')), 'photo download, cached for good');
  ok((await F('/api/photo/short')).status === 404 && (await F('/api/photo/pZZZZZZZZZZZZZZZZZZZZZZ')).status === 404, 'unknown photo: 404');
  // phones
  j = await (await post('/api/invite', {})).json(); ok(/^[A-HJ-NP-Z2-9]{8}$/.test(j.code) && j.link.endsWith('/#j=' + j.code), 'invite code + link');
  r = await post('/api/join', { code: j.code, name: '' }, H('', '4.4.4.4')); ok(r.status === 400, 'join needs a name');
  r = await post('/api/join', { code: 'ZZZZZZZZ', name: 'Sam' }, H('', '4.4.4.4')); ok(r.status === 400, 'wrong code refused');
  const jj = await (await post('/api/join', { code: j.code.toLowerCase().slice(0, 4) + '-' + j.code.slice(4), name: 'Sam <b>' }, H('', '4.4.4.4'))).json();
  ok(jj.ok && jj.key.length === 32 && jj.me.name === 'Sam b', 'join (code typed in lowercase with a dash), name cleaned');
  r = await post('/api/join', { code: j.code, name: 'Eve' }, H('', '5.5.5.5')); ok(r.status === 400 && (await r.json()).message.includes('already used'), 'code works once');
  const SAM = H(jj.key, '4.4.4.4');
  j = await (await F('/api/me', { headers: SAM })).json(); ok(j.me.name === 'Sam b' && !j.me.admin && j.phones.length === 2, 'joined phone, listed');
  j = await (await post('/api/sync', { since: 600, changes: [item('itSAM00001', now, 9)] }, SAM)).json(); ok(j.rows.some(x => x.id === 'itSAM00001' && x.by === jj.me.id), 'joined phone syncs');
  r = await post('/api/remove-phone', { id: 'main' }, SAM); ok(r.status === 403, 'only the main phone removes phones');
  r = await post('/api/rename', { name: 'Sam' }, SAM); ok(r.ok, 'rename');
  // expired invite
  const d1 = await mf.getD1Database('DB'); await d1.prepare("INSERT INTO invite (code, exp, by) VALUES ('EXPRDXXX', 1, 'main')").run();
  r = await post('/api/join', { code: 'EXPRDXXX', name: 'Old' }, H('', '6.6.6.6')); ok((await r.json()).message.includes('expired'), 'expired code refused');
  j = await (await post('/api/remove-phone', { id: jj.me.id })).json(); ok(j.phones.length === 1, 'main phone removes Sam');
  r = await F('/api/me', { headers: SAM }); ok(r.status === 401 && (await r.json()).message.includes('removed'), 'removed phone is locked out');
  // lockout after many wrong keys (that network only)
  for (let i = 0; i < 21; i++) await F('/api/me', { headers: H('wrong-key-xxxxxxxxxxxxxxx' + i, '9.9.9.9') });
  r = await F('/api/me', { headers: H('k_main_test_1234567890abcdef', '9.9.9.9') }); ok(r.status === 429, 'too many wrong keys: that network waits an hour');
  r = await F('/api/me', { headers: H('k_main_test_1234567890abcdef', '8.8.8.8') }); ok(r.ok, 'other networks unaffected');
  for (let i = 0; i < 16; i++) await post('/api/join', { code: 'QQQQQQQQ', name: 'x' }, H('', '7.7.7.7'));
  r = await post('/api/join', { code: 'QQQQQQQQ', name: 'x' }, H('', '7.7.7.7')); ok(r.status === 429, 'code guessing is limited');
} catch (e) { fails++; console.log('FAIL crashed', e); }
await mf.dispose();
console.log(`${n - fails}/${n} server checks passed`); process.exit(fails ? 1 : 0);
