// Flamethrower: a fat red fuel bottle strapped on a charcoal burner. The gauge on the bottle's cream cap faces the player and shows the fuel; the barrel
// inside the perforated heat shield starts to glow the longer you hold the trigger; a pilot flame under the nozzle never goes out (except while you reload).
const AY=.014,TY=.108,TR=.061,ORANGE=0xff8a2b;                                     // height of the barrel line, height and radius of the bottle
let tex=null,ignite=0;
/** Paint shared by every Flamethrower: hazard stripes, gauge face, heat-tinted steel, enamel with worn edges. */
function paint(k){if(tex)return tex;const T=k.canvasTex;return tex={
 hazard:T(512,64,(c,w,h)=>{c.fillStyle='#ffb21f';c.fillRect(0,0,w,h);c.fillStyle='#23262d';for(let i=-1;i<9;i++){const x=i*w/8;c.beginPath();c.moveTo(x,h);c.lineTo(x+w/16,h);c.lineTo(x+w/16+h*.7,0);c.lineTo(x+h*.7,0);c.fill()}
  c.fillStyle='rgba(255,240,205,.75)';for(let i=0;i<26;i++){const x=i*197%w,y=i%2?h-3:0;c.fillRect(x,y,6+i*7%16,3+i%3)}}),
 dial:T(256,256,(c,w)=>{const m=w/2;c.fillStyle='#fff4dc';c.fillRect(0,0,w,w);c.lineWidth=24;for(const[a,b,q]of[[2.5,3.35,'#e2281e'],[3.35,4.3,'#ffab1f'],[4.3,6.93,'#2e333d']]){c.strokeStyle=q;c.beginPath();c.arc(m,m,98,a,b);c.stroke()}
  c.strokeStyle='#fff4dc';c.lineWidth=7;for(let i=1;i<8;i++){const a=2.5+i*.5537;c.beginPath();c.moveTo(m+Math.cos(a)*112,m+Math.sin(a)*112);c.lineTo(m+Math.cos(a)*84,m+Math.sin(a)*84);c.stroke()}
  const fl=(s,q)=>{c.save();c.translate(m,m+66);c.scale(s,s);c.fillStyle=q;c.beginPath();c.moveTo(0,-62);c.bezierCurveTo(6,-40,34,-28,32,2);c.bezierCurveTo(30,26,12,32,0,32);c.bezierCurveTo(-14,32,-32,24,-31,0);c.bezierCurveTo(-30,-14,-18,-20,-17,-34);c.bezierCurveTo(-8,-30,-4,-26,-3,-18);c.bezierCurveTo(4,-30,4,-46,0,-62);c.fill();c.restore()};fl(.92,'#e2281e');fl(.5,'#ffb52e')}),
 heat:T(16,256,(c,w,h)=>{const g=c.createLinearGradient(0,h,0,0);for(const[p,q]of[[0,'#c9ced6'],[.3,'#d8c49a'],[.48,'#c98a45'],[.62,'#a2563a'],[.76,'#5a5f8c'],[.9,'#4d7fa6'],[1,'#8fa9b5']])g.addColorStop(p,q);c.fillStyle=g;c.fillRect(0,0,w,h)})}}
/** A tube wall with staggered rows of long holes you can really see through. Along -Z from z0 (rear) to z1 (front). */
function perforated(THREE,r,th,z0,z1,nA,nZ){const P=[],N=[],U=[],S=12,L=(z0-z1)/nZ,W=Math.PI*2/nA;
 const put=(a,z,q,n)=>{P.push(Math.sin(a)*q,Math.cos(a)*q,z);N.push(...n);U.push(a/6.283,z)},R=a=>[Math.sin(a),Math.cos(a),0];
 for(let i=0;i<nZ;i++)for(let j=0;j<nA;j++){const ca=(j+(i%2)*.5)*W,cz=z0-(i+.5)*L,o=[],h=[];
  for(let s=0;s<=S;s++){const t=s/S*Math.PI*2+Math.PI/4,x=Math.cos(t),y=Math.sin(t),m=Math.max(Math.abs(x),Math.abs(y));o.push([ca+x/m*W/2,cz-y/m*L/2]);
   const e=Math.pow(Math.abs(x)**3+Math.abs(y)**3,-1/3);h.push([ca+x*e*W*.3,cz-y*e*L*.34,x,y])}
  for(let s=0;s<S;s++){const A=o[s],B=o[s+1],C=h[s],D=h[s+1],q=(p,k)=>put(p[0],p[1],k?r-th:r,R(p[0]));
   q(A);q(B);q(C);q(B);q(D);q(C);                                                 // outer skin
   const w=(p,k)=>put(p[0],p[1],k?r-th:r,[-p[2]*Math.cos(p[0]),p[2]*Math.sin(p[0]),p[3]]);w(C);w(D);w(C,1);w(D);w(D,1);w(C,1)}}   // wall of the hole
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));return g}
const cl=x=>Math.max(0,Math.min(1,x)),ez=(x,a,b)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
export default {id:'Flamethrower',name:'Flamethrower',desc:'Hold the trigger for a sweeping jet\nshort range, steady burn damage',tier:1,cls:'heavy',
 auto:true,aim:'zoom',recoil:[.2,.2],rpm:540,damage:9.5,head:1,mag:60,reload:2,equip:.4,spread:7,pellets:1,knock:.18,range:11,falloff:[8,17,.35],move:.92,
 proj:{kind:'flame',color:0xff8a1c,speed:25,gravity:.6,radius:.3,life:.5,burn:12},   // the jet itself (rolling clay flames) is drawn by fx/shots.js in this colour
 hip:[.215,-.205,-.47],hipRot:[.05,.175,.02],adsDist:.5,zoom:.86,kick:.42,
 build(k){const {THREE,cyl,cylZ,ball,lathe,tube,mesh,group,plastic,mat}=k,V=THREE.Vector3,PI=Math.PI,X=paint(k),st=new THREE.Group(),add=(...m)=>st.add(...m);
  const rbox=(w,h,d,r,q=r<.0068?1:2)=>k.rbox(w,h,d,r,q),torus=(R,r,n=28,m=r<.0055?6:8)=>new THREE.TorusGeometry(R,r,m,n),turn=(p,n=30)=>lathe(p,n).rotateX(-PI/2),side=(p,d,b,q=2)=>k.extrude(p,d,b,q).rotateY(-PI/2);   // turn: [radius, forward]; side: [back, up]
  const red=plastic(0xdb2519),cream=plastic(0xffe9c6),dark=mat(0x30353f,{rough:.5}),ink=mat(0x1c1f25,{rough:.7}),steel=mat(0xb9c1cb,{rough:.27,metal:.88}),brass=mat(0xf0aa3c,{rough:.27,metal:.78}),amber=plastic(0xffa21f);
  // few draw calls: every part keeps its colour in its vertices, so all paint is one mesh, all rubber another, all metal a third
  const vc=o=>{const m=mat(0xffffff,{...o,vc:'flame'});m.vertexColors=true;return m},gloss=vc({rough:.34,clear:.6}),dull=vc({rough:.58}),shiny=vc({rough:.27,metal:.83}),to=new Map([[red,gloss],[cream,gloss],[amber,gloss],[dark,dull],[ink,dull],[steel,shiny],[brass,shiny]]);
  const bake=G=>{G.traverse(o=>{const M=o.isMesh&&to.get(o.material);if(!M)return;const n=o.geometry.attributes.position.count,c=new Float32Array(n*3);for(let i=0;i<n;i++)o.material.color.toArray(c,i*3);o.geometry.setAttribute('color',new THREE.BufferAttribute(c,3));o.material=M});return k.bake(G)};
  const screw=(x,y,z,s=1)=>add(mesh(cyl(.0062,.0068,.005,14),brass,x,y,z,0,0,-s*PI/2),mesh(rbox(.0015,.0022,.009,.0005,1),ink,x+s*.0026,y,z,.7));
  // --- burner body: stepped charcoal casting, cream side plates with a moulded flame badge, cooling slots, brass screws
  add(mesh(side([[.062,-.034],[.074,-.012],[.07,.03],[.052,.046],[-.17,.046],[-.196,.03],[-.196,-.026],[-.17,-.04],[.03,-.044]],0.062,.011,2),dark));
  add(mesh(rbox(.05,.03,.2,.01),dark,0,-.042,-.075),mesh(rbox(.09,.014,.235,.006),steel,0,.047,-.056));
  const badge=new THREE.Shape();badge.moveTo(0,.03);badge.bezierCurveTo(.003,.019,.0165,.013,.0155,-.002);badge.bezierCurveTo(.0145,-.014,.006,-.017,0,-.017);badge.bezierCurveTo(-.007,-.017,-.0155,-.013,-.015,-.001);badge.bezierCurveTo(-.0145,.006,-.0085,.009,-.008,.016);badge.bezierCurveTo(-.004,.014,-.002,.012,-.0015,.008);badge.bezierCurveTo(.002,.014,.002,.022,0,.03);
  for(const s of[-1,1]){add(mesh(side([[.048,-.024],[.055,-.008],[.052,.022],[.042,.032],[-.09,.032],[-.1,.022],[-.1,-.02],[-.088,-.03],[.034,-.03]],.003,.004,2),cream,s*.043,0,0));
   add(mesh(cyl(.0285,.0305,.006,32),dark,s*.0485,.001,-.012,0,0,-s*PI/2),mesh(torus(.0285,.0028,32),brass,s*.0515,.001,-.012,0,PI/2),mesh(new THREE.ExtrudeGeometry(badge,{depth:.003,bevelSize:.0022,bevelThickness:.0022,bevelSegments:2,curveSegments:5}),amber,s*.0525,-.005,-.012,0,s*PI/2,0,.92));
   for(let i=0;i<3;i++)add(mesh(rbox(.006,.0075,.04,.003),ink,s*.0475,.016-i*.0145,-.072));
   for(const z of[-.118,-.176])screw(s*.043,.026,z,s),screw(s*.043,-.022,z,s);add(mesh(rbox(.006,.036,.03,.004),steel,s*.0425,.001,-.147))}
  add(mesh(rbox(.066,.062,.012,.008),steel,0,.002,.079),mesh(cylZ(.018,.021,.014,28),red,0,.002,.09),mesh(rbox(.03,.0075,.008,.003),cream,0,.002,.0975,0,0,.6));for(const x of[-.025,.025])for(const y of[-.021,.025])add(mesh(ball(.0042,8),brass,x,y,.0855));   // back plate, igniter knob
  // --- grip, trigger, guard
  add(mesh(side([[-.018,-.03],[.034,-.03],[.034,-.055],[.05,-.12],[.046,-.136],[.006,-.14],[-.002,-.13],[-.01,-.07]],.026,.009),ink));
  for(let i=0;i<5;i++)add(mesh(rbox(.047,.0085,.05,.004),red,0,-.062-i*.0148,.018+i*.0042,.2));
  add(mesh(rbox(.044,.013,.06,.006),brass,0,-.145,.028,.05),mesh(tube([[0,-.05,-.026],[0,-.09,-.03],[0,-.103,-.056],[0,-.09,-.084],[0,-.05,-.09]],.0062,18),steel));
  // --- fore grip: a fat cream-ringed handle hanging under the heat shield
  add(mesh(lathe([[0,-.088],[.016,-.087],[.0215,-.078],[.0195,-.064],[.0215,-.05],[.0195,-.036],[.0215,-.022],[.017,-.006],[.017,.01],[0,.01]],24),red,0,-.032,-.262,.16),mesh(torus(.0205,.0038,24),brass,0,-.042,-.2635,PI/2+.16),mesh(rbox(.034,.022,.05,.007),dark,0,-.03,-.262));
  // --- heat shield: real holes, two clamps, and the thin gas pipe that feeds the pilot
  add(mesh(perforated(THREE,.0455,.0045,-.2,-.408,9,5),steel,0,AY,0),mesh(turn([[.03,.19],[.05,.19],[.053,.195],[.053,.21],[.049,.215],[.03,.215]]),dark,0,AY,0),mesh(turn([[.03,.398],[.049,.398],[.0525,.403],[.0525,.42],[.047,.427],[.03,.427]]),dark,0,AY,0),mesh(torus(.053,.003,36),brass,0,AY,-.2025),mesh(torus(.0525,.003,36),brass,0,AY,-.4115));
  add(mesh(tube([[-.034,-.02,-.19],[-.05,-.022,-.215],[-.052,-.02,-.3],[-.054,-.016,-.4],[-.064,-.018,-.44],[-.071,-.002,-.456]],.0056,18),brass),mesh(rbox(.018,.018,.016,.004),dark,-.05,-.018,-.3));
  // --- flared nozzle in heat-blued steel, dark throat, pilot cup with two spark pins
  const blued=new THREE.MeshStandardMaterial({map:X.heat,roughness:.3,metalness:.72});
  const noz=bake(group(mesh(turn([[.033,.42],[.034,.44],[.0365,.46],[.047,.485],[.063,.51],[.0735,.527]],40),blued),mesh(turn([[.0725,.523],[.0785,.527],[.0805,.536],[.078,.545],[.071,.547],[.066,.542]],40),steel),mesh(torus(.0385,.0035,36),brass,0,0,-.437)));noz.position.y=AY;
  add(mesh(turn([[.066,.543],[.053,.516],[.037,.49],[.026,.468],[0,.466]],36),ink,0,AY,0));
  const pc=new THREE.Group();pc.position.set(-.072,AY+.016,-.462);pc.rotation.set(-.6,0,.22);pc.add(mesh(lathe([[.0075,-.026],[.0125,-.022],[.0125,-.012],[.0155,-.004],[.0185,.008],[.0155,.0095],[.011,.001],[0,0]],22),brass),mesh(torus(.0135,.0028,22),dark,0,-.013,0,PI/2));
  for(const q of[-1,1])pc.add(mesh(cyl(.0046,.0046,.018,10),cream,q*.0205,-.004,.004),mesh(tube([[q*.0205,.004,.004],[q*.0205,.018,.002],[q*.0115,.023,0]],.0018,5),steel));add(pc,mesh(rbox(.03,.018,.014,.005),dark,-.054,AY-.004,-.436));
  // --- cradle: two saddles the bottle rests in
  for(const z of[-.002,-.135])add(mesh(rbox(.088,.024,.026,.008),dark,0,.06,z));
  add(mesh(cyl(.0125,.015,.018,8),brass,-.052,.018,-.171,0,0,1.1));
  const g=bake(st),u=g.userData;g.add(noz);u.noz=noz;
  // --- inner barrel and throat ring: own material, because it heats up
  u.hot=new THREE.MeshStandardMaterial({color:0x57493f,roughness:.5,metalness:.5,emissive:0xff4a0a,emissiveIntensity:0});
  g.add(bake(group(mesh(cylZ(.031,.031,.225,28),u.hot,0,AY,-.305),...[0,1,2,3,4].map(i=>mesh(torus(.0315,.003,14,4),u.hot,0,AY,-.225-i*.04)),mesh(turn([[.03,.4755],[.0445,.5005],[.047,.504],[.031,.477]],36),u.hot,0,AY-.0005,.0005))));
  // --- the bottle: red enamel, cream domed caps, hazard band, seams, gauge in the rear cap. One loose piece, swapped on a reload
  const hz=new THREE.MeshPhysicalMaterial({map:X.hazard,roughness:.42,clearcoat:.5,clearcoatRoughness:.3}),tk=new THREE.Group(),K=(...m)=>tk.add(...m);
  K(mesh(turn([[TR-.004,-.052],[TR,-.047],[TR,-.012],[TR+.0022,-.0095],[TR,-.007],[TR,.142],[TR-.004,.147]],36),red),mesh(cylZ(TR+.0016,TR+.0016,.044,40),hz,0,0,-.068),mesh(torus(TR+.001,.0032,40),dark,0,0,-.045),mesh(torus(TR+.001,.0032,40),dark,0,0,-.091));
  K(mesh(turn([[TR-.002,.136],[TR+.005,.139],[TR+.0055,.152],[TR+.001,.166],[TR-.012,.182],[TR-.032,.192],[0,.195]],36),cream),mesh(turn([[0,-.07],[.044,-.0705],[.053,-.069],[TR,-.063],[TR+.0055,-.054],[TR+.005,-.041],[TR-.002,-.038]],36),cream),mesh(cylZ(.012,.018,.018,20),brass,0,0,-.2),mesh(ball(.0145,14),brass,-.004,0,-.209));
  K(mesh(turn([[.036,-.066],[.0465,-.069],[.0485,-.077],[.0455,-.083],[.0405,-.083],[.039,-.078],[.036,-.076]].reverse(),44),brass));for(let i=0;i<8;i++){const a=(i+.5)/8*PI*2;K(mesh(ball(.0036,8),brass,Math.cos(a)*.0555,Math.sin(a)*.0555,.0668))}
  // valve on the left shoulder: brass neck and a spoked amber hand wheel that spins open while you fire
  const VA=.72,VZ=-.115,sh=new THREE.Group();sh.rotation.z=VA;sh.add(mesh(lathe([[0,-.004],[.019,-.004],[.019,.003],[.0125,.007],[.0125,.018],[0,.018]],20),brass,0,TR,VZ));K(sh);
  // fuel window: a brass-framed slot in the enamel with glowing fuel behind it
  const WA=1.0,WZ=0,wn=new THREE.Group();wn.rotation.z=WA;wn.add(mesh(rbox(.024,.01,.074,.0049,2),brass,0,TR-.0005,WZ),mesh(rbox(.0155,.006,.064,.0029,2),ink,0,TR+.0022,WZ));K(wn);
  K(mesh(rbox(.034,.01,.016,.004),dark,0,TR+.003,.034),mesh(rbox(.008,.018,.012,.003),cream,-.012,TR+.013,.034),mesh(rbox(.008,.018,.012,.003),cream,.012,TR+.013,.034),mesh(rbox(.012,.022,.012,.004),dark,0,TR+.009,-.135),mesh(ball(.0062,12),amber,0,TR+.0235,-.135));   // sights
  const tank=bake(tk);tank.add(mesh(new THREE.CircleGeometry(.0415,40),new THREE.MeshStandardMaterial({map:X.dial,roughness:.45,emissive:0xffffff,emissiveMap:X.dial,emissiveIntensity:.2}),0,0,.0765));tank.children.at(-1).castShadow=false;
  u.needle=bake(group(mesh(rbox(.0052,.034,.003,.0014,1),red,0,.0115,0),mesh(ball(.0075,14),dark,0,0,0,0,0,0,[1,1,.6])));u.needle.position.z=.0795;tank.add(u.needle);
  const wg=new THREE.Group();wg.rotation.z=VA;u.wheel=bake(group(mesh(torus(.0235,.006,28),amber,0,0,0,PI/2),mesh(rbox(.044,.006,.0075,.0025,1),amber),mesh(rbox(.0075,.006,.044,.0025,1),amber),mesh(ball(.0082,12),amber,0,.0015,0)));u.wheel.position.set(0,TR+.021,VZ);wg.add(u.wheel);tank.add(wg);
  const fg=new THREE.Group();fg.rotation.z=WA;u.fuel=mesh(k.cap(.0052,.05,10).rotateX(PI/2).translate(0,0,-.03),mat(0xff9a1c,{emissive:0xff7a08,glow:1.3,rough:.2}),0,TR+.0032,WZ+.03);u.fuel.castShadow=false;fg.add(u.fuel);tank.add(fg);
  tank.position.set(0,TY,0);g.add(tank);u.tank=tank;
  // --- fat ribbed hose from the bottle's nose down into the burner, on the side the player sees
  const hp=[[-.006,TY,-.208],[-.02,TY-.004,-.232],[-.052,TY-.02,-.238],[-.068,TY-.055,-.215],[-.064,.026,-.182],[-.045,.012,-.165]],hc=new THREE.CatmullRomCurve3(hp.map(p=>new V(...p))),hs=new THREE.Group(),z=new V(0,0,1);hs.add(mesh(tube(hp,.0092,18),ink));
  for(let i=1;i<15;i++){const t=i/15,r=mesh(torus(.0092,.003,12,4),ink);r.position.copy(hc.getPointAt(t));r.quaternion.setFromUnitVectors(z,hc.getTangentAt(t));hs.add(r)}
  u.hose=bake(hs);g.add(u.hose);
  // --- pilot flame: two clay tongues, unlit and bright, painted from white heart to red tip
  const tongue=(cols,r,h)=>{const q=lathe([[0,0],[r*.62,h*.05],[r,h*.22],[r*.86,h*.42],[r*.5,h*.68],[r*.2,h*.88],[0,h]],14),p=q.attributes.position,c=new Float32Array(p.count*3),a=new THREE.Color(),b=new THREE.Color();for(let i=0;i<p.count;i++){const y=p.getY(i)/h*(cols.length-1),n=Math.min(cols.length-2,y|0);a.setHex(cols[n]).lerp(b.setHex(cols[n+1]),y-n).toArray(c,i*3)}q.setAttribute('color',new THREE.BufferAttribute(c,3));return q};
  const fm=new THREE.MeshBasicMaterial({vertexColors:true});fm.color.setScalar(1.7);const heart=tongue([0xfff6c8,0xfff0b0,0xffd050],.0095,.036);heart.translate(0,0,.0062);u.fa=k.bake(group(new THREE.Mesh(tongue([0x4a96ff,0xffa51e,0xff7410,0xe8330c],.0145,.066),fm),new THREE.Mesh(heart,fm)));u.fa.children[0].castShadow=false;
  u.pilot=new THREE.Group();u.pilot.add(u.fa);u.pilot.position.set(-.073,AY+.02,-.464);g.add(u.pilot);
  u.heat=0;u.nd=1;u.nv=0;u.ang=0;u.lit=1;u.muzzle=new V(0,AY,-.56);u.sight=new V(0,TY+TR+.026,0);return g},
 anim(g,s,dt){const u=g.userData,F=s.fire,R=s.reload,on=R>=0,d=Math.min(dt||0,.05),t=s.t,go=Math.max(F,s.spin*.6);
  u.heat+=((F>.02?1:0)-u.heat)*(1-Math.exp(-d*(F>.02?1.1:.55)));if(!u.woke){u.woke=1;u.heat=F>.02?.85:0;u.nd=s.ammo}          // steel heats in a second, cools in two
  u.hot.emissiveIntensity=u.heat*u.heat*3.4*(1+.12*Math.sin(t*31))+.5*F;
  const n=1+.05*F+.012*go*Math.sin(t*90);u.noz.scale.set(n,n,1);u.noz.position.z=.006*F;                                       // the bell swells and shudders
  u.ang+=d*(go*10+(on?-14*ez(R,.62,.7)*(1-ez(R,.86,.95)):0));u.wheel.rotation.y=u.ang;                                         // hand wheel opens
  // reload: the empty bottle pops its cradle and is thrown up and back, a full one slams down from the front
  const out=on?ez(R,.12,.34):0,inn=on?ez(R,.44,.62):0,T=u.tank,fresh=on&&R>.4;T.visible=!(on&&R>.35&&R<.43);
  if(on&&!fresh){T.position.set(-.05*out,TY+.3*out,.05*out);T.rotation.set(.9*out,0,1.6*out)}else if(on){const q=1-inn;T.position.set(0,TY+.24*q,-.1*q);T.rotation.set(-.5*q,0,-.5*q)}
  else{T.position.set(0,TY+.0012*go*Math.sin(t*77),.004*F);T.rotation.set(0,0,.006*go*Math.sin(t*61))}
  const b=1+.012*F+(on?.05*Math.sin(cl((R-.6)/.14)*Math.PI):0);T.scale.set(b,b,1);
  const h=1+.06*go*Math.sin(t*44);u.hose.scale.set(h,1,1);u.hose.visible=!on||R<.13||R>.66;
  // fuel gauge: springy needle that trembles under pressure
  const want=fresh?ez(R,.66,.92):on?s.ammo*(1-out):s.ammo;u.nv+=((want-u.nd)*220-u.nv*15+go*Math.sin(t*120)*5)*d;u.nd+=u.nv*d;if(!d||Math.abs(u.nd-.5)>1)u.nd=want,u.nv=0;u.needle.rotation.z=2.215-4.43*u.nd;const lv=Math.max(.02,Math.min(1,u.nd));u.fuel.scale.set(1,1,lv);u.fuel.visible=u.nd>.03;
  // pilot flame: never still, leaps toward the jet, blown out by a reload and relit with a pop
  const lit=on?(R<.14?1-R/.14:R>.86?1+1.4*Math.sin(cl((R-.86)/.14)*Math.PI):0):1,w=.5*Math.sin(t*11)+.3*Math.sin(t*23.7)+.2*Math.sin(t*41);u.pilot.visible=lit>.02;
  if(lit>.02){const L=lit*(1+.17*w+.55*F),W=Math.sqrt(lit)*(1-.07*w+.15*F);u.fa.scale.set(W,L,W);u.pilot.rotation.set(-.5-.75*F+.07*Math.sin(t*7.3),0,.12+.12*Math.sin(t*9.1)+.06*w)}},
 // a roaring gas burner: soft overlapping breaths that melt into one roar while held, crackle on top; the first shot after a pause is a deep "FWOOMP"
 fire(v){const n=performance.now(),first=n-ignite>280,j=.9+Math.random()*.2;ignite=n;
  v.noise({type:'lowpass',f:620*j,f2:300,q:.7,t:.34,g:.4,a:.045}).noise({f:1500*j,f2:720,q:.55,t:.26,g:.3,a:.03}).noise({type:'highpass',f:1800*j,f2:2600,t:.26,g:.3,a:.03})          // belly, throat, and the hiss of gas that small loudspeakers can play
   .tone({type:'sawtooth',f:62*j,f2:48,t:.26,g:.12,a:.03,drive:.5,lp:260,fm:{f:27,d:14}});
  if(Math.random()<.55)v.noise({f:2400+Math.random()*2600,q:5,t:.018,g:.3,delay:Math.random()*.1});                           // spit and crackle
  if(first)v.noise({type:'highpass',f:5200,t:.02,g:.4}).noise({f:260,f2:1500,q:.8,t:.22,g:.7,a:.05,delay:.015}).tone({f:150,f2:52,t:.3,g:.7,a:.012}).thump(.85,105,.26,.02)},
 // hiss as the bottle unscrews, hollow tin knock, new bottle lands, valve squeaks round, spark clicks twice and the pilot catches
 reloadSound(v){v.noise({type:'highpass',f:3600,f2:6500,t:.32,g:.2,delay:.12}).tone({type:'triangle',f:420,f2:360,t:.14,g:.18,delay:.24}).noise({f:900,q:3,t:.05,g:.4,delay:.24})
  .tone({type:'triangle',f:240,f2:205,t:.26,g:.34,delay:1.22}).tone({f:633,f2:600,t:.16,g:.1,delay:1.22}).noise({f:1300,q:1.5,t:.05,g:.5,delay:1.22}).thump(.7,125,.14,1.22);
  for(let i=0;i<3;i++)v.tone({type:'triangle',f:1150+i*130,f2:1400+i*130,t:.06,g:.05,delay:1.38+i*.09});
  for(const q of[1.66,1.75])v.noise({f:5200,q:4,t:.012,g:.5,delay:q});v.noise({f:380,f2:1300,q:.8,t:.2,g:.42,a:.03,delay:1.78}).thump(.35,120,.14,1.79)}};
