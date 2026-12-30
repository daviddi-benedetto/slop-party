import {start} from './lib.mjs';const maps=process.argv[2].split(','),modes=process.argv[3].split(','),diffs=(process.argv[4]||'normal').split(','),N=+(process.argv[5]||1);
const g=await start(`index.html?auto=${maps[0]}&mode=${modes[0]}&bots=5&diff=${diffs[0]}`);console.log('boot',g.boot,g.flush().filter(l=>!/404|Failed to (fetch|load)/.test(l)));
await g.p.keyboard.press('KeyH');await g.p.waitForTimeout(1500);await g.p.evaluate(()=>{const names=['shot','hit','ko','explode','pad','shrine','spawn','draft','drafted','card','matchend','finalko','jump','dash','wallrun','slide','heal','block','shield','matchpoint','lead','notice','streak','swing','vault','walljump','slam'];self.ev={};for(const n of names)bus.on(n,e=>{ev[n]=(ev[n]||0)+1});
 bus.on('hit',e=>{ev.head=(ev.head||0)+(e.head?1:0)});bus.on('shrine',e=>{if(e.taken||e.by||e.a)ev.taken=(ev.taken||0)+1});bus.on('ko',e=>{const k='ko_'+(e.kind||'?');ev[k]=(ev[k]||0)+1});bus.on('heal',e=>{});});
for(const map of maps)for(const mode of modes)for(const diff of diffs)for(let k=0;k<N;k++){
 const r=await g.p.evaluate(async([map,mode,diff])=>{for(const k in ev)delete ev[k];await M_play({mode,map,bots:5,difficulty:diff,target:10,char:'Bear',team:0});
  const t=performance.now(),me=G.me;let brain=new M.bot.Bot(me,diff);const stuck={},last=new Map(),oob=[];let minY=9,maxY=-9,maxR=0,programs=G.renderer.info.programs?.length;const hp={};
  const T=mode==='rounds'?420:90;
  run(T,1/30,i=>{if(G.phase==='play'&&!me.bot&&me.alive)me.bot=brain;
   if(G.match?.draft&&me._m.hand&&G.match.draft.left<11)M.mat.pickCard(me,me._m.hand[Math.random()*3|0]);
   for(const a of G.actors)if(a.alive){const s=Math.hypot(a.pos.x,a.pos.z);maxR=Math.max(maxR,s);maxY=Math.max(maxY,a.pos.y);minY=Math.min(minY,a.pos.y)}
   if(i%30===0)for(const a of G.actors){if(!a.alive||G.phase!=='play'){last.delete(a.id);continue}const l=last.get(a.id);if(l){const d=Math.hypot(a.pos.x-l[0],a.pos.y-l[1],a.pos.z-l[2]);if(d<.5){if(++l[3]===3)(stuck[a.name]||=[]).push([+a.pos.x.toFixed(1),+a.pos.y.toFixed(1),+a.pos.z.toFixed(1),+G.time.toFixed(0),(a.bot?.goal?.kind||a.bot?.mode||a.bot?.state||'')+''])}else last.set(a.id,[a.pos.x,a.pos.y,a.pos.z,0])}else last.set(a.id,[a.pos.x,a.pos.y,a.pos.z,0])}
   return !G.match?._done});
  return{ms:Math.round(performance.now()-t),phase:G.phase,mt:+G.match?.time.toFixed(0),ev:{...ev},table:G.match?.table().map(r=>`${r.name} ${r.kos}/${r.deaths} ${r.gun} falls${r.fun.falls} own${r.fun.own} hit${(100*r.fun.hits/Math.max(1,r.fun.shots)).toFixed(0)}%`),stuck,minY:+minY.toFixed(1),maxY:+maxY.toFixed(1),maxR:+maxR.toFixed(1)}},[map,mode,diff]);
 console.log(`== ${map} ${mode} ${diff} ${r.phase} t=${r.mt} ms=${r.ms} y ${r.minY}..${r.maxY} r ${r.maxR}\n  ev ${JSON.stringify(r.ev)}\n  ${r.table.join(' | ')}\n  stuck ${JSON.stringify(r.stuck)}\n  logs ${JSON.stringify(g.flush().filter(l=>!/404|Failed to (fetch|load)/.test(l)))}`)}
await g.b.close();
