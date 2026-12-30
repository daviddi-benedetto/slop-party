// Bots: they see, hesitate, aim with a late and shaky hand, and keep moving. They only fill actor.intent, yaw and pitch, exactly like a player.
import {Vector3} from 'three';
import {G,eyePos,mates} from './state.js';
import {bus,clamp,rand,wrapPi,DEG} from '../util.js';
import {WEAPONS} from '../weapons/index.js';
import {seatOf} from './seats.js';
import {FAIR} from './fair.js';

/* react: seconds from seeing somebody to the first shot · err: hand shake (degrees) · lag: aims this far behind a moving body (s) · turn/snap: how fast the hand turns · track: how well it makes up for both bodies moving (0 to 1)
   burst/pause: seconds of fire and rest · slow: extra rest after a shot from a big slow gun · lead: how well it leads slow shots · guard/dodge: chance to answer a threat · hop: jumpiness
   Against people only: miss/ramp: the first shots go this far beside you (m) and close in over ramp seconds · crowd: how many may shoot one person at once, the others wait for their turn
   duel: hand shake against other bots, times err · polite: warns before it hits from outside your view · dmg: see fair.js
   Like people: wake: seconds of fright before they turn to somebody who shot them in the back · wrong: chance to look the wrong way first · wait: chance to hold fire at a raised shield and walk round it
   fist: how eagerly they punch at arm's length (chance per second) · nerve: chance to run for it when nearly out
   mercy: how much they ease off somebody who goes down again and again without getting anyone (see woe)
   greed: how much they go for the crown when somebody runs away with the match (see crown) */
export const TUNE={
 easy:  {react:.7, err:2.4,lag:.05,track:.4, turn:5.5,snap:8, burst:[.4,.8], pause:[.5,.95],slow:1.1,lead:.5, guard:.2, dodge:.25,hop:.35,crowd:1,head:.03,miss:1.2,ramp:2.3,polite:true, duel:.9, wake:[.35,1.1],wrong:.25,wait:.32,fist:1.2,nerve:.4, mercy:1, greed:.3,dmg:FAIR.easy.dmg},
 normal:{react:.3,err:1.15,lag:0, track:.85,turn:8,  snap:10,burst:[.7,1.4], pause:[.15,.32],slow:.5, lead:.8, guard:.55,dodge:.6, hop:.6, crowd:2,head:.12,miss:.9, ramp:1.25,polite:true, duel:1.2,wake:[.2,.7],  wrong:.25,wait:.7, fist:3,  nerve:.34,mercy:1,greed:1,dmg:FAIR.normal.dmg},
 hard:  {react:.26,err:.8, lag:0,  track:1,  turn:10, snap:14,burst:[.9,1.7], pause:[.1,.25], slow:.1, lead:.95,guard:.7, dodge:.75,hop:.8, crowd:3,head:.25,miss:.7, ramp:.7, polite:true, duel:1.3,wake:[.05,.3], wrong:.08,wait:.86,fist:6,  nerve:.22,mercy:.3,greed:1,dmg:FAIR.hard.dmg},
 brutal:{react:.16,err:.6, lag:0,  track:1,  turn:15, snap:22,burst:[1.2,2.2],pause:[.06,.18],slow:0,  lead:1,  guard:.85,dodge:.85,hop:.9, crowd:3,head:.45,miss:.5, ramp:.3, polite:false,duel:1.5,wake:[0,.12],  wrong:0,  wait:.95,fist:12, nerve:.1, mercy:0, greed:1,dmg:FAIR.brutal.dmg}};
const LEVELS=['easy','normal','hard','brutal'];
const RANGE={pistol:13,smg:9,rifle:17,sniper:32,shotgun:6,heavy:15,staff:13,melee:1.4,thrown:11};   // where each kind of weapon likes to fight
const e1=new Vector3(),e2=new Vector3(),d1=new Vector3(),aim=new Vector3();
const gauss=()=>(Math.random()+Math.random()+Math.random()-1.5)*2;
const NERVES=24;   // seconds until somebody at match point is calm again
const QUIET=1.2;   // seconds without a hit until somebody comes looking for a person; on Hard and Brutal twice as long, they need no help to find you
const HARSH=new Set(['hard','brutal']);
const between=r=>rand(r[0],r[1]);
export const flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
/** Can this person see this toy on their own part of the screen? */
export function onScreen(o,a){const c=seatOf(o)?.camera,x=a.pos.x-o.pos.x,z=a.pos.z-o.pos.z,half=c?.fov?Math.min(1.1,Math.atan(Math.tan(c.fov*DEG/2)*(c.aspect||1.7))):.8;return Math.abs(wrapPi(Math.atan2(-x,-z)-o.yaw))<half*.95}
/** How far away somebody is heard without being seen: running and sliding 6 m, walking 3, crouching an arm's length. The horde is always heard. */
export const loud=o=>o.horde?7:o.slide?.on||Math.hypot(o.vel.x,o.vel.z)>8?6:o.crouch?1.2:3;
/** Does this toy's raised shield stand between the two? */
const covered=(o,a)=>{if(!o.shield?.on)return false;const x=a.pos.x-o.pos.x,z=a.pos.z-o.pos.z;return Math.abs(wrapPi(Math.atan2(-x,-z)-o.yaw))<1.31};
/** A person nobody has met for a while: the nearest rival with nothing to do comes looking, one at a time. This keeps big maps and small parties alive without more rivals. */
const met=new WeakMap(),born=new WeakMap(),falls=new WeakMap();
/** 0 to 1: how badly it goes for this person. Every time down counts one, every knockout of theirs takes two back. Rivals then shoot later, wider and one at a time (a little on Hard, never on Brutal); a person who gets somebody now and then never notices. */
const woe=(o,T)=>o.isMe?Math.min(1,Math.max(0,(falls.get(o)||0)-1)/3)*(T.mercy||0):0;
/** One knockout short of the win. */
const last1=a=>G.mode==='rounds'&&G.phase==='play'&&!!G.match?.points?.includes?.(a);
/** 0 to 1: how far this toy has run away with the match. Three knockouts ahead of the next one and the others start to look for the crown, seven ahead and everybody is after it: a big lead is answered, and nobody wins in two minutes. */
let aheadT=-9,ahead=0;
const crown=(o,T)=>{if(!o||G.mode!=='rounds'||o!==G.match?.leader)return 0;const t=G.time;if(t-aheadT>.4||t<aheadT){aheadT=t;let n=0;for(const q of G.actors)if(q!==o&&q.kos>n)n=q.kos;ahead=clamp((o.kos-n-2)/5,0,1)}return ahead*T.greed};
/** Too far from where they were going, stairs count double. */
const moved=(p,q,r)=>flat(p,q)+Math.abs(p.y-q.y)*2>r;
let callT=-9,called=null,caller=null;
function call(){const t=G.time;if(t-callT<.4&&t>=callT)return;callT=t;called=caller=null;if(G.mode!=='rounds'||G.phase!=='play')return;let worst=0;
 for(const o of G.actors){if(!o.isMe||!o.alive||o.side)continue;const calm=t-(met.get(o)??t);if(!met.has(o)||calm<0)met.set(o,t);if(calm<QUIET*(HARSH.has(String(G.match?.difficulty).toLowerCase())?2.2:1)*(1-.5*crown(o,TUNE.normal))+(G.actors.length>4?Math.min(3,falls.get(o)||0)*1.2:0)||calm<worst||G.actors.some(b=>b.bot&&b.alive&&b.bot.target===o&&b.bot.mem.get(o.id)?.vis))continue;
  let b=null,bd=1e9;for(const q of G.actors){const B=q.bot;if(!B||!q.alive||q.isMe||q.hp<q.maxHp*.4||(B.target&&B.mem.get(B.target.id)?.vis))continue;const d=flat(q.pos,o.pos)+Math.abs(q.pos.y-o.pos.y)*2-(B.prey===o?8:0)-(q._m?.nemesis===o?10:0);if(d<bd){bd=d;b=q}}
  if(b){worst=calm;called=o;caller=b}}}
let pathT=-1;   // only one bot may ask for a path per frame
/** Where somebody was hurt in the last s seconds, nearest to p (match.js keeps the list), or null: "the action". */
export function noise(p,s=6){const L=G.match?.heat;if(!L)return null;let b=null,bd=1e9;for(const h of L){if(G.time-h.t>s)continue;const d=flat(h,p);if(d<bd){bd=d;b=h}}return b}

export class Bot{
 constructor(actor,difficulty='normal'){this.a=actor;this.setDifficulty(difficulty);
  this.nerve=rand(.75,1.25);this.bouncy=rand(.6,1.4);this.reach=rand(.8,1.25);   // personality: boldness, jumpiness, favourite distance
  this.habit=['bow','jump','spin'][Math.random()*3|0];                                                      // how this one celebrates
  this.edgy=this.edgeT=0;this.mem=new Map();this.goal=new Vector3();this.safe=new Vector3();this.mark=new Vector3();this.reset()}
 setDifficulty(d){this.level=typeof d==='number'?LEVELS[clamp(d|0,0,3)]:TUNE[String(d).toLowerCase()]?String(d).toLowerCase():'normal';this.t=TUNE[this.level]}
 /** Fresh start after every spawn. */
 reset(){const t=G.time;this.mem.clear();this.target=null;this.goalKind='';this.path=null;this.pi=0;this.segT=0;this.next={see:t+rand(.1),pick:t,plan:t+rand(.15),probe:t,strafe:t,hop:t+rand(.4,1),flair:t+rand(.8,2),stuck:t+.6,fall:t,threat:t,swap:t+rand(1,3)};
  this.scan=0;this.nx=this.ny=0;this.side=Math.random()<.5?-1:1;this.radial=0;this.pause=rand(.2);this.burst=0;this.first=true;this.wide=0;this.wd=1;this.turn=null;this.turnT=0;this.waitT=0;this.high=false;this.shots0=0;this.crouchT=0;this.shieldAt=0;this.dodgeT=0;this.dx=this.dz=0;this.detourT=0;this.ox=this.oz=0;
  this.lookT=this.wrongT=this.runT=this.cheerT=0;this.lost=false;this.joy=null;
  this.stuck=0;this.wallT=0;this.wx=this.wz=0;this.mark.copy(this.a.pos);this.safe.copy(this.a.pos);this.seen=t}
 foe(o){const a=this.a;return o&&o!==a&&o.alive&&!mates(o,a)&&!(o.bot&&a.bot&&G.mode==='practice'&&o.team===a.team)}
 note(o){let m=this.mem.get(o.id);if(!m)this.mem.set(o.id,m={o,vis:false,since:0,last:-99,react:1,aim:0,warn:0,fired:0,pos:new Vector3().copy(o.pos)});return m}

 // ---- senses ----
 look(o){const a=this.a,m=this.note(o),d=flat(a.pos,o.pos);let ok=d<80;
  if(ok&&!m.vis&&d>loud(o)&&G.time-m.last>1.5){const fx=-Math.sin(a.yaw),fz=-Math.cos(a.yaw);ok=(fx*(o.pos.x-a.pos.x)+fz*(o.pos.z-a.pos.z))/d>.15}   // nobody has eyes in the back of their head, only ears
  if(ok){eyePos(a,e1);e2.set(o.pos.x,o.pos.y+o.height*(this.scan&1?.55:.88),o.pos.z);ok=G.world.los(e1,e2)}
  if(ok){if(!m.vis){const gone=G.time-m.last;if(gone>2.5){m.aim=0;m.warn=0}if(gone>.35){const knew=gone<2.5&&(m.knew||m.last-m.since>=m.react);m.knew=knew;m.since=G.time;m.react=this.t.react*rand(1,1.25)*(knew?.5:1)}}m.vis=true;m.last=G.time;m.pos.copy(o.pos)}
  else if(m.vis&&G.time-m.last>.22)m.vis=false;return ok}
 senses(){const L=G.actors,n=L.length;this.scan++;if(this.target)this.look(this.target);
  for(let i=0;i<n;i++){this.cur=((this.cur||0)+1)%n;const o=L[this.cur];if(o!==this.target&&this.foe(o)){this.look(o);break}}}
 /** Best enemy: near, visible, weak or annoying; but bots share the targets out so nobody gets mobbed, least of all the human. */
 choose(){let best=null,bs=-1e9;for(const [id,m] of this.mem){const o=m.o;if(!this.foe(o)||!G.actors.includes(o)){this.mem.delete(id);continue}const age=G.time-m.last;if(age>4.5)continue;
   let s=-flat(this.a.pos,o.pos)-Math.abs(o.pos.y-this.a.pos.y)*1.5-age*7+(m.vis?14:0)+(1-o.hp/o.maxHp)*8;if(o===this.target)s+=6;if(o===this.a.lastHitBy)s+=7;if(o.protect>0)s-=18;if(o===this.a._m?.nemesis)s+=o.isMe?4:6;const last=!o.isMe&&last1(o);const k=crown(o,this.t);if(last)s+=16;else if(o===G.match?.leader)s+=4+12*k;   // the one who got me, the one with the crown, the one who is about to win
  
   let c=0;for(const b of G.actors)if(b!==this.a&&b.alive&&b.bot?.target===o)c++;s-=c*(o.isMe?12-7*k:last?2:7-4*k);if(o.isMe&&this.turn!==o&&this.turns(o)>=this.many(o))s-=14;   // all turns taken: pick on somebody else
   if(s>bs){bs=s;best=o}}
  if(best!==this.target){this.target=best;this.burst=0;this.first=true;this.turn=null}}
 hears(o,pos){const m=this.note(o);if(!m.vis&&G.time-m.last>1){m.pos.copy(pos);m.last=G.time-1.6}}
 /** Somebody shot at me or hit me: turn to them, maybe raise the shield, maybe jump aside. */
 threat(o,hit){if(!this.foe(o))return;const m=this.note(o),t=G.time,T=this.t;if(!m.vis){if(t-m.last>1.5)this.startle(o,t);m.pos.copy(o.pos);m.last=Math.max(m.last,t-.4)}if(!this.target)this.target=o;
  if(hit&&!this.lost&&this.a.hp<this.a.maxHp*.4){this.lost=true;if(Math.random()<T.nerve*(2-this.nerve))this.run(o,t)}
  if(this.runT>t)return;
  if(t<this.next.threat)return;this.next.threat=t+rand(.6,1.2);const low=this.a.hp<this.a.maxHp*.45?1.5:1,r=Math.random();
  if(!(this.a.shield.cd>0)&&!this.a.shield.on&&r<T.guard*low){this.shieldAt=t+rand(.12,.3)+T.react*.12;this.target=o}
  else if(Math.random()<T.dodge)this.dodge(o,hit)}
 /** Shot from where nobody was: a fright first, sometimes a look to the wrong side, and only then the turn. */
 startle(o,t){const a=this.a,T=this.t,x=o.pos.x-a.pos.x,z=o.pos.z-a.pos.z,to=wrapPi(Math.atan2(-x,-z)-a.yaw);if(Math.abs(to)<1.2||t<this.lookT+2)return;
  this.lookT=t+between(T.wake);if(Math.random()<T.wrong){this.wrongYaw=a.yaw-Math.sign(to)*rand(1,1.9);this.wrongT=this.lookT;this.lookT+=.12}
  if(a.onGround){if(Math.random()<.45)a.intent.jump=this.wantJump=true;else if(Math.hypot(a.vel.x,a.vel.z)>7)this.crouchT=.12}}
 /** Nearly out and no heart left: show them your back and run for the next health tin, or just away. */
 run(o,t){const a=this.a,n=this.nearest(G.level?.healths);if(n&&n.d<45){this.goalKind='';this.tin=n.h}else{const r=G.nav?.random?.(a.pos,12,26);if(!r||flat(r,o.pos)<flat(a.pos,o.pos))return;this.away=(this.away||new Vector3()).copy(r)}
  this.runTin=!!(n&&n.d<45);this.runT=t+rand(1.3,2.2);this.burst=0;this.path=null;this.next.plan=t;this.dodge(o)}
 dodge(o){const a=this.a;let x=o.pos.z-a.pos.z,z=a.pos.x-o.pos.x;const l=Math.hypot(x,z)||1,s=Math.random()<.5?-1:1;x*=s/l;z*=s/l;
  if(!this.free(x,z,4.5)){x=-x;z=-z;if(!this.free(x,z,4.5)){a.intent.jump=true;return}}
  this.dodgeT=.32;this.dx=x;this.dz=z;this.wantDash=!(a.dash.cd>0)&&Math.random()<.65;this.wantJump=!this.wantDash;this.side=s}

 // ---- feet ----
 /** Is there floor and no wall this way? */
 free(x,z,d){const p=this.a.pos,w=G.world,g=w.ground(p.x+x*d,p.y+1,p.z+z*d);if(g==null||g<(G.level?.killY??-12)+1||g<p.y-7)return false;
  e1.set(p.x,p.y+.9,p.z);const h=w.ray(e1,d1.set(x,0,z),d);return !h||h.dist>d*.9}
 /** Ask the navigation for a way there. False: try again next frame. */
 route(to,kind){if(pathT===G.time)return false;pathT=G.time;let p=null;try{p=G.nav?.path?.(this.a.pos,to,.5,this.a.id*97)}catch{}this.goalKind=kind;this.goal.copy(to);this.pi=0;this.segT=0;this.path=p&&p.length?p:null;
  if(!this.path)this.goalKind=kind==='direct'?kind:'';if(this.path&&this.path.length>1&&flat(this.path[0],this.a.pos)<1)this.pi=1;return true}
 /** The place out of six that is farthest from everybody: where you go when one knockout is all you need and they are all after you. */
 quiet(){let b=null,bs=-1;for(let i=0;i<6;i++){const r=G.nav?.random?.(this.a.pos,8,30);if(!r)return null;let d=1e9;for(const q of G.actors)if(this.foe(q))d=Math.min(d,flat(q.pos,r)+Math.abs(q.pos.y-r.y)*2);if(d>bs){bs=d;b=r}}return b}
 /** One knockout from the win a rival gets careful: aims with a nervous hand, and slips away when two are after it or it is hurt. The nerves wear off in 24 seconds, so every match ends. */
 nerves(t,o,m){const a=this.a;if(!last1(a)){this.edgeT=0;this.edgy=0;return}if(!this.edgeT)this.edgeT=t;this.edgy=clamp(1.25-(t-this.edgeT)/NERVES,0,1);
  if(!m?.vis||t<(this.next.flee||0)||t<this.runT||!this.edgy)return;let n=0;for(const b of G.actors)if(b!==a&&b.alive&&(b.bot?b.bot.target===a&&b.bot.mem.get(a.id)?.vis:b.isMe&&onScreen(b,a)))n++;
  this.next.flee=t+rand(.5,.9);if((n>1||a.hp<a.maxHp*.65)&&Math.random()<this.edgy*.8){this.next.flee=t+rand(2.8,4.2);this.run(o,t)}}
 nearest(list){let b=null,bd=1e9;for(const h of list||[]){if(h.ready===false||(h===this.empty&&G.time<this.emptyT))continue;const d=Math.hypot(h.x-this.a.pos.x,h.z-this.a.pos.z)+Math.abs(h.y-this.a.pos.y)*2;if(d<bd){bd=d;b=h}}return b&&{h:b,d:bd}}
 /** How far it would walk for another gun (m): far with a poor one; a shorter way when it had this one for a long time, or when somebody else runs around with the same. So you meet rivals with different guns, and the circles are places where things happen. */
 wants(t){const a=this.a,d=a.weapon.def;if(!d)return 0;if(this.gunId!==d.id){this.gunId=d.id;this.gunT=t}if((d.tier||0)<2)return 38;const had=t-this.gunT;if(had<0)this.gunT=t;
  return had>45||(had>15&&G.actors.some(b=>b!==a&&b.alive&&b.weapon.def===d))?22:0}
 /** Where to go when no fight decides it. */
 plan(){const a=this.a,t=G.time;this.next.plan=t+rand(.7,1.3);const L=G.level,m=this.target&&this.mem.get(this.target.id);
  if(t<this.runT&&!this.runTin){if(this.goalKind==='away'&&this.path)return;return this.route(this.away,'away')}
  if(a.hp<a.maxHp*.4){const n=this.nearest(L?.healths);if(n&&n.d<45){if(this.goalKind==='health'&&this.path)return;this.tin=n.h;return this.route(e2.set(n.h.x,n.h.y,n.h.z),'health')}}
  call();const seen=m&&m.vis;let P=null;if(!seen&&a.hp>a.maxHp*.4&&G.match?.point){let bd=1e9;for(const q of G.match.points)if(q!==a&&q.alive&&!q.isMe){const e=flat(q.pos,a.pos)+(q===this.prey?0:6);if(e<bd){bd=e;P=q}}}
  if(this.edgy>.15&&!seen){if(this.goalKind==='away'&&this.path)return;const r=this.quiet();if(r)return this.route(r,'away')||(this.next.plan=t+.02)}
  const come=P?P:caller===a&&!seen?called:null;   // somebody has to stop the one at match point; somebody has to visit a lonely person
  if(come&&this.foe(come)){if(this.prey===come&&this.goalKind==='hunt'&&this.path&&t-this.goalT<4&&!moved(come.pos,this.goal,8))return;this.prey=come;this.goalT=t;if(!this.route(G.nav?.near?.(come.pos)||come.pos,'hunt'))this.next.plan=t+.02;return}
  if(G.mode==='rounds'&&!(m&&m.vis&&flat(m.pos,a.pos)<12)){const far=this.wants(t)*this.nerve,n=far&&!(far<38*this.nerve&&seen)&&this.nearest(L?.shrines);if(n&&n.d<far){this.box=n.h;if(this.goalKind==='shrine'&&this.path)return;return this.route(e2.set(n.h.x,n.h.y,n.h.z),'shrine')}}
  if(m&&t-m.last<4.5){const g=m.vis?this.target.pos:m.pos;if(this.goalKind==='chase'&&this.path&&g.distanceToSquared(this.goal)<9)return;return this.route(g,'chase')}
  if(this.path&&(this.goalKind==='hunt'||this.goalKind==='roam')){const age=t-this.goalT,q=this.prey;if(age<(this.goalKind==='roam'?5:9)&&!(this.goalKind==='hunt'&&age>2&&q&&(!this.foe(q)||moved(q.pos,this.goal,11))))return}      // they have moved on: do not walk to where they were
  // hunt: drift toward the noise, then toward whoever the fewest bots are after; the far end of a big map is no place to be alone
  const near=noise(a.pos,6);let o=null,bs=1e9;for(const q of G.actors)if(this.foe(q)){let c=0;for(const b of G.actors)if(b.bot&&b!==a&&b.bot.prey===q)c++;const d=flat(q.pos,a.pos),s=c*17+d*.5+Math.max(0,d-24)*.8+rand(18)-(near&&flat(q.pos,near)<9?12:0)-(q===a._m?.nemesis?14:0)-(q===G.match?.leader?(q.isMe?8:15)+14*crown(q,this.t):0);if(s<bs){bs=s;o=q}}this.prey=o;this.goalT=t;
  if(o&&(Math.random()<.85||flat(o.pos,a.pos)>30)){const p=G.nav?.near?.(o.pos)||o.pos;if(this.route(p,'hunt'))return;this.next.plan=t+.02;return}
  const r=o?G.nav?.random?.(o.pos,7,20):G.nav?.random?.();if(r){if(!this.route(r,'roam'))this.next.plan=t+.02}}
 /** Walk the path. Sets the wished direction; returns false when there is none. */
 follow(dt){const a=this.a,P=this.path,I=a.intent;if(!P)return false;let w=P[this.pi];if(!w)return this.path=null,false;this.segT+=dt;
  if(w.takeoff==='pad'&&!a.onGround&&a.vel.y>5&&P[this.pi+1]&&flat(w,a.pos)<2.5){w=P[++this.pi];this.segT=0}   // the pad caught us early
  let d=flat(w,a.pos),dy=w.y-a.pos.y;const last=this.pi===P.length-1;
  if(d<(last?.6:.95)&&Math.abs(dy)<1.5&&(a.onGround||d<.5)){this.pi++;this.segT=0;if(last){this.arrive();return false}w=P[this.pi];d=flat(w,a.pos);dy=w.y-a.pos.y}
  const type=w.link||'walk';
  if(this.segT>3.2+d*.12){this.path=null;this.next.plan=G.time;this.stuck++;return false}
  let tx=w.x,tz=w.z;if(type==='pad'&&w.pad&&(a.onGround||(a.vel.y>0&&dy>0))){tx=w.pad.x;tz=w.pad.z}   // onto the pad, straight up, and only then across
  const l=Math.hypot(tx-a.pos.x,tz-a.pos.z)||1;this.wx=(tx-a.pos.x)/l;this.wz=(tz-a.pos.z)/l;
  if(type==='jump'||(dy>.6&&d<2.6&&type!=='pad')){if(a.onGround&&(this.segT>.04||dy>.6)&&d<5.5){const v=a.vel.x*this.wx+a.vel.z*this.wz;if(v>3||this.segT>.35)I.jump=true}
   else if(!a.onGround&&a.vel.y<1.2&&a.airTime>.22&&(dy>-.2||d>2.4)&&a.jumps<2)I.jump=true}
  this.left=last?d:d+4;this.straight=type==='walk'?d:0;return true}
 arrive(){this.path=null;if(this.goalKind==='health'||this.goalKind==='shrine'){this.empty=this.goalKind==='health'?this.tin:this.box;this.emptyT=G.time+(this.goalKind==='health'?4:2.5)}this.next.plan=G.time+(this.goalKind==='shrine'?.35:0);if(this.goalKind==='chase'&&this.target){const m=this.mem.get(this.target.id);if(m&&!m.vis)m.last=-99}this.goalKind=''}
 /** Circle the enemy at the distance this weapon likes. */
 strafe(m,want){const a=this.a,o=this.target,t=G.time;let x=o.pos.x-a.pos.x,z=o.pos.z-a.pos.z;const d=Math.hypot(x,z)||1;x/=d;z/=d;
  const round=this.holds;if(round)this.next.strafe=Math.max(this.next.strafe,t+.3);   // round the shield: keep one direction
  if(t>this.next.strafe){this.next.strafe=t+rand(.35,1.15);if(Math.random()<.6)this.side*=-1;this.radial=rand(-.35,.35)}
  const pull=round?clamp((d-want*.75)/4,-.5,.5):clamp((d-want)/Math.max(want*.35,2),-1,1)*.95+this.radial;let mx=-z*this.side+x*pull,mz=x*this.side+z*pull;let l=Math.hypot(mx,mz)||1;mx/=l;mz/=l;
  if(this.detourT>0){mx=this.ox;mz=this.oz}
  else if(t>this.next.probe){this.next.probe=t+.13;if(!this.free(mx,mz,1.9)){   // wall or edge ahead: other way round, else the first free way
    if(this.free(-mx,-mz,1.9)){this.side*=-1;this.radial=-this.radial;mx=-mx;mz=-mz}else for(let i=0,q=rand(6.28);i<4;i++,q+=1.57){const cx=Math.cos(q),cz=Math.sin(q);if(this.free(cx,cz,1.9)){mx=cx;mz=cz;break}}
    this.detourT=.28;this.ox=mx;this.oz=mz}}
  this.wx=mx;this.wz=mz}

 // ---- hands ----
 /** Point the gun: late, shaky, settling the longer the bot has watched. Returns how far off the hand is (radians). */
 point(dt,m){const a=this.a,T=this.t,o=this.target,W=a.weapon,p=W.def?.proj||{},S=a.stats||{};let shake=T.err;const k=Math.sqrt(dt)*2.1;this.nx+=-this.nx*2.2*dt+gauss()*k;this.ny+=-this.ny*2.2*dt+gauss()*k;
  if(m){if(m.vis){const d=Math.max(.5,a.pos.distanceTo(o.pos)),sp=S.speed||p.speed||0,ft=p.kind==='hitscan'||p.kind==='chain'||p.kind==='flame'||p.kind==='melee'||!sp?0:Math.min(d/sp,1.2),boom=(S.explode||p.explode||0)>1;
     aim.set(o.pos.x,o.pos.y+o.height*(this.high?.86:boom&&o.onGround&&d>5?.12:.58),o.pos.z).addScaledVector(o.vel,ft*T.lead-T.lag+T.track/T.snap).addScaledVector(a.vel,-T.track/T.snap);if(!o.onGround&&ft)aim.y-=7*ft*ft*T.lead;aim.y+=.5*(S.drop??p.gravity??0)*ft*ft;
     const cross=Math.abs((o.vel.x-a.vel.x)*(o.pos.z-a.pos.z)-(o.vel.z-a.vel.z)*(o.pos.x-a.pos.x))/d;shake*=1+1.3*Math.exp(-(G.time-m.since)/.8)+Math.min(cross/14,1)*.45+(a.onGround?0:.25)+(a.stagger>0?1.2:0);if(this.edgy)shake*=1+.8*this.edgy;if(!o.isMe)shake*=T.duel;else{if(o.protect>0)shake*=2;shake*=1+.9*woe(o,T);this.offset(dt,m,o,d,boom?(S.explode||p.explode):0)}}
    else aim.set(m.pos.x,m.pos.y+1,m.pos.z)}
  else if(this.wrongT>G.time)aim.set(a.pos.x-Math.sin(this.wrongYaw)*9,a.pos.y+1.3,a.pos.z-Math.cos(this.wrongYaw)*9);
  else{const s=Math.hypot(this.wx,this.wz);if(s<.1)aim.set(a.pos.x-Math.sin(a.yaw+.4)*9,a.pos.y+1.3,a.pos.z-Math.cos(a.yaw+.4)*9);else{const w=this.path?.[this.pi];aim.set(a.pos.x+this.wx*9,(w?clamp(w.y,a.pos.y-3,a.pos.y+3):a.pos.y)+1.35,a.pos.z+this.wz*9)}shake=1.2}
  const x=aim.x-a.pos.x,y=aim.y-a.pos.y-a.eye,z=aim.z-a.pos.z,h=Math.hypot(x,z)||.01,ey=(this.nx*shake+(o?.isMe&&m?.vis?this.wide:0))*DEG,ep=this.ny*shake*.55*DEG;
  const dy=wrapPi(Math.atan2(-x,-z)+ey-a.yaw),dp=clamp(Math.atan2(y,h)+ep,-1.45,1.45)-a.pitch,f=1-Math.exp(-T.snap*dt),mx=T.turn*dt*(m?1:.8);
  a.yaw=wrapPi(a.yaw+clamp(dy*f,-mx,mx));a.pitch=clamp(a.pitch+clamp(dp*f,-mx,mx),-1.5,1.5);return Math.hypot(dy,dp)}
 /** Against people: the first shots go past on purpose, close enough to hear, and come nearer. From outside their view the first half second always misses. */
 offset(dt,m,o,d,boom){const T=this.t,on=this.burst>0;m.aim=Math.min(1,m.aim+dt/(T.ramp*(1+1.6*woe(o,T)))*(on?1:.3));if(!on&&G.time-m.fired>1.8&&m.fired>0){m.fired=0;m.warn=0;m.aim*=.5}if(on){m.warn+=dt;m.fired=G.time}const hidden=T.polite&&m.warn<.6&&!onScreen(o,this.a),k=hidden?1:1-m.aim;
  this.wide=k<=0?0:this.wd*Math.atan(((hidden?Math.max(T.miss,1.3):T.miss)*k+(k>.4?.35+boom*.8:0))/d)/DEG+(k>.4?this.wd*Math.min(5,(this.a.stats?.spread||0)*.6):0)}
 /** How many others have their turn at this person right now. */
 turns(o){let n=0;for(const b of G.actors){const B=b.bot;if(b!==this.a&&b.alive&&B?.turn===o&&B.turnT>G.time)n++}return n}
 /** How many may shoot at this person at once: a fresh start is one against one, except on Brutal. */
 many(o){return this.t.polite&&(G.time-(born.get(o)??-99)<9||woe(o,this.t)>.3)?1:this.t.crowd+(crown(o,this.t)>.5?1:0)}
 crowded(){const o=this.target,t=G.time;if(!o.isMe)return false;if(this.turn===o&&this.turnT>t)return false;if(this.waitT>t)return true;
  const n=this.turns(o);if(n>=this.many(o)||(n&&this.t.polite&&!onScreen(o,this.a)))return true;this.turn=o;this.turnT=t+rand(1.8,2.8);this.waitT=this.turnT+(G.actors.length>2?rand(.5,1.1):0);return false}
 shoot(dt,m,off,d){const a=this.a,I=a.intent,W=a.weapon,def=W.def,T=this.t,t=G.time,p=def.proj||{},S=a.stats||{};this.pause-=dt;if(this.holds){this.burst=0;this.pause=Math.max(this.pause,.12);return}
  const cold=W.reload>=0||W.equip<.6||a.shield.on||(a.protect>.6&&!this.target.isMe);
  const hand=def.cls==='melee',slow=!hand&&(def.rpm||300)<150,range=hand?(S.meleeReach||2)+1.5:Math.min(S.range||def.range||60,(p.kind==='flame'?.9:1)*(def.range||60)),boom=hand?0:S.explode||p.explode||0;   // blades: a swing lunges over the last metre and a half; a hammer is not a bomb
  const ok=m.vis&&!cold&&G.time-m.last<.25&&G.time-m.since>=m.react*(1+this.edgy)&&d<range&&(boom<1||d>boom*.9+.8);
  if(this.burst>0){this.burst-=dt;if(!ok||(this.turn===this.target&&this.turnT<t)||(slow&&W.shots!==this.shots0&&this.burst<9)){this.burst=0;this.rest()}else{I.fireHeld=true;return}}
  else if(ok&&this.pause<=0&&off-Math.abs(this.wide)*DEG<Math.atan(.75/d)+(2.5+(def.spread||0)*.5+T.err*.5)*DEG){if(this.crowded()){this.pause=rand(.15,.4);return}this.slowGun=slow;
   if(this.first||m.warn<=0){const o=this.target,v=(o.vel.x-a.vel.x)*Math.cos(a.yaw)-(o.vel.z-a.vel.z)*Math.sin(a.yaw);this.wd=Math.abs(v)>2?Math.sign(v):Math.random()<.5?-1:1}this.first=false;   // the early misses trail behind a runner
   this.high=Math.random()<T.head&&!(def.cls==='sniper'&&T.polite&&this.target.isMe);this.shots0=W.shots;this.burst=slow?.7+(def.spinup||0):between(T.burst)*(def.spinup?2.2:1)+(def.spinup||0);I.fire=I.fireHeld=true}}
 rest(){const me=this.target?.isMe;this.pause=(between(this.t.pause)+(me&&this.slowGun?this.t.slow:0))*(1+1.5*this.edgy+(me?1.2*woe(this.target,this.t):0));if(this.turnT<=G.time)this.turn=null}
 /** Practice bots carry several guns: now and then take one that suits the distance. */
 swap(d){const a=this.a;this.next.swap=G.time+rand(3,6);if(a.slots.length<2||a.weapon.reload>=0)return;let b=-1,bs=1e9;a.slots.forEach((id,i)=>{const q=WEAPONS[id];if(!q)return;const s=Math.abs((RANGE[q.cls]||12)-d)-(q.tier||0)*2+rand(5);if(s<bs){bs=s;b=i}});if(b>=0&&a.slots[b]!==a.weapon.def.id)a.intent.slot=b}

 // ---- one frame ----
 think(dt){const a=this.a,I=a.intent,t=G.time,T=this.t,N=this.next;I.x=I.z=0;I.jump=I.fire=I.fireHeld=I.ads=I.reload=I.dash=I.shield=I.melee=I.use=I.crouch=I.sprint=I.jumpHeld=false;I.slot=-1;if(!G.world||!a.weapon.def)return;
  if(G.phase!=='play'){this.burst=0;if(G.phase==='over'){a.yaw=wrapPi(a.yaw+dt*this.side*2.5);if(a.onGround&&Math.random()<dt*3)I.jump=true}else this.seen=t;return}   // everybody hops when it is over
  if(t>N.see){N.see=t+rand(.085,.115);this.senses()}
  if(t>N.pick||(this.target&&!this.foe(this.target))){N.pick=t+rand(.35,.5);this.choose()}
  this.detourT-=dt;this.dodgeT-=dt;this.crouchT-=dt;this.wallT-=dt;
  let o=this.target,m=o?this.mem.get(o.id):null;const def=a.weapon.def,p=def.proj||{},hand=def.cls==='melee'||p.kind==='melee',d=o?a.pos.distanceTo(o.pos):99,speed=Math.hypot(a.vel.x,a.vel.z);
  const boom=hand?0:a.stats?.explode||p.explode||0,want=Math.max(p.kind==='flame'?4.5:Math.min((RANGE[def.cls]||12)*this.reach,(def.range||60)*.7),boom>1?boom+2.5:0),low=a.hp<a.maxHp*.4,reloading=a.weapon.reload>=0;
  // a raised shield: see it, think, and mostly wait and walk round to the open side; when it falls, go
  const up=!!(m&&m.vis&&covered(o,a));if(up){if(!m.wall){m.wall=t+T.react*rand(.4,.8);m.waits=Math.random()<T.wait}}else if(m?.wall){if(this.holds)this.pause=T.react*rand(.2,.5);m.wall=0}this.holds=up&&m.waits&&t>m.wall&&!hand;
  this.nerves(t,o,m);
  const scared=t<this.runT,blind=scared||t<this.lookT;
  const errand=scared||(low&&this.goalKind==='health')||(this.goalKind==='shrine'&&!(m&&m.vis&&d<10));
  // feet: errands and hunting follow the path, a fight circles
  this.wx=this.wz=0;this.left=0;this.straight=0;let fight=false;
  if(this.joy&&this.rejoice(t,dt,I,m))return;
  if(t>N.plan)this.plan();
  if(m&&m.vis&&!errand&&!blind&&d<want*1.7+3&&Math.abs(o.pos.y-a.pos.y)<3.2&&!(hand&&d>5)){fight=true;this.strafe(m,(reloading&&!hand?want*1.35:want)/(hand?1:this.nerve))}
  else if(!this.follow(dt)){if(m&&m.vis)this.strafe(m,want);else this.wander(t)}
  this.unstick(t,speed);if(!this.target)o=m=null;                                    // it may have given up on them just now
  if(this.detourT>0&&!fight){this.wx=this.ox;this.wz=this.oz}
  if(this.dodgeT>0){this.wx=this.dx;this.wz=this.dz;if(this.wantDash){I.dash=true;this.wantDash=false}if(this.wantJump){I.jump=true;this.wantJump=false}}
  if(this.wallT>0&&this.wallRun(I))fight=false;
  this.recover(t,I);
  // hands
  const off=this.point(dt,!blind&&m&&(m.vis||t-m.last<1.6)&&!(errand&&!m.vis)?m:null);
  if(m&&!blind){if(d<(a.stats?.meleeReach||1.9)+.35&&Math.random()<T.fist*dt&&m.vis&&t-m.since>m.react*.5&&!(a.melee.cd>0)&&!hand&&off<.6&&(!o.isMe||(m.aim>.25||!T.polite)&&!this.crowded()))I.melee=true;
   this.shoot(dt,m,off,d);if(!hand&&m.vis&&this.burst>0&&(def.cls==='sniper'||d>20))I.ads=true;if(def.cls==='sniper'&&m.vis&&d>10)I.ads=true;if(t>N.swap&&this.burst<=0)this.swap(d)}
  else this.burst=0;
  if(hand&&m&&m.vis&&d>(a.stats?.meleeReach||2)+2){if(t>(N.raise||0)){N.raise=t+rand(.6,1.2);this.up=Math.random()<T.guard*1.4}I.ads=this.up}   // walking into gunfire with a blade: hold it up as a guard now and then
  if(this.shieldAt&&t>this.shieldAt){this.shieldAt=0;if(!(a.shield.cd>0)){I.shield=true;this.burst=0}}
  const am=a.weapon.ammo,mag=a.stats?.mag||def.mag||10;if(!reloading&&!hand&&(am<=0||(am<mag*.45&&!(m&&t-m.last<1.5))))I.reload=true;
  if(this.box&&this.goalKind!=='health'&&Math.hypot(this.box.x-a.pos.x,this.box.z-a.pos.z)<2.2&&Math.abs(this.box.y-a.pos.y)<2)I.use=true;
  if(t>N.hop)this.hop(I,fight,speed,d);
  if(t>N.flair&&!fight)this.flair(I,speed,hand&&m&&m.vis?d:0);
  // world direction -> the stick
  const c=Math.cos(a.yaw),s=Math.sin(a.yaw);I.x=clamp(this.wx*c-this.wz*s,-1,1);I.z=clamp(-this.wx*s-this.wz*c,-1,1);
  I.crouch=this.crouchT>0;I.sprint=I.z>.5&&!I.ads&&!(this.burst>0);I.jumpHeld=!a.onGround&&(a.vel.y>0||a.fuel>0)}
 /** A moment for the one they just got: turn to the place, and bow, jump or spin. An enemy close by ends it. */
 rejoice(t,dt,I,m){const J=this.joy,a=this.a,s=t-J.t;if(s<0)return false;if(s>J.long||(m&&m.vis&&flat(m.pos,a.pos)<14)||a.hurtT>J.t||!a.alive){this.joy=null;this.cheerT=0;return false}if(!a.onGround&&!J.on)return false;
  J.on=true;this.cheerT=t+.1;this.next.stuck=t+.6;this.mark.copy(a.pos);if(this.habit==='spin')a.yaw=wrapPi(a.yaw+dt*this.side*9);else a.yaw=wrapPi(a.yaw+clamp(wrapPi(Math.atan2(-(J.x-a.pos.x),-(J.z-a.pos.z))-a.yaw),-7*dt,7*dt));a.pitch*=.9;
  if(this.habit==='bow')I.crouch=s>.2&&(s-.2)%.3<.15;else if(this.habit==='jump')I.jump=s>.15&&a.onGround;else I.jump=s>J.long-.3&&a.onGround;return true}
 /** No path and nobody around: keep walking somewhere free. */
 wander(t){if(t>this.next.probe){this.next.probe=t+.2;if(!this.gx&&!this.gz||!this.free(this.gx,this.gz,2.2)||Math.random()<.04){for(let i=0,q=rand(6.28);i<10;i++,q+=.63){this.gx=Math.cos(q);this.gz=Math.sin(q);if(this.free(this.gx,this.gz,2.2))break}}}this.wx=this.gx||0;this.wz=this.gz||0}
 unstick(t,speed){if(t<this.next.stuck)return;this.next.stuck=t+.6;const a=this.a,moved=a.pos.distanceTo(this.mark);this.mark.copy(a.pos);if(moved>1.6){this.stuck=Math.max(0,this.stuck-1);return}if(moved>.75||(!this.wx&&!this.wz))return;
  this.stuck++;a.intent.jump=true;for(let i=0,q=rand(6.28);i<6;i++,q+=1.05){this.ox=Math.cos(q);this.oz=Math.sin(q);if(this.free(this.ox,this.oz,1.6))break}this.detourT=.3+Math.min(this.stuck,4)*.12;
  if(this.stuck>1){this.path=null;this.next.plan=t+this.detourT;if(this.stuck>3){this.stuck=0;this.target=null;this.next.pick=t+1;const r=G.nav?.random?.();if(r)this.route(r,'roam')}}}
 /** Over a hole: steer back to the last floor, jump again, dash. */
 recover(t,I){const a=this.a;if(a.onGround){if(t>this.next.fall){this.next.fall=t+.25;this.safe.copy(a.pos)}this.falling=false;return}
  if(t>this.next.fall&&a.vel.y<-1){this.next.fall=t+.1;const g=G.world.ground(a.pos.x,a.pos.y+.5,a.pos.z);this.falling=g==null||g<(G.level?.killY??-12)}
  if(this.falling){const x=this.safe.x-a.pos.x,z=this.safe.z-a.pos.z,l=Math.hypot(x,z)||1;this.wx=x/l;this.wz=z/l;this.wallT=0;I.jump=true;if(!(a.dash.cd>0)&&a.vel.y<-3)I.dash=true}}
 hop(I,fight,speed,d){const a=this.a,j=this.t.hop*this.bouncy;this.next.hop=G.time+rand(.4,.9);if(this.falling)return;
  if(!a.onGround){if(fight&&a.jumps<2&&Math.random()<j*.4)I.jump=true;return}
  if(!fight)return;const r=Math.random();if(r<j*.38)I.jump=true;else if(r<j*.62&&speed>7)this.crouchT=.12;else if(r<j*.72&&!(a.dash.cd>0)&&this.free(this.wx,this.wz,4.5))I.dash=true}
 /** On the way somewhere: slide, slide-jump, dash, and run along a wall if one is handy. */
 flair(I,speed,close){const a=this.a;this.next.flair=G.time+rand(.7,1.8)/this.bouncy;if(!a.onGround||this.falling||this.dodgeT>0)return;
  if(close>4&&close<11&&!(a.dash.cd>0)){I.dash=true;return}
  if(speed<8||this.straight<6)return;const r=Math.random();
  if(r<.45){e1.set(a.pos.x,a.pos.y+1.1,a.pos.z);for(const s of[-1,1]){const sx=-this.wz*s,sz=this.wx*s,h=G.world.ray(e1,d1.set(sx,0,sz),2.6);if(!h||Math.abs(h.normal.y)>.2)continue;e2.set(a.pos.x+this.wx*6,a.pos.y+2,a.pos.z+this.wz*6);if(!G.world.los(e1,e2))continue;
    this.wallT=this.wall0=Math.min(1.8,.35+this.straight/14);this.wsx=sx;this.wsz=sz;this.wfx=this.wx;this.wfz=this.wz;this.wallOn=false;I.jump=true;return}}
  if(r<.75)this.crouchT=.12;else if(!(a.dash.cd>0)&&this.straight>8)I.dash=true;else if(r>.9)I.jump=true}
 wallRun(I){const a=this.a;if(a.wall.on){this.wallOn=true;if(this.wallT<.12){I.jump=true;this.wallT=0;return false}}else if(this.wallOn||(a.onGround&&this.wallT<this.wall0-.3)||(!a.wall.on&&this.wallT<this.wall0-.75)){this.wallT=0;return false}
  const k=a.wall.on?.25:.55,x=this.wfx+this.wsx*k,z=this.wfz+this.wsz*k,l=Math.hypot(x,z)||1;this.wx=x/l;this.wz=z/l;return true}}

// ---- what bots hear and feel (one listener for all of them) ----
bus.on('spawn',e=>{e.a?.bot?.reset?.();if(e.a?.isMe){met.set(e.a,G.time);born.set(e.a,G.time)}for(const b of G.actors)if(b.bot?.mem)b.bot.mem.delete(e.a?.id)});
bus.on('hit',e=>{if(e.a&&e.a!==e.v){if(e.v?.isMe)met.set(e.v,G.time);if(e.a.isMe)met.set(e.a,G.time)}if(e.a&&e.v?.alive)e.v.bot?.threat?.(e.a,true)});
bus.on('ko',e=>{if(e.v?.isMe&&e.a&&e.a!==e.v)falls.set(e.v,(falls.get(e.v)||0)+1);if(e.a?.isMe&&e.a!==e.v)falls.set(e.a,Math.max(0,(falls.get(e.a)||0)-2))});
bus.on('ko',e=>{const B=e.a?.bot,v=e.v;if(!B?.rejoice||!v||e.a===v||v.horde||G.phase!=='play'||!(Math.random()<(v.isMe?.7:.16)))return;B.joy={t:G.time+rand(.15,.4),x:v.pos.x,z:v.pos.z,long:rand(.75,1.05),on:false}});
bus.on('stuck',e=>{const B=e.v?.bot;if(B?.dodge&&e.a&&e.a!==e.v&&B.foe(e.a)){B.dodge(e.a);B.wantJump=true}});   // a goo bomb on the back: panic
bus.on('shot',e=>{if(!e.a||!e.pos||!e.dir)return;for(const b of G.actors){const B=b.bot;if(!B?.threat||b===e.a||!b.alive)continue;const x=b.pos.x-e.pos.x,y=b.pos.y+.9-e.pos.y,z=b.pos.z-e.pos.z,along=x*e.dir.x+y*e.dir.y+z*e.dir.z,q=x*x+y*y+z*z;
  if(along>0&&along<60&&q-along*along<2.4)B.threat(e.a,false);else if(q<1100)B.foe(e.a)&&B.hears(e.a,e.a.pos)}});
