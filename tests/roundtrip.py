"""Generate a synthetic export in a trusted previous build and verify it in both editions."""
import json
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

def restore(page, raw):
    page.click('#backup')
    page.set_input_files('#file',dict(name='trial.json',mimeType='application/json',buffer=raw))
    page.click('#reviewRestore')
    page.click('#replace')
    page.wait_for_selector('#panel',state='hidden')

def export(page):
    page.click('#backup')
    with page.expect_download() as dl:
        page.click('#export')
    result=dl.value.path().read_bytes()
    page.keyboard.press('Escape')
    return result

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    errors=[]
    def visit(path):
        page=browser.new_page(offline=True)
        page.set_default_timeout(10000)
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.goto(Path(path).resolve().as_uri())
        return page
    origin=visit(sys.argv[1] if len(sys.argv)>1 else 'KiertoIAM-1.7.html')
    if len(sys.argv)>2:
        restore(origin,Path(sys.argv[2]).read_bytes())
    else:
        origin.evaluate("begin(0,false);begin(1,true)")
    origin.evaluate("""() => {
        begin(24,true);
        ca.test={...reviewCase};
        const answers=reviewValues(pack(),reviewCase);
        for(const [k,v] of Object.entries(answers))if(typeof v==='number')answers[k]=String(v);
        reportDoc={saved:answers,draft:structuredClone(answers),checked:true};
        gradeChange(true);
        if(!run().passed)throw Error(feedback);
        save();dashboard();
    }""")
    full=export(origin)
    origin.evaluate("begin(24,false,true)")
    origin.click('#openReport')
    origin.fill('#doc-job','Training draft')
    origin.click('#docClose')
    origin.click('#sandbox')
    draft=export(origin)
    origin.close()
    local=visit('KiertoIAM-1.7.html')
    for raw in [draft,full]:
        restore(local,raw)
        local.reload()
        obj=json.loads(raw)
        assert local.evaluate('bundle()')==obj
        assert json.loads(export(local))==obj
    assert json.loads(draft)['book']['slots'][24]['copy']['reportDoc']['draft']['job']=='Training draft'
    assert any(r['passed'] and r['hints'] for r in json.loads(draft)['book']['past'])
    local.close()
    demo=visit('demo/index.html')
    scores=demo.evaluate("""slots=>slots.map((r,i)=>!r || r.passed===!grade(i,r.copy,r.imported))""",obj['book']['slots'])
    assert all(scores)
    count=sum(bool(s and s['passed']) for s in obj['book']['slots'])
    if len(sys.argv)>2:
        assert count==25
    assert not errors,errors
    print('Exact local round-trip including retry, guided history and draft. Demo regraded',count,'completed tasks.')
    browser.close()
