// Command line switches: turns ["--auto=Castle","--bench=30"] into one tidy options object. No Electron in here, so plain Node can test it.
const path=require('path');
const num=(v,d,lo,hi)=>{const n=parseFloat(v);return Number.isFinite(n)?Math.min(hi,Math.max(lo,n)):d};
/** What draws for us on Windows: Direct3D 11 (null or 'd3d11': the default, the best tested one), Vulkan (sometimes fewer stutters, sometimes no picture at all) or OpenGL. Whoever wins the freeze test (desktop/pc/freezetest.py) goes into BEST;
 *  a start that never gets a picture falls back to Direct3D by itself, but only for a choice made in the settings, so BEST needs a look on several PCs first. */
const ANGLES=exports.ANGLES=['d3d11','vulkan','gl'],BEST=null;
/** BEST='auto' (built, not switched on): start with Direct3D. When the game finds that every little program takes long here (the canary in js/main.js), the next start draws through OpenGL, unless OpenGL was just as slow or never gave a picture.
 *  slow = milliseconds per little program for each way of drawing, as measured last time: {d3d11:167,gl:9}. What somebody chose in the settings or on the command line always wins. */
const SLOW=40,pick=exports.pick=function(o,best=BEST){if(o.angle)return o.angle;if(best!=='auto')return best;const s=o.slow||{};return s.d3d11>SLOW&&!(s.gl>=s.d3d11*.5)?'gl':null};
/** What the canary measured, 0 (quick) to 60000 ms; stored under the way of drawing that is running now. */
exports.slow=v=>typeof v==='number'&&v>=0&&v<=60000?Math.round(v):undefined;
/** The choices the game may store: name -> the tidy value, or undefined if it makes no sense. null goes back to the default. */
const KNOWN={angle:v=>v==null?null:ANGLES.includes(v)?v:undefined,vsync:v=>v==null?null:typeof v==='boolean'?v:undefined};
exports.tidy=(name,v)=>Object.hasOwn(KNOWN,name)?KNOWN[name](v):undefined;
/** Reads the stored text, whatever state the file is in. trying = the last start with this drawing way never got as far as a picture: forget it. */
exports.stored=function(text){let j={};try{j=JSON.parse(text)||{}}catch{}const o={angle:null,vsync:null};for(const k of['angle','vsync']){const v=exports.tidy(k,j[k]);if(v!==undefined)o[k]=v}o.slow={};for(const a of ANGLES){const v=exports.slow(j.slow?.[a]);if(v!==undefined)o.slow[a]=v}
 if(j.trying&&o.angle&&o.angle!=='d3d11'){o.failed=o.angle;o.angle=null}else if(j.trying&&!o.angle&&o.slow.d3d11>SLOW){o.failed='gl';o.slow.gl=60000}return o};
/** Turns the choices into Chromium's own switches: [name, value] pairs. */
exports.chromium=function(o,win=process.platform==='win32'){const L=[];const a=pick(o);if(a&&win)L.push(['use-angle',a]);if(o.vsync===false)L.push(['disable-gpu-vsync'],['disable-frame-rate-limit']);return L};
/** a "1280x720" size, or null */
const size=v=>{const m=/^(\d{2,5})x(\d{2,5})$/i.exec(v||'');return m?{w:Math.max(320,+m[1]),h:Math.max(200,+m[2])}:null};
exports.parse=function(argv,cwd){const s={};for(const a of argv){const m=/^--([a-z][\w-]*)(?:=([\s\S]*))?$/i.exec(a);if(m)s[m[1].toLowerCase()]=m[2]===undefined?true:m[2]}
 const str=k=>typeof s[k]==='string'&&s[k]?s[k]:null,file=k=>str(k)&&path.resolve(cwd,str(k)),on=k=>k in s&&!/^(0|false|no|off)$/i.test(String(s[k]));
 const o={match:null,bench:on('bench')?num(s.bench,30,1,3600):0,out:file('out'),shot:file('shot'),shotAt:num(s['shot-at'],2,0,3600),script:file('script'),quitAfter:'quit-after' in s?num(s['quit-after'],40,0,86400):null,timeout:num(s.timeout,300,5,86400),
  stay:on('stay'),windowed:on('windowed')?size(str('windowed'))||{w:1280,h:720}:null,at:null,hidden:on('hidden'),allowSoftware:on('allow-software'),uncapped:on('uncapped')||s.limit==='max',limit:/^(30|60|120|display|max)$/.test(str('limit')||'')?s.limit:null,given:{...('shot-at' in s&&{shotAt:1})},quality:/^(low|medium|high|ultra)$/.test(str('quality')||'')?s.quality:null,
  profile:(str('profile')||'').replace(/[^\w-]/g,'').slice(0,40)||null,data:file('data'),game:file('game'),devtools:on('devtools'),angle:ANGLES.includes(str('angle'))?s.angle:null,vsync:'vsync' in s?on('vsync'):null};
 const at=/^(-?\d+),(-?\d+)$/.exec(str('at')||'');if(at)o.at={x:+at[1],y:+at[2]};
 if(str('auto')){o.match={auto:s.auto};for(const k of['mode','bots','diff','target','char','team'])if(str(k))o.match[k]=s[k]}
 // an agent run: nobody is sitting at the screen, so no focus stealing, no sound, and it quits when its work is done
 o.agent=!!(o.match||o.bench||o.out||o.shot||o.script||o.quitAfter!==null);o.jobs=!!(o.bench||o.shot||o.script);o.mute=on('mute')||(o.agent&&!on('sound'));return o};
/** Does this graphics card name mean "the processor is pretending"? */
exports.isSoftware=n=>!n||/swiftshader|llvmpipe|softpipe|basic render|\bwarp\b|software/i.test(n);
