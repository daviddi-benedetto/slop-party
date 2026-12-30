// Ripper: a saw-disc launcher built like a red workshop power tool. A fork holds one big toothed disc flat out front; five spares stand in slots
// on the back like toast and drop one by one (the ammo counter). The amber starter handle is yanked twice on reload and the motor catches.
import {toCreasedNormals} from '../../vendor/addons/BufferGeometryUtils.js';
const DY=.106,FY=.076,DZ=-.372,DR=.14,BR=.124,N=5,BY=.021,BZ=-.022,SINK=.046;                   // disc height, place, radius; spare blades: how many, centre, how far a used one drops
const c01=x=>Math.min(1,Math.max(0,x)),sm=(x,a,b)=>{x=c01((x-a)/(b-a));return x*x*(3-2*x)},pop=x=>(x=c01(x),1+2.7*(x-1)**3+1.7*(x-1)**2);
/** Outline with soft corners: [[x,y,r?],…]. */
function soft(p,r=.012){const s=[],n=p.length;p.forEach((c,i)=>{const a=p[(i+n-1)%n],b=p[(i+1)%n],q=c[2]??r,at=t=>{const x=t[0]-c[0],y=t[1]-c[1],l=Math.hypot(x,y),k=Math.min(q,l*.48)/l;return[c[0]+x*k,c[1]+y*k]},A=at(a),B=at(b);
  for(let j=0;j<5;j++){const t=j/4,u=1-t;s.push([u*u*A[0]+2*u*t*c[0]+t*t*B[0],u*u*A[1]+2*u*t*c[1]+t*t*B[1]])}});return s}
/** Give a geometry one flat vertex colour, so a many-coloured moving part is a single draw. */
function paint(k,geo,hex){const c=new k.THREE.Color(hex),n=geo.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)c.toArray(a,i*3);geo.setAttribute('color',new k.THREE.BufferAttribute(a,3));return geo}
const enamel=(k,metal,rough)=>{const m=k.mat(0xffffff,{rough,metal,vc:'ripper'});m.vertexColors=true;return m};
/** Points of a saw edge between two angles: chunky hooked teeth with round gullets. */
function teeth(R,n,a0=0,a1=Math.PI*2){const p=[],st=Math.PI*2/n;for(let a=a0;a<a1-1e-4;a+=st)for(const [t,r]of[[0,1],[.2,.985],[.52,.9],[.7,.845],[.84,.835],[.95,.87]])if(a+t*st<=a1)p.push([Math.cos(a+t*st)*R*r,Math.sin(a+t*st)*R*r]);return p}
/** The saw disc, lying flat: steel plate with three windows, brass-tipped teeth, a red painted ring and a brass hub. */
function disc(k,R=DR){const {THREE,extrude,mesh,lathe}=k,g=new THREE.Group(),st=enamel(k,.72,.27),q=R/.124,T=12,sh=new THREE.Shape(teeth(R-.002*q,T).map(p=>new THREE.Vector2(...p)));
 for(let i=0;i<3;i++){const h=new THREE.Path(),a=i*2.0944+.35;h.absarc(0,0,.083*q,a,a+1.1,false);h.absarc(0,0,.066*q,a+1.1,a,true);h.closePath();sh.holes.push(h)}
 g.add(mesh(paint(k,extrude(sh,.007*q,.0025*q,2).rotateX(-Math.PI/2),0xd5dee8),st));
 for(let i=0;i<T;i++){const a=i/T*Math.PI*2;g.add(mesh(paint(k,k.rbox(.017*q,.0165*q,.012*q,.004*q,1),0xffb52e),st,Math.cos(a+.03)*R*.945,0,-Math.sin(a+.03)*R*.945,0,a))}
 g.add(mesh(paint(k,lathe([[.0,-.009],[.052,-.009],[.056,-.005],[.056,.006],[.052,.0095],[.043,.0105],[.04,.008],[.024,.008]].map(p=>[p[0]*q,p[1]*q]),32),0xfff1d6),st),
  mesh(paint(k,lathe([[.024,.006],[.025,.013],[.021,.017],[.013,.017],[.011,.021],[0,.0215]].map(p=>[p[0]*q,p[1]*q]),6),0xffc53a),st));
 for(let i=0;i<3;i++){const a=i*2.0944;g.add(mesh(paint(k,k.ball(.0066*q,8),0xe2281e),st,Math.cos(a)*.033*q,.009*q,Math.sin(a)*.033*q,0,0,0,[1,.6,1]))}
 return k.bake(g)}
export default {id:'Ripper',name:'Ripper',desc:'Saw discs that bounce off walls\nand cut through three enemies',tier:2,cls:'heavy',
 auto:false,aim:'zoom',recoil:[2.3,.4],rpm:100,damage:72,head:1.4,pellets:1,mag:6,reload:1.8,equip:.4,spread:.8,knock:1.3,range:120,move:.96,
 proj:{kind:'disc',color:0xffc98a,speed:48,gravity:0,radius:.13,life:4,bounces:3,pierce:3,trail:{color:0xffd9a6,width:.1,life:.2},build:k=>disc(k,.17)},
 hip:[.2,-.265,-.42],hipRot:[.17,.14,.16],adsDist:.42,zoom:.82,kick:2.1,
 build(k){const {C,THREE,mesh,cyl,cylZ,lathe,extrude,tube,plastic,metal,mat,group,bake}=k,rbox=(w,h,d,r,q=2)=>k.rbox(w,h,d,r,q),torus=(R,r)=>new THREE.TorusGeometry(R,r,8,30),g=new THREE.Group(),st=new THREE.Group(),H=Math.PI/2,add=(...m)=>st.add(...m.flat());
  const red=plastic(0xdc2a20),coal=plastic(C.charcoal),cream=plastic(C.cream),brass=metal(C.gold),rub=mat(C.black,{rough:.85}),en=enamel(k,.72,.27);
  const sm3=q=>toCreasedNormals(q,.75),slab=(p,w,m,b=.012,X=0,r)=>mesh(sm3(extrude(soft(p,r),Math.max(.001,w-b*2),b,3).rotateY(H)),m,X),plan=(p,h,m,y,b=.01,r)=>mesh(sm3(extrude(soft(p,r),h-b*2,b,3).rotateX(-H)),m,0,y);
  const bolt=(x,y,z,r=.007)=>[mesh(cyl(r,r*1.15,.006,6),brass,x,y,z,0,0,x<0?H:-H)];
  // body: fat red shell over a charcoal chassis
  add(slab([[-.09,.01,.03],[-.094,.078,.04],[-.055,.096,.03],[.1,.096,.05],[.18,.082,.03],[.2,.06],[.2,.02,.02],[.15,.0,.02],[-.06,-.002,.03]],.104,red,.02),
   slab([[-.085,-.026],[-.085,.02],[.2,.03],[.205,.004,.02],[.13,-.034,.03],[.0,-.034]],.084,coal,.012));
  // blade slots on top: charcoal tray with a raised rim and rubber dividers
  add(mesh(rbox(.09,.01,.168,.005),coal,0,.1165,BZ-.006),mesh(rbox(.078,.004,.154,.0015,1),rub,0,.1208,BZ-.006));
  for(let i=0;i<=N;i++)add(mesh(rbox(.0056,.007,.15,.002,1),coal,(i-N/2)*.0154,.1215,BZ-.006));
  // sides: cream saw-tooth stripe, bolts, and a round pulley cover
  for(const s of[-1,1]){const z=[[-.074,.022]];for(let i=0;i<7;i++)z.push([-.074+i*.0215,.044],[-.074+i*.0215+.018,.066]);z.push([.0765,.022]);
   add(mesh(extrude(z,.003,.0015,1).rotateY(H),cream,s*.0515),bolt(s*.0535,.076,.066),bolt(s*.0535,.018,.066),bolt(s*.045,-.012,-.17),
    mesh(lathe([[0,0],[.047,0],[.05,.004],[.05,.011],[.045,.015],[.04,.012],[0,.012]],36).rotateZ(-s*H),coal,s*.046,.05,-.135),mesh(torus(.0455,.0035,34),brass,s*.0605,.05,-.135,0,H))}
  add(mesh(lathe([[0,0],[.034,0],[.034,.004],[.026,.007],[.014,.008],[.013,.015],[0,.016]],6).rotateZ(-H),brass,.057,.05,-.135));
  // rear: finned motor cap facing you, with a cream ring round the starter handle's seat
  add(mesh(lathe([[0,0],[.043,0],[.047,.005],[.047,.017],[.042,.026],[.034,.029],[.026,.027],[.024,.022],[0,.022]],36).rotateX(H),coal,0,.047,.084),mesh(torus(.0255,.0042,30),cream,0,.047,.111),mesh(torus(.0465,.0035,34),brass,0,.047,.089));
  for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4;add(mesh(rbox(.0075,.009,.004,.0018,1),rub,Math.sin(a)*.0375,.047+Math.cos(a)*.0375,.1125,.25*Math.cos(a),0,-a))}
  // grip, trigger, guard
  const gr=group(mesh(rbox(.056,.135,.068,.024,3),coal,0,-.06,0),mesh(rbox(.06,.018,.076,.008,2),red,0,-.128,0));for(let i=0;i<5;i++)gr.add(mesh(rbox(.0605,.009,.05,.004,1),rub,0,-.03-i*.0195,.012));gr.position.set(0,-.016,.022);gr.rotation.x=.26;add(gr);
  add(mesh(new THREE.TorusGeometry(.034,.0072,10,26,Math.PI).rotateY(H),coal,0,-.026,-.062,0,0,Math.PI),mesh(rbox(.015,.04,.013,.006),brass,0,-.036,-.056,.25));
  // the fork: one thick red U with charcoal rails inside, amber shoes and brass rollers
  const U=[[-.05,.15],[.05,.15],[.168,.224,.06],[.171,.47,.016],[.128,.474,.014],[.12,.262,.06],[-.12,.262,.06],[-.128,.474,.014],[-.171,.47,.016],[-.168,.224,.06]];
  add(plan(U,.038,red,FY,.013),mesh(rbox(.09,.05,.05,.018),coal,0,FY-.012,-.18));
  for(const s of[-1,1]){add(mesh(rbox(.05,.05,.038,.014,3),plastic(C.amber),s*.15,FY,-.47),mesh(rbox(.012,.02,.15,.005,1),coal,s*.121,FY,-.37));
   for(const z of[-.302,-.442])add(mesh(cyl(.0125,.0125,.017,18),brass,s*.155,DY,z),mesh(cyl(.015,.016,.007,18),coal,s*.155,FY+.0215,z),mesh(cyl(.0075,.0085,.007,6),coal,s*.155,DY+.0115,z))}
  // the arm under the disc and its spindle, braced by a brass pipe
  add(slab([[.15,.0,.02],[.15,.045],[.36,.075,.02],[.402,.072,.018],[.4,.054,.014],[.3,.014,.03]],.046,coal,.01),mesh(cyl(.02,.027,.02,24),brass,0,DY-.02,DZ),
   mesh(tube([[-.03,.012,-.12],[-.05,.004,-.17],[-.046,.01,-.24],[-.02,.026,-.3]],.0085,20),brass),mesh(tube([[.03,.012,-.12],[.05,.004,-.17],[.046,.01,-.24],[.02,.026,-.3]],.0085,20),brass));
  g.add(bake(st));
  // --- moving parts: loaded disc + blur ring, spare blades, pulley, starter handle on its cord
  const saw=new THREE.Group(),d=disc(k),bm=new THREE.MeshBasicMaterial({color:0xfff0d8,transparent:true,opacity:0,depthWrite:false});saw.position.set(0,DY,DZ);
  const blur=new THREE.Mesh(new THREE.RingGeometry(.094,DR+.003,48,1).rotateX(-H),bm);blur.position.y=.0075;saw.add(d,blur);g.add(saw);
  const seg=[...teeth(BR,20,.9,Math.PI-.9),[-.06,.055],[.06,.055]],bg=paint(k,extrude(seg,.004,.0018,1).rotateY(H),0xd5dee8),blades=[];
  for(let i=0;i<N;i++){const b=mesh(bg,en,(i-(N-1)/2)*.0154,BY,BZ);blades.push(b);g.add(b)}
  const wh=group(mesh(paint(k,lathe([[0,0],[.037,0],[.0385,.003],[.0385,.009],[.034,.012],[.028,.009],[0,.009]],32).rotateZ(H),0xdc2a20),en),mesh(paint(k,cyl(.012,.013,.02,6).rotateZ(H),0xffc53a),en,-.01));
  for(let i=0;i<4;i++)wh.add(mesh(paint(k,rbox(.006,.024,.009,.003,2),0xfff1d6),en,-.0095,Math.cos(i*H)*.0215,Math.sin(i*H)*.0215,i*H));
  const wheel=bake(wh);wheel.position.set(-.0565,.05,-.135);g.add(wheel);
  const amber=enamel(k,.05,.35),hd=group(mesh(paint(k,rbox(.066,.022,.02,.0098,3),0xffb52e),amber,0,0,.022),mesh(paint(k,cylZ(.012,.015,.018,18),0x2e333d),amber,0,0,.008),mesh(paint(k,cylZ(.0042,.0042,.2,8),0xfff1d6),amber,0,0,-.1));
  for(const s of[-1,1])hd.add(mesh(paint(k,rbox(.006,.0232,.0212,.003,2),0x2e333d),amber,s*.019,0,.022));
  const pull=bake(hd);pull.position.set(0,.047,.108);g.add(pull);
  g.userData={muzzle:new THREE.Vector3(0,DY,-.5),sight:new THREE.Vector3(0,.168,0),saw,d,blur,bm,blades,wheel,pull,w:4,pf:0,since:9,up:new Float32Array(N).fill(1),re:-1,rat:0};return g},
 anim(g,s,dt){const u=g.userData,f=s.fire||0,D=Math.min(dt||0,.05),re=s.reload??-1,am=s.ammo??1;
  if(f>u.pf+.2){u.since=0;u.w=9;u.rat=1}u.pf=f;u.since+=D;u.rat*=Math.exp(-9*D);
  const y1=sm(re,.12,.24)*(1-sm(re,.25,.3)),y2=sm(re,.36,.48)*(1-sm(re,.49,.54)),yank=re>=0?y1*.8+y2:0;             // two pulls on the starter cord
  const want=re>=0?(re>.3?14:3)+(re>.5?34:0)*(1-sm(re,.8,1)*.6):am<=0?2:5+37*Math.max(s.spin||0,f>.02?.6:0);
  u.w+=(want-u.w)*Math.min(1,D*(want>u.w?9:2.2));u.d.rotation.y+=u.w*D;u.wheel.rotation.x-=u.w*.6*D;                 // idles lazily, screams up while you hold fire
  const left=am>0?Math.ceil(am*(N+1)-.01)-1:0;                                                                          // spares still standing
  for(let i=0;i<N;i++){const has=i<left,goal=re>=0?Math.max(has?1:0,pop((re-.54-i*.055)/.09)):has?1:0;
   u.up[i]=re>=0?goal:u.up[i]+(goal-u.up[i])*Math.min(1,D*20);const b=u.blades[i];b.position.y=BY-SINK*(1-u.up[i])+u.rat*.004*Math.sin(s.t*95+i*2);b.visible=u.up[i]>.02}
  // the disc leaves with the shot; the next one is thrown onto the spindle, overshoots and settles
  const slot=re>=0?(am>0?1:sm(re,.84,.87)*pop((re-.84)/.12)):am>0?pop((u.since-.05)/.17):0,o=Math.max(.001,slot);
  u.saw.visible=slot>.01;u.saw.position.z=DZ+.13*(1-slot);u.saw.scale.setScalar(Math.min(1.06,.35+.65*o));
  const fast=c01((u.w-14)/24);u.bm.opacity=fast*.42;u.blur.visible=fast>.02;u.saw.position.y=DY+fast*.0012*Math.sin(s.t*140);
  u.pull.position.z=.108+yank*.13+f*.006;u.pull.rotation.z=.16*Math.sin(s.t*31)*Math.min(1,u.rat+yank*.3)+fast*.03*Math.sin(s.t*73)},
 // "shhk-TWANNG": the blade scrapes off the rails, rings like a dropped wrench with a fast spin wobble, over a motor cough
 fire(v){const r=.96+Math.random()*.08;v.noise({type:'highpass',f:4200,t:.03,g:.5}).noise({f:2400,f2:6800,q:2.4,t:.13,g:.42,delay:.004});
  for(const [f,g,t]of[[930,.2,.26],[1571,.15,.34],[2488,.1,.42],[3710,.05,.3]])v.tone({type:'sine',f:f*r,f2:f*r*.965,t,g,fm:{f:34,d:f*.035}});
  v.tone({type:'sawtooth',f:210*r,f2:62,t:.17,g:.4,drive:.5,lp:1100}).thump(1,138,.19).noise({f:5200,f2:3000,q:6,t:.05,g:.18,delay:.17}).tone({type:'square',f:320,f2:190,t:.03,g:.1,lp:1800,delay:.2})},
 // rrrip, rrrRIP, the motor catches, five spares click up, the last blade rings home (beats of the 1.8 s animation)
 reloadSound(v){for(const [d,g]of[[.2,.3],[.64,.42]]){v.noise({f:700,f2:2600,q:1.6,t:.2,g,delay:d});for(let i=0;i<8;i++)v.tone({type:'sawtooth',f:70+i*9,f2:52,t:.03,g:g*.7,lp:900,delay:d+i*.024})}
  v.tone({type:'sawtooth',f:58,f2:175,t:.62,g:.2,drive:.4,lp:750,a:.05,fm:{f:27,d:16},delay:.88});for(let i=0;i<5;i++)v.noise({f:2500+i*260,q:5,t:.025,g:.4,delay:1.0+i*.099}).tone({f:1500+i*170,t:.05,g:.09,delay:1.0+i*.099});
  v.noise({f:1700,q:2,t:.05,g:.5,delay:1.56}).thump(.7,150,.1,1.56).tone({f:1571,f2:1520,t:.3,g:.13,fm:{f:30,d:40},delay:1.57})}};
