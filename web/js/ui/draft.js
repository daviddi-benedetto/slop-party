// The knockout draft, the heart of Rounds: thick toy cards are dealt onto the screen, you grab one, it slams down and you are back.
// Also exports cardEl(id) (a flat card, 20em x 28em: size it with font-size) for the playground.
import {bus,clamp,rand,pick,Spring,DEG} from '../util.js';
import {G} from '../game/state.js';
import {WEAPONS,TIERS} from '../weapons/index.js';
import {cardImage,weaponImage,warmPictures,setIcon} from './cardpics.js';
const RAR={common:{name:'Common',c:'#3fae6a',w:'#2f8f5b'},rare:{name:'Rare',c:'#3b86e2',w:'#2f6fc4'},epic:{name:'Epic',c:'#9450dc',w:'#6b3aa8'}};
let stats=null,match=null;
const hex=(h,t,k)=>{const n=parseInt(h.slice(1),16);return'#'+[16,8,0].map(s=>Math.round(((n>>s)&255)*(1-k)+t*k).toString(16).padStart(2,'0')).join('')};   // mix towards black (0) or white (255)
/** Everything the card face needs, for a power-up id or a weapon card. */
export function cardInfo(id){const c=stats?.cardById?.(id)||{},wid=c.weapon?.id||c.weapon||String(id).replace(/^(weapon|gun|w)[:_]/i,''),w=!stats?.CARDS?.some(x=>x.id===id)&&WEAPONS[wid];
 if(w){const t=TIERS[w.tier]||TIERS[0];return{id,weapon:wid,name:w.name,desc:w.desc||'',label:t.name+' weapon',rarity:'weapon',tier:w.tier,c:t.c,w:hex(t.c,0,.3)}}
 const r=RAR[c.rarity]||RAR.common;if(c.icon)setIcon(id,c.icon);return{id,name:c.name||String(id).replace(/([a-z])([A-Z])/g,'$1 $2'),desc:c.desc||'',label:r.name,rarity:c.rarity||'common',c:r.c,w:r.w}}
const el=(cls,...kids)=>{const d=document.createElement('div');d.className=cls;d.append(...kids);return d};
// numbers stand out: gains in green, costs in red
function words(d){const out=[];(/[^\n]{29}/.test(d)?d.replace(/\n(?![+\-])/g,' '):d).split('\n').forEach((line,i)=>{if(i)out.push(document.createElement('br'));for(const p of line.split(/([+\-]?\d+(?:\.\d+)?(?:%|x|\s?HP\/s)?)/)){if(!p)continue;if(/\d/.test(p)&&/^[+\-\d]/.test(p)){const b=document.createElement('b');if(p[0]==='-')b.className='bad';else if(p[0]==='+')b.className='good';b.textContent=p.replace('-','\u2212');out.push(b)}else out.push(p)}});return out}
export function cardEl(id,o={}){const i=cardInfo(id),e=el('sc sc-'+i.rarity),s=e.style;for(const[k,v]of[['--c',i.c],['--l',hex(i.c,255,.42)],['--d',hex(i.c,0,.32)],['--dd',hex(i.c,0,.55)],['--w',i.w],['--wl',hex(i.w,255,.34)],['--wd',hex(i.w,0,.42)]])s.setProperty(k,v);
 const pic=i.weapon?weaponImage(i.weapon,o.px):cardImage(id,o.px);pic.classList.add('sc-pic');const name=el('sc-name',i.name);if(i.name.length>13)name.classList.add('long');const desc=el('sc-desc'+(i.desc.length>54?' long':''),...words(i.desc));
 e.append(el('sc-win'),pic,el('sc-plate',name,desc),el('sc-tag',i.label));if(o.count>0)e.append(el('sc-own','\u00d7'+o.count));e.dataset.id=id;return e}
// ---------------------------------------------------------------- style
const CSS=`
.sc{position:relative;width:20em;height:28em;border-radius:2em;flex:none;color:#2e333d;font-family:Fredoka,sans-serif;user-select:none;-webkit-user-select:none;
 background:radial-gradient(circle at 1em 1em,#fff8 .16em,#0003 .2em .3em,#0000 .34em) 0 0/100% 100%,radial-gradient(circle at calc(100% - 1em) 1em,#fff8 .16em,#0003 .2em .3em,#0000 .34em),radial-gradient(circle at 1em calc(100% - 1em),#fff8 .16em,#0003 .2em .3em,#0000 .34em),radial-gradient(circle at calc(100% - 1em) calc(100% - 1em),#fff8 .16em,#0003 .2em .3em,#0000 .34em),linear-gradient(160deg,var(--l),var(--c) 30%,var(--c) 62%,var(--d));
 box-shadow:inset 0 .16em .1em #fff9,inset .12em 0 .1em #fff4,inset 0 -.28em .2em #0004,0 .55em 0 var(--dd),0 1.1em 1.3em #0005}
.sc-win{position:absolute;left:1.15em;right:1.15em;top:1.15em;height:14.4em;border-radius:1.15em;overflow:hidden;background:radial-gradient(circle at 60% 34%,var(--wl),var(--w) 58%,var(--wd));box-shadow:inset 0 .35em .7em #0007,inset 0 0 0 .14em #0003,0 .12em 0 #fff7}
.sc-win:before{content:'';position:absolute;inset:-40%;background:repeating-conic-gradient(from 4deg at 50% 54%,#ffffff17 0 12deg,#fff0 12deg 24deg);-webkit-mask:radial-gradient(circle,#0000 12%,#000 40%);mask:radial-gradient(circle,#0000 12%,#000 40%)}
.sc-epic .sc-win,.sc-weapon .sc-win{box-shadow:inset 0 .35em .7em #0007,0 0 0 .2em #ffcf5c,0 .32em 0 #8a5a12}
.sc-pic{position:absolute;left:2.1em;top:.15em;width:15.8em;height:15.8em;opacity:0;transition:opacity .15s;pointer-events:none}.sc-pic.ready{opacity:1}
.sc-plate{position:absolute;left:1.15em;right:1.15em;top:16.1em;bottom:1.3em;border-radius:1.15em;background:linear-gradient(#fff9ea,#fff1d6 45%,#f4dfb9);box-shadow:inset 0 .14em 0 #fff,inset 0 -.22em .1em #c9a56e66,0 .14em .2em #0005;display:flex;flex-direction:column;align-items:center;padding:1.7em .5em .4em;text-align:center}
.sc-name{font:2.3em/1 'Lilita One',Fredoka,sans-serif;letter-spacing:.01em;white-space:nowrap}.sc-name.long{font-size:1.95em}
.sc-desc{flex:1;display:flex;flex-direction:column;justify-content:center;display:block;align-content:center;font-weight:500;font-size:max(1.3em,var(--min,0px));line-height:1.2;color:#565c68;text-wrap:balance}
.sc-desc b{font-weight:700;color:#2e333d}.sc-desc b.good{color:#1d8a4d}.sc-desc.long{font-size:max(1.14em,var(--min2,0px));line-height:1.15}.sc-desc b.bad{color:#d8402f}
.sc-tag{position:absolute;left:50%;top:14.55em;transform:translateX(-50%);padding:.22em 1em .26em;border-radius:1em;white-space:nowrap;font-weight:700;font-size:1.08em;line-height:1.3;color:#fff;text-shadow:0 .08em 0 #0006;background:linear-gradient(var(--c),var(--d));box-shadow:inset 0 .12em 0 #fff6,0 .16em 0 var(--dd),0 .3em .4em #0005}
.sc-own{position:absolute;right:-.45em;top:-.45em;min-width:2em;padding:0 .35em;height:2em;line-height:1.95em;text-align:center;border-radius:1em;font:1.5em/1.95em 'Lilita One',Fredoka;color:#2e333d;background:linear-gradient(#ffd778,#ffb52e);box-shadow:inset 0 .1em 0 #fff9,0 .14em 0 #9a640c,0 .3em .5em #0006}
.dr{position:fixed;inset:0;z-index:40;display:none;overflow:hidden;font-family:Fredoka,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none}.dr.on{display:block}.dr.locked{cursor:none}
.dr-dim{position:absolute;inset:0;opacity:0;transition:opacity .22s;background:radial-gradient(ellipse at 50% 55%,#2b1f1677,#17110ddd);backdrop-filter:blur(9px) saturate(.75);-webkit-backdrop-filter:blur(9px) saturate(.75)}.dr.open .dr-dim{opacity:1}.dr.low .dr-dim{backdrop-filter:none;-webkit-backdrop-filter:none}
.dr-head{position:absolute;left:0;right:0;top:0;display:flex;flex-direction:column;align-items:center;justify-content:center;transition:opacity .16s,transform .16s;opacity:0}.dr.open .dr-head{opacity:1}.dr.small .dr-head{flex-direction:row;gap:.9em}.dr:not(.open) .dr-head{transform:translateY(-1.5em)}
.dr-oops{display:flex;font:5.4em/1 'Lilita One',Fredoka;color:#ffd257;letter-spacing:.02em}.dr.small .dr-oops{font-size:2.5em}
.dr-oops span{display:block;text-shadow:0 .025em 0 #c97a12,0 .05em 0 #b96a0c,0 .075em 0 #a55c08,0 .1em 0 #8c4c06,0 .16em .12em #0008;animation:drdrop .42s cubic-bezier(.3,1.7,.5,1) both}
.dr-sub{font-weight:600;font-size:1.75em;color:#fff6e4;text-shadow:0 .08em 0 #0009,0 .15em .5em #000a;margin-top:.15em}.dr.small .dr-sub{font-size:1.3em;margin:0}
@keyframes drdrop{from{transform:translateY(-1.6em) rotate(var(--a)) scale(1.3);opacity:0}60%{opacity:1}to{transform:rotate(calc(var(--a)*.35))}}
.dr-row{position:absolute;inset:0;}
.dc{position:absolute;left:0;top:0;transform-style:preserve-3d;will-change:transform}
.dc>.sc{box-shadow:inset 0 .16em .1em #fff9,inset .12em 0 .1em #fff4,inset 0 -.28em .2em #0004}.dc>.sc-pic{transform:translateZ(1.7em)}.dc>.sc,.dc>.sc-pic{transition:filter .14s,opacity .15s}.dr.some .dc:not(.sel)>.sc,.dr.some .dc:not(.sel)>.sc-pic{filter:brightness(.76) saturate(.9)}
.dc-e{position:absolute;inset:0;border-radius:2em;background:var(--dd)}.dc-e.l{background:var(--d)}
.dc-back{position:absolute;inset:0;border-radius:2em;transform:translateZ(-1.65em) translateY(.3em) rotateY(180deg);background:linear-gradient(160deg,#ff8f6d,#ef4b3f 40%,#b92f28);box-shadow:inset 0 .16em .1em #fff8,inset 0 -.28em .2em #0004}
.dc-back:before{content:'';position:absolute;inset:1.15em;border-radius:1.15em;background:radial-gradient(circle at .9em .9em,#fff1d638 .3em,#0000 .34em) 0 0/1.8em 1.8em,#a9282a;box-shadow:inset 0 .3em .6em #0006,0 0 0 .2em #fff1d6}
.dc-back:after{content:'';position:absolute;left:4.5em;top:8.5em;width:11em;height:11em;background:linear-gradient(#ffe08a,#ffb52e 60%,#e08a14);clip-path:polygon(50% 0,64% 32%,98% 36%,72% 59%,80% 94%,50% 76%,20% 94%,28% 59%,2% 36%,36% 32%)}
.dc-glow{position:absolute;inset:-5em;transform:translateZ(-1.8em);background:radial-gradient(closest-side,var(--l) 45%,#0000);opacity:0;transition:opacity .14s}.dc.sel .dc-glow{opacity:.75}
.dc-clip{position:absolute;inset:0;border-radius:2em;overflow:hidden;pointer-events:none}.dc-shine{position:absolute;left:-60%;top:-30%;width:70%;height:160%;background:linear-gradient(90deg,#fff0,#ffffff12 25%,#ffffff5e 48%,#ffffff24 56%,#fff0);will-change:transform}
.sc-epic .dc-shine,.sc-weapon .dc-shine{background:linear-gradient(90deg,#fff0,#ffd98a2e 22%,#ffffff70 46%,#ffe9b84a 60%,#fff0)}
.dc-flash{position:absolute;inset:0;border-radius:2em;pointer-events:none;background:#fffbe9;opacity:0}
.dr-key{position:absolute;left:0;top:0;min-width:1.75em;height:1.75em;padding:0 .4em;box-sizing:border-box;border-radius:.5em;text-align:center;font:1.25em/1.68em 'Lilita One',Fredoka;color:#2e333d;background:linear-gradient(#fffaf0,#f3dfbb);box-shadow:inset 0 .1em 0 #fff,0 .2em 0 #a98553,0 .4em .5em #0007;opacity:0;transition:opacity .15s,background .1s}.dr.open .dr-key.in{opacity:1}.dr-key.sel{background:linear-gradient(#ffd778,#ffb52e);box-shadow:inset 0 .1em 0 #fff9,0 .2em 0 #9a640c,0 .4em .5em #0007}
.touch .dr-key{display:none}.dr-time{position:absolute;left:50%;transform:translateX(-50%);padding:.25em 1em;border-radius:1em;font-weight:600;font-size:1.15em;color:#fff6e4;background:#2e333dcc;opacity:0;transition:opacity .2s;white-space:nowrap}.dr.open .dr-time.on{opacity:1}.dr-time b{font:1.15em 'Lilita One';color:#ffc53a;display:inline-block;min-width:.8em}
.dr-bit{position:absolute;left:0;top:0;opacity:0;pointer-events:none}.dr-ring{position:absolute;left:0;top:0;width:20em;height:20em;margin:-10em;border-radius:50%;border:1.6em solid #fff3d0;box-sizing:border-box;opacity:0;pointer-events:none}
.dr-cur{position:absolute;left:0;top:0;width:2.1em;height:2.1em;display:none;filter:drop-shadow(0 .15em .1em #0008)}.dr.locked .dr-cur{display:block}
.dr .toypic{image-rendering:auto}`;
// ---------------------------------------------------------------- the draft itself
let root,dr,row,bits=[],ring,cur,timeEl,head,cards=[],open=false,sel=-1,age=0,picked=null,pt=0,left=99,small=false,em=14,W=1,H=1,mouse={x:0,y:0,on:false},last=[0,''],lastPad={},shake=new Spring(420,17),slamDone=false,fake=false;
const STAR='polygon(50% 0,64% 32%,98% 36%,72% 59%,80% 94%,50% 76%,20% 94%,28% 59%,2% 36%,36% 32%)',SHAPES=[STAR,STAR,'inset(0 round 35%)','inset(22% 0 round 30%)','circle(50%)'];
const sp=(k,c,x)=>new Spring(k,c,x);
export async function init(r){root=r;const st=document.createElement('style');st.textContent=CSS;document.head.append(st);
 [stats,match]=await Promise.all([import('../game/stats.js').catch(()=>null),import('../game/match.js').catch(()=>null)]);for(const c of stats?.CARDS||[])if(c.icon)setIcon(c.id,c.icon);
 dr=el('dr');row=el('dr-row');head=el('dr-head');timeEl=el('dr-time');ring=el('dr-ring');cur=el('dr-cur');cur.innerHTML='<svg viewBox="0 0 40 40" width="100%" height="100%"><path d="M7 5 L33 18 L21 22.5 L16 35 Z" fill="#fff6e4" stroke="#2e333d" stroke-width="4" stroke-linejoin="round"/></svg>';
 const oops=el('dr-oops');[...'OOPS!'].forEach((c,i)=>{const s=document.createElement('span');s.textContent=c;s.style.cssText=`--a:${[-9,6,-5,8,12][i]}deg;animation-delay:${i*.035}s`;oops.append(s)});head.append(oops,el('dr-sub','Pick a power-up'));
 for(let i=0;i<30;i++){const b=el('dr-bit');b.style.clipPath=SHAPES[i%SHAPES.length];bits.push(b)}
 dr.append(el('dr-dim'),head,row,ring,...bits,timeEl,cur);root.append(dr);
 bus.on('draft',e=>{if(e.a===G.me)show(e.hand,e.time)});bus.on('drafted',e=>{if(!open||(e.a&&e.a!==G.me)||picked)return;const c=cards.find(c=>c.id===e.id);c?take(c,true):hide()});
 bus.on('spawn',e=>{if(open&&e.a===G.me&&!picked)hide()});for(const n of['menu','matchend'])bus.on(n,hide);
 const on=(n,f)=>addEventListener(n,f,{capture:true});on('mousemove',move);on('pointerdown',down);on('keydown',key);on('resize',()=>open&&layout());
 warmPictures((stats?.CARDS||[]).map(c=>c.id)).catch(()=>{})}
/** Deal a hand: card ids (or card objects). */
export function show(hand,time=12){hide();const ids=(hand||[]).map(h=>typeof h==='string'?h:h?.id).filter(Boolean);if(!ids.length)return;
 open=true;G.draft={hand:ids};age=0;sel=-1;picked=null;slamDone=false;left=time;mouse.on=false;lastPad={any:1};root.classList.add('drafting');dr.className='dr on'+(G.settings?.quality==='low'?' low':'');
 const own=G.me?.cards||[];
 cards=ids.map((id,i)=>{const face=cardEl(id,{count:own.filter(x=>x===id).length}),d=el('dc'),shine=el('dc-shine'),flash=el('dc-flash'),k=el('dr-key',String(i+1));for(const v of['--c','--l','--d','--dd'])d.style.setProperty(v,face.style.getPropertyValue(v));
  const edge=[.4,.8,1.2,1.6].map((z,j)=>{const e=el('dc-e'+(j<1?' l':''));e.style.transform=`translate3d(0,${z*.2}em,${-z}em)`;return e});
  d.append(el('dc-glow'),el('dc-back'),...edge.reverse(),face,face.querySelector('.sc-pic'));face.insertBefore(el('dc-clip',shine),face.querySelector('.sc-plate'));face.append(flash);row.append(d);dr.insertBefore(k,cur);
  return{id,i,d,k,shine,flash,info:cardInfo(id),dealt:false,landed:false,wait:.03+i*.065,x:sp(210,21),y:sp(210,20),z:sp(230,20),s:sp(330,20,1),rx:sp(170,15),ry:sp(150,17),rz:sp(190,15),px:0,py:0,ph:i*1.7}});
 layout();for(const c of cards){c.x.x=W/2+(c.hx-W/2)*.15;c.y.x=H+c.h*.7;c.z.x=320;c.ry.x=-200;c.rz.x=(c.i%2?1:-1)*38;c.rx.x=40;c.d.style.visibility='hidden'}
 mouse.x=W/2;mouse.y=H*.96;head.querySelectorAll('span').forEach(s=>{s.style.animation='none';void s.offsetWidth;s.style.animation=''});void dr.offsetWidth;dr.classList.add('open');place()}
function hide(){if(!cards.length&&!open)return;open=false;G.draft=null;for(const c of cards){c.d.remove();c.k.remove()}cards=[];dr.className='dr';root.classList.remove('drafting');timeEl.classList.remove('on')}
/** Card size and slots for this window: one row, or two on a tall phone. */
function layout(){W=innerWidth;H=innerHeight;small=H<520;dr.classList.toggle('small',small);const n=cards.length,hh=small?H*.15:H*.215,foot=small?(document.body.classList.contains('touch')?12:30):H*.1,av=H-hh-foot;let w=0,rows=1;
 for(const r of[1,2]){const per=Math.ceil(n/r),q=Math.min((av/r)*(small?.97:.93)/1.42,W*.95/(per*1.1),H*.41,430);if(q>w*1.15){w=q;rows=r}}
 em=w/20;const per=Math.ceil(n/rows),g=w*1.1;row.style.setProperty('--min','10.5px');row.style.setProperty('--min2','9.5px');dr.style.fontSize=clamp(H/50,11,24)+'px';head.style.height=hh+'px';timeEl.style.bottom=small?'2px':H*.018+'px';
 cards.forEach((c,i)=>{const r=i/per|0,m=r===rows-1?n-per*r:per;c.w=w;c.h=w*1.4;c.d.style.fontSize=em+'px';c.hx=W/2+((i%per)-(m-1)/2)*g;c.hy=hh+av*(r+.5)/rows;c.x.target=c.hx;c.y.target=c.hy})}
const tick=(n,e)=>bus.emit('ui',{name:n,...e});
function choose(i){if(i===sel||!open||picked)return;sel=i;dr.classList.toggle('some',i>=0);cards.forEach((c,j)=>{c.d.classList.toggle('sel',j===i);c.d.style.zIndex=j===i?5:'';c.k.classList.toggle('sel',j===i)});if(i>=0){const c=cards[i];c.s.kick(1.1);c.rz.kick((i%2?1:-1)*28);tick('hover',{rarity:c.info.rarity})}}
const at=(x,y)=>cards.findIndex(c=>Math.abs(x-c.hx)<c.w*.54&&Math.abs(y-c.hy)<c.h*.53);
const live=()=>open&&!picked&&!G.paused,ready=()=>live()&&age>.42;   // nobody means the click that was still a shot
function move(e){if(!live())return;const lock=!!document.pointerLockElement;if(lock){if(!e.movementX&&!e.movementY)return;mouse.x=clamp(mouse.x+e.movementX,0,W-8);mouse.y=clamp(mouse.y+e.movementY,0,H-8)}else{mouse.x=e.clientX;mouse.y=e.clientY}
 mouse.on=true;if(age>.2)choose(at(mouse.x,mouse.y))}
function down(e){if(!ready()||e.button>0)return;if(!document.pointerLockElement){mouse.x=e.clientX;mouse.y=e.clientY;mouse.on=e.pointerType!=='touch'}else if(!mouse.on)return;const i=at(mouse.x,mouse.y);if(i<0)return;choose(i);take(cards[i])}
function act(what){const t=performance.now();if(last[1]===what&&t-last[0]<70)return;last=[t,what];if(!live())return;mouse.on=false;const n=cards.length;   // the same press may arrive as a key and as a pad button
 if(what==='left')choose(sel<0?(n-1)/2|0:(sel+n-1)%n);else if(what==='right')choose(sel<0?n/2|0:(sel+1)%n);else if(what==='take'&&ready()){if(sel<0)choose((n-1)/2|0);else take(cards[sel])}}
function key(e){if(!live()||e.repeat)return;const k=e.code,n=/^(Digit|Numpad)([1-9])$/.exec(k);if(n){const c=cards[n[2]-1];if(c&&ready()){choose(c.i);take(c)}}
 else if(k==='KeyA'||k==='ArrowLeft')act('left');else if(k==='KeyD'||k==='ArrowRight')act('right');else if(k==='Space'||k==='Enter'||k==='NumpadEnter'||e.key==='Enter')act('take');else return;e.preventDefault()}
function pad(){let l=0,r=0,a=0;for(const p of navigator.getGamepads?.()||[]){if(!p?.connected)continue;const x=p.axes[0]||0,b=i=>p.buttons[i]?.pressed;l|=x<-.55||b(14)||b(4);r|=x>.55||b(15)||b(5);a|=b(0)}
 const o=lastPad;lastPad={l,r,a};if(o.any)return;if(l&&!o.l)act('left');if(r&&!o.r)act('right');if(a&&!o.a)act('take')}
/** Grab a card. auto = the clock ran out and the match already chose it for us. */
function take(c,auto){if(picked)return;choose(c.i);picked=c;pt=0;for(const o of cards)o.k.classList.remove('in');slamDone=!!auto&&'auto';tick('grab',{rarity:c.info.rarity});
 c.x.k=c.y.k=420;c.x.c=c.y.c=30;c.x.target=W/2+(c.hx-W/2)*.35;c.y.target=H*.5;c.z.target=330;c.z.k=520;c.z.c=34;c.rx.target=-16;c.rz.target=-5;
 for(const o of cards)if(o!==c){const s=Math.sign(o.hx-c.hx)||1;o.x.k=o.y.k=26;o.x.c=o.y.c=3;o.x.target=o.hx+s*W*.75;o.y.target=H*1.7;o.rz.k=20;o.rz.c=2;o.rz.target=s*110;o.y.kick(-H*1.1);o.x.kick(s*W*.35);o.ry.target=s*70}}
function slam(){const c=picked,auto=slamDone==='auto';slamDone=true;c.z.k=900;c.z.c=30;c.z.target=40;c.z.v=-5200;c.rx.target=0;c.rx.kick(260);c.rz.target=0;c.rz.kick(-160);shake.kick(620);c.s.k=520;c.s.c=15;c.s.kick(-3.2);
 c.flash.animate([{opacity:.95},{opacity:0}],{duration:240,easing:'ease-out'});
 const x=c.x.target,y=c.y.target,col=[c.info.c,hex(c.info.c,255,.5),'#ffd257','#fff6e4','#ffb52e'];
 ring.style.borderColor=hex(c.info.c,255,.6);ring.animate([{transform:`translate(${x}px,${y}px) scale(.5)`,opacity:.95},{transform:`translate(${x}px,${y}px) scale(${3.4*c.w/220})`,opacity:0,borderWidth:'.1em'}],{duration:380,easing:'cubic-bezier(.1,.7,.3,1)'});
 bits.forEach((b,i)=>{const a=i/bits.length*6.283+rand(-.1,.1),R=c.w*rand(.95,2),s=c.w*rand(.07,.17),bx=x+Math.cos(a)*c.w*.42-s/2,by=y+Math.sin(a)*c.h*.42-s/2,r=rand(-400,400);b.style.width=b.style.height=s+'px';b.style.background=col[i%5];
  b.animate([{transform:`translate(${bx}px,${by}px) scale(.4)`,opacity:1},{transform:`translate(${bx+Math.cos(a)*R*.8}px,${by+Math.sin(a)*R*.7}px) rotate(${r*.7}deg) scale(1.15)`,opacity:1,offset:.45,easing:'ease-in'},{transform:`translate(${bx+Math.cos(a)*R}px,${by+Math.sin(a)*R*.8+c.h*.4}px) rotate(${r}deg) scale(.2)`,opacity:0}],{duration:rand(480,700),easing:'cubic-bezier(.1,.8,.4,1)'})});
 const own=c.d.querySelector('.sc-own');if(own){own.textContent='\u00d7'+(+own.textContent.slice(1)+1);own.animate([{scale:'1.9'},{scale:'1'}],{duration:260,easing:'cubic-bezier(.3,1.8,.5,1)'})}
 tick('pick',{rarity:c.info.rarity,weapon:c.info.weapon});G.draft=null;root.classList.remove('drafting');dr.classList.remove('open');G.input?.rumble?.(.7,.12);if(!auto&&!fake)try{match?.pickCard?.(G.me,c.id)}catch(e){console.error('pick',e)}}
export function update(dt){if(!cards.length)return;if(G.paused&&!fake){return}dt=Math.min(dt,.05);age+=dt;if(live())pad();if(!cards.length)return;left=G.match?.draft?.left??left-dt;
 const lock=!!document.pointerLockElement&&mouse.on&&!picked;if(lock!==dr.classList.contains('locked'))dr.classList.toggle('locked',lock);
 if(!picked){const s=Math.ceil(left),on=left<5&&left>0;timeEl.classList.toggle('on',on);if(on&&timeEl._s!==s){timeEl._s=s;timeEl.innerHTML=`Picking for you in <b>${s}</b>`;tick('tick')}}
 for(const c of cards){if(age<c.wait)continue;if(!c.dealt){c.dealt=true;c.d.style.visibility=''}
  if(!c.landed&&age>c.wait+.2){c.landed=true;c.k.classList.add('in');c.s.kick(-2.2);c.rx.kick(-120);tick('deal',{i:c.i,rarity:c.info.rarity});for(const o of cards)if(o.landed&&o!==c){const d=Math.sign(o.i-c.i)/Math.abs(o.i-c.i);o.rz.kick(d*30);o.y.kick(-60/Math.abs(o.i-c.i))}}
  if(!picked){const s=c.i===sel,t=age*1.3+c.ph;let rx=5+Math.sin(t)*1.6,ry=Math.cos(t*.8)*2.6;
   if(mouse.on){const nx=clamp((mouse.x-c.hx)/(c.w*.5),-3,3),ny=clamp((mouse.y-c.hy)/(c.h*.5),-3,3);if(s){ry=nx*15;rx=3-ny*12}else{ry+=nx*1.6;rx-=ny*1.2}}else if(s){ry=Math.sin(age*2.1)*11;rx=Math.cos(age*1.7)*5}
   c.ry.target=ry;c.rx.target=rx;c.rz.target=s||small?0:(c.i-(cards.length-1)/2)*.9;c.z.target=s?70:0;c.s.target=s?1.05:sel>=0?.965:1;c.y.target=c.hy-(s?c.h*.022:0)+(small?0:Math.sin(t*1.1)*c.h*.006);c.x.target=c.hx+(sel>=0&&!s?Math.sign(c.i-sel)*c.w*.025:0)}}
 if(picked){pt+=dt;if(pt>.12&&slamDone!==true)slam();if(pt>.4&&!picked.gone){const c=picked;c.gone=true;c.x.k=c.y.k=150;c.x.c=c.y.c=22;c.x.target=W*.5;c.y.target=H+c.h;c.z.k=120;c.z.target=-900;c.rx.target=50;c.s.target=.5;c.s.k=120;c.s.c=20}if(pt>.78){hide();return}}
 for(const c of cards)if(c.dealt){for(const k of['x','y','z','s','rx','ry','rz'])c[k].update(dt)}
 shake.update(dt);place()}
function place(){const sy=shake.x*.6;row.style.transform=Math.abs(sy)>.05?`translate3d(0,${sy.toFixed(1)}px,0)`:'';
 for(const c of cards){if(!c.dealt)continue;const f=v=>v.toFixed(2);c.d.style.transform=`translate(${f(c.x.x-c.w/2)}px,${f(c.y.x-c.h/2)}px) perspective(1400px) translateZ(${f(c.z.x)}px) rotateZ(${f(c.rz.x)}deg) rotateX(${f(c.rx.x)}deg) rotateY(${f(c.ry.x)}deg) scale(${f(Math.max(.05,c.s.x))})`;
  c.shine.style.transform=`translateX(${f(130+c.ry.x*9-c.rx.x*3)}%) rotate(18deg)`;const ky=c.hy+c.h*(c.i===sel?.545:.5);if(c.ky!==ky){c.ky=ky;c.k.style.transform=`translate(${f(c.hx)}px,${f(ky)}px) translate(-50%,${small?'5%':'35%'})`}}
 if(dr.classList.contains('locked'))cur.style.transform=`translate(${mouse.x|0}px,${mouse.y|0}px)`}
/** Viewer only: state = "id,id,id" or empty; &sel via self.__draft. */
export async function preview(state){fake=true;G.me=G.me||{cards:['Vampire','Vampire'],alive:false};const still=state[0]==='!';if(still)state=state.slice(1);const ids=state?state.split(','):['FastFeet','Vampire','Jetpack','PewPistol'];await new Promise(r=>setTimeout(r,2500));show(ids);let t=performance.now();self.__draft={choose,take:i=>take(cards[i]),show,cardEl,step:(s)=>{for(let i=0;i<s*60;i++)update(1/60)},mouse:(x,y)=>{mouse.x=x;mouse.y=y;mouse.on=true;choose(at(x,y))}};
 if(still)return;const loop=n=>{requestAnimationFrame(loop);const d=(n-t)/1000;t=n;update(Math.max(.001,d))};requestAnimationFrame(loop)}
