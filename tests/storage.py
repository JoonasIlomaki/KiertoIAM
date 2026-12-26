"""Use an isolated persistent profile. Optional argument is a generated V1.3 test fixture."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import tempfile,sys,json,os
with sync_playwright() as pw,tempfile.TemporaryDirectory() as profile:
 def open_profile():
  ctx=pw.chromium.launch_persistent_context(profile,executable_path=os.getenv('CHROMIUM'),offline=True)
  p=ctx.new_page()
  p.set_default_timeout(12000)
  p.goto(Path('KiertoIAM-1.7.html').resolve().as_uri())
  return ctx,p
 ctx,p=open_profile()
 if len(sys.argv)>1:raw=Path(sys.argv[1]).read_text()
 else:
  p.goto(Path('tests/fixtures/KiertoIAM-1.3-RC.html').resolve().as_uri())
  raw=p.evaluate("()=>{for(let i=0;i<20;i++)begin(i,false);return JSON.stringify(bundle())}")
  p.goto(Path('KiertoIAM-1.7.html').resolve().as_uri())
 old=json.loads(raw)
 p.evaluate("raw=>localStorage.setItem('KiertoIAM:directory:v6',raw)",raw)
 p.click('#backup');p.click('#reviewLocal');p.click('#replace')
 def compare():
  snap=p.evaluate("JSON.parse(localStorage.getItem(storageKey))")
  assert snap['version']==9
  assert p.evaluate("localStorage.getItem('KiertoIAM:directory:v6')")==raw
  assert snap['book']['slots'][20:]==[None]*5
  assert snap['book']['past']==old['book']['past']
  for i,s in enumerate(old['book']['slots']):
   c=snap['book']['slots'][i]
   c['copy'].pop('ca');c['copy'].pop('reportDoc');del c['copy']['directory']['paid'][4:]
   if not s['passed']:c['time']=s['time']
   assert c==s,(i,s['passed'])
  assert p.evaluate('book.slots.filter(Boolean).length')==20
 compare()
 p.wait_for_timeout(900)
 p.reload();compare();ctx.close()
 ctx,p=open_profile();compare();print('Persistent profile 1.3 local restore, 20 workspaces, restart OK')
 p.click('#backup');p.set_input_files('#file',dict(name='trial.json',mimeType='application/json',buffer=raw.encode()));p.click('#reviewRestore');p.click('#replace')
 p.wait_for_timeout(900)
 p.reload();compare();ctx.close()
 ctx,p=open_profile();compare();ctx.close()
 print('Persistent profile JSON import, reload, restart OK')
