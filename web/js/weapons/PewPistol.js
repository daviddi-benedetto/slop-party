// Pew Pistol: the starter, a 1950s dream car you can shoot. Red-over-cream bodywork, brass trim, tail fins whose lights face the player,
// a dashboard of 12 lamps (one per shot), a red-hot coil behind a jet-intake nose. The whole top half slams back with every shot.
const AY=.054,HOT=0xff3a22,BRASS=0xf0ad42,LEAN=.5;                                // AY = height of the barrel line above the grip
// bodywork stations, rear to front: [forward, half width, bottom, top, squareness]
const TOP=[[-.0865,.008,.043,.05,2],[-.085,.027,.031,.0565,2.6],[-.077,.036,.0235,.0625,3],[-.052,.0395,.021,.0815,3.2],[-.034,.0405,.02,.0895,3.3],[0,.041,.02,.0915,3.3],[.06,.0405,.02,.0905,3.3],[.11,.038,.022,.0865,3],[.134,.0345,.0265,.081,2.8],[.142,.026,.034,.073,2.4],[.1435,.006,.05,.057,2]];
const LOW=[[-.071,.01,.006,.016,2],[-.068,.03,-.004,.025,2.8],[-.045,.036,-.011,.029,3],[.03,.0365,-.013,.03,3],[.1,.035,-.009,.03,3],[.146,.031,0,.031,2.8],[.16,.022,.009,.029,2.4],[.1615,.005,.017,.021,2]];
let lampMat=null;                                                                 // shared by every Pew Pistol; each lamp's colour is per instance
const c01=x=>x<0?0:x>1?1:x,ez=(x,a,b)=>{x=c01((x-a)/(b-a));return x*x*(3-2*x)};
export default {id:'PewPistol',name:'Pew Pistol',desc:'Your trusty first love\nfast red laser bolts',tier:0,cls:'pistol',
 auto:false,aim:'sight',recoil:[1.6,.35],rpm:260,damage:40,head:2,mag:12,reload:1.2,equip:.25,spread:1.2,pellets:1,knock:.6,range:180,
 proj:{kind:'bolt',color:HOT,speed:90,radius:.06,length:1,life:2,trail:{color:0xff5a30,width:.06,life:.13},
  build(k){const {lathe,torus,mesh,mat,glow,group}=k,r=mat(0x8a0a04,{emissive:0xff1a08,glow:1.7}),t=p=>lathe(p,14).rotateX(-Math.PI/2);                // a white-hot dart in a red teardrop, pushing one ring
   return group(mesh(t([[.001,.3],[.015,.24],[.02,.12],[.013,-.05],[.001,-.2]]),glow(0xffd8b4,3)),mesh(t([[.0195,.15],[.043,.04],[.046,-.04],[.033,-.2],[.001,-.5]]),r),mesh(torus(.072,.013,18),r,0,0,.02))}},
 hip:[.168,-.18,-.4],hipRot:[.045,.075,.02],adsDist:.46,zoom:.85,kick:1.15,
 build(k){const {C,THREE,cylZ,ball,mesh,group,plastic,mat,glass,bake}=k,V=THREE.Vector3,PI=Math.PI;
  const rbox=(w,h,d,r)=>k.rbox(w,h,d,r,2),torus=(R,r,n=30)=>new THREE.TorusGeometry(R,r,6,n),cap=(r,l,n=8)=>new THREE.CapsuleGeometry(r,l,3,n),tube=(p,r,n=24)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(a=>new V(...a))),n,r,5);
  const turn=(p,n=26)=>k.lathe(p,n).rotateX(-PI/2),side=(s,d,b)=>{if(Array.isArray(s))return k.extrude(s,d,b,2).rotateY(PI/2);const e=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:3,curveSegments:4});return e.translate(0,0,-d/2).rotateY(PI/2)};   // turn: [radius, forward]; side: [forward, up]
  const red=plastic(0xe0301f),cream=plastic(0xffe8c2),brass=mat(BRASS,{rough:.24,metal:.75}),dark=plastic(C.charcoal);
  const lens=new THREE.MeshStandardMaterial({color:0xb01208,emissive:0xff2408,emissiveIntensity:1.1,roughness:.22}),hot=new THREE.MeshStandardMaterial({color:0xff6a3c,emissive:0xff3a14,emissiveIntensity:1.6,roughness:.4});
  const smooth=p=>{const s=new THREE.Shape();s.moveTo(...p[0]);s.splineThru([...p.slice(1),p[0]].map(a=>new THREE.Vector2(...a)));return s};
  // moulded bodywork: a smooth skin over the stations; at(f) reads the body there, skin(f,y) is its half width at a height
  const mix=(S,t)=>{const i=Math.min(S.length-2,t|0),u=t-i,a=S[Math.max(0,i-1)],b=S[i],c=S[i+1],d=S[Math.min(S.length-1,i+2)];return b.map((_,j)=>.5*(2*b[j]+(c[j]-a[j])*u+(2*a[j]-5*b[j]+4*c[j]-d[j])*u*u+(3*b[j]-a[j]-3*c[j]+d[j])*u*u*u))};
  const loft=(S,M=32,N=32)=>{const P=[],I=[];for(let i=0;i<=M;i++){const[f,w,b,t,n]=mix(S,i/M*(S.length-1)),e=2/n,p=(x)=>Math.sign(x)*Math.abs(x)**e;for(let j=0;j<N;j++){const a=j/N*PI*2;P.push(p(Math.cos(a))*w,(b+t)/2+p(Math.sin(a))*(t-b)/2,-f)}}
   for(let i=0;i<M;i++)for(let j=0;j<N;j++){const a=i*N+j,b=i*N+(j+1)%N;I.push(a,a+N,b,b,a+N,b+N)}for(const i of[0,M]){const[f,,b,t]=mix(S,i/M*(S.length-1)),c=P.length/3;P.push(0,(b+t)/2,-f);for(let j=0;j<N;j++){const a=i*N+j,b=i*N+(j+1)%N;i?I.push(c,b,a):I.push(c,a,b)}}   // close both ends
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g};
  const at=(S,f)=>{let a=0,b=S.length-1;for(let i=0;i<22;i++){const m=(a+b)/2;mix(S,m)[0]<f?a=m:b=m}return mix(S,a)},skin=(S,f,y)=>{const[,w,b,t,n]=at(S,f),q=Math.min(.999,Math.abs((y-(b+t)/2)/((t-b)/2)));return w*(1-q**n)**(1/n)};
  // a painted panel that hugs the bodywork between two curves, its edge tucked under
  const panel=(S,m,fa,fb,lo,hi,h=.0016,M=20,N=5)=>{const P=[],I=[];for(let i=0;i<=M;i++)for(let j=0;j<=N;j++){const f=fa+(fb-fa)*i/M,y=lo(i/M)+(hi(i/M)-lo(i/M))*j/N,e=i&&j&&i<M&&j<N;P.push(m*(skin(S,f,y)+(e?h:-.002)),y,-f)}
   for(let i=0;i<M;i++)for(let j=0;j<N;j++){const a=i*(N+1)+j,b=a+N+1;m>0?I.push(a,b,a+1,a+1,b,b+1):I.push(a,a+1,b,a+1,b+1,b)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g};
  const S=[],B=[];                                                                // S slides, B stays put
  // ---- top half: red body, cream side flash in a brass spear, belt line
  S.push(mesh(loft(TOP),red));
  const lo=u=>.0335+.012*u*u,hi=u=>.0665-.013*u**1.5;
  for(const m of[-1,1]){S.push(mesh(panel(TOP,m,-.066,.112,lo,hi),cream));const q=[];for(let i=0;i<=16;i++){const u=i/16,f=-.066+.178*u;q.push([m*(skin(TOP,f,hi(u))+.0006),hi(u),-f])}for(let i=16;i>=0;i--){const u=i/16,f=-.066+.178*u;q.push([m*(skin(TOP,f,lo(u))+.0006),lo(u),-f])}
   S.push(mesh(tube([...q,q[0]],.0023,52),brass));
   for(let i=0;i<3;i++){const f=.03-i*.021,y=.051;S.push(mesh(torus(.0068,.0021,16),brass,m*(skin(TOP,f,y)+.0018),y,-f,0,PI/2),mesh(ball(.0058,8),dark,m*(skin(TOP,f,y)-.0012),y,-f))}}          // three portholes
  // ---- tail fins: swept, leaning out, brass-edged, each with a bullet tail light
  const fin=side(smooth([[.075,.004],[.03,.0115],[-.02,.019],[-.06,.0255],[-.081,.0275],[-.085,.023],[-.08,.01],[-.074,-.004],[-.045,-.008],[.02,-.006]]),.0065,.0036);
  for(const m of[-1,1]){const F=group(mesh(fin,red),mesh(tube([[0,.009,-.066],[0,.0162,-.028],[0,.0235,.022],[0,.0292,.06],[0,.0312,.08]],.0022,16),brass),
    mesh(turn([[.0098,-.0945],[.0125,-.0935],[.0132,-.087],[.0122,-.078],[.0001,-.076]],20),brass,0,.012,0),mesh(turn([[.0001,-.107],[.0042,-.1055],[.0078,-.1005],[.0098,-.0935],[.01,-.09]],18),lens,0,.012,0));F.position.set(m*.0325,.0735,0);F.rotation.z=-m*LEAN;S.push(F)}
  // ---- dashboard: a dark sloped plate between the fins with twelve brass-ringed lamps
  const dash=new THREE.Group();dash.position.set(0,.0775,.0655);dash.rotation.x=.82;dash.add(mesh(rbox(.053,.0075,.043,.0035),brass,0,-.0022,0),mesh(rbox(.048,.0075,.038,.003),dark,0,0,0));
  const spots=[];for(let r=0;r<3;r++)for(let c=0;c<4;c++){const x=(c-1.5)*.0113,z=(r-1)*.0113;spots.push([x,.0042,z]);dash.add(mesh(new THREE.TorusGeometry(.0045,.0008,5,12),brass,x,.0041,z,PI/2))}S.push(dash);
  S.push(mesh(tube([[-.0185,.0545,.0835],[-.009,.0475,.0862],[0,.0405,.0872],[.009,.0475,.0862],[.0185,.0545,.0835]],.0034,14),brass),mesh(ball(.0052,12),cream,0,.0405,.0872));   // the V badge on the boot
  // ---- hood ornament: a little brass rocket is the front sight; two brass deck strips lead the eye to it
  S.push(mesh(turn([[.0001,.133],[.0042,.124],[.0058,.112],[.0045,.096],[.0018,.084],[.0001,.083]].reverse(),16),brass,0,.1035,0),mesh(side([[.09,.084],[.118,.084],[.114,.101],[.1,.101]],.003,.0014),brass),mesh(ball(.0036,12),cream,0,.1105,-.104));
  for(const m of[-1,1]){S.push(mesh(side(smooth([[.084,.1],[.094,.1035],[.106,.1035],[.098,.0985]]),.0014,.0008),brass,m*.0062,0,0));S.push(mesh(tube([[m*.0105,.0918,.03],[m*.0105,.0922,-.02],[m*.0085,.0908,-.068],[m*.005,.0878,-.1]],.0019,18),brass))}
  // ---- lower half: cream tub, brass belt, vents, screws, wraparound bumper
  B.push(mesh(loft(LOW,24,30),cream));
  for(const m of[-1,1]){for(let i=0;i<4;i++){const f=.052+i*.0155,y=.011;B.push(mesh(cap(.0032,.013),dark,m*(skin(LOW,f,y)-.0008),y,-f,.5))}
   for(const f of[-.045,.032])B.push(mesh(cylZ(.0056,.0056,.004,16).rotateY(PI/2),brass,m*(skin(LOW,f,.01)+.0005),.01,-f),mesh(rbox(.0012,.0076,.0016,.0005),dark,m*(skin(LOW,f,.01)+.0026),.01,-f,.7))}
  B.push(mesh(tube([[-.039,.012,.03],[-.0385,.012,.058],[-.029,.012,.0765],[0,.012,.08],[.029,.012,.0765],[.0385,.012,.058],[.039,.012,.03]],.0068,34),brass));for(const m of[-1,1])B.push(mesh(ball(.0098,14),brass,m*.0175,.012,.083));
  // ---- nose: brass collar, coil chamber with cage bars, jet intake with a bullet in its mouth
  B.push(mesh(turn([[.004,.138],[.0335,.138],[.0365,.142],[.0365,.151],[.033,.155],[.0125,.156],[.0125,.2],[.032,.2],[.0355,.204],[.0355,.21],[.033,.213]]),brass,0,AY,0),mesh(cylZ(.0125,.0125,.05,16),dark,0,AY,-.178));
  for(let i=0;i<6;i++){const a=(i+.5)/6*PI*2;B.push(mesh(cap(.0031,.044),brass,Math.sin(a)*.0312,AY+Math.cos(a)*.0312,-.178,PI/2))}
  B.push(mesh(turn([[.031,.211],[.0385,.217],[.043,.23],[.0445,.245],[.0435,.262],[.041,.27]]),cream,0,AY,0),mesh(turn([[.0425,.2315],[.0452,.234],[.0462,.2425],[.0458,.251],[.0436,.2535]]),red,0,AY,0),mesh(turn([[.0435,.26],[.0445,.267],[.042,.274],[.037,.275],[.034,.271],[.034,.262]]),brass,0,AY,0),mesh(turn([[.034,.268],[.0325,.245],[.024,.232],[.001,.23]]),dark,0,AY,0));
  for(let i=0;i<8;i++){const a=i/8*PI*2;B.push(mesh(rbox(.0035,.02,.012,.0015),brass,Math.sin(a)*.0245,AY+Math.cos(a)*.0245,-.254,0,0,-a))}
  B.push(mesh(turn([[.018,.23],[.0185,.25],[.0155,.266],[.0125,.272]]),brass,0,AY,0),mesh(turn([[.0135,.269],[.0125,.278],[.0075,.2875],[.0001,.29]],24),lens,0,AY,0));
  // ---- grip: charcoal frame, cream tuck-and-roll upholstery like a car seat; guard and trigger
  B.push(mesh(side(smooth([[.024,0],[.019,-.03],[.009,-.058],[-.002,-.086],[-.009,-.103],[-.03,-.1095],[-.052,-.107],[-.057,-.092],[-.047,-.064],[-.037,-.036],[-.037,-.012],[-.042,.002]]),.022,.0075),dark));
  for(const m of[-1,1])for(let i=0;i<6;i++)B.push(mesh(cap(.0066,.0225,9),cream,m*.0182,-.0245-i*.0124,.0095+i*.0051,PI/2+.3,0,0,[.62,1,1]));
  B.push(mesh(tube([[0,-.008,-.092],[0,-.028,-.09],[0,-.045,-.072],[0,-.048,-.05],[0,-.04,-.03],[0,-.03,-.016]],.0052,24),brass));
  const g=bake(group(...B)),u=g.userData;u.slide=bake(group(...S));g.add(u.slide);
  // lamps, coil, battery, trigger
  lampMat||=new THREE.MeshBasicMaterial();u.lamps=new THREE.InstancedMesh(new THREE.SphereGeometry(.0034,9,6),lampMat,12);u.lamps.frustumCulled=false;const o=new THREE.Object3D(),col=u.col=new THREE.Color(1,1,1);
  spots.forEach((p,i)=>{o.position.set(...p);o.scale.set(1,.7,1);o.updateMatrix();u.lamps.setMatrixAt(i,o.matrix);u.lamps.setColorAt(i,col)});u.lamps.position.copy(dash.position);u.lamps.rotation.copy(dash.rotation);u.slide.add(u.lamps);
  const co=[];for(let i=0;i<=60;i++){const a=i/60*PI*2*4.5;co.push([Math.cos(a)*.0205,Math.sin(a)*.0205,-.019+.038*i/60])}u.coil=mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(co.map(a=>new V(...a))),84,.0036,5),hot,0,AY,-.178);u.coil.castShadow=false;g.add(u.coil);
  const gl=mesh(turn([[.0285,.155],[.0285,.201]],30),glass(0xffb09a,.16),0,AY,0);gl.castShadow=false;g.add(gl);
  u.cell=bake(group(mesh(cylZ(.0125,.0125,.075,18).rotateX(PI/2),lens,0,.045,0),mesh(rbox(.036,.013,.052,.0055),brass,0,0,0),mesh(rbox(.041,.006,.057,.003),brass,0,-.0035,0)));u.cell.position.set(0,-.1155,.0325);u.cell.rotation.x=-.1;g.add(u.cell);
  u.trig=mesh(tube([[0,.006,0],[0,-.008,-.003],[0,-.018,-.001],[0,-.027,.005]],.0042,12),brass,0,-.012,-.046,0,0,0,[1.5,1,1]);g.add(u.trig);
  u.lens=lens;u.hot=hot;u.muzzle=new V(0,AY,-.292);u.sight=new V(0,.1142,0);return g},
 anim(g,s){const u=g.userData,F=s.fire,R=s.reload,on=R>=0,dry=!on&&s.ammo<=.001;
  // slide: slams back, springs home; stays open when it is empty; a reload racks it and lets it go with a bang
  const rack=on?ez(R,0,.1)*(1-ez(R,.6,.65)):dry?1:0;u.slide.position.z=.03*Math.max(F,rack)-(on&&R>.65?.006*Math.exp(-(R-.65)*22)*Math.sin((R-.65)*70):0);
  // the coil is squeezed by the slide and goes white-hot, then cools
  u.coil.scale.set(1+.16*F,1+.16*F,1-.42*F);u.coil.rotation.z=F*2.4+s.t*.7;const E=on?Math.max(1-ez(R,0,.15),ez(R,.62,.95)):dry?.12:1;
  u.hot.emissiveIntensity=(1.35+.2*Math.sin(s.t*6))*E+5*F;u.lens.emissiveIntensity=(.85+.12*Math.sin(s.t*2.4))*(.35+.65*E)+1.7*F;
  // one lamp goes out per shot (it flashes white first); a reload lights them again one by one
  const n=on?(R<.6?Math.round(s.ammo*12*(1-ez(R,0,.2))):Math.floor(ez(R,.62,.95)*12.01)):Math.round(s.ammo*12),c=u.col;
  for(let i=0;i<12;i++){if(i<n)c.setRGB(1.5,.4,.02);else if(dry){const b=.5+.5*Math.sin(s.t*11);c.setRGB(.2+1.1*b,.03,.02)}else c.setRGB(.16,.035,.025);if(i===n&&F>0)c.setRGB(.16+5*F,.04+4*F,.03+3*F);u.lamps.setColorAt(i,c)}u.lamps.instanceColor.needsUpdate=true;
  // battery drops out of the grip, a fresh one clicks in
  const out=on?ez(R,.1,.28)*(1-ez(R,.42,.56)):0;u.cell.position.y=-.1155-.16*out;u.cell.position.z=.0325+.05*out;u.cell.visible=!(on&&R>.29&&R<.41);
  u.trig.rotation.x=-Math.max(F,s.spin*.7)*.5},
 // "p-YEW": a lick of a rising chirp, a clean bright fall of three octaves with a buzzy twin, a tight chest punch, then the slide clacking home
 fire(v){const j=.96+Math.random()*.08;
  v.noise({type:'highpass',f:4200,t:.018,g:.5}).tone({type:'triangle',f:1100*j,f2:2700*j,t:.014,g:.3})
   .tone({type:'triangle',f:2700*j,f2:210,t:.15,g:.46,delay:.01}).tone({type:'square',f:1350*j,f2:105,t:.13,g:.17,delay:.01,drive:.3,lp:3200}).tone({type:'sine',f:3900*j,f2:900,t:.05,g:.13,delay:.012})
   .noise({f:2600,f2:420,q:.9,t:.09,g:.42}).thump(.95,165,.13).thump(.35,78,.2,.01)
   .noise({f:3100,q:5,t:.018,g:.2,delay:.085}).tone({type:'triangle',f:1050,f2:700,t:.03,g:.1,delay:.085})},
 reloadSound(v){v.noise({f:2300,q:4,t:.03,g:.4,delay:.06}).tone({type:'triangle',f:760,f2:480,t:.05,g:.16,delay:.06}).tone({type:'triangle',f:620,f2:95,t:.22,g:.14,delay:.1})   // slide racks open, power dies, battery drops
  .noise({f:1300,q:2.5,t:.045,g:.5,delay:.65}).thump(.35,190,.07,.65).noise({f:2900,q:3,t:.035,g:.6,delay:.76}).tone({type:'triangle',f:980,f2:420,t:.06,g:.24,delay:.76}).thump(.55,150,.1,.76);   // clicks in, slide slams home
  for(let i=0;i<6;i++)v.tone({type:'triangle',f:520*2**(i*2/12),t:.05,g:.09,delay:.8+i*.055})}};                                                                                     // lamps come on, note by note
