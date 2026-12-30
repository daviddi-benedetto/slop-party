// Main menu music, "Toybox Strut": a soul-jazz groove in F, 96 bpm, 52 bars, all synthesised here. start() / stop().
// How it works: plucked, struck and drum sounds are modelled once into buffers; organ and whistle are live oscillators; a small
// sequencer reads the score below a few steps ahead of the audio clock. Every pass of the loop varies the solo, fills and touch.
import {actx,musicBus} from '../audio.js';
import {rng,clamp} from '../util.js';

// ───────────── The score ─────────────
// Notes are "step.note.length" (16 steps a bar). > = accent, - = soft, / = slide up into it, x = muted ghost note.
const BPM=96,STEP=60/BPM/4,SWING=.158;                         // SWING: how late every second 16th lands, as a part of a step
const CH={F9:'A3 C4 Eb4 G4',Bb13:'Ab3 C4 D4 G4','D7#9':'F#3 C4 E#4 A4',Gm9:'Bb3 D4 F4 A4',C13:'Bb3 D4 E4 A4',Bbj9:'A3 C4 D4 F4',Am7:'G3 C4 E4 A4','D7b9':'F#3 A3 C4 Eb4',
 C9s:'Bb3 D4 F4 G4',Dm9:'F3 A3 C4 E4',G13:'F3 A3 B3 E4','A7#5':'G3 C#4 E#4 B4'};
const BASS={
 a:['0.F1.3> 3.F2.1 5.x 6.Eb2.2 8.C2.2 10.D2.1 11./Eb2.2 14.C2.1 15.A1.1-','0.F1.3> 3.F1.1- 4.A1.2 6.C2.2> 9.x 10.D2.2 12.C2.1 13.A1.1 14.Ab1.2','0.Bb1.3> 3.Bb1.1- 6.F2.2> 8.Ab2.2 10.G2.1 11.F2.1 13.x 14./D2.2',
  '0.F1.3> 3.C2.1 6.F2.2> 9.x 10.Eb2.1 11.D2.1 12.C2.2 14.A1.1 15.C2.1-','0.F1.3> 3.F2.1 5.x 6.Eb2.2 8.C2.2 10.A1.1 11.C2.2 14./E2.2','0.D2.3> 3.D2.1- 6.A1.2> 8.C2.2 10./F#2.2 13.x 14.F#1.2','0.G1.3> 3.D2.1 6.G2.2> 8.F2.2 10.D2.2 13.x 14.B1.2',
  '0.C2.3> 3.C2.1- 6.G1.2> 8.Bb1.2 10.C2.1 11.D2.1 12.Eb2.1 13.E2.2 15.E1.1'],
 b:['0.Bb1.5> 6.F2.2 8.D2.2 10.F2.2- 12.Bb1.2 14./Bb1.2','0.A1.5> 6.E2.2 8.D2.4> 12.C2.2 14.F#1.2','0.G1.5> 5.x 6.D2.2 8.G2.2 10.F2.2 12.D2.2 14.B1.2','0.C2.5> 6.G1.2 8.C2.3 11.Bb1.1- 12.G1.2 14.A1.2',
  '0.Bb1.5> 5.x 6.F2.2 8./A2.2 10.F2.2 12.D2.2 14.Bb1.2','0.A1.5> 6.E2.2 8.D2.4> 12.A1.2 14.Ab1.2','0.G1.5> 5.x 6.D2.2 8.G2.2 10.A2.1 11.Bb2.1 12.G2.2 14.D2.2','0.C2.5> 6.C2.2 8.C2.2- 10.G1.2 12.Bb1.2 14.E2.2'],
 c:['0.D2.6> 7.A1.1- 8.C2.2 10./D2.5','0.G1.6> 7.D2.1- 8.F2.2 10.E2.2 12.D2.2 14.C#2.2','0.D2.5> 6./F2.2 8.A2.3 11.G2.1 12.F2.2 14.E2.2-','0.G1.5> 6.B1.2 8.D2.2 10./F2.2 13.x 14.A1.2','0.Bb1.7> 8./F2.2 10.D2.5','0.A1.6> 8.C#2.2 10.F2.2 12.G2.2 14.E2.2','0.D2.6> 8.C2.2 10.A1.5',
  '0.C2.6> 8.C2.2- 10.C2.2 12.C2.2 14./E2.2>']};
const HOOK={
 1:['0.C5.3> 3.D5.3 6.F5.4> 10.D5.2 12.C5.2 14.A4.2-','2.Ab4.1- 3.A4.3 6.C5.8>','0.D5.3 3.F5.3> 6.G5.4> 10.F5.2 12.D5.2 14.C5.2-','3.Ab4.1- 4.A4.2 6.F4.6>','0.C5.3> 3.D5.3 6.F5.4> 10.D5.2 12.C5.2 14.A4.2-','0.F5.3> 3.D5.3 6.C5.2 8.A4.2- 10.F#4.5','0.Bb4.2 2.D5.2 4.F5.2 6.A5.4> 10.G5.2 12.F5.2 14.D5.2-','0.E5.3> 3.D5.3 6.C5.2 8.Bb4.2 10.A4.2- 12.G4.2 14.E4.2'],
 2:['0.C5.3> 3.D5.2 5.E5.1- 6.F5.4> 10.D5.2 12.C5.2 14.A4.2-','2.F5.1 3.D5.3 6.C5.2 8.A4.6>','0.D5.3 3.F5.3> 6.G5.3> 9.Ab5.1- 10.G5.2 12.F5.2 14.D5.2-','0.C5.3 3.A4.3- 6.F4.6>','0.C5.3> 3.D5.3 6.F5.4> 10.A5.2 12.G5.2 14.F5.2-','0.F#5.3> 3.D5.3 6.C5.2 8.A4.2- 10.F#4.5','0.Bb4.2 2.D5.2 4.F5.2 6.A5.4> 10.Bb5.2 12.A5.2 14.F5.2-','0.E5.3> 3.G5.3 6.A5.2> 8.G5.2 10.E5.2- 12.D5.2 14.C5.2']};
const SOLO=[['2.A4.2 4.C5.2 6.E5.7> 14.D5.2-','0.B4.3 3.D5.3 6.E5.9>','2.F5.1 3.E5.1- 4.D5.2 6.C5.2 8.A4.4> 13.G4.1- 14.A4.2','0.B4.5> 6.A4.2 8.E4.7','0.D5.3 3.F5.3 6.A5.4> 10.G5.2 12.F5.2 14.D5.2-','0.C#5.4 4.F5.2 6.A5.4> 10.G5.2 12.F5.2 14.C#5.2-','0.E5.6> 6.C5.2 8.A4.3 11.F4.5','0.G4.2- 2.A4.2- 4.C5.2 6.D5.2 8.F5.2 10.G5.2 12.A5.2> 14.C6.2>'],
 ['0.E5.3> 3.F5.1- 4.E5.2 6.C5.5 11.A4.1- 12.C5.4','2.B4.2 4.D5.2 6.F5.2 8.E5.8>','0.A5.3> 3.G5.1- 4.F5.2 6.E5.2 8.C5.2- 10.D5.6','3.E5.1- 4.D5.1 5.B4.1- 6.A4.6> 12.G4.2 14.B4.2-','0.D5.2 2.C5.1- 3.D5.3 6.F5.5> 11.A5.5','0.G5.3> 3.F5.1- 4.C#5.2 6.A4.7 14.C#5.2-','0.E5.4> 5.D5.1- 6.C5.2 8.E5.2 10.A5.6>','0.Bb4.2- 2.D5.2- 4.F5.2 6.G5.2 8.A5.2 10.Bb5.2 12.C6.4>']];
const WHISTLE=['0.D6.6> 6.C6.2 8.A5.7','0.C6.6 6.A5.2 8.F#5.3 11.A5.5','0.Bb5.6> 6.A5.2 8.F5.3 11.D5.3 14.F5.2-','0.G5.9 10.A5.2 12.Bb5.2 14.C6.2','0.D6.6 6.F6.2> 8.D6.4 12.C6.4','0.A5.6 6.C6.2 8.F6.4> 12.E6.4','0.D6.6 6.Bb5.2 8.G5.3 11.A5.3 14.Bb5.2-','0./C6.9>'];
const ANSWER=['','8.C5.2 10.D5.1 11.Eb5.1 12.C5.3','','10.Eb5.1 11.D5.1 12.C5.2 14.A4.2','','','','12.G4.1 13.A4.1 14.Bb4.1 15.B4.1'];   // organ licks in the gaps of the tune
const D={ // drums, one letter a step: X accent, o normal, - ghost, . rest
 thin:{kick:'X.........o.....',hat:'..o...o...o...o.',snap:'....X.......X...',shaker:'-.o--.o--.o--.o-'},
 main:{kick:'X..-..o...X..-..',snare:'....X..-.-..X..-',hat:'X-o-X-o-X-o-X-O-',shaker:'-.o--.o--.o--.o-',conga:'...o..OO...o..O.'},
 full:{kick:'X..o..o...X..-o.',snare:'....X..-.-..X..-',hat:'X-o-X-oOX-o-X-O-',clap:'....X.......X...',shaker:'o-o-o-o-o-o-o-o-',conga:'...o..OO...o.oO.'},
 ride:{kick:'X.....o.o.X.....',rim:'....X..-....X...',hat:'X-o-X-o-X-o-X-O-',shaker:'o-o-o-o-o-o-o-o-',conga:'...o..OO...o..O.'},
 air:{kick:'X.........o.....',snap:'....X.......X...',shaker:'-.o--.o--.o--.o-',conga:'......OO......O.'},
 fill0:{kick:'X..o..o...X.....',snare:'....X..-X-oX-oXX',hat:'X-o-X-o-........',clap:'....X...........'},
 fill1:{kick:'X..o..o...o...o.',snare:'....X..-....XoXX',hat:'X-o-X-o-X-o-....',conga:'........OooOoO..'}};
const STAB={off:'3.1> 6.1.5 10.1 13.1-',funk:'2.1- 3.1> 6.1.5> 9.1- 10.1 14.1',pad:'0.14',split:'0.7 8.7'};
// bars, loudness, chords, bass, tune, organ part, drums, brightness of the organ (from, to), extras
const F8=['F9','F9','Bb13','F9','F9','D7#9','Gm9','C13'],B8=['Bbj9','Am7 D7b9','Gm9','C9s','Bbj9','Am7 Dm9','Gm9','C9s C13'],C8=['Dm9','G13','Dm9','G13','Bbj9','A7#5','Dm9','C9s'];
const SONG=[{n:4,vol:0.8,ch:F8,bass:'a',dr:'thin',haze:1,lp:[680,1220]},
 {n:8,vol:0.82,ch:F8,bass:'a',tune:HOOK[1],org:'off',dr:'main',lp:[1220,1760],crash:.5},
 {n:8,vol:0.95,ch:F8,bass:'a',tune:HOOK[2],org:'off',dr:'full',lp:[1620,2300],gtr:1,ans:1,crash:.7},
 {n:8,vol:0.92,ch:B8,bass:'b',whistle:WHISTLE,org:'split',dr:'ride',lp:[1080,3240],gtr:.95,crash:.7,fast:1},
 {n:8,vol:1.08,ch:F8,bass:'a',tune:HOOK[1],org:'funk',dr:'full',lp:[2030,2700],gtr:1,ans:1,crash:1},
 {n:8,vol:0.66,ch:C8,bass:'c',solo:1,org:'split',dr:'air',lp:[570,2030],crash:.4},
 {n:8,vol:1.12,ch:F8,bass:'a',tune:HOOK[2],octave:1,org:'funk',dr:'full',lp:[2300,3100],gtr:1,ans:1,crash:1,fast:1}];
export const BARS=SONG.reduce((s,x)=>s+x.n,0),BAR=STEP*16;

const NN={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const midi=s=>NN[s[0]]+(s.includes('#')?1:0)-(s[1]==='b'?1:0)+12*(+s.at(-1)+1),hz=m=>440*2**((m-69)/12);
const chord=c=>CH[c].split(' ').map(midi);
const notes=s=>s?s.split(' ').map(w=>{const v=w.endsWith('>')?1:w.endsWith('-')?.5:.75;w=w.replace(/[>-]$/,'');const[a,b,l]=w.split('.');return b==='x'?{s:+a,ghost:1,v:.5,l:1}:{s:+a,m:midi(b.replace('/','')),l:+l,v,slide:b[0]==='/'}}):[];
const VEL={X:1,O:.8,o:.62,'-':.28};
/** Turns the score into one list of events per 16th step. */
const EV=(()=>{const ev=Array.from({length:BARS*16},()=>[]);let bar=0;
 SONG.forEach((q,qi)=>{for(let b=0;b<q.n;b++,bar++){const at=(s,...e)=>ev[bar*16+s].push(e),last=b===q.n-1,cs=q.ch[b].split(' ');
  if(!b){at(0,'section',q);if(q.crash)at(0,'crash',q.crash)}
  if(last&&SONG[(qi+1)%SONG.length].crash>.6)at(6,'swell');
  for(const n of notes(BASS[q.bass][b]))at(n.s,'bass',n);
  for(const n of notes(q.tune?.[b])){at(n.s,'vibes',n);if(q.octave)at(n.s,'whistle',{...n,m:n.m+12,v:n.v*.6})}
  for(const n of notes(q.whistle?.[b]))at(n.s,'whistle',n);
  if(q.whistle&&b%2)at(8,'bloom',chord(cs.at(-1)),.34);
  if(q.haze&&b%2===0)at(0,'bloom',chord('F9'),.36);
  if(q.solo){for(const k of[0,1])for(const n of notes(SOLO[k][b]))at(n.s,'vibes',{...n,pass:k});if(b%2===0)at(0,'bloom',chord(cs[0]),.4)}
  if(q.ans)for(const n of notes(ANSWER[b]))at(n.s,'lick',n);
  if(q.org)for(const w of STAB[q.org].split(' ')){const v=w.endsWith('>')?1:w.endsWith('-')?.45:.75,[s,...l]=w.replace(/[>-]$/,'').split('.');at(+s,'organ',chord(cs[+s>=8?cs.length-1:0]),+l.join('.'),v)}
  if(q.gtr)for(const[s,l,v]of[[2,.25,.35],[3,.25,.5],[4,.9,1],[7,.25,.45],[10,.25,.4],[11,.25,.55],[12,.9,1],[15,.25,.4]])at(s,'gtr',chord(cs[s>=8?cs.length-1:0]),l,v*q.gtr);
  const hit=(p,pass)=>{for(const k in p)for(let s=0;s<16;s++)if(p[k][s]!=='.')at(s,k,VEL[p[k][s]],p[k][s],pass)};
  if(last&&q.dr!=='thin'&&q.dr!=='air'){hit(D.fill0,0);hit(D.fill1,1)}else if(last){hit(D[q.dr]);hit({snare:'..........-.-o-oX'.slice(1)})}else hit(D[q.dr])}});return ev})();

// ───────────── Sound modelling: every struck sound is computed once into a buffer ─────────────
const bank=new Map();
/** Biquad as a per-sample function (RBJ cookbook). */
function bq(sr,type,f,q=.7,db=0){const w=2*Math.PI*Math.min(f,sr*.45)/sr,c=Math.cos(w),a=Math.sin(w)/2/q,A=10**(db/40);
 const k=type==='lp'?[(1-c)/2,1-c,(1-c)/2,1+a,-2*c,1-a]:type==='hp'?[(1+c)/2,-1-c,(1+c)/2,1+a,-2*c,1-a]:type==='bp'?[a,0,-a,1+a,-2*c,1-a]:[1+a*A,-2*c,1-a*A,1+a/A,-2*c,1-a/A];
 const[b0,b1,b2,a0,a1,a2]=k;let x1=0,x2=0,y1=0,y2=0;return x=>{const y=(b0*x+b1*x1+b2*x2-a1*y1-a2*y2)/a0;x2=x1;x1=x;y2=y1;y1=y;return y}}
/** Plucked string (Karplus-Strong): f Hz, damping lowpass c 0..1, t60 seconds, pick position, brightness Hz. Adds into d from sample o. */
function pluck(d,sr,o,f,{c=.4,t60=2,pos=.17,bright=900,g=1,r}){const per=sr/f,N=Math.floor(per-(1-c)/c-.5),fr=per-(1-c)/c-N,fb=10**(-3/(f*t60)),L=new Float32Array(N+2),lp=bq(sr,'lp',bright,.6);
 const P=Math.max(2,Math.floor(N*pos));for(let i=-N;i<N;i++){const j=(i+N)%N,x=(j<P?j/P:1-(j-P)/(N-P))-.5;const y=lp(x*1.3+(r()*2-1)*.32);if(i>=0)L[i]=y}        // shape of the pulled string plus a little finger noise
 let m=0;for(let i=0;i<N;i++)m+=L[i];m/=N;for(let i=0;i<N;i++)L[i]-=m;
 let p=0,y=0,z=0;for(let i=o;i<d.length;i++){const x=L[p],w=x*(1-fr)+z*fr;z=x;y+=(w-y)*c;L[p]=y*fb;p=p+1===N?0:p+1;d[i]+=x*g}}
function norm(d,peak){let m=0;for(const x of d)m=Math.max(m,Math.abs(x));if(m)for(let i=0;i<d.length;i++)d[i]*=peak/m;const n=Math.min(400,d.length);for(let i=0;i<n;i++)d[d.length-1-i]*=i/n}
const metal=(sr,i,f)=>{let s=0;for(const k of[2,3.01,4.16,5.43,6.79,8.21])s+=((i*f*k/sr)%1)<.5?1:-1;return s/6};
const MAKE={
 bass:(sr,m,take)=>{const f=hz(m),d=new Float32Array(sr*1.9),r=rng(m*7+take);pluck(d,sr,0,f,{c:.42+(m-28)*.006,t60:3.2-(m-28)*.05,pos:.2+take*.03,bright:2300+take*600,r});
  const b1=bq(sr,'pk',98,1.1,3.5),b2=bq(sr,'pk',212,1.4,3),b3=bq(sr,'pk',900,.7,8),hp=bq(sr,'hp',36),lp=bq(sr,'lp',3600),tk=bq(sr,'bp',1500,.8);
  for(let i=0;i<d.length;i++){const t=i/sr,body=Math.sin(2*Math.PI*f*t+.4)*.12*Math.exp(-t*2.6)*(1-Math.exp(-t*90));d[i]=lp(hp(b3(b2(b1(d[i]+body+tk(r()*2-1)*.2*Math.exp(-t*160))))))}norm(d,1);const dc=bq(sr,'hp',26);for(let i=0;i<d.length;i++)d[i]=dc(Math.tanh(2.3*d[i]+.25)-.245);norm(d,.9);return[d]},
 ghost:(sr,_,take)=>{const d=new Float32Array(sr*.13),r=rng(50+take);pluck(d,sr,0,92+take*9,{c:.3,t60:.13,pos:.3,bright:1300,r});norm(d,.6);return[d]},
 vibes:(sr,m,take)=>{const f=hz(m),d=new Float32Array(sr*2.6),r=rng(m+take*99),th=bq(sr,'lp',1900),hard=.6+take*.4;
  for(let i=0;i<d.length;i++){const t=i/sr,w=2*Math.PI*f*t,on=1-Math.exp(-t*700);d[i]=on*(Math.sin(w)*Math.exp(-t*(1.5+(m-60)*.035))+.22*Math.sin(w*1.0016+1)*Math.exp(-t*2.2)+.42*hard*Math.sin(w*3.98)*Math.exp(-t*5.5)+.22*hard*Math.sin(w*9.9)*Math.exp(-t*30)+.05*Math.sin(w*2.01)*Math.exp(-t*5))+th(r()*2-1)*.3*hard*Math.exp(-t*190)}norm(d,.8);return[d]},
 gtr:(sr,m,take)=>{const long=take>=10,d=new Float32Array(sr*(long?.3:.09)),r=rng(m+take),k=[0,3,6,10];k.forEach((q,i)=>pluck(d,sr,Math.floor(i*.0045*sr),hz(m+12+q),{c:.82,t60:long?.42:.06,pos:.11,bright:5200,r,g:.4}));const hp=bq(sr,'hp',320);for(let i=0;i<d.length;i++)d[i]=Math.tanh(hp(d[i])*2.4);norm(d,.7);return[d]},
 kick:(sr,_,take)=>{const d=new Float32Array(sr*.34),r=rng(3+take),lp=bq(sr,'lp',2600);let p=0;for(let i=0;i<d.length;i++){const t=i/sr;p+=(51+96*Math.exp(-t*46)+(take*2))/sr;d[i]=Math.tanh(1.9*Math.sin(2*Math.PI*p)*Math.exp(-t*11)*(1-Math.exp(-t*900)))+lp(r()*2-1)*.55*Math.exp(-t*210)}norm(d,.95);return[d]},
 snare:(sr,_,take)=>{const d=new Float32Array(sr*.28),r=rng(11+take),hp=bq(sr,'hp',900),pk=bq(sr,'pk',2600,.7,4),lp=bq(sr,'lp',9500);for(let i=0;i<d.length;i++){const t=i/sr,b=1+.16*Math.exp(-t*80);
   d[i]=Math.tanh(1.3*(.62*Math.sin(2*Math.PI*(188+take*3)*b*t)*Math.exp(-t*24)+.4*Math.sin(2*Math.PI*331*b*t)*Math.exp(-t*30)+.3*Math.sin(2*Math.PI*612*b*t)*Math.exp(-t*48)+lp(pk(hp(r()*2-1)))*.42*(Math.exp(-t*21)+.5*Math.exp(-t*90))))}norm(d,.9);return[d]},
 rim:(sr,_,take)=>{const d=new Float32Array(sr*.1),r=rng(21+take);for(let i=0;i<d.length;i++){const t=i/sr;d[i]=(.7*Math.sin(2*Math.PI*(455+take*8)*t)*Math.exp(-t*62)+.6*Math.sin(2*Math.PI*1720*t)*Math.exp(-t*105)+(r()*2-1)*.35*Math.exp(-t*420))}norm(d,.8);return[d]},
 hat:(sr,_,take)=>{const open=take>=10,d=new Float32Array(sr*(open?.34:.09)),r=rng(31+take),hp=bq(sr,'hp',7200,.9),bp=bq(sr,'pk',9800,.8,5),lp=bq(sr,'lp',13500),k=open?11:62+take*9;for(let i=0;i<d.length;i++){const t=i/sr;d[i]=lp(bp(hp(metal(sr,i,322+take%10*5)*.6+(r()*2-1)*.5)))*(Math.exp(-t*k)+.5*Math.exp(-t*260))}norm(d,.7);return[d]},
 crash:(sr)=>[0,1].map(ch=>{const d=new Float32Array(sr*2.4),r=rng(41+ch),hp=bq(sr,'hp',3800),lp=bq(sr,'lp',10500);for(let i=0;i<d.length;i++){const t=i/sr;d[i]=lp(hp(metal(sr,i,227+ch*9)*.45+(r()*2-1)*.7))*(Math.exp(-t*2.3)*.7+Math.exp(-t*14)*.6)*(1-Math.exp(-t*500))}norm(d,.8);return d}),
 swell:(sr)=>{const c=MAKE.crash(sr);for(const d of c){d.reverse();for(let i=0;i<d.length;i++)d[i]*=(i/d.length)**1.5}return c},
 shaker:(sr,_,take)=>{const d=new Float32Array(sr*.085),r=rng(51+take),bp=bq(sr,'bp',6300+take*300,.9),hp=bq(sr,'hp',3500);for(let i=0;i<d.length;i++){const u=i/d.length;d[i]=hp(bp(r()*2-1))*Math.sin(Math.PI*u**.7)**2.2*(.7+.3*r())}norm(d,.6);return[d]},
 clap:(sr,_,take)=>[0,1].map(ch=>{const d=new Float32Array(sr*.26),r=rng(61+take*5+ch),bp=bq(sr,'bp',1250+take*60,1),pk=bq(sr,'pk',2600,1,5),hp=bq(sr,'hp',600),hits=[0,.008+r()*.004,.017+r()*.005,.027+r()*.004];
   for(let i=0;i<d.length;i++){const t=i/sr;let e=0;hits.forEach((h,k)=>{if(t>=h)e+=Math.exp(-(t-h)*(k===3?26:230))*(k===3?.75:.8)});d[i]=hp(pk(bp(r()*2-1)*1.6+(r()*2-1)*.12))*e}norm(d,.85);return d}),
 snap:(sr,_,take)=>{const d=new Float32Array(sr*.12),r=rng(71+take),bp=bq(sr,'bp',2350+take*120,3.2),b2=bq(sr,'bp',1300,2);for(let i=0;i<d.length;i++){const t=i/sr,n=r()*2-1,e=.3*Math.exp(-t*500)+(t>.011?Math.exp(-(t-.011)*62):0);d[i]=(bp(n)*1.5+b2(n)*.7)*e}norm(d,.8);return[d]},
 conga:(sr,_,take)=>{const open=take>=10,d=new Float32Array(sr*(open?.34:.12)),r=rng(81+take),f=open?196:262,lp=bq(sr,'bp',1700,.8);let p=0;for(let i=0;i<d.length;i++){const t=i/sr;p+=f*(1+.09*Math.exp(-t*60))/sr;d[i]=(Math.sin(2*Math.PI*p)*Math.exp(-t*(open?11:38))+.35*Math.sin(2*Math.PI*p*1.58)*Math.exp(-t*(open?26:55)))+lp(r()*2-1)*.9*Math.exp(-t*150)}norm(d,.8);return[d]},
 /** A small wooden room with a soft tail: a few early bounces, then dense noise that gets darker as it fades. */
 room:(sr)=>[0,1].map(ch=>{const n=Math.floor(sr*1.7),d=new Float32Array(n),r=rng(91+ch),hp=bq(sr,'hp',240);let y=0;const pre=Math.floor(sr*.016);
   for(let i=pre;i<n;i++){const t=(i-pre)/sr,c=.55*Math.exp(-t*2.6)+.05;y+=((r()*2-1)-y)*c;d[i]=hp(y)/Math.sqrt(c)*Math.exp(-t*4.3)*(1-Math.exp(-t*55))*.5}
   for(let k=0;k<9;k++){const t=.006+k*.0062+r()*.005;d[Math.floor(t*sr)]+=(r()<.5?-1:1)*(1.7-k*.15)}let e=0;for(const x of d)e+=x*x;const g=1/Math.sqrt(e);for(let i=0;i<n;i++)d[i]*=g;return d})};
const RATE=48000,keyOf=(sr,n,m,k)=>`${sr}:${n}:${m}:${k}`;
/** A ready AudioBuffer. Normally the worker below has already computed it; if not it is computed here and now. */
function sound(ctx,name,m=0,take=0,sr=RATE){const key=keyOf(sr,name,m,take);let b=bank.get(key);if(!b||Array.isArray(b)){const ch=b||MAKE[name](sr,m,take);b=ctx.createBuffer(ch.length,ch[0].length,sr);ch.forEach((d,i)=>b.copyToChannel(d,i));bank.set(key,b)}return b}
/** Every sound the song uses, in the order it first needs them. */
function shopping(){const list=[],seen=new Set(),add=(n,m,k,sr=RATE)=>{const key=keyOf(sr,n,m,k);if(!seen.has(key)){seen.add(key);list.push([sr,n,m,k])}};
 add('room',0,0,48000);add('room',0,0,44100);for(const[n,...ks]of[['kick',0,1],['snare',0,1,2],['rim',0,1],['hat',0,1,2,3,10],['shaker',0,1,2,3],['clap',0,1,2],['snap',0,1,2],['conga',0,1,10,11],['ghost',0,1,2],['crash',0],['swell',0]])for(const k of ks)add(n,0,k);
 for(const e of EV)for(const[k,n]of e){if(k==='bass'&&n.m)add('bass',n.m,n.v>.9?1:0);else if(k==='vibes')add('vibes',n.m,n.v>.7?1:0);else if(k==='bloom')for(const m of n)add('vibes',m+12,0);else if(k==='gtr')for(const z of[0,1,2,10])add('gtr',n[1],z)}
 return list}
/** This same file runs as a background worker that computes the sounds, so the menu never drops a frame. */
let built=null;
function build(){if(built)return;built={done:false,by:performance.now()+6000};try{const w=new Worker(import.meta.url,{type:'module',name:'menu-music'});
  w.onmessage=({data:[key,ch]})=>{if(key){if(!bank.has(key))bank.set(key,ch)}else{built.done=true;w.terminate()}};w.onerror=()=>{built.done=true;w.terminate()};w.postMessage('build')}catch{built.done=true}}
if(typeof document==='undefined'&&typeof self!=='undefined'&&self.name==='menu-music')self.onmessage=()=>{for(const[sr,n,m,k]of shopping())self.postMessage([keyOf(sr,n,m,k),MAKE[n](sr,m,k)]);self.postMessage([null])};

// ───────────── The band ─────────────
/** One performance on any AudioContext (also an offline one, for checks): tune.until(t) schedules every step before time t. */
export function createTune(ctx,dest,{at=ctx.currentTime+.08,bar=0,seed=1,solo}={}){
 const r=rng(seed*977),live=[],gain=(v,to)=>{const g=ctx.createGain();g.gain.value=v;if(to)g.connect(to);return g};
 const filt=(type,f,q,db,to)=>{const b=ctx.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q??.7;b.gain.value=db||0;if(to)b.connect(to);return b};
 const pan=(p,to)=>{const n=ctx.createStereoPanner();n.pan.value=p;n.connect(to);return n};
 const osc=(f,type,to)=>{const o=ctx.createOscillator();o.type=type||'sine';o.frequency.value=f;if(to)o.connect(to);o.start(at);live.push(o);return o};
 const shaper=(k,to)=>{const w=ctx.createWaveShaper(),c=new Float32Array(1025);for(let i=0;i<1025;i++){const x=i/512-1;c[i]=Math.tanh(x*k)/Math.tanh(k)}w.curve=c;w.oversample='2x';w.connect(to);return w};
 const comp=(th,ra,a,re,knee,to)=>{const c=ctx.createDynamicsCompressor();c.threshold.value=th;c.ratio.value=ra;c.attack.value=a;c.release.value=re;c.knee.value=knee;c.connect(to);return c};
 // master: gentle glue, warm tilt, tape-like rounding
 const out=gain(1,dest),lim=comp(-6,12,.003,.1,3,gain(.8,out)),tape=shaper(1.25,lim),air=filt('highshelf',5000,0,3,tape),warm=filt('peaking',240,.7,-1.5,air),arr=gain(.4,filt('peaking',1500,.6,3,warm)),mix=comp(-17,1.8,.025,.2,10,arr);
 // the room and the echo; "pump" is what the kick pushes down
 const pump=gain(1,mix),bpump=gain(1,mix),room=ctx.createConvolver();room.normalize=false;room.buffer=sound(ctx,'room',0,0,ctx.sampleRate);room.connect(gain(.55,pump));
 const echoIn=gain(1),dl=ctx.createDelay(1),dr=ctx.createDelay(1),fb=gain(.34);dl.delayTime.value=STEP*3;dr.delayTime.value=STEP*3;const etone=filt('lowpass',2300,.5,0,dl);echoIn.connect(filt('highpass',380,.5,0,etone));dl.connect(dr);dr.connect(fb);fb.connect(etone);dl.connect(pan(-.7,pump));dr.connect(pan(.7,pump));dr.connect(gain(.3,room));
 const strip=(vol,{p=0,rev=0,echo=0,to=pump}={})=>{const g=gain(vol),q=pan(p,to);g.connect(q);if(rev)q.connect(gain(rev,room));if(echo)q.connect(gain(echo,echoIn));return g};
 const kit=comp(-16,3,.012,.11,6,mix),dry={to:kit};
 const S={kick:strip(.37,{...dry,rev:.02}),snare:strip(.4,{...dry,p:.04,rev:.2}),rim:strip(.38,{...dry,p:.1,rev:.3}),hat:strip(.2,{...dry,p:.24,rev:.05}),shaker:strip(.34,{to:mix,p:-.42,rev:.1}),clap:strip(.36,{to:mix,rev:.32}),snap:strip(.34,{to:mix,p:-.14,rev:.5,echo:.06}),
  conga:strip(.24,{to:mix,p:-.5,rev:.24}),crash:strip(.13,{to:mix,p:.15,rev:.25}),bass:strip(.36,{to:bpump,rev:.035}),vibes:strip(1,{rev:.34,echo:.2}),gtr:strip(.26,{p:.5,rev:.12,echo:.05}),organ:strip(.8,{p:0,rev:.2}),whistle:strip(.11,{p:-.08,rev:.55,echo:.26})};
 if(solo)for(const k in S)if(!solo.includes(k))S[k].gain.value=0;
 // vibraphone: the motor's slow tremolo, leaning left and right in turn
 const vL=gain(.82,pan(-.55,S.vibes)),vR=gain(.82,pan(.55,S.vibes)),vib=gain(.62);vib.connect(vL);vib.connect(vR);const rot=osc(5.1);rot.connect(gain(.16,vL.gain));rot.connect(gain(-.16,vR.gain));
 // organ: drawbars -> muting filter -> spinning speaker (two moving delays) that speeds up for the big sections
 const reg=ctx.createPeriodicWave(new Float32Array(9),new Float32Array([0,.5,1,.6,.34,0,.24,0,.18])),olp=filt('lowpass',900,.9),odrive=shaper(2.4,olp),oin=gain(.55,odrive),lz=osc(.8);
 for(const s of[-1,1]){const d=ctx.createDelay(.05),g=gain(.8,pan(s*.6,S.organ));d.delayTime.value=.006;olp.connect(d);d.connect(g);lz.connect(gain(s*.00055,d.delayTime));lz.connect(gain(s*.16,g.gain))}
 const wob=osc(1/(BAR*2));wob.connect(gain(190,olp.frequency));
 // guitar wah
 const wah=filt('bandpass',900,2.2,0,gain(1.9,S.gtr)),gdry=gain(.25,S.gtr);
 // whistle: one gliding voice with breath and vibrato
 const wg=gain(0,S.whistle),wo=osc(1000,'sine',wg),wb=filt('bandpass',1000,14,0,gain(1.5,wg)),wv=osc(5.4),wvd=gain(0);wv.connect(wvd);wvd.connect(wo.frequency);
 const w2=osc(2000,'sine',gain(.05,wg));{const n=ctx.createBufferSource(),b=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),d=b.getChannelData(0),q=rng(5);for(let i=0;i<d.length;i++)d[i]=q()*2-1;n.buffer=b;n.loop=true;n.connect(wb);n.start(at);live.push(n)}
 let q=SONG[0],lastBass=0,bassEnd=null;
 const shot=(b,to,t,v,rate=1)=>{const o=ctx.createBufferSource(),g=ctx.createGain();o.buffer=b;o.playbackRate.value=rate;g.gain.value=v;o.connect(g);g.connect(to);o.start(t);return{o,g}};
 const duckAt=(g,t,lo,rel)=>{g.gain.setTargetAtTime(lo,t,.006);g.gain.setTargetAtTime(1,t+.045,rel)};
 const take=n=>r()*n|0,hum=s=>(r()-.5)*2*s;
 const PLAY={
  section(t,x){q=x;arr.gain.setTargetAtTime(.5*x.vol,t-.01,.02);const T=x.n*BAR;olp.frequency.setTargetAtTime(x.lp[0],t,.12);olp.frequency.linearRampToValueAtTime(x.lp[0],t+.5);olp.frequency.linearRampToValueAtTime(x.lp[1],t+T-.1);lz.frequency.setTargetAtTime(x.fast?5.9:.85,t,x.fast?.7:1.1)},
  kick(t,v){if(v<.4&&r()<.4)return;shot(sound(ctx,'kick',0,take(2)),S.kick,t,v*.95);if(v>.5){duckAt(pump,t,.66,.085);duckAt(bpump,t,.8,.05)}},
  snare(t,v){shot(sound(ctx,'snare',0,take(3)),S.snare,t+.007+hum(.002),v**1.3*(1+hum(.06)),1+hum(.012))},
  rim(t,v){shot(sound(ctx,'rim',0,take(2)),S.rim,t+.006,v)},
  hat(t,v,c){if(v<.4&&r()<.2)return;const o=c==='O';shot(sound(ctx,'hat',0,o?10:take(4)),S.hat,t+hum(.003),(o?.62:v)*(1+hum(.16)))},
  shaker(t,v){shot(sound(ctx,'shaker',0,take(4)),S.shaker,t-.012+hum(.004),v*(1+hum(.2)))},
  clap(t,v){shot(sound(ctx,'clap',0,take(3)),S.clap,t-.004+hum(.003),v*(1+hum(.08)))},
  snap(t,v){shot(sound(ctx,'snap',0,take(3)),S.snap,t-.006+hum(.004),v*(1+hum(.1)))},
  conga(t,v,c){if(r()<.1)return;shot(sound(ctx,'conga',0,(c==='O'?10:0)+take(2)),S.conga,t+hum(.005),v*(1+hum(.18)),1+hum(.01))},
  crash(t,v){shot(sound(ctx,'crash'),S.crash,t,v)},
  swell(t){const b=sound(ctx,'swell'),T=STEP*10;const{o}=shot(b,S.crash,t,.6);o.stop(t+T+.02);o.playbackRate.value=b.duration/T},
  bass(t,n){t+=.003+hum(.003);if(bassEnd&&bassEnd.end>t){bassEnd.g.gain.cancelScheduledValues(t);bassEnd.g.gain.setTargetAtTime(0,t,.007)}
   if(n.ghost){bassEnd=null;shot(sound(ctx,'ghost',0,take(3)),S.bass,t,.34);return}
   const v=(.55+.45*n.v)*(1+hum(.05)),{o,g}=shot(sound(ctx,'bass',n.m,n.v>.9?1:0),S.bass,t,v),end=t+n.l*STEP*(n.l>1?.93:.8);if(n.slide){o.playbackRate.setValueAtTime(2**(-2/12),t);o.playbackRate.setTargetAtTime(1,t+.02,.022)}
   g.gain.setTargetAtTime(0,end,.022);o.stop(end+.25);bassEnd={g,end}},
  vibes(t,n){if(n.pass!==undefined&&n.pass!==pass%2)return;const{o,g}=shot(sound(ctx,'vibes',n.m,n.v>.7?1:0),vib,t+hum(.006),n.v**1.2*.62*(1+hum(.07))),end=t+n.l*STEP+.12;g.gain.setTargetAtTime(0,end,.13);o.stop(end+.9)},
  bloom(t,c,v){c.forEach((m,i)=>{const{g,o}=shot(sound(ctx,'vibes',m+12,0),vib,t+i*.026+hum(.004),v*(.62+.1*i));g.gain.setTargetAtTime(0,t+BAR*.7,.3);o.stop(t+BAR+.6)})},
  organ(t,c,l,v){const T=l*STEP,pad=l>3;t+=hum(.004);if(!pad){olp.Q.setTargetAtTime(1.6,t,.01);olp.detune.setTargetAtTime(500*v,t,.003);olp.detune.setTargetAtTime(0,t+.03,.05)}
   for(const m of c){const o=ctx.createOscillator(),g=ctx.createGain();o.setPeriodicWave(reg);o.frequency.value=hz(m)/2;const p=.2*v*(pad?.62:1)*(1+hum(.08));g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(p,t+(pad?.05:.004));if(!pad)g.gain.setTargetAtTime(p*.6,t+.01,.05);g.gain.setTargetAtTime(0,t+T*(pad?.96:.82),pad?.05:.016);o.connect(g);g.connect(oin);o.start(t);o.stop(t+T+.4)}
   if(!pad)shot(sound(ctx,'rim',0,0),oin,t,.05*v)},
  lick(t,n){const o=ctx.createOscillator(),g=ctx.createGain(),T=n.l*STEP;o.setPeriodicWave(reg);o.frequency.value=hz(n.m)/2;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.34*n.v,t+.004);g.gain.setTargetAtTime(.2*n.v,t+.01,.06);g.gain.setTargetAtTime(0,t+T*.85,.015);o.connect(g);g.connect(oin);o.start(t);o.stop(t+T+.2)},
  gtr(t,c,l,v){if(l<.5&&r()<.15)return;const b=sound(ctx,'gtr',c[1],l>.5?10:take(3)),{g}=shot(b,wah,t+hum(.003),v*(1+hum(.1)));g.connect(gdry);const f=l>.5?2100:1100+r()*500;wah.frequency.setTargetAtTime(f,t,.018);wah.frequency.setTargetAtTime(750,t+.07,.07)},
  whistle(t,n){const f=hz(n.m),T=n.l*STEP,e=t+T;t+=.004;for(const[p,k]of[[wo.frequency,1],[w2.frequency,2],[wb.frequency,1]]){if(n.slide)p.setTargetAtTime(f*k*.84,t,.004);p.setTargetAtTime(f*k,n.slide?t+.03:t,n.slide?.05:.016)}
   const v=.5+.5*n.v;wg.gain.setTargetAtTime(v*.55,t,.012);wg.gain.setTargetAtTime(v,t+.07,.06);wg.gain.setTargetAtTime(n.l>=4?.0:v*.12,e-.05,.03);if(n.l>=4)wg.gain.setTargetAtTime(0,e-.02,.03);wvd.gain.setTargetAtTime(0,t,.02);if(n.l>=4)wvd.gain.setTargetAtTime(f*.0085,t+.22,.12)}};
 let i=bar*16,pass=0,time=at;
 { // starting in the middle: set the section up first
  let b=0;for(const x of SONG){if(bar>=b&&bar<b+x.n&&bar!==b)PLAY.section(at,x);b+=x.n}}
 return{live,out,get time(){return time},get bar(){return i/16|0},
  /** After a stall (sleeping tab) carry on from now instead of playing the missed notes all at once. */
  skip(t){while(time<t){time+=STEP;if(++i>=EV.length){i=0;pass++}}},
  until(t){while(time<t){const s=time+(i&1?STEP*SWING:0);for(const[e,a,b,c]of EV[i]){if(c!==undefined&&c!==pass%2&&typeof c==='number'&&e!=='organ'&&e!=='gtr')continue;PLAY[e](s,a,b,c)}time+=STEP;if(++i>=EV.length){i=0;pass++}}},
  end(t){out.gain.setValueAtTime(1,ctx.currentTime);out.gain.setTargetAtTime(0,ctx.currentTime,t/4);for(const o of live)o.stop(ctx.currentTime+t*1.6);setTimeout(()=>out.disconnect(),t*1700)}}}

// ───────────── Start and stop ─────────────
let tune=null,timer=0,played=0;
function tick(){const ctx=actx();if(!ctx||!musicBus()||ctx.state!=='running')return;                       // sound is only allowed after the first click or key: wait for it
 if(!tune&&!built.done&&performance.now()<built.by)return;
 if(!tune)tune=createTune(ctx,musicBus(),{bar:played?4:0,seed:++played,at:ctx.currentTime+.15});              // the slow intro plays once; back from a match it drops straight into the tune
 const now=ctx.currentTime;if(tune.time<now)tune.skip(now+.02);
 tune.until(now+(document.hidden?1.8:.4))}
export function start(){if(timer)return;build();timer=setInterval(tick,60);tick()}
export function stop(fade=.9){clearInterval(timer);timer=0;tune?.end(fade);tune=null}
