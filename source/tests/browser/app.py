# Browser tests for Scarce Woodwork, against the real site Worker running locally (tests/browser/serve.mjs).
# Two phones (separate browser contexts): the main phone and a phone that joins with an invite code.
# python3 tests/browser/app.py [base_url] [width]
import sys, os, re, time, json
from playwright.sync_api import sync_playwright
import no_news
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8787'
W = int(sys.argv[2]) if len(sys.argv) > 2 else 390
H = 844 if W < 600 else 860
KEY = 'k_main_test_1234567890abcdef'
IMG = os.path.join(os.path.dirname(__file__), 'img')
SHOTS = os.environ.get('SHOTS', '/tmp/shots'); os.makedirs(SHOTS, exist_ok=True)
n = fails = 0
def ok(c, m):
    global n, fails
    n += 1
    if not c: fails += 1; print('FAIL', m)
    else: print('ok', m)
errors = []
def watch(page, who):
    page.on('pageerror', lambda e: errors.append(who + ': ' + str(e)))
    page.on('console', lambda m: errors.append(who + ' console: ' + m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
def shot(page, name): time.sleep(0.45); page.screenshot(path=f'{SHOTS}/{W}-{name}.png')
def tap(page, sel): page.locator(sel).first.click()
def wait_for(fn, t=15, msg=''):
    end = time.time() + t
    while time.time() < end:
        try:
            if fn(): return True
        except Exception: pass
        time.sleep(0.25)
    return False
def S(page, js): return page.evaluate(js)

def seen(ctx): ctx.add_init_script("localStorage.setItem('sw.welcome','\"done\"')"); return ctx   # the welcome card has its own test (welcome.py)
with sync_playwright() as p:
    b = p.chromium.launch()
    mk = lambda: seen(b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2, has_touch=W < 600, service_workers='block', color_scheme='dark' if os.environ.get('DARK') else 'light'))
    A = mk(); a = A.new_page(); watch(a, 'main')
    a.goto(BASE + '/#k=' + KEY); a.wait_for_selector('.top')
    ok(a.url.endswith('/#k=' + KEY), 'key stays in the address (Home Screen icons save it)')
    mh = a.evaluate("document.querySelector('link[rel=manifest]').getAttribute('href')")
    ok(mh.endswith('&k=' + KEY), 'manifest link carries the key from the first load: ' + mh)
    man = a.evaluate("fetch(document.querySelector('link[rel=manifest]').href).then(r => r.json())")
    ok(man['start_url'] == '/#k=' + KEY, 'Home Screen start address has the key: ' + man['start_url'])
    ok(a.locator('.empty h2').inner_text() == 'Your shop is ready', 'empty shop welcome')
    gap = a.evaluate("document.querySelector('.empty h2').getBoundingClientRect().top - document.querySelector('.top').getBoundingClientRect().bottom")
    ok(a.evaluate("getComputedStyle(document.querySelector('.top')).position") == 'fixed' and gap > 0, 'header pinned with fixed (not sticky), page starts below it (gap %d px)' % gap)
    wait_for(lambda: S(a, '__scarce.state().ME') is not None)
    ok(S(a, '__scarce.state().ME.name') == 'Jeff', 'main phone is Jeff')
    shot(a, '01-empty')

    # ---- add a new piece: + → New piece → camera → name, price, cost, new place → Save
    tap(a, '.fab'); a.wait_for_selector('.choice.new')
    shot(a, '02-add')
    with a.expect_file_chooser() as fc: tap(a, '.choice.new')
    fc.value.set_files(os.path.join(IMG, 'board.jpg'))
    a.wait_for_selector('#pp img'); ok(True, 'camera photo shows in the form')
    a.fill('#fName', 'Walnut cutting board'); a.fill('#fPrice', '85'); a.fill('#fCost', '30')
    ok('Profit $55' in a.inner_text('#pl') and '65%' in a.inner_text('#pl'), 'live profit line: ' + a.inner_text('#pl'))
    tap(a, '[data-newloc]'); a.fill('.qp input', 'Selkirk Market'); tap(a, '.qp button')
    ok(a.locator('#locPick .chip.on').inner_text().strip() == 'Selkirk Market', 'new place picked straight away')
    tap(a, '[data-act="step"][data-d="1"]')
    shot(a, '03-form')
    tap(a, '[data-act="save"]'); a.wait_for_selector('.card')
    ok(a.locator('.card').count() == 1 and '×2' in a.inner_text('.card'), 'piece card with quantity 2')
    ok(wait_for(lambda: a.inner_text('#pill') == 'Synced', 15), 'synced to the shop (photo + records)')
    ok(S(a, '__scarce.PQ().length') == 0, 'photos sent')

    # ---- second piece from photos, a sign, no place yet
    tap(a, '.fab'); a.wait_for_selector('.choice.new')
    with a.expect_file_chooser() as fc: tap(a, '.choice.new')
    fc.value.set_files(os.path.join(IMG, 'sign.jpg'))
    a.wait_for_selector('#pp img'); a.fill('#fName', 'Family name sign'); a.fill('#fPrice', '120'); a.fill('#fCost', '42')
    tap(a, '#locPick [data-loc=""]')
    tap(a, '[data-act="save"]')
    wait_for(lambda: a.locator('.card').count() == 2)
    ok(a.locator('.card').count() == 2, 'two pieces')
    ok('In the shop' in a.inner_text('#main'), 'shop chip appears')

    # ---- a place with a fee (consignment): profit goes down
    tap(a, '[data-act="settings"]'); a.wait_for_selector('.sheet.on'); shot(a, '04-settings')
    cut = a.evaluate("[...document.querySelectorAll('.sheet .li b, .sheet .li span, .sheet .btn, .sheet .note')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.trim().slice(0, 40))")
    ok(not cut, 'nothing in Settings is cut off' + (': ' + str(cut) if cut else ''))
    tap(a, '.sheet [data-act="place"][data-id]'); a.wait_for_selector('#lFee')
    a.fill('#lFee', '20'); tap(a, '[data-act="savePlace"]')
    time.sleep(0.4)
    tap(a, '.card >> nth=0')   # newest first: the sign; find the board instead
    a.keyboard.press('Escape'); time.sleep(0.3)
    a.locator('.card', has_text='Walnut').click(); a.wait_for_selector('.sheet.on .stats')
    st = a.inner_text('.sheet .stats')
    ok('$38' in st, 'profit after the 20% fee is $38: ' + st.replace('\n', ' '))
    shot(a, '05-piece')

    # ---- sold one of two (3 taps: card, Sold, Sold for $85)
    tap(a, '.sheet [data-act="sold"]'); a.wait_for_selector('#sBtn')
    ok('Sold for $85' in a.inner_text('#sBtn'), 'sold button shows the price')
    shot(a, '06-sold')
    tap(a, '#sBtn'); time.sleep(0.4)
    ok('profit' in a.inner_text('#toastTxt'), 'sold toast: ' + a.inner_text('#toastTxt'))
    ok(S(a, '__scarce.sales().length') == 1 and S(a, "__scarce.items().find(i=>i.name.startsWith('Walnut')).qty") == 1, 'sale recorded, one left')
    # undo, then sell again
    tap(a, '#toastBtn'); time.sleep(0.3)
    ok(S(a, '__scarce.sales().length') == 0 and S(a, "__scarce.items().find(i=>i.name.startsWith('Walnut')).qty") == 2, 'undo puts it back')
    a.locator('.card', has_text='Walnut').click(); tap(a, '.sheet [data-act="sold"]'); a.wait_for_selector('#sBtn')
    a.fill('#sPrice', '80'); tap(a, '#sBtn'); time.sleep(0.4)
    ok(S(a, '__scarce.sales()[0].price') == 80 and S(a, '__scarce.sales()[0].fee') == 20, 'discounted sale keeps the place fee')

    # ---- make again from the + menu (4 taps)
    tap(a, '.fab'); tap(a, '.choice.again'); a.wait_for_selector('#aList')
    shot(a, '07-again')
    a.locator('#aList .li', has_text='Family name sign').click(); a.wait_for_selector('#fName')
    ok(a.input_value('#fName') == 'Family name sign' and a.input_value('#fPrice') == '120', 'make again fills name and price')
    tap(a, '[data-act="save"]'); time.sleep(0.3)
    ok(len([i for i in S(a, '__scarce.items()') if i['name'] == 'Family name sign']) == 2, 'second sign added')

    # ---- move one of the board... (only 1 left) — move a sign to the market
    a.locator('.card', has_text='Family').first.click(); tap(a, '.sheet [data-act="move"]'); a.wait_for_selector('#mList')
    a.locator('#mList .li', has_text='Selkirk Market').click(); time.sleep(0.3)
    ok('Moved to Selkirk Market' in a.inner_text('#toastTxt'), 'moved')

    # ---- custom order sale with no piece
    tap(a, '.fab'); tap(a, '.choice.sale'); a.wait_for_selector('#cName')
    a.fill('#cName', 'Custom charcuterie board'); a.fill('#cPrice', '150'); a.fill('#cCost', '55'); tap(a, '[data-act="saveSale"]'); time.sleep(0.3)
    ok(S(a, '__scarce.sales().length') == 2, 'custom sale recorded')

    # ---- sales screen
    tap(a, '[data-t="sales"]'); a.wait_for_selector('.big')
    big = a.inner_text('.big')
    ok('$230' in big, 'month sales $230: ' + big.replace('\n', ' '))
    ok('$129' in big, 'month profit $129 (80-16-30 + 150-55)')
    shot(a, '08-sales')
    a.screenshot(path=f'{SHOTS}/{W}-08b-sales-full.png', full_page=True)
    tap(a, '[data-t="stock"]')

    # ---- invite a second phone
    tap(a, '[data-act="settings"]'); tap(a, '[data-act="invite"]'); a.wait_for_selector('.codebig')
    code = a.inner_text('.codebig').replace('-', '').strip()
    ok(re.fullmatch(r'[A-Z2-9]{8}', code) is not None, 'invite code ' + code)
    shot(a, '09-invite')
    a.keyboard.press('Escape')
    B = mk(); bp = B.new_page(); watch(bp, 'wife')
    bp.goto(BASE + '/#j=' + code); bp.wait_for_selector('.welcome')
    ok(bp.input_value('#wCode') == code, 'invite link fills the code')
    shot(bp, '10-join')
    bp.fill('#wName', 'Sam'); tap(bp, '[data-act="join"]')
    bp.wait_for_selector('.top')
    ok(re.search(r'/#k=[A-Za-z0-9]{32}$', bp.url) is not None, 'joined phone keeps its own key in the address')
    ok(wait_for(lambda: bp.locator('.card').count() == 3, 15), 'second phone sees all 3 pieces')
    ok(wait_for(lambda: bp.locator('.card img.in').count() >= 2, 10), 'photos load on the second phone')
    shot(bp, '11-second-phone')
    # code used once
    C = mk(); cp = C.new_page(); cp.goto(BASE + '/#j=' + code); cp.wait_for_selector('.welcome'); cp.fill('#wName', 'X'); tap(cp, '[data-act="join"]')
    ok(wait_for(lambda: 'already used' in cp.inner_text('#wErr'), 5), 'code works only once'); C.close()

    # ---- second phone sells; main phone sees it without a reload
    bp.locator('.card', has_text='Walnut').click(); tap(bp, '.sheet [data-act="sold"]'); tap(bp, '#sBtn')
    ok(wait_for(lambda: S(a, '__scarce.sales().length') == 3, 20), 'main phone gets the sale by itself')
    ok(wait_for(lambda: a.locator('.card', has_text='Walnut').count() == 0, 5), 'sold-out board leaves the main list')
    ok(S(a, "__scarce.sales().find(s=>s.by==='Sam')") is not None, 'sale shows who sold it')

    # ---- second phone offline: adds a piece, comes back, main phone gets it
    B.set_offline(True); time.sleep(0.3)
    bp.evaluate("dispatchEvent(new Event('offline'))")
    tap(bp, '.fab')
    with bp.expect_file_chooser() as fc: tap(bp, '.choice.new')
    fc.value.set_files(os.path.join(IMG, 'coaster.jpg'))
    bp.wait_for_selector('#pp img'); bp.fill('#fName', 'Maple coasters (set of 4)'); bp.fill('#fPrice', '35'); bp.fill('#fCost', '9'); tap(bp, '[data-act="save"]')
    ok(wait_for(lambda: 'waiting' in bp.inner_text('#pill'), 5), 'offline: pill says waiting (' + bp.inner_text('#pill') + ')')
    shot(bp, '12-offline')
    # both edit the same sign while one is offline: newest edit wins everywhere
    sid = S(a, "__scarce.items().find(i=>i.name==='Family name sign').id")
    bp.evaluate(f"__scarce.put('item','{sid}',Object.assign({{}},__scarce.get('{sid}'),{{price:125}}))")
    time.sleep(0.05)
    a.evaluate(f"__scarce.put('item','{sid}',Object.assign({{}},__scarce.get('{sid}'),{{price:130}}))")
    B.set_offline(False); bp.evaluate("dispatchEvent(new Event('online'))")
    ok(wait_for(lambda: a.locator('.card', has_text='Maple coasters').count() == 1, 20), 'offline piece reaches the main phone')
    ok(wait_for(lambda: a.locator('.card', has_text='Maple coasters').locator('img.in').count() == 1, 10), 'its photo too')
    ok(wait_for(lambda: S(bp, f"__scarce.get('{sid}').price") == 130 and S(a, f"__scarce.get('{sid}').price") == 130, 20), 'same piece edited on both: newest wins on both phones')

    # ---- both phones sell from the same stock while one has no signal: neither sale is lost
    cid = S(a, "__scarce.items().find(i=>i.name.startsWith('Maple coasters')).id")
    a.evaluate(f"__scarce.setLeft('{cid}', 3)"); ok(wait_for(lambda: S(bp, f"__scarce.get('{cid}').qty") == 3, 20), 'second phone sees 3 coasters')
    B.set_offline(True); bp.evaluate("dispatchEvent(new Event('offline'))")
    bp.locator('[data-t="stock"]').click(); bp.locator('.card', has_text='Maple coasters').click(); bp.locator('.sheet [data-act="sold"]').click(); bp.locator('[data-act="step"][data-d="1"]').click(); bp.locator('#sBtn').click()
    a.locator('.card', has_text='Maple coasters').click(); tap(a, '.sheet [data-act="sold"]'); tap(a, '#sBtn'); time.sleep(0.3)
    B.set_offline(False); bp.evaluate("dispatchEvent(new Event('online'))")
    ok(wait_for(lambda: S(a, f"__scarce.get('{cid}').qty") == 0 and S(bp, f"__scarce.get('{cid}').qty") == 0, 25), 'sold 2 on one phone and 1 on the other at once: 0 left on both, no sale lost')
    ok(len([x for x in S(a, '__scarce.sales()') if x['item'] == cid]) == 2, 'both sales recorded')
    tap(a, '[data-t="sales"]'); a.locator('.li[data-act="sale"]', has_text='Maple coasters').first.click(); tap(a, '[data-act="unsell"]'); time.sleep(0.3)
    ok(S(a, f"__scarce.get('{cid}').qty") >= 1, 'undoing a sale puts it back in stock'); tap(a, '[data-t="stock"]')
    box = a.evaluate("(() => { const t = document.querySelector('#toast').getBoundingClientRect(), b = document.querySelector('.bar').getBoundingClientRect(); return [t.bottom, b.top]; })()")
    ok(box[0] < box[1], 'messages show near the top, away from the buttons')

    # ---- supplies: add, quick use, use in a piece, both phones using at once, order list
    tap(a, '[data-t="sup"]'); a.wait_for_selector('.empty'); shot(a, '15-sup-empty')
    tap(a, '.fab'); tap(a, '.choice.sup'); a.wait_for_selector('#uName')
    a.fill('#uName', '3 inch round basswood blanks'); a.fill('#uQty', '12'); a.fill('#uUnit', 'blanks'); a.fill('#uLow', '5'); a.fill('#uCost', '1.50'); a.fill('#uFrom', 'Amazon'); a.fill('#uLink', 'amazon.ca/blanks')
    tap(a, '[data-act="saveSup"]'); a.wait_for_selector('.suprow')
    sup = S(a, "__scarce.sups()[0]")
    ok(S(a, f"__scarce.supQty('{sup['id']}')") == 12 and sup['link'] == 'https://amazon.ca/blanks', 'supply added with 12 and a fixed-up link')
    tap(a, '.suprow [data-act="supUse"]'); time.sleep(0.2)
    ok(a.inner_text('.suprow .qn b') == '11', 'tap − uses one (11 left)')
    # a piece that uses 2 blanks each, making 3: takes 6, cost fills itself
    tap(a, '[data-t="stock"]'); tap(a, '.fab')
    with a.expect_file_chooser() as fc: tap(a, '.choice.new')
    fc.value.set_files(os.path.join(IMG, 'box.jpg'))
    a.wait_for_selector('#pp img'); a.fill('#fName', 'Ornament pair'); a.fill('#fPrice', '18')
    a.locator('summary', has_text='Supplies used').click(); tap(a, '[data-use]'); tap(a, '.userow [data-d="1"]')
    ok(a.input_value('#fCost') == '3', 'cost fills from the blanks (2 × $1.50)')
    tap(a, '#fQty ~ [data-d="1"]'); tap(a, '#fQty ~ [data-d="1"]')
    tap(a, '[data-act="save"]'); time.sleep(0.4)
    ok(S(a, f"__scarce.supQty('{sup['id']}')") == 5, 'making 3 took 6 blanks (5 left)')
    ok('order more' in a.inner_text('#toastTxt').lower(), 'says it is time to order: ' + a.inner_text('#toastTxt'))
    ok(a.inner_text('#lowBadge') == '1', 'red badge on Supplies')
    # both phones use blanks at the same time, one offline: no use gets lost
    ok(wait_for(lambda: S(bp, f"__scarce.supQty('{sup['id']}')") == 5, 20), 'second phone sees 5 blanks')
    B.set_offline(True); bp.evaluate("dispatchEvent(new Event('offline'))")
    bp.locator('[data-t="sup"]').click(); bp.locator('.suprow [data-act="supUse"]').click(); bp.locator('.suprow [data-act="supUse"]').click()
    tap(a, '[data-t="sup"]'); tap(a, '.suprow [data-act="supUse"]')
    B.set_offline(False); bp.evaluate("dispatchEvent(new Event('online'))")
    ok(wait_for(lambda: S(a, f"__scarce.supQty('{sup['id']}')") == 2 and S(bp, f"__scarce.supQty('{sup['id']}')") == 2, 25), 'both phones used blanks at once: 5 − 2 − 1 = 2 on both')
    a.evaluate("__scarce.renderMain()")
    shot(a, '16-supplies')
    tap(a, '[data-act="orderList"]'); a.wait_for_selector('.sheet.on .list')
    ok('amazon' in a.inner_text('.sheet').lower() and a.locator('.sheet a[href="https://amazon.ca/blanks"]').count() == 1, 'order list grouped by where you buy, with the link')
    shot(a, '17-order'); a.keyboard.press('Escape'); time.sleep(0.3)
    tap(a, '.suprow .supopen'); tap(a, '[data-act="supGot"]'); a.wait_for_selector('#cN')
    for _ in range(9): tap(a, '[data-d="1"]')
    a.fill('#gCost', '1.25'); tap(a, '[data-act="supCountSave"]'); time.sleep(0.3)
    ok(S(a, f"__scarce.supQty('{sup['id']}')") == 12 and S(a, f"__scarce.get('{sup['id']}').cost") == 1.25, 'got 10 more at the new price')
    ok(a.locator('#lowBadge.hide').count() == 1, 'badge goes away')
    # ---- your time: $20/h, a piece with 2 hours
    tap(a, '[data-act="settings"]'); a.wait_for_selector('#tRate'); a.check('#tOn'); a.fill('#tRate', '20'); tap(a, '[data-act="saveTime"]'); a.keyboard.press('Escape'); time.sleep(0.3)
    tap(a, '[data-t="stock"]'); a.locator('.card', has_text='Maple coasters').click(); tap(a, '.sheet [data-act="edit"]'); a.wait_for_selector('#fHours')
    a.fill('#fHours', '0.5'); ok('counts $10 of your time' in a.inner_text('#pl'), 'profit line counts time: ' + a.inner_text('#pl'))
    tap(a, '[data-act="save"]'); time.sleep(0.3)
    a.locator('.card', has_text='Maple coasters').click(); st = a.inner_text('.sheet .stats')
    ok('$19' in st and '$16' in st, 'cost $19 = $9 + half an hour; profit $16: ' + st.replace('\n', ' '))
    shot(a, '18-time'); a.keyboard.press('Escape'); time.sleep(0.3)

    # ---- remove a phone
    tap(a, '[data-act="settings"]'); a.wait_for_selector('.sheet [data-act="rmPhone"]'); time.sleep(0.3); a.locator('.sheet [data-act="rmPhone"]').click(); a.locator('.sheet [data-act="rmPhone"]').click()
    ok(wait_for(lambda: 'Phone removed' in a.inner_text('#toastTxt'), 5), 'main phone removes Sam')
    a.keyboard.press('Escape')
    bp.evaluate("__scarce.flush()")
    ok(wait_for(lambda: bp.inner_text('#pill') == 'Removed', 10), 'removed phone says so')

    # ---- spreadsheet export, report, update check text
    url = S(a, "__scarce.reportUrl('a','b')")
    ok(url.startswith('mailto:jeffscarcello@gmail.com') and 'sw-' in url, 'report email has the build')
    tap(a, '[data-act="settings"]');
    with a.expect_download() as dl: tap(a, '[data-act="csvSales"]')
    txt = open(dl.value.path()).read()
    ok(txt.startswith('Date,Piece') and 'Custom charcuterie board' in txt, 'sales spreadsheet')
    a.locator('#updCheck').click()
    ok(wait_for(lambda: 'latest version' in a.inner_text('#toastTxt'), 5), 'check for updates: latest')
    a.keyboard.press('Escape')

    # ---- survives a reload with no signal (records stay on the phone)
    E = mk(); ep = E.new_page(); ep.goto(BASE + '/'); ep.wait_for_selector('.welcome'); ep.locator('.keybox summary').click(); ep.fill('#wKey', a.url); ep.locator('[data-act="useKey"]').click()
    ok(wait_for(lambda: ep.locator('.card').count() >= 3, 15), 'pasting the private link on the join screen signs in'); E.close()
    # a fresh browser with no storage, opened from the saved address (what a Home Screen icon does), is signed in
    D = mk(); dp = D.new_page(); dp.goto(a.url); dp.wait_for_selector('.top')
    ok(dp.locator('.welcome').count() == 0 and wait_for(lambda: dp.locator('.card').count() >= 3, 15), 'saved address opens signed in with no stored data'); D.close()

    if W >= 1000:
        a.goto(BASE + '/'); a.wait_for_selector('.card'); time.sleep(1); shot(a, '13-desktop'); a.locator('.card').first.click(); time.sleep(0.5); shot(a, '14-desktop-piece')
    ok(not errors, 'no page errors' + ('' if not errors else ': ' + ' | '.join(errors[:5])))
    b.close()
print(f'{n - fails}/{n} passed at {W}px')
sys.exit(1 if fails else 0)
