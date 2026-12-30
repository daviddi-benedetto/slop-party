// How everybody moves, player and bots alike: run, sprint, slide, jumps, wall run, vault, dash, jetpack, slam, pads.
// One rule above all: speed you earned is never stolen. Moves chain, late presses still count, and where you look never cancels a move.
import {Vector3} from 'three';
import {G,mates} from './state.js';import {bus,clamp,lerp,damp} from '../util.js';import {haste} from './stats.js';

/** Every number in one place (metres, seconds). Tune live from the console: M.mov.T.jump = 7 */
export const T={run:10,sprint:13.5,crouch:5,accel:93,airAccel:32,overBrake:12,       // overBrake: how gently earned speed melts to a sprint
 gravity:15.7,fallGravity:1.15,maxFall:45,jump:6.35,airJump:8,coyote:.14,buffer:.15,
 slideTime:1.3,slideBoost:1.35,slideCap:20,slideDecel:8,slideSlope:24,slideTurn:1.3,slideMax:26,slideGap:.3,
 wallSpeed:17.5,wallGain:2,wallMax:22,wallAccel:30,wallTime:1.6,wallPush:5.2,wallUp:7.67,wallReach:.32,wallLean:1.2,wallGap:.25,
 vaultMax:1.5,vaultUp:9,dashSpeed:26,dashTime:.16,dashExit:10,dashCd:3,dashBuffer:.3,          // a dash pressed this long before it is ready still comes
 stepMax:.62,hopMax:1.3,hopSprint:1.42,         // ledges you get over by just running: any, going forward, sprinting
 wadeSpeed:.7,wadeJump:.85,wadeBrake:12,        // water above the knees
 bumpSlide:12,bumpRun:11,bumpGap:.6,stompFall:6,stompUp:7,stompGap:1.6,    // bodies into bodies
 jetLift:24.4,jetClimb:5.4,slamSpeed:30,slamMin:2.2,height:1.65,lowHeight:1.23,eye:1.42,lowEye:1};

const D=new Vector3(),O=new Vector3(),UP=new Vector3(0,1,0),DOWN=new Vector3(0,-1,0);
const TIMERS=['jumpT','dashT','pressT','slideEnd','wallEnd','vaultLast','fastT','padT','nope'];
/** Private memory per actor (a.mv): timers, last speeds, the wall we just left. */
class Mem{constructor(){this.lw=new Vector3();this.left=new Vector3();this.lw2=new Vector3();this.left2=new Vector3();this.reset()}
 reset(){this.slideT=0;this.vx=this.vy=this.vz=0;this.px=this.py=this.pz=NaN;                  // what we left behind last step: any difference was done to us
  this.jumpT=9;this.dashT=9;this.groundT=9;this.heldT=0;this.crouchHeld=false;this.armed=false;this.spent=false;this.pressT=9;
  this.slideEnd=9;this.offT=0;this.fast=0;this.fx=this.fz=0;this.fastT=9;this.knock=0;
  this.wallLeft=T.wallTime;this.wallEnd=9;this.wallGoal=0;this.wallY=0;this.ran=false;this.grace=0;this.wallY2=0;this.lw.set(0,0,0);this.lw2.set(0,0,0);
  this.vault=0;this.vx0=this.vz0=0;this.vaultV=0;this.vaultTop=0;this.vaultLast=9;this.vaultX=this.vaultZ=1e9;this.dashExit=0;this.stride=0;this.padT=9;this.low=false;this.tight=false;this.nope=9;this.wet=false;this.deep=0;this.met?.clear()}}

/** Forget all movement state (spawn, knockout) and tell the listeners that loops such as the slide sound are over. */
export function resetMovement(a){endSlide(a);endWall(a);if(a.mv?.wet)bus.emit('wade',{a,on:false,deep:0});(a.mv||=new Mem()).reset();a.dash.t=0;a.dash.cd=0;a.jumps=0;a.airTime=0;a.jet=a.slam=false;a.wall.lean=0;a.fuel=a.stats?.jetpack||0;setLow(a,false,1)}
bus.on('spawn',e=>e?.a&&resetMovement(e.a));bus.on('ko',e=>e?.v&&resetMovement(e.v));

function endSlide(a){if(!a.slide.on)return;a.slide.on=false;if(a.mv)a.mv.slideEnd=0;bus.emit('slide',{a,on:false})}
function endWall(a){if(!a.wall.on)return;a.wall.on=false;if(a.mv){a.mv.wallEnd=0;a.mv.lw.copy(a.wall.normal);a.mv.left.copy(a.pos)}bus.emit('wallrun',{a,on:false,side:a.wall.side})}
/** Body height and eyes: low in a crouch or slide. The eyes glide, the capsule switches at once. */
function setLow(a,low,k){const s=a.scale||1;a.mv.low=low;a.height=(low?T.lowHeight:T.height)*s;a.eye=lerp(a.eye,(low?T.lowEye:T.eye)*s,k)}
/** A steep surface within max metres of (x,y,z) toward (dx,dz)? Returns the hit (valid until the next ray). */
function side(x,y,z,dx,dz,max){const h=G.world.ray(O.set(x,y,z),D.set(dx,0,dz),max);return h&&Math.abs(h.normal.y)<.3?h:null}
/** Free height above the floor right under the feet, up to max. */
function drop(a,max){const h=G.world.ray(O.set(a.pos.x,a.pos.y+.2,a.pos.z),DOWN,max+.2);return h?h.dist-.2:max}
/** Room to stand up? */
function headroom(a){const s=a.scale||1,y=a.height-.1,h=G.world.ray(O.set(a.pos.x,a.pos.y+y,a.pos.z),UP,T.height*s-y+.02);return!h}
/** Turn the flat velocity toward (x,z) by at most `max` radians without touching its length. */
function steer(v,x,z,max){const s=Math.hypot(v.x,v.z);if(s<.01)return;const w=Math.atan2(v.x*z-v.z*x,v.x*x+v.z*z),r=clamp(w,-max,max),c=Math.cos(r),n=Math.sin(r),vx=v.x*c-v.z*n;v.z=v.x*n+v.z*c;v.x=vx}
const setFlat=(v,s)=>{const l=Math.hypot(v.x,v.z);if(l>.001){v.x*=s/l;v.z*=s/l}};

export function stepMovement(a,dt){const W=G.world;if(!W||!(dt>0))return;
 const m=a.mv||(resetMovement(a),a.mv),S=a.stats,I=a.intent,v=a.vel,p=a.pos,sc=a.scale||1,frozen=G.phase==='countdown'||G.phase==='loading';

 // ---- What was done to us since the last step (shots, blasts, a lunge). A scratch never lifts the feet or ends a slide; a real shove takes your grip for a moment.
 const far=Math.abs(p.x-m.px)+Math.abs(p.y-m.py)+Math.abs(p.z-m.pz);
 if(far<3){const kx=v.x-m.vx,ky=v.y-m.vy,kz=v.z-m.vz,k=Math.hypot(kx,kz);
  if(a.onGround&&ky>0){if(ky<2&&k<2.5)v.y=0;else if(ky>1){a.onGround=false;m.groundT=9;a.jumps=Math.max(a.jumps,1)}}
  if(k>2.5||ky>4.5){m.knock=Math.max(m.knock,clamp(.1+k*.03,.15,.5));m.vault=0;if(k>7||ky>4.5)endSlide(a);if(k>7)endWall(a)}}

 if(a.slam&&v.y>-5)a.slam=false;                                                                    // thrown up or stopped in mid-dive: back to normal
 // ---- Timers and wishes
 for(const k of TIMERS)m[k]+=dt;
 m.groundT=a.onGround?0:m.groundT+dt;m.knock=Math.max(0,m.knock-dt);const shoved=m.knock>0||a.knocked>0;a.dash.cd=Math.max(0,a.dash.cd-dt);
 if(I.jump&&G.phase!=='loading')m.jumpT=0;                                                              // hopping on the spot is allowed while it counts down
 if(I.dash&&!frozen){m.dashT=0;if(a.isMe&&a.dash.cd>T.dashBuffer&&m.nope>.25&&a.dash.cd<(S?.dashCd??T.dashCd)-.25){m.nope=0;bus.emit('nodash',{a})}}
 I.jump=I.dash=false;                       // one press, one jump: used up here even when a frame has two steps
 m.heldT=I.jumpHeld?m.heldT+dt:0;
 const sn=Math.sin(a.yaw),cs=Math.cos(a.yaw);let ix=frozen?0:I.x||0,iz=frozen?0:I.z||0,il=Math.hypot(ix,iz);if(il>1){ix/=il;iz/=il;il=1}
 if(il<.08)ix=iz=il=0;const wx=ix*cs-iz*sn,wz=-ix*sn-iz*cs,ux=il?wx/il:0,uz=il?wz/il:0;                 // wish in the world; u = its direction
 const ads=a.ads||0,frost=clamp(a.status?.frost||0,0,.78),mm=(S?.moveSpeed??a.weapon?.def?.move??1)*haste(a)*(1-frost),jm=S?.jump??1,gm=S?.gravity??1,boost=S?.slideBoost??1;
 let sp=Math.hypot(v.x,v.z);
 if(sp>=m.fast||m.fastT>T.coyote){m.fast=sp;m.fx=v.x;m.fz=v.z;m.fastT=0}                            // the best speed of the last moment: touching a crate must not cost it

 wade(a,m,sp);const wet=m.deep?T.wadeSpeed:1;

 // ---- Crouch key: a tap slides all the way, letting go after a hold (or pressing again) stands you up.
 const held=!!I.crouch&&!frozen,press=held&&!m.crouchHeld,release=!held&&m.crouchHeld;m.crouchHeld=held;let cancel=false;
 if(press){cancel=a.slide.on;m.spent=cancel;m.armed=!cancel;m.pressT=0}
 if(release){if(a.slide.on&&a.slide.t>.3)cancel=true;if(a.onGround)m.armed=m.armed&&m.pressT<.3;m.spent=false}
 if(press&&!a.onGround&&S?.slam>0&&!a.slam&&!a.wall.on&&drop(a,T.slamMin)>=T.slamMin){a.slam=true;m.armed=false;m.spent=true;m.vault=0;v.y=Math.min(v.y,-T.slamSpeed);v.x*=.35;v.z*=.35;bus.emit('slamstart',{a})}
 if(press&&a.wall.on)endWall(a);                                                                     // drop off the wall
 const stays=m.low&&held&&!m.armed&&!a.slide.on,sprint=a.sprint=!!I.sprint&&!frozen&&(a.wall.on||iz>.1)&&ads<.3&&!stays;

 // ---- Jump pads: they catch whoever steps on or falls onto them, and keep the speed you bring.
 if(m.padT>.35&&G.level?.pads)for(const q of G.level.pads){const dx=p.x-q.x,dz=p.z-q.z;
  if(dx*dx+dz*dz<1.1&&p.y>q.y-.5&&p.y<q.y+.55&&v.y<2){endSlide(a);endWall(a);const px=q.push?.[0]||0,pz=q.push?.[1]||0,pl=Math.hypot(px,pz);
   if(pl>.1){const nx=px/pl,nz=pz/pl,al=v.x*nx+v.z*nz,lx=(v.x-nx*al)*.4,lz=(v.z-nz*al)*.4,s=clamp(al,pl,pl*1.3);v.x=nx*s+lx;v.z=nz*s+lz}
   if(q.tight){v.x=(q.x-p.x)*3+px*.3;v.z=(q.z-p.z)*3+pz*.3}                                          // under a hatch: like a cork through the middle
   v.y=Math.sqrt(2*T.gravity*gm*Math.max(.5,q.h||6));a.onGround=false;m.groundT=9;a.jumps=1;a.slam=false;m.padT=0;m.tight=!!q.tight;m.knock=a.knocked=0;m.vault=0;m.wallLeft=S?.wallRunTime??T.wallTime;m.lw.set(0,0,0);m.lw2.set(0,0,0);if(m.jumpT<T.buffer)m.jumpT=9;
   bus.emit('pad',{a,pad:q});break}}

 // ---- Dash: where you push, else where you face. Along a wall it stays on the wall.
 if(m.dashT<T.dashBuffer&&a.dash.cd<=0&&a.dash.t<=0&&!a.slam){m.dashT=9;let dx=il?ux:-sn,dz=il?uz:-cs;const n=a.wall.normal;
  if(a.wall.on){const d=dx*n.x+dz*n.z;if(d<.35){dx-=n.x*d;dz-=n.z*d;const l=Math.hypot(dx,dz);if(l>.3){dx/=l;dz/=l}else{dx=-sn;dz=-cs;endWall(a)}}else endWall(a)}
  endSlide(a);m.vault=0;m.armed=held;m.spent=false;
  m.dashExit=Math.max(Math.max(T.dashExit,(sprint?T.sprint:T.run)*mm)*boost,Math.min(sp,T.wallMax*Math.max(1,mm)));
  const s=Math.max(T.dashSpeed*boost,sp);v.x=dx*s;v.z=dz*s;if(!a.onGround)v.y=clamp(v.y,-1,4);a.dash.t=T.dashTime;a.dash.cd=S?.dashCd??T.dashCd;m.knock=0;bus.emit('dash',{a,dir:{x:dx,y:0,z:dz}})}
 const dashing=a.dash.t>0;
 if(dashing){a.dash.t-=dt;if(a.dash.t<=0){a.dash.t=0;sp=Math.hypot(v.x,v.z);if(sp>m.dashExit)setFlat(v,m.dashExit);m.fast=0}}

 // ---- Slide: out of a sprint, or whenever you are faster than a run can be (landing while aiming or looking aside counts).
 sp=Math.hypot(v.x,v.z);const runS=T.run*mm;let wait=false;
 if(a.slide.on){const sl=a.slide,gn=a.groundNormal,down=sp>.1&&a.onGround?(gn.x*v.x+gn.z*v.z)/sp:0;      // down > 0: downhill, faster and longer
  sl.t+=dt;m.slideT+=dt*(down>.1?.35:1);m.offT=a.onGround?0:m.offT+dt;
  if(cancel||m.offT>.09||m.slideT>T.slideTime||sp<runS*.7){endSlide(a);if(held&&cancel)m.spent=true}
  else if(a.onGround){const fade=m.deep?T.wadeBrake:m.slideT>.2?T.slideDecel*(down>.1?.3:1):0,s=clamp(sp+(down*T.slideSlope-fade)*dt,0,Math.max(sp,T.slideMax*mm));setFlat(v,s);if(il>.2)steer(v,ux,uz,T.slideTurn*dt)}}
 else if(m.armed&&(held||m.pressT<.35)&&!m.spent&&a.onGround&&!dashing&&!frozen&&!m.deep&&sp>runS*.7&&(sprint||sp>runS*1.15)){
  if(m.slideEnd>T.slideGap){m.armed=false;const s=Math.max(Math.min(sp*T.slideBoost,T.slideCap*mm),Math.min(sp,T.wallMax*Math.max(1,mm)),runS*1.6)*boost;
   setFlat(v,Math.max(sp,s));a.slide.on=true;a.slide.t=0;m.slideT=m.offT=0;bus.emit('slide',{a,on:true})}
  else wait=true}
 else if(a.onGround)m.armed=false;                                                                                  // pressed again right after a slide: run on for that moment, then slide

 // ---- Jumps: wall jump, ground jump (or just after a ledge), buffered jump on landing, air jumps.
 let jumped=false;
 if(m.jumpT<T.buffer&&G.phase!=='loading'){sp=Math.hypot(v.x,v.z);
  if(!a.onGround&&(a.wall.on||(m.ran&&m.wallEnd<=T.coyote))){const n=a.wall.on?a.wall.normal:m.lw,d=v.x*n.x+v.z*n.z;let ax=v.x-n.x*d,az=v.z-n.z*d,l=Math.hypot(ax,az);
   if(l<.05){ax=-sn;az=-cs;const e=ax*n.x+az*n.z;ax-=n.x*e;az-=n.z*e;l=Math.hypot(ax,az)||1}if(sp<3.3){ax=-ax;az=-az}      // stuck in a corner: back out of it
   const s=Math.max(sp,6),lim=Math.max(s,T.wallMax*mm),wj=S?.wallJump??1,wp=T.wallPush*wj,f=Math.min(s,Math.sqrt(Math.max(0,lim*lim-wp**2)));
   endWall(a);m.lw.copy(n);m.left.copy(p);v.x=n.x*wp+ax/l*f;v.z=n.z*wp+az/l*f;v.y=T.wallUp*jm*Math.sqrt(wj);
   a.jumps=1;m.ran=false;m.wallEnd=0;m.wallLeft=S?.wallRunTime??T.wallTime;m.jumpT=9;m.vault=0;jumped=true;bus.emit('walljump',{a})}
  else if(a.onGround||(a.jumps===0&&m.groundT<=T.coyote)){let vy=T.jump*jm*(m.deep?T.wadeJump:1);const gn=a.groundNormal;
   if(a.onGround&&gn.y>.6&&gn.y<.999){const rise=-(v.x*gn.x+v.z*gn.z)/gn.y;if(rise>0)vy=Math.max(vy,Math.min(rise+3,13))}        // running up stairs: the ground rises too, so leave it properly
   if(m.low&&!a.slide.on&&!headroom(a))m.jumpT=9;
   else{if(a.slide.on){endSlide(a);m.slideEnd=T.slideGap}m.armed=false;v.y=vy;a.onGround=false;m.groundT=9;a.jumps=1;m.jumpT=9;jumped=true;bus.emit('jump',{a,n:1})}}
  else if(!a.slam&&Math.max(a.jumps,1)<(S?.maxJumps??2)){
   if(!(v.y<-2&&drop(a,1.2)<-v.y*.09)){a.jumps=Math.max(a.jumps,1)+1;v.y=Math.max(T.airJump*jm,Math.min(v.y+2,13));                 // about to land: wait for the ground instead of wasting it
    if(il>.2){const d=v.x*ux+v.z*uz;if(d<0){v.x-=ux*d;v.z-=uz*d}const l=Math.hypot(v.x,v.z);if(l<5*mm){v.x=ux*Math.max(l,5*mm);v.z=uz*Math.max(l,5*mm)}else steer(v,ux,uz,.6)}   // it also redirects you
    m.jumpT=9;m.vault=0;jumped=true;bus.emit('jump',{a,n:a.jumps})}}}

 // ---- Legs: ground grip and air control
 const ground=a.onGround;sp=Math.hypot(v.x,v.z);
 const low=a.slide.on||(held&&!m.spent&&ground&&!dashing&&!wait&&!m.armed)||(ground&&(a.lowCeiling||il>.3&&sp<1.5&&!headroom(a)))||(m.low&&!headroom(a));
 setLow(a,low,1-Math.exp(-18*dt));a.crouch=low;
 const top=(sprint&&!low?T.sprint:low&&!a.slide.on?T.crouch:T.run)*mm*wet*(1-.12*ads);
 if(a.wall.on||a.slide.on||dashing||m.vault>0||a.slam){}
 else if(ground){const grip=T.accel*Math.max(mm,.5)*(shoved?.1:1)*dt,fastS=T.sprint*mm*wet*1.01;
  if(sp>fastS&&il>.2&&(ux*v.x+uz*v.z)/sp>.35){setFlat(v,Math.max(T.sprint*mm*wet,sp-T.overBrake*mm*dt));steer(v,ux,uz,T.accel*.6/sp*dt)}
  else{const tx=wx*top,tz=wz*top,dx=tx-v.x,dz=tz-v.z,l=Math.hypot(dx,dz);if(l<=grip){v.x=tx;v.z=tz}else{v.x+=dx/l*grip;v.z+=dz/l*grip}}}
 else if(il){const k=T.airAccel*Math.max(mm,.5)*(shoved?.35:1)*(m.tight&&m.padT<.28?.15:1)*dt,cap=Math.max(sp,top);v.x+=wx*k;v.z+=wz*k;if(Math.hypot(v.x,v.z)>cap)setFlat(v,cap)}

 // ---- Up and down
 if(!ground){const g=T.gravity*gm*(v.y<0?T.fallGravity:1);if(!a.slam&&!a.wall.on)v.y-=g*(dashing?.3:1)*(jumped||m.padT===0?.5:1)*dt;                       // half a step at take-off: the same height at any frame rate
 
  a.jet=false;if(S?.jetpack>0&&a.fuel>0&&I.jumpHeld&&!frozen&&!a.wall.on&&!a.slam&&!jumped&&(m.heldT>.22||a.jumps>=(S.maxJumps||2))&&v.y<T.jetClimb){a.jet=true;a.fuel=Math.max(0,a.fuel-dt);v.y=Math.min(T.jetClimb,v.y+(T.jetLift+T.gravity*(gm-1)+(v.y<0?g-T.gravity*gm:0))*dt)}
  if(v.y<-T.maxFall)v.y=-T.maxFall;wallRun(a,m,dt,mm,ux,uz,il);vault(a,m,dt,ux,uz,il)}
 else{a.jet=false;m.vault=0;a.wall.lean=damp(a.wall.lean||0,0,10,dt);if(a.isMe&&il>.5&&!low&&!dashing&&!frozen){                // running into a kerb, a crate or a low wall: hop over it, never stop dead
   const h=a.hitWall,came=m.fast>runS*.65*wet&&m.fastT<T.coyote,square=h&&!h.ghost&&Math.abs(h.y)<.6&&ux*h.x+uz*h.z<-.55*Math.hypot(h.x,h.z)||sp<Math.max(came?m.fast*.6:0,top*.3);      // a low ledge only touches the round bottom of the body: then the lost speed tells
   if(square){vault(a,m,dt,ux,uz,il,!came?T.stepMax:sprint?T.hopSprint:iz>.5&&ads<.3?T.hopMax:T.stepMax);if(m.vault>0){a.onGround=false;m.groundT=9;a.jumps=1}}}}

 // ---- Go
 const fall=-v.y,was=a.onGround,x0=p.x,z0=p.z;
 W.move(a,dt);if(a.isMe&&il>.3&&!dashing)shoulder(a,m,ux,uz,sprint);bodies(a,m,x0,z0,fall,dashing);
 if(a.onGround){if(!was){a.airTime+=dt;const air=a.airTime;a.jumps=0;m.wallLeft=S?.wallRunTime??T.wallTime;m.lw.set(0,0,0);m.lw2.set(0,0,0);m.ran=false;endWall(a);m.vault=0;m.knock=Math.min(m.knock,.12);
    if(held){m.armed=true;m.spent=false}                                                          // crouch held in the air: slide on landing
    if(air>.06&&fall>1)bus.emit('land',{a,speed:fall});
    if(a.slam){a.slam=false;m.armed=false;bus.emit('slam',{a,pos:p.clone()})}}
  a.airTime=0;a.jumps=0;a.fuel=S?.jetpack||0;m.wallLeft=S?.wallRunTime??T.wallTime;if(v.y<0)v.y=0}
 else a.airTime+=dt;

 // ---- Footsteps by distance, on the ground and along walls
 if((a.onGround&&!a.slide.on)||a.wall.on){m.stride+=Math.hypot(p.x-x0,p.z-z0);const len=(a.crouch?1.5:a.sprint||a.wall.on?3.1:2.5)*Math.sqrt(sc);if(m.stride>len){m.stride%=len;bus.emit('step',{a})}}else m.stride=1;
 m.vx=v.x;m.vy=v.y;m.vz=v.z;m.px=p.x;m.py=p.y;m.pz=p.z}

/** Only the shoulder touched a door frame or a post: go round it with the speed you had. Sprinting at its very edge moves you aside first. */
function shoulder(a,m,ux,uz,sprint){const h=a.hitWall,v=a.vel,p=a.pos,sc=a.scale||1;if(!h||h.ghost||Math.abs(h.y)>.3||m.fastT>=T.coyote||m.vault>0||a.wall.on)return;const s=Math.hypot(v.x,v.z),go=m.fast*.97;if(s>=go||m.fast<3)return;
 const free=(x,z)=>!side(x,p.y+.5*sc,z,ux,uz,1.2)&&!side(x,p.y+1.3*sc,z,ux,uz,1.2);
 if(free(p.x,p.z)){if(s>1)setFlat(v,go);else{v.x=ux*go;v.z=uz*go}return}
 if(!sprint||!a.onGround||ux*h.x+uz*h.z>-.71*Math.hypot(h.x,h.z))return;const w=h.x*uz-h.z*ux>=0?1:-1;
 for(const o of[.22,.44])for(const q of[w,-w]){const x=uz*q,z=-ux*q;if(free(p.x+x*o,p.z+z*o)&&!side(p.x,p.y+.9*sc,p.z,x,z,o+a.radius)){v.x=x*m.fast*.75;v.z=z*m.fast*.75;return}}}

/** Feet in water (level.waters: middle x,z, size w,d, surface y): above the knees it slows you, what you bring in fades slowly. */
function wade(a,m,sp){const L=G.level?.waters,p=a.pos;let wet=false,deep=0;if(L)for(const q of L)if(p.y<q.y-.04&&p.y>q.y-4&&Math.abs(p.x-q.x)<q.w/2&&Math.abs(p.z-q.z)<q.d/2){wet=true;deep=q.y-p.y;break}
 if(deep<=.5)deep=0;if(wet!==m.wet||!!deep!==!!m.deep){const s=Math.hypot(sp,a.vel.y);if(wet&&(!m.wet||a.vel.y<-2)&&s>3)bus.emit('splash',{a,pos:p.clone(),speed:s});m.wet=wet;m.deep=deep;bus.emit('wade',{a,on:wet,deep})}else m.deep=deep}

const HIT=new Vector3(),AT=new Vector3();
/** Bodies into bodies. Here: who meets whom, and what it does to the runner. Damage and throw of slide, dash and stomp: combat.js, on 'bump'. kind 'run' = a sprint into somebody: he stumbles, nothing hurts.
 *  A raised shield throws the runner back. Friends pass through each other. */
function bodies(a,m,x0,z0,fall,dashing){const v=a.vel,p=a.pos,s=Math.hypot(v.x,v.z),kind=dashing?'dash':a.slide.on&&s>T.bumpSlide?'slide':a.isMe&&a.onGround&&a.sprint&&s>T.bumpRun?'run':'',drops=fall>T.stompFall&&!(a.stats?.stomp>0);      // the Head Stomp card has its own rule in combat.js
 if(!kind&&!drops||a.down||G.phase!=='play')return;
 for(const b of G.actors){if(b===a||!b.alive||b.down||b.protect>0||mates(a,b))continue;const R=(a.radius+b.radius)*1.05,ex=p.x-x0,ez=p.z-z0,e2=ex*ex+ez*ez,k=e2>1e-6?clamp(((b.pos.x-x0)*ex+(b.pos.z-z0)*ez)/e2,0,1):0,dx=b.pos.x-x0-ex*k,dz=b.pos.z-z0-ez*k;
  if(dx*dx+dz*dz>R*R||G.time<((m.met||=new Map()).get(b.id)??-9))continue;
  const over=p.y-(b.pos.y+b.height);let how=kind,sp=s;
  if(drops&&!b.horde&&!a.onGround&&over>-.6&&over<.12){how='stomp';sp=fall;HIT.set(b.pos.x-p.x,0,b.pos.z-p.z);if(HIT.lengthSq()<.003)HIT.set(-Math.sin(a.yaw),0,-Math.cos(a.yaw));HIT.normalize()}
  else{if(!kind||Math.abs(b.pos.y-p.y)>1.3||b.horde&&(kind==='run'||b.def?.solo))continue;HIT.set(v.x/s,0,v.z/s);
   if(HIT.x*(b.pos.x-x0)+HIT.z*(b.pos.z-z0)<0||s-(HIT.x*b.vel.x+HIT.z*b.vel.z)<5)continue;                                     // past him already, or he runs just as fast
   const l=Math.hypot(dx,dz)||1;HIT.x+=dx/l*.35;HIT.z+=dz/l*.35;HIT.normalize()}
  const top=how==='stomp',shut=b.shield?.on&&(top||HIT.x*Math.sin(b.yaw)+HIT.z*Math.cos(b.yaw)>.26);AT.set((p.x+b.pos.x)/2,top?b.pos.y+b.height:p.y+.8*(a.scale||1),(p.z+b.pos.z)/2);
  m.met.set(b.id,G.time+(top?T.stompGap:T.bumpGap));                                                                            // one head does not carry you for ever
  if(how==='run'&&!shut){const q=1/Math.sqrt(b.scale||1),k=b.isMe?.5:1;b.vel.x+=HIT.x*6.5*q*k;b.vel.z+=HIT.z*6.5*q*k;b.vel.y=Math.max(b.vel.y,2.6*k);b.onGround=false;b.knocked=Math.max(b.knocked||0,.3)}
  if(b.horde){b.push=Math.max(b.push||0,9);b.boom=true}                                                                           // zombies brace against bullets (brain.js), not against a whole body
  bus.emit('bump',{a,v:b,kind:how,pos:AT.clone(),speed:sp});
  if(top){if(!shut){const k=b.isMe?1.5:3;b.vel.x+=HIT.x*k;b.vel.z+=HIT.z*k;b.knocked=Math.max(b.knocked||0,.5)}v.y=T.stompUp;a.jumps=1;m.vault=0;endWall(a);return}
  if(shut){v.x=-HIT.x*5;v.z=-HIT.z*5;v.y=3;a.onGround=false;m.groundT=9;a.jumps=1;a.dash.t=0;m.fast=0;endSlide(a);return}
  if(how==='slide')setFlat(v,s*.9)}}

/** Wall run: in the air, moving, a wall beside your way. The wall always gives speed; gravity mostly lets go until the last moments. */
function wallRun(a,m,dt,mm,ux,uz,il){const v=a.vel,p=a.pos,w=a.wall,sc=a.scale||1,y=p.y+.9*sc,reach=a.radius+T.wallReach,sp=Math.hypot(v.x,v.z);let lean=0;
 if(a.slam||m.vault>0){endWall(a);w.lean=damp(w.lean||0,0,10,dt);return}
 const rx=Math.cos(a.yaw),rz=-Math.sin(a.yaw);
 if(w.on){const h=side(p.x,y,p.z,-w.normal.x,-w.normal.z,reach+.2);let n=w.normal;if(h){const l=Math.hypot(h.normal.x,h.normal.z);n.set(h.normal.x/l,0,h.normal.z/l)}
  const d=v.x*n.x+v.z*n.z;let ax=v.x-n.x*d,az=v.z-n.z*d;const l=Math.hypot(ax,az)||1;ax/=l;az/=l;
  const pushing=il>0&&ux*ax+uz*az>.1&&ux*n.x+uz*n.z<.87;m.grace=pushing?0:m.grace+dt;m.wallLeft-=dt;w.t+=dt;w.side=n.x*rx+n.z*rz<=0?1:-1;
  if(!h||m.grace>.1||sp<3.3||m.wallLeft<=0){if(!h){v.x+=n.x*.4;v.z+=n.z*.4}m.ran=true;endWall(a)}
  else{const s=a.dash.t>0?sp:Math.max(Math.min(sp,Math.max(m.wallGoal,T.wallMax*mm)),Math.min(sp+T.wallAccel*mm*dt,m.wallGoal)),f=clamp(m.wallLeft/.4,0,1),vy=lerp(-2.6,Math.max(Math.min(v.y,4.5)-4*dt,.3),f);
   v.x=ax*s-n.x*.4;v.z=az*s-n.z*.4;v.y=vy;lean=w.side}}
 else if(sp>3.3&&il>0&&m.wallLeft>0&&m.wallEnd>T.wallGap){                                         // look left and right of the way you FLY, not of the view
  const tx=v.x/sp,tz=v.z/sp,far=reach+T.wallLean;let best=far,nx=0,nz=0,hit=false;
  for(let s=-1;s<=1;s+=2){const h=side(p.x,y,p.z,-tz*s,tx*s,far);if(h&&h.dist<best){best=h.dist;nx=h.normal.x;nz=h.normal.z;hit=true}}
  const c=a.hitWall?.ghost?null:a.hitWall;let fx=v.x,fz=v.z,fs=sp;
  if(c&&Math.abs(c.y)<.3){if(m.fastT<=T.coyote&&m.fast>sp){fx=m.fx;fz=m.fz;fs=m.fast}if(-(fx*c.x+fz*c.z)/fs<.85){best=0;nx=c.x;nz=c.z;hit=true}else hit=false}   // flew into it at a slant: that counts too, with the speed from before the touch
  if(hit){const l=Math.hypot(nx,nz);nx/=l;nz/=l;const sd=nx*rx+nz*rz<=0?1:-1;
   if(ux*nx+uz*nz<.5&&fresh(a,m,nx,nz,far)){
    if(best<=reach&&v.y<4.5&&side(p.x,p.y+1.35*sc,p.z,-nx,-nz,reach+.35)){                          // tall enough to run on (not a crate)
     m.lw2.copy(m.lw);m.left2.copy(m.left);m.wallY2=m.wallY;w.on=true;w.side=sd;w.t=0;w.normal.set(nx,0,nz);m.wallY=p.y;m.grace=0;m.ran=false;a.jumps=Math.min(a.jumps,1);
     const d=fx*nx+fz*nz;let ax=fx-nx*d,az=fz-nz*d;const q=Math.hypot(ax,az)||1;ax/=q;az/=q;m.wallGoal=clamp(fs+T.wallGain*mm,T.wallSpeed*mm,Math.max(T.wallSpeed,T.wallMax)*mm);
     v.x=ax*fs-nx*.4;v.z=az*fs-nz*.4;v.y=Math.max(v.y,-1.5);lean=sd;bus.emit('wallrun',{a,on:true,side:sd})}
    else lean=sd*(1-clamp((best-reach)/T.wallLean,0,1))*.45}}}
 w.lean=damp(w.lean||0,lean,10,dt)}
/** The wall you just left takes you again only below where that run began, or when there was a gap: no climbing one wall forever. */
function fresh(a,m,nx,nz,far){const l=m.lw,q=m.lw2,p=a.pos;
 if(nx*q.x+nz*q.z>.7&&p.y>m.wallY2-.1&&Math.hypot(p.x-m.left2.x,p.z-m.left2.z)<5)return false;            // nor two walls of one corner in turns
 if(l.x===0&&l.z===0||nx*l.x+nz*l.z<.7||p.y<m.wallY-.1)return true;
 const n=clamp(Math.ceil(Math.hypot(p.x-m.left.x,p.z-m.left.z)),1,10);for(let i=1;i<n;i++){const t=i/n;if(!side(lerp(m.left.x,p.x,t),lerp(m.left.y,p.y,t)+.9,lerp(m.left.z,p.z,t),-l.x,-l.z,far+.2))return true}return false}

/** Ledge vault: pushing at an edge between shin and chest height pops you over it at the speed you came with. */
function vault(a,m,dt,ux,uz,il,most=T.vaultMax){const v=a.vel,p=a.pos,W=G.world;
 if(m.vault>0){m.vault-=dt;if(!il||ux*m.vx0+uz*m.vz0<.3){m.vault=0;return}
  const over=p.y>m.vaultTop+.03;v.x=m.vx0*m.vaultV;v.z=m.vz0*m.vaultV;v.y=over?clamp(v.y,0,1.5):Math.max(T.vaultUp,v.y);if(over)m.vault=0;return}
 if(!il||a.slam||m.knock>.2||(m.vaultLast<.6&&Math.hypot(p.x-m.vaultX,p.z-m.vaultZ)<2))return;
 const r=a.radius,sp=Math.hypot(v.x,v.z),ahead=r+Math.max(.3,.04*Math.max(sp,m.fast));
 let h=side(p.x,p.y+.5,p.z,ux,uz,ahead)||side(p.x,p.y+.06,p.z,ux,uz,ahead);if(!h)return;const wd=h.dist;let top=null,bx=0,bz=0;
 for(let i=0;i<2&&top===null;i++){const q=wd+(i?.05:.18);bx=p.x+ux*q;bz=p.z+uz*q;const t=W.ray(O.set(bx,p.y+T.vaultMax+.1,bz),DOWN,T.vaultMax+.08);if(t&&t.normal.y>.7&&t.dist>.001)top=p.y+T.vaultMax+.1-t.dist}   // the second try finds thin railings
 if(top===null)return;const H=top-p.y;if(H<.05||H>most)return;
 if(W.ray(O.set(bx,top+.05,bz),UP,a.height-.05)||W.ray(O.set(p.x,top+.45,p.z),D.set(ux,0,uz),wd+r*1.6))return;   // room to stand up there
 const along=Math.max(2.2,v.x*ux+v.z*uz,m.fx*ux+m.fz*uz),t=Math.max(0,wd-r)/along;if(v.y*t-.5*T.gravity*t*t>=H+.05)return;   // you clear it anyway
 endWall(a);m.ran=false;m.vx0=ux;m.vz0=uz;m.vaultV=along;m.vaultTop=top;m.vault=.28;m.vaultLast=0;m.vaultX=p.x;m.vaultZ=p.z;m.wallEnd=0;a.jumps=Math.min(a.jumps,1);
 v.x=ux*along;v.z=uz*along;v.y=Math.max(T.vaultUp,v.y);bus.emit('vault',{a,height:H})}
