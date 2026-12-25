# usage: apply.py <source dir>   exact-once replacements; same set for the test line (2.2) and the live line (2.1)
import sys, os
S = sys.argv[1]
def edit(f, pairs):
    p = os.path.join(S, f); t = open(p, encoding='utf8').read()
    for a, b in pairs:
        assert t.count(a) == 1, (f, t.count(a), a[:90]); t = t.replace(a, b)
    open(p, 'w', encoding='utf8').write(t)
wl = 'showWl' in open(os.path.join(S, 'src/app.js'), encoding='utf8').read()
edit('src/app.css', [
 ('--ink3:#86918F;', '--ink3:#5A6664;'), ('--green:#2E8A57;', '--green:#217044;'), ('--amber:#C98A16;', '--amber:#865800;--amberfill:#C98A16;'), ('--red:#B4443A;', '--red:#A93D34;'),
 ('--ink3:#82918F;', '--ink3:#93A19F;'), ('--amber:#E6AE3D;', '--amber:#E6AE3D;--amberfill:#E6AE3D;'), ('--red:#E06B5F;', '--red:#EC8579;'),
 (' --safe-b:env(safe-area-inset-bottom,0px);', ' --safe-l:env(safe-area-inset-left,0px);--safe-r:env(safe-area-inset-right,0px);\n --safe-b:env(safe-area-inset-bottom,0px);'),
 ('.lseg button.on.engrave{background:var(--amber);', '.lseg button.on.engrave{background:var(--amberfill);'), ('border-left:5px solid var(--amber)}', 'border-left:5px solid var(--amberfill)}'),
 ('padding:calc(10px + var(--safe-t)) 16px 12px;}', 'padding:calc(10px + var(--safe-t)) calc(16px + var(--safe-r)) 12px calc(16px + var(--safe-l));}'),
 ('padding:calc(var(--toph,72px) + 16px) 16px 16px}', 'padding:calc(var(--toph,72px) + 16px) calc(16px + var(--safe-r)) 16px calc(16px + var(--safe-l))}'),
 ('.toast{position:fixed;left:50%;top:calc(var(--toph,72px) + 10px);transform:translate(-50%,-14px);', '.toast{position:fixed;left:calc(12px + var(--safe-l));right:calc(12px + var(--safe-r));width:fit-content;margin:0 auto;top:var(--toastt,8px);transform:translateY(-14px);'),
 ('padding:12px 14px 12px 18px;border-radius:16px;box-shadow:var(--shadow2);font-weight:700;display:flex;', 'padding:8px 8px 8px 16px;min-height:60px;font-size:15px;line-height:1.3;border-radius:16px;box-shadow:var(--shadow2);font-weight:700;display:flex;'),
 ('max-width:calc(100vw - 32px);pointer-events:none}', 'max-width:520px;pointer-events:none}'),
 ('.toast.on{opacity:1;transform:translate(-50%,0);pointer-events:auto}', '.toast.on{opacity:1;transform:none}\n.toast.on button{pointer-events:auto}\n.toast span{padding-right:8px;overflow-wrap:anywhere;overflow:hidden;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical}'),
 ('padding:8px 14px;border-radius:11px;min-height:40px}', 'padding:8px 14px;border-radius:11px;min-height:44px;flex:none}'),
 ('body.mkt .toast{top:auto;bottom:calc(24px + var(--safe-b));transform:translate(-50%,14px)}body.mkt .toast.on{transform:translate(-50%,0)}', 'body.mkt .toast:not(.insheet){top:auto;bottom:calc(24px + var(--safe-b));transform:translateY(14px)}body.mkt .toast.on:not(.insheet){transform:none}'),
 ('padding:calc(12px + var(--safe-t)) 14px calc(20px + var(--safe-b))}', 'padding:calc(12px + var(--safe-t)) calc(14px + var(--safe-r)) calc(20px + var(--safe-b)) calc(14px + var(--safe-l))}'),
 ('.segn.hot{background:var(--red);color:#fff}', '.segn.hot{background:var(--red);color:#fff}\n@media (prefers-color-scheme:dark){:root:not(.light) .segn.hot,:root:not(.light) .tab .badge{color:#2A0E0B}:root:not(.light) .chip.on{background:var(--sun);border-color:var(--sun);color:var(--navy)}:root:not(.light) .chip.on .n{background:rgba(14,48,64,.14);color:var(--navy)}}'),
])
with open(os.path.join(S, 'src/app.css'), 'a', encoding='utf8') as f: f.write('''/* ---------- layout check, Dec 25 2026 (tests/layout) ---------- */
/* photos fill their card, and cards in a row line up from the top */
.card,.mtile{padding:0}
.mtile{display:flex;flex-direction:column;align-items:stretch;justify-content:flex-start}
.mtile .mt b,.dname,.shead h2,.lbrief .mid,.lophead b,.lnotes,.meta,.note,.rule,.lmode,.big .lab{overflow-wrap:anywhere;min-width:0}
.card .nm{overflow-wrap:anywhere}
.card .row{flex-wrap:wrap}
.card .where{display:block}.card .where .dot{display:inline-block;margin-right:5px}
.rule:after{min-width:24px}
/* equal columns that never push past the edge; fitNums() makes long numbers smaller */
.summary,.mtot,.big .row{grid-template-columns:repeat(3,minmax(0,1fr))}
.big .row{grid-template-columns:minmax(0,1.2fr) minmax(0,1fr)}
.stats,.big .subs{grid-template-columns:repeat(4,minmax(0,1fr))}
.stats span,.big .subs span{display:block;overflow-wrap:anywhere}
.stats>div{padding-left:3px;padding-right:3px}
.summary b,.stats b,.mtot b,.big .amt,.big .pro,.big .subs b{white-space:nowrap}
.two,.btns{grid-template-columns:repeat(2,minmax(0,1fr))}
.two{align-items:end}
.stack,.bigchoice{grid-template-columns:minmax(0,1fr)}
.btn{overflow-wrap:anywhere;min-width:0}
.two>*,.inp,.search input{min-width:0}
.two .step{width:100%}.two .step button{flex:1;width:auto;min-width:0;padding:0}.two .step b{min-width:36px}
.step button{height:49px}
.inp:placeholder-shown,.search input:placeholder-shown{text-overflow:ellipsis}
/* long place names stay on the page */
.pick .chip{max-width:100%;white-space:normal;text-align:left;overflow-wrap:anywhere;padding-top:6px;padding-bottom:6px;border-radius:22px}
.tag{max-width:100%;overflow-wrap:anywhere}
/* a supply's name keeps its room: the - and + move to their own line when it's tight */
.suprow{flex-wrap:wrap;justify-content:flex-end;row-gap:0}
.supopen{flex:1 1 168px}
.qn{max-width:92px;overflow-wrap:anywhere}
/* everything you tap is at least 44 px */
.chip,.seg button{min-height:44px}
.pill{position:relative}
.pill:after{content:"";position:absolute;inset:-7px 0}
.sw{width:44px;height:44px}
.more summary{min-height:44px}
.welcome .keybox summary{display:flex;align-items:center;min-height:44px;margin:-10px 0}
.mask,.more label:has(input[type=checkbox]){min-height:44px}
.tb{width:104px;height:104px}   /* the x has a 44 px tap area that must stop short of the middle: tapping the photo makes it the main one */
.tb .rm{width:26px;height:26px}
.tb .rm:after{content:"";position:absolute;inset:-2px -2px -17px -17px}
.barin{grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto minmax(0,1fr) minmax(0,1fr)}
.tab{padding:0}
@media (max-width:380px){
 .btns .btn{padding:0 8px;gap:7px;font-size:16px}.btns .btn.small{font-size:14.5px}.btns .btn svg{width:20px;height:20px}
 .shead h2{font-size:22px}
 .btn.small{padding:0 12px}
}
/* over the navy header a message is cream, so its edges show */
.toast:not(.insheet){background:#FFFCF7;color:#0E3040}
body.mkt .toast:not(.insheet){background:#0E3040;color:#F6EFE4}
@media (prefers-color-scheme:dark){:root:not(.light) body.mkt .toast:not(.insheet){background:#F3EBDD;color:#0E3040}}
.mtot{column-gap:10px}
/* the whole photo shows, also on a computer or a phone held sideways */
.photo-full img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.empty .btn svg{width:22px;height:22px;margin:0}
.btn.navy+.btn.danger{margin-top:8px}
/* phone held sideways: Save sits at the end of the form instead of covering half of it */
@media (max-height:480px){.sticky{position:static}}
@media (max-width:340px){.barin{gap:2px;padding:8px 6px}.tab{font-size:11px}.shead{gap:6px}.shead h2{font-size:20px}.two>.field>label{letter-spacing:.02em;font-size:12px}.inp[type=date]{padding:0 8px;font-size:15px;letter-spacing:-.02em}}
''' + ('.wl{padding-left:calc(18px + var(--safe-l));padding-right:calc(18px + var(--safe-r))}\n' if wl else ''))
js = [
 ('document.documentElement.style.setProperty("--toph", t.offsetHeight + "px"); }', 'document.documentElement.style.setProperty("--toph", t.offsetHeight + "px"); placeToast(); }'),
 # millions
 ('const fmk = n => Math.abs(n) >= 10000 ?', 'const fmk = n => Math.abs(n) >= 999950 ? (n < 0 ? "−$" : "$") + (Math.abs(n) / 1e6).toFixed(1).replace(/\\.0$/, "") + "M" : Math.abs(n) >= 10000 ?'),
 # header height follows every change, not just a resize
 ('addEventListener("resize", () => fitTop());', '''const topRO = window.ResizeObserver ? new ResizeObserver(() => fitTop()) : null;
addEventListener("resize", () => { fitTop(); fitNums(); });
/* long numbers get smaller until they fit their box */
function fitNums(root) {
  const fit = L => { L.forEach(b => b.style.fontSize = ""); if (!L.length || !L[0].clientWidth) return;   // one size for the whole row
    let s = parseFloat(getComputedStyle(L[0]).fontSize); while (s > 11 && L.some(b => b.scrollWidth > b.clientWidth)) { s -= 1; L.forEach(b => b.style.fontSize = s + "px"); } };
  const R = root || document; R.querySelectorAll(".summary,.stats,.mtot,.big .subs").forEach(x => fit([...x.querySelectorAll("b")])); R.querySelectorAll(".big .amt,.big .pro").forEach(b => fit([b]));
}
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitNums());'''),
 ('renderMain(); setPill(); fitTop();\n}', 'renderMain(); setPill(); fitTop(); if (topRO) { topRO.disconnect(); topRO.observe($(".top"), { box: "border-box" }); }\n}'),
 ('hydrate(m); lowBadge(); ordBadge();\n}', 'hydrate(m); fitNums(m); lowBadge(); ordBadge();\n}'),
 ('hydrate(s); if (mount) mount(s); swipeClose(s); return s;', 'hydrate(s); if (mount) mount(s); fitNums(s); swipeClose(s); return s;'),
 ('  hydrate(el);\n  el.onclick = e => {\n    if (e.target.closest("[data-mclose]"))', '  hydrate(el); fitNums(el);\n  el.onclick = e => {\n    if (e.target.closest("[data-mclose]"))'),
 ('$("#toastTxt").textContent = msg; t.classList.add("on");\n  b.classList.toggle("hide", !undo);', '$("#toastTxt").textContent = msg; b.classList.toggle("hide", !undo); placeToast(); t.classList.add("on");\n '),
 ('let toastT = 0;\n', '''let toastT = 0;
/* messages sit over the header (or a panel's title), where they cover no buttons, and taps go through them */
function placeToast() {
  const t = $("#toast"), r = document.documentElement.style, top = $(".topin"), up = $("#upd"), sheet = CUR && CUR.s; t.classList.toggle("insheet", !!sheet); t.style.maxWidth = "";
  if (sheet) { const h = sheet.getBoundingClientRect().height, y = innerWidth >= 700 ? (innerHeight - h) / 2 : innerHeight - h; r.setProperty("--toastt", Math.round(y + (innerWidth >= 700 ? 4 : 18)) + "px"); t.style.maxWidth = Math.min(420, Math.min(innerWidth, 560) - 136) + "px"; return; }
  const b = up.classList.contains("on") ? up.getBoundingClientRect().bottom + 8 : top ? top.getBoundingClientRect().top - 2 : 12; r.setProperty("--toastt", Math.round(b) + "px");
}
'''),
 ('CUR = { s, scrim }; document.body.style.overflow = "hidden";', 'CUR = { s, scrim }; if ($("#toast").classList.contains("on")) setTimeout(placeToast, 0); document.body.style.overflow = "hidden";'),
 ('const { s, scrim } = CUR; CUR = null; document.body.style.overflow = "";', 'const { s, scrim } = CUR; CUR = null; document.body.style.overflow = ""; if (!instant) placeToast();'),
 ('piece${n === 1 ? "" : "s"} go back to the shop', 'piece${n === 1 ? " goes" : "s go"} back to the shop'),
 ('Undo sale — put it back in stock', 'Undo sale, back in stock'),
]
edit('src/app.js', js)
