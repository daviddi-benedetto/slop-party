// How zombies think, walk and hit. Everybody walks down the same map of distances (Field in nav.js, one toward each person), so forty cost little more than one; a second map per person avoids
// what that person looks at, so some come from behind. Nobody is safe on a table, a car or a balcony for long: who cannot walk there leaps.
// Written here for horde.js and the kinds:  z.mode 'rise' (out of the ground) | 'window' (walking to it, tearing boards, arms through) | 'climb' (through it) | 'chase' | 'leap' (in the air) | 'dead';
//  z.modeT seconds in it (leap: below 0 = crouching for it, z.leapT = seconds in the air; climb takes CLIMB) · z.attack -1 | 0..1 (the blow lands at .45) · z.tear -1 | 0..1 (pulling a board) · z.stun seconds left
//  z.pose what the body is busy with, z.poseP 0..1 inside one beat of it: 'tear' (hands on a plank, = z.tear) | 'bang' (fists on the wall beside the window) | 'reach' (arms through the gap or at somebody, = z.attack during a blow) | 'push' (shoving from behind) | 'climb' | null; z.lane -1|0|1 = left, middle, right at the window, else null
//  z.flinch 1 -> 0 and z.hitDir (which way the shot flew) · z.step walk phase in radians, from the ground really covered · z.speed m/s now · z.crawl (legs gone) · z.target · z.lost seconds without any way to anybody
import {Z,G,bus,RULES,HORDE,team,standing,reachable} from './state.js';import {makeActor} from '../state.js';import {damage,stepBody} from '../combat.js';import {baseStats} from '../stats.js';import {rand,clamp,wrapPi} from '../../util.js';import {KINDS} from './kinds.js';import {Vector3} from 'three';
export const RISE=1.1,CLIMB=1.2,PULL=1.2,                                              // seconds: out of the ground, through a window, one board for one pair of hands
 NEXT=.6,SIEGE=14,CREAK=2.5,HANDS=[0,.35,.8,1];                                                             // seconds between two who climb in; after this many seconds in front of boards the whole window gives way (nailing alone never stops them for good). The clock runs by hands: three pull at full speed, one alone needs 40 s; in the last CREAK seconds the planks shake and creak, so everybody sees it coming
/** The watchdog: seconds without getting anywhere until a zombie is helped, and until it is taken away and comes in somewhere else. */
export const HELP=6,AWAY=12;                                              // seconds: out of the ground, through a window, one board
const GAP=.35,                                                                        // the same person is hit at most once in this time, however many stand around
 GRAV=15.7,LEAPG=20,WORK=1200,                                                        // WORK: spots of the distance maps worked out per step, for everybody together
 UP=1.35,DOWN=1.7;                                                                    // how far above and below their own feet arms still reach
const {hypot,min,max,abs,exp,sin,cos,atan2,sqrt}=Math,INF=Infinity;
const D=new Vector3(),A1=new Vector3(),A2=new Vector3(),W=new Vector3();
const P=new Map();let list=[],turn=0,crowdT=0,crowd=null,clock=0;                          // P: person -> what the horde knows about them
export const cost={ms:0,moves:0};                                                      // time of the last step, for tests

// ---------------------------------------------------------------- coming in
/** One more zombie. kind = id, at = {x,y,z}, how = 'dirt' | 'hatch' (drops from the ceiling) | 'window' (+win: comes out of the ground behind it, tears the boards off, climbs in) | 'gate' (just walks in). Returns the actor or null. */
export function spawn(kind,at,how='dirt',win=null){const k=KINDS[kind];if(!k)return null;const n=max(1,Z.round),s=k.height/1.65,sp=RULES.SPEED(n+(n>2&&team().length>2?1:0));
 const z=makeActor({name:k.name,char:'zombie',team:0x7fae5a,horde:true,side:HORDE,kind:k.id,def:k});
 Object.assign(z,{alive:true,height:k.height,radius:k.radius,scale:s,eye:k.height*.86,look:Math.random()*(k.looks||1)|0,seed:Math.random(),born:G.time,mode:'chase',modeT:0,attack:-1,tear:-1,rest:0,stun:0,slow:0,speed:0,step:rand(0,6.28),crawl:false,target:null,pickT:0,wayT:0,
  run:Math.random()<sp,pace:Math.random()<sp?.45:rand(0,.18),zest:rand(.92,1.08),flank:Math.random()<.38,turnSide:Math.random()<.5?-1:1,to:new Vector3(),straight:false,noWay:0,lost:0,stuck:0,checkT:rand(0,.5),asideT:0,push:5.5,vx:0,vz:0,hitDir:new Vector3(0,0,1),legs:0,airT:0,cx:0,cz:0,firstBlow:0,pose:null,poseP:0,lane:null,idle:0,ix:0,iz:0,helped:false,askT:0,openT:-1,climbT:CLIMB,birth:new Vector3()});
 z.stats=baseStats(null);z.stats.scale=s;z.maxHp=z.hp=z.stats.maxHp=Math.round(RULES.HP(n)*(k.hp||1));z.yaw=rand(0,6.28);
 enter(z,at,how,win);Z.horde.push(z);G.actors.push(z);k.born?.(z);bus.emit('z:spawn',{v:z,how:z.how});return z}
function enter(z,at,how,win){z.vel.set(0,0,0);z.attack=z.tear=-1;z.modeT=0;z.win=null;z.lost=z.noWay=z.stuck=z.idle=0;z.helped=false;z.lane=null;z.openT=-1;z.pose=null;z.target=null;z.pickT=0;z.onGround=true;
 if(how==='window'&&!win)win=nearWindow(at);if(how==='window'&&!win)how='dirt';z.how=how;
 if(how==='window'){z.win=win;const s=sin(win.ry),c=cos(win.ry),o=win.out;let ok=false;                                                                // out of the ground a few steps behind the window
  for(let i=0;i<6&&!ok;i++){const f=rand(.6,3.4),q=rand(-2.6,2.6);A1.set(o.x+s*f+c*q,o.y+1,o.z+c*f-s*q);const y=G.world.ground(A1.x,o.y+.6,A1.z);if(y!==null&&abs(y-o.y)<.6&&G.world.los(A2.set(o.x,o.y+1,o.z),A1)){z.pos.set(A1.x,y,A1.z);ok=true}}
  if(!ok)z.pos.set(o.x,o.y,o.z);z.yaw=win.ry;z.mode='rise'}
 
 else if(how==='hatch'){const y=at.y||0,h=G.world.ray(A1.set(at.x,y+.3,at.z),D.set(0,1,0),9);z.pos.set(at.x,y,at.z);if(h&&h.dist>z.height+1){z.pos.y=y+h.dist+.3-z.height;arc(z,A1.set(at.x,y,at.z),0,0)}else z.mode='rise'}
 else{z.pos.set(at.x,at.y||0,at.z);z.mode=how==='gate'?'chase':'rise'}
 z.birth.copy(z.pos);sync(z)}
const nearWindow=p=>{let b=null,bd=16;for(const w of Z.plan?.windows||[]){const d=min((w.x-p.x)**2+(w.z-p.z)**2,(w.out.x-p.x)**2+(w.out.z-p.z)**2);if(d<bd){bd=d;b=w}}return b};
/** Bring a lost zombie in again somewhere else; without a place: a hole in an open room, away from everybody. */
export function relocate(z,at=null,how=null,win=null){if(!z.alive)return false;if(!at){let bs=-1;for(const s of Z.plan?.spawns||[]){if(s.room&&Z.plan.rooms?.length&&!Z.open.has(s.room))continue;let d=1e9;for(const p of list)d=min(d,p.a.pos.distanceTo(s));const v=(d<7?0:60-min(d,60))+rand(0,14);if(v>bs){bs=v;at=s}}if(!at)return false;how||=at.how}if(z.bb?.act)Object.assign(z.bb,{act:'walk',t:0,done:0,path:null,plan:0,stuck:0,jams:0});    // a boss in the middle of a hop forgets it
 leaveWindow(z);enter(z,at,how||'dirt',win);return true}
/** After moving a body by hand: tell the physics that this was meant. */
function sync(z){const s=z._phys;if(s){s.x=z.pos.x;s.y=z.pos.y;s.z=z.pos.z;s.off=0}z.vx=z.vel.x;z.vz=z.vel.z}
export function start(){P.clear();list=[];crowd=null;stats.helped=stats.away=stats.burst=0;for(const w of Z.plan?.windows||[])Object.assign(w,{q:[],hands:0,climbing:0,busy:0,siege:0,at:false,free:0,user:null})}

// ---------------------------------------------------------------- what they know about the people
function watch(dt){const nav=G.nav,T=team();list.length=0;
 for(const a of T){if(!standing(a))continue;let p=P.get(a);if(!p){p={a,f:null,k:null,load:0,blowT:-9,hitT:-9,leapT:0,airT:0,foot:new Vector3().copy(a.pos),hold:new Vector3().copy(a.pos),holdT:0,off:false,ft:-9,kt:-9};P.set(a,p)}
  if(a.onGround){p.airT=p.holdT=0;p.foot.copy(a.pos)}else{p.airT+=dt;if(p.hold.distanceToSquared(a.pos)>.3){p.hold.copy(a.pos);p.holdT=0}else if((p.holdT+=dt)>.7){p.airT=0;p.foot.copy(a.pos)}}list.push(p)}                      // hanging on a steep roof or hovering on the spot counts as standing there
 if(!nav||!list.length)return;const N=nav.at.length-1;
 if(!crowd||crowd.length!==N){crowd=new Float32Array(N);P.forEach(p=>{p.f=p.k=null})}
 if((crowdT-=dt)<=0){crowdT=.3;crowd.fill(0);for(const z of Z.horde)if(z.alive&&z.mode==='chase'){const n=nav.node(z.pos);if(n>=0)crowd[n]++}for(const p of list)p.load=0;for(const z of Z.horde)if(z.alive&&z.target)P.get(z.target)&&P.get(z.target).load++}
 let left=WORK;for(const p of list)if(!p.f){p.f=nav.field();p.f.tax=new Float32Array(N);p.k=nav.field();p.k.tax=new Float32Array(N);aim(p,0);while(p.f.busy)p.f.step(1e5)}      // somebody new: at once
 for(let i=0;i<list.length*2&&left>0;i++){const p=list[turn%(list.length*2)>>1],flank=turn%2,f=flank?p.k:p.f;if(!p){turn=0;continue}
  if(!f.busy){const age=clock-(flank?p.kt:p.ft),far=f.pos.distanceToSquared(p.foot)>.6;if(f.ver===(nav.ver||0)&&(flank?age<1:age<(far?.35:1.4))){turn++;continue}if(!aim(p,flank)){turn++;continue}}
  const n=min(left,WORK);left-=n;if(f.step(n))turn++;else break}}
/** Which way is dear: where others already push, and for the flank map also everything this person has in view. */
function aim(p,flank){const nav=G.nav,f=flank?p.k:p.f,t=f.tax,a=p.a,x=p.foot.x,z=p.foot.z;for(let n=0;n<t.length;n++)t[n]=crowd[n]*(flank?.7:.22);
 if(flank){const sx=-sin(a.yaw),sz=-cos(a.yaw);for(const n of nav.live){const dx=nav.nX[n]-x,dz=nav.nZ[n]-z,d=hypot(dx,dz);if(d>2.5&&d<17&&(dx*sx+dz*sz)>d*.35)t[n]+=2.6}p.kt=clock}else p.ft=clock;
 if(!f.aim(p.foot))return false;if(!flank){const s=f.goal2;p.off=abs(nav.sy[s]-p.foot.y)>.8||hypot(nav._x(s)-x,nav._z(s)-z)>.8}return true}
/** Who to go for: the shortest walk, not too many on the same person, and nobody changes their mind for a trifle. */
function choose(z){const n=G.nav?G.nav.node(z.pos):-1,share=Z.horde.length/max(1,list.length);let b=null,bs=INF;
 for(const p of list){let s=n>=0&&p.f?p.f.d[n]:INF;const air=p.foot.distanceTo(z.pos);if(s===INF)s=air+200;s+=max(0,p.load-share)*.8;if(p.a===z.target)s=s*.7-2;else if(z.lastHitBy===p.a&&G.time-(z.lastHitT||-9)<2)s*=.8;if(s<bs){bs=s;b=p}}
 z.target=b?b.a:null;z.pickT=rand(.45,.8);return z.target}
const know=t=>P.get(t);

// ---------------------------------------------------------------- one step
export function step(dt){const t0=performance.now();clock+=dt;watch(dt);sieges(dt);
 for(let i=Z.horde.length-1;i>=0;i--){const z=Z.horde[i];if(!z.alive){fallen(z,dt,i);continue}
  shoved(z,dt);stepBody(z,z.stats,dt);if(!z.alive)continue;z.modeT+=dt;z.stun=max(0,z.stun-dt);z.slow=max(0,z.slow-dt);z.rest=max(0,z.rest-dt);
  z.pose=null;const m=z.mode;if(m==='rise'){if(z.win&&z.pos.distanceToSquared(z.birth)>.2){z.pos.copy(z.birth);sync(z)}if(z.modeT>=RISE)mode(z,z.win?'window':'chase')}      // out of the ground where it was put, whoever moved it since: once they all came up inside, staring at the boards from the wrong side
  else if(m==='window')atWindow(z,dt);else if(m==='climb')climb(z,dt);else if(m==='leap')fly(z,dt);
  else if(!z.def.think?.(z,dt,api))chase(z,dt);
  guard(z,dt)}
 cost.ms=performance.now()-t0}
const mode=(z,m)=>{z.mode=m;z.modeT=0};
/** The watchdog, for every mode: who does not get anywhere and has nothing to do is helped after HELP seconds, and after AWAY comes in again somewhere else. */
function guard(z,dt){if(!z.alive)return;const x=z.pos.x-z.ix,q=z.pos.z-z.iz,own=z.def.solo?2:1;
 if(z.stun>0||(z.status.frost||0)>.4)return;if(x*x+q*q>.4||z.attack>=0||!list.length||z.mode==='chase'&&near(z,z.def.reach+.8)){z.ix=z.pos.x;z.iz=z.pos.z;z.idle=0;z.helped=false;return}
 z.idle+=dt;if((z.bb?.act==='walk'||z.bb?.act==='run')&&z.idle>1.4&&!(z.bb.stuck>2.2)){z.bb.stuck=2.3;z.bb.hop=0}                                    // the boss is wedged: he hops out now, not when his next hop is due
 if(z.idle>HELP*own&&!z.helped){z.helped=true;stats.helped++;if(z.mode==='window')freer(z,true);else if(z.mode!=='chase'){leaveWindow(z);z.win=null;z.onGround=true;mode(z,'chase')}else{z.wayT=0;z.turnSide*=-1;if(!z.def.solo&&ahead(z,A1,4))leap(z,A1,{up:1,wind:.1,force:true})}}
 if(z.idle>AWAY*own){puff(z);stats.away++;relocate(z)}}
export const stats={helped:0,away:0,burst:0};                                          // for tests: how often the watchdog had to help
/** The spot n steps further along the way, else the nearest piece of floor. */
function ahead(z,out,n){const N=G.nav,f=know(z.target)?.f;if(!N)return false;const a=N.node(z.pos,2.6);let c=a;for(let i=0;f&&c>=0&&i<n&&f.nx[c]>=0;i++)c=N.L[f.nx[c]].to;if(c>=0&&c!==a){N.spot(N.ns[c],out);return true}const p=N.near(z.pos);if(p)out.copy(p);return!!p}
const near=(z,r)=>{for(const p of list){const a=p.a.pos;if(hypot(a.x-z.pos.x,a.z-z.pos.z)<r&&abs(a.y-z.pos.y)<2.2)return true}return false};
const puff=z=>G.fx?.particles?.burst?.({pos:{x:z.pos.x,y:z.pos.y+.8,z:z.pos.z},n:8,colors:[0xbfe3a8,0xe8e2d0],kind:'puff',size:.3,size2:.9,speed:1.6,spread:1,life:.6,drag:2});
/** Shots push, but only so much per second: a stream of bullets slows nobody to a halt. */
function shoved(z,dt){if(z.stood&&!z.onGround&&z.vel.y<3.2&&!z.boom){z.onGround=true;z.vel.y=0}z.boom=false;                    // bullets do not lift them off their feet, blasts do
 z.push=min(5.5,z.push+2.4*dt);const x=z.vel.x-z.vx,q=z.vel.z-z.vz,l=hypot(x,q);if(l>.01){const m=min(l,z.push*(z.def.push??1))/l;z.push=max(0,z.push-l*m);z.vel.x=z.vx+x*m;z.vel.z=z.vz+q*m}}
/** The dead fall to the floor (also out of the air) and are cleared away. */
function fallen(z,dt,i){if(z.mode!=='dead')mode(z,'dead');z.modeT+=dt;z.dead=(z.dead||0)+dt;z.attack=z.tear=-1;
 if(z.floorY===undefined){const y=G.world.ground(z.pos.x,z.pos.y+.4,z.pos.z);z.floorY=y===null?z.pos.y-30:y;z.fall=0}
 if(z.pos.y>z.floorY+.01){z.fall=(z.fall||0)+GRAV*1.2*dt;z.pos.y=max(z.floorY,z.pos.y-z.fall*dt)}
 if(z.dead>6.5){Z.horde.splice(i,1);const j=G.actors.indexOf(z);if(j>=0)G.actors.splice(j,1)}}

/** Turn toward a direction, at most `rate` radians a second. */
function face(z,x,q,dt,rate=6){if(x*x+q*q<1e-6)return;const w=wrapPi(atan2(-x,-q)-z.yaw);z.yaw=wrapPi(z.yaw+clamp(w*min(1,12*dt),-rate*dt,rate*dt))}
/** Walk in a direction of the world (x,q: length 0..1) at v m/s, with physics, weight, elbows, frost and stagger. turn: radians a second, 0 = keep looking where you look. */
function go(z,dt,x,q,v,turnRate=6,elbows=true){v*=1-(z.status.frost||0);if(z.stun>0)v*=.12;else if(z.slow>0)v*=.78;
 if(elbows&&v>.2){let sx=0,sq=0,block=0;for(const o of Z.horde){if(o===z||!o.alive)continue;const dx=z.pos.x-o.pos.x,dz=z.pos.z-o.pos.z,r=z.radius+o.radius+.55,d2=dx*dx+dz*dz;if(d2>=r*r||abs(o.pos.y-z.pos.y)>1.4)continue;const d=sqrt(d2)||.01,w=(r-d)/r;sx+=dx/d*w;sq+=dz/d*w;if(-(dx*x+dz*q)>d*.6)block=max(block,w)}
  const c=z.turnSide*block*1.1;x+=sx*.9-q*c;q+=sq*.9+(x-sx*.9+q*c)*c;const l=hypot(x,q);if(l>1){x/=l;q/=l}}
 const k=exp(-(z.onGround?z.knocked>0?6:9:1.2)*dt);z.vel.x=z.vel.x*k+x*v*(1-k);z.vel.z=z.vel.z*k+q*v*(1-k);if(turnRate)face(z,x,q,dt,z.stun>0?1:turnRate);
 const air=!z.onGround;if(air){z.vel.y-=GRAV*1.15*dt;z.airT+=dt}else if(z.vel.y<0)z.vel.y=0;
 const X=z.pos.x,Q=z.pos.z,h=z.height,s=z.scale,r=z.radius;z.radius=min(r,z.def.wall||.42);z.height=min(max(h,z.radius*2+.44),1.62);z.scale=min(s,1);G.world.move(z,dt);z.height=h;z.scale=s;z.radius=r;cost.moves++;      // big bodies walk as if small: every door that people fit through is wide enough. Low ones (crawlers, leftovers) as if knee-high: the mover lets a body climb its height minus two radii, for them that was 5 cm, and every kerb stopped them for good
 if(air&&z.onGround){if(z.airT>.45){z.stun=max(z.stun,.35);bus.emit('z:land',{v:z,speed:z.airT*GRAV})}z.airT=0}
 const m=hypot(z.pos.x-X,z.pos.z-Q);if(m<1){z.speed+=(m/dt-z.speed)*min(1,10*dt);z.step+=m*Math.PI/((z.run&&!z.crawl?1.05:.55)*max(.6,min(s,2)))}z.vx=z.vel.x;z.vz=z.vel.z;z.stood=z.onGround;
 if(z.pos.y<max(-25,(G.level?.killY??-25)))relocate(z)}
const pace=z=>{const s=z.def.speed,k=z.run?1:z.pace;return(s[0]+(s[1]-s[0])*k)*z.zest*(z.crawl?.42:1)};

/** The normal hunt. o={speed, noAttack}. */
function chase(z,dt,o=null){z.pickT-=dt;let t=z.target;if(!t||z.pickT<=0||!standing(t))t=choose(z);
 if(!t){z.attack=-1;z.yaw+=sin(clock*.7+z.seed*40)*.6*dt;return go(z,dt,-sin(z.yaw)*.5,-cos(z.yaw)*.5,1.1,0)}                                             // everybody is down: they mill about
 const p=know(t),k=z.def,dx=t.pos.x-z.pos.x,dz=t.pos.z-z.pos.z,dy=t.pos.y-z.pos.y,flat=hypot(dx,dz)||.01,near=reaches(z,flat,dy,0)&&(abs(dy)<.5||sees(z,t)),v=o?.speed??pace(z);
 if(z.attack>=0)return swing(z,dt,t,v,dx/flat,dz/flat,flat);
 if(near&&!o?.noAttack&&swipe(z,t))return swing(z,dt,t,v,dx/flat,dz/flat,flat);
 // where to walk
 if((z.wayT-=dt)<=0){z.wayT=.1+.05*z.seed;z.straight=flat<9&&abs(dy)<1.6&&!!G.nav?.walk(z.pos,t.pos);
  if(!z.straight&&G.nav&&p?.f){let f=p.f;z.left=f.way(z.pos,z.to);if(z.flank&&p.k.live&&z.left>6&&z.left<INF){const q=p.k.left(z.pos);if(q<z.left*1.7+9){p.k.way(z.pos,z.to);z.around=true}}}
  else if(z.straight){z.left=flat;z.to.leap=null}}
 let x=dx/flat,q=dz/flat,far=flat;
 if(z.straight){const lead=min(1,flat/7)*(z.seed>.55?.55:.15);const ax=dx+t.vel.x*lead,az=dz+t.vel.z*lead,l=hypot(ax,az)||1;x=ax/l;q=az/l;if(near||flat<(z.radius+t.radius)*1.05){const c=z.turnSide*.3,ox=x;x=x*.15-q*c;q=q*.15+ox*c;z.pose='reach';z.poseP=(clock*1.1+z.seed)%1}}                                      // not their turn yet: arms out, sideways around you
 else if(z.left<INF){const wx=z.to.x-z.pos.x,wz=z.to.z-z.pos.z;far=hypot(wx,wz)||.01;x=wx/far;q=wz/far;
  if(z.to.leap&&far<.45&&z.onGround&&z.stun<=0){const L=z.to.leap;G.nav.spot(L.l,A1);if(leap(z,A1,{up:L.type===3?.12:L.type===4?1.2:.35,wind:L.type===3?0:z.crawl?.5:.16,force:true}))return}
  if(far<.12){x*=.2;q*=.2}}
 // no way there: leap
 const stands=p&&p.airT<.4,no=!near&&stands&&z.onGround&&(z.left===INF||p.off&&z.left<4||flat<2.2&&abs(dy)>.9);
 z.noWay=no?z.noWay+dt:!near&&stands&&flat<7&&dy>1.3&&z.left>14?z.noWay+dt*.5:max(0,z.noWay-dt);
 z.lost=z.left===INF?z.lost+dt:max(0,z.lost-4*dt);
 if(z.noWay>.8+z.seed*.9&&flat<9.5&&abs(dy)<14&&clock>p.leapT&&(!z.crawl||z.noWay>4)&&z.stun<=0&&k.leap!==false&&reachable(z.pos)&&(z.noWay>5||over(z,t))){if(leap(z,beside(z,p),{up:.8,wind:.35,on:t,force:true})){p.leapT=clock+.5;z.noWay=-1.5-2*z.seed;return}}
 unstick(z,dt,flat,far,near);if(z.asideT>0){z.asideT-=dt;const c=z.turnSide;const ox=x;x=x*.35-q*c;q=q*.35+ox*c}
 go(z,dt,x,q,v,z.run?5:6)}
/** Is the air free for a leap: from above the higher of the two down to the person? */
const over=(z,t)=>G.world.los(A1.set(z.pos.x,max(z.pos.y,t.pos.y)+1.7,z.pos.z),A2.set(t.pos.x,t.pos.y+1.1,t.pos.z));
/** Can the arms get there? */
const reaches=(z,flat,dy,more)=>flat<z.def.reach+more&&dy<(z.crawl?.9:UP*max(1,z.scale))&&dy>-DOWN;
/** Standing still although it wants to walk: step aside, then hop over, in the end come in again where nobody looks. */
function unstick(z,dt,flat,far,near){if((z.checkT-=dt)>0)return;z.checkT=.5;const m=hypot(z.pos.x-z.cx,z.pos.z-z.cz);z.cx=z.pos.x;z.cz=z.pos.z;if(m>.22*min(2,pace(z))||near||flat<2.4||z.stun>0||(z.status.frost||0)>.4){z.stuck=max(0,z.stuck-1);return}
 z.stuck+=.5;if(z.stuck<=1){z.turnSide*=-1;z.asideT=.45;z.wayT=0}
 else if(z.stuck<6&&z.left<INF&&G.nav){if(ahead(z,A1,z.stuck<2?3:5)&&leap(z,A1,{up:.7,wind:.15,force:true}))z.cx=1e9}
 else if(z.stuck>=6&&(z.stuck>=12||!list.some(p=>G.world.los(A1.set(p.a.pos.x,p.a.pos.y+1.4,p.a.pos.z),A2.set(z.pos.x,z.pos.y+1.2,z.pos.z)))))relocate(z)}

// ---------------------------------------------------------------- hitting
/** Begin an attack, if it is this one's turn. The blow lands at 45% of def.swing, so there is time to dash away. */
function swipe(z,t){const p=know(t);if(!p||z.attack>=0||z.rest>0||z.stun>0||!z.onGround)return false;const at=clock+.45*z.def.swing;if(at<p.blowT+GAP)return false;
 if(z.mode!=='window'&&!sees(z,t))return false;p.blowT=at;z.attack=0;z.hold=0;bus.emit('z:swipe',{v:z,a:t});return true}
function swing(z,dt,t,v,x,q,flat){const s=z.attack;let a=s+dt/z.def.swing;
 if(s<.45&&a>=.45){const p=know(t);if(p&&clock-p.hitT<GAP&&z.hold<.4){z.hold+=dt;a=.449}else{const f=-sin(z.yaw)*x-cos(z.yaw)*q,dy=t.pos.y-z.pos.y;if(standing(t)&&!(t.dash?.t>0)&&f>.3&&reaches(z,flat,dy,.4)&&(z.mode==='window'||sees(z,t)))blow(z,t,z.crawl?.6:1)}}
 if(a>=1){a=-1;z.rest=rand(.15,.5)}z.attack=a;
 const m=a<0||s>=.45?.12:s<.26?.45:max(1,3.6/max(.5,v)),close=flat<(z.radius+t.radius)*1.1;go(z,dt,close?0:x,close?0:q,v*m,0,false);face(z,x,q,dt,s<.3?7:2.2)}                            // winds up slowly, throws itself forward, then stands there for a moment
/** One blow on a person, never two in the same moment. true when it landed. */
function blow(z,t,mult=1,o={}){const p=know(t);if(p&&clock-p.hitT<GAP&&!o.force)return false;if(p)p.hitT=clock;const d=D.set(t.pos.x-z.pos.x,0,t.pos.z-z.pos.z);d.lengthSq()>1e-6?d.normalize():d.set(0,0,-1);if(!z.firstBlow)z.firstBlow=G.time-z.born;
 return damage(t,RULES.DAMAGE*z.def.damage*mult,{a:z,melee:true,kind:'melee',knock:.6,dir:d.clone(),...o})>0}
/** Nothing solid between them: chest to chest, or arms up over an edge to the legs. */
const sees=(z,t)=>G.world.los(A1.set(z.pos.x,z.pos.y+min(z.height*.7,1.3),z.pos.z),A2.set(t.pos.x,t.pos.y+min(.9,t.height*.6),t.pos.z))||t.pos.y-z.pos.y>.5&&G.world.los(A1.set(z.pos.x,z.pos.y+min(z.height,1.65),z.pos.z),A2.set(t.pos.x,t.pos.y+.5,t.pos.z));
const stun=(z,s)=>{z.stun=max(z.stun,s);if(z.attack>=0&&z.attack<.45){z.attack=-1;z.rest=max(z.rest,.25)}};
bus.on('hit',e=>{const z=e.v;if(!z?.horde||!Z.on||e.killed)return;if(e.dir)z.hitDir.copy(e.dir);if(e.kind==='burn'||e.kind==='poison')return;z.flinch=1;if(e.kind==='explode'){z.push=max(z.push,13);z.boom=true}const share=e.dmg/z.maxHp,k=z.def,boom=e.kind==='explode';
 if(z.mode==='leap'&&z.modeT>0&&share>.3){mode(z,'chase');z.onGround=false;z.vel.y=1;sync(z)}                                                          // shot out of the air
 if((share>.28||boom||e.melee)&&clock>(z.stunNext||0)&&k.tough!==true){stun(z,.28+min(.5,share*.6));z.stunNext=clock+2.2}else z.slow=.1;                // a big one makes them stumble, but nobody can be held off for good
 if(!z.crawl&&k.crawl!==false&&!k.solo&&k.height<2&&(boom||!e.head&&e.pos&&e.pos.y-z.pos.y<z.height*.36)){z.legs+=share*(boom?.6:1);if(z.legs>.42)drop(z)}});
/** Legs gone: it goes on, on its arms. */
function drop(z){z.crawl=true;z.height*=.42;z.eye=z.height*.8;z.attack=-1;stun(z,.6);bus.emit('z:crawl',{v:z})}

// ---------------------------------------------------------------- in the air
/** Where to come down next to somebody: on their side of the edge if there is floor, else right on top of them. */
function beside(z,p){const f=p.foot,a=atan2(z.pos.x-f.x,z.pos.z-f.z);for(const w of[0,.9,-.9,1.9,-1.9,3.1]){const x=f.x+sin(a+w)*.95,q=f.z+cos(a+w)*.95,y=G.world.ground(x,f.y+.6,q);if(y===null||abs(y-f.y)>.45||!G.world.los(A1.set(f.x,f.y+.9,f.z),A2.set(x,f.y+.9,q)))continue;
  let free=true;for(const o of Z.horde)if(o!==z&&o.alive&&(o.pos.x-x)**2+(o.pos.z-q)**2<.3&&abs(o.pos.y-y)<1){free=false;break}if(free)return W.set(x,y,q)}return W.copy(f)}
function arc(z,to,up,wind,on=null){const L=z.lp||={a:new Vector3(),b:new Vector3(),vy:0,on:null};L.a.copy(z.pos);L.b.copy(to);L.on=on;L.up=up;z.mode='leap';z.modeT=-wind;z.attack=-1;z.speed=0;path(z,L)}
function path(z,L){const dy=L.b.y-L.a.y,h=max(L.up,dy+L.up);L.vy=sqrt(2*LEAPG*max(0,h));z.leapT=max(.12,L.vy/LEAPG+sqrt(2*max(0,h-dy)/LEAPG))}
/** Jump in an arc onto a spot {x,y,z}, through whatever is in the way. o={up: metres above the higher end, wind: seconds of crouching first, on: the person it is meant for (follows them until take-off)}. */
function leap(z,to,o={}){if(!z.alive||z.mode==='leap'||z.crawl&&!o.force)return false;arc(z,to,o.up??.8,o.wind??.3,o.on||null);if((o.wind??.3)>0)bus.emit('z:leap',{v:z,to:z.lp.b});return true}
function fly(z,dt){const L=z.lp,t=z.modeT;z.vel.set(0,0,0);z.vx=z.vz=0;
 if(t<0){face(z,L.b.x-z.pos.x,L.b.z-z.pos.z,dt,12);const p=L.on&&know(L.on);if(p&&t<-.12&&p.airT<.4&&p.foot.distanceTo(z.pos)<11){L.b.copy(beside(z,p));L.a.copy(z.pos);path(z,L)}return}
 const k=min(1,t/z.leapT);z.onGround=false;z.pos.set(L.a.x+(L.b.x-L.a.x)*k,L.a.y+L.vy*t-LEAPG*t*t/2,L.a.z+(L.b.z-L.a.z)*k);
 if(k>=1){z.pos.copy(L.b);z.onGround=true;z.airT=0;const fell=L.vy>5||L.a.y-L.b.y>2;z.stun=fell?.28:.05;mode(z,'chase');z.wayT=0;z.cx=1e9;z.vel.set(0,0,0);if(fell)bus.emit('z:land',{v:z,speed:8});if(z.win)z.mode='window'}sync(z)}

// ---------------------------------------------------------------- windows
function leaveWindow(z){if(z.win?.user===z)z.win.user=null;z.lane=null}
/** Once per step: who is at which window, and for how long the boards have held. */
function sieges(dt){for(const w of Z.plan?.windows||[]){w.q||=[];w.q.length=0;w.hands=0;w.climbing=0;w.first=null;w.busy=0;w.user=null}
 for(const z of Z.horde){const w=z.win;if(!w?.q||!z.alive)continue;if(z.mode==='climb'){w.climbing++;w.user=z}else if(z.mode==='window'){if(z.lane!==null){w.busy|=1<<z.lane+1;w.hands++;w.user||=z;if(w.n>0)z.openT=-1;else if(z.openT>=0&&(!w.first||z.openT<w.first.openT))w.first=z}else z.qi=w.q.length;w.q.push(z)}}
 for(const w of Z.plan?.windows||[]){if(!w.q.length||!(w.n>0))w.siege=0;else if(w.at)w.siege+=dt*HANDS[min(3,w.hands)];w.at=false;
  if(w.siege>SIEGE-CREAK){Z.parts?.boards?.shake?.(w,1);if((w.creak=(w.creak||0)-dt)<=0){w.creak=.4;bus.emit('z:bang',{v:w.q[0],win:w})}}
  if(w.siege>SIEGE){w.siege=0;stats.burst++;const B=Z.parts?.boards;for(let i=0;w.n>0&&i<9;i++)B?.tear?B.tear(w,w.q[0]):w.n--}}}
/** Is there wall to hammer on beside the window, and room to stand? Worked out once per window: sideways offsets in metres. */
function walls(w){const s=sin(w.ry),c=cos(w.ry),y=w.out.y+1.1,L=[];for(const l of[-1.6,1.6,-2.45,2.45]){A1.set(w.out.x,y,w.out.z);A2.set(w.x+s*.85+c*l,y,w.z+c*.85-s*l);if(!G.world.los(A1,A2))continue;const h=G.world.ray(A2,D.set(-s,0,-c),1.4);if(h)L.push(l)}return w.walls=L}
/** Too many here: is another window in plain sight with fewer in front of it? */
function freer(z,must=false){const w=z.win;let b=null,bs=must?1e9:w.q.length-2.5;for(const o of Z.plan.windows){if(o===w||o.room&&Z.open.size&&!Z.open.has(o.room))continue;const d=hypot(o.out.x-z.pos.x,o.out.z-z.pos.z);if(d>26)continue;const v=(o.q?.length||0)+d*.12+(o.n||0)*.15;if(v>=bs)continue;
  if(G.world.los(A1.set(z.pos.x,z.pos.y+.5,z.pos.z),A2.set(o.out.x,o.out.y+.5,o.out.z))&&G.world.los(A1.setY(z.pos.y+1.3),A2.setY(o.out.y+1.3))){bs=v;b=o}}
 if(b){z.lane=null;z.tear=-1;z.win=b;z.modeT=0;return true}if(must){const s=sin(w.ry),c=cos(w.ry);z.pos.set(w.out.x-s*.6,w.out.y,w.out.z-c*.6);sync(z)}return false}
/** Behind a window. Three abreast pull at the boards, each their own plank; beside them fists on the wall, behind them everybody shoves. Whoever stands too close inside is hit through the gaps. Open: one after the other, quickly. */
function atWindow(z,dt){const w=z.win,s=sin(w.ry),c=cos(w.ry),B=Z.parts?.boards,v=pace(z),P=z.pos;if(!w.q){z.win=null;return mode(z,'chase')}
 const ox=P.x-w.x,oz=P.z-w.z,out=ox*s+oz*c,side=ox*c-oz*s;                                                                          // metres in front of the wall and to the side, seen from the window
 if(out<0){z.win=null;leaveWindow(z);return mode(z,'chase')}                                                                       // already inside
 if(z.lane===null&&out<4&&abs(side)<4){let b=null,bd=1e9;for(const l of[0,-1,1])if(!(w.busy&1<<l+1)){const d=abs(side-l*.64);if(d<bd){bd=d;b=l}}if(b!==null){z.lane=b;w.busy|=1<<b+1;z.tear=-1}}
 const beat=(n,p)=>{z.pose=n;z.poseP=p};
 if(z.lane===null){z.tear=-1;if((z.askT-=dt)<=0){z.askT=rand(.7,1.3);if(w.q.length>4&&freer(z))return}                                          // no room at the boards
  const W=w.walls||walls(w),i=z.qi||0,bang=i<W.length&&w.n>0,r=i-(w.n>0?W.length:0),u=clock*(3.4+z.seed)+z.seed*9,l=bang?W[i]:((r%3)-1)*.8+(r/3&1)*.4+sin(u*.43)*.3,f=bang?.85:1.55+(r/3|0)*.75+sin(u)*.34,tx=w.x+s*f+c*l-P.x,tz=w.z+c*f-s*l-P.z,d=hypot(tx,tz)||.01;
  go(z,dt,tx/d,tz/d,d<.08?0:min(v,.5+d*4),0,d>.8);if(d>1.2){face(z,tx,tz,dt);return}face(z,-s,-c,dt,8);
  if(bang){const h=z.poseP,p=(clock*(1.5+.5*z.seed)+z.seed)%1;beat('bang',p);if(p<h)bus.emit('z:bang',{v:z,win:w})}else beat('push',(u/6.2832)%1);return}
 const l=z.lane*.64,tx=w.x+s*.8+c*l-P.x,tz=w.z+c*.8-s*l-P.z,d=hypot(tx,tz);
 if(d>.3){go(z,dt,tx/d,tz/d,min(v,max(1.4,d*5)),6,d>1.6);return}
 w.at=true;z.vel.x=z.vel.z=z.vx=z.vz=0;z.speed=0;P.x+=tx*min(1,8*dt);P.z+=tz*min(1,8*dt);sync(z);face(z,-s,-c,dt,8);if(z.stun>0)return;
 // arms through the gaps
 let t=null;for(const p of list){const a=p.a,ax=a.pos.x-w.x,az=a.pos.z-w.z,inn=-(ax*s+az*c),q=abs(ax*c-az*s-l*.6);if(inn>0&&inn<1.75&&q<1.4&&abs(a.pos.y-w.out.y)<1.6){t=a;break}}
 if(z.attack>=0){const h=z.attack;z.attack+=dt/z.def.swing;beat('reach',min(1,z.attack));if(h<.45&&z.attack>=.45&&t)blow(z,t,.7);if(z.attack>=1){z.attack=-1;z.rest=rand(.3,.8)}return}
 if(t&&(w.n??0)<6&&z.tear<0&&swipe(z,t))return;
 if((w.n??0)>0&&B?.tear){if(z.tear<0){z.tear=0;z.pull=PULL*(z.run?.75:1)*rand(.85,1.2)/clamp(1+((w.siege||0)-4)*.25,1,3)}                             // the longer it holds, the madder they get
  const h=z.tear;z.tear+=dt/z.pull;beat('tear',min(1,z.tear));if(h<.25&&z.tear>=.25)B.shake?.(w,.6);if(h<.6&&z.tear>=.6){B.tear(w,z);z.idle=0}if(z.tear>=1)z.tear=-1;return}
 z.tear=-1;if(z.openT<0)z.openT=clock;if(clock<(w.free||0)||w.first&&w.first!==z){beat('reach',(clock*1.4+z.seed)%1);return}w.free=clock+NEXT;w.first=null;z.openT=-1;                                                // open: the next one goes when the one before is over the sill
 z.climbT=CLIMB*(z.run?.8:1);const L=z.lp||={a:new Vector3(),b:new Vector3()};L.a.copy(P);const k=z.lane*.42;L.b.set(w.x-s*1.05+c*k,w.y,w.z-c*1.05-s*k);const y=G.world.ground(L.b.x,w.out.y+1.2,L.b.z);L.b.y=y===null?w.out.y:y;L.in=k;mode(z,'climb');bus.emit('z:climb',{v:z,win:w})}
function climb(z,dt){const w=z.win,L=z.lp,k=min(1,z.modeT/z.climbT),e=k<.35?0:k>.8?1:(k-.35)/.45,top=w.y-.05;z.pose='climb';z.poseP=k;z.onGround=false;z.vel.set(0,0,0);                                   // up, over the sill, down
 z.pos.set(L.a.x+(L.b.x-L.a.x)*e,k<.4?L.a.y+(top-L.a.y)*sin(k/.4*1.571):k<.72?top:top+(L.b.y-top)*((k-.72)/.28)**2,L.a.z+(L.b.z-L.a.z)*e);
 if(k>.35)z.lane=null;if(k>=1){z.onGround=true;leaveWindow(z);z.win=null;mode(z,'chase');z.airT=0;z.cx=1e9;z.wayT=0}sync(z)}

/** A zombie fell (index.js calls this). */
export function ko(e){const z=e.v;if(!z?.horde)return;leaveWindow(z);if(z.mode!=='dead')mode(z,'dead');z.def.ko?.(z,e)}
export function clear(){for(const z of Z.horde){leaveWindow(z);const j=G.actors.indexOf(z);if(j>=0)G.actors.splice(j,1)}Z.horde.length=0;P.clear();list=[]}
const pickTarget=z=>{if(!z.target||z.pickT<=0||!standing(z.target))choose(z);return z.target};
/** Metres to walk from z to a person (Infinity: no way). */
const dist=(z,t)=>{const p=know(t);return p?.f?p.f.left(z.pos):INF};
/** The direction to walk toward a person, around walls: a Vector3 of length 1 (reused by the next call). out.leap as in Field.way. */
const way=(z,t,out=W)=>{const p=know(t);out.leap=null;if(G.nav&&p?.f&&!(z.pos.distanceTo(t.pos)<9&&G.nav.walk(z.pos,t.pos))&&p.f.way(z.pos,out)<INF){}else out.copy(t.pos);const l=out.leap;out.sub(z.pos).setY(0);const d=out.length();d>1e-4?out.divideScalar(d):out.set(0,0,0);out.leap=l;return out};
/** What a kind's own think(z,dt,A) may use. think returns true when it did everything itself, else the normal chase follows. All moves go through `go` (it also handles frost, stagger, knock-back and the walk phase); call it exactly once a step. */
export const api={spawn,relocate,chase,target:pickTarget,dist,way,go,face,pace,swipe,attack:(z,dt,t)=>{const dx=t.pos.x-z.pos.x,dz=t.pos.z-z.pos.z,f=hypot(dx,dz)||.01;swing(z,dt,t,pace(z),dx/f,dz/f,f)},hit:blow,leap,stun,see:sees,people:()=>list.map(p=>p.a)};
