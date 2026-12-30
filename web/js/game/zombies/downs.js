// Zombies: going down, being helped up, being out, and the shared lives. At zero health nobody is knocked out: you drop on your side with a pistol and a friend has RULES.DOWN_TIME seconds to lift you.
// The floor is a fight, not a wait: whoever knocks out d.need zombies from down there stands up by their own hands, once a round; every knockout also buys time. Your pistol hits as hard as the round needs (grit).
//   a.down = {t: seconds left, last: seconds until a shared life is spent (null: somebody stands), fight: knocked out from the floor, need: how many lift you (0: not this time), help: 0..1 while somebody helps, helper, by, self: stands up alone, use}     a.out = {t, watch: the friend whose back you see}     a.low = 0 standing .. 1 on the floor (camera, body)
//   Z.lost = {t,at} once the last life is gone: the camera rides over the map, then the match ends.
import {Vector3} from 'three';
import {Z,G,bus,RULES,TEAM,standing,stat,addUse,dropUse,reachable} from './state.js';import {clamp,damp,lerp,smooth} from '../../util.js';
import {giveWeapon,damage,freeze} from '../combat.js';import {resetMovement} from '../movement.js';import {refreshStats} from '../stats.js';
const T={LOOK:1.3,EYE:.46,FALL:.42,RISE:.8,CRAWL:1,WALK:5,         // eye height on the floor, seconds to drop and to stand up, crawling and crouching speed (WALK = movement.js T.crouch)
 BREATH:1.8,WAVE:15,THROW:15,SELF:5,                      // seconds everybody lies there before a shared life is spent; how far and how hard the wave throws; seconds to stand up alone (Buddy Brew)
 FIGHT:6,NEED:5,NEED1:2,MORE:3,SHOTS:5,ROOM:3.6,TIRED:.35,         // ... and before it is spent when somebody can still fight; knockouts that lift you, the same when nobody stands; seconds one of them buys; hits the pistol on the floor needs for a plain guest; how far you push them when you get up; the health you have then (a friend's help gives half, so help stays the better way)
 PROTECT:2,AGAIN:3,RIDE:5,REACH:2,LAST:'PewPistol'};      // seconds nobody can hurt you after help / after a shared life; the ride over the lost map; how close a helper must be
const A=new Vector3(),B=new Vector3(),GLITTER=[0xffd24a,0xfff3c4,0xff8fb0,0x7fd0ff];
const burst=o=>{try{G.fx?.particles?.burst?.(o)}catch{}},mate=a=>a.side===TEAM&&!a.horde;
let wipe=0,cleared=false;
/** Everybody of the team, without making a list. f returning true stops it, and is the answer. */
const each=f=>{for(let i=0;i<G.actors.length;i++){const a=G.actors[i];if(mate(a)&&f(a))return true}return false};
const isUp=a=>standing(a),alone=a=>!!a.down?.self;

// ---------------------------------------------------------------- the body: eyes near the floor, so that shots leave from where you look
/** While somebody lies, a.eye (written by movement.js every step) is pulled to the floor by a.low. Afterwards it is a plain number again. */
function lay(a){if(a.bent)return;let e=a.eye;a.bent=true;Object.defineProperty(a,'eye',{configurable:true,enumerable:true,get:()=>lerp(e,Math.min(e,T.EYE*(a.scale||1)),a.low||0),set:v=>{e=v}});a.eyeUp=()=>e}
function stand(a){a.low=0;if(!a.bent)return;const e=a.eyeUp();a.bent=false;a.eyeUp=null;Object.defineProperty(a,'eye',{configurable:true,enumerable:true,writable:true,value:e})}
/** Fall like a thing with weight (faster and faster, one small bounce), rise like somebody who is tired. A helper already lifts you a bit. */
function sink(a,dt){const d=a.down;if(!d){if(!a.bent)return;a.lowT+=dt;a.low=a.lowFrom*(1-smooth(a.lowT/T.RISE));if(a.lowT>=T.RISE)stand(a);return}
 d.age+=dt;d.lift=damp(d.lift,d.help,7,dt);const x=d.age/T.FALL;a.low=clamp((x<1?x*x:1-.1*Math.sin(Math.min(1,(x-1)*1.1)*Math.PI))-.38*smooth(d.lift),0,1)}

// ---------------------------------------------------------------- guns: the pistol on the floor, everything back afterwards
/** The pistol from the first shelf fades from round 4; on the floor it must stay a chance: a plain guest falls after T.SHOTS hits, in every round. */
function grit(s,def,a){if(a?.down?.need>0&&def?.id===T.LAST)s.damage=Math.max(s.damage,RULES.HP(Z.round)/T.SHOTS)}
/** The pistol is only lent (armory.js): the guns, their bullets and their slop stay in the bag. */
function lend(a){const w=a.weapon,k={slots:a.slots.slice(),id:w.def?.id||a.gun,ammo:w.ammo};if(k.id!==T.LAST){giveWeapon(a,T.LAST,{lend:true});own(a,k)}else w.ammo=Math.max(w.ammo,a.stats.mag||1);return k}
const own=(a,k)=>{a.slots.length=0;a.slots.push(...k.slots)};
function handBack(a,k){own(a,k);if(a.weapon.def?.id!==k.id){giveWeapon(a,k.id);a.weapon.ammo=k.ammo}a.weapon.reload=-1}

// ---------------------------------------------------------------- the four doors: down, up, out, back
/** G.save: kill() in combat.js asks before it knocks somebody out. True = not this time. */
function save(v,o={}){if(!Z.on||!mate(v))return false;const fell=o.kind==='fall';if(fell){rescue(v);if(v._m)v._m.dead=0}      // dead=0 tells match.js that this fall is dealt with; pre() takes it back
 if(!v.down&&!Z.lost)down(v,o.a&&o.a!==v?o.a:null);v.hp=1;return true}
/** Off the map: back to the last place where they stood safely. */
function rescue(v){const p=v.sure2||v.sure;if(p)v.pos.copy(p);else Z.ctx?.place(v);v.vel.set(0,0,0);v.airTime=0;v.onGround=true}
/** To the floor. by = the zombie that did it, or null. */
export function down(v,by=null){if(v.down||!v.alive||!mate(v))return false;
 const self=!!Z.parts?.drinks?.pickup?.(v),s=v.status;                   // ask Buddy Brew first: z:down takes the drinks away
 if(v.shield.on){v.shield.on=false;bus.emit('shield',{a:v,on:false,broken:true})}
 v.melee.t=-1;v.guard=false;v.ads=0;v.weapon.burstLeft=0;v.weapon.reload=-1;v.hp=1;s.burn=s.poison=s.frost=0;v.vel.multiplyScalar(.12);v.vel.y=Math.min(0,v.vel.y);resetMovement(v);v.streak=0;const keep=lend(v);
 const d=v.down={t:RULES.DOWN_TIME,by,help:0,helper:null,self,age:0,lift:0,selfT:0,said:-9,keep,use:null,fight:0,need:v.isMe&&!self&&v.fought!==Z.round&&Z.phase==='fight'?clamp(Z.left,1,each(b=>b!==v&&isUp(b))?T.NEED:T.NEED1):0,last:null,won:false};lay(v);if(d.need){v.mods||=[];if(!v.mods.includes(grit))v.mods.push(grit);refreshStats(v)}
 d.use=addUse({kind:'help',who:v,id:'help'+v.id,pos:v.pos,r:T.REACH,pay:false,hold:helpTime,during:(a,k)=>helping(v,a,k),
  label(a){if(a===v||!v.down||!standing(a))return null;return{text:`Help ${v.name} up`,cost:0,icon:'help'}},
  act(a){return a!==v&&!!v.down&&standing(a)&&up(v,a)}});
 stat(v).downs++;bus.emit('z:down',{a:v,by});return true}
/** Seconds this toy needs to help somebody up. */
export const helpTime=a=>RULES.REVIVE_TIME/Math.max(.5,Z.parts?.drinks?.helpSpeed?.(a)||1);
/** Whoever helps says how far they are, every step (people: tickets.js through use.during, bots: allies.js). */
export function helping(v,a,p){const d=v?.down;if(!d||!standing(a))return;d.said=G.time;d.saidP=clamp(p,0,1);d.saidBy=a}
/** On your feet again. by = who helped (null: alone, the round is over, or a shared life). */
export function up(v,by=null,{full=false,protect=T.PROTECT}={}){const d=v.down;if(!d)return false;v.down=null;dropUse(d.use);v.lowFrom=v.low;v.lowT=0;v.intent.crouch=false;
 handBack(v,d.keep);if(d.need)refreshStats(v);if(v.stats?.secondWinds)v.status.winds=v.stats.secondWinds;v.hp=Math.max(1,Math.round(v.maxHp*(full?1:.5)));v.hurtT=G.time;v.protect=protect;
 if(by){stat(by).revives++;Z.parts?.tickets?.give?.(by,RULES.REVIVE,'revive',v.pos)}
 burst({pos:A.copy(v.pos).setY(v.pos.y+.7),n:9,colors:GLITTER,kind:'star',size:.1,speed:3.4,spread:1,life:.7,gravity:6,drag:1.5,jitter:.3});
 bus.emit('z:up',{a:v,by});return true}
/** Knocked out from the floor: it counts. Standing up waits for step(), because the shot that did it is still being worked out. */
export function ko(e){const a=e.a,d=a?.down;if(!d||!a.isMe||!e.v?.horde||Z.lost)return;d.fight++;d.t=Math.min(RULES.DOWN_TIME,d.t+T.MORE);wipe=Math.max(0,wipe-T.MORE);if(d.need&&d.fight>=d.need)d.won=true;bus.emit('z:fight',{a,n:d.fight,need:d.need})}
/** Up by your own hands: whoever stands too close stumbles back, so that you do not fall again at once. */
function rise(a){a.fought=Z.round;up(a,null);a.hp=Math.max(1,Math.round(a.maxHp*T.TIRED));for(const z of Z.horde){if(!z.alive||z.boss||z.pos.distanceTo(a.pos)>T.ROOM)continue;const dir=z.pos.clone().sub(a.pos).setY(0);if(dir.lengthSq()<.01)dir.set(1,0,0);damage(z,1,{a:null,kind:'explode',knock:0,dir:dir.normalize(),throwBy:5,up:2});if(z.alive){z.stun=Math.max(z.stun||0,.8);z.attack=-1}}}
/** Time is over: gone until the round ends, in a puff of glitter. The body does not tumble, it was already lying there. */
function out(v){const d=v.down;v.down=null;dropUse(d.use);stand(v);handBack(v,d.keep);v.out={t:0,watch:null,keep:d.keep,held:true};
 v.alive=false;v.hp=0;v.respawn=0;v.vel.set(0,0,0);if(v.puppet)v.puppet.was=false;resetMovement(v);A.copy(v.pos).setY(v.pos.y+.35);
 burst({pos:A,n:26,colors:GLITTER,kind:'star',size:.11,speed:4.6,spread:1,life:1.1,gravity:5,drag:1.8,jitter:.45});burst({pos:A,n:8,colors:[0xfff3c4,0xffffff],kind:'puff',size:.3,size2:.85,speed:1.5,spread:1,life:.6,drag:3,jitter:.4});
 bus.emit('z:out',{a:v})}
/** Back in the game beside a friend, with the guns they had. */
function back(v,friend,o={}){const k=v.out.keep;v.out=null;Z.ctx.revive(v,{at:beside(friend||v),gun:k.id,protect:o.protect??T.AGAIN});own(v,k);if(!o.full)v.hp=v.maxHp}
/** Free floor two steps from a friend, behind them if possible. */
function beside(b){const W=G.world,p=b.pos;if(W?.ground)for(let r=1.7;r<3.4;r+=.8)for(let i=0;i<8;i++){const y=b.yaw+Math.PI+(i%2?1:-1)*Math.ceil(i/2)*.785,sx=-Math.sin(y),sz=-Math.cos(y),g=W.ground(p.x+sx*r,p.y+.7,p.z+sz*r);
  if(g==null||Math.abs(g-p.y)>.6||!W.los(A.set(p.x,p.y+.8,p.z),B.set(p.x+sx*(r+.5),g+.8,p.z+sz*(r+.5))))continue;return{x:p.x+sx*r,y:g+.02,z:p.z+sz*r,yaw:b.yaw}}
 return{x:p.x,y:p.y+.02,z:p.z,yaw:b.yaw}}

// ---------------------------------------------------------------- everybody on the floor
/** One shared life: a ring of air throws the horde back, it needs a moment to get over it, and everybody stands up, also those who were out. */
function again(){Z.lives--;wipe=0;let n=0;each(a=>{if(!a.down)return;for(let i=0;i<n;i++)if(spots[i].distanceToSquared(a.pos)<25)return;(spots[n]||=new Vector3()).copy(a.pos);if(++n>5)return true});
 for(let i=0;i<n;i++)bus.emit('explode',{pos:spots[i].clone().setY(spots[i].y+.5),r:6,a:null,def:null,color:0xffc94d,wave:true});
 for(const z of Z.horde.slice()){if(!z.alive)continue;let bd=1e9,b=null;for(let i=0;i<n;i++){const d=spots[i].distanceTo(z.pos);if(d<bd){bd=d;b=spots[i]}}if(!b||bd>T.WAVE)continue;
  const k=1-bd/T.WAVE,dir=z.pos.clone().sub(b).setY(0);if(dir.lengthSq()<.01)dir.set(1,0,0);damage(z,1,{a:null,kind:'explode',knock:0,dir:dir.normalize(),throwBy:T.THROW*(.45+.55*k),up:3+3*k});if(z.alive){freeze(z,.7,3.5);z.stun=Math.max(z.stun||0,.6+1.6*k);z.attack=-1}}
 let friend=null;each(a=>{if(a.down){friend||=a;up(a,null,{full:true,protect:T.AGAIN})}});each(a=>{if(a.out)back(a,friend,{full:true})});
 bus.emit('z:life',{left:Z.lives})}
const spots=[];
/** No life left. */
function lose(){wipe=0;cleared=false;const at=new Vector3();let n=0;each(a=>{if(a.down){at.add(a.pos);n++}});if(n)at.multiplyScalar(1/n);else each(a=>{at.copy(a.pos);return true});Z.lost={t:0,at};bus.emit('z:over',{n:Z.round})}
/** Seen enough? A fresh press of fire, jump or use by any person ends the ride. The buttons you held while you fell do not count. */
function hurry(a,I){const L=Z.lost;if(L.done||!a.isMe||a.bot||L.t<T.LOOK)return;const on=!!(I.fire||I.fireHeld||I.jump||I.jumpHeld||I.use||I.useHeld);if(!on)a.rideUp=L;else if(a.rideUp===L)L.t=Math.max(L.t,T.RIDE-.1)}
/** The ride, then the end. The horde leaves one step earlier, so that nobody stands frozen in the winners' photo. */
function ride(dt){const L=Z.lost;if(L.done)return;L.t+=dt;if(L.t>T.RIDE-.1&&!cleared){cleared=true;Z.parts?.brain?.clear?.();return}if(L.t<T.RIDE)return;L.done=true;
 each(a=>{const d=a.down;if(d){a.down=null;dropUse(d.use);handBack(a,d.keep);a.hp=a.maxHp}a.out=null;stand(a)});Z.ctx?.finish({wait:.3})}

// ---------------------------------------------------------------- the parts index.js calls
const still=I=>{I.x=I.z=0;I.jump=I.jumpHeld=I.dash=I.shield=I.melee=I.sprint=I.crouch=I.fire=I.fireHeld=I.ads=I.reload=I.use=false;I.slot=-1};
export function start(){wipe=0;cleared=false;Z.lost=null;Z.lives=RULES.LIVES;G.save=save;each(a=>{stand(a);a.down=a.out=null;a.fought=0;a.lowFrom=a.lowT=0;(a.sure||=new Vector3()).copy(a.pos);(a.sure2||=new Vector3()).copy(a.pos);a.sureT=0})}
export function clear(){Z.lost=null;wipe=0;each(a=>{stand(a);a.down=a.out=null})}
/** Before anybody moves: bend what the fallen want, catch who falls off the map, let the ones who are out look around. */
export function pre(dt){const floor=(G.level?.killY??-12)+3;for(let i=0;i<G.actors.length;i++){const a=G.actors[i];if(!mate(a))continue;const I=a.intent;
 if(a.out){look(a,dt);continue}if(!a.alive)continue;if(a._m?.dead>=0)a._m.dead=-1;
 if(a.pos.y<floor||!Number.isFinite(a.pos.y)){rescue(a);if(!a.down&&!Z.lost)down(a,null)}
 else if(a.onGround&&(a.sureT-=dt)<=0&&(a.groundNormal?.y??1)>.8&&reachable(a.pos)){a.sureT=.5;a.sure2.copy(a.sure);a.sure.copy(a.pos)}
 if(Z.lost){hurry(a,I);still(I);continue}if(!a.down)continue;
 const l=Math.hypot(I.x||0,I.z||0),k=l>.06?T.CRAWL/T.WALK/Math.max(.2,(a.stats?.moveSpeed||1)*(1-.12*(a.ads||0)))/l:0;I.x*=k;I.z*=k;I.crouch=true;I.jump=I.jumpHeld=I.dash=I.shield=I.melee=I.sprint=I.use=false;I.slot=-1;a.protect=Math.max(a.protect,.25)}}
/** Out: whose back do we see? The next friend with every pull of the trigger. */
function look(a,dt){const o=a.out,f=!!(a.intent.fireHeld||a.intent.fire),tap=f&&!o.held&&o.t>.5;o.held=f;o.t+=dt;const w=o.watch;if(w&&!tap&&standing(w)&&G.actors.includes(w))return;
 let first=null,next=null,seen=false;each(b=>{if(b===a||!standing(b))return;first||=b;if(seen&&!next)next=b;if(b===w)seen=true});if(next||first)o.watch=next||first;else if(!w||w.out||!G.actors.includes(w)){let any=null;each(b=>{if(b.down){any=b;return true}});o.watch=any}}
/** Is somebody lifting them right now? */
function helped(d){const on=G.time-d.said<.12;d.helper=on?d.saidBy:null;d.help=on?d.saidP:0}
export function step(dt){if(Z.lost){each(a=>{sink(a,dt);if(a.down){a.hp=1;a.hurtT=G.time}});ride(dt);return}
 for(let i=0;i<G.actors.length;i++){const a=G.actors[i];if(!mate(a))continue;const d=a.down;if(!d){sink(a,dt);continue}
  a.hp=1;a.hurtT=G.time;a.status.burn=a.status.poison=0;helped(d);if(d.won){sink(a,dt);rise(a);continue}
  if(d.self){d.selfT+=dt;d.help=Math.max(d.help,d.selfT/T.SELF);if(d.selfT>=T.SELF){sink(a,dt);up(a,null);continue}}
  else if(!d.helper&&Z.phase!=='break'&&wipe<=0&&(d.t-=dt)<=0){d.t=0;if(each(isUp)||each(alone)){out(a);continue}}      // the last ones never bleed out: the shared life decides
  sink(a,dt)}
 for(let i=Z.uses.length-1;i>=0;i--){const u=Z.uses[i];if(u.kind==='help'&&(!u.who.down||!G.actors.includes(u.who)))Z.uses.splice(i,1)}                                                        // somebody left the sofa while lying there
 if(!each(a=>a.down||a.out)||each(isUp)||each(alone)){wipe=0;each(a=>{if(a.down)a.down.last=null});return}
 let end=T.BREATH;each(a=>{const d=a.down;if(d?.need){d.need=Math.min(d.need,T.NEED1);end=T.FIGHT;if(d.fight>=d.need)d.won=true}});wipe+=dt;each(a=>{if(a.down)a.down.last=Math.max(0,end-wipe)});      // nobody stands: less is enough
 if(wipe>=end&&!each(a=>!!a.down?.won))Z.lives>0?again():lose()}
/** The round is over: whoever was out comes back, whoever lies stands up, and every fifth round brings one more shared life. */
bus.on('z:clear',e=>{if(!Z.on||Z.lost)return;if(e?.n>0&&e.n%5===0){Z.lives++;bus.emit('z:life',{left:Z.lives,more:true})}
 let friend=null;each(a=>{if(standing(a)&&(!friend||a.isMe&&!friend.isMe))friend=a});each(a=>{if(a.down){friend||=a;up(a,null)}});each(a=>{if(a.out)back(a,friend)})});
