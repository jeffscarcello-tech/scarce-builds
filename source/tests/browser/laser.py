# Laser settings: on a piece, shared on repeats, kept when the piece is gone, searchable, on orders, synced to a second phone.
# Needs a fresh local Worker (serve.mjs 8787). python3 tests/browser/laser.py http://127.0.0.1:8787 390
import sys, os, time
from playwright.sync_api import sync_playwright
import no_news
BASE, W = sys.argv[1], int(sys.argv[2]); KEY = 'k_main_test_1234567890abcdef'
SHOTS = os.environ.get('SHOTS', '/tmp/shots'); os.makedirs(SHOTS, exist_ok=True); IMG = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'img')
n = fails = 0; errors = []
def ok(c, m):
    global n, fails; n += 1
    if not c: fails += 1
    print('ok' if c else 'FAIL', m)
def wait_for(fn, t=20):
    end = time.time() + t
    while time.time() < end:
        if fn(): return True
        time.sleep(0.25)
    return False
def seen(ctx): ctx.add_init_script("localStorage.setItem('sw.welcome','\"done\"')"); return ctx   # the welcome card has its own test (welcome.py)
with sync_playwright() as p:
    b = p.chromium.launch(); mk = lambda: seen(b.new_context(viewport={'width': W, 'height': 844}, device_scale_factor=2, service_workers='block', color_scheme='dark' if os.environ.get('DARK') else 'light'))
    a = mk().new_page(); a.set_default_timeout(8000); a.on('pageerror', lambda e: errors.append(str(e)))
    shot = lambda name: (time.sleep(0.5), a.screenshot(path=f'{SHOTS}/{W}-l-{name}.png'))
    L = lambda: a.evaluate('__scarce.lasers()')
    I = lambda name: a.evaluate('n=>__scarce.items().filter(i=>i.name===n)', name)
    act = lambda x: a.locator(f'.sheet [data-act="{x}"]').first.click()
    a.goto(BASE + '/#k=' + KEY); a.wait_for_selector('.top')
    a.locator('.fab').click()
    with a.expect_file_chooser() as fc: a.locator('.choice.new').click()
    fc.value.set_files(os.path.join(IMG, 'coaster.jpg')); a.wait_for_selector('#ppThumbs .tb')
    a.fill('#fName', 'Slate coasters'); a.fill('#fPrice', '35')
    ok(a.locator('#lzMat').count() == 0, 'laser fields stay hidden until turned on')
    a.locator('[data-lon]').check(); a.fill('#lzMat', 'Slate'); a.locator('[data-lset="src"][data-v="ir"]').click()
    ok(a.input_value('#lzMat') == 'Slate', 'switching laser keeps what was typed')
    a.fill('#lz_power0', '80'); a.fill('#lz_speed0', '1200'); a.fill('#lz_lpc0', '120'); a.fill('#lz_mode0', 'Jarvis')
    a.locator('[data-ladd]').click(); a.fill('#lz_power1', '150'); a.fill('#lz_speed1', '20'); a.fill('#lz_passes1', '3'); a.fill('#lzNotes', 'Masked with tape')
    ok(a.locator('#lz_lpc1').count() == 0, 'cut step has no lines per cm')
    a.locator('.lopf').first.scroll_into_view_if_needed(); shot('form'); act('save'); time.sleep(.4)
    r = L(); ok(len(r) == 1 and r[0]['ops'][0]['src'] == 'ir' and r[0]['ops'][0]['lpc'] == 120 and r[0]['ops'][1]['passes'] == 3, 'both steps saved in the library')
    ok(r[0]['ops'][1]['power'] == 100, 'power is held to 100%')
    a.locator('.card').first.click(); ok('Infrared · 80% · 1200 mm/s' in a.inner_text('.lbrief'), 'piece shows its laser settings'); shot('piece')
    act('again1'); ok(a.locator('[data-lon]').is_checked() and a.input_value('#lz_power0') == '80', 'make again brings the settings along'); act('save'); time.sleep(.4)
    ok(len(L()) == 1 and len({x['laser'] for x in I('Slate coasters')}) == 1, 'a repeat shares one library entry')
    a.locator('.card').first.click(); act('edit'); a.fill('#lz_power0', '65'); act('save'); time.sleep(.4)
    ok(sorted(x['ops'][0]['power'] for x in L()) == [65, 80], 'changing one repeat keeps the older settings as they were')
    # a non-laser piece, edited, stays out of the library
    a.evaluate("__scarce.put('item','itPlain0001',{name:'Plain board',price:50,cost:5,qty:1,sm:1,loc:'',made:'2026-12-01',since:'2026-12-01'});__scarce.renderMain()")
    a.locator('.card', has_text='Plain board').click(); act('edit'); act('save'); time.sleep(.4); ok(len(L()) == 2 and I('Plain board')[0]['laser'] == '', 'pieces without the laser stay out')
    a.locator('.card', has_text='Plain board').click(); act('edit'); a.locator('[data-lon]').check(); a.select_option('#lzCopy', index=1); act('save'); time.sleep(.4)
    ok(len(L()) == 2 and I('Plain board')[0]['laser'] in [x['id'] for x in L()], 'saved settings picked from the library, no copy made')
    a.locator('.card', has_text='Plain board').click(); act('edit'); a.locator('[data-lon]').uncheck(); act('save'); time.sleep(.4)
    ok(len(L()) == 2 and I('Plain board')[0]['laser'] == '', 'turning it off leaves settings other pieces use')
    # test on its own
    a.locator('.fab').click(); a.locator('.choice.lasc').scroll_into_view_if_needed(); shot('add'); a.locator('.choice.lasc').click(); a.fill('#zName', 'Basswood photo test'); a.fill('#lzMat', '3 mm basswood'); a.fill('#lz_power0', '40'); a.fill('#lz_speed0', '2000'); act('saveLaser'); time.sleep(.4)
    ok(len(L()) == 3 and a.locator('.lrow').count() == 3, 'a test can be saved without a piece'); shot('library')
    # search and filters
    for q, k in [('slate', 2), ('basswood', 1), ('masked slate', 2), ('infrared 65%', 1), ('zebra', 0)]:
        a.fill('#lq', q); ok(a.locator('.lrow').count() == k, f'search "{q}" finds {k}')
    a.fill('#lq', ''); a.locator('[data-act="lf"][data-f="cut"]').click(); ok(a.locator('.lrow').count() == 2, 'Cut filter')
    a.locator('[data-act="lf"][data-f="all"]').click()
    a.locator('.lrow', has_text='basswood').click(); shot('test'); act('editLaser'); a.fill('#lz_power0', '45'); act('saveLaser'); time.sleep(.4)
    ok(len(L()) == 3 and any(x['ops'][0]['power'] == 45 for x in L()), 'edit from the library changes that entry')
    a.locator('.lrow', has_text='Slate').first.click(); shot('record'); ok('used on' in a.inner_text('.sheet').lower(), 'entry lists the pieces that used it')
    a.locator('.sheet .li[data-act="item"]').first.click(); time.sleep(.3); ok('Slate coasters' in a.inner_text('.sheet'), 'jumps to the piece')
    act('edit'); a.locator('.sheet [data-act="del"]').click(); a.locator('.sheet [data-act="del"]').click(); time.sleep(.4)
    ok(len(I('Slate coasters')) == 1 and len(L()) == 3, 'deleting a piece keeps its settings')
    # custom order
    a.locator('.fab').click(); a.locator('.choice.ordc').click(); a.fill('#oWhat', 'Engraved tumbler'); a.locator('[data-lon]').check(); a.fill('#lzMat', 'Stainless'); a.fill('#lz_power0', '90'); act('saveOrd'); time.sleep(.4)
    a.locator('.ordrow').click(); ok('Stainless' in a.inner_text('.lbrief'), 'custom orders keep laser settings too'); a.keyboard.press('Escape'); time.sleep(.4)
    a.locator('[data-act="settings"]').click()
    with a.expect_download() as dl: act('csvLaser')
    t = open(dl.value.path()).read(); ok('Slate coasters,Slate,2,Cut,Blue,100,20,3' in t, 'spreadsheet has one row per step')
    act('invite'); a.wait_for_selector('.codebig'); code = a.inner_text('.codebig').replace('-', '').strip()
    c = mk().new_page(); c.goto(BASE + '/#j=' + code); c.fill('#wName', 'Sam'); c.locator('[data-act="join"]').click(); c.wait_for_selector('.top')
    ok(wait_for(lambda: c.evaluate('__scarce.lasers().length') == 4), 'library syncs to the second phone')
    a.keyboard.press('Escape'); ok(a.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'nothing runs off the side'); ok(not errors, 'no page errors ' + ' | '.join(errors[:3]))
    b.close()
print(f'{n - fails}/{n} laser checks passed at {W}px'); sys.exit(1 if fails else 0)
