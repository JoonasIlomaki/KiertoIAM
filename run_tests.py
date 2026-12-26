"""Run browser tests in a disposable copy. No personal backup files required."""
import argparse
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

root = Path(__file__).resolve().parent
parser = argparse.ArgumentParser()
parser.add_argument('--legacy', type=Path, help='Trusted unpacked 1.6.1 source folder (optional)')
parser.add_argument('--quick', action='store_true', help='Run portfolio checks and round-trip only')
options = parser.parse_args()
if options.legacy and not (options.legacy/'tests/fixtures').is_dir():
    parser.error('Expected an unpacked KiertoIAM-1.6.1 folder with tests/fixtures.')
if not __debug__:
    parser.error('Do not disable assertions for this test suite.')

with tempfile.TemporaryDirectory() as folder:
    tmp = Path(folder)
    env = dict(os.environ, TMPDIR=folder, TEMP=folder, TMP=folder, PYTHONUTF8='1')
    env.pop('PYTHONOPTIMIZE',None)
    def run(script,*args):
        print('Running',script, *args,flush=True)
        subprocess.run([sys.executable,str(script),*map(str,args)],cwd=tmp,env=env,check=True)
    for name in ['src','tests']:
        shutil.copytree(root/name,tmp/name,ignore=shutil.ignore_patterns('fixtures','__pycache__'))
    for name in ['build.py','THIRD_PARTY_NOTICES.md']:
        shutil.copyfile(root/name,tmp/name)
    run('build.py')
    for name in ['KiertoIAM-1.7.html','demo/index.html']:
        if (root/name).exists():
            assert (tmp/name).read_bytes()==(root/name).read_bytes(), 'Rebuild '+name
    def test(name,*args):
        run('tests/'+name+'.py',*args)
    test('portfolio')
    test('roundtrip')
    if not options.quick:
        for name in 'check verification split invariants sandbox16 authentication conditional release15'.split():
            test(name)
    if options.legacy:
        fixtures=Path('tests/fixtures')
        shutil.copytree(options.legacy/fixtures,tmp/fixtures)
        test('beta', fixtures/'KiertoIAM-1.0-alpha3.html')
        test('edgecases', fixtures/'KiertoIAM-1.0-beta.html')
        for name in ['groups','rc2','learning','migration']:
            test(name)
        test('upgrade','20.json')
        test('storage','20.json')
        test('combined','20.json','24.json')
        test('patch','24.json')
        test('combined','20.json','14.json','--legacy')
        test('release15','14.json')
        test('combined','20.json','15.json','--v15')
        test('release16','15.json')
        test('roundtrip',(options.legacy/'KiertoIAM-1.6.1.html').resolve(),'24.json')
    print('All selected checks passed.')
