// Card pictures, box 0: long magazine, red dot sight, buckshot shell, piercing bullet, giant block, glass cannon, chain of bombs.
const P=Math.PI,cos=Math.cos,sin=Math.sin;
/** A curved bar: the piece of a flat ring between two radii and two angles. */
const arcShape=(k,r0,r1,a0,a1)=>{const s=new k.THREE.Shape();s.absarc(0,0,r1,a0,a1,false);s.absarc(0,0,r0,a1,a0,true);s.closePath();return s};
/** Fat moulded plus sign. */
const plus=(k,m,x,y,z,s=1,ry=0)=>{const a=.2,b=.07;return k.mesh(k.extrude([[-b,-a],[b,-a],[b,-b],[a,-b],[a,b],[b,b],[b,a],[-b,a],[-b,b],[-a,b],[-a,-b],[-b,-b]],.1,.035,4),m,x,y,z,0,ry,0,s)};
/** Toy cartridge standing on +Y: brass case with a rim, coloured nose. */
const round=(k,r,l,nose)=>k.group(
 k.mesh(k.lathe([[0,-l*.5],[r*1.08,-l*.5],[r*1.14,-l*.47],[r*1.08,-l*.43],[r*.86,-l*.41],[r*.86,-l*.37],[r,-l*.34],[r,l*.12],[r*.9,l*.17],[0,l*.17]],28),k.metal(k.C.gold)),
 k.mesh(k.lathe([[0,l*.1],[r*.86,l*.14],[r*.86,l*.24],[r*.74,l*.36],[r*.5,l*.46],[r*.24,l*.51],[0,l*.525]],28),nose));
/** Screw head facing +Z. */
const screw=(k,x,y,z,r=.045,a=.6)=>[k.mesh(k.lathe([[0,-.02],[r,-.02],[r,.012],[r*.75,.024],[0,.026]],18),k.metal(k.C.steel),x,y,z,P/2),k.mesh(k.rbox(r*1.4,r*.3,.012,.004),k.matte(k.C.charcoal),x,y,z+.024,0,0,a)];

export default {
 // An orange banana magazine full of brass, with a yellow extension clipped on the bottom and a plus.
 BiggerMag:{rarity:'common',build(k){const {C,mesh,plastic,metal,matte,extrude,rbox,group}=k,g=group(),R=1.5,D=P/180,at=(a,r=R)=>[cos(a*D)*r,sin(a*D)*r];
  const body=arcShape(k,R-.27,R+.27,-24*D,13*D),slot=new k.THREE.Path();slot.absarc(0,0,R+.17,-20*D,9*D,false);slot.absarc(0,0,R-.17,9*D,-20*D,true);slot.closePath();body.holes.push(slot);
  g.add(mesh(extrude(body,.3,.035,4),plastic(C.orange)),mesh(extrude(arcShape(k,R-.24,R+.24,-24*D,12*D),.1,0),matte(C.charcoal),0,0,-.08));
  for(let i=0;i<5;i++){const a=6.2-i*5.85,[x,y]=at(a),b=round(k,.07,.37,plastic(C.red));b.position.set(x+.01,y,.1);b.rotation.z=a*D+P/2;g.add(b)}
  g.add(mesh(extrude(arcShape(k,R-.3,R+.3,-41*D,-25*D),.36,.045,4),plastic(C.yellow)));                                   // the extra length
  for(const a of[-29,-33,-37])g.add(mesh(extrude(arcShape(k,R-.2,R+.2,(a-.8)*D,(a+.8)*D),.46,.012,2),plastic(C.amber)));
  g.add(mesh(extrude(arcShape(k,R-.33,R+.33,-26.2*D,-23.4*D),.4,.02,3),metal(C.steel)),mesh(extrude(arcShape(k,R-.36,R+.36,-44.5*D,-41*D),.42,.04,4),plastic(C.charcoal)));
  g.add(mesh(extrude(arcShape(k,R-.29,R+.29,12*D,15*D),.34,.025,3),metal(C.steel)));                                       // feed lips
  for(const s of[-1,1])g.add(mesh(extrude(arcShape(k,R-.16,R+.27,15*D,18.4*D),.03,.02,3),metal(C.steel),0,0,s*.15));
  const [tx,ty]=at(18.6),top=round(k,.115,.66,plastic(C.red));top.position.set(tx-.05,ty,0);top.rotation.z=16*D+P/2;g.add(top);
  g.add(...screw(k,...at(-25,R+.24),.23,.035),...screw(k,...at(-25,R-.24),.23,.035,-.4),plus(k,plastic(C.cream),.68,-.1,.12,1.45,.3));
  const o=k.bake(g);o.rotation.z=.12;return o}},

 // A fat tube sight looking straight at you: the red dot glows in the glass.
 RedDotSight:{rarity:'common',build(k){const {C,mesh,plastic,metal,matte,glow,mat,lathe,torus,rbox,cyl,group,extrude}=k,g=group();
  const tubeM=plastic(C.cream),dark=plastic(C.charcoal);
  g.add(mesh(lathe([[.44,-.62],[.5,-.6],[.52,-.5],[.5,-.4],[.43,-.34],[.43,.1],[.5,.18],[.56,.26],[.58,.4],[.56,.5],[.5,.53],[.46,.5],[.45,.36],[.45,-.5]],56),tubeM,0,.2,0,P/2));
  g.add(mesh(torus(.51,.05,56),dark,0,.2,.52),mesh(torus(.445,.028,56),plastic(C.orange),0,.2,-.2),mesh(torus(.445,.028,56),plastic(C.orange),0,.2,.06));
  // the glass: deep blue dome, a pale sweep of reflection, the dot
  g.add(mesh(lathe([[.46,0],[.3,.045],[.15,.062],[0,.068]],48),mat(0x123a5c,{rough:.12,clear:1}),0,.2,.33,P/2));
  g.add(mesh(extrude(arcShape(k,.36,.415,1.8,2.7),.01,.008,2),mat(0x9fdcff,{rough:.3,glow:.5}),0,.2,.38),mesh(extrude(arcShape(k,.36,.415,2.82,2.97),.01,.008,2),mat(0x9fdcff,{rough:.3,glow:.5}),0,.2,.38));
  g.add(mesh(torus(.235,.024,48),glow(0xff1408,.55),0,.2,.4),mesh(k.ball(.12,28),glow(0xff0c04,.95),0,.2,.4,0,0,0,[1,1,.5]));
  for(let i=0;i<4;i++)g.add(mesh(rbox(.05,.11,.03,.014),glow(0xff1408,.55),cos(i*P/2)*.3,.2+sin(i*P/2)*.3,.395,0,0,i*P/2+P/2));
  const knob=(x,y,rz)=>{const h=group(mesh(cyl(.17,.19,.1,32),dark),mesh(lathe([[0,.05],[.15,.05],[.155,.2],[.13,.235],[0,.24]],32),plastic(C.orange)),mesh(rbox(.2,.02,.04,.008),plastic(C.cream),0,.245,0));
   for(let i=0;i<14;i++)h.add(mesh(rbox(.026,.13,.026,.01),plastic(C.orange),cos(i/14*2*P)*.155,.125,sin(i/14*2*P)*.155));h.position.set(x,y,-.08);h.rotation.z=rz;return h};
  g.add(knob(0,.64,0),knob(.44,.2,-P/2));
  // mount, clamp and rail
  g.add(mesh(rbox(.42,.3,.62,.07),dark,0,-.36,-.04),mesh(rbox(.74,.16,.72,.06),tubeM,0,-.5,-.04),mesh(rbox(.9,.13,1.1,.04),dark,0,-.65,-.02));
  for(let i=0;i<5;i++)g.add(mesh(rbox(.96,.09,.11,.03),dark,0,-.74,-.46+i*.22));
  g.add(...screw(k,-.24,-.5,.33,.055,.5),...screw(k,.24,-.5,.33,.055,-.7),mesh(cyl(.1,.1,.1,6),metal(C.steel),.42,-.5,.1,0,0,P/2),mesh(cyl(.1,.1,.1,6),metal(C.steel),.42,-.5,-.2,0,0,P/2));
  return k.bake(g)}},

 // A red shell bursts open: steel shot as always, plus three golden extras.
 Buckshot:{rarity:'rare',build(k){const {C,mesh,plastic,metal,matte,lathe,cap,ball,rbox,group}=k,s=group();
  s.add(mesh(lathe([[0,-.8],[.12,-.8],[.13,-.78],[.13,-.8],[.4,-.8],[.45,-.77],[.45,-.7],[.4,-.67],[.4,-.36],[.415,-.33],[.4,-.3],[.37,-.29],[0,-.29]],48),metal(C.gold)),mesh(lathe([[0,-.815],[.1,-.815],[.12,-.79]],24),metal(0xd98a4a)));
  s.add(mesh(lathe([[.36,-.3],[.375,-.26],[.375,.42],[.39,.46],[.36,.49],[.32,.46],[.31,.1],[0,.1]],48),plastic(C.red)),mesh(lathe([[.31,.42],[.3,.12],[0,.12]],32),matte(0x4a1512)));
  for(let i=0;i<20;i++){const a=i/20*2*P;s.add(mesh(cap(.022,.58,8),plastic(C.red),cos(a)*.375,.08,sin(a)*.375))}
  s.add(mesh(lathe([[.38,-.14],[.402,-.13],[.402,0],[.38,.01]],48),plastic(C.cream)));
  for(let i=0;i<8;i++){const a=(i+.5)/8*2*P,h=group(mesh(rbox(.25,.26,.055,.026,4),plastic(C.red),0,.09,.05,.85));h.position.set(sin(a)*.36,.45,cos(a)*.36);h.rotation.y=a;s.add(h)} // the crimp, blown open
  const st=metal(0xc9d2de);
  [[0,.42,0,.13],[.17,.44,.12,.12],[-.17,.46,.1,.12],[.02,.5,-.17,.12],[.1,.72,.05,.125],[-.2,.78,-.05,.12]].forEach(p=>s.add(mesh(ball(p[3],24),st,p[0],p[1],p[2])));
  [[.5,.92,.16],[.06,1.24,.12],[-.5,1.0,.16]].forEach(([x,y,z])=>{s.add(mesh(ball(.215,32),metal(C.gold),x,y,z));const l=Math.hypot(x,y-.2),dx=x/l,dy=(y-.2)/l;s.add(mesh(cap(.026,.14,8),plastic(C.cream),x-dx*.33,y-dy*.33,z,0,0,-Math.atan2(dx,dy)))});
  const o=k.bake(s);o.rotation.set(.2,0,-.5);return group(o)}},

 // One gold bullet, two tin targets, two holes.
 PiercingRounds:{rarity:'rare',build(k){const {C,mesh,plastic,metal,matte,glow,lathe,cone,ball,torus,rbox,cyl,group}=k,g=group();
  const disc=z=>{const d=group(mesh(lathe([[.2,-.05],[.6,-.05],[.65,-.02],[.66,.03],[.63,.07],[.58,.08],[.56,.05]],56),plastic(C.red),0,0,0,P/2),mesh(lathe([[.56,.045],[.41,.055]],56),plastic(C.cream),0,0,0,P/2),mesh(lathe([[.41,.055],[.39,.075],[.28,.08],[.27,.055]],56),plastic(C.red),0,0,0,P/2),mesh(lathe([[.27,.055],[.2,.075]],48),plastic(C.cream),0,0,0,P/2));
   for(let i=0;i<9;i++){const a=i/9*2*P+z,h=group(mesh(cone(.085,.24,4),metal(0xdfe5ee),0,.05,.06,.95,0,0,[1,1,.35]));h.position.set(-sin(a)*.22,cos(a)*.22,.05);h.rotation.z=a;d.add(h)}   // tin torn outward
   d.add(mesh(rbox(.12,.3,.08,.03),matte(C.wood),0,-.74,0),mesh(rbox(.46,.1,.3,.04),matte(C.wood),0,-.9,0),...screw(k,0,-.72,.05,.032));d.position.z=z;return d};
  g.add(disc(-.72),disc(.12));
  const b=round(k,.2,1.15,plastic(C.orange));b.rotation.x=P/2;b.position.z=.74;g.add(b,mesh(torus(.203,.02,32),plastic(C.cream),0,0,.66));
  for(const [z,l,r]of[[-.3,.6,.11],[-1.1,.55,.08]])g.add(mesh(k.cap(r,l,14),glow(C.amber,.8),0,0,z,P/2));
  const o=k.bake(g);o.rotation.y=1.12;return group(o)}},

 // The same toy block twice: tiny, and enormous.
 Giant:{rarity:'rare',build(k){const {C,mesh,plastic,matte,rbox,extrude,star,group}=k;
  const block=()=>{const b=group(mesh(rbox(.86,.86,.86,.09,5),plastic(C.cream)));
   for(const [x,y,z,rx,ry]of[[0,0,1,0,0],[1,0,0,0,P/2],[0,1,0,-P/2,0]]){const f=group();const o=new k.THREE.Shape([[-.4,-.4],[.4,-.4],[.4,.4],[-.4,.4]].map(p=>new k.THREE.Vector2(...p))),h=new k.THREE.Path([[-.3,-.3],[-.3,.3],[.3,.3],[.3,-.3]].map(p=>new k.THREE.Vector2(...p)));o.holes.push(h);
    f.add(mesh(extrude(o,.06,.03,4),plastic(C.amber)),mesh(extrude(star(.235,.125),.05,.035,4),plastic(C.red),0,-.01,.02));for(const u of[-1,1])for(const v of[-1,1])f.add(mesh(k.ball(.032,12),k.metal(C.gold),u*.355,v*.355,.06));
    f.position.set(x*.44,y*.44,z*.44);f.rotation.set(rx,ry,0);b.add(f)}return b};
  const big=block(),small=block(),g=group(big,small);big.scale.setScalar(1.35);big.position.set(.3,.1,0);big.rotation.y=-.12;small.scale.setScalar(.36);small.position.set(-.86,-.36,.5);small.rotation.y=.3;
  const s=new k.THREE.Shape();s.absarc(0,0,.62,P,P*.62,true);const a=P*.62,q=(r,t)=>[cos(t)*r,sin(t)*r];s.lineTo(...q(.76,a));s.lineTo(...q(.54,a-.42));s.lineTo(...q(.32,a));s.lineTo(...q(.46,a));s.absarc(0,0,.46,a,P,false);s.closePath();
  g.add(mesh(extrude(s,.09,.035,4),plastic(C.lime),-.36,.08,.72,0,.2,0,1.05));
  return k.bake(g)}},

 // A real toy field gun with a barrel of glass: a hot ball inside, a crack running through it.
 GlassCannon:{rarity:'epic',build(k){const {C,mesh,plastic,metal,matte,glow,mat,lathe,torus,ball,rbox,cyl,tube,extrude,group}=k,g=group(),b=group();
  const ice=mat(0x2fbcff,{rough:.04,opacity:.42,clear:1}),rim=mat(0xa6ecff,{rough:.08,clear:1,opacity:.92}),white=mat(0xffffff,{rough:.3,glow:.55});
  const prof=y=>y<-.5?.36:y<.62?.36-(y+.5)*.1:.27;
  const gl=mesh(lathe([[0,-.66],[.2,-.65],[.32,-.58],[.36,-.48],[.35,-.3],[.3,.2],[.26,.62],[.29,.68],[.36,.76],[.37,.86],[.33,.92],[.24,.92],[.2,.86],[.19,-.36],[.12,-.44],[0,-.46]],56),ice);gl.castShadow=false;b.add(gl);
  b.add(mesh(torus(.31,.055,48),rim,0,.88,0,P/2),mesh(ball(.12),rim,0,-.78,0),mesh(cyl(.06,.09,.12),rim,0,-.68,0));
  for(const [y,r]of[[-.44,.365],[.02,.325],[.6,.268]])b.add(mesh(torus(r,.036,48),metal(C.gold),0,y,0,P/2));
  b.add(mesh(ball(.185,28),plastic(C.black),0,.24,0),mesh(cyl(.165,.165,.34),plastic(C.red),0,-.18,0),mesh(cyl(.172,.172,.07),plastic(C.cream),0,-.18,0));
  const on=(y,a,o=.006)=>[sin(a)*(prof(y)+o),y,cos(a)*(prof(y)+o)];
  b.add(mesh(tube([on(-.34,-.95),on(-.15,-.95),on(-.05,-.95)],.032),white),mesh(tube([on(.1,-.95),on(.3,-.95),on(.52,-.95)],.032),white));                     // highlights
  const cr=(pts,r)=>{for(let i=0;i<pts.length-1;i++)b.add(mesh(tube([on(...pts[i]),on((pts[i][0]+pts[i+1][0])/2,(pts[i][1]+pts[i+1][1])/2),on(...pts[i+1])],r,4),white))};
  cr([[.57,-.1],[.42,.2],[.29,-.18],[.08,.14],[-.04,-.22],[-.3,.06]],.02);cr([[.42,.2],[.36,.5]],.014);cr([[.29,-.18],[.32,-.5]],.014);cr([[.08,.14],[-.04,.45]],.014);   // one long crack from the muzzle back
  b.rotation.z=-P/2+.42;b.position.set(.08,.34,0);b.scale.setScalar(1.28);g.add(b);
  for(const [x,y,z,r,s]of[[1.0,1.3,.2,.4,.13],[1.4,1.22,.1,1.6,.1],[.68,1.24,.3,2.4,.1]])g.add(mesh(extrude([[-.6,-.5],[.7,-.3],[.1,.8]],.3,.12,2),rim,x,y,z,.4,.5,r,s));   // chips
  // carriage: red painted cheeks, wood trail, big wheels
  const cheek=[[-.95,-.62],[-.72,-.66],[-.1,-.28],[.42,-.28],[.42,-.04],[.2,.12],[-.12,.12],[-.4,-.12],[-.95,-.44]];
  for(const s of[-1,1])g.add(mesh(extrude(cheek,.07,.025,3),plastic(C.red),0,0,s*.46),mesh(cyl(.09,.09,.1),metal(C.gold),.04,.06,s*.51,P/2));
  g.add(mesh(rbox(.3,.12,.8,.04),matte(C.wood),-.78,-.54,0),mesh(cyl(.06,.06,1.3),metal(C.steel),-.02,-.36,0,P/2));
  for(const s of[-1,1]){const w=group(mesh(torus(.4,.075,48),matte(C.wood)),mesh(torus(.46,.04,48),metal(C.gold)),mesh(cyl(.12,.12,.16),plastic(C.red),0,0,0,P/2),mesh(ball(.075),metal(C.gold),0,0,s*.09));
   for(let i=0;i<8;i++)w.add(mesh(rbox(.06,.3,.06,.02),matte(C.wood),sin(i*P/4)*.24,cos(i*P/4)*.24,0,0,0,-i*P/4));w.scale.setScalar(.82);w.position.set(-.02,-.36,s*.6);g.add(w)}
  const o=k.bake(g);o.rotation.y=-.3;return group(o)}},

 // Three toy bombs on one fuse: the first has gone off and the spark is already on its way.
 ChainReaction:{rarity:'epic',build(k){const {C,mesh,plastic,metal,matte,glow,mat,lathe,torus,ball,cyl,tube,extrude,star,rbox,group}=k,g=group();
  const bomb=(x,y,z,r,rz)=>{const b=group(mesh(ball(1,40),plastic(C.teal)),mesh(lathe([[.985,-.13],[1.03,-.11],[1.03,.11],[.985,.13]],56),plastic(C.cream)),mesh(lathe([[.4,.86],[.42,.94],[.4,1.16],[.34,1.22],[.2,1.22],[.18,1.1],[0,1.1]],32),metal(C.gold)),mesh(torus(.42,.05,32),metal(C.gold),0,.95,0,P/2));
   for(let i=0;i<10;i++)b.add(mesh(ball(.07,10),metal(C.gold),sin(i*P/5)*1.02,0,cos(i*P/5)*1.02));b.position.set(x,y,z);b.scale.setScalar(r);b.rotation.set(.12,0,rz);return b};
  g.add(bomb(.3,-.38,.3,.52,.1),bomb(.98,.3,-.25,.4,-.15));
  const B=group();[[.86,.56,11,C.red,0],[.66,.42,11,C.orange,.12],[.44,.27,9,C.yellow,.25]].forEach(([R,r,n,c,z],i)=>B.add(mesh(extrude(star(R,r,n),.09,.05,4),i===2?glow(c,.7):plastic(c),0,0,z,0,0,i*.3)));
  B.add(mesh(ball(.17),glow(C.cream,1),0,0,.34,0,0,0,[1,1,.6]));
  for(const [a,d,s]of[[.75,.98,.1],[2.3,1.02,.12],[3.5,.98,.09],[4.4,.95,.11]])B.add(mesh(extrude([[-1,-.6],[.9,-.7],[.6,.7],[-.5,.8]],.5,.25,3),plastic(C.teal),cos(a)*d,sin(a)*d,.2,.5,.4,a,s));  // bits of the first bomb
  B.position.set(-.72,.2,-.15);B.rotation.y=.35;g.add(B);
  const rope=mat(C.cream,{rough:.85}),f1=[[-.5,.5,.2],[-.2,.88,.3],[.08,.86,.36],[.24,.5,.38],[.25,.2,.36]],f2=[[.27,.2,.36],[.42,.56,.22],[.66,.94,0],[.98,.98,-.2],[1.05,.74,-.24]];
  g.add(mesh(tube(f1,.04,30),rope),mesh(tube(f2,.036,30),rope));
  g.add(mesh(extrude(star(.27,.13,8),.05,.03,3),plastic(C.orange),.1,.88,.36,0,.35,.2),mesh(extrude(star(.17,.08,8),.05,.025,3),glow(C.yellow,.9),.12,.88,.43,0,.35,.5),mesh(ball(.065),glow(C.white,1.2),.14,.88,.5));
  return k.bake(g)}},
};
