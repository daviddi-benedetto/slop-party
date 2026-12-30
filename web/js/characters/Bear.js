import {THREE,C,mesh,torus,plastic,mat} from '../kit.js';import {buildPlush,blob,eyes,fur} from './plush.js';
export default {id:'Bear',name:'Bruno',build({team}){const r=buildPlush({fur:0xa8683a,belly:0xe8c08a,paw:0x7a4625,team}),{head,body}=r.parts,F=r.mats.F,L=fur(0xe8c08a);
 for(const s of[-1,1])head.add(blob(F,s*.27,.52,.02,.12,.12,.07),blob(L,s*.27,.52,-.03,.075,.075,.05));
 head.add(blob(L,0,.17,-.31,.16,.12,.12),blob(mat(0x1a1512,{rough:.2}),0,.235,-.42,.05,.036,.03));r.parts.eyes=eyes(head,{y:.32,z:-.31});
 const scarf=mesh(torus(.24,.065),r.mats.T,0,.52,0,Math.PI/2);scarf.scale.set(1,1,1.2);body.add(scarf);body.add(blob(F,0,.05,.32,.09,.09,.09));return r}};
