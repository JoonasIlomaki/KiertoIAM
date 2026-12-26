from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 p=b.new_page(offline='online' not in sys.argv,viewport={'width':1366,'height':768})
 p.set_default_timeout(10000)
 errors=[];net=[]
 p.on('pageerror',lambda e: (print('Error',e),errors.append(str(e))))
 p.on('request',lambda r:net.append(r.url.split(':')[0]))
 def click(x):
  p.click(x);p.wait_for_timeout(60)
 def snap(name):
  if 'online' not in sys.argv:p.screenshot(path=str(Path(__import__('tempfile').gettempdir())/(name+'.png')))
 def download(id):
  with p.expect_download() as dl:click(id)
  return dl.value.path().read_bytes()
 def upload(id,name,buf):p.set_input_files(id,dict(name=name,mimeType='application/octet-stream',buffer=buf))
 def check():
  assert v("run().passed") and p.is_visible('#advance'),v("feedback")
 def wrong():
  click('#verify');assert p.is_visible('.issue') and not v('run().passed')
 def nav():click('nav a[href="#Users"]')
 def pick(q):f('#local',q);click('td button')
 def close():p.keyboard.press('Escape');p.wait_for_timeout(60)
 def create(name,login):
  click('#new');click('#create');f('#alias',login);f('#display',name);click('#go');click('#go')
 v=p.evaluate;f=p.fill;sel=p.select_option
 p.goto(Path(sys.argv[1] if len(sys.argv)>1 else 'tests/fixtures/KiertoIAM-1.0-beta.html').resolve().as_uri()+'#Users');create('Pihla Puro','pihla.puro')
 click('#backup');legacy=download('#export')
 p.goto(Path('KiertoIAM-1.7.html').resolve().as_uri());click('#backup');upload('#file','beta.json',legacy);click('#reviewRestore');click('#replace')
 migrated=json.loads(legacy);migrated.update(version=3,app='1.0')
 for user in migrated['users']:user['nickname']=user['upn'].split('@')[0]
 migrated['reportDoc']=v('emptyReport()');migrated['ca']=v('newCA()');migrated['auth']=v('freshAuth(users)');migrated['directory']=v('freshGroups(users)');assert v('pack()')==migrated
 snap('sandbox');click('#tasks');snap('dashboard');click('[data-start="0"]')
 assert v('users.length===50 && active===0')
 assert p.is_visible('nav .target')
 wrong();click('#toggle');assert not p.locator('.target').count();click('#toggle')
 nav();click('#new');click('#create')
 assert p.is_visible('#alias.target')
 f('#alias','aino.saari');f('#display','Aino Saari');snap('basics')
 click('#nextTab');f('#first','Aino');f('#last','Saari');f('#job','Transport Coordinator');f('#dep','Logistics');sel('#country','Finland')
 click('#go');click('#go');check();snap('pass');assert v('run().hints===2')
 click('#advance');wrong();assert v('users.length===51')
 click('#m365');click('td button');click('#assign');sel('#pick','U151');click('#submit');check()
 click('#advance');wrong();nav();click('#new');click('#invite');f('#email','leo.virta@kumppani.example');f('#guestName','Leo Virta');click('#submit');click('#submit');check()
 click('#advance');wrong();nav();pick('Mira Kivi');click('#assigned');click('#addRole');sel('#role','9');click('#submit');sel('#kind','Active');f('#reason','temporary');click('#submit')
 assert not v('run().passed') and 'aktiivinen' in p.inner_text('.issue')
 click('#retry');click('#submit');click('nav a[href^="#Roles"]');pick('Attribute Definition Reader');click('#addRole');sel('#pick','U133');click('#submit');click('#submit');check()
 click('#advance');wrong();nav()
 for name in ['Siiri Havu','Tuomas Aho','Elmo Salmi']:
  create(name,name.lower().replace(' ','.'));click('td button');click('#edit');click('#props');f('#dep','Logistics');sel('#country','Finland');click('#go');click('#go')
 assert not v('run().passed') and 'CSV' in p.inner_text('.issue')
 click('#retry');click('#submit');good=download('#coach-okSample');bad=download('#coach-badSample');click('#files');assert download('#okSample')==good;close()
 nav();click('#operations');click('#bulk');upload('#csv','bad.csv',bad);p.wait_for_selector('#error:text("Duplicate")')
 upload('#csv','fixed.csv',good);p.wait_for_selector('#report:text("3 users")');click('#submit');check();click('#advance')
 assert '5 / 5' in p.inner_text('.learn')
 snap('allpassed');click('[data-solo="1"]');click('#submit');assert not p.locator('.target').count()
 click('#m365');click('nav a[href="#Active"]');pick('aino.saari');click('#lic');click('[name=sku][value="0"]');click('#submit');check()
 assert not v('run().hints')
 click('#tasks');assert v("book.slots.slice(0,5).every(s=>s.passed)")
 click('#sandbox');assert v('pack()')==migrated
 click('#backup');full=download('#export');click('#reset');click('#replace');assert v('users.length===50 && book.slots.slice(0,5).every(s=>s.passed)')
 click('#backup');click('#wipe');click('#cancel');click('#wipe');click('#replace')
 assert v('logs().length===0')
 click('#backup');damaged=json.loads(full);damaged['book']['slots'][4]['imported']=['U999'];upload('#file','bad.json',json.dumps(damaged).encode());p.wait_for_selector('#preview:text("Virheellinen")')
 assert v('logs().length===0')
 upload('#file','copy.json',full);click('#reviewRestore');click('#replace');p.reload()
 assert v('bundle()')==json.loads(full)
 click('#tasks');click('[data-resume="4"]');check()
 click('#tasks');click('[data-solo="0"]');click('#submit');click('#toggle');click('#toggle')
 p.reload();assert v('active===0 && run().hints===1 && !run().open')
 click('#sandbox');assert v('pack()')==migrated
 for width,height in [(1920,1080),(911,512),(780,600),(1280,720)]:
  p.set_viewport_size(dict(width=width,height=height));click('#tasks');click('[data-resume="0"]');click('#toggle');nav();click('#new');click('#create');f('#alias','aino.saari');click('#props');snap('width'+str(width));close();click('#toggle')
 assert not errors and set(net)=={'file'},net
 print('Passed · 5 lessons, isolated workspaces, transfer, redo, hints, dashboard, negative tests, viewports',b.version)
