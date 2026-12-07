"use strict";
/* Scarce Woodwork — pieces, places and sales for a two-person shop.
   Every piece, place, sale and setting is one record ({id,k,d,u,by,del}); edits wait on the phone and sync,
   and on every phone the newest edit of each record wins. */
const APP_BUILD = "__BUILD__", APP_LABEL = "__LABEL__";
const REPORT_TO = "jeffscarcello@gmail.com";
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const ls = {
  get(k, d) { try { const v = localStorage.getItem("sw." + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { if (v == null) localStorage.removeItem("sw." + k); else localStorage.setItem("sw." + k, JSON.stringify(v)); } catch (e) { toast("This phone is out of storage space"); } }
};
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const rid = (n = 12) => { const a = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789", r = crypto.getRandomValues(new Uint8Array(n)); let s = ""; for (const x of r) s += a[x % a.length]; return s; };

/* ---------- icons ---------- */
const TREE = '<svg viewBox="150 70 766 920" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round"><circle cx="533" cy="438" r="319.5" stroke-width="61"/><path d="M533 313V947" stroke-width="61"/><path d="M416 451L533 568M627 384L533 478M677 520L533 664" stroke-width="47"/></g></svg>';
const I = (p, w) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w || 2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const IC = {
  plus: I('<path d="M12 5v14M5 12h14"/>', 2.6),
  cam: I('<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.6"/>'),
  img: I('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>'),
  pieces: I('<rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/>'),
  sales: I('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
  gear: I('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>', 1.8),
  search: I('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>'),
  check: I('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 2.8),
  move: I('<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'),
  edit: I('<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>'),
  again: I('<path d="M4 12a8 8 0 0 1 13.7-5.7L20 8.5"/><path d="M20 3.5v5h-5"/><path d="M20 12a8 8 0 0 1-13.7 5.7L4 15.5"/><path d="M4 20.5v-5h5"/>'),
  coin: I('<circle cx="12" cy="12" r="8.5"/><path d="M14.8 9.2c-.5-.8-1.5-1.3-2.8-1.3-1.6 0-2.8.8-2.8 2s1 1.7 2.8 2.1 2.8 1 2.8 2.2-1.2 2-2.8 2c-1.3 0-2.4-.5-2.9-1.4M12 6.3v1.6M12 16.2v1.5"/>'),
  box: I('<path d="M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5L12 12l8.5-4.5M12 12v9"/>'),
  minus: I('<path d="M5 12h14"/>', 2.6),
  link: I('<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
  list: I('<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.2"/><circle cx="4.5" cy="12" r="1.2"/><circle cx="4.5" cy="18" r="1.2"/>'),
  share: I('<path d="M12 3v12M7.5 7.5L12 3l4.5 4.5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>')
};
const PALETTE = [["Walnut", "#7A4E2D"], ["Maple", "#D2901C"], ["Pine", "#3E7A4E"], ["Lake", "#2F6E9A"], ["Cranberry", "#A8424A"], ["Plum", "#6B4C8A"], ["Teal", "#2A8580"], ["Slate", "#5A6870"]];

/* ---------- the shop's records ---------- */
let OBJ = ls.get("obj", {});           // id → { id, k, d, u, by, del }
let Q = new Set(ls.get("q", []));      // records waiting to send
let PQ = ls.get("pq", []);             // photos waiting to send
let SINCE = ls.get("since", 0);        // last server record number seen
let KEY = ls.get("key", ""), ME = ls.get("me", null), PHONES = ls.get("phones", []);
const saveAll = () => { ls.set("obj", OBJ); ls.set("q", [...Q]); ls.set("pq", PQ); ls.set("since", SINCE); };
function put(k, id, d, del) {
  const prev = OBJ[id], u = Math.max(Date.now(), prev ? prev.u + 1 : 0);
  OBJ[id] = { id, k, d, u, by: ME ? ME.id : "local", del: !!del };
  Q.add(id); saveAll(); soon();
}
/* How many of a piece are left = how many were made (d.qty) minus every sale of it. Each sale is its own record,
   so two phones selling at the same time both count. Pieces saved before this (no d.sm) kept the count left in d.qty. */
function soldMap() { const m = {}; for (const o of Object.values(OBJ)) if (o.k === "sale" && !o.del && o.d.item) m[o.d.item] = (m[o.d.item] || 0) + (num(o.d.qty) || 1); return m; }
const leftOf = (d, id, m) => Math.max(0, d.sm ? num(d.qty) - ((m || soldMap())[id] || 0) : num(d.qty));
const view = (o, m) => { const x = Object.assign({}, o.d, { id: o.id, _u: o.u }); if (o.k === "item") x.qty = leftOf(o.d, o.id, m); return x; };
const live = k => { const m = k === "item" ? soldMap() : null; return Object.values(OBJ).filter(o => o.k === k && !o.del).map(o => view(o, m)); };
const raw = id => OBJ[id] && !OBJ[id].del ? Object.assign({}, OBJ[id].d) : {};
const get = id => { const o = OBJ[id]; return o && !o.del ? view(o) : null; };
/* set how many are left (and any other changes) on a piece */
function setLeft(id, left, extra) { put("item", id, Object.assign(raw(id), extra || {}, { qty: Math.max(0, left) + (soldMap()[id] || 0), sm: 1 })); }
const ensureSm = id => { const o = OBJ[id]; if (o && !o.del && o.k === "item" && !o.d.sm) setLeft(id, leftOf(o.d, id)); };
const items = () => live("item"), locs = () => live("loc").sort((a, b) => (a.order || 0) - (b.order || 0) || a.name.localeCompare(b.name)), sales = () => live("sale");
const settings = () => get("settings") || {};
const locMap = () => Object.fromEntries(locs().map(l => [l.id, l]));
const nameOf = by => { if (!by) return ""; const p = PHONES.find(x => x.id === by); return p ? p.name : (ME && ME.id === by ? ME.name : ""); };

/* ---------- money and dates ---------- */
const num = v => { const n = parseFloat(String(v == null ? "" : v).replace(/[^0-9.\-]/g, "")); return isFinite(n) ? Math.round(n * 100) / 100 : 0; };
const fm = n => { n = Math.round((+n || 0) * 100) / 100; const neg = n < 0; n = Math.abs(n); const s = n % 1 ? n.toLocaleString("en-CA", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : n.toLocaleString("en-CA"); return (neg ? "−$" : "$") + s; };
const fmk = n => Math.abs(n) >= 10000 ? (n < 0 ? "−$" : "$") + (Math.abs(n) / 1000).toFixed(1).replace(/\.0$/, "") + "k" : fm(Math.round(n));
const pad = n => String(n).padStart(2, "0");
const ymd = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const today = () => ymd(new Date());
const days = s => s ? Math.max(0, Math.round((new Date(today() + "T12:00") - new Date(s + "T12:00")) / 864e5)) : 0;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const niceDate = s => { if (!s) return ""; const d = new Date(s + "T12:00"), t = today(); if (s === t) return "Today"; if (days(s) === 1) return "Yesterday"; return d.toLocaleDateString("en-CA", { weekday: days(s) < 7 ? "short" : undefined, month: "short", day: "numeric", year: d.getFullYear() !== new Date().getFullYear() ? "numeric" : undefined }); };
/* profit on one piece at a place: price, less what the place keeps, less what it cost to make */
const feePct = loc => { const l = loc && get(loc); return l ? num(l.fee) : 0; };
const profitEach = (price, cost, fee) => num(price) * (1 - (fee || 0) / 100) - num(cost);
const margin = (price, cost, fee) => num(price) > 0 ? profitEach(price, cost, fee) / num(price) : 0;
const mgClass = m => m >= 0.5 ? "hi" : m >= 0.25 ? "mid" : "lo";
const pct = m => Math.round(m * 100) + "%";
/* your time: optional hours on each piece, counted in the cost only when "Count our time" is on in Settings */
const timeSet = () => settings().time || {};
const timeOn = () => !!timeSet().on && num(timeSet().rate) > 0;
const timeCost = (x, sale) => timeOn() ? num(x.hours) * (sale && x.rate != null && x.rate !== "" ? num(x.rate) : num(timeSet().rate)) : 0;
const costOf = (x, sale) => num(x.cost) + timeCost(x, sale);
const hrs = h => { h = num(h); return h ? (h % 1 ? h.toFixed(1).replace(/\.0$/, "") : h) + " h" : ""; };
const saleTotals = list => { const t = { rev: 0, cost: 0, fees: 0, n: 0 }; for (const s of list) { const q = num(s.qty) || 1; t.rev += q * num(s.price); t.cost += q * costOf(s, true); t.fees += q * num(s.price) * num(s.fee) / 100; t.n += q; } t.profit = t.rev - t.cost - t.fees; t.margin = t.rev > 0 ? t.profit / t.rev : 0; return t; };

/* ---------- photos: shrunk on the phone, kept in the phone's photo store, sent when there's signal ---------- */
const idb = (() => { let p; const open = () => p || (p = new Promise((res, rej) => { const r = indexedDB.open("scarce", 1); r.onupgradeneeded = () => r.result.createObjectStore("ph"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
  const tx = (mode, fn) => open().then(db => new Promise((res, rej) => { const t = db.transaction("ph", mode), r = fn(t.objectStore("ph")); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); }));
  return { get: k => tx("readonly", s => s.get(k)).catch(() => null), set: (k, v) => tx("readwrite", s => s.put(v, k)) }; })();
const URLS = {};
async function photoSrc(id) { if (URLS[id]) return URLS[id]; const b = await idb.get(id); if (b) return (URLS[id] = URL.createObjectURL(b)); return "/api/photo/" + id; }
function hydrate(root) { (root || document).querySelectorAll("img[data-ph]:not([src])").forEach(async img => { img.onload = () => img.classList.add("in"); img.onerror = () => img.remove(); img.src = await photoSrc(img.dataset.ph); }); }
const phImg = (photo, thumb) => `<div class="noimg">${TREE}</div>${photo ? `<img data-ph="${esc(photo)}${thumb ? "_t" : ""}" alt="">` : ""}`;
let photoCb = null;
function pickPhoto(lib, cb) { photoCb = cb; const el = lib ? $("#libIn") : $("#camIn"); el.value = ""; el.click(); }
async function loadBitmap(file) { try { return await createImageBitmap(file, { imageOrientation: "from-image" }); } catch (e) { return await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); }); } }
function toJpeg(src, max, q) { const w = src.width, h = src.height, s = Math.min(1, max / Math.max(w, h)), c = document.createElement("canvas"); c.width = Math.round(w * s); c.height = Math.round(h * s); const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(src, 0, 0, c.width, c.height); return new Promise(res => c.toBlob(res, "image/jpeg", q)); }
async function makePhoto(file) {
  const bmp = await loadBitmap(file), big = await toJpeg(bmp, 1400, 0.82), small = await toJpeg(bmp, 480, 0.78), id = "p" + rid(22);
  await idb.set(id, big); await idb.set(id + "_t", small);
  URLS[id] = URL.createObjectURL(big); URLS[id + "_t"] = URL.createObjectURL(small);
  PQ.push(id, id + "_t"); saveAll(); soon(true); return id;
}

/* ---------- screen state ---------- */
let TAB = ls.get("tab", "stock"), FILTER = ls.get("filter", "all"), QS = "", SHOWALL = false;
let PER = { mode: "month", y: new Date().getFullYear(), m: new Date().getMonth() };

function render() {
  if (!KEY && !ls.get("solo", false)) return renderWelcome();
  $("#app").innerHTML = `<header class="top"><div class="topin"><div class="brand"><span style="color:var(--sun)">${TREE}</span><div aria-label="Scarce Woodwork"><b>SCARCE</b><small>WOODWORK</small></div></div>
    <button class="pill" id="pill" data-act="pill" type="button">…</button></div></header>
    <main id="main"></main>
    <nav class="bar"><div class="barin"><button class="tab ${TAB === "stock" ? "on" : ""}" data-act="tab" data-t="stock" type="button">${IC.pieces}Pieces</button>
    <button class="tab ${TAB === "sup" ? "on" : ""}" data-act="tab" data-t="sup" type="button">${IC.box}Supplies<span class="badge hide" id="lowBadge"></span></button>
    <button class="fab" data-act="add" type="button" aria-label="Add">${IC.plus}</button>
    <button class="tab ${TAB === "sales" ? "on" : ""}" data-act="tab" data-t="sales" type="button">${IC.sales}Sales</button>
    <button class="tab" data-act="settings" type="button">${IC.gear}Settings</button></div></nav>`;
  renderMain(); setPill(); fitTop();
}
/* the header is fixed (pinned headers using "sticky" come out blurry on iPhone); leave room for it */
function fitTop() { const t = $(".top"); if (!t) return; document.documentElement.style.setProperty("--toph", t.offsetHeight + "px"); }
addEventListener("resize", () => fitTop());
function renderMain() {
  const m = $("#main"); if (!m) return;
  if (TAB === "stock" && document.activeElement && document.activeElement.id === "q") { $("#stockbody").innerHTML = stockBody(); hydrate($("#stockbody")); return; }
  if (TAB === "sup" && document.activeElement && document.activeElement.id === "sq") { $("#supbody").innerHTML = supBody(); hydrate($("#supbody")); lowBadge(); return; }
  m.className = TAB; m.innerHTML = TAB === "stock" ? stockHTML() : TAB === "sup" ? supHTML() : salesHTML(); hydrate(m); lowBadge();
}

/* ---------- pieces ---------- */
function stockHTML() {
  const its = items(), L = locMap(), inStock = its.filter(i => num(i.qty) > 0);
  let n = 0, val = 0, pro = 0; for (const i of inStock) { const q = num(i.qty); n += q; val += q * num(i.price); pro += q * profitEach(i.price, costOf(i), feePct(i.loc)); }
  if (!its.length) return `<div class="empty"><span style="color:var(--walnut2)">${TREE}</span><h2 class="serif">Your shop is ready</h2><p>Snap a photo of your first piece, give it a price, and say where it's for sale.</p>
    <div style="max-width:320px;margin:0 auto" class="stack"><button class="btn navy" data-act="new" type="button">${IC.cam}Add your first piece</button><button class="btn ghost" data-act="place" type="button">Set up your places first</button></div></div>`;
  const cnt = f => its.filter(f).reduce((a, i) => a + Math.max(num(i.qty), 0), 0);
  const chip = (id, label, c, count) => `<button class="chip ${FILTER === id ? "on" : ""}" data-act="filter" data-f="${esc(id)}" type="button"${c ? ` style="--c:${c}"` : ""}>${c ? '<span class="dot"></span>' : ""}${esc(label)}<span class="n">${count}</span></button>`;
  const out = its.filter(i => num(i.qty) <= 0).length;
  if (FILTER !== "all" && FILTER !== "shop" && FILTER !== "out" && !L[FILTER]) FILTER = "all";
  return `<div class="summary"><div><b>${n}</b><span>Pieces</span></div><div><b>${fmk(val)}</b><span>If all sell</span></div><div><b class="pos">${fmk(pro)}</b><span>Profit</span></div></div>
   <div class="toolbar"><div class="chips">${chip("all", "All", "", n)}${cnt(i => num(i.qty) > 0 && !L[i.loc]) ? chip("shop", "In the shop", "var(--ink3)", cnt(i => num(i.qty) > 0 && !L[i.loc])) : ""}${locs().map(l => chip(l.id, l.name, l.color, cnt(i => i.loc === l.id && num(i.qty) > 0))).join("")}${out ? chip("out", "Sold out", "", out) : ""}<button class="chip add" data-act="place" type="button">+ Place</button></div></div>
   <label class="search">${IC.search}<input id="q" type="search" placeholder="Search pieces" value="${esc(QS)}" autocomplete="off" enterkeyhint="search"></label>
   <div id="stockbody">${stockBody()}</div>`;
}
function stockBody() {
  const L = locMap(), q = QS.trim().toLowerCase();
  let list = items().filter(i => FILTER === "out" ? num(i.qty) <= 0 : num(i.qty) > 0);
  if (FILTER === "shop") list = list.filter(i => !L[i.loc]); else if (L[FILTER]) list = list.filter(i => i.loc === FILTER);
  if (q) list = list.filter(i => [i.name, i.cat, i.notes, L[i.loc] && L[i.loc].name].join(" ").toLowerCase().includes(q));
  list.sort((a, b) => (b.since || b.made || "").localeCompare(a.since || a.made || "") || b._u - a._u);
  if (!list.length) return `<div class="empty"><p>${q ? "No pieces match “" + esc(QS) + "”." : FILTER === "all" ? "Everything has sold. Time to make more!" : "Nothing here right now."}</p></div>`;
  return `<div class="grid">${list.map(card).join("")}</div>`;
}
function card(i) {
  const l = get(i.loc), q = num(i.qty), m = margin(i.price, costOf(i), l ? num(l.fee) : 0), age = l && q > 0 ? days(i.since) : 0;
  return `<button class="card ${q <= 0 ? "out" : ""}" data-act="item" data-id="${i.id}" type="button" style="--c:${l ? l.color : "var(--line2)"}">
   <div class="ph">${phImg(i.photo, true)}${q > 1 ? `<span class="qty">×${q}</span>` : ""}${age >= 60 ? `<span class="age" title="Days at this place">${age} days</span>` : ""}</div>
   <div class="body"><div class="nm">${esc(i.name)}</div><div class="where"><span class="dot"></span>${q <= 0 ? "Sold out" : l ? esc(l.name) : "In the shop"}</div>
   <div class="row"><span class="pr">${fm(i.price)}</span>${num(i.price) ? `<span class="mg ${mgClass(m)}">${pct(m)}</span>` : ""}</div></div></button>`;
}

/* ---------- sheets ---------- */
let CUR = null;
function openSheet(html, mount) {
  closeSheet(true);
  const scrim = document.createElement("div"), s = document.createElement("div");
  scrim.className = "scrim"; s.className = "sheet"; s.setAttribute("role", "dialog"); s.innerHTML = '<div class="grab"></div>' + html;
  document.body.append(scrim, s); scrim.onclick = () => closeSheet();
  requestAnimationFrame(() => { scrim.classList.add("on"); s.classList.add("on"); });
  CUR = { s, scrim }; document.body.style.overflow = "hidden"; hydrate(s); if (mount) mount(s); swipeClose(s); return s;
}
function closeSheet(instant) {
  if (!CUR) return; const { s, scrim } = CUR; CUR = null; document.body.style.overflow = "";
  if (instant) { s.remove(); scrim.remove(); return; }
  s.classList.remove("on"); scrim.classList.remove("on"); setTimeout(() => { s.remove(); scrim.remove(); }, 300);
}
/* pull a panel down from its top to close it, like other iPhone apps */
function swipeClose(s) {
  let y0 = null, dy = 0;
  s.addEventListener("touchstart", e => { if (s.scrollTop > 0 || e.touches.length > 1 || e.target.closest("input,textarea,.step,.pick,.chips")) { y0 = null; return; } y0 = e.touches[0].clientY; dy = 0; }, { passive: true });
  s.addEventListener("touchmove", e => { if (y0 == null) return; dy = e.touches[0].clientY - y0; if (dy > 0 && s.scrollTop <= 0) { s.style.transition = "none"; s.style.transform = innerWidth < 700 ? `translateY(${dy}px)` : ""; } }, { passive: true });
  s.addEventListener("touchend", () => { if (y0 == null) return; s.style.transition = ""; if (dy > 110 && innerWidth < 700) { s.style.transform = ""; closeSheet(); } else s.style.transform = ""; y0 = null; });
}
const head = t => `<div class="shead"><span class="sp"></span><h2>${t}</h2><button class="x" data-act="close" type="button" aria-label="Close">×</button></div>`;
const stepper = (id, v, min, max) => `<div class="step" data-min="${min == null ? 1 : min}" data-max="${max || 999}"><button type="button" data-act="step" data-d="-1" aria-label="Less">−</button><b id="${id}">${v}</b><button type="button" data-act="step" data-d="1" aria-label="More">+</button></div>`;

/* one piece */
function itemSheet(id) {
  const i = get(id); if (!i) return;
  const l = get(i.loc), fee = l ? num(l.fee) : 0, q = num(i.qty), pe = profitEach(i.price, costOf(i), fee), m = margin(i.price, costOf(i), fee);
  const sold = sales().filter(s => s.item === id), st = saleTotals(sold);
  openSheet(`${head("")}
   <div class="hero" data-act="full" data-ph="${esc(i.photo || "")}">${phImg(i.photo)}</div>
   <h2 class="dname">${esc(i.name)}</h2>
   <div class="tags"><span class="tag" style="--c:${l ? l.color : "var(--ink3)"}"><span class="dot"></span>${q <= 0 ? "Sold out" : l ? esc(l.name) : "In the shop"}</span>${q > 0 ? `<span class="tag">${q} in stock</span>` : ""}${i.cat ? `<span class="tag">${esc(i.cat)}</span>` : ""}${i.oneOff ? `<span class="tag">One of a kind</span>` : ""}</div>
   <div class="stats"><div><b>${fm(costOf(i))}</b><span>Cost</span></div><div><b>${fm(i.price)}</b><span>Price</span></div><div><b style="color:var(--${pe >= 0 ? "green" : "red"})">${fm(pe)}</b><span>Profit</span></div><div><b class="mg ${mgClass(m)}">${num(i.price) ? pct(m) : "—"}</b><span>Margin</span></div></div>
   ${fee || num(i.hours) ? `<p class="note" style="text-align:center;margin:-8px 0 14px">${[fee ? `Profit is after ${esc(l.name)} keeps ${fee}%.` : "", num(i.hours) ? (timeOn() ? `Cost includes ${hrs(i.hours)} of your time (${fm(timeCost(i))}).` : `Took ${hrs(i.hours)} to make.`) : ""].filter(Boolean).join(" ")}</p>` : ""}
   <div class="stack">
    ${q > 0 ? `<button class="btn sold" data-act="sold" data-id="${id}" type="button">${IC.check}Sold</button><div class="btns"><button class="btn move" data-act="move" data-id="${id}" type="button">${IC.move}Move</button><button class="btn edit" data-act="edit" data-id="${id}" type="button">${IC.edit}Edit</button></div>
     <button class="btn again" data-act="again1" data-id="${id}" type="button">${IC.again}Make another</button>`
    : `<button class="btn again" data-act="again1" data-id="${id}" type="button">${IC.again}Make another</button><button class="btn edit" data-act="edit" data-id="${id}" type="button">${IC.edit}Edit</button>`}
   </div>
   <p class="meta">${q > 0 && l ? (days(i.since) ? `At ${esc(l.name)} for ${days(i.since)} day${days(i.since) === 1 ? "" : "s"}<br>` : `Went to ${esc(l.name)} today<br>`) : ""}${i.made ? `Added ${niceDate(i.made).replace(/^(Today|Yesterday)$/, w => w.toLowerCase())}${i.addedBy ? " by " + esc(i.addedBy) : ""}` : ""}${st.n ? `<br>Sold ${st.n} so far for ${fm(st.rev)} · ${fm(st.profit)} profit` : ""}${i.notes ? `<br><em>${esc(i.notes)}</em>` : ""}</p>`);
}

/* add a piece: new, make again, or edit */
function formSheet(mode, id, base) {
  const it = mode === "edit" ? get(id) : null, b = it || base || {};
  const f = { photo: b.photo || "", name: b.name || "", price: b.price != null && b.price !== "" ? b.price : "", cost: b.cost != null && b.cost !== "" ? b.cost : "", qty: mode === "edit" ? num(b.qty) : 1, loc: b.loc && get(b.loc) ? b.loc : (mode === "new" ? (ls.get("lastLoc", "") && get(ls.get("lastLoc", "")) ? ls.get("lastLoc", "") : "") : ""), cat: b.cat || "", hours: num(b.hours) || "", uses: Array.isArray(b.uses) ? b.uses.filter(u => get(u.sup)).map(u => ({ sup: u.sup, n: num(u.n) })) : [], notes: mode === "edit" ? (b.notes || "") : (b.notes || ""), oneOff: !!b.oneOff };
  const cats = [...new Set(items().map(x => x.cat).filter(Boolean))].sort();
  const names = [...new Set(items().map(x => x.name).filter(Boolean))].sort();
  const title = mode === "edit" ? "Edit piece" : mode === "again" ? "Make another" : "New piece";
  const s = openSheet(`${head(title)}
   <div class="photo-pick ${f.photo ? "has" : ""}" id="pp">${f.photo ? `<img data-ph="${esc(f.photo)}" alt="">` : `<div class="ph-empty">${IC.cam}Tap to take a photo</div>`}</div>
   <div class="btns" style="margin-bottom:16px"><button class="btn edit small" data-act="snap" type="button">${IC.cam}${f.photo ? "Retake" : "Camera"}</button><button class="btn edit small" data-act="lib" type="button">${IC.img}From photos</button></div>
   <div class="field"><label for="fName">Name</label><input class="inp" id="fName" list="nameList" value="${esc(f.name)}" placeholder="e.g. Walnut cutting board" autocomplete="off" autocapitalize="words" enterkeyhint="next"><datalist id="nameList">${names.map(n => `<option value="${esc(n)}">`).join("")}</datalist></div>
   <div class="two"><div class="field"><label for="fPrice">Price</label><div class="money"><input class="inp" id="fPrice" inputmode="decimal" value="${esc(f.price)}" placeholder="0" autocomplete="off"></div></div>
    <div class="field"><label for="fCost">Cost to make</label><div class="money"><input class="inp" id="fCost" inputmode="decimal" value="${esc(f.cost)}" placeholder="0" autocomplete="off"></div></div></div>
   <div class="field"><label for="fHours">Time to make <span class="opt">optional</span></label><div class="hrsin"><input class="inp" id="fHours" inputmode="decimal" value="${esc(f.hours)}" placeholder="0" autocomplete="off"><span>hours</span></div></div>
   <div class="profitline" id="pl"></div>
   <div class="field"><span class="lbl">Where is it for sale?</span><div class="pick" id="locPick"></div></div>
   <div class="field"><span class="lbl">How many</span>${stepper("fQty", f.qty, mode === "edit" ? 0 : 1)}</div>
   <details class="more"${f.uses.length ? " open" : ""}><summary>Supplies used <span id="useCount"></span></summary><p class="note" style="margin:0 2px 8px">Per piece. ${mode === "edit" ? "Changing this won't change your supplies count." : "Saving takes them off your supplies (times how many you made)."}</p><div id="usePick"></div></details>
   <details class="more"${f.cat || f.notes ? " open" : ""}><summary>More details</summary>
    <div class="field"><label for="fCat">Kind of piece</label><input class="inp" id="fCat" list="catList" value="${esc(f.cat)}" placeholder="e.g. Cutting board, Sign, Coasters" autocapitalize="sentences" autocomplete="off"><datalist id="catList">${cats.map(n => `<option value="${esc(n)}">`).join("")}</datalist></div>
    <div class="field"><label for="fNotes">Notes</label><textarea class="inp" id="fNotes" placeholder="Wood, finish, size, who it's for…">${esc(f.notes)}</textarea></div>
    <label style="display:flex;align-items:center;gap:10px;font-weight:700;margin-bottom:8px"><input type="checkbox" id="fOne" ${f.oneOff ? "checked" : ""} style="width:22px;height:22px"> One of a kind (won't be made again)</label>
   </details>
   <div class="sticky"><button class="btn navy" data-act="save" type="button">${IC.check}${mode === "edit" ? "Save changes" : "Save piece"}</button>
   ${mode === "edit" ? `<button class="btn danger" data-act="del" type="button">Delete this piece</button>` : ""}</div>`, s => {
    const pl = s.querySelector("#pl"), upd = () => { const p = num(s.querySelector("#fPrice").value), h = num(s.querySelector("#fHours").value), tc = timeCost({ hours: h }), c = num(s.querySelector("#fCost").value) + tc, fee = feePct(f.loc);
      if (!p) { pl.className = "profitline"; pl.textContent = "Add a price to see your profit"; return; }
      const pe = profitEach(p, c, fee), m = margin(p, c, fee); pl.className = "profitline " + mgClass(m); pl.textContent = `Profit ${fm(pe)} each · ${pct(m)} margin${fee ? " after the " + fee + "% fee" : ""}${tc ? " · counts " + fm(tc) + " of your time" : ""}`; };
    const drawLocs = () => { s.querySelector("#locPick").innerHTML = `<button class="chip ${!f.loc ? "on" : ""}" data-loc="" type="button" style="--c:var(--ink3)"><span class="dot"></span>In the shop</button>` + locs().map(l => `<button class="chip ${f.loc === l.id ? "on" : ""}" data-loc="${l.id}" type="button" style="--c:${l.color}"><span class="dot"></span>${esc(l.name)}</button>`).join("") + `<button class="chip add" data-newloc type="button">+ New place</button>`; };
    drawLocs(); upd();
    s.querySelector("#locPick").addEventListener("click", e => { const c = e.target.closest("[data-loc]"); if (c) { f.loc = c.dataset.loc; drawLocs(); upd(); return; }
      if (e.target.closest("[data-newloc]")) quickPlace(s.querySelector("#locPick"), id => { f.loc = id; drawLocs(); upd(); }); });
    s.querySelector("#fPrice").oninput = s.querySelector("#fHours").oninput = upd;
    let autoCost = !num(f.cost);
    s.querySelector("#fCost").oninput = () => { autoCost = false; upd(); };
    /* supplies used for one piece: taken off the supplies count when a new piece is saved */
    const drawUses = () => { const box = s.querySelector("#usePick"); if (!box) return; const L = sups();
      box.innerHTML = f.uses.map(u => { const x = get(u.sup); return `<div class="userow"><span class="mid"><b>${esc(x.name)}</b><span>${supQty(u.sup)} ${esc(x.unit || "on hand")}${num(x.cost) ? " · " + fm(x.cost) + " each" : ""}</span></span>${stepper("", u.n, 0)}</div>`; }).join("")
        + `<div class="pick">${L.filter(x => !f.uses.some(u => u.sup === x.id)).map(x => `<button class="chip add" type="button" data-use="${x.id}">+ ${esc(x.name)}</button>`).join("") || (L.length ? "" : `<span class="note">Add your blanks in Supplies to track them here.</span>`)}</div>`;
      box.querySelectorAll(".userow").forEach((r, k) => { r.dataset.k = k; });
      const sc = s.querySelector("#useCount"); if (sc) sc.textContent = f.uses.length ? "(" + f.uses.length + ")" : ""; };
    const supCostEach = () => f.uses.reduce((a, u) => a + num((get(u.sup) || {}).cost) * num(u.n), 0);
    const usesChanged = () => { if (autoCost) { const c = supCostEach(); s.querySelector("#fCost").value = c ? Math.round(c * 100) / 100 : ""; } upd(); };
    drawUses();
    const up = s.querySelector("#usePick");
    if (up) { up.addEventListener("click", e => { const a = e.target.closest("[data-use]"); if (a) { f.uses.push({ sup: a.dataset.use, n: 1 }); drawUses(); usesChanged(); } });
      s._upd = () => { up.querySelectorAll(".userow").forEach(r => { const u = f.uses[+r.dataset.k]; if (u) u.n = +r.querySelector(".step b").textContent; }); const before = f.uses.length; f.uses = f.uses.filter(u => u.n > 0); if (f.uses.length !== before) drawUses(); usesChanged(); }; }
    const setPhoto = async file => { const pp = s.querySelector("#pp"); pp.insertAdjacentHTML("beforeend", '<div class="busy">Saving photo…</div>');
      try { f.photo = await makePhoto(file); pp.className = "photo-pick has"; pp.innerHTML = `<img src="${URLS[f.photo]}" alt="">`; s.querySelector('[data-act="snap"]').innerHTML = IC.cam + "Retake"; } catch (e) { toast("Couldn't read that photo"); pp.querySelector(".busy") && pp.querySelector(".busy").remove(); } };
    s._photo = lib => pickPhoto(lib, setPhoto);
    s.querySelector("#pp").onclick = () => s._photo(false);
    s._save = () => {
      const name = s.querySelector("#fName").value.trim().slice(0, 80);
      if (!name) { const n = s.querySelector("#fName"); n.focus(); n.style.borderColor = "var(--red)"; toast("Give the piece a name"); return; }
      const d = Object.assign({}, it || {}, { name, price: num(s.querySelector("#fPrice").value), cost: num(s.querySelector("#fCost").value), qty: +s.querySelector("#fQty").textContent, loc: f.loc, photo: f.photo, cat: s.querySelector("#fCat").value.trim().slice(0, 40), hours: num(s.querySelector("#fHours").value), uses: f.uses.map(u => ({ sup: u.sup, n: u.n })), notes: s.querySelector("#fNotes").value.trim().slice(0, 600), oneOff: s.querySelector("#fOne").checked });
      delete d.id; delete d._u; d.sm = 1;
      if (mode === "edit") d.qty += soldMap()[id] || 0;   // "how many" shows what's left; keep what's been sold
      if (mode === "edit") { if (it.loc !== f.loc) d.since = today(); put("item", id, d); closeSheet(); toast("Saved"); }
      else { d.made = today(); d.since = today(); d.addedBy = ME ? ME.name : ""; if (base && base.id) d.from = base.id; const nid = "it" + rid(); put("item", nid, d);
        let low = [];
        for (const u of f.uses) { adjust(u.sup, -u.n * d.qty, "Used for " + name, nid); const x = get(u.sup); if (x && supLow(x)) low.push(x.name); }
        if (low.length) { closeSheet(); renderMain(); toast("Time to order more: " + low.join(", ")); return; } ls.set("lastLoc", f.loc); closeSheet(); toast(mode === "again" ? "Another one added" : "Piece added"); }
      renderMain();
    };
    s._del = btn => { if (!btn.dataset.sure) { btn.dataset.sure = 1; btn.textContent = "Tap again to delete"; return; } const old = OBJ[id].d; put("item", id, old, true); closeSheet(); renderMain(); toast("Piece deleted", () => { put("item", id, old); renderMain(); }); };
  });
  if (mode === "new") s._photo(false);
}
function quickPlace(container, done) {
  if (container.querySelector(".qp")) return;
  container.insertAdjacentHTML("beforeend", `<div class="qp" style="display:flex;gap:8px;width:100%;margin-top:4px"><input class="inp" placeholder="Name of the place" autocapitalize="words" style="flex:1"><button class="btn sun small" type="button" style="width:auto">Add</button></div>`);
  const box = container.querySelector(".qp"), inp = box.querySelector("input"); inp.focus();
  const go = () => { const n = inp.value.trim().slice(0, 40); if (!n) return; const id = "lo" + rid(); put("loc", id, { name: n, color: nextColor(), fee: 0, order: locs().length }); done(id); renderMain(); };
  box.querySelector("button").onclick = go; inp.onkeydown = e => { if (e.key === "Enter") go(); };
}
const nextColor = () => { const used = locs().map(l => l.color); return (PALETTE.find(p => !used.includes(p[1])) || PALETTE[locs().length % PALETTE.length])[1]; };

/* sold */
function soldSheet(id) {
  const i = get(id); if (!i) return; const max = num(i.qty);
  let loc = i.loc && get(i.loc) ? i.loc : "";
  openSheet(`${head("Sold!")}
   <div class="li" style="background:var(--card);border-radius:16px;box-shadow:var(--shadow);margin-bottom:16px"><div class="th">${phImg(i.photo, true)}</div><div class="mid"><b>${esc(i.name)}</b><span>${loc ? esc(get(loc).name) : "In the shop"}</span></div></div>
   ${max > 1 ? `<div class="field" style="text-align:center"><span class="lbl">How many sold?</span><div style="display:flex;justify-content:center">${stepper("sQty", 1, 1, max)}</div></div>` : ""}
   <div class="field"><label for="sPrice">Price each</label><div class="money"><input class="inp" id="sPrice" inputmode="decimal" value="${esc(i.price)}" autocomplete="off"></div></div>
   <details class="more"><summary>Date or place sold</summary>
    <div class="field"><label for="sDate">Date</label><input class="inp" id="sDate" type="date" value="${today()}" max="${today()}"></div>
    <div class="field"><span class="lbl">Where it sold</span><div class="pick" id="sLoc"></div></div></details>
   <button class="btn sold" data-act="confirmSold" type="button" id="sBtn">${IC.check}Sold</button>
   <p class="note" id="sNote" style="text-align:center;margin-top:10px"></p>`, s => {
    const upd = () => { const q = s.querySelector("#sQty") ? +s.querySelector("#sQty").textContent : 1, p = num(s.querySelector("#sPrice").value), fee = feePct(loc), pe = profitEach(p, costOf(i), fee);
      s.querySelector("#sBtn").innerHTML = IC.check + (q > 1 ? `Sold ${q} for ${fm(q * p)}` : `Sold for ${fm(p)}`);
      s.querySelector("#sNote").innerHTML = `Profit <b style="color:var(--${pe >= 0 ? "green" : "red"})">${fm(q * pe)}</b>${fee ? ` after ${esc(get(loc).name)} keeps ${fee}%` : ""}`; };
    const draw = () => { s.querySelector("#sLoc").innerHTML = `<button class="chip ${!loc ? "on" : ""}" data-l="" type="button" style="--c:var(--ink3)"><span class="dot"></span>In the shop / direct</button>` + locs().map(l => `<button class="chip ${loc === l.id ? "on" : ""}" data-l="${l.id}" type="button" style="--c:${l.color}"><span class="dot"></span>${esc(l.name)}</button>`).join(""); };
    draw(); upd(); s._upd = upd;
    s.querySelector("#sLoc").onclick = e => { const c = e.target.closest("[data-l]"); if (c) { loc = c.dataset.l; draw(); upd(); } };
    s.querySelector("#sPrice").oninput = upd;
    s._confirm = btn => {
      const q = s.querySelector("#sQty") ? +s.querySelector("#sQty").textContent : 1, p = num(s.querySelector("#sPrice").value), date = s.querySelector("#sDate").value || today(), l = get(loc);
      const sid = "sa" + rid(); ensureSm(id);
      const sale = { item: id, name: i.name, photo: i.photo || "", cat: i.cat || "", loc: loc, locName: l ? l.name : "In the shop", fee: l ? num(l.fee) : 0, qty: q, price: p, cost: num(i.cost), hours: num(i.hours), rate: num(timeSet().rate), date, by: ME ? ME.name : "" };
      put("sale", sid, sale);
      const r = btn.getBoundingClientRect(); leaves(r.left + r.width / 2, r.top + r.height / 2);
      closeSheet(); renderMain();
      toast(`Sold! ${fm(q * profitEach(p, costOf(sale, true), sale.fee))} profit`, () => { put("sale", sid, sale, true); renderMain(); });
    };
  });
}
function leaves(x, y) { for (let k = 0; k < 16; k++) { const e = document.createElement("i"); e.className = "leaf"; const a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 110;
  e.style.cssText = `left:${x}px;top:${y}px;--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d - 40}px;--rot:${Math.random() * 540 - 270}deg;background:${["#FFE12B", "#7ED68E", "#9A6A43", "#F5D21E"][k % 4]}`;
  document.body.append(e); setTimeout(() => e.remove(), 1400); } }

/* move */
function moveSheet(id) {
  const i = get(id); if (!i) return; const q = num(i.qty);
  openSheet(`${head("Move to…")}
   ${q > 1 ? `<div class="field" style="text-align:center"><span class="lbl">How many are moving?</span><div style="display:flex;justify-content:center">${stepper("mQty", q, 1, q)}</div></div>` : ""}
   <div class="list" id="mList">
    <button class="li" data-to="" type="button" ${!get(i.loc) ? "disabled" : ""}><span class="dotbig" style="--c:var(--ink3)"></span><div class="mid"><b>In the shop</b><span>Not out for sale yet</span></div>${!get(i.loc) ? '<span class="muted">Here now</span>' : '<span class="chev">›</span>'}</button>
    ${locs().map(l => `<button class="li" data-to="${l.id}" type="button" ${i.loc === l.id ? "disabled" : ""}><span class="dotbig" style="--c:${l.color}"></span><div class="mid"><b>${esc(l.name)}</b><span>${num(l.fee) ? "Keeps " + num(l.fee) + "%" : "No fee"}</span></div>${i.loc === l.id ? '<span class="muted">Here now</span>' : '<span class="chev">›</span>'}</button>`).join("")}
   </div><div id="mNew" style="margin-top:12px"><button class="btn edit small" type="button" data-mnew>+ New place</button></div>`, s => {
    const go = to => {
      const n = s.querySelector("#mQty") ? +s.querySelector("#mQty").textContent : q, left = get(id).qty, l = get(to);
      if (n >= left) put("item", id, Object.assign(raw(id), { loc: to, since: today() }));
      else { setLeft(id, left - n); put("item", "it" + rid(), Object.assign(raw(id), { qty: n, sm: 1, loc: to, since: today(), from: id })); }
      closeSheet(); renderMain(); toast(`Moved to ${l ? l.name : "the shop"}`);
    };
    s.querySelector("#mList").onclick = e => { const b = e.target.closest("[data-to]"); if (b && !b.disabled) go(b.dataset.to); };
    s.querySelector("[data-mnew]").onclick = () => { s.querySelector("#mNew").innerHTML = ""; quickPlace(s.querySelector("#mNew"), go); };
  });
}

/* the + button */
function addSheet() {
  openSheet(`${head("Add")}
   <div class="bigchoice">
    <button class="choice new" data-act="new" type="button"><span class="ic">${IC.cam}</span><div><b>New piece</b><span>Take a photo, add a price</span></div></button>
    <button class="choice again" data-act="againList" type="button"><span class="ic">${IC.again}</span><div><b>Make again</b><span>Copy something you've made before</span></div></button>
    <button class="choice sale" data-act="customSale" type="button"><span class="ic">${IC.coin}</span><div><b>Record a sale</b><span>A custom order or something not in your list</span></div></button>
    <button class="choice sup" data-act="newSup" type="button"><span class="ic">${IC.box}</span><div><b>Add a supply</b><span>Laser blanks, parts, finishes</span></div></button>
   </div>`);
}
function againSheet() {
  const all = items().concat(sales().filter(s => !get(s.item)).map(s => ({ id: "", name: s.name, photo: s.photo, price: s.price, cost: s.cost, cat: s.cat, loc: s.loc, made: s.date, _u: 0 })));
  const by = {}; for (const i of all) { const k = (i.name || "").trim().toLowerCase(); if (!k) continue; const e = by[k] || (by[k] = { n: 0, last: null }); e.n++; if (!e.last || (i.made || "") > (e.last.made || "") || ((i.made || "") === (e.last.made || "") && i._u > e.last._u)) e.last = i; }
  const list = Object.values(by).filter(e => !e.last.oneOff).sort((a, b) => (b.last.made || "").localeCompare(a.last.made || ""));
  const row = e => `<button class="li" data-k="${esc(e.last.name.trim().toLowerCase())}" type="button"><div class="th">${phImg(e.last.photo, true)}</div><div class="mid"><b>${esc(e.last.name)}</b><span>${fm(e.last.price)} · made ${e.n} time${e.n === 1 ? "" : "s"}</span></div><span class="chev">›</span></button>`;
  openSheet(`${head("Make again")}
   ${list.length > 6 ? `<label class="search">${IC.search}<input id="aq" type="search" placeholder="Search" autocomplete="off"></label>` : ""}
   ${list.length ? `<div class="list" id="aList">${list.map(row).join("")}</div>` : `<div class="empty"><p>Pieces you add show up here, so making the same thing again takes one tap.</p><button class="btn navy" data-act="new" type="button">${IC.cam}New piece</button></div>`}`, s => {
    const L = s.querySelector("#aList"); if (!L) return;
    L.onclick = e => { const b = e.target.closest("[data-k]"); if (b) { const e2 = by[b.dataset.k]; formSheet("again", null, Object.assign({}, e2.last, { qty: 1, notes: "" })); } };
    const aq = s.querySelector("#aq"); if (aq) aq.oninput = () => { const t = aq.value.toLowerCase(); L.querySelectorAll("[data-k]").forEach(b => b.classList.toggle("hide", !b.dataset.k.includes(t))); };
  });
}

/* a sale with no piece (custom order), or changing one already recorded */
function saleSheet(sid) {
  const old = sid ? get(sid) : null, it = old && get(old.item);
  let loc = old ? old.loc || "" : "", photo = old ? old.photo || "" : "";
  openSheet(`${head(old ? "Sale" : "Record a sale")}
   ${old ? `<div class="li" style="background:var(--card);border-radius:16px;box-shadow:var(--shadow);margin-bottom:16px"><div class="th">${phImg(photo, true)}</div><div class="mid"><b>${esc(old.name)}</b><span>${niceDate(old.date)} · ${esc(old.locName || "")}${old.by ? " · " + esc(old.by) : ""}</span></div></div>` :
    `<div class="field"><label for="cName">What sold</label><input class="inp" id="cName" placeholder="e.g. Custom family sign" autocapitalize="sentences" autocomplete="off"></div>`}
   <div class="two"><div class="field"><label for="cPrice">Price each</label><div class="money"><input class="inp" id="cPrice" inputmode="decimal" value="${old ? esc(old.price) : ""}" placeholder="0"></div></div>
    <div class="field"><label for="cCost">Cost each</label><div class="money"><input class="inp" id="cCost" inputmode="decimal" value="${old ? esc(old.cost) : ""}" placeholder="0"></div></div></div>
   <div class="two"><div class="field"><span class="lbl">How many</span>${stepper("cQty", old ? num(old.qty) || 1 : 1, 1)}</div><div class="field"><label for="cDate">Date</label><input class="inp" id="cDate" type="date" value="${old ? esc(old.date) : today()}"></div></div>
   <div class="field"><span class="lbl">Where it sold</span><div class="pick" id="cLoc"></div></div>
   <button class="btn sold" data-act="saveSale" type="button">${IC.check}${old ? "Save changes" : "Record sale"}</button>
   ${old ? `<div class="stack" style="margin-top:10px">${old.item ? `<button class="btn move small" data-act="unsell" type="button">${IC.again}Undo sale — put it back in stock</button>` : ""}<button class="btn danger" data-act="delSale" type="button">Delete this sale</button></div>` : ""}`, s => {
    const draw = () => { s.querySelector("#cLoc").innerHTML = `<button class="chip ${!loc ? "on" : ""}" data-l="" type="button" style="--c:var(--ink3)"><span class="dot"></span>Direct</button>` + locs().map(l => `<button class="chip ${loc === l.id ? "on" : ""}" data-l="${l.id}" type="button" style="--c:${l.color}"><span class="dot"></span>${esc(l.name)}</button>`).join(""); };
    draw(); s.querySelector("#cLoc").onclick = e => { const c = e.target.closest("[data-l]"); if (c) { loc = c.dataset.l; draw(); } };
    s._save = () => {
      const name = old ? old.name : s.querySelector("#cName").value.trim().slice(0, 80);
      if (!name) { s.querySelector("#cName").focus(); toast("Say what sold"); return; }
      const l = get(loc), q = +s.querySelector("#cQty").textContent;
      const d = Object.assign({}, old || {}, { name, price: num(s.querySelector("#cPrice").value), cost: num(s.querySelector("#cCost").value), qty: q, date: s.querySelector("#cDate").value || today(), loc, locName: l ? l.name : "Direct", fee: l ? num(l.fee) : (old && old.loc === loc ? num(old.fee) : 0), photo, by: old ? old.by : (ME ? ME.name : "") });
      if (!old) d.item = ""; delete d.id; delete d._u;
      /* changing how many sold also changes what's left in stock */
      if (old && it) ensureSm(it.id);
      put("sale", sid || "sa" + rid(), d); closeSheet(); renderMain(); toast(old ? "Sale updated" : "Sale recorded");
    };
    s._unsell = () => { ensureSm(old.item); put("sale", sid, OBJ[sid].d, true); closeSheet(); renderMain(); toast("Back in stock"); };
    s._del = btn => { if (!btn.dataset.sure) { btn.dataset.sure = 1; btn.textContent = "Tap again to delete"; return; } const d = OBJ[sid].d; put("sale", sid, d, true); closeSheet(); renderMain(); toast("Sale deleted", () => { put("sale", sid, d); renderMain(); }); };
  });
}

/* ---------- sales ---------- */
function inPer(s) { const d = s.date || ""; if (PER.mode === "all") return true; if (PER.mode === "year") return d.slice(0, 4) === String(PER.y); return d.slice(0, 7) === PER.y + "-" + pad(PER.m + 1); }
function salesHTML() {
  const all = sales(), list = all.filter(inPer), t = saleTotals(list), set = settings();
  const label = PER.mode === "all" ? "All time" : PER.mode === "year" ? String(PER.y) : MONTHS[PER.m] + (PER.y !== new Date().getFullYear() ? " " + PER.y : "");
  /* chart: months of the year, or the 12 months up to the one showing */
  let months = [];
  if (PER.mode === "year") for (let m = 0; m < 12; m++) months.push([PER.y, m]);
  else { const end = PER.mode === "month" ? new Date(PER.y, PER.m, 1) : new Date(); for (let k = 11; k >= 0; k--) { const d = new Date(end.getFullYear(), end.getMonth() - k, 1); months.push([d.getFullYear(), d.getMonth()]); } }
  const mt = months.map(([y, m]) => ({ y, m, t: saleTotals(all.filter(s => (s.date || "").slice(0, 7) === y + "-" + pad(m + 1))) }));
  const top = Math.max(1, ...mt.map(x => x.t.rev));
  const curKey = PER.mode === "month" ? PER.y + "-" + PER.m : "";
  const bars = mt.map(x => { const h = x.t.rev / top * 100, ph = Math.max(0, x.t.profit) / top * 100, cur = curKey === x.y + "-" + x.m;
    return `<div class="b ${cur ? "cur" : ""}">${x.t.rev && (cur || x.t.rev === top) ? `<em>${fmk(x.t.rev)}</em>` : ""}<i style="height:${Math.max(0, h - ph)}%"></i><i class="p" style="height:${ph}%"></i></div>`; }).join("");
  /* by place */
  const byLoc = {}; for (const s of list) { const k = s.locName || "Direct"; const e = byLoc[k] || (byLoc[k] = { name: k, color: (get(s.loc) || {}).color || "var(--ink3)", list: [] }); e.list.push(s); }
  const locRows = Object.values(byLoc).map(e => Object.assign(e, { t: saleTotals(e.list) })).sort((a, b) => b.t.rev - a.t.rev);
  /* best sellers */
  const byName = {}; for (const s of list) { const k = (s.name || "").trim().toLowerCase(); const e = byName[k] || (byName[k] = { name: s.name, photo: s.photo, list: [] }); e.list.push(s); if (s.photo) e.photo = s.photo; }
  const best = Object.values(byName).map(e => Object.assign(e, { t: saleTotals(e.list) })).sort((a, b) => b.t.n - a.t.n || b.t.rev - a.t.rev).slice(0, 5);
  /* the sales themselves, newest first */
  const sorted = list.slice().sort((a, b) => (b.date || "").localeCompare(a.date || "") || b._u - a._u), shown = SHOWALL ? sorted : sorted.slice(0, 40);
  let lastDay = "", rows = "";
  for (const s of shown) { if (s.date !== lastDay) { rows += (lastDay ? "</div>" : "") + `<div class="daylabel">${esc(niceDate(s.date))}</div><div class="list">`; lastDay = s.date; }
    const st = saleTotals([s]); rows += `<button class="li" data-act="sale" data-id="${s.id}" type="button"><div class="th">${phImg(s.photo, true)}</div><div class="mid"><b>${esc(s.name)}${num(s.qty) > 1 ? " ×" + num(s.qty) : ""}</b><span>${esc(s.locName || "Direct")}${s.by ? " · " + esc(s.by) : ""}</span></div><div class="end"><b>${fm(st.rev)}</b><span class="mg ${mgClass(st.margin)}">+${fm(st.profit)}</span></div></button>`; }
  if (lastDay) rows += "</div>";
  const goal = num(set.goal);
  return `<div class="seg">${["month", "year", "all"].map(m => `<button class="${PER.mode === m ? "on" : ""}" data-act="per" data-m="${m}" type="button">${m === "month" ? "Month" : m === "year" ? "Year" : "All time"}</button>`).join("")}</div>
   <div class="period">${PER.mode !== "all" ? `<button class="iconbtn" data-act="perstep" data-d="-1" type="button" aria-label="Earlier">‹</button>` : "<span></span>"}<h2>${esc(label)}</h2>${PER.mode !== "all" ? `<button class="iconbtn" data-act="perstep" data-d="1" type="button" aria-label="Later">›</button>` : "<span></span>"}</div>
   <div class="big"><span class="tree" style="color:var(--sun)">${TREE}</span>
    <div class="row"><div><div class="lab">Sales</div><div class="amt">${fm(Math.round(t.rev))}</div></div><div><div class="lab">Profit</div><div class="pro">${fm(Math.round(t.profit))}</div></div></div>
    <div class="subs"><div><b>${t.n}</b><span>Sold</span></div><div><b>${fmk(t.cost)}</b><span>Costs</span></div><div><b>${fmk(t.fees)}</b><span>Fees</span></div><div><b>${t.rev ? pct(t.margin) : "—"}</b><span>Margin</span></div></div>
    ${PER.mode === "month" && goal ? `<div class="goal"><div class="gt"><span>Goal ${fm(goal)}</span><span>${Math.round(t.rev / goal * 100)}%</span></div><div class="gbar"><i style="width:${Math.min(100, t.rev / goal * 100)}%"></i></div></div>` : ""}
   </div>
   <button class="btn edit small addsale" data-act="customSale" type="button">${IC.coin}Record a sale</button>
   <div class="rule">By month</div>
   <div class="chart"><div class="bars">${bars}</div><div class="blabels">${mt.map(x => `<span>${MONTHS[x.m][0]}</span>`).join("")}</div><div class="legend"><span><i style="background:var(--line2)"></i>Sales</span><span><i style="background:var(--green)"></i>Profit</span></div></div>
   ${locRows.length ? `<div class="rule">By place</div><div class="list">${locRows.map(e => `<div class="li" style="--c:${e.color}"><span class="dotbig"></span><div class="mid"><b>${esc(e.name)}</b><span>${e.t.n} sold · ${fm(Math.round(e.t.profit))} profit</span><div class="placebar"><i style="width:${t.rev ? e.t.rev / t.rev * 100 : 0}%"></i></div></div><div class="end"><b>${fm(Math.round(e.t.rev))}</b></div></div>`).join("")}</div>` : ""}
   ${best.length > 1 ? `<div class="rule">Best sellers</div><div class="list">${best.map(e => `<div class="li"><div class="th">${phImg(e.photo, true)}</div><div class="mid"><b>${esc(e.name)}</b><span>${e.t.n} sold · ${fm(Math.round(e.t.profit))} profit</span></div><div class="end"><b>${fm(Math.round(e.t.rev))}</b></div></div>`).join("")}</div>` : ""}
   <div class="rule">Sales</div>
   ${rows || `<div class="empty"><p>No sales ${PER.mode === "all" ? "yet" : "in " + esc(label)}. When something sells, tap it and press Sold.</p></div>`}
   ${!SHOWALL && sorted.length > 40 ? `<button class="btn ghost" data-act="showall" type="button">Show all ${sorted.length} sales</button>` : ""}`;
}

/* ---------- places ---------- */
function placeSheet(id) {
  const p = id ? get(id) : null; let color = p ? p.color : nextColor();
  const n = id ? items().filter(i => i.loc === id && num(i.qty) > 0).reduce((a, i) => a + num(i.qty), 0) : 0;
  openSheet(`${head(p ? "Place" : "New place")}
   <div class="field"><label for="lName">Name</label><input class="inp" id="lName" value="${esc(p ? p.name : "")}" placeholder="e.g. Selkirk Farmers' Market, Etsy, Gift shop" autocapitalize="words" autocomplete="off"></div>
   <div class="field"><span class="lbl">Colour</span><div class="swatches" id="lCol">${PALETTE.map(([nm, c]) => `<button class="sw ${c === color ? "on" : ""}" style="--c:${c}" data-c="${c}" type="button" aria-label="${nm}"></button>`).join("")}</div></div>
   <div class="field"><label for="lFee">What they keep from each sale</label><div style="display:flex;align-items:center;gap:10px"><input class="inp" id="lFee" inputmode="decimal" value="${p ? num(p.fee) || "" : ""}" placeholder="0" style="width:110px;font-family:var(--serif);font-size:21px;font-weight:600"><b style="font-size:20px">%</b></div>
    <p class="note" style="margin:6px 2px 0">For a consignment shop or a site that takes a cut. Leave empty if they keep nothing (booth fees aren't per sale, so leave those out).</p></div>
   <div class="field"><label for="lNote">Notes</label><input class="inp" id="lNote" value="${esc(p ? p.note || "" : "")}" placeholder="Contact, address, when you get paid…" autocomplete="off"></div>
   <button class="btn navy" data-act="savePlace" type="button">${IC.check}${p ? "Save place" : "Add place"}</button>
   ${p ? `<button class="btn danger" data-act="delPlace" type="button">Remove this place${n ? ` (${n} piece${n === 1 ? "" : "s"} go back to the shop)` : ""}</button>` : ""}`, s => {
    s.querySelector("#lCol").onclick = e => { const b = e.target.closest("[data-c]"); if (b) { color = b.dataset.c; s.querySelectorAll(".sw").forEach(x => x.classList.toggle("on", x === b)); } };
    if (!p) setTimeout(() => s.querySelector("#lName").focus(), 300);
    s._save = () => { const name = s.querySelector("#lName").value.trim().slice(0, 40); if (!name) { s.querySelector("#lName").focus(); toast("Give the place a name"); return; }
      put("loc", id || "lo" + rid(), Object.assign(id ? raw(id) : {}, { name, color, fee: Math.min(90, Math.max(0, num(s.querySelector("#lFee").value))), note: s.querySelector("#lNote").value.trim().slice(0, 200), order: p ? p.order || 0 : locs().length }));
      closeSheet(); renderMain(); toast(p ? "Place saved" : "Place added"); };
    s._del = btn => { if (!btn.dataset.sure) { btn.dataset.sure = 1; btn.textContent = "Tap again to remove"; return; }
      for (const i of items()) if (i.loc === id) put("item", i.id, Object.assign({}, OBJ[i.id].d, { loc: "", since: today() }));
      put("loc", id, OBJ[id].d, true); if (FILTER === id) FILTER = "all"; closeSheet(); renderMain(); toast("Place removed"); };
  });
}

/* ---------- settings ---------- */
function settingsSheet(again) {
  const set = settings(), waiting = Q.size + PQ.length, keep = CUR && CUR.s.dataset.kind === "settings" ? CUR.s.scrollTop : 0;
  if (KEY && !again && navigator.onLine !== false) api("me").then(m => { ME = m.me; PHONES = m.phones; ls.set("me", ME); ls.set("phones", PHONES); ls.set("phonesAt", Date.now()); if (CUR && CUR.s.dataset.kind === "settings") settingsSheet(true); }).catch(() => {});
  const s = openSheet(`${head("Settings")}
   <div class="rule" style="margin-top:4px">This phone</div>
   <div class="list"><div class="li"><div class="mid"><b>${ME ? esc(ME.name) : "Not connected"}</b><span>${KEY ? (waiting ? waiting + " change" + (waiting === 1 ? "" : "s") + " waiting to sync" : lastSync ? "Synced " + agoTxt(lastSync) : "Connected") : "Changes stay on this phone until it joins the shop"}</span></div>
    ${KEY ? `<button class="btn edit small" style="width:auto" data-act="rename" type="button">Rename</button>` : `<button class="btn sun small" style="width:auto" data-act="joinNow" type="button">Join</button>`}</div></div>
   ${KEY ? `<div class="rule">Phones in the shop</div><div class="list">${(PHONES.length ? PHONES : [ME || { name: "This phone" }]).map(p => `<div class="li"><div class="mid"><b>${esc(p.name)}${ME && p.id === ME.id ? " (this phone)" : ""}</b><span>${p.main ? "Main phone" : p.seen ? "Last seen " + agoTxt(p.seen) : "Joined"}</span></div>${ME && ME.admin && !p.main ? `<button class="btn danger small" style="width:auto" data-act="rmPhone" data-id="${esc(p.id)}" type="button">Remove</button>` : ""}</div>`).join("")}</div>
    <button class="btn sun" data-act="invite" type="button" style="margin-top:10px">${IC.plus}Add a phone</button>` : ""}
   <div class="rule">Places</div>
   <div class="list">${locs().map(l => `<button class="li" data-act="place" data-id="${l.id}" type="button" style="--c:${l.color}"><span class="dotbig"></span><div class="mid"><b>${esc(l.name)}</b><span>${num(l.fee) ? "Keeps " + num(l.fee) + "% of each sale" : "No fee"}</span></div><span class="chev">›</span></button>`).join("") || `<div class="li"><div class="mid"><span>Add the markets, shops and sites where your pieces are for sale.</span></div></div>`}</div>
   <button class="btn edit small" data-act="place" type="button" style="margin-top:10px">+ Add a place</button>
   <div class="rule">Your time</div>
   <label class="toggle"><input type="checkbox" id="tOn" ${timeSet().on ? "checked" : ""}> Count our time in the cost of each piece</label>
   <div style="display:flex;gap:10px;align-items:center;margin-top:10px"><div class="money" style="flex:1"><input class="inp" id="tRate" inputmode="decimal" value="${num(timeSet().rate) || ""}" placeholder="Hourly rate"></div><b class="muted">/ hour</b><button class="btn navy small" style="width:auto" data-act="saveTime" type="button">Save</button></div>
   <p class="note" style="margin:6px 2px 0">Hours are optional on each piece. When this is on, profit takes off hours × your rate.</p>
   <div class="rule">Monthly sales goal</div>
   <div style="display:flex;gap:10px;align-items:center"><div class="money" style="flex:1"><input class="inp" id="goal" inputmode="decimal" value="${num(set.goal) || ""}" placeholder="No goal"></div><button class="btn navy small" style="width:auto" data-act="saveGoal" type="button">Save</button></div>
   <div class="rule">Your records</div>
   <div class="stack"><button class="btn edit small" data-act="csvSales" type="button">${IC.share}Sales spreadsheet (for taxes)</button><button class="btn edit small" data-act="csvItems" type="button">${IC.share}Pieces spreadsheet</button><button class="btn edit small" data-act="csvSups" type="button">${IC.share}Supplies spreadsheet</button>
    <div class="btns"><button class="btn edit small" data-act="backup" type="button">Save a backup</button><button class="btn edit small" data-act="restore" type="button">Restore</button></div></div>
   <div class="rule">App</div>
   <div class="stack"><button class="btn edit small" id="updCheck" data-act="updCheck" type="button">Check for updates</button><button class="btn edit small" data-act="report" type="button">Report a problem</button></div>
   <p class="ver">Scarce Woodwork · version ${APP_LABEL} (${APP_BUILD})</p>`);
  s.dataset.kind = "settings"; if (again) { s.style.transition = "none"; s.classList.add("on"); CUR.scrim.classList.add("on"); s.scrollTop = keep; }
}
function inviteSheet() {
  const s = openSheet(`${head("Add a phone")}<p class="note" style="text-align:center">Making a code…</p>`);
  api("invite", {}).then(j => {
    if (CUR && CUR.s !== s) return;
    s.innerHTML = '<div class="grab"></div>' + head("Add a phone") + `
     <p class="note" style="text-align:center">On the other phone, open this link in Safari (or type the code), add a name, then tap Share → Add to Home Screen.</p>
     <div class="codebig">${esc(j.code.slice(0, 4))}-${esc(j.code.slice(4))}</div>
     <button class="btn sun" data-act="shareInvite" type="button" data-link="${esc(j.link)}">${IC.share}Send the invite link</button>
     <p class="note" style="text-align:center;margin-top:12px">Works once, for 48 hours.</p>`;
  }).catch(e => { s.innerHTML = '<div class="grab"></div>' + head("Add a phone") + `<p class="note" style="text-align:center">${navigator.onLine === false ? "Adding a phone needs a connection." : "Couldn't make a code right now. Try again in a minute."}</p>`; });
}
function renameSheet() {
  openSheet(`${head("Your name")}<div class="field"><label for="rn">Shown on sales you record</label><input class="inp" id="rn" value="${esc(ME ? ME.name : "")}" autocapitalize="words"></div><button class="btn navy" data-act="saveName" type="button">Save</button>`);
}
const agoTxt = t => { const m = Math.round((Date.now() - t) / 60000); if (m < 1) return "just now"; if (m < 60) return m + " min ago"; const h = Math.round(m / 60); if (h < 24) return h + " h ago"; return Math.round(h / 24) + " days ago"; };

/* spreadsheets and backups */
function download(name, text, type) {
  const blob = new Blob([text], { type }), file = new File([blob], name, { type });
  if (navigator.canShare && navigator.canShare({ files: [file] }) && /iPhone|iPad|Android/.test(navigator.userAgent)) { navigator.share({ files: [file], title: name }).catch(() => {}); return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}
const csv = rows => rows.map(r => r.map(v => { const s = String(v == null ? "" : v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(",")).join("\r\n");
function csvSales() {
  const r = [["Date", "Piece", "Kind", "Place", "Qty", "Price each", "Sales", "Cost to make", "Place fee", "Profit", "Recorded by"]];
  for (const s of sales().sort((a, b) => (a.date || "").localeCompare(b.date || ""))) { const t = saleTotals([s]); r.push([s.date, s.name, s.cat || "", s.locName || "", num(s.qty) || 1, num(s.price).toFixed(2), t.rev.toFixed(2), t.cost.toFixed(2), t.fees.toFixed(2), t.profit.toFixed(2), s.by || ""]); }
  download("Scarce Woodwork sales " + today() + ".csv", csv(r), "text/csv");
}
function csvItems() {
  const L = locMap(), r = [["Piece", "Kind", "Where", "Qty", "Price", "Cost to make" + (timeOn() ? " (with time)" : ""), "Profit each", "Margin", "Added", "At this place since", "Notes"]];
  for (const i of items().filter(i => num(i.qty) > 0)) { const fee = L[i.loc] ? num(L[i.loc].fee) : 0; r.push([i.name, i.cat || "", L[i.loc] ? L[i.loc].name : "In the shop", num(i.qty), num(i.price).toFixed(2), costOf(i).toFixed(2), profitEach(i.price, costOf(i), fee).toFixed(2), pct(margin(i.price, costOf(i), fee)), i.made || "", i.since || "", i.notes || ""]); }
  download("Scarce Woodwork pieces " + today() + ".csv", csv(r), "text/csv");
}
function backup() { download("Scarce Woodwork backup " + today() + ".json", JSON.stringify({ app: "scarce", v: 1, at: new Date().toISOString(), build: APP_BUILD, obj: OBJ }), "application/json"); }
$("#restoreIn").onchange = async e => {
  const f = e.target.files && e.target.files[0]; if (!f) return;
  try { const j = JSON.parse(await f.text()); if (j.app !== "scarce" || !j.obj) throw 0; let n = 0;
    for (const o of Object.values(j.obj)) { if (!o || !o.id || !o.k || !o.d) continue; const cur = OBJ[o.id]; if (!cur || JSON.stringify(cur.d) !== JSON.stringify(o.d) || !!cur.del !== !!o.del) { put(o.k, o.id, o.d, o.del); n++; } }
    closeSheet(); render(); toast(n ? "Restored " + n + " record" + (n === 1 ? "" : "s") : "Nothing to restore — everything matches"); }
  catch (x) { toast("That isn't a Scarce Woodwork backup file"); }
};

/* ---------- sync with the shop ---------- */
async function api(op, body, method) {
  const r = await fetch("/api/" + op, { method: method || (body ? "POST" : "GET"), headers: { "X-SW-Key": KEY, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error(j.message || j.error || "server"); e.status = r.status; e.code = j.error; throw e; } return j;
}
let syncing = false, syncErr = 0, lastTry = 0, lastSync = ls.get("lastSync", 0), removed = false, soonT = 0;
function soon(now) { clearTimeout(soonT); soonT = setTimeout(flush, now ? 50 : 700); setPill(); }
function applyRows(rows) {
  let changed = false;
  for (const r of rows) {
    const cur = OBJ[r.id];
    if (cur && (cur.u > r.u || (cur.u === r.u && cur.by >= r.by))) continue;   // ours is newer (or the same)
    OBJ[r.id] = { id: r.id, k: r.k, d: r.d, u: r.u, by: r.by, del: !!r.del }; changed = true;
  }
  return changed;
}
async function flush() {
  if (!KEY || syncing || removed) { setPill(); return; }
  if (navigator.onLine === false) { setPill(); return; }
  syncing = true; lastTry = Date.now(); setPill();
  try {
    for (const id of PQ.slice()) {
      const b = await idb.get(id);
      if (b) { const r = await fetch("/api/photo/" + id, { method: "PUT", headers: { "X-SW-Key": KEY, "Content-Type": "image/jpeg" }, body: b }); if (!r.ok && r.status !== 400) { const e = new Error("photo"); e.status = r.status; throw e; } }
      PQ = PQ.filter(x => x !== id); saveAll();
    }
    let more = true, changed = false, rounds = 0;
    while (more && rounds++ < 40) {
      const ids = [...Q].slice(0, 300), sent = {}; ids.forEach(id => { sent[id] = OBJ[id] && OBJ[id].u; });
      const r = await api("sync", { since: SINCE, changes: ids.map(id => OBJ[id]).filter(Boolean).map(o => ({ id: o.id, k: o.k, d: o.d, u: o.u, del: o.del })) });
      ids.forEach(id => { if (!OBJ[id] || OBJ[id].u === sent[id]) Q.delete(id); });
      if (applyRows(r.rows)) changed = true;
      if (r.rows.length) SINCE = Math.max(SINCE, r.rows[r.rows.length - 1].s);
      more = r.more || Q.size > 0; saveAll();
    }
    if (Date.now() - (ls.get("phonesAt", 0)) > 600000 || !PHONES.length) { const m = await api("me"); ME = m.me; PHONES = m.phones; ls.set("me", ME); ls.set("phones", PHONES); ls.set("phonesAt", Date.now()); }
    lastSync = Date.now(); ls.set("lastSync", lastSync); syncErr = 0;
    if (changed) renderMain();
  } catch (e) {
    syncErr++;
    if (e.status === 401 && e.code === "key") { removed = true; toast("This phone was removed from the shop"); }
  }
  syncing = false; setPill();
}
function setPill() {
  const p = $("#pill"); if (!p) return; const w = Q.size + PQ.length;
  let cls = "", txt = "Synced";
  if (!KEY) { cls = "off"; txt = "This phone only"; }
  else if (removed) { cls = "bad"; txt = "Removed"; }
  else if (navigator.onLine === false) { cls = "off"; txt = w ? w + " waiting" : "No signal"; }
  else if (w) { cls = "wait"; txt = syncing ? "Syncing…" : w + " waiting"; }
  else if (syncErr) { cls = "bad"; txt = "Can't sync"; }
  p.className = "pill " + cls; p.textContent = txt;
}

/* ---------- welcome: join the shop with a code ---------- */
function renderWelcome() {
  const code = (location.hash.match(/[#&]j=([A-Za-z0-9-]{8,9})/) || [])[1] || ls.get("joinCode", "");
  $("#app").innerHTML = `<div class="welcome"><span style="color:var(--sun)">${TREE}</span><h1>SCARCE</h1><div class="ww">WOODWORK</div>
   <div class="box"><div class="field"><label for="wName">Your name</label><input class="inp" id="wName" autocapitalize="words" autocomplete="given-name" placeholder="First name"></div>
    <div class="field"><label for="wCode">Invite code</label><input class="inp code" id="wCode" value="${esc(code)}" placeholder="ABCD-EFGH" autocapitalize="characters" autocomplete="off" maxlength="9"></div>
    <div class="err" id="wErr"></div><button class="btn sun" data-act="join" type="button">Join the shop</button>
    <p class="note" style="color:#cfd8d6;margin:12px 2px 0">Get a code from someone already in the shop: Settings → Add a phone.</p></div>
   <details class="box keybox" style="margin-top:12px"><summary>Have a private link instead?</summary><div class="field" style="margin-top:10px"><label for="wKey">Paste the whole link</label><input class="inp" id="wKey" placeholder="https://…/#k=…" autocomplete="off" autocapitalize="off"></div><button class="btn sun small" data-act="useKey" type="button">Sign in with this link</button></details>
   <button class="btn ghost" data-act="solo" type="button" style="max-width:380px;margin-top:10px">Look around first (this phone only)</button></div>`;
  setTimeout(() => { const n = $("#wName"); if (n && code) n.focus(); }, 200);
}
async function join() {
  const name = $("#wName").value.trim(), code = $("#wCode").value.toUpperCase().replace(/[^A-Z0-9]/g, ""), err = $("#wErr");
  if (!name) { err.textContent = "Add your name"; $("#wName").focus(); return; }
  if (code.length !== 8) { err.textContent = "The code has 8 letters and numbers"; $("#wCode").focus(); return; }
  err.textContent = "Joining…";
  try { const r = await fetch("/api/join", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, name }) }); const j = await r.json().catch(() => ({}));
    if (!r.ok) { err.textContent = j.message || "Couldn't join right now"; return; }
    setKey(j.key); ME = j.me; ls.set("me", ME); ls.set("joinCode", null); render(); flush(); toast("Welcome to the shop, " + name);
  } catch (e) { err.textContent = navigator.onLine === false ? "Joining needs a connection" : "Couldn't join right now. Try again."; }
}
function setKey(k) { KEY = k; ls.set("key", k); ls.set("solo", null); removed = false;
  /* iPhone Home Screen icons save the page address and don't share this browser's storage, so the key stays in the address */
  if (k && location.hash !== "#k=" + k) try { history.replaceState(null, "", location.pathname + "#k=" + k); } catch (e) {} const l = document.querySelector('link[rel="manifest"]'); if (l && k) l.href = "/manifest.webmanifest?v=" + APP_BUILD + "&k=" + encodeURIComponent(k); }

/* ---------- toast ---------- */
let toastT = 0;
function toast(msg, undo) {
  const t = $("#toast"), b = $("#toastBtn"); $("#toastTxt").textContent = msg; t.classList.add("on");
  b.classList.toggle("hide", !undo); b.onclick = () => { t.classList.remove("on"); if (undo) undo(); };
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), undo ? 6000 : 2600);
}

/* ---------- updates: the server says which build is current ---------- */
let liveLabel = "";
async function liveBuild() { const r = await fetch("/api/health?t=" + Date.now(), { cache: "no-store" }); if (!r.ok) throw new Error("server"); const j = await r.json(); liveLabel = j.label || ""; return j.build; }
const verName = l => l ? "version " + l : "the newest version";
async function applyUpdate(b) {
  saveAll(); ls.set("updTo", { b, at: Date.now() });
  try { const reg = await navigator.serviceWorker.getRegistration(); if (reg) await Promise.race([reg.update(), new Promise(r => setTimeout(r, 4000))]); } catch (e) {}
  try { const ks = await caches.keys(); await Promise.all(ks.filter(k => k !== "scarce-photos").map(k => caches.delete(k))); } catch (e) {}
  location.reload();
}
async function updCheck(btn) {
  if (navigator.onLine === false) { toast("Check for updates needs a connection"); return; }
  btn.disabled = true;
  try { const b = await liveBuild(); if (!b || b === APP_BUILD) toast("You have the latest version (" + APP_LABEL + ")"); else { toast("Updating to " + verName(liveLabel) + "…"); applyUpdate(b); } }
  catch (e) { toast("Could not check right now"); }
  btn.disabled = false;
}
let lastQuiet = 0;
async function quietUpdateCheck() {
  if (Date.now() - lastQuiet < 8000 || navigator.onLine === false) return; lastQuiet = Date.now();
  try { const b = await liveBuild();
    if (b && b !== APP_BUILD && ls.get("updSeen", "") !== b) { $("#updTxt").textContent = liveLabel ? "Version " + liveLabel + " is ready" : "A new version is ready"; $("#upd").classList.add("on");
      $("#updBtn").onclick = () => { ls.set("updSeen", b); $("#updBtn").textContent = "Updating…"; applyUpdate(b); }; } } catch (e) {}
}
function afterUpdate() { const u = ls.get("updTo", null); if (!u) return; if (u.b === APP_BUILD) { ls.set("updTo", null); setTimeout(() => toast("Updated to version " + APP_LABEL), 600); } else if (Date.now() - u.at < 120000 && !u.retried) { u.retried = true; ls.set("updTo", u); setTimeout(() => applyUpdate(u.b), 3000); } else ls.set("updTo", null); }

/* ---------- Report a problem: a short form, then a ready-to-send email ----------
   Gmail on iPhone drops line breaks when it sends, so each part starts with a marker (1) 2) •) and still reads in order. */
function reportInfo() {
  const ua = navigator.userAgent || "";
  const dev = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) ? "iPad" : /Android/.test(ua) ? (/Mobile/.test(ua) ? "Android phone" : "Android tablet") : /Mac/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : "Other";
  const ios = ua.match(/OS (\d+)[_.](\d+)/), and = ua.match(/Android ([\d.]+)/), os = ios && /iPhone|iPad/.test(ua) ? "iOS " + ios[1] + "." + ios[2] : and ? "Android " + and[1] : "";
  const inst = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone ? "home-screen app" : "browser";
  return ["Build: " + APP_BUILD + " (v" + APP_LABEL + ")", "Device: " + dev + (os ? " (" + os + ")" : ""), "Opened as: " + inst, "Screen: " + screen.width + "x" + screen.height + ", window " + innerWidth + "x" + innerHeight, "Page: " + TAB, "Online: " + (navigator.onLine === false ? "no" : "yes"),
    "Pieces / places / sales / supplies: " + items().length + " / " + locs().length + " / " + sales().length + " / " + sups().length, "Waiting to sync: " + (Q.size + PQ.length) + " · Last sync: " + (lastSync ? agoTxt(lastSync) : "never") + " · Phone: " + (ME ? ME.name : "not joined"), "Time: " + new Date().toString(), "Browser: " + ua].join("\n");
}
function reportUrl(what, expected) {
  const clean = v => String(v || "").trim().replace(/\s*[\r\n]+\s*/g, " / ").slice(0, 1000);
  const body = "1) What happened: " + clean(what) + "\n\n2) What I expected: " + clean(expected) + "\n\n— Details for the fix (please leave) —\n" + reportInfo().split("\n").map(l => "• " + l).join("\n");
  return "mailto:" + REPORT_TO + "?subject=" + encodeURIComponent("Scarce Woodwork problem (" + APP_BUILD + ")") + "&body=" + encodeURIComponent(body).replace(/%0A/g, "%0D%0A");
}
function reportSheet() {
  openSheet(`${head("Report a problem")}
   <div class="field"><label for="repWhat">What happened?</label><textarea class="inp" id="repWhat" maxlength="1000" placeholder="e.g. I marked a board as sold but it still shows at the market."></textarea></div>
   <div class="field"><label for="repExp">What did you expect?</label><textarea class="inp" id="repExp" maxlength="1000" style="min-height:64px" placeholder="e.g. It to disappear from the market."></textarea></div>
   <p class="note">Next, your email app opens with this filled in, plus your version and phone type. Just tap Send.</p>
   <button class="btn navy" data-act="sendReport" type="button">Write the email</button>`);
}


/* ---------- supplies: laser blanks and parts ----------
   How many you have is every change added up (starting count, used, got more), each kept as its own record,
   so two phones using blanks at the same time never undo each other. */
const sups = () => live("sup").sort((a, b) => a.name.localeCompare(b.name));
function supQty(id) { let n = 0; for (const o of Object.values(OBJ)) if (o.k === "adj" && !o.del && o.d.sup === id) n += num(o.d.n); return Math.round(n * 100) / 100; }
const supLow = x => supQty(x.id) <= Math.max(0, num(x.low));
function adjust(sup, n, why, item) { n = Math.round(num(n) * 100) / 100; if (!n) return; put("adj", "aj" + rid(), { sup, n, why: why || "", item: item || "", date: today(), by: ME ? ME.name : "" }); }
function lowBadge() { const b = $("#lowBadge"); if (!b) return; const n = sups().filter(supLow).length; b.textContent = n; b.classList.toggle("hide", !n); }
let SUPF = "all", SQS = "";
function supHTML() {
  const L = sups(); let val = 0; for (const x of L) val += Math.max(0, supQty(x.id)) * num(x.cost);
  const low = L.filter(supLow);
  if (!L.length) return `<div class="empty"><span style="color:var(--walnut2)">${TREE}</span><h2 class="serif">Your supplies</h2><p>Add your laser blanks and parts with how many you have. They count down as you make things, and tell you when to order more.</p>
    <div style="max-width:320px;margin:0 auto"><button class="btn navy" data-act="newSup" type="button">${IC.plus}Add your first supply</button></div></div>`;
  if (SUPF === "low" && !low.length) SUPF = "all";
  return `<div class="summary"><div><b>${L.length}</b><span>Supplies</span></div><div><b class="${low.length ? "neg" : ""}">${low.length}</b><span>To order</span></div><div><b>${fmk(val)}</b><span>On hand</span></div></div>
   ${low.length ? `<button class="btn order" data-act="orderList" type="button">${IC.list}Order list · ${low.length} running low</button>` : ""}
   <div class="toolbar"><div class="chips"><button class="chip ${SUPF === "all" ? "on" : ""}" data-act="supf" data-f="all" type="button">All<span class="n">${L.length}</span></button>${low.length ? `<button class="chip ${SUPF === "low" ? "on" : ""}" data-act="supf" data-f="low" type="button" style="--c:var(--red)"><span class="dot"></span>Running low<span class="n">${low.length}</span></button>` : ""}</div></div>
   ${L.length > 8 ? `<label class="search">${IC.search}<input id="sq" type="search" placeholder="Search supplies" value="${esc(SQS)}" autocomplete="off"></label>` : ""}
   <div id="supbody">${supBody()}</div>`;
}
function supBody() {
  const q = SQS.trim().toLowerCase(); let L = sups(); if (SUPF === "low") L = L.filter(supLow);
  if (q) L = L.filter(x => [x.name, x.from, x.notes].join(" ").toLowerCase().includes(q));
  L.sort((a, b) => (supLow(b) - supLow(a)) || a.name.localeCompare(b.name));
  if (!L.length) return `<div class="empty"><p>No supplies match.</p></div>`;
  return `<div class="list">${L.map(x => { const n = supQty(x.id), lo = supLow(x);
    return `<div class="li suprow ${lo ? "low" : ""}"><button class="supopen" data-act="sup" data-id="${x.id}" type="button"><div class="th">${phImg(x.photo, true)}</div><div class="mid"><b>${esc(x.name)}</b><span>${lo ? `<em class="lowtag">${n <= 0 ? "Out" : "Order more"}</em> ` : ""}${[x.from, num(x.cost) ? fm(x.cost) + " each" : ""].filter(Boolean).map(esc).join(" · ")}</span></div></button>
     <div class="qtyctl"><button class="qb" data-act="supUse" data-id="${x.id}" type="button" aria-label="Used one">${IC.minus}</button><div class="qn"><b>${n}</b><span>${esc(x.unit || "left")}</span></div><button class="qb plus" data-act="supAdd" data-id="${x.id}" type="button" aria-label="Got one more">${IC.plus}</button></div></div>`; }).join("")}</div>
   <p class="note" style="text-align:center;margin-top:12px">Tap − when you use one. Tap a supply to use or add several, or reorder.</p>`;
}
function supSheet(id) {
  const x = get(id); if (!x) return; const n = supQty(id), lo = supLow(x);
  const hist = Object.values(OBJ).filter(o => o.k === "adj" && !o.del && o.d.sup === id).sort((a, b) => b.u - a.u).slice(0, 8);
  openSheet(`${head("")}
   ${x.photo ? `<div class="hero" style="aspect-ratio:16/9" data-act="full" data-ph="${esc(x.photo)}">${phImg(x.photo)}</div>` : ""}
   <h2 class="dname">${esc(x.name)}</h2>
   <div class="tags">${lo ? `<span class="tag" style="--c:var(--red)"><span class="dot"></span>${n <= 0 ? "Out" : "Time to order"}</span>` : `<span class="tag" style="--c:var(--green)"><span class="dot"></span>Plenty</span>`}${x.from ? `<span class="tag">From ${esc(x.from)}</span>` : ""}</div>
   <div class="stats"><div><b class="${lo ? "neg" : ""}">${n}</b><span>${esc(x.unit || "On hand")}</span></div><div><b>${num(x.low)}</b><span>Order at</span></div><div><b>${num(x.cost) ? fm(x.cost) : "—"}</b><span>Each</span></div><div><b>${fmk(Math.max(0, n) * num(x.cost))}</b><span>Value</span></div></div>
   <div class="stack"><div class="btns"><button class="btn move" data-act="supUseSome" data-id="${id}" type="button">${IC.minus}Used some</button><button class="btn sold" style="min-height:56px;font-size:17px" data-act="supGot" data-id="${id}" type="button">${IC.plus}Got more</button></div>
    ${x.link ? `<a class="btn again" href="${esc(x.link)}" target="_blank" rel="noopener">${IC.link}Order again${x.from ? " from " + esc(x.from) : ""}</a>` : ""}
    <button class="btn edit" data-act="editSup" data-id="${id}" type="button">${IC.edit}Edit</button></div>
   ${x.notes ? `<p class="meta"><em>${esc(x.notes)}</em></p>` : ""}${x.lastOrder ? `<p class="meta">Last ordered ${niceDate(x.lastOrder)}</p>` : ""}
   ${hist.length ? `<div class="rule">History</div><div class="list">${hist.map(o => `<div class="li"><div class="mid"><b>${esc(o.d.why || (o.d.n > 0 ? "Added" : "Used"))}</b><span>${niceDate(o.d.date)}${o.d.by ? " · " + esc(o.d.by) : ""}</span></div><div class="end"><b style="color:var(--${o.d.n > 0 ? "green" : "ink2"})">${o.d.n > 0 ? "+" : "−"}${Math.abs(num(o.d.n))}</b></div></div>`).join("")}</div>` : ""}`);
}
function supCountSheet(id, got) {
  const x = get(id); if (!x) return;
  openSheet(`${head(got ? "Got more" : "Used some")}
   <div class="field" style="text-align:center"><span class="lbl">${got ? "How many came in?" : "How many did you use?"}</span><div style="display:flex;justify-content:center">${stepper("cN", got ? Math.max(1, num(x.pack) || 1) : 1, 1, got ? 9999 : Math.max(1, supQty(id)))}</div></div>
   ${got ? `<div class="two"><div class="field"><label for="gCost">Cost each</label><div class="money"><input class="inp" id="gCost" inputmode="decimal" value="${num(x.cost) || ""}" placeholder="0"></div></div><div class="field"><label for="gFrom">Ordered from</label><input class="inp" id="gFrom" value="${esc(x.from || "")}" autocapitalize="words"></div></div>`
     : `<div class="field"><label for="uWhy">For what? <span class="opt">optional</span></label><input class="inp" id="uWhy" placeholder="e.g. Christmas ornaments" autocapitalize="sentences"></div>`}
   <button class="btn ${got ? "sold" : "navy"}" data-act="supCountSave" data-id="${id}" data-got="${got ? 1 : ""}" type="button">${IC.check}${got ? "Add to supplies" : "Take off supplies"}</button>`, s => {
    s.querySelector(".step b").textContent = s.querySelector(".step b").textContent;
    s._save = () => { const k = +s.querySelector("#cN").textContent;
      if (got) { adjust(id, k, "Got more"); put("sup", id, Object.assign(raw(id), { cost: num(s.querySelector("#gCost").value), from: s.querySelector("#gFrom").value.trim().slice(0, 60), lastOrder: today(), pack: k })); toast(`Added ${k} · now ${supQty(id)}`); }
      else { adjust(id, -k, s.querySelector("#uWhy").value.trim().slice(0, 60) || "Used"); const lo = supLow(get(id)); toast(lo ? `${supQty(id)} left — time to order more` : `${supQty(id)} left`); }
      closeSheet(); renderMain(); };
  });
}
function supForm(id) {
  const x = id ? get(id) : null, f = { photo: x ? x.photo || "" : "" };
  const froms = [...new Set(sups().map(y => y.from).filter(Boolean))].sort();
  openSheet(`${head(x ? "Edit supply" : "New supply")}
   <div class="field"><label for="uName">Name</label><input class="inp" id="uName" value="${esc(x ? x.name : "")}" placeholder="e.g. 3 inch round basswood blanks" autocapitalize="sentences" autocomplete="off"></div>
   <div class="two"><div class="field"><label for="uQty">${x ? "Count now" : "How many you have"}</label><input class="inp" id="uQty" inputmode="decimal" value="${x ? supQty(id) : ""}" placeholder="0" style="font-family:var(--serif);font-size:21px;font-weight:600"></div>
    <div class="field"><label for="uUnit">Counted as</label><input class="inp" id="uUnit" value="${esc(x ? x.unit || "" : "")}" placeholder="blanks, sheets…" autocomplete="off"></div></div>
   <div class="two"><div class="field"><label for="uLow">Order more at</label><input class="inp" id="uLow" inputmode="decimal" value="${x ? num(x.low) : ""}" placeholder="e.g. 5"></div>
    <div class="field"><label for="uCost">Cost each</label><div class="money"><input class="inp" id="uCost" inputmode="decimal" value="${x && num(x.cost) ? num(x.cost) : ""}" placeholder="0"></div></div></div>
   <p class="note" style="margin:-6px 2px 12px">Bought a pack? Cost each = pack price ÷ how many in it.</p>
   <div class="field"><label for="uFrom">Ordered from</label><input class="inp" id="uFrom" list="fromList" value="${esc(x ? x.from || "" : "")}" placeholder="e.g. Amazon, xTool, Lee Valley" autocapitalize="words" autocomplete="off"><datalist id="fromList">${froms.map(n => `<option value="${esc(n)}">`).join("")}</datalist></div>
   <div class="field"><label for="uLink">Link to reorder <span class="opt">optional</span></label><input class="inp" id="uLink" type="url" inputmode="url" value="${esc(x ? x.link || "" : "")}" placeholder="Paste the product page" autocomplete="off"></div>
   <details class="more"${f.photo || (x && x.notes) ? " open" : ""}><summary>Photo and notes</summary>
    <div class="photo-pick ${f.photo ? "has" : ""}" id="pp" style="aspect-ratio:16/9">${f.photo ? `<img data-ph="${esc(f.photo)}" alt="">` : `<div class="ph-empty">${IC.cam}Tap to take a photo</div>`}</div>
    <div class="btns" style="margin-bottom:14px"><button class="btn edit small" data-act="snap" type="button">${IC.cam}Camera</button><button class="btn edit small" data-act="lib" type="button">${IC.img}From photos</button></div>
    <div class="field"><label for="uNotes">Notes</label><textarea class="inp" id="uNotes" placeholder="Size, thickness, settings…">${esc(x ? x.notes || "" : "")}</textarea></div></details>
   <div class="sticky"><button class="btn navy" data-act="saveSup" type="button">${IC.check}${x ? "Save changes" : "Add supply"}</button>${x ? `<button class="btn danger" data-act="delSup" type="button">Delete this supply</button>` : ""}</div>`, s => {
    if (!x) setTimeout(() => s.querySelector("#uName").focus(), 300);
    const setPhoto = async file => { const pp = s.querySelector("#pp"); try { f.photo = await makePhoto(file); pp.className = "photo-pick has"; pp.innerHTML = `<img src="${URLS[f.photo]}" alt="">`; } catch (e) { toast("Couldn't read that photo"); } };
    s._photo = lib => pickPhoto(lib, setPhoto); s.querySelector("#pp").onclick = () => s._photo(false);
    s._save = () => { const name = s.querySelector("#uName").value.trim().slice(0, 80); if (!name) { s.querySelector("#uName").focus(); toast("Give it a name"); return; }
      let link = s.querySelector("#uLink").value.trim().slice(0, 500); if (link && !/^https?:\/\//i.test(link)) link = "https://" + link;
      const nid = id || "su" + rid();
      put("sup", nid, Object.assign(id ? raw(id) : {}, { name, unit: s.querySelector("#uUnit").value.trim().slice(0, 20), low: num(s.querySelector("#uLow").value), cost: num(s.querySelector("#uCost").value), from: s.querySelector("#uFrom").value.trim().slice(0, 60), link, notes: s.querySelector("#uNotes").value.trim().slice(0, 400), photo: f.photo }));
      const want = num(s.querySelector("#uQty").value), have = id ? supQty(id) : 0;
      if (want !== have) adjust(nid, want - have, id ? "Counted" : "Starting count");
      closeSheet(); renderMain(); toast(id ? "Saved" : "Supply added"); };
    s._del = btn => { if (!btn.dataset.sure) { btn.dataset.sure = 1; btn.textContent = "Tap again to delete"; return; } const d = OBJ[id].d; put("sup", id, d, true); closeSheet(); renderMain(); toast("Supply deleted", () => { put("sup", id, d); renderMain(); }); };
  });
}
function orderSheet() {
  const low = sups().filter(supLow), by = {};
  for (const x of low) (by[x.from || "Somewhere else"] = by[x.from || "Somewhere else"] || []).push(x);
  const text = Object.entries(by).map(([f, L]) => f + ":\n" + L.map(x => `- ${x.name} (${supQty(x.id)} left${x.link ? ", " + x.link : ""})`).join("\n")).join("\n\n");
  openSheet(`${head("Order list")}
   ${Object.entries(by).map(([f, L]) => `<div class="rule" style="margin-top:6px">${esc(f)}</div><div class="list">${L.map(x => `<div class="li"><div class="th">${phImg(x.photo, true)}</div><div class="mid"><b>${esc(x.name)}</b><span>${supQty(x.id)} left · order at ${num(x.low)}${num(x.cost) ? " · " + fm(x.cost) + " each" : ""}</span></div>${x.link ? `<a class="btn sun small" style="width:auto" href="${esc(x.link)}" target="_blank" rel="noopener">Order</a>` : ""}</div>`).join("")}</div>`).join("")}
   <button class="btn navy" style="margin-top:16px" data-act="shareOrder" type="button" data-text="${esc(text)}">${IC.share}Send this list</button>`);
}
function csvSups() {
  const r = [["Supply", "On hand", "Counted as", "Order more at", "Cost each", "Value", "Ordered from", "Link", "Last ordered", "Notes"]];
  for (const x of sups()) { const n = supQty(x.id); r.push([x.name, n, x.unit || "", num(x.low), num(x.cost).toFixed(2), (Math.max(0, n) * num(x.cost)).toFixed(2), x.from || "", x.link || "", x.lastOrder || "", x.notes || ""]); }
  download("Scarce Woodwork supplies " + today() + ".csv", csv(r), "text/csv");
}

/* ---------- taps ---------- */
const ACT = {
  close: () => closeSheet(),
  tab: el => { TAB = el.dataset.t; ls.set("tab", TAB); SHOWALL = false; $$(".tab").forEach(t => t.classList.toggle("on", t === el)); renderMain(); scrollTo(0, 0); },
  filter: el => { FILTER = el.dataset.f; ls.set("filter", FILTER); renderMain(); },
  item: el => itemSheet(el.dataset.id),
  add: () => addSheet(),
  new: () => formSheet("new"),
  againList: () => againSheet(),
  again1: el => { const i = get(el.dataset.id); formSheet("again", null, Object.assign({}, i, { qty: 1, notes: "" })); },
  edit: el => formSheet("edit", el.dataset.id),
  sold: el => soldSheet(el.dataset.id),
  move: el => moveSheet(el.dataset.id),
  snap: () => CUR && CUR.s._photo && CUR.s._photo(false),
  lib: () => CUR && CUR.s._photo && CUR.s._photo(true),
  save: () => CUR && CUR.s._save && CUR.s._save(),
  del: el => CUR && CUR.s._del && CUR.s._del(el),
  confirmSold: el => CUR && CUR.s._confirm && CUR.s._confirm(el),
  step: el => { const box = el.closest(".step"), b = box.querySelector("b"); let v = +b.textContent + +el.dataset.d; v = Math.max(+box.dataset.min, Math.min(+box.dataset.max || 999, v)); b.textContent = v; if (CUR && CUR.s._upd) CUR.s._upd(); },
  customSale: () => saleSheet(null),
  newSup: () => supForm(null),
  sup: el => supSheet(el.dataset.id),
  editSup: el => supForm(el.dataset.id),
  saveSup: () => CUR && CUR.s._save && CUR.s._save(),
  delSup: el => CUR && CUR.s._del && CUR.s._del(el),
  supf: el => { SUPF = el.dataset.f; renderMain(); },
  supUse: el => { const id = el.dataset.id; if (supQty(id) <= 0) { toast("None left to use"); return; } adjust(id, -1, "Used"); renderMain(); const x = get(id); toast(supLow(x) ? `${supQty(id)} left — time to order more` : `${supQty(id)} left`, () => { adjust(id, 1, "Undo"); renderMain(); }); },
  supAdd: el => { const id = el.dataset.id; adjust(id, 1, "Added"); renderMain(); toast(`${supQty(id)} on hand`, () => { adjust(id, -1, "Undo"); renderMain(); }); },
  supUseSome: el => supCountSheet(el.dataset.id, false),
  supGot: el => supCountSheet(el.dataset.id, true),
  supCountSave: () => CUR && CUR.s._save && CUR.s._save(),
  orderList: () => orderSheet(),
  shareOrder: el => { const t = "Scarce Woodwork order list\n\n" + el.dataset.text; if (navigator.share) navigator.share({ title: "Order list", text: t }).catch(() => {}); else if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => toast("List copied"), () => {}); },
  sale: el => saleSheet(el.dataset.id),
  saveSale: () => CUR && CUR.s._save && CUR.s._save(),
  unsell: () => CUR && CUR.s._unsell && CUR.s._unsell(),
  delSale: el => CUR && CUR.s._del && CUR.s._del(el),
  per: el => { PER.mode = el.dataset.m; const n = new Date(); if (PER.mode !== "all") { PER.y = n.getFullYear(); PER.m = n.getMonth(); } SHOWALL = false; renderMain(); },
  perstep: el => { const d = +el.dataset.d; if (PER.mode === "year") PER.y += d; else { const x = new Date(PER.y, PER.m + d, 1); PER.y = x.getFullYear(); PER.m = x.getMonth(); } SHOWALL = false; renderMain(); },
  showall: () => { SHOWALL = true; renderMain(); },
  place: el => placeSheet(el.dataset.id || null),
  savePlace: () => CUR && CUR.s._save && CUR.s._save(),
  delPlace: el => CUR && CUR.s._del && CUR.s._del(el),
  settings: () => settingsSheet(),
  invite: () => inviteSheet(),
  shareInvite: el => { const link = el.dataset.link, text = "Join Scarce Woodwork on your phone: " + link;
    if (navigator.share) navigator.share({ title: "Scarce Woodwork", text: "Join Scarce Woodwork on your phone", url: link }).catch(() => {});
    else if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => toast("Link copied — paste it in a text"), () => toast(link)); else toast(link); },
  rmPhone: async el => { if (!el.dataset.sure) { el.dataset.sure = 1; el.textContent = "Sure?"; return; } try { const j = await api("remove-phone", { id: el.dataset.id }); PHONES = j.phones; ls.set("phones", PHONES); settingsSheet(true); toast("Phone removed"); } catch (e) { toast(e.message || "Couldn't remove it right now"); } },
  rename: () => renameSheet(),
  saveName: async () => { const n = $("#rn").value.trim().slice(0, 30); if (!n) return; try { await api("rename", { name: n }); ME.name = n; ls.set("me", ME); ls.set("phonesAt", 0); closeSheet(); toast("Saved"); flush(); } catch (e) { toast(navigator.onLine === false ? "Renaming needs a connection" : "Couldn't save right now"); } },
  saveGoal: () => { put("set", "settings", Object.assign(raw("settings"), { goal: num($("#goal").value) })); toast("Goal saved"); renderMain(); },
  saveTime: () => { put("set", "settings", Object.assign(raw("settings"), { time: { on: $("#tOn").checked, rate: num($("#tRate").value) } })); toast($("#tOn").checked && num($("#tRate").value) ? "Your time now counts in the cost" : "Saved"); renderMain(); },
  csvSups: () => csvSups(),
  csvSales: () => csvSales(), csvItems: () => csvItems(), backup: () => backup(),
  restore: () => { $("#restoreIn").value = ""; $("#restoreIn").click(); },
  updCheck: el => updCheck(el),
  report: () => reportSheet(),
  sendReport: () => { location.href = reportUrl($("#repWhat").value, $("#repExp").value); setTimeout(() => toast("If no email opened, write to " + REPORT_TO), 1200); },
  pill: () => { const w = Q.size + PQ.length; if (!KEY) { settingsSheet(); return; } flush(); toast(navigator.onLine === false ? "No signal — changes will sync when you're back online" : w ? "Sending " + w + " change" + (w === 1 ? "" : "s") + "…" : "Everything is synced" + (lastSync ? " (" + agoTxt(lastSync) + ")" : "")); },
  join: () => join(),
  useKey: () => { const m = $("#wKey").value.trim().match(/k=([A-Za-z0-9_-]{16,128})/) || $("#wKey").value.trim().match(/^([A-Za-z0-9_-]{20,128})$/);
    if (!m) { $("#wErr").textContent = "That doesn't look like a Scarce Woodwork link"; return; } setKey(m[1]); ME = null; ls.set("phonesAt", 0); render(); flush(); toast("Signed in"); },
  joinNow: () => { closeSheet(); ls.set("solo", null); render(); },
  solo: () => { ls.set("solo", true); render(); },
  full: el => { const id = el.dataset.ph; if (!id) return; const d = document.createElement("div"); d.className = "photo-full"; d.innerHTML = `<img alt="">`; d.onclick = () => d.remove(); document.body.append(d); photoSrc(id).then(src => { d.querySelector("img").src = src; }); }
};
document.addEventListener("click", e => { const el = e.target.closest("[data-act]"); if (!el || el.disabled) return; const f = ACT[el.dataset.act]; if (f) { e.preventDefault(); f(el, e); } });
document.addEventListener("input", e => { if (e.target.id === "q") { QS = e.target.value; $("#stockbody").innerHTML = stockBody(); hydrate($("#stockbody")); } if (e.target.id === "sq") { SQS = e.target.value; $("#supbody").innerHTML = supBody(); hydrate($("#supbody")); } });
document.addEventListener("keydown", e => { if (e.key === "Escape") { const f = $(".photo-full"); if (f) f.remove(); else closeSheet(); } if (e.key === "Enter" && e.target.id === "wCode") join(); });
$("#camIn").onchange = $("#libIn").onchange = e => { const f = e.target.files && e.target.files[0]; if (f && photoCb) photoCb(f); };

/* ---------- boot ---------- */
(() => {
  const m = location.hash.match(/[#&]k=([A-Za-z0-9_-]{16,128})/);
  if (m) setKey(m[1]);
  const j = location.hash.match(/[#&]j=([A-Za-z0-9-]{8,9})/); if (j && !KEY) ls.set("joinCode", j[1].replace("-", ""));
  if (KEY) setKey(KEY);
  render(); afterUpdate();
  if (KEY) flush();
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { flush(); quietUpdateCheck(); } });
  addEventListener("online", () => { flush(); quietUpdateCheck(); }); addEventListener("offline", setPill);
  setInterval(() => { if (document.visibilityState === "visible" && KEY && (!syncErr || Date.now() - lastTry > 60000)) flush(); }, 10000);
  setTimeout(quietUpdateCheck, 2500);
  if ("serviceWorker" in navigator && (location.protocol === "https:" || /^(localhost|127\.0\.0\.1)$/.test(location.hostname))) { navigator.serviceWorker.register("/sw.js").catch(() => {}); navigator.serviceWorker.addEventListener("controllerchange", () => quietUpdateCheck()); }
  window.__scarce = { OBJ: () => OBJ, Q: () => Q, PQ: () => PQ, put, get, setLeft, items, locs, sales, sups, supQty, flush, render, renderMain, saleTotals, profitEach, margin, liveBuild, quietUpdateCheck, reportInfo, reportUrl, setKey, state: () => ({ KEY, ME, SINCE, syncErr, removed, lastSync }) };
})();
