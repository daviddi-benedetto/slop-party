import {start} from './lib.mjs';
const g=await start(`index.html?auto=FrostLine&mode=practice&bots=5&diff=normal`);
for(const map of ['FrostLine','Suburb','Castle']){
console.log(map,JSON.stringify(await g.p.evaluate(async(map)=>{await M_play({mode:'practice',map,bots:7,difficulty:'normal',target:10,char:'Bear',team:0});const me=G.me;let brain=new M.bot.Bot(me,'normal');const out=[],last=new Map();
 run(240,1/30,i=>{if(!me.bot&&G.phase==='play')me.bot=brain;for(const a of G.actors){if(!a.alive){last.delete(a.id);continue}let l=last.get(a.id);if(!l){last.set(a.id,l={p:a.pos.clone(),t:0,s:{}});continue}
  if(a.pos.distanceTo(l.p)>.5){l.p.copy(a.pos);l.t=0;l.s={};continue}l.t+=1/30;const B=a.bot;if(!B)continue;const k=[B.goalKind,B.path?'path'+B.pi+'/'+B.path.length:'nopath',B.target?'tgt':'',B.detourT>0?'detour':'',(B.wx||B.wz)?'wish':'still',a.onGround?'gnd':'air',a.lowCeiling?'low':'',a.weapon.def.cls].join(',');l.s[k]=(l.s[k]||0)+1;
  if(l.t>2.5&&!l.done){l.done=1;out.push([a.pos.toArray().map(v=>+v.toFixed(2)).join(' '),Object.entries(l.s).sort((p,q)=>q[1]-p[1]).slice(0,3).map(x=>x.join(':')).join(' ; '),'v '+a.vel.toArray().map(v=>+v.toFixed(1)),'path '+(B.path||[]).slice(Math.max(0,B.pi-1),B.pi+2).map(w=>`${w.x.toFixed(1)},${w.y.toFixed(1)},${w.z.toFixed(1)}${w.link?'/'+w.link:''}`).join(' > ')])}if(l.t<1)l.done=0}});return out},map),null,1))}
console.log(g.flush().filter(l=>!/404|Failed to (fetch|load)/.test(l)));await g.b.close();
