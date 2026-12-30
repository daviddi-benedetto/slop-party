// Dumpling the panda: a round white plush in a team-colour puffer vest one size too small, with a bamboo sprig behind one ear.
import {THREE,C,mesh,ball,rbox,mat,plastic,extrude,cyl,lathe,group,bake} from '../kit.js';import {buildPlush,blob,eyes,fur,onBody} from './plush.js';
const {sin,cos,abs,min,max,sqrt,PI}=Math,WHITE=0xfffaf0,INK=0x25222a,lerp=(a,b,t)=>a+(b-a)*t;
// lighter versions of the kit shapes: this toy has many small parts and a 30k triangle budget
const tube=(p,r,n=24)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q=>new THREE.Vector3(...q))),n,r,4),torus=(R,r,n=18,m=7)=>new THREE.TorusGeometry(R,r,m,n),box=(w,h,d,r)=>rbox(w,h,d,r,1);
const dot=(m,x,y,z,a,b,c,rx=0,ry=0,rz=0,n=12)=>mesh(ball(1,n),m,x,y,z,rx,ry,rz,[a,b,c]);
/** A grid skin f(u,v)->[x,y,z], u and v 0..1, wound to face outward (checked at its middle against the direction away from the body's axis). */
function sheet(nu,nv,f){const P=[],I=[],U=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){P.push(...f(i/nu,j/nv));U.push(i/nu,j/nv)}
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;I.push(a,b,c,b,d,c)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();
 const m=(nv>>1)*(nu+1)+(nu>>1),n=g.attributes.normal,p=g.attributes.position;if(n.getX(m)*p.getX(m)+n.getZ(m)*p.getZ(m)<0){for(let k=0;k<I.length;k+=3)[I[k],I[k+1]]=[I[k+1],I[k]];g.setIndex(I);g.computeVertexNormals()}return g}
// ---- the vest: four fat quilted rows that follow the tummy; the front edges drift apart towards the hem ----
const Y0=-.005,Y1=.475,ROWS=4,open=y=>lerp(.66,.13,sqrt(max(0,min(1,(y-Y0)/(Y1-Y0))))),ang=(u,y)=>lerp(open(y),2*PI-open(y),u);
const puff=(u,v)=>{const r=v*ROWS,k=abs(sin(r*PI)),a=u*2*PI,edge=min(1,min(u,1-u)*26),e=sqrt(1-(1-edge)**2),pk=(1-k)*k*4;return e*(.02+.056*k**.55+.007*pk*sin(a*11+(r|0)*2.1)+.004*k*sin(a*7+(r|0)*1.7))-(1-e)*.012};
const vestAt=(u,v,o=0)=>{const y=lerp(Y0,Y1,v);return onBody(ang(u,y),y,puff(u,v)+o)};
// stand-ins, swapped for the team's own materials, so the sculpted geometry is made once and shared
const T=mat(1),TD=mat(2);let vestParts,headParts;const cap=lathe([[.086,-.1],[.108,-.1],[.12,-.086],[.114,-.071],[.107,-.062],[.121,-.045],[.127,-.005],[.108,.05],[.062,.088],[0,.1]],18);
const freeze=g=>bake(g).children.map(m=>[m.geometry,m.material]);
function sculptVest(){const g=group(),brass=mat(C.gold,{rough:.3,metal:.7}),cream=mat(C.cream,{rough:.85}),ink=mat(INK,{rough:.4});
 g.add(mesh(sheet(58,20,(u,v)=>vestAt(u,v)),T));
 for(let r=1;r<ROWS;r++)g.add(mesh(tube([...Array(41)].map((_,i)=>vestAt(lerp(.02,.98,i/40),r/ROWS,.0045)),.0065,32),TD));      // stitched valleys
 g.add(mesh(tube([...Array(41)].map((_,i)=>vestAt(lerp(.015,.985,i/40),0,.004)),.017,32),TD));                                      // elastic hem
 for(const s of[0,1]){const e=v=>{const p=vestAt(s?.996:.004,v,.012);return p};g.add(mesh(tube([...Array(16)].map((_,i)=>e(i/15)),.0095,10),TD)); // zip tape and chunky brass teeth
  for(let i=0;i<13;i++){const p=e((i+.5)/13);g.add(mesh(new THREE.BoxGeometry(.021,.016,.015),brass,p[0]+(s?1:-1)*.01,p[1],p[2]-.006))}}
 // fat stand-up collar, lumpy like down, closed at the throat by one straining snap
 const col=(u,v)=>{const a=lerp(.2,2*PI-.2,u),w=v*2*PI,e=sqrt(max(0,1-(1-min(1,min(u,1-u)*22))**2)),r=.062*e*(1+.07*sin(a*9)),R=.262+cos(w)*r;return[sin(a)*R,.515+sin(w)*r*1.12,-cos(a)*R*.98]};
 g.add(mesh(sheet(44,8,col),T));
 g.add(mesh(box(.13,.05,.03,.014),TD,0,.462,-.262,-.35),mesh(cyl(.02,.022,.02,12),brass,.034,.458,-.28,PI/2-.35),mesh(cyl(.02,.022,.02,12),brass,-.034,.458,-.28,PI/2-.35));
 // hip pockets with a flap
 for(const s of[-1,1]){const p=onBody(s*1.02,.1,.066);const k=group(mesh(box(.13,.1,.04,.02),T,0,-.012,0),mesh(box(.142,.036,.052,.016),TD,0,.036,0),mesh(cyl(.011,.011,.012,8),brass,0,.034,-.03,PI/2));k.position.set(...p);k.rotation.y=-s*1.02;g.add(k)}
 // the back badge: a happy steamed dumpling, sewn on
 const b=group(mesh(cyl(.122,.126,.026,28),TD,0,0,0,PI/2),mesh(cyl(.112,.114,.03,28),cream,0,0,.004,PI/2)),dough=mat(0xffffff,{rough:.55});
 for(let i=0;i<15;i++){const a=i/15*2*PI;b.add(mesh(new THREE.BoxGeometry(.016,.005,.006),TD,cos(a)*.101,sin(a)*.101,.02,0,0,a+PI/2))}
 b.add(dot(dough,0,-.012,.02,.08,.05,.034,0,0,0,14));for(let i=-3;i<=3;i++)b.add(dot(dough,i*.021,.036-abs(i)*.0085,.026,.0145,.024,.02,0,0,-i*.2,6));
 for(const s of[-1,1])b.add(dot(ink,s*.026,-.012,.053,.0085,.0105,.005,0,0,0,7),dot(mat(C.pink,{rough:.8}),s*.047,-.024,.046,.012,.0075,.005,0,0,0,6));
 b.add(mesh(tube([[-.011,-.02,.054],[0,-.027,.055],[.011,-.02,.054]],.0028,8),ink));
 b.position.set(...onBody(PI,.27,.078));b.rotation.x=-.1;b.scale.setScalar(1.22);g.add(b);return freeze(g)}
/** Everything sewn to the head that never moves on its own. */
function sculptHead(){const F=fur(WHITE),K=fur(INK),g=group(),ink=mat(0x1a1512,{rough:.18,clear:1});
 for(const s of[-1,1])g.add(dot(F,s*.19,.165,-.2,.125,.1,.125,0,0,0,16),                          // dumpling cheeks
  dot(K,s*.158,.272,-.272,.086,.122,.07,.06,-s*.45,s*.6,16),                                      // droopy eye patches
  dot(fur(0xff9d98),s*.228,.168,-.302,.04,.027,.02,0,-s*.62,s*.12,10));                               // blush
 g.add(dot(F,0,.172,-.325,.112,.084,.09,0,0,0,16),dot(ink,0,.222,-.408,.046,.031,.027,0,0,0,12),dot(mat(0xffffff,{glow:.5}),.014,.238,-.429,.011,.006,.004,0,0,0,6));
 g.add(mesh(tube([[0,.195,-.413],[0,.17,-.418],[0,.158,-.417]],.0055,5),ink));for(const s of[-1,1])g.add(mesh(tube([[0,.158,-.417],[s*.026,.139,-.408],[s*.052,.142,-.394],[s*.07,.163,-.378]],.0058,9),ink));
 g.add(dot(F,-.028,.632,-.03,.034,.05,.036,-.3,0,.75,10),dot(F,.018,.645,-.03,.034,.062,.036,-.3,0,-.3,10));      // a soft two-lobed cowlick
 return freeze(g)}
/** Chunky bamboo with two fat leaves; stands up from the origin. */
function bamboo(){const g=group(),stalk=plastic(0x8cc63f),node=plastic(0x5f9a2c),leaf=plastic(0x46b05a),s=new THREE.Shape();s.moveTo(0,0);s.bezierCurveTo(.06,.03,.055,.12,0,.2);s.bezierCurveTo(-.055,.12,-.06,.03,0,0);
 for(let i=0;i<3;i++)g.add(mesh(cyl(.027,.031,.1,10),stalk,0,-.05+i*.1,0),mesh(torus(.03,.01,10,4),node,0,i*.1,0,PI/2));g.add(mesh(cyl(.02,.027,.008,10),mat(C.cream),0,.204,0));
 const L=extrude(s.getPoints(6).map(p=>[p.x,p.y]),.012,.008,1);g.add(mesh(L,leaf,-.018,.085,0,.15,.35,1.3,.95),mesh(L,leaf,.004,.185,0,-.1,-.3,-.3,.9));return bake(g)}
export default {id:'Panda',name:'Dumpling',build({team}){const r=buildPlush({fur:WHITE,belly:0xfff0d2,paw:INK,pad:0xf0a0a0,team}),P=r.parts,{head,body}=P,K=r.mats.P,F=r.mats.F;
 for(const l of[P.armL,P.armR,P.legL,P.legR])l.traverse(o=>{if(o.material===F)o.material=K});                                          // black sleeves and legs
 const cloth=mat(team,{rough:.42,clear:.35}),dark=mat(new THREE.Color(team).multiplyScalar(.52).getHex(),{rough:.6}),put=(to,L)=>{for(const[g,m]of L)to.add(mesh(g,m===T?cloth:m===TD?dark:m))};
 put(body,vestParts??=sculptVest());put(head,headParts??=sculptHead());
 for(const a of[P.armL,P.armR])a.add(mesh(cap,cloth));                                                        // padded cap sleeves swing with the arms
 for(const s of[-1,1]){const e=group(dot(K,s*.02,.085,0,.13,.125,.072,0,0,0,16),dot(fur(0x6a5a62),s*.02,.082,-.046,.078,.074,.04,0,0,0,12));e.position.set(s*.235,.5,.0);e.rotation.z=-s*.5;head.add(e);P[s<0?'earL':'earR']=e}
 const sprig=bamboo();sprig.position.set(-.335,.4,.03);sprig.rotation.set(.12,0,.62);head.add(sprig);
 const tail=group(dot(F,0,0,.05,.09,.086,.082,0,0,0,14));tail.position.set(0,-.055,.255);body.add(tail);P.tail=tail;P.jiggle=[sprig];
 P.eyes=eyes(head,{x:.138,y:.285,z:-.335,r:.046,color:0x7a4320,lid:INK});return r}};
