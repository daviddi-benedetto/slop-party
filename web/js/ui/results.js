// End of a match, in two steps. First the podium alone with the winner's name (SHOW s, any fresh press goes on). Then score table, silly award rosettes, record book, Rematch and Menu slide in at the sides, a third of the picture each:
// the middle third stays open for the 3D podium, with one line about how it went for you, the score between you and your rival of the last matches, and your cards at the feet.
// A press only counts when nothing was pressed for QUIET ms before it: whoever still hammers jump or fire does not skip the party (press()).
// Several people at one screen: a plate each along the bottom, everybody votes for the rematch (A), leaving takes two presses of B.
// A Zombies night has no winner: the big word is the round you reached, with your best for this map and this many people, what everybody did, and one silly title each.
// Also here: the live standings in the empty quarter when three (or five) people play (#seats .spare).
// The room answers: click the open middle for a confetti cannon, click a toy in the table to cheer for it in its own colour.
import {bus,rand,clamp,save,load} from '../util.js';import {G} from '../game/state.js';import {seats,seatOf,grid,join,layout as layViews} from '../game/seats.js';import {WEAPONS} from '../weapons/index.js';import {keep,favourite} from '../game/records.js';
import {h,hex,icon,button,panel,cardFrame,focusable,focusScope,replay,keycap} from './kit.js';
const soft=p=>import(p).catch(e=>(console.warn('results: '+p,e.message),{}));
const SHOW=2.5,DAWN=1.5,QUIET=300,CLICK=450;                          // s the podium has the screen alone after a match and after a night · ms without a press before one counts · ms before the new buttons can be pressed
let hud={},stats={},pics={},root,el=null,scope=null,timers=[],counts=[],age=0,open=false,left=false,next=null,inAt=0,fair=false,zoom=0;       // next = {at,f}: the second step, while it still waits
const mix=(c,t,k)=>{const n=typeof c==='number'?c:parseInt(c.slice(1),16);return'#'+[16,8,0].map(s=>Math.round(((n>>s)&255)*(1-k)+t*k).toString(16).padStart(2,'0')).join('')};
const later=(ms,f)=>timers.push(setTimeout(f,ms)),ui=(name,o)=>bus.emit('ui',{name,...o});

// ---------------------------------------------------------------- presses that count
const tapped=new Map(),calm=(q,held)=>{const t=performance.now(),ok=!held&&t-(tapped.get(q)??tapped.get('all')??-1e9)>QUIET;tapped.set(q,t);return ok},hush=()=>{tapped.clear();tapped.set('all',performance.now())};
/** Every press on this screen comes through here first (q = whose). True = a deliberate one. While the podium has the screen it brings the tables and is used up. */
function press(q=0,held=false){const ok=calm(q,held);if(next){if(ok&&age>.35)reveal();return fair=false}return fair=ok&&performance.now()-inAt>CLICK}
const ready=()=>open&&!next&&(fair||performance.now()-(tapped.get(0)??0)>QUIET);
function reveal(){const f=next?.f;next=null;inAt=performance.now();f?.()}

// ---------------------------------------------------------------- looks
const SCALLOP=(()=>{let d='';const n=14;for(let i=0;i<=n;i++){const a=i*2*Math.PI/n,x=(50+42*Math.cos(a)).toFixed(1),y=(50+42*Math.sin(a)).toFixed(1);d+=i?`A9.6 9.6 0 0 1 ${x} ${y}`:`M${x} ${y}`}return d+'z'})();
const CSS=`
.rs{position:absolute;inset:0;overflow:hidden;pointer-events:auto;z-index:30;cursor:default;user-select:none;-webkit-user-select:none}
.rs:before{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,#4f9fe0a6,#7dbdf070 24%,transparent 36%,transparent 64%,#7dbdf070 76%,#4f9fe0a6);opacity:0;transition:opacity .5s}.rs.in:before{opacity:1}
.rs canvas.rs-conf{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.rs-face{position:relative;display:block;border-radius:50%;padding:.17em .12em .07em;background:radial-gradient(circle at 34% 22%,#fff8,transparent 46%),var(--t);box-shadow:inset 0 -.14em .16em rgba(0,0,0,.28),0 0 0 .1em var(--td);flex:none}
/* ribbon */
.rs-top{position:absolute;left:0;right:0;top:var(--my,5vh);display:flex;flex-direction:column;align-items:center;pointer-events:none;transform-origin:50% 0;transition:translate .5s cubic-bezier(.3,1.2,.5,1),scale .5s cubic-bezier(.3,1.2,.5,1)}.rs:not(.in) .rs-top{translate:0 3.5vh;scale:1.38}
.rs-rib{position:relative;display:flex;align-items:center;gap:.9rem;min-height:4.5rem;padding:0 2rem 0 1rem;border-radius:1.3rem;background:linear-gradient(var(--tl),var(--t) 36%,var(--t) 70%,var(--tm));box-shadow:inset 0 .2rem 0 rgba(255,255,255,.55),inset 0 -.24rem .1rem rgba(0,0,0,.18),0 .55rem 0 var(--td),0 .68rem 0 rgba(14,34,64,.45),0 1.5rem 2rem rgba(14,34,64,.4);animation:rs-slam .5s cubic-bezier(.3,1.5,.5,1) backwards}
.rs-rib:before{content:"";position:absolute;inset:.4rem;border-radius:1rem;border:.12rem dashed rgba(255,255,255,.55);pointer-events:none}
.rs-tail{position:absolute;top:1.15rem;width:4.8rem;height:4rem;z-index:-1;background:linear-gradient(var(--tm),var(--td));animation:rs-tail .4s .3s var(--pop) backwards}
.rs-tail.l{right:calc(100% - 2.6rem);clip-path:polygon(0 0,100% 0,100% 100%,0 100%,24% 50%);transform-origin:100% 50%}.rs-tail.r{left:calc(100% - 2.6rem);clip-path:polygon(0 0,100% 0,76% 50%,100% 100%,0 100%);transform-origin:0 50%}
.rs-win{position:relative;font-size:5.8rem;width:1em;margin:-.8rem 0 -.7rem -.4rem;animation:rs-hop 1.1s .7s ease-in-out infinite}
.rs-win .rs-face{padding:.12em .09em .05em;box-shadow:inset 0 -.06em .08em rgba(0,0,0,.25),0 0 0 .05em #fff1d6,0 .09em 0 .045em #cfa86c,0 .16em .14em rgba(14,34,64,.4);background:radial-gradient(circle at 34% 22%,#fff8,transparent 46%),var(--tm)}
.rs-crown{position:absolute;left:50%;top:-.25em;width:.5em;translate:-50% 0;rotate:-9deg;filter:drop-shadow(0 .03em 0 #9a640c) drop-shadow(0 .05em .03em rgba(0,0,0,.4));animation:rs-crown .45s .55s var(--pop) backwards}.rs-crown .sp-ico{display:block;width:100%;height:100%}
.rs-title{display:flex;font:400 calc(var(--t5)*1.08)/1 var(--num);color:#fffaf0;text-shadow:var(--edge),0 .2em .12em rgba(14,34,64,.45);white-space:pre;letter-spacing:.02em}
.rs-title span{display:block;animation:rs-let .38s var(--pop) backwards}

/* columns */
/* --cw = the width of a side: never more than a third of the screen with its margin. Rows size their letters by it, so nothing is cut in a narrow window or with big text. */
.rs{--w:calc(.55 + .45*var(--text));--cw:min(calc(32rem*var(--w)),calc(33.3vw - var(--mx,5vw) - .4rem))}.rs-l,.rs-r{position:absolute;top:calc(var(--my,5vh) + 6rem);bottom:var(--my,5vh);width:var(--cw);display:flex;flex-direction:column;justify-content:center;pointer-events:none}.rs-l>*,.rs-r>*{pointer-events:auto}
.rs-l{left:var(--mx,5vw)}.rs-r{right:var(--mx,5vw);gap:1.1rem}.rs.many .rs-l,.rs.many .rs-r{bottom:calc(var(--my,5vh) + 7.2rem)}
.rs .sp-panel{padding:calc(var(--t4)*.62 + 1.05rem) .85rem 1.5rem;animation:rs-inl .5s cubic-bezier(.2,1.1,.4,1) backwards}.rs .rs-r .sp-panel{animation:rs-inr .5s .08s cubic-bezier(.2,1.1,.4,1) backwards;padding-top:calc(var(--t4)*.62 + 1.4rem)}.rs .sp-panel-body{gap:.34rem}
.rs-tr{position:relative;display:grid;grid-template-columns:var(--cols);align-items:center;gap:.3em;min-height:2.3em;padding:0 .3em;border-radius:1.05rem;font-size:min(var(--t3),calc(var(--cw)/18));background:#f6e2bb;box-shadow:inset 0 .13rem .15rem rgba(130,84,20,.24),0 .09rem 0 #fffdf6;cursor:pointer;animation:rs-row .36s var(--pop) backwards;transition:transform .14s var(--pop)}
.rs-tr:hover{transform:translateX(.35rem)}.rs-tr:active{transform:translateX(.35rem) scale(.98,.94);transition-duration:.03s}
.rs-tr.me{background:linear-gradient(#fffdf6,#fff3d8);box-shadow:inset 0 .1rem 0 #fff,0 0 0 .17rem var(--amber),0 .32rem 0 .12rem var(--amber-side),0 .6rem .6rem rgba(14,34,64,.25);z-index:1}
.rs-tr.win{background:linear-gradient(var(--tl),var(--t) 45%,var(--tm));color:#fffaf0;min-height:2.7em;box-shadow:inset 0 .12rem 0 rgba(255,255,255,.5),0 .26rem 0 var(--td),0 .5rem .5rem rgba(14,34,64,.25);margin-bottom:.2rem}.rs-tr.win.me{box-shadow:inset 0 .12rem 0 rgba(255,255,255,.5),0 0 0 .17rem var(--amber),0 .32rem 0 .12rem var(--amber-side)}
.rs-tr.win .rs-name,.rs-tr.win .rs-n{text-shadow:var(--edge)}
.rs-tr>.rs-face{font-size:1.95em;width:1em}.rs-tr.win>.rs-face{background:radial-gradient(circle at 34% 22%,#fff8,transparent 46%),var(--tm)}
.rs-pos{display:grid;place-items:center;width:1.3em;height:1.3em;border-radius:50%;font:400 1em/1 var(--num);color:#7d6038}
.rs-pos.m{color:#5a3a06;text-shadow:0 .06em 0 #fff8;background:radial-gradient(circle at 35% 25%,#fff9,transparent 50%),var(--m);box-shadow:inset 0 0 0 .16rem #ffffff55,0 .16rem 0 var(--md)}
.rs-name{font:400 1em/1.25 var(--num);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-left:.15em}
.rs-name.lang{font-size:.84em}.rs-gun{height:2.2em;display:grid;place-items:center;justify-self:center;width:2.4em;color:#b98d4c}.rs-gun canvas{width:2.6em;height:2.6em;margin:-.25em 0}.rs-tr.win .rs-gun{color:#fff8}
.rs-n{font:400 1.14em/1 var(--num);text-align:center}.rs-n.d{font-size:1em;color:#7a6442}.rs-tr.win .rs-n.d{color:#fff1d6}
.rs-tr,.rs-hd{--cols:1.25em 1.95em minmax(0,1fr) 2.4em 1.7em 1.6em}.rs-hd{display:grid;grid-template-columns:var(--cols);gap:.3em;padding:0 .3em;margin:0;font-weight:600;font-size:min(var(--t3),calc(var(--cw)/18));color:#6a5636;line-height:1;white-space:nowrap}.rs-hd span{font-size:var(--t1);justify-self:center}
/* awards */
.rs-aw{position:relative;display:grid;grid-template-columns:4.6rem 1fr;gap:.8rem;align-items:center;min-height:5.2rem;padding:.35rem .8rem .45rem .5rem;border-radius:1.2rem;background:#f6e2bb;box-shadow:inset 0 .13rem .15rem rgba(130,84,20,.24),0 .09rem 0 #fffdf6;cursor:pointer;animation:sp-in .3s var(--pop) backwards}
.rs-aw.me{background:linear-gradient(#fffdf6,#fff3d8);box-shadow:inset 0 .1rem 0 #fff,0 0 0 .17rem var(--amber),0 .3rem 0 .12rem var(--amber-side)}
.rs-ros{position:relative;width:4.7rem;height:4.7rem;animation:rs-ros .5s var(--pop) backwards;animation-delay:inherit;transition:rotate .25s var(--pop)}.rs-aw:hover .rs-ros{rotate:-12deg}
.rs-ros>svg.b{position:absolute;inset:0;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 .16rem .1rem rgba(14,34,64,.4))}
.rs-ros .rs-face{position:absolute;left:50%;top:44%;translate:-50% -50%;font-size:2.8rem;width:1em;background:radial-gradient(circle at 34% 22%,#fff,transparent 46%),#f6dfb2;box-shadow:0 0 0 .05em #fff8,inset 0 .06em .08em rgba(90,50,0,.35)}
.rs-aw b{display:block;font:400 min(var(--t3),calc(var(--cw)/18.5))/1.12 var(--num)}.rs-aw p{margin:.1rem 0 0;font-size:max(var(--t1),min(var(--t2),calc(var(--cw)/22)));font-weight:600;line-height:1.14;color:#5d5344;text-wrap:balance}
.rs-who{display:inline-block;margin-left:.5rem;padding:.12rem .55rem .18rem;border-radius:.6rem;vertical-align:.14em;font:600 var(--t1)/1.1 var(--font);color:#fff;background:linear-gradient(var(--t),var(--tm));box-shadow:inset 0 .06rem 0 #fff6,0 .1rem 0 var(--td);text-shadow:0 .06em .05em rgba(0,0,0,.55)}
.rs-btns{display:flex;gap:.8rem;animation:rs-inr .5s .16s cubic-bezier(.2,1.1,.4,1) backwards}.rs-btns.lock{pointer-events:none}.rs-btns .sp-btn:first-child{flex:none}.rs-btns .sp-btn:last-child{flex:1}.rs-btns .sp-cap{font-size:min(var(--t4),calc(var(--cw)/15.5))!important;min-height:4rem!important;padding:.3rem .8rem!important}
/* how it went, and the score against somebody you meet again */
.rs-tale{display:flex;flex-direction:column;align-items:center;gap:.65rem;margin-top:1.5rem;width:calc(33.3vw - 1rem);font-size:var(--t2)}.rs-tale>*{animation:sp-in .35s .12s var(--pop) backwards;max-width:100%;text-align:center;line-height:1.18;text-wrap:balance}.rs-tale>:nth-child(2){animation-delay:.24s}
.rs-duel{padding-left:.5rem;gap:.5em}.rs-duel .rs-face{font-size:1.9em;width:1em;margin:-.12em 0}.rs-duel b{font:400 1.25em/1 var(--num);color:var(--amber);white-space:nowrap}
/* the record book: four numbers, the new ones on amber */
.rs-book{padding:.55rem .7rem .75rem;border-radius:1.2rem;background:linear-gradient(var(--cream-hi),var(--cream) 45%);box-shadow:inset 0 .12rem 0 #fff,0 .3rem 0 var(--cream-side),0 .8rem 1.2rem rgba(14,34,64,.3);animation:rs-inr .5s .12s cubic-bezier(.2,1.1,.4,1) backwards}
.rs-bh{display:flex;align-items:center;justify-content:center;gap:.4em;font:400 min(var(--t2),calc(var(--cw)/21))/1.15 var(--num);text-align:center;margin-bottom:.4rem}.rs-bh .sp-ico{color:var(--amber-side)}
.rs-bs{display:grid;grid-template-columns:repeat(4,1fr);gap:.4rem}.rs-bk{display:grid;justify-items:center;align-content:center;min-height:3.5rem;padding:.15rem .1rem .25rem;border-radius:.8rem;background:#f6e2bb;box-shadow:inset 0 .13rem .15rem rgba(130,84,20,.24)}
.rs-bk b{display:grid;place-items:center;height:1.15em;font:400 min(var(--t3),calc(var(--cw)/17))/1.1 var(--num);white-space:nowrap}.rs-bk span{font-size:min(var(--t1),calc(var(--cw)/25));font-weight:600;line-height:1.05;color:#5d5344;white-space:nowrap}.rs-bk canvas,.rs-bk img{width:2em;height:2em;margin:-.42em 0}
.rs-bk.new{background:linear-gradient(var(--amber-hi),var(--amber));box-shadow:inset 0 .1rem 0 #fff8,0 .2rem 0 var(--amber-side);animation:rs-ros .5s .9s var(--pop) backwards}.rs-bk.new span{color:#4a3208}.rs-btns .sp-key{font-size:var(--t2)}.rs.many .rs-btns .sp-key{display:none}
/* one plate per person at this screen */
.rs-tag{display:inline-block;margin-right:.35em;padding:.08em .36em .12em;border-radius:.4em;vertical-align:.12em;font:400 var(--t1)/1.1 var(--num);color:#fff;background:linear-gradient(var(--t),var(--tm));box-shadow:0 .08rem 0 var(--td);text-shadow:0 .06em .05em rgba(0,0,0,.5)}.rs-tr.win .rs-tag{background:var(--td)}
.rs.many .rs-tr.me{box-shadow:inset 0 .1rem 0 #fff,0 0 0 .14rem var(--t),0 .26rem 0 .1rem var(--td)}.rs.many .rs-aw.me{box-shadow:inset 0 .1rem 0 #fff,0 0 0 .14rem var(--t),0 .26rem 0 .1rem var(--td)}
.rs-ps{position:absolute;left:var(--mx,5vw);right:var(--mx,5vw);bottom:var(--my,5vh);display:flex;justify-content:center;gap:1rem;pointer-events:none}
.rs-p{position:relative;flex:1 1 0;max-width:24rem;min-width:0;min-height:5.7rem;display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:.7rem;padding:.35rem .9rem .6rem .7rem;border-radius:1.2rem;pointer-events:auto;cursor:pointer;background:linear-gradient(var(--cream-hi),var(--cream) 45%);box-shadow:inset 0 .12rem 0 #fff,0 .3rem 0 var(--td),0 .8rem 1.2rem rgba(14,34,64,.3);animation:rs-up .4s var(--pop) backwards;transition:translate .2s var(--pop)}
.rs-p:before{content:"";position:absolute;left:0;right:0;bottom:0;height:.4rem;border-radius:0 0 1.2rem 1.2rem;background:var(--t)}
.rs-p>.rs-face{font-size:3.9rem;width:1em}.rs-p b{display:block;font:400 var(--t3)/1.15 var(--num);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rs-mini{display:flex;height:2.2rem;margin-top:.1rem;font:600 var(--t1)/2.2rem var(--font);color:#5d5344;white-space:nowrap;overflow:hidden}.rs-mini canvas,.rs-mini img{width:2.2rem;height:2.2rem;margin-right:-.2rem;flex:none;object-fit:contain}.rs-mini i{font-style:normal;margin-left:.4rem}.rs-mini.say{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;height:auto;min-height:2.2rem;line-height:1.1;white-space:normal}
.rs-go{display:grid;justify-items:center;gap:.15rem;min-width:3.4rem;text-align:center;font:600 var(--t1)/1.05 var(--font);color:#5d5344}.rs-go .sp-key{font-size:var(--t3)}.rs-go>.sp-ico{font-size:var(--t4)}
.rs-p.in{translate:0 -.5rem;background:linear-gradient(var(--tl),var(--t) 45%,var(--tm))}.rs-p.in b,.rs-p.in .rs-go,.rs-p.in .rs-mini{color:#fffaf0;text-shadow:0 .08em .06em rgba(0,0,0,.45)}.rs-p.in .rs-tag{background:var(--td)}.rs-p.ask .rs-go{color:#c03a2b}
@keyframes rs-up{from{transform:translateY(8rem);opacity:0}}
@media(max-width:1000px),(max-aspect-ratio:3/2){.rs-ps.n5 .rs-go>span:last-child,.rs-ps.n6 .rs-go>span:last-child{display:none}.rs-ps.n5 .rs-go,.rs-ps.n6 .rs-go{min-width:0}}.rs-ps.n5,.rs-ps.n6{gap:.7rem}.rs-ps.n5 .rs-p,.rs-ps.n6 .rs-p{gap:.45rem;padding-inline:.5rem .6rem}.rs-ps.n5 .rs-face,.rs-ps.n6 .rs-face{font-size:3rem}.rs-ps.n5 b,.rs-ps.n6 b{font-size:var(--t2)}.rs-ps.n5 .rs-mini i,.rs-ps.n6 .rs-mini i{margin-left:0}.rs-ps.n5 .rs-tag,.rs-ps.n6 .rs-tag{position:absolute;left:.4rem;bottom:.65rem;margin:0;z-index:1}.rs-ps.n5 .rs-go .sp-key,.rs-ps.n6 .rs-go .sp-key{font-size:var(--t2)}.rs-ps.n5 canvas~i,.rs-ps.n6 canvas~i,.rs-ps.n5 img~i,.rs-ps.n6 img~i{display:none}
/* 'Text size' in Settings goes to 130%: with the plates below there is only room for a little of that in the table */
.rs.many .rs-tr:not(.z),.rs.many .rs-hd:not(.z){font-size:min(var(--t3),1.6rem,calc(var(--cw)/18))}.rs-ps.n5 .rs-p b,.rs-ps.n6 .rs-p b{font-size:min(var(--t2),1.4rem)}
/* the empty quarter: standings among the clouds */
.spare{position:absolute;overflow:hidden;pointer-events:none;background:radial-gradient(38% 20% at 12% 106%,#fff 58%,#fff0),radial-gradient(30% 14% at 36% 106%,#fff 55%,#fff0),radial-gradient(42% 15% at 64% 107%,#f3f9fe 55%,#fff0),radial-gradient(34% 24% at 94% 106%,#fff 58%,#fff0),radial-gradient(26% 9% at 84% 13%,#ffffffb8,#fff0),radial-gradient(20% 7% at 96% 18%,#ffffff90,#fff0),radial-gradient(22% 7% at 9% 25%,#ffffff80,#fff0),linear-gradient(#4f9fe0,#86c1f0 55%,#c9e7fb)}
.spr{position:absolute;left:50%;top:50%;width:25em;translate:-50% -50%}.spr-h{display:flex;justify-content:space-between;padding:0 .9em .5em .7em;font:600 1.05em/1.2 var(--font);color:#fff;text-shadow:0 .08em .2em #1c4a7c99}.spr-l{position:relative}
.spr-r{position:absolute;left:0;right:0;top:0;height:2.5em;display:grid;grid-template-columns:1.3em 2.1em 1fr 1.4em 1.9em;align-items:center;gap:.5em;padding:0 .9em 0 .7em;border-radius:.85em;background:#2f74b470;color:#fff;transition:transform .5s cubic-bezier(.3,1.3,.5,1),opacity .3s}
.spr-r.p{background:linear-gradient(#fffaf0,#fff1d6);color:#2e333d;box-shadow:inset 0 .08em 0 #fff,inset .32em 0 0 var(--t),0 .16em 0 #2f74b466}
.spr-r>i{font:400 1em/1 var(--num);font-style:normal;text-align:center;opacity:.75}.spr-r .rs-face{font-size:2em;width:1em}.spr-r b{font:400 1.12em/1.1 var(--num);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.spr-r:not(.p) b,.spr-r:not(.p) u,.spr-r:not(.p) i{text-shadow:0 .06em .18em #1c4a7caa}
.spr-r u{font:400 1.45em/1 var(--num);text-decoration:none;text-align:right}.spr-r em{height:1.4em;color:#3b85de;opacity:0;transition:opacity .2s;font-size:.95em}.spr-r:not(.p) em{color:#fff}.spr-r.pick em{opacity:1}.spr-r.out .rs-face,.spr-r.out b{opacity:.5}
/* your cards */
.rs-cards{position:absolute;left:calc(33.3vw + .6rem);right:calc(33.3vw + .6rem);bottom:var(--my,5vh);display:flex;flex-direction:column;align-items:center;gap:.5rem;pointer-events:none;animation:sp-in .35s .5s var(--pop) backwards}
.rs-hand{display:flex;justify-content:center;max-width:100%;padding:0 .3rem;font-size:.62rem;pointer-events:auto}.rs-hand .sp-card{height:9em}.rs-hand .sp-card-name{display:none}
.rs-hand>div{flex:0 1 9.6em;min-width:0;height:9.8em;animation:rs-deal .4s var(--pop) backwards}.rs-hand>div:last-child{flex:none;width:9em}.rs-hand>div:hover{z-index:4;position:relative}
.rs-tell{max-width:100%;text-align:center;line-height:1.15;font-size:var(--t2);text-wrap:balance}.rs-tell b{font:400 1.12em/1 var(--num);color:var(--amber);margin-right:.4em}
.rs-hand .sp-card-count{right:auto;left:-.3em;z-index:2;font-size:var(--t2)}
/* a Zombies night */
.rs.night:before{background:linear-gradient(90deg,#101d3ab8,#1b2f5580 24%,transparent 36%,transparent 64%,#1b2f5580 76%,#101d3ab8)}
.rs.night .rs-rib{padding:0 .8rem 0 2rem;gap:1.1rem}.rs-num{position:relative;display:grid;place-items:center;width:7.2rem;height:7.2rem;margin:-1.4rem 0 -1.6rem;animation:rs-ros .55s .45s var(--pop) backwards}.rs-num svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 .2rem .12rem rgba(8,18,40,.45))}
.rs-num b{position:relative;font:400 3.8rem/1 var(--num);color:#3a2503;text-shadow:0 .05em 0 #fff6;margin-top:-.52rem}.rs-num b.w3{font-size:2.9rem}
.rs-sub{display:block}.rs-sub b{font:400 1.08em/1 var(--num);color:var(--amber);margin-right:.5em}
.rs.night .rs-l,.rs.night .rs-r{top:calc(var(--my,5vh) + 6.6rem)}.rs.night .rs-l .sp-panel{padding-top:calc(var(--t4)*.62 + 1.7rem)}
.rs-tr.z,.rs-hd.z{--cols:1.95em minmax(0,1fr) 3.5em 2.3em 2.5em 2.8em;font-size:max(var(--t1),min(var(--t3),calc(var(--cw)/21)))}
.rs-tr.z .rs-tag{display:none}.rs-tr.z .rs-name{font-size:.94em}
.rs-r.tight{gap:.9rem}.rs-r.tight .sp-panel-body{gap:.3rem}.rs-r.tight .rs-aw{grid-template-columns:3.3rem 1fr;min-height:3.5rem;padding-block:.1rem .2rem}.rs-r.tight .rs-ros{width:3.3rem;height:3.3rem}.rs-r.tight .rs-ros .rs-face{font-size:1.95rem}.rs-r.tight .rs-aw b{font-size:var(--t2)}.rs-r.tight .rs-aw p{font-size:var(--t1);line-height:1.1}
.rs-hand .sp-card{rotate:var(--a);translate:0 var(--y)}
@keyframes rs-inl{from{transform:translateX(-120%)}}@keyframes rs-inr{from{transform:translateX(120%)}}
@keyframes rs-slam{from{transform:translateY(-9rem) scale(1.25) rotate(-3deg);opacity:0}70%{opacity:1}}@keyframes rs-tail{from{transform:scaleX(0)}}@keyframes rs-hop{0%,55%,100%{transform:none}14%{transform:scale(1.07,.93)}30%{transform:translateY(-.09em) scale(.97,1.04) rotate(-4deg)}44%{transform:scale(1.05,.95)}}
@keyframes rs-crown{from{transform:translateY(-1.2em) rotate(40deg);opacity:0}}@keyframes rs-let{from{transform:translateY(-.8em) scale(1.5) rotate(12deg);opacity:0}}@keyframes rs-row{from{transform:translateX(-7rem);opacity:0}}@keyframes rs-ros{from{transform:scale(2.1) rotate(-70deg);opacity:0}}@keyframes rs-deal{from{transform:translateY(12em) rotate(24deg);opacity:0}}
.rs-pop{animation:rs-bump .26s var(--pop)!important}@keyframes rs-bump{40%{transform:scale(1.35)}}
/* a phone: the same screen 65 x 30 rem small, so the words drop two steps there (never under --t1) */
@media(max-height:592px){.rs-top{top:1.35rem}.rs-rib{min-height:3.7rem;border-radius:1.1rem;padding:0 1.6rem 0 1rem}.rs-rib:before{inset:.32rem;border-radius:.8rem}.rs-title{font-size:2.4rem}.rs-title.long{font-size:2.05rem}.rs-win{font-size:4.2rem;margin:-.45rem 0 -.4rem -.4rem}.rs-tail{top:1rem;height:3.2rem;width:4.4rem}
 .rs-l,.rs-r,.rs.night .rs-l,.rs.night .rs-r{top:5.6rem;bottom:.9rem}.rs.many .rs-l,.rs.many .rs-r{bottom:7.4rem}.rs-r{gap:.8rem}.rs .sp-panel{padding:1.5rem .7rem 1.1rem}.rs .rs-r .sp-panel{padding-top:2.1rem}.rs .sp-panel-body{gap:.22rem}.rs .sp-plate{font-size:var(--t2);top:-.9rem}
 .rs-tr,.rs-tr.win{min-height:2.1em}.rs-hd span{text-transform:capitalize}.rs-tale{margin-top:1.1rem;gap:.45rem;font-size:var(--t1)}
 .rs-aw{min-height:3.3rem;grid-template-columns:3rem 1fr;gap:.5rem;padding:.15rem .5rem .2rem .3rem}.rs-ros{width:3.1rem;height:3.1rem}.rs-ros .rs-face{font-size:1.85rem}.rs-aw b{font-size:var(--t2)}.rs-aw p{font-size:var(--t1);line-height:1.08}.rs-who{margin-left:.3rem;padding:.08rem .4rem .12rem}
 .rs-btns .sp-cap{font-size:min(var(--t3),calc(var(--cw)/15.5))!important;min-height:3rem!important;padding:.3rem .7rem!important}.rs-cards{bottom:.9rem}.rs-hand{font-size:.5rem}.rs.night .rs-l .sp-panel{padding-top:1.7rem}.rs-tell{font-size:var(--t1)}
 .rs-book{padding:.4rem .5rem .55rem}.rs-bk{min-height:2.7rem}.rs-bh{margin-bottom:.25rem}.rs-num{width:4.6rem;height:4.6rem}.rs-num b{font-size:2.4rem}}
/* a phone: two sizes smaller, no book, no cards */
@media(max-height:450px){.rs-tr,.rs-hd{font-size:var(--t1)}.rs-btns .sp-key,.rs-book,.rs-cards{display:none}}
/* an upright window: the winner above, the tables below */
@media(max-aspect-ratio:1/1){.rs{--cw:calc(50vw - var(--mx,5vw) - .5rem)}.rs-l,.rs-r{top:50vh!important;justify-content:flex-start}.rs-tale{width:86vw}.rs-cards,.rs-book{display:none}}
.touch .rs-btns .sp-key{display:none}
@media(prefers-reduced-motion:reduce){.rs *{animation-duration:.01s!important;animation-iteration-count:1!important}}`;

// ---------------------------------------------------------------- pieces
const tint=(e,c)=>{for(const[k,v]of[['--t',hex(c)],['--tl',mix(c,255,.36)],['--tm',mix(c,0,.16)],['--td',mix(c,0,.46)]])e.style.setProperty(k,v);return e};
const many=()=>seats.length>1,tagOf=a=>{const q=seatOf(a);return q&&many()&&a.name&&!/^(You|Player \d)$/.test(a.name)?h('span.rs-tag','P'+(q.i+1)):null},nameOf=r=>{const q=seatOf(r.a||r);return q?(many()?(!r.name||r.name==='You'?'Player '+(q.i+1):r.name):'You'):r.name};
const badge=r=>h('span.rs-face',{html:hud.face?.(r.char,undefined,r.look||r.a?.look)||''});
const mood=(e,m)=>{e.classList.remove('mood-happy','mood-hurt');if(m)e.classList.add(m)};
function gunPic(id){const b=h('span.rs-gun');if(id&&WEAPONS[id]&&pics.weaponImage){b.title=WEAPONS[id].name;b.append(pics.weaponImage(id,128))}else b.append(icon('gun'));return b}
const MEDAL=[['#ffc53a','#a86a08'],['#d3dbe4','#7d8895'],['#e29a5c','#8c4d1c']];
function row(r,i,n,win){const w=r.a===win,m=MEDAL[r.rank-1],ko=h('span.rs-n','0'),wait=.3+(n-1-i)*.075+(w?.16:0);                      // last place first, the winner lands last
 const e=tint(h('div.rs-tr',{class:(w?'win ':'')+(r.isMe?'me ':'')+(w?'mood-happy':''),style:{animationDelay:wait+'s'},onclick:v=>cheerFor(e,r,v)},h('span.rs-pos'+(m?'.m':''),{style:m?{'--m':m[0],'--md':m[1]}:{}},String(r.rank)),badge(r),h('span.rs-name'+(nameOf(r).length>10?'.lang':''),tagOf(r.a),nameOf(r)),gunPic(r.fav||r.gun),ko,h('span.rs-n.d',String(r.deaths))),r.team);
 counts.push({e:ko,to:r.kos,at:age+wait+.2,shown:0,w});later(wait*1000+90,()=>ui('tick'));return e}
function award(w,i){const wait=.45+i*.16,c=hex(w.team);later(wait*1000+60,()=>ui('tick'));
 const e=tint(h('div.rs-aw',{class:w.isMe?'me':'',style:{animationDelay:wait+'s'},onclick:v=>cheerFor(e,w,v)},h('div.rs-ros.mood-happy',{html:`<svg class="b" viewBox="0 0 100 100"><path d="M30 62L18 104 34 97 44 108 52 70zM70 62L82 104 66 97 56 108 48 70z" fill="${mix(c,0,.32)}" stroke="${mix(c,0,.46)}" stroke-width="2" stroke-linejoin="round"/><g transform="translate(0 -6)"><path d="${SCALLOP}" fill="${mix(c,0,.4)}" transform="translate(0 4)"/><path d="${SCALLOP}" fill="${c}"/><path d="${SCALLOP}" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="2.4" transform="translate(4 4) scale(.92)"/><circle cx="50" cy="50" r="35" fill="#ffcf5c" stroke="#b57912" stroke-width="2.4"/></g></svg>`},badge(w)),h('div',h('b',w.title,h('span.rs-who',nameOf(w))),h('p',w.blurb))),w.team);return e}
/** Your build: each card once with its count, the gun you ended with first. */
function hand(me,tell){const n=new Map();for(const id of me.cards||[])n.set(id,(n.get(id)||0)+1);const list=[];
 const card=(o,desc)=>{const c=focusable(cardFrame(o),{sfx:'none',click:()=>replay(c,'rs-pop')});for(const n of['pointerenter','focus'])c.addEventListener(n,()=>tell(o.name,desc));return c};
 const g=WEAPONS[me.gun];if(g&&me.gun!=='PewPistol')list.push(card({name:g.name,tier:g.tier,mini:true,icon:'gun',art:pics.weaponImage?.(me.gun,192)},(g.desc||'').replace(/\n/g,' ')));
 const rank={epic:0,rare:1,common:2};for(const [id,count] of [...n].sort((a,b)=>(rank[stats.cardById?.(a[0])?.rarity]??3)-(rank[stats.cardById?.(b[0])?.rarity]??3))){const c=stats.cardById?.(id)||{name:id};list.push(card({name:c.name,rarity:c.rarity,icon:c.icon,count,mini:true,art:pics.cardImage?.(id,192)},(c.desc||'').replace(/\n(?=[+\-])/g,', ').replace(/\n/g,' ')))}
 const mid=(Math.min(10,list.length)-1)/2;return list.slice(0,10).map((c,i)=>{const k=mid?(i-mid)/mid:0;c.style.setProperty('--a',(k*Math.min(7,list.length*1.4)).toFixed(1)+'deg');c.style.setProperty('--y',(k*k*.7).toFixed(2)+'em');return h('div',{style:{animationDelay:(1+i*.06)+'s'}},c)})}

// ---------------------------------------------------------------- show and hide
export function show(e){hide();let tab=e?.table||[];if(!tab.length)return;night=e.zombies?dawn(e,tab):null;if(night)tab=night.rows;
 const win=e.winner||tab[0].a,wr=tab.find(r=>r.a===win)||tab[0],me=tab.find(r=>r.isMe),team=many(),mine=team?!!seatOf(win):wr===me,text=mine&&!team?'YOU WIN!':nameOf(wr).toUpperCase()+' WINS!';
 open=true;left=false;age=0;counts=[];hero=win;zoom=0;fair=false;hush();for(const q of seats)q._res=null;
 const go=again=>{if(left||!open)return;left=true;const o=G.playOpts||G.match?.opts||{mode:G.mode};hide();again?bus.emit('play',o):bus.emit('menu')};
 votes=team?{go,at:0}:null;
 const rib=night?nightRibbon():tint(h('div.rs-rib',h('i.rs-tail.l'),h('i.rs-tail.r'),h('div.rs-win.mood-happy',badge(wr),h('span.rs-crown',icon('crown',{color:'#ffc53a',outline:true}))),h('div.rs-title'+(text.length>10?'.long':''),[...text].map((c,i)=>h('span',{style:{animationDelay:.22+i*.03+'s'}},c)))),wr.team),party=night?NIGHTS:colors(wr.team),top=h('div.rs-top',rib);
 let rec=null;if(!team&&!night&&me)try{rec=e.book||(G.mode==='rounds'&&!seats[0].auto?keep({fun:me.fun||me.a.fun,won:mine,name:id=>WEAPONS[id]?.name||id}):null)}catch(x){console.error('records',x)}
 el=h('div.rs'+(team?'.many':'')+(night?'.night':''),{onpointerdown:v=>{if(v.target===el)pop(v.clientX,v.clientY,party,46)}},conf.c,top);el.addEventListener('pointerdown',v=>press(v.seat||0),true);root.append(el);resize();
 next={at:night?DAWN:SHOW,f:()=>tables({e,tab,wr,me,team,go,top,rec})};
 scope=focusScope(el,{back:()=>ready()&&go(false),key:v=>{const c=v.code;if(/^(Enter|NumpadEnter|Space|Escape|KeyR)$/.test(c)&&!press(v.seat||0,v.repeat))return true;if(next||performance.now()-inAt<CLICK)return true;if(team)return teamKey(v);if(c==='KeyR'){ui('confirm');go(true);return true}}});
 const glad=!night||night.fresh||night.first;later(260,()=>{pop(W*.31,H*1.02,party,60,-1.25);pop(W*.69,H*1.02,party,60,-1.89)});later(1500,()=>{if(glad)pop(W*.5,H*.2,party,40)});rain={c:party,t:glad&&(night||mine)?14:night?3:7,n:0}}
/** The second step: everything that is not the winner. */
function tables({e,tab,wr,me,team,go,top,rec}){
 const use=(e,again)=>{if(!ready())return;if(!team)return go(again);const q=e?.seat||e?.detail?.seat||deskSeat();vote(q,again?'in':'ask')};
 const re=button({label:night?'Play again':'Rematch',icon:'restart',kind:'primary',size:'lg',key:{kb:'R',pad:'A'},onClick:e=>use(e,true)}),menu=button({label:'Menu',kind:'dark',size:'lg',sfx:'back',key:{kb:'Esc',pad:'B'},onClick:e=>use(e,false)}),btns=h('div.rs-btns.lock',menu,re);if(votes)votes.b=re;
 const aw=night?titles(tab):scorers(e.awards||[],tab),label=h('span',''),many1=(me?.cards||[]).length>1,say=(n,d)=>label.replaceChildren(...n?[h('b',n),d||'']:[night?'Your cards tonight':many1?`${me.cards.length} cards made you this`:'What you built']),cards=me&&!team?hand(me,say):[];
 const tale=night?[h('div.sp-chip.rs-sub',(night.fresh||night.first)&&h('b',night.fresh?'New best!':'First night here'),nightLine())]:team?[]:[(e.story?.text||me?.story?.text)&&h('div.sp-chip',e.story?.text||me.story.text),e.duel&&tint(h('div.sp-chip.rs-duel',badge(e.duel),h('span',e.duel.name),h('b',`${e.duel.them} : ${e.duel.you}`),h('span','You')),e.duel.team)].filter(Boolean);
 if(tale.length)top.append(h('div.rs-tale',tale));
 el.append(...[
  h('div.rs-l',night?panel({title:'Who did what',icon:'trophy',screws:false},...nightTable(tab)):panel({title:'Final score',icon:'trophy',screws:false},h('div.rs-hd',h('span'),h('span'),h('span'),h('span','Gun'),h('span','KOs'),h('span','Out')),tab.map((r,i)=>row(r,i,tab.length,wr.a)))),
  h('div.rs-r'+(aw.length>4?'.tight':''),aw.length?panel({title:night?'Silly titles':'Silly awards',icon:'star',screws:false},aw.map(award)):null,rec&&bookPlate(rec),btns),
  team&&h('div.rs-ps.n'+seats.length,seats.map((q,i)=>plate(q,tab,i))),
  cards.length&&h('div.rs-cards',h('div.sp-chip.rs-tell',label),h('div.rs-hand',{onpointerleave:()=>say()},cards))].filter(Boolean));
 say();void el.offsetWidth;el.classList.add('in');ui('tick');
 later(CLICK,()=>{btns.classList.remove('lock');if(!team)scope?.focus(re)})}
/** Four numbers that stay, and the one line about today. */
function bookPlate({book:b,news,fresh}){const f=favourite(b),cell=(k,v,w)=>h('div.rs-bk'+(fresh.has(k)?'.new':''),h('b',v),h('span',w)),pic=f&&WEAPONS[f.id]&&pics.weaponImage?.(f.id,128);
 return h('div.rs-book',h('div.rs-bh',icon(news?'star':'trophy'),news||'Your record book'),h('div.rs-bs',cell('run',String(b.run),'Best run'),cell('shot',b.shot+' m','Best shot'),cell('gun',pic||(f?String(f.n):'0'),'Best gun'),cell('days',String(b.days),b.days===1?'Day':'Day streak')))}
/** Goals on the ice (FrostLine: goal{a}) are worth a rosette too. */
const goals=new Map();
function scorers(aw,tab){let r=null,n=0;for(const x of tab){const g=goals.get(x.a.id)||0;if(g>n){n=g;r=x}}if(!r)return aw;aw=[{title:n>2?'Hat trick':'Top scorer',blurb:n===1?'Put the puck in the goal':`Scored ${n} goals between knockouts`,a:r.a,name:r.name,char:r.char,look:r.look,team:r.team,isMe:r.isMe},...aw];return aw.slice(0,4)}
// ---------------------------------------------------------------- a Zombies night: how far you got
let night=null;                                                      // while that screen is open: {rows,round,time,was (the best before tonight),fresh (tonight is the best), first (nobody was here before: that is a party too)}
const comma=n=>String(Math.round(n||0)).replace(/\B(?=(\d{3})+$)/g,','),NIGHTS=[['#ffb52e','#c27a0e'],['#ffd98a','#d99a2e'],['#fff6e2','#e4cb9c'],['#8fd05a','#4c8a2c'],['#6fb4ee','#3a74b0']];
/** The best round on a map with this many people at the screen, or 0. */
export const bestNight=(map=G.map?.id,n=seats.length)=>load('zbest',{})[map+':'+n]||0;
const did=new Map(),didOf=a=>did.get(a.id)||did.set(a.id,{nope:0,box:0,drink:0,grab:0,gun:0}).get(a.id);   // what the scoreboard of the mode does not count: things bought and picked up
/** The rows of the mode's own table, with what this screen needs besides. Keeps the record. */
function dawn(e,tab){const round=e.round|0,key=G.map?.id+':'+seats.length,all=load('zbest',{}),was=all[key]||0,fresh=round>was&&was>0,first=!was&&round>1;if(round>was&&!seats.every(q=>q.auto)){all[key]=round;save('zbest',all)}
 return{round,was,fresh,first,time:e.time||0,rows:tab.map((r,i)=>({...r,id:r.a.id,rank:i+1,cards:(r.a.cards||[]).slice(),gun:r.a.weapon?.def?.id||r.a.gun,fun:r.a.fun||{},left:r.a.tickets||0,...didOf(r.a)}))}}
function nightRibbon(){const n=night.round,b=h('b'+(n>99?'.w3':''),'1'),t=n?'You made it to round':'You left before round';if(n>1)counts.push({e:b,to:n,at:.35,shown:1,from:1,tick:1});
 return tint(h('div.rs-rib',h('i.rs-tail.l'),h('i.rs-tail.r'),h('div.rs-title.long',[...t].map((c,i)=>h('span',{style:{animationDelay:.2+i*.018+'s'}},c))),h('div.rs-num',{html:`<svg viewBox="0 0 100 100"><path d="${SCALLOP}" fill="#a86a08" transform="translate(0 6)"/><path d="${SCALLOP}" fill="#ffb52e"/><path d="${SCALLOP}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.4" transform="translate(4 4) scale(.92)"/><circle cx="50" cy="50" r="35" fill="#ffdc8c" stroke="#b57912" stroke-width="2.4"/></svg>`},b)),0x3f74b8)}
function nightLine(){const m=Math.round(night.time/60),t=m<1?'Under a minute':m===1?'1 minute':m+' minutes',who=seats.length>1?` for ${seats.length} people`:'';
 return t+' · '+(night.fresh?`old best${who}: ${night.was}`:!night.was?(night.first?`round ${night.round} is the one to beat${who}`:`first night here${who}`):night.round===night.was?`your best${who} again`:`best${who}: round ${night.was}`)}
/** One line for each on the team: tickets earned, knockouts, heads, times down, friends helped (not when you were alone). */
function nightTable(tab){const C=[['tickets','Tickets'],['kos','KOs'],['heads','Heads'],['downs','Down'],['revives','Helped']];C.splice(tab.length<2?4:2,1);const c='.c'+C.length,n=tab.length;
 return[h('div.rs-hd.z'+c,h('span'),h('span'),C.map(x=>h('span',x[1]))),tab.map((r,i)=>{const wait=.3+(n-1-i)*.075,N=C.map(([k])=>h('span.rs-n'+(k==='tickets'||k==='kos'?'':'.d'),'0'));C.forEach(([k],j)=>counts.push({e:N[j],to:r[k]|0,at:age+wait+.2+j*.07,shown:0,f:comma}));later(wait*1000+90,()=>ui('tick'));
  const e=tint(h('div.rs-tr.z'+c,{class:r.isMe?'me':'',style:{animationDelay:wait+'s'},onclick:v=>cheerFor(e,r,v)},badge(r),h('span.rs-name'+(nameOf(r).length>10?'.lang':''),tagOf(r.a),nameOf(r)),N),r.team);return e})]}
const n1=(n,w)=>`${n} ${w}${n===1?'':'s'}`,twice=n=>n===1?'once':n===2?'twice':n+' times';
// [title, smallest value that counts, value of a row (s = sums of the whole team), what it says]. The words state only what this one did, so a second place is never a lie.
const TITLES=[
 ['Never paid for a door',1,(r,s)=>!r.doors&&s.doors>1?1.2+s.doors*.12:0,(n,r,s)=>`The others opened ${s.doors} doors. This one walked through`],
 ['Holds the door',2,r=>r.doors,n=>`Paid for ${n} doors`],
 ['First aid kit',2,r=>r.revives*1.3,(n,r)=>`Helped friends up ${twice(r.revives)}`],
 ['Knows every floor',3,r=>r.downs,n=>`Went down ${twice(n)}`],
 ['Not a scratch',1,(r,s)=>!r.downs&&s.round>=4?.9+s.round*.07:0,()=>'Never went down, not once'],
 ['Aims high',1,r=>r.heads>=10?r.heads/r.kos/.35:0,(n,r)=>`${r.heads} of ${r.kos} knockouts were headshots`],
 ['Carpenter',12,r=>r.boards,n=>`Put ${n} boards back up`],
 ['Piggy bank',2500,r=>r.left,n=>`Still had ${comma(n)} tickets at the end`],
 ['Big spender',6000,r=>r.tickets-r.left,n=>`Spent about ${comma(Math.round(n/100)*100)} tickets`],
 ['Party is over',40,r=>r.kos,n=>`Sent ${n} zombies home`],
 ['Very thirsty',3,r=>r.drink,n=>`Bought ${n} drinks`],
 ['One more try',3,r=>r.box,n=>`Opened the prize box ${twice(n)}`],
 ['Just looking',4,r=>r.nope,n=>`Went shopping with empty pockets ${twice(n)}`],
 ['Finders keepers',3,r=>r.grab,n=>`Picked up ${n} power-ups`],
 ['Too close',8,r=>r.fun.melee,n=>`${n} knockouts at arm's length`],
 ['Kaboom',12,r=>r.fun.blast,n=>`${n} knockouts with explosions`],
 ['Eagle eye',30,r=>r.fun.longest,n=>`Knocked one out from ${Math.round(n)} m away`],
 ['Spray and pray',1,r=>r.fun.shots>=120&&r.fun.hits/r.fun.shots<.2?.2/Math.max(.03,r.fun.hits/r.fun.shots):0,(n,r)=>`Hit with ${Math.round(100*r.fun.hits/r.fun.shots)}% of ${comma(r.fun.shots)} shots`],
 ['Own goal',1,r=>r.fun.own,n=>`Blew up their own bottom ${twice(n)}`],
 ['Kangaroo',80,r=>r.fun.jumps,n=>`Jumped ${n} times`]];
const PLAIN=[['Good company','Always there when it got loud'],['Solid work','No complaints'],['Quiet hero','Did not make a fuss'],['Welcome guest','Came, saw, stayed'],['Warming up','Next time for real'],['Team player','A bit of everything'],['Night owl','Stayed up far too late'],['Local legend','Ask anybody']];
/** One title for everybody, all different: the most unusual feat first. */
export function titles(rows){const s={doors:rows.reduce((n,r)=>n+(r.doors||0),0),round:night?.round||0},c=[];
 for(const[title,min,val,line]of TITLES){const L=rows.map(r=>({r,v:+val(r,s)||0})).filter(x=>x.v>=min),top=Math.max(...L.map(x=>x.v));for(const{r,v}of L)c.push({r,title,blurb:line(v,r,s),w:Math.min(3,v/min)*(v===top?1:.6)})}
 c.sort((p,q)=>q.w-p.w);const got=new Map(),used=new Set();for(const x of c)if(!got.has(x.r)&&!used.has(x.title)){got.set(x.r,x);used.add(x.title)}
 let i=(s.round+rows.length)%PLAIN.length;return rows.map(r=>{const x=got.get(r)||{title:PLAIN[i%8][0],blurb:r.kos?n1(r.kos,'knockout')+'. '+PLAIN[i++%8][1]:PLAIN[i++%8][1]};return{title:x.title,blurb:x.blurb,a:r.a,name:r.name,char:r.char,look:r.look,team:r.team,isMe:r.isMe}})}

// ---------------------------------------------------------------- several people: everybody has a say
let votes=null;const SOON=6;
/** The person with the keyboard and mouse. */
const deskSeat=()=>seats.find(q=>q.device?.kind==='kb'||q.device?.kind==='any')||seats[0];
function plate(q,tab,i){const row=tab.find(t=>t.a===q.actor)||{a:q.actor,name:q.name,char:q.actor?.char,team:q.team},ids=[...new Set(row.cards||[])],n=(row.cards||[]).length,kb=q===deskSeat()&&q.device?.kind!=='pad',go=h('div.rs-go'),max=seats.length>4?3:5;
 const e=tint(h('div.rs-p',{style:{animationDelay:.2+i*.07+'s'},onclick:v=>ready()&&vote(v.seat||q,'in')},badge(row),h('div',h('b',tagOf(q.actor),nameOf(row)),row.story?.text&&seats.length<5?h('div.rs-mini.say',row.story.text):h('div.rs-mini',ids.slice(-max).map(id=>pics.cardImage?.(id,96)),h('i',n?n===1?'1 card':n+' cards':''))),go),row.team);
 q._res={e,go,kb,in:false,ask:0,last:0,what:''};face(q);return e}
/** What the right end of a plate says. */
function face(q){const v=q._res;if(!v)return;v.e.classList.toggle('in',v.in);v.e.classList.toggle('ask',v.ask>0&&!v.in);const key=(k,p)=>keycap(v.kb?k:p);
 if(!v.kb)v.go.dataset.pad='1';v.go.replaceChildren(...(v.in?[icon('check'),h('span','Ready')]:v.ask>0?[padcap(v.kb,'Esc','B'),h('span','Menu?')]:[padcap(v.kb,'Enter','A'),h('span','Again')]))}
const padcap=(kb,k,p)=>{if(kb)return keycap(k);const c=keycap({pad:p}).firstChild;c.classList.remove('for-pad');return c};
/** 'in' = ready for the rematch; 'ask' = wants the menu: takes the ready back, or on the second press within 3 s really leaves. */
function vote(q,what){const v=q?._res;if(!votes||!v||next||performance.now()-inAt<CLICK)return;const t=performance.now();if(v.what===what&&t-v.last<180)return;v.last=t;v.what=what;
 if(what==='in'){v.ask=0;if(!v.in){v.in=true;if(!votes.at)votes.at=age+SOON;ui('confirm',{seat:q});const b=v.e.getBoundingClientRect();pop(b.left+b.width/2,b.top,colors(q.actor?.team??q.team),18)}}
 else if(v.in){v.in=false;ui('back',{seat:q});if(!seats.some(s=>s._res?.in))votes.at=0}
 else if(v.ask>0)return votes.go(false);else{v.ask=3;ui('back',{seat:q})}
 face(q)}
/** Keys on the final screen: a pad's made-up keys say whose they are (e.seat), real ones belong to the desk. */
function teamKey(v){const q=v.seat||(v.isTrusted?deskSeat():null),c=v.code;if(q&&!v.repeat){if(c==='Enter'||c==='NumpadEnter'||c==='Space'||c==='KeyR')vote(q,'in');else if(c==='Escape')vote(q,'ask')}return true}
function poll(dt){const V=votes;if(next){for(const q of seats)if(q.device?.kind==='pad'&&(q.tap?.has('a')||q.tap?.has('b')))press(q);return}let n=0;for(const q of seats){const v=q._res;if(!v)continue;if(q.auto&&V.at&&!v.in)vote(q,'in');if(q.device?.kind==='pad'&&q.tap&&(q.tap.has('a')||q.tap.has('b'))&&press(q)){if(q.tap.has('a'))vote(q,'in');else if(q.tap.has('b'))vote(q,'ask');if(votes!==V)return}
  if(v.ask>0&&(v.ask-=dt)<=0)face(q);if(v.in)n++}
 const s=V.at?Math.max(0,Math.ceil(V.at-age)):0,all=n===seats.length;if(all&&V.at>age+.7)V.at=age+.7;const label=V.at?all?'Here we go':`${night?'Again':'Rematch'} in ${s}`:night?'Play again':'Rematch';if(V.label!==label){V.label=label;V.b.set({label});if(V.at&&!all)ui('tick')}
 if(V.at&&age>=V.at)V.go(true)}
// ---------------------------------------------------------------- three or five people: the free part of the screen shows the race
let spare=null,rows=new Map(),beat=0;
/** Puts the board into the free cell of the grid, or takes it away. */
function board(count){const n=seats.length,[c,r]=grid(n),host=document.getElementById('seats'),on=host&&n>1&&n<c*r&&G.match&&G.phase!=='menu';if(!on){if(spare)spare.hidden=true;return false}
 if(!spare){spare=h('div.spare',h('div.spr',h('div.spr-h',h('span'),h('span')),h('div.spr-l')))}if(spare.parentNode!==host)host.append(spare);spare.hidden=false;
 const W=innerWidth/c,H=innerHeight/r;spare.style.cssText=`left:${n%c/c*100}%;top:${(n/c|0)/r*100}%;width:${100/c}%;height:${100/r}%;font-size:${Math.min(H*.92/(count*2.85+1.6),W*.92/25,H/13).toFixed(1)}px`;return true}
function standings(dt){if((beat-=dt)>0)return;beat=.2;const zom=G.mode==='zombies',L=G.match?G.actors.filter(a=>a.fun&&!a.horde).sort((p,q)=>zom?!!q.isMe-!!p.isMe||p.id-q.id:q.kos-p.kos||p.deaths-q.deaths||p.id-q.id).slice(0,8):[];if(!board(L.length))return;const m=G.match,[t,c]=spare.querySelector('.spr-h').children,put=(e,v)=>{if(e._v!==v){e._v=v;e.textContent=v;return true}},list=spare.querySelector('.spr-l');
 const T=m.time|0;put(t,zom?G.Z?.round?`Round ${G.Z.round} · tickets`:'Tickets':m.target>0?`First to ${m.target}`:'Knockouts');put(c,`${T/60|0}:${String(T%60).padStart(2,'0')}`);list.style.height=L.length*2.85-.35+'em';
 for(const [a,e] of rows)if(!L.includes(a)){e.remove();rows.delete(a)}
 L.forEach((a,i)=>{let e=rows.get(a);if(!e){e=tint(h('div.spr-r'+(seatOf(a)?'.p':''),h('i'),badge(a),h('b',nameOf(a)),h('em',icon('cards')),h('u')),a.team);rows.set(a,e);list.append(e)}
  const y=i*2.85+'em';if(e._y!==y){e._y=y;e.style.transform=`translateY(${y})`}put(e.firstChild,String(i+1));if(put(e.lastChild,zom?comma(a.tickets):String(a.kos))&&a.kos&&!zom)replay(e.lastChild,'rs-pop');
  const out=!a.alive||!!a.down||!!a.out;if(e._o!==out){e._o=out;e.classList.toggle('out',out);mood(e,out?'mood-hurt':'')}const pk=!!(seatOf(a)?.draft||a._m?.hand);if(e._p!==pk){e._p=pk;e.classList.toggle('pick',pk)}})}
export function hide(){timers.forEach(clearTimeout);timers=[];votes=next=null;if(!el)return;open=false;lens(false);scope?.release();scope=null;el.remove();el=null;rain=null;for(const p of P)p.life=0}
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
/** The 3D picture: close while the podium has the screen alone, then under the panels a little wider and lower for head room, and it tilts up after the winner's jumps so the face never hides behind the ribbon. */
let air=0,hero=null;
function lens(on,dt=0){const c=G.engine?.camera||G.camera;if(!c?.setViewOffset)return;if(on){zoom+=((next?0:1)-zoom)*(1-Math.exp(-5*dt));const k=1+.16*zoom,near=1-zoom,w=innerWidth,h=innerHeight,up=hero?.pos?clamp(hero.pos.y-(G.match?.podium?.pos?.y??hero.pos.y),0,4):0;air+=(up-air)*(1-Math.exp(-14*dt));c.setViewOffset(w,h,-w*(k-1)/2,-h*((k-1)/2+.105+.07*near+(.215+.025*near)*air),w*k,h*k)}else{air=0;if(c.view?.enabled)c.clearViewOffset()}}
export function update(dt){if(!open){if(riding)ride();standings(dt);return}if(votes){poll(dt);if(!open)return}age+=dt;if(next&&age>=next.at)reveal();paper(dt);lens(true,dt);
 for(const c of counts){const v=Math.min(c.to,Math.floor(clamp((age-c.at)/.55,0,1)*(c.to-(c.from||0))+(c.from||0)+.001));if(v!==c.shown){c.shown=v;c.e.textContent=c.f?c.f(v):v;if(c.tick)ui('tick');if(v===c.to)replay(c.e,'rs-pop')}}}
// The night is lost: five seconds over the map (zombies/downs.js, Z.lost.t). A fresh press ends that ride.
let riding=false;
function hurry(q,held){const L=G.Z?.lost;if(calm(q,held)&&L&&!L.done&&L.t>1)L.t=99}
function ride(){if(!G.Z?.lost||G.Z.lost.done){riding=false;return}for(const q of seats)if(q.device?.kind!=='kb'&&(q.tap?.has('a')||q.tap?.has('b')||q.tap?.has('menu')))hurry(q)}
export async function init(r){root=r;document.head.append(h('style',CSS));[hud,stats,pics]=await Promise.all([soft('./hud.js'),soft('../game/stats.js'),soft('./cardpics.js')]);
 bus.on('matchend',show);for(const n of['menu','play','levelready'])bus.on(n,()=>hide());bus.on('matchend',()=>{if(spare)spare.hidden=true});for(const n of['menu','play','seats'])bus.on(n,()=>{for(const e of rows.values())e.remove();rows.clear();beat=0;if(spare)spare.hidden=true});addEventListener('resize',()=>{beat=0;open&&resize()});
 bus.on('z:start',()=>{did.clear();riding=false});bus.on('z:over',()=>{riding=true;hush()});addEventListener('keydown',e=>{if(riding&&!open&&/^(Enter|NumpadEnter|Space)$/.test(e.code))hurry(e.seat||0,e.repeat)},true);addEventListener('pointerdown',e=>{if(riding&&!open)hurry(e.seat||0)},true);
 bus.on('goal',e=>{if(e?.a)goals.set(e.a.id,(goals.get(e.a.id)||0)+1)});for(const n of['play','levelready'])bus.on(n,()=>goals.clear());bus.on('z:nope',e=>{if(e?.a&&e.why==='tickets')didOf(e.a).nope++});bus.on('z:grab',e=>{if(e?.a)didOf(e.a).grab++});bus.on('z:buy',e=>{const d=e?.a&&didOf(e.a);if(d&&e.what in d)d[e.what]++})}

/** Add &podium=1 to hold the first step. view.html?kind=ui&file=results&state=me|lose|few|none|2..6 (people at this screen)|spare3|spare5|night|night4|zspare3 (after and during a Zombies game) */
export async function preview(state){const zn=/^(night|zspare)(\d?)$/.exec(state);if(zn)state=zn[1]==='zspare'?'spare'+(zn[2]||3):zn[2]>1?zn[2]:'few';const np=/^(spare)?([2-6])$/.exec(state);const {makeActor}=await import('../game/state.js');if(!document.querySelector('.face'))document.head.append(h('style','.face{display:block;width:100%;height:100%}.face .eh,.face .ey{display:none}.mood-happy .eo{display:none}.mood-happy .ey{display:inline}'));
 const N=[['Bear','You',0xef4b3f],['Fox','Ziggy',0xff8a2b],['Frog','Gus',0x3fb950],['Duck','Admiral',0xffc629],['Panda','Dumpling',0x9a5bd6],['Cat','Mochi',0x2f8bff],['Bunny','Clover',0xff78b4],['Croc','Chomps',0x19bdb4]],guns=['RayGun','PumpShotgun','RocketLauncher','PewPistol','Longshot','BananaBlaster','Minigun','Vortex'];
 let L=N.map(([char,name,team],i)=>makeActor({char,name,team,isMe:np?i<+np[2]:!i}));if(np){const box=h('div',{id:'seats',style:{position:'absolute',inset:'0'}});root.prepend(box);for(let i=1;i<+np[2];i++)join({kind:'pad',pad:-1});seats[0].device={kind:'kb',pad:-1};layViews(box);seats.forEach((q,i)=>q.actor=L[i]);L=[L[1],L[5],L[0],L[2],L[3],L[4],...L.slice(6)]}if(state==='lose')L=[L[1],L[3],L[0],L[2],...L.slice(4)];if(state==='few')L=L.slice(0,3);
 const cards=(stats.CARDS||[]).map(c=>c.id),mine=state==='none'?[]:state==='few'?cards.slice(0,3):[0,3,3,9,14,14,14,20,26,31].map(i=>cards[i%cards.length]);
 const table=L.map((a,i)=>({a,id:a.id,name:a.name,char:a.char,team:a.team,isMe:a.isMe,rank:i+1,kos:[10,8,7,5,5,3,2,0][i],deaths:[4,6,5,7,6,8,9,10][i],cards:a.isMe?mine.slice(0,np?2+i:99):[],gun:a.isMe&&state!=='none'?'RayGun':'PewPistol',fav:guns[i]}));
 const w=(i,title,blurb)=>({title,blurb,a:L[i],name:L[i].name,char:L[i].char,team:L[i].team,isMe:L[i].isMe});G.me=L.find(a=>a.isMe);G.actors=L;if(np?.[1]){L.forEach((a,i)=>{a.fun={};a.kos=table[i].kos;a.deaths=table[i].deaths;a.alive=i!==2&&i!==5});L[2]._m={hand:['x']};G.match={target:10,time:272};G.phase='play';if(zn){G.mode='zombies';G.Z={round:7};L.forEach((a,i)=>{a.tickets=[1240,60,3310,890,2200,450,700,90][i]})}for(const q of seats){q.el.style.background='#8b98a8';q.el.style.outline='1px solid #333'}self.__res={L,update};update(.3);return}self.__res={vote,seats};
 const awards=[w(1,'Kaboom','6 explosive knockouts. Neighbours complained'),w(0,'Eagle eye','Knocked someone out from 41 m away'),w(2,'Own goal','Blew up their own bottom twice')];if(L[7])awards.push(w(7,'Here for the snacks','Zero knockouts, lovely company'));
 if(zn){G.map={id:'SlopPalace'};save('zbest',{['SlopPalace:'+seats.length]:9});L.length=Math.min(L.length,seats.length+2);const T=L.map((a,i)=>{a.tickets=[1240,4260,310,890,2200,450][i];a.cards=a.isMe?cards.slice(0,3):[];a.gun=guns[i];a.fun={melee:i===2?23:0,blast:0,longest:12,shots:900,hits:i===3?120:500,own:0,jumps:40};return{a,name:a.name,char:a.char,team:a.team,isMe:a.isMe,kos:[142,118,96,61,40,12][i],heads:[58,21,9,4,11,0][i],downs:[1,0,3,6,2,4][i],revives:[1,5,0,1,0,0][i],tickets:[18240,14910,12030,8800,5210,1260][i],doors:[4,1,0,1,0,0][i],boards:[6,31,2,0,14,3][i]}});show({zombies:true,round:12,table:T,time:1690})}
 else {table.forEach((r,i)=>{if(r.isMe&&np)r.story={text:['One knockout short','You had the lead until 3:45','From last at half time to third','Mochi got you 5 times. You got Mochi once'][i%4]}});const foe=L[state==='lose'?0:1];show({winner:L[0],table,awards,time:272,story:np||state==='none'?null:{text:state==='lose'?'You had the lead until 3:45':state==='few'?'Kenji got you 5 times. You got Kenji once':'By one knockout'},duel:np||state==='none'?null:{name:foe.name,char:foe.char,team:foe.team,look:foe.look,them:2,you:1},book:np?null:keep({dry:true,fun:{best:state==='lose'?2:6,longest:41,koBy:{RayGun:7}},won:state!=='lose',name:id=>WEAPONS[id]?.name||id})});if(new URLSearchParams(location.search).has('podium'))next.at=1e9}let t=performance.now();const f=n=>{update(Math.min(.05,(n-t)/1000));t=n;requestAnimationFrame(f)};requestAnimationFrame(f)}
