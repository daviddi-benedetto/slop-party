// Twins: two fat little automatics fired in turns, right then left. Same pistol twice, told apart by colour and pips: orange has one, pink has two. Open-topped slides snap back over a glowing barrel; for a reload the pair hug, spin and part again.
const clamp01=x=>x<0?0:x>1?1:x,ease=(t,a,b)=>{t=clamp01((t-a)/(b-a));return t*t*(3-2*t)};
const TEAL=0x0d9c8e,DEEP=0x0c5f5b,CREAM=0xffe8c2,BRASS=0xf2b13e,INK=0x1b222b,ACCENT=[0xff5a08,0xff3f8c],GLOW=0x2dffd8;
const AY=.056,GAP=.166,TOE=.125,LEAN=.1;                                            // barrel line above the grip; half the distance between the pistols; how far they turn in and lean out
let paintMat=null,brassMat=null,voice=0;                                         // two painted finishes shared by every Twins: colours live in the vertices, so a pistol is a handful of meshes
export default {id:'Twins',name:'Twins',desc:'A pistol for each side\nquick shots, right then left',tier:1,cls:'pistol',
 auto:true,aim:'zoom',recoil:[.45,.4],rpm:560,damage:19,head:1.7,mag:28,reload:1.3,equip:.3,spread:1.7,pellets:1,knock:.28,range:130,falloff:[20,60,.55],
 proj:{kind:'bolt',color:GLOW,speed:85,radius:.055,length:.7,life:1.6,trail:{color:GLOW,width:.05,life:.12},
  build(k){const {mesh,ball,torus,glow,group}=k;return group(mesh(ball(.034,14),glow(0xd6fff4,3),0,0,-.05,0,0,0,[1,1,3.2]),mesh(torus(.046,.011,20),glow(GLOW,2.6),0,0,-.02),mesh(torus(.031,.008,16),glow(GLOW,2.4),0,0,.055))}},
 hip:[0,-.166,-.325],adsDist:.4,zoom:.8,kick:.5,
 build(k){const {THREE,mesh,lathe,group,bake}=k,PI=Math.PI,V=THREE.Vector3,root=new THREE.Group();
  paintMat||=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.34,clearcoat:.7,clearcoatRoughness:.22});brassMat||=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.25,metalness:.75});
  const tint=(g,c)=>{const q=new THREE.Color(c),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([q.r,q.g,q.b],i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
  const P=(g,c,...t)=>mesh(tint(g,c),paintMat,...t),M=(g,...t)=>mesh(tint(g,BRASS),brassMat,...t),D=(g,...t)=>mesh(tint(g,0x46525f),brassMat,...t);
  const rb=(w,h,d,r,s=1)=>k.rbox(w,h,d,r,s),bx=(w,h,d)=>new THREE.BoxGeometry(w,h,d),tor=(R,r,n=26,m=7)=>new THREE.TorusGeometry(R,r,m,n),tube=(p,r,n=20)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(a=>new V(...a))),n,r,8);
  const zl=(p,n=30)=>lathe(p,n).rotateX(-PI/2).translate(0,AY,0);                 // [radius, forward] turned round the barrel line
  // soft(): share normals between faces that meet at a shallow angle, so rolled edges look moulded
  const soft=e=>{const p=e.attributes.position,N=e.attributes.normal,A=N.array.slice(),by=new Map();for(let i=0;i<p.count;i++){const q=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*2e4)).join();(by.get(q)||by.set(q,[]).get(q)).push(i)}
   for(const l of by.values())for(const i of l){let x=0,y=0,z=0;for(const j of l){const a=j*3,b=i*3;if(A[a]*A[b]+A[a+1]*A[b+1]+A[a+2]*A[b+2]>.62){x+=A[a];y+=A[a+1];z+=A[a+2]}}const n=Math.hypot(x,y,z)||1;N.setXYZ(i,x/n,y/n,z/n)}return e};
  const ext=(s,depth,b,seg=3)=>{const e=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:seg,curveSegments:5});e.translate(0,0,-depth/2);return e};
  const side=(p,w,b,seg=4)=>{const s=new THREE.Shape();s.moveTo(...p[0]);s.splineThru([...p.slice(1),p[0]].map(a=>new THREE.Vector2(...a)));return soft(ext(s,w-2*b,b,seg).rotateY(PI/2))};   // side view [forward, up] with thickness w
  const roof=(w,lo,hi)=>{const s=new THREE.Shape();s.moveTo(-w+.004,lo);s.lineTo(w-.004,lo);s.quadraticCurveTo(w,lo,w,lo+.004);s.lineTo(w,hi*.3);s.quadraticCurveTo(w,hi*.86,w*.62,hi*.97);s.quadraticCurveTo(w*.5,hi,w*.4,hi);s.lineTo(-w*.4,hi);s.quadraticCurveTo(-w*.5,hi,-w*.62,hi*.97);s.quadraticCurveTo(-w,hi*.86,-w,hi*.3);s.lineTo(-w,lo+.004);s.quadraticCurveTo(-w,lo,-w+.004,lo);return s};
  const block=(w,lo,hi,z0,z1,b=.004)=>soft(ext(roof(w,lo,hi),z0-z1-2*b,b,2)).translate(0,AY,(z0+z1)/2);                                                     // slide-shaped block from z0 (back) to z1 (front)
  const guns=[0,1].map(n=>{const acc=ACCENT[n],gun=new THREE.Group(),lit=new THREE.MeshStandardMaterial({color:0x03493c,emissive:0x00f0b0,emissiveIntensity:.7,roughness:.4});
   const pips=(f)=>n?[f(-1),f(1)]:[f(0)];
   // ---- frame: cream, with a beaver tail, a raked grip and coloured panels
   const fr=[P(side([[-.044,.034],[-.058,.031],[-.0605,.022],[-.05,.012],[-.036,.004],[-.02,-.004],[.03,0],[.07,.006],[.13,.008],[.186,.014],[.19,.028],[.17,.0365],[0,.0365]],.052,.013),CREAM),
    P(side([[-.03,.012],[-.032,-.012],[-.036,-.04],[-.046,-.07],[-.056,-.1],[-.04,-.108],[-.006,-.104],[.004,-.094],[.006,-.066],[.014,-.034],[.02,-.008],[.016,.012]],.046,.012,5),CREAM),
    P(side([[-.017,-.014],[-.02,-.038],[-.029,-.066],[-.036,-.086],[-.022,-.09],[-.009,-.086],[-.007,-.064],[.001,-.036],[.007,-.016],[-.005,-.01]],.06,.006,3),acc),
    P(rb(.03,.012,.1,.004),INK,0,AY-.021,-.09),                                                                                                           // shadow under the barrel
    M(tube([[0,.002,-.044],[0,-.01,-.047],[0,-.022,-.044],[0,-.029,-.038]],.0046,8),0,0,0,0,0,0,[1.5,1,1]),M(tube([[0,.004,-.088],[0,-.018,-.09],[0,-.037,-.078],[0,-.042,-.054],[0,-.036,-.03],[0,-.024,-.014]],.0058)),
    D(zl([[.004,.02],[.0165,.022],[.0165,.05],[.0145,.052],[.0145,.06],[.0175,.062],[.0175,.076],[.0145,.078],[.0145,.086],[.0175,.088],[.0175,.102],[.0145,.104],[.0145,.112],[.0175,.114],[.0175,.13],[.0155,.134],[.0155,.196]],22)),
    M(zl([[.0155,.188],[.0225,.19],[.0265,.196],[.0275,.206],[.0255,.213],[.0255,.219],[.0285,.225],[.029,.233],[.0265,.24],[.0205,.2425],[.0145,.2405],[.0135,.232],[.0135,.21]],28)),   // fat brass muzzle
    P(zl([[0,.216],[.0138,.216]],20),INK)];
   for(const s of[-1,1]){for(let i=0;i<4;i++)fr.push(P(bx(.0025,.0045,.024),INK,s*.0288,-.036-i*.0125,.0155+i*.0045,.2));fr.push(M(k.cyl(.0052,.0056,.003,16),s*.0288,-.021,.0075,0,0,PI/2),P(bx(.0012,.0014,.0076),INK,s*.0305,-.021,.0075,.7),
     M(k.cyl(.0046,.005,.003,14),s*.0252,.019,-.022,0,0,PI/2),M(rb(.005,.008,.024,.0022),s*.0262,.0265,.018,.12));for(let i=0;i<3;i++)fr.push(P(bx(.004,.014,.0055),DEEP,s*.0235,.0195,-.128-i*.0135))}
   gun.add(bake(group(...fr)));
   // ---- slide: a rear block, two rails and a front block, open in the middle so the barrel shows
   const sl=[P(block(.0315,-.0205,.0325,.052,-.034,.005),TEAL),P(block(.0315,-.0205,.0325,-.128,-.184,.005),TEAL),
    ...[-1,1].map(s=>P(rb(.0115,.0265,.112,.0045,2),TEAL,s*.0252,AY-.0065,-.081)),
    P(rb(.0165,.003,.066,.0013),acc,0,AY+.0325,.007),P(rb(.0165,.003,.04,.0013),acc,0,AY+.0325,-.156),                                                      // racing stripe
    P(rb(.03,.0115,.012,.003),INK,0,AY+.0375,.0375),...[-1,1].map(s=>P(rb(.0098,.011,.0105,.0028),INK,s*.0102,AY+.0445,.0375)),                             // rear sight with cream dots
    ...[-1,1].map(s=>P(k.ball(.0025,8),CREAM,s*.0102,AY+.0465,.0432)),M(rb(.0052,.014,.013,.002),0,AY+.0385,-.166),P(k.ball(.0036,10),CREAM,0,AY+.0465,-.1625),
    P(rb(.047,.0385,.006,.0028,2),acc,0,AY+.0045,.0515),P(rb(.0165,.0215,.004,.0018),INK,0,AY-.0045,.0545),                                                    // coloured back plate, slot for the hammer
    M(rb(.0725,.0095,.0175,.0028,2),0,AY+.0085,.0395),...[-1,1].map(s=>M(k.cyl(.0033,.0036,.003,12),s*.0172,AY-.0085,.0545,PI/2)),                      // brass racking wings, screws
    ...pips(q=>P(k.cyl(.0043,.0046,.003,18),CREAM,q*.0075,AY+.0148,.0545,PI/2)),
    ...pips(q=>P(k.cyl(.0042,.0046,.0024,16),CREAM,0,AY+.0343,n?-.004+q*.0068:-.004))];
   for(const s of[-1,1]){for(let i=0;i<5;i++)sl.push(P(bx(.0035,.031,.0042),DEEP,s*.0312,AY-.003,.0425-i*.0078,.22));                                    // grip ridges for racking
    sl.push(M(k.cyl(.0128,.0136,.003,26),s*.0318,AY-.003,-.0165,0,0,-s*PI/2),P(k.cyl(.0108,.0112,.003,24),CREAM,s*.0328,AY-.003,-.0165,0,0,-s*PI/2),...pips(q=>P(k.cyl(.0032,.0034,.003,14),acc,s*.0338,AY-.003+q*.0042,-.0165-q*.0042,0,0,-s*PI/2)));   // enamel badge: one pip or two
    for(let i=0;i<3;i++)sl.push(P(bx(.0035,.024,.0042),DEEP,s*.0312,AY-.004,-.146-i*.0085,.22))}
   const slide=bake(group(...sl));gun.add(slide);
   // ---- glow: three coils on the barrel and a ring in the bore
   const glow=bake(group(...[.056,.082,.108].map(f=>mesh(tor(.0165,.0044,22,6),lit,0,AY,-f)),mesh(tor(.0118,.003,18,5),lit,0,AY,-.2355)));gun.add(glow);
   const ham=bake(group(M(tor(.0068,.0034,18,6),0,.0165,.005,0,PI/2),M(rb(.0082,.016,.0075,.0026),0,.004,.001)));ham.position.set(0,.0355,.054);gun.add(ham);          // ring hammer
   const mag=bake(group(P(rb(.026,.09,.024,.006),0x8d99a8,0,-.048,.0155,-.2),P(rb(.047,.018,.06,.008,2),acc,0,-.111,.029,-.08),P(rb(.0482,.0045,.05,.002),INK,0,-.1085,.029,-.08)));gun.add(mag);
   root.add(gun);return{gun,slide,ham,mag,lit,glow,side:n?-1:1,t:9}});
  root.userData.guns=guns;root.userData.turn=0;root.userData.last=0;root.userData.seen=undefined;
  for(const e of guns)place(e,GAP,0,0);root.updateMatrixWorld(true);const tip=e=>new V(0,AY,-.243).applyMatrix4(e.gun.matrix);
  root.userData.muzzle=tip(guns[0]);root.userData.muzzle2=tip(guns[1]);root.userData.sight=new V(0,AY+.075,0);return root},
 anim(g,s,dt){const u=g.userData,d=Math.min(dt||0,.033),r=s.reload??-1,on=r>=0;
  // whose turn: follow the real shot count when the game gives it, else count the flashes. Odd shots are the right pistol
  if(s.fire>.6&&s.fire>u.last+.06){const n=s.shots!==undefined?(s.shots+1)%2:u.turn;u.guns[n].t=0;u.turn=1-n}u.last=s.fire;
  const hug=on?ease(r,.04,.2)*(1-ease(r,.8,.97)):0;
  for(let i=0;i<2;i++){const e=u.guns[i],o=u.guns[1-i];e.t+=d;const t=e.t,back=t<.018?t/.018:1-ease(t,.035,.095),jolt=t<.02?t/.02:Math.exp(-(t-.02)*24)*Math.cos((t-.02)*26);
   const lag=i*.07,open=on?1-ease(r,.84+lag,.88+lag):s.ammo<=0?1:0;                                                                                   // empty: both slides stay back until the reload lets them go, one, two
   e.slide.position.z=.036*Math.max(back,open);e.ham.rotation.x=.1+.85*Math.max(clamp01(back*1.3),open);
   const drop=on?(r<.5?ease(r,.08+lag,.26+lag)**2:1-ease(r,.6+lag,.7+lag)):0;e.mag.position.set(0,-.2*drop,.045*drop);e.mag.visible=drop<.97;
   e.lit.emissiveIntensity=(on?.15+.7*ease(r,.7+lag,.86+lag):.25+.45*s.ammo)+3.5*Math.exp(-t*22)+.08*Math.sin(s.t*3+i*2.4);const q=1+.09*Math.exp(-t*26);e.glow.scale.set(q,1,1);
   place(e,GAP-hug*.082,jolt,o.t<.12?Math.sin(o.t/.12*Math.PI):0,hug,s.t)}},
 // two voices a third apart, taking turns: a dry snap, a short chirp, then the slide clacking home
 fire(v){const p=(voice^=1)?1.12:.9;
  v.noise({type:'highpass',f:4200,f2:2600,t:.022,g:.5}).noise({f:1500*p,f2:420,q:.8,t:.065,g:.55}).tone({type:'triangle',f:1080*p,f2:230*p,t:.075,g:.42}).tone({type:'square',f:520*p,f2:120*p,t:.055,g:.16,drive:.4,lp:2200})
   .thump(.62,165*p,.1).noise({f:3300*p,q:6,t:.014,g:.26,delay:.052}).tone({type:'triangle',f:2100*p,f2:1500*p,t:.02,g:.09,delay:.052})},
 reloadSound(v){for(const[i,p]of[[0,1.12],[1,.9]]){const w=i*.09;                                                                                       // everything happens twice: mags out, mags in, slides home
   v.noise({f:1900*p,q:4,t:.03,g:.3,delay:.12+w}).tone({type:'triangle',f:620*p,f2:380*p,t:.05,g:.13,delay:.12+w}).noise({f:1300*p,q:2.5,t:.04,g:.5,delay:.86+w}).thump(.4,190*p,.07,.86+w)
    .noise({f:3000*p,q:4,t:.03,g:.5,delay:1.13+w}).tone({type:'triangle',f:1250*p,f2:760*p,t:.05,g:.2,delay:1.13+w})}}};
/** Puts one pistol in its place: x = distance from the middle, jolt = its own recoil, nod = it dips while its twin fires, hug = both pulled together. */
function place(e,x,jolt,nod,hug=0,t=0){const g=e.gun,s=e.side,f=1-hug;g.position.set(s*x,.012*jolt-.004*nod+Math.sin(t*1.7+s*.8)*.0022,.03*jolt-.006*nod);g.rotation.set(.13*jolt-.025*nod,s*TOE*f+s*.03*jolt,-s*LEAN*f-s*.05*jolt+Math.sin(t*1.3+s)*.012*f);g.updateMatrix()}
