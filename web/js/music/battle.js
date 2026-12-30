// Battle music: a synthesised rock band with brass. Two tunes, layers follow the fight. start(0|1), stop(), intensity(0..1).
// Instruments are computed once into buffers (plucked strings, drums, music box); amps, filters and brass run live; a small sequencer plays the scores below.
import {bus,clamp,rng,smooth} from '../util.js';import {actx,musicBus} from '../audio.js';import {G} from '../game/state.js';

// ---------------------------------------------------------------- the scores
// A bar is a string of steps (16 straight, 12 shuffle, 8 quavers). Guitar and bass: semitones above the key or chord root, p = power chord, b = boogie chord,
// m = palm mute, x = scratch, - = hold, . = rest. Drums and stabs: 1..9 = how hard. Melodies: note names.
const T0={name:'Toybox Riot',bpm:132,key:40,swing:.55,
 drums:{
  riff:{k:['9..5..9...9.5...','9..5..9...9...7.'],s:['....9..3.3..9..2','....9..3.3..9.3.'],h:['8.5.8.5.8.5.8.5.'],top:['4353435343534353']},
  verse:{k:['9.....7.9..6....','9..6....9.7...6.'],s:['....8..2.3..8...','....8..2.2..8.23'],h:['7352735273527.63','7352735273527352'],cow:['7...6...7...6.5.']},
  chorus:{k:['9...6.8.9.7.6...','9...6.8.9.7.6.75'],s:['....9.......9...','....9......39..3'],h:['6...6...6...6...'],ride:['8.5.8.5.8.5.8.5.'],top:['..7...7...7...7.'],clap:['....8.......8...']},
  half:{k:['9.....6...7.....'],s:['........9.......'],h:['7...5...7...5...'],top:['4.3.4.3.4.3.4.3.']},
  box:{k:['8.......7.......'],h:['..5...5...5...5.'],clap:['....5.......5...']},
  build:{k:['9...9...9...9...','9...9...9...9...','9.9.9.9.9.9.9.9.','9999............'],s:['5...5...5...6...','5.5.5.5.6.6.6.6.','5555566666777788','9...9...9.9.9999'],h:['6...6...6...6...']}},
 fills:[{s:'....9..3.3997799',k:'9..5..9.........',l:'..............9.'},{s:'....9...99......',k:'9.....9...9...9.',m:'..........99....',l:'............9999'},{s:'9..9..9..9..9.99',k:'9..9..9..9..9...'},{s:'....9..99.......',hi:'........88......',m:'..........99....',l:'............9.99',k:'9...........9...'}],
 song:[
  {n:'riff',bars:8,d:'riff',ch:['E7'],g:'R',crash:1},
  {n:'riff+',bars:8,d:'riff',ch:['E7'],g:'R',br:['......8-........','..........8-7-..','......8-........','..7--.7--.8-8-9-'],crash:1},
  {n:'verse',bars:8,d:'verse',ch:['E7','E7','A7','A7','E7','E7','D','A7'],rel:1,
   g:['. . . . 12x . 12x 12x . . . . 12x . . .','. . . . 12x . 12x . . . 10p - 12p - . .'],
   ba:['0 - . 0 . . 12 10 . 0 . . 3 4 7 .','0 - . 0 . . 12 10 . 7 . 5 3 4 0 .'],org:['..7-..7...6-....','..7-..7.....76..'],br:['................','................','................','............6.8-']},
  {n:'pre',bars:4,d:'half',ch:['C','D','C','B7'],rel:1,g:['0p - - - - - - - 0p - 0m 0m 0p - - -'],org:['7---------------'],br:['5---------------','6---------------','7---------------','8-------8---9---'],rise:1},
  {n:'chorus',bars:16,d:'chorus',ch:['C','G','D','A','C','G','D','B7','C','G','D','A','C','D','E','E'],rel:1,crash:1,
   g:['0p - - 0m 0m 0m 0p - - - 0m 0m 0p - 0m 0m'],ba:['0 - 0 0 0 - 0 - 0 - 0 0 7 - 5 -'],org:['6---6---6---6---'],br:['9-....8-....7-..'],
   mel:['G5 - - E5 - - G5 -','B5 - - A5 - G5 D5 -','F#5 - - D5 - - F#5 -','A5 - G5 - E5 - C#5 -','E5 - - G5 - - C6 -','B5 - - D6 - B5 G5 -','A5 - - F#5 - - A5 -','B5 - - - D#6 - F#5 -',
        'G5 - - E5 - - G5 -','B5 - - A5 - G5 D5 -','F#5 - - D5 - - F#5 -','A5 - G5 - E5 - C#5 -','E5 - G5 - C6 - E6 -','D6 - - C6 - B5 A5 -','B5 - - - - - G#5 B5','E6 - - - - - . .']},
  {n:'box',bars:8,d:'box',calm:1,ch:['C','G','D','A','C','G','D','B7'],rel:1,ba:['0 - - - - - . . 0 - . . 7 - . .'],org:['4---------------'],box:1,
   mel:['G5 E5 G5 E5 C5 E5 G5 E5','B5 - - A5 - G5 D5 -','F#5 D5 F#5 A5 D5 - F#5 -','A5 - G5 - E5 - C#5 -','E5 G5 C6 G5 E6 - C6 -','B5 - - D6 - B5 G5 -','A5 F#5 D5 F#5 A5 - D6 -','B5 - A5 - F#5 - D#5 -']},
  {n:'build',bars:4,d:'build',ch:['E5','E5','G','B7'],g:['0m . 0m . 0m . 0m . 0m . 0m . 0m . 0m .','0m . 0m . 0m . 0m . 0m . 0m . 0m . 3 4','3m 3m 3m 3m 3m 3m 3m 3m 5m 5m 5m 5m 6m 6m 6m 6m','7p - - - 7p - - - 7p - 9p - 11p - 11p -'],br:['................','............5-6-','6-------7-------','8---8---8-8-9-9-'],rise:1},
  {n:'riff!',bars:8,d:'riff',ch:['E7'],g:'R',br:['8-....8-........','..........8-7-..','8-....8-........','..7--.7--.8-8-9-'],crash:1,wail:['B5 - - - - - D6 B5','E6 - - - - - - -','G5 - G#5 - B5 - E5 -','A5 - B5 - D6 - D#6 -']},
  {n:'chorus!',bars:16,d:'chorus',ch:['C','G','D','A','C','G','D','B7','C','G','D','A','C','D','E','E'],rel:1,crash:1,harm:1,
   g:['0p - 0m 0m 0p - 0m 0m 0p - 0m 0m 0p - 0m 0m'],ba:['0 0 12 0 0 0 12 0 0 0 12 0 7 7 5 5'],org:['7---7---7---7---'],br:['9-....8-....8-..'],
   mel:['G5 - - E5 - - G5 A5','B5 - - A5 - G5 D5 -','F#5 - - D5 - - F#5 G5','A5 - G5 - E5 - C#5 -','E5 - - G5 - - C6 D6','E6 - - D6 - B5 G5 -','A5 - - F#5 - - A5 -','B5 - C6 - C#6 - D#6 -',
        'E6 - - C6 - - G5 -','D6 - - B5 - G5 D5 -','F#5 - A5 - D6 - A5 -','C#6 - B5 - A5 - G5 -','E5 - G5 - C6 - E6 -','D6 - - C6 - B5 A5 -','B5 - - - - - G#5 B5','E6 - - - - - . .']},
  {n:'tag',bars:4,d:'half',ch:['E7'],g:['0p - - - - - - - . . 0m 0m 3 - 4 -','0p - - - - - - - . . 7p - 5p - 3 4'],br:['8-..............','........7-8-9-..'],rise:1}],
 R:['0p - - 0m 0m 0m 3 4 0m 0m 7p - 5p - 3 4','0p - - 0m 0m 0m 3 4 0m 0m 10p - 9p - 5p -','0p - - 0m 0m 0m 3 4 0m 0m 7p - 5p - 3 4','0m 0m 5p - - 0m 7p - - 0m 10p - 11p - 12p -']};

const T1={name:'Wind-Up Stomp',bpm:124,key:45,swing:.5,
 drums:{
  stomp:{k:['9.7...9.7...'],s:['...9.....9..'],clap:['...9.....9..'],h:['5..5..5..5..'],top:['..4..4..4..4']},
  riff:{k:['9.7..69.7...','9.7..69.7..6'],s:['...9.....9.3','...9..2..9..'],clap:['...7.....7..'],h:['8.58.58.58.5'],top:['5.45.45.45.4']},
  verse:{k:['9....69.....','9....69.7...'],s:['...8..2..8.2'],h:['7.47.47.47.4'],cow:['7..6..7..6..']},
  chorus:{k:['9.6..79.6..7'],s:['...9.....9..','...9.....9.4'],clap:['...8.....8..'],ride:['8.58.58.58.5'],top:['..6..6..6..6']},
  box:{h:['4..4..4..4.3'],clap:['...4.....4..'],k:['7.....6.....']},
  build:{k:['9..9..9..9..','9..9..9..9..','9..9..9..9..','9.....9.....'],s:['4..4..4..5..','5.45.45.45.4','555666666777','777888999999'],h:['6..6..6..6..']}},
 fills:[{s:'...9.....999',k:'9.7...9.....'},{k:'9.7...9..9..',s:'...9..99....',m:'........99..',l:'..........99'},{s:'9.99.99.9999',k:'9..9..9..9..'},{hi:'999.........',m:'...999......',l:'......999...',s:'.........999',k:'9..9..9.....'}],
 song:[
  {n:'stomp',bars:8,d:'stomp',ch:['A7'],g:['0p - - . . . . . . . . .','. . . . . . 3 - 4 0p - -','0p - - . . . . . . . . .','7p - - 5p - - 3 - 4 0p - -'],crash:1,br:['............','............','............','8-.8-.....9-']},
  {n:'riff',bars:8,d:'riff',ch:['A7'],g:'R',crash:1,org:['..6..6..6..6']},
  {n:'verse',bars:12,d:'verse',ch:['A7','A7','A7','A7','D7','D7','A7','A7','E7','D7','A7','E7'],rel:1,
   g:['0p - 0m 0b - 0m 0p - 0m 0b - 0m'],ba:['0 - 0 4 - 4 7 - 7 9 - 7','0 - 0 4 - 4 7 - 9 10 - 9'],org:['...7-.....7-'],br:['............','........7-.7','............','.....7-.8-..'],
   mel:['. . . . . . . . . . . .','E5 - - G5 - E5 C5 - C#5 A4 - -','. . . . . . . . . . . .','A5 - - G5 - E5 C5 - C#5 A4 - -','. . . . . . . . . . . .','F#5 - - A5 - F#5 C5 - A4 D5 - -','. . . . . . . . . . . .','E5 - - G5 - E5 C5 - C#5 A4 - -','G#5 - - B5 - G#5 E5 - - . . .','F#5 - - A5 - F#5 D5 - - . . .','E5 - G5 A5 - - . . . . . .','. . . . . . G#5 - A5 B5 - -']},
  {n:'chorus',bars:16,d:'chorus',ch:['A','C','G','D','A','C','F','G E7'],rel:1,crash:1,
   g:['0p - 0m 0p - 0m 0p - 0m 0p - 0p'],ba:['0 - 0 0 - 0 7 - 7 5 - 4'],org:['6-----6-----'],br:['9-...8-...8-'],mel:'M'},
  {n:'box',bars:8,d:'box',calm:1,box:1,ch:['A','C','G','D','A','C','F','G E7'],rel:1,ba:['0 - - . . . 7 - - . . .'],org:['3-----------'],mel:'M'},
  {n:'build',bars:4,d:'build',ch:['A5','C','D','E7'],rel:1,g:['0m - 0m 0m - 0m 0m - 0m 0m - 0m','0m - 0m 0m - 0m 0m - 0m 0m - 0m','0m 0m 0m 0m 0m 0m 0m 0m 0m 0m 0m 0m','0p - - 0p - - 0p - 0p 0p - 0p'],br:['............','.........5--','6-----7-----','8--8--8-88-9'],rise:1},
  {n:'solo',bars:8,d:'riff',ch:['A7','A7','D7','D7','A7','F','G','E7'],rel:1,crash:1,g:['0p - 0m 0b - 0m 0p - 0m 0b - 0m'],ba:['0 - 0 4 - 4 7 - 7 9 - 7'],org:['...7-.....7-'],br:['8-..........','..........8-'],
   wail:['A5 - - C6 - A5 C#6 - - - - -','E6 D6 C6 D6 C6 A5 C6 A5 G5 A5 - -','D6 - - - - C6 D6 - F#6 - - -','A5 C6 D6 A5 C6 D6 F6 - F#6 D6 - -','E6 - - G6 - E6 C6 - C#6 A5 - -','C6 - - A5 - F5 A5 - C6 F6 - -','G6 - - F6 - D6 B5 - D6 G5 - -','G#5 A5 B5 D6 - B5 D6 E6 F#6 G#6 - -']},
  {n:'chorus!',bars:16,d:'chorus',ch:['A','C','G','D','A','C','F','G E7'],rel:1,crash:1,harm:1,g:['0p - 0p 0p - 0m 0p - 0p 0p - 0m'],ba:['0 - 12 0 - 12 7 - 7 5 - 4'],org:['7--7--7--7--'],br:['9-...8-..9-8'],mel:'M'},
  {n:'tag',bars:4,d:'stomp',ch:['A7'],g:'R',br:['8-..........','............','8-..........','8-.8-....9--'],rise:1}],
 R:['0p - - 0m - 0m 3 - 4 0m - 0m','5p - - 3p - - 0p - 0m 0m - 0m','0p - - 0m - 0m 3 - 4 0m - 0m','7p - - 5p - - 3p - 4 0p - -'],
 M:['A5 - - - - E5 A5 - B5 C#6 - -','C6 - - - - G5 E5 - - G5 - -','B5 - - - - G5 B5 - C6 D6 - -','A5 - - F#5 - - D5 - - F#5 - -','E5 - - - - A5 C#6 - - E6 - -','E6 - - D6 - - C6 - - G5 - -','A5 - - - - C6 F6 - - C6 - -','D6 - - B5 - - E6 - D6 B5 - G#5']};
const SONGS=[T0,T1],bank=new Map();
/** Score string -> [{i,len,v}] with .n = steps in the bar. */
function parse(s){let r=bank.get(s);if(r)return r;const c=s.includes(' ')?s.split(' '):[...s];r=[];r.n=c.length;let on=null;c.forEach((v,i)=>{if(v==='-'){if(on)on.len++}else if(v==='.')on=null;else r.push(on={i,len:1,v})});bank.set(s,r);return r}
const PC={C:0,'C#':1,D:2,'D#':3,E:4,F:5,'F#':6,G:7,'G#':8,A:9,'A#':10,B:11},hz=m=>440*2**((m-69)/12);
const midi=s=>PC[s.slice(0,-1)]+12*(+s.slice(-1)+1);
function chord(s){const m=/^([A-G]#?)(.*)$/.exec(s),r=PC[m[1]];return{root:r,tones:(m[2]==='7'?[0,4,10]:m[2]==='5'?[0,7,12]:m[2]==='m'?[0,3,7]:[0,4,7]).map(x=>(r+x)%12)}}

// ---------------------------------------------------------------- instruments computed once
const SR=44100,I={};
function biquad(type,f,q=.7,db=0){const w=2*Math.PI*f/SR,c=Math.cos(w),al=Math.sin(w)/2/q,A=10**(db/40);let b0,b1,b2,a0=1+al,a1=-2*c,a2=1-al;
 if(type==='lp'){b1=1-c;b0=b2=b1/2}else if(type==='hp'){b1=-1-c;b0=b2=-b1/2}else if(type==='bp'){b0=al;b1=0;b2=-al}else{b0=1+al*A;b1=a1;b2=1-al*A;a0=1+al/A;a2=1-al/A}
 let x1=0,x2=0,y1=0,y2=0;return x=>{const y=(b0*x+b1*x1+b2*x2-a1*y1-a2*y2)/a0;x2=x1;x1=x;y2=y1;y1=y;return y}}
/** Fill a buffer from fn(t,i) per channel, normalised to peak 1 with a short fade at the end. */
function make(sec,fn,ch=1){const n=sec*SR|0,b=new AudioBuffer({length:n,sampleRate:SR,numberOfChannels:ch});for(let c=0;c<ch;c++){const d=b.getChannelData(c),f=fn(c);let p=0;for(let i=0;i<n;i++){d[i]=f(i/SR,i);const a=Math.abs(d[i]);if(a>p)p=a}const fd=Math.min(n/4,900);for(let i=0;i<n;i++)d[i]*=Math.min(1,(n-i)/fd)/p}return b}
/** Plucked string (Karplus-Strong): a burst of noise circulating in a tuned, damped loop. */
function pluck(m,sec,{bright=4000,t60=5,damp=.35,pick=.13,sub=0,seed=1}){const f=hz(m),P=SR/f,r=rng(seed*97+m),lp=biquad('lp',bright),L=Math.floor(P-damp-.1),fr=P-damp-L,ap=(1-fr)/(1+fr),line=new Float32Array(L),k=Math.max(1,P*pick|0),g=.001**(1/(f*t60));
 const ex=new Float32Array(L);for(let i=0;i<L*2;i++)ex[i%L]=lp(r()*2-1);let mean=0;for(let i=0;i<L;i++)line[i]=ex[i]-ex[(i+L-k)%L]*.9;for(const v of line)mean+=v/L;for(let i=0;i<L;i++)line[i]-=mean;
 let p=0,last=0,ax=0,ay=0;return make(sec,()=>(t)=>{const y=line[p],s=g*((1-damp)*y+damp*last);last=y;const o=ap*s+ax-ap*ay;ax=s;ay=o;line[p]=o;if(++p===L)p=0;return y+(sub?sub*Math.sin(2*Math.PI*f*t)*Math.exp(-t*1.6)*Math.min(1,t*300):0)})}
function* build(){
 const sin=Math.sin,ex=Math.exp,TP=Math.PI*2;
 I.kick=[1,2].map(s=>make(.5,()=>{const r=rng(s),h=biquad('hp',1800),b=biquad('pk',3200,1,6);let ph=0;return t=>{ph+=TP*(54+120*ex(-t/.02)+330*ex(-t/.0045))/SR;return Math.tanh(2.1*(sin(ph)*Math.min(1,t*900)*ex(-Math.max(0,t-.03)/.095)+b(h(r()*2-1))*.5*ex(-t/.0045)+sin(TP*172*t)*.25*ex(-t/.02)))}}));yield;
 I.snare=[1,2,3].map(s=>make(.42,()=>{const r=rng(s+9),h=biquad('hp',1500),b=biquad('pk',4200,.8,7),l=biquad('lp',11000),d=1+(s-2)*.012;let a=0,c=0;return t=>{const f=1+.5*ex(-t/.012);a+=TP*188*d*f/SR;c+=TP*331*d*f/SR;const n=l(b(h(r()*2-1)));
  return Math.tanh(1.7*(sin(a)*.95*ex(-t/.075)+sin(c)*.5*ex(-t/.045)+n*(.55*ex(-t/.028)+.42*ex(-t/.105))*Math.min(1,t*2500)))}}));yield;
 const metal=(fs,r)=>{const p=fs.map(()=>r());return t=>{let v=0;for(let i=0;i<fs.length;i++)v+=((t*fs[i]+p[i])%1)<.5?1:-1;return v/fs.length}},HF=[2043,3022,3631,4503,5417,6109];
 const hat=(sec,d,s)=>make(sec,()=>{const r=rng(s),m=metal(HF.map(f=>f*(1+s*.004)),r),h=biquad('hp',7200),h2=biquad('hp',6000),l=biquad('lp',13500);return t=>l(h2(h(m(t)*1.1+(r()*2-1)*.75)))*(ex(-t/d)+.6*ex(-t/.006))*Math.min(1,t*4000)});
 I.hat=[hat(.12,.022,1),hat(.12,.026,2),hat(.12,.02,3)];I.open=[hat(.5,.14,4)];yield;
 const cym=(sec,d,lo,n,noise,s,bell=0)=>make(sec,c=>{const r=rng(s+c*31),h=biquad('hp',lo),y1=new Float64Array(n),y2=new Float64Array(n),kc=new Float64Array(n);for(let i=0;i<n;i++){const w=TP*lo*1.1*(9000/lo)**(r()**.8)/SR,p=r()*6,g=.4+r();kc[i]=2*Math.cos(w);y1[i]=g*sin(p-w);y2[i]=g*sin(p-2*w)}let k=1;return(t,j)=>{let v=0;for(let i=0;i<n;i++){const y=kc[i]*y1[i]-y2[i];y2[i]=y1[i];y1[i]=y;v+=y}const e=ex(-t/d);k=e*.72+.55*ex(-t/.05);
  return h((r()*2-1)*noise*k+v/n*1.6*e)*Math.min(1,t*900)+bell*(sin(TP*3130*t)+.7*sin(TP*4270*t))*ex(-t/.09)}},2);
 I.crash=[cym(2.4,.62,2600,18,1,5)];yield;I.crash.push(cym(2,.5,3300,16,1,8));yield;I.ride=[cym(.7,.2,4200,16,.35,12,.22)];yield;
 I.rev=[(()=>{const b=new AudioBuffer({length:I.crash[0].length,sampleRate:SR,numberOfChannels:2});for(let c=0;c<2;c++){b.getChannelData(c).set(I.crash[0].getChannelData(c));b.getChannelData(c).reverse()}return b})()];
 I.tom=[make(.7,()=>{const r=rng(3),b=biquad('bp',900,.6);let p=0,q=0;return t=>{const f=112*(1+.55*ex(-t/.03));p+=TP*f/SR;q+=TP*f*1.59/SR;return Math.tanh(1.6*(sin(p)*ex(-t/.2)+sin(q)*.3*ex(-t/.07)+b(r()*2-1)*1.2*ex(-t/.018)))}})];yield;
 I.clap=[1,2].map(s=>make(.3,()=>{const r=rng(s+20),b=biquad('bp',1250,.9),h=biquad('pk',2600,1,5),o=[0,.009+s*.001,.02,.03];return t=>{let e=0;for(const x of o)if(t>=x)e=Math.max(e,ex(-(t-x)/(x===.03?.06:.006)));return h(b(r()*2-1))*e}}));
 I.tamb=[1,2].map(s=>make(.16,()=>{const r=rng(s+30),m=metal([5210,6740,7930,9120],r),h=biquad('hp',6500);return t=>h((r()*2-1)*.6+m(t))*(ex(-t/.03)+.5*(t>.018?ex(-(t-.018)/.03):0))*Math.min(1,t*600)}));
 I.cow=[make(.3,()=>{const b=biquad('bp',900,.9);return t=>b((sin(TP*562*t)>0?1:-1)+(sin(TP*845*t)>0?1:-1))*(ex(-t/.055)+.5*ex(-t/.008))})];yield;
 for(let m=40;m<=88;m+=4){(I.gtr||={})[m]=[1,2].map(s=>pluck(m,2.6,{bright:5200,t60:m<60?6:7,damp:m<60?.3:.18,pick:s===1?.12:.17,seed:s}));yield}
 for(let m=40;m<=64;m+=4)(I.mute||={})[m]=[1,2].map(s=>pluck(m,.4,{bright:2600,t60:.42,damp:.5,pick:.09,seed:s+4}));yield;
 for(let m=28;m<=56;m+=4)(I.bass||={})[m]=[pluck(m,1.6,{bright:2400,t60:4,damp:.42,pick:.2,sub:.5,seed:3})];yield;
 I.bell=[make(1.5,()=>{const r=rng(2);return t=>sin(TP*1046.5*t)*ex(-t/.42)+.5*sin(TP*1046.5*2.76*t)*ex(-t/.12)+.28*sin(TP*1046.5*5.4*t)*ex(-t/.045)+.3*sin(TP*2093*t)*ex(-t/.25)+(r()*2-1)*.35*ex(-t/.0025)})];
 for(const[k,sec,d,lp]of[['room',.55,.12,7500],['plate',1.7,.42,5200]]){I[k]=make(sec,c=>{const r=rng(50+c),l=biquad('lp',lp),h=biquad('hp',220);let q=0;return t=>{const x=h(l(r()*2-1)),a=clamp(t/.9,0,.75);q=q*a+x*(1-a);return(t<.004?0:q)*ex(-t/d)}},2);yield}}
let ready=null,wait=null;
/** Builds the instruments in small slices so nothing stutters. */
const prepare=()=>wait||=new Promise(res=>{const g=build(),go=()=>{const t=performance.now();let d;do d=g.next().done;while(!d&&performance.now()-t<7);d?(ready=1,res()):setTimeout(go,12)};go()});
const tanh=(k,bias=0)=>{const c=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/511.5-1;c[i]=(Math.tanh(k*(x+bias))-Math.tanh(k*bias))/Math.tanh(k)}return c};

// ---------------------------------------------------------------- the band
class Band{
 constructor(ctx,dest,track){this.c=ctx;this.s=SONGS[track];this.r=rng(track+5);this.I=0;this.shift=0;this.lift=0;this.pass=0;this.sec=0;this.bar=0;this.q=[];this.live=0;const n=(k,p={},...to)=>{const x=new self[k](ctx,p);for(const t of to)x.connect(t);return x},f=(type,frequency,to,gain=0,Q=.7)=>n('BiquadFilterNode',{type,frequency,gain,Q},to);
  const g=(gain,...to)=>n('GainNode',{gain},...to),pan=(p,to)=>n('StereoPannerNode',{pan:p},to);
  this.out=g(0,dest);this.lp=f('lowpass',19000,this.trim=g(.46,this.sg=g(1,this.out)),0,.5);const glue=n('DynamicsCompressorNode',{threshold:-14,knee:10,ratio:3,attack:.012,release:.16},this.lp),mix=this.mix=g(.5,f('highpass',36,f('highshelf',6000,glue,4)));
  const room=n('ConvolverNode',{buffer:I.room},g(.5,mix)),plate=n('ConvolverNode',{buffer:I.plate},g(.5,mix));this.pump=g(1,mix);const P=this.pump;
  const L=this.L={drum:g(1,mix),top:g(0,mix),bass:g(1,P),gtr:g(0,P),org:g(0,P),brass:g(0,P),lead:g(0,mix),bell:g(0,mix),box:g(.5,mix)};
  L.drum.connect(g(.22,room));L.top.connect(g(.1,room));L.brass.connect(g(.3,plate));L.lead.connect(g(.32,plate));L.bell.connect(g(.45,plate));L.box.connect(g(.6,plate));L.org.connect(g(.12,plate));L.gtr.connect(g(.1,room));
  // drums: parallel crush for size
  const sm=n('WaveShaperNode',{curve:tanh(3.2)},g(.2,L.drum));this.kit=g(.8,L.drum,sm);this.hats=pan(.28,this.kit);this.rideP=pan(-.3,L.top);this.topP=pan(-.35,L.top);this.toms={hi:pan(-.4,this.kit),m:pan(.05,this.kit),l:pan(.4,this.kit)};
  // guitar amps: tighten, push mids, clip, speaker cabinet
  const amp=(drive,p,to,lead)=>{const cab=f('highpass',lead?180:80,f('peaking',lead?500:210,f('peaking',lead?1500:2300,f('lowpass',lead?3300:3500,f('lowpass',lead?4600:5000,pan(p,to)),0,.8),lead?1:-2,.8),lead?3:7,.7)),pre=n('WaveShaperNode',{curve:tanh(drive,.12),oversample:'2x'},cab);return g(1,f('highpass',lead?200:90,f('peaking',650,pre,3,.5)))};
  this.gl=amp(7,-.72,L.gtr);this.gr=amp(8.5,.72,L.gtr);this.ga=amp(11,.12,L.lead,1);
  // bass: clean low end plus a growling middle
  this.bs=g(1,f('lowpass',380,f('peaking',170,g(.9,L.bass),5,.8)),f('highpass',180,n('WaveShaperNode',{curve:tanh(6,.1),oversample:'2x'},f('peaking',900,f('lowpass',2600,g(.2,L.bass)),4))));
  // organ: rotating speaker
  this.trem=g(.8,L.org);n('OscillatorNode',{frequency:6.4},g(.16,this.trem.gain)).start();this.og=g(1,n('WaveShaperNode',{curve:tanh(1.8,.1)},f('lowpass',3400,this.trem)));this.ow=ctx.createPeriodicWave(new Float32Array(17),Float32Array.from({length:17},(_,i)=>({1:.8,2:1,3:.75,4:.55,6:.2,8:.32,16:.05})[i]||0));
  this.bz=g(1,n('WaveShaperNode',{curve:tanh(1.5)},L.brass));this.lz=g(1,n('WaveShaperNode',{curve:tanh(1.5)},L.lead));this.vib=n('OscillatorNode',{frequency:5.3},this.vd=g(14));this.vib.start();
  // echo for the melody
  const d=this.echo=n('DelayNode',{delayTime:45/this.s.bpm,maxDelayTime:1}),fb=f('lowpass',2400,g(.3,d));d.connect(fb);d.connect(g(.2,mix));L.lead.connect(d);L.bell.connect(d);L.box.connect(d);
  this.heat(.2,0,1)}
 get spb(){return 60/(this.s.bpm*(this.lift?1.03:1))}
 /** Intensity -> how loud each layer is. */
 heat(I,t,now){I=clamp(I,0,1);if(!now&&Math.abs(I-this.I)<.012)return;this.I=I;const u=(a,b)=>smooth((I-a)/(b-a)),k=I>=this.last?.12:.7;this.last=I;
  this.v={drum:.72+.28*u(.1,.6),top:.85*u(.5,.85),bass:.8+.2*u(.1,.5),gtr:.12+.4*u(.12,.6),org:.75-.1*u(.5,.9),brass:.05+.95*u(.32,.7),lead:.3*u(.4,.72),bell:.42*(1-u(.42,.72))};const tv=.27+.2*u(.2,.75);now?this.trim.gain.setValueAtTime(tv,t):this.trim.gain.setTargetAtTime(tv,t,k);
  for(const n in this.v){const p=this.L[n].gain;now?p.setValueAtTime(this.v[n],t):p.setTargetAtTime(this.v[n],t,k)}}
 muffle(f,t){this.lp.frequency.cancelScheduledValues(t);this.lp.frequency.setTargetAtTime(f,t,f>5000?.18:.09)}
 fade(v,t,k=.1){this.out.gain.cancelScheduledValues(t);this.out.gain.setTargetAtTime(v,t,k)}
 buf(b,t,g,to,rate=1,dur=0){const s=this.c.createBufferSource(),e=this.c.createGain();t=Math.max(t,0);s.buffer=b;s.playbackRate.value=rate;e.gain.setValueAtTime(g,t);s.connect(e);e.connect(to);s.start(t);if(dur){e.gain.setValueAtTime(g,t+dur);e.gain.setTargetAtTime(0,t+dur,.012);s.stop(t+dur+.09)}return s}
 drum(k,t,v,rate=1){const a=I[k in I?k:'tom'],b=a[this.r()*a.length|0],g=(v/9)**1.5,to={kick:this.kit,snare:this.kit,clap:this.kit,hat:this.hats,open:this.hats,ride:this.rideP,tamb:this.topP,cow:this.topP,crash:this.kit,rev:this.kit}[k]||this.toms[k],lv={kick:.86,snare:.82,clap:.4,hat:.2,open:.2,ride:.4,tamb:.3,cow:.24,crash:.36,rev:.28,hi:.75,m:.8,l:.9}[k];
  this.buf(b,t,g*lv,to,rate*({hi:1.45,m:1.12,l:.84}[k]||1)*(1+(this.r()-.5)*.02));
  if(k==='kick'){const p=this.pump.gain;p.setTargetAtTime(1-.36*g,t,.004);p.setTargetAtTime(1,t+.05,.055)}}
 string(set,m,t,dur,v,to,take=0,cents=0){const keys=I[set];let k=40;if(set==='bass')k=28;while(keys[k+4]&&Math.abs(k+4-m)<=Math.abs(k-m))k+=4;const a=keys[k];this.buf(a[take%a.length],t,v,to,2**((m-k+cents/100)/12),dur)}
 guitar(m,mod,t,dur,v){const mute=mod==='m'||mod==='x',set=mute?'mute':'gtr',ns=mod==='p'?[0,7,12]:mod==='b'?[0,9]:mod==='x'?[0,5]:[0];if(mute)dur=Math.min(dur,mod==='x'?.035:.13);
  for(let s=0;s<2;s++){const o=this.r()*.009;for(const n of ns)this.string(set,m+n,t+o+(n?.003:0),dur*.94,v*(n?.55:.8)*(mute?1.15:1),s?this.gr:this.gl,s,s?5:-4)}}
 /** Brass section: filter opens like a player leaning in, short pitch scoop, late vibrato. */
 brass(ms,t,dur,v,to=this.bz,rich=2){const c=this.c,f=c.createBiquadFilter(),e=c.createGain(),end=t+dur,top=900+4200*v;f.Q.value=1.1;f.frequency.setValueAtTime(380,t);f.frequency.exponentialRampToValueAtTime(top,t+.035);f.frequency.setTargetAtTime(top*.5,t+.05,.12);
  e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(v,t+.016);e.gain.setTargetAtTime(v*.66,t+.03,.09);if(dur>.7)e.gain.setTargetAtTime(v*.9,t+.3,dur*.4);e.gain.setTargetAtTime(0,end,.03);f.connect(e);e.connect(to);const g=.34/Math.sqrt(ms.length*rich);
  for(const m of ms)for(let i=0;i<rich;i++){const o=c.createOscillator(),h=c.createGain();o.type='sawtooth';h.gain.value=g;o.frequency.value=hz(m);const d=(i-.5)*13+(this.r()-.5)*5;o.detune.setValueAtTime(d-70,t);o.detune.linearRampToValueAtTime(d,t+.045);o.connect(h);h.connect(f);const vb=dur>.35;if(vb){this.vd.connect(o.detune);o.onended=()=>{try{this.vd.disconnect(o.detune)}catch{}}}o.start(t);o.stop(end+.2)}}
 organ(ms,t,dur,v){const e=this.c.createGain();e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(v*.2,t+.006);e.gain.setTargetAtTime(v*.14,t+.01,.05);e.gain.setTargetAtTime(0,t+dur,.012);e.connect(this.og);for(const m of ms){const o=this.c.createOscillator();o.setPeriodicWave(this.ow);o.frequency.value=hz(m-12);o.connect(e);o.start(t);o.stop(t+dur+.1)}}
 voicing(ch,lo){return ch.tones.map(p=>{let m=lo+((p+this.shift-lo)%12+12)%12;return m})}
 /** Queue every event of the next bar. */
 bars(t0){const S=this.s,sec=S.song[this.sec],b=this.bar,B=this.spb,add=(t,f)=>this.q.push({t,f}),cyc=(a,d)=>typeof a==='string'?S[a][b%S[a].length]:a?.[b%a.length]??d,last=b===sec.bars-1,half=(b&3)===3&&b!==sec.bars-1;
  const at=(p,e)=>{const n=p.n,s=n===16&&e.i%2?(S.swing-.5)*.5*B:0;return t0+e.i/n*4*B+s},len=(p,e)=>e.len/p.n*4*B,hum=()=>(this.r()-.5)*.007;
  const cs=cyc(sec.ch).split(' ').map(chord),chAt=e=>t=>cs[Math.min(cs.length-1,Math.floor((t-t0+.01)/(4*B)*cs.length))],ch=chAt();this.ch=cs[0];this.sg.gain.setTargetAtTime({chorus:1.14,verse:.9}[sec.d]||1,t0,.03);
  const root=(t,lo)=>sec.rel?lo+((ch(t).root-lo)%12+12)%12+this.shift:S.key-40+lo+this.shift;
  // drums, with a fill at the end of each section
  const D=S.drums[sec.d],F=last&&sec.d!=='build'&&!sec.calm?S.fills[(this.sec+this.pass)%S.fills.length]:null,map={k:'kick',s:'snare',h:'hat',top:'tamb',ride:'ride',clap:'clap',cow:'cow',hi:'hi',m:'m',l:'l'};
  for(const k in map){const s=F?(F[k]??(k==='top'?cyc(D[k]):null)):cyc(D[k]);if(!s)continue;const p=parse(s);for(const e of p){const t=at(p,e);add(t,()=>{if((k==='top'||k==='ride')&&this.v.top<.04)return;const v=+e.v*(.94+this.r()*.1);this.drum(k==='h'&&half&&e.i>=p.n-2?'open':map[k],t+(k==='k'||k==='s'?0:hum()),v)})}}
  if(b===0&&sec.crash)add(t0,()=>this.drum('crash',t0,9));else if(sec.crash&&b%4===0)add(t0,()=>this.I>.5&&this.drum('crash',t0,6.5,1.08));if(sec.d==='chorus'&&b%2===0&&b%4)add(t0,()=>this.I>.75&&this.drum('crash',t0,5,1.2));
  if(sec.rise&&last){const w=I.rev[0].duration,t=t0+4*B-w;add(Math.max(t,t0),()=>{const o=Math.max(0,t0-t),s=this.c.createBufferSource(),g=this.c.createGain();g.gain.value=.3;s.buffer=I.rev[0];s.connect(g);g.connect(this.kit);s.start(Math.max(t,t0),o)})}
  // match point: extra double-time kicks
  if(this.lift&&!F&&!sec.calm)for(let i=1;i<8;i+=2){const t=t0+i*B/2+(S.swing===.5?B/6:0);add(t,()=>this.drum('kick',t,5))}
  // guitar, and bass that doubles it when it has no part of its own
  const gs=cyc(sec.g),bs=cyc(sec.ba);
  if(gs){const p=parse(gs);for(const e of p){const m=/(-?\d+)(\D?)/.exec(e.v),t=at(p,e),d=len(p,e),n=+m[1],ac=e.i%(p.n/4)===0?1:.86;add(t,()=>{if(this.v.gtr>.02)this.guitar(root(t,40)+n,m[2],t+hum()*.5,d,ac)});if(!bs)add(t,()=>m[2]!=='x'&&this.string('bass',root(t,28)+n,t,Math.max(.09,d*.9),(m[2]==='m'?.72:.95)*ac,this.bs))}}
  if(bs){const p=parse(bs);for(const e of p){const t=at(p,e);add(t,()=>this.string('bass',root(t,28)+ +e.v,t+hum()*.4,len(p,e)*.88,.8+(e.i%(p.n/4)?0:.16)+this.r()*.05,this.bs))}}
  const os=cyc(sec.org);if(os){const p=parse(os);for(const e of p){const t=at(p,e);add(t,()=>this.organ([...this.voicing(ch(t),62),...this.voicing(ch(t),74).slice(0,1)],t+hum(),len(p,e)*.9,+e.v/9))}}
  const br=cyc(sec.br);if(br){const p=parse(br);for(const e of p){const t=at(p,e);add(t,()=>{if(this.v.brass>.07)this.brass([...this.voicing(ch(t),60),root(t,40)+12],t+hum(),len(p,e)*.8,+e.v/9)})}}
  // the tune: music box when calm, horns and lead guitar when it kicks off
  const ms=cyc(sec.mel);if(ms){const p=parse(ms);for(const e of p){const t=at(p,e),d=len(p,e),m=midi(e.v)+this.shift;add(t,()=>{if(sec.box||this.v.bell>.03)this.buf(I.bell[0],t+hum(),.5+this.r()*.1,sec.box?this.L.box:this.L.bell,2**((m-84)/12));
   if(!sec.box&&this.v.lead>.03){this.brass([m-12,m],t,d*.9,.85,this.lz);this.string('gtr',m-12,t+.004,d*.96,.8,this.ga,0);if(sec.harm&&this.I>.6)this.string('gtr',this.third(ch(t),m-12),t+.008,d*.96,.5,this.ga,1)}})}}
  const ws=cyc(sec.wail);if(ws){const p=parse(ws);for(const e of p){const t=at(p,e),d=len(p,e),m=midi(e.v)-12+this.shift;add(t,()=>{if(this.v.lead>.03){this.string('gtr',m,t,d*.97,1,this.ga,0);if(d>.4)this.string('gtr',m+12,t+.02,d*.9,.25,this.ga,1)}})}}
  this.q.sort((a,b)=>a.t-b.t)}
 /** Nearest chord note above the tune, at least a third up. */
 third(ch,m){let n=m+3;while(!ch.tones.some(p=>(p+this.shift)%12===n%12))n++;return n}
 begin(t,pickup){this.next=t;this.t0=t;this.go=1;this.q.length=0;if(pickup){const B=this.spb,S=this.s;[5,6,7,9].forEach((v,i)=>this.drum(i<2?'hi':i<3?'m':'l',t+i*B/2,v));for(let i=0;i<4;i++)this.guitar(S.key,'m',t+i*B/2,.12,.7);for(let i=0;i<4;i++)this.drum('snare',t+(1.5+i/8)*B,4+i*1.5);this.next=t+2*B}}
 /** Play everything due before `until`. */
 run(until,now=0){if(!this.go)return;if(this.next<now-.3){this.q.length=0;this.next=now+.05}
  while(this.q.length||this.next<until){if(!this.q.length||this.next<until&&this.next<=this.q[0].t){this.t0=this.next;this.bars(this.next);this.next+=4*this.spb;this.step();continue}
   if(this.q[0].t>=until)break;const e=this.q.shift();if(e.t>=now-.03)e.f()}}
 step(){const S=this.s,sec=S.song[this.sec];if(++this.bar<sec.bars){if(this.wantLift&&this.bar%4===0)this.up();return}this.bar=0;this.sec=(this.sec+1)%S.song.length;if(!this.sec)this.pass++;
  if(S.song[this.sec].calm&&this.I>.62)this.sec++;   // no music box in the middle of a firefight
  if(this.wantLift)this.up()}
 up(){this.wantLift=0;this.lift=1;this.shift=2}
 grid(now,div=.5){const g=this.spb*div;return this.t0+Math.ceil((now+.02-this.t0)/g)*g}
 /** Knockout by you: the horns answer on the beat, higher with each one in a row. */
 cheer(now,n){if(!this.go||!this.ch)return;const t=this.grid(now),lo=60+Math.min(n,4)*3,v=this.voicing(this.ch,lo),to=this.L.box;this.brass(v,t,.11,.85,to);this.brass(v.map(m=>m+(n>1?12:0)),t+this.spb*(this.s.swing===.5?2/3:.5),.26,1,to);this.drum('crash',t,7,1.1)}
 /** 3, 2, 1: one drum hit and a chug pattern per count, rising. */
 count(now,n){const S=this.s,k=3-clamp(n,1,3),t=now+.01;this.drum('kick',t,9);this.drum('l',t,9);this.guitar(S.key+[0,3,5][k],'p',t,.2,.9);this.string('bass',S.key-12+[0,3,5][k],t,.25,.9,this.bs);for(let i=1;i<4;i++){this.guitar(S.key+[0,3,5][k],'m',t+i*.25,.1,.5+i*.1);this.drum(['hi','m','l'][(i+k)%3],t+i*.25,3+k+i)}if(n===1)for(let i=0;i<6;i++)this.drum('snare',t+.5+i/12,4+i*.8)}
 /** Last chord of the match, then the calm version carries on under the results. */
 finale(now,won){const t=now+.03,S=this.s,B=this.spb,r=S.key+this.shift;this.q.length=0;const ch=chord(['E','A'][SONGS.indexOf(S)]),v=this.voicing(ch,62);
  if(won){[7,9,11].forEach((n,i)=>{const x=t+i*B/3;this.brass([r+12+n,r+24+n],x,B*.26,.8,this.L.box);this.drum('snare',x,6+i)})}const x=t+(won?B:0);this.guitar(r,'p',x,1.9,1);this.string('bass',r-12,x,1.5,1,this.bs);this.brass(won?[r+12,...v,r+36]:[r+12,r+19],x,won?1.7:.8,won?.8:.6,this.L.box);this.drum('crash',x,9);this.drum('kick',x,9);this.drum('l',x,9);
  this.sec=S.song.findIndex(s=>s.calm);this.bar=0;this.lift=0;this.shift=0;this.wantLift=0;this.next=x+B*4;this.t0=this.next}
 kill(t){this.fade(0,t,.09);this.go=0;this.q.length=0;setTimeout(()=>{try{this.out.disconnect();this.vib.stop();this.lp.disconnect()}catch{}},900)}}

// ---------------------------------------------------------------- following the fight
let band=null,timer=0,want=-1,heat=0,floor=.24,forced=-1,level=.24,lastT=0,paused=false,down=false,drafting=false,over=false,point=false,chain=0,chainT=-9,asked=0;
const AHEAD=.24,vol=()=>document.hidden?0:.88*(paused?.55:down||drafting?.7:1),near=(p,r)=>{const m=G.me?.pos;if(!m||!p)return 0;return clamp(1-Math.hypot(p.x-m.x,p.y-m.y,p.z-m.z)/r,0,1)},warm=v=>{heat=Math.min(1,heat+v)};
/** Behind a wall while you are down, choosing a card or paused. */
const muffle=()=>{if(!band||!actx())return;const t=actx().currentTime;band.muffle(paused?480:down||drafting?1100:19000,t);band.fade(vol(),t)};
function tick(){const c=actx();if(!c||!band){if(want>=0&&c&&ready)launch();return}const t=c.currentTime,dt=clamp(t-lastT,0,.3);lastT=t;if(c.state!=='running')return;
 if(!paused)heat=Math.max(0,heat-dt*(heat>.6?.085:.06));
 const goal=forced>=0?forced:over?.2:clamp(Math.max(floor+heat*(1-floor),point?.82:0),0,1);level+=(goal-level)*(1-Math.exp(-dt*(goal>level?4:.9)));band.heat(level,t);
 if(!band.go&&!band.hold)band.begin(t+.06,1);else if(!band.go&&t>band.hold){band.hold=0;band.begin(t+.05,1)}
 band.run(t+AHEAD,t)}
function launch(){const c=actx();band?.kill(c.currentTime);band=new Band(c,musicBus(),want);want=-1;lastT=c.currentTime;level=floor;band.hold=G.phase==='countdown'?c.currentTime+5:0;muffle();tick()}
/** Start tune 0 or 1. If the sound engine is not awake yet it begins as soon as it is. */
export function start(track=0){want=((track|0)%2+2)%2;heat=0;over=point=down=drafting=paused=false;chain=0;floor=G.mode==='rounds'?.3:.24;const id=++asked;clearInterval(timer);timer=setInterval(tick,40);prepare().then(()=>{if(id===asked&&want>=0&&actx())launch()});if(band&&actx()){band.kill(actx().currentTime);band=null}}
export function stop(){asked++;want=-1;clearInterval(timer);timer=0;if(band&&actx())band.kill(actx().currentTime);band=null}
/** Force the intensity 0..1 (or -1 to follow the fight again). */
export function intensity(v=-1){forced=v}
bus.on('shot',e=>{if(e.a?.isMe)warm(.012);else warm(.014*near(e.pos||e.a?.pos,22))});
bus.on('hit',e=>{if(e.a?.isMe&&!e.v?.isMe)warm(e.killed?.1:.045);else if(e.v?.isMe)warm(.07);else warm(.012*near(e.pos||e.v?.pos,18))});
bus.on('explode',e=>warm(.09*near(e.pos,24)));bus.on('dash',e=>e.a?.isMe&&warm(.02));bus.on('block',e=>e.a?.isMe&&warm(.06));bus.on('streak',e=>e.a?.isMe&&warm(.15));bus.on('lead',e=>e.a?.isMe&&warm(.12));
bus.on('ko',e=>{const c=actx();if(e.v?.isMe){down=true;chain=0;muffle()}else if(e.a?.isMe){warm(.22);if(band&&c&&!over){const n=c.currentTime;chain=n-chainT<6?chain+1:0;chainT=n;band.cheer(n,chain)}}else warm(.08*near(e.v?.pos,25))});
bus.on('spawn',e=>{if(e.a?.isMe){down=drafting=false;muffle()}});bus.on('draft',e=>{if(!e.a||e.a.isMe){drafting=true;muffle()}});bus.on('drafted',e=>{if(!e.a||e.a.isMe){drafting=false;muffle()}});
bus.on('matchpoint',()=>{if(!point&&band)band.wantLift=1;point=true});
bus.on('countdown',e=>{const c=actx();if(!c||!band||band.go)return;const t=c.currentTime;if(e.n>0){band.hold=t+3;band.count(t,e.n)}else{band.hold=0;warm(.45);band.begin(t+.02)}});
bus.on('matchend',e=>{over=true;point=down=drafting=false;muffle();if(band?.go)band.finale(actx().currentTime,!!(e?.winner?.isMe||e?.winner===G.me))});
bus.on('pause',e=>{paused=!!e?.on;muffle()});
if(typeof document!=='undefined')document.addEventListener('visibilitychange',muffle);
if(typeof window!=='undefined')setTimeout(prepare,6000);   // instruments are ready long before the first match

/** Test render without speakers: render(track,seconds,t=>intensity,{from:section,script(band,t)}) -> AudioBuffer. */
export async function render(track,sec,heatAt=()=>.8,{from=0,script}={}){await prepare();const c=new OfflineAudioContext(2,sec*SR,SR),b=new Band(c,c.destination,track);b.sec=from;b.heat(heatAt(0),0,1);b.out.gain.value=1;b.begin(.02);const go=t=>{b.heat(heatAt(t),t);script?.(b,t);b.run(t+.25,t)};go(0);for(let i=1;i*.1<sec;i++)c.suspend(i*.1).then(()=>{go(c.currentTime);c.resume()});return c.startRendering()}
export const songs=SONGS;
