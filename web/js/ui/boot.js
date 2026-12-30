// The boot picture's second half: fresh jokes while it stands, and the way into the menu (the sky lifts, the logo flies to the menu's corner). The picture itself is plain HTML and CSS in index.html.
import {pick,seen} from './jokes.js';
const root=()=>document.getElementById('boot');
/** Each of the ten jokes gets a new text the moment it has faded out, so nobody reads one twice however slow the start is. */
export function jokes(){const P=root()?.querySelectorAll('.bt-card p');if(!P)return;seen([...P].map(p=>p.textContent));for(const p of P)p.addEventListener('animationiteration',()=>{p.textContent=pick()})}
const done=()=>{root()?.remove();delete document.documentElement.dataset.boot};
const frames=n=>new Promise(r=>{const f=()=>n--?requestAnimationFrame(f):r();f();setTimeout(r,400)});
/** Leave the boot picture. now = without the show (tests). */
export async function leave(now){const B=root();if(!B)return;self.__boot?.(1,'Go');if(now)return done();
 await frames(2);   // the menu has drawn itself once: what we uncover is really there
 const L=B.querySelector('.bt-logo'),to=document.querySelector('#ui .mn-logo .slogo')||document.querySelector('#ui .mn-logo'),r=to?.getBoundingClientRect(),shows=r&&r.width>20&&r.height>10&&self.G?.phase==='menu';
 B.classList.add('go');
 // letters caught in mid-hop come down softly instead of snapping
 for(const b of L.querySelectorAll('.slogo b,.bt-l>i')){const t=getComputedStyle(b).transform;b.style.animation='none';if(t!=='none')b.animate([{transform:t},{transform:'none'}],{duration:260,easing:'ease-out'})}
 if(shows){const a=L.getBoundingClientRect(),k=Math.min(r.width/a.width,r.height/a.height*1.12),x=r.left+(r.width-a.width*k)/2-a.left,y=r.top+(r.height-a.height*k)/2-a.top;
  const fly=L.animate([{transform:'none',easing:'cubic-bezier(.4,0,.8,.5)'},{transform:`translate(${-x*.03}px,${a.height*.05}px) scale(1.04,.95)`,offset:.16,easing:'cubic-bezier(.5,0,.15,1)'},{transform:`translate(${x}px,${y}px) scale(${k*1.05},${k*.96})`,offset:.84},{transform:`translate(${x}px,${y}px) scale(${k})`}],{duration:900,fill:'forwards'});
  await Promise.race([fly.finished,new Promise(f=>setTimeout(f,1600))]).catch(()=>{});
  delete document.documentElement.dataset.boot;await L.animate([{opacity:1},{opacity:0}],{duration:180,fill:'forwards'}).finished.catch(()=>{})}
 else{await L.animate([{opacity:1,transform:'none'},{opacity:0,transform:'scale(1.06)'}],{duration:420,fill:'forwards',easing:'ease-in'}).finished.catch(()=>{});await new Promise(f=>setTimeout(f,450))}
 done()}
