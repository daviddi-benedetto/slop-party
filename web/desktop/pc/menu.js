// Runs in the menu: how evenly do the pictures come in the first 15 seconds after it appears?
const iv=[],t0=performance.now();let last=t0;
await new Promise(r=>{const f=t=>{const n=performance.now();iv.push([+((n-t0)/1000).toFixed(1),+(n-last).toFixed(1)]);last=n;n-t0<15000?requestAnimationFrame(f):r()};requestAnimationFrame(f)});
const v=iv.map(x=>x[1]).sort((a,b)=>a-b),q=p=>v[Math.min(v.length-1,Math.floor(v.length*p))];
return{phase:G.phase,pictures:v.length,fps:+(v.length/15).toFixed(1),p50:q(.5),p99:q(.99),worst:v[v.length-1],over50:iv.filter(x=>x[1]>50).slice(0,20),boot:G.bootParts||null,size:[G.renderer.domElement.width,G.renderer.domElement.height]};
