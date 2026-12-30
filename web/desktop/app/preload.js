// The only bridge between the game page and the computer: five small things, nothing else. Runs before the game does.
const {contextBridge,ipcRenderer}=require('electron');
const arg=n=>(process.argv.find(a=>a.startsWith('--slop-'+n+'='))||'').split('=').slice(1).join('=');
/** Ask the graphics driver who is really drawing, with a throwaway canvas. */
function probe(){const o={renderer:'',vendor:'',api:''};try{const c=document.createElement('canvas');c.width=c.height=1;const g=c.getContext('webgl2',{powerPreference:'high-performance'});if(!g)return o;
  const x=g.getExtension('WEBGL_debug_renderer_info');o.renderer=String(g.getParameter(x?x.UNMASKED_RENDERER_WEBGL:g.RENDERER));o.vendor=String(g.getParameter(x?x.UNMASKED_VENDOR_WEBGL:g.VENDOR));o.api=String(g.getParameter(g.VERSION));g.getExtension('WEBGL_lose_context')?.loseContext()}catch{}return o}
const gpu=probe();ipcRenderer.send('slop:gpu',gpu);
contextBridge.exposeInMainWorld('desktop',{version:arg('version'),gpu,quit:()=>ipcRenderer.send('slop:quit'),setFullscreen:on=>ipcRenderer.invoke('slop:fullscreen',!!on),saveReport:data=>ipcRenderer.invoke('slop:report',JSON.stringify(data??null))});
