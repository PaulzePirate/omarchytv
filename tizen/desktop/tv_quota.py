"""Read only the usage windows required by the TV, on dashboard requests."""
import json, os, subprocess, sys, threading, time
from pathlib import Path
from datetime import datetime

cache = {}
lock = threading.Lock()
usage = Path.home()/'.local/state/omarchy/agents/usage'

def read(agent):
    try:
        record = json.loads((usage/(agent+'.json')).read_text())
        age = time.time()-record['limitsFetchedAt']/1000
        if 0 <= age < 1800 and not record.get('limitsStale'):
            return record.get('limits') or []
    except (OSError,ValueError,KeyError,TypeError):
        pass
    return []

def probe():
    try:
        code = """import runpy,json
get=runpy.run_path('/usr/share/omarchy/bin/omarchy-agent-usage-agy')['agy_usage']
print(json.dumps(get('/usr/bin/agy')[0]))"""
        result = subprocess.check_output([sys.executable,'-c',code],cwd='/tmp',
            env=dict(os.environ,OMARCHY_PATH='/usr/share/omarchy'),timeout=25,
            stdin=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        cache['limits'] = json.loads(result) or []
    except (ValueError, OSError, subprocess.SubprocessError):
        cache['limits'] = []

def windows(items):
    values={}
    for item in items:
        label=item.get('label','').lower()
        key='7d' if 'week' in label else '5h' if '5h' in label or '5-hour' in label else None
        p=item.get('percent')
        if not key or not isinstance(p,(float,int)) or not 0<=p<=1: continue
        reset=item.get('resetsAt')
        if reset:
            try:
                if datetime.fromisoformat(reset).timestamp() <= time.time(): continue
            except ValueError: continue
        values.setdefault(key,round(p*100))
    return ' '.join(f'{k} {values[k]}%' for k in ('5h','7d') if k in values)

def meters():
    agy=read('agy')
    if not agy:
        with lock:
            if time.monotonic() >= cache.get('next',0):
                cache['next']=time.monotonic()+300
                threading.Thread(target=probe,daemon=True).start()
            agy=cache.get('limits',[])
    rows=[]
    for key,name,items in [('agy','Antigravity',agy),('codex','OpenAI',read('codex'))]:
        line=windows(items)
        rows.append(dict(id=key,name=name,unit='%',plan='used\n'+line if line else 'pending'))
    return rows
