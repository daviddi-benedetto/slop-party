// The shared plush-toy body every animal starts from, so the whole cast has the same chunky proportions and rig.
// Each animal file calls buildPlush() and then adds its own ears, snout, tail, markings and outfit to the parts.
import {THREE,ball,mesh,rbox,mat,plastic,bake} from '../kit.js';
const cache=new Map(),{sin,cos,abs,min,max,exp,PI,sqrt,hypot}=Math,WHITE=new THREE.Color(0xffffff);

// ---- fur material -------------------------------------------------------------------------------------------------
let pile;
/** One seamless 512 px tile of short pile, 19 cm wide. RG = slope, B = height, A = clumps. Made once. */
function pileTex(){if(pile)return pile;const N=512,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d',{willReadFrequently:true});let s=7;const R=()=>(s=(s*16807)%2147483647)/2147483647,W=2*PI/N;
 g.fillStyle='#555';g.fillRect(0,0,N,N);g.lineCap='round';
 for(let i=0;i<9000;i++){const x=R()*N,y=R()*N,a=PI/2+.75*sin(x*W*2+1.7*sin(y*W))+.5*cos(y*W*3+x*W)+(R()-.5)*1.1,l=16+R()*18,dx=cos(a)*l,dy=sin(a)*l,b=60+R()*120+50*sin(x*W*5+2*sin(y*W*3))*sin(y*W*4+2*cos(x*W*3))|0;
  for(const ox of x<40?[0,N]:x>N-40?[0,-N]:[0])for(const oy of y<40?[0,N]:y>N-40?[0,-N]:[0]){g.lineWidth=5;g.strokeStyle=`rgba(20,20,20,.35)`;g.beginPath();g.moveTo(x+ox+1.5,y+oy);g.lineTo(x+ox+dx+1.5,y+oy+dy);g.stroke();
   g.lineWidth=3.2;g.strokeStyle=`rgb(${b},${b},${b})`;g.beginPath();g.moveTo(x+ox,y+oy);g.lineTo(x+ox+dx,y+oy+dy);g.stroke()}}
 // A = slow drifts of lighter and darker nap, so the pile still reads from a few metres away
 const px=g.getImageData(0,0,N,N).data,d=new Uint8Array(N*N*4),q=v=>max(0,min(255,v*127.5+127.5)),h=(x,y)=>px[((y&N-1)*N+(x&N-1))*4]/255,wave=[...Array(26)].map(()=>[(R()*15|0)-7,(R()*15|0)-7,R()*7]);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=(y*N+x)*4;let t=0;for(const w of wave)t+=sin((w[0]*x+w[1]*y)*W+w[2]);d[i]=q((h(x+2,y)-h(x-2,y))*.95);d[i+1]=q((h(x,y+2)-h(x,y-2))*.95);d[i+2]=px[i];d[i+3]=max(0,min(255,128+t*22))}
 pile=new THREE.DataTexture(d,N,N);pile.wrapS=pile.wrapT=THREE.RepeatWrapping;pile.minFilter=THREE.LinearMipmapLinearFilter;pile.magFilter=THREE.LinearFilter;pile.generateMipmaps=true;pile.anisotropy=4;pile.needsUpdate=true;return pile}
// The pile is projected from three sides in the part's own space (true metres, whatever the mesh scale), so it has no UV
// seams and sticks to the toy. The `color` attribute is optional and means "how dark is this crease" (none = 0).
const VH=`#include <common>
attribute vec3 color;varying vec3 vFP;varying vec3 vFN;varying float vFC;`,VB=`#include <begin_vertex>
{vec3 fs=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));vFP=position*fs;vFN=objectNormal/fs;vFC=color.r;}`,
FH=`#include <common>
uniform sampler2D furT;uniform mat4 modelViewMatrix;varying vec3 vFP;varying vec3 vFN;varying float vFC;vec3 furG;float furH;`,
FC=`#include <color_fragment>
{vec3 w=abs(normalize(vFN));w=w*w*w*w;w/=w.x+w.y+w.z;vec3 p=vFP*5.2;vec4 a=texture2D(furT,p.zy),b=texture2D(furT,p.xz+.37),c=texture2D(furT,p.xy+.71);
furG=vec3(0.,a.g-.5,a.r-.5)*w.x+vec3(b.r-.5,0.,b.g-.5)*w.y+vec3(c.r-.5,c.g-.5,0.)*w.z;furH=a.b*w.x+b.b*w.y+c.b*w.z;float tuft=a.a*w.x+b.a*w.y+c.a*w.z;
float nap=sin(vFP.x*19.+2.*sin(vFP.y*13.+1.))*sin(vFP.y*16.+2.*sin(vFP.z*17.));
diffuseColor.rgb=pow(diffuseColor.rgb,vec3(1.22-.45*furH))*(.74+.6*furH)*(.89+.22*tuft)*(1.+.05*nap)*(1.-vFC);}`,
FN=`#include <normal_fragment_maps>
{vec3 g=normalize(modelViewMatrix[0].xyz)*furG.x+normalize(modelViewMatrix[1].xyz)*furG.y+normalize(modelViewMatrix[2].xyz)*furG.z;normal=normalize(normal-(g-dot(g,normal)*normal)*1.25);
// up close the outline breaks into pile tips instead of a hard polygon edge
float px=abs(dFdx(vViewPosition.x)),e=(1.-smoothstep(.002,.006,px))*(.05+.12*smoothstep(.7,.35,furH));if(dot(nonPerturbedNormal,normalize(vViewPosition))<e)discard;}`,
FL=`#include <lights_fragment_end>
{float f=1.-saturate(dot(nonPerturbedNormal,geometryViewDir));f=f*f*(.45+.9*furH)*(1.-vFC);vec3 k=mix(vec3(1.),1./max(diffuseColor.rgb,vec3(.12)),.22);
reflectedLight.directDiffuse*=1.+f*.8*k;reflectedLight.indirectDiffuse*=1.+f*1.5*k;}`;
function furShader(s){s.uniforms.furT={value:pileTex()};s.vertexShader=s.vertexShader.replace('#include <common>',VH).replace('#include <begin_vertex>',VB);
 s.fragmentShader=s.fragmentShader.replace('#include <common>',FH).replace('#include <color_fragment>',FC).replace('#include <normal_fragment_maps>',FN).replace('#include <lights_fragment_end>',FL)}
/** Short-pile plush: fine fibres, soft tufts and a bright fuzzy rim. Works on any mesh, no UVs needed. */
export function fur(color){let m=cache.get(color);if(m)return m;const c=new THREE.Color(color);m=new THREE.MeshPhysicalMaterial({color,roughness:.95,sheen:.8,sheenRoughness:.5,sheenColor:c.clone().lerp(WHITE,.3)});
 m.onBeforeCompile=furShader;m.customProgramCacheKey=()=>'plushfur';m.defaultAttributeValues={color:[0,0,0]};cache.set(color,m);return m}

// ---- sculpting helpers -------------------------------------------------------------------------------------------
/** An ellipsoid: the basic plush shape. */
export const blob=(m,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0)=>mesh(ball(1,28),m,x,y,z,rx,ry,rz,[sx,sy,sz]);
const ring=n=>[...Array(n)].map((_,i)=>i/n*2*PI-PI),span=(a,b,n)=>[...Array(n)].map((_,i)=>a+(b-a)*(i+.5)/n),bell=(d,w)=>exp(-d*d/w/w),step=(a,b,x)=>{x=max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
/** Closed smooth skin: rings `vs` of points `us` through f(u,v)->[x,y,z], ends closed by the points p0 and p1 (p1 null = open edge). dark(x,y,z,u,v) = crease 0..1. */
function skin(us,vs,f,p0,p1,dark){const P=[...p0],D=[dark?.(...p0,0,vs[0])||0],n=us.length,I=[];
 for(const v of vs)for(const u of us){const p=f(u,v);P.push(...p);D.push(dark?.(...p,u,v)||0)}if(p1){P.push(...p1);D.push(dark?.(...p1,0,vs.at(-1))||0)}
 const id=(i,j)=>1+j*n+(i%n),L=vs.length;for(let i=0;i<n;i++){I.push(0,id(i+1,0),id(i,0));for(let j=0;j<L-1;j++)I.push(id(i,j),id(i+1,j),id(i,j+1),id(i+1,j),id(i+1,j+1),id(i,j+1));if(p1)I.push(id(i,L-1),id(i+1,L-1),P.length/3-1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(D.flatMap(d=>[d,d,d]),3));g.setIndex(I);g.computeVertexNormals();return g}
/** Turn a skin inside out if its winding came out reversed (looks at a vertex known to point along dir). */
const facing=(g,i,x,y,z)=>{const n=g.attributes.normal;if(n.getX(i)*x+n.getY(i)*y+n.getZ(i)*z<0){const I=g.index.array;for(let k=0;k<I.length;k+=3){const t=I[k];I[k]=I[k+1];I[k+1]=t}g.computeVertexNormals()}return g};
/** A warped ball: f(unit direction)->[x,y,z], poles up and down. */
const warp=(nu,nv,f,dark)=>facing(skin(ring(nu),span(PI/2,-PI/2,nv),(u,v)=>f(cos(v)*sin(u),sin(v),-cos(v)*cos(u)),f(0,1,0),f(0,-1,0),dark),0,0,1,0);
/** Smooth curve through [[r,y],…] as a lookup y -> r. */
function profile(pts){const c=new THREE.SplineCurve(pts.map(p=>new THREE.Vector2(...p))).getPoints(160);return y=>{let i=1;while(i<c.length-1&&(c[i].y-y)*(c[0].y-y)>0)i++;const a=c[i-1],b=c[i],t=max(0,min(1,(y-a.y)/((b.y-a.y)||1)));return max(0,a.x+(b.x-a.x)*t)}}
/** A stitch of thread: a tiny pill at p lying along d. */
const pill=new THREE.CapsuleGeometry(1,2,1,4),UP=new THREE.Vector3(0,1,0);
function stitch(p,d,len=.02,r=.0042,dark=.68){const g=pill.clone().scale(r,len/4,r);g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(dark),3));
 g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP,new THREE.Vector3(...d).normalize())).translate(...p);return g}
/** A sewn line of thread through points. */
const sewn=(pts,r=.0055,dark=.66)=>{const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),6,r,4);g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(dark),3));return g};

// ---- body --------------------------------------------------------------------------------------------------------
const bodyR=profile([[0,-.17],[.13,-.158],[.225,-.115],[.293,-.03],[.33,.08],[.326,.18],[.292,.29],[.247,.385],[.212,.46],[.196,.54],[.17,.61],[0,.64]]);
/** A point on the tummy skin in body space: a = angle from the front, y = height, out = metres above the fur. For shirts, vests and patches that must follow the body. */
export function onBody(a,y,out=0){const R=bodyR(y)+out,c=cos(a);return[sin(a)*R,y,-c*R*(.88+(c>0?.055*c*bell(y-.1,.17):0))]}
const V={F:mat(1),B:mat(2),P:mat(3),D:mat(4)};// stand-ins: swapped for the animal's own materials
const made=new Map();
/** Sculpt a part once, then share its geometry between every character. */
function part(key,mats,make){let L=made.get(key);if(!L){const g=new THREE.Group();for(const[m,...geos]of make())for(const q of geos.flat())g.add(q.isMesh?(q.material=V[m],q):mesh(q,V[m]));L=bake(g).children.map(m=>[m.geometry,Object.keys(V).find(k=>V[k]===m.material)]);made.set(key,L)}
 return L.map(([g,m])=>mesh(g,mats[m]))}
function sculptBody(){const seam=(a,y)=>{const d=min(abs(a),PI-abs(a))*bodyR(y);return[bell(d,.008),bell(d,.034)]},fine=[-.075,-.045,-.022,0,.022,.045,.075],us=[...ring(32).filter(a=>min(abs(a),PI-abs(a))>.1),...fine,...fine.map(a=>a<0?PI+a:-PI+a+1e-6)].sort((a,b)=>a-b);
 const ys=[-.166,-.155,-.135,-.1,-.055,-.005,.045,.095,.145,.195,.245,.295,.345,.395,.44,.49,.56].reverse();
 const skinF=facing(skin(us,ys,(a,y)=>{const[g,p]=seam(a,y);return onBody(a,y,(.004*p-.0105*g)*step(-.17,-.1,y))},[0,.62,0],[0,-.17,0],(x,y,z,a,v)=>max(.55*seam(a,y)[0],.5*step(.4,.5,y),.42*bell(hypot(abs(x)-.26,y-.31,z*.7),.09),.5*step(-.04,-.15,y))),0,0,1,0);
 // tummy patch: a puffy cushion whose edge tucks into the fur, sewn on all round
 const yc=.135,at=(r,f,o)=>{const s=sin(f),y=yc+r*.192*s;return onBody(r*(.196-.03*s)*cos(f)/bodyR(y),y,o)};
 const patch=facing(skin(ring(34),[.3,.58,.8,.92,.98,1.01],(f,r)=>at(r,f,-.006+.02*sqrt(max(0,1-r**5/1.06))),at(0,0,.014),null,(x,y,z,f,r)=>.5*step(.9,1.01,r)),0,0,0,-1);
 const st=[];for(let i=0;i<34;i++){const f=i/34*2*PI,p=at(1.03,f,.0015),q=at(1.03,f+.05,.0015);st.push(stitch(p,p.map((v,k)=>q[k]-v),.022,.0042))}
 for(let y=-.06;y<.45;y+=.034)st.push(stitch(onBody(PI,y,-.001),[1,.45,0],.026));for(const y of[.365,.4])st.push(stitch(onBody(0,y,-.001),[1,.45,0],.026));
 return[['F',skinF,st],['B',patch]]}
/** Head ball: a gusset seam runs from the brow over the crown to the nape. */
function sculptHead(h){const on=a=>step(-.8,-.5,a)*(1-step(2.1,2.4,a)),pos=(a,l,o=0)=>[(h*1.08+o)*sin(l),h*.72+(h+o)*cos(l)*cos(a),(h+o)*cos(l)*sin(a)];
 const ls=[.022,.045,.08,.16,.32,.5,.68,.86,1.04,1.22,1.4],lat=[...ls.map(x=>-x).reverse(),0,...ls];
 const g=facing(skin(ring(36),lat,(a,l)=>pos(a,l,on(a)*(.0025*bell(h*l,.032)-.011*bell(h*l,.0085))),[-h*1.08,h*.72,0],[h*1.08,h*.72,0],(x,y,z,a,l)=>max(on(a)*.55*bell(h*l,.0085),.5*step(h*.72-h*.72,h*.72-h*.98,y))),0,-1,0,0);
 const st=[];for(let a=-.6;a<2.2;a+=.095)st.push(stitch(pos(a,0,-.002),[1,-.45*sin(a),.45*cos(a)],.021,.0036,.5));return[['F',g,st]]}
function limb(pts,y0,y1,n,dark){const R=profile(pts),a=pts[0],b=pts.at(-1);return facing(skin(ring(18),span(y0,y1,n),(u,y)=>[sin(u)*R(y),y,-cos(u)*R(y)],[0,a[1],0],[0,b[1],0],dark),0,0,1,0)}
const cuff=(R,r,y)=>{const g=new THREE.TorusGeometry(R,r,5,18).rotateX(PI/2).translate(0,y,0);g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(.12),3));return g};
const pad=(x,y,z,a,b,c,rx=0,ry=0)=>mesh(ball(1,12),V.D,x,y,z,rx,ry,0,[a,b,c]);
/** s = -1 left, 1 right. Tapered sleeve, mitten with a thumb, toe stitches on the knuckles, soft pads on the palm. */
function sculptArm(s){const arm=limb([[0,.056],[.06,.044],[.092,.005],[.1,-.055],[.096,-.12],[.088,-.18],[.08,-.225],[.05,-.25],[0,-.255]],.053,-.25,10,(x,y,z)=>max(.4*step(-.17,-.215,y),.35*step(-.02,.05,y)*step(.05,-.05,x*s)));
 const paw=(x,y,z,o=0)=>[(.115+o)*x*(1+.06*y*-1),-.285+(.105+o)*y,-.01+(.12+o)*z],mit=warp(20,12,paw,(x,y)=>.4*step(-.215,-.19,y)),th=warp(12,7,(x,y,z)=>[-s*.075+x*.045,-.262+y*.056,-.078+z*.05]);
 const toes=[-1,1].map(k=>sewn([[k*.33,-.12,-.93],[k*.36,-.42,-.83],[k*.35,-.7,-.62]].map(([x,y,z])=>{const l=hypot(x,y,z);return paw(x/l,y/l,z/l,.0005)}),.005));
 return[['F',arm],['P',mit,th,toes,cuff(.081,.016,-.205)],['D',pad(-s*.012,-.29,.1,.046,.034,.018,-.1),...[-1,0,1].map(k=>pad(-s*.012+k*.042,-.348+abs(k)*.012,.082-abs(k)*.008,.017,.017,.014,-.6))]]}
/** Chunky leg on a big flat-soled foot; toe stitches in front, pads under the sole (seen when running and tumbling). */
function sculptLeg(){const leg=limb([[0,.03],[.08,.02],[.12,-.025],[.134,-.09],[.13,-.16],[.121,-.225],[.115,-.28],[.07,-.32],[0,-.325]],.026,-.32,10,(x,y)=>max(.5*step(-.09,.0,y),.4*step(-.21,-.255,y)));
 const foot=(x,y,z,o=0)=>{const w=1-.1*z*(z<0?-1:1)*(z>0);return[(.146+o)*x*w,-.322+(y>0?(.108+o)*y*(1-.12*z):-.092*sin(min(1,-y*1.55)*PI/2)),-.052+(.198+o)*z]};
 const toes=[-1,1].map(k=>sewn([[k*.3,.42,-.86],[k*.33,.16,-.93],[k*.35,-.14,-.93]].map(([x,y,z])=>{const l=hypot(x,y,z);return foot(x/l,y/l,z/l,.0005)}),.006));
 return[['F',leg],['P',warp(22,13,foot,(x,y,z)=>max(.4*step(-.385,-.415,y),.4*bell(hypot(x,z)-.12,.03)*step(-.27,-.23,y))),toes,cuff(.112,.018,-.232)],['D',pad(0,-.411,.0,.075,.009,.068),...[-1,0,1].map(k=>pad(k*.062,-.411,-.125+abs(k)*.022,.028,.009,.032))]]}

// ---- eyes -------------------------------------------------------------------------------------------------------
const irisTex=new Map();
/** The painted eye: deep pupil, colour glowing up from below like light through glass, dark rim. */
function eyeMat(color){let m=irisTex.get(color);if(m)return m;const N=256,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),k=new THREE.Color(color),hsl=k.getHSL({}),dk=hsl.l<.16,css=(l,s=hsl.s)=>`#${new THREE.Color().setHSL(hsl.h,min(1,s),max(0,min(1,l))).getHexString()}`;
 g.fillStyle=css(dk?.035:hsl.l*.38);g.fillRect(0,0,N,N);
 let G=g.createRadialGradient(128,186,4,128,160,104);G.addColorStop(0,css(dk?.5:min(.72,hsl.l*1.45),dk?.85:hsl.s*1.1));G.addColorStop(.55,css(dk?.2:hsl.l*.95,dk?.7:hsl.s));G.addColorStop(1,css(dk?.035:hsl.l*.38));g.fillStyle=G;g.beginPath();g.arc(128,128,112,0,7);g.fill();
 G=g.createRadialGradient(128,122,dk?30:46,128,122,dk?78:64);G.addColorStop(0,'rgba(8,6,8,1)');G.addColorStop(.75,'rgba(8,6,8,.95)');G.addColorStop(1,'rgba(8,6,8,0)');g.fillStyle=G;g.fillRect(0,0,N,N);
 G=g.createRadialGradient(128,128,96,128,128,124);G.addColorStop(0,'rgba(8,6,8,0)');G.addColorStop(1,'rgba(8,6,8,.95)');g.fillStyle=G;g.fillRect(0,0,N,N);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;m=new THREE.MeshPhysicalMaterial({map:t,roughness:.12,clearcoat:1,clearcoatRoughness:.04});irisTex.set(color,m);return m}
const dome=new THREE.SphereGeometry(1,22,12);{const p=dome.attributes.position,u=dome.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,.5-p.getX(i)*.48,.5+p.getY(i)*.48)}
/** Big glossy toy eyes on the head. Returns {open,ko,lids}: open is shown normally, ko are the stitched X eyes of a
 knocked-out toy, lids (hidden) are closed eyelids: show them over `open` for ~0.1 s to blink. lid = eyelid colour. */
export function eyes(head,{x=.13,y=.06,z=-.3,r=.052,color=0x1a1512,white=false,lid}={}){r*=1.12;const open=new THREE.Group(),ko=new THREE.Group(),lids=new THREE.Group(),h=head.userData.R,L=lid!==undefined?fur(lid):head.userData.fur||fur(0x8a6a50),shine=mat(0xffffff,{glow:.9}),thread=mat(0x1a1512,{rough:.7});
 // never let the eye sink into the head: its middle sits at most a third of its depth under the skin
 if(h){const q=1-(x/h/1.08)**2-((y-h*.72)/h)**2;if(q>0)z=min(z,-h*sqrt(q)+r*.3)}
 for(const s of[-1,1]){const e=new THREE.Group(),k=new THREE.Group(),l=new THREE.Group(),f=white?.02:0,rx=r,ry=r*1.16,rz=r*.72;for(const g of[e,k,l]){g.position.set(s*x,y,z);g.rotation.set(h?max(-.5,min(.5,(y-h*.72)/h*.9)):0,-s*min(.5,x/(h||.36)*.75),0)}
  const spot=(u,v,a,b)=>{const w=sqrt(1-u*u-v*v),n=new THREE.Vector3(u/rx,v/ry,-w/rz).normalize(),m=mesh(ball(1,10),shine,u*rx,v*ry,-w*rz-f);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,-1),n);m.scale.set(a*r,b*r,r*.05);m.castShadow=false;return m};
  if(white)e.add(blob(mat(0xffffff,{rough:.18,clear:1}),0,0,.015,r*1.5,r*1.7,r*.8));
  else e.add(mesh(new THREE.TorusGeometry(1,.13,6,22),thread,0,0,-rz*.12,0,0,0,[rx,ry,r*1.1]));
  e.add(mesh(dome,eyeMat(color),0,0,-f,0,0,0,[rx,ry,rz]),spot(.33,.4,.27,.31),spot(-.36,-.38,.13,.14));open.add(e);
  const lx=white?r*1.56:rx*1.16,ly=white?r*1.76:ry*1.14,lz=white?r*1.15:rz*1.14,o=white?.012:0;l.add(mesh(ball(1,18),L,0,0,o,0,0,0,[lx,ly,lz]));
  l.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([-.86,-.5,0,.5,.86].map(u=>{const v=-.42+.3*u*u;return new THREE.Vector3(u*lx,v*ly,o-lz*sqrt(max(0,1-u*u-v*v))-.001)})),10,r*.1,5),thread));lids.add(l);
  for(const a of[-1,1])k.add(mesh(rbox(r*2.3,r*.5,.022,.011),thread,0,0,-r*.3,0,0,a*PI/4));ko.add(k)}
 const O=bake(open),K=bake(ko),D=bake(lids);K.visible=D.visible=false;head.add(O,K,D);return{open:O,ko:K,lids:D}}

/** opts:{fur,belly,paw,pad,team,headR} colours. Returns {root,parts}. Feet at y=0, faces -Z, about 1.65 m tall.
 parts: hips, body, head, armL, armR, legL, legR, hand (gun mount), eyes. Rotating a limb's group swings it from its joint. */
export function buildPlush(o){const F=fur(o.fur),B=fur(o.belly??o.fur),P=fur(o.paw??o.fur),T=plastic(o.team),D=mat(o.pad??new THREE.Color(o.paw??o.fur).lerp(new THREE.Color(0xffb7a0),.6).getHex(),{rough:.75}),M={F,B,P,D},root=new THREE.Group(),hips=new THREE.Group(),body=new THREE.Group(),head=new THREE.Group();
 root.add(hips);hips.position.y=.4;hips.add(body);body.add(...part('body',M,sculptBody));
 const h=o.headR??.36;head.position.set(0,.55,0);head.userData={R:h,fur:F};body.add(head);head.add(...part('head'+h,M,()=>sculptHead(h)));
 const arm=s=>{const g=new THREE.Group();g.position.set(s*.29,.36,-.02);g.rotation.z=s*.35;g.add(...part('arm'+s,M,()=>sculptArm(s)));body.add(g);return g};
 const leg=s=>{const g=new THREE.Group();g.position.set(s*.16,.42,0);g.add(...part('leg',M,sculptLeg));root.add(g);return g};
 const armL=arm(-1),armR=arm(1),legL=leg(-1),legR=leg(1),hand=new THREE.Group();hand.position.set(.24,.2,-.36);body.add(hand);
 return{root,parts:{hips,body,head,armL,armR,legL,legR,hand},mats:{F,B,P,T}}}
