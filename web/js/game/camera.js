// The eyes of the game: first-person view, view kicks, shake, freeze frames, slow motion, death camera and victory orbit.
// Rule: a shot really turns the player's aim (recoil() moves actor.yaw/pitch, so bullets always go to the middle of the ring) and then
// gives 90% of it back. Everything else about a shot (roll, push, field of view, shake) moves only the picture.
// One rig per person at the screen. Angles are written the way the setting is: degrees across a 16:9 picture; verticalFov() fits them to any view.
// Zombies (a.low, a.down, a.out, G.Z.lost, all written by zombies/downs.js, all empty in the other modes): lying on your side, watching a friend's back, the ride over the lost map.
// Several views: half the size, half the shake (view.size), nobody's hit stops the world, everybody sees the same winner.
import {Vector3,Quaternion,Matrix4} from 'three';
import {bus,clamp,damp,lerp,smooth,easeOut,wrapPi,Spring,DEG,TAU} from '../util.js';
import {G} from './state.js';

// ---------------------------------------------------------------- tuning (metres, seconds, degrees where it says deg)
const T={
 stepRate:15, stepMax:.55, eyeRate:20,                                 // stairs and crouch smoothing
 sprintFov:3.5, speedFov:6.5, slideFov:2.5, dashFov:6, padFov:6, wideMax:12,   // deg on top of settings.fov, and the most they add up to
 slideRoll:3.5, wallRoll:12, strafeRoll:.9, stepRoll:.24,              // deg; stepRoll: a sprint rocks from foot to foot
 landDip:.2, landPitch:1.1,                                            // at a 15 m/s landing
 kickRoll:.6, kickFov:1.1, kickBack:.021, kickShake:.15,               // per point of weapon kick (the climb is the weapon's own recoil:[up,side] in deg)
 slowGun:.3,                                                           // guns with a long wait between shots (a pump, a fireball) hit the view up to this much harder
 heaveBack:.03,                                                        // slow second push of big guns, per point above 1
 climbIn:38, climbOut:7, climbKeep:.1, climbMax:7,                     // recoil: how fast it hits, how fast it settles, the part that stays, where a long burst stops climbing (deg)
 shakePitch:.8, shakeRoll:3.6, shakePos:.075, shakeRate:15, shakeFade:1.7,
 koStop:.05, heavyStop:.025, clashStop:.05, wallStop:.03, slashStop:.045, slamStop:.06, meleeKoStop:.06, heavyDmg:60,
 deadDist:4.3, deadNear:2.5, winDist:5, winFit:.84, winSpan:66,          // deadNear: the lens never comes closer to your own toy than this; winFit: how much of the free part of the picture a standing winner fills, winSpan: deg across
  lastDist:3.3, lastRise:.24,                 // lastDist: behind the shoulder of whoever made the last knockout
 manyFov:8,                                                            // from three views on: this much tighter (deg across), so a rival is not a dot on a quarter of a television
 lieRoll:13, liePitch:7, lieSway:1.5, lastSeconds:10,                   // on the floor: how far the view leans over, how much sky you see while you drop, breathing (deg), when the heart starts to pound
 backDist:3, backRise:.2, backSide:.42, rideCut:2.3};                  // a friend's back: distance, angle above, over which shoulder; the ride: seconds near the fallen before the wide shot

/** A spring you kick by the height you want it to reach. w = speed (rad/s), z = damping (1 = no bounce). */
class Kick extends Spring{
 constructor(w,z,max){super(w*w,2*z*w);const q=Math.sqrt(Math.max(1e-4,1-z*z));this.g=w*Math.exp(z/q*Math.acos(Math.min(z,.99995)));this.max=max}
 to(peak){this.v=clamp(this.v+peak*this.g,-this.max*this.g,this.max*this.g)}
 set(x=0){super.set(x)}
}
/** Smooth noise -1..1, one lane per seed. */
const hash=(i,s)=>{const x=Math.sin(i*127.1+s*311.7)*43758.5453;return(x-Math.floor(x))*2-1};
const noise=(t,s)=>{const i=Math.floor(t),f=t-i;return clamp(1.6*lerp(hash(i,s),hash(i+1,s),f*f*(3-2*f)),-1,1)};
/** The setting (degrees across at 16:9) -> vertical degrees for a view of this shape. Wider pictures see more at the sides. Narrower ones (2 people side by side, 6 in a grid,
 *  a phone held upright) keep the angle from corner to corner: a little less at the sides, a little more above and below, never a pipe and never a fish eye. */
const WIDE=16/9;
export const verticalFov=(h,aspect)=>{const a=aspect||WIDE,t=Math.tan(clamp(h,20,150)*DEG/2);return clamp(2*Math.atan(a>=WIDE?t/WIDE:t*Math.hypot(1,1/WIDE)/Math.hypot(1,a))/DEG,15,105)};
/** How much further back a camera must stand in a narrow view to show the same width as at 16:9. */
const reach=aspect=>{const a=Math.min(aspect||WIDE,WIDE);return Math.min(2,Math.hypot(1,a)/(a*Math.hypot(1,1/WIDE)))};

const gap=e=>e.a.stats?.interval||60/(e.def?.rpm||300);     // seconds between this gun's shots
const V=()=>new Vector3(),v1=V(),v2=V(),v3=V(),v4=V(),UP=new Vector3(0,1,0),M=new Matrix4(),Q=new Quaternion();
const shakeSetting=()=>{const s=+(G.settings?.shake??1);return Number.isFinite(s)?clamp(s>3?s/100:s,0,2):1};   // 0..1, or percent
const bodyOf=(a,out)=>{const p=a.puppet,c=!a.alive&&(p?.center||p?.focus);if(c?.isVector3&&Number.isFinite(c.x)&&c.distanceToSquared(a.pos)<1600)return out.copy(c);const r=p?.root?.position;
 if(r&&!a.alive&&Number.isFinite(r.x))return out.copy(r).setY(r.y+.5*(a.scale||1));return out.copy(a.pos).setY(a.pos.y+(a.alive?.62*(a.height||1.65):.5*(a.scale||1)))};

/** The free part of the picture for the winner, as parts of the screen height from the top: under the ribbon, above the cards. ui/results.js measures it, the camera keeps the winner whole inside, however high the jump. */
export const stand={top:.26,bottom:.95};
/** How tall a toy really is on screen, with ears, hair and hat (its height for collisions ends at the head): some points of every mesh, only once per podium. */
export function tall(a){const s=a.scale||1,root=a.puppet?.root;let top=1.8*s;try{root?.updateMatrixWorld(true);root?.traverseVisible(o=>{const n=o.isMesh&&o.geometry?.attributes?.position?.count;if(!n||o.material?.transparent)return;for(let i=0;i<n;i+=Math.max(1,n/300|0)){o.getVertexPosition(i,v1).applyMatrix4(o.matrixWorld);if(Math.hypot(v1.x-a.pos.x,v1.z-a.pos.z)<.45*s)top=Math.max(top,v1.y-a.pos.y)}})}catch{}
 return Math.min(top+.06,2.75*s)}

const rigs=[],first=()=>rigs.find(r=>r.seat===G.seats[0]);
/** Shake the view: .2 a nudge, .5 a close bang, 1 the most. Everybody at the screen, or only one toy's view. */
export function shake(amount,a){for(const r of rigs)if(r.me&&(!a||r.me===a))r.shake(amount)}
/** Freeze the world for a moment (real seconds). One at a time: the longer one wins. Never in split screen: one person's hit must not stop the others. */
export function hitstop(sec,scale=.04){first()?.hitstop(sec,scale)}
/** Slow motion (one person only, like hitstop): hold at scale for sec real seconds, then ease back to normal over ease seconds. */
export function slowmo(scale,sec,ease=.4){first()?.slowmo(scale,sec,ease)}

export class CameraRig{
 constructor(seat=G.seats[0]){rigs.push(this);this.seat=seat;                  // whose eyes these are
  this.third=false;                                                    // true while we look at our own toy from outside
  this.mode='eye';this.t=0;                                            // eye | dead | win | back (a friend's back) | ride (the night is lost), and seconds in it
  this.lieSide=1;this.thud=false;this.lieP=0;this.beatT=0;this.friend=null;this.box=null;
  this.trauma=0;this.goo=0;this.fuse=1;this.clock=0;this.speedFov=0;this.roll=0;this.step=0;this.climb=0;this.eye=1.42;this.ads=0;this.show=null;this.side=1;this.slideSide=this.foot=1;this.sinceShot=9;this.shotTime=-1;
  this.kr=new Kick(26,.6,5*DEG);this.kf=new Kick(26,.8,9);this.kb=new Kick(30,.8,.09);   // shots
  this.hb=new Kick(13,.9,.12);           // slow heave of big guns
  this.fp=new Kick(20,.75,2.2*DEG);this.fr=new Kick(15,.55,6*DEG);this.sx=new Kick(18,.7,.1);this.sz=new Kick(18,.7,.1);  // being shoved
  this.dip=new Kick(13,.62,.3);this.dp=new Kick(16,.75,2*DEG);this.boost=new Kick(9,.85,14);                              // landings; dash and pads
  this.springs=[this.kr,this.kf,this.kb,this.hb,this.fp,this.fr,this.sx,this.sz,this.dip,this.dp,this.boost];
  this.last=V();this.lastVy=0;this.lastGround=false;this.safe=V();this.fresh=true;
  this.from=V();this.fromQ=new Quaternion();this.fromFov=60;this.pivot=V();this.dist=0;this.yaw=0;this.wide=false;this.void=false;this.killer=null;
  this.stop={t:0,scale:1,cool:0};this.slo={t:0,scale:1,ease:.4,len:.4};this.wrote=1;
  this.rc={up:0,back:0,pend:0,side:0,after:null};this.kickX=this.kickY=0;                                                 // recoil in radians: applied, still to give back, still to come; this frame's turn (the gun on screen reads it)
  this.listen()}

 get me(){return this.seat.actor}
 get cam(){return this.seat.camera}
 /** 1 = the whole screen, .7 = half of it, .5 = a quarter, .4 = a sixth. */
 get size(){const v=this.seat.view;return v?Math.sqrt(v.w*v.h):1}
 /** Kicks that belong to your own hands shrink less than shaking does: you still have to feel your gun on a sixth of a TV. */
 get feel(){return .55+.45*this.size}

 // -------------------------------------------------------------- public tools
 shake(n){this.trauma=clamp(this.trauma+n,0,1)}
 hitstop(sec,scale=.04){if(G.seats.length>1)return;if(this.stop.cool>0&&this.stop.t<=0)return;if(sec>this.stop.t){this.stop.t=sec;this.stop.scale=scale}this.stop.cool=sec+.09}
 slowmo(scale,sec,ease=.4){if(G.seats.length>1)return;Object.assign(this.slo,{t:sec+ease,scale,ease:Math.max(.01,ease),len:sec})}
 /** Forget every kick and start clean in the player's eyes (spawn, new match, teleport). */
 reset(){for(const s of this.springs)s.set(0);Object.assign(this.rc,{up:0,back:0,pend:0,side:0,after:null});this.kickX=this.kickY=0;this.trauma=this.speedFov=this.roll=this.step=this.climb=0;this.goo=0;this.fresh=true;this.mode='eye';this.t=0;this.third=this.thud=false;this.lieP=0}

 // -------------------------------------------------------------- what the world does to the view
 listen(){const me=a=>!!a&&a===this.me,on=(n,f)=>bus.on(n,e=>e&&f(e));
  on('shot',e=>{if(!me(e.a)||e.def?.cls==='melee'||this.shotTime===G.time)return;this.shotTime=G.time;
   const k=e.def?.kick??1,rest=Math.min(this.sinceShot,gap(e)),soft=clamp(rest/.12,.6,1),slow=clamp(rest/.6,0,1),w=1+T.slowGun*clamp((gap(e)-.2)/.6,0,1),z=this.zoomScale()*(1-.35*this.ads),K=k*soft*w;this.sinceShot=0;
   this.side=Math.random()<.7?-this.side:this.side;                    // mostly left, right, left, right
   this.recoil(e.def,k);this.kr.to(T.kickRoll*K*z*this.side*DEG);this.kf.to(T.kickFov*K*(1-.5*this.ads));this.kb.to(T.kickBack*K);
   this.trauma=Math.max(this.trauma,Math.min(.62,this.trauma*.6+T.kickShake*(.6+k)*soft*w*(1-.4*this.ads)));   // one bang jolts, a burst rattles, neither piles up
   if(k>1)this.hb.to(T.heaveBack*(k-1)*slow*w)});
  on('hit',e=>{if(me(e.v)&&e.dmg>0)this.shoved(e.dir,clamp(e.dmg/45,e.dmg<8?.03:.18,1.3)*(e.melee?1.35:1));   // burn and poison ticks barely nudge
   if(!me(e.a)||me(e.v))return;const d=e.dmg||0;
   if(e.killed){this.kf.to(-3);return}                                 // the ko event does the freeze
   if(e.melee){this.hitstop(e.def?.melee?.style==='slam'?T.slamStop:T.slashStop);this.shake(.16);this.kr.to(1.1*this.side*DEG);this.kf.to(-1.6)}
   else if(d>=T.heavyDmg&&e.kind!=='burn'&&e.kind!=='poison'){this.hitstop(T.heavyStop,.08);this.shake(.08)}});
  on('ko',e=>{if(me(e.v)){this.killer=e.a&&e.a!==e.v?e.a:null;this.shake(.5);return}
   if(me(e.a)){this.hitstop(e.melee?T.meleeKoStop:T.koStop);this.shake(e.melee?.28:.18)}});
  on('explode',e=>{if(!e.pos||!this.me)return;const r=e.r||3,d=v1.copy(e.pos).sub(this.cam.position).length(),near=clamp(1-(d-r*.4)/(r*2.6+4),0,1);if(near<=0)return;
   const big=clamp(r/3.2,.55,1.3)*near**1.4;this.shake(.8*big);if(this.mode==='eye'&&d>.05)this.shoved(v1.multiplyScalar(-1/d),1.1*big)});
  on('land',e=>{if(!me(e.a))return;const s=clamp(((e.speed||0)-2)/13,0,1.35);if(s<=0)return;const m=this.motion();
   this.dip.to(-(.018+T.landDip*s)*m*Math.min(1.3,this.me.scale||1));this.dp.to(-T.landPitch*s*this.zoomScale()*m*DEG);if(s>.6)this.shake(.3*(s-.6))});
  on('jump',e=>{if(!me(e.a))return;const m=this.motion();this.dip.to((e.n>1?-.045:-.03)*m);if(e.n>1)this.boost.to(1.5*m)});
  on('walljump',e=>{if(me(e.a)){this.kr.to(-2*(this.me.wall?.side||1)*this.motion()*DEG);this.boost.to(2.5*this.motion())}});
  on('step',e=>{if(me(e.a)){const s=this.me.sprint?1:.55;this.dip.to(-.011*s*this.motion()*(1-this.ads));if(this.me.sprint)this.fr.to((this.foot=-this.foot)*T.stepRoll*this.motion()*(1-this.ads)*DEG)}});   // footsteps you feel more than see
  on('dash',e=>{if(!me(e.a))return;const m=this.motion();this.boost.to(T.dashFov*m);this.kr.to(-this.local(this.me.vel,v2).x/26*2.4*m*DEG)});
  on('pad',e=>{if(me(e.a)){this.boost.to(T.padFov*this.motion());this.dip.to(-.13*this.motion())}});
  on('slam',e=>{if(!e.pos||!this.me)return;const n=clamp(1-e.pos.distanceTo(this.cam.position)/9,0,1);this.shake((me(e.a)?.6:.5)*n);if(me(e.a)){this.dip.to(-.26*this.motion());this.hitstop(.04)}});
  on('slide',e=>{if(!me(e.a)||!e.on)return;const x=this.local(this.me.vel,v2).x;this.slideSide=Math.abs(x)>2?-Math.sign(x):-this.slideSide;this.dip.to(-.05*this.motion())});
  on('swing',e=>{if(me(e.a)){const slam=e.def?.melee?.style==='slam';this.kr.to((slam?-.8:1.5)*this.side*this.motion()*DEG);this.kf.to(-1.2);this.side=-this.side}});
  on('block',e=>{if(me(e.a)){this.kb.to(.05);this.shake(.16);this.kr.to(1.2*this.side*DEG)}
   else if(me(e.by)&&(e.melee??(this.me.melee?.t>=.25&&e.a.pos.distanceTo(this.me.pos)<4.5))){this.hitstop(T.clashStop);this.shake(.25);this.kb.to(.06);this.kr.to(-2.2*this.side*this.motion()*DEG);this.kf.to(1.5)}});   // your blade on a shield: thrown back
  on('impact',e=>{if(me(e.a)&&e.melee){this.hitstop(T.wallStop);this.shake(.14);this.kb.to(.03);this.kr.to(-1.3*this.side*this.motion()*DEG)}});
  on('stuck',e=>{if(me(e.v)){if(e.pos)this.shoved(v1.copy(this.me.pos).setY(this.me.pos.y+1).sub(e.pos).normalize(),.45);this.goo=this.fuse=Math.max(.2,e.fuse||1)}});   // splat; then the picture trembles as long as the fuse burns
  on('frozen',e=>{if(me(e.v)){this.kf.to(-2.2);this.shake(.12)}});
  on('bump',e=>{const by=me(e.a);if(!by&&!me(e.v))return;const n=clamp((e.speed||10)/18,.35,1.1)*(e.kind==='run'?.5:1);if(by){this.shake(.14*n);this.kf.to(-1.5*n);this.fp.to(-.8*n*this.motion()*DEG)}   // body on body: a jolt for the one who runs, a shove for the one who stands
   else this.shoved(e.a?.pos?v1.copy(this.me.pos).sub(e.a.pos).setY(0).normalize():null,.8*n)});
  on('reloaded',e=>{if(me(e.a))this.dip.to(-.012*this.motion())});     // the gun lands back in your paw
  on('z:down',e=>{if(me(e.a)){this.thud=false;this.lieSide=this.side;this.shake(.5);this.kr.to(3*this.side*this.motion()*DEG)}});
  on('spawn',e=>{if(me(e.a)&&!e.podium&&G.phase!=='over'){this.reset();this.boost.to(-6*this.motion())}});
  on('levelready',()=>{this.reset();this.show=null;this.calm()});on('menu',()=>{this.reset();this.show=null;this.calm()});
  on('finalko',e=>{this.slowmo(.2,.85,.5);                              // the winning knockout, enjoyed slowly (alone at the screen)
   if(e.a&&e.v&&e.a!==e.v&&!me(e.a)&&G.mode!=='zombies')this.show={who:e.a,at:null,last:e.v}});   // and if it was not yours, you see who did it, and to whom
  on('matchend',e=>{const who=e.winner||G.match?.leader||this.me;this.mode='';this.show={who,at:(e.podium?.pos||who.pos).clone(),yaw:e.podium?.yaw}});
  on('vault',e=>{if(me(e.a)){this.climb=.12;this.dip.to(-.06*this.motion());this.kr.to(1.6*this.side*this.motion()*DEG)}})}
 /** Pushed along dir (world): the view rocks away from it. Mostly roll, so you can still shoot back. */
 shoved(dir,n){if(!dir)dir=v3.set(0,0,0);const l=this.local(dir,v2),z=this.zoomScale()*(1-.4*this.ads);
  this.fr.to(-l.x*2.6*n*z*DEG);this.fp.to((l.z>0?1:-.6)*Math.abs(l.z)*1.1*n*z*DEG);this.sx.to(l.x*.05*n);this.sz.to(l.z*.05*n);this.shake(.2*n)}
 /** World direction -> what the player calls right (x), up (y), backward (z). */
 local(d,out){const y=this.me?.yaw||0,c=Math.cos(y),s=Math.sin(y);return out.set(d.x*c-d.z*s,d.y||0,d.x*s+d.z*c)}
 motion(){return Math.min(1,shakeSetting())}
 zoomScale(){return clamp(this.me?.zoomFov||1,.15,1)}                     // through a scope the same angle looks bigger

 // -------------------------------------------------------------- recoil
 /** A shot throws the aim up and a little to one side. Long bursts climb less and less, so an automatic gun ends in a rattle, not in the sky. */
 recoil(def,k){const r=def?.recoil||[k*.9,k*.25],R=this.rc,S=.35+.65*Math.min(1.4,shakeSetting()),a=.75+.25*(1-this.ads),c=clamp(1-(R.up+R.back)/(T.climbMax*DEG),.12,1);
  R.pend+=r[0]*DEG*S*a*c*(.9+Math.random()*.2);R.side+=(Math.random()*2-1)*r[1]*DEG*S*a}
 /** Turn the aim: in fast, wait until the gun is quiet, back slowly. What the player already pulled down is theirs and is not taken again. */
 settle(a,dt){const R=this.rc;this.kickX=this.kickY=0;if(!R.up&&!R.back&&!R.pend&&!R.side){R.after=null;return}
  if(R.after!=null){let down=Math.max(0,R.after-a.pitch);const t=Math.min(down,R.back);R.back-=t;R.up=Math.max(0,R.up-(down-t))}
  let y=0,x=0;if(Math.abs(R.pend)+Math.abs(R.side)>2e-5){const k=1-Math.exp(-T.climbIn*dt);y=R.pend*k;x=R.side*k;R.pend-=y;R.side-=x;R.up+=y;if(R.pend+Math.abs(R.side)<4e-5){R.pend=R.side=0}}
  else R.pend=R.side=0;
  const quiet=Math.max(.12,a.stats?.auto?1.3*(a.stats?.interval||0):0);
  if(this.sinceShot>quiet&&R.up>0){R.back=Math.min(R.back+R.up*(1-T.climbKeep),6*DEG);R.up=0}
  if(R.back>0){const s=Math.min(R.back,R.back*T.climbOut*dt+.5*DEG*dt);R.back-=s;y-=s;if(R.back<1e-6)R.back=0}
  const p=clamp(a.pitch+y,-1.54,1.54);this.kickY=p-a.pitch;this.kickX=x;a.pitch=p;a.yaw+=x;R.after=p}

 // -------------------------------------------------------------- time
 calm(){this.stop.t=this.stop.cool=this.slo.t=0;if(G.slow===this.wrote)G.slow=1;this.wrote=1}
 time(dt){const s=this.stop,o=this.slo;let f=1;s.cool=Math.max(0,s.cool-dt);
  if(o.t>0){f=o.t>o.ease?o.scale:lerp(1,o.scale,smooth(o.t/o.ease));o.t-=dt}
  if(s.t>0){f=Math.min(f,s.scale);s.t-=dt;if(s.t<.002)s.t=0}
  if(f!==1||this.wrote!==1){if(G.slow!==this.wrote&&G.slow!==1&&this.wrote===1){return}   // someone else is slowing time: leave it to them
   G.slow=this.wrote=f}}

 // -------------------------------------------------------------- every frame, real seconds
 update(dt){const cam=this.cam,a=this.me;if(!cam||!a||!(dt>0))return;dt=Math.min(dt,.1);
  if(this.seat===G.seats[0])this.time(dt);this.clock+=dt;this.sim=clamp(G.time-(this.lastTime??G.time),0,.12);this.lastTime=G.time;this.sinceShot+=this.sim;this.t+=dt;
  for(const s of this.springs)s.update(dt);
  this.trauma=Math.max(0,this.trauma-dt*T.shakeFade*(.35+this.trauma));
  if(this.goo>0){this.goo-=this.sim;this.trauma=Math.max(this.trauma,.12+.3*clamp(1-this.goo/this.fuse,0,1))}
  if(a.jet)this.trauma=Math.max(this.trauma,.24);                      // a jetpack rumbles
  if(G.phase!=='over')this.show=null;
  const mode=this.show?'win':G.Z?.lost?'ride':a.out?'back':!a.alive&&G.phase!=='countdown'&&G.phase!=='loading'?'dead':'eye';
  if(mode!==this.mode)this.enter(mode,a,cam);
  cam.rotation.order='YXZ';
  if(mode==='eye'){this.settle(a,dt);this.eyeView(a,cam,dt)}else if(mode==='back')this.back(a,cam,dt);else if(mode==='ride')this.ride(a,cam,dt);else this.outside(a,cam,dt);
  cam.updateMatrixWorld()}
 setFov(cam,f){if(Math.abs(cam.fov-f)>.005||cam.aspect!==this.aspect){cam.fov=f;this.aspect=cam.aspect;cam.updateProjectionMatrix()}}
 /** Shake for this frame: out.x pitch, out.y yaw, out.z roll (radians); this.off = metres in view space. */
 rattle(out,k=1){const s=this.trauma*this.trauma*shakeSetting()*this.size*k,t=this.clock*T.shakeRate,p=T.shakePitch*DEG*s;
  this.off=(this.off||V()).set(noise(t,4)*T.shakePos*s,noise(t,5)*T.shakePos*s,0);return out.set(noise(t,1)*p,noise(t,2)*p,noise(t*.9,3)*T.shakeRoll*DEG*s)}

 eyeView(a,cam,dt){const S=shakeSetting(),m=Math.min(1,S),K=S*this.feel,sc=a.scale||1,grounded=!!a.onGround,tight=a.eye||1.42*sc;
  if(this.fresh||this.last.distanceToSquared(a.pos)>9){this.fresh=false;this.step=0;this.eye=tight;this.ads=a.ads||0}      // spawned or teleported: no gliding
  else{const dx=a.pos.x-this.last.x,dy=a.pos.y-this.last.y,dz=a.pos.z-this.last.z,n=a.groundNormal;
   // Height the ground slope or the fall explains; anything more is a kerb, a stair or a vault, and the eye glides over it.
   if(grounded&&this.lastGround){const want=n&&n.y>.3?-(n.x*dx+n.z*dz)/n.y:0,ex=dy-want;if(Math.abs(ex)>.012)this.step-=ex}
   else{const up=this.climb>0,ex=up?dy:dy-Math.max(this.lastVy,a.vel.y)*this.sim;if(ex>(up?.02:.14))this.step-=ex}
   this.step=clamp(this.step,-T.stepMax*sc,T.stepMax*sc);
   this.step*=Math.exp(-(T.stepRate+Math.abs(this.step)*14)*dt)}
  this.climb-=dt;this.last.copy(a.pos);this.lastVy=a.vel.y;this.lastGround=grounded;if(grounded)this.safe.copy(a.pos);
  this.eye=damp(this.eye,tight,T.eyeRate,dt);this.ads=a.ads||0;
  const ads=smooth(this.ads),zoom=clamp(a.zoomFov||1,.1,1.2),zs=this.zoomScale(),hip=1-.75*ads,l=this.local(a.vel,v1);
  // Lean: wall run away from the wall, slide to one side, a breath of tilt when strafing.
  let lean=-clamp(l.x/10,-1.3,1.3)*T.strafeRoll;if(a.wall?.on)lean=(a.wall.side||1)*T.wallRoll;else if(a.slide?.on)lean=this.slideSide*T.slideRoll;else lean+=(a.wall?.lean||0)*T.wallRoll*.35;
  this.roll=damp(this.roll,lean*DEG*m*this.feel*(1-.6*ads),a.wall?.on?9:8,dt);
  // Field of view: opens with speed. Fast in, slow out.
  const sp=Math.hypot(l.x,l.z),fall=Math.max(0,-a.vel.y-9)*.35;let want=clamp((sp-10.5)/3,0,1)*(l.z<0?T.sprintFov:T.sprintFov*.4)+clamp((sp+fall-13.5)/11,0,1)*T.speedFov+(a.slide?.on?T.slideFov:0);
  this.speedFov=damp(this.speedFov,want*m,want>this.speedFov?9:5,dt);
  const set=clamp((+(G.settings?.fov)||85)-(G.seats.length>2?T.manyFov:0),50,130),room=clamp((135-set)/50,.3,1);                                           // who already looks wide needs less widening
  let f=clamp(verticalFov(set+Math.min(T.wideMax,this.speedFov+this.boost.x)*room*hip,cam.aspect)+this.kf.x*Math.min(1,.4+S*.6)*this.feel*zs,20,110);
  f=2*Math.atan(Math.tan(f*DEG/2)*zoom)/DEG;this.setFov(cam,f);
  // Direction: the player's aim plus kicks.
  const r=this.rattle(v2,zs*(1-.45*ads)),k=K;
  const low=a.low||0,lie=low||this.lieP?this.lying(a,low,dt):0;
  const pitch=clamp(a.pitch+this.fp.x*Math.min(1.2,.35+k*.65)+this.dp.x+r.x+this.lieP,-1.565,1.565),rot=this.roll+(this.kr.x+this.fr.x)*k+r.z+lie;
  cam.rotation.set(pitch,a.yaw+r.y,rot);
  // Position: feet, smoothed eye height, dips, and pushes in view space. The eye never leaves the body or enters a ceiling.
  const px=this.sx.x*k+this.off.x,pz=(this.kb.x+this.hb.x)*this.feel*(1-.4*ads)+this.sz.x*k,lim=(a.radius||.4)*.45;
  v3.set(clamp(px,-lim,lim),this.off.y,clamp(pz,-lim,lim)).applyEuler(cam.rotation);
  let h=this.eye+this.step+this.dip.x+v3.y;h=clamp(h,Math.min((.45-.15*low)*sc,tight-.14*low),(a.height||1.65*sc)+.1);
  if(h>tight+.04&&G.world?.ray){v4.set(a.pos.x,a.pos.y+tight*.8,a.pos.z);const hit=G.world.ray(v4,UP,h-tight*.8+.15);if(hit)h=Math.max(tight,tight*.8+hit.dist-.15)}
  cam.position.set(a.pos.x+v3.x,a.pos.y+h,a.pos.z+v3.z);this.third=false}

 /** On the floor (low 0..1): leaned over to one side, breathing; for a moment you see the ceiling while you drop, and it ends with a thud. In the last seconds the picture beats like a heart. Returns the roll. */
 lying(a,low,dt){const m=.4+.6*this.motion(),d=a.down,z=1-.6*(a.ads||0);if(d&&!this.thud&&low>.96){this.thud=true;this.shake(.4);this.dip.to(-.1*m);this.fr.to(-2.5*this.lieSide*DEG)}
  if(!d&&this.thud){this.thud=false;this.boost.to(-3*this.motion())}
  this.lieP=damp(this.lieP,d&&!this.thud?T.liePitch*DEG*m:0,d&&!this.thud?9:6,dt);if(Math.abs(this.lieP)<1e-5)this.lieP=0;
  const left=d&&!d.self&&!d.help?clamp(1-d.t/T.lastSeconds,0,1):0;if(left>0&&(this.beatT+=dt*(1+.7*left))>1){this.beatT=0;this.kf.to(-(.8+1.6*left)*this.motion());this.dip.to(-.012*m)}
  return low*(this.lieSide*T.lieRoll*m+(T.lieSway+2*left)*noise(this.clock*.55,7)*m)*z*DEG}

 // -------------------------------------------------------------- outside views
 /** Out until the round ends: over the shoulder of a friend (a.out.watch; downs.js changes it when you pull the trigger). Never inside a wall. */
 back(a,cam,dt){const b=a.out?.watch;this.third=true;if(!b){this.setFov(cam,verticalFov(85,cam.aspect));return}
  const s=b.scale||1,low=b.low||0,top=v4.copy(b.pos).setY(b.pos.y+lerp(1.5,.75,low)*s);if(this.friend!==b){const was=this.friend;this.friend=b;this.yaw=b.yaw;this.pivot.copy(top);this.rise=b.pitch*.5;this.dist=1;if(was)this.t=9}      // the next friend: a clean cut
  if(this.pivot.distanceToSquared(top)>36)this.pivot.copy(top);else this.pivot.lerp(top,1-Math.exp(-14*dt));
  this.yaw+=wrapPi(b.yaw-this.yaw)*(1-Math.exp(-7*dt));this.rise=damp(this.rise,clamp(b.pitch*.5,-.45,.4),6,dt);
  const D=this.dvec||=V(),eye=this.eyeP||=V(),yaw=this.yaw,side=this.dir(yaw+Math.PI/2,0,v1),w=this.free(this.pivot,side,T.backSide*s);eye.copy(this.pivot).addScaledVector(v1.set(Math.cos(yaw),0,-Math.sin(yaw)),w);
  this.dir(yaw,clamp(T.backRise-this.rise,-.25,.8),D);const open=this.free(eye,D,T.backDist*Math.sqrt(reach(cam.aspect))*s);this.dist=Math.min(open,damp(this.dist,open,4,dt));
  const f=smooth(this.t/.7);cam.position.copy(eye).addScaledVector(D,this.dist);cam.rotation.set(this.rise-T.backRise*.55,yaw,0);
  if(f<1){Q.copy(cam.quaternion);cam.quaternion.slerpQuaternions(this.fromQ,Q,f);cam.position.lerpVectors(this.from,v1.copy(cam.position),f)}
  this.setFov(cam,verticalFov(80,cam.aspect))}
 /** The night is lost. First slowly up and away from where you fell, then a cut: high above the map, one slow curve. Every person at the screen flies over another side of it. */
 rideFrom(a){this.lift(this.pivot.copy(a.out?.watch?.pos||a.pos).setY((a.out?.watch?.pos||a.pos).y+.5));this.yaw=this.pickYaw(this.pivot,a.yaw,.35,5);this.dist=0;this.trauma=0;for(const k of this.springs)k.set(0);
  const L=G.level,R=G.Z?.plan?.rooms,P=R?.length?R.flatMap(r=>[{x:r.x0,z:r.z0},{x:r.x1,z:r.z1}]):L?.spawns?.length?L.spawns:[this.pivot],B=this.box={x0:1e9,x1:-1e9,z0:1e9,z1:-1e9,top:0};
  for(const p of P){B.x0=Math.min(B.x0,p.x);B.x1=Math.max(B.x1,p.x);B.z0=Math.min(B.z0,p.z);B.z1=Math.max(B.z1,p.z)}
  if(G.world?.ground)for(let i=0;i<25;i++)B.top=Math.max(B.top,G.world.ground(lerp(B.x0,B.x1,(i%5+.5)/5),70,lerp(B.z0,B.z1,((i/5|0)+.5)/5))||0);this.yaw0=(this.seat.i||0)*Math.PI/2+.7}
 ride(a,cam,dt){const t=this.t,B=this.box;this.third=true;if(t<T.rideCut||!B){const D=this.dvec||=V();this.yaw+=dt*.13;this.dir(this.yaw,lerp(.3,.75,smooth(t/T.rideCut)),D);const eye=this.eyeP||=V();eye.lerpVectors(this.from,this.pivot,smooth(t/.8));
   const open=this.free(eye,D,1+3.6*smooth(t/T.rideCut));this.dist=Math.min(open,damp(this.dist,open,5,dt));cam.position.copy(eye).addScaledVector(D,this.dist);M.lookAt(cam.position,this.pivot,UP);Q.setFromRotationMatrix(M);const f=smooth(t/.9);if(f<1)cam.quaternion.slerpQuaternions(this.fromQ,Q,f);else cam.quaternion.copy(Q);
   this.setFov(cam,lerp(this.fromFov,verticalFov(75,cam.aspect),f));return}
  const u=t-T.rideCut,cx=(B.x0+B.x1)/2,cz=(B.z0+B.z1)/2,rx=(B.x1-B.x0)/2,rz=(B.z1-B.z0)/2,y=this.yaw0+u*.09,k=.98-u*.03,far=Math.sqrt(reach(cam.aspect));
  cam.position.set(cx+Math.sin(y)*(rx+9)*k*far,B.top+7+Math.max(rx,rz)*.2*far+u*.5,cz+Math.cos(y)*(rz+9)*k*far);v1.set(cx,B.top*.3,cz);M.lookAt(cam.position,v1,UP);cam.quaternion.setFromRotationMatrix(M);this.setFov(cam,verticalFov(72,cam.aspect))}
 /** How far we can move from p along unit d (up to max) with room for the lens. */
 free(p,d,max){const w=G.world;if(!w?.ray)return max;let best=max+.2;v3.crossVectors(d,UP);if(v3.lengthSq()<1e-4)v3.set(1,0,0);v3.normalize();v4.crossVectors(v3,d).normalize();
  const o=this.probe||=V();for(let i=0;i<5;i++){o.copy(d).multiplyScalar(max);if(i)o.addScaledVector(i<3?v3:v4,i%2?.26:-.26);const h=w.ray(p,o.normalize(),max+.2);if(h&&h.dist<best)best=h.dist}
  return Math.max(.05,best-.2)}
 dir(yaw,rise,out){const c=Math.cos(rise);return out.set(Math.sin(yaw)*c,Math.sin(rise),Math.cos(yaw)*c)}
 /** The clearest side to film p from, near the yaw we would like. Also learns whether a full circle fits. */
 pickYaw(p,want,rise,max,loyal=.6){let best=-9,yaw=want;this.wide=true;for(let i=0;i<14;i++){const y=want+(i%2?1:-1)*Math.ceil(i/2)*TAU/14,f=this.free(p,this.dir(y,rise,v1),max)/max;if(f<.8)this.wide=false;
   const s=Math.min(f*max,2.5)*.8+Math.cos(y-want)*loyal-Math.max(0,1.7-f*max)*2.5;if(s>best+1e-6){best=s;yaw=y}}return yaw}
 /** Knocked out: where do you see your toy and, behind it, who did it? Looks around at four heights: room for the lens first, then a free line to the rival, then not too steep. */
 deadSpot(p,k,want,max){const w=G.world,L=[],o=this.eyeP||=V();let best=-99;this.yaw=want;this.rise=.5;
  for(const r of[.5,.3,.8,1.15])for(let i=0;i<12;i++){const y=want+(i%2?1:-1)*Math.ceil(i/2)*TAU/12,h=w?.ray?.(p,this.dir(y,r,v1),max+.2),f=h?Math.max(0,h.dist-.2):max;L.push({y,r,f,q:Math.min(f,max*.85)*1.2-Math.abs(r-.5)*.9+Math.cos(y-want)*.7-Math.max(0,2.7-f)*2})}
  L.sort((x,y)=>y.q-x.q);
  for(const c of L.slice(0,9)){const f=this.free(p,this.dir(c.y,c.r,v1),max);o.copy(p).addScaledVector(v1,f);const q=c.q-Math.max(0,c.f-f)*2.5+(k&&(!w?.los||w.los(o,k))?1.7:0);if(q>best){best=q;this.yaw=c.y;this.rise=c.r}}
  this.wide=L.every(c=>c.r!==this.rise||c.f>max*.85)}
 enter(mode,a,cam){this.mode=mode;this.t=0;
  if(mode==='eye'){this.reset();return}
  this.from.copy(cam.position);this.fromQ.copy(cam.quaternion);this.fromFov=cam.fov;
  if(mode==='back'){this.friend=null;return}if(mode==='ride'){this.rideFrom(a);return}
  const S=this.show,who=this.who=mode==='win'?S.who||a:a;this.stage(who,this.pivot);this.void=false;
  if(mode==='dead'){this.dist=0;this.killer=this.killer&&this.killer!==a?this.killer:a.lastHitBy!==a?a.lastHitBy:null;const w=G.world,kill=G.level?.killY??-12;
   this.void=a.pos.y<kill+2.5||(!!w?.ground&&!a.onGround&&a.pos.y<this.safe.y-6&&w.ground(a.pos.x,a.pos.y,a.pos.z)==null);
   const k=this.killer?bodyOf(this.killer,v4):null;let y=a.yaw;if(k&&Math.hypot(k.x-this.pivot.x,k.z-this.pivot.z)>.6)y=Math.atan2(this.pivot.x-k.x,this.pivot.z-k.z);
   this.lift(this.pivot);this.look=null;this.hop=0;this.blend=.5;this.max=T.deadDist;this.deadSpot(this.pivot,k&&(this.kp||=V()).copy(k),y+.38,T.deadDist)}
  else if(S.last){                                                     // the last knockout: a clean cut to behind the winner's shoulder, on the side from which the falling toy can be seen; no room there: behind the falling toy, looking up at the winner
   let best=-9;const P=[who,S.last],B=P.map(t=>this.lift(bodyOf(t,V())));this.blend=0;this.max=T.lastDist;
   for(let i=0;i<2;i++){const p=B[i],k=B[1-i],y=Math.atan2(p.x-k.x,p.z-k.z),low=clamp(T.lastRise-.8*Math.atan2(k.y-p.y,Math.hypot(k.x-p.x,k.z-p.z)),-.2,.9);
    for(const up of[0,.32])for(const o of[.42,-.42,.65,-.65,.25,-.25,.95,-.95,1.5,-1.5]){const rise=Math.min(low+up,.95),d=this.dir(y+o,rise,V()),f=this.free(p,d,T.lastDist*1.3),eye=d.multiplyScalar(Math.min(f,T.lastDist)).add(p),q=Math.min(f/T.lastDist,1)*1.8+(!G.world?.los||G.world.los(eye,k)?1:0)-Math.abs(o)*.3-up*.5-i*.5-(v1.copy(p).sub(eye).normalize().dot(v2.copy(k).sub(eye).normalize())<.66?1:0);
     if(q>best){best=q;this.yaw=y+o;this.rise=rise;this.dist=f;this.who=P[i];S.last=P[1-i];this.pivot.copy(p)}}}
   this.trauma=0;for(const c of this.springs)c.set(0)}
  else{                                                                // the podium: a clean cut, then glide in
   this.rise=.05;this.blend=0;this.max=T.winDist;this.lift(this.pivot);this.tall=tall(who);this.span=0;this.yaw=S.yaw!=null?S.yaw+Math.PI:this.pickYaw(this.pivot,(who.yaw||0)+Math.PI,this.rise,T.winDist);let far=0;for(const r of[.05,.16,.3]){const f=this.free(this.pivot,this.dir(this.yaw,r,v1),T.winDist*1.3);if(f>far+.6){far=f;this.rise=r}}   // low, so the winner stands tall; higher only where something is in the way
   this.dist=this.free(this.pivot,this.dir(this.yaw,this.rise,v1),T.winDist*1.6*reach(cam.aspect));this.trauma=0;for(const k of this.springs)k.set(0)}
  this.max*=clamp(Math.sqrt(who.scale||1),.75,1.7);this.yaw0=this.yaw}
 /** The middle of what we film: the podium if there is one, else the toy itself. */
 stage(who,out){const S=this.mode==='win'&&this.show;return S&&S.at&&!S.last?out.copy(S.at).setY(S.at.y+1.05):bodyOf(who,out)}
 /** Keep the point we film out of the floor. */
 lift(p){const g=G.world?.ground?.(p.x,p.y+.5,p.z);if(g!=null&&p.y<g+.45)p.y=g+.45;return p}
 outside(a,cam,dt){const win=this.mode==='win',t=this.t,who=this.who||a,b=this.blend?smooth(t/this.blend):1,body=this.stage(who,v2);
  const r=this.rattle(this.r||=V(),.7),rx=r.x,ry=r.y,rz=r.z;
  if(this.void&&!win){                                                 // fell off the map: watch the toy get smaller from the edge
   const s=this.safe;cam.position.set(lerp(s.x,body.x,.55),Math.max(s.y,body.y)+3.2,lerp(s.z,body.z,.55));body.y=Math.max(body.y,s.y-16);M.lookAt(cam.position,body,Math.abs(body.x-cam.position.x)+Math.abs(body.z-cam.position.z)<.1?v3.set(-Math.sin(a.yaw),0,-Math.cos(a.yaw)):UP);
   cam.quaternion.setFromRotationMatrix(M);this.setFov(cam,verticalFov(85,cam.aspect));this.third=true;return}
  this.lift(body);const q=1-Math.exp(-9*dt);if(this.pivot.distanceToSquared(body)>64)this.pivot.copy(body);else if(!G.world?.los||G.world.los(this.pivot,body))this.pivot.lerp(body,win?this.show?.last?1-Math.exp(-18*dt):q*.6:q);   // never dragged through a wall
  if(win&&!this.show?.last)return this.podium(who,cam,dt);
  // Where to stand. Death: beyond the toy, with whoever did it in the back of the picture. Victory: in front, circling.
  const last=win&&this.show?.last,k=!win&&this.killer?.alive?bodyOf(this.killer,this.kp||=V()):null;
  if(last)this.yaw=this.yaw0+.05*t;                                     // almost still: the slow motion does the work
  else if(k){const dx=this.pivot.x-k.x,dz=this.pivot.z-k.z,d=Math.hypot(dx,dz);if(d>1&&t>this.blend&&this.wide)this.yaw+=clamp(wrapPi(Math.atan2(dx,dz)+.38-this.yaw),-.6,.6)*dt*.9}
  else if(this.wide)this.yaw+=dt*.16;else this.yaw=this.yaw0+.35*Math.sin(t*.4);
  const at=this.at||=V();at.copy(this.pivot);
  const eye=this.eyeP||=V();eye.lerpVectors(this.from,this.pivot,this.blend?easeOut(clamp(t/this.blend,0,1)):1);                                                    // pull back out of our own eyes
  const D=this.dvec||=V();this.dir(this.yaw,this.rise,D);const back=reach(cam.aspect),max=this.max*(win?back:Math.sqrt(back)),glide=win&&t<3,open=this.free(eye,D,max*(glide?1.3:1)),aim=this.blend?open*easeOut(clamp(t/(this.blend*1.3),0,1)):Math.min(open,max);   // live: the picture may change shape when the winner fills the screen
  this.dist=aim<this.dist?Math.max(aim,damp(this.dist,aim,glide?2.2:30,dt)):damp(this.dist,aim,this.blend&&t<1?30:3,dt);
  if(this.dist>open)this.dist=open;                                    // a wall always wins
  cam.position.copy(eye).addScaledVector(D,this.dist);
  if(last){at.sub(cam.position).normalize().add(bodyOf(last,v1).sub(cam.position).normalize()).add(cam.position)}    // look between the two: winner on one side, falling toy on the other
  else if(!win){                                                        // your toy in the lower part of the picture, the rival above it; and if it is thrown at the lens, the lens goes up and lets it pass under
   const near=T.deadNear*clamp(a.scale||1,.8,1.6),q=bodyOf(a,v1),h=Math.hypot(cam.position.x-q.x,cam.position.z-q.z),up=Math.max(0,Math.sqrt(Math.max(0,near*near-h*h))-(cam.position.y-q.y));this.hop=damp(this.hop,up*b,14,dt);
   if(this.hop>.01){const c=G.world?.ray?.(cam.position,UP,this.hop+.3);cam.position.y+=c?clamp(c.dist-.3,0,this.hop):this.hop}
   q.sub(cam.position).normalize();if(k){v2.copy(k).sub(cam.position).normalize();const f=Math.acos(clamp(q.dot(v2),-1,1));if(f>.01&&f<2.6)q.lerp(v2,Math.min(.5,.32/f)*b).normalize()}
   if(this.look)this.look.lerp(q,1-Math.exp(-10*dt)).normalize();else this.look=q.clone();at.copy(cam.position).add(this.look)}
  M.lookAt(cam.position,at,UP);Q.setFromRotationMatrix(M);if(b<1)cam.quaternion.slerpQuaternions(this.fromQ,Q,b);else cam.quaternion.copy(Q);
  cam.rotateX(rx);cam.rotateY(ry);cam.rotateZ(rz);
  this.setFov(cam,lerp(this.fromFov,verticalFov(win?T.winSpan:80,cam.aspect),b));
  this.third=this.dist>.75||t>.25||who!==a}
 /** The podium. The winner fills the free part of the picture (stand) and never leaves it: standing, the feet are at its lower edge; in a jump the toy rises until the ears reach the upper edge, then the camera looks up with it. Worked out from where the toy is in this very picture, so nothing lags behind. */
 podium(who,cam,dt){const t=this.t,S=this.show,P=this.pivot.copy(S.at),g=P.y,H=this.tall||1.9,cut=t<=dt*1.5,a=this.top=cut?stand.top:damp(this.top,stand.top,8,dt),b=this.low=cut?stand.bottom:damp(this.low,Math.max(a+.2,stand.bottom),8,dt),D=this.dvec||=V();P.y+=1.05;this.third=true;
  const base=Math.tan(verticalFov(T.winSpan,cam.aspect)*DEG/2),need=H/(2*base*T.winFit*(b-a));this.yaw=this.yaw0+.22*Math.sin(Math.max(0,t-.6)*.45);this.dir(this.yaw,this.rise,D);
  const open=this.free(P,D,need*1.5),want=Math.min(open,need*(1+.5*(1-easeOut(clamp(t/2.6,0,1)))));this.dist=cut?want:Math.min(open,damp(this.dist,want,6,dt));
  const air=clamp(who.pos.y-g,0,5),tight=Math.min(2.2,Math.max(1,need/this.dist))*(1+.05*air);this.span=this.span?damp(this.span,tight,8,dt):tight;const k=Math.min(.9,base*this.span);
  cam.position.copy(P).addScaledVector(D,this.dist);const y=cam.position.y,h=Math.max(.5,Math.hypot(cam.position.x-who.pos.x,cam.position.z-who.pos.z));
  const feet=Math.atan2(g-y,h)+Math.atan((2*b-1)*k),head=Math.atan2(who.pos.y+H-y,h)-Math.atan((1-2*a)*k),d=head-feet,w=.045,up=d<-w?0:d>w?d:(d+w)*(d+w)/(4*w);
  cam.rotation.set(clamp(feet+up,-1.4,1.4),this.yaw,0);this.setFov(cam,2*Math.atan(k)/DEG)}
}
