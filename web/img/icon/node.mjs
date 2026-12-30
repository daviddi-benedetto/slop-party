// Lets node load the game files without a browser: three.js from our vendor folder and a canvas that draws nothing.
import {registerHooks} from 'node:module';const R=new URL('../../vendor/',import.meta.url).href;const M={three:R+'three.module.js','three-mesh-bvh':R+'three-mesh-bvh.js'};
registerHooks({resolve(s,c,n){return M[s]?{url:M[s],shortCircuit:true}:n(s,c)},load(u,c,n){const r=n(u,{...c,format:u.endsWith('.js')?'module':c.format});return r}});
const ctx=new Proxy({},{get:(t,k)=>k in t?t[k]:k==='getImageData'||k==='createImageData'?(a,b,w,h)=>({data:new Uint8ClampedArray((w||a)*(h||b)*4)}):k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):()=>0,set:(t,k,v)=>(t[k]=v,true)});
globalThis.document={createElement:()=>({getContext:()=>ctx,style:{},width:0,height:0}),createElementNS:()=>({style:{},addEventListener(){}})};globalThis.self=globalThis;globalThis.location={search:''};globalThis.window=globalThis;
