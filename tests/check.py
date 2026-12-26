import os
from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 p=b.new_page(offline=True,viewport={'width':1366,'height':768});p.set_default_timeout(10000)
 errors=[];net=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('request',lambda r:net.append(r.url.split(':')[0]))
 p.goto(Path('KiertoIAM-1.7.html').resolve().as_uri())
 print(b.version,errors,p.locator('h1').inner_text())
 p.screenshot(path='home2.png')
 p.fill('#search','mira kivi');p.click('[data-result="0"]');assert 'Privileged Role Administrator' in p.inner_text('dialog');p.keyboard.press('Escape')
 p.fill('#search','');p.click('nav a[href="#Users"]');p.wait_for_selector('#filter')
 p.select_option('#filter','Guest');assert p.locator('tbody tr').count()==5
 p.click('#clear');p.click('th button >> nth=0');p.click('#next');assert '11–20' in p.inner_text('.foot')
 p.fill('#local','maki');assert 'Ella Mäki' in p.inner_text('tbody')
 for a,n in [('Groups',15),('Roles',16),('Devices',25),('Enterprise',10),('Conditional',6),('Licenses',6),('Active',45)]:
  if a=='Conditional':
   p.click('nav a[href^="#Conditional"]');p.click('.ca a[href="#Policies"]');p.wait_for_selector('[data-edit]');assert p.locator('[data-edit]').count()==6
   p.click('[data-edit="4"]');p.click('#pCancel');continue
  p.click('a[href^="#'+a+'"] >> nth=0');p.wait_for_function('n=>document.querySelector(".foot")?.innerText.includes("of "+n)',arg=n)
  p.click('td button >> nth=0');p.click('dialog button')
 print(errors,net);assert not errors and net==['file']
 c=p.click;f=p.fill;t=p.inner_text
 p.on('pageerror',lambda e:print(e))
 c('#entra');c('nav a[href="#Users"]');c('#new');c('#create');c('#go');assert 'username' in t('#error')
 f('#alias','AADA.AALTO');c('#go');assert 'already' in t('#error')
 f('#alias','aino.saari');f('#display','  ');c('#go');assert 'required' in t('#error')
 f('#display','Aino Saari');p.screenshot(path='basic2.png')
 c('#props');p.fill('#dep','Logistics');p.select_option('#country','Finland');c('#go');assert 'Aino Saari' in t('#summary');c('#go')
 assert 'Created' in t('#notice') and 'Aino Saari' in t('tbody')
 c('td button');assert 'Finland' in t('dialog');c('#edit');f('#display','Peruttu');c('#cancel');assert 'Peruttu' not in t('tbody')
 c('td button');c('#edit');c('#props');f('#job','Transport Coordinator');c('#basic');c('#enabled');c('#go');c('#go')
 c('td button');assert 'Transport Coordinator' in t('dialog') and p.locator('#detail dd').all_text_contents().count('No')
 c('#remove');c('#cancel');assert 'Aino Saari' in t('dialog');c('#remove');c('#confirm');assert 'Deleted' in t('#notice') and p.evaluate('users.length')==50
 c('#new');c('#create');f('#display','<img src=x onerror=alert(1)>');f('#alias','test');c('#go');c('#go');assert not p.locator('img').count()
 f('#search','<img');assert not p.locator('img').count();f('#search','Aada Aalto');c('[data-result="0"]');c('#remove');c('#confirm')
 assert p.evaluate("data.Licenses[0].Available===4 && data.Groups[0].Owner==='Unassigned' && data.Devices[0].Owner==='Unassigned' && data.Groups[0].Members===16 && data['Roles & admins'][0]['Assigned users and groups']==='Leena Suomi'")
 p.reload();p.wait_for_selector('#new');assert p.evaluate('users.length===50 && data.Licenses[0].Available===4')
 assert not errors and set(net)=={'file'}
 print('Alpha 2 regression passed')
 import json
 assert t('#storage')=='Saved locally'
 c('#backup');p.screenshot(path='backup3.png')
 with p.expect_download() as dl:c('#export')
 raw=dl.value.path().read_bytes();payload=json.loads(raw)
 assert len(payload['sandbox']['users'])==50
 def upload(buf):p.set_input_files('#file',dict(name='test.json',mimeType='application/json',buffer=buf))
 c('#reset');c('#cancel');assert p.evaluate('data.Licenses[0].Available')==4
 c('#reset');c('#replace');assert p.evaluate("data.Licenses[0].Available===3 && data.Groups[0].Owner==='Aada Aalto' && serial===151")
 p.reload();c('#backup')
 for case in ['bad','version','duplicate','extra','license']:
  x=json.loads(raw)
  if case=='version':x['version']=8
  if case=='duplicate':x['sandbox']['users'].append(x['sandbox']['users'][0])
  if case=='extra':x['sandbox']['users'][0]['password']='test'
  if case=='license':x['sandbox']['users'][0]['licenses']=[9]
  upload(b'{' if case=='bad' else json.dumps(x).encode());p.wait_for_selector('#preview:text("Virheellinen")')
  assert p.evaluate('serial===151')
 upload(raw);c('#reviewRestore');c('#cancel');assert p.evaluate('serial===151')
 upload(raw);c('#reviewRestore');c('#replace')
 assert p.evaluate('bundle()')==payload
 p.reload();assert p.evaluate('bundle()')==payload
 c('a[href="#Users"]');p.wait_for_selector('#new');assert not p.locator('img').count()
 p.evaluate("Storage.prototype.setItem=()=>{throw new Error('quota')};true")
 c('#new');c('#create');f('#alias','test3');f('#display','Test 3');c('#go');c('#go')
 assert t('#storage')=='Session only' and p.is_visible('#warning')
 c('#backup')
 with p.expect_download() as dl:c('#export')
 assert len(json.loads(dl.value.path().read_bytes())['sandbox']['users'])==51
 p.close()
 url=Path('KiertoIAM-1.7.html').resolve().as_uri()
 p=b.new_page(offline=True);p.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw Error()}})");p.goto(url)
 assert p.is_visible('#warning') and p.evaluate('users.length===50')
 p.close()
 import tempfile
 with tempfile.TemporaryDirectory() as prof:
  for i in range(2):
   ctx=pw.chromium.launch_persistent_context(prof,executable_path=os.getenv('CHROMIUM'),offline=True)
   p=ctx.new_page();p.goto(url+'#Users');p.set_default_timeout(10000)
   if i==0:
    p.click('#new');p.click('#create');p.fill('#alias','aino.saari');p.fill('#display','Aino Saari');p.click('#go');p.click('#go')
   else:assert p.evaluate('users.length===51 && users[50].name==="Aino Saari"')
   ctx.close()
 print('Alpha 3 passed')
