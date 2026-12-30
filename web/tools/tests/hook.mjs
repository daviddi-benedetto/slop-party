const W='file:///home/user/slop-party/web/vendor/';const map={'three':'three.module.js','three-mesh-bvh':'three-mesh-bvh.js','postprocessing':'postprocessing.js','n8ao':'n8ao.js','three/examples/jsm/postprocessing/Pass.js':'addons/Pass.js'};
export async function resolve(s,c,n){return map[s]?{url:W+map[s],shortCircuit:true,format:'module'}:n(s,c)}
export async function load(u,c,n){return u.startsWith('file:///home/user/slop-party/web/')?n(u,{...c,format:'module'}):n(u,c)}
