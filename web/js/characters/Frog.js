// Gus the frog: smooth soft vinyl among the plush toys, in a bell-shaped team-colour raincoat and a long-tailed rain hat.
// His eyes pop up in front of the hat brim, and a water lily bobs on the hat band. Everything is sculpted from painted grids.
import {THREE,C,mesh,ball,mat,bake,group} from '../kit.js';import {buildPlush,eyes,onBody} from './plush.js';
const {sin,cos,abs,min,max,exp,PI,hypot}=Math,bell=(d,w)=>exp(-d*d/w/w),step=(a,b,x)=>{x=max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x)},lerp=(a,b,t)=>a+(b-a)*t;
const col=h=>new THREE.Color(h),mix=(a,b,t)=>a.clone().lerp(b,max(0,min(1,t)));
const SKIN=col(0x86c440),LIGHT=col(0xb4dc5a),DEEP=col(0x4f9430),SPOT=col(0x5fa636),CREAM=col(0xfbf0c4),BLUSH=col(0xff8f7a),DARK=col(0x2c2a1c),PADC=col(0xf2b26a),BRASS=0xffc53a;
// soft vinyl and wet rubber; both take their colour from the vertices so one mesh can carry the whole paint job
const paintMat=(rough,clear)=>new THREE.MeshPhysicalMaterial({color:0xffffff,vertexColors:true,roughness:rough,clearcoat:clear,clearcoatRoughness:.3});
const VINYL=paintMat(.46,.35),RUBBER=paintMat(.34,.7),PLAIN=mat(0x86c440,{rough:.46,clear:.35}),THREAD=mat(0x2c2a1c,{rough:.6});
/** Colour every vertex: c = a colour or (x,y,z)->colour. */
function paint(g,c){const p=g.attributes.position,a=new Float32Array(p.count*3);for(let i=0;i<p.count;i++)(c.isColor?c:c(p.getX(i),p.getY(i),p.getZ(i))).toArray(a,i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));return g}
/** Skin wrapped round Y: f(a,t)->[x,y,z], a = angle from the front, t = 0..1 down the shape. paintFn(a,t,p)->colour. Turns itself right side out. */
function wrap(nu,nv,f,paintFn){const P=[],K=[],I=[],id=(i,j)=>j*nu+i%nu;let vol=0;
 for(let j=0;j<=nv;j++)for(let i=0;i<nu;i++){const a=i/nu*2*PI-PI,p=f(a,j/nv);P.push(...p);paintFn(a,j/nv,p).toArray(K,K.length)}
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++)I.push(id(i,j),id(i+1,j),id(i,j+1),id(i+1,j),id(i+1,j+1),id(i,j+1));
 for(let k=0;k<I.length;k+=3){const[a,b,c]=[I[k]*3,I[k+1]*3,I[k+2]*3];vol+=P[a]*(P[b+1]*P[c+2]-P[b+2]*P[c+1])+P[a+1]*(P[b+2]*P[c]-P[b]*P[c+2])+P[a+2]*(P[b]*P[c+1]-P[b+1]*P[c])}
 if(vol<0)for(let k=0;k<I.length;k+=3)[I[k],I[k+1]]=[I[k+1],I[k]];
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(K,3));g.setIndex(I);g.computeVertexNormals();
 const n=g.attributes.normal;for(const j of[0,nv]){const q=j*nu*3;if(hypot(P[q]-P[q+3],P[q+1]-P[q+4],P[q+2]-P[q+5])<1e-5){let x=0,y=0,z=0;for(let i=0;i<nu;i++){x+=n.getX(id(i,j));y+=n.getY(id(i,j));z+=n.getZ(id(i,j))}const l=hypot(x,y,z)||1;for(let i=0;i<nu;i++)n.setXYZ(id(i,j),x/l,y/l,z/l)}}return g}
/** Piecewise-smooth lookup through [[t,…values],…]. */
const track=pts=>{const n=pts[0].length-1;return t=>{let i=1;while(i<pts.length-1&&t>pts[i][0])i++;const a=pts[i-1],b=pts[i],k=(t-a[0])/(b[0]-a[0]);return[...Array(n)].map((_,j)=>lerp(a[j+1],b[j+1],k))}};
const vb=(c,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,n=14)=>mesh(paint(ball(1,n),c),VINYL,x,y,z,rx,ry,rz,[sx,sy,sz]);
const hoop=(r,n=32,k=8)=>new THREE.TorusGeometry(1,r,k,n),slab=(s,d,b)=>new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:2,curveSegments:5}).translate(0,0,-d/2);
const line=(pts,r,n=28)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),n,r,6);

// ---- head: a wide soft bean, split by a mouth that runs almost ear to ear ---------------------------------------------
const mouthAt=a=>-.2+.5*step(.1,1.5,abs(a))**1.4;// latitude of the lip line: a big easy smile
function headP(a,f,o=0){const c=cos(f),s=sin(f),front=max(0,cos(a)),jaw=bell(f+.18,.55)*front*front;return[(.435+o)*c*sin(a)*(1+.05*bell(f+.1,.5)),.235+(s>0?.285+o:.27+o)*s,-(.355+o+.055*jaw)*c*cos(a)]}
const LID=.8;// how far the lids are pushed up: relaxed, not asleep
function head(){const g=wrap(46,22,(a,t)=>{const m=mouthAt(a),f=t<.5?lerp(PI/2,m,(t*2)**.85):lerp(m,-PI/2,(t*2-1)**1.15),lip=1-step(1.25,1.6,abs(a));return headP(a,f,lip*(.011*bell(f-m-.13,.12)*(t<.5)-.016*bell(f-m,.035)-.008*(t>.5)*bell(f-m+.05,.12)))},
  (a,t,[x,y,z])=>{const m=mouthAt(a),front=1-step(1.3,1.95,abs(a)),top=mix(SKIN,LIGHT,.5*step(.2,.5,y)*front);if(t>.5){const e=step(.5,.53,t);return mix(top,CREAM,front*e)}
   const cheek=bell(hypot((abs(a)-.92)*.4,(y-.325)*1.15),.07),spot=max(...[[1.75,.33,.05],[2.05,.2,.065],[1.6,.21,.035],[2.6,.3,.06],[2.75,.13,.045]].map(([u,v,r])=>1-step(r*.8,r*1.1,hypot((abs(a)-u)*.4,y-v))));return mix(mix(top,SPOT,spot*.8),BLUSH,.85*cheek)});
 const lip=[];for(let a=-1.36;a<=1.361;a+=.136)lip.push(headP(a,mouthAt(a),-.012));
 const out=[mesh(g,VINYL),mesh(line(lip,.0085,26),THREAD)];
 for(const s of[-1,1]){const e=headP(s*1.37,mouthAt(1.37)+.01,-.004),n=headP(s*.15,.24,.001);out.push(mesh(ball(.014,8),THREAD,...e),vb(DARK,...n,.013,.009,.01,0,0,s*.5),vb(LIGHT,n[0],n[1]-.004,n[2]+.012,.034,.026,.02));
  // eye knob: a fat dome with a heavy, relaxed upper lid
  out.push(vb((x,y,z)=>mix(SKIN,LIGHT,step(-.2,.9,y)),s*.205,.5,-.105,.15,.155,.145),vb(SKIN,s*.2,.42,-.09,.17,.12,.15));
  const lid=new THREE.SphereGeometry(1,20,7,0,2*PI,0,PI*.5);out.push(mesh(paint(lid,(x,y)=>mix(LIGHT,SKIN,1-y)),VINYL,s*.205,.52,-.163,LID,-s*.42,s*-.16,[.152,.152,.15]),mesh(paint(new THREE.TorusGeometry(1,.075,6,24).rotateX(PI/2),SKIN),VINYL,s*.205,.52,-.163,LID,-s*.42,s*-.16,[.147,.17,.145]))}
 return out}

// ---- hat: six-panel rain hat, brim pushed up by the eyes in front and long down the back ------------------------------
function hat(TEAM,SHADE,TRIM){const g=new THREE.Group();g.position.set(0,.445,.115);g.rotation.x=.2;
 const brim=a=>{const b=(1-cos(a))/2;return .03+.09*step(.1,.5,b)+.13*step(.45,1,b)},R=(a,r)=>[sin(a)*r*1.06,-cos(a)*r],back=a=>step(.35,1,(1-cos(a))/2);
 const seam=a=>{const k=((a/PI*3+6.5)%1)-.5;return bell(k,.045)},crown=track([[0,0,.262],[.12,.06,.258],[.25,.125,.238],[.4,.188,.19],[.55,.226,.115],[.68,.245,.04],[.74,.25,.005]]);
 const N=14,f=(a,t)=>{const top=t<.5,k=top?t*2:(1-t)*2,un=top?0:-.016;// down the outside, round the rim, back up the inside
  if(k<=.74){const[r,y]=crown(k),[x,z]=R(a,r+(top?-.006*seam(a)*step(0,.15,k):-.012));return[x,y+un,z]}
  const u=(k-.74)/.26,w=brim(a),[x,z]=R(a,.25+w*u),up=(1-back(a))*.05*u*u;return[x,.005-(.02+.13*back(a))*u**1.3*(w/.25+.35)+up+un*(1-u*.7)+.006*sin(a*5)*u*back(a),z]};
 g.add(mesh(wrap(40,N*2,f,(a,t)=>{const k=t<.5?t*2:(1-t)*2;if(t>.5)return SHADE;return mix(k>.965?TRIM:TEAM,SHADE,.55*seam(a)*(k<.72)+.4*bell(k-.75,.03))}),RUBBER));
 // cream band with a brass button on top
 g.add(mesh(paint(hoop(.03,36),TRIM),RUBBER,0,.045,0,PI/2,0,0,[.263,.25,1.15]),mesh(ball(1,14),mat(BRASS,{rough:.3,metal:.7}),0,.262,0,0,0,0,[.034,.02,.034]));
 // stitched rings on the brim's long tail
 for(const u of[.45,.78]){const pts=[];for(let a=1.1;a<=2*PI-1.1;a+=.16){const p=f(a,(.74+.26*u)/2);pts.push([p[0],p[1]+.001,p[2]])}g.add(mesh(paint(line(pts,.0045,18),SHADE),RUBBER))}
 return g}
/** A fat pink water lily on a leaf. */
function lily(){const g=new THREE.Group(),pet=(n,r,l,tilt,c)=>{for(let i=0;i<n;i++){const p=vb((x,y,z)=>mix(c,col(0xfff4f0),step(.1,1,y)),0,l*.75,0,l*.42,l,l*.2,0,0,0,6);const h=group(p);h.rotation.set(tilt,0,0);const w=group(h);w.rotation.y=i/n*2*PI+tilt;w.position.y=r;g.add(w)}};
 pet(7,0,.05,1.12,col(0xff8fb8));pet(5,.006,.044,.55,col(0xffa9c8));g.add(vb(col(0xffc53a),0,.028,0,.026,.024,.026));
 const leaf=new THREE.Shape();leaf.moveTo(0,0);leaf.absarc(0,0,.1,.3,2*PI-.3,false);leaf.closePath();g.add(mesh(paint(slab(leaf,.008,.006).rotateX(-PI/2),DEEP),VINYL,.02,-.012,.01,0,.6,0));return bake(g)}

// ---- raincoat ------------------------------------------------------------------------------------------------------
/** The coat's outside: follows the tummy down to the waist, then swings out like a bell with soft folds. */
function coatP(a,y,o=0){const low=max(0,.12-y),p=onBody(a,max(y,.12),.03+o),k=1+low*.95/.33*.33/.36,r=hypot(p[0],p[2]),q=(r*(1+low*1.15)+.014*cos(a*8+.5)*step(0,.26,low))/r;return[p[0]*q,y,p[2]*q+.012*step(0,.3,low)]}
function coat(TEAM,SHADE,TRIM){const out=[],HEM=-.15,brass=mat(BRASS,{rough:.3,metal:.7});
 out.push(mesh(wrap(48,18,(a,t)=>{if(t<=.72)return coatP(a,lerp(.5,HEM,t/.72));const k=(t-.72)/.28;return coatP(a,lerp(HEM-.004,.06,k**1.5),-.006-.02*step(0,.2,k))},(a,t,[x,y])=>{if(t>.73)return SHADE;const low=step(.05,HEM,y);return mix(TEAM,SHADE,.4*low*(.5-.5*cos(a*8+.5))+.35*bell(y-.29,.03)*step(.2,.5,abs(a)))}),RUBBER));
 out.push(mesh(wrap(48,3,(a,t)=>coatP(a,HEM+.064-.05*t,t===0||t===1?-.004:.007),()=>TRIM),RUBBER));
 // storm cape over the shoulders, scalloped at the edge
 out.push(mesh(wrap(48,10,(a,t)=>{const edge=.285+.022*cos(a*6),k=t<.71?min(1,t/.7):(1-t)/.3,y=lerp(.5,edge,k),o=t<.71?.016+.034*k:.012+.02*k;return coatP(a,y,o)},(a,t)=>t>.9?SHADE:TEAM),RUBBER));
 const pipe=[];for(let i=0;i<=40;i++){const a=i/40*2*PI;pipe.push(coatP(a,.285+.022*cos(a*6),.05))}out.push(mesh(paint(line(pipe,.01,44),TRIM),RUBBER));
 // front placket with three chunky toggles, two flap pockets
 const strip=(a0,a1,y0,y1,o,h,c,nu=8,nv=18)=>{const g=new THREE.PlaneGeometry(1,1,nu,nv),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i),v=p.getY(i),e=min(1,min(.5-abs(u),.5-abs(v))*9),q=coatP(lerp(a0,a1,u+.5),lerp(y0,y1,v+.5),o+h*Math.sqrt(max(0,e*(2-e)))-.004*(e===0));p.setXYZ(i,...q)}const I=g.index.array;g.computeVertexNormals();const n=g.attributes.normal,m=((nv>>1)*(nu+1)+(nu>>1)),d=p.getX(m)*n.getX(m)+p.getZ(m)*n.getZ(m);if(d<0){for(let k=0;k<I.length;k+=3)[I[k],I[k+1]]=[I[k+1],I[k]];g.computeVertexNormals()}return mesh(paint(g,c),RUBBER)};
 out.push(strip(-.17,.17,HEM+.004,.33,.002,.016,TEAM,6,14));
 for(const y of[.21,.085,-.04]){const p=coatP(0,y,.026);out.push(mesh(paint(new THREE.CapsuleGeometry(.022,.05,4,8),CREAM),RUBBER,p[0],p[1],p[2],0,0,PI/2+.12),mesh(new THREE.TorusGeometry(.012,.006,5,10),brass,0,p[1],p[2]-.021))}
 for(const s of[-1,1]){out.push(strip(s*.62-.27,s*.62+.27,-.07,.09,.001,.014,TEAM,9,6),strip(s*.62-.3,s*.62+.3,.055,.115,.012,.016,TRIM,9,5));const p=coatP(s*.62,.08,.03);out.push(mesh(ball(.015,8),brass,...p))}
 // the back: half belt with two brass buttons over a deep pleat
 out.push(strip(PI-.62,PI+.62,.1,.17,.004,.018,TRIM,14,5),strip(PI-.1,PI+.1,HEM+.004,.1,.0,.018,TEAM,5,8));for(const s of[-1,1]){const p=coatP(PI+s*.45,.135,.024);out.push(mesh(ball(1,12),brass,p[0],p[1],p[2],0,0,0,[.026,.026,.014]))}
 // rolled collar
 out.push(mesh(paint(new THREE.TorusGeometry(.235,.052,9,32),TEAM),RUBBER,0,.5,-.01,PI/2,0,0,[1.05,1,1.1]));return out}
function sleeve(s,TEAM,SHADE,TRIM){const pr=track([[0,0,.075],[.08,.06,.066],[.17,.102,.03],[.27,.116,-.025],[.45,.12,-.1],[.62,.13,-.17],[.7,.137,-.2],[.75,.146,-.206],[.81,.146,-.232],[.85,.132,-.236],[.9,.11,-.22],[1,.09,-.12]]);
 return mesh(wrap(16,16,(a,t)=>{const[r,y]=pr(t),q=r+.005*sin(y*70+a*2)*bell(y+.1,.07);return[sin(a)*q,y,-cos(a)*q]},(a,t)=>t>.86?SHADE:t>.71?TRIM:mix(TEAM,SHADE,.35*bell(t-.7,.03))),RUBBER)}
/** Three fat fingers and a thumb, each ending in a round sticky pad. */
function hand(s){const o=[vb((x,y,z)=>mix(SKIN,DEEP,.35*step(.2,.9,y)),0,-.268,-.012,.096,.088,.1),mesh(paint(new THREE.CylinderGeometry(.066,.076,.1,12,1,true),SKIN),VINYL,0,-.215,0)];
 const fin=(x,z,rx,rz,l)=>{const f=group(mesh(paint(new THREE.CapsuleGeometry(.034,l,3,8),SKIN),VINYL,0,-l/2,0),vb((X,Y)=>mix(LIGHT,SKIN,Y*.5+.5),0,-l-.026,0,.047,.043,.047,0,0,0,10));f.position.set(x,-.29,z);f.rotation.set(rx,0,rz);o.push(f)};
 fin(-.058,-.02,.14,-.42,.062);fin(0,-.05,.32,0,.072);fin(.058,-.02,.14,.42,.062);fin(-s*.065,-.055,.95,-s*.55,.035);return o}
/** Leg and a big webbed flipper with ball toes: soft orange pads underneath show when he runs. */
function leg(s){const spots=[[.1,-.1,.6],[.12,-.2,2.2],[.1,-.16,-1.6],[.1,-.08,3]],pr=track([[0,0,.04],[.15,.1,.02],[.35,.138,-.07],[.55,.128,-.16],[.75,.1,-.24],[.9,.092,-.31],[1,.07,-.36]]);
 const o=[mesh(wrap(16,10,(a,t)=>{const[r,y]=pr(t);return[sin(a)*r,y,-cos(a)*r]},(a,t,[x,y,z])=>mix(mix(SKIN,DEEP,.55*step(-.12,.02,y)),SPOT,.85*max(...spots.map(([r,h,u])=>1-step(.026,.036,hypot(abs(Math.atan2(sin(a-u),cos(a-u)))*.12,y-h)))))),VINYL)];
 const f=new THREE.Group();f.position.set(0,-.42,0);f.rotation.y=-s*.2;const sh=new THREE.Shape();sh.moveTo(-.06,-.1);sh.bezierCurveTo(-.09,0,-.13,.1,-.155,.2);sh.quadraticCurveTo(-.07,.17,0,.265);sh.quadraticCurveTo(.07,.17,.155,.2);sh.bezierCurveTo(.13,.1,.09,0,.06,-.1);sh.quadraticCurveTo(0,-.16,-.06,-.1);
 f.add(mesh(paint(slab(sh,.034,.02).rotateX(-PI/2),(x,y,z)=>y<-.026?PADC:mix(SKIN,LIGHT,.8*step(-.06,-.2,z))),VINYL,0,.038,0));
 for(const[x,z]of[[-.145,-.19],[0,-.255],[.145,-.19]]){f.add(mesh(paint(line([[x*.2,.095,0],[x*.6,.078,z*.55],[x,.056,z]],.044,6),SKIN),VINYL),vb((X,Y)=>Y<-.55?PADC:mix(SKIN,LIGHT,.5*step(0,1,Y)),x*1.02,.057,z*1.02,.066,.057,.07,0,0,0,11))}
 f.add(vb(SKIN,0,.075,.03,.115,.09,.13),vb(PADC,0,.014,-.05,.062,.014,.07));o.push(f);return o}

export default {id:'Frog',name:'Gus',build({team}){const r=buildPlush({fur:0x86c440,team}),{body,head:H,armL,armR,legL,legR}=r.parts,TEAM=col(team),SHADE=mix(TEAM,col(0x1c1830),.42),TRIM=CREAM;
 // keep the shared rig, throw out the fur: Gus is vinyl
 for(const p of[H,armL,armR,legL,legR])for(const m of[...p.children])if(m.isMesh)m.removeFromParent();for(const m of[...body.children])if(m.isMesh)m.removeFromParent();
 const put=(p,...k)=>p.add(...bake(group(...k)).children.slice());
 put(body,coat(TEAM,SHADE,TRIM),vb(SKIN,0,.02,0,.27,.17,.24));put(H,head(),hat(TEAM,SHADE,TRIM));
 for(const[g,s]of[[armL,-1],[armR,1]])put(g,sleeve(s,TEAM,SHADE,TRIM),hand(s));for(const[g,s]of[[legL,-1],[legR,1]])put(g,leg(s));
 const l=lily();l.position.set(.265,.53,.1);l.rotation.set(-.15,.4,-1.05);H.add(l);r.parts.jiggle=[l];
 H.userData={fur:PLAIN};const E=r.parts.eyes=eyes(H,{x:.203,y:.512,z:-.182,r:.08,color:0x7a4a12,white:true});E.ko.position.z-=.07;E.lids.position.z-=.024;return r}};
