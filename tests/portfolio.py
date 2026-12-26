"""Release checks using fresh offline browser contexts and synthetic data only."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

LOCAL = Path("KiertoIAM-1.7.html").resolve()
DEMO = Path("demo/index.html").resolve()
ADDRESS = "https://preview.example/KiertoIAM/"

def setup(browser, web=False, demo=False):
    context = browser.new_context(offline=True, viewport={"width":1366,"height":768})
    path = DEMO if demo else LOCAL
    url = ADDRESS if web else path.as_uri()
    if web:
        context.route("**/*", lambda route: route.fulfill(path=path,content_type="text/html; charset=utf-8")
                      if route.request.url == url else route.abort())
    errors = []
    context.on("request", lambda r: errors.append(r.url) if r.url != url else None)
    context.on("weberror", lambda e: errors.append(str(e.error)))
    p = context.new_page()
    p.set_default_timeout(6500)
    p.goto(url)
    return p, errors

def check_data(browser, web, action, condition):
    p, errors = setup(browser,web)
    c, v = p.click, p.evaluate
    c('#tasks')
    c('[data-solo="24"]')
    c('#openReport')
    assert p.is_hidden('#docHint') and p.inner_text('#docHint')==''
    p.fill('#doc-job','First')
    c('#docClose')
    c('#backup')
    with p.expect_download() as download:
        c('#export')
    copy=download.value.path().read_bytes()
    assert b'"draft":{"job":"First"}' in copy
    p.keyboard.press('Escape')
    c('#openReport')
    p.fill('#doc-job','Second')
    c('#docClose')
    if condition in ['stale','reload','stale-reset']:
        other = p.context.new_page()
        other.goto(p.url)
        other.evaluate("reportDoc.draft.job='Other';save()")
        other.close()
        p.wait_for_function("localStorage.getItem(storageKey)!==lastRaw")
        if condition=='reload':
            p.reload()
        if condition=='stale-reset':
            c('#backup')
            c('#reset')
            c('#replace')
            assert p.is_visible('#replaceFailure')
            p.keyboard.press('Escape')
    c('#backup')
    if action=='restore':
        p.set_input_files('#file',dict(name='trial.json',mimeType='application/json',buffer=copy))
        c('#reviewRestore')
    else:
        c('#'+action)
    if condition=='quota':
        v("""() => {Storage.prototype.setItem=()=>{throw new DOMException('Full','QuotaExceededError')}}""")
    if condition=='blocked':
        v("""() => {Storage.prototype.removeItem=()=>{throw new DOMException('Denied','SecurityError')}}""")
    c('#replace')
    if condition in ['stale','stale-reset','quota','blocked']:
        assert p.is_visible('#replaceFailure') and p.is_disabled('#replace')
        assert v("active===24 && reportDoc.draft.job==='Second'")
        assert p.is_visible('#export')
        assert not p.locator('#view').get_by_text('Backup restored',exact=False).count()
    else:
        assert not p.is_visible('#panel')
    p.reload()
    if action=='wipe' and condition in ['normal','reload']:
        assert v("active===-1 && !book.slots.some(Boolean) && !localStorage.getItem(storageKey) && !sessionStorage.getItem(reloadKey)")
    else:
        expected = {'stale':'Other','stale-reset':'Other','quota':'Second','blocked':'Second'}.get(condition,'First')
        assert v("reportDoc.draft.job")==expected,(action,condition)
    assert not errors,errors
    p.context.close()

def guidance(p):
    c, v = p.click, p.evaluate
    c('#tasks')
    c('[data-start="24"]')
    c('#openReport')
    for field, term in [('job','Job title'),('usage','Usage location'),('license','Assignment paths'),
                        ('owner','Owners'),('members','Members'),('threshold','Lockout threshold'),
                        ('seconds','Lockout duration'),('custom','Enforce custom list'),
                        ('scope','Properties'),('required','Number of methods'),('methods','Policies'),
                        ('network','Trusted IPs'),('state','Enable policy'),('on','On-'),
                        ('observe','Report-only'),('applies','Require compliant devices'),('decision','Control check')]:
        p.focus('[data-method="0"]' if field=='methods' else '#doc-'+field)
        assert term in p.inner_text('#docHint'), (field,p.inner_text('#docHint'))
    p.focus('#doc-scope')
    c('nav a[href="#Password%20reset"]')
    p.wait_for_selector('#au-scope.target')
    p.focus('#doc-required')
    c('.authTabs a.target')
    p.wait_for_selector('#au-required.target')
    p.focus('[data-method="0"]')
    c('nav a.target')
    p.wait_for_selector('.auth table.target')
    assert not v("Object.keys(reportDoc.draft).length")
    p.set_viewport_size(dict(width=390,height=844))
    assert p.is_visible('#docHint') and v("document.body.scrollWidth<=innerWidth")
    p.set_viewport_size(dict(width=1366,height=768))
    c('#docClose')
    c('#toggle')
    c('#openReport')
    p.focus('#doc-scope')
    assert p.is_hidden('#docHint') and not p.locator('.target').count()
    c('#docClose')

def check_demo(browser, web):
    p, errors = setup(browser,web,True)
    c, v = p.click,p.evaluate
    assert v("DEMO && lessons.length===25 && typeof download==='undefined'")
    guidance(p)
    c('#tasks')
    c('[data-solo="4"]')
    c('nav a[href="#Users"]')
    c('#operations')
    c('#bulk')
    assert not p.locator('input[type=file]').count()
    p.select_option('#csv','bad')
    assert p.is_disabled('#submit') and 'Duplicate' in p.inner_text('#error')
    p.select_option('#csv','ok')
    c('#submit')
    assert v('run().passed && users.length===53')
    c('#tasks')
    assert '1 / 25' in p.inner_text('.learn')
    p.once('dialog',lambda dialog:dialog.accept())
    c('#backup')
    assert v('active===-1 && !book.slots.some(Boolean)')
    v("begin(24,false)")
    c('#openReport')
    p.fill('#doc-job','Demo')
    c('#docSave')
    c('#docClose')
    c('#openReport')
    assert p.input_value('#doc-job')=='Demo'
    assert v('!localStorage.length && !sessionStorage.length')
    p.reload()
    assert v('!book.slots.some(Boolean) && !localStorage.length && !sessionStorage.length')
    assert not errors,errors
    p.context.close()

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        for web in [False, True]:
            check_demo(browser,web)
            print('Demo + 17 guided fields OK',web,flush=True)
            for operation in ['wipe','restore']:
                for mode in ['normal','stale','reload','stale-reset' if operation=='wipe' else 'quota']:
                    check_data(browser,web,operation,mode)
            check_data(browser,web,'wipe','blocked')
            print('9 storage scenarios OK',web,flush=True)
        browser.close()
