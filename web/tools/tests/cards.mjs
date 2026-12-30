// The card test bench without a browser: the game's own physics, movement, combat and card code in plain Node.
import {register} from 'module';register(new URL('./hook.mjs',import.meta.url).href);import fs from 'fs';
const ROOT='/home/user/slop-party/web';globalThis.self=globalThis;globalThis.window=globalThis;globalThis.addEventListener=()=>{};globalThis.localStorage??={getItem:()=>null,setItem(){}};globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}})}),style:{}}),addEventListener(){},documentElement:{style:{},dataset:{}}};globalThis.location={search:''};globalThis.matchMedia=()=>({matches:false});globalThis.requestAnimationFrame=()=>0;
const st=await import(ROOT+'/js/game/state.js'),ut=await import(ROOT+'/js/util.js'),wp=await import(ROOT+'/js/weapons/index.js');await wp.loadWeapons();self.G=st.G;self.bus=ut.bus;
self.M={phys:await import(ROOT+'/js/game/physics.js'),mov:await import(ROOT+'/js/game/movement.js'),fx:[]};G.level={pads:[],tick:[],killY:-50};G.match={draft:null};G.mode='rounds';G.phase='play';
for(let i=0;i<6;i++){const a=st.makeActor({isMe:i===0,name:'T'+i});a._m={};G.actors.push(a)}G.me=G.actors[0];
let errs=0;const ce=console.error;console.error=(...a)=>{errs++;if(errs<6)ce(...a)};
await(async()=>{
 const THREE=await import('three'),{G,M,bus}=self,V=THREE.Vector3;const C=await import(ROOT+'/js/game/combat.js'),S=await import(ROOT+'/js/game/stats.js'),mv=M.mov;
 const {mergeGeometries}=await import(ROOT+'/vendor/addons/BufferGeometryUtils.js').catch(()=>import('three/addons/utils/BufferGeometryUtils.js'));
 const bx=(w,h,d,x,y,z)=>{const b=new THREE.BoxGeometry(w,h,d).toNonIndexed();b.deleteAttribute('uv');b.translate(x,y,z);return b};
 const room=mergeGeometries([bx(300,2,300,0,-1,0),bx(2,14,300,21,7,0),bx(300,20,2,0,10,-61),bx(2,14,300,-41,7,0)]);   // floor; wall x=20; wall z=-60; wall x=-40
 G.world=new M.phys.World(room);G.level.pads=[];G.level.tick=[];
 const A=G.actors;for(const a of A){a.bot=null;a._m.brain=null}
 let ev=[];const keep=['hit','ko','heal','explode','bounce','impact','jump','slam','dash','block','reloaded','shield','walljump','shot','swing','frozen','reload','tracer'];for(const n of keep)bus.on(n,e=>ev.push([n,e,G.time]));
 const T=self.T={C,S,A,ev:n=>ev.filter(e=>e[0]===n).map(e=>e[1]),evt:n=>ev.filter(e=>e[0]===n),clear(){ev=[]},me:A[0],v:A[1],w:A[2],x:A[3],
  set(cards=[],gun='PlasmaRifle',o={}){G.mode='rounds';G.phase='play';G.draft=null;if(G.match)G.match.draft=null;C.clearProjectiles();A.forEach((a,i)=>{a.isMe=!!(i===0&&o.isMe);a.bot=null;a.cards=[];a.kos=0;a.streak=0;a.yaw=a.pitch=0;for(const k in a.intent)a.intent[k]=typeof a.intent[k]==='number'?(k==='slot'?-1:0):false;
    a.gun='PewPistol';a.slots=[];a.vel.set(0,0,0);a.pos.set(-30+i*3,0,40);a.alive=true;a.stats=null;a.eye=1.42;a.scale=1;a.maxHp=100;a.hp=100;Object.assign(a.status,{burn:0,burnDps:0,poison:0,poisonT:0,frost:0,frostT:0,tick:0,winds:0,bubble:0,bubbleT:0,empower:false});a._m.hand=null;a._m.picked=false;a._m.dead=-1;C.giveWeapon(a,i?'PewPistol':gun);a.slots=[a.weapon.def.id]});
   T.me.cards=[...cards];for(const a of A){S.resetLife(a);mv.resetMovement(a);a.onGround=true;a.protect=0;a.weapon.ammo=a.stats.mag;a.weapon.equip=1;a.shield.on=a.shield.echo=false;a.shield.cd=a.shield.t=a.shield.buf=0;a.shield.left=0;a.melee.t=-1;a.melee.buf=0;a.melee.cd=0;a.hurtT=-9;a.protT=-9;a.caughtT=-9;a.stagT=-9;a.stagger=0;a.knocked=0;a.fuel=a.stats.jetpack||0}
   ev=[];T.step(2);ev=[]},
  hp(a,h){a.maxHp=a.hp=h;},
  put(a,x,y,z,yaw=0){a.pos.set(x,y,z);a.vel.set(0,0,0);a.yaw=yaw;a.mv.px=NaN;a.onGround=y<.01},
  aim(a,b,y=.5){const e=a.pos.y+a.eye,dx=b.pos.x-a.pos.x,dz=b.pos.z-a.pos.z,dy=b.pos.y+b.height*y-e;a.yaw=Math.atan2(-dx,-dz);a.pitch=Math.atan2(dy,Math.hypot(dx,dz))},
  step(n=1,dt=1/60,cb){for(let i=0;i<n;i++){G.dt=dt;G.time+=dt;for(const a of A)if(a.alive)mv.stepMovement(a,dt);for(const a of A)if(a.alive)C.stepWeapon(a,dt);C.stepProjectiles(dt);if(self.withFx)for(const f of M.fx)f.update?.(dt);if(cb&&cb(i)===false)return i}return n},
  sum(v,k,f){return T.ev('hit').filter(h=>h.v===v&&(!k||h.kind===k)&&(!f||f(h))).reduce((s,h)=>s+h.dmg,0)}};
 // one aimed body shot at a very tough dummy d metres away
 T.shot=(cards,gun='PlasmaRifle',{d=8,wait=30,prep,ads=1,hp=1e5}={})=>{T.set(cards,gun);T.put(T.me,0,0,0);T.put(T.v,0,0,-d);T.hp(T.v,hp);T.me.ads=ads;T.me.intent.ads=!!ads;T.aim(T.me,T.v,.45);prep?.();ev=[];T.me.intent.fire=true;T.step(wait);return T.sum(T.v)};
 const FAST=1.35;                                                  // combat.js RUSH: faster than this no card makes a gun or an arm, the rest becomes damage
 const rep=(id,n)=>Array(n).fill(id),me=()=>T.me,r2=x=>typeof x==='number'?+x.toFixed(2):x;
 const run=(cards,{speed,sprint=true}={})=>{T.set(cards);T.put(me(),0,0,0);me().intent.z=1;me().intent.sprint=sprint;T.step(120);return Math.hypot(me().vel.x,me().vel.z)};
 const jumpH=(cards)=>{T.set(cards);T.put(me(),0,0,0);me().intent.jump=true;me().intent.jumpHeld=false;let top=0,t=0,vy=0;T.step(400,1/120,i=>{if(i===1)vy=me().vel.y;top=Math.max(top,me().pos.y);t=i/120;return i<5||!me().onGround});return{h:top,t,vy}};
 const rate=(cards,gun='AssaultRifle',s=2)=>{T.set(cards,gun);me().weapon.ammo=9999;me().intent.fireHeld=true;let n0=me().weapon.shots;T.step(s*60);return (me().weapon.shots-n0)/s};
 const guard=(cards,o={})=>{T.set(cards,o.gun);T.put(me(),0,0,0);o.prep?.();ev=[];me().intent.shield=true;T.step(o.n??1)};
 const knife=(cards,{d=1.5,back=false,gun,n=40,hp=1e5}={})=>{T.set(cards,gun);T.put(me(),0,0,0);T.put(T.v,0,0,-d,back?0:Math.PI);T.hp(T.v,hp);T.aim(me(),T.v,.6);ev=[];me().intent.melee=true;T.step(n);return T.sum(T.v)};
 const shoot=(from,to,dmg=20,kind)=>C.damage(to,dmg,{a:from,def:from.weapon.def,dir:new V().copy(to.pos).sub(from.pos).normalize(),kind});
 const ko=(a,v)=>{v.hp=1;v.status.winds=0;v.status.bubble=0;v.protect=0;C.damage(v,500,{a,def:a.weapon.def});};
 // every test returns one number (or several) for a hand of cards. want(n, base) = what the text promises.
 const X=(base,k)=>(n)=>base*k**n;
 const t=self.tests={
  BiggerMag:{f:c=>{T.set(c,'AssaultRifle');T.put(me(),0,0,0);me().intent.fireHeld=true;let n=0;T.step(3000,1/60,()=>{n=me().weapon.shots;return !T.ev('reload').length});return n},want:(n,b)=>[b,45,102][n===3?2:n],tol:.02},
  QuickHands:{f:c=>{T.set(c,'AssaultRifle');me().weapon.ammo=1;me().intent.reload=true;return T.step(900,1/60,()=>!T.ev('reloaded').length)/60},want:(n,b)=>b*.65**n},
  HollowPoints:{f:c=>T.shot(c),want:(n,b)=>b*1.35**n},
  FastFeet:{f:c=>run(c),want:(n,b)=>b*1.2**n},
  Beefy:{f:c=>{T.set(c);return me().hp},want:(n,b)=>b+40*n},
  SpringLegs:{f:c=>jumpH(c).vy,want:(n,b)=>b*1.18**n,extra:c=>'height '+r2(jumpH(c).h)},
  HotBarrel:{f:c=>rate(c),want:(n,b)=>b*Math.min(FAST,1.3**n),also:{power:[c=>rate(c)*T.shot(c),(n,b)=>b*1.3**n]},tol:.06},
  HighVelocity:{f:c=>{T.shot(c,'PlasmaRifle',{wait:1,d:45});return C.projectiles.filter(p=>p.alive)[0]?.vel.length()||0},want:(n,b)=>b*1.5**n,also:{dmg:[c=>T.shot(c),(n,b)=>b*1.2**n]}},
  Marksman:{f:c=>{T.set(c,'PlasmaRifle');T.put(me(),0,0,0);let s=0;for(let i=0;i<400;i++){T.clear();me().weapon.bloom=0;me().weapon.cool=0;me().weapon.ammo=9;C.clearProjectiles();me().intent.fire=true;T.step(1);const q=C.projectiles.find(p=>p.alive);if(q)s+=Math.acos(Math.min(1,-q.vel.z/q.vel.length()))*57.3}return s/400},want:(n,b)=>b*.4**n,tol:.15},
  Scavenger:{f:c=>{T.set(c);T.hp(me(),300);me().hp=10;ko(me(),T.v);return me().hp-10},want:n=>35*n},
  FeatherFall:{f:c=>{T.set(c);T.put(me(),0,60,0);T.step(60);return -me().vel.y},want:(n,b)=>b*Math.max(.25,.7**n),also:{jumpspeed:[c=>jumpH(c).vy,(n,b)=>b*1.1**n],airtime:[c=>jumpH(c).t,(n,b)=>b*[1,1.57,1,3.9][n]]},tol:.05},
  QuickGuard:{f:c=>{guard(c);let off=0,on2=0;T.step(900,1/60,i=>{me().intent.shield=true;if(!off&&!me().shield.on)off=i;if(off&&me().shield.on){on2=i;return false}});return (on2-off)/60},want:(n,b)=>b*.65**n},
  RedDotSight:{f:c=>{T.set(c,'PlasmaRifle');me().intent.ads=true;T.step(60);return C.spreadOf(me())},want:(n,b)=>b*.5**n,also:{zoom:[c=>{T.set(c,'PlasmaRifle');me().intent.ads=true;T.step(60);return 1/me().zoomFov},(n,b)=>b/.77**n]}},
  SlideBoost:{f:c=>{T.set(c);T.put(me(),0,0,0);me().intent.z=1;me().intent.sprint=true;T.step(90);me().intent.crouch=true;T.step(4);return Math.hypot(me().vel.x,me().vel.z)},want:(n,b)=>b*1.35**n,tol:.06,also:{dash:[c=>{T.set(c);T.put(me(),0,0,0);me().intent.dash=true;T.step(4);return Math.hypot(me().vel.x,me().vel.z)},(n,b)=>b*Math.min(2.5,1.35**n)]}},
  LongGuard:{f:c=>{guard(c);return T.step(900,1/60,()=>me().shield.on)/60},want:(n,b)=>Math.min(8,b*2**n),tol:.04},
  ReloadGuard:{f:c=>{guard(c,{prep:()=>me().weapon.ammo=2});return me().weapon.ammo},want:n=>n?30:2},
  BrassKnuckles:{f:c=>knife(c),want:(n,b)=>b*1.85**n},
  QuickJab:{f:c=>{T.set(c);T.step(240,1/60,()=>{me().intent.melee=true});return T.ev('swing').length/4},want:(n,b)=>b*Math.min(FAST,1.35**n),tol:.12,also:{dmg:[c=>knife(c),(n,b)=>b*1.48**n*1.35**(n-1)]}},
  LongArms:{f:c=>{let best=0;for(let d=1;d<9;d+=.1){T.set(c);T.put(me(),0,0,0);T.put(T.v,0,0,-d,Math.PI);T.hp(T.v,1e5);me().melee.buf=0;T.aim(me(),T.v,.6);const s={...me().stats};me().intent.melee=true;let hit=0;T.step(30,1/60,()=>{me().vel.set(0,0,0);me().pos.set(0,0,0)});if(T.sum(T.v))best=d}return best},want:(n,b)=>b+1.9*(1.45**n-1),tol:.1},
  WallRunner:{f:c=>{T.set(c);T.put(me(),19.2,2,40);me().vel.set(1,0,-14);me().onGround=false;me().intent.z=1;me().intent.sprint=true;me().yaw=-.25;let tw=0;T.step(700,1/60,()=>{if(me().wall.on)tw+=1/60;me().pos.y=Math.max(me().pos.y,1.5);if(me().pos.z<-40)me().pos.z+=60});return tw},want:(n,b)=>b*1.7**n,tol:.1,also:{speed:[c=>run(c),(n,b)=>b*1.1**n]}},
  HealingGuard:{f:c=>{guard(c,{prep:()=>{T.put(T.v,0,0,-6,Math.PI)}});T.hp(me(),300);me().hp=50;shoot(T.v,me());return me().hp-50},want:n=>25*n},
  ShockGuard:{f:c=>{guard(c,{prep:()=>T.put(T.v,0,0,-2.5,Math.PI)});T.hp(T.v,1e4);shoot(T.v,me());return T.sum(T.v)},want:(n)=>n?null:0},
  Bouncy:{f:c=>{T.set(c,'PlasmaRifle');T.put(me(),0,0,0);me().yaw=-Math.PI/2;me().intent.fire=true;T.step(300);return T.ev('bounce').length},want:n=>2*n,also:{hitscan:[c=>{T.set(c,'AssaultRifle');T.put(me(),0,0,0);me().yaw=-Math.PI/2;me().intent.fire=true;T.step(300);return T.ev('bounce').length},n=>2*n]}},
  Ricochet:{f:c=>{T.set(c,'PlasmaRifle');T.put(me(),0,0,0);me().yaw=-Math.PI/2;T.put(T.v,-6,0,0);T.hp(T.v,1e5);me().pitch=0;me().ads=1;me().intent.ads=true;me().stats.spread=0;const own=me();me().intent.fire=true;T.step(1);T.put(own,0,0,30);T.step(90);const h=T.ev('hit')[0];return h?h.dmg/own.stats.damage/(h.head?2:1):0},want:n=>n?1+.4*n:0},
  Buckshot:{f:c=>T.shot(c,'PumpShotgun',{d:4}),want:(n,b)=>b*1.35**n,tol:.1,also:{pellets:[c=>{T.shot(c,'PlasmaRifle',{wait:1});return C.projectiles.filter(p=>p.alive).length},n=>1+3*n]}},
  Vampire:{f:c=>{T.set(c);T.hp(me(),500);me().hp=50;T.hp(T.v,1000);shoot(me(),T.v,100);return me().hp-50},want:n=>25*n},
  DoubleJump:{f:c=>{T.set(c);T.put(me(),0,0,0);T.step(300,1/60,i=>{me().intent.jump=i%20===0;return i<5||!me().onGround});return T.ev('jump').length},want:(n,b)=>b+n},
  Regeneration:{f:c=>{T.set(c);T.hp(me(),500);me().hp=10;T.step(180);return (me().hp-10)/3},want:n=>6*n},
  ToxicRounds:{f:c=>{T.shot(c,'PlasmaRifle',{wait:220});return T.sum(T.v,'poison')},want:(n)=>20*.4*n,tol:.05},
  FrostRounds:{f:c=>{T.shot(c,'PlasmaRifle',{wait:6});T.v.intent.z=1;T.v.yaw=0;T.step(40);return Math.hypot(T.v.vel.x,T.v.vel.z)},want:(n,b)=>b*Math.max(.22,.65**n),tol:.05,also:{seconds:[c=>{T.shot(c,'PlasmaRifle',{wait:3});return T.step(300,1/60,()=>T.v.status.frost>0)/60},n=>n?2:0]}},
  BigBullets:{f:c=>{T.shot(c,'PlasmaRifle',{wait:1});const q=C.projectiles.find(p=>p.alive);return q?.radius/.065},want:n=>Math.min(6,2**n),also:{dmg:[c=>T.shot(c),(n,b)=>b*1.2**n],speed:[c=>{T.shot(c,'PlasmaRifle',{wait:1,d:45});return C.projectiles.find(p=>p.alive)?.vel.length()},(n,b)=>b*.85**n],hitscanSize:[c=>{T.shot(c,'AssaultRifle',{wait:1,d:30});return C.projectiles.find(p=>p.alive)?.radius/.03||0},n=>n?Math.min(6,2**n):0]}},
  DashMaster:{f:c=>{T.set(c);T.put(me(),0,0,0);T.step(420,1/60,()=>{me().intent.dash=true});const e=T.evt('dash');return e.length>1?e[1][2]-e[0][2]:99},want:(n,b)=>Math.max(.35,b*.5**n),tol:.05},
  GhostDash:{f:c=>{T.set(c);T.put(me(),0,0,0);T.put(T.v,0,0,-9,Math.PI);me().intent.dash=true;T.step(3);const h=me().hp;shoot(T.v,me(),30);return h-me().hp},want:n=>n?0:30,also:{dashcd:[c=>{T.set(c);T.put(me(),0,0,0);T.step(420,1/60,()=>{me().intent.dash=true});const e=T.evt('dash');return e[1][2]-e[0][2]},(n,b)=>b*.85**n]}},
  ThickSkin:{f:c=>{T.set(c);shoot(T.v,me(),50);return 100-me().hp},want:n=>50*.8**n},
  Thorns:{f:c=>{T.set(c);T.hp(me(),500);T.hp(T.v,500);shoot(T.v,me(),40);return 500-T.v.hp},want:n=>10*n},
  HeavyHitter:{f:c=>{T.shot(c,'PlasmaRifle',{wait:0});let mx=0;T.step(12,1/60,()=>{mx=Math.max(mx,Math.hypot(T.v.vel.x,T.v.vel.z))});return mx},want:(n,b)=>n?null:b,also:{dmg:[c=>T.shot(c),(n,b)=>b*1.2**n]}},
  PiercingRounds:{f:c=>{T.set(c,'PlasmaRifle');T.put(me(),0,0,0);A.slice(1).forEach((a,i)=>{T.put(a,0,0,-5-i*2);T.hp(a,1e4)});T.aim(me(),T.v,.55);me().pitch*=.6;me().stats.spread=0;me().intent.fire=true;T.step(40);return new Set(T.ev('hit').map(h=>h.v)).size},want:n=>1+n,also:{hitscan:[c=>{T.set(c,'AssaultRifle');T.put(me(),0,0,0);A.slice(1).forEach((a,i)=>{T.put(a,0,0,-5-i*2);T.hp(a,1e4)});T.aim(me(),T.v,.55);me().pitch*=.6;me().stats.spread=0;me().intent.fire=true;T.step(40);return new Set(T.ev('hit').map(h=>h.v)).size},n=>1+n]}},
  Adrenaline:{f:c=>{T.set(c);T.put(me(),0,0,0);me().hp=30;me().intent.z=1;me().intent.sprint=true;T.step(120);return Math.hypot(me().vel.x,me().vel.z)},want:(n,b)=>b*(1+.35*n),also:{rate:[c=>{T.set(c,'AssaultRifle');me().hp=30;me().weapon.ammo=9999;me().intent.fireHeld=true;const n0=me().weapon.shots;T.step(120);return(me().weapon.shots-n0)/2},(n,b)=>b*Math.min(FAST,1+.35*n)]},tol:.06},
  LastRound:{f:c=>T.shot(c,'PlasmaRifle',{prep:()=>me().weapon.ammo=1}),want:(n,b)=>b*(1+1.5*n)},
  FreshMag:{f:c=>{T.set(c);me().weapon.ammo=3;ko(me(),T.v);return me().weapon.ammo},want:n=>n?30:3},
  GiantSlayer:{f:c=>T.shot(c,'PlasmaRifle',{prep:()=>T.v.kos=3}),want:(n,b)=>b*(1+.4*n)},
  Empower:{f:c=>{T.set(c);T.put(me(),0,0,0);T.put(T.v,0,0,-8);T.hp(T.v,1e5);T.aim(me(),T.v,.45);me().ads=1;me().intent.shield=true;T.step(2);me().shield.on=false;T.aim(me(),T.v,.45);me().intent.fire=true;T.step(20);return T.sum(T.v)},want:(n,b)=>b*(1+1.2*n)},
  BlinkGuard:{f:c=>{T.set(c);T.put(me(),0,0,0);me().intent.x=-1;T.step(6);const x=me().pos.x;me().intent.shield=true;T.step(1);return x-me().pos.x},want:n=>.15+8*n,tol:.08},
  FrostGuard:{f:c=>{guard(c,{prep:()=>{T.put(T.v,0,0,-6.5);T.put(T.w,0,0,-12)}});return T.v.status.frost},want:n=>n?.75:0,also:{far:[()=>T.w.status.frost,()=>0]},extra:c=>'frozen '+r2((guard(c,{prep:()=>T.put(T.v,0,0,-6.5)}),T.step(400,1/60,()=>T.v.status.frost>0)/60))+' s'},
  VacuumGuard:{f:c=>{guard(c,{prep:()=>T.put(T.v,0,0,-9)});T.step(45);return 9-T.v.pos.distanceTo(me().pos)},want:n=>n?null:0},
  ChainLightning:{f:c=>{T.set(c);T.put(me(),0,0,0);A.slice(1).forEach((a,i)=>{T.put(a,(i-2)*3,0,-8);T.hp(a,1e4)});T.put(T.v,0,0,-8);T.put(A[3],-6,0,-9);T.aim(me(),T.v,.45);me().ads=1;me().intent.fire=true;T.step(20);return T.ev('hit').filter(h=>h.kind==='chain').length},want:n=>Math.min(4,2*n),also:{share:[()=>{const h=T.ev('hit').find(h=>h.kind==='chain');return h?h.dmg/T.sum(T.v,'bullet'):0},n=>n?.5:0]}},
  Shrapnel:{f:c=>{T.set(c,'AssaultRifle');T.put(me(),0,0,0);me().yaw=-Math.PI/2;me().intent.fire=true;let mx=0;T.step(30,1/60,()=>{mx=Math.max(mx,C.projectiles.filter(p=>p.alive&&p.frag).length)});return mx},want:n=>4*n,also:{plasma:[c=>{T.set(c,'PlasmaRifle');T.put(me(),0,0,0);me().yaw=-Math.PI/2;me().intent.fire=true;let mx=0;T.step(30,1/60,()=>{mx=Math.max(mx,C.projectiles.filter(p=>p.alive&&p.frag).length)});return mx},n=>4*n]}},
  Tiny:{f:c=>{T.set(c);return me().height/1.65},want:n=>Math.max(.45,.65**n),also:{speed:[c=>run(c),(n,b)=>b*1.12**n],hp:[c=>{T.set(c);return me().maxHp},n=>100*.8**n]}},
  Giant:{f:c=>{T.set(c);return me().height/1.65},want:n=>Math.min(1.4,1.4**n),also:{hp:[c=>{T.set(c);return me().maxHp},n=>100+60*n],dmg:[c=>T.shot(c),(n,b)=>b*1.2**n]}},
  GoombaStomp:{f:c=>{T.set(c);T.put(T.v,0,0,0);T.hp(T.v,1e4);T.put(me(),0,5,0);let up=0;T.step(90,1/60,()=>{up=Math.max(up,me().vel.y);return !up||me().vel.y>0});return T.sum(T.v,'stomp')},want:n=>70*n,also:{bounce:[c=>{let mx=0;T.set(c);T.put(T.v,0,0,0);T.hp(T.v,1e4);T.put(me(),0,5,0);T.step(90,1/60,()=>{mx=Math.max(mx,me().vel.y)});return mx},n=>n?10.3:0]}},
  GroundSlam:{f:c=>{T.set(c);T.put(T.v,1.6,0,0);T.hp(T.v,1e4);T.put(me(),0,5,0);T.step(3);me().intent.crouch=true;T.step(60);return T.sum(T.v)},want:n=>n?null:0},
  SpeedDemon:{f:c=>T.shot(c,'PlasmaRifle',{prep:()=>{me().vel.set(16,0,0);me().intent.x=1;me().intent.sprint=true},wait:14,d:20}),want:(n,b)=>null,also:{mult:[c=>{T.set(c);me().vel.set(0,0,-16);return S.damageMult(me(),T.v)},n=>1+.6*n],still:[c=>{T.set(c);return S.damageMult(me(),T.v)},()=>1]}},
  SkyHunter:{f:c=>{T.set(c);T.put(me(),0,4,0);T.put(T.v,0,0,-8);T.hp(T.v,1e5);T.step(1);T.aim(me(),T.v,.45);me().ads=1;me().intent.fire=true;T.step(20);return T.sum(T.v)},want:(n,b)=>b*(1+.5*n)},
  Backstab:{f:c=>knife(c,{back:true}),want:(n,b)=>b*(1+2*n),also:{front:[c=>knife(c),(n,b)=>b]}},
  Haymaker:{f:c=>{knife(c,{n:90});return T.v.pos.length()-1.5},want:(n,b)=>n?null:b},
  Parry:{f:c=>{T.set(c);T.put(me(),0,0,0);T.put(T.v,0,0,-14,Math.PI);C.giveWeapon(T.v,'PlasmaRifle');T.v.weapon.equip=1;T.v.stats.spread=0;T.aim(T.v,me(),.5);T.v.intent.fire=true;let back=0;T.step(40,1/60,i=>{if(C.projectiles.some(p=>p.alive&&p.owner===T.v&&p.pos.distanceTo(me().pos)<13)&&!T.sw){T.sw=1;me().intent.melee=true}if(C.projectiles.some(p=>p.alive&&p.owner===me()))back=1});T.sw=0;return back},want:n=>n?1:0,also:{hurt:[()=>T.sum(me()),n=>n?0:24],instant:[c=>{T.set(c);T.put(me(),0,0,0);T.put(T.v,0,0,-9,Math.PI);T.hp(T.v,1e4);C.giveWeapon(T.v,'AssaultRifle');T.v.weapon.equip=1;T.v.stats.spread=0;T.aim(T.v,me(),.5);me().intent.melee=true;T.step(2);T.v.intent.fire=true;T.step(6);return T.sum(T.v)>0?1:0},n=>n?1:0]}},
  Bloodthirst:{f:c=>{T.set(c);T.put(me(),0,0,0);T.put(T.v,0,0,-1.4,Math.PI);T.v.hp=5;T.hp(me(),400);me().hp=20;me().weapon.ammo=4;T.aim(me(),T.v,.6);me().intent.melee=true;T.step(30);return me().hp-20},want:n=>70*n,also:{ammo:[()=>me().weapon.ammo,n=>n?30:4]}},
  Jetpack:{f:c=>{T.set(c);T.put(me(),0,0,0);me().intent.jump=true;me().intent.jumpHeld=true;let y=0;T.step(600,1/60,i=>{y=Math.max(y,me().pos.y);return i<5||!me().onGround});return y},want:(n,b)=>n?null:b,also:{fuel:[c=>{T.set(c);return me().stats.jetpack},n=>n?1.8*1.4**(n-1):0]}},
  ExplosiveRounds:{f:c=>{T.set(c,'PlasmaRifle');T.put(me(),0,0,0);T.put(T.v,0,0,-8);T.hp(T.v,1e4);T.put(T.w,1.8,0,-8);T.hp(T.w,1e4);T.aim(me(),T.v,.45);me().ads=1;me().intent.fire=true;T.step(20);return T.sum(T.w)},want:n=>n?null:0,also:{rate:[c=>rate(c),(n,b)=>b*.8],hitscan:[c=>{T.set(c,'AssaultRifle');T.put(me(),0,0,0);T.put(T.v,0,0,-8);T.hp(T.v,1e4);T.put(T.w,1.8,0,-8);T.hp(T.w,1e4);T.aim(me(),T.v,.45);me().ads=1;me().intent.fire=true;T.step(20);return T.sum(T.w)},n=>n?null:0],radius:[c=>{T.set(c);return me().stats.explode},n=>n?2.4+1.2*(n-1):0],direct:[c=>T.shot(c),(n,b)=>n?null:b]},tol:.06},
  Homing:{f:c=>{let hits=0;for(const deg of[3,6,9,12,16,20,25,30]){T.set(c,'PlasmaRifle');T.put(me(),0,0,0);T.put(T.v,0,0,-22);T.hp(T.v,1e4);T.aim(me(),T.v,.5);me().yaw+=deg/57.3;me().intent.fire=true;T.step(60);if(T.sum(T.v))hits=deg}return hits},want:n=>n?null:0,also:{dmg:[c=>T.shot(c),(n,b)=>n>1?b:b*.75],hitscan:[c=>{let hits=0;for(const deg of[3,6,9,12,16,20,25,30]){T.set(c,'AssaultRifle');T.put(me(),0,0,0);T.put(T.v,0,0,-22);T.hp(T.v,1e4);T.aim(me(),T.v,.5);me().yaw+=deg/57.3;me().intent.fire=true;T.step(60);if(T.sum(T.v))hits=deg}return hits},n=>n?null:0]}},
  GlassCannon:{f:c=>T.shot(c),want:(n,b)=>b*1.7**n,also:{hp:[c=>{T.set(c);return me().maxHp},n=>Math.max(20,Math.round(100*.6**n))]}},
  Juggernaut:{f:c=>{T.set(c);return me().maxHp},want:n=>100+60*n,also:{speed:[c=>run(c),(n,b)=>b*.85**n]}},
  Overdrive:{f:c=>rate(c)*T.shot(c),want:(n,b)=>b*1.35**n,also:{dmg:[c=>T.shot(c),(n,b)=>b*1.35**(n-1)],mag:[c=>{T.set(c);return me().weapon.ammo},(n,b)=>b*2**n]},tol:.06},
  Deadeye:{f:c=>T.shot(c),want:(n,b)=>b*2**n,also:{speed:[c=>{T.shot(c,'PlasmaRifle',{wait:1,d:45});return C.projectiles.find(p=>p.alive)?.vel.length()},(n,b)=>Math.min(600,b*2**n)],rate:[c=>rate(c,'AssaultRifle',4),(n,b)=>b*.7**n],drop:[c=>{T.set(c,'GumballCannon');return me().stats.drop},(n,b)=>n?0:b]},tol:.08},
  BubbleShield:{f:c=>{T.set(c);shoot(T.v,me(),30);const a=100-me().hp;me().protect=0;shoot(T.v,me(),30);return 100-me().hp-a+a*100},want:n=>n?30:3030-30,note:'first hit 0, second 30',also:{back:[()=>me().stats.bubble?T.step(700,1/60,()=>!(me().status.bubble>0))/60:0,n=>n?12*.6**(n-1):0]}},
  SecondWind:{f:c=>{T.set(c);let n=0;while(me().alive&&n<9){me().protect=0;shoot(T.v,me(),500);n++}return n-1},want:n=>n},
  Rampage:{f:c=>{T.set(c);me().streak=2;return S.damageMult(me(),T.v)},want:n=>1+.5*n,also:{max:[c=>{T.set(c);me().streak=9;return S.damageMult(me(),T.v)},n=>1+n]}},
  LuckyDraw:{f:c=>{T.set(c);return S.drawHand(me()).length},want:n=>Math.min(5,3+n)},
  RadiantGuard:{f:c=>{guard(c,{n:1});return C.projectiles.filter(p=>p.alive).length},want:n=>12*n,also:{hitscan:[c=>{guard(c,{n:1,gun:'AssaultRifle'});return C.projectiles.filter(p=>p.alive).length},n=>12*n],hurts:[c=>{guard(c,{n:1,prep:()=>{T.put(T.v,0,0,-6);T.hp(T.v,1e4)}});T.step(30);return T.sum(T.v)},n=>n?null:0]}},
  EchoGuard:{f:c=>{guard(c);T.step(240);return T.ev('shield').filter(e=>e.on).length},want:n=>n?2:1},
  BuddyDrone:{f:c=>{T.set(c);T.put(me(),0,0,0);T.put(T.v,3,0,-7);T.hp(T.v,1e4);self.withFx=1;T.step(300);self.withFx=0;return T.sum(T.v,'drone')},want:n=>n?null:0},
  Martyr:{f:c=>{T.set(c);T.put(me(),0,0,0);T.put(T.v,0,0,-3,Math.PI);T.hp(T.v,1e4);shoot(T.v,me(),900);T.step(30);return T.sum(T.v)},want:n=>n?null:0},
  ChainReaction:{f:c=>{T.set(c);T.put(T.v,0,0,-8);T.put(T.w,2,0,-8);T.hp(T.w,1e4);ko(me(),T.v);T.step(30);return T.sum(T.w)},want:n=>n?null:0},
  StickyRounds:{f:c=>{T.shot(c,'PlasmaRifle',{wait:12});return C.projectiles.filter(p=>p.alive&&p.stuck).length},want:n=>n?1:0,also:{total:[c=>T.shot(c,'PlasmaRifle',{wait:90}),(n,b)=>n?b*1.75:b],rate:[c=>rate(c,'AssaultRifle',3),(n,b)=>b*(n?.8:1)]},tol:.06},
  BullRush:{f:c=>{T.set(c);T.put(me(),0,0,0);me().intent.melee=true;T.step(24);return-me().pos.z},want:n=>n?null:0,also:{dmg:[c=>knife(c),(n,b)=>b*1.4**n]}},
 };
 self.once=(id,n)=>{const q=t[id],c=rep(id,n),o={v:r2(q.f(c))};if(q.also)for(const k in q.also)o[k]=r2(q.also[k][0](c));if(q.extra)o.extra=q.extra(c);return o};
})();
const p={evaluate:async(f,a)=>f(a)};
const only=process.argv[2]?process.argv[2].split(','):null;
if(process.argv[3]==='guns'){const res=(()=>{const W=Object.keys(self.G&&T.C?T.me&&Object.fromEntries(T.S.weaponCards().map(c=>[c.weapon,1])):{}),bad=[],low=[];
 for(const w of W)for(const c of T.S.CARDS){try{const n=Math.min(3,c.max);T.set(Array(n).fill(c.id),w);T.put(T.me,0,0,0);T.put(T.v,0,0,-3.2,Math.PI);T.hp(T.v,1e5);T.aim(T.me,T.v,.5);for(const k in T.me.stats)if(typeof T.me.stats[k]==='number'&&!Number.isFinite(T.me.stats[k]))bad.push(w+'+'+c.id+' '+k);T.me.intent.fireHeld=true;T.me.intent.shield=true;T.me.weapon.spin=1;T.step(60,1/30);const d=T.sum(T.v);if(!(d>0))low.push(w+'+'+c.id);if(!Number.isFinite(T.me.pos.x+T.v.hp+T.v.pos.x))bad.push(w+'+'+c.id+' NaN')}catch(e){bad.push(w+'+'+c.id+' '+(e.stack||e).slice(0,200))}}return{guns:W.length,bad:bad.slice(0,20),nodamage:low.length,low:low.slice(0,40)}})();console.log(JSON.stringify(res));}

// do the new answers fire? count particle bursts per card, with a stand-in particle system
const n={};let cur='';G.fx={particles:{burst:o=>{n[cur]=(n[cur]||0)+1;for(const k of['pos'])if(!Number.isFinite(o[k]?.x))n[cur+' BAD']=1}}};
const C=T.C,V3=(await import('three')).Vector3,me=T.me;
for(const id of['','GiantSlayer','SkyHunter','SpeedDemon','ThickSkin','Thorns','Backstab','Ricochet','GhostDash']){cur=id||'none';n[cur]=0;T.set(id?[id]:[]);G.fx.particles&&(n[cur]=0);T.put(me,0,id==='SkyHunter'?3:0,0);T.put(T.v,0,0,-1.6);T.hp(T.v,1e5);T.v.kos=3;me.vel.set(id==='SpeedDemon'?14:0,0,0);T.aim(me,T.v,.5);
 if(id==='Backstab')me.intent.melee=true;else if(id==='Ricochet'){me.yaw=-Math.PI/2;me.pitch=0;me.intent.fire=true}else if(id==='GhostDash'){me.intent.dash=true;T.step(2);C.damage(me,20,{a:T.v,def:T.v.weapon.def,pos:me.pos.clone(),dir:new V3(0,0,1)})}else if(id==='ThickSkin'||id==='Thorns')C.damage(me,20,{a:T.v,def:T.v.weapon.def,pos:me.pos.clone(),dir:new V3(0,0,1)});else me.intent.fire=true;T.step(30)}
console.log('bursts per card',JSON.stringify(n));
try{const three=await import('three'),au=await import(ROOT+'/js/fx/auras.js');au.init(new three.Scene());await new Promise(r=>setTimeout(r,300));bus.emit('levelready',{level:G.level});for(const c of[[],['BuddyDrone'],['BuddyDrone','BuddyDrone','BuddyDrone']]){T.set(c);T.put(me,0,0,0);T.put(T.v,3,0,-7);T.hp(T.v,1e4);T.step(300,1/60,()=>{au.update(1/60)});console.log('drones',c.length,'damage in 5 s',T.sum(T.v,'drone').toFixed(0))}}catch(e){console.log('auras in node:',e.message)}
const ids=await p.evaluate(()=>T.S.CARDS.map(c=>c.id));console.log('cards',ids.length,'without a test:',ids.filter(i=>only?0:0));
const out={};let bad=0,ok=0;
for(const id of ids){if(only&&!only.includes(id))continue;
 const r=await p.evaluate(id=>{const q=tests[id];if(!q)return{none:1};try{const max=T.S.cardById(id).max,b=once(id,0),k=Math.min(3,max),n1=once(id,1),n3=once(id,k),w=[];
   const chk=(name,want,tol=.03)=>{for(const[n,o]of k>1?[[1,n1],[k,n3]]:[[1,n1]]){const e=want(n,name==='v'?b.v:b[name]);if(e==null)continue;const g=name==='v'?o.v:o[name];if(!(Math.abs(g-e)<=Math.max(Math.abs(e)*tol,.02)))w.push(`${name}x${n}: got ${g}, promised ${+e.toFixed(2)}`)}};
   chk('v',q.want,q.tol);for(const a in q.also||{})chk(a,q.also[a][1],q.tol);return{b,n1,n3,w,max}}catch(e){return{err:(e.stack||e).slice(0,300)}}},id);
 out[id]=r;const s=o=>o?Object.values(o).join('/'):'';if(r.none||r.err||r.w?.length)bad++;else ok++;console.log((r.none?'NO TEST ':r.err?'ERROR ':r.w.length?'BAD ':'ok  ')+id.padEnd(16),r.err||[s(r.b),s(r.n1),s(r.n3)].join('  |  '),r.w?.length?'   <<< '+r.w.join('; '):'')}
if(process.env.OUT)fs.writeFileSync(process.env.OUT,JSON.stringify(out));console.log('ok',ok,'bad',bad);console.log('listener errors',errs);process.exit(0)
