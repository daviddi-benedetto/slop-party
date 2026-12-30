// Sticky: a goo launcher. A fat drum of six glass jars of glowing goo hangs under a wide brass mouth; each shot a plunger squeezes the top jar empty
// and the drum clunks the next one into line, so the jars are the ammo counter. A pressure dial looks back at the player.
const AX=.098,RR=.068,JR=.0315,BY=AX+RR,JF=-.207,JL=.15,OLIVE=0x66752f,GOO=0x62d21c;      // drum axis height, jar ring and jar radius, barrel axis; jar front z and length
const c01=x=>Math.max(0,Math.min(1,x)),seg=(t,a,b)=>c01((t-a)/(b-a)),back=t=>1+2.4*(t-1)**3+1.4*(t-1)**2;
const prof=(k,p,n=32)=>k.lathe(p,n).rotateX(-Math.PI/2);                                   // lathe from [[radius, distance forward],…] along the barrel
let gooMat=null,glassMat=null,dialMat=null;
/** Goo: deep green at the bottom of every bubble, bright skins, a slow inner light. Shared by the jars, the mouth, the drips and the shot. */
function goo(k){if(gooMat)return gooMat;let s=11;const rnd=()=>(s=s*16807%2147483647)/2147483647;
 const map=k.canvasTex(256,256,(g,w,h)=>{g.fillStyle='#37a80c';g.fillRect(0,0,w,h);const dot=(x,y,r,f)=>{for(const a of[-w,0,w])for(const b of[-h,0,h])f(x+a,y+b,r)};
  for(let i=0;i<16;i++)dot(rnd()*w,rnd()*h,30+rnd()*40,(x,y,r)=>{const q=g.createRadialGradient(x,y,0,x,y,r),c=i%2?'14,92,8':'110,214,20';q.addColorStop(0,`rgba(${c},.55)`);q.addColorStop(1,`rgba(${c},0)`);g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2)});
  for(let i=0;i<26;i++)dot(rnd()*w,rnd()*h,4+rnd()*rnd()*17,(x,y,r)=>{g.fillStyle='rgba(150,240,50,.8)';g.beginPath();g.arc(x,y,r,0,7);g.fill();g.fillStyle='rgba(46,150,12,.85)';g.beginPath();g.arc(x+r*.14,y+r*.16,r*.74,0,7);g.fill();g.fillStyle='rgba(226,255,170,.9)';g.beginPath();g.arc(x-r*.34,y-r*.36,r*.2,0,7);g.fill()})},{repeat:[1,1]});
 return gooMat=new k.THREE.MeshPhysicalMaterial({map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.8,roughness:.3,clearcoat:.6,clearcoatRoughness:.12})}
export default {id:'Sticky',name:'Sticky',desc:'Goo bombs cling to anything\nthen go off a moment later',tier:2,cls:'heavy',
 auto:false,shells:true,aim:'zoom',recoil:[2.6,.4],rpm:80,damage:128,head:1,mag:5,reload:2,equip:.4,spread:.8,pellets:1,knock:2.2,range:90,move:.96,
 proj:{kind:'ball',color:0x7be82a,speed:54,gravity:10,radius:.13,life:5,sticky:.65,explode:3.4,spin:7,trail:{color:0x8df03a,width:.13,life:.28},
  // a lumpy fistful of goo with a brass detonator button sunk in it
  build(k){const geo=k.ball(.13,26),p=geo.attributes.position,v=new k.THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();const n=Math.sin(v.x*3.3+1)+Math.sin(v.y*3.9+2.2)+Math.sin(v.z*3.6+.5);v.multiplyScalar(.12*(1+.085*n));p.setXYZ(i,v.x,v.y,v.z)}geo.computeVertexNormals();
   const g=new k.THREE.Group(),m=goo(k),brass=k.metal(k.C.gold),coal=k.plastic(k.C.charcoal);g.add(k.mesh(geo,m),k.mesh(k.ball(.05,16),m,.085,.06,.02),k.mesh(k.ball(.042,14),m,-.085,-.045,-.045),k.mesh(k.ball(.045,14),m,-.025,.09,-.045));
   g.add(k.mesh(prof(k,[[.05,.095],[.056,.108],[.053,.124],[.04,.132],[0,.132]],24),coal),k.mesh(prof(k,[[.03,.12],[.031,.14],[.024,.15],[0,.153]],20),brass));return k.bake(g)}},
 hip:[.225,-.268,-.375],hipRot:[.02,.1,0],adsDist:.54,zoom:.82,kick:2.3,
 build(k){const {C,THREE,mesh,cyl,cylZ,ball,plastic,metal,extrude,tube,bake}=k,g=new THREE.Group(),b=new THREE.Group(),P=Math.PI,u=g.userData,rbox=(w,h,d,r,q=2)=>k.rbox(w,h,d,r,q),torus=(R,r,n=20)=>new THREE.TorusGeometry(R,r,8,n),add=(...m)=>b.add(...m),
   olive=plastic(OLIVE),coal=plastic(C.charcoal),cream=plastic(C.cream),brass=metal(C.gold),slime=goo(k);
  // --- barrel: short and wide, moulded ribs, a rolled brass mouth with a dark bore
  add(mesh(prof(k,[[.04,.222],[.066,.224],[.07,.23],[.07,.262],[.066,.268],[.057,.272],[.055,.28],[.055,.392]],32),olive,0,BY,0));
  for(const d of[.296,.318,.34])add(mesh(prof(k,[[.054,d-.008],[.0605,d-.006],[.062,d],[.0605,d+.006],[.054,d+.008]],28),coal,0,BY,0));
  add(mesh(prof(k,[[.054,.362],[.063,.364],[.066,.372],[.064,.382],[.07,.394],[.084,.412],[.092,.426],[.0945,.438],[.091,.45],[.083,.455],[.073,.45],[.06,.43],[.051,.405],[.049,.38]],34),brass,0,BY,0),mesh(prof(k,[[.0495,.4],[.049,.3],[0,.3]],32),coal,0,BY,0));
  for(let i=0;i<8;i++){const a=(i+.5)*P/4;add(mesh(ball(.0055,7),brass,Math.cos(a)*.0705,BY+Math.sin(a)*.0705,-.246))}
  // --- frame: front yoke, rail under the drum, rear housing
  add(mesh(rbox(.088,.15,.036,.016,3),olive,0,.05,-.247),mesh(cylZ(.03,.03,.012,28),brass,0,AX-.026,-.268),mesh(ball(.012,14),coal,0,AX-.026,-.274,0,0,0,[1,1,.6]));
  add(mesh(rbox(.056,.03,.31,.012),olive,0,-.031,-.108),mesh(rbox(.06,.01,.2,.004),coal,0,-.031,-.14));
  add(mesh(rbox(.084,.15,.105,.03,3),olive,0,.04,.028),mesh(cylZ(.036,.04,.05,28),coal,0,AX,-.045),mesh(rbox(.088,.014,.082,.006),coal,0,.03,.028));
  for(const s of[-1,1])for(const z of[-.002,.058])add(mesh(cyl(.0058,.0058,.006,12),brass,s*.0425,-.004,z,0,0,P/2));
  // badge on both sides of the housing: a goo drop on a cream roundel
  const dr=new THREE.Shape();dr.moveTo(0,.02);dr.bezierCurveTo(.003,.011,.0135,.004,.0135,-.005);dr.absarc(0,-.005,.0135,0,-P,true);dr.bezierCurveTo(-.0135,.004,-.003,.011,0,.02);
  for(const s of[-1,1])add(mesh(cyl(.0245,.0265,.008,32),brass,s*.043,.072,.028,0,0,-s*P/2),mesh(extrude(dr,.003,.002,3),slime,s*.049,.071,.028,0,s*P/2,0));
  // plunger guide on top of the housing, straight behind the top jar
  add(mesh(rbox(.05,.05,.036,.014,3),olive,0,BY-.03,.02),mesh(prof(k,[[.014,-.04],[.024,-.04],[.027,-.035],[.027,-.006],[.024,0],[.014,0]],28),coal,0,BY,0));
  // --- dial facing the player
  const dg=new THREE.Group();dg.position.set(0,.09,.078);dg.rotation.x=-.42;b.add(dg);
  dialMat||=new THREE.MeshStandardMaterial({roughness:.5,map:k.canvasTex(256,256,(c,w)=>{const o=w/2;c.fillStyle='#fff1d6';c.fillRect(0,0,w,w);c.lineWidth=26;c.lineCap='butt';for(const [a,e,q]of[[.75,1.45,'#62c81c'],[1.45,1.9,'#ffb52e'],[1.9,2.25,'#ef4b3f']]){c.strokeStyle=q;c.beginPath();c.arc(o,o,84,a*P,e*P);c.stroke()}c.strokeStyle='#2e333d';c.lineWidth=8;for(let i=0;i<7;i++){const a=(.75+i*.25)*P;c.beginPath();c.moveTo(o+Math.cos(a)*62,o+Math.sin(a)*62);c.lineTo(o+Math.cos(a)*98,o+Math.sin(a)*98);c.stroke()}})});
  dg.add(mesh(cylZ(.034,.036,.02,36),brass,0,0,-.004),mesh(torus(.0315,.0045,36),brass,0,0,.007),mesh(new THREE.CircleGeometry(.03,32),dialMat,0,0,.0068));
  // --- hose from the yoke up into the barrel, brass ferrules
  add(mesh(tube([[-.034,.03,-.258],[-.062,.036,-.29],[-.082,.075,-.326],[-.078,.125,-.35],[-.052,.152,-.352]],.0115,18),coal),mesh(cyl(.016,.016,.014,18),brass,-.044,.031,-.268,0,.75,P/2),mesh(cyl(.016,.017,.016,18),brass,-.066,.142,-.352,0,0,-.95));
  // --- grips and trigger guard
  add(mesh(extrude([[-.03,.05],[.032,.05],[.05,-.1],[.044,-.114],[-.006,-.114],[-.016,-.1]],.032,.012,3).rotateY(-P/2),coal,0,-.062,.012));
  for(let i=0;i<4;i++)add(mesh(rbox(.06,.009,.036,.004),olive,0,-.086-i*.021,.024+i*.0032,.12));
  add(mesh(tube([[0,-.04,-.022],[0,-.092,-.03],[0,-.106,-.054],[0,-.094,-.082],[0,-.04,-.09]],.0068,14),coal));
  add(mesh(k.lathe([[0,-.115],[.02,-.113],[.028,-.1],[.0245,-.084],[.0285,-.068],[.0245,-.052],[.0285,-.036],[.0245,-.02],[.03,-.004],[.03,.02],[0,.022]],20),coal,0,-.04,-.232,.1),mesh(torus(.0285,.004,26),brass,0,-.046,-.232,P/2));
  // --- sight: brass ring on the yoke, bead on the lip
  const SY=BY+.114,SZ=-.25;add(mesh(rbox(.018,.03,.022,.006),coal,0,BY+.08,SZ),mesh(torus(.021,.0042,32),brass,0,SY,SZ),mesh(rbox(.01,.018,.012,.004),coal,0,BY+.098,-.438),mesh(ball(.0052,12),slime,0,SY-.004,-.438));
  add(mesh(extrude([[-.004,.024],[.009,.024],[.004,-.004],[.011,-.024],[.002,-.027],[-.007,-.004]],.012,.003,2).rotateY(-P/2),brass,0,-.056,-.05));
  g.add(bake(b));
  // --- drum: two cream plates with jar holes, fluted core, glass jars with brass caps
  const D=new THREE.Group(),drum=new THREE.Group(),at=i=>P/2+i*P/3;
  const plate=h=>{const s=new THREE.Shape();for(let i=0;i<=48;i++){const a=i/48*P*2,r=.1+.0055*Math.cos(6*(a-P/2));s[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}for(let i=0;i<6;i++){const o=new THREE.Path();for(let j=0;j<=20;j++){const a=-j/20*P*2;o[j?'lineTo':'moveTo'](Math.cos(at(i))*RR+Math.cos(a)*h,Math.sin(at(i))*RR+Math.sin(a)*h)}s.holes.push(o)}return extrude(s,.009,.003,2)};
  D.add(mesh(plate(JR-.002),cream,0,0,-.082),mesh(plate(JR-.002),cream,0,0,-.207),mesh(cylZ(.036,.036,.13,30),brass,0,0,-.145));
  const shells=new THREE.Group();
  for(let i=0;i<6;i++){const x=Math.cos(at(i))*RR,y=Math.sin(at(i))*RR,o=at(i)+P/6;
   D.add(mesh(new THREE.TorusGeometry(JR+.001,.0036,6,20),brass,x,y,-.0755),mesh(prof(k,[[.03,.196],[.0335,.198],[.0335,.2]],16),brass,x,y,0),mesh(prof(k,[[.031,.21],[.031,.22],[.026,.2255],[0,.2255]],16),brass,x,y,0),mesh(cylZ(.007,.007,.116,12),coal,Math.cos(o)*.088,Math.sin(o)*.088,-.145),mesh(cyl(.006,.006,.006,6),brass,Math.cos(o)*.086,Math.sin(o)*.086,-.074,P/2));
   shells.add(mesh(prof(k,[[0,.046],[.012,.0475],[.022,.053],[.029,.063],[JR,.077],[JR,.2]],16),glassOf(k),x,y,0,0,0,at(i)+P*.5))}
  drum.add(bake(D));const sh=bake(shells);sh.children[0].castShadow=sh.children[0].receiveShadow=false;sh.children[0].renderOrder=2;drum.add(sh);
  const jg=prof(k,[[0,-JL],[.011,-JL+.001],[.02,-JL+.006],[.0262,-JL+.015],[.0285,-JL+.028],[.0285,0]],22),jars=new THREE.InstancedMesh(jg,slime,6);jars.castShadow=true;jars.frustumCulled=false;drum.add(jars);drum.position.y=AX;g.add(drum);
  // --- plunger, dial needle, trigger, mouthful of goo, drips
  const pl=bake(k.group(mesh(cylZ(.0095,.0095,.1,16),brass,0,0,.012),mesh(prof(k,[[0,-.092],[.016,-.091],[.023,-.086],[.025,-.079],[.023,-.072],[.015,-.068],[.0115,-.058]],26),brass),mesh(prof(k,[[.01,.028],[.019,.03],[.021,.036],[.017,.043],[0,.041]],22),brass)));pl.position.set(0,BY,0);g.add(pl);
  const nd=new THREE.Group();nd.position.copy(dg.position);nd.rotation.x=dg.rotation.x;const n1=bake(k.group(mesh(extrude([[-.004,-.007],[.004,-.007],[.0016,.024],[-.0016,.024]],.002,.0008,2),plastic(C.red)),mesh(ball(.0062,14),plastic(C.red),0,0,.001)));n1.position.z=.0105;nd.add(n1);g.add(nd);
  
  const gob=mesh(prof(k,[[.05,0],[.049,.014],[.041,.028],[.026,.037],[0,.04]],30),slime,0,BY,-.402);g.add(gob);
  const drop=(h,r)=>k.lathe([[0,-h-r],[r*.7,-h-r*.72],[r,-h],[r*.72,-h+r*.9],[r*.42,-h*.45],[r*.55,-h*.15],[r*1.3,.006],[0,.012]],16);
  const drips=bake(k.group(mesh(drop(.036,.012),slime,-.01,0,0),mesh(drop(.013,.0095),slime,.026,.005,0),mesh(new THREE.TorusGeometry(.0835,.0085,8,20,P*.38).rotateZ(-P*.69),slime,0,.0835,-.001)));drips.position.set(0,BY-.0835,-.452);g.add(drips);
  Object.assign(u,{muzzle:new THREE.Vector3(0,BY,-.47),sight:new THREE.Vector3(0,SY,SZ),drum,jars,plunger:pl,needle:n1,gob,drips,lv:[1,1,1,1,1,1],shown:[-1,-1,-1,-1,-1,-1],n:0,ang:0,av:0,T:9,lf:0,na:0,nv:0,re:-1});
  fill(u);return g},
 anim(g,s,dt){const u=g.userData,d=Math.min(dt||0,.033),re=s.reload,P=Math.PI;if(s.fire>u.lf+.3){u.T=0;u.nv+=34}u.lf=s.fire;u.T+=d;const T=u.T;
  // goo left = ammo spread over six jars; the jar being squeezed is always the one on top
  const used=(1-s.ammo)*6,idx=Math.min(5,Math.floor(used+.001));
  if(re>=0){if(u.re<0){u.n=Math.ceil(u.n/6)*6+6;u.from=used}}else if(T>.1){const q=(idx-u.n%6+6)%6;u.n+=q}u.re=re;
  const loading=re>=0,K=loading?55:520,F=loading?13:26;for(let i=0;i<2;i++){u.av+=((u.n-u.ang)*K-u.av*F)*d/2;u.ang+=u.av*d/2}u.drum.rotation.z=-u.ang*P/3;
  const left=loading?u.from*(1-seg(re,.3,.86)):used;for(let i=0;i<6;i++)u.lv[i]+=(c01(i+1-left)-u.lv[i])*Math.min(1,d*(loading?14:20));fill(u);
  // plunger: slams into the jar, eases back while the drum turns; pumps during a reload
  const push=T<.05?T/.05:1-back(seg(T,.1,.34));u.plunger.position.z=-.034*(loading?.5-.5*Math.cos(re*P*8):Math.max(-.12,push));
  const want=loading?.15+.75*seg(re,.3,.86):.25+.5*s.ammo;u.nv+=((want-u.na)*300-u.nv*11)*d;u.na+=u.nv*d;u.needle.rotation.z=2.3-Math.min(1.08,Math.max(-.02,u.na))*4.5+Math.sin(s.t*31)*.02;
  // the mouth: spits its gob out, then the next one wells up; drips stretch and swing
  const well=s.ammo<.01&&!loading?0:loading?seg(re,.7,.95):back(seg(T,.2,.46)),br=1+.05*Math.sin(s.t*3.1);u.gob.visible=well>.02;u.gob.scale.set(1,1,Math.max(.01,well*br));u.gob.position.z=-.402+.05*(1-well);
  u.drips.scale.y=1+.14*Math.sin(s.t*2.3)+.9*Math.exp(-T*7)*Math.abs(Math.cos(T*22));u.drips.rotation.x=.35*Math.exp(-T*5)*Math.sin(T*24);gooMat.emissiveIntensity=.8+.07*Math.sin(s.t*2.1)},
 /** A wet "shloomp": the plunger smacks, the goo is sucked through the pipe and pops off the brass, then the drum clunks round and a drip lands. */
 fire(v){v.thump(1.1,118,.24).noise({type:'lowpass',f:900,f2:180,t:.13,g:.75}).tone({f:150,f2:560,t:.1,g:.6,a:.006,fm:{f:46,d:55}}).noise({f:520,f2:1900,q:3.5,t:.11,g:.5,a:.01}).tone({type:'triangle',f:720,f2:170,t:.09,g:.42,delay:.085}).noise({type:'highpass',f:2400,t:.022,g:.4,delay:.088})
  .noise({f:900,f2:360,q:5,t:.16,g:.26,delay:.13,a:.03}).tone({type:'square',f:210,f2:120,t:.05,g:.16,delay:.3,lp:900}).noise({f:1700,q:3,t:.03,g:.34,delay:.3}).tone({f:620,f2:1240,t:.05,g:.12,delay:.44})},
 /** The drum whirls, six jars glug full, rising in pitch, then the lock drops. */
 reloadSound(v){v.noise({f:1500,q:3,t:.05,g:.35}).noise({f:700,f2:1200,q:2,t:.5,g:.12,delay:.1,a:.1});for(let i=0;i<6;i++){const d=.6+i*.185,f=190+i*34;v.tone({f,f2:f*2.1,t:.1,g:.26,delay:d,a:.012,fm:{f:30,d:24}}).tone({f:f*1.5,f2:f*2.8,t:.06,g:.13,delay:d+.08}).noise({f:600+i*90,q:4,t:.09,g:.12,delay:d,a:.02})}v.noise({f:1900,f2:700,t:.05,g:.42,delay:1.76}).tone({f:180,f2:80,t:.13,g:.45,delay:1.76})}};
/** Clear in the middle, bright at the rim, with a painted window reflection down each jar. */
function glassOf(k){if(glassMat)return glassMat;const map=k.canvasTex(256,128,(c,w,h)=>{c.clearRect(0,0,w,h);c.fillStyle='rgba(190,255,190,.03)';c.fillRect(0,0,w,h);c.fillStyle='rgba(255,255,255,.7)';for(const [x,q]of[[.2,9],[.27,4],[.7,8]])c.fillRect(w*x,h*.06,q,h*.5)});
 glassMat=new k.THREE.MeshStandardMaterial({map,roughness:.05,transparent:true,depthWrite:false});
 glassMat.onBeforeCompile=x=>{x.fragmentShader=x.fragmentShader.replace('#include <opaque_fragment>','float rim=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),2.2);outgoingLight+=vec3(.5,.8,.5)*rim*.2;diffuseColor.a=clamp(diffuseColor.a+rim*.42,0.,1.);\n#include <opaque_fragment>')};return glassMat}
let M=null;
/** Goo level per jar, squeezed toward the front; writes the matrices only while a level is moving. */
function fill(u){let ch=false;for(let i=0;i<6;i++)if(Math.abs(u.lv[i]-u.shown[i])>.002)ch=true;if(!ch)return;M||=u.drum.matrix.clone();
 for(let i=0;i<6;i++){const a=Math.PI/2+i*Math.PI/3,l=u.shown[i]=u.lv[i],e=M.elements,w=l<.03?.82:1;M.identity();e[0]=e[5]=w;e[10]=Math.max(.05,l);e[12]=Math.cos(a)*RR;e[13]=Math.sin(a)*RR;e[14]=JF+.008;u.jars.setMatrixAt(i,M)}u.jars.instanceMatrix.needsUpdate=true}
