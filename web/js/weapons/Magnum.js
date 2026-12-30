// Magnum: a fat blue-steel six-shooter. The cylinder turns one chamber per shot, the hammer slams and cocks itself again; when it is empty the hammer stays down.
const STEP=Math.PI/3,clamp01=x=>x<0?0:x>1?1:x,ease=(t,a,b)=>{t=clamp01((t-a)/(b-a));return t*t*(3-2*t)},back=t=>{t=clamp01(t)-1;return 1+2.9*t*t*t+1.9*t*t};
const BLUE=0x34578f,DEEP=0x1f3357,CREAM=0xffe9c4,BRASS=0xf2b445;
let engraved=null;
/** Scrollwork for the cylinder's rear band: one square tile per chamber, brass laid into blue steel. */
function engraving(k){if(engraved)return engraved;
 const draw=(bg,line,edge)=>(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.lineCap='round';
  const strokes=()=>{for(const m of[-1,1]){g.beginPath();for(let i=0;i<=40;i++){const a=i/40*Math.PI*2.9,r=w*(.155-.128*i/40);g[i?'lineTo':'moveTo'](w/2+m*(w*.27-Math.cos(a)*r),h/2+Math.sin(a)*r*1.25)}g.stroke();
    g.beginPath();g.moveTo(w/2+m*w*.115,h/2);g.quadraticCurveTo(w/2+m*w*.13,h*.26,w/2+m*w*.33,h*.22);g.stroke();g.beginPath();g.moveTo(w/2+m*w*.115,h/2);g.quadraticCurveTo(w/2+m*w*.13,h*.74,w/2+m*w*.33,h*.78);g.stroke()}
   g.beginPath();g.moveTo(w/2,h*.24);g.lineTo(w*.585,h/2);g.lineTo(w/2,h*.76);g.lineTo(w*.415,h/2);g.closePath();g.stroke()};
  g.strokeStyle=edge;g.lineWidth=w*.062;strokes();g.strokeStyle=line;g.lineWidth=w*.036;strokes();g.fillStyle=line;g.fillRect(0,h*.055,w,h*.05);g.fillRect(0,h*.895,w,h*.05);
  g.fillStyle=edge;for(const x of[0,w]){g.beginPath();g.ellipse(x,h*.5,w*.075,h*.2,0,0,7);g.fill()}};
 const o={repeat:[1,1]},map=k.canvasTex(256,256,draw('#3a5f9b','#ffc862','#16233f'),o),bump=k.canvasTex(256,256,draw('#808080','#ffffff','#101010'),{...o,linear:true});
 return engraved=new k.THREE.MeshStandardMaterial({map,bumpMap:bump,bumpScale:1.2,metalness:.55,roughness:.3})}
export default {id:'Magnum',name:'Magnum',desc:'Six slow, heavy shots\na headshot ends it',tier:1,cls:'pistol',
 auto:false,aim:'sight',recoil:[4.2,.5],rpm:160,damage:68,head:2.2,mag:6,reload:1.8,equip:.3,spread:.6,pellets:1,knock:2.6,range:90,falloff:[35,90,.6],
 proj:{kind:'hitscan',color:0xffb84a},
 hip:[.168,-.166,-.315],hipRot:[.035,.09,-.05],adsDist:.33,zoom:.85,kick:2.6,
 build(k){const {THREE,cyl,cylZ,ball,lathe,star,mesh,mat,glow,group,bake}=k,g=new THREE.Group(),PI=Math.PI;
  const rbox=(w,h,d,r,seg=1)=>k.rbox(w,h,d,r,seg),torus=(R,r,n=36)=>new THREE.TorusGeometry(R,r,7,n),tube=(p,r,n=18,q=5)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(a=>new THREE.Vector3(...a))),n,r,q);   // leaner than the kit's: small parts
  const blue=mat(BLUE,{rough:.24,metal:.6,clear:.7}),deep=mat(DEEP,{rough:.4,metal:.5}),cream=mat(CREAM,{rough:.38,clear:.7}),brass=mat(BRASS,{rough:.24,metal:.72}),bright=mat(0xc3cddb,{rough:.26,metal:.7}),dark=mat(0x12151c,{rough:.7}),red=mat(0xff4a35,{rough:.35,glow:.45});
  // soft(): share normals between neighbouring faces that meet at less than about 50 degrees, so rolled edges look moulded and not cut
  const soft=e=>{const P=e.attributes.position,M=e.attributes.normal,A=M.array.slice(),by=new Map();for(let i=0;i<P.count;i++){const q=[P.getX(i),P.getY(i),P.getZ(i)].map(v=>Math.round(v*2e4)).join();(by.get(q)||by.set(q,[]).get(q)).push(i)}
   for(const l of by.values())for(const i of l){let x=0,y=0,z=0;for(const j of l){const a=j*3,b=i*3;if(A[a]*A[b]+A[a+1]*A[b+1]+A[a+2]*A[b+2]>.64){x+=A[a];y+=A[a+1];z+=A[a+2]}}const n=Math.hypot(x,y,z)||1;M.setXYZ(i,x/n,y/n,z/n)}return e};
  // side(): a side view drawn as [forward, up], given thickness along x with soft rolled edges
  const side=(sh,depth,bt,bs=bt,seg=4)=>{const e=new THREE.ExtrudeGeometry(sh,{depth,bevelEnabled:true,bevelThickness:bt,bevelSize:bs,bevelSegments:seg,curveSegments:6});e.translate(0,0,-depth/2);e.rotateY(PI/2);return soft(e)};
  const spline=p=>{const s=new THREE.Shape();s.moveTo(...p[0]);s.splineThru([...p.slice(1),p[0]].map(a=>new THREE.Vector2(...a)));return s},poly=(p,S=THREE.Shape)=>{const s=new S();p.forEach((a,i)=>s[i?'lineTo':'moveTo'](...a));s.closePath();return s};
  const zl=(p,n=36)=>lathe(p,n).rotateX(-PI/2),AX=.042,BORE=.066;   // zl: lathe along the barrel, [radius, forward]
  // ---- frame: one solid piece with a window for the cylinder
  const fr=poly([[-.018,-.012],[-.027,-.006],[-.033,.004],[-.0345,.014],[-.032,.024],[-.026,.034],[-.019,.044],[-.0135,.055],[-.0105,.067],[-.0085,.079],[-.004,.087],[.004,.091],[.13,.091],[.136,.085],[.136,.012],[.122,-.006],[.05,-.012]]);
  fr.holes.push(poly([[.021,-.001],[.111,-.001],[.111,.084],[.021,.084]],THREE.Path));
  const st=[];const add=(...m)=>st.push(...m);
  add(mesh(side(fr,.02,.011,.0055,5),blue));
  add(mesh(rbox(.0115,.05,.02,.003),dark,0,.064,.0125,-.32));                                                                                          // the slot the hammer lives in
  add(mesh(zl([[0,-.022],[.014,-.021],[.027,-.015],[.0365,-.005],[.0412,.006],[.0415,.014],[.039,.0185],[0,.0185]]),blue,0,AX,0));          // domed recoil shield
  add(mesh(torus(.0405,.0022,40),brass,0,AX,-.0165));
  // ---- barrel: heavy, with a full lug below and a vented rib on top
  add(mesh(zl([[.02,.13],[.0285,.132],[.0295,.137],[.0285,.146],[.0245,.15],[.0238,.262],[.0275,.268],[.0285,.274],[.0285,.296],[.0265,.302],[.021,.3045],[.0145,.3035],[.0125,.299],[.012,.27]]),blue,0,BORE,0));
  add(mesh(cylZ(.0128,.0128,.004),dark,0,BORE,-.284),mesh(torus(.0285,.0026,40),brass,0,BORE,-.2705),mesh(torus(.0288,.0024,40),brass,0,BORE,-.1475));
  add(mesh(side(poly([[.134,.018],[.134,.056],[.262,.056],[.262,.04],[.25,.027],[.232,.018]]),.022,.007,.005),blue));
  add(mesh(rbox(.0165,.0075,.158,.003),deep,0,.0985,-.208));for(let i=0;i<6;i++)add(mesh(rbox(.012,.012,.011,.002),blue,0,.092,-.142-i*.0265));
  for(let i=0;i<13;i++)add(mesh(rbox(.0125,.0018,.0035,.0008,1),blue,0,.1026,-.14-i*.0105));                                                        // anti-glare ridges on the rib
  // sights
  add(mesh(side(poly([[.262,.1],[.294,.1],[.29,.113],[.284,.115]]),.004,.0018),deep),mesh(rbox(.0062,.0085,.0025,.001),red,0,.1115,-.2655,-.35));
  add(mesh(rbox(.036,.008,.022,.003),deep,0,.099,-.012));for(const m of[-1,1])add(mesh(rbox(.0115,.013,.009,.0025),deep,m*.0115,.1075,-.007),mesh(ball(.0023,10),cream,m*.0115,.1095,-.0022));
  // ---- grip: two cream panels on a steel strap
  const gp=spline([[.014,-.012],[.012,-.036],[.001,-.066],[-.006,-.098],[-.018,-.113],[-.046,-.108],[-.052,-.092],[-.042,-.06],[-.03,-.03],[-.022,-.008],[-.004,-.004]]);
  add(mesh(side(gp,.013,.003,.0165),blue),mesh(side(gp,.018,.0165,.013,5),cream));
  for(const m of[-1,1]){add(mesh(cyl(.0105,.0115,.005,28),brass,m*.0262,-.026,.0065,0,0,-m*PI/2),mesh(k.extrude(star(.0072,.0034,5),.002,.0006,1),blue,m*.0292,-.026,.0065,0,PI/2));
   for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){if(Math.abs(i)+Math.abs(j)>4)continue;add(mesh(new THREE.ConeGeometry(.0044,.0034,4),brass,m*.0265,-.0705+(i-j)*.0044,.0225-(i-j)*.0014+(i+j)*.0034,0,0,-m*PI/2))}}
  add(mesh(rbox(.03,.008,.042,.004),brass,0,-.1295,.034,.12));                                                                                          // brass butt plate
  // ---- trigger guard, screws, latch, inlay
  add(mesh(tube([[0,-.008,-.1],[0,-.03,-.096],[0,-.049,-.078],[0,-.053,-.052],[0,-.044,-.028],[0,-.03,-.014]],.0062,24,10),blue));
  for(const m of[-1,1]){for(const[y,z]of[[-.002,-.126],[.016,.006]])add(mesh(cyl(.0052,.0058,.003,18),brass,m*.0238,y,z,0,0,-m*PI/2),mesh(rbox(.0012,.0072,.0014,.0004,1),dark,m*.0255,y,z,.6));
   const sc=(z,y,r,d,n=1.6)=>{const p=[];for(let i=0;i<=14;i++){const a=i/14*PI*2*n*.6,q=r*(1-.82*i/14);p.push([m*.0186,y+Math.sin(a)*q*d,z+Math.cos(a)*q])}return tube(p,.00135,20)};
   add(mesh(tube([[m*.0186,.0275,-.142],[m*.0186,.047,-.165],[m*.0186,.0275,-.19],[m*.0186,.047,-.215],[m*.0186,.036,-.238]],.00135,28),brass));
   for(const[z,y,d]of[[-.1615,.033,-1],[-.189,.0415,1],[-.2135,.033,-1]])add(mesh(sc(z,y,.0082,d),brass))}
  add(mesh(rbox(.012,.016,.021,.005,2),brass,-.0355,.0305,.007,0,-.35,.35));for(let i=0;i<3;i++)add(mesh(rbox(.002,.0125,.002,.0008),dark,-.0418+i*.0011,.0315,.0035+i*.0045,0,-.35,.35));   // cylinder latch
  add(mesh(rbox(.019,.034,.006,.003,2),brass,0,.0125,.0385,-.06),mesh(cyl(.0052,.0056,.003,16),blue,0,.017,.042,PI/2-.06),mesh(rbox(.0075,.0014,.0012,.0004),dark,0,.017,.0437,0,0,.5));       // brass plate on the back, the part nearest your eye
  g.add(bake(group(...st)));
  // ---- cylinder: turns about its own axis, hangs on a crane that swings out to the left
  const R=.0385,L0=.024,L1=.107,fl=new THREE.Shape(),N=72;
  for(let i=0;i<N;i++){const a=i/N*PI*2,c=Math.cos((a-PI/6)*6-PI*0),d=Math.max(0,(c-.25)/.75),r=(R-.0004)-.0095*Math.sin(d*PI/2)**1.2;fl[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r)}fl.closePath();
  for(let i=0;i<6;i++){const h=new THREE.Path();for(let j=0;j<=16;j++)h[j?'lineTo':'moveTo'](Math.sin(i*STEP)*.024+Math.cos(j/8*PI)*.0078,Math.cos(i*STEP)*.024-Math.sin(j/8*PI)*.0078);fl.holes.push(h)}
  const drum=[mesh(k.extrude(fl,.048,.0016,1),blue,0,0,-(L1-.0256)),mesh(cylZ(.0285,.0285,.006,36),blue,0,0,-.062)];
  const band=new THREE.CylinderGeometry(R,R,.03,72,1,true);{const uv=band.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*6)}band.rotateX(-PI/2);
  drum.push(mesh(band,engraving(k),0,0,-(L0+.0165)),mesh(zl([[0,L0-.001],[.0368,L0-.001],[R,L0+.0015]],48),blue),mesh(torus(R-.0004,.0019,48),brass,0,0,-.0572),mesh(torus(R-.001,.0019,48),brass,0,0,-L0-.0012));
  drum.push(mesh(cylZ(.0045,.0045,.05,12),brass,0,0,-.125),mesh(cylZ(.0062,.0055,.012),brass,0,0,-.152));
  const spin=bake(group(...drum)),shells=[];for(let i=0;i<6;i++){const x=Math.sin(i*STEP)*.024,y=Math.cos(i*STEP)*.024;shells.push(mesh(cylZ(.0074,.0074,.05,16),brass,x,y,-.045),mesh(cylZ(.0098,.0098,.0035,20),brass,x,y,-.0205))}
  const rounds=bake(group(...shells));spin.add(rounds);
  const PX=-.018,PY=-.001,crane=new THREE.Group();crane.position.set(PX,PY,0);spin.position.set(-PX,AX-PY,0);crane.add(spin,mesh(rbox(.011,.046,.007,.003),blue,.009,.021,-.1115,0,0,-.4));g.add(crane);
  // ---- hammer: pivots low in the frame, big thumb spur with ridges
  const ham=[mesh(side(spline([[.009,-.004],[.013,.016],[.014,.036],[.008,.045],[-.004,.047],[-.012,.044],[-.009,.03],[-.008,.014],[-.008,-.004]]),.006,.003,.002),bright),
   mesh(side(spline([[.004,.0445],[-.009,.0475],[-.02,.0545],[-.0295,.0575],[-.0325,.0545],[-.0265,.0475],[-.0165,.0405],[-.004,.0385]]),.011,.0035,.0015),brass)];
  for(let i=0;i<4;i++)ham.push(mesh(rbox(.0135,.0026,.0022,.0009),dark,0,.0533+i*.0022,.0135+i*.0042,-.5));ham.push(mesh(cyl(.006,.006,.016,16),brass,0,.012,.0005,0,0,PI/2));
  const hammer=bake(group(...ham));hammer.position.set(0,.043,.012);g.add(hammer);
  const trig=mesh(tube([[0,.006,0],[0,-.008,-.0035],[0,-.02,-.001],[0,-.03,.006]],.0046,16),brass,0,-.01,-.052,0,0,0,[1.5,1,1]);g.add(trig);
  const gap=mesh(torus(.017,.006,24),glow(0xffb040,5),0,BORE,-.1115);gap.castShadow=false;gap.visible=false;g.add(gap);                                   // fire spits from the gap in front of the cylinder
  g.userData.muzzle=new THREE.Vector3(0,BORE,-.306);g.userData.sight=new THREE.Vector3(0,.1145,0);
  g.userData.m={spin,crane,rounds,hammer,trig,gap,t:9,step:0,ang:0,vel:0,last:0};return g},
 anim(g,s,dt){const m=g.userData.m,d=Math.min(dt||0,.033),r=s.reload??-1;
  if(s.fire>.6&&s.fire>m.last+.15){m.t=0;m.step++}m.last=s.fire;m.t+=d;
  // the turn: a stiff spring that clicks past the next chamber and settles
  const goal=(m.t>.09?m.step:Math.max(0,m.step-1))*STEP;m.vel+=((goal-m.ang)*1100-m.vel*32)*d;m.ang+=m.vel*d;
  let open=0,turn=0,out=0,seen=true;
  if(r>=0){open=back(clamp01((r-.04)/.12))*(1-ease(r,.76,.85));turn=(ease(r,.1,.5)*2+ease(r,.55,1)*3)*Math.PI*2;out=r<.5?ease(r,.17,.3):1-ease(r,.52,.68);seen=r<.3||r>.52}
  m.crane.rotation.z=open*1.9;m.spin.rotation.z=-(m.ang+turn);m.rounds.position.z=out*.06;m.rounds.visible=seen;
  const cock=r>=0?ease(r,.86,.95):s.ammo===0?0:back((m.t-.1)/.14);m.hammer.rotation.x=-.12+cock*.72;
  m.trig.rotation.x=-Math.max(s.fire,(s.spin||0)*.6)*.45;
  m.gap.visible=s.fire>.35;if(m.gap.visible)m.gap.scale.setScalar(.8+s.fire*.9)},
 // a door kicked in: crack, bark, chest thump, long low roll, then the hammer clicking back
 fire(v){v.noise({type:'highpass',f:2600,t:.035,g:.85}).noise({f:1500,f2:260,q:.5,t:.16,g:.95}).tone({type:'sawtooth',f:410,f2:46,t:.17,g:.5,drive:.8,lp:1500}).tone({type:'square',f:190,f2:38,t:.24,g:.28,drive:.5,lp:600})
   .thump(1.25,112,.3).thump(.6,62,.46,.02).noise({type:'lowpass',f:900,f2:90,t:.62,g:.42,delay:.03}).noise({f:700,f2:300,q:.7,t:.14,g:.2,delay:.115})
   .noise({f:3900,q:5,t:.02,g:.26,delay:.12}).tone({type:'triangle',f:1900,f2:1300,t:.025,g:.1,delay:.12}).noise({f:2500,q:6,t:.03,g:.34,delay:.19}).tone({type:'triangle',f:1150,f2:820,t:.04,g:.14,delay:.19})},
 reloadSound(v){v.noise({f:2400,q:5,t:.03,g:.35,delay:.09}).tone({type:'triangle',f:900,f2:640,t:.05,g:.15,delay:.09});
  for(let i=0;i<6;i++)v.tone({type:'sine',f:2900+(i*37%5)*310,t:.11,g:.07,delay:.42+i*.045}).noise({f:3200,q:7,t:.014,g:.16,delay:.95+i*.045});
  v.noise({f:1700,q:3,t:.05,g:.55,delay:1.5}).tone({type:'triangle',f:620,f2:300,t:.07,g:.26,delay:1.5}).thump(.4,170,.08,1.5)}};
