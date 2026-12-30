// Slop Party, standalone: opens the game in its own window, straight from the game folder on disk. No server, no network.
const {app,BrowserWindow,protocol,session,ipcMain,screen,Menu,powerSaveBlocker}=require('electron');
const fs=require('fs'),path=require('path'),os=require('os'),{execFile}=require('child_process'),{parse,isSoftware,tidy,stored,chromium,pick,slow}=require('./switches.js');
const T0=Date.now(),O=parse(process.argv.slice(1),process.cwd()),HOME='slop://game/',PAGES='slop://app/';
const GAME=O.game||[path.join(process.resourcesPath||'','game'),path.resolve(__dirname,'../..')].find(d=>fs.existsSync(path.join(d,'index.html')))||'';
const TYPES={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',mjs:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',json:'application/json',png:'image/png',jpg:'image/jpeg',webp:'image/webp',svg:'image/svg+xml',ttf:'font/ttf',woff2:'font/woff2',mp3:'audio/mpeg',ogg:'audio/ogg',wav:'audio/wav',glb:'model/gltf-binary',wasm:'application/wasm'};
const CSP="default-src 'self' blob: data:; font-src 'self' slop:; script-src 'self' 'unsafe-inline' blob:; style-src 'self' 'unsafe-inline'; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'none'";
const R={ok:false,app:app.getVersion(),game:null,electron:process.versions.electron,chrome:process.versions.chrome,started:new Date(T0).toISOString(),args:process.argv.slice(1),profile:null,gpu:null,screen:null,computer:null,loadSeconds:null,bench:null,script:null,shot:null,page:null,errors:[]};
const DRIVEN=app.commandLine.hasSwitch('remote-debugging-port');   // an agent drives this copy: Playwright needs eval inside the page
const TRACE=(process.argv.find(a=>a.startsWith('--trace='))||'').slice(8),NOHUD=process.argv.includes('--nohud'),COLD=process.argv.includes('--cold'),OFF=(process.argv.find(a=>/^--offscreen=\d+x\d+$/.test(a))||'').slice(12).split('x').map(Number);if(OFF[1])O.hidden=O.agent=true;   // for desktop/pc/freezetest.py: record what every part of the app does while the benchmark plays; play without any text or buttons; --cold: without the canary and the rehearsal behind the loading picture. --offscreen=3840x2160: draw at that size into thin air at 60 pictures a second, no window, no screen needed
let win=null,done=false;
const wait=ms=>new Promise(r=>setTimeout(r,ms)),note=t=>{if(R.errors.length<50&&!R.errors.includes(t))R.errors.push(String(t).slice(0,900))};

// --- before Chromium starts: which card, which speed limits ---
const S=(k,v)=>app.commandLine.appendSwitch(k,v);
S('force_high_performance_gpu');S('ignore-gpu-blocklist');if(!app.commandLine.hasSwitch('disable-gpu-rasterization'))S('enable-gpu-rasterization');S('autoplay-policy','no-user-gesture-required');
S('disable-background-timer-throttling');S('disable-renderer-backgrounding');S('disable-backgrounding-occluded-windows');S('disable-features','CalculateNativeWinOcclusion');
S('gpu-disk-cache-size-kb','262144');   // finished shaders stay on disk between starts; the default is so small that a few arenas push each other out
S('js-flags','--max-semi-space-size=64 --expose-gc');   // a bigger nursery: short-lived rubbish is cleared less often, so fewer tiny hitches; the game sweeps by itself behind the loading picture
S('disable-component-update');S('disable-background-networking');S('no-proxy-server');S('host-resolver-rules','MAP * ~NOTFOUND');   // no address on the internet can even be looked up
if(O.allowSoftware)S('enable-unsafe-swiftshader');
Menu.setApplicationMenu(null);   // also removes Ctrl+W and Ctrl+R: crouching while walking must never close the game
protocol.registerSchemesAsPrivileged([{scheme:'slop',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true,stream:true,codeCache:true}}]);

// --- a profile = one folder with settings and compiled shaders. Two copies never share one ---
const base=O.data||path.join(app.getPath('appData'),'Slop Party','profiles');
function takeProfile(){const take=n=>{const d=path.join(base,n);fs.mkdirSync(d,{recursive:true});app.setPath('userData',d);R.profile=n;return app.requestSingleInstanceLock()};
 if(O.profile)return take(O.profile);if(!O.agent)return take('player');
 for(let i=1;i<=64;i++)if(take('agent-'+i))return true;return false}
const mine=takeProfile();
// choices made in the settings that only work from the very start: a small file next to the profile. The command line wins over the file, --uncapped over both
const SWITCHES=path.join(base,R.profile+'.switches.json'),saved=stored((()=>{try{return fs.readFileSync(SWITCHES,'utf8')}catch{return''}})()),use={angle:O.angle??saved.angle,slow:saved.slow,vsync:O.uncapped?false:O.vsync??saved.vsync};
const store=more=>{try{fs.writeFileSync(SWITCHES,JSON.stringify({angle:saved.angle,vsync:saved.vsync,slow:saved.slow,...more}))}catch(e){note('switches: '+e.message)}};
if(saved.failed){note('The game never got a picture with '+saved.failed+' last time, so it draws the normal way again');if(mine)store()}
for(const[k,v]of chromium(use))v===undefined?app.commandLine.appendSwitch(k):S(k,v);
const way=pick(use)||'d3d11',chosen=!use.angle&&way!=='d3d11';   // chosen = nobody asked for it, the app picked it by itself because little programs are slow with Direct3D here
R.switches={angle:use.angle,vsync:use.vsync,way,...(chosen&&{chosen}),...(Object.keys(saved.slow).length&&{slow:saved.slow}),...(saved.failed&&{failed:saved.failed})};
const trying=mine&&!O.angle&&way!=='d3d11';if(trying)store({trying:true});   // taken back as soon as a graphics card has answered
if(!mine){if(O.agent){note('The profile "'+R.profile+'" is already in use by another copy: give every copy its own --profile=name');finish(1)}else app.exit(0)}   // a second double click just brings the first window back
else{app.on('second-instance',()=>{if(win&&!O.agent){if(win.isMinimized())win.restore();win.focus()}});app.on('window-all-closed',()=>finish());app.whenReady().then(start).catch(e=>{note('start: '+(e.stack||e));finish(1)})}

/** Hand out files of one folder and nothing outside it. */
async function serve(q){const u=new URL(q.url),root=u.host==='game'?GAME:u.host==='app'?path.join(__dirname,'pages'):null;if(!root)return new Response('no',{status:404});
 let f;try{f=path.resolve(root,'.'+decodeURIComponent(u.pathname))}catch{return new Response('bad address',{status:400})}if(f===path.resolve(root))f=path.join(root,'index.html');
 if(!f.startsWith(path.resolve(root)+path.sep))return new Response('no',{status:403});
 try{const b=await fs.promises.readFile(f);return new Response(b,{headers:{'content-type':TYPES[path.extname(f).slice(1).toLowerCase()]||'application/octet-stream','content-length':String(b.length),'cache-control':'no-cache','content-security-policy':DRIVEN?CSP.replace("'unsafe-inline' blob:","'unsafe-inline' 'unsafe-eval' blob:"):CSP,...(/\.ttf$/.test(f)?{'access-control-allow-origin':'*'}:{})}})}
 catch{if(!/favicon/.test(f))note('missing file: '+u.pathname);return new Response('not found',{status:404})}}

async function start(){
 const ses=session.defaultSession;ses.setSpellCheckerEnabled(false);ses.protocol.handle('slop',serve);
 ses.webRequest.onBeforeRequest((d,cb)=>cb({cancel:!/^(slop|blob|data|devtools|chrome-extension):/.test(d.url)}));   // the game never needs the internet, so it cannot reach it
 const fine=new Set(['pointerLock','fullscreen','keyboardLock','clipboard-sanitized-write']);ses.setPermissionRequestHandler((w,p,cb)=>cb(fine.has(p)));ses.setPermissionCheckHandler((w,p)=>fine.has(p));
 try{R.game=JSON.parse(fs.readFileSync(path.join(GAME,'version.json'),'utf8'))}catch{}
 const D=screen.getPrimaryDisplay();R.screen={width:D.size.width,height:D.size.height,scale:D.scaleFactor,hz:D.displayFrequency};if(OFF[1])R.screen={offscreen:true,width:OFF[0],height:OFF[1],scale:1,hz:60};
 R.computer={os:os.version()+' '+os.release(),cpu:os.cpus()[0]?.model.trim(),threads:os.cpus().length,memoryGB:Math.round(os.totalmem()/2**30)};
 const W=O.windowed,b=D.bounds;
 win=new BrowserWindow({title:'Slop Party'+(R.profile==='player'?'':' ('+R.profile+')'),backgroundColor:'#7fbdee',show:false,autoHideMenuBar:true,icon:process.platform==='win32'?undefined:path.join(__dirname,'icon.png'),
  ...(OFF[1]?{width:OFF[0],height:OFF[1],useContentSize:true,frame:false}:W?{width:W.w,height:W.h,useContentSize:true,...(O.at||{}),center:!O.at}:{x:b.x,y:b.y,width:Math.min(1280,b.width),height:Math.min(720,b.height),fullscreen:true}),
  webPreferences:{...(OFF[1]&&{offscreen:{useSharedTexture:process.platform==='win32',deviceScaleFactor:1}}),preload:path.join(__dirname,'preload.js'),contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true,backgroundThrottling:false,spellcheck:false,devTools:O.devtools||DRIVEN,additionalArguments:['--slop-version='+app.getVersion(),'--slop-hz='+(OFF[1]?60:D.displayFrequency||0),'--slop-switches='+JSON.stringify(R.switches)]}});
 const wc=win.webContents;let hz=OFF[1]?60:D.displayFrequency;if(OFF[1]){win.setMinimumSize(OFF[0],OFF[1]);win.setBounds({x:0,y:0,width:OFF[0],height:OFF[1]});wc.setFrameRate(60);R.painted=0;wc.on('paint',e=>{R.painted++;e.texture?.release()})}const look=()=>{if(OFF[1]||!win||win.isDestroyed())return;const h=screen.getDisplayMatching(win.getBounds()).displayFrequency;if(h&&h!==hz){hz=R.screen.hz=h;wc.send('slop:hz',h)}};screen.on('display-metrics-changed',look);screen.on('display-added',look);screen.on('display-removed',look);win.on('moved',look);   // the TV was switched from 30 to 60 Hz, or the window moved to another screen
 wc.setAudioMuted(O.mute);wc.setWindowOpenHandler(()=>({action:'deny'}));wc.on('will-navigate',(e,u)=>{if(!String(e.url||u).startsWith('slop://'))e.preventDefault()});win.on('page-title-updated',e=>e.preventDefault());
 wc.on('before-input-event',(e,i)=>{if(i.type!=='keyDown'||i.isAutoRepeat)return;if(i.key==='F11'||(i.alt&&i.key==='Enter')){e.preventDefault();full(!win.isFullScreen())}else if(i.alt&&i.key==='F4'){e.preventDefault();finish()}else if(i.key==='F12'&&O.devtools)wc.openDevTools({mode:'detach'})});
 wc.on('console-message',e=>{if(e.level==='error')note(e.message)});
 wc.on('render-process-gone',(e,d)=>{note('the game page stopped: '+d.reason);if(O.agent)finish(1);else if(d.reason!=='clean-exit')crashed(d.reason)});
 app.on('child-process-gone',(e,d)=>{if(d.type==='GPU'&&d.reason!=='clean-exit')note('the graphics process restarted: '+d.reason)});
 if(!O.hidden)O.agent?win.showInactive():win.show();
 if(!O.hidden)powerSaveBlocker.start('prevent-display-sleep');   // a gamepad does not keep the screen awake, and a sleeping screen makes every measurement worthless
 if(!GAME){note('The game folder is missing');return O.agent?finish(1):tell('nogame',{})}
 if(O.agent)setTimeout(()=>{note(`timed out after ${O.timeout} s`);finish(2)},O.timeout*1000);
 if(O.match){const all=maps(),m=all.find(n=>n.toLowerCase()===O.match.auto.toLowerCase());if(!m){note(`There is no map called "${O.match.auto}". Maps: ${all.join(', ')}`);return finish(1)}O.match.auto=m}
 const m=O.match||{},own=fs.existsSync(path.join(GAME,'js/bench.js'));   // with bench= in the address the game skips the menu and plays its own benchmark match
 const q=O.bench&&own?'?'+new URLSearchParams(Object.entries({bench:O.bench,map:m.auto||'Castle',mode:m.mode||'rounds',bots:m.bots??5,diff:m.diff,char:m.char,quality:O.quality,limit:O.uncapped?'max':O.limit,nohud:NOHUD?1:null,cold:COLD?1:null,marks:TRACE?1:null}).filter(e=>e[1]!=null)):O.match||O.bench?'?'+new URLSearchParams({auto:'Castle',...O.match}):'';
 win.loadURL(HOME+'index.html'+q).catch(e=>note('load: '+e.message));
 if(O.agent)work().catch(e=>{note('agent run: '+(e.stack||e));finish(1)})}

const maps=()=>{try{return fs.readdirSync(path.join(GAME,'js/maps')).filter(f=>/^[A-Z]\w*\.js$/.test(f)).map(f=>f.slice(0,-3))}catch{return[]}};
let small=null;   // the size the window had before full screen
function full(on){if(!win)return false;if(on===win.isFullScreen())return on;if(on)small=win.getBounds();else win.once('leave-full-screen',()=>{if(small)win.setBounds(small);else{win.setContentSize(1280,720);win.center()}});win.setFullScreen(on);return on}
/** One of our own pages with a plain message instead of the game. */
const tell=(p,o)=>win.loadURL(PAGES+p+'.html?'+new URLSearchParams(o)).catch(e=>note(e.message));
function crashed(why){tell('crashed',{why,gpu:R.gpu?.renderer||''})}
/** What Windows says is built into this computer (the running renderer can be a different one). */
const cards=()=>new Promise(r=>{if(process.platform!=='win32')return r([]);execFile('powershell.exe',['-NoProfile','-NonInteractive','-Command','Get-CimInstance Win32_VideoController | ForEach-Object { $_.Name + " (driver " + $_.DriverVersion + ")" }'],{timeout:6000,windowsHide:true},(e,o)=>r(e?[]:o.split(/\r?\n/).map(s=>s.trim()).filter(Boolean)))});

// --- the bridge: only our own page may talk to us ---
const ours=e=>e.senderFrame?.url.startsWith('slop://');
ipcMain.on('slop:gpu',async(e,g)=>{if(!ours(e)||!e.senderFrame.url.startsWith(HOME))return;const r=String(g?.renderer||'');R.gpu={renderer:r||'none',vendor:String(g?.vendor||''),api:String(g?.api||''),software:isSoftware(r)};
 if(trying&&!R.gpu.software)store();
 if(!R.gpu.software||O.allowSoftware)return;R.gpu.installed=await cards();note('No graphics card is drawing this game: '+(r||'no 3D at all'));if(O.agent)return finish(3);tell('nogpu',{gpu:r||'none',cards:R.gpu.installed.join('\n')})});
ipcMain.on('slop:quit',e=>{if(ours(e))finish()});
ipcMain.on('slop:restart',e=>{if(!ours(e)||O.agent||done)return;app.relaunch({args:process.argv.slice(1)});finish(0)});
ipcMain.handle('slop:switch',(e,name,v)=>{if(!ours(e))return null;if(name==='slow'){const ms=slow(v);if(ms===undefined||/^(gl|vulkan|d3d\w*|swiftshader)$/.test(app.commandLine.getSwitchValue('use-angle'))&&app.commandLine.getSwitchValue('use-angle')!==way)return null;saved.slow[way]=ms;store();return{slow:saved.slow}}const t=tidy(name,v);if(t===undefined)return null;saved[name]=t;store();return{angle:saved.angle,vsync:saved.vsync}});   // for the next start; null = that was not a choice we know
ipcMain.handle('slop:fullscreen',(e,on)=>ours(e)?full(on):false);
ipcMain.handle('slop:report',(e,j)=>{if(!ours(e)||typeof j!=='string'||j.length>8e6)return null;const f=path.join(app.getPath('userData'),'reports',new Date().toISOString().replace(/[:.]/g,'-')+'.json');fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,j);return f});

// --- an agent run: wait until it is playable, measure, take the picture, run the script, write the report ---
const js=c=>win.webContents.executeJavaScript(c,true);
/** Only used while the game has no benchmark of its own: counts the time between pictures. */
const COUNT=`(async s=>{const d=[];let l=performance.now();const e=l+s*1000;await new Promise(r=>{const f=t=>{const n=performance.now();d.push(n-l);l=n;n<e?requestAnimationFrame(f):r()};requestAnimationFrame(f)});d.shift();const q=[...d].sort((a,b)=>a-b),p=x=>+q[Math.min(q.length-1,q.length*x|0)].toFixed(2),sum=d.reduce((a,b)=>a+b,0);return{by:'desktop fallback counter',seconds:+(sum/1000).toFixed(2),frames:d.length,fps:+(d.length/sum*1000).toFixed(1),ms:{median:p(.5),p95:p(.95),p99:p(.99),worst:+q[q.length-1].toFixed(2)},lateOver17_5:+(d.filter(x=>x>17.5).length/d.length*100).toFixed(2)}})`;
async function work(){
 for(;;){await wait(100);if(done)return;const r=await js('self.__ready?1:0').catch(()=>0);if(r)break}
 while(O.bench&&!done&&await js("/loading|countdown/.test(self.G?.phase)").catch(()=>false))await wait(200);   // ready means: the fight is on
 R.loadSeconds=+((Date.now()-T0)/1000).toFixed(2);if(TRACE)await record();
 if(O.quitAfter!==null)setTimeout(()=>finish(),O.quitAfter*1000);
 if(O.quality&&!O.bench)await js(`G.settings.quality=${JSON.stringify(O.quality)};bus.emit('settings',{})`).catch(e=>note('quality: '+e.message));
 if(O.script)R.script=await js(`(async()=>{${fs.readFileSync(O.script,'utf8')}\n})()`).catch(e=>{note('script: '+e.message);return null});
 if(O.bench){R.bench=await js(`(async()=>{const r=self.__bench?self.__report||await self.__bench(${O.bench}):await ${COUNT}(${O.bench});document.getElementById('bench')?.remove();return r})()`).catch(e=>{note('bench: '+e.message);return null});
  if(R.bench?.ok===false)note('bench: '+(R.bench.error||`only ${R.bench.frames} pictures in ${R.bench.seconds} s, too few to judge`));await wait(400)}
 if(TRACE)await recorded();
 if(O.shot){if(!O.bench&&!O.script||'shotAt' in O.given)await wait(O.shotAt*1000);const i=await win.webContents.capturePage();if(i.isEmpty())note('shot: the picture came back empty');else{fs.mkdirSync(path.dirname(O.shot),{recursive:true});fs.writeFileSync(O.shot,/\.jpe?g$/i.test(O.shot)?i.toJPEG(88):i.toPNG());R.shot=O.shot}}
 await snapshot();write(!R.errors.length);
 if(O.jobs&&O.quitAfter===null&&!O.stay)finish()}
/** --trace=file: Chromium writes down what its threads do, from the first second of the fight to the end of the benchmark. Read by desktop/pc/freezetest.py. */
const WATCH=['gpu','gpu.angle','disabled-by-default-gpu.service','disabled-by-default-gpu.decoder','viz','cc','toplevel','blink','blink.user_timing','devtools.timeline','loading','disk_cache','skia','skia.gpu','skia.shaders','v8','ipc'];
// Electron's own contentTracing writes a binary format since 2026, so this asks the way the developer tools do and gets readable JSON.
async function record(){const d=win.webContents.debugger;try{d.attach('1.3');await d.sendCommand('Tracing.start',{transferMode:'ReturnAsStream',streamFormat:'json',traceConfig:{recordMode:'recordUntilFull',traceBufferSizeInKb:400000,includedCategories:WATCH,excludedCategories:['*','disabled-by-default-cpu_profiler']}});R.trace={from:Date.now()-T0}}catch(e){note('trace: '+e.message)}}
async function recorded(){if(!R.trace)return;const d=win.webContents.debugger,f=path.resolve(TRACE);try{R.trace.seconds=(Date.now()-T0-R.trace.from)/1000;fs.mkdirSync(path.dirname(f),{recursive:true});
 const over=new Promise((ok,no)=>{d.on('message',(e,m,p)=>{if(m==='Tracing.tracingComplete')ok(p)});setTimeout(()=>no(new Error('the recording did not come within 60 s')),60000)});await d.sendCommand('Tracing.end');const p=await over;R.trace.full=!!p.dataLossOccurred;
 const o=fs.openSync(f,'w');for(;;){const c=await d.sendCommand('IO.read',{handle:p.stream,size:4<<20});fs.writeSync(o,c.base64Encoded?Buffer.from(c.data,'base64'):c.data);if(c.eof)break}fs.closeSync(o);d.detach();R.trace.file=f;R.trace.MB=Math.round(fs.statSync(f).size/1e5)/10}catch(e){note('trace: '+e.message)}}
/** Where the match stood when we looked, in a few numbers. */
async function snapshot(){R.page=await js(`(()=>{const g=self.G||{},c=document.querySelector('#game');return{phase:g.phase,mode:g.mode,map:g.map?.id||g.map?.name,actors:g.actors?.length,quality:g.settings?.quality,canvas:c&&[c.width,c.height],window:[innerWidth,innerHeight],pixelRatio:devicePixelRatio,seconds:g.time,table:g.actors?.map(a=>({name:a.name,kos:a.kos,deaths:a.deaths}))}})()`).catch(()=>null);
 try{const f=app.getGPUFeatureStatus();R.gpu={...R.gpu,webgl:f.webgl,rasterization:f.rasterization,devices:(await app.getGPUInfo('basic')).gpuDevice}}catch{}   // on a laptop with two cards: which one is awake
 const m=app.getAppMetrics();R.memoryMB=Math.round(m.reduce((a,p)=>a+p.memory.workingSetSize,0)/1024)}
function write(ok){R.ok=ok;R.seconds=+((Date.now()-T0)/1000).toFixed(2);if(!O.out)return;try{fs.mkdirSync(path.dirname(O.out),{recursive:true});fs.writeFileSync(O.out+'.part',JSON.stringify(R,null,1));fs.renameSync(O.out+'.part',O.out)}catch(e){console.error('report: '+e.message)}}
/** Leave. Codes: 0 fine, 1 something broke (see errors), 2 timed out, 3 no graphics card. */
async function finish(code){if(done)return;done=true;if(O.agent){if(code===undefined&&win&&!win.isDestroyed()&&R.loadSeconds)await Promise.race([snapshot(),wait(1500)]);code??=R.errors.length?1:0;write(code===0);if(!O.out||code)console.log(JSON.stringify(R))}
 try{await Promise.race([session.defaultSession.flushStorageData(),wait(300)])}catch{}app.exit(code||0)}
