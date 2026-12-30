// Combat sounds: shots, hit confirms, knockouts, blasts, impacts by material, reloads, blades, shields, pain and heartbeat.
// It has its own small mixer inside the sfx bus: world, own (your gun), conf (your hits) and me (your body). Every confirmed hit
// carves a hole at 1 to 4 kHz in world and own for a moment, so the hit tick cuts through any noise without being louder than it.
// Several people: own, conf and me lean to that person's side of the screen, and nobody's pain or low health dulls the sound for the others.
// Slow guns breathe: after the shot comes a tail as long as the wait, then a pump, bolt, cylinder or gem that ends exactly when the gun is ready.
// Zombies (and other crowds) have their own channel with their own voice limit: see horde() at the end.
import {bus,clamp,lerp,rand} from '../util.js';
import {Voice,actx,defSound,duck,hear,people,earAt,seatPan,share,worldShare} from '../audio.js';
import {G,mates} from '../game/state.js';import {projectiles} from '../game/combat.js';import {seatOf} from '../game/seats.js';
const now=()=>actx()?.currentTime??0;
// ---------------------------------------------------------------- mixer
let mx=null;
/** Generated room: a few hard slaps off walls, then a dark tail. Gives blasts and big guns a place to happen in. */
function room(c){const n=c.sampleRate*1.3|0,b=c.createBuffer(2,n,c.sampleRate);for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);let y=0;
  for(let i=0;i<n;i++){const t=i/c.sampleRate,k=.55*Math.exp(-t*3)+.02;y+=(Math.random()*2-1-y)*k;d[i]=y*Math.exp(-t*5.2)*Math.min(1,t*40)*.5}
  for(const[t,g]of[[.023,.5],[.041,-.38],[.067,.3],[.098,-.2],[.15,.14]]){const i=(t+ch*.006)*c.sampleRate|0;for(let k=0;k<24;k++)d[i+k]+=g*(1-k/24)*.5}}return b}
function mix(){const c=actx();if(!c)return null;if(mx)return mx;
 const root=new Voice('sfx',null,1).g;root.disconnect=()=>{};                     // a voice that is never unplugged: our door to the sfx bus
 const slim=(to,low,mid,up)=>{const b=eq(gain(to,up),'peaking',700,.5),a=eq(b,'lowshelf',180);b.gain.value=mid;a.gain.value=low;return a};
 const gain=(to,v=1)=>{const g=c.createGain();g.gain.value=v;g.connect(to);return g},eq=(to,type,f,q=1)=>{const b=c.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;b.connect(to);return b};
 mx={c};mx.conf=gain(root,1);mx.me=gain(root,1);
 mx.ownD=gain(root,.8);mx.ownE=eq(mx.ownD,'peaking',2100,.7);mx.own=gain(mx.ownE);
 mx.gun=slim(mx.own,-7,4,1.28);mx.big=slim(mx.own,-4,5,1.08);                                   // small loudspeakers play nothing below 200 Hz: guns get less belly and more bark, cannons and shotguns keep most of theirs
 mx.worldD=gain(root,.8);mx.worldE=eq(mx.worldD,'peaking',2100,.7);mx.worldL=eq(mx.worldE,'lowpass',18000,.5);mx.world=gain(mx.worldL);mx.horde=gain(mx.world,.85);mx.gunW=slim(mx.world,-4,3,1.1);
 const v=c.createConvolver();v.buffer=room(c);v.connect(mx.worldE);mx.rev=gain(v,.9);return mx}
/** Pull a parameter to v at once, then let it drift back to base after hold seconds. */
function dip(p,v,base,hold,back){const n=mx.c.currentTime;p.cancelScheduledValues(n);p.setTargetAtTime(v,n,.004);p.setTargetAtTime(base,n+hold,back)}
const carve=(k=1)=>{if(!mx)return;k*=share()**2;dip(mx.ownE.gain,-9*k,0,.05,.05);dip(mx.worldE.gain,-13*k,0,.07,.07);dip(mx.worldD.gain,lerp(.8,.5,k),.8,.06,.08);dip(mx.ownD.gain,lerp(.8,.62,k),.8,.04,.05)};
let boomT=-9;
const shock=(k)=>{if(!mx)return;k/=people();dip(mx.ownD.gain,.8-.5*k,.8,.1+.12*k,.12);dip(mx.worldL.frequency,lerp(9000,900,k),muffled?4200:18000,.12+.35*k,.25)};   // a close blast dulls the world for a moment
let muffled=false;
// Where a sound is for the nearest person: {d, side, back, pan}. i = only that pair of ears.
const ear=(p,i)=>hear(p,{},i);
let live=0,mob=0;
/** One sound of ours. It can do everything a Voice can, plus: p = pitch factor for all layers, layers = how many it may use (far away needs fewer). */
class CVoice extends Voice{
 static make(b,o){const c=mx.c,v=Object.create(CVoice.prototype);v.t=c.currentTime+(o.delay||0);v.p=(o.p||1)*(G.phase==='over'?lerp(.62,1,clamp(G.slow,0,1)):1);v.left=o.layers||99;v.far=0;v.g=c.createGain();let g=o.vol??1,n=v.g,echo=null;
  if(o.pos){const e=ear(o.pos,o.seat?G.seats.indexOf(o.seat):-1),far=clamp(e.d/55,0,1);v.far=far;g*=(o.seat?share():worldShare())/(1+e.d*(o.fall||.11))*(1-far*.55);const lp=c.createBiquadFilter(),pan=c.createStereoPanner();lp.type='lowpass';lp.frequency.value=(17000*(1-far)**2+650)*(1-(b==='horde'&&o.seat?0:e.back)*.6);
   pan.pan.value=e.pan;n.connect(lp);n=lp;
   if(e.back>.35&&!(b==='horde'&&o.seat)){const k=(e.back-.35)/.65,h=c.createBiquadFilter();h.type='highshelf';h.frequency.value=1500;h.gain.value=-13*k;n.connect(h);n=h;                       // behind your head: your ears lose the top, and the room answers from the other side 12 ms later. Only the growl at your neck keeps its edge: it is a warning
    if(b!=='horde'){const d=c.createDelay(.03),q=c.createGain();echo=c.createStereoPanner();d.delayTime.value=.012;q.gain.value=.35*k;echo.pan.value=-clamp(e.pan*2,-.7,.7);n.connect(d);d.connect(q);q.connect(echo);echo.connect(mx[b])}}
   n.connect(pan);n=pan}
  else if(o.seat&&people()>1){const pan=c.createStereoPanner();pan.pan.value=seatPan(o.seat);g*=share();n.connect(pan);n=pan}
  v.g.gain.value=g;n.connect(mx[b]);let s=null;if(o.send){s=c.createGain();s.gain.value=o.send;n.connect(s);s.connect(mx.rev)}
  const crowd=b==='horde';crowd?mob++:live++;setTimeout(()=>{crowd?mob--:live--;n.disconnect();s?.disconnect();echo?.disconnect()},(o.life||1)*1000+(o.delay||0)*1000);return v}
 tone(o={}){return this.left-->0?super.tone({...o,f:(o.f||440)*this.p,f2:o.f2&&o.f2*this.p}):this}
 noise(o={}){return this.left-->0?super.noise({...o,f:(o.f||1200)*this.p,f2:o.f2&&o.f2*this.p}):this}
  /** o.fade = seconds until the recording has died away (raw files stop dead, which sounds cut off). */
 sample(n,o={}){if(this.left--<=0)return this;const g=this.g;if(o.fade){const e=mx.c.createGain(),s=this.t+(o.delay||0);e.gain.setValueAtTime(1,s);e.gain.setTargetAtTime(0,s+o.fade*.12,o.fade*.24);e.connect(g);this.g=e}super.sample(n,{...o,rate:(o.rate||1)*this.p});this.g=g;return this}}
const gaps={};
/** Play fn on a mixer channel. o:{pos,seat,vol,p,send,layers,life,delay,arg,gap:[key,seconds],must}; seat = the person it belongs to. Crowded? Everything without must is dropped first. */
function go(b,fn,o={}){if(!mix()||(!o.must&&live>46)||live>120)return null;if(o.gap){const t=now();if(t-(gaps[o.gap[0]]??-9)<o.gap[1])return null;gaps[o.gap[0]]=t}
 try{const v=CVoice.make(b,o);fn(v,o.arg||{},o.x,o.y);return v}catch(e){console.warn('combat sound',e);return null}}
const hush=v=>{if(v&&mx)v.g.gain.setTargetAtTime(0,mx.c.currentTime,.02)};
// ---------------------------------------------------------------- the sounds
const PENTA=[0,2,4,7,9,12,14,16,19,21,24],HEAVY={pistol:.45,smg:.4,rifle:.65,sniper:.9,shotgun:.95,heavy:1.15,staff:.6,melee:.6,thrown:.25};
const S={
 /** Your hit: a mallet on hard wood, tuned. n 0..10 = note, head = bell on top, k = weight. */
 hit(v,{n=3,head,k=.5}={}){const f=940*2**(PENTA[clamp(Math.round(n),0,10)]/12);
  v.noise({type:'highpass',f:5600,t:.016,g:.55}).tone({f,f2:f*.97,t:.085,g:.62}).tone({f:f*2.76,t:.03,g:.26}).tone({type:'triangle',f:360,f2:190,t:.055,g:.3+.35*k});
  if(head)v.noise({type:'highpass',f:7600,t:.035,g:.4}).tone({f:f*2,t:.3,g:.3}).tone({f:f*3.01,t:.2,g:.2}).tone({f:f*4.23,t:.11,g:.12})},
 /** Knockout confirm: the same mallet twice, up a fifth. You know you got them without looking. */
 kill(v,{head}={}){S.hit(v,{n:5,head,k:1});const f=1410;v.tone({f:f*1.5,t:.24,g:.5,delay:.06}).tone({f:f*3,t:.16,g:.18,delay:.06}).tone({f:f*4.14,t:.07,g:.12,delay:.06}).noise({type:'highpass',f:5600,t:.014,g:.35,delay:.06})},
 /** A plush toy bursts: cork pop, body thud, stuffing puff, one squeak, buttons skipping over the floor. */
 ko(v,{big=1}={}){v.thump(1*big,125,.3).noise({f:1500,f2:500,t:.045,g:.7}).tone({f:240,f2:1050,t:.055,g:.75,delay:.02}).noise({type:'lowpass',f:2400,f2:220,t:.34,g:.5,delay:.03,a:.012})
   .tone({type:'triangle',f:1180,f2:640,t:.15,g:.13,delay:.085,a:.015,fm:{f:31,d:70}}).sample('thump',{g:.5,rate:.8});
  let d=.24;for(let i=0;i<4;i++){v.tone({f:rand(1700,2500),t:.025,g:.1-.018*i,delay:d});d+=.13-.024*i+rand(.02)}},
 /** r = blast radius in metres, near 0..1. Crack, fireball, sub drop, ringing tail, rubble. */
 boom(v,{r=3,near=1,el}={}){const s=clamp(r/4,.4,1.9),t=.3+.28*s,q=1/Math.sqrt(s);
  if(near>.35)v.noise({type:'highpass',f:2400,t:.028,g:.8*near});
  v.tone({f:150*q,f2:27,t:t+.12,g:1.05,drive:.2}).noise({type:'lowpass',f:3600*q,f2:95,t:t+.1,g:1,a:.002}).noise({f:420*q,f2:120,q:.6,t:t*.7,g:.7,delay:.015}).sample(s>1.1?'mod_boom':'boom',{g:.6,rate:1.15*q,fade:.4+.42*s});
  if(s>.7)v.tone({f:233*q,t:.6+s*.45,g:.05*s,delay:.05,a:.05}).tone({f:347*q,t:.5+s*.4,g:.035*s,delay:.05,a:.05}).tone({f:561*q,t:.4+s*.25,g:.02*s,delay:.04,a:.05});
  if(near>.3)for(let i=0,n=2+s*3|0;i<n;i++)v.noise({f:rand(900,2600),q:3,t:rand(.02,.05),g:rand(.08,.2),delay:t*.6+rand(.1,.55)*s});
  if(el==='frost')v.sample('glass',{g:.7,rate:.8}).tone({f:2900,f2:2100,t:.35,g:.1,delay:.03}).sample('glass',{g:.45,rate:1.3,delay:.09});
  if(el==='fire')v.noise({type:'lowpass',f:900,f2:240,t:.75,g:.5,delay:.08,a:.12});
  if(el==='void')v.tone({f:52,f2:240,t:.13,g:.5}).tone({f:420,f2:60,t:.5,g:.3,delay:.1,fm:{f:17,d:40}});
  if(el==='goo')v.tone({f:170,f2:620,t:.09,g:.45,delay:.04}).tone({f:240,f2:760,t:.07,g:.3,delay:.13})},
 /** mat from surfaceAt(); k 0..1 = how hard. */
 impact(v,{mat='stone',k=.5}={}){const m=KIND[mat]||'stone',g=(.45+.55*k)*(TRIM[m]||1);IMPACT[m](v,g,rand(.9,1.1));if(k>.55)v.thump((SOFT[m]?.3:.1)*k,175,.08)},
 /** Somebody hits you: a padded blow you feel, a dry slap that tells the side. */
 hurt(v,{dmg=20}={}){const k=clamp(dmg/55,.2,1);v.thump(.65+.5*k,lerp(130,88,k),.14+.12*k).noise({f:1500,f2:420,q:.7,t:.06+.05*k,g:.5+.3*k}).tone({type:'triangle',f:300,f2:110,t:.1,g:.4,drive:.2}).sample('thump',{g:.5});if(k>.55)v.sample('hurt',{g:.3*k,rate:1.1,lp:2600})},
 /** You are knocked out: the air goes out of the toy. */
 death(v){v.thump(1.1,100,.5).noise({type:'lowpass',f:3000,f2:120,t:.8,g:.5,a:.01}).tone({type:'triangle',f:520,f2:88,t:.75,g:.3,delay:.04,fm:{f:9,d:26}}).tone({f:240,f2:980,t:.06,g:.45}).thump(.7,70,.25,.52)},
 heart(v,{k=1}={}){v.tone({f:74,f2:44,t:.15,g:.95*k,drive:.25,lp:420}).tone({f:62,f2:38,t:.17,g:.7*k,drive:.25,lp:360,delay:.17})},
 whoosh(v,{t=1,w=.6}={}){const n=clamp(Math.round(t*2.6),2,5);v.noise({f:900,f2:2600/(.6+w),q:1.1,t:.12,g:.3,a:.03}).tone({type:'triangle',f:210,f2:330,t:.05,g:.16});     // flick up, then one flutter per turn in the air
  for(let i=0;i<n;i++){const d=t*(.14+.68*i/n);v.noise({f:lerp(620,420,w)*(1+.12*Math.sin(i/n*3.1)),f2:lerp(1500,900,w),q:2,t:.11+.04*w,g:.15+.05*Math.sin(i/n*3.1),delay:d,a:.05})}},
 /** The gun lands back in the hand. w = weight. */
 catch(v,{w=.6}={}){v.thump(.45+.45*w,lerp(210,105,w),.1+.07*w).noise({f:lerp(2600,1500,w),q:1.2,t:.03,g:.55}).sample('reload',{g:.9,rate:1.15-.3*w}).tone({type:'square',f:lerp(520,260,w),f2:lerp(300,150,w),t:.028,g:.2,lp:2400})
  .noise({f:lerp(3600,2300,w),q:2.5,t:.022,g:.42,delay:.055}).tone({type:'triangle',f:lerp(980,560,w),t:.04,g:.16,delay:.055})},
 dry(v){v.noise({f:3200,q:3,t:.012,g:.55}).tone({type:'square',f:640,f2:420,t:.018,g:.16,lp:2600}).noise({f:1900,q:4,t:.016,g:.3,delay:.045}).tone({f:1650,f2:1500,t:.06,g:.05,delay:.045})},
 equip(v,{cls='pistol',w=.6}={}){if(cls==='staff')return v.noise({f:700,f2:2200,t:.16,g:.28,a:.05}).tone({f:392,t:.3,g:.14,delay:.05,a:.03}).tone({f:588,t:.34,g:.12,delay:.1,a:.03}).tone({f:988,t:.3,g:.06,delay:.15,a:.03}).thump(.4,140,.1,.05);
  if(cls==='melee')return v.noise({f:1600,f2:5200,q:1.6,t:.16,g:.3,a:.05}).tone({f:1980,f2:2060,t:.34,g:.07,delay:.09}).tone({f:3170,t:.22,g:.04,delay:.09}).thump(.5,130,.1,.07);
  if(cls==='thrown')return v.noise({f:1300,f2:2600,t:.07,g:.25,a:.02}).tone({f:2400,t:.06,g:.08,delay:.05});
  v.noise({f:520,f2:1500,t:.1,g:.26,a:.035}).thump(.35+.4*w,lerp(190,110,w),.1,.07).noise({f:lerp(3000,1700,w),q:2,t:.026,g:.5,delay:.075}).tone({type:'square',f:lerp(560,300,w),f2:lerp(340,180,w),t:.026,g:.16,lp:2400,delay:.075})},
 swing(v,{w=.4,style}={}){const t=lerp(.13,.26,w);v.noise({f:lerp(1100,420,w),f2:lerp(3200,1300,w),q:1.3,t,g:.5,a:t*.45}).noise({type:'highpass',f:4200,t:t*.8,g:.1,a:t*.4});if(style==='slam')v.tone({f:90,f2:150,t:.2,g:.3,a:.09});else v.sample('swing',{g:3.2,rate:1.1-.3*w})},
 thwack(v,{w=.4,head}={}){v.thump(.8+.3*w,lerp(170,105,w),.13+.1*w).noise({f:lerp(2300,1200,w),f2:500,q:.8,t:.05,g:.8}).noise({type:'lowpass',f:900,f2:200,t:.12,g:.4,delay:.012}).sample('thump',{g:.7,rate:1.1-.3*w});if(w<.7)v.sample('slash',{g:.22,rate:1.25});if(head)v.tone({f:1300,t:.12,g:.2})},
 shieldUp(v){v.thump(.5,150,.13).tone({type:'triangle',f:210,f2:640,t:.17,g:.34,a:.02}).tone({f:420,f2:1280,t:.19,g:.17,a:.03}).noise({f:1300,f2:5200,q:1.2,t:.17,g:.2,a:.06}).tone({f:1280,t:.3,g:.08,delay:.16})},
 shieldDown(v){v.tone({type:'triangle',f:600,f2:190,t:.16,g:.2,a:.01}).noise({f:3600,f2:800,t:.13,g:.13,a:.02})},
 /** A shot rings off the shield like a big glass bell. n climbs with every block in a row. */
 block(v,{n=0,k=.5}={}){const f=587*2**(PENTA[Math.min(n,8)]/12);v.noise({type:'highpass',f:4200,t:.02,g:.6}).sample('block',{g:.55}).thump(.45+.4*k,165,.12).tone({f,t:.55,g:.34}).tone({f:f*2.01,t:.42,g:.22}).tone({f:f*2.98,t:.26,g:.15}).tone({f:f*5.1,t:.1,g:.1})},
 /** A raised blade or a parry: steel on steel. */
 clang(v,{k=.5}={}){v.noise({type:'highpass',f:3600,t:.025,g:.6}).thump(.4+.3*k,190,.09).tone({f:731,t:.2,g:.26}).tone({f:1187,t:.26,g:.24}).tone({f:1949,t:.22,g:.16}).tone({f:3307,t:.12,g:.1}).tone({type:'square',f:365,f2:300,t:.03,g:.16,lp:2200})},
 /** Off a wall and into somebody: a billiard click for every wall, then a glint. */
 bank(v,{n=1}={}){let d=0;for(let i=0;i<Math.min(n,3);i++){v.noise({f:2900,q:3,t:.012,g:.5,delay:d}).tone({type:'triangle',f:1560*1.19**i,f2:1480*1.19**i,t:.04,g:.42,delay:d});d+=.062}v.tone({f:2637,t:.26,g:.26,delay:d}).tone({f:3951,t:.2,g:.14,delay:d+.045})},
 /** The gun or the hand is not ready: a rubber button that does not go down. Nothing like the empty click. */
 early(v){v.tone({f:235,f2:150,t:.05,g:.5}).noise({type:'lowpass',f:950,t:.022,g:.42}).tone({type:'triangle',f:480,f2:390,t:.028,g:.16,delay:.006})},
 /** Goo lands on a body: a wet slap and two bubbles. */
 slap(v){v.noise({type:'lowpass',f:2600,f2:300,t:.11,g:.9}).thump(.6,175,.1).tone({f:210,f2:640,t:.075,g:.42,delay:.035}).tone({f:300,f2:860,t:.06,g:.26,delay:.095})},
 /** The fuse of a goo bomb, t seconds long: beeps that hurry and climb, the last one just before the bang. */
 fuse(v,{t=.9}={}){const n=clamp(Math.round(t*6.7),4,14),g=[];let sum=0;for(let i=1;i<n;i++)sum+=g[i]=.8**i;for(let i=0,d=.05;i<n;i++){d+=i?g[i]*Math.max(.1,t-.13)/sum:0;const f=700*(1500/700)**(i/(n-1));v.tone({type:'square',f,t:.045,g:.3+.02*i,delay:d,lp:4200}).tone({f:f*2,t:.04,g:.2,delay:d})}},
 /** Something that blows up is on its way to you and arrives in t seconds: it swells until it is there. All of it below 2 kHz, so it also reaches you from behind. el: rocket | ball | fire | void */
 comes(v,{t=.6,el='rocket'}={}){const a=t*.86;
  if(el==='rocket')v.noise({type:'lowpass',f:480,f2:1700,t,g:1,a}).noise({f:900,f2:1500,q:2.4,t,g:.5,a}).tone({type:'sawtooth',f:128,f2:196,t,g:.26,a,lp:1100,fm:{f:33,d:14}});
  else if(el==='fire')v.noise({type:'lowpass',f:420,f2:1500,t,g:.95,a}).noise({f:1400,q:3,t:t*.98,g:.4,a}).tone({type:'triangle',f:225,f2:150,t,g:.42,a,fm:{f:21,d:34}});
  else if(el==='void')v.tone({f:82,f2:165,t,g:.3,a,fm:{f:13,d:22}}).tone({type:'triangle',f:260,f2:540,t,g:.4,a,fm:{f:19,d:40}}).noise({f:500,f2:1100,q:2,t,g:.35,a});
  else v.tone({f:1250,f2:560,t,g:.42,a:t*.7,fm:{f:9,d:16}}).noise({f:480,f2:1150,q:1.3,t,g:.8,a}).tone({type:'triangle',f:120,f2:84,t,g:.3,a})},
 /** Frost Guard: ice runs outward over the floor. */
 guardIce(v){for(let i=0;i<8;i++)v.noise({type:'highpass',f:rand(3000,5200),t:.014,g:.34-.02*i,delay:.02+i*.031});v.noise({type:'highpass',f:4200,t:.25,g:.12,a:.04}).tone({f:2350,f2:3100,t:.24,g:.12,delay:.03}).sample('glass',{g:.4,rate:1.5,delay:.05})},
 /** Vacuum Guard: a breath in, down to the bottom. */
 guardPull(v){v.noise({f:900,f2:120,q:1.6,t:.42,g:.95,a:.05}).tone({f:620,f2:85,t:.42,g:.3,a:.04,fm:{f:19,d:45}}).thump(.6,95,.16,.36)},
 /** Radiant Guard: five corks in a circle. */
 guardBurst(v){for(let i=0;i<5;i++)v.tone({f:330+70*i,f2:760+150*i,t:.045,g:.62,delay:i*.045}).noise({f:1900+260*i,t:.016,g:.6,delay:i*.045})},
 /** Empower: the next shot fills up and stays there, humming. */
 guardStar(v){v.tone({type:'sawtooth',f:110,f2:330,t:.42,g:.24,a:.08,lp:1300}).tone({f:440,f2:1320,t:.42,g:.16,a:.1}).tone({f:1760,t:.4,g:.13,delay:.36,a:.01}).tone({f:2637,t:.3,g:.07,delay:.38,a:.01})},
 /** One toy freezes stiff: one tick of ice. */
 frozen(v){const f=rand(2300,3000);v.noise({type:'highpass',f:4200,t:.018,g:.5}).tone({f,t:.09,g:.3}).tone({f:f*1.51,t:.06,g:.16}).tone({type:'triangle',f:520,f2:330,t:.04,g:.3})},
 /** Fire meets ice. */
 steam(v){v.noise({f:3200,f2:5200,q:.6,t:.6,g:.4,a:.015}).noise({f:1300,f2:2600,q:.8,t:.42,g:.42,a:.01}).thump(.45,150,.12);for(let i=0;i<4;i++)v.tone({f:rand(260,420),f2:rand(620,900),t:.045,g:.16,delay:.06+i*.07})},
 /** Back in the world: the capsule lands, the air goes out. */
 arrive(v){v.tone({f:310,f2:165,t:.07,g:.6}).noise({type:'lowpass',f:1200,t:.045,g:.6}).tone({type:'triangle',f:560,f2:450,t:.05,g:.24,delay:.008}).noise({f:480,f2:2700,q:.9,t:.27,g:.42,delay:.05,a:.12}).tone({f:330,f2:660,t:.22,g:.16,delay:.06,a:.07})},
 /** The gun comes up to the eye: a sleeve and a small click. */
 aim(v){v.noise({f:620,f2:1150,q:.8,t:.1,g:.4,a:.03}).noise({f:3500,q:5,t:.012,g:.42,delay:.07}).tone({type:'triangle',f:1150,t:.018,g:.1,delay:.07})},
 /** A shot from far away. The crack is lost on the way, the body arrives: bark, thump and a roll that grows with the gun. T = seconds between its shots. */
 far(v,{w=.6,T=.3,staff}={}){const k=clamp(T*3,.55,1);if(staff)v.tone({f:lerp(520,330,w),f2:120,t:.28*k,g:.55,fm:{f:23,d:30}});v.thump(.62,lerp(125,75,clamp(w,0,1)),(.2+.2*w)*k).noise({f:610,f2:380,q:.9,t:(.11+.08*w)*k,g:2.1}).noise({type:'lowpass',f:900,f2:170,t:(.25+.35*w)*k,g:.75,a:.004})},
 /** Fresh from the capsule and untouchable: a dull rubber knock that says "that did nothing". */
 dud(v){v.tone({f:260,f2:165,t:.07,g:.5}).noise({type:'lowpass',f:700,t:.03,g:.45})},
 /** Shield shockwave: air, not fire. */
 wave(v){v.tone({f:62,f2:190,t:.07,g:.5}).thump(1,120,.32,.05).noise({f:420,f2:1900,q:.8,t:.26,g:.5,delay:.03,a:.03}).tone({type:'triangle',f:330,f2:150,t:.28,g:.2,delay:.04})},
 /** Extra body under an overcharged or empowered shot. */
 charged(v){v.tone({type:'sawtooth',f:190,f2:48,t:.24,g:.4,drive:.3,lp:1500}).tone({f:1480,f2:740,t:.2,g:.14}).thump(.6,95,.24)},
 /** The last knockout of a match, in slow motion: the floor drops away. The drum on top of it is say.final (sfx/ui.js). */
 final(v){v.tone({f:74,f2:27,t:1.4,g:.42,drive:.2,delay:.08,a:.05}).noise({type:'lowpass',f:2600,f2:90,t:1.3,g:.6,a:.004}).noise({f:300,f2:1600,q:1.6,t:.9,g:.14,delay:.35,a:.7})},
 shatter(v,{k=1}={}){v.noise({type:'highpass',f:3000,t:.05,g:.6*k}).thump(.6*k,170,.13).sample('glass',{g:.9*k,rate:.85}).sample('glass',{g:.6*k,rate:1.15,delay:.045});let d=.06;for(let i=0;i<7;i++){v.tone({f:rand(2000,4600),t:rand(.04,.11),g:.13*k*(1-i/9),delay:d});d+=rand(.025,.075)}},
 bubble(v){v.tone({f:380,f2:1500,t:.05,g:.6}).noise({f:2600,t:.02,g:.4}).tone({f:1500,f2:1900,t:.13,g:.14,delay:.035}).noise({type:'lowpass',f:1600,f2:500,t:.12,g:.2,delay:.02})},
 ignite(v){v.noise({type:'lowpass',f:380,f2:2400,t:.2,g:.6,a:.07}).noise({f:900,f2:380,t:.4,g:.3,delay:.13,a:.05}).thump(.4,110,.16,.04)},
 sizzle(v){v.noise({f:rand(1500,2200),f2:900,q:.7,t:.13,g:.26,a:.015});for(let i=0;i<3;i++)v.noise({f:rand(1800,3800),q:4,t:.008,g:.32,delay:rand(.13)})},
 poison(v){v.tone({f:rand(190,260),f2:rand(480,640),t:.07,g:.26}).tone({f:rand(260,340),f2:rand(640,820),t:.05,g:.16,delay:rand(.06,.11)})},
 /** Ice creeps over a body: crackle that speeds up, then sets. */
 freeze(v){let d=0;for(let i=0;i<8;i++){v.noise({f:rand(2400,4800),q:5,t:.012,g:.22+.03*i,delay:d}).tone({f:rand(1900,3400),t:.03,g:.05,delay:d});d+=.05*.84**i}v.tone({f:2350,f2:2500,t:.4,g:.1,delay:d,a:.01}).tone({f:1175,t:.3,g:.12,delay:d}).sample('glass',{g:.35,rate:1.4,delay:d}).thump(.35,190,.1,d)},
 whizz(v){v.noise({f:2600,f2:700,q:3.5,t:.14,g:.8,a:.03}).tone({type:'triangle',f:1500,f2:620,t:.12,g:.1,a:.03})},
 bounce(v,{k=.5}={}){const f=rand(230,290)*(1.3-.4*k);v.tone({f:f*.8,f2:f*1.7,t:.09,g:.5}).noise({type:'lowpass',f:1500,t:.022,g:.5}).thump(.25+.3*k,170,.08)}};
const KIND={stone:'stone',brick:'stone',concrete:'stone',cobble:'stone',asphalt:'stone',plaster:'chalk',marble:'tile',tiles:'tile',rooftile:'tile',planks:'wood',woodboard:'wood',wood:'wood',metalpanel:'metal',grate:'metal',hazard:'metal',metal:'metal',
 grass:'soil',dirt:'soil',sand:'sand',snow:'sand',carpet:'cloth',fabric:'cloth',rubber:'rubber',plastic:'plastic',ice:'ice',glass:'ice'};
const TRIM={stone:1.15,wood:.75,metal:.72,soil:.85,cloth:.75,rubber:.8,chalk:1.4,plastic:1.25},SOFT={wood:1,soil:1,sand:1,cloth:1,rubber:1};      // measured: carpet and metal were 6 dB over plaster. Only soft things thud
export const IMPACT={
 stone:(v,g,r)=>v.noise({f:2700*r,q:1,t:.034,g:1.1*g}).tone({type:'triangle',f:820*r,f2:300,t:.035,g:.4*g}).sample('crumble',{g:.2*g,rate:1.5*r,lp:3200}),
 chalk:(v,g,r)=>v.noise({type:'lowpass',f:2100*r,f2:500,t:.055,g:.75*g}).tone({type:'triangle',f:430*r,f2:210,t:.045,g:.35*g}).noise({type:'highpass',f:3500,t:.12,g:.06*g,delay:.02,a:.02}),
 tile:(v,g,r)=>v.noise({type:'highpass',f:3000,t:.02,g:.5*g}).tone({f:1750*r,t:.07,g:.3*g}).tone({f:2870*r,t:.04,g:.16*g}).tone({type:'triangle',f:620*r,f2:320,t:.04,g:.3*g}),
 wood:(v,g,r)=>v.noise({f:1300*r,t:.02,g:.5*g}).tone({type:'triangle',f:410*r,f2:290*r,t:.07,g:.5*g}).tone({f:690*r,t:.045,g:.25*g}).sample('wood',{g:.45*g,rate:1.35*r}),
 metal:(v,g,r)=>v.noise({type:'highpass',f:3800,t:.015,g:.5*g}).tone({f:617*r,t:.3,g:.24*g}).tone({f:1021*r,t:.24,g:.2*g}).tone({f:1693*r,t:.17,g:.14*g}).tone({f:2911*r,t:.09,g:.08*g}).tone({type:'triangle',f:240*r,f2:170,t:.06,g:.35*g}),
 soil:(v,g,r)=>v.noise({type:'lowpass',f:1150*r,f2:240,t:.075,g:.9*g}).tone({f:190*r,f2:80,t:.08,g:.5*g}).noise({f:2600*r,q:.6,t:.09,g:.12*g,delay:.025,a:.02}),
 sand:(v,g,r)=>v.noise({type:'lowpass',f:2300*r,f2:420,t:.1,g:.6*g,a:.004}).tone({f:150*r,f2:75,t:.07,g:.4*g}).noise({type:'highpass',f:3600,t:.12,g:.09*g,delay:.02,a:.03}),
 cloth:(v,g,r)=>v.noise({type:'lowpass',f:640*r,f2:200,t:.08,g:1*g}).tone({f:165*r,f2:85,t:.09,g:.55*g}),
 rubber:(v,g,r)=>v.tone({f:205*r,f2:330*r,t:.09,g:.6*g}).noise({type:'lowpass',f:900,t:.03,g:.6*g}).tone({f:410*r,f2:300*r,t:.05,g:.15*g}),
 plastic:(v,g,r)=>v.noise({f:1700*r,t:.018,g:.55*g}).tone({type:'triangle',f:520*r,f2:380*r,t:.06,g:.45*g}).tone({f:1180*r,t:.035,g:.2*g}),
 ice:(v,g,r)=>v.noise({type:'highpass',f:4000,t:.018,g:.45*g}).tone({f:2050*r,t:.12,g:.2*g}).tone({f:3260*r,t:.08,g:.13*g}).sample('glass',{g:.32*g,rate:1.4*r}).tone({type:'triangle',f:480*r,f2:260,t:.04,g:.3*g})};
for(const n in S)defSound('combat_'+n,S[n],{min:.03});      // others may use them: play('combat_shatter',{pos})
// ---------------------------------------------------------------- what is this wall made of?
// The level is scanned once: every triangle of a named surface drops samples into a 1 m grid, one slot per facing.
let grid=new Map();const face=(x,y,z)=>{const a=Math.abs(x),b=Math.abs(y),c=Math.abs(z);return b>=a&&b>=c?(y>0?0:1):a>=c?(x>0?2:3):(z>0?4:5)};
const key=(x,y,z,f)=>(((Math.floor(x)+512)*1024+Math.floor(z)+512)*256+Math.floor(y)+64)*6+f;
const matName=m=>m?.name?.startsWith('surf_')?m.name.slice(5):m?.transparent?'glass':m?.metalness>.5?'metal':m?.emissiveIntensity>1.5?'glass':m?.clearcoat>0?'plastic':m?.roughness>.75?'plaster':'plastic';
function scan(level){grid=new Map();const jobs=[];level?.root?.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!/crowd/i.test(o.name)&&o.geometry?.attributes.position?.array instanceof Float32Array)jobs.push([o.geometry.index?o.geometry.toNonIndexed():o.geometry,o.matrixWorld.elements.slice(),matName(o.material)])});
 const mine=grid;let i=0,at=0;const work=()=>{const t=performance.now();                      // 4 ms slices, so loading never stutters
  while(i<jobs.length&&mine===grid){const[g,m,name]=jobs[i],p=g.attributes.position.array,X=k=>m[0]*p[k]+m[4]*p[k+1]+m[8]*p[k+2]+m[12],Y=k=>m[1]*p[k]+m[5]*p[k+1]+m[9]*p[k+2]+m[13],Z=k=>m[2]*p[k]+m[6]*p[k+1]+m[10]*p[k+2]+m[14];
   for(;at+8<p.length;at+=9){const ax=X(at),ay=Y(at),az=Z(at),ux=X(at+3)-ax,uy=Y(at+3)-ay,uz=Z(at+3)-az,wx=X(at+6)-ax,wy=Y(at+6)-ay,wz=Z(at+6)-az;let nx=uy*wz-uz*wy,ny=uz*wx-ux*wz,nz=ux*wy-uy*wx;const A=Math.hypot(nx,ny,nz);if(A<.004)continue;nx/=A;ny/=A;nz/=A;
    const f=face(nx,ny,nz),n=clamp(Math.ceil(Math.max(Math.hypot(ux,uy,uz),Math.hypot(wx,wy,wz),Math.hypot(ux-wx,uy-wy,uz-wz))/.7),1,120);
    for(let a=0;a<n;a++)for(let b=0;b<n-a;b++){const s=(a+.33)/n,q=(b+.33)/n,K=key(ax+ux*s+wx*q-nx*.12,ay+uy*s+wy*q-ny*.12,az+uz*s+wz*q-nz*.12,f);if(A>.5||!mine.has(K))mine.set(K,name)}
    if((at/9&255)===0&&performance.now()-t>4){at+=9;setTimeout(work,8);return}}
   i++;at=0}};work()}
/** Surface name ('stone','planks','grass',…, 'metal','plastic','glass') at a hit point, or null when unknown. Cheap: call it per impact. */
export function surfaceAt(p,n){if(!p)return null;const x=n?.x||0,y=n?n.y:1,z=n?.z||0,f=face(x,y,z);
 for(const[a,b,c]of NEAR){const m=grid.get(key(p.x-x*.12+a,p.y-y*.12+b,p.z-z*.12+c,f));if(m)return m}return null}
const NEAR=[[0,0,0],[.5,0,0],[-.5,0,0],[0,0,.5],[0,0,-.5],[0,.6,0],[0,-.6,0]];
bus.on('levelready',e=>scan(e.level));
// ---------------------------------------------------------------- listeners
const who=a=>a?seatOf(a)||(a===G.me?G.seat||{i:0}:null):null,weight=d=>HEAVY[d?.cls]??.5,isTick=k=>/burn|fire|frost|poison|tick|dot/.test(k||'');
/** What each person's ears remember: reload whoosh, the gun's answer, hit streak, shield streak, motor. */
const mem=[],of=s=>mem[s.i]||={toss:null,mech:null,last:0,run:0,ring:0,ringT:0,motor:null},quiet=m=>{hush(m.toss);hush(m.mech);m.toss=m.mech=null};
const chest=a=>({x:a.pos.x,y:a.pos.y+(a.height||1.6)*.6,z:a.pos.z});
// One frame can bring eight pellets: gather them and play one sound with their total, right after the simulation step.
let q=null;const later=()=>q||(queueMicrotask(flush),q={hits:new Map(),imp:new Map(),hurt:new Map()});
function flush(){const b=q;q=null;for(const[s,m]of b.hits){let best=null;for(const h of m.values())if(!best||h.killed>best.killed||(h.killed===best.killed&&h.dmg>best.dmg))best=h;confirm(s,best)}
 for(const i of b.imp.values())impact(i);
 for(const[s,h]of b.hurt)if(h.dmg>.5)go('me',S.hurt,{seat:s,arg:{dmg:h.dmg},pos:h.from,fall:.02,vol:.95,p:rand(.95,1.05),must:1,life:.7,gap:['hurt'+s.i,.05]})}
function confirm(s,{v,dmg,head,killed,bank}){const t=now(),u=of(s);u.run=t-u.last<.45?Math.min(u.run+.34,3):0;u.last=t;if(!mix())return;if(bank)go('conf',S.bank,{seat:s,arg:{n:bank},vol:.62,must:1,life:.7,delay:killed?.15:.06,gap:['bank'+s.i,.12]});                       // m: do not hollow out your own rocket's blast
 if(killed){carve(t-boomT<.15?.35:1);go('conf',S.kill,{seat:s,arg:{head},vol:.8,must:1,life:.7});return}
 const m=t-boomT<.15?.3:1,low=v?1-clamp(v.hp/(v.maxHp||100),0,1):0,n=clamp(dmg/12,0,6)+low*2.2+u.run;                                      // harder hits, weaker targets and streaks all climb
 carve((head?1:.75)*m);go('conf',S.hit,{seat:s,arg:{n,head,k:clamp(dmg/70,0,1)},vol:head?.82:.74,p:rand(.992,1.008),must:1,life:.5,gap:['hit'+s.i,.028]})}
function impact({e,n}){const own=!!who(e.a),d=e.def,x=ear(e.pos);if(!own&&x.d>28)return;if(d?.proj?.explode&&!e.melee)return;                       // blasts speak for themselves
 const k=clamp(((d?.damage||20)*Math.sqrt(n))/75,.12,1);const shot=own&&!e.melee,at=own?0:x.d;     // your bullet's answer lands just after the bang, not under it; a stranger's that hits beside your head is a warning
 go('world',S.impact,{pos:e.pos,arg:{mat:e.mat||e.surface||surfaceAt(e.pos,e.normal)||'stone',k},vol:shot?1.9:own?1.05:at<4?.85:.5,fall:shot?.03:.11,delay:shot?.05+Math.min(x.d/340,.08):0,layers:own||at<4?9:3,p:rand(.94,1.06),life:.7,gap:own?['imp',.04]:['impO',.08]})}
/** Volume per gun, from rendering all 28 and measuring them: light and fast ones were lost, the ship's cannon drowned everything. Measured again with the slower rates of 1.3. */
const LEVEL={PirateCannon:.74,Cluster:.9,Magnum:1.02,Longshot:1.02,Flamethrower:.8,GumballCannon:.95,RocketLauncher:1.12,BananaBlaster:1.05,PopcornSMG:1.75,Zapper:1.45,ThrowingKnives:1.95,Twins:1.3,Tripler:1.4,Minigun:1.5,AssaultRifle:1.4,StormStaff:2.2,FrostStaff:1.65,WarHammer:1.6,Spear:1.6,LaserKatana:1.5};
// ---- What a gun does while you wait. T = seconds until it can fire again, w = weight. Every time below is a share of T, so upgrades that speed a gun up speed its hands up too.
// The last click always falls at .88 T: after a few shots your finger knows it, and the wait has a rhythm instead of a hole.
const clack=(v,d,f=1,g=1)=>v.noise({f:2500*f,q:2.4,t:.028,g:.4*g,delay:d}).tone({type:'square',f:290*f,f2:150*f,t:.045,g:.17*g,delay:d,lp:1700}).thump(.3*g,185*f,.07,d);      // two steel parts meet
const tick=(v,d,f=1,g=1)=>v.noise({f:3300*f,q:5,t:.014,g:.34*g,delay:d}).tone({type:'triangle',f:1350*f,f2:980*f,t:.024,g:.11*g,delay:d});                                 // a small spring or pawl
const slide=(v,d,t,f=1,g=1)=>v.noise({f:760*f,f2:1700*f,q:1.8,t,g:.17*g,delay:d,a:t*.4});                                                                                  // metal over metal
const shell=(v,d,f=1)=>{let t=d;for(let i=0;i<3;i++){v.tone({f:(2150+i*170)*f,t:.05,g:.075-.02*i,delay:t}).noise({f:3000*f,q:3,t:.01,g:.12-.03*i,delay:t});t+=.085-.022*i}};   // an empty case skips over the floor
const BREATH={
 /** Six-shooter: the cylinder walks one chamber on, the hammer comes back in two clicks. */
 cylinder(v,T){for(let i=0;i<3;i++)tick(v,T*(.5+i*.07),.8+.07*i,.75);tick(v,T*.76,.7,1);clack(v,T*.88,1.15,.7)},
 /** Pump gun: its own pump is in its shot; this is the case on the floor and the lock dropping in. */
 pump(v,T){shell(v,T*.62,.62);clack(v,T*.88,.8,.75)},
 /** Bolt rifle: brass far away on stone, the barrel ticks as it cools, the bolt handle locks. */
 bolt(v,T){shell(v,T*.6);tick(v,T*.72,1.5,.35);tick(v,T*.79,1.42,.25);clack(v,T*.88,.72,.95)},
 /** Launchers and cannons: something heavy rolls into the breech and a big latch shuts. */
 breech(v,T,w){slide(v,T*.52,T*.16,.55,1.5);v.thump(.42*w,118,.13,T*.68).noise({type:'lowpass',f:900,f2:260,t:.09,g:.34,delay:T*.68});tick(v,T*.79,.7,.7);clack(v,T*.88,.62,1.1)},
 /** Drums of jars and gumballs: a ratchet that slows down and a soft wooden stop. */
 drum(v,T){for(let i=0;i<5;i++)tick(v,T*(.5+.3*(i/5)**1.35),.62+.03*i,.6);v.tone({type:'triangle',f:330,f2:250,t:.07,g:.24,delay:T*.88}).noise({f:1300,q:1.6,t:.025,g:.32,delay:T*.88}).thump(.32,150,.08,T*.88)},
 /** Staffs: the stone breathes in, two glass notes rise with it, a small bell says ready. */
 gem(v,T,w,f=1){v.noise({f:380*f,f2:1900*f,q:1.6,t:T*.5,g:.15,delay:T*.36,a:T*.42}).tone({f:392*f,f2:523*f,t:T*.46,g:.06,delay:T*.38,a:T*.3}).tone({f:588*f,f2:784*f,t:T*.42,g:.04,delay:T*.42,a:T*.3}).tone({f:1046*f,t:.3,g:.13,delay:T*.88}).tone({f:1046*2.76*f,t:.09,g:.05,delay:T*.88}).noise({f:3400*f,q:3,t:.014,g:.2,delay:T*.88})},
 /** Little toy guns: a spring runs home. */
 spring(v,T){tick(v,T*.62,1.15,.7);tick(v,T*.86,.88,.95)},
 /** Blades and hammers come back to the shoulder: cloth, a hand closing on the grip. w = weight. */
 grip(v,T,w){v.noise({f:900,f2:430,q:1,t:.13,g:.2*w+.05,delay:T*.64,a:.05}).thump(.2+.34*w,lerp(190,115,clamp(w,0,1)),.08,T*.86).noise({f:1200,q:1.4,t:.022,g:.24,delay:T*.86})}};
/** Who answers how. Not listed = by class. Colour of a gem: fire low, ice high. */
const ANSWER={Magnum:'cylinder',PumpShotgun:'pump',Longshot:'bolt',GumballCannon:'drum',Sticky:'drum',Cluster:'drum',Ripper:'drum',Vortex:'gem'},BYCLASS={pistol:'spring',sniper:'bolt',shotgun:'pump',heavy:'breech',staff:'gem',melee:'grip',rifle:'spring',thrown:'grip'},GEM={FlameStaff:.75,FrostStaff:1.5,StormStaff:1.12,Vortex:.5};
/** The long end of a slow shot: the bang rolls away and the ground keeps humming. Grows with the wait, so 60 a minute sounds twice as big as 300. */
function tail(v,T,w){const t=clamp(T*.95,.2,1.15),g=clamp(T,.2,1)*(.45+.55*w);v.noise({type:'lowpass',f:1150,f2:110,t,g:.4*g,delay:.045,a:.03}).tone({f:lerp(96,58,clamp(w,0,1)),f2:33,t:t*.8,g:.42*g,delay:.03,a:.02})}
const fired=new WeakMap(),foe=new WeakMap();                     // foe: when this one last hurt somebody here
/** The magazine tells you it is nearly empty: a dry tick on each of the last rounds (five of fifteen or more, a third of a small one), one step higher every time; the last one also shuts with a clack. */
function ebb(v,i,last){const f=1500+180*i;v.tone({type:'triangle',f,t:.034,g:.34}).tone({f:f*2,t:.022,g:.12}).noise({f:3400,q:4,t:.013,g:.5});if(last)clack(v,.045,1.25,1.5)}
/** Is this shot meant for somebody here? It passes within arm's reach of their head, or the shooter hurt one of us in the last three seconds. The most important threat is the loudest. */
function threat(a,p,dir){const hurt=now()-(foe.get(a)??-9)<3;for(let i=0;i<people();i++){const c=earAt(i),me=c.seat?.actor;if(me&&(!me.alive||me.side&&me.side===a.side))continue;if(hurt)return true;if(!dir)continue;
  const X=c.x-p.x,Y=c.y-p.y,Z=c.z-p.z,k=X*dir.x+Y*dir.y+Z*dir.z;if(k>0&&X*X+Y*Y+Z*Z-k*k<(1.4+.03*k)**2)return true}return false}
function gun(e,vol=1){const d=e.def,a=e.a;if(!d?.fire||!a)return;const s=who(a),t=now();if(t-(fired.get(a)||-9)<(s?.03:.075))return;fired.set(a,t);const w=weight(d),T=clamp(a.stats?.interval||60/(d.rpm||300),.03,2),n=people();const lv=LEVEL[d.id]||1,big=/heavy|shotgun|sniper/.test(d.cls);
 if(s){const m=of(s);quiet(m);if(e.last||e.empower)go('own',S.charged,{seat:s,vol:.75,must:1,life:.6});
  const door=d.cls==='melee'?'own':big?'big':'gun',mag=Math.round(a.stats?.mag||0),n5=Math.min(5,mag/3|0),left=a.weapon?.ammo;
  go(door,d.fire,{seat:s,vol:vol*lv,p:rand(.975,1.025),send:.05+.16*w+(T>.3?.06:0),must:1,life:n>2&&T<.2?.7:1.8,layers:n>2&&T<.15?6:99});
  if(left<n5&&d.cls!=='melee'&&!(G.mode==='practice'&&a.isMe))go('own',v=>ebb(v,n5-1-left,left<=0),{seat:s,vol:1.45,must:1,life:.4,delay:.012});
  if(T>.3&&d.cls!=='melee')go(door,tail,{seat:s,arg:T,x:w,vol:.8,send:.18,must:n<4,life:T+.6});
  if(T>.19)m.mech=go('own',BREATH[ANSWER[d.id]||BYCLASS[d.cls]||'spring'],{seat:s,arg:T,x:w,y:GEM[d.id],vol:1.05,must:1,life:T+.6});return}
 const p=e.muzzle||e.pos||a.pos,x=ear(p);const hot=threat(a,p,e.dir),near=x.d<14,far=x.d>=32;if(x.d>(hot?120:80)||far&&d.cls==='melee'||!near&&live>(hot?42:30))return;vol*=hot?1.3:.82;     // in a crowd the near guns win, and the one that aims at you
 if(far){go('gunW',S.far,{pos:p,arg:{w,T,staff:d.cls==='staff'},vol:vol*lerp(1.05,1.4,w),p:rand(.94,1.06),send:.35,life:1.6,delay:Math.min(x.d/340,.2)});return}
 go(d.cls==='melee'?'world':'gunW',d.fire,{pos:p,vol:.7*vol*lv,p:rand(.95,1.05),layers:near?6:4,send:near?0:.12+.1*w,life:1.4,delay:Math.min(x.d/340,.12)});
 if(T>.45&&x.d<9&&d.cls!=='melee')go('world',BREATH[ANSWER[d.id]||BYCLASS[d.cls]||'spring'],{pos:p,arg:T,x:w,y:GEM[d.id],vol:.6,layers:9,life:T+.5})}     // close by you hear a rival's hands too: now it's your turn
bus.on('shot',e=>gun(e));
bus.on('swing',e=>{const d=e.def,s=who(e.a),own=!!s,w=d?.cls==='melee'?weight(d)+(d.melee?.style==='slam'?.4:0):.3;if(own)quiet(of(s));if(d?.cls==='melee')gun(e,.9);
 go(own?'own':'world',S.swing,{seat:s,pos:own?null:e.a&&chest(e.a),arg:{w:clamp(w,0,1),style:d?.melee?.style},vol:own?.75:.5,p:rand(.94,1.06),life:.6,must:own})});
bus.on('hit',e=>{const s=e.a!==e.v?who(e.a):null,vs=who(e.v),own=!!s,b=later();
 if(isTick(e.kind)){if(!e.killed){const near=e.v?.pos&&(vs?null:chest(e.v)),frost=/frost/.test(e.kind);if(!frost)go(vs?'me':'world',/poison/.test(e.kind)?S.poison:S.sizzle,{seat:vs,pos:near,vol:.7,life:.5,gap:['dot'+(e.v?.id||''),.16]});return}}
 if(own){let m=b.hits.get(s);if(!m)b.hits.set(s,m=new Map());const h=m.get(e.v)||{v:e.v,dmg:0,head:false,killed:false};h.dmg+=e.dmg||0;h.head||=!!e.head;h.killed||=!!e.killed;h.bank=Math.max(h.bank||0,e.bank||0);m.set(e.v,h)}
 if(e.melee||e.kind==='melee'){const w=e.def?.cls==='melee'?weight(e.def)+(e.def.melee?.style==='slam'?.4:0):.3;go(own?'own':'world',S.thwack,{seat:s,pos:own?null:e.pos,arg:{w:clamp(w,0,1),head:e.head},vol:own?.95:.7,send:.1,must:own,life:.7,gap:own?['thw'+s.i,.04]:null})}
 if(vs){if(e.a&&!s)foe.set(e.a,now());const h=b.hurt.get(vs)||{dmg:0,from:null};h.dmg+=e.dmg||0;h.from=side(e,vs);b.hurt.set(vs,h)}});
/** Where the pain came from, moved to arm's length so the pan is clear however far the shooter is. */
function side(e,vs){const v=e.v,s=e.a&&e.a!==v&&e.kind!=='explode'?e.a.pos:null,x=s?s.x-v.pos.x:-(e.dir?.x||0),z=s?s.z-v.pos.z:-(e.dir?.z||0),l=Math.hypot(x,z),c=vs.camera?.position||v.pos;return l<.05?null:{x:c.x+x/l*2,y:c.y,z:c.z+z/l*2}}
bus.on('ko',e=>{const p=e.pos||(e.v&&chest(e.v)),s=e.a!==e.v?who(e.a):null,vs=who(e.v),own=!!s,frozen=e.v?.status?.frost>.3,alone=people()<2;
 if(vs){if(alone)muffled=false;quiet(of(vs));go('me',S.death,{seat:vs,vol:.95,must:1,life:1.4});duck(alone?.35:.7,alone?.7:.4);return}
 go(own?'own':'world',S.ko,{seat:s,pos:own?null:p,arg:{big:own?1:.8},vol:own?.85:.75,delay:own?.012:0,p:rand(.94,1.07),send:.2,must:own,life:1.1});if(own)duck(alone?.6:.8,.25);
 if(frozen)go('world',S.shatter,{pos:p,vol:.8,life:.9})});
bus.on('explode',e=>{const r=e.r||3,x=ear(e.pos),near=clamp(1-x.d/28,0,1),P=e.def?.proj||{},el=P.pull?'void':P.frost?'frost':P.burn||P.kind==='flame'?'fire':P.sticky?'goo':null;if(!mix())return;if(e.wave){go('world',S.wave,{pos:e.pos,fall:.05,vol:.9,send:.2,life:1.2,must:1,gap:['wave',.05]});return}if(r>2&&x.d<30)boomT=now();
 const v=go('world',S.boom,{pos:e.pos,arg:{r,near,el},fall:.055/clamp(r/4,.6,1.8),vol:clamp(.62+r*.07,.65,1.15),p:rand(.93,1.07),send:.22+.05*r*(1-near*.5),must:r>2.5,life:2.8,delay:Math.min(x.d/340,.16),gap:['boom'+(r>2.5?'':'s'),r>2.5?.035:.06]});
 if(v&&r>2.5&&x.d<r*2.2){const k=clamp(1-x.d/(r*2.2),0,1);duck(1-.65*k,.35);if(k>.35)shock(k*clamp(r/6,.3,1))}});
bus.on('impact',e=>{if(!e.pos)return;const m=later().imp,i=m.get(e.a);if(i)i.n++;else m.set(e.a,{e,n:1})});
bus.on('bounce',e=>{if(e.pos&&ear(e.pos).d<30)go('world',S.bounce,{pos:e.pos,arg:{k:clamp((e.def?.damage||20)/80,0,1)},vol:.75,p:rand(.95,1.06)*1.12**clamp((e.n||1)-1,0,5),life:.5,gap:['bnc',.045]})});
// a shot that passes close to somebody's head (not the shooter's own)
bus.on('tracer',e=>{if(!e.from||!e.to||e.chain)return;const f=e.from,x=e.to.x-f.x,y=e.to.y-f.y,z=e.to.z-f.z,L=x*x+y*y+z*z;if(!L)return;let best=2.2,bp=null;
 for(let i=0;i<people();i++){const c=earAt(i);if(c.seat?c.seat.actor===e.a:who(e.a))continue;const t=((c.x-f.x)*x+(c.y-f.y)*y+(c.z-f.z)*z)/L;if(t<=.05||t>=.98)continue;const px=f.x+x*t,py=f.y+y*t,pz=f.z+z*t,d=Math.hypot(px-c.x,py-c.y,pz-c.z);if(d<best){best=d;bp={x:px,y:py,z:pz}}}
 if(bp)go('world',S.whizz,{pos:bp,vol:.8,p:rand(.85,1.2),life:.4,gap:['whz',.09]})});
bus.on('reload',e=>{const d=e.a?.weapon?.def,t=e.time||d?.reload||1,w=weight(d),s=who(e.a);if(s){const m=of(s);quiet(m);m.toss=go('own',S.whoosh,{seat:s,arg:{t,w},vol:1.7,life:t+.4,must:1});if(d?.reloadSound)m.mech=go('own',d.reloadSound,{seat:s,vol:.8,life:t+1,must:1})}
 else if(e.a&&ear(e.a.pos).d<9)go('world',S.whoosh,{pos:chest(e.a),arg:{t,w},vol:.45,life:t+.4})});
bus.on('finalko',()=>{go('me',S.final,{vol:.75,send:.4,must:1,life:2.6});duck(.2,1.6)});
bus.on('reloaded',e=>{const w=weight(e.a?.weapon?.def),s=who(e.a);if(s){quiet(of(s));go('own',S.catch,{seat:s,arg:{w},vol:e.instant?.6:.85,must:1,life:.7})}else if(e.a&&ear(e.a.pos).d<9)go('world',S.catch,{pos:chest(e.a),arg:{w},vol:.5,layers:4,life:.7})});
bus.on('dry',e=>{const s=who(e.a);if(s)go('own',S.dry,{seat:s,vol:1.2,must:1,life:.3,gap:['dry'+s.i,.16]})});
bus.on('equip',e=>{const s=who(e.a);if(!s)return;quiet(of(s));if(G.phase==='play'||G.phase==='countdown')go('own',S.equip,{seat:s,arg:{cls:e.def?.cls,w:weight(e.def)},vol:.7,p:rand(.97,1.03),must:1,life:.8,gap:['eq'+s.i,.06]})});
const up=new Map(),CARDS=[['blockFrost','guardIce'],['blockPull','guardPull'],['blockBurst','guardBurst'],['blockEmpower','guardStar']];
bus.on('shield',e=>{const s=who(e.a),own=!!s,o={seat:s,pos:own?null:e.a&&chest(e.a),vol:own?.7:.5,p:e.echo?1.26:1,life:.8,must:own},b=own?'own':'world';if(e.on){up.set(e.a,1);const st=e.a?.stats,k=CARDS.filter(c=>st?.[c[0]]>0);go(b,S.shieldUp,k.length?{...o,vol:o.vol*.7}:o);for(const c of k)go(b,S[c[1]],{...o,vol:own?.8:.6,life:1.1})}else if(up.delete(e.a)&&e.a?.alive)go(b,e.broken?S.shatter:S.shieldDown,o)});
bus.on('block',e=>{const s=who(e.a),by=who(e.by),own=!!s,t=now(),pos=own?null:e.pos||(e.a&&chest(e.a)),id=own?s.i:'';if(e.bubble){go(own?'me':'world',S.bubble,{seat:s,pos,vol:.85,must:own,life:.5});return}
 if(e.protect){if(own||by||ear(pos).d<12)go(by?'conf':'world',S.dud,{seat:by||s,pos:by?null:pos,vol:by?1.1:.7,life:.3,gap:['dud',.07]});return}
 if(e.guard||e.parry){go(own?'conf':'world',S.clang,{seat:s,pos,arg:{k:.6},vol:own?.7:.6,p:rand(.95,1.06),send:.12,must:own,life:.7,gap:['clg'+id,.05]});if(own)carve(.6);return}
 let n=2;if(own){const u=of(s);n=u.ring=t-u.ringT<1.2?u.ring+1:0;u.ringT=t}go(own?'conf':'world',S.block,{seat:s,pos,arg:{n,k:clamp((e.dmg||30)/80,0,1)},vol:own?.62:.6,send:.15,must:own,life:1,gap:['blk'+id,.045]});if(own)carve(.6);else if(by&&e.melee)go('conf',S.clang,{seat:by,arg:{k:.5},vol:.5,life:.7,gap:['blkBy'+by.i,.08]});else if(by)go('conf',S.block,{seat:by,arg:{n:0,k:.2},vol:.26,life:.8,gap:['blkBy'+by.i,.08]})});
// ---------------------------------------------------------------- goo, ice, steam, a refused press, coming back
bus.on('early',e=>{const s=who(e.a);if(s&&G.phase==='play')queueMicrotask(()=>{if(now()-(gaps['dry'+s.i]??-9)>.05)go('own',S.early,{seat:s,vol:.5,must:1,life:.3,gap:['early'+s.i,.2]})})});      // an empty gun already clicked: no second answer
const goo=new Map();                                              // who carries a bomb: its beeps, so they stop when it is thrown off or goes off
bus.on('stuck',e=>{if(!e.v)return;const vs=who(e.v),s=e.a!==e.v?who(e.a):null,pos=vs?null:e.pos||chest(e.v),t=e.fuse||.9;hush(goo.get(e.v)?.v);
 go(vs?'me':'world',S.slap,{seat:vs,pos,vol:vs?.9:s?1.1:.7,fall:.05,must:!!vs||!!s,life:.5});
 goo.set(e.v,{a:e.a,end:now()+t,v:go(vs?'me':'world',S.fuse,{seat:vs,pos,arg:{t},vol:vs?1.3:s?1.2:.8,fall:.05,must:!!vs||!!s,life:t+.3})});
 if(s)go('conf',S.hit,{seat:s,arg:{n:7,k:.2},vol:.4,must:1,life:.5,delay:.05})});
const unstick=v=>{const g=goo.get(v);if(g){hush(g.v);goo.delete(v)}};
bus.on('unstuck',e=>{const g=goo.get(e.v);unstick(e.v);if(!g||!e.pos)return;const own=!!who(e.v);                                   // shaken off by a dash: it plops down behind you and beeps on from there
 go('world',S.slap,{pos:e.pos,vol:own?1.1:.7,p:1.3,fall:.05,must:own,life:.5});go('world',S.fuse,{pos:e.pos,arg:{t:Math.max(.3,g.end-now())},vol:own?1.3:.8,fall:.05,must:own,life:1.4})});
bus.on('fuse',e=>{const p=e.pos;if(!p)return;const x=ear(p),own=!!who(e.a);if(x.d>18)return;const near=x.d<7,t=e.fuse||.65,k={pos:p};      // on the wall or the floor beside you
 go('world',S.slap,{pos:p,vol:.6,fall:.07,must:near,life:.5});goo.set(k,{a:e.a,end:now()+t,v:go('world',S.fuse,{pos:p,arg:{t},vol:near||own?1.05:.75,fall:.06,must:near||own,life:t+.3})});setTimeout(()=>goo.delete(k),t*1e3+900)});
bus.on('ko',e=>{if(who(e.v))unstick(e.v)});bus.on('explode',e=>{if(e.def?.proj?.sticky)for(const[v,g]of goo)if(g.a===e.a&&(!e.pos||Math.hypot(v.pos.x-e.pos.x,v.pos.z-e.pos.z)<3))unstick(v)});
let iceT=-9,iceN=0;
bus.on('frozen',e=>{const v=e.v;if(!v?.pos||who(v))return;const w=was.get(v),t=now();if(w&&v.status?.frost>.05)w.f=true;if(t-iceT>.3){iceT=t;iceN=0}if(iceN>=5)return;iceN++;           // the wave runs outward: near toys tick first. A guard card freezes many, one tick each; a staff that turns one toy to ice gets the whole crackle
 const d=e.a?.pos?Math.hypot(v.pos.x-e.a.pos.x,v.pos.z-e.a.pos.z):3;const one=iceN<3&&!e.a?.shield?.on;go('world',one?S.freeze:S.frozen,{pos:chest(v),vol:one?.9:who(e.a)?.7:.45,fall:.06,p:rand(.9,1.15),life:one?1.1:.5,delay:one?0:.06+d*.035,must:!!who(e.a)})});
bus.on('react',e=>{const v=e.v,p=e.pos||(v?.pos&&chest(v));if(!p)return;const vs=who(v),by=!!who(e.by),w=v&&was.get(v),o={seat:vs,pos:vs?null:p,vol:vs?.8:by?1.1:.7,fall:.07,send:.12,life:1.1,must:!!vs||by,gap:['re'+(v?.id||''),.2]};if(w)queueMicrotask(()=>{w.f=v.status?.frost>.05});                                // the answer is this sound: no thaw and no crackle on top
 go(vs?'me':'world',e.kind==='steam'?S.steam:S.shatter,o)});
bus.on('spawn',e=>{const a=e.a;if(!a?.pos||e.first||e.podium||G.phase!=='play')return;const s=who(a);if(!s&&ear(a.pos).d>20)return;go(s?'me':'world',S.arrive,{seat:s,pos:s?null:chest(a),vol:s?.8:.9,must:!!s,life:.7,gap:s?null:['arr',.12]})});
// ---------------------------------------------------------------- things with no event: heartbeat, catching fire, freezing, motor whir
let beat=0;const was=new WeakMap();
/** The minigun's motor, one per person. sp = how fast it turns, 0..1. */
function whir(s,sp){const u=of(s),c=mx.c;let m=u.motor;if(!m){if(sp<.02)return;const g=c.createGain(),lp=c.createBiquadFilter(),o=c.createOscillator(),o2=c.createOscillator(),p=c.createStereoPanner();o.type='sawtooth';o2.type='triangle';lp.type='lowpass';lp.Q.value=2;g.gain.value=0;o.connect(lp);o2.connect(lp);lp.connect(g);g.connect(p);p.connect(mx.own);o.start();o2.start();m=u.motor={g,lp,o,o2,p,idle:0}}
 const n=c.currentTime;m.p.pan.value=seatPan(s);m.g.gain.setTargetAtTime(sp*.15*share(),n,.05);m.o.frequency.setTargetAtTime(48+sp*125,n,.07);m.o2.frequency.setTargetAtTime(150+sp*395,n,.07);m.lp.frequency.setTargetAtTime(300+sp*1100,n,.07);
 m.idle=sp<.02?m.idle+1:0;if(m.idle>8){m.o.stop();m.o2.stop();m.p.disconnect();u.motor=null}}
/** Rockets, cannonballs, fireballs, goo and black holes that will come down beside somebody here: one swelling sound each, exactly as long as the flight. It stops when the thing is gone or was sent back. */
const coming=new Map(),EAR={x:0,y:0,z:0};
function incoming(on){for(const[p,c]of coming)if(!on||!p.alive||p.id!==c.id||p.owner!==c.a||p.stuck||p.hole>0){hush(c.v);coming.delete(p)}if(!on)return;
 for(const p of projectiles){if(!p.alive||!p.own||p.sub||p.stuck||p.hole>0||coming.has(p)||coming.size>5)continue;const u=p.vel,U=u.x*u.x+u.y*u.y+u.z*u.z,o=p.pos;if(U<25)continue;
  for(let i=0;i<people();i++){const c=earAt(i),me=c.seat?.actor||(people()<2?G.me:null);if(!me?.alive||me===p.owner||mates(p.owner,me))continue;
   const X=c.x-o.x,Y=c.y-o.y,Z=c.z-o.z,t=(X*u.x+Y*u.y+Z*u.z)/U;if(t<.14||t>1.5||(X-u.x*t)**2+(Y-u.y*t+.5*p.gravity*t*t)**2+(Z-u.z*t)**2>((p.explode||3)+1)**2)continue;
   EAR.x=c.x;EAR.y=c.y;EAR.z=c.z;if(G.world?.los&&!G.world.los(o,EAR))continue;                                  // behind a wall it is no danger yet
   const P=p.def?.proj||{},real=t/clamp(G.slow||1,.2,1);coming.set(p,{id:p.id,a:p.owner,v:go('world',S.comes,{pos:{x:o.x,y:o.y,z:o.z},seat:c.seat&&people()>1?c.seat:null,arg:{t:real,el:P.pull?'void':P.burn?'fire':p.kind==='rocket'?'rocket':'ball'},vol:1.25,fall:.018,must:1,life:real+.25})});break}}}
/** Runs 12 times a second by itself; also exported so a test can step it. */
export function pulse(){if(!mix())return;const on=G.phase==='play'&&!G.paused,alone=G.seats.length<2;let weak=null,hp=.3;
 for(const s of G.seats){const a=s.actor;whir(s,on&&a?.alive&&a.weapon?.def?.spinup?a.weapon.spin||0:0);const u=of(s),up=on&&!!a?.alive&&a.ads>.15&&a.weapon?.def?.cls!=='melee';if(up&&!u.ads)go('own',S.aim,{seat:s,vol:.72,life:.3});u.ads=up;const h=on&&a?.alive?a.hp/(a.maxHp||100):1;if(h<hp){hp=h;weak=s}}
 incoming(on);if(!on)return;const t=now();
 for(const a of G.actors){const s=a.status;if(!s)continue;let w=was.get(a);if(!w)was.set(a,w={b:false,f:false});const b=a.alive&&s.burn>0,f=a.alive&&s.frost>.05;if(b===w.b&&f===w.f)continue;
  const p=who(a),o={seat:p,pos:p?null:chest(a),vol:p?.75:.65,life:1.1,must:!!p,gap:['st'+a.id,.05]},c=p?'me':'world';
  if(b&&!w.b)go(c,S.ignite,o);if(f&&!w.f)go(c,S.freeze,o);else if(w.f&&!f&&a.alive)go(c,S.shatter,{...o,arg:{k:.45}});w.b=b;w.f=f}
 const low=!!weak&&alone;if(low!==muffled){muffled=low;mx.worldL.frequency.setTargetAtTime(low?4200:18000,mx.c.currentTime,.25)}    // alone: low health dulls the world. Together: never, the others are fine
 if(weak&&t>beat){beat=t+lerp(.56,.95,hp/.3)*(alone?1:1.25);go('me',S.heart,{seat:weak,arg:{k:lerp(1,.65,hp/.3)},vol:alone?.42:.36,must:1,life:.6})}}   // one heart at a time, the weakest one: six would be a drum roll
if(typeof window!=='undefined')setInterval(pulse,80);
// ---------------------------------------------------------------- a clean place for crowds (zombies)
/** Sounds of a horde, in their own file (js/sfx/zombies.js): horde(v=>v.tone({…}).noise({…}),{pos,vol,p,life,send,gap:['groan',.12]}).
 *  Placed at the nearest person, at most 14 at once so guns and hits always have room, and hits carve through them. near = nothing beyond that many metres. */
export function horde(fn,o={}){if(!o.pos||mob>=14||ear(o.pos).d>(o.near||34))return null;return go('horde',fn,{layers:6,life:1.2,...o})}
