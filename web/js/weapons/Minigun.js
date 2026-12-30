// Minigun: a clockwork toy rotary cannon. Fat amber housing, six steel barrels that glow hot when you hold the trigger, a belt of brass
// rounds marching from the side drum, ten shells in the drum's face as the ammo counter, and a big wind-up key that faces the player.
const AY=.078,RB=.0385,NC=10,NBELT=9,DX=-.116,DY=AY-.066,DZ=-.012;               // barrel line height; barrel ring radius; shells in the drum; rounds on the belt; drum centre
const ez=(x,a,b)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
let skin=null,hotMap=null,beat=0;
export default {id:'Minigun',name:'Minigun',desc:'Six barrels, a wall of hot lead\nheavy, and slow to spin up',tier:2,cls:'heavy',
 auto:true,aim:'zoom',recoil:[.25,.35],rpm:1500,damage:17,head:1.5,mag:150,reload:3,equip:.7,spread:2.6,pellets:1,knock:.16,range:60,falloff:[20,60,.55],move:.88,spinup:.24,
 proj:{kind:'hitscan',color:0xffa126},
 hip:[.262,-.258,-.52],hipRot:[.06,.215,.03],adsDist:.64,zoom:.82,kick:.42,
 build(k){const {C,THREE,cyl,cylZ,ball,lathe,tube,mesh,group,plastic,mat,bake,canvasTex}=k,PI=Math.PI,V=THREE.Vector3,
   rbox=(w,h,d,r,q=2)=>k.rbox(w,h,d,r,q),torus=(R,r,n=36)=>new THREE.TorusGeometry(R,r,8,n),turn=(p,n=44)=>lathe(p,n).rotateX(-PI/2),side=(p,d,b)=>k.extrude(p,d,b,2).rotateY(-PI/2);
  const amber=plastic(0xffa412),dark=plastic(0x2b3038),cream=plastic(0xffeccb),brass=mat(0xf2b13c,{rough:.24,metal:.8}),g=new THREE.Group(),st=new THREE.Group(),add=(...m)=>st.add(...m),u=g.userData;
  const vz=(geo,a,b)=>{const p=geo.attributes.position,t=geo.attributes.uv;for(let i=0;i<p.count;i++)t.setY(i,Math.min(1,Math.max(0,(-p.getZ(i)-a)/(b-a))));return geo};   // paint along the barrel line: v runs from a to b metres forward
  // --- housing paint: hazard band, panel lines, rubbed edges, a six-barrel badge on each flank
  skin||=canvasTex(1024,256,(c,w,h)=>{c.fillStyle='#ffa412';c.fillRect(0,0,w,h);const Y=f=>h*(1-f);
   for(let i=0;i<26;i++){const x=(i*397)%w,y=(i*83)%h;c.fillStyle=i%2?'rgba(255,196,84,.22)':'rgba(214,112,0,.16)';c.beginPath();c.ellipse(x,y,70,16,0,0,7);c.fill()}
   c.save();c.beginPath();c.rect(0,Y(.93),w,h*.17);c.clip();c.fillStyle='#ffc53a';c.fillRect(0,0,w,h);c.fillStyle='#2b3038';for(let i=-1;i<17;i++){const x=i*64;c.beginPath();c.moveTo(x,Y(.76));c.lineTo(x+32,Y(.76));c.lineTo(x+64,Y(.93));c.lineTo(x+32,Y(.93));c.fill()}c.restore();
   for(const f of[.755,.94,.14]){c.fillStyle='rgba(120,56,0,.75)';c.fillRect(0,Y(f)-2,w,4);c.fillStyle='rgba(255,226,150,.8)';c.fillRect(0,Y(f)+2,w,3)}
   for(const x of[.06,.44,.56,.94]){c.fillStyle='rgba(120,56,0,.6)';c.fillRect(x*w,Y(.755),3,h*.61);c.fillStyle='rgba(255,226,150,.6)';c.fillRect(x*w+3,Y(.755),2,h*.61)}
   c.strokeStyle='rgba(255,236,190,.75)';c.lineCap='round';for(let i=0;i<30;i++){const x=(i*211)%w,y=i%3?Y(.05+.03*(i%4)):Y(.95);c.lineWidth=2+i%3;c.beginPath();c.moveTo(x,y);c.lineTo(x+14+i%5*7,y+(i%2?3:-2));c.stroke()}
   for(const x of[.2,.84]){c.fillStyle='#fff1d6';c.beginPath();c.ellipse(x*w,Y(.45),68,54,0,0,7);c.fill();c.fillStyle='#2b3038';for(let i=0;i<6;i++){const a=i/6*PI*2;c.beginPath();c.ellipse(x*w+Math.cos(a)*41,Y(.45)+Math.sin(a)*32,14,11,0,0,7);c.fill()}c.fillStyle='#e8452f';c.beginPath();c.ellipse(x*w,Y(.45),15,12,0,0,7);c.fill()}},{repeat:[1,1]});
  const paint=new THREE.MeshPhysicalMaterial({map:skin,roughness:.36,clearcoat:.6,clearcoatRoughness:.25}),A=(geo,m)=>mesh(geo,m,0,AY,0);
  add(A(vz(turn([[.03,-.074],[.062,-.074],[.071,-.07],[.0765,-.06],[.079,-.045],[.08,-.01],[.08,.06],[.079,.095],[.0765,.112],[.071,.121],[.064,.125],[.03,.125]],52),-.074,.125),paint));
  add(A(turn([[.03,.12],[.063,.12],[.067,.125],[.067,.136],[.062,.141],[.03,.141]]),dark),A(turn([[.079,-.052],[.0835,-.049],[.0835,-.037],[.079,-.034]],52),dark));
  for(let i=0;i<12;i++){const a=(i+.5)/12*PI*2;add(mesh(cylZ(.0048,.0048,.006,6),brass,Math.sin(a)*.0668,AY+Math.cos(a)*.0668,.0745))}
  // --- clockwork motor at the back: cooling fins, brass collar, wind-up key
  add(A(turn([[.01,-.107],[.029,-.107],[.0345,-.105],[.037,-.1],[.037,-.0965],[.05,-.095],[.0525,-.0915],[.05,-.088],[.041,-.0865],[.041,-.0835],[.055,-.082],[.058,-.078],[.055,-.073],[.03,-.07]]),dark),A(turn([[.008,-.115],[.017,-.115],[.021,-.111],[.021,-.105],[.008,-.105]],28),brass),A(torus(.0315,.0034).translate(0,0,.1055),brass));
  const lobe=s=>{const h=new THREE.Shape();h.absellipse(s*.0265,.0,.0235,.0205,0,PI*2);const q=new THREE.Path();q.absellipse(s*.0285,0,.0105,.0088,0,PI*2,true);h.holes.push(q);return mesh(k.extrude(h,.007,.0045,3),brass,0,0,.0325,PI/2)};
  u.key=bake(group(mesh(cylZ(.0085,.0085,.03,18),brass,0,0,.008),lobe(1),lobe(-1),mesh(ball(.0125,16),brass,0,0,.0325)));u.key.position.set(0,AY,.114);g.add(u.key);
  // --- flank vents, cable on the outer side
  for(const s of[-1,1])for(let i=0;i<3;i++){const a=s*(.27+i*.14);add(mesh(rbox(.009,.0065,.05,.003,1),dark,Math.sin(a)*.0795,AY+Math.cos(a)*.0795,-.036,0,0,PI/2-a))}
  add(mesh(tube([[.045,AY-.03,.1],[.078,AY-.036,.085],[.092,AY-.03,.04],[.093,AY-.026,-.05],[.084,AY-.02,-.112],[.058,AY-.016,-.134]],.0068,30),dark));for(const z of[.045,-.055])add(mesh(rbox(.016,.02,.014,.005,1),brass,.09,AY-.029,z));
  // --- carry handle: bent bar with a fat ribbed grip
  add(mesh(tube([[0,AY+.07,.036],[0,AY+.104,.034],[0,AY+.121,.016],[0,AY+.123,-.012],[0,AY+.123,-.062],[0,AY+.12,-.09],[0,AY+.104,-.106],[0,AY+.07,-.108]],.0098,34),dark));
  for(const z of[.036,-.107])add(mesh(rbox(.036,.014,.034,.006,1),dark,0,AY+.079,z),mesh(ball(.0045,8),brass,.012,AY+.086,z),mesh(ball(.0045,8),brass,-.012,AY+.086,z));
  add(mesh(turn([[.009,-.012],[.0145,-.01],[.0165,-.004],[.0148,.002],[.0165,.008],[.0148,.014],[.0165,.02],[.0148,.026],[.0165,.032],[.0148,.038],[.0165,.044],[.0148,.05],[.0165,.056],[.0145,.062],[.009,.064]],20),cream,0,AY+.123,-.011));
  // --- grip, trigger, guard, gearbox under the hub
  add(mesh(rbox(.05,.03,.15,.011),dark,0,.004,-.025),mesh(side([[-.026,.01],[.03,.01],[.034,-.03],[.052,-.092],[.044,-.108],[.0,-.108],[-.008,-.096],[-.02,-.035]],.026,.008),dark,0,0,.004));
  for(const s of[-1,1])add(mesh(side([[-.01,-.014],[.02,-.014],[.024,-.036],[.038,-.086],[.012,-.09],[-.002,-.04]],.003,.004),cream,s*.0215,0,.006));
  add(mesh(tube([[0,-.008,-.03],[0,-.044,-.034],[0,-.054,-.056],[0,-.044,-.08],[0,-.008,-.084]],.0058,20),dark),mesh(rbox(.011,.034,.011,.0045),brass,0,-.022,-.05,-.25),mesh(rbox(.056,.04,.06,.014),amber,0,AY-.07,-.128),mesh(cylZ(.012,.012,.012,6),brass,0,AY-.07,-.158));
  // --- drum bracket and the two throats of the belt
  add(mesh(rbox(.05,.024,.05,.009),dark,-.066,AY-.05,DZ),mesh(rbox(.03,.03,.066,.009),dark,-.073,AY+.012,DZ,0,0,.5),mesh(rbox(.034,.022,.066,.008),dark,DX-.012,DY+.058,DZ));
  const path=[[DX-.013,DY+.052],[DX-.017,DY+.075],[DX-.004,DY+.098],[DX+.022,DY+.1],[DX+.044,DY+.08],[DX+.056,DY+.072]];u.path=new THREE.CatmullRomCurve3(path.map(p=>new V(p[0],p[1],DZ)));
  for(const z of[-.0285,.0265])add(mesh(tube(path.map(p=>[p[0],p[1],DZ+z]),.0052,26),dark));
  g.add(bake(st));
  // --- rotor: six fat barrels in scalloped clamps; their steel carries a heat map that lights up from the muzzles back
  hotMap||=canvasTex(8,128,(c,w,h)=>{const q=c.createLinearGradient(0,0,0,h);q.addColorStop(0,'#ff8a1c');q.addColorStop(.2,'#ff4a06');q.addColorStop(.55,'#8a1400');q.addColorStop(1,'#000');c.fillStyle=q;c.fillRect(0,0,w,h)});
  u.steel=new THREE.MeshStandardMaterial({color:0xa9b6c6,roughness:.27,metalness:.82,emissive:0xffffff,emissiveMap:hotMap,emissiveIntensity:0});
  const r=new THREE.Group(),hot=geo=>vz(geo,.27,.47),ros=(R,a,d,b)=>{const p=[];for(let i=0;i<66;i++){const q=i/66*PI*2,s=R+a*Math.cos(6*q);p.push([Math.sin(q)*s,Math.cos(q)*s])}return k.extrude(p,d,b,2)};
  for(let i=0;i<6;i++){const a=i/6*PI*2,x=Math.sin(a)*RB,y=Math.cos(a)*RB;
   r.add(mesh(hot(turn([[.0135,.13],[.0135,.425],[.0172,.43],[.0178,.436],[.0178,.458],[.0165,.464],[.0125,.465],[.0105,.46],[.0095,.44]],18)),u.steel,x,y),mesh(new THREE.CircleGeometry(.0112,16).rotateY(PI),dark,x,y,-.447),mesh(cylZ(.0162,.0162,.016,18),dark,x,y,-.17));
   if(!i)r.add(mesh(turn([[.0135,.205],[.0158,.208],[.0158,.262],[.0135,.265]],18),amber,x,y))}
  r.add(mesh(hot(cylZ(.0125,.0125,.29,14).translate(0,0,-.275)),u.steel),mesh(turn([[.004,.13],[.05,.13],[.056,.135],[.057,.152],[.052,.16],[.03,.166],[.004,.168]]),dark),mesh(ros(.0555,.0042,.012,.004),amber,0,0,-.288),mesh(ros(.0565,.0045,.02,.005),dark,0,0,-.392),mesh(turn([[.0,.436],[.009,.434],[.0145,.426],[.0155,.41],[.0155,.4]],18),amber));
  for(let i=0;i<6;i++){const a=(i+.5)/6*PI*2;r.add(mesh(ball(.0048,8),amber,Math.sin(a)*.043,Math.cos(a)*.043,-.4075))}
  u.rotor=bake(r);u.rotor.position.y=AY;u.rotor.scale.set(1.22,1.22,1.07);g.add(u.rotor);
  // --- one round: brass case, dark link, red-painted tip (vertex colours, so the belt and the drum are one instanced shape)
  const vc=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.28,metalness:.55}),tint=(geo,c)=>{const q=new THREE.Color(c),n=geo.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)q.toArray(a,i*3);geo.setAttribute('color',new THREE.BufferAttribute(a,3));return mesh(geo,vc)};
  const shell=bake(group(tint(turn([[0,-.0225],[.0035,-.0225],[.0035,-.0235],[.0078,-.0235],[.0088,-.0225],[.0088,-.02],[.0074,-.0185],[.0084,-.017],[.0084,.01],[.0062,.016]],9),0xf7b63a),tint(turn([[.0062,.016],[.006,.021],[.0036,.028],[0,.031]],9),0xe04a2c),tint(turn([[.0082,-.006],[.0096,-.005],[.0096,.003],[.0082,.004]],9),0x2b3038))).children[0].geometry;
  u.belt=new THREE.InstancedMesh(shell,vc,NBELT);u.cells=new THREE.InstancedMesh(shell,vc,NC);for(const m of[u.belt,u.cells]){m.frustumCulled=false;m.castShadow=true}g.add(u.belt);
  // --- ammo drum: cream tin with charcoal hoops; its face holds ten shells
  const d=new THREE.Group(),L=.052;
  d.add(mesh(turn([[0,-L],[.05,-L],[.056,-L+.004],[.058,-L+.01],[.058,L-.01],[.055,L-.003],[.048,L],[0,L]],40),cream),mesh(torus(.0565,.0058,40),dark,0,0,L-.004),mesh(torus(.0565,.0058,40),dark,0,0,-L+.006),mesh(cylZ(.0595,.0595,.012,40),dark),mesh(turn([[0,-L-.012],[.009,-L-.0115],[.0125,-L-.007],[.0135,-L],[.0135,-L+.004]],20),dark));
  for(let i=0;i<NC;i++){const a=i/NC*PI*2;d.add(mesh(cylZ(.0108,.0108,.002,16),dark,Math.sin(a)*.0365,Math.cos(a)*.0365,L+.0002))}
  for(let i=0;i<8;i++){const a=i/8*PI*2;d.add(mesh(rbox(.008,.004,.07,.0018,1),cream,Math.sin(a)*.0585,Math.cos(a)*.0585,0,0,0,-a))}
  u.drum=bake(d);u.drum.add(u.cells);u.drum.position.set(DX,DY,DZ);g.add(u.drum);
  Object.assign(u,{muzzle:new V(0,AY,-.51),sight:new V(0,AY+.165,-.03),ang:.0,kang:.5,feed:0,heat:0,last:0,o:new THREE.Object3D(),p:new V(),w0:0});return g},
 anim(g,s,dt){const u=g.userData,o=u.o,F=s.fire,R=s.reload,on=R>=0,d=Math.min(dt||0,.05);
  const shot=F>u.last+.08||F>.98&&u.last<=F;u.last=F;
  // barrels: just under half a barrel gap per 60 Hz frame at full speed, so the eye still sees which way they turn; one is painted amber
  u.ang+=d*(s.spin*s.spin*25+(on?22*ez(R,.86,.93)*(1-ez(R,.95,1)):0));u.rotor.rotation.z=-u.ang;u.rotor.position.z=.007*F;
  u.heat=Math.min(1,Math.max(0,u.heat+(F>.2?d*.62:-d*.34)));u.steel.color.setRGB(.4-.24*u.heat,.47-.38*u.heat,.56-.5*u.heat);u.steel.emissiveIntensity=u.heat*u.heat*1.15*(.86+.14*F);         // ~1.6 s of fire and the muzzles glow
  // the key unwinds as it fires; a reload winds it back with six clicks
  if(on){const q=ez(R,.62,.9)*6,n=Math.floor(q);u.w0=(n+ez(q-n,0,.55))*1.047}else if(u.w0){u.kang+=u.w0;u.w0=0}
  u.kang-=d*s.spin*7;u.key.rotation.z=u.kang+u.w0;u.key.position.z=.114+.004*F;
  // belt and drum
  if(shot)u.feed+=.3;u.fs=(u.fs??u.feed)+(u.feed-(u.fs??u.feed))*Math.min(1,d*22);
  const out=on?ez(R,.1,.24)*(1-ez(R,.42,.56)):0,full=on?(R<.33?s.ammo:1):s.ammo,have=on?(R<.1?1:ez(R,.56,.72)):Math.min(1,s.ammo*18),N=Math.ceil(full*NC-.001),f=u.fs+(on?ez(R,.56,.72)*3:0),fr=f%1;
  for(let i=0;i<NBELT;i++){const t=(i+fr)/NBELT;u.path.getPointAt(Math.min(1,t),u.p);const e=t>have?0:1;o.position.copy(u.p);o.position.y+=.0022*F*Math.sin(s.t*70+i*1.9)*Math.sin(t*3.14);o.position.z+=.0016*Math.sin(i*2.6+f*6);o.rotation.set(0,0,0);o.scale.setScalar(e?1:.0001);o.updateMatrix();u.belt.setMatrixAt(i,o.matrix)}
  u.belt.instanceMatrix.needsUpdate=true;
  for(let i=0;i<NC;i++){const a=i/NC*Math.PI*2;o.position.set(Math.sin(a)*.0365,Math.cos(a)*.0365,.034);o.rotation.set(0,0,0);o.scale.setScalar(i<N?1:.0001);o.updateMatrix();u.cells.setMatrixAt(i,o.matrix)}
  u.cells.instanceMatrix.needsUpdate=true;
  u.drum.rotation.set(.5*out,0,-f*.628-2.4*out);const hit=on?Math.max(0,1-Math.abs(R-.575)/.025)*.007:0;u.drum.position.set(DX-.09*out+hit,DY-.3*out,DZ+.05*out);
 },
 // "BRRRRT": six barrels, six slightly different cracks, so a held trigger chatters in a rhythm; a geared whine glues the shots together
 fire(v){const n=beat++%6,j=[1,.93,1.05,.96,1.09,.9][n]*(.98+Math.random()*.04),b=n?1:1.25;
  v.noise({type:'highpass',f:3400*j,f2:1800,t:.018,g:.3*b}).noise({f:1150*j,f2:260,q:.9,t:.06,g:.42*b}).tone({type:'square',f:255*j,f2:74,t:.055,g:.2*b,drive:.5,lp:1300}).thump(.5*b,150*j,.07)
   .tone({type:'sawtooth',f:412,f2:405,t:.085,g:.035,a:.02,lp:1500});if(n%2)v.tone({type:'triangle',f:3100*j,f2:2500,t:.035,g:.045,delay:.02})},
 // drum unclips and drops, a full one slams home, the belt rattles in, the key winds up click by click, the barrels whirr
 reloadSound(v){v.noise({f:1700,q:3,t:.04,g:.4,delay:.3}).tone({f:300,f2:170,t:.08,g:.25,delay:.32}).noise({f:600,f2:250,t:.16,g:.2,delay:.42})
  .noise({f:1100,q:1.5,t:.06,g:.6,delay:1.7}).thump(.8,140,.14,1.7).tone({type:'triangle',f:210,f2:130,t:.14,g:.3,delay:1.7});for(let i=0;i<7;i++)v.noise({f:2600+i*170,q:5,t:.022,g:.26,delay:1.78+i*.05});
  for(let i=0;i<6;i++)v.noise({f:1900+i*190,q:6,t:.03,g:.42,delay:2.0+i*.12}).tone({type:'triangle',f:420+i*45,f2:330+i*45,t:.05,g:.2,delay:2.0+i*.12});v.tone({type:'sawtooth',f:130,f2:430,t:.3,g:.09,a:.08,lp:1100,delay:2.62})}};
