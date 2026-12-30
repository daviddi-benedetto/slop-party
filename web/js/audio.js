// Sound engine. Everything routes through: voice -> (panner) -> bus (sfx | ui | music) -> limiter -> out.
// Up to six people share the loudspeakers: a sound is heard by whoever is nearest (hear), and what belongs to one person leans to their side of the screen.
// A sound is a function that receives a Voice and layers tones, noise and samples on it: see js/sfx/*.js and weapons' fire().
import {clamp,rand,pick,load,save} from './util.js';
let ctx=null,out,ducker,dimmer,dk={g:1,end:0},buses={},noiseBuf,samples={};
export const volumes=load('vol',{master:.8,sfx:.9,music:.5,ui:.8});
export const actx=()=>ctx;
export const musicBus=()=>buses.music;
export const sfxBus=()=>buses.sfx;
const SAMPLES={block:3,boom:4,bounce:2,cannon:2,card:1,crumble:4,door:2,glass:4,hurt:4,join:1,jump:3,land:3,mod_boom:2,pad:2,reload:2,shot_rail:3,shot_zapper:4,slash:2,step:5,swing:3,thump:3,tick:3,wood:4,zap:2};
/** Call from a click. Safe to call again. */
export function startAudio(){if(ctx){ctx.resume();return}
 const A=self.AudioContext||self.webkitAudioContext;if(!A)return;ctx=new A({latencyHint:'interactive'});
 out=ctx.createDynamicsCompressor();out.threshold.value=-10;out.knee.value=8;out.ratio.value=12;out.attack.value=.002;out.release.value=.12;
 const lid=ctx.createWaveShaper(),c=new Float32Array(2049);for(let i=0;i<2049;i++){const x=i/1024-1,m=Math.abs(x);c[i]=Math.sign(x)*(m<.6?m:.6+.3*Math.tanh((m-.6)/.3))}lid.curve=c;const trim=ctx.createGain();trim.gain.value=.84;out.connect(trim);trim.connect(lid);lid.connect(ctx.destination);   // the limiter lets the first 2 ms of a bang through: this rounds them off below -1 dB instead of cracking the loudspeaker
 buses.master=ctx.createGain();buses.master.connect(out);for(const b of['sfx','music','ui']){buses[b]=ctx.createGain();buses[b].connect(buses.master)}
 buses.music.disconnect();ducker=ctx.createGain();dimmer=ctx.createGain();dimmer.gain.value=dimTo;buses.music.connect(ducker);ducker.connect(dimmer);dimmer.connect(buses.master);applyVolumes();   // ducking has its own knob, so it never fights the volume slider
 noiseBuf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 for(const[n,c]of Object.entries(SAMPLES))for(let i=1;i<=c;i++)fetch(`./audio/${n}_${i}.mp3`).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(b=>(samples[n]||=[]).push(b)).catch(()=>{})}
export function applyVolumes(){if(!ctx)return;for(const b in volumes)buses[b]?.gain.setTargetAtTime(volumes[b]**1.6,ctx.currentTime,.03)}
export function setVolume(b,v){volumes[b]=clamp(v,0,1);save('vol',volumes);applyVolumes()}
/** Duck the music for a moment (big booms, announcer). */
export function duck(amount=.5,t=.4){if(!ctx)return;const g=ducker.gain,n=ctx.currentTime,on=n<dk.end;dk.g=on?Math.min(dk.g,amount):amount;dk.end=on?Math.max(dk.end,n+t):n+t;g.cancelScheduledValues(n);g.setTargetAtTime(dk.g,n,.02);g.setTargetAtTime(1,dk.end,.25)}
let dimTo=1;
/** Music level for a mood that lasts (quiet breaks at night, louder in a crowd): 1 = as always. t = about how many seconds it takes. Own knob, never fights the slider or duck(). */
export function dim(v=1,t=1){if(Math.abs(v-dimTo)<.02)return;dimTo=v;if(dimmer){const g=dimmer.gain,n=ctx.currentTime;g.cancelScheduledValues(n);g.setTargetAtTime(v,n,t/3)}}
// ---- Ears: one pair per person at this screen. x y z = where, r = to the right, b = behind.
const ear0=()=>({seat:null,x:0,y:0,z:0,rx:1,ry:0,rz:0,bx:0,by:0,bz:1}),ears=[ear0()];let nEars=1,manyT=-1e9;
/** One pair of ears (menus, tests). Ignored while setListeners is in use, so an old caller cannot take five people's ears away. */
export const setListener=(x,y,z,yaw)=>{if(performance.now()-manyT<300)return;const e=ears[0],s=Math.sin(yaw),c=Math.cos(yaw);nEars=1;e.seat=null;e.x=x;e.y=y;e.z=z;e.rx=c;e.ry=0;e.rz=-s;e.bx=s;e.by=0;e.bz=c};
/** Everybody at this screen, once per picture: setListeners(G.seats). Reads each seat's camera. sfx/move.js already calls it every frame. */
export function setListeners(seats){let n=0;for(const s of seats){const c=s.camera,m=c?.matrixWorld?.elements;if(!m)continue;const e=ears[n]||=ear0();n++;e.seat=s;e.x=m[12];e.y=m[13];e.z=m[14];e.rx=m[0];e.ry=m[1];e.rz=m[2];e.bx=m[8];e.by=m[9];e.bz=m[10]}if(n){nEars=n;manyT=performance.now()}}
/** How many people listen, and the i-th pair of ears {seat,x,y,z}. */
export const people=()=>nEars,earAt=i=>ears[i];
/** Where on the loudspeakers one person's own sounds sit: the middle when alone, else gently on their side of the screen (-.55 .. .55). */
export const seatPan=s=>nEars<2||!s?.view?0:(s.view.x+s.view.w/2-.5)*1.6;
/** Loudness of one person's own sounds: six guns at once must not be six times as loud. 1, .79, .7, .63, .59, .55 */
export const share=()=>nEars**-.33;
/** The same for the world: with six people somebody is always close to everything. 1, .87 .. .7 */
export const worldShare=()=>nEars**-.2;
/** A place, heard by the nearest person (or by ears number only). out: d metres, side -1..1, back 0..1 (alone only), pan ready to use, i = whose ears. */
export function hear(p,out={},only=-1){let b=ears[0],bi=0,bd=1e18;for(let i=0;i<nEars;i++){if(only>=0&&i!==only)continue;const e=ears[i],d=(p.x-e.x)**2+(p.y-e.y)**2+(p.z-e.z)**2;if(d<bd){bd=d;b=e;bi=i}}
 const d=Math.sqrt(bd)||1e-4,x=p.x-b.x,y=p.y-b.y,z=p.z-b.z,near=d<1.2?d/1.2:1;out.i=bi;out.d=d;out.side=(x*b.rx+y*b.ry+z*b.rz)/d;out.back=nEars>1?0:clamp((x*b.bx+y*b.by+z*b.bz)/d,0,1);
 out.pan=clamp(nEars>1?seatPan(b.seat)+out.side*near*.25:out.side*near*.8,-.85,.85);return out}
/** In front or behind? What is behind you (one person listening only) loses its shine and gets a short echo off the other side. Goes between filter and panner: `node=rear(lp,pan,hear(p))` instead of `lp.connect(pan);node=pan`. k = how much of it (1). */
export function rear(n,pan,h,k=1){const b=nEars>1?0:clamp(((h?.back||0)-.2)/.5,0,1)*k;if(b<.05){n.connect(pan);return pan}
 const s=ctx.createBiquadFilter(),d=ctx.createDelay(.05),e=ctx.createGain(),q=ctx.createStereoPanner(),out=ctx.createGain();s.type='highshelf';s.frequency.value=1400;s.gain.value=-10*b;out.gain.value=1+.12*b;d.delayTime.value=.012;e.gain.value=.35*b;q.pan.value=h.side>0?-.6:.6;
 n.connect(s);s.connect(pan);pan.connect(out);s.connect(d);d.connect(e);e.connect(q);q.connect(out);return out}
const heard={};
let voices=0;
export class Voice{
 constructor(bus,pos,vol=1,seat=null,life=5){this.t=ctx.currentTime;this.g=ctx.createGain();let v=vol,node=this.g;this.far=0;
  const pan=x=>{const p=ctx.createStereoPanner();p.pan.value=x;return p};
  if(pos){const h=hear(pos,heard);this.far=clamp(h.d/50,0,1);v*=worldShare()/(1+h.d*.11)*(1-this.far*.6);
   const p=pan(h.pan),lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=16000*(1-this.far)**2+700;node.connect(lp);node=rear(lp,p,h)}
  else if(seat&&nEars>1){const p=pan(seatPan(seat));v*=share();node.connect(p);node=p}
  this.g.gain.value=v;node.connect(buses[bus]);voices++;setTimeout(()=>{voices--},900);setTimeout(()=>{try{node.disconnect()}catch{}},life*1000)}
 env(n,g,t,delay,a){const e=ctx.createGain(),s=this.t+delay;e.gain.setValueAtTime(0.0001,s);e.gain.linearRampToValueAtTime(g,s+a);e.gain.exponentialRampToValueAtTime(.0001,s+Math.max(t,a+.01));n.connect(e);e.connect(this.g);return s}
 /** Oscillator sliding from f to f2 Hz over t seconds. type: sine|square|sawtooth|triangle. fm:{f,d} adds vibrato/FM. drive 0..1 distorts. */
 tone({type='sine',f=440,f2,t=.15,g=.4,delay=0,a=.002,fm,lp,drive}={}){const o=ctx.createOscillator();o.type=type;const s=this.t+delay;o.frequency.setValueAtTime(f,s);if(f2)o.frequency.exponentialRampToValueAtTime(Math.max(1,f2),s+t);
  if(fm){const m=ctx.createOscillator(),mg=ctx.createGain();m.frequency.value=fm.f;mg.gain.value=fm.d;m.connect(mg);mg.connect(o.frequency);m.start(s);m.stop(s+t)}
  let n=o;if(drive){const w=ctx.createWaveShaper();w.curve=curve(drive);n.connect(w);n=w}if(lp){const b=ctx.createBiquadFilter();b.type='lowpass';b.frequency.value=lp;n.connect(b);n=b}
  this.env(n,g,t,delay,a);o.start(s);o.stop(s+t+.02);return this}
 /** Filtered noise burst sweeping f -> f2. type: lowpass|bandpass|highpass */
 noise({type='bandpass',f=1200,f2,q=.8,t=.12,g=.4,delay=0,a=.001}={}){const o=ctx.createBufferSource();o.buffer=noiseBuf;o.loop=true;const b=ctx.createBiquadFilter(),s=this.t+delay;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,s);if(f2)b.frequency.exponentialRampToValueAtTime(Math.max(20,f2),s+t);
  o.connect(b);this.env(b,g,t,delay,a);o.start(s,Math.random()*1.5);o.stop(s+t+.02);return this}
 /** A recorded sample by name (random take): block boom bounce cannon card crumble door glass hurt join jump land mod_boom pad reload shot_rail shot_zapper slash step swing thump tick wood zap */
 sample(n,{g=1,rate=1,delay=0,lp}={}){const a=samples[n];if(!a)return this;const o=ctx.createBufferSource();o.buffer=pick(a);o.playbackRate.value=rate*rand(.95,1.05);const e=ctx.createGain();e.gain.value=g;let k=o;if(lp){const b=ctx.createBiquadFilter();b.type='lowpass';b.frequency.value=lp;o.connect(b);k=b}k.connect(e);e.connect(this.g);o.start(this.t+delay);return this}
 /** A throat: buzzing cords and breath through three moving formants. syl = [[vowel from, vowel to, pitch from, pitch to, seconds, pause after],…] (pitch = times f; vowels a o u e i x(uh) A(ae) m(shut)).
  *  rough 0..1 growl, breath 0..1 whisper, size >1 = bigger head (darker), shake {f,d} = tremble (d = share of the pitch), lp = heard through cloth. Counts as one layer. */
 vox(syl,{f=120,g=.4,rough=.3,breath=.15,size=1,shake,delay=0,lp,a=.035}={}){if(this.left!==undefined&&this.left--<=0)return this;f*=this.p||1;
  const s=this.t+delay,G=v=>{const n=ctx.createGain();n.gain.value=v;return n},B=(type,q)=>{const b=ctx.createBiquadFilter();b.type=type;b.Q.value=q;return b},o=ctx.createOscillator(),n=ctx.createBufferSource(),am=G(1-.45*rough),e=G(0),T=syl.reduce((t,y)=>t+y[4]+(y[5]||0),0),all=[o,n];
  o.type='sawtooth';n.buffer=noiseBuf;n.loop=true;const lfo=(hz,d,to)=>{const l=ctx.createOscillator(),k=G(d);l.frequency.value=hz;l.connect(k);k.connect(to);all.push(l)};
  if(rough)lfo(rand(22,34),.45*rough,am.gain);if(shake)lfo(shake.f,f*shake.d,o.frequency);
  const slow=B('lowpass',0),j=G(f*(1.2+3.5*rough));slow.frequency.value=9;n.connect(slow);slow.connect(j);j.connect(o.frequency);          // no throat holds a note straight
  const air=G(breath*.5);n.connect(air);o.connect(am);air.connect(am);const F=[0,1,2].map(i=>{const b=B('bandpass',[5,8,9][i]),k=G([2.6,2.1,1.1][i]);am.connect(b);b.connect(k);k.connect(e);return b.frequency});
  let t=s;for(const[v,w,p,q,d,gap=0]of syl){const A=VOW[v],C=VOW[w],end=t+d,rel=Math.min(.45*d,.2),at=Math.min(a,d*.4);o.frequency.setValueAtTime(f*p,t);o.frequency.exponentialRampToValueAtTime(f*q,end);
   F.forEach((x,i)=>{x.setValueAtTime(A[i]/size,t);x.exponentialRampToValueAtTime(C[i]/size,t+d*.8)});e.gain.setValueAtTime(.0001,t);const k=g*Math.min(LIP[v]||1,LIP[w]||1);e.gain.linearRampToValueAtTime(k,t+at);e.gain.setValueAtTime(k,Math.max(end-rel,t+at));e.gain.linearRampToValueAtTime(.0001,end);t=end+gap}
  let z=e;if(lp){const b=B('lowpass',.7);b.frequency.value=lp;e.connect(b);z=b}z.connect(this.g);for(const x of all){x===n?x.start(s,Math.random()*1.5):x.start(s);x.stop(s+T+.03)}return this}
 /** Low body punch: the weight under a shot or an impact. */
 thump(g=.8,f=130,t=.16,delay=0){return this.tone({f,f2:f*.32,t,g,delay})}}
const VOW={a:[800,1200,2600],o:[460,820,2500],u:[330,700,2400],e:[480,1850,2550],i:[300,2200,2950],x:[620,1120,2450],A:[720,1650,2450],m:[260,950,2200]};   // where each vowel rings in a head of normal size, Hz
const LIP={m:.5,u:.75,i:.85};                              // shut lips are quieter
const curves={};function curve(d){const k=d.toFixed(1);if(curves[k])return curves[k];const c=new Float32Array(512);for(let i=0;i<512;i++){const x=i/256-1;c[i]=Math.tanh(x*(1+d*12))}return curves[k]=c}
const bank={};
/** defSound('jump', v=>v.tone({...}).noise({...}), {vol,min}) registers a sound; min = shortest gap in seconds between two plays. */
export function defSound(name,fn,o={}){bank[name]={fn,vol:o.vol??1,bus:o.bus||'sfx',min:o.min??.03,last:[0,0,0,0,0,0,0]}}
export const hasSound=n=>!!bank[n];
/** play('jump',{pos:{x,y,z},vol,arg,seat}) : no pos = in your head; seat = whose head it is (leans to their side of the screen). Extra arg goes to the sound function as its second parameter. */
export function play(name,{pos,vol=1,arg,seat,life}={}){const s=bank[name];if(!ctx||!s||voices>120)return;const n=ctx.currentTime,k=seat?seat.i+1:0;if(n-s.last[k]<s.min)return;s.last[k]=n;try{s.fn(new Voice(s.bus,pos,vol*s.vol,seat,life),arg)}catch(e){console.warn('sound '+name,e)}}
/** One-off: playFn(v=>…,{pos,vol,bus,seat,life}); life = seconds until it is unplugged (5), for long tunes. */
export function playFn(fn,{pos,vol=1,bus='sfx',seat,life}={}){if(!ctx||voices>120)return;try{fn(new Voice(bus,pos,vol,seat,life))}catch(e){console.warn(e)}}
