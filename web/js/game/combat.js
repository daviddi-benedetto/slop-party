// Everything that hurts: guns, projectiles, blasts, lightning, flames, blades, the shield, burning and poison.
// Shots start at the eye (true aim) and only LOOK as if they start at the muzzle. damage() is the one door all harm goes through.
import {Vector3} from 'three';
import {G,eyePos,lookDir,mates} from './state.js';
import {bus,clamp,damp,rand,smooth,DEG,TAU} from '../util.js';
import {WEAPONS} from '../weapons/index.js';
import {refreshStats,computeStats,damageMult,haste,isLeader} from './stats.js';

const V=()=>new Vector3(),UP=new Vector3(0,1,0);
const eye=V(),aim=V(),dir=V(),muz=V(),t1=V(),t2=V(),t3=V(),ax=V(),ay=V(),org=V(),end=V(),chest=V(),push=V(),hp0=V(),hp1=V();   // scratch
const KNOCK=3.5,LEAP=9,TOP=10.5,SHIELD_COS=Math.cos(75*DEG),GUARD_COS=Math.cos(60*DEG);
const SOFT=new Set(['burn','poison','thorns']);               // no shove, not blockable, sets nothing else off
const PARRY=.35,BOTPARRY=.2,REST=.8;                          // a raised blade: this long (s) it sends everything back, then it takes 75%; only after this much time down does the parry come back
/** Ghost Dash: nothing reaches you while you dash and as long after it as the card says (a.ghostT, stats.js). */
const ghost=v=>!!v.stats?.dashInvuln&&(v.dash?.t>0||G.time<(v.ghostT||0));
import {seatOf} from './seats.js';import {scale,spare} from './fair.js';
let viewMuzzle=null;import('./viewmodel.js').then(m=>viewMuzzle=m.muzzleWorld||null).catch(()=>{});
const RUSH=1.35;                                             // all fire-rate cards and Adrenaline together: this much faster at most, what is left over becomes damage
const BUFFER=.2;                                              // a press this early (s) still counts; slow guns remember a little longer (memory)
/** Guns that are fed one by one, in time with the clicks of their reload sound: [first click s, gap s, clicks]. What you heard go in is in. A weapon file may bring its own as `shells`. */
const SHELLS={PumpShotgun:[.24,.222,6],PirateCannon:[.74,.357,3],Cluster:[.7,.36,3],Sticky:[.6,.185,6]};
const shellsOf=d=>Array.isArray(d.shells)?d.shells:SHELLS[d.id]||(d.shells?[d.reload*.15,d.reload*.7/d.mag,d.mag]:null);
const later=[];const after=(t,fn)=>later.push({t,fn});        // rare delayed things (echo shield, chain-reaction blasts)

// ---------------------------------------------------------------- helpers
const playing=()=>G.phase==='play';
const isMelee=d=>!!d&&(d.cls==='melee'||d.proj?.kind==='melee');
const endless=a=>G.mode==='practice'&&a.isMe;
const mid=(v,out)=>out.set(v.pos.x,v.pos.y+v.height*.55,v.pos.z);
const los=(a,b)=>!G.world?.los||G.world.los(a,b);
/** A weapon with `limb` hurts less when it only hits the legs (the lower 40% of the body). */
const legs=(d,v,p)=>d?.limb&&p.y<v.pos.y+v.height*.4?d.limb:1;
const hue=d=>d?.proj?.color??0xffb060;
/** Where the shot seems to leave the gun: view model for you, the toy's gun for the others, else a good guess. */
function muzzle(a,out){
 if(a.isMe&&viewMuzzle&&!seatOf(a)?.rig?.third){const r=viewMuzzle(out,true,a);if(r!==false&&Number.isFinite(out.x)&&out.distanceToSquared(eye)<9)return out}
 const p=a.puppet;if(!a.isMe&&p?.muzzleWorld){p.muzzleWorld(out,true);if(Number.isFinite(out.x)&&out.distanceToSquared(eye)<9)return out}
 const s=a.scale||1,c=Math.cos(a.yaw),n=Math.sin(a.yaw);
 return out.copy(eye).addScaledVector(aim,.6*s).add(t3.set(c*.2*s,-.17*s,-n*.2*s))}
/** Is something travelling along d coming from in front of v? cos = how wide the front is. */
function frontal(v,d,cos){const h=Math.hypot(d.x,d.z);if(h<.25)return true;return(d.x*Math.sin(v.yaw)+d.z*Math.cos(v.yaw))/h>=cos}
/** Turn d by a small random or patterned angle (radians a sideways, b up). */
function bend(d,a,b,out){ax.crossVectors(d,UP);if(ax.lengthSq()<1e-6)ax.set(1,0,0);ax.normalize();ay.crossVectors(ax,d);return out.copy(d).addScaledVector(ax,Math.tan(a)).addScaledVector(ay,Math.tan(b)).normalize()}
const fall=(f,d)=>!f||d<=f[0]?1:d>=f[1]?f[2]:1+(f[2]-1)*(d-f[0])/(f[1]-f[0]);
/** The current cone in degrees: no shot ever lands outside it. */
export function spreadOf(a){const s=a?.stats,w=a?.weapon;if(!s||!w?.def)return 0;
 const run=clamp(Math.hypot(a.vel.x,a.vel.z)/10,0,1)*(1-.6*(a.ads||0)),hot=clamp((w.bloom||0)/.25,0,1);
 let k=(1+(w.bloom||0))*(1+.25*run);if(!a.onGround)k*=1.2;if(a.crouch&&a.onGround)k*=.8;
 if(s.pellets===1&&a.onGround)k*=.5+.5*Math.max(hot,.5*run);       // the first careful shot goes where you point
 return s.spread*k*(1+(s.adsSpread-1)*(a.ads||0))}
const FLAME=9,GRAB=7;                                             // half angles: the fire jet, and how far from the centre lightning finds you a target
/** What the crosshair ring shows, in degrees: everything inside it can be hit. */
export function ringOf(a){const k=a?.weapon?.def?.proj?.kind;return k==='flame'?FLAME:k==='chain'?GRAB:spreadOf(a)}
/** Give health; tells the world when it is worth seeing. */
export function heal(a,n,quiet){if(!a?.alive||!(n>0))return 0;const h=Math.min(n,a.maxHp-a.hp);if(h<=0)return 0;a.hp+=h;if(!quiet)bus.emit('heal',{a,amount:h});return h}

// ---------------------------------------------------------------- being hit
/** Throw a body: s in m/s along d. Small ones nudge, big ones lift it off its feet. The human keeps more control than the bots. */
export function shove(v,d,s,up=0,quick=false){if(!v?.alive||s<=0&&up<=0)return;const y0=v.vel.y;
 const k=(v.isMe?.45:1)/Math.sqrt(v.scale||1);s=Math.min(s*k,20);up*=v.isMe?.75:1;
 v.vel.x+=d.x*s;v.vel.z+=d.z*s;v.vel.y+=clamp(d.y*s,-4,9)*(s>2.5?1:.3);
 if(s>4||up>0){v.vel.y=Math.max(v.vel.y,up||s*.32);v.onGround=false}
 cap(v,y0);
 if(s>1.5){if(quick&&G.time-(v.pushT??-9)<.25)return;v.pushT=G.time;v.knocked=Math.max(v.knocked||0,clamp(s*.05,.12,.6))}      // quick: a stream of bullets pushes four times a second, or it would carry you across the yard
 else if(s>.8&&!v.isMe)v.knocked=Math.max(v.knocked||0,.04)}                      // light guns: a short stumble, so you see that they bite
/** No throw sends anybody more than TOP metres above the ground they last stood on, or faster than 30 m/s sideways, however many blasts add up in the air. y0 = how fast it already rose (a jump pad may do more). */
function cap(v,y0){const f=Math.hypot(v.vel.x,v.vel.z);if(f>30){v.vel.x*=30/f;v.vel.z*=30/f}
 const most=Math.sqrt(31.4*Math.max(0,(v.footY??v.pos.y)+TOP-v.pos.y));if(v.vel.y>most)v.vel.y=Math.max(most,Math.min(y0,v.vel.y))}
/** Zombies grow tougher every round: fixed numbers of cards grow with them. per = the health at which the number is worth its face value. */
export const tough=(v,per=100)=>v?.horde?clamp(v.maxHp/per,1,8):1;
const copies=(a,id)=>Math.max(1,(a?.cards||[]).filter(c=>c===id).length);
function blockFx(v,by,pos,o){bus.emit('block',{a:v,by,pos:pos.clone(),...o})}
/** A caught hit: heal, shockwave (at most ten times a second, so a shotgun counts as one). */
function caught(v,by,pos,guard,blow){const bat=!guard&&!v.shield.on;blockFx(v,by,pos,{...(guard?{guard:true}:bat?{parry:true}:null),...(blow?{melee:true,def:blow.def||null}:null)});const s=v.stats;
 if(!s||guard||bat||G.time-(v.caughtT??-9)<.1)return;v.caughtT=G.time;
 if(s.blockHeal)heal(v,s.blockHeal);
 if(s.blockWave){explode(mid(v,V()),4.8,s.blockWave,{a:v,def:null,color:v.team,wave:true,tough:100});
  if(by?.alive&&by!==v&&by.pos.distanceTo(v.pos)-by.radius>4.6){const q=mid(by,V());if(los(pos,q)||los(mid(v,t2),q)){                                    // too far for the wave: a bolt runs back along the shot
   bus.emit('tracer',{from:pos.clone(),to:q.clone(),def:v.weapon.def,a:v,chain:true});damage(by,s.blockWave*.7*tough(by),{a:v,pos:q,dir:q.clone().sub(pos).normalize(),kind:'chain',knock:.6})}}}}
/** Parry card: the first part of every swing bats back whatever comes from the front. */
const parrying=v=>!!v.stats?.parry&&v.melee.t>=0&&v.melee.t*(v.melee.dur||.5)<.32;
/** 0 = open, 1 = the shield (or a parry) takes it, 2 = a raised blade takes most of it. */
function guarded(v,d,blast){if(v.shield?.on&&frontal(v,d,SHIELD_COS)||!blast&&parrying(v)&&frontal(v,d,GUARD_COS))return 1;return v.guard&&frontal(v,d,GUARD_COS)?!blast&&v.guardT<(v.bot?BOTPARRY:PARRY)?1:2:0}
/** A blade meets a shield, a parry or a raised blade: it bounces off and takes the arm with it. The hammer breaks the shield (a rival's hammer never breaks a person's). */
function clash(a,v,d,def,hard){a.melee.lunge=0;a.vel.x*=.2;a.vel.z*=.2;shove(a,V().copy(d).setY(0).negate(),(hard?def?11:8:5)*(a.isMe?1:.6),hard?1.6:0);
 if(def?.melee?.style==='slam'&&v.shield.on&&!(a.bot&&v.isMe)){v.shield.on=v.shield.echo=false;v.shield.t=0;v.shield.cd=v.stats.blockCd;bus.emit('shield',{a:v,on:false,broken:true});shove(v,d,9,3)}}
/**
 * The one door for harm. o={a attacker, def, pos, dir (travel), head, melee, kind, knock (0..3 scale), up, throwBy (m/s)}.
 * kind: bullet | explode | melee | stomp | chain | drone | burn | poison | thorns. Returns the health taken.
 */
export function damage(v,amount,o={}){
 if(!v?.alive||!(amount>0)||!playing())return 0;
 if(o.a&&mates(o.a,v))return 0;                                       // Zombies: nobody hurts their own side
 const a=o.a||null,kind=o.kind||(o.melee?'melee':'bullet'),soft=SOFT.has(kind),s=v.stats||{},as=a?.stats,self=a===v;
 const pos=o.pos||mid(v,V()),d=o.dir||t1.copy(pos).sub(a?a.pos:pos).setY(0).normalize();
 if(soft&&ghost(v))return 0;
 if(!soft){
  if(v.protect>0){if(G.time-(v.protT??-9)>.12){v.protT=G.time;blockFx(v,a,pos,{protect:true})}return 0}
  if(ghost(v)){bus.emit('ghosted',{a:v,by:a,pos:pos.clone(),dir:d.clone()});return 0}   // Ghost Dash
  const g=self?0:guarded(v,d,kind==='explode');
  const blow=kind==='melee'&&a?.alive?o:null;
  if(g===1){caught(v,a,pos,false,blow);if(blow)clash(a,v,d,o.def,true);return 0}
  if(g===2){caught(v,a,pos,true,blow);if(blow)clash(a,v,d,o.def,false);amount*=.25}
  if(v.status.bubble>0){v.status.bubble=0;v.status.bubbleT=0;v.protect=Math.max(v.protect,.12);blockFx(v,a,pos,{bubble:true});return 0}
  if((kind==='chain'||kind==='bullet'&&o.def?.proj?.kind==='chain')&&v.status.frostT>0&&v.status.frost>0&&react(v,a,'shatter')){amount*=1.5;v.status.frost=v.status.frostT=0}   // lightning breaks the ice
  if(a&&as?.giantSlayer&&!self&&isLeader(v))amount*=1+as.giantSlayer}
 amount*=(s.taken??1)*scale(a,v);amount=spare(v,amount,o);      // fair.js: how hard rivals may hit people, and no knockout out of nowhere
 if(a&&!soft){const b=v.blow||={by:null,t:-9,k:0,dmg:0};if(b.by!==a||G.time-b.t>.1){b.by=a;b.t=G.time;b.k=b.dmg=0}b.dmg+=amount;if(kind==='bullet')b.k+=o.knock??1}      // everything one attacker lands within a tenth of a second is ONE blow
 let killed=amount>=v.hp;
 if(killed&&endless(v)){amount=Math.max(0,v.hp-1);killed=false}                   // Practice: you never go down
 else if(killed&&v.status.winds>0){v.status.winds--;amount=Math.max(0,v.hp-1);killed=false;v.protect=Math.max(v.protect,.8);v.status.burn=v.status.poison=0;
  if(v.isMe)bus.emit('notice',{a:v,text:'Second wind',sub:'Still standing',color:'#ffb52e'});bus.emit('heal',{a:v,amount:1,wind:true})}
 v.hp-=amount;v.hurtT=G.time;if(a&&!self){v.lastHitBy=a;v.lastHitT=G.time}
 if(!soft){const w=o.knock??1,big=amount>=38||w>=1.5||o.throwBy>5;
  if(o.throwBy||o.up)shove(v,d,o.throwBy||0,o.up||0);else shove(v,d,w*KNOCK,0,o.def?.rpm>400&&!(o.def.pellets>1));
  if(!killed){v.flinch=1;                                                         // puppet: jerk
   if(v.bot&&G.time-(v.stagT??-9)>.55){v.stagT=G.time;v.stagger=big?.3:.1}          // a hit interrupts, but can never lock someone up
   if(big&&v.weapon&&v.bot){v.weapon.spin*=.5;v.weapon.burstLeft=0}}}
 bus.emit('hit',{a,v,dmg:amount,head:!!o.head,pos:pos.clone(),dir:d.clone(),def:o.def||null,killed,melee:!!o.melee,kind,back:!!o.back,bank:o.bank|0});
 if(!soft&&a&&!self){
  if(as?.lifesteal&&a.alive)heal(a,amount*as.lifesteal);
  if(!killed){const st=v.status;
   if(as?.poison){st.poison=(st.poison||0)+amount*as.poison;st.poisonT=3;st.poisonBy=a;st.poisonDef=o.def||null}
   if(as?.frost)chill(v,as.frost,a,o.def);
   if(as?.burn&&kind!=='drone'&&kind!=='melee')ignite(v,as.burn,a,2.2,o.def)}
  if(as?.chain&&(kind==='bullet'||kind==='melee'))queueChain(a,v,amount*.5,as.chain,pos,o.def);
  if(s.thorns&&a.alive)damage(a,amount*s.thorns*tough(a),{a:v,kind:'thorns',pos:mid(a,V()),dir:d.clone().negate()})}
 if(killed)kill(v,{...o,a,pos,dir:d,kind});
 return amount}
/** Fire, ice and lightning answer each other, at most once a second per body. kind 'steam' | 'shatter' (fx/hits.js draws it). */
function react(v,by,kind){const s=v.status;if(Math.abs(G.time-(s.reactT??-9))<1)return false;s.reactT=G.time;bus.emit('react',{v,by:by||null,kind,pos:mid(v,V())});return true}
/** Slow somebody down (0..0.8). From .74 on it is ice all over: `frozen`, and a zombie stands still for a moment. Ice puts out fire. */
export function freeze(v,slow,t,by=null){const s=v.status,had=s.frostT>0?s.frost||0:0;if(s.burn>0&&react(v,by,'steam'))s.burn=s.burnDps=0;
 if(slow>=had)s.frost=clamp(slow,0,.8);s.frostT=Math.max(s.frostT||0,t);
 if(s.frost>=.74&&had<.74){bus.emit('frozen',{v,a:by});if(v.horde&&!v.def?.solo)v.stun=Math.max(v.stun||0,.8)}}
/** The Frost Staff lays ice on ice: 35%, 58%, 80%. The card Frost Rounds stays at what it says. A rival never freezes a person solid. */
function chill(v,n,a,def){const s=v.status;if(def?.proj?.frost&&s.frostT>0&&s.frost>0&&G.time-(s.frostAt??-9)>.15)n=Math.min(a?.bot&&v.isMe?.58:.8,s.frost+n*.65);s.frostAt=G.time;freeze(v,n,2,a)}
export function ignite(v,dps,by,t=2,def=null){const s=v.status;
 if(s.frostT>0&&s.frost>0&&react(v,by,'steam')){s.frost=s.frostT=0;damage(v,15*(v.horde?clamp(v.maxHp/100,1,8):1),{a:by||null,def,kind:'burn',pos:mid(v,V())});if(!v.alive)return}   // melted at once: steam scalds
 s.burn=Math.max(s.burn||0,t);s.burnDps=Math.max(s.burnDps||0,dps);s.burnBy=by;s.burnDef=def}
/** Knock someone out (also for falls: match calls kill(v,{a:last attacker or null})). Emits ko exactly once. */
export function kill(v,o={}){if(!v?.alive||G.save?.(v,o))return;                     // G.save: a mode may turn a knockout into something else (Zombies: you go down first)
 const a=o.a&&o.a!==v?o.a:null,s=a?.stats,def=o.def||null,pos=(o.pos||mid(v,V())).clone(),d=(o.dir||V()).clone();
 if(v.shield.on){v.shield.on=false;bus.emit('shield',{a:v,on:false,broken:true})}
 v.hp=0;v.alive=false;v.lastHitBy=a||v.lastHitBy;v.guard=false;v.melee.t=-1;v.weapon.reload=-1;v.weapon.burstLeft=0;v.ads=0;v.knocked=v.stagger=0;
 const blow=v.blow?.by===a&&G.time-v.blow.t<=.1?v.blow:null,many=a&&def?.pellets>1&&(o.kind||'bullet')==='bullet',near=many?clamp((14-a.pos.distanceTo(v.pos))/9,0,1):0,
  kn=many?Math.min(def.knock||1,Math.max(blow?.k||0,.8*(def.knock||1)*near)):o.knock??1;                                  // pellets: all of them together throw the toy, not the last one
 const force=clamp((o.throwBy||0)*1.1+kn*4+(many&&def.cls==='shotgun'?5.5*near:0)+(def?.kick||1)*1.5+(o.head?2:0),5,22);
 bus.emit('ko',{a,v,def,pos,dir:d,head:!!o.head,melee:!!o.melee,kind:o.kind||'fall',force,bank:o.bank|0,dmg:blow?.dmg||0});
 if(a?.alive&&s){if(s.killHeal)heal(a,s.killHeal);if(s.killReload)refill(a);if(o.melee&&s.meleeHeal){heal(a,s.meleeHeal);refill(a)}}
 const at=mid(v,V());                                                            // card blasts go off a beat later, so chains are readable
 if(s?.corpseBomb){const n=65*(.5+.5*copies(a,'ChainReaction'));after(.14,()=>explode(at,s.corpseBomb,n,{a,def:null,color:0xff8a2b,tough:240}))}
 if(v.stats?.martyr){const r=v.stats.martyr,n=75*(.5+.5*copies(v,'Martyr'));after(.22,()=>explode(at,r,n,{a:v,def:null,color:v.team,tough:240}))}}

/**
 * A blast. o={a,def,color,skip (already hit: thrown but not hurt again),normal,mult (throw), wave (shield shockwave), quiet}.
 * Full damage in the middle, 35% at the rim, walls protect. Your own blast never hurts you, it launches you.
 */
export function explode(pos,r,dmg,o={}){const a=o.a||null,def=o.def||null,c=pos.clone();if(o.normal)c.addScaledVector(o.normal,.15);const th=o.mult??1;
 bus.emit('explode',{pos:c,r,a,def,color:o.color??hue(def),wave:!!o.wave});
 if(!playing())return;
 for(const v of G.actors.slice()){if(!v.alive)continue;const m=mid(v,chest),dist=m.distanceTo(c),gap=Math.max(0,dist-v.radius-(o.out?.5:0));if(gap>r)continue;
  if(!los(c,m)&&!los(c,t2.set(v.pos.x,v.pos.y+v.height*.92,v.pos.z)))continue;
  const k=1-gap/r,d=V().copy(m).sub(c);if(dist<.05)d.set(0,1,0);d.y+=.3;d.normalize();
  if(o.out&&v!==a){t1.set(d.x,0,d.z);if(t1.lengthSq()<.03){const y=rand(TAU);t1.set(Math.sin(y),0,Math.cos(y))}t1.normalize();d.set(t1.x*.85,.52,t1.z*.85)}      // the Vortex lets go: everybody it had in the middle flies out like a star
  if(v===a){if(th>0&&!o.wave){const y0=v.vel.y,j=LEAP*Math.min(1,th)*Math.min(1.25,r/3)*(.35+.65*k);v.vel.x+=d.x*j*.8;v.vel.z+=d.z*j*.8;v.vel.y=Math.max(v.vel.y,0)+Math.max(.35,d.y)*j;v.onGround=false;v.jumps=Math.min(v.jumps||0,1);cap(v,y0)}continue}   // rocket jump
  const throwBy=th*(o.wave?8:5.5+1.6*(def?.knock||1))*(.4+.6*k);
  if(v===o.skip){shove(v,d,throwBy,th*3.2);continue}
  damage(v,dmg*(.35+.65*k)*(o.tough?tough(v,o.tough):1),{a,def,pos:m.clone(),dir:d,kind:'explode',knock:0,bank:o.bank,throwBy,up:th*(2.6+2.6*k)})}}

// ---------------------------------------------------------------- lightning
const chains=[];
function queueChain(a,v,dmg,n,pos,def){for(const c of chains)if(c.a===a&&c.v===v){c.dmg+=dmg;return}chains.push({a,v,dmg,n,pos:pos.clone(),def})}
/** Jumps to the nearest body from any body it already reached, each new one gets the damage. One tracer per jump. */
function arc(a,first,dmg,n,from,def,range=7.5){const seen=[a,first],at=[from.clone()];
 for(let i=0;i<n;i++){let best=null,bd=range*range,p=null,to=null;
  for(const v of G.actors){if(!v.alive||seen.includes(v))continue;mid(v,t2);for(const q of at){const d=t2.distanceToSquared(q);if(d<bd&&los(q,t2)){bd=d;best=v;p=q;to=(to||V()).copy(t2)}}}
  if(!best)break;seen.push(best);const d=to.clone().sub(p).normalize();
  bus.emit('tracer',{from:p.clone(),to,def,a,chain:true});damage(best,dmg,{a,def,pos:to,dir:d,kind:'chain',knock:.4});at.push(to)}}

// ---------------------------------------------------------------- projectiles
/** Live and dead ones share this array (check .alive); a reused slot gets a new .id. Draw at pos+off by .kind. */
export const projectiles=[];let nextId=0;const MAX=420;
function slot(){let old=null;for(const p of projectiles){if(!p.alive)return p;if(!old||p.id<old.id)old=p}
 if(projectiles.length<MAX){const p={pos:V(),vel:V(),off:V(),prev:V(),hits:[],normal:V(),at:V()};projectiles.push(p);return p}return old}
export function clearProjectiles(){for(const p of projectiles){p.alive=false;p.owner=p.hold=null;p.hits.length=0}chains.length=0;later.length=0}
/** Launch one. x overrides anything; from = where it seems to start. */
function launch(a,def,s,o,d,dmg,from,x){const q=def.proj||{},p=slot();let k=q.kind||'bolt';
 if(k==='hitscan'||k==='flame'||k==='chain'||k==='melee')k=s.size>1.25||s.bounces>1?'ball':'bolt';
 p.id=++nextId;p.alive=true;p.def=def;p.kind=k;p.owner=a;p.pos.copy(o);p.prev.copy(o);p.vel.copy(d).multiplyScalar(s.speed);if(from)p.off.copy(from).sub(o);else p.off.set(0,0,0);
 p.damage=dmg;p.head=s.head;p.size=s.size;p.radius=(q.radius||.07)*s.size;p.gravity=s.drop;p.age=0;p.dist=0;p.life=q.life||Math.min(6,Math.max(1.2,s.range*1.5/s.speed));
 p.bounces=s.bounces;p.bounceDmg=s.bounceDmg;p.pierce=s.pierce;p.explode=s.explode;p.own=!!q.explode;p.sticky=s.sticky;p.cluster=s.cluster;p.pull=s.pull;p.homing=s.homing;p.frags=s.frags;p.frag=false;
 p.poison=s.poison;p.frost=s.frost;p.burn=s.burn;p.knock=s.knock/s.pellets;p.falloff=s.falloff;p.spin=q.spin||0;p.stuck=false;p.hold=null;p.fuse=0;p.hole=0;p.sub=false;p.prey=null;p.seek=0;p.hits.length=0;p.hits.push(a);p.bounced=0;p.reflected=false;
 if(x)Object.assign(p,x);return p}
/** Splinters and bomblets fly off the surface. */
function scatter(p,n,normal,speed,dmg,bomb){const s=p.owner?.stats;if(!s)return;
 for(let i=0;i<n;i++){const y=TAU*(i+rand(.7))/n,e=bomb?rand(.75,1.2):rand(.1,1.1);dir.set(Math.cos(y)*Math.cos(e),Math.sin(e),Math.sin(y)*Math.cos(e));
  if(!bomb&&dir.dot(normal)<.05)dir.reflect(normal);if(dir.dot(normal)<0)dir.addScaledVector(normal,-1.6*dir.dot(normal)).normalize();
  org.copy(p.pos).addScaledVector(normal,.18);
  const c=launch(p.owner,p.def,s,org,dir,dmg,null,{sub:true,frag:true,cluster:0,pull:0,frags:0,sticky:0,homing:0,bounces:bomb?1:0,explode:bomb?2.4:0,own:bomb,pierce:0,gravity:bomb?15:6,size:p.size*.6,radius:p.radius*.6,life:bomb?rand(.75,1.15):.5,falloff:null,knock:.3,kind:bomb?'ball':'bolt'});
  c.vel.setLength(bomb?speed*rand(.75,1.15):speed)}}
/** The end of a shot: blast, bomblets, splinters, or a black hole first. */
function burst(p,normal,skip,world){const n=normal||UP;
 if(p.pull>0&&!p.hole&&!p.sub){p.hole=.9;p.vel.set(0,0,0);p.gravity=0;p.pos.addScaledVector(n,.7);p.off.set(0,0,0);p.stuck=true;return}
 if(p.explode>0)explode(p.pos,p.explode,p.own?p.damage*(p.pull?1:.9):Math.max(8,p.damage*(p.sticky>0?1.6:.9)),{a:p.owner,def:p.def,color:hue(p.def),skip:p.own?skip:null,normal:n,mult:p.pull?1.5:p.sub?.6:p.own?1:.55,out:!!p.pull,bank:p.bounced});
 if(p.cluster>0)scatter(p,p.cluster,n,7.5,Math.max(20,p.damage*.6),true);
 if(p.frags>0&&world)scatter(p,p.frags,n,34,p.damage*.45,false);
 p.alive=false;p.hold=null}
/** Send a shot back: towards whoever fired it, or where the blocker looks when that is close to it. */
function reflect(p,v,k=1.15){const by=p.owner,sp=Math.max(p.vel.length()*k,22);lookDir(v,t2);
 if(by?.alive&&by!==v){mid(by,t3).sub(p.pos).normalize();if(t3.dot(t2)>.9)t2.lerp(t3,.6);else t2.copy(t3)}
 bend(t2.normalize(),rand(-1.5,1.5)*DEG,rand(-1,1.5)*DEG,p.vel).multiplyScalar(sp);
 p.owner=v;p.age=0;p.dist=0;p.hits.length=1;p.hits[0]=v;p.prey=null;p.reflected=true;p.off.set(0,0,0);p.stuck=false;p.hold=null}
/** Turn towards the best target ahead (needs a clear line, looked up ten times a second). */
function seek(p,dt){p.seek-=dt;const sp=p.vel.length();if(sp<.1)return;
 if(p.seek<=0){p.seek=.1;p.prey=null;let bs=.35;t1.copy(p.vel).divideScalar(sp);
  for(const v of G.actors){if(!v.alive||v===p.owner||mates(p.owner,v)||p.hits.includes(v))continue;mid(v,t2).sub(p.pos);const d=t2.length();if(d>32)continue;const c=t2.dot(t1)/d-d*.006;if(c>bs&&los(p.pos,mid(v,t3))){bs=c;p.prey=v}}}
 const v=p.prey;if(!v?.alive)return;mid(v,t2).sub(p.pos).normalize();t1.copy(p.vel).divideScalar(sp);const an=Math.acos(clamp(t1.dot(t2),-1,1));if(an<1e-3)return;
 p.vel.copy(t1.lerp(t2,Math.min(1,p.homing*dt/an)).normalize()).multiplyScalar(sp)}
/** The Vortex: hangs in the air and drags everyone in, harder the closer they are. */
function suck(p,dt){for(const v of G.actors){if(!v.alive||v===p.owner||mates(p.owner,v))continue;mid(v,t2);t1.copy(p.pos).sub(t2);const d=t1.length();if(d>p.pull||!los(p.pos,t2))continue;
  if(v.shield.on)continue;const sp=8*(1.5-d/p.pull)*Math.min(1,d/1.6)*(v.isMe?.7:1);t1.multiplyScalar(sp/Math.max(d,.01));const k=1-Math.exp(-11*dt);
  v.vel.x+=(t1.x-v.vel.x)*k;v.vel.z+=(t1.z-v.vel.z)*k;v.vel.y+=(Math.max(t1.y,.6)-v.vel.y)*k;if(v.vel.y>.4)v.onGround=false;if(!v.isMe||d<p.pull*.5||!(Math.hypot(v.intent?.x||0,v.intent?.z||0)>.3))v.knocked=Math.max(v.knocked||0,.12);      // near the rim running still gets you out
  if(p.owner){v.lastHitBy=p.owner;v.lastHitT=G.time}}}
/** p meets body h.actor. Returns true when the shot is over (or was sent back). */
function strike(p,h){const v=h.actor;p.pos.copy(h.point);dir.copy(p.vel).normalize();
 if(!(v.protect>0)&&!ghost(v)){if(guarded(v,dir)===1){caught(v,p.owner,p.pos);p.pos.addScaledVector(dir,-.35);reflect(p,v);return true}}
 if(p.sticky>0&&p.explode>0){                                                    // goo: cling to the body, then blow
  p.stuck=true;p.hold=v;p.fuse=p.sticky;p.at.copy(p.pos).sub(v.pos);p.at.x*=.8;p.at.z*=.8;p.vel.set(0,0,0);p.off.set(0,0,0);
  p.hits.push(v);
  if(p.own||G.time-(v.stuckT??-9)>.5){v.stuckT=G.time;bus.emit('stuck',{a:p.owner,v,def:p.def,fuse:p.sticky,pos:p.pos.clone()})}
  damage(v,p.damage*.15,{a:p.owner,def:p.def,pos:p.pos,dir:dir.clone(),knock:.3,bank:p.bounced});return true}
 const d=dir.clone(),knock=p.pull?0:p.knock;
 damage(v,p.damage*(p.pull>0?.25:1)*(h.head&&p.head>1?p.head:legs(p.def,v,p.pos))*fall(p.falloff,p.dist),{a:p.owner,def:p.def,pos:p.pos,dir:d,head:h.head&&p.head>1,knock,bank:p.bounced});      // a black hole only knocks on the door: the blast at its end does the work
 p.hits.push(v);
 if(p.pierce-->0&&!p.pull){if(p.explode>0&&!p.own)explode(p.pos,p.explode,Math.max(8,p.damage*.9),{a:p.owner,def:p.def,mult:.5,bank:p.bounced});return false}
 burst(p,t3.copy(d).negate(),v,false);return true}
/** Move every projectile: swept, so nothing skips through a wall or a body at any speed. */
export function stepProjectiles(dt){
 for(let i=later.length-1;i>=0;i--)if((later[i].t-=dt)<=0){const f=later[i].fn;later.splice(i,1);f()}
 for(let i=0,n=projectiles.length;i<n;i++){const p=projectiles[i];if(p.alive)fly(p,dt)}
 while(chains.length){const c=chains.shift();arc(c.a,c.v,c.dmg,c.n,c.pos,c.def)}}
function fly(p,dt){p.age+=dt;p.prev.copy(p.pos);
 if(p.hole>0){suck(p,dt);if((p.hole-=dt)<=0){p.hole=0;p.pull=-1;burst(p,UP,null,false);p.alive=false}return}
 if(p.stuck){const v=p.hold;if(v?.alive&&v.isMe&&p.own&&v.dash?.t>0){                // a dash shakes a goo bomb off: it drops where you stood, the fuse goes on
   p.hold=null;p.stuck=false;p.sticky=Math.max(.25,p.fuse);p.gravity=Math.max(p.gravity,10);p.vel.set(v.vel.x*-.06,1.5,v.vel.z*-.06);p.age=0;p.life=3;bus.emit('unstuck',{a:p.owner,v,def:p.def,pos:p.pos.clone()});return}
  if(p.hold){if(p.hold.alive)p.pos.copy(p.hold.pos).add(p.at);else p.hold=null}
  if((p.fuse-=dt)<=0){if(p.explode>0)burst(p,p.hold?UP:p.normal,null,true);else p.alive=false}return}
 if(p.age>p.life){if(p.explode>0||p.cluster>0||p.pull>0)burst(p,UP,null,false);else p.alive=false;return}
 if(p.homing>0)seek(p,dt);
 p.vel.y-=p.gravity*dt;p.off.multiplyScalar(Math.exp(-Math.max(5,p.vel.length()*.3)*dt));
 const me=p.owner?.isMe,mag=p.sub?.05:me?.24:.06;                                 // a near miss by you still counts
 let left=p.vel.length()*dt;
 for(let n=0;left>1e-4&&n<7;n++){dir.copy(p.vel).normalize();
  const inset=Math.min(p.radius,.3),w=G.world?.ray?.(p.pos,dir,left+inset),wall=w?Math.max(0,w.dist-inset):Infinity,go=Math.min(left,wall);
  if(w){hp0.copy(w.point);hp1.copy(w.normal);if(hp1.dot(dir)>0)hp1.negate()}      // the world may reuse its result object
  const h=body(p.pos,dir,go+(wall<left?inset:0),p.radius+mag,p.hits);
  if(h){const step=Math.max(h.dist,0);p.dist+=step;left-=step;dir.copy(p.vel).normalize();if(strike(p,h))return;continue}
  const y0=p.pos.y;p.pos.addScaledVector(dir,go);p.dist+=go;left-=go;
  if(p.vel.y<0&&wet(p,y0))return;
  if(wall>go+1e-6||!w)return;
  if(!land(p,hp0,hp1))return}}
/** Water splashes (G.level.waters), and painted country without walls takes what falls on it: G.level.lawn(x,z) = its height, or null. True when that was the end. */
function wet(p,y0){const L=G.level,y=p.pos.y;if(L?.waters)for(const w of L.waters)if(y0>w.y&&y<=w.y&&Math.abs(p.pos.x-w.x)<w.w/2&&Math.abs(p.pos.z-w.z)<w.d/2){bus.emit('splash',{pos:p.pos.clone().setY(w.y),speed:clamp(p.vel.length()*.2,3,14)});break}
 const g=y<1&&L?.lawn?L.lawn(p.pos.x,p.pos.z):null;if(g==null||y>g)return false;
 p.pos.y=g+.05;p.off.set(0,0,0);bus.emit('impact',{pos:p.pos.clone(),normal:UP.clone(),def:p.def,a:p.owner,dir:dir.clone(),size:p.size});p.sticky=0;burst(p,UP,null,false);return true}
/** p touches the world. Returns true when it flies on. */
function land(p,point,normal){
 if(p.bounces>0){p.bounces--;p.bounced++;p.vel.reflect(normal);const heavy=p.kind==='ball'&&p.gravity>4;if(heavy)p.vel.multiplyScalar(.78);p.pos.addScaledVector(normal,.02);
  p.damage*=1+p.bounceDmg;p.hits.length=1;p.life=Math.max(p.life,p.age+.6);p.seek=0;bus.emit('bounce',{pos:point.clone(),normal:normal.clone(),def:p.def,a:p.owner,n:p.bounced});
  if(p.frags>0&&p.bounces===0){scatter(p,p.frags,normal,34,p.damage*.45,false);p.frags=0}
  return p.vel.lengthSq()>1}
 p.pos.copy(point).addScaledVector(normal,Math.min(p.radius,.12));p.normal.copy(normal);p.off.set(0,0,0);
 bus.emit('impact',{pos:point.clone(),normal:normal.clone(),def:p.def,a:p.owner,dir:dir.clone(),size:p.size});
 if(p.sticky>0){p.stuck=true;p.fuse=p.explode>0?p.sticky:Math.max(p.sticky,2.5);p.vel.set(0,0,0);if(p.own&&p.explode>0)bus.emit('fuse',{a:p.owner,def:p.def,fuse:p.fuse,pos:p.pos.clone()});return false}
 burst(p,normal,null,true);return false}
/** First body on the line that is not in `skip` (the list starts with the shooter). */
const hitOut={actor:null,dist:0,point:V(),head:false};
function body(o,d,max,r,skip){const h=G.world?.actorRay?.(o,d,max,skip,r);if(!h?.actor)return null;hitOut.actor=h.actor;hitOut.dist=Math.max(0,h.dist);hitOut.head=!!h.head;hitOut.point.copy(h.point);return hitOut}

// ---------------------------------------------------------------- instant shots
/** One hitscan pellet with piercing, blasts, splinters and shield ricochets. from = where the tracer starts. */
function ray(a,def,s,o,d,dmg,from,back){const o0=o.clone(),d0=d.clone(),range=s.range,w=G.world?.ray?.(o0,d0,range),far=w?w.dist:range,hits=[back||a];let pt=w?w.point.clone():null,nr=w?w.normal.clone():null,left=s.pierce,at=0;
 if(nr&&nr.dot(d0)>0)nr.negate();
 for(;;){const h=body(o0,d0,far,a.isMe?.12:.04,hits);
  if(!h)break;const v=h.actor,p=h.point.clone(),head=h.head&&s.head>1,g=v.protect>0||ghost(v)?0:guarded(v,d0);
  if(g===1){bus.emit('tracer',{from:from.clone(),to:p,def,a});caught(v,a,p);                                             // off the shield and back
   if(!back&&a.alive){const q=p.clone().addScaledVector(d0,-.3);mid(a,t2).sub(q).normalize();bend(t2,rand(-1.6,1.6)*DEG,rand(-1.6,1.6)*DEG,t1);ray(v,def,{...s,pierce:0,frags:0,explode:0},q,t1.clone(),dmg*.8,q,v)}return}
  damage(v,dmg*(head?s.head:legs(def,v,p))*fall(s.falloff,h.dist),{a,def,pos:p,dir:d0.clone(),head,knock:s.knock/s.pellets});hits.push(v);
  if(s.explode>0)explode(p,s.explode,Math.max(8,dmg*.9),{a,def,mult:.55,color:hue(def)});
  at=h.dist;if(left--<=0){bus.emit('tracer',{from:from.clone(),to:p,def,a});return}}
 bus.emit('tracer',{from:from.clone(),to:pt?pt.clone():o0.clone().addScaledVector(d0,range),def,a});
 if(!pt)return;bus.emit('impact',{pos:pt,normal:nr,def,a,dir:d0});
 if(s.explode>0)explode(pt,s.explode,Math.max(8,dmg*.9),{a,def,normal:nr,mult:.55,color:hue(def)});
 if(s.frags>0){const p=launch(a,def,s,pt,nr,dmg,null);p.alive=false;p.pos.copy(pt);scatter(p,s.frags,nr,34,dmg*.45,false)}}
/** Flame jet: everyone inside the cone burns, further out it is weaker. */
function flame(a,def,s,dmg){const R=s.range;for(const v of G.actors){if(!v.alive||v===a||mates(a,v))continue;t2.set(v.pos.x,clamp(eye.y,v.pos.y+.2,v.pos.y+v.height),v.pos.z).sub(eye);const d=t2.length();if(d-v.radius>R)continue;
  const an=Math.acos(clamp(t2.dot(aim)/Math.max(d,.01),-1,1))-Math.atan2(v.radius,Math.max(d,.3));if(an>FLAME*DEG&&d>v.radius+.4)continue;const p=mid(v,V());if(!los(eye,p))continue;
  damage(v,dmg*(d<R*.5?1:1.4-.8*d/R),{a,def,pos:p,dir:aim.clone(),knock:s.knock*.35});if(s.explode>0)explode(p,s.explode,dmg*.6,{a,def,skip:v,mult:.3})}
 if(a.weapon.shots%3===0){const w=G.world?.ray?.(eye,aim,R);if(w)bus.emit('impact',{pos:w.point.clone(),normal:w.normal.clone(),def,a,dir:aim.clone()})}}
/** Storm Staff: grabs the target nearest to the crosshair, then leaps on. */
function lightning(a,def,s,dmg,from){let best=null,bs=(a.isMe?GRAB:4)*DEG;
 for(const v of G.actors){if(!v.alive||v===a||mates(a,v))continue;mid(v,t2).sub(eye);const d=t2.length();if(d>s.range)continue;const an=Math.acos(clamp(t2.dot(aim)/Math.max(d,.01),-1,1))-Math.atan2(v.radius,Math.max(d,.3));if(an<bs&&los(eye,mid(v,t3))){bs=an;best=v}}
 if(best){const p=mid(best,V());bus.emit('tracer',{from:from.clone(),to:p,def,a,chain:true});damage(best,dmg,{a,def,pos:p,dir:p.clone().sub(eye).normalize(),knock:s.knock});if(s.explode>0)explode(p,s.explode,dmg*.6,{a,def,skip:best,mult:.5});return}
 const w=G.world?.ray?.(eye,aim,s.range),to=w?w.point.clone():V().copy(eye).addScaledVector(aim,s.range);bus.emit('tracer',{from:from.clone(),to,def,a,chain:true});if(w)bus.emit('impact',{pos:to,normal:w.normal.clone(),def,a,dir:aim.clone()})}

// ---------------------------------------------------------------- the gun in your hands
// Bullets that run out (Zombies). A toy with `a.reserve` ({weaponId: rounds left in the bag}) reloads from it, and `a.clip` remembers the magazine of a gun that was put away.
// Without a.reserve (every other mode) nothing here does anything.
/** Magazines you can carry besides the one in the gun, by class. */
export const MAGS={pistol:8,smg:6,rifle:6,sniper:8,shotgun:7,heavy:5,staff:6,thrown:8};
const ENDLESS=d=>d.id==='PewPistol'||isMelee(d);                 // the gun you start with never leaves you empty-handed
/** Rounds in a full magazine of any gun this toy might hold, with its cards, drinks and slop. */
export function magOf(a,def){if(def.id===a.weapon?.def?.id&&a.stats)return Math.max(1,Math.round(a.stats.mag));const s=computeStats(def,a.cards);for(const f of a.mods||[])f(s,def,a);return Math.max(1,Math.round(s.mag))}
export const reserveMax=(a,def)=>ENDLESS(def)?Infinity:magOf(a,def)*(MAGS[def.cls]||6);
/** Bullets for the bag: share 1 = everything full, magazines too. id = only this gun, else all you carry. Returns true when something was missing. */
export function fillAmmo(a,share=1,id=null){if(!a?.reserve)return false;let any=false;const w=a.weapon;
 for(const k of id?[id]:new Set([...a.slots,w.def?.id])){const d=WEAPONS[k];if(!d)continue;const max=reserveMax(a,d),mag=magOf(a,d),had=a.reserve[k]??0;
  if(had<max){a.reserve[k]=Math.min(max,had+Math.ceil(max*share));any=true}
  if(share>=1&&!isMelee(d)){if(k===w.def?.id){if(w.ammo<mag){any=true;refill(a,true)}}else{if((a.clip?.[k]??mag)<mag)any=true;if(a.clip)delete a.clip[k]}}}
 return any}
const bagOf=(a,d)=>a.reserve?a.reserve[d.id]??0:Infinity;         // rounds that can still go into this gun
const loaded=(a,id)=>{const d=WEAPONS[id];return!!d&&(isMelee(d)||(id===a.weapon.def?.id?a.weapon.ammo:a.clip?.[id]??1)>0||bagOf(a,d)>0)};
/** Click, and a moment later the next gun that still has something in it. */
function runDry(a,def,dt){const w=a.weapon,I=a.intent;if(w.ammo>0||w.reload>=0||bagOf(a,def)>0){w.dry=0;return}
 if((w.buf>0||I.fireHeld||w.shots>0)&&!(w.dry>0)&&w.cool<=0&&w.equip>=.85){w.shots=0;w.dry=.32;w.buf=0;w.burstLeft=0;bus.emit('dry',{a,empty:true});return}
 if(w.dry>0&&(w.dry-=dt)<=0){const n=a.slots.length,at=a.slots.indexOf(def.id);for(let i=1;i<n;i++){const id=a.slots[(at+i+n)%n];if(loaded(a,id)){giveWeapon(a,id);return}}}}
/** Full magazine at once (Fresh Mag, Reload Guard, Bloodthirst). With a bag the rounds come out of it, unless free. */
export function refill(a,free){const w=a.weapon,s=a.stats;if(!w?.def||!s||s.melee)return;const low=w.ammo<s.mag;if(a.reserve&&!free)load(a,s);else w.ammo=s.mag;w.reload=-1;if(low)bus.emit('reloaded',{a,instant:true})}
/** A reload is over: the magazine is full again, or as full as the bag allows. */
function load(a,s){const w=a.weapon;if(!a.reserve){w.ammo=s.mag;return}const n=Math.max(0,Math.min(s.mag-w.ammo,bagOf(a,w.def)));w.ammo+=n;if(n)a.reserve[w.def.id]-=n}
/** Shell by shell: raises the magazine with every click of the reload. */
function feed(a,def,s,c){const w=a.weapon,k=Math.min(1,s.reload/(def.reload||s.reload)),n=clamp(Math.floor((w.reload*s.reload/k-c[0])/c[1])+1,0,c[2]);if(n<=0)return;
 const more=Math.min(Math.min(s.mag,(w.had||0)+Math.round(s.mag*n/c[2]))-w.ammo,bagOf(a,def));if(more>0){w.ammo+=more;if(a.reserve)a.reserve[def.id]-=more}}
/** Put a weapon in someone's hands. Rounds: it replaces the gun they had. Practice: it takes the current slot unless they already carry it. Zombies: it goes into a free place in the bag (a.carry), else it replaces the gun in the hand.
 *  o.lend (only with a bag of bullets): just for now, the bag stays as it is; give one of a.slots back afterwards. */
export function giveWeapon(a,id,o){const def=typeof id==='string'?WEAPONS[id]:id;if(!a||!def)return false;const w=a.weapon,slots=a.slots||=[],bag=a.reserve,old=w.def,had=slots.includes(def.id),same=old?.id===def.id,was=!!old&&!same&&slots.includes(old.id);
 if(bag){a.clip||={};if(was)a.clip[old.id]=w.ammo}
 if(!had&&!(bag&&o?.lend)){const i=w.def?slots.indexOf(w.def.id):-1;if(a.carry>1&&slots.length<a.carry)slots.push(def.id);else if(G.mode==='rounds'){slots.length=0;slots.push(def.id)}else if(i>=0)slots[i]=def.id;else slots.push(def.id)}
 if(bag&&old&&!same&&!slots.includes(old.id)){delete bag[old.id];delete a.clip[old.id];if(was&&a.slop)delete a.slop[old.id]}      // swapped away: gone with its bullets and its slop
 const held=bag&&same&&had?w.ammo:null;w.def=def;refreshStats(a);
 if(bag&&(!had||bag[def.id]===undefined)){bag[def.id]=reserveMax(a,def);delete a.clip[def.id]}
 const left=bag?held??a.clip[def.id]:null;if(bag){delete a.clip[def.id];w.dry=0}
 Object.assign(w,{ammo:left==null?a.stats.mag:Math.min(left,a.stats.mag),reload:-1,cool:0,spin:0,fireT:0,equip:0,bloom:0,shots:0,burstLeft:0,buf:0});a.guard=false;if(a.melee.def)a.melee.t=-1;
 bus.emit('equip',{a,def});return true}
function startReload(a){const w=a.weapon,s=a.stats;if(w.reload>=0||s.melee||w.ammo>=s.mag&&!endless(a)||a.reserve&&bagOf(a,w.def)<=0)return;w.reload=0;w.had=w.ammo;w.burstLeft=0;bus.emit('reload',{a,time:s.reload})}
/** Seconds between two shots (or swings), and the damage that makes up for rate cards beyond the limit. base = rpm of the bare weapon. */
const beat=(s,iv,rpm,h=1)=>Math.max(iv/h,60/rpm/RUSH),surplus=(iv,rpm)=>Math.max(1,60/rpm/RUSH/iv);
const KNIFE=120;                                                 // the pocket knife: swings a minute
/** People only, and only when the ring already lies on a body: slow bolts leave most of the way ahead of a runner, so the shot lands where you aimed. Whoever leads by hand is not touched. */
const LEAD=.8;
function ahead(a,s,o,d){const h=G.world?.actorRay?.(o,d,45,[a],.2),v=h?.actor;if(!v?.alive||!v.vel||mates(a,v))return;const L=h.dist;if(!(L>.5)||G.world.ray(o,d,L))return;
 const t=LEAD*L/s.speed;d.multiplyScalar(L);d.x+=v.vel.x*t;d.z+=v.vel.z*t;if(!v.onGround)d.y+=v.vel.y*t;d.normalize()}
/** One pull of the trigger. */
function fireShot(a,def,s){const w=a.weapon,free=endless(a);
 const last=s.overcharge>0&&(free?(w.shots+1)%s.mag===0:w.ammo===1),empower=!!a.status.empower;a.status.empower=false;
 eyePos(a,eye);lookDir(a,aim);muzzle(a,muz);
 const o=eye.clone(),d0=aim.clone(),from=muz.clone(),dmg=s.damage*surplus(s.interval/haste(a),def.rpm||300)*damageMult(a,null,{last,empower}),kind=def.proj?.kind||'hitscan',cone=spreadOf(a)*DEG;
 w.shots++;w.fireT=1;if(!free)w.ammo--;a.protect=0;                                // shooting ends spawn protection
 bus.emit('shot',{a,def,pos:o,dir:d0,muzzle:from,last,empower});
 if(kind==='flame')flame(a,def,s,dmg);
 else if(kind==='chain')lightning(a,def,s,dmg,from);
 else{const n=s.pellets,turn=rand(TAU),line=d0.clone();if(a.isMe&&!a.bot&&s.speed>=50&&(kind!=='hitscan'||s.physical))ahead(a,s,o,line);
  for(let i=0;i<n;i++){const r=n>1?cone*Math.sqrt((i+.35)/n)*rand(.85,1):cone*Math.random(),t=n>1?turn+i*2.39996:rand(TAU);     // pellets: an even sunflower, so close shots never whiff
   bend(line,Math.cos(t)*r,Math.sin(t)*r,dir);const d=dir.clone();
   if(kind==='hitscan'&&!s.physical)ray(a,def,s,o,d,dmg,from);else launch(a,def,s,o,d,dmg,from)}}
 w.bloom=Math.min(1.6,w.bloom+clamp(s.interval*1.6,.1,.5)*(1-.5*a.ads))}
/** A fresh press: it cuts a reload short, is remembered until the gun is ready when that is close, and is answered when it came too early. */
function press(a,def,s){const w=a.weapon,re=w.reload;w.buf=BUFFER;
 if(a.bot){if(re>=0&&w.ammo<=0)bus.emit('dry',{a});return}
 if(re>=0){if(w.ammo>0&&(re<.8||shellsOf(def)))w.reload=-1;else if(re>=.8)w.buf=(1-re)*s.reload+.06;else if(w.ammo<=0)bus.emit('dry',{a})}
 if(w.equip<.85)w.buf=Math.max(w.buf,(.85-w.equip)*Math.max(.05,def.equip||.25)/(s.swap||1)+.06);
 w.buf=Math.max(w.buf,clamp(beat(s,s.interval,def.rpm||300,haste(a))*.4,BUFFER,.5));
 if(!def.auto&&w.reload<0&&w.equip>=.85&&!(w.burstLeft>0)&&w.cool>w.buf){w.buf=0;bus.emit('early',{a})}}
function stepGun(a,def,s,dt){const w=a.weapon,I=a.intent;
 if(a.bot&&!def.auto&&w.reload<0){w.tap=(w.tap||0)-dt;if(I.fireHeld&&!I.fire&&w.tap<=0&&w.cool<=.03){I.fire=true;w.tap=rand(.13,.26)}}   // bots have fingers too: one press per shot, five or six a second at best
 const hold=!!def.auto&&!!(I.fireHeld||I.fire);                                  // ONE PULL, ONE SHOT: only a weapon that is automatic by itself listens to a held trigger, no card changes that
 w.cool-=dt;w.fireT=Math.max(0,w.fireT-dt/.15);w.bloom=damp(w.bloom,0,w.cool>-.05?2.5:9,dt);if(w.equip<1)w.equip=Math.min(1,w.equip+dt*(s.swap||1)/Math.max(.05,def.equip||.25));
 if(I.fire){I.fire=false;press(a,def,s)}else w.buf=Math.max(0,(w.buf||0)-dt);
 if(I.reload){I.reload=false;startReload(a)}
 if(w.reload>=0){w.reload+=dt/s.reload;const c=shellsOf(def);if(c&&w.reload<1)feed(a,def,s,c);if(w.reload>=1){w.reload=-1;load(a,s);bus.emit('reloaded',{a})}}
 if(a.reserve){runDry(a,def,dt);if(w.def!==def)return}
 const free=w.reload<0&&w.equip>=.85&&a.melee.t<0&&playing()&&!(a.stagger>0&&a.bot),want=free&&(hold||w.buf>0||w.burstLeft>0);
 if(s.spinup>0){w.spin=clamp(w.spin+(want||a.ads>.5&&free?dt/s.spinup:-dt/.7),0,1)}else w.spin=damp(w.spin,want?1:0,want?16:7,dt);
 if(want&&(s.spinup<=0||w.spin>=1)){const step=beat(s,s.interval,def.rpm||300,haste(a));
  for(let n=0;w.cool<=0&&n<4&&(w.ammo>0||endless(a));n++){
   if(!(w.burstLeft>0))w.burstLeft=s.burst;
   if(w.cool<-dt)w.cool=0;                                                        // idle time is not saved up
   fireShot(a,def,s);w.buf=0;w.burstLeft--;w.cool+=w.burstLeft>0?step*.35:step*(s.burst>1?1+.6*(s.burst-1)-.35*(s.burst-1):1);
   if(!hold&&w.burstLeft<=0)break}}
 if(w.ammo<=0&&w.reload<0&&w.cool<=0&&!endless(a)){w.burstLeft=0;startReload(a)}}

// ---------------------------------------------------------------- knife and blades
const HIT_AT={slash:.3,stab:.3,slam:.45};
const STOP=.95,STAB=2.4;                                         // the lunge ends this far from the other's middle; the spear keeps its length
function swing(a,def,s){const m=a.melee,q=def?.melee;if(m.t>=0)return;
 m.heat=q?.style==='slash'&&G.time-(m.endT??-9)<.6?Math.min(3,(m.heat||0)+1):0;m.side=G.time-(m.endT??-9)<.6?-(m.side||1):1;m.t=0;m.hit=false;m.def=def||null;m.dur=beat(s,def||!s.melee?s.meleeCd:60/KNIFE,def?.rpm||KNIFE,haste(a));m.cd=m.dur;m.lunge=0;a.protect=0;
 if(!def)a.weapon.burstLeft=0;else{a.weapon.shots++;a.weapon.fireT=1}
 if(a.weapon.reload>=0&&!def)a.weapon.reload=Math.min(a.weapon.reload,.75);
 bus.emit('swing',{a,def:def||null,side:m.side});
 eyePos(a,eye);lookDir(a,aim);const reach=def||!s.melee?s.meleeReach:1.9;m.dir||=V();
 // The lunge: Bull Rush always, otherwise when somebody is in reach or just out of it. It ends beside them, also when they run and also when you came in too fast.
 let best=null,bd=reach+2.4;for(const v of G.actors){if(!v.alive||v===a||mates(a,v))continue;mid(v,t2).sub(eye);const d=t2.length();if(d<bd&&t2.dot(aim)/d>.8&&los(eye,mid(v,t3))){bd=d;best=v}}
 const T=m.dur*(HIT_AT[q?.style]||.3);
 if(s.meleeCharge>0){m.dir.set(aim.x,0,aim.z).normalize();if(best)mid(best,m.dir).sub(eye).setY(0).normalize();m.lunge=Math.max(.16,T);m.speed=s.meleeCharge/m.lunge;m.stop=best}
 else if(best){mid(best,m.dir).sub(eye).setY(0).normalize();m.lunge=T;m.speed=Math.min(20,(bd-1)/Math.max(.05,T));m.stop=best}
 m.keep=Math.hypot(a.vel.x,a.vel.z)}
function stepMelee(a,def,s,dt){const m=a.melee,I=a.intent;m.cd=Math.max(0,m.cd-dt);
 if(I.melee){I.melee=false;m.buf=.18}else m.buf=Math.max(0,(m.buf||0)-dt);
 const ok=m.t<0&&playing()&&!(a.stagger>0&&a.bot);
 if(I.fire&&s.melee){I.fire=false;m.buf=m.t>=0?Math.max(BUFFER,m.dur*.5):BUFFER}   // one pull, one swing; a press in the second half of a swing is remembered
 if(ok&&s.melee&&a.weapon.equip>=.85&&(a.bot&&I.fireHeld||m.buf>0)){m.buf=0;swing(a,def,s)}
 else if(ok&&m.buf>0&&!s.melee){m.buf=0;swing(a,null,s)}
 if(m.t<0)return;
 if(m.lunge>0){m.lunge-=dt;const o=m.stop?.alive?m.stop:null;let go=Math.max(m.speed,m.keep),gap=99;
  if(m.lunge>0){if(o){t1.copy(o.pos).sub(a.pos).setY(0);const d=t1.length();if(d>.2)m.dir.copy(t1).divideScalar(d);gap=d-(m.def?.melee?.style==='stab'?STAB:STOP);
    go=clamp(gap/Math.max(m.lunge,dt)+(o.vel.x*m.dir.x+o.vel.z*m.dir.z)*(a.bot&&o.isMe?.3:1),0,20);if(s.meleeCharge>0&&gap>.1)go=Math.max(go,Math.min(m.speed,gap/dt))}   // worked out anew every step, with their own speed on top (rivals chase people worse)
   const now=a.vel.x*m.dir.x+a.vel.z*m.dir.z;if(gap>.1||now>go){const k=Math.exp(-(gap>1.4?9:1.5)*dt);a.vel.x=(a.vel.x-m.dir.x*now)*k+m.dir.x*go;a.vel.z=(a.vel.z-m.dir.z*now)*k+m.dir.z*go;a.knocked=Math.max(a.knocked||0,.05)}}   // you can still circle and step back
  else{m.lunge=0;go=Math.max(m.keep,5);const f=Math.hypot(a.vel.x,a.vel.z);if(f>go){a.vel.x*=go/f;a.vel.z*=go/f}}}
 m.t+=dt/m.dur;
 if(parrying(a))parry(a,2.4,.3);
 if(!m.hit&&m.t>=(HIT_AT[m.def?.melee?.style]||.3)){m.hit=true;cut(a,m.def,s)}
 if(m.t>=1){m.t=-1;m.endT=G.time}}
/** Bat back every shot close in front. */
function parry(a,r,cos){eyePos(a,eye);lookDir(a,aim);for(const p of projectiles){if(!p.alive||p.owner===a||p.hole>0||p.hold)continue;t2.copy(p.pos).sub(eye);const reach=r+p.vel.length()*(G.dt||.016);
  if(t2.lengthSq()>reach*reach||t2.normalize().dot(aim)<cos)continue;bus.emit('block',{a,by:p.owner,pos:p.pos.clone(),parry:true});reflect(p,a,1.35)}}
/** A magic staff up close: the blow carries its element. */
function touch(a,v,def,p,d){const q=def.proj||{};if(q.kind==='chain')queueChain(a,v,28*damageMult(a,null),2,p,def);else if(q.frost)freeze(v,a.bot&&v.isMe?.5:.75,1.2,a);else if(q.burn){ignite(v,8,a,2.2,def);shove(v,d,9,2)}}
/** The spear: the tip itself, pointed at the middle of the body from more than 2 m away, does 100; beside the middle 92, with the shaft 75 (for the 92 in Spear.js). */
const TIP=100.3,tipped=(a,v,off,dist)=>{const far=Math.hypot(v.pos.x-a.pos.x,v.pos.z-a.pos.z);return far<1.9?.75:far>2.1&&Math.sin(off)*dist<v.radius*.3?1:.92};
/** The moment the blade lands. */
function cut(a,def,s){eyePos(a,eye);lookDir(a,aim);const o=eye.clone(),d=aim.clone(),q=def?.melee,knife=!def,style=q?.style||'slash';
 const reach=knife&&s.melee?1.9:s.meleeReach,half=(knife?45:(q?.arc||70)/2)*DEG,empower=!!a.status.empower;a.status.empower=false;
 const spell=knife&&a.weapon.def?.cls==='staff'?a.weapon.def:null,heat=1+.06*(a.melee.heat||0);
 const dmg=heat*(knife&&s.melee?55:s.meleeDamage*surplus(s.meleeCd/haste(a),def?.rpm||KNIFE))*damageMult(a,null,{empower}),kn=knife?1:s.knock,F=s.meleeKnock;let any=null,near=1e9;
 for(const v of G.actors.slice()){if(!v.alive||v===a||mates(a,v))continue;const c=V().set(v.pos.x,clamp(o.y+d.y*1.2,v.pos.y+.25,v.pos.y+v.height*.9),v.pos.z),to=c.clone().sub(o),dist=to.length();if(dist-v.radius>reach)continue;
  const off=Math.acos(clamp(to.dot(d)/Math.max(dist,.01),-1,1)),an=off-Math.asin(clamp(v.radius/Math.max(dist,v.radius),0,1));if(an>half&&dist>v.radius+.5)continue;if(!los(o,c)&&!(v.mode==='window'&&v.lane!=null))continue;       // through the planks of a window: they reach in, you reach out
  const flat=to.clone().setY(0).normalize();if(!flat.lengthSq())flat.set(d.x,0,d.z).normalize();
  const behind=s.backstab>0&&-Math.sin(v.yaw)*flat.x-Math.cos(v.yaw)*flat.z>.35,p=c.clone().addScaledVector(to.normalize(),-v.radius*.8);
  const by=style==='stab'&&!knife?tipped(a,v,off,dist)*TIP/92:knife&&v.horde&&!v.def?.solo?1.7:1;   // the tip of the spear is what hurts; one knife blow for a guest of round 1
  const got=damage(v,dmg*by*(behind?1+s.backstab:1),{a,def,pos:p,dir:flat,melee:true,kind:'melee',head:false,back:behind,knock:kn,throwBy:kn*KNOCK+1.5+F,up:F?3.4+F*.12:kn>=1.5?3:0});if(got&&spell&&v.alive)touch(a,v,spell,p,flat);if(dist<near){near=dist;any=v}}
 const w=G.world?.ray?.(o,d,reach+.2);
 if(style==='slam'){const p=V();if(any)p.copy(any.pos);else if(w)p.copy(w.point);else{p.copy(o).addScaledVector(d,reach*.8);const g=G.world?.ground?.(p.x,p.y+.5,p.z);if(g!=null&&p.y-g<2.6)p.y=g;else return}
  explode(p,def?.proj?.explode||2,dmg*.5,{a,def,skip:any,normal:UP,mult:.8});if(!any&&w)bus.emit('impact',{pos:w.point.clone(),normal:w.normal.clone(),def,a,melee:true,dir:d});return}
 if(!any&&w)bus.emit('impact',{pos:w.point.clone(),normal:w.normal.clone(),def,a,melee:true,dir:d})}

// ---------------------------------------------------------------- the shield
/** What raising it sets off (cards). Echo Guard runs this a second time. */
function guardPerks(a,s){
 if(s.blockReload)refill(a);
 if(s.blockEmpower)a.status.empower=true;
 if(s.blockBurst&&a.weapon.def)ring(a,s);
 if(s.blockBlink)blink(a,s.blockBlink);
 if(s.blockFrost)for(const v of G.actors)if(v!==a&&v.alive&&!mates(a,v)&&v.pos.distanceTo(a.pos)<=s.blockFrost)freeze(v,.75,2.6,a);
 if(s.blockPull)for(const v of G.actors){if(v===a||!v.alive||mates(a,v))continue;t1.copy(a.pos).sub(v.pos).setY(0);const d=t1.length();if(d>s.blockPull||d<1.3)continue;t1.divideScalar(d);v.vel.x=v.vel.z=0;shove(v,t1,Math.min(15,3+d)/(v.isMe?.7:1),2.4);v.lastHitBy=a;v.lastHitT=G.time}}
/** Radiant Guard: a ring of your own bullets. */
function ring(a,s){const def=a.weapon.def;mid(a,org);const o=org.clone(),r={...s,speed:clamp(s.speed,30,90),drop:s.drop*.25,pellets:1,pierce:s.pierce,sticky:0,cluster:0,pull:0},q=damageMult(a,null)*s.damage*.75;
 for(let i=0;i<s.blockBurst;i++){const y=a.yaw+TAU*i/s.blockBurst;launch(a,def,r,o,dir.set(-Math.sin(y),.02,-Math.cos(y)).normalize(),q,null,{life:1.4,explode:Math.min(s.explode,2.2)})}}
/** Blink Guard: jump along the way you move, never into a wall. */
function blink(a,m){const f=Math.hypot(a.vel.x,a.vel.z),I=a.intent;t1.set(a.vel.x,0,a.vel.z);
 if(f<1){const c=Math.cos(a.yaw),n=Math.sin(a.yaw);t1.set(-n*I.z+c*I.x,0,-c*I.z-n*I.x);if(t1.lengthSq()<.01)t1.set(-n,0,-c)}t1.normalize();const d=t1.clone();let go=m;
 for(const y of[.45,.95,1.45]){org.set(a.pos.x,a.pos.y+y*a.scale,a.pos.z);const w=G.world?.ray?.(org,d,m+a.radius,true);if(w)go=Math.min(go,w.dist-a.radius-.12)}
 if(go<.3)return;a.pos.addScaledVector(d,go);const g=G.world?.ground?.(a.pos.x,a.pos.y+1,a.pos.z);if(g!=null&&g>a.pos.y)a.pos.y=g+.02;bus.emit('dash',{a,blink:true,dist:go,dir:d})}
function stepShield(a,s,dt){const h=a.shield,I=a.intent;
 if(I.shield){I.shield=false;h.buf=.2}else h.buf=Math.max(0,(h.buf||0)-dt);
 if(h.on){if((h.t-=dt)<=0){h.on=false;h.t=0;h.cd=h.echo?h.left||0:s.blockCd;h.echo=false;bus.emit('shield',{a,on:false})}return}
 h.cd=Math.max(0,h.cd-dt);
 if(h.buf>0&&h.cd<=0&&playing()){h.buf=0;h.on=true;h.t=h.max=s.blockTime;bus.emit('shield',{a,on:true});guardPerks(a,s);
  if(s.blockEcho)after(.4+s.blockTime,()=>{if(!a.alive||h.on)return;h.left=Math.max(0,h.cd-a.stats.blockTime);h.echo=h.on=true;h.t=h.max=a.stats.blockTime;bus.emit('shield',{a,on:true,echo:true});guardPerks(a,a.stats)})}}

// ---------------------------------------------------------------- once per actor per step
/** Burning, poison, frost, regeneration, bubble: everything that ticks on a body. */
/** Burning, poison, frost, protection and stagger of one toy. stepWeapon does it for everybody with a gun; Zombies call it for the horde. */
export function stepBody(a,s,dt){const t=a.status;if(a.onGround||a.footY===undefined)a.footY=a.pos.y;a.protect=Math.max(0,a.protect-dt);a.stagger=Math.max(0,(a.stagger||0)-dt);a.knocked=Math.max(0,(a.knocked||0)-dt);a.flinch=damp(a.flinch||0,0,9,dt);
 if(t.frostT>0&&(t.frostT-=dt)<=0)t.frost=0;
 if(s.bubble>0&&!(t.bubble>0)&&(t.bubbleT=(t.bubbleT||0)+dt)>=s.bubble){t.bubble=1;t.bubbleT=0}
 if(s.regen)heal(a,s.regen*dt,true);
 if(endless(a)&&a.hp<a.maxHp&&G.time-(a.hurtT??-9)>1.2)heal(a,a.maxHp*.8*dt,true);
 if(t.burn>0||t.poison>0){t.tick=(t.tick||0)+dt;if(t.tick>=.4){const k=t.tick;t.tick=0;
   if(t.burn>0){const n=Math.min(k,t.burn);t.burn-=k;if(t.burn<=0)t.burn=0;damage(a,(t.burnDps||8)*n,{a:t.burnBy||null,def:t.burnDef||null,kind:'burn',pos:mid(a,V())});if(!t.burn)t.burnDps=0}
   if(a.alive&&t.poison>0){const n=t.poisonT>k?t.poison*k/t.poisonT:t.poison;t.poison-=n;t.poisonT-=k;if(t.poison<.05)t.poison=0;damage(a,n,{a:t.poisonBy||null,def:t.poisonDef||null,kind:'poison',pos:mid(a,V())})}}}
 // Head Stomp: come down on somebody's head.
 if(s.stomp&&a.vel.y<-1.5&&!a.onGround&&playing())for(const v of G.actors){if(v===a||!v.alive||mates(a,v))continue;const y=a.pos.y-(v.pos.y+v.height),r=a.radius+v.radius+.15;
  if(y>.3||y<-.55*v.scale+a.vel.y*dt||(a.pos.x-v.pos.x)**2+(a.pos.z-v.pos.z)**2>r*r)continue;
  a.pos.y=Math.max(a.pos.y,v.pos.y+v.height);a.vel.y=10.5;a.jumps=1;a.protect=Math.max(a.protect,.1);damage(v,s.stomp*damageMult(a,v)*tough(v,240),{a,pos:V().set(v.pos.x,v.pos.y+v.height,v.pos.z),dir:V().set(0,-1,0),melee:true,kind:'stomp',knock:0});bus.emit('jump',{a,n:1,stomp:true});break}}
export function stepWeapon(a,dt){if(!a?.alive||!(dt>0))return;const w=a.weapon,I=a.intent;
 if(!a.stats)refreshStats(a);let s=a.stats;
 stepBody(a,s,dt);if(!a.alive)return;
 if(I.slot>=0){const id=a.slots[I.slot];I.slot=-1;if(id&&id!==w.def?.id&&giveWeapon(a,id))s=a.stats}
 const def=w.def,want=!!I.ads&&def&&w.equip>=.6&&a.melee.t<0&&w.reload<0;
 a.ads=clamp(a.ads+(want?dt/(def?.cls==='sniper'||def?.cls==='heavy'?.24:.16):-dt/.13),0,1);
 {const up=!!(s.melee&&def&&(want||a.ads>.5));if(up){a.guardT=a.guard?(a.guardT||0)+dt:Math.abs(G.time-(a.guardAt??-9))<REST?9:0;a.guardAt=G.time}a.guard=up}   // the parry starts with the press, not when the arm is up
 a.zoomFov=1+((s.melee?def?.zoom||1:s.zoom)-1)*smooth(a.ads);
 stepShield(a,s,dt);stepMelee(a,def,s,dt);
 if(!a.alive||!def)return;
 if(s.melee){w.cool=0;w.reload=-1;w.fireT=Math.max(0,w.fireT-dt/.15);w.spin=damp(w.spin,a.melee.t>=0?1:0,10,dt);w.equip=Math.min(1,w.equip+dt/Math.max(.05,def.equip||.25));I.reload=false}
 else stepGun(a,def,s,dt)}

// ---------------------------------------------------------------- events
/** A body runs into a body (movement.js says so, at most once per pair and .6 s): damage, throw m/s, lift m/s. The runner's own speed is movement's business. */
const BUMP={slide:[15,7,3.6],dash:[15,7,3.6],stomp:[20,5,2.4]};
bus.on('bump',e=>{const {a,v}=e||{},b=BUMP[e?.kind];if(!b||!a?.alive||!v?.alive||a===v||mates(a,v))return;
 const f=V().set(a.vel.x,0,a.vel.z),to=V().copy(v.pos).sub(a.pos).setY(0);if(f.lengthSq()>1)f.normalize();else f.set(0,0,0);if(to.lengthSq()>1e-4)f.addScaledVector(to.normalize(),.6);if(f.lengthSq()<1e-4)f.set(-Math.sin(a.yaw),0,-Math.cos(a.yaw));f.normalize();
 const pos=e.pos?.clone?.()||mid(v,V());
 if(v.isMe&&a.bot&&!a.isMe&&!v.shield.on&&!/hard|brutal/.test(a.bot.level||G.match?.difficulty||'')){if(v.protect>0||ghost(v)||v.status.bubble>0)return;shove(v,f,b[1],b[2]);v.flinch=1;v.lastHitBy=a;v.lastHitT=G.time;return}      // easy and normal: a rival who runs into a person pushes, but takes no health
 damage(v,(v.horde?40*tough(v,240):b[0]),{a,def:null,pos,dir:f,kind:'bump',knock:0,throwBy:b[1],up:b[2]})});
bus.on('slam',e=>{const a=e?.a,s=a?.stats;if(a?.alive&&s?.slam)explode(e.pos||a.pos,3.8,s.slam*damageMult(a,null),{a,def:null,color:0xffc36b,normal:UP,wave:true,tough:240})});
/** Fresh hands on every spawn (match has set health and cards). */
bus.on('spawn',e=>{const a=e?.a;if(!a)return;const w=a.weapon,t=a.status;Object.assign(t,{burn:0,burnDps:0,poison:0,poisonT:0,frost:0,frostT:0,tick:0});
 a.footY=a.pos.y;a.shield.on=a.shield.echo=false;a.shield.t=a.shield.cd=a.shield.buf=0;a.melee.t=-1;a.melee.cd=a.melee.buf=a.melee.lunge=a.melee.heat=0;a.guard=false;a.guardAt=t.reactT=t.frostAt=-9;a.ghostT=0;a.ads=0;a.stagger=a.knocked=a.flinch=0;a.hurtT=-9;a.lastHitBy=null;
 if(w.def&&a.stats)Object.assign(w,{ammo:a.stats.mag,reload:-1,cool:0,spin:0,fireT:0,bloom:0,shots:0,burstLeft:0,buf:0,equip:0})});
