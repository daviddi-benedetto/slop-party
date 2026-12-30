// Tickets and hands: who earns what, who may pay, what is in front of you and what the use button does with it (state.js explains addUse).
//   give(a,n,why,pos) · pay(a,n)->true|false · useBy(a,use)->true|false (bots) · find(a)->the use in front of a toy. Emits z:tickets and z:nope.
// A use may also carry: ry (the way it faces, 0 = -Z: nobody reaches it from behind) · prio (bigger wins; kind 'help' has 1, all else 0) · hold as a function hold(a) ·
//   Tickets for a friend: stand in front of another person and hold the button, GIFT for each GIVE seconds. Emits z:gift{a,to,n}.
//   repeat:true (goes on while you hold: boards) · during(a,k,dt) every step while somebody holds, k 0..1, and once with 0 when they let go early.
import {Z,G,bus,RULES,TEAM,seatOf,stat,team,standing,V,addUse,dropUse} from './state.js';import {clamp} from '../../util.js';
const HIT_GAP=.15,SOFT_GAP=.6,HITS=RULES.HITS??12,ASSIST=RULES.ASSIST??20,TRAP=RULES.TRAP??20,LATE=8;           // s between two paid hits on one zombie, the same for fire and poison, paid hits a plain guest is good for, helper's share, knockout by a trap, s a fall still counts as yours
const TAP=.2,GRACE=.5,LOOK=.09;                                         // s a pad's X must stay down before it means "use", s you may press too early at something that costs, s between two looks around
const GIFT=100,GIVE=.5,CALM=1.5;                                         // tickets in one go, seconds you hold for them, seconds after your last shot before the offer shows
const SOFT=new Set(['burn','poison','thorns']),RAW=new Set(['start','refund','share']),OWN=new Set(['popper','drop']);     // RAW: never doubled, never halved, not "earned" · OWN: knockouts that whoever caused them pays by himself
const roll=new Map(),eye=V(),at=V(),dir=V();let said=false;             // roll: everybody who ever held tickets tonight -> were they a person?

// ---------------------------------------------------------------- money
/** Tickets for a. n before doubling. why: 'hit' 'ko' 'head' 'blade' 'assist' 'trap' 'board' 'revive' 'drop' 'refund' 'share' 'start'. Returns what really arrived. */
export function give(a,n,why='gift',pos=null){if(!a||a.side!==TEAM||!(n>0))return 0;const raw=RAW.has(why);
 if(!raw){if(Z.drops.double>0)n*=2;if(!a.isMe)n*=.5}n=Math.max(5,Math.round(n/5)*5);
 a.tickets=(a.tickets||0)+n;if(!raw)stat(a).tickets+=n;bus.emit('z:tickets',{a,n,why,pos});return n}
export const can=(a,n)=>!(n>0)||(a?.tickets||0)>=n;
/** Takes n tickets. false (and a polite z:nope) when there are not enough. */
export function pay(a,n){if(!(n>0))return true;if(!can(a,n)){nope(a,'tickets');return false}a.tickets-=n;spent(a,n);return true}
const spent=(a,n)=>{const s=stat(a);s.spent=(s.spent||0)+n;bus.emit('z:tickets',{a,n:-n,why:'pay',pos:null})};
const nope=(a,why)=>{if(a.isMe&&!a.bot)bus.emit('z:nope',{a,why})};      // a bot that cannot pay makes no noise

const worth=v=>v.def?.tickets??1;
/** What this person did to this zombie: when it last paid, how many hits it paid, damage done. */
const debt=(v,a)=>{const m=v.paid||={};return m[a.id]||={at:-9,soft:-9,n:0,dmg:0,bump:false,a}};
function onHit({a,v,dmg,killed,kind,pos}){if(!Z.on||!v?.horde||a?.side!==TEAM)return;const d=debt(v,a),soft=SOFT.has(kind);d.dmg+=dmg;
 if(killed||kind==='trap'||OWN.has(kind)||kind==='bump'&&d.bump)return;if(kind==='bump')d.bump=true;          // sliding into somebody pays once per zombie, or running in circles through a crowd would be the best job in town
                                                       // the last hit is paid as a knockout
 if(d.n>=HITS*Math.max(1,v.def?.hp||1)||G.time-d.at<HIT_GAP||soft&&G.time-d.soft<SOFT_GAP)return;d.at=G.time;if(soft)d.soft=G.time;d.n++;give(a,RULES.HIT,'hit',pos)}
function onKo(e){const v=e.v;if(!Z.on||!v?.horde)return;let a=e.a;
 if(!a&&v.lastHitBy?.side===TEAM&&G.time-(v.lastHitT??-99)<LATE)a=v.lastHitBy;                         // you pushed it off the edge: yours
 if(a?.side===TEAM&&!OWN.has(e.kind)){const w=worth(v),blade=e.melee||e.def?.cls==='melee'&&e.kind!=='trap';
  if(e.kind==='trap')give(a,TRAP*w,'trap',e.pos);else if(blade)give(a,RULES.MELEE*w,'blade',e.pos);else if(e.head)give(a,RULES.HEAD*w,'head',e.pos);else give(a,RULES.KO*w,'ko',e.pos)}
 if(v.paid)for(const id in v.paid){const d=v.paid[id];if(d.a!==a&&d.dmg>=v.maxHp*.15&&d.a.side===TEAM)give(d.a,ASSIST*worth(v),'assist',e.pos)}                        // a fair share for real help
 v.paid=null}
/** Somebody got up from the sofa: their toy plays on as a bot, their tickets go to the people who stay. */
function share(a){const n=a.tickets||0,mates=team().filter(b=>b!==a),people=mates.filter(b=>b.isMe),L=people.length?people:mates;if(n<5||!L.length)return;a.tickets=0;for(const b of L)give(b,n/L.length,'share')}

/** Everybody at the sofa can be given tickets. Behind guns, drinks and a friend on the floor (prio), and never in the middle of shooting. Raw: not doubled, not earned. */
const gifts=new Map();
function offers(){for(const[b,u]of gifts)if(!b.isMe||!G.actors.includes(b)||!Z.uses.includes(u)){dropUse(u);gifts.delete(b)}if(G.seats.length<2)return;
 for(const s of G.seats){const b=s.actor;if(!b||gifts.has(b))continue;gifts.set(b,addUse({kind:'gift',id:'gift'+b.id,pos:b.pos,r:1.6,hold:GIVE,pay:false,prio:-1,repeat:true,
  label:a=>a===b||!a.isMe||!standing(b)||b.out||!can(a,GIFT)||G.time<(a.calmT||0)?null:{text:`Give ${b.name}`,cost:GIFT,icon:'ticket'},
  act(a){if(!standing(b)||!can(a,GIFT))return false;a.tickets-=GIFT;bus.emit('z:tickets',{a,n:-GIFT,why:'gift',pos:null});give(b,GIFT,'share');bus.emit('z:gift',{a,to:b,n:GIFT})}}))}}
// ---------------------------------------------------------------- what is in front of you
const reach=(a,u,busy)=>{const x=u.pos.x-a.pos.x,z=u.pos.z-a.pos.z,d=Math.hypot(x,z),r=u.r+(a.radius||.4)*.5;if(d>r||Math.abs(u.pos.y-a.pos.y-1)>1.9)return-1;
 if(u.ry!=null&&x*Math.sin(u.ry)+z*Math.cos(u.ry)<-.9)return-1;                                          // standing behind it: ry points at (-sin,-cos), the buyer must be on that side
 if(busy)return 0;                                                                                        // halfway through helping somebody up you may look around
 const c=d>.05?(-Math.sin(a.yaw)*x-Math.cos(a.yaw)*z)/d:1;return d>.8&&c<.25?-1:d+(1-c)*1.6};       // you look at it, or stand on it
/** Free line between the eyes and the thing. Looked at from the thing: a wall that turns its face to it lies in between; the door or machine it sits in turns its back. */
function clear3(a,u){const W=G.world;if(!W?.cast)return true;eye.set(a.pos.x,a.pos.y+a.eye,a.pos.z);at.copy(u.pos);at.y=Math.max(at.y,a.pos.y+.5);dir.copy(eye).sub(at);const l=dir.length();if(l<.1)return true;dir.divideScalar(l);return W.cast(at.x,at.y,at.z,dir.x,dir.y,dir.z,l-.05,1)<0}
const price=(a,L)=>L.cost>0?L.cost:0,word=(a,u)=>{try{return u.label?u.label(a):{text:''}}catch(e){console.error('use '+(u.id||u.kind||'?')+' label',e.stack||e);return null}};
const list=[];
/** The best thing within a toy's reach: {u,L} or null. keep = the one it had: small moves do not flip between two. */
function look(a,keep,busy){list.length=0;for(const u of Z.uses){const s=reach(a,u,busy&&u===keep);if(s>=0)list.push({u,s:s-(u.prio??+(u.kind==='help'))*50-(u===keep?.6:0)})}
 list.sort((p,q)=>p.s-q.s);let no=null;for(const o of list){const L=word(a,o.u);if(!L||!clear3(a,o.u))continue;if(L.ok!==false)return{u:o.u,L};no||={u:o.u,L}}return no}       // something you can use wins over 'no power'
export const find=a=>look(a)?.u||null;

/** The button has done its work: take the tickets, do the thing. A refusal costs nothing. */
function fire(a,u){if(!Z.uses.includes(u)||!standing(a)||a.out)return false;const L=word(a,u);if(!L)return false;
 const cost=u.pay===false?0:price(a,L);if(L.ok===false){nope(a,L.why||'full');return false}if(!can(a,price(a,L))){nope(a,'tickets');return false}
 a.tickets-=cost;said=false;let r;try{r=u.act(a)}catch(e){console.error('use '+(u.id||u.kind||'?')+' act',e.stack||e);r=false}
 if(r===false){a.tickets+=cost;if(!said)nope(a,'full');return false}if(cost)spent(a,cost);return true}
/** For bots, after they stood there long enough: pays with their own tickets and acts. */
export function useBy(a,u){return!!u&&Math.hypot(u.pos.x-a.pos.x,u.pos.z-a.pos.z)<=u.r+1&&fire(a,u)}

// ---------------------------------------------------------------- one person's hand on the button
const hand=s=>s.useHand||={u:null,L:null,on:null,t:0,age:0,held:false,fired:false,go:false,look:0,p:{text:'',cost:0,ok:true,why:null,icon:null,hold:0,need:0,use:null}};
function letGo(h,a){if(h.on&&h.t>0)try{h.on.during?.(a,0,0)}catch{}h.on=null;h.t=0;h.go=false}
function serve(s,dt){const a=s.actor,h=hand(s);
 if(!a||!standing(a)||a.out||s.busy||G.phase!=='play'){if(a)letGo(h,a);h.u=null;s.prompt=null;return}
 const held=!!a.intent.useHeld&&!s.auto,pad=s.hands?.device==='pad';
 if(held&&!h.held){h.age=0;h.fired=false}if(!held&&h.held)letGo(h,a);h.held=held;if(held)h.age+=dt;if(a.intent.fireHeld||a.intent.fire||a.intent.ads)a.calmT=G.time+CALM;
 if((h.look-=dt)<=0||h.u&&!Z.uses.includes(h.u)){h.look=LOOK;const b=look(a,h.u,h.t>0);h.u=b?.u||null;h.L=b?.L||null}
 const u=h.u,L=h.L;if(!u){letGo(h,a);s.prompt=null;return}
 const p=h.p,cost=price(a,L),can0=L.ok!==false&&can(a,cost);let need=typeof u.hold==='function'?u.hold(a):u.hold||0;if(!can0)need=Math.min(need,TAP);if(pad)need=Math.max(need,TAP);      // a no comes quickly
 p.use=u;p.text=L.text;p.cost=cost;p.icon=L.icon||null;p.ok=can0;p.why=L.ok===false?L.why||'full':p.ok?null:'tickets';p.need=need;p.hold=0;s.prompt=p;
 if(!held)return;
 if(h.on!==u){letGo(h,a);h.on=u;h.go=cost>0?!h.fired&&h.age<=GRACE:!h.fired||!!u.repeat}                // one press buys one thing; something free may also begin while the button is already down
 if(!h.go)return;
 h.t+=dt;const k=need>0?clamp(h.t/need,0,1):1;if(p.ok)p.hold=k;if(p.ok)try{u.during?.(a,k,dt)}catch(e){console.error('use during',e.stack||e);u.during=null}
 if(h.t<need)return;
 h.fired=true;h.t=0;if(s.hands)s.hands.used=true;const ok=fire(a,u);h.look=0;h.go=ok&&!!u.repeat;p.hold=ok&&!h.go?1:0}

// ---------------------------------------------------------------- the part
export function init(){bus.on('hit',onHit);bus.on('ko',onKo);bus.on('z:nope',()=>{said=true})}
export function start(){roll.clear();gifts.clear();for(const a of team()){a.tickets=0;give(a,RULES.START_TICKETS,'start');roll.set(a,!!a.isMe)}for(const s of G.seats){s.useHand=null;s.prompt=null}}
export function step(dt){const real=dt/(G.slow||1);
 for(const a of G.actors)if(a.side===TEAM&&!roll.has(a)){roll.set(a,!!a.isMe);if(!a.tickets)give(a,RULES.START_TICKETS+Math.min(2000,250*Math.max(0,Z.round-1)),'start')}      // somebody new, late in the night
 for(const[a,was]of roll){if(was&&!a.isMe||!G.actors.includes(a)){if(was)share(a);if(G.actors.includes(a))roll.set(a,false);else roll.delete(a)}}
 offers();for(const s of G.seats)serve(s,real)}
export function clear(){for(const s of G.seats)s.prompt=s.useHand=null;roll.clear();for(const u of gifts.values())dropUse(u);gifts.clear()}
