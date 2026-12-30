// Card pictures: Quick Guard, Ricochet, Heavy Hitter, Tiny, Homing, Martyr. One moulded toy each; small local helpers first.
const TAU=Math.PI*2;
/** Tube whose radius goes from r0 to r1 (r may also be a function of 0..1). */
function taper(k,pts,r0,r1,n=36,rad=14){const c=new k.THREE.CatmullRomCurve3(pts.map(p=>new k.THREE.Vector3(...p))),g=new k.THREE.TubeGeometry(c,n,1,rad),P=g.attributes.position,v=new k.THREE.Vector3(),o=new k.THREE.Vector3();
 for(let i=0;i<=n;i++){const t=i/n,r=typeof r0==='function'?r0(t):r0+(r1-r0)*t;c.getPointAt(t,o);for(let j=0;j<=rad;j++){const q=i*(rad+1)+j;v.fromBufferAttribute(P,q).sub(o).multiplyScalar(r).add(o);P.setXYZ(q,v.x,v.y,v.z)}}
 g.computeVertexNormals();return g}
/** Domed plate over a counter-clockwise outline [[x,y],…] around the origin: a real bulge, not a flat cut-out. */
function dome(k,o,bulge,rings=14){const n=o.length,p=[0,0,bulge],ix=[];
 for(let r=1;r<=rings;r++){const f=r/rings;for(const [x,y] of o)p.push(x*f,y*f,bulge*(1-f**2.4))}
 for(let i=0;i<n;i++){const j=(i+1)%n;ix.push(0,1+i,1+j);for(let r=0;r<rings-1;r++){const a=1+r*n+i,b=1+r*n+j;ix.push(a,a+n,b+n,a,b+n,b)}}
 const g=new k.THREE.BufferGeometry();g.setAttribute('position',new k.THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new k.THREE.Float32BufferAttribute(new Float32Array(p.length/3*2),2));g.setIndex(ix);g.computeVertexNormals();return g}
/** Closed piping along a 2D outline. */
const piping=(k,o,r,z=0)=>new k.THREE.TubeGeometry(new k.THREE.CatmullRomCurve3(o.map(p=>new k.THREE.Vector3(p[0],p[1],z)),true,'centripetal'),o.length*2,r,12,true);
/** Flat arrow pointing +Y, tip at y = 0. */
const arrow=(k,l=.5,w=.13,hw=.17,hl=.2,d=.1)=>k.extrude([[0,0],[-hw,-hl],[-w/2,-hl],[-w/2,-l],[w/2,-l],[w/2,-hl],[hw,-hl]],d,.025);
/** Arrow bent round a circle, from angle a to b. */
function arcArrow(k,R,w,a,b,hw,ha,d){const p=[],n=18,at=(r,t)=>[Math.cos(t)*r,Math.sin(t)*r];for(let i=0;i<=n;i++)p.push(at(R+w/2,a+(b-a)*i/n));p.push(at(R+hw,b),at(R,b+ha),at(R-hw,b));for(let i=n;i>=0;i--)p.push(at(R-w/2,a+(b-a)*i/n));return k.extrude(p,d,.018)}
/** Comic impact burst. */
const burst=(k,R,r,n=9,d=.06)=>k.extrude(k.star(R,r,n),d,.02);
/** Fat toy round along +Y, nose up, centred. */
function round(k){const brass=k.mat(0xffbf3a,{rough:.25,metal:.35,clear:.6}),cop=k.mat(0xe8683a,{rough:.25,metal:.3,clear:.8});
 return k.group(k.mesh(k.lathe([[0,-.42],[.17,-.42],[.21,-.39],[.21,-.34],[.175,-.32],[.175,-.29],[.21,-.27],[.21,.02],[.195,.05],[.195,.07],[0,.07]],36),brass),
  k.mesh(k.lathe([[.18,.05],[.19,.08],[.185,.2],[.155,.33],[.1,.43],[.045,.475],[0,.485]],36),cop),k.mesh(k.torus(.205,.022,36),k.plastic(k.C.cream),0,-.12,0,Math.PI/2))}
export default {
 // A shield with a recharge symbol moulded on: arrows running round a lightning bolt
 QuickGuard:{rarity:'common',build(k){const {C,mesh}=k,S=new k.THREE.Shape();S.moveTo(-.8,.7);S.bezierCurveTo(-.5,.66,-.2,.74,0,.9);S.bezierCurveTo(.2,.74,.5,.66,.8,.7);S.bezierCurveTo(.86,-.1,.56,-.66,0,-1);S.bezierCurveTo(-.56,-.66,-.86,-.1,-.8,.7);
  const o=S.getSpacedPoints(72).slice(0,-1).map(p=>[p.x,p.y]).reverse(),sc=f=>o.map(([x,y])=>[x*f,y*f]),B=.26,inner=sc(.8),g=k.group();
  const steel=k.mat(0xb9c4d2,{rough:.25,metal:.45,clear:.6}),amber=k.plastic(C.amber),face=(x,y)=>{return .1+B*(1-Math.min(1,Math.hypot(x,y)/.8)**2.4)};
  const wrap=q=>{const P=q.attributes.position;for(let i=0;i<P.count;i++)P.setZ(i,P.getZ(i)+face(P.getX(i),P.getY(i)));q.computeVertexNormals();return q};
  g.add(mesh(k.extrude(S,.12,.03),k.plastic(C.navy),0,0,-.11),mesh(dome(k,o,.17),k.plastic(C.cream)),mesh(piping(k,o,.075),steel),mesh(dome(k,inner,B),k.plastic(C.blue),0,0,.1),mesh(piping(k,inner,.028,.105),amber));
  for(let i=3;i<o.length;i+=6.45){const p=o[i|0];g.add(mesh(k.ball(.034,14),steel,p[0]*.895,p[1]*.895,.06,0,0,0,[1,1,.7]))}
  for(const a of [.5,.5+Math.PI])g.add(mesh(wrap(arcArrow(k,.385,.12,a,a+1.95,.15,.62,.1)),k.plastic(C.white),0,.05,.035));
  g.add(mesh(k.extrude([[.07,.3],[-.17,-.04],[-.03,-.04],[-.08,-.3],[.17,.06],[.03,.06]],.12,.025),k.plastic(C.amber),0,.05,.41));
  const r=k.bake(g);r.rotation.set(-.05,-.05,-.07);return k.group(r)}},
 // A round bouncing off a pinball bumper; small dashes on the way in, fat ones on the way out
 Ricochet:{rarity:'rare',build(k){const {C,mesh}=k,g=k.group(),b=k.group(),chrome=k.mat(0xe4eaf2,{rough:.15,metal:.5,clear:1}),P=Math.PI;
  b.add(mesh(k.lathe([[0,0],[.6,0],[.64,.03],[.64,.09],[.6,.12],[0,.12]],48),k.plastic(C.charcoal)),mesh(k.lathe([[.58,.1],[.56,.15],[.4,.22],[.38,.3],[.38,.42],[0,.42]],48),k.plastic(C.teal)),
   mesh(k.torus(.5,.05,48),chrome,0,.3,0,P/2),mesh(k.lathe([[0,.4],[.58,.4],[.63,.43],[.63,.48],[.58,.54],[.42,.62],[.2,.665],[0,.675]],48),k.plastic(C.red)),mesh(k.torus(.615,.034,48),k.plastic(C.cream),0,.455,0,P/2));
  for(let i=0;i<3;i++){const a=i/3*TAU+.5;b.add(mesh(k.cyl(.035,.035,.3,12),chrome,Math.cos(a)*.5,.26,Math.sin(a)*.5))}
  for(let i=0;i<8;i++){const a=(i+.5)/8*TAU;b.add(mesh(k.ball(.05,14),k.glow(C.yellow,.7),Math.cos(a)*.5,.575,Math.sin(a)*.5,0,0,0,[1,.6,1]))}
  b.position.set(-.08,-1,0);b.rotation.set(.22,0,.05);g.add(b);
  const hit=[-.12,-.3,.05],end=[.74,.88,.1],d=[end[0]-hit[0],end[1]-hit[1]],ang=Math.atan2(d[1],d[0])-P/2;
  for(let i=0;i<4;i++){const t=.2+i*.235;g.add(mesh(k.cap(.042,.12),k.plastic(C.cream),hit[0]-.66*t,hit[1]+1*t,.05,0,0,.58))}
  g.add(mesh(burst(k,.42,.22,9),k.plastic(C.amber),hit[0],hit[1]+.05,.02,-.25,0,.2),mesh(burst(k,.25,.13,9),k.plastic(C.white),hit[0],hit[1]+.06,.09,-.25,0,.5));
  for(const [t,r,l] of [[.35,.07,.1],[.54,.095,.09]])g.add(mesh(k.cap(r,l,20),k.plastic(C.cream),hit[0]+d[0]*t,hit[1]+d[1]*t,.12,0,0,ang));
  const r=round(k);r.position.set(end[0]-.02,end[1]-.04,.1);r.rotation.z=ang;r.scale.setScalar(1.25);g.add(r);return k.bake(g)}},
 // A wrecking ball at the moment it goes through a brick wall
 HeavyHitter:{rarity:'rare',build(k){const {C,mesh}=k,g=k.group(),P=Math.PI,steel=k.mat(0xcfd7e2,{rough:.22,metal:.45,clear:.7}),amber=k.plastic(C.amber),dark=k.mat(0x3a404c,{rough:.28,metal:.15,clear:1});
  const b=k.group(mesh(k.ball(.54,56),dark),mesh(k.lathe([[.535,-.13],[.562,-.12],[.567,0],[.562,.12],[.535,.13]],56),amber),mesh(k.lathe([[.24,.47],[.24,.53],[.2,.58],[.12,.6],[.1,.66],[0,.66]],32),steel),mesh(k.torus(.1,.042,24),steel,0,.72,0));
  for(let i=0;i<14;i++){const a=i/14*TAU;b.add(mesh(k.extrude([[-.05,-.105],[.02,-.105],[.05,.105],[-.02,.105]],.012,.004),k.plastic(C.charcoal),Math.sin(a)*.565,0,Math.cos(a)*.565,0,a,0))}
  for(let i=0;i<8;i++){const a=i/8*TAU+.2;b.add(mesh(k.ball(.035,12),steel,Math.sin(a)*.47,.29,Math.cos(a)*.47),mesh(k.ball(.035,12),steel,Math.sin(a)*.47,-.29,Math.cos(a)*.47))}
  for(let i=0;i<3;i++){const l=mesh(k.torus(.095,.042,24),steel,0,.875+i*.165,0,0,i%2?0:P/2,0);l.scale.y=1.35;b.add(l)}
  b.position.set(-.3,-.2,.12);b.rotation.z=.42;b.rotation.y=.0;g.add(b);
  const bg=k.rbox(.3,.19,.56,.035),br=[k.matte(0xf0653f),k.matte(0xdb4a30)],hole=k.matte(0x7d2618),brick=(x,y,z,rx,ry,rz,i)=>{const q=k.group(mesh(bg,br[i%2]));for(const h of [-.16,0,.16])q.add(mesh(k.cyl(.045,.045,.194,14),hole,0,0,h));q.position.set(x,y,z);q.rotation.set(rx,ry,rz);g.add(q)},mort=k.matte(C.cream);
  brick(.46,-.87,0,0,0,0,0);brick(.47,-.66,0,0,.05,-.03,1);brick(.52,-.44,.02,0,-.1,-.2,0);
  g.add(mesh(k.rbox(.25,.035,.5,.01),mort,.46,-.765,0),mesh(k.rbox(.25,.035,.5,.01),mort,.48,-.55,0,0,0,-.1));
  brick(.78,-.16,.12,.5,.5,-.6,1);brick(.62,.2,-.1,-.4,-.4,-.9,0);brick(.98,.2,.0,.9,.3,.5,0);brick(.52,.6,-.05,.3,.7,.5,1);brick(.9,.62,-.2,-.7,.2,-.3,1);
  for(const [x,y,z,s] of [[1.02,-.4,.2,.07],[.8,.42,.25,.06],[.34,.42,.3,.05],[.95,-.62,.25,.05]])g.add(mesh(k.rbox(s*1.6,s*1.3,s*1.4,.015),br[1],x,y,z,x*5,y*7,z*3));
  g.add(mesh(burst(k,.6,.33,11,.05),k.plastic(C.amber),.3,-.04,-.12,0,.1,.1));
  for(const [r,a,b2,w] of [[.68,2.6,3.85,.062],[.86,2.85,3.6,.05]]){const p=[];for(let i=0;i<=6;i++){const t=a+(b2-a)*i/6;p.push([-.3+Math.cos(t)*r,-.2+Math.sin(t)*r,.1])}g.add(mesh(taper(k,p,t=>.006+w*Math.sin(t*P)),k.plastic(C.cream)))}
  return k.bake(g)}},
 // An elephant small enough to stand on a cotton reel
 Tiny:{rarity:'rare',build(k){const {C,mesh}=k,g=k.group(),P=Math.PI,wood=k.mat(0xe0a765,{rough:.5,clear:.3}),pink=k.mat(0xffa3c4,{rough:.45,clear:.35}),pale=k.plastic(0xffd9e4),blk=k.plastic(C.black),red=k.mat(C.red,{rough:.6});
  const fl=y=>k.lathe([[0,y],[.5,y],[.56,y+.03],[.57,y+.075],[.56,y+.12],[.5,y+.15],[0,y+.15]],48),th=[[.3,.14]];for(let i=0;i<=54;i++)th.push([.43+.032*Math.abs(Math.sin(i/6*P))+.03*Math.sin(i/54*P),.15+i/54*.5]);th.push([.3,.66]);
  g.add(mesh(fl(0),wood),mesh(fl(.65),wood),mesh(k.lathe(th,48),red),mesh(k.torus(.4,.014,40),k.matte(C.wood),0,.805,0,P/2),mesh(taper(k,[[.3,.3,.36],[.52,.22,.42],[.68,.04,.44],[.88,.03,.36],[.95,.03,.14],[.82,.03,.08]],.032,.032,50),red));
  const bt=k.group(mesh(k.lathe([[0,-.03],[.24,-.04],[.3,-.02],[.32,.02],[.3,.06],[.25,.065],[.21,.03],[0,.03]],40),k.plastic(C.teal)));for(const [x,z] of [[1,1],[1,-1],[-1,1],[-1,-1]])bt.add(mesh(k.cyl(.036,.036,.07,14),k.plastic(C.navy),x*.07,0,z*.07));bt.position.set(-.55,.3,.44);bt.rotation.set(1.2,0,.25);g.add(bt);
  const e=k.group(),B=(r,x,y,z,s,m=pink)=>e.add(mesh(k.ball(r,32),m,x,y,z,0,0,0,s));
  B(.3,0,.44,-.04,[1,.95,1.2]);B(.235,0,.63,.33,[1,1,.95]);
  for(const [x,z] of [[-.16,.16],[.16,.16],[-.16,-.24],[.16,-.24]]){e.add(mesh(k.lathe([[0,0],[.1,0],[.118,.03],[.105,.1],[.11,.32],[0,.36]],24),pink,x,0,z));for(const q of [-.055,0,.055])e.add(mesh(k.ball(.026,10),pale,x+q,.035,z+.104-Math.abs(q)*.4))}
  for(const s of [-1,1]){const ear=k.group(mesh(k.ball(.25,28),pink,0,0,0,0,0,0,[.95,1.1,.2]),mesh(k.ball(.19,28),pale,0,-.01,.026,0,0,0,[.95,1.1,.2]));ear.position.set(s*.33,.68,.22);ear.rotation.set(0,-s*.35,-s*.18);e.add(ear);
   e.add(mesh(k.ball(.036,14),blk,s*.105,.7,.525),mesh(k.ball(.012,8),k.plastic(C.white),s*.105+.012,.715,.557),mesh(taper(k,[[s*.1,.54,.5],[s*.13,.47,.6],[s*.13,.5,.69]],.032,.012,12),k.plastic(C.white)))}
  e.add(mesh(taper(k,[[0,.6,.48],[0,.47,.66],[0,.46,.82],[0,.6,.93],[0,.78,.9]],.095,.05),pink),mesh(k.torus(.043,.017,16),pale,0,.785,.9,P/2-.1),mesh(taper(k,[[0,.5,-.38],[0,.4,-.5],[.03,.3,-.5]],.025,.018,12),pink));
  e.add(mesh(k.lathe([[0,.316],[.1,.303],[.2,.25],[.26,.19]],32),k.mat(C.blue,{rough:.7}),0,.44,-.06,0,0,0,[1.06,1,1.15]),mesh(k.torus(.262,.02,40),k.plastic(C.yellow),0,.625,-.06,P/2,0,0,[1.06,1.15,1]));
  e.position.set(0,.8,-.05);e.rotation.y=.62;g.add(e);
  const ye=k.plastic(C.amber);g.add(mesh(arrow(k,.46,.18,.22,.24,.13),ye,-.5,1.6,.1,0,0,-P/2-.62),mesh(arrow(k,.46,.18,.22,.24,.13),ye,.66,1.74,.1,0,0,P/2+.62));
  return k.bake(g)}},
 // A toy missile that has turned right round to find its target
 Homing:{rarity:'epic',build(k){const {C,mesh}=k,g=k.group(),P=Math.PI,T=k.group(),red=k.plastic(C.red),white=k.plastic(C.white),amber=k.plastic(C.amber);
  T.add(mesh(k.lathe([[0,-.1],[.44,-.1],[.5,-.06],[.51,0],[.49,.05],[.44,.065],[.38,.05],[0,.05]],56),red),mesh(k.lathe([[.385,.03],[.375,.07],[.27,.07],[.26,.03]],56),white),mesh(k.lathe([[.265,.03],[.255,.085],[.15,.085],[.14,.03]],56),red),mesh(k.lathe([[.145,.03],[.135,.1],[.07,.125],[0,.13]],40),k.plastic(C.yellow)));
  const t=k.group(T);T.rotation.x=P/2;t.position.set(.74,.6,-.12);t.rotation.set(-.1,-.42,0);g.add(t);
  const m=k.group(),body=k.plastic(C.cream);
  m.add(mesh(k.lathe([[0,-.36],[.13,-.36],[.17,-.3],[.2,-.15],[.205,.05],[.195,.16]],40),body),mesh(k.lathe([[.197,.15],[.185,.24],[.15,.34],[.1,.41],[0,.41]],40),red),mesh(k.lathe([[.205,-.07],[.214,-.06],[.216,.03],[.205,.04]],40),k.plastic(C.teal)),
   mesh(k.torus(.105,.03,28),k.plastic(C.charcoal),0,.4,0,P/2),mesh(k.ball(.092,24),k.glow(C.lime,1),0,.405,0),mesh(k.lathe([[.1,-.34],[.12,-.4],[.155,-.47],[.13,-.47],[.08,-.38]],32),k.metal(0xcfd7e2)),mesh(k.lathe([[0,-.74],[.04,-.68],[.1,-.56],[.11,-.46],[.06,-.4],[0,-.4]],24),k.plastic(C.orange)),mesh(k.lathe([[0,-.7],[.05,-.56],[.06,-.46],[0,-.4]],20),k.glow(C.yellow,1.6)));
  for(let i=0;i<4;i++){const f=k.group(mesh(k.extrude([[.14,-.08],[.36,-.26],[.38,-.44],[.3,-.46],[.14,-.33]],.045,.018),amber));f.rotation.y=i*P/2+P/4;m.add(f)}
  for(let i=0;i<6;i++){const a=i/6*TAU;m.add(mesh(k.ball(.018,8),k.plastic(C.steel),Math.cos(a)*.203,.105,Math.sin(a)*.203))}
  m.position.set(-.33,.2,.24);m.rotation.set(-.12,.3,-1.12);m.scale.setScalar(1.36);g.add(m);
  // the way it came: a fat swoosh with a bright core, thin where the turn began
  const way=[[-1.02,-.2,.2],[-1.3,-.42,.12],[-1.26,-.78,.05],[-.86,-.98,.03],[-.36,-.9,.04],[.1,-.66,.04],[.58,-.62,.02]];
  g.add(mesh(taper(k,way,t=>(.12-.1*t)*Math.min(1,.3+t*16),0,90,18),k.plastic(C.orange)),mesh(taper(k,way.slice(0,6).map(([x,y,z])=>[x,y+.015,z+.075]),t=>(.06-.05*t)*Math.min(1,.2+t*12),0,80,14),k.plastic(C.amber)));
  return k.bake(g)}},
 // A bomb that already has its halo and wings, and is about to go off anyway
 Martyr:{rarity:'epic',build(k){const {C,mesh}=k,g=k.group(),P=Math.PI,steel=k.mat(0xcfd7e2,{rough:.22,metal:.45,clear:.7}),body=k.mat(0x343a47,{rough:.25,clear:1}),hot=k.mat(0xff7a1c,{glow:.75,rough:.4});
  g.add(mesh(k.ball(.52,56),body,0,-.22,0));const n=k.group(mesh(k.lathe([[.2,.46],[.21,.52],[.19,.56],[.17,.57],[.17,.64],[.14,.67],[.07,.67],[.05,.62],[0,.62]],36),steel),mesh(k.torus(.205,.03,36),k.plastic(C.red),0,.5,0,P/2));n.position.y=-.22;g.add(n);
  g.add(mesh(taper(k,[[0,.38,0],[.01,.55,.01],[.1,.68,.02],[.1,.82,.02],[.2,.93,.02]],.04,.036,40),k.matte(0xe9c48c)));
  g.add(mesh(burst(k,.25,.12,8,.05),k.plastic(C.orange),.22,.97,0,0,.2,.1),mesh(burst(k,.13,.06,8,.06),k.glow(C.amber,1),.22,.97,.05,0,.2,.5));
  g.add(mesh(k.torus(.36,.05,56),k.mat(C.gold,{rough:.2,glow:.45,clear:1}),0,.66,0,P/2+.32,-.12,0));
  // glowing cracks running over the shell
  const on=(a,e,r=.522)=>[Math.sin(a)*Math.cos(e)*r,Math.sin(e)*r-.22,Math.cos(a)*Math.cos(e)*r];
  for(const c of [[[.15,.55],[.32,.3],[.12,.08],[.36,-.16],[.22,-.42]],[[.12,.08],[-.16,-.04],[-.3,-.24]],[[.36,-.16],[.62,-.1],[.78,-.28]]]){const p=c.map(q=>on(...q));for(let i=0;i<p.length-1;i++){const a=c[i],b=c[i+1];g.add(mesh(taper(k,[p[i],on((a[0]+b[0])/2,(a[1]+b[1])/2),p[i+1]],.03-.004*i,.026-.004*i,8,8),hot))}p.forEach((q,i)=>g.add(mesh(k.ball(.03-.004*i,10),hot,...q)))}
  const wh=k.mat(C.white,{rough:.5,clear:.3}),cr=k.mat(0xffe9c9,{rough:.5,clear:.3}),fe=k.lathe([[0,0],[.045,.03],[.075,.14],[.088,.3],[.07,.42],[.035,.485],[0,.5]],18);
  for(const s of [-1,1]){const w=k.group();[[6,.98,1.2,-.2,1.12,0,wh],[5,.72,1.1,-.1,1,.055,cr],[4,.46,1.05,0,.95,.1,wh]].forEach(([c,l,a0,a1,wd,z,m])=>{for(let i=0;i<c;i++){const t=i/(c-1),a=a0+(a1-a0)*t,q=mesh(fe,m,Math.cos(1.1)*.12*(1-t),.13*(1-t)-.02,z+i*.004,0,0,a-P/2);q.scale.set(wd,l*(1.32-.42*t),.42);w.add(q)}});
   w.add(mesh(k.ball(.1,20),wh,.02,.06,.1,0,0,0,[1,1.3,.7]));w.position.set(s*.42,-.1,-.12);w.scale.set(s*1.32,1.32,1.32);w.rotation.y=-s*.18;g.add(w)}
  return k.bake(g)}},
};
