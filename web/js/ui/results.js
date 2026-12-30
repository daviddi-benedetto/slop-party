// End of a match: winner ribbon, score table, silly award rosettes, the cards you collected, Rematch and Menu. The middle stays open for the 3D podium.
// Several people at one screen: a plate each along the bottom, everybody votes for the rematch (A), leaving takes two presses of B.
// Also here: the live standings in the empty quarter when three (or five) people play (#seats .spare).
// The room answers: click the open middle for a confetti cannon, click a toy in the table to cheer for it in its own colour.
import {bus,rand,clamp} from '../util.js';import {G} from '../game/state.js';import {seats,seatOf,grid,join,layout as layViews} from '../game/seats.js';import {WEAPONS} from '../weapons/index.js';
import {h,hex,icon,button,panel,cardFrame,focusable,focusScope,replay,keycap} from './kit.js';
const soft=p=>import(p).catch(e=>(console.warn('results: '+p,e.message),{}));
const LOCK=1000;                                                     // ms: the click that was still a shot must not skip the party
let hud={},stats={},pics={},root,el=null,scope=null,timers=[],counts=[],age=0,open=false,left=false;
const mix=(c,t,k)=>{const n=typeof c==='number'?c:parseInt(c.slice(1),16);return'#'+[16,8,0].map(s=>Math.round(((n>>s)&255)*(1-k)+t*k).toString(16).padStart(2,'0')).join('')};
const later=(ms,f)=>timers.push(setTimeout(f,ms)),ui=(name,o)=>bus.emit('ui',{name,...o});

// ---------------------------------------------------------------- looks
const SCALLOP=(()=>{let d='';const n=14;for(let i=0;i<=n;i++){const a=i*2*Math.PI/n,x=(50+42*Math.cos(a)).toFixed(1),y=(50+42*Math.sin(a)).toFixed(1);d+=i?`A9.6 9.6 0 0 1 ${x} ${y}`:`M${x} ${y}`}return d+'z'})();
const CSS=`
.rs{position:absolute;inset:0;overflow:hidden;pointer-events:auto;z-index:30;background:radial-gradient(ellipse 45% 64% at 50% 54%,transparent 42%,#7dbdf08c 92%,#4f9fe0d9 140%);cursor:default;user-select:none;-webkit-user-select:none}
.rs canvas.rs-conf{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.rs-face{position:relative;display:block;border-radius:50%;padding:.17em .12em .07em;background:radial-gradient(circle at 34% 22%,#fff8,transparent 46%),var(--t);box-shadow:inset 0 -.14em .16em rgba(0,0,0,.28),0 0 0 .1em var(--td);flex:none}
/* ribbon */
.rs-top{position:absolute;left:0;right:0;top:var(--my,5vh);display:flex;flex-direction:column;align-items:center;pointer-events:none}
.rs-rib{position:relative;display:flex;align-items:center;gap:.8rem;height:3.5rem;padding:0 1.7rem 0 .8rem;border-radius:1.1rem;background:linear-gradient(var(--tl),var(--t) 36%,var(--t) 70%,var(--tm));box-shadow:inset 0 .2rem 0 rgba(255,255,255,.55),inset 0 -.24rem .1rem rgba(0,0,0,.18),0 .55rem 0 var(--td),0 .68rem 0 rgba(14,34,64,.45),0 1.5rem 2rem rgba(14,34,64,.4);animation:rs-slam .5s cubic-bezier(.3,1.5,.5,1) backwards}
.rs-rib:before{content:"";position:absolute;inset:.36rem;border-radius:.85rem;border:.1rem dashed rgba(255,255,255,.55);pointer-events:none}
.rs-tail{position:absolute;top:.95rem;width:4.2rem;height:3.1rem;z-index:-1;background:linear-gradient(var(--tm),var(--td));animation:rs-tail .4s .3s var(--pop) backwards}
.rs-tail.l{right:calc(100% - 2.6rem);clip-path:polygon(0 0,100% 0,100% 100%,0 100%,24% 50%);transform-origin:100% 50%}.rs-tail.r{left:calc(100% - 2.6rem);clip-path:polygon(0 0,100% 0,76% 50%,100% 100%,0 100%);transform-origin:0 50%}
.rs-win{position:relative;font-size:4.4rem;width:1em;margin:-.6rem 0 -.55rem -.3rem;animation:rs-hop 1.1s .7s ease-in-out infinite}
.rs-win .rs-face{padding:.12em .09em .05em;box-shadow:inset 0 -.06em .08em rgba(0,0,0,.25),0 0 0 .05em #fff1d6,0 .09em 0 .045em #cfa86c,0 .16em .14em rgba(14,34,64,.4);background:radial-gradient(circle at 34% 22%,#fff8,transparent 46%),var(--tm)}
.rs-crown{position:absolute;left:50%;top:-.25em;width:.5em;translate:-50% 0;rotate:-9deg;filter:drop-shadow(0 .03em 0 #9a640c) drop-shadow(0 .05em .03em rgba(0,0,0,.4));animation:rs-crown .45s .55s var(--pop) backwards}.rs-crown .sp-ico{display:block;width:100%;height:100%}
.rs-title{display:flex;font:400 2.35rem/1 var(--num);color:#fffaf0;text-shadow:var(--edge),0 .2em .12em rgba(14,34,64,.45);white-space:pre;letter-spacing:.02em}
.rs-title span{display:block;animation:rs-let .38s var(--pop) backwards}

/* columns */
.rs-l,.rs-r{position:absolute;top:calc(var(--my,5vh) + 4.6rem);bottom:var(--my,5vh);display:flex;flex-direction:column;justify-content:center;pointer-events:none}.rs-l>*,.rs-r>*{pointer-events:auto}
.rs-l{left:var(--mx,5vw);width:24rem}.rs-r{right:var(--mx,5vw);width:21.5rem;gap:1.2rem}.rs.many .rs-l,.rs.many .rs-r{bottom:calc(var(--my,5vh) + 5.6rem)}
.rs .sp-panel{padding:2rem 1.05rem 1.6rem;animation:sp-in .4s .28s var(--pop) backwards}.rs .rs-r .sp-panel{animation-delay:.5s;padding-top:2.3rem}.rs .sp-panel-body{gap:.34rem}
.rs-tr{position:relative;display:grid;grid-template-columns:1.7rem 2.1rem 1fr 3.3rem 2.4rem 2.1rem;align-items:center;gap:.45rem;height:2.5rem;padding:0 .5rem 0 .4rem;border-radius:.95rem;background:#f6e2bb;box-shadow:inset 0 .13rem .15rem rgba(130,84,20,.24),0 .09rem 0 #fffdf6;cursor:pointer;animation:rs-row .36s var(--pop) backwards;transition:transform .14s var(--pop)}
.rs-tr:hover{transform:translateX(.35rem)}.rs-tr:active{transform:translateX(.35rem) scale(.98,.94);transition-duration:.03s}
.rs-tr.me{background:linear-gradient(#fffdf6,#fff3d8);box-shadow:inset 0 .1rem 0 #fff,0 0 0 .17rem var(--amber),0 .32rem 0 .12rem var(--amber-side),0 .6rem .6rem rgba(14,34,64,.25);z-index:1}
.rs-tr.win{background:linear-gradient(var(--tl),var(--t) 45%,var(--tm));color:#fffaf0;height:2.95rem;box-shadow:inset 0 .12rem 0 rgba(255,255,255,.5),0 .26rem 0 var(--td),0 .5rem .5rem rgba(14,34,64,.25);margin-bottom:.2rem}.rs-tr.win.me{box-shadow:inset 0 .12rem 0 rgba(255,255,255,.5),0 0 0 .17rem var(--amber),0 .32rem 0 .12rem var(--amber-side)}
.rs-tr.win .rs-name,.rs-tr.win .rs-n{text-shadow:var(--edge)}
.rs-tr>.rs-face{font-size:2.05rem;width:1em}.rs-tr.win>.rs-face{background:radial-gradient(circle at 34% 22%,#fff8,transparent 46%),var(--tm)}
.rs-pos{display:grid;place-items:center;width:1.6rem;height:1.6rem;border-radius:50%;font:400 .95rem/1 var(--num);color:#93744a}
.rs-pos.m{color:#5a3a06;text-shadow:0 .06em 0 #fff8;background:radial-gradient(circle at 35% 25%,#fff9,transparent 50%),var(--m);box-shadow:inset 0 0 0 .16rem #ffffff55,0 .16rem 0 var(--md)}
.rs-name{font:400 1.1rem/1.1 var(--num);white-space:nowrap;overflow:visible}
.rs-gun{height:2.4rem;display:grid;place-items:center;justify-self:center;width:3.3rem;color:#b98d4c;font-size:1.3rem}.rs-gun canvas{width:3rem;height:3rem;margin:-.4rem 0}.rs-tr.win .rs-gun{color:#fff8}
.rs-n{font:400 1.3rem/1 var(--num);text-align:center}.rs-n.d{font-size:1.05rem;color:#8d7654}.rs-tr.win .rs-n.d{color:#fff1d6}
.rs-hd{display:grid;grid-template-columns:1fr 3.3rem 2.4rem 2.1rem;gap:.45rem;padding:0 .5rem;margin:-1.05rem 0 .1rem;font-weight:600;font-size:.82rem;color:#8d7654;text-align:center;line-height:1;white-space:nowrap}.rs-hd i{font-style:normal}
/* awards */
.rs-aw{position:relative;display:grid;grid-template-columns:3.3rem 1fr;gap:.7rem;align-items:center;min-height:3.9rem;padding:.35rem .8rem .35rem .4rem;border-radius:1.05rem;background:#f6e2bb;box-shadow:inset 0 .13rem .15rem rgba(130,84,20,.24),0 .09rem 0 #fffdf6;cursor:pointer;animation:sp-in .3s var(--pop) backwards}
.rs-aw.me{background:linear-gradient(#fffdf6,#fff3d8);box-shadow:inset 0 .1rem 0 #fff,0 0 0 .17rem var(--amber),0 .3rem 0 .12rem var(--amber-side)}
.rs-ros{position:relative;width:3.45rem;height:3.45rem;animation:rs-ros .5s var(--pop) backwards;animation-delay:inherit;transition:rotate .25s var(--pop)}.rs-aw:hover .rs-ros{rotate:-12deg}
.rs-ros>svg.b{position:absolute;inset:0;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 .16rem .1rem rgba(14,34,64,.4))}
.rs-ros .rs-face{position:absolute;left:50%;top:44%;translate:-50% -50%;font-size:2.05rem;width:1em;background:radial-gradient(circle at 34% 22%,#fff,transparent 46%),#f6dfb2;box-shadow:0 0 0 .05em #fff8,inset 0 .06em .08em rgba(90,50,0,.35)}
.rs-aw b{display:block;font:400 1.1rem/1.1 var(--num)}.rs-aw p{margin:.12rem 0 0;font-size:.88rem;line-height:1.16;color:#5d5344;text-wrap:balance}
.rs-who{display:inline-block;margin-left:.45rem;padding:.12rem .5rem .16rem;border-radius:.6rem;vertical-align:.12em;font:600 .8rem/1.1 var(--font);color:#fff;background:linear-gradient(var(--t),var(--tm));box-shadow:inset 0 .06rem 0 #fff6,0 .1rem 0 var(--td);text-shadow:0 .06em .05em rgba(0,0,0,.55)}
.rs-btns{display:flex;gap:.8rem;animation:sp-in .35s ${LOCK-180}ms var(--pop) backwards}.rs-btns.lock{pointer-events:none}.rs-btns .sp-btn:first-child{flex:none}.rs-btns .sp-btn:last-child{flex:1}.rs-btns .sp-cap{font-size:1.25rem!important;min-height:2.9rem!important;padding:.3rem .95rem!important}.rs-btns .sp-key{font-size:.85rem}
/* one plate per person at this screen */
.rs-tag{display:inline-block;margin-right:.4rem;padding:.1rem .38rem .14rem;border-radius:.45rem;vertical-align:.1em;font:400 .8rem/1.1 var(--num);color:#fff;background:linear-gradient(var(--t),var(--tm));box-shadow:0 .08rem 0 var(--td);text-shadow:0 .06em .05em rgba(0,0,0,.5)}.rs-tr.win .rs-tag{background:var(--td)}
.rs.many .rs-tr.me{box-shadow:inset 0 .1rem 0 #fff,0 0 0 .14rem var(--t),0 .26rem 0 .1rem var(--td)}.rs.many .rs-aw.me{box-shadow:inset 0 .1rem 0 #fff,0 0 0 .14rem var(--t),0 .26rem 0 .1rem var(--td)}
.rs-ps{position:absolute;left:var(--mx,5vw);right:var(--mx,5vw);bottom:var(--my,5vh);display:flex;justify-content:center;gap:.9rem;pointer-events:none}
.rs-p{position:relative;flex:1 1 0;max-width:19rem;min-width:0;height:4.5rem;display:grid;grid-template-columns:2.9rem 1fr auto;align-items:center;gap:.6rem;padding:.3rem .8rem .4rem .6rem;border-radius:1.05rem;pointer-events:auto;cursor:pointer;background:linear-gradient(var(--cream-hi),var(--cream) 45%);box-shadow:inset 0 .12rem 0 #fff,0 .3rem 0 var(--td),0 .8rem 1.2rem rgba(14,34,64,.3);animation:rs-up .4s var(--pop) backwards;transition:translate .2s var(--pop)}
.rs-p:before{content:"";position:absolute;left:0;right:0;bottom:0;height:.34rem;border-radius:0 0 1.05rem 1.05rem;background:var(--t)}
.rs-p>.rs-face{font-size:2.8rem;width:1em}.rs-p b{display:block;font:400 1.1rem/1.15 var(--num);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rs-mini{display:flex;height:1.75rem;margin-top:.1rem;font:600 .82rem/1.75rem var(--font);color:#6a6152;white-space:nowrap;overflow:hidden}.rs-mini canvas{width:1.75rem;height:1.75rem;margin-right:-.15rem;flex:none}.rs-mini i{font-style:normal;margin-left:.4rem}
.rs-go{display:grid;justify-items:center;gap:.12rem;min-width:3.4rem;text-align:center;font:600 .8rem/1.05 var(--font);color:#6a6152}.rs-go .sp-key{font-size:.95rem}.rs-go .sp-ico{font-size:1.5rem}
.rs-p.in{translate:0 -.5rem;background:linear-gradient(var(--tl),var(--t) 45%,var(--tm))}.rs-p.in b,.rs-p.in .rs-go,.rs-p.in .rs-mini{color:#fffaf0;text-shadow:0 .08em .06em rgba(0,0,0,.45)}.rs-p.in .rs-tag{background:var(--td)}.rs-p.ask .rs-go{color:#c03a2b}
@keyframes rs-up{from{transform:translateY(8rem);opacity:0}}
@media(max-width:1000px),(max-aspect-ratio:3/2){.rs-ps.n5,.rs-ps.n6{flex-wrap:wrap}}.rs-ps.n5 .rs-mini,.rs-ps.n6 .rs-mini{font-size:.76rem}.rs-ps.n5 .rs-go,.rs-ps.n6 .rs-go{min-width:2.6rem;font-size:.74rem}
/* the empty quarter: standings among the clouds */
.spare{position:absolute;overflow:hidden;pointer-events:none;background:radial-gradient(38% 20% at 12% 106%,#fff 58%,#fff0),radial-gradient(30% 14% at 36% 106%,#fff 55%,#fff0),radial-gradient(42% 15% at 64% 107%,#f3f9fe 55%,#fff0),radial-gradient(34% 24% at 94% 106%,#fff 58%,#fff0),radial-gradient(26% 9% at 84% 13%,#ffffffb8,#fff0),radial-gradient(20% 7% at 96% 18%,#ffffff90,#fff0),radial-gradient(22% 7% at 9% 25%,#ffffff80,#fff0),linear-gradient(#4f9fe0,#86c1f0 55%,#c9e7fb)}
.spr{position:absolute;left:50%;top:50%;width:25em;translate:-50% -50%}.spr-h{display:flex;justify-content:space-between;padding:0 .9em .5em .7em;font:600 1.05em/1.2 var(--font);color:#fff;text-shadow:0 .08em .2em #1c4a7c99}.spr-l{position:relative}
.spr-r{position:absolute;left:0;right:0;top:0;height:2.5em;display:grid;grid-template-columns:1.3em 2.1em 1fr 1.4em 1.9em;align-items:center;gap:.5em;padding:0 .9em 0 .7em;border-radius:.85em;background:#2f74b470;color:#fff;transition:transform .5s cubic-bezier(.3,1.3,.5,1),opacity .3s}
.spr-r.p{background:linear-gradient(#fffaf0,#fff1d6);color:#2e333d;box-shadow:inset 0 .08em 0 #fff,inset .32em 0 0 var(--t),0 .16em 0 #2f74b466}
.spr-r>i{font:400 1em/1 var(--num);font-style:normal;text-align:center;opacity:.75}.spr-r .rs-face{font-size:2em;width:1em}.spr-r b{font:400 1.12em/1.1 var(--num);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.spr-r:not(.p) b,.spr-r:not(.p) u,.spr-r:not(.p) i{text-shadow:0 .06em .18em #1c4a7caa}
.spr-r u{font:400 1.45em/1 var(--num);text-decoration:none;text-align:right}.spr-r em{height:1.4em;color:#3b85de;opacity:0;transition:opacity .2s;font-size:.95em}.spr-r:not(.p) em{color:#fff}.spr-r.pick em{opacity:1}.spr-r.out .rs-face,.spr-r.out b{opacity:.5}
/* your cards */
.rs-cards{position:absolute;left:calc(var(--mx,5vw) + 25.5rem);right:calc(var(--mx,5vw) + 23rem);bottom:var(--my,5vh);display:flex;flex-direction:column;align-items:center;gap:.75rem;pointer-events:none;animation:sp-in .35s .85s var(--pop) backwards}
.rs-hand{display:flex;justify-content:center;max-width:100%;padding:0 .3rem;font-size:.66rem;pointer-events:auto}
.rs-hand>div{flex:0 1 9.8em;min-width:0;height:11.4em;animation:rs-deal .4s var(--pop) backwards}.rs-hand>div:last-child{flex:none;width:9em}.rs-hand>div:hover{z-index:4;position:relative}
.rs-tell{max-width:100%;text-align:center;line-height:1.15}.rs-tell b{font:400 1.1em/1 var(--num);color:var(--amber);margin-right:.4em}
.rs-hand .sp-card-count{right:auto;left:-.4em;z-index:2}
.rs-hand .sp-card{rotate:var(--a);translate:0 var(--y)}
@keyframes rs-slam{from{transform:translateY(-9rem) scale(1.25) rotate(-3deg);opacity:0}70%{opacity:1}}@keyframes rs-tail{from{transform:scaleX(0)}}@keyframes rs-hop{0%,55%,100%{transform:none}14%{transform:scale(1.07,.93)}30%{transform:translateY(-.09em) scale(.97,1.04) rotate(-4deg)}44%{transform:scale(1.05,.95)}}
@keyframes rs-crown{from{transform:translateY(-1.2em) rotate(40deg);opacity:0}}@keyframes rs-let{from{transform:translateY(-.8em) scale(1.5) rotate(12deg);opacity:0}}@keyframes rs-row{from{transform:translateX(-7rem);opacity:0}}@keyframes rs-ros{from{transform:scale(2.1) rotate(-70deg);opacity:0}}@keyframes rs-deal{from{transform:translateY(12em) rotate(24deg);opacity:0}}
.rs-pop{animation:rs-bump .26s var(--pop)!important}@keyframes rs-bump{40%{transform:scale(1.35)}}
@media(max-height:520px){.rs-hd span:nth-child(2){visibility:hidden}.rs-top{top:1.35rem}.rs-title.long{font-size:2.05rem}.rs-rib{height:3.7rem;border-radius:1.1rem;padding:0 1.6rem 0 1rem}.rs-rib:before{inset:.32rem;border-radius:.8rem}.rs-title{font-size:2.4rem}.rs-win{font-size:4.2rem;margin:-.45rem 0 -.4rem -.4rem}.rs-tail{top:1rem;height:3.2rem;width:4.4rem}
 .rs-l,.rs-r{top:1.6rem;bottom:.9rem}.rs-l{left:.9rem;width:19rem}.rs-r{right:.9rem;width:18rem;gap:1rem;top:1.6rem}.rs .sp-panel{padding:1.65rem .75rem 1.15rem}.rs .sp-panel-body{gap:.22rem}.rs .sp-plate{font-size:1.15rem;top:-.8rem}
 .rs-tr,.rs-tr.win{height:2.45rem;grid-template-columns:1.6rem 2rem 1fr 2.9rem 2.2rem 1.7rem;gap:.35rem}.rs-tr>.rs-face{font-size:2rem}.rs-pos{width:1.6rem;height:1.6rem;font-size:.95rem}.rs-name{font-size:1.1rem}.rs-gun{width:2.9rem;height:2.2rem}.rs-gun canvas{width:2.7rem;height:2.7rem}.rs-hd{grid-template-columns:1fr 4.4rem 2rem 1.9rem;gap:.2rem;margin-top:-.7rem;font-size:.78rem}.rs-n{font-size:1.3rem}.rs-n.d{font-size:1.05rem}
 .rs-aw{min-height:3.7rem;grid-template-columns:3.1rem 1fr;gap:.5rem;padding:.2rem .5rem .2rem .3rem}.rs-ros{width:3.2rem;height:3.2rem}.rs-ros .rs-face{font-size:1.9rem}.rs-aw b{font-size:1.02rem}.rs-who{font-size:.72rem;margin-left:.3rem;padding:.08rem .4rem .12rem}.rs-aw p{font-size:.86rem;line-height:1.1;margin-top:.1rem}
 .rs-btns .sp-key{display:none}.rs-btns .sp-cap{font-size:1.4rem!important;min-height:3rem!important;padding:.3rem .9rem!important}.rs-cards{left:20.4rem;right:19.4rem;bottom:.9rem}.rs-hand{font-size:.6rem}}
.touch .rs-btns .sp-key{display:none}
@media(prefers-reduced-motion:reduce){.rs *{animation-duration:.01s!important;animation-iteration-count:1!important}}`;

// ---------------------------------------------------------------- pieces
const tint=(e,c)=>{for(const[k,v]of[['--t',hex(c)],['--tl',mix(c,255,.36)],['--tm',mix(c,0,.16)],['--td',mix(c,0,.46)]])e.style.setProperty(k,v);return e};
const many=()=>seats.length>1,tagOf=a=>{const q=seatOf(a);return q&&many()?h('span.rs-tag','P'+(q.i+1)):null},nameOf=r=>{const q=seatOf(r.a||r);return q?(many()?(!r.name||r.name==='You'?'Player '+(q.i+1):r.name):'You'):r.name};
const badge=r=>h('span.rs-face',{html:hud.face?.(r.char,undefined,r.look||r.a?.look)||''});
const mood=(e,m)=>{e.classList.remove('mood-happy','mood-hurt');if(m)e.classList.add(m)};
function gunPic(id){const b=h('span.rs-gun');if(id&&WEAPONS[id]&&pics.weaponImage){b.title=WEAPONS[id].name;b.append(pics.weaponImage(id,128))}else b.append(icon('gun'));return b}
const MEDAL=[['#ffc53a','#a86a08'],['#d3dbe4','#7d8895'],['#e29a5c','#8c4d1c']];
function row(r,i,n,win){const w=r.a===win,m=MEDAL[r.rank-1],ko=h('span.rs-n','0'),wait=.42+(n-1-i)*.075+(w?.16:0);                      // last place first, the winner lands last
 const e=tint(h('div.rs-tr',{class:(w?'win ':'')+(r.isMe?'me ':'')+(w?'mood-happy':''),style:{animationDelay:wait+'s'},onclick:v=>cheerFor(e,r,v)},h('span.rs-pos'+(m?'.m':''),{style:m?{'--m':m[0],'--md':m[1]}:{}},String(r.rank)),badge(r),h('span.rs-name',tagOf(r.a),nameOf(r)),gunPic(r.fav||r.gun),ko,h('span.rs-n.d',String(r.deaths))),r.team);
 counts.push({e:ko,to:r.kos,at:wait+.2,shown:0,w});later(wait*1000+90,()=>ui('tick'));return e}
function award(w,i){const wait=.95+i*.24,c=hex(w.team);later(wait*1000+60,()=>ui('tick'));
 const e=tint(h('div.rs-aw',{class:w.isMe?'me':'',style:{animationDelay:wait+'s'},onclick:v=>cheerFor(e,w,v)},h('div.rs-ros.mood-happy',{html:`<svg class="b" viewBox="0 0 100 100"><path d="M30 62L18 104 34 97 44 108 52 70zM70 62L82 104 66 97 56 108 48 70z" fill="${mix(c,0,.32)}" stroke="${mix(c,0,.46)}" stroke-width="2" stroke-linejoin="round"/><g transform="translate(0 -6)"><path d="${SCALLOP}" fill="${mix(c,0,.4)}" transform="translate(0 4)"/><path d="${SCALLOP}" fill="${c}"/><path d="${SCALLOP}" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="2.4" transform="translate(4 4) scale(.92)"/><circle cx="50" cy="50" r="35" fill="#ffcf5c" stroke="#b57912" stroke-width="2.4"/></g></svg>`},badge(w)),h('div',h('b',w.title,h('span.rs-who',nameOf(w))),h('p',w.blurb))),w.team);return e}
/** Your build: each card once with its count, the gun you ended with first. */
function hand(me,tell){const n=new Map();for(const id of me.cards||[])n.set(id,(n.get(id)||0)+1);const list=[];
 const card=(o,desc)=>{const c=focusable(cardFrame(o),{sfx:'none',click:()=>replay(c,'rs-pop')});for(const n of['pointerenter','focus'])c.addEventListener(n,()=>tell(o.name,desc));return c};
 const g=WEAPONS[me.gun];if(g&&me.gun!=='PewPistol')list.push(card({name:g.name,tier:g.tier,mini:true,icon:'gun',art:pics.weaponImage?.(me.gun,192)},(g.desc||'').replace(/\n/g,' ')));
 const rank={epic:0,rare:1,common:2};for(const [id,count] of [...n].sort((a,b)=>(rank[stats.cardById?.(a[0])?.rarity]??3)-(rank[stats.cardById?.(b[0])?.rarity]??3))){const c=stats.cardById?.(id)||{name:id};list.push(card({name:c.name,rarity:c.rarity,icon:c.icon,count,mini:true,art:pics.cardImage?.(id,192)},(c.desc||'').replace(/\n(?=[+\-])/g,', ').replace(/\n/g,' ')))}
 const mid=(list.length-1)/2;return list.map((c,i)=>{const k=mid?(i-mid)/mid:0;c.style.setProperty('--a',(k*Math.min(7,list.length*1.4)).toFixed(1)+'deg');c.style.setProperty('--y',(k*k*.7).toFixed(2)+'em');return h('div',{style:{animationDelay:(1+i*.06)+'s'}},c)})}

// ---------------------------------------------------------------- show and hide
export function show(e){hide();const tab=e?.table||[];if(!tab.length)return;
 const win=e.winner||tab[0].a,wr=tab.find(r=>r.a===win)||tab[0],me=tab.find(r=>r.isMe),team=many(),mine=team?!!seatOf(win):wr===me,text=mine&&!team?'YOU WIN!':nameOf(wr).toUpperCase()+' WINS!';
 open=true;left=false;age=0;counts=[];hero=win;
 const go=again=>{if(left||!open||age*1000<LOCK*.9)return;left=true;const o=G.playOpts||G.match?.opts||{mode:G.mode};hide();again?bus.emit('play',o):bus.emit('menu')};
 votes=team?{go,at:0}:null;const press=(e,again)=>{if(!team)return go(again);const q=e?.seat||e?.detail?.seat||deskSeat();again?vote(q,'in'):vote(q,'ask')};
 const re=button({label:'Rematch',icon:'restart',kind:'primary',size:'lg',key:{kb:'R',pad:'A'},onClick:e=>press(e,true)}),menu=button({label:'Menu',kind:'dark',size:'lg',sfx:'back',key:{kb:'Esc',pad:'B'},onClick:e=>press(e,false)}),btns=h('div.rs-btns.lock',menu,re);if(votes)votes.b=re;
 const rib=tint(h('div.rs-rib',h('i.rs-tail.l'),h('i.rs-tail.r'),h('div.rs-win.mood-happy',badge(wr),h('span.rs-crown',icon('crown',{color:'#ffc53a',outline:true}))),h('div.rs-title'+(text.length>10?'.long':''),[...text].map((c,i)=>h('span',{style:{animationDelay:.22+i*.03+'s'}},c)))),wr.team);
 const aw=e.awards||[],label=h('span',''),say=(n,d)=>label.replaceChildren(...n?[h('b',n),d||'']:['What you built']),cards=me&&!team?hand(me,say):[];
 el=h('div.rs'+(team?'.many':''),{onpointerdown:v=>{if(v.target===el)pop(v.clientX,v.clientY,colors(wr.team),46)}},conf.c,
  h('div.rs-top',rib),
  h('div.rs-l',panel({title:'Final score',icon:'trophy',screws:false},h('div.rs-hd',h('span'),h('span',h('i','Best '),'gun'),h('span','KOs'),h('span','Out')),tab.map((r,i)=>row(r,i,tab.length,wr.a)))),
  h('div.rs-r',aw.length?panel({title:'Silly awards',icon:'star',screws:false},aw.map(award)):null,btns),
  team&&h('div.rs-ps.n'+seats.length,seats.map((q,i)=>plate(q,tab,i))),
  me&&!team&&h('div.rs-cards',h('div.sp-chip.rs-tell',cards.length?label:'No cards: you were never knocked out'),cards.length?h('div.rs-hand',{onpointerleave:()=>say()},cards):null));
 say();root.append(el);resize();
 scope=focusScope(el,{back:()=>go(false),key:v=>{if(age*1000<LOCK)return true;if(team)return teamKey(v);if(v.code==='KeyR'){if(!v.repeat){ui('confirm');go(true)}return true}}});
 later(LOCK,()=>{btns.classList.remove('lock');if(!team)scope?.focus(re)});
 later(260,()=>{const c=colors(wr.team);pop(W*.31,H*1.02,c,60,-1.25);pop(W*.69,H*1.02,c,60,-1.89)});later(1500,()=>{const c=colors(wr.team);pop(W*.5,H*.2,c,40)});rain={c:colors(wr.team),t:mine?14:7,n:0}}
// ---------------------------------------------------------------- several people: everybody has a say
let votes=null;const SOON=6;
/** The person with the keyboard and mouse. */
const deskSeat=()=>seats.find(q=>q.device?.kind==='kb'||q.device?.kind==='any')||seats[0];
function plate(q,tab,i){const row=tab.find(t=>t.a===q.actor)||{a:q.actor,name:q.name,char:q.actor?.char,team:q.team},ids=[...new Set(row.cards||[])],n=(row.cards||[]).length,kb=q===deskSeat()&&q.device?.kind!=='pad',go=h('div.rs-go'),max=seats.length>4?3:5;
 const e=tint(h('div.rs-p',{style:{animationDelay:.7+i*.07+'s'},onclick:v=>vote(v.seat||q,'in')},badge(row),h('div',h('b',tagOf(q.actor),nameOf(row)),h('div.rs-mini',ids.slice(-max).map(id=>pics.cardImage?.(id,96)),h('i',n?n===1?'1 card':n+' cards':'No cards'))),go),row.team);
 q._res={e,go,kb,in:false,ask:0,last:0,what:''};face(q);return e}
/** What the right end of a plate says. */
function face(q){const v=q._res;if(!v)return;v.e.classList.toggle('in',v.in);v.e.classList.toggle('ask',v.ask>0&&!v.in);const key=(k,p)=>keycap(v.kb?k:p);
 if(!v.kb)v.go.dataset.pad='1';v.go.replaceChildren(...(v.in?[icon('check'),h('span','Ready')]:v.ask>0?[padcap(v.kb,'Esc','B'),h('span','again: menu')]:[padcap(v.kb,'Enter','A'),h('span','Rematch')]))}
const padcap=(kb,k,p)=>{if(kb)return keycap(k);const c=keycap({pad:p}).firstChild;c.classList.remove('for-pad');return c};
/** 'in' = ready for the rematch; 'ask' = wants the menu: takes the ready back, or on the second press within 3 s really leaves. */
function vote(q,what){const v=q?._res;if(!votes||!v||age*1000<LOCK)return;const t=performance.now();if(v.what===what&&t-v.last<180)return;v.last=t;v.what=what;
 if(what==='in'){v.ask=0;if(!v.in){v.in=true;if(!votes.at)votes.at=age+SOON;ui('confirm',{seat:q});const b=v.e.getBoundingClientRect();pop(b.left+b.width/2,b.top,colors(q.actor?.team??q.team),18)}}
 else if(v.in){v.in=false;ui('back',{seat:q});if(!seats.some(s=>s._res?.in))votes.at=0}
 else if(v.ask>0)return votes.go(false);else{v.ask=3;ui('back',{seat:q})}
 face(q)}
/** Keys on the final screen: a pad's made-up keys say whose they are (e.seat), real ones belong to the desk. */
function teamKey(v){const q=v.seat||(v.isTrusted?deskSeat():null),c=v.code;if(q&&!v.repeat){if(c==='Enter'||c==='NumpadEnter'||c==='Space'||c==='KeyR')vote(q,'in');else if(c==='Escape')vote(q,'ask')}return true}
function poll(dt){const V=votes;let n=0;for(const q of seats){const v=q._res;if(!v)continue;if(q.auto&&V.at&&!v.in)vote(q,'in');if(q.device?.kind==='pad'&&q.tap){if(q.tap.has('a'))vote(q,'in');else if(q.tap.has('b'))vote(q,'ask');if(votes!==V)return}
  if(v.ask>0&&(v.ask-=dt)<=0)face(q);if(v.in)n++}
 const s=V.at?Math.max(0,Math.ceil(V.at-age)):0,all=n===seats.length;if(all&&V.at>age+.7)V.at=age+.7;const label=V.at?all?'Here we go':`Rematch in ${s}`:'Rematch';if(V.label!==label){V.label=label;V.b.set({label});if(V.at&&!all)ui('tick')}
 if(V.at&&age>=V.at)V.go(true)}
// ---------------------------------------------------------------- three or five people: the free part of the screen shows the race
let spare=null,rows=new Map(),beat=0;
/** Puts the board into the free cell of the grid, or takes it away. */
function board(){const n=seats.length,[c,r]=grid(n),host=document.getElementById('seats'),on=host&&n>1&&n<c*r&&G.match&&G.phase!=='menu';if(!on){if(spare)spare.hidden=true;return false}
 if(!spare){spare=h('div.spare',h('div.spr',h('div.spr-h',h('span'),h('span')),h('div.spr-l')))}if(spare.parentNode!==host)host.append(spare);spare.hidden=false;
 const W=innerWidth/c,H=innerHeight/r;spare.style.cssText=`left:${n%c/c*100}%;top:${(n/c|0)/r*100}%;width:${100/c}%;height:${100/r}%;font-size:${Math.min(H/30,W/28,20).toFixed(1)}px`;return true}
function standings(dt){if((beat-=dt)>0)return;beat=.2;if(!board())return;const m=G.match,L=G.actors.filter(a=>a.fun&&(G.mode!=='zombies'||a.isMe)).sort((p,q)=>q.kos-p.kos||p.deaths-q.deaths||p.id-q.id).slice(0,8),[t,c]=spare.querySelector('.spr-h').children,put=(e,v)=>{if(e._v!==v){e._v=v;e.textContent=v;return true}},list=spare.querySelector('.spr-l');
 const T=m.time|0;put(t,m.target>0?`First to ${m.target}`:'Knockouts');put(c,`${T/60|0}:${String(T%60).padStart(2,'0')}`);list.style.height=L.length*2.85-.35+'em';
 for(const [a,e] of rows)if(!L.includes(a)){e.remove();rows.delete(a)}
 L.forEach((a,i)=>{let e=rows.get(a);if(!e){e=tint(h('div.spr-r'+(seatOf(a)?'.p':''),h('i'),badge(a),h('b',nameOf(a)),h('em',icon('cards')),h('u')),a.team);rows.set(a,e);list.append(e)}
  const y=i*2.85+'em';if(e._y!==y){e._y=y;e.style.transform=`translateY(${y})`}put(e.firstChild,String(i+1));if(put(e.lastChild,String(a.kos))&&a.kos)replay(e.lastChild,'rs-pop');
  const out=!a.alive;if(e._o!==out){e._o=out;e.classList.toggle('out',out);mood(e,out?'mood-hurt':'')}const pk=!!(seatOf(a)?.draft||a._m?.hand);if(e._p!==pk){e._p=pk;e.classList.toggle('pick',pk)}})}
export function hide(){timers.forEach(clearTimeout);timers=[];votes=null;if(!el)return;open=false;lens(false);scope?.release();scope=null;el.remove();el=null;rain=null;for(const p of P)p.life=0}
function cheerFor(e,r,v){if(!open)return;const b=e.getBoundingClientRect();replay(e.querySelector('.rs-face'),'rs-pop');mood(e,'mood-happy');pop(v?.clientX||b.right,v?.clientY||b.top,colors(r.team),22);later(1100,()=>e.classList.contains('win')||mood(e))}

// ---------------------------------------------------------------- confetti: one canvas, a fixed pool of paper
const conf={c:document.createElement('canvas'),g:null},P=Array.from({length:230},()=>({life:0,x:0,y:0,vx:0,vy:0,r:0,vr:0,f:0,vf:0,s:0,k:0,a:'',b:''}));let W=1,H=1,pi=0,rain=null,dirty=false;conf.c.className='rs-conf';
const colors=c=>[[hex(c),mix(c,0,.28)],[mix(c,255,.35),hex(c)],[hex(c),mix(c,0,.28)],['#fff6e2','#e4cb9c'],['#ffb52e','#c27a0e']];
function resize(){W=conf.c.width=innerWidth;H=conf.c.height=innerHeight;conf.g=conf.c.getContext('2d')}
function piece(x,y,vx,vy,c){const p=P[pi=(pi+1)%P.length],q=c[Math.random()*c.length|0];p.life=rand(3.2,5);p.x=x;p.y=y;p.vx=vx;p.vy=vy;p.r=rand(6.28);p.vr=rand(-5,5);p.f=rand(6.28);p.vf=rand(5,13);p.s=H*rand(.009,.017);p.k=Math.random()*4|0;p.a=q[0];p.b=q[1]}
/** A cannon: n pieces from x,y; ang = direction (none = all around). */
function pop(x,y,c,n,ang){for(let i=0;i<n;i++){const a=ang==null?rand(6.28):ang+rand(-.34,.34),v=H*(ang==null?rand(.15,.85):rand(.9,2.3));piece(x,y,Math.cos(a)*v,Math.sin(a)*v-(ang==null?H*.35:0),c)}if(age>.4)ui('tick')}
function paper(dt){const g=conf.g;if(!g)return;if(rain&&rain.t>0){rain.t-=dt;rain.n+=dt*15;while(rain.n>1){rain.n--;piece(rand(W),-20,rand(-.05,.05)*H,H*.1,rain.c)}}
 let any=false;if(dirty)g.clearRect(0,0,W,H);
 for(const p of P){if(p.life<=0)continue;any=true;p.life-=dt;const d=Math.exp(-2.6*dt);p.vx*=d;p.vy=p.vy*d+H*.62*dt;p.x+=(p.vx+Math.sin(p.f*.5)*H*.05)*dt;p.y+=p.vy*dt;p.r+=p.vr*dt;p.f+=p.vf*dt;if(p.y>H+30){p.life=0;continue}
  const c=Math.cos(p.f),s=p.s,cr=Math.cos(p.r),sr=Math.sin(p.r);g.globalAlpha=clamp(p.life*2,0,1);g.setTransform(cr,sr,-sr*c,cr*c,p.x,p.y);g.fillStyle=c>0?p.a:p.b;if(p.k===0){g.beginPath();g.arc(0,0,s*.62,0,6.3);g.fill()}else g.fillRect(-s*.5,-s*(p.k===1?1.1:.6),s,s*(p.k===1?2.2:1.2))}
 g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;dirty=any}
/** The 3D picture under the panels: a little wider and lower for head room, and it tilts up after the winner's jumps so the face never hides behind the ribbon. */
let air=0,hero=null;
function lens(on,dt=0){const c=G.engine?.camera||G.camera;if(!c?.setViewOffset)return;if(on){const k=1.16,w=innerWidth,h=innerHeight,up=hero?.pos?clamp(hero.pos.y-(G.match?.podium?.pos?.y??hero.pos.y),0,4):0;air+=(up-air)*(1-Math.exp(-14*dt));c.setViewOffset(w,h,-w*(k-1)/2,-h*(.185+.215*air),w*k,h*k)}else{air=0;if(c.view?.enabled)c.clearViewOffset()}}
export function update(dt){if(!open){standings(dt);return}if(votes){poll(dt);if(!open)return}age+=dt;paper(dt);lens(true,dt);
 for(const c of counts){const v=Math.min(c.to,Math.floor(clamp((age-c.at)/.55,0,1)*c.to+.001));if(v!==c.shown){c.shown=v;c.e.textContent=v;if(v===c.to)replay(c.e,'rs-pop')}}}
export async function init(r){root=r;document.head.append(h('style',CSS));[hud,stats,pics]=await Promise.all([soft('./hud.js'),soft('../game/stats.js'),soft('./cardpics.js')]);
 bus.on('matchend',show);for(const n of['menu','play','levelready'])bus.on(n,()=>hide());bus.on('matchend',()=>{if(spare)spare.hidden=true});for(const n of['menu','play','seats'])bus.on(n,()=>{for(const e of rows.values())e.remove();rows.clear();beat=0;if(spare)spare.hidden=true});addEventListener('resize',()=>{beat=0;open&&resize()})}

/** view.html?kind=ui&file=results&state=me|lose|few|none|2..6 (people at this screen)|spare3|spare5 */
export async function preview(state){const np=/^(spare)?([2-6])$/.exec(state);const {makeActor}=await import('../game/state.js');if(!document.querySelector('.face'))document.head.append(h('style','.face{display:block;width:100%;height:100%}.face .eh,.face .ey{display:none}.mood-happy .eo{display:none}.mood-happy .ey{display:inline}'));
 const N=[['Bear','You',0xef4b3f],['Fox','Ziggy',0xff8a2b],['Frog','Gus',0x3fb950],['Duck','Admiral',0xffc629],['Panda','Dumpling',0x9a5bd6],['Cat','Mochi',0x2f8bff],['Bunny','Clover',0xff78b4],['Croc','Chomps',0x19bdb4]],guns=['RayGun','PumpShotgun','RocketLauncher','PewPistol','Longshot','BananaBlaster','Minigun','Vortex'];
 let L=N.map(([char,name,team],i)=>makeActor({char,name,team,isMe:np?i<+np[2]:!i}));if(np){const box=h('div',{id:'seats',style:{position:'absolute',inset:'0'}});root.prepend(box);for(let i=1;i<+np[2];i++)join({kind:'pad',pad:-1});seats[0].device={kind:'kb',pad:-1};layViews(box);seats.forEach((q,i)=>q.actor=L[i]);L=[L[1],L[5],L[0],L[2],L[3],L[4],...L.slice(6)]}if(state==='lose')L=[L[1],L[3],L[0],L[2],...L.slice(4)];if(state==='few')L=L.slice(0,3);
 const cards=(stats.CARDS||[]).map(c=>c.id),mine=state==='none'?[]:state==='few'?cards.slice(0,3):[0,3,3,9,14,14,14,20,26,31].map(i=>cards[i%cards.length]);
 const table=L.map((a,i)=>({a,id:a.id,name:a.name,char:a.char,team:a.team,isMe:a.isMe,rank:i+1,kos:[10,8,7,5,5,3,2,0][i],deaths:[4,6,5,7,6,8,9,10][i],cards:a.isMe?mine.slice(0,np?2+i:99):[],gun:a.isMe&&state!=='none'?'RayGun':'PewPistol',fav:guns[i]}));
 const w=(i,title,blurb)=>({title,blurb,a:L[i],name:L[i].name,char:L[i].char,team:L[i].team,isMe:L[i].isMe});G.me=L.find(a=>a.isMe);G.actors=L;if(np?.[1]){L.forEach((a,i)=>{a.fun={};a.kos=table[i].kos;a.deaths=table[i].deaths;a.alive=i!==2&&i!==5});L[2]._m={hand:['x']};G.match={target:10,time:272};G.phase='play';for(const q of seats){q.el.style.background='#8b98a8';q.el.style.outline='1px solid #333'}self.__res={L,update};update(.3);return}self.__res={vote,seats};
 const awards=[w(1,'Kaboom','6 explosive knockouts. Neighbours complained'),w(0,'Eagle eye','Knocked someone out from 41 m away'),w(2,'Own goal','Blew up their own bottom twice')];if(L[7])awards.push(w(7,'Here for the snacks','Zero knockouts, lovely company'));
 show({winner:L[0],table,awards,time:272});let t=performance.now();const f=n=>{update(Math.min(.05,(n-t)/1000));t=n;requestAnimationFrame(f)};requestAnimationFrame(f)}
