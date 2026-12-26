from pathlib import Path
from playwright.sync_api import sync_playwright
import json,os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 p=b.new_page(offline=True,viewport=dict(width=1366,height=768))
 p.set_default_timeout(10000)
 errors=[];net=[]
 p.on('pageerror',lambda e:(errors.append(str(e)),print(e)))
 p.on('request',lambda r:net.append(r.url.split(':')[0]))
 def c(q):
  p.click(q);p.wait_for_timeout(75)
 v=p.evaluate;f=p.fill;s=p.select_option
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
 p.goto(Path('KiertoIAM-1.7.html').resolve().as_uri())
 def policies():
  nav('Conditional Access');c('.ca a[href="#Policies"] >> nth=0')
 def simulate(d):
  for key,val in d.items():
   if key=='resource':
    c('#sim-resource');f('#appSearch',val);s('#appList',val);c('#submit')
   elif key=='ip':f('#sim-ip',val)
   else:s('#sim-'+key,val)
  c('#runCA')
 def fit():assert v('document.documentElement.scrollWidth<=innerWidth')
 start(20);policies()
 correct=['SG-Drivers','Eero Laakso','Fleet Manager','Depot','Windows','Browser','Compliant device',8,'Report-only','Ei']
 answer(correct);c('#verify');assert not v('run().passed')
 c('[data-edit="4"]');c('[data-sec="0"]');fit()
 print(v('[caTarget("G8",pack()),caTarget("U107",pack()),caTarget("U106",pack()),analyzeCA(pack(),caScenario).results.map(r=>r.reason)]'))
 p.screenshot(path=str(Path(__import__('tempfile').gettempdir())/'editor14.png'))
 c('#pSave');assert v("events[0].Result==='Denied'");close()
 answer(correct[:-1]+['Kyllä']);c('#verify');assert not v('run().passed')
 answer(correct);c('#verify');passed()
 print('review ok')
 start(21);policies();c('#whatIf')
 x=v('caScenario');simulate(dict(x,ip='256.1.1.1'));assert p.inner_text('#simError')
 simulate(dict(x,ip='192.0.2.15'));answer([1,1,'Phishing-resistant MFA','Requirements not met']);c('#verify');assert not v('run().passed')
 simulate(x);fit();print(p.inner_text('#caOutput')[:250])
 p.locator('#caOutput').scroll_into_view_if_needed();p.screenshot(path=str(Path(__import__('tempfile').gettempdir())/'what14.png'))
 answer([1,1,'Phishing-resistant MFA','Requirements met']);c('#verify');assert not v('run().passed')
 answer([1,1,'Phishing-resistant MFA','Requirements not met']);c('#verify');passed()
 print('what if ok')
 start(22);policies()
 def state(id,status):
  c('[data-edit="'+str(id)+'"]');c('[name=pState][value="'+status+'"]');c('#pSave')
 state(5,'Report-only');assert not v('run().passed')
 state(5,'On');passed();assert v("events[0].Activity==='Update policy'&&events[0].Result==='Success'")
 print('state ok')
 def create():
  c('#newCA');c('#pSave');assert p.inner_text('#pError')
  f('#pName','Dispatch · Secure routes')
  c('[data-sec="0"]');c('[data-array="include"][value="G1"]')
  c('[data-sec="1"]');c('[data-array=resources][value="Dispatch Portal"]')
  c('[data-sec="4"]');c('#p-mfa');c('#p-device');fit();c('#pSave')
 start(23);policies();create()
 assert v('ca.rows.length===7&&!run().passed')
 c('#whatIf');simulate(x);assert not v('run().passed')
 simulate(dict(x,uid='U101',resource='Dispatch Portal'));passed()
 print('create ok')
 c('#tasks');assert '4 / 25' in p.inner_text('.learn')
 c('#sandbox');s('#actor','License Administrator');nav('Conditional Access');assert 'Insufficient privileges' in p.inner_text('.ca')
 s('#actor','Conditional Access Administrator');policies();create()
 state(7,'On');state(7,'Off')
 p.reload();policies();assert v("ca.rows[6].state==='Off'")
 c('[data-options="7"]');c('#removeCA');c('#submit')
 assert v("ca.rows.length===6&&events[0].Activity==='Delete policy'")
 print('sandbox ok')
 v("""()=>{
 const c=pack(),go=(opts={})=>analyzeCA(c,{...caScenario,...opts}),verify=(val,msg)=>{if(!val)throw Error(msg)};
 verify(!go().results[4].match,'off');
 verify(!go({uid:'U107'}).results[3].match,'excluded user');
 verify(!go({ip:'192.0.2.99'}).results[3].match,'excluded depot');
 verify(go({method:'Passkey (FIDO2)'}).decision==='Requirements met','passkey');
 verify(go({client:'Other clients'}).decision==='Block access','block');
 verify(go({sign:'Low'}).decision==='No enforced policy','report-only');
 let q=c.ca.rows[3];q.state='On';q.mfa=true;
 verify(go({method:'Passkey (FIDO2)'}).decision==='Requirements not met','AND');
 q.join='OR';verify(go({method:'Passkey (FIDO2)'}).decision==='Requirements met','OR');
 verify(go().decision==='Requirements not met'&&go().hours===8,'multiple');
 q.net=['Sweden'];verify(!go().results[3].match&&go({country:'Sweden'}).results[3].match,'country');
 q.except=['Fleet Manager'];verify(!go({country:'Sweden'}).results[3].match,'resource');
 q.except=[];q.net=[];q.risk=['High'];verify(!go().results[3].match&&go({risk:'High'}).results[3].match,'risk');
 q.risk=[];c.directory.rows.find(g=>g.id===8).members=[];verify(!go().results[3].match,'live membership')
 }""")
 c('#backup')
 with p.expect_download() as dl:c('#export')
 raw=dl.value.path().read_bytes();obj=json.loads(raw)
 c('#wipe');c('#replace');c('#backup')
 invalid=json.loads(raw);invalid['sandbox']['ca']['rows'][0]['state']='Invalid'
 def upload(buf):p.set_input_files('#file',dict(name='trial.json',mimeType='application/json',buffer=buf))
 upload(json.dumps(invalid).encode());p.wait_for_selector('#preview:text("Virheellinen")')
 upload(raw);c('#reviewRestore');c('#replace');p.reload()
 assert v('bundle()')==obj
 assert not errors and set(net)=={'file'},errors
 print('CA offline 4/4, policy CRUD, roles, evaluator, history and restore OK',b.version)
