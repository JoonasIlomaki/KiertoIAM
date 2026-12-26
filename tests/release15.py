"""Offline v1.5 acceptance tests. Optional argument: synthetic 1.4.1 JSON."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json, tempfile, os, sys

url=Path('KiertoIAM-1.7.html').resolve().as_uri()
with sync_playwright() as pw, tempfile.TemporaryDirectory() as profile:
    errors,requests=[],[]
    def launch():
        global ctx,p,v,c,f,s
        ctx=pw.chromium.launch_persistent_context(profile,offline=True,executable_path=os.getenv('CHROMIUM'),viewport={'width':1180,'height':780})
        p=ctx.new_page()
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.on('request',lambda r:requests.append(r.url.split(':')[0]))
        p.set_default_timeout(6000)
        p.goto(url)
        v,c,f,s=p.evaluate,p.click,p.fill,p.select_option
    launch()
    def nav(name):c('nav a[href="#'+name+'"]')
    def tab(name):
        c('.authTabs a:text-is("'+name+'")')
        p.wait_for_selector('.authTabs a[aria-current=page]:text-is("'+name+'")')
    def choose(name):
        c('#sim-resource')
        f('#appSearch',name)
        s('#appList',name)
        c('#submit')
    nav('Conditional%20Access');tab('Policies')
    c('#newCA');f('#pName','Road test')
    c('[data-sec="0"]');c('[data-array=include][value=U108]')
    c('[data-sec="1"]');f('[aria-label="Search Include"]','swa')
    assert p.locator('[data-array=resources]:visible').count()==1
    c('[data-array=resources][value="Sway"]')
    c('[data-sec="4"]');c('[name=access][value=block]')
    c('[name=pState][value=On]');c('#pSave')
    c('#whatIf')
    s('#sim-uid','U108');s('#sim-platform','Windows');s('#sim-client','Browser')
    c('#sim-resource')
    assert p.locator('#appList option').count()>10
    assert 'Microsoft Admin Portals' not in p.inner_text('#appList')
    f('#appSearch','nonsense');c('#submit');assert p.inner_text('#error')
    c('#back');choose('Sway')
    assert not p.input_value('#sim-country') and not p.input_value('#sim-ip')
    c('#runCA');assert 'KiertoIAM · Block access' in p.inner_text('#caOutput')
    c('#clearResource');assert not p.inner_text('#caOutput')
    c('#runCA');assert 'Target resource' in p.inner_text('#simError')
    choose('Exchange Online');c('#runCA')
    assert 'KiertoIAM · Block access' not in p.inner_text('#caOutput')
    choose('Fleet Manager');c('#runCA')
    assert 'Missing network information' in p.inner_text('#caOutput')
    f('#sim-ip','invalid');c('#runCA');assert 'IPv4' in p.inner_text('#simError')
    f('#sim-ip','198.51.100.42');c('#runCA')
    assert 'Missing network information' not in p.inner_text('#caOutput')
    assert v('document.documentElement.scrollWidth<=innerWidth')
    assert v("""()=>{
      const d=pack(), x={...caScenario,ip:'',country:''}, q=caBase(99,'Policy',{state:'On',include:['All users'],resources:['Office 365'],except:['Exchange Online'],block:true});
      const match=resource=>analyzeCA({...d,ca:{rows:[q]}},{...x,resource}).results[0].match;
      if (!match('Sway')||match('Exchange Online')||match('Dispatch Portal'))return false;
      q.resources=['Microsoft Admin Portals'];
      return match('Azure portal')&&!match('Sway')&&!validCase({...x,resource:'Microsoft Admin Portals'});
    }""")
    print('CA search, Sway, optional fields, exclusions, suite tests passed')
    nav('Groups');c('#groupAction');f('#gname','Project23');s('#gtype','Microsoft 365')
    c('#submit')
    for section,uid in [('Owners','U127'),('Members','U101')]:
        f('#local','Project23');c('td button:text-is("Project23")');c('[data-gt="'+section+'"]');c('#addPeople');c('#'+section.lower()+' input[value="'+uid+'"]');c('#submit');p.keyboard.press('Escape')
    c('#m365');c('td button:text-is("Power BI Pro")');c('#productGroups');c('#assignGroup');s('#gpick','16');c('#submit');p.keyboard.press('Escape')
    c('#entra');c('.sandboxChecks summary');c('#checkProject')
    assert '✓' in p.inner_text('#projectResult'),p.inner_text('#projectResult')
    nav('Groups');c('#groupAction');f('#gname','Department check');s('#membership','Dynamic User')
    c('#editRule');assert p.is_disabled('#submit') and p.is_disabled('#ruleSave')
    s('#ruleProperty','department');s('#ruleOperator','-eq');s('#ruleValue','IT')
    c('#ruleSave');c('#editRule');s('#ruleValue','Security');c('#ruleDiscard')
    assert '"IT"' in p.inner_text('#savedRule')
    c('#submit');assert v("directory.rows.at(-1).members.length===users.filter(u=>u.department==='IT').length")
    nav('Users');p.wait_for_selector('#perUser');f('#local','Jonna Ranta');c('td button:text-is("Jonna Ranta")');c('#assigned');c('#addRole');s('#role','10');c('#submit');s('#kind','Active');c('#submit')
    assert 'required' in p.inner_text('#error')
    f('#reason','Project23 <audit>');c('#submit')
    assert v("users.find(u=>u.name==='Jonna Ranta').grants.some(g=>g.justification==='Project23 <audit>')")
    v('unpack(JSON.stringify(bundle()))')
    p.reload()
    assert v("users.find(u=>u.name==='Jonna Ranta').grants.some(g=>g.justification==='Project23 <audit>')")
    f('#local','Jonna Ranta');c('td button:text-is("Jonna Ranta")');c('#assigned');assert 'Project23 <audit>' in p.inner_text('#detail'),p.inner_text('#detail')
    p.keyboard.press('Escape');nav('Home');c('.sandboxChecks summary');c('#checkRole');assert '✓' in p.inner_text('#roleResult')
    nav('Authentication%20methods');tab('Settings');assert 'Report suspicious activity' in p.inner_text('#view')
    tab('Password protection');assert 'Windows Server Active Directory' in p.inner_text('#view')
    assert v('unpack(JSON.stringify(bundle())).sandbox.users.some(u=>u.grants.some(g=>g.justification==="Project23 <audit>"))')
    print('Sandbox owner, group product, department, discard, active role and settings passed')
    if len(sys.argv)>1:
        raw=Path(sys.argv[1]).read_text()
        old=json.loads(raw)
        assert old['version']==7 and all(i['passed'] for i in old['book']['slots'])
        for d in [old['sandbox']]+[r['copy'] for r in old['book']['slots']]:
            d['reportDoc']=dict(draft={},saved={},checked=False)
            d['directory']['paid'].extend([[],[]])
        old['book']['slots'].append(None)
        v("raw=>localStorage.setItem('KiertoIAM:directory:v7',raw)",raw)
        c('#backup');c('#review14');c('#replace')
        assert v('bundle().book')==old['book']
        assert v('bundle().sandbox')==old['sandbox']
        assert v("localStorage.getItem('KiertoIAM:directory:v7')")==raw
        ctx.close();launch()
        assert v('bundle().book')==old['book']
        c('#backup');p.set_input_files('#file',dict(name='trial.json',mimeType='application/json',buffer=raw.encode()))
        c('#reviewRestore');c('#replace');c('#tasks');assert '24 / 25' in p.inner_text('.learn')
        assert v('bundle().book')==old['book']
        print('24/24 legacy 1.4.1, separate keys, local and JSON migration, persistent browser restart passed')
    assert not errors,errors
    assert set(requests)=={'file'},requests
    print(ctx.browser.version if ctx.browser else 'Persistent profile OK')
    ctx.close()
