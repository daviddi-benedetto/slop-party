// Bruno the bear: round cupped ears, a big honey muzzle and a hand-knitted team scarf, one end on the chest, one thrown over the shoulder.
import {THREE,mesh,mat,tube,bake,lathe,ball} from '../kit.js';import {buildPlush,blob,eyes,fur,onBody} from './plush.js';
const bit=(m,x,y,z,a,b,c,rx=0,ry=0,rz=0)=>mesh(ball(1,14),m,x,y,z,rx,ry,rz,[a,b,c]);// a small blob, few triangles
const {sin,cos,abs,min,max,sqrt,PI,hypot,sign}=Math,N=512,WALES=5,ROWS=12,TILE=.36;// one texture tile: 5 team + 5 cream columns of stitches, 12 rows, 36 cm long

// ---- wool ---------------------------------------------------------------------------------------------------------
let relief;const wools=new Map();
/** Height of a chunky stocking stitch (rows of fat leaning loops), 0..1, drawn once; and the normal map made from it. */
function knit(){if(relief)return relief;const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d',{willReadFrequently:true}),w=N/WALES/2,h=N/ROWS;g.fillStyle='#000';g.fillRect(0,0,N,N);g.lineCap='round';
 for(let r=-1;r<=ROWS;r++)for(let i=0;i<WALES*2;i++)for(const s of[-1,1]){const x=(i+.5)*w,y=(r+.5)*h,j=sin((r+ROWS)%ROWS*7.3+i*3.1+s)*1.2;
  const loop=(lw,v,o=0)=>{g.lineWidth=lw;g.strokeStyle=`rgb(${v},${v},${v})`;g.beginPath();g.moveTo(x+s*(w*.36+o),y-h*.46+j);g.quadraticCurveTo(x+s*(w*.3+o),y+h*.12,x+s*(w*.1+o),y+h*.5+j);g.stroke()};
  for(let k=0;k<8;k++){const t=k/7;loop(w*.46*sqrt(1-t*t*.97),40+205*sqrt(t)|0)}
  for(const o of[-w*.1,0,w*.1])loop(1.6,o?178:205,o)}
 const px=g.getImageData(0,0,N,N).data,H=(x,y)=>px[((y+N)%N*N+(x+N)%N)*4]/255,n=g.createImageData(N,N);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=(y*N+x)*4,a=-(H(x+1,y)-H(x-1,y))*2.6,b=(H(x,y+1)-H(x,y-1))*2.6,l=hypot(a,b,1);n.data[i]=127.5+127.5*a/l;n.data[i+1]=127.5+127.5*b/l;n.data[i+2]=127.5+127.5/l;n.data[i+3]=255}
 g.putImageData(n,0,0);return relief={px,normal:wrap(c)}}
const wrap=c=>{const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t};
/** Knitted wool in the team colour (left half of the tile) and cream (right half). */
function wool(team){let m=wools.get(team);if(m)return m;const {px,normal}=knit(),c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),d=g.createImageData(N,N),A=[team>>16,team>>8&255,team&255],B=[255,238,208];
 for(let i=0;i<N*N;i++){/* shadows deepen the hue instead of going black: yellow turns amber, not olive */const h=px[i*4]/255,C=i%N<N/2?A:B,z=max(0,h-.8)*60;for(let j=0;j<3;j++)d.data[i*4+j]=min(255,255*(C[j]/255)**(1.75-.8*h)*(C===B?.8+.24*h:.74+.32*h)+z);d.data[i*4+3]=255}
 g.putImageData(d,0,0);const map=wrap(c);map.colorSpace=THREE.SRGBColorSpace;m=new THREE.MeshPhysicalMaterial({map,normalMap:normal,roughness:.92,sheen:.3,sheenRoughness:.6,sheenColor:new THREE.Color(team).lerp(new THREE.Color(1,1,1),.4)});wools.set(team,m);return m}

// ---- sewing -------------------------------------------------------------------------------------------------------
/** A soft fat strip swept along at(t)->{p centre, s across, n outward}; w,h = half width and thickness (numbers or f(t)). len = metres, for even stitches. */
function strip(at,t0,t1,n,w,h,len,o={}){const K=o.k||12,P=[],U=[],I=[],f=(x,t)=>typeof x==='function'?x(t):x,off=o.cream?.5:0,row=(t,q)=>{const{p,s,n:u}=at(t),W=f(w,t)*q,H=f(h,t)*q;
  for(let i=0;i<=K;i++){const a=i/K*2*PI,c=cos(a),z=sin(a),x=sign(c)*abs(c)**.75*W,y=sign(z)*abs(z)**.85*H;P.push(p[0]+s[0]*x+u[0]*y,p[1]+s[1]*x+u[1]*y,p[2]+s[2]*x+u[2]*y);U.push(off+.012+.476*(i<=K/2?i:K-i)/(K/2),t*len/TILE)}};
 const T=[...Array(n+1)].map((_,i)=>[t0+(t1-t0)*i/n,1]);if(o.cap0)T.unshift([t0,.001],[t0,.72]);if(o.cap1)T.push([t1,.72],[t1,.001]);for(const[t,q]of T)row(t,q);
 for(let j=0;j<T.length-1;j++)for(let i=0;i<K;i++){const a=j*(K+1)+i,b=a+K+1;I.push(a,b,a+1,a+1,b,b+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();
 // face outward, then close the shading seam
 const N3=g.attributes.normal,q=(T.length>>1)*(K+1)+(K>>2),u=at(T[T.length>>1][0]).n;if(N3.getX(q)*u[0]+N3.getY(q)*u[1]+N3.getZ(q)*u[2]<0){for(let k=0;k<I.length;k+=3){const t=I[k];I[k]=I[k+1];I[k+1]=t}g.setIndex(I);g.computeVertexNormals()}
 for(let j=0;j<T.length;j++){const a=j*(K+1),b=a+K,v=new THREE.Vector3().fromBufferAttribute(N3,a).add(new THREE.Vector3().fromBufferAttribute(N3,b)).normalize();N3.setXYZ(a,...v);N3.setXYZ(b,...v)}return g}
/** One turn round the neck. lean tips the top of the strip in (+) or out (-). */
const turn=(R,y,lean,ph)=>t=>{const a=t*2*PI,r=R+.008*sin(2*a+ph)+.006*sin(3*a+ph*2),c=cos(lean),d=sin(lean),x=sin(a),z=-cos(a);return{p:[x*r,y-.022*cos(a)+.009*sin(2*a+ph),z*r*.97],s:[-x*d,c,-z*d],n:[x*c,d,z*c]}};
/** A hanging end that follows the tummy or the back from height y0 down to y1. */
const hang=(a0,a1,y0,y1,out)=>t=>{const a=a0+(a1-a0)*t,y=y0+(y1-y0)*t;return{p:onBody(a,y,out+.012*sin(t*5)),s:[cos(a),0,sin(a)],n:[sin(a),0,-cos(a)]}};
const yarn=(p,r,n,k)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q=>new THREE.Vector3(...q))),n,r,k);
/** Fringe: fat twists of yarn along the bottom edge. */
function fringe(e,w,n,cream){const G=[];for(let i=0;i<n;i++){const x=(i/(n-1)*2-1)*w*.8,b=(k,o,y)=>[e.p[0]+e.s[0]*x*k+e.n[0]*o,e.p[1]+y,e.p[2]+e.s[2]*x*k+e.n[2]*o],g=yarn([b(1,0,.012),b(1.06,.004,-.022),b(1.14+.03*sin(i*4),.012,-.048),b(1.2,.01+.008*sin(i*2),-.075-.008*sin(i*3))],.0175,5,6),u=g.attributes.uv;
  for(let k=0;k<u.count;k++)u.setXY(k,(cream?.5:0)+.1+.1*abs(u.getY(k)*2-1),u.getX(k)*.24);G.push(g);const p=b(1.2,.01+.008*sin(i*2),-.075-.008*sin(i*3)),s=new THREE.SphereGeometry(.021,8,6).translate(...p),v=s.attributes.uv;for(let k=0;k<v.count;k++)v.setXY(k,(cream?.5:0)+.1+.1*v.getX(k),v.getY(k)*.1);G.push(s)}return G}

export default {id:'Bear',name:'Bruno',build({team}){const r=buildPlush({fur:0xa8683a,belly:0xe8c08a,paw:0x7a4625,team}),{head,body}=r.parts,{F,P}=r.mats,L=fur(0xe8c08a),W=wool(team),thread=mat(0x1a1512,{rough:.7});
 // ears: a thick rolled rim round a sunken honey-coloured lining
 const rim=lathe([[0,-.062],[.05,-.058],[.092,-.038],[.119,-.004],[.12,.026],[.106,.044],[.088,.04],[.076,.02],[.07,-.005]],24).rotateX(-PI/2),lining=lathe([[.084,.016],[.06,.012],[.03,.016],[0,.019]],20).rotateX(-PI/2);
 for(const s of[-1,1]){const e=new THREE.Group();e.position.set(s*.262,.5,.02);const g=new THREE.Group();g.position.set(s*.03,.058,0);g.rotation.set(-.08,-s*.3,-s*.12);g.scale.set(1.22,1.14,1.2);g.add(mesh(rim,F),mesh(lining,L));e.add(...bake(new THREE.Group().add(g)).children);head.add(e);r.parts[s<0?'earL':'earR']=e}
 // face: muzzle, glossy nose, sewn smile, brows and a cowlick
 const face=new THREE.Group(),mz=(x,y,o=0)=>{const q=sqrt(max(0,1-(x/.17)**2-((y-.165)/.122)**2));return[x,y,-.3-.135*q-o]};
 face.add(blob(L,0,.165,-.3,.17,.122,.135),bit(mat(0x1a1512,{rough:.16,clear:1}),0,.238,-.408,.058,.036,.034),bit(mat(0x1a1512,{rough:.16,clear:1}),0,.218,-.415,.034,.03,.026));
 face.add(mesh(tube([mz(0,.2),mz(0,.175),mz(0,.148)],.0058,6),thread));for(const s of[-1,1]){face.add(mesh(tube([mz(0,.148),mz(s*.026,.13),mz(s*.056,.13),mz(s*.08,.15)],.0058,10),thread),bit(P,s*.142,.434,-.283,.048,.019,.022,.5,-s*.4,-s*.16))}
 for(const[x,h,a]of[[-.036,.07,.75],[.004,.092,.1],[.042,.066,-.6]])face.add(bit(F,x-a*.03,.6+h*.35,-.05,.034,h*.72,.036,-.5,0,a));
 head.add(...bake(face).children);r.parts.eyes=eyes(head,{y:.32,z:-.31});
 // scarf: two turns, a fold that holds them, and two loose ends that swing
 const at=(a,R)=>[sin(a)*R,-cos(a)*R],K=-.62,B=2.62,wrapG=new THREE.Group(),add=(g,...q)=>q.flat().forEach(x=>g.add(mesh(x,W)));
 add(wrapG,strip(turn(.292,.432,.38,1),0,1,42,.078,.05,1.86),strip(turn(.276,.515,-.3,3.4),0,1,42,.068,.046,1.76));
 const fold=(a,y,R)=>t=>{const b=-1.75+3.5*t,[x,z]=at(a,1),o=R+cos(b)*.075;return{p:[x*o,y-sin(b)*.112,z*o],s:[cos(a),0,sin(a)],n:[x*cos(b),-sin(b),z*cos(b)]}};
 add(wrapG,strip(fold(K,.452,.292),0,1,14,.068,.032,.36),strip(fold(B,.485,.27),0,1,14,.07,.032,.36));body.add(...bake(wrapG).children);
 const end=(a0,a1,y0,y1,out,len,w)=>{const p=hang(a0,a1,y0,y1,out),wd=t=>w*(.8+.3*t);return{p,wd,cut:(t0,t1,n,cream,o)=>strip(p,t0,t1,n,t=>wd(t)*(cream?1.03:1),cream?.027:.024,len,{cream,...o}),tip:n=>fringe(p(1),wd(1),n,true)}};
 const f=end(K,K+.06,.38,.09,.05,.32,.082),J1=new THREE.Group(),p1=f.p(0).p,b=end(B,B+.12,.42,-.02,.052,.46,.092),J2=new THREE.Group(),J3=new THREE.Group(),turnG=new THREE.Group(),p2=b.p(0).p,p3=b.p(.5).p;
 const put=(J,p,back,...q)=>{const g=new THREE.Group();add(g,...q.flat().map(x=>{x.translate(-p[0],-p[1],-p[2]);return back?x.rotateY(PI):x}));J.add(...bake(g).children)};
 put(J1,p1,0,f.cut(0,.54,6,0,{cap0:1}),f.cut(.54,.7,2,1),f.cut(.7,.82,2,0),f.cut(.82,1,2,1,{cap1:1}),f.tip(5));J1.position.set(...p1);body.add(J1);
 // the back end hangs in a group turned round, so the same swing that lifts the front end lifts this one away from the back
 put(J2,p2,1,b.cut(0,.53,7,0,{cap0:1,cap1:1}));put(J3,p3,1,b.cut(.47,.66,3,0,{cap0:1}),b.cut(.66,.78,2,1),b.cut(.78,.87,2,0),b.cut(.87,1,2,1,{cap1:1}),b.tip(5));
 turnG.position.set(...p2);turnG.rotation.y=PI;J3.position.set(-(p3[0]-p2[0]),p3[1]-p2[1],-(p3[2]-p2[2]));J2.add(J3);turnG.add(J2);body.add(turnG);r.parts.jiggle=[J1,J2,J3];
 // matching wrist and leg warmers, so arms and legs carry the team colour too
 const warmer=(R,y,h)=>{const u=t=>{const a=t*2*PI,x=sin(a),z=-cos(a),r=R+.004*sin(3*a);return{p:[x*r,y+.004*sin(2*a),z*r],s:[0,1,0],n:[x,0,z]}};return strip(u,0,1,18,h,.021,.72,{k:10})},wa=warmer(.09,-.158,.04),wl=warmer(.124,-.188,.044);
 for(const k of['armL','armR'])r.parts[k].add(mesh(wa,W));for(const k of['legL','legR'])r.parts[k].add(mesh(wl,W));
 // a mended spot on his back: team wool, big hand stitches
 const mend=new THREE.Group(),A=-2.5,cotton=mat(0xfff1d6,{rough:.8});mend.add(mesh(strip(hang(A,A,.285,.145,-.004),0,1,5,.062,.013,.14,{cap0:1,cap1:1}),W));
 for(const[u,y,rz]of[[-.066,.25,1.5],[-.068,.21,1.6],[-.066,.17,1.5],[.066,.25,1.6],[.068,.21,1.5],[.066,.17,1.6],[-.03,.292,.1],[.012,.294,-.1],[-.02,.136,0],[.025,.137,.1]]){const a=A+u/.29,p=onBody(a,y,.006);mend.add(mesh(new THREE.CapsuleGeometry(.0062,.026,2,5),cotton,...p,0,-a,rz))}
 body.add(...bake(mend).children);
 const tail=new THREE.Group();tail.position.set(0,.03,.27);tail.add(mesh(ball(1,20),F,0,.02,.065,0,0,0,[.1,.095,.09]));body.add(tail);r.parts.tail=tail;return r}};
