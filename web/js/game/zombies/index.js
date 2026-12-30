// Zombies, the conductor. match.js seats the people and calls start, step, ko and clear; this file hands each of them to the parts, one file per job, in a fixed order.
// A part exports any of: init(scene) once · start() when a game begins · pre(dt) before anybody moves · step(dt) · ko(e) · clear(). A broken part is reported once and skipped.
import {Z,G,bus,TEAM,RULES,stat} from './state.js';import {refreshStats} from '../stats.js';
const ORDER=['spots','night','boards','power','tickets','armory','drinks','slopinator','prizebox','drops','downs','allies','kinds','brain','rounds','horde'];
const parts=[],said=new Set();let ready=null,modules=null;
const call=(f,x)=>{for(const p of parts)if(p.m[f])try{p.m[f](x)}catch(e){const k=p.id+f;if(!said.has(k)){said.add(k);console.error('zombies '+p.id+'.'+f,e.stack||e)}}};
/** Loads every part. A missing one leaves a gap in the game, not a crash. */
export const load=()=>ready||=(async()=>{const L=await Promise.all(ORDER.map(id=>import(`./${id}.js`).then(m=>({id,m})).catch(e=>{console.error('zombies part '+id,e.message);return null})));for(const p of L)if(p)parts.push(p);modules=Object.fromEntries(parts.map(p=>[p.id,p.m]));Z.parts=modules;call('init',G.scene)})();
/** The difficulty of the menu is the zombies', not your friends'. */
const LEVEL={easy:{hp:.75,hurt:.7,speed:-.12},normal:{hp:1.08,hurt:1,speed:.03},hard:{hp:1.35,hurt:1.25,speed:.12},brutal:{hp:1.7,hurt:1.5,speed:.22}},BASE={HP:RULES.HP,SPEED:RULES.SPEED,DAMAGE:RULES.DAMAGE};
const level=d=>{const k=LEVEL[d]||LEVEL.normal;RULES.HP=n=>Math.round(BASE.HP(n)*(n<2?Math.min(1,k.hp):k.hp));RULES.SPEED=n=>Math.max(0,Math.min(1,BASE.SPEED(n)+k.speed));RULES.DAMAGE=Math.round(BASE.DAMAGE*k.hurt)};
export async function start(o,ctx){await load();
 level(o?.difficulty||G.match?.difficulty); Object.assign(Z,{on:true,ctx,opts:o,plan:G.level.zom||null,round:0,kind:'normal',phase:'break',left:0,power:false,lives:2,drops:{},stats:{}});Z.horde.length=0;Z.uses.length=0;Z.open.clear();
 for(const a of G.actors){a.side=TEAM;a.carry=2;a.mods=[];a.down=null;a.tickets=0;stat(a)}
 const mods=modules.spots?.plan;if(!Z.plan&&mods)Z.plan=mods(G.level,G.nav);Z.plan||={rooms:[],doors:[],windows:[],spawns:[],guns:[],drinks:[],boxes:[],traps:[],start:[]};
 if(Z.plan.rooms?.[0])Z.open.add(Z.plan.rooms[0].id);if(!Z.plan.power)Z.power=true;
 const S=Z.plan.start;if(S?.length)G.actors.forEach((a,i)=>ctx.place(a,S[i%S.length]));
 call('start');for(const a of G.actors)if(!a.horde)refreshStats(a);
 G.pre=dt=>{if(Z.on&&G.phase==='play')call('pre',dt)};bus.emit('z:start',{})}
export function step(dt){if(Z.on)call('step',dt)}
export function ko(e){if(!Z.on)return;const a=e.a;if(e.v?.horde&&a?.side===TEAM){const s=stat(a);s.kos++;if(e.head)s.heads++}call('ko',e)}
export function clear(){if(!Z.on)return;Z.on=false;call('clear');G.pre=G.save=null;Z.horde.length=0;Z.uses.length=0;for(const a of G.actors){a.side=null;a.mods=null;a.down=null}}
/** The end of the match: the round is the score. */
export const over=()=>({zombies:true,round:Z.round,stats:Z.stats});
/** Standings: most tickets earned first. */
export function table(){return G.actors.filter(a=>a.side===TEAM).map(a=>({a,name:a.name,char:a.char,team:a.team,look:a.look,isMe:a.isMe,kos:stat(a).kos,deaths:stat(a).downs,tickets:stat(a).tickets,...stat(a)})).sort((p,q)=>q.tickets-p.tickets||q.kos-p.kos)}
