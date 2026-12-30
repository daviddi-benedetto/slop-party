// Vortex: a hand-held black hole. A violet manta body cradles a black ball that floats between three claws while two gold rings
// tumble round it. Every shot throws the ball away and a new one swells up; four lamps round the swirling tail window count the shots.
const AY=.102,BF=.222,BR=.076,HR=.066,HF=.086,SQ=.78,BIG=1.2,ARM=[.12,Math.PI-.12,-Math.PI/2];                                     // barrel line above the grip; ball: distance forward, radius; claw hinge: radius, distance forward
const BODY=[[.0001,-.098],[.044,-.098],[.0515,-.093],[.0565,-.08],[.0625,-.05],[.0645,-.018],[.0635,.018],[.0595,.05],[.0535,.078],[.0495,.1],[.0001,.1]];   // [radius, distance forward]
const bodyR=f=>{for(let i=2;i<BODY.length-1;i++)if(f<=BODY[i][1]){const [a,b]=BODY[i-1],[c,d]=BODY[i];return a+(c-a)*(f-b)/(d-b)}return .05};
const cy=f=>.03-.02*(1-ez(f,-.075,.1));                                                   // height of the body's middle, f metres forward: it stays low, so the ball is in plain sight above it
const cl=x=>Math.max(0,Math.min(1,x)),ez=(x,a,b)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
/** A flat ring whose texture runs from the hot inner edge to the violet rim. */
const gas=(k,a,b)=>{const g=new k.THREE.RingGeometry(a,b,56,3),P=g.attributes.position,U=g.attributes.uv;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),l=Math.hypot(x,y),q=(.3+.68*(l-a)/(b-a))/2/l;U.setXY(i,.5+x*q,.5+y*q)}return g};
let voidMat=null,swirlMat=null;
/** The ball: swallows all light, with a thin burning edge. The disc: hot gas in spiral arms, cream inside, amber, then violet. */
function mats(k){const {THREE}=k;if(voidMat)return;
 voidMat=new THREE.MeshStandardMaterial({color:0,roughness:.3});
 voidMat.onBeforeCompile=x=>{x.fragmentShader=x.fragmentShader.replace('#include <opaque_fragment>','float e=1.-abs(dot(normalize(normal),normalize(vViewPosition)));outgoingLight=outgoingLight*.3+vec3(.3,.13,.75)*pow(e,2.6)*.9+vec3(2.6,1.45,.5)*smoothstep(.72,.93,e);\n#include <opaque_fragment>')};
 const map=k.canvasTex(512,512,(c,w)=>{const m=w/2;c.clearRect(0,0,w,w);const bg=c.createRadialGradient(m,m,m*.3,m,m,m);bg.addColorStop(0,'rgba(255,196,96,.9)');bg.addColorStop(.45,'rgba(226,120,60,.62)');bg.addColorStop(.8,'rgba(112,62,190,.5)');bg.addColorStop(1,'rgba(90,50,170,0)');c.fillStyle=bg;c.beginPath();c.arc(m,m,m,0,7);c.fill();
  c.lineCap='round';for(let a=0;a<5;a++)for(let i=0;i<150;i++){const t=i/150,r=m*(.24+.7*t),q=a*1.2566+t*3.6,y=Math.sin(Math.PI*Math.min(1,t*1.15));c.strokeStyle=t<.3?`rgba(255,247,220,${y})`:t<.62?`rgba(255,190,84,${y*.9})`:`rgba(186,140,255,${y*.7})`;c.lineWidth=2+20*y*(a%2?.55:1);c.beginPath();c.arc(m,m,r,q,q+.07);c.stroke()}
  c.fillStyle='#000';c.beginPath();c.arc(m,m,m*.25,0,7);c.fill()});
 swirlMat=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:THREE.DoubleSide,color:new THREE.Color(1.5,1.45,1.5)})}
export default {id:'Vortex',name:'Vortex',desc:'Orb turns into a black hole\ndrags enemies in, then blows',tier:4,cls:'heavy',
 auto:false,aim:'zoom',recoil:[3.2,.4],rpm:55,damage:102,head:1,pellets:1,mag:4,reload:2,equip:.5,spread:.6,knock:1,range:60,move:1,
 proj:{kind:'ball',color:0xa77bff,speed:28,gravity:0,radius:.2,life:2.6,pull:7,explode:4,spin:7,trail:{color:0x8d62f0,width:.2,life:.4},
  // the same black ball the gun was holding, now bigger, with its burning disc and two crossed gold hoops
  build(k){mats(k);const {THREE,mesh,ball,group,glow}=k,d=mesh(gas(k,.2,.4),swirlMat,0,0,0,-1.25,.3,0);d.castShadow=d.receiveShadow=false;
   return group(mesh(ball(.19,28),voidMat),d,mesh(new THREE.TorusGeometry(.235,.014,8,36),k.metal(0xffb92e),0,0,0,.35,.9,0))}},
 hip:[.235,-.262,-.56],hipRot:[.03,.13,.03],adsDist:.8,zoom:.82,kick:2.6,
 build(k){const {THREE,cyl,cylZ,ball,lathe,tube,mesh,group,plastic,metal,mat,glow,bake}=k,g=new THREE.Group(),st=new THREE.Group(),fr=new THREE.Group(),PI=Math.PI,V=THREE.Vector3,add=(...m)=>st.add(...m);mats(k);
  const rbox=(w,h,d,r)=>k.rbox(w,h,d,r,2),torus=(R,r,n=36)=>new THREE.TorusGeometry(R,r,8,n),X=(p,d,b)=>k.extrude(p,d,b,3),spl=p=>new THREE.CatmullRomCurve3(p.map(q=>new V(q[0],q[1],0))).getPoints(17).map(q=>[q.x,q.y]);
  const violet=plastic(0x351d78),pale=plastic(0x8f6be0),ink=mat(0x262433,{rough:.5}),gold=metal(0xffbe3c),hot=glow(0xff9d3a,1.25);
  const Z=(f,...m)=>{const o=group(...m);o.position.set(0,cy(f),-f);st.add(o)};                       // things that sit on the barrel line, f metres forward
  // --- body: one fat curved shell, a gold waistband, a paler nose band, an ink spine with hot vents
  const shape=[];for(let i=0;i<BODY.length-1;i++)for(let q=0;q<3;q++){const [a,b]=BODY[i],[c,e]=BODY[i+1];shape.push([a+(c-a)*q/3,b+(e-b)*q/3])}shape.push(BODY.at(-1));
  const hull=lathe(shape,32).rotateX(-PI/2),hp=hull.attributes.position;for(let i=0;i<hp.count;i++)hp.setY(i,hp.getY(i)+cy(-hp.getZ(i)));hull.computeVertexNormals();add(mesh(hull,violet));
  Z(.052,mesh(torus(.0592,.006,44),gold));Z(-.07,mesh(torus(.0585,.0045,44),ink));
  Z(.074,mesh(cylZ(.0515,.0575,.034,40),ink));
  add(mesh(tube([-.085,-.05,-.012,.03,.06,.088].map(f=>[0,cy(f)+bodyR(f)-.001,-f]),.0125,24),ink),mesh(tube([-.06,-.02,.02,.06,.095].map(f=>[0,cy(f)-bodyR(f)+.002,-f]),.017,24),ink));
  for(let i=0;i<4;i++){const f=-.056+i*.03;add(mesh(rbox(.013,.008,.017,.0035),hot,0,cy(f)+bodyR(f)+.0095,-f,.12+.26*ez(f,-.07,.02)))}
  // --- gills: three slanted slots a side, each with a pale lip
  for(const s of[-1,1])for(let i=0;i<3;i++){const f=.022-i*.027,o=new THREE.Group();o.position.set(0,cy(f),-f);o.rotation.z=s*-.5;const r=bodyR(f);o.add(mesh(rbox(.01,.036,.0125,.004),pale,s*(r-.0005),0,.0045,-.42),mesh(rbox(.0105,.03,.008,.003),ink,s*(r+.0012),0,.003,-.42));st.add(o)}
  // --- manta fins, gold edged, swept back past the tail
  for(const s of[-1,1]){const o=new THREE.Group();o.position.set(0,cy(-.03)-.004,0);o.rotation.z=s>0?-.2:PI+.2;
   const out=[...spl([[.042,.05],[.074,.01],[.096,-.045],[.108,-.105]]),...spl([[.1,-.113],[.082,-.096],[.063,-.082],[.042,-.076]])],inn=out.map(([x,y])=>[.045+(x-.045)*.84,y*.86-.006]);
   o.add(mesh(X(out,.005,.0035),gold,0,0,0,-PI/2),mesh(X(inn,.013,.005),violet,0,0,0,-PI/2));st.add(o)}
  // --- tail: gold bezel round an ink plate; the window and lamps are live
  const face=new THREE.Group();face.position.set(0,cy(-.1)+.002,.1);face.rotation.x=-.32;st.add(face);face.add(mesh(cylZ(.0545,.052,.03,40),ink,0,0,-.014),mesh(lathe([[.0385,-.004],[.041,.006],[.049,.0095],[.0575,.007],[.0605,-.001],[.058,-.01]],36),gold,0,0,0,PI/2),mesh(cylZ(.05,.05,.004,36),ink,0,0,.003));
  // --- cradle: an ink cup with a gold lip that the ball hovers in front of
  const cup=group(mesh(lathe([[.0001,.004],[.03,.007],[.046,.02],[.054,.034],[.0575,.033],[.058,.024],[.054,.006],[.05,-.006]],40),ink,0,0,0,-PI/2),mesh(torus(.056,.0042,40),gold,0,0,-.034));cup.position.set(0,.044,-.074);cup.rotation.x=.4;fr.add(cup);
  for(const s of[-1,1])fr.add(mesh(tube([[s*.036,.03,-.03],[s*.062,.052,-.044],[s*.072,.084,-.062],[s*.064,AY+.007,-HF]],.0135,20),ink),mesh(torus(.0145,.0045,20),gold,s*.0705,.071,-.055,1.15,s*.2,0));
  for(let i=0;i<3;i++){const a=ARM[i],o=new THREE.Group();o.position.set(0,AY,-HF);o.rotation.z=a;o.add(mesh(cyl(.0135,.0135,.04,20),gold,HR-.004,0,0),mesh(cyl(.0075,.0075,.046,14),ink,HR-.004,0,0));fr.add(o)}
  // --- grip, trigger, guard, front handle, hoses
  add(mesh(X([[-.03,.04],[.034,.04],[.031,-.02],[.046,-.09],[.036,-.108],[-.016,-.108],[-.025,-.092],[-.024,-.02]],.03,.011),ink,0,-.036,.012,0,-PI/2));
  for(let i=0;i<4;i++)add(mesh(rbox(.056,.0095,.016,.004),pale,0,-.05-i*.02,.043+i*.0048,.22));
  add(mesh(rbox(.054,.013,.072,.006),gold,0,-.142,.022,.02));
  add(mesh(tube([[0,.0,-.02],[0,-.056,-.027],[0,-.076,-.052],[0,-.052,-.085],[0,.0,-.096],[0,.036,-.098]],.0068),gold),mesh(rbox(.013,.05,.013,.005),pale,0,-.022,-.05,-.25));
  for(const s of[-1,1])add(mesh(tube([-.055,-.015,.03,.088].map(f=>[s*(bodyR(f)*.9+.003),cy(f)-.036,-f]),.0085,20),ink),mesh(torus(.0092,.0032,16),gold,s*.0605,cy(-.01)-.036,.01,-.3),mesh(torus(.0092,.0032,16),gold,s*.0595,cy(.03)-.036,-.03,-.4));
  st.scale.z=SQ;g.add(bake(group(st,fr)));
  // --- claws: three fat hooks on hinges, drawn as instances so they can snap open together
  const W=p=>p.map(([x,y])=>[x*1.24,y*1.1]),hook=W([...spl([[-.004,-.013],[.036,.004],[.062,.05],[.068,.1],[.056,.158],[.026,.212],[-.006,.236]]),...spl([[-.008,.226],[.008,.196],[.028,.15],[.041,.1],[.037,.058],[.02,.03],[-.006,.012]])]),plate=W([...spl([[.034,.0],[.067,.05],[.0735,.1],[.062,.156]]),...spl([[.05,.15],[.058,.1],[.052,.056],[.026,.016]])]);
  const inst=o=>{const b=bake(group(o)).children[0],m=new THREE.InstancedMesh(b.geometry,b.material,3);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);g.add(m);return m},R=(m)=>{m.rotation.x=-PI/2;return m};
  const claws=[inst([R(mesh(X(hook,.021,.006),violet))]),inst([R(mesh(X(plate,.011,.0035),gold)),mesh(k.cone(.0165,.04,16),gold,-.012,0,-.262,-PI/2,0,.5),mesh(ball(.0168,16),gold,-.001,0,-.243),mesh(cyl(.0075,.0075,.039,14),gold,.055,0,-.06),mesh(cyl(.0075,.0075,.039,14),gold,.054,0,-.16)]),
   inst([mesh(rbox(.007,.013,.05,.003),hot,.0515,0,-.11),mesh(rbox(.007,.013,.03,.003),hot,.039,0,-.163,0,-.36)])];
  // --- rings: thick gold hoops with studs, so you can see them turn
  const hoop=[mesh(torus(.0945,.0064,44),gold)];for(let i=0;i<6;i++){const a=i/6*2*PI;hoop.push(mesh(i%3?ball(.0078,12):cyl(.0098,.0098,.014,16),gold,Math.cos(a)*.0945,Math.sin(a)*.0945,0,0,0,a+PI/2))}
  const rings=inst(hoop);rings.count=2;
  const orb=mesh(ball(BR,32),voidMat,0,AY,-BF),disc=mesh(gas(k,BR*1.04,BR*1.5),swirlMat);orb.receiveShadow=false;
  const win=mesh(new THREE.CircleGeometry(.0375,40),swirlMat,0,0,.0062);disc.castShadow=win.castShadow=disc.receiveShadow=win.receiveShadow=false;const live=group(win);live.position.set(0,face.position.y+.0008,face.position.z*SQ+.0012);live.rotation.copy(face.rotation);g.add(orb,disc,live);
  // --- four lamps on the bezel: one per shot
  const lamps=new THREE.InstancedMesh(new THREE.SphereGeometry(.0072,14,10),new THREE.MeshBasicMaterial(),4),o=new THREE.Object3D();lamps.frustumCulled=false;
  for(let i=0;i<4;i++){const a=PI/4+i*PI/2;o.position.set(Math.sin(a)*.0495,Math.cos(a)*.0495,.0105);o.scale.set(1,1,.7);o.updateMatrix();lamps.setMatrixAt(i,o.matrix);lamps.setColorAt(i,new THREE.Color(0,0,0))}live.add(lamps);
  Object.assign(g.userData,{muzzle:new V(0,AY*BIG,-.36*BIG),sight:new V(0,(AY+.128)*BIG,-BF*BIG),claws,rings,orb,disc,win,lamps,o:new THREE.Object3D(),q:new THREE.Object3D(),on:new THREE.Color(1.9,.95,.2),off:new THREE.Color(.09,.06,.08),last:0,grow:1,gv:0,turn:0,open:0,ov:0,lit:-1});const big=group([...g.children]);big.scale.setScalar(BIG);g.add(big);this?.anim?.(g,{t:0,fire:0,spin:0,reload:-1,ammo:1},0);return g},
 anim(g,s,dt){const u=g.userData,o=u.o,F=s.fire,R=s.reload,on=R>=0,d=Math.min(dt||0,.033);
  if(F>u.last+.25){u.grow=0;u.gv=0;u.ov+=7}u.last=F;                                                 // a new shot: the ball is gone, the claws are thrown open
  u.gv+=((1-u.grow)*95-u.gv*11)*d;u.grow=Math.max(0,u.grow+u.gv*d);                                   // the next ball swells up and overshoots a little
  const want=on?.55*ez(R,.02,.16)*(1-ez(R,.86,.93)):0;u.ov+=((want-u.open)*330-u.ov*17)*d;u.open=Math.max(-.07,u.open+u.ov*d);
  const open=Math.max(u.open,want*.98)+.2*F+.012*Math.sin(s.t*2.4);
  u.turn+=d*(1.5+s.spin*3+F*22+(on?16*ez(R,.25,.7)*(1-ez(R,.85,1)):0));
  for(let i=0;i<3;i++){const a=ARM[i];o.position.set(Math.cos(a)*HR,AY+Math.sin(a)*HR,-HF);o.rotation.set(0,0,a);o.updateMatrix();u.q.rotation.set(0,-open,0);u.q.updateMatrix();o.matrix.multiply(u.q.matrix);for(const c of u.claws)c.setMatrixAt(i,o.matrix)}
  for(const c of u.claws)c.instanceMatrix.needsUpdate=true;
  const amt=on?Math.max(s.ammo*(1-ez(R,.02,.2)),ez(R,.3,.88)):s.ammo,size=(amt<=.01?0:.62+.38*amt)*(on?ez(R,.3,.88)*(1+.1*Math.sin(R*60)*(1-R))||.001:u.grow),bob=.003*Math.sin(s.t*2.1);
  u.orb.position.y=AY+bob;u.orb.scale.setScalar(Math.max(.001,size));u.disc.position.set(0,AY+bob,-BF);u.disc.rotation.set(-1.02+.1*Math.sin(s.t*1.3),.2,u.turn*1.7);u.disc.scale.setScalar(Math.max(.001,size*(1+.9*F)));
  for(let i=0;i<2;i++){const q=i?1.17:1,t=u.turn*(i?-.8:1);o.position.set(0,AY+bob*.5,-BF+.02*F);o.rotation.set(i?.9+t:1.15+t*.6,i?.5:-.35+t,0);o.scale.setScalar(q*(1+.1*F));o.updateMatrix();u.rings.setMatrixAt(i,o.matrix)}o.scale.setScalar(1);u.rings.instanceMatrix.needsUpdate=true;
  u.win.rotation.z=-u.turn*1.3;u.win.scale.setScalar(1-.18*F);
  const n=Math.round(amt*4);if(n!==u.lit){u.lit=n;for(let i=0;i<4;i++)u.lamps.setColorAt(i,i<n?u.on:u.off);u.lamps.instanceColor.needsUpdate=true}},
 // "k-VWOOMP": claws clack open, the floor drops out two octaves, air is sucked after the ball, the gold rings keep humming
 fire(v){const j=.97+Math.random()*.06;
  v.noise({type:'highpass',f:3000,t:.022,g:.45}).noise({f:640,f2:120,q:.7,t:.2,g:.6}).thump(1,150,.3)
   .tone({type:'sine',f:235*j,f2:36,t:.52,g:.6,fm:{f:13,d:16}}).tone({type:'sawtooth',f:176*j,f2:41,t:.4,g:.24,lp:620,drive:.5,fm:{f:27,d:20}})
   .noise({f:260,f2:2100,q:2.2,t:.34,g:.3,delay:.05,a:.24}).tone({type:'triangle',f:92,f2:330,t:.3,g:.16,delay:.06,a:.2});
  for(const [f,a]of[[587,.09],[883,.06],[1390,.035]])v.tone({f:f*j,f2:f*j*.985,t:.6,g:a,delay:.02,fm:{f:6,d:5}})
  v.noise({f:1700,q:4,t:.03,g:.25,delay:.3})},
 // claws unlock, a long inward breath climbs while the new ball gathers, then three clacks and a deep "mm"
 reloadSound(v){v.noise({f:1500,q:3,t:.04,g:.4,delay:.06}).thump(.3,170,.08,.06).noise({f:180,f2:1900,q:2.5,t:1.15,g:.34,delay:.5,a:1.0}).tone({type:'triangle',f:55,f2:220,t:1.2,g:.24,delay:.48,a:1.05,fm:{f:9,d:7}});
  for(let i=0;i<3;i++)v.noise({f:1900+i*350,q:4,t:.03,g:.38,delay:1.74+i*.035});v.thump(.75,105,.26,1.76).tone({f:587,t:.4,g:.07,delay:1.78})}};
