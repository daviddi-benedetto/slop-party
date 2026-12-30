// Ziggy the fox: a tail nearly as big as he is, black-tipped ears, brass goggles on the brow and a scout neckerchief in team colour.
import {THREE,mesh,ball,cyl,rbox,metal,mat,bake,group} from '../kit.js';import {buildPlush,eyes,fur,onBody} from './plush.js';
const {sin,cos,abs,min,max,PI,sqrt}=Math,V3=(...a)=>new THREE.Vector3(...a),lerp=(a,b,t)=>a+(b-a)*t,step=(a,b,x)=>{x=max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x)},tri=x=>abs(((x%1)+1)%1*2-1);
const FUR=0xdd6826,CREAM=0xffecca,SOCK=0x3b2620,H=.36;

// ---- sculpting ---------------------------------------------------------------------------------------------------
/** Skin between v=a(u) and v=b(u) of a surface f(u,v)->[x,y,z], u 0..1. Normals come from the surface itself, so two colours can meet without a seam. dark(u,v) = crease 0..1. */
function skin(f,nu,nv,{a=()=>0,b=()=>1,dark,flip}={}){const P=[],N=[],D=[],UV=[],I=[],e=.003,p=V3(),q=V3(),r=V3(),s=V3();
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=i/nu,v=lerp(a(u),b(u),j/nv),w=max(e,min(1-e,v));P.push(...f(u,v));p.set(...f(u+e,w));q.set(...f(u-e,w));r.set(...f(u,w+e));s.set(...f(u,w-e));
  p.sub(q).cross(r.sub(s)).normalize();if(flip)p.negate();N.push(p.x,p.y,p.z);UV.push(u,v);const d=dark?.(u,v)||0;D.push(d,d,d);if(i<nu&&j<nv){const k=j*(nu+1)+i,l=k+nu+1;flip?I.push(k,l,k+1,k+1,l,l+1):I.push(k,k+1,l,k+1,l+1,l)}}
 const g=new THREE.BufferGeometry();for(const[n,A,z]of[['position',P,3],['normal',N,3],['color',D,3],['uv',UV,2]])g.setAttribute(n,new THREE.Float32BufferAttribute(A,z));g.setIndex(I);return g}
/** Round sweep along a curve: rad(u,v)->[side, up]. Returns f(u,v) for skin(). */
function sweep(pts,rad){const c=new THREE.CatmullRomCurve3(pts.map(p=>V3(...p))),L=120,P=[],X=[],Y=[],t=V3(),x=V3(1,0,0),y=V3();
 for(let i=0;i<=L;i++){c.getPoint(i/L,t);P.push(t.clone());c.getTangent(i/L,t);x.addScaledVector(t,-x.dot(t)).normalize();y.crossVectors(t,x);X.push(x.clone());Y.push(y.clone())}
 return(u,v)=>{const k=max(0,min(L-.001,v*L)),i=k|0,m=k-i,[a,b]=rad(u,v),A=u*2*PI,ca=cos(A)*a,sa=sin(A)*b,g=n=>lerp(P[i][n],P[i+1][n],m)+ca*lerp(X[i][n],X[i+1][n],m)+sa*lerp(Y[i][n],Y[i+1][n],m);return[g('x'),g('y'),g('z')]}}
/** Lookup through [[v,value],…], smooth. */
const curve=pts=>v=>{let i=0;while(i<pts.length-2&&v>pts[i+1][0])i++;const P=k=>pts[max(0,min(pts.length-1,k))],[x0,y0]=P(i),[x1,y1]=P(i+1),t=max(0,min(1,(v-x0)/(x1-x0))),m0=(y1-P(i-1)[1])/(x1-P(i-1)[0])*(x1-x0),m1=(P(i+2)[1]-y0)/(P(i+2)[0]-x0)*(x1-x0),t2=t*t,t3=t2*t;return max(0,(2*t3-3*t2+1)*y0+(t3-2*t2+t)*m0+(3*t2-2*t3)*y1+(t3-t2)*m1)};
/** A chubby lock of fur or cloth: fat in the middle, soft point at the end. */
const lock=(m,pts,w,th=.55,peak=.45,pw=.8)=>mesh(skin(sweep(pts,(u,v)=>{const r=w*(v<peak?sqrt(max(0,1-(1-v/peak)**2))*.6+.4*sin(v/peak*PI/2):cos((v-peak)/(1-peak)*PI/2)**pw);return[r,r*th]}),10,6),m);
const hose=(p,r,n)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(a=>V3(...a))),n,r,5);
/** On the head: direction -> point on the skin, `o` metres above it. */
const onHead=(x,y,z,o=0)=>{const l=1/sqrt(x*x+y*y+z*z);return[x*l*(H*1.08+o),H*.72+y*l*(H+o),z*l*(H+o)]};

// ---- parts -------------------------------------------------------------------------------------------------------
/** The tail: three overlapping layers of fluff, a zigzag edge, then the cream tip. */
function tail(F,L){const R=curve([[0,.075],[.12,.115],[.3,.19],[.5,.245],[.68,.25],[.84,.185],[.95,.085],[1,0]]),jag=u=>tri(u*7),lay=(u,v)=>{const x=(v+.055*jag(u))*4.2-.35;return x<0||x>3.6?0:x-Math.floor(x)};
 const f=sweep([[0,-.02,-.07],[.02,-.09,.1],[.13,-.1,.25],[.33,.0,.35],[.5,.2,.36],[.55,.45,.32],[.5,.68,.28],[.55,.88,.26]],(u,v)=>{const s=lay(u,v),k=s<.74?s/.74:(1-s)/.26,r=R(v)*(1+.16*(k-.5)*step(.1,.38,v)*step(1,.86,v)+.025*cos(u*14*PI));return[r,r]});
 const edge=u=>.7+.075*jag(u),dark=(u,v)=>{const s=lay(u,v);return .5*max(0,1-s/.22)*step(.05,.15,v)*step(1,.9,v)};
 return group(mesh(skin(f,28,26,{b:edge,dark}),F),mesh(skin(f,28,10,{a:edge,dark}),L))}
/** Tall cupped ear with a dark tip and a soft inside. */
function ear(s,F,K,L){const W=curve([[0,.125],[.2,.142],[.5,.115],[.8,.06],[.94,.028],[1,0]]),shape=(u,v)=>{const A=u*2*PI,w=W(v),x=cos(A)*w,z=sin(A)*(.052*(1-.5*v)*sqrt(max(0,1-v**6)));return[x,v*.36-.03,z+(z<0?.045*max(0,1-(x/(w||1))**2)*sin(min(1,v*1.25)*PI):0)-.12*x*x/.14+.05*v*v]};
 const e=u=>.6+.05*tri(u*8),g=group(mesh(skin(shape,24,6,{b:e,flip:1}),F),mesh(skin(shape,24,4,{a:e,flip:1}),K));
 const tuft=lock(L,[[0,.0,-.005],[0,.1,-.005],[0,.23,.012]],.075,.35,.35);g.add(tuft,lock(L,[[-s*.05,.0,-.022],[-s*.055,.05,-.035],[-s*.04,.12,-.03]],.03,.7),lock(L,[[-s*.0,.0,-.026],[-s*.012,.04,-.045],[-s*.0,.09,-.042]],.028,.7));return bake(g)}
/** A cream patch hugging the head around direction c: size a x b, `teeth` zigzags on its edge. */
function patch(L,c,a,b,teeth,nu,nv,o=.022){c=V3(...c).normalize();const x=V3(0,1,0).cross(c).normalize(),y=V3().crossVectors(c,x),f=(u,v)=>{const A=u*2*PI,R=v*(teeth?.5+.07*tri(u*teeth):.5),d=c.clone().addScaledVector(x,cos(A)*R*a).addScaledVector(y,sin(A)*R*b);return onHead(d.x,d.y,d.z,-.006+o*sqrt(max(0,1-v**4)))};return mesh(skin(f,nu,nv,{flip:1,dark:(u,v)=>.35*step(.88,1,v)}),L)}
function face(head,F,L,K){const g=new THREE.Group(),ink=mat(0x1a1210,{rough:.6}),nose=mat(0x17110f,{rough:.16,clear:1}),shine=mat(0xffffff,{glow:.9});
 for(const s of[-1,1])g.add(patch(L,[s*.5,-.36,-.8],1.06,.92,9,36,3),patch(L,[s*.3,.47,-.83],.2,.14,0,12,3,.02));
 // muzzle: short, thick, a little upturned; orange bridge on top
 const mz=(o,w=1)=>sweep([[0,.165,-.2],[0,.163,-.33],[0,.172,-.45],[0,.185,-.515]],(u,v)=>{const r=curve([[0,.19],[.35,.155],[.7,.108],[.92,.072],[1,0]])(v)*w+o*(v<.98);return[r*1.12,r*.86]});
 g.add(mesh(skin(mz(0),20,9),L));
 g.add(lock(F,[[0,.33,-.3],[0,.285,-.4],[0,.245,-.505]],.085,.42,.3));
 g.add(mesh(ball(1,16),nose,0,.232,-.525,-.25,0,0,[.06,.044,.04]),mesh(ball(1,8),shine,.018,.257,-.552,-.6,0,0,[.015,.007,.006]));
 // smirk and one cheeky tooth
 const M=mz(.003),lip=(k,q)=>mesh(hose(q.map(([u,v])=>M(k>0?u:.5-u,v)),.0068,14),ink);g.add(lip(1,[[.25,.975],[.25,.9],[.19,.83],[.11,.76],[.045,.64],[.0,.52],[-.03,.46]]),lip(-1,[[.25,.9],[.19,.83],[.11,.77],[.05,.68],[.02,.6]]));
 g.add(mesh(ball(1,8),shine,...M(.135,.8),.5,0,.2,[.013,.022,.01]));
 for(const s of[-1,1]){// fat cheek ruff sweeping back and down
  for(const[y,w,o]of[[-.12,.1,.085],[-.4,.105,.095],[-.7,.08,.05]])g.add(lock(L,[onHead(s*.66,y+.06,-.72,-.04),onHead(s*.95,y-.08,-.4,.0),onHead(s*1,y-.3,-.14,o)],w,.42,.42,1.15))}
 head.add(bake(g))}
/** Brass flying goggles pushed up on the brow; the strap is team colour. */
function goggles(T){const g=new THREE.Group(),br=metal(0xe0a63a),rub=mat(0x4a2f22,{rough:.7}),lens=mat(0x2fa7c9,{rough:.06,metal:.25,clear:1}),e1=48*PI/180,e2=-14*PI/180,F=V3(0,sin(e1),-cos(e1)),B=V3(0,sin(e2),cos(e2)),c=F.clone().add(B).multiplyScalar(.5),ax=F.clone().sub(B).multiplyScalar(.5),n=V3().crossVectors(V3(1,0,0),ax).normalize(),R=ax.length();
 const strap=(u,v)=>{const A=u*2*PI,q=v*2*PI,d=c.clone().addScaledVector(ax,cos(A)).addScaledVector(V3(1,0,0),sin(A)*R).addScaledVector(n,.1*max(-1,min(1,1.35*cos(q))));return onHead(d.x,d.y,d.z,.004+.016*max(-1,min(1,1.5*sin(q))))};
 g.add(mesh(skin(strap,32,6),T));
 for(const s of[-1,1]){const o=new THREE.Group(),p=onHead(s*.33,sin(e1)*1.02,-cos(e1),.03);o.position.set(...p);o.lookAt(p[0]*2.1,p[1]+(p[1]-H*.72)*.8,p[2]*2.4);// +Z looks out
  o.add(mesh(cyl(.088,.1,.07,28),rub,0,0,-.012,PI/2),mesh(new THREE.TorusGeometry(.084,.019,6,24),br,0,0,.028),mesh(new THREE.TorusGeometry(.094,.009,4,20),br,0,0,-.008),mesh(ball(1,16),lens,0,0,.02,0,0,0,[.076,.076,.03]));
  o.add(mesh(rbox(.016,.062,.006,.003,1),mat(0xffffff,{glow:.55}),-.024,.012,.047,-.12,-.18,-.6));for(let i=0;i<4;i++)o.add(mesh(cyl(.007,.01,.014,6),br,cos(i*PI/2+.78)*.1,sin(i*PI/2+.78)*.1,.018,PI/2));g.add(o)}
 const m=onHead(0,sin(e1)*1.03,-cos(e1),.035);g.add(mesh(rbox(.05,.028,.026,.01,1),br,...m,.7));
 const b=onHead(B.x,B.y,B.z,.022);g.add(mesh(rbox(.085,.1,.018,.008,1),br,...b,.2),mesh(rbox(.05,.062,.022,.006,1),rub,b[0],b[1],b[2]+.003,.2));return bake(g)}
const plain=g=>(g.traverse(m=>m.geometry?.deleteAttribute('color')),g);
/** Scout neckerchief: rolled collar, a big triangle down the back, a knot and two fat ends on the chest. */
function kerchief(body,T,W){const g=new THREE.Group(),yR=a=>.435-.035*cos(a);
 const roll=(u,v)=>{const a=u*2*PI,q=v*2*PI,[x,y,z]=onBody(a,yR(a),.03),l=sqrt(x*x+z*z),r=.057*(1+.1*cos(3*q+a*7)),o=cos(q)*r;return[x*(1+o/l),y+sin(q)*r*1.05,z*(1+o/l)]};
 g.add(mesh(skin(roll,42,8,{flip:1}),T));
 // the triangle, with soft folds fanning out from the neck
 const y0=.47,y1=-.01,at=(s,t,o=0)=>{const w=1.7*(1-t)**.95+.02,a=PI+s*w;return onBody(a,lerp(y0,y1,t)+.03*s*s*(1-t),.03+.012*cos(s*7)*sin(t*PI)*(1-.5*t)+.014*t+o)};
 g.add(mesh(skin((u,v)=>at(u*2-1,v),22,9),T));
 const hem=o=>[...[...Array(12)].map((_,i)=>at(-1+o*.12,i/11*.985)),...[...Array(12)].map((_,i)=>at(1-o*.12,(11-i)/11*.985))];
 g.add(mesh(hose(hem(0),.018,30),W),mesh(hose([...Array(25)].map((_,i)=>{const a=i/12*PI;return onBody(a,yR(a)-.052,.046)}),.013,26),W));// cream piping, so the cloth never melts into the fur
 // a cream paw print in the middle
 const pr=(s,t,r,k=1)=>{const p=at(s,t,.004),q=at(s,t,.1),m=mesh(new THREE.SphereGeometry(1,12,3,0,2*PI,0,PI/2).rotateX(PI/2),W,...p);m.lookAt(q[0],q[1],q[2]);m.scale.set(r*k,r,.009);return m};
 g.add(pr(0,.5,.036,1.25),pr(-.27,.4,.017),pr(-.1,.32,.019),pr(.1,.32,.019),pr(.27,.4,.017));body.add(bake(plain(g)));
 const k=new THREE.Group();k.position.set(0,.375,-.3);k.add(mesh(ball(1,16),T,0,0,-.012,0,0,0,[.064,.054,.05]),mesh(new THREE.TorusGeometry(.046,.015,6,16),W,0,0,-.012,PI/2,0,0,[1.1,1,1]));
 for(const s of[-1,1])k.add(lock(T,[[s*.015,-.01,-.005],[s*.085,-.085,-.05],[s*.15,-.215,-.035]],.075,.4,.62));
 const K=bake(plain(k));K.position.copy(k.position);body.add(K);return K}

export default {id:'Fox',name:'Ziggy',build({team}){const r=buildPlush({fur:FUR,belly:CREAM,paw:SOCK,pad:0xf09a86,team,headR:H}),{head,body}=r.parts,F=r.mats.F,L=fur(CREAM),K=fur(SOCK),T=mat(team,{rough:.85});
 face(head,F,L,K);head.add(goggles(T));r.parts.eyes=eyes(head,{x:.155,y:.285,z:-.3,r:.056,color:0x6b3a12});
 for(const s of[-1,1]){const e=ear(s,F,K,L);e.position.set(s*.215,.5,.03);e.rotation.set(-.05,-s*.25,-s*.3);head.add(e);r.parts[s<0?'earL':'earR']=e}
 const t=bake(tail(F,L));t.position.set(0,.03,.27);body.add(t);r.parts.tail=t;
 r.parts.jiggle=[kerchief(body,T,mat(CREAM,{rough:.7}))];return r}};
