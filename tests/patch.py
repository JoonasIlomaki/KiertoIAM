from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 p=b.new_page(offline=True,viewport=dict(width=1366,height=768))
 errors=[];p.on('pageerror',lambda e:(errors.append(str(e)),print(e)))
 v=p.evaluate;c=p.click;p.set_default_timeout(10000)
 p.goto(Path('KiertoIAM-1.7.html').resolve().as_uri())
 assert v("lessons.length===25")
 v("""()=>{begin(20,true);location.hash='What If'}""")
 p.wait_for_selector('#runCA')
 p.locator('#step').filter(has_text='Palaa Policies').wait_for()
 assert 'Users and groups' in p.inner_text('#responses')
 c('.ca a[href="#Policies"]');c('[data-edit="4"]')
 p.locator('#step').filter(has_text='Assignments').wait_for()
 v("begin(21,true)");v("location.hash='What If'");p.wait_for_selector('#runCA')
 for key,val in v('caScenario').items():
  if key=='resource':
   c('#sim-resource');p.select_option('#appList',val);c('#submit')
  elif key!='ip':p.select_option('#sim-'+key,val)
 c('#runCA');c('#verify')
 assert 'IP address' in p.inner_text('.issue')
 c('#toggle');assert 'IP address' not in p.inner_text('.issue')
 c('#toggle');p.fill('#sim-ip','198.51.100.42');assert v('!ca.test')
 c('#runCA');assert 'Control check' in p.inner_text('#caOutput')
 assert 'lukumäärä' in p.inner_text('#responses')
 print('guided, solo, stale analysis, labels OK')
 raw=Path(sys.argv[1]).read_bytes()
 obj=json.loads(raw)
 c('#backup');p.set_input_files('#file',dict(name='trial.json',mimeType='application/json',buffer=raw))
 c('#reviewRestore');c('#replace')
 assert v('bundle()')==obj
 c('#tasks');assert '24 / 25' in p.inner_text('.learn')
 for i in range(10):
  p.reload()
  assert v('bundle()')==obj,(i,v('[active,locked,history.state]'))
 print('10 reloads OK')
 v('localStorage.removeItem(storageKey)');p.reload()
 assert v('bundle()')==obj
 c('#backup');c('#wipe');c('#replace');p.reload()
 assert v('!logs().length&&!sessionStorage.getItem(reloadKey)&&!locked')
 assert not errors,errors
 print('restore, fallback, erase OK',b.version)
