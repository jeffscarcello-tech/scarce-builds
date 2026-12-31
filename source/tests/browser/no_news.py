"""Import this after Playwright: the tests start with what's-new switched off, so its card never lies over what they tap.
whatsnew.test.mjs tests the card itself."""
from playwright.sync_api import Browser
_ctx, _page = Browser.new_context, Browser.new_page
OFF = "try{localStorage.setItem('sw.lastBuild','off')}catch(e){}"
def new_context(self, *a, **k):
    c = _ctx(self, *a, **k); c.add_init_script(OFF); return c
def new_page(self, *a, **k):
    p = _page(self, *a, **k); p.add_init_script(OFF); return p
Browser.new_context, Browser.new_page = new_context, new_page
