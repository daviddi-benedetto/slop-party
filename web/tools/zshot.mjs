// One picture of the running game, through the shared browser (waits its turn). Costs about 40 s of the whole machine: plan it, take few.
//   node tools/zshot.mjs /tmp/me/a.jpg [--map SlopPalace] [--mode zombies] [--round 4] [--sec 6] [--cam x,y,z --look x,y,z] [--people 1] [--bots 0] [--size 800x450] [--q low|medium|high] [--js "code; G, M, G.Z, bus are there; return something"]
// --round starts that round at once, --sec plays that long (people get a bot's hands unless --still), --cam takes the picture from there without gun and HUD. Prints what --js returned, page errors and draw calls.
import fs from 'fs';const [,,out,...r]=process.argv,o={map:'SlopPalace',mode:'zombies',sec:'4',people:'1',bots:'0',size:'800x450',q:'medium'};
for(let i=0;i<r.length;i++)if(r[i].startsWith('--')){const k=r[i].slice(2);o[k]=k==='still'?1:r[++i]}
const [w,h]=o.size.split('x').map(Number),V=s=>s?`[${s}]`:'null';
const prep=`(async()=>{self.__hold=1;const E=G.engine;try{G.settings.quality="${o.q}";E.setQuality?.("${o.q}")}catch{}const R=E.render.bind(E);E.render=()=>{};const go=(s,dt=1/30)=>{for(let i=0;i<Math.round(s/dt);i++)__frame(dt)};self.go=go;
 for(let i=0;i<200&&G.phase!=='play';i++)go(.1);${o.round?`G.Z?.parts?.rounds?.begin?.(${+o.round});`:''}${o.still?'':`for(const s of G.seats)if(s.actor&&!s.actor.bot)s.actor.bot=new M.bot.Bot(s.actor,'normal');`}
 go(${+o.sec});let back=null;try{back=await(async()=>{${o.js||''}})()}catch(e){back='JS '+(e.stack||e)}
 const cam=${V(o.cam)},look=${V(o.look)};if(cam){const s=G.seats[0],c=s.camera,u=document.getElementById('ui')||null;for(const x of c.children)x.visible=false;c.position.set(...cam);if(look)c.lookAt(...look);c.fov=60;c.updateProjectionMatrix();c.updateMatrixWorld(true);for(const e of document.querySelectorAll('.seat'))e.style.visibility='hidden'}
 R(1/60);R(1/60);return{back,phase:G.phase,round:G.Z?.round,left:G.Z?.left,alive:G.Z?.horde.filter(z=>z.alive).length,calls:G.renderer.info.render.calls,tris:G.renderer.info.render.triangles,me:G.me&&G.me.pos.toArray().map(v=>+v.toFixed(1)).join()}})()`;
const url=`index.html?auto=${o.map}&mode=${o.mode}&bots=${o.bots}&players=${o.people}&quality=${o.q}&char=Person`;
const a=await fetch('http://127.0.0.1:8123/',{method:'POST',body:JSON.stringify({url,w,h,timeout:150000,steps:[{js:prep},{shot:out}]})}).then(r=>r.json()).catch(e=>({error:String(e)}));
console.log(JSON.stringify(a,null,1).slice(0,3000));if(!fs.existsSync(out))console.log('NO PICTURE');
