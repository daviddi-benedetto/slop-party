// First steps in Zombies: one short line low in the view of the person it concerns, at the moment it matters. At most six in a game, one at a time.
// Once somebody at this screen has done the thing, its line never comes again; after the first real game (round 5) none do. The book (playground.js) keeps it all for reading.
// To add one: a row in TIPS. {use}, {melee} … become the button of that person's device.
import {bus,save,load} from '../util.js';import {Z,G,team,standing} from '../game/zombies/state.js';import {seats,seatOf} from '../game/seats.js';import {h,icon,keycap,replay} from './kit.js';
const MAX=6,GAP=9,STAY=8,LEAST=3,TWICE=2,ENOUGH=5;                    // lines in a game · quiet seconds between two · longest and shortest time on screen · how often a line may come if nobody does it · the round that ends school
const near=(a,p,r)=>!!p&&Math.abs((p.y||0)-a.pos.y)<3&&Math.hypot(p.x-a.pos.x,p.z-a.pos.z)<r,any=(L,a,r,f)=>(L||[]).find(p=>near(a,p,r)&&(!f||f(p)));
const crowd=(a,r)=>{let n=0;for(const z of Z.horde)if(z.alive&&z.pos.distanceTo(a.pos)<r)n++;return n},shut=d=>!d.open&&!(d.rooms||[]).every(r=>Z.open.has(r));
let dropAt=-99,words=0;                                                // seconds the big words of zhud.js (round, next round, lives) stay up: no strip meanwhile
/** when(a) = does it matter to this person now (may return the thing it is about) · say = the words · urgent = pushes another line away · once = reading it is enough */
export const TIPS=[
 {id:'help',urgent:1,when:a=>standing(a)&&team().find(b=>b!==a&&b.down&&b.pos.distanceTo(a.pos)<45),say:(a,b)=>`Run to ${b.name} and hold {use}`},
 {id:'down',urgent:1,when:a=>a.down&&team().some(b=>b!==a&&standing(b)),say:()=>'You can still shoot'},
 {id:'start',once:1,when:a=>standing(a)&&Z.round<2,say:()=>'Hits earn tickets. Spend them'},
 {id:'ammo',when:a=>{const w=a.weapon,d=w?.def;return standing(a)&&d&&d.cls!=='melee'&&a.reserve&&a.reserve[d.id]===0&&w.ammo<=(a.stats?.mag||d.mag)*.4&&Z.plan?.guns?.some(g=>g.id===d.id)},say:()=>'Low on bullets. Buy more at this gun\u2019s wall'},
 {id:'drop',when:a=>standing(a)&&G.time-dropAt<14,say:()=>'Run through the golden thing. It helps everybody'},
 {id:'power',when:a=>standing(a)&&!Z.power&&any(Z.plan?.drinks,a,3.6,d=>d.id!=='buddy'),say:()=>'Drinks need power. Find the big switch'},
 {id:'drink',when:a=>standing(a)&&any(Z.plan?.drinks,a,3.6,d=>Z.power||d.id==='buddy'),say:()=>'Drinks make you stronger until you go down'},
 {id:'slop',when:a=>standing(a)&&Z.power&&near(a,Z.plan?.slop,4),say:()=>'Throw your gun in. It comes back stronger'},
 {id:'box',when:a=>standing(a)&&any(Z.plan?.boxes,a,3.6),say:()=>'A surprise gun. Only one box is lit at a time'},
 {id:'gun',when:a=>standing(a)&&any(Z.plan?.guns,a,3),say:()=>'Come back here for more bullets'},
 {id:'door',when:a=>standing(a)&&any(Z.plan?.doors,a,4,shut),say:()=>'Open doors for more room to run'},
 {id:'board',when:a=>standing(a)&&any(Z.plan?.windows,a,3.2,w=>(w.n??6)<6),say:()=>'Hold {use} to put boards back'},
 {id:'knife',when:a=>standing(a)&&Z.round<4&&a.weapon?.def?.cls!=='melee'&&crowd(a,2.7)===1,say:()=>'Up close, {melee} pays the most'},
 {id:'run',once:1,when:a=>standing(a)&&Z.round>3&&crowd(a,9)>5,say:()=>'Too many? Run in a big circle, then shoot'}];
const byId=Object.fromEntries(TIPS.map(t=>[t.id,t]));
export const T={now:null,said:0,wait:4,beat:0,book:null};            // now = {tip,s,t,off,ok}; book = {done,seen,over} as saved
const book=()=>T.book||={done:{},seen:{},over:false,...load('ztips',{})},keep=s=>{if(!s?.auto)save('ztips',T.book)};
/** Somebody at this screen did it: never again. If the line stands there right now it gets a tick. */
export function did(id,a){const s=a&&seatOf(a);if(!s||!byId[id])return;const B=book();if(!B.done[id]){B.done[id]=1;keep(s)}const n=T.now;if(n?.tip.id===id&&!n.ok){n.ok=true;n.t=Math.min(n.t,1.1);tick(n)}}
function pickTip(urgent){const B=book();for(const t of TIPS){if(urgent&&!t.urgent||B.done[t.id]||(B.seen[t.id]||0)>=TWICE)continue;for(const s of seats){const a=s.actor;if(!a||a.out||a.offer||a.down&&t.id!=='down'||s.busy)continue;const x=t.when(a);if(x)return{tip:t,s,a,x}}}return null}
function open(p){const B=book(),n=T.now={...p,t:STAY,age:0,off:0,ok:false,text:p.tip.say(p.a,p.x)};T.said++;B.seen[p.tip.id]=(B.seen[p.tip.id]||0)+1;if(p.tip.once)B.done[p.tip.id]=1;keep(p.s);draw(n)}
function close(){const n=T.now;T.now=null;T.wait=GAP;if(n)wipe(n)}
export function update(dt){const on=Z.on&&G.mode==='zombies'&&G.phase==='play';if(!on){if(T.now)close();return}if(G.paused||G.draft)return;
 if(words>0){words-=dt;if(T.now)close();T.wait=Math.max(T.wait,.4);return}
 const n=T.now;if(n){n.age+=dt;n.t-=dt;if(!seats.includes(n.s)||n.a.offer||n.a.out||n.a.down&&n.tip.id!=='down'){close();return}}
 if((T.beat-=dt)>0)return;const step=.2-T.beat;T.beat=.2;
 if(n){if(!n.ok&&!n.tip.once&&n.age>LEAST){n.off=n.tip.when(n.a)?0:n.off+step;if(n.off>1.2)n.t=0}if(n.t<=0)close();else if(n.tip.urgent||n.ok)return}
 T.wait-=step;if(book().over||T.said>=MAX)return;const p=pickTip(!!T.now||T.wait>0);if(p&&p.tip!==T.now?.tip){if(T.now)close();open(p)}}

// ---------------------------------------------------------------- the picture: a small cream strip, the button drawn as on the pad
const CSS=`
.zt{--u:calc(var(--vh,1vh)*1);position:absolute;left:50%;bottom:calc(var(--vh,1vh)*5);translate:-50% 0;width:max-content;max-width:calc(var(--vw,1vw)*46);display:flex;align-items:center;gap:.55em;padding:.45em .95em .55em .6em;border-radius:.85em;pointer-events:none;font:600 max(13px,calc(var(--u)*3*var(--text,1)))/1.28 var(--font);color:var(--ink,#2e333d);background:linear-gradient(#fffaf0,#fff1d6 45%);box-shadow:inset 0 .1em 0 #fff,0 .2em 0 var(--cream-side,#d9bd8a),0 .7em 1.1em rgba(8,16,34,.35);text-wrap:balance;animation:zt-in .34s var(--pop,cubic-bezier(.3,1.5,.5,1)) backwards;transition:opacity .16s,transform .16s ease-in}
/* small views, and somebody on the floor: the corners or the big clock fill the bottom, so the strip hangs under the top edge, or under the boss and the power-ups while they are there */
.zt.up{bottom:auto;top:calc(var(--vh,1vh)*7);max-width:calc(var(--vw,1vw)*62)}.zt.up.deep{top:calc(var(--vh,1vh)*22);max-width:calc(var(--vw,1vw)*86)}
.seat[data-n="2"] .zt{--u:calc(var(--vh,1vh)*.92);bottom:auto;top:calc(var(--vh,1vh)*22);max-width:calc(var(--vw,1vw)*86)}
.seat[data-n="3"] .zt,.seat[data-n="4"] .zt{--u:calc(var(--vh,1vh)*1.55)}.seat[data-n="5"] .zt,.seat[data-n="6"] .zt{--u:calc(var(--vh,1vh)*1.42)}
.seat:not([data-n="1"],[data-n="2"]) .zt.up.deep{top:calc(var(--vh,1vh)*32)}
.zt>i{flex:none;display:grid;place-items:center;width:1.7em;height:1.7em;border-radius:50%;background:#3f74b8;color:#fff}.zt>i .sp-ico{width:1em;height:1em}.zt .sp-key{font-size:.82em;margin:0 .15em;vertical-align:middle;margin-top:-.3em}
.zt.ok>i{background:#4c9f36;animation:zt-ok .3s var(--pop,ease-out)}.zt.bye{opacity:0;transform:translateY(.8em)}
@keyframes zt-in{from{transform:translateY(1.6em) scale(1.06,.8);opacity:0}}@keyframes zt-ok{from{transform:scale(1.7) rotate(-25deg)}}@media(prefers-reduced-motion:reduce){.zt{animation-duration:.01s}}`;
let root=null;const FALL={use:['F','X'],melee:['V','R3']};
/** The button of an action as this person sees it. */
function cap(act,s){const pad=(s.device?.kind==='pad')||s.device?.kind!=='kb'&&G.input?.device==='pad';let t=null;try{t=G.input?.prompt?.(act,s)}catch{}t=t&&t!==act.toUpperCase()?t:FALL[act]?.[pad?1:0]||act;const c=keycap(pad?{pad:t}:t);const k=pad?c.querySelector?.('.for-pad')||c:c;k.classList?.remove('for-pad');return k}
function draw(n){if(!root)return;const words=n.text.split(/\{(\w+)\}/).map((w,i)=>i%2?cap(w,n.s):w);n.el=h('div.zt'+(seats.length>2||n.a?.down?'.up':'')+(Z.horde.some(z=>z.boss&&z.alive)||Object.values(Z.drops).some(x=>x>0)?'.deep':''),{role:'status'},n.mark=h('i',icon(n.tip.id==='help'||n.tip.id==='down'?'heart':'star')),n.say=h('span',words));(n.s.el||root).append(n.el);snug(n);bus.emit('ui',{name:'hover',seat:n.s})}
/** Two balanced lines are shorter than the box that holds them: close the hole on the right. */
function snug(n){const R=document.createRange(),e=n.el;R.selectNodeContents(n.say);const k=e.offsetWidth/(e.getBoundingClientRect().width||1),w=R.getBoundingClientRect().width*k;if(w>0&&w<n.say.offsetWidth-2)n.say.style.width=Math.ceil(w)+2+'px'}
function tick(n){if(!n.el)return;n.mark.replaceChildren(icon('check'));replay(n.el,'ok');bus.emit('ui',{name:'confirm',seat:n.s})}
function wipe(n){const e=n.el;if(!e)return;e.classList.add('bye');setTimeout(()=>e.remove(),200)}
export function init(r){root=r;document.head.append(h('style',CSS))}

// ---------------------------------------------------------------- who has learned what
bus.on('z:start',()=>{if(T.now)close();T.said=0;words=0;T.wait=4;T.beat=0;T.book=null;dropAt=-99});
for(const n of['z:round','z:break','z:life'])bus.on(n,()=>{words=3});
bus.on('z:drop',()=>{dropAt=G.time});bus.on('z:grab',e=>{dropAt=-99;did('drop',e?.a)});bus.on('z:board',e=>did('board',e?.a));bus.on('z:door',e=>did('door',e?.a));bus.on('z:power',e=>did('power',e?.a||seats[0].actor));
bus.on('z:drink',e=>{did('drink',e?.a)});bus.on('z:slop',e=>did('slop',e?.a));bus.on('z:buy',e=>{if(e?.what==='gun'||e?.what==='ammo'||e?.what==='box'||e?.what==='door')did(e.what,e.a)});
bus.on('z:up',e=>{did('down',e?.a);if(e?.by!==e?.a)did('help',e?.by)});bus.on('ko',e=>{if(e?.melee&&e.v?.horde)did('knife',e.a)});
for(const n of['matchend','menu'])bus.on(n,()=>{if(T.now)close();if(Z.round>=ENOUGH&&G.mode==='zombies'&&!book().over){T.book.over=true;keep(seats[0])}});

/** view.html?kind=ui&file=zend&state=board|help|power|ok|… (any id)[&players=4] */
export async function preview(state){const {layout,join}=await import('../game/seats.js'),many=+(new URLSearchParams(location.search).get('players')||1),box=h('div',{id:'seats',style:{position:'absolute',inset:0}});root.append(box);for(let i=1;i<many;i++)join({kind:'pad',pad:-1});layout(box);
 seats.forEach((s,i)=>{s.actor={name:['Ada','Kofi','Noodle','Bea','Olaf','Zuri'][i],isMe:true,pos:{x:0,y:0,z:0}};if(many>1){s.el.style.outline='1px solid #fff8';s.el.style.background='#22304c'}});const L=many>1?['board','help','power','knife','gun','drink']:[state==='ok'?'board':byId[state]?state:'board'];
 L.slice(0,many).forEach((id,i)=>{const s=seats[i],n={tip:byId[id],s,a:s.actor,text:byId[id].say(s.actor,{name:'Mochi'})};draw(n);if(state==='ok')tick(n)})}
