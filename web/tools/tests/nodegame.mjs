// The whole game without a browser: real rules, physics, bots and maps in Node, no pictures. Fast and gentle on the machine; use it for everything that is not about looks.
//   import {boot} from './nodegame.mjs';const g=await boot({map:'SlopPalace',mode:'zombies',bots:2,people:1,seed:7});g.run(60,()=>…);   people get a bot's hands (g.G.me.bot=null to steer yourself)
import {register} from 'module';
const ROOT=new URL('../../',import.meta.url).href,W=ROOT+'vendor/';
register('data:text/javascript,'+encodeURIComponent(`const R=${JSON.stringify(ROOT)},W=${JSON.stringify(W)},map={'three':'three.module.js','three-mesh-bvh':'three-mesh-bvh.js','postprocessing':'postprocessing.js','n8ao':'n8ao.js','three/examples/jsm/postprocessing/Pass.js':'addons/Pass.js'};
export async function resolve(s,c,n){return map[s]?{url:W+map[s],shortCircuit:true,format:'module'}:n(s,c)}
export async function load(u,c,n){return u.startsWith(R)&&u.endsWith('.js')?n(u,{...c,format:'module'}):n(u,c)}`));
{const g=globalThis;g.self=g.window=g;g.addEventListener=g.removeEventListener=()=>{};g.localStorage??={getItem:()=>null,setItem(){}};
 const ctx=()=>new Proxy({},{get:(o,k)=>k==='getImageData'||k==='createImageData'?(x,y,w,h)=>{w=h?w:x;h=h||y;return{data:new Uint8ClampedArray(w*h*4),width:w,height:h}}:k==='measureText'?()=>({width:10}):()=>({addColorStop(){},setTransform(){}}),set:()=>true});
 const el=()=>({getContext:ctx,style:{setProperty(){}},dataset:{},classList:{add(){},remove(){},toggle(){},contains:()=>false},width:1,height:1,append(){},prepend(){},appendChild(){},remove(){},setAttribute(){},addEventListener(){},querySelector:()=>null,querySelectorAll:()=>[],children:[],toDataURL:()=>''});
 g.document={createElement:el,createElementNS:el,addEventListener(){},body:el(),head:el(),documentElement:el(),hasFocus:()=>true,querySelector:()=>null,fonts:{load:async()=>{},add(){}}};
 g.FontFace=class{load(){return Promise.resolve(this)}};g.location={search:'',href:ROOT};g.matchMedia=()=>({matches:false,addEventListener(){}});g.requestAnimationFrame=()=>0;g.Image=class{};g.innerWidth=1280;g.innerHeight=720}
export const seed=s=>{Math.random=()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
export async function boot({map='SlopPalace',mode='zombies',bots=2,people=1,difficulty='normal',seed:sd=7,auto=true,opts={}}={}){seed(sd);const im=p=>import(ROOT+p),errors=[],was=console.error;console.error=(...a)=>{const t=a.map(x=>String(x?.stack||x)).join(' ').slice(0,600);if(!errors.includes(t)){errors.push(t);was('[game]',t)}};
 const THREE=await im('vendor/three.module.js'),{G}=await im('js/game/state.js'),seats=await im('js/game/seats.js'),{bus}=await im('js/util.js'),W=await im('js/weapons/index.js');await W.loadWeapons();G.scene=new THREE.Scene();G.settings={};G.engine=null;
 const M={phys:await im('js/game/physics.js'),mov:await im('js/game/movement.js'),stats:await im('js/game/stats.js'),com:await im('js/game/combat.js'),nav:await im('js/game/nav.js'),bot:await im('js/game/bot.js'),lev:await im('js/level.js'),mat:await im('js/game/match.js')};
 const md=(await im(`js/maps/${map}.js`)).default,L=new M.lev.Level();L.night=mode==='zombies';L.sky=md.sky||{};L.map=md;md.build(L);L.finish();G.level=L;G.map=md;G.world=new M.phys.World(L.collision);G.nav=M.nav.buildNav(L,G.world);
 for(let i=1;i<people;i++)seats.join({kind:'pad',pad:-1},{auto:true});if(auto)seats.seats[0].auto=true;
 await M.mat.startMatch({mode,map,bots,difficulty,target:0,...opts});for(const a of G.actors)a.puppet=null;if(G.phase==='loading')G.phase='play';
 const step=dt=>{G.dt=dt;G.time+=dt;const A=G.actors;for(const a of A)if(a.bot&&a.alive&&!a.horde)a.bot.think(dt);G.pre?.(dt);for(const a of A.slice())if(a.alive&&!a.horde)M.mov.stepMovement(a,dt);for(const a of A.slice())if(a.alive&&!a.horde)M.com.stepWeapon(a,dt);M.com.stepProjectiles(dt);M.mat.stepMatch(dt)};
 return{G,M,THREE,bus,seats,WEAPONS:W.WEAPONS,errors,step,/** s seconds of game; f(i) after each step, return false to stop */run(s,f,dt=1/60){const n=Math.round(s/dt);for(let i=0;i<n;i++){step(dt);if(f&&f(i)===false)return i*dt}return s}}}
