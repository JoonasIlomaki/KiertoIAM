from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 p=b.new_page(offline=True,viewport=dict(width=1920,height=1080))
 p.goto(Path('KiertoIAM-1.7.html').resolve().as_uri())
 p.set_default_timeout(10000)
 p.click('nav a[href="#Groups"]');p.click('#groupAction')
 p.select_option('#gtype','Microsoft 365');p.fill('#gname','Northwest Sales')
 p.click('#owners summary');p.fill('#owners input[type=search]','Lotta')
 p.screenshot(path=str(Path(__import__('tempfile').gettempdir())/'gform.png'))
 p.click('#owners input[value="U127"]');p.click('#submit')
 p.click('#groupAction');p.select_option('#gtype','Microsoft 365');p.fill('#gname','Northwest Sales 2');p.fill('#gmail','northwestsales');p.click('#submit')
 assert 'unused' in p.inner_text('#error')
 p.keyboard.press('Escape')
 p.click('#groupAction');p.fill('#gname','Control');p.check('#protected')
 assert p.is_disabled('#membership')
 p.click('#submit')
 p.select_option('#actor','Groups Administrator')
 p.click('td button');p.click('[data-gt="Properties"]')
 assert 'denied' in p.inner_text('#heading')
 p.keyboard.press('Escape')
 p.evaluate("""()=>{
 const check=(v,m)=>{if(!v)throw Error(m)};
 const d=directory,g=d.rows[0],x=users[45],y=users[46];
 x.country='';g.members=[x.id];g.skus=[2];refreshDirectory();
 check(effective(x,2)&&!x.country,'tenant default');
 g.members.unshift(y.id);refreshDirectory();
 check(!effective(y,2)&&effective(x,2),'preserve seat');
 g.members=[y.id];refreshDirectory();
 check(effective(y,2)&&!effective(x,2),'automatic retry');
 g.rule=rules[1];refreshDirectory();check(g.members.length===5,'guest rule');
 users.push({...newUser('Test','test@partner.example'),id:'U'+serial++,type:'Guest',invitation:'Pending acceptance'});
 refreshDirectory();check(g.members.length===6,'new guest');
 const backup=structuredClone(bundle());unpack(JSON.stringify(backup));
 for(const field of ['members','owners','skus']){
 const z=structuredClone(backup);z.sandbox.directory.rows[0][field].push('UNKNOWN');
 let denied=false;try{unpack(JSON.stringify(z))}catch{denied=true}check(denied,field)
 }
}""")
 print('Passed · group constraints, missing location, capacity recovery, dynamic updates, backup validation')
