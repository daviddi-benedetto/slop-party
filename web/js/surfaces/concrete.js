// Concrete: big poured slabs with chamfered joints, plugged tie holes, trowel sweeps, pits and hairline cracks.
// Also holds the small painter's toolbox the other five surfaces of this set share (heights are in pixels, everything wraps).
export const N=1024,M=N-1;
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
export const ss=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)};
export const rng=s=>()=>{s=s+0x6d2b79f5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
/** Smooth tiling noise, about -1..1; px,py = blobs per tile. Adds amp*noise into o. */
export function noise(px,py=px,seed=1,o=new Float32Array(N*N),amp=1){const R=rng(seed),L=new Float32Array(px*py),row=new Float32Array(px),W=new Float32Array(N*4),I=new Int32Array(N*4);amp*=1.7;
 for(let i=0;i<L.length;i++)L[i]=(R()*2-1)*amp;
 const wt=t=>[(1-t)**3/6,(3*t**3-6*t*t+4)/6,(-3*t**3+3*t*t+3*t+1)/6,t**3/6];
 for(let x=0;x<N;x++){const f=x/N*px,i=f|0,w=wt(f-i);for(let k=0;k<4;k++){W[x*4+k]=w[k];I[x*4+k]=(i+k-1+px)%px}}
 for(let y=0;y<N;y++){const f=y/N*py,i=f|0,w=wt(f-i),a=(i-1+py)%py*px,b=i*px,c=(i+1)%py*px,d=(i+2)%py*px;
  for(let k=0;k<px;k++)row[k]=L[a+k]*w[0]+L[b+k]*w[1]+L[c+k]*w[2]+L[d+k]*w[3];
  for(let x=0,j=0,q=y*N;x<N;x++,j+=4)o[q+x]+=row[I[j]]*W[j]+row[I[j+1]]*W[j+1]+row[I[j+2]]*W[j+2]+row[I[j+3]]*W[j+3]}
 return o}
export function fbm(p,oct,seed,gain=.5){const o=new Float32Array(N*N);for(let i=0,a=1;i<oct;i++,a*=gain)noise(p<<i,p<<i,seed+i*17,o,a);return o}
/** Wrapping box blur, twice. */
export function blur(H,r){let s=H,o;const n=1/(2*r+1);for(let p=0;p<2;p++){const t=new Float32Array(N*N);o=new Float32Array(N*N);const c=new Float32Array(N);
  for(let y=0;y<N;y++){const q=y*N;let a=0;for(let k=-r;k<=r;k++)a+=s[q+(k&M)];for(let x=0;x<N;x++){t[q+x]=a*n;a+=s[q+(x+r+1&M)]-s[q+(x-r&M)]}}
  for(let k=-r;k<=r;k++){const q=(k&M)*N;for(let x=0;x<N;x++)c[x]+=t[q+x]}
  for(let y=0;y<N;y++){const q=y*N,A=(y+r+1&M)*N,B=(y-r&M)*N;for(let x=0;x<N;x++){o[q+x]=c[x]*n;c[x]+=t[A+x]-t[B+x]}}s=o}return o}
/** Signed distance to a rounded box centred at 0. */
export const rr=(x,y,w,h,r)=>{x=Math.abs(x)-w+r;y=Math.abs(y)-h+r;return(x>0&&y>0?Math.sqrt(x*x+y*y):Math.max(x,y))-r};
/** Runs f(index,dx,dy) over a wrapped box of half-size w,h round cx,cy. */
export function stamp(cx,cy,w,h,f){cx=Math.round(cx);cy=Math.round(cy);w=Math.ceil(w);h=Math.ceil(h);for(let y=-h;y<=h;y++){const q=(cy+y&M)*N;for(let x=-w;x<=w;x++)f(q+(cx+x&M),x,y)}}
/** Wandering crack: stamps a soft line into o (0..1, max). */
export function crack(o,R,x,y,a,len,wd,turn=.5){for(let i=0;i<len;i+=2){a+=(R()-.5)*turn;x+=Math.cos(a)*2;y+=Math.sin(a)*2;const w=wd*(1-i/len*.75);stamp(x,y,w+2,w+2,(j,u,v)=>{const k=1-ss(w*.4,w+1.5,Math.hypot(u,v));if(k>o[j])o[j]=k});
  if(R()<.012&&len>120)crack(o,R,x,y,a+(R()<.5?-1:1)*(.6+R()*.5),len*.35,wd*.7,turn)}}
/** Height field + paint(i,x,y,edge,out) -> textures. edge: + on rims, - in joints. out=[r,g,b,rough], 0..1 (sRGB). */
export function finish(THREE,H,paint,{edge=5,gain=.3}={}){const mk=()=>{const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d');return[c,g,g.createImageData(N,N)]},A=mk(),B=mk(),C=mk(),a=A[2].data,b=B[2].data,r=C[2].data,S=blur(H,edge),o=new Float32Array(4);
 for(let y=0,i=0;y<N;y++){const U=(y-1&M)*N,D=(y+1&M)*N,Q=y*N;for(let x=0;x<N;x++,i++){const nx=(H[Q+(x-1&M)]-H[Q+(x+1&M)])*.5,ny=(H[D+x]-H[U+x])*.5,l=127.5/Math.sqrt(nx*nx+ny*ny+1),j=i*4;
  b[j]=nx*l+127.5;b[j+1]=ny*l+127.5;b[j+2]=l+127.5;let e=(H[i]-S[i])*gain;e=e<-1?-1:e>1?1:e;paint(i,x,y,e,o);
  a[j]=o[0]*255;a[j+1]=o[1]*255;a[j+2]=o[2]*255;r[j]=r[j+1]=r[j+2]=o[3]*255;a[j+3]=b[j+3]=r[j+3]=255}}
 const T=([c,g,d],s)=>{g.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.colorSpace=s?THREE.SRGBColorSpace:THREE.NoColorSpace;return t};
 return{map:T(A,1),normalMap:T(B),roughnessMap:T(C)}}

export default {size:4,rough:1,bump:1,build(THREE){
 const R=rng(7),H=new Float32Array(N*N),big=fbm(3,3,11),mid=fbm(14,3,23),fine=noise(230,230,5),trowel=noise(5,64,31),drip=noise(70,3,41),hole=new Float32Array(N*N),cr=new Float32Array(N*N),J=new Float32Array(N*N),tone=new Float32Array(N*N);
 crack(cr,R,330,505,-1.2,200,1.5);crack(cr,R,800,10,1.3,260,1.6);crack(cr,R,90,900,.3,150,1.3);
 for(let y=0,i=0;y<N;y++)for(let x=0;x<N;x++,i++){const row=y>>9,px=(x+row*512&M),d=rr(px-512,(y&511)-256,507,251,16)+mid[i]*2.2+Math.max(0,mid[i]*big[i]-.12)*14;J[i]=-d;tone[i]=row?.018:-.018;
  H[i]=11*ss(0,13,-d)+big[i]*2.4+mid[i]*.8+trowel[i]*.9+fine[i]*.22-cr[i]*3}
 for(const[x,y]of[[180,120],[844,120],[180,392],[844,392]])for(const s of[0,1])stamp(x+s*512,y+s*512,30,30,(i,u,v)=>{const d=Math.hypot(u,v);H[i]-=8*(1-ss(15,21,d))-4*(1-ss(9,13,d));hole[i]=Math.max(hole[i],1-ss(15,22,d))});
 for(let k=0;k<420;k++){const r=1.2+R()*R()*4.5;stamp(R()*N,R()*N,r+2,r+2,(i,u,v)=>{const d=1-ss(r*.4,r+1.4,Math.hypot(u,v));H[i]-=d*r*.7;hole[i]=Math.max(hole[i],d*.55)})}
 return finish(THREE,H,(i,x,y,e,o)=>{const j=J[i],gap=1-ss(-3,5,j),dr=ss(.15,.9,drip[i])*(1-ss(10,330,(y&511)))*.09;
  let v=.86+tone[i]+big[i]*.075+mid[i]*.03+trowel[i]*.022+fine[i]*.012+(e>0?e*.13:e*.2)-dr-gap*.4-hole[i]*.2-cr[i]*.2;const w=big[i]*.022+dr*.15;
  o[0]=v+w+.008;o[1]=v+.002;o[2]=v-w-.012;o[3]=.84+mid[i]*.08+gap*.1})}};
