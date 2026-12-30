// The toy shelf (Tab in Practice): every weapon and power-up, one click to hold it or stack it. The right side stays clear so you see the gun land in your hand.
import {bus,clamp} from '../util.js';
import {G,makeActor} from '../game/state.js';
import {WEAPONS,WEAPON_IDS} from '../weapons/index.js';
import {h,icon,button,stepper,tabs,panel,hints,keycap,focusable,focusScope,replay,bar,toast,RARITY_UI,TIER_UI} from './kit.js';
import {cardImage,weaponImage} from './cardpics.js';
import {cardEl} from './draft.js';
const M={};const opt=(k,p)=>import(p).then(m=>M[k]=m).catch(e=>console.warn('playground: '+p,e.message));   // soft: a broken game module must not kill the shelf
const LEVELS=[['easy','Easy'],['normal','Normal'],['hard','Hard'],['brutal','Brutal']],CHARS=['Bear','Cat','Bunny','Fox','Panda','Frog','Duck','Croc'];
const snd=(name,o)=>bus.emit('ui',{name,...o});

// ---------------------------------------------------------------- what a number means. [label, value from stats, unit, lower is better]
const pc=k=>s=>s[k]*100,of=k=>s=>s[k];
const FIELDS=[['Damage a shot',s=>s.damage*s.pellets,''],['Shots a second',s=>1/s.interval,''],['Magazine',of('mag'),''],['Reload',of('reload'),' s',1],['Spread',of('spread'),'°',1],['Aimed spread',s=>s.spread*s.adsSpread,'°',1],['Aim zoom',s=>1/s.zoom,'x'],['Bullet speed',s=>s.speed,' m/s'],['Bullet size',of('size'),'x'],
 ['Pellets',of('pellets'),''],['Bounces',of('bounces'),''],['Damage a bounce',pc('bounceDmg'),'%'],['Passes through',of('pierce'),''],['Blast',of('explode'),' m'],['Homing',of('homing'),''],['Lightning jumps',of('chain'),''],['Splinters',of('frags'),''],['Sticks for',of('sticky'),' s'],['Fire a second',of('burn'),''],['Poison',pc('poison'),'%'],['Slows by',pc('frost'),'%'],['Shove',of('knock'),''],
 ['Health',of('maxHp'),''],['Damage taken',pc('taken'),'%',1],['Healing a second',of('regen'),''],['Damage healed back',pc('lifesteal'),'%'],['Heal on a knockout',of('killHeal'),''],['Damage sent back',pc('thorns'),'%'],['Second winds',of('secondWinds'),''],['Bubble returns in',of('bubble'),' s'],['Body size',of('scale'),'x'],
 ['Run speed',s=>s.moveSpeed*10,' m/s'],['Jump height',s=>1.28*s.jump*s.jump/s.gravity,' m'],['Jumps',of('maxJumps'),''],['Slide and dash',pc('slideBoost'),'%'],['Dash returns in',of('dashCd'),' s',1],['Wall run',of('wallRunTime'),' s'],['Jetpack',of('jetpack'),' s'],['Head stomp',of('stomp'),''],['Ground slam',of('slam'),''],
 ['Shield returns in',of('blockCd'),' s',1],['Shield lasts',of('blockTime'),' s'],['Heal on a block',of('blockHeal'),''],['Block shockwave',of('blockWave'),''],['Shot after shield',pc('blockEmpower'),'%'],['Shield teleport',of('blockBlink'),' m'],['Shield freezes',of('blockFrost'),' m'],['Shield pulls',of('blockPull'),' m'],['Shield fires',of('blockBurst'),''],
 ['Melee damage',of('meleeDamage'),''],['Melee swing',of('meleeCd'),' s',1],['Melee reach',of('meleeReach'),' m'],['From behind',pc('backstab'),'%'],['Melee shove',of('meleeKnock'),''],['Heal on melee KO',of('meleeHeal'),''],['Melee lunge',of('meleeCharge'),' m'],['Last round',pc('overcharge'),'%'],['Against the leader',pc('giantSlayer'),'%'],['Each KO in a row',pc('rampage'),'%'],['At top speed',pc('speedDmg'),'%'],['In the air',pc('airDmg'),'%'],
 ['Drones',of('drones'),''],['Blast when you fall',of('martyr'),' m'],['Blast on a KO',of('corpseBomb'),' m'],['Hurt: speed and fire',pc('adrenaline'),'%'],['Cards to pick from',of('draw'),'']];
const num=v=>{const a=Math.abs(v);return String(a>=20?Math.round(v):a>=2?+v.toFixed(1):+v.toFixed(2))};
const cardsOf=()=>G.me?.cards||[],count=id=>cardsOf().reduce((n,c)=>n+(c===id),0),held=()=>G.me?.weapon?.def,stat=(def,c)=>{try{return M.stats.computeStats(def,c)}catch{return null}};

// ---------------------------------------------------------------- state and building blocks
let root,el,tray,hintsEl,side,body,find,tabsEl,botsRow,diffRow,clearBtn,scope=null,open=false,tab='weapons',shown=null,ownSig='',bobs=0;
const pages={},tiles={weapons:new Map(),cards:new Map()};
const cardInfo=id=>M.stats?.cardById?.(id);
function tile(kind,id,name,color){const w=kind==='weapons',pic=w?weaponImage(id,256):cardImage(id,256),n=h('b.pg-n'),min=!w&&h('span.pg-min',{title:'Take one away',onclick:e=>{e.stopPropagation();drop(id,t)}},icon('minus'));
 const t=h('div.pg-t',{class:'pg-'+kind,role:'button',style:{'--c':color.color,'--d':color.dark},'aria-label':name},h('span.pg-cap',h('span.pg-pic',pic),h('span.pg-name',{class:name.length>12?'long':''},name)),n,min,w&&h('span.pg-hand','In hand'));
 t._id=id;t._kind=kind;t._n=n;t.addEventListener('contextmenu',e=>{e.preventDefault();if(!w)drop(id,t)});
 t.addEventListener('pointerenter',()=>detail(kind,id));t.addEventListener('focus',()=>detail(kind,id));
 focusable(t,{click:()=>w?equip(id,t):add(id,t),sfx:'none'});tiles[kind].set(id,t);return t}
/** One shelf per tier or rarity, its name moulded into the left edge. */
function page(kind){if(pages[kind])return pages[kind];const P=pages[kind]=h("div.pg-page"),w=kind==='weapons';
 const groups=w?TIER_UI.map((q,i)=>[q,WEAPON_IDS.filter(id=>WEAPONS[id]&&(WEAPONS[id].tier||0)===i).map(id=>[id,WEAPONS[id].name])]):['common','rare','epic'].map(r=>[RARITY_UI[r],(M.stats?.CARDS||[]).filter(c=>c.rarity===r).map(c=>[c.id,c.name])]);
 for(const[q,L]of groups)if(L.length)P.append(h('section.pg-shelf',{style:{'--c':q.color,'--d':q.dark}},h('div.pg-lab',h('span',q.name)),h('div.pg-grid',L.map(([id,n])=>tile(kind,id,n,q)))));
 body.append(P);return P}

// ---------------------------------------------------------------- doing things: always at once, always answered
function equip(id,t){const me=G.me;if(!me)return;if(held()?.id===id){snd('tick');replay(t,'pg-hit')}
 else{snd('click');replay(t,'pg-hit');try{M.combat?.giveWeapon?.(me,id);me.gun=id}catch(e){console.error('playground equip',e)}}
 sync();detail('weapons',id,true)}
function add(id,t){const me=G.me,c=cardInfo(id);if(!me||!c)return;if(count(id)>=(c.max||(c.once?1:99))){snd('error');replay(t,'sp-no');detail('cards',id,true);replay(side.querySelector('.pg-note')||side,'sp-no');return}
 replay(t,'pg-hit');snd('confirm');let ok=false;try{ok=M.match?.pickCard?.(me,id)}catch(e){console.error('playground card',e)}
 if(!ok){me.cards.push(id);try{M.stats.refreshStats(me)}catch{}}
 sync();replay(t._n,'pg-pop');detail('cards',id,true)}
function drop(id,t){const me=G.me,i=me?.cards.lastIndexOf(id)??-1;if(i<0){snd('error');replay(t,'sp-no');return}
 me.cards.splice(i,1);refresh();snd('back');replay(t,'pg-hit');sync();detail('cards',id,true)}
function clearAll(){const me=G.me;if(!me?.cards.length)return;for(const id of new Set(me.cards)){const t=tiles.cards.get(id);if(t)replay(t,'pg-hit')}me.cards.length=0;refresh(true);snd('back');sync();if(shown)detail(...shown,true)}
/** After taking cards away: new numbers, and leftovers of the old ones (bubble, second winds, fuel) go too. */
function refresh(){const me=G.me;try{const s=M.stats.refreshStats(me),st=me.status;me.hp=clamp(me.hp,1,me.maxHp);if(!s.bubble)st.bubble=0;if(st.winds>s.secondWinds)st.winds=s.secondWinds;if(!s.blockEmpower)st.empower=false;me.fuel=Math.min(me.fuel||0,s.jetpack);if(me.weapon.ammo>s.mag)me.weapon.ammo=s.mag}catch(e){console.error('playground stats',e)}}

// ---- rivals come and go while you watch
const puff=a=>{try{G.fx.particles?.burst?.({pos:a.pos.clone().setY(a.pos.y+.8),n:16,colors:[a.team,0xfff1d6],kind:'puff',size:.35,size2:.1,speed:3.5,spread:1,life:.5,drag:4,jitter:.3})}catch{}};
function setBots(n){const A=G.actors,now=A.filter(a=>!a.isMe);
 while(now.length>n){const a=now.pop();puff(a);a.alive=false;a.hp=0;try{a.puppet?.dispose?.()}catch(e){console.error(e)}a.puppet=null;a.bot=null;const i=A.indexOf(a);if(i>=0)A.splice(i,1);for(const b of A)if(b.lastHitBy===a)b.lastHitBy=null}
 while(now.length<n){const a=newBot();if(!a)break;A.push(a);now.push(a)}
 for(const o of[G.playOpts,G.match?.opts])if(o)o.bots=n}
/** A new toy starts "knocked out a moment ago", so match.js brings it in through the normal door. */
function newBot(){const me=G.me;if(!me||!M.match||!M.puppet||!M.bot)return null;const used=G.actors.map(a=>a.char),c=CHARS.filter(x=>!used.includes(x)),char=c[Math.random()*c.length|0]||'Bear',teams=M.match.TEAMS.filter(t=>!G.actors.some(a=>a.team===t.c)),t=teams[0]||M.match.TEAMS[1];
 const a=makeActor({name:G.chars?.[char]?.name||char,char,team:t.c,teamName:t.name});a.gun='PewPistol';a.hp=0;a.alive=false;a.pos.copy(me.pos);a.pos.y-=60;
 a.fun=Object.fromEntries(Object.entries(me.fun||{}).map(([k,v])=>[k,typeof v==='number'?0:{}]));a._m={dead:9,wait:0,hand:null,handAt:0,pickAt:-1,picked:false,nemesis:null,hitBy:null,hitT:-99,koT:-99,chain:0,lost:0,wx:0,wz:0,card:null,brain:null};
 try{a.puppet=new M.puppet.Puppet(a);a.bot=new M.bot.Bot(a,G.match?.difficulty||'normal')}catch(e){console.error('playground bot',e);a.puppet?.dispose?.();return null}return a}
function setLevel(d){if(G.match)G.match.difficulty=d;for(const o of[G.playOpts,G.match?.opts])if(o)o.difficulty=d;for(const a of G.actors)a.bot?.setDifficulty?.(d)}

// ---------------------------------------------------------------- the right side: what the thing under your finger does
let best=null;
const ranks=()=>best||=Object.values(WEAPONS).reduce((m,w)=>{const s=stat(w,[]);if(s){m.d=Math.max(m.d,s.damage*s.pellets);m.r=Math.max(m.r,1/s.interval);m.g=Math.max(m.g,s.melee?s.meleeReach:s.range);m.m=Math.max(m.m,s.mag)}return m},{d:1,r:1,g:1,m:1});
function detail(kind,id,force){if(!force&&shown&&shown[1]===id)return;const fresh=!shown||shown[1]!==id;shown=[kind,id];const me=G.me,own=count(id),box=h('div.pg-facts');let face=side.firstChild;
 if(fresh||!face){face=cardEl(id,{});side.replaceChildren(face,box)}else side.replaceChildren(face,box);
 if(kind==='weapons'){const w=WEAPONS[id],s=stat(w,cardsOf()),b=stat(w,[]),k=ranks();if(!s)return;const line=(l,v,v0,max,u='')=>{const up=v>v0*1.01,q=bar({value:Math.sqrt(clamp(v/max,0,1)),color:up?'#6cc04a':'#ffb52e'});box.append(h('div.pg-bar',h('span',l),q,h('b',{class:up?'up':v<v0*.99?'down':''},num(v)+u)))};
  line('Damage',s.damage*s.pellets,b.damage*b.pellets,k.d);line('Shots a second',1/s.interval,1/b.interval,k.r);line('Reach',s.melee?s.meleeReach:s.range,b.melee?b.meleeReach:b.range,k.g,' m');if(!s.melee)line('Magazine',s.mag,b.mag,k.m);
  return}
 const c=cardInfo(id);if(!c||!M.stats)return;const def=held(),mine=cardsOf(),full=own>=(c.max||99),A=stat(def,full?without(mine,id):mine),B=stat(def,full?mine:[...mine,id]);
 let n=0;if(A&&B)for(const[l,f,u,low]of FIELDS){const x=f(A),y=f(B);if(!(Math.abs(x-y)>1e-4)||num(x)===num(y)||n>3)continue;n++;box.append(h('div.pg-chg',h('span',l),h('i',num(x)+(x?u:'')),icon('right'),h('b',{class:(low&&l!=='Bubble returns in'?y<x:y>x)?'up':'down'},num(y)+u)))}
 if(full)box.append(h('div.pg-note',c.max===1?'You have it. One is all it takes':'You have all '+c.max+' that help'));
 else if(!n)box.append(h('div.pg-note',c.needs&&def?'Does little for the '+def.name:own?'You have '+own:'Click to add it'))}
const without=(L,id)=>{const a=L.slice(),i=a.lastIndexOf(id);if(i>=0)a.splice(i,1);return a};

// ---------------------------------------------------------------- keeping the shelf true
function sync(){const g=held()?.id,L=cardsOf();ownSig=g+'|'+L.length+'|'+L[L.length-1];for(const[id,t]of tiles.weapons)t.classList.toggle('on',id===g);
 for(const[id,t]of tiles.cards){const n=count(id);t.classList.toggle('on',n>0);t._n.textContent=n?'x'+n:'';const c=cardInfo(id);t.classList.toggle('full',n>=(c?.max||99))}
 clearBtn.set({label:'Clear all',sub:L.length?L.length+(L.length===1?' power-up':' power-ups'):'No power-ups yet',disabled:!L.length})}
function go(v){tab=v;page(v);for(const k in pages)pages[k].hidden=k!==v;body.scrollTop=0;hintsEl.replaceChildren(hints([[{kb:'Click',pad:'A'},v==='weapons'?'Hold':'Add'],v==='cards'&&[{kb:'Right click',pad:'X'},'Take away'],[{kb:'Tab',pad:'B'},'Play']].filter(Boolean)));filter();sync();const f=tiles[v].get(v==='weapons'?held()?.id:cardsOf().at(-1))||tiles[v].values().next().value;if(f)detail(v,f._id);return f}
const hay=(k,id)=>{const x=k==='weapons'?WEAPONS[id]:cardInfo(id);return((x?.name||id)+' '+(x?.desc||'')+' '+(k==='weapons'?TIER_UI[x?.tier||0].name+' '+(x?.cls||''):x?.rarity)).toLowerCase()};
function filter(){const q=find.value.trim().toLowerCase().split(/\s+/).filter(Boolean),hit=(k,id)=>q.every(w=>hay(k,id).includes(w));let n=0;
 for(const[id,t]of tiles[tab]){const ok=hit(tab,id);t.hidden=!ok;n+=ok}for(const s of pages[tab].children)s.hidden=![...s.querySelectorAll('.pg-t')].some(t=>!t.hidden);
 body.querySelector('.pg-none')?.remove();if(n)return;const other=tab==='weapons'?'cards':'weapons',m=(other==='weapons'?WEAPON_IDS.filter(i=>WEAPONS[i]):(M.stats?.CARDS||[]).map(c=>c.id)).filter(i=>hit(other,i)).length;
 body.append(h('div.pg-none',h('b','Nothing by that name'),m?button({label:`Show ${m} in ${other==='cards'?'Power-ups':'Weapons'}`,kind:'primary',size:'sm',onClick:()=>{tabsEl.set(other);go(other)}}):h('span','Try a shorter word')))}

// ---------------------------------------------------------------- open and close: one frame each
export function show(){if(open||!G.me||!el)return;open=true;G.input?.unlock?.();el.hidden=false;root.classList.add('pg-open');botsRow.set(G.actors.filter(a=>!a.isMe).length);diffRow.set(G.match?.difficulty||'normal');find.value='';
 const f=go(tab);scope=focusScope(el,{first:f,back:hide,tabs:tabsEl,key});f?.scrollIntoView({block:'nearest'});snd('open')}
export function hide(quiet){if(!open)return;open=false;scope?.release();scope=null;el.hidden=true;root.classList.remove('pg-open');if(quiet!==true){snd('back');G.input?.lock?.()}}
function key(e){const typing=document.activeElement===find;
 if(e.code==='Tab'){if(!e.repeat)hide();return true}
 if(typing){if(e.code==='Escape'){if(find.value){find.value='';filter()}else first();return true}return false}
 if(e.code==='Slash'||(e.code==='KeyF'&&!e.repeat)){find.focus();return true}
 if(['Minus','NumpadSubtract','Backspace','Delete','KeyX'].includes(e.code)){const t=document.activeElement;if(t?._kind==='cards')drop(t._id,t);return true}
 return false}
const first=()=>{const t=[...tiles[tab].values()].find(t=>!t.hidden);(t||tabsEl.querySelector('.on')).focus()};
/** Nothing can hurt you while you shop; the party goes on behind the shelf. */
export function update(dt){if(!open)return;const me=G.me;if(!me||G.mode!=='practice'){hide(true);return}me.protect=Math.max(me.protect||0,.3);if((bobs+=dt)>.15){bobs=0;const L=me.cards;if(held()?.id+'|'+L.length+'|'+L[L.length-1]!==ownSig){sync();if(shown)detail(...shown,true)}}}

export async function init(r){root=r;document.head.append(h('style',{textContent:CSS}));
 await Promise.all([opt('stats','../game/stats.js'),opt('combat','../game/combat.js'),opt('match','../game/match.js'),opt('puppet','../game/puppet.js'),opt('bot','../game/bot.js')]);
 tabsEl=tabs({items:[{value:'weapons',label:'Weapons',icon:'gun'},{value:'cards',label:'Power-ups',icon:'cards'}],value:tab,onChange:v=>{const f=go(v);if(document.documentElement.dataset.nav==='keys')f?.focus({preventScroll:true})}});
 find=h('input.pg-find',{type:'text',placeholder:'Search',spellcheck:false,autocomplete:'off',maxLength:24,oninput:()=>{filter();snd('tick')},onkeydown:e=>{e.stopPropagation();if(e.key==='Enter'||e.key==='ArrowDown'){e.preventDefault();first()}}});focusable(find,{sfx:'none'});find.setAttribute('aria-label','Search');
 body=h('div.pg-body.sp-scroll');botsRow=stepper({label:'Rivals',icon:'bot',options:[0,1,2,3,4,5,6,7],value:5,wrap:false,onChange:setBots});diffRow=stepper({label:'Skill',icon:'skull',options:LEVELS.map(([value,label])=>({value,label})),value:'normal',onChange:setLevel});
 clearBtn=button({label:'Clear all',icon:'restart',kind:'cream',onClick:clearAll,sfx:'none',class:'pg-clear'});
 tray=panel({class:'pg-tray'},h('div.pg-top',tabsEl,h('label.pg-search',icon('eye'),find,h('span.pg-sl',keycap({kb:'F',pad:'Y'}))),button({icon:'close',kind:'dark',size:'sm',title:'Close',sfx:'none',onClick:hide})),body,h('div.pg-foot',botsRow,diffRow,clearBtn));
 side=h('aside.pg-side');el=h('div.sp-screen.pg',{hidden:true,oncontextmenu:e=>e.preventDefault()},tray,side,hintsEl=h('div.pg-hints'));
 root.append(el);bus.on('playground',()=>open?hide():show());for(const n of['menu','matchend','levelready'])bus.on(n,()=>hide(true))}

const CSS=`
.pg{z-index:30;background:linear-gradient(90deg,rgba(40,28,14,.62),rgba(40,28,14,.42) 66%,rgba(40,28,14,0) 86%)}#ui.pg-open #hud{display:none!important}
.pg .pg-tray{position:absolute;left:1.5rem;top:1.4rem;bottom:1.9rem;right:21.5rem;max-width:60rem;padding:1.35rem 1.5rem 1.75rem}.pg-tray>.sp-panel-body{height:100%;gap:.7rem}
.pg-top{display:flex;align-items:center;gap:.8rem}.pg-top .sp-tabs{flex:1;margin:0}.pg-top .sp-tab{font-size:1.12rem}
.pg-search{position:relative;display:flex;align-items:center;gap:.5rem;width:14.5rem;height:2.6rem;padding:0 .7rem;border-radius:.95rem;background:#f6e2bb;box-shadow:inset 0 .14rem .18rem rgba(130,84,20,.28),0 .09rem 0 #fffdf6;cursor:text}.pg-search>.sp-ico{display:none}
#ui .pg-find{flex:1;min-width:0;width:100%;border:0;background:none;font:600 1.05rem/1 var(--font);color:var(--ink)}.pg-find::placeholder{color:#9b8358}.pg-search:focus-within{box-shadow:inset 0 .14rem .18rem rgba(130,84,20,.28),0 0 0 .2rem var(--amber)}
.pg-body{flex:1;min-height:0;margin:0 -.5rem;padding:.5rem .5rem .8rem;-webkit-mask:linear-gradient(#0000,#000 .5rem,#000 calc(100% - .8rem),#0000);mask:linear-gradient(#0000,#000 .5rem,#000 calc(100% - .8rem),#0000)}.pg-page{display:flex;flex-direction:column;gap:.75rem}
.pg-shelf{display:flex;gap:.65rem;padding:.55rem;border-radius:1.25rem;background:#eed6a6;box-shadow:inset 0 .18rem .25rem rgba(120,76,16,.32),0 .1rem 0 #fffdf6}
.pg-lab{flex:none;width:2.1rem;border-radius:.8rem;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;background:linear-gradient(100deg,color-mix(in srgb,var(--c),#fff 25%),var(--c) 45%,color-mix(in srgb,var(--c),var(--d) 50%));box-shadow:inset 0 .1rem 0 rgba(255,255,255,.5),0 .22rem 0 var(--d)}.pg-lab span{position:sticky;top:1.2rem;bottom:1.2rem;writing-mode:vertical-rl;rotate:180deg;font:400 1.15rem/1 var(--num);letter-spacing:.03em;text-shadow:0 0 .2em var(--d),0 -.08em 0 var(--d)}
.pg-grid{flex:1;display:grid;grid-template-columns:repeat(auto-fill,minmax(7.1rem,1fr));gap:.65rem .6rem}
.pg-t{position:relative;height:7.5rem;border-radius:1.05rem;padding-bottom:.32rem;cursor:pointer;background:var(--d);box-shadow:0 .1rem 0 rgba(40,22,4,.35),0 .4rem .6rem rgba(58,34,8,.3);user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.pg-cap{position:relative;display:block;height:100%;border-radius:inherit;overflow:hidden;background:radial-gradient(circle at 50% 36%,color-mix(in srgb,var(--c),#fff 52%),var(--c) 72%);box-shadow:inset 0 .12rem 0 rgba(255,255,255,.65),inset 0 0 0 .1rem rgba(255,255,255,.16);transition:transform .16s var(--pop),filter .12s}
.pg-pic{position:absolute;left:0;right:0;top:.1rem;bottom:1.45rem;display:grid;place-items:center}.pg-pic canvas{position:absolute;left:50%;top:50%;width:6rem;height:6rem;margin:-3rem;transition:transform .2s var(--pop)}.pg-weapons .pg-pic canvas{width:7.1rem;height:7.1rem;margin:-3.55rem}
.pg-name{position:absolute;left:0;right:0;bottom:0;height:1.6rem;display:grid;place-items:center;font-weight:600;font-size:.92rem;white-space:nowrap;color:var(--cream-hi);background:linear-gradient(#4a515f,#333944 60%);box-shadow:inset 0 .08rem 0 rgba(255,255,255,.22)}.pg-name.long{font-size:.8rem}
.pg-t:hover .pg-cap,[data-nav=keys] .pg-t:focus .pg-cap{transform:translateY(-.16rem);filter:brightness(1.05)}.pg-t:hover canvas,[data-nav=keys] .pg-t:focus canvas{transform:scale(1.1) rotate(-3deg)}.pg-t:active .pg-cap,.pg-t.is-press .pg-cap{transform:translateY(.26rem) scale(1.012,.965);transition-duration:.04s}
.pg-t.on::before{content:"";position:absolute;inset:-.26rem;border-radius:1.3rem;background:linear-gradient(var(--amber-hi),var(--amber) 50%,var(--amber-side))}.pg-t.on .pg-name{color:var(--ink);background:linear-gradient(var(--amber-hi),var(--amber) 60%)}
[data-nav=keys] .pg-t:focus{z-index:2}
.pg-hand,.pg-n{position:absolute;top:-.42rem;right:-.42rem;z-index:2;font:400 .82rem/1 var(--num);padding:.3rem .55rem .34rem;border-radius:.7rem;color:var(--ink);background:linear-gradient(var(--amber-hi),var(--amber) 55%);box-shadow:inset 0 .08rem 0 #ffeab8,0 .16rem 0 var(--amber-side),0 .3rem .4rem rgba(0,0,0,.35)}.pg-t:not(.on) .pg-hand,.pg-n:empty{display:none}.pg-n{font-size:1.15rem;min-width:2rem;text-align:center}
.pg-min{position:absolute;left:-.42rem;top:-.42rem;z-index:2;display:none;place-items:center;width:1.9rem;height:1.9rem;border-radius:.7rem;color:#fff8ec;font-size:.95rem;background:linear-gradient(var(--red-hi),var(--red) 50%);box-shadow:inset 0 .09rem 0 rgba(255,255,255,.5),0 .2rem 0 var(--red-side),0 .35rem .4rem rgba(0,0,0,.3)}.pg-t.on .pg-min{display:grid}.pg-min:hover{filter:brightness(1.1)}.pg-min:active{transform:translateY(.15rem)}.pg-min::after{content:"";position:absolute;inset:-.5rem}
.pg-hit .pg-cap{animation:pg-hit .3s var(--out)}@keyframes pg-hit{0%{transform:scale(1.04,.86) translateY(.3rem)}45%{transform:scale(.96,1.07) translateY(-.3rem)}}.pg-pop{animation:pg-pop .32s var(--pop)}@keyframes pg-pop{0%{transform:scale(1.9) rotate(-14deg)}}
.pg-foot{display:flex;align-items:stretch;gap:.7rem}.pg-foot .sp-row{flex:1;gap:.4rem}.pg-foot .sp-stepper .sp-row-ctl{width:11.4rem}.pg-clear .sp-cap{height:100%}.pg-clear .sp-btn-label{align-items:flex-start;min-width:7.4rem}
.pg-none{position:absolute;inset:30% 0 auto;display:flex;flex-direction:column;align-items:center;gap:.8rem;color:var(--ink-soft)}.pg-none b{font:400 1.6rem/1 var(--num);color:var(--ink)}.pg-body{position:relative}
.pg-side{position:absolute;right:1.6rem;top:1.7rem;width:18rem;display:flex;flex-direction:column;align-items:center;gap:1.1rem;pointer-events:none;font-size:.62rem}
.pg-facts{width:18rem;display:flex;flex-direction:column;gap:.3rem;padding:.65rem .8rem .7rem;border-radius:1.05rem;color:var(--cream-hi);font-size:1rem;background:linear-gradient(rgba(72,80,94,.95),rgba(44,49,59,.95) 30%);box-shadow:inset 0 .1rem 0 rgba(255,255,255,.2),0 .25rem 0 #1b1f27,0 .7rem 1rem rgba(20,12,4,.35)}.pg-facts:empty{display:none}
.pg-bar{display:grid;grid-template-columns:6.9rem 1fr 3.3rem;align-items:center;gap:.5rem;font-size:.92rem;font-weight:500}.pg-bar .sp-bar{height:.8rem;padding:.15rem;box-shadow:inset 0 .12rem .14rem rgba(0,0,0,.5)}.pg-bar b,.pg-chg b{font:400 1.1rem/1.2 var(--num);text-align:right;white-space:nowrap}
.pg-chg{display:grid;grid-template-columns:1fr auto .9rem auto;align-items:center;gap:.4rem;font-weight:500;font-size:.95rem}.pg-chg i{font:400 1.05rem/1.2 var(--num);opacity:.6}.pg-chg .sp-ico{font-size:.7rem;opacity:.6}.pg .up{color:#9be07a}.pg .down{color:#ff9a8a}
.pg-note{font-weight:600;text-align:center;font-size:.95rem;color:var(--amber-hi)}
.pg-hints{position:absolute;right:1.6rem;bottom:1.1rem;font-size:.92rem}.pg-hints .sp-hints{gap:.4rem .9rem}
@media (max-height:480px){.pg .pg-tray{left:max(.8rem,env(safe-area-inset-left));top:.7rem;bottom:1rem;right:15.4rem;max-width:none;padding:.9rem 1.1rem 1.3rem}.pg-tray>.sp-panel-body{gap:.45rem}.pg-side{right:.9rem;top:1rem;width:13.4rem;font-size:.44rem;gap:.7rem}.pg-facts{width:13.4rem;padding:.45rem .6rem;gap:.15rem}.pg-bar{grid-template-columns:5.6rem 1fr 2.6rem;font-size:.8rem;gap:.3rem}.pg-chg{font-size:.82rem}
 .pg-hints{display:none}.pg-search{width:9rem}.pg-foot .sp-row{padding:.15rem .3rem .15rem .6rem;min-height:2.6rem}.pg-foot .sp-stepper .sp-row-ctl{width:8.6rem}.pg-foot .sp-row-label>.sp-ico{display:none}.pg-clear .sp-btn-label{min-width:0}.pg-clear .sp-cap{padding:.2rem .7rem;min-height:2.3rem}.pg-clear small,.pg-clear .sp-ico{display:none}.pg-t{height:6.5rem}.pg-weapons .pg-pic canvas{width:5.9rem;height:5.9rem;margin:-2.95rem}.pg-pic canvas{width:5rem;height:5rem;margin:-2.5rem}.pg-grid{grid-template-columns:repeat(auto-fill,minmax(6.4rem,1fr))}}
body.touch .pg-sl,body.touch .pg-hints{display:none}
`;

/** view.html?kind=ui&file=playground&state=weapons|cards|search : fakes a player; guns that are not built yet borrow the pistol's look. */
export async function preview(state){G.mode='practice';G.phase='play';const base=WEAPONS.PewPistol,T=[0,0,1,0,0,2,1,1,1,1,2,0,2,2,3,2,2,1,3,3,3,2,3,4,4,4,4,4];
 WEAPON_IDS.forEach((id,i)=>{WEAPONS[id]||=base&&{...base,id,name:id.replace(/([a-z])([A-Z])/g,'$1 $2'),tier:T[i],damage:12+i*4,rpm:60+i*37%700}});
 const me=G.me=makeActor({isMe:true,name:'You'});me.alive=true;me.weapon.def=WEAPONS.PewPistol;me.cards=['BiggerMag','BiggerMag','BiggerMag','Beefy','Vampire'];try{M.stats.refreshStats(me)}catch{}G.actors.push(me);for(let i=0;i<5;i++)G.actors.push(makeActor({}));await import('./draft.js').then(m=>m.init(root)).catch(()=>{});
 if(state==='cards'||state==='full')tab='cards';tabsEl.set(tab);show();if(state==='cards')detail('cards','HotBarrel');if(state==='full'){me.cards.push('ReloadGuard');sync();detail('cards','ReloadGuard',true)}if(state==='search'){find.value='bounce';filter();find.focus()}}
