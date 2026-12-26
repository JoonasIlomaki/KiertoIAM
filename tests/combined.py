"""Integration check on a temporary synthetic history. Takes the test export from tests/upgrade.py."""
import sys,json,os
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 p=b.new_page(offline=True,viewport=dict(width=1536,height=864));p.set_default_timeout(12000)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 v=p.evaluate
 source='tests/fixtures/KiertoIAM-1.4.1.html' if '--legacy' in sys.argv else 'tests/fixtures/KiertoIAM-1.5.html' if '--v15' in sys.argv else 'KiertoIAM-1.7.html'
 p.goto(Path(source).resolve().as_uri())
 raw=Path(sys.argv[1]).read_text()
 old=json.loads(raw)
 v("""raw=>{
 restoreState(unpack(raw));save();
 const verify=(value,msg)=>{if(!value)throw Error(msg)};
 const passed=()=>{gradeChange(true);verify(run().passed,feedback);save()};
 begin(20,false);ca.review=true;
 auth.answers=['SG-Drivers','Eero Laakso','Fleet Manager','Depot','Windows','Browser','Compliant device','8','Report-only','Ei'];auth.submitted=true;passed();
 begin(21,true);ca.test={...caScenario};auth.answers=['1','1','Phishing-resistant MFA','Requirements not met'];auth.submitted=true;passed();
 begin(22,false);ca.rows[4].state='On';done('Update policy','Protect finance');verify(run().passed,'policy');
 begin(23,false);ca.rows.push(caBase(ca.next++,'Dispatch · Secure routes',{include:['G1'],resources:['Dispatch Portal'],mfa:true,device:true}));ca.test={...caScenario,uid:'U101',resource:'Dispatch Portal'};passed();
 dashboard();verify(book.slots.slice(0,24).every(r=>r.passed),'all');
 }""",raw)
 assert ('24 / 24' if '--legacy' in sys.argv or '--v15' in sys.argv else '24 / 25') in p.inner_text('.learn')
 print(v('[storageKey,localStorage.getItem(storageKey)?.length,active,book.slots.filter(Boolean).length]'));p.wait_for_timeout(900);p.reload();assert ('24 / 24' if '--legacy' in sys.argv or '--v15' in sys.argv else '24 / 25') in p.inner_text('.learn')
 p.click('#backup')
 with p.expect_download() as dl:p.click('#export')
 data=dl.value.path().read_bytes();obj=json.loads(data)
 if len(sys.argv)>2:Path(sys.argv[2]).write_bytes(data)
 assert obj['book']['past']==old['book']['past']
 for i,r in enumerate(old['book']['slots']):
  item=__import__('copy').deepcopy(obj['book']['slots'][i]);item['copy']=dict(item['copy']);item['copy'].pop('ca')
  if '--legacy' not in sys.argv and '--v15' not in sys.argv:
   item['copy'].pop('reportDoc');del item['copy']['directory']['paid'][4:]
  assert item==r
 p.click('#wipe');p.click('#replace');p.click('#backup')
 p.set_input_files('#file',dict(name='all.json',mimeType='application/json',buffer=data))
 p.click('#reviewRestore');p.click('#replace')
 print(v('[storageKey,localStorage.getItem(storageKey)?.length,active,book.slots.filter(Boolean).length]'));p.wait_for_timeout(900);p.reload()
 now=v('bundle()')
 if now!=obj:
  print('after',v("[localStorage.length,storageKey,localStorage.getItem(storageKey)?.length,document.querySelector('#warning').innerText,active]"))
  def diff(a,b,path):
   if a==b:return
   if type(a)==type(b)==dict:
    for k in a:diff(a[k],b.get(k),path+'.'+k)
   elif type(a)==type(b)==list and len(a)==len(b):
    for i,elem in enumerate(a):diff(elem,b[i],path+'['+str(i)+']')
   else: print(path,str(a)[:50],str(b)[:50])
  diff(now,obj,'data')
 assert now==obj
 p.click('#tasks');assert ('24 / 24' if '--legacy' in sys.argv or '--v15' in sys.argv else '24 / 25') in p.inner_text('.learn')
 v('localStorage.removeItem(storageKey)');p.reload();assert v('bundle()')==obj
 p.click('#backup');p.click('#wipe');p.click('#replace');p.reload();assert v('!logs().length && !sessionStorage.getItem(reloadKey)')
 assert not errors,errors
 print('24/24 graded, reload, export, original 20 preserved, wipe, JSON restore, reload passed')
