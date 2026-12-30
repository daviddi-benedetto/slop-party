// Every kind of zombie: loads kinds/*.js and knows which ones may come in a round. The shape of a kind file is written here.
//   export default {id,name,                          // 'guest', "Party guest" (shown when it gets you)
//    hp:1, damage:1, tickets:1,                       // times RULES.HP(n), RULES.DAMAGE, the ticket numbers
//    speed:[2.2,7.4],                                 // m/s: shuffling, running (people run 10, sprint 13.5)
//    height:1.65, radius:.38, reach:1.5, swing:.9,    // metres; swing = seconds of one attack, the blow lands at 45% of it
//    first:1, weight:n=>1,                            // first round, share of the spawns in round n · solo:true = only through brain.spawn (boss, piñatas)
//    looks:4,                                         // how many different ones build() makes
//    build(k,look)->{root,parts},                     // k = kit.js. Feet at 0, facing -Z. parts = Groups pivoted at their joint: body, head, armL, armR, legL, legR, plus your own (jaw, hat…; name their parent in parts.<name>.userData.on='head').
//                                                     // horde.js melts every part into ONE geometry with vertex colours: plain k.mat/plastic/matte/glow colours only, no textures. Under 9k triangles a zombie, 8 parts.
//    pose(P,s),                                       // optional: P.<part>.r (Euler x,y,z) and .p (offset) after horde.js posed them; s={t,seed,speed,step (walk phase),attack -1|0..1,flinch 0..1,dead -1|s,rise -1|0..1,climb -1|0..1,stun,look}
//    think(z,dt,A), born(z), ko(z,e)}                 // optional: own behaviour; return true from think to skip the normal chase. A = what brain.js offers
import {Z} from './state.js';import {WEAPONS} from '../../weapons/index.js';
export const FILES=['guest','leftover','runner','bouncer','gassy','pinata','boss'],KINDS=Z.kinds={};
export async function init(){}
export const loaded=Promise.all(FILES.map(f=>import(`./kinds/${f}.js`).then(m=>KINDS[m.default.id]=m.default).catch(e=>console.error('zombie kind '+f,e.message))));
await loaded;
/** A kind for one more zombie in round n. */
export function pickKind(n){const L=Object.values(KINDS).filter(k=>!k.solo&&n>=(k.first||1)),w=L.map(k=>Math.max(0,k.weight?.(n)??1));let r=Math.random()*w.reduce((a,b)=>a+b,0);for(let i=0;i<L.length;i++)if((r-=w[i])<=0)return L[i];return L[0]||null}
