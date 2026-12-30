// Controls: mouse, keyboard, gamepads and touch. `Input` (G.input) is the front door and hears every device; each person at the screen has their own `Hands`
// (seat.hands) that turn what THEIR device does into THEIR toy's intent, yaw and pitch; a `Pad` reads one physical gamepad. Nothing personal lives in Input.
import {Vector3} from 'three';
import {bus,clamp,lerp,smooth,wrapPi} from './util.js';import {G} from './game/state.js';import {seats,seatOf,join,leave,free,sitIn,MAX} from './game/seats.js';

/** Defaults for everything read from G.settings (js/ui/settings.js may leave any of them out). A person may have their own: seat.prefs={invertY:true}. */
const DEF={sens:1,aimSens:1,padSens:1,touchSens:1,invertY:false,toggleCrouch:false,toggleSprint:false,toggleAim:false,autoSprint:false,aimAssist:1,rumble:true,rawMouse:true,fov:85};
const opt=(n,s)=>s?.prefs?.[n]??G.settings?.[n]??DEF[n];
// physical keys (KeyboardEvent.code), so WASD stays in place on AZERTY and Dvorak
const KEYS={KeyW:'fwd',ArrowUp:'fwd',KeyS:'back',ArrowDown:'back',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',Space:'jump',ShiftLeft:'sprint',ShiftRight:'sprint',
 ControlLeft:'crouch',ControlRight:'crouch',KeyC:'crouch',KeyQ:'dash',KeyE:'shield',KeyF:'use',KeyV:'melee',KeyR:'reload',Tab:'playground'};
const MOUSE=['fire',null,'ads','dash','dash'];                                    // left, middle, right, back (mouse 4), forward
const PAD=['jump','crouch','reload','next','shield','dash','ads','fire','playground','pause','sprint','melee','next','next','prev','next'];   // standard mapping order
const BTN=['a','b','x','y','lb','rb','lt','rt','view','menu','l3','r3','up','down','left','right'];                                           // the same buttons by name: seat.tap
const MENUPAD=['Enter','Escape','KeyX','Slash','KeyQ','KeyE',null,null,null,'Escape'];
const PRESS=['jump','fire','reload','dash','shield','melee','use'];              // one-tap wishes
const TAP=.2;                                                                     // s: Zombies, X on a pad with something in front: let go earlier = reload, hold on = use it
const LEAVE=.8,GRACE=8,SIT=.8,MINE=5000;                                                           // s: hold B this long in the menu to leave; a pad that is gone gives up its place after this; hold A this long in a match to sit down; ms: a pad used this recently is not taken for a forgotten one
const NAMES={kb:{jump:'SPACE',fire:'LMB',ads:'RMB',aim:'RMB',reload:'R',dash:'Q',shield:'E',melee:'V',knife:'V',crouch:'C',slide:'C',sprint:'SHIFT',use:'F',playground:'TAB',pause:'ESC',next:'WHEEL',swap:'WHEEL',move:'WASD',look:'MOUSE',select:'ENTER',back:'ESC'},
 pad:{jump:0,crouch:1,slide:1,reload:2,use:2,next:3,swap:3,shield:4,dash:5,ads:6,aim:6,fire:7,playground:8,pause:9,sprint:10,melee:11,knife:11,select:0,back:1,move:'LS',look:'RS'},
 touch:{jump:'JUMP',fire:'FIRE',ads:'AIM',aim:'AIM',reload:'RELOAD',use:'TAP',dash:'DASH',shield:'SHIELD',melee:'KNIFE',knife:'KNIFE',crouch:'SLIDE',slide:'SLIDE',sprint:'PUSH',next:'SWAP',swap:'SWAP',playground:'TOYS',pause:'PAUSE',move:'STICK',look:'DRAG',select:'TAP',back:'BACK'}};
const PADNAMES={xbox:['A','B','X','Y','LB','RB','LT','RT','VIEW','MENU','L3','R3'],sony:['CROSS','CIRCLE','SQUARE','TRIANGLE','L1','R1','L2','R2','SHARE','OPTIONS','L3','R3'],nintendo:['B','A','Y','X','L','R','ZL','ZR','MINUS','PLUS','L3','R3']};
const CODES={jump:'Space',reload:'KeyR',dash:'KeyQ',shield:'KeyE',melee:'KeyV',knife:'KeyV',crouch:'KeyC',slide:'KeyC',use:'KeyF'};
const FIRSTPERSON=()=>G.phase==='play'||G.phase==='countdown';
const typing=t=>t&&(t.isContentEditable||t.tagName==='TEXTAREA'||t.tagName==='SELECT'||(t.tagName==='INPUT'&&!/range|checkbox|radio|button/.test(t.type)));
/** Circular dead zone: writes the stick into out {x,y,m}; m is 0..1 and starts from 0 at the edge of the dead zone. */
export function stick(x,y,out,inner=.13,outer=.95){const l=Math.hypot(x,y),m=clamp((l-inner)/(outer-inner),0,1);out.m=m;out.x=l?x/l*m:0;out.y=l?y/l*m:0;return out}
/** An analog trigger as ONE press per pull. From rest it fires at 30%, however slowly you pull, and lets go below 18%. Pumping it half way also works, but only as a quick, clear move:
 *  a fast drop of a third, then a fast squeeze of a quarter. Slow drift, a trembling finger or a trigger resting half pulled moves the marks along and never counts. m={on,peak,low}. */
export function trigger(m,v,dt=1/60){const d=dt*1.1;m.arm??=true;
 if(m.on){m.peak=Math.max(v,m.peak-d);if(v<.18||v<.5&&m.peak-v>.33){m.on=false;m.low=v;m.arm=v<.18}}
 else{if(v<.18)m.arm=true;m.low=Math.min(v,m.low+d);if(m.arm?v>.3:v>.35&&v-m.low>.25){m.on=true;m.arm=false;m.peak=v}}return m.on}
/** Look response: fine control in the middle, fast at the rim. */
export const curve=m=>.28*m+.72*m**2.7;
const kindOf=id=>/054c|sony|dualsense|dualshock|playstation/i.test(id)?'sony':/057e|nintendo|joy-con/i.test(id)?'nintendo':'xbox';
const zero=s=>{s.x=s.y=s.m=0};const usable=p=>!!p?.connected&&p.buttons.length>9;

/** One physical gamepad: which buttons went down or up since the last picture, sticks with a dead zone. */
class Pad{
 constructor(i){this.i=i;this.on=false;this.id='';this.kind='xbox';this.raw=null;this.held=new Uint8Array(16);this.was=new Uint8Array(16);this.ls={x:0,y:0,m:0};this.rs={x:0,y:0,m:0};this.tr=[{on:false,peak:0,low:0},{on:false,peak:0,low:0}];
  this.used=false;this.aAt=-1e4;this.leaveOk=false;this.hold=0;this.navKey=null;this.navT=0;this.navWait=false;this.wasUi=true;this.usedAt=-1e9;this.sit=0;this.told=false;this.guest=false}
 read(p,dt){this.was.set(this.held);if(!usable(p)){if(this.on){this.on=false;this.held.fill(0);zero(this.ls);zero(this.rs);this.used=false}return}
  if(p.id!==this.id){this.id=p.id;this.kind=kindOf(p.id)}
  this.on=true;this.raw=p;stick(p.axes[0]||0,p.axes[1]||0,this.ls);stick(p.axes[2]||0,p.axes[3]||0,this.rs);let u=this.ls.m>.25||this.rs.m>.25;
  for(let n=0;n<16;n++){const b=p.buttons[n],v=b?(n===6||n===7?trigger(this.tr[n-6],b.value||+b.pressed,dt):b.pressed):false;this.held[n]=v?1:0;if(v)u=true}this.used=u;if(u)this.usedAt=performance.now();if(this.down(0)||this.down(9))this.aAt=performance.now()}
 down(n){return this.held[n]&&!this.was[n]}
 up(n){return!this.held[n]&&this.was[n]}
 shake(strong,weak,ms){this.raw?.vibrationActuator?.playEffect?.('dual-rumble',{duration:ms,strongMagnitude:clamp(strong,0,1),weakMagnitude:clamp(weak,0,1)})?.catch?.(()=>{})}
}

/** One person's hands: everything that must never be shared. */
export class Hands{
 constructor(input,seat){this.input=input;this.seat=seat;
  this.down={};                        // action -> time it was pressed (0/undefined = up)
  this.queue={};this.seen={};          // taps waiting; taps now standing in the intent
  this.latch={crouch:false,sprint:false,ads:false};this.look={x:0,y:0};     // look = radians turned this frame
  this.slot=-1;this.slotI=-1;this.slotT=0;this.hold=0;this.x=0;this.xT=0;this.used=false;this.stamp=-1;this.rim=0;this.rumT=0;this.rumS=0;this.rumR=0;this.hitAt=-1;this.hitHead=false;this.wasBusy=false;this.wasSlide=false;
  this.aim={v:null,n:9,yaw:0,ey:0,ep:0,dyaw:0,w:0,sees:false,at:0,snap:0};this.a=new Vector3();this.b=new Vector3()}
 get me(){return this.seat.actor||(this.seat===seats[0]?G.me:null)}
 /** What this person plays with: 'keyboard' | 'pad' | 'touch'. */
 get device(){const k=this.seat.device.kind,I=this.input;return k==='pad'?'pad':k==='kb'?I.desk:I.device}
 get pad(){const d=this.seat.device,I=this.input;return d.kind==='pad'?I.pads[d.pad]:d.kind==='any'&&I.device==='pad'?I.pads[I.padI]:null}
 /** Is their toy listening? Not in a screen, not paused, not choosing a card or a toy of their own. */
 get active(){return!this.input.menu&&!G.paused&&!this.seat.busy&&!(G.draft&&seats.length<2)&&FIRSTPERSON()}
 get near(){return this.seat.near??(this.seat===seats[0]?G.near:null)}
 /** Zombies: what stands in front of this person and waits for the button (zombies/tickets.js writes it), or null. */
 get offer(){return G.mode==='zombies'?this.seat.prompt||null:null}
 clear(){this.down={};this.queue={};this.x=0;this.latch.crouch=this.latch.sprint=this.latch.ads=false;this.hold=0;this.slot=-1}

 press(a){this.down[a]=performance.now();if(!this.active)return;const L=this.latch,dev=this.device,soft=dev!=='keyboard',s=this.seat;
  if(a==='next'||a==='prev')return this.cycle(a==='next'?1:-1);
  if(a==='use'&&G.mode!=='zombies'&&!this.near)a='shield';                                                 // F: the shield, as ever; in Zombies it buys, opens and helps, and E is the shield
  if(a==='shield'&&this.near)a='use';                                                                     // standing at a mystery box: the shield key takes the toy
  if(a==='reload'&&soft&&this.near)a='use';
  if(a==='reload'&&dev==='pad'&&G.mode==='zombies'){this.x=this.offer?1:2;this.xT=0;this.used=false;if(this.x===1)return}      // x: 1 = reload or use? wish() and release() decide; 2 = it was a reload
  if(a==='crouch'&&(soft||opt('toggleCrouch',s)))L.crouch=!L.crouch;
  if(a==='sprint'&&(soft||opt('toggleSprint',s))){L.sprint=!L.sprint;L.crouch=false}
  if(a==='ads'&&(dev==='touch'||opt('toggleAim',s)))L.ads=!L.ads;
  if(a==='ads')this.aim.snap=.18;
  if(a==='jump')L.crouch=false;
  if(a==='fire')this.hold=.17;
  if(PRESS.includes(a))this.queue[a]=Math.min((this.queue[a]||0)+1,2)}
 release(a){this.down[a]=0;if(a!=='reload'||!this.x)return;const o=this.offer,need=o?.need||0;                       // let go early: it was a reload after all
  if(this.x===1&&!this.used&&this.active&&(this.xT<TAP||need<=.3&&this.xT<need))this.queue.reload=Math.min((this.queue.reload||0)+1,2);this.x=0}
 cycle(d){const me=this.me,n=me?.slots?.length||0;if(n<2)return;const now=performance.now();
  const from=this.slotT>now-400&&this.slotI>=0?this.slotI:Math.max(0,me.slots.indexOf(me.weapon?.def?.id));this.pickSlot((from+d+n)%n)}      // quick wheel clicks add up
 pickSlot(i){if(!(i<(this.me?.slots?.length||0)))return;this.slot=this.slotI=i;this.slotT=performance.now()}

 /** Once per picture. */
 update(dt){const me=this.me,on=this.active;this.look.x=this.look.y=0;
  const busy=!!this.seat.busy;if(busy!==this.wasBusy){this.wasBusy=busy;this.clear()}                     // whatever was held when the cards opened, or closed them, is over: no shot from it
  if(!me?.intent||this.seat.auto)return;                                                                  // a bot has these hands
  if(!on){this.idle(me.intent);return}
  if(me.alive)this.turn(me,dt);else if(this.input.deskHands===this){this.look.x=this.input.mx*-.002;this.look.y=this.input.my*-.002}
  this.wish(me,dt)}
 idle(i){i.x=i.z=0;i.jumpHeld=i.sprint=i.crouch=i.fireHeld=i.ads=false;for(const p of PRESS)i[p]=false;i.useHeld=false;i.slot=-1;this.seen={}}

 /** Mouse, stick and finger -> yaw and pitch. */
 turn(me,dt){const I=this.input,s=this.seat,ads=me.ads||0,z=clamp(me.zoomFov||1,.1,1)*lerp(1,opt('aimSens',s),ads);     // same hand movement = same distance on screen: camera.js shrinks the picture by exactly zoomFov
  const desk=I.deskHands===this,dev=this.device,pad=dev==='pad',touch=dev==='touch';let x=0,y=0;
  if(desk){x=-I.mx*.0021*opt('sens',s)*z;y=-I.my*.0021*opt('sens',s)*z;if(I.edge&&!I.locked)x-=I.edge*3.2*dt*z}
  if(pad||touch){const r=s.rs,T=I.t,k=this.assist(me,dt),zs=lerp(1,Math.max(.22,z),ads);let ax=0,ay=0;
   if(pad&&r.m>0){const c=curve(r.m)/r.m*opt('padSens',s);this.rim=r.m>.96&&Math.abs(r.x)>.7?Math.min(1,this.rim+dt*4):0;                                   // holding the rim speeds up for quick turns
    ax=-r.x*c*(4+2.6*this.rim*(1-ads))*dt;ay=-r.y*c*2.7*dt}else this.rim=0;
   if(touch){const l=Math.hypot(T.lx,T.ly),q=.0056*opt('touchSens',s)*(1+Math.min(1,l/45)*.8);ax-=T.lx*q;ay-=T.ly*q}
   x+=ax*zs*k;y+=ay*zs*k;
   const a=this.aim,w=a.w||0,busy=r.m>.05||s.ls.m>.2||touch&&T.m>.2||ax||ay;
   if(w>0){if(busy)x+=clamp(a.dyaw,-.06,.06)*w*lerp(.35,.55,ads);                                                                                          // walk with a target that crosses in front of you
    if(a.snap>0){const f=(1-Math.exp(-11*dt))*w;x+=a.ey*f;y+=a.ep*f}}}
  this.aim.snap-=dt;if(opt('invertY',s))y=-y;
  const p=clamp(me.pitch+y,-1.54,1.54);this.look.x=x;this.look.y=p-me.pitch;me.yaw+=x;me.pitch=p}
 /** Finds the enemy nearest the crosshair; returns the look speed scale (1 = free, about .5 = on a body). */
 assist(me,dt){const A=this.aim,s=opt('aimAssist',this.seat)*(1+(me.stats?.aimHelp||0));A.w=0;A.dyaw=0;if(!s||me.weapon?.def?.cls==='melee'){A.v=null;return 1}
  const e=this.a.set(me.pos.x,me.pos.y+me.eye,me.pos.z),mates=G.mode==='zombies';let best=null,bn=3,by=0,bp=0,bt=0;
  for(const v of G.actors){if(v===me||!v.alive||v.protect>0||me.side&&me.side===v.side||mates&&v.team===me.team||mates&&v.isMe)continue;const dx=v.pos.x-e.x,dy=v.pos.y+v.height*.62-e.y,dz=v.pos.z-e.z,d=Math.hypot(dx,dz);if(d>70||d<.6)continue;
   const ty=Math.atan2(-dx,-dz),ey=wrapPi(ty-me.yaw),ep=Math.atan2(dy,d)-me.pitch,n=Math.hypot(ey/Math.atan((v.radius+.25)/d+.012),ep/Math.atan(v.height*.55/d+.012));if(n<bn){bn=n;best=v;by=ey;bp=ep;bt=ty}}
  if(!best){A.v=null;return 1}
  if(A.v!==best||G.time-A.at>.1||G.time<A.at){A.at=G.time;const same=A.v===best;A.sees=!G.world?.los||G.world.los(e,this.b.set(best.pos.x,best.pos.y+best.height*.62,best.pos.z))||this.atBoards(best,e);if(!same)A.yaw=bt;A.v=best}
  A.dyaw=wrapPi(bt-A.yaw);A.yaw=bt;A.ey=by;A.ep=bp;A.n=bn;if(!A.sees)return 1;
  A.w=smooth((2.1-bn)/1.3)*Math.min(s,1);if(A.snap>0)A.w=Math.max(A.w,smooth((3-bn)/1.5)*Math.min(s,1));
  return 1-smooth((2.1-bn)/1.3)*.52*Math.min(s,1.5)}

 /** Zombies: a guest at a window stands behind planks that stop the eye but not the shot. It counts as seen when you can see the inside of its window. */
 atBoards(v,e){const w=v.mode==='window'&&v.lane!=null&&v.win;return!!w&&G.world.los(e,this.b.set(w.x-Math.sin(w.ry)*.45,w.y+1.2,w.z-Math.cos(w.ry)*.45))}

 /** Buttons -> intent. */
 wish(me,dt){const i=me.intent,D=this.down,L=this.latch,s=this.seat,T=this.input.t,dev=this.device,soft=dev!=='keyboard',touch=dev==='touch',ls=s.ls;
  if(this.x){const w=this.xT;this.xT+=dt;if(this.x===1&&this.offer&&w<TAP&&this.xT>=TAP)this.queue.use=1;if(this.x===1&&!this.used&&!this.offer){this.x=2;this.queue.reload=1}}                // X is down and the thing in front is gone (you ran past): reload
  const ran=G.time!==this.stamp;this.stamp=G.time;                                                        // has the game stepped since the last frame? (freeze frames, slow motion)
  for(const p of PRESS){if(this.seen[p]&&!ran)continue;                                                   // not looked at yet: leave it standing
   if(this.queue[p]>0&&me.alive){this.queue[p]--;i[p]=this.seen[p]=true}else{i[p]=this.seen[p]=false;if(!me.alive)this.queue[p]=0}}
  if(ran||this.slot>=0){i.slot=this.slot;this.slot=-1}
  let x=axis(D.right,D.left),z=axis(D.fwd,D.back);if(x&&z){x*=Math.SQRT1_2;z*=Math.SQRT1_2}
  if(ls.m>0){x+=ls.x;z-=ls.y}if(touch&&T.m>0){x+=T.x;z+=T.z}const l=Math.hypot(x,z);if(l>1){x/=l;z/=l}i.x=x;i.z=z;
  if(L.sprint&&(z<.3||L.crouch))L.sprint=false;
  if(this.wasSlide&&!me.slide?.on&&soft)L.crouch=false;this.wasSlide=me.slide?.on;                        // pad and touch: one tap slides, then you stand up again
  i.sprint=!!(L.sprint||(!soft&&!opt('toggleSprint',s)&&D.sprint)||(opt('autoSprint',s)&&z>.6)||(touch&&T.m>.93&&z>.5));
  i.crouch=!!(L.crouch||(!soft&&!opt('toggleCrouch',s)&&D.crouch));
  i.jumpHeld=!!D.jump||i.jump;
  i.useHeld=!!D.use||this.x===1||this.x===2&&this.offer?.cost===0&&this.offer.ok;                                         // a reload that was already running may turn into helping a friend, never into a purchase
  this.hold=me.alive?this.hold-dt:0;i.fireHeld=!!D.fire||i.fire||this.hold>0;                              // a quick tap stays pressed until the gun has really fired (at most .17 s)
  i.ads=!!(L.ads||(!touch&&!opt('toggleAim',s)&&D.ads))}

 /** Shake this person's gamepad (heavy and light motor 0..1, milliseconds) or buzz the phone. rank says what the news is worth: 0 what your own toy does (shots, steps), 1 what you did to somebody, 2 what happens to you.
  *  Better news always cuts in, so a hit is felt through the shot that made it; of the same worth a weaker shake never cuts off a stronger one. */
 rumble(strong,weak=0,ms=100,force=false,rank=1){if(!opt('rumble',this.seat)||this.input.menu&&!force)return;const now=performance.now(),s=strong+weak*.5;if(now<this.rumT&&(rank<this.rumR||rank===this.rumR&&s<this.rumS))return;this.rumT=now+ms;this.rumS=s;this.rumR=rank;
  const d=this.device;if(d==='pad')this.pad?.shake(strong,weak,ms);else if(d==='touch'&&s>.4)navigator.vibrate?.(Math.min(60,ms*.35)|0)}
}

export class Input{
 constructor(canvas){this.canvas=canvas;this.device=matchMedia?.('(hover:none) and (pointer:coarse)').matches?'touch':'keyboard';   // what was touched last
  this.desk=this.device;               // the same without gamepads: 'keyboard' (with the mouse) or 'touch'
  this.menu=true;                      // true: a screen for everybody has the controls (UI called unlock)
  this.want=false;this.locked=false;   // we want the mouse / we have it
  this.free=!canvas.requestPointerLock;// the page may not take the mouse (embedded frame): steer with the plain cursor
  this.mx=this.my=0;this.edge=0;this.wheel=0;this.wheelT=0;this.fails=0;this.lostAt=-1e4;this.avg=0;
  this.pads=[];this.padI=-1;this.kind='xbox';this.layout=null;this.touchAt=-1e4;                          // padI: the gamepad of somebody playing alone
  this.deskAt=this.padAt=-1e6;this.t={x:0,z:0,m:0,lx:0,ly:0};this.waiting=[];                                                         // touch stick; seats whose gamepad is gone
  for(let i=0;i<4;i++)this.pads.push(new Pad(i));
  for(const s of seats)this.of(s);this.listen();this.touch=new TouchPad(this);this.haptics();navigator.keyboard?.getLayoutMap?.().then(m=>{this.layout=m},()=>{})}
 /** This person's hands. */
 of(s){return s.hands||=new Hands(this,s)}
 /** The hands on mouse, keyboard and touch screen; null when everybody has a gamepad. */
 get deskHands(){for(const s of seats)if(s.device.kind!=='pad')return this.of(s);return null}
 get latch(){return(this.deskHands||this.of(seats[0])).latch}
 get look(){return this.of(G.seat||seats[0]).look}

 // ---------------------------------------------------------------- who has the controls
 /** Playing right now: not in a screen, not paused, not choosing a card (the current person: inside withSeat that one, else the first). */
 get active(){return this.of(G.seat||seats[0]).active}
 /** Give the controls to the game (and take the mouse). Call it from a click or key press when you can. With a seat and several people: only that person's panel closes. */
 lock(seat){if(seat&&seats.length>1&&!this.menu){seat.busy=false;const d=this.deskHands;if(d?.seat===seat&&this.desk!=='touch'){this.want=true;this.grab()}return}
  if(seat)seat.busy=false;this.menu=false;const d=this.deskHands;this.want=!!d&&d.device!=='touch';this.fails=0;this.mx=this.my=this.edge=0;for(const s of seats)this.of(s).queue={};if(this.want)this.grab()}
 /** Give the mouse back to a screen. Does not pause. With a seat and several people: only that person gets a panel, the others play on. */
 unlock(seat){if(seat&&seats.length>1&&!this.menu&&FIRSTPERSON()){seat.busy=true;if(this.deskHands?.seat===seat)this.letGo();return}
  this.menu=true;this.clear();this.letGo()}
 letGo(){this.want=false;this.canvas.style.cursor='';if(document.pointerLockElement)document.exitPointerLock?.()}
 clear(){for(const s of seats)this.of(s).clear();this.edge=0;this.mx=this.my=0}
 grab(raw=opt('rawMouse')){if(this.free||this.locked||!this.want||this.asking)return;
  this.asking=true;const gesture=navigator.userActivation?.isActive??true,done=()=>{this.asking=false},no=e=>{done();
   if(raw&&e?.name==='NotSupportedError')return this.grab(false);                                         // no raw movement on this system
   if(e?.name==='SecurityError'||/sandbox/i.test(e?.message||''))return this.setFree();
   if(gesture&&performance.now()-this.lostAt>2500&&++this.fails>2)return this.setFree();                  // refused three real clicks: stop asking
   if(gesture&&this.want)setTimeout(()=>this.grab(raw),350)};                                             // browsers refuse for about a second after Esc
  this.refused=no;try{const p=this.canvas.requestPointerLock(raw?{unadjustedMovement:true}:undefined);if(p?.then)p.then(done,no);else setTimeout(done,400)}catch(e){no(e)}}
 setFree(){if(this.free)return;this.free=true;bus.emit('notice',{text:'Move the mouse to look',sub:'Push the edge of the screen to keep turning',color:'#ffb52e'})}
 pause(on=true,seat=null){if(on===!!G.paused||(on&&!FIRSTPERSON()))return;bus.emit('pause',{on,seat})}
 setDevice(d,kind){if(d!=='pad')this.desk=d;if(seats[0].device.kind!=='any'&&!this.menu&&!G.paused)return;             // several people play on several devices: nothing on screen should flip back and forth
  if(this.device===d&&(!kind||kind===this.kind))return;this.device=d;if(kind)this.kind=kind;bus.emit('device',{device:d})}
 /** Name of the key or button for an action on this person's device: prompt('jump') -> 'SPACE' | 'A' | 'JUMP'. Without a seat: the person being drawn, or the device last used. */
 prompt(a,seat=G.seat){const h=seats.length>1&&seat?this.of(seat):null,d=h?h.device:this.device,kind=h?.pad?.kind||this.kind;
  if(d==='pad'){const n=NAMES.pad[a];return typeof n==='number'?PADNAMES[kind][n]:n??a.toUpperCase()}
  if(d==='touch')return NAMES.touch[a]??a.toUpperCase();
  const l=CODES[a]&&this.layout?.get(CODES[a]);return l&&l.trim().length===1?l.toUpperCase():NAMES.kb[a]??a.toUpperCase()}

 // ---------------------------------------------------------------- presses
 /** An action goes down on this person's device (no person given: mouse, keys, touch). */
 press(a,h=this.deskHands){const seat=h?.seat||null;if(a==='pause')return setTimeout(()=>this.pause(!G.paused,seat));    // after this event, so the same Esc cannot also close the menu
  if(a==='playground'){if(FIRSTPERSON()&&!G.paused&&!seat?.busy)bus.emit('playground',{seat,book:G.mode!=='practice'});return}   // book: look things up, take nothing
  h?.press(a)}
 release(a,h=this.deskHands){h?.release(a)}

 // ---------------------------------------------------------------- browser events
 listen(){const on=(t,e,f,o)=>t.addEventListener(e,f,o),c=this.canvas,ours=e=>e.target===c||e.target===document.body||e.target===document.documentElement||e.target===document||this.touch?.el.contains(e.target);
  const ghost=()=>performance.now()-this.touchAt<900,live=()=>!!this.deskHands?.active;                   // ghost: mouse events a browser makes up after a tap
  on(window,'keydown',e=>{if(!e.pad&&e.isTrusted){this.deskAt=performance.now();this.setDevice('keyboard')}},true);                         // screens swallow keys, so notice the device first
  on(window,'keydown',e=>{if(e.pad||typing(e.target))return;const a=KEYS[e.code],on=live();
   if(e.code==='Escape'){if(!e.repeat&&!this.menu&&!G.paused&&FIRSTPERSON()&&!(G.draft&&seats.length<2)&&!this.deskHands?.seat.busy)this.press('pause');return}
   if(e.code==='Tab'&&FIRSTPERSON()&&!G.paused&&!this.menu){e.preventDefault();if(!e.repeat)this.press('playground');return}
   if(e.metaKey||e.altKey&&!a)return;
   if(on&&(a||e.code==='Slash'||e.code==='Quote'))e.preventDefault();                                     // no page scroll, no quick find
   if(e.repeat)return;
   if(on&&/^(Digit|Numpad)\d$/.test(e.code)){this.deskHands.pickSlot((+e.code.slice(-1)+9)%10);return}
   if(a)this.press(a)});
  on(window,'keyup',e=>{if(e.pad)return;if(/^Meta/.test(e.code)){const h=this.deskHands;if(h)h.down={};return}                     // macOS sends no key-up for keys held with Cmd
   const a=KEYS[e.code];if(a)this.release(a)});
  on(window,'mousedown',e=>{if(e.seat||ghost())return;this.deskAt=performance.now();this.setDevice('keyboard');if(!live()||!(this.locked||ours(e)))return;
   e.preventDefault();window.focus?.();
   if(!this.locked&&!this.free){this.want=true;this.grab();if(!this.free)return}                          // this click takes the mouse, it does not shoot
   const a=MOUSE[e.button];if(a)this.press(a)});
  on(window,'mouseup',e=>{if(e.seat)return;const a=MOUSE[e.button];if(a)this.release(a);if(e.button>2&&FIRSTPERSON())e.preventDefault()});
  on(window,'auxclick',e=>{if(FIRSTPERSON())e.preventDefault()});
  on(window,'contextmenu',e=>{if(FIRSTPERSON()||this.device==='touch')e.preventDefault()});
  on(window,'mousemove',e=>{if(e.seat||ghost())return;const x=e.movementX||0,y=e.movementY||0,m=Math.abs(x)+Math.abs(y);if(this.device!=='keyboard'){if(m<4)return;this.setDevice('keyboard')}   // not deskAt: a nudged mouse on the TV table is nobody at the desk, a click or a key is
   
   if(!live())return;if(!this.locked){if(!ours(e)){this.edge=0;return}
    const f=clamp(e.clientX/innerWidth*2-1,-1,1);this.edge=this.free&&Math.abs(f)>.8?Math.sign(f)*((Math.abs(f)-.8)/.2)**1.5:0}
   if(m>260&&m>14*(this.avg+6)){this.avg=m*.2;return}this.avg=lerp(this.avg,m,.35);                       // some browsers report one wild jump now and then
   this.mx+=x;this.my+=y});
  on(document,'mouseleave',()=>{this.edge=0});
  on(window,'wheel',e=>{if(!live())return;e.preventDefault();const now=performance.now();if(now-this.wheelT>250)this.wheel=0;this.wheelT=now;
   this.wheel+=e.deltaMode?e.deltaY*40:e.deltaY;if(Math.abs(this.wheel)>=40){this.deskHands.cycle(Math.sign(this.wheel));this.wheel=0}},{passive:false});
  on(document,'pointerlockchange',()=>{const had=this.locked;this.locked=document.pointerLockElement===c;this.asking=false;
   if(this.locked){this.fails=0;this.mx=this.my=this.edge=0;if(!this.want)document.exitPointerLock()}
   else if(had){this.lostAt=performance.now();if(this.want&&!this.menu)this.pause(true,this.deskHands?.seat)}});     // the player pressed Esc or left the window
  on(document,'pointerlockerror',()=>{if(this.asking)this.refused?.({name:'',message:''})});
  on(window,'blur',()=>{this.clear()});
  on(document,'visibilitychange',()=>{if(document.hidden&&!this.menu)this.pause()});
  on(window,'beforeunload',e=>{if(FIRSTPERSON()&&this.deskHands?.down.crouch&&this.desk==='keyboard')e.preventDefault()});   // Ctrl (slide) + W would close the tab
  on(document,'fullscreenchange',()=>{const k=navigator.keyboard;if(document.fullscreenElement)k?.lock?.(['KeyW','KeyA','KeyS','KeyD','KeyR','KeyE','KeyF','KeyQ','KeyC','KeyV','Tab']).catch(()=>{});else k?.unlock?.()});
  bus.on('pause',e=>{const o=!!e?.on;G.paused=o;if(o)this.unlock();else if(FIRSTPERSON())this.lock()});
  bus.on('levelready',()=>{this.menu=false;for(const s of seats)s.busy=false;this.clear()});bus.on('menu',()=>{for(const s of seats){s.busy=false;if(s.standin)this.standIn(s,false)}this.unlock()});bus.on('matchend',()=>this.unlock());
  bus.on('draft',e=>{const s=e?.a?seatOf(e.a):seats[0],h=s&&this.of(s);if(h){h.queue={};h.latch.ads=h.latch.crouch=false;h.down.fire=0;h.hold=0}});
  for(const n of['shot','swing'])bus.on(n,e=>{const h=seatOf(e.a)?.hands;if(h)h.hold=0});
  // somebody sat down: from now on every device has one owner. The first person keeps what they were holding
  bus.on('join',e=>{const s=e.seat,f=seats[0],h=this.of(s);h.clear();s.busy=false;s.lostT=0;if(f!==s&&f.device.kind==='any'&&!s.auto){const mine=this.padAt>this.deskAt&&this.pads[this.padI]?.on&&this.padI!==s.device.pad;f.device=mine?{kind:'pad',pad:this.padI}:{kind:'kb',pad:-1};this.of(f).clear()}
   if(s.device.pad>=0)h.rumble(.5,.6,160,true)});
  bus.on('leave',e=>{const s=e.seat;s.busy=false;s.hands?.clear();s.tap.clear();zero(s.ls);zero(s.rs);const q=this.pads[s.device.pad];if(q){q.guest=FIRSTPERSON();q.sit=0}
   if(seats.length===1){this.of(seats[0]).clear();if(e.first?.kind==='pad'&&FIRSTPERSON()){this.padI=e.first.pad;this.padAt=performance.now();this.device='pad';this.kind=this.pads[this.padI]?.kind||this.kind}else if(FIRSTPERSON()&&this.padI===s.device.pad){this.padI=-1;this.device=this.desk}}})}

 // ---------------------------------------------------------------- once per rendered frame
 update(dt){this.poll(dt);this.touch.update();const d=this.deskHands,on=d?.active&&d.me,hideIt=on?!this.locked&&d.device!=='touch':!d&&!this.menu&&!G.paused,cur=hideIt?'none':'';if(this.cur!==cur)this.canvas.style.cursor=this.cur=cur;
  for(const s of seats)this.of(s).update(dt);
  this.mx=this.my=this.t.lx=this.t.ly=0}

 // ---------------------------------------------------------------- gamepads
 ownerOf(i){for(const s of seats)if(s.device.kind==='pad'&&s.device.pad===i&&!s.auto)return s;return seats[0].device.kind==='any'&&this.padI===i?seats[0]:null}
 poll(dt){const raw=navigator.getGamepads?.()||[],P=this.pads,first=seats[0],alone=first.device.kind==='any';let n=0;
  while(P.length<raw.length)P.push(new Pad(P.length));
  for(const p of P){p.read(raw[p.i],dt);if(p.on)n++}
  // alone at the screen: whichever pad you pick up is yours. In the menu a second pad does not take over, it may join
  if(alone){const cur=P[this.padI],inMenu=G.phase==='menu',fight=FIRSTPERSON()&&!G.paused,now=performance.now();if(!cur?.on)this.padI=-1;
   if(!cur?.used)for(const p of P)if(p.on&&p.used&&(this.padI<0||!inMenu&&p.i!==this.padI)){
    if(fight&&(p.guest||this.padI>=0&&now-cur.usedAt<MINE))continue;                                         // you are playing and a friend picks up another pad: it does not take your toy, stray() answers it
    this.padI=p.i;if(inMenu&&document.documentElement?.dataset?.nav!=='keys'&&!(p.down(9)&&this.deskAt>this.padAt)){p.was.set(p.held);p.navWait=true}break}     // no ring on the screen yet: the first press only wakes the pad, it starts nothing
   const c=P[this.padI];if(c?.used){this.fresh=this.deskAt>this.padAt;this.padAt=now;this.setDevice('pad',c.kind)}
   if(cur&&!cur.on&&this.device==='pad'&&!this.menu)this.gone(first)}
  for(const p of P){if(!p.on)continue;const s=this.ownerOf(p.i);if(s){if(!alone&&p.used)this.setDevice('pad',p.kind);this.feed(s,p,dt,n)}else this.stray(p,dt)}
  this.lost(dt);
  for(const s of seats){const h=this.of(s);if(!h.pad?.on||s.auto){s.tap.clear();zero(s.ls);zero(s.rs)}}}

 /** A pad that nobody owns: it finds its old seat, or A (or Menu) in the menu sits down next to you. In a match you hold it: a friend takes over from a bot, but a pad under a cushion never splits the picture. */
 stray(p,dt=1/60){if(p.sit>0)return this.asks(p,dt);if(!(p.down(0)||p.down(9)||p.used&&this.waiting.length))return;
  const w=this.waiting.find(s=>s.padId===p.id)||this.waiting[0];if(w){w.device=w.device.kind==='any'?w.device:{kind:'pad',pad:p.i};if(w.device.kind==='any')this.padI=p.i;p.was.set(p.held);p.navWait=true;return}
  if(!(p.down(0)||p.down(9)))return;if(FIRSTPERSON()&&!G.paused){p.sit=1e-6;p.told=false;return}if(G.phase!=='menu')return;
  for(const o of this.pads)if(o!==p&&o.on&&performance.now()-o.aAt<70&&this.twin(o,p))return;  // Steam and some drivers show ONE gamepad twice: no ghost at the table
  if(seats.length>=MAX){bus.emit('ui',{name:'error'});return}
  join({kind:'pad',pad:p.i});p.was.set(p.held);p.navWait=true}
 /** Somebody without a toy presses A in a running match: answer at once, and let them in when they keep holding. */
 asks(p,dt){const on=p.held[0]||p.held[9];p.sit+=dt;if(!FIRSTPERSON()||G.paused){p.sit=0;return}
  if(!p.told&&(p.sit>.12||!on)){p.told=true;for(const o of this.pads)if(o!==p&&o.on&&Math.abs(o.aAt-p.aAt)<120){p.sit=0;return}          // one gamepad that the system shows twice, or two people jumping: not a request
   const full=seats.length>=MAX,ok=!full&&free().length>0,A=PADNAMES[p.kind][0],now=performance.now();if(!ok)p.sit=0;
   if(now-(this.saidAt??-1e4)>(ok?1200:4000)){this.saidAt=now;bus.emit('notice',ok?{text:`Hold ${A} to join`,sub:'You take over from a bot',color:'#ffb52e'}:{text:full?'All six seats are taken':'You can join after this match',color:'#ffb52e'})}p.shake(.1,.4,70);if(!ok)return}
  if(!on){p.sit=0;return}if(p.sit<SIT)return;p.sit=0;const s=sitIn({kind:'pad',pad:p.i});if(!s)return;p.guest=false;p.was.set(p.held);p.navWait=true;
  bus.emit('notice',{a:s.actor,text:'You are '+s.actor.name,sub:s.actor.kos?`With ${s.actor.kos} knockout${s.actor.kos>1?'s':''} already`:'Go get them',color:'#ffb52e'})}
 twin(a,b){for(let n=0;n<16;n++)if(a.held[n]!==b.held[n])return false;return Math.abs(a.ls.x-b.ls.x)+Math.abs(a.ls.y-b.ls.y)+Math.abs(a.rs.x-b.rs.x)+Math.abs(a.rs.y-b.rs.y)<.02}

 /** A person's pad -> their sticks and taps, then their toy, their panel or the screen for everybody. */
 feed(s,p,dt,n){const h=this.of(s),T=s.tap;T.clear();s.padId=p.id;s.kind=p.kind;for(let b=0;b<16;b++)if(p.up(b))h.release(PAD[b]);
  if(this.device!=='pad'&&s.device.kind==='any'){zero(s.ls);zero(s.rs);return}
  Object.assign(s.ls,p.ls);Object.assign(s.rs,p.rs);const live=h.active,ui=!live,own=s.busy&&!G.paused,home=G.phase==='menu',i=seats.indexOf(s);
  if(!(own===false&&s.busy))for(let b=0;b<16;b++)if(p.down(b))T.add(BTN[b]);                              // a panel lying behind the pause screen hears nothing
  // the ring (ui/cursor.js) owns A and the right trigger while it is out; moving the focus puts it away
  const C=ui&&s.cursor?.on?s.cursor:null;if(C){if(p.down(0)||p.down(7))C.press=true;if(p.up(0)||p.up(7))C.release=true;T.delete('a');T.delete('rt')}
  // somebody at mouse and keyboard, then a pad: Menu makes it player 2, Menu again gives it back. Nobody touched mouse or keyboard since: you are alone on the sofa, and Menu only shows where the ring is
  if(home&&p.down(9)&&G.home!==false){if(i===0&&s.device.kind==='any'&&this.fresh){T.clear();const q=join({kind:'pad',pad:p.i});if(q){q.split=true;bus.emit('split',{seat:q});p.navWait=true}return}
   if(i>0&&s.split){this.goodbye(s,p);return}}
  // B held in the menu: get up from the sofa
  if(p.down(1))p.leaveOk=home&&i>0&&!s.busy;
  if(home&&p.leaveOk&&p.held[1]){p.hold+=dt;s.leaving=clamp((p.hold-.15)/(LEAVE-.15),0,1);if(p.hold>LEAVE){this.goodbye(s,p);return}}else{if(p.hold>0&&p.hold<.35&&p.leaveOk&&home&&G.home===true&&!s.busy){this.goodbye(s,p);return}p.hold=0;s.leaving=0}
  for(let b=0;b<16;b++){if(!p.down(b))continue;
   if(b===9&&FIRSTPERSON()&&!G.paused&&!this.menu){this.press('pause',h);continue}
   if(b===8){if(!own)this.press('playground',h);continue}
   if(live)h.press(PAD[b]);
   else{h.down[PAD[b]]=0;if(!own&&b<10&&MENUPAD[b]&&!(b===0&&C)&&!(b===1&&home&&i>0&&G.home===true)){if(this.key(MENUPAD[b],s)&&b===2)this.key('Minus',s)}}}
  // screens: stick and d-pad become arrow keys that repeat while held
  const B=p.held,ls=p.ls,k=ui?B[12]?'ArrowUp':B[13]?'ArrowDown':B[14]?'ArrowLeft':B[15]?'ArrowRight':ls.m>.5?(Math.abs(ls.x)>Math.abs(ls.y)?(ls.x>0?'ArrowRight':'ArrowLeft'):(ls.y>0?'ArrowDown':'ArrowUp')):null:null;
  if(ui!==p.wasUi){p.wasUi=ui;p.navWait=ui}if(p.navWait){if(k||ls.m>.3)return;p.navWait=false}             // a stick still pushed from the fight must not move the menu
  if(k&&C)s.cursor.on=false;
  if(own){p.navKey=null;return}
  if(k!==p.navKey){p.navKey=k;p.navT=.36;if(k)this.key(k,s)}else if(k&&(p.navT-=dt)<0){p.navT=.11;this.key(k,s,true)}}
 goodbye(s,p){p.hold=0;s.leaving=0;s.split=false;p.navWait=true;p.shake(.2,.5,120);if(this.padI===p.i&&seats.length<=2)this.padI=-1;leave(s);bus.emit('ui',{name:'back'})}

 /** Batteries. The game waits; the pad finds its seat again by itself. In the menu an empty place is cleared after a while. */
 gone(s){if(this.waiting.includes(s))return;this.waiting.push(s);s.lostT=0;this.of(s).clear();bus.emit('padlost',{seat:s});if(FIRSTPERSON()&&!G.paused)this.pause(true,s)}
 lost(dt){for(const s of seats)if(s.device.kind==='pad'&&!s.auto&&!this.pads[s.device.pad]?.on)this.gone(s);const W=this.waiting;
  for(let k=W.length-1;k>=0;k--){const s=W[k];let back=!seats.includes(s);
   if(s.device.kind==='any')back||=this.pads[this.padI]?.on||this.device!=='pad'||G.phase==='menu';
   else if(this.pads[s.device.pad]?.on)back=true;
   else if(G.phase==='menu'&&(s.lostT+=dt)>GRACE){back=true;if(seats.indexOf(s)>0)leave(s);else s.device={kind:'kb',pad:-1}}
   else if(FIRSTPERSON()&&!G.paused&&!s.standin&&(s.lostT+=dt)>GRACE){const who=s.name||'Player '+(s.i+1);bus.emit('notice',{text:who+' is away',sub:'A bot plays on',color:'#ffb52e'});                    // the others chose to play on: no statue in the arena, no dead view
    if(seats.indexOf(s)>0){back=true;leave(s)}else this.standIn(s,true)}
   if(back){W.splice(k,1);if(s.standin)this.standIn(s,false);bus.emit('padback',{seat:s})}}}
 /** The first seat cannot get up: a bot holds the toy until the pad is back. main.js owns the brains. */
 standIn(s,on){s.standin=s.auto=on;this.of(s).clear();bus.emit('standin',{seat:s,on})}

 /** Sends a real key press to the screen that is open, so every menu works with a gamepad. e.pad=true, e.seat = who pressed it. Returns true if no screen wanted it. */
 key(code,seat=null,repeat=false){const t=document.activeElement||document.body,key={Minus:'-',Slash:'/',KeyQ:'q',KeyE:'e',KeyX:'x'}[code]||code,mk=n=>{const e=new KeyboardEvent(n,{key,code,repeat,bubbles:true,cancelable:true});e.pad=true;e.seat=seat;return e};
  const free=t.dispatchEvent(mk('keydown'));t.dispatchEvent(mk('keyup'));if(!free)return false;
  if(code==='Enter'&&t.matches?.('button,a,[role=button],input[type=checkbox]'))t.click();                // browsers ignore made-up Enter and arrows, so do what they would
  else if(t.type==='range'&&/Left|Right/.test(code)){code==='ArrowRight'?t.stepUp():t.stepDown();t.dispatchEvent(new Event('input',{bubbles:true}));t.dispatchEvent(new Event('change',{bubbles:true}))}
  return true}
 /** Shake somebody's gamepad: rumble(strong, weak, ms, seat). Without a seat: the person being handled now. */
 rumble(strong,weak=0,ms=100,seat=G.seat||seats[0]){this.of(seat).rumble(strong,weak,ms)}
 haptics(){const on=(n,f)=>bus.on(n,f),h=a=>a&&seatOf(a)?.hands,go=(a,strong,weak,ms,rank=0)=>h(a)?.rumble(strong,weak,ms,false,rank),SOFT=/burn|poison|thorns/;
  on('shot',e=>{const k=e.def?.kick??1;go(e.a,.16+k*.24,.25+k*.15,45+k*45)});
  // a miss is a dull thud, a hit answers sharp and light on top of it, once per step however many pellets land. Fire and poison tick on without a word
  on('hit',e=>{const soft=SOFT.test(e.kind);if(soft)go(e.v,.1,.25,70);else go(e.v,.35+(e.dmg||0)/70,.4,120,2);if(e.a===e.v||soft)return;const H=h(e.a);if(!H)return;
   if(e.melee)H.rumble(.6,.5,90);else if(H.hitAt!==G.time||e.head&&!H.hitHead){H.hitAt=G.time;H.hitHead=!!e.head;H.rumble(e.head?.5:.3,e.head?1:.8,e.head?90:60)}});
  on('ko',e=>{go(e.v,1,1,380,2);if(e.a!==e.v)go(e.a,.8,.7,160,1)});on('streak',e=>go(e.a,.9,1,260,1));
  on('explode',e=>{for(const s of seats){const m=s.actor;if(!m||!e.pos)continue;const d=Math.hypot(e.pos.x-m.pos.x,e.pos.y-m.pos.y,e.pos.z-m.pos.z),k=1-d/((e.r||3)*3+4);if(k>0)this.of(s).rumble(k,k*.6,140+k*180)}});
  // your own moves: each has its own touch, all of them soft
  on('land',e=>{if(e.speed>4)go(e.a,clamp(e.speed/26,.12,.9),.1,80)});on('jump',e=>{if(e.n>1)go(e.a,.1,.3,50)});on('walljump',e=>go(e.a,.35,.3,80));on('wallrun',e=>{if(e.on)go(e.a,.15,.25,60)});
  on('slide',e=>{if(e.on)go(e.a,.25,.35,110)});on('vault',e=>go(e.a,.2,.2,60));on('dash',e=>go(e.a,.35,.5,110));on('nodash',e=>go(e.a,0,.2,35));on('pad',e=>go(e.a,.6,.4,140));on('slam',e=>go(e.a,1,.6,220));
  on('bump',e=>{const k=e.kind==='slide'?.5:.7;go(e.a,k,.4,110,1);go(e.v,k,.5,130,2)});
  on('shield',e=>{if(e.on)go(e.a,.2,.4,70);else if(e.broken)go(e.a,.7,.5,160,2)});on('block',e=>e.parry?go(e.a,.7,1,130,2):go(e.a,.5,.8,90,2));
  on('heal',e=>{if(e.rest?e.rest!=='more':e.amount>=8)go(e.a,0,.3,90)});on('stuck',e=>go(e.v,.3,.6,200,2));on('frozen',e=>go(e.v,.4,.6,180,2));on('reloaded',e=>go(e.a,.2,.45,40));
  on('z:nope',e=>go(e.a,.12,.3,55));on('z:buy',e=>go(e.a,.3,.5,90));on('z:gift',e=>go(e.to,.2,.5,90));on('z:up',e=>{go(e.a,.4,.6,200,1);if(e.by!==e.a)go(e.by,.3,.5,120,1)})}
}
/** Two opposite keys: the one pressed last wins, so quick left-right strafes never stall. */
const axis=(a,b)=>a&&b?(a>b?1:-1):a?1:b?-1:0;

// ------------------------------------------------------------------ phone controls: moulded toy buttons
const ic=(p,w=5)=>`<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`,F='fill="currentColor"';
const ICON={fire:ic(`<path ${F} stroke-width="3" d="M15 24c0-9 4-15 9-19 5 4 9 10 9 19v7H15z"/><path ${F} stroke-width="3" d="M14 37h20v6H14z"/>`),
 jump:ic('<path d="M11 24 24 11l13 13M24 13v17M12 39h24"/>',6),slide:ic('<path d="M11 21l13 13 13-13M24 32V9M12 42h24"/>',5.5),dash:ic('<path d="M24 11l14 13-14 13M36 24H19M12 15H7M11 24H5M12 33H7"/>',5.5),
 shield:ic(`<path d="M24 6c5 4 10 5 15 5 0 15-4 25-15 31C13 36 9 26 9 11c5 0 10-1 15-5z"/><path ${F} stroke="none" d="M24 14c3 2 6 3 8 3-.5 9-3 14-8 17z"/>`),
 reload:ic('<path d="M38 24a14 14 0 1 1-5-10.700"/><path d="M34.500 5v9.500H25"/>',5.5),next:ic('<path d="M8 17h29l-8-8M40 31H11l8 8"/>',5.5),ads:ic(`<circle cx="24" cy="24" r="12"/><path d="M24 5v9M24 34v9M5 24h9M34 24h9"/><circle cx="24" cy="24" r="1.500" ${F}/>`,4.5),
 melee:ic(`<path ${F} stroke-width="3" d="M20 26 38 6c4 9 1 18-9 26z"/><path d="M15 25l12 12M19 33l-9 9"/>`,6),pause:ic('<path d="M17 12v24M31 12v24"/>',8),playground:ic(`<g ${F} stroke-width="3"><rect x="9" y="9" width="11" height="11" rx="2"/><rect x="28" y="9" width="11" height="11" rx="2"/><rect x="9" y="28" width="11" height="11" rx="2"/><circle cx="33.500" cy="33.500" r="6"/></g>`)};
// button: [x, y, size] of its centre in units from the bottom right corner
const SPOTS={fire:[2.44,2.14,1.6],jump:[.88,.92,1.28],ads:[.82,2.42,1.08],slide:[2.28,.74,1.04],dash:[3.76,1.22,1.08],shield:[3.98,2.48,1.08],melee:[3.5,3.64,.92],reload:[2.38,3.72,.92],next:[1.24,3.6,.92]},ACT={slide:'crouch'};
const CSS=`#touch{--u:clamp(44px,13.4vmin,66px);position:fixed;inset:0;display:none;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
#touch.show{display:block}
#touch .hub{position:absolute;right:env(safe-area-inset-right,0px);bottom:env(safe-area-inset-bottom,0px)}
#touch .b{position:absolute;width:calc(var(--s)*var(--u));height:calc(var(--s)*var(--u));border-radius:50%;color:#2e333d;--cap:#fff1d6;--lo:#f0d9ae;--rim:#b8935a;opacity:.9}
#touch .hub .b{right:calc((var(--x) - var(--s)/2)*var(--u));bottom:calc((var(--y) - var(--s)/2)*var(--u))}
#touch .b::before{content:"";position:absolute;inset:0;border-radius:50%;background:var(--rim);transform:translateY(7%);box-shadow:0 .1em .5em #20242c66,0 0 0 2px #2e333d2e}
#touch .cap{position:absolute;inset:0;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 50% 42%,var(--lo) 0 52%,var(--cap) 60% 72%,var(--lo) 100%);box-shadow:inset 0 2px 2px #ffffffd9,inset 0 -3px 4px #8a602238;transition:transform .09s cubic-bezier(.3,1.6,.5,1)}
#touch .cap::after{content:"";position:absolute;left:22%;right:22%;top:5%;height:15%;border-radius:50%;background:linear-gradient(#ffffffd0,#ffffff00)}
#touch .b.on .cap{transform:translateY(7%) scale(.95);filter:brightness(.94)}#touch .b.on{opacity:1}
#touch svg{width:64%;height:64%;display:block;filter:drop-shadow(0 1px 0 #ffffffa0)}
#touch .fire{--cap:#ffc552;--lo:#ffb02a;--rim:#b06a10;color:#5a3204;opacity:.96}#touch .fire svg{width:60%;height:60%}
#touch .latched{--cap:#ffd98a;--lo:#ffbf4a;--rim:#b06a10;opacity:1}
#touch .cd{position:absolute;inset:0;border-radius:50%;background:conic-gradient(#2e333dcc calc(var(--c,0)*1turn),transparent 0);-webkit-mask:radial-gradient(circle,transparent 57%,#000 59%);mask:radial-gradient(circle,transparent 57%,#000 59%)}
#touch .wait svg{opacity:.35}
#touch .top{position:absolute;left:calc(env(safe-area-inset-left,0px) + 10px);top:calc(env(safe-area-inset-top,0px) + 10px);display:flex;gap:10px}#touch .top .b{position:relative;--s:.78}
#touch .base{position:absolute;width:calc(2.5*var(--u));height:calc(2.5*var(--u));margin:calc(-1.25*var(--u)) 0 0 calc(-1.25*var(--u));border-radius:50%;background:radial-gradient(circle,#2e333d30 0 50%,#2e333d5c 62%,#fff1d6b8 63% 67%,#b8935ab0 69% 71%,transparent 72%);opacity:.65}
#touch .base.on{opacity:1}#touch .base.run{background:radial-gradient(circle,#2e333d30 0 50%,#2e333d5c 62%,#ffb52e 63% 67%,#b06a10 69% 71%,transparent 72%)}
#touch .knob{position:absolute;left:50%;top:50%;width:calc(1.1*var(--u));height:calc(1.1*var(--u));margin:calc(-.55*var(--u));will-change:transform;opacity:1}
#touch .knob .cap{background:radial-gradient(circle at 50% 45%,#f3dcb2 0 40%,#fff1d6 58% 74%,#ecd3a4 100%)}
#touch .use{display:none;position:absolute;border-radius:16px;min-height:56px}#touch .use.on{background:#fff1d633}
#touch .turn{display:none;position:absolute;inset:0;place-content:center;justify-items:center;gap:14px;background:#8fd0f5;color:#2e333d;font:400 24px "Lilita One",system-ui,sans-serif;text-align:center}
#touch .turn i{width:96px;height:56px;border-radius:12px;background:#fff1d6;box-shadow:inset 0 0 0 7px #2e333d,0 7px 0 #b8935a;animation:tturn 2.4s infinite cubic-bezier(.5,0,.2,1)}@keyframes tturn{0%,20%{transform:rotate(-90deg)}55%,100%{transform:none}}
@media (orientation:portrait){#touch .turn{display:grid}}`;
class TouchPad{
 constructor(input){this.i=input;this.f=new Map();const st=document.createElement('style');st.textContent=CSS;document.head.append(st);
  const b=(n,s='')=>`<div class="b ${n}" data-b="${ACT[n]||n}" style="${s}"><div class="cap">${ICON[n]}</div>${n==='dash'||n==='shield'?'<div class="cd"></div>':''}</div>`;
  const el=this.el=document.createElement('div');el.id='touch';
  el.innerHTML=`<div class="base"><div class="b knob"><div class="cap"></div></div></div><div class="hub">${Object.entries(SPOTS).map(([n,[x,y,s]])=>b(n,`--x:${x};--y:${y};--s:${s}`)).join('')}</div><div class="top">${b('pause')}${b('playground')}</div><div class="use" data-b="use"></div><div class="turn"><i></i>Turn your phone sideways</div>`;this.use=el.querySelector('.use');this.useT=0;
  document.body.insertBefore(el,document.getElementById('ui'));this.base=el.querySelector('.base');this.knob=el.querySelector('.knob');this.q={};for(const n of['dash','shield','ads','crouch','playground'])this.q[n]=el.querySelector(`[data-b=${n}]`);
  addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){input.touchAt=performance.now();input.setDevice('touch')}},true);
  addEventListener('pointerup',e=>{if(e.pointerType==='touch'){input.touchAt=performance.now();if(input.deskHands?.active)this.full()}},true);
  el.addEventListener('pointerdown',e=>this.start(e));el.addEventListener('pointermove',e=>this.move(e));for(const n of['pointerup','pointercancel'])el.addEventListener(n,e=>this.end(e));
  for(const n of['touchstart','touchmove'])el.addEventListener(n,e=>e.preventDefault(),{passive:false});this.home()}
 /** Phones: fill the screen and stay in landscape, once, on the first tap in a match. */
 full(){if(this.asked)return;this.asked=true;const d=document.documentElement;if(!document.fullscreenElement)d.requestFullscreen?.({navigationUI:'hide'}).then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{})}
 home(){this.base.style.left='calc(env(safe-area-inset-left,0px) + 1.9*var(--u))';this.base.style.top='calc(100% - 1.75*var(--u))';this.knob.style.transform='';this.base.classList.remove('on','run')}
 start(e){if(e.pointerType==='mouse')return;e.preventDefault();try{this.el.setPointerCapture(e.pointerId)}catch{}
  const b=e.target.closest('[data-b]'),f={x:e.clientX,y:e.clientY,b,stick:false};this.f.set(e.pointerId,f);
  if(b){b.classList.add('on');if(this.i.device==='touch')navigator.vibrate?.(8);this.i.press(b.dataset.b)}
  else if(e.clientX<innerWidth*.42&&![...this.f.values()].some(o=>o.stick)){f.stick=true;const m=this.r=this.base.offsetWidth*.36;f.x=clamp(e.clientX,m+8,innerWidth);f.y=clamp(e.clientY,0,innerHeight-m-8);   // the stick appears under the thumb
   this.base.style.left=f.x+'px';this.base.style.top=f.y+'px';this.base.classList.add('on');this.steer(f,e)}}
 move(e){const f=this.f.get(e.pointerId);if(!f)return;if(f.stick)return this.steer(f,e);
  this.i.t.lx+=e.clientX-f.x;this.i.t.ly+=e.clientY-f.y;f.x=e.clientX;f.y=e.clientY}                        // every button also looks around while you drag it
 steer(f,e){const T=this.i.t,R=this.r;let x=e.clientX-f.x,y=e.clientY-f.y,l=Math.hypot(x,y);if(l>R*1.5){const k=(l-R*1.5)/l;f.x+=x*k;f.y+=y*k;this.base.style.left=f.x+'px';this.base.style.top=f.y+'px';x-=x*k;y-=y*k;l=R*1.5}   // and follows it
  const c=l>R?R/l:1;this.knob.style.transform=`translate(${x*c}px,${y*c}px)`;const m=clamp((l/R-.12)/.8,0,1);T.m=m;T.x=l?x/l*m:0;T.z=l?-y/l*m:0;this.base.classList.toggle('run',m>.93&&T.z>.5)}
 end(e){const f=this.f.get(e.pointerId);if(f){this.f.delete(e.pointerId);this.drop(f)}}
 drop(f){if(f.b){f.b.classList.remove('on');this.i.release(f.b.dataset.b)}if(f.stick){const T=this.i.t;T.m=T.x=T.z=0;this.home()}}
 set(k,n,v){const c=this.c||={};if(c[k]===v)return;c[k]=v;n(v)}                                              // touch the page only when something changed
 update(){const i=this.i,H=i.deskHands,on=!!H&&H.device==='touch'&&H.active;this.set('on',v=>{this.el.classList.toggle('show',v);document.body.classList.toggle('touch',v);if(!v){for(const f of this.f.values())this.drop(f);this.f.clear()}},on);if(!on)return;
  const me=H.me,q=this.q,dial=(n,cd,max)=>this.set(n,v=>{q[n].style.setProperty('--c',v);q[n].classList.toggle('wait',v>0)},Math.ceil(clamp(cd/max,0,1)*40)/40);
  if(me){dial('dash',me.dash?.cd||0,me.stats?.dashCd||3);dial('shield',me.shield?.cd||0,me.stats?.blockCd||4);this.set('ads',v=>q.ads.classList.toggle('latched',v),H.latch.ads);this.set('crouch',v=>q.crouch.classList.toggle('latched',v),H.latch.crouch)}
  const o=H.offer;this.set('use',v=>{this.use.style.display=v?'block':'none';this.useT=0;if(!v)for(const[id,f]of this.f)if(f.b===this.use){this.f.delete(id);this.drop(f)}},!!o);
  if(o&&(this.useT-=1)<0){this.useT=12;const r=H.seat.el?.querySelector?.('[data-use]')?.getBoundingClientRect?.(),k=r?.width>0?[r.left-14,r.top-12,r.width+28,r.height+24]:[innerWidth*.5-130,innerHeight*.6,260,72];     // the prompt itself is the button (zhud.js marks it with data-use)
   this.set('useAt',v=>{this.use.style.cssText+=';'+v},`left:${k[0]|0}px;top:${k[1]|0}px;width:${k[2]|0}px;height:${k[3]|0}px`)}
  this.set('toys',v=>{q.playground.style.display=v?'':'none'},true)}
}
