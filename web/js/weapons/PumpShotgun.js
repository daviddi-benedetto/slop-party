// Shawty: a sawn-off toy pump shotgun. Fat blue barrel, walnut pump and grip, brass trim, six red shells on its cheek that ARE the ammo counter.
// After each shot the pump racks: bolt back, spent shell out (fx/muzzle.js throws it at .3 s), fresh shell up, slam shut.
const HALF=Math.PI/2,MAG=6,SPENT=.3,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),seg=(t,a,b)=>clamp((t-a)/(b-a)),out=t=>1-(1-t)**3,inn=t=>t*t*t;
let wood,paint;
/** Oiled walnut: long flowing grain along v, with darker figure and a few pores. */
function walnut(k){if(wood)return wood;const map=k.canvasTex(256,512,(g,w,h)=>{g.fillStyle='#8a4c26';g.fillRect(0,0,w,h);
  for(let i=0;i<70;i++){const x=(i*37.7)%w,a=6+(i*13)%16,f=1+(i%3),dark=i%5<3;g.strokeStyle=dark?`rgba(58,26,10,${.12+(i%4)*.09})`:`rgba(214,140,78,${.12+(i%3)*.08})`;g.lineWidth=1.5+(i*7)%6;
   for(const o of[-w,0,w]){g.beginPath();for(let y=0;y<=h;y+=16){const X=x+o+Math.sin(y/h*Math.PI*2*f+i)*a;y?g.lineTo(X,y):g.moveTo(X,y)}g.stroke()}}
  for(let i=0;i<150;i++){g.fillStyle='rgba(40,18,8,.35)';g.fillRect((i*53.3)%w,(i*97.1)%h,1.5,10+(i*7)%18)}},{repeat:[1,1]});
 wood=new k.THREE.MeshPhysicalMaterial({map,roughness:.5,clearcoat:.45,clearcoatRoughness:.3});return wood}
/** Steel-blue paint, brushed on thick: soft light and dark patches plus a few honest scratches. */
function blue(k){if(paint)return paint;const map=k.canvasTex(256,256,(g,w,h)=>{g.fillStyle='#4a83b8';g.fillRect(0,0,w,h);
  for(let i=0;i<26;i++){const x=(i*71)%w,y=(i*113)%h,r=30+(i*17)%50;for(const o of[-w,0,w])for(const p of[-h,0,h]){const q=g.createRadialGradient(x+o,y+p,0,x+o,y+p,r);q.addColorStop(0,i%2?'rgba(36,74,118,.28)':'rgba(120,172,214,.24)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(0,0,w,h)}}
  g.lineCap='round';for(let i=0;i<16;i++){const x=(i*89)%w,y=(i*61)%h,l=5+(i*11)%16;g.strokeStyle='rgba(205,226,240,.5)';g.lineWidth=1+(i%2);g.beginPath();g.moveTo(x,y);g.lineTo(x+l,y+(i%5-2)*2);g.stroke()}},{repeat:[1,1]});
 paint=new k.THREE.MeshPhysicalMaterial({map,roughness:.38,clearcoat:.7,clearcoatRoughness:.22});return paint}
/** Smooth normals weighted by face size, hard only past `crease`: big flat sides stay dead flat and the bevels round off cleanly. */
function soft(geo,crease=.8){const g=geo.index?geo.toNonIndexed():geo,p=g.attributes.position.array,n=p.length/9,F=[],at=new Map(),N=g.attributes.normal.array,cc=Math.cos(crease);
 const key=i=>Math.round(p[i]*2e4)+','+Math.round(p[i+1]*2e4)+','+Math.round(p[i+2]*2e4);
 for(let f=0;f<n;f++){const a=f*9,ux=p[a+3]-p[a],uy=p[a+4]-p[a+1],uz=p[a+5]-p[a+2],vx=p[a+6]-p[a],vy=p[a+7]-p[a+1],vz=p[a+8]-p[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;F.push([x,y,z,Math.hypot(x,y,z)||1e-12]);for(let c=0;c<3;c++){const k=key(a+c*3);(at.get(k)||at.set(k,[]).get(k)).push(f)}}
 for(let f=0;f<n;f++)for(let c=0;c<3;c++){const i=f*9+c*3,A=F[f];let x=0,y=0,z=0;for(const o of at.get(key(i))){const B=F[o];if(A[0]*B[0]+A[1]*B[1]+A[2]*B[2]>=cc*A[3]*B[3]){x+=B[0];y+=B[1];z+=B[2]}}const l=Math.hypot(x,y,z)||1;N[i]=x/l;N[i+1]=y/l;N[i+2]=z/l}
 return g}
/** Box-mapped texture coordinates in metres, so grain and paint keep one scale on every face. up = grain runs along y (grip) instead of z. */
function skin(geo,su=6,sv=3,up){const g=soft(geo),p=g.attributes.position,N=g.attributes.normal,n=p.count,a=new Float32Array(n*2);
 for(let i=0;i<n;i+=3){const nx=Math.abs(N.getX(i)+N.getX(i+1)+N.getX(i+2)),ny=Math.abs(N.getY(i)+N.getY(i+1)+N.getY(i+2)),nz=Math.abs(N.getZ(i)+N.getZ(i+1)+N.getZ(i+2));
  for(let j=i;j<i+3;j++){const x=p.getX(j),y=p.getY(j),z=p.getZ(j),lean=z+y*.45;a[j*2]=(up?(nx>nz?lean:x+.11):nx>ny&&nx>nz?y:x+.13)*su+.37;a[j*2+1]=(up?y:nx>ny&&nx>nz?z:z-y)*sv}}
 g.setAttribute('uv',new p.constructor(a,2));return g}
export default {id:'PumpShotgun',name:'Shawty',desc:'Nine roaring pellets a blast\nfor people who hug first',tier:2,cls:'shotgun',
 auto:false,shells:true,aim:'sight',recoil:[6,.9],rpm:92,damage:11.9,head:1.25,pellets:9,spread:4.4,mag:MAG,reload:1.9,equip:.4,knock:2,range:36,falloff:[8,34,.42],
 proj:{kind:'hitscan',color:0xffc659,radius:.035,length:1.2},
 hip:[.185,-.19,-.37],hipRot:[-.01,.19,.07],adsDist:.4,zoom:.88,kick:2.8,
 build(k){const {C,THREE,rbox,cylZ,cyl,ball,torus,lathe,extrude,tube,mesh,metal,mat,plastic,bake,group}=k,g=new THREE.Group(),S=new THREE.Group(),add=(...m)=>S.add(...m),bx=(w,h,d,r,s=1)=>rbox(w,h,d,r,s);
  const B=blue(k),W=walnut(k),steel=metal(0x8d99a8),dark=mat(0x23272f,{rough:.45,metal:.35}),brass=metal(C.gold),Y=.08,R=.042;   // Y = barrel axis, R = barrel radius
  // receiver: a fat body with a saddle cut into its top, where the bolt runs in plain sight
  const sh=new THREE.Shape();sh.moveTo(-.03,.006);sh.quadraticCurveTo(-.05,.036,-.036,.076);sh.quadraticCurveTo(-.026,.099,.004,.101);sh.lineTo(.024,.101);sh.lineTo(.034,.066);sh.lineTo(.128,.066);sh.lineTo(.138,.112);sh.lineTo(.186,.112);sh.lineTo(.186,.004);sh.quadraticCurveTo(.07,-.012,-.03,.006);
  add(mesh(skin(extrude(sh,.056,.014,3).rotateY(HALF)),B));
  add(mesh(bx(.052,.012,.104,.004),dark,0,.077,-.082));                                                                       // greased floor of the breech
  for(const s of[-1,1])add(mesh(bx(.008,.014,.094,.003,2),steel,s*.031,.083,-.082));                                            // bolt rails, worn bright
  add(mesh(lathe([[.026,0],[.055,0],[.059,.004],[.059,.017],[.055,.021],[.026,.021]],36).rotateX(-HALF),brass,0,Y,-.192));           // brass collar where the barrel screws in
  // barrel: short, huge, thick lip at the mouth and a black hole you can look down
  add(mesh(cylZ(R,R+.004,.235,36),B,0,Y,-.315));
  add(mesh(lathe([[.032,.03],[.032,0],[.049,0],[.0535,.006],[.0535,.034],[.049,.042],[.042,.05]],40).rotateX(-HALF).rotateY(Math.PI).translate(0,0,0),steel,0,Y,-.462));
  add(mesh(cylZ(.0325,.0325,.03,32),mat(0x0b0c10,{rough:.9}),0,Y,-.446),mesh(torus(.048,.004,28),brass,0,Y,-.424));
  // raised rib with brass bead: the sight line
  add(mesh(bx(.017,.008,.25,.003),dark,0,Y+R+.013,-.32));for(let i=0;i<6;i++)add(mesh(bx(.011,.016,.014,.003),dark,0,Y+R+.005,-.222-i*.04));
  add(mesh(cyl(.005,.007,.012,14),brass,0,Y+R+.021,-.437),mesh(ball(.0085,16),brass,0,Y+R+.031,-.437));
  for(const s of[-1,1])add(mesh(bx(.012,.022,.018,.004,2),dark,s*.0185,.135,-.006),mesh(ball(.0036,10),mat(C.cream,{rough:.5}),s*.0185,.138,.0035));   // rear notch, two cream dots
  add(mesh(bx(.054,.018,.026,.004,2),dark,0,.121,-.008));
  // the face you look at all game: a brass back plate with screws, a slot, and a fat spur hammer that stays cocked
  const bp=new THREE.Shape();bp.moveTo(-.013,-.03);bp.quadraticCurveTo(-.025,.0,-.025,.02);bp.quadraticCurveTo(-.024,.038,0,.04);bp.quadraticCurveTo(.024,.038,.025,.02);bp.quadraticCurveTo(.025,0,.013,-.03);bp.closePath();
  add(mesh(extrude(bp,.006,.0035,2),brass,0,.05,.0555,.1),mesh(bx(.017,.05,.012,.004,2),dark,0,.066,.0545,.05));
  for(const s of[-1,1])add(mesh(cyl(.0052,.0052,.005,12),steel,s*.0165,.038,.0625,HALF),mesh(bx(.0075,.0016,.002,.0006),dark,s*.0165,.038,.0652,0,0,s*.6));
  // magazine tube, its knurled brass cap and the clamp that ties it to the barrel
  add(mesh(cylZ(.021,.021,.25,28),steel,0,.017,-.305));add(mesh(lathe([[0,0],[.014,0],[.022,.005],[.026,.012],[.026,.032],[.022,.036],[0,.036]],28).rotateX(HALF).rotateY(Math.PI).rotateX(0),brass,0,.017,-.412));
  for(let i=0;i<14;i++){const a=i/14*Math.PI*2;add(mesh(cylZ(.0028,.0028,.016,6),brass,Math.cos(a)*.0262,.017+Math.sin(a)*.0262,-.434))}
  add(mesh(bx(.034,.05,.02,.006),dark,0,.045,-.41),mesh(torus(R+.003,.006,26),dark,0,Y,-.41),mesh(torus(.0235,.006,20),dark,0,.017,-.41));for(const s of[-1,1])add(mesh(cyl(.0055,.0055,.006,12),brass,s*.016,.045,-.41,0,0,HALF));
  // walnut bird's-head grip with a brass butt cap and screw
  const gr=new THREE.Shape();gr.moveTo(.012,.012);gr.quadraticCurveTo(.012,-.03,-.012,-.055);gr.quadraticCurveTo(-.03,-.085,-.036,-.115);gr.quadraticCurveTo(-.066,-.13,-.094,-.108);gr.quadraticCurveTo(-.088,-.06,-.07,-.03);gr.quadraticCurveTo(-.05,.0,-.046,.05);gr.quadraticCurveTo(-.02,.05,.012,.012);
  add(mesh(skin(extrude(gr,.03,.015,5).rotateY(HALF),11,3,true),W));
  add(mesh(bx(.056,.016,.076,.0075),brass,0,-.122,.068,-.24));for(const s of[-1,1])add(mesh(ball(.0075,14),brass,s*.029,-.035,.035,0,0,0,[.5,1,1]),mesh(bx(.002,.0022,.011,.0008),dark,s*.0325,-.035,.035,.6));
  // trigger and guard
  add(mesh(tube([[0,.0,-.008],[0,-.034,-.018],[0,-.045,-.045],[0,-.034,-.076],[0,-.004,-.086]],.0055,26),brass),mesh(extrude([[-.004,0],[.006,0],[.007,-.018],[.013,-.031],[.006,-.033],[-.002,-.02]],.006,.002).rotateY(HALF),steel,0,-.002,-.042));
  // the left cheek: leather shell carrier; right cheek: brass pins and a cream stripe
  add(mesh(bx(.007,.052,.172,.0035),mat(0x3a2317,{rough:.75}),-.0435,.03,-.082));
  for(const y of[.02,.038])add(mesh(bx(.024,.008,.168,.004),mat(0x3a2317,{rough:.75}),-.054,y,-.082));
  for(const[y,z]of[[.02,.012],[.02,-.165],[.088,.012],[.09,-.165]])add(mesh(cyl(.0062,.0062,.006,14),brass,.043,y,z,0,0,HALF),mesh(bx(.002,.0018,.009,.0006),dark,.0465,y,z,.7));
  add(mesh(cyl(.0105,.0105,.004,20),brass,-.0425,.078,.008,0,0,HALF),mesh(cyl(.0075,.0075,.011,18),steel,-.0435,.078,.008,0,0,HALF));
  add(mesh(bx(.004,.009,.15,.0019),mat(C.cream,{rough:.5}),.0425,.05,-.078));
  g.add(...bake(S).children);
  // the pump: a fat ribbed walnut fist on two action bars
  const p=new THREE.Group(),pr=[[0,0],[.03,0],[.036,.004]];for(let i=0;i<5;i++){const y=.01+i*.025;pr.push([.0405,y],[.048,y+.004],[.0502,y+.0105],[.048,y+.017],[.0405,y+.021])}pr.push([.036,.138],[.03,.142],[0,.142]);
  p.add(mesh(lathe(pr,40).scale(1.2,1,.94).rotateX(-HALF),W,0,.018,0));
  for(const z of[.001,-.143]){const t=torus(.0375,.0056,26);t.scale(1.2,.94,1);p.add(mesh(t,steel,0,.018,z))}
  for(const s of[-1,1])p.add(mesh(bx(.005,.013,.13,.002),steel,s*.0265,.022,.05));
  const pump=bake(p);pump.position.z=-.245;
  // the bolt: bright steel with a brass-ringed face and a handle on the right
  const b=new THREE.Group();b.add(mesh(cylZ(.0225,.0225,.072,28),steel,0,0,0),mesh(torus(.0215,.003,20),steel,0,0,-.026),mesh(torus(.0215,.003,20),steel,0,0,.012),mesh(tube([[.016,.004,.01],[.036,.008,.01],[.05,.014,.013]],.0052,10),steel),mesh(ball(.0095,16),steel,.052,.0155,.013));
  const bolt=bake(b);bolt.position.set(0,.089,-.093);
  // the hammer: snaps down on the shot, hauled back to full cock by the pump
  const hs=new THREE.Shape();hs.moveTo(-.009,-.006);hs.lineTo(.007,-.006);hs.quadraticCurveTo(.007,.014,.014,.022);hs.quadraticCurveTo(.022,.029,.034,.029);hs.quadraticCurveTo(.039,.035,.033,.04);hs.quadraticCurveTo(.016,.044,.004,.036);hs.quadraticCurveTo(-.008,.026,-.009,-.006);
  const h=new THREE.Group();h.add(mesh(soft(extrude(hs,.009,.004,3).rotateY(-HALF)),steel),mesh(cyl(.0085,.0085,.021,18),steel,0,0,0,0,0,HALF));for(let i=0;i<4;i++)h.add(mesh(bx(.0165,.0028,.0034,.0012),steel,0,.0445-i*.0004,.012+i*.0056,.1));
  const hammer=bake(h);hammer.position.set(0,.064,.056);
  // six shells on the cheek and a seventh that rides the bolt; instanced: red hulls, brass heads
  const hull=lathe([[0,-.032],[.006,-.032],[.0102,-.0295],[.0112,-.026],[.0112,.012],[0,.012]],14),head=lathe([[0,.011],[.0117,.011],[.0117,.024],[.0135,.0245],[.0135,.028],[.0125,.029],[.005,.029],[.0045,.0275],[0,.0275]],14);
  const hulls=new THREE.InstancedMesh(hull,plastic(0xe23a2c),MAG+1),heads=new THREE.InstancedMesh(head,brass,MAG+1);hulls.castShadow=heads.castShadow=true;
  g.add(pump,bolt,hammer,hulls,heads);
  const u=g.userData;Object.assign(u,{pump,bolt,hammer,hulls,heads,T:9,last:0,at:0,out:new Float32Array(MAG).fill(0),d:new THREE.Object3D(),muzzle:new THREE.Vector3(0,Y,-.47),sight:new THREE.Vector3(0,Y+R+.034,0)});
  for(let i=0;i<MAG;i++)seat(u,i,0);ride(u,0,0);return g},
 anim(g,s,dt){const u=g.userData;if(s.fire>u.last+.2)u.T=0;else u.T+=dt;u.last=s.fire;const T=u.T,r=s.reload;
  // k = how far the pump is back. Shot: kick, haul back, hang, slam. Reload: open while it flies, slammed shut as you catch it.
  let k=T<.6?out(seg(T,.12,.25))*(1-inn(seg(T,.34,.45))):0;if(r>=0)k=out(seg(r,.06,.16))*(1-inn(seg(r,.9,.98)));
  u.at+=(k-u.at)*Math.min(1,dt*70);const a=u.at,over=T<.6?Math.sin(seg(T,.45,.58)*Math.PI)*.004:0;
  u.pump.position.z=-.245+a*.066-over;u.bolt.position.z=-.093+a*.052;
  u.hammer.rotation.x=-.85*(T<.6?seg(T,-.01,.02)*(1-out(seg(a,.1,.8)))*(T<.3?1:0):0);
  // breech shell: the spent one is dragged out until the effect throws it, then a fresh one rises and is pushed home
  const spent=r<0&&T<SPENT,fresh=r>=0?seg(r,.8,.9):seg(T,.31,.37);ride(u,a,spent?1:fresh,spent);
  // cheek shells: gone when fired, thumbed back in one after another during a reload
  const full=r>=0?Math.max(s.ammo,(r-.12)/.7):s.ammo;for(let i=0;i<MAG;i++){const want=full*MAG>i+.01?0:1,o=u.out[i];if(o!==want){const n=want>o?Math.min(1,o+dt*7):Math.max(0,o-dt*9);u.out[i]=n;seat(u,i,n)}}
  u.hulls.instanceMatrix.needsUpdate=u.heads.instanceMatrix.needsUpdate=true},
 fire(v){v.noise({type:'highpass',f:2600,t:.035,g:.75}).noise({type:'lowpass',f:2600,f2:170,q:.5,t:.34,g:1.1}).tone({type:'sawtooth',f:210,f2:42,t:.24,g:.42,drive:.7,lp:900}).thump(1.15,105,.32).noise({f:620,f2:160,q:.6,t:.6,g:.24,delay:.05})
  .noise({f:1500,q:2.5,t:.05,g:.34,delay:.15}).tone({type:'square',f:330,f2:190,t:.04,g:.13,delay:.15,lp:1800}).noise({f:900,f2:1700,q:2,t:.09,g:.13,delay:.16})                                          // chk
  .noise({f:2500,q:2.2,t:.035,g:.5,delay:.42}).tone({type:'square',f:250,f2:120,t:.055,g:.22,delay:.42,lp:1500}).thump(.34,170,.07,.425).tone({type:'triangle',f:1850,f2:1500,t:.05,g:.06,delay:.43})},   // CHAK
 // rack open, six shells thumbed in, slam (times follow anim over the 1.9 s reload)
 reloadSound(v){v.noise({f:1500,q:2.5,t:.05,g:.4,delay:.16}).tone({type:'square',f:320,f2:180,t:.045,g:.16,delay:.16,lp:1800});for(let i=0;i<6;i++){const d=.24+i*.222;v.tone({type:'triangle',f:300+i*34,f2:200+i*20,t:.05,g:.24,delay:d}).noise({f:2100+i*90,q:3,t:.022,g:.26,delay:d+.012})}
  v.noise({f:2500,q:2.2,t:.04,g:.6,delay:1.82}).tone({type:'square',f:250,f2:115,t:.06,g:.26,delay:1.82,lp:1500}).thump(.4,165,.08,1.825)}
};
/** Shell i on the cheek; o = 0 seated, 1 gone (it hops up out of its loop and shrinks away). */
function seat(u,i,o){const d=u.d;d.rotation.set(0,0,0);d.position.set(-.0575,.027+o*.045,-.152+i*.028);d.scale.setScalar(Math.max(.001,1-o*o));put(u,i)}
/** The breech shell. a = bolt travel, n = 0 below in the magazine .. 1 in line with the barrel. */
function ride(u,a,n,spent){const d=u.d;d.rotation.set(HALF+(spent?a*-.35:(1-n)*.3),0,0);d.position.set(0,.05+.041*n+(spent?a*.008:0),-.15+(spent?a*.045:(1-n)*.02+a*.03));d.scale.setScalar(Math.max(.001,n*1.25));put(u,MAG)}
function put(u,i){u.d.updateMatrix();u.hulls.setMatrixAt(i,u.d.matrix);u.heads.setMatrixAt(i,u.d.matrix)}
