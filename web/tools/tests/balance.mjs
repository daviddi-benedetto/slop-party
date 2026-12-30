// Weapon balance bench, no browser: the game's own physics, maps, bots, cards and combat code in plain Node.
//   node tools/tests/balance.mjs ttk [trials]            seconds and shots to knock out a dodging 100 health toy at 5/15/30/60 m, for a person's hand
//   node tools/tests/balance.mjs duel [rounds] [maps] [part/parts]   every gun against every gun, win rates per distance
//   node tools/tests/balance.mjs hold                     one pull, one shot: holds, taps and mashes every weapon with and without rate cards; fails loudly
//   node tools/tests/balance.mjs ffa [matches] [maps]    6 equal toys, random guns: knockouts per minute held (like Tools/balance/balance_report.py)
//   node tools/tests/balance.mjs human [matches] [diffs] Rounds to 10: how often a person-like player wins against 5 rivals, catch-up and cards
//   node tools/tests/balance.mjs cards [rounds]          one card against no card, same gun: which cards decide a fight
// A tier is a promise: rarer must win more. TARGET below says how often each tier should win its duels; every weapon within 5 of it. '+-' behind a number: the truth lies that near, 19 times out of 20.
// MOD='{"Vortex":{"damage":120,"proj":{"speed":25}}}' tries other weapon numbers without touching a file (all commands). BENCH=1 with duel: every gun only against five yardsticks, quicker.
// BOT='{"err":2}' tries other bot numbers in 'human'. Add SEED=n for another set of dice, OUT=file.json to keep the numbers.
import {register} from 'module';import fs from 'fs';register('./hook.mjs',import.meta.url);
const ROOT=new URL('../../',import.meta.url).href;
{globalThis.self=globalThis;globalThis.window=globalThis;globalThis.addEventListener=()=>{};globalThis.localStorage??={getItem:()=>null,setItem(){}};
 const ctx=()=>new Proxy({},{get:(o,k)=>k==='getImageData'||k==='createImageData'?(x,y,w,h)=>{w=h?w:x;h=h||y;return{data:new Uint8ClampedArray(w*h*4),width:w,height:h}}:k==='measureText'?()=>({width:10}):()=>({addColorStop(){},setTransform(){}}),set:()=>true});
 globalThis.document={createElement:()=>({getContext:ctx,style:{},width:1,height:1}),createElementNS:()=>({style:{},addEventListener(){}}),addEventListener(){},documentElement:{style:{},dataset:{}},fonts:{load:async()=>{},add(){}}};
 globalThis.FontFace=class{load(){return Promise.resolve(this)}};globalThis.location={search:''};globalThis.matchMedia=()=>({matches:false});globalThis.requestAnimationFrame=()=>0}
const seed=s=>{Math.random=()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};seed(+(process.env.SEED||7));
const im=p=>import(ROOT+p),{Vector3}=await import('three'),THREE=await import('three');
const {G,makeActor}=await im('js/game/state.js'),{bus,clamp,rand,pick,wrapPi,DEG}=await im('js/util.js'),{WEAPONS,WEAPON_IDS,loadWeapons}=await im('js/weapons/index.js');await loadWeapons();
if(process.env.MOD)for(const [k,v] of Object.entries(JSON.parse(process.env.MOD))){const {proj,melee,...r}=v,d=WEAPONS[k];if(!d){console.error('MOD: no weapon '+k);process.exit(1)}Object.assign(d,r);if(proj)Object.assign(d.proj,proj);if(melee)Object.assign(d.melee,melee)}
export const TARGET=[45,48,51,55,59],NEAR=5;                       // percent of duels won, per tier, and how far one weapon may be off
const pm=n=>'+-'+(98/Math.sqrt(Math.max(1,n))).toFixed(0).padEnd(2);
const phys=await im('js/game/physics.js'),mov=await im('js/game/movement.js'),S=await im('js/game/stats.js'),C=await im('js/game/combat.js'),{buildNav}=await im('js/game/nav.js'),B=await im('js/game/bot.js'),{Level}=await im('js/level.js'),mat=await im('js/game/match.js');
const DT=1/60,PRESS=5.5;                                           // a person presses the trigger at most this often a second
const say=console.log,warned=new Set();console.error=(...a)=>{const k=String(a[0]);if(!warned.has(k)){warned.add(k);process.stderr.write(a.map(x=>String(x?.stack||x)).join(' ').slice(0,400)+'\n')}};
const med=a=>{a=[...a].sort((x,y)=>x-y);return a.length?a[a.length>>1]:NaN},pc=x=>(100*x).toFixed(0).padStart(4)+'%',pad=(s,n)=>String(s).padEnd(n),num=(x,n=6,d=1)=>(Number.isFinite(x)?x.toFixed(d):'-').padStart(n);
const maps={};
async function useMap(id){if(!maps[id]){const md=(await im(`js/maps/${id}.js`)).default,L=new Level();L.sky=md.sky||{};L.map=md;md.build(L);L.finish();const w=new phys.World(L.collision);G.world=w;maps[id]={L,w,n:buildNav(L,w)}}const m=maps[id];G.level=m.L;G.map=m.L.map;G.world=m.w;G.nav=m.n;return m}
function flatRoom(){const L=new Level();L.floor(0,0,0,200,200,null);const g=new THREE.BoxGeometry(200,2,200).toNonIndexed();g.deleteAttribute('uv');g.deleteAttribute('normal');g.translate(0,-1,0);G.level={pads:[],tick:[],healths:[],shrines:[],spawns:[],killY:-50};G.world=new phys.World(g);G.nav=null}
const cool=[];                                                      // health tins, same numbers as shrine.js
const TIN={heal:50,time:12};{const t=fs.readFileSync(new URL('js/game/shrine.js',ROOT),'utf8');const a=t.match(/\bHEAL=([\d.]+)/),b=t.match(/\bHEAL_TIME=([\d.]+)/);if(a)TIN.heal=+a[1];if(b)TIN.time=+b[1]}
function tins(dt){const H=G.level.healths;for(let i=0;i<H.length;i++){const h=H[i];h.left=Math.max(0,(h.left||0)-dt);h.ready=!(h.left>0);if(!h.ready)continue;for(const a of G.actors)if(a.alive&&a.hp<a.maxHp&&Math.hypot(a.pos.x-h.x,a.pos.z-h.z)<1.3&&Math.abs(a.pos.y-h.y)<1.6){a.hp=Math.min(a.maxHp,a.hp+TIN.heal);h.left=TIN.time;break}}}
function step(){G.dt=DT;G.time+=DT;for(const a of G.actors)if(a.bot&&a.alive)a.bot.think(DT);for(const a of G.actors)if(a.alive)mov.stepMovement(a,DT);for(const a of G.actors)if(a.alive)C.stepWeapon(a,DT);C.stepProjectiles(DT)}
/** Fresh body with this gun and these cards. */
function arm(a,gun,cards=[]){a.cards=[...cards];a.gun=gun;a.slots=[];a.stats=null;a.scale=1;a.eye=1.42;a.maxHp=a.hp=100;a.alive=true;a.vel.set(0,0,0);for(const k in a.intent)a.intent[k]=typeof a.intent[k]==='number'?(k==='slot'?-1:0):false;for(const k in a.status)a.status[k]=k==='burnBy'?null:0;
 a.weapon.def=null;C.giveWeapon(a,gun);a.slots=[gun];S.resetLife(a);mov.resetMovement?.(a);a.onGround=true;a.kos=a.streak=0;bus.emit('spawn',{a});a.protect=0;a.weapon.equip=1;a.weapon.ammo=a.stats.mag;a.fuel=a.stats.jetpack||0}

// ---------------------------------------------------------------- a person's hand
/** An average player: reads the target a sixth of a second late, shakes about a degree, less when aiming, leads slow shots fairly well, taps semi-automatic guns. */
class Hand{constructor(a,o){this.a=a;this.o=o;this.nx=this.ny=0;this.press=0;this.sx=this.sy=0;this.past=[]}
 think(dt){const {a,o}=this,I=a.intent,d=a.weapon.def,p=d.proj,st=a.stats,D=a.pos.distanceTo(o.pos),k=Math.sqrt(dt)*3;I.fire=I.fireHeld=false;
  this.nx+=-this.nx*4*dt+(rand()+rand()+rand()-1.5)*2*k;this.ny+=-this.ny*4*dt+(rand()+rand()+rand()-1.5)*2*k;                                   // slow drift, about 1 wide
  this.past.push([o.pos.x,o.pos.y,o.pos.z,o.vel.x,o.vel.z]);const q=this.past[Math.max(0,this.past.length-10)];if(this.past.length>20)this.past.shift();
  const inst=['hitscan','chain','flame','melee'].includes(p.kind),sp=st.speed||100,ft=inst?0:Math.min(1.4,D/sp),boom=st.explode>1.2&&D>4,look=.16+ft*.85;
  const x=q[0]+q[3]*look-a.pos.x,z=q[2]+q[4]*look-a.pos.z,h=Math.hypot(x,z)||.1,y=q[1]+(boom?.15:this.high?1.42:1)+.5*(st.drop||0)*ft*ft-a.pos.y-a.eye;
  I.ads=D>9&&!st.melee&&d.cls!=='staff'&&p.kind!=='flame';if(st.melee&&D>st.meleeReach+.3){I.z=1;I.sprint=true}else I.z=0;
  const e=(I.ads?.75*(.45+.55*(d.zoom||1)):1.05)+(d.kick||1)*.1;a.yaw=Math.atan2(-x,-z)+this.nx*e*DEG;a.pitch=Math.atan2(y,h)+this.ny*e*.7*DEG;
  if((this.press-=dt)<=0){if(d.auto)I.fire=I.fireHeld=true;else{I.fire=true;this.press=1/PRESS;this.high=Math.random()<.3}}
  if(d.auto&&a.weapon.shots%4===0)this.high=Math.random()<.22;if(a.weapon.ammo<=0&&a.weapon.reload<0)I.reload=true}}
/** The toy you shoot at: strafes, changes its mind, hops. */
class Dodge{constructor(a){this.a=a;this.t=0;this.s=1}think(dt){const I=this.a.intent;if((this.t-=dt)<=0){this.t=rand(.35,1);this.s=Math.random()<.5?-1:1;if(Math.random()<.15)I.jump=true}else I.jump=false;I.x=this.s;I.z=Math.sin(G.time*1.7)*.4}}
function pair(){G.actors.length=0;const a=makeActor({name:'A'}),b=makeActor({name:'B'});a._m={};b._m={};a.fun=b.fun=null;G.actors.push(a,b);G.me=null;return[a,b]}

const numbers=d=>{const s=S.computeStats(d,[]),iv=d.cls==='melee'?s.meleeCd:Math.max(s.interval,d.auto?0:1/PRESS),shot=s.damage*s.pellets*(s.explode>0&&d.cls!=='melee'?1.9*(d.proj.kind==='bolt'?1:.5):1)*(s.cluster?1.6:1);
 const cyc=s.burst>1?s.interval*(.35*(s.burst-1)+1+.25*(s.burst-1)):iv*s.burst,burst=shot*s.burst/cyc,mag=s.melee?NaN:shot*s.mag,time=s.mag/s.burst*cyc;return{shot,burst,mag,sus:s.melee?burst:mag/(time+s.reload)}};
function ttk(gun,D,n){const [a,b]=pair(),T=[],N=[];let hits=0,shots=0;const off=bus.on('hit',e=>{if(e.a===a)hits++});
 for(let i=0;i<n;i++){C.clearProjectiles();arm(a,gun);arm(b,'PewPistol');a.pos.set(0,0,0);b.pos.set(rand(-1,1),0,-D);a.bot=new Hand(a,b);b.bot=new Dodge(b);a.weapon.shots=0;let t0=G.time;for(let s=0;s<.2/DT;s++){a.bot.think(DT);b.bot.think(DT);a.intent.fire=a.intent.fireHeld=false;G.time+=DT;mov.stepMovement(b,DT)}t0=G.time;
  while(b.alive&&G.time-t0<12){const keep=Math.hypot(b.pos.x-a.pos.x,b.pos.z-a.pos.z);step();if(WEAPONS[gun].cls!=='melee'&&keep>.1){const f=D/Math.max(.1,Math.hypot(b.pos.x-a.pos.x,b.pos.z-a.pos.z));if(f>1.15||f<.87){b.pos.x*=f;b.pos.z*=f}}}
  shots+=a.weapon.shots;T.push(b.alive?99:G.time-t0);if(!b.alive)N.push(a.weapon.shots)}
 off();return{t:med(T),lo:[...T].sort((x,y)=>x-y)[n>>2],hi:[...T].sort((x,y)=>x-y)[n*3>>2],shots:med(N),hit:hits/Math.max(1,shots)}}

// ---------------------------------------------------------------- fights on real maps
/** Equal fighters: a decent player, not a bot that goes easy on others. */
export const EVEN={...B.TUNE.hard,track:.6,slow:.1,miss:0,ramp:.01,polite:false,react:.3,err:1.9,lag:.06,turn:9,snap:12,burst:[.5,1.1],pause:[.12,.3],lead:.85,guard:.35,dodge:.45,hop:.6,crowd:9,head:.2,warn:false,duel:1,dmg:1};
const BANDS=[[3.5,6.5],[10,14],[22,28]],BN=['5 m','12 m','25 m'];
function spots(w,n){const out=BANDS.map(()=>[]),p=new Vector3(),q=new Vector3();for(let i=0;i<60000&&out.some(o=>o.length<n);i++){const a=G.nav.random(),b=G.nav.random();if(!a||!b||Math.abs(a.y-b.y)>3)continue;const d=Math.hypot(a.x-b.x,a.z-b.z),k=BANDS.findIndex(r=>d>=r[0]&&d<=r[1]);if(k<0||out[k].length>=n)continue;if(!w.los(p.set(a.x,a.y+1.3,a.z),q.set(b.x,b.y+1.3,b.z)))continue;out[k].push([{x:a.x,y:a.y,z:a.z},{x:b.x,y:b.y,z:b.z}])}return out}
/** One fight to the first knockout (30 s at most: then the healthier one has it). */
function fight(a,b,ga,gb,sp,ca,cb){C.clearProjectiles();for(const h of G.level.healths)h.left=0;arm(a,ga,ca);arm(b,gb,cb);const [p,q]=Math.random()<.5?sp:[sp[1],sp[0]];a.pos.set(p.x,p.y+.02,p.z);b.pos.set(q.x,q.y+.02,q.z);a.yaw=Math.atan2(p.x-q.x,p.z-q.z)+rand(-.5,.5);b.yaw=Math.atan2(q.x-p.x,q.z-p.z)+rand(-.5,.5);
 for(const x of[a,b]){x.bot=new B.Bot(x,'hard');x.bot.t=EVEN;x.bot.reset()}const t0=G.time;
 while(a.alive&&b.alive&&G.time-t0<30){step();tins(DT);for(const x of[a,b])if(x.alive&&x.pos.y<(G.level.killY??-12))C.kill(x,{a:x.lastHitBy,kind:'fall'})}
 const s=a.alive&&!b.alive?1:b.alive&&!a.alive?0:!a.alive?.5:a.hp/a.maxHp>b.hp/b.maxHp+.05?.75:b.hp/b.maxHp>a.hp/a.maxHp+.05?.25:.5;return{s,t:G.time-t0}}
const cmd=process.argv[2]||'ttk',arg=process.argv.slice(3);G.phase='play';G.mode='rounds';G.match=null;const out={};
const ONLY=process.env.ONLY?.split(',');

if(cmd==='ttk'){flatRoom();const n=+(arg[0]||24);say(pad('gun',16)+'tier press  5 m         15 m        30 m        60 m        hits(5/15/30/60)       mag   burst  sustained');
 for(const id of ONLY||WEAPON_IDS){const d=WEAPONS[id],r=[5,15,30,60].map(D=>(d.cls==='melee'?D>15:d.range<D*.9)?{t:NaN,shots:NaN,hit:0}:ttk(id,D,n)),q=numbers(d);out[id]={ttk:r.map(x=>x.t),shots:r.map(x=>x.shots),hit:r.map(x=>x.hit),...q};
  say(pad(id,16)+' '+d.tier+'   '+(d.auto?'hold':'tap ')+r.map(x=>num(x.t>90?NaN:x.t,6,2)+'s '+pad(Number.isFinite(x.shots)?x.shots:'-',4)).join('')+'  '+r.map(x=>pc(x.hit)).join('')+num(q.mag,7,0)+num(q.burst,7,0)+num(q.sus,7,0))}}

if(cmd==='hold'){flatRoom();const [a,b]=pair();let n=0,bad=0;bus.on('shot',e=>{if(e.a===a)n++});bus.on('swing',e=>{if(e.a===a)n++});say(pad('weapon',16)+'auto   held 4 s    with Overdrive    fastest finger, a minute    with every rate card    rate allowed');
 const AUTO=['AssaultRifle','PopcornSMG','Zapper','PlasmaRifle','Minigun','Flamethrower'],ready=(id,c)=>{arm(b,'PewPistol');b.pos.set(40,0,40);arm(a,id,c);a.pos.set(0,0,0);a.stats.mag=a.weapon.ammo=999;n=0};
 const held=(id,c,t=4)=>{ready(id,c);a.intent.fire=a.intent.fireHeld=true;for(let i=0;i<t/DT;i++)step();a.intent.fireHeld=false;for(let i=0;i<30;i++)step();return n},mash=(id,c,t=12)=>{ready(id,c);for(let i=0;i<t/DT;i++){a.hp=c.includes('Adrenaline')?30:100;a.intent.fire=i%4===0;a.intent.fireHeld=i%4<2;step()}return n*60/t};
 for(const id of WEAPON_IDS){const d=WEAPONS[id],k=d.burst||1,cyc=k>1?1+.6*(k-1):1,top=(d.rpm||120)/cyc*(k>1?k/(1+.35*(k-1)/cyc)*0+k:1),h=held(id,[]),o=held(id,['Overdrive','HotBarrel']),m=mash(id,[]),x=mash(id,['Overdrive','Overdrive','HotBarrel','HotBarrel','QuickJab','Adrenaline']),isAuto=AUTO.includes(id),ok=(isAuto?h>9&&!!d.auto:h===k&&o===k&&!d.auto)&&m<=top*1.12&&x<=top*1.35*1.12;if(!ok)bad++;
  say(pad(id,16)+pad(d.auto?'yes':'-',5)+num(h,9,0)+num(o,16,0)+num(m,24,0)+num(x,26,0)+num(top,18,0)+(ok?'':'   << WRONG'))}
 say(bad?bad+' WRONG':'all 28 right');process.exitCode=bad?1:0}

const YARD=['PewPistol','PlasmaRifle','PumpShotgun','AssaultRifle','StormStaff'];
if(cmd==='duel'){const n=+(arg[0]||2),ms=(arg[1]||'Castle,Stadium').split(','),[part,parts]=(arg[2]||'0/1').split('/').map(Number),ids=WEAPON_IDS,[a,b]=pair(),R={};for(const id of ids)R[id]={w:[0,0,0],n:[0,0,0],vs:{}};let time=0,cnt=0;const t0=performance.now();
 for(const m of ms){const {w}=await useMap(m),sp=spots(w,24);let k=0;for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){if(k++%parts!==part)continue;if(process.env.BENCH&&!YARD.includes(ids[i])&&!YARD.includes(ids[j]))continue;if(ONLY&&!ONLY.includes(ids[i])&&!ONLY.includes(ids[j]))continue;for(let r=0;r<n;r++)for(let q=0;q<3;q++){if(!sp[q].length)continue;const f=fight(a,b,ids[i],ids[j],pick(sp[q]));time+=f.t;cnt++;const A=R[ids[i]],Z=R[ids[j]];A.w[q]+=f.s;A.n[q]++;Z.w[q]+=1-f.s;Z.n[q]++;(A.vs[ids[j]]||=[0,0])[0]+=f.s;A.vs[ids[j]][1]++;(Z.vs[ids[i]]||=[0,0])[0]+=1-f.s;Z.vs[ids[i]][1]++}}}
 out.R=R;out.cnt=cnt;out.time=time;process.stderr.write(`${cnt} duels, ${(time/cnt).toFixed(1)} s each, ${((performance.now()-t0)/1000).toFixed(0)} s of machine\n`);if(parts===1)table(R)}
export function table(R){const sum=x=>x.reduce((p,q)=>p+q,0);say(pad('gun',16)+'tier  all       want '+BN.map(x=>x.padStart(6)).join('')+'   beats most / loses most');const rows=Object.entries(R).map(([id,r])=>({id,all:sum(r.w)/sum(r.n),r}));
 for(const {id,all,r} of rows.sort((p,q)=>WEAPONS[p.id].tier-WEAPONS[q.id].tier||q.all-p.all)){const v=Object.entries(r.vs).map(([k,x])=>[k,x[0]/x[1]]).sort((p,q)=>q[1]-p[1]);say(pad(id,16)+' '+WEAPONS[id].tier+'  '+pc(all)+' '+pm(sum(r.n))+'  '+TARGET[WEAPONS[id].tier]+'%'+r.w.map((x,i)=>' '+pc(x/r.n[i])).join('')+(100*all>TARGET[WEAPONS[id].tier]+NEAR?'  << too strong':100*all<TARGET[WEAPONS[id].tier]-NEAR?'  << too weak  ':'                ')+v.slice(0,2).map(x=>x[0]).join(', ')+' / '+v.slice(-2).map(x=>x[0]).join(', '))}
 for(let t=0;t<5;t++){const g=rows.filter(r=>WEAPONS[r.id].tier===t);if(g.length)say(`tier ${t}: want ${TARGET[t]}%, has ${(100*g.reduce((p,q)=>p+q.all,0)/g.length).toFixed(0)}%  (${(100*Math.min(...g.map(x=>x.all))).toFixed(0)} to ${(100*Math.max(...g.map(x=>x.all))).toFixed(0)})`)}}
if(cmd==='merge'){const R={};for(const f of arg){const j=JSON.parse(fs.readFileSync(f)).R;for(const id in j){const r=R[id]||={w:[0,0,0],n:[0,0,0],vs:{}};for(let i=0;i<3;i++){r.w[i]+=j[id].w[i];r.n[i]+=j[id].n[i]}for(const k in j[id].vs){const v=r.vs[k]||=[0,0];v[0]+=j[id].vs[k][0];v[1]+=j[id].vs[k][1]}}}out.R=R;table(R)}

if(cmd==='cards'){const few=+(arg[0]||12)*3*(process.env.GUNS||'a,b,c,d').split(',').length;if(few<100){say(`Only ${few} fights a card: that is +-${(98/Math.sqrt(few)).toFixed(0)}, dice and not an answer. Take at least ${Math.ceil(100/(few/+(arg[0]||12)))} rounds.`);process.exit(1)}
 const n=+(arg[0]||12),[part,parts]=(arg[1]||'0/1').split('/').map(Number),copies=+(process.env.COPIES||1),{w}=await useMap(process.env.MAP||'Castle'),sp=spots(w,24),[a,b]=pair(),guns=(process.env.GUNS||'PewPistol,PlasmaRifle,PumpShotgun,RayGun').split(','),rows=[];
 for(const [i,c] of S.CARDS.entries()){if(i%parts!==part||process.env.CARD&&!process.env.CARD.split(',').includes(c.id))continue;let s=0,k=0;for(let r=0;r<n;r++)for(let q=0;q<3;q++)for(const g of guns){s+=fight(a,b,g,g,pick(sp[q]),Array(Math.min(copies,c.max)).fill(c.id)).s;k++}rows.push([c.id,c.rarity,s/k,k]);out[c.id]=[c.rarity,s,k]}
 for(const r of rows.sort((p,q)=>q[2]-p[2]))say(pad(r[0],18)+pad(r[1],8)+pc(r[2])+' '+pm(r[3])+(Math.abs(r[2]-.5)*Math.sqrt(r[3])<.98?'  cannot be told from 50':''))}

// ---------------------------------------------------------------- whole matches
async function match(mode,map,o){await useMap(map);for(const h of G.level.healths)h.left=0;mat.clearMatch();await mat.startMatch({mode:'rounds',map,bots:5,target:10,char:'Bear',team:0,...o});G.phase='countdown';return G.actors}
const run=(max,cb)=>{const t0=G.time;while(G.time-t0<max&&G.phase!=='over'){step();mat.stepMatch(DT);tins(DT);if(cb)cb()}return G.time-t0};
if(cmd==='ffa'){const n=+(arg[0]||6),ms=(arg[1]||'Castle,Stadium').split(','),H={};let cur;const row=id=>H[id]||=[0,0,0];
 bus.on('ko',e=>{if(e.a&&e.a!==e.v)row(e.a.weapon.def.id)[1]++;row(e.v.weapon.def.id)[2]++;const v=e.v;v._again=G.time+1});
 for(let i=0;i<n;i++){const L=await match('rounds',ms[i%ms.length],{target:9999,difficulty:'hard'});for(const a of L)a._gt=-1;
  run(160,()=>{for(const a of G.actors){if(G.phase==='play'){if(!a.bot||a.bot.constructor!==B.Bot){a.bot=new B.Bot(a,'hard')}a.bot.t=EVEN;if(a.alive&&a._life!==a.deaths){a._life=a.deaths;a.cards=[];a.gun=pick(WEAPON_IDS);arm(a,a.gun);a.kos=a.kos}if(a.alive)row(a.weapon.def.id)[0]+=DT;if(!a.alive&&a._m.hand)mat.pickCard(a,a._m.hand[0])}}})}
 const k=Object.entries(H).map(([id,v])=>({id,m:v[0]/60,ko:v[1],d:v[2],kpm:v[1]/(v[0]/60)})),avg=k.reduce((p,q)=>p+q.kpm,0)/k.length;out.H=H;say(`${n} matches, average ${avg.toFixed(2)} KOs per minute held`);for(const r of k.sort((p,q)=>WEAPONS[p.id].tier-WEAPONS[q.id].tier||q.kpm-p.kpm))say(pad(r.id,16)+' '+WEAPONS[r.id].tier+num(r.m,6)+' min '+num(r.ko,5,0)+' KO '+num(r.d,5,0)+' down '+num(r.kpm,6,2)+' /min '+num(r.ko/Math.max(1,r.d),6,2)+' K/D '+((r.kpm/avg-1)*100).toFixed(0).padStart(5)+'%')}

/** The stand-in for a person in whole matches: walks and shoots like a decent player, warm trigger finger, but no perfect knowledge. */
export const PERSON={...B.TUNE.normal,miss:0,ramp:.01,polite:false,react:.42,err:2.3,lag:.09,turn:7.5,snap:9,burst:[.5,1.1],pause:[.15,.4],lead:.75,guard:.3,dodge:.3,hop:.5,crowd:9,head:.16,warn:false,duel:1,dmg:1};
if(cmd==='human'){const n=+(arg[0]||10),ds=(arg[1]||'normal').split(','),ms=(arg[2]||'Castle,Stadium,Suburb').split(',');const card={};
 if(process.env.BOT)for(const d of ds)Object.assign(B.TUNE[d],JSON.parse(process.env.BOT));
 for(const d of ds){let win=0,place=0,sh=0,hi=0,bs=0,bh=0,ko=0,de=0,len=0,back=0,backN=0,gap=0,wire=0;for(let i=0;i<n;i++){await match('rounds',ms[i%ms.length],{difficulty:d});let last5=null;
   len+=run(900,()=>{const me=G.me;if(G.phase!=='play')return;if(!me.bot||me.bot.t!==PERSON){me.bot=new B.Bot(me,'normal');me.bot.t=PERSON}if(!me.alive&&me._m.hand&&me._m.dead>1.6)mat.pickCard(me,mat.taste(me,me._m.hand));
    if(!last5){const top=Math.max(...G.actors.map(a=>a.kos));if(top>=5){last5=[...G.actors].sort((p,q)=>p.kos-q.kos)[0];last5.at=top}}});
   const t=mat.table(),me=t.findIndex(r=>r.isMe);if(me===0)win++;for(const r of t)if(r.isMe){sh+=r.fun.shots;hi+=r.fun.hits}else{bs+=r.fun.shots;bh+=r.fun.hits}place+=me+1;ko+=G.me.kos;de+=G.me.deaths;const lead=t.find(r=>r.a.id===t[0].id);if(last5){backN++;const r=t.findIndex(x=>x.a===last5);back+=r<=2?1:0}gap+=t[0].kos-t[1].kos;wire+=t[1].kos>=8?1:0;
   for(const r of t)for(const c of new Set(r.cards)){const v=card[c]||=[0,0];v[1]++;if(r.rank===1)v[0]++}}
  out[d]={win:win/n,place:place/n,ko:ko/n,de:de/n,len:len/n,back:back/backN,gap:gap/n,wire:wire/n,n};say(`${pad(d,8)} first ${pc(win/n)}  average place ${(place/n).toFixed(2)}  KO ${(ko/n).toFixed(1)} down ${(de/n).toFixed(1)}  match ${(len/n/60).toFixed(1)} min  last at half time still makes the podium ${pc(back/backN)}  winner's lead ${(gap/n).toFixed(1)}  second within 2 ${pc(wire/n)}  hits: you ${pc(hi/sh)}, bots ${pc(bh/bs)}`)}
 out.cards=card}
if(process.env.OUT)fs.writeFileSync(process.env.OUT,JSON.stringify(out));
