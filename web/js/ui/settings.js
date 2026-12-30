// Pause menu, settings (seven tabs), "click to play" plate and the frame counter. Exports the live `settings` object (saved in the browser) and PRESETS.
import {bus,clamp,load,save} from '../util.js';import {G} from '../game/state.js';import {withSeat,join,leave as getUp} from '../game/seats.js';import {volumes,setVolume,playFn} from '../audio.js';
import {h,icon,button,stepper,slider,toggle,tabs,panel,keycap,focusable,focusScope,show,hide,replay,toast,hex,setDevice} from './kit.js';
import * as news from './squeaker.js';

const phone=matchMedia?.('(hover:none) and (pointer:coarse)').matches,desk=()=>self.desktop||null;
/** What one quality step sets. Changing one of these by hand makes the quality 'custom'. engine.js, blur.js and particles.js read the single values. */
export const PRESETS={
 low:   {shadows:'low',   ao:'off', aa:'fxaa',     bloom:.7,dof:false,effects:'low',   resScale:.8},
 medium:{shadows:'medium',ao:'low', aa:'smaa',     bloom:.9,dof:true, effects:'medium',resScale:.9},
 high:  {shadows:'high',  ao:'high',aa:'smaa',     bloom:1, dof:true, effects:'high',  resScale:1},
 ultra: {shadows:'ultra', ao:'high',aa:'smaaultra',bloom:1, dof:true, effects:'high',  resScale:1}};
const PART=Object.keys(PRESETS.high),VER=2;
export const DEFAULTS={sens:1,aimSens:1,padSens:1,touchSens:1,invertY:false,aimAssist:1,rumble:true,
 toggleCrouch:false,toggleSprint:false,toggleAim:false,autoSprint:false,rawMouse:true,shake:1,numbers:true,
 quality:phone?'medium':'high',...PRESETS[phone?'medium':'high'],resolution:'native',adaptive:true,adaptiveMin:.6,frameRate:'60',vsync:true,
 speedBlur:1,sharpen:.4,vignette:.5,brightness:1,contrast:1,saturation:1,fov:85,splitLayout:'side',showFps:false,textSize:1};
const VOL={master:.8,sfx:.9,music:.5,ui:.8},
 LIMIT={sens:[.1,4],aimSens:[.2,2],padSens:[.3,2.5],touchSens:[.3,2.5],aimAssist:[0,1],fov:[60,120],shake:[0,1],resScale:[.5,1.5],adaptiveMin:[.5,.9],bloom:[0,1.5],speedBlur:[0,1],sharpen:[0,1],vignette:[0,1],brightness:[.7,1.4],contrast:[.8,1.2],saturation:[0,1.4]},
 ONE={quality:['low','medium','high','ultra','custom'],resolution:['native','2160','1440','1080','900','720'],frameRate:['30','60','120','display','max'],shadows:['off','low','medium','high','ultra'],ao:['off','low','high'],aa:['off','fxaa','smaa','smaaultra'],effects:['low','medium','high'],splitLayout:['side','stacked'],textSize:[.9,1,1.15,1.3]};
const same=(a,b)=>PART.every(k=>a[k]===b[k]),parts=s=>Object.fromEntries(PART.map(k=>[k,s[k]]));
/** Saved values, but only the ones that still make sense (right type, inside the range). Exported for tests. */
export function restore(o){const s={...DEFAULTS};o=o&&typeof o==='object'?{...o}:{};
 if(!(o.v>=2)){if(o.fov===100)delete o.fov;if(o.resScale===1)delete o.resScale;if(o.dof===true)delete o.dof}          // before 1.3: 100 degrees was our old default, not anybody's choice; the other two were the only setting there was
 if(PRESETS[o.quality])Object.assign(s,PRESETS[o.quality]);
 for(const k in s){const v=o[k];if(typeof v!==typeof s[k]||(typeof v==='number'&&!Number.isFinite(v))||(ONE[k]&&!ONE[k].includes(v)))continue;s[k]=LIMIT[k]?clamp(v,...LIMIT[k]):v}
 if(PRESETS[s.quality]&&!same(s,PRESETS[s.quality]))s.quality='custom';s.v=VER;if(o.mine&&PART.every(k=>typeof o.mine[k]===typeof s[k]))s.mine=o.mine;return s}
export const settings=restore(load('settings',{}));
G.settings=settings;const store=()=>save('settings',settings);store();
let wait=0,step=settings.quality;const tell=()=>{clearTimeout(wait);wait=setTimeout(()=>bus.emit('settings',{}),140)};   // the engine rebuilds its buffers on every `settings`: once per change, not once per slider step
function put(k,v){settings[k]=v;
 if(k==='quality'){if(PRESETS[v])Object.assign(settings,PRESETS[v]);else if(settings.mine)Object.assign(settings,settings.mine);step=v}
 else if(PART.includes(k)){settings.quality=step='custom';settings.mine=parts(settings)}
 store();if(k==='fov')lookAgain();if(k==='showFps')fps.hidden=!v||G.phase==='menu';tell()}
/** The cameras stand still while paused; wake them for one frame so a new field of view shows at once. */
function lookAgain(){if(G.paused)for(const s of G.seats||[])if(s.rig&&s.actor)try{withSeat(s,()=>s.rig.update(1/60))}catch{}}

const CSS=`
.st{--z:calc(var(--text)*var(--k,1));position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:flex-start;gap:1.7rem;padding:var(--my) var(--mx)}
.st-pause{z-index:50;display:grid;grid-template-columns:auto minmax(0,auto);justify-content:start;align-content:center;align-items:start}.st::before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(22,34,52,.62),rgba(22,34,52,.3) 45%,transparent 75%);pointer-events:none}.st>*{position:relative}
/* every width that holds words grows with the player's own text size (--text) */
.st-menu{width:calc(25rem*var(--z));flex:none}.st-menu .sp-panel-body{gap:.75rem}.st-menu .sp-cap{justify-content:flex-start;gap:.8rem;min-height:calc(3.4rem*var(--z));font-size:var(--t3)}.st-menu .sp-btn--lg .sp-cap{min-height:calc(4.4rem*var(--z));padding-left:1.2rem;font-size:var(--t4)}.st-menu.has-title,.st-cards.has-title{padding-top:calc(1.1rem + 2.1rem*var(--z))}
.st-wide .st-menu{width:calc(35rem*var(--z))}.st-own[hidden]{display:none}.st-own .sp-row-ctl{width:calc(15rem*var(--z))!important}.st-own .sp-btn{margin-top:.35rem}
.st-by-who{display:flex;align-items:center;gap:.6rem;font-weight:600;font-size:var(--t2);line-height:1.15}.st-by-who i{flex:none;width:1.2rem;height:1.2rem;border-radius:50%;background:var(--c);box-shadow:0 0 0 .16rem #fff}
.st-place{display:flex;align-items:center;gap:.6rem;padding:0 .2rem;font-weight:600;font-size:var(--t2);color:var(--ink-soft);white-space:nowrap}.st-place b{font:400 var(--t4)/1 var(--num);color:var(--ink)}.st-place .sp-ico{color:#c27a0e;font-size:var(--t3)}
.st-cards{width:calc(35rem*var(--z));min-width:0}.st-list{display:flex;flex-direction:column;gap:.55rem;max-height:min(calc(35rem*var(--z)),calc(100vh - 2*var(--my) - 7.5rem));margin:0 -.5rem 0 0;padding:.1rem .5rem .2rem 0}
.st-card{position:relative;flex:none;display:flex;align-items:center;gap:.95rem;min-height:5.1rem;padding:.35rem 1rem .4rem .45rem;border-radius:var(--r-m);background:#f6e2bb;box-shadow:inset 0 .14rem .16rem rgba(130,84,20,.24),0 .09rem 0 #fffdf6}
.st-pic{position:relative;flex:none;width:4.4rem;height:4.4rem;border-radius:.9rem;display:grid;place-items:center;font-size:2rem;color:#fff1d6;background:radial-gradient(circle at 38% 25%,color-mix(in srgb,var(--c),#fff 45%),var(--c) 72%);box-shadow:inset 0 .1rem 0 rgba(255,255,255,.5),0 .2rem 0 color-mix(in srgb,var(--c),#000 42%)}
.st-pic canvas.ready~.sp-ico{display:none}.st-pic canvas{position:absolute;inset:-.1rem;width:4.6rem;height:4.6rem}
.st-card b{display:block;font:400 var(--t3)/1.12 var(--num)}.st-card small{display:block;font-size:var(--t2);font-weight:600;line-height:1.15;color:var(--ink-soft);white-space:pre-line}
.st-n{flex:none;margin-left:auto;padding:.25rem .6rem .3rem;border-radius:.7rem;background:var(--ink);color:var(--amber);font:400 var(--t3)/1 var(--num)}
.st-set{width:min(calc(59rem*var(--z)),100%);height:min(calc(50rem*var(--z)),calc(100% - 1.6rem));margin-top:.6rem;display:flex;flex-direction:column;padding:calc(1.1rem + 2.1rem*var(--z)) 1.5rem 1.6rem!important}.st-set>.sp-panel-body{flex:1;min-height:0;display:flex;flex-direction:column;gap:.65rem}
#ui .st-x{position:absolute;right:-.7rem;top:-.8rem;z-index:4}
.st-set>.sp-panel-body>.sp-tabs{gap:.35rem;margin:0 0 .15rem}.st-set>.sp-panel-body>.sp-tabs>.sp-tab{flex:1 1 0;min-width:0;flex-direction:column;gap:.1rem;height:calc(3.9rem*var(--z));padding:0 .1rem!important;font-size:var(--t2)!important;line-height:1.1;border-radius:.95rem}.st-set .sp-tab .sp-ico{font-size:var(--t2)}
.st-dot{position:absolute;right:.45rem;top:.4rem;width:.85rem;height:.85rem;border-radius:50%;background:#e2402f;box-shadow:0 0 0 .14rem #fffaf0}
.st-page{flex:1;min-height:0;scroll-padding:.6rem 0 1.5rem;margin:0 -.7rem 0 -.2rem;padding:.2rem .7rem 1.1rem .2rem;-webkit-mask:linear-gradient(#000 calc(100% - 1.1rem),transparent);mask:linear-gradient(#000 calc(100% - 1.1rem),transparent)}
.st-grid{display:flex;flex-direction:column;gap:.42rem}.st-grid .sp-row{flex:1 0 auto;min-height:calc(3.3rem*var(--z));max-height:calc(5rem*var(--z));padding:.12rem .6rem .12rem 1rem;border-radius:1rem}
.st-grid .sp-row-label{gap:.75rem;font-size:var(--t3);line-height:1.1}.st-grid .sp-row-label .sp-ico{font-size:var(--t3)}.st-grid .sp-row-label small{font-size:var(--t1);line-height:1.1}
.st-grid .sp-row-ctl{width:calc(21.5rem*var(--z));justify-content:flex-end;gap:.5rem}.st-grid .sp-stepper .sp-row-ctl{width:calc(21.5rem*var(--z));justify-content:space-between}.st-grid .sp-track{flex:1;width:auto}.st-grid .sp-slide-val{width:calc(4.6rem*var(--z));font-size:var(--t3)}.st-grid .sp-step-val{font-size:var(--t3)}
.st-grid .sp-row[aria-disabled=true]{cursor:default}.st-grid .sp-row[aria-disabled=true]>*{opacity:.5}
.st-def{position:absolute;top:.28rem;bottom:.28rem;left:calc((100% - 1.8rem)*var(--d) + .8rem);width:.2rem;border-radius:.1rem;background:#8a5a14;opacity:.6}
.st-mine .sp-row-label::after{content:"";flex:none;width:.7rem;height:.7rem;border-radius:50%;background:#e8920a;box-shadow:0 0 0 .12rem #fffaf0}
.st-h{flex:none;margin:.6rem .3rem 0;font:400 var(--t3)/1 var(--num);color:#8a5a14}.st-h:first-child{margin-top:.1rem}
.st-tell{flex:none;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.15rem 1.2rem;align-items:center;align-content:center;height:calc(7rem*var(--z));padding:.5rem 1rem .6rem 1.2rem;border-radius:1.1rem;color:var(--cream-hi);background:linear-gradient(#4a515f,#343a45 45%);box-shadow:inset 0 .11rem 0 rgba(255,255,255,.2),0 .22rem 0 #1b1f27}
.st-tell b{font:400 var(--t3)/1.1 var(--num);color:var(--amber)}.st-tell p{margin:0;font-weight:500;font-size:var(--t2);line-height:1.2;grid-column:1;text-wrap:pretty}.st-tell small{grid-column:1;display:flex;align-items:center;gap:.2rem 1.4rem;flex-wrap:wrap;margin-top:.2rem;font-size:var(--t1);line-height:1.2;font-weight:500;color:#e6e0d0}
.st-tell small span{display:inline-flex;align-items:center;gap:.5rem}.st-cost i{width:1.3rem;height:.6rem;border-radius:.25rem;background:rgba(255,255,255,.22)}.st-cost i.on{background:var(--amber)}.st-cost i.on.hot{background:#ff8a5c}
.st-undo{grid-column:2;grid-row:1/4}.st-grid>.sp-btn{flex:none;margin-top:.3rem}
.st-plate{flex:none;display:flex;align-items:center;gap:1rem;padding:.55rem 1.1rem .6rem 1rem;border-radius:1rem;background:#e4f1fb;color:#24405c;box-shadow:inset 0 .1rem .14rem rgba(50,90,130,.22),0 .09rem 0 #fffdf6;font-size:var(--t1);line-height:1.2;font-weight:600}.st-plate>.sp-ico{flex:none;font-size:var(--t4);color:#2f74b8}.st-plate b{display:block;font-weight:600;font-size:var(--t2)}.st-plate.warn{background:#ffe0a3;color:#4d3000}.st-plate.warn>.sp-ico{color:#b05d00}
.st-key{position:relative;flex:none;display:grid;grid-template-columns:1fr calc(17rem*var(--z)) calc(7rem*var(--z));align-items:center;min-height:calc(3.1rem*var(--z));padding:.05rem .7rem .05rem 1.1rem;border-radius:1rem;background:#f6e2bb;box-shadow:inset 0 .12rem .14rem rgba(130,84,20,.22),0 .09rem 0 #fffdf6;font-weight:600;font-size:var(--t3);white-space:nowrap}[data-nav=keys] .st-key:focus{background:#fbeccc;box-shadow:0 0 0 .16rem var(--amber)}
.st-key>span{display:flex;gap:.4rem;align-items:center;justify-content:center}.st-key .sp-key{font-size:var(--t2)}.st-key i{font-style:normal;font-weight:500;font-size:var(--t1);color:var(--ink-soft)}
.st-key.top{background:none;box-shadow:none;min-height:2rem;color:#8a5a14}.st-key.top .sp-ico{font-size:var(--t4);color:#a87832}
.st-song{display:flex;gap:1.3rem;align-items:center;padding:.8rem 1.4rem .9rem 1.1rem;border-radius:1.2rem;background:linear-gradient(#4a515f,#343a45 45%);color:var(--cream-hi);box-shadow:inset 0 .11rem 0 rgba(255,255,255,.22),0 .24rem 0 #1b1f27}
.st-song>i{flex:none;width:7rem;height:7rem;border-radius:50%;background:radial-gradient(circle,#2e333d 0 7%,#ffb52e 8% 33%,#c9831a 34% 36%,transparent 37%),conic-gradient(from 20deg,#fff3 0 6%,transparent 12% 50%,#fff3 56%,transparent 62%),repeating-radial-gradient(circle,#1d2027 0 .1rem,#333945 .12rem .2rem);box-shadow:0 .18rem 0 #12141a;animation:st-turn 1.8s linear infinite}@keyframes st-turn{to{transform:rotate(1turn)}}
.st-song b{display:block;margin-bottom:.25rem;font:400 var(--t4)/1.1 var(--num);color:var(--amber)}.st-song p{margin:0;font-weight:500;font-size:var(--t2);line-height:1.28;overflow-wrap:anywhere}.st-song small{display:block;margin-top:.35rem;font-size:var(--t1);line-height:1.2;color:#e6e0d0}
.st-cred a{color:inherit;text-decoration:underline;text-underline-offset:.16em;border-radius:.3rem;position:relative}.st-cred{display:flex;flex-direction:column}.st-cred>*{flex:none}.st-cred .st-grid{flex:1 0 auto;grid-auto-rows:minmax(min-content,1fr);display:grid;grid-template-columns:1fr 1fr;margin-top:.85rem;gap:.55rem .9rem}
.st-by{display:flex;flex-direction:column;justify-content:center;padding:.4rem 1.1rem .5rem;border-radius:1rem;background:#f6e2bb;box-shadow:inset 0 .12rem .14rem rgba(130,84,20,.22),0 .09rem 0 #fffdf6}.st-by b{font-weight:600;font-size:var(--t3);line-height:1.15}.st-by b a{text-decoration-color:rgba(46,51,61,.35)}.st-by small{font-size:var(--t1);font-weight:600;line-height:1.2;color:var(--ink-soft)}
.st-click{z-index:48;cursor:pointer;flex-direction:column;gap:1.1rem}.st-click .sp-title{font-size:var(--t6)}.st-click .st-mouse{font-size:6rem;color:var(--cream-hi);filter:drop-shadow(0 .3rem 0 var(--ink-deep));animation:st-nod 1s ease-in-out infinite alternate}
@keyframes st-nod{to{transform:translateY(-.5rem) rotate(4deg)}}
.st-hint{position:fixed;left:50%;top:62%;translate:-50% 0;z-index:44;font-size:var(--t3);pointer-events:none}
.st-click{justify-content:center!important}.st-click::before{background:rgba(22,34,52,.55)}
.st-fps{position:fixed;right:max(.8rem,env(safe-area-inset-right));top:.6rem;z-index:65;text-align:right;font-size:var(--t2);line-height:1.15;pointer-events:none;color:var(--cream-hi)}.st-fps.bad b{color:#ff9d7e}.st-fps b{font-weight:400}.st-fps small{display:block;font:600 var(--t1)/1.2 var(--font)}
@media (max-height:520px),(max-width:900px){.st{padding:1.1rem max(.7rem,env(safe-area-inset-left)) .7rem}.st-set{width:min(calc(59rem*var(--z)),100%);height:calc(100% - .6rem)}.st-set>.sp-panel-body>.sp-tabs>.sp-tab{height:calc(2.6rem*var(--z))}.st-set>.sp-panel-body>.sp-tabs .sp-tab>.sp-ico,.st-tell small{display:none}.st-tell{height:auto;min-height:calc(4.4rem*var(--z));padding:.35rem .8rem .45rem .9rem}.st-list{max-height:calc(100vh - 9rem)}.st-menu .sp-panel-body{gap:.4rem}.st-menu .sp-cap{min-height:2.6rem}.st-menu .sp-btn--lg .sp-cap{min-height:3.2rem}.st-cards{flex:1 1 0}}
@media (max-aspect-ratio:1/1){.st-pause{grid-template-columns:1fr}.st-menu,.st-cards{width:100%;flex:none}.st-list{max-height:34vh}.st-cred .st-grid{grid-template-columns:1fr}
 .st-set>.sp-panel-body>.sp-tabs>.sp-tab:not(.on){flex:.6 1 0}.st-set>.sp-panel-body>.sp-tabs>.sp-tab:not(.on)>span{display:none}.st-set>.sp-panel-body>.sp-tabs>.sp-tab{flex:1.8 1 0}.st-set>.sp-panel-body>.sp-tabs .sp-tab:not(.on)>.sp-ico{display:block}
 .st-grid .sp-row{padding:.1rem .4rem .1rem .7rem;gap:.4rem}.st-grid .sp-row-label{font-size:var(--t2);white-space:normal}.st-grid .sp-row-label>.sp-ico{display:none}.st-grid .sp-row-ctl,.st-grid .sp-stepper .sp-row-ctl{width:13.5rem}.st-grid .sp-step-val,.st-grid .sp-slide-val{font-size:var(--t2)}.st-key{grid-template-columns:1fr 10.5rem 4rem;font-size:var(--t2)}.st-key .sp-key{font-size:var(--t1)}}
@media (prefers-reduced-motion:reduce){.st-click .st-mouse,.st-song>i{animation:none}}`;


let root,fps,hint,clicker,pauseEl,setEl,pScope,sScope,cScope,page='game',body,tabBar,card,padSeen=false,left=null,R={},now=null;
const inFight=()=>G.phase==='play'||G.phase==='countdown';
const open=e=>e&&!e.hidden&&!e.classList.contains('sp-out');

// ---------------------------------------------------------------- pause
/** Back to the fight. A browser only hands over the mouse after a click or a normal key, not after Esc: then ask for a click, still paused. */
function resume(){const i=G.input,needs=i&&i.device==='keyboard'&&!i.free&&!!i.canvas?.requestPointerLock&&navigator.userActivation&&!navigator.userActivation.isActive;closePause();
 if(needs){show(clicker);cScope=focusScope(clicker,{first:clicker,back:go});return}go()}
function go(){closeClick();bus.emit('pause',{on:false})}
function closeClick(){cScope?.release();cScope=null;if(clicker)clicker.hidden=true}
function closePause(){pScope?.release();pScope=null;if(pauseEl){const e=pauseEl;pauseEl=null;hide(e).then(()=>e.remove())}}
function closeAll(){closeSettings();closePause();closeClick()}
/** A button that asks once more before it throws a running match away. */
function sure(o,ask){let t=0;const b=button({...o,onClick(){if(G.mode==='practice'||t){clearTimeout(t);t=0;o.onClick();return}
 b.set({label:ask});replay(b,'sp-no');t=setTimeout(()=>{t=0;b.set({label:o.label})},2600)}});return b}
const TH=['','1st','2nd','3rd'];
function place(){if(G.mode!=='rounds'||!G.me||G.seats?.length>1)return null;const t=G.match?.table?.()||[],r=t.find(x=>x.isMe)?.rank||1,n=G.match?.target;
 return h('div.st-place',icon('trophy'),h('b',TH[r]||r+'th'),h('span',(G.me.kos||0)+(n>0?` of ${n}`:'')+' knockouts'))}
/** With several people: whose button was it? */
const paused=s=>s&&G.seats?.length>1?h('div.st-by-who',h('i',{style:{'--c':hex(s.team)}}),h('span',(s.name||'Player '+(s.i+1))+' stopped the game')):null;
function cardList(){const n=new Map();for(const id of G.me?.cards||[])n.set(id,(n.get(id)||0)+1);if(!n.size)return null;
 const list=h('div.st-list.sp-scroll'),p=panel({title:'Your cards',icon:'cards',class:'st-cards'},list);
 Promise.all([import('./draft.js'),import('./cardpics.js')]).then(([d,pics])=>{for(const [id,c] of n){const i=d.cardInfo(id);let art=null;try{art=i.weapon?pics.weaponImage(i.weapon,128):pics.cardImage(id,128)}catch{}
  list.append(h('div.st-card',h('span.st-pic',{style:{'--c':i.c}},art,icon(i.weapon?'gun':'star')),h('span',h('b',i.name),h('small',i.line||i.desc)),c>1&&h('span.st-n','x'+c)))}}).catch(e=>console.warn('pause cards',e.message));return p}
// Six people, six thumbs: what a person sets here counts for their own gamepad only (input.js reads seat.prefs before the settings). Kept per gamepad until tomorrow, so the next evening's guests start fresh
const OWN=load('padprefs',{}),own=!(Date.now()-OWN.t<432e5)||!OWN.p||typeof OWN.p!=='object'?{}:OWN.p,MINE=['padSens','invertY','aimAssist','rumble'];
const prefsOf=s=>{const o=own[s.device.pad],r={};for(const k of MINE){const v=o?.[k];if(typeof v===typeof DEFAULTS[k]&&(typeof v!=='number'||Number.isFinite(v)))r[k]=LIMIT[k]?clamp(v,...LIMIT[k]):v}return r};
/** The rows of one person's gamepad, and the button that opens them in place of the other buttons. */
function mine(seat,rest){if(!(seat&&G.seats?.length>1&&seat.device?.kind==='pad'))return[];
 const row=k=>{const d=K[k],o={label:d.label,icon:d.ic,value:seat.prefs?.[k]??settings[k],class:'st-r',onChange(v){seat.prefs={...seat.prefs,[k]:v};own[seat.device.pad]=seat.prefs;save('padprefs',{t:Date.now(),p:own});if(k==='rumble'&&v)G.input?.of?.(seat).rumble(.5,.8,160,true)}};return LIMIT[k]?slider({...o,min:LIMIT[k][0],max:LIMIT[k][1],step:k==='aimAssist'?.25:.05,format:d.f}):toggle(o)};
 const rows=MINE.map(row),box=h('div.st-grid.st-own',{hidden:true},...rows,button({label:'Done',icon:'check',kind:'primary',wide:true,sfx:'back',onClick:()=>flip(false)}));
 const b=button({label:'My gamepad',icon:'pad',wide:true,onClick:()=>flip(true)}),flip=on=>{box.hidden=!on;for(const e of[b,...rest])e.hidden=on;pauseEl?.classList.toggle('st-wide',on);(on?rows[0]:b).focus({preventScroll:true})};
 b.shut=()=>!box.hidden&&(flip(false),true);return[b,box]}
function openPause(seat=null){if(open(pauseEl))return;closeAll();
 const first=button({label:'Resume',icon:'play',kind:'primary',size:'lg',wide:true,onClick:resume});
 const cards=G.seats?.length>1?null:cardList();if(cards)focusable(cards.querySelector('.st-list'),{sfx:'none',adjust:null});
 const guest=seat&&G.seats?.indexOf(seat)>0,rest=[first,button({label:'Weapons and cards',icon:'cards',wide:true,onClick:()=>bus.emit('playground',{seat:seat||G.seats?.[0],book:G.mode!=='practice',paused:true})}),
   button({label:'Settings',icon:'gear',wide:true,onClick:()=>openSettings()}),
   guest&&sure({label:'I have to go',icon:'bot',wide:true,onClick(){getUp(seat);resume()}},'A bot takes your toy. Go?'),
   sure({label:'End match',icon:'trophy',wide:true,onClick:end},'End it for everybody?'),
   sure({label:'Main menu',icon:'home',kind:'danger',wide:true,sfx:'back',onClick:leave},'Leave the match?')].filter(Boolean),pad=mine(seat,rest);
 pauseEl=h('div.sp-screen.st.st-pause',panel({title:'Paused',icon:'pause',class:'st-menu',screws:false},paused(seat),place(),first,...pad,...rest.slice(1)),cards);
 const list=pauseEl.querySelector('.st-list');root.append(pauseEl);show(pauseEl);
 pScope=focusScope(pauseEl,{first,back(){if(!pad[0]?.shut())resume()},key(e){const d=e.code==='ArrowDown'||e.code==='KeyS'?1:e.code==='ArrowUp'||e.code==='KeyW'?-1:0;if(!d||!list||document.activeElement!==list)return false;const o=list.scrollTop;list.scrollTop+=d*70;return list.scrollTop!==o||list.scrollHeight>list.clientHeight}})}
/** To the final score. `menu` and endMatch change the phase first, so the un-pause that follows cannot start the old match again for a moment. */
function end(){closeAll();import('../game/match.js').then(m=>m.endMatch()).catch(e=>console.error('end match',e.message)).then(()=>bus.emit('pause',{on:false}))}
function leave(){closeAll();bus.emit('menu',{});bus.emit('pause',{on:false})}

// ---------------------------------------------------------------- what computer is this?
let gpuName='';
/** 'ANGLE (NVIDIA, NVIDIA GeForce RTX 2070 (0x00001F07) Direct3D11 vs_5_0 ps_5_0, D3D11)' -> 'NVIDIA GeForce RTX 2070' */
export const shortGpu=s=>{s=String(s||'');const w=/swiftshader|llvmpipe|basic render/i.exec(s);if(w)return w[0]+' (no graphics card)';const m=/^ANGLE \([^,]*, *(.*?)(?:, [^,]*)?\)$/.exec(s);return(m?m[1]:s).replace(/ANGLE Metal Renderer: /,'').replace(/\((0x|TM|R|C)[^)]*\)/gi,'').replace(/( (Direct3D|OpenGL|Vulkan|vs_)|\/PCIe).*$/,'').replace(/\s+/g,' ').trim()};
function gpu(){if(gpuName)return gpuName;let n=desk()?.gpu?.renderer;if(!n)try{const g=G.renderer.getContext(),x=g.getExtension('WEBGL_debug_renderer_info');n=g.getParameter(x?x.UNMASKED_RENDERER_WEBGL:g.RENDERER)}catch{}return gpuName=shortGpu(n)||'Unknown graphics card'}
const soft=()=>/swiftshader|llvmpipe|basic render|software/i.test(gpu());
// The screen's rhythm: the shortest gap between two pictures that comes back again and again. Only watched while somebody looks at it.
const RATES=[24,25,30,48,50,60,72,75,90,100,120,144,165,180,240,360],gaps=[];let watch=0,lastT=0,hz=0;
/** Gaps in ms -> refreshes a second, or 0 when they are too uneven to tell. Exported for tests. */
export function rate(g){if(g.length<40)return 0;const s=[...g].sort((a,b)=>a-b),lo=s[s.length/10|0],near=s.filter(v=>Math.abs(v/lo-1)<.12);if(near.length<g.length*.4)return 0;const t=near.reduce((a,b)=>a+b)/near.length;if(s.filter(v=>v<t*.7).length>g.length*.04)return 0;const f=1000/t,r=RATES.reduce((a,b)=>Math.abs(b-f)<Math.abs(a-f)?b:a);return Math.abs(f/r-1)<.04?r:Math.round(f)}
function tick(t){if(!setEl&&!settings.showFps){watch=0;return}watch=requestAnimationFrame(tick);const d=t-lastT;lastT=t;if(d>1&&d<200){gaps.push(d);if(gaps.length>150)gaps.splice(0,60);if(gaps.length%30===0){const n=rate(gaps);if(n&&n!==hz){hz=n;facts()}}}}
const look=()=>{if(!watch){gaps.length=0;lastT=performance.now();watch=requestAnimationFrame(tick)}};
/** {hz, sure}: Windows itself knows best (desktop app); else our own count, which is only believed when the machine has nothing heavy to do. */
function screenHz(){const d=desk()?.screenHz,v=typeof d==='number'?d:0;if(v>0)return{hz:Math.round(v),sure:true};const g=G.engine?.gpu,c=G.clock;return{hz,sure:hz>=50||(!!c?.steady&&Math.abs(c.hz-hz)<1)||(!!hz&&!soft()&&!!g?.x&&g.ms>0&&g.ms<1000/hz*.6)}}
const lines=()=>Math.round((self.innerHeight||1080)*(self.devicePixelRatio||1)),wide=()=>(self.innerWidth||16)/(self.innerHeight||9);
const dots=n=>Math.round(n*wide()/2)*2+' x '+n;
const isFull=()=>!!document.fullscreenElement||!!matchMedia?.('(display-mode:fullscreen)').matches||(innerWidth>=screen.width-1&&innerHeight>=screen.height-1);
async function setFull(on){try{if(desk()?.setFullscreen)await desk().setFullscreen(on);else if(on)await document.documentElement.requestFullscreen({navigationUI:'hide'});else await document.exitFullscreen?.()}
 catch{toast({text:on?'Press F11 for full screen':'Press F11 to leave full screen',sub:'The browser only listens to a key or a click here',icon:'grow',time:4})}setTimeout(()=>R.win?.set(isFull()),350)}
let info=null;
/** The plate on top of the Display page: card, screen, and what is really being drawn. */
function facts(){if(!info?.isConnected)return;const s=screenHz(),P=G.engine?.picture,w=P?.size?.[0],slow=s.hz&&s.hz<50;info.className='st-plate'+(slow?' warn':'');
 const scr=dots(lines())+(s.hz?', '+s.hz+' Hz':'');
 info.replaceChildren(icon(slow?'clock':'bot'),h('span',slow?h('b',s.sure?`Your screen is set to ${s.hz} Hz`:`Your screen seems to show only ${s.hz} pictures a second`):h('b',gpu()),
  slow?`So you never see more than ${s.hz} pictures a second. To change it: Windows Settings > System > Display > Advanced display > 60 Hz.`:`Your window: ${scr}.`+(w>1?` The game draws ${w} x ${P.size[1]} now${P.scale<.995?', a little softer to keep the speed':''}.`:'')+(soft()?' There is no real graphics card at work here.':'')))}

// ---------------------------------------------------------------- settings: one table row per knob. why = one short line, cost 0..3 = nothing, a little, some, a lot
const x=v=>v.toFixed(2).replace(/0$/,''),pct=v=>Math.round(v*100)+'%',COST=['Nothing','A little','Some','A lot'];
let popT=0;const pop=()=>{const t=performance.now();if(t-popT<170)return;popT=t;playFn(v=>v.sample('shot_zapper',{g:.7}).thump(.6,140,.14))};
const ops=(...a)=>a.map(([value,label])=>({value,label}));
const HOLD=ops([false,'Hold'],[true,'Tap']);
const K={
 // game
 textSize:{label:'Text size',ic:'eye',o:ops([.9,'Small'],[1,'Normal'],[1.15,'Large'],[1.3,'Huge']),why:'Every word and number, in the menus and in the match.'},
 shake:{label:'Camera shake',ic:'boom',f:pct,st:.1,why:'How hard bangs shake your view. Turn it down if you get dizzy.'},
 numbers:{label:'Damage numbers',ic:'bolt',why:'Little numbers jump out of whoever you hit.'},
 aimAssist:{label:'Aim help',ic:'magnet',f:pct,st:.1,why:'Slows the stick near a rival. Only for gamepad and touch, never for the mouse.'},
 rumble:{label:'Vibration',ic:'pad',why:'The gamepad shakes with your shots, hits and landings.'},
 toggleAim:{label:'Aim',ic:'eye',o:HOLD,why:'Hold the button, or tap once to start and once to stop.'},
 toggleCrouch:{label:'Crouch',ic:'down',o:HOLD,why:'Hold the key, or tap once to go down and once to get up.'},
 sprint:{label:'Sprint',ic:'speed',o:ops(['hold','Hold'],['tap','Tap'],['auto','Always']),def:'hold',why:'Always: you run as soon as you push forward.',
  get:()=>settings.autoSprint?'auto':settings.toggleSprint?'tap':'hold',set:v=>{settings.toggleSprint=v==='tap';put('autoSprint',v==='auto')}},
 // controls
 sens:{label:'Mouse speed',ic:'mouse',f:x,st:.05,why:'How far the view turns when you move the mouse.'},
 padSens:{label:'Stick speed',ic:'pad',f:x,st:.05,why:'How fast the view turns with the right stick.'},
 touchSens:{label:'Swipe speed',ic:'target',f:x,st:.05,why:'How far the view turns when you swipe.'},
 aimSens:{label:'Speed while aiming',ic:'target',f:x,st:.05,why:'Lower it for a calmer hand when you look down the sight.'},
 invertY:{label:'Invert up and down',ic:'restart',why:'Push forward to look down, like in a plane.'},
 rawMouse:{label:'Exact mouse',ic:'mouse',why:'Takes the mouse as it is, without the speed-up of your system.'},
 // display
 win:{label:'Window',ic:'grow',o:ops([false,'In a window'],[true,'Full screen']),def:true,get:isFull,set:setFull,why:'Full screen gives the most even picture. F11 does the same.'},
 resolution:{label:'Resolution',ic:'eye',cost:3,o:()=>{const n=lines();return ops(['native','Automatic'],...['2160','1440','1080','900','720'].filter(v=>+v<n+8||v===settings.resolution).map(v=>[v,dots(+v)]))},why:'How many dots the world is drawn with. The blue plate shows the true size.'},
 resScale:{label:'Scale',ic:'grow',f:pct,st:.05,cost:3,why:'Lower is softer and faster. Over 100% is extra smooth.'},
 adaptive:{label:'Adaptive resolution',ic:'speed',cost:0,why:'A little softer in heavy moments, so the motion stays smooth.'},
 adaptiveMin:{label:'Never softer than',ic:'down',f:pct,st:.05,cost:0,off:()=>!settings.adaptive,why:'The limit for the row above. Higher looks better, lower is faster.'},
 frameRate:{label:'Frame limit',ic:'clock',cost:2,o:ops(['30','30'],['60','60'],['120','120'],['display','Same as screen'],['max','No limit']),why:'Pictures a second. More than 60 only helps on a faster screen.'},
 vsync:{label:'VSync',ic:'check',cost:0,off:()=>!desk()?.setSwitch,sub:()=>desk()?.setSwitch?'':'Always on in a browser',set:v=>{put('vsync',v);Promise.resolve(desk().setSwitch('vsync',v)).catch(e=>console.warn('vsync',e.message));again()},why:'No torn pictures. Off reacts a touch faster. Needs a restart.'},
 fov:{label:'Field of view',ic:'eye',f:v=>v+'\u00b0',st:1,cost:1,why:'How much you see to the sides. Wide feels faster.'},
 splitLayout:{label:'Two players',ic:'cards',o:ops(['side','Side by side'],['stacked','Top and bottom']),cost:0,why:'How two people share the screen. Three or more get a grid.'},
 brightness:{label:'Brightness',ic:'star',f:pct,st:.05,cost:0,why:'Turn it up until you can see into the darkest corner.'},
 contrast:{label:'Contrast',ic:'dice',f:pct,st:.02,cost:0,why:'Between dark and light. Too much hides things in the shade.'},
 saturation:{label:'Colour',ic:'drop',f:pct,st:.05,cost:0,why:'Zero is black and white, 100% is how we painted it.'},
 showFps:{label:'Frame counter',ic:'clock',cost:0,why:'Pictures a second, in the corner during a match.'},
 // graphics
 quality:{label:'Quality',ic:'star',o:ops(['low','Low'],['medium','Medium'],['high','High'],['ultra','Ultra'],['custom','Custom']),
  why:()=>({low:'For old laptops: soft picture, simple shadows.',medium:'For laptops: a bit softer, fewer sparks.',high:'What we made the game for. Fits any gaming card.',ultra:'The finest shadows and edges, for strong cards.',custom:'Your own mix. We remember it when you try the others.'})[settings.quality],cost:()=>({low:0,medium:1,high:2,ultra:3})[settings.quality]},
 shadows:{label:'Shadows',ic:'ghost',cost:3,o:ops(['off','Off'],['low','Low'],['medium','Medium'],['high','High'],['ultra','Ultra']),why:'How fine the sun\'s shadows are. Off makes everybody float a little.'},
 ao:{label:'Contact shadows',ic:'home',cost:2,o:ops(['off','Off'],['low','Low'],['high','High']),why:'The soft dark line where things touch (ambient occlusion).'},
 aa:{label:'Anti-aliasing',ic:'knife',cost:1,o:ops(['off','Off'],['fxaa','FXAA'],['smaa','SMAA'],['smaaultra','SMAA Ultra']),why:'No jagged edges. FXAA is quick and soft, SMAA stays sharp.'},
 effects:{label:'Particles',ic:'flame',cost:1,o:ops(['low','Few'],['medium','Medium'],['high','All']),why:'Sparks, stuffing, smoke and stars.'},
 bloom:{label:'Glow',ic:'bolt',f:pct,st:.1,cost:1,why:'Bright things shine past their edges (bloom).'},
 dof:{label:'Depth of field',ic:'target',cost:2,why:'Soft focus past the edge of the arena. Where you fight stays sharp.'},
 speedBlur:{label:'Speed blur',ic:'dash',f:pct,st:.1,cost:1,why:'The edges streak when you dash.'},
 sharpen:{label:'Sharpening',ic:'knife',f:pct,st:.05,cost:0,why:'Makes fine detail crisper. Good together with a lower scale.'},
 vignette:{label:'Dark corners',ic:'eye',f:pct,st:.05,cost:0,why:'Slightly darker corners, like a photo (vignette).'}};
for(const [k,label,ic,why,test] of[['master','Everything','sound','All sound together.',pop],['sfx','Fight','gun','Shots, steps, bangs and squeaks.',pop],['music','Music','music','The songs in the menu and in the match.'],['ui','Menus','cards','Clicks, cards and the announcer.']])
 K['vol_'+k]={label,ic,f:pct,st:.05,lim:[0,1],def:VOL[k],get:()=>volumes[k],set:v=>{setVolume(k,v);test?.()},why};
/** Build the row of one knob. Every row knows how to show itself again when something else changed it. */
function knob(k){const d=K[k],get=d.get||(()=>settings[k]),set=v=>{(d.set||(v=>put(k,v)))(v);refresh(k)},def=()=>d.def??(PART.includes(k)&&PRESETS[settings.quality]||DEFAULTS)[k],lim=d.lim||LIMIT[k],sub=d.sub?.(),o={label:d.label,icon:d.ic,sub,value:get(),onChange:set,class:'st-r'};
 const r=d.o?stepper({...o,options:typeof d.o==='function'?d.o():d.o,wrap:d.o.length===2}):lim?slider({...o,min:lim[0],max:lim[1],step:d.st,format:d.f}):toggle(o);
 const mark=lim&&!d.o&&h('i.st-def');if(mark)r.querySelector('.sp-track').append(mark);
 r.dataset.k=k;r.get=get;Object.defineProperty(r,'def',{get:def});r.again=()=>{if(r.value!==get())r.set(get());if(mark)mark.style.setProperty('--d',(def()-lim[0])/(lim[1]-lim[0]));r.classList.toggle('st-mine',get()!==def()&&k!=='win');const off=!!d.off?.();r.setAttribute('aria-disabled',off)};
 r.word=v=>d.o?(typeof d.o==='function'?d.o():d.o).find(p=>p.value===v)?.label||String(v):lim?d.f(v):v?'On':'Off';r.reset=()=>{const v=def();if(get()===v)return false;(d.set||(v=>put(k,v)))(v);refresh(k);return true};R[k]=r;r.again();return r}
function refresh(k){for(const n in R)R[n].again();if(now===k||now===null)explain(k);if(k==='resolution'||k==='resScale'||k==='quality')setTimeout(facts,320)}
/** The plate below the list: what is it, what does it cost, what was it before you touched it. */
function explain(k){if(!card)return;now=k;const d=K[k],r=R[k],m=KEYS.find(m=>'key_'+m[0]===k);let c=d?.cost;if(typeof c==='function')c=c();const why=typeof d?.why==='function'?d.why():d?.why;
 card.hidden=!(d&&r||m);if(card.hidden)return;if(m){card.replaceChildren(h('b',m[0]),h('p',m[3]));return}
 const undo=k!=='win'&&r.get()!==r.def&&button({label:'Reset',icon:'restart',size:'sm',key:{kb:'X',pad:'X'},onClick:()=>undoOne()});if(undo){undo.removeAttribute('data-f');undo.tabIndex=-1;undo.classList.add('st-undo')}
 card.replaceChildren(...[h('b',d.label),undo,h('p',why),h('small',c!=null&&h('span.st-cost','Costs speed: '+COST[c].toLowerCase(),h('span',[1,2,3].map(n=>h('i',{class:n<=c?c>2?'on hot':'on':''})))),k!=='win'&&h('span','Default: '+r.word(r.def)))].filter(Boolean))}
function undoOne(){const r=R[now];if(!r)return false;bus.emit('ui',{name:r.reset()?'back':'error'});replay(r,'sp-no');r.focus({preventScroll:true});return true}
/** VSync only changes when the app starts again: offer that right under the row. */
function again(){if(!R.vsync||body.querySelector('.st-again'))return;const b=button({label:'Restart now',sub:'VSync changes with the next start',icon:'restart',kind:'primary',class:'st-again',onClick:()=>desk()?.restart?.()});if(!desk()?.restart)b.set({label:'Close and start the game again',disabled:true});R.vsync.after(b)}
const head=t=>h('div.st-h',t),list=(...a)=>h('div.st-grid',a.map(k=>typeof k==='string'?k[0]==='#'?head(k.slice(1)):knob(k):k));
const PAGES={
 game(){const d=G.input?.device,pad=padSeen||d==='pad',t=d==='touch'||phone;return list('textSize','shake','numbers',(pad||t)&&'aimAssist',(pad||t)&&'rumble',!t&&'#Buttons',!t&&'sprint',!t&&'toggleAim',!t&&'toggleCrouch',t&&'sprint',wipe())},
 controls(){const d=G.input?.device,pad=padSeen||d==='pad',t=d==='touch'||phone;return list(!t&&'sens',pad&&'padSens',t&&'touchSens','aimSens','invertY',!t&&'rawMouse',wipe(),!t&&'#What the buttons do',!t&&keys())},
 display(){info=h('div.st-plate');queueMicrotask(facts);return list(info,'win','resolution','resScale','adaptive','adaptiveMin','frameRate','vsync','#View','fov','splitLayout','brightness','contrast','saturation','showFps',wipe())},
 graphics:()=>list('quality','#One by one','shadows','ao','aa','effects','bloom','dof','#Taste','speedBlur','sharpen','vignette',wipe()),
 sound:()=>list('vol_master','vol_sfx','vol_music','vol_ui',wipe()),
 news:()=>h('div.st-news'),credits};
const OLD={aim:'controls',video:'graphics',keys:'controls',settings:null};
/** The last row of a page puts the whole page back. */
const wipe=()=>button({label:'Reset this page',icon:'restart',kind:'ghost',size:'sm',onClick:()=>{let n=0;for(const k in R)if(k!=='win'&&R[k].reset())n++;toast({text:n?'Back to our defaults':'Nothing to reset',sub:n?n+(n===1?' change undone':' changes undone'):'',icon:'restart'})}});
// with a gamepad, or in the app (it opens no web pages), a link would swallow the press without a word: there it is plain text with its address
const dead=()=>!!desk()||G.input?.device==='pad';
const link=(t,u)=>dead()?h('span',t):focusable(h('a',{href:u,target:'_blank',rel:'noopener noreferrer'},t),{sfx:'none'});
// the music line is the exact wording its licence asks for (Unreal game, docs/reference/MUSIC.md): do not shorten it
function credits(){const row=e=>dead()?focusable(e,{sfx:'none'}):e,by=(n,w,l,u)=>row(h('div.st-by',h('b',link(n,u)),h('small',w+', '+l+(dead()?', '+u.replace(/^https:\/\//,''):''))));return h('div.st-cred',
 row(h('div.st-song',h('i'),h('div',h('b','Music'),h('p','"Lobby Time", "Raving Energy", "Shiny Tech" and "Brain Dance" by Kevin MacLeod (',link('incompetech.com','https://incompetech.com'),'), licensed under Creative Commons: By Attribution 4.0, ',link('http://creativecommons.org/licenses/by/4.0/','https://creativecommons.org/licenses/by/4.0/')),h('small','Changes: silence at the ends cut off, volume evened out, re-encoded.')))),
 h('div.st-grid',by('Recorded sounds','Kenney','CC0 1.0','https://kenney.nl'),by('Fredoka','The Fredoka Project Authors','Open Font License 1.1','https://openfontlicense.org'),
  by('Lilita One','Juan Montoreano','Open Font License 1.1','https://openfontlicense.org'),by('three.js','three.js authors','MIT','https://threejs.org'),
  by('postprocessing','Raoul van R\u00fcschen','Zlib','https://github.com/pmndrs/postprocessing'),by('n8ao','N8python','CC0 1.0','https://github.com/N8python/n8ao'),
  by('three-mesh-bvh','Garrett Johnson','MIT','https://github.com/gkjohnson/three-mesh-bvh')))}
// action, keyboard, gamepad, what it does
const KEYS=[['Move',['W','A','S','D'],'LS','Run around. You never have to stand still to shoot.'],['Look',['mouse'],'RS','Turn your head.'],['Jump',['Space'],'A','Again in the air for a second jump. Off a wall you jump further.'],['Sprint',['Shift'],'L3','Faster. Along a wall you keep running on the wall.'],['Crouch, slide',['Ctrl','C'],'B','While you run it is a slide. Downhill it gets faster and faster.'],['Dash',['Q'],'RB','A quick burst the way you are going, every 3 seconds.'],['Shield',['E','F'],'LB','Throws shots back for a moment. Face them. F also takes guns and opens doors.'],
 ['Shoot',['Left','mouse'],'RT','One press, one shot. Automatic guns keep going.'],['Aim',['Right','mouse'],'LT','Closer and steadier. With melee weapons you block.'],['Knife',['V'],'R3','For when they stand right in front of you.'],['Reload',['R'],'X','It also happens by itself when you are empty.'],['Swap weapon',['1','to','9','Wheel'],'Y','The next gun you carry.'],['Weapons and cards',['Tab'],'View','In the Playground you take what you like. In a match you only read.'],['Pause',['Esc'],'Menu','Stops the game for everybody.']];
const SONY={A:'Cross',B:'Circle',X:'Square',Y:'Triangle',LB:'L1',RB:'R1',LT:'L2',RT:'R2',View:'Share',Menu:'Options'},NIN={A:'B',B:'A',X:'Y',Y:'X',LB:'L',RB:'R',LT:'ZL',RT:'ZR',View:'-',Menu:'+'};
function padcap(n){const k=G.input?.kind,t=k==='sony'?SONY[n]||n:k==='nintendo'?NIN[n]||n:n,c=k==='xbox'||!k?{A:'#5fb548',B:'#e0523f',X:'#3f86d8',Y:'#e8a821'}[n]:null;return h('kbd.sp-key.sp-key--pad',{class:c?'sp-key--round':'',style:c?{'--kc':c}:{}},h('span',t))}
function keys(){return[h('div.st-key.top',h('b'),h('span',icon('mouse')),h('span',icon('pad'))),...KEYS.map(([a,k,p])=>{const r=focusable(h('div.st-key',h('b',{style:{fontWeight:600}},a),h('span',k.map(t=>t==='to'?h('i','to'):keycap(t))),h('span',padcap(p))),{sfx:'none'});r.dataset.k='key_'+a;return r})]}
function draw(p=page){page=p;R={};now=null;info=null;news.unmount();const n=PAGES[p]();n.classList.add('st-page');if(p!=='news')n.classList.add('sp-scroll');body.replaceWith(n);body=n;
 const f=n.querySelector('[data-k]');explain(f?.dataset.k);if(p==='news'){news.mount(n,{root:setEl,scope:()=>sScope});tabBar.querySelector('.st-dot')?.remove()}
 if(sScope&&document.documentElement.dataset.nav==='keys'&&!tabBar.contains(document.activeElement))(n.querySelector('[data-f]')||tabBar.querySelector('.on')).focus({preventScroll:true});if(R.vsync&&left!==null&&left!==settings.vsync)again()}
/** Open the settings over whatever is showing (main menu, pause screen). tab: 'game' | 'controls' | 'display' | 'graphics' | 'sound' | 'news' | 'credits'. */
export function openSettings(tab){if(!root)return;tab=PAGES[tab]?tab:OLD[tab];if(open(setEl)){if(tab)tabBar._go?.(tab);return}if(tab)page=tab;setEl?.remove();left??=settings.vsync;
 body=h('div');card=h('div.st-tell');tabBar=tabs({items:[['game','Game','play'],['controls','Controls','pad'],['display','Display','grow'],['graphics','Graphics','eye'],['sound','Sound','sound'],['news','News','star'],['credits','Credits','heart']].map(([value,label,icon])=>({value,label,icon})),value:page,onChange:draw});
 tabBar._go=v=>{tabBar.set(v);draw(v)};
 const box=panel({title:'Settings',icon:'gear',class:'st-set',screws:false},tabBar,body,card);box.append(button({icon:'close',title:'Close',class:'st-x',sfx:'back',onClick:closeSettings}));box.querySelector('.st-x').removeAttribute('data-f');
 setEl=h('div.sp-screen.st',{onpointerdown(e){if(e.target===setEl)setTimeout(closeSettings)}},box);
 setEl.addEventListener('focusin',e=>{const k=e.target.closest?.('[data-k]')?.dataset.k;if(k&&k!==now)explain(k)});
 let rest=0;setEl.addEventListener('pointerover',e=>{clearTimeout(rest);if(e.pointerType!=='mouse')return;const k=e.target.closest?.('[data-k]')?.dataset.k;if(k&&k!==now)rest=setTimeout(()=>{if(setEl&&R[k]||k.startsWith('key_'))explain(k)},160)});   // the mouse rests on a row: explain that one (passing over it on the way to Reset does not)
 root.append(setEl);draw();if(pauseEl)pauseEl.style.visibility='hidden';show(setEl);bus.emit('sheet',{el:box});look();news.fresh().then(n=>{if(n&&setEl&&page!=='news')tabBar.children[6]?.append(h('i.st-dot'))}).catch(()=>{});
 sScope=focusScope(setEl,{first:body.querySelector('[data-f]')||tabBar.querySelector('.on'),tabs:tabBar,back(){if(!(page==='news'&&news.back()))closeSettings()},
  key(e){if(/^(KeyX|Minus|Delete|Backspace)$/.test(e.code)&&!e.repeat)return undoOne();if(page==='news'&&news.key(e))return true;return false}})}
export function closeSettings(){if(!setEl)return;const e=setEl;setEl=null;news.unmount();info=null;card=null;R={};if(pauseEl)pauseEl.style.visibility='';sScope?.release();sScope=null;bus.emit('sheet',{el:null});hide(e).then(()=>e.remove())}

// ---------------------------------------------------------------- wiring
export function init(r){root=r;document.head.append(h('style',CSS));
 fps=h('div.st-fps.sp-num.sp-outline',{hidden:!settings.showFps});hint=h('div.st-hint.sp-chip',{hidden:true},icon('mouse'),'Click to look around');
 clicker=focusable(h('div.sp-screen.st.st-click',{hidden:true},h('span.st-mouse',icon('mouse')),h('div.sp-title','Click to play')),{click:go,sfx:'confirm'});r.append(fps,hint,clicker);
 bus.on('pause',e=>{if(e?.on)openPause(e.seat);else closeAll()});bus.on('menu',()=>{closeAll();fps.hidden=true});bus.on('play',()=>{closeAll();fps.hidden=!settings.showFps});bus.on('matchend',closeAll);bus.on('opensettings',e=>openSettings(e?.tab));
 // somebody else (the desktop app's command line, the bench) wrote settings.quality: bring the single values along before the engine reads them
 bus.on('settings',()=>{if(settings.quality!==step){step=settings.quality;if(PRESETS[step])Object.assign(settings,PRESETS[step])}});
 for(const n of['resize','fullscreenchange'])addEventListener(n,()=>{if(R.win)setTimeout(()=>{R.win?.again();facts()},200)});
 // everybody's own gamepad settings sit down with them; somebody left alone is back on the settings of the menu
 bus.on('join',e=>{for(const s of G.seats)if(s.device.kind==='pad')s.prefs=prefsOf(s)});bus.on('leave',e=>{e.seat.prefs=null;if(G.seats.length<2)G.seats[0].prefs=null});
 bus.on('device',e=>{if(e.device==='pad'&&G.phase==='menu')setDevice('pad','keys');                     // a pad woke up in the menu: show where the ring is, before its next press does something
  if(e.device==='pad'&&!padSeen){padSeen=true;if(setEl&&(page==='game'||page==='controls')){const k=document.activeElement?.dataset?.k;draw();(k&&body.querySelector(`[data-k="${k}"]`)||body.querySelector('[data-f]'))?.focus({preventScroll:true})}}})}
let frames=0,since=0,lost=0;
export function update(dt){if(!root)return;const i=G.input;
 if(pauseEl&&!setEl){const v=root.classList.contains('pg-open')||root.querySelector('.seat[data-shelf]')?'hidden':'';if(pauseEl.style.visibility!==v)pauseEl.style.visibility=v}   // the weapon book lies on top
 // the browser refused the mouse (it does for a second after Esc, or after a long load): say what to do
 lost=i&&inFight()&&!G.paused&&!G.draft&&i.want&&!i.locked&&!i.free&&i.device==='keyboard'?lost+dt:0;const need=lost>1.3;if(hint.hidden===need)hint.hidden=!need;
 if(!settings.showFps)return;look();frames++;const t=performance.now();if(t-since>500){const f=Math.round(frames*1000/(t-since));if(since&&t-since<2000)count(f);frames=0;since=t}}
function count(f){const s=screenHz(),want=Math.min(s.hz||60,{30:30,60:60,120:120}[settings.frameRate]||999);fps.replaceChildren(h('b',f+' fps'),h('small',(s.hz?s.hz+' Hz screen, ':'')+gpu()));fps.classList.toggle('bad',f<want*.85)}
/** view.html?kind=ui&file=settings&state=pause | rounds | sofa | click | game | controls | display | graphics | sound | news | credits | pad | tv30 */
export async function preview(state){G.phase='play';G.input={device:state==='pad'?'pad':'keyboard',kind:'xbox'};
 if(state==='pause'||state==='rounds'||state==='sofa'){G.mode=state==='pause'?'practice':'rounds';G.me={isMe:true,kos:4,cards:state==='rounds'?['BiggerMag','BiggerMag','Vampire','Jetpack','QuickHands','FastFeet']:[]};G.match={target:10,table:()=>[{isMe:false,rank:1},{isMe:true,rank:2}]};G.paused=true;await (await import('./draft.js')).init(h('div'));const s=state==='sofa'?join({kind:'pad',pad:1}):null;openPause(s);if(s&&/mine/.test(location.hash))[...pauseEl.querySelectorAll('.sp-btn')].find(b=>/My gamepad/.test(b.textContent))?.click();return}
 if(state==='click'){show(clicker);return}
 if(state==='tv30'){hz=30;gpuName='NVIDIA GeForce RTX 2070'}settings.showFps=true;fps.hidden=false;count(60);if(state==='pad'){padSeen=true;document.documentElement.dataset.device='pad';document.documentElement.dataset.nav='keys'}openSettings(state==='pad'?'game':state==='tv30'?'display':state||'game')}
