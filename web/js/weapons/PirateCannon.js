// Boom Cannon: a ship's cannon you carry. Black iron barrel, brass hoops, oak carriage on red wheels. A one-eyed skull on its tail looks back at you
// and its jaw drops with every boom; three bombs wait in a rack (your ammo), and after a shot the next one hops through the brass hatch.
const AY=.125,IRON=0x3b434f,BRASS=0xf2ab38,OAK=0xb8703a,IVORY=0xffedc8,RED=0xd9301f,ROPE=0xd8b27a,INK=0x1b1d22,TAU=Math.PI*2;   // AY = barrel line above the grip
const RACK=[-.119,AY+.034],SLOT=i=>-.012-.078*i,HATCH=[0,AY+.067,-.03],BR=.036;                                               // rack x,y; slot 0 is the next bomb; hatch in the barrel
const c01=x=>x<0?0:x>1?1:x,ez=(x,a,b)=>{x=c01((x-a)/(b-a));return x*x*(3-2*x)},drop=x=>x>=1?0:x<.6?1-(x/.6)**2:.16*(1-((x-.8)/.2)**2);   // drop: fall, then one small bounce
let grain=null;
/** Give a geometry its own colour (vertex colours), so many colours can share one mesh. shade(x,y,z) darkens or lightens by hand. */
const tint=(k,g,hex,shade)=>{const p=g.attributes.position,a=new Float32Array(p.count*3),c=new k.THREE.Color(hex);for(let i=0;i<p.count;i++){const f=shade?shade(p.getX(i),p.getY(i),p.getZ(i)):1;a[i*3]=c.r*f;a[i*3+1]=c.g*f;a[i*3+2]=c.b*f}g.setAttribute('color',new k.THREE.BufferAttribute(a,3));return g};
const vc=(k,o)=>{const m=k.mat(0xffffff,{...o,vc:1});m.vertexColors=true;return m};
/** One bomb, radius r: glossy iron ball, brass collar, stub of fuse. Its cap points along +Y. */
function bomb(k,r){const {lathe,ball,tube,mesh,group}=k,M=vc(k,{rough:.27,metal:.62});
 return k.bake(group(mesh(tint(k,ball(r,24),0x2c323c),M),mesh(tint(k,lathe([[.52*r,.8*r],[.56*r,.86*r],[.5*r,.98*r],[.4*r,1.16*r],[.3*r,1.2*r],[.24*r,1.12*r],[0,1.1*r]],20),BRASS),M),
  mesh(tint(k,new k.THREE.TorusGeometry(r*.995,r*.055,6,26),RED).rotateX(Math.PI/2),M),mesh(tint(k,tube([[0,1.05*r,0],[.03*r,1.36*r,0],[.2*r,1.56*r,.04*r]],r*.12,8),ROPE),M)))}
export default {id:'PirateCannon',name:'Boom Cannon',desc:'Lobs fat iron bombs in an arc\nthree huge booms, then reload',tier:3,cls:'heavy',
 auto:false,shells:true,aim:'zoom',recoil:[6.2,.8],rpm:46,damage:112,head:1,pellets:1,mag:3,reload:2.1,equip:.5,spread:.6,knock:2.9,range:100,move:.88,
 proj:{kind:'ball',color:0xff8a2b,speed:50,gravity:6.2,radius:.13,life:3,explode:3.4,spin:9,trail:{color:0xffe2b8,width:.15,life:.6},
  build(k){const s=k.mesh(k.ball(.036,12),k.glow(0xff8a1a,2.4),.025,.2,0);s.castShadow=false;const g=k.group(bomb(k,.12),s);g.rotation.x=1.1;return k.group(g)}},   // the same bomb, lit
 hip:[.222,-.262,-.62],hipRot:[.05,.09,0],adsDist:.7,zoom:.8,kick:3,
 build(k){const {C,THREE,mesh,rbox:rb,cyl,cylZ,ball,extrude,tube,group,bake,canvasTex,mat}=k,V=THREE.Vector3,PI=Math.PI,g=new THREE.Group(),u=g.userData,rbox=(w,h,d,r)=>rb(w,h,d,r,w<.02?1:2),torus=(R,r,n=32)=>new THREE.TorusGeometry(R,r,6,n);
  grain||=canvasTex(512,256,(c,w,h)=>{c.fillStyle='#bd7438';c.fillRect(0,0,w,h);let s=5;const R=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<70;i++){const y=R()*h,a=3+R()*7,l=.12+R()*.2;c.strokeStyle=i%3?`rgba(96,46,16,${l})`:`rgba(255,196,120,${l})`;c.lineWidth=1.5+R()*5;for(const o of[-h,0,h]){c.beginPath();for(let x=0;x<=w;x+=16)c.lineTo(x,y+o+Math.sin(x/w*TAU+i)*a);c.stroke()}}
   for(const [x,y]of[[130,70],[390,190]])for(let r=22;r>2;r-=5){c.strokeStyle='rgba(84,38,12,.55)';c.lineWidth=2.5;c.beginPath();c.ellipse(x,y,r*1.7,r*.7,0,0,TAU);c.stroke()}},{repeat:[3.2,3.2]});
  const metal=vc(k,{rough:.33,metal:.68}),paint=vc(k,{rough:.46}),wood=new THREE.MeshPhysicalMaterial({map:grain,roughness:.5,clearcoat:.35,clearcoatRoughness:.35});
  const I=(q,...t)=>mesh(tint(k,q,IRON),metal,...t),B=(q,...t)=>mesh(tint(k,q,BRASS),metal,...t),P=(q,c,...t)=>mesh(tint(k,q,c),paint,...t),W=(q,...t)=>mesh(q,wood,...t);
  const turn=(p,n=44)=>k.lathe(p,n).rotateX(-PI/2),side=(p,d,b)=>extrude(p,d,b,2).rotateY(-PI/2);                          // [radius, forward]; side: shape x runs backwards along the barrel
  // --- barrel (slides in the carriage). Rings catch a lighter worn edge, hollows are darker
  const brl=new THREE.Group(),b=(...o)=>brl.add(...o),rAt=f=>f<.07?.087-.03*(f+.06):f<.21?.0785-.02*(f-.08):.0745-.066*(f-.21);
  b(mesh(tint(k,turn([[0,-.14],[.03,-.14],[.052,-.133],[.071,-.121],[.08,-.108],[.084,-.1],[.084,-.066],[.0875,-.058],[.0845,.058],[.0895,.062],[.0905,.069],[.0895,.076],[.079,.08],[.0765,.2],[.082,.204],[.083,.21],[.082,.216],[.074,.22],[.0645,.356],[.07,.36],[.071,.366],[.07,.372],[.063,.376],[.0625,.388],[.069,.41],[.082,.432],[.0865,.443],[.085,.454],[.077,.459],[.056,.459],[.052,.452],[.05,.32],[0,.32]],38),IRON,
   (x,y,z)=>{const r=Math.hypot(x,y),f=-z;return f>.3&&r<.0565?.12:(Math.abs(f-.069)<.008||Math.abs(f-.21)<.007||Math.abs(f-.366)<.007||f>.43?1.55:.92)+.1*Math.sin(Math.atan2(y,x)*5+f*31)}),metal,0,AY,0));
  const hoop=(f,w,h,n=0)=>{const a=rAt(f)-.003,c=rAt(f)+h;b(B(turn([[a,f-w/2],[c-.002,f-w/2],[c,f-w/2+.003],[c,f+w/2-.003],[c-.002,f+w/2],[a,f+w/2]],28),0,AY,0));for(let i=0;i<n;i++){const t=(i+.5)/n*TAU;b(I(ball(.0062,7),Math.cos(t)*c,AY+Math.sin(t)*c,-f))}};
  hoop(.145,.034,.006,10);hoop(.29,.03,.006,10);
  b(B(turn([[.082,-.101],[.094,-.1],[.0985,-.095],[.0995,-.086],[.0985,-.077],[.094,-.072],[.082,-.07]],40),0,AY,0),B(torus(.0815,.0075,44),0,AY,-.4545),B(cyl(.026,.026,.235,20),0,AY-.005,-.115,0,0,PI/2));   // base ring, muzzle ring, trunnions
  b(B(turn([[.055,-.128],[.0585,-.1335],[.0635,-.1315],[.0665,-.12]],36),0,AY,0));for(let i=0;i<8;i++){const t=(i+.5)/8*TAU;b(I(ball(.0062,7),Math.cos(t)*.091,AY+Math.sin(t)*.091,.0995))}
  // hatch collar with a dark throat, touch-hole cup for the fuse, sights
  b(B(k.lathe([[.034,-.02],[.047,-.02],[.049,.006],[.047,.0125],[.041,.0135],[.038,.01],[.036,-.004]],32),...HATCH),P(cyl(.038,.038,.004,24),INK,HATCH[0],HATCH[1]+.0045,HATCH[2]),B(k.lathe([[.008,-.012],[.017,-.01],[.018,.004],[.0135,.013],[.009,.013]],20),.03,AY+.081,.05,0,0,-.35));
  b(B(rbox(.012,.044,.012,.004),0,AY+.094,-.44),P(ball(.0078,12),RED,0,AY+.119,-.44));for(const s of[-1,1])b(B(rbox(.009,.026,.012,.003),s*.0125,AY+.1,.087));b(B(rbox(.036,.012,.014,.004),0,AY+.093,.087));
  // rope: two turns round the neck, tails to the carriage rings
  b(I(turn([[.03,-.13],[.024,-.142],[.022,-.168]],24),0,AY,0));for(const [z,R]of[[.146,.031],[.158,.029]])b(P(torus(R,.0085,28),ROPE,0,AY,z));
  for(const s of[-1,1])b(P(tube([[s*.02,AY-.022,.15],[s*.055,AY-.05,.15],[s*.09,AY-.062,.118],[s*.112,AY-.072,.07]],.0082,22),ROPE));
  u.brl=bake(brl);g.add(u.brl);
  u.bore=mesh(new THREE.CircleGeometry(.05,24).rotateY(PI),new THREE.MeshStandardMaterial({color:0,emissive:0xff7a1c,emissiveIntensity:0}),0,AY,-.33);u.bore.castShadow=false;u.brl.add(u.bore);
  // --- lid: brass dome hinged on the right
  u.lid=bake(group(B(k.lathe([[0,.013],[.012,.013],[.0135,.0105],[.03,.0085],[.043,.0025],[.045,-.002],[0,-.002]],32),-.05,0,0),B(cyl(.0065,.0065,.04,12),0,0,0,PI/2),B(rbox(.02,.007,.024,.003),-.008,.001,0)));u.lid.position.set(HATCH[0]+.05,HATCH[1]+.017,HATCH[2]);u.brl.add(u.lid);
  // --- the skull: patch on one eye, ember in the other, a gold tooth, jaw on a hinge
  const sk=new THREE.Group(),S=(...o)=>sk.add(...o),bone=(x,y,z)=>1-.22*c01((-y-.012)*30);
  S(mesh(tint(k,ball(.047,24),IVORY,bone),paint,0,.009,0,0,0,0,[1,.94,.98]),P(rbox(.058,.034,.046,.015),IVORY,0,-.024,.016));
  for(const s of[-1,1])S(P(ball(.0135,14),IVORY,s*.0275,-.0125,.026,0,0,0,[1,.8,1]),P(ball(.0155,16),INK,s*.0185,.0055,.0365,0,s*.42,0,[1,1.08,.55]));
  S(P(ball(.0052,8),INK,-.0032,-.0135,.0425,0,0,.35,[.7,1.3,.6]),P(ball(.0052,8),INK,.0032,-.0135,.0425,0,0,-.35,[.7,1.3,.6]));
  for(let i=0;i<5;i++)S((i===3?B:(q,...t)=>P(q,0xfff8e6,...t))(rbox(.0098,.013,.008,.003),(i-2)*.0103,-.041,.0355-Math.abs(i-2)*.0016));
  S(P(ball(.0172,16),INK,.0186,.0065,.041,0,.42,0,[1,1,.42]),P(torus(.0485,.0036,36),INK,0,.016,-.001,PI/2-.16,.42,0,[1,1,1.6]));    // eye patch and its strap
  const jaw=bake(group(P(rbox(.05,.017,.042,.0075),IVORY,0,-.012,.021),...[0,1,2,3].map(i=>P(rbox(.0094,.011,.007,.003),0xfff8e6,(i-1.5)*.0103,-.001,.0365))));jaw.position.set(0,-.043,-.002);
  u.skull=bake(sk);u.skull.rotation.order='YXZ';u.skull.scale.setScalar(.95);u.jaw=jaw;u.ember=mesh(ball(.0082,14),new THREE.MeshStandardMaterial({color:0x5a1500,emissive:0xff6a12,emissiveIntensity:2}),-.0195,.0055,.0425);u.ember.castShadow=false;u.skull.add(jaw,u.ember);u.skull.position.set(-.006,AY+.012,.2);u.brl.add(u.skull);
  // --- fuse and its fire: a flickering star that throws nine small ones
  u.fuse=mesh(tint(k,tube([[0,0,0],[.006,.022,.002],[.026,.03,.008],[.046,.02,.014],[.056,.022,.016]],.0056,20),ROPE),paint,.034,AY+.092,.05);u.brl.add(u.fuse);
  u.sp=new THREE.InstancedMesh(extrude(k.star(.02,.008,5),.004,.003,1),k.glow(0xff7408,1.9),10);u.sp.frustumCulled=false;u.brl.add(u.sp);
  // --- oak carriage: stepped cheeks, straps over the trunnions, wedge under the breech
  const st=new THREE.Group(),a=(...o)=>st.add(...o),chk=[[-.255,.0],[-.262,.03],[-.255,AY+.004],[-.075,AY+.004],[-.068,AY-.024],[-.012,AY-.026],[-.004,AY-.056],[.058,AY-.058],[.066,AY-.086],[.13,AY-.088],[.136,.005],[.1,-.004],[.05,.012],[-.1,.014],[-.17,-.002]];
  for(const s of[-1,1]){a(W(side(chk,.022,.006),s*.1,0,0));
   a(B(side([[-.158,AY-.03],[-.158,AY+.012],[-.145,AY+.03],[-.115,AY+.036],[-.085,AY+.03],[-.072,AY+.012],[-.072,AY-.03],[-.086,AY-.03],[-.09,AY+.004],[-.115,AY+.016],[-.14,AY+.004],[-.144,AY-.03]],.026,.003),s*.1,0,0));
   for(const [z,y]of[[-.235,.1],[-.235,.03],[-.05,.07],[.02,.045],[.115,.02],[-.151,AY-.02],[-.079,AY-.02]])a(I(ball(.0085,8),s*.1175,y,z,0,0,0,[.7,1,1]));
   a(B(torus(.0125,.004,20),s*.119,AY-.074,.066,0,.5,0))}
  a(W(rbox(.18,.05,.03,.01),0,.045,-.235),W(rbox(.18,.026,.36,.01),0,.012,-.065),W(side([[-.03,0],[.135,0],[.135,.018],[-.03,.034]],.07,.005),0,.027,0),B(ball(.013,14),0,.036,.148),I(cyl(.013,.013,.27,14),0,-.012,-.195,0,0,PI/2),I(cyl(.013,.013,.27,14),0,-.012,.088,0,0,PI/2));
  // bomb rack on the left cheek: brass gutter with end stops on two brackets
  const gut=new THREE.Shape();gut.absarc(0,0,BR+.007,-PI*.97,-PI*.03,false);gut.absarc(0,0,BR+.0015,-PI*.03,-PI*.97,true);
  a(mesh(tint(k,extrude(gut,.236,.0015,1),BRASS),metal,...RACK,SLOT(1)));const lip=new THREE.Shape();lip.absarc(0,0,BR+.007,-PI*.9,-PI*.1,false);lip.closePath();
  for(const q of[-1,1])a(B(extrude(lip,.004,.002,1),...RACK,SLOT(1)+q*.12));
  a(I(rbox(.022,.03,.02,.006),-.112,AY-.018,SLOT(1)-.075),I(rbox(.022,.03,.02,.006),-.112,AY-.018,SLOT(1)+.055));
  // grip, trigger, guard
  a(W(side([[-.024,.01],[.03,.01],[.032,-.03],[.05,-.1],[.04,-.122],[-.004,-.122],[-.012,-.1],[-.022,-.04]],.03,.009),0,0,0),B(rbox(.05,.016,.07,.007),0,-.124,.021,-.02),B(tube([[0,-.002,-.02],[0,-.056,-.022],[0,-.07,-.05],[0,-.056,-.08],[0,.0,-.086]],.006,22)),B(rbox(.013,.036,.012,.005),0,-.022,-.045,-.25));
  g.add(bake(st));
  // --- wheels: red trucks with brass hubs, one mesh per axle
  const w=new THREE.Group();for(const s of[-1,1]){w.add(P(cyl(.05,.05,.026,28),RED,s*.134,0,0,0,0,PI/2),P(torus(.0475,.0055,28),0x8f1d12,s*.147,0,0,0,PI/2),P(cyl(.017,.019,.014,18),0xe8a02e,s*.15,0,0,0,0,-s*PI/2));for(let i=0;i<4;i++)w.add(P(cyl(.0075,.0075,.004,10),INK,s*.1475,Math.sin(i*PI/2+.6)*.031,Math.cos(i*PI/2+.6)*.031,0,0,PI/2))}
   const wm=bake(w).children[0];u.ax=new THREE.InstancedMesh(wm.geometry,wm.material,2);u.ax.castShadow=u.ax.receiveShadow=true;u.ax.frustumCulled=false;g.add(u.ax);
  const b0=bomb(k,BR).children[0];u.balls=new THREE.InstancedMesh(b0.geometry,b0.material,4);u.balls.castShadow=u.balls.receiveShadow=true;u.balls.frustumCulled=false;g.add(u.balls);
  u.o=new THREE.Object3D();u.T=9;u.last=0;u.muzzle=new V(0,AY,-.47);u.sight=new V(0,AY+.127,.06);return g},
 anim(g,s,dt){const u=g.userData,o=u.o,F=s.fire,R=s.reload,on=R>=0,t=s.t,T=u.T=F>u.last+.25?0:u.T+Math.min(dt||0,.05);u.last=F;
  const slide=.066*Math.exp(-T*6.5)*Math.cos(T*15),m=Math.round(s.ammo*3),n=on?u.n0??(u.n0=m):(u.n0=null,m);                                                  // the barrel slams back, overshoots, settles; the wheels roll with it
  u.brl.position.z=slide;u.brl.rotation.x=.05*Math.exp(-T*9)*Math.cos(T*20);for(let i=0;i<2;i++){o.position.set(0,-.012,i?.088:-.195);o.rotation.set(slide*42,0,0);o.scale.setScalar(1);o.updateMatrix();u.ax.setMatrixAt(i,o.matrix)}
  // bombs: the next one hops into the hatch while the rest roll down; a reload drops new ones in, one by one
  let clack=0;const roll=T<.6?1-ez(T,.2,.5):0,put=(i,x,y,z,q,rx)=>{o.position.set(x,y,z);o.rotation.set(-.25+rx,0,.42);o.scale.setScalar(Math.max(q,.0001));o.updateMatrix();u.balls.setMatrixAt(i,o.matrix)};
  for(let i=0;i<3;i++){let q=i<n?1:0,y=0,p=i+(on?0:roll);if(on&&i>=n){const x=(R-.26-.17*(i-n))/.15;q=x>0?1:0;y=.2*drop(c01(x));if(x>.5&&x<1.6)clack=Math.max(clack,1-Math.abs(x-1)/.6)}if(p>2.1)q*=c01(3-p)*1.1>1?1:c01((3-p)*1.1);put(i,RACK[0],RACK[1]+y,SLOT(p),q,(p-i)*-2.1)}
  const h=c01((T-.14)/.3);put(3,RACK[0]+(HATCH[0]-RACK[0])*h,RACK[1]+(HATCH[1]-.02-RACK[1])*h+.32*h*(1-h),SLOT(0)+(HATCH[2]-SLOT(0))*h+slide*h,T<.45?1-.3*h:0,-h*5);
  const lid=Math.max(ez(T,.05,.16)*(1-ez(T,.45,.52)),on?ez(R,.06,.16)*(1-ez(R,.8,.85)):n===0?ez(T,.05,.16):0);u.lid.rotation.z=-1.95*lid+.1*Math.exp(-Math.abs(T-.56)*40);
  // skull: head rattles, jaw drops at the boom, snaps at every bomb that lands, and grumbles quietly the rest of the time
  const rat=Math.exp(-T*5.5);u.skull.rotation.set(-.4+rat*.32*Math.sin(T*34)+.02*Math.sin(t*1.7),-.66+rat*.2*Math.sin(T*27)+.05*Math.sin(t*.9),rat*.18*Math.sin(T*41)+.03*Math.sin(t*1.3));
  u.jaw.rotation.x=.07+.05*Math.max(0,Math.sin(t*2.1))**6+Math.max(.62*Math.exp(-T*4.5)*(.55+.45*Math.cos(T*30)),.42*clack);
  // fuse: burnt short by the shot, pops back out; sparks race while the trigger is down
  const e=c01((T-.3)/.28),L=T<.6?.22+.78*(e*e*(3-2*e)+.35*Math.sin(e*Math.PI)):1,fl=.8+.25*Math.sin(t*37)+.18*Math.sin(t*61+1),hot=fl*(1+1.3*F+.5*s.spin);u.fuse.scale.setScalar(L);
  const x=.034+.058*L,y=AY+.092+.025*L,z=.05+.017*L;o.position.set(x,y,z);o.rotation.set(0,0,t*9);o.scale.setScalar(hot);o.updateMatrix();u.sp.setMatrixAt(9,o.matrix);u.ember.material.emissiveIntensity=1.5*fl+5*F+s.spin;u.ember.scale.setScalar(1+.45*F);u.bore.material.emissiveIntensity=7*F*F;
  for(let i=0;i<9;i++){const w=t*(2.1+i*.13)+i*.37,p=w%1,c=(w|0)*2.4+i*2.1,v=.055*(1+F+.4*s.spin);o.position.set(x+Math.cos(c)*v*p,y+(.75+.35*Math.sin(c*3))*v*p-.07*p*p,z+Math.sin(c)*v*p);o.rotation.set(0,0,c+t*6);o.scale.setScalar(Math.max(.001,(1-p)*(.24+.14*(i%2))));o.updateMatrix();u.sp.setMatrixAt(i,o.matrix)}
  u.ax.instanceMatrix.needsUpdate=u.balls.instanceMatrix.needsUpdate=u.sp.instanceMatrix.needsUpdate=true},
 // a spit of fuse, a broadside you feel in the floor, thunder rolling off, then the next bomb: tok, tok, CLANG of the lid
 fire(v){const j=.95+Math.random()*.1;v.noise({type:'highpass',f:5200,t:.03,g:.5}).noise({type:'lowpass',f:3400,f2:240,q:.5,t:.26,g:1}).tone({type:'triangle',f:210*j,f2:36,t:.42,g:.85,drive:.5,lp:900}).tone({type:'sine',f:92*j,f2:29,t:.55,g:.8}).thump(1.1,150,.3)
   .sample('cannon',{g:.8,rate:.85}).noise({type:'lowpass',f:520,f2:80,q:.7,t:.95,g:.5,delay:.05,a:.03}).noise({f:300,f2:120,q:1.2,t:.5,g:.22,delay:.32,a:.08})
   .tone({type:'triangle',f:430,f2:300,t:.05,g:.2,delay:.24}).tone({type:'triangle',f:360,f2:240,t:.06,g:.22,delay:.42}).noise({f:2300,q:5,t:.045,g:.38,delay:.5}).tone({f:1180*j,f2:1120,t:.16,g:.1,delay:.5}).tone({f:1790*j,t:.1,g:.05,delay:.5})},
 // lid creaks open, three iron bombs drop into the brass gutter (each clonk lower), lid slams, the jaw rattles
 reloadSound(v){v.noise({f:900,f2:1700,q:6,t:.13,g:.2,delay:.14});for(let i=0;i<3;i++){const d=.55+.357*i+.19;v.thump(.55,170-i*18,.1,d).tone({type:'triangle',f:620-i*70,f2:560-i*70,t:.16,g:.17,delay:d}).noise({f:1700-i*150,q:4,t:.035,g:.4,delay:d}).tone({type:'triangle',f:640-i*70,t:.08,g:.07,delay:d+.12})}
  v.noise({f:2300,q:5,t:.05,g:.45,delay:1.76}).tone({f:1180,f2:1110,t:.2,g:.13,delay:1.76}).thump(.5,150,.09,1.76);for(let i=0;i<4;i++)v.noise({f:1250,q:3,t:.014,g:.22,delay:1.86+i*.05})}};
