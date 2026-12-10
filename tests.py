from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
import os,sys
from playwright.sync_api import sync_playwright,expect

class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass

with ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=Path(__file__).resolve().parent)) as server:
    Thread(target=server.serve_forever,daemon=True).start()
    origin=f'http://127.0.0.1:{server.server_port}'
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),headless=True)
        for width in (390,1280):
            page=browser.new_page(viewport={'width':width,'height':920})
            errors,requests=[],[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.on('request',lambda r:requests.append(r.url))
            page.goto(origin)
            assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
            expect(page.get_by_role('heading',name='FarmDirect')).to_be_visible()
            page.locator('#name').fill('Guava')
            page.locator('#category').select_option('Fruit')
            page.locator('#price').fill('25.50')
            page.locator('#stock').fill('2')
            page.get_by_role('button',name='Save listing').click()
            expect(page.get_by_role('heading',name='Guava')).to_be_visible()
            page.locator('#filter').select_option('Vegetables')
            expect(page.get_by_role('heading',name='Guava')).to_have_count(0)
            page.locator('#filter').select_option('Fruit')
            page.locator('#q').fill('guava')
            expect(page.locator('#catalogue article')).to_have_count(1)
            button=page.get_by_role('button',name='Add one unit of Guava')
            button.click();button.click()
            expect(button).to_be_disabled()
            expect(page.locator('#total')).to_contain_text('51.00')
            page.get_by_role('button',name='Remove one unit of Guava').click()
            expect(page.locator('#total')).to_contain_text('25.50')
            page.reload()
            expect(page.locator('#total')).to_contain_text('25.50')
            page.get_by_role('button',name='Record sample order').click()
            expect(page.locator('#history')).to_contain_text('Guava × 1')
            expect(page.get_by_role('status')).to_contain_text('Nothing was purchased or sent')
            card=page.locator('#catalogue article').filter(has=page.get_by_role('heading',name='Guava'))
            expect(card).to_contain_text('1 in stock')
            card.get_by_role('button',name='Edit listing').click()
            page.locator('#stock').fill('3')
            page.get_by_role('button',name='Save changes').click()
            expect(card).to_contain_text('3 in stock')
            if len(sys.argv)>1:page.screenshot(path=sys.argv[1]+f'/interface-{width}.png',full_page=True)
            page.on('dialog',lambda d:d.accept())
            card.get_by_role('button',name='Remove listing').click()
            expect(card).to_have_count(0)
            expect(page.locator('#history')).to_contain_text('Guava × 1')
            assert not errors and all(url.startswith(origin) for url in requests)
            print(f'PASS {width}: listing, filters, stock, paise totals, basket persistence, local order, removal, no external requests')
            page.close()
        browser.close()
