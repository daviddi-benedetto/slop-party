// Rattler: the Ultimate assault rifle. Pressed gunmetal body, honey-orange wood, a curved ribbed magazine with a window that empties, and a
// brass rattle (like the snake's tail) riding on top that shakes with every shot. Bolt knob, rattle, magazine, trigger and barrel heat all move.
let WOOD=null;
/** Oiled orange-brown wood with long painted grain; made once and shared by every copy. */
function wood(k){if(WOOD)return WOOD;const map=k.canvasTex(256,256,(g,w,h)=>{g.fillStyle='#c9702c';g.fillRect(0,0,w,h);
  for(let i=0;i<46;i++){const y=(i*37.7)%h,d=i%3;g.strokeStyle=['rgba(120,54,18,.3)','rgba(238,150,76,.32)','rgba(150,72,24,.28)'][d];g.lineWidth=1.5+(i*7%5);
   for(const o of[-h,0,h]){g.beginPath();for(let x=0;x<=w;x+=16)g.lineTo(x,y+o+Math.sin(x/w*Math.PI*2+i)*5+Math.sin(x/w*Math.PI*4+i*2)*2);g.stroke()}}},{repeat:[1,1]});
 WOOD=new k.THREE.MeshPhysicalMaterial({map,roughness:.42,clearcoat:.5,clearcoatRoughness:.3});return WOOD}
/** Lay the grain along the gun, whatever shape the piece is. */
const grain=g=>{g=g.index?g.toNonIndexed():g;const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getZ(i)*3.2,(p.getY(i)+p.getX(i)*.8)*7);return g};
const R=.27,Z0=-.1,arc=(a,r)=>[R-Math.cos(a)*r-Z0,-Math.sin(a)*r];   // the magazine curves forward round one centre: [forward, y]
export default {id:'AssaultRifle',name:'Rattler',desc:'Full auto, 30 rounds\nkicks up as you hold it',tier:3,cls:'rifle',
 auto:true,aim:'sight',recoil:[.85,.35],rpm:560,damage:25,head:2,mag:30,reload:1.7,equip:.35,spread:2,pellets:1,knock:.6,range:90,falloff:[35,90,.7],move:.97,
 proj:{kind:'hitscan',color:0xffb52e,length:2.2,radius:.03},
 hip:[.195,-.182,-.43],hipRot:[.03,.12,-.02],adsDist:.3,zoom:.78,kick:1.35,
 build(k){const rbox=(w,h,d,r)=>k.rbox(w,h,d,r,Math.max(w,h,d)>.05?2:1),{C,THREE,cyl,cylZ,ball,torus,lathe,extrude,mesh,group,bake,mat,plastic,metal}=k,S=new THREE.Group(),V=THREE.Vector3,q=Math.PI/2;
  const gun=mat(0x566272,{rough:.36,metal:.4}),lite=mat(0x8995a5,{rough:.38,metal:.5}),dark=mat(0x23262d,{rough:.55}),brass=mat(0xf2b441,{rough:.26,metal:.8}),red=plastic(C.red),W=wood(k);
  const side=(p,w,b=.008)=>extrude(p,w-2*b,b).rotateY(q);            // side outline [forward, y] given a width
  const add=(g,m,...a)=>S.add(mesh(g,m,...a)),wd=(g,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);S.add(mesh(grain(g),W))};
  // receiver: one fat pressing, stepped top cover, raised panels, rivets
  add(side([[-.075,.012],[-.06,-.002],[.185,-.002],[.2,.012],[.2,.07],[.19,.078],[-.06,.078],[-.075,.062]],.082,.01),gun);
  add(cylZ(.036,.036,.17,28),lite,0,.07,-.022,0,0,0,[1.02,.86,1]);add(ball(.036,20),lite,0,.07,.063,0,0,0,[1.02,.86,.5]);
  for(let i=0;i<4;i++)add(torus(.0355,.0048,26),lite,0,.07,.0-i*.03,0,0,0,[1.04,.9,1]);
  for(const s of[-1,1]){add(rbox(.008,.03,.085,.004),lite,s*.041,.018,.012);add(rbox(.01,.05,.05,.005),gun,s*.041,.026,-.168);
   for(let i=0,z;i<2;i++){z=i?-.026:.052;add(ball(.0056,10),brass,s*.0455,.018,z)}
   const c=[];for(let i=0;i<=26;i++){const a=i*.52,r=.0195-i*.00062;c.push([s*(.0475+i*.00012),.03+Math.sin(a)*r,-.168+Math.cos(a)*r])}c.unshift([s*.0475,.018,-.137]);add(k.tube(c,.0032,64),brass);add(ball(.0052,10),brass,s*.049,.0165,-.136,0,0,0,[.9,.9,1.5])}
  add(rbox(.01,.017,.135,.005),dark,-.0385,.055,-.075);add(rbox(.012,.026,.06,.005),dark,.038,.055,-.07);add(rbox(.014,.02,.04,.005),brass,.0362,.055,-.066);   // bolt slot, ejection port
  for(const s of[-1,1])add(rbox(.006,.0065,.25,.003),lite,s*.041,.0405,-.062);
  for(let i=0;i<4;i++)add(rbox(.004,.024,.0035,.0015),brass,-.0295,.018,.092+i*.0085,0,0,0);add(rbox(.0045,.0035,.042,.0015),brass,-.0297,.018,.105,.42);
  add(cyl(.0105,.0105,.01,16).rotateZ(q),dark,-.045,.03,.032);add(rbox(.009,.009,.032,.004),red,-.0505,.027,.022,.35);                                       // selector
  add(side([[.055,.006],[.155,.006],[.152,-.024],[.06,-.024]],.068,.007),gun);                                                                              // magazine well
  // grip, trigger guard, stock with a steel strap and rubber pad
  wd(side([[-.028,.004],[.026,.004],[.02,-.03],[.012,-.052],[.004,-.078],[-.012,-.108],[-.058,-.102],[-.052,-.07],[-.036,-.03]],.052,.013));add(side([[-.01,-.104],[-.06,-.098],[-.063,-.11],[-.013,-.117]],.056,.006),dark);
  add(torus(.027,.0052,26),dark,0,-.014,-.036,0,q);add(ball(.0062,10),brass,-.0262,-.045,.026);
  wd(side([[-.066,.052],[-.1,.047],[-.13,.042],[-.13,-.044],[-.118,-.044],[-.1,-.02],[-.066,-.002]],.06,.018));add(side([[-.143,.048],[-.157,.046],[-.157,-.056],[-.143,-.054]],.066,.009),dark);
  for(let i=0;i<5;i++)add(rbox(.05,.0075,.009,.0035),gun,0,.023-i*.0135,.166);for(const y of[.036,-.045])add(cyl(.0062,.0062,.006,14).rotateX(q),brass,0,y,.166);
  add(side([[-.068,.066],[-.082,.066],[-.082,.0],[-.068,-.004]],.072,.007),gun);add(torus(.0095,.003,16),brass,-.0305,-.02,.122,0,q);
  // fore-end: a boat of wood under the barrel, two cheeks beside the rattle, steel caps
  wd(side([[.2,.05],[.2,-.012],[.225,-.022],[.3,-.018],[.345,-.004],[.345,.05]],.082,.017));for(const s of[-1,1]){wd(rbox(.019,.03,.135,.009),s*.037,.055,-.273);for(let i=0;i<4;i++)add(rbox(.006,.011,.02,.003),dark,s*.0405,.02,-.232-i*.028)}
  add(side([[.196,.066],[.21,.066],[.21,-.02],[.196,-.02]],.096,.006),lite);add(side([[.338,.086],[.356,.086],[.356,-.012],[.338,-.006]],.092,.008),lite);
  // barrel, gas block, muzzle brake with side ports
  add(cylZ(.016,.018,.12,24),gun,0,.036,-.39);add(cylZ(.0115,.0115,.29,18),dark,0,.083,-.235);add(rbox(.04,.062,.03,.009),gun,0,.056,-.378);
  add(lathe([[.0,0],[.023,0],[.029,.006],[.029,.016],[.023,.02],[.023,.032],[.03,.036],[.03,.048],[.024,.052],[.024,.06],[.033,.066],[.033,.082],[.027,.088],[.016,.088],[.014,.07]],28).rotateX(-q),gun,0,.036,-.412,0,0,0,[1.28,1.28,1]);add(torus(.0415,.0055,28),brass,0,.036,-.486);
  // sights: brass-tipped post and an open notch
  add(rbox(.013,.044,.015,.004),gun,0,.102,-.378);add(rbox(.008,.016,.01,.003),red,0,.1255,-.378);for(const s of[-1,1]){add(rbox(.007,.024,.018,.003),gun,s*.0205,.1,-.378,0,0,-s*.3);add(rbox(.0125,.028,.022,.004),dark,s*.0165,.117,.03)}add(rbox(.05,.024,.038,.007),dark,0,.103,.03);
  const g=new THREE.Group();g.add(bake(S));const U=g.userData;
  // moving parts: bolt knob, two halves of the rattle, trigger, magazine and its rounds, hot barrel
  U.bolt=bake(group(mesh(cyl(.0062,.0062,.026,14).rotateZ(q),brass,-.05,.055,0),mesh(ball(.0135,18),brass,-.067,.055,0)));U.bolt.position.z=-.122;
  const bead=i=>{const r=.0375-i*.0022;return mesh(lathe([[.012,-.0125],[r*.84,-.0125],[r*.97,-.0095],[r,-.004],[r*.96,.002],[r*.8,.0075],[r*.64,.0115],[.012,.0125]],26).rotateX(-q),brass,0,.083,-.132-i*.0262)};
  U.ra=bake(group(bead(0),bead(2),bead(4),bead(6)));U.rb=bake(group(bead(1),bead(3),bead(5)));
  U.trig=mesh(side([[-.004,.004],[.006,.004],[.004,-.012],[.012,-.026],[.004,-.027],[-.004,-.012]],.014,.003),red,0,0,-.034);
  const M=new THREE.Group(),N=14,out=[],inn=[];for(let i=0;i<=N;i++){const a=i/N*.66;out.push(arc(a,R-.04));inn.unshift(arc(a,R+.04))}M.add(mesh(side([...out,...inn],.05,.008),gun));
  for(let i=1;i<7;i++){const a=.05+i*.093,[f,y]=arc(a,R);M.add(mesh(rbox(.057,.0085,.087,.004),gun,0,y,-f,a))}
  const sl=[],sr=[];for(let i=0;i<=N;i++){const a=.13+i/N*.49;sl.push(arc(a,R-.014));sr.unshift(arc(a,R+.018))}M.add(mesh(side([...sl,...sr],.0585,.003),dark));
  U.mag=bake(M);const B=new THREE.Group(),[pf,py]=arc(.67,R),shell=cylZ(.0036,.005,.026,9).toNonIndexed();B.add(mesh(rbox(.062,.016,.094,.007),brass,0,py,-pf,.67));U.n=10;for(let i=0;i<U.n;i++){const a=.155+i*.0485,[f,y]=arc(a,R+.002);B.add(mesh(shell,brass,-.0285,y,-f,a),mesh(shell,brass,.0285,y,-f,a))}
  const rb=bake(B);U.rounds=rb.children[0];U.per=shell.attributes.position.count*2;U.base=U.rounds.geometry.attributes.position.count-U.n*U.per;U.mag.add(rb);
  U.hot=new THREE.MeshStandardMaterial({color:0x2a2c33,roughness:.5,emissive:0xff4208,emissiveIntensity:0});U.glow=mesh(cylZ(.0315,.0315,.05,20),U.hot,0,.036,-.446);U.heat=0;U.shake=0;
  g.add(U.bolt,U.ra,U.rb,U.trig,U.mag,U.glow);U.muzzle=new V(0,.036,-.502);U.sight=new V(0,.1335,.03);return g},
 anim(g,s,dt){const U=g.userData,f=s.fire,r=s.reload,sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
  U.heat+=((s.spin>.5||f>.5?1:0)-U.heat)*Math.min(1,dt*(f>.1?1.1:.7));U.shake=Math.max(f,U.shake-dt*4);          // barrel warms while you hold the trigger
  const rack=r>=0?sm(.76,.84,r)*(1-sm(.86,.9,r)):0,w=U.shake;U.bolt.position.z=-.122+Math.max(Math.min(1,f*1.5),rack)*.088;
  U.ra.position.set(Math.sin(s.t*151)*.0016*w,Math.abs(Math.sin(s.t*118))*.0042*w,f*.008);U.rb.position.set(Math.sin(s.t*139+2)*-.0016*w,Math.abs(Math.cos(s.t*127))*.0042*w,-f*.006);U.ra.rotation.z=Math.sin(s.t*88)*.09*w;U.rb.rotation.z=-U.ra.rotation.z;
  U.trig.rotation.x=-(s.spin>.05||f>.3?.3:0);U.hot.emissiveIntensity=U.heat*U.heat*3.2+f*1.6;
  const out=r>=0?sm(.1,.3,r)*(1-sm(.5,.66,r)):0;U.mag.position.set(0,-out*.26-f*.003,-out*.05);U.mag.rotation.x=out*.5+Math.sin(s.t*96)*.012*w;U.mag.visible=out<.97;
  const a=r>=0?(r>.4?1:0):s.ammo;U.rounds.geometry.setDrawRange(0,U.base+Math.ceil(a*U.n-.001)*U.per)},
 // a dry crack, a barking wooden body, a deep punch, then the brass rattle answering behind it
 fire(v){const p=.95+Math.random()*.1;v.noise({type:'highpass',f:2600,f2:1400,t:.035,g:.55}).noise({f:1500*p,f2:320,q:.6,t:.13,g:.6}).tone({type:'sawtooth',f:330*p,f2:62,t:.11,g:.42,drive:.6,lp:2100}).thump(1,142*p,.15)
  .tone({type:'triangle',f:3150*p,f2:2500,t:.03,g:.12,delay:.03,fm:{f:410,d:700}}).tone({type:'triangle',f:3900*p,f2:3000,t:.035,g:.09,delay:.055,fm:{f:530,d:800}})},
 reloadSound(v){v.noise({f:1800,f2:700,t:.05,g:.35,delay:.18}).tone({type:'square',f:420,f2:210,t:.04,g:.14,delay:.18,lp:1600}).noise({f:1200,f2:400,t:.07,g:.5,delay:1.08}).thump(.6,170,.09,1.08).noise({f:2600,f2:1500,t:.04,g:.35,delay:1.34}).noise({f:1900,f2:800,t:.05,g:.45,delay:1.47}).tone({type:'triangle',f:2900,f2:2300,t:.06,g:.12,delay:1.48,fm:{f:380,d:600}})}};
