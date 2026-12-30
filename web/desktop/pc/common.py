"""What both tests on the PC need: the app put together from this checkout, and a screen that is awake."""
import hashlib,json,os,shutil,sys,time,urllib.request,zipfile
HERE=os.path.dirname(os.path.abspath(__file__));DESK=os.path.dirname(HERE);WEB=os.path.dirname(DESK)
V='45.8.3';SUM='ecd177071a451c969516cc945187ea1c9dcd5c95804c852081e8d36a994c7600'
def install(root):
    """Electron (from GitHub, checked) if it is missing, then always the newest game files. Returns the program."""
    app=os.path.join(root,'Slop Party');exe=os.path.join(app,'Slop Party.exe')
    if not os.path.exists(exe):
        z=os.path.join(root,'electron.zip')
        if not os.path.exists(z):print('downloading Electron',flush=True);urllib.request.urlretrieve(f'https://github.com/electron/electron/releases/download/v{V}/electron-v{V}-win32-x64.zip',z)
        h=hashlib.sha256(open(z,'rb').read()).hexdigest()
        if h!=SUM:sys.exit('checksum mismatch '+h)
        zipfile.ZipFile(z).extractall(app);os.rename(os.path.join(app,'electron.exe'),exe);os.remove(z)
        d=os.path.join(app,'resources','default_app.asar');os.path.exists(d) and os.remove(d)
    r=os.path.join(app,'resources')
    for n in('app','game'):shutil.rmtree(os.path.join(r,n),ignore_errors=True)
    shutil.copytree(os.path.join(DESK,'app'),os.path.join(r,'app'));g=os.path.join(r,'game');os.makedirs(os.path.join(g,'img'))
    shutil.copy(os.path.join(WEB,'index.html'),g)
    for n in('js','audio','fonts','vendor'):shutil.copytree(os.path.join(WEB,n),os.path.join(g,n))
    shutil.copytree(os.path.join(WEB,'img','cards'),os.path.join(g,'img','cards'))
    v=json.load(open(os.path.join(DESK,'app','package.json')))['version'];json.dump({'version':v},open(os.path.join(g,'version.json'),'w'));print('app ready, game',v,flush=True);return exe
def screen(seconds=1.2):
    """Is a picture really shown? Returns (True or False, one sentence why not, details). Asks Windows three things: how many screens there are, whether they are switched off, and how often the desktop is refreshed right now.
    What Windows cannot know: a TV in standby that still answers over HDMI looks like one that is on."""
    import ctypes,threading,uuid
    u=ctypes.windll.user32;D={'screens':u.GetSystemMetrics(80),'size':[u.GetSystemMetrics(0),u.GetSystemMetrics(1)],'power':None,'hz':None}
    if D['screens']<1:return False,'NO SCREEN: Windows sees no screen at all. Switch the TV on, choose the PC on it, then start again.',D
    try:                                                                       # Windows calls back at once with the state of the screen: 0 off, 1 on, 2 dimmed
        p=ctypes.windll.powrprof;got=[];CB=ctypes.WINFUNCTYPE(ctypes.c_ulong,ctypes.c_void_p,ctypes.c_ulong,ctypes.c_void_p)
        def heard(ctx,kind,s):
            if s:got.append(int.from_bytes(ctypes.string_at(s+20,4),'little'))   # 16 bytes name, 4 bytes length, then the value
            return 0
        f=CB(heard);A=(ctypes.c_void_p*2)(ctypes.cast(f,ctypes.c_void_p).value,None);h=ctypes.c_void_p();g=ctypes.create_string_buffer(uuid.UUID('6fe69556-704a-47a0-8f24-c28d936fda47').bytes_le,16)
        if not p.PowerSettingRegisterNotification(g,2,ctypes.byref(A),ctypes.byref(h)):time.sleep(.3);p.PowerSettingUnregisterNotification(h)
        D['power']=got[-1] if got else None
    except Exception as e:D['power?']=repr(e)[:80]
    try:                                                                       # DwmFlush waits for the next refresh of the desktop; in a thread, because with a sleeping screen it may wait for ever
        n=[0];on=[True];w=ctypes.windll.dwmapi
        def count():
            while on[0] and not w.DwmFlush():n[0]+=1
        threading.Thread(target=count,daemon=True).start();t=time.perf_counter();time.sleep(seconds);k=n[0];on[0]=False;D['hz']=round(k/(time.perf_counter()-t),1)
    except Exception as e:D['hz?']=repr(e)[:80]
    if D['power']==0:return False,'SCREEN ASLEEP: Windows has switched the screen off and would not wake it. Press a key on the keyboard or a button on the TV remote, then start again.',D
    if D['hz'] is not None and D['hz']<20:return False,f"SCREEN NOT SHOWING: Windows refreshes the desktop only {D['hz']} times a second, so the screen sleeps or is off. Switch the TV on, choose the PC on it, then start again.",D
    return True,'',D
def awake():
    """Wake the screen and keep it on: with a sleeping screen Windows stops showing pictures and every number is worthless (2026-12-30). False = the PC is locked, so nothing would be visible."""
    import ctypes
    k,u=ctypes.windll.kernel32,ctypes.windll.user32;k.SetThreadExecutionState(0x80000003)
    for d in(3,-3):u.mouse_event(1,d,d,0,0);time.sleep(.2)
    h=u.OpenInputDesktop(0,False,0x100);h and u.CloseDesktop(h);return bool(h)
