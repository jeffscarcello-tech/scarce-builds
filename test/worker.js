// Scarce Woodwork site Worker (loader) — serves the app installed in D1 by scarce-updater,
// keeps the shop's pieces, places, sales and photos, and keeps every phone in step.
// Settings you might change are right here:
const LOADER = 'l3';
const APP_KIND = 'scarce';
const MAIN_NAME_DEFAULT = 'Jeff';      // the name shown for the main phone (or set MAIN_NAME in Cloudflare)
const MAX_PHONES = 10;                 // phones that can join the shop
const INVITE_HOURS = 48;               // "Add a phone" codes work this long, once
const PHOTO_MAX = 2500000;             // biggest photo accepted (bytes); the app shrinks photos to ~250 KB first
// Set in Cloudflare, never here: APP_KEY (the main phone's key, in Jeff's link), ADMIN_PASSWORD (manual install page), MAIN_NAME (optional)

/* ---------- small helpers ---------- */
const json = (o, status) => new Response(JSON.stringify(o), { status: status || 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const res = (body, type, extra) => new Response(body, { headers: Object.assign({ 'Content-Type': type, 'Cache-Control': 'no-cache', 'X-Frame-Options': 'DENY', 'Content-Security-Policy': "frame-ancestors 'none'" }, extra || {}) });
const b64bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const sha = async t => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
function same(a, b) { a = String(a || ''); b = String(b || ''); let ok = a.length === b.length && a.length > 0; for (let i = 0; i < Math.max(a.length, b.length); i++) ok = ok && a.charCodeAt(i) === b.charCodeAt(i); return ok; }
const rand = (n, abc) => { abc = abc || 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'; const a = crypto.getRandomValues(new Uint8Array(n)); let s = ''; for (const x of a) s += abc[x % abc.length]; return s; };
const CODE_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   // no look-alikes (0/O, 1/I/L)
const ID_RE = /^[A-Za-z0-9_-]{6,40}$/;
const PHOTO_RE = /^p[A-Za-z0-9]{19,39}(_t)?$/;
const KIND_RE = /^[a-z]{2,8}$/;   // record kinds: item, sale, loc, set, sup, adj, ord (new kinds need no Worker change)
const cleanName = s => String(s || '').replace(/[<>]/g, '').trim().slice(0, 30);

let ready = false;
async function ensure(db) {
  if (ready) return;
  await db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS appmeta (k TEXT PRIMARY KEY, v TEXT NOT NULL)'),
    db.prepare('CREATE TABLE IF NOT EXISTS apppart (ver TEXT NOT NULL, i INTEGER NOT NULL, d TEXT NOT NULL, PRIMARY KEY (ver, i))'),
    db.prepare('CREATE TABLE IF NOT EXISTS obj (id TEXT PRIMARY KEY, k TEXT NOT NULL, d TEXT NOT NULL, u INTEGER NOT NULL, by TEXT NOT NULL, del INTEGER NOT NULL DEFAULT 0, s INTEGER NOT NULL)'),
    db.prepare('CREATE INDEX IF NOT EXISTS obj_s ON obj (s)'),
    db.prepare('CREATE TABLE IF NOT EXISTS photo (id TEXT PRIMARY KEY, type TEXT NOT NULL, data BLOB NOT NULL, size INTEGER NOT NULL, at INTEGER NOT NULL)'),
    db.prepare('CREATE TABLE IF NOT EXISTS phone (id TEXT PRIMARY KEY, name TEXT NOT NULL, keyhash TEXT NOT NULL UNIQUE, created INTEGER NOT NULL, seen INTEGER NOT NULL)'),
    db.prepare('CREATE TABLE IF NOT EXISTS invite (code TEXT PRIMARY KEY, exp INTEGER NOT NULL, by TEXT NOT NULL, used INTEGER NOT NULL DEFAULT 0)'),
  ]);
  ready = true;
}
const getMeta = async (db, k) => { const r = await db.prepare('SELECT v FROM appmeta WHERE k = ?1').bind(k).first(); if (!r) return null; try { return JSON.parse(r.v); } catch (e) { return r.v; } };
const setMeta = (db, k, v) => db.prepare('INSERT OR REPLACE INTO appmeta (k, v) VALUES (?1, ?2)').bind(k, JSON.stringify(v)).run();

/* wrong keys / codes lock out only that network address, for an hour */
async function strike(db, request, kind, limit) {
  const ip = request.headers.get('CF-Connecting-IP') || 'x', k = kind + ':' + ip + ':' + Math.floor(Date.now() / 3600000);
  const n = (await getMeta(db, k)) || 0;
  return { locked: n >= limit, add: () => setMeta(db, k, n + 1) };
}

/* ---------- who is asking: each phone sends its own key ---------- */
async function whoIs(request, env) {
  const s = await strike(env.DB, request, 'bad', 20);
  if (s.locked) return { err: json({ error: 'locked', message: 'Too many wrong keys from this network. Try again in an hour.' }, 429) };
  const key = request.headers.get('X-SW-Key') || '';
  if (env.APP_KEY && same(key, env.APP_KEY)) return { id: 'main', name: env.MAIN_NAME || MAIN_NAME_DEFAULT, admin: true };
  if (key.length >= 20) {
    const r = await env.DB.prepare('SELECT id, name, seen FROM phone WHERE keyhash = ?1').bind(await sha('swkey:' + key)).first();
    if (r) { if (Date.now() - r.seen > 3600000) await env.DB.prepare('UPDATE phone SET seen = ?1 WHERE id = ?2').bind(Date.now(), r.id).run(); return { id: r.id, name: r.name, admin: false }; }
  }
  if (key) await s.add();
  return { err: json({ error: 'key', message: key ? 'This phone was removed from the shop.' : 'This phone needs a Scarce Woodwork invite.' }, 401) };
}
async function body(request, max) {
  const t = await request.text(); if (t.length > (max || 3000000)) throw new Error('too_big');
  return JSON.parse(t || '{}');
}
async function phones(env) {
  const rows = (await env.DB.prepare('SELECT id, name, created, seen FROM phone ORDER BY created').all()).results || [];
  return [{ id: 'main', name: env.MAIN_NAME || MAIN_NAME_DEFAULT, main: true }].concat(rows);
}

/* ---------- sync: every piece, place, sale and setting is one record; the newest edit of each wins ---------- */
function cleanChange(c, by) {
  if (!c || !ID_RE.test(c.id || '') || !KIND_RE.test(c.k)) return null;
  const u = Math.floor(+c.u); if (!(u > 1.6e12 && u < Date.now() + 864e5)) return null;
  const d = JSON.stringify(c.d && typeof c.d === 'object' ? c.d : {}); if (d.length > 20000) return null;
  return { id: c.id, k: c.k, d, u, by, del: c.del ? 1 : 0 };
}
async function sync(env, me, b) {
  const db = env.DB, list = Array.isArray(b.changes) ? b.changes.slice(0, 300) : [];
  const st = [];
  for (const raw of list) {
    const c = cleanChange(raw, me.id); if (!c) continue;
    st.push(db.prepare(`INSERT INTO obj (id, k, d, u, by, del, s) VALUES (?1, ?2, ?3, ?4, ?5, ?6, (SELECT COALESCE(MAX(s), 0) + 1 FROM obj))
      ON CONFLICT(id) DO UPDATE SET k = excluded.k, d = excluded.d, u = excluded.u, by = excluded.by, del = excluded.del, s = excluded.s
      WHERE excluded.u > obj.u OR (excluded.u = obj.u AND excluded.by > obj.by)`).bind(c.id, c.k, c.d, c.u, c.by, c.del));
  }
  for (let i = 0; i < st.length; i += 50) await db.batch(st.slice(i, i + 50));
  const since = Math.max(0, Math.floor(+b.since || 0));
  const rows = (await db.prepare('SELECT id, k, d, u, by, del, s FROM obj WHERE s > ?1 ORDER BY s LIMIT 500').bind(since).all()).results || [];
  const top = await db.prepare('SELECT COALESCE(MAX(s), 0) AS m FROM obj').first();
  return { ok: true, took: st.length, rows: rows.map(r => ({ id: r.id, k: r.k, d: JSON.parse(r.d), u: r.u, by: r.by, del: !!r.del, s: r.s })), more: rows.length === 500, top: top.m };
}

/* ---------- API ---------- */
async function api(request, env, op) {
  const db = env.DB; await ensure(db);
  /* photos: the address itself is the secret (20+ random letters), so <img> tags work and phones can cache them for good */
  if (op.startsWith('photo/') && request.method === 'GET') {
    const id = op.slice(6); if (!PHOTO_RE.test(id)) return new Response('Not found', { status: 404 });
    const r = await db.prepare('SELECT type, data FROM photo WHERE id = ?1').bind(id).first();
    if (!r) return new Response('Not found', { status: 404 });
    return new Response(new Uint8Array(r.data), { headers: { 'Content-Type': r.type, 'Cache-Control': 'public, max-age=31536000, immutable' } });
  }
  if (op === 'join' && request.method === 'POST') {          // a new phone, with a code from "Add a phone"
    const s = await strike(db, request, 'join', 15); if (s.locked) return json({ error: 'locked', message: 'Too many tries from this network. Try again in an hour.' }, 429);
    let b; try { b = await body(request, 2000); } catch (e) { return json({ error: 'bad' }, 400); }
    const code = String(b.code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), name = cleanName(b.name);
    if (!name) return json({ error: 'name', message: 'Add your name.' }, 400);
    const inv = code.length === 8 ? await db.prepare('SELECT code, exp, used FROM invite WHERE code = ?1').bind(code).first() : null;
    if (!inv || inv.used || inv.exp < Date.now()) { await s.add(); return json({ error: 'code', message: inv && inv.used ? 'That code was already used. Ask for a new one.' : inv ? 'That code has expired. Ask for a new one.' : 'That code is not right. Check it and try again.' }, 400); }
    const n = await db.prepare('SELECT COUNT(*) AS n FROM phone').first(); if (n.n >= MAX_PHONES) return json({ error: 'full', message: 'This shop already has ' + MAX_PHONES + ' phones. Remove one in Settings first.' }, 400);
    const used = await db.prepare('UPDATE invite SET used = 1 WHERE code = ?1 AND used = 0 RETURNING code').bind(code).first();
    if (!used) return json({ error: 'code', message: 'That code was already used. Ask for a new one.' }, 400);
    const key = rand(32), id = 'ph' + rand(10);
    await db.prepare('INSERT INTO phone (id, name, keyhash, created, seen) VALUES (?1, ?2, ?3, ?4, ?4)').bind(id, name, await sha('swkey:' + key), Date.now()).run();
    return json({ ok: true, key, me: { id, name, admin: false } });
  }
  const me = await whoIs(request, env); if (me.err) return me.err;
  try {
    if (op === 'me' && request.method === 'GET') return json({ me, phones: await phones(env), top: (await db.prepare('SELECT COALESCE(MAX(s), 0) AS m FROM obj').first()).m });
    if (op.startsWith('photo/') && request.method === 'PUT') {
      const id = op.slice(6); if (!PHOTO_RE.test(id)) return json({ error: 'bad_id' }, 400);
      const type = request.headers.get('Content-Type') || ''; if (!/^image\/(jpeg|png|webp)$/.test(type)) return json({ error: 'type' }, 400);
      const buf = await request.arrayBuffer(); if (buf.byteLength < 100 || buf.byteLength > PHOTO_MAX) return json({ error: 'size', message: 'That photo is too big.' }, 400);
      await db.prepare('INSERT OR IGNORE INTO photo (id, type, data, size, at) VALUES (?1, ?2, ?3, ?4, ?5)').bind(id, type, new Uint8Array(buf), buf.byteLength, Date.now()).run();
      return json({ ok: true });
    }
    if (request.method !== 'POST') return json({ error: 'method' }, 405);
    const b = await body(request);
    if (op === 'sync') return json(await sync(env, me, b));
    if (op === 'invite') {
      await db.prepare('DELETE FROM invite WHERE exp < ?1').bind(Date.now() - 864e5).run();
      const code = rand(8, CODE_ABC), exp = Date.now() + INVITE_HOURS * 3600000;
      await db.prepare('INSERT INTO invite (code, exp, by) VALUES (?1, ?2, ?3)').bind(code, exp, me.id).run();
      return json({ ok: true, code, exp, link: new URL(request.url).origin + '/#j=' + code });
    }
    if (op === 'rename') {
      const name = cleanName(b.name); if (!name) return json({ error: 'name' }, 400);
      if (me.id === 'main') await setMeta(db, 'mainname', name); else await db.prepare('UPDATE phone SET name = ?1 WHERE id = ?2').bind(name, me.id).run();
      return json({ ok: true });
    }
    if (op === 'remove-phone') {
      if (!me.admin) return json({ error: 'not_allowed', message: 'Only the main phone can remove phones.' }, 403);
      await db.prepare('DELETE FROM phone WHERE id = ?1').bind(String(b.id || '')).run();
      return json({ ok: true, phones: await phones(env) });
    }
    return json({ error: 'unknown' }, 404);
  } catch (e) {
    return json({ error: 'server', message: String(e && e.message || e).slice(0, 200) }, e && e.message === 'too_big' ? 413 : 500);
  }
}

/* ---------- the app, installed in D1 by the updater (or the /admin page) ---------- */
let appCache = null, appChecked = 0;
async function loadApp(db) {
  if (appCache && Date.now() - appChecked < 15000) return appCache;
  await ensure(db);
  const m = await db.prepare("SELECT v FROM appmeta WHERE k = 'cur'").first();
  appChecked = Date.now();
  if (!m) return (appCache = null);
  const cur = JSON.parse(m.v);
  if (appCache && appCache.ver === cur.ver) return appCache;
  const rows = (await db.prepare('SELECT d FROM apppart WHERE ver = ?1 ORDER BY i').bind(cur.ver).all()).results || [];
  if (rows.length !== cur.n) return appCache;
  try { const b = JSON.parse(rows.map(r => r.d).join('')); b.ver = cur.ver; appCache = b; } catch (e) {}
  return appCache;
}
const ADMIN_PAGE = `<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><title>Scarce Woodwork admin</title>
<body style="font-family:-apple-system,sans-serif;max-width:480px;margin:30px auto;padding:0 16px;background:#f6efe4;color:#17303e">
<h2>Scarce Woodwork — manual install</h2><p>Backup only. Updates normally install by themselves from GitHub.</p>
<form method=post enctype=multipart/form-data><p>Password<br><input name=pw type=password style="width:100%;padding:10px"></p>
<p>app.json file<br><input name=f type=file accept=".json,application/json"></p><p><button style="padding:12px 20px">Install</button></p></form>`;
async function adminInstall(request, env) {
  const db = env.DB; await ensure(db);
  const s = await strike(db, request, 'adminbad', 10); if (s.locked) return res('Locked for an hour after too many wrong passwords', 'text/plain');
  const fd = await request.formData();
  if (!env.ADMIN_PASSWORD || !same(fd.get('pw'), env.ADMIN_PASSWORD)) { await s.add(); return res('Wrong password', 'text/plain'); }
  const f = fd.get('f'); if (!f || typeof f === 'string') return res('No file', 'text/plain');
  const text = await f.text(); let b;
  try { b = JSON.parse(text); } catch (e) { return res('Not a valid app file', 'text/plain'); }
  if (b.app !== APP_KIND || typeof b.html !== 'string' || !b.build) return res('That is not a Scarce Woodwork app file', 'text/plain');
  const PART = 50000, ver = String(b.build).replace(/[^A-Za-z0-9]/g, '').slice(0, 14) + Date.now().toString(36), n = Math.ceil(text.length / PART);
  for (let i = 0; i < n; i += 8) { const st = []; for (let j = i; j < Math.min(n, i + 8); j++) st.push(db.prepare('INSERT OR REPLACE INTO apppart (ver, i, d) VALUES (?1, ?2, ?3)').bind(ver, j, text.slice(j * PART, (j + 1) * PART))); await db.batch(st); }
  await db.prepare("INSERT OR REPLACE INTO appmeta (k, v) VALUES ('cur', ?1)").bind(JSON.stringify({ ver, n })).run();
  await db.prepare('DELETE FROM apppart WHERE ver != ?1').bind(ver).run();
  appCache = null;
  return res('Installed ' + b.build + ' (GitHub updates continue to install newer builds)', 'text/plain');
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url), p = url.pathname;
    if (p.startsWith('/api/') && p !== '/api/health') {
      const mm = await getMeta(env.DB, 'mainname').catch(() => null); if (mm) env = Object.assign({}, env, { MAIN_NAME: mm });
      return api(request, env, p.slice(5));
    }
    if (p === '/admin') return request.method === 'POST' ? adminInstall(request, env) : res(ADMIN_PAGE, 'text/html; charset=utf-8');
    const app = await loadApp(env.DB);
    if (p === '/api/health') {
      const g = await getMeta(env.DB, 'ghlast').catch(() => null);
      return res(JSON.stringify({ ok: !!app, app: APP_KIND, build: app ? app.build : null, label: app ? app.label : null, loader: LOADER, key: !!env.APP_KEY, updater: g }, null, 2), 'application/json', { 'Cache-Control': 'no-store' });
    }
    if (!app) return res('<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><body style="font-family:Georgia,serif;text-align:center;padding:60px 20px;background:#17303e;color:#fae056"><h2>Scarce Woodwork</h2><p style="color:#f6efe4">Almost ready — the first version is being installed. Try again in a minute.</p>', 'text/html; charset=utf-8');
    if (p === '/' || p === '/index.html') {
      const tag = '"' + app.ver + '"';
      if (request.headers.get('If-None-Match') === tag) return new Response(null, { status: 304, headers: { ETag: tag } });
      return res(app.html, 'text/html; charset=utf-8', { ETag: tag });
    }
    if (p === '/sw.js') return res(app.sw, 'application/javascript; charset=utf-8');
    if (p === '/manifest.webmanifest') {   // a home-screen icon keeps the phone's key, so it opens signed in (iPhone home-screen apps don't share Safari's storage)
      const k = url.searchParams.get('k') || '';
      if (/^[A-Za-z0-9_-]{16,128}$/.test(k)) { try { const m = JSON.parse(app.manifest); m.start_url = '/#k=' + k; m.id = '/'; return res(JSON.stringify(m), 'application/manifest+json', { 'Cache-Control': 'no-store' }); } catch (e) {} }
      return res(app.manifest, 'application/manifest+json');
    }
    if (p === '/icon.svg') return res(app.icon_svg, 'image/svg+xml');
    if (p === '/icon-192.png') return res(b64bytes(app.i192), 'image/png');
    if (p === '/icon-512.png') return res(b64bytes(app.i512), 'image/png');
    if (p === '/apple-touch-icon.png' || p === '/apple-touch-icon-precomposed.png') return res(b64bytes(app.apple), 'image/png');
    const f = app.files && app.files[p];
    if (f) return res(b64bytes(f.b64), f.type, { 'Cache-Control': 'public, max-age=31536000, immutable' });
    return new Response('Not found', { status: 404 });
  }
};
