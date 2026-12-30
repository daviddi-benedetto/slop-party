// Split screen: one match with n people on the sofa (bots at the pads), then a picture. node tools/tests/sofa.mjs 4 Castle rounds /tmp/x/ [seconds] [w] [h]
import {start} from './lib.mjs';const [,,n='2',map='Castle',mode='rounds',D='/tmp/seat/',sec='6',w='1280',h='720']=process.argv;
const g=await start(`index.html?auto=${map}&mode=${mode}&bots=3&char=Bear&players=${n}`,{w:+w,h:+h}),p=g.p;
const a=await p.evaluate(sec=>{const brain=new M.bot.Bot(G.me,'hard');run(sec,1/30,()=>{for(const s of G.seats)if(G.phase==='play'&&s.actor&&!s.actor.bot&&s.actor.alive)s.actor.bot=new M.bot.Bot(s.actor,'hard');for(const s of G.seats){const m=s.actor?._m;if(m?.hand)M.mat.pickCard(s.actor,m.hand[0])}});
 return{phase:G.phase,seats:G.seats.map(s=>[s.i,s.actor?.name,s.actor?.weapon?.def?.id,Math.round(s.actor?.hp),s.camera.position.toArray().map(v=>+v.toFixed(1)).join()]),calls:G.renderer.info.render.calls}},+sec);
await g.shot(D+`sofa-${n}-${map}.jpg`);console.log(JSON.stringify(a),g.flush().filter(l=>!/404/.test(l)));await g.b.close();
