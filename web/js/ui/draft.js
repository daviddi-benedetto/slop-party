// The knockout draft, the heart of Rounds: thick toy cards are dealt onto your view, you grab one, it slams down and you are back.
// Every person at this screen has a dealer of their own (class Deal) inside seat.el: up to six people choose at once while the others play on.
// Also exports cardEl(id) (a flat card, 20em x 28em: size it with font-size) for the playground.
import {bus,clamp,rand,pick,Spring,DEG} from '../util.js';
import {G} from '../game/state.js';import {seatOf,seats,join,layout as layViews} from '../game/seats.js';
import {WEAPONS,TIERS} from '../weapons/index.js';
import {cardImage,weaponImage,pictureBox,warmPictures,setIcon} from './cardpics.js';
const RAR={common:{name:'Common',c:'#3fae6a',w:'#2f8f5b'},rare:{name:'Rare',c:'#3b86e2',w:'#2f6fc4'},epic:{name:'Epic',c:'#9450dc',w:'#6b3aa8'}};
let stats=null,match=null;
const hex=(h,t,k)=>{const n=parseInt(h.slice(1),16);return'#'+[16,8,0].map(s=>Math.round(((n>>s)&255)*(1-k)+t*k).toString(16).padStart(2,'0')).join('')};   // mix towards black (0) or white (255)
/** Everything a card face needs, for a power-up id or a weapon card. For everybody: {name, text (one line), color '#rrggbb', rarity common|rare|epic|weapon}. */
export function cardInfo(id){const i=facts(id);i.color=i.c;i.text=i.desc.replace(/\n(?=[+\-(])/g,', ').replace(/, \(/g,' (').replace(/\n/g,' ');i.line=flow(i);return i}
function facts(id){const c=stats?.cardById?.(id)||{},wid=c.weapon?.id||c.weapon||String(id).replace(/^(weapon|gun|w)[:_]/i,''),w=!stats?.CARDS?.some(x=>x.id===id)&&WEAPONS[wid];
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
.sc{container:sc/size;position:relative;width:20em;height:28em;border-radius:2em;flex:none;color:#2e333d;font-family:Fredoka,sans-serif;user-select:none;-webkit-user-select:none;
 background:radial-gradient(circle at var(--s,1em) var(--s,1em),#fff8 .16em,#0003 .2em .3em,#0000 .34em) 0 0/100% 100%,radial-gradient(circle at calc(100% - var(--s,1em)) var(--s,1em),#fff8 .16em,#0003 .2em .3em,#0000 .34em),radial-gradient(circle at var(--s,1em) calc(100% - var(--s,1em)),#fff8 .16em,#0003 .2em .3em,#0000 .34em),radial-gradient(circle at calc(100% - var(--s,1em)) calc(100% - var(--s,1em)),#fff8 .16em,#0003 .2em .3em,#0000 .34em),linear-gradient(160deg,var(--l),var(--c) 30%,var(--c) 62%,var(--d));
 box-shadow:inset 0 .16em .1em #fff9,inset .12em 0 .1em #fff4,inset 0 -.28em .2em #0004,0 .55em 0 var(--dd),0 1.1em 1.3em #0005}
.sc-win{position:absolute;left:1.15em;right:1.15em;top:1.15em;height:14.4em;border-radius:1.15em;overflow:hidden;background:radial-gradient(circle at 60% 34%,var(--wl),var(--w) 58%,var(--wd));box-shadow:inset 0 .35em .7em #0007,inset 0 0 0 .14em #0003,0 .12em 0 #fff7}
.sc-win:before{content:'';position:absolute;inset:-40%;background:repeating-conic-gradient(from 4deg at 50% 54%,#ffffff17 0 12deg,#fff0 12deg 24deg);-webkit-mask:radial-gradient(circle,#0000 12%,#000 40%);mask:radial-gradient(circle,#0000 12%,#000 40%)}
.sc-epic .sc-win,.sc-weapon .sc-win{box-shadow:inset 0 .35em .7em #0007,0 0 0 .2em #ffcf5c,0 .32em 0 #8a5a12}
.sc-rare .sc-win{box-shadow:inset 0 .35em .7em #0007,0 0 0 .16em #d9ecfb,0 .28em 0 #2b5488}
.sc-pic{position:absolute;left:2.1em;top:.15em;width:15.8em;height:15.8em;opacity:0;transition:opacity .15s;pointer-events:none}.sc-pic.ready{opacity:1}
.sc-plate{position:absolute;left:1.15em;right:1.15em;top:16.1em;bottom:1.3em;border-radius:1.15em;background:linear-gradient(#fff9ea,#fff1d6 45%,#f4dfb9);box-shadow:inset 0 .14em 0 #fff,inset 0 -.22em .1em #c9a56e66,0 .14em .2em #0005;display:flex;flex-direction:column;align-items:center;padding:1.7em .5em .4em;text-align:center}
.sc-name{font:2.3em/1 'Lilita One',Fredoka,sans-serif;letter-spacing:.01em;white-space:nowrap}.sc-name.long{font-size:1.95em}
.sc-desc{flex:1;display:flex;flex-direction:column;justify-content:center;display:block;align-content:center;font-weight:500;font-size:max(1.3em,var(--min,0px));line-height:1.2;color:#565c68;text-wrap:balance}
.sc-desc b{font-weight:700;color:#2e333d}.sc-desc b.good{color:#1d8a4d}.sc-desc.long{font-size:max(1.14em,var(--min2,0px));line-height:1.15}.sc-desc b.bad{color:#d8402f}
.sc-tag{position:absolute;left:50%;top:14.55em;transform:translateX(-50%);padding:.22em 1em .26em;border-radius:1em;white-space:nowrap;font-weight:700;font-size:1.08em;line-height:1.3;color:#fff;text-shadow:0 .08em 0 #0006;background:linear-gradient(var(--c),var(--d));box-shadow:inset 0 .12em 0 #fff6,0 .16em 0 var(--dd),0 .3em .4em #0005}
.sc-own{position:absolute;right:-.45em;top:-.45em;min-width:2em;padding:0 .35em;height:2em;line-height:1.95em;text-align:center;border-radius:1em;font:1.5em/1.95em 'Lilita One',Fredoka;color:#2e333d;background:linear-gradient(#ffd778,#ffb52e);box-shadow:inset 0 .1em 0 #fff9,0 .14em 0 #9a640c,0 .3em .5em #0006}
/* a small flat card keeps its picture and its name, big; the small print goes */
@container sc (max-width:190px){.sc-desc,.sc-tag{display:none}.sc-plate{padding:0 .3em;justify-content:center}.sc-name,.sc-name.long{font-size:3em;line-height:.95;white-space:normal;text-wrap:balance}}
/* a dealt card: as big as its share of the view. layout() measures the words and writes every size here in px */
.dc>.sc{container:none;width:100%;height:100%;border-radius:var(--R);--s:.56em}.dc .sc-win{left:var(--b);right:var(--b);top:var(--b);height:var(--wh);border-radius:calc(var(--R)*.62)}.dc>.sc-pic{rotate:var(--rot);left:var(--px);top:var(--py);width:var(--ps);height:var(--ps)}
.dc .sc-plate{left:var(--b);right:var(--b);top:calc(var(--b)*1.6 + var(--wh));bottom:calc(var(--b)*1.15);border-radius:calc(var(--R)*.62);padding:calc(var(--T)*1.05) var(--pad) calc(var(--T)*.35)}
/* the frame: a thick moulded lip that catches the light. Rare has a silver edge, epic and guns a golden one and gold light behind the toy */
.dc>.sc{background:linear-gradient(158deg,var(--l),var(--c) 26%,var(--c) 58%,var(--d));--e1:#fff9;--e2:#fff4}.dc>.sc-rare{--e1:#e9f5ff;--e2:#cfe6fa}.dc>.sc-epic,.dc>.sc-weapon{--e1:#ffe08a;--e2:#e2a53a}
.dc .sc-win:before{inset:auto;left:50%;top:50%;width:var(--ray);height:var(--ray);margin:calc(var(--ray)/-2) 0 0 calc(var(--ray)/-2);background:repeating-conic-gradient(#ffffff1c 0 11deg,#fff0 13deg 22.5deg);-webkit-mask:radial-gradient(closest-side,#0000 14%,#000 45%,#0006);mask:radial-gradient(closest-side,#0000 14%,#000 45%,#0006);will-change:transform;animation:drspin 70s linear infinite paused}
.dc.sel .sc-win:before,.dc .sc-epic .sc-win:before{animation-play-state:running}.dr.low .sc-win:before{animation:none}@keyframes drspin{to{transform:rotate(360deg)}}
.dc .sc-win:after{content:'';position:absolute;inset:0;border-radius:inherit;background:radial-gradient(circle at 50% 48%,#ffffff42,#0000 52%);box-shadow:inset 0 calc(var(--b)*.55) calc(var(--b)*1.1) #0008,inset 0 calc(var(--b)*-.2) calc(var(--b)*.5) #fff3}.dc .sc-epic .sc-win:after,.dc .sc-weapon .sc-win:after{background:radial-gradient(circle at 50% 48%,#ffdf8f8c,#ffc95a2e 34%,#0000 60%)}
.dc-mote{position:absolute;left:var(--x);top:78%;width:var(--z);height:var(--z);background:#ffe9a8;opacity:0;clip-path:polygon(50% 0,64% 32%,98% 36%,72% 59%,80% 94%,50% 76%,20% 94%,28% 59%,2% 36%,36% 32%);animation:drmote var(--t) linear var(--w8) infinite}.dr.low .dc-mote,.dr.locked.low .dc-mote{display:none}
@keyframes drmote{0%{transform:translateY(0) scale(.3) rotate(0)}18%{opacity:.95}70%{opacity:.8}to{transform:translateY(calc(var(--wh)*-.72)) scale(1) rotate(150deg);opacity:0}}
.dc.one .sc-name{white-space:nowrap!important}.dc .sc-desc b{font-size:1.18em;line-height:0}.dc .sc-desc b.big{display:block;font:var(--B)/.95 'Lilita One',Fredoka,sans-serif}.dc .sc-desc i{display:block;font-style:normal;font-size:max(.88em,13px);color:#8a6a35}
.dc .sc-name,.dc .sc-name.long{letter-spacing:0;font-size:var(--N);line-height:.96;height:calc(var(--N)*.96*var(--L));display:grid;place-items:center;white-space:normal;text-wrap:balance;flex:none}
.dc .sc-desc,.dc .sc-desc.long{font-size:var(--D);line-height:1.14;font-weight:600;color:#434955}.dc br.soft{display:none}
.dc .sc-tag,.dc .sc-own,.dc .dr-key{top:calc(var(--b)*1.3 + var(--wh));bottom:auto;transform:translateY(-50%);font-size:var(--T)}.dc .sc-tag{transform:translate(-50%,-50%)}
.dc .sc-own,.dc .dr-key{font-size:calc(var(--T)*1.3);height:1.5em;line-height:1.44em;min-width:1.5em}.dc .sc-own{right:calc(var(--b)*1.5)}.dc .dr-key{left:calc(var(--b)*1.5)}
.dc.slim .sc-own{transform:translateY(-122%)}.dr.strip .sc-desc{display:none}.dr.strip .sc-plate{justify-content:center}
.dr{position:absolute;inset:0;z-index:40;display:none;overflow:hidden;font-family:Fredoka,sans-serif;pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none}.dr.on{display:block}.dr.locked{cursor:none}
.dr-dim{position:absolute;inset:0;opacity:0;transition:opacity .22s;background:radial-gradient(ellipse at 50% 52%,#1c4a7c55,#0f2c50b8)}.dr.multi .dr-dim{background:#12325a8c}.dr.open .dr-dim{opacity:1}
.dr-head{position:absolute;left:50%;top:0;z-index:9;display:flex;align-items:center;gap:.5em;padding:.3em .8em .38em;border-radius:0 0 .7em .7em;white-space:nowrap;background:linear-gradient(#3a404cf2,#2a2f39f2);box-shadow:inset 0 -.1em 0 #fff2,0 .14em 0 #14171d,0 .4em .7em #0006;transition:opacity .16s,transform .22s cubic-bezier(.3,1.5,.5,1);opacity:0;transform:translate(-50%,-110%)}.dr.open .dr-head{opacity:1;transform:translate(-50%,0)}
.dr-oops{display:flex;font:1.4em/1 'Lilita One',Fredoka;color:var(--me);letter-spacing:.02em}.dr-oops span{display:block;white-space:pre;animation:drdrop .42s cubic-bezier(.3,1.7,.5,1) both}
.dr-sub{font-weight:600;line-height:1;color:#fffaf0}
@keyframes drdrop{from{transform:translateY(-1.6em) rotate(var(--a)) scale(1.3);opacity:0}60%{opacity:1}to{transform:rotate(calc(var(--a)*.35))}}
.dr-row{position:absolute;inset:0;pointer-events:none}
.dc{position:absolute;left:0;top:0;transform-style:preserve-3d;will-change:transform}
.dc>.sc{box-shadow:inset 0 .16em .06em var(--e1),inset .13em 0 .06em var(--e2),inset -.13em 0 .06em var(--e2),inset 0 -.14em .05em var(--e2),inset 0 -.42em .2em #0004}.dc>.sc-pic{transform:translateZ(1.7em)}.dc>.sc{transition:filter .14s}.dc>.sc-pic{transition:filter .14s,opacity .1s,transform .3s cubic-bezier(.25,1.9,.45,1)}.dc.sel>.sc-pic{transform:translateZ(3.4em) scale(1.035)}.dr.some .dc:not(.sel)>.sc,.dr.some .dc:not(.sel)>.sc-pic{filter:brightness(.92)}
.dc.sel>.sc{outline:.3em solid #fffaf0;outline-offset:-.3em}
.dc-e{position:absolute;inset:0;border-radius:var(--R);background:var(--dd)}.dc-e.l{background:var(--d)}
.dc-back{position:absolute;inset:0;border-radius:var(--R);transform:translateZ(-1.65em) translateY(.3em) rotateY(180deg);background:linear-gradient(160deg,#8fcbf7,#4f9fe0 40%,#2f74b4);box-shadow:inset 0 .16em .1em #fff8,inset 0 -.28em .2em #0004}
.dc-back:before{content:'';position:absolute;inset:1.15em;border-radius:1.15em;background:radial-gradient(circle at .9em .9em,#ffffff38 .3em,#0000 .34em) 0 0/1.8em 1.8em,#3a84c6;box-shadow:inset 0 .3em .6em #0005,0 0 0 .2em #fff1d6}
.dc-back:after{content:'';position:absolute;left:calc(50% - 6.5em);top:calc(50% - 6.5em);width:13em;height:13em;background:linear-gradient(#fffaf0,#fff1d6 60%,#e3c792);clip-path:polygon(50% 0,64% 32%,98% 36%,72% 59%,80% 94%,50% 76%,20% 94%,28% 59%,2% 36%,36% 32%)}
.dc-glow{position:absolute;inset:-5em;transform:translateZ(-1.8em);background:radial-gradient(closest-side,var(--l) 45%,#0000);opacity:0;transition:opacity .14s}.dc.sel .dc-glow{opacity:.7}.dc.star{z-index:4}.dc.star .dc-glow{opacity:1;inset:-9em;transform:translateZ(1em)}.dc.star .dc-back{box-shadow:inset 0 .16em .1em #fff8,inset 0 -.28em .2em #0004,0 0 0 .3em var(--l),0 0 2.4em .5em var(--l)}
.dc-clip{position:absolute;inset:0;border-radius:var(--R);overflow:hidden;pointer-events:none}.dc-shine{position:absolute;left:-60%;top:-30%;width:70%;height:160%;background:linear-gradient(90deg,#fff0,#ffffff12 25%,#ffffff5e 48%,#ffffff24 56%,#fff0);will-change:transform}
.sc-epic .dc-shine,.sc-weapon .dc-shine{background:linear-gradient(90deg,#fff0,#ffd98a2e 22%,#ffffff70 46%,#ffe9b84a 60%,#fff0)}
.dc-shine.rim{width:46%;background:linear-gradient(90deg,#fff0,#ffffffd9 44% 56%,#fff0)}.sc-epic .dc-shine.rim,.sc-weapon .dc-shine.rim{background:linear-gradient(90deg,#fff0,#ffe39a 30%,#fffdf2 46% 54%,#ffe39a 70%,#fff0)}
.dc-flash{position:absolute;inset:0;border-radius:var(--R);pointer-events:none;background:#fffbe9;opacity:0}
.dr-key{position:absolute;display:none;min-width:1.5em;height:1.5em;padding:0 .3em;box-sizing:border-box;border-radius:.45em;text-align:center;font-family:'Lilita One',Fredoka;color:#2e333d;background:linear-gradient(#fffaf0,#f3dfbb);box-shadow:inset 0 .1em 0 #fff,0 .16em 0 #a98553}.dr.keys .dr-key{display:block}.touch .dr .dr-key,:root[data-device=pad] .dr:not(.multi) .dr-key{display:none}
.dr.dr.pad .dr-key,.dr.dr.dr .dr-a{display:none}.dr.dr.pad .dc.sel .dr-a{display:block;border-radius:50%;padding:0;color:#fff;background:radial-gradient(circle at 38% 28%,#fff6,#0000 46%),var(--kc,#5fb548);box-shadow:inset 0 .08em 0 #fff8,0 .16em 0 #0005,0 .3em .5em #0006}
.dr.open.bare .dr-head{opacity:0;transform:translate(-50%,-110%)}.dr-gun{display:none;width:2.6em;height:2.6em;margin:-.6em -.1em -.6em -.3em;flex:none}.dr-gun.on{display:block}
.dr-say{position:absolute;left:5%;right:5%;display:none;justify-content:center;pointer-events:none}.dr-say>div{max-width:100%;padding:.42em 1em .5em;border-radius:.9em;text-align:center;font-weight:600;line-height:1.16;color:#4a505c;background:linear-gradient(#fffaf0,#fff1d6);box-shadow:inset 0 .1em 0 #fff,0 .18em 0 #cfa86c,0 .4em .6em #0b1f3a55;text-wrap:balance}.dr-say b{color:#2e333d}.dr-say b.good{color:#1d8a4d}.dr-say b.bad{color:#d8402f}.dr.strip.open .dr-say{display:flex}
.dr-time{display:none;min-width:1.5em;height:1.5em;padding:0 .3em;border-radius:.75em;box-sizing:border-box;text-align:center;font:1.1em/1.46em 'Lilita One',Fredoka;color:#2e333d;background:linear-gradient(#ffd778,#ffb52e)}.dr-time.on{display:block}
.dr-bit{position:absolute;left:0;top:0;opacity:0;pointer-events:none}.dr-ring{position:absolute;left:0;top:0;width:20em;height:20em;margin:-10em;border-radius:50%;border:1.6em solid #fff3d0;box-sizing:border-box;opacity:0;pointer-events:none}
.dr-cur{position:absolute;left:0;top:0;width:28px;height:28px;display:none;pointer-events:none;filter:drop-shadow(0 2px 1px #0008)}.dr.locked .dr-cur{display:block}
.dr .toypic{image-rendering:auto}`;
// ---------------------------------------------------------------- one dealer per person
let root,fake=false;
const STAR='polygon(50% 0,64% 32%,98% 36%,72% 59%,80% 94%,50% 76%,20% 94%,28% 59%,2% 36%,36% 32%)',SHAPES=[STAR,STAR,'inset(0 round 35%)','inset(22% 0 round 30%)','circle(50%)'];
const sp=(k,c,x)=>new Spring(k,c,x),deals=new Map(),hx=c=>'#'+(c??0xef4b3f).toString(16).padStart(6,'0'),many=()=>seats.length>1,f2=v=>v.toFixed(2);
// ---- how big can the words be? Measured with a canvas, so nothing in the page has to be laid out for it
const pen=document.createElement('canvas').getContext('2d'),wide=new Map();
/** Width of a text in em. */
const em=(t,f)=>{const k=f+t;let v=wide.get(k);if(v===undefined){pen.font=f==='n'?"100px 'Lilita One',Fredoka":'700 100px Fredoka';v=pen.measureText(t).width/100*1.04;if(document.fonts?.check?.("20px 'Lilita One'"))wide.set(k,v)}return v};
/** Lines a text needs in a column of w em. */
const rowsOf=(t,w,f)=>{let n=0;for(const part of t.split('\n')){let x=0;n++;for(const q of part.split(' ')){const e=em(q,f)*(f==='d'&&/^[+\-]?\d/.test(q)?1.18:1);if(x&&x+.26+e>w){n++;x=e}else x+=(x?.26:0)+e}}return n};
/** The narrowest column (em) in which a name stands on at most two lines. */
const twoLines=t=>{const q=t.split(' ');let best=em(t,'n');for(let i=1;i<q.length;i++)best=Math.min(best,Math.max(em(q.slice(0,i).join(' '),'n'),em(q.slice(i).join(' '),'n')));return best};
/** The words of a card as running text: the line breaks in the lists are made for narrow cards, only the ones before a number stay. Two thoughts get a comma. */
const flow=i=>i.desc.replace(/([^\n])\n(?![+\-])(\w+)/g,(m,p,q)=>p+(/[.,:;!?]/.test(p)||!i.weapon&&!/^(refuels|no)$/.test(q)||/^(and|from|with|that|then)$/.test(q)?' ':', ')+q);
/** A line that begins with a number: the number stands alone and big above the words, it is what decides. */
const LEAD=/^([+\-]?\d+(?:\.\d+)?(?:%|x)?)\s+(?=[a-z])/,split=(i,line)=>{const m=LEAD.exec(line);i.line=line;i.big=m?m[1]:'';i.rest=m?line.slice(m[0].length):line;return i};
const wordOf=t=>Math.max(...t.split(/\s/).map(q=>em(q,'d')*1.1)),rowsIn=(i,w)=>rowsOf(i.rest,w,'d')+(i.big?1.6:0)+(i.swap?rowsOf(i.swap,w,'d'):0);
function speak(i){const L=words(i.rest);if(i.big){const b=document.createElement('b');b.className='big '+(i.big[0]==='-'?'bad':'good');b.textContent=i.big.replace('-','\u2212');L.unshift(b)}if(i.swap)L.push(Object.assign(document.createElement('i'),{textContent:i.swap}));return L}
/** Sizes for one card shape: names and words as big as the longest in the hand allows, the picture gets the rest. All cards of a hand look alike. */
function fit(w,h,infos,min,H){const b=Math.max(5,Math.min(w,h*.6)*.036),pad=w*.04,iw=w-2*b-2*pad,two=Math.max(...infos.map(i=>twoLines(i.name))),long=Math.max(...infos.map(i=>em(i.name,'n'))),word=Math.max(...infos.map(i=>wordOf(i.rest))),T=clamp(Math.min(h*.026,w*.075),13,34);
 let N=Math.min(H*.1,h*.17,iw/two),L=iw/long>=N*.86?1:2;if(L===1)N=Math.min(N,iw/long);let D=Math.min(Math.max(min,clamp(22,H*.045,H*.057)),iw/word,iw*.185),n=0,wh=0;const goal=Math.min(iw*.94,h*.5),fair=Math.max(min,H*.032);
 for(let i=0;i<30;i++){n=Math.max(...infos.map(q=>rowsIn(q,iw/D)));wh=h-b*2.75-T*1.5-N*.96*L-n*D*1.14-D*.7;if(wh>=goal||D<=min||D<=fair&&wh>=h*.38)break;D=Math.max(min,D*.95);if(D<H*.036)N*=.98}
 wh=Math.min(wh,iw*1.75);// one short line may use the room the others need for three
 for(const i of infos){let d=Math.min(D*1.32,H*.07);const room=n*D*1.14+D*.35,own=wordOf(i.rest);while(d>D&&(own*d>iw||rowsIn(i,iw/d)*d*1.14+d*.35>room))d-=.5;i.D=Math.max(D,d);i.B=i.big?Math.min(i.D*1.9,iw/(em(i.big,'n')*1.08)):0}
 return{b,pad,N,L,D,T,wh,ok:wh>h*.26}}
/** Where the picture goes: the toy itself (not its square photo) fills the window, a little over the edge of the frame at the top and the sides, and stops above the tag. */
function pose(w,f,top,box,gun){let [x0,y0,x1,y1]=box,W=x1-x0,H=y1-y0,x=(x0+x1)/2-.5,y=(y0+y1)/2-.5;const o=f.b*.5,bw=w-2*f.b+2*o,at=Math.max(top,f.b*.95),bh=f.b+f.wh-f.T*1.05-at,rot=gun&&W/H>1.5&&bh>bw*.75?-.33:0,c=Math.cos(rot),n=Math.sin(rot);   // a long gun in a tall window stands up steeper
 if(rot)[W,H,x,y]=[W*c-H*n*.8,H*c-W*n*.9,x*c-y*n,x*n+y*c];const ps=Math.min(bw/W,bh/H,Math.min(bw,bh)*1.55);return{ps,rot,px:w/2-ps*(x+.5),py:at+bh/2-ps*(y+.5)}}
const onPad=s=>(s.device?.kind==='any'?G.input?.device||document.documentElement.dataset.device:s.device?.kind)==='pad';
/** Whose keyboard and mouse is it? Alone at the screen: yours. */
const desk=s=>!many()||s.device?.kind==='kb'||s.device?.kind==='any';
class Deal{
 constructor(s){this.seat=s;this.cards=[];this.open=false;this.sel=-1;this.age=0;this.picked=null;this.pt=0;this.left=99;this.W=this.H=1;this.ox=this.oy=0;this.mouse={x:0,y:0,on:false};this.last=[0,''];this.pads={};this.stick=0;this.shake=new Spring(420,17);this.slammed=false;this.bits=[];
  const dr=this.dr=el('dr');this.row=el('dr-row');this.head=el('dr-head');this.time=el('dr-time');this.ring=el('dr-ring');this.cur=el('dr-cur');this.say=el('dr-say',el(''));this.cur.innerHTML='<svg viewBox="0 0 40 40" width="100%" height="100%"><path d="M7 5 L33 18 L21 22.5 L16 35 Z" fill="#fffaf0" stroke="#2e333d" stroke-width="4" stroke-linejoin="round"/></svg>';
  this.oops=el('dr-oops');this.pic=el('dr-gun');this.sub=el('dr-sub','Pick one');this.head.append(this.pic,this.oops,this.sub,this.time);
  for(let i=0;i<24;i++){const b=el('dr-bit');b.style.clipPath=SHAPES[i%SHAPES.length];this.bits.push(b)}
  dr.append(el('dr-dim'),this.head,this.row,this.say,this.ring,...this.bits,this.cur)}
 get live(){return this.open&&!this.picked&&!G.paused}
 /** A press that was still a shot (or a jump) takes nothing: the cards have to lie, and whoever keeps on clicking has to pause for a moment first. The numbers are meant, they only wait for their card. */
 get ready(){return this.live&&this.age>this.calm&&(this.age>1.6||this.age-this.quiet>.3)}
 refuse(){this.quiet=this.age;const c=this.cards[this.sel];if(c?.landed){c.rz.kick(20);this.tick('hover',{rarity:c.info.rarity})}}
 tick(name,e){bus.emit('ui',{name,seat:this.seat,card:true,...e})}
 /** Tells the rest of the game whether this person is choosing: their buttons belong to the cards now. */
 hold(on){const s=this.seat;if(on||this.held)s.busy=!!on;this.held=on;s.el?.classList.toggle('drafting',on);const one=on&&!many();root.classList.toggle('drafting',one);G.draft=one?{hand:this.cards.map(c=>c.id)}:null}
 show(hand,time=12,o={}){this.hide();const ids=(hand||[]).map(h=>typeof h==='string'?h:h?.id).filter(Boolean),s=this.seat,dr=this.dr;if(!ids.length)return;const host=s.el||root;if(dr.parentNode!==host)host.append(dr);
  Object.assign(this,{open:true,age:0,sel:-1,picked:null,slammed:false,left:time,stick:0,quiet:0,o,why:this.by,said:'',onPad:null});this.by=null;this.mouse.on=false;this.pads={any:1};dr.className='dr on'+(G.settings?.quality==='low'?' low':'');const team=s.actor?.team??s.team;this.me=hex(hx(team),255,.22);
  const who=s.actor||G.me,own=who?.cards||[],gun=who?.gun,v=s.el&&!fake||many()?s.view:{w:1,h:1},px=Math.round(clamp(Math.sqrt(innerWidth*v.w*innerHeight*v.h/ids.length)*(devicePixelRatio||1)*.92,192,768)),low=G.settings?.quality==='low'||seats.length>2;
  this.cards=ids.map((id,i)=>{const face=cardEl(id,{px,count:own.filter(x=>x===id).length}),d=el('dc'),shine=el('dc-shine'),rim=el('dc-shine rim'),flash=el('dc-flash'),info=cardInfo(id);if(!info.weapon)info.desc=stats?.cardText?.(who,id)||info.desc;else if(gun&&gun!=='PewPistol'&&gun!==info.weapon&&WEAPONS[gun])info.swap='Swaps your '+WEAPONS[gun].name;split(info,flow(info));face.querySelector('.sc-desc').replaceChildren(...speak(info));for(const v of['--c','--l','--d','--dd'])d.style.setProperty(v,face.style.getPropertyValue(v));
   const edge=[.4,.8,1.2,1.6].map((z,j)=>{const e=el('dc-e'+(j<1?' l':''));e.style.transform=`translate3d(0,${z*.2}em,${-z}em)`;return e});
   d.append(el('dc-glow'),el('dc-back'),...edge.reverse(),face,face.querySelector('.sc-pic'));face.prepend(el('dc-clip',rim));face.insertBefore(el('dc-clip',shine),face.querySelector('.sc-plate'));const top=info.rarity==='epic'||info.tier>=2?2:info.rarity==='rare'||info.tier===1?1:0;
   if(top>1&&!low)for(let j=0;j<7;j++){const m=el('dc-mote');m.style.cssText=`--x:${6+j*13+rand(-3,3)}%;--z:${rand(.8,1.5).toFixed(2)}em;--t:${rand(2.6,4.4).toFixed(2)}s;--w8:${(-j*.7).toFixed(2)}s`;face.querySelector('.sc-win').append(m)}face.append(el('dr-key',String(i+1)),el('dr-key dr-a'),flash);this.row.append(d);
   return{id,i,d,face,shine,rim,flash,info,top,key:(info.weapon?'w:':'c:')+(info.weapon||id),dealt:false,landed:false,wait:0,x:sp(210,21),y:sp(210,20),z:sp(230,20),s:sp(330,20,1),rx:sp(170,15),ry:sp(150,17),rz:sp(190,15),ph:i*1.7}});
  // they land in order of worth, the best one last. An epic one or a strong gun takes its time: it hangs there with its back to you and its light comes first
  const rank=[...this.cards].sort((a,b)=>a.top-b.top||a.i-b.i),beat=Math.min(.065,.2/rank.length),best=rank.at(-1);rank.forEach((c,r)=>{c.wait=.03+r*beat;c.land=c.wait+.2});if(best.top>1&&rank.length>1){best.star=true;best.land+=.22;best.d.classList.add('star')}this.calm=Math.max(.7,best.land+.1);
  this.hold(true);this.layout();const {W,H}=this;for(const c of this.cards){c.x.x=W/2+(c.hx-W/2)*.15;c.y.x=H+c.h*.7;c.z.x=320;c.ry.x=-200;c.rz.x=(c.i%2?1:-1)*38;c.rx.x=40;c.d.style.visibility='hidden'}
  this.mouse.x=W/2;this.mouse.y=H*.94;void dr.offsetWidth;dr.classList.add('open');this.place()}
 hide(){if(!this.cards.length&&!this.open)return;this.open=false;this.hold(false);for(const c of this.cards)c.d.remove();this.cards=[];this.dr.className='dr';this.time.classList.remove('on')}
 /** The hand fills the view from edge to edge with one even gap. One row; only where a card would become a thin strip (5 cards in a narrow view, an upright phone) there are more. */
 layout(){const v=this.seat.el&&!fake||many()?this.seat.view:{x:0,y:0,w:1,h:1},W=this.W=innerWidth*v.w,H=this.H=innerHeight*v.h,multi=many(),n=this.cards.length,dr=this.dr;if(!n)return;this.ox=innerWidth*v.x;this.oy=innerHeight*v.y;
  dr.classList.toggle('multi',multi);dr.classList.toggle('keys',desk(this.seat));const g=Math.max(4,Math.min(W,H)*.011),small=this.brief=H<400,hf=small?13:clamp(Math.min(H*.034,W*.042),15,64);dr.style.fontSize=hf+'px';this.title(hf);
  let rows=1,best=9,strip=0;for(let r=1;r<=n;r++){const q=Math.abs(Math.log((H/r)/(W/Math.ceil(n/r))/1.6))+(r-1)*.5;if(q<best){best=q;rows=r}}
  const infos=this.cards.map(c=>c.info),per=Math.ceil(n/rows),min=Math.max(13,H*.024);let h=(H-g*(rows+1))/rows;if(!fit((W-g*(per+1))/per,h,infos,min,H).ok){strip=Math.max(40,H*.13);h=(H-strip-g*(rows+1))/rows}
  this.rows=rows;this.per=per;this.k=clamp(Math.max(W/n,h*.6)/300,.3,2.4);dr.classList.toggle('strip',!!strip);Object.assign(this.say.style,{bottom:g+'px',height:strip-g+'px',fontSize:min*1.15+'px',alignItems:'center'});
  for(let r=0;r<rows;r++){const row=this.cards.slice(r*per,r*per+per),m=row.length,w=(W-g*(m+1))/m,f=fit(w,h,strip?infos.map(i=>({...i,line:'',big:'',rest:'',swap:''})):infos,min,H),tab=r||small?0:Math.max(0,hf*2.05-g),e=Math.min(w,h*.7)/24;
   row.forEach((c,i)=>{const s=c.d.style,x=g+w/2+i*(w+g),p=pose(w,f,Math.abs(x-W/2)<w/2+hf*6?tab:0,pictureBox(c.key),c.info.weapon);c.w=w;c.h=h;s.width=w+'px';s.height=h+'px';s.fontSize=e+'px';for(const[k,v]of[['R',e*1.5],['b',f.b],['wh',f.wh],['pad',f.pad],['N',f.N],['D',(!strip&&c.info.D)||f.D],['B',(!strip&&c.info.B)||f.D],['T',f.T],['ps',p.ps],['px',p.px],['py',p.py],['ray',Math.hypot(w,f.wh)*1.02]])s.setProperty('--'+k,v.toFixed(1)+'px');s.setProperty('--L',f.L);s.setProperty('--rot',p.rot+'rad');
    c.d.classList.toggle('slim',w/f.T<14);c.d.classList.toggle('one',f.L===1);c.d.querySelector('.sc-tag').textContent=w/f.T<15?c.info.weapon?'Gun':c.info.label.split(' ')[0]:c.info.label;c.hx=x;c.hy=g+h/2+r*(h+g);c.x.target=c.hx;c.y.target=c.hy})}}
 /** Who got you stands on top of the cards, in their colour, with their gun beside it. As much of it as fits. */
 title(hf){const y=this.why,o=this.o,W=this.W*.94/hf,t=o.title||(!y?'OOPS!':y.self?'You got yourself':y.name+' got you'),w=em(t,'n')*1.4+1.7,sub=!this.brief&&w+4.6<W,gun=!!y?.gun&&!o.title&&w+(sub?4.6:0)+2.6<W,text=w<W||!y||y.self?t:y.name;
  this.sub.style.display=sub?'':'none';this.pic.classList.toggle('on',gun);if(this.said===text)return;this.said=text;this.pic.replaceChildren();if(gun)try{const c=weaponImage(y.gun,128);c.style.cssText='width:100%;height:100%;display:block';this.pic.append(c)}catch{}
  this.dr.style.setProperty('--me',o.title?o.color||'#ffc95a':y&&!y.self?hex(hx(y.team),255,.34):this.me);
  this.oops.replaceChildren(...[...text].map((c,i)=>{const s=document.createElement('span');s.textContent=c;s.style.cssText=`--a:${text==='OOPS!'?[-9,6,-5,8,12][i]:0}deg;animation-delay:${(i*.17/text.length).toFixed(3)}s`;return s}))}
 choose(i,quiet){if(i===this.sel||!this.open||this.picked)return;this.sel=i;this.dr.classList.toggle('some',i>=0);this.cards.forEach((c,j)=>{c.d.classList.toggle('sel',j===i);c.d.style.zIndex=j===i?5:''});if(i<0)return;const c=this.cards[i];this.say.firstChild.replaceChildren(...words(c.info.line.replace(/\n/g,', ')));c.s.kick(quiet?.2:.45);if(!quiet){c.rz.kick((i%2?1:-1)*14);this.tick('hover',{rarity:c.info.rarity})}}
 at(x,y){return this.cards.findIndex(c=>Math.abs(x-c.hx)<c.w*.51&&Math.abs(y-c.hy)<c.h*.51)}
 point(e,press){const m=this.mouse,lock=!!document.pointerLockElement&&!e.seat;
  if(lock){if(!press){if(!e.movementX&&!e.movementY)return false;m.x=clamp(m.x+e.movementX,0,this.W-8);m.y=clamp(m.y+e.movementY,0,this.H-8);m.on=true}else if(!m.on)return false}
  else{m.x=e.clientX-this.ox;m.y=e.clientY-this.oy;m.on=e.pointerType!=='touch'}
  return true}
 move(e){if(!this.live||!this.point(e))return;const i=this.at(this.mouse.x,this.mouse.y);if(this.age>.2&&(i>=0||!many()))this.choose(i)}
 down(e){if(!this.live||e.button>0)return;if(!this.ready)return this.refuse();if(!this.point(e,true))return;const i=this.at(this.mouse.x,this.mouse.y);if(i<0)return;this.choose(i);this.take(this.cards[i])}
 act(what){const t=performance.now(),{last,cards,sel}=this,n=cards.length;if(last[1]===what&&t-last[0]<70)return;this.last=[t,what];if(!this.live)return;this.mouse.on=false;   // the same press may arrive as a key and as a pad button
  if(what==='left')this.choose(sel<0?(n-1)/2|0:(sel+n-1)%n);else if(what==='right')this.choose(sel<0?n/2|0:(sel+1)%n);else if(what==='up'||what==='down'){if(this.rows>1){const c=cards[Math.max(0,sel)],o=cards.filter(q=>what==='up'?q.hy<c.hy-9:q.hy>c.hy+9).sort((a,b)=>Math.abs(a.hy-c.hy)-Math.abs(b.hy-c.hy)||Math.abs(a.hx-c.hx)-Math.abs(b.hx-c.hx))[0];if(o)this.choose(o.i)}}
  else if(what==='take'){if(!this.ready)this.refuse();else if(sel<0)this.choose((n-1)/2|0);else this.take(cards[sel])}}
 key(e){if(!this.live||e.repeat)return;const k=e.code,n=/^(Digit|Numpad)([1-9])$/.exec(k);if(n){const c=this.cards[n[2]-1];if(c?.landed&&this.age>.42){this.choose(c.i);this.take(c)}}
  else if(k==='KeyA'||k==='ArrowLeft')this.act('left');else if(k==='KeyD'||k==='ArrowRight')this.act('right');else if(k==='KeyW'||k==='ArrowUp')this.act('up');else if(k==='KeyS'||k==='ArrowDown')this.act('down');else if(k==='Space'||k==='Enter'||k==='NumpadEnter'||e.key==='Enter')this.act('take');else return;e.preventDefault()}
 /** This person's gamepad. Alone at the screen every pad counts. */
 pad(){const s=this.seat,o=this.pads,t=s.tap;let l=0,r=0,a=0,u=0,d=0;
  if(!many())for(const p of navigator.getGamepads?.()||[]){if(!p?.connected)continue;const x=p.axes[0]||0,b=i=>p.buttons[i]?.pressed;l|=x<-.55||b(14)||b(4);r|=x>.55||b(15)||b(5);a|=b(0);const y=p.axes[1]||0;u|=y<-.6||b(12);d|=y>.6||b(13)}
  else if(s.device?.kind!=='kb'){const x=s.ls?.x||0;const y=s.ls?.y||0;l=x<-.55;r=x>.55;u=y<-.6;d=y>.6;if(!o.any&&t){if(t.has('up'))this.act('up');if(t.has('down'))this.act('down');if(t.has('left')||t.has('lb'))this.act('left');if(t.has('right')||t.has('rb'))this.act('right');if(t.has('a'))this.act('take')}}
  this.pads={l,r,a,u,d};if(o.any)return;if(l&&!o.l)this.act('left');if(r&&!o.r)this.act('right');if(u&&!o.u)this.act('up');if(d&&!o.d)this.act('down');if(a&&!o.a)this.act('take')}
 /** Grab a card. auto = the clock ran out and the match already chose it for us. */
 take(c,auto){if(this.picked||!c)return;const {W,H}=this;this.choose(c.i,true);this.picked=c;this.pt=0;if(!auto&&this.left<.3){auto=true;this.give(c.id)}this.slammed=!!auto&&'auto';      /* chosen in the last blink: it counts now, or the clock would hand out another one before the card has landed */this.tick('grab',{rarity:c.info.rarity});this.dr.classList.remove('strip');
  c.x.k=c.y.k=420;c.x.c=c.y.c=30;c.x.target=W/2+(c.hx-W/2)*.35;c.y.target=H*.5;c.z.target=330;c.z.k=520;c.z.c=34;c.rx.target=-16;c.rz.target=-5;c.s.target=.8;
  for(const o of this.cards)if(o!==c){const s=Math.sign(o.hx-c.hx)||1;o.x.k=o.y.k=26;o.x.c=o.y.c=3;o.x.target=o.hx+s*W*.75;o.y.target=H*1.7;o.rz.k=20;o.rz.c=2;o.rz.target=s*110;o.y.kick(-H*1.1);o.x.kick(s*W*.35);o.ry.target=s*70}}
 slam(){const c=this.picked,auto=this.slammed==='auto',{ring}=this;this.slammed=true;c.z.k=900;c.z.c=30;c.z.target=40;c.z.v=-5200;c.rx.target=0;c.rx.kick(260);c.rz.target=0;c.rz.kick(-160);this.shake.kick(620*this.k);c.s.k=520;c.s.c=15;c.s.kick(-3.2);
  c.flash.animate([{opacity:.95},{opacity:0}],{duration:240,easing:'ease-out'});
  const x=c.x.target,y=c.y.target,col=c.top>1?['#ffcf5c',c.info.c,'#fff3d0','#ffb52e',hex(c.info.c,255,.5)]:[c.info.c,hex(c.info.c,255,.5),'#bfe3fb','#fffaf0','#ffb52e'];
  ring.style.fontSize=c.w/14+'px';ring.style.borderColor=hex(c.info.c,255,.6);ring.animate([{transform:`translate(${x}px,${y}px) scale(.5)`,opacity:.95},{transform:`translate(${x}px,${y}px) scale(2.6)`,opacity:0,borderWidth:'.1em'}],{duration:380,easing:'cubic-bezier(.1,.7,.3,1)'});
  this.bits.forEach((b,i,B)=>{if(many()&&i%2)return;const a=i/B.length*6.283+rand(-.1,.1),R=c.w*rand(.95,2),s=c.w*rand(.07,.17),bx=x+Math.cos(a)*c.w*.42-s/2,by=y+Math.sin(a)*c.h*.42-s/2,r=rand(-400,400);b.style.width=b.style.height=s+'px';b.style.background=col[i%5];
   b.animate([{transform:`translate(${bx}px,${by}px) scale(.4)`,opacity:1},{transform:`translate(${bx+Math.cos(a)*R*.8}px,${by+Math.sin(a)*R*.7}px) rotate(${r*.7}deg) scale(1.15)`,opacity:1,offset:.45,easing:'ease-in'},{transform:`translate(${bx+Math.cos(a)*R}px,${by+Math.sin(a)*R*.8+c.h*.4}px) rotate(${r}deg) scale(.2)`,opacity:0}],{duration:rand(480,700),easing:'cubic-bezier(.1,.8,.4,1)'})});
  const own=c.d.querySelector('.sc-own');if(own){own.textContent='\u00d7'+(+own.textContent.slice(1)+1);own.animate([{scale:'1.9'},{scale:'1'}],{duration:260,easing:'cubic-bezier(.3,1.8,.5,1)'})}
  this.tick('pick',{rarity:c.info.rarity,weapon:c.info.weapon});this.hold(false);this.dr.classList.remove('open');withPad(this.seat);if(!auto)this.give(c.id)}
 give(id){try{this.o.pick?this.o.pick(id):fake||match?.pickCard?.(this.seat.actor||G.me,id)}catch(e){console.error('pick',e)}}
 update(dt){if(!this.cards.length)return;this.age+=dt;const {age,cards,mouse,dr,W,H}=this;if(this.live)this.pad();if(!this.cards.length)return;const s=this.seat;this.left=this.o.left?.()??s.draft?.left??(!many()?G.match?.draft?.left:null)??this.left-dt;
  if(this.sel>=0&&!this.picked&&this.left<=.12){const c=cards[this.sel];this.take(c,true);this.give(c.id)}      // the clock takes the card in your hand (a little early, or the match would choose)
  const pad=onPad(s);if(pad!==this.onPad){this.onPad=pad;dr.classList.toggle('pad',pad);const k=G.input?.kind,t=k==='sony'?'\u2715':k==='nintendo'?'B':'A';for(const c of cards){const e=c.d.querySelector('.dr-a');e.textContent=t;e.style.setProperty('--kc',k==='sony'?'#5b86d6':'#5fb548')}}
  dr.classList.toggle('bare',(this.brief||dr.classList.contains('multi'))&&age>1.6&&this.left>5);
  if(this.sel<0&&age>.45&&!this.picked&&!mouse.on&&(many()||document.documentElement.dataset.device==='pad'))this.choose((cards.length-1)/2|0,true);      // with a gamepad one card is always in your hand
  const lock=!!document.pointerLockElement&&mouse.on&&!this.picked;if(lock!==dr.classList.contains('locked'))dr.classList.toggle('locked',lock);
  if(!this.picked){const q=Math.ceil(this.left),on=this.left<5&&this.left>0;this.time.classList.toggle('on',on);if(on&&this.time._s!==q){this.time._s=q;this.time.textContent=q;this.tick('tick')}}
  for(const c of cards){if(age<c.wait)continue;if(!c.dealt){c.dealt=true;c.d.style.visibility=''}
   if(!c.landed&&age>c.land){c.landed=true;c.d.classList.remove('star');c.s.kick(-2.2-c.top*.5);c.rx.kick(-120-c.top*30);if(c.top){c.flash.animate([{opacity:c.top>1?.45:.3},{opacity:0}],{duration:c.top>1?260:200,easing:'ease-out'});c.d.firstChild.animate([{opacity:1},{opacity:0}],{duration:c.top>1?900:450,easing:'ease-out'});if(c.top>1)this.shake.kick(150*this.k)}this.tick('deal',{i:c.i,rarity:c.info.rarity});for(const o of cards)if(o.landed&&o!==c){const d=Math.sign(o.i-c.i)/Math.abs(o.i-c.i);o.rz.kick(d*14);o.y.kick(-60*this.k/Math.abs(o.i-c.i))}}
   if(!this.picked){const s=c.i===this.sel,t=age*1.3+c.ph;let rx=1.4+Math.sin(t)*.7,ry=Math.cos(t*.8)*1.3;
    if(mouse.on){const nx=clamp((mouse.x-c.hx)/(c.w*.5),-3,3),ny=clamp((mouse.y-c.hy)/(c.h*.5),-3,3);if(s){ry=nx*6;rx=1-ny*3.5}else{ry+=nx*.6;rx-=ny*.4}}else if(s){ry=Math.sin(age*2.1)*4.5;rx=Math.cos(age*1.7)*2}
    c.ry.target=ry;c.rx.target=rx;c.rz.target=0;c.z.target=this.sel>=0&&!s?-46:0;c.s.target=s?1.006:1;c.y.target=c.hy+Math.sin(t*1.1)*c.h*.0015;c.x.target=c.hx;
    if(c.star&&!c.landed&&age<c.land-.17){c.ry.target=-180;c.rx.target=8;c.rz.target=Math.sin(age*46)*3.5;c.z.target=90;c.y.target=c.hy+c.h*.1;c.s.target=.94}}}
  if(this.picked){this.pt+=dt;const c=this.picked;if(this.pt>.12&&this.slammed!==true)this.slam();if(this.pt>.4&&!c.gone){c.gone=true;c.x.k=c.y.k=150;c.x.c=c.y.c=22;c.x.target=W*.5;c.y.target=H+c.h;c.z.k=120;c.z.target=-900;c.rx.target=50;c.s.target=.5;c.s.k=120;c.s.c=20}if(this.pt>.78){this.hide();return}}
  for(const c of cards)if(c.dealt){c.x.update(dt);c.y.update(dt);c.z.update(dt);c.s.update(dt);c.rx.update(dt);c.ry.update(dt);c.rz.update(dt)}
  this.shake.update(dt);this.place()}
 place(){const sy=this.shake.x*.6,k=this.k,P=(1400*k).toFixed(0);this.row.style.transform=Math.abs(sy)>.05?`translate3d(0,${sy.toFixed(1)}px,0)`:'';
  for(const c of this.cards){if(!c.dealt)continue;c.d.style.transform=`translate(${f2(c.x.x-c.w/2)}px,${f2(c.y.x-c.h/2)}px) perspective(${P}px) translateZ(${f2(c.z.x*k)}px) rotateZ(${f2(c.rz.x)}deg) rotateX(${f2(c.rx.x)}deg) rotateY(${f2(c.ry.x)}deg) scale(${f2(Math.max(.05,c.s.x))})`;
   const g=c.ry.x*9-c.rx.x*3;c.shine.style.transform=`translateX(${f2(130+g)}%) rotate(18deg)`;c.rim.style.transform=`translateX(${f2(150-g*2.6)}%) rotate(18deg)`}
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
 bus.on('ko',e=>{const s=e.v&&seatOf(e.v);if(!s)return;const w=e.def?.id;dealOf(s).by=e.a?{self:e.a===e.v,name:e.a.name,team:e.a.team,gun:WEAPONS[w]&&!e.fall&&(!e.melee||e.def.cls==='melee')?w:null}:null});
 bus.on('spawn',e=>{const d=deals.get(seatOf(e.a));if(!d)return;d.by=null;if(d.open&&!d.picked)d.hide()});for(const n of['menu','matchend','finalko','play'])bus.on(n,off);bus.on('leave',e=>deals.get(e.seat)?.hide());bus.on('seats',lay);
 const on=(n,f)=>addEventListener(n,f,{capture:true});on('mousemove',e=>whose(e)?.move(e));on('pointermove',e=>{if(e.seat)deals.get(e.seat)?.move(e)});on('pointerdown',e=>whose(e)?.down(e));on('keydown',e=>whose(e)?.key(e));on('resize',lay);
 Promise.all(["20px 'Lilita One'",'600 20px Fredoka','700 20px Fredoka'].map(f=>document.fonts.load(f))).then(()=>{wide.clear();lay()}).catch(()=>{});   // words are measured: the letters must be there first
 warmPictures((stats?.CARDS||[]).map(c=>c.id)).catch(()=>{})}
/** Deal a hand to one person (seat 0 if none is given): card ids or card objects. o = {title, color: the words on top · pick(id): who gets the choice instead of the match · left(): seconds left on your own clock}. Returns the dealer: .hide(), .take(card,true) = chosen elsewhere. */
export function show(hand,time=12,seat=seats[0],o={}){const d=dealOf(seat);d.show(hand,time,o);return d}
export function update(dt){if(G.paused&&!fake)return;dt=Math.min(dt,.05);for(const d of deals.values())if(d.cards.length)d.update(dt)}
/** Viewer only: state = "id,id,id" or empty; "n:id,id" deals to n people in split screen. '!' in front: do not run by itself (self.__draft.step). */
export async function preview(state){fake=true;const still=state[0]==='!';if(still)state=state.slice(1);const m=/^(\d):?(.*)/.exec(state),n=m?+m[1]:1;if(m)state=m[2];
 const box=document.createElement('div');box.id='seats';box.style.cssText='position:absolute;inset:0';root.prepend(box);for(let i=1;i<n;i++)join({kind:'pad',pad:-1});layViews(box);seats.forEach((s,i)=>s.actor={isMe:true,alive:false,team:s.team,name:'P'+(i+1),cards:['Vampire','Vampire']});G.me=seats[0].actor;
 const all=(stats?.CARDS||[]).map(c=>c.id),ids=state?state.split(','):n>1?null:['FastFeet','Vampire','Jetpack','PewPistol'];await new Promise(r=>setTimeout(r,2500));seats.forEach((s,i)=>show(ids||[0,1,2].map(k=>all[(i*7+k*11)%all.length]),12,s));
 let t=performance.now();const D=i=>dealOf(seats[i||0]);self.__draft={D,seats,choose:(i,p)=>D(p).choose(i),take:(i,p)=>D(p).take(D(p).cards[i]),show,cardEl,bus,G,step:s=>{for(let i=0;i<s*60;i++)update(1/60)},mouse:(x,y)=>{const d=D();Object.assign(d.mouse,{x,y,on:true});d.choose(d.at(x,y))}};
 if(still)return;const loop=n=>{requestAnimationFrame(loop);const d=(n-t)/1000;t=n;update(Math.max(.001,d))};requestAnimationFrame(loop)}
