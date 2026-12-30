// The last look before a release: every map in one page, with a picture from your eyes and one of a rival up close. node tools/tests/release.mjs Castle,Suburb rounds /tmp/out/
import {start} from './lib.mjs';const maps=(process.argv[2]||'Castle').split(','),mode=process.argv[3]||'rounds',D=process.argv[4]||'/tmp/rc/';
const g=await start(`index.html?auto=${maps[0]}&mode=${mode}&bots=5&char=Person`,{w:1100,h:640}),p=g.p,clean=()=>g.flush().filter(l=>!/404/.test(l));console.log('boot',g.boot,clean());
for(const map of maps){const t0=Date.now();
 if(map!==maps[0])await p.evaluate(async([map,mode])=>{await M_play({mode,map,bots:5,difficulty:'normal',target:10,char:'Person',team:0})},[map,mode]);
 const a=await p.evaluate(()=>{const brain=new M.bot.Bot(G.me,'hard');run(16,1/30,()=>{if(G.phase==='play'&&!G.me.bot&&G.me.alive)G.me.bot=brain;if(G.match?.draft&&G.me._m.hand&&G.match.draft.left<11)M.mat.pickCard(G.me,G.me._m.hand[0])});
  for(let i=0;i<240&&!(G.me.alive&&G.actors.some(b=>b!==G.me&&b.alive&&b.pos.distanceTo(G.me.pos)<14));i++)run(.1,1/30);return{phase:G.phase,alive:G.me.alive,gun:G.me.weapon?.id,people:G.actors.filter(a=>a.char==='Person').length,looks:G.actors.map(a=>a.name+'/'+a.char)}});
 await g.shot(D+map+'-eye.jpg');
 const who=await p.evaluate(()=>{const me=G.me,b=G.actors.filter(b=>b!==me&&b.alive&&b.char==='Person')[0]||G.actors.find(b=>b!==me&&b.alive);if(!b)return null;me.bot=null;let best=null;for(let k=0;k<12;k++){const a=b.yaw+(k%2?-1:1)*Math.ceil(k/2)*.5,x=b.pos.x-Math.sin(a)*2.6,z=b.pos.z-Math.cos(a)*2.6;const h=G.level.floor?.(x,z,b.pos.y+1);if(!best)best=[x,z]}
  me.pos.set(best[0],b.pos.y+.05,best[1]);me.vel.set(0,0,0);me.yaw=Math.atan2(-(b.pos.x-me.pos.x),-(b.pos.z-me.pos.z));me.pitch=-.12;run(.05,1/60);return b.name});
 await g.shot(D+map+'-rival.jpg');a.rival=who;
 console.log(map,Date.now()-t0,JSON.stringify(a),clean())}
await g.b.close();
