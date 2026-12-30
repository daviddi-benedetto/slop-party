// The Birthday Boy, the boss of every fifth round: 4.2 m of spoiled birthday child with a squashed cake for a hat. Four candles are his health: every quarter you take blows one out.
// He walks at you, stamps a ring you can jump over, swings his present on its ribbon, throws cake that sticks to the floor and slows you, hops to people on high places, and at half health has a tantrum and then runs.
// Everything he needs is in this file: numbers, behaviour (think), pose, model, and what he leaves in the world (rings, flying slices, cake on the floor).
import {Z,G,bus,RULES,team,people,standing,stat} from '../state.js';import {damage,shove} from '../../combat.js';import {refreshStats} from '../../stats.js';import {shake} from '../../camera.js';import {burst} from '../../../fx/particles.js';
import {Vector3,Matrix4,Quaternion,Euler} from 'three';import {clamp,lerp,damp,rand,smooth,wrapPi,easeOutBack} from '../../../util.js';
/** The numbers (zbalance: tune here). Damage grows by 4% a round and one blow never takes more than MAX. */
export const BOSS={HP:17,PER:.5,                       // guests' worth of health for one person, and how much more for each further one (people and bots)
 MAX:60,WALK:4,RUN:8.4,TURN:2.6,
 STAMP:{at:3.6,warn:.75,time:1.45,cd:3.2,r:4.2,speed:6.5,dmg:26,up:.5},       // ring: how far it runs, how fast, and how high your feet must be
 SWING:{at:5.4,warn:.8,sweep:.46,time:2.05,cd:5.5,r:4.35,wide:.95,dmg:42,arc:1.95},
 CAKE:{from:5.5,to:26,warn:.62,time:1.25,cd:4.2,dmg:16,puddle:1.5,life:9,slow:.5},
 HOP:{cd:7,warn:.6,air:.85,dmg:30},BUMP:30,TANTRUM:4.3,RUNS:6,TIRED:2,STAGGER:1.25,TICKETS:500};
const NAME='The Birthday Boy',T1=new Vector3(),T2=new Vector3(),T3=new Vector3(),UP=new Vector3(0,1,0);
const boss=v=>v?.kind==='boss',dmg=n=>Math.min(BOSS.MAX,n*(1+.04*Math.max(0,Z.round-5))),flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const say=(v,what)=>bus.emit('z:voice',{v,what});
const thud=(p,n,R)=>{for(const a of people())if(a){const k=1-a.pos.distanceTo(p)/R;if(k>0)shake(n*k,a)}};
/** Throw somebody: away from p. */
function hurt(z,a,n,p,out,up){T1.set(a.pos.x-p.x,0,a.pos.z-p.z);if(T1.lengthSq()<.01)T1.set(-Math.sin(z.yaw),0,-Math.cos(z.yaw));damage(a,dmg(n),{a:z,melee:true,kind:'melee',dir:T1.clone().normalize(),throwBy:out,up})}

// ---------------------------------------------------------------- how he behaves
function born(z){const p=Math.max(1,team().length);z.maxHp=z.hp=z.stats.maxHp=Math.round(BOSS.HP*RULES.HP(Math.max(1,Z.round))*(1+BOSS.PER*(p-1)));z.eye=3.42;z.mode='chase';z.boss={name:NAME,share:1};
 const f=team().find(standing);if(f)z.yaw=Math.atan2(z.pos.x-f.pos.x,z.pos.z-f.pos.z);
 z.bb={act:'enter',t:0,done:0,candles:4,step:0,duck:0,stamp:1,swing:2.5,cake:1.5,hop:4,stuck:0,look:0,mad:false,gift:new Vector3(z.pos.x+Math.sin(z.yaw)*2.6,z.pos.y,z.pos.z+Math.cos(z.yaw)*2.6),giftYaw:z.yaw,at:new Vector3(),vx:0,vz:0,seen:new Set(),from:new Vector3(),mark:z.pos.clone(),markT:0}}
const go=(b,act)=>{b.act=act;b.t=0;b.done=0;b.seen.clear()};
function choose(z,b){let t=b.target&&standing(b.target)&&team().includes(b.target)?b.target:null,d=t?t.pos.distanceTo(z.pos)*.65:1e9;for(const a of team())if(standing(a)){const q=a.pos.distanceTo(z.pos);if(q<d){d=q;t=a}}return b.target=z.target=t}
/** Walk along the path at speed v, turning like something heavy. */
function walk(z,b,dt,v,turn=BOSS.TURN){const t=b.target;if(!t){b.vx=b.vz=0;return}v*=1-Math.min(.3,z.status.frost||0);
 if((b.plan=(b.plan||0)-dt)<=0){b.plan=rand(.5,.8);b.path=G.nav?.path(z.pos,t.pos,.15,z.id)||null;b.pi=0}
 let w=b.path?.[b.pi];while(w&&flat(w,z.pos)<1.1)w=b.path[++b.pi];w||=t.pos;const x=w.x-z.pos.x,q=w.z-z.pos.z;z.yaw+=clamp(wrapPi(Math.atan2(-x,-q)-z.yaw),-turn*dt,turn*dt);
 const l=Math.hypot(x,q)||1,face=Math.max(.15,(-Math.sin(z.yaw)*x-Math.cos(z.yaw)*q)/l);if(l<.8)v*=l;b.vx=damp(b.vx,x/l*v*face,6,dt);b.vz=damp(b.vz,q/l*v*face,6,dt)}
const stand=(b,dt)=>{b.vx=damp(b.vx,0,9,dt);b.vz=damp(b.vz,0,9,dt)};
const face=(z,p,k,dt)=>{z.yaw+=clamp(wrapPi(Math.atan2(z.pos.x-p.x,z.pos.z-p.z)-z.yaw),-k*dt,k*dt)};
const once=(b,i)=>b.done<i&&(b.done=i,true);
const ACT={
 /** Out of the floor, a look around, and a roar at which everybody else shrinks back. */
 enter(z,b,dt){if(b.target)face(z,b.target.pos,2,dt);if(once(b,1)){thud(z.pos,.5,30);burst({pos:z.pos,kind:'chunk',n:18,colors:[0x6b5138,0x8a6b4a,0x9a8f86],size:.22,speed:6,dir:UP,spread:.7,life:1.1,gravity:14,bounce:true,jitter:1.2})}
  if(b.t>1.05&&once(b,2)){bus.emit('z:roar',{v:z});say(z,'cry');thud(z.pos,.95,45);confetti(T2.copy(z.pos).setY(z.pos.y+3.6),26);for(const q of Z.horde)if(q!==z&&q.alive&&!boss(q)){const d=flat(q.pos,z.pos);if(d>16)continue;q.stun=Math.max(q.stun||0,1.5);q.flinch=1;T1.copy(q.pos).sub(z.pos).setY(0).normalize();shove(q,T1,d<7?7:2.5,d<7?2.5:0)}}
  if(b.t>2.7)go(b,'walk')},
 walk(z,b,dt){const t=b.target,S=BOSS;if(!t){stand(b,dt);return}const d=flat(t.pos,z.pos),high=t.pos.y-z.pos.y,see=d<4?seen(z,t):G.world.los(T1.set(z.pos.x,z.pos.y+3,z.pos.z),T2.set(t.pos.x,t.pos.y+1,t.pos.z));walk(z,b,dt,b.mad?S.WALK*1.15:S.WALK);
  if(b.stamp<=0&&d<S.STAMP.at&&high<1.4&&see){b.stamp=S.STAMP.cd*rand(.85,1.2);go(b,'stamp');say(z,'stamp')}
  else if(b.swing<=0&&d>1.5&&d<S.SWING.at&&high<1.6&&see&&b.duck<.3&&room(z)){b.swing=S.SWING.cd*rand(.8,1.2);go(b,'swing');say(z,'swing')}
  else if(b.hop<=0&&(b.stuck>2.2||(high>1.3||high<-2)&&d<9&&see&&G.world.ground(t.pos.x,t.pos.y+.3,t.pos.z)!=null))hopTo(z,b,b.stuck>2.2)
  else if(b.cake<=0&&d>S.CAKE.from&&d<S.CAKE.to&&see&&b.duck<.3){b.cake=S.CAKE.cd*rand(.8,1.25)*(b.mad?.8:1);go(b,'throw');say(z,'throw')}},
 stamp(z,b,dt){const S=BOSS.STAMP;stand(b,dt);if(b.t<S.warn*.6&&b.target)face(z,b.target.pos,1.6,dt);if(b.t>=S.warn&&once(b,1))ring(z,z.pos,S.r,S.dmg);if(b.t>S.time)go(b,'walk')},
 /** The present goes round: warning, sweep from his right to his left, then he has to catch his balance. Close to his feet you are safe, and you can jump over it. */
 swing(z,b,dt){const S=BOSS.SWING;stand(b,dt);if(b.t<S.warn*.75&&b.target)face(z,b.target.pos,2.4,dt);const u=(b.t-S.warn)/S.sweep;
  if(u>0&&once(b,1))bus.emit('swing',{a:z,def:null,big:true});
  if(u>0&&u<1.05){const g=b.gift,hit=(a,f)=>{if(b.seen.has(a)||!a.alive)return;const dx=a.pos.x-g.x,dz=a.pos.z-g.z,R=S.wide+a.radius;if(dx*dx+dz*dz>R*R||a.pos.y>g.y+1.25||a.pos.y+a.height<g.y)return;b.seen.add(a);f(a)};
   for(const a of team())if(standing(a)&&seen(z,a))hit(a,a=>{T2.copy(z.pos);hurt(z,a,S.dmg,T2,15,6.5);thud(a.pos,.6,8);burst({pos:T2.copy(a.pos).setY(a.pos.y+1),kind:'star',n:7,colors:[0xffd84a,0xfff1d6],size:.22,speed:6,life:.5})});
   for(const q of Z.horde)if(q!==z&&!boss(q))hit(q,q=>{T1.copy(q.pos).sub(z.pos).setY(0).normalize();q.stun=Math.max(q.stun||0,.8);shove(q,T1,19,7.5)})}
  if(b.t>S.time)go(b,'walk')},
 throw(z,b,dt){const S=BOSS.CAKE,t=b.target;stand(b,dt);if(t)face(z,t.pos,3.4,dt);if(b.t>=S.warn&&once(b,1)&&t){const n=b.mad?3:1;for(let i=0;i<n;i++)slice(z,t,(i-(n-1)/2)*.24)}if(b.t>S.time)go(b,'walk')},
 /** One big hop onto wherever you thought you were safe. */
 hop(z,b,dt){const S=BOSS.HOP;b.vx=b.vz=0;if(b.t<S.warn){face(z,b.at,4,dt);b.from.copy(z.pos);return}const u=Math.min(1,(b.t-S.warn)/S.air);if(once(b,1)){const g=G.world.ground(b.at.x,b.at.y+.4,b.at.z);b.at.y=g??z.pos.y;b.rise=2.2;const c=G.world.ray(T1.set(z.pos.x,z.pos.y+1,z.pos.z),UP,9);if(c)b.rise=clamp(c.dist+1-4.6,.25,2.2)}
  if(u<1||once(b,2)){z.pos.lerpVectors(b.from,b.at,u);z.pos.y+=Math.sin(u*Math.PI)*b.rise}
  if(u>=1&&once(b,3))ring(z,z.pos,BOSS.STAMP.r*.85,S.dmg);if(b.t>S.warn+S.air+.65)go(b,'walk')},
 stagger(z,b,dt){stand(b,dt);if(b.t>BOSS.STAGGER)go(b,b.candles===1?'run':'walk')},
 /** On his back, kicking: small rings, and he takes half as much again. Then he runs. */
 tantrum(z,b,dt){b.vx=b.vz=0;const k=(b.t-.75)/.62|0;if(b.t>.45&&once(b,1)){thud(z.pos,.7,18);bus.emit('slam',{a:z,pos:z.pos.clone()});say(z,'tantrum')}
  if(b.t>.75&&k<5&&once(b,k+2))ring(z,z.pos,k%2?3.4:4.6,16);if(b.t>BOSS.TANTRUM){z.stats.taken=1;go(b,'run');say(z,'laugh');bus.emit('z:roar',{v:z,small:true})}},
 run(z,b,dt){walk(z,b,dt,BOSS.RUN,3.6);if(b.stuck>.9&&b.target&&(flat(b.target.pos,z.pos)>2.4||!seen(z,b.target)))return hopTo(z,b,true);for(const a of team())if(standing(a)&&flat(a.pos,z.pos)<1.75&&Math.abs(a.pos.y-z.pos.y)<2.2&&!(b.bump>0)){b.bump=.9;hurt(z,a,BOSS.BUMP,z.pos,13,5.5);thud(a.pos,.5,8)}
  for(const q of Z.horde)if(q!==z&&q.alive&&!boss(q)&&flat(q.pos,z.pos)<1.9&&!(q.stun>.2)){T1.copy(q.pos).sub(z.pos).setY(0).normalize();q.stun=.7;shove(q,T1,12,5)}
  if(b.t>(b.candles===1?BOSS.RUNS*.6:BOSS.RUNS))go(b,'tired')},
 tired(z,b,dt){stand(b,dt);if(b.t>BOSS.TIRED)go(b,'walk')}};
/** Off he goes: onto the person, or when he is wedged (jam) over what is in his way: the first place on a FRESH path that is really away from here, further along each time it happens again. The old path may end under his own feet. */
function hopTo(z,b,jam){b.hop=BOSS.HOP.cd;b.jams=jam&&b.t<9?(b.jams||0)+1:0;b.stuck=0;let to=null;
 if(jam){b.path=G.nav?.path(z.pos,b.target.pos,.15,z.id)||null;b.pi=0;const min=2.2+Math.min(4,b.jams)*1.4;if(b.path)for(const p of b.path){if(flat(p,z.pos)>=min){to=p;break}}}
 b.at.copy(to||b.target.pos);b.plan=0;go(b,'hop')}
const seen=(z,a)=>G.world.los(T1.set(z.pos.x,z.pos.y+1.3,z.pos.z),T2.set(a.pos.x,a.pos.y+1,a.pos.z));
const room=z=>{const c=G.world.ray(T1.set(z.pos.x,z.pos.y+1.2,z.pos.z),T2.set(-Math.sin(z.yaw),0,-Math.cos(z.yaw)),3.2);return!c||c.dist>1.8};
function think(z,dt){const b=z.bb;if(!b)return false;b.t+=dt;for(const k of['stamp','swing','cake','hop','bump'])b[k]=(b[k]||0)-dt;choose(z,b);
 // a candle for every quarter
 const c=Math.max(1,Math.ceil(z.hp/z.maxHp*4-1e-6));if(c<b.candles){b.candles=c;b.due=c===2?'tantrum':'stagger';if(c<=2)b.mad=true;const p=candleAt(z,c,new Vector3());burst({pos:p,kind:'puff',n:9,colors:[0xe8e6e0,0xb8b6b4],size:.3,size2:.9,speed:1.6,dir:UP,life:1.4,gravity:-1.5});burst({pos:p,kind:'spark',n:12,colors:[0xffc53a,0xff9130],size:.1,speed:6,life:.5});bus.emit('z:candle',{v:z,left:c,pos:p});say(z,'candle');z.flinch=1}
 if(b.due&&!['hop','tantrum','enter'].includes(b.act)){go(b,b.due);if(b.due==='tantrum')z.stats.taken=1.5;b.due=null}
 ACT[b.act](z,b,dt);if(!z.alive)return true;
 if(b.act!=='hop'){const want=Math.hypot(b.vx,b.vz);z.vel.x=b.vx;z.vel.z=b.vz;z.vel.y=Math.min(z.vel.y,2)-15.7*dt;duck(z,b,dt);G.world.move(z,dt);      // shots push guests around, never him
  const v=Math.hypot(z.vel.x,z.vel.z),was=b.step;b.step+=v*dt*2.5;if(v>1&&Math.floor(b.step/Math.PI)!==Math.floor(was/Math.PI)){thud(z.pos,b.act==='run'?.2:.11,16);bus.emit('step',{a:z,big:true});if(b.act==='run')burst({pos:z.pos,kind:'puff',n:4,colors:[0xcfc6b8],size:.35,size2:.8,speed:2,life:.5,jitter:.6})}
  if((b.markT+=dt)>.5){const far=flat(z.pos,b.mark);b.stuck=want>1&&far<want*.12?b.stuck+b.markT:0;b.mark.copy(z.pos);b.markT=0;z.radius=b.stuck>.9?.62:b.stuck>0?z.radius:1}
  if(z.pos.y<-20&&b.target){z.pos.copy(b.target.pos);z.vel.set(0,0,0)}}
 z.height=b.act==='tantrum'?2:4.2;z.eye=b.act==='tantrum'?1.7:lerp(3.42,2.5,b.duck);
 pull(z,b,dt);z.boss.share=clamp(z.hp/z.maxHp,0,1);return true}
/** Doors are 3.4 m: he ducks before he gets there and comes up when the back of his head is through. */
function duck(z,b,dt){if((b.look-=dt)<=0){b.look=.09;const x=-Math.sin(z.yaw),q=-Math.cos(z.yaw);b.low=false;for(const f of[0,1.3,2.3,-1.1]){const c=G.world.ray(T1.set(z.pos.x+x*f,z.pos.y+1.9,z.pos.z+q*f),UP,2.6);if(c){b.low=true;break}}}
 b.duck=damp(b.duck,b.low?1:0,9,dt);z.crouch=!!b.low||z.lowCeiling}
/** The present: dragged on its ribbon, or flung round in the swing. */
function pull(z,b,dt){const g=b.gift,S=BOSS.SWING;if(b.act==='swing'){const u=clamp((b.t-S.warn)/S.sweep,0,1.25),w=smooth(b.t/S.warn),after=smooth((b.t-S.warn-S.sweep)/.6);
  const an=lerp(-2.35,-S.arc-.35,w)+(S.arc*2+.35)*(u<1?u*u*(1.6-.6*u):1)+after*.35,r=lerp(3.2,S.r,smooth(b.t/.5)),yaw=z.yaw+an;T1.set(z.pos.x-Math.sin(yaw)*r,z.pos.y+lerp(0,.75,w)*(1-after)+Math.sin(clamp(u,0,1)*Math.PI)*-.2,z.pos.z-Math.cos(yaw)*r);const k=1-Math.exp(-(b.t<S.warn?9:60)*dt);g.lerp(T1,k);b.giftYaw=wrapPi(b.giftYaw+(u>0&&u<1?14:0)*dt);b.gv=0;return}
 let dx=g.x-z.pos.x,dz=g.z-z.pos.z,l=Math.hypot(dx,dz)||1;const L=3;let m=clamp(l,1.75,L);const c=G.world.ray(T1.set(z.pos.x,z.pos.y+.9,z.pos.z),T2.set(dx/l,0,dz/l),m+.6);if(c)m=Math.max(.8,Math.min(m,c.dist-.65));
 if(m!==l){g.x=z.pos.x+dx/l*m;g.z=z.pos.z+dz/l*m}const y=G.world.ground(g.x,Math.max(g.y,z.pos.y)+.6,g.z)??z.pos.y;b.gv=(b.gv||0)-15*dt;g.y+=b.gv*dt;if(g.y<y){if(b.gv<-4)thud(g,.25,10);g.y=damp(g.y,Math.max(y,z.pos.y-1.5),18,dt);b.gv=0}
 if(l>L-.02)b.giftYaw+=wrapPi(Math.atan2(dx,dz)-b.giftYaw)*Math.min(1,4*dt)}

// ---------------------------------------------------------------- what he leaves in the world: rings, slices in the air, cake on the floor
const rings=[],slices=[],puddles=[],falls=[],slowed=new Set();let art=null;
const drip=s=>{s.moveSpeed*=BOSS.CAKE.slow;s.jump*=.85};
const free=(L,n)=>L.find(o=>!o.on)||(L.length<n?(L.push({on:false,pos:new Vector3(),vel:new Vector3(),hit:new Set()}),L[L.length-1]):L.reduce((a,o)=>o.age>a.age?o:a));
const confetti=(p,n)=>burst({pos:p,kind:'shard',n,colors:[0xef4b3f,0xffd84a,0x4db8ff,0xff7fb6,0xfff1d6],size:.13,speed:8,dir:UP,spread:.9,life:2,gravity:6,drag:1.4});
function ring(z,p,r,n){const o=free(rings,8);Object.assign(o,{on:true,z,r:.7,max:r,dmg:n,age:0});o.pos.copy(p);o.hit.clear();thud(p,.75,20);bus.emit('slam',{a:z,pos:p.clone()});burst({pos:p,kind:'puff',n:12,colors:[0xd8cfc0,0xb9ad9c],size:.5,size2:1.2,speed:5,life:.6,jitter:1})}
function slice(z,t,side){const S=BOSS.CAKE,o=free(slices,8),c=Math.cos(z.yaw),s=Math.sin(z.yaw);o.pos.set(z.pos.x-c*.95-s*.9,z.pos.y+3.3,z.pos.z+s*.95-c*.9);const d=flat(o.pos,t.pos),f=clamp(d/15,.45,1.5),lead=.55*f,x=t.pos.x+t.vel.x*lead-o.pos.x,q=t.pos.z+t.vel.z*lead-o.pos.z,cs=Math.cos(side),sn=Math.sin(side);
 o.vel.set((x*cs-q*sn)/f,(t.pos.y+.7-o.pos.y)/f+6.5*f,(x*sn+q*cs)/f);Object.assign(o,{on:true,z,age:0,spin:rand(6,10)});burst({pos:o.pos,kind:'drop',n:5,colors:[0xff8fbf,0xfff1d6],size:.12,speed:4,life:.5,gravity:12})}
function splat(o,floor){o.on=false;bus.emit('z:cake',{pos:o.pos.clone(),v:o.z});burst({pos:o.pos,kind:'drop',n:14,colors:[0xff8fbf,0xfff1d6,0xe0a860],size:.16,speed:6,dir:UP,spread:.9,life:.7,gravity:14});
 const y=floor??G.world.ground(o.pos.x,o.pos.y+.2,o.pos.z);if(y==null||o.pos.y-y>6)return;const p=free(puddles,10);Object.assign(p,{on:true,age:0,turn:rand(6.28)});p.pos.set(o.pos.x,y,o.pos.z)}
/** Runs with the match (hooked in at z:start), also after his fall. */
function tick(dt){
 for(const o of rings)if(o.on){o.age+=dt;const r0=o.r;o.r+=BOSS.STAMP.speed*dt;if(o.r>o.max){o.on=false;continue}
  for(const a of team()){if(!standing(a)||o.hit.has(a))continue;const d=flat(a.pos,o.pos);if(d>o.r+.3||d<r0-.9)continue;const up=a.pos.y-o.pos.y;if(up>BOSS.STAMP.up||up<-1.2)continue;o.hit.add(a);if(!G.world.los(T1.set(o.pos.x,o.pos.y+.7,o.pos.z),T2.set(a.pos.x,a.pos.y+.7,a.pos.z)))continue;hurt(o.z,a,o.dmg,o.pos,10,6.5)}}
 for(const o of slices)if(o.on){o.age+=dt;o.vel.y-=13*dt;T1.copy(o.vel).multiplyScalar(dt);const l=T1.length();T2.copy(T1).divideScalar(l||1);let hit=null;for(const a of team())if(standing(a)){const h=clamp(o.pos.y,a.pos.y+.2,a.pos.y+a.height);if((a.pos.x-o.pos.x)**2+(h-o.pos.y)**2+(a.pos.z-o.pos.z)**2<.62){hit=a;break}}
  if(hit){damage(hit,dmg(BOSS.CAKE.dmg),{a:o.z,kind:'explode',pos:o.pos.clone(),dir:T2.clone(),knock:.8});splat(o);continue}
  const w=G.world.ray(o.pos,T2,l+.2);if(w){o.pos.copy(w.point);splat(o,w.normal.y>.6?w.point.y:null);continue}o.pos.add(T1);if(o.age>5)o.on=false}
 for(const p of puddles)if(p.on&&(p.age+=dt)>BOSS.CAKE.life)p.on=false;
 if((tick.n=(tick.n||0)-dt)<=0){tick.n=.1;for(const a of team()){const inn=standing(a)&&puddles.some(p=>p.on&&Math.abs(a.pos.y-p.pos.y)<.45&&flat(a.pos,p.pos)<BOSS.CAKE.puddle);if(inn!==slowed.has(a)&&a.mods){if(inn){slowed.add(a);a.mods.push(drip);bus.emit('z:stuck',{a,on:true})}else{slowed.delete(a);a.mods=a.mods.filter(f=>f!==drip);bus.emit('z:stuck',{a,on:false})}refreshStats(a)}}}
 for(let i=falls.length-1;i>=0;i--){const f=falls[i];if((f.t+=dt)<FALL)continue;falls.splice(i,1);const z=f.z;T3.set(z.pos.x-Math.sin(z.yaw)*2.6,z.pos.y,z.pos.z-Math.cos(z.yaw)*2.6);thud(z.pos,1,45);bus.emit('slam',{a:z,pos:T3.clone()});confetti(T2.copy(T3).setY(T3.y+.8),60);
  burst({pos:T2,kind:'fluff',n:22,colors:[0xfafafa,0xfff1d6],size:.4,speed:6,life:1.8,gravity:3,drag:2});burst({pos:T2,kind:'drop',n:24,colors:[0xff8fbf,0xfff1d6,0x8fd06a],size:.2,speed:8,dir:UP,spread:1,life:.9,gravity:14});
  for(const q of Z.horde)if(q!==z&&q.alive&&!boss(q)&&flat(q.pos,T3)<5){T1.copy(q.pos).sub(T3).setY(0).normalize();q.stun=Math.max(q.stun||0,1.2);shove(q,T1,9,5)}}
 const L=Z.horde.filter(z=>boss(z)&&z.alive);if(L.length){Z.boss={name:L.length>1?NAME+' x'+L.length:NAME,share:L.reduce((s,z)=>s+z.hp/z.maxHp,0)/L.length};last=1.6}else if(Z.boss){Z.boss.share=0;if((last-=dt)<=0)Z.boss=null}
 draw()}
let last=0;const FALL=1.35;
function reset(){for(const L of[rings,slices,puddles])for(const o of L)o.on=false;falls.length=0;slowed.clear();Z.boss=null;draw()}
bus.on('ko',e=>{const z=e.v;if(!boss(z)||!Z.on)return;z.boss.share=0;z.stats.taken=1;z.yaw=wrapPi(z.yaw);falls.push({z,t:0});say(z,'cry');
 const T=Z.parts?.tickets,D=Z.parts?.drops;for(const a of team())if(T?.give)T.give(a,BOSS.TICKETS,'boss',z.pos);else{a.tickets=(a.tickets||0)+BOSS.TICKETS;stat(a).tickets+=BOSS.TICKETS;bus.emit('z:tickets',{a,n:BOSS.TICKETS,why:'boss',pos:z.pos.clone()})}
 try{D?.drop?.(null,T2.set(z.pos.x+Math.sin(z.yaw)*1.6,z.pos.y,z.pos.z+Math.cos(z.yaw)*1.6).clone())}catch(x){console.error('boss drop',x)}});
bus.on('z:start',()=>{const was=G.pre;reset();makeArt();G.pre=dt=>{was?.(dt);if(Z.on&&G.phase==='play')tick(dt)}});
bus.on('menu',()=>reset());
/** One mesh from many, colours in the corners: a slice, a splat or a ring costs one draw call for all of them. */
async function makeArt(){if(!G.scene||art?.scene===G.scene)return;const k=await import('../../../kit.js'),{mergeGeometries}=await import('../../../../vendor/addons/BufferGeometryUtils.js'),T=k.THREE,root=new T.Group();
 const melt=(g,n,o={})=>{g.updateMatrixWorld(true);const L=[];g.traverse(m=>{if(!m.isMesh)return;let q=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();for(const a of Object.keys(q.attributes))if(a!=='position'&&a!=='normal')q.deleteAttribute(a);q.applyMatrix4(m.matrixWorld);const c=m.material.color,N=q.attributes.position.count,A=new Float32Array(N*3);for(let i=0;i<N;i++){A[i*3]=c.r;A[i*3+1]=c.g;A[i*3+2]=c.b}q.setAttribute('color',new T.BufferAttribute(A,3));L.push(q)});
  const I=new T.InstancedMesh(mergeGeometries(L,false),new T.MeshStandardMaterial({vertexColors:true,roughness:.45,...o}),n);I.count=0;I.frustumCulled=false;I.castShadow=false;I.receiveShadow=true;root.add(I);return I};
 art={scene:G.scene,slice:melt(sliceModel(k),8),puddle:melt(puddleModel(k),10),ring:melt(ringModel(k),8,{transparent:true,opacity:.85,emissive:0xffe2b0,emissiveIntensity:.5,depthWrite:false})};art.slice.castShadow=true;G.scene.add(root)}
const M=new Matrix4(),Q=new Quaternion(),E=new Euler(),SC=new Vector3();
const put=(I,n,p,x,y,z,s,sy=s)=>{Q.setFromEuler(E.set(x,y,z));M.compose(p,Q,SC.set(s,sy,s));I.setMatrixAt(n,M)};
function draw(){if(!art)return;let n=0;for(const o of slices)if(o.on)put(art.slice,n++,o.pos,o.age*o.spin,o.age*3,0,1);art.slice.count=n;if(n)art.slice.instanceMatrix.needsUpdate=true;
 n=0;for(const p of puddles)if(p.on){const s=Math.min(1,easeOutBack(Math.min(1,p.age/.25)))*smooth((BOSS.CAKE.life-p.age)/1.2)||.01;put(art.puddle,n++,T1.copy(p.pos).setY(p.pos.y+.01),0,p.turn,0,s*BOSS.CAKE.puddle/1.5)}art.puddle.count=n;if(n)art.puddle.instanceMatrix.needsUpdate=true;
 n=0;for(const o of rings)if(o.on){const u=o.r/o.max;put(art.ring,n++,T1.copy(o.pos).setY(o.pos.y+.05),0,o.age*2,0,o.r,(1.15-u)*1.3)}art.ring.count=n;if(n)art.ring.instanceMatrix.needsUpdate=true}
export function sliceModel(k){const g=k.group(),w=(y,h,m,r=.42)=>{const s=new k.THREE.Shape();s.moveTo(0,0);s.lineTo(r,-.2);s.quadraticCurveTo(r+.08,0,r,.2);s.closePath();const e=k.mesh(k.extrude(s,h,.02,2),m,-.22,y,0,-Math.PI/2);g.add(e)};w(-.12,.12,k.matte(0xe0a860));w(-.03,.03,k.matte(k.C.cream));w(.07,.12,k.matte(0xe0a860));w(.17,.05,k.plastic(0xff8fbf),.44);g.add(k.mesh(k.ball(.09,14),k.plastic(k.C.red),.06,.27,0),k.mesh(k.ball(.07,12),k.matte(k.C.cream),.16,.2,.1),k.mesh(k.ball(.07,12),k.matte(k.C.cream),.16,.2,-.1));return g}
export function puddleModel(k){const g=k.group(),pink=k.plastic(0xff8fbf),cream=k.matte(k.C.cream),sp=k.matte(0xd99f58);const s=new k.THREE.Shape();for(let i=0;i<=40;i++){const a=i/40*Math.PI*2,r=1.18+.2*Math.sin(a*5+.6)+.12*Math.sin(a*8+2);s[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}g.add(k.mesh(k.extrude(s,.03,.05,3),pink,0,.01,0,-Math.PI/2));
 for(const[x,z,r,m]of[[.3,.2,.34,cream],[-.45,-.25,.26,cream],[-.1,.55,.2,sp],[.55,-.4,.17,sp],[-.6,.4,.13,sp],[1.45,.5,.13,pink],[-1.4,-.75,.16,pink],[.1,-1.5,.12,pink]])g.add(k.mesh(k.ball(r,14),m,x,.05,z,0,0,0,[1,m===sp?.7:.4,1]));g.add(k.mesh(k.ball(.13,12),k.plastic(k.C.red),.3,.2,.2));return g}
export function ringModel(k){const g=k.group();g.add(k.mesh(k.torus(1,.05,56),k.matte(0xfff1d6),0,.02,0,Math.PI/2,0,0,[1,1,2.6]));for(let i=0;i<14;i++){const a=i/14*Math.PI*2;g.add(k.mesh(k.ball(.09,8),k.matte(0xe8d6b8),Math.cos(a)*1.02,.06,Math.sin(a)*1.02,0,0,0,[1,1.3,1]))}return g}

// ---------------------------------------------------------------- the toy. Feet at 0, facing -Z. Joints (x,y,z) and what they hang on
const J={body:[0,1,0],head:[0,1.42,-.02,'body'],jaw:[0,.3,-.3,'head'],armL:[-.72,1.12,0,'body'],armR:[.72,1.12,0,'body'],legL:[-.36,1.02,0],legR:[.36,1.02,0],flame0:[-.3,1.86,-.22,'head'],flame1:[.3,1.83,-.24,'head'],flame2:[-.24,1.84,.26,'head'],flame3:[.26,1.8,.24,'head'],gift:[0,0,2.8],rib0:[.8,1.2,.6],rib1:[0,1.75,2.8]};
const HAND=new Vector3(0,-1.22,-.04),HALF=1.42,KNOT=1.72;
const col={skin:0xa7c68c,dark:0x86a870,shirt:0x4f9fe6,cream:0xfff1d6,navy:0x2b3c66,red:0xe2463b,gold:0xffc53a,pink:0xff8fbf,sponge:0xe0a55c,hair:0xd9772f,seam:0x3a2e35};
/** Bend a shape by hand: f(v) moves every corner, then the light is worked out again. */
const mould=(g,f)=>{const p=g.attributes.position,v=new Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);f(v);p.setXYZ(i,v.x,v.y,v.z)}g.computeVertexNormals();return g};
const TORSO=[[.02,-.3],[.5,-.24],[.72,-.02],[.8,.22],[.78,.46],[.69,.7],[.58,.92],[.5,1.1],[.42,1.24],[.3,1.36],[.02,1.4]];
const wide=y=>{for(let i=1;i<TORSO.length;i++)if(y<=TORSO[i][1]){const a=TORSO[i-1],b=TORSO[i];return lerp(a[0],b[0],smooth((y-a[1])/(b[1]-a[1]))*.5+(y-a[1])/(b[1]-a[1])*.5)}return .02};
const belly=v=>{if(v.z<0)v.z*=1+.2*Math.exp(-(((v.y-.22)/.42)**2));v.z*=.92};
/** A piece of the shirt from y0 to y1, `out` thicker, over an angle (0 = all round). */
function band(k,y0,y1,out,from=0,ang=Math.PI*2,n=30){const p=[],m=y1-y0>.3?6:2;p.push(new k.THREE.Vector2(Math.max(.01,wide(y0)+out-.05),y0));for(let i=0;i<=m;i++){const y=lerp(y0,y1,i/m);p.push(new k.THREE.Vector2(wide(y)+out,y))}p.push(new k.THREE.Vector2(Math.max(.01,wide(y1)+out-.05),y1));return mould(new k.THREE.LatheGeometry(p,n,from,ang),belly)}
/** A point on the shirt: height, angle from the front (+ = his right, seen from him), how far out. */
const onBelly=(y,a,out=0)=>{const v=new Vector3(Math.sin(a)*(wide(y)+out),y,-Math.cos(a)*(wide(y)+out));belly(v);return v};
/** The kit with fewer corners: he is drawn in up to six views and once more for the shadows. */
const lite=k=>({...k,ball:(r,n=24)=>k.ball(r,Math.max(6,Math.round(n*(n>30?.72:n>15?.58:.5)))),torus:(R,r,n=20)=>new k.THREE.TorusGeometry(R,r,6,Math.max(8,Math.round(n*.65))),cap:(r,l,n=8)=>new k.THREE.CapsuleGeometry(r,l,2,Math.max(5,Math.round(n*.7))),rbox:(w,h,d,r)=>k.rbox(w,h,d,r,1),
 tube:(p,r,n=20)=>new k.THREE.TubeGeometry(new k.THREE.CatmullRomCurve3(p.map(q=>new k.THREE.Vector3(...q))),Math.round(n*.6),r,6),extrude:(p,d,b)=>k.extrude(p,d,b,1),lathe:(p,n=24)=>k.lathe(p,Math.round(n*.75))});
function build(kit){const k=lite(kit),c=col,m=k.mesh,root=k.group(),P={},skin=k.matte(c.skin),dark=k.matte(c.dark),shirt=k.matte(c.shirt),cream=k.matte(c.cream),navy=k.matte(c.navy),red=k.plastic(c.red),gold=k.plastic(c.gold),pink=k.plastic(c.pink),sponge=k.matte(c.sponge),hair=k.matte(c.hair),seam=k.matte(c.seam),white=k.matte(0xfafafa);
 for(const n in J){const j=J[n],g=P[n]=k.group();g.position.set(j[0],j[1],j[2]);if(j[3]){g.userData.on=j[3];P[j[3]].add(g)}else root.add(g)}
 const add=(n,...o)=>P[n].add(...o),at=(v,geo,mt,...r)=>m(geo,mt,v.x,v.y,v.z,...r);
 // body: striped shirt, short trousers, braces, bib with a cake stain, a burst seam with stuffing
 const B=.17;for(let i=0;i<7;i++)add('body',m(band(k,.14+i*B,.14+(i+1)*B+.004,i%2?.012:0),i%2?cream:shirt));add('body',m(band(k,-.3,.17,.03),navy),m(band(k,.12,.22,.05),k.matte(0x1f2c4c)));
 for(const s of[-1,1]){const L=[];for(const[y,a]of[[.2,.62],[.55,.6],[.9,.62],[1.17,.75]]){const v=onBelly(y,a*s,.035);L.push([v.x,v.y,v.z])}L.push([s*.36,1.3,0]);for(const[y,a]of[[1.1,2.5],[.7,2.62],[.25,2.7]]){const v=onBelly(y,a*s,.035);L.push([v.x,v.y,v.z])}add('body',m(k.tube(L,.055,34),red));const b=onBelly(.24,.62*s,.075);add('body',at(b,k.ball(.085,14),gold,0,0,0,[1,1,.5]))}
 add('body',m(band(k,.52,1.3,.05,Math.PI-.62,1.24,16),cream));for(let i=0;i<9;i++){const v=onBelly(.5+.03*Math.cos(i/8*Math.PI*2),-.6+i*.15,.055);add('body',at(v,k.ball(.075,10),pink,0,0,0,[1,1,.55]))}for(const s of[-1,1])for(let i=0;i<5;i++)add('body',at(onBelly(.62+i*.15,s*.63,.055),k.ball(.065,10),pink,0,0,0,[1,1,.55]));
 {const v=onBelly(.9,.12,.075);add('body',at(v,k.extrude(k.star(.2,.095),.03,.02,2),gold,.28,0,.2));for(const[y,a,r]of[[.72,-.3,.13],[.64,-.17,.08],[.8,-.42,.07],[.56,-.3,.05]])add('body',at(onBelly(y,a,.06),k.ball(r,12),k.plastic(0x7a4630),0,a,0,[1,1.15,.35]))}
 for(let i=0;i<13;i++){const a=i/13*Math.PI*2;add('body',m(k.ball(.12,10),cream,Math.sin(a)*.4,1.33+.03*Math.cos(a*3),Math.cos(a)*.36,0,0,0,[1,.55,1]))}
 for(let i=0;i<5;i++){const v=onBelly(.36+i*.1,1.12+.07*Math.sin(i*2),0);add('body',at(v,k.ball(.095-.012*Math.abs(i-2),9),white,i,i*2,0,[1.1,.8,1]));const q=onBelly(.33+i*.11,1.12,.045);add('body',at(q,k.cap(.016,.2,6),seam,0,-1.12,1.57+.25*(i%2?1:-1)))}
 // head: one tall soft shape with fat cheeks, ears, small eyes that glow, sulky brows, a ball nose, a gap in the teeth
 add('head',m(mould(k.ball(.72,40),v=>{const y=v.y/.72;v.x*=1+.17*Math.exp(-(((y+.35)/.42)**2));v.z*=v.z<0?1+.1*Math.exp(-(((y+.4)/.35)**2)):.96;if(v.y>0)v.y*=1.08}),skin,0,.6,0));
 for(const s of[-1,1]){add('head',m(k.ball(.17,16),skin,s*.76,.62,.04,0,0,0,[.55,1,.85]),m(k.ball(.1,12),dark,s*.82,.62,-.02,0,0,0,[.5,1,.8]));const big=s<0?1.2:1;
  add('head',m(k.ball(.15*big,18),dark,s*.27,.72,-.6,0,-s*.35,0,[1,1.05,.5]),m(k.ball(.112*big,18),k.glow(0xffb31a,1.7),s*.27,.72,-.645,0,-s*.35,0,[1,1.1,.55]),m(k.ball(.045*big,10),k.matte(0x241a16),s*.25,.715,-.708-.012*big,0,0,0,[1,1.25,.5]));
  add('head',m(k.cap(.05,.24,10),hair,s*.28,.93+(s<0?.02:0),-.63,.2,0,1.57+s*.42),m(k.ball(.16,14),k.matte(0xc98f7d),s*.5,.42,-.53,0,-s*.7,0,[1,.75,.35]));
  for(const[x,y,z,r]of[[.7,.86,.12,.15],[.74,.72,.26,.16],[.66,.62,.36,.14],[.6,.95,-.1,.11]])add('head',m(k.torus(r*.62,r*.42,12),hair,s*x,y,z,.4,s*1.2,y*3));}
 add('head',m(mould(k.ball(.75,28),v=>{v.y*=1.05;if(v.z<.05){v.z=.05+v.z*.05;v.x*=.985}if(v.y<-.18)v.multiplyScalar(.9)}),hair,0,.66,0));
 for(let r=0;r<3;r++)for(let i=0;i<7-r;i++){const a=(i-(6-r)/2)*(.42),y=.9-r*.2,R=.735-r*.02;add('head',m(k.ball(.15,10),hair,Math.sin(a)*R,y+.04*Math.sin(i*2.3+r),Math.cos(a)*R*.98,i,a,r,[1.05,.85,.8]))}
 add('head',m(k.ball(.105,16),k.matte(0xc5a07e),0,.56,-.745),m(k.ball(.3,20),k.matte(0x4a1420),0,.3,-.58,0,0,0,[1.05,.5,.5]));for(const[x,w,h]of[[-.13,.12,.13],[.01,.1,.1],[.2,.12,.12]])add('head',m(k.rbox(w,h,.07,.03,2),cream,x,.385,-.735+Math.abs(x)*.12,.12,-x*.8,x*.5));
 for(let i=0;i<4;i++)add('head',m(k.cap(.014,.11,6),seam,.42+i*.05,.92-i*.09,-.53+i*.02,0,-.6,.9));add('head',m(k.cap(.013,.36,6),seam,.5,.79,-.53,0,-.6,.5));
 add('jaw',m(mould(k.ball(.36,20),v=>{if(v.y>0)v.y*=.25;v.z*=.8}),skin,0,-.03,-.24),m(k.ball(.2,14),k.matte(0xd8657a),0,.05,-.3,0,0,0,[1,.35,1]),m(k.rbox(.1,.12,.06,.03,2),cream,-.1,.09,-.47,-.1),m(k.rbox(.11,.1,.06,.03,2),cream,.1,.08,-.47,-.1,0,.1));
 // the paper crown, one point bent
 add('head',m(k.lathe([[.68,1],[.735,1],[.745,1.22],[.69,1.22],[.68,1]],40),gold),m(k.torus(.735,.028,40),red,0,1.02,0,1.57));for(let i=0;i<10;i++){const a=i/10*Math.PI*2+.31,b=i===6?.9:0;add('head',m(k.extrude([[-.2,0],[.2,0],[.03,.3],[-.03,.3]],.03,.012,2),gold,Math.sin(a)*.715,1.2,Math.cos(a)*.715,b,a,0),m(k.ball(.05,10),i%2?red:shirt,Math.sin(a)*(.735+b*.2),1.52-b*.2,Math.cos(a)*(.735+b*.2)),m(k.ball(.045,10),i%2?shirt:red,Math.sin(a)*.75,1.12,Math.cos(a)*.75,0,a,0,[1,1,.4]))}
 // the cake, sat on: two layers, a slice already gone, icing that runs down, cherries, four striped candles
 {const q=k.group();q.position.set(0,1.12,0);q.rotation.set(.03,0,-.07);const gap=.72,s0=-1.25+gap/2,L=(p,mt)=>q.add(m(new k.THREE.LatheGeometry(p.map(a=>new k.THREE.Vector2(...a)),28,s0,Math.PI*2-gap),mt));
  L([[.01,0],[.58,0],[.61,.04],[.61,.17],[.58,.2],[.01,.2]],sponge);L([[.01,.2],[.6,.2],[.62,.225],[.6,.26],[.01,.26]],cream);L([[.01,.26],[.57,.26],[.6,.3],[.6,.4],[.58,.44],[.01,.44]],sponge);L([[.01,.44],[.6,.42],[.635,.46],[.6,.53],[.5,.56],[.01,.56]],pink);
  for(const e of[s0,s0-gap]){const f=k.group();f.rotation.y=e-Math.PI/2;f.add(m(k.rbox(.6,.43,.02,.008,2),sponge,.3,.225,0),m(k.rbox(.6,.06,.03,.01,2),cream,.3,.23,0),m(k.rbox(.61,.09,.03,.01,2),pink,.3,.5,0));q.add(f)}
  for(let i=0;i<15;i++){const a=s0+(i+.5)/15*(Math.PI*2-gap),h=.1+.16*((i*7%5)/4);q.add(m(k.cap(.055,h,8),pink,Math.sin(a)*.615,.46-h/2,Math.cos(a)*.615));if(i%2)q.add(m(k.ball(.095,12),cream,Math.sin(a)*.49,.59,Math.cos(a)*.49,0,0,0,[1,.8,1]))}
  for(const[x,z]of[[0,0],[-.05,.42],[.42,0]])q.add(m(k.ball(.085,14),red,x,.63,z),m(k.tube([[x,.69,z],[x+.03,.77,z],[x+.09,.82,z]],.012,8),seam));
  for(let i=0;i<4;i++){const j=J['flame'+i],x=j[0],z=j[2],h=j[1]-1.12-.56;for(let n=0;n<4;n++)q.add(m(k.cyl(.047,.047,h/4+.002,12),n%2?[shirt,red,gold,shirt][i]:white,x,.56+h/4*(n+.5),z));q.add(m(k.cyl(.01,.01,.07,6),seam,x,.56+h+.02,z))}
  q.add(m(k.ball(.13,12),pink,-.5,-.02,-.45,0,0,0,[1,1.5,.6]));add('head',q);add('head',m(k.tube([[-.5,1.08,-.5],[-.52,.95,-.54],[-.49,.86,-.57]],.05,10),pink),m(k.ball(.065,10),pink,-.49,.85,-.575))}
 for(let i=0;i<4;i++)add('flame'+i,m(k.lathe([[.001,0],[.06,.05],[.072,.11],[.045,.2],[.001,.32]],14),k.glow(0xff9a1f,2.6),0,.03,0),m(k.lathe([[.001,0],[.035,.03],[.04,.08],[.001,.17]],10),k.glow(0xfff0a8,3),0,.04,-.04));
 // arms: puffy sleeves, one lilac forearm sewn on, fat hands; the right one has the ribbon wound round it
 for(const s of[-1,1]){const n=s<0?'armL':'armR',fore=s<0?k.matte(0xb7a3c9):skin;add(n,m(k.ball(.29,20),shirt,0,-.07,0,0,0,s*.25,[1,.95,1]),m(k.torus(.2,.05,20),cream,s*.02,-.29,0,1.57),m(k.lathe([[.01,-.72],[.15,-.68],[.165,-.5],[.155,-.3],[.01,-.24]],18),skin),m(k.lathe([[.01,-1.12],[.14,-1.08],[.2,-.92],[.2,-.76],[.16,-.62],[.01,-.6]],18),fore));
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2;add(n,m(k.cap(.013,.09,5),seam,Math.sin(a)*.178,-.655,Math.cos(a)*.178,0,a,.2))}
  add(n,m(k.ball(.2,18),fore,0,-1.22,-.02,0,0,0,[.85,1,1]));for(const[x,z,l]of[[-.09,-.12,.15],[0,-.15,.17],[.09,-.12,.15]])add(n,m(k.cap(.068,l,10),fore,x,-1.38,z,.35));add(n,m(k.cap(.065,.12,10),fore,-s*.17,-1.24,-.1,.5,0,-s*.7));
  if(s>0)for(let i=0;i<3;i++)add(n,m(k.torus(.19,.035,18),gold,0,-1.15-i*.06,-.02,1.5+i*.12,.1*i));else add(n,m(k.ball(.12,12),pink,-.05,-1.36,-.2,0,0,0,[1,.8,.7]),m(k.ball(.07,10),cream,.07,-1.44,-.16),m(k.ball(.06,10),pink,.02,-1.1,-.17,0,0,0,[1,1,.5]))}
 // legs: wide trouser legs, a plaster on the knee, one red shoe with a buckle, one sock with a hole and the toes looking out
 for(const s of[-1,1]){const n=s<0?'legL':'legR';add(n,m(k.lathe([[.01,-.36],[.33,-.36],[.35,-.32],[.33,-.1],[.3,.1],[.01,.14]],22),navy),m(k.torus(.335,.035,22),k.matte(0x1f2c4c),0,-.33,0,1.57),m(k.lathe([[.01,-.86],[.17,-.84],[.19,-.7],[.2,-.5],[.19,-.3],[.01,-.28]],18),skin),m(k.ball(.12,12),dark,0,-.5,-.12,0,0,0,[1,.8,.6]))}
 add('legL',m(k.rbox(.24,.075,.03,.012,2),k.matte(0xf0c9a0),0,-.5,-.205,.05,0,.7),m(k.rbox(.24,.075,.035,.012,2),k.matte(0xf0c9a0),0,-.5,-.207,.05,0,-.7),m(k.cyl(.19,.185,.12,18),white,0,-.76,0),m(mould(k.ball(.27,24),v=>{v.z*=1.45;if(v.y<0)v.y*=.55;v.y*=.85;if(v.z<0)v.x*=1.12}),red,0,-.83,-.13),m(k.extrude(oval(k,.29,.42),.07,.025,2),cream,0,-.965,-.13,1.57),m(k.rbox(.5,.09,.12,.03,2),red,0,-.71,-.12,.25),m(k.rbox(.13,.13,.05,.02,2),gold,-.14,-.665,-.2,-.5));
 add('legR',...[0,1,2,3].map(i=>m(k.torus(.185+.012*(i%2),.055,18),i%2?red:cream,0,-.66-i*.065,0,1.57+.06*(i%2?1:-1))),m(mould(k.ball(.235,22),v=>{v.z*=1.4;if(v.y<0)v.y*=.65}),cream,0,-.86,-.12),m(k.ball(.15,14),red,0,-.88,.1,0,0,0,[1.05,.9,.9]));for(const[x,r]of[[-.13,.095],[0,.075],[.1,.07],[.17,.06]])add('legR',m(k.ball(r,12),skin,x,-.9,-.42+Math.abs(x+.05)*.35,0,0,0,[1,1,1.2]));
 // the present: spotted paper, wide ribbon, a huge bow, and something that looks out of the torn side
 add('gift',m(k.rbox(1.34,1.2,1.34,.09,3),red,0,.62,0),m(k.rbox(1.46,.3,1.46,.08,3),red,0,1.24,0),m(k.rbox(1.5,.32,.3,.03,2),gold,0,1.245,0),m(k.rbox(.3,.32,1.5,.03,2),gold,0,1.245,0),m(k.rbox(1.38,1.12,.28,.03,2),gold,0,.6,0),m(k.rbox(.28,1.12,1.38,.03,2),gold,0,.6,0));
 for(const s of[-1,1])for(const[u,y]of[[-.45,.3],[-.4,.85],[.42,.28],[.46,.82],[-.25,.58]]){add('gift',m(k.cyl(.085,.085,.03,14),cream,u,y,s*.675,1.57));if(s<0||u<0)add('gift',m(k.cyl(.085,.085,.03,14),cream,s*.675,y,u,0,0,1.57))}
 for(let i=0;i<2;i++)for(const s of[-1,1]){const a=i*1.57+.5;add('gift',m(k.torus(.23,.085,18),gold,Math.cos(a)*s*.27,1.56,-Math.sin(a)*s*.27,0,a,s*.35,[1.25,.85,1.5]))}add('gift',m(k.ball(.15,14),gold,0,1.56,0));for(const s of[-1,1])add('gift',m(k.rbox(.16,.5,.04,.015,2),gold,s*.3,1.43,-.52,1.2,s*.5,0));
 {const h=k.matte(0x1d1016);add('gift',m(k.ball(.3,14),h,.6,.55,.42,0,0,0,[.35,.9,.75]));for(let i=0;i<9;i++){const a=i/9*Math.PI*2;add('gift',m(k.cone(.075,.2,5),i%3?red:cream,.7,.55+Math.cos(a)*.27,.42+Math.sin(a)*.22,a,0,-.5))}for(const z of[.35,.5])add('gift',m(k.ball(.055,10),k.glow(0xffb31a,2),.71,.6,z,0,0,0,[.5,1.1,1]));add('gift',m(k.ball(.1,10),white,.74,.33,.3),m(k.ball(.08,10),white,.74,.31,.45))}
 for(const n of['rib0','rib1'])add(n,m(k.rbox(.15,HALF+.08,.035,.015,2),gold,0,-HALF/2,0),m(k.rbox(.05,HALF+.08,.045,.015,2),cream,0,-HALF/2,0));
 return{root,parts:P}}
const oval=(k,a,b)=>{const s=new k.THREE.Shape();s.absellipse(0,0,a,b,0,Math.PI*2);return s};

// ---------------------------------------------------------------- the pose. Everything is set here and nothing kept from the plain walk
const mB=new Matrix4(),mA=new Matrix4(),e1=new Euler(),q1=new Quaternion(),q2=new Quaternion(),H=new Vector3(),K=new Vector3(),MID=new Vector3(),DOWN=new Vector3(0,-1,0),ONE=new Vector3(1,1,1),D1=new Vector3(),SH=new Vector3(),GO=new Vector3();
const set=(o,x,y,z)=>{o.x=x;o.y=y;o.z=z};
/** Turn a hanging part (it points down) towards a direction. */
function point(r,d,twist=0){q1.setFromUnitVectors(DOWN,D1.copy(d).normalize());if(twist)q1.multiply(q2.setFromAxisAngle(DOWN,twist));e1.setFromQuaternion(q1);set(r,e1.x,e1.y,e1.z)}
/** Tip him over round his heels: a = angle about X (- = on his face), up = how far he lies off the floor. */
function tip(P,a,up){const c=Math.cos(a),s=Math.sin(a);for(const n of['body','legL','legR']){const j=J[n],q=P[n];q.p.y+=j[1]*c-j[2]*s-j[1]+up;q.p.z+=j[1]*s+j[2]*c-j[2];q.r.x+=a}}
function pose(P,s,z=s.z){const b=z?.bb;if(!b)return;const t=s.t??G.time,sin=Math.sin,W=b.step,run=b.act==='run',go=b.act==='walk'||run?1:0,A=run?.75:.42,sw=sin(W)*A*go,k=b.duck,u=b.t,fl=s.flinch||0;
 for(const n in P){set(P[n].p,0,0,0);set(P[n].r,0,0,0)}
 // walking: he rolls from foot to foot, the head comes a little late; ducking bends him double
 const bob=Math.abs(sin(W))*go*(run?.14:.07);P.legL.r.x=sw;P.legR.r.x=-sw;P.legL.r.z=P.legR.r.z=sin(W)*.03;P.body.p.y=bob-.03+Math.sin(t*1.6)*.012-k*.5;P.body.r.x=-.05-k*1.02-(run?.24:0);P.body.r.z=sin(W)*.085*go;P.body.r.y=sin(W)*.12*go;
 P.head.r.x=.03+k*.62+sin(W*2-.8)*.04*go+(run?.12:0)+sin(t*.9)*.03+fl*.12;P.head.r.z=-sin(W-.6)*.09*go+sin(t*.7+1)*.04+fl*.06*sin(t*50);P.head.r.y=sin(t*.5)*.08;P.jaw.r.x=-.12-.06*sin(t*2.2)-(run?.35:0);P.legL.p.y=P.legR.p.y=bob*.5;P.legL.r.x+=k*.5*(sw>=0?1:-1)*go;P.legR.r.x-=k*.5*(sw>=0?1:-1)*go;
 P.armL.r.x=-sw*.9+.12+k*.6;P.armL.r.z=-.32-(run?.5:0);let aim=1;if(run){P.armL.r.x=1.5+sin(W)*.7;P.armL.r.z=-.35}
 if(z.alive)switch(b.act){
  case'enter':{const r=smooth((u-.95)/.25)*(1-smooth((u-2.2)/.4)),y=(easeOutBack(clamp(u/.9,0,1))-1)*4.5;for(const n of['body','legL','legR'])P[n].p.y+=y;P.head.r.x=.45*r;P.jaw.r.x=-.15-.75*r+.06*sin(t*40)*r;P.armL.r.z=-.35-1.9*r;P.armL.r.x=.2;P.body.r.x=.16*r-.05;P.body.r.z=.03*sin(t*34)*r;break}
  case'stamp':{const w=smooth(u/.5)*(1-smooth((u-.66)/.09)),d=smooth((u-.72)/.06)*(1-smooth((u-.95)/.5));P.legL.r.x=1.25*w;P.legL.p.y=.34*w;P.body.r.z=-.2*w;P.body.r.x=.14*w-.3*d;P.body.p.y-=.16*d;P.head.r.x=.2*w-.18*d;P.armL.r.z=-.4-1.7*w;P.armL.r.x=.2;P.jaw.r.x=-.12-.5*d;break}
  case'swing':{const S=BOSS.SWING,w=smooth(u/(S.warn*.8)),v=clamp((u-S.warn)/S.sweep,0,1),o=smooth((u-S.warn-S.sweep-.25)/.7),y=lerp(-1.05*w,1.25,v*v*(1.6-.6*v))*(1-o);P.body.r.y=y;P.head.r.y=-y*.55;P.body.r.x=-.06-.12*v*(1-o);P.body.r.z=(.12*w-.3*v)*(1-o);P.legL.r.x=(.25*w+.1*v)*(1-o);P.legR.r.x=(-.35*w)*(1-o);P.armL.r.z=-.4-1*w*(1-o);P.armL.r.x=(.6*w-1.3*v)*(1-o);P.jaw.r.x=-.12-.45*v*(1-o);P.head.r.z=.1*sin(t*30)*w*(1-v)*.3;break}
  case'throw':{const f=BOSS.CAKE.warn,w=smooth(u/(f*.7))*(1-smooth((u-f+.08)/.1)),d=smooth((u-f+.06)/.1)*(1-smooth((u-f-.15)/.4));P.armL.r.x=.2+2.75*w+1.05*d;P.armL.r.z=-.35*(1-w)+.12*w;P.body.r.x=.2*w-.34*d;P.body.r.y=.35*w-.35*d;P.head.r.x=.12*w-.12*d;P.legR.r.x=-.3*d;P.jaw.r.x=-.12-.35*d;break}
  case'hop':{const S=BOSS.HOP,w=smooth(u/S.warn)*(1-smooth((u-S.warn)/.1)),a=clamp((u-S.warn)/S.air,0,1),o=smooth((u-S.warn-S.air)/.08)*(1-smooth((u-S.warn-S.air-.1)/.5)),c=w+o;P.body.p.y-=.3*c;P.body.r.x=-.4*c+.1*sin(a*3.14);P.legL.r.x=.5*c+.6*sin(a*3.14);P.legR.r.x=-.5*c+.4*sin(a*3.14);P.legL.p.y=P.legR.p.y=-.1*c;P.armL.r.z=-.4-2.1*sin(a*3.14);P.armL.r.x=-.6*w;break}
  case'stagger':{const w=smooth(u/.12)*(1-smooth((u-.85)/.4));P.body.r.x=.3*w;P.head.r.x=.25*w;P.head.r.z=.16*sin(t*17)*w;P.head.r.y=.2*sin(t*11)*w;P.armL.r.x=2.7*w;P.armL.r.z=.35*w-.3*(1-w);P.jaw.r.x=-.12-.6*w;P.legR.r.x=-.3*w;P.legL.r.x=.2*w;break}
  case'tantrum':{const d=smooth(u/.45)*(1-smooth((u-3.7)/.55)),h=t*15;tip(P,1.5*d,.74*d);P.legL.r.x+=(.75+.6*sin(h))*d;P.legR.r.x+=(.75-.6*sin(h))*d;P.head.r.x=.3*d;P.head.r.y=.45*sin(h*.5)*d;P.armL.r.z=-1.5*d;P.armL.r.x=.5*sin(h*.5)*d;P.jaw.r.x=-.12-.8*d;P.body.r.z+=.06*sin(h)*d;aim=1-d*.4;break}
  case'tired':{const w=smooth(u/.3)*(1-smooth((u-1.6)/.4)),p=sin(t*8);P.body.r.x=-.5*w+.05*p*w;P.head.r.x=.2*w+.08*p*w;P.armL.r.x=.55*w;P.armL.r.z=-.12;P.legL.r.x=.2*w;P.legR.r.x=-.2*w;P.jaw.r.x=-.4*w-.12*p*w;P.legL.r.z=-.12*w;P.legR.r.z=.12*w;break}}
 else{// he falls like a tree: sways, thinks about it, goes down on his face in one piece, bounces once
  const d=s.dead>=0?s.dead:9,w=1-smooth((d-.35)/.5),f=clamp((d-.45)/(FALL-.45),0,1),a=f*f*f,b2=d>FALL?Math.abs(sin((d-FALL)*13))*.09*Math.exp(-(d-FALL)*6):0;P.legL.r.x=P.legR.r.x=0;P.body.r.x=.12*sin(d*9)*w;P.body.r.z=.1*sin(d*7)*w;P.body.r.y=0;P.head.r.x=.25*w-.1*a;P.head.r.z=.12*sin(d*12)*w;P.armL.r.x=2.6*a+1.2*sin(d*14)*w;P.armL.r.z=-.5-.4*a;P.jaw.r.x=-.6*w-.1;tip(P,-1.52*a,.8*a+b2);aim=1-a*.8}
 // candles: sway, and sink into the cake when they are out
 for(let i=0;i<4;i++){const q=P['flame'+i],on=z.alive&&i<b.candles&&k>=0;if(on){set(q.r,sin(t*9+i*2)*.16+(run?.5:.12*go),0,sin(t*7+i)*.16);if('s'in q)q.s=.92+.16*sin(t*19+i*3)}else{q.p.y=-.55;if('s'in q)q.s=.01}}
 // the present stands where it really is; the right arm and the ribbon reach for it
 const cy=Math.cos(z.yaw),sy=sin(z.yaw),dx=b.gift.x-z.pos.x,dz=b.gift.z-z.pos.z;GO.set(dx*cy-dz*sy,b.gift.y-z.pos.y,dx*sy+dz*cy);const g=J.gift;set(P.gift.p,GO.x-g[0],GO.y-g[1],GO.z-g[2]);P.gift.r.y=wrapPi(b.giftYaw-z.yaw);P.gift.r.x=b.act==='swing'?.25*sin(clamp((u-BOSS.SWING.warn)/BOSS.SWING.sweep,0,1)*3.14):0;K.set(GO.x,GO.y+KNOT,GO.z);
 const jb=J.body,ja=J.armR,B=P.body;mB.compose(SH.set(jb[0]+B.p.x,jb[1]+B.p.y,jb[2]+B.p.z),q1.setFromEuler(e1.set(B.r.x,B.r.y,B.r.z)),ONE);SH.set(ja[0],ja[1],ja[2]).applyMatrix4(mB);D1.copy(K).sub(SH);D1.y=Math.min(D1.y,D1.length()*(b.act==='swing'?.1:-.35));D1.applyQuaternion(q1.invert());D1.x=Math.max(D1.x,.1);MID.copy(D1).normalize().lerp(DOWN,1-aim);point(P.armR.r,MID);
 mA.compose(SH.set(ja[0],ja[1],ja[2]),q1.setFromEuler(e1.set(P.armR.r.x,P.armR.r.y,P.armR.r.z)),ONE);H.copy(HAND).applyMatrix4(mA).applyMatrix4(mB);
 const d=Math.min(H.distanceTo(K),HALF*2),sag=Math.sqrt(Math.max(0,HALF*HALF-d*d/4));MID.addVectors(H,K).multiplyScalar(.5);D1.copy(K).sub(H).normalize();SH.set(0,-1,0).addScaledVector(D1,D1.y).normalize();MID.addScaledVector(SH,sag);if(MID.y<.06)MID.y=.06;
 rope(P.rib0,J.rib0,H,MID);rope(P.rib1,J.rib1,K,MID)}
function rope(q,j,from,to){set(q.p,from.x-j[0],from.y-j[1],from.z-j[2]);point(q.r,SH.copy(to).sub(from))}
/** Where candle i burns, in the world (upright pose; good enough for smoke). */
function candleAt(z,i,out){const j=J['flame'+i],c=Math.cos(z.yaw),s=Math.sin(z.yaw);return out.set(z.pos.x+j[0]*c+j[2]*s,z.pos.y+J.body[1]+J.head[1]+j[1],z.pos.z-j[0]*s+j[2]*c)}

/** For looking at him: model(k,'row') = six moments side by side, model(k,'swing:1.0') = one, model(k,'bits') = slice, splat and ring. */
export function model(k,arg='row'){if(arg==='bits'){const g=k.group(sliceModel(k),puddleModel(k),ringModel(k));g.children[0].position.set(-2.4,.6,0);g.children[2].position.x=2.6;return g}
 const g=k.group(),L=arg==='row'?['walk:1','swing:.7','swing:1.05','throw:.55','stamp:.5','duck:1']:arg==='row2'?['enter:1.6','tantrum:1.5','run:1','tired:1','stagger:.5','dead:3']:[arg];
 L.forEach((x,i)=>{const[act,t]=x.split(':'),{root,parts}=build(k),z={kind:'boss',alive:act!=='dead',yaw:0,pos:new Vector3(),bb:{act:act==='duck'?'walk':act,t:+t,step:act==='run'?.9:1.2,duck:act==='duck'?1:0,candles:act==='tantrum'?2:act==='run'?2:act==='stagger'?1:4,gift:new Vector3(.5,0,2.9),giftYaw:.2}},P={};
  if(act==='swing'){const S=BOSS.SWING,b=z.bb;for(let q=0;q<+t;q+=1/60){b.t=q;pull(z,b,1/60)}b.t=+t}
  for(const n in parts)P[n]={r:{x:0,y:0,z:0},p:{x:0,y:0,z:0},s:1};pose(P,{z,t:3.1+i,seed:0,flinch:0,dead:z.alive?-1:+t});
  for(const n in parts){const j=J[n],p=P[n];parts[n].rotation.set(p.r.x,p.r.y,p.r.z);parts[n].position.set(j[0]+p.p.x,j[1]+p.p.y,j[2]+p.p.z);parts[n].scale.setScalar(p.s)}root.position.set((i%3)*6.5,0,(i/3|0)*8);g.add(root)});return g}

export default{id:'boss',name:NAME,hp:BOSS.HP,damage:1.25,tickets:1,speed:[BOSS.WALK,BOSS.RUN],height:4.2,radius:1,reach:3.6,swing:2,first:5,weight:()=>0,solo:true,looks:1,fall:'none',tough:true,crawl:false,build,pose,born,think};
