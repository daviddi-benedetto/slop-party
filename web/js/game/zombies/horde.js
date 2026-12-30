// Draws the whole horde. First rough version by the swarm lead (one plain copy of each kind, moved as a block); zhorde replaces it with melted, instanced, animated parts.
import {Z,G} from './state.js';import {KINDS} from './kinds.js';
const made=new Map();let root=null,kit=null;
export async function init(scene){const T=await import('three');kit=await import('../../kit.js');root=new T.Group();scene?.add(root)}
export function step(){if(!root)return;for(const z of Z.horde)if(!made.has(z)){const b=KINDS[z.kind].build(kit,z.look);root.add(b.root);made.set(z,b)}
 for(const[z,b]of made){if(!Z.horde.includes(z)){b.root.removeFromParent();made.delete(z);continue}const r=z.mode==='rise'?z.modeT/1.1:1;b.root.position.set(z.pos.x,z.pos.y-(1-r)*z.height,z.pos.z);b.root.rotation.set(z.alive?0:Math.PI/2*Math.min(1,z.dead*4),z.yaw,0);const p=b.parts,w=G.time*(z.run?11:6)+z.seed*9;p.legL.rotation.x=Math.sin(w)*.6;p.legR.rotation.x=-Math.sin(w)*.6;p.armL.rotation.x=p.armR.rotation.x=1.4+(z.attack>=0?Math.sin(z.attack*Math.PI)*.9:0)}}
export function clear(){for(const b of made.values())b.root.removeFromParent();made.clear()}
