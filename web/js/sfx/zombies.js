// The sound of the zombie nights: throats and feet of the horde, boards, doors, tickets, drink tunes, machines, traps, power-ups, going down, and our own music-box tune.
// Every zombie keeps one voice for life (pitch from its seed) and moans wordless party phrases. At most about ten talk at once, the nearest first, and the bigger the horde the longer each one waits.
// WARNING: the wet breath belongs to the zombie right behind somebody and to nothing else, on the side it stands on; the others hush while it sounds.
// Listens to the events in game/zombies/state.js, plus z:voice{v,what} for special moments of a kind (see VOICES). Music only gets louder and softer here (dim): quiet breaks, full in a crowd.
import {bus,clamp,lerp,rand,pick} from '../util.js';
import {actx,defSound,play,hear,people as ears,earAt,duck,dim} from '../audio.js';
import {G} from '../game/state.js';import {seatOf} from '../game/seats.js';import {Z} from '../game/zombies/state.js';import {horde} from './combat.js';
const now=()=>actx()?.currentTime??0,st=n=>2**(n/12),chest=z=>({x:z.pos.x,y:z.pos.y+(z.height||1.6)*.75,z:z.pos.z}),feet=z=>({x:z.pos.x,y:z.pos.y+.1,z:z.pos.z});
// ---------------------------------------------------------------- toy instruments: (voice, Hz, delay, seconds, loudness)
const I={
 box:(v,f,d,t=.9,g=.3)=>v.tone({f,t,g,delay:d}).tone({f:f*3.01,t:t*.3,g:g*.3,delay:d}).tone({f:f*5.43,t:.07,g:g*.22,delay:d}).noise({f:5200,q:3,t:.008,g:g*.4,delay:d}),       // a steel tongue and the pin that lifts it
 pluck:(v,f,d,t=.22,g=.3)=>v.tone({type:'triangle',f,t,g,delay:d}).tone({f:f*2,t:t*.4,g:g*.3,delay:d}).noise({f:2200,q:2,t:.008,g:g*.5,delay:d}),
 brass:(v,f,d,t=.2,g=.2)=>v.tone({type:'sawtooth',f:f*.97,f2:f,t:t*1.25,g,delay:d,a:.018,lp:Math.min(f*4.5,3200)}).tone({type:'square',f,t,g:g*.35,delay:d,a:.02,lp:f*3}),
 tuba:(v,f,d,t=.2,g=.4)=>v.tone({type:'sawtooth',f:f*.95,f2:f,t:t*1.2,g,delay:d,a:.02,lp:f*5}).tone({f,t,g:g*.8,delay:d,a:.01}),
 whistle:(v,f,d,t=.25,g=.2)=>v.tone({f:f*.94,f2:f,t:t*1.2,g,delay:d,a:.03,fm:{f:6,d:f*.012}}).noise({f,q:9,t,g:g*.5,delay:d,a:.02}),
 kazoo:(v,f,d,t=.2,g=.16)=>v.tone({type:'sawtooth',f:f*.96,f2:f,t:t*1.2,g,delay:d,a:.015,lp:3000,fm:{f:27,d:f*.05}}).tone({type:'square',f:f*2,t,g:g*.25,delay:d,a:.02,lp:3600}),
 bell:(v,f,d,t=.6,g=.22)=>v.tone({f,t,g,delay:d}).tone({f:f*2.76,t:t*.4,g:g*.4,delay:d}).tone({f:f*5.4,t:t*.12,g:g*.25,delay:d}),
 bubble:(v,f,d,t=.06,g=.35)=>v.tone({f,f2:f*2.1,t,g,delay:d}).tone({f:f*2,f2:f*2.6,t:t*1.8,g:g*.3,delay:d+.03})};
/** A melody: [[half tones above base | null, beats],…] */
function tune(v,inst,notes,base,beat,{g,len=.95,delay=0}={}){let d=delay;for(const[n,b]of notes){if(n!=null)I[inst](v,base*st(n),d,b*beat*len,g);d+=b*beat}return d}
const clunk=(v,d=0,f=1,g=1)=>v.thump(.7*g,120*f,.14,d).noise({f:1500*f,q:1.4,t:.035,g:.5*g,delay:d}).tone({type:'square',f:210*f,f2:120*f,t:.05,g:.16*g,delay:d,lp:1400});
const knock=(v,d=0,f=1,g=1)=>v.noise({f:1700*f,t:.016,g:.55*g,delay:d}).tone({type:'triangle',f:390*f,f2:270*f,t:.075,g:.55*g,delay:d}).tone({f:820*f,t:.04,g:.2*g,delay:d}).thump(.35*g,170*f,.07,d);
const creak=(v,d=0,t=.5,f=1,g=1)=>v.tone({type:'sawtooth',f:190*f,f2:330*f,t,g:.2*g,delay:d,a:t*.3,lp:1700,fm:{f:21,d:70*f}}).noise({f:900*f,f2:1500*f,q:5,t,g:.22*g,delay:d,a:t*.4});
const coin=(v,d=0,f=1,g=1)=>v.tone({f:2050*f,t:.12,g:.13*g,delay:d}).tone({f:3170*f,t:.08,g:.08*g,delay:d}).noise({type:'highpass',f:5000,t:.01,g:.2*g,delay:d});
const rattle=(v,n,d=0,t=.3,g=1)=>{for(let i=0;i<n;i++)v.noise({f:rand(2300,5200),q:5,t:.012,g:rand(.7,1.3)*g,delay:d+t*(i+rand(.7))/n});return v};     // sweets in a paper belly
// ---------------------------------------------------------------- throats
const talk=(L,k=1)=>{const s=k*rand(.88,1.18),b=rand(.95,1.06);return L.map(([a,c,p,q,t,g])=>[a,c,p*b,q*rand(.94,1.06),t*s,(g||0)*s])};
const PARTY=[[['x','x',1,1.05,.14,.05],['a','i',1.4,.75,.7]],                                                                   // surprise!
 [['i','x',1.2,.75,.8]],                                                                                                       // cheers
 [['i','i',1,1,.12,.1],['i','i',1,1,.12,.14],['u','e',1,1.42,.26],['e','e',1.42,.72,.55]],                                     // hip hip hooray
 [['e','i',1.2,.9,.42,.12],['e','i',.98,.65,.7]],                                                                              // cake… cake
 [['x','m',1,1,.18,.04],['o','o',1.22,1.1,.24,.04],['o','m',1.1,.66,.7]],                                                      // one more song
 [['a','a',1.25,1.1,.24,.03],['i','i',1,.68,.6]],                                                                              // party
 [['u','a',.8,1.18,.5],['a','o',1.18,.6,.8]],                                                                                  // a long yawn
 [['m','m',1,1.13,.32,.06],['m','a',1.13,.7,.75]],                                                                             // mmm, you
 [['m','o',.9,1.2,.3],['o','x',1.2,.66,.6]],[['o','o',1,.95,.4,.1],['o','u',.9,.62,.7]]];                                      // more · oh no
const MAD=[[['A','a',1.1,1.65,.2],['a','x',1.65,.9,.34]],[['x','A',.9,1.5,.42],['A','o',1.5,.8,.2]],[['a','a',1.3,1.5,.14,.04],['a','x',1.55,.8,.36]],[['e','a',1.2,1.7,.3],['a','a',1.7,1.2,.18]]];
const burp=(v,f=72,t=.5,g=.6,d=0)=>v.vox([['x','o',1.1,1.3,t*.45],['o','u',1.3,.7,t*.55]],{f,g,rough:.95,breath:.08,size:1.15,delay:d}).tone({type:'square',f:f*.7,f2:f*.5,t:t*.9,g:g*.22,delay:d,a:.03,lp:420,fm:{f:29,d:f*.3}});
const blow=(v,d=0,t=.3,g=.3,f=430)=>v.tone({type:'sawtooth',f,f2:f*.72,t,g:g*.55,delay:d,a:.02,lp:2200,fm:{f:31,d:f*.09}}).noise({f:1400,f2:700,q:2,t,g:g*.5,delay:d,a:.02});       // a tired paper party horn
const T={
 guest:{f:112,vol:2.9,every:[4.2,2],stride:1.15,
  calm:v=>{const r=Math.random();if(r<.07)return burp(v,68,.42,.5);v.vox(talk(pick(PARTY)),{f:v.f,g:.5,rough:.42,breath:.35,size:1.08});if(r>.93)blow(v,.75,.22,.22)},
  mad:v=>v.vox(talk(pick(MAD),1.05),{f:v.f*1.18,g:.72,rough:.8,breath:.4,size:1.05}),
  hit:v=>v.vox([['A','x',1.5,.9,.16]],{f:v.f*1.2,g:.5,rough:.5,breath:.3}),
  die:v=>{const r=Math.random();if(r<.22)burp(v,82,.4,.6,.04);else if(r<.45)blow(v,.05,.5,.4,390);else v.vox([['a','o',1.5,1.1,.18],['o','u',1.1,.45,.5]],{f:v.f,g:.55,rough:.5,breath:.6})}},
 leftover:{f:150,vol:2.5,every:[3.4,1.8],stride:.8,step:v=>v.noise({f:520,f2:1300,q:1.4,t:.17,g:.5,a:.07}).thump(.25,190,.05,.12),                                     // cloth dragged over the floor, one hand slaps down
  calm:v=>{v.vox(talk([['x','A',.9,1.2,.5],['A','m',1.1,.7,.4]]),{f:v.f,g:.4,rough:.9,breath:.8,size:.9});rattle(v,4,.3,.24,.7)},                         // hoarse, teeth clack
  mad:v=>{v.vox(talk([['e','A',1.1,1.8,.3],['A','A',1.8,1.3,.16]]),{f:v.f*1.15,g:.58,rough:.9,breath:.7,size:.88});rattle(v,3,.08,.2,.8)},
  hit:v=>v.vox([['e','x',1.7,1,.13]],{f:v.f,g:.45,rough:.7,breath:.7,size:.9}),die:v=>v.vox([['A','x',1.5,.5,.45]],{f:v.f,g:.5,rough:.9,breath:1,size:.9}).noise({type:'lowpass',f:1600,f2:300,t:.3,g:.3,delay:.1})},
 runner:{f:330,vol:1.7,every:[2.2,1.3],stride:1.6,step:v=>v.noise({f:1300,t:.025,g:.4}).tone({type:'triangle',f:330,f2:210,t:.045,g:.4}),
  calm:v=>giggle(v,v.f,.38,5),mad:v=>{giggle(v,v.f*1.15,.5,7);if(Math.random()<.3)rattle(v,3,.1,.3,.6)},
  hit:v=>v.vox([['i','e',1.7,1.1,.12]],{f:v.f,g:.42,rough:.2,breath:.4,size:.8}),die:v=>{giggle(v,v.f,.42,4,.72);v.tone({f:v.f*3.4,f2:v.f*.9,t:.5,g:.09,delay:.3,a:.03})}},
 bouncer:{f:54,vol:1.7,every:[4.5,2.4],stride:1.7,step:v=>v.thump(.95,82,.2).noise({type:'lowpass',f:520,f2:160,t:.13,g:.6}),
  calm:v=>v.vox(talk([['u','o',.9,1.15,.6],['o','m',1.15,.75,.7]]),{f:v.f,g:.85,rough:.6,breath:.25,size:1.5,lp:1300}).tone({f:44,f2:36,t:1,g:.3,a:.2}),        // a rumble inside a stuffed mascot head
  mad:v=>v.vox(talk([['o','a',1,1.6,.5],['a','x',1.6,.9,.5]]),{f:v.f*1.15,g:1,rough:.9,breath:.35,size:1.4,lp:1900}).thump(.5,70,.3),
  hit:v=>v.thump(.5,150,.09).vox([['u','o',1.4,1,.18]],{f:v.f*1.2,g:.6,rough:.5,size:1.5,lp:1200}),
  die:v=>v.vox([['o','a',1.3,1.5,.3],['a','u',1.5,.5,.8]],{f:v.f*1.1,g:.9,rough:.7,breath:.5,size:1.4,lp:1800}).thump(1.1,75,.4,.55).noise({type:'lowpass',f:700,f2:150,t:.35,g:.6,delay:.55})},
 gassy:{f:88,vol:2.6,every:[3.4,1.9],stride:1.25,step:v=>v.tone({f:rand(140,190),f2:rand(260,330),t:.09,g:.35,a:.02}),
  calm:v=>{v.noise({type:'highpass',f:4300,f2:2600,t:.7,g:.16,a:.2});squeak(v,.1,rand(.2,.35),.3);if(Math.random()<.5)for(let i=0;i<3;i++)v.tone({f:rand(110,170),f2:rand(210,330),t:.08,g:.35,delay:.3+i*rand(.08,.13)})},   // leaks, squeaks, belly bubbles
  mad:v=>{squeak(v,0,.26,.42);squeak(v,.24,.2,.36,1.3);v.noise({type:'highpass',f:3000,f2:5200,t:.6,g:.2,a:.1}).vox([['u','o',1,1.5,.6]],{f:v.f,g:.4,rough:.6,breath:.6,size:1.2})},
  hit:v=>squeak(v,0,.13,.4,1.25),die:v=>v.noise({f:1800,f2:500,t:.05,g:.9}).thump(.6,150,.12).tone({type:'square',f:900,f2:240,t:.75,g:.12,delay:.06,lp:2600,fm:{f:38,d:190}})},                                              // pop, and what is left flies off
 pinata:{f:420,vol:1.9,every:[3,1.7],stride:2.3,step:v=>{for(let i=0;i<3;i++)v.tone({type:'triangle',f:rand(420,560),f2:300,t:.035,g:.4-.08*i,delay:i*.07}).noise({f:1900,t:.012,g:.25,delay:i*.07});v.noise({type:'highpass',f:4600,t:.1,g:.07,delay:.03})},   // three hooves and paper fringes
  calm:v=>{rattle(v,5,0,.35,.8);v.noise({type:'lowpass',f:1300,f2:420,t:.28,g:.42,delay:.2,a:.05})},mad:v=>{whinny(v,v.f,.34);rattle(v,4,.1,.4,.7)},
  hit:v=>{rattle(v,4,0,.12,1);v.noise({type:'highpass',f:2600,t:.05,g:.3})},die:v=>{v.noise({type:'highpass',f:2000,f2:4200,t:.16,g:.45});knock(v,.02,.7,.8);rattle(v,9,.12,.75,.9);whinny(v,v.f*1.1,.22,.55)}},
 boss:{f:92,vol:1.7,every:[4.6,3],stride:2.6,step:v=>v.thump(1.3,64,.34).noise({type:'lowpass',f:420,f2:90,t:.26,g:.8}).noise({f:300,f2:700,q:2,t:.35,g:.2,delay:.22,a:.15}),                    // one shoe, and the present dragging behind
  calm:v=>Math.random()<.5?sob(v,v.f*1.5,.8):laugh(v,v.f,.85),mad:v=>v.vox(talk([['A','a',1.2,2.3,.4],['a','A',2.3,1.9,.5,.06],['A','x',2.1,1,.45]]),{f:v.f*1.3,g:1,rough:.6,breath:.3,size:1.35}).tone({f:60,f2:48,t:1.2,g:.35,a:.15}),
  hit:v=>v.vox([['A','e',2,1.4,.2]],{f:v.f*1.2,g:.6,rough:.5,size:1.3}),
  die:v=>{v.vox([['A','a',1.8,2.5,.5],['a','A',2.5,2,.6,.05],['A','x',2.1,1.2,.5,.05],['x','u',1.2,.5,1]],{f:v.f*1.3,g:1,rough:.45,breath:.5,size:1.35,shake:{f:6,d:.05}});blow(v,2.5,.9,.6,300);v.thump(1.4,60,.6,2.6)}}};
function giggle(v,f,g,n,fall=.9){const L=[];let p=1.25;for(let i=0;i<n;i++){L.push([i%2?'e':'i','x',p,p*.86,rand(.055,.08),rand(.035,.06)]);p*=lerp(fall,1,.4)*rand(.95,1.08)}v.vox(L,{f,g,rough:.15,breath:.8,size:.78,a:.008})}
function whinny(v,f,g,d=0){v.vox([['i','e',1.05,1.35,.16],['e','A',1.35,.62,.6]],{f,g,rough:.35,breath:.5,size:.95,shake:{f:12,d:.13},delay:d})}
function squeak(v,d,t,g,k=1){const f=rand(620,820)*k;v.tone({type:'triangle',f,f2:f*rand(1.35,1.9),t,g,delay:d,a:.012,fm:{f:rand(44,70),d:f*.28}}).tone({f:f*2,f2:f*3.1,t:t*.8,g:g*.2,delay:d,a:.02})}   // thumb on a balloon
function sob(v,f,g){v.vox([['A','a',1.1,1.45,.35],['a','A',1.45,1,.55,.12],['x','A',1.15,1.25,.13,.09],['x','A',1.1,1.2,.13,.09],['A','x',1.2,.8,.5]],{f,g,rough:.25,breath:.35,size:1.25,shake:{f:7,d:.06}})}
function laugh(v,f,g){const L=[];for(let i=0;i<5;i++)L.push(['x','a',1.5-.1*i,1.25-.1*i,.13,.1]);v.vox(L,{f,g,rough:.5,breath:.45,size:1.4})}
/** The one behind you: air sucked in through wet teeth, then a growl at your collar. Three of them, so it never becomes a beep. */
const NECK=[[['x','a',.9,1.25,.42]],[['m','x',1,1.1,.16,.03],['a','o',1.3,.85,.34]],[['o','A',.8,1.35,.5]]];
const neck=(v,{near=1}={})=>v.noise({f:900,f2:2300,q:1.6,t:.17,g:.75,a:.1}).vox(talk(pick(NECK),lerp(1,.7,near)),{f:v.f*.92,g:.9+.3*near,rough:1,breath:1,size:1.12,delay:.13}).thump(.45,150,.07,.05).noise({f:700,t:.03,g:.4,delay:.05});
/** Special moments of a kind: z:voice{v,what}. */
const VOICES={charge:v=>v.vox([['o','a',.9,2.2,.9]],{f:62,g:1,rough:1,breath:.4,size:1.35}).noise({f:300,f2:1200,q:1,t:.9,g:.4,a:.6}),stumble:v=>{v.thump(1,95,.25);v.vox([['a','x',1.8,.9,.4]],{f:70,g:.7,rough:.5,size:1.4,delay:.06});squeak(v,.2,.15,.25,.7)},
 swell:v=>{for(let i=0;i<4;i++)squeak(v,i*.2,.17,.3+.05*i,.7+.18*i);v.tone({f:120,f2:420,t:.88,g:.35,a:.3})},pop:v=>v.noise({f:1500,f2:260,t:.09,g:1}).thump(1.1,110,.3).noise({type:'lowpass',f:2600,f2:300,t:.7,g:.5,delay:.03,a:.03}),
 whinny:v=>whinny(v,430,.55),leap:v=>{whinny(v,520,.45);v.noise({f:600,f2:1900,q:1.4,t:.25,g:.35,a:.1})},cry:v=>sob(v,140,1),laugh:v=>laugh(v,95,1),stamp:v=>v.thump(1.6,58,.5).noise({type:'lowpass',f:900,f2:80,t:.45,g:1}).sample('crumble',{g:.4,rate:.8}),
 swing:v=>v.noise({f:260,f2:900,q:1.2,t:.6,g:.8,a:.4}).vox([['x','A',1,1.6,.6]],{f:98,g:.6,rough:.7,size:1.3}),throw:v=>v.noise({f:500,f2:1500,q:1.5,t:.2,g:.5,a:.08}).noise({type:'lowpass',f:700,t:.06,g:.6,delay:.18}),
 run:v=>v.vox([['a','A',2.1,2.3,.25],['A','a',2.3,1.6,.7]],{f:62,g:1,rough:.9,breath:.5,size:1.3}).noise({type:'lowpass',f:500,f2:900,t:.6,g:.4,a:.2}),crash:v=>v.thump(1.4,75,.35).noise({type:'lowpass',f:1600,f2:200,t:.25,g:.9}).sample('wood',{g:.7,rate:.75}).vox([['a','x',1.6,.8,.35]],{f:66,g:.6,rough:.6,size:1.4,delay:.08}),
 lunge:v=>v.vox([['x','a',1,1.9,.3],['a','A',1.9,1.4,.15]],{f:120,g:.9,rough:.9,breath:.6}),zig:v=>v.vox([['i','i',1.6,2.1,.16]],{f:330,g:.5,rough:.1,breath:.7,size:.78}),
 tantrum:v=>{sob(v,170,1);for(let i=0;i<6;i++)v.thump(.8,90,.12,.1+i*.17)},candle:v=>v.noise({f:2600,f2:700,q:1,t:.35,g:.5,a:.04}).vox([['A','i',1.6,2.3,.3]],{f:140,g:.7,rough:.4,size:1.2,delay:.1})};
// ---------------------------------------------------------------- the house: name -> (voice, argument). Others may use them: play('z_door',{pos})
/** Our tune, A minor, three endings that take turns. Round 1 is a bright little box; every round is half a tone lower, slower and more bent. */
const TUNE=[[[7,1],[12,1],[15,1],[14,2],[11,1],[7,1],[12,2]],[[12,1],[15,1],[19,1],[18,2],[14,1],[11,1],[12,2]],[[19,1],[17,1],[15,1],[14,2],[12,1],[11,1],[12,2]]];
function musicbox(v,notes,base,beat,bend,g=.34,slow=1,delay=0){let d=delay;for(const[n,b]of notes){const f=base*st(n+rand(-bend,bend)*.6);v.tone({f,f2:f*(1-bend*.02),t:1.1,g,delay:d,fm:{f:rand(4,6),d:f*.008*bend}}).tone({f:f*3.01,t:.3,g:g*.3,delay:d}).tone({f:f*5.43,t:.06,g:g*.22,delay:d}).noise({f:4800,q:3,t:.009,g:g*.5,delay:d});d+=b*beat;beat*=slow}return d}
/** The horde stirs far away: three throats behind a wall. */
const chorus=(v,d,g=.3)=>{for(const[f,x]of[[84,0],[101,.18],[126,.33]])v.vox([['u','o',.9,1.12,.8],['o','u',1.12,.7,1]],{f:f*rand(.96,1.04),g,rough:.5,breath:.5,size:1.15,lp:650,delay:d+x})};
const banjo=(v,f,d,g=.2)=>v.tone({type:'sawtooth',f,t:.13,g,delay:d,lp:3600}).tone({type:'triangle',f:f*2,t:.05,g:g*.8,delay:d}).noise({f:2600,q:2,t:.008,g:g*1.5,delay:d});
const hum=(v,L,f,g,d=0)=>v.vox(L,{f,g,rough:.06,breath:.12,size:1.02,delay:d,shake:{f:5,d:.012},a:.05});
const DRINK={   // two seconds each, one instrument each, moods by @zdrinks
 tank:v=>{tune(v,'tuba',[[0,1],[7,1],[0,1],[7,1],[5,1],[7,1],[0,2]],98,.23,{g:.4,len:.8});tune(v,'brass',[[null,1],[12,.5],[12,.5],[16,1],[19,1],[17,.5],[16,.5],[14,.5],[11,.5],[12,2]],196,.23,{g:.12})},                 // a fat tuba marches
 slick:v=>{[0,7,12,16,12,7,4,7,5,9,12,17,12,9,5,9,7,11,14,19,17,14,11,7,12,16].forEach((n,i)=>banjo(v,294*st(n),i*.072,i%4?.2:.3));banjo(v,294,1.9,.32);banjo(v,588,1.92,.3)},                                            // a banjo with too many notes
 double:v=>{const L=[0,4,7,4,9,7,12];L.forEach((n,i)=>{I.bubble(v,440*st(n),i*.21,.055,.42);I.pluck(v,880*st(n),i*.21+.315,.13,.26)});I.bubble(v,880,1.8,.05,.4)},                                                          // two voices, the second always late
 zoom:v=>{let d=0,g=.26;for(const[n,k]of[[0,1],[0,1],[5,2],[0,.8],[0,.8],[5,1.4],[7,.7],[7,.6],[12,.55],[12,.5],[14,.45],[16,.4],[19,.35],[21,.3]]){const t=.1*k;for(const m of[1,1.26])v.tone({type:'square',f:392*st(n)*m,t:t*1.1,g:g*.5,delay:d,a:.006,lp:2600});d+=t+.035;g*=.97}v.tone({type:'square',f:1319,f2:660,t:.4,g:.1,delay:d,lp:2200,a:.01}).noise({f:2400,f2:600,q:1.2,t:.45,g:.3,delay:d,a:.05})},   // a scooter horn runs away from itself
 buddy:v=>{hum(v,[['m','m',1,1,.4,.03],['m','m',1.122,1.122,.2,.02],['m','o',1.26,1.26,.55,.05],['o','m',1.122,1.0,.7]],196,.7);hum(v,[['m','m',1.26,1.26,.4,.03],['m','m',1.335,1.335,.2,.02],['m','o',1.498,1.498,.55,.05],['o','m',1.335,1.26,.7]],196,.6,.03)},   // two people hum, arm in arm
 pocket:v=>{tune(v,'tuba',[[0,.7],[null,.3],[3,.5],[null,.5],[5,.7],[null,.3],[6,.4],[5,.6],[3,.7],[null,.3],[-2,.5],[0,1.5]],110,.25,{g:.3,len:.55});tune(v,'pluck',[[0,1],[3,1],[5,1],[6,.4],[5,.6],[3,1],[-2,.5],[0,1.5]],110,.25,{g:.5});for(const d of[.62,1.4,2.06])coin(v,d,rand(.9,1.1),.7)},             // a bass on tiptoe
 splash:v=>{let d=0;for(const[n,k]of[[12,4],[10,2],[7,4],[5,2],[7,2]])for(let i=0;i<k;i++){banjo(v,247*st(n),d,.2-.015*i);d+=.075}v.tone({type:'sawtooth',f:740,f2:185,t:.3,g:.16,delay:d,a:.01,lp:2400}).noise({type:'lowpass',f:3200,f2:300,t:.55,g:.5,delay:d+.27}).thump(.6,110,.2,d+.26);for(let i=0;i<4;i++)I.bubble(v,rand(300,600),d+.45+i*.09,.05,.18)},   // surf guitar, belly flop
 eagle:v=>{for(const[n,d,t]of[[0,0,.75],[-3,.95,1.15]])v.tone({f:440*st(n)*.95,f2:440*st(n),t:t*1.25,g:.34,delay:d,a:.12,fm:{f:5,d:5}}).tone({f:880*st(n),t,g:.07,delay:d,a:.12}).noise({f:440*st(n)*2,q:6,t,g:.3,delay:d,a:.08})}};                                             // an owl on a flute, two long notes
const FAN={   // power-ups, about a second and a half each
 insta:v=>{knock(v,0,1.5,.6);knock(v,.13,1.7,.6);v.thump(1.1,95,.4,.3).noise({type:'highpass',f:3500,t:.05,g:.5,delay:.3});tune(v,'brass',[[0,.5],[7,.5],[12,2.5]],330,.2,{g:.18,delay:.3});I.bell(v,1319,.72,.9,.2)},
 double:v=>{for(const d of[0,.16,.42,.58]){I.bell(v,(d>.3?1319:988),d,.4,.22);coin(v,d+.03,1,.8)}tune(v,'brass',[[4,.5],[4,.5],[12,2]],392,.17,{g:.15,delay:.84});for(let i=0;i<5;i++)coin(v,.95+i*.07,rand(.85,1.15),.7)},
 ammo:v=>{for(let i=0;i<7;i++)v.noise({f:1700,t:.03,g:.2+.05*i,delay:i*.055}).tone({type:'triangle',f:190,f2:140,t:.05,g:.25,delay:i*.055});clunk(v,.42,1.3,.9);clunk(v,.56,1.6,.9);tune(v,'brass',[[0,.5],[0,.5],[5,1],[9,2]],294,.17,{g:.19,delay:.7})},
 popper:v=>{v.tone({f:300,f2:2100,t:.4,g:.22,a:.05}).noise({f:3500,q:2,t:.4,g:.25,a:.2}).thump(1.2,90,.4,.42).noise({f:1400,f2:500,t:.08,g:1,delay:.42});let d=.56;for(let i=0;i<12;i++){v.noise({f:rand(1200,2600),t:.03,g:rand(.3,.5),delay:d}).tone({f:rand(260,420),f2:rand(800,1100),t:.05,g:.28,delay:d});d+=rand(.06,.13)}tune(v,'kazoo',[[7,.5],[7,.5],[12,2]],392,.2,{g:.13,delay:.62})},
 boards:v=>{for(const[d,f]of[[0,1],[.18,1],[.36,1.15],[.45,1.15],[.62,1.3]])knock(v,d,f,.8);tune(v,'pluck',[[0,.5],[4,.5],[7,.5],[12,2]],440,.17,{g:.3,delay:.84});I.bell(v,1760,1.3,.5,.14)},
 sale:v=>{for(let i=0;i<8;i++)I.bell(v,i%2?1568:1319,i*.075,.2,.16);tune(v,'kazoo',[[0,.5],[4,.5],[7,.5],[4,.5],[9,1],[7,.5],[12,1.5]],349,.17,{g:.15,delay:.65})}};
const S={
 round(v,{n=1,kind='normal'}={}){const k=clamp(n-1,0,19),bend=clamp(k/9,.12,1.6),base=880*st(-k),beat=.2+.008*k;
  if(kind==='pinata'){musicbox(v,[[0,1],[4,.5],[7,1],[4,.5],[12,1],[7,.5],[16,1],[12,.5],[11,2.5]],base*.75,.15,1.4,.32);rattle(v,9,1.2,.7,.5);whinny(v,430,.22,1.55);return}
  if(kind==='boss'){musicbox(v,TUNE[0],220,.34,1.7,.55);for(const d of[0,1.02,2.04])v.thump(1.1,58,.5,d);laugh(v,105,.34);chorus(v,2.1,.26);return}
  const e=musicbox(v,TUNE[(n-1)%3],base,beat,bend);v.thump(.7,70,.5,e-.3);chorus(v,e-.2,.09+.013*k)},
 /** A pack comes from behind: several throats answer each other, feet start running. */
 ambush(v){for(const[f,d]of[[92,0],[128,.22],[108,.4]])v.vox(talk(pick(MAD),1.5),{f,g:1.3,rough:.8,breath:.5,size:1.1,delay:d});for(let i=0;i<6;i++)v.thump(.5,110,.09,.5+i*.13)},
 /** All of them down: a paper horn that has seen better days, a little different each time. */
 clear(v,{n=1}={}){const f=[392,370,415][n%3];blow(v,0,.2,.34,f);blow(v,.26,.2,.34,f*1.12);blow(v,.52,.85,.4,f*1.33);v.noise({f:900,f2:260,q:1,t:.6,g:.16,delay:1.2,a:.1});rattle(v,6,.5,.9,.16)},
 /** The night won. The box runs down: slower, lower, and the spring lets go. */
 over(v){let d=.4,beat=.3,f=660;v.thump(1,60,.7).tone({f:55,t:3,g:.22,a:.6});for(const[n,b]of[...TUNE[2],...TUNE[0]]){I.box(v,f*st(n),d,1.2,.34);d+=b*beat;beat*=1.075;f*=.982}for(let i=0;i<4;i++)v.noise({f:2600-i*300,q:5,t:.015,g:.24,delay:d+.1+i*(.12+.06*i)});v.tone({type:'triangle',f:190,f2:58,t:1,g:.22,delay:d+.8,fm:{f:9,d:22}})},
 hammer(v,{n=1}={}){const f=1+.06*n;knock(v,0,f,.9);knock(v,.17,f*1.04,1);clunk(v,.17,1.3,.35)},
 tear(v,{n=0}={}){creak(v,0,.26,1-.05*n,1.1);v.sample('wood',{g:.8,rate:.8,delay:.2}).noise({f:1100,f2:400,t:.09,g:.8,delay:.22}).thump(.6,130,.12,.22).tone({type:'triangle',f:360,f2:230,t:.09,g:.4,delay:.5}).tone({type:'triangle',f:330,f2:220,t:.07,g:.24,delay:.61})},     // nails give, plank hits the floor
 /** A fist on a boarded window: the wall booms, the board knocks, loose nails answer. */
 bang(v){const f=rand(.78,1.12);v.thump(.75,96*f,.17).noise({type:'lowpass',f:900,f2:260,t:.13,g:1.2});knock(v,.004,.72*f,1.9);for(const d of[.045,.08,.105])v.noise({f:rand(2300,3000),q:5,t:.014,g:.55,delay:d})},
 /** One comes in through the window: hands on the sill, cloth over the edge, two soles on the floor. t = when it lands. */
 climb(v,{t=1.05}={}){knock(v,0,.8,.45);knock(v,.13,.72,.55);v.noise({f:620,f2:1500,q:1,t:.42,g:.5,delay:t*.32,a:.2});creak(v,t*.36,.3,.85,.5);v.thump(.9,92,.16,t).noise({type:'lowpass',f:1000,f2:260,t:.12,g:.7,delay:t}).thump(.5,105,.12,t+.11)},
 land(v,{k=.5}={}){v.thump(.7+.5*k,88,.14+.14*k).noise({type:'lowpass',f:1100,f2:230,t:.14+.1*k,g:.8}).noise({f:1500,f2:700,q:.9,t:.05,g:.4}).sample('thump',{g:.35,rate:.9})},
 /** The legs come off: a seam pops, two soft things roll away. */
 crawl(v){v.noise({f:1900,f2:520,t:.06,g:.8}).tone({type:'triangle',f:420,f2:150,t:.09,g:.4});v.noise({f:2600,f2:1500,q:1.5,t:.16,g:.3,delay:.03});for(const[d,f]of[[.17,150],[.27,135],[.34,140]])v.thump(.5,f,.07,d).noise({type:'lowpass',f:700,t:.04,g:.4,delay:d})},
 /** Feet in cake: in with a slap, out with a pop. */
 stick(v,{on=true}={}){if(on)v.noise({type:'lowpass',f:1500,f2:260,t:.14,g:.9}).tone({f:330,f2:95,t:.24,g:.4,delay:.03,a:.02,fm:{f:26,d:40}}).noise({f:700,f2:300,q:2,t:.22,g:.5,delay:.06,a:.05});else v.tone({f:150,f2:560,t:.08,g:.5}).noise({f:900,f2:2000,q:1.3,t:.07,g:.5,delay:.03}).tone({f:240,f2:620,t:.05,g:.25,delay:.12})},
 /** Tickets change hands: paper, and for the one who gets them two bright notes. */
 gift(v,{to=true}={}){for(let i=0;i<5;i++)v.noise({f:rand(2600,4400),q:1.6,t:.035,g:.34,delay:i*.045,a:.008});if(to){I.bell(v,1175,.2,.35,.2);I.bell(v,1760,.31,.5,.2)}},
 /** A round that is not like the others: the music box trips over a wrong note and something laughs back. */
 twist(v){let d=1.7;for(const n of[12,11,6]){I.box(v,440*st(n),d,1,.34);d+=.2}v.thump(.9,60,.6,d).tone({type:'triangle',f:311,f2:294,t:1.3,g:.2,delay:d,a:.02,fm:{f:5,d:9}});giggle(v,300,.3,6)},
 door(v){clunk(v,0,1.5,.8);clunk(v,.14,.9,1);creak(v,.26,.75,.62,1.1);v.thump(1,75,.3,1).noise({type:'lowpass',f:700,f2:150,t:.28,g:.6,delay:1})},
 junk(v){v.thump(1,85,.3).sample('wood',{g:.9,rate:.7});let d=.06;for(let i=0;i<8;i++){const f=rand(.6,1.5);i%3?knock(v,d,f,.7-.06*i):clunk(v,d,f,.7-.05*i);d+=rand(.06,.15)}v.noise({type:'lowpass',f:1500,f2:200,t:.9,g:.5,delay:.05,a:.05});squeak(v,d+.05,.12,.25,1.2)},              // and one toy squeaks
 /** The arcade counter spits paper tickets: more for more. */
 tickets(v,{n=60}={}){const c=clamp(Math.round(n/22),2,9);for(let i=0;i<c;i++)v.noise({f:2500+i*130,q:3,t:.014,g:.5,delay:i*.038}).tone({type:'square',f:640+i*36,t:.012,g:.1,delay:i*.038,lp:2600});if(n>=100)I.bell(v,1568,c*.038+.02,.3,.16);if(n>=300)I.bell(v,2093,c*.038+.1,.4,.16)},
 pay(v,{n=500}={}){const c=clamp(Math.round(n/250),3,10);for(let i=0;i<c;i++)v.noise({f:3300-i*170,q:3,t:.018,g:.5,delay:i*.03}).tone({type:'square',f:900-i*50,t:.014,g:.1,delay:i*.03,lp:2600});clunk(v,c*.03+.05,1.35,.7);I.bell(v,1175,c*.03+.08,.35,.12)},
 splat(v){v.noise({type:'lowpass',f:1900,f2:300,t:.16,g:.9}).thump(.5,140,.1).tone({f:180,f2:420,t:.09,g:.4,delay:.05})},
 word(v,{L,f=200}={}){if(L)v.vox(L,{f,g:.9,rough:.08,breath:.2,size:.82})},
 nope(v){for(const d of[0,.15])v.tone({type:'square',f:d?147:175,t:.11,g:.26,delay:d,lp:900,a:.006}).tone({f:d?147:175,t:.12,g:.3,delay:d})},
 buy(v,{what}={}){if(what==='gun'){clunk(v,0,1.4,.8);v.noise({f:900,f2:2300,q:1.6,t:.12,g:.3,delay:.1,a:.04});clunk(v,.25,1.1,1)}else if(what==='ammo'){for(let i=0;i<8;i++)v.tone({f:rand(1900,2700),t:.05,g:.1,delay:i*.045}).noise({f:3000,q:3,t:.012,g:.25,delay:i*.045});clunk(v,.4,1.5,.7)}else{coin(v,0,1,1.2);coin(v,.09,.92,1);clunk(v,.2,1.2,.8)}},
 /** A drink machine's own tune. Gulps and burp are in drinks.js. */
 jingle(v,{id}={}){v.g.gain.value*=EVEN[id]||1;(DRINK[id]||DRINK.buddy)(v)},
 lose(v){v.tone({type:'triangle',f:520,f2:170,t:.4,g:.3,fm:{f:7,d:18}}).tone({f:260,f2:480,t:.05,g:.3,delay:.4})},
 /** The claw's motor for four seconds: out, back, down. Ticks and rattles are the box's own (prizebox.js). */
 claw(v){clunk(v,0,1.2,.8);for(const[d,t,f,q]of[[.12,1.15,110,165],[1.35,1.15,165,120],[2.6,1.1,120,82]])v.tone({type:'sawtooth',f,f2:q,t:t*1.2,g:.2,a:.08,lp:900,delay:d,fm:{f:19,d:9}});clunk(v,3.75,.9,.6)},
 won(v){clunk(v,0,1.4,.7);tune(v,'box',[[0,.5],[4,.5],[7,.5],[12,2]],784,.17,{g:.28,delay:.06})},
 shut(v){v.tone({type:'sawtooth',f:180,f2:85,t:.45,g:.16,lp:900,a:.03});clunk(v,.42,.9,.8)},
 honk(v){for(const d of[0,.27])v.vox([['A','e',1,.88,.17]],{f:d?345:370,g:.9,rough:.55,breath:.12,size:.7,delay:d,a:.008}).tone({type:'square',f:370,f2:310,t:.15,g:.12,delay:d,lp:2400})},   // a duck in a tie says no
 /** The Slopinator chews four seconds. */
 slop(v){clunk(v,0,.8,1.1);v.noise({type:'lowpass',f:380,f2:700,t:3.7,g:.42,a:.4}).tone({type:'triangle',f:58,f2:86,t:3.7,g:.42,a:.3,fm:{f:3.3,d:12}});let d=.3;while(d<3.6){v.tone({f:rand(90,190),f2:rand(260,520),t:rand(.06,.13),g:rand(.25,.5),delay:d,a:.01});d+=rand(.07,.2)}for(let i=0;i<5;i++)v.thump(.7,95,.12,.5+i*.66).noise({type:'highpass',f:3600,t:.13,g:.13,delay:.62+i*.66})},
 burp(v,{level=1}={}){burp(v,66-6*Math.min(level,3),.85,1);v.noise({type:'lowpass',f:900,f2:250,t:.3,g:.5,delay:.75});tune(v,'brass',[[0,.5],[7,.5],[12,2]],220,.14,{g:.14,delay:.95})},
 /** The big lever. Then one second of nothing. */
 lever(v){v.noise({f:2400,q:3,t:.03,g:.6}).thump(1.2,70,.45,.03).sample('zap',{g:.5,delay:.05});clunk(v,.03,.7,1.2)},
 /** The house wakes: a transformer finds its note and the music box remembers. */
 power(v){v.tone({type:'sawtooth',f:49,f2:98,t:2.6,g:.3,a:1.3,lp:700}).tone({f:98,f2:196,t:2.6,g:.24,a:1.4}).noise({type:'highpass',f:3000,f2:6500,t:2,g:.05,a:1});musicbox(v,[[0,.5],[4,.5],[7,.5],[12,2]],659,.17,.2,.26,1,2.1)},
 /** One room's lamps: relay, tube flickers twice, hum. */
 lamp(v){clunk(v,0,1.15,.9);for(const d of[.05,.13,.2])v.tone({type:'square',f:100,t:d>.15?.5:.04,g:.16,delay:d,lp:1100}).noise({f:3400,q:4,t:.012,g:.35,delay:d});v.tone({f:2500,t:.2,g:.04,delay:.2})},
 ready(v){I.bell(v,1175,0,.35,.2);I.bell(v,1568,.12,.5,.2)},
 trapOn(v,{kind}={}){clunk(v,0,1,1);kind==='zap'?v.sample('zap',{g:.8,delay:.12}).tone({type:'sawtooth',f:60,f2:240,t:.4,g:.3,delay:.1,lp:1500,a:.1}):kind==='oven'?v.noise({type:'lowpass',f:300,f2:2400,t:.6,g:.8,delay:.1,a:.25}).thump(.8,80,.3,.15):v.tone({type:'sawtooth',f:55,f2:150,t:1,g:.3,delay:.1,a:.4,lp:800})},
 thud(v){v.thump(1,75,.3).noise({type:'lowpass',f:800,f2:180,t:.2,g:.5})},
 trapOff(v,{kind}={}){v.tone({type:'sawtooth',f:150,f2:42,t:.9,g:.25,lp:700});clunk(v,.75,.8,.6)},
 zap(v){v.noise({f:rand(2200,4200),q:2,t:rand(.03,.07),g:.4}).tone({type:'sawtooth',f:rand(90,140),t:.09,g:.22,lp:2200,fm:{f:63,d:60}})},spin(v){v.noise({f:320,f2:900,q:1.6,t:.34,g:.5,a:.16}).tone({f:1650,f2:1600,t:.05,g:.05,delay:.16})},oven(v){v.noise({type:'lowpass',f:rand(700,1100),f2:420,t:.42,g:.5,a:.14})},
 drop(v){[0,4,7,11,14].forEach((n,i)=>I.box(v,1047*st(n),i*.06,.5,.15))},grab(v,{id}={}){v.g.gain.value*={sale:2.2,double:1.6,boards:1.3,insta:.75,popper:.75}[id]||1;(FAN[id]||FAN.double)(v)},dropend(v){tune(v,'pluck',[[7,.6],[4,.6],[0,1]],392,.16,{g:.26})},
 down(v){v.thump(1.2,80,.4).noise({type:'lowpass',f:1500,f2:140,t:.5,g:.5}).tone({type:'triangle',f:440,f2:98,t:1,g:.3,delay:.05,fm:{f:6,d:15}}).tone({f:1760,t:1.4,g:.04,delay:.1,a:.2})},
 /** Glitter runs out of you: a wooden clock, quicker when the time is short. The heart under it is combat.js. */
 clock(v,{k=0,odd}={}){v.tone({type:'triangle',f:odd?520:640,f2:odd?430:530,t:.05,g:.3+.2*k}).noise({f:2300,q:3,t:.012,g:.22+.15*k});if(k>.6)v.tone({f:1245,t:.12,g:.07})},
 help(v,{k=0}={}){squeak(v,0,.12,.2,.7+.6*k);v.noise({f:900+900*k,q:1.4,t:.12,g:.16,a:.05})},                                                                          // somebody pumps you up again
 up(v){v.tone({f:180,f2:760,t:.22,g:.4,a:.03}).noise({f:1500,t:.03,g:.5,delay:.22}).thump(.6,150,.12,.22);tune(v,'brass',[[0,.5],[4,.5],[7,1.8]],392,.15,{g:.17,delay:.26});I.bell(v,1568,.58,.6,.14)},
 out(v){tune(v,'kazoo',[[7,1],[6,1],[5,1],[0,2.6]],196,.22,{g:.17})},
 more(v){tune(v,'bell',[[0,.5],[3,.5],[8,.5],[12,2]],523,.16,{g:.22});tune(v,'brass',[[0,1.5],[12,2]],262,.16,{g:.1})},
 life(v){v.sample('glass',{g:.5,rate:.8}).thump(1.2,62,.7);tune(v,'bell',[[12,1],[8,1],[3,1],[0,3]],262,.24,{g:.3,delay:.1})},
 dirt(v){v.noise({type:'lowpass',f:900,f2:300,t:.5,g:.7,a:.15}).sample('crumble',{g:.5,rate:.8}).noise({f:1700,q:1,t:.05,g:.3,delay:.4})},hatch(v){clunk(v,0,.9,.9);creak(v,.08,.3,.9,.6)},
 gate(v){for(let i=0;i<5;i++)v.tone({f:rand(1100,2300),t:.09,g:.13,delay:i*rand(.04,.07)}).noise({f:3200,q:4,t:.015,g:.3,delay:i*.06})},rope(v){creak(v,0,.4,1.5,.7);rattle(v,4,.35,.2,.7)},
 roar(v){sob(v,150,1);v.vox([['u','a',.8,1.7,.7],['a','A',1.7,1.3,1.1]],{f:74,g:1,rough:.9,breath:.4,size:1.5,delay:.5}).thump(1.4,50,.9,.5).noise({type:'lowpass',f:500,f2:90,t:1.9,g:.6,delay:.4,a:.3})}};
const LOUD={round:.6,clear:1.2,over:.55,tickets:2,pay:.75,nope:.65,buy:.75,jingle:.8,claw:1,won:.8,shut:.8,honk:.6,slop:.6,burp:.55,lever:.7,power:.5,lamp:.8,ready:.5,zap:1.4,spin:1.5,oven:1.1,trapOn:.5,trapOff:.9,drop:1,grab:.7,dropend:1,down:.55,clock:1,help:1,up:.8,out:1.2,life:.5,roar:.5,door:.7,junk:.5,hammer:.7,tear:.6,bang:.95,climb:.7,land:.7,crawl:.8,stick:.7,gift:.8,twist:.38,word:.8,splat:.7,dirt:.7,hatch:.7,gate:1.3,rope:1.1,thud:.8};
const EVEN={double:1.3,buddy:.42,eagle:.75,splash:.9};        // jingles, measured and evened out
for(const n in S)defSound('z_'+n,S[n],{vol:LOUD[n]??.7,min:.05});
export{T as THROATS,VOICES,DRINK,FAN,S as SOUNDS,neck};
// ---------------------------------------------------------------- who speaks
const mem=new WeakMap(),of=z=>{let m=mem.get(z);if(!m)mem.set(z,m={next:now()+rand(.2,3),x:z.pos.x,z:z.pos.z,foot:0,atk:-1,p:lerp(.84,1.2,z.seed??Math.random())});return m},throat=z=>T[z.kind]||T[z.def?.id]||T.guest;
let ends=[],mouths=[],hushT=0,gate=0;const h={};
/** One sound from a zombie's mouth or feet, in the horde's channel. We keep three of its fourteen places free for warnings. */
function say(z,fn,o={}){const t=now();ends=ends.filter(e=>e>t);if(ends.length>=(o.must?14:o.cap||10))return null;const m=of(z),th=throat(z),big=z.kind==='boss',d=o.d??hear(o.pos||chest(z),h).d;
 if(mouths.length>40)mouths=mouths.filter(m=>m.end>t);const v=horde(v=>{v.f=th.f;fn(v,o.arg)},{pos:chest(z),p:(big?1:m.p)*rand(.97,1.03),layers:30,life:1.9,near:big?90:Z.left<=2?70:34,fall:big?.045:Z.left<=2?.06:.1,send:.05+.3*clamp(d/30,0,1),...o,vol:(o.vol??1)*(o.flat?1:th.vol*.78)});if(v){ends.push(t+(o.busy||.9));if(!o.must)mouths.push({p:v.g.gain,g:v.g.gain.value,end:t+(o.life||1.9)})}return v}
/** Everybody else swallows for half a second. */
function hush(t){hushT=t+.6;mouths=mouths.filter(m=>m.end>t);for(const m of mouths){m.p.setTargetAtTime(m.g*.35,t,.03);m.p.setTargetAtTime(m.g,t+.5,.15)}}
function crowd(t){const L=Z.horde;let n=0,due=null,dd=1e9,steps=0,near=0;for(const z of L)if(z.alive)n++;
 for(const z of L){if(!z.alive)continue;const m=of(z),d=hear(z.pos,h).d,th=throat(z),mv=Math.hypot(z.pos.x-m.x,z.pos.z-m.z);m.x=z.pos.x;m.z=z.pos.z;if(d<12)near++;if(mv<4)m.foot+=mv;
  if(m.foot>th.stride*(z.scale||1)*(z.run?1.35:1)){m.foot=0;if(d<(z.kind==='boss'?40:z.kind==='bouncer'?20:11)&&steps<2){steps++;say(z,th.step||shoe,{pos:feet(z),d,vol:d<5?.62:.42,cap:8,busy:.18,life:.6,p:rand(.86,1.14)})}}
  const a=z.attack??-1;if(a>=0&&m.atk<0){say(z,th.mad,{d,vol:.95,gap:['zatk',.11],cap:12});m.next=t+rand(1.4,2.4)}m.atk=a;
  if(t>m.next&&d<(Z.left<=2||z.kind==='boss'?70:34)&&d<dd){due=z;dd=d}}
 if(due&&t>gate){const z=due,m=of(z),th=throat(z),mad=dd<(z.run?14:7),k=mad?1:0;gate=t+lerp(.5,.17,clamp(n/22,0,1))*rand(.7,1.5);m.next=t+th.every[k]*rand(.7,1.45)*(1+n/18);
  say(z,mad?th.mad:th.calm,{d:dd,vol:(mad?.8:.62)*(t<hushT?.45:1)})}
 return[n,near]}
const shoe=v=>v.noise({type:'lowpass',f:950,f2:320,t:.1,g:.6,a:.03}).thump(.3,140,.05,.05);     // a sole that does not lift
/** For every person: is somebody within reach of their back? */
const back=[];
function warn(t){const N=ears();for(let i=0;i<N;i++){const e=earAt(i),me=e?.seat?.actor||G.me;if(!me?.alive||me.down||me.out||t<(back[i]||0))continue;let best=null,bd=6.5;
 for(const z of Z.horde){if(!z.alive||z.mode==='rise')continue;const x=z.pos.x-e.x,q=z.pos.z-e.z,d=Math.hypot(x,q)||.01;if(d<bd&&Math.abs(z.pos.y+1.4-e.y)<2.6&&(x*e.bx+q*e.bz)/d>.25){bd=d;best=z}}
 if(!best)continue;const near=clamp(1-(bd-1)/5.5,0,1);back[i]=t+lerp(2.3,.95,near)*rand(.9,1.15)*(1+.18*(N-1));hush(t);say(best,neck,{d:bd,seat:e.seat||undefined,arg:{near},vol:lerp(.85,1.15,near),fall:.05,must:1,send:0,busy:.6,flat:1})}}
// ---------------------------------------------------------------- things that go on for a while
const traps=new Map(),clockT=new WeakMap();let heat=0,heatT=0,sung=new Map(),songT=0,calmT=0,tense=0,lit=false;
const seatDo=(a,name,arg,vol=1)=>{const s=a&&seatOf(a);if(s)play('z_'+name,{seat:s,arg,vol});return!!s};
/** Own ears for people at this screen, a place in the world for bots. */
const both=(a,name,arg,vol=1)=>seatDo(a,name,arg,vol)||a?.pos&&play('z_'+name,{pos:chest(a),arg,vol:vol*.7});
function house(t){for(const[id,o]of traps)if(t>o.next){play('z_'+(S[o.kind]?o.kind:'zap'),{pos:o.pos,vol:1});o.next=t+({zap:rand(.09,.22),spin:.42,oven:.3}[o.kind]||.3);if(t>o.end)traps.delete(id)}
 for(const s of G.seats){const a=s.actor;if(!a?.down)continue;const k=clamp(1-(a.down.t??30)/30,0,1);if(t>(clockT.get(a)||0)){clockT.set(a,t+lerp(1,.34,k*k));a.tock=!a.tock;play('z_clock',{seat:s,arg:{k,odd:a.tock}})}}
 // a drink machine sings to whoever walks past: one at a time, each at most every 100 s
 if(Z.power&&t>songT&&G.phase==='play'){songT=t+2;for(const d of Z.plan?.drinks||[]){if(hear(d,h).d<7&&t>(sung.get(d.id)||0)){sung.set(d.id,t+rand(100,150));songT=t+rand(18,30);play('z_jingle',{pos:{x:d.x,y:(d.y||0)+1.3,z:d.z},arg:{id:d.id},vol:.6});break}}}}
/** The songs stay. The night only turns them up and down: nearly away in a break, full when they are all over you, down again for the last two so you can hear where they are. */
function mood(t,n,near){const want=G.phase==='over'?.16:t<calmT?.16:Z.phase==='break'?(Z.round?.4:.22):Z.kind==='boss'?1:Z.left<=2?.38:.5+.5*clamp(near/12+Z.round/60,0,1);tense+=(want-tense)*(want<tense?.05:.03);dim(Math.round(tense*12)/12,1.2)}
/** Ten times a second by itself; exported so a test can step it. */
export function tick(){if(!actx())return;if(!Z.on){if(lit){lit=false;dim(1,2);traps.clear();sung.clear();back.length=0}return}if(!lit){lit=true;tense=.3;songT=now()+12}if(G.paused)return;const t=now();if(G.phase!=='play'){mood(t,0,0);return}
 const[n,near]=crowd(t);warn(t);house(t);mood(t,n,near)}
if(typeof window!=='undefined')setInterval(tick,100);
// ---------------------------------------------------------------- events
const on=(e,f)=>bus.on(e,x=>{if(actx())f(x||{})}),at=(o,y=1)=>o&&(o.pos||{x:o.x,y:(o.y||0)+y,z:o.z});
on('z:round',e=>{calmT=now()+(e.kind==='boss'?4:3);play('z_round',{arg:e,life:7})});
on('z:clear',e=>{calmT=now()+2;play('z_clear',{arg:e})});
on('z:over',()=>{calmT=now()+12;play('z_over',{life:12})});
on('z:spawn',e=>{const p=e.v&&feet(e.v);if(!p)return;const w=e.v.kind==='pinata'?'rope':{dirt:'dirt',hatch:'hatch',gate:'gate'}[e.how];if(w&&hear(p,h).d<26)play('z_'+w,{pos:p,vol:.8})});
on('z:roar',e=>{const p=e.v&&chest(e.v);if(e.small){if(e.v)say(e.v,T.boss.mad,{must:1,life:2.2});return}duck(.3,1.6);play('z_roar',{pos:p,vol:1.5})});
on('z:voice',e=>{const f=VOICES[e.what];if(f&&e.v)say(e.v,f,{must:1,flat:1,vol:1.15,p:rand(.96,1.04),fall:.06,near:45,life:2.4,gap:['zv'+e.what,.12]})});
// what the kinds tell us by themselves
const special=(z,what,o)=>{if(z)bus.emit('z:voice',{v:z,what,...o})};
on('z:swell',e=>special(e.v,'swell'));on('z:leap',e=>special(e.v,e.v?.kind==='pinata'?'leap':'lunge'));on('z:charge',e=>special(e.v,{warn:'charge',go:'run',hit:'crash',crash:'crash',miss:'stumble',fall:'stumble'}[e.state]||'stumble'));
on('z:zig',e=>{if(e.v&&hear(e.v.pos,h).d<9&&Math.random()<.5)special(e.v,'zig')});on('z:cake',e=>play('z_splat',{pos:e.pos}));
/** Helping bots talk: a friendly little mumble, nothing like a zombie. */
const WORDS={coming:[['A','i',1.2,1.5,.14,.04],['x','i',1.5,1.1,.2]],thanks:[['A','i',1.1,1.5,.28]],help:[['e','x',1.6,1.8,.16,.05],['e','x',1.8,1.3,.26]],behind:[['i','A',1.7,1.9,.12,.03],['A','i',1.9,1.4,.22]],bought:[['u','u',1.2,1.7,.3]],ready:[['x','e',1,1.3,.12,.03],['e','i',1.3,1.5,.16]]};
on('z:shout',e=>{const L=WORDS[e.what];if(L&&e.a?.pos&&hear(e.a.pos,h).d<25)play('z_word',{pos:chest(e.a),arg:{L,f:170+70*((e.a.name?.charCodeAt(0)||0)%5)/4}})});
on('hit',e=>{if(!e.v?.horde||e.killed||Math.random()>.3)return;say(e.v,throat(e.v).hit,{vol:.6,gap:['zhit',.16],life:.6,busy:.25})});
on('ko',e=>{const z=e.v;if(!z?.horde)return;say(z,throat(z).die,{vol:z.kind==='boss'?1.2:.72,gap:z.kind==='boss'?null:['zko',.1],cap:12,must:z.kind==='boss',life:z.kind==='boss'?4.5:1.6,busy:.5})});
/** Tickets come with every hit: small ones stay silent (the hit itself clicks), the rest gets softer the more often it comes. */
on('z:tickets',e=>{const s=e.a&&seatOf(e.a);if(!s||Math.abs(e.n)<30)return;if(e.n<0){play('z_pay',{seat:s,arg:{n:-e.n}});return}const t=now();heat=Math.max(0,heat-(t-heatT)*.7);heatT=t;play('z_tickets',{seat:s,arg:{n:e.n},vol:1/(1+heat*.45)});heat=Math.min(heat+1,5)});
on('z:nope',e=>seatDo(e.a,'nope'));
on('z:buy',e=>{if(e.what==='gun'||e.what==='ammo')both(e.a,'buy',{what:e.what})});
on('z:door',e=>play(e.door?.junk?'z_junk':'z_door',{pos:at(e.door)||e.a&&chest(e.a)}));
on('z:board',e=>{const p=at(e.win,.6);if(e.a)play('z_hammer',{pos:p,arg:{n:e.n}});else if(hear(p||e.win,h).d<30)play('z_tear',{pos:p,arg:{n:e.n}})});
// The house under attack: fists on the boards, guests over the sill, falls, legs that stay behind
const bangT=new WeakMap();let bangAll=0;const near=(p,m)=>p&&hear(p,h).d<m;
on('z:bang',e=>{const w=e.win,t=now(),p=w?at({x:w.x,y:w.y,z:w.z},.4):e.v&&chest(e.v);if(!near(p,25)||t<bangAll||w&&t<(bangT.get(w)||0))return;if(w)bangT.set(w,t+.18);bangAll=t+.07;play('z_bang',{pos:p,vol:.9*rand(.8,1.1)})});
on('z:climb',e=>{const w=e.win,p=w?at({x:w.x,y:w.y,z:w.z},.1):e.v&&feet(e.v);if(near(p,28))play('z_climb',{pos:p,arg:{t:(e.v?.climbT||1.2)*.88}})});
on('z:land',e=>{const p=e.v&&feet(e.v);if(near(p,30))play('z_land',{pos:p,arg:{k:clamp(((e.speed||8)-5)/15,0,1)}})});
on('z:crawl',e=>{const p=e.v&&feet(e.v);if(near(p,24))play('z_crawl',{pos:p})});
on('z:stuck',e=>both(e.a,'stick',{on:e.on!==false}));
on('z:gift',e=>{both(e.to,'gift',{to:true});if(e.a!==e.to)seatDo(e.a,'gift',{to:false},.6)});
on('z:twist',e=>play('z_twist',{arg:e,life:6}));
on('z:lever',e=>play('z_lever',{pos:e.pos||e.a&&chest(e.a),vol:1.3}));
on('z:power',()=>{calmT=now()+4;songT=now()+9;play('z_power')});
on('z:lit',e=>{const q=Z.plan?.rooms?.find(q=>q.id===e.room);if(q)play('z_lamp',{pos:{x:(q.x0+q.x1)/2,y:(q.y0||0)+3,z:(q.z0+q.z1)/2},vol:1.4})});
on('z:ambush',e=>{const i=G.seats.findIndex(s=>s.actor===e.a),q=i>=0&&earAt(Math.min(i,ears()-1));if(q)play('z_ambush',{pos:{x:q.x+q.bx*5,y:q.y,z:q.z+q.bz*5},vol:1.2})});
on('z:trapready',e=>play('z_ready',{pos:at(e.trap?.panel)||at(e.trap)}));on('z:thud',e=>play('z_thud',{pos:e.pos}));
on('z:trap',e=>{const o=e.trap;if(!o)return;if(e.on){traps.set(o.id,{kind:o.kind,pos:at(o),next:now()+.7,end:now()+26});play('z_trapOn',{pos:at(o),arg:o,vol:1.2})}else if(traps.delete(o.id))play('z_trapOff',{pos:at(o),arg:o})});
on('z:drink',e=>{const s=e.a&&seatOf(e.a);sung.set(e.id,now()+90);setTimeout(()=>play('z_jingle',s?{seat:s,arg:e}:{pos:e.a?.pos,arg:e,vol:.6}),1150)});
let lostT=0;on('z:lose',e=>{const t=now();if(t-lostT>.5){lostT=t;seatDo(e.a,'lose')}});                      // four drinks lost at once are one sad sound
on('z:slop',e=>play('z_slop',{pos:at(Z.plan?.slop)||e.a&&chest(e.a),vol:1.2}));
on('z:slopped',e=>play('z_burp',{pos:at(Z.plan?.slop)||e.a&&chest(e.a),arg:e,vol:1.5}));
on('z:box',e=>{const n={open:'claw',ready:'won',taken:'buy',shut:'shut',gone:'honk'}[e.state];if(n)play('z_'+n,{pos:at(e.box)||e.a&&chest(e.a),arg:{what:'gun'},vol:1.25})});
on('z:drop',e=>play('z_drop',{pos:e.pos,vol:1.2}));
on('z:grab',e=>{duck(.45,1);play('z_grab',{arg:e})});on('z:dropend',e=>{if(e.id==='insta'||e.id==='double'||e.id==='sale')play('z_dropend')});
on('z:down',e=>both(e.a,'down',e));on('z:up',e=>both(e.a,'up',e));on('z:out',e=>both(e.a,'out',e));on('z:life',e=>{if(e.more){play('z_more');return}duck(.3,1.2);play('z_life',{arg:e})});
on('menu',()=>{dim(1,1);lit=false});
