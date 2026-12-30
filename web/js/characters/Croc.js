// Chomps the crocodile: long blunt snout, marshmallow teeth, a helmet moulded round his eye bumps, a jersey too short for his belly, a fat finned tail.
import {THREE,C,mesh,cyl,mat,plastic,bake,group} from '../kit.js';
import {buildPlush,eyes,fur,onBody} from './plush.js';
const {sin,cos,abs,sign,sqrt,PI,exp,max,min}=Math,mix=(a,b,t)=>a+(b-a)*t,bell=(d,w)=>exp(-d*d/w/w),GREEN=0x7da231,DARK=0x456f2c,BUTTER=0xf7dc92,IVORY=0xfff6e0;
/** Skin over rings f(t)->{x,y,z,a (pitch),w,up,dn}, swept through angles u0..u1 (0 = right side, PI/2 = top). q<1 = boxier section. */
function loft(f,nt,nu,u0=0,u1=2*PI,q=.85){const P=[],D=[],I=[],full=u1-u0>6.28,m=full?nu:nu+1,pw=v=>sign(v)*abs(v)**q;
 for(let j=0;j<=nt;j++){const r=f(j/nt);for(let i=0;i<m;i++){const u=mix(u0,u1,i/nu),c=pw(cos(u))*r.w,s=pw(sin(u)),h=s*(s>0?r.up:r.dn);P.push(r.x+c,r.y+h*cos(r.a),r.z-h*sin(r.a));const d=r.dark||0;D.push(d,d,d)}}
 for(let j=0;j<nt;j++)for(let i=0;i<nu;i++){const a=j*m+i,b=j*m+(i+1)%m,c=a+m,d=b+m;I.push(a,b,c,b,d,c)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(D,3));g.setIndex(I);g.computeVertexNormals();
 const n=g.attributes.normal,k=(nt>>1)*m+(nu>>1),r=f((nt>>1)/nt);if(n.getX(k)*(P[k*3]-r.x)+n.getY(k)*(P[k*3+1]-r.y)+n.getZ(k)*(P[k*3+2]-r.z)<0){for(let i=0;i<I.length;i+=3)[I[i],I[i+1]]=[I[i+1],I[i]];g.setIndex(I);g.computeVertexNormals()}return g}
const nose=t=>t<.72?1:max(0,1-((t-.72)/.28)**2.6)**.42;                 // rounds off the tip
const lip=t=>.165+.075*(1-t)**3+.012*bell(t-.95,.2)-.02*bell(t-.5,.2);   // the grin: up at the cheeks, a wave along the side
const snoutW=t=>mix(.245,.182,min(1,t*1.5))+.022*bell(t-.8,.17);
const upper=t=>({x:0,y:lip(t),z:-.17-.6*t,a:0,w:snoutW(t)*nose(t),up:(mix(.21,.15,min(1,t*1.35))+.035*bell(t-.82,.13))*nose(t),dn:.022*nose(t)});
const lower=t=>({x:0,y:lip(t)-.012,z:-.15-.585*t,a:0,w:snoutW(t)*.9*nose(t),up:.004,dn:mix(.17,.118,t)*nose(t)});
/** Tail spine: drops from the seat, sweeps back and flicks up at the tip. */
const spine=new THREE.CatmullRomCurve3([[0,.03,-.1],[0,-.06,.1],[.01,-.15,.28],[.05,-.18,.46],[.09,-.12,.63],[.1,-.01,.74]].map(p=>new THREE.Vector3(...p)));
const tail=t=>{const p=spine.getPoint(t),d=spine.getTangent(t),e=t>.9?sqrt(max(0,1-((t-.9)/.1)**2)):1,r=mix(.2,.062,t**.85)*e;return{x:p.x,y:p.y,z:p.z,a:Math.atan2(d.y,d.z),w:r*1.05,up:r,dn:r*.92}};
/** Small round detail, few triangles. */
const dot=(m,x,y,z,a,b,c,rx=0)=>mesh(dotG,m,x,y,z,rx,0,0,[a,b,c]),dotG=new THREE.SphereGeometry(1,11,7),ringT=(R,r,n=16)=>new THREE.TorusGeometry(R,r,5,n),hose=(p,r,n,q=5,k=.5)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(a=>new THREE.Vector3(...a)),false,'catmullrom',k),n,r,q);
/** A soft felt fin with a rounded point, base at the origin, leaning back. */
const finG=loft(t=>{const e=t>.6?max(0,1-((t-.6)/.4)**2)**.5:1,d=mix(.5,.3,t);return{x:0,y:-.15+t*1.05,z:.3*t*t,a:PI/2,w:mix(.27,.2,t)*e,up:d*e,dn:d*e*.8}},8,8,0,2*PI,1);
const fin=(m,y,z,a,s,x=0,d=1)=>mesh(finG,m,x,y,z,a,0,0,[s*.8,s,s*d]);
/** Cloth wrapped round the tummy between two heights (functions of the angle). */
function wrap(lo,hi,out,n=6,nu=36){const P=[],I=[];for(let j=0;j<=n;j++)for(let i=0;i<nu;i++){const a=i/nu*2*PI,y=mix(lo(a),hi(a),j/n);P.push(...onBody(a,y,out+.006*sin(PI*j/n)))}
 for(let j=0;j<n;j++)for(let i=0;i<nu;i++){const a=j*nu+i,b=j*nu+(i+1)%nu;I.push(a,a+nu,b,b,a+nu,b+nu)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
 const N=g.attributes.normal,k=(n>>1)*nu;if(N.getX(k)*P[k*3]+N.getZ(k)*P[k*3+2]<0){for(let i=0;i<I.length;i+=3)[I[i],I[i+1]]=[I[i+1],I[i]];g.setIndex(I);g.computeVertexNormals()}return g}
const loop=(y,out,r)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...Array(28)].map((_,i)=>{const a=i/28*2*PI;return new THREE.Vector3(...onBody(a,y(a),out))}),true),30,r,5,true);

export default {id:'Croc',name:'Chomps',build({team}){
 const r=buildPlush({fur:GREEN,belly:BUTTER,paw:DARK,team}),{head,body,armL,armR,legL,legR}=r.parts,F=r.mats.F,B=r.mats.B,K=fur(DARK),T=plastic(team),J=mat(team,{rough:.78}),W=mat(IVORY,{rough:.7}),tooth=mat(IVORY,{rough:.25,clear:.6}),dark=mat(0x1d2418,{rough:.6}),brass=mat(C.gold,{rough:.28,metal:.8});
 // ---- head: snout, grin, teeth, nostrils, eye bumps
 const side=[.02,.14,.28,.42,.56,.7,.82,.91,.97].map(t=>[snoutW(t)*nose(t)+.003,lip(t)-.018,-.17-.6*t]);
 const H=[mesh(loft(upper,16,18),F),mesh(loft(lower,11,12),B),mesh(hose([...side.map(([x,y,z])=>[-x,y,z]),[0,lip(1)-.018,-.775],...side.reverse()],.008,32),dark)];
 for(const s of[-1,1]){H.push(dot(F,s*.225,.228,-.2,.075,.09,.115));
  [.2,.4,.6,.79].forEach((t,i)=>H.push(mesh(new THREE.CapsuleGeometry(.029-.002*i,.03,2,8),s<0&&i===2?brass:tooth,s*(snoutW(t)*nose(t)-.008),lip(t)-.034,-.17-.6*t,0,0,s*.12)));
  H.push(mesh(new THREE.CapsuleGeometry(.026,.024,2,8),tooth,s*.055,lip(1)-.034,-.752,.1),dot(F,s*.082,.342,-.645,.058,.042,.06),dot(dark,s*.088,.366,-.676,.024,.016,.024,.6),mesh(new THREE.SphereGeometry(.125,16,10),F,s*.155,.54,-.14));
  for(const[x,z,q]of[[.075,-.44,.034],[.13,-.36,.026],[.045,-.53,.024]])H.push(dot(K,s*x,upper((-.17-z)/.6).y+upper((-.17-z)/.6).up*sqrt(1-(x/.21)**2)-.004,z,q,.012,q))}
 // ---- helmet: shell, padded rim, eye cups, ear discs, chin strap, fins through the slot
 const R=.386,th=1.68,shell=group(mesh(new THREE.SphereGeometry(R,24,10,0,2*PI,0,th),T),mesh(ringT(R*sin(th),.026,30),W,0,R*cos(th),0,PI/2));shell.position.set(0,.262,.008);shell.rotation.x=.5;shell.scale.set(1.08,1,1);
 for(const s of[-1,1])shell.add(mesh(new THREE.TorusGeometry(R+.001,.013,4,14,2.5),W,s*.06,0,0,0,PI/2,0));H.push(shell);
 for(const s of[-1,1]){const cup=group(mesh(new THREE.SphereGeometry(.143,16,8,0,2*PI,0,1.72),T),mesh(ringT(.142,.017,20),W,0,-.021,0,PI/2));cup.position.set(s*.155,.54,-.14);cup.rotation.x=1.12;H.push(cup);
  H.push(mesh(cyl(.085,.098,.045,20),T,s*.408,.215,.02,0,0,-s*PI/2),mesh(ringT(.06,.012),W,s*.432,.215,.02,0,PI/2),mesh(cyl(.026,.03,.03,10),brass,s*.434,.215,.02,0,0,-s*PI/2))}
 H.push(mesh(hose([[-.4,.17,0],[-.37,.04,-.06],[-.22,-.05,-.14],[0,-.075,-.17],[.22,-.05,-.14],[.37,.04,-.06],[.4,.17,0]],.02,20),W));
 for(const[a,s]of[[-.02,.13],[.5,.17],[1.05,.17],[1.6,.14]])H.push(fin(B,.262+R*cos(a),.008+R*sin(a),a,s));
 head.add(bake(group(H)));
 const tmp=new THREE.Group();tmp.userData={fur:F};const e=eyes(tmp,{x:.155,y:.535,z:-.232,r:.066,color:0xffc64a});head.add(e.open,e.ko,e.lids);r.parts.eyes=e;
 // ---- jersey: rides up over the belly, longer at the back; stripe, ribbed edges, a sewn 7
 const hem=a=>.125+.085*cos(a),top=()=>.5;
 const S=[mesh(wrap(hem,top,.03,6),J),mesh(loop(hem,.027,.02),W),mesh(loop(()=>.485,.02,.034),W),mesh(wrap(a=>hem(a)+.045,a=>hem(a)+.075,.035,1),W)];
 const seven=[[-.08,.425],[0,.428],[.085,.425],[.05,.36],[.012,.28],[-.005,.21]].map(([x,y])=>onBody(PI-x/.32,y,.036));S.push(mesh(hose(seven,.023,16,6,.2),W),mesh(new THREE.SphereGeometry(.023,6,5),W,...seven[0]),mesh(new THREE.SphereGeometry(.023,6,5),W,...seven[5]));
 body.add(bake(group(S)));
 for(const g of[armL,armR])g.add(bake(group(mesh(new THREE.LatheGeometry([[.02,.072],[.07,.058],[.106,.012],[.119,-.05],[.124,-.115]].map(p=>new THREE.Vector2(...p)).reverse(),16),J),mesh(ringT(.115,.018),W,0,-.115,0,PI/2),mesh(ringT(.122,.009),W,0,-.065,0,PI/2))));
 for(const g of[legL,legR])g.add(bake(group([-1,0,1].map(k=>dot(tooth,k*.078,-.365,-.236+abs(k)*.022,.027,.024,.032)))));
 // ---- tail: green on top, butter underneath, fins shrinking to the tip
 const G=new THREE.Group();G.position.set(0,.0,.24);const Q=[mesh(loft(tail,16,12,-.5,PI+.5,1),F),mesh(loft(t=>{const q=tail(t);return{...q,w:q.w*1.02,dn:q.dn*1.03}},16,6,PI+.3,2*PI-.3,1),B)];
 [[.2,.2],[.37,.21],[.53,.19],[.69,.165],[.85,.13]].forEach(([t,s])=>{const q=tail(t);Q.push(fin(B,q.y+(q.up-.01)*cos(q.a),q.z-(q.up-.01)*sin(q.a),-q.a*.55,s,q.x,.68))});
 G.add(bake(group(Q)));body.add(G);r.parts.tail=G;return r}};
