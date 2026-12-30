// Everything the game shouts: 3-2-1-FIGHT!, your knockout stamp and streaks, who got you, match news, the knockout feed, and the loading screen.
// Your own news lands below the crosshair, match news above it. All motion is transform and opacity only.
import {bus,clamp,pick,save,load} from '../util.js';import {G} from '../game/state.js';import {h,hex,icon,iconSVG} from './kit.js';import {weaponImage} from './cardpics.js';import {WEAPONS} from '../weapons/index.js';
const reach=(r,y,c,n=14)=>Array.from({length:n},(_,i)=>`${(r*Math.cos(i*6.2832/n)).toFixed(3)}em ${(y+r*Math.sin(i*6.2832/n)).toFixed(3)}em 0 ${c}`).join(',');
const edge=n=>`text-shadow:0 .025em 0 var(--bs),0 .05em 0 var(--bs),0 .075em 0 var(--bs),0 .1em 0 var(--bs),${reach(.085,0,'#1d2129',n)},${reach(.085,.1,'#1d2129',n)},0 .3em .22em rgba(30,16,4,.38)`;   // more copies = smoother edge, for the huge letters
const CSS=`
.bn{position:absolute;inset:0;overflow:hidden;pointer-events:none;contain:strict}.bn>div{position:absolute}
/* toy letters: a glossy face, a side wall in a darker shade, one fat ink edge round both */
.bt{display:inline-flex;font:400 1em/1.1 var(--num);white-space:pre;letter-spacing:.035em}
.bt b{position:relative;display:block;font-weight:400;color:var(--bs);${edge(14)};will-change:transform}.bn-mid .bt b,.bl-txt .bt b{${edge(44)}}
.bt b::after{content:attr(data-t);position:absolute;left:0;top:0;color:transparent;text-shadow:none;background:linear-gradient(#fff 14%,var(--bh) 30%,var(--bf) 58%,var(--bl) 92%);-webkit-background-clip:text;background-clip:text}
.bn-pill{display:inline-flex;align-items:center;gap:.5em;padding:.3em .95em .36em;border-radius:1.1em;color:var(--cream-hi);font-weight:600;white-space:nowrap;background:linear-gradient(#4a515f,#31363f 48%);box-shadow:inset 0 .1em 0 rgba(255,255,255,.22),0 .2em 0 #171a20,0 .5em .8em rgba(20,12,4,.3)}
.bn-mid{left:0;right:0;top:43%;height:0;display:flex;align-items:center;justify-content:center}.bn-mid .bt{position:absolute;font-size:15rem}.bn-mid .bt.go{font-size:min(11rem,17vw)}
.bn-mid .bn-pill{position:absolute;top:9.2rem;font-size:1.35rem}.bn-ring{position:absolute;width:20rem;height:20rem;border-radius:50%;border:1.5rem solid #fff1d6;opacity:0}
@media(max-height:480px){.bn-mid .bt{font-size:10.5rem}.bn-mid .bt.go{font-size:8.6rem}.bn-mid .bn-pill{top:6.4rem}}
.bn-top{left:0;right:0;top:min(7.4rem,17.5vh);display:flex;flex-direction:column;align-items:center;gap:.55rem;text-align:center}.bn-top .bt{font-size:min(4.1rem,9vh)}.bn-top .bn-pill{font-size:1.12rem}
.bn-note{display:flex;align-items:stretch;border-radius:1.15rem;background:linear-gradient(#fffaf0,#fff1d6 45%);box-shadow:inset 0 .12rem 0 #fff,inset 0 -.2rem 0 var(--cream-lo),0 .34rem 0 var(--cream-side),0 .44rem 0 rgba(40,22,4,.4),0 1rem 1.4rem rgba(40,22,4,.3);overflow:hidden}
.bn-note>i{width:.85rem;background:linear-gradient(90deg,rgba(255,255,255,.4),transparent 60%),var(--c)}.bn-note>span{padding:.5rem 1.3rem .72rem 1rem;text-align:left}.bn-note b{display:block;font:400 1.75rem/1.1 var(--num);color:var(--ink)}.bn-note small{display:block;font:600 1rem/1.2 var(--font);color:var(--ink-soft)}
/* your knockout */
.bn-ko{left:0;right:0;bottom:7.2rem;font-size:1rem;display:flex;flex-direction:column;align-items:center;gap:.35em}@media(max-height:480px){.bn-ko{font-size:.76rem;bottom:4.6rem}}
.bn-ko .st{font-size:var(--sz,3em)}.bn-row{display:flex;align-items:center;gap:.7em}
.bn-medal{position:relative;width:6.6em;height:6.6em;margin-right:-.3em}.bn-medal svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.bn-medal .bt{position:absolute;inset:0;justify-content:center;align-items:center;font-size:2.55em;rotate:-9deg}
.bn-who{display:flex;flex-direction:column;align-items:flex-start}.bn-who em,.bn-got em{font:600 1.16em/1.15 var(--font);color:var(--cream-hi);text-shadow:var(--edge);white-space:nowrap}.bn-who .bt{font-size:2.9em;margin:-.02em 0 .08em}
.bn-pic{position:relative;width:6.8em;height:6.8em;margin-left:-.2em;filter:drop-shadow(0 .3em .2em rgba(30,16,4,.35))}.bn-pic canvas{width:100%;height:100%;display:block}.bn-pic svg{width:62%;height:62%;margin:19%}
/* who got you */
.bn-got{left:50%;bottom:7.6rem;z-index:45;display:flex;align-items:center;gap:.3em;padding:.45em 1.6em .7em .7em;translate:-50% 0;border-radius:1.4em;background:radial-gradient(120% 90% at 20% 0,#565e6d,transparent 60%),#353b46;box-shadow:inset 0 .13em 0 #6d7687,inset 0 -.24em 0 #262b34,inset .7em 0 0 var(--c),0 .4em 0 #171a20,0 1.2em 1.8em rgba(20,12,4,.4);transition:transform .32s var(--out);white-space:nowrap}
.bn-got.low{transform:translateY(5.9rem) scale(.72)}@media(max-height:480px){.bn-got{font-size:.8rem;bottom:4.4rem}.bn-got.low{display:none}}
.bn-got .bn-pic{width:4.9em;height:4.9em;margin:-.7em .1em -.5em .5em}.bn-got b{display:block;font:400 2em/1.1 var(--num);color:var(--cream-hi)}.bn-got b i{font-style:normal;color:color-mix(in srgb,var(--c),#fff 34%)}.bn-got em{font-style:normal;text-shadow:none;color:#d9cfbd}
/* the feed */
.bn-feed{right:calc(1.1rem + env(safe-area-inset-right));top:calc(1.2rem + env(safe-area-inset-top));width:0;height:0}@media(max-height:480px){.bn-feed{font-size:.8rem}}
.bn-fr{position:absolute;right:0;top:0;height:2.15em;display:flex;align-items:center;gap:.15em;padding:0 .85em .1em;border-radius:.85em;white-space:nowrap;font:600 1.05em/1 var(--font);color:var(--cream-hi);background:linear-gradient(rgba(74,81,95,.93),rgba(43,48,57,.93) 48%);box-shadow:inset 0 .1em 0 rgba(255,255,255,.2),0 .18em 0 rgba(20,22,28,.9);transition:transform .22s var(--out),opacity .25s;will-change:transform}
.bn-fr.me{color:var(--ink);background:linear-gradient(#fffaf0,#ffe9bd 48%);box-shadow:inset 0 .1em 0 #fff,0 .2em 0 var(--amber-side)}
.bn-fr span{color:color-mix(in srgb,var(--c),#fff 42%)}.bn-fr.me span{color:color-mix(in srgb,var(--c),#1d2129 42%)}.bn-fr canvas{width:3.3em;height:3.3em;margin:-.65em -.05em}.bn-fr .sp-ico{font-size:1.02em;margin:0 .22em}.bn-fr [hidden]{display:none!important}
.bn-fr u{text-decoration:none;font:400 .95em/1.4 var(--num);padding:0 .42em;margin:0 .1em;border-radius:.55em;color:var(--ink);background:var(--amber);box-shadow:0 .12em 0 var(--amber-side)}
/* loading: the lid of the toy box. It lifts off when the match is ready. */
.bl{position:absolute;inset:0;z-index:60;overflow:hidden;pointer-events:auto;color:var(--ink);background:#f3a63a;will-change:transform}
.bl-rays{position:absolute;left:29%;top:44%;width:260vmax;height:260vmax;margin:-130vmax;border-radius:50%;background:repeating-conic-gradient(#ffc75f 0 12deg,#f8b144 12deg 24deg);animation:bl-turn 60s linear infinite}@keyframes bl-turn{to{transform:rotate(360deg)}}
.bl::before{content:"";position:absolute;inset:0;z-index:1;background:radial-gradient(70% 90% at 29% 40%,rgba(255,246,214,.65),transparent 60%),radial-gradient(120% 120% at 50% 40%,transparent 55%,rgba(150,70,4,.42))}
.bl::after{content:"";position:absolute;left:0;right:0;bottom:0;height:1.5rem;z-index:2;background:linear-gradient(#ffdf9a 0 .3rem,#c4761a .3rem 1rem,#8a4d0c)}
.bl-in{position:absolute;inset:0;z-index:3;display:flex;align-items:center;justify-content:center;gap:3.4rem;padding:0 5rem 7.4rem}
.bl-hero{position:relative;flex:none;width:22rem;height:22rem}.bl-disc{position:absolute;left:6%;right:6%;bottom:3%;height:29%;border-radius:50%;background:radial-gradient(60% 60% at 42% 30%,#fffdf6,#fff1d6 60%,#efd6a6);box-shadow:inset 0 .2rem 0 #fff,0 1.1rem 0 #d4a968,0 1.35rem 0 #8f5c1c,0 2.4rem 1.8rem rgba(90,44,2,.45)}
.bl-hero canvas,.bl-hero svg{position:absolute;left:0;top:-4%;width:100%;height:100%;filter:drop-shadow(0 .9rem .5rem rgba(70,34,2,.35));animation:bl-bob 1.5s ease-in-out infinite alternate}.bl-hero svg{padding:18%;color:#2e333d}@keyframes bl-bob{from{transform:translateY(.5rem) rotate(-3deg)}to{transform:translateY(-.7rem) rotate(3deg)}}
.bl-txt{width:33rem;min-width:0}.bl-txt .bt{font-size:var(--sz,6rem);margin:.5rem 0 1.5rem}.bl-mode{font-size:1.25rem}.bl-mode .sp-ico{color:var(--amber)}
.bl-joke{position:relative;padding:1.25rem 1.7rem 1.6rem;border-radius:1.5rem;font:600 1.5rem/1.28 var(--font);text-wrap:balance;background:radial-gradient(120% 80% at 22% 0,#fffaf0,transparent 60%),var(--cream);box-shadow:inset 0 .16rem 0 #fff,inset 0 -.3rem 0 var(--cream-lo),0 .5rem 0 var(--cream-side),0 .62rem 0 rgba(60,34,6,.35),0 1.6rem 2.2rem rgba(90,44,2,.32)}
.bl-joke::before{content:"";position:absolute;left:-1rem;top:2.2rem;border:solid transparent;border-width:.8rem 1.15rem .8rem 0;border-right-color:#fff5df}
.bl-foot{position:absolute;left:5rem;right:5rem;bottom:3.5rem;z-index:3}.bl-foot em{display:block;font:600 1.1rem/1 var(--font);color:#5a3204;margin:0 0 .6rem .9rem}
.bl-tube{position:relative;height:2.3rem;padding:.4rem;border-radius:1.2rem;background:#343a45;box-shadow:inset 0 .24rem .24rem rgba(0,0,0,.5),0 .14rem 0 #ffe2a4,0 .5rem .7rem rgba(90,44,2,.3)}.bl-tube>div{height:100%;border-radius:.8rem;overflow:hidden}
.bl-tube i{display:block;height:100%;border-radius:.8rem;transform:translateX(-100%);transition:transform .45s var(--out);background:linear-gradient(rgba(255,255,255,.62),rgba(255,255,255,0) 46%,rgba(90,10,0,.2)),repeating-linear-gradient(115deg,#f2594b 0 1.5rem,#fff1d6 1.5rem 3rem);box-shadow:inset -.3rem 0 0 rgba(255,255,255,.55)}
@media(max-height:480px){.bl-in{gap:1.6rem;padding:0 2.6rem 4.6rem}.bl-hero{width:15rem;height:15rem}.bl-txt .bt{font-size:calc(var(--sz,6rem)*.66);margin:.3rem 0 .8rem}.bl-joke{font-size:1.2rem;padding:.8rem 1.2rem 1.1rem}.bl-foot{bottom:2.2rem;left:2.6rem;right:2.6rem}.bl-tube{height:1.8rem}.bl-foot em{margin-bottom:.4rem}}
@media(max-aspect-ratio:1){.bl-in{flex-direction:column;gap:1rem;padding:0 2rem 7rem}.bl-hero{width:15rem;height:15rem}.bl-txt{width:min(33rem,86vw)}.bl-rays{left:50%}}`;

const JOKES=['Rub the toys before use. They like it.','No toys were hurt. A few were into it.','If it jiggles, shoot it.','Size does not matter. Unless you picked Giant.','Whoever smelt it gets shot first.','Your bum is a hitbox. Protect it.','Keep both hands on the mouse, please.',
'Stuffing goes in the back. Don\'t ask how we know.','Slide in like you mean it.','It\'s not camping. It\'s a really long poo.','Aim for the squishy bits. It is all squishy bits.','He who farts in a wall run leaves it behind.','Bots have no feelings. Go to town.','Knocked out? Say you were scratching your bum.',
'This loading bar is longer than your last relationship.','Everyone lies about the size of their magazine.','Please do not lick the Plasma Rifle. Again.','Shake it more than twice and you\'re just playing with it.','The duck saw everything. The duck will talk.','You miss every shot you take with that attitude.',
'Reloading in public is legal in most countries.','Teabagging is just squats with an audience.','The bear is stuffed. So are you after lunch.','Big gun? Nobody is judging. We are all judging.','Pull out early. Of a bad fight, obviously.','If you can read this, go pee now.','Our lawyers said no nudity. The animals said too late.',
'Blow on the barrel. Gently. There you go.','Wipe front to back. This is about lenses.','That wasn\'t lag. That was you.','A hard landing beats a soft one. Said nobody\'s knees.','Double jump. Because one bounce never satisfied anyone.','The frog has been moist all day.','Wash your hands. You have been holding that thing for hours.',
'Get a grip. Firmer. Bit less. Perfect.','Dying is just a free card with extra steps.','It\'s all fun and games until somebody finds the hammer.','Bad news: you\'re the slow one. Good news: great bum.','The bunny is faster than you. In every way.','Mum said it\'s my turn on the rocket launcher.'];
const STREAK=[,,'DOUBLE KO','TRIPLE KO','FOURPLAY','HIGH FIVE','SIX APPEAL','OH SHIP','GET A ROOM'],HUE=[,,'#ffb52e','#ff8a2b','#ff6a4a','#ff5fa8','#b06be8','#3b9df0','#35c46a'];
const VERB={melee:['You whacked','You shanked','You slapped'],head:['Right in the face,','You dented','You unscrewed'],explode:['You blew up','You redecorated with','You launched'],burn:['You roasted','You toasted'],stomp:['You sat on','You squashed'],fall:['You yeeted','You dropped'],poison:['You sickened'],chain:['You fried'],any:['You flattened','You spanked','You wrecked','You folded','You clapped','You binned']};
const KIND={burn:'flame',poison:'poison',thorns:'target',stomp:'down',fall:'down',chain:'bolt',drone:'bot'};
const WAY={burn:'by burning you',poison:'with something nasty',thorns:'You hit them. It hurt you',stomp:'by sitting on your head',fall:'You had help falling',chain:'with a nasty shock'};
let E=null,M={led:null,chain:new Map(),feed:[],q:[],now:null,lastV:''};
const css=(c,p,w='#fff')=>`color-mix(in srgb,${c},${w} ${p}%)`;
/** Moulded letters; each one can move by itself. */
const toy=(t,c='#ffb52e',cls='')=>{c=hex(c);return h('span.bt',{class:cls,'aria-label':t,style:{'--bf':c,'--bh':css(c,45),'--bl':css(c,18,'#7a2a00'),'--bs':css(c,48,'#2a1400')}},[...t].map(x=>h('b',{data:{t:x}},x)))};
const an=(el,k,o)=>el.animate(k,typeof o==='number'?{duration:o,fill:'both',easing:'cubic-bezier(.2,.8,.2,1)'}:{fill:'both',easing:'cubic-bezier(.2,.8,.2,1)',...o});
const slam=(el,ms=230,from=2.5,delay=0)=>an(el,[{transform:`scale(${from})`,opacity:0,easing:'cubic-bezier(.6,0,1,.6)'},{transform:'scale(1.14,.8)',opacity:1,offset:.42},{transform:'scale(.95,1.09)',offset:.68},{transform:'none',opacity:1}],{duration:ms,delay,easing:'ease-out'});
const letters=(t,step=26,ms=260,from=2.2)=>[...t.children].forEach((b,i)=>slam(b,ms,from,i*step));
const gone=(el,ms=150,k=[{transform:'none',opacity:1},{transform:'scale(.7) translateY(.6em)',opacity:0}],delay=0)=>{an(el,k,{duration:ms,delay,easing:'ease-in',fill:'forwards'}).onfinish=()=>el.remove()};
let hold=0;const timers=new Set(),after=(ms,f)=>{if(hold)return 0;const t=setTimeout(()=>{timers.delete(t);f()},ms);timers.add(t);return t},drop=t=>{clearTimeout(t);timers.delete(t)};
const gun=n=>/^(the|twins|throwing)/i.test(n)?n:'the '+n;

// ---- weapon photos: one source per weapon, copied into the small pictures when it is developed
const SRC={},src=id=>SRC[id]||=weaponImage(id,256),waiting=new Map();
function photo(cv,id){const s=src(id),g=cv.getContext('2d');g.clearRect(0,0,cv.width,cv.height);if(s.classList.contains('ready')){g.imageSmoothingQuality='high';g.drawImage(s,0,0,cv.width,cv.height);waiting.delete(cv)}else waiting.set(cv,id)}
/** What did it, as [weapon id or null, icon]. A knife or a burn is not the gun in the hand. */
function cause(e){const k=e.kind;if(e.fall||k==='fall')return[null,'down','fall'];if(KIND[k])return[null,KIND[k],k];const id=e.def?.id;if(e.melee&&e.def?.cls!=='melee')return[null,'knife','melee'];return id&&WEAPONS[id]?[id,'gun',e.melee?'melee':e.head?'head':k==='explode'||e.def.proj?.explode?'explode':'any']:[null,k==='explode'?'boom':'gun',k==='explode'?'explode':'any']}
const picture=c=>{if(c[0]){const v=h('canvas');v.width=v.height=200;photo(v,c[0]);return h('div.bn-pic',v)}return h('div.bn-pic',icon(c[1],{color:true,outline:true}))};

// ---- 3, 2, 1, FIGHT!
function count(n){const mid=E.mid;for(const o of[...mid.querySelectorAll('.bt')])o.remove();
 if(n>0){const t=toy(String(n),['','#6cc04a','#ffb52e','#ef4b3f'][n]);mid.append(t);slam(t,260,2.8);ring(.85);an(t,[{transform:'none',opacity:1},{transform:'scale(.35)',opacity:0}],{duration:130,delay:640,easing:'ease-in',fill:'forwards'});
  if(!E.goal&&G.match?.target){mid.append(E.goal=h('div.bn-pill',icon('target',{color:true}),`First to ${G.match.target} knockouts`));an(E.goal,[{transform:'translateY(1.5em)',opacity:0},{transform:'none',opacity:1}],260)}return}
 if(E.goal){gone(E.goal,120);E.goal=null}
 const t=toy('FIGHT!','#ffb52e','go');mid.append(t);const L=[...t.children],c=(L.length-1)/2;ring(1.5);
 L.forEach((b,i)=>an(b,[{transform:'scale(2.4)',opacity:0,easing:'cubic-bezier(.6,0,1,.6)'},{transform:'scale(1.2,.78)',opacity:1,offset:.1},{transform:'scale(.94,1.1)',offset:.17},{transform:'none',offset:.25},{transform:'none',opacity:1,offset:.6,easing:'cubic-bezier(.5,0,1,.6)'},{transform:`translate(${(i-c)*1.1}em,${-.5-.12*Math.abs(i-c)}em) rotate(${(i-c)*17}deg) scale(1.5)`,opacity:0}],{duration:880,delay:i*16,easing:'linear'}));
 after(1020,()=>t.remove())}
const ring=s=>an(E.ring,[{transform:'scale(.3)',opacity:.9},{transform:`scale(${s*1.5})`,opacity:0}],380);

// ---- match news, above the crosshair. One at a time; big news jumps the queue.
function news(o){const n=M.now;if(n&&n.big&&!o.big){if(M.q.length<2)M.q.push(o);return}if(n)close(n,90);
 const el=o.big?h('div',{style:{display:'contents'}},toy(o.text,o.color),o.sub&&h('div.bn-pill',o.sub)):h('div.bn-note',{style:{'--c':hex(o.color||'#ffb52e')}},h('i'),h('span',h('b',o.text),o.sub&&h('small',o.sub)));
 E.top.append(el);const parts=o.big?[...el.children]:[el];o.el=el;o.parts=parts;M.now=o;
 if(o.big){letters(parts[0],18,280,2.4);if(parts[1])an(parts[1],[{transform:'translateY(-1em) scaleX(.6)',opacity:0},{transform:'none',opacity:1}],{duration:200,delay:200})}
 else an(el,[{transform:'translateY(-2.4rem) scale(.8)',opacity:0},{transform:'translateY(.35rem) scale(1.05,.93)',opacity:1,offset:.6},{transform:'none',opacity:1}],240);
 if(o.time!==0)o.tm=after((o.time||1.25+(o.text.length+(o.sub||'').length)*.022)*1000,()=>{close(o);const x=M.q.shift();if(x)news(x)})}
function close(o,ms=150){drop(o.tm);if(M.now===o)M.now=null;for(const p of o.parts)gone(p,ms,[{transform:'none',opacity:1},{transform:'translateY(-1.6rem) scale(.86)',opacity:0}]);after(ms+60,()=>o.el.remove())}

// ---- your knockout: a medal slams down, the name comes out from behind it
const BURST=(()=>{let d='';for(let i=0;i<28;i++){const r=i%2?39:48,a=i*Math.PI/14;d+=(i?'L':'M')+(50+r*Math.cos(a)).toFixed(1)+' '+(50+r*Math.sin(a)).toFixed(1)}return d+'z'})();
const MEDAL=`<svg viewBox="0 0 100 100"><g stroke-linejoin="round"><path d="${BURST}" transform="translate(0 7)" fill="#8f2416" stroke="#1d2129" stroke-width="9"/><path d="${BURST}" fill="#ef4b3f" stroke="#1d2129" stroke-width="9"/><path d="${BURST}" fill="#ef4b3f" stroke="#ff8d7c" stroke-width="2.500"/><circle cx="50" cy="50" r="31" fill="#c9372b"/><circle cx="50" cy="51.500" r="31" fill="none" stroke="#ff9d8d" stroke-width="2"/></g></svg>`;
function stamp(e,n){const c=cause(e),v=e.v;let verbs=VERB[c[2]]||VERB.any,verb=pick(verbs);if(verb===M.lastV)verb=verbs[(verbs.indexOf(verb)+1)%verbs.length];M.lastV=verb;
 E.ko.replaceChildren();drop(M.koT);const medal=h('div.bn-medal',{html:MEDAL},toy('KO','#fff1d6')),name=toy(v.name,v.team),pic=picture(c);
 const held=c[0]&&c[0]===e.a?.weapon?.def?.id;                       // the gun in your hands needs no caption
 const how=held?'':c[0]?'with '+gun(WEAPONS[c[0]].name):c[2]==='melee'?'with a knife':c[2]==='fall'?'off the map':'',who=h('div.bn-who',h('em',verb),name,how&&h('em',how)),row=h('div.bn-row',medal,who,!held&&pic);
 if(n>=2){const k=Math.min(n,8),st=toy(STREAK[k]+(n>8?' x'+n:'')+'!',HUE[k],'st');st.style.setProperty('--sz',2.7+.28*k+'em');E.ko.append(st);letters(st,20,260,2.6)}
 E.ko.append(row);slam(medal,210,2.9);an(who,[{transform:'translateX(-3em) scaleX(.5)',opacity:0},{transform:'translateX(.35em) scaleX(1.05)',opacity:1,offset:.6},{transform:'none',opacity:1}],{duration:230,delay:70});
 an(pic,[{transform:'translateX(-4em) rotate(-60deg) scale(.3)',opacity:0},{transform:'rotate(12deg) scale(1.2)',opacity:1,offset:.6},{transform:'none',opacity:1}],{duration:280,delay:110});
 const all=[...E.ko.children];M.koT=after(n>=2?1750:1400,()=>all.forEach(x=>gone(x,160)))}
function gotMe(e){const a=e.a&&e.a!==e.v?e.a:null,c=cause(e),g=E.got;let t,s;
 if(a){t=[h('i',a.name),' got you'];s=c[0]?'with '+gun(WEAPONS[c[0]].name)+(e.head?', right in the face':''):c[2]==='melee'?'with a knife. Rude':WAY[c[2]]||'somehow'}
 else if(c[2]==='fall'){t=['You fell off'];s='The floor was right there'}else{t=['You got yourself'];s='Nobody else to blame'}
 g.style.setProperty('--c',hex(a?a.team:0xffb52e));g.classList.remove('low');g.replaceChildren(picture(c),h('span',h('b',t),h('em',s)));g.hidden=false;
 an(g,[{scale:'1.5',opacity:0},{scale:'.94 1.04',opacity:1,offset:.6},{scale:'1',opacity:1}],220);drop(M.gotT);M.gotT=after(3400,ungot)}
function ungot(){drop(M.gotT);if(E.got.hidden)return;an(E.got,[{opacity:1},{opacity:0}],140).onfinish=()=>{E.got.hidden=true}}

// ---- the feed: six rows, reused for ever
const LIFE=5.5,rowsMax=()=>innerHeight<480?3:6;
function feed(e,n){const a=e.a&&e.a!==e.v?e.a:null,v=e.v,c=cause(e);let r=E.rows.find(x=>x.t<=0)||M.feed[M.feed.length-1];const i=M.feed.indexOf(r);if(i>=0)M.feed.splice(i,1);
 r.t=LIFE;r.a=a;r.A.hidden=!a;if(a){r.A.textContent=a.isMe?'You':a.name;r.A.style.setProperty('--c',hex(a.team))}r.V.textContent=v.isMe?'You':v.name;r.V.style.setProperty('--c',hex(v.team));
 r.el.classList.toggle('me',!!(a?.isMe||v.isMe));r.pic.hidden=!c[0];r.ico.hidden=!!c[0];if(c[0])photo(r.pic,c[0]);else r.ico.innerHTML=iconSVG(c[1],{color:true,outline:true});r.head.hidden=!e.head;r.n.hidden=n<2;r.n.textContent='x'+n;
 r.el.hidden=false;r.el.style.opacity=1;M.feed.unshift(r);M.feed.forEach((x,k)=>{x.el.style.transform=`translateY(${k*2.75}em)`;if(k>=rowsMax()&&x.t>.25)x.t=.25});
 an(r.el,[{translate:'110% 0',scale:'1.1 .9'},{translate:'-3% 0',scale:'.97 1.05',offset:.65},{translate:'0 0',scale:'1'}],{duration:260,fill:'none'})}
function mark(a,n){const r=M.feed[0];if(r&&r.a===a&&r.t>LIFE-.05){r.n.hidden=false;r.n.textContent='x'+n;return true}}

// ---- wiring
function clear(){if(!E)return;for(const t of timers)clearTimeout(t);timers.clear();M.q.length=0;M.now=null;M.led=null;M.chain.clear();E.top.replaceChildren();E.ko.replaceChildren();E.got.hidden=true;for(const o of[...E.mid.querySelectorAll('.bt,.bn-pill')])o.remove();E.goal=null;for(const r of E.rows){r.t=0;r.el.hidden=true}M.feed.length=0}
export function init(root){if(E)return;document.head.append(h('style',CSS));E={};
 E.rows=Array.from({length:7},()=>{const r={t:0,a:null,A:h('span'),V:h('span'),pic:h('canvas'),ico:h('div'),head:h('div',icon('target',{color:true,outline:true})),n:h('u')};r.pic.width=r.pic.height=112;r.el=h('div.bn-fr',{hidden:true},r.A,r.n,r.pic,r.ico,r.head,r.V);return r});
 root.append(E.el=h('div.bn',{'aria-live':'polite'},E.feed=h('div.bn-feed',E.rows.map(r=>r.el)),E.ko=h('div.bn-ko'),E.top=h('div.bn-top'),E.mid=h('div.bn-mid',E.ring=h('div.bn-ring'))),E.got=h('div.bn-got',{hidden:true,style:{position:'absolute',pointerEvents:'none'}}));
 bus.on('countdown',e=>count(e.n));
 bus.on('streak',e=>{M.chain.set(e.a,{n:e.n,at:performance.now()});if(mark(e.a,e.n)&&e.a.isMe&&M.lastKo)stamp(M.lastKo,e.n)});   // may arrive before or after its knockout
 bus.on('ko',e=>{if(!e?.v)return;const ch=M.chain.get(e.a),n=ch&&performance.now()-ch.at<40?ch.n:1;if(e.v.isMe&&G.mode==='practice')return;feed(e,n);
  if(e.v.isMe){E.ko.replaceChildren();gotMe(e)}else if(e.a?.isMe){M.lastKo=e;stamp(e,n)}});
 bus.on('matchpoint',e=>news({big:1,text:'MATCH POINT',color:e.a.team,sub:e.a.isMe?'One more and you win':`${e.a.name} needs one more. Stop that toy!`,time:2.3}));
 bus.on('lead',e=>{const was=M.led;M.led=e.a;if(e.a.isMe)news({big:1,text:'YOU LEAD',color:e.a.team,time:1.5});else news({text:`${e.a.name} took the lead`,sub:was?.isMe?'From you. Take it back':'',color:e.a.team})});
 bus.on('notice',e=>e?.text&&news({...e,big:0}));
 bus.on('finalko',e=>{clear();if(e?.a)news({big:1,text:e.a.isMe?'YOU WIN!':e.a.name.toUpperCase()+' WINS',color:e.a.team,time:0})});
 bus.on('draft',()=>E.got.classList.add('low'));bus.on('drafted',e=>{if(!e?.a||e.a.isMe)ungot()});bus.on('spawn',e=>{if(e.a?.isMe){ungot();if(!e.podium)E.ko.replaceChildren()}});
 bus.on('pause',e=>{E.el.style.visibility=E.got.style.visibility=e?.on?'hidden':''});for(const n of['menu','matchend','levelready'])bus.on(n,clear)}
export function update(dt){if(!E)return;
 for(let i=M.feed.length-1;i>=0;i--){const r=M.feed[i];if((r.t-=dt)<=0){r.el.hidden=true;M.feed.splice(i,1)}else if(r.t<.25)r.el.style.opacity=0}
 if(waiting.size)for(const[cv,id]of waiting)if(SRC[id].classList.contains('ready')||!cv.isConnected&&cv!==LH){if(cv.isConnected)photo(cv,id);else waiting.delete(cv)}}

// ---------------------------------------------------------------- loading
let L=null,LH=null,watch=0;
const STEP=[[0,'Building the arena'],[.5,'Sweeping up the last party'],[.65,'Teaching the bots to walk'],[.8,'Polishing the sun'],[.9,'Handing out the guns'],[1,'Go go go']];
function joke(){const seen=load('jokes',[]);let left=JOKES.map((_,i)=>i).filter(i=>!seen.includes(i));if(!left.length){left=JOKES.map((_,i)=>i);seen.length=0}const i=pick(left);save('jokes',[...seen,i]);return JOKES[i]}
/** loading(0..1, map name, mode name): the first call shows the screen, later calls only move the bar. */
export function loading(p=0,map,mode){if(!L||L.leaving){L?.el.remove();clear();const ids=Object.keys(WEAPONS),ok=ids.filter(i=>src(i).classList.contains('ready')),id=pick(ok.length?ok:ids);
  const hero=h('canvas');hero.width=hero.height=512;L={fill:h('i'),step:h('em')};LH=hero;if(id){const s=weaponImage(id,384);const put=()=>s.classList.contains('ready')?(hero.getContext('2d').drawImage(s,0,0,512,512),1):0;if(!put()){const t=setInterval(()=>{if(put()||LH!==hero)clearInterval(t)},60)}}
  const name=map||'Slop Party',rounds=/round/i.test(mode||''),title=toy(name,'#fff1d6');title.style.setProperty('--sz',Math.min(6,46/Math.max(6,name.length))+'rem');
  L.el=h('div.bl',h('div.bl-rays'),h('div.bl-in',h('div.bl-hero',h('div.bl-disc'),hero),h('div.bl-txt',mode&&h('div.bn-pill.bl-mode',icon(rounds?'trophy':'target'),mode),h('div',title),h('div.bl-joke',joke()))),h('div.bl-foot',L.step,h('div.bl-tube',h('div',L.fill))));
  E.el.parentNode.append(L.el);an(L.el.querySelector('.bl-hero'),[{transform:'scale(.7) rotate(-8deg)'},{transform:'scale(1.06) rotate(2deg)',offset:.6},{transform:'none'}],340);
  clearInterval(watch);watch=setInterval(()=>{if(G.phase==='menu')loaded()},300)}                                  // a match that failed to start goes back to the menu: never leave the lid on
 p=clamp(p,0,1);L.fill.style.transform=`translateX(${(p-1)*100}%)`;let s='';for(const[t,x]of STEP)if(p>=t)s=x;L.step.textContent=s}
/** Lifts the lid off the toy box. */
export function loaded(){clearInterval(watch);const l=L;if(!l||l.leaving)return;l.leaving=1;l.el.style.pointerEvents='none';an(l.el,[{transform:'none'},{transform:'translateY(1.2%) scale(1,.985)',offset:.22,easing:'cubic-bezier(.5,0,.8,.4)'},{transform:'translateY(-104%)'}],{duration:460,easing:'ease-out'}).onfinish=()=>{l.el.remove();if(L===l)L=LH=null}}

// ---------------------------------------------------------------- view.html?kind=ui&file=banners&state=ko|streak|got|count|fight|point|lead|notice|feed|win|loading
export async function preview(state='ko'){hold=1;const T=[0xef4b3f,0x2f8bff,0xffc629,0x3fb950,0x9a5bd6],mk=(name,i,isMe)=>({name,team:T[i],isMe:!!isMe}),me=mk('You',0,1),A=['Bruno','Mochi','Dumpling','Admiral'].map((n,i)=>mk(n,(i+1)%5));
 G.phase='play';G.mode='rounds';G.match={target:10};G.me=me;const ids=Object.keys(WEAPONS),d=i=>WEAPONS[ids[i%ids.length]];for(const i of ids)src(i);await new Promise(r=>setTimeout(r,2500));
 const ko=(a,v,i,o={})=>bus.emit('ko',{a,v,def:d(i),kind:'bullet',...o});let last=performance.now();const loop=t=>{update(0);last=t;requestAnimationFrame(loop)};requestAnimationFrame(loop);
 const freeze=(ms)=>setTimeout(()=>document.getAnimations().forEach(x=>x.pause()),ms);
 ko(A[0],A[1],1,{head:true});ko(null,A[2],0,{fall:true,kind:'fall'});ko(A[3],A[0],2,{melee:true,kind:'melee'});
 if(state==='ko')ko(me,A[1],0);if(state==='streak'){bus.emit('streak',{a:me,n:4});ko(me,A[2],3);bus.emit('lead',{a:me})}if(state==='got'){ko(A[1],me,1,{head:true})}
 if(state==='count')count(3);if(state==='fight'){count(0);freeze(360)}if(state==='point')bus.emit('matchpoint',{a:A[1]});if(state==='notice'){ko(me,A[3],2,{melee:true,kind:'melee'});bus.emit('notice',{text:'Payback!',sub:'Mochi had it coming',color:T[0]})}
 if(state==='win')bus.emit('finalko',{a:A[2],v:me});if(state==='loading')loading(.65,'Castle','Rounds')}
