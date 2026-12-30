// Boot and frame loop: loads everything, wires the modules together, runs the simulation in a fixed order.
import * as THREE from 'three';
import {bus,clamp,load} from './util.js';import {G} from './game/state.js';import {startAudio,setListener} from './audio.js';
import {FrameClock,probe} from './bench.js';import {loadWeapons,WEAPONS} from './weapons/index.js';import {loadSurfaces} from './surfaces.js';import {withSeat,home,layout,join} from './game/seats.js';import {Level} from './level.js';
export const MAPS=['Castle','NeonYard','FrostLine','Suburb','Stadium'],CHARS=['Bear','Cat','Bunny','Fox','Panda','Frog','Duck','Croc'];
const params=new URLSearchParams(location.search),opt=(p)=>import(p).catch(e=>(console.error('module '+p,e.message),null));   // a broken part must not stop the game
const FX=['particles','muzzle','shots','impacts','blast','hits','trails','auras'],UI=['banners','hud','draft','results','playground','settings','menu'],SFX=['sfx/move','sfx/combat','sfx/ui','sfx/ambience','music/player'];
G.maps={};G.chars={};
const M={};
async function boot(){
 const canvas=document.getElementById('game'),root=document.getElementById('ui');
 M.settings=await opt('./ui/settings.js');G.settings=M.settings?.settings||{fov:85,sens:1,shake:1,quality:'high'};
 const [eng,inp,phys,mov,com,mat,nav,bot,pup,vm,cam,shr]=await Promise.all(['./engine.js','./input.js','./game/physics.js','./game/movement.js','./game/combat.js','./game/match.js','./game/nav.js','./game/bot.js','./game/puppet.js','./game/viewmodel.js','./game/camera.js','./game/shrine.js'].map(opt));
 Object.assign(M,{phys,mov,com,mat,nav,bot,pup,vm,cam,shr});
 G.clock=new FrameClock();G.engine=new eng.Engine(canvas);G.renderer=G.engine.renderer||G.renderer;G.scene=G.engine.scene||G.scene;home();
 G.renderer.debug.checkShaderErrors=!!navigator.webdriver;G.renderer.transmissionResolutionScale=.5;   // asking after shader errors makes the processor wait for the graphics card, so only tests do it; the black hole's lens redraws the whole arena: a half-size copy is enough for a bent picture
 G.input=new inp.Input(canvas);
 await Promise.all([loadWeapons(),loadSurfaces(),...MAPS.map(m=>import(`./maps/${m}.js`).then(x=>G.maps[m]=x.default).catch(e=>console.error('map '+m,e.message))),...[...CHARS,'Person'].map(c=>import(`./characters/${c}.js`).then(x=>G.chars[c]=x.default).catch(e=>console.error('char '+c,e.message)))]);
 M.fx=[];for(const f of FX){const m=await opt(`./fx/${f}.js`);if(m){try{m.init?.(G.scene);M.fx.push(m);G.fx[f]=m}catch(e){console.error('fx '+f,e)}}}
 M.ui={};for(const u of UI){const m=u==='settings'?M.settings:await opt(`./ui/${u}.js`);if(m){try{await m.init?.(root);M.ui[u]=m}catch(e){console.error('ui '+u,e)}}}
 M.snd={};for(const s of SFX)M.snd[s]=await opt(`./${s}.js`);M.stage=await opt('./ui/stage.js');
 for(const e of['pointerdown','keydown'])addEventListener(e,()=>startAudio(),{capture:true});
 const box=document.createElement('div');box.id='seats';box.style.cssText='position:absolute;inset:0;pointer-events:none';root.prepend(box);layout(box);addEventListener('resize',()=>{layout();G.engine.resize()});bus.on('seats',()=>G.engine.resize());G.engine.resize();
 for(let i=1;i<(+params.get('players')||1);i++)join({kind:'pad',pad:-1},{auto:true});   // ?players=4: a test sofa, bots at the pads
 bus.on('play',play);bus.on('menu',toMenu);bus.on('settings',()=>G.engine.setQuality?.(G.settings.quality));
 requestAnimationFrame(frame);setTimeout(sewAhead,6000);
 const auto=params.get('auto'),timed=params.get('bench');if(timed!==null){const g=k=>params.get(k)||undefined;self.__bench(+timed||30,{map:auto||g('map'),mode:g('mode'),bots:+(g('bots')??5),quality:g('quality'),limit:g('limit'),diff:g('diff'),char:g('char'),show:true}).then(r=>console.log('[bench] '+r.words?.join(' ')))}
 else if(auto)await play({mode:params.get('mode')||'practice',map:auto,bots:+(params.get('bots')??5),difficulty:params.get('diff')||'normal',target:+(params.get('target')||10),char:params.get('char')||'Bear',team:+(params.get('team')||0)});else toMenu();
 self.__ready=1;self.__info=()=>({phase:G.phase,actors:G.actors.length})}
const tick=()=>new Promise(r=>setTimeout(r,30));
/** Wait for the driver without freezing the page: the loading picture keeps moving. */
async function shadersReady(){const t=performance.now();while(performance.now()-t<20000&&G.renderer.info.programs.some(p=>p.isReady&&!p.isReady()))await tick()}
export async function play(o){G.phase='loading';const ban=M.ui.banners,md=G.maps[o.map]||Object.values(G.maps)[0];M.stage?.leaveStage?.();ban?.loading?.(.05,md.name,o.mode==='rounds'?'Rounds':'Practice');await tick();
 try{M.mat.clearMatch?.();
  if(G.level?.map!==md){if(G.level){G.scene.remove(G.level.root);G.level.root.traverse(m=>{if(m.isMesh)m.geometry.dispose();if(m.isInstancedMesh)m.dispose()})}
   const L=new Level();L.sky=md.sky||{};L.map=md;md.build(L);await tick();ban?.loading?.(.35);L.finish();G.level=L;G.map=md;ban?.loading?.(.5);await tick();
   G.world=new M.phys.World(L.collision);ban?.loading?.(.65);await tick();G.nav=M.nav?.buildNav(L,G.world);ban?.loading?.(.8);await tick();G.scene.add(L.root);M.shr?.buildSpots(L);G.engine.setLevel(L);G.engine.prewarm([G.scene]);await tick()}   // the graphics driver starts on the shaders now, side by side with the toys being sewn below
  for(const s of G.seats){s.rig||=new M.cam.CameraRig(s);s.vm||=new M.vm.ViewModel(s);if(!s.camera.parent)G.scene.add(s.camera)}home();
  G.mode=o.mode;G.playOpts=o;await M.mat.startMatch(o);ban?.loading?.(.9);await tick();bus.emit('levelready',{level:G.level});step(1/60);const more=[M.pup?.samples,M.shr?.showcase?.()].filter(Boolean);G.engine.prewarm([G.scene,...more]);await shadersReady();if(!navigator.webdriver||params.has('warm')){G.engine.upload?.(more);await shadersReady()}   /* tests draw in software, there this only costs time */ G.engine.render(1/60);await tick();G.engine.render(1/60);for(let t=performance.now();G.engine.skyBusy&&!navigator.webdriver&&performance.now()-t<9000;)await tick();   // the clouds are painted behind the loading picture, not during the fight
  ban?.loading?.(1);ban?.loaded?.();
  if(G.phase==='loading')G.phase='play';M.snd['music/player']?.start?.('match');if(!params.has('auto')&&!o.auto)G.input.lock?.()}
 catch(e){console.error('play',e.stack||e);toMenu()}}
export function toMenu(){G.phase='menu';G.paused=false;G.slow=1;M.mat?.clearMatch?.();M.snd['music/player']?.start?.('menu');G.input.unlock?.();M.stage?.enterStage?.();M.ui.menu?.show?.()}
/** While somebody is still choosing in the menu, melt the rivals' guns one by one: that is work the loading picture no longer has to wait for. */
let sewn=0;function sewAhead(){const ids=Object.keys(WEAPONS);if(sewn>=ids.length)return;if(G.phase==='menu'&&!document.hidden)safe('sew',()=>M.pup?.warm?.([ids[sewn++]]));setTimeout(sewAhead,300)}
const fail={},_e=new THREE.Euler();
const safe=(n,f,a,b)=>{try{f(a,b)}catch(e){if(!fail[n]){fail[n]=1;console.error('step '+n,e.stack||e)}}};
// one named function per job, made once: nothing in the loop leaves rubbish behind for the browser to sweep up in the middle of a fight
const J={think:(a,dt)=>a.bot.think(dt),move:(a,dt)=>M.mov.stepMovement(a,dt),shoot:(a,dt)=>M.com.stepWeapon(a,dt),proj:dt=>M.com.stepProjectiles(dt),match:dt=>M.mat.stepMatch(dt),spots:dt=>M.shr?.stepSpots(dt),tick:(f,dt)=>f(G.time,dt),
 input:dt=>G.input.update(dt),stage:dt=>M.stage?.renderStage?.(dt),puppet:(a,dt)=>a.puppet?.update(dt),camera:dt=>G.rig?.update(dt),vm:dt=>G.vm?.update(dt),eyes:(s,real,dt)=>withSeat(s,J.look,real,dt),look:(real,dt)=>{safe('camera',J.camera,real);safe('vm',J.vm,dt)},update:(m,dt)=>m?.update?.(dt),draw:dt=>G.engine.render(dt)};
function step(dt){G.dt=dt;G.time+=dt;const A=G.actors;
 for(const a of A)if(a.bot&&a.alive)safe('bot',J.think,a,dt);
 for(const a of A)if(a.alive)safe('move',J.move,a,dt);
 for(const a of A)if(a.alive)safe('weapon',J.shoot,a,dt);
 safe('proj',J.proj,dt);safe('match',J.match,dt);safe('spots',J.spots,dt);
 const T=G.level?.tick;if(T)for(const f of T)safe('tick',J.tick,f,dt)}
let _t=0;const mark=k=>{const n=performance.now();probe[k]=n-_t;_t=n};
/** The clock leaves out screen refreshes that would break the beat and hands over an even step, so motion does not shiver. The newest mouse movement is read at the start of every picture. */
function frame(t){requestAnimationFrame(frame);if(self.__hold)return;const dt=G.clock.next(t,G.settings?.frameRate);if(!dt)return;const a=performance.now();tickFrame(dt);probe.on?.(t,performance.now()-a)}
/** One rendered frame of dt seconds (tests call it directly: self.__frame(1/60)). */
function tickFrame(real){_t=performance.now();safe('input',J.input,real);mark('input');
 if(G.phase==='menu'||(G.phase==='loading'&&!G.level)){safe('stage',J.stage,real);safe('uimenu',J.update,M.ui.menu,real);return}
 const dt=G.paused?0:real*G.slow;if(dt>0&&G.phase!=='loading'){const n=dt>.02?2:1;for(let i=0;i<n;i++)step(dt/n)}mark('sim');
 if(!G.paused){for(const a of G.actors)safe('puppet',J.puppet,a,dt);for(const s of G.seats)J.eyes(s,real,dt);for(const f of M.fx)safe('fx',J.update,f,dt)}
 const c=G.camera;if(c)setListener(c.position.x,c.position.y,c.position.z,c.rotation.order==='YXZ'?c.rotation.y:_e.setFromQuaternion(c.quaternion,'YXZ').y);mark('toys');
 for(const k in M.ui)safe(k,J.update,M.ui[k],real);mark('ui');safe('render',J.draw,real);mark('draw')}
self.__frame=tickFrame;self.M_play=play;self.G=G;self.M=M;self.bus=bus;
boot().catch(e=>{console.error('boot',e.stack||e);self.__ready=1});
