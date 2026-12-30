// Lawn: thousands of painted leaf tufts combed along a slow swirl, dark at the root and sunlit at the tip. Fully coloured: use a white or pale tint.
// Also holds the small painting toolbox that dirt, sand, snow and ice share (all fields are N x N floats that wrap at the edges).
export const N=1024,A=N*N;
export const rng=s=>()=>(s=s*16807%2147483647)/2147483647;
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},lerp=(a,b,t)=>a+(b-a)*t;
/** Soft tiling noise, about -1..1, with cx by cy lumps per tile. */
export function noise(cx,cy,seed,oct=1,gain=.5){const o=new Float32Array(A),r=rng(seed*7919+13);let amp=1;
 const W=(i,n)=>{const u=i/N*n,f=u-(u|0),k=u|0,f2=f*f,f3=f2*f;return[(k+n-1)%n,k%n,(k+1)%n,(k+2)%n,(-f3+2*f2-f)/2,(3*f3-5*f2+2)/2,(-3*f3+4*f2+f)/2,(f3-f2)/2]};
 for(let q=0;q<oct;q++,amp*=gain){const X=cx<<q,Y=cy<<q,L=Float32Array.from({length:X*Y},()=>r()*2-1),t=new Float32Array(Y*N);
  for(let x=0;x<N;x++){const w=W(x,X);for(let y=0;y<Y;y++){const b=y*X;t[y*N+x]=amp*(L[b+w[0]]*w[4]+L[b+w[1]]*w[5]+L[b+w[2]]*w[6]+L[b+w[3]]*w[7])}}
  for(let y=0;y<N;y++){const[a,b,c,d,p,s,u,v]=W(y,Y),i=y*N,A0=a*N,B0=b*N,C0=c*N,D0=d*N;for(let x=0;x<N;x++)o[i+x]+=t[A0+x]*p+t[B0+x]*s+t[C0+x]*u+t[D0+x]*v}}
 return o}
/** Wrapping box blur; h minus its blur tells rims from hollows. */
export function blur(h,r){const t=new Float32Array(A),o=new Float32Array(A),k=1/(2*r+1),c=new Float32Array(N),m=N-1;
 for(let y=0;y<N;y++){const b=y*N;let s=0;for(let x=-r;x<=r;x++)s+=h[b+(x&m)];for(let x=0;x<N;x++){t[b+x]=s*k;s+=h[b+((x+r+1)&m)]-h[b+((x-r)&m)]}}
 for(let y=-r;y<=r;y++){const b=(y&m)*N;for(let x=0;x<N;x++)c[x]+=t[b+x]}
 for(let y=0;y<N;y++){const b=y*N,p=((y+r+1)&m)*N,q=((y-r)&m)*N;for(let x=0;x<N;x++){o[b+x]=c[x]*k;c[x]+=t[p+x]-t[q+x]}}return o}
/** Draws on a canvas and hands back its raw pixels (red = height, green = tint, blue = mask, by convention). */
export function layer(draw,bg='#000'){const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle=bg;g.fillRect(0,0,N,N);draw(g);return g.getImageData(0,0,N,N).data}
/** Repeats a drawing across the edges it touches so the tile has no seam. */
export function wrap(g,x,y,r,f){for(const X of[0,-N,N])if(x+X>-r&&x+X<N+r)for(const Y of[0,-N,N])if(y+Y>-r&&y+Y<N+r){g.save();g.translate(x+X,y+Y);f(g);g.restore()}}
/** Colour ramp from [[0,hex],…,[1,hex]] as a 256-step table. */
export function ramp(st){const o=new Float32Array(768);for(let i=0;i<256;i++){const t=i/255;let k=0;while(k<st.length-2&&t>st[k+1][0])k++;const[a,p]=st[k],[b,q]=st[k+1],f=clamp((t-a)/(b-a));for(let c=0;c<3;c++){const s=16-c*8;o[i*3+c]=lerp(p>>s&255,q>>s&255,f)}}return o}
/** px(i,out) fills out[0..2] with 0..255 for every pixel. */
export function paint(canvasTex,px,o){return canvasTex(N,N,g=>{const im=g.createImageData(N,N),d=im.data,c=[0,0,0];for(let i=0,j=0;i<A;i++,j+=4){px(i,c);d[j]=c[0];d[j+1]=c[1];d[j+2]=c[2];d[j+3]=255}g.putImageData(im,0,0)},o)}
/** Float height field -> normal map (full precision, so soft dunes have no steps). k = steepness in pixels. */
export function normals(canvasTex,h,k){const m=N-1;return canvasTex(N,N,g=>{const im=g.createImageData(N,N),d=im.data;for(let y=0,j=0;y<N;y++){const b=y*N,u=((y-1)&m)*N,v=((y+1)&m)*N;for(let x=0;x<N;x++,j+=4){const nx=(h[b+((x-1)&m)]-h[b+((x+1)&m)])*k,ny=(h[v+x]-h[u+x])*k,l=127.5/Math.sqrt(nx*nx+ny*ny+1);d[j]=nx*l+127.5;d[j+1]=ny*l+127.5;d[j+2]=l+127.5;d[j+3]=255}}g.putImageData(im,0,0)},{linear:true})}

function tuft(r){const c=document.createElement('canvas');c.width=c.height=80;const g=c.getContext('2d');g.translate(40,70);
 const n=5+(r()*3|0);for(let i=0;i<n;i++){const s=(i%2?1:-1)*Math.ceil(i/2)/n,a=s*1.5+(r()-.5)*.25,L=62-Math.abs(s)*34-r()*10,w=5+r()*2.5,t=(70+r()*115)|0,b=s*16;g.save();g.rotate(a);
  for(const side of[0,1]){const q=g.createLinearGradient(0,0,0,-L),u=side*20;q.addColorStop(0,`rgb(${50+u},${t},0)`);q.addColorStop(.55,`rgb(${135+u},${t},0)`);q.addColorStop(1,`rgb(${215+u},${t},0)`);g.fillStyle=q;
   g.beginPath();g.moveTo(side?0:-w*.5,0);g.quadraticCurveTo(side?b*.35:-w+b*.3,-L*.55,b,-L);g.quadraticCurveTo(w+b*.3,-L*.5,w*.5,0);g.fill()}
  g.restore()}return c}
export default{size:5,rough:.92,bump:.8,build(THREE,canvasTex){const r=rng(41),T=Array.from({length:10},()=>tuft(r)),flow=noise(3,3,5,2),big=noise(3,3,9,3),mid=noise(9,9,21,2);
 const K=42,S=N/K,P=[];for(let i=0;i<K*K;i++)P.push(i);for(let i=P.length-1;i>0;i--){const j=r()*(i+1)|0;[P[i],P[j]]=[P[j],P[i]]}
 const d=layer(g=>{for(const p of P){const x=(p%K+r())*S,y=((p/K|0)+r())*S,i=(y&1023)*N+(x&1023),a=flow[i]*2+(r()-.5)*1.1,s=.7+r()*.4,t=T[r()*10|0];wrap(g,x,y,56,g=>{g.rotate(a);g.scale(s,s);g.drawImage(t,-40,-50)})}},'#285000');
 const h=new Float32Array(A);for(let i=0;i<A;i++)h[i]=d[i*4]/255;const lo=blur(h,9);
 const R=ramp([[0,0x2f6a2f],[.35,0x4a8a35],[.65,0x6da53c],[1,0x9fc655]]);
 return{map:paint(canvasTex,(i,c)=>{const g=d[i*4+1]/255-.5,v=clamp(h[i]*.72+.1+(h[i]-lo[i])*.35+mid[i]*.06+big[i]*.07)*255|0,m=big[i]*.5+g*.5;c[0]=R[v*3]*(1+m*.22);c[1]=R[v*3+1]*(1+m*.05);c[2]=R[v*3+2]*(1-m*.2)}),normalMap:normals(canvasTex,h,2.2)}}};
