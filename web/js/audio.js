// Sound engine. Everything routes through: voice -> (panner) -> bus (sfx | ui | music) -> limiter -> out.
// A sound is a function that receives a Voice and layers tones, noise and samples on it: see js/sfx/*.js and weapons' fire().
import {clamp,rand,pick,load,save} from './util.js';
let ctx=null,out,ducker,dk={g:1,end:0},buses={},noiseBuf,samples={},listener={x:0,y:0,z:0,yaw:0};
export const volumes=load('vol',{master:.8,sfx:.9,music:.5,ui:.8});
export const actx=()=>ctx;
export const musicBus=()=>buses.music;
export const sfxBus=()=>buses.sfx;
const SAMPLES={block:3,boom:4,bounce:2,cannon:2,card:1,crumble:4,door:2,glass:4,hurt:4,join:1,jump:3,land:3,mod_boom:2,pad:2,reload:2,shot_rail:3,shot_zapper:4,slash:2,step:5,swing:3,thump:3,tick:3,wood:4,zap:2};
/** Call from a click. Safe to call again. */
export function startAudio(){if(ctx){ctx.resume();return}
 const A=self.AudioContext||self.webkitAudioContext;if(!A)return;ctx=new A({latencyHint:'interactive'});
 out=ctx.createDynamicsCompressor();out.threshold.value=-10;out.knee.value=8;out.ratio.value=12;out.attack.value=.002;out.release.value=.12;out.connect(ctx.destination);
 buses.master=ctx.createGain();buses.master.connect(out);for(const b of['sfx','music','ui']){buses[b]=ctx.createGain();buses[b].connect(buses.master)}
 buses.music.disconnect();ducker=ctx.createGain();buses.music.connect(ducker);ducker.connect(buses.master);applyVolumes();   // ducking has its own knob, so it never fights the volume slider
 noiseBuf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 for(const[n,c]of Object.entries(SAMPLES))for(let i=1;i<=c;i++)fetch(`./audio/${n}_${i}.mp3`).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(b=>(samples[n]||=[]).push(b)).catch(()=>{})}
export function applyVolumes(){if(!ctx)return;for(const b in volumes)buses[b]?.gain.setTargetAtTime(volumes[b]**1.6,ctx.currentTime,.03)}
export function setVolume(b,v){volumes[b]=clamp(v,0,1);save('vol',volumes);applyVolumes()}
/** Duck the music for a moment (big booms, announcer). */
export function duck(amount=.5,t=.4){if(!ctx)return;const g=ducker.gain,n=ctx.currentTime,on=n<dk.end;dk.g=on?Math.min(dk.g,amount):amount;dk.end=on?Math.max(dk.end,n+t):n+t;g.cancelScheduledValues(n);g.setTargetAtTime(dk.g,n,.02);g.setTargetAtTime(1,dk.end,.25)}
export const setListener=(x,y,z,yaw)=>{listener.x=x;listener.y=y;listener.z=z;listener.yaw=yaw};
let voices=0;
export class Voice{
 constructor(bus,pos,vol=1){this.t=ctx.currentTime;this.g=ctx.createGain();let v=vol,node=this.g;this.far=0;
  if(pos){const dx=pos.x-listener.x,dy=pos.y-listener.y,dz=pos.z-listener.z,d=Math.hypot(dx,dy,dz);this.far=clamp(d/50,0,1);v*=1/(1+d*.11)*(1-this.far*.6);
   const s=Math.sin(listener.yaw),c=Math.cos(listener.yaw),p=ctx.createStereoPanner();p.pan.value=d<.5?0:clamp((dx*c-dz*s)/d*.75,-.85,.85);
   const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=16000*(1-this.far)**2+700;node.connect(lp);lp.connect(p);node=p}
  this.g.gain.value=v;node.connect(buses[bus]);voices++;setTimeout(()=>{voices--},900);setTimeout(()=>{try{node.disconnect()}catch{}},5000)}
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
 /** Low body punch: the weight under a shot or an impact. */
 thump(g=.8,f=130,t=.16,delay=0){return this.tone({f,f2:f*.32,t,g,delay})}}
const curves={};function curve(d){const k=d.toFixed(1);if(curves[k])return curves[k];const c=new Float32Array(512);for(let i=0;i<512;i++){const x=i/256-1;c[i]=Math.tanh(x*(1+d*12))}return curves[k]=c}
const bank={};
/** defSound('jump', v=>v.tone({...}).noise({...}), {vol,min}) registers a sound; min = shortest gap in seconds between two plays. */
export function defSound(name,fn,o={}){bank[name]={fn,vol:o.vol??1,bus:o.bus||'sfx',min:o.min??.03,last:0}}
export const hasSound=n=>!!bank[n];
/** play('jump',{pos:{x,y,z},vol,arg}) : no pos = in your head. Extra arg goes to the sound function as its second parameter. */
export function play(name,{pos,vol=1,arg}={}){const s=bank[name];if(!ctx||!s||voices>120)return;const n=ctx.currentTime;if(n-s.last<s.min)return;s.last=n;try{s.fn(new Voice(s.bus,pos,vol*s.vol),arg)}catch(e){console.warn('sound '+name,e)}}
/** One-off: playFn(v=>…,{pos,vol,bus}) */
export function playFn(fn,{pos,vol=1,bus='sfx'}={}){if(!ctx||voices>120)return;try{fn(new Voice(bus,pos,vol))}catch(e){console.warn(e)}}
