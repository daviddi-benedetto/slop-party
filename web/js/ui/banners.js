// Everything the game shouts. For one person, inside their own view: the knockout stamp, streaks, who got you. For the whole screen, once: 3-2-1-FIGHT!, match point, the winner, the feed.
// Zombies: no 'who got you', no leader, no winner. A friend goes down, gets up or is out; the last one standing; many at once with one shot; and at the end the night won.
// And the loading picture: the same blue sky as the boot screen and the menu. It moves with CSS animations of transform and opacity only, which run beside the main thread, so it stays even while the map is built.
// Every class here starts with wd- or wl-: an older name, 'st', was also the settings screen's, and every double knockout borrowed its dark backdrop.
import {bus,clamp,pick,save,load} from '../util.js';import {G} from '../game/state.js';import {h,hex,icon,iconSVG} from './kit.js';import {weaponImage} from './cardpics.js';import {WEAPONS} from '../weapons/index.js';
import {seatOf,layout,join,grid} from '../game/seats.js';import {modeOf,MODES} from '../game/modes.js';import {pick as joke} from './jokes.js';import {hudFor} from './hud.js';
const reach=(r,y,c,n=14)=>Array.from({length:n},(_,i)=>`${(r*Math.cos(i*6.2832/n)).toFixed(3)}em ${(y+r*Math.sin(i*6.2832/n)).toFixed(3)}em 0 ${c}`).join(',');
const edge=n=>`text-shadow:0 .025em 0 var(--bs),0 .05em 0 var(--bs),0 .075em 0 var(--bs),${reach(.085,0,'#1d2129',n)},${reach(.085,.075,'#1d2129',n)}`;   // no soft shadow behind the letters: nothing may darken the view
const CSS=`
.wd,.wd-seat{position:absolute;inset:0;overflow:hidden;pointer-events:none;contain:strict}.wd>div,.wd-seat>div{position:absolute}
/* 1em = the smallest text in a view (2.3% of its height, never under 13 px; a little more in a shared screen): nothing below may be under 1em */
.wd-seat{font-size:max(13px,min(calc(var(--vh,1vh)*2.3),calc(var(--vw,1vw)*1.7))*var(--text,1))}.seat:not([data-n="1"])>.wd-seat{font-size:max(13px,min(calc(var(--vh)*3),calc(var(--vw)*2.3))*var(--text,1))}
/* toy letters: a glossy face, a side wall in a darker shade, one ink edge round both */
.wd-t{display:inline-flex;font:400 1em/1.1 var(--num);white-space:pre;letter-spacing:.035em}
.wd-t b{position:relative;display:block;font-weight:400;color:var(--bs);transform-origin:50% 85%;${edge(14)};will-change:transform}.wd-mid .wd-t b{transform-origin:50% 50%;${edge(36)}}
.wd-t b::after{content:attr(data-t);position:absolute;left:0;top:0;color:transparent;text-shadow:none;background:linear-gradient(#fff 14%,var(--bh) 30%,var(--bf) 58%,var(--bl) 92%);-webkit-background-clip:text;background-clip:text}
.wd-pill{display:inline-flex;align-items:center;gap:.5em;padding:.28em .9em .34em;border-radius:1.1em;color:var(--cream-hi);font-weight:600;white-space:nowrap;background:linear-gradient(#4a515f,#31363f 48%);box-shadow:inset 0 .1em 0 rgba(255,255,255,.22),0 .18em 0 #171a20}
/* the whole screen: countdown and match news */
.wd-mid{left:0;right:0;top:42%;height:0;display:flex;align-items:center;justify-content:center}.wd-mid .wd-t{position:absolute;font-size:10rem}.wd-mid .wd-t.wd-go{font-size:min(7.4rem,15vw)}
.wd-mid .wd-t.wd-long{font-size:min(5.6rem,11vw)}.wd-mid .wd-pill{position:absolute;top:6.8rem;font-size:var(--t3)}.wd-ring{position:absolute;width:12rem;height:12rem;border-radius:50%;border:.8rem solid #fff1d6;opacity:0;will-change:transform,opacity}
.wd-top{left:0;right:0;top:14.5vh;font-size:var(--t2);display:flex;flex-direction:column;align-items:center;gap:.4em;text-align:center}.wd-seat .wd-top{top:15%;font-size:1em}
/* the score race (hud.js .race) is the ceiling: --rp is its pixel, --race where it ends with the numbers under the heads. Nothing of ours starts above it, whatever the window and the size of text */
.wd,.wd-seat,.seat{--rp:calc(clamp(.6px,min(100vh/1080,100vw/1700),3px)*var(--rk,1)*min(var(--text,1),1.15));--ry:max(16px,calc(4.6vh + env(safe-area-inset-top)));--race:calc(var(--ry) + var(--rp)*93 + 1.7vh)}
.wd[data-n="3"],.wd[data-n="4"],.wd-seat[data-n="3"],.wd-seat[data-n="4"],.seat[data-n="3"],.seat[data-n="4"]{--rk:.88}.wd[data-n="5"],.wd[data-n="6"],.wd-seat[data-n="5"],.wd-seat[data-n="6"],.seat[data-n="5"],.seat[data-n="6"]{--rk:.62;--ry:max(8px,1.4vh)}
.wd>.wd-top{top:var(--race)}.wd-seat.race>.wd-top{top:max(15%,var(--race))}.wd-seat.race[data-n="2"]>.wd-top{top:24%}
/* the view with the feed: with 3 and more its news starts under the last row. Zombies: the round and the boss have the top (zhud.js) */
.wd-seat.cn:is([data-n="3"],[data-n="4"],[data-n="5"],[data-n="6"])>.wd-top{top:max(var(--race),calc(2.4vh + var(--t2)*4.7))}.wd.zom>.wd-top{top:28vh}.wd-seat.zom>.wd-top{top:30%}
.wd-big{display:flex;flex-direction:column;align-items:center;gap:.4em}.wd-seat .wd-note,.wd-seat .wd-big{max-width:calc(var(--vw,1vw)*94)}
.wd-top .wd-t{font-size:min(var(--t5)*1.12,9vh)}.wd:not([data-n="1"]) .wd-top .wd-t{font-size:min(var(--t5)*1.12,5.5vh)}
.wd[data-n="5"] .wd-big:not(.win),.wd[data-n="6"] .wd-big:not(.win){flex-direction:row;gap:.9em}   /* a crosshair stands right below: side by side is half as high */.wd .wd-top .wd-t.wd-win.wd-win{font-size:min(var(--t6)*1.1,13vh)}.wd-seat .wd-top .wd-t{font-size:2.3em}.wd-top .wd-pill{font-size:1em}
.wd-note{display:flex;align-items:stretch;border-radius:.8em;background:linear-gradient(#fffaf0,#fff1d6 45%);box-shadow:inset 0 .1em 0 #fff,0 .22em 0 var(--cream-side);overflow:hidden}
.wd-note>i{width:.6em;background:linear-gradient(90deg,rgba(255,255,255,.4),transparent 60%),var(--c)}.wd-note>span{padding:.3em 1em .44em .7em;text-align:left}.wd-note b{display:block;font:400 1.34em/1.12 var(--num);color:var(--ink)}.wd-note small{display:block;font:600 1em/1.2 var(--font);color:#5d5344}
/* your knockout: low in the middle, under the crosshair, beside the gun and above the tip strip of zend.js. In a shared screen health and bullets meet in the middle: there it is one low row above them */
.wd-ko{left:0;right:0;bottom:15%;display:flex;flex-direction:column;align-items:center}
.wd-word{font-size:var(--sz,2.1em);margin-bottom:.12em}.wd-word b{translate:0 var(--y);rotate:var(--r)}.wd-row{display:flex;align-items:center;gap:.45em}
.wd-medal{position:relative;width:4em;height:4em}.wd-medal svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.wd-medal .wd-t{position:absolute;inset:0;justify-content:center;align-items:center;font-size:1.54em;rotate:-9deg}
.wd-who{display:flex;flex-direction:column;align-items:flex-start;transform-origin:0 50%}.wd-who em{font:600 1.04em/1.15 var(--font);font-style:normal;color:var(--cream-hi);text-shadow:var(--edge);white-space:nowrap}.wd-who .wd-t{font-size:1.8em;margin:-.04em 0 .04em}
.wd-bits{position:absolute;left:50%;top:50%;width:0;height:0}.wd-bits i{position:absolute;width:1.1em;height:1.1em;margin:-.55em;opacity:0;will-change:transform,opacity}.wd-bits svg{display:block;width:100%;height:100%;overflow:visible}.wd-bits i:first-child{width:5em;height:5em;margin:-2.5em;border-radius:50%;border:.42em solid var(--c)}
.wd-seat[data-n="2"] .wd-ko{bottom:20.5%}.wd-ko.tight{bottom:31.5%}.tight .wd-medal{width:3.2em;height:3.2em}.tight .wd-medal .wd-t{font-size:1.25em}.tight .wd-who .wd-t{font-size:1.6em;margin:0}.tight .wd-who .wd-word{font-size:1.5em}
/* who got you */
.wd-got{left:50%;bottom:10%;display:flex;align-items:center;gap:.25em;padding:.35em 1.15em .5em .5em;translate:-50% 0;border-radius:1em;background:linear-gradient(#4d5563,#353b46 46%);box-shadow:inset 0 .1em 0 #6d7687,inset .42em 0 0 var(--c),0 .26em 0 #171a20;white-space:nowrap}
.wd-pic{width:3.5em;height:3.5em;margin:-.3em .1em -.25em .4em}.wd-pic canvas{width:100%;height:100%;display:block}.wd-pic svg{width:62%;height:62%;margin:19%}
.wd-got b{display:block;font:400 1.5em/1.1 var(--num);color:var(--cream-hi)}.wd-got b i{font-style:normal;color:color-mix(in srgb,var(--c),#fff 34%)}.wd-got em{display:block;font:600 1em/1.2 var(--font);font-style:normal;color:#e6dcc9}
/* the feed */
.wd-feed{right:4.2vw;top:5vh;width:0;height:0;font-size:calc(var(--t2)*1.17);transition:opacity .16s}.wd.race .wd-feed{top:calc(var(--ry) + var(--rp)*52 + 1vh)}.wd[data-n="3"] .wd-feed,.wd[data-n="4"] .wd-feed,.wd[data-n="5"] .wd-feed,.wd[data-n="6"] .wd-feed{font-size:var(--t2);right:1.2vw;top:1.6vh}
.wd-fr{position:absolute;right:0;top:0;height:2em;display:flex;align-items:center;gap:.15em;padding:0 .8em .1em;border-radius:.75em;white-space:nowrap;font:600 1em/1 var(--font);color:var(--cream-hi);background:linear-gradient(rgba(74,81,95,.9),rgba(43,48,57,.9) 48%);box-shadow:inset 0 .09em 0 rgba(255,255,255,.2),0 .15em 0 rgba(20,22,28,.85);transition:transform .22s var(--out),opacity .16s;will-change:transform}
.wd-fr.me{color:var(--ink);background:linear-gradient(#fffaf0,#ffe9bd 48%);box-shadow:inset 0 .1em 0 #fff,0 .16em 0 var(--amber-side)}
.wd-fr span{max-width:8.8em;overflow:hidden;text-overflow:ellipsis;line-height:1.3;color:color-mix(in srgb,var(--c),#fff 42%)}.wd-fr.me span{color:color-mix(in srgb,var(--c),#1d2129 42%)}.wd-fr canvas{width:3em;height:3em;margin:-.6em -.05em}.wd-fr .sp-ico{font-size:1em;margin:0 .22em}.wd-fr em{font-style:normal;margin-left:.3em}.wd-fr [hidden]{display:none!important}
.wd-fr u{text-decoration:none;font:400 .92em/1.4 var(--num);padding:0 .42em;margin:0 .1em;border-radius:.55em;color:var(--ink);background:var(--amber)}
/* cards fill the view: nothing of ours lies on them */
.drafting .wd-seat,.drafting .wd-feed,.drafting .wd-note{opacity:0!important}
/* loading: --b (1% of the width) sizes the logo, the words use the sizes of every screen. .on = showing, .go = leaving */
.wl{--b:clamp(9.5px,min(1vw,1.7778vh),40px);position:absolute;inset:0;z-index:60;overflow:hidden;contain:strict;pointer-events:none;visibility:hidden;color:#2a3450;font:600 var(--t2)/1.3 var(--font)}.wl.on{visibility:visible;pointer-events:auto}.wl:not(.on) *{animation-play-state:paused!important}
.wl-sky,.wl-sky>i{position:absolute;display:block}.wl-sky{inset:0;will-change:opacity;background:linear-gradient(#4f9fe0,#7fbdec 34%,#bfe3fb 66%,#dceefa)}.wl-sky svg,.wl-logo .bt-logo svg{display:block;width:100%;overflow:visible}
.wl-c{left:0;will-change:transform;animation:wl-drift var(--t) linear var(--o) infinite}@keyframes wl-drift{from{transform:translate3d(-45vw,0,0)}to{transform:translate3d(105vw,0,0)}}
.wl-bank{left:-12vw;right:-12vw;will-change:transform;bottom:-18vh;height:78vh;background:radial-gradient(50% 50% at 50% 50%,#f7f3ea 42%,#f3f3f0b0 66%,#eef4f800);animation:wl-sway 9s ease-in-out infinite alternate}
.wl-bank+.wl-bank{bottom:-34vh;height:74vh;background:radial-gradient(34% 50% at 14% 50%,#fff 30%,#fff0),radial-gradient(38% 54% at 50% 56%,#fffdf8 34%,#fff0),radial-gradient(34% 48% at 88% 48%,#fff 30%,#fff0);animation:wl-sway 7s ease-in-out -3s infinite alternate-reverse}@keyframes wl-sway{from{transform:translate3d(-2.2vw,0,0)}to{transform:translate3d(2.2vw,1vh,0)}}
.wl-mode{position:absolute;left:0;right:0;top:5vh;display:flex;justify-content:center;will-change:transform,opacity}.wl-tag{padding:.24em .85em .3em;border-radius:.6em;background:linear-gradient(#ffd272,#ffb52e 60%);box-shadow:0 .17em 0 #c27a0e;font:400 var(--t4)/1.1 var(--num);letter-spacing:.03em;text-transform:uppercase;color:#2a2f3a}.wl-mode{flex-direction:column;align-items:center;gap:.45em}.wl-mode p{margin:0;padding:.16em .8em .22em;border-radius:.6em;background:#fffaf0e0;font:600 var(--t3)/1.25 var(--font);color:#2a3450;text-align:center;text-wrap:balance}.wl-mode p:empty{display:none}
.wl-logo{position:absolute;left:50%;top:42%;width:calc(var(--b)*36);height:calc(var(--b)*22.5);margin:calc(var(--b)*-11.25) 0 0 calc(var(--b)*-18);display:flex;align-items:center;justify-content:center;will-change:transform,opacity}.wl-logo>*{flex:none}
.wl-logo .bt-logo{position:relative!important;left:auto!important;top:auto!important;translate:none!important;width:100%!important}.wl-logo .bt-logo b,.wl-logo .bt-logo i{display:block;font-style:normal}.wl-logo>.slogo{width:100%!important}
.wl-own{display:flex;flex-direction:column;align-items:center;font-size:7.4em;line-height:.86}.wl-own b{animation:wl-hop 2.7s linear calc(var(--i)*.1s) infinite}.wl-own .wd-t+.wd-t{margin-left:.5em}
@keyframes wl-hop{0%,32%,to{transform:none}4%{transform:scale(1.07,.9);animation-timing-function:cubic-bezier(.2,.7,.4,1)}12%{transform:translate3d(0,-.16em,0) scale(.96,1.06) rotate(-3deg);animation-timing-function:cubic-bezier(.6,0,.8,.4)}20%{transform:scale(1.09,.9)}26%{transform:translate3d(0,-.02em,0) scale(.98,1.03)}}
.wl-card{position:absolute;left:5vw;bottom:5vh;width:39vw;box-sizing:border-box;display:flex;gap:.75em;align-items:flex-start;padding:.75em 1.1em .85em .8em;font-size:var(--t3);border-radius:1em;background:linear-gradient(#fffaf0,#fff1d6 45%);box-shadow:inset 0 .12em 0 #fff,0 .3em 0 #d9bd8a,0 .9em 1.6em #2a4a7033;rotate:-1.1deg;color:#2e333d;will-change:transform,opacity}
.wl-card .wl-tag{flex:none;font-size:var(--t3);rotate:-2deg}.wl-card>div{display:grid;flex:1;align-items:center;min-height:2.6em}.wl-card p{grid-area:1/1;margin:0;opacity:0;text-wrap:pretty;line-height:1.24;will-change:opacity,transform;animation:wl-joke 28s linear calc(var(--j)*7s - .3s) infinite}
@keyframes wl-joke{0%{opacity:0;transform:translate3d(0,.5em,0)}1%{opacity:1;transform:none}24%{opacity:1;transform:none}25%{opacity:0;transform:translate3d(0,-.4em,0)}to{opacity:0}}
.wl-load{position:absolute;right:5vw;bottom:5vh;width:26vw;will-change:transform,opacity}.wl-rail{height:.62em;border-radius:1em;overflow:hidden;background:#2a345026;box-shadow:inset 0 .08em .1em #2a345022}.wl-fill{display:block;height:100%;border-radius:1em;background:linear-gradient(#ffd272,#ffb52e 55%,#f59a1b);transform:translate3d(-100%,0,0);will-change:transform}
.wl-load h1{display:flex;align-items:baseline;margin:.3em 0 0;font:400 var(--t5)/1.05 var(--num);color:#1f2a47;white-space:nowrap}.wl-load h1>span{display:flex;gap:.18em;margin-left:.3em}.wl-load h1 i{width:.24em;height:.24em;border-radius:50%;background:#ef5b4c;will-change:transform;animation:wl-dot 1s linear infinite}.wl-load h1 i:nth-child(2){background:#ffb52e;animation-delay:.14s}.wl-load h1 i:nth-child(3){background:#3f9be4;animation-delay:.28s}
@keyframes wl-dot{0%,55%,to{transform:none;animation-timing-function:cubic-bezier(.2,.7,.4,1)}26%{transform:translate3d(0,-150%,0);animation-timing-function:cubic-bezier(.6,0,.8,.4)}}.wl-load p{margin:.1em 0 0;font-size:var(--t2);white-space:nowrap;color:#3d4a6b}
@media (max-aspect-ratio:1/1){.wl{--b:min(2.1vw,14px)}.wl-card,.wl-load{left:6vw;right:6vw;width:auto}.wl-card{bottom:calc(6vh + 5em)}.wl-c{scale:1.8}}
@media (prefers-reduced-motion:reduce){.wl-own b,.wl-load h1 i{animation:none}}`;

const STREAK=[,,'DOUBLE KO','TRIPLE KO','FOURPLAY','HIGH FIVE','SIX APPEAL','OH SHIP','GET A ROOM'],HUE=[,,'#ffb52e','#ff8a2b','#ff6a4a','#ff5fa8','#b06be8','#3b9df0','#35c46a'];
const VERB={melee:['You whacked','You shanked','You slapped'],head:['Right in the face,','You dented','You unscrewed'],explode:['You blew up','You redecorated with','You launched'],burn:['You roasted','You toasted'],stomp:['You sat on','You squashed'],fall:['You yeeted','You dropped'],poison:['You sickened'],chain:['You fried'],any:['You flattened','You spanked','You wrecked','You folded','You clapped','You binned']};
const KIND={burn:'flame',poison:'poison',thorns:'target',stomp:'down',fall:'down',chain:'bolt',drone:'bot'};
const WAY={burn:'by burning you',poison:'with something nasty',thorns:'You hit them. It hurt you',stomp:'by sitting on your head',fall:'You had help falling',chain:'with a nasty shock'};
let E=null,M={led:null,chain:new Map(),feed:[],lastV:''};
const alone=()=>G.seats.length<2,called=a=>a.isMe&&alone()?'You':a.name;   // several people here: nobody is just 'you'
const css=(c,p,w='#fff')=>`color-mix(in srgb,${c},${w} ${p}%)`;
/** Moulded letters; each one can move by itself. */
const toy=(t,c='#ffb52e',cls='')=>{c=hex(c);return h('span.wd-t',{class:cls,'aria-label':t,style:{'--bf':c,'--bh':css(c,45),'--bl':css(c,18,'#7a2a00'),'--bs':css(c,48,'#2a1400')}},[...t].map(x=>h('b',{data:{t:x}},x)))};
const an=(el,k,o)=>el.animate(k,typeof o==='number'?{duration:o,fill:'both',easing:'cubic-bezier(.2,.8,.2,1)'}:{fill:'both',easing:'cubic-bezier(.2,.8,.2,1)',...o});
const slam=(el,ms=230,from=2.5,delay=0)=>an(el,[{transform:`scale(${from})`,opacity:0,easing:'cubic-bezier(.6,0,1,.6)'},{transform:'scale(1.14,.8)',opacity:1,offset:.42},{transform:'scale(.95,1.09)',offset:.68},{transform:'none',opacity:1}],{duration:ms,delay,easing:'ease-out'});
/** Letters jump up from below, one after the other: they never lie over the view while they come. */
const hop=(t,step=26,ms=330)=>[...t.children].forEach((b,i)=>an(b,[{transform:'translateY(.7em) scale(1.3,.1)',opacity:0},{transform:'translateY(.3em) scale(.8,1.1)',opacity:1,offset:.14},{transform:'translateY(-.42em) scale(.92,1.2)',offset:.42,easing:'cubic-bezier(.6,0,1,.6)'},{transform:'scale(1.2,.76)',offset:.68},{transform:'translateY(-.07em) scale(.96,1.07)',offset:.84},{transform:'none',opacity:1}],{duration:ms,delay:i*step,easing:'ease-out'}));
const gone=(el,ms=150,k=[{transform:'none',opacity:1},{transform:'scale(.7) translateY(.6em)',opacity:0}],delay=0)=>{an(el,k,{duration:ms,delay,easing:'ease-in',fill:'forwards'}).onfinish=()=>el.remove()};
let hold=0;const timers=new Set(),after=(ms,f)=>{if(hold)return 0;const t=setTimeout(()=>{timers.delete(t);f()},ms);timers.add(t);return t},drop=t=>{clearTimeout(t);timers.delete(t)};
const gun=n=>/^(the|twins|throwing)/i.test(n)?n:'the '+n;

// ---- weapon photos: one source per weapon, copied into the small pictures when it is developed
const SRC={},src=id=>SRC[id]||=weaponImage(id,256),waiting=new Map();
function photo(cv,id){const s=src(id),g=cv.getContext('2d');g.clearRect(0,0,cv.width,cv.height);if(s.classList.contains('ready')){g.imageSmoothingQuality='high';g.drawImage(s,0,0,cv.width,cv.height);waiting.delete(cv)}else waiting.set(cv,id)}
/** What did it, as [weapon id or null, icon]. A knife or a burn is not the gun in the hand. */
function cause(e){const k=e.kind;if(e.fall||k==='fall')return[null,'down','fall'];if(KIND[k])return[null,KIND[k],k];const id=e.def?.id;if(e.melee&&e.def?.cls!=='melee')return[null,'knife','melee'];return id&&WEAPONS[id]?[id,'gun',e.melee?'melee':e.head?'head':k==='explode'||e.def.proj?.explode?'explode':'any']:[null,k==='explode'?'boom':'gun',k==='explode'?'explode':'any']}
const picture=c=>{if(c[0]){const v=h('canvas');v.width=v.height=160;photo(v,c[0]);return h('div.wd-pic',v)}return h('div.wd-pic',icon(c[1],{color:true,outline:true}))};

// ---- one set of messages per person, inside their view
const STAR='<svg viewBox="0 0 32 32"><path d="M16 2l4 9 10 1-7.500 6.500L25 29l-9-5-9 5 2.500-10.500L2 12l10-1z" fill="var(--c)" stroke="#1d2129" stroke-width="3" stroke-linejoin="round"/></svg>';
function panel(s){let p=s._words;if(!p){p=s._words={ko:h('div.wd-ko'),got:h('div.wd-got',{hidden:true}),top:h('div.wd-top'),bits:Array.from({length:13},(_,i)=>h('i',i?{html:STAR}:null)),q:[],now:null,pend:null};p.el=h('div.wd-seat',p.top,p.ko,p.got)}
 const home=s.el||E.el;if(p.el.parentNode!==home)home.append(p.el);return p}
const panels=f=>{for(const s of G.seats)if(s._words)f(s._words)};

// ---- 3, 2, 1, FIGHT!
function count(n){const mid=E.mid;for(const o of[...mid.querySelectorAll('.wd-t')])o.remove();
 if(n>0){const t=toy(String(n),['','#6cc04a','#ffb52e','#ef4b3f'][n]);mid.append(t);slam(t,260,2.2);ring(.9);an(t,[{transform:'none',opacity:1},{transform:'scale(.35)',opacity:0}],{duration:130,delay:640,easing:'ease-in',fill:'forwards'});
  if(!E.goal&&G.match?.target>0){mid.append(E.goal=h('div.wd-pill',icon('target',{color:true}),`First to ${G.match.target} knockouts`));an(E.goal,[{transform:'translateY(1.5em)',opacity:0},{transform:'none',opacity:1}],260)}return}
 if(E.goal){gone(E.goal,120);E.goal=null}
 const zom=G.mode==='zombies',t=toy(zom?'HOLD OUT!':'FIGHT!','#ffb52e',zom?'wd-long':'wd-go');mid.append(t);const L=[...t.children],c=(L.length-1)/2;ring(1.5);   // half a second, then the letters fly apart and the view is free
 L.forEach((b,i)=>an(b,[{transform:'scale(2)',opacity:0,easing:'cubic-bezier(.6,0,1,.6)'},{transform:'scale(1.2,.78)',opacity:1,offset:.12},{transform:'scale(.94,1.1)',offset:.2},{transform:'none',offset:.3},{transform:'none',opacity:1,offset:.56,easing:'cubic-bezier(.5,0,1,.6)'},{transform:`translate(${(i-c)*1.5}em,${-.6-.14*Math.abs(i-c)}em) rotate(${(i-c)*17}deg) scale(1.3)`,opacity:0}],{duration:740,delay:i*14,easing:'linear'}));
 after(860,()=>t.remove())}
const ring=s=>an(E.ring,[{transform:'scale(.3)',opacity:.9},{transform:`scale(${s*1.5})`,opacity:0}],380);

// ---- match news, above the crosshair. One at a time per place (the whole screen, or one person's view); big news jumps the queue.
// `keep`: it stands at least 1.2 seconds before other small news may take its place. With 5 and 6 people the view in the middle lies right under the news for the room: its own news waits for that (L.mid).
function news(L,o){const n=L.now;if(!o.big&&(n&&(n.big||n.keep&&performance.now()-n.at<1200)||L.mid&&E.now)){if(L.q.length<2)L.q.push(o);return}if(n)close(L,n,90);
 if(L===E)panels(p=>{if(p.mid&&p.now)close(p,p.now,90)});o.at=performance.now();
 const el=o.big?h('div.wd-big'+(o.win?'.win':''),toy(o.text,o.color,o.win?'wd-win':''),o.sub&&h('div.wd-pill',o.sub)):h('div.wd-note',{style:{'--c':hex(o.color||'#ffb52e')}},h('i'),h('span',h('b',o.text),o.sub&&h('small',o.sub)));
 free(L.top);L.top.append(el);const parts=o.big?[...el.children]:[el];o.el=el;o.parts=parts;L.now=o;
 if(o.big){hop(parts[0],18);if(parts[1])an(parts[1],[{transform:'translateY(-1em) scaleX(.6)',opacity:0},{transform:'none',opacity:1}],{duration:200,delay:200})}
 else an(el,[{transform:'translateY(-2.4em) scale(.8)',opacity:0},{transform:'translateY(.35em) scale(1.05,.93)',opacity:1,offset:.6},{transform:'none',opacity:1}],240);
 if(o.time!==0)o.tm=after((o.time||1.25+(o.text.length+(o.sub||'').length)*.022)*1000,()=>{close(L,o);const next=l=>{const x=l.q.shift();if(x)news(l,x)};next(L);if(L===E&&!E.now)panels(p=>{if(p.mid&&!p.now)next(p)})})}
function close(L,o,ms=150){drop(o.tm);if(L.now===o)L.now=null;o.el.style.position='absolute';for(const p of o.parts)gone(p,ms,[{transform:'none',opacity:1},{transform:'translateY(-1.6em) scale(.86)',opacity:0}]);after(ms+60,()=>o.el.remove())}

// ---- your knockout: a medal slams down, the name comes out from behind it. Two and more: the medal takes the streak's colour, the word hops in on an arc, stars fly
const BURST=(()=>{let d='';for(let i=0;i<28;i++){const r=i%2?39:48,a=i*Math.PI/14;d+=(i?'L':'M')+(50+r*Math.cos(a)).toFixed(1)+' '+(50+r*Math.sin(a)).toFixed(1)}return d+'z'})();
const MEDAL=`<svg viewBox="0 0 100 100"><g stroke-linejoin="round"><path d="${BURST}" transform="translate(0 7)" fill="color-mix(in srgb,var(--m),#1d0a04 45%)" stroke="#1d2129" stroke-width="9"/><path d="${BURST}" fill="var(--m)" stroke="#1d2129" stroke-width="9"/><path d="${BURST}" fill="var(--m)" stroke="color-mix(in srgb,var(--m),#fff 40%)" stroke-width="2.500"/><circle cx="50" cy="50" r="31" fill="color-mix(in srgb,var(--m),#3a0a04 18%)"/><circle cx="50" cy="51.500" r="31" fill="none" stroke="color-mix(in srgb,var(--m),#fff 45%)" stroke-width="2"/></g></svg>`;
function stamp(P,e,n){const c=cause(e),v=e.v;let verbs=VERB[c[2]]||VERB.any,verb=pick(verbs);if(verb===M.lastV)verb=verbs[(verbs.indexOf(verb)+1)%verbs.length];M.lastV=verb;
 const k=Math.min(n,8),hue=HUE[k]||'#ef4b3f';const tight=G.seats.length>2;P.ko.replaceChildren();free(P.ko);P.ko.classList.toggle('tight',tight);drop(P.koT);const medal=h('div.wd-medal',{html:MEDAL,style:{'--m':hue}},toy('KO','#fff1d6')),name=toy(v.name,v.team);
 const held=c[0]&&c[0]===e.a?.weapon?.def?.id;                       // the gun in your hands needs no caption
 const wall=e.bank>0&&(e.bank>1?`off ${e.bank} walls`:'off the wall'),how=wall||(held?'':c[0]?'with '+gun(WEAPONS[c[0]].name):c[2]==='melee'?'with a knife':c[2]==='fall'?'off the map':''),who=h('div.wd-who',!(tight&&(n>1||G.seats.length>4))&&h('em',verb),name,!tight&&how&&h('em',how)),row=h('div.wd-row',medal,who);
 if(n>=2){const st=toy(STREAK[k]+(n>8?' x'+n:'')+'!',hue,'wd-word'),L=[...st.children],m=(L.length-1)/2;if(!tight)st.style.setProperty('--sz',1.95+.13*k+'em');L.forEach((b,i)=>{const q=(i-m)/m;if(tight)return;b.style.setProperty('--y',(q*q*.3).toFixed(3)+'em');b.style.setProperty('--r',(q*9).toFixed(1)+'deg')});tight?who.prepend(st):P.ko.append(st);hop(st,22);
  medal.prepend(h('div.wd-bits',P.bits));P.bits.forEach((b,i)=>{b.style.setProperty('--c',i%3===1?'#fff1d6':hue);if(!i){an(b,[{transform:'scale(.5)',opacity:1},{transform:`scale(${1.5+.12*k})`,opacity:0}],{duration:420,delay:80});return}if(i>4+k){b.getAnimations().forEach(x=>x.cancel());return}
   const a=i/(4+k)*6.283+.4,r=4.2+1.1*(i%2)+.2*k,x=Math.cos(a)*r*1.25,y=Math.sin(a)*r*.62;an(b,[{transform:'scale(.2)',opacity:0},{transform:`translate(${x*.7}em,${y*.7-.9}em) rotate(${i*50}deg) scale(1.15)`,opacity:1,offset:.4,easing:'ease-in'},{transform:`translate(${x}em,${y+1}em) rotate(${i*120}deg) scale(.3)`,opacity:0}],{duration:620,delay:90})})}
 P.ko.append(row);slam(medal,210,1.9);an(who,[{transform:'translateX(-2.4em) scaleX(.5)',opacity:0},{transform:'translateX(.3em) scaleX(1.05)',opacity:1,offset:.6},{transform:'none',opacity:1}],{duration:230,delay:70});
 const all=[...P.ko.children];P.koT=after(n>=2?1650:1250,()=>all.forEach(x=>gone(x,160)))}
function gotMe(P,e){const a=e.a&&e.a!==e.v?e.a:null,c=cause(e),g=P.got;let t,s;
 if(a){t=[h('i',a.name),' got you'];s=c[0]?'with '+gun(WEAPONS[c[0]].name)+(e.head?', right in the face':''):c[2]==='melee'?'with a knife. Rude':WAY[c[2]]||'somehow'}
 else if(c[2]==='fall'){t=['You fell off'];s='The floor was right there'}else{t=['You got yourself'];s='Nobody else to blame'}
 g.style.setProperty('--c',hex(a?a.team:0xffb52e));g.replaceChildren(picture(c),h('span',h('b',t),h('em',s)));free(g);g.hidden=false;
 an(g,[{scale:'1.3',opacity:0},{scale:'.94 1.04',opacity:1,offset:.6},{scale:'1',opacity:1}],220);drop(P.gotT);P.gotT=after(3400,()=>ungot(P))}
function ungot(P){drop(P.gotT);if(P.got.hidden)return;an(P.got,[{opacity:1},{opacity:0}],140).onfinish=()=>{P.got.hidden=true}}

// ---- the feed: a few rows, reused for ever. Fewer when several people share the screen: each of them already sees their own news
const LIFE=5.5,OTHER=3.5,mine=(...L)=>L.some(a=>a&&(a.isMe||seatOf(a))),rowsMax=()=>innerHeight<480?2:[3,3,2,2,2,2,2][G.seats.length]||2;   // news about somebody here stays longer
function feed(e,n){const a=e.a&&e.a!==e.v?e.a:null,v=e.v,c=cause(e);let r=E.rows.find(x=>x.t<=0)||M.feed[M.feed.length-1];const i=M.feed.indexOf(r);if(i>=0)M.feed.splice(i,1);
 r.t=r.life=mine(a,v)?LIFE:OTHER;r.a=a;r.A.hidden=!a;if(a){r.A.textContent=called(a);r.A.style.setProperty('--c',hex(a.team))}r.V.textContent=called(v);r.V.style.setProperty('--c',hex(v.team));r.W.hidden=true;
 r.el.classList.toggle('me',alone()&&!!(a?.isMe||v.isMe));r.pic.hidden=!c[0];r.ico.hidden=!!c[0];if(c[0])photo(r.pic,c[0]);else r.ico.innerHTML=iconSVG(c[1],{color:true,outline:true});r.head.hidden=!e.head;r.n.hidden=n<2;r.n.textContent='x'+n;
 r.el.hidden=false;r.el.style.opacity=1;M.feed.unshift(r);M.feed.forEach((x,k)=>{x.el.style.transform=`translateY(${k*2.5}em)`;if(k>=rowsMax()&&x.t>.25){x.t=.25;x.el.style.opacity=0}});
 an(r.el,[{translate:'60% 0',opacity:0},{translate:'-3% 0',opacity:1,offset:.65},{translate:'0 0',opacity:1}],{duration:260,fill:'none'})}
/** A row in plain words, for things that are no knockout: [who] picture [whom] words. */
function tell(a,ic,v,words){const r=E.rows.find(x=>x.t<=0)||M.feed[M.feed.length-1],i=M.feed.indexOf(r);if(i>=0)M.feed.splice(i,1);r.t=r.life=mine(a,v)?LIFE:OTHER;r.a=null;r.A.hidden=!a;if(a){r.A.textContent=called(a);r.A.style.setProperty('--c',hex(a.team))}r.V.textContent=called(v);r.V.style.setProperty('--c',hex(v.team));
 r.W.textContent=words||'';r.W.hidden=!words;r.pic.hidden=r.head.hidden=r.n.hidden=true;r.ico.hidden=false;r.ico.innerHTML=iconSVG(ic,{color:true,outline:true});r.el.classList.toggle('me',alone()&&!!(a?.isMe||v.isMe));r.el.hidden=false;r.el.style.opacity=1;M.feed.unshift(r);M.feed.forEach((x,k)=>{x.el.style.transform=`translateY(${k*2.5}em)`;if(k>=rowsMax()&&x.t>.25){x.t=.25;x.el.style.opacity=0}});
 an(r.el,[{translate:'60% 0',opacity:0},{translate:'-3% 0',opacity:1,offset:.65},{translate:'0 0',opacity:1}],{duration:260,fill:'none'})}
function mark(a,n){const r=M.feed[0];if(r&&r.a===a&&r.t>r.life-.05){r.n.hidden=false;r.n.textContent='x'+n}}

// ---- Zombies
const BIG=6,PAUSE=9;
/** Knockouts close together add up; a third of a second after the last one it is told, if it was a crowd. */
function many(P){P.sum=(P.sum||0)+1;P.sumT=.34}
function atOnce(P){const n=P.sum,t=performance.now();P.sum=0;if(n<BIG||t<(P.rest||0))return;P.rest=t+PAUSE*1000;const w=toy(n+' AT ONCE!',HUE[Math.min(8,2+(n/4|0))],'wd-word');w.style.setProperty('--sz',Math.min(2.6,1.7+n*.04)+'em');drop(P.koT);P.ko.classList.toggle('tight',G.seats.length>2);free(P.ko);P.ko.replaceChildren(w);hop(w,18);P.koT=after(1300,()=>gone(w,160))}
function nightOver(text){const n=G.Z?.round|0;clear();M.dawn=true;news(E,{big:1,win:1,text,color:'#ffb52e',sub:n?`You made it to round ${n}`:'',time:0})}
/** One person: their view is the whole screen, so there is one queue for both. */
const own=s=>alone()?E:panel(s);
const crew=()=>G.actors.filter(a=>a.side==='sofa'),up=a=>a.alive&&!a.down&&!a.out;
/** The same line in the view of everybody on the team but one. */
const others=(not,o)=>{for(const s of G.seats)if(s.actor&&s.actor!==not&&up(s.actor))news(own(s),{...o,big:0})};
/** One left on their feet: that person hears it, once until somebody is up again. */
function lastOne(){const L=crew(),U=L.filter(up);if(L.length<2||U.length!==1){M.last=null;return}const a=U[0],s=seatOf(a);if(M.last===a)return;M.last=a;if(s)news(own(s),{big:1,text:'LAST ONE STANDING',color:'#ff8a2b',sub:L.some(x=>x.down)?'Help somebody up':'Hold out until the round ends',time:2.2})}
function zombies(){const on=(n,f)=>bus.on(n,e=>{if(E&&e&&G.mode==='zombies'&&(G.phase==='play'||n==='z:over'))f(e)});
 bus.on('z:start',()=>{M.dawn=false;M.last=null});on('z:over',()=>nightOver('THE NIGHT WON'));
 const be=(a,w)=>(called(a)==='You'?'are ':'is ')+w;
 on('z:gift',({a,to,n})=>{if(!a||!to||a===to)return;const s=seatOf(to),g=seatOf(a);if(s)news(own(s),{text:`A gift from ${called(a)}`,sub:n>0?`${n} tickets, all yours`:'',color:a.team,time:1.7});if(g)news(own(g),{text:`${called(to)} says thanks`,color:to.team,time:1.5})});
 on('z:down',({a})=>{tell(null,'down',a,be(a,'down'));others(a,{text:called(a)+' is down',sub:'Help them up',color:a.team,time:1.9});lastOne()});
 on('z:up',({a,by})=>{const s=seatOf(a);M.last=null;if(by&&by!==a){tell(by,'heart',a);if(s)news(own(s),{text:called(by)+' helped you up',color:by.team,time:1.7})}else{tell(null,'heart',a,be(a,'up again'));if(s)news(own(s),{text:'You are up again',color:a.team,time:1.5})}lastOne()});
 on('z:out',({a})=>{const s=seatOf(a);tell(null,'skull',a,be(a,'out'));if(s)news(own(s),{text:'You are out',sub:'You come back when the round ends',color:a.team,time:4});lastOne()})}

// ---- wiring
function clear(){if(!E)return;for(const t of timers)clearTimeout(t);timers.clear();M.led=null;M.chain.clear();E.q.length=0;E.now=null;E.top.replaceChildren();panels(p=>{p.q.length=0;p.now=p.pend=null;p.sum=0;p.rest=0;p.top.replaceChildren();p.ko.replaceChildren();p.got.hidden=true});for(const o of[...E.mid.querySelectorAll('.wd-t,.wd-pill')])o.remove();E.goal=null;for(const r of E.rows){r.t=0;r.el.hidden=true}M.feed.length=0;seated()}
const seated=()=>{const n=G.seats.length;E.el.dataset.n=n;for(const s of G.seats){const p=panel(s),v=s.view||{};p.el.dataset.n=n;p.el.classList.toggle('cn',n>1&&s===corner());p.top1=n>1&&!(v.y>0);p.mid=n>4&&p.top1&&Math.abs(v.x+v.w/2-.5)<.01}raced(true)};
/** Is the race on the screen? Then everything of ours in the upper views starts below it. */
const raced=force=>{const n=G.seats.length,on=G.mode==='rounds'&&G.match?.target>0&&n!==3&&n!==5,zom=G.mode==='zombies';if(on===E.race&&zom===E.zom&&!force)return;E.race=on;E.zom=zom;E.el.classList.toggle('race',on);E.el.classList.toggle('zom',zom);panels(p=>{p.el.classList.toggle('race',on&&!!p.top1);p.el.classList.toggle('zom',zom)});
 for(const s of G.seats)s.el?.style.setProperty('--tip',zom||n<2?'0px':s===corner()?n>2?'max(var(--race),calc(2.4vh + var(--t2)*4.7))':'calc(var(--ry) + var(--rp)*52 + 1vh + var(--t2)*5.7)':on&&s._words?.[n>4?'mid':'top1']?'var(--race)':'0px')};   // where the free part of a view begins, for the tips of zend.js: below the race, and below the feed
/** A tip of zend.js comes or stands where our words are: ours give way, so both can be read. The stamp and 'got you' go above it, news to the nearer free side of it. */
const free=b=>{if(b._tip){b.style.top=b.style.bottom='';b._tip=null}};
function dodge(s,P){let tip=null;for(const t of E.tips)if(!t.classList.contains('bye')&&(t.parentNode===s.el||alone())){tip=t;break}if(!tip)return;
 const L=own(s),t=tip.offsetTop,u=t+tip.offsetHeight,H=P.el.offsetHeight,g=H*.014,way=(b,c,f)=>{if(!c||b._tip===tip)return;const y=b.offsetTop,z=b.offsetHeight;if(y+z+g<=t||y>=u+g)return;f(y,z);b._tip=tip},over=b=>()=>{b.style.bottom=H-t+g+'px'};
 way(P.ko,P.ko.firstChild,over(P.ko));way(P.got,!P.got.hidden,over(P.got));
 way(L.top,L.now,(y,z)=>{const up=t-g-z,min=E.race&&(L===E||P.top1)||s===corner()?y:H*.04;L.top.style.top=(up>=min?up:u+g)+'px'});
 if(P.mid)way(E.top,E.now,()=>{E.top.style.top=u+g+'px'})}
/** What you just got, in the first moment back in the arena: name, how many of them, and what it does. */
let card=null;const place=a=>{const s=!alone()&&a&&seatOf(a);return s?panel(s):E};
function got(e){const s=seatOf(e?.a);if(!s||!card||G.mode!=='rounds'||G.phase!=='play')return;const i=card(e.id),n=(e.a.cards||[]).filter(x=>x===e.id).length,d=(i.line||i.text||'').replace(/\s*\n\s*/g,', ').trim(),x={text:i.name+(n>1?' x'+n:''),sub:d,color:i.c},hud=hudFor(s);
 hud?hud.on.word(x):news(place(e.a),{...x,time:2.4,keep:1})}
export function init(root){if(E)return;import('./draft.js').then(m=>{card=m.cardInfo}).catch(()=>{});bus.on('card',got);document.head.append(h('style',CSS));E={q:[],now:null,tips:document.getElementsByClassName('zt')};
 E.rows=Array.from({length:7},()=>{const r={t:0,a:null,A:h('span'),V:h('span'),pic:h('canvas'),ico:h('div'),head:h('div',icon('target',{color:true,outline:true})),n:h('u'),W:h('em')};r.pic.width=r.pic.height=112;r.el=h('div.wd-fr',{hidden:true},r.A,r.n,r.pic,r.ico,r.head,r.V,r.W);return r});
 root.append(E.el=h('div.wd',{'aria-live':'polite'},E.feed=h('div.wd-feed',E.rows.map(r=>r.el)),E.top=h('div.wd-top'),E.mid=h('div.wd-mid',E.ring=h('div.wd-ring'))));seated();picture0(root);
 for(const n of['join','leave','seats'])bus.on(n,seated);
 bus.on('countdown',e=>count(e.n));
 // a knockout and its streak arrive in either order in the same step: the stamp is made once, at the next picture (update)
 bus.on('streak',e=>{M.chain.set(e.a,{n:e.n,at:performance.now()});mark(e.a,e.n);const s=seatOf(e.a),P=s&&panel(s);if(P?.pend)P.pend.n=e.n});
 bus.on('ko',e=>{if(!e?.v)return;const ch=M.chain.get(e.a),n=ch&&performance.now()-ch.at<40?ch.n:1,v=seatOf(e.v),a=e.a!==e.v&&seatOf(e.a);if(e.v.isMe&&G.mode==='practice')return;
  if(G.mode==='zombies'){if(e.v.horde&&a)many(panel(a));return}                                          // a horde falls by the dozen: only many at once are news; people go down, see below
  feed(e,n);
  if(v){const P=panel(v);P.pend=null;P.ko.replaceChildren();gotMe(P,e)}if(a)panel(a).pend={e,n}});
 zombies();
 bus.on('matchpoint',e=>{if(G.mode==='zombies')return;const you=e.a.isMe&&alone();news(E,{big:1,text:e.text||'MATCH POINT',color:e.a.team,sub:e.sub||(you?'One more and you win':`Stop ${e.a.name}!`),time:2.3})});
 bus.on('lead',e=>{if(G.mode==='zombies')return;const was=M.led;M.led=e.a;const you=e.a.isMe&&alone();news(E,e.text?{big:e.big?1:0,text:e.big?e.text.toUpperCase():e.text,sub:e.sub||'',color:e.a.team,time:2.2,keep:1}:you?{big:1,text:'YOU LEAD',color:e.a.team,time:1.4}:{text:`${e.a.name} took the lead`,sub:was?.isMe&&alone()?'From you. Take it back':'',color:e.a.team})});
 bus.on('notice',e=>{if(!e?.text)return;news(place(e.a),{...e,big:0})});
 bus.on('finalko',e=>{if(G.mode==='zombies'){if(!M.dawn)nightOver('GOOD NIGHT');return}clear();if(e?.a)news(E,{big:1,win:1,text:e.a.isMe&&alone()?'YOU WIN!':e.a.name.toUpperCase()+' WINS',color:e.a.team,time:0})});
 const his=(e,f)=>{const s=e?.seat||seatOf(e?.a);if(s?._words)f(s._words)};
 bus.on('draft',e=>his(e,P=>ungot(P)));bus.on('drafted',e=>his(e,ungot));bus.on('spawn',e=>his(e,P=>{ungot(P);if(!e.podium){P.pend=null;P.ko.replaceChildren()}}));
 bus.on('pause',e=>{const v=e?.on?'hidden':'';E.el.style.visibility=v;panels(p=>p.el.style.visibility=v)});for(const n of['menu','matchend','levelready'])bus.on(n,clear)}
/** The person whose view holds the top right corner, where the feed is: while cards fill that view, the feed steps aside. */
const corner=()=>G.seats[Math.min(G.seats.length,grid(G.seats.length)[0])-1];
export function update(dt){if(!E)return;raced();const aside=!!corner()?.draft;if(aside!==E.aside)E.feed.style.opacity=(E.aside=aside)?0:1;
 for(const s of G.seats){const P=s._words,q=P?.pend;if(q){P.pend=null;stamp(P,q.e,q.n)}if(P?.sum&&(P.sumT-=dt)<=0)atOnce(P);if(P&&E.tips.length)dodge(s,P)}
 for(let i=M.feed.length-1;i>=0;i--){const r=M.feed[i];if((r.t-=dt)<=0){r.el.hidden=true;M.feed.splice(i,1)}else if(r.t<.25)r.el.style.opacity=0}
 if(waiting.size)for(const[cv,id]of waiting)if(SRC[id].classList.contains('ready')||!cv.isConnected){if(cv.isConnected)photo(cv,id);else waiting.delete(cv)}}

// ---------------------------------------------------------------- loading
const PUFF=[[74,136,58],[132,108,73],[200,88,87],[266,108,71],[330,134,60],[164,142,67],[234,146,67]],FLAT=[[60,140,46],[116,122,58],[184,106,70],[250,118,60],[318,126,54],[356,142,38],[150,148,50],[220,150,54]];
const cloud=(P,w,top,o,t,at)=>{const g=(c,dy,k)=>`<g fill="url(#${c})">${P.map(([x,y,r])=>`<circle cx="${x}" cy="${y-dy}" r="${r*k}"/>`).join('')}</g>`;return h('i.wl-c',{style:{width:w+'vw',top:top+'vh',opacity:o,'--t':t+'s','--o':-at+'s'},html:`<svg viewBox="0 0 400 180">${g('wl-s',0,1)}${g('wl-w',15,.91)}</svg>`})};
const DEFS=`<svg width="0" height="0" style="position:absolute"><defs><radialGradient id="wl-w"><stop stop-color="#fff"/><stop offset=".45" stop-color="#fff" stop-opacity=".94"/><stop offset=".75" stop-color="#fff" stop-opacity=".4"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><radialGradient id="wl-s"><stop stop-color="#c3dbef"/><stop offset=".5" stop-color="#c9dff1" stop-opacity=".8"/><stop offset="1" stop-color="#d5e6f3" stop-opacity="0"/></radialGradient></defs></svg>`;
const L={},STEP=[[0,'Building the arena'],[.5,'Sweeping up the confetti'],[.65,'Teaching the bots to walk'],[.8,'Polishing the sun'],[.9,'Handing out the guns'],[1,'Go go go']],NIGHT=[[0,'Unlocking the palace'],[.5,'Looking for the light switch'],[.65,'Waking up the guests'],[.8,'Hanging up the moon'],[.9,'Boarding up the windows'],[1,'They are here']];
/** Built once at the start and kept hidden, so showing it costs one picture. The logo is js/ui/logo.js, else the boot screen's, else plain toy letters. */
function picture0(root){const own=()=>{let i=0;const w=(t,c)=>{const e=toy(t,c);for(const b of e.children)b.style.setProperty('--i',i++);return e};return h('div.wl-own',w('SLOP','#fff1d6'),w('PARTY','#ff5a52'))};
 const B=document.getElementById('boot'),bl=B?.querySelector('.bt-logo');let mark=null;if(bl){mark=h('div',[...B.querySelectorAll('svg[width="0"]')].map(x=>x.cloneNode(true)),bl.cloneNode(true));mark.style.cssText='width:100%';mark.querySelectorAll('[id^="bt-"]').forEach(x=>x.removeAttribute('id'))}
 L.el=h('div.wl',{role:'status'},L.sky=h('div.wl-sky',{html:DEFS},cloud(PUFF,40,-6,.95,60,8),cloud(FLAT,24,13,.8,85,50),cloud(PUFF,29,3,.85,72,44),cloud(FLAT,34,29,.9,52,30),cloud(PUFF,19,37,.7,95,72),h('i.wl-bank'),h('i.wl-bank')),L.logo=h('div.wl-logo',mark||own()),
  L.mode=h('div.wl-mode',L.tag=h('b.wl-tag'),L.line=h('p')),L.card=h('div.wl-card',h('b.wl-tag','Joke'),h('div',L.jokes=[0,1,2,3].map(j=>h('p',{style:{'--j':j}})))),L.load=h('div.wl-load',h('div.wl-rail',L.fill=h('i.wl-fill')),h('h1',L.name=h('b'),h('span',h('i'),h('i'),h('i'))),L.step=h('p')));
 root.append(L.el);import('./logo.js').then(m=>{const w=Math.round(Math.min(innerWidth*.36,innerHeight*.62)),e=m.logo({w});if(e)L.logo.replaceChildren(e)}).catch(()=>{})}
const painted=()=>new Promise(r=>{let n=0;const f=()=>++n>2?r():requestAnimationFrame(f);requestAnimationFrame(f);setTimeout(r,500)});
// The bar is one long animation, planned from how long this map took last time: it glides to 88% in that time, then ever slower towards 98%. Real progress only makes it run faster or slower, so it cannot jump or stop, even while nothing else moves.
const SPAN=5,where=x=>x<1?.03+.85*x**.92:.88+.1*(1-Math.exp(-(x-1)*1.3)),shift=p=>`translate3d(${((p-1)*100).toFixed(2)}%,0,0)`,at=()=>where((+L.run?.currentTime||0)/L.T);
/** A first start on this map compiles its looks once: whoever waits longer than ten seconds hears why. */
const late=()=>L.first&&performance.now()-L.t0>1e4?'First time here takes longer. The next one is quick':'';
/** loading(0..1, map name, mode name): the first call shows the picture and returns a promise, done when it is really on the screen. Later calls steer the bar. */
export function loading(p=0,map,mode){p=clamp(p,0,1);let first=null;
 if(!L.on){clear();for(const id in WEAPONS)src(id);L.on=true;L.t0=performance.now();for(const x of[L.sky,L.logo,L.mode,L.card,L.load])x.getAnimations().forEach(y=>y.id==='bye'&&y.cancel());
  const known=load('loadMs',{}),all=Object.values(known);L.key=(map||'?')+(G.level?.map?.name===map?' again':'')+G.seats.length;L.T=clamp(known[L.key]||(all.length?Math.max(9000,all.reduce((a,b)=>a+b)/all.length*1.5):22000),900,60000);L.first=!known[L.key];
  L.zom=/zombie/i.test(mode||'');L.tag.textContent=/practice/i.test(mode||'')?modeOf('practice').name:mode||'';L.mode.hidden=!mode;L.line.textContent=MODES.find(m=>m.name===L.tag.textContent)?.line||'';L.name.textContent=map||'Slop Party';for(const j of L.jokes)j.textContent=joke();
  L.run?.cancel();L.run=L.fill.animate(Array.from({length:41},(_,i)=>({transform:shift(where(i/40*SPAN))})),{duration:L.T*SPAN,fill:'both',easing:'linear'});L.el.classList.add('on');
  first=painted();clearInterval(L.watch);L.watch=setInterval(()=>{if(G.phase==='menu')loaded();else if(L.on&&late()&&L.step.textContent!==late())L.step.textContent=late()},300)}                  // a match that failed to start goes back to the menu: never leave the picture up
 else if(p<1){const d=p-at();L.run?.updatePlaybackRate(d>.1?1.7:d<-.3?.55:1)}
 let s='';for(const[t,x]of L.zom?NIGHT:STEP)if(p>=t)s=x;if(p<1)s=late()||s;if(L.step.textContent!==s)L.step.textContent=s;return first}
/** The bar runs full, the logo jumps away, the sky opens. */
export function loaded(){clearInterval(L.watch);if(!L.on)return;L.on=false;const ok=G.phase!=='menu',ms=performance.now()-L.t0;if(ok&&!hold){const k=load('loadMs',{});k[L.key]=Math.round(k[L.key]?k[L.key]*.4+ms*.6:ms);save('loadMs',k)}
 const from=at();L.run?.cancel();L.run=L.fill.animate([{transform:shift(from)},{transform:shift(1)}],{duration:170,fill:'both',easing:'ease-out'});L.el.style.pointerEvents='none';
 const bye=(el,k,o)=>{const a=el.animate(k,{fill:'both',...o});a.id='bye';return a},down=[{transform:'none',opacity:1},{transform:'translate3d(0,3em,0)',opacity:0}];
 bye(L.card,down,{duration:260,delay:120,easing:'cubic-bezier(.5,0,.9,.5)'});bye(L.load,down,{duration:260,delay:190,easing:'cubic-bezier(.5,0,.9,.5)'});bye(L.mode,[{transform:'none',opacity:1},{transform:'translate3d(0,-3em,0)',opacity:0}],{duration:240,delay:120,easing:'ease-in'});
 bye(L.logo,[{transform:'none',opacity:1},{transform:'translate3d(0,3%,0) scale(1.05,.93)',opacity:1,offset:.3,easing:'cubic-bezier(.5,0,.9,.5)'},{transform:'translate3d(0,-60%,0) scale(.9,1.08)',opacity:0}],{duration:380,delay:90});
 bye(L.sky,[{opacity:1},{opacity:0}],{duration:420,delay:200,easing:'ease-in-out'}).onfinish=()=>{if(!L.on){L.el.classList.remove('on');L.el.style.pointerEvents='';L.run?.cancel()}}}

// ---------------------------------------------------------------- view.html?kind=ui&file=banners&state=ko|streak|got|count|fight|point|lead|notice|half|back|card|win|loading|down|up|out|last|crowd|over (Zombies)[&players=4]
export async function preview(state='ko'){hold=1;const T=[0xef4b3f,0x2f8bff,0xffc629,0x3fb950,0x9a5bd6],mk=(name,i,isMe)=>({name,team:T[i],isMe:!!isMe}),A=['Bruno','Mochi','Dumpling','Admiral'].map((n,i)=>mk(n,(i+1)%5)),many=+(new URLSearchParams(location.search).get('players')||1);
 const box=h('div',{style:{position:'absolute',inset:0}});E.el.parentNode.prepend(box);for(let i=1;i<many;i++)join({kind:'pad',pad:-1});layout(box);G.seats.forEach((s,i)=>{s.actor=mk(['Ada','Kofi','Noodle','Bea','Olaf','Zuri'][i],i%5,1);if(many>1)s.el.style.outline='1px solid #fff8'});seated();
 G.phase='play';G.mode='rounds';G.match={target:10};const me=G.me=G.seats[0].actor,last=G.seats.at(-1).actor,ids=Object.keys(WEAPONS),d=i=>WEAPONS[ids[i%ids.length]];await new Promise(r=>setTimeout(r,300));
 const ko=(a,v,i,o={})=>bus.emit('ko',{a,v,def:d(i),kind:'bullet',...o}),loop=()=>{update(0);requestAnimationFrame(loop)};loop();const freeze=ms=>setTimeout(()=>document.getAnimations().forEach(x=>x.pause()),ms);
 if(state==='loading')return loading(.05,'Castle','Rounds');
 if(/^(down|up|out|last|crowd|over)$/.test(state)){G.mode='zombies';G.Z={round:12};G.actors=[...G.seats.map(s=>s.actor),...A.slice(0,2)];for(const a of G.actors){a.side='sofa';a.alive=true}bus.emit('z:start',{});const go=(n,a,o)=>{if(n==='z:down')a.down={};if(n==='z:up')a.down=null;bus.emit(n,{a,...o})};
  if(state==='down')go('z:down',A[0]);if(state==='up'){me.down={};go('z:up',me,{by:A[1]})}if(state==='out'){me.out=true;go('z:out',me)}if(state==='last')for(const a of G.actors)if(a!==me)go('z:down',a);if(state==='crowd'){for(let i=0;i<11;i++)bus.emit('ko',{a:me,v:{horde:true,name:'Party guest'},def:d(0),kind:'explode'});update(.4)}if(state==='over')bus.emit('z:over',{n:12});return}
 ko(A[0],A[1],1,{head:true});ko(null,A[2],0,{fall:true,kind:'fall'});ko(A[3],A[0],2,{melee:true,kind:'melee'});
 if(state==='ko')ko(me,A[1],0);if(state==='streak'){ko(me,A[2],3);bus.emit('streak',{a:me,n:3});if(many>1){ko(A[1],last,1);bus.emit('streak',{a:G.seats[1].actor,n:2});ko(G.seats[1].actor,A[0],4);bus.emit('streak',{a:G.seats[1].actor,n:2})}}if(state==='got')ko(A[1],me,1,{head:true});
 if(state==='count')count(3);if(state==='fight'){count(0);freeze(300)}if(state==='point')bus.emit('matchpoint',{a:A[1]});if(state==='lead')bus.emit('lead',{a:me});if(state==='notice')bus.emit('notice',{a:me,text:'Payback!',sub:'Mochi had it coming',color:T[0]});if(state==='win')bus.emit('finalko',{a:A[2],v:me});if(state==='card'){me.cards=['BiggerMag','BiggerMag'];setTimeout(()=>bus.emit('card',{a:me,id:'BiggerMag'}),400)}if(state==='half')bus.emit('notice',{text:'Halfway',sub:'Admiral leads with 10',color:T[4]});if(state==='back')bus.emit('lead',{a:me,text:'From last to first',sub:'What a comeback',big:true})}
