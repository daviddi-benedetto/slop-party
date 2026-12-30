"""Speed test on a Windows PC, one run after the other:  python speedtest.py D:\\SlopPartyBrowser
Puts the app together there if it is missing (Electron from GitHub, checked, plus this checkout's game files), then plays every map by itself and prints one line per run.
Reports and pictures land in <folder>\\reports. Nothing is written anywhere else, except the test profile in %APPDATA%\\Slop Party\\profiles\\speedtest."""
import json,os,subprocess,sys,time
from common import HERE,install,awake
ROOT=os.path.abspath(sys.argv[1]);REP=os.path.join(ROOT,'reports');os.makedirs(REP,exist_ok=True);EXE=install(ROOT)
B=['--mode=rounds','--bots=5','--bench=20'];Z=['--auto=SlopPalace','--mode=zombies','--bots=2','--bench=20']
RUNS=[('menu-first',['--script='+os.path.join(HERE,'menu.js')]),('castle-first',['--auto=Castle',*B]),('castle',['--auto=Castle',*B]),*[(m.lower(),['--auto='+m,*B]) for m in('NeonYard','FrostLine','Suburb','Stadium')],
 ('zombies',Z),('zombies-16',[*Z,'--script='+os.path.join(HERE,'night.js')]),('castle-free',['--auto=Castle',*B,'--uncapped']),('zombies-16-free',[*Z,'--script='+os.path.join(HERE,'night.js'),'--uncapped']),('menu',['--script='+os.path.join(HERE,'menu.js')])]
if not awake():sys.exit('LOCKED: the PC shows its lock screen, nothing was tested')
time.sleep(12)   # a TV needs a while
only=sys.argv[2].split(',') if len(sys.argv)>2 else None;S={}
for n,a in RUNS:
    if only and n not in only:continue
    if not awake():print(n,'LOCKED, skipped',flush=True);continue
    o=os.path.join(REP,n+'.json');os.path.exists(o) and os.remove(o);t=time.time()
    p=subprocess.run([EXE,'--profile=speedtest','--timeout=120','--out='+o,'--shot='+os.path.join(REP,n+'.png'),*a],timeout=180)
    try:r=json.load(open(o,encoding='utf8'))
    except Exception as e:print(n,'NO REPORT',p.returncode,e,flush=True);continue
    b=r.get('bench') or r.get('script') or {};k=('fps','p50','p95','p99','worst','low1','over17pct','missed','screenHz','gpuMs','loadSeconds','hitchKinds','newShaders','drawCalls','triangles','trianglesMax','drawCallsMax','resolution','scale','scaleLowest','heapMB')
    S[n]={'exit':p.returncode,'took':round(time.time()-t),**{x:b[x] for x in k if x in b},'script':r.get('script') if 'script' in ' '.join(a) else None,'errors':(r.get('errors') or [])[:4],
      'hitches':[[h['at'],h['ms'],h['cause'][:140],h.get('during')] for h in (b.get('hitches') or [])[:6]]}
    if 'gpu' not in S:S['gpu']=r.get('gpu');S['screen']=r.get('screen')
    print(n,json.dumps(S[n]),flush=True)
json.dump(S,open(os.path.join(REP,'summary.json'),'w'),indent=1);print('SCREEN',json.dumps(S.get('screen')),'GPU',json.dumps(S.get('gpu')))
