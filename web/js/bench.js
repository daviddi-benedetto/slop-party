// Time: the frame clock (an even beat on every screen), the graphics card's stopwatch, and the benchmark that plays a match by itself and says where it stumbled.
//  self.__bench(30,{map:'Castle',bots:5,quality:'high'}) -> report.   index.html?bench=30[&map=Suburb][&bots=7][&mode=rounds][&quality=high][&limit=max] shows it on screen, sets self.__report and hands it to window.desktop.saveReport.
import * as THREE from 'three';import {G} from './game/state.js';import {bus,clamp} from './util.js';
const RATES=[24,25,30,48,50,60,72,75,85,90,100,120,144,165,170,175,180,200,240,280,300,360,480,500],num=(a,b)=>a-b;

const LIMIT={30:30,60:60,120:120};
/** Decides which screen refreshes get a picture and how much time each picture stands for.
 *  Slow screens (TVs at 24, 25 or 30 Hz) are real, but a slow machine looks just the same from here: 33 ms between two pictures. So a rate below 45 is only believed when the system says so (desktop app: window.desktop.screenHz)
 *  or when the machine was hardly working while it was measured, and never once this screen has shown pictures faster than that.
 *  "60" means at least 60 on an even beat: every 2nd refresh of 120 and 144 Hz screens, every refresh of 60 and 75 Hz ones. An uneven 60 on a 144 Hz screen would shiver. */
export class FrameClock{
 constructor(){this.ring=new Float32Array(120);this.sort=new Float32Array(120);this.n=0;this.hz=60;this.tick=1/60;this.steady=false;this.every=1;this.last=this.shown=this.err=0;this.skipped=0;this.work=0;this.best=0;this.screen=0;self.desktop?.onScreen?.(hz=>{this.screen=hz;this.best=0;this.n=0});self.addEventListener?.('resize',()=>{this.best=0})}   // another window size may mean another screen
 /** Milliseconds one picture may take. */
 get budget(){return this.every>1&&!this.steady&&this.want?1000/this.want:this.tick*this.every*1000}
 /** main.js: milliseconds of script the last picture took. */
 worked(ms){this.work+=(ms-this.work)*.1}
 /** What the system says about this screen, 0 = it does not say. */
 get told(){const h=this.screen||self.desktop?.screenHz;return typeof h==='number'&&h>10?h:0}
 /** Is a slow rate the screen's own, or is the machine too slow? */
 _slowScreen(hz){const h=this.told;if(h)return Math.abs(h/hz-1)<.05;if(this.best>hz*1.2)return false;const g=G.engine?.gpu,gap=1000/hz;return this.work<gap*.4&&(g?.x&&g.ms>0?g.ms<gap*.42:this.work<gap*.25)}
 _measure(){const s=this.sort;s.set(this.ring);s.sort();const lo=s[12];let sum=0,k=0;for(const v of s)if(v>lo*.85&&v<lo*1.15){sum+=v;k++}if(!k)return;   // the shortest usual gap is one refresh; longer ones are missed refreshes
  let hz=1000/(sum/k);for(const r of RATES)if(Math.abs(hz/r-1)<.025){hz=r;break}const t=1000/hz;let on=0;for(const v of s){const q=v/t;if(Math.abs(q-Math.round(q))<.12)on++}
  if(hz<45&&!(on>90&&RATES.includes(hz)&&this._slowScreen(hz))){this.steady=false;return}
  this.steady=on>90;this.hz=hz;this.tick=this.steady?1/hz:sum/k/1000;if(this.steady&&k>40)this.best=Math.max(this.best,hz)}
 /** t: the browser's time stamp of this refresh. Returns the seconds to play, or 0: leave this refresh out. */
 next(t,limit='60'){const d=t-this.last;this.last=t;if(d>1&&d<70){this.ring[this.n++%120]=d;if(this.n>=120&&this.n%30===0)this._measure()}
  const want=LIMIT[limit]||0,s=(t-this.shown)/1000;this.want=want;this.every=want?Math.max(1,Math.floor(this.hz/(want*.97))):1;
  if(s<=0)return limit==='max'?.001:0;if(this.every>1&&s<(this.steady?(this.every-.5)*this.tick:1/want-.001)){this.skipped++;return 0}   // without VSync there is no beat to count: go by the time
  this.shown=t;if(s>.05||!this.steady){this.err=0;return clamp(s,.001,.05)}
  // whole refreshes instead of the jittery measured time, so steady running looks steady; the tiny rest is paid back too slowly to see
  const dt=Math.max(1,Math.round(s/this.tick))*this.tick;this.err=clamp(this.err+s-dt,-.03,.03);const back=clamp(this.err*.08,-.0003,.0003);this.err-=back;return dt+back}}

/** How long the graphics card really worked on a picture. Answers arrive two or three pictures later. */
export class GpuClock{
 constructor(gl){this.gl=gl;this.x=gl.getExtension?.('EXT_disjoint_timer_query_webgl2')||null;this.pool=[];this.wait=[];this.ms=0;this.age=99;this.open=false}
 begin(tag){if(!this.x||this.open||this.wait.length>7)return;const q=this.pool.pop()||{q:this.gl.createQuery(),tag:0};q.tag=tag;this.gl.beginQuery(this.x.TIME_ELAPSED_EXT,q.q);this.wait.push(q);this.open=true}
 end(){if(this.open){this.gl.endQuery(this.x.TIME_ELAPSED_EXT);this.open=false}}
 /** Calls f(tag,ms) for every answer that is in. True if there was one. */
 poll(f){this.age++;let got=false;while(this.wait.length&&!this.open){const q=this.wait[0],g=this.gl;if(!g.getQueryParameter(q.q,g.QUERY_RESULT_AVAILABLE)){if(this.age>200){this.x=null;this.wait.length=0}break}
   this.wait.shift();const bad=g.getParameter(this.x.GPU_DISJOINT_EXT),ms=g.getQueryParameter(q.q,g.QUERY_RESULT)/1e6;this.pool.push(q);this.age=0;if(!bad&&ms>0&&ms<2000){this.ms=ms;got=true;f?.(q.tag,ms)}}return got}
 lost(){this.pool.length=this.wait.length=0;this.open=false}}

/** main.js writes how long each part of a picture took (milliseconds of processor time) and calls `on` once the picture is out. */
export const probe={on:null,gpu:null,input:0,sim:0,toys:0,ui:0,draw:0};

/** Writes down everything that reaches the graphics card for the first time while it is on: [what, name, seconds]. Costs nothing while it is off. */
export class LateList{
 constructor(){this.list=[];this.on=false}
 start(){if(this.on)return;this.on=true;this.list.length=0;const R=G.renderer,L=this;this.known=new Set(R.info.programs);this.undo=[];
  for(const[P,kind]of[[THREE.BufferGeometry.prototype,'shape'],[THREE.Texture.prototype,'picture']]){const had=Object.hasOwn(P,'addEventListener'),was=P.addEventListener;P.addEventListener=function(t,f){if(t==='dispose')L.list.push([kind,L.owner(m=>kind==='shape'?m.geometry===this:mats(m).some(q=>Object.values(q).includes(this)))||this.name||this.type||kind,+(G.time||0).toFixed(1)]);return was.call(this,t,f)};this.undo.push(()=>{if(had)P.addEventListener=was;else delete P.addEventListener})}}   // three.js listens for 'dispose' the moment it uploads something
 stop(){if(!this.on)return;this.on=false;for(const f of this.undo)f()}
 /** New shaders since the last look. */
 look(){const R=G.renderer;for(const q of R.info.programs)if(!this.known.has(q)){this.known.add(q);this.list.push(['shader',this.owner(m=>mats(m).some(x=>{const p=R.properties.get(x).programs;return p&&[...p.values()].includes(q)}))||q.name||q.cacheKey.slice(0,48),+(G.time||0).toFixed(1)])}}
 owner(f){let r='';G.scene.traverse(m=>{if(r||!m.isMesh||!f(m))return;let k=m,n='';for(let i=0;i<6&&k&&!n;i++,k=k.parent)n=k.name;r=(n||'nameless')+' / '+mats(m).map(x=>x.name||x.type.replace(/^Mesh|Material$/g,'')+' #'+(x.color?.getHexString?.()||'')).join()});return r}}
const mats=m=>[].concat(m.material||[]);
export const late=new LateList();
/** Names the culprit: while it is on, every job of the loop (main.js) and every event is timed, and the slowest of each in a picture is kept. gap = longest piece of work between two pictures (photos, sounds being unpacked). */
class Spy{
 constructor(){this.now={job:'',jm:0,ev:'',em:0,gap:0};this.was={...this.now};const J=self.__jobs||{},S=this;this.undo=[];
  for(const k in J){const f=J[k];J[k]=function(a,b,c){const t=performance.now();try{return f(a,b,c)}finally{const d=performance.now()-t,n=S.now;if(d>n.jm&&k!=='draw'){n.jm=d;n.job=k}}};this.undo.push(()=>{J[k]=f})}
  const em=bus.emit;bus.emit=function(n,e){const t=performance.now();em.call(bus,n,e);const d=performance.now()-t,q=S.now;if(d>q.em){q.em=d;q.ev=n}};this.undo.push(()=>{bus.emit=em});
  try{this.po=new PerformanceObserver(l=>{for(const e of l.getEntries())S.now.gap=Math.max(S.now.gap,e.duration)});this.po.observe({entryTypes:['longtask']})}catch{}}
 /** Call once per picture. Returns the slowest job and event of this picture or the one before, in words. */
 look(){const a=this.now,b=this.was,j=a.jm>b.jm?a:b,e=a.em>b.em?a:b,out=[];if(j.jm>4)out.push(`${JOB[j.job]||j.job} ${j.jm.toFixed(0)} ms`);if(e.em>4)out.push(`everything that answers "${e.ev}" ${e.em.toFixed(0)} ms`);const g=Math.max(a.gap,b.gap);if(!out.length&&g>50)out.push(`one piece of work of ${g.toFixed(0)} ms between two pictures`);return out.join(', of that ')}
 next(){const w=this.was;this.was=this.now;Object.assign(this.now=w,{job:'',jm:0,ev:'',em:0,gap:0})}
 stop(){this.po?.disconnect();for(const f of this.undo.reverse())f()}}
const JOB={think:'the thinking of the rivals',move:'moving the toys through the world',shoot:'firing the guns',proj:'the shots in the air',match:'the match rules',spots:'mystery circles, pads and tins',tick:'the moving parts of the map',puppet:'the bodies of the toys',camera:'the camera',vm:'the gun in your hand',look:'camera and gun',eyes:'camera and gun',update:'effects or screen text',ears:'the ears',input:'the controls'};
const PARTS=['input','sim','toys','ui','draw'],PART={input:'reading the controls',sim:'the game rules, rivals and physics',toys:'moving the toys and effects',ui:'the text on screen',draw:'sending the picture to the graphics card'};
const pct=(a,p)=>a.length?+a[Math.min(a.length-1,Math.floor(a.length*p))].toFixed(2):0,r2=v=>Math.round(v*100)/100,wait=ms=>new Promise(r=>setTimeout(r,ms));
export function gpuName(){const g=G.renderer.getContext(),x=g.getExtension('WEBGL_debug_renderer_info');return String(g.getParameter(x?x.UNMASKED_RENDERER_WEBGL:g.RENDERER))}
let running=null;
/** Plays a real match against bots with your own toy on autopilot and measures every picture. */
export function bench(seconds=30,o={}){return running||=run(seconds,o).finally(()=>{running=null;probe.on=probe.gpu=null})}
async function run(seconds,{map='Castle',mode='rounds',bots=5,quality,limit,diff='hard',char='Bear',team=0,resScale,show=false}={}){
 const S=G.settings,keep={quality:S.quality,frameRate:S.frameRate,resScale:S.resScale},E=G.engine,R=G.renderer,gl=R.getContext();
 if(quality)S.quality=quality;if(limit)S.frameRate=limit;if(resScale)S.resScale=resScale;if(quality||resScale)E.setQuality(S.quality);
 const t0=performance.now();self.M.ui.menu?.hide?.();await self.M_play({mode,map,bots,difficulty:diff,target:99,char,team,auto:true});const load=(performance.now()-t0)/1000;
 for(let i=0;i<600&&G.phase!=='play'&&G.phase!=='menu';i++)await wait(50);if(G.phase!=='play'){Object.assign(S,keep);return{ok:false,error:'the match did not start (phase '+G.phase+')'}}
 const me=G.me,match=G.match;me.bot=new self.M.bot.Bot(me,diff);                                       // your toy plays by itself, the camera stays in its head
 const max=Math.ceil(seconds*520),A={};for(const k of['iv','js','gpu','calls','tris','scale','budget',...PARTS])A[k]=new Float32Array(max);const hit=[],cost=new Int32Array(max*4),heap=performance.memory;
 let n=0,start=0,prevT=0,seen=0,dealt=0,sP=R.info.programs.length,sG=R.info.memory.geometries,sT=R.info.memory.textures,sW=R.domElement.width,sH=R.domElement.height,sTier=E.tier,mem=heap?.usedJSHeapSize||0,changes=0,lowest=1,note='',freed=0;
 late.start();const spy=new Spy(),marks=new URLSearchParams(location.search).has('marks');   // ?marks=1: every late picture also leaves a flag in Chromium's own recording (desktop: --trace)
 let quietSky=!E.skyBusy,envWas=E.env;const off=['ko','explode','draft','spawn','shrine','card','slam','equip','countdown'].map(e=>bus.on(e,()=>{note=note.includes(e)||note.length>40?note:(note?note+' + ':'')+e}));
 probe.gpu=(f,ms)=>{const i=f-base;if(i>=0&&i<max)A.gpu[i]=ms};let base=-1;
 const done=new Promise(res=>{probe.on=(t,js)=>{                                                            // runs after every picture; reads numbers only, builds nothing unless something went wrong
   if(!start){start=prevT=t;base=E._n+1;return}if(n>=max||(t-start)/1000>=seconds||G.phase!=='play'||G.match!==match){res();return}
   const i=n++;A.iv[i]=t-prevT;prevT=t;A.js[i]=js;for(const k of PARTS)A[k][i]=probe[k];A.budget[i]=G.clock.budget;A.calls[i]=R.info.render.calls;A.tris[i]=R.info.render.triangles;A.scale[i]=E.scale;if(E.scale<lowest)lowest=E.scale;
   const m=R.info.memory,p=R.info.programs.length,c=i*4;if(p>sP){cost[c]=p-sP;late.look()}sP=p;if(!quietSky&&!E.skyBusy){quietSky=true;note+=(note?' + ':'')+'clouds finished'}if(E.env!==envWas){envWas=E.env;note+=(note?' + ':'')+'new reflections'}if(m.textures>sT)cost[c+1]=m.textures-sT;if(m.geometries>sG)cost[c+2]=m.geometries-sG;sT=m.textures;sG=m.geometries;
   if(R.domElement.width!==sW||R.domElement.height!==sH||E.tier!==sTier){cost[c+3]=1;changes++;sW=R.domElement.width;sH=R.domElement.height;sTier=E.tier}
   const h=heap?.usedJSHeapSize||0;freed=Math.max(0,mem-h)/1048576;mem=h;
   if(A.iv[i]>Math.max(A.budget[i]*1.5,20)&&hit.length<400)hit.push({i,t:(t-start)/1000,ms:A.iv[i],freed,note,who:spy.look()});if(marks&&A.iv[i]>99){performance.mark('slop-freeze:'+Math.round(A.iv[i]));performance.clearMarks()}note='';spy.next();
   if(me._m?.hand){dealt++;if(dealt>50){dealt=0;self.M.mat.pickCard(me,me._m.hand[dealt%me._m.hand.length])}}else dealt=0;if(me.alive&&!me.bot)me.bot=new self.M.bot.Bot(me,diff)};
  const w=setInterval(()=>{if(n===seen&&n){probe.on&&res()}seen=n},8000);setTimeout(res,seconds*1000+20000);done0=()=>clearInterval(w)});
 await done;done0?.();const ended=performance.now();probe.on=null;late.stop();spy.stop();await wait(300);probe.gpu=null;off.forEach(f=>f());
 const cut=k=>A[k].subarray(0,n),srt=k=>Array.from(cut(k)).filter(v=>v>0).sort(num),iv=srt('iv'),js=srt('js'),gpu=srt('gpu'),avg=k=>{let s=0;for(const v of cut(k))s+=v;return n?s/n:0},total=iv.reduce((a,b)=>a+b,0),budget=n?A.budget[n-1]:16.7;
 let judder=0;for(let i=1;i<n;i++)judder+=Math.abs(A.iv[i]-A.iv[i-1]);
 const why=(h)=>{const i=h.i,p=Math.max(0,i-1),out=[];for(const j of p===i?[i]:[p,i]){const c=j*4;if(cost[c])out.push(`prepared ${cost[c]} new surface program${cost[c]>1?'s':''}`);if(cost[c+1])out.push(`loaded ${cost[c+1]} picture${cost[c+1]>1?'s':''} onto the card`);if(cost[c+2])out.push(`loaded ${cost[c+2]} new shape${cost[c+2]>1?'s':''}`);if(cost[c+3])out.push('changed the sharpness')}
  if(h.freed>3)out.push(`tidied up ${h.freed.toFixed(0)} MB of memory`);const b=A.budget[i],J=Math.max(A.js[p],A.js[i]),q=A.js[p]>=A.js[i]?p:i,gp=Math.max(A.gpu[p],A.gpu[Math.max(0,p-1)]);
  if(J>b*.7){let k='sim';for(const x of PARTS)if(A[x][q]>A[k][q])k=x;out.push(`processor busy for ${J.toFixed(0)} ms, mostly ${PART[k]}${h.who?' ('+h.who+')':''}`)}else if(h.who&&A.iv[i]>b*2)out.push(h.who);if(gp>b*.9)out.push(`graphics card busy for ${gp.toFixed(0)} ms`);
  return{cause:[...new Set(out)].join('; ')||'outside the game (the system, the browser or another program)',kind:out.length?(cost[p*4]||cost[i*4]?'shader':cost[p*4+1]||cost[i*4+1]||cost[p*4+2]||cost[i*4+2]?'upload':cost[p*4+3]||cost[i*4+3]?'resize':J>b*.7?'processor':gp>b*.9?'graphics':'memory'):'outside'}};
 const hitches=hit.map(h=>({at:r2(h.t),ms:r2(h.ms),...why(h),during:h.note||undefined})),kinds={};for(const h of hitches)kinds[h.kind]=(kinds[h.kind]||0)+1;const over=iv.filter(v=>v>17.5).length;
 const soft=/swiftshader|llvmpipe|software|basic render/i.test(gpuName());
 const rep={ok:n>10,map,mode,bots,difficulty:diff,seconds:r2(total/1000),frames:n,fps:r2(n/(total/1000||1)),p50:pct(iv,.5),p95:pct(iv,.95),p99:pct(iv,.99),worst:r2(iv[iv.length-1]||0),low1:r2(1000/(pct(iv,.99)||1)),over17:over,over17pct:r2(over/(n||1)*100),missed:hitches.length,judder:r2(judder/Math.max(1,n-1)),
  target:r2(1000/budget),limit:S.frameRate||'60',screenHz:r2(G.clock.hz),screenSteady:G.clock.steady,screenSays:G.clock.told||null,switches:self.desktop?.switches||null,script:{p50:pct(js,.5),p95:pct(js,.95),worst:r2(js[js.length-1]||0),parts:Object.fromEntries(PARTS.map(k=>[k,r2(avg(k))]))},gpuMs:gpu.length>5?{p50:pct(gpu,.5),p95:pct(gpu,.95),worst:r2(gpu[gpu.length-1])}:null,
  hitches:hitches.sort((a,b)=>b.ms-a.ms).slice(0,40),hitchKinds:kinds,newShaders:late.list.filter(x=>x[0]==='shader').map(x=>x[1]).join(', ')||null,late:{shaders:late.list.filter(x=>x[0]==='shader').length,pictures:late.list.filter(x=>x[0]==='picture').length,shapes:late.list.filter(x=>x[0]==='shape').length,list:late.list.slice(0,80)},start:G.startParts||null,boot:G.bootParts||null,loading:G.loadParts||null,canary:self.__canary||null,slow:self.__slow||0,rehearsal:self.__rehearsal||null,cold:new URLSearchParams(location.search).has('cold'),asleep:G.asleep??null,drawCalls:Math.round(avg('calls')),drawCallsMax:Math.max(0,...srt('calls').slice(-1)),triangles:Math.round(avg('tris')),trianglesMax:Math.max(0,...srt('tris').slice(-1)),shaders:R.info.programs.length,textures:R.info.memory.textures,geometries:R.info.memory.geometries,
  tier:E.tier,wanted:E.wanted,resolution:`${R.domElement.width}x${R.domElement.height}`,window:`${innerWidth}x${innerHeight}`,devicePixelRatio,scale:r2(E.scale),scaleLowest:r2(lowest),scaleChanges:changes,loadSeconds:r2(load),heapMB:heap?Math.round(heap.usedJSHeapSize/1048576):null,gpu:gpuName(),software:soft,version:self.desktop?.version||null,browser:navigator.userAgent,when:new Date().toISOString()};
 rep.words=words(rep);Object.assign(S,keep);if(quality||resScale)E.setQuality(S.quality);self.__report=rep;
 try{await self.desktop?.saveReport?.(rep)}catch(e){console.warn('report not saved',e.message)}
 if(show)screen(rep);return rep}
let done0=null;
/** The report as a friend would tell it. */
function words(r){const W=[],lock=r.missed/(r.frames||1);
 W.push(r.software?`This machine draws without a graphics card, so the speed says nothing about a real PC.`:lock<.001?`Locked at ${Math.round(r.fps)}. ${r.missed?r.missed+' picture'+(r.missed>1?'s':'')+' came late in '+Math.round(r.seconds)+' seconds.':'Not one late picture in '+Math.round(r.seconds)+' seconds.'}`:lock<.01?`Nearly locked: ${Math.round(r.fps)} a second, ${r.missed} late pictures in ${Math.round(r.seconds)} seconds.`:`Not locked: ${Math.round(r.fps)} a second on average, ${r.missed} late pictures in ${Math.round(r.seconds)} seconds.`);
 W.push(`99 of 100 pictures took ${r.p99} ms or less. The slowest took ${r.worst} ms.`);
 if(r.gpuMs)W.push(`The graphics card needed ${r.gpuMs.p50} ms for a usual picture, the processor ${r.script.p50} ms. ${(1000/r.target).toFixed(1)} ms is the limit for ${Math.round(r.target)} a second.`);else W.push(`The processor needed ${r.script.p50} ms for a usual picture. This browser does not tell how long the graphics card worked.`);
 W.push(r.scaleChanges?`Sharpness was adjusted ${r.scaleChanges} times, down to ${Math.round(r.scaleLowest*100)}%.`:`Full sharpness all the time (${r.resolution}, quality ${r.tier}).`);
 const h=r.hitches[0];if(h)W.push(`Worst stumble at second ${Math.round(h.at)}: ${h.cause}.`);return W}
function screen(r){document.getElementById('bench')?.remove();const d=document.createElement('div');d.id='bench';d.style.cssText='position:fixed;inset:0;z-index:999;display:grid;place-items:center;background:rgba(30,22,14,.55);pointer-events:auto;font:500 17px/1.5 Fredoka,system-ui,sans-serif;color:#2e333d';
 const p=document.createElement('div');p.style.cssText='background:#fff1d6;border-radius:22px;padding:26px 32px;width:min(44rem,90vw);max-height:86vh;overflow:auto;box-shadow:0 6px 0 #d9b987,0 18px 40px rgba(0,0,0,.35);user-select:text';
 const add=(tag,text,css='')=>{const e=document.createElement(tag);e.textContent=text;e.style.cssText=css;p.append(e);return e};
 add('div',`${Math.round(r.fps)} pictures a second`,'font:400 38px/1.1 "Lilita One",Fredoka,sans-serif;margin-bottom:10px');for(const w of r.words)add('p',w,'margin:0 0 8px');
 add('p',`${r.map}, ${r.bots} rivals. ${r.gpu}. Screen ${Math.round(r.screenHz)} Hz.`,'margin:12px 0;opacity:.7;font-size:14px');for(const h of r.hitches.slice(0,8))add('div',`${h.at.toFixed(1)} s: ${h.ms.toFixed(0)} ms, ${h.cause}${h.during?' (during: '+h.during+')':''}`,'font-size:14px;margin:2px 0');
 const row=add('div','','display:flex;gap:12px;margin-top:18px'),btn=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.style.cssText='font:600 17px Fredoka,sans-serif;padding:10px 20px;border:0;border-radius:14px;background:#ffb52e;color:#2e333d;box-shadow:0 4px 0 #c9851a;cursor:pointer';b.onclick=()=>f(b);row.append(b)};
 const text=()=>JSON.stringify(r,null,1);btn('Copy the numbers',async b=>{try{await navigator.clipboard.writeText(text());b.textContent='Copied'}catch{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text()],{type:'application/json'}));a.download='slop-party-speed.json';a.click();b.textContent='Saved as a file'}});btn('Back to the menu',()=>{d.remove();bus.emit('menu',{})});
 d.append(p);document.body.append(d);G.input?.unlock?.()}
self.__bench=bench;self.__late=late;
