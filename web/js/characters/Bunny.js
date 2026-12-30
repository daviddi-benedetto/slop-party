// Clover the bunny: one ear up with a folded tip, one ear flopped past the cheek, corduroy overalls in the team colour,
// brass buttons, a felt clover on the bib, a carrot in the back pocket and a powder-puff tail.
import {THREE,C,mesh,ball,rbox,lathe,extrude,metal,canvasTex,bake,group} from '../kit.js';
import {buildPlush,eyes,fur,onBody} from './plush.js';
const {sin,cos,abs,min,max,PI,sqrt,hypot}=Math,V=(x,y,z)=>new THREE.Vector3(x,y,z),FUR=0xf3d3a4,EAR=0xb5733f,WHITE=0xfffaf2,BLUSH=0xffb0b4,THREAD=0xfff0cf;
const step=(a,b,x)=>{x=max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x)},puff=(m,x,y,z,sx,sy,sz,n=16,rx=0,ry=0,rz=0)=>mesh(ball(1,n),m,x,y,z,rx,ry,rz,[sx,sy,sz]);

// ---- materials: ribbed corduroy per team, and one hand-painted "trim" material for thread, felt, nose, teeth, carrot
let ribs;const cords=new Map();
const ribTex=()=>ribs||=canvasTex(256,256,(g,w,h)=>{for(let x=0;x<w;x++){const f=abs(sin(x/w*PI*8)),b=150+105*Math.pow(f,.55)|0;g.fillStyle=`rgb(${b},${b},${b})`;g.fillRect(x,0,1,h)}
 let s=5;const R=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<2600;i++){g.fillStyle=R()<.5?'rgba(255,255,255,.16)':'rgba(60,50,50,.13)';g.fillRect(R()*w|0,R()*h,2+R()*3,1+R()*2)}},{repeat:[1,1]});
const cord=c=>{let m=cords.get(c);if(!m){m=new THREE.MeshStandardMaterial({color:c,map:ribTex(),bumpMap:ribTex(),bumpScale:2.2,roughness:.82});cords.set(c,m)}return m};
const trim=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55});
/** Paint a geometry one colour so everything small shares the trim material. */
const paint=(g,c)=>{const k=new THREE.Color(c),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)k.toArray(a,i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
const bead=(R,r,n=14)=>new THREE.TorusGeometry(R,r,5,n),flat=(sh,n,...a)=>extrude(sh.getPoints(n).slice(1).map(p=>[p.x,p.y]),...a);
const tr=(g,c,...p)=>mesh(paint(g,c),trim,...p);

// ---- sculpting -----------------------------------------------------------------------------------------------------
/** Sweep a section along a curve. nrm(t)=the way the face looks, sec(t,u)->[across,out], dark(t,u)=crease shade for fur, uv in metres. */
function sweep(pts,nrm,sec,nt=22,nu=16,dark){const c=new THREE.CatmullRomCurve3(pts.map(p=>V(...p))),P=[],U=[],D=[],I=[],L=c.getLength();
 for(let j=0;j<=nt;j++){const t=j/nt,p=c.getPoint(t),T=c.getTangent(t),N=V(...nrm(t));N.addScaledVector(T,-N.dot(T)).normalize();const W=T.clone().cross(N);
  for(let i=0;i<nu;i++){const u=i/nu*2*PI,[w,n]=sec(t,u),d=dark?.(t,u)||0;P.push(p.x+W.x*w+N.x*n,p.y+W.y*w+N.y*n,p.z+W.z*w+N.z*n);U.push(w/.128,t*L/.128);D.push(d,d,d);
   if(j<nt){const a=j*nu+i,b=j*nu+(i+1)%nu;I.push(a,a+nu,b,b,a+nu,b+nu)}}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));if(dark)g.setAttribute('color',new THREE.Float32BufferAttribute(D,3));g.setIndex(I);g.computeVertexNormals();return g}
const keys=k=>t=>{const x=t*(k.length-1),i=min(k.length-2,x|0),f=x-i;return k[i].map((a,j)=>a+(k[i+1][j]-a)*f)};
/** A long plush ear with rolled edges and a puffy pink lining. */
function ear(pts,face,E,wide=.135){const N=keys(face),w=t=>wide*(.5+.5*step(0,.5,t))*sqrt(max(0,1-Math.pow(max(0,(t-.55)/.45),2.6)))*(t<.02?.7:1),d=t=>.06*(.8+.2*step(0,.4,t))*sqrt(max(0,1-Math.pow(max(0,(t-.7)/.3),3)));
 const shell=sweep(pts,N,(t,u)=>[w(t)*cos(u),d(t)*(sin(u)*(sin(u)>0?.22:1)+.62*cos(u)**2)],22,14,(t,u)=>max(.42*step(.14,0,t),sin(u)>.2?.16:0));
 const lining=sweep(pts,N,(t,u)=>{const e=sqrt(max(0,1-Math.pow(abs(t*2-1.02),4)));return[w(t)*.7*e*cos(u),d(t)*(.12+(sin(u)>0?.46*sin(u)*e:.1*sin(u)))]},17,8,(t,u)=>abs(cos(u))>.9?.35:.3*step(.2,0,t));
 return bake(group(mesh(shell,E),mesh(lining,fur(BLUSH))))}
/** A fat lock of hair that tapers to a soft tip. */
const lock=(pts,w,d,m)=>mesh(sweep(pts,()=>[.1,.8,-.55],(t,u)=>{const k=sqrt(max(0,1-Math.pow(t,2.2)))*(.75+.25*step(0,.3,t));return[w*k*cos(u),d*k*sin(u)]},10,9,t=>.3*step(.25,0,t)),m);
/** Put a flat object (facing +Z) on the clothes at angle a and height y. */
function stick(o,a,y,out,roll=0){const p=V(...onBody(a,y,out)),q=V(...onBody(a+.02,y,out)).sub(p),r=V(...onBody(a,y+.01,out)).sub(p),n=q.cross(r).normalize();if(n.x*p.x+n.z*p.z<0)n.negate();
 const X=V(0,1,0).cross(n).normalize(),Y=n.clone().cross(X);o.position.copy(p);o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X,Y,n));o.rotateZ(roll);return o}
const dash=new THREE.CylinderGeometry(.0032,.0032,.019,5,1,true);
/** A row of thread dashes along f(t) -> [a,y] on the clothes. */
function stitches(f,n,out){const L=[];for(let i=0;i<n;i++){const [a,y]=f((i+.5)/n),[b,z]=f((i+.6)/n),p=V(...onBody(a,y,out)),d=V(...onBody(b,z,out)).sub(p).normalize(),m=tr(dash.clone(),THREAD,p.x,p.y,p.z);m.quaternion.setFromUnitVectors(V(0,1,0),d);L.push(m)}return L}
/** A sewn-on pocket: a puffy rounded square that follows the body, hem on top, thread round the edge. */
function pocket(T,a0,y0,w,h,out){const R=.31,n=7,P=[],U=[],I=[],at=(x,y,o)=>onBody(a0+x*w/2/R,y0+y*h/2,o);
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){let x=i/n*2-1,y=j/n*2-1;const k=y<0?1-.3*(x*x)*(y*y):1,e=max(abs(x),abs(y));P.push(...at(x*(y<0?1-.12*y*y:1),y*k,out+.014*sqrt(max(0,1-e**6))-(e===1?.006:0)));U.push(x*w/.256,y*h/.256);if(i<n&&j<n){const q=j*(n+1)+i;I.push(q,q+n+1,q+1,q+1,q+n+1,q+n+2)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();
 const q=at(0,0,1),nn=g.attributes.normal,mid=(n+1)*(n>>1)+(n>>1);if(nn.getX(mid)*q[0]+nn.getZ(mid)*q[2]<0){for(let i=0;i<I.length;i+=3)[I[i],I[i+1]]=[I[i+1],I[i]];g.setIndex(I);g.computeVertexNormals()}
 const hem=[...Array(7)].map((_,i)=>at(i/3-1,1,out+.008)),edge=t=>{const s=t*3,x=s<1?-.86:s<2?-.86+1.72*(s-1):.86,y=s<1?.7-1.5*s:s<2?-.8-.05*cos((s-1.5)*PI):-.8+1.5*(s-2);return[a0+x*w/2/R*.98,y0+y*h/2]};
 return[mesh(g,T),mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hem.map(p=>V(...p))),8,.0095,5),T),...stitches(edge,15,out+.0135)]}

// ---- overalls --------------------------------------------------------------------------------------------------------
const OUT=.021,top=a=>{a=abs(a);return a<1.6?.355-.215*step(.5,.86,a)+.012*cos(a*4)*(a<.5):.14+.085*step(1.7,2.7,a)};
function overalls(T){const cols=[],rows=9,P=[],U=[],I=[];for(let a=-PI;a<PI-.001;a+=abs(abs(a)-.68)<.22?.06:.17)cols.push(a);cols.push(PI);const n=cols.length;
 for(let j=0;j<=rows;j++)for(const a of cols){const v=j/rows,y=-.166+(top(a)+.166)*v,fold=.0035*sin(a*9+y*22)*(1-step(.02,.16,y)),p=onBody(a,y,OUT+fold);P.push(p[0],p[1]-.016*(1-step(0,.25,v)),p[2]);U.push(a/PI*7.5,y/.128)}
 for(let j=0;j<rows;j++)for(let i=0;i<n-1;i++){const q=j*n+i;I.push(q,q+1,q+n,q+1,q+n+1,q+n)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();
 let N=g.attributes.normal;const k=n*6+(n>>1);if(N.getZ(k)>0){for(let i=0;i<I.length;i+=3)[I[i],I[i+1]]=[I[i+1],I[i]];g.setIndex(I);g.computeVertexNormals();N=g.attributes.normal}
 for(let j=0;j<=rows;j++){const a=j*n,b=a+n-1,x=N.getX(a)+N.getX(b),y=N.getY(a)+N.getY(b),z=N.getZ(a)+N.getZ(b),l=hypot(x,y,z);N.setXYZ(a,x/l,y/l,z/l);N.setXYZ(b,x/l,y/l,z/l)}
 const rim=[...Array(64)].map((_,i)=>{const a=-PI+i/64*2*PI;return V(...onBody(a,top(a),OUT-.002))}),out=[mesh(g,T),mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim,true),68,.0125,5,true),T)];
 out.push(...stitches(t=>{const a=(t-.5)*1.02;return[a,top(a)-.026]},12,OUT+.002),...stitches(t=>{const a=PI-.9+1.8*t;return[a,top(a>PI?a-2*PI:a)-.026]},16,OUT+.002));
 // straps: over the shoulders, crossed on the back
 const brass=metal(C.gold);for(const s of[-1,1]){const path=[[.43,.325],[.52,.385],[.85,.435],[1.55,.452],[2.25,.42],[2.75,.35],[PI,.272],[PI+.36,.2],[PI+.44,.175]].map(([a,y],i)=>onBody(s*a,y,OUT+.006+(i>4&&s>0?.012:0)));
  out.push(mesh(sweep(path,t=>{const p=new THREE.CatmullRomCurve3(path.map(p=>V(...p))).getPoint(t);return[p.x,.06+max(0,p.y-.36)*2.2,p.z]},(t,u)=>[.033*Math.sign(cos(u))*Math.pow(abs(cos(u)),.45),.0095*Math.sign(sin(u))*Math.pow(abs(sin(u)),.6)],20,10),T));
  const btn=()=>group(mesh(lathe([[.03,0],[.031,.007],[.026,.016],[.018,.011],[0,.013]],14).rotateX(PI/2),brass));out.push(stick(btn(),s*.44,.325,OUT+.013),stick(btn(),s*(PI+.41)-0,.188,OUT+.014+(s>0?.01:0)))}
 // a square keeper where the straps cross
 out.push(stick(group(tr(rbox(.074,.074,.016,.007,1),0x9a5a2c),mesh(bead(.017,.0055),brass,0,0,.008)),PI,.272,OUT+.028,PI/4));
 // bib pocket with a felt clover
 out.push(...pocket(T,0,.175,.235,.175,OUT));const leaf=new THREE.Shape();leaf.moveTo(0,0);leaf.bezierCurveTo(-.012,.012,-.036,.022,-.031,.043);leaf.bezierCurveTo(-.026,.058,-.006,.056,0,.045);leaf.bezierCurveTo(.006,.056,.026,.058,.031,.043);leaf.bezierCurveTo(.036,.022,.012,.012,0,0);
 const lg=flat(leaf,5,.006,.0045,1),cl=group([0,1,2,3].map(i=>tr(lg.clone(),0xfff3d6,0,0,0,0,0,i*PI/2+PI/4)),tr(rbox(.011,.05,.012,.005,1),0xfff3d6,.014,-.036,0,0,0,.4),tr(ball(.011,8),C.gold,0,0,.007));out.push(stick(cl,0,.182,OUT+.018,-.1));
 // back pockets, a carrot in one of them
 for(const s of[-1,1])out.push(...pocket(T,PI+s*.72,.045,.15,.135,OUT));
 const carrot=group(tr(lathe([[0,-.13],[.012,-.125],[.024,-.07],[.034,0],[.04,.05],[.036,.075],[.018,.086],[0,.087]],12),0xff8420),...[[.0,.041],[.028,.0425],[-.03,.036]].map(([y,r])=>tr(bead(r-.002,.0028,12),0xd9620f,0,y,0,PI/2)),
  ...[-1,0,1].map(i=>tr(new THREE.CapsuleGeometry(.0145,.05,2,7),i?0x4fae3c:0x6cc84c,i*.02,.118-abs(i)*.01,0,0,0,-i*.5)));
 out.push(stick(group(carrot),PI-.72,.115,OUT+.03,.22));return out}
/** Trouser leg with a chunky turn-up. */
function trouser(T){const s=[[0,.05],[.1,.036],[.138,-.02],[.153,-.09],[.15,-.15],[.146,-.196],[.13,-.2]],g=lathe(s.reverse(),18),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*7,g.attributes.position.getY(i)/.128);
 return[mesh(g,T),mesh(lathe([[.128,-.238],[.15,-.243],[.164,-.232],[.167,-.205],[.163,-.18],[.152,-.17],[.14,-.172]],18),trim).translateX(0)]}

export default {id:'Bunny',name:'Clover',build({team}){const r=buildPlush({fur:FUR,belly:WHITE,paw:WHITE,pad:BLUSH,team}),{head,body,legL,legR}=r.parts,F=r.mats.F,B=r.mats.B,E=fur(EAR),T=cord(team),P=fur(BLUSH);
 for(const m of body.children.filter(m=>m.material===B))m.removeFromParent(); // the tummy patch is under the bib
 body.add(bake(group(overalls(T))));
 for(const l of[legL,legR]){const t=trouser(T);paint(t[1].geometry,new THREE.Color(team).lerp(new THREE.Color(0xffffff),.3).getHex());l.add(bake(group(t)))}
 // face: split white muzzle, pink button nose, two proud front teeth, blushing cheeks, tuft on the brow
 const nose=new THREE.Shape();nose.moveTo(0,-.026);nose.bezierCurveTo(.016,-.022,.044,.006,.034,.021);nose.bezierCurveTo(.026,.032,.01,.027,0,.024);nose.bezierCurveTo(-.01,.027,-.026,.032,-.034,.021);nose.bezierCurveTo(-.044,.006,-.016,-.022,0,-.026);
 head.add(bake(group(puff(B,-.078,.158,-.315,.108,.086,.108,18,0,.18,.14),puff(B,.078,.158,-.315,.108,.086,.108,18,0,-.18,-.14),puff(B,0,.075,-.292,.07,.05,.07,12),
  tr(flat(nose,6,.014,.013,3),0xf2707f,0,.216,-.401,.3,0,0,1.15),
  ...[-1,1].map(s=>tr(rbox(.041,.07,.026,.011,1),0xfffdf0,s*.0215,.085,-.366,.1,0,s*.035)),
  ...[-1,1].map(s=>puff(P,s*.262,.18,-.247,.056,.042,.012,12,0,-s*.82,0)),
  lock([[-.03,.585,.03],[-.015,.665,-.05],[.03,.675,-.15],[.075,.6,-.235],[.1,.535,-.262]],.062,.04,E),lock([[-.02,.59,.0],[-.055,.65,-.08],[-.075,.615,-.17],[-.07,.56,-.225]],.045,.032,E))));
 r.parts.eyes=eyes(head,{x:.15,y:.295,z:-.3,r:.057,color:0x4a2614});
 // ears, pivoted where they are sewn on
 const L=ear([[0,0,0],[-.05,.14,0],[-.15,.235,-.02],[-.275,.21,-.045],[-.35,.08,-.065],[-.37,-.1,-.075],[-.365,-.28,-.08],[-.34,-.44,-.09]],[[-.65,0,-.75],[-.45,-.6,-.65],[-.1,-.8,-.6],[.25,-.45,-.85],[.4,0,-.92],[.35,0,-.94]],E),R=ear([[0,0,0],[.03,.14,.02],[.07,.28,.025],[.11,.375,-.02],[.14,.385,-.11],[.16,.31,-.175],[.172,.215,-.19]],[[.15,0,-1],[.15,0,-1],[.1,-.4,-.9],[0,-.9,-.2],[0,-.1,1]],E,.128);
 L.position.set(-.15,.565,.03);R.position.set(.15,.565,.03);head.add(L,R);r.parts.earL=L;r.parts.earR=R;
 // powder-puff tail: a heap of soft tufts
 const tail=new THREE.Group(),g=[puff(B,0,0,.085,.118,.118,.105,11)];for(let i=0;i<9;i++){const y=1-(i+.5)/9*2,a=i*2.4,q=sqrt(1-y*y);g.push(puff(B,cos(a)*q*.066,y*.066,.09+sin(a)*q*.055,.07,.07,.068,9))}tail.add(bake(group(g)));tail.position.set(0,.04,.305);body.add(tail);r.parts.tail=tail;return r}};
