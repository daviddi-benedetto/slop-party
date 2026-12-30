// The only bridge between the game page and the computer: a handful of small things, nothing else. Runs before the game does.
const {contextBridge,ipcRenderer}=require('electron');
const arg=n=>(process.argv.find(a=>a.startsWith('--slop-'+n+'='))||'').split('=').slice(1).join('=');
/** Ask the graphics driver who is really drawing, with a throwaway canvas. */
function probe(){const o={renderer:'',vendor:'',api:''};try{const c=document.createElement('canvas');c.width=c.height=1;const g=c.getContext('webgl2',{powerPreference:'high-performance'});if(!g)return o;
  const x=g.getExtension('WEBGL_debug_renderer_info');o.renderer=String(g.getParameter(x?x.UNMASKED_RENDERER_WEBGL:g.RENDERER));o.vendor=String(g.getParameter(x?x.UNMASKED_VENDOR_WEBGL:g.VENDOR));o.api=String(g.getParameter(g.VERSION));g.getExtension('WEBGL_lose_context')?.loseContext()}catch{}return o}
const gpu=probe();ipcRenderer.send('slop:gpu',gpu);
let sw={};try{sw=JSON.parse(arg('switches')||'{}')}catch{}
// switches = what this start is using {angle, vsync, failed?}. setSwitch(name,value) stores one for the next start, null = default. screenHz is the rate at the start; onScreen(f) calls f(hz) whenever it changes.
contextBridge.exposeInMainWorld('desktop',{version:arg('version'),gpu,switches:sw,screenHz:+arg('hz')||0,setSwitch:(name,value)=>ipcRenderer.invoke('slop:switch',String(name),value??null),restart:()=>ipcRenderer.send('slop:restart'),onScreen:f=>{ipcRenderer.on('slop:hz',(e,hz)=>f(+hz||0))},quit:()=>ipcRenderer.send('slop:quit'),setFullscreen:on=>ipcRenderer.invoke('slop:fullscreen',!!on),saveReport:data=>ipcRenderer.invoke('slop:report',JSON.stringify(data??null))});
