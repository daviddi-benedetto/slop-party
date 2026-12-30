// The Playground shelf: every gun and card, one press to hold or stack it. In Rounds and Zombies the same page is a book: read all, touch nothing.
// In Zombies the book has three more pages: drinks, power-ups, and the zombies you have met so far with how to beat them.
//   show(seat)  hide(seat?)  isOpen(seat?)     bus 'playground'{seat?} opens or closes it (Tab, View, the pause menu's button)
// One person: over the picture. Two side by side: inside that person's view, both may shop at once. Three and more: over everything, in that person's colour.
import {bus,clamp,save,load} from '../util.js';
import {G,makeActor} from '../game/state.js';
import {seats,seatOf,layout,join} from '../game/seats.js';
import {WEAPONS,WEAPON_IDS} from '../weapons/index.js';
import {h,icon,stepper,focusable,focusScope,setDevice,replay,hex,RARITY_UI,TIER_UI} from './kit.js';
import {cardImage,weaponImage,pictureBox,ART} from './cardpics.js';
import * as THREE from 'three';
const M={};const opt=(k,p)=>import(p).then(m=>M[k]=m).catch(e=>console.warn('playground: '+p,e.message));   // soft: a broken game module must not kill the shelf
const LEVELS=[['easy','Easy'],['normal','Normal'],['hard','Hard'],['brutal','Brutal']];
/** Key marks retire: whoever used a key three times (the shelf itself: opened it twice) no longer sees its name. Counted per kind of device, so a new pad in your hands starts to teach again. */
const LEARNT={open:2},LESSON={Q:'turn',E:'turn','':'filter',F:'find',Enter:'take',X:'less',Tab:'open'};let keys=null;
const known=(what,dev)=>((keys||=load('shelfkeys',{}))[dev+'.'+what]||0)>=(LEARNT[what]||3),used=(what,dev)=>{if(known(what,dev))return;const k=dev+'.'+what;keys[k]=(keys[k]||0)+1;save('shelfkeys',keys)};
const snd=(name,o)=>bus.emit('ui',{name,...o}),playing=()=>G.phase==='play'||G.phase==='countdown';

// ---------------------------------------------------------------- what a number means. [label, value from stats, unit, lower is better]
const pc=k=>s=>s[k]*100,of=k=>s=>s[k];
const FIELDS=[['Damage a shot',s=>s.damage*s.pellets,''],['Shots a second',s=>rate(s),''],['Magazine',of('mag'),''],['Reload',of('reload'),' s',1],['Spread',of('spread'),'°',1],['Aimed spread',s=>s.spread*s.adsSpread,'°',1],['Aim zoom',s=>1/s.zoom,'x'],['Bullet speed',s=>s.speed,' m/s'],['Bullet size',of('size'),'x'],
 ['Pellets',of('pellets'),''],['Bounces',of('bounces'),''],['Damage a bounce',pc('bounceDmg'),'%'],['Passes through',of('pierce'),''],['Blast',of('explode'),' m'],['Homing',of('homing'),''],['Lightning jumps',of('chain'),''],['Splinters',of('frags'),''],['Sticks for',of('sticky'),' s'],['Burn a second',of('burn'),''],['Poison',pc('poison'),'%'],['Slows by',pc('frost'),'%'],['Shove',of('knock'),''],
 ['Health',of('maxHp'),''],['Damage taken',pc('taken'),'%',1],['Heals a second',of('regen'),''],['Heals from hits',pc('lifesteal'),'%'],['Heal on a KO',of('killHeal'),''],['Damage sent back',pc('thorns'),'%'],['Second winds',of('secondWinds'),''],['Bubble returns in',of('bubble'),' s'],['Body size',of('scale'),'x'],
 ['Run speed',s=>s.moveSpeed*10,' m/s'],['Jump height',s=>1.28*s.jump*s.jump/s.gravity,' m'],['Jumps',of('maxJumps'),''],['Slide and dash',pc('slideBoost'),'%'],['Dash returns in',of('dashCd'),' s',1],['Wall run',of('wallRunTime'),' s'],['Jetpack',of('jetpack'),' s'],['Head stomp',of('stomp'),''],['Ground slam',of('slam'),''],
 ['Shield returns in',of('blockCd'),' s',1],['Shield lasts',of('blockTime'),' s'],['Heal on a block',of('blockHeal'),''],['Block shockwave',of('blockWave'),''],['Shot after shield',pc('blockEmpower'),'%'],['Shield teleport',of('blockBlink'),' m'],['Shield freezes',of('blockFrost'),' m'],['Shield pulls',of('blockPull'),' m'],['Shield fires',of('blockBurst'),''],
 ['Melee damage',of('meleeDamage'),''],['Melee swing',of('meleeCd'),' s',1],['Melee reach',of('meleeReach'),' m'],['From behind',pc('backstab'),'%'],['Melee shove',of('meleeKnock'),''],['Heal on melee KO',of('meleeHeal'),''],['Melee lunge',of('meleeCharge'),' m'],['Last round',pc('overcharge'),'%'],['Against leader',pc('giantSlayer'),'%'],['Each KO in a row',pc('rampage'),'%'],['At top speed',pc('speedDmg'),'%'],['In the air',pc('airDmg'),'%'],
 ['Drones',of('drones'),''],['Blast when KO\'d',of('martyr'),' m'],['Blast on a KO',of('corpseBomb'),' m'],['Boost when hurt',pc('adrenaline'),'%'],['Cards to pick',of('draw'),'']];
const num=v=>{const a=Math.abs(v);return String(a>=20?Math.round(v):a>=2?+v.toFixed(1):+v.toFixed(2))};
/** Seconds from one pull of a burst gun to the next, in shot intervals: the same sum as stepWeapon in combat.js. */
const cycle=n=>1+.6*(n-1),rate=s=>s.burst/(s.interval*cycle(s.burst));
/** Seconds until a fresh toy is down when every shot lands on the body up close: spin-up, pauses between bursts and reloads counted; fire, poison and blast left out. */
function knockout(s,hp){const d=s.damage*s.pellets;if(!(d>0))return NaN;const n=Math.ceil(hp/d-1e-6);let t=s.spinup||0,ammo=s.mag,b=0;if(n>999)return NaN;
 for(let i=1;i<n;i++){if(++b<s.burst)t+=.35*s.interval;else{t+=s.interval*(1+.25*(s.burst-1));b=0}if(!s.melee&&--ammo<=0){t+=s.reload;ammo=s.mag;b=0}}return t}
const freshHp=()=>{try{return M.stats.baseStats(null).maxHp||100}catch{return 100}};
const ROWS=[['Damage',s=>s.damage*s.pellets,''],['Shots a second',rate,''],['Magazine',s=>s.melee?NaN:s.mag,''],['Reload',s=>s.melee?NaN:s.reload,' s',1],['Knockout in',s=>knockout(s,freshHp()),' s',1],['Reach',s=>s.melee?s.meleeReach:s.range,' m']];
const stat=(def,c)=>{try{return M.stats.computeStats(def,c)}catch{return null}},cardInfo=id=>M.stats?.cardById?.(id);
/** A sword swings, a gun shoots. */
const say=(l,s)=>s?.melee?({'Shots a second':'Swings a second','Damage a shot':'Damage a swing'})[l]||l:l;
const word=(v,u,i)=>i===4&&v<.005?'one hit':num(v)+u;
let best=null;const most=()=>best||=ROWS.map(([,f])=>Math.max(...Object.values(WEAPONS).map(w=>{const s=stat(w,[]),v=s?f(s):0;return Number.isFinite(v)?v:0}),1e-6));
const without=(L,id)=>{const a=L.slice(),i=a.lastIndexOf(id);if(i>=0)a.splice(i,1);return a};
/** A tall gun was cut off above and below: how large its square picture may be, in heights of the window it stands in, and where its middle is. wide = the window's width in heights. */
const fit=(e,id,wide,most)=>{const[l,t,r,b]=pictureBox('w:'+id),S=e.style;S.setProperty('--f',Math.min(.95/(b-t),wide*.92/(r-l),most).toFixed(3));S.setProperty('--fx',(-(l+r)/2).toFixed(3));S.setProperty('--fy',(-(t+b)/2).toFixed(3));return e};
const NONE=[['all','All']],FILTERS={drinks:NONE,drops:NONE,zombies:NONE,weapons:[['all','All'],...TIER_UI.map((t,i)=>[i,t.name,t.color])],cards:[['all','All'],...['common','rare','epic'].map(r=>[r,RARITY_UI[r].name,RARITY_UI[r].color]),['mine','Mine']]};

// ---------------------------------------------------------------- Zombies: the pages of the book. The parts of the mode bring their own lists; a part that is missing leaves its page out
const part=k=>G.Z?.parts?.[k]||{},listOf=L=>(Array.isArray(L)?L:Object.entries(L||{}).map(([id,x])=>({id,...x}))).filter(x=>x?.id),wordy=x=>x.text||x.line||x.desc||'',tone=(c,d='#3b85de')=>c==null?d:hex(c);
const shade=c=>{const n=parseInt(c.slice(1),16);return'#'+[16,8,0].map(b=>Math.round((n>>b&255)*.55).toString(16).padStart(2,'0')).join('')};
/** A model as a toy photo: cardpics.js takes one of anything that stands in ART. No ':' in the key. Zombies face -Z, the camera wants +Z: back = turn it round. Patches of light on wall and floor stay out: in a photo they are black boards. */
const photo=(key,make,back)=>{ART[key]||={rarity:'common',build(k){const o=make(k),g=new THREE.Group();o.traverse(m=>{if([m.material].flat()[0]?.blending===THREE.AdditiveBlending)m.visible=false});if(back)o.rotation.y+=Math.PI;g.add(o);return g}};return key};
/** How to beat them: a kind file may bring its own `how`. */
const HOW={guest:'Slow at first, faster every round. Aim for the head and keep moving. Never let two of them stand on both sides of you.',leftover:'Only the upper half, but quick. It crawls below your eyes: look down now and then. A few hits are enough.',
 runner:'Full of sugar, faster than your walk. It zigzags at the end, so let it come close and use a shotgun or the knife.',bouncer:'It lowers its head, then charges in a straight line. Step aside. When it stumbles, shoot the open seam on its back: double damage.',
 gassy:'Shoot it from far away and it takes the others with it. When it swells up next to you, run.',pinata:'They come in a pack and circle you first. Stand with your back to a wall and take them one by one.',boss:'Shoot the cake on its head. Jump over the ring when it stamps. At half health it runs for a few seconds: get out of the way.'};
const SEEN=()=>G.zseen||=load('zseen',{});let newSeen=false;
const keepSeen=()=>{if(newSeen){newSeen=false;save('zseen',G.zseen)}};
bus.on('z:spawn',e=>{const k=e?.v?.kind,S=SEEN();if(k&&!(k in S)){S[k]=0;newSeen=true}});bus.on('ko',e=>{const k=e?.v?.horde&&e.v.kind;if(k&&e.a?.isMe){const S=SEEN();S[k]=(S[k]||0)+1;newSeen=true}});for(const n of['z:clear','z:over','matchend','menu'])bus.on(n,keepSeen);
const PAGES={weapons:{name:'Weapons'},cards:{name:'Cards'},
 drinks:{name:'Drinks',list:()=>{const D=part('drinks');return listOf(D.DRINKS).map((x,i)=>({...x,q:i,color:tone(x.color??x.colour),pic:D.model&&photo('drink.'+x.id,k=>D.model(k,x.id))}))}},
 drops:{name:'Power-ups',list:()=>{const D=part('drops');return listOf(D.DROPS).map((x,i)=>({...x,q:i,color:tone(x.color??x.colour,'#d99a1f'),pic:D.model&&photo('drop.'+x.id,k=>D.model(k,x.id))}))}},
 zombies:{name:'Zombies',list:()=>listOf(Object.values(G.Z?.kinds||{})).sort((a,b)=>(a.solo?1:0)-(b.solo?1:0)||(a.first||1)-(b.first||1)).map((x,i)=>({...x,q:i,color:'#6f8f5a',met:x.id in SEEN(),pic:photo('zom.'+x.id,k=>x.build(k,0).root,true)}))}};
const cost=n=>String(n).replace(/\B(?=(\d{3})+$)/g,',');
/** The pages of a night need 7 zombies, the drinks and the power-ups as photos, and none of them lies on a sheet: taken when the page opened, it stood there empty for seconds. Now they are taken once, behind the loading picture of the first night.
    One at a time, and never in a fight: what is left when the night starts waits for the next pause or the menu. */
let film=null;function develop(){if(film||G.mode!=='zombies'||G.phase!=='loading')return;film=[];for(const k of['zombies','drinks','drops'])try{for(const x of PAGES[k].list())if(x.pic)film.push(x.pic)}catch(e){console.warn('book photos: '+k,e.message)}
 let now=null,t=0;const next=()=>{const calm=G.phase==='loading'||G.phase==='menu'||G.paused;if(calm&&(!now||now.classList.contains('ready')||++t>240)){if(!film.length)return;now=cardImage(film.shift(),256);t=0}requestAnimationFrame(next)};next()}
/** Facts for the right side: [label, value]. */
const FACTS={drinks:x=>{const me=G.me,c=typeof x.cost==='function'?x.cost():x.cost??x.price;return[c!=null&&['Price',cost(c)+' tickets'],['You have it',me?.drinks?.includes?.(x.id)?'Yes':'No']]},
 drops:x=>{const t=x.time??x.secs??x.dur,left=G.Z?.drops?.[x.id];return[t>0&&['Lasts',num(t)+' s'],left>0&&['Running now',Math.ceil(left)+' s left'],['Works for','Everybody']]},
 zombies:x=>{const R=part_rules(),n=Math.max(1,G.Z?.round||1),v=x.speed||[2,6],w=v[1]>10?'As fast as you run':v[1]>8?'Fast':v[1]>5.5?'Slow, later fast':'Slow';return[['Knocked out by you',cost(SEEN()[x.id]||0)],['Health in round '+n,x.id==='boss'||!R?null:cost(Math.round(R.HP(n)*(x.hp||1)))],['One hit on you',R?Math.round(R.DAMAGE*(x.damage||1))+' of 100':null],['Speed',w],x.first>1&&!x.solo&&['Comes from round',String(x.first)],x.id==='boss'&&['Comes','Every 5th round'],x.id==='pinata'&&['Comes','In special rounds']]}};
let rules=null;const part_rules=()=>{if(!rules)import('../game/zombies/state.js').then(m=>{rules=m.RULES}).catch(()=>{});return rules};

// ---------------------------------------------------------------- rivals come and go while you watch
const puff=a=>{try{G.fx.particles?.burst?.({pos:a.pos.clone().setY(a.pos.y+.8),n:16,colors:[a.team,0xfff1d6],kind:'puff',size:.35,size2:.1,speed:3.5,spread:1,life:.5,drag:4,jitter:.3})}catch{}};
function setBots(n,me){const A=G.actors,now=A.filter(a=>!a.isMe);
 while(now.length>n){const a=now.pop();puff(a);a.alive=false;a.hp=0;try{a.puppet?.dispose?.()}catch(e){console.error(e)}a.puppet=null;a.bot=null;const i=A.indexOf(a);if(i>=0)A.splice(i,1);for(const b of A)if(b.lastHitBy===a)b.lastHitBy=null}
 while(now.length<n){const a=newBot(me);if(!a)break;A.push(a);now.push(a)}
 for(const o of[G.playOpts,G.match?.opts])if(o)o.bots=n}
/** A new toy starts "knocked out a moment ago", so match.js brings it in through the normal door, as soon as it is sewn: one after the other, in slices, while the game goes on. */
let needle=Promise.resolve();
function newBot(me){if(!me||!M.match||!M.puppet||!M.bot)return null;const beasts=G.actors.filter(a=>a.look?.coat).length,teams=M.match.TEAMS.filter(t=>!G.actors.some(a=>a.team===t.c)),t=teams[0]||M.match.TEAMS[1];
 const a=makeActor({...M.match.stranger(G.actors,t.c,beasts*2<=G.actors.length),team:t.c,teamName:t.name});a.gun='PewPistol';a.hp=0;a.alive=false;a.pos.copy(me.pos);a.pos.y-=60;
 a.fun=Object.fromEntries(Object.entries(me.fun||{}).map(([k,v])=>[k,typeof v==='number'?0:{}]));a._m={...Object.fromEntries(Object.entries(me._m||{}).map(([k,v])=>[k,typeof v==='number'?0:typeof v==='boolean'?false:null])),dead:-1e6,wait:0,hand:null,handAt:0,pickAt:-1,picked:false,hitT:-99,koT:-99};
 try{a.bot=new M.bot.Bot(a,G.match?.difficulty||'normal')}catch(e){console.error('playground bot',e);return null}
 const here=()=>G.actors.includes(a);needle=needle.then(async()=>{if(!here())return;await M.puppet.knit?.(a,true);if(here()&&!a.puppet)a.puppet=new M.puppet.Puppet(a)}).catch(e=>console.error('playground bot',e)).then(()=>{a._m.dead=9});return a}
function setLevel(d){if(G.match)G.match.difficulty=d;for(const o of[G.playOpts,G.match?.opts])if(o)o.difficulty=d;for(const a of G.actors)a.bot?.setDifficulty?.(d)}

// ---------------------------------------------------------------- one shelf for each person who ever opened one
let root=null;const shelves=new Map(),signs=new Map();
class Shelf{
 constructor(seat){this.seat=seat;this.open=false;this.tab='weapons';this.want={weapons:'all',cards:'all',drinks:'all',drops:'all',zombies:'all'};this.at={};this.pages={};this.tiles={weapons:new Map(),cards:new Map(),drinks:new Map(),drops:new Map(),zombies:new Map()};this.cur=null;this.sig='';this.t=0;this.nav={k:null,t:0};this.build()}
 get me(){return this.seat.actor||(seats.length<2?G.me:null)}
 get cards(){return this.me?.cards||[]}
 get held(){return this.me?.weapon?.def}
 count(id){let n=0;for(const c of this.cards)n+=c===id;return n}
 /** Is a gamepad in this person's hands? */
 pad(){const k=this.seat.device?.kind;return seats.length>1&&k!=='any'?k==='pad':G.input?.device==='pad'||!G.input&&document.documentElement.dataset.device==='pad'}
 touch(){return seats.length<2&&G.input?.device==='touch'}
 /** The key or button for something, by its action in the game: A = jump, X = reload, Y = next ... so PlayStation names come out right. */
 cap(kb,act,pad){const p=this.pad(),t=p?ask(act,this.seat)||pad:kb;return t&&!this.touch()&&!this.knows(LESSON[kb])?h('kbd.pg-k',{class:p?'pad p'+pad:''},t):null}
 knows(what){return known(what,this.pad()?'pad':'kb')}
 /** This person did it: count it, and take the mark away the moment it is known. */
 learn(what){if(this.touch()||this.knows(what))return;used(what,this.pad()?'pad':'kb');if(this.knows(what)&&this.open)this.labels()}
 build(){const act=(k,f,o={})=>focusable(h('button.pg-b',{type:'button',...o},k),{click:f,sfx:'none'});
  this.title=h('h2');this.tag=h('span.pg-tag');this.again=h('span.pg-again');this.who=h('span.pg-who');
  this.mine=h('div.pg-mine');this.clear=act('Clear all',()=>this.clearAll(),{class:'pg-clear'});
  this.tabs=Object.keys(PAGES).map(v=>{const t=focusable(h('button.pg-tab',{type:'button',role:'tab'},PAGES[v].name,h('small')),{click:()=>this.go(v),sfx:'none'});t._v=v;return t});
  this.find=h('input.pg-find',{type:'text',placeholder:'Search',spellcheck:false,autocomplete:'off',maxLength:24,'aria-label':'Search',oninput:()=>{this.filter();snd('tick')},onkeydown:e=>{if(e.pad){if(this.key(e)){e.preventDefault();e.stopPropagation()}return}e.stopPropagation();if(['Enter','ArrowDown','Tab'].includes(e.key)){e.preventDefault();this.home()}}});
  this.lb=h('span');this.rb=h('span');this.fk=h('span');this.sk=h('span');this.chips=h('div.pg-chips');
  this.body=h('div.pg-body');this.none=h('div.pg-none',{hidden:true});
  this.bots=stepper({label:'Bots',options:[0,1,2,3,4,5,6,7],value:5,wrap:false,onChange:n=>setBots(n,this.me)});this.skill=stepper({label:'Difficulty',options:LEVELS.map(([value,label])=>({value,label})),value:'normal',onChange:setLevel});
  this.zones=[h('div.pg-row.pg-own',h('b','Your cards'),this.mine,this.clear),h('div.pg-row.pg-tabs',{role:'tablist'},this.lb,...this.tabs,this.rb,h('label.pg-search',this.find,this.sk)),h('div.pg-row.pg-filter',this.fk,this.chips),this.body,this.foot=h('div.pg-row.pg-foot',this.bots,this.skill)];
  const[own,tabs,fil,body,foot]=this.zones,x=h('button.pg-x',{type:'button','aria-label':'Close',onclick:()=>this.hide()},icon('close'));
  this.left=h('section.sp-panel.pg-left',h('header.pg-head',this.title,this.tag,this.who,this.again,x),own,h('div.pg-bar2',tabs,fil),h('div.pg-wrap',body,this.none),foot);this.right=h('aside.sp-panel.pg-right');
  this.el=h('div.pg',{hidden:true,oncontextmenu:e=>e.preventDefault()},this.left,this.right);
  for(const n of['pointerover','pointerdown','pointerup','click'])this.el.addEventListener(n,e=>{const s=e.seat;if(s&&typeof s==='object'&&s!==this.seat&&!G.paused){e.stopPropagation();e.preventDefault()}},true);   // a neighbour's cursor may not shop for you
  this.el.addEventListener('focusin',e=>{const f=e.target.closest?.('[data-f]');if(f&&f!==this.cur)this.mark(f)})}
 tile(kind,id,name,q){const w=kind==='weapons',n=h('b.pg-n'),less=!w&&h('span.pg-less',{title:'One less',onclick:e=>{e.stopPropagation();this.drop(id,t)}},icon('minus'));
  const t=h('div.pg-t',{class:w?'gun':'card',role:'button','aria-label':name,style:{'--c':q.color,'--d':q.dark}},h('span.pg-pic',w?weaponImage(id,192):cardImage(id,192)),h('span.pg-name',{class:name.length>16?'long':''},name),n,less,w&&h('span.pg-in',icon('check')));
  Object.assign(t,{_id:id,_kind:kind,_n:n});if(w)fit(t,id,2.2,1.5);t.addEventListener('contextmenu',e=>{e.preventDefault();if(!w)this.drop(id,t)});t.addEventListener('pointerenter',()=>this.detail(kind,id));
  focusable(t,{click:()=>w?this.take(id,t):this.add(id,t),sfx:'none'});this.tiles[kind].set(id,t);return t}
 /** Which pages are in the book now. */
 get kinds(){return G.mode==='zombies'&&this.book?Object.keys(PAGES).filter(k=>!PAGES[k].list||PAGES[k].list().length):['weapons','cards']}
 page(kind){if(PAGES[kind].list)return this.sheet(kind);if(this.pages[kind])return;const P=this.pages[kind]=h('div.pg-grid'),L=kind==='weapons'?WEAPON_IDS.filter(id=>WEAPONS[id]).map(id=>[id,WEAPONS[id].name,TIER_UI[WEAPONS[id].tier||0],WEAPONS[id].tier||0]):(M.stats?.CARDS||[]).map(c=>[c.id,c.name,RARITY_UI[c.rarity],['common','rare','epic'].indexOf(c.rarity)]);
  L.sort((a,b)=>a[3]-b[3]);P.append(...L.map(([id,n,q])=>this.tile(kind,id,n,q)));this.body.append(P)}

 /** A page of the mode: made anew each time it opens, because what you have met changes. */
 sheet(kind){this.pages[kind]?.remove();const P=this.pages[kind]=h('div.pg-grid.big'),M=this.tiles[kind];M.clear();for(const x of PAGES[kind].list()){const un=x.met===false,name=un?'Not met yet':x.name||x.id,t=h('div.pg-t.info',{class:un?'unmet':'',role:'button','aria-label':name,style:{'--c':x.color,'--d':shade(x.color)}},h('span.pg-pic',x.pic&&cardImage(x.pic,256)),h('span.pg-name',{class:name.length>16?'long':''},name));
   Object.assign(t,{_id:x.id,_kind:kind,_n:h('b'),_x:x});t.addEventListener('pointerenter',()=>this.detail(kind,x.id));focusable(t,{click:()=>{replay(t,'pg-hit');snd('tick');this.detail(kind,x.id)},sfx:'none'});M.set(x.id,t);P.append(t)}this.body.append(P)}

 // ---- doing things: always at once, always answered. In the book nothing can be taken: the tag shakes its head
 locked(t){if(!this.book)return false;snd('error');replay(t,'sp-no');replay(this.tag,'pg-pop');return true}
 take(id,t){this.detail('weapons',id);if(this.locked(t))return;const me=this.me;if(!me)return;this.learn('take');replay(t,'pg-hit');if(this.held?.id===id)snd('tick');else{snd('click');try{M.combat?.giveWeapon?.(me,id);me.gun=id}catch(e){console.error('playground equip',e)}}this.sync();this.detail('weapons',id,true)}
 add(id,t){this.detail('cards',id);if(this.locked(t))return;const me=this.me,c=cardInfo(id);if(!me||!c)return;if(this.count(id)>=(c.max||99)){snd('error');replay(t,'sp-no');replay(this.right.querySelector('.pg-note')||this.right,'pg-pop');return}
  this.learn('take');replay(t,'pg-hit');snd('confirm');let ok=false;try{ok=M.match?.pickCard?.(me,id)}catch(e){console.error('playground card',e)}if(!ok){me.cards.push(id);try{M.stats.refreshStats(me)}catch{}}
  this.sync();replay(t._n,'pg-pop');this.detail('cards',id,true)}
 drop(id,t){if(this.locked(t))return;const me=this.me,i=me?.cards.lastIndexOf(id)??-1;if(i<0){snd('error');replay(t,'sp-no');return}
  me.cards.splice(i,1);this.learn('less');this.refresh();snd('back');replay(t,'pg-hit');this.sync();if(this.tab==='cards')this.detail('cards',id,true);else if(this.shown)this.detail(...this.shown,true)}
 clearAll(){const me=this.me;if(this.book||!me?.cards.length)return;me.cards.length=0;this.refresh();snd('back');this.sync();if(this.shown)this.detail(...this.shown,true);this.home()}
 /** After taking cards away: new numbers, and leftovers of the old ones (bubble, second winds, fuel) go too. */
 refresh(){const me=this.me;try{const s=M.stats.refreshStats(me),st=me.status;me.hp=clamp(me.hp,1,me.maxHp);if(!s.bubble)st.bubble=0;if(st.winds>s.secondWinds)st.winds=s.secondWinds;if(!s.blockEmpower)st.empower=false;me.fuel=Math.min(me.fuel||0,s.jetpack);if(me.weapon.ammo>s.mag)me.weapon.ammo=s.mag}catch(e){console.error('playground stats',e)}}

 // ---- the right side: what the thing under your finger does, next to what you have
 detail(kind,id,force){if(!force&&this.shown?.[1]===id)return;this.shown=[kind,id];const R=this.right,out=[],mine=this.cards,def=this.held;let q,name,desc,sub,act=null;
  if(PAGES[kind].list)return this.about(kind,this.tiles[kind].get(id)?._x);
  if(kind==='weapons'){const w=WEAPONS[id],s=stat(w,mine);if(!w||!s)return;q=TIER_UI[w.tier||0];name=w.name;desc=w.desc;const same=def?.id===id,o=!same&&def?stat(def,mine):null,top=most();sub=q.name+' · '+(s.melee?'one swing a press':s.burst>1?s.burst+' shots a press':s.auto?'hold to keep firing':'one shot a press');
   out.push(h('div.pg-r.head',h('span',mine.length?'With your cards':''),h('b','This'),o&&h('i','Yours')));
   ROWS.forEach(([l,f,u,low],i)=>{const v=f(s),y=o?f(o):NaN,ok=Number.isFinite(v),oy=Number.isFinite(y),d=ok&&oy&&num(v)!==num(y)?(low?v<y:v>y)?'up':'down':'',k=x=>Math.sqrt(clamp(x/top[i],0,1))*100+'%';
    out.push(h('div.pg-r',h('span',say(l,s)),h('b',{class:d},ok?word(v,u,i):'none'),o&&h('i',oy?word(y,u,i):'none'),h('u',ok&&h('s',{class:d,style:{width:k(v)}}),oy&&h('em',{style:{left:k(y)}}))))});
   out.push(h('p.pg-small','Knockout: body hits, up close'+(s.burn?', plus fire':'')));
   act=same?h('span.pg-note','In your hand'):this.book||this.knows('take')?null:h('span.pg-do',this.cap('Enter','jump','A'),'Take it')}
  else{const c=cardInfo(id);if(!c)return;q=RARITY_UI[c.rarity]||RARITY_UI.common;name=c.name;desc=M.draft?.cardInfo?.(id)?.line||c.desc.replace(/\n/g,' ');const own=this.count(id),full=own>=(c.max||99);sub=q.name+(c.max===1?' · one is enough':c.max<99?' · up to '+c.max:' · stacks');
   const A=stat(def,full?without(mine,id):mine),B=stat(def,full?mine:[...mine,id]);let n=0;
   if(A&&B)for(const[l,f,u,low]of FIELDS){const x=f(A),y=f(B);if(!(Math.abs(x-y)>1e-4)||num(x)===num(y)||n>5)continue;if(!n++)out.push(h('div.pg-r.head',h('span',def?'With the '+def.name:''),h('b',full?'With it':own?'One more':'With it'),h('i',full?'Without':'Now')));
     out.push(h('div.pg-r',h('span',say(l,A)),h('b',{class:(low&&l!=='Bubble returns in'?y<x:y>x)?'up':'down'},num(y)+u),h('i',x?num(x)+u:'none')))}
   if(!n&&c.needs&&def)out.push(h('p.pg-small','Does little for the '+def.name+'.'));
   if(own)out.push(h('span.pg-note',full&&c.max>1?'You have all '+c.max+' that help':full?'You have it':'You have '+own));
   act=this.book?null:h('span.pg-do',!full&&!this.knows('take')&&[this.cap('Enter','jump','A'),own?'One more':'Take it'],own>0&&!this.knows('less')&&[this.cap('X','reload','X'),'One less'])}
  R.classList.toggle('card',kind==='cards');R.style.setProperty('--c',q.color);R.style.setProperty('--d',q.dark);R.replaceChildren(h('div.pg-face',kind==='weapons'?fit(h('span.pg-big.gun',weaponImage(id,384)),id,2.1,1.4):h('span.pg-big',cardImage(id,384))),h('div.pg-txt',h('h3',name),h('small',{class:'pg-sub'},h('i.pg-dot'),sub),h('p',desc),act),h('div.pg-facts',out))}

 /** The right side for a drink, a power-up or a zombie. */
 about(kind,x){if(!x)return;const R=this.right,un=x.met===false,c=x.color,F=un?[]:FACTS[kind](x).filter(f=>f&&f[1]!=null);R.classList.remove('card');R.style.setProperty('--c',c);R.style.setProperty('--d',shade(c));
  R.replaceChildren(h('div.pg-face.tall',h('span.pg-big',{class:un?'unmet':''},x.pic&&cardImage(x.pic,384))),h('div.pg-txt',h('h3',un?'Not met yet':x.name||x.id),h('p',un?'You will know it when you see it.':kind==='zombies'?x.how||HOW[x.id]||'Aim for the head and keep moving.':wordy(x).replace(/\n/g,' '))),h('div.pg-facts',F.map(([l,v])=>h('div.pg-r.fact',h('span',l),h('b',v)))))}

 // ---- keeping the shelf true
 sync(){const g=this.held?.id,L=this.cards,W=this.tiles;this.sig=this.sign();for(const[id,t]of W.weapons)t.classList.toggle('on',id===g);
  for(const[id,t]of W.cards){const n=this.count(id),c=cardInfo(id);t.classList.toggle('on',n>0);t._n.textContent=n?'x'+n:'';t.classList.toggle('full',n>=(c?.max||99))}
  const old=this.cur?._chip,ids=[...new Set(L)];this.mine.replaceChildren(...(ids.length?ids.map(id=>{const c=cardInfo(id),n=this.count(id),b=focusable(h('button.pg-chip',{type:'button',title:c?.name,'aria-label':(c?.name||id)+' x'+n,style:{'--c':(RARITY_UI[c?.rarity]||RARITY_UI.common).color}},cardImage(id,96),n>1&&h('b','x'+n)),{click:()=>this.book?this.detail('cards',id):this.drop(id,b),sfx:'none'});b._chip=id;b._id=id;b.addEventListener('pointerenter',()=>this.detail('cards',id));return b}):[h('span.pg-empty',this.book?'None yet. You will earn some, the hard way.':'None yet. Take what you like, as often as you like.')]));
  this.clear.hidden=this.book||!L.length;if(old){const n=[...this.mine.children].find(b=>b._chip===old)||this.mine.querySelector('[data-f]');n?this.focus(n):this.home()}
  if(this.want.cards==='mine'&&this.tab==='cards')this.filter()}
 sign(){const L=this.cards;return(this.held?.id||'')+'|'+L.length+'|'+L[L.length-1]}
 labels(){this.lb.replaceChildren(this.cap('Q','shield','LB')||'');this.rb.replaceChildren(this.cap('E','dash','RB')||'');this.fk.replaceChildren(this.pad()?this.cap('','next','Y'):'');this.sk.replaceChildren(this.pad()?'':this.cap('F')||'');this.el.classList.toggle('pads',this.pad());this.el.classList.toggle('fingers',this.touch());
  const p=playing()&&!this.book&&!this.touch()&&!this.knows('open');this.again.replaceChildren(...(p?[this.cap('Tab','playground','VIEW'),'opens this again']:[]))}
 go(v,quiet){const moved=this.tab!==v;this.tab=v;this.page(v);for(const k in this.pages)this.pages[k].hidden=k!==v;const K=this.kinds;this.tabs.forEach(t=>{const on=t._v===v;t.hidden=!K.includes(t._v);t.classList.toggle('on',on);t.setAttribute('aria-selected',on)});this.zones[2].hidden=!!PAGES[v].list;
  this.chips.replaceChildren(...FILTERS[v].map(([k,l,c],i)=>{const b=focusable(h('button.pg-f',{type:'button',style:c?{'--c':c}:{}},c&&h('i'),l),{click:()=>this.pick(k),sfx:'none'});b._k=k;return b}));this.filter();this.sync();if(!quiet){snd('click');this.home()}else if(moved)this.home()}
 pick(k,keep){this.want[this.tab]=k;snd('click');this.body.scrollTop=0;this.filter();const b=[...this.chips.children].find(b=>b._k===k);replay(b,'pg-hit');if(!keep)this.focus(b);else this.home(true)}
 filter(){const kind=this.tab,q=this.find.value.trim().toLowerCase().split(/\s+/).filter(Boolean),want=this.want[kind];for(const b of this.chips.children)b.classList.toggle('on',b._k===want);
  const hay=(k,id)=>{if(PAGES[k].list){const x=this.tiles[k].get(id)?._x||{};return(x.met===false?'':(x.name||id)+' '+wordy(x)).toLowerCase()}const x=k==='weapons'?WEAPONS[id]:cardInfo(id);return((x?.name||id)+' '+(x?.desc||'')+' '+(k==='weapons'?TIER_UI[x?.tier||0].name+' '+(x?.cls||''):x?.rarity)).toLowerCase()},hit=(k,id)=>q.every(w=>hay(k,id).includes(w)),fits=id=>want==='all'||!!PAGES[kind].list||(want==='mine'?this.count(id)>0:kind==='weapons'?(WEAPONS[id].tier||0)===want:cardInfo(id)?.rarity===want);
  let n=0;for(const[id,t]of this.tiles[kind]){const ok=hit(kind,id)&&fits(id);t.hidden=!ok;n+=ok}
  const all={drinks:[...this.tiles.drinks.keys()],drops:[...this.tiles.drops.keys()],zombies:[...this.tiles.zombies.keys()],weapons:WEAPON_IDS.filter(i=>WEAPONS[i]),cards:(M.stats?.CARDS||[]).map(c=>c.id)};this.tabs.forEach(t=>{const k=t._v;t.lastChild.textContent=PAGES[k].list?'':q.length?all[k].filter(id=>hit(k,id)).length:all[k].length});
  this.none.hidden=n>0;if(!n)this.none.replaceChildren(h('b',want==='mine'&&!q.length?'No cards yet':'Nothing by that name'),h('span',want==='mine'&&!q.length?'The ones you hold show up here':!PAGES[kind].list&&this.tabs[kind==='weapons'?1:0].lastChild.textContent>0&&q.length?'Look under '+(kind==='weapons'?'Cards':'Weapons'):'Try All, or a shorter word'))}

 // ---- moving about: five rows on top of each other, so every direction always leads somewhere
 items(z){return z&&!z.hidden?[...z.querySelectorAll('[data-f]')].filter(e=>e!==this.find&&e.getClientRects().length):[]}
 mark(e){this.cur?.classList.remove('cur');this.cur=e;e.classList.add('cur');if(e._id)this.detail(e._kind||'cards',e._id);if(e._kind)this.at[this.tab]=e._id}
 focus(e){if(!e)return;const was=this.cur;if(this.tap){if(e!==was)snd('hover');this.mark(e)}else{if(e!==was)this.mark(e);e.focus({preventScroll:true})}if(this.body.contains(e))e.scrollIntoView({block:'nearest'});else e.scrollIntoView?.({block:'nearest',inline:'nearest'})}
 /** The best place to start: where you were, what you hold, or the first one. */
 home(top){const L=this.items(this.body),T=this.tiles[this.tab],t=!top&&[T.get(this.at[this.tab]),T.get(this.tab==='weapons'?this.held?.id:this.cards.at(-1))].find(t=>t&&!t.hidden);this.focus(t||L[0]||this.chips.querySelector('.on'))}
 move(dx,dy){const Z=this.zones,c=this.cur,z=Z.findIndex(z=>z.contains(c)),L=this.items(Z[z]);let i=L.indexOf(c);if(i<0){this.home();return}
  if(dx){if(c._adjust){c._adjust(dx);return}const n=L[i+dx];n?this.focus(n):this.bump(c,dx);return}
  if(Z[z]===this.body){const y=c.offsetTop,x=c.offsetLeft;let b=null,by=1e9,bx=1e9;for(const t of L){const d=(t.offsetTop-y)*dy,o=Math.abs(t.offsetLeft-x);if(d>2&&(d<by-2||d<by+2&&o<bx)){b=t;by=d;bx=o}}if(b){this.focus(b);return}}
  for(let k=z+dy;k>=0&&k<Z.length;k+=dy){const N=this.items(Z[k]);if(!N.length)continue;const a=c.getBoundingClientRect(),m=a.left+a.width/2;let S=N;
   if(Z[k]===this.body){const v=this.body.getBoundingClientRect(),w=N.filter(t=>{const r=t.getBoundingClientRect();return r.top>v.top-4&&r.bottom<v.bottom+4});if(w.length){const y=dy>0?w[0].offsetTop:w[w.length-1].offsetTop;S=w.filter(t=>t.offsetTop===y)}}
   else{const on=N.find(t=>t.classList.contains('on'));if(on){this.focus(on);return}}
   this.focus(S.reduce((p,t)=>{const r=t.getBoundingClientRect(),d=Math.abs(r.left+r.width/2-m);return d<p[1]?[t,d]:p},[S[0],1e9])[0]);return}
  this.bump(c,0)}
 bump(e){replay(e,'sp-no')}
 press(){const c=this.cur;if(!c||!c.getClientRects().length){this.home();return}c.click()}
 turn(d=1){this.learn('turn');const K=this.kinds,i=K.indexOf(this.tab);this.go(K[(i+d+K.length)%K.length])}
 nextFilter(d=1){this.learn('filter');const F=FILTERS[this.tab],i=F.findIndex(f=>f[0]===this.want[this.tab]);this.pick(F[(i+d+F.length)%F.length][0],true)}
 less(){const c=this.cur;if(c?._kind==='cards'||c?._chip)this.drop(c._id,c);else snd('error')}
 /** Keys, and a gamepad that arrives as keys (one person, or everybody while paused). true = handled. */
 key(e){if(this.tap)return false;if(e.pad&&e.seat&&e.seat!==this.seat&&!G.paused)return true;const k=e.code,rep=e.repeat,D={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]}[k];
  if(document.activeElement===this.find&&k==='Escape'&&!e.pad){if(this.find.value){this.find.value='';this.filter()}else this.home();return true}
  setDevice(null,'keys');if(D){this.move(...D);return true}if(rep)return true;
  if(k==='Enter'||k==='NumpadEnter'||k==='Space')this.press();else if(k==='Escape'||k==='Tab')this.hide();else if(k==='KeyQ'||k==='KeyE')this.turn(k==='KeyQ'?-1:1);
  else if(k==='Slash'&&e.pad)this.nextFilter();else if(k==='Slash'||k==='KeyF'){this.learn('find');this.find.focus();this.find.select()}else if(/^Digit[1-6]$/.test(k)){const f=FILTERS[this.tab][+k[5]-1];if(f)this.pick(f[0],true)}
  else if(['Minus','NumpadSubtract','Backspace','Delete','KeyX'].includes(k))this.less();else if(k==='KeyC'&&!e.ctrlKey&&!e.metaKey)this.clearAll();return true}
 /** Several people: this person's own pad, straight from the seat. */
 pads(dt){const s=this.seat,t=s.tap,ls=s.ls,n=this.nav;for(const[b,x,y]of[['up',0,-1],['down',0,1],['left',-1,0],['right',1,0]])if(t.has(b)){this.move(x,y);n.k=null}
  const k=ls.m>.5?(Math.abs(ls.x)>Math.abs(ls.y)?(ls.x>0?'right':'left'):ls.y>0?'down':'up'):null;if(k!==n.k){n.k=k;n.t=.36;if(k&&!n.hold)this.step(k)}else if(k&&!n.hold&&(n.t-=dt)<0){n.t=.11;this.step(k)}if(ls.m<.3)n.hold=false;
  if(t.has('a'))this.press();if(t.has('x'))this.less();if(t.has('y'))this.nextFilter();if(t.has('lb')||t.has('rb'))this.turn(t.has('lb')?-1:1);if(t.has('b')||t.has('view'))this.hide()}
 step(k){this.move(k==='left'?-1:k==='right'?1:0,k==='up'?-1:k==='down'?1:0)}

 // ---- open and close: one frame each
 show(){if(this.open)return;const s=this.seat,n=seats.length,v=s.view,inside=n>1&&n<3&&!G.paused&&s.el&&v.w*v.h>=.49;if(!inside&&[...shelves.values()].some(o=>o.open&&!o.inside)){snd('error');return}
  this.open=true;this.inside=inside;this.stamp=performance.now();this.book=!(G.mode==='practice'&&playing()&&this.me);this.tap=n>1&&!G.paused&&s.device?.kind==='pad';
  const E=this.el,W=innerWidth*(inside?v.w:1),H=innerHeight*(inside?v.h:1),R=parseFloat(getComputedStyle(document.documentElement).fontSize)||16;E.className='pg'+(W/H<1.25?' narrow':'')+(H/R/Math.max(1,G.settings?.textSize||1)<40?' short':'')+(inside?' inside':'')+(this.tap?' tap':'')+(this.book?' book':'')+(n>1?' several':'');
  E.style.setProperty('--seat',hex(this.me?.team??s.team));this.who.textContent=n>1?(this.me?.name||s.name||'Player '+(s.i+1)):'';const zom=this.book&&G.mode==='zombies';E.classList.toggle('zom',zom);if(!this.kinds.includes(this.tab))this.tab='weapons';this.title.textContent=zom?'Good to know':this.book?'Weapons and cards':'Playground';this.tag.textContent=this.book?'Just to read':'';this.tag.hidden=!this.book;
  (inside?s.el:root).append(E);E.hidden=false;if(inside)s.el.dataset.shelf='1';else root.classList.add('pg-open');
  this.foot.hidden=this.book;if(!this.book){this.bots.setOptions([...Array(9-n).keys()],G.actors.filter(a=>!a.isMe).length);this.skill.set(G.match?.difficulty||'normal')}
  this.find.value='';this.shown=null;this.labels();if(n>1)s.busy=true;if(!G.paused&&playing()&&!this.tap)G.input?.unlock?.(s);if(this.book&&n<2&&playing()&&!G.paused)this.froze=G.paused=true;
  this.nav={k:null,t:0,hold:true};if(!this.tap)this.scope=focusScope(E,{first:this.left,back:()=>this.hide(),key:e=>this.key(e)});this.go(this.tab,true);this.home();snd('open')}
 hide(quiet){if(!this.open)return;this.open=false;this.stamp=performance.now();this.scope?.release();this.scope=null;this.el.hidden=true;if(this.seat.el)delete this.seat.el.dataset.shelf;if(!this.inside)root.classList.remove('pg-open');this.seat.busy=false;if(this.froze)this.froze=G.paused=false;
  if(quiet===true)return;snd('back');if(!G.paused&&playing()&&!this.tap)G.input?.lock?.(this.seat)}
 /** Nothing can hurt you while you shop; the party goes on behind the shelf. */
 update(dt){if(!this.open)return;const me=this.me;if(!seats.includes(this.seat)||!me&&playing()){this.hide(true);return}
  if(!this.book&&!G.paused)for(const s of this.inside?[this.seat]:seats)if(s.actor)s.actor.protect=Math.max(s.actor.protect||0,.3);
  if(this.tap)this.pads(dt);if(this.open&&(this.t+=dt)>.15){this.t=0;if(!this.fitted&&this.tab==='weapons'){this.fitted=true;for(const[id,t]of this.tiles.weapons){if(t._fit)continue;if(t.querySelector('canvas.ready')){t._fit=true;fit(t,id,2.2,1.5)}else this.fitted=false}}if(this.sign()!==this.sig){this.sync();if(this.shown)this.detail(...this.shown,true)}}}}

// ---------------------------------------------------------------- the module's front door
const shelf=s=>shelves.get(s)||shelves.set(s,new Shelf(s)).get(s);
const ask=(a,s)=>{try{return G.input?.prompt?.(a,s)}catch{return null}};
/** Open it for one person (default: the first). In a running round, alone, the game waits while you read; two people read in their own half; more must pause first. */
export function show(seat=seats[0]){if(!root||!seat)return false;if(playing()&&!G.paused){if(G.draft||seat.draft)return false;if(G.mode!=='practice'&&seats.length>2){bus.emit('notice',{a:seat.actor,text:'Pause to read the book'});return false}}shelf(seat).show();return true}
export function hide(seat){for(const s of shelves.values())if(!seat||s.seat===seat)s.hide()}
export const isOpen=seat=>seat?!!shelves.get(seat)?.open:[...shelves.values()].some(s=>s.open);
const shut=()=>{for(const s of shelves.values())s.hide(true)};
function toggle(e){const seat=e?.seat||seatOf(e?.a)||seats[0],s=shelves.get(seat);if(s&&performance.now()-s.stamp<200)return;if(s?.open)s.hide();else if(show(seat)&&G.mode==='practice')shelf(seat).learn('open')}   // one press can arrive twice: as an event and on the seat's own pad

// ---- the small sign in the corner of every view, and the one time the shelf opens by itself
let auto=0,fresh=0;const quiet=()=>/[?&](auto|bench)\b/.test(location.search)&&!/[?&]shelf\b/.test(location.search)||G.playOpts?.auto;   // tests and speed runs want the picture for themselves
function sign(s){let e=signs.get(s);if(!e){e=h('button.pg-sign',{type:'button',tabIndex:-1,'aria-label':'Weapons and cards',onclick:()=>show(s)},h('kbd.pg-k'),h('span','Weapons and cards'));e.hidden=true;e._v='';signs.set(s,e)}if(s.el&&e.parentNode!==s.el)s.el.append(e);
 const on=G.mode==='practice'&&G.phase==='play'&&!G.paused&&!G.draft&&!!s.actor&&!shelves.get(s)?.open&&!(seats.length<2&&G.input?.device==='touch');if(!on){if(!e.hidden)e.hidden=true;return}
 const k=seats.length>1&&s.device?.kind,p=k==='pad'||k!=='kb'&&G.input?.device==='pad',wise=known('open',p?'pad':'kb');if(wise!==e.hidden)e.hidden=wise;if(wise)return;const t=ask('playground',s)||(p?'VIEW':'TAB'),v=t+p+(fresh>0);if(v!==e._v){e._v=v;e.firstChild.textContent=t;e.firstChild.classList.toggle('pad',p);e.classList.toggle('new',fresh>0)}}
export function update(dt){if(fresh>0)fresh-=dt;for(const s of seats)sign(s);for(const s of shelves.values())s.update(dt);
 if(auto>0&&G.phase==='play'&&!G.paused&&!isOpen()&&(auto-=dt)<=0){auto=0;fresh=20;if(seats.length<3)for(const s of seats)show(s)}}   // three and more would fight over one page: there the signs light up instead

export async function init(r){root=r;document.head.append(h('style',{textContent:CSS}));
 await Promise.all([opt('stats','../game/stats.js'),opt('combat','../game/combat.js'),opt('match','../game/match.js'),opt('puppet','../game/puppet.js'),opt('bot','../game/bot.js'),opt('draft','./draft.js')]);
 bus.on('playground',toggle);for(const n of['menu','matchend','pause','seats','play'])bus.on(n,shut);bus.on('levelready',()=>{shut();develop();fresh=0;auto=G.mode==='practice'&&!quiet()?1.3:0});
 bus.on('device',()=>{for(const s of shelves.values())if(s.open){s.labels();if(s.shown)s.detail(...s.shown,true)}})}

const CSS=`
.pg{--z:calc(var(--text)*var(--k,1));--gx:var(--mx,5%);--gy:var(--my,5%);position:absolute;inset:0;z-index:60;pointer-events:auto;font-size:var(--t2);line-height:1.2;color:var(--ink);background:linear-gradient(90deg,rgba(18,46,82,.62),rgba(18,46,82,.3) 48%,rgba(18,46,82,.08) 78%)}
#ui.pg-open #hud,#ui.pg-open #seats,#ui.pg-open .st-pause,.seat[data-shelf]>:not(.pg){visibility:hidden!important}
/* every width that holds words grows with the player's own text size */
.pg button{font:inherit}.pg .sp-panel{padding:0;border-radius:1.4rem}.pg .sp-panel::before{display:none}
.pg-left{position:absolute!important;left:var(--gx);top:var(--gy);bottom:var(--gy);width:min(calc(52rem*var(--z)),calc(100% - 2*var(--gx) - 27rem*var(--z) - 1.4rem));display:flex;flex-direction:column;gap:.7rem;padding:1.1rem 1.4rem 1.35rem!important}
.pg-right{position:absolute!important;right:var(--gx);top:var(--gy);width:calc(27rem*var(--z));max-height:calc(100% - 2*var(--gy));display:flex;flex-direction:column;overflow:hidden;padding-bottom:1.3rem!important}
.several .pg-left,.several .pg-right{outline:.336rem solid var(--seat);outline-offset:-.024rem}
.pg-head{display:flex;align-items:center;gap:.8rem;min-height:2.7rem}.pg-head h2{margin:0;font:400 var(--t4)/1 var(--num);white-space:nowrap}.pg-tag{padding:.2rem .75rem .28rem;border-radius:.7rem;font-weight:600;color:#fff;background:#2f74c8;white-space:nowrap}.pg-who{display:none;font-weight:600;padding:.2rem .75rem .28rem;border-radius:.7rem;color:#fff;background:var(--seat);text-shadow:0 .06em .1em rgba(0,0,0,.45);white-space:nowrap}.several .pg-who{display:block}
.pg-again{display:flex;align-items:center;gap:.5rem;margin-left:auto;font-size:var(--t1);font-weight:600;color:var(--ink-soft);white-space:nowrap}.pg-x{display:grid;place-items:center;flex:none;width:2.7rem;height:2.7rem;border-radius:.8rem;font-size:var(--t3)!important;color:var(--ink-soft)}.pg-tag~.pg-again:empty{margin-left:auto}.pg-x:hover{background:#f0d9ac!important;color:var(--ink)}
.pg-k{display:inline-grid;place-items:center;min-width:1.55em;height:1.55em;padding:0 .4em;border-radius:.4em;font:700 max(.86em,var(--t1))/1 var(--font);color:var(--ink);background:#fffdf7;box-shadow:0 0 0 .08em #c9ab77,0 .16em 0 .04em #b18f55;white-space:nowrap;flex:none}.pg-k.pad{color:#fff;background:#3a404c;box-shadow:0 .16em 0 #171a20;border-radius:.6em}.pg-k.pA{background:#4c9f36}.pg-k.pX{background:#3478c9}.pg-k.pY{background:#c98a10}
.pg-row{display:flex;align-items:center;gap:.55rem}.pg-own{min-height:3.5rem;padding:.24rem .5rem .24rem 1rem;border-radius:1.05rem;background:#f6e2bb;box-shadow:inset 0 .12rem .156rem rgba(130,84,20,.22)}.pg-own>b{font-weight:600;white-space:nowrap}.pg-empty{align-self:center;font-weight:600;color:var(--ink-soft);white-space:nowrap}
.pg-mine{flex:1;min-width:0;display:flex;gap:.6rem;padding:.3rem .5rem;overflow-x:auto;scrollbar-width:none}.pg-mine::-webkit-scrollbar{display:none}
.pg-chip{position:relative;flex:none;width:2.9rem;height:2.9rem;border-radius:.7rem;background:radial-gradient(circle at 50% 35%,color-mix(in srgb,var(--c),#fff 45%),var(--c) 80%)!important}.pg-chip canvas{position:absolute;inset:.1rem;width:calc(100% - .2rem);height:calc(100% - .2rem)}.pg-chip b{position:absolute;right:-.4rem;bottom:-.25rem;padding:.02rem .3rem .06rem;border-radius:.45rem;font:400 var(--t1)/1.05 var(--num);background:var(--amber);color:var(--ink)}
.pg-b{padding:.35rem .9rem .4rem!important;border-radius:.75rem;font-weight:600!important;background:#fffaf0!important;box-shadow:0 .16rem 0 var(--cream-side);white-space:nowrap;position:relative}.pg-b:hover{background:var(--amber-hi)!important}
.pg-tab{position:relative;display:flex;align-items:baseline;gap:.5rem;padding:.42rem 1rem .5rem!important;border-radius:.9rem;font-weight:600!important;font-size:var(--t3)!important;line-height:1.15!important;color:var(--ink-soft)!important;white-space:nowrap}.pg-tab small{font-size:var(--t1)}.pg-tab:hover{background:#f6e2bb!important}.pg-tab.on{color:var(--ink)!important;background:linear-gradient(var(--amber-hi),var(--amber) 55%)!important;box-shadow:0 .2rem 0 var(--amber-side)}
.pg-search{margin-left:auto;flex:0 1 calc(14rem*var(--z));min-width:0;display:flex;align-items:center;min-height:2.9rem;padding:0 .6rem 0 1rem;border-radius:.9rem;background:#f6e2bb;box-shadow:inset 0 .12rem .156rem rgba(130,84,20,.22);cursor:text}.pg-search:focus-within{box-shadow:0 0 0 .168rem var(--amber)}#ui .pg-find{flex:1;min-width:0;width:100%;border:0;background:none;font:500 var(--t2)/1.2 var(--font);color:var(--ink)}.pg-find::placeholder{color:#7a6540}.pads .pg-search{display:none}
.pg-bar2{display:flex;flex-direction:column;gap:.65rem}.pg-chips{display:flex;flex-wrap:wrap;gap:.45rem}.pg-f{position:relative;display:flex;align-items:center;gap:.45rem;padding:.28rem .8rem .34rem!important;border-radius:.75rem;font-weight:600!important;color:#5a5244!important;background:#f8e8c8!important;white-space:nowrap}.pg-f i{width:.95rem;height:.95rem;border-radius:.3rem;background:var(--c)}.pg-f:hover{color:var(--ink)!important}.pg-f.on{color:var(--cream-hi)!important;background:#3a404c!important}
.pg-wrap{position:relative;flex:1;min-height:0}.pg-body{position:absolute;inset:0 -.5rem;padding:.4rem .5rem;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;scrollbar-width:thin;scrollbar-color:var(--cream-side) transparent}
.pg-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(calc(10.7rem*var(--z)),1fr));gap:.75rem .7rem}
.pg-t{--nh:calc(2.1rem*var(--z));--ph:5.05rem;position:relative;height:calc(5.3rem + var(--nh));border-radius:1rem;cursor:pointer;background:var(--cream-hi);box-shadow:0 0 0 .108rem var(--cream-line),0 .264rem 0 .06rem var(--cream-side);scroll-margin:.6rem;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;transition:transform .12s var(--out)}
.pg-pic{position:absolute;inset:.26rem .26rem var(--nh);border-radius:.8rem;overflow:hidden;background:radial-gradient(circle at 50% 40%,color-mix(in srgb,var(--c),#fff 50%),var(--c) 85%)}.pg-pic canvas{position:absolute;left:50%;top:50%;width:5.3rem;height:5.3rem;margin:-2.65rem;transition:transform .16s var(--pop)}.gun .pg-pic canvas,.pg .pg-big.gun canvas{--s:calc(var(--ph)*var(--f,1.1));width:var(--s);height:var(--s);margin:calc(var(--s)*var(--fy,-.5)) 0 0 calc(var(--s)*var(--fx,-.5))}
.pg-pic:has(canvas:not(.ready))::after,.pg-big:has(canvas:not(.ready))::after{content:"";position:absolute;left:50%;top:50%;width:3.4rem;height:3.4rem;margin:-1.7rem;border-radius:50%;background:radial-gradient(circle at 38% 32%,#fff9,#fff3 60%,#fff0 72%);animation:pg-wait .7s ease-in-out infinite alternate}@keyframes pg-wait{to{transform:scale(1.35);opacity:.35}}
.pg-name{position:absolute;left:.12rem;right:.12rem;bottom:.04rem;height:var(--nh);display:grid;place-items:center;font-weight:600;white-space:nowrap}.pg-name.long{font-size:var(--t1)}
.pg-t:hover,.pg-t.cur{transform:translateY(-.12rem)}.pg-t:hover canvas,.pg-t.cur canvas{transform:scale(1.07)}.pg-t:active{transform:translateY(.144rem)}
.pg-t.on{background:linear-gradient(var(--amber-hi),var(--amber));box-shadow:0 0 0 .168rem var(--amber),0 .312rem 0 .108rem var(--amber-side)}
.pg-n,.pg-in{position:absolute;right:-.26rem;top:-.34rem;display:none;place-items:center;min-width:2rem;height:2rem;padding:0 .45rem;border-radius:.65rem;font:400 var(--t2)/1 var(--num);color:var(--ink);background:linear-gradient(var(--amber-hi),var(--amber));box-shadow:0 .12rem 0 var(--amber-side)}.pg-t.on .pg-n,.pg-t.on .pg-in{display:grid}.pg-in{font-size:1rem;padding:0}
.pg-less{position:absolute;left:-.26rem;top:-.34rem;display:none;place-items:center;width:2rem;height:2rem;border-radius:.65rem;color:#fff;font-size:1rem;background:var(--red);box-shadow:0 .12rem 0 var(--red-side)}.pg-less::after{content:"";position:absolute;inset:-.48rem}.pg:not(.book):not(.pads) .pg-t.on .pg-less{display:grid}
.book .pg-t{cursor:default}
.zom .pg-search{display:none}.zom .pg-tab{padding:.42rem .85rem .5rem!important}.zom .pg-tab small{display:none}
.pg-grid.big{grid-template-columns:repeat(auto-fill,minmax(calc(13.5rem*var(--z)),1fr));gap:.8rem .7rem}.pg-t.info{height:calc(10.2rem + var(--nh))}.pg-t.info .pg-pic canvas,.pg-t.info:hover .pg-pic canvas{width:9.8rem;height:9.8rem;margin:-4.9rem}
.unmet canvas{filter:brightness(0) opacity(.34)}.pg-t.unmet .pg-name{color:var(--ink-soft)}.pg-face.tall{height:14rem}.pg-face.tall .pg-big canvas{width:13.4rem;height:13.4rem;margin:-6.7rem}.pg-face.tall+.pg-txt p{margin-top:.5rem}.pg-r.fact,.pg-r:not(:has(i)){grid-template-columns:1fr auto}.pg-r.fact>span{white-space:normal}.pg.short .pg-face.tall,.pg.narrow .pg-face.tall{height:6rem}
[data-nav=keys] .pg [data-f]:focus::after{inset:-.34rem;border-radius:1.2rem}.pg.tap .cur::after{content:"";position:absolute;inset:-.34rem;border-radius:1.2rem;border:var(--mark);box-shadow:var(--mark-edge);animation:sp-ring .13s var(--out);pointer-events:none;z-index:3}.pg.tap [data-f]:focus:not(.cur)::after{display:none!important}
.pg-foot{gap:.75rem;border-top:.108rem solid var(--cream-line);padding-top:.8rem}.pg-foot .sp-row{flex:1;min-width:0;min-height:3.2rem;padding:.12rem .4rem .12rem 1rem;gap:.4rem;border-radius:.95rem}.pg-foot .sp-row-label{font-size:var(--t2)}.pg-foot .sp-stepper .sp-row-ctl{flex:0 1 calc(13.5rem*var(--z));width:auto;min-width:0}.pg-foot .sp-step-btn{width:2.5rem;height:2.5rem;font-size:1.1rem;border-radius:.7rem;margin-top:-.12rem}.pg-foot .sp-step-val{font-size:var(--t3)}.pg-foot .sp-pips{display:none}
.pg-none{position:absolute;inset:30% 0 auto;display:flex;flex-direction:column;align-items:center;gap:.5rem;font-weight:600;color:var(--ink-soft)}.pg-none b{font:400 var(--t4)/1 var(--num);color:var(--ink)}
.pg-face{position:relative;flex:0 1 12.6rem;height:12.6rem;min-height:4.5rem;overflow:hidden;background:radial-gradient(circle at 50% 42%,color-mix(in srgb,var(--c),#fff 52%),var(--c) 92%)}.pg-big canvas{position:absolute;left:50%;top:50%;width:12rem;height:12rem;margin:-6rem}.pg-face{--ph:12.6rem}.pg-face.tall{flex-basis:14rem}
.pg-txt{flex:none;padding:.8rem 1.4rem .1rem}.pg-txt h3{margin:0;font:400 var(--t4)/1.05 var(--num)}.pg-sub{display:flex;align-items:center;gap:.5rem;margin:.25rem 0 .5rem;font-size:var(--t1);font-weight:600;color:var(--ink-soft)}.pg-dot{flex:none;width:.95rem;height:.95rem;border-radius:.3rem;background:var(--c)}.pg-txt p{margin:0;font-weight:600;text-wrap:pretty;white-space:pre-line}
.pg-do{display:flex;align-items:center;gap:.5rem;margin-top:.7rem;font-weight:600;font-size:var(--t2)}.pg-do .pg-k:not(:first-child){margin-left:.8rem}.pg-note{display:inline-block;margin-top:.65rem;padding:.15rem .75rem .25rem;border-radius:.7rem;font-weight:600;background:var(--amber)}
.pg-facts{flex:none;padding:.55rem 1.4rem 0}.pg-r{position:relative;display:grid;grid-template-columns:1fr calc(5.1rem*var(--z)) calc(5.1rem*var(--z));align-items:baseline;gap:.25rem;padding:.2rem 0 .5rem}.pg-r>span{font-weight:600;white-space:nowrap}.pg-r>b,.pg-r>i{text-align:right;white-space:nowrap;font:400 var(--t3)/1.1 var(--num)}.pg-r>i{font-size:var(--t2);color:#75674e}.pg-r.head{border:0;padding:.12rem 0 0;color:var(--ink-soft);font-size:var(--t1)}.pg-r.head>span{white-space:normal}.pg-r.head>b,.pg-r.head>i{font:600 var(--t1)/1.15 var(--font);color:var(--ink-soft);white-space:normal}
.pg-r>u{position:absolute;left:0;right:0;bottom:.08rem;height:.3rem;border-radius:.15rem;background:#eed9b0}.pg-r s{position:absolute;left:0;top:0;bottom:0;border-radius:inherit;background:#a99a7c}.pg-r s.up{background:#4c9f36}.pg-r s.down{background:#d8604f}.pg-r em{position:absolute;top:-.15rem;bottom:-.15rem;width:.2rem;margin-left:-.1rem;border-radius:.12rem;background:var(--ink)}
.pg .up{color:#2f7d1c}.pg .down{color:#b93a28}.pg-small{margin:.45rem 0 0;font-size:var(--t1);font-weight:600;color:var(--ink-soft)}
.pg-hit{animation:pg-hit .24s var(--out)}@keyframes pg-hit{0%{transform:scale(1.04,.88)}45%{transform:scale(.97,1.05)}}.pg-pop{animation:pg-pop .3s var(--pop)}@keyframes pg-pop{0%{transform:scale(1.5) rotate(-6deg)}}
/* half a screen: the details lie below the grid */
.pg.narrow{--gx:4%;--gy:3.5%;--dh:calc(5.2rem + 14rem*var(--z))}.pg.narrow .pg-left{right:var(--gx);width:auto;bottom:calc(var(--gy) + var(--dh) + 1.3rem);gap:.6rem;padding:.9rem 1.2rem 1.1rem!important}.pg.narrow .pg-right{left:var(--gx);width:auto;top:auto;bottom:var(--gy);height:var(--dh);display:grid;grid-template:auto 1fr/minmax(0,.86fr) minmax(0,1fr);padding:0!important}.pg.narrow .pg-face{height:6.4rem}.pg.narrow .pg-big canvas{width:6.6rem;height:6.6rem;margin:-3.3rem}.pg.narrow .pg-face{--ph:6.4rem}.pg.narrow .pg-txt{grid-area:2/1;padding:.6rem .4rem 0 1.2rem}.pg.narrow .pg-facts{grid-area:1/2/3/3;padding:.7rem 1.2rem .5rem;overflow:hidden}.pg.narrow .pg-again{display:none}.pg.narrow:not(.several) .pg-again{display:flex;visibility:hidden;width:0;overflow:hidden}.pg.narrow .pg-who{margin-left:auto}.pg.narrow .pg-t{--ph:4.35rem;height:calc(4.6rem + var(--nh))}.pg.narrow .pg-pic canvas{width:4.4rem;height:4.4rem;margin:-2.2rem}.pg.narrow .pg-small,.pg.narrow .pg-r:nth-child(n+6)~.pg-note{display:none}.pg.narrow .pg-right.card .pg-face{height:7.8rem}.pg.narrow .pg-right.card .pg-big canvas{width:8rem;height:8rem;margin:-4rem}
.pg.narrow.inside .pg-head{position:absolute;right:1.1rem;top:1.35rem;z-index:1}.pg.narrow.inside .pg-head h2{display:none}.pg.narrow.inside .pg-own{margin-right:calc(4rem + 6rem*var(--z))}.pg.narrow .pg-chips{gap:.3rem}.pg.narrow .pg-f{padding:.28rem .5rem .34rem!important}.pg.narrow .pg-r:has(i){grid-template-columns:1fr calc(4.3rem*var(--z)) calc(4.3rem*var(--z))}.pg.narrow .pg-r>span{white-space:normal}.pg.narrow.inside.book .pg-own{margin-right:17rem}
/* phones, and half a screen lying down */
.pg.short{--gx:max(1.6rem,env(safe-area-inset-left));--gy:.96rem}.pg.short .pg-left{gap:.45rem;padding:.72rem 1.08rem .84rem!important;width:calc(100% - 2*var(--gx) - 24rem*var(--z) - 1rem)}.pg.short .pg-right{width:calc(24rem*var(--z))}.pg.short .pg-face{--ph:4.5rem;flex-basis:4.4rem;min-height:0}.pg.short .pg-bar2{flex-direction:row;flex-wrap:wrap;justify-content:space-between}.pg.short .pg-search{flex-basis:8rem}.pg.short .pg-txt{padding-top:.48rem}.pg.short .pg-r{padding:.05rem 0 .34rem}.pg.short .pg-foot{padding-top:.45rem}.pg.short .pg-foot .sp-row{min-height:2.7rem}.pg.short .pg-small,.pg.short .pg-sub,.pg.short .pg-r:nth-child(n+7){display:none}.pg.short .pg-do,.pg.short .pg-note{margin-top:.4rem}
/* the sign in the corner */
.pg-sign{position:absolute;left:5%;top:5%;display:flex;align-items:center;gap:.5em;padding:.32em .7em .36em .4em!important;border-radius:.7em;pointer-events:auto;font:600 var(--h2,2.6vh)/1.2 var(--font)!important;color:#fff!important;background:rgba(24,38,58,.62)!important;opacity:.9;transition:opacity .3s}.pg-sign .pg-k{font-size:.86em}.pg-sign:hover{opacity:1}.pg-sign.new{background:rgba(24,38,58,.8)!important;opacity:1;animation:pg-new 1.1s ease-in-out 6 alternate}@keyframes pg-new{to{transform:scale(1.07)}}
@media (prefers-reduced-motion:reduce){.pg *,.pg-sign{animation-duration:.01s!important}}
.pg.short .pg-head{position:absolute;right:.9rem;top:.75rem;min-height:2.4rem;z-index:1}.pg.short .pg-head h2,.pg.short .pg-again{display:none}.pg.short .pg-own{margin-right:3.2rem}.pg.short.book .pg-own{margin-right:13rem}.pg.short.several .pg-own{margin-right:10rem}
`;

/** view.html?kind=ui&file=playground&state=weapons|cards|book|search|two|six|auto, and in Zombies zombies|drinks|drops|zcards : fakes a player with four cards. */
export async function preview(state){G.mode='practice';G.phase='play';const box=h('div',{id:'seats',style:{position:'absolute',inset:0,pointerEvents:'none'}});root.append(box);const n=state==='two'?2:state==='six'?6:1;for(let i=1;i<n;i++)join({kind:'pad',pad:i});layout(box);
 for(const s of seats){const a=s.actor=makeActor({isMe:true,name:['Rudy','Mochi','Clover','Ziggy','Gus','Olaf'][s.i],team:s.team});a.alive=true;a.weapon.def=WEAPONS[s.i?'Minigun':'PewPistol'];a.cards=['BiggerMag','BiggerMag','BiggerMag','Beefy','Vampire'];M.stats?.refreshStats(a);G.actors.push(a)}G.me=seats[0].actor;for(let i=0;i<8-n&&i<5;i++)G.actors.push(makeActor({}));
 self.__pg={shelves,seats,show,hide,update,bus,G,M,knockout,rate,ROWS,WEAPONS};if(state==='sign'){update(.01);return}
 const zom=/^(zombies|drinks|drops|zcards)$/.test(state);if(zom){G.mode='zombies';G.paused=true;G.zseen={guest:214,runner:31,gassy:6};const m=async f=>{try{return await import(`../game/zombies/${f}.js`)}catch(e){console.warn('book: '+f,e.message)}},st=await m('state'),kinds=await m('kinds');await kinds?.loaded;Object.assign(G.Z,{round:7,parts:{kinds,drinks:await m('drinks'),drops:await m('drops')}});part_rules();await new Promise(r=>setTimeout(r,60))}
 if(state==='book'){G.mode='rounds';G.paused=true}show(seats[n===6?3:0]);if(n===2)show(seats[1]);const S=shelf(seats[n===6?3:0]);if(state==='cards'||n===2){S.go('cards');S.detail('cards','HotBarrel')}else if(state==='search'){S.find.value='bounce';S.filter()}else if(zom)S.go(state==='zcards'?'cards':state);else S.detail('weapons','PirateCannon')}
