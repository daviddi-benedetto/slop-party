// The knockout draft, the heart of Rounds: thick toy cards are dealt onto your view, you grab one, it slams down and you are back.
// Every person at this screen has a dealer of their own (class Deal) inside seat.el: up to six people choose at once while the others play on.
// Also exports cardEl(id) (a flat card, 20em x 28em: size it with font-size) for the playground.
import {bus,clamp,rand,pick,Spring,DEG} from '../util.js';
import {G} from '../game/state.js';import {seatOf,seats,join,layout as layViews} from '../game/seats.js';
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
function words(d){const out=[];(/[^\n]{29}/.test(d)?d.replace(/\n(?![+\-])/g,' '):d).split('\n').forEach((line,i)=>{if(i){const b=document.createElement('br');if(!/^[+\-]/.test(line)){b.className='soft';out.push(' ')}out.push(b)}for(const p of line.split(/([+\-]?\d+(?:\.\d+)?(?:%|x|\s?HP\/s)?)/)){if(!p)continue;if(/\d/.test(p)&&/^[+\-\d]/.test(p)){const b=document.createElement('b');if(p[0]==='-')b.className='bad';else if(p[0]==='+')b.className='good';b.textContent=p.replace('-','\u2212');out.push(b)}else out.push(p)}});return out}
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
/* two more shapes of the same card for small views. tall: bigger words. mini: picture and name, the words stand in a strip below the hand */
.sc.tall{height:31.4em}.sc.tall .sc-win{height:13.3em}.dc.tall .sc-pic{top:-.1em;left:2.7em;width:14.6em;height:14.6em}.sc.tall .sc-tag{top:13.4em;font-size:1.2em;top:11.1em}.sc.tall .sc-plate{top:14.9em;padding:2em .45em .4em}.sc.tall .sc-name{font-size:2.45em}.sc.tall .sc-name.long{font-size:2.02em}.sc.tall .sc-desc{font-size:1.64em;line-height:1.14}.sc.tall .sc-desc.long{font-size:1.46em}
.sc.tall br.soft{display:none}.sc.mini{height:24.4em}.sc.mini .sc-desc,.sc.mini .sc-tag{display:none}.sc.mini .sc-plate{top:15.9em;bottom:1.15em;padding:0 .2em;justify-content:center}.sc.mini .sc-name{font-size:3em;line-height:.94;white-space:normal;text-wrap:balance}.sc.mini .sc-name.long{font-size:2.6em}
.dr{position:absolute;inset:0;z-index:40;display:none;overflow:hidden;font-family:Fredoka,sans-serif;pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none}.dr.on{display:block}.dr.locked{cursor:none}
.dr-dim{position:absolute;inset:0;opacity:0;transition:opacity .22s;background:radial-gradient(ellipse at 50% 52%,#1c4a7c55,#0f2c50b8)}.dr.multi .dr-dim{background:#12325a8c}.dr.open .dr-dim{opacity:1}
.dr-head{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;justify-content:center;gap:.7em;transition:opacity .16s,transform .16s;opacity:0}.dr.open .dr-head{opacity:1}.dr:not(.open) .dr-head{transform:translateY(-1.5em)}
.dr-oops{display:flex;font:2.5em/1 'Lilita One',Fredoka;color:var(--me);letter-spacing:.02em}.dr-oops span{display:block;text-shadow:var(--edge),0 .16em .1em #0b1f3a88;animation:drdrop .42s cubic-bezier(.3,1.7,.5,1) both}
.dr-sub{font-weight:600;font-size:1.45em;color:#fffaf0;text-shadow:var(--edge)}
@keyframes drdrop{from{transform:translateY(-1.6em) rotate(var(--a)) scale(1.3);opacity:0}60%{opacity:1}to{transform:rotate(calc(var(--a)*.35))}}
.dr-row{position:absolute;inset:0;pointer-events:none}
.dc{position:absolute;left:0;top:0;transform-style:preserve-3d;will-change:transform}
.dc>.sc{box-shadow:inset 0 .16em .1em #fff9,inset .12em 0 .1em #fff4,inset 0 -.28em .2em #0004}.dc>.sc-pic{transform:translateZ(1.7em)}.dc>.sc,.dc>.sc-pic{transition:filter .14s,opacity .15s}.dr.some .dc:not(.sel)>.sc,.dr.some .dc:not(.sel)>.sc-pic{filter:brightness(.9)}
.dc.sel>.sc{outline:.34em solid #fffaf0;outline-offset:-.02em}
.dc-e{position:absolute;inset:0;border-radius:2em;background:var(--dd)}.dc-e.l{background:var(--d)}
.dc-back{position:absolute;inset:0;border-radius:2em;transform:translateZ(-1.65em) translateY(.3em) rotateY(180deg);background:linear-gradient(160deg,#8fcbf7,#4f9fe0 40%,#2f74b4);box-shadow:inset 0 .16em .1em #fff8,inset 0 -.28em .2em #0004}
.dc-back:before{content:'';position:absolute;inset:1.15em;border-radius:1.15em;background:radial-gradient(circle at .9em .9em,#ffffff38 .3em,#0000 .34em) 0 0/1.8em 1.8em,#3a84c6;box-shadow:inset 0 .3em .6em #0005,0 0 0 .2em #fff1d6}
.dc-back:after{content:'';position:absolute;left:4.5em;top:calc(50% - 5.5em);width:11em;height:11em;background:linear-gradient(#fffaf0,#fff1d6 60%,#e3c792);clip-path:polygon(50% 0,64% 32%,98% 36%,72% 59%,80% 94%,50% 76%,20% 94%,28% 59%,2% 36%,36% 32%)}
.dc-glow{position:absolute;inset:-5em;transform:translateZ(-1.8em);background:radial-gradient(closest-side,var(--l) 45%,#0000);opacity:0;transition:opacity .14s}.dc.sel .dc-glow{opacity:.7}
.dc-clip{position:absolute;inset:0;border-radius:2em;overflow:hidden;pointer-events:none}.dc-shine{position:absolute;left:-60%;top:-30%;width:70%;height:160%;background:linear-gradient(90deg,#fff0,#ffffff12 25%,#ffffff5e 48%,#ffffff24 56%,#fff0);will-change:transform}
.sc-epic .dc-shine,.sc-weapon .dc-shine{background:linear-gradient(90deg,#fff0,#ffd98a2e 22%,#ffffff70 46%,#ffe9b84a 60%,#fff0)}
.dc-flash{position:absolute;inset:0;border-radius:2em;pointer-events:none;background:#fffbe9;opacity:0}
.dr-key{position:absolute;display:none;left:.5em;top:.5em;min-width:1.5em;height:1.5em;padding:0 .3em;box-sizing:border-box;border-radius:.45em;text-align:center;font:1.5em/1.44em 'Lilita One',Fredoka;color:#2e333d;background:linear-gradient(#fffaf0,#f3dfbb);box-shadow:inset 0 .1em 0 #fff,0 .16em 0 #a98553}.dr.keys .dr-key{display:block}.touch .dr .dr-key,:root[data-device=pad] .dr:not(.multi) .dr-key{display:none}
.dr-say{position:absolute;left:5%;right:5%;display:none;justify-content:center;pointer-events:none}.dr-say>div{max-width:100%;padding:.42em 1em .5em;border-radius:.9em;text-align:center;font-weight:600;line-height:1.16;color:#4a505c;background:linear-gradient(#fffaf0,#fff1d6);box-shadow:inset 0 .1em 0 #fff,0 .18em 0 #cfa86c,0 .4em .6em #0b1f3a55;text-wrap:balance}.dr-say b{color:#2e333d}.dr-say b.good{color:#1d8a4d}.dr-say b.bad{color:#d8402f}.dr.strip.open .dr-say{display:flex}
.dr-time{position:absolute;left:50%;transform:translateX(-50%);padding:.2em .9em;border-radius:1em;font-weight:600;font-size:1em;color:#fffaf0;background:#2e333dcc;opacity:0;transition:opacity .2s;white-space:nowrap}.dr.open .dr-time.on{opacity:1}.dr-time b{font:1.15em 'Lilita One';color:#ffc53a;display:inline-block;min-width:.8em}
.dr-bit{position:absolute;left:0;top:0;opacity:0;pointer-events:none}.dr-ring{position:absolute;left:0;top:0;width:20em;height:20em;margin:-10em;border-radius:50%;border:1.6em solid #fff3d0;box-sizing:border-box;opacity:0;pointer-events:none}
.dr-cur{position:absolute;left:0;top:0;width:28px;height:28px;display:none;pointer-events:none;filter:drop-shadow(0 2px 1px #0008)}.dr.locked .dr-cur{display:block}
.dr .toypic{image-rendering:auto}`;
// ---------------------------------------------------------------- one dealer per person
let root,fake=false;
const STAR='polygon(50% 0,64% 32%,98% 36%,72% 59%,80% 94%,50% 76%,20% 94%,28% 59%,2% 36%,36% 32%)',SHAPES=[STAR,STAR,'inset(0 round 35%)','inset(22% 0 round 30%)','circle(50%)'];
const sp=(k,c,x)=>new Spring(k,c,x),deals=new Map(),hx=c=>'#'+(c??0xef4b3f).toString(16).padStart(6,'0'),many=()=>seats.length>1,f2=v=>v.toFixed(2);
const FORMS={full:[1.42,1.3],tall:[1.59,1.64],mini:[1.24,0]};          // card shape: height for a width of 1, size of its words
/** Whose keyboard and mouse is it? Alone at the screen: yours. */
const desk=s=>!many()||s.device?.kind==='kb'||s.device?.kind==='any';
class Deal{
 constructor(s){this.seat=s;this.cards=[];this.open=false;this.sel=-1;this.age=0;this.picked=null;this.pt=0;this.left=99;this.W=this.H=1;this.ox=this.oy=0;this.mouse={x:0,y:0,on:false};this.last=[0,''];this.pads={};this.stick=0;this.shake=new Spring(420,17);this.slammed=false;this.bits=[];
  const dr=this.dr=el('dr');this.row=el('dr-row');this.head=el('dr-head');this.time=el('dr-time');this.ring=el('dr-ring');this.cur=el('dr-cur');this.say=el('dr-say',el(''));this.cur.innerHTML='<svg viewBox="0 0 40 40" width="100%" height="100%"><path d="M7 5 L33 18 L21 22.5 L16 35 Z" fill="#fffaf0" stroke="#2e333d" stroke-width="4" stroke-linejoin="round"/></svg>';
  const oops=el('dr-oops');[...'OOPS!'].forEach((c,i)=>{const s=document.createElement('span');s.textContent=c;s.style.cssText=`--a:${[-9,6,-5,8,12][i]}deg;animation-delay:${i*.035}s`;oops.append(s)});this.head.append(oops,el('dr-sub','Pick a power-up'));
  for(let i=0;i<24;i++){const b=el('dr-bit');b.style.clipPath=SHAPES[i%SHAPES.length];this.bits.push(b)}
  dr.append(el('dr-dim'),this.head,this.row,this.say,this.ring,...this.bits,this.time,this.cur)}
 get live(){return this.open&&!this.picked&&!G.paused}
 get ready(){return this.live&&this.age>.42}                            // nobody means the click that was still a shot
 tick(name,e){bus.emit('ui',{name,seat:this.seat,card:true,...e})}
 /** Tells the rest of the game whether this person is choosing: their buttons belong to the cards now. */
 hold(on){const s=this.seat;if(on||this.held)s.busy=!!on;this.held=on;s.el?.classList.toggle('drafting',on);const one=on&&!many();root.classList.toggle('drafting',one);G.draft=one?{hand:this.cards.map(c=>c.id)}:null}
 show(hand,time=12){this.hide();const ids=(hand||[]).map(h=>typeof h==='string'?h:h?.id).filter(Boolean),s=this.seat,dr=this.dr;if(!ids.length)return;const host=s.el||root;if(dr.parentNode!==host)host.append(dr);
  Object.assign(this,{open:true,age:0,sel:-1,picked:null,slammed:false,left:time,stick:0});this.mouse.on=false;this.pads={any:1};dr.className='dr on'+(G.settings?.quality==='low'?' low':'');const team=s.actor?.team??s.team;dr.style.setProperty('--me',hex(hx(team),255,.22));
  const own=(s.actor||G.me)?.cards||[];
  this.cards=ids.map((id,i)=>{const face=cardEl(id,{count:own.filter(x=>x===id).length}),d=el('dc'),shine=el('dc-shine'),flash=el('dc-flash');for(const v of['--c','--l','--d','--dd'])d.style.setProperty(v,face.style.getPropertyValue(v));
   const edge=[.4,.8,1.2,1.6].map((z,j)=>{const e=el('dc-e'+(j<1?' l':''));e.style.transform=`translate3d(0,${z*.2}em,${-z}em)`;return e});
   d.append(el('dc-glow'),el('dc-back'),...edge.reverse(),face,face.querySelector('.sc-pic'));face.insertBefore(el('dc-clip',shine),face.querySelector('.sc-plate'));face.append(el('dr-key',String(i+1)),flash);this.row.append(d);
   return{id,i,d,face,shine,flash,info:cardInfo(id),dealt:false,landed:false,wait:.03+i*.065,x:sp(210,21),y:sp(210,20),z:sp(230,20),s:sp(330,20,1),rx:sp(170,15),ry:sp(150,17),rz:sp(190,15),ph:i*1.7}});
  this.hold(true);this.layout();const {W,H}=this;for(const c of this.cards){c.x.x=W/2+(c.hx-W/2)*.15;c.y.x=H+c.h*.7;c.z.x=320;c.ry.x=-200;c.rz.x=(c.i%2?1:-1)*38;c.rx.x=40;c.d.style.visibility='hidden'}
  this.mouse.x=W/2;this.mouse.y=H*.94;this.head.querySelectorAll('span').forEach(s=>{s.style.animation='none';void s.offsetWidth;s.style.animation=''});void dr.offsetWidth;dr.classList.add('open');this.place()}
 hide(){if(!this.cards.length&&!this.open)return;this.open=false;this.hold(false);for(const c of this.cards)c.d.remove();this.cards=[];this.dr.className='dr';this.time.classList.remove('on')}
 /** Card size and places for this view: 5% air on every side. The words must stay readable, so a small view gets another card shape instead of small print. */
 layout(){const v=this.seat.el&&!fake||many()?this.seat.view:{x:0,y:0,w:1,h:1},W=this.W=innerWidth*v.w,H=this.H=innerHeight*v.h,multi=many(),touch=document.body.classList.contains('touch'),n=this.cards.length,small=H<520,dr=this.dr;this.ox=innerWidth*v.x;this.oy=innerHeight*v.y;
  dr.classList.toggle('multi',multi);dr.classList.toggle('keys',desk(this.seat));const u=multi?clamp(Math.min(H/27,W/38),12,20):clamp(H/54,11,22),hh=Math.max(u*2.9,H*(small||multi?.12:.17)),foot=H*(small||multi?.05:.1);let w=0,rows=1,form='full',strip=0;
  const fit=(r,asp,pad)=>{const per=Math.ceil(n/r);return Math.min((H-hh-foot-pad)/r/asp*(multi?.91:.95),W*.9/(per*1.09-.09),multi?320:H*(small?.6:.3),340)};
  if(!multi||touch){for(const r of[1,2]){const q=fit(r,1.42,0);if(q>w*1.15){w=q;rows=r}}}
  else for(const k in FORMS){form=k;strip=k==='mini'?u*3.4:0;w=fit(1,FORMS[k][0],strip);if(!FORMS[k][1]||w/20*FORMS[k][1]>=12.5)break}
  const h=w*(form==='full'?1.4:form==='tall'?1.57:1.22),per=Math.ceil(n/rows),g=w*1.09,av=H-hh-foot-strip;this.w=w;this.k=clamp(w/300,.3,1.1);this.row.style.setProperty('--min','10.5px');this.row.style.setProperty('--min2','9.5px');
  dr.style.fontSize=u+'px';this.head.style.height=hh+'px';this.time.style.bottom=H*.018+'px';dr.classList.toggle('strip',!!strip);this.say.style.bottom=foot+'px';this.say.style.height=strip-u*.4+'px';this.say.style.fontSize=clamp(u*1.08,13,18)+'px';this.say.style.alignItems='center';
  this.cards.forEach((c,i)=>{const r=i/per|0,m=r===rows-1?n-per*r:per;c.w=w;c.h=h;c.d.style.fontSize=w/20+'px';for(const k of['tall','mini']){c.face.classList.toggle(k,form===k);c.d.classList.toggle(k,form===k)}c.hx=W/2+((i%per)-(m-1)/2)*g;c.hy=hh+av*(r+.5)/rows;c.x.target=c.hx;c.y.target=c.hy})}
 choose(i,quiet){if(i===this.sel||!this.open||this.picked)return;this.sel=i;this.dr.classList.toggle('some',i>=0);this.cards.forEach((c,j)=>{c.d.classList.toggle('sel',j===i);c.d.style.zIndex=j===i?5:''});if(i<0)return;const c=this.cards[i];this.say.firstChild.replaceChildren(...words(c.info.desc.replace(/\n(?=[+\-])/g,', ').replace(/\n/g,' ')));c.s.kick(quiet?.5:1.1);if(!quiet){c.rz.kick((i%2?1:-1)*28);this.tick('hover',{rarity:c.info.rarity})}}
 at(x,y){return this.cards.findIndex(c=>Math.abs(x-c.hx)<c.w*.54&&Math.abs(y-c.hy)<c.h*.53)}
 point(e,press){const m=this.mouse,lock=!!document.pointerLockElement&&!e.seat;
  if(lock){if(!press){if(!e.movementX&&!e.movementY)return false;m.x=clamp(m.x+e.movementX,0,this.W-8);m.y=clamp(m.y+e.movementY,0,this.H-8);m.on=true}else if(!m.on)return false}
  else{m.x=e.clientX-this.ox;m.y=e.clientY-this.oy;m.on=e.pointerType!=='touch'}
  return true}
 move(e){if(!this.live||!this.point(e))return;const i=this.at(this.mouse.x,this.mouse.y);if(this.age>.2&&(i>=0||!many()))this.choose(i)}
 down(e){if(!this.ready||e.button>0||!this.point(e,true))return;const i=this.at(this.mouse.x,this.mouse.y);if(i<0)return;this.choose(i);this.take(this.cards[i])}
 act(what){const t=performance.now(),{last,cards,sel}=this,n=cards.length;if(last[1]===what&&t-last[0]<70)return;this.last=[t,what];if(!this.live)return;this.mouse.on=false;   // the same press may arrive as a key and as a pad button
  if(what==='left')this.choose(sel<0?(n-1)/2|0:(sel+n-1)%n);else if(what==='right')this.choose(sel<0?n/2|0:(sel+1)%n);else if(what==='take'&&this.ready){if(sel<0)this.choose((n-1)/2|0);else this.take(cards[sel])}}
 key(e){if(!this.live||e.repeat)return;const k=e.code,n=/^(Digit|Numpad)([1-9])$/.exec(k);if(n){const c=this.cards[n[2]-1];if(c&&this.ready){this.choose(c.i);this.take(c)}}
  else if(k==='KeyA'||k==='ArrowLeft')this.act('left');else if(k==='KeyD'||k==='ArrowRight')this.act('right');else if(k==='Space'||k==='Enter'||k==='NumpadEnter'||e.key==='Enter')this.act('take');else return;e.preventDefault()}
 /** This person's gamepad. Alone at the screen every pad counts. */
 pad(){const s=this.seat,o=this.pads,t=s.tap;let l=0,r=0,a=0;
  if(!many())for(const p of navigator.getGamepads?.()||[]){if(!p?.connected)continue;const x=p.axes[0]||0,b=i=>p.buttons[i]?.pressed;l|=x<-.55||b(14)||b(4);r|=x>.55||b(15)||b(5);a|=b(0)}
  else if(s.device?.kind!=='kb'){const x=s.ls?.x||0;l=x<-.55;r=x>.55;if(!o.any&&t){if(t.has('left')||t.has('lb'))this.act('left');if(t.has('right')||t.has('rb'))this.act('right');if(t.has('a')||t.has('rt'))this.act('take')}}
  this.pads={l,r,a};if(o.any)return;if(l&&!o.l)this.act('left');if(r&&!o.r)this.act('right');if(a&&!o.a)this.act('take')}
 /** Grab a card. auto = the clock ran out and the match already chose it for us. */
 take(c,auto){if(this.picked||!c)return;const {W,H}=this;this.choose(c.i,true);this.picked=c;this.pt=0;this.slammed=!!auto&&'auto';this.tick('grab',{rarity:c.info.rarity});this.dr.classList.remove('strip');
  c.x.k=c.y.k=420;c.x.c=c.y.c=30;c.x.target=W/2+(c.hx-W/2)*.35;c.y.target=H*.5;c.z.target=330;c.z.k=520;c.z.c=34;c.rx.target=-16;c.rz.target=-5;
  for(const o of this.cards)if(o!==c){const s=Math.sign(o.hx-c.hx)||1;o.x.k=o.y.k=26;o.x.c=o.y.c=3;o.x.target=o.hx+s*W*.75;o.y.target=H*1.7;o.rz.k=20;o.rz.c=2;o.rz.target=s*110;o.y.kick(-H*1.1);o.x.kick(s*W*.35);o.ry.target=s*70}}
 slam(){const c=this.picked,auto=this.slammed==='auto',{ring}=this;this.slammed=true;c.z.k=900;c.z.c=30;c.z.target=40;c.z.v=-5200;c.rx.target=0;c.rx.kick(260);c.rz.target=0;c.rz.kick(-160);this.shake.kick(620*this.k);c.s.k=520;c.s.c=15;c.s.kick(-3.2);
  c.flash.animate([{opacity:.95},{opacity:0}],{duration:240,easing:'ease-out'});
  const x=c.x.target,y=c.y.target,col=[c.info.c,hex(c.info.c,255,.5),'#bfe3fb','#fffaf0','#ffb52e'];
  ring.style.fontSize=c.w/14+'px';ring.style.borderColor=hex(c.info.c,255,.6);ring.animate([{transform:`translate(${x}px,${y}px) scale(.5)`,opacity:.95},{transform:`translate(${x}px,${y}px) scale(2.6)`,opacity:0,borderWidth:'.1em'}],{duration:380,easing:'cubic-bezier(.1,.7,.3,1)'});
  this.bits.forEach((b,i,B)=>{if(many()&&i%2)return;const a=i/B.length*6.283+rand(-.1,.1),R=c.w*rand(.95,2),s=c.w*rand(.07,.17),bx=x+Math.cos(a)*c.w*.42-s/2,by=y+Math.sin(a)*c.h*.42-s/2,r=rand(-400,400);b.style.width=b.style.height=s+'px';b.style.background=col[i%5];
   b.animate([{transform:`translate(${bx}px,${by}px) scale(.4)`,opacity:1},{transform:`translate(${bx+Math.cos(a)*R*.8}px,${by+Math.sin(a)*R*.7}px) rotate(${r*.7}deg) scale(1.15)`,opacity:1,offset:.45,easing:'ease-in'},{transform:`translate(${bx+Math.cos(a)*R}px,${by+Math.sin(a)*R*.8+c.h*.4}px) rotate(${r}deg) scale(.2)`,opacity:0}],{duration:rand(480,700),easing:'cubic-bezier(.1,.8,.4,1)'})});
  const own=c.d.querySelector('.sc-own');if(own){own.textContent='\u00d7'+(+own.textContent.slice(1)+1);own.animate([{scale:'1.9'},{scale:'1'}],{duration:260,easing:'cubic-bezier(.3,1.8,.5,1)'})}
  this.tick('pick',{rarity:c.info.rarity,weapon:c.info.weapon});this.hold(false);this.dr.classList.remove('open');withPad(this.seat);if(!auto&&!fake)try{match?.pickCard?.(this.seat.actor||G.me,c.id)}catch(e){console.error('pick',e)}}
 update(dt){if(!this.cards.length)return;this.age+=dt;const {age,cards,mouse,dr,W,H}=this;if(this.live)this.pad();if(!this.cards.length)return;const s=this.seat;this.left=s.draft?.left??(!many()?G.match?.draft?.left:null)??this.left-dt;
  if(this.sel<0&&age>.45&&!this.picked&&!mouse.on&&(many()||document.documentElement.dataset.device==='pad'))this.choose((cards.length-1)/2|0,true);      // with a gamepad one card is always in your hand
  const lock=!!document.pointerLockElement&&mouse.on&&!this.picked;if(lock!==dr.classList.contains('locked'))dr.classList.toggle('locked',lock);
  if(!this.picked){const q=Math.ceil(this.left),on=this.left<5&&this.left>0;this.time.classList.toggle('on',on);if(on&&this.time._s!==q){this.time._s=q;this.time.innerHTML=`Picking for you in <b>${q}</b>`;this.tick('tick')}}
  const small=H<520;for(const c of cards){if(age<c.wait)continue;if(!c.dealt){c.dealt=true;c.d.style.visibility=''}
   if(!c.landed&&age>c.wait+.2){c.landed=true;c.s.kick(-2.2);c.rx.kick(-120);this.tick('deal',{i:c.i,rarity:c.info.rarity});for(const o of cards)if(o.landed&&o!==c){const d=Math.sign(o.i-c.i)/Math.abs(o.i-c.i);o.rz.kick(d*30);o.y.kick(-60*this.k/Math.abs(o.i-c.i))}}
   if(!this.picked){const s=c.i===this.sel,t=age*1.3+c.ph;let rx=5+Math.sin(t)*1.6,ry=Math.cos(t*.8)*2.6;
    if(mouse.on){const nx=clamp((mouse.x-c.hx)/(c.w*.5),-3,3),ny=clamp((mouse.y-c.hy)/(c.h*.5),-3,3);if(s){ry=nx*15;rx=3-ny*12}else{ry+=nx*1.6;rx-=ny*1.2}}else if(s){ry=Math.sin(age*2.1)*11;rx=Math.cos(age*1.7)*5}
    c.ry.target=ry;c.rx.target=rx;c.rz.target=s||small?0:(c.i-(cards.length-1)/2)*.9;c.z.target=s?(many()?34:70):0;c.s.target=s?1.04:this.sel>=0?.965:1;c.y.target=c.hy-(s&&!many()?c.h*.022:0)+(small?0:Math.sin(t*1.1)*c.h*.006);c.x.target=c.hx+(this.sel>=0&&!s?Math.sign(c.i-this.sel)*c.w*.022:0)}}
  if(this.picked){this.pt+=dt;const c=this.picked;if(this.pt>.12&&this.slammed!==true)this.slam();if(this.pt>.4&&!c.gone){c.gone=true;c.x.k=c.y.k=150;c.x.c=c.y.c=22;c.x.target=W*.5;c.y.target=H+c.h;c.z.k=120;c.z.target=-900;c.rx.target=50;c.s.target=.5;c.s.k=120;c.s.c=20}if(this.pt>.78){this.hide();return}}
  for(const c of cards)if(c.dealt){c.x.update(dt);c.y.update(dt);c.z.update(dt);c.s.update(dt);c.rx.update(dt);c.ry.update(dt);c.rz.update(dt)}
  this.shake.update(dt);this.place()}
 place(){const sy=this.shake.x*.6,k=this.k,P=(1400*k).toFixed(0);this.row.style.transform=Math.abs(sy)>.05?`translate3d(0,${sy.toFixed(1)}px,0)`:'';
  for(const c of this.cards){if(!c.dealt)continue;c.d.style.transform=`translate(${f2(c.x.x-c.w/2)}px,${f2(c.y.x-c.h/2)}px) perspective(${P}px) translateZ(${f2(c.z.x*k)}px) rotateZ(${f2(c.rz.x)}deg) rotateX(${f2(c.rx.x)}deg) rotateY(${f2(c.ry.x)}deg) scale(${f2(Math.max(.05,c.s.x))})`;
   c.shine.style.transform=`translateX(${f2(130+c.ry.x*9-c.rx.x*3)}%) rotate(18deg)`}
  if(this.dr.classList.contains('locked'))this.cur.style.transform=`translate(${this.mouse.x|0}px,${this.mouse.y|0}px)`}}
const withPad=s=>{try{G.input?.rumble?.(.7,.12,100,s)}catch{}};
const dealOf=s=>{let d=deals.get(s);if(!d)deals.set(s,d=new Deal(s));return d};
/** Who made this event: the cursor ring says it (e.seat), a finger means the view below it, the mouse and the keys belong to the person at the desk. */
function whose(e){if(e.seat)return deals.get(e.seat);if(many()&&e.type.startsWith('key')&&!e.isTrusted&&!fake)return null;const touch=e.pointerType==='touch';
 for(const d of deals.values())if(d.open&&(touch&&many()?e.clientX>=d.ox&&e.clientX<d.ox+d.W&&e.clientY>=d.oy&&e.clientY<d.oy+d.H:desk(d.seat)))return d;return null}
export async function init(r){root=r;const st=document.createElement('style');st.textContent=CSS;document.head.append(st);
 [stats,match]=await Promise.all([import('../game/stats.js').catch(()=>null),import('../game/match.js').catch(()=>null)]);for(const c of stats?.CARDS||[])if(c.icon)setIcon(c.id,c.icon);
 const all=f=>()=>{for(const d of deals.values())f(d)},off=all(d=>d.hide()),lay=all(d=>{if(d.open)d.layout();if(d.held)d.hold(true)});
 bus.on('draft',e=>{const s=seatOf(e.a)||(e.a===G.me&&seats[0]);if(s)dealOf(s).show(e.hand,e.time)});
 bus.on('drafted',e=>{for(const d of deals.values()){if(!d.open||d.picked||(e.a&&e.a!==(d.seat.actor||G.me)))continue;const c=d.cards.find(c=>c.id===e.id);c?d.take(c,true):d.hide()}});
 bus.on('spawn',e=>{const d=deals.get(seatOf(e.a));if(d?.open&&!d.picked)d.hide()});for(const n of['menu','matchend','finalko','play'])bus.on(n,off);bus.on('leave',e=>deals.get(e.seat)?.hide());bus.on('seats',lay);
 const on=(n,f)=>addEventListener(n,f,{capture:true});on('mousemove',e=>whose(e)?.move(e));on('pointermove',e=>{if(e.seat)deals.get(e.seat)?.move(e)});on('pointerdown',e=>whose(e)?.down(e));on('keydown',e=>whose(e)?.key(e));on('resize',lay);
 warmPictures((stats?.CARDS||[]).map(c=>c.id)).catch(()=>{})}
/** Deal a hand to one person (seat 0 if none is given): card ids or card objects. */
export function show(hand,time=12,seat=seats[0]){dealOf(seat).show(hand,time)}
export function update(dt){if(G.paused&&!fake)return;dt=Math.min(dt,.05);for(const d of deals.values())if(d.cards.length)d.update(dt)}
/** Viewer only: state = "id,id,id" or empty; "n:id,id" deals to n people in split screen. '!' in front: do not run by itself (self.__draft.step). */
export async function preview(state){fake=true;const still=state[0]==='!';if(still)state=state.slice(1);const m=/^(\d):?(.*)/.exec(state),n=m?+m[1]:1;if(m)state=m[2];
 const box=document.createElement('div');box.id='seats';box.style.cssText='position:absolute;inset:0';root.prepend(box);for(let i=1;i<n;i++)join({kind:'pad',pad:-1});layViews(box);seats.forEach((s,i)=>s.actor={isMe:true,alive:false,team:s.team,name:'P'+(i+1),cards:['Vampire','Vampire']});G.me=seats[0].actor;
 const all=(stats?.CARDS||[]).map(c=>c.id),ids=state?state.split(','):n>1?null:['FastFeet','Vampire','Jetpack','PewPistol'];await new Promise(r=>setTimeout(r,2500));seats.forEach((s,i)=>show(ids||[0,1,2].map(k=>all[(i*7+k*11)%all.length]),12,s));
 let t=performance.now();const D=i=>dealOf(seats[i||0]);self.__draft={D,seats,choose:(i,p)=>D(p).choose(i),take:(i,p)=>D(p).take(D(p).cards[i]),show,cardEl,step:s=>{for(let i=0;i<s*60;i++)update(1/60)},mouse:(x,y)=>{const d=D();Object.assign(d.mouse,{x,y,on:true});d.choose(d.at(x,y))}};
 if(still)return;const loop=n=>{requestAnimationFrame(loop);const d=(n-t)/1000;t=n;update(Math.max(.001,d))};requestAnimationFrame(loop)}
