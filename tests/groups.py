from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json,sys
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 p=b.new_page(offline=True,viewport=dict(width=int(sys.argv[1]) if len(sys.argv)>1 else 1366,height=768))
 p.set_default_timeout(10000)
 errors=[];net=[]
 p.on('pageerror',lambda e:(errors.append(str(e)),print(e)))
 p.on('request',lambda r:net.append(r.url.split(':')[0]))
 def c(q):
  p.click(q);p.wait_for_timeout(65)
 def download():
  c('#backup')
  with p.expect_download() as dl:c('#export')
  return dl.value.path().read_bytes()
 def restore(raw):
  c('#backup');p.set_input_files('#file',dict(name='trial.json',mimeType='application/json',buffer=raw));c('#reviewRestore');c('#replace')
 def esc():p.keyboard.press('Escape');p.wait_for_timeout(70)
 v=p.evaluate;f=p.fill;s=p.select_option
 def nav():c('#entra');c('nav a[href="#Groups"]')
 def group(name):nav();f('#local',name);c('td button')
 def pick(k,id):c('#'+k+' summary');c('#'+k+' input[value="'+id+'"]')
 def create(name,typ='Security',owner=None,member=None):
  nav();c('#groupAction');s('#gtype',typ);f('#gname',name);f('#gdesc','Training')
  if owner:pick('owners',owner)
  if member:pick('members',member)
  if typ=='Microsoft 365':assert p.input_value('#gmail')=='northwestsales'
  c('#submit')
 def passed():
  assert v('run().passed'),v('feedback')
 def add(name,k,id):
  group(name);c('[data-gt="'+k+'"]');c('#addPeople');c('#'+k.lower()+' input[value="'+id+'"]');c('#submit');esc()
 def remove(name,k,id):
  group(name);c('[data-gt="'+k+'"]');c('[data-remove="'+id+'"]');c('#submit');esc()
 def sku(id,i=0):
  c('#m365');c('#groupAction');s('#gsku',str(i));s('#gpick',str(id));c('#submit')
 def direct(name,i=3):
  c('#m365');c('nav a[href="#Active"]');f('#local',name);c('td button');c('#lic');c('[name=sku][value="'+str(i)+'"]');c('#submit')
 p.goto(Path('tests/fixtures/KiertoIAM-1.0-RC2.html').resolve().as_uri())
 c('#tasks');c('[data-solo="1"]');c('#m365');c('td button');c('#assign');s('#pick','U151');c('#submit');passed()
 old=download()
 p.goto(Path('KiertoIAM-1.7.html').resolve().as_uri());restore(old)
 assert v('book.slots[1].passed && book.slots.length===25')
 assert json.loads(old)['sandbox']['users']==v('sandbox.users')
 c('#tasks');c('[data-start="5"]');create('Northwest Sales','Microsoft 365','U127','U151');passed()
 c('#advance');nav();c('#groupAction');f('#gname','Guest Users');s('#membership','Dynamic User');c('#editRule');s('#ruleProperty','userType');s('#ruleOperator','-eq');s('#ruleValue','Guest');c('#ruleSave');c('#submit');passed()
 assert v('directory.rows.at(-1).members.length===5')
 c('#advance');create('Route Planning');assert not v('run().passed')
 c('nav a[href="#Users"]');f('#local','Chris Green');c('td button');c('#userGroups');c('#addMembership');f('#queryGroup','Route');s('#chooseGroup','16');c('#submit');esc();passed()
 c('#advance');assert v("who()==='U127' && rights().includes(5)")
 create('Marketing',owner='U127');sku(16);esc()
 assert v('data.Licenses[0].Assigned===37 && !run().passed')
 add('Marketing','Members','U151');passed()
 assert v('data.Licenses[0].Assigned===38')
 c('#advance');assert '4 / 4' in p.inner_text('.learn')
 c('[data-solo="9"]');c('nav a[href="#Users"]');c('#new');c('#create');f('#alias','DominiqueK');f('#display','Dominique Koch');c('#props');s('#country','Finland');c('#go');c('#go')
 direct('Dominique');add('Dispatch Plus','Members','U151')
 assert v('paths(users.at(-1),3).length===2 && data.Licenses[3].Assigned===7 && !run().passed')
 direct('Dominique');passed()
 c('#sandbox');create('One',member='U101');create('Two',member='U101')
 sku(16,3);esc();sku(17,3);esc();direct('Aada Aalto')
 assert v('paths(users[0],3).length===3 && data.Licenses[3].Assigned===7')
 remove('One','Members','U101');remove('Two','Members','U101')
 assert v("paths(users[0],3).join()==='Direct' && data.Licenses[3].Assigned===7")
 add('One','Members','U101');direct('Aada Aalto')
 assert v("paths(users[0],3)[0].startsWith('Inherited') && data.Licenses[3].Assigned===7")
 remove('One','Members','U101');assert v('data.Licenses[3].Assigned===6')
 s('#actor','Global Reader');nav();c('#groupAction');assert 'denied' in p.inner_text('#heading');esc()
 sku(16);assert 'denied' in p.inner_text('#heading');esc()
 s('#actor','Groups Administrator');group('Two');c('[data-gt="Properties"]');f('#gname','Two revised');c('#submit')
 assert v("directory.rows.at(-1).name==='Two revised' && events.filter(x=>x.Result==='Denied').length>=2")
 sku(1,3);assert 'CountViolation' in p.inner_text('#detail');esc()
 assert v('data.Licenses[3].Available===0')
 c('#m365');c('td button >> nth=3');c('#productGroups');c('[data-unlicense="1"]');c('#submit');esc()
 assert v('data.Licenses[3].Available===4')
 group('Two revised');c('#deleteGroup');c('#submit');assert v('groups.length===16')
 raw=download();esc();p.reload();assert v('bundle()')==json.loads(raw)
 c('#backup');c('#wipe');c('#replace');restore(raw);assert v('bundle()')==json.loads(raw)
 c('#tasks');p.screenshot(path=str(Path(__import__('tempfile').gettempdir())/'gdash.png'),full_page=True)
 assert not errors and set(net)=={'file'},(errors,net)
 print('LAB02 + bonus, RC2 migration and license invariants passed',b.version)
