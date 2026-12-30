// Pause screen, settings screen, "click to play" plate and the fps counter. Exports the live `settings` object (saved in the browser).
import {bus,load,save} from '../util.js';import {G} from '../game/state.js';import {volumes,setVolume,playFn} from '../audio.js';
import {h,icon,button,stepper,slider,toggle,tabs,panel,keycap,hints,focusable,focusScope,show,hide,replay} from './kit.js';

const phone=matchMedia?.('(hover:none) and (pointer:coarse)').matches;
/** input.js reads the first two lines, camera.js fov and shake, engine.js quality and resScale, fx/hits.js numbers. */
export const DEFAULTS={sens:1,aimSens:1,padSens:1,touchSens:1,invertY:false,aimAssist:1,rumble:true,
 toggleCrouch:false,toggleSprint:false,toggleAim:false,autoSprint:false,rawMouse:true,
 fov:100,shake:1,quality:phone?'medium':'high',frameRate:'60',resScale:1,dof:true,numbers:true,showFps:false};
const VOL={master:.8,sfx:.9,music:.5,ui:.8},LIMIT={sens:[.1,4],aimSens:[.2,2],padSens:[.3,2.5],touchSens:[.3,2.5],aimAssist:[0,1],fov:[70,120],shake:[0,1],resScale:[.5,1.5]};
/** Saved values, but only the ones that still make sense (right type, inside the range). */
export const settings=(()=>{const s={...DEFAULTS},o=load('settings',{})||{};for(const k in s){const v=o[k];if(typeof v!==typeof s[k]||(typeof v==='number'&&!Number.isFinite(v)))continue;s[k]=LIMIT[k]?Math.min(LIMIT[k][1],Math.max(LIMIT[k][0],v)):v}
 if(!['low','medium','high','ultra'].includes(s.quality))s.quality=DEFAULTS.quality;if(!['60','display','120','max'].includes(s.frameRate))s.frameRate='60';return s})();
G.settings=settings;
let wait=0;const tell=()=>{clearTimeout(wait);wait=setTimeout(()=>bus.emit('settings',{}),140)};   // the engine rebuilds its buffers on every `settings`: once per change, not once per slider step
function put(k,v){settings[k]=v;save('settings',settings);if(k==='fov')lookAgain();if(k==='showFps')fps.hidden=!v;tell()}
/** The camera stands still while paused; wake it for one frame so a new field of view shows at once. */
function lookAgain(){if(G.paused&&G.rig&&G.me)try{G.rig.update(1/60)}catch{}}

const CSS=`
.st{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;gap:1.6rem;padding:1.6rem 1rem 3rem}
.st-pause{z-index:50}.st.sp-dim{transition:background-color .2s}
.st::before{content:"";position:absolute;inset:0;background:radial-gradient(120% 100% at 50% 40%,rgba(46,34,20,.42),rgba(30,22,14,.76));transition:opacity .18s;pointer-events:none}
.st.peek::before{opacity:0}.st>*{position:relative}
.st-foot{position:absolute!important;left:0;right:0;bottom:.9rem;display:flex;justify-content:center}
.st-menu{width:23rem}.st-menu .sp-panel-body{gap:.75rem}.st-menu .sp-cap{justify-content:flex-start}.st-menu .sp-btn--lg .sp-cap{justify-content:center}
.st-menu .sp-plate{font-size:2.1rem;top:-1.5rem}.st-menu.has-title{padding-top:2.7rem}
.st-place{display:flex;align-items:center;gap:.6rem;margin-bottom:.1rem;padding:.1rem .2rem;font-weight:600;color:var(--ink-soft)}.st-place b{font:400 1.7rem/1 var(--num);color:var(--ink)}.st-place .sp-ico{color:#c27a0e;font-size:1.3rem}
.st-cards{width:25rem}.st-list{display:flex;flex-direction:column;gap:.45rem;max-height:min(23rem,calc(100vh - 13rem));margin:0 -.5rem 0 0;padding:.1rem .5rem .2rem 0}
.st-card{position:relative;display:flex;align-items:center;gap:.75rem;min-height:3.9rem;padding:.35rem .8rem .4rem .4rem;border-radius:var(--r-m);background:#f6e2bb;box-shadow:inset 0 .14rem .16rem rgba(130,84,20,.24),0 .09rem 0 #fffdf6}
.st-pic{position:relative;flex:none;width:3.3rem;height:3.3rem;border-radius:.8rem;display:grid;place-items:center;font-size:1.5rem;color:#fff1d6;background:radial-gradient(circle at 38% 25%,color-mix(in srgb,var(--c),#fff 45%),var(--c) 72%);box-shadow:inset 0 .1rem 0 rgba(255,255,255,.5),0 .2rem 0 color-mix(in srgb,var(--c),#000 42%)}
.st-pic canvas.ready~.sp-ico{display:none}.st-pic canvas{position:absolute;inset:-.1rem;width:3.5rem;height:3.5rem}
.st-card b{display:block;font:400 1.08rem/1.15 var(--num)}.st-card small{display:block;font-size:.84rem;line-height:1.2;color:var(--ink-soft);white-space:pre-line}
.st-n{margin-left:auto;padding:.2rem .5rem .25rem;border-radius:.6rem;background:var(--ink);color:var(--amber);font:400 1.05rem/1 var(--num)}
.st-set{width:min(56rem,calc(100vw - 2rem))}.st-set>.sp-panel-body{gap:.7rem}
.st-page{height:min(21.4rem,calc(100vh - 15.5rem));margin:0 -.7rem;padding:.35rem .7rem}
.st-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.55rem 1.1rem;align-content:start}
.st-grid .sp-stepper .sp-row-ctl{width:12.4rem}.st-grid .sp-track{width:9.8rem}
.st-grid .sp-row{min-height:3.35rem}
@media (min-height:593px) and (min-aspect-ratio:1/1){.st-one{grid-template-columns:1fr;gap:.5rem}.st-one .sp-row{min-height:3.02rem}.st-one .sp-row .sp-row-ctl{width:30rem;justify-content:flex-end}.st-one .sp-stepper .sp-row-ctl{justify-content:space-between}.st-one .sp-track{flex:1;width:auto}.st-one.st-seven{gap:.28rem}.st-seven .sp-row{min-height:2.32rem;padding-top:0;padding-bottom:0}}
.st-two{display:flex;align-items:flex-start;gap:1.6rem}
.st-h{grid-column:1/-1;margin:.35rem .3rem -.1rem;font:400 1.1rem/1 var(--num);color:#8a5a14}.st-h:first-child{margin-top:0}
.st-end{display:flex;align-items:center;justify-content:space-between;gap:1rem;margin-top:.1rem}.st-end .sp-btn--primary{min-width:11rem}
.st-keys{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.4rem 1.1rem;align-content:start}
.st-key{display:grid;grid-template-columns:1fr 9.4rem 4.6rem;align-items:center;min-height:2.32rem;padding:.1rem .7rem .1rem .95rem;border-radius:.85rem;background:#f6e2bb;box-shadow:inset 0 .12rem .14rem rgba(130,84,20,.22),0 .09rem 0 #fffdf6;font-weight:600;white-space:nowrap}
.st-key>span{display:flex;gap:.35rem;align-items:center;justify-content:center;font-size:1.02rem}.st-key i{font-style:normal;font-weight:500;font-size:.8rem;color:var(--ink-soft)}
.st-key.top{background:none;box-shadow:none;min-height:1.5rem;color:#8a5a14;font-size:1rem}.st-key.top .sp-ico{font-size:1.35rem;color:#a87832}
.st-song{display:flex;gap:1.1rem;align-items:center;padding:.6rem 1.2rem .65rem .95rem;border-radius:1.1rem;background:linear-gradient(#4a515f,#343a45 45%);color:var(--cream-hi);box-shadow:inset 0 .11rem 0 rgba(255,255,255,.22),0 .24rem 0 #1b1f27}
.st-song>i{flex:none;width:5rem;height:5rem;border-radius:50%;background:radial-gradient(circle,#2e333d 0 7%,#ffb52e 8% 33%,#c9831a 34% 36%,transparent 37%),conic-gradient(from 20deg,#fff3 0 6%,transparent 12% 50%,#fff3 56%,transparent 62%),repeating-radial-gradient(circle,#1d2027 0 .1rem,#333945 .12rem .2rem);box-shadow:0 .18rem 0 #12141a;animation:st-turn 1.8s linear infinite}@keyframes st-turn{to{transform:rotate(1turn)}}
.st-song b{display:block;margin-bottom:.25rem;font:400 1.3rem/1.1 var(--num);color:var(--amber)}.st-song p{margin:0;font-weight:500;font-size:1rem;line-height:1.35;overflow-wrap:anywhere}.st-song small{display:block;margin-top:.3rem;font-size:.86rem;opacity:.78}
.st-cred a{color:inherit;text-decoration:underline;text-underline-offset:.16em;border-radius:.3rem;position:relative}.st-cred .st-grid{margin-top:.75rem;gap:.42rem 1.1rem}
.st-by{display:flex;flex-direction:column;justify-content:center;min-height:2.6rem;padding:.16rem .95rem .22rem;border-radius:.95rem;background:#f6e2bb;box-shadow:inset 0 .12rem .14rem rgba(130,84,20,.22),0 .09rem 0 #fffdf6}.st-by b{font-weight:600;line-height:1.15}.st-by b a{text-decoration-color:rgba(46,51,61,.35)}.st-by small{font-size:.84rem;line-height:1.15;color:var(--ink-soft)}
.st-click{z-index:48;cursor:pointer;flex-direction:column;gap:1.1rem}.st-click .sp-title{font-size:3.4rem}.st-click .st-mouse{font-size:4.6rem;color:var(--cream-hi);filter:drop-shadow(0 .3rem 0 var(--ink-deep));animation:st-nod 1s ease-in-out infinite alternate}
@keyframes st-nod{to{transform:translateY(-.5rem) rotate(4deg)}}
.st-hint{position:fixed;left:50%;top:62%;translate:-50% 0;z-index:44;font-size:1.25rem;pointer-events:none}
.st-fps{position:fixed;right:max(.6rem,env(safe-area-inset-right));top:.4rem;z-index:45;font-size:1.05rem;pointer-events:none;color:var(--cream-hi)}.st-fps.bad{color:#ff9d7e}
@media (max-height:592px){.st{padding:1.5rem .6rem .6rem}.st-grid .sp-row{min-height:2.9rem}.st-foot{display:none}.st-page{height:calc(100vh - 14.6rem)}.st-list{max-height:calc(100vh - 9rem)}.st-menu .sp-panel-body{gap:.55rem}.st-menu .sp-btn--lg .sp-cap{min-height:3.4rem;font-size:1.7rem}}
@media (max-aspect-ratio:1/1){.st-two{flex-direction:column}.st-grid,.st-keys{grid-template-columns:1fr}.st-cards{width:min(23rem,92vw)}.st-list{max-height:30vh}.st-set .sp-tab span:not(.sp-ico){font-size:.85rem}}
@media (prefers-reduced-motion:reduce){.st-click .st-mouse,.st-song>i{animation:none}}`;

let root,fps,hint,clicker,pauseEl,setEl,pScope,sScope,cScope,page='aim',body,tabBar,peekT=0,padSeen=false;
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
function sure(o,ask){let t=0;const b=button({...o,onClick(){if(G.mode!=='rounds'||t){clearTimeout(t);t=0;o.onClick();return}
 b.set({label:ask});replay(b,'sp-no');t=setTimeout(()=>{t=0;b.set({label:o.label})},2600)}});return b}
const TH=['','1st','2nd','3rd'];
function place(){if(G.mode!=='rounds'||!G.me)return null;const t=G.match?.table?.()||[],r=t.find(x=>x.isMe)?.rank||1,n=G.match?.target||10;
 return h('div.st-place',icon('trophy'),h('b',TH[r]||r+'th'),h('span',`${G.me.kos||0} of ${n} knockouts`))}
function cardList(){const n=new Map();for(const id of G.me?.cards||[])n.set(id,(n.get(id)||0)+1);if(!n.size)return null;
 const list=h('div.st-list.sp-scroll'),p=panel({title:'Your cards',icon:'cards',class:'st-cards'},list);
 Promise.all([import('./draft.js'),import('./cardpics.js')]).then(([d,pics])=>{for(const [id,c] of n){const i=d.cardInfo(id);let art=null;try{art=i.weapon?pics.weaponImage(i.weapon,128):pics.cardImage(id,128)}catch{}
  list.append(h('div.st-card',h('span.st-pic',{style:{'--c':i.c}},art,icon(i.weapon?'gun':'star')),h('span',h('b',i.name),h('small',i.desc)),c>1&&h('span.st-n','x'+c)))}}).catch(e=>console.warn('pause cards',e.message));return p}
function openPause(){if(open(pauseEl))return;closeAll();
 const first=button({label:'Resume',icon:'play',kind:'primary',size:'lg',wide:true,onClick:resume});
 const cards=cardList();if(cards)focusable(cards.querySelector('.st-list'),{sfx:'none',adjust:null});
 pauseEl=h('div.sp-screen.st.st-pause',h('div.st-two',panel({title:'Paused',icon:'pause',class:'st-menu'},place(),first,
   button({label:'Settings',icon:'gear',wide:true,onClick:()=>openSettings()}),
   sure({label:'Restart',icon:'restart',wide:true,onClick:restart},'Lose this match?'),
   sure({label:'Leave',icon:'home',kind:'danger',wide:true,sfx:'back',onClick:leave},'Leave the match?')),
  cards),h('div.st-foot',hints([[{kb:'Enter',pad:'A'},'Select'],[{kb:'Esc',pad:'B'},'Resume']])));
 const list=pauseEl.querySelector('.st-list');root.append(pauseEl);show(pauseEl);
 pScope=focusScope(pauseEl,{first,back:resume,key(e){const d=e.code==='ArrowDown'||e.code==='KeyS'?1:e.code==='ArrowUp'||e.code==='KeyW'?-1:0;if(!d||!list||document.activeElement!==list)return false;const o=list.scrollTop;list.scrollTop+=d*70;return list.scrollTop!==o||list.scrollHeight>list.clientHeight}})}
// `play` and `menu` change the phase first, so the un-pause that follows (music, sounds) cannot start the old match again for a moment
function restart(){const o={...G.playOpts};closeAll();bus.emit('play',o);bus.emit('pause',{on:false})}
function leave(){closeAll();bus.emit('menu',{});bus.emit('pause',{on:false})}

// ---------------------------------------------------------------- settings
const x=v=>v.toFixed(2).replace(/0$/,''),pct=v=>Math.round(v*100)+'%';
const S=(k,label,ic,min,max,step,format,o={})=>slider({label,icon:ic,min,max,step,value:settings[k],format,...o,onChange:v=>{put(k,v);o.then?.()}});
const T=(k,label,ic,sub)=>toggle({label,icon:ic,sub,value:settings[k],onChange:v=>put(k,v)});
const HOLD=(k,label,ic)=>stepper({label,icon:ic,options:[{value:false,label:'Hold'},{value:true,label:'Tap'}],value:settings[k],onChange:v=>put(k,v)});
/** Clear the dark layer for a moment so the change is visible in the game behind. */
function peek(){if(!setEl||!inFight())return;setEl.classList.add('peek');clearTimeout(peekT);peekT=setTimeout(()=>setEl?.classList.remove('peek'),900)}
const V=(k,label,ic,test)=>slider({label,icon:ic,min:0,max:1,step:.05,value:volumes[k],format:pct,onChange:v=>{setVolume(k,v);test?.()}});
let popT=0;const pop=()=>{const t=performance.now();if(t-popT<170)return;popT=t;playFn(v=>v.sample('shot_zapper',{g:.7}).thump(.6,140,.14))};
const head=t=>h('div.st-h',t);
const PAGES={
 aim(){const dev=G.input?.device,pad=padSeen||dev==='pad',touch=dev==='touch'||phone;return h('div.st-grid',
  !touch&&S('sens','Mouse speed','mouse',.1,4,.05,x),pad&&S('padSens','Stick speed','pad',.3,2.5,.05,x),touch&&S('touchSens','Swipe speed','target',.3,2.5,.05,x),
  S('aimSens','Speed while aiming','target',.2,2,.05,x),(pad||touch)&&S('aimAssist','Aim help','magnet',0,1,.1,pct),
  T('invertY','Invert up and down','restart'),!touch&&!pad&&T('rawMouse','Ignore system mouse speed','mouse'),(pad||touch)&&T('rumble','Vibration','pad'),
  !touch&&head('Buttons'),!touch&&HOLD('toggleAim','Aim','eye'),!touch&&HOLD('toggleCrouch','Crouch','down'),
  !touch&&stepper({label:'Sprint',icon:'speed',options:[{value:'hold',label:'Hold'},{value:'tap',label:'Tap'},{value:'auto',label:'Always'}],value:settings.autoSprint?'auto':settings.toggleSprint?'tap':'hold',onChange:v=>{settings.toggleSprint=v==='tap';put('autoSprint',v==='auto')}}),
  touch&&T('autoSprint','Always sprint','speed'))},
 video(){return h('div.st-grid.st-one.st-seven',S('fov','Field of view','eye',70,120,1,v=>v+'\u00b0',{then:peek}),
  stepper({label:'Quality',icon:'star',wrap:false,options:[['low','Low'],['medium','Medium'],['high','High'],['ultra','Ultra']].map(([value,label])=>({value,label})),value:settings.quality,onChange:v=>{put('quality',v);peek()}}),
  stepper({label:'Frame rate',icon:'clock',wrap:false,options:[['60','60, steady'],['120','120'],['display','Same as screen'],['max','No limit']].map(([value,label])=>({value,label})),value:settings.frameRate,onChange:v=>put('frameRate',v)}),
  S('resScale','Sharpness','grow',.5,1.5,.05,pct,{sub:'Lower runs faster',then:peek}),S('shake','Camera shake','boom',0,1,.1,pct),
  T('dof','Depth of field','target','Soft focus past the edge'),T('numbers','Damage numbers','bolt'),T('showFps','Show frame rate','clock'))},
 sound(){return h('div.st-grid.st-one',V('master','Everything','sound',pop),V('sfx','Fight','gun',pop),V('music','Music','music'),V('ui','Menus','cards'))},
 keys,credits};
const link=(t,u)=>focusable(h('a',{href:u,target:'_blank',rel:'noopener noreferrer'},t),{sfx:'none'});
// the music line is the exact wording its licence asks for (Unreal game, docs/reference/MUSIC.md): do not shorten it
function credits(){const by=(n,w,l,u)=>h('div.st-by',h('b',link(n,u)),h('small',w+', '+l));return h('div.st-cred',
 h('div.st-song',h('i'),h('div',h('b','Music'),h('p','"Lobby Time", "Raving Energy", "Shiny Tech" and "Brain Dance" by Kevin MacLeod (',link('incompetech.com','https://incompetech.com'),'), licensed under Creative Commons: By Attribution 4.0, ',link('http://creativecommons.org/licenses/by/4.0/','https://creativecommons.org/licenses/by/4.0/')),h('small','Changes: silence at the ends cut off, volume evened out, re-encoded.'))),
 h('div.st-grid',by('Recorded sounds','Kenney','CC0 1.0','https://kenney.nl'),by('Fredoka','The Fredoka Project Authors','Open Font License 1.1','https://openfontlicense.org'),
  by('Lilita One','Juan Montoreano','Open Font License 1.1','https://openfontlicense.org'),by('three.js','three.js authors','MIT','https://threejs.org'),
  by('postprocessing','Raoul van R\u00fcschen','Zlib','https://github.com/pmndrs/postprocessing'),by('n8ao','N8python','CC0 1.0','https://github.com/N8python/n8ao'),
  by('three-mesh-bvh','Garrett Johnson','MIT','https://github.com/gkjohnson/three-mesh-bvh')))}
// action, keyboard, gamepad, 'practice only'
const KEYS=[['Move',['W','A','S','D'],'LS'],['Look',['mouse'],'RS'],['Jump',['Space'],'A'],['Sprint',['Shift'],'L3'],['Crouch, slide',['Ctrl','C'],'B'],['Dash',['Q'],'RB'],['Shield',['E','F'],'LB'],
 ['Shoot',['Left','mouse'],'RT'],['Aim',['Right','mouse'],'LT'],['Knife',['V'],'R3'],['Reload',['R'],'X'],['Swap weapon',['1','to','9','Wheel'],'Y'],['Playground',['Tab'],'View'],['Pause',['Esc'],'Menu']];
const SONY={A:'Cross',B:'Circle',X:'Square',Y:'Triangle',LB:'L1',RB:'R1',LT:'L2',RT:'R2',View:'Share',Menu:'Options'},NIN={A:'B',B:'A',X:'Y',Y:'X',LB:'L',RB:'R',LT:'ZL',RT:'ZR',View:'-',Menu:'+'};
function padcap(n){const k=G.input?.kind,t=k==='sony'?SONY[n]||n:k==='nintendo'?NIN[n]||n:n,c=k==='xbox'||!k?{A:'#5fb548',B:'#e0523f',X:'#3f86d8',Y:'#e8a821'}[n]:null;return h('kbd.sp-key.sp-key--pad',{class:c?'sp-key--round':'',style:c?{'--kc':c}:{}},h('span',t))}
function keys(){const row=([a,k,p])=>h('div.st-key',h('b',{style:{fontWeight:600}},a),h('span',k.map(t=>t==='to'?h('i','to'):keycap(t))),h('span',padcap(p))),top=()=>h('div.st-key.top',h('b'),h('span',icon('mouse')),h('span',icon('pad')));
 const n=KEYS.length/2,out=[top(),top()];for(let i=0;i<n;i++)out.push(row(KEYS[i]),row(KEYS[i+n]));return h('div.st-keys',out)}
const RESET={aim:['sens','aimSens','padSens','touchSens','invertY','aimAssist','rumble','rawMouse','toggleAim','toggleCrouch','toggleSprint','autoSprint'],video:['fov','quality','frameRate','resScale','shake','dof','numbers','showFps']};
function draw(p=page){page=p;const n=PAGES[p]();n.classList.add('st-page','sp-scroll');body.replaceChildren(n);setEl.querySelector('.st-reset').style.visibility=p==='keys'||p==='credits'?'hidden':''}
function reset(){if(page==='sound')for(const k in VOL)setVolume(k,VOL[k]);for(const k of RESET[page]||[])settings[k]=DEFAULTS[k];save('settings',settings);fps.hidden=!settings.showFps;lookAgain();tell();draw();replay(body,'sp-in')}
/** Open the settings over whatever is showing (main menu gear, pause screen). tab: 'aim' | 'video' | 'sound' | 'keys' | 'credits'. */
export function openSettings(tab){if(!root||open(setEl))return;if(PAGES[tab])page=tab;setEl?.remove();
 body=h('div');tabBar=tabs({items:[{value:'aim',label:'Aim',icon:'target'},{value:'video',label:'Picture',icon:'eye'},{value:'sound',label:'Sound',icon:'sound'},{value:'keys',label:'Controls',icon:'pad'},{value:'credits',label:'Credits',icon:'star'}],value:page,onChange:draw});
 setEl=h('div.sp-screen.st',panel({title:'Settings',icon:'gear',class:'st-set'},tabBar,body,h('div.st-end',button({label:'Reset this page',icon:'restart',kind:'ghost',size:'sm',class:'st-reset',onClick:reset}),button({label:'Done',icon:'check',kind:'primary',sfx:'back',onClick:closeSettings}))),
  h('div.st-foot',hints([[{kb:'Enter',pad:'A'},'Select'],[{kb:'Esc',pad:'B'},'Back']])));
 draw();root.append(setEl);if(pauseEl)pauseEl.style.visibility='hidden';show(setEl);sScope=focusScope(setEl,{first:body.querySelector('[data-f]')||tabBar.querySelector('.on'),tabs:tabBar,back:closeSettings})}
export function closeSettings(){if(!setEl)return;const e=setEl;setEl=null;if(pauseEl)pauseEl.style.visibility='';sScope?.release();sScope=null;hide(e).then(()=>e.remove())}

// ---------------------------------------------------------------- wiring
export function init(r){root=r;document.head.append(h('style',CSS));
 fps=h('div.st-fps.sp-num.sp-outline',{hidden:!settings.showFps});hint=h('div.st-hint.sp-chip',{hidden:true},icon('mouse'),'Click to look around');
 clicker=focusable(h('div.sp-screen.st.st-click',{hidden:true},h('span.st-mouse',icon('mouse')),h('div.sp-title','Click to play')),{click:go,sfx:'confirm'});r.append(fps,hint,clicker);
 bus.on('pause',e=>{if(e?.on)openPause();else closeAll()});bus.on('menu',closeAll);bus.on('play',closeAll);bus.on('matchend',closeAll);bus.on('opensettings',()=>openSettings());
 bus.on('device',e=>{if(e.device==='pad')padSeen=true;if(setEl&&(page==='aim'||page==='keys')&&(e.device==='pad'||e.device==='touch')){const n=body.contains(document.activeElement);draw();if(n)body.querySelector('[data-f]')?.focus({preventScroll:true})}})}
let frames=0,since=0,lost=0;
export function update(dt){if(!root)return;const i=G.input;
 // the browser refused the mouse (it does for a second after Esc, or after a long load): say what to do
 lost=i&&inFight()&&!G.paused&&!G.draft&&i.want&&!i.locked&&!i.free&&i.device==='keyboard'?lost+dt:0;const need=lost>1.3;if(hint.hidden===need)hint.hidden=!need;
 if(!settings.showFps)return;frames++;const t=performance.now();if(t-since>500){const f=Math.round(frames*1000/(t-since));if(since&&t-since<2000){fps.textContent=f+' fps';fps.classList.toggle('bad',f<50)}frames=0;since=t}}
/** view.html?kind=ui&file=settings&state=pause | rounds | click | aim | video | sound | keys | credits | pad */
export async function preview(state){G.phase='play';G.input={device:state==='pad'?'pad':'keyboard',kind:'xbox'};
 if(state==='pause'||state==='rounds'){G.mode=state==='rounds'?'rounds':'practice';G.me={isMe:true,kos:4,cards:state==='rounds'?['BiggerMag','BiggerMag','Vampire','Jetpack','QuickHands','FastFeet']:[]};G.match={target:10,table:()=>[{isMe:false,rank:1},{isMe:true,rank:2}]};G.paused=true;await (await import('./draft.js')).init(h('div'));openPause();return}
 if(state==='click'){show(clicker);return}
 settings.showFps=true;fps.hidden=false;fps.textContent='60 fps';if(state==='pad')document.documentElement.dataset.device='pad',document.documentElement.dataset.nav='keys';openSettings(state==='pad'?'aim':state||'aim')}
