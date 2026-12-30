// Shared maths helpers and the event bus. No three.js here.
export const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));      // frame-rate independent lerp
export const rand=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
export const pick=a=>a[Math.random()*a.length|0];
export const TAU=Math.PI*2, DEG=Math.PI/180;
export const wrapPi=a=>{a=(a+Math.PI)%TAU;return a<0?a+Math.PI:a-Math.PI};
export const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
export const easeOut=t=>1-(1-t)**3, easeIn=t=>t*t*t, easeOutBack=t=>1+2.70158*(t-1)**3+1.70158*(t-1)**2;
/** Seeded random generator: const r=rng(7); r() -> 0..1 */
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
/** Damped spring for juice. s=new Spring(stiffness,damping); s.kick(v); s.target=x; s.update(dt); s.x */
export class Spring{constructor(k=200,c=18,x=0){this.k=k;this.c=c;this.x=x;this.v=0;this.target=x}
 kick(v){this.v+=v} set(x){this.x=this.target=x;this.v=0}
 update(dt){const n=Math.ceil(dt/.008),h=dt/n;for(let i=0;i<n;i++){this.v+=(-(this.x-this.target)*this.k-this.v*this.c)*h;this.x+=this.v*h}return this.x}}
const L={};
/** bus.on('shot',e=>…) returns an off() function; bus.emit('shot',{…}) */
export const bus={on(n,f){(L[n]||=[]).push(f);return()=>{const a=L[n],i=a.indexOf(f);if(i>=0)a.splice(i,1)}},
 emit(n,e){const a=L[n];if(a)for(const f of a.slice())try{f(e)}catch(err){console.error('bus '+n,err)}}};
const store=(()=>{try{return localStorage}catch{return null}})();
export const save=(k,v)=>{try{store?.setItem('slop.'+k,JSON.stringify(v))}catch{}};
export const load=(k,d)=>{try{const v=store?.getItem('slop.'+k);return v==null?d:JSON.parse(v)}catch{return d}};
