// Mochi: a round cream and orange cat in a puffy team-colour hoodie, with a striped question-mark tail and a stolen fish in the pocket.
import {THREE,C,mesh,mat,ball,rbox,bake as melt,group} from '../kit.js';import {buildPlush,eyes,fur,onBody} from './plush.js';
const {sin,cos,abs,min,max,exp,PI,sqrt,hypot}=Math,V3=THREE.Vector3,TAU=2*PI,H=.37,HY=H*.72,OR=0xf0862c,CR=0xfff4d2,DK=0xbd5316,PK=0xff9c94;
/** Melt a part down; first make every mesh of one material carry the same attributes, or each kind becomes its own draw call. */
const bake=g=>{g.traverse(o=>{if(!o.isMesh)return;const q=o.geometry,m=o.material,f=m.vertexColors||m.customProgramCacheKey()==='plushfur';if(!f)q.deleteAttribute('color');else if(!q.attributes.color)q.setAttribute('color',new THREE.BufferAttribute(new Float32Array(q.attributes.position.count*3),3))});return melt(g)};
/** A light ellipsoid for small bits (blob() is finer than they need). */
const nub=(m,x,y,z,a,b,c,rx=0,ry=0,rz=0,n=14)=>mesh(ball(1,n),m,x,y,z,rx,ry,rz,[a,b,c]);
const bell=(d,w)=>exp(-d*d/w/w),step=(a,b,x)=>{x=max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x)},made=new Map(),once=(k,f)=>made.get(k)||made.set(k,f()).get(k);

/** Skin over a grid f(u,v)->[x,y,z], u wraps round unless open. dk = crease 0..1 (fur wants the darkness, cloth the brightness). c = a point inside, so that it faces out. */
function surf(nu,nv,f,{c,dk,open,cloth}={}){const P=[],D=[],I=[],n=open?nu+1:nu;
 for(let j=0;j<=nv;j++)for(let i=0;i<n;i++){const p=f(i/nu,j/nv);let d=dk?.(i/nu,j/nv,p)||0;if(cloth)d=1-d;P.push(...p);D.push(d,d,d)}
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*n+i,b=j*n+(i+1)%n;I.push(a,b,a+n,b,b+n,a+n)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(D,3));g.setIndex(I);g.computeVertexNormals();
 const N=g.attributes.normal,k=(nv>>1)*n+(nu>>1);if(!c){c=[0,0,0];for(let i=0;i<P.length;i++)c[i%3]+=P[i]*3/P.length}
 if((P[k*3]-c[0])*N.getX(k)+(P[k*3+1]-c[1])*N.getY(k)+(P[k*3+2]-c[2])*N.getZ(k)<0){for(let i=0;i<I.length;i+=3)[I[i],I[i+1]]=[I[i+1],I[i]];g.setIndex(I);g.computeVertexNormals()}
 // rows pinched to a point share one normal: smooth poles
 for(const r of[0,nv*n])if(hypot(P[r*3]-P[r*3+3],P[r*3+1]-P[r*3+4],P[r*3+2]-P[r*3+5])<1e-6){const s=new V3();for(let i=0;i<n;i++)s.add(new V3().fromBufferAttribute(g.attributes.normal,r+i));s.normalize();for(let i=0;i<n;i++)g.attributes.normal.setXYZ(r+i,s.x,s.y,s.z)}
 return g}
/** A tube with its own radius at every point, from t0 to t1 of the curve; ends close themselves when r goes to 0. */
function worm(pts,r,t0=0,t1=1,nu=12,nv=8,dk){const q=new THREE.CatmullRomCurve3(pts.map(p=>new V3(...p))),F=q.computeFrenetFrames(60),p=new V3();
 return surf(nu,nv,(u,v)=>{const t=t0+(t1-t0)*v,k=min(59,t*60|0),R=r(t),a=u*TAU,l=t*60-k,n=F.normals[k].clone().lerp(F.normals[k+1],l),b=F.binormals[k].clone().lerp(F.binormals[k+1],l);q.getPointAt(t,p);return p.addScaledVector(n,cos(a)*R).addScaledVector(b,sin(a)*R).toArray()},{c:q.getPointAt((t0+t1)/2).toArray(),dk})}
const thread=(pts,r=.006,n=8)=>worm(pts,()=>r,0,1,5,n);
/** Short sewn stitches along at(t), each `on` of its slot long. */
const stitches=(at,n,r=.0042,on=.6,dark=0)=>[...Array(n)].map((_,i)=>{const a=new V3(...at(i/n)),b=new V3(...at((i+on)/n)),g=new THREE.CapsuleGeometry(1,2,1,3).scale(r,a.distanceTo(b)/4,r);g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(dark),3));
 return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0,1,0),b.clone().sub(a).normalize())).translate(...a.add(b).multiplyScalar(.5).toArray())});

// ---- head: a wide mochi with chubby cheeks -------------------------------------------------------------------------
/** Head skin: a = angle from the front, f = angle from the crown, o = metres above the fur. */
const skull=(a,f,o=0)=>{const y=cos(f),w=1+.13*bell(y+.38,.42);return[(H*1.08*w+o)*sin(f)*sin(a),HY+(H*.93+o)*y,-(H*(1+.02*bell(y+.3,.4))+o)*sin(f)*cos(a)]};
/** How far the orange cap comes down: a cream blaze between the eyes, low over the cheeks, right down to the nape behind. */
const capEdge=a=>{a=abs(a);return .5+.86*step(.05,.5,a)+.28*step(.7,1.5,a)+.75*step(1.6,2.7,a)};
/** A tabby stripe on the skull: tapered, slightly raised. */
const tabby=(a0,f0,a1,f1,w)=>surf(4,8,(u,v)=>{const s=(u-.5)*2,W=w*sqrt(max(.002,1-(2*v-1)**2*.98)),a=a0+(a1-a0)*v,f=f0+(f1-f0)*v,p=new V3(...skull(a,f,.006+.006*(1-s*s))),q=new V3(...skull(a+(a1-a0)*.02,f+(f1-f0)*.02,.006+.006*(1-s*s))),n=p.clone().sub(new V3(0,HY,0)).normalize();
 return p.addScaledVector(q.sub(p).cross(n).normalize(),s*W).addScaledVector(n,-.008*s*s).toArray()},{open:1,c:[0,HY,0]});
/** Big soft triangle ear, cupped in front; s = side. Pivot at its base. */
const EH=.275,earW=v=>.146*sqrt(max(0,1-v**2.6))*(1-.42*v)*(1+.05*sin(v*PI)),earZ=v=>sqrt(max(0,1-v*v))*(1-.25*v),lean=v=>.035*v*v,earFront=(x,v)=>(-.034*sqrt(1-x*x)*(1-1.7*bell(x,.6)))*earZ(v)+lean(v);
const ear=()=>once('ear',()=>[surf(20,10,(u,v)=>{v=1-(1-v)**1.35;const a=u*TAU,x=cos(a),z=sin(a);return[earW(v)*x,-.03+EH*v,z>0?.078*z*earZ(v)+lean(v):earFront(x,v)]},{c:[0,.1,.02]}),
 surf(10,8,(u,v)=>{const x=(u*2-1)*.74*sqrt(1-.9*(v*2-1)**8),y=.06+.8*v,e=max(abs(u*2-1),abs(v*2-1));return[x*earW(y),-.03+EH*y,earFront(x,y)-.007+.011*step(.75,1,e)]},{open:1,c:[0,.1,.2],dk:()=>0})]);

// ---- hoodie ---------------------------------------------------------------------------------------------------------
const cloths=new Map(),cloth=c=>cloths.get(c)||cloths.set(c,new THREE.MeshPhysicalMaterial({color:c,roughness:.82,sheen:.5,sheenRoughness:.6,sheenColor:new THREE.Color(c).lerp(new THREE.Color(0xffffff),.35),vertexColors:true})).get(c);
const O={cloth:1},fold=(a,y)=>.5+.5*sin(a*4+3*sin(a*2+y*9)+y*34);
/** Knitted rib band: every other column sinks in. ring(a,v)->[radius point fn] */
const rib=(n,f)=>surf(n*2,4,(u,v)=>{const k=Math.round(u*n*2)%2;return f(u*TAU-PI,v,(k?-.004:.004)+.013*sin(v*PI))},{cloth:1,c:f(0,.5,-.1),dk:u=>Math.round(u*n*2)%2?.58:.26});
const shirt=()=>once('shirt',()=>[surf(44,15,(u,v)=>{const a=u*TAU-PI,y=-.045+.683*v,b=1-step(.02,.3,y);return onBody(a,y,.024+.026*bell(y-.02,.06)+.011*b*(fold(a,y)-.5))},{c:[0,.2,0],cloth:1,dk:(u,v)=>{const a=u*TAU-PI,y=-.045+.683*v,b=1-step(.02,.3,y);return .3*b*(1-fold(a,y))**2+.4*step(.0,-.045,y)+.38*bell(hypot(abs(a)-1.57,(y-.24)*4),.4)+.35*step(.36,.45,y)}}),
 rib(38,(a,v,o)=>onBody(a,-.098+.066*v,.018+o))]);
const pocketAt=(u,v,o=0)=>onBody((u*2-1)*(.86-.34*step(.25,1,v)),-.005+.165*v,o);
const pocket=()=>once('pocket',()=>[surf(18,8,(u,v)=>pocketAt(u,v,.03+.034*(1-abs(u*2-1)**5)**.5*(1-abs(v*2-1)**7)**.5),{open:1,c:[0,.08,0],cloth:1,dk:(u,v)=>.42*max(step(.9,1,abs(u*2-1)),step(.9,1,abs(v*2-1)))})]);
/** Thick rolled collar that swells into the hood behind the neck. */
const collar=()=>once('collar',()=>[surf(34,10,(u,v)=>{const a=u*TAU-PI,b=(1-cos(a))/2,t=v*TAU+PI*.0,R=.212+.03*b,r=.05+.03*b;return[sin(a)*(R-cos(t)*r)*1.06,.45+.035*b-.045*bell(a,.55)+sin(t)*r*1.05,-cos(a)*(R-cos(t)*r)]},{cloth:1,c:[0,.45,-.212],dk:(u,v)=>.45*step(.55,.95,cos(v*TAU))+.12*(.5+.5*sin(u*TAU*9))*step(.2,-.6,cos(v*TAU))})]);
const pouchP=(a,f,o=0)=>{const y=cos(f),s=sin(f);return[(.215+o)*s*sin(a)*(1-.2*max(0,-y)),-.12+(.185+o)*y,.075+(.125+o)*s*cos(a)+.035*bell(y+.35,.5)*max(0,cos(a))]};
const pouch=()=>once('pouch',()=>[surf(28,14,(u,v)=>{const a=u*TAU-PI,f=v*PI,x=sin(f)*sin(a);return pouchP(a,f,cos(a)>0?-.012*bell(x,.05)+.006*sin(f*7+x*x*5):0)},{cloth:1,c:[0,-.12,.075],dk:(u,v)=>{const a=u*TAU-PI,f=v*PI,x=sin(f)*sin(a);return max(.5*bell(x,.05)*(cos(a)>0),.22*(.5-.5*sin(f*7+x*x*5)),.4*step(1,.4,f),.35*step(2.5,3,f))}})]);
const SR=[[.0,.078],[.07,.066],[.112,.02],[.121,-.04],[.12,-.1],[.119,-.15],[.112,-.185]],sleeveR=v=>{const i=min(5,v*6|0),t=v*6-i,s=t*t*(3-2*t)*.35+t*.65;return[SR[i][0]+(SR[i+1][0]-SR[i][0])*s,SR[i][1]+(SR[i+1][1]-SR[i][1])*s]};
const sleeve=()=>once('sleeve',()=>[surf(16,16,(u,v)=>{const a=u*TAU,[r,y]=sleeveR(v),k=step(.02,-.12,y)*.0075*sin(y*105+1.1*sin(a*2));return[sin(a)*(r+k),y,-cos(a)*(r+k)]},{cloth:1,c:[0,-.06,0],dk:(u,v)=>{const y=sleeveR(v)[1];return step(.02,-.12,y)*.3*(.5-.5*sin(y*105+1.1*sin(u*TAU*2)))+.25*step(.02,.07,y)}}),rib(18,(a,v,o)=>[sin(a)*(.094+o),-.228+.05*v,-cos(a)*(.094+o)])]);

// ---- tail: fat question mark, off to one side so it shows from the front and leaves the hood clear -----------------------
const TP=[[0,0,-.06],[-.03,-.04,.06],[-.14,-.03,.17],[-.27,.1,.21],[-.3,.27,.2],[-.27,.43,.2],[-.34,.57,.19],[-.47,.58,.17],[-.51,.48,.16]],tailR=t=>(.062+.03*step(.1,.8,t))*sqrt(max(0,1-max(0,(t-.9)/.1)**2));
const CUT=[0,.2,.27,.38,.45,.56,.63,.74,1];

export default {id:'Cat',name:'Mochi',build({team}){const r=buildPlush({fur:OR,belly:CR,paw:CR,pad:PK,team,headR:H}),{body,head,armL,armR}=r.parts,F=r.mats.F,L=r.mats.P,S=fur(DK),T=cloth(team),cream=mat(0xfff1d6,{rough:.7}),ink=mat(0x3a2018,{rough:.6}),pink=mat(PK,{rough:.45,clear:.3}),pinkFelt=mat(PK,{rough:.8}),silver=mat(0xdcebea,{rough:.3,clear:.6});
 const put=(p,m,...g)=>g.flat().forEach(x=>p.add(mesh(x,m))),strip=(p,m)=>[...p.children].forEach(o=>{if(o.isMesh&&m.includes(o.material))p.remove(o)});
 // the shared torso, tummy patch, head ball and arms hide under the clothes: leave them out
 strip(body,[F,L]);strip(head,[F]);strip(armL,[F]);strip(armR,[F]);
 const h=group();put(h,L,once('skull',()=>surf(34,20,(u,v)=>skull(u*TAU-PI,v*PI),{dk:(u,v)=>.45*step(.78,.95,v)})));
 put(h,F,once('cap',()=>surf(64,10,(u,v)=>{const a=u*TAU-PI;return skull(a,capEdge(a)*v,.0085*sqrt(max(0,1-v**5))+.0012)},{c:[0,HY,0],dk:(u,v)=>.3*step(.9,1,v)})));
 put(h,L,once('capsew',()=>stitches(t=>{const a=t*TAU;return skull(a,capEdge(a)+.028,.001)},38,.0042,.5,.55)));
 put(h,S,once('tabby',()=>[[2.62,.62,3.66,.62,.024],[2.5,1.0,3.78,1.0,.03],[2.55,1.4,3.73,1.4,.028],...[-1,1].flatMap(s=>[[s*.42,.4,s*.36,.92,.02],[s*1.35,1.16,s*1.75,1.02,.022],[s*1.38,1.42,s*1.86,1.34,.022]])].map(x=>tabby(...x))));
 // muzzle, nose, a :3 mouth and a small blep
 for(const s of[-1,1])h.add(nub(L,s*.05,.165,-.355,.082,.064,.062,0,s*.2,0,20));h.add(nub(L,0,.115,-.335,.06,.04,.045));
 put(h,pink,once('nose',()=>surf(16,8,(u,v)=>{const y=cos(v*PI),w=sin(v*PI);return[.036*w*sin(u*TAU)*(1+.45*y),.212+.022*y,-.416-.018*w*cos(u*TAU)-.006*y]})));
 put(h,ink,once('mouth',()=>[-1,1].map(s=>thread([[0,.188,-.421],[s*.004,.158,-.42],[s*.03,.138,-.419],[s*.062,.142,-.411],[s*.082,.16,-.396]],.0052,10))));h.add(nub(pink,0,.126,-.405,.021,.028,.012,-.2));
 put(h,ink,once('whisk',()=>[-1,1].flatMap(s=>[0,1].map(i=>worm([[s*.17,.185-i*.045,-.325],[s*.25,.195-i*.06,-.335],[s*.335,.185-i*.085,-.31]],t=>.0075*sqrt(max(0,1-t**3)),0,1,5,7)))));
 head.add(bake(h));r.parts.eyes=eyes(head,{x:.158,y:.272,z:-.3,r:.064,color:0x66b845,lid:OR});
 for(const s of[-1,1]){const g=new THREE.Group(),[a,b]=ear(),e=group();e.add(mesh(a,F),mesh(b,pinkFelt),nub(L,-s*.06,.05,-.02,.026,.066,.02,0,0,-s*.3,10),nub(L,-s*.02,.035,-.03,.026,.062,.02,0,0,-s*.05,10),nub(L,s*.022,.03,-.03,.026,.05,.02,0,0,s*.2,10));g.add(bake(e));g.position.set(s*.235,HY+.245,-.0);g.rotation.set(-.08,-s*.22,-s*.42);head.add(g);r.parts[s<0?'earL':'earR']=g}
 // clothes
 const b=group();put(b,F,once('bum',()=>surf(26,6,(u,v)=>v?onBody(u*TAU-PI,-.166+.12*(v-1/6)):[0,-.17,0],{c:[0,0,0],dk:()=>.1})));put(b,T,shirt(),pocket(),collar());
 put(b,cream,once('psew',()=>[...[-1,1].flatMap(s=>stitches(t=>pocketAt(.5+s*.47,.06+.9*t,.056),7,.0036)),...stitches(t=>pocketAt(.05+.9*t,.9,.063),11,.0036)]));
 // the stolen fish peeking out of the pocket
 const fish=group(nub(silver,0,0,0,.05,.075,.028),...[-1,1].map(k=>nub(silver,k*.026,.092,0,.02,.043,.014,0,0,-k*.6,10)));fish.position.set(.1,.185,-.335);fish.rotation.set(-.12,-.25,-.32);b.add(fish);
 b.add(mesh(rbox(.012,.034,.046,.005,1),mat(C.amber,{rough:.6}),.352,-.02,.06,0,-.15));body.add(bake(b));
 for(const[g,s]of[[armL,-1],[armR,1]]){const e=group();put(e,T,sleeve());g.add(bake(e))}
 const hood=group();put(hood,T,pouch());const back=(x,y)=>{const f=Math.acos((y+.12)/.185),a=Math.asin(max(-1,min(1,x/(.215*sin(f)))));return pouchP(a,f,.0)};
 for(const[x,y,w,q]of[[0,-.165,.05,.042],[-.066,-.115,.02,.026],[-.024,-.088,.021,.028],[.024,-.088,.021,.028],[.066,-.115,.02,.026]]){const p=back(x,y);hood.add(mesh(ball(1,12),cream,...p,(y+.12)*-3,x*3,0,[w,q,.014]))}
 const hg=bake(hood);hg.position.set(0,.45,.2);body.add(hg);
 const jig=[hg];for(const s of[-1,1]){const g=group();put(g,cream,once('cord'+s,()=>worm([[0,0,0],[s*.004,-.05,-.022],[s*.008,-.12,-.026],[s*.004,-.17,-.02]],()=>.0105,0,1,7,8)));g.add(mesh(ball(.021,10),cream,0,-.005,-.006),mesh(once('aglet',()=>new THREE.CapsuleGeometry(.015,.03,3,8)),cream,s*.004,-.185,-.019));const q=bake(g);q.position.set(s*.085,.415,-.262);body.add(q);jig.push(q)}
 r.parts.jiggle=jig;
 const tail=group();CUT.slice(0,-1).forEach((t,i)=>put(tail,i===7?L:i%2?S:F,once('tail'+i,()=>worm(TP,q=>tailR(q)+(i%2?.003:0),t,CUT[i+1],14,i===7?12:i?3:7))));const tg=bake(tail);tg.position.set(0,-.02,.27);body.add(tg);r.parts.tail=tg;
 return r}};
