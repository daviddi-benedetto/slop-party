// Controls: mouse, keyboard, gamepad and touch -> G.me.intent, yaw, pitch. Taps are queued until the simulation has really seen them.
import {Vector3} from 'three';
import {bus,clamp,lerp,smooth,wrapPi,DEG} from './util.js';import {G} from './game/state.js';

/** Defaults for everything read from G.settings (js/ui/settings.js may leave any of them out). */
const DEF={sens:1,aimSens:1,padSens:1,touchSens:1,invertY:false,toggleCrouch:false,toggleSprint:false,toggleAim:false,autoSprint:false,aimAssist:1,rumble:true,rawMouse:true,fov:100};
const opt=n=>G.settings?.[n]??DEF[n];
// physical keys (KeyboardEvent.code), so WASD stays in place on AZERTY and Dvorak
const KEYS={KeyW:'fwd',ArrowUp:'fwd',KeyS:'back',ArrowDown:'back',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',Space:'jump',ShiftLeft:'sprint',ShiftRight:'sprint',
 ControlLeft:'crouch',ControlRight:'crouch',KeyC:'crouch',KeyQ:'dash',KeyE:'shield',KeyF:'shield',KeyV:'melee',KeyR:'reload',Tab:'playground'};
const MOUSE=['fire',null,'ads','dash','dash'];                                    // left, middle, right, back (mouse 4), forward
const PAD=['jump','crouch','reload','next','shield','dash','ads','fire','playground','pause','sprint','melee','next','next','prev','next'];   // standard mapping order
const MENUPAD=['Enter','Escape','Minus','Slash','KeyQ','KeyE',null,null,null,'Escape',null,null,'ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
const PRESS=['jump','fire','reload','dash','shield','melee','use'];              // one-tap wishes
const NAMES={kb:{jump:'SPACE',fire:'LMB',ads:'RMB',aim:'RMB',reload:'R',dash:'Q',shield:'E',melee:'V',knife:'V',crouch:'C',slide:'C',sprint:'SHIFT',use:'F',playground:'TAB',pause:'ESC',next:'WHEEL',swap:'WHEEL',move:'WASD',look:'MOUSE',select:'ENTER',back:'ESC'},
 pad:{jump:0,crouch:1,slide:1,reload:2,use:2,next:3,swap:3,shield:4,dash:5,ads:6,aim:6,fire:7,playground:8,pause:9,sprint:10,melee:11,knife:11,select:0,back:1,move:'LS',look:'RS'},
 touch:{jump:'JUMP',fire:'FIRE',ads:'AIM',aim:'AIM',reload:'RELOAD',use:'RELOAD',dash:'DASH',shield:'SHIELD',melee:'KNIFE',knife:'KNIFE',crouch:'SLIDE',slide:'SLIDE',sprint:'PUSH',next:'SWAP',swap:'SWAP',playground:'TOYS',pause:'PAUSE',move:'STICK',look:'DRAG',select:'TAP',back:'BACK'}};
const PADNAMES={xbox:['A','B','X','Y','LB','RB','LT','RT','VIEW','MENU','L3','R3'],sony:['CROSS','CIRCLE','SQUARE','TRIANGLE','L1','R1','L2','R2','SHARE','OPTIONS','L3','R3'],nintendo:['B','A','Y','X','L','R','ZL','ZR','MINUS','PLUS','L3','R3']};
const CODES={jump:'Space',reload:'KeyR',dash:'KeyQ',shield:'KeyE',melee:'KeyV',knife:'KeyV',crouch:'KeyC',slide:'KeyC',use:'KeyF'};
const FIRSTPERSON=()=>G.phase==='play'||G.phase==='countdown';
const typing=t=>t&&(t.isContentEditable||t.tagName==='TEXTAREA'||t.tagName==='SELECT'||(t.tagName==='INPUT'&&!/range|checkbox|radio|button/.test(t.type)));
/** Circular dead zone: writes the stick into out {x,y,m}; m is 0..1 and starts from 0 at the edge of the dead zone. */
export function stick(x,y,out,inner=.13,outer=.95){const l=Math.hypot(x,y),m=clamp((l-inner)/(outer-inner),0,1);out.m=m;out.x=l?x/l*m:0;out.y=l?y/l*m:0;return out}
/** An analog trigger as a button: pulls at 30%, lets go at 18%. Easing off by a third of the travel also counts as letting go, and squeezing again as a new press,
 *  so quick half-pulls fire one shot each. m={on,peak,low}. */
export function trigger(m,v){if(m.on){m.peak=Math.max(m.peak,v);if(v<.18||v<.62&&m.peak-v>.33){m.on=false;m.low=v}}else{m.low=Math.min(m.low,v);if(v>.3&&v-m.low>.14){m.on=true;m.peak=v}}return m.on}
/** Look response: fine control in the middle, fast at the rim. */
export const curve=m=>.28*m+.72*m**2.7;

export class Input{
 constructor(canvas){this.canvas=canvas;this.device=matchMedia?.('(hover:none) and (pointer:coarse)').matches?'touch':'keyboard';
  this.menu=true;                      // true: a screen has the controls (UI called unlock)
  this.want=false;this.locked=false;   // we want the mouse / we have it
  this.free=!canvas.requestPointerLock;// the page may not take the mouse (embedded frame): steer with the plain cursor
  this.down={};                        // action -> time it was pressed (0/undefined = up)
  this.queue={};this.seen={};          // taps waiting; taps now standing in the intent
  this.latch={crouch:false,sprint:false,ads:false};this.look={x:0,y:0};     // look = radians turned this frame (gun sway may read it)
  this.mx=this.my=0;this.edge=0;this.wheel=0;this.wheelT=0;this.slot=-1;this.slotT=0;this.hold=0;this.fails=0;this.lostAt=-1e4;this.avg=0;this.stamp=-1;
  this.tr=[{on:false,peak:0,low:0},{on:false,peak:0,low:0}];this.ls={x:0,y:0,m:0};this.rs={x:0,y:0,m:0};this.pb=[];this.rim=0;this.navT=0;this.navKey=null;this.kind='xbox';this.layout=null;this.touchAt=-1e4;
  this.t={x:0,z:0,m:0,lx:0,ly:0};this.aim={v:null,n:9,yaw:0,ey:0,ep:0,sees:false,at:0,snap:0};this.a=new Vector3();this.b=new Vector3();
  this.listen();this.touch=new TouchPad(this);this.haptics();navigator.keyboard?.getLayoutMap?.().then(m=>{this.layout=m},()=>{})}

 // ---------------------------------------------------------------- who has the controls
 /** Playing right now: not in a screen, not paused, not choosing a card. */
 get active(){return !this.menu&&!G.paused&&!G.draft&&FIRSTPERSON()}
 /** Give the controls to the game (and take the mouse). Call it from a click or key press when you can. */
 lock(){this.menu=false;this.want=this.device!=='touch';this.fails=0;this.mx=this.my=this.edge=0;this.queue={};if(this.want)this.grab()}
 /** Give the mouse back to a screen. Does not pause. */
 unlock(){this.menu=true;this.want=false;this.clear();this.canvas.style.cursor='';if(document.pointerLockElement)document.exitPointerLock?.()}
 clear(){this.down={};this.queue={};this.latch.crouch=this.latch.sprint=this.latch.ads=false;this.hold=0;this.edge=0;this.slot=-1;this.mx=this.my=0}
 grab(raw=opt('rawMouse')){if(this.free||this.locked||!this.want||this.asking)return;
  this.asking=true;const gesture=navigator.userActivation?.isActive??true,done=()=>{this.asking=false},no=e=>{done();
   if(raw&&e?.name==='NotSupportedError')return this.grab(false);                                         // no raw movement on this system
   if(e?.name==='SecurityError'||/sandbox/i.test(e?.message||''))return this.setFree();
   if(gesture&&performance.now()-this.lostAt>2500&&++this.fails>2)return this.setFree();                  // refused three real clicks: stop asking
   if(gesture&&this.want)setTimeout(()=>this.grab(raw),350)};                                             // browsers refuse for about a second after Esc
  this.refused=no;try{const p=this.canvas.requestPointerLock(raw?{unadjustedMovement:true}:undefined);if(p?.then)p.then(done,no);else setTimeout(done,400)}catch(e){no(e)}}
 setFree(){if(this.free)return;this.free=true;bus.emit('notice',{text:'Move the mouse to look',sub:'Push the edge of the screen to keep turning',color:'#ffb52e'})}
 pause(on=true){if(on===!!G.paused||(on&&!FIRSTPERSON()))return;bus.emit('pause',{on})}
 setDevice(d,kind){if(this.device===d&&(!kind||kind===this.kind))return;this.device=d;if(kind)this.kind=kind;bus.emit('device',{device:d})}
 /** Name of the key or button for an action, for the device last used: prompt('jump') -> 'SPACE' | 'A' | 'JUMP'. */
 prompt(a){if(this.device==='pad'){const n=NAMES.pad[a];return typeof n==='number'?PADNAMES[this.kind][n]:n??a.toUpperCase()}
  if(this.device==='touch')return NAMES.touch[a]??a.toUpperCase();
  const l=CODES[a]&&this.layout?.get(CODES[a]);return l&&l.trim().length===1?l.toUpperCase():NAMES.kb[a]??a.toUpperCase()}

 // ---------------------------------------------------------------- presses
 /** An action goes down. Every source (key, mouse, pad, touch) ends here. */
 press(a){if(a==='pause')return setTimeout(()=>this.pause(!G.paused));                                    // after this event, so the same Esc cannot also close the menu
  if(a==='playground'){if(G.mode==='practice'&&FIRSTPERSON()&&!G.paused)bus.emit('playground',{});return}
  this.down[a]=performance.now();if(!this.active)return;const L=this.latch,soft=this.device!=='keyboard';
  if(a==='next'||a==='prev')return this.cycle(a==='next'?1:-1);
  if(a==='shield'&&G.near)a='use';                                                                        // standing at a mystery box: the shield key takes the toy
  if(a==='reload'&&soft&&G.near)a='use';
  if(a==='crouch'&&(soft||opt('toggleCrouch')))L.crouch=!L.crouch;
  if(a==='sprint'&&(soft||opt('toggleSprint'))){L.sprint=!L.sprint;L.crouch=false}
  if(a==='ads'&&(this.device==='touch'||opt('toggleAim')))L.ads=!L.ads;
  if(a==='ads')this.aim.snap=.18;
  if(a==='jump')L.crouch=false;
  if(a==='fire')this.hold=.17;
  if(PRESS.includes(a))this.queue[a]=Math.min((this.queue[a]||0)+1,2)}
 release(a){this.down[a]=0}
 cycle(d){const me=G.me,n=me?.slots?.length||0;if(n<2)return;const now=performance.now();
  const from=this.slotT>now-400&&this.slotI>=0?this.slotI:Math.max(0,me.slots.indexOf(me.weapon?.def?.id));this.pickSlot((from+d+n)%n)}      // quick wheel clicks add up
 pickSlot(i){if(!(i<(G.me?.slots?.length||0)))return;this.slot=this.slotI=i;this.slotT=performance.now()}

 // ---------------------------------------------------------------- browser events
 listen(){const on=(t,e,f,o)=>t.addEventListener(e,f,o),c=this.canvas,ours=e=>e.target===c||e.target===document.body||e.target===document.documentElement||e.target===document||this.touch?.el.contains(e.target);
  const ghost=()=>performance.now()-this.touchAt<900;                                                     // mouse events a browser makes up after a tap
  on(window,'keydown',e=>{if(!e.pad&&e.isTrusted)this.setDevice('keyboard')},true);                         // screens swallow keys, so notice the device first
  on(window,'keydown',e=>{if(e.pad||typing(e.target))return;const a=KEYS[e.code];
   if(e.code==='Escape'){if(this.active&&!e.repeat)this.press('pause');return}
   if(e.code==='Tab'&&FIRSTPERSON()&&!G.paused){e.preventDefault();if(!e.repeat)this.press('playground');return}
   if(e.metaKey||e.altKey&&!a)return;
   if(this.active&&(a||e.code==='Slash'||e.code==='Quote'))e.preventDefault();                            // no page scroll, no quick find
   if(e.repeat)return;
   if(this.active&&/^(Digit|Numpad)\d$/.test(e.code)){this.pickSlot((+e.code.slice(-1)+9)%10);return}
   if(a)this.press(a)});
  on(window,'keyup',e=>{if(e.pad)return;if(/^Meta/.test(e.code)){this.down={};return}                     // macOS sends no key-up for keys held with Cmd
   const a=KEYS[e.code];if(a)this.release(a)});
  on(window,'mousedown',e=>{if(ghost())return;this.setDevice('keyboard');if(!this.active||!(this.locked||ours(e)))return;
   e.preventDefault();window.focus?.();
   if(!this.locked&&!this.free){this.want=true;this.grab();if(!this.free)return}                          // this click takes the mouse, it does not shoot
   const a=MOUSE[e.button];if(a)this.press(a)});
  on(window,'mouseup',e=>{const a=MOUSE[e.button];if(a)this.release(a);if(e.button>2&&FIRSTPERSON())e.preventDefault()});
  on(window,'auxclick',e=>{if(FIRSTPERSON())e.preventDefault()});
  on(window,'contextmenu',e=>{if(FIRSTPERSON()||this.device==='touch')e.preventDefault()});
  on(window,'mousemove',e=>{if(ghost())return;const x=e.movementX||0,y=e.movementY||0,m=Math.abs(x)+Math.abs(y);if(this.device!=='keyboard'){if(m<4)return;this.setDevice('keyboard')}
   if(!this.active)return;if(!this.locked){if(!ours(e)){this.edge=0;return}
    const f=clamp(e.clientX/innerWidth*2-1,-1,1);this.edge=this.free&&Math.abs(f)>.8?Math.sign(f)*((Math.abs(f)-.8)/.2)**1.5:0}
   if(m>260&&m>14*(this.avg+6)){this.avg=m*.2;return}this.avg=lerp(this.avg,m,.35);                       // some browsers report one wild jump now and then
   this.mx+=x;this.my+=y});
  on(document,'mouseleave',()=>{this.edge=0});
  on(window,'wheel',e=>{if(!this.active)return;e.preventDefault();const now=performance.now();if(now-this.wheelT>250)this.wheel=0;this.wheelT=now;
   this.wheel+=e.deltaMode?e.deltaY*40:e.deltaY;if(Math.abs(this.wheel)>=40){this.cycle(Math.sign(this.wheel));this.wheel=0}},{passive:false});
  on(document,'pointerlockchange',()=>{const had=this.locked;this.locked=document.pointerLockElement===c;this.asking=false;
   if(this.locked){this.fails=0;this.mx=this.my=this.edge=0;if(!this.want)document.exitPointerLock()}
   else if(had){this.lostAt=performance.now();if(this.want&&!this.menu)this.pause()}});                   // the player pressed Esc or left the window
  on(document,'pointerlockerror',()=>{if(this.asking)this.refused?.({name:'',message:''})});
  on(window,'blur',()=>{this.clear()});
  on(document,'visibilitychange',()=>{if(document.hidden&&!this.menu)this.pause()});
  on(window,'beforeunload',e=>{if(FIRSTPERSON()&&this.down.crouch&&this.device==='keyboard')e.preventDefault()});   // Ctrl (slide) + W would close the tab
  on(document,'fullscreenchange',()=>{const k=navigator.keyboard;if(document.fullscreenElement)k?.lock?.(['KeyW','KeyA','KeyS','KeyD','KeyR','KeyE','KeyF','KeyQ','KeyC','KeyV','Tab']).catch(()=>{});else k?.unlock?.()});
  on(window,'gamepaddisconnected',()=>{if(this.device==='pad'&&!this.menu)this.pause()});
  bus.on('pause',e=>{const o=!!e?.on;G.paused=o;if(o)this.unlock();else if(FIRSTPERSON())this.lock()});
  bus.on('levelready',()=>{this.menu=false;this.clear()});bus.on('menu',()=>this.unlock());bus.on('matchend',()=>this.unlock());
  bus.on('draft',()=>{this.queue={};this.latch.ads=this.latch.crouch=false;this.down.fire=0});
  for(const n of['shot','swing'])bus.on(n,e=>{if(e.a===G.me)this.hold=0})}

 // ---------------------------------------------------------------- once per rendered frame
 update(dt){this.poll(dt);const me=G.me,on=this.active&&me;this.look.x=this.look.y=0;this.touch.update();
  const cur=on&&!this.locked&&this.device!=='touch'?'none':'';if(this.cur!==cur)this.canvas.style.cursor=this.cur=cur;
  if(!me?.intent)return;if(!on){this.idle(me.intent);return}
  if(me.alive)this.turn(me,dt);else{this.look.x=this.mx*-.002;this.look.y=this.my*-.002}
  this.mx=this.my=this.t.lx=this.t.ly=0;this.wish(me,dt)}
 idle(i){i.x=i.z=0;i.jumpHeld=i.sprint=i.crouch=i.fireHeld=i.ads=false;for(const p of PRESS)i[p]=false;i.slot=-1;this.mx=this.my=this.t.lx=this.t.ly=0;this.seen={}}

 /** Mouse, stick and finger -> yaw and pitch. */
 turn(me,dt){const ads=me.ads||0,h=opt('fov')*DEG/2,z=Math.tan(h*clamp(me.zoomFov||1,.1,1))/Math.tan(h)*lerp(1,opt('aimSens'),ads);     // same hand movement = same distance on screen
  let x=-(this.mx)*.0021*opt('sens')*z,y=-(this.my)*.0021*opt('sens')*z;
  if(this.edge&&!this.locked)x-=this.edge*3.2*dt*z;
  const pad=this.device==='pad',touch=this.device==='touch';
  if(pad||touch){const r=this.rs,k=this.assist(me,dt),zs=lerp(1,Math.max(.22,z),ads);let ax=0,ay=0;
   if(pad&&r.m>0){const c=curve(r.m)/r.m*opt('padSens');this.rim=r.m>.96&&Math.abs(r.x)>.7?Math.min(1,this.rim+dt*4):0;                                   // holding the rim speeds up for quick turns
    ax=-r.x*c*(4+2.6*this.rim*(1-ads))*dt;ay=-r.y*c*2.7*dt}else this.rim=0;
   if(touch){const l=Math.hypot(this.t.lx,this.t.ly),q=.0056*opt('touchSens')*(1+Math.min(1,l/45)*.8);ax-=this.t.lx*q;ay-=this.t.ly*q}
   x+=ax*zs*k;y+=ay*zs*k;
   const a=this.aim,w=a.w||0,busy=r.m>.05||this.ls.m>.2||this.t.m>.2||ax||ay;
   if(w>0){if(busy)x+=clamp(a.dyaw,-.06,.06)*w*lerp(.35,.55,ads);                                                                                          // walk with a target that crosses in front of you
    if(a.snap>0){const f=(1-Math.exp(-11*dt))*w;x+=a.ey*f;y+=a.ep*f}}}
  this.aim.snap-=dt;if(opt('invertY'))y=-y;
  const p=clamp(me.pitch+y,-1.54,1.54);this.look.x=x;this.look.y=p-me.pitch;me.yaw+=x;me.pitch=p}
 /** Finds the enemy nearest the crosshair; returns the look speed scale (1 = free, about .5 = on a body). */
 assist(me,dt){const A=this.aim,s=opt('aimAssist');A.w=0;A.dyaw=0;if(!s||me.weapon?.def?.cls==='melee'){A.v=null;return 1}
  const e=this.a.set(me.pos.x,me.pos.y+me.eye,me.pos.z);let best=null,bn=3,by=0,bp=0,bt=0;
  for(const v of G.actors){if(v===me||!v.alive||v.protect>0)continue;const dx=v.pos.x-e.x,dy=v.pos.y+v.height*.62-e.y,dz=v.pos.z-e.z,d=Math.hypot(dx,dz);if(d>70||d<.6)continue;
   const ty=Math.atan2(-dx,-dz),ey=wrapPi(ty-me.yaw),ep=Math.atan2(dy,d)-me.pitch,n=Math.hypot(ey/Math.atan((v.radius+.25)/d+.012),ep/Math.atan(v.height*.55/d+.012));if(n<bn){bn=n;best=v;by=ey;bp=ep;bt=ty}}
  if(!best){A.v=null;return 1}
  if(A.v!==best||G.time-A.at>.1||G.time<A.at){A.at=G.time;const same=A.v===best;A.sees=!G.world?.los||G.world.los(e,this.b.set(best.pos.x,best.pos.y+best.height*.62,best.pos.z));if(!same)A.yaw=bt;A.v=best}
  A.dyaw=wrapPi(bt-A.yaw);A.yaw=bt;A.ey=by;A.ep=bp;A.n=bn;if(!A.sees)return 1;
  A.w=smooth((2.1-bn)/1.3)*Math.min(s,1);if(A.snap>0)A.w=Math.max(A.w,smooth((3-bn)/1.5)*Math.min(s,1));
  return 1-smooth((2.1-bn)/1.3)*.52*Math.min(s,1.5)}

 /** Buttons -> intent. */
 wish(me,dt){const i=me.intent,D=this.down,L=this.latch,T=this.t;
  const ran=G.time!==this.stamp;this.stamp=G.time;                                                        // has the game stepped since the last frame? (freeze frames, slow motion)
  for(const p of PRESS){if(this.seen[p]&&!ran)continue;                                                   // not looked at yet: leave it standing
   if(this.queue[p]>0&&me.alive){this.queue[p]--;i[p]=this.seen[p]=true}else{i[p]=this.seen[p]=false;if(!me.alive)this.queue[p]=0}}
  if(ran||this.slot>=0){i.slot=this.slot;this.slot=-1}
  let x=axis(D.right,D.left),z=axis(D.fwd,D.back);if(x&&z){x*=Math.SQRT1_2;z*=Math.SQRT1_2}
  if(this.ls.m>0){x+=this.ls.x;z-=this.ls.y}if(T.m>0){x+=T.x;z+=T.z}const l=Math.hypot(x,z);if(l>1){x/=l;z/=l}i.x=x;i.z=z;
  if(L.sprint&&(z<.3||L.crouch))L.sprint=false;
  if(this.wasSlide&&!me.slide?.on&&this.device!=='keyboard')L.crouch=false;this.wasSlide=me.slide?.on;    // pad and touch: one tap slides, then you stand up again
  const soft=this.device!=='keyboard';
  i.sprint=!!(L.sprint||(!soft&&!opt('toggleSprint')&&D.sprint)||(opt('autoSprint')&&z>.6)||(T.m>.93&&z>.5));
  i.crouch=!!(L.crouch||(!soft&&!opt('toggleCrouch')&&D.crouch));
  i.jumpHeld=!!D.jump||i.jump;
  this.hold=me.alive?this.hold-dt:0;i.fireHeld=!!D.fire||i.fire||this.hold>0;                              // a quick tap stays pressed until the gun has really fired (at most .17 s)
  i.ads=!!(L.ads||(this.device!=='touch'&&!opt('toggleAim')&&D.ads))}

 // ---------------------------------------------------------------- gamepad
 poll(dt){let p=null;const L=navigator.getGamepads?.()||[];for(const g of L)if(g?.connected&&g.buttons.length>9&&(!p||g.index===this.padI||g.timestamp>p.timestamp&&p.index!==this.padI))p=g;
  if(!p){if(this.padI>=0){this.padI=-1;for(const a of PAD)this.down[a]=0;this.ls.m=this.rs.m=0}return}
  const B=this.pb,ls=stick(p.axes[0]||0,p.axes[1]||0,this.ls),rs=stick(p.axes[2]||0,p.axes[3]||0,this.rs);let used=ls.m>.25||rs.m>.25;
  for(let n=0;n<16;n++){const b=p.buttons[n],trig=n===6||n===7,v=b?(trig?b.value>.18:b.pressed):false;if(v)used=true}
  if(used&&this.device!=='pad'){this.setDevice('pad',/054c|sony|dualsense|dualshock|playstation/i.test(p.id)?'sony':/057e|nintendo|joy-con/i.test(p.id)?'nintendo':'xbox')}
  if(this.device!=='pad'){ls.m=rs.m=ls.x=ls.y=rs.x=rs.y=0;return}
  this.padI=p.index;this.padRef=p;const ui=!this.active;
  for(let n=0;n<16;n++){const b=p.buttons[n],trig=n===6||n===7,v=b?(trig?trigger(this.tr[n-6],b.value):b.pressed):false;if(v===!!B[n])continue;B[n]=v;
   if(!v){this.release(PAD[n]);continue}
   if(n===8||(n===9&&(!ui||(G.draft&&!G.paused)))){this.press(PAD[n]);continue}
   if(ui){if(MENUPAD[n]&&n<12)this.key(MENUPAD[n]);this.down[PAD[n]]=0}else this.press(PAD[n])}
  // menus: stick and d-pad become arrow keys that repeat while held
  let k=null;if(ui){k=B[12]?'ArrowUp':B[13]?'ArrowDown':B[14]?'ArrowLeft':B[15]?'ArrowRight':ls.m>.5?(Math.abs(ls.x)>Math.abs(ls.y)?(ls.x>0?'ArrowRight':'ArrowLeft'):(ls.y>0?'ArrowDown':'ArrowUp')):null}
  if(ui!==this.wasUi){this.wasUi=ui;this.navWait=ui}if(this.navWait){if(k||ls.m>.3)return;this.navWait=false}      // a stick still pushed from the fight must not move the menu
  if(k!==this.navKey){this.navKey=k;this.navT=.36;if(k)this.key(k)}else if(k&&(this.navT-=dt)<0){this.navT=.11;this.key(k,true)}}
 /** Sends a real key press to the screen that is open, so every menu works with a gamepad. */
 key(code,repeat=false){const t=document.activeElement||document.body,key={Minus:'-',Slash:'/',KeyQ:'q',KeyE:'e'}[code]||code,mk=n=>{const e=new KeyboardEvent(n,{key,code,repeat,bubbles:true,cancelable:true});e.pad=true;return e};
  const free=t.dispatchEvent(mk('keydown'));t.dispatchEvent(mk('keyup'));if(!free)return;
  if(code==='Enter'&&t.matches?.('button,a,[role=button],input[type=checkbox]'))t.click();                // browsers ignore made-up Enter and arrows, so do what they would
  else if(t.type==='range'&&/Left|Right/.test(code)){code==='ArrowRight'?t.stepUp():t.stepDown();t.dispatchEvent(new Event('input',{bubbles:true}));t.dispatchEvent(new Event('change',{bubbles:true}))}}
 /** Shake the gamepad (heavy and light motor 0..1, milliseconds) or buzz the phone. A weaker shake never cuts off a stronger one. */
 rumble(strong,weak=0,ms=100){if(!opt('rumble')||this.menu)return;const now=performance.now(),s=strong+weak*.5;if(now<this.rumT&&s<this.rumS)return;this.rumT=now+ms;this.rumS=s;
  if(this.device==='pad')this.padRef?.vibrationActuator?.playEffect?.('dual-rumble',{duration:ms,strongMagnitude:clamp(strong,0,1),weakMagnitude:clamp(weak,0,1)})?.catch?.(()=>{});
  else if(this.device==='touch'&&s>.4)navigator.vibrate?.(Math.min(60,ms*.35)|0)}
 haptics(){const me=(n,f)=>bus.on(n,e=>{if(G.me)f(e,G.me)});
  me('shot',(e,m)=>{if(e.a===m){const k=e.def?.kick??1;this.rumble(.16+k*.24,.25+k*.15,45+k*45)}});
  me('hit',(e,m)=>{if(e.v===m)this.rumble(.35+(e.dmg||0)/70,.4,120);else if(e.a===m&&e.melee)this.rumble(.6,.5,90);else if(e.a===m)this.rumble(0,e.head?.55:.3,35)});
  me('ko',(e,m)=>{if(e.v===m)this.rumble(1,1,380);else if(e.a===m)this.rumble(.8,.7,160)});
  me('explode',(e,m)=>{const d=e.pos?Math.hypot(e.pos.x-m.pos.x,e.pos.y-m.pos.y,e.pos.z-m.pos.z):99,k=1-d/((e.r||3)*3+4);if(k>0)this.rumble(k,k*.6,140+k*180)});
  me('land',(e,m)=>{if(e.a===m&&e.speed>7)this.rumble(clamp(e.speed/26,.15,.9),.1,80)});
  me('dash',(e,m)=>{if(e.a===m)this.rumble(.35,.5,110)});me('pad',(e,m)=>{if(e.a===m)this.rumble(.6,.4,140)});me('slam',(e,m)=>{if(e.a===m)this.rumble(1,.6,220)});
  me('block',(e,m)=>{if(e.a===m)this.rumble(.5,.8,90)});me('reloaded',(e,m)=>{if(e.a===m)this.rumble(.2,.45,40)})}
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
#touch .turn{display:none;position:absolute;inset:0;place-content:center;justify-items:center;gap:14px;background:#8fd0f5;color:#2e333d;font:400 24px "Lilita One",system-ui,sans-serif;text-align:center}
#touch .turn i{width:96px;height:56px;border-radius:12px;background:#fff1d6;box-shadow:inset 0 0 0 7px #2e333d,0 7px 0 #b8935a;animation:tturn 2.4s infinite cubic-bezier(.5,0,.2,1)}@keyframes tturn{0%,20%{transform:rotate(-90deg)}55%,100%{transform:none}}
@media (orientation:portrait){#touch .turn{display:grid}}`;
class TouchPad{
 constructor(input){this.i=input;this.f=new Map();const st=document.createElement('style');st.textContent=CSS;document.head.append(st);
  const b=(n,s='')=>`<div class="b ${n}" data-b="${ACT[n]||n}" style="${s}"><div class="cap">${ICON[n]}</div>${n==='dash'||n==='shield'?'<div class="cd"></div>':''}</div>`;
  const el=this.el=document.createElement('div');el.id='touch';
  el.innerHTML=`<div class="base"><div class="b knob"><div class="cap"></div></div></div><div class="hub">${Object.entries(SPOTS).map(([n,[x,y,s]])=>b(n,`--x:${x};--y:${y};--s:${s}`)).join('')}</div><div class="top">${b('pause')}${b('playground')}</div><div class="turn"><i></i>Turn your phone sideways</div>`;
  document.body.insertBefore(el,document.getElementById('ui'));this.base=el.querySelector('.base');this.knob=el.querySelector('.knob');this.q={};for(const n of['dash','shield','ads','crouch','playground'])this.q[n]=el.querySelector(`[data-b=${n}]`);
  addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){input.touchAt=performance.now();input.setDevice('touch')}},true);
  addEventListener('pointerup',e=>{if(e.pointerType==='touch'){input.touchAt=performance.now();if(input.active)this.full()}},true);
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
 update(){const i=this.i,on=i.device==='touch'&&i.active;this.set('on',v=>{this.el.classList.toggle('show',v);document.body.classList.toggle('touch',v);if(!v){for(const f of this.f.values())this.drop(f);this.f.clear()}},on);if(!on)return;
  const me=G.me,q=this.q,dial=(n,cd,max)=>this.set(n,v=>{q[n].style.setProperty('--c',v);q[n].classList.toggle('wait',v>0)},Math.ceil(clamp(cd/max,0,1)*40)/40);
  if(me){dial('dash',me.dash?.cd||0,me.stats?.dashCd||3);dial('shield',me.shield?.cd||0,me.stats?.blockCd||4);this.set('ads',v=>q.ads.classList.toggle('latched',v),i.latch.ads);this.set('crouch',v=>q.crouch.classList.toggle('latched',v),i.latch.crouch)}
  this.set('toys',v=>{q.playground.style.display=v?'':'none'},G.mode==='practice')}
}
