"""Reads one of Chromium's own recordings (the app's --trace=file) and says for every freeze which part of the app was busy with what.   python readtrace.py recording.json[.gz]
A thread is a queue of work. For each freeze this follows the work down to the innermost named piece, adds up the time spent there itself, and translates the name."""
import gzip,json,re,sys
from collections import defaultdict
# who does what: (process, thread) in Chromium's words -> ours
WHO=[('graphics thread','GPU','CrGpuMain'),('picture assembly','GPU','VizCompositorThread'),('graphics mailman','GPU','Chrome_ChildIOThread'),('app, files and input','Browser','Chrome_IOThread'),('app window','Browser','CrBrowserMain'),('game script','Renderer','CrRendererMain'),('page assembly','Renderer','Compositor')]
# kind, words, pattern. The first that fits the names of the work, innermost first, wins. SKIA before the shader words: the browser's own drawing compiles too
SKIA=re.compile(r'Raster|Skia|Skottie|GrContext|GrGL|Gr[A-Z]|SkSL|Ganesh|Graphite|DrawQuad')
SHADER=re.compile(r'D3DCompile|HLSL|compileTo|Executable|ProgramD3D|ShaderD3D|CompileShader|LinkProgram|::link|Link(Load)?(Job|Task|Event)|LoadTask|PipelineState|CreatePipeline|GraphicsPipeline|PipelineCache|(Pixel|Vertex|Geometry)Shader|Translat|loadBinary|ProgramCache|ProgramBinary',re.I)
KINDS=[('disk','reading or writing files',re.compile(r'ReadFile|WriteFile|OpenFile|disk_cache|SimpleEntry|SimpleIndex|SimpleFile|BlockFile|File(::|Util|Proxy|Stream|Info)|GpuDiskCache|ShaderDiskCache|LoadLibrary|MapFile',re.I)),
 ('upload','loading pictures onto the card',re.compile(r'TexImage|TexSubImage|TexStorage|GenerateMipmap|CopySubTexture|CopyTexture|BufferData|BufferSubData|Upload|WritePixels|CopySharedImage|ImageTransferCache|TransferCache',re.I)),
 ('card','waiting until the card has drawn everything it was given',re.compile(r'finishImpl|finishToSerial|WaitForFence|waitForSerial|ClientWaitSync|getQueryResult|SyncQuery',re.I)),
 ('window','handing the finished picture to Windows',re.compile(r'SwapBuffers|Present|DXGI|DirectComp|DComp|DCLayer|SwapChain|WaitForVsync|BeginFrameSource|FinishFrame',re.I)),
 ('memory','sweeping memory',re.compile(r'\bGC|V8\.GC|MajorGC|MinorGC|Scaveng|MarkCompact|BlinkGC|CrossThreadGC',re.I)),
 ('answer','waiting until the graphics thread answers',re.compile(r'WaitFor(GetOffset|Token|Cmd|Space)|CommandBufferHelper|CommandBufferProxy.*Wait|SyncToken|GpuChannelHost|Finish\b|ClientWait',re.I)),
 ('draw','drawing the 3D world (the driver works or waits inside a normal draw order)',re.compile(r'glDraw|DrawElements|DrawArrays|kDraw|CommandBuffer|DoCommands|PutChanged|DecoderClient|Scheduler|ClearBuffer|glClear|ReadPixels|QueryCounter',re.I)),
 ('page','laying out and painting the text on screen',re.compile(r'Layout|Paint|UpdateLayer|Style|Commit|Layerize|Compositing|Decode.*Image|ImageDecode',re.I)),
 ('script','running the game script',re.compile(r'FunctionCall|FireAnimationFrame|EvaluateScript|RunMicrotasks|v8\.|TimerFire|EventDispatch',re.I))]
WORDS={**{k:w for k,w,_ in KINDS},'skia-shader':"building one of the browser's own little programs for text and buttons",'skia':'drawing text and buttons (the browser itself)','shader':'building a shader for the 3D world','other':'work without a name we know','idle':'nothing at all'}
def kind(path):
    """path: names of nested pieces of work, outermost first."""
    up=list(reversed(path));sk=any(SKIA.search(n) for n in path)
    for n in up:
        if SHADER.search(n):return'skia-shader' if sk else'shader'
        for k,_,p in KINDS[:5]:
            if p.search(n):return k
    if sk:return'skia'
    for n in up:
        for k,_,p in KINDS[5:]:
            if p.search(n):return k
    return'other'
def load(f):
    with(gzip.open if str(f).endswith('.gz') else open)(f,'rt',encoding='utf8',errors='replace') as h:t=h.read()
    try:j=json.loads(t)
    except ValueError:j=json.loads(t[:t.rfind('},')+1]+']}')   # the app was closed while writing: keep what is there
    return j['traceEvents'] if isinstance(j,dict) else j
def slices(ev):
    """Every thread's pieces of work: {(pid,tid):[[start,end,name,cpu or None]]}, microseconds. B/E pairs are joined, unfinished ones end with the recording."""
    S=defaultdict(list);open_=defaultdict(list);last=0
    for e in ev:
        p=e.get('ph');k=(e.get('pid'),e.get('tid'))
        if p=='X':
            n=e['name'];a=e.get('args') or {};c=(a.get('chrome_task_annotator') or {}) if isinstance(a,dict) else {}
            if n in('ThreadControllerImpl::RunTask','ThreadPool_RunTask','TaskGraphRunner::RunTask','SequenceManager RunTask') or n.endswith('RunTask'):n+=' '+str((a.get('src_func') or (a.get('src') or {}).get('func') if isinstance(a.get('src'),dict) else a.get('src_func')) or '') if isinstance(a,dict) else ''
            elif isinstance(a,dict) and isinstance(a.get('command'),str):n+=' '+a['command']
            S[k].append([e['ts'],e['ts']+e.get('dur',0),n.strip(),e.get('tdur')]);last=max(last,e['ts']+e.get('dur',0))
        elif p=='B':open_[k].append([e['ts'],None,e['name'],None,e.get('tts')]);last=max(last,e['ts'])
        elif p=='E' and open_[k]:
            s=open_[k].pop();s[1]=e['ts'];s[3]=e['tts']-s[4] if s[4] is not None and 'tts' in e else None;S[k].append(s[:4]);last=max(last,e['ts'])
    for k,l in open_.items():
        for s in l:s[1]=max(last,s[0]);S[k].append(s[:4])
    for l in S.values():l.sort(key=lambda s:(s[0],-s[1]))
    return S
def work(L,a,b):
    """What one thread did between a and b: ({path: own microseconds}, busy microseconds, processor microseconds or None)."""
    own=defaultdict(float);busy=0;cpu=0;known=False;st=[]
    def close(to):
        while st and st[-1][1]<=to:
            s=st.pop();d=max(0,min(b,s[1])-max(a,s[0]));own[tuple(x[2] for x in st)+(s[2],)]+=d-s[4]
            if st:st[-1][4]+=d
    for s in L:
        if s[0]>=b:break
        if s[1]<=a:continue
        close(s[0]);d=min(b,s[1])-max(a,s[0])
        if not st:
            busy+=d
            if s[3] is not None:known=True;cpu+=s[3]*(d/max(1,s[1]-s[0]))
        st.append([s[0],s[1],s[2],s[3],0])
    close(float('inf'));return own,busy,cpu if known else None
def read(f,least=100):
    ev=load(f);proc,thr={},{};t0=min((e['ts'] for e in ev if e.get('ts') and e.get('ph')!='M'),default=0);t1=max((e.get('ts',0)+e.get('dur',0) for e in ev if e.get('ph')!='M'),default=0)
    for e in ev:
        if e.get('ph')=='M':
            if e['name']=='process_name':proc[e['pid']]=str(e['args'].get('name',''))
            elif e['name']=='thread_name':thr[e['pid'],e['tid']]=str(e['args'].get('name',''))
    marks=[(e['ts'],float(e['name'].split(':')[1])) for e in ev if str(e.get('name','')).startswith('slop-freeze:') and e.get('ph') in('I','i','R','n','b','X')]
    if not marks:                                                              # an older game version: look for the gaps between two pictures ourselves
        fr=defaultdict(list)
        for e in ev:
            if e.get('name') in('FireAnimationFrame','PageAnimator::serviceScriptedAnimations') and e.get('ph') in('X','B','I'):fr[e['pid'],e['tid']].append(e['ts'])
        l=sorted(max(fr.values(),key=len)) if fr else [];marks=[(y,(y-x)/1000) for x,y in zip(l,l[1:]) if y-x>=least*1000]
    S=slices(ev);ids=[]
    for w,p,t in WHO:
        c=[k for k,n in thr.items() if n==t and p in proc.get(k[0],'') and S.get(k)];c and ids.append((w,max(c,key=lambda k:len(S[k]))))
    pool=[k for k,n in thr.items() if 'GPU' in proc.get(k[0],'') and n.startswith('ThreadPool') and k in S]
    out=[]
    for ts,ms in sorted(set(marks)):
        if ms<least:continue
        a,b=ts-ms*1000-17000,ts;F={'at':round((ts-t0)/1e6,1),'ms':round(ms),'from':a,'to':b,'who':{}}
        for w,k in ids:
            own,busy,cpu=work(S[k],a,b);K=defaultdict(float)
            for p,d in own.items():K[kind(p)]+=d
            K['idle']=max(0,b-a-busy);top=sorted(own.items(),key=lambda x:-x[1])[:3]
            F['who'][w]={'busy':round(busy/1000),'cpu':None if cpu is None else round(cpu/1000),'kinds':{x:round(d/1000) for x,d in sorted(K.items(),key=lambda x:-x[1]) if d>=1000},'longest':[[' > '.join(p[-3:]),round(d/1000)] for p,d in top if d>=1000]}
        h=[(d,p) for k in pool for p,d in work(S[k],a,b)[0].items()];h.sort(key=lambda x:-x[0]);F['helpers']=[[' > '.join(p[-3:]),round(d/1000)] for d,p in h[:2] if d>2e4]
        F['cause'],F['why']=blame(F);out.append(F)
    # pictures really handed to the screen: the picture assembly in the graphics process notes every one, whatever draws (Direct3D, OpenGL, Vulkan). The game's own count only says how often it was asked to draw
    P=[];
    for n in('Graphics.Pipeline.DrawAndSwap','Display::DrawAndSwap','SkiaRenderer::SwapBuffers'):
        P=sorted({e['ts'] for e in ev if e.get('name')==n and e.get('ph') in('X','B','b','S') and 'GPU' in proc.get(e.get('pid'),'GPU')})
        if len(P)>20:break
    gap=[(b-a)/1000 for a,b in zip(P,P[1:])];shown={'n':len(P),'fps':round((len(P)-1)/((P[-1]-P[0])/1e6),1) if len(P)>20 else None,'longest':round(max(gap,default=0)),'over100':sum(g>=100 for g in gap)}
    big=[x for k,l in S.items() if 'GPU' in proc.get(k[0],'') for x in l if x[2].startswith(('LoadTaskD3D::load','LinkTaskD3D::link','LinkTaskVk::link','LoadTaskVk','ProgramGL::linkJobImpl'))];made=len(big)-sum(1 for e in ev if e.get('name')=='kLinkProgram' and e.get('ph') in('X','B'))
    loads={'n':len(big),'ms':round(sum(x[1]-x[0] for x in big)/1000),'worst':round(max((x[1]-x[0] for x in big),default=0)/1000),'skia':made}   # finished programs handed to the driver during the fight; skia = the browser's own among them
    return{'shown':shown,'loads':loads,'file':str(f),'seconds':round((t1-t0)/1e6,1),'t0':t0,'t1':t1,'events':len(ev),'pids':{str(p):n for p,n in proc.items()},'threads':[w for w,_ in ids],'freezes':out}
def blame(F):
    """The kind of work that filled most of the freeze, looking at the graphics thread first, because everybody else waits for it."""
    W=F['who'];n=F['ms']
    for w in('graphics thread','picture assembly','game script','app window','app, files and input'):
        x=W.get(w)
        if not x:continue
        k=next((k for k in x['kinds'] if k not in('idle',)),None);d=x['kinds'].get(k,0) if k else 0
        if w=='game script' and k=='answer':continue
        if d>=n*.4:
            s=f"{w}: {WORDS[k]}, {d} of {n} ms"
            if x['cpu'] is not None and x['busy']:s+=', really computing' if x['cpu']>x['busy']*.6 else f", but the processor worked only {x['cpu']} ms of it: it was waiting for the driver, the card or the disk"
            return k if w!='game script' or k!='script' else 'script',s
    g=W.get('graphics thread')
    if g and g['kinds'].get('idle',0)>n*.6:return'idle','the graphics thread had nothing to do: the holdup is before it (page, app or Windows)'
    return'mixed','no single piece of work fills it'
def tell(r):
    print(f"{r['file']}: {r['seconds']} s, {r['events']} notes, {len(r['freezes'])} freezes over 0.1 s")
    for f in r['freezes']:
        print(f"  second {f['at']}: {f['ms']} ms. {f['why']}")
        for w,x in f['who'].items():
            if x['longest'] and x['busy']>f['ms']*.15:print(f"      {w}: busy {x['busy']} ms"+(f" (computing {x['cpu']})" if x['cpu'] is not None else'')+'; '+'; '.join(f'{d} ms {p[-110:]}' for p,d in x['longest']))
        for p,d in f['helpers']:print(f'      a helper of the graphics thread: {d} ms {p[-110:]}')
if __name__=='__main__':tell(read(sys.argv[1]))
