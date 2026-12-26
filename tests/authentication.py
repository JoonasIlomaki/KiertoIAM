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
   assert not p.locator('#coach .issue').count()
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
 c('#tasks');assert '10 / 25' in p.inner_text('.learn')
 c('#sandbox');s('#actor','License Administrator');nav('Password reset')
 assert 'Insufficient privileges' in p.inner_text('.auth')
 s('#actor','Global Reader');s('#au-scope','All');c('#policySave');close()
 assert v("auth.scope==='Selected' && events[0].Result==='Denied'")
 s('#actor','Authentication Policy Administrator');s('#au-scope','None');c('#policySave')
 assert v("auth.scope==='None' && auth.group===0")
 nav('Password reset');s('#au-scope','All');c('#policySave')
 assert v("auth.scope==='All'&&auth.group===0")
 s('#au-scope','Selected');c('#policySave');assert 'Select' in p.inner_text('#authError')
 s('#au-group','8');c('#policySave');tab('Registration');f('#au-days','90');c('#policySave')
 nav('All users');c('#perUser');c('[name=mUser][value=U102]');c('#enforceM');c('#submit')
 assert v("auth.mfa.U102==='Enforced'&&auth.days===90&&auth.group===8")
 c('#backup')
 with p.expect_download() as dl:c('#export')
 raw=dl.value.path().read_bytes();obj=json.loads(raw)
 c('#wipe');c('#replace');c('#backup')
 invalid=json.loads(raw);invalid['sandbox']['auth']['days']=-1
 def upload(buf):p.set_input_files('#file',dict(name='trial.json',mimeType='application/json',buffer=buf))
 upload(json.dumps(invalid).encode());p.wait_for_selector('#preview:text("Virheellinen")')
 upload(raw);c('#reviewRestore');c('#replace');p.reload()
 assert v('bundle()')==obj
 assert not errors and set(net)=={'file'},errors
 print('Authentication 10/10, negative grading, role denial, reload, reset, invalid & valid restore, offline passed',b.version)
