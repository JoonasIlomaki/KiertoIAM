"""Profile, role and license paths, named location boundaries. Synthetic directory only."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 p=b.new_page(offline=True,viewport=dict(width=1366,height=768))
 errors=[];p.on('pageerror',lambda e:(errors.append(str(e)),print(e.stack)))
 p.set_default_timeout(5000);p.goto(Path('KiertoIAM-1.7.html').resolve().as_uri())
 c,f,s,v=p.click,p.fill,p.select_option,p.evaluate
 def nav(item):c('nav a[href="#'+item+'"]');p.wait_for_function('x=>page===x',arg='Users' if item=='Active' else item)
 def pick(item):f('#local',item);c('td button:text-is("'+item+'")')
 def esc():p.keyboard.press('Escape')
 nav('Users');c('#new');c('#create');f('#alias','maija.test');f('#display','Maija Testi')
 c('#derive');f('#nickname','mt');c('#props')
 for k,x in dict(company='Testi Oy',employeeId='K-200',office='Turku',region='Suomi',dep='New dept',first='Maija',last='Testi',job='Shift lead').items():f('#'+k,x)
 s('#country','Finland');c('#go');assert 'Testi Oy' in p.inner_text('#summary')
 c('#go');p.reload();pick('Maija Testi');assert 'K-200' in p.inner_text('#detail')
 c('#edit');f('#nickname','mt2');c('#props');f('#office','Salo');c('#go');c('#go')
 assert v("users.at(-1).office==='Salo'&&users.at(-1).nickname==='mt2'&&users.at(-1).department==='New dept'")
 c('#new');c('#invite');f('#email','test@guest.example');f('#guestName','Test Guest')
 c('#fields summary');f('#company','Guest partner');f('#dep','Vendor');f('#first','Test');s('#country','Sweden')
 c('#submit');c('#submit');p.reload()
 assert v("users.at(-1).type==='Guest'&&users.at(-1).company==='Guest partner'&&users.at(-1).country==='Sweden'&&users.at(-1).department==='Vendor'")
 print('Member & Guest properties, custom department, edit and restart OK')
 nav('Groups');s('#actor','Groups Administrator');c('#groupAction');assert p.is_disabled('#protected');esc()
 s('#actor','Privileged Role Administrator');c('#groupAction');f('#gname','Night duty');c('#protected')
 assert p.is_disabled('#membership');c('#members summary');c('#members input[value=U151]');c('#submit')
 def roles():
  pick('Night duty');c('[data-gt="Assigned roles"]')
 roles();c('#addRole');f('#roleSearch','reports');assert v("!$('role').options[13].hidden&&$('role').options[1].hidden")
 s('#role','12');c('#submit');c('#submit');s('#actor','U151')
 assert not v('rights().includes(12)')
 s('#actor','Privileged Role Administrator');roles();c('[data-drop]');c('#submit')
 roles();c('#addRole');s('#role','1');c('#submit');s('#kind','Active');c('#submit');assert 'required' in p.inner_text('#error')
 f('#reason','Night operations');c('#submit');p.reload();s('#actor','U151')
 assert v("rights().includes(1)&&unpack(JSON.stringify(bundle())).sandbox.directory.rows.at(-1).grants.length===1")
 roles();c('[data-drop]');c('#submit');assert 'Access denied' in p.inner_text('#heading');esc()
 s('#actor','Lab administrator');nav('Users');pick('Maija Testi');c('#assigned');assert 'Inherited' in p.inner_text('#detail');esc()
 print('Group assignment, Eligible, Active, search, inherited rights, justification, denied removal OK')
 c('#m365');c('td button:text-is("Microsoft 365 Business Standard")');c('#productGroups');c('#assignGroup');s('#gpick','16');c('#submit');esc()
 nav('Active');pick('Maija Testi');c('#lic');c('[name=sku][value="4"]');c('[name=sku][value="5"]');c('#submit')
 assert v("data.Licenses[4].Assigned===1&&data.Licenses[5].Assigned===1&&paths(users[50],4).length===2")
 pick('Maija Testi');c('#lic');c('[name=sku][value="4"]');c('#submit');p.reload()
 assert v("data.Licenses[4].Assigned===1&&paths(users[50],4).length===1&&!users[50].licenses.includes(4)")
 c('#entra');nav('Groups');roles();c('[data-drop]');c('#submit');s('#actor','U151');assert not v('rights().includes(1)')
 print('New products, direct + inherited seat, removal and refresh OK')
 assert v("""()=>{
  const d=initial(-1),q=caBase(99,'Range',{state:'On',include:['G8'],resources:['Fleet Manager'],net:[nets[2]],block:true});
  d.ca.rows=[q];
  const check=(ip,country='Finland')=>analyzeCA(d,{...caScenario,ip,country}).decision;
  if(check('203.0.113.127')!=='No enforced policy'||check('203.0.113.128')!=='Block access'||check('')!=='Incomplete inputs')return false;
  q.outside=['Finland'];if(check('203.0.113.129')!=='No enforced policy'||check('203.0.113.129','Sweden')!=='Block access')return false;
  q.exclude=['U106'];return check('203.0.113.129','Sweden')==='No enforced policy';
 }""")
 assert v("""()=>{
  const d=initial(-1),q=caBase(99,'Layer',{state:'On',include:['U106'],exclude:['G8'],resources:['Fleet Manager'],mfa:true});
  d.ca.rows=[q];const test=()=>analyzeCA(d,caScenario).results[0];
  if(test().match||test().reason!=='User or group excluded')return false;
  q.exclude=[];if(!test().match)return false;
  q.platform=['Android'];return !test().match && test().reason.includes('platform');
 }""")
 assert not errors,errors
 print('CIDR /25, missing input, country and user exclusion OK')
