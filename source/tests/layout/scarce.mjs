// Layout check of every Scarce Woodwork screen and pop-up.
// Start the site first (node tests/browser/serve.mjs 8787), then:
//   NODE_PATH=$(npm root -g) node tests/layout/scarce.mjs http://127.0.0.1:8787 <normal|hard|empty|toasts> <out folder> [part/of] [only this name]
import { tour } from './layout-check.mjs';
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const [BASE = 'http://127.0.0.1:8787', SET = 'normal', out = '/tmp/lay', part = '1/1', only = ''] = process.argv.slice(2);
const img = f => 'data:image/jpeg;base64,' + fs.readFileSync(path.join(here, '..', 'browser', 'img', f)).toString('base64');
const PICS = ['board.jpg', 'bowl.jpg', 'box.jpg', 'coaster.jpg', 'sign.jpg'].map(img);
const HARD = SET === 'hard', EMPTY = SET === 'empty';

/* runs in the page: fills the phone with records (no server key, so nothing syncs) */
async function seed({ hard, pics }) {
  const ph = []; for (const p of pics) { const b = await (await fetch(p)).blob(); const id = await makePhoto(new File([b], 'a.jpg', { type: 'image/jpeg' })); ph.push(id); }
  PQ = []; const d = n => { const x = new Date(); x.setDate(x.getDate() - n); return ymd(x); };
  const X = 'Wolfeschlegelsteinhausenberger', M = 'christopher.alexander.wolfeschlegel@longcompanyname.example.com';
  const T = (a, b) => hard ? b : a;
  put('set', 'settings', { goal: T(1500, 1234567.5), time: { on: true, rate: 25 } });
  [['l1', T('Reddens', 'Selkirk and District Christmas ' + X), '#7A4E2D', T(0, 33.5)], ['l2', 'Social Media', '#2F6E9A', 0], ['l3', T('Home', X), '#3E7A4E', 12]].forEach(([id, name, color, fee], k) => put('loc', id, { name, color, fee, order: k, note: T('', M) }));
  if (hard) for (let k = 0; k < 6; k++) put('loc', 'lx' + k, { name: 'Craft sale number ' + k, color: '#5A6870', fee: 0, order: 5 + k });
  const lzr = (n, ops, extra) => put('laser', n, Object.assign({ name: T('Slate coaster test', X + ' coasters'), mat: T('Slate', '3 mm ' + X), notes: T('Mask first', M), photo: ph[3], item: '', made: d(3), by: 'Jeff', ops }, extra));
  const op = (type, src) => ({ type, src, power: T(80, 100), speed: T(1000, 12345), passes: T(1, 12), lpc: 120, mode: type === 'engrave' ? T('Grayscale', X) : '' });
  lzr('z1', [op('engrave', 'blue'), op('cut', 'ir')]); lzr('z2', [op('score', 'blue')], { item: 'i1', name: T('Walnut board', X) });
  const N = hard ? 14 : 6, names = ['Walnut cutting board', 'Maple bowl', 'Keepsake box', 'Slate coasters', 'Family name sign', 'Pine shelf'];
  for (let k = 0; k < N; k++) put('item', 'i' + k, { name: hard ? (k % 2 ? X : names[k % 6] + ' with a very long name that keeps on going ' + k) : names[k], price: hard ? 1234.5 * (k + 1) : 45 + k * 20, cost: hard ? 987.65 : 18, qty: k === 5 ? 0 : hard ? 128 : 1 + k % 3, sm: 1, loc: ['l1', 'l2', 'l3', ''][k % 4], cat: T('Board', X), hours: T(2, 112.5), photo: ph[k % 5], photos: k === 0 ? [ph[0], ph[1], ph[2]] : [ph[k % 5]], since: d(k * 25), made: d(k * 25 + 1), addedBy: T('Jeff', X), oneOff: k === 1 || hard, notes: T('', M + ' ' + X), uses: k === 0 ? [{ sup: 's1', n: 2 }] : [], laser: k === 0 ? 'z1' : k === 1 ? 'z2' : '' });
  for (let k = 0; k < (hard ? 12 : 4); k++) { const id = 's' + k; put('sup', id, { name: hard ? (k % 2 ? X : '3 inch round basswood blanks with a pre drilled hole ' + k) : ['Slate blanks', 'Basswood rounds', 'Magnets', 'Felt feet'][k], unit: T('blanks', 'rectangular blanks'), low: T(5, 12345), cost: T(1.25, 1234.56), from: T('Amazon', X), link: k % 2 ? '' : 'https://example.com/a', notes: T('', M), photo: k === 1 ? '' : ph[k % 5], lastOrder: d(4) }); adjust(id, k === 0 ? 2 : T(24, 12345), 'Starting count'); adjust(id, -1, T('Used', X + ' ornaments')); }
  for (let k = 0; k < (hard ? 9 : 4); k++) put('ord', 'o' + k, { what: hard ? (k % 2 ? X + ' sign' : 'Family name sign, walnut, 24 inch, with the dog') : ['Family sign', 'Cutting board', 'Ornaments', 'Clock'][k], who: T('Karen M', X), contact: k % 2 ? M : '204-555-0199', price: T(180, 12345.67), deposit: T(50, 1234.5), cost: T(40, 987.65), due: d([-2, 1, -20, 30][k % 4]), status: ['todo', 'todo', 'ready', 'done'][k % 4], picked: k % 4 === 3 ? d(2) : '', created: d(9), by: T('Jeff', X), notes: T('Oak', M), photo: k === 1 ? '' : ph[4], laser: k === 0 ? 'z1' : '' });
  for (let k = 0; k < (hard ? 46 : 9); k++) put('sale', 'v' + k, { item: 'i' + (k % 5), name: hard ? (k % 2 ? X : 'Walnut cutting board with a very long name') : names[k % 5], photo: ph[k % 5], loc: 'l' + (1 + k % 3), locName: T(['Reddens', 'Social Media', 'Home'][k % 3], X), fee: 0, qty: T(1, 12), price: T(65, 1234.5), cost: T(20, 456.78), hours: 1, rate: 25, date: d(hard ? k % 9 : k), by: T('Jeff', X) });
  ME = { id: 'p1', name: T('Jeff', X), main: true, admin: true }; PHONES = [ME, { id: 'p2', name: T('Mel', X + ' phone'), seen: Date.now() - 7e6 }, { id: 'p3', name: 'iPad', seen: 0 }]; ls.set('me', ME); ls.set('phones', PHONES);
}

const browser = await chromium.launch();
const open = async () => {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.addInitScript(() => { localStorage.setItem('sw.welcome', '"done"'); if (!sessionStorage.k) localStorage.setItem('sw.solo', 'true'); });
  const p = await ctx.newPage(); await p.route('**/api/invite', r => r.fulfill({ json: { code: 'WXMW8W2Q', link: 'https://scarce.shotpulse.app/#j=WXMW8W2Q' } })); await p.route('**/api/me', r => r.abort()); await p.route('**/api/sync', r => r.abort()); await p.route('**/api/health*', r => r.abort());
  await p.goto(BASE); await p.waitForSelector('.top'); if (!EMPTY) { await p.evaluate(seed, { hard: HARD, pics: PICS }); }
  return p;
};
/* every screen can be opened from any other: close everything first */
const S = (name, js, wait = 350) => ({ name, go: async p => {
  await p.evaluate(() => { closeSheet(true); closeMarket(); document.querySelector('.photo-full')?.remove(); const w = document.querySelector('#wl'); if (w) closeWl(); $('#toast').classList.remove('on'); $('#upd').classList.remove('on'); clearTimeout(toastT); if (document.activeElement) document.activeElement.blur(); scrollTo(0, 0); if (!$('#main')) { ls.set('solo', true); KEY = ''; render(); } });
  await p.evaluate(js); await p.waitForTimeout(wait); await p.evaluate(() => { if (document.activeElement) document.activeElement.blur(); }); } });
const tab = (t, extra = '') => `TAB='${t}'; ${extra}; render();`;
const main = [
  S('Pieces', tab('stock', "PV='pieces';FILTER='all'")), S('Pieces sold out', tab('stock', "PV='pieces';FILTER='out'")), S('Orders', tab('stock', "PV='orders';ORDSHOWDONE=true")),
  S('Supplies', tab('sup', "SV='sup'")), S('Laser list', tab('sup', "SV='laser'")),
  S('Sales month', tab('sales', "PER.mode='month'")), S('Sales year', tab('sales', "PER.mode='year'")), S('Sales all', tab('sales', "PER.mode='all'")),
  S('Add menu', tab('stock', "PV='pieces';FILTER='all'") + 'addSheet()'), S('Settings', 'settingsSheet()'), S('New place', 'placeSheet()'), S('Report', 'reportSheet()'),
  S('New piece', "formSheet('new')"), S('New supply', 'supForm()'), S('New order', 'ordForm()'), S('New laser', 'laserEdit()'), S('Record sale', 'saleSheet(null)'),
  S('Welcome card', 'showWl()'), S('Join', "ls.set('solo',null);KEY='';render();document.querySelector('.keybox').open=true;$('#wErr').textContent='That code has expired. Ask for a new one in Settings, Add a phone.'")
];
const full = [
  S('Piece', "itemSheet('i0')"), S('Piece one photo', "itemSheet('i1')"), S('Piece sold out', "itemSheet('i5')"),
  S('Edit piece', "formSheet('edit','i0');document.querySelectorAll('.sheet details').forEach(d=>d.open=true)"), S('Make again', "againSheet()"), S('Sold', "soldSheet('i0')"), S('Move', "moveSheet('i0')"), S('Share', "shareSheet('i0')", 1500),
  S('Edit sale', "saleSheet('v0')"), S('Place', "placeSheet('l1')"), S('Order', "ordSheet('o0')"), S('Order ready', "ordSheet('o2')"), S('Order email', "ordSheet('o1')"), S('Edit order', "ordForm('o0')"),
  S('Supply', "supSheet('s0')"), S('Used some', "supCountSheet('s1',false)"), S('Got more', "supCountSheet('s1',true)"), S('Edit supply', "supForm('s0')"), S('Order list', 'orderSheet()'),
  S('Laser', "laserSheet('z1')"), S('Edit laser', "laserEdit('z1')"), S('Edit laser linked', "laserEdit('z2')"), S('Rename', 'renameSheet()'),
  S('Invite', 'inviteSheet()', 700), S('Settings joined', "KEY='k_x';settingsSheet(true);KEY=''"), S('Market', "render();openMarket()"), S('Market ask', "openMarket();MKT.ask=true;drawMarket()"), S('Photo', "render();ACT.full({dataset:{ph:get('i0').photo}})", 500)
];
/* every short message, over the screen it appears on */
const msg = (n, t, u, scr = '') => S('Message ' + n, tab('stock', "PV='pieces';FILTER='all'") + scr + `;toast(${JSON.stringify(t)}${u ? ',()=>{}' : ''});clearTimeout(toastT)`);
const toasts = [msg('undo', 'Laser settings deleted', 1), msg('low', '12345 left — time to order more', 1), msg('picked', 'Picked up · $12,345.67 added to sales', 1), msg('signal', "No signal — changes will sync when you're back online"), msg('backup', "That isn't a Scarce Woodwork backup file"), msg('restore', 'Nothing to restore — everything matches'), msg('email', 'If no email opened, write to jeffscarcello@gmail.com', 0, "reportSheet()"), msg('name', 'Give the place a name', 0, 'placeSheet()'), msg('link', 'https://scarce.shotpulse.app/#j=WXMW8W2Q', 0, 'inviteSheet()'),
  S('Update banner', "render();$('#updTxt').textContent='Version 2.3 is ready';$('#upd').classList.add('on')")];
let screens = SET === 'toasts' ? toasts : EMPTY ? main : main.concat(full);
if (!(await (await fetch(BASE)).text()).includes('function showWl')) screens = screens.filter(s => s.name !== 'Welcome card');   // the live line has no welcome card yet
const [a, b] = part.split('/').map(Number); if (only) screens = screens.filter(s => only.split(',').includes(s.name)); screens = screens.filter((_, i) => i % b === a - 1);
/* right on purpose */
const allow = JSON.parse(fs.readFileSync(path.join(here, 'allow.json'), 'utf8')).map(x => new RegExp(x.find));
if (SET === 'toasts') allow.push(/^small to tap: "This phone only"/);   // partly under the message for a few seconds, same reason as in allow.json
const r = await tour({ browser, open, screens, dialog: '.sheet.on,.market,.wl,.photo-full', allow, out: out + '/' + SET + '-' + a });
fs.writeFileSync(out + `/${SET}-${a}.json`, JSON.stringify(r.list, null, 1));
await browser.close(); process.exit(r.list.length || r.errors.length ? 1 : 0);
