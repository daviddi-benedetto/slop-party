// First steps in Zombies and in Rounds: one short line low in the view of the person it concerns, at the moment it matters. At most six in a night, five in a round match, one at a time.
// Read once, or done once by somebody at this screen, and its line never comes again. School is over after three matches of that mode, in Zombies already after the first real night (round 5). The book (playground.js) keeps it all for reading.
// To add one: a row in TIPS, for Rounds with in:'rounds'. {use}, {melee} … become the button of that person's device.
import {Vector3} from 'three';import {bus,save,load} from '../util.js';import {Z,G,team,standing} from '../game/zombies/state.js';import {seats,seatOf} from '../game/seats.js';import {h,icon,keycap,replay} from './kit.js';
const MAX={zombies:6,rounds:5},GAP=9,STAY=8,LEAST={zombies:3,rounds:4},READ=4,ENOUGH=5,SCHOOL=3;      // lines in a game · quiet seconds between two · longest and shortest time on screen · seconds after which it counts as read (cut off sooner, it may come once more) · the round that ends school · matches until school is over
const near=(a,p,r)=>!!p&&Math.abs((p.y||0)-a.pos.y)<3&&Math.hypot(p.x-a.pos.x,p.z-a.pos.z)<r,any=(L,a,r,f)=>(L||[]).find(p=>near(a,p,r)&&(!f||f(p)));
const crowd=(a,r)=>{let n=0;for(const z of Z.horde)if(z.alive&&z.pos.distanceTo(a.pos)<r)n++;return n},shut=d=>!d.open&&!(d.rooms||[]).every(r=>Z.open.has(r));
/** What a person did lately in Rounds: jumps without a second one, seconds of sprint, the last shot from the front, the last card, and until when the big words need the place of the strip. */
const mem=new WeakMap(),of=a=>{let m=mem.get(a);if(!m)mem.set(a,m={jumps:0,jumpAt:-9,front:-9,run:0,card:-99,hush:0});return m};
const O=new Vector3(),D=new Vector3(),ahead=(a,p)=>{const x=p.x-a.pos.x,z=p.z-a.pos.z,d=Math.hypot(x,z);return d<3||(-Math.sin(a.yaw)*x-Math.cos(a.yaw)*z)/d>.35};
const beside=a=>[1,-1].some(k=>{const w=G.world?.ray(O.set(a.pos.x,a.pos.y+1,a.pos.z),D.set(k*Math.cos(a.yaw),0,-k*Math.sin(a.yaw)),1.7);return w&&Math.abs(w.normal.y)<.3});
let best=0,record=0;                                                  // the best round on this map with this many people before tonight (results.js keeps it) · seconds until the game says that you just passed it
let dropAt=-99,words=0;                                                // seconds the big words of zhud.js (round, next round, lives) stay up: no strip meanwhile
/** when(a) = does it matter to this person now (may return the thing it is about) · say = the words · urgent = pushes another line away · once = reading it is enough */
export const TIPS=[
 {id:'help',urgent:1,when:a=>standing(a)&&team().find(b=>b!==a&&b.down&&b.pos.distanceTo(a.pos)<45),say:(a,b)=>`Run to ${b.name} and hold {use}`},
 {id:'down',urgent:1,when:a=>a.down&&(a.down.need>0||team().some(b=>b!==a&&standing(b))),say:a=>a.down?.need>0?`Knock out ${a.down.need} from down here and you stand up`:'You can still shoot'},
 {id:'start',once:1,when:a=>standing(a)&&Z.round<2,say:()=>'Hits earn tickets. Tickets buy guns and doors'},
 {id:'ammo',when:a=>{const w=a.weapon,d=w?.def;return standing(a)&&d&&d.cls!=='melee'&&a.reserve&&a.reserve[d.id]===0&&w.ammo<=(a.stats?.mag||d.mag)*.4&&Z.plan?.guns?.some(g=>g.id===d.id)},say:()=>'Low on bullets? Buy more where this gun hangs'},
 {id:'drop',when:a=>standing(a)&&G.time-dropAt<14,say:()=>'Run through the golden thing. It helps everybody'},
 {id:'power',when:a=>standing(a)&&!Z.power&&any(Z.plan?.drinks,a,3.6,d=>d.id!=='buddy'),say:()=>'Drinks need power. Find the big switch'},
 {id:'drink',when:a=>standing(a)&&any(Z.plan?.drinks,a,3.6,d=>Z.power||d.id==='buddy'),say:()=>'Drinks make you stronger until you go down'},
 {id:'slop',when:a=>standing(a)&&Z.power&&near(a,Z.plan?.slop,4),say:()=>'Throw your gun in. It comes back stronger'},
 {id:'box',when:a=>standing(a)&&any(Z.plan?.boxes,a,3.6),say:()=>'A surprise gun. Only one box is lit at a time'},
 {id:'gun',when:a=>standing(a)&&any(Z.plan?.guns,a,3),say:()=>'Buy it once, come back for bullets'},
 {id:'door',when:a=>standing(a)&&any(Z.plan?.doors,a,4,shut),say:()=>'Open doors for more room to run'},
 {id:'board',when:a=>standing(a)&&any(Z.plan?.windows,a,3.2,w=>(w.n??6)<6),say:()=>'Hold {use} to put boards back'},
 {id:'knife',when:a=>standing(a)&&Z.round<4&&a.weapon?.def?.cls!=='melee'&&crowd(a,2.7)===1,say:()=>'Up close, {melee} pays the most'},
 {id:'run',once:1,when:a=>standing(a)&&Z.round>3&&crowd(a,9)>5,say:()=>'Too many? Run in a big circle, then shoot'},
 // Rounds. The moves count wherever you learn them: who has dashed at zombies is not told how to dash here
 {in:'rounds',id:'keep',once:1,when:a=>G.time-of(a).card<9,say:()=>'Your card stays until the match is over'},
 {in:'rounds',id:'take',when:a=>a.weapon?.def?.id==='PewPistol'&&any(G.level?.shrines,a,10,p=>p.ready&&ahead(a,p)),say:()=>'A better gun. Step in and press {use}'},
 {in:'rounds',id:'shield',when:a=>G.time-of(a).front<2&&!a.shield.on&&!(a.shield.cd>0),say:()=>'{shield} throws bullets back'},
 {in:'rounds',id:'dash',when:a=>G.time-(a.hurtT??-9)<2&&!(a.dash.cd>0),say:()=>'{dash} gets you out of there'},
 {in:'rounds',id:'stab',when:a=>a.weapon?.def?.cls!=='melee'&&G.actors.some(b=>b!==a&&b.alive&&!(b.protect>0)&&b.pos.distanceTo(a.pos)<2.5),say:()=>'This close, use {melee}. Two stabs do it'},
 {in:'rounds',id:'air',when:a=>T.secs>15&&of(a).jumps>1&&G.time-of(a).jumpAt<1.5,say:()=>'Press {jump} again in the air'},
 {in:'rounds',id:'slide',when:a=>T.secs>15&&of(a).run>2.5,say:()=>'Hold {crouch} while you run: slide'},
 {in:'rounds',id:'wall',when:a=>T.secs>25&&(book().seen.slide||book().done.slide)&&of(a).run>1&&beside(a),say:()=>'Jump along a wall and you run on it'}];
const byId=Object.fromEntries(TIPS.map(t=>[t.id,t]));
export const T={now:null,said:0,wait:4,beat:0,secs:0,book:null};     // now = {tip,s,t,off,ok}; secs = how long this match has run (0 = counted); book = {done, seen, over, n: matches of each mode} as saved
const book=()=>T.book||={done:{},seen:{},over:false,n:{},...load('ztips',{})},keep=s=>{if(!s?.auto)save('ztips',T.book)};
/** Somebody at this screen did it: never again. If the line stands there right now it gets a tick. */
export function did(id,a){const s=a&&seatOf(a);if(!s||!byId[id])return;const B=book();if(!B.done[id]){B.done[id]=1;keep(s)}const n=T.now;if(n?.tip.id===id&&!n.ok){n.ok=true;n.t=Math.min(n.t,1.1);tick(n)}}
const over=()=>G.mode==='rounds'?(book().n.rounds||0)>=SCHOOL:book().over;
function pickTip(urgent){const B=book(),R=G.mode==='rounds';for(const t of TIPS){if((t.in||'zombies')!==G.mode||urgent&&!t.urgent||B.done[t.id]||(B.seen[t.id]||0)>=1)continue;for(const s of seats){const a=s.actor;if(!a||a.out||a.offer||a.down&&t.id!=='down'||s.busy||R&&(!a.alive||s.draft||of(a).hush>G.time))continue;const x=t.when(a);if(x)return{tip:t,s,a,x}}}return null}
function open(p){const n=T.now={...p,t:STAY,age:0,off:0,ok:false,text:p.tip.say(p.a,p.x)};T.said++;draw(n)}
function close(){const n=T.now;T.now=null;T.wait=GAP;if(!n)return;const B=book(),id=n.tip.id,read=n.ok||n.age>=READ;B.seen[id]=(B.seen[id]||0)+(read?1:.5);if(n.tip.once&&read)B.done[id]=1;keep(n.s);wipe(n)}
export function update(dt){const R=G.mode==='rounds',on=(R||Z.on&&G.mode==='zombies')&&G.phase==='play';if(!on){if(T.now)close();return}if(R&&T.now&&!T.now.a.alive)close();if(G.paused||G.draft&&!(R&&seats.length>1))return;T.secs+=dt;if(record>0&&(record-=dt)<=0)bus.emit('notice',{text:'New best',sub:'You never got this far before',color:'#ffb52e'});
 if(R){for(const s of seats){const a=s.actor;if(!a)continue;const m=of(a);m.run=a.sprint&&a.onGround&&a.alive?m.run+dt:0}const n=T.now,q=!!n&&of(n.a).hush>G.time;if(n&&n.hid!==q){n.hid=q;n.el?.classList.toggle('bye',q)}if(q)return}
 if(words>0){words-=dt;if(T.now)close();T.wait=Math.max(T.wait,.4);return}
 const n=T.now;if(n){n.age+=dt;n.t-=dt;if(!seats.includes(n.s)||n.a.offer||n.a.out||n.a.down&&n.tip.id!=='down'){close();return}}
 if((T.beat-=dt)>0)return;const step=.2-T.beat;T.beat=.2;
 if(n){if(!n.ok&&!n.tip.once&&n.age>LEAST[G.mode]){n.off=n.tip.when(n.a)?0:n.off+step;if(n.off>1.2)n.t=0}if(n.t<=0)close();else if(n.tip.urgent||n.ok)return}
 T.wait-=step;if(over()||T.said>=MAX[G.mode])return;const p=pickTip(!!T.now||T.wait>0);if(p&&p.tip!==T.now?.tip){if(T.now)close();open(p)}}

// ---------------------------------------------------------------- the picture: a small cream strip, the button drawn as on the pad
const CSS=`
.zt{--u:calc(var(--vh,1vh)*1);position:absolute;left:50%;bottom:calc(var(--vh,1vh)*5);translate:-50% 0;width:max-content;max-width:calc(var(--vw,1vw)*46);display:flex;align-items:center;gap:.55em;padding:.45em .95em .55em .6em;border-radius:.85em;pointer-events:none;font:600 max(13px,calc(var(--u)*3*var(--text,1)))/1.28 var(--font);color:var(--ink,#2e333d);background:linear-gradient(#fffaf0,#fff1d6 45%);box-shadow:inset 0 .1em 0 #fff,0 .2em 0 var(--cream-side,#d9bd8a),0 .7em 1.1em rgba(8,16,34,.35);text-wrap:balance;animation:zt-in .34s var(--pop,cubic-bezier(.3,1.5,.5,1)) backwards;transition:opacity .16s,transform .16s ease-in}
/* small views, and somebody on the floor: the corners or the big clock fill the bottom, so the strip hangs under the top edge, or under the boss and the power-ups while they are there */
.zt.up{bottom:auto;top:max(calc(var(--vh,1vh)*7),var(--tip,0px));max-width:calc(var(--vw,1vw)*62)}.zt.up.deep{top:calc(var(--vh,1vh)*22);max-width:calc(var(--vw,1vw)*86)}
.seat[data-n="2"] .zt{--u:calc(var(--vh,1vh)*.92);bottom:auto;top:max(calc(var(--vh,1vh)*22),var(--tip,0px));max-width:calc(var(--vw,1vw)*86)}
.seat[data-n="3"] .zt,.seat[data-n="4"] .zt{--u:calc(var(--vh,1vh)*1.55)}.seat[data-n="5"] .zt,.seat[data-n="6"] .zt{--u:calc(var(--vh,1vh)*1.42)}
.seat:not([data-n="1"],[data-n="2"]) .zt.up.deep{top:calc(var(--vh,1vh)*32)}
.zt>i{flex:none;display:grid;place-items:center;width:1.7em;height:1.7em;border-radius:50%;background:#3f74b8;color:#fff}.zt>i .sp-ico{width:1em;height:1em}.zt .sp-key{font-size:.82em;margin:0 .15em;vertical-align:middle;margin-top:-.3em}
.zt.ok>i{background:#4c9f36;animation:zt-ok .3s var(--pop,ease-out)}.zt.bye{opacity:0;transform:translateY(.8em)}
@keyframes zt-in{from{transform:translateY(1.6em) scale(1.06,.8);opacity:0}}@keyframes zt-ok{from{transform:scale(1.7) rotate(-25deg)}}@media(prefers-reduced-motion:reduce){.zt{animation-duration:.01s}}`;
let root=null;const FALL={use:['F','X'],melee:['V','R3'],dash:['Q','RB'],shield:['E','LB'],jump:['SPACE','A'],crouch:['C','B']};
/** The button of an action as this person sees it. */
function cap(act,s){const pad=(s.device?.kind==='pad')||s.device?.kind!=='kb'&&G.input?.device==='pad';let t=null;try{t=G.input?.prompt?.(act,s)}catch{}t=t&&(t!==act.toUpperCase()||G.input?.device==='touch')?t:FALL[act]?.[pad?1:0]||act;const c=keycap(pad?{pad:t}:t);const k=pad?c.querySelector?.('.for-pad')||c:c;k.classList?.remove('for-pad');return k}
function draw(n){if(!root)return;const words=n.text.split(/\{(\w+)\}/).map((w,i)=>i%2?cap(w,n.s):w);n.el=h('div.zt'+(seats.length>2||n.a?.down?'.up':'')+(Z.on&&(Z.horde.some(z=>z.boss&&z.alive)||Object.values(Z.drops||{}).some(x=>x>0))?'.deep':''),{role:'status'},n.mark=h('i',icon(n.tip.id==='help'||n.tip.id==='down'?'heart':'star')),n.say=h('span',words));(n.s.el||root).append(n.el);snug(n);bus.emit('ui',{name:'hover',seat:n.s})}
/** Two balanced lines are shorter than the box that holds them: close the hole on the right. */
function snug(n){const R=document.createRange(),e=n.el;R.selectNodeContents(n.say);const k=e.offsetWidth/(e.getBoundingClientRect().width||1),w=R.getBoundingClientRect().width*k;if(w>0&&w<n.say.offsetWidth-2)n.say.style.width=Math.ceil(w)+2+'px'}
function tick(n){if(!n.el)return;n.mark.replaceChildren(icon('check'));replay(n.el,'ok');bus.emit('ui',{name:'confirm',seat:n.s})}
function wipe(n){const e=n.el;if(!e)return;e.classList.add('bye');setTimeout(()=>e.remove(),200)}
export function init(r){root=r;document.head.append(h('style',CSS))}

// ---------------------------------------------------------------- who has learned what
const fresh=()=>{if(T.now)close();T.said=0;words=0;T.wait=4;T.beat=0;T.secs=0;T.book=null;dropAt=-99;for(const s of seats)if(s.actor)mem.delete(s.actor)};
bus.on('z:start',()=>{fresh();record=0;best=load('zbest',{})[G.map?.id+':'+seats.length]||0});bus.on('z:round',e=>{if(best>1&&e?.n===best+1)record=3.4});bus.on('countdown',e=>{if(e?.n===0&&G.mode==='rounds')fresh()});
for(const n of['z:round','z:break','z:life'])bus.on(n,()=>{words=3});
bus.on('z:drop',()=>{dropAt=G.time});bus.on('z:grab',e=>{dropAt=-99;did('drop',e?.a)});bus.on('z:board',e=>did('board',e?.a));bus.on('z:door',e=>did('door',e?.a));bus.on('z:power',e=>did('power',e?.a||seats[0].actor));
bus.on('z:drink',e=>{did('drink',e?.a)});bus.on('z:slop',e=>did('slop',e?.a));bus.on('z:buy',e=>{if(e?.what==='gun'||e?.what==='ammo'||e?.what==='box'||e?.what==='door')did(e.what,e.a)});
bus.on('z:up',e=>{did('down',e?.a);if(e?.by!==e?.a)did('help',e?.by)});bus.on('ko',e=>{if(e?.melee&&e.v?.horde)did('knife',e.a)});
for(const n of['matchend','menu'])bus.on(n,()=>{if(T.now)close();if(T.secs>0&&(n==='matchend'||T.secs>60)){const B=book(),k=G.mode;B.n[k]=(B.n[k]||0)+1;if(k==='zombies'&&(Z.round>=ENOUGH||B.n[k]>=SCHOOL))B.over=true;keep(seats[0])}T.secs=0});
// the moves, and what the big words of banners.js need: while a knockout, a card or a message stands there, the strip steps aside and its clock waits
const hush=(a,s)=>{if(a?.isMe)of(a).hush=Math.max(of(a).hush,G.time+s)};
bus.on('shrine',e=>{if(e?.taken)did('take',e.a)});bus.on('dash',e=>{if(!e?.blink)did('dash',e?.a)});bus.on('shield',e=>{if(e?.on)did('shield',e.a)});bus.on('slide',e=>{if(e?.on)did('slide',e.a)});bus.on('wallrun',e=>{if(e?.on)did('wall',e.a)});bus.on('swing',e=>did('stab',e?.a));
bus.on('jump',e=>{const a=e?.a;if(!a?.isMe)return;if(e.n>1)return did('air',a);const m=of(a);m.jumps++;m.jumpAt=G.time});
bus.on('hit',e=>{const a=e?.v;if(a?.isMe&&e.a&&e.a!==a&&!e.melee&&e.dir&&Math.sin(a.yaw)*e.dir.x+Math.cos(a.yaw)*e.dir.z>.3)of(a).front=G.time});
bus.on('card',e=>{if(e?.a?.isMe){of(e.a).card=G.time;hush(e.a,2.2)}});bus.on('ko',e=>hush(e?.a,1.6));bus.on('streak',e=>hush(e?.a,1.8));bus.on('notice',e=>{if(e?.a)hush(e.a,2.2);else for(const s of seats)hush(s.actor,2.2)});for(const n of['lead','matchpoint'])bus.on(n,()=>{for(const s of seats)hush(s.actor,2)});

/** view.html?kind=ui&file=zend&state=board|help|power|take|shield|ok|… (any id)[&players=4] */
export async function preview(state){const {layout,join}=await import('../game/seats.js'),many=+(new URLSearchParams(location.search).get('players')||1),box=h('div',{id:'seats',style:{position:'absolute',inset:0}});root.append(box);for(let i=1;i<many;i++)join({kind:'pad',pad:-1});layout(box);
 seats.forEach((s,i)=>{s.actor={name:['Ada','Kofi','Noodle','Bea','Olaf','Zuri'][i],isMe:true,pos:{x:0,y:0,z:0}};if(many>1){s.el.style.outline='1px solid #fff8';s.el.style.background='#22304c'}});const L=many>1?byId[state]?.in?['take','shield','dash','air','slide','stab']:['board','help','power','knife','gun','drink']:[state==='ok'?'board':byId[state]?state:'board'];
 L.slice(0,many).forEach((id,i)=>{const s=seats[i],n={tip:byId[id],s,a:s.actor,text:byId[id].say(s.actor,{name:'Mochi'})};draw(n);if(state==='ok')tick(n)})}
