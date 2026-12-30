// Command line switches: turns ["--auto=Castle","--bench=30"] into one tidy options object. No Electron in here, so plain Node can test it.
const path=require('path');
const num=(v,d,lo,hi)=>{const n=parseFloat(v);return Number.isFinite(n)?Math.min(hi,Math.max(lo,n)):d};
/** a "1280x720" size, or null */
const size=v=>{const m=/^(\d{2,5})x(\d{2,5})$/i.exec(v||'');return m?{w:Math.max(320,+m[1]),h:Math.max(200,+m[2])}:null};
exports.parse=function(argv,cwd){const s={};for(const a of argv){const m=/^--([a-z][\w-]*)(?:=([\s\S]*))?$/i.exec(a);if(m)s[m[1].toLowerCase()]=m[2]===undefined?true:m[2]}
 const str=k=>typeof s[k]==='string'&&s[k]?s[k]:null,file=k=>str(k)&&path.resolve(cwd,str(k)),on=k=>k in s&&!/^(0|false|no|off)$/i.test(String(s[k]));
 const o={match:null,bench:on('bench')?num(s.bench,30,1,3600):0,out:file('out'),shot:file('shot'),shotAt:num(s['shot-at'],2,0,3600),script:file('script'),quitAfter:'quit-after' in s?num(s['quit-after'],40,0,86400):null,timeout:num(s.timeout,300,5,86400),
  stay:on('stay'),windowed:on('windowed')?size(str('windowed'))||{w:1280,h:720}:null,at:null,hidden:on('hidden'),allowSoftware:on('allow-software'),uncapped:on('uncapped')||s.limit==='max',limit:/^(60|120|display|max)$/.test(str('limit')||'')?s.limit:null,given:{...('shot-at' in s&&{shotAt:1})},quality:/^(low|medium|high|ultra)$/.test(str('quality')||'')?s.quality:null,
  profile:(str('profile')||'').replace(/[^\w-]/g,'').slice(0,40)||null,data:file('data'),game:file('game'),devtools:on('devtools')};
 const at=/^(-?\d+),(-?\d+)$/.exec(str('at')||'');if(at)o.at={x:+at[1],y:+at[2]};
 if(str('auto')){o.match={auto:s.auto};for(const k of['mode','bots','diff','target','char','team'])if(str(k))o.match[k]=s[k]}
 // an agent run: nobody is sitting at the screen, so no focus stealing, no sound, and it quits when its work is done
 o.agent=!!(o.match||o.bench||o.out||o.shot||o.script||o.quitAfter!==null);o.jobs=!!(o.bench||o.shot||o.script);o.mute=on('mute')||(o.agent&&!on('sound'));return o};
/** Does this graphics card name mean "the processor is pretending"? */
exports.isSoftware=n=>!n||/swiftshader|llvmpipe|softpipe|basic render|\bwarp\b|software/i.test(n);
