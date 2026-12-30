// Chubby deck planks: rounded boards that run along u, painted grain that flows round knots, big nail heads. Also holds the small texture painter that woodboard, rooftile, fabric and carpet share.
export const S=1024,M=S-1,sat=v=>v<0?0:v>1?1:v,smooth=(a,b,v)=>{v=sat((v-a)/(b-a));return v*v*(3-2*v)};
/** Seeded random numbers 0..1. */
export const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
/** Seamless soft noise 0..1 over the whole tile, nx by ny blobs. Read it with f[(y&M)*S+(x&M)]. */
export function field(nx,ny,seed){const R=rng(seed),L=Float32Array.from({length:nx*ny},R),o=new Float32Array(S*S),row=new Float32Array(nx+1),X=new Uint16Array(S),F=new Float32Array(S);
 for(let x=0;x<S;x++){const q=x*nx/S,k=X[x]=q|0,f=q-k;F[x]=f*f*(3-2*f)}
 for(let y=0,i=0;y<S;y++){const q=y*ny/S,a=q|0,b=(a+1)%ny;let f=q-a;f=f*f*(3-2*f);for(let k=0;k<nx;k++)row[k]=L[a*nx+k]*(1-f)+L[b*nx+k]*f;row[nx]=row[0];
  for(let x=0;x<S;x++,i++){const k=X[x];o[i]=row[k]+(row[k+1]-row[k])*F[x]}}return o}
/** Paints one tile. px(x,y,o) fills o=[r,g,b (0..1), height in pixels, roughness 0..1]. Relief comes from the exact heights, so slopes stay smooth. */
export function paint(THREE,canvasTex,px,relief=1){const H=new Float32Array(S*S),o=[1,1,1,0,.8],h2=S/2,Q=new Uint8ClampedArray(h2*h2*4);
 const map=canvasTex(S,S,g=>{const im=g.createImageData(S,S),d=im.data;for(let y=0,i=0,j=0;y<S;y++)for(let x=0;x<S;x++,i++,j+=4){px(x,y,o);d[j]=o[0]*255;d[j+1]=o[1]*255;d[j+2]=o[2]*255;d[j+3]=255;H[i]=o[3];
  if(!(x&1||y&1)){const k=((y>>1)*h2+(x>>1))*4;Q[k]=Q[k+1]=Q[k+2]=o[4]*255;Q[k+3]=255}}g.putImageData(im,0,0)});
 const normalMap=canvasTex(S,S,g=>{const im=g.createImageData(S,S),d=im.data,s=relief*.5;for(let y=0,i=0,j=0;y<S;y++){const u=((y-1)&M)*S,w=((y+1)&M)*S,r=y*S;for(let x=0;x<S;x++,i++,j+=4){
  const nx=(H[r+((x-1)&M)]-H[r+((x+1)&M)])*s,ny=(H[w+x]-H[u+x])*s,l=127.5/Math.sqrt(nx*nx+ny*ny+1);d[j]=nx*l+127.5;d[j+1]=ny*l+127.5;d[j+2]=l+127.5;d[j+3]=255}}g.putImageData(im,0,0)},{linear:true});
 const roughnessMap=canvasTex(h2,h2,g=>{const im=g.createImageData(h2,h2);im.data.set(Q);g.putImageData(im,0,0)},{linear:true});
 return{map,normalMap,roughnessMap}}

export default{size:3.6,rough:1,bump:1,build(THREE,canvasTex){
 const R=rng(11),low=field(5,7,1),wob=field(24,40,2),fine=field(10,256,3),mid=field(7,90,4),blot=field(9,14,5),B=[];
 // one full-length or two shorter boards in each of 8 rows, every one with its own colour, grain offset and maybe a knot
 for(let r=0;r<8;r++){const a=(r*397+R()*150)&M,len=r%3==1?S:400+R()*230|0;for(const[x0,w]of[[a,len],[a+len&M,S-len]])B.push({x0,w,v:.78+R()*.22,t:R()-.5,ox:R()*S|0,oy:R()*S|0,kx:R()<.36?w*(.2+R()*.6):-999,ky:34+R()*60,ks:.7+R()*.6})}
 return paint(THREE,canvasTex,(x,y,o)=>{const i=y*S+x,r=y>>7,ly=y&127;let b=B[r*2],lx=(x-b.x0)&M;if(lx>=b.w){b=B[r*2+1];lx=(x-b.x0)&M}
  const wb=(wob[i]-.5)*5,ex=Math.min(lx,b.w-1-lx),ey=Math.min(ly,127-ly),q=16,cx=q-Math.min(ex,q),cy=q-Math.min(ey,q),e=q-Math.sqrt(cx*cx+cy*cy)-3.2+wb*.5; // distance in from the rounded edge
  const kx=(lx-b.kx)/(46*b.ks),ky=(ly-b.ky)/(20*b.ks),kd=kx*kx+ky*ky,push=kd<9?Math.exp(-kd*.8)*26*(ky<0?-1:1):0; // grain bends round the knot
  const gx=x+b.ox&M,gy=(ly+b.oy-push+(low[(y*2+b.oy&M)*S+gx]-.5)*46)&M,k=gy*S+gx,g1=smooth(.3,.72,mid[k]),g2=fine[k],knot=kd<1.3?(1-smooth(.1,.55,kd))*(.75+.25*Math.cos(kd*26)):0;
  const face=smooth(0,15,e),gap=smooth(-2,1.5,e),rim=smooth(1,5,e)*(1-smooth(6,15,e));
  let v=b.v*(.84+.13*g1+.07*g2)*(.93+.14*blot[i]);v+=rim*.13;v*=1-.4*knot;v*=1-.16*(1-smooth(4,34,e))*(1-rim);
  let h=face*9+g1*1.1+g2*.7-knot*1.5,ro=.62+.2*(1-g1)-rim*.12,nx=Math.abs(ex-24),ny=Math.abs(ey-30),nd=Math.sqrt(nx*nx+ny*ny);
  if(nd<15){const head=1-smooth(6.5,8.5,nd),ring=1-smooth(8,14,nd);v*=1-.42*ring*(1-head);if(head>0){v=v*(1-head)+head*(.5+.22*sat(1-nd/9)+(lx&&ly<64?0:.02));ro=ro*(1-head)+.38*head}h+=head*(3+3*Math.sqrt(sat(1-nd*nd/72)))-ring*(1-head)*2.5}
  const t=b.t*.09,d=1-gap;o[0]=sat((v+t*.4)*gap+.2*d);o[1]=sat((v*.965)*gap+.135*d);o[2]=sat((v*.905-t)*gap+.1*d);o[3]=h;o[4]=ro},.62)}};
