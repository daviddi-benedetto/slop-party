// Copies the Squeaker logo from js/ui/mark.js into the web page of the swarm (one source for the game, the page and its little tab picture). Only a tool, the game never loads it.
//   node js/ui/squeaker/stamp.mjs [/home/user/feed/index.html]
import fs from 'fs';import {SQUEAK_BOX,SQUEAK_IN,SQUEAK_BADGE} from '../mark.js';
const f=process.argv[2]||'/home/user/feed/index.html',s=fs.readFileSync(f,'utf8'),put=(t,name,x)=>{const r=new RegExp(`<!--${name}-->[^]*?<!--/${name}-->`);if(!r.test(t))throw Error('no place for '+name+' in '+f);return t.replace(r,()=>`<!--${name}-->${x}<!--/${name}-->`)};
const out=put(put(s,'logo',`<symbol id="logo" viewBox="${SQUEAK_BOX}">${SQUEAK_IN}</symbol>`),'badge',`<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(SQUEAK_BADGE)}">`);
fs.writeFileSync(f,out);console.log(f,out.length,'letters');
