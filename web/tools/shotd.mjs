// Screenshot server: one Chromium shared by every agent, a few pages at a time. node tools/shotd.mjs  (port 8123)
import http from 'http';import fs from 'fs';import path from 'path';import {createRequire} from 'module';
const {chromium}=createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright');
const root=path.resolve(import.meta.dirname,'..'),T={html:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',png:'image/png',jpg:'image/jpeg',ttf:'font/ttf',mp3:'audio/mpeg',json:'application/json'};
let B=null,busy=0;const Q=[],MAX=+process.env.SLOTS||4;
const args=['--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'];
const browser=async()=>B?.isConnected()?B:(B=await chromium.launch({args}));
const slot=()=>new Promise(r=>{const go=()=>{busy++;r()};busy<MAX?go():Q.push(go)}),free=()=>{busy--;Q.shift()?.()};
async function shot(o){await slot();let p;const logs=[];try{const b=await browser();p=await b.newPage({viewport:{width:o.w||960,height:o.h||600}});p.on('console',m=>{if(['error','warning'].includes(m.type())||o.log)logs.push(m.type()+': '+m.text().slice(0,600))});p.on('pageerror',e=>logs.push('PAGEERROR '+(e.stack||e).slice(0,800)));p.on('requestfailed',r=>logs.push('FAILED '+r.url()));p.on('response',r=>r.status()>=400&&!/favicon/.test(r.url())&&logs.push(r.status()+' '+r.url()));
 await p.goto('http://127.0.0.1:8123/'+o.url,{timeout:60000});let info=null;await p.waitForFunction('self.__ready',null,{timeout:o.timeout||60000}).catch(()=>logs.push('TIMEOUT waiting for __ready'));info=await p.evaluate('self.__info??null').catch(()=>null);
 const res=[];for(const s of o.steps||[]){if(s.js)res.push(await p.evaluate(s.js).catch(e=>'ERR '+e.message.slice(0,500)));if(s.wait)await p.waitForTimeout(s.wait);if(s.shot)await p.screenshot({path:s.shot,type:/jpg$/.test(s.shot)?'jpeg':'png',timeout:60000})}
 if(o.out)await p.screenshot({path:o.out,type:/jpg$/.test(o.out)?'jpeg':'png',timeout:60000});return{info,res,logs:[...new Set(logs)].filter(l=>!/GPU stall|swiftshader|GL Driver/i.test(l)).slice(0,20)}}
 catch(e){return{error:String(e).slice(0,800),logs}}finally{await p?.close().catch(()=>{});free()}}
http.createServer((q,s)=>{if(q.method==='POST'){let b='';q.on('data',d=>b+=d);q.on('end',async()=>{let r;try{r=await shot(JSON.parse(b))}catch(e){r={error:String(e)}}s.end(JSON.stringify(r,null,1)+'\n')});return}
 const f=path.join(root,decodeURIComponent(new URL(q.url,'http://x').pathname));if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);s.end();return}
 s.writeHead(200,{'content-type':T[f.split('.').pop()]||'application/octet-stream','cache-control':'no-store'});fs.createReadStream(f).pipe(s)}).listen(8123,'127.0.0.1',()=>console.log('shotd up'));
