"""Offline v1.6 acceptance. Argument = synthetic completed v1.5 backup."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import tempfile, os, sys, json, copy
with tempfile.TemporaryDirectory() as profile,sync_playwright() as pw:
 errors=[];requests=[]
 def launch():
  global ctx,p,c,f,s,v
  ctx=pw.chromium.launch_persistent_context(profile,executable_path=os.getenv('CHROMIUM'),offline=True,viewport=dict(width=1366,height=768))
  p=ctx.new_page();p.set_default_timeout(4500)
  p.on('pageerror',lambda e:(errors.append(str(e)),print(e.stack)))
  p.on('request',lambda r:requests.append(r.url.split(':')[0]))
  p.goto(Path('KiertoIAM-1.7.html').resolve().as_uri())
  c,f,s,v=p.click,p.fill,p.select_option,p.evaluate
 def restore(raw):
  c('#backup');p.set_input_files('#file',dict(name='trial.json',mimeType='application/json',buffer=raw))
  c('#reviewRestore');c('#replace')
 def equivalent(old):
  new=v('bundle()')
  assert new['version']==9 and len(new['book']['slots'])==25
  assert new['book']['slots'].pop()==None
  for d in [new['sandbox']]+[r['copy'] for r in new['book']['slots']]:
   assert d.pop('reportDoc')==dict(draft={},saved={},checked=False)
   assert d['directory']['paid'][4:]==[[],[]]
   del d['directory']['paid'][4:]
  assert new['book']==old['book'] and new['sandbox']==old['sandbox']
 launch()
 raw=Path(sys.argv[1]).read_bytes();old=json.loads(raw)
 assert old['version']==8 and all(r['passed'] for r in old['book']['slots'])
 v("raw=>localStorage.setItem('KiertoIAM:directory:v8',raw)",raw.decode())
 c('#backup');c('#review15');c('#replace');equivalent(old)
 assert v("localStorage.getItem('KiertoIAM:directory:v8')")==raw.decode()
 ctx.close();launch();equivalent(old)
 restore(raw);equivalent(old)
 print('v8 local + JSON, separate keys, complete 24-slot comparison after browser restart OK')
 c('#tasks');assert '24 / 25' in p.inner_text('.learn')
 c('[data-solo="24"]');c('#openReport')
 assert v("!document.querySelector('#doc-job').value&&!document.querySelector('#doc-state').value")
 f('#doc-job','Test');c('#docCheck');assert 'Save' in p.inner_text('#docMsg')
 c('#docSave');f('#doc-job','New');c('#docClose')
 p.reload();c('#openReport');assert p.input_value('#doc-job')=='New'
 p.once('dialog',lambda d:d.accept());c('#docDiscard');assert p.input_value('#doc-job')=='Test'
 c('#docCheck');assert 'What If' in p.inner_text('#docMsg')
 c('#docClose')
 assert v("()=>{const r=rights();return active===24&&r.includes(4)}")
 s('#actor','Lab administrator');v("editor()");assert 'Access denied' in p.inner_text('#panel')
 c('#panelReport');assert p.input_value('#doc-job')=='Test';c('#docClose');p.keyboard.press('Escape')
 s('#actor','Global Reader')
 c('nav a:text-is("Conditional Access")');c('.ca a[href="#Policies"] >> nth=0');c('#whatIf')
 for k,val in v('reviewCase').items():
  if k=='resource':
   c('#sim-resource');f('#appSearch',val);s('#appList',val);c('#submit')
  elif k=='ip':f('#sim-ip',val)
  else:s('#sim-'+k,val)
 c('#runCA');assert 'No enforced policy' in p.inner_text('#caOutput')
 c('#openReport');c('#docCheck');assert 'Puuttuu 16' in p.inner_text('#docMsg'),p.inner_text('#docMsg')
 p.screenshot(path=str(Path(__import__('tempfile').gettempdir())/'report16.png'))
 for k,val in dict(job='Driver',usage='Finland',owner='Aki Alava',members=12,threshold=10,seconds=60,required=2,network='192.0.2.0/24',on=1,observe=0).items():f('#doc-'+k,str(val))
 for k,val in dict(license='Direct',custom='No',scope='Selected',state='Report-only',applies='No',decision='No enforced policy').items():s('#doc-'+k,val)
 for i in [0,1,2]:c('[data-method="%d"]'%i)
 c('#docSave');c('#docCheck');assert 'Korjattavaa 1' in p.inner_text('#docMsg'),p.inner_text('#docMsg')
 f('#doc-on','0');c('#docSave');c('#docCheck')
 assert v('run().passed&&!run().hints'),v('feedback')
 assert p.is_disabled('#docSave') and p.is_disabled('#doc-job')
 assert v("""()=>{const t=structuredClone(pack());t.auth.seconds++;return !!gradeReview(t,false)&&!assessReport(t,t.reportDoc.saved).find(r=>r.key==='seconds').ok}""")
 c('#docClose');c('#tasks');assert '25 / 25' in p.inner_text('.learn')
 c('#backup')
 with p.expect_download() as dl:c('#export')
 data=dl.value.path().read_bytes();c('#wipe');c('#replace');restore(data);p.reload()
 assert v('bundle().book')==json.loads(data)['book']
 assert v("()=>{openReport({immediate:false});return !$('docCheck')}")
 c('#docClose')
 v('begin(24,true,true)');p.wait_for_selector('#step')
 assert v('run().hints===1&&run().open&&!Object.keys(reportDoc.saved).length')
 c('#tasks');assert '25 / 25' in p.inner_text('.learn')
 assert not errors and set(requests)=={'file'},(errors,requests)
 print('Report draft, discard, deny, partial, wrong, valid, changed environment, hidden feedback, 25 tasks, guided retry, restore OK')
 ctx.close()
