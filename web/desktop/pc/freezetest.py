"""What freezes the PC?   python freezetest.py D:\\SlopPartyBrowser [Suburb] [normal,nohud,...]
Plays the same map 20 s at a time, each time with one suspect taken away, and records what the app, its graphics part, the disks and the memory do meanwhile. At most about 6 minutes of play, then it reads the
recordings (nobody needs the PC for that) and prints one table and one verdict. Everything it writes: <folder>\\reports\\freeze*, the test profile of speedtest.py, and a temporary folder on C: that it deletes again."""
import concurrent.futures as cf,ctypes,glob,gzip,json,os,shutil,struct,subprocess,sys,tempfile,threading,time
import readtrace
LIMIT=345;NAME='Slop Party.exe'
RUNS=[('normal',[],'as you play it'),('nohud',['--nohud'],'without any text or buttons on screen'),('on-c',[],'app, music and settings on C: instead of the slow disk'),('cpu-text',['--disable-gpu-rasterization'],'text and buttons drawn by the processor'),
 ('normal-2',[],'as you play it, once more'),('gl',['--use-angle=gl'],'drawn through OpenGL instead of Direct3D (its shaders are new, so it starts at a disadvantage)'),('vulkan',['--use-angle=vulkan'],'drawn through Vulkan (same disadvantage)')]

class Watch(threading.Thread):
    """Four times a second: pages every process had to fetch from a disk (hard faults), bytes it read, and how long the queue of each disk was. Asks Windows directly, so it needs no administrator and no English Windows."""
    def __init__(s,disks):
        super().__init__(daemon=True);s.rows=[];s.stop=False;s.bad=[];s.disks={};k=s.k=ctypes.windll.kernel32;s.nt=ctypes.windll.ntdll;s.buf=ctypes.create_string_buffer(4<<20)
        k.CreateFileW.restype=ctypes.c_void_p;k.CreateFileW.argtypes=[ctypes.c_wchar_p,ctypes.c_uint32,ctypes.c_uint32,ctypes.c_void_p,ctypes.c_uint32,ctypes.c_uint32,ctypes.c_void_p]
        k.DeviceIoControl.argtypes=[ctypes.c_void_p,ctypes.c_uint32,ctypes.c_void_p,ctypes.c_uint32,ctypes.c_void_p,ctypes.c_uint32,ctypes.c_void_p,ctypes.c_void_p]
        for d in disks:
            h=k.CreateFileW('\\\\.\\'+d,0,3,None,3,0,None)
            if h in(None,ctypes.c_void_p(-1).value):s.bad.append(f'disk {d} does not answer')
            else:s.disks[d]=h
    def disk(s,h):
        b=ctypes.create_string_buffer(256);n=ctypes.c_uint32()
        if not s.k.DeviceIoControl(h,0x70020,None,0,b,256,ctypes.byref(n),None):return None
        r,w,rt,wt,idle,nr,nw,q=struct.unpack_from('<5q3I',b.raw);return{'read':r,'reads':nr,'writes':nw,'readTime':rt/1e4,'writeTime':wt/1e4,'queue':q}   # times in 100 ns steps -> ms
    def procs(s):
        n=ctypes.c_uint32()
        if s.nt.NtQuerySystemInformation(5,s.buf,len(s.buf),ctypes.byref(n)):return None
        raw=ctypes.string_at(s.buf,n.value) if n.value else s.buf.raw;o=0;R={};rest=0
        while o+0x100<=len(raw):
            step,=struct.unpack_from('<I',raw,o);hard,=struct.unpack_from('<I',raw,o+0x10);ln,=struct.unpack_from('<H',raw,o+0x38);ptr,pid=struct.unpack_from('<Q',raw,o+0x40)[0],struct.unpack_from('<Q',raw,o+0x50)[0];rd,=struct.unpack_from('<q',raw,o+0xE8)
            name=ctypes.wstring_at(ptr,ln//2) if ptr and ln else ''
            if name.lower()==NAME.lower():R[pid]=(hard,rd)
            else:rest+=hard
            if not step:break
            o+=step
        return R,rest
    def run(s):
        while not s.stop:
            t=time.perf_counter()
            try:p=s.procs();s.rows.append((t,p[0] if p else {},p[1] if p else 0,{d:s.disk(h) for d,h in s.disks.items()}))
            except Exception as e:
                if len(s.bad)<5:s.bad.append(repr(e))
            time.sleep(max(.02,.25-(time.perf_counter()-t)))

def around(rows,a,b):
    """Pages fetched from disk by our processes and by others, and the state of the disks, between two moments (seconds)."""
    l=[r for r in rows if a-.3<=r[0]<=b+.3]
    if len(l)<2:return None
    x,y=l[0],l[-1];D={}
    for d in y[3]:
        p,q=x[3].get(d),y[3].get(d)
        if p and q:n=q['reads']-p['reads'];D[d]={'queue':max((r[3].get(d) or {}).get('queue',0) for r in l),'reads':n,'MB':round((q['read']-p['read'])/1e6,1),'msPerRead':round((q['readTime']-p['readTime'])/n,1) if n>0 else 0}
    return{'faults':{str(p):v[0]-x[1].get(p,(0,0))[0] for p,v in y[1].items()},'others':y[2]-x[2],'disks':D}

def where(rows,r):
    """Adds what memory and disks did to every freeze of a recording. The recording and this script read the same clock of Windows; if they do not agree the numbers are left out."""
    ok=bool(rows) and rows[0][0]-120<=r['t0']/1e6<=rows[-1][0]+5
    for f in r['freezes']:
        w=around(rows,f['from']/1e6,f['to']/1e6) if ok else None;f['system']=w
        if w:w['ours']=sum(w['faults'].values());w['graphics']=sum(n for p,n in w['faults'].items() if 'GPU' in r['pids'].get(p,''))
    r['clock']=ok;return r

def events(minutes):
    """Did Windows reset a disk or the graphics driver in the meantime? It keeps a diary."""
    try:
        q=f"*[System[Provider[@Name='disk' or @Name='storahci' or @Name='stornvme' or @Name='Display' or @Name='nvlddmkm' or @Name='Microsoft-Windows-Ntfs'] and TimeCreated[timediff(@SystemTime) <= {int(minutes*60000)}]]]"
        o=subprocess.run(['wevtutil','qe','System','/q:'+q,'/c:40','/rd:true','/f:xml'],capture_output=True,text=True,timeout=15,errors='replace').stdout;C={}
        for p in o.split('<Event ')[1:]:k=p.split("Provider Name='")[1].split("'")[0]+' '+p.split('<EventID')[1].split('>')[1].split('<')[0];C[k]=C.get(k,0)+1
        return C
    except Exception as e:return{'diary not read: '+repr(e)[:80]:1}
def pagefile():
    try:
        import winreg
        with winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE,r'SYSTEM\CurrentControlSet\Control\Session Manager\Memory Management') as k:return winreg.QueryValueEx(k,'ExistingPageFiles')[0]
    except Exception as e:return[repr(e)[:80]]

def plan(names,done,elapsed,last,limit=LIMIT):
    """The next run, or None when the visit would get too long. last = seconds the slowest run took."""
    for n in names:
        if n not in done:return n if elapsed+last*1.05<=limit else None
    return None

def main(root,mapname,only,air=''):
    from common import install,awake
    rep=os.path.join(root,'reports');os.makedirs(rep,exist_ok=True)
    for f in glob.glob(os.path.join(rep,'freeze*')):os.remove(f)
    exe=install(root)
    if not air:
        if not awake():sys.exit('LOCKED: the PC shows its lock screen, nothing was tested')
        time.sleep(12)
    t0=time.time();tmp=tempfile.mkdtemp(prefix='slopfreeze-');drive=os.path.splitdrive(root)[0].upper();soft=os.path.splitdrive(tmp)[0].upper()
    base=os.path.join(os.environ['APPDATA'],'Slop Party','profiles');known={n:(a,w) for n,a,w in RUNS};names=[n for n in known if not only or n in only];S={};done=[];last=60
    print(json.dumps({'map':mapname,'app on':drive,'settings and shaders on':os.path.splitdrive(base)[0],'temporary folder on':soft,'memory swapped to':pagefile(),'free on '+soft:round(shutil.disk_usage(tmp).free/1e9,1)}),flush=True)
    watch=Watch(sorted({drive,soft}));watch.start()
    try:
        while True:
            n=plan(names,done,time.time()-t0,last)
            if not n:break
            done.append(n);args,what=known[n];go,data=exe,None
            if not air and not awake():print(n,'LOCKED, skipped',flush=True);continue
            if n=='on-c':
                need=sum(os.path.getsize(os.path.join(d,f)) for d,_,l in os.walk(os.path.dirname(exe)) for f in l)*1.2+1e9
                if soft==drive or shutil.disk_usage(tmp).free<need:print(n,'skipped:','the app is on that disk already' if soft==drive else 'too little room',flush=True);continue
                app=os.path.join(tmp,'app');shutil.copytree(os.path.dirname(exe),app);go=os.path.join(app,NAME);data=os.path.join(tmp,'profiles')
                if os.path.isdir(os.path.join(base,'speedtest')):shutil.copytree(os.path.join(base,'speedtest'),os.path.join(data,'speedtest'),ignore=shutil.ignore_patterns('Singleton*','lockfile','reports'))
            o=os.path.join(rep,'freeze-'+n+'.json');tr=os.path.join(tmp,n+'.trace.json');t=time.time()
            try:p=subprocess.run([go,'--profile=speedtest','--timeout=100','--out='+o,'--trace='+tr,'--auto='+mapname,'--mode=rounds','--bots=5','--bench=20',*(['--offscreen='+air] if air else []),*(['--data='+data] if data else []),*args],timeout=130);code=p.returncode
            except subprocess.TimeoutExpired:code='hung'
            took=time.time()-t;last=max(took,last if len(done)>1 else 0);S[n]={'what':what,'took':round(took),'exit':code,'trace':tr if os.path.exists(tr) else None}
            try:r=json.load(open(o,encoding='utf8'));S[n]['bench']=r.get('bench') or {};S[n]['gpu']=(r.get('gpu') or {}).get('renderer');S[n]['errors']=(r.get('errors') or [])[:4]
            except Exception as e:S[n]['errors']=['no report: '+repr(e)[:120]]
            b=S[n].get('bench') or {};print(f"{n}: {round(took)} s, {b.get('fps')} fps, longest {b.get('worst')} ms, {S[n]['errors'] or 'no errors'}",flush=True)
        watch.stop=True;watch.join(2);S['_visit']={'minutes':round((time.time()-t0)/60,1),'left out':[n for n in names if n not in done],'watch':watch.bad,'diary':events((time.time()-t0)/60+1)}
        print(f"PLAY OVER after {S['_visit']['minutes']} minutes, the PC is free again. Reading the recordings.",flush=True)
        L=[(n,S[n]['trace']) for n in S if n[0]!='_' and S[n].get('trace')]
        with cf.ProcessPoolExecutor(3) as ex:
            F={n:ex.submit(readtrace.read,t) for n,t in L}
            for n,f in F.items():
                try:S[n]['read']=where(watch.rows,f.result())
                except Exception as e:S[n]['errors'].append('recording not read: '+repr(e)[:160])
        for n,t in L[:1]:
            with open(t,'rb') as a,gzip.open(os.path.join(rep,'freeze-'+n+'.trace.json.gz'),'wb',4) as b:shutil.copyfileobj(a,b,1<<20)
    finally:
        watch.stop=True;shutil.rmtree(tmp,ignore_errors=True)
        if os.path.exists(tmp):print('could not delete',tmp)
    json.dump(S,open(os.path.join(rep,'freeze-summary.json'),'w',encoding='utf8'),indent=1);print(table(S));print(verdict(S))

def row(s):
    f=(s.get('read') or {}).get('freezes');b=s.get('bench') or {}
    if f is None:f=[{'ms':h['ms'],'cause':'?'} for h in b.get('hitches',[]) if h['ms']>=100]
    C={}
    for x in f:C[x['cause']]=C.get(x['cause'],0)+x['ms']
    w=[x['system'] for x in f if x.get('system')]
    return{'fps':b.get('fps'),'n':len(f),'longest':max((x['ms'] for x in f),default=0),'sum':sum(x['ms'] for x in f),'causes':sorted(C.items(),key=lambda c:-c[1]),'faults':sum(x['ours'] for x in w) if w else None,'graphics':sum(x['graphics'] for x in w) if w else None,'queue':{d:max(x['disks'].get(d,{}).get('queue',0) for x in w) for d in(w[0]['disks'] if w else [])}}
def table(S):
    W=readtrace.WORDS;o=['','| Run | Pictures a second | Freezes | Longest | Frozen in all | What filled them | Pages fetched from disk (graphics part) | Longest disk queue |','|---|---|---|---|---|---|---|---|']
    for n,s in S.items():
        if n[0]=='_':continue
        r=row(s);o.append(f"| {n}: {s['what']} | {r['fps']} | {r['n']} | {r['longest']/1000:.2f} s | {r['sum']/1000:.1f} s | "+('; '.join(f"{W.get(k,k)} {v/1000:.1f} s" for k,v in r['causes'][:3]) or 'nothing')+f" | {'?' if r['faults'] is None else str(r['faults'])+' ('+str(r['graphics'])+')'} | {', '.join(f'{d} {q}' for d,q in r['queue'].items()) or '?'} |")
    for n,s in S.items():
        for f in sorted((s.get('read') or {}).get('freezes',[]) if n[0]!='_' else [],key=lambda f:-f['ms'])[:4]:
            g=f['who'].get('graphics thread',{});o.append(f"{n}, second {f['at']}: {f['ms']} ms. {f['why']}."+(f" Longest: {g['longest'][0][1]} ms in {g['longest'][0][0][-120:]}" if g.get('longest') else ''))
        if n[0]!='_' and s.get('errors'):o.append(f"{n}: {s['errors']}")
    return'\n'.join(o+['',json.dumps(S.get('_visit',{}))])
def verdict(S):
    """Compares every run with the normal ones. Freezes come and go by themselves, so only a big difference counts."""
    R={n:row(s) for n,s in S.items() if n[0]!='_' and (s.get('bench') or {}).get('fps')};N=[R[n]['sum'] for n in('normal','normal-2') if n in R]
    if not N:return'VERDICT: none, the normal run failed.'
    lo,hi=min(N),max(N);o=[f"VERDICT. Normal play froze {' and '.join(f'{x/1000:.1f} s' for x in N)} of 20 s."]
    if hi<300:return o[0]+' That is almost nothing: the freezes are gone, so there is nothing to blame.'
    for n,w in(('nohud','the text and buttons on screen'),('on-c','the slow disk'),('cpu-text','the graphics card drawing text and buttons'),('gl','Direct3D'),('vulkan','Direct3D')):
        if n in R:x=R[n]['sum'];o.append(f"Without {w} ({n}): {x/1000:.1f} s. "+('Clearly better, so this is a main suspect.' if x<lo*.4 else'Worse.' if x>hi*1.5 else'No clear difference.'))
    C={}
    for n in('normal','normal-2'):
        for k,v in(R[n]['causes'] if n in R else []):C[k]=C.get(k,0)+v
    if C:t=sum(C.values());o.append('The recordings of normal play say: '+', '.join(f'{v*100//t}% {readtrace.WORDS.get(k,k)}' for k,v in sorted(C.items(),key=lambda c:-c[1])[:4])+'.')
    if 'normal-2' in R and R['normal-2']['sum']<R['normal']['sum']*.4:o.append('Careful: the second normal run froze far less than the first. Things prepared in the first run were kept, so the runs in between profit too.')
    return'\n'.join(o)
if __name__=='__main__':
    a=[x for x in sys.argv[1:] if x!='offscreen']   # 'offscreen' at the end: 4K into an invisible window, for when the TV is off or somebody uses the PC
    if not a:sys.exit(__doc__)
    main(os.path.abspath(a[0]),a[1] if len(a)>1 else 'Suburb',a[2].split(',') if len(a)>2 else None,'3840x2160' if 'offscreen' in sys.argv else '')
