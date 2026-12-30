import {createRequire} from 'module';const {chromium}=createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const args=['--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required','--js-flags=--expose-gc','--enable-precise-memory-info'];
export async function start(url,{w=960,h=600,skip=true}={}){const b=await chromium.launch({args});const p=await b.newPage({viewport:{width:w,height:h}});const logs=[];
 p.on('console',m=>{if(['error','warning'].includes(m.type())||/^\[t\]/.test(m.text())){const t=m.type()+': '+m.text().slice(0,900);if(!/GPU stall|swiftshader|GL Driver/i.test(t))logs.push(t)}});p.on('pageerror',e=>logs.push('PAGEERROR '+(e.stack||e).slice(0,900)));p.on('response',r=>r.status()>=400&&!/favicon/.test(r.url())&&logs.push(r.status()+' '+r.url()));
 const t0=Date.now();await p.goto('http://127.0.0.1:8123/'+url,{timeout:90000});await p.waitForFunction('self.__ready',null,{timeout:240000}).catch(()=>logs.push('TIMEOUT ready'));
 await p.evaluate(()=>{self.__hold=1;const E=G.engine,r=E.render.bind(E);self.__R=r;E.render=()=>{};
  self.shot=()=>{r(1/60);r(1/60)};
  self.run=(s,dt=1/60,cb)=>{const n=Math.round(s/dt);for(let i=0;i<n;i++){__frame(dt);if(cb&&cb(i)===false)return i}return n}});
 return{b,p,logs,boot:Date.now()-t0,shot:async f=>{await p.evaluate(()=>shot());await p.screenshot({path:f,type:'jpeg',quality:80,timeout:60000})},flush:()=>{const l=[...new Set(logs)];logs.length=0;return l}}}
