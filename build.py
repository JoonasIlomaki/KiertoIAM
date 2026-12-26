"""Build the portable simulator and the memory-only web demo with Python 3."""
import base64
import hashlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent
COMMON = 'admin groups auth learning lab2 authlab ca-ui ca-lab report'.split()

def read(name):
    return (ROOT / 'src' / name).read_text(encoding='utf-8')

def build(demo):
    modules = COMMON + (['demo'] if demo else ['storage', 'persistence']) + ['coach', 'boot']
    script = 'const DEMO = ' + ('true' if demo else 'false') + ';\n'
    script += '\n'.join(read(name + '.js') for name in modules)
    script = script.replace('/*GROUP_MODEL*/', read('model.js') + '\n' + read('ca-model.js'))
    if demo:
        assert not any(key in script for key in ('localStorage', 'sessionStorage', 'type="file"', 'createObjectURL'))
    values = {
        'STYLE': read('admin.css') + '\n' + read('training.css'),
        'HASH': base64.b64encode(hashlib.sha256(script.encode()).digest()).decode(),
        'EDITION': 'Demo · IAM simulator' if demo else 'Local · IAM simulator',
        'NOTICE': ('Demo toimii tämän sivun muistissa. Uudelleenlataus tyhjentää harjoitukset.'
                   if demo else 'Harjoitukset ja luonnokset tallentuvat selaimeen. Pidä JSON-varmuuskopio yksityisenä.'),
        'RESET': 'Reset demo' if demo else 'Backup &amp; reset',
        'CODE': script,
    }
    output = read('index.html')
    for key, value in values.items():
        token = '/*' + key + '*/'
        assert output.count(token) == 1
        output = output.replace(token, value)
    notice = (ROOT / 'THIRD_PARTY_NOTICES.md').read_text(encoding='utf-8')
    assert '-->' not in notice
    output += '\n<!--\n' + notice + '\n-->\n'
    path = ROOT / ('demo/index.html' if demo else 'KiertoIAM-1.7.html')
    path.parent.mkdir(exist_ok=True)
    path.write_bytes(output.encode('utf-8'))

if __name__ == '__main__':
    build(False)
    build(True)
