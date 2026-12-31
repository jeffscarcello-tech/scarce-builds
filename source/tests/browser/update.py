# Update check with real service workers: an open phone sees a newer build, taps Update now, and gets it; then works with no signal.
# Needs serve.mjs started with its stdin piped (write a file path to switch builds). python3 tests/browser/update.py NEWFILE NEWBUILD [width]
import sys, time, subprocess, os
from playwright.sync_api import sync_playwright
import no_news
NEW, NEWB = sys.argv[1], sys.argv[2]; W = int(sys.argv[3]) if len(sys.argv) > 3 else 390
BASE = 'http://127.0.0.1:8788'; KEY = 'k_main_test_1234567890abcdef'
n = fails = 0
def ok(c, m):
    global n, fails; n += 1
    if not c: fails += 1; print('FAIL', m)
    else: print('ok', m)
srv = subprocess.Popen(['node', 'tests/browser/serve.mjs', '8788'], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
while 'READY' not in srv.stdout.readline(): pass
with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width': W, 'height': 844}); ctx.add_init_script("localStorage.setItem('sw.welcome','\"done\"')"); pg = ctx.new_page()
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(BASE + '/#k=' + KEY); pg.wait_for_selector('.top')
    old = pg.evaluate('APP_BUILD'); time.sleep(3)
    ok(not pg.locator('#upd.on').count(), 'no banner while up to date')
    pg.wait_for_function('navigator.serviceWorker.controller !== null', timeout=10000) if False else None
    pg.reload(); pg.wait_for_selector('.top'); time.sleep(1)
    ok(pg.evaluate('!!navigator.serviceWorker.controller'), 'service worker in control')
    srv.stdin.write(NEW + '\n'); srv.stdin.flush(); print(srv.stdout.readline().strip())
    time.sleep(16)   # the Worker keeps its copy up to 15 s
    pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    ok(pg.wait_for_selector('#upd.on', timeout=8000) is not None, 'banner appears when coming back to the app')
    pg.click('#updBtn'); pg.wait_for_function(f"typeof APP_BUILD !== 'undefined' && APP_BUILD === '{NEWB}'", timeout=20000)
    ok(pg.evaluate('APP_BUILD') == NEWB, f'Update now loads the new build ({old} → {NEWB})')
    ok(pg.wait_for_selector('#toast.on', timeout=5000) and 'Updated' in pg.inner_text('#toastTxt'), 'says it updated')
    time.sleep(2); ctx.set_offline(True); pg.reload(); pg.wait_for_selector('.top', timeout=10000)
    ok(pg.evaluate('APP_BUILD') == NEWB, 'opens with no signal (offline copy of the new build)')
    ok(pg.inner_text('#pill') in ('No signal', 'This phone only') or 'waiting' in pg.inner_text('#pill'), 'pill: ' + pg.inner_text('#pill'))
    ok(not errs, 'no page errors ' + ' | '.join(errs[:3]))
    b.close()
srv.terminate()
print(f'{n - fails}/{n} update checks passed'); sys.exit(1 if fails else 0)
