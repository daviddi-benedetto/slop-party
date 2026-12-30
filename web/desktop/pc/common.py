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
def awake():
    """Wake the screen and keep it on: with a sleeping screen Windows stops showing pictures and every number is worthless (2026-12-30). False = the PC is locked, so nothing would be visible."""
    import ctypes
    k,u=ctypes.windll.kernel32,ctypes.windll.user32;k.SetThreadExecutionState(0x80000003)
    for d in(3,-3):u.mouse_event(1,d,d,0,0);time.sleep(.2)
    h=u.OpenInputDesktop(0,False,0x100);h and u.CloseDesktop(h);return bool(h)
