"""What freezes the PC?
   python freezetest.py D:\\SlopPartyBrowser Suburb screen        the short plan for the real screen: five runs in under 5 minutes, and which way of drawing the app should use
   python freezetest.py D:\\SlopPartyBrowser [Suburb] [normal,cold,...] [offscreen]        the long one: six runs, or only the named ones
Plays the same map for 14 s, each time with one thing changed, and records what the app, every thread of its graphics part, the video memory and the disks do meanwhile. Then it reads the
recordings (nobody needs the PC for that) and prints one table and one verdict. Everything it writes: <folder>\\reports\\freeze*, the test profile of speedtest.py, and a temporary folder on C: that it deletes again."""
import concurrent.futures as cf,ctypes,glob,gzip,json,os,re,shutil,struct,subprocess,sys,tempfile,threading,time
import readtrace
LIMIT=345;SHORT=285;   # seconds of play at most: the long plan, the short one
NAME='Slop Party.exe'
PLAY=14   # seconds of fight per run: six runs have to fit into six minutes
RUNS=[('normal',['--angle=d3d11'],'the new version, drawn through Direct3D as you play it'),('cold',['--cold','--angle=d3d11'],'the new version without canary and rehearsal behind the loading picture'),('vulkan',['--angle=vulkan'],'drawn through Vulkan instead of Direct3D (its shaders are new, so it starts at a disadvantage)'),
 ('gl',['--angle=gl'],'drawn through OpenGL'),('one-thread',['--angle=d3d11','--disable-angle-features=linkJobIsThreadSafe'],'Direct3D, but every little program is built by the graphics thread itself instead of a helper'),('normal-2',['--angle=d3d11'],'the new version, once more')]
# only when asked for by name (third argument)
MORE=[('nohud',['--nohud','--angle=d3d11'],'without any text or buttons on screen'),('on-c',['--angle=d3d11'],'app, music and settings on C: instead of the slow disk'),('cpu-text',['--angle=d3d11','--disable-gpu-rasterization'],'Direct3D, but text and buttons drawn by the processor'),('gl-castle',['--angle=gl'],'OpenGL in the Castle'),('again',[],'the best one, once more')]
SCREEN=['gl','normal','cpu-text','gl-castle','again'];MAPS={'gl-castle':'Castle'}   # the short plan, in this order
OTHERS={'system':'Windows itself','dwm.exe':'the Windows desktop','nvdisplay.container.exe':'NVIDIA service','nvcontainer.exe':'NVIDIA service','csrss.exe':'Windows itself'}
THREAD=struct.Struct('<qqqI4xQQQiiIIII');STATE={0:'new',1:'ready',2:'running',3:'standby',4:'ended',5:'waiting',6:'transition'}   # one thread in Windows' list: kernel time, user time, born, waiting since, start address, process, thread, priorities, switches, state, reason
REASON={0:'an event inside Windows',1:'a free page of memory',2:'a page from the disk',3:'memory of the system',4:'a pause',5:'being suspended',6:'an event',7:'an event inside Windows (asked by the program)',8:'a free page of memory',9:'a page from the disk',13:'an event (asked by the program)',15:'a queue',17:'another process',18:'virtual memory',19:'a page being written',22:'another program',26:'a keyed event (lock)',27:'a thread to end',37:'a lock (address)'}

class Watch(threading.Thread):
    """20 times a second: what every thread of the graphics process does (its processor time, is it running or waiting, for what), pages every process had to fetch from a disk (hard faults), bytes it read, and how long the queue of each disk was. Asks Windows directly, so it needs no administrator and no English Windows."""
    def __init__(s,disks):
        super().__init__(daemon=True);s.rows=[];s.stop=False;s.bad=[];s.disks={};k=s.k=ctypes.windll.kernel32;s.nt=ctypes.windll.ntdll;s.gpu={};s.names={};s.cpu={};s.vram=[];s.looked=0;s.buf=ctypes.create_string_buffer(4<<20)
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
        raw=ctypes.string_at(s.buf,n.value) if n.value else s.buf.raw;o=0;R={};T={};C={};rest=0
        while o+0x100<=len(raw):
            step,=struct.unpack_from('<I',raw,o);hard,=struct.unpack_from('<I',raw,o+0x10);ln,=struct.unpack_from('<H',raw,o+0x38);ptr,pid=struct.unpack_from('<Q',raw,o+0x40)[0],struct.unpack_from('<Q',raw,o+0x50)[0];rd,=struct.unpack_from('<q',raw,o+0xE8)
            name=ctypes.wstring_at(ptr,ln//2) if ptr and ln else ''
            low=name.lower()
            if low in OTHERS:C[OTHERS[low]]=C.get(OTHERS[low],0)+sum(struct.unpack_from('<qq',raw,o+0x28))/1e7
            if low==NAME.lower():
                R[pid]=(hard,rd)
                if s.isgpu(pid):n_,=struct.unpack_from('<I',raw,o+4);T[pid]=raw[o+0x100:o+0x100+n_*THREAD.size]   # unpacked later, when nobody plays
            else:rest+=hard
            if not step:break
            o+=step
        return R,rest,T,C
    def isgpu(s,pid):
        """Is this copy of the program the graphics process? Its command line says so."""
        if pid in s.gpu:return s.gpu[pid]
        h=s.k.OpenProcess(0x1000,False,pid)
        if not h:return False
        try:
            b=ctypes.create_string_buffer(1<<16);n=ctypes.c_uint32();bad=s.nt.NtQueryInformationProcess(ctypes.c_void_p(h),60,b,len(b),ctypes.byref(n));t='' if bad else b.raw[16:n.value].decode('utf-16-le','replace')
            if t:s.gpu[pid]='--type=gpu-process' in t
            return s.gpu.get(pid,False)
        finally:s.k.CloseHandle(ctypes.c_void_p(h))
    def baptise(s,T):
        """Names for threads not seen before: the name Chromium gave them, and the file whose code they started in. nvwgf2umx.dll = NVIDIA's Direct3D driver, nvoglv64.dll = its OpenGL and Vulkan."""
        k=s.k
        for pid,raw in T.items():
            new=[t for t in THREAD.iter_unpack(raw) if (pid,t[6]) not in s.names]
            if not new:continue
            M=[];h=k.OpenProcess(0x410,False,pid)
            if h:
                a=(ctypes.c_void_p*1024)();n=ctypes.c_uint32()
                if k.K32EnumProcessModulesEx(ctypes.c_void_p(h),a,ctypes.sizeof(a),ctypes.byref(n),3):
                    for m in a[:min(1024,n.value//8)]:
                        i=(ctypes.c_uint64*3)();w=ctypes.create_unicode_buffer(260);k.K32GetModuleInformation(ctypes.c_void_p(h),ctypes.c_void_p(m),i,24);k.K32GetModuleBaseNameW(ctypes.c_void_p(h),ctypes.c_void_p(m),w,260);M.append((m or 0,(m or 0)+(i[1]&0xffffffff),w.value))
                k.CloseHandle(ctypes.c_void_p(h))
            for t in new:
                tid=t[6];word='';at=0;th=k.OpenThread(0x840,False,tid) or k.OpenThread(0x800,False,tid)
                if th:
                    d=ctypes.c_void_p()
                    if k.GetThreadDescription(ctypes.c_void_p(th),ctypes.byref(d))>=0 and d.value:word=ctypes.wstring_at(d.value);k.LocalFree(d)
                    q=ctypes.c_uint64();s.nt.NtQueryInformationThread(ctypes.c_void_p(th),9,ctypes.byref(q),8,None);at=q.value;k.CloseHandle(ctypes.c_void_p(th))
                s.names[pid,tid]=(word,next((n for a,b,n in M if a<=at<b),'?'))
    def meet(s,t,p):
        if p and t-s.looked>1.5:s.looked=t;s.baptise(p[2])
    def memory(s):
        """Four times a second: video memory of our processes and of the whole card, in MB, from the counters of the task manager (asked by their English names)."""
        try:
            P=ctypes.windll.pdh;q=ctypes.c_void_p();P.PdhOpenQueryW(None,None,ctypes.byref(q));C={}
            for n,c in(('ours','GPU Process Memory(*)\\Dedicated Usage'),('ours shared','GPU Process Memory(*)\\Shared Usage'),('card','GPU Adapter Memory(*)\\Dedicated Usage'),('card shared','GPU Adapter Memory(*)\\Shared Usage')):
                h=ctypes.c_void_p();e=P.PdhAddEnglishCounterW(q,'\\'+c,None,ctypes.byref(h))
                if e:s.bad.append(f'counter {n}: {e&0xffffffff:#x}')
                else:C[n]=h
            while not s.stop and C:
                t=time.perf_counter();P.PdhCollectQueryData(q);v={}
                for n,h in C.items():
                    size,num=ctypes.c_uint32(),ctypes.c_uint32();P.PdhGetFormattedCounterArrayW(h,0x400,ctypes.byref(size),ctypes.byref(num),None)
                    if not size.value:continue
                    b=ctypes.create_string_buffer(size.value)
                    if P.PdhGetFormattedCounterArrayW(h,0x400,ctypes.byref(size),ctypes.byref(num),b):continue
                    for i in range(num.value):
                        ptr,_,x=struct.unpack_from('<QQq',b.raw,i*24);w=ctypes.wstring_at(ptr)
                        if n[:4]=='card' or any(w.startswith(f'pid_{p}_') for p in list(s.gpu)):v[n]=v.get(n,0)+x/1048576
                s.vram.append((t,v));time.sleep(max(.05,.25-(time.perf_counter()-t)))
            P.PdhCloseQuery(q)
        except Exception as e:s.bad.append('video memory: '+repr(e)[:120])
    def run(s):
        for f in('OpenProcess','OpenThread'):getattr(s.k,f).restype=ctypes.c_void_p
        threading.Thread(target=s.memory,daemon=True).start()
        while not s.stop:
            t=time.perf_counter()
            try:p=s.procs();s.rows.append((t,p[0] if p else {},p[1] if p else 0,{d:s.disk(h) for d,h in s.disks.items()},p[2] if p else {},p[3] if p else {}));s.meet(t,p)
            except Exception as e:
                if len(s.bad)<5:s.bad.append(repr(e))
            time.sleep(max(.01,.05-(time.perf_counter()-t)))

def around(rows,a,b):
    """Pages fetched from disk by our processes and by others, and the state of the disks, between two moments (seconds)."""
    l=[r for r in rows if a-.3<=r[0]<=b+.3]
    if len(l)<2:return None
    x,y=l[0],l[-1];D={}
    for d in y[3]:
        p,q=x[3].get(d),y[3].get(d)
        if p and q:n=q['reads']-p['reads'];D[d]={'queue':max((r[3].get(d) or {}).get('queue',0) for r in l),'reads':n,'MB':round((q['read']-p['read'])/1e6,1),'msPerRead':round((q['readTime']-p['readTime'])/n,1) if n>0 else 0}
    return{'faults':{str(p):v[0]-x[1].get(p,(0,0))[0] for p,v in y[1].items()},'others':y[2]-x[2],'disks':D}

def threads(watch,a,b):
    """What the threads of the graphics process did between two moments: [{who, file, share: part of the time it was computing, doing: what it was seen doing, in percent}], the busiest first, and the same share for Windows and the NVIDIA service."""
    l=[r for r in watch.rows if a-.03<=r[0]<=b+.03 and r[4]]
    if len(l)<2:return None
    A,Z,W={},{},{};dt=l[-1][0]-l[0][0]
    for r in l:
        for pid,raw in r[4].items():
            for t in THREAD.iter_unpack(raw):
                k=(pid,t[6]);c=(t[0]+t[1])/1e7;A.setdefault(k,c);Z[k]=c;w=W.setdefault(k,{});x='computing' if t[10]==2 else 'waiting for '+REASON.get(t[11],f'reason {t[11]}') if t[10]==5 else STATE.get(t[10],'?');w[x]=w.get(x,0)+1
    o=[]
    for k,c in Z.items():
        n,f=watch.names.get(k,('','?'));N=sum(W[k].values());o.append({'who':n or 'nameless','file':f,'driver':bool(DRIVER.match(f)),'tid':k[1],'share':round((c-A[k])/dt,2),'doing':{x:round(100*v/N) for x,v in sorted(W[k].items(),key=lambda x:-x[1])[:2]}})
    o.sort(key=lambda t:-t['share']);return{'threads':o,'others':{n:round((v-l[0][5].get(n,v))/dt,2) for n,v in l[-1][5].items()}}
DRIVER=re.compile(r'nv(wgf2um|oglv|d3dum|gpucomp|ldumd|rtum|cuda)|ati|amd|ig[dc]|vulkan',re.I)
def vram(watch,a,b):
    l=[v for t,v in watch.vram if a-.3<=t<=b+.3 and v];return{k:[round(min(x.get(k,0) for x in l)),round(max(x.get(k,0) for x in l))] for k in l[0]} if l else None
def judge(f):
    """A = a thread of the driver computes nearly all the time, C = another part of the app was busy (its window, its files, the page), B = nobody works, ? = neither."""
    T=f.get('threads')
    if not T:return None
    top=T['threads'][0]['share'] if T['threads'] else 0;d=max((t['share'] for t in T['threads'] if t['driver'] or t['file']=='?' and t['who']=='nameless'),default=0)
    return'A' if d>=.6 else'C' if elsewhere(f) else'B' if top<.25 else'?'
def elsewhere(f):
    """The part of the app outside the graphics process that worked through at least 40% of the freeze, or None. Waiting for the graphics thread is not work. Vulkan, 2026-12-30: 0.3 s that looked like nobody were the app window."""
    for w in('app window','app, files and input','game script','page assembly'):
        x=(f.get('who') or {}).get(w)
        if not x:continue
        n=x['cpu'] if x.get('cpu') is not None else x['busy']-x['kinds'].get('answer',0)
        if n>=f['ms']*.4:return w

def where(watch,r):
    """Adds what memory and disks did to every freeze of a recording. The recording and this script read the same clock of Windows; if they do not agree the numbers are left out."""
    rows=watch.rows;ok=bool(rows) and rows[0][0]-120<=r['t0']/1e6<=rows[-1][0]+5
    for f in r['freezes']:
        w=around(rows,f['from']/1e6,f['to']/1e6) if ok else None;f['system']=w
        if w:w['ours']=sum(w['faults'].values());w['graphics']=sum(n for p,n in w['faults'].items() if 'GPU' in r['pids'].get(p,''))
        f['threads']=T=threads(watch,f['from']/1e6+.017,f['to']/1e6) if ok else None;f['vram']=vram(watch,f['from']/1e6,f['to']/1e6) if ok else None;f['verdict']=judge(f)
        if T:f['nobody']=f['verdict']=='B';f['elsewhere']=elsewhere(f);T['threads']=T['threads'][:6]+[t for t in T['threads'][6:] if t['who'] in('CrGpuMain','VizCompositorThread')]
    if ok:                                                                    # how hard the driver works in the background, second by second; second 0 = the fight begins
        z=r['t0']/1e6;r['driver']=[[i,round(sum(t['share'] for t in T['threads'] if t['driver']),2)] for i in range(-40,int(r['seconds'])) if(T:=threads(watch,z+i,z+i+1))];r['vram']=vram(watch,z,z+r['seconds'])
    r['clock']=ok;return r

def events(minutes):
    """Did Windows reset a disk or the graphics driver in the meantime? It keeps a diary."""
    try:
        q=f"*[System[Provider[@Name='disk' or @Name='storahci' or @Name='stornvme' or @Name='Display' or @Name='nvlddmkm' or @Name='Microsoft-Windows-Ntfs'] and TimeCreated[timediff(@SystemTime) <= {int(minutes*60000)}]]]"
        o=subprocess.run(['wevtutil','qe','System','/q:'+q,'/c:40','/rd:true','/f:xml'],capture_output=True,text=True,timeout=15,errors='replace').stdout;C={}
        for p in o.split('<Event ')[1:]:k=p.split("Provider Name='")[1].split("'")[0]+' '+p.split('<EventID')[1].split('>')[1].split('<')[0];C[k]=C.get(k,0)+1
        return C
    except Exception as e:return{'diary not read: '+repr(e)[:80]:1}
def machine():
    """Card, driver version, and whether Windows lets the card plan its own work (HwSchMode 2 = yes)."""
    o={}
    try:
        import winreg
        with winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE,r'SYSTEM\CurrentControlSet\Control\GraphicsDrivers') as k:
            try:o['HwSchMode']=winreg.QueryValueEx(k,'HwSchMode')[0]
            except OSError:o['HwSchMode']='not set'
        for i in range(6):
            try:
                with winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE,r'SYSTEM\CurrentControlSet\Control\Class\{4d36e968-e325-11ce-bfc1-08002be10318}\%04d'%i) as k:
                    d={n:winreg.QueryValueEx(k,n)[0] for n in('DriverDesc','DriverVersion','DriverDate')}
                    try:d['MB']=winreg.QueryValueEx(k,'HardwareInformation.qwMemorySize')[0]>>20
                    except OSError:pass
                    o.setdefault('cards',[]).append(d)
            except OSError:pass
    except Exception as e:o['?']=repr(e)[:80]
    return o
def pagefile():
    try:
        import winreg
        with winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE,r'SYSTEM\CurrentControlSet\Control\Session Manager\Memory Management') as k:return winreg.QueryValueEx(k,'ExistingPageFiles')[0]
    except Exception as e:return[repr(e)[:80]]

def plan(names,done,elapsed,last,limit=LIMIT):
    """The next run, or None when the visit would get too long. last = seconds the slowest run took. The repeat of the normal run is worth more than any other, so it comes early when only one more fits."""
    left=[n for n in names if n not in done]
    if not left or elapsed+last*1.05>limit:return None
    return'normal-2' if'normal-2' in left and 'normal' in done and elapsed+last*2.1>limit else left[0]

def cost(b):
    """One number for how bad a run felt: milliseconds frozen, and 40 for every picture a second it stayed under 57. None = no picture."""
    return None if not b or not b.get('fps') else round(sum(h['ms'] for h in b.get('hitches') or [] if h['ms']>=100)+max(0,57-b['fps'])*40)
def winner(S,of=('gl','normal','cpu-text')):
    """The best run so far; of two alike, the earlier in the list."""
    C=[(cost(S[n].get('bench')),i,n) for i,n in enumerate(of) if n in S and cost(S[n].get('bench')) is not None];return min(C)[2] if C else None
def laps(b):
    """Where the seconds before the fight went, the big ones first."""
    o=[]
    for k,w in(('start','start'),('boot','menu'),('loading','map')):
        d={x:v for x,v in (b.get(k) or {}).items() if x!='total' and v>=150}
        if d:o.append(w+' '+', '.join(f'{x} {v/1000:.1f}' for x,v in sorted(d.items(),key=lambda i:-i[1])[:7]))
    return'; '.join(o) or'not told'
def best(S):
    """Which way BEST in desktop/app/switches.js should be, in plain words. Only a test on the real screen may decide that."""
    R={n:row(s) for n,s in S.items() if n[0]!='_' and (s.get('bench') or {}).get('fps')};g=[R[n] for n in R if n.startswith('gl') or n=='again' and S[n].get('like')=='gl'];d=[R[n] for n in R if n in('normal','normal-2') or n=='again' and S[n].get('like')=='normal'];sec=lambda x:f'{x/1000:.1f} s';slow=lambda n:(S.get(n,{}).get('bench') or {}).get('slow')
    if not g or not d:return'BEST: stays null. '+('OpenGL gave no picture or no result.' if not g else'The Direct3D run failed, so there is nothing to compare with.')
    a,b=max(r['sum'] for r in g),max(r['sum'] for r in d);f,h=min(r['fps'] for r in g),min(r['fps'] for r in d);o=f"OpenGL froze {sec(a)} at worst in {len(g)} runs ({f} pictures a second at least), Direct3D {sec(b)} in {len(d)} ({h}). "
    if slow('normal') is not None:o+=f"A little program takes {slow('normal') or 'under 40'} ms with Direct3D, {slow('gl') or 'under 40'} ms with OpenGL. "
    if f<h-3 or a>b+300:return o+'BEST: stays null, OpenGL is worse here.'
    if b-a>300 and a<=max(300,b*.4):return o+("BEST: 'auto'. The app finds slow programs by itself and changes to OpenGL at the next start; other PCs keep Direct3D." if slow('normal') and not slow('gl') else"BEST: 'gl' would be right for this PC, but 'auto' would not find it (the canary called Direct3D quick), so set angle gl in the settings of this PC and leave null for others.")
    if slow('normal') and not slow('gl') and (S['normal'].get('took') or 0)>(S['gl'].get('took') or 0)+5:return o+"BEST: 'auto'. Both froze about as little, but Direct3D starts more slowly here."
    return o+'BEST: stays null. No clear difference in this visit.'

def main(root,mapname,only,air='',short=False):
    from common import install,awake,screen
    rep=os.path.join(root,'reports');os.makedirs(rep,exist_ok=True)
    for f in glob.glob(os.path.join(rep,'freeze*')):os.remove(f)
    exe=install(root)
    if not air:
        if not awake():sys.exit('LOCKED: the PC shows its lock screen, nothing was tested')
        time.sleep(12);awake();ok,why,D=screen()
        if not ok:sys.exit(why+' Nothing was tested. '+json.dumps(D))
        print('screen',json.dumps(D),flush=True)
    t0=time.time();tmp=tempfile.mkdtemp(prefix='slopfreeze-');drive=os.path.splitdrive(root)[0].upper();soft=os.path.splitdrive(tmp)[0].upper()
    base=os.path.join(os.environ['APPDATA'],'Slop Party','profiles');known={n:(a,w) for n,a,w in RUNS+MORE};names=[n for n in only if n in known] if only else SCREEN if short else [n for n,_,_ in RUNS];S={};done=[];last=55;pc=machine()
    print(json.dumps({'map':mapname,'screen':air or 'the real one',**pc,'app on':drive,'settings and shaders on':os.path.splitdrive(base)[0],'temporary folder on':soft,'memory swapped to':pagefile(),'free on '+soft:round(shutil.disk_usage(tmp).free/1e9,1)}),flush=True)
    watch=Watch(sorted({drive,soft}));watch.start()
    try:
        while True:
            n=plan(names,done,time.time()-t0,last,SHORT if short else LIMIT)
            if not n:break
            done.append(n);args,what=known[n];go,data=exe,None
            if not air:
                if not awake():print(n,'LOCKED, skipped',flush=True);continue
                ok,why,_=screen(.6)
                if not ok:print(n,'skipped.',why,flush=True);continue
            like=None
            if n=='again':
                like=winner(S)
                if not like:print(n,'skipped: no run gave a result',flush=True);continue
                args,what=known[like][0],'the best one, once more: '+like
            if n=='on-c':
                need=sum(os.path.getsize(os.path.join(d,f)) for d,_,l in os.walk(os.path.dirname(exe)) for f in l)*1.2+1e9
                if soft==drive or shutil.disk_usage(tmp).free<need:print(n,'skipped:','the app is on that disk already' if soft==drive else 'too little room',flush=True);continue
                app=os.path.join(tmp,'app');shutil.copytree(os.path.dirname(exe),app);go=os.path.join(app,NAME);data=os.path.join(tmp,'profiles')
                if os.path.isdir(os.path.join(base,'speedtest')):shutil.copytree(os.path.join(base,'speedtest'),os.path.join(data,'speedtest'),ignore=shutil.ignore_patterns('Singleton*','lockfile','reports'))
            o=os.path.join(rep,'freeze-'+n+'.json');tr=os.path.join(tmp,n+'.trace.json');t=time.time()
            try:p=subprocess.run([go,'--profile=speedtest','--timeout=100','--out='+o,'--trace='+tr,'--auto='+MAPS.get(n,mapname),'--mode=rounds','--bots=5','--bench='+str(PLAY),*(['--offscreen='+air] if air else []),*(['--data='+data] if data else []),*args],timeout=130);code=p.returncode
            except subprocess.TimeoutExpired:code='hung'
            took=time.time()-t;last=max(took,last if len(done)>1 else 0);S[n]={'what':what,**({'like':like} if like else{}),'took':round(took),'exit':code,'trace':tr if os.path.exists(tr) else None}
            try:r=json.load(open(o,encoding='utf8'));S[n]['bench']=r.get('bench') or {};S[n]['gpu']=(r.get('gpu') or {}).get('renderer');S[n]['errors']=(r.get('errors') or [])[:4]
            except Exception as e:S[n]['errors']=['no report: '+repr(e)[:120]]
            b=S[n].get('bench') or {};print(f"{n}: {round(took)} s, {b.get('fps')} fps, longest {b.get('worst')} ms, slow programs: {b.get('slow') or 'no'}, before the fight: {laps(b)}, canary {[(c.get('where'),c.get('waited'),c.get('ms')[:12],c.get('ok')) for c in b.get('canary') or []] or 'off'}, {S[n]['errors'] or 'no errors'}",flush=True)
        watch.stop=True;watch.join(2);S['_visit']={'pc':pc,'minutes':round((time.time()-t0)/60,1),'left out':[n for n in names if n not in done],'watch':watch.bad,'diary':events((time.time()-t0)/60+1)}
        print(f"PLAY OVER after {S['_visit']['minutes']} minutes, the PC is free again. Reading the recordings.",flush=True)
        L=[(n,S[n]['trace']) for n in S if n[0]!='_' and S[n].get('trace')]
        with cf.ProcessPoolExecutor(3) as ex:
            F={n:ex.submit(readtrace.read,t) for n,t in L}
            for n,f in F.items():
                try:S[n]['read']=where(watch,f.result())
                except Exception as e:S[n]['errors'].append('recording not read: '+repr(e)[:160])
        for n,t in L[:1]:
            with open(t,'rb') as a,gzip.open(os.path.join(rep,'freeze-'+n+'.trace.json.gz'),'wb',4) as b:shutil.copyfileobj(a,b,1<<20)
    finally:
        watch.stop=True;shutil.rmtree(tmp,ignore_errors=True)
        if os.path.exists(tmp):print('could not delete',tmp)
    json.dump(S,open(os.path.join(rep,'freeze-summary.json'),'w',encoding='utf8'),indent=1);print(table(S));print(verdict(S));print(best(S) if not air else'BEST: only a test on the real screen may decide that.')

def row(s):
    f=(s.get('read') or {}).get('freezes');b=s.get('bench') or {}
    if f is None:f=[{'ms':h['ms'],'cause':'?'} for h in b.get('hitches',[]) if h['ms']>=100]
    C={}
    for x in f:C[x['cause']]=C.get(x['cause'],0)+x['ms']
    w=[x['system'] for x in f if x.get('system')]
    return{'fps':b.get('fps'),'n':len(f),'longest':max((x['ms'] for x in f),default=0),'sum':sum(x['ms'] for x in f),'causes':sorted(C.items(),key=lambda c:-c[1]),'who':{v:sum(x['ms'] for x in f if x.get('verdict')==v) for v in'ACB?'} if any(x.get('verdict') for x in f) else None,'faults':sum(x['ours'] for x in w) if w else None,'graphics':sum(x['graphics'] for x in w) if w else None,'queue':{d:max(x['disks'].get(d,{}).get('queue',0) for x in w) for d in(w[0]['disks'] if w else [])}}
def table(S):
    W=readtrace.WORDS;o=['','| Run | Pictures a second: asked for / really handed to the screen | Freezes | Longest | Frozen in all | What filled them | Meanwhile: driver computing / another part of the app / nobody working / unclear | Little programs loaded in the fight | Pages from disk | Longest disk queue |','|---|---|---|---|---|---|---|---|---|---|']
    for n,s in S.items():
        if n[0]=='_':continue
        r=row(s);L=(s.get('read') or {}).get('loads');o.append(f"| {n}: {s['what']} | {r['fps']} / {shown(s)} | {r['n']} | {r['longest']/1000:.2f} s | {r['sum']/1000:.1f} s | "+('; '.join(f"{W.get(k,k)} {v/1000:.1f} s" for k,v in r['causes'][:3]) or 'nothing')+' | '+(' / '.join(f'{r["who"][v]/1000:.1f} s' for v in'ACB?') if r['who'] else'?')+f" | {L['n'] if L else '?'}"+(f" in {L['ms']} ms, slowest {L['worst']}" if L and L['n'] else'')+f" | {'?' if r['faults'] is None else str(r['faults'])} | {', '.join(f'{d} {q}' for d,q in r['queue'].items()) or '?'} |")
    for n,s in S.items():
        if n[0]=='_':continue
        for c in (s.get('bench') or {}).get('canary') or []:o.append(f"{n}, canary behind the loading picture ({c.get('where')}): waited {c.get('waited',0)/1000:.1f} s, {'all quiet' if c.get('ok') else 'gave up'}{', '+c['note'] if c.get('note') else ''}; milliseconds to build each: {' '.join(str(round(m[0])) for m in c.get('ms',[])[:40])}")
        d=(s.get('read') or {}).get('driver')
        if d:o.append(f"{n}, driver threads computing in the background, percent of one core, second by second (0 = the fight begins): "+' '.join(f'{i}:{round(x*100)}' for i,x in d if i>=-25))
        v=(s.get('read') or {}).get('vram')
        if v:o.append(f"{n}, video memory in MB, least and most: {v}")
    for n,s in S.items():
        for f in sorted((s.get('read') or {}).get('freezes',[]) if n[0]!='_' else [],key=lambda f:-f['ms'])[:4]:
            g=f['who'].get('graphics thread',{});o.append(f"{n}, second {f['at']}: {f['ms']} ms. {f['why']}."+(f" Longest: {g['longest'][0][1]} ms in {g['longest'][0][0][-120:]}." if g.get('longest') else ''))
            if f.get('threads'):o.append('    threads: '+'; '.join(f"{t['who']} [{t['file']}] {round(t['share']*100)}% {t['doing']}" for t in f['threads']['threads'][:5])+f". Others: {f['threads']['others']}. Video memory: {f.get('vram')}. = {f.get('verdict')}")
        if n[0]!='_' and s.get('errors'):o.append(f"{n}: {s['errors']}")
    return'\n'.join(o+['',json.dumps(S.get('_visit',{}))])
def shown(s):
    x=(s.get('read') or {}).get('shown') or {};return f"{x['fps']}, longest gap {x['longest']} ms" if x.get('fps') else'not told'
def verdict(S):
    """In plain words: is it the driver, who held things up, and which way of drawing is better. Freezes come and go by themselves, so only a big difference counts."""
    R={n:row(s) for n,s in S.items() if n[0]!='_' and (s.get('bench') or {}).get('fps')};N=[R[n]['sum'] for n in('normal','normal-2') if n in R]
    if not N:return'VERDICT: none, the normal run did not run or failed.'
    lo,hi=min(N),max(N);sec=lambda x:f'{x/1000:.1f} s';o=[f"VERDICT. The new version froze {' and '.join(map(sec,N))} of {PLAY} s."]
    if hi<300:o.append('That is almost nothing.'+(f" Without canary and rehearsal it was {sec(R['cold']['sum'])}, so they are what helps." if 'cold' in R and R['cold']['sum']>max(600,hi*2.5) else' But the old way froze as little in this visit, so this proves nothing yet.' if'cold' in R else''))
    elif'cold' in R:o.append(f"Without canary and rehearsal: {sec(R['cold']['sum'])}. "+('They help, but not enough.' if hi<R['cold']['sum']*.6 else'They make no clear difference.'))
    W={v:sum((r['who'] or {}).get(v,0) for r in R.values()) for v in'ACB?'};t=sum(W.values())
    if not t:o.append('Who held things up: not seen (no freeze, or the threads could not be watched).')
    elif W['A']>t*.6:o.append(f"WHO: the driver. During {sec(W['A'])} of {sec(t)} of all freezes one of its own threads was computing while everybody waited: it was polishing earlier shaders, and a new small one had to queue behind them (explanation A).")
    elif W['B']>t*.6:o.append(f"WHO: nobody. During {sec(W['B'])} of {sec(t)} of all freezes no thread of the graphics process was computing: it waited for something outside, a lock, the card or video memory (explanation B). See the wait reasons and the video memory above.")
    elif W['C']>t*.6:o.append(f"WHO: the app itself, outside the graphics process, during {sec(W['C'])} of {sec(t)} of all freezes: {', '.join(sorted({f['elsewhere'] for s in S.values() for f in ((s.get('read') or {}).get('freezes') or [] if isinstance(s,dict) else []) if f.get('elsewhere')}))}.")
    else:o.append(f"WHO: mixed. Driver computing {sec(W['A'])}, another part of the app {sec(W['C'])}, nobody working {sec(W['B'])}, unclear {sec(W['?'])}.")
    for n,w in(('vulkan','Vulkan'),('gl','OpenGL'),('one-thread','Building programs on the graphics thread itself'),('nohud','No text and buttons'),('on-c','Everything on C:'),('cpu-text','Text drawn by the processor'),('gl-castle','OpenGL in the Castle')):
        if n in R:
            x=R[n]['sum'];o.append(f"{w} ({n}): {sec(x)}, {R[n]['fps']} pictures a second. "+('Clearly better.' if x<lo*.4 and lo>500 else'Worse.' if x>max(hi*1.5,hi+300) else'No clear difference.'))
        elif n in S and n in('vulkan','gl'):o.append(f"{w}: no picture or no result, {S[n].get('errors')}.")
    if 'normal-2' in R and R['normal']['sum']>500 and R['normal-2']['sum']<R['normal']['sum']*.4:o.append('Careful: the second normal run froze far less than the first. The driver keeps what it learned, so the runs in between profit too.')
    return'\n'.join(o)
if __name__=='__main__':
    a=[x for x in sys.argv[1:] if x not in('offscreen','screen')]   # 'offscreen' at the end: 4K into an invisible window, for when the TV is off or somebody uses the PC
    if not a:sys.exit(__doc__)
    main(os.path.abspath(a[0]),a[1] if len(a)>1 else 'Suburb',a[2].split(',') if len(a)>2 else None,'3840x2160' if 'offscreen' in sys.argv else '','screen' in sys.argv)
