# Tests for: more photos per piece, the share picture, custom orders, market day (and orders syncing to a second phone).
# Needs a fresh local Worker: node tests/browser/serve.mjs 8787    python3 tests/browser/features.py http://127.0.0.1:8787 390
import sys, os, re, time, json
from playwright.sync_api import sync_playwright
import no_news
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8787'
W = int(sys.argv[2]) if len(sys.argv) > 2 else 390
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
def wait_for(fn, t=15):
    end = time.time() + t
    while time.time() < end:
        try:
            if fn(): return True
        except Exception: pass
        time.sleep(0.25)
    return False
def shot(pg, name): time.sleep(0.5); pg.screenshot(path=f'{SHOTS}/{W}-f-{name}.png')
S = lambda pg, js: pg.evaluate(js)
from datetime import date, timedelta
def seen(ctx): ctx.add_init_script("localStorage.setItem('sw.welcome','\"done\"')"); return ctx   # the welcome card has its own test (welcome.py)
with sync_playwright() as p:
    b = p.chromium.launch()
    mk = lambda: seen(b.new_context(viewport={'width': W, 'height': 844 if W < 600 else 860}, device_scale_factor=2, has_touch=W < 600, service_workers='block', color_scheme='dark' if os.environ.get('DARK') else 'light'))
    A = mk(); a = A.new_page()
    a.on('pageerror', lambda e: errors.append(str(e))); a.on('console', lambda m: errors.append(m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
    a.goto(BASE + '/#k=' + KEY); a.wait_for_selector('.top')
    # ---- a piece with three photos; make the third the main one
    a.locator('.fab').click()
    with a.expect_file_chooser() as fc: a.locator('.choice.new').click()
    fc.value.set_files(os.path.join(IMG, 'board.jpg')); a.wait_for_selector('#ppThumbs .tb')
    for f in ['bowl.jpg', 'box.jpg']:
        with a.expect_file_chooser() as fc: a.locator('[data-act="lib"]').click()
        fc.value.set_files(os.path.join(IMG, f)); wait_for(lambda: a.locator('#ppThumbs .tb[data-k]').count() >= (2 if f == 'bowl.jpg' else 3))
    ok(a.locator('#ppThumbs .tb[data-k]').count() == 3, 'three photos on the piece')
    a.locator('#ppThumbs .tb[data-k="2"] img').click(); time.sleep(0.2)
    ok(a.locator('#ppThumbs .tb.main').get_attribute('data-k') == '0', 'tapped photo becomes the main one')
    a.locator('#ppThumbs [data-rm="1"]').click(); time.sleep(0.2)
    ok(a.locator('#ppThumbs .tb[data-k]').count() == 2, 'remove a photo')
    a.fill('#fName', 'Live edge serving board'); a.fill('#fPrice', '140'); a.fill('#fCost', '45')
    shot(a, '01-photos')
    a.locator('[data-act="save"]').click(); time.sleep(0.4)
    it = S(a, "__scarce.items()[0]")
    ok(len(it['photos']) == 2 and it['photo'] == it['photos'][0], 'saved with 2 photos, main photo first')
    a.locator('.card').first.click(); a.wait_for_selector('.sheet.on')
    ok(a.locator('.sheet .gal .hero').count() == 2 and a.locator('.sheet .dots i').count() == 2, 'piece shows a swipeable gallery with dots')
    shot(a, '02-gallery')
    # ---- share picture
    a.locator('.sheet [data-act="sharePiece"]').click(); a.wait_for_selector('#shImg[src]', timeout=10000)
    wait_for(lambda: a.locator('#shBusy.hide').count() == 1, 10)
    size = a.evaluate("document.querySelector('#shImg').naturalWidth + 'x' + document.querySelector('#shImg').naturalHeight")
    ok(size == '1080x1350', 'share picture is 1080 x 1350 (Instagram portrait): ' + size)
    shot(a, '03-share')
    a.locator('#shImg').screenshot(path=f'{SHOTS}/{W}-f-03b-share-picture.png')
    a.locator('#shPrice').uncheck(); time.sleep(1.2); ok(a.locator('#shBusy.hide').count() == 1, 'picture remade without the price')
    with a.expect_download() as dl: a.locator('[data-act="doShare"]').click()
    ok(dl.value.suggested_filename == 'Live edge serving board.jpg', 'picture saves with the piece name: ' + dl.value.suggested_filename)
    a.keyboard.press('Escape'); time.sleep(0.4)
    # ---- custom orders
    a.locator('[data-act="pv"][data-v="orders"]').click(); a.wait_for_selector('.empty')
    a.locator('.empty [data-act="newOrd"]').click(); a.wait_for_selector('#oWhat')
    a.fill('#oWhat', 'Family name sign, walnut'); a.fill('#oWho', 'Karen M'); a.fill('#oContact', '204-555-0199'); a.fill('#oPrice', '180'); a.fill('#oDep', '50')
    a.fill('#oDue', (date.today() + timedelta(days=2)).isoformat()); a.fill('#oCost', '40')
    a.locator('[data-act="saveOrd"]').click(); time.sleep(0.4)
    ok(a.locator('.ordrow').count() == 1 and 'owes $130' in a.inner_text('.ordrow') and 'Due in 2 days' in a.inner_text('.ordrow'), 'order listed with what is owed and when it is due')
    ok(a.inner_text('#ordBadge') == '1', 'red badge on Pieces: an order is due soon')
    a.locator('.fab').click(); a.locator('.choice.ordc').click(); a.wait_for_selector('#oWhat')
    a.fill('#oWhat', 'Laser engraved cutting board'); a.fill('#oWho', 'Dan'); a.fill('#oPrice', '75'); a.fill('#oDep', '75'); a.fill('#oDue', (date.today() - timedelta(days=1)).isoformat())
    a.locator('[data-act="saveOrd"]').click(); time.sleep(0.4)
    ok('1 day late' in a.inner_text('#main') and a.inner_text('#ordBadge') == '2', 'late order shows as late')
    shot(a, '04-orders')
    a.locator('.ordrow', has_text='Family name sign').click(); a.wait_for_selector('.sheet.on')
    ok(a.locator('.sheet a[href="sms:2045550199"]').count() == 1, 'Text button for the customer')
    shot(a, '05-order')
    a.locator('[data-act="ordStatus"][data-st="ready"]').click(); time.sleep(0.3)
    ok('ready for pickup' in a.inner_text('#main').lower(), 'moved to Ready for pickup')
    a.locator('.ordrow', has_text='Family name sign').click(); a.locator('[data-act="ordPicked"]').click(); time.sleep(0.3)
    s = [x for x in S(a, '__scarce.sales()') if x.get('order')]
    ok(len(s) == 1 and s[0]['price'] == 180 and s[0]['locName'] == 'Custom order', 'picked up: $180 sale recorded under Custom order')
    ok(a.inner_text('#ordBadge') == '1', 'badge drops when picked up')
    a.locator('#toastBtn').click(); time.sleep(0.3)
    ok(not [x for x in S(a, '__scarce.sales()') if x.get('order')] and 'ready for pickup' in a.inner_text('#main').lower(), 'undo puts the order back')
    a.locator('.ordrow', has_text='Family name sign').click(); a.locator('[data-act="ordPicked"]').click(); time.sleep(0.3)
    # ---- market day
    a.locator('[data-act="pv"][data-v="pieces"]').click()
    a.evaluate("""(() => { const P = __scarce; P.put('loc','loMarket01',{name:'Reddens',color:'#D2901C',fee:0,order:0});
      for (const [n,pr,q] of [['Ornament',12,5],['Coaster set',35,3],['Small sign',45,1]]) P.put('item','it'+n.replace(/ /g,''),{name:n,price:pr,cost:4,qty:q,sm:1,loc:'loMarket01',made:'2026-12-01',since:'2026-12-01'}); P.renderMain(); })()""")
    a.locator('[data-act="market"]').click(); a.wait_for_selector('.market .mtile')
    a.locator('.market [data-mloc="loMarket01"]').click(); time.sleep(0.2)
    ok(a.locator('.market .mtile').count() == 3, 'market day shows the 3 pieces at Reddens')
    a.locator('.mtile', has_text='Ornament').click(); a.locator('.mtile', has_text='Ornament').click(); a.locator('.mtile', has_text='Small sign').click(); time.sleep(0.3)
    tot = a.inner_text('.mtot')
    ok('3' in tot and '$69' in tot, 'tapping sells: 3 sold, $69 today: ' + tot.replace('\n', ' '))
    ok(a.locator('.mtile', has_text='Small sign').count() == 0 and '×3' in a.inner_text('.mtile >> nth=1'), 'sold-out piece leaves, ornament count goes down')
    shot(a, '06-market')
    a.locator('#toastBtn').click(); time.sleep(0.3)
    ok(a.locator('.mtile', has_text='Small sign').count() == 1, 'undo brings the last one back')
    a.locator('#mAsk').check(); a.locator('.mtile', has_text='Coaster set').click(); a.wait_for_selector('#sBtn')
    a.fill('#sPrice', '30'); a.locator('#sBtn').click(); time.sleep(0.3)
    ok('$54' in a.inner_text('.mtot'), 'ask-the-price mode: discounted sale counted ($24 + $30)')
    a.locator('[data-mclose]').click(); time.sleep(0.2)
    ok(a.locator('.market').count() == 0, 'Done closes market day')
    # ---- orders reach a second phone
    a.locator('[data-act="settings"]').click(); a.locator('[data-act="invite"]').click(); a.wait_for_selector('.codebig')
    code = a.inner_text('.codebig').replace('-', '').strip(); a.keyboard.press('Escape')
    B = mk(); bp = B.new_page(); bp.goto(BASE + '/#j=' + code); bp.wait_for_selector('.welcome'); bp.fill('#wName', 'Sam'); bp.locator('[data-act="join"]').click(); bp.wait_for_selector('.top')
    ok(wait_for(lambda: len(S(bp, '__scarce.ords()')) == 2, 20), 'custom orders sync to the second phone')
    ok(wait_for(lambda: S(bp, "__scarce.items().find(i=>i.name==='Live edge serving board').photos.length") == 2, 10), 'all photos of a piece sync')
    ok(not errors, 'no page errors' + ('' if not errors else ': ' + ' | '.join(errors[:4])))
    b.close()
print(f'{n - fails}/{n} feature checks passed at {W}px')
sys.exit(1 if fails else 0)
