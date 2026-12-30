// Movement sounds: feet, jumps, landings, dashes, walls, pads, slams, plus living loops (slide, wall run, jetpack, wind) that follow your speed.
// Your own are close, dry and heavy; other players' come from where they are, heard by the nearest person. Several people: each one's feet sit on their side of the screen, and landings in the same moment give way to each other.
// This file also tells the sound engine every picture where everybody's ears are. All of it runs through one shared "hub" voice, so busy feet never use up the voices the guns need.
import {actx,Voice,defSound,setListeners,hear,people,seatPan,share,worldShare} from '../audio.js';import {bus,clamp,lerp,rand} from '../util.js';import {G} from '../game/state.js';import {seatOf} from '../game/seats.js';
const VOL=.9,HEAR={step:24,soft:34,big:60},FLOOR={Castle:'stone',NeonYard:'metal',FrostLine:'snow',Suburb:'grass',Stadium:'wood'};
let floor='stone';
// ---- The sounds. o = {me, k 0..1 how hard or fast, p pitch (tiny toys squeak, giants boom), n which jump, foot 0|1}
const S={
 step(v,{me,k=.5,p=1,foot=0}={}){const f=foot?.94:1.04,g=lerp(.22,.5,k);                     // rubber sole: heel thud, sole slap, then the ground itself
  v.sample('step',{g:g*.36,rate:lerp(1.3,1.02,k)*p*f,lp:lerp(2200,5200,k)}).tone({f:lerp(205,172,k)*p*f,f2:74*p,t:lerp(.05,.08,k),g:g*(me?.66:.45),a:.004});
  v.noise({f:lerp(850,1300,k)*p*f*rand(.9,1.1),f2:480,q:.9,t:.06,g:g*1.05,a:.003});ground(v,g,p,k);
  if(me&&k>.6)v.noise({type:'highpass',f:5200*rand(.9,1.1),t:.03,g:.05*k,delay:.045})},     // kit rattle at a sprint
 wallstep(v,{me,p=1,foot=0}={}){const f=foot?1.12:.98;v.sample('step',{g:.2,rate:1.4*p*f}).tone({type:'triangle',f:330*p*f,f2:150,t:.05,g:.2}).noise({f:1700*f,f2:800,q:1.2,t:.055,g:.42});if(me)v.thump(.14,170,.05)},
 jump(v,{me,p=1}={}){v.sample('jump',{g:.5,rate:1.2*p}).thump(me?.5:.35,150*p,.09).tone({type:'triangle',f:170*p,f2:390*p,t:.1,g:.2,a:.006,lp:1800}).noise({f:750,f2:2500,q:.8,t:.15,g:.42,a:.02});ground(v,.4,p,.8)},
 // each extra jump is a sprung air pop, a fourth higher than the last
 airjump(v,{me,p=1,n=2}={}){const u=p*1.335**(Math.min(n,6)-2);v.noise({f:900*u,f2:3000*u,q:.7,t:.18,g:.62,a:.004}).noise({type:'lowpass',f:1100,f2:260,t:.11,g:.4}).tone({f:235*u,f2:560*u,t:.11,g:.3,a:.003}).tone({type:'triangle',f:470*u,f2:1040*u,t:.07,g:.09,delay:.025}).thump(me?.55:.35,165*p,.1);v.sample('jump',{g:.35,rate:1.45*p,delay:.02})},
 land(v,{me,k=.3,p=1}={}){const g=lerp(.28,1,k);                                            // two feet, one just after the other; the harder, the deeper and longer
  v.sample('land',{g:g*.62,rate:lerp(1.5,.92,k)*p,lp:lerp(900,3200,k)}).sample('step',{g:g*.4,rate:1.1*p,lp:5500}).sample('step',{g:g*.27,rate:.88*p,delay:lerp(.03,.045,k),lp:3500});
  v.tone({f:lerp(150,112,k)*p,f2:lerp(58,34,k)*p,t:lerp(.09,.26,k),g:g*(me?.66:.5),a:.003}).noise({f:lerp(1150,900,k),f2:320,q:.6,t:lerp(.07,.17,k),g:g*1.15}).tone({type:'triangle',f:310*p,f2:120*p,t:.08,g:g*.24});ground(v,g,p,1);
  if(k>.3)v.tone({type:'triangle',f:330*p,f2:205*p,t:.09,g:.1*k,delay:.07,fm:{f:31,d:26}}).noise({type:'highpass',f:4200,t:.05,g:.07*k,delay:.06}); // knees creak, kit clatters
  if(k>.62)v.sample('thump',{g:.36*k,rate:.8*p}).sample('crumble',{g:.32*k,rate:1.25,delay:.05,lp:2600})},
 slidein(v,{me,k=.5,p=1}={}){v.sample('jump',{g:.55,rate:.85*p}).thump(me?.5:.3,125*p,.11).noise({f:2300,f2:700,q:.7,t:.2,g:.36,a:.006}).noise({type:'lowpass',f:420,f2:130,t:.18,g:.42})},
 slideout(v,{p=1}={}){v.sample('step',{g:.34,rate:.92*p}).noise({f:900,f2:320,q:1,t:.1,g:.22,a:.01})},
 dash(v,{me,p=1}={}){                                                                       // a crack, a body, then air torn past your ears
  v.noise({type:'highpass',f:2600,t:.025,g:.34}).thump(me?.85:.5,170*p,.13).tone({type:'sawtooth',f:130*p,f2:420*p,t:.09,g:.13,lp:900,a:.004,drive:.3});
  v.noise({f:480,f2:2900,q:1.1,t:.13,g:.62,a:.012}).noise({f:2700,f2:420,q:.8,t:.24,g:.4,a:.02,delay:.085}).sample('swing',{g:1.6,rate:.8*p})},
 dashready(v){v.tone({type:'triangle',f:620,f2:930,t:.045,g:.055,a:.004}).noise({f:3200,q:3,t:.02,g:.05})},
 wallgrab(v,{me,p=1}={}){v.sample('step',{g:.3,rate:1.2*p}).sample('jump',{g:.5,rate:1.3}).tone({type:'triangle',f:280*p,f2:120,t:.07,g:.34}).noise({f:1600,f2:650,q:.8,t:.11,g:.66});if(me)v.thump(.34,140,.09)},
 walljump(v,{me,p=1}={}){v.sample('wood',{g:.22,rate:.95*p,lp:3200}).sample('step',{g:.24,rate:p}).thump(me?.6:.4,165*p,.12).tone({f:210*p,f2:500*p,t:.12,g:.24,a:.004}).noise({f:750,f2:2600,q:.9,t:.2,g:.8,a:.012})},
 pad(v,{me,p=1}={}){                                                                        // a fat steel spring under a rubber lid, then the climb
  v.thump(me?.7:.45,135*p,.13).tone({f:215*p,f2:760*p,t:.28,g:.34,a:.004,fm:{f:27,d:70}}).tone({type:'triangle',f:430*p,f2:1520*p,t:.24,g:.13,fm:{f:27,d:90},lp:2600});
  v.noise({f:420,f2:2700,q:.7,t:.44,g:.75,a:.05,delay:.03}).sample('pad',{g:.17,rate:.9,delay:.05,lp:3800}).sample('land',{g:.3,rate:1.5,lp:1500})},
 slam(v,{me,p=1}={}){v.noise({type:'highpass',f:1500,t:.03,g:.42}).tone({f:125*p,f2:27,t:.5,g:me?.8:.65,drive:.1}).tone({type:'triangle',f:300*p,f2:70,t:.15,g:.45}).noise({f:1100,f2:210,q:.5,t:.34,g:1.5}).noise({type:'lowpass',f:1900,f2:90,t:.3,g:.5});
  v.sample('land',{g:.7,rate:.78*p}).sample('boom',{g:.42,rate:.95,lp:2800}).sample('crumble',{g:.7,rate:.95,delay:.07,lp:4200})},
 vault(v,{me,p=1}={}){v.sample('step',{g:.3,rate:1.3*p}).noise({f:1300,f2:600,q:.8,t:.06,g:.5}).sample('jump',{g:.6,rate:1.05*p,delay:.03}).tone({type:'triangle',f:190*p,f2:310*p,t:.11,g:.15,delay:.03,a:.01});if(me)v.thump(.28,150,.07)}, // palm on the ledge, cloth over it
 jeton(v,{me}={}){v.noise({type:'lowpass',f:1500,f2:260,t:.16,g:.5}).tone({f:85,f2:150,t:.09,g:.4}).noise({type:'highpass',f:3000,t:.03,g:.15});if(me)v.thump(.35,110,.1)},
 jetoff(v){v.noise({type:'lowpass',f:900,f2:150,t:.13,g:.3}).tone({f:125,f2:52,t:.1,g:.22}).noise({type:'lowpass',f:700,f2:200,t:.05,g:.22,delay:.15})},
 jetdry(v){for(let i=0;i<3;i++)v.noise({f:520-i*90,f2:210,q:1.6,t:.05,g:.32-i*.08,delay:i*.085}).tone({f:95-i*12,f2:45,t:.05,g:.26-i*.06,delay:i*.085})}};
/** What the floor of this map adds under a foot: snow crunches, grass swishes, boards knock, metal rings, stone clicks. */
function ground(v,g,p,k){if(floor==='snow')for(let i=0;i<3;i++)v.noise({f:rand(1500,3100),q:1.3,t:.03+i*.008,g:g*.34,delay:i*.019+.004,a:.003});
 else if(floor==='grass')v.noise({f:3600*rand(.85,1.15),f2:1900,q:.7,t:.07,g:g*.2,a:.012});
 else if(floor==='wood')v.sample('wood',{g:g*.26,rate:rand(1.25,1.45)*p,lp:2600});
 else if(floor==='metal'){const f=rand(.96,1.04)*p;v.tone({type:'triangle',f:392*f,t:.09,g:g*.085}).tone({f:1047*f,t:.06,g:g*.04}).noise({f:2400,q:3,t:.015,g:g*.24})}
 else v.noise({f:2150*rand(.92,1.08),q:2.2,t:.018,g:g*.4*k})}
for(const n in S)defSound(n,(v,o)=>S[n](v,o||{me:true}),{min:.05});                         // so anyone can also play('jump')
// ---- The hub: one gain feeding a real Voice, swapped before that Voice expires
let hub=null,hubT=0,live=0,landT=-9;const at={x:0,y:0,z:0},H={};
function getHub(c){const n=performance.now();if(!hub){hub=c.createGain();hub.gain.value=VOL;hubT=-1e9}if(n-hubT>3000){const v=new Voice('sfx',null,1);hub.disconnect();hub.connect(v.g);hubT=n}return hub}
/** The nearest person's view of this toy: {d,pan}. Your own toy: 0 metres, on your side of the screen. */
function where(a){if(a.isMe){H.d=0;H.pan=people()>1?seatPan(seatOf(a)):0;return H}at.x=a.pos.x;at.y=a.pos.y+.8;at.z=a.pos.z;return hear(at,H)}
const dist=a=>where(a).d,loud=d=>(1-clamp(d/50,0,1)*.6)/(1+d*.13)*worldShare(),mid=(a,pan)=>people()>1?where(a).pan+pan*.4:pan,air=d=>15000*(1-clamp(d/50,0,1))**2+650;
/** Output chain for one actor: gain -> air lowpass (others only) -> stereo -> hub. */
function chain(c,a,pan,gain){const g=c.createGain(),p=c.createStereoPanner();let lp=null;p.connect(getHub(c));if(a.isMe){g.connect(p);p.pan.value=mid(a,pan);g.gain.value=gain*share()}
 else{const{d,pan:side}=where(a);lp=c.createBiquadFilter();lp.frequency.value=air(d);g.connect(lp);lp.connect(p);p.pan.value=side;g.gain.value=gain*loud(d)*.8}return{g,p,lp}}
function say(name,a,o={},range=HEAR.soft,pan=0,vol=1){const c=actx();if(!c||!a||c.state==='closed')return;if(!a.isMe){if(dist(a)>range||live>14)return;live++}
 const h=chain(c,a,pan,vol),v=Object.create(Voice.prototype);v.t=c.currentTime;v.g=h.g;v.far=0;o.me=!!a.isMe;o.p=(a.scale||1)**-.4;
 try{S[name](v,o)}catch(e){console.warn('sound '+name,e)}const me=a.isMe;setTimeout(()=>{if(!me)live--;h.p.disconnect()},1400)}
// ---- Loops. Textures are baked once: noise with grit, flutter or gusts in it, so a slide scrapes and a jet chugs instead of hissing
let tex=null;
function bakeTex(c){const R=c.sampleRate,N=R*2.6|0,F=R*.1|0,mk=f=>{const b=c.createBuffer(1,N,R),d=b.getChannelData(0),w=new Float32Array(N+F);f(w);let m=0;for(let i=0;i<N;i++){const t=i/F;d[i]=i<F?w[i]*Math.sqrt(t)+w[N+i]*Math.sqrt(1-t):w[i];m+=d[i]*d[i]}m=.25/Math.sqrt(m/N);for(let i=0;i<N;i++)d[i]*=m;return b},n=()=>Math.random()*2-1;
 return tex={grit:mk(w=>{let e=0,b=.6;for(let i=0;i<w.length;i++){if(Math.random()<85/R)e=Math.max(e,rand(.4,1.7));e*=1-170/R;b+=(rand(.2,1)-b)*14/R;w[i]=n()*(b*.55+e)}}),
  flame:mk(w=>{let ph=0,f=30,l=0;for(let i=0;i<w.length;i++){if(i%2000===0)f=rand(24,37);ph+=f/R;const s=ph%1;l+=(n()-l)*.35;w[i]=l*(.3+Math.exp(-s*3.2))}}),
  wind:mk(w=>{let g=.7,t=.7,l=0;for(let i=0;i<w.length;i++){if(i%5200===0)t=rand(.45,1);g+=(t-g)*7/R;l+=(n()-l)*.5;w[i]=l*g}})}}
// each layer: texture or motor, filter, and how pitch f and loudness g follow the drive x (0..1)
const LOOPS={slide:[{t:'grit',type:'bandpass',q:.75,f:[620,1750],g:[.9,1.9]},{t:'grit',type:'lowpass',q:.6,f:[190,330],g:[1.1,1.9],rate:.6},{t:'wind',type:'bandpass',q:.8,f:[1700,2900],g:[.03,.24]}],
 wall:[{t:'grit',type:'bandpass',q:1.3,f:[850,1500],g:[.25,.6],rate:1.25},{t:'wind',type:'bandpass',q:.9,f:[480,1250],g:[.35,1.05]}],
 jet:[{t:'flame',type:'lowpass',q:1,f:[420,760],g:[.8,1]},{t:'flame',type:'bandpass',q:.8,f:[1700,2700],g:[.2,.36],rate:1.1},{osc:'sawtooth',type:'lowpass',q:2,f:[190,330],g:[.1,.15],hz:[54,78]}],
 wind:[{t:'wind',type:'bandpass',q:.8,f:[380,1150],g:[.9,1.9]},{t:'wind',type:'lowpass',q:.6,f:[160,260],g:[.7,1.3],rate:.7}],
 dive:[{osc:'sine',type:'lowpass',q:.5,f:[2400,1500],g:[.05,.1],hz:[1150,430]},{t:'wind',type:'bandpass',q:1,f:[700,1700],g:[.6,2]}]};  // ground slam on its way down: a falling toy bomb
class Loop{
 constructor(c,a,kind){tex||bakeTex(c);this.a=a;this.L=LOOPS[kind];this.h=chain(c,a,0,0);this.h.g.gain.value=0;const p=(a.scale||1)**-.4;
  this.n=this.L.map(l=>{let s;if(l.osc){s=c.createOscillator();s.type=l.osc;s.frequency.value=l.hz[0]*p;s.start()}else{s=c.createBufferSource();s.buffer=tex[l.t];s.loop=true;s.playbackRate.value=(l.rate||1)*p;s.start(0,Math.random()*2.5)}
   const f=c.createBiquadFilter(),g=c.createGain();f.type=l.type;f.Q.value=l.q;f.frequency.value=l.f[0];g.gain.value=l.g[0];s.connect(f);f.connect(g);g.connect(this.h.g);return{s,f,g}})}
 /** x = drive 0..1, vol = 0..1, pan for your own (others are placed by position) */
 set(t,x,vol,pan=0,k=.035){const me=this.a.isMe,h=this.h,w=where(this.a),d=w.d,x0=me?mid(this.a,pan):w.pan;h.g.gain.setTargetAtTime(me?vol*share():vol*loud(d)*.8,t,k);h.p.pan.setTargetAtTime(x0,t,.05);if(h.lp)h.lp.frequency.setTargetAtTime(air(d),t,.05);
  for(let i=0;i<this.n.length;i++){const l=this.L[i],n=this.n[i];n.f.frequency.setTargetAtTime(lerp(l.f[0],l.f[1],x),t,.05);n.g.gain.setTargetAtTime(lerp(l.g[0],l.g[1],x),t,.05);if(l.osc)n.s.frequency.setTargetAtTime(lerp(l.hz[0],l.hz[1],x),t,.08)}}
 stop(t){this.h.g.gain.cancelScheduledValues(t);this.h.g.gain.setTargetAtTime(0,t,.03);for(const n of this.n)n.s.stop(t+.25);const h=this.h;setTimeout(()=>h.p.disconnect(),400)}}
const mem=new WeakMap(),on=new Set();                                                       // per-actor memory; actors with a loop running
const memo=a=>{let m=mem.get(a);if(!m)mem.set(a,m={foot:0,stepT:-9,wallT:0,fuel:0,full:.01,dive:0,jetT:-9,jet:false,cd:0,loops:{}});return m};
const hush=(m,t)=>{for(const k in m.loops)if(m.loops[k]){m.loops[k].stop(t);m.loops[k]=null}m.jet=false};
export function stopAll(){const c=actx();if(c)for(const a of on)hush(memo(a),c.currentTime);on.clear()}
function drive(c,a,m,kind,want,x,vol,pan,k){let l=m.loops[kind];if(!want){if(l){l.stop(c.currentTime);m.loops[kind]=null}return}if(!l){l=m.loops[kind]=new Loop(c,a,kind);on.add(a)}l.set(c.currentTime,clamp(x,0,1),vol,pan,k)}
/** Runs itself every frame (below). Reads the actors and steers the loops. */
export function update(){const c=actx();if(!c)return;if(G.phase!=='menu'&&G.level)setListeners(G.seats);if(G.phase!=='play'&&G.phase!=='countdown'||G.paused){if(on.size)stopAll();return}
 const t=c.currentTime;getHub(c);let others=0;
 for(const a of on)if(!G.actors.includes(a)){hush(memo(a),t);on.delete(a)}
 for(const a of G.actors){if(a.horde)continue;const m=memo(a),me=a.isMe,near=me||dist(a)<32&&others<4;if(!a.alive||!near){if(on.has(a)){hush(m,t);on.delete(a)}m.fuel=a.fuel;m.cd=0;continue}
  const vx=a.vel.x,vz=a.vel.z,h=Math.hypot(vx,vz),slide=a.slide.on,wall=a.wall.on;
  // jetpack: a.jet says it burns; fuel going down in the air means the same
  if(a.fuel>m.full)m.full=a.fuel;if(a.jet||a.fuel<m.fuel-1e-5&&!a.onGround)m.jetT=t;m.fuel=a.fuel;const jet=t-m.jetT<.09,left=a.fuel/m.full;
  if(jet!==m.jet){m.jet=jet;say(jet?'jeton':left<.03?'jetdry':'jetoff',a)}
  const dive=!!a.slam&&!a.onGround;m.dive=dive?m.dive+(G.dt||.016):0;
  if(!me&&(slide||wall||jet||dive))others++;
  drive(c,a,m,'dive',dive,m.dive/.7,clamp(.3+m.dive*1.5,0,.85),0,.03);
  drive(c,a,m,'slide',slide,(h-5)/15,a.onGround?clamp((h-1.5)/6,0,1)*.62:.05);
  drive(c,a,m,'wall',wall,(h-10)/12,.5,wall&&a.wall.side*.45);
  drive(c,a,m,'jet',jet,1-left*.75,(left<.22&&Math.random()<.35?.18:.6),0,.02);              // coughs when nearly empty
  if(me){const s=Math.hypot(h,Math.min(0,a.vel.y+7)),w=people()>2?0:clamp((s-14)/14,0,1);drive(c,a,m,'wind',w>.01,w,w*(a.onGround?.35:.6),0,.12);   // six winds are just hiss: only for one or two people
   
   const cd=a.dash.cd||0;if(m.cd>0&&cd<=0)say('dashready',a);m.cd=cd}
  if(wall&&t-m.stepT>.24&&t-m.wallT>.14){m.wallT=t;foot(a,m,.7)}}}                            // feet patter along the wall even if nobody counts the steps
function foot(a,m,k){m.foot^=1;const w=a.wall.on;say(w?'wallstep':'step',a,{k,foot:m.foot},HEAR.step,w?a.wall.side*.4:m.foot?.12:-.12,(a.crouch&&!w?.3:rand(.88,1.05))*(a.isMe?people()>2?.75:1:2))}
bus.on('step',e=>{const a=e.a;if(!a||a.crouch&&!a.isMe||a.slide.on)return;const m=memo(a),t=actx()?.currentTime||0;if(t-m.stepT<.1)return;m.stepT=t;foot(a,m,clamp((Math.hypot(a.vel.x,a.vel.z)-4)/10,0,1))}); // sneaking can't be heard by others
// ---- One-shots. Events of one moment are gathered first, so a pad or wall jump isn't also a plain jump and a slam isn't also a landing
const q=[];let due=false;
const add=(n,e)=>{if(!e?.a)return;q.push(n,e);if(!due){due=true;queueMicrotask(flush)}};
const has=(a,x)=>{for(let i=0;i<q.length;i+=2)if(q[i]===x&&q[i+1].a===a)return true;return false};
function flush(){due=false;try{for(let i=0;i<q.length;i+=2){const n=q[i],e=q[i+1],a=e.a;
 if(n==='jump'){if(has(a,'walljump')||has(a,'pad')||has(a,'vault'))continue;e.n>1?say('airjump',a,{n:e.n}):say('jump',a)}
 else if(n==='land'){const s=Math.abs(e.speed||0);if(s<2||has(a,'slam')||has(a,'pad'))continue;const t=actx()?.currentTime||0,late=t-landT<.12;memo(a).stepT=t;landT=t;say('land',a,{k:clamp((s-2.5)/17,0,1)*(late?.6:1)},s>12?HEAR.big:HEAR.soft,0,late?.6:1)}       // the second of two landings in one moment is smaller
 else if(n==='slide'){if(e.on)say('slidein',a);else if(a.onGround&&a.alive)say('slideout',a)}
 else if(n==='wallrun'){if(e.on){memo(a).wallT=actx()?.currentTime||0;say('wallgrab',a,{},HEAR.soft,(e.side||0)*.45)}}
 else if(n==='walljump')say('walljump',a,{},HEAR.soft,-(a.wall.side||0)*.2);
 else say(n,a,{},n==='slam'||n==='pad'?HEAR.big:HEAR.soft)}}finally{q.length=0}}
for(const n of['vault','jump','land','slide','wallrun','walljump','dash','pad','slam'])bus.on(n,e=>add(n,e));
bus.on('levelready',()=>{for(const k in FLOOR)if(G.maps?.[k]&&G.maps[k]===G.map)floor=FLOOR[k]});
for(const n of['menu','matchend'])bus.on(n,stopAll);
document.addEventListener('visibilitychange',()=>document.hidden&&stopAll());
(function loop(){requestAnimationFrame(loop);update()})();
