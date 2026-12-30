import {start} from './lib.mjs';const map=process.argv[2]||'Castle',mode=process.argv[3]||'rounds',diff=process.argv[4]||'normal';
const g=await start(`index.html?auto=${map}&mode=${mode}&bots=5&diff=${diff}`);console.log('boot',g.boot,g.flush());
await g.shot(`/tmp/criticmodes/${map}_0.jpg`);
const r=await g.p.evaluate(()=>{const ev={},c=n=>bus.on(n,e=>{ev[n]=(ev[n]||0)+1});['shot','hit','ko','explode','pad','shrine','spawn','draft','drafted','card','matchend','finalko','jump','dash','wallrun','slide','land','countdown','heal','block','shield','matchpoint','lead','notice','streak'].forEach(c);self.ev=ev;
 const t=performance.now();const st={};const drafts=[];bus.on('draft',e=>{drafts.push(e.hand.slice());setTimeout(()=>0)});
 let stuck={};const last=new Map();
 run(400,1/30,i=>{if(G.match?.draft&&G.me._m.hand)M.mat.pickCard(G.me,G.me._m.hand[0]);
  if(i%60===0)for(const a of G.actors){if(!a.alive||a.isMe){last.delete(a.id);continue}const l=last.get(a.id);if(l&&G.phase==='play'){const d=Math.hypot(a.pos.x-l[0],a.pos.y-l[1],a.pos.z-l[2]);if(d<.5){l[3]++;if(l[3]>=2)(stuck[a.name]||=[]).push([+a.pos.x.toFixed(1),+a.pos.y.toFixed(1),+a.pos.z.toFixed(1),+G.time.toFixed(0),a.bot?.mode||a.bot?.state||''])}else last.set(a.id,[a.pos.x,a.pos.y,a.pos.z,0])}else last.set(a.id,[a.pos.x,a.pos.y,a.pos.z,0])}
  return !G.match?._done});
 return{ms:performance.now()-t,ev,time:G.time,phase:G.phase,mt:G.match?.time,table:G.match?.table().map(r=>[r.name,r.kos,r.deaths,r.cards.join('+'),r.gun,r.fun.falls,r.fun.own]),drafts,stuck}});
console.log(JSON.stringify(r,null,0));console.log(g.flush());await g.shot(`/tmp/criticmodes/${map}_end.jpg`);await g.b.close();
