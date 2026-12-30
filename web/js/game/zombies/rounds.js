// The rounds. First rough version by the swarm lead; zrounds replaces it and keeps the exports.
import {Z,G,bus,RULES,team,standing,reachable} from './state.js';import {pickKind} from './kinds.js';import {spawn} from './brain.js';import {rand,pick} from '../../util.js';
let t=0,todo=0,gap=0;
export function start(){Z.round=0;Z.phase='break';t=RULES.FIRST_BREAK}
export const living=()=>Z.horde.reduce((n,z)=>n+(z.alive?1:0),0);
export function step(dt){t-=dt;if(Z.phase==='break'){if(t<=0)begin(Z.round+1);return}
 if(todo>0&&(gap-=dt)<=0&&living()<RULES.MAX_ALIVE){gap=Math.max(.25,2-Z.round*.12)*rand(.7,1.3);const S=Z.plan.spawns.filter(s=>Z.open.has(s.room)),W=Z.plan.windows.filter(w=>Z.open.has(w.room)),s=pick([...S,...W]);if(s&&spawn(pickKind(Z.round)?.id||'guest',s.out?{x:s.x-Math.sin(s.ry)*1.2,y:0,z:s.z-Math.cos(s.ry)*1.2}:s,s.how||'window'))todo--}
 Z.left=todo+living();if(Z.left<=0)end()}
export function begin(n){Z.round=n;Z.kind=RULES.BOSS(n)?'boss':RULES.PINATA(n)?'pinata':'normal';Z.phase='fight';todo=RULES.COUNT(n,team().length);Z.left=todo;gap=.5;bus.emit('z:round',{n,kind:Z.kind})}
function end(){Z.phase='break';t=RULES.BREAK;bus.emit('z:clear',{n:Z.round});bus.emit('z:break',{n:Z.round+1,left:t})}
export function clear(){t=todo=0}
