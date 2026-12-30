// Living background sound of each map. All synthesised: seamless beds, small events placed in the world, and a place that answers the fight.
// Placed for the nearest person at this screen; there is one wind and one roof for all, measured at everybody's head in turn.
// Starts on levelready, stops on menu, dips on pause, sounds muffled under a roof. Wildlife hushes when shots land near you; the Stadium crowd shouts what the fans in js/maps/crowd.js do (event `crowd`).
import {Vector3} from 'three';
import {bus,clamp,rand,pick,TAU} from '../util.js';
import {G} from '../game/state.js';
import {actx,sfxBus,hear,people,earAt} from '../audio.js';import {seatOf} from '../game/seats.js';
const LEVEL=1,AHEAD=.45,TICK=100;            // overall loudness; seconds scheduled ahead; ms between updates

// ---------- synth: works on the live context and on offline ones ----------
const noises={};
/** Two-channel white, pink and brown noise. Filters run twice round the buffer, so the loop has no seam. */
function noiseSet(ctx){const r=ctx.sampleRate;if(noises[r])return noises[r];const n=r*7|0,o={};
 for(const k of['white','pink','brown']){const b=ctx.createBuffer(2,n,r);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
  if(k==='pink'){const w=d.slice();let x=0,y=0,z=0;for(let p=0;p<2;p++)for(let i=0;i<n;i++){const v=w[i];x=.99765*x+v*.099;y=.963*y+v*.2965;z=.57*z+v*1.0527;d[i]=(x+y+z+v*.1848)*.13}}
  if(k==='brown'){const w=d.slice();let x=0;for(let p=0;p<2;p++)for(let i=0;i<n;i++){x=x*.996+w[i]*.09;d[i]=x}}}o[k]=b}
 return noises[r]=o}
class Synth{
 constructor(ctx){this.ctx=ctx;this.noise=noiseSet(ctx);this.live=[]}
 gain(to,v=1){const g=this.ctx.createGain();g.gain.value=v;g.connect(to);return g}
 filter(to,type,f,q=.7){const b=this.ctx.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;b.connect(to);return b}
 pan(to,v){const p=this.ctx.createStereoPanner();p.pan.value=v;p.connect(to);return p}
 /** Endless filtered noise. Returns {g,f}: the gain and frequency params, to be moved by gusts. */
 loop(to,color,{type='lowpass',f=800,q=.7,g=.1,rate=1}={}){const s=this.ctx.createBufferSource(),e=this.gain(to,g),b=this.filter(e,type,f,q);s.buffer=this.noise[color];s.loop=true;s.playbackRate.value=rate;s.connect(b);s.start(this.ctx.currentTime,Math.random()*6);this.live.push(s);return{g:e.gain,f:b.frequency}}
 /** Endless baked buffer. */
 play(to,buf,{g=1,rate=1,loop=true,t}={}){const s=this.ctx.createBufferSource(),e=this.gain(to,g);s.buffer=buf;s.loop=loop;s.playbackRate.value=rate;s.connect(e);t??=this.ctx.currentTime;s.start(t,loop?Math.random()*buf.duration:0);if(loop)this.live.push(s);return e.gain}
 /** Endless steady tone with an optional slow wobble in loudness. */
 drone(to,type,f,g,wob=0,rate=.13){const o=this.ctx.createOscillator(),e=this.gain(to,g);o.type=type;o.frequency.value=f;o.connect(e);o.start();this.live.push(o);if(wob){const l=this.ctx.createOscillator(),d=this.gain(e.gain,g*wob);l.frequency.value=rate;l.connect(d);l.start();this.live.push(l)}return e.gain}
 /** One gliding tone through points [[seconds, Hz, loudness],…]. */
 tone(to,t,pts,{type='sine',g=.2,vib}={}){const o=this.ctx.createOscillator(),e=this.gain(to,0),end=t+pts.at(-1)[0];o.type=type;o.frequency.setValueAtTime(pts[0][1],t);e.gain.setValueAtTime(pts[0][2]*g,t);
  for(let i=1;i<pts.length;i++){const[d,f,a]=pts[i];o.frequency.exponentialRampToValueAtTime(f,t+d);e.gain.linearRampToValueAtTime(a*g,t+d)}
  if(vib){const l=this.ctx.createOscillator(),d=this.gain(o.frequency,vib[1]);l.frequency.value=vib[0];l.connect(d);l.start(t);l.stop(end)}
  o.connect(e);o.start(t);o.stop(end+.02);return end}
 /** Struck thing: partials [[Hz, loudness, ring seconds],…]. */
 ring(to,t,parts,g=.2){for(const[f,a,d]of parts){const o=this.ctx.createOscillator(),e=this.gain(to,0);o.frequency.value=f;e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(a*g,t+.003);e.gain.exponentialRampToValueAtTime(1e-4,t+d);o.connect(e);o.start(t);o.stop(t+d+.02)}}
 /** One shaped puff of noise. */
 puff(to,t,{color='white',type='bandpass',f=1000,f2,q=.8,a=.005,d=.1,g=.2}={}){const s=this.ctx.createBufferSource(),e=this.gain(to,0),b=this.filter(e,type,f,q);s.buffer=this.noise[color];if(f2){b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(f2,t+a+d)}
  e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+a);e.gain.setTargetAtTime(0,t+a,d/3.5);s.connect(b);s.start(t,Math.random()*4);s.stop(t+a+d*1.7)}
 stop(){for(const n of this.live)try{n.stop()}catch{}this.live.length=0}
}
const baked={};
/** Render a piece once, off the main thread. wrap 'add' folds the ringing tail onto the start, 'fade' cross-fades it: both loop without a seam. */
function bake(key,ctx,dur,fn,wrap){const k=key+ctx.sampleRate;return baked[k]||=(async()=>{const r=ctx.sampleRate,tail=wrap?1.5:0,n=dur*r|0,m=tail*r|0,off=new OfflineAudioContext(2,n+m,r);fn(new Synth(off),off.destination);const b=await off.startRendering();if(!wrap)return b;
 const o=ctx.createBuffer(2,n,r);for(let c=0;c<2;c++){const s=b.getChannelData(c),d=o.getChannelData(c);d.set(s.subarray(0,n));for(let i=0;i<m;i++){const x=i/m;d[i]=wrap==='add'?s[i]+s[n+i]:s[i]*Math.sqrt(x)+s[n+i]*Math.sqrt(1-x)}}return o})()}
/** Soft open-air echo. */
function echo(ctx,len=2.2){const r=ctx.sampleRate,n=len*r|0,b=ctx.createBuffer(2,n,r);for(let c=0;c<2;c++){const d=b.getChannelData(c);let y=0;for(let i=0;i<n;i++){const x=i/n,k=.5-.42*x;y+=((Math.random()*2-1)-y)*k;d[i]=y*(1-x)**3*Math.min(1,i/(r*.02))}}const v=ctx.createConvolver();v.buffer=b;return v}

// ---------- creatures and things ----------
const chirps={
 sparrow(s,o,t){for(let i=0,n=2+rand(5)|0;i<n;i++){const f=rand(3600,4300);s.tone(o,t,[[0,f*1.25,0],[.012,f*1.3,1],[.04,f*.82,.8],[.075,f*1.08,0]],{type:'triangle',g:.16});t+=rand(.13,.24)}},
 tit(s,o,t){const f=rand(3700,4400);for(let i=0,n=2+rand(3)|0;i<n;i++){s.tone(o,t,[[0,f,0],[.015,f,1],[.09,f*.99,.8],[.12,f*.98,0]],{g:.15});s.tone(o,t+.15,[[0,f*.76,0],[.015,f*.76,1],[.13,f*.75,.7],[.17,f*.74,0]],{g:.15});t+=.36}},
 robin(s,o,t){for(let i=0,n=5+rand(5)|0;i<n;i++){const f=rand(2300,3900),d=rand(.07,.2),w=rand()<.35;s.tone(o,t,[[0,f,0],[d*.2,f*rand(1,1.25),1],[d*.6,f*rand(.75,1.1),.8],[d,f*rand(.8,1.3),0]],{g:.13,vib:w?[rand(24,34),f*.07]:null});t+=d+rand(.03,.12)}},
 dove(s,o,t){const f=rand(430,500);for(const[d,l,k,a]of[[0,.22,1,.6],[.3,.5,1.12,1],[.9,.3,1,.7],[1.3,.3,.98,.6]])s.tone(o,t+d,[[0,f*k*.92,0],[l*.25,f*k,a],[l*.7,f*k*.98,a*.8],[l,f*k*.9,0]],{type:'triangle',g:.075})},
};
/** Wings: a handful of soft fast flaps getting quieter as the bird leaves. */
const wings=(s,o,t,g=.3)=>{const n=9+rand(6)|0,r=rand(.055,.075);for(let i=0;i<n;i++)s.puff(o,t+i*r*(1+i*.02),{color:'pink',f:rand(700,1100),q:.7,a:.012,d:.04,g:g*(1-i/n)**1.2})};
const gull=(s,o,t,n=3+rand(3)|0)=>{const f=rand(820,960),b=s.filter(o,'bandpass',1900,1.1);for(let i=0;i<n;i++){const k=1-i*.03,d=rand(.26,.34);s.tone(b,t,[[0,f*k*.85,0],[.05,f*k*1.45,1],[d*.5,f*k*1.3,.9],[d,f*k*.8,0]],{type:'sawtooth',g:.16*(1-i*.1),vib:[31,22]});t+=d+rand(.05,.1)}};
const dog=(s,o,t)=>{const f=rand(300,430);for(let i=0,n=2+rand(2)|0;i<n;i++){const b=s.filter(o,'bandpass',f*2.6,1.2);s.tone(b,t,[[0,f*.7,0],[.02,f*1.35,1],[.07,f*1.1,.8],[.14,f*.6,0]],{type:'sawtooth',g:.4});s.puff(b,t,{f:1300,d:.07,g:.2});t+=rand(.24,.42)}};
/** Cloth snapping in the wind. */
const flag=(s,o,t,k=1)=>{for(let i=0,n=4+rand(6)|0;i<n;i++){const a=Math.sin((i+.7)/n*3)*rand(.5,1)*k;s.puff(o,t,{color:'pink',f:rand(260,420),q:.6,a:.014,d:.075,g:.5*a});if(rand()<.45)s.puff(o,t+.012,{f:rand(1500,2300),q:.7,a:.004,d:.03,g:.07*a});t+=rand(.075,.15)}};
/** Stick-slip squeak of wood or metal under load. */
const creak=(s,o,t,f=700,d=.9,g=.2)=>{const a=s.filter(o,'bandpass',f,9),b=s.filter(o,'bandpass',f*1.87,11),r=rand(28,40);for(const e of[a,b])s.tone(e,t,[[0,r*.7,0],[d*.2,r,.8],[d*.55,r*1.7,1],[d*.8,r*1.2,.5],[d,r*.8,0]],{type:'sawtooth',g:g*.55})};
const clank=(s,o,t,f=170,g=.2)=>{s.ring(o,t,[[f,1,.9],[f*2.32,.6,.7],[f*4.1,.35,.4],[f*6.7,.2,.2]],g);s.puff(o,t,{f:1400,d:.03,g:g*.6})};
const chime=(s,o,t)=>{const base=pick([1,1.122]);for(let i=0,n=3+rand(5)|0;i<n;i++){const f=pick([1046,1174,1396,1568,1760])*base;s.ring(o,t,[[f,1,1.8],[f*2.76,.3,.6]],.06*rand(.4,1));t+=rand(.08,.5)}};

// ---------- the crowd: many small voices, baked once ----------
const VOWEL={a:[800,1250,2700],e:[560,1750,2500],o:[430,820,2500],u:[340,760,2300],aw:[620,980,2500]};
/** One person holding a vowel: a rough tone through three mouth shapes. pts = [[seconds, pitch factor, loudness],…]. */
function voice(s,o,t,f0,v,pts,g){const m=s.gain(o,g*1.3),e=s.gain(m,1),k=f0>170?1.14:1;e.gain.value=0;const c=s.ctx.createOscillator();c.type='sawtooth';const d=pts.at(-1)[0];
 pts.forEach(([x,p,a],i)=>{const q=t+x;if(i){c.frequency.exponentialRampToValueAtTime(f0*p*rand(.985,1.015),q);e.gain.linearRampToValueAtTime(a,q)}else{c.frequency.setValueAtTime(f0*p,q);e.gain.setValueAtTime(a,q)}});
 for(let i=0;i<3;i++)c.connect(s.filter(s.gain(e,[1,.7,.25][i]),'bandpass',VOWEL[v][i]*k*rand(.94,1.06),[5,7,8][i]));c.start(t);c.stop(t+d+.02)}
const pitch=()=>rand()<.5?rand(115,185):rand(200,330);
/** The chatter: each person is one running voice whose mouth, pitch and loudness keep moving, so 30 of them stay cheap. */
const murmur=(s,o)=>{for(let i=0;i<30;i++){const c=s.ctx.createOscillator(),f0=pitch(),k=f0>170?1.14:1,e=s.gain(s.pan(o,rand(-.9,.9)),0),fs=[0,1,2].map(j=>s.filter(s.gain(e,[1,.7,.25][j]),'bandpass',VOWEL.a[j]*k,[5,7,8][j])),g=rand(.05,.15);c.type='sawtooth';c.frequency.value=f0;for(const f of fs)c.connect(f);c.start();
 for(let t=rand(1.5);t<10.4;t+=rand(.25,1.6))for(let n=2+rand(8)|0,m=n;n--;){const d=rand(.1,.25),v=VOWEL[pick(['a','e','o','u','aw'])],p=rand(.88,1.16)*(.94+.14*n/m);c.frequency.setTargetAtTime(f0*p,t,.04);fs.forEach((f,j)=>f.frequency.setTargetAtTime(v[j]*k,t,.025));e.gain.setTargetAtTime(g*rand(.5,1),t,.018);e.gain.setTargetAtTime(g*.06,t+d*.65,.03);t+=d}}};
const claps=(s,o,t,n,len,g=.12,shape=x=>1-x)=>{for(let i=0;i<n;i++){const x=rand();s.puff(o,t+x*len,{f:rand(900,2100),q:1.6,a:.001,d:.028,g:g*rand(.4,1)*shape(x)})}};
const whistle=(s,o,t,g=.05)=>{const k=rand(.8,1.15),d=rand(.7,1.3),u=rand(1.1,1.5);s.tone(o,t,[[0,1500*k,0],[.06*d,2100*k,1],[.2*d,2350*k,1],[.26*d,1900*k,.7],[.5*d,1950*k*u,1],[.62*d,1700*k*u,0]],{g})};
const roar=(v,up,dur,n,clap)=>(s,o)=>{for(let i=0;i<n;i++){const p=s.pan(o,rand(-.9,.9)),d=dur*rand(.55,1);voice(s,p,.02+rand()**2*.4,pitch()*1.15,v,[[0,.8,0],[.1+rand(.12),up,1],[d*.55,up*rand(.96,1.06),.75],[d,up*.72,0]],rand(.07,.14))}
 s.puff(o,0,{color:'pink',f:v==='a'?1300:700,q:.6,a:.22,d:dur*.75,g:v==='a'?.19:.1});if(clap){claps(s,o,.25,clap,dur*1.05,.13);for(let i=0;i<clap/70;i++)whistle(s,s.pan(o,rand(-.8,.8)),rand(.2,dur*.6))}};
/** Stamping on wooden stands and clapping: tap, tap, tap-tap-tap. */
const rally=(s,o)=>{const q=.36;for(let r=0;r<2;r++)for(const b of[0,1,2,2.5,3]){const t=.05+(r*4+b)*q;for(let i=0;i<20;i++)s.puff(s.pan(o,rand(-.8,.8)),Math.max(0,t+rand(-.022,.026)),{f:rand(950,1900),q:1.4,a:.001,d:.032,g:rand(.06,.13)});for(let i=0;i<4;i++)s.tone(o,t+rand(.02),[[0,130,0],[.006,115,.8],[.14,58,0]],{g:.16});s.puff(o,t,{color:'pink',type:'lowpass',f:480,d:.1,g:.3})}};
/** Scarves up: the block sings five notes, a little late and a little flat, like people do. */
const chant=(s,o)=>{for(let i=0;i<34;i++){const p=s.pan(o,rand(-.8,.8)),f=pick([110,110,146.8,220,220])*rand(.985,1.015),late=.05+rand(.13),g=rand(.05,.1);let t=late;for(const[n,d]of[[1,.62],[1,.3],[1.335,.62],[1.26,.62],[1.122,1.15]]){voice(s,p,t,f,pick(['o','o','aw']),[[0,n*.96,0],[.06,n,1],[d*.75,n,.85],[d*.97,n*.98,0]],g);t+=d}}s.puff(o,.05,{color:'pink',f:620,q:.6,a:.3,d:2.6,g:.06})};
/** A crowd rising and sitting down again, without an end: the wave carries it round the ground. */
const swell=(s,o)=>{for(let i=0;i<26;i++){const p=s.pan(o,rand(-.7,.7)),f=pitch();for(let t=rand(.6);t<4.2;t+=rand(.8,1.3))voice(s,p,t,f,pick(['o','a','u']),[[0,.85,0],[.25,1.15,1],[.7,1.2,.7],[1,.85,0]],rand(.05,.1))}};
const sprinkler=(s,o)=>{let t=.02;for(let i=0;i<17;i++){s.puff(o,t,{type:'highpass',f:3000,q:.4,a:.006,d:.1,g:.3});s.puff(o,t,{f:1900,q:2,a:.001,d:.018,g:.35});t+=.205}for(let i=0;i<20;i++){s.puff(o,t,{f:2400,q:1.2,a:.002,d:.03,g:.22});t+=.052}};
const crickets=(s,o)=>{for(let i=0;i<7;i++){const p=s.pan(o,rand(-.95,.95)),f=rand(4100,4900),g=rand(.012,.05),gap=8/(10+(rand(6)|0));for(let t=rand(gap);t<8;t+=gap)for(let k=0;k<3;k++)s.tone(p,t+k*.036,[[0,f,0],[.007,f,1],[.018,f*.99,.8],[.028,f*.98,0]],{g})}};
const lapping=(s,o)=>{for(let t=.1;t<10;t+=rand(.5,1.2)){const p=s.pan(o,rand(-.7,.7));s.puff(p,t,{color:'pink',f:rand(300,480),f2:rand(620,950),q:1.1,a:rand(.12,.28),d:rand(.3,.6),g:rand(.25,.55)});for(let i=rand(4)|0;i--;){const f=rand(420,900),q=t+rand(.1,.6);s.tone(p,q,[[0,f,0],[.012,f*1.1,1],[.06,f*1.7,0]],{g:rand(.02,.05)})}}};

/** Where a map says a thing is: L.sounds={sprinkler:[[x,y,z],…]} (optional), else my own guess. */
const where=(k,...d)=>{const a=G.level?.sounds?.[k];return a?.length?a.slice(0,4).map(p=>({x:p[0],y:p[1],z:p[2]})):d};
// ---------- the five places. bed: runs all the time. acts: [min gap, max gap, what, wild (goes quiet in a fight)]. boom: answer to a near explosion ----------
const ring=(k=.8,y=6)=>{const a=rand(TAU);return{x:Math.sin(a)*cur.size*k,y:y+rand(4),z:Math.cos(a)*cur.size*k}};       // a random place around the arena
const PLACES={
 Castle:{echo:.3,
  bed(s,o){const w=s.loop(o.air,'pink',{f:520,g:.12}),l=s.loop(o.air,'white',{type:'bandpass',f:3600,q:.5,g:.006});return g=>{o.to(w.g,.07+g*.13);o.to(w.f,380+g*420);o.to(l.g,.003+g*.014)}},
  acts:[[1.6,5,(s,o,t)=>chirps[pick(['sparrow','sparrow','tit','robin'])](s,o.at(ring(.9,7),2.1,.5),t),1],[3,9,(s,o,t)=>chirps.robin(s,o.at(ring(1.1,9),2,.8),t),1],[14,30,(s,o,t)=>chirps.dove(s,o.at(ring(.6,9),3,.5),t),1],
   [1.2,3.6,(s,o,t)=>{if(o.gust>.3)flag(s,o.at(ring(.85,7),2.6,.25),t,.3+o.gust)}],[16,38,(s,o,t)=>creak(s,o.at(ring(.7,4),2.2,.3),t,pick([520,640,810]),rand(.7,1.2),.35)],
   [50,95,(s,o,t)=>{const p=o.at({x:0,y:16,z:-cur.size},3,.9,9);for(let i=0;i<2;i++)s.ring(p,t+i*2.1,[[196,.8,3.6],[392,1,3],[466,.6,2.4],[588,.4,1.8],[784,.3,1.2]],.16)}]],
  boom(s,o,t){for(let i=0;i<4;i++)wings(s,o.at(ring(.45,5),3.2,.3),t+.15+rand(.5));chirps.sparrow(s,o.at(ring(.6,7),3,.6),t+.3)}},
 NeonYard:{echo:.5,
  bed(s,o,B){where('water',{x:cur.size*1.2,y:0,z:0},{x:-cur.size*1.2,y:0,z:cur.size*.5}).forEach((p,i)=>s.play(o.spot(p,2),B.lapping,{g:.5-i*.1,rate:1-i*.13}));const h=s.filter(o.air,'lowpass',240);s.drone(h,'sawtooth',55,.02,.5,.07);s.drone(h,'triangle',82.7,.018,.4,.11);
   for(const p of where('sign',{x:-6,y:4,z:-8}))s.drone(s.filter(o.spot(p,.9),'bandpass',1300,1.5),'sawtooth',100,.05,.3,.37);const w=s.loop(o.air,'pink',{f:420,g:.07});return g=>{o.to(w.g,.05+g*.1);o.to(w.f,300+g*380)}},
  acts:[[7,18,(s,o,t)=>creak(s,o.at(ring(.7,5),2.6,.5),t,pick([330,420,560]),rand(1,1.8),.35)],[9,24,(s,o,t)=>{const p=o.at(ring(.9,3),2.4,.7);clank(s,p,t,rand(130,210),.09);if(rand()<.4)clank(s,p,t+rand(.25,.5),rand(130,210),.045)}],
   [12,28,(s,o,t)=>gull(s,o.at(ring(1.2,12),2.2,.8),t),1],[10,20,(s,o,t)=>{const p=o.at({x:cur.size*1.7,y:1,z:-14},3,.8,6);for(let i=0;i<2;i++)s.ring(p,t+i*rand(.7,1.1),[[610,1,2.6],[1010,.5,1.6],[1660,.3,.9]],.1*(1-i*.4))}],
   [2.5,6,(s,o,t)=>{if(o.gust>.4){const p=o.at(ring(.9,9),2,.4);for(let i=0;i<5;i++)s.ring(p,t+i*rand(.12,.24),[[2350,1,.12],[3900,.5,.07]],.05*o.gust)}}],
   [38,80,(s,o,t)=>{const p=s.filter(o.at({x:cur.size*2,y:4,z:rand(-30,30)},4,1,8),'lowpass',420);for(const f of[82.4,110,123.5])s.tone(p,t,[[0,f*.97,0],[.35,f,1],[2.3,f,.9],[3.1,f*.96,0]],{type:'sawtooth',g:.2})}]],
  boom(s,o,t){for(let i=0;i<3;i++)clank(s,o.at(ring(.6,3),2.6,.7),t+.12+i*rand(.1,.2),rand(110,190),.07/(1+i*.5));gull(s,o.at(ring(.8,12),2.4,.8),t+.6,5)}},
 FrostLine:{echo:.65,
  bed(s,o){const lo=s.loop(o.air,'brown',{f:300,g:.05}),mid=s.loop(o.air,'pink',{type:'bandpass',f:600,q:.8,g:.09}),h1=s.loop(o.spot({x:-cur.size,y:8,z:-cur.size*.6},1.6),'pink',{type:'bandpass',f:620,q:16,g:.3}),h2=s.loop(o.spot({x:cur.size,y:8,z:cur.size*.5},1.6),'pink',{type:'bandpass',f:930,q:20,g:.2}),sn=s.loop(o.air,'white',{type:'highpass',f:5200,g:.004});
   s.drone(s.filter(o.spot({x:0,y:7,z:0},1.4),'lowpass',300),'sawtooth',61,.045,.35,.21);
   return g=>{o.to(lo.g,.035+g*.07);o.to(mid.g,.02+g*.075);o.to(mid.f,430+g*560);o.to(h1.g,g*1.5);o.to(h1.f,480+g*330,1.4);o.to(h2.g,g*g*1.3);o.to(h2.f,760+g*420,1.9);o.to(sn.g,.001+g*.009)}},
  acts:[[8,17,(s,o,t)=>{const p=o.at({x:0,y:8,z:rand(-12,12)},1.3,.5);for(const d of[0,.17]){clank(s,p,t+d,240,.06);s.tone(p,t+d,[[0,150,1],[.09,70,0]],{g:.25})}creak(s,p,t+.3,900,.5,.12)}],
   [16,36,(s,o,t)=>{const p=o.at(ring(1.1,0),2.6,1);for(let i=0;i<2;i++){s.tone(p,t,[[0,2600,0],[.004,2400,1],[.05,900,.7],[.16,420,.4],[.42,210,0]],{g:.12/(1+i)});t+=rand(.1,.3)}}],
   [9,22,(s,o,t)=>s.puff(o.at(ring(.8,3),2.6,.3),t,{color:'pink',type:'lowpass',f:900,f2:320,a:.05,d:.45,g:.3})],[10,26,(s,o,t)=>creak(s,o.at(ring(.6,3),2.2,.3),t,pick([410,530]),rand(.6,1),.28)],
   [18,40,(s,o,t)=>chirps.tit(s,o.at(ring(1.1,8),2.2,.8),t),1]],
  boom(s,o,t){const p=o.at(ring(1.5,14),2.2,.8,7);s.puff(p,t+.35,{color:'brown',type:'lowpass',f:190,f2:90,a:.9,d:3.4,g:.2});s.puff(p,t+.6,{color:'pink',f:700,f2:300,a:1.1,d:2.4,g:.1})}},
 Suburb:{echo:.18,
  bed(s,o,B){s.play(o.wild,B.crickets,{g:.55});s.play(o.wild,B.crickets,{g:.3,rate:.93});const n=cur.size;where('sprinkler',{x:n*.55,y:.4,z:n*.45},{x:-n*.6,y:.4,z:-n*.4}).forEach((p,i)=>s.play(o.spot(p,2.4),B.sprinkler,{g:.22-i*.03,rate:1-i*.055}));
   const w=s.loop(o.air,'pink',{f:600,g:.05}),l=s.loop(o.air,'white',{type:'bandpass',f:3000,q:.5,g:.005});return g=>{o.to(w.g,.035+g*.08);o.to(w.f,420+g*420);o.to(l.g,.003+g*.014)}},
  acts:[[2.5,8,(s,o,t)=>chirps[pick(['sparrow','tit','robin'])](s,o.at(ring(.9,6),1.8,.35),t),1],[9,22,(s,o,t)=>chime(s,o.at({x:cur.size*.35,y:4,z:-cur.size*.3},2.2,.3),t)],[22,50,(s,o,t)=>dog(s,o.at(ring(1.8,1),1.5,.7),t)],
   [35,70,(s,o,t)=>{const d=rand(8,13),b=s.filter(o.at(ring(1.9,1),2,.4,d+2),'lowpass',620);for(const f of[74,111.5])s.tone(b,t,[[0,f*.5,0],[1,f,.8],[d*.4,f*1.05,1],[d*.5,f*.9,1],[d*.8,f*1.04,.8],[d,f*.55,0]],{type:'sawtooth',g:.12,vib:[9,3]})}],[14,30,(s,o,t)=>creak(s,o.at(ring(.5,3),2,.2),t,pick([760,980]),rand(.5,.8),.25)]],
  boom(s,o,t){dog(s,o.at(ring(1.4,1),1.8,.6),t+.45);if(rand()<.6)dog(s,o.at(ring(1.7,1),1.4,.8),t+1.3);for(let i=0;i<2;i++)wings(s,o.at(ring(.45,5),2.8,.2),t+.15+rand(.4))}},
 Stadium:{echo:.35,
  bed(s,o,B){const a=s.play(o.air,B.murmur,{g:.5}),b=s.play(s.filter(o.air,'lowpass',1500),B.murmur,{g:.4,rate:.89}),c=s.loop(o.air,'pink',{type:'bandpass',f:750,q:.5,g:.04}),f=s.loop(o.spot({x:0,y:2,z:cur.size*.8},1.6),'pink',{type:'bandpass',f:310,q:1.5,g:.16});
   return g=>{const h=cur.heat;o.to(a,.32+h*.55,.5);o.to(b,.3+h*.5,.5);o.to(c.g,.025+g*.02+h*.1,.5);o.to(c.f,650+h*500,.5)}},
  acts:[[1.5,5,(s,o,t)=>{if(o.gust>.35)flag(s,o.at(ring(1,8),2,.3),t,.3+o.gust)}],[7,16,(s,o,t)=>whistle(s,o.at(ring(1.1,5),2.4,.5),t,.05)],[6,15,(s,o,t)=>claps(s,o.at(ring(1.1,4),2.6,.4),t,14,1.6,.16,x=>Math.sin(x*3.1))],[14,30,(s,o,t)=>creak(s,o.at(ring(1,3),2.2,.3),t,pick([380,470]),rand(.5,.9),.3)]],
  boom(){}},
};
const BAKES={NeonYard:{lapping:[10,lapping,'add']},Suburb:{sprinkler:[4.56,sprinkler,'add'],crickets:[8,crickets,'add']},
 Stadium:{murmur:[9,murmur,'fade'],yeah:[2.4,roar('a',1.25,1.9,46,150)],ovation:[5.2,roar('a',1.3,4.4,60,700)],ooh:[1.7,roar('u',1.18,1.2,40,0)],aww:[1.9,roar('aw',.88,1.4,40,0)],rally:[3.3,rally],chant:[3.8,chant],swell:[4,swell,'fade']}};

// ---------- running one place ----------
let cur=null,timer=0,want=null,starting=0;
const H={},pos=new Vector3(),ray=new Vector3(),UPS=[[0,1,0],[.6,.8,0],[-.3,.8,.52],[-.3,.8,-.52]];
class Scene{
 constructor(ctx,dest,id,B){Object.assign(this,{ctx,id,B,def:PLACES[id],spots:[],heat:0,fear:0,cover:0,size:24,wind:.4,windNext:0,last:0,boomNext:0,level:0});const s=this.s=new Synth(ctx);
  this.out=s.gain(dest,0);this.roof=s.filter(this.out,'lowpass',18000,.3);const o=this;o.air=s.filter(this.roof,'highpass',95,.5);o.wild=s.gain(this.roof);o.wet=echo(ctx);o.wet.connect(s.gain(this.roof,o.def.echo*1.6));o.gust=.4;o.next=o.def.acts.map(a=>ctx.currentTime+rand(.3,a[1]*.7))}
 begin(){this.wave=this.def.bed(this.s,this,this.B)}
 to(p,v,k=.9){p.setTargetAtTime(v,this.ctx.currentTime+(this.off||0),k)}
 /** A place in the world to play into: pans and fades as you turn and move. life = seconds until it is removed. */
 spot(p,vol=1,wet=0,life=1e9,to=this.roof){const s=this.s,c=this.ctx.createStereoPanner(),g=s.gain(c,0),lp=s.filter(g,'lowpass',9000,.3),inp=s.gain(lp,1),q={p,vol,g,c,lp,inp,end:this.ctx.currentTime+(this.off||0)+life,fresh:1};c.connect(to);if(wet){q.wet=s.gain(this.wet,wet*vol*.35);inp.connect(q.wet)}this.spots.push(q);this.place(q,this.ctx.currentTime+(this.off||0));return inp}
 at(p,vol=1,wet=0,life=7){return this.spot(p,vol,wet,life,this.acting?this.wild:this.roof)}
 place(q,n){if(q.crowd)return;const h=hear(q.p,H),d=h.d,v=q.vol/(1+d*.09),a=h.pan,f=9000/(1+d*.03);
  if(q.fresh){q.fresh=0;q.g.gain.setValueAtTime(v,n);q.c.pan.setValueAtTime(a,n);q.lp.frequency.setValueAtTime(f,n)}else{q.g.gain.setTargetAtTime(v,n,.07);q.c.pan.setTargetAtTime(a,n,.07);q.lp.frequency.setTargetAtTime(f,n,.1)}}
 /** Called ten times a second: wind, roof, fear, spots, and the events of the next moment. */
 update(){const n=this.ctx.currentTime+(this.off||0),dt=clamp(n-this.last,0,1);this.last=n;
  if(n>this.windNext){this.windNext=n+rand(2.2,6);this.wind=rand()**1.3}this.gust+=(this.wind-this.gust)*(1-Math.exp(-dt*.8));this.wave?.(this.gust);const w0=this.walk;if(w0){const a=(n-w0.n)/w0.dur*TAU+Math.PI;if(n>w0.n+w0.dur+1.5)this.walk=null;else{w0.p.x=Math.sin(a)*this.size;w0.p.z=Math.cos(a)*this.size}}
  this.heat*=Math.exp(-dt/14);this.fear=Math.max(0,this.fear-dt/6);
  this.to(this.wild.gain,1-.85*clamp(this.fear*1.3,0,1),this.fear>.6?.12:1);
  const w=G.world,c=earAt(this.turn=((this.turn|0)+1)%people());if(w?.ray&&c&&!this.off){let h=0;pos.set(c.x,c.y,c.z);for(const u of UPS)try{if(w.ray(pos,ray.set(...u),14))h+=.25}catch{}this.cover+=((h>.6?1:h*.5)-this.cover)*.25/people()}
  this.to(this.roof.frequency,18000*(1-this.cover)**2.6+850,.25);
  const v=LEVEL*(1-this.cover*.35)*(G.paused?.25:1);if(Math.abs(v-this.level)>.004){this.level=v;this.to(this.out.gain,v,this.born?.25:.8);this.born=1}
  for(let i=this.spots.length;i--;){const q=this.spots[i];if(q.end<n&&!this.off){q.c.disconnect();q.wet?.disconnect();this.spots.splice(i,1)}else this.place(q,n)}
  this.def.acts.forEach((a,i)=>{if(this.next[i]>n+AHEAD)return;const t=Math.max(n+.02,this.next[i]);this.next[i]=t+rand(a[0],a[1])*(a[3]?1+this.fear:1);if(a[3]&&this.fear>.45)return;this.acting=a[3];a[2](this.s,this,t);this.acting=0})}
 boom(){const n=this.ctx.currentTime+(this.off||0);if(n<this.boomNext)return;this.boomNext=n+rand(5,8);this.def.boom(this.s,this,n)}
 /** Fade away and free everything. */
 end(k=.35){this.out.gain.cancelScheduledValues(this.ctx.currentTime);this.out.gain.setTargetAtTime(0,this.ctx.currentTime,k);setTimeout(()=>{this.s.stop();this.out.disconnect();this.wet.disconnect();this.spots.length=0},k*6000)}
}
/** Waits for the loops only; the crowd's shouts drop in when ready (all = wait for everything). */
const bakes=async(ctx,id,all)=>{const o={},L=Object.entries(BAKES[id]||{}).map(([k,[d,f,w]])=>[w,()=>bake(k,ctx,d,f,w).then(b=>{o[k]=b})]);await Promise.all(L.filter(l=>l[0]).map(l=>l[1]()));const rest=(async()=>{for(const l of L)if(!l[0])await l[1]()})().catch(e=>console.warn('ambience '+id,e));if(all)await rest;return o};
function sizeOf(level){const g=level?.collision;if(!g)return 24;g.boundingBox||g.computeBoundingBox();const b=g.boundingBox;return clamp(Math.min(b.max.x-b.min.x,b.max.z-b.min.z)/2,14,34)}
async function start(ctx,id){starting=1;try{const B=await bakes(ctx,id);if(want===id&&!cur){cur=new Scene(ctx,sfxBus()||ctx.destination,id,B);cur.size=sizeOf(G.level);cur.begin()}}catch(e){console.warn('ambience '+id,e);want=null}starting=0}
function tick(){if(want&&G.phase==='menu')stop();const ctx=actx();if(!want){clearInterval(timer);timer=0;return}if(!ctx||ctx.state!=='running')return;if(cur&&cur.id!==want){cur.end();cur=null}if(!cur){if(!starting)start(ctx,want);return}cur.update()}
export function stop(){want=null;cur?.end();cur=null}
bus.on('levelready',e=>{const m=e?.level?.map,id=m?.id||Object.keys(G.maps||{}).find(k=>G.maps[k]===m)||G.playOpts?.map;want=PLACES[id]?id:null;if(cur&&(cur.id!==want)){cur.end();cur=null}if(cur){cur.heat=cur.fear=0}if(!timer&&want)timer=setInterval(tick,TICK)});
bus.on('menu',stop);

// ---------- the place answers what happens ----------
const near=(p,r)=>p?clamp(1-hear(p,H).d/r,0,1):0,ours=a=>!!a&&(a.isMe||!!seatOf(a));
bus.on('shot',e=>{if(cur)cur.fear=Math.max(cur.fear,Math.min(1,cur.fear+.05+near(e.pos,30)*.25))});
bus.on('explode',e=>{if(!cur)return;const k=near(e.pos,45);if(k<=0)return;cur.fear=Math.max(cur.fear,.4+k*.6);if(k>.3)cur.boom()});
/** The crowd shouts: name = yeah | ooh | aww | rally | chant | ovation. at: the side that saw it best is the loudest. */
let lastShout=0;
function react(name,g,delay=.12,at){const c=cur;if(!c?.B?.[name])return;const n=c.ctx.currentTime+(c.off||0),beat=name==='rally';if(!beat&&n-lastShout<.35&&g<1)return;if(!beat)lastShout=n;const p=c.s.pan(c.roof,at?clamp(hear(at,H).pan*.55,-.6,.6):0);c.s.play(p,c.B[name],{g:g*(beat?.4:.62),rate:beat?1:name==='chant'?rand(.98,1.02):rand(.94,1.06),loop:false,t:n+Math.max(.01,delay)});c.spots.push({p:{x:0,y:4,z:0},vol:1,g:p,end:n+delay+7,c:p,lp:c.roof,crowd:1})}
function heat(k){if(cur)cur.heat=Math.min(1,cur.heat+k)}
/** The wave: one swell that walks round the ground with the people who stand up. */
function roundTheGround(dur){const c=cur;if(!c?.B?.swell)return;const n=c.ctx.currentTime+(c.off||0),p={x:0,y:5,z:-c.size},o=c.spot(p,2.2,.4,dur+3),g=c.s.gain(o,0),s=c.ctx.createBufferSource();s.buffer=c.B.swell;s.loop=true;s.connect(g);g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(.8,n+1.2);g.gain.setValueAtTime(.8,n+dur-.6);g.gain.linearRampToValueAtTime(0,n+dur+1.2);s.start(n);s.stop(n+dur+1.4);c.walk={p,n,dur}}
bus.on('crowd',e=>{if(!cur)return;const mine=ours(e.a)&&e.v!==e.a,k=e.power,d=(e.delay||0)+.12;heat(e.what==='wave'?.1:k*.32);
 if(e.what==='cheer'){if(k>2){react('ovation',1.2,.15);if(e.a&&!ours(e.a))react('ovation',.8,.9)}
  else if(ours(e.v)&&!mine)react('aww',.8,d,e.pos);else{const g=clamp((mine?.5:.16)+k*.6,.3,1.25);if(e.loud==='ooh'){react('ooh',mine?1:.55,d,e.pos);if(mine)setTimeout(()=>react('yeah',.7,0,e.pos),420)}else react('yeah',g,d,e.pos)}}
 else if(e.what==='ooh')react(e.v?'aww':'ooh',clamp(k*.8,.3,.8),d,e.pos);
 else if(e.what==='scarf'){react('chant',ours(e.a)?1.6:1.15,d+.5,e.pos)}
 else if(e.what==='clap'){for(let i=0;i*2.88<e.dur-1;i++)react('rally',.95,(e.beat??.1)+i*2.88)}
 else if(e.what==='wave')roundTheGround(e.dur)});

/** For checking by ear or picture: render a place offline. hits = [[seconds,()=>…],…] run at those moments. */
export async function preview(id,secs=20,hits=[]){const keep=cur,ctx=new OfflineAudioContext(2,secs*44100,44100),B=await bakes(ctx,id,1);cur=new Scene(ctx,ctx.destination,id,B);cur.begin();for(let t=0;t<secs;t+=.1){cur.off=t;for(const h of hits)if(h[0]>=t&&h[0]<t+.1)h[1]();cur.update()}const b=await ctx.startRendering();cur=keep;return b}
