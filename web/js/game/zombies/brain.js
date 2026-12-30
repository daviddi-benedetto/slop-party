// Zombies think and walk. First rough version by the swarm lead (straight chase along nav paths, swipes, no windows); zbrain replaces it and keeps the exports.
import {Z,G,bus,RULES,HORDE,team,standing} from './state.js';import {makeActor} from '../state.js';import {damage,kill,stepBody} from '../combat.js';import {baseStats} from '../stats.js';import {rand,clamp,wrapPi} from '../../util.js';import {KINDS} from './kinds.js';
/** One more zombie. kind = id, at = {x,y,z}, how = 'dirt' | 'hatch' | 'window' (+win) | 'gate'. Returns the actor or null when the map is full. */
export function spawn(kind,at,how='dirt',win=null){const k=KINDS[kind];if(!k)return null;const n=Math.max(1,Z.round),s=k.height/1.65;
 const z=makeActor({name:k.name,char:'zombie',team:0x7fae5a,horde:true,side:HORDE,kind:k.id,def:k});Object.assign(z,{alive:true,height:k.height,radius:k.radius,scale:s,eye:k.height*.86,hp:0,look:Math.random()*(k.looks||1)|0,seed:Math.random(),mode:'rise',modeT:0,attack:-1,win,how,born:G.time,path:null,plan:0,run:Math.random()<RULES.SPEED(n)});
 z.stats=baseStats(null);z.stats.scale=s;z.maxHp=z.hp=z.stats.maxHp=Math.round(RULES.HP(n)*(k.hp||1));z.pos.copy(at);z.yaw=Math.random()*6.28;Z.horde.push(z);G.actors.push(z);k.born?.(z);bus.emit('z:spawn',{v:z,how});return z}
export function start(){}
export function step(dt){for(let i=Z.horde.length-1;i>=0;i--){const z=Z.horde[i];if(!z.alive){z.dead=(z.dead||0)+dt;if(z.dead>4){Z.horde.splice(i,1);const j=G.actors.indexOf(z);if(j>=0)G.actors.splice(j,1)}continue}
  stepBody(z,z.stats,dt);if(!z.alive)continue;z.modeT+=dt;if(z.mode==='rise'){if(z.modeT>1.1)z.mode='chase';continue}if(z.def.think?.(z,dt,api))continue;chase(z,dt)}}
function chase(z,dt){let t=null,bd=1e9;for(const a of team()){if(!standing(a))continue;const d=a.pos.distanceToSquared(z.pos);if(d<bd){bd=d;t=a}}z.target=t;const k=z.def;if(!t){z.vel.set(0,z.vel.y,0);return}bd=Math.sqrt(bd);
 if(z.attack>=0){const was=z.attack;z.attack+=dt/k.swing;if(was<.45&&z.attack>=.45&&bd<k.reach+.5)damage(t,RULES.DAMAGE*k.damage,{a:z,melee:true,kind:'melee',knock:.6});if(z.attack>=1)z.attack=-1}
 else if(bd<k.reach&&Math.abs(t.pos.y-z.pos.y)<1.6)z.attack=0;
 if((z.plan-=dt)<=0){z.plan=rand(.5,.9);z.path=G.nav?.path(z.pos,t.pos,.2,z.id)||null;z.pi=0}
 let w=z.path?.[z.pi];while(w&&Math.hypot(w.x-z.pos.x,w.z-z.pos.z)<.6)w=z.path[++z.pi];w||=t.pos;const x=w.x-z.pos.x,q=w.z-z.pos.z,l=Math.hypot(x,q)||1,v=(z.run?k.speed[1]:k.speed[0])*(1-(z.status.frost||0))*(z.attack>=0?.35:1);
 const kx=Math.exp(-10*dt);z.vel.x=z.vel.x*kx+x/l*v*(1-kx);z.vel.z=z.vel.z*kx+q/l*v*(1-kx);z.yaw+=clamp(wrapPi(Math.atan2(-x,-q)-z.yaw),-6*dt,6*dt);z.vel.y-=15.7*dt;G.world.move(z,dt);if(z.pos.y<-20)kill(z,{})}
export function clear(){for(const z of Z.horde){const j=G.actors.indexOf(z);if(j>=0)G.actors.splice(j,1)}Z.horde.length=0}
/** What a kind's own think() may use. */
export const api={spawn,chase};
