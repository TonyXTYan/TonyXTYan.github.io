from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from urllib.parse import unquote,urlsplit
from threading import Thread
from playwright.sync_api import sync_playwright
import argparse
parser=argparse.ArgumentParser(description="Browser smoke test against four built native sites")
parser.add_argument('--kit',action='append',required=True,metavar='NAME=BUILD')
parser.add_argument('--chromium',required=True)
parser.add_argument('--screenshots',type=Path,default=None)
args=parser.parse_args()
hub=Path(__file__).resolve().parents[1]
roots={k:Path(v).resolve() for k,v in (s.split('=',1) for s in args.kit)}
assert set(roots)=={'QMKit','SRKit','GRKit','EMKit'}
if args.screenshots: args.screenshots.mkdir(parents=True,exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
    def translate_path(self,path):
        parts=unquote(urlsplit(path).path).strip('/').split('/')
        if parts[0] in roots:
            return str(roots[parts[0]].joinpath(*parts[1:]))
        return str(hub.joinpath(*parts))
    def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
with sync_playwright() as p:
    for width,height in [(1366,900),(390,844),(320,640)]:
      for theme in ('native','plain'):
        browser=p.chromium.launch(executable_path=args.chromium,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--single-process'])
        page=browser.new_page(viewport={'width':width,'height':height},reduced_motion='reduce')
        errors=[];missing=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('response',lambda r:missing.append(r.url) if r.status>=400 and r.url.startswith(base) else None)
        page.goto(base+'/PhysicsKits/?layout='+theme+'&theme=light')
        page.wait_for_function("document.querySelectorAll('#groups .lab-entry').length>=90")
        actual=page.locator('#resultStatus').inner_text()
        assert '109 of 109' in actual,actual
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        featured=page.locator('#featured-labs .lab-entry').count()
        new=page.locator('#new-labs .lab-entry').count()
        assert featured==new and featured>0,(featured,new)
        button=page.locator('#browseOptions > summary')
        button.click()
        page.locator('#browseOptions .browse-tools').wait_for(state='visible')
        page.locator('input[name=theme][value=dark]').check()
        page.locator('#closeView').click()
        page.locator('#browseOptions .browse-tools').wait_for(state='hidden')
        assert page.locator('html').get_attribute('data-theme')=='dark'
        page.locator('[data-kit=EMKit]').click()
        assert '10 of 109' in page.locator('#resultStatus').inner_text()
        page.locator('#labSearch').fill('nmr')
        page.wait_for_function("document.querySelector('#resultStatus').textContent.startsWith('1 of')")
        info=page.locator('#groups .about-lab:visible');info.click()
        assert page.locator('#groups .entry-info:visible').count() or page.locator('.entry-info:visible').count()
        page.locator('#groups .save-lab:visible').click()
        assert page.locator('#groups .save-lab:visible').get_attribute('aria-pressed')=='true'
        page.locator('#labSearch').fill('')
        page.wait_for_function("document.querySelector('#resultStatus').textContent.startsWith('10 of')")
        if args.screenshots: page.screenshot(path=str(args.screenshots/f'hub-{width}-{theme}.png'),animations='disabled')
        assert not errors,errors
        assert not missing,missing
        print(width,theme,'visible cards, pinned rows',featured,new,'view/search/save/info passed',flush=True)
        browser.close()
server.shutdown()
