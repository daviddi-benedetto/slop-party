// self.__boot(p,text): progress of main.js, 0 to 1, and a few honest words. Files arriving count for the first quarter. Never goes back.
(()=>{const $=i=>document.getElementById(i),B=$('boot'),F=$('bt-fill'),W=$('bt-walk'),T=$('bt-step');let shown=0,main=0,n=0,all=0,said=0;
// deal the ten jokes in a random order before the first picture
const o=[...B.querySelectorAll('.bt-card p')].map((_,i)=>i).sort(()=>Math.random()-.5);B.querySelectorAll('.bt-card p').forEach((p,i)=>p.style.setProperty('--j',o[i]));
const set=(to,ms)=>{to=Math.min(1,to);if(to<=shown)return;shown=to;const t='translate3d('+(to-1)*100+'%,0,0)';for(const e of[F,W]){e.style.transition='transform '+ms+'ms cubic-bezier(.25,.7,.3,1)';e.style.transform=t}};
const files=()=>all?n/all:0;
self.__boot=(p,text)=>{main=Math.max(main,+p||0);if(text&&!B.classList.contains('bad')){said=1;T.textContent=text}set(.25*Math.max(files(),main>0?1:0)+.75*main,650)};
const count=e=>{if(e.target.rel!=='modulepreload')return;n++;if(!said)T.textContent='Unpacking box '+n+' of '+(all||'many');if(all)set(.25*files(),300)};
document.addEventListener('load',count,true);document.addEventListener('error',count,true);document.addEventListener('DOMContentLoaded',()=>{all=document.querySelectorAll('link[rel=modulepreload]').length;if(n>=all&&!said)T.textContent='All '+all+' boxes unpacked';set(.25*files(),300)});
/** Something broke: say it kindly, say what helps, offer a button that mouse, key, finger and gamepad can press. */
self.__boot.fail=e=>{if(B.classList.contains('bad')||!B.isConnected)return;const m=String(e?.message||e||'no reason given').slice(0,240);let gl=null;try{gl=document.createElement('canvas').getContext('webgl2')}catch{}
 const app=!!self.desktop,[h,p]=!gl?['No 3D, no party','The game needs a graphics card it can draw with, and right now it can\'t reach one. '+(app?'Install the newest graphics driver and restart the computer.':'Switch on "graphics acceleration" in the browser\'s settings, restart the browser, or try another one.')]
  :/fetch|import|module|load|network/i.test(m)?['A box got lost in the post','One file of the game didn\'t arrive. '+(app?'Unpack the whole zip again and start it from there.':'Check the connection, then try again.')]
  :['The toys fell over getting up','That one is our fault, not yours. Try again. If it keeps happening, restart '+(app?'the computer':'the browser')+' and send us the small line below.'];
 const d=document.createElement('div');d.className='bt-oops';d.setAttribute('role','alert');for(const[t,x]of[['h1',h],['p',p],['small',m]]){const c=document.createElement(t);c.textContent=x;d.append(c)}
 const b=document.createElement('button');b.textContent='Try again';b.onclick=()=>location.reload();d.append(b);B.classList.add('bad');B.append(d);b.focus();
 let was=1;setInterval(()=>{const a=[...navigator.getGamepads?.()||[]].some(g=>g?.buttons[0]?.pressed);if(a&&!was)b.click();was=a},60)};
})()
