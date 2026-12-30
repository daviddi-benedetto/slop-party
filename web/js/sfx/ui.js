// Menu, card, announcer, shrine and health sounds: marimba, wood blocks, toy glockenspiel, timpani, and a muted trumpet that "talks".
// Everything is in C major pentatonic, so any two of these sounds agree with each other. Stingers queue up instead of piling up.
import {defSound,play,duck,actx,hear,people} from '../audio.js';import {bus,clamp,rand} from '../util.js';import {G} from '../game/state.js';import {seats,seatOf} from '../game/seats.js';import {WEAPONS} from '../weapons/index.js';
let cardById=null;import('../game/stats.js').then(m=>cardById=m.cardById).catch(()=>{});
const N=m=>440*2**((m-69)/12),SCALE=[0,2,4,7,9],P=(i,root=72)=>N(root+12*Math.floor(i/5)+SCALE[(i%5+5)%5]);   // P(i): i-th pentatonic note above C5

// ---------- instruments: (voice, Hz, start, level) ----------
/** A mallet instrument: partials [ratio, length s, level]; those too high to hear (or to synthesise) are left out. */
const bar=(v,f,d,g,parts)=>{for(const[r,t,l]of parts)if(f*r<15000)v.tone({f:f*r,t,g:g*l,delay:d,a:r>1?.001:.0015});return v};
/** Wood block / xylophone bar: short, dry, bright. */
const wood=(v,f,d=0,g=.3)=>bar(v,f,d,g,[[1,.07+26/f,1],[3.01,.045,.38],[6.6,.016,.16]]).noise({f:Math.min(f*3.5,5200),q:1.1,t:.011,g:g*.8,delay:d});
/** Marimba: round body, soft mallet. */
const mar=(v,f,d=0,g=.35,len=1)=>bar(v,f,d,g,[[1,len*(.2+110/f),1],[3.95,.11,.26],[9.3,.03,.08]]).noise({f:850,q:.7,t:.016,g:g*.55,delay:d});
/** Toy glockenspiel: little metal bars. */
const glock=(v,f,d=0,g=.14,len=1)=>bar(v,f,d,g,[[1,.85*len,1],[2.76,.3*len,.4],[5.4,.07,.2]]);
/** Timpani: pitched skin with weight under it. */
const timp=(v,f,d=0,g=.6,len=1)=>v.tone({f:f*1.16,f2:f,t:.5*len,g,delay:d,a:.002}).tone({f:f*1.5,t:.26*len,g:g*.36,delay:d}).tone({f:f*1.99,t:.17*len,g:g*.22,delay:d}).noise({type:'lowpass',f:520,f2:120,t:.07,g:g*.9,delay:d});
const crash=(v,d=0,g=.16,t=1.1)=>v.noise({type:'highpass',f:4800,f2:7600,t,g,delay:d,a:.002}).noise({f:3300,q:.5,t:t*.35,g:g*.7,delay:d});
/** Thick card hitting a wooden table. */
const slap=(v,d=0,g=1)=>v.sample('card',{g:.55*g,delay:d}).noise({f:2100,f2:900,q:.7,t:.035,g:.5*g,delay:d}).thump(.62*g,165,.12,d).tone({f:410,f2:330,t:.05,g:.2*g,delay:d});
const gain=(c,g)=>{const n=c.createGain();n.gain.value=g;return n};
/** Brass section note: saws through a filter that opens with the breath, a scoop in, late vibrato, optional fall-off. o:{t,g,bright,fall (semitones),scoop} */
function brass(v,f,d,{t=.3,g=.2,bright=7,fall=0,scoop=.95}={}){const c=actx(),s=v.t+d,e=c.createGain(),lp=c.createBiquadFilter(),end=s+t;
 lp.type='lowpass';lp.Q.value=1.4;lp.frequency.setValueAtTime(f*1.3,s);lp.frequency.exponentialRampToValueAtTime(Math.min(f*bright,9000),s+.045);lp.frequency.exponentialRampToValueAtTime(Math.min(f*bright*.55,7000),s+.16);lp.frequency.exponentialRampToValueAtTime(f*1.6,end+.06);
 e.gain.setValueAtTime(.0001,s);e.gain.linearRampToValueAtTime(g,s+.018);e.gain.linearRampToValueAtTime(g*.72,s+.1);e.gain.setValueAtTime(g*.72,Math.max(s+.1,end-.03));e.gain.exponentialRampToValueAtTime(.0001,end+.09);
 const vib=c.createOscillator(),vg=c.createGain();vib.frequency.value=5.6;vg.gain.setValueAtTime(0,s);vg.gain.setValueAtTime(0,s+.2);vg.gain.linearRampToValueAtTime(f*.011,s+.5);vib.connect(vg);vib.start(s);vib.stop(end+.1);
 for(const[r,l,ty]of[[1.0035,.5,'sawtooth'],[.9965,.5,'sawtooth'],[1,.22,'square']]){const o=c.createOscillator(),og=gain(c,l);o.type=ty;o.frequency.setValueAtTime(f*r*scoop,s);o.frequency.exponentialRampToValueAtTime(f*r,s+.045);
  if(fall){o.frequency.setValueAtTime(f*r,Math.max(s+.05,end-.2));o.frequency.exponentialRampToValueAtTime(f*r*2**(-fall/12),end+.08)}vg.connect(o.frequency);o.connect(og);og.connect(lp);o.start(s);o.stop(end+.1)}
 lp.connect(e);e.connect(v.g);v.noise({f:f*3,q:.8,t:.03,g:g*.35,delay:d});return v}
const chord=(v,ns,d,o)=>{for(const n of ns)brass(v,N(n),d+rand(.006),o);return v};
// The announcer: a trumpet with a plunger mute, shaped by two moving formants, so it nearly says the word.
const VOW={oo:[330,820],oh:[480,860],ah:[760,1220],eh:[560,1750],ee:[320,2250],uh:[600,1100],mm:[250,900]};
/** talk(v,[[start,length,midi,'ah>ee',consonant,glideToMidi]…],level). Consonants: t (tick), f (breath), b (lip pop), s (hiss after). */
function talk(v,syl,g=.5){const c=actx();for(const[d,t,m,vow,con,m2]of syl){const s=v.t+d,[A,B]=vow.split('>').map(x=>VOW[x]),Z=B||A,f=N(m),o=c.createOscillator(),o2=c.createOscillator(),src=gain(c,1),e=c.createGain();
  o.type='sawtooth';o2.type='square';o.frequency.setValueAtTime(f*.93,s);o.frequency.exponentialRampToValueAtTime(f,s+.04);o2.frequency.setValueAtTime(f*.93,s);o2.frequency.exponentialRampToValueAtTime(f*1.004,s+.04);
  if(m2){for(const x of[o,o2]){x.frequency.setValueAtTime(f,s+t*.45);x.frequency.exponentialRampToValueAtTime(N(m2),s+t)}}
  if(t>.3){const l=c.createOscillator(),lg=c.createGain();l.frequency.value=6;lg.gain.setValueAtTime(0,s+.14);lg.gain.linearRampToValueAtTime(f*.022,s+t);l.connect(lg);lg.connect(o.frequency);lg.connect(o2.frequency);l.start(s);l.stop(s+t+.1)}
  const q=gain(c,.35);o.connect(src);o2.connect(q);q.connect(src);
  [[0,4,.8],[1,7,1.7]].forEach(([i,Q,l])=>{const b=c.createBiquadFilter(),bg=gain(c,l);b.type='bandpass';b.Q.value=Q;b.frequency.setValueAtTime(A[i]*.75,s);b.frequency.exponentialRampToValueAtTime(A[i],s+.05);b.frequency.setValueAtTime(A[i],s+t*.35);b.frequency.exponentialRampToValueAtTime(Z[i],s+t*.85);src.connect(b);b.connect(bg);bg.connect(e)});
  const body=c.createBiquadFilter(),bg=gain(c,.16);body.type='lowpass';body.frequency.value=f*2.2;src.connect(body);body.connect(bg);bg.connect(e);
  const G2=g*1.25;e.gain.setValueAtTime(.0001,s);e.gain.linearRampToValueAtTime(G2,s+.02);e.gain.linearRampToValueAtTime(G2*.8,s+t*.7);e.gain.exponentialRampToValueAtTime(.0001,s+t+.05);e.connect(v.g);for(const x of[o,o2]){x.start(s);x.stop(s+t+.07)}
  if(con==='t')v.noise({type:'highpass',f:3200,t:.026,g:g*.7,delay:Math.max(0,d-.018)});if(con==='f')v.noise({f:3800,q:.6,t:.08,g:g*.4,delay:Math.max(0,d-.05),a:.03});if(con==='b')v.tone({f:190,f2:90,t:.05,g:g*.9,delay:d});if(con==='s')v.noise({f:6200,q:.9,t:.1,g:g*.4,delay:d+t*.9,a:.02})}return v}
// The small wooden room for stingers: a tap of space makes them sound produced. A browser needs 4 to 40 ms to make one echo (ConvolverNode), so there are four, made behind the loading picture and used in turn.
const halls=[];let hall=0;
function halls4(c){if(halls[0]?.context===c)return;halls.length=0;const n=c.sampleRate*.75|0,IR=c.createBuffer(2,n,c.sampleRate);for(let ch=0;ch<2;ch++){const d=IR.getChannelData(ch);let y=0;for(let i=0;i<n;i++){const t=i/n,k=.75-.6*t;y+=((Math.random()*2-1)-y)*k;d[i]=i<c.sampleRate*.008?0:y*(1-t)**3.4}}
 for(let i=0;i<4;i++){const v=c.createConvolver();v.buffer=IR;halls.push(v)}}
for(const e of['levelready','menu'])bus.on(e,()=>{const c=actx();if(c)halls4(c)});
/** Puts the room around everything the voice plays from now on. */
function room(v,wet=.22){const c=actx();halls4(c);const dry=v.g,inp=gain(c,1),cv=halls[hall++%4],w=gain(c,wet);cv.disconnect();inp.connect(dry);inp.connect(cv);cv.connect(w);w.connect(dry);v.g=inp;return v}

// ---------- menus ----------
const U={bus:'ui'};let walk=2;
defSound('ui.hover',v=>{walk=clamp(walk+(Math.random()<.5?-1:1)*(Math.random()<.3?2:1),0,6);wood(v,P(walk),0,.17)},{...U,vol:.55,min:.035});              // wanders the scale, so sweeping over a menu plays a small tune
defSound('ui.click',v=>{wood(v,P(1,60),0,.42);v.sample('tick',{g:.25,rate:1.1}).thump(.34,190,.07).tone({f:1250,f2:900,t:.022,g:.1,delay:.045})},{...U,vol:.85,min:.04});   // down, then the small release of the key
defSound('ui.confirm',v=>{room(v,.14);v.thump(.6,150,.13).sample('wood',{g:.3});mar(v,P(0),0,.32);mar(v,P(3),.075,.34);mar(v,P(5),.15,.4);glock(v,P(5,84),.15,.07)},{...U,vol:.9,min:.12});
defSound('ui.back',v=>{wood(v,P(3,60),0,.36);wood(v,P(0,60),.07,.42);v.thump(.25,130,.08,.07)},{...U,vol:.8,min:.06});
defSound('ui.tick',v=>{const f=rand(1500,1650);v.tone({f,t:.022,g:.2,a:.001}).noise({f:3600,q:1.6,t:.009,g:.35}).tone({f:f*.4,t:.03,g:.16})},{...U,vol:.6,min:.028});
defSound('ui.toggle',(v,e)=>{const on=e?.on!==false;v.noise({f:2400,q:1,t:.012,g:.4});wood(v,P(on?1:3),.0,.26);wood(v,P(on?3:1),.055,.32)},{...U,vol:.8,min:.06});
defSound('ui.open',v=>{v.noise({f:500,f2:1900,q:.8,t:.1,g:.2,a:.03});wood(v,P(0,60),.0,.3);wood(v,P(2,60),.045,.3);wood(v,P(4,60),.09,.34)},{...U,vol:.75,min:.1});
defSound('ui.close',v=>{v.noise({f:1700,f2:420,q:.8,t:.09,g:.2,a:.01});wood(v,P(4,60),0,.3);wood(v,P(1,60),.05,.36);v.thump(.35,130,.08,.05)},{...U,vol:.75,min:.1});
defSound('ui.error',v=>{for(const d of[0,.095])v.tone({type:'triangle',f:155,f2:138,t:.085,g:.5,delay:d}).noise({f:420,q:1.5,t:.03,g:.55,delay:d})},{...U,vol:.8,min:.2});
defSound('ui.notice',v=>{mar(v,P(2),0,.26);mar(v,P(4),.09,.3)},{...U,vol:.7,min:.5});

// ---------- people sitting down and getting up, and the cursor ----------
// Six people, six notes that climb: C D E G A C. Everybody already on the sofa answers softly under the new one, so a full sofa is a full chord.
const HELLO=i=>P(clamp(i,0,5),72);
defSound('ui.join',(v,e)=>{const i=e?.i||0,f=HELLO(i);room(v,.16);v.tone({f:260,f2:900,t:.05,g:.4}).noise({f:1700,f2:700,t:.03,g:.4}).thump(.5,150,.12);   // a cork pops: somebody is here
 mar(v,f*.75,.05,.2);mar(v,f,.12,.42,1.2);glock(v,f*2,.12,.07);for(const k of e?.others||[])mar(v,HELLO(k)/2,.27+k*.012,.13,1.3)},{...U,vol:.85,min:.08});
/** The same note, going down the stairs. */
defSound('ui.leave',(v,e)=>{const f=HELLO(e?.i||0);room(v,.12);mar(v,f,0,.3);mar(v,f*.75,.09,.28);mar(v,f*.5,.19,.34,1.2);v.noise({f:900,f2:300,q:.8,t:.14,g:.16,delay:.12,a:.03}).thump(.4,120,.1,.2)},{...U,vol:.75,min:.08});
/** The gamepad cursor's button going down: a tiny switch. The thing it presses makes its own click right after. A hair higher for each next person. */
defSound('ui.press',(v,e)=>{const k=1+.07*(e?.seat?.i||0);v.noise({f:2900*k,q:1.8,t:.01,g:.5}).tone({type:'triangle',f:880*k,f2:620*k,t:.022,g:.24}).tone({f:210*k,f2:140*k,t:.03,g:.28})},{...U,vol:.65,min:.04});
/** The cursor slides onto something it can press: softer than ui.hover, because it happens all the time. */
defSound('ui.point',(v,e)=>{const f=P(2+(e?.seat?.i||0),72);v.tone({f,t:.028,g:.12}).noise({f:2400,q:1.4,t:.007,g:.12})},{...U,vol:.5,min:.05});

// ---------- cards ----------
const RAR={common:0,rare:1,epic:2};
/** 0 common, 1 rare, 2 epic, 3 the best guns. Reads e.rarity, or looks the card or weapon up by e.id. */
const rarOf=e=>{if(e?.rarity in RAR)return RAR[e.rarity];const c=e?.id?cardById?.(e.id):null,w=WEAPONS[c?.weapon||e?.weapon||e?.id],t=e?.tier??c?.tier??w?.tier;return t!=null?Math.min(3,t):RAR[c?.rarity]??(e?.rarity==='weapon'?1:0)};
/** Dealt: the event comes as the card lands, so the slap is instant and the slide-to-rest follows. Each card of the hand lands one note higher. e:{i,rarity} */
defSound('card.deal',(v,e)=>{const r=rarOf(e);slap(v,0,.85);v.noise({f:3000,f2:1100,q:.9,t:.09,g:.16,delay:.015,a:.01});mar(v,P((e?.i||0)+1,60),0,.3);if(r)glock(v,P((e?.i||0)+1,84),.03,.03+.02*r)},{...U,vol:.8,min:.05});
defSound('card.flip',(v,e)=>{for(let i=0;i<3;i++)v.noise({f:2300+i*700,q:1.4,t:.012,g:.2+i*.06,delay:i*.02});slap(v,.075,.45);const r=rarOf(e);wood(v,P(3+r*2),.08,.24);if(r)glock(v,P(3+r*2,72),.09,.05+.03*r)},{...U,vol:.75,min:.05});
defSound('card.hover',(v,e)=>{const r=rarOf(e);v.noise({f:1900,q:.8,t:.022,g:.24});wood(v,P(1+r*2),0,.24);if(r)glock(v,P(1+r*2,72),.01,.03+.025*r,.7)},{...U,vol:.65,min:.05});
/** Taken: the slam first, then its worth. Common = three marimba notes, rare = a brighter run with brass, epic = drums, a full run and a brass chord, tier 3+ = all that, higher and wider. */
defSound('card.pick',(v,e)=>{const r=rarOf(e);room(v,.12+.05*r);slap(v,0,1.15);v.thump(.8,r>1?105:135,.2+.05*r).sample('wood',{g:.35,rate:.8});
 const n=[3,5,7,9][r],st=[.07,.058,.048,.042][r],b=.06;for(let i=0;i<n;i++){mar(v,P(i+(r>2?1:0)),b+i*st,.26+.012*i);if(r&&i>n-4)glock(v,P(i,84),b+i*st,.05+.012*r)}const top=b+n*st;
 if(!r)mar(v,P(5),top,.34);
 if(r===1){chord(v,[67,72,76],top,{t:.2,g:.1,bright:6});glock(v,P(5,84),top,.09)}
 if(r>1){timp(v,N(36),0,.5);timp(v,N(48),top,.6);chord(v,r>2?[60,67,72,76,79]:[60,67,72,76],top,{t:r>2?.62:.42,g:.105,bright:8,fall:r>2?5:0});crash(v,top,.1+.03*r,.7+.2*r);for(let i=0;i<4+r;i++)glock(v,P(5+i,72),top+.09+i*.055,.055,.8)}},{...U,vol:0.72,min:.5});

/** The card starts working (respawn, or added in Practice): a wind-up that snaps into a warm fifth. */
defSound('card.on',(v,e)=>{const r=rarOf(e);room(v,.12);v.tone({type:'triangle',f:150,f2:600,t:.16,g:.24,a:.05}).noise({f:500,f2:3600,q:1.2,t:.16,g:.26,a:.11});const at=.14;v.thump(.55,140,.14,at);mar(v,P(2+r),at,.32);mar(v,P(5+r),at+.05,.34);glock(v,P(5+r,72),at+.05,.05+.02*r)},{...U,vol:.8,min:.15});

// ---------- announcer and stingers ----------
/** e.n = 3,2,1: drum, bar and trumpet walk up G A B, so FIGHT has to land on C. */
defSound('say.count',(v,e)=>{const i=clamp(3-(e?.n??3),0,2),m=[55,57,59][i];room(v,.16);timp(v,N(m-12),0,.6+.08*i,.8);wood(v,N(m+24),0,.3);mar(v,N(m+12),0,.3);
 talk(v,[[[.03,.3,m,'ee','f'],[.03,.3,m,'oo','t'],[.03,.32,m,'oo>uh','b']][i]],.62)},{...U,vol:0.8,min:.2});
defSound('say.fight',v=>{room(v,.24);v.thump(1,120,.32).sample('boom',{g:.25,lp:900});timp(v,N(36),0,.8,1.3);crash(v,0,.2,1.4);chord(v,[48,60,67,72,76],0,{t:.62,g:.135,bright:9,fall:7});talk(v,[[.05,.42,67,'ah>ee','f',64]],.62);v.noise({type:'highpass',f:3000,t:.03,g:.3,delay:.48});for(let i=0;i<3;i++)mar(v,P(3+i),.02+i*.05,.24)},{...U,min:.5});
defSound('say.oops',v=>{room(v,.14);talk(v,[[0,.36,64,'oo>oh','s',57]],.6);wood(v,P(2,60),.42,.32);wood(v,P(0,48),.52,.42);v.thump(.35,120,.1,.52)},{...U,vol:0.6,min:.8});
/** Match point. e.me: yours is a bright climb; someone else's hangs on a worried minor chord. */
defSound('say.point',(v,e)=>{const me=e?.me!==false;room(v,.22);for(let i=0;i<6;i++)timp(v,N(43),i*.07,.14+.06*i,.45);timp(v,N(36),.44,.75,1.2);crash(v,.44,.13,1);
 talk(v,[[.0,.2,me?67:63,'ah','b'],[.44,.46,me?72:60,'oh>ee','b',me?76:58]],.6);chord(v,me?[60,64,67,72]:[48,55,58,63],.44,{t:.6,g:.115,bright:me?8:5});if(me)for(let i=0;i<4;i++)glock(v,P(3+i,72),.5+i*.07,.07)},{...U,vol:0.7,min:1});
defSound('say.lead',v=>{room(v,.18);[[67,0,.09],[72,.11,.09],[76,.22,.3]].forEach(([m,d,t])=>{brass(v,N(m),d,{t,g:.17,bright:8});brass(v,N(m-5),d,{t,g:.09,bright:6});mar(v,N(m),d,.24)});timp(v,N(48),.22,.55);glock(v,N(88),.24,.09)},{...U,vol:.9,min:.8});
defSound('say.lost',v=>{room(v,.14);[[67,0],[64,.12],[59,.24]].forEach(([m,d])=>mar(v,N(m),d,.32));talk(v,[[.24,.32,55,'ah>oo','b',52]],.4)},{...U,vol:.75,min:.8});
/** Streaks: every step starts higher, runs longer and wears more brass. e.n = knockouts in a row. */
defSound('say.streak',(v,e)=>{const n=clamp((e?.n||2)-2,0,6),len=3+Math.min(n,4),st=.062;room(v,.16+.02*n);for(let i=0;i<len;i++){mar(v,P(n+i),i*st,.24+.02*i);if(n>1)wood(v,P(n+i,72),i*st,.1)}const at=len*st,root=SCALE[n%5]+12*Math.floor(n/5)+60;
 mar(v,P(n+len),at,.36);timp(v,N(root-24<36?root-12:root-24),at,.45+.05*n);talk(v,[[at,.2+.05*n,root+7,'oh>ah','b',root+(n>2?12:9)]],.42+.03*n);
 if(n>0)chord(v,[root,root+7,root+12].slice(0,1+Math.min(n,2)),at,{t:.16+.06*n,g:.1,bright:6+n*.5,fall:n>3?5:0});if(n>2){crash(v,at,.1+.02*n,.8);for(let i=0;i<n;i++)glock(v,P(n+i,72),at+.08+i*.05,.06)}},{...U,vol:0.55,min:.3});
/** The last knockout, as time slows down: one huge drum, a cymbal that keeps ringing and an open fifth holding its breath for the fanfare. */
defSound('say.final',v=>{room(v,.3);v.thump(.7,120,.3);timp(v,N(36),0,.62,2);timp(v,N(43),.02,.4,1.6);crash(v,0,.16,1.8);chord(v,[48,55],.05,{t:.95,g:.12,bright:4});glock(v,N(79),.05,.09,1.6)},{...U,vol:.8,min:2});
/** Win: a small toy marching band, about 3 s. */
defSound('say.win',v=>{room(v,.26);const T=.135,mel=[[67,0,.8],[67,1,.8],[67,2,.8],[72,3,2.6],[67,6,1.6],[72,8,.9],[76,9,.9],[79,10,7]],H=[[[52,55,60],3,2.6],[[53,57,60],6,1.6],[[55,59,62],8,1.7],[[48,55,64,72],10,7]];
 for(const[m,b,l]of mel){brass(v,N(m),b*T,{t:l*T,g:.2,bright:8,fall:0});mar(v,N(m),b*T,.24);glock(v,N(m+12),b*T,.05)}for(const[ns,b,l]of H)chord(v,ns,b*T,{t:l*T,g:.085,bright:5.5});
 for(const[m,b,g]of[[43,0,.4],[43,1,.35],[43,2,.4],[36,3,.7],[41,6,.55],[43,8,.55],[43,9,.55],[36,10,.85]])timp(v,N(m),b*T,g);crash(v,3*T,.13,.8);crash(v,10*T,.2,1.6);
 talk(v,[[11.5*T,.2,72,'oo','b'],[13.4*T,.5,79,'oo>ah','f',84]],.5);for(let i=0;i<9;i++)glock(v,P(5+i,72),10.4*T+i*.058,.055)},{...U,vol:0.55,min:2});
/** Lose: the band is sorry for you. Four sagging wahs and a bonk. */
defSound('say.lose',v=>{room(v,.2);[[58,0,.3],[57,.36,.3],[56,.72,.3],[55,1.08,.95]].forEach(([m,d,t],i)=>{talk(v,[[d,t,m,i<3?'oo>ah':'ah>oo','b',i<3?0:52]],.6);mar(v,N(m-12),d,.38,1.2);if(i<3)mar(v,N(m-8),d+.18,.16)});timp(v,N(40),1.08,.4);wood(v,N(67),2.2,.34);wood(v,N(55),2.33,.45);v.thump(.5,110,.14,2.33)},{...U,vol:0.75,min:2});

// ---------- in the arena ----------
/** Shrine hum: a wine-glass chord that swells and fades in straight lines over 2 x HUM seconds; the timer below starts one every HUM, so they add up to a seamless bed. */
const HUM=1.3;
defSound('shrine.hum',v=>{const c=actx(),s=v.t,e=c.createGain();e.gain.setValueAtTime(0,s);e.gain.linearRampToValueAtTime(1,s+HUM);e.gain.linearRampToValueAtTime(0,s+HUM*2);e.connect(v.g);
 for(const[m,g]of[[48,.2],[55,.12],[64,.07],[74,.04],[79,.02]])for(const k of[.9975,1.0025]){const o=c.createOscillator(),q=gain(c,g*.5);o.frequency.value=N(m)*k*rand(.9995,1.0005);o.connect(q);q.connect(e);o.start(s);o.stop(s+HUM*2)}
 glock(v,P(rand(5)|0,84),rand(.3,1.4),.03)},{vol:.42,min:.3});
/** The weapon on show changed. */
defSound('shrine.swap',v=>{v.tone({f:640,f2:1150,t:.05,g:.1});wood(v,P(rand(5)|0,72),.03,.15)},{vol:.5,min:.12});
/** Taken: a stone latch drops, the glass chord rushes up, and the prize rings by tier. e.tier 0..4 */
defSound('shrine.take',(v,e)=>{const r=clamp(e?.tier??1,0,4);room(v,.2);v.sample('door',{g:.3,rate:1.3}).thump(.85,115,.22).noise({f:350,f2:4200,q:1.1,t:.24,g:.3,a:.16});for(let i=0;i<4+r;i++)glock(v,P(i+r,72),.05+i*.045,.09);
 const at=.05+(4+r)*.045;mar(v,P(4+r),at,.36);chord(v,[60+SCALE[r],67+SCALE[r],72+SCALE[r]].slice(0,1+Math.min(r,2)),at,{t:.18+.07*r,g:.11,bright:6+r*.6});if(r>2){crash(v,at,.15,1);timp(v,N(48+SCALE[r]-12),at,.6)}},{vol:0.7,min:.25});
defSound('shrine.ready',v=>{room(v,.2);for(let i=0;i<3;i++)glock(v,P(i*2,72),i*.09,.12);v.tone({f:N(48),t:.5,g:.2,a:.08})},{vol:.9,min:.3});
/** Health tin: lid pops, two warm gulps, a friendly major lift. */
defSound('heal.tin',v=>{room(v,.1);v.noise({f:3400,q:2.5,t:.03,g:.4}).tone({f:1900,f2:2500,t:.05,g:.09}).tone({f:210,f2:520,t:.075,g:.42,delay:.045}).tone({f:250,f2:640,t:.075,g:.4,delay:.145});mar(v,P(0),.1,.28);mar(v,P(2),.18,.3);mar(v,P(5),.27,.36);glock(v,P(5,84),.27,.06)},{vol:.9,min:.15});
defSound('heal.sip',v=>{v.tone({f:300,f2:560,t:.05,g:.2});mar(v,P(3),.02,.16)},{vol:.55,min:.35});

// ---------- wiring ----------
const UI={press:'ui.press',point:'ui.point',hover:'ui.hover',click:'ui.click',back:'ui.back',confirm:'ui.confirm',tick:'ui.tick',slider:'ui.tick',toggle:'ui.toggle',open:'ui.open',close:'ui.close',error:'ui.error',deal:'card.deal',flip:'card.flip',cardhover:'card.hover',pick:'card.pick'};
let dealt=0,busy=0,timers=[];const now=()=>performance.now()/1000,mine=a=>!!a&&(a.isMe||a===G.me),many=()=>G.seats.length>1;
const later=(f,s)=>{const id=setTimeout(()=>{timers=timers.filter(x=>x!==id);f()},s*1000);timers.push(id)},hush=()=>{timers.forEach(clearTimeout);timers=[];busy=0};
/** One stinger at a time: waits its turn up to 1.2 s; must = never dropped. */
function say(name,len,{arg,delay=0,must,dk=.55,seat}={}){const t=now(),w=Math.max(delay,busy-t);if(w>1.2&&!must)return;busy=t+w+len;const go=()=>{play(name,{arg,seat});duck(dk,len)};w>.01?later(go,w):go()}
bus.on('ui',e=>{if(e?.name==='deal')dealt=now();const s=e?.seat;play((G.draft||s?.busy)&&e?.name==='hover'?'card.hover':UI[e?.name]||'ui.click',{arg:e,seat:many()?s:null})});
bus.on('join',e=>{const i=e?.seat?.i||0;play('ui.join',{arg:{i,others:seats.filter(s=>s!==e.seat).map(s=>s.i)}})});
bus.on('leave',e=>play('ui.leave',{arg:{i:e?.seat?.i||0}}));
bus.on('pause',e=>play(e?.on===false?'ui.close':'ui.open'));
// Cards of one person among several: on their side, no trumpet, no pause for anybody. Alone it is the little ceremony it was.
bus.on('draft',e=>{const s=seatOf(e?.a);if(e?.a&&!mine(e.a))return;const t=now(),deal=()=>{if(dealt<t)(e?.hand||[0,0,0]).forEach((_,i)=>later(()=>play('card.deal',{arg:{i},seat:s,vol:many()?.7:1}),i*.09))};
 if(many()){later(deal,.5);return}hush();later(()=>play('say.oops'),.12);later(deal,.5)});   // deals the cards itself only if the draft screen stayed silent
bus.on('drafted',e=>{if(e?.id&&mine(e.a))play('card.pick',{arg:e,seat:many()?seatOf(e.a):null,vol:many()?.75:1})});                    // the draft screen's own 'pick' comes first; the 0.5 s gap swallows this one
bus.on('card',e=>{if(e?.id&&mine(e.a))play('card.on',{arg:e,seat:many()?seatOf(e.a):null})});
bus.on('countdown',e=>{if(e.n>0){play('say.count',{arg:e});duck(.5,.5)}else{hush();busy=now()+.7;play('say.fight');duck(.35,.8)}});
bus.on('matchpoint',e=>say('say.point',1.1,{arg:{me:mine(e?.a)},delay:.4,must:1,dk:.4}));
bus.on('finalko',()=>{hush();busy=now()+1.2;play('say.final');duck(.2,1.6)});
let led=null;bus.on('lead',e=>{const was=led,solo=!many();led=e?.a||null;if(mine(led)){if(was!==led&&(!solo||!mine(was)))say('say.lead',.6,{delay:.35,seat:seatOf(led)})}else if(solo&&(mine(was)||(G.me?.kos>0&&G.me.kos===led?.kos-1)))say('say.lost',.6,{delay:.35})});   // together, one trumpet for the new leader is enough
bus.on('streak',e=>{if(mine(e?.a)&&e.n>(people()>2?2:1))say('say.streak',.7,{arg:e,delay:.24,seat:seatOf(e.a)})});
bus.on('matchend',e=>{hush();led=null;const w=e?.winner,won=mine(w?.actor||w)||(w?.id!=null&&seats.some(s=>s.actor?.id===w.id));busy=now()+3;play(won?'say.win':'say.lose');duck(.15,2.8)});
const SAID=/^(Bank shot|Rampage|Goal!|Hat trick!|Too late|Slalom!)/;           // these already have a sound of their own
bus.on('notice',e=>{if(now()>busy&&!SAID.test(e?.text||''))play('ui.notice',{seat:many()?seatOf(e?.a):null})});
bus.on('menu',()=>{hush();led=null});bus.on('levelready',()=>{led=null;cool.clear()});
bus.on('heal',e=>{const a=e?.a,n=e?.amount||0,pos=mine(a)?undefined:a?.pos,seat=seatOf(a);if(e?.tin||n>=25)play('heal.tin',{pos,seat,vol:pos?.6:1});else if(n>=2&&!pos)play('heal.sip',{seat})});
const cool=new Map(),key=p=>Math.round(p.x)+','+Math.round(p.z);                     // shrine position -> game time it was taken
bus.on('shrine',e=>{if(!e?.pos)return;const k=key(e.pos);if(e.taken){if(!cool.has(k)||G.time-cool.get(k)>1)play('shrine.take',{pos:e.pos,arg:{tier:e.def?.tier}});cool.set(k,G.time)}else if(cool.has(k)){cool.delete(k);play('shrine.ready',{pos:e.pos})}else play('shrine.swap',{pos:e.pos})});
setInterval(()=>{const L=G.level;if(G.phase!=='play'||G.paused||G.mode!=='rounds'||!L?.shrines)return;for(const s of L.shrines){const t=cool.get(key(s));if(t!=null&&G.time-t<12.5)continue;const d=hear(s,{}).d;if(d<14)play('shrine.hum',{pos:s,vol:(1-d/14)**.7})}},HUM*1000);
