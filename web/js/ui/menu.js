// Main menu: one narrow quiet column (logo, Play, Customize, the match, Settings), everything else is sky and characters (stage.js).
// A small P1..P6 tag hangs below each person: A on your own tag opens the wardrobe (customize.js) for you alone, X deals a random look.
// The match rows and Play listen to player 1 only. Emits `play` {mode,map,bots,difficulty,target,char,team,look}. Built once, nothing is measured per frame.
import {h,button,stepper,focusable,panel,icon,focusScope,onTop,setDevice,device,hex,replay} from './kit.js';
import {bus,save,load} from '../util.js';import {G} from '../game/state.js';import {seats,COLORS,MAX} from '../game/seats.js';import {MODES,modeOf,targetWord} from '../game/modes.js';
import * as stage from './stage.js';import * as wardrobe from './customize.js';
const MAPS=[['Castle','Castle'],['NeonYard','Neon Yard'],['FrostLine','Frost Line'],['Suburb','Suburb'],['Stadium','Stadium'],['SlopPalace','Slop Palace']],own=new Set(MODES.flatMap(m=>m.maps||[])),mapList=m=>[...(m.maps||[]),...MAPS.map(x=>x[0]).filter(id=>!own.has(id))].map(id=>({value:id,label:MAPS.find(x=>x[0]===id)[1]})),LEVELS=[['easy','Easy'],['normal','Normal'],['hard','Hard'],['brutal','Brutal']],CHARS=wardrobe.WHO;

// ---- what was chosen last time. Bots and kills to win are remembered per mode: ten kills in Rounds must not follow you into the Playground
const old=load('menu',{})||{},o={mode:'rounds',map:'Castle',difficulty:'normal',per:{}},among=(l,v,d)=>l.includes(v)?v:d;
o.mode=among(MODES.map(m=>m.id),old.mode,o.mode);o.map=among(MAPS.map(m=>m[0]),old.map,o.map);o.difficulty=among(LEVELS.map(l=>l[0]),old.difficulty,o.difficulty);
for(const m of MODES){const p=old.per?.[m.id]||(old.per?{}:m.id==='rounds'?old:{});o.per[m.id]={bots:p.bots>=m.bots[0]&&p.bots<=m.bots[1]?p.bots|0:m.botsDefault,target:m.target?among(m.target,p.target,m.targetDefault):0,map:p.map||m.mapDefault||''}}
const keep=()=>save('menu',o);
let el,cz=null,scope=null,busy=false,ui={},tags=[],calm=new Map(),back=null,W=1280,H=720;                     // calm: seconds a person's buttons rest after joining or closing a panel, so one press never does two things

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
function label(){for(const t of tags)if(t)t.hidden=!seats.includes(t._seat)||!!cz?.isOpen(t._seat);for(const s of seats){const t=tagFor(s),n=nameOf(s);if(t.n.textContent!==n)t.n.textContent=n;t.style.setProperty('--c',hex(s.team));t.style.setProperty('--t',light(s.team)?'#2e333d':'#fff');t.setAttribute('aria-label',`Player ${s.i+1}, ${n}: customize`)}}
/** Follow the camera: the island says where each pedestal is on the screen; only a tag that moved is touched. */
function hang(){for(const s of seats){const t=tags[s.i];if(!t)continue;const p=stage.spot(s),x=p.on?Math.round(p.x*W):-999,y=Math.round(Math.min(p.y*H,H*.95));if(x!==t.x||y!==t.y){t.x=x;t.y=y;t.style.transform=`translate(${x}px,${y}px) translate(-50%,-50%)`}}}

// ---- 'Press A to join' ---------------------------------------------------------------------------------------------------------
const cap=(t,c)=>h('kbd.sp-key.sp-key--pad'+(c?'.sp-key--round':''),{style:c?{'--kc':c}:{}},h('span',t));
/** Says exactly what works: a pad in use starts the match with A, so only another one can join with it; next to a keyboard a single pad joins with Menu. */
function joinHint(){const n=seats.length,k=G.input?.kind,A=()=>cap(k==='sony'?'✕':k==='nintendo'?'B':'A',k==='sony'?'#5b86d6':'#5fb548'),pads=[...navigator.getGamepads?.()||[]].filter(p=>p?.connected&&p.buttons.length>9).length,taken=seats.filter(s=>s.device.kind==='pad').length;
 ui.join.hidden=n>=MAX||dressing()||G.input?.device==='touch';const free=n>1?pads>taken:pads>1;
 ui.join.replaceChildren(...free||n>1?['Press',A(),'to join']:pads===1&&device()==='kb'?['Press',cap(k==='sony'?'OPTIONS':'MENU'),'to join']:pads===1?['Second gamepad: press',A(),'to join']:['Gamepad: press',A(),'to join'])}

// ---- the match rows ------------------------------------------------------------------------------------------------------------
const botList=m=>{const lo=seats.length>1?0:m.bots[0],hi=Math.min(m.bots[1],8-seats.length);return Array.from({length:Math.max(1,hi-lo+1)},(_,i)=>i+lo)};
const killList=m=>(m.target||[]).map(v=>v?{value:v,label:targetWord(v)}:{value:0,label:'',icon:'infinity'});
/** Numbers and limits that follow from the mode and from how many people are here. */
function rows(){const m=modeOf(o.mode),p=o.per[m.id],maps=mapList(m),was=o.map;o.map=[p.map,o.map,maps[0].value].find(id=>maps.some(x=>x.value===id));ui.map.setOptions(maps,o.map);if(was!==o.map)picture();const b=botList(m);ui.bots.setOptions(b,Math.max(b[0],Math.min(b[b.length-1],p.bots)));const off=!m.target;ui.kills.setOptions(off?[{value:0,label:'–'}]:killList(m),off?0:p.target);ui.kills.setAttribute('aria-disabled',off);const none=!ui.bots.value&&m.id!=='zombies';ui.diff.setAttribute('aria-disabled',none);ui.mode.title=m.line}
function picture(){for(const id in ui.pics)ui.pics[id].classList.toggle('on',id===o.map)}
/** Everything that depends on who is here and which screen is open. */
function sync(){if(!el)return;const d=dressing();el.classList.toggle('dress',d);rows();label();joinHint();layout()}
/** The column takes the left quarter; the free space for the characters is the rest. */
function layout(){W=innerWidth;H=innerHeight;const on=dressing();if(W/H<1)stage.frameStage(.5,on?.2:.27,on?5.2:6.3);else if(H<=592)stage.frameStage(.775,on?.45:.4,on?3:3.75);else stage.frameStage(.635,.43,on?3:3.5)}

const CSS=`.mn{position:absolute;inset:0;pointer-events:none;overflow:hidden}.mn>*{pointer-events:auto}
.mn-stage{position:absolute;inset:0;cursor:grab;touch-action:none}.mn-stage:active{cursor:grabbing}
.mn-col{position:absolute;left:var(--mx);top:var(--my);bottom:var(--my);width:25rem;display:flex;flex-direction:column;justify-content:center;gap:.68rem;pointer-events:none!important}.mn-col>*{pointer-events:auto}
.mn-logo{width:19rem;margin:0 0 .9rem -.3rem;flex:none}.mn-logo>*{display:block;max-width:100%}
.mn-plain{margin:0;font:400 5rem/.86 var(--num);color:var(--cream);text-shadow:var(--edge)}.mn-plain b{display:block;font-weight:400;color:#ff7468;margin-left:.35em}
.mn .mn-play{--d:.42rem}.mn-play .sp-cap{font-size:2.15rem!important;min-height:4rem!important;letter-spacing:.05em!important;gap:.42em!important;color:#3a2405}.mn-play .sp-cap>.sp-ico{font-size:.86em!important}.mn-play .sp-btn-text{margin-right:-.05em}
.mn .mn-soft{--d:.26rem;border-radius:.85rem}.mn-soft .sp-cap{min-height:2.8rem;font-size:1.02rem;padding:.2rem .9rem}.mn-soft .sp-ico{color:#a87832;font-size:1.05rem}
.mn .mn-set{padding:.7rem .7rem .95rem;border-radius:1.05rem;background:var(--cream);box-shadow:inset 0 .1rem 0 #fff,0 .28rem 0 var(--cream-side),0 .36rem 0 rgba(22,40,66,.22),0 .9rem 1.6rem rgba(22,48,84,.24)}.mn-set::before{display:none}.mn-set .sp-panel-body{gap:.32rem}
.mn-set .sp-row{min-height:2.85rem;padding:0 .2rem 0 .8rem;gap:.4rem;border-radius:.7rem;background:#fbe9c6;box-shadow:inset 0 0 0 .06rem rgba(170,120,40,.16);transition:background .1s,opacity .15s}.mn-set .sp-row:hover{background:#ffefcf}
.mn-set .sp-row-label{font-size:.96rem;color:#5d5443}.mn-set .sp-stepper .sp-row-ctl{width:13.2rem;gap:0}.mn-set .sp-step-val{font-size:1.06rem;min-height:1.2em}.mn-set .sp-step-mid{gap:.16rem}
.mn-set .sp-step-btn{width:2.6rem;height:2.85rem;margin:0;border-radius:.6rem;font-size:.72rem;color:#8d713f;background:none;box-shadow:none}.mn-set .sp-step-btn:hover{color:var(--ink);background:none}.mn-set .sp-step-btn:active,.mn-set .sp-step-btn.is-press{transform:scale(1.35);background:none;box-shadow:none;color:var(--ink)}
.mn-set .sp-pips{height:.16rem;gap:.18rem}.mn-set .sp-pips i{width:.3rem;height:.16rem}.mn-set .sp-pips i.on{width:.75rem;background:var(--amber-side)}
.mn-set .sp-row[aria-disabled=true]{opacity:.42}.mn-set .sp-row[aria-disabled=true] .sp-step-btn,.mn-set .sp-row[aria-disabled=true] .sp-pips{visibility:hidden}
.mn-strip{position:relative;height:3.7rem;border-radius:.7rem;overflow:hidden;cursor:pointer;background:#9cc9ec;box-shadow:0 0 0 .1rem #fffaf0}.mn-strip img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 42%;opacity:0;transition:opacity .18s}.mn-strip img.on{opacity:1}
.mn-two{display:flex;gap:.6rem}.mn-two>*{flex:1}
[data-nav=keys] .mn [data-f]:focus::after{inset:-.2rem;border:.16rem solid #fff;border-radius:.95rem;box-shadow:0 0 0 .13rem #24406b;animation:none}[data-nav=keys] .mn .mn-play:focus::after{border-radius:1.6rem;inset:-.26rem}[data-nav=keys] .mn .mn-soft:focus::after{border-radius:1.05rem}
[data-nav=keys] .mn-set .sp-row:focus{background:#ffd795}
.mn-tags{position:absolute;inset:0;pointer-events:none!important;transition:opacity .15s}
.mn .mn-tag{position:absolute;left:0;top:0;display:flex;align-items:center;gap:.5rem;height:1.9rem;padding:0 .75rem 0 .22rem!important;border-radius:.62rem;background:var(--cream)!important;box-shadow:inset 0 .08rem 0 #fff,0 .2rem 0 var(--cream-side),0 .5rem .8rem rgba(22,48,84,.25);font:600 .9rem/1 var(--font)!important;white-space:nowrap;pointer-events:auto;will-change:transform}
.mn-tag i{display:grid;place-items:center;height:1.46rem;min-width:2rem;padding:0 .4rem;border-radius:.45rem;background:var(--c);color:var(--t);font:400 .98rem/1 var(--num)}.mn-tag b{font-weight:600}.mn-tag:hover{filter:brightness(1.05)}.mn-tag.pop i{animation:mn-pop .3s var(--pop)}@keyframes mn-pop{35%{scale:1.3}}
.mn-join{position:absolute;right:var(--mx);bottom:var(--my);display:flex;align-items:center;gap:.5rem;height:2.1rem;padding:0 .85rem;border-radius:.7rem;background:var(--cream);box-shadow:inset 0 .08rem 0 #fff,0 .2rem 0 var(--cream-side),0 .5rem .8rem rgba(22,48,84,.22);font-weight:600;font-size:.9rem;pointer-events:none!important}.mn-join .sp-key{margin:0 0 .1em;font-size:.82em}
.mn.dress .mn-col,.mn.dress .mn-tags,.mn.dress .mn-join{display:none!important}
.mn.go .mn-col{animation:mn-gl .3s ease-in forwards}.mn.go .mn-tags,.mn.go .mn-join{opacity:0}@keyframes mn-gl{25%{transform:translateX(.5rem)}to{transform:translateX(-32rem)}}
.mn.come .mn-col{animation:mn-in .36s var(--out)}@keyframes mn-in{from{transform:translateX(-3rem);opacity:0}}
@media (max-height:592px) and (min-aspect-ratio:1/1){.mn-col{width:34rem;gap:.5rem;display:grid;grid-template-columns:1fr 1fr;align-content:center}.mn-logo{width:12rem;margin:0;grid-row:1/3}.mn-plain{font-size:3rem}.mn .mn-play .sp-cap{min-height:3rem!important;font-size:1.7rem!important}.mn-set,.mn-two{grid-column:1/3}.mn-set .sp-panel-body{display:grid;grid-template-columns:1fr 1fr}.mn-set .sp-stepper .sp-row-ctl{width:9.6rem}.mn-set .sp-row-label{font-size:.84rem;white-space:normal;line-height:1}.mn-strip{height:auto}}
@media (max-aspect-ratio:1/1){.mn-col{left:50%;translate:-50% 0;width:min(25rem,94vw);justify-content:flex-end}.mn-logo{align-self:center;margin-bottom:auto}}
@media (prefers-reduced-motion:reduce){.mn *{animation:none!important}}`;

const openSettings=t=>import('./settings.js').then(m=>m.openSettings(t)).catch(e=>console.warn('settings',e.message));
function go(){if(busy)return;busy=true;keep();const s=seats[0],m=modeOf(o.mode),p=o.per[m.id];for(const t of seats)cz.close(t);el.classList.remove('come');el.classList.add('go');stage.cheer();
 setTimeout(()=>{busy=false;bus.emit('play',{mode:o.mode,map:o.map,difficulty:o.difficulty,bots:ui.bots.value,target:m.target?p.target:0,char:s.char,team:s.team,name:nameOf(s),look:s.char==='Person'?s.look:undefined})},300)}
/** The mark is @wordmark's; if it cannot load, the name in plain letters stands in. */
async function mark(){const box=h('div.mn-logo',{'aria-label':'Slop Party',role:'img'});try{const m=await import('./logo.js');box.append(m.logo({w:'100%'}))}catch(e){box.append(h('h1.mn-plain','SLOP',h('b','PARTY')))}return box}

export async function init(root){const [logo]=await Promise.all([mark(),document.fonts?.load('20px "Lilita One"','PLAY').catch(()=>{})]);document.head.append(h('style',CSS));
 const catcher=h('div.mn-stage'),set=(k,f)=>v=>{o[k]=v;keep();f?.()},per=k=>v=>{o.per[o.mode][k]=v;keep();if(k==='bots')rows()};stage.bindStage(catcher);
 ui.mode=stepper({label:'Mode',options:MODES.map(m=>({value:m.id,label:m.name})),value:o.mode,onChange:set('mode',rows)});ui.kills=stepper({label:'Kills to win',options:[0],onChange:per('target')});
 ui.map=stepper({label:'Map',options:MAPS.map(([value,label])=>({value,label})),value:o.map,onChange:v=>{for(const id in o.per)if(!modeOf(id).mapDefault||id===o.mode)o.per[id].map=v;o.map=v;keep();picture()}});ui.bots=stepper({label:'Bots',options:[0],onChange:per('bots')});ui.diff=stepper({label:'Bot difficulty',options:LEVELS.map(([value,label])=>({value,label})),value:o.difficulty,onChange:set('difficulty')});
 ui.pics=Object.fromEntries(MAPS.map(([id])=>[id,h('img',{src:new URL(`./mapshots/${id}.jpg`,import.meta.url).href,alt:'',decoding:'async',draggable:false})]));const strip=h('div.mn-strip',{'aria-hidden':'true',onclick:e=>{if(!e.seat||e.seat===seats[0])ui.map._adjust(1)}},Object.values(ui.pics));
 ui.play=button({label:'PLAY',icon:'play',kind:'primary',size:'lg',class:'mn-play',onClick:go});ui.cz=button({label:'Customize',class:'mn-soft mn-cz',onClick:()=>customize()});
 const gear=button({label:'Settings',class:'mn-soft',onClick:()=>openSettings()}),quit=self.desktop?.quit&&button({label:'Quit',class:'mn-soft',sfx:'back',onClick:()=>self.desktop.quit()});
 ui.tags=h('div.mn-tags');ui.join=h('div.mn-join',{hidden:true});
 cz=wardrobe.create({stage,change:(s,how)=>people(how,s),
  close(s){calm.set(s,.25);sync();people();if(s===seats[0]&&scope)(back?.isConnected&&!back.hidden?back:ui.cz).focus({preventScroll:true})}});
 el=h('div.mn',{hidden:true},catcher,ui.tags,h('div.mn-col',logo,ui.play,ui.cz,panel({class:'mn-set',screws:false},ui.mode,ui.kills,ui.map,strip,ui.bots,ui.diff),h('div.mn-two',gear,quit)),ui.join,cz.el);root.append(el);
 for(const s of seats)seatUp(s);picture();sync();people();
 bus.on('join',({seat})=>{seatUp(seat);calm.set(seat,.4);if(el.hidden)return;sync();people('join')});bus.on('leave',({seat})=>{if(el.hidden)return;sync();people('leave')});
 bus.on('device',e=>{save('lastDevice',e.device==='pad'?'pad':'');if(!el.hidden)joinHint()});for(const n of['gamepadconnected','gamepaddisconnected'])addEventListener(n,()=>el.hidden||joinHint());addEventListener('resize',()=>el.hidden||layout());bus.on('play',hide);
 if(load('lastDevice','')==='pad')setDevice('pad','keys')}                                       // on the sofa the ring around Play is there from the first picture

export function show(){if(!el)return;busy=false;el.hidden=false;el.classList.remove('go');for(const s of seats)seatUp(s);sync();people();hang();replay(el,'come');
 scope?.release();scope=focusScope(el,{first:ui.play,only:()=>seats[0],back(){ui.play.focus({preventScroll:true})},key(e){if(!/^(KeyX|Minus|KeyR)$/.test(e.code)||dressing())return false;if(!e.repeat)surprise(seats[0]);return true}})}
export function hide(){if(!el)return;G.home=false;for(const s of seats)cz.close(s);scope?.release();scope=null;el.hidden=true}
export function update(dt){if(!el||el.hidden)return;cz.update(dt);hang();G.home=onTop(scope)&&!dressing();                       // input.js: only the bare menu lets guests leave with B and a single pad split off with Menu
 for(let k=0;k<seats.length;k++){const s=seats[k],c=calm.get(s)||0;if(c>0){calm.set(s,c-dt);continue}if(!k||s.busy||s.auto||busy)continue;                      // player 1 works through the focus ring, the others with their own pad
  if(s.tap.has('a'))customize(s);else if(s.tap.has('x'))surprise(s)}}
/** view.html?kind=ui&file=menu&state=zombies,NeonYard : drives the stage by itself; with `flat` only the page over a painted sky, quick to load. */
export async function preview(state=''){const c=G.renderer.domElement;c.style.cssText='position:fixed;inset:0;width:100%;height:100%';document.body.prepend(c);G.chars={};G.maps={};for(const s of state.split(',')){if(MODES.some(m=>m.id===s)){o.mode=s;ui.mode.set(s)}if(ui.pics[s]){o.map=s;ui.map.set(s);picture()}if(CHARS.includes(s)){seats[0].char=s;wardrobe.recall(seats[0])}}
 const id=seats[0].char;await import(`../characters/${id}.js`).then(m=>G.chars[id]=m.default).catch(e=>console.warn(id,e.message));self.__mn={update,seats,o,ui,cz,bus,G};show();if(/flat/.test(state)){c.style.visibility='hidden';document.body.style.background='linear-gradient(#4f9fe0,#bfe3fb)';return}stage.enterStage();await stage.ready;self.__st=stage;for(let i=0;i<150;i++)stage.stepStage(1/60);stage.renderStage(1/60);update(.02)}
