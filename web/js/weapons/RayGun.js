// Ray Gun: a 1950s tin-toy space pistol. Red teardrop body, brass V fins, a glass plasma chamber with climbing rings, a dish that
// slams back with every shot, and an ammo gauge on its tail that faces the player the whole game.
const AY=.042,GREEN=0x35ff2a,BRASS=0xf0a93a;                                      // AY = height of the barrel line above the grip
const BODY=[[.031,-.071],[.038,-.064],[.0455,-.047],[.0495,-.02],[.05,.006],[.0485,.03],[.0455,.055],[.039,.082],[.031,.104],[.024,.122]];   // [radius, distance forward]
let dialMat=null;                                                                 // the gauge's painted face, shared by every Ray Gun
export default {id:'RayGun',name:'Ray Gun',desc:'Green plasma rings that splash\nnear misses still hurt',tier:3,cls:'pistol',
 auto:false,aim:'sight',recoil:[1.5,.3],rpm:280,damage:40,head:1.5,mag:14,reload:2.1,equip:.35,spread:1,pellets:1,knock:.9,range:160,move:1,
 proj:{kind:'bolt',color:0x46ff36,speed:65,radius:.1,length:.9,life:2.5,explode:1.6,trail:{color:0x46ff36,width:.085,life:.24},
  build(k){const {torus,ball,mesh,glow,group}=k,hot=glow(0xc8ffb0,3),g=glow(GREEN,2.6);                 // a hot bead pushing three smoke rings of plasma
   return group(mesh(ball(.042,14),hot,0,0,-.05,0,0,0,[1,1,1.7]),mesh(torus(.088,.019,26),g,0,0,-.03),mesh(torus(.064,.014,22),g,0,0,.07),mesh(torus(.042,.01,18),g,0,0,.15))}},
 hip:[.148,-.15,-.335],hipRot:[.02,.12,.06],adsDist:.46,zoom:.8,kick:1.25,
 build(k){const {C,THREE,cylZ,ball,lathe,tube,mesh,group,plastic,mat,glow,glass,bake,canvasTex}=k,V=THREE.Vector3,V2=THREE.Vector2,PI=Math.PI,
   rbox=(w,h,d,r)=>k.rbox(w,h,d,r,2),torus=(R,r,n=32)=>new THREE.TorusGeometry(R,r,8,n),cap=(r,l,n=8)=>new THREE.CapsuleGeometry(r,l,3,n),extrude=(p,d,b)=>k.extrude(p,d,b,2);   // lighter versions: this gun has many small parts
  const red=plastic(0xdb2a20),brass=mat(BRASS,{rough:.26,metal:.78}),dark=plastic(C.charcoal),cream=plastic(C.cream),lit=mat(0x067a1c,{emissive:0x06ff2c,glow:.7,rough:.35}),stat=new THREE.Group();
  const turn=(p,n=36)=>lathe(p,n).rotateX(-PI/2).translate(0,AY,0);              // [radius, forward] turned round the barrel line
  const curve=new THREE.SplineCurve(BODY.map(p=>new V2(...p))),pts=curve.getPoints(36),rAt=f=>{for(let i=1;i<pts.length;i++)if(pts[i].y>=f){const a=pts[i-1],b=pts[i];return a.x+(b.x-a.x)*(f-a.y)/(b.y-a.y)}return .03};
  const band=(a,b,h,m)=>{const p=[[rAt(a)-.002,a]];for(let i=0;i<=5;i++){const f=a+(b-a)*(.12+.76*i/5);p.push([rAt(f)+h*(i%5?1:.75),f])}p.push([rAt(b)-.002,b]);return mesh(turn(p,34),m)};
  const add=(...o)=>stat.add(...o);
  // body: a teardrop cut in two by its glass heart. Red tail and nose, brass hoops, cream racing band, rivets
  const part=(a,b)=>[[.004,a],...pts.filter(p=>p.y>a+.001&&p.y<b-.001).map(p=>[p.x,p.y]),[rAt(b),b],[.004,b]];
  add(mesh(turn(part(-.071,-.022),36),red),mesh(turn(part(.056,.122),36),red),band(-.026,-.0165,.0042,brass),band(.0515,.0605,.0042,brass),band(-.057,-.051,.0024,brass),band(.076,.09,.0022,cream),band(.108,.123,.0034,brass));
  for(let i=0;i<10;i++){const a=(i+.5)/10*PI*2,r=rAt(-.036)+.0008;add(mesh(ball(.0034,8),brass,Math.sin(a)*r,AY+Math.cos(a)*r,.036))}
  // plasma chamber: dark end plates, and four brass bars that hug the glass (none where the player looks in)
  add(mesh(turn([[.004,-.0168],[.047,-.0166],[.047,-.0125],[.02,-.0105],[.013,-.004],[.004,-.002]]),dark),mesh(turn([[.004,.041],[.012,.043],[.02,.0485],[.044,.05],[.044,.0535],[.004,.054]]),dark));
  for(const a of[.12,1.75,PI+.1,-1.75]){const q=[-.02,0,.018,.036,.056].map(f=>[Math.sin(a)*(rAt(f)+.0025),AY+Math.cos(a)*(rAt(f)+.0025),-f]);add(mesh(tube(q,.0042,14),brass))}
  // coolant hose from tail to nose, low on the outer side so it never covers the glass
  add(mesh(tube([[.04,.066,.04],[.057,.07,.02],[.0605,.066,-.02],[.055,.062,-.06],[.04,.056,-.086],[.031,.052,-.092]],.0054,26),dark),mesh(ball(.0088,10),brass,.04,.066,.042),mesh(ball(.0085,10),brass,.032,.053,-.09));
  // sights: cream rear notch, bead on a brass post
  add(mesh(rbox(.028,.009,.014,.003),dark,0,AY+.0525,.022),mesh(rbox(.0068,.013,.01,.003),cream,-.0102,AY+.059,.022),mesh(rbox(.0068,.013,.01,.003),cream,.0102,AY+.059,.022),mesh(rbox(.006,.038,.009,.0028),brass,0,AY+.043,-.115),mesh(ball(.0052,10),cream,0,AY+.064,-.115));
  // raked grip: charcoal frame, cream panels with grooves, brass screws and butt cap
  const side=(p,d,b)=>extrude(p,d,b).rotateY(-PI/2),S=(...q)=>{const s=new THREE.Shape();s.moveTo(q[0],q[1]);for(let i=2;i<q.length;i+=4)s.quadraticCurveTo(q[i],q[i+1],q[i+2],q[i+3]);return s};
  add(mesh(side(S(-.024,.006,-.02,-.03,-.002,-.058,.01,-.085,.014,-.108,.034,-.114,.055,-.108,.056,-.07,.04,-.04,.032,-.02,.04,.006),.022,.0065),dark));
  add(mesh(side(S(-.01,-.018,0,-.04,.012,-.062,.02,-.08,.023,-.094,.034,-.1,.045,-.094,.045,-.066,.031,-.04,.022,-.028,.02,-.018,.004,-.012,-.01,-.018),.034,.0045),cream));
  add(mesh(side(S(.009,-.106,.034,-.113,.06,-.106,.066,-.116,.056,-.121,.034,-.128,.014,-.121,.006,-.114,.009,-.106),.03,.005),brass));
  for(const s of[-1,1]){for(let i=0;i<4;i++)add(mesh(cap(.0022,.018,8),dark,s*.0215,-.046-i*.0125,.0155+i*.0058,PI/2-.35));add(mesh(cylZ(.0058,.0058,.004,14).rotateY(PI/2),brass,s*.0215,-.028,.008),mesh(rbox(.0015,.0014,.008,.0005),dark,s*.0238,-.028,.008,.6))}
  add(mesh(turn([[.02,.12],[.02,.138],[.0125,.142],[.0125,.225]],20),dark));                       // the neck the emitter slides on
  // trigger and its guard, belly keel the flask plugs into
  add(mesh(torus(.0255,.0048,28),brass,0,-.021,-.043,0,PI/2),mesh(extrude(S(-.006,.012,-.001,-.006,-.009,-.022,.001,-.022,.008,-.006,.006,.012),.006,.0025).rotateY(-PI/2),red,0,-.012,-.034),mesh(rbox(.026,.022,.075,.009),dark,0,-.003,-.052),mesh(rbox(.024,.026,.026,.008),brass,0,.006,-.094),mesh(lathe([[.0085,-.0095],[.0125,-.009],[.0125,.004],[.0085,.005]],16),brass,0,-.012,-.095,.3));
  const bez=group(mesh(torus(.0285,.0052,36),brass),mesh(cylZ(.031,.0285,.014,36),brass,0,0,-.0085));bez.position.set(0,AY+.002,.074);bez.rotation.x=-.2;add(bez);   // bezel of the tail gauge
  const g=bake(stat),u=g.userData;
  // the glass and what lives inside it
  const gl=mesh(turn(pts.filter(p=>p.y>-.021&&p.y<.057).map(p=>[p.x-.0005,p.y]),36),glass(0x7dffa0,.13));gl.castShadow=false;g.add(gl);
  u.core=mesh(cylZ(.0075,.0075,.052,14),glow(0x7dff6a,1.5),0,AY,-.019);
  u.rings=new THREE.InstancedMesh(torus(.0405,.0042,34),mat(0x067a1c,{emissive:0x06ff2c,glow:1.25,rough:.3}),4);u.rings.frustumCulled=false;u.tmp=new THREE.Object3D();g.add(u.core,u.rings);
  // fins: swept rocket fins in a V, hinged on the barrel line so they flare
  const fin=extrude(S(.022,.043,.044,.054,.06,.082,.072,.103,.093,.104,.107,.102,.1,.09,.086,.064,.07,.03,.045,.032,.022,.043),.006,.0036).rotateY(-PI/2),rib=extrude(S(.045,.054,.06,.066,.074,.092,.082,.097,.08,.088,.071,.066,.065,.05,.055,.048,.045,.054),.0105,.002).rotateY(-PI/2);
  const f0=group(...[-1,1].flatMap(s=>[mesh(fin,brass,0,0,0,0,0,s*1.14),mesh(rib,red,0,0,0,0,0,s*1.14)]));u.fins=bake(f0);u.fins.position.set(0,AY,0);g.add(u.fins);
  // emitter: heat discs and the big dish, one sliding piece
  const T=(p,n=36)=>lathe(p,n).rotateX(-PI/2);
  u.dish=bake(group(...[[.151,.03],[.163,.0265],[.175,.023]].map(([f,r])=>mesh(T([[.012,f-.004],[r-.002,f-.003],[r,f],[r-.002,f+.003],[.012,f+.004]]),brass)),
   mesh(T([[.012,.212],[.02,.2135],[.034,.221],[.046,.2345],[.0515,.248],[.0525,.2525],[.05,.2545],[.047,.2525],[.041,.24],[.03,.2295],[.012,.2255]],36),brass),mesh(T([[.0445,.2455],[.0465,.2475],[.0445,.2505],[.042,.2475],[.0445,.2455]]),lit),mesh(torus(.0522,.0028,34),lit,0,0,-.2475),
   mesh(T([[.0125,.225],[.012,.24],[.0075,.252],[.0055,.258]],18),brass),mesh(ball(.0098,16),lit,0,0,-.262)));u.dish.position.y=AY;g.add(u.dish);
  // plasma flask under the nose: drops out and is replaced on a reload
  u.flask=bake(group(mesh(lathe([[.0001,-.046],[.0095,-.0445],[.0165,-.036],[.0185,-.026],[.0155,-.015],[.0095,-.008],[.0095,0]],24),lit)));
  u.flask.position.set(0,-.012,-.095);u.flask.rotation.x=.3;g.add(u.flask);
  // tail gauge: brass bezel, painted face, red needle that follows the ammo
  if(!dialMat){const t=canvasTex(256,256,(c,w)=>{const m=w/2;c.fillStyle='#fff3d8';c.fillRect(0,0,w,w);c.lineWidth=26;for(const[a,b,q]of[[2.36,3.3,'#e8382c'],[3.3,4.5,'#ffb52e'],[4.5,7.07,'#38b83a']]){c.strokeStyle=q;c.beginPath();c.arc(m,m,92,a,b);c.stroke()}
    c.strokeStyle='#2e333d';for(let i=0;i<=10;i++){const a=2.36+i*.471,L=i%5?18:32;c.lineWidth=i%5?6:10;c.beginPath();c.moveTo(m+Math.cos(a)*106,m+Math.sin(a)*106);c.lineTo(m+Math.cos(a)*(106-L),m+Math.sin(a)*(106-L));c.stroke()}
    c.fillStyle='#2e333d';c.beginPath();for(const[x,y]of[[8,46],[-16,84],[-2,84],[-10,112],[20,72],[4,72]])c.lineTo(m+x,m+y-14);c.fill()});
   dialMat=new THREE.MeshStandardMaterial({map:t,roughness:.5,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.22})}
  const D=u.dial=new THREE.Group();u.needle=bake(group(mesh(rbox(.0036,.023,.0022,.001),red,0,.0065,.0025),mesh(ball(.0048,12),red,0,0,.002)));u.needle.position.z=.001;
  D.add(mesh(new THREE.CircleGeometry(.0265,32),dialMat),u.needle);D.position.set(0,AY+.002,.074);D.rotation.x=-.2;g.add(D);
  u.flow=0;u.nd=0;u.nv=0;u.muzzle=new V(0,AY,-.275);u.sight=new V(0,AY+.066,0);return g},
 anim(g,s,dt){const u=g.userData,o=u.tmp,F=s.fire,R=s.reload,on=R>=0,d=Math.min(dt||0,.05),cl=x=>Math.max(0,Math.min(1,x)),ez=x=>x*x*(3-2*x);
  const drain=on?1-ez(cl(R/.22)):1,fill=on?ez(cl((R-.62)/.34)):1,E=on?Math.max(drain,fill):1,amt=on?(R<.5?s.ammo*drain:fill):s.ammo;
  u.flow=(u.flow+d*(.55+s.spin*1.2+F*7+(on&&R>.62?4:0)))%1;                      // rings climb towards the dish, and race when it fires or refills
  for(let i=0;i<4;i++){const p=(i/4+u.flow)%1,q=Math.sin(p*Math.PI);o.position.set(0,AY,-.001-.04*p);o.scale.setScalar(Math.max(.001,E*(.35+.65*amt)*Math.sqrt(q)*(.92+.2*F+.04*Math.sin(s.t*9+i*2))));o.scale.z=o.scale.x*(1+F);o.updateMatrix();u.rings.setMatrixAt(i,o.matrix)}
  u.rings.instanceMatrix.needsUpdate=true;const c=Math.max(.05,E)*(1+1.9*F+.12*Math.sin(s.t*17));u.core.scale.set(c,c,1);
  u.dish.position.z=.021*F;u.dish.rotation.z+=d*F*9;u.dish.scale.x=u.dish.scale.y=1+.14*F*(1-F)*4*.5;          // the dish slams home and springs back
  const flare=F*.15+(on?Math.sin(cl(R/.9)*Math.PI)*.26:0)+.012*Math.sin(s.t*2.2);u.fins.scale.set(1+flare,1-flare*.35,1);
  const out=on?ez(cl((R-.12)/.16))*(1-ez(cl((R-.42)/.16))):0;u.flask.position.y=-.012-.2*out;u.flask.rotation.x=.3+1.1*out;u.flask.scale.setScalar((on&&R>.28&&R<.42?.001:1)*(1+.1*F));
  const want=amt,a=(want-u.nd)*260-u.nv*13+F*(Math.sin(s.t*160))*40;u.nv+=a*d;u.nd+=u.nv*d;if(!d||Math.abs(u.nd)>2)u.nd=want;if(!u.woke){u.woke=1;u.nd=want;u.nv=0}
  u.needle.rotation.z=2.356-4.712*u.nd},
 // "wee-YOWM": a glassy snap, a wobbling saucer tone that falls two octaves, a throaty second voice and a soft echo of itself
 fire(v){const j=.96+Math.random()*.08;
  v.noise({type:'highpass',f:5200,f2:2200,t:.028,g:.42}).noise({f:1900,f2:320,q:1.4,t:.13,g:.4})
   .tone({type:'triangle',f:1250*j,f2:190,t:.24,g:.42,fm:{f:47,d:150}}).tone({type:'sawtooth',f:620*j,f2:88,t:.2,g:.2,drive:.4,lp:1700,fm:{f:47,d:60}})
   .tone({type:'sine',f:2500*j,f2:1250,t:.06,g:.16}).tone({type:'triangle',f:900*j,f2:170,t:.2,g:.09,delay:.11,fm:{f:47,d:110}}).thump(.85,118,.18)},
 reloadSound(v){v.noise({f:900,f2:300,t:.08,g:.3,delay:.18}).tone({type:'triangle',f:700,f2:110,t:.3,g:.14,delay:.04,fm:{f:22,d:60}}).tone({f:330,f2:150,t:.06,g:.3,delay:.24})   // plasma sighs out, flask unplugs
  .noise({f:2400,f2:700,t:.05,g:.4,delay:1.0}).thump(.45,160,.09,1.0);for(let i=0;i<6;i++)v.tone({type:'sine',f:260+i*85,f2:420+i*120,t:.07,g:.13,delay:1.16+i*.095});v.tone({type:'triangle',f:1480,t:.22,g:.14,delay:1.76})}};
