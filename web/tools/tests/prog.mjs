import {start} from './lib.mjs';
const g=await start(`index.html?auto=NeonYard&mode=rounds&bots=5&diff=normal`);const p=g.p;
console.log(await p.evaluate(()=>{shot();const seen=new Set(G.renderer.info.programs.map(q=>q.cacheKey));const out=[];self.brain=new M.bot.Bot(G.me,'hard');const me=G.me;
 const owner=(q)=>{const o=[];G.scene.traverse(m=>{for(const mt of[].concat(m.material||[])){const pr=G.renderer.properties.get(mt);if(pr.programs)for(const x of pr.programs.values())if(x===q){let n='',k=m;for(let i=0;i<5&&k;i++,k=k.parent)n+=(k.name||k.type)+'<';o.push(mt.type+' '+(mt.name||'')+' '+n+(m.isInstancedMesh?'INST':'')+(m.isSkinnedMesh?'SKIN':''))}}});return o.slice(0,2)};
 run(25,1/30,i=>{if(G.phase==='play'&&me.alive&&!me.bot)me.bot=brain;if(G.match?.draft&&me._m.hand)M.mat.pickCard(me,me._m.hand[0]);if(i%15===0){__R(1/60);for(const q of G.renderer.info.programs)if(!seen.has(q.cacheKey)){seen.add(q.cacheKey);out.push([G.time.toFixed(1),q.name,...owner(q)].join(' | '))}}});return out}));
console.log(g.flush().filter(l=>!/404|Failed to (fetch|load)/.test(l)));await g.b.close();
