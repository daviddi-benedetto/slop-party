// Boot and frame loop: loads everything, wires the modules together, runs the simulation in a fixed order.
import * as THREE from 'three';
import {bus,clamp,load} from './util.js';import {G} from './game/state.js';import {startAudio,setListener} from './audio.js';
import {loadWeapons,WEAPONS} from './weapons/index.js';import {loadSurfaces} from './surfaces.js';import {Level} from './level.js';
export const MAPS=['Castle','NeonYard','FrostLine','Suburb','Stadium'],CHARS=['Bear','Cat','Bunny','Fox','Panda','Frog','Duck','Croc'];
const params=new URLSearchParams(location.search),opt=(p)=>import(p).catch(e=>(console.error('module '+p,e.message),null));   // a broken part must not stop the game
const FX=['particles','muzzle','shots','impacts','blast','hits','trails','auras'],UI=['banners','hud','draft','results','playground','settings','menu'],SFX=['sfx/move','sfx/combat','sfx/ui','sfx/ambience','music/menu','music/battle'];
G.maps={};G.chars={};
const M={};
async function boot(){
 const canvas=document.getElementById('game'),root=document.getElementById('ui');
 M.settings=await opt('./ui/settings.js');G.settings=M.settings?.settings||{fov:100,sens:1,shake:1,quality:'high'};
 const [eng,inp,phys,mov,com,mat,nav,bot,pup,vm,cam,shr]=await Promise.all(['./engine.js','./input.js','./game/physics.js','./game/movement.js','./game/combat.js','./game/match.js','./game/nav.js','./game/bot.js','./game/puppet.js','./game/viewmodel.js','./game/camera.js','./game/shrine.js'].map(opt));
 Object.assign(M,{phys,mov,com,mat,nav,bot,pup,vm,cam,shr});
 G.engine=new eng.Engine(canvas);G.renderer=G.engine.renderer||G.renderer;G.scene=G.engine.scene||G.scene;G.camera=G.engine.camera||G.camera;
 G.renderer.debug.checkShaderErrors=!!navigator.webdriver;G.renderer.transmissionResolutionScale=.5;   // asking after shader errors makes the processor wait for the graphics card, so only tests do it; the black hole's lens redraws the whole arena: a half-size copy is enough for a bent picture
 G.input=new inp.Input(canvas);
 await Promise.all([loadWeapons(),loadSurfaces(),...MAPS.map(m=>import(`./maps/${m}.js`).then(x=>G.maps[m]=x.default).catch(e=>console.error('map '+m,e.message))),...CHARS.map(c=>import(`./characters/${c}.js`).then(x=>G.chars[c]=x.default).catch(e=>console.error('char '+c,e.message)))]);
 M.fx=[];for(const f of FX){const m=await opt(`./fx/${f}.js`);if(m){try{m.init?.(G.scene);M.fx.push(m);G.fx[f]=m}catch(e){console.error('fx '+f,e)}}}
 M.ui={};for(const u of UI){const m=u==='settings'?M.settings:await opt(`./ui/${u}.js`);if(m){try{await m.init?.(root);M.ui[u]=m}catch(e){console.error('ui '+u,e)}}}
 M.snd={};for(const s of SFX)M.snd[s]=await opt(`./${s}.js`);M.stage=await opt('./ui/stage.js');
 for(const e of['pointerdown','keydown'])addEventListener(e,()=>startAudio(),{capture:true});
 addEventListener('resize',()=>G.engine.resize());G.engine.resize();
 bus.on('play',play);bus.on('menu',toMenu);bus.on('settings',()=>G.engine.setQuality?.(G.settings.quality));
 requestAnimationFrame(frame);setTimeout(sewAhead,6000);
 const auto=params.get('auto');if(auto)await play({mode:params.get('mode')||'practice',map:auto,bots:+(params.get('bots')??5),difficulty:params.get('diff')||'normal',target:+(params.get('target')||10),char:params.get('char')||'Bear',team:+(params.get('team')||0)});else toMenu();
 self.__ready=1;self.__info=()=>({phase:G.phase,actors:G.actors.length})}
const tick=()=>new Promise(r=>setTimeout(r,30));
/** Wait for the driver without freezing the page: the loading picture keeps moving. */
async function shadersReady(){const t=performance.now();while(performance.now()-t<20000&&G.renderer.info.programs.some(p=>p.isReady&&!p.isReady()))await tick()}
export async function play(o){G.phase='loading';const ban=M.ui.banners,md=G.maps[o.map]||Object.values(G.maps)[0];M.stage?.leaveStage?.();M.snd['music/menu']?.stop?.();ban?.loading?.(.05,md.name,o.mode==='rounds'?'Rounds':'Practice');await tick();
 try{M.mat.clearMatch?.();
  if(G.level?.map!==md){if(G.level){G.scene.remove(G.level.root);G.level.root.traverse(m=>{if(m.isMesh)m.geometry.dispose();if(m.isInstancedMesh)m.dispose()})}
   const L=new Level();L.sky=md.sky||{};L.map=md;md.build(L);await tick();ban?.loading?.(.35);L.finish();G.level=L;G.map=md;ban?.loading?.(.5);await tick();
   G.world=new M.phys.World(L.collision);ban?.loading?.(.65);await tick();G.nav=M.nav?.buildNav(L,G.world);ban?.loading?.(.8);await tick();G.scene.add(L.root);M.shr?.buildSpots(L);G.engine.setLevel(L);G.engine.prewarm([G.scene]);await tick()}   // the graphics driver starts on the shaders now, side by side with the toys being sewn below
  G.rig||=new M.cam.CameraRig();G.vm||=new M.vm.ViewModel();
  G.mode=o.mode;G.playOpts=o;await M.mat.startMatch(o);ban?.loading?.(.9);await tick();bus.emit('levelready',{level:G.level});step(1/60);G.engine.prewarm([G.scene,M.pup?.samples].filter(Boolean));await shadersReady();G.engine.render(1/60);await tick();G.engine.render(1/60);ban?.loading?.(1);ban?.loaded?.();
  if(G.phase==='loading')G.phase='play';M.snd['music/battle']?.start?.(Math.random()*2|0);if(!params.has('auto'))G.input.lock?.()}
 catch(e){console.error('play',e.stack||e);toMenu()}}
export function toMenu(){G.phase='menu';G.paused=false;G.slow=1;M.mat?.clearMatch?.();M.snd['music/battle']?.stop?.();M.snd['music/menu']?.start?.();G.input.unlock?.();M.stage?.enterStage?.();M.ui.menu?.show?.()}
/** While somebody is still choosing in the menu, melt the rivals' guns one by one: that is work the loading picture no longer has to wait for. */
let sewn=0;function sewAhead(){const ids=Object.keys(WEAPONS);if(sewn>=ids.length)return;if(G.phase==='menu'&&!document.hidden)safe('sew',()=>M.pup?.warm?.([ids[sewn++]]));setTimeout(sewAhead,300)}
let last=0;const fail={};
const safe=(n,f)=>{try{f()}catch(e){if(!fail[n]){fail[n]=1;console.error('step '+n,e.stack||e)}}};
function step(dt){G.dt=dt;G.time+=dt;
 for(const a of G.actors)if(a.bot&&a.alive)safe('bot',()=>a.bot.think(dt));
 for(const a of G.actors)if(a.alive)safe('move',()=>M.mov.stepMovement(a,dt));
 for(const a of G.actors)if(a.alive)safe('weapon',()=>M.com.stepWeapon(a,dt));
 safe('proj',()=>M.com.stepProjectiles(dt));safe('match',()=>M.mat.stepMatch(dt));safe('spots',()=>M.shr?.stepSpots(dt));
 for(const f of G.level?.tick||[])safe('tick',()=>f(G.time,dt))}
function frame(t){requestAnimationFrame(frame);if(self.__hold)return;tickFrame(clamp((t-last)/1000,.001,.05));last=t}
/** One rendered frame of dt seconds (tests call it directly: self.__frame(1/60)). */
function tickFrame(real){safe('input',()=>G.input.update(real));
 if(G.phase==='menu'||(G.phase==='loading'&&!G.level)){safe('stage',()=>M.stage?.renderStage?.(real));safe('uimenu',()=>M.ui.menu?.update?.(real));return}
 const dt=G.paused?0:real*G.slow;if(dt>0&&G.phase!=='loading'){const n=dt>.02?2:1;for(let i=0;i<n;i++)step(dt/n)}
 if(!G.paused){for(const a of G.actors)safe('puppet',()=>a.puppet?.update(dt));safe('camera',()=>G.rig?.update(real));safe('vm',()=>G.vm?.update(dt));for(const f of M.fx)safe('fx',()=>f.update?.(dt))}
 const c=G.camera;if(c){setListener(c.position.x,c.position.y,c.position.z,c.rotation.order==='YXZ'?c.rotation.y:new THREE.Euler().setFromQuaternion(c.quaternion,'YXZ').y)}
 for(const k in M.ui)safe('ui '+k,()=>M.ui[k].update?.(real));safe('render',()=>G.engine.render(real))}
self.__frame=tickFrame;self.M_play=play;self.G=G;self.M=M;self.bus=bus;
boot().catch(e=>{console.error('boot',e.stack||e);self.__ready=1});
