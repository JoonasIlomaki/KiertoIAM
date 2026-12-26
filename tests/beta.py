import os
from playwright.sync_api import sync_playwright
from pathlib import Path
import tempfile,sys
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 p=b.new_page(offline=True,viewport={'width':1366,'height':768});p.set_default_timeout(10000)
 errors=[];net=[]
 p.on('pageerror',lambda e: (print(e),errors.append(str(e))))
 p.on('request',lambda r:net.append(r.url.split(':')[0]))
 def c(x):p.click(x);p.wait_for_timeout(55)
 f=p.fill;t=p.inner_text;v=p.evaluate;sel=p.select_option
 def close():p.keyboard.press('Escape')
 def upload(id,name,buf):p.set_input_files(id,dict(name=name,mimeType='application/octet-stream',buffer=buf))
 def download(id):
  with p.expect_download() as dl:c(id)
  return dl.value.path().read_bytes()
 def page(h):
  p.goto(Path('KiertoIAM-1.7.html').resolve().as_uri()+'#'+h);p.wait_for_selector('#local')
 def openuser(n):
  f('#local',n);c('td button')
 p.goto(Path(sys.argv[1]).resolve().as_uri()+'#Users');c('#new');c('#create');f('#alias','aino.saari');f('#display','Aino Saari');c('#props');sel('#country','Finland');f('#job','Senior Transport Coordinator');c('#go');c('#go');c('#backup');legacy=download('#export')
 page('Users');c('#backup');upload('#file','alpha.json',legacy);c('#reviewRestore');c('#replace')
 assert v('users.length===51 && users.at(-1).id==="U151" && users.at(-1).job==="Senior Transport Coordinator"')
 c('nav a[href="#Users"]');sel('#actor','Global Reader');c('#new');c('#create');assert 'denied' in t('#heading');close()
 sel('#actor','Guest Inviter');c('#new');c('#invite');f('#email','leo@kiertologistiikka.example');c('#submit');assert 'external' in t('#error')
 f('#email','leo.virta@kumppani.example');f('#guestName','Leo Virta');f('#message','private test');c('#submit');c('#submit')
 c('td button');assert 'Pending acceptance' in t('dialog');close()
 assert v('!JSON.stringify(pack()).includes("private test")')
 c('#m365');sel('#actor','License Administrator')
 def assign(uid):
  c('td button');c('#assign');sel('#pick',uid);c('#submit')
 assign('U152');assert 'usage location' in t('#error');close()
 assign('U151');assert v('data.Licenses[0].Available===2')
 c('nav a[href="#Active"]');openuser('aino.saari');c('#lic');c('[name=sku][value="0"]');c('#submit');assert v('data.Licenses[0].Available===3')
 openuser('aino.saari');c('#lic');c('[name=sku][value="0"]');c('#submit');assert v('data.Licenses[0].Available===2')
 c('nav a[href="#Licenses"]');c('td button');c('#unassign');sel('#pick','U151');c('#submit');assert v('data.Licenses[0].Available===3')
 c('#entra');c('nav a[href="#Users"]');openuser('aino.saari');c('#assigned');c('#addRole');sel('#role','1');c('#submit');assert 'denied' in t('#heading');close()
 sel('#actor','Privileged Role Administrator');openuser('aino.saari');c('#assigned');c('#addRole');sel('#role','1');c('#submit');c('#submit');sel('#actor','U151');assert v('rights().length===0')
 sel('#actor','Privileged Role Administrator');openuser('aino.saari');c('#assigned');c('[data-drop]');c('#submit')
 c('nav a[href^="#Roles"]');openuser('License Administrator');c('#addRole');sel('#pick','U151');c('#submit');sel('#kind','Active');c('#submit');assert 'required' in t('#error');f('#reason','training');c('#submit');sel('#actor','U151');assert v('rights().includes(1)')
 c('#m365');assign('U151');assert v('data.Licenses[0].Available===2')
 c('#entra');c('nav a[href="#Users"]');sel('#actor','User Administrator');c('#operations');c('#bulk')
 head=download('#template');rows='"Mäki, Maija",maija@kiertologistiikka.example,SIMULATION_ONLY,Logistics,FI\nOlli Oksa,olli@kiertologistiikka.example,SIMULATION_ONLY,IT,FI\nAnna Aho,anna@kiertologistiikka.example,SIMULATION_ONLY,HR,FI\n'
 upload('#csv','bad.csv',head+rows.replace('anna@','MAIJA@').encode());p.wait_for_selector('#error:text("Duplicate")');assert v('users.length===52')
 upload('#csv','ok.csv',head+rows.encode());p.wait_for_selector('#report:text("3 users")');c('#submit');assert v('users.length===55')
 c('nav a[href^="#Audit"]');assert 'Bulk create' in t('#grid');p.screenshot(path='beta-log.png')
 before=v('pack()');p.reload();assert before==v('pack()')
 c('#backup');raw=download('#export');c('#reset');c('#replace');c('#backup');upload('#file','b.json',raw);c('#reviewRestore');c('#replace');assert before==v('pack()')
 assert not errors and set(net)=={'file'},net
 print('Beta passed',len(before['events']))
 c('#files');bad=download('#badSample');good=download('#okSample');close()
 c('nav a[href="#Users"]');c('#new');c('#invite');f('#email','leo.virta@kumppani.example');f('#guestName','Leo');c('#submit');assert 'already' in t('#error');close()
 c('#operations');c('#bulk');upload('#csv','a.csv',bad);p.wait_for_selector('#error:text("Duplicate")')
 upload('#csv','b.csv',good);p.wait_for_selector('#report:text("3 users")');c('#submit');assert v('users.length===58')
 c('#m365');c('td button');c('#assign');sel('#pick','U153');c('#submit')
 c('td button');c('#assign');sel('#pick','U154');c('#submit')
 assert v('data.Licenses[0].Available===0')
 assign('U155');assert 'Not enough' in t('#error');close()
 c('#entra');p.screenshot(path='beta-home.png')
 assert not errors and set(net)=={'file'},net
 print('Sample CSV and inventory limits passed')
