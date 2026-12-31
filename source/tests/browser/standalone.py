# Pretend to be a Home Screen app on an iPhone with a notch: standalone display mode + a 59 px safe area at the top.
import sys, time
from playwright.sync_api import sync_playwright
import no_news
KEY='k_main_test_1234567890abcdef'
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=3,service_workers='block'); ctx.add_init_script("localStorage.setItem('sw.welcome','\"done\"')")
    ctx.add_init_script("""const o=window.matchMedia.bind(window);window.matchMedia=q=>q.includes('standalone')?{matches:true,media:q,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}}:o(q);""")
    pg=ctx.new_page(); pg.goto('http://127.0.0.1:8787/#k='+KEY); pg.wait_for_selector('.top')
    # CSS media query can't be faked by matchMedia, so emulate it the honest way: apply the standalone rules with a safe area
    pg.add_style_tag(content=':root{--safe-t:59px} .top{padding-top:calc(59px + 30px)} .sheet{max-height:calc(100vh - 59px - 40px)}')
    pg.evaluate('fitTop && fitTop()') if False else pg.evaluate('window.dispatchEvent(new Event("resize"))')
    time.sleep(0.5)
    r=pg.evaluate("[document.querySelector('.brand b').getBoundingClientRect().top, document.querySelector('.top').getBoundingClientRect().bottom, document.querySelector('main').firstElementChild.getBoundingClientRect().top]")
    print('name top, header bottom, content top:', r)
    pg.screenshot(path='/tmp/sa1.png'); pg.locator('[data-act="settings"]').click(); time.sleep(0.6)
    print('sheet top:', pg.evaluate("document.querySelector('.sheet').getBoundingClientRect().top"))
    pg.screenshot(path='/tmp/sa2.png'); b.close()
