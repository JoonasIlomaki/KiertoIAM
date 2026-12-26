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
 p.goto(Path('tests/fixtures/KiertoIAM-1.3-RC.html').resolve().as_uri())
 click('#tasks');click('[data-start="0"]')
 assert v('users.length===50 && active===0')
 assert p.is_visible('nav .target')
 wrong();click('#toggle');assert not p.locator('.target').count();click('#toggle')
 nav();click('#new');click('#create')
 assert p.is_visible('#alias.target')
 f('#alias','aino.saari');f('#display','Aino Saari');snap('basics')
 click('#nextTab');f('#first','Aino');f('#last','Saari');f('#job','Transport Coordinator');sel('#dep','Logistics');sel('#country','Finland')
 click('#go');click('#go');check();snap('pass');assert v('run().hints===2')
 click('#advance');wrong();assert v('users.length===51')
 click('#m365');click('td button');click('#assign');sel('#pick','U151');click('#submit');check()
 click('#advance');wrong();nav();click('#new');click('#invite');f('#email','leo.virta@kumppani.example');f('#guestName','Leo Virta');click('#submit');click('#submit');check()
 click('#advance');wrong();nav();pick('Mira Kivi');click('#assigned');click('#addRole');sel('#role','9');click('#submit');sel('#kind','Active');f('#reason','temporary');click('#submit')
 assert not v('run().passed') and 'aktiivinen' in p.inner_text('.issue')
 click('#retry');click('#submit');click('nav a[href^="#Roles"]');pick('Attribute Definition Reader');click('#addRole');sel('#pick','U133');click('#submit');click('#submit');check()
 click('#advance');wrong();nav()
 for name in ['Siiri Havu','Tuomas Aho','Elmo Salmi']:
  create(name,name.lower().replace(' ','.'));click('td button');click('#edit');click('#props');sel('#dep','Logistics');sel('#country','Finland');click('#go');click('#go')
 assert not v('run().passed') and 'CSV' in p.inner_text('.issue')
 click('#retry');click('#submit');good=download('#coach-okSample');bad=download('#coach-badSample');click('#files');assert download('#okSample')==good;close()
 nav();click('#operations');click('#bulk');upload('#csv','bad.csv',bad);p.wait_for_selector('#error:text("Duplicate")')
 upload('#csv','fixed.csv',good);p.wait_for_selector('#report:text("3 users")');click('#submit');check();click('#advance')
 assert '5 / 5' in p.inner_text('.learn')

 c=click;s=sel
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
 c('#tasks');c('[data-start="5"]');create('Northwest Sales','Microsoft 365','U127','U151');passed()
 c('#advance');nav();c('#groupAction');f('#gname','Guest Users');s('#membership','Dynamic User');s('#rule',index=1);c('#submit');passed()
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

 c('#tasks');assert v("book.slots.slice(0,10).every(r=>r.passed)")
 def nav(text):c('nav a:text-is("'+text+'")')
 def tab(text):c('.authTabs a:text-is("'+text+'")')
 def answer(values):
  for i,val in enumerate(values):
   q='#response'+str(i)
   if p.locator(q).evaluate('e=>e.tagName')=='SELECT':s(q,label=str(val))
   else:f(q,str(val))
 def close():p.keyboard.press('Escape');p.wait_for_timeout(100)
 def passed():assert v('run().passed') and p.is_visible('#advance'),v('feedback')
 def start(n):
  c('#tasks');c('[data-'+('start' if n%2 else 'solo')+'="'+str(n)+'"]')
  assert v('active')==n
  if n%2:assert p.is_visible('#step')
  else:assert not p.locator('.target').count()
 def yes(x):return 'Kyllä' if x else 'Ei'
 for n in range(10,20):
  print(n,flush=True)
  start(n);a=v('auth')
  if n==10:
   answer([a['threshold'],a['seconds'],'Salasanavirheitä']);c('#verify')
   assert not v('run().passed')
  if n<12:nav('Authentication methods');tab('Password protection')
  elif n<16:
   nav('Password reset')
   if n>12:tab(['','Authentication methods','Registration','Notifications'][n-12])
  elif n==16:nav('All users');c('#perUser')
  else:nav('Multifactor authentication');tab('Account lockout' if n==18 else 'Additional cloud-based MFA settings')
  if n==10:
   p.reload();p.wait_for_selector('#response0')
   assert v('active===10&&!run().passed')
   c('#policySave');assert 'denied' in p.inner_text('#heading');close()
   values=[a['threshold'],a['seconds'],'Salasanavirheitä']
  elif n==11:
   c('input[name=au-custom][value=Yes]');f('#au-terms','a');c('#policySave');assert '4–16' in p.inner_text('#authError')
   f('#au-terms','KiertoPiha\nKuormaAuto');c('#policySave');assert not v('run().passed')
   f('#au-terms','Ajovuoro\nKiertoLog\nKiertopiha\nKuormaAuto');c('#policySave');passed();continue
  elif n==12:values=['Selected',p.locator('#au-group option:checked').inner_text().split(' · ')[0],'Ei']
  elif n==13:
   values=[a['required']]+[yes(x) for x in a['methods']]
   answer(values);c('#verify');assert not v('run().passed')
   c('.auth a:text-is("Authentication methods policy")')

   p.screenshot(path=str(Path(__import__('tempfile').gettempdir())/'sspr.png'))
  elif n==14:values=[yes(a['register']),a['days'],'Palautustietoja']
  elif n==15:values=[yes(a['notify']),yes(a['admin'])]
  elif n==16:
   c('[name=mUser][value=U101]');c('#enableM');c('#submit');assert not v('run().passed')
   c('[name=mUser][value=U102]');c('#disableM');c('#submit');passed();continue
  elif n==17:values=[a['network'],yes(a['federated']),yes(a['network'].startswith('192.'))]
  elif n==18:values=[a['denials'],a['counter'],a['unblock'],'MFA-hylkäys']
  elif n==19:values=[yes(a['apps']),yes(a['remember']),a['period']]
  assert not v('run().passed')
  assert v("document.documentElement.scrollWidth<=innerWidth")
  bad=values.copy();bad[-1]=('Ei' if values[-1]=='Kyllä' else 'Kyllä') if values[-1] in ['Kyllä','Ei'] else {10:'MFA-hylkäyksiä',14:'Lukitusta',18:'Salasanavirhe'}.get(n,77)
  answer(bad);c('#verify');c('#verify');assert not v('run().passed')
  answer(values);c('#verify');passed()
 c('#tasks');assert v('book.slots.every(r=>r.passed)')
 c('#backup')
 with p.expect_download() as dl:c('#export')
 raw=dl.value.path().read_bytes();old=json.loads(raw)
 if len(sys.argv)>1 and sys.argv[1].endswith('.json'):Path(sys.argv[1]).write_bytes(raw)
 p.goto(Path('KiertoIAM-1.7.html').resolve().as_uri())
 print('before',len(raw),old['version'],len(old['book']['slots']))
 restore(raw);print('after',v('[book.slots.filter(Boolean).length,active,localStorage.getItem(storageKey)?.length]'));p.reload();c('#tasks');print('reload',p.inner_text('.learn')[:205])
 assert '20 / 25' in p.inner_text('.learn')
 saved=v('bundle()')
 assert saved['version']==9 and saved['book']['past']==old['book']['past']
 assert len(saved['book']['slots'])==25 and saved['book']['slots'][20:]==[None]*5
 saved['sandbox'].pop('ca');saved['sandbox'].pop('reportDoc');del saved['sandbox']['directory']['paid'][4:]
 assert saved['sandbox']==old['sandbox']
 for i,r in enumerate(saved['book']['slots'][:20]):
  r['copy'].pop('ca');r['copy'].pop('reportDoc');del r['copy']['directory']['paid'][4:]
  assert r==old['book']['slots'][i]
 assert not errors,errors
 print('1.3 RC -> 1.6 migration passed, 20 completed labs, history and sandbox intact')
