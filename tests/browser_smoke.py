from pathlib import Path
import contextlib,http.server,socketserver,threading,os,shutil
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class Handler(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(ROOT/'dist'),**kwargs)
 def log_message(self,*args):pass
with socketserver.TCPServer(('127.0.0.1',0),Handler) as server:
 threading.Thread(target=server.serve_forever,daemon=True).start()
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.environ.get("CHROME_PATH") or shutil.which("google-chrome"));page=browser.new_page(viewport={'width':1280,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(f'http://127.0.0.1:{server.server_address[1]}/');page.locator('#rows tr').first.wait_for(state='attached',timeout=60000)
  assert page.locator('#national-current .crossing-card').count() >= 20
  assert not page.locator('#national-current').is_visible()
  assert not page.locator('#rows').is_visible()
  # The chart ships in the initial HTML. Select either side of the reversal.
  chart=page.locator('#replay')
  plan=chart.locator('.rp-plan:visible')
  drive=chart.locator('.rp-drive input:visible')
  assert '35 min faster via Peace Arch' in plan.inner_text()
  assert '15 min wait + 10 min drive = 25 min vs 60 min at Pacific Highway.' in plan.inner_text().replace('\xa0',' ')
  start_url=page.url
  drive.fill('45')
  assert 'Same time either way' in plan.inner_text()
  drive.fill('')
  assert 'Enter whole minutes' in plan.inner_text() and 'Highway' not in plan.inner_text()
  drive.fill('47')
  assert '2 min slower via Peace Arch' in plan.inner_text() and page.url==start_url
  assert '40 min longer to 45 min shorter' in chart.inner_text()
  assert '20:00, Peace Arch 15 min, Pacific Highway 60 min' in chart.locator('[aria-pressed=true]:visible').get_attribute('aria-label')
  chart.locator('.rp-row:visible').first.press('Enter')
  assert '87 min slower via Peace Arch' in plan.inner_text()
  assert '19:40 PDT' in chart.inner_text()
  assert 'Pacific Highway was 40 min shorter' in chart.inner_text()
  assert 'replay=blaine&at=1940#replay' in page.url
  page.reload()
  page.wait_for_selector('#road-search:enabled')
  assert '50 min slower via Peace Arch' in plan.inner_text() and drive.input_value()=='10'
  assert 'Pacific Highway was 40 min shorter' in chart.inner_text()
  page.select_option('#rp-place','niagara')
  assert '26 min faster via Rainbow Bridge' in plan.inner_text()
  assert '12 min longer to 36 min shorter' in chart.inner_text()
  assert 'replay=niagara&at=2100#replay' in chart.locator('.rp-share:visible').get_attribute('href')
  for w in [320,375,673,768,1000,1280]:
   page.set_viewport_size({'width':w,'height':812})
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),w
  chart.locator('.rp-row:visible').last.click()
  assert '10 min slower via Rainbow Bridge' in plan.inner_text()
  assert 'Both crossings reported 4 min' in chart.inner_text()
  chart.locator('summary:visible').click()
  assert chart.locator('li a:visible').count()==3
  chart.locator('a:visible',has_text='Rainbow Bridge').click()
  page.locator('.day-card').first.wait_for()
  assert 'crossing=rainbow-bridge&day=2026-12-24' in page.url
  assert page.input_value('#crossing')=='rainbow-bridge' and page.input_value('#day')=='2026-12-24'
  page.select_option('#rp-place','niagara')
  page.fill('#road-search','Blaine')
  assert page.locator('#road-list [data-id=peace-arch]').count()==1
  page.press('#road-search','ArrowDown')
  page.press('#road-search','Enter')
  assert page.locator('#road-list').is_hidden()
  assert 'replay=' not in page.url
  page.select_option('#crossing','peace-arch')
  page.select_option('#versus','pacific-highway')
  assert page.locator('.port-card').count()==2
  assert page.locator('.port-card.A .hours-link').get_attribute('href')=='./offices/405/'
  page.fill('#detour','17')
  assert page.inner_text('#difference')
  assert 'detour=' not in page.url and 'versus=pacific-highway' in page.url
  page.click('#swap-routes')
  assert page.input_value('#crossing')=='pacific-highway' and page.input_value('#detour')=='0'
  page.reload()
  page.wait_for_selector('#day:enabled',timeout=60000)
  assert page.input_value('#versus')=='peace-arch'
  page.select_option('#versus','')
  assert page.locator('#detour-panel').is_hidden() and page.locator('.port-card').count()==1
  for w in [1280,980,751,390,320]:
   page.set_viewport_size({'width':w,'height':900})
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), w
  page.set_viewport_size({'width':1280,'height':900})
  page.locator('#crossing-province').select_option('ON')
  assert 'Rainbow Bridge' in page.locator('#crossing').inner_text()
  assert 'Peace Arch' not in page.locator('#crossing').inner_text()
  page.locator('#crossing-province').select_option('')
  page.locator('#crossing').select_option('peace-arch')
  assert 'CBSA reported' in page.locator('#answer').inner_text()
  (ROOT/'browser-checks').mkdir(exist_ok=True)
  page.screenshot(path=str(ROOT/'browser-checks/first.png'))
  page.locator('.examples a').first.click()
  page.locator('.day-card').first.wait_for()
  assert page.locator('wait-chart .report-mark').count()==96
  assert page.locator('wait-chart svg').get_attribute('aria-label').endswith('zero to 80 minutes. Exact reports follow.')
  page.locator('wait-chart select').first.select_option(index=0)
  assert page.locator('wait-chart select').first.input_value()=='0'
  assert '80 min' in page.locator('.day-card').first.inner_text()
  assert '40 min' in page.locator('.day-card').last.inner_text()
  page.locator('.day-card summary').first.click()
  assert '12:40' in page.locator('.day-card').first.inner_text()
  page.reload()
  page.locator('.day-card').first.wait_for()
  assert page.locator('#compare').input_value()=='2026-11-27'
  first=page.locator('#day').input_value()
  page.locator('#swap-days').click()
  assert page.locator('#day').input_value()=='2026-11-27'
  assert page.locator('#compare').input_value()==first
  assert 'compare='+first in page.locator('#permalink').get_attribute('href')
  page.locator('#swap-days').click()
  page.locator('#day').select_option('2019-12-26')
  assert 'usable waits' in page.locator('#answer').inner_text()
  page.locator('#latest').click()
  assert not page.locator('.day-card').count()
  page.locator('#national > summary').click()
  save=page.locator('#national-current button[aria-pressed]').first;save.click();assert save.get_attribute('aria-pressed')=='true'
  page.reload();page.locator('#rows tr').first.wait_for(state='attached',timeout=60000)
  assert page.locator('#national-current button[aria-pressed=true]').count()==1
  page.locator('#advanced > summary').click()
  page.locator('#query').fill('zzzz_no_such_record_5938');assert page.locator('#rows tr').count()==0;assert page.locator('#empty').is_visible()
  page.locator('#query').fill('');page.locator('#rows tr button').first.click();assert page.locator('#detail').is_visible()
  with page.expect_download() as download:page.locator('#export').click()
  assert download.value.suggested_filename.endswith('.csv')
  page.locator('#national > summary').click()
  page.locator('#snapshot').select_option(index=1);page.locator('#rows tr').first.wait_for(state='attached',timeout=60000);page.locator('#national-current h2').filter(has_text='Reports in selected capture').wait_for()
  page.locator('#snapshot').select_option(value='archive/2026-11/20261125T080000Z-b99f1cec426d.json.gz')
  page.locator('#changes h3',has_text='25 added · 4 changed · 0 absent').wait_for(state='attached')
  assert page.locator('#changes li').count()==29
  assert 'removed:' not in page.locator('#changes').text_content()
  page.locator('#detail').evaluate('(el)=>el.hidden=true')
  page.locator('body').press('Control+Home');(ROOT/'browser-checks').mkdir(exist_ok=True);page.screenshot(path=str(ROOT/'browser-checks/desktop.png'),full_page=True)
  page.set_viewport_size({'width':390,'height':844});page.screenshot(path=str(ROOT/'browser-checks/mobile.png'),full_page=True)
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'), 'Mobile viewport overflow'
  page.set_viewport_size({'width':320,'height':800})
  page.goto(f'http://127.0.0.1:{server.server_address[1]}/days/')
  page.locator('main li a').first.click()
  page.locator('wait-chart svg').wait_for()
  page.locator('main a').first.click()
  page.locator('.day-card').first.wait_for()
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
  page.screenshot(path=str(ROOT/'browser-checks/days.png'))
  page.locator('#latest').click()
  page.locator('#crossing').select_option('rainbow-bridge')
  page.locator('#past').click()
  assert page.locator('.day-card').count()==1
  page.goto(f'http://127.0.0.1:{server.server_address[1]}/?crossing=peace-arch&day=1999-01-01#quick')
  page.locator('#answer .warning').filter(has_text='unavailable').first.wait_for()
  page.goto(f'http://127.0.0.1:{server.server_address[1]}/#explorer')
  page.locator('#rows tr').first.wait_for()
  page.set_viewport_size({'width':1240,'height':980})
  page.locator('#hours-tab').click()
  page.locator('#bp-plot button').first.wait_for(timeout=60000)
  assert not page.locator('#quick').is_visible() and chart.is_hidden()
  assert page.locator('#bp-place option').count()==29
  assert page.locator('#bp-plot button').count()==24
  assert '30 min' in page.locator('#bp-readout').inner_text()
  assert '0–5 min' in page.locator('#bp-readout').inner_text()
  page.screenshot(path=str(ROOT/'browser-checks/hours.png'))
  page.locator('#bp-place').select_option('sumas')
  page.locator('#bp-title').filter(has_text='Abbotsford').wait_for()
  page.locator('#bp-plot button').nth(13).click()
  assert 'hour=13' in page.url and '50 min' in page.locator('#bp-readout').inner_text()
  page.locator('#bp-am').select_option('7')
  page.locator('#bp-stat').select_option('over')
  page.wait_for_url('**stat=over**')
  page.reload()
  page.locator('#bp-plot button').first.wait_for()
  assert page.locator('#bp-place').input_value()=='sumas'
  assert page.locator('#bp-am').input_value()=='7'
  assert '%' in page.locator('#bp-readout').inner_text()
  page.locator('#traffic-tab').click()
  page.locator('#bp-plot button').first.wait_for()
  assert page.locator('#bp-plot button').count()==12
  assert page.locator('#bp-ca option').count()==210
  assert page.locator('#bp-us option').count()==90
  assert '425,636' in page.locator('#bp-readout').inner_text() and '715,939' in page.locator('#bp-readout').inner_text()
  page.locator('#bp-yearly summary').click()
  assert page.locator('.bp-days div').count()==31
  page.locator('#bp-scale').select_option('share')
  page.locator('#bp-title').filter(has_text='Share').wait_for()
  assert '%' in page.locator('#bp-summary').inner_text()
  page.locator('#bp-ca').select_option('4272')
  page.locator('#bp-summary').filter(has_text='Rainbow Bridge').wait_for()
  page.set_viewport_size({'width':360,'height':800})
  page.locator('#bp-yearly summary').click()
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  page.locator('#bp-title').scroll_into_view_if_needed()
  page.screenshot(path=str(ROOT/'browser-checks/traffic-phone.png'))
  page.locator('#bp-direction').select_option('us')
  page.locator('#bp-measure').wait_for()
  page.locator('#bp-year').select_option('1996')
  page.locator('#bp-title').filter(has_text='1996').wait_for()
  page.locator('#bp-measure').select_option('Trucks')
  page.locator('#bp-summary').filter(has_text='Trucks').wait_for()
  assert page.locator('#bp-yearly button.bp-past').count()==31
  page.locator('#bp-direction').select_option('ca')
  page.locator('#bp-summary').filter(has_text='Rainbow Bridge').wait_for()
  page.locator('#bp-year').select_option('2025')
  page.locator('#bp-title').filter(has_text='2025').wait_for()
  page.locator('#bp-plot button').last.click()
  assert 'No complete total' in page.locator('#bp-readout').inner_text()
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  page.locator('#hours-tab').click()
  page.locator('#bp-readout b').first.wait_for()
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  page.locator('#bp-place').select_option('clair')
  page.locator('#bp-title').filter(has_text='Clair').wait_for()
  assert page.locator('#bp-ay').input_value()=='2014'
  assert '2014-07-28' in page.inner_text('#bp-coverage')
  assert page.locator('#bp-files a').count()==1
  page.locator('#bp-shortcuts a',has_text='Peace Arch').click()
  page.locator('#bp-readout b').first.wait_for()
  assert '117 usable' in page.inner_text('#bp-readout') and '45 min' in page.inner_text('#bp-readout')
  assert page.locator('#bp-files a').count()==24
  page.locator('#bp-shortcuts a',has_text='Coutts').click()
  page.locator('#bp-readout b').first.wait_for()
  assert page.locator('#bp-by').input_value()=='2020'
  assert page.locator('#bp-bm option[value="4"]').evaluate('o=>o.disabled')
  assert '25 min' in page.inner_text('#bp-readout') and '29 usable' in page.inner_text('#bp-readout')
  assert page.locator('#bp-files a').count()==5
  assert page.locator('#bp-files a').last.get_attribute('href').endswith('2020-03-31-fr.csv')
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  page.reload()
  page.locator('#bp-readout b').first.wait_for()
  assert page.locator('#bp-bm').input_value()=='2'
  page.select_option('#bp-ay','2020')
  page.wait_for_url('**ay=2020**')
  assert page.locator('#bp-files a').count()==1
  page.select_option('#bp-by','all')
  page.wait_for_url('**by=all**')
  assert not page.locator('#bp-bm option[value="4"]').evaluate('o=>o.disabled')
  page.locator('#standards-tab').click()
  page.locator('#std-grid button').first.wait_for()
  assert not page.locator('#quick').is_visible() and chart.is_hidden() and not page.locator('#bp-results').is_visible()
  assert page.locator('#std-grid button').count()==79
  assert page.locator('#std-list button').count()==26
  assert '86.83%' in page.inner_text('#std-answer') and '+1.08' in page.inner_text('#std-answer')
  assert '2025-26' in page.inner_text('#std-evidence')
  page.locator('#std-grid button').nth(5).click()
  assert '59.03%' in page.inner_text('#std-answer') and 'No prior-year' in page.inner_text('#std-answer')
  page.locator('#std-month').select_option('2025-10')
  page.locator('#std-list button',has_text='Pacific Highway').click()
  assert '97.04%' in page.inner_text('#std-answer') and 'port=pacific-highway' in page.url
  page.reload()
  page.locator('#std-grid button').first.wait_for()
  assert '97.04%' in page.inner_text('#std-answer') and page.locator('#std-month').input_value()=='2025-10'
  import csv
  for selector,count in [('#std-csv',79),('#std-all',26)]:
   with page.expect_download() as dl:page.locator(selector).click()
   with dl.value.path().open(encoding='utf-8',newline='') as f:
    records=list(csv.DictReader(f))
   assert len(records)==count
   assert any(x['Port of Entry']=='Pacific Highway' and x['Percentage Met Service Standard']=='97.04%' for x in records)
  for w in (320,375,780,1060,1280):
   page.set_viewport_size({'width':w,'height':910})
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  page.screenshot(path=str(ROOT/'browser-checks/standards.png'))
  page.locator('header a[href="./offices/"]').click()
  page.locator('#office-query').fill('1003')
  page.locator('#office-results a',has_text='Fort Erie (Peace Bridge)').click()
  assert 'CBSA office 1003' in page.inner_text('main') and 'NEXUS' in page.inner_text('main')
  assert page.locator('a[href$=".xlsx"]').count()==1
  page.set_viewport_size({'width':320,'height':780})
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  page.locator('a[href="../#province-ON"]').click()
  page.locator('#province-ON').wait_for()
  page.locator('#office-query').fill("Grand Falls")
  page.locator('#office-results a',has_text='Grand Falls, NL').first.click()
  page.locator('a[href="../79/"]').click()
  assert 'Grand Falls, NB' in page.title()
  assert not errors,errors
  page.goto(f'http://127.0.0.1:{server.server_address[1]}/')
  page.click('#trips-tab')
  page.wait_for_selector('#app:not([hidden])')
  # Pin the historical reference to the first edition. A later revision may differ.
  first=page.locator('#edition option').last.get_attribute('value')
  if page.input_value('#edition')!=first:
   page.select_option('#edition',first)
   page.wait_for_function("sha=>location.hash.includes(sha)",arg=first)
  page.select_option('#end','2026-10')
  page.select_option('#base','2024')
  assert page.inner_text('#total').startswith('2,448,384')
  assert '-22.8%' in page.inner_text('#change')
  assert '7 months' in page.inner_text('#streak')
  page.select_option('#region','Ontario')
  page.select_option('#mode','Automobile')
  page.click('#more')
  assert page.locator('#bars button').count()>=50
  with page.expect_download() as result:page.click('#csv')
  assert 'Ontario' in result.value.path().read_text()
  page.reload()
  page.wait_for_selector('#app:not([hidden])')
  assert page.input_value('#region')=='Ontario'
  for width in [320,390,1260]:
   page.set_viewport_size({'width':width,'height':950})
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),width
   (ROOT/'browser-checks').mkdir(exist_ok=True)
   page.screenshot(path=str(ROOT/'browser-checks'/f'trips-{width}.png'))
  assert not errors,errors
  browser.close()
 server.shutdown()
print('Desktop/mobile flows and CSV passed')
