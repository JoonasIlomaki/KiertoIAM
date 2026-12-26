from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 p=b.new_page(offline=True);p.set_default_timeout(2500);errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.goto(Path('KiertoIAM-1.7.html').resolve().as_uri())
 c=p.click;v=p.evaluate
 v('begin(24,false)');c('nav a[href="#Users"]');c('#openReport')
 for w in [1886,1366,800]:
  p.set_viewport_size(dict(width=w,height=850))
  c('td button:text-is("Arvi Koski")')
  p.fill('#doc-job','Driver')
  print(w,p.locator('#panel').bounding_box(),p.locator('#configDialog').bounding_box())
  assert v("()=>{let a=$('panel').getBoundingClientRect(),b=$('configDialog').getBoundingClientRect();return a.right<=b.left+1||a.bottom<=b.top+1}")
  c('#docSave');c('#paneContent form button');p.wait_for_selector('body > #configDialog[open]')
  assert p.input_value('#doc-job')=='Driver'
 c('nav a[href="#Groups"]');c('#groupAction');c('#docClose');p.keyboard.press('Escape')
 p.reload();c('#openReport');assert p.input_value('#doc-job')=='Driver'
 assert not errors,errors
 print('OK')
