"""Speed test on a Windows PC, one run after the other:  python speedtest.py D:\\SlopPartyBrowser
Puts the app together there if it is missing (Electron from GitHub, checked, plus this checkout's game files), then plays every map by itself and prints one line per run.
Reports and pictures land in <folder>\\reports. Nothing is written anywhere else, except the test profile in %APPDATA%\\Slop Party\\profiles\\speedtest."""
import hashlib,json,os,shutil,subprocess,sys,time,urllib.request,zipfile
HERE=os.path.dirname(os.path.abspath(__file__));DESK=os.path.dirname(HERE);WEB=os.path.dirname(DESK)
ROOT=os.path.abspath(sys.argv[1]);APP=os.path.join(ROOT,'Slop Party');EXE=os.path.join(APP,'Slop Party.exe');REP=os.path.join(ROOT,'reports');os.makedirs(REP,exist_ok=True)
V='45.8.3';SUM='ecd177071a451c969516cc945187ea1c9dcd5c95804c852081e8d36a994c7600'
if not os.path.exists(EXE):
    z=os.path.join(ROOT,'electron.zip')
    if not os.path.exists(z):print('downloading Electron',flush=True);urllib.request.urlretrieve(f'https://github.com/electron/electron/releases/download/v{V}/electron-v{V}-win32-x64.zip',z)
    h=hashlib.sha256(open(z,'rb').read()).hexdigest()
    if h!=SUM:sys.exit('checksum mismatch '+h)
    zipfile.ZipFile(z).extractall(APP);os.rename(os.path.join(APP,'electron.exe'),EXE);os.remove(z)
    d=os.path.join(APP,'resources','default_app.asar');os.path.exists(d) and os.remove(d)
R=os.path.join(APP,'resources')
for n in('app','game'):shutil.rmtree(os.path.join(R,n),ignore_errors=True)
shutil.copytree(os.path.join(DESK,'app'),os.path.join(R,'app'));G=os.path.join(R,'game');os.makedirs(os.path.join(G,'img'))
shutil.copy(os.path.join(WEB,'index.html'),G)
for n in('js','audio','fonts','vendor'):shutil.copytree(os.path.join(WEB,n),os.path.join(G,n))
shutil.copytree(os.path.join(WEB,'img','cards'),os.path.join(G,'img','cards'))
v=json.load(open(os.path.join(DESK,'app','package.json')))['version'];json.dump({'version':v},open(os.path.join(G,'version.json'),'w'));print('app ready, game',v,flush=True)
B=['--mode=rounds','--bots=5','--bench=20'];Z=['--auto=SlopPalace','--mode=zombies','--bots=2','--bench=20']
RUNS=[('menu-first',['--script='+os.path.join(HERE,'menu.js')]),('castle-first',['--auto=Castle',*B]),('castle',['--auto=Castle',*B]),*[(m.lower(),['--auto='+m,*B]) for m in('NeonYard','FrostLine','Suburb','Stadium')],
 ('zombies',Z),('zombies-16',[*Z,'--script='+os.path.join(HERE,'night.js')]),('castle-free',['--auto=Castle',*B,'--uncapped']),('zombies-16-free',[*Z,'--script='+os.path.join(HERE,'night.js'),'--uncapped']),('menu',['--script='+os.path.join(HERE,'menu.js')])]
import ctypes
def awake():
    """Wake the screen and keep it on: with a sleeping screen Windows stops showing pictures and every number is worthless (2026-12-30). False = the PC is locked, so nothing would be visible."""
    k,u=ctypes.windll.kernel32,ctypes.windll.user32;k.SetThreadExecutionState(0x80000003)
    for d in(3,-3):u.mouse_event(1,d,d,0,0);time.sleep(.2)
    h=u.OpenInputDesktop(0,False,0x100);h and u.CloseDesktop(h);return bool(h)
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
