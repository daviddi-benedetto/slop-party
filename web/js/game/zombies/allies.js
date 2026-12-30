// Good company: the bots on your side in Zombies, and the stand-in that plays a seat in tests (seat.auto). Ally wraps Bot (bot.js): same eyes, hands and feet, other wishes.
// A friend keeps 5 to 12 m from its person on the side they do not look at, shoots what is closest to a person first, walks out of a crowd in arcs instead of standing in it,
// helps whoever is on the floor, mends windows when it is quiet and buys with its own tickets, always a step below what the people have. It does about a sixth of the work and holds back beyond that.
// A stand-in has no person to look after: it saves up for doors, a gun, the power, drinks and the Slopinator in a sensible order.
// Things for sale: addUse({…,kind:'gun'|'ammo'|'drink'|'door'|'board'|'box'|'power'|'trap'|'slop'|'help', who:<fallen friend>}); without kind the place in the plan tells.
// Says what it does: bus 'z:shout'{a,what:'coming'|'thanks'|'help'|'behind'|'bought'|'ready',to}.
import {Vector3} from 'three';import {Z,G,bus,seatOf,RULES,HORDE,team,standing,reachable,roomAt,stat} from './state.js';
import {Bot,TUNE,flat,onScreen} from '../bot.js';import {clamp,rand,wrapPi} from '../../util.js';import {WEAPONS} from '../../weapons/index.js';
const SHARE=.17,GAP=[5,7.5,10],DIRS=16,v1=new Vector3(),v2=new Vector3();
const DX=Array.from({length:DIRS},(_,i)=>Math.cos(i*Math.PI*2/DIRS)),DZ=Array.from({length:DIRS},(_,i)=>Math.sin(i*Math.PI*2/DIRS));
/** What a gun is worth here: its price on the wall, or by rarity for those from the prize box. */
const worth=id=>id==='PewPistol'?0:(Z.plan?.guns||[]).find(g=>g.id===id)?.cost??900+(WEAPONS[id]?.tier||0)*350,best=a=>Math.max(0,...a.slots.map(worth));
const holdOf=(u,a)=>typeof u?.hold==='function'?u.hold(a):u?.hold||0;
/** Where a person looks, and how far p lies beside that line (metres; 99 = behind them). */
const beside=(o,p)=>{const fx=-Math.sin(o.yaw),fz=-Math.cos(o.yaw),x=p.x-o.pos.x,z=p.z-o.pos.z,f=x*fx+z*fz;return f<.5||f>16?99:Math.abs(x*fz-z*fx)};
const doors=()=>Z.plan?.doors||[],shutDoor=d=>!Z.open.has(d.rooms[0])||!Z.open.has(d.rooms[1]);
/** What a use is: its own word for it, or a guess from where it stands. */
const kinds=new WeakMap();
export function kindOf(u){if(u.kind)return u.kind;let k=kinds.get(u);if(k)return k;const P=Z.plan||{},at=(L,r)=>(L||[]).some(q=>q&&flat(q,u.pos)<r);
 for(const v of team())if(v.down&&(u.who===v||u.a===v||u.v===v||u.pos===v.pos))return'help';
 k=at([P.power],1.2)?'power':at([P.slop],2)?'slop':at((P.traps||[]).map(t=>t.panel),1)?'trap':at(P.guns,1)?'gun':at(P.drinks,1.3)?'drink':at(P.windows,1.4)?'board':at(P.boxes,1.6)?'box':at(P.doors,2.4)?'door':'other';kinds.set(u,k);return k}
const helpFor=v=>Z.uses.find(u=>u.kind!=='gift'&&(u.who===v||u.a===v||u.v===v||u.pos===v.pos||(kindOf(u)==='help'&&flat(u.pos,v.pos)<1.2)))||null;      // a gift (tickets.js) stands in the same place
const offer=(u,a)=>{try{return u.label?.(a)||null}catch{return null}};
/** The first shut door on the cheapest way to a room. */
function doorTo(room){const c={},from={},Q=[];for(const id of Z.open){c[id]=0;Q.push(id)}while(Q.length){Q.sort((p,q)=>c[p]-c[q]);const r=Q.shift();if(r===room)break;for(const d of doors())if(d.rooms.includes(r)){const o=d.rooms[0]===r?d.rooms[1]:d.rooms[0],n=c[r]+(shutDoor(d)?d.cost:1);if(c[o]===undefined||n<c[o]){c[o]=n;from[o]=[r,d];Q.push(o)}}}
 let r=room,first=null;while(from[r]){if(shutDoor(from[r][1]))first=from[r][1];r=from[r][0]}return first}

export class Ally extends Bot{
 constructor(a,d){super(a,d);this.stand=a.isMe;this.i=0}
 setDifficulty(d){super.setDifficulty(d);const T=this.t;this.t=this.a.isMe?{...T,err:T.err*1.15,react:T.react+.06,duel:1,head:.22}:{...T,err:T.err+1,react:T.react+.12,duel:1.05,head:.06,burst:[.35,.8],pause:[.35,.75],hop:0,dodge:.2,guard:0}}
 reset(){super.reset();const t=G.time;this.job=null;this.near=[];this.mob=0;this.close=99;this.fleeT=0;this.sx=this.sz=0;this.calm=0;this.held=0;this.skip=new Map();this.post=new Vector3().copy(this.a.pos);this.postT=0;
  Object.assign(this.next,{sense:t+rand(.1),job:t+rand(.2,.5),steer:t,shop:t+(this.a.isMe?1:rand(4,8)),say:t,arms:t+1,wish:t+1,look:t,flee:t});this.lookYaw=this.a.yaw}
 /** The person this friend looks after: they are shared out, and somebody in trouble comes first. */
 boss(){if(this.stand)return null;let b=null,bs=1e9;for(const s of G.seats){const o=s.actor;if(!o||!standing(o))continue;const q=((s.i-this.i)%G.seats.length+G.seats.length)%G.seats.length*6+flat(o.pos,this.a.pos)*.2-(o.hp<o.maxHp*.5?8:0)-(o===this.ward?4:0);if(q<bs){bs=q;b=o}}return this.ward=b}
 say(what,to){if(!to?.isMe&&G.time<this.next.say)return;this.next.say=G.time+6;bus.emit('z:shout',{a:this.a,what,to})}

 // ---- eyes ----
 /** How much this zombie matters: near a person first, then near me. */
 weigh(z){const a=this.a,da=flat(z.pos,a.pos);let dp=99,s=0;if(this.stand)dp=da;else for(const q of G.seats){const o=q.actor;if(!o||o.out)continue;const d=flat(o.pos,z.pos)-(o.down?3:0);if(d<dp){dp=d;s=!o.down&&d>5&&beside(o,z.pos)<1.2?-7:0}}   // what they aim at is theirs
  s-=dp+da*.35+Math.abs(z.pos.y-a.pos.y)*.6;if(da<4)s+=(4-da)*5;if(z===this.target)s+=2.5;if(z.mode==='rise')s-=5;if(this.job?.who&&flat(this.job.who.pos,z.pos)<4)s+=8;
  for(const b of G.actors)if(b!==a&&b.bot?.target===z&&b.side===a.side)s-=3;return s}
 senses(){const a=this.a,N=this.near,C=this.cand||=[];N.length=C.length=0;this.mob=0;this.close=99;
  for(const z of Z.horde){if(!z.alive)continue;const d=flat(z.pos,a.pos),dy=Math.abs(z.pos.y-a.pos.y);if(dy<3&&z.mode!=='window'&&d<11){z._d=d;N.push(z)}if(d<40){z._w=0;C.push(z)}}
  N.sort((p,q)=>p._d-q._d);let k=0;for(let i=0;i<N.length;i++){const z=N[i];if(z._d<7&&i<8&&(this.look(z)||G.time-(this.mem.get(z.id)?.last??-9)<1)){if(z._d<5)this.mob++;if(z._d<this.close)this.close=z._d;N[k++]=z}}N.length=k;   // only those with no wall between us count
  for(const z of C)z._w=this.weigh(z);C.sort((p,q)=>q._w-p._w);const n=Math.min(C.length,5);for(let i=0;i<n;i++)this.look(C[i]);if(C.length>5)this.look(C[5+(this.turnI=((this.turnI||0)+1)%(C.length-5))]);
  for(const [id,m] of this.mem)if(!m.o.alive||!m.o.horde)this.mem.delete(id);
  const tot=Z.horde.length?this.total():0,mine=stat(a).kos;this.calm=this.stand?0:clamp((mine-SHARE*tot-1)/3,0,1);const b=this.ward;if(b&&(b.down||b.hp<b.maxHp*.4)||a.down)this.calm=0;else if(this.close<3)this.calm*=.6}   // in trouble nobody holds back
 total(){let n=0;for(const k in Z.stats)n+=Z.stats[k].kos;return n}
 choose(){let best=null,bs=-1e9;for(const m of this.mem.values()){if(!m.o.alive||G.time-m.last>.6)continue;const s=this.weigh(m.o);if(s>bs){bs=s;best=m.o}}if(best!==this.target){this.target=best;this.burst=0;this.first=true}}
 threat(o){const m=o?.horde&&this.note(o);if(m){m.pos.copy(o.pos);if(!m.vis)m.last=Math.max(m.last,G.time-.3)}}
 rest(){super.rest();this.pause*=1+this.calm*5}
 /** Enough done for now, and nobody is in danger: watch it with the gun up and leave it to the people. */
 spare(o,d){if(this.calm<.5||d<5)return false;for(const s of G.seats)if(s.actor&&flat(s.actor.pos,o.pos)<6)return false;return true}

 // ---- wishes ----
 quiet(){return(Z.phase==='break'||Z.left<=3)&&this.close>9}
 /** Is somebody of the people about to buy this? Then hands off. */
 theirs(u,cost){for(const s of G.seats){const o=s.actor;if(!o||o===this.a||!standing(o))continue;const d=flat(o.pos,u.pos);if(d<4||(d<10&&beside(o,u.pos)<1.5))return true;if(cost&&(o.tickets||0)>=cost*.6&&d<22&&kindOf(u)==='gun'&&!o.slots.includes(u.id))return true}return false}
 /** The best thing of a kind this toy can have now: f(use,label) scores it, null = no. */
 seek(kind,f=(u,l)=>-(l.cost||0),pay=true){let b=null,bs=-1e9,a=this.a;for(const u of Z.uses){if(kindOf(u)!==kind||(this.skip.get(u)||0)>G.time||!(reachable(u.pos)||kind==='door'))continue;const l=offer(u,a);if(!l||(l.ok===false&&l.why!=='tickets')||(pay&&(l.cost||0)>(a.tickets||0)))continue;const s=f(u,l);if(s!==null&&s-flat(u.pos,a.pos)*2>bs){bs=s-flat(u.pos,a.pos)*2;b={u,cost:l.cost||0,kind}}}return b}
 low(){const a=this.a,d=a.weapon.def,r=a.reserve?.[d?.id];return r!==undefined&&Number.isFinite(r)&&r+a.weapon.ammo<(a.stats?.mag||10)*2}
 gunId(u){return WEAPONS[u.id]?u.id:WEAPONS[u.gun]?u.gun:(Z.plan?.guns||[]).find(g=>flat(g,u.pos)<1)?.id}
 /** A gun from the wall: better than mine, and for friends never better than what the people carry. */
 gun(top,pay=true){const a=this.a,have=best(a);return this.seek('gun',(u,l)=>{const id=this.gunId(u);if(!id||a.slots.includes(id)||worth(id)<=have||worth(id)>top)return null;if(!this.stand&&this.theirs(u,l.cost))return null;return this.stand&&l.cost>(a.tickets||0)?-l.cost:worth(id)*.1},pay)}
 ammo(){return this.low()?this.seek('ammo',(u,l)=>a_has(this.a,this.gunId(u))?0:null)||this.seek('gun',(u,l)=>a_has(this.a,this.gunId(u))?0:null):null}
 shop(){return this.stand?this.save():this.modest()}
 /** Friends: up to what the people have, but never less than what the round asks for (a pistol in round 4 helps nobody); never the prize box, the Slopinator or a trap; a door as soon as somebody stared at it without the tickets. */
 modest(){const a=this.a,P=G.seats.map(s=>s.actor).filter(Boolean);let b=this.wished()||this.ammo();if(b)return b;
  const n0=Z.round+(Z.phase==='break'?1:0),top=Math.max(n0>=8?1500:n0>=6?1200:n0>=4?750:n0>=2?500:0,...P.map(best));if(top>0&&(b=this.gun(top)))return b;
  const n=a.drinks?.length||0;if(n<2&&P.every(o=>(o.drinks?.length||0)>n||o.out)){b=this.seek('drink',(u,l)=>this.theirs(u)?null:(/buddy|tank/.test(u.id||'')?500:0)-l.cost*.2);if(b)return b}return null}
 /** The door somebody of the people wants and cannot pay. */
 wished(){for(const d of doors())if(d.wish>=2&&shutDoor(d)&&(this.a.tickets||0)>=d.cost&&!team().some(o=>o!==this.a&&o.bot?.job?.door===d)){const u=this.seek('door',u=>flat(u.pos,d)<2.4?0:null);if(u)return{...u,door:d}}return null}
 /** The stand-in: the first open wish counts; not enough tickets = save up. */
 save(){const a=this.a,t=a.tickets||0,P=Z.plan||{},n=a.drinks?.length||0,mine=best(a),can=b=>b&&b.cost<=t?b:null,some=(k,f)=>this.seek(k,f,false);
  const door=room=>{const d=doorTo(room);return d&&some('door',u=>flat(u.pos,d)<2.4?0:null)},rm=q=>q&&(q.room||roomAt(q)?.id);let b;if(this.slopT>G.time)return this.seek('slop',(u,l)=>l.cost?null:0);b=this.ammo();if(b)return b;   // the gun is in the machine: wait for it
  if(Z.open.size<2&&(b=door('hall')||some('door')))return can(b);
  if(!mine&&(b=this.gun(1e9,false)))return can(b);
  if(!Z.power&&P.power){if(b=door(rm(P.power)))return can(b);if(b=some('power'))return b}
  if(n<1&&(b=some('drink',(u,l)=>-l.cost*.2)))return can(b);
  if(mine<1200&&(b=this.gun(1e9,false)))return can(b);
  if(n<2){if(b=some('drink'))return can(b);const d=(P.drinks||[]).find(q=>!Z.open.has(q.room));if(d&&(b=door(d.room)))return can(b)}
  if(mine<1500&&(b=some('box')))return can(b);
  if(P.slop){if(b=door(rm(P.slop)))return can(b);if((a.slop?.[a.weapon.def?.id]||0)<2&&(b=some('slop')))return can(b)}
  if(n<RULES.DRINKS&&(b=some('drink')))return can(b);
  return can(some('door')||some('box'))}
 /** Windows with a gap, near the people first. */
 board(){let b=null,bs=1e9;for(const w of Z.plan?.windows||[]){if(!(w.n<6)||!Z.open.has(w.room))continue;const u=Z.uses.find(u=>kindOf(u)==='board'&&flat(u.pos,w)<1.6);if(!u||(this.skip.get(u)||0)>G.time||!offer(u,this.a)||this.theirs(u)||taken(u,this))continue;const q=flat(w,this.a.pos)+(this.ward?flat(w,this.ward.pos)*1.5:0)+w.n*2;if(q<bs&&flat(w,this.ward?.pos||this.a.pos)<26){bs=q;b={u,kind:'board',win:w,cost:0}}}return b}

 // ---- what to do now ----
 decide(){const a=this.a,t=G.time;let J=this.job;const b=this.boss();
  if(J?.kind==='help'){if(J.who.down&&!J.who.out&&team().includes(J.who))return;this.job=J=null;this.held=0}
  // somebody is on the floor: people first, one helper each, and not into a crowd unless time runs out
  let v=null,bs=1e9;for(const o of team())if(o!==a&&o.down&&!o.out){if(team().some(q=>q!==a&&q.bot?.job?.who===o&&!q.down&&flat(q.pos,o.pos)<flat(a.pos,o.pos)+6))continue;const crowd=Z.horde.reduce((n,z)=>n+(z.alive&&flat(z.pos,o.pos)<4?1:0),0),left=o.down.t??RULES.DOWN_TIME;if(crowd>4&&left>12&&t-(o._downAt??=t)<5)continue;const q=flat(o.pos,a.pos)-(o.isMe?30:0);if(q<bs){bs=q;v=o}}else if(!o.down)o._downAt=undefined;
  if(v){this.job={kind:'help',who:v,until:t+40};this.held=0;this.path=null;this.say('coming',v);return}      // zhud.js reads the job and says who is coming: one voice, one place
  if(J&&t>J.until&&J.u)this.skip.set(J.u,t+30);   // no way there
  if(J){const l=J.u&&Z.uses.includes(J.u)&&offer(J.u,a);if(t>J.until||!l||(this.close<(this.stand?4:6)&&this.held<.05)||(!this.stand&&J.kind!=='door'&&Z.phase==='fight'&&Z.left>3)||(J.cost>(a.tickets||0))){this.job=null;this.held=0}else return}
  if(!this.stand&&t>this.next.wish&&this.close>6){this.next.wish=t+.8;const w=this.wished();if(w){this.job={...w,until:t+20};this.held=0;this.path=null;if(w.door.by&&!w.door.told){w.door.told=true;Z.ctx?.notice?.(`${a.name} pays for the door`,'',a.team,w.door.by)}return}}      // also in the middle of a round: somebody is waiting there
  if(t>this.next.shop&&(this.quiet()||this.stand&&this.close>7)){this.next.shop=t+rand(1,2);let w=this.shop();if(w&&(this.quiet()||flat(w.u.pos,a.pos)<16||w.kind==='ammo')||(w=this.quiet()&&this.board())){this.job={...w,until:t+(w.kind==='board'?9:16)};this.held=0;this.path=null;return}}
  if(!this.stand)this.seatPost(b);else if(t>this.postT){this.postT=t+rand(3,6);this.roost()}}
 /** Where to stand: 5 to 12 m from the person, where they do not look, not in their line of fire, not in a door. */
 seatPost(b){const t=G.time;if(!b)return;const far=flat(this.post,b.pos),bad=far>12.5||far<4||beside(b,this.post)<1.3||flat(this.a.pos,b.pos)>14;if(t<(bad?this.postAt||0:this.postT))return;this.postAt=t+.8;this.postT=t+rand(5,8);
  let best=null,bs=-1e9;const home=roomAt(b.pos)?.id;for(let i=0;i<10;i++){const q=rand(6.28),r=GAP[i%3]*rand(.9,1.15),x=b.pos.x+Math.cos(q)*r,z=b.pos.z+Math.sin(q)*r;v1.set(x,b.pos.y,z);if(!reachable(v1))continue;const p=G.nav?.near?.(v1);if(!p||flat(p,v1)>1.2||Math.abs(p.y-b.pos.y)>2.5)continue;
   const fr=(-Math.sin(b.yaw)*(p.x-b.pos.x)-Math.cos(b.yaw)*(p.z-b.pos.z))/(r||1);let s=-fr*4-flat(p,this.a.pos)*.15+(roomAt(p)?.id===home?3:0);if(beside(b,p)<2)s-=8;for(const d of doors())if(flat(d,p)<2.8)s-=6;
   v2.set(p.x,p.y+1.3,p.z);v1.set(b.pos.x,b.pos.y+1.3,b.pos.z);if(G.world.los(v1,v2))s+=4;for(const o of team())if(o!==this.a&&o!==b){const d=flat(o.bot?.post&&!o.isMe?o.bot.post:o.pos,p);if(d<6)s-=6-d}
   if(s>bs){bs=s;best=p}}if(best)this.post.copy(best)}
 /** The stand-in likes the middle of the biggest open room, near its friends. */
 roost(){let best=null,bs=-1e9;if(Z.phase==='fight'&&Z.left<7&&!this.target){for(const z of Z.horde)if(z.alive&&reachable(z.pos)){const s=-flat(z.pos,this.a.pos);if(s>bs){bs=s;best=z.pos}}if(best){this.post.copy(best);return}}   // the last ones: go and look for them
  bs=-1e9;for(let i=0;i<8;i++){const p=G.nav?.random?.(this.a.pos,4,18);if(!p||!reachable(p)||p.y>this.a.pos.y+1.5)continue;let s=rand(3);const r=roomAt(p);if(r)s+=Math.min(6,Math.min(p.x-r.x0,r.x1-p.x,p.z-r.z0,r.z1-p.z));for(const z of Z.horde)if(z.alive){const d=flat(z.pos,p);if(d<7)s-=7-d}if(s>bs){bs=s;best=p}}if(best)this.post.copy(best)}
 /** Out of the crowd: a place away from them that keeps the way I am already running, so it becomes a loop and not a corner. */
 escape(){const a=this.a;let cx=0,cz=0,n=0;for(const z of this.near){const w=1/Math.max(1,flat(z.pos,a.pos));cx+=z.pos.x*w;cz+=z.pos.z*w;n+=w}if(!n)return false;cx/=n;cz/=n;const vx=a.vel.x,vz=a.vel.z,sp=Math.hypot(vx,vz)||1;let best=null,bs=-1e9;
  for(let i=0;i<10;i++){const p=G.nav?.random?.(a.pos,8,22);if(!p||!reachable(p))continue;const x=p.x-a.pos.x,z=p.z-a.pos.z,l=Math.hypot(x,z)||1,ax=a.pos.x-cx,az=a.pos.z-cz,al=Math.hypot(ax,az)||1;let s=(x*ax+z*az)/l/al*5+(x*vx+z*vz)/l/sp*3-(this.ward?Math.max(0,flat(p,this.ward.pos)-13)*.5:0);
   for(const q of Z.horde)if(q.alive){const d=flat(q.pos,p);if(d<8)s-=(8-d)*.7}const r=roomAt(p);if(r)s+=Math.min(3,Math.min(p.x-r.x0,r.x1-p.x,p.z-r.z0,r.z1-p.z)*.6);if(s>bs){bs=s;best=p}}
  return!!best&&this.route(best,'flee')}

 // ---- feet ----
 /** One of 16 ways (or standing still): toward the goal, away from claws, walls and ledges, out of the people's line of fire. gx,gz = wished way, w = how much it matters. */
 steer(gx,gz,w){const a=this.a,t=G.time;if(t<this.next.steer){this.wx=this.sx;this.wz=this.sz;return}this.next.steer=t+.1;const weak=a.hp<a.maxHp*.5?1.6:1,trap=Z.parts?.power?.danger,hot=!!trap&&trap(a.pos,4);let bx=0,bz=0,bs=-1e9;
  for(let i=-1;i<DIRS;i++){const x=i<0?0:DX[i],z=i<0?0:DZ[i],px=a.pos.x+x*2.2,pz=a.pos.z+z*2.2;let s=i<0?0:(x*gx+z*gz)*w+(x*this.sx+z*this.sz)*.45-.25;if(hot){v1.set(px,a.pos.y,pz);if(trap(v1,1))s-=6}
   for(const q of this.near){const qx=q.pos.x+q.vel.x*.35,qz=q.pos.z+q.vel.z*.35,d=Math.hypot(px-qx,pz-qz);if(d<6.5)s-=(6.5-d)**2*.13*weak}
   for(const o of team()){if(o===a||!standing(o))continue;const d=Math.hypot(px-o.pos.x,pz-o.pos.z);if(d<2.2&&this.job?.who!==o)s-=(2.2-d)*2;if(o.isMe&&!this.stand){v1.set(px,0,pz);const q=beside(o,v1);if(q<1.2)s-=(1.2-q)*2.2}}
   if(s>bs&&(i<0||this.free(x,z,2.2))){bs=s;bx=x;bz=z}}
  this.sx=this.wx=bx;this.sz=this.wz=bz}
 /** Walk to p; true when within r of it. */
 go(p,r,kind){const a=this.a,d=flat(p,a.pos);if(d<r&&Math.abs(p.y-a.pos.y)<2.6){this.path=null;this.goalKind='';return true}
  if((this.goalKind!==kind||!this.path||flat(this.goal,p)>1.5)&&G.time>this.next.plan){if(this.route(v2.copy(p),kind))this.next.plan=G.time+.5}
  if(!this.follow(this.dt)){if(d<4){this.wx=(p.x-a.pos.x)/d;this.wz=(p.z-a.pos.z)/d}else if(this.path===null&&G.time>this.next.plan+.4)this.next.plan=G.time}return false}
 /** A power-up on the floor: a stand-in runs for it, a bot takes what the people leave lying for 9 s (drops.js keeps it from them until then). */
 gift(){const L=Z.parts?.drops?.lying;if(!L?.length||this.a.down)return null;let b=null,bs=this.stand?26:16;for(const d of L){if(!this.stand&&d.age<8||!reachable(d.pos))continue;const q=flat(d.pos,this.a.pos);if(q<bs){bs=q;b=d}}return b}
 move(){const a=this.a,t=G.time,J=this.job,N=this.next;this.wx=this.wz=0;let hold=false;
  const helping=J?.kind==='help'&&this.held>0,hurt=a.hp<a.maxHp*.45,brave=J?.kind==='help',hot=brave?this.close<1.5||this.mob>=5||(hurt&&this.close<4):this.close<2.3||this.mob>=3||(hurt&&this.close<6);
  if(hot&&!(helping&&!hurt)&&!(J?.kind==='help'&&(J.who.down?.t??9)<7)){if(this.fleeT<t)this.path=null;this.fleeT=t+rand(.9,1.5)}
  if(this.fleeT>t){this.held=0;if((this.goalKind!=='flee'||!this.path)&&t>N.flee){N.flee=t+.25;this.escape()}const ok=this.goalKind==='flee'&&this.follow(this.dt);this.steer(this.wx,this.wz,ok?2.2:0);
   if(this.close<1.9&&this.mob>=3&&!(a.dash.cd>0)&&(this.wx||this.wz)&&this.free(this.wx,this.wz,4))a.intent.dash=true;return false}
  if(J){const at=J.kind==='help'?J.who.pos:J.u.pos,use=J.kind==='help'?helpFor(J.who):J.u,r=Math.max(.7,(use?.r||1.7)*.72);
   if(this.go(at,r,J.kind)){hold=true;this.held+=this.dt;const need=holdOf(use,a);this.hands(use,need?Math.min(1,this.held/need):1);if(J.kind==='gun'&&a.slots.length>=(a.carry||1)&&a.slots.length>1){let w=0;a.slots.forEach((id,i)=>{if(worth(id)<worth(a.slots[w]))w=i});if(a.slots[w]!==a.weapon.def.id){a.intent.slot=w;this.next.arms=t+2;return true}}   // hands full: the weaker one goes
    if(J.kind==='help')Z.parts?.downs?.helping?.(J.who,a,this.held/(need||1));if(use&&this.held>=need+.05)this.take(use,J)}else if(this.held>0&&flat(at,a.pos)>(use?.r||1.7))this.held=0;
   if(!hold&&this.close<4.5&&(this.wx||this.wz))this.steer(this.wx,this.wz,2.4);return hold}
  const gift=this.gift();if(gift){this.go(gift.pos,.5,'gift');if(this.close<5&&(this.wx||this.wz))this.steer(this.wx,this.wz,2.6);return false}
  const at=this.go(this.post,1.4,'post');if(this.close<7||this.ward&&(flat(this.ward.pos,a.pos)<2.4||!at&&beside(this.ward,a.pos)<1.4))this.steer(this.wx,this.wz,at?0:1.4);return false}
 /** The thing shows how far the hold is (a ring over a fallen friend); 0 once when the hand lets go. */
 hands(u,k){if(this.on&&this.on!==u||!k){const q=this.on;this.on=null;if(q)try{q.during?.(this.a,0,0)}catch{}}if(u&&k){this.on=u;try{u.during?.(this.a,k,this.dt)}catch{}}}
 /** Hands on it: tickets.js pays and acts; without tickets.js we do it here. */
 take(u,J){const a=this.a,f=Z.parts?.tickets?.useBy;let ok=false;try{if(f)ok=f(a,u);else{const l=offer(u,a);if(l&&l.ok!==false&&(l.cost||0)<=(a.tickets||0)){if(u.pay&&l.cost)a.tickets-=l.cost;ok=u.act(a)}}}catch(e){console.error('ally use',e.stack||e)}
  if(J.kind==='board'&&ok!==false){this.held=0;J.until=Math.max(J.until,G.time+2);if(J.win.n>=6)this.job=null;return}
  this.on=null;if(ok===false&&this.held<holdOf(u,a)*1.5+.5)return;
  if(ok===false)this.skip.set(u,G.time+(J.kind==='help'?1.5:15));else if(J.kind!=='help'){this.say('bought');if(J.kind==='slop'&&J.cost){this.slopT=G.time+16;this.post.copy(a.pos);this.postT=this.slopT}}this.job=null;this.held=0;this.next.shop=G.time+(this.stand?rand(.5,1.5):rand(4,9))}
 /** The best gun that still has rounds. */
 arms(){const a=this.a,w=a.weapon;this.next.arms=G.time+rand(1.2,2);if(a.slots.length<2||w.reload>=0&&this.close<5||this.burst>0)return;let b=-1,bs=-1;a.slots.forEach((id,i)=>{const r=a.reserve?.[id],has=id===w.def.id?w.ammo+(r??1):r??1,s=has<=0?-1:worth(id)+(a.slop?.[id]||0)*3000;if(s>bs){bs=s;b=i}});if(b>=0&&a.slots[b]!==w.def.id)a.intent.slot=b}
 /** Nothing to shoot: eyes on the side nobody watches. */
 gaze(dt){const a=this.a,b=this.ward,J=this.job;let y,p=0;if(J&&this.held>0){const q=J.who?.pos||J.u.pos;y=Math.atan2(a.pos.x-q.x,a.pos.z-q.z);p=clamp(Math.atan2((J.who?q.y+.3:q.y||1)-a.pos.y-a.eye,flat(q,a.pos)+.1),-.8,.6)}else if(Math.hypot(this.wx,this.wz)>.1)y=Math.atan2(-this.wx,-this.wz);
  else{if(G.time>this.next.look){this.next.look=G.time+rand(1.2,2.8);this.lookYaw=(b?Math.atan2(b.pos.x-a.pos.x,b.pos.z-a.pos.z):a.yaw)+rand(-1.1,1.1)}y=this.lookYaw}
  const k=1-Math.exp(-6*dt),m=5*dt;a.yaw=wrapPi(a.yaw+clamp(wrapPi(y-a.yaw)*k,-m,m));a.pitch+=clamp((p-a.pitch)*k,-m,m)}

 // ---- one frame ----
 think(dt){const a=this.a,I=a.intent,t=G.time,N=this.next;if(G.phase!=='play'||!Z.on)return super.think(dt);
  I.x=I.z=0;I.jump=I.fire=I.fireHeld=I.ads=I.reload=I.dash=I.shield=I.melee=I.use=I.useHeld=I.crouch=I.sprint=I.jumpHeld=false;I.slot=-1;if(!G.world||!a.weapon.def)return;this.dt=dt;
  if(t>N.sense){N.sense=t+rand(.09,.12);this.senses()}if(t>N.pick||this.target&&!this.target.alive){N.pick=t+rand(.2,.35);this.choose()}
  if(a.down){this.job=null;const f=team().find(o=>o!==a&&standing(o));if(f){const d=flat(f.pos,a.pos)||1;if(d>3){this.wx=(f.pos.x-a.pos.x)/d;this.wz=(f.pos.z-a.pos.z)/d}else this.wx=this.wz=0}if(!this.wasDown){this.wasDown=true;this.say('help')}}
  else{if(this.wasDown){this.wasDown=false;this.say('thanks')}if(t>N.job){N.job=t+rand(.25,.4);this.decide()}this.left=this.straight=0;this.detourT-=dt;
   const speed=Math.hypot(a.vel.x,a.vel.z);if(this.move())this.wx=this.wz=0;else{this.unstick(t,speed);if(this.detourT>0&&this.close>2){this.wx=this.ox;this.wz=this.oz}}this.recover(t,I)}
  if(this.on&&!this.held)this.hands(null,0);const o=this.target,m=o&&this.mem.get(o.id),W=a.weapon,def=W.def,hand=def.cls==='melee',lag=!!this.ward&&!a.down&&this.close>4&&flat(this.ward.pos,a.pos)>14,rush=this.job?.kind==='help'&&!this.held&&this.close>3&&flat(this.job.who.pos,a.pos)>5,busy=lag||rush||this.fleeT>t&&this.mob>=4&&this.close<3;   // too far away or needed: run first, shoot later
  if(m?.vis&&!busy){const d=a.pos.distanceTo(o.pos),off=this.point(dt,m);if(this.calm<.5&&d<(a.stats?.meleeReach||1.9)+.2&&!(a.melee.cd>0)&&!hand&&!a.down&&off<.6)I.melee=true;if(this.spare(o,d))this.burst=0;else this.shoot(dt,m,off,d);if(def.cls==='sniper'&&d>9||d>22)I.ads=true;
   const b=this.ward;if(b&&I.fireHeld&&flat(o.pos,b.pos)<4.5&&t>(this.backT||0)&&!onScreen(b,o)){this.backT=t+12;this.say('behind',b)}}
  else{this.burst=0;this.gaze(dt)}
  const mag=a.stats?.mag||def.mag||10;if(W.reload<0&&!hand&&(W.ammo<=0||W.ammo<mag*.5&&this.close>9&&!(m?.vis&&this.burst>0)))I.reload=true;if(t>N.arms&&!a.down)this.arms();
  const c=Math.cos(a.yaw),s=Math.sin(a.yaw);I.x=clamp(this.wx*c-this.wz*s,-1,1);I.z=clamp(-this.wx*s-this.wz*c,-1,1);I.jumpHeld=!a.onGround&&a.vel.y>0;
  const b=this.ward;I.sprint=I.z>.5&&!I.ads&&this.burst<=0&&(this.fleeT>t||this.job?.kind==='help'||b&&flat(b.pos,a.pos)>13)}}
const a_has=(a,id)=>!!id&&a.weapon.def?.id===id,taken=(u,me)=>team().some(o=>o!==me.a&&o.bot?.job?.u===u);

// ---- the part ----
let n=0;
/** Everybody on the sofa's side who has a brain gets this one: also bots who come later, and the toy of a person who left. */
function adopt(){for(const a of G.actors){if(a.horde||a.side===HORDE||!a.side)continue;for(const[o,k]of[[a,'bot'],[a._m,'brain']])if(o?.[k]instanceof Bot&&(!(o[k]instanceof Ally)||o[k].stand!==!!a.isMe)){const d=a.isMe?o[k].level:'normal';o[k]=new Ally(a,d);o[k].i=n++}}}
const visits=new Map(),forget=()=>{visits.clear();for(const d of doors()){d.wish=0;d.by=null;d.told=false}};
export function start(){n=0;forget();adopt()}
export function pre(){adopt()}
let tick=0;
/** Who stands at which shut door without enough tickets? A second and a half of staring, or a second visit, is a wish the friends may fulfil. */
export function step(dt){if((tick-=dt)>0)return;tick=.25;for(const d of doors()){if(!shutDoor(d))continue;for(const s of G.seats){const a=s.actor;if(!a||s.auto||!standing(a))continue;const k=a.id+d.id,r=flat(a.pos,d);if(r<2.6){const was=visits.get(k)||0;if((a.tickets||0)<d.cost){visits.set(k,was+.25);d.by=a;if(!was)d.wish=(d.wish||0)+1;if(was+.25>=1.5)d.wish=Math.max(2,d.wish)}}else if(r>4.5)visits.set(k,0)}}}
export function clear(){forget()}
