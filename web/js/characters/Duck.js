// Admiral: a butter-yellow duckling with a giant spoon bill, webbed feet, a sailor jacket and a two-pointed admiral's hat, both in the team colour.
import {THREE,C,mesh,ball,cyl,mat,bake,group} from '../kit.js';import {buildPlush,eyes,fur,onBody} from './plush.js';
const {sin,cos,abs,max,min,PI,sqrt,sign}=Math,V3=THREE.Vector3,YEL=0xffd068,CREAM=0xfff3dc,ss=(a,b,x)=>{x=max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
/** Smooth sheet f(u,v)->[x,y,z] for u,v in 0..1; loop joins u=0 to u=1. Turns itself so that it faces away from c. */
function sheet(nu,nv,f,loop,c=[0,0,0]){const P=[],I=[],w=loop?nu:nu+1;for(let j=0;j<=nv;j++)for(let i=0;i<w;i++)P.push(...f(i/nu,j/nv));
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*w+i,b=j*w+(i+1)%w,d=a+w,e=b+w;I.push(a,b,d,b,e,d)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
 const n=g.attributes.normal;let s=0;for(let i=0;i<n.count;i++)s+=n.getX(i)*(P[i*3]-c[0])+n.getY(i)*(P[i*3+1]-c[1])+n.getZ(i)*(P[i*3+2]-c[2]);if(s<0){for(let i=0;i<I.length;i+=3)[I[i],I[i+1]]=[I[i+1],I[i]];g.setIndex(I);g.computeVertexNormals()}return g}
/** Sunnier feathers: the pile darkens pale yellow to khaki, so push it a little past white. */
{const f=fur(YEL);f.color.multiplyScalar(1.13)}
/** Copy of a plush part without the triangles that clothes cover (made once per part). */
const cut=new Map();function trim(m,hidden){let g=cut.get(m.geometry);if(!g){const s=m.geometry.index?m.geometry.toNonIndexed():m.geometry,A=s.attributes,n=A.position.count,ok=[];for(let i=0;i<n;i+=3){let h=1;for(let k=0;k<3;k++)h&=+hidden(A.position.getX(i+k),A.position.getY(i+k),A.position.getZ(i+k));if(!h)ok.push(i,i+1,i+2)}
 g=new THREE.BufferGeometry();for(const k in A){const w=A[k].itemSize,a=new Float32Array(ok.length*w);ok.forEach((o,i)=>{for(let j=0;j<w;j++)a[i*w+j]=A[k].array[o*w+j]});g.setAttribute(k,new THREE.BufferAttribute(a,w))}cut.set(m.geometry,g)}m.geometry=g}
/** Low-poly egg shape. */
const blob=(m,x,y,z,a,b,c,rx=0,ry=0,rz=0,n=14)=>mesh(ball(1,n),m,x,y,z,rx,ry,rz,[a,b,c]);
/** Light versions of the kit's ring and pill: small parts do not need many triangles. */
const torus=(R,r,n=20)=>new THREE.TorusGeometry(R,r,6,n),cap=(r,l,n=6)=>new THREE.CapsuleGeometry(r,l,2,n);
/** Closed or open cord through many points. */
const cord=(pts,r,closed=false,n=pts.length,q=5)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new V3(...p)),closed),n,r,q,closed);
const seq=(n,f)=>[...Array(n)].map((_,i)=>f(i,i/(n-1)));

// ---- bill: a spoon that is wide at the tip and smiles at the corners. t = root to tip, u = around
const billW=t=>(.158+.055*ss(.25,.8,t))*sqrt(max(0,1-max(0,(t-.72)/.28)**2.4)),smile=(x,t)=>1.9*x*x*(1-.55*t);
const upper=(u,t)=>{const a=u*2*PI,w=billW(t),h=(.135-.072*ss(0,.7,t))*sqrt(max(0,1-max(0,(t-.8)/.2)**2.6))+.002,x=sin(a)*w,c=cos(a);return[x,(c>0?c*h:c*h*.28)+smile(x,t)+.055*t*t*t-.02*sin(t*PI),-.235-.37*t]};
const lower=(u,t)=>{const a=u*2*PI,w=billW(t)*.86,h=.066*sqrt(max(0,1-max(0,(t-.7)/.3)**2.4))+.002,x=sin(a)*w,c=cos(a);return[x,(c>0?c*h*.3:c*h)+smile(x,t)*.8-.034-.03*t,-.225-.31*t]};
/** Hat outline: tall in the middle, two drooping points. */
const hatOut=f=>{const c=cos(f),s=sin(f),x=.5*sign(c)*abs(c)**1.12;return s>0?[x,.33*abs(s)**1.25-.075*c*c]:[x,.085*abs(s)-.075*c*c]};
const hatPt=(f,r,z,o=0)=>{const[x,y]=hatOut(f),X=x*r,Y=.13+(y-.13)*r,D=(.235*(1-(abs(x*r)/.52)**1.7)+.02)*sqrt(max(0,1-r**3.2))+.018+o;return[X,Y,z*D+.05*X*X*2]};
/** Webbed foot: a puffy cushion with three toes, flat underneath, with a raised toe bone down each web. */
const footR=f=>{const c=cos(f),d=max(0,c);return .125+.185*d**.8+.034*cos(f*5.2)*d},footAt=(f,r,up)=>{const R=footR(f)*r;return[sin(f)*R*1.12,up?-.395+.085*sqrt(max(0,1-r**2.6))+.05*max(0,1-r*1.5):-.395-.02*sqrt(max(0,1-r**6)),.035-cos(f)*R]};
const webFoot=(m,d)=>[mesh(sheet(35,5,(u,v)=>footAt(u*2*PI,1-v,1),true,[0,-.5,0]),m),mesh(sheet(35,2,(u,v)=>footAt(u*2*PI,1-v,0),true,[0,0,0]),m),...[-1,0,1].map(k=>mesh(cord(seq(5,(i,t)=>{const p=footAt(k*.62,.38+.5*t,1);p[1]+=.001;return p}),.0105,false,8),d))];
/** Stuffed gold anchor in the xy plane. */
const anchor=(m,k)=>{const g=group(mesh(cap(.016,.13,8),m,0,0,0),mesh(cap(.014,.09,8),m,0,.055,0,0,0,PI/2),mesh(torus(.026,.011,14),m,0,.105,0),mesh(cord([[-.085,-.02,0],[-.062,-.07,0],[0,-.092,0],[.062,-.07,0],[.085,-.02,0]],.015,false,12,6),m),mesh(ball(.021,8),m,-.086,-.016,0),mesh(ball(.021,8),m,.086,-.016,0));g.scale.setScalar(k);return g};

export default {id:'Duck',name:'Admiral',build({team}){
 const r=buildPlush({fur:YEL,belly:0xfff0c4,paw:YEL,team}),{head,body,armL,armR,legL,legR}=r.parts,F=r.mats.F,tail0=fur(0xfff0c4);
 for(const c of body.children)if(c.material===F)trim(c,(x,y)=>y>.03&&y<.46);for(const g of[armL,armR])for(const c of g.children)if(c.material===F)trim(c,(x,y)=>y>-.165);
 const T=fur(team),K=mat(CREAM,{rough:.75}),OR=mat(0xff8f26,{rough:.55}),OD=mat(0xe06c14,{rough:.5}),DK=mat(0x6b2d12,{rough:.7}),GO=team===0xffc93a?mat(C.navy,{rough:.35,clear:.4}):mat(C.gold,{rough:.32,metal:.4});
 const put=(p,...k)=>p.add(bake(group(...k)));
 // head: bill, nostrils, fluffy cheeks, blush
 const bill=group(mesh(sheet(30,14,upper,true,[0,.02,-.42]),OR),mesh(sheet(24,10,lower,true,[0,-.06,-.4]),OD),mesh(cord(seq(15,(i,t)=>{const a=(t*2-1)*PI/2,q=upper(.25*sign(a||1),.84*cos(a)*.98+.02);return[billW(.84*cos(a))*sign(a)*.9,smile(q[0],.5)-.018,-.24-.31*cos(a)]}),.008),DK));bill.position.y=.185;
 for(const s of[-1,1]){const q=upper(s*.05,.42);bill.add(mesh(cap(.0125,.028,8),DK,q[0],q[1]-.001,q[2],PI/2-.25,s*.35,0))};
 put(head,bill,...[-1,1].flatMap(s=>[blob(F,s*.2,.15,-.19,.155,.12,.135,0,0,0,20),blob(mat(0xffa27a,{rough:.9}),s*.29,.182,-.288,.046,.03,.014,.2,-s*.72,0)]));
 r.parts.eyes=eyes(head,{x:.158,y:.375,z:-.3,r:.056,color:0x2a1a10});
 // hat: a stuffed two-pointed admiral's hat with a fluffy edge, a rosette and a gold anchor
 const hat=new THREE.Group();hat.position.set(0,.51,.02);hat.rotation.x=.06;head.add(hat);const E=seq(56,i=>i/56*2*PI);
 const face=z=>mesh(sheet(44,7,(u,v)=>hatPt(u*2*PI,1-v,z),true,[0,.12,0]),T),rim=E.filter(f=>sin(f)>-.35);
 const top=seq(33,(i,t)=>hatPt(-.12+t*(PI+.24),1.0,0)),braid=z=>mesh(cord(seq(27,(i,t)=>hatPt(.1+t*(PI-.2),.84,z,.004)),.0095),GO),A=anchor(GO,1.15),ros=group(mesh(torus(.062,.024,24),K),mesh(cyl(.06,.06,.03,24).rotateX(PI/2),T),mesh(ball(.028,14),GO,0,0,-.018));
 A.position.set(0,.16,-.262);A.rotation.x=.1;ros.position.set(0,.17,.262);ros.rotation.set(-.1,PI,0);
 put(hat,face(-1),face(1),mesh(cord(top,.034,false,40,7),tail0),...[-1,1].map(s=>blob(GO,s*.5,-.075,.02,.036,.036,.036)),braid(-1),braid(1),A,ros);
 // jacket: follows the tummy, flares at the hem, with a big square sailor collar
 const jr=(a,y)=>onBody(a,y,.022+.03*ss(.2,-.04,y)),hem=y=>seq(40,i=>jr(i/40*2*PI,y));
 const neck=a=>{const d=abs(a-PI);return d<.95?.17:d<1.25?.17+.23*ss(.95,1.25,d):.40-.2*ss(1.6,PI,d)},col=(u,v,o=0)=>{const a=.02+u*(2*PI-.04),d=min(a,2*PI-a),top=.27+.235*ss(0,.85,d),y=top+(neck(a)-top)*v;return onBody(a,y,.042+o+.016*v)};
 const chest=(u,v)=>{const a=(u-.5)*1.7*(1-.55*v),y=.52-.3*v;return onBody(a,y,.03+.022*sin(v*PI)*cos(a*1.6))};
 const line=(v,m,w,o)=>mesh(cord(seq(49,(i,t)=>col(t,v,o)),w,false,48,4),m);
 const btn=(a,y)=>{const p=jr(a,y);return mesh(cyl(.026,.03,.02,16).rotateX(PI/2),GO,p[0],p[1],p[2]-.004,.05,-a,0)};
 const back=onBody(PI,.315,.066),BA=anchor(GO,1.0);BA.position.set(...back);BA.rotation.x=-.12;
 const kn=onBody(0,.2,.085),knot=group(mesh(ball(.042,14),GO),...[-1,1].map(s=>blob(GO,s*.035,-.085,.0,.035,.085,.02,-.1,0,s*.35)),...[-1,1].map(s=>blob(GO,s*.07,.012,.004,.06,.038,.026,0,0,s*.3)));knot.position.set(...kn);
 put(body,mesh(sheet(36,8,(u,v)=>jr(u*2*PI,.5-.53*v),true,[0,.2,0]),T),mesh(cord(hem(-.03),.02,true,40,6),K),mesh(cord(hem(.022),.0085,true,40,4),GO),mesh(sheet(48,5,col,false,[0,.3,0]),K),mesh(sheet(14,8,chest,false,[0,.3,0]),tail0),line(1,K,.013,0),line(0,K,.013,0),line(.84,T,.0085,.002),line(.68,T,.0085,.002),BA,knot,
  ...[-1,1].flatMap(s=>[.1,.03].map(y=>btn(s*.32,y))),
  // epaulettes: a brush of fat gold threads on each shoulder
  ...[-1,1].flatMap(s=>[blob(GO,s*.335,.445,-.01,.085,.03,.085,0,0,-s*.35),...seq(8,(i,t)=>{const a=-1.5+3*t;return mesh(cap(.0145,.045,6),GO,s*(.335+.082*cos(a)),.405-.02*cos(a),-.01+.088*sin(a),0,0,s*.3)})]));
 // sleeves, cuffs and wing feathers
 for(const[g,s]of[[armL,-1],[armR,1]])put(g,mesh(new THREE.LatheGeometry([[.004,-.19],[.108,-.19],[.112,-.12],[.114,-.05],[.106,.01],[.075,.055],[.004,.072]].map(p=>new THREE.Vector2(...p)),22),T),mesh(torus(.1,.022,22),K,0,-.195,0,PI/2),mesh(torus(.112,.0085,22),GO,0,-.15,0,PI/2),
  ...[0,1,2].map(i=>blob(i%2?tail0:F,s*(.02+i*.014),-.215-.045*i,.115+.018*(2-i),.036,.105-.01*i,.05,-.75+i*.28,0,s*.12)));
 // webbed feet instead of paws
 for(const g of[legL,legR]){for(const c of[...g.children]){c.geometry.computeBoundingBox();if(c.geometry.boundingBox.min.y<-.34||c.material!==F)g.remove(c)}put(g,...webFoot(OR,OD),mesh(torus(.105,.024,20),OR,0,-.29,0,PI/2))}
 // tail: a perky fan and one curl
 for(const c of[...body.children])if(c.material===r.mats.B)body.remove(c);// the jacket hides the tummy patch
 const tail=new THREE.Group();tail.position.set(0,-.06,.3);body.add(tail);put(tail,blob(F,0,.0,.02,.15,.11,.12),...[-1,0,1].map(k=>blob(k?F:tail0,k*.085,.07+(k?0:.035),.13,.06,.045,.14,-.8,k*.5,0)),mesh(cord([[0,.06,.1],[0,.15,.2],[0,.21,.17],[0,.195,.11],[0,.155,.125]],.022,false,14,7),F));
 r.parts.tail=tail;r.parts.jiggle=[hat];return r}};
