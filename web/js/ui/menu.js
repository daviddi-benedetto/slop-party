// Main menu: one narrow quiet column (logo, Play, Customize, the match, Settings), everything else is sky and characters (stage.js).
// While the Mode row is selected, one line about it lies over the map picture. A small P1..P6 tag hangs at each person (back row: over the head): A on your own tag opens the wardrobe (customize.js) for you alone, X deals a random look.
// The map is picked on its own picture. Text sizes are the --t of style.css; a window that is low for its letters gets the class `low` (two columns).
// The match rows and Play listen to player 1 only. Emits `play` {mode,map,bots,difficulty,target,char,team,look}. Built once, nothing is measured per frame.
import {h,button,stepper,focusable,panel,icon,focusScope,onTop,setDevice,device,hex,replay} from './kit.js';
import {bus,save,load} from '../util.js';import {G} from '../game/state.js';import {seats,COLORS,MAX} from '../game/seats.js';import {MODES,modeOf,targetWord,targetFor} from '../game/modes.js';
import * as stage from './stage.js';import * as wardrobe from './customize.js';
// [id, name, rivals that fill it in Rounds until you pick a number yourself]
const MAPS=[['Castle','Castle'],['NeonYard','Neon Yard'],['FrostLine','Frost Line'],['Suburb','Suburb',7],['Stadium','Toybox Stadium'],['SlopPalace','Slop Palace']],own=new Set(MODES.flatMap(m=>m.maps||[])),mapList=m=>[...(m.maps||[]),...MAPS.map(x=>x[0]).filter(id=>!own.has(id))].map(id=>({value:id,label:MAPS.find(x=>x[0]===id)[1]})),LEVELS=[['easy','Easy'],['normal','Normal'],['hard','Hard'],['brutal','Brutal']],CHARS=wardrobe.WHO;

// ---- what was chosen last time. Bots and kills to win are remembered per mode: ten kills in Rounds must not follow you into the Playground.
// In Rounds both follow by themselves (rivals the size of the map, kills the number of rivals) until you pick a number: `my` says which ones you picked. What version 1.4 saved without being asked (5 rivals, 10 kills) does not count as picked
const old=load('menu',{})||{},o={mode:'rounds',map:'Castle',difficulty:'normal',per:{}},among=(l,v,d)=>l.includes(v)?v:d;
o.mode=among(MODES.map(m=>m.id),old.mode,o.mode);o.map=among(MAPS.map(m=>m[0]),old.map,o.map);o.difficulty=among(LEVELS.map(l=>l[0]),old.difficulty,o.difficulty);
for(const m of MODES){const p=old.per?.[m.id]||(old.per?{}:m.id==='rounds'?old:{});o.per[m.id]={bots:p.bots>=m.bots[0]&&p.bots<=m.bots[1]?p.bots|0:m.botsDefault,target:m.target?among(m.target,p.target,m.targetDefault):0,map:p.map||m.mapDefault||'',my:p.my||{bots:p.bots!=null&&p.bots!==m.botsDefault,target:p.target!=null&&p.target!==10}}}
const keep=()=>save('menu',o);
let el,cz=null,scope=null,busy=false,ui={},tags=[],calm=new Map(),back=null,sheet=null,W=1280,H=720,rem=12;                     // calm: seconds a person's buttons rest after joining or closing a panel, so one press never does two things

// ---- people ----------------------------------------------------------------------------------------------------------------
const nameOf=s=>s.name||s.look?.name||G.chars?.[s.char]?.name||s.char||'';
/** Everybody gets a character and a colour of their own; the wardrobe remembers them per place on the sofa. The choice made in version 1.2 moves over once. */
function seatUp(s){if(s===seats[0]&&!s.char&&old.char&&!load('who',null)){s.char=old.char;if(old.team)s.team=old.team}wardrobe.recall(s);
 if(seats.some(t=>t!==s&&t.team===s.team))s.team=COLORS.find(c=>!seats.some(t=>t!==s&&t.team===c))??s.team}
/** Tell the island who stands there; it rebuilds only what changed. */
function people(how='',whom=null){if(!el)return;stage.setPeople(seats,how,whom);label()}
/** Somebody presses X: a new face, their colour stays. */
function surprise(s){if(s.busy||cz.isOpen(s))return;wardrobe.shuffle(s);people('random',s);stage.react('random',s);const t=tags[s.i];if(t)replay(t,'pop')}
/** Open the wardrobe for one person. */
function customize(s=seats[0],from=ui.cz){if(busy)return;if(s===seats[0])back=from;cz.open(s);sync()}
const dressing=()=>seats.length===1&&!!cz?.isOpen(seats[0]);

// ---- the tags below the characters -------------------------------------------------------------------------------------------
const light=c=>(c>>16&255)*.3+(c>>8&255)*.59+(c&255)*.11>165;
function tagFor(s){return tags[s.i]||=(()=>{const n=h('b'),t=focusable(h('button.mn-tag',{type:'button'},h('i','P'+(s.i+1)),n),{click:e=>customize(s,t)});t._seat=s;t.n=n;t.x=t.y=-1;ui.tags.append(t);return t})()}
function label(){ui.tags.classList.toggle('many',seats.length>3);for(const t of tags)if(t)t.hidden=!seats.includes(t._seat)||!!cz?.isOpen(t._seat);for(const s of seats){const t=tagFor(s),n=nameOf(s);if(t.n.textContent!==n)t.n.textContent=n;t.style.setProperty('--c',hex(s.team));t.style.setProperty('--t',light(s.team)?'#2e333d':'#fff');t.setAttribute('aria-label',`Player ${s.i+1}, ${n}: customize`)}}
/** Follow the camera: the island says where each pedestal is on the screen; only a tag that moved is touched. */
function hang(){const n=seats.length;for(let k=0;k<n;k++){const s=seats[k],t=tags[s.i];if(!t)continue;const up=n>5&&k>3,p=stage.spot(s,up?'head':''),x=p.on?Math.round(p.x*W):-999,y=Math.round(up?Math.max(p.y*H-rem*1.5,rem*1.8):Math.min(p.y*H+rem*.3,H*.95));if(up!==t.up){t.up=up;t.classList.toggle('up',up)}if(x!==t.x||y!==t.y){t.x=x;t.y=y;t.style.transform=`translate(${x}px,${y}px) translate(-50%,-50%)`}}}

// ---- 'Press A to join' ---------------------------------------------------------------------------------------------------------
const cap=(t,c)=>h('kbd.sp-key.sp-key--pad'+(c?'.sp-key--round':''),{style:c?{'--kc':c}:{}},h('span',t));
/** Says exactly what works: a pad in use starts the match with A, so only another one can join with it; next to a keyboard a single pad joins with Menu. */
function joinHint(){const n=seats.length,k=G.input?.kind,A=()=>cap(k==='sony'?'✕':k==='nintendo'?'B':'A',k==='sony'?'#5b86d6':'#5fb548'),pads=[...navigator.getGamepads?.()||[]].filter(p=>p?.connected&&p.buttons.length>9).length,taken=seats.filter(s=>s.device.kind==='pad').length;
 ui.join.hidden=n>=MAX||dressing()||G.input?.device==='touch';const free=n>1?pads>taken:pads>1;
 ui.join.replaceChildren(...free||n>1?['Press',A(),'to join']:pads===1&&device()==='kb'?['Press',cap(k==='sony'?'OPTIONS':'MENU'),'to join']:pads===1?['Second gamepad: press',A(),'to join']:['Gamepad: press any button'])}

// ---- the match rows ------------------------------------------------------------------------------------------------------------
const botList=m=>{const lo=seats.length>1?0:m.bots[0],hi=Math.min(m.bots[1],8-seats.length);return Array.from({length:Math.max(1,hi-lo+1)},(_,i)=>i+lo)};
const killList=m=>(m.target||[]).map(v=>v?{value:v,label:targetWord(v)}:{value:0,label:'',icon:'infinity'});
/** Numbers and limits that follow from the mode and from how many people are here. */
const auto=()=>targetFor(ui.bots.value+seats.length-1);
function rows(tell){const m=modeOf(o.mode),p=o.per[m.id],maps=mapList(m),was=o.map;o.map=[p.map,o.map,maps[0].value].find(id=>maps.some(x=>x.value===id));ui.map.setOptions(maps,o.map);if(was!==o.map)picture();const b=botList(m),want=m.follow&&!p.my.bots?MAPS.find(x=>x[0]===o.map)[2]||m.botsDefault:p.bots,k=ui.kills.value;ui.bots.setOptions(b,Math.max(b[0],Math.min(b[b.length-1],want)));ui.kills.hidden=!m.target;if(m.target){ui.kills.setOptions(killList(m),m.follow&&!p.my.target?auto():p.target);if(tell&&k!==ui.kills.value)replay(ui.kills.querySelector('.sp-step-val'),'sp-nudge-r')}const none=!ui.bots.value&&m.id!=='zombies';ui.diff.setAttribute('aria-disabled',none);ui.line.textContent=m.line}
function picture(){for(const id in ui.pics)ui.pics[id].classList.toggle('on',id===o.map)}
/** Everything that depends on who is here and which screen is open. */
function sync(){if(!el)return;const d=dressing();el.classList.toggle('dress',d);rows();label();joinHint();layout()}
/** The column takes the left quarter; the characters stand in the middle of what is left. */
function layout(){W=innerWidth;H=innerHeight;rem=parseFloat(getComputedStyle(document.documentElement).fontSize)||12;const on=dressing(),low=W>=H&&H/rem<51;el.classList.toggle('low',low);
 if(W/H<1)stage.frameStage(.5,on?.2:.27,on?5.2:6.3);else if(low)stage.frameStage(on?.775:Math.min(.83,(41*rem/W+1)/2),on?.45:.42,on?3:3.75);else{const c=ui.col?.offsetWidth?(ui.col.offsetLeft+ui.col.offsetWidth)/W:0;stage.frameStage(on?.635:Math.min(.75,Math.max(.645,(c+1)/2)),.43,on?3:3.5)}
 if(sheet&&!on&&W>=H){const r=(sheet.offsetLeft+sheet.offsetWidth)/W;if(r<.76)stage.frameStage((r+1)/2+.005,.43,3.6)}}   // 4:3: nobody stands behind the column

const CSS=`.mn{position:absolute;inset:0;pointer-events:none;overflow:hidden}.mn>*{pointer-events:auto}
.mn-stage{position:absolute;inset:0;cursor:grab;touch-action:none}.mn-stage:active{cursor:grabbing}
.mn-col{position:absolute;left:var(--mx);top:var(--my);bottom:var(--my);width:calc(22rem + 6rem*var(--text));display:flex;flex-direction:column;justify-content:center;gap:.62rem;pointer-events:none!important}.mn-col>*{pointer-events:auto;flex:none}
.mn-col>.mn-logo{flex:0 1 13rem;min-height:5rem;aspect-ratio:1.53;align-self:flex-start;margin:0 0 .5rem -.3rem;display:flex;align-items:center}.mn-logo>*{display:block;max-width:100%}
.mn-plain{margin:0;font:400 var(--t6)/.86 var(--num);color:var(--cream);text-shadow:var(--edge)}.mn-plain b{display:block;font-weight:400;color:#ff7468;margin-left:.35em}
.mn .mn-play{--d:.42rem}.mn-play .sp-cap{font-size:var(--t5)!important;min-height:4.7rem!important;padding-block:.2rem!important;letter-spacing:.05em!important;gap:.4em!important;color:#3a2405}.mn-play .sp-cap>.sp-ico{font-size:.84em!important}.mn-play .sp-btn-text{margin-right:-.05em}
.mn .mn-soft{--d:.28rem;border-radius:.9rem}.mn-soft .sp-cap{min-height:3.25rem;font-size:var(--t3)!important;padding:.2rem .9rem}
.mn .mn-set{padding:.6rem .6rem .9rem;border-radius:1.1rem;background:var(--cream);box-shadow:inset 0 .1rem 0 #fff,0 .28rem 0 var(--cream-side),0 .36rem 0 rgba(22,40,66,.22),0 .9rem 1.6rem rgba(22,48,84,.24)}.mn-set::before{display:none}.mn-set .sp-panel-body{gap:.34rem;height:23.4rem}
.mn-set .sp-row{min-height:max(3.35rem,calc(1.28*var(--t3) + 1.1rem));padding:0 .1rem 0 .9rem;gap:.4rem;border-radius:.75rem;background:#fbe9c6;box-shadow:inset 0 0 0 .06rem rgba(170,120,40,.16);transition:background .1s,opacity .15s}.mn-set .sp-row:hover{background:#ffefcf}
.mn-set .sp-row-label{font-size:var(--t3);font-weight:600;color:#4d4536}.mn-set .sp-stepper .sp-row-ctl{width:calc(12.6rem + 2.8rem*var(--text));flex:none;gap:0}.mn-set .sp-step-val{font-size:var(--t3);line-height:1.05;min-height:1.05em}.mn-set .sp-step-mid{position:relative;align-self:stretch;justify-content:center;gap:.24rem;overflow:visible}.mn-set .sp-step-mid::before{display:none}
.mn-set .sp-stepper .sp-row-ctl{align-self:stretch;align-items:center}.mn-set .sp-step-btn{width:2.6rem;height:100%;margin:0;border-radius:.6rem;font-size:1.02rem;color:#8a6a34;background:none;box-shadow:none}.mn-set .sp-step-btn:hover{color:var(--ink);background:none}.mn-set .sp-step-btn:active,.mn-set .sp-step-btn.is-press{transform:scale(1.35);background:none;box-shadow:none;color:var(--ink)}
.mn-set .sp-pips{position:absolute;bottom:.4rem;height:.24rem;gap:.22rem}.mn-set .sp-pips i{width:.42rem;height:.24rem}.mn-set .sp-pips i.on{width:1rem;background:var(--amber-side)}
.mn-set .sp-row[aria-disabled=true]{opacity:.5}.mn-set .sp-row[aria-disabled=true] .sp-step-btn,.mn-set .sp-row[aria-disabled=true] .sp-pips{visibility:hidden}
.mn-set .sp-row.mn-map{flex:1 1 0;min-height:0;padding:0;background:#9cc9ec!important;box-shadow:0 0 0 .1rem #fffaf0}.mn-map>.sp-row-label{position:absolute;opacity:0;pointer-events:none}
.mn-strip{position:absolute;inset:0;border-radius:inherit;overflow:hidden;pointer-events:none}.mn-strip img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 45%;opacity:0;transform:scale(1.1);transition:opacity .18s,transform .9s var(--out)}.mn-strip img.on{opacity:1;transform:none}
.mn-strip::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(18,34,60,.42),transparent 17% 83%,rgba(18,34,60,.42)),linear-gradient(transparent 48%,rgba(18,34,60,.62))}
.mn .mn-line{position:absolute;z-index:1;inset:0 0 auto;margin:0;padding:.5rem .8rem 1.3rem;font-size:var(--t1);line-height:1.15;font-weight:600;text-align:center;text-wrap:balance;color:var(--cream-hi);background:linear-gradient(rgba(18,34,60,.82) 45%,transparent);opacity:0;transform:translateY(-.5rem);transition:opacity .16s,transform .2s var(--out)}.mn-set:has(.mn-mode:is(:hover,:focus)) .mn-line{opacity:1;transform:none}
.mn-set .mn-map.sp-stepper .sp-row-ctl{position:absolute;inset:0;width:auto;align-items:stretch}.mn-set .mn-map .sp-step-btn{width:3.6rem;height:auto;font-size:1.35rem}.mn-set .mn-map .sp-step-btn,.mn-set .mn-map .sp-step-btn:hover{color:#fffaf0}.mn-map .sp-step-btn .sp-ico{filter:drop-shadow(0 .1rem .1rem rgba(16,28,50,.75));transition:transform .14s var(--pop)}.mn-map .sp-step-btn:hover .sp-ico{transform:scale(1.2)}
.mn-set .mn-map .sp-step-mid{justify-content:flex-end;padding-bottom:1.05rem}.mn-set .mn-map .sp-pips{bottom:.55rem}.mn-set .mn-map .sp-step-val{font-size:var(--t4);color:var(--cream-hi);text-shadow:var(--edge)}.mn-map .sp-pips i{background:rgba(255,250,240,.72)}.mn-set .mn-map .sp-pips i.on{background:var(--amber)}[data-nav=keys] .mn-set .mn-map:focus .sp-step-btn{color:var(--amber)}
.mn-two{display:flex;gap:.6rem}.mn-two>*{flex:1}
[data-nav=keys] .mn .sp-row:focus::after{inset:-.22rem;border-radius:.98rem}[data-nav=keys] .mn .mn-play:focus::after{border-radius:1.75rem;inset:-.34rem}[data-nav=keys] .mn .mn-soft:focus::after{border-radius:1.2rem;inset:-.32rem}[data-nav=keys] .mn .mn-tag:focus::after{border-radius:1.05rem;inset:-.34rem}
[data-nav=keys] .mn-set .sp-row:focus{background:var(--amber)}[data-nav=keys] .mn-set .sp-row:focus .sp-row-label,[data-nav=keys] .mn-set .sp-row:not(.mn-map):focus .sp-step-btn{color:#3a2405}[data-nav=keys] .mn-set .sp-row:not(.mn-map):focus .sp-pips i{background:rgba(90,50,0,.3)}[data-nav=keys] .mn-set .sp-row:not(.mn-map):focus .sp-pips i.on{background:#5a3200}
.mn-tags{position:absolute;inset:0;pointer-events:none!important;transition:opacity .15s}
.mn .mn-tag{position:absolute;left:0;top:0;display:flex;align-items:center;gap:.55rem;min-height:2.5rem;padding:0 .85rem 0 .28rem!important;border-radius:.75rem;background:var(--cream)!important;box-shadow:inset 0 .08rem 0 #fff,0 .22rem 0 var(--cream-side),0 .5rem .8rem rgba(22,48,84,.25);font:600 var(--t2)/1.2 var(--font)!important;white-space:nowrap;pointer-events:auto;will-change:transform}
.mn-tag i{display:grid;place-items:center;height:1.45em;min-width:2.6rem;padding:0 .45rem;border-radius:.52rem;background:var(--c);color:var(--t);font:400 var(--t2)/1 var(--num)}.mn-tag b{font-weight:600;max-width:11rem;overflow:hidden;text-overflow:ellipsis}.mn-tags.many b{max-width:8rem}.mn-tags.many .up b{max-width:11rem}.mn-tag:hover{filter:brightness(1.05)}.mn-tag.pop i{animation:mn-pop .3s var(--pop)}@keyframes mn-pop{35%{scale:1.3}}
.mn-join{position:absolute;right:var(--mx);bottom:var(--my);display:flex;align-items:center;gap:.55rem;min-height:2.9rem;padding:.2rem 1.1rem;border-radius:.85rem;background:var(--cream);box-shadow:inset 0 .08rem 0 #fff,0 .24rem 0 var(--cream-side),0 .5rem .8rem rgba(22,48,84,.22);font-weight:600;font-size:var(--t2);white-space:nowrap;pointer-events:none!important}.mn-join .sp-key{margin:0 0 .1em;font-size:.92em}
.mn-col{transition:opacity .16s}.mn.aside .mn-col{opacity:0}
.mn.dress .mn-col,.mn.dress .mn-tags,.mn.dress .mn-join{display:none!important}
.mn.go .mn-col{animation:mn-gl .3s ease-in forwards}.mn.go .mn-tags,.mn.go .mn-join{opacity:0}@keyframes mn-gl{25%{transform:translateX(.5rem)}to{transform:translateX(-36rem)}}
.mn.come .mn-col{animation:mn-in .36s var(--out)}@keyframes mn-in{from{transform:translateX(-3rem);opacity:0}}
.mn.low .mn-col{width:40rem;gap:.55rem;display:grid;grid-template-columns:1fr 1fr;align-content:center}.mn.low .mn-logo{height:8rem;min-height:0;margin:0;grid-row:1/3;align-self:center;justify-self:center}.mn.low .mn-play .sp-cap{min-height:3.7rem!important;font-size:var(--t4)!important}.mn.low .mn-soft .sp-cap{min-height:2.8rem}
.mn.low .mn-set,.mn.low .mn-two{grid-column:1/3}.mn.low .mn-set .sp-panel-body{height:auto;display:grid;grid-template-columns:1fr 1fr}.mn.low .mn-set .sp-row{min-height:3rem}.mn.low .mn-set .sp-step-btn{width:2.4rem}.mn.low .mn-set .sp-row-label{font-size:var(--t2)}.mn.low .mn-set .sp-stepper .sp-row-ctl{width:10.4rem}.mn.low .mn-set .sp-row:first-child .sp-row-ctl{width:13rem}.mn.low .mn-set .sp-row:first-child:has(+[hidden]){grid-column:1/3}
.mn.low .mn-set .sp-row.mn-map{grid-column:1;grid-row:2/4}.mn.low .mn-set .mn-map.sp-stepper .sp-row-ctl{width:auto}.mn.low .mn-set .mn-map .sp-step-btn{width:3rem;height:auto}.mn.low .mn-set .mn-map .sp-step-val{font-size:var(--t3)}
@media (max-aspect-ratio:1/1){.mn-col{left:50%;translate:-50% 0;width:min(calc(22rem + 6rem*var(--text)),94vw);justify-content:flex-end}.mn-col>.mn-logo{align-self:center;margin-bottom:auto}.mn-join{bottom:auto;top:.6rem}}
@media (prefers-reduced-motion:reduce){.mn *{animation:none!important}}`;

const openSettings=t=>import('./settings.js').then(m=>m.openSettings(t)).catch(e=>console.warn('settings',e.message));
function go(){if(busy)return;busy=true;keep();const s=seats[0],m=modeOf(o.mode);for(const t of seats)cz.close(t);el.classList.remove('come');el.classList.add('go');stage.cheer();
 setTimeout(()=>{busy=false;bus.emit('play',{mode:o.mode,map:o.map,difficulty:o.difficulty,bots:ui.bots.value,target:m.target?ui.kills.value:0,char:s.char,team:s.team,name:nameOf(s),look:s.char==='Person'?s.look:undefined})},300)}
/** The mark is @wordmark's; if it cannot load, the name in plain letters stands in. */
async function mark(){const box=h('div.mn-logo',{'aria-label':'Slop Party',role:'img'});try{const m=await import('./logo.js');box.append(m.logo({w:'100%'}))}catch(e){box.append(h('h1.mn-plain','SLOP',h('b','PARTY')))}return box}

export async function init(root){const [logo]=await Promise.all([mark(),document.fonts?.load('20px "Lilita One"','PLAY').catch(()=>{})]);document.head.append(h('style',CSS));
 const catcher=h('div.mn-stage'),set=(k,f)=>v=>{o[k]=v;keep();f?.()},per=k=>v=>{const p=o.per[o.mode];p[k]=v;p.my[k]=k==='bots'||v!==auto();keep();if(k==='bots')rows(true)};stage.bindStage(catcher,r=>wardrobe.voice?(wardrobe.voice(r),true):false);   // back on the number that fits = it follows the rivals again
 ui.mode=stepper({label:'Mode',options:MODES.map(m=>({value:m.id,label:m.name})),value:o.mode,onChange:set('mode',()=>rows())});ui.kills=stepper({label:'Kills to win',options:[0],onChange:per('target')});
 ui.map=stepper({label:'Map',options:MAPS.map(([value,label])=>({value,label})),value:o.map,onChange:v=>{for(const id in o.per)if(!modeOf(id).mapDefault||id===o.mode)o.per[id].map=v;o.map=v;keep();picture();rows(true)}});ui.bots=stepper({label:'Bots',options:[0],onChange:per('bots')});ui.diff=stepper({label:'Difficulty',options:LEVELS.map(([value,label])=>({value,label})),value:o.difficulty,onChange:set('difficulty')});
 ui.pics=Object.fromEntries(MAPS.map(([id])=>[id,h('img',{src:new URL(`./mapshots/${id}.jpg`,import.meta.url).href,alt:'',decoding:'async',draggable:false})]));const strip=h('div.mn-strip',{'aria-hidden':'true'},Object.values(ui.pics),ui.line=h('p.mn-line'));ui.mode.classList.add('mn-mode');ui.map.classList.add('mn-map');ui.map.prepend(strip);ui.map.setAttribute('aria-label','Map');
 ui.play=button({label:'PLAY',icon:'play',kind:'primary',size:'lg',class:'mn-play',onClick:go});ui.cz=button({label:'Customize',class:'mn-soft mn-cz',onClick:()=>customize()});
 const gear=button({label:'Settings',class:'mn-soft',onClick:()=>openSettings()}),quit=self.desktop?.quit&&button({label:'Quit',class:'mn-soft',sfx:'back',onClick(){if(sure){self.desktop.quit();return}quit.set({label:'Really quit?'});replay(quit,'sp-no');sure=setTimeout(()=>{sure=0;quit.set({label:'Quit'})},2600)}});let sure=0;
 ui.tags=h('div.mn-tags');ui.join=h('div.mn-join',{hidden:true});
 cz=wardrobe.create({stage,change:(s,how)=>people(how,s),
  close(s){calm.set(s,.25);sync();people();if(s===seats[0]&&scope)(back?.isConnected&&!back.hidden?back:ui.cz).focus({preventScroll:true})}});
 el=h('div.mn',{hidden:true},catcher,ui.tags,ui.col=h('div.mn-col',logo,ui.play,ui.cz,panel({class:'mn-set',screws:false},ui.mode,ui.kills,ui.map,ui.bots,ui.diff),h('div.mn-two',gear,quit)),ui.join,cz.el);root.append(el);
 for(const s of seats)seatUp(s);picture();sync();people();
 bus.on('join',({seat})=>{seatUp(seat);calm.set(seat,.4);if(el.hidden)return;sync();people('join')});bus.on('leave',({seat})=>{if(el.hidden)return;sync();people('leave')});
 bus.on('device',e=>{save('lastDevice',e.device==='pad'?'pad':'');if(!el.hidden)joinHint()});for(const n of['gamepadconnected','gamepaddisconnected'])addEventListener(n,()=>el.hidden||joinHint());addEventListener('resize',()=>el.hidden||layout());bus.on('play',hide);bus.on('sheet',e=>{sheet=e.el;el.classList.toggle('aside',!!sheet);if(!el.hidden)layout()});   // settings are open: the column makes room, the toys step out from behind the panel
 if(load('lastDevice','')==='pad')setDevice('pad','keys')}                                       // on the sofa the ring around Play is there from the first picture

export function show(){if(!el)return;busy=false;el.hidden=false;el.classList.remove('go');for(const s of seats)seatUp(s);sync();people();hang();replay(el,'come');
 scope?.release();scope=focusScope(el,{first:ui.play,only:()=>seats[0],back(){ui.play.focus({preventScroll:true})},key(e){if(dressing())return false;const c=e.code,d=c==='KeyQ'?-1:c==='KeyE'?1:0;if(/^(KeyX|Minus|KeyR)$/.test(c)){if(!e.repeat)surprise(seats[0]);return true}
  if(cz.isOpen(seats[0]))return false;if(d){ui.map._adjust(d,e.repeat);return true}                                    // the shoulders leaf through the maps from anywhere
  if(c==='Slash'&&e.pad){hello([seats[0]]);return true}return false}})}
export function hide(){if(!el)return;G.home=false;for(const s of seats)cz.close(s);scope?.release();scope=null;el.hidden=true}
export function update(dt){if(!el||el.hidden)return;cz.update(dt);hang();G.home=onTop(scope)&&!dressing();                       // input.js: only the bare menu lets guests leave with B and a single pad split off with Menu
 if(G.home&&!busy)for(const s of seats){if(s.busy||cz.isOpen(s))continue;const t=s.tap,d=t.has('lt')?-9:t.has('rt')?9:0;if(d){stage.turnToy(d,s);bus.emit('ui',{name:'tick'})}if(t.has('view'))hello(seats);if(t.has('y')&&s!==seats[0])hello([s])}
 for(let k=0;k<seats.length;k++){const s=seats[k],c=calm.get(s)||0;if(c>0){calm.set(s,c-dt);continue}if(!k||s.busy||s.auto||busy)continue;                      // player 1 works through the focus ring, the others with their own pad
  if(s.tap.has('a'))customize(s);else if(s.tap.has('x'))surprise(s)}}
/** Y: your toy waves. View: everybody does. */
function hello(L){for(const s of L)stage.wave(s);bus.emit('ui',{name:'boop'})}
/** view.html?kind=ui&file=menu&state=zombies,NeonYard : drives the stage by itself; with `flat` only the page over a painted sky, quick to load. */
export async function preview(state=''){const c=G.renderer.domElement;c.style.cssText='position:fixed;inset:0;width:100%;height:100%';document.body.prepend(c);G.chars={};G.maps={};for(const s of state.split(',')){if(MODES.some(m=>m.id===s)){o.mode=s;ui.mode.set(s)}if(ui.pics[s]){o.map=s;ui.map.set(s);picture()}if(CHARS.includes(s)){seats[0].char=s;wardrobe.recall(seats[0])}}
 const id=seats[0].char;await import(`../characters/${id}.js`).then(m=>G.chars[id]=m.default).catch(e=>console.warn(id,e.message));self.__mn={update,seats,o,ui,cz,bus,G};show();if(/flat/.test(state)){c.style.visibility='hidden';document.body.style.background='linear-gradient(#4f9fe0,#bfe3fb)';return}stage.enterStage();await stage.ready;self.__st=stage;for(let i=0;i<150;i++)stage.stepStage(1/60);stage.renderStage(1/60);update(.02)}
