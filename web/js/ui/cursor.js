// The gamepad cursor: one soft ring per person, in their colour. The right stick pushes it, A or the right trigger clicks what lies below through real pointer events (event.seat = who).
// It shows when the stick moves, sticks a little to buttons, scrolls lists at their edge, pulses on every click and fades after 3 s. The D-pad and left stick still move the focus and put it away.
// input.js talks to it through seat.cursor {on, press, release}. The plate for a gamepad that went silent lives here too.
import {bus,clamp} from '../util.js';import {G} from '../game/state.js';import {seats} from '../game/seats.js';import {setDevice} from './kit.js';
const CSS=`#rings{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:95}
#rings *{pointer-events:none}
.ring{position:absolute;left:0;top:0;width:0;height:0;opacity:0;transition:opacity .28s;will-change:transform}.ring.on{opacity:1;transition-duration:.08s}
.ring .o,.ring .w,.ring .h{position:absolute;left:-1.3rem;top:-1.3rem;width:2.6rem;height:2.6rem;border-radius:50%;box-sizing:border-box}
.ring .o{border:.3rem solid var(--c);background:radial-gradient(circle,#fff0 40%,#ffffff2e);box-shadow:0 0 0 .1rem #fffdf6,inset 0 0 0 .1rem #fffdf6,0 .22rem .5rem .1rem #14283f59;transition:transform .16s cubic-bezier(.3,1.7,.5,1),background .12s}
.ring .o::after{content:"";position:absolute;left:50%;top:50%;width:.36rem;height:.36rem;margin:-.18rem;border-radius:50%;background:#fffdf6;box-shadow:0 0 0 .07rem #14283f73}
.ring.hot .o{transform:scale(1.2);background:radial-gradient(circle,#fff0 55%,#ffffff40)}
.ring.down .o{transform:scale(.74);transition-duration:.05s;background:#fffdf6b0}
.ring .w{border:.26rem solid var(--c);opacity:0}
.ring .h{left:-1.9rem;top:-1.9rem;width:3.8rem;height:3.8rem;opacity:0;background:conic-gradient(var(--c) calc(var(--q,0)*1turn),#fffdf680 0);-webkit-mask:radial-gradient(circle,#0000 61%,#000 63%);mask:radial-gradient(circle,#0000 61%,#000 63%)}
.ring.off{opacity:1}.ring.off .h{opacity:1}
.ring .t{position:absolute;top:2.3rem;left:0;transform:translateX(-50%);white-space:nowrap;padding:.2rem .7rem .26rem;border-radius:.7rem;background:#fff1d6;color:#2e333d;font:600 1.12rem/1.3 Fredoka,sans-serif;box-shadow:0 .16rem 0 #cfa86c,0 .4rem .7rem #14283f40;opacity:0}.ring.off .t{opacity:1}
#rings .lost{position:absolute;left:50%;top:var(--my,5vh);transform:translateX(-50%);display:flex;align-items:center;gap:.9rem;padding:.7rem 1.3rem .8rem 1rem;border-radius:1.1rem;background:#fff1d6;color:#2e333d;font:600 1.34rem/1.25 Fredoka,sans-serif;box-shadow:0 .26rem 0 #cfa86c,0 .8rem 1.4rem #14283f4d;animation:lost-in .34s cubic-bezier(.3,1.5,.5,1)}
#rings .lost b{display:block;font-weight:600;font-size:1.6rem}#rings .lost svg{width:2.9rem;height:2.9rem;color:var(--c);animation:lost-w 1.6s infinite ease-in-out}
@keyframes lost-in{from{transform:translate(-50%,-140%)}}@keyframes lost-w{0%,60%,100%{transform:none}70%{transform:rotate(-9deg)}80%{transform:rotate(8deg)}90%{transform:rotate(-4deg)}}`;
const PADSVG='<svg viewBox="0 0 32 32" fill="currentColor" stroke="#2e333d" stroke-width="1.4" stroke-linejoin="round"><path d="M9.500 8h13c4 0 6 6 6.500 13 .2 5-4 5.500-6.500 1.500h-13C7 26.500 2.800 26 3 21 3.500 14 5.500 8 9.500 8z"/><path fill="#fff1d6" d="M10 11.500v2.300H7.700v2.400H10v2.300h2.400v-2.300h2.300v-2.400h-2.300v-2.300z"/><circle cx="21.500" cy="15" r="2.200" fill="#fff1d6"/></svg>';
const CLICKY='[data-f],button,a[href],input,select,label,[role=button],[onclick]',STAY=3,ID=900,css=c=>'#'+(c>>>0).toString(16).padStart(6,'0');
const all=new Map(),grabbed=new Map(),plates=new Map();let box=null;

export function init(root){if(box)return;const st=document.createElement('style');st.textContent=CSS;document.head.append(st);box=document.createElement('div');box.id='rings';root.append(box);
 // sliders ask to keep the pointer while they are dragged; the browser only knows real pointers, so remember it for ours
 const P=Element.prototype,own=(n,f)=>{const o=P[n];P[n]=function(id){return id>=ID&&id<ID+16?f(this,id):o.call(this,id)}};
 own('setPointerCapture',(e,id)=>{grabbed.set(id,e)});own('releasePointerCapture',(e,id)=>{if(grabbed.get(id)===e)grabbed.delete(id)});own('hasPointerCapture',(e,id)=>grabbed.get(id)===e);
 bus.on('padlost',e=>plate(e.seat,true));bus.on('padback',e=>plate(e.seat,false));bus.on('menu',()=>{for(const s of[...plates.keys()])plate(s,false)});
 bus.on('split',e=>say(e.seat,'Player 2 has the gamepad','Player 1 has mouse and keyboard. Press Menu again to undo.',5));
 bus.on('leave',e=>{all.get(e.seat)?.hide();plate(e.seat,false)})}

/** A cream plate at the top of the screen. */
function say(s,big,small,time){plates.get(s)?.remove();const d=document.createElement('div');d.className='lost';d.style.setProperty('--c',css(s.team));d.innerHTML=PADSVG+'<span><b></b><span></span></span>';d.querySelector('b').textContent=big;d.querySelector('span span').textContent=small;box.append(d);plates.set(s,d);
 if(time)setTimeout(()=>{if(plates.get(s)===d)plate(s,false)},time*1000)}
function plate(s,on){if(!on){plates.get(s)?.remove();plates.delete(s);return}
 seats.length>1?say(s,`${/^Player \d$/.test(s.name)||!s.name?'Player '+(s.i+1):s.name}: turn your gamepad on`,'The game waits for you.'):say(s,'Turn your gamepad on','Or carry on with mouse and keyboard.')}

class Ring{
 constructor(s){this.s=s;this.on=false;this.press=this.release=false;this.x=this.y=-1;this.vx=this.vy=0;this.idle=0;this.over=null;this.hot=null;this.held=null;this.push=0;this.look=0;this.gx=this.gy=0;this.pull=false;this.box={l:0,t:0,r:1,b:1};
  const e=this.el=document.createElement('div');e.className='ring';e.innerHTML='<i class="h"></i><i class="w"></i><i class="o"></i><span class="t">Hold to leave</span>';this.w=e.querySelector('.w');box.append(e);this.c=-1;this.cls='';this.q=0}
 /** The part of the page this person may touch: their own view while their own panel is open in a match, else everything. */
 area(){const b=this.box,v=this.s.view,own=this.s.busy&&seats.length>1&&G.phase!=='menu'&&!G.paused;b.l=own?v.x*innerWidth:0;b.t=own?v.y*innerHeight:0;b.r=own?(v.x+v.w)*innerWidth:innerWidth;b.b=own?(v.y+v.h)*innerHeight:innerHeight;return b}
 fire(t,type,extra){if(!t)return;const e=new PointerEvent(type,{bubbles:!/enter|leave/.test(type),cancelable:true,composed:true,clientX:this.x,clientY:this.y,screenX:this.x,screenY:this.y,pointerId:ID+this.s.i,pointerType:'mouse',isPrimary:true,button:/down|up|click/.test(type)?0:-1,buttons:this.held?1:0,...extra});e.seat=this.s;return t.dispatchEvent(e)}
 hide(){this.on=false;this.drop();this.enter(null)}
 drop(){if(this.held){const h=this.held;this.held=null;this.fire(grabbed.get(ID+this.s.i)||h,'pointerup');if(grabbed.delete(ID+this.s.i))this.fire(h,'lostpointercapture')}}
 /** What lies under the ring now? Tells the old thing goodbye and the new one hello. */
 feel(){const t=this.on?document.elementFromPoint(this.x,this.y):null;this.enter(t&&t.id!=='game'?t:null)}
 enter(t){const o=this.over;if(t===o)return;if(o?.isConnected){this.fire(o,'pointerout',{relatedTarget:t});for(let n=o;n&&!n.contains(t);n=n.parentElement)this.fire(n,'pointerleave',{relatedTarget:t})}
  this.over=t;const hot=t?.closest(CLICKY)||null;if(t){this.fire(t,'pointerover',{relatedTarget:o});const L=[];for(let n=t;n&&!(o&&n.contains(o));n=n.parentElement)L.push(n);for(let i=L.length-1;i>=0;i--)this.fire(L[i],'pointerenter',{relatedTarget:o})}
  this.hot=hot&&hot.getAttribute('aria-disabled')!=='true'?hot:null;if(this.hot)setDevice('pad','keys')}
 click(down){if(down){this.feel();this.w.animate([{transform:'scale(.7)',opacity:.95},{transform:'scale(2.300)',opacity:0}],{duration:420,easing:'cubic-bezier(.1,.7,.3,1)'});this.idle=0;const t=this.over;if(!t)return;this.held=t;this.fire(t,'pointerdown');const f=t.closest('[data-f],input,textarea,button');if(f?.isConnected)f.focus?.({preventScroll:true});setDevice('pad','keys')}
  else if(this.held){const t=this.held;this.drop();if(!t.isConnected)return;this.feel();const u=this.over,c=u===t?t:u&&t.contains(u)?t:u?.contains(t)?u:t.closest(CLICKY)===u?.closest(CLICKY)?t.closest(CLICKY):null;if(c)this.fire(c,'click',{detail:1});setDevice('pad','keys')}}
 /** Stick let go near a small button: glide onto it. */
 aim(){let best=this.hot,bd=1e9,B=null;const reach=innerHeight*.03;if(best)B=best.getBoundingClientRect();else for(const e of document.querySelectorAll('[data-f],button')){const b=e.getBoundingClientRect();if(!b.width)continue;const d=Math.hypot(Math.max(b.left-this.x,0,this.x-b.right),Math.max(b.top-this.y,0,this.y-b.bottom));if(d<reach&&d<bd){const t=document.elementFromPoint((b.left+b.right)/2,(b.top+b.bottom)/2);if(t&&e.contains(t)){bd=d;best=e;B=b}}}
  this.pull=false;if(!best)return;const small=innerHeight*.16;this.gx=B.width<small?(B.left+B.right)/2:clamp(this.x,B.left+8,B.right-8);this.gy=B.height<small?(B.top+B.bottom)/2:clamp(this.y,B.top+8,B.bottom-8);this.pull=true}
 /** Lists scroll when the ring is pushed against their upper or lower edge. */
 scroll(dy,dt){const e=innerHeight*.07;for(let n=this.over;n&&n!==document.body;n=n.parentElement){if(n.scrollHeight<=n.clientHeight+2)continue;const y=getComputedStyle(n).overflowY;if(y!=='auto'&&y!=='scroll')continue;
   const b=n.getBoundingClientRect(),k=dy>0?(this.y-(b.bottom-e))/e:((b.top+e)-this.y)/e;if(k<=0)return 1;const was=n.scrollTop;n.scrollTop+=Math.sign(dy)*Math.min(k,1)*Math.abs(dy)*innerHeight*1.15*dt;if(n.scrollTop===was)continue;this.look=1;return .12}
  return 1}
 update(dt){const s=this.s,p=s.rs,h=s.hands,ready=!!h&&!h.active&&G.phase!=='loading'&&h.pad?.on;
  if(!ready){if(this.on)this.hide();this.press=this.release=false;this.wait=true}
  else{
   if(this.wait&&p.m<.1)this.wait=false;                                                                  // a stick still turned from the fight does not wake it
   const mv=!this.wait&&p.m>.04;
   if(mv){const b=this.area();if(!this.on){if(this.x<b.l||this.x>b.r||this.y<b.t||this.y>b.b||this.x<0){this.x=(b.l+b.r)/2;this.y=(b.t+b.b)/2}this.on=true;this.vx=this.vy=0;setDevice('pad','keys')}
    this.idle=0;this.pull=false;this.push=p.m>.9?Math.min(1,this.push+dt*1.8):Math.max(0,this.push-dt*5);
    const c=(.16*p.m+.84*p.m**2.4)/p.m,v=innerHeight*(.95+.95*this.push)*(this.hot&&!this.held?.62:1),k=1-Math.exp(-26*dt);this.vx+=(p.x*c*v-this.vx)*k;this.vy+=(p.y*c*v-this.vy)*k;
    const sl=Math.abs(p.y)>.25&&!this.held?this.scroll(p.y*c,dt):1,ox=this.x,oy=this.y;this.x=clamp(this.x+this.vx*dt,b.l+14,b.r-14);this.y=clamp(this.y+this.vy*dt*sl,b.t+14,b.b-14);this.go();this.moved=true}
   else if(this.on){this.push=0;this.vx=this.vy=0;if(this.moved){this.moved=false;if(!this.held)this.aim()}
    if(this.pull){const k=1-Math.exp(-14*dt),dx=(this.gx-this.x)*k,dy=(this.gy-this.y)*k;this.x+=dx;this.y+=dy;if(Math.abs(dx)+Math.abs(dy)<.05)this.pull=false;this.go()}
    if(this.held)this.idle=0;if((this.idle+=dt)>STAY)this.hide();else if((this.look-=dt)<0){this.look=.15;this.feel()}}   // the page may change under a ring that rests
   if(this.on){if(this.press)this.click(true);if(this.release)this.click(false)}this.press=this.release=false
   if(!this.on&&(this.over||this.held))this.hide()}                                                       // the D-pad put it away
  this.draw()}
 go(){this.feel();this.fire(grabbed.get(ID+this.s.i)||this.over||document.body,'pointermove')}
 draw(){const s=this.s,q=s.leaving||0,e=this.el;if(this.c!==s.team){this.c=s.team;e.style.setProperty('--c',css(s.team))}
  if(q>0&&this.x<0){this.x=innerWidth/2;this.y=innerHeight*.62}
  const cls='ring'+(this.on?' on':'')+(this.hot&&this.on?' hot':'')+(this.held?' down':'')+(q>0?' off':'');if(cls!==this.cls)e.className=this.cls=cls;
  if(q!==this.q){this.q=q;e.style.setProperty('--q',q)}
  if(this.x!==this.px||this.y!==this.py){this.px=this.x;this.py=this.y;e.style.transform=`translate(${this.x.toFixed(1)}px,${this.y.toFixed(1)}px)`}}
}
/** Every picture, in menus too, after input. */
export function update(dt){if(!box)return;for(const s of seats){let r=all.get(s);if(!r){if(!(s.rs.m>.04||s.leaving))continue;all.set(s,r=s.cursor=new Ring(s))}r.update(dt)}
 for(const [s,r] of all)if(!seats.includes(s)&&(r.on||r.q)){s.leaving=0;r.on=false;r.draw()}}
/** view.html?kind=ui&file=cursor */
export function preview(){init(document.getElementById('ui'));seats.length=1;const s=seats[0];s.team=0x2f8bff;const r=new Ring(s);r.x=300;r.y=200;r.on=true;r.draw()}
