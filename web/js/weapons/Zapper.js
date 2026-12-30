// Zapper: an electric SMG. Lightning crawls inside a bulging glass tube held between two fat copper coils; it goes wild while you fire.
// Tail lamps are the ammo counter; a reload throws the big knife switch open, swaps the amber battery and slams the switch shut.
import {toCreasedNormals} from '../../vendor/addons/BufferGeometryUtils.js';
const TY=.132,BY=.052,H=Math.PI/2,N=11,CY=0x7df2ff;                                 // tube height, barrel height, points per spark
const cl=x=>Math.min(1,Math.max(0,x)),sm=x=>(x=cl(x),x*x*(3-2*x)),hash=n=>{n=Math.sin(n*127.1)*43758.5;return(n-Math.floor(n))*2-1};
/** Outline with soft corners [[forward,up,r?],…] */
function soft(p,r=.014){const s=[],n=p.length;p.forEach((c,i)=>{const at=t=>{const x=t[0]-c[0],y=t[1]-c[1],l=Math.hypot(x,y),k=Math.min(c[2]??r,l*.48)/l;return[c[0]+x*k,c[1]+y*k]},A=at(p[(i+n-1)%n]),B=at(p[(i+1)%n]);
  for(let j=0;j<5;j++){const t=j/4,u=1-t;s.push([u*u*A[0]+2*u*t*c[0]+t*t*B[0],u*u*A[1]+2*u*t*c[1]+t*t*B[1]])}});return s}
const BOLT=[[.004,.05],[.03,.05],[.012,.012],[.032,.012],[-.02,-.055],[-.004,-.008],[-.026,-.008]];
/** Sparks: every strand lives in one mesh whose points are rewritten each frame. ax = the axis it mostly runs along (0 x, 2 z). */
const STR=[2,2,2,2,0,0,2];
function sparkGeo(T){const g=new T.BufferGeometry(),n=STR.length,ix=[];for(let s=0;s<n;s++)for(let i=0;i<N-1;i++)for(let k=0;k<4;k++){const a=(s*N+i)*4+k,b=(s*N+i)*4+(k+1)%4;ix.push(a,b,a+4,b,b+4,a+4)}
 g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*N*12),3).setUsage(T.DynamicDrawUsage));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(n*N*12).fill(.577),3));g.setIndex(ix);return g}
function spark(P,s,ax,bx,ay,by,az,bz,amp,r,seed){let o=s*N*12;const side=STR[s]===0;
 for(let i=0;i<N;i++){const t=i/(N-1),e=Math.sin(t*Math.PI)**.6,j=amp*e,x=ax+(bx-ax)*t+(side?0:j*(hash(seed+i*1.7)*.5+Math.sin(seed*.13+t*5)*.62)),y=ay+(by-ay)*t+j*(hash(seed+i*2.9+40)*.5+Math.cos(seed*.17+t*4)*.62),z=az+(bz-az)*t+(side?j*hash(seed+i*3.7+9)*.7:0),w=r*(.55+.45*e);
  for(let k=0;k<4;k++){const c=k===0?w:k===2?-w:0,d=k===1?w:k===3?-w:0;P[o++]=x+(side?0:c);P[o++]=y+(side?c:d);P[o++]=z+(side?d:0)}}}
let turn=0;
export default {id:'Zapper',name:'Zapper',desc:'Rapid electric bolts\nhits jump to a nearby enemy',tier:0,cls:'smg',
 auto:true,aim:'sight',recoil:[.55,.1],rpm:820,damage:14.5,head:1.6,mag:40,reload:1.5,equip:.26,spread:1.7,pellets:1,knock:.25,range:55,falloff:[16,55,.5],
 proj:{kind:'bolt',color:CY,speed:140,radius:.055,length:1.1,chain:1,trail:{color:CY,width:.04,life:.09},
  // a fat toy lightning bolt, two crossed so it reads from every side
  build(k){const s=k.extrude([[-.3,.0],[-.06,.062],[-.075,.012],[.12,.05],[.1,.008],[.34,-.012],[.05,-.06],[.066,-.016],[-.13,-.05],[-.11,-.01]],.016,.01,2).rotateY(H),m=k.glow(0xb6f8ff,2.8);return k.bake(k.group(k.mesh(s,m),k.mesh(s,m,0,0,0,0,0,H)))}},
 hip:[.195,-.205,-.36],hipRot:[.075,.23,-.05],adsDist:.4,zoom:.85,kick:.5,
 build(k){const {C,THREE,mesh,cyl,cylZ,ball,lathe,extrude,tube,plastic,metal,mat,glass,glow,group,bake}=k,g=new THREE.Group(),st=new THREE.Group(),rbox=(w,h,d,r,q=r<.0051?1:2)=>k.rbox(w,h,d,r,q),torus=(R,r,n=28)=>new THREE.TorusGeometry(R,r,8,n);
  const teal=plastic(0x0fa093),dark=plastic(C.charcoal),cream=plastic(C.cream),cop=metal(0xe07a3c),amber=plastic(0xffab1f),add=(...m)=>st.add(...m.flat());
  const slab=(p,w,m,b=.01,X=0,r)=>mesh(toCreasedNormals(extrude(soft(p,r),Math.max(.001,w-b*2),b,b>.01?4:2),.7).rotateY(H),m,X),T=(p,n=32)=>lathe(p,n).rotateX(-H);        // T: [radius, forward]
  const screw=(x,y,z,r=.0056)=>[mesh(cyl(r,r*1.15,.005,12),cop,x,y,z,0,0,x<0?H:-H),mesh(rbox(.002,r*1.5,.0018,.0005,1),dark,x+Math.sign(x)*.0024,y,z,.7)];
  // body: a fat teal clamshell over a charcoal keel
  add(slab([[-.056,.014,.02],[-.06,.058,.02],[-.034,.074,.02],[.212,.074,.03],[.232,.046,.03],[.21,.016,.025],[.06,.012],[-.02,.012]],.094,teal,.017),
   slab([[-.058,-.014,.012],[-.064,.02],[.226,.026],[.2,-.016,.02],[.13,-.026,.01],[.06,-.026,.01],[.03,-.016]],.07,dark,.01));
  for(const s of[-1,1]){add(mesh(rbox(.0945,.09,.006,.02),dark,0,.044,s<0?-.034:-.158),slab([[.05,.022,.004],[.05,.03,.004],[.226,.03,.004],[.222,.022,.004]],.004,cream,.0015,s*.0462,.004),
    screw(s*.0465,.066,.05),screw(s*.0465,.018,.05),screw(s*.0465,.018,-.2),screw(s*.036,-.006,.028));
   for(let i=0;i<3;i++)add(mesh(rbox(.005,.04,.0095,.0025),dark,s*.0462,.057,-.176-i*.0165,.3));
   // moulded warning triangle: cream plate, charcoal bolt
   add(slab([[-.031,-.021,.009],[0,.035,.009],[.031,-.021,.009]].map(([x,y,r])=>[x+.096,y+.055,r]),.006,dark,.002,s*.047),slab([[-.0245,-.0165,.007],[0,.027,.007],[.0245,-.0165,.007]].map(([x,y,r])=>[x+.096,y+.055,r]),.006,amber,.002,s*.049),
    mesh(extrude(BOLT.map(([x,y])=>[x*.27,y*.27]),.003,.001,1).rotateY(H),dark,s*.0525,.0525,-.096))}
  // grip, trigger, guard, battery well
  const grip=group(mesh(rbox(.054,.135,.066,.022,3),dark,0,-.066,0),mesh(rbox(.058,.018,.072,.008),cop,0,-.134,0));for(let i=0;i<4;i++)grip.add(mesh(rbox(.0585,.01,.05,.004),teal,0,-.04-i*.021,.004));grip.position.z=.022;grip.rotation.x=.24;add(grip);
  add(mesh(tube([[0,-.012,-.026],[0,-.05,-.03],[0,-.062,-.052],[0,-.05,-.08],[0,-.014,-.086]],.0066,18),dark),mesh(rbox(.013,.036,.012,.005),cop,0,-.028,-.045,.25),mesh(rbox(.068,.036,.074,.014),dark,0,-.024,-.14),mesh(rbox(.074,.01,.08,.004),cop,0,-.038,-.14));
  // cradle and dark trough behind the tube, so the lightning always has something dark to shine against
  add(slab([[-.052,.07],[-.045,.1],[.215,.1],[.222,.07]],.058,dark,.008),mesh(toCreasedNormals(extrude([...Array(13)].map((_,i)=>[i,.055]).concat([...Array(13)].map((_,i)=>[12-i,.0465])).map(([i,q])=>{const a=-2.3+i/12*3.05;return[Math.cos(a)*q,Math.sin(a)*q]}),.13,.002,1),.7),dark,0,TY,-.082));   // an open C that hugs the far side of the glass
  for(const z of[-.034,-.082,-.13])add(mesh(new THREE.TorusGeometry(.0555,.0048,7,20,3.05),z===-.082?cream:cop,0,TY,z,0,0,-2.3))
  // coil bobbins: cream ceramic cheeks, windings are separate so they can swell and heat
  const cheek=(z,r,m=cream)=>mesh(T([[.01,-.006],[r-.004,-.006],[r,-.002],[r,.002],[r-.004,.006],[.01,.006]]),m,0,TY,z);
  add(cheek(.05,.038),cheek(.002,.04),cheek(-.166,.049,dark),mesh(torus(.047,.004),cream,0,TY,-.1655),cheek(-.222,.047),mesh(cylZ(.025,.025,.05,18),dark,0,TY,.026),mesh(cylZ(.03,.03,.06,18),dark,0,TY,-.194));
  add(mesh(T([[0,-.016],[.018,-.015],[.026,-.009],[.028,0],[0,0]]),dark,0,TY,.054),mesh(torus(.0185,.0045),cop,0,TY,.068),mesh(ball(.0105,14),amber,0,TY,.068,0,0,0,[1,1,.6]));       // tail cap
  add(mesh(T([[0,0],[.034,0],[.036,.008],[.026,.018],[0,.022]]),dark,0,TY,-.226),mesh(ball(.014,14),cop,0,TY,-.249));
  for(const [z,d]of[[-.008,-1],[-.156,1]])add(mesh(cylZ(.01,.01,.02,14),cop,0,TY,z),mesh(ball(.0145,14),cop,0,TY,z+d*.014));                                       // electrodes
  // sights: notch on the rear coil, bead on the front one
  add(mesh(rbox(.038,.022,.018,.005),dark,0,TY+.045,.026));for(const s of[-1,1])add(mesh(rbox(.01,.02,.014,.004),dark,s*.014,TY+.062,.026),mesh(ball(.003,8),amber,s*.014,TY+.065,.0328));
  add(mesh(rbox(.012,.028,.016,.005),dark,0,TY+.055,-.194),mesh(ball(.0058,12),amber,0,TY+.0685,-.191));
  // cables looping out of the left side
  for(const p of[[[-.026,TY-.012,.036],[-.054,TY-.014,.042],[-.066,.094,.042],[-.062,.066,.04],[-.044,.056,.036]],[[-.032,TY-.008,-.2],[-.06,TY-.02,-.212],[-.064,.07,-.236],[-.044,.05,-.262],[-.028,.05,-.268]]])add(mesh(tube(p,.0078,18),dark),mesh(ball(.0125,12),cop,...p[0]),mesh(ball(.0125,12),cop,...p[4]));
  // barrel: collar, ceramic insulators, and a fat two-ball fork
  add(mesh(cylZ(.04,.046,.034,28),dark,0,BY,-.25),mesh(torus(.0415,.0055),cop,0,BY,-.266),mesh(cylZ(.022,.022,.07,16),dark,0,BY,-.29));
  for(let i=0;i<2;i++)add(mesh(T([[.016,-.0085],[.034,-.0085],[.0385,-.003],[.0385,.003],[.034,.0085],[.016,.0085]],26),cream,0,BY,-.283-i*.02));
  add(mesh(T([[0,0],[.034,0],[.036,.006],[.03,.018],[.012,.022],[0,.022]]),teal,0,BY,-.313));
  for(const s of[-1,1])add(mesh(tube([[s*.018,BY,-.318],[s*.036,BY,-.334],[s*.042,BY,-.356],[s*.038,BY,-.374]],.0115,12),teal),mesh(torus(.0125,.0042,16),cop,s*.0425,BY,-.352,0,s*.05),mesh(ball(.0185,18),cop,s*.0355,BY,-.386));
  // tail plate that faces you; its five lamps are the ammo
  const tail=new THREE.Group();tail.position.set(0,.045,.082);tail.rotation.x=-.2;tail.add(mesh(rbox(.084,.066,.02,.0095,3),dark),mesh(rbox(.07,.032,.008,.006),cop,0,.005,.008),mesh(rbox(.064,.026,.008,.005),dark,0,.005,.0093));for(const a of[-1,1])tail.add(mesh(rbox(.018,.006,.006,.0025),teal,a*.018,-.021,.0095));add(tail);
  g.add(bake(st));const u=g.userData;
  u.lamps=new THREE.InstancedMesh(rbox(.0092,.018,.006,.004),new THREE.MeshBasicMaterial(),5);const m4=new THREE.Matrix4();u.on=new THREE.Color(0xffa51c).multiplyScalar(1.5);u.off=new THREE.Color(0x3a2410);for(let i=0;i<5;i++){u.lamps.setMatrixAt(i,m4.setPosition((i-2)*.0118,.005,.0138));u.lamps.setColorAt(i,u.on)}
  u.lamps.position.copy(tail.position);u.lamps.rotation.copy(tail.rotation);u.lit=5;g.add(u.lamps);
  // windings
  u.coils=[[.026,.0285,3],[-.194,.034,4]].map(([z,q,n])=>{const m=cop.clone();m.emissive=new THREE.Color(0xff4a08);m.emissiveIntensity=0;const c=group();for(let i=0;i<n;i++)c.add(mesh(torus(q,.0075,26),m,0,0,(i-(n-1)/2)*.0126));const b=bake(c);b.position.set(0,TY,z);b.userData.m=m;g.add(b);return b});
  // glass: a bulging vacuum tube, clear in the middle and bright at the rim; the lightning lights it from inside
  u.glass=new THREE.MeshStandardMaterial({color:0xd8f8ff,roughness:.05,transparent:true,opacity:.07,depthWrite:false});u.glow={value:0};
  u.glass.onBeforeCompile=x=>{x.uniforms.lit=u.glow;x.fragmentShader='uniform float lit;\n'+x.fragmentShader.replace('#include <opaque_fragment>','float rim=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),2.2);outgoingLight+=vec3(.12,.78,1.)*(rim*(.6+lit*1.8)+lit*.45);diffuseColor.a=clamp(diffuseColor.a+rim*(.6+lit*.3)+lit*.2,0.,1.);\n#include <opaque_fragment>')};
  const gl=mesh(T([[.026,.004],[.036,.012],[.0465,.028],[.0525,.052],[.054,.082],[.0525,.112],[.0465,.138],[.037,.154],[.028,.16]],32),u.glass,0,TY,0);gl.castShadow=gl.receiveShadow=false;gl.renderOrder=2;g.add(gl);
  u.arc=new THREE.Mesh(sparkGeo(THREE),mat(0x0a5a78,{emissive:0x2ed2ff,glow:2.1,rough:.4}));u.arc.frustumCulled=false;g.add(u.arc);
  // knife switch: copper blade with a fat amber knob, hinged at the back on the left
  const sw=bake(group(mesh(rbox(.007,.013,.062,.003),cop,0,0,-.028),mesh(cyl(.0105,.0105,.014,16),cop,0,0,0,0,0,H),mesh(cyl(.0085,.011,.024,14),amber,-.014,0,-.052,0,0,H),mesh(ball(.0115,14),amber,-.026,0,-.052)));sw.position.set(-.055,.036,.018);u.sw=sw;g.add(sw);
  // battery
  const bt=group(mesh(rbox(.056,.098,.062,.018,3),amber,0,-.05,0),mesh(rbox(.0585,.03,.0645,.012),dark,0,-.088,0),mesh(rbox(.0585,.007,.0645,.003),dark,0,-.058,0));
  for(const s of[-1,1])bt.add(mesh(extrude(BOLT.map(([x,y])=>[x*.3,y*.3]),.003,.001,1).rotateY(H),dark,s*.0285,-.035,0));u.bt=bake(bt);u.bt.position.set(0,-.03,-.14);u.bt.rotation.x=-.08;g.add(u.bt);
  Object.assign(u,{heat:0,pf:0,n:0,k:[0,0],pow:1,surge:0,was:-1,muzzle:new THREE.Vector3(0,BY,-.395),sight:new THREE.Vector3(0,TY+.0685,.026)});return g},
 anim(g,s,dt){const u=g.userData,f=s.fire||0,R=s.reload??-1,re=R>=0,d=Math.min(dt||0,.05),t=(s.t||0)%600;
  if(f>u.pf+.2){u.n^=1;u.k[u.n]=1;u.heat=Math.min(1,u.heat+.075)}u.pf=f;u.heat=Math.max(0,u.heat-d*.42);u.surge=Math.max(0,u.surge-d*3.2);   // the coils take turns, and holding fire heats them
  if(re&&u.was<.78&&R>=.78)u.surge=1;u.was=re?R:-1;
  const open=re?sm(R/.09)-sm((R-.73)/.05):0,pow=re?(R<.07?1:R<.78?0:1):1,E=Math.max(f,u.surge),hot=Math.max(E,u.heat*.7,(s.spin||0)*.5);
  u.coils.forEach((c,i)=>{u.k[i]*=Math.exp(-15*d);const q=Math.max(u.k[i],u.surge),w=1+.13*q;c.scale.set(w,w,1-.12*q);c.userData.m.emissiveIntensity=u.heat*u.heat*1.1+q*.55});
  // lightning: re-rolled about 22 times a second, faster while firing
   const P=u.arc.geometry.attributes.position.array,h=Math.floor(t*(20+hot*20)),z0=-.03,z1=-.134,am=.024+hot*.014,live=pow*(.85+.15*hash(h));u.glow.value=pow*(.12+.1*hash(h*3.1)*hot+.25*hot+.65*E);
  spark(P,0,0,0,TY,TY,z0,z1,am,(.0056+.003*E)*live,h*1.31);
  spark(P,1,0,0,TY,TY,z0,z1,am*1.35,(.0029+.002*hot)*live,h*2.17+50);
  const a=t*1.7+Math.sin(t*.9)*2,b=-t*1.3+2.4,za=-.08+.03*Math.sin(t*1.1),zb=-.085+.03*Math.cos(t*1.4);                                      // two fingers that stroke the glass
  spark(P,2,0,Math.sin(a)*.05,TY,TY+Math.abs(Math.cos(a))*.05,z0,za,.008,.0026*live,h*3.3+90);spark(P,3,0,Math.sin(b)*.05,TY,TY+Math.abs(Math.cos(b))*.05,z1,zb,.008,.0026*live,h*4.1+130);
  const mz=pow*Math.max(f,(s.spin||0)*.6,u.surge,hash(Math.floor(t*9)*7.7)>.86?.45:0);                                                       // the fork spits now and then even at rest
  spark(P,4,-.024,.024,BY,BY,-.388,-.388,.012+.02*mz,.0042*mz,h*5.3+170);spark(P,5,-.024,.024,BY,BY,-.386,-.386,.03*mz,.0022*mz,h*6.1+210);
  spark(P,6,0,0,TY,BY+.03,-.252,-.33,.012,.0026*pow*Math.max(f,u.surge),h*7.9+250);u.arc.geometry.attributes.position.needsUpdate=true;
  // switch, battery, lamps
  u.sw.rotation.x=1.9*open+.05*f*Math.sin(t*90);const out=re?sm((R-.1)/.16):0,inn=re?sm((R-.42)/.2):0,off=re&&R<.68?out*(1-inn):0;
  u.bt.position.y=-.03-.24*off-.003*f;u.bt.rotation.x=-.08+(inn>0?-.5:.7)*off;u.bt.scale.setScalar(re&&R>.28&&R<.42?.001:1);
  const lit=re?(R<.09?Math.ceil(s.ammo*5):R<.76?0:Math.min(5,1+Math.floor((R-.76)/.045))):Math.ceil((s.ammo??1)*5-.001);
  if(lit!==u.lit){u.lit=lit;for(let i=0;i<5;i++)u.lamps.setColorAt(i,i<lit?u.on:u.off);u.lamps.instanceColor.needsUpdate=true}},
 // "bzap": a dry static snap and a rasping mains-buzz chirp. The two coils take turns, so a held trigger goes zip-zap-zip-zap
 fire(v){const p=(turn^=1)?1:1.19,j=p*(.97+Math.random()*.06);v.noise({type:'highpass',f:6500,f2:3800,t:.016,g:.5}).tone({type:'sawtooth',f:2300*j,f2:330*j,t:.058,g:.24,drive:.5,lp:5200,fm:{f:118*p,d:760}})
   .tone({type:'square',f:640*j,f2:150,t:.05,g:.16,lp:2400,fm:{f:59,d:180}}).noise({f:3300*j,q:5,t:.05,g:.26,delay:.012}).thump(.55,176,.07)},
 // switch thrown open and the hum dies; battery drops, clunks in; switch slams and the hum climbs back
 reloadSound(v){v.noise({f:2500,q:3,t:.03,g:.45,delay:.06}).tone({type:'sawtooth',f:240,f2:42,t:.26,g:.13,lp:1100,delay:.07,fm:{f:50,d:30}}).noise({f:700,f2:300,t:.08,g:.35,delay:.2})
   .noise({f:1500,f2:420,t:.06,g:.5,delay:.9}).thump(.6,130,.1,.9).noise({type:'highpass',f:4800,t:.03,g:.5,delay:1.13}).tone({f:1150,f2:900,t:.07,g:.14,delay:1.13}).thump(.4,190,.07,1.13)
   .tone({type:'sawtooth',f:60,f2:420,t:.3,g:.14,lp:1900,delay:1.15,fm:{f:50,d:45}});for(let i=0;i<5;i++)v.tone({type:'triangle',f:620+i*130,t:.035,g:.12,delay:1.16+i*.067})}};
