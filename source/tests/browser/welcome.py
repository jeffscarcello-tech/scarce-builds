# First-time welcome card: each device's own steps, order (join, Home Screen, get started), who never sees it, and the way back.
# Needs a fresh local Worker (serve.mjs 8787). python3 tests/browser/welcome.py http://127.0.0.1:8787
import sys, os, time
from playwright.sync_api import sync_playwright
import no_news
BASE = sys.argv[1]; KEY = 'k_main_test_1234567890abcdef'
SHOTS = os.environ.get('SHOTS', '/tmp/shots'); os.makedirs(SHOTS, exist_ok=True)
IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'
AND = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'
n = fails = 0; errors = []
def ok(c, m):
    global n, fails; n += 1
    if not c: fails += 1
    print('ok' if c else 'FAIL', m)
with sync_playwright() as p:
    b = p.chromium.launch()
    def mk(ua=None, w=390, h=844, dark=False, home=False, init=None):
        c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, service_workers='block', color_scheme='dark' if dark else 'light', **({'user_agent': ua} if ua else {}))
        if home: c.add_init_script("Object.defineProperty(navigator,'standalone',{value:true})")
        if init: c.add_init_script(init)
        g = c.new_page(); g.set_default_timeout(8000); g.on('pageerror', lambda e: errors.append(str(e))); return g
    on = lambda g: g.locator('#wl.on').count() == 1
    title = lambda g: g.inner_text('#wlTitle')
    def fits(g, name):
        time.sleep(.4); g.screenshot(path=f'{SHOTS}/wl-{name}.png')
        r = g.evaluate("""() => { const w=document.querySelector('#wl'), bad=[...w.querySelectorAll('*')].filter(e=>{const r=e.getBoundingClientRect();return r.right>innerWidth+1||r.left<-1}).length;
          const h=w.querySelector('.btn').getBoundingClientRect().height; w.scrollTop=9999; const z=w.querySelector('.btn').getBoundingClientRect().bottom<=innerHeight; w.scrollTop=0; return [bad,w.scrollWidth<=w.clientWidth,h>=44,z] }""")
        ok(r == [0, True, True, True], f'{name}: nothing cut off, button big enough {r}')
    main = mk(init="localStorage.setItem('sw.welcome','\"done\"')"); main.goto(BASE + '/#k=' + KEY); main.wait_for_selector('.top')
    invite = lambda: main.evaluate("api('invite',{}).then(j=>j.code)")
    def join(g, name):
        c = invite(); g.goto(BASE + '/#j=' + c); g.wait_for_selector('#wName'); ok(not on(g), f'{name}: join screen comes first')
        ok(g.input_value('#wCode') == c, f'{name}: code filled in'); g.fill('#wName', name); g.click('[data-act="join"]'); g.wait_for_selector('#wl.on')
    for name, ua, w, dark, want in [('iphone', IOS, 390, False, ['Share', '•••', 'Add to Home Screen', 'Safari']), ('iphone-small-dark', IOS, 360, True, ['Share']), ('android', AND, 390, False, ['⋮', 'Install app']), ('android-360-dark', AND, 360, True, ['⋮']),
                                    ('computer', None, 1280, False, ['Add a phone', 'iPhone:', 'Android:']), ('computer-dark', None, 1280, True, ['Add a phone'])]:
        g = mk(ua, w, 860 if w > 600 else 700 if w == 360 else 844, dark); join(g, name)
        t = g.inner_text('#wl'); pc = ua is None
        ok(title(g) == 'First, put it on your ' + ('phone' if pc else 'Home Screen'), f'{name}: {title(g)}')
        ok(all(x in t for x in want), f'{name}: its own steps')
        if ua == IOS: ok('⋮' not in t, 'iPhone has no Android steps')
        if ua == AND: ok('Safari' not in t and 'Share' not in t, 'Android has no iPhone steps')
        fits(g, name + '-1')
        if not pc:
            m = g.evaluate("fetch(document.querySelector('link[rel=manifest]').getAttribute('href')).then(r=>r.json())")
            key = g.evaluate('__scarce.state().KEY'); ok(m['start_url'] == '/#k=' + key and g.url.endswith('#k=' + key), f'{name}: the icon will open signed in')
            ok(g.evaluate("performance.getEntriesByType('navigation')[0].type") == 'reload', f'{name}: page loaded again with the key in the icon address')
        g.reload(); g.wait_for_selector('#wl.on'); ok(title(g).startswith('First'), f'{name}: reload shows the first card again')
        g.click('[data-act="wlHere"]'); ok(title(g) == 'Get started', f'{name}: then Get started'); fits(g, name + '-2')
        g.reload(); g.wait_for_selector('#wl.on'); ok(title(g).startswith('First'), f'{name}: not finished until Get started is tapped')
        g.click('[data-act="wlHere"]'); g.click('[data-act="wlGo"]'); ok(not on(g) and not g.evaluate("document.querySelector('#app').inert"), f'{name}: closes, app usable')
        g.reload(); g.wait_for_selector('.top'); time.sleep(.3); ok(not on(g), f'{name}: never comes back')
        if name == 'iphone':   # the icon: its own empty storage, key in the address
            h = mk(IOS, home=True); h.goto(g.url); h.wait_for_selector('#wl.on'); ok(title(h) == 'Get started', 'Home Screen icon: straight to Get started, already signed in'); fits(h, 'icon')
            h.click('[data-act="wlGo"]')
            # follow every step the card describes
            h.click('.fab')
            with h.expect_file_chooser() as fc: h.get_by_text('New piece', exact=True).click()
            fc.value.set_files(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'img', 'bowl.jpg')); h.wait_for_selector('#ppThumbs .tb')
            h.fill('#fName', 'Bowl'); h.fill('#fPrice', '40'); h.get_by_role('button', name='Save piece').click(); h.wait_for_selector('.card'); time.sleep(.5)
            h.locator('.card').first.click(); h.locator('.sheet').get_by_role('button', name='Sold', exact=True).click(); h.wait_for_selector('#sBtn'); time.sleep(.4); h.click('#sBtn'); time.sleep(.6)
            h.locator('.tab', has_text='Sales').click(); ok('Bowl' in h.inner_text('#main'), 'the Get started steps work as written')
            h.reload(); h.wait_for_selector('.top'); time.sleep(.3); ok(not on(h), 'icon: never comes back')
        if name == 'computer':
            g.get_by_role('button', name='Settings').click(); g.get_by_role('button', name='Add a phone').click(); g.wait_for_selector('.codebig'); ok(True, 'computer step 1 works as written')
    # joining from the Home Screen icon with a typed code
    h = mk(IOS, home=True); c = invite(); h.goto(BASE + '/'); h.wait_for_selector('#wName'); h.fill('#wName', 'Typed'); h.fill('#wCode', c); h.click('[data-act="join"]'); h.wait_for_selector('#wl.on'); ok(title(h) == 'Get started', 'typed code in the icon: joins, then Get started')
    # private link pasted, private link opened
    g = mk(IOS); g.goto(BASE + '/'); g.click('.keybox summary'); g.fill('#wKey', BASE + '/#k=' + KEY); g.click('[data-act="useKey"]'); g.wait_for_selector('#wl.on'); ok(title(g).startswith('First'), 'pasted private link shows it')
    g = mk(IOS); g.goto(BASE + '/#k=' + KEY); g.wait_for_selector('#wl.on'); ok(title(g).startswith('First'), 'private link on a new phone shows it')
    # someone already using the app (a phone from before this version: key, no flag)
    g = mk(IOS, init=f"if(!sessionStorage.x){{sessionStorage.x=1;localStorage.setItem('sw.key','\"{KEY}\"')}}"); g.goto(BASE + '/'); g.wait_for_selector('.top'); time.sleep(.4); ok(not on(g), 'existing phone never sees it')
    g.reload(); g.wait_for_selector('.top'); time.sleep(.3); ok(not on(g), 'existing phone still never sees it')
    g.locator('.tab', has_text='Settings').click(); time.sleep(1.2)   # Settings redraws once the list of phones arrives
    g.get_by_role('button', name='Show the welcome card').scroll_into_view_if_needed(); time.sleep(.4); g.screenshot(path=f'{SHOTS}/wl-settings.png')
    g.get_by_role('button', name='Show the welcome card').click(); g.wait_for_selector('#wl.on'); ok(title(g).startswith('First') and g.locator('.sheet').count() == 0, 'Settings button opens it again')
    g.click('[data-act="wlHere"]'); g.click('[data-act="wlGo"]'); g.locator('.tab', has_text='Supplies').click(); ok('on' in g.locator('.tab', has_text='Supplies').get_attribute('class'), 'app works after')
    # looking around, then joining
    g = mk(IOS); g.goto(BASE + '/'); g.click('[data-act="solo"]'); g.wait_for_selector('#wl.on'); ok(title(g) == 'Get started' and 'stays on this phone' in g.inner_text('#wl'), 'looking around: Get started with a note'); fits(g, 'solo')
    g.click('[data-act="wlGo"]'); g.reload(); g.wait_for_selector('.top'); time.sleep(.3); ok(not on(g), 'looking around: once only')
    g.evaluate("__scarce.put('item','itx',{name:'Kept',qty:1,sm:1,price:5})")
    g.locator('.tab', has_text='Settings').click(); g.locator('[data-act="joinNow"]').click(); g.fill('#wName', 'Solo'); g.fill('#wCode', invite()); g.click('[data-act="join"]'); g.wait_for_selector('#wl.on')
    ok(title(g).startswith('First'), 'joining later shows the Home Screen steps'); time.sleep(1.5)
    ok(g.evaluate("__scarce.items().some(i=>i.name==='Kept') && __scarce.Q().size===0"), 'pieces added while looking around are kept and synced')
    ok(not errors, 'no page errors ' + ' | '.join(errors[:3])); b.close()
print(f'{n - fails}/{n} welcome checks passed'); sys.exit(1 if fails else 0)
