// Card pictures 08: Marksman, Healing Guard, Ghost Dash, Vacuum Guard, Bloodthirst, Radiant Guard. One moulded toy each.
const {PI,sin,cos,max}=Math,TAU=PI*2;
/** Indexed grid of rings -> smooth closed skin. rows = [[Vector3…],…], every row the same length and wrapping round. */
function skin(k,rows){const {THREE}=k,n=rows[0].length,p=[],ix=[];for(const r of rows)for(const v of r)p.push(v.x,v.y,v.z);
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n,c=a+n,d=b+n;ix.push(a,c,d,a,d,b)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g}
/** Pillow: an outline inflated by rings of [scale, z], from the front middle outwards and round to the back. */
function puff(k,shape,rings,n=72,cy=0){const {THREE}=k;let o=shape.getSpacedPoints(n).slice(0,n);if(THREE.ShapeUtils.area(o)<0)o.reverse();
 return skin(k,rings.map(([s,z])=>o.map(p=>new THREE.Vector3(p.x*s,cy+(p.y-cy)*s,z))))}
/** Fat worm along points with its own radius at each point; fold = depth of cloth folds towards the end. */
function worm(k,pts,rad,n=40,m=28,fold=0){const {THREE}=k,c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),R=new THREE.CatmullRomCurve3(rad.map((r,i)=>new THREE.Vector3(i,r,0))),rows=[],Z=new THREE.Vector3(0,0,1),b=new THREE.Vector3(),q=new THREE.Vector3();
 for(let i=0;i<=n;i++){const t=i/n,P=c.getPoint(t),T=c.getTangent(t),r=max(.0005,R.getPoint(t).y);b.crossVectors(Z,T).normalize();q.crossVectors(T,b);
  rows.push(Array.from({length:m},(_,j)=>{const a=-j/m*TAU,f=r*(1+fold*t*cos(a*5+t*3));return P.clone().addScaledVector(b,cos(a)*f).addScaledVector(q,sin(a)*f)}))}
 return skin(k,rows)}
const bend=(g,c)=>{const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)-c*p.getX(i)**2);g.computeVertexNormals();return g};
const heart=(k,s)=>{const h=new k.THREE.Shape();h.moveTo(0,.52*s);h.bezierCurveTo(.12*s,.95*s,1.02*s,1.02*s,1*s,.3*s);h.bezierCurveTo(.98*s,-.22*s,.36*s,-.6*s,0,-.95*s);h.bezierCurveTo(-.36*s,-.6*s,-.98*s,-.22*s,-1*s,.3*s);h.bezierCurveTo(-1.02*s,1.02*s,-.12*s,.95*s,0,.52*s);return h};
const plus=(k,s,d=.1)=>{const a=s*.34;return k.extrude([[-a,-s],[a,-s],[a,-a],[s,-a],[s,a],[a,a],[a,s],[-a,s],[-a,a],[-s,a],[-s,-a],[-a,-a]],d,.035,4)};
/** Chunky cartridge along +Y, 1 long: brass case, groove, primer, painted nose. */
function bullet(k,nose=0xe5331f,shell=k.C.gold){const {mesh,lathe,metal,plastic}=k;return k.group(
 mesh(lathe([[0,0],[.075,0],[.08,.012],[.15,.012],[.17,.03],[.17,.075],[.155,.09],[.135,.1],[.135,.13],[.155,.145],[.168,.165],[.168,.52],[.16,.56],[.142,.585],[0,.585]],28),k.mat(shell,{rough:.28,metal:.55})),
 mesh(lathe([[.14,.57],[.15,.6],[.148,.66],[.132,.76],[.1,.87],[.055,.955],[.02,.985],[0,.99]],28),plastic(nose)),mesh(k.torus(.152,.014,28),metal(k.C.amber),0,.6,0,PI/2))}
/** Round toy shield facing +Z: domed face, contrast band, brass rim and rivets. */
function round(k,R,face,band){const {mesh,lathe,torus,ball,plastic,metal,C}=k,g=k.group(
 mesh(lathe([[0,-.09],[R*.98,-.09],[R,-.05],[R*.99,.02],[R*.9,.07],[R*.6,.15],[R*.3,.19],[0,.2]],56),plastic(face),0,0,0,PI/2),
 band&&mesh(lathe([[R*.86,.05],[R*.86,.105],[R*.82,.125],[R*.7,.16],[R*.66,.165],[R*.64,.12]],56),plastic(band),0,0,0,PI/2),mesh(torus(R,.075,56),k.mat(C.gold,{rough:.28,metal:.55})));
 for(let i=0;i<12;i++){const a=(i+.5)/12*TAU;g.add(mesh(ball(.034,12),plastic(C.cream),cos(a)*R,sin(a)*R,.07,0,0,0,[1,1,.6]))}return g}

export default {
 // A painted wooden target, two holes already in the bullseye and the third round on its way into the same spot
 Marksman:{rarity:'common',build(k){const {mesh,cyl,rbox,torus,plastic,matte,metal,C}=k,t=k.group(),g=k.group();
  t.add(mesh(cyl(.8,.8,.17,64),matte(C.wood),0,0,-.06,PI/2),mesh(torus(.79,.075,64),plastic(C.darkwood),0,0,0));
  [[.74,C.cream],[.58,C.red],[.42,C.cream],[.26,C.red]].forEach(([r,c],i)=>t.add(mesh(k.lathe([[r,0],[r,.02],[r-.008,.042],[r-.03,.05],[0,.05]],56),plastic(c),0,0,i*.022,PI/2)));
  for(const [x,y] of[[.13,.1],[.14,-.1]])t.add(mesh(cyl(.052,.052,.01,20),matte(C.black),x,y,.118,PI/2),mesh(torus(.058,.014,20),matte(0x8c1f1a),x,y,.116));
  for(const s of[-1,1])t.add(mesh(rbox(.15,.62,.12,.05),matte(C.wood),s*.42,-.86,-.12,0,0,s*.2),mesh(k.ball(.045,14),metal(C.gold),s*.38,-.72,-.03,0,0,0,[1,1,.5]));
  const b=bullet(k,C.charcoal);b.scale.setScalar(1.25);b.position.set(-.07,.02,1.3);b.rotation.x=-PI/2;t.add(b);
  [[-.36,.1,1.3,.5],[.1,.33,1.42,.4],[-.06,-.31,1.36,.5]].forEach(([x,y,z,l])=>t.add(mesh(k.cap(.042,l,12),plastic(C.amber),x,y,z,PI/2)));
  t.rotation.set(.06,-.36,0);g.add(t);return k.bake(g)}},

 // A knight's shield with a fat heart for a crest; the shot that hit it is squashed flat and turned into a plus
 HealingGuard:{rarity:'rare',build(k){const {mesh,plastic,metal,C,THREE}=k,g=k.group(),s=new THREE.Shape();
  s.moveTo(0,-1);s.bezierCurveTo(.5,-.72,.78,-.32,.78,.12);s.lineTo(.78,.6);s.quadraticCurveTo(.78,.7,.68,.69);s.quadraticCurveTo(.3,.66,0,.84);s.quadraticCurveTo(-.3,.66,-.68,.69);s.quadraticCurveTo(-.78,.7,-.78,.6);s.lineTo(-.78,.12);s.bezierCurveTo(-.78,-.32,-.5,-.72,0,-1);
  const o=s.getSpacedPoints(90).slice(0,90).map(p=>new THREE.Vector3(p.x,p.y,.02)),B=.22;
  g.add(mesh(bend(puff(k,s,[[0,.16],[.2,.155],[.4,.14],[.6,.115],[.8,.08],[.95,.04],[1,0],[1,-.08],[.95,-.1],[.5,-.1],[0,-.1]],90),B),plastic(C.cream)),
   mesh(bend(puff(k,s,[[.72,.1],[.73,.15],[.76,.155],[.84,.135],[.87,.125],[.88,.06]],90),B),plastic(C.teal)),
   mesh(bend(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(o,true),120,.08,12,true),B),k.mat(C.gold,{rough:.28,metal:.55})),
   mesh(puff(k,heart(k,.49),[[0,.24],[.25,.235],[.5,.205],[.72,.15],[.88,.085],[.97,.02],[1,-.05],[.97,-.12],[0,-.12]],84,.06),k.mat(0xe3241c,{rough:.2,clear:1}),0,-.02,.22));
  g.add(mesh(k.ball(.06,16),plastic(C.white),-.22,.2,.42,0,0,.6,[1.5,.8,.35]));
  g.add(mesh(plus(k,.26,.12),plastic(C.lime),.66,-.62,.34,0,0,.12));
  const b=bullet(k,C.gold);b.scale.set(1.1,.7,1.1);b.position.set(1.08,1.08,.94);b.rotation.set(-.8,0,2.45);g.add(b,mesh(k.extrude(k.star(.34,.2,8),.06,.05,4),plastic(C.orange),.6,.55,.3,-.35,.35,.2));
  g.rotation.y=.12;return k.bake(g)}},

 // A vinyl ghost at full tilt; a bullet goes straight through its tail and does nothing
 GhostDash:{rarity:'rare',build(k){const {mesh,ball,torus,plastic,C}=k,g=k.group(),w=k.mat(0xf6fbff,{rough:.3,clear:.8}),ice=k.mat(0xa9ecff,{rough:.35,clear:.5});
  g.add(mesh(worm(k,[[.62,.62,.1],[.6,.58,.1],[.5,.44,.08],[.3,.2,.04],[.02,-.08,0],[-.35,-.3,0],[-.75,-.36,0],[-1.1,-.2,0],[-1.24,.02,0]],[0,.2,.44,.5,.45,.35,.23,.1,0],64,40,.16),w));
  g.add(mesh(worm(k,[[-.02,-.36,-.2],[-.35,-.58,-.24],[-.72,-.66,-.24],[-1.02,-.56,-.2]],[0,.15,.09,0],26,18),w),mesh(worm(k,[[-.05,.16,-.22],[-.45,.08,-.26],[-.85,.1,-.26],[-1.08,.26,-.2]],[0,.17,.1,0],26,18),w));
  const f=k.group();f.position.set(.42,.34,.08);f.rotation.set(.02,.42,-.12);const e=k.mat(C.black,{rough:.12,clear:1});
  for(const s of[-1,1])f.add(mesh(ball(.085,20),e,s*.155,.08,.455,0,s*.3,0,[.85,1.45,.45]),mesh(ball(.027,12),plastic(C.white),s*.155+.03,.145,.495),mesh(ball(.07,16),plastic(C.pink),s*.3,-.075,.39,0,s*.65,0,[1.1,.7,.3]),
   mesh(k.cap(.022,.1,10),e,s*.16,.265,.425,-.4,0,PI/2+s*.3));
  f.add(mesh(ball(.09,20),k.matte(0x6b1f33),0,-.11,.475,.15,0,0,[1.1,.85,.35]),mesh(ball(.055,16),plastic(C.coral),0,-.145,.492,.15,0,0,[1,.6,.35]));g.add(f);
  g.add(mesh(k.cap(.105,.17,16),w,.86,-.02,.34,.3,0,-1.15),mesh(k.cap(.1,.15,16),w,.2,-.12,.5,.9,0,-.7));
  const b=bullet(k);b.scale.setScalar(1.3);b.position.set(-.74,-.92,.05);b.rotation.set(0,0,-.3);g.add(b);
  g.add(...[[-.655,-.645],[-.47,-.045]].map(([x,y])=>{const o=k.group(mesh(torus(.3,.042,32),ice,0,0,0,PI/2));o.position.set(x,y,.05);o.rotation.z=-.3;return o}));
  [[-.62,.62,.62],[-.95,.42,.36],[-.3,.86,.4]].forEach(([x,y,l])=>g.add(mesh(k.cap(.042,l,12),plastic(C.amber),x,y,-.05,0,0,PI/2-.0)));
  return k.bake(g)}},

 // A shield with a vacuum cleaner's mouth: two board-game pawns are being slurped in
 VacuumGuard:{rarity:'rare',build(k){const {mesh,lathe,torus,plastic,matte,C}=k,g=k.group(),R=.82;g.add(round(k,R,C.red,0));
  const p=[];for(let i=0;i<5;i++){const y=.16+i*.058,r=.27+i*.006;p.push([r,y],[r+.045,y+.014],[r+.045,y+.036],[r,y+.05])}
  g.add(mesh(lathe(p,40),plastic(C.charcoal),0,0,0,PI/2),mesh(lathe([[.29,.44],[.34,.47],[.42,.56],[.46,.66],[.4,.66],[.34,.56],[.25,.44],[.12,.3],[0,.24]],48),plastic(C.charcoal),0,0,0,PI/2),mesh(torus(.435,.062,48),plastic(C.yellow),0,0,.665));
  for(let j=0;j<3;j++){const q=[];for(let i=0;i<=8;i++){const t=i/8,a=j/3*TAU+t*3.4,r=.37*(1-t)+.03;q.push([cos(a)*r,sin(a)*r,.62-t*.3])}g.add(mesh(worm(k,q,[0,.06,.055,.035,.012],30,10),k.mat(0xfff1d6,{glow:.35,rough:.4})))}
  const dome=r=>r>.6*R?.15-(r/R-.6)/.3*.08:.19-(r/R-.3)/.3*.04;
  for(let j=0;j<7;j++){const q=[];for(let i=0;i<=8;i++){const t=i/8,a=j/7*TAU+t*1.15,r=.77-t*.5;q.push([cos(a)*r,sin(a)*r,dome(r)-.012])}g.add(mesh(worm(k,q,[.03,.105,.1,.085,.06,.05],26,14),plastic(C.cream)))}
  const pawn=(c,x,y,z,rz,rx,s)=>{const o=k.group(mesh(lathe([[0,0],[.2,0],[.23,.03],[.23,.08],[.19,.12],[.13,.17],[.095,.28],[.085,.36],[.14,.385],[.15,.41],[.13,.435],[0,.44]],32),plastic(c)),mesh(k.ball(.15,24),plastic(c),0,.55,0));o.position.set(x,y,z);o.rotation.set(rx,0,rz);o.scale.setScalar(s);g.add(o)};
  pawn(C.lime,-.86,.72,.72,-2.25,.2,.95);pawn(C.purple,.8,-.74,.78,.82,.15,.95);return k.bake(g)}},

 // The knife that did it, dripping red, crossed over a magazine packed to the brim
 Bloodthirst:{rarity:'rare',build(k){const {mesh,extrude,rbox,plastic,matte,metal,torus,cyl,C,THREE}=k,g=k.group(),m=k.group(),n=k.group(),jam=k.mat(0xc40f1c,{rough:.15,clear:1});
  m.add(mesh(rbox(.62,1.2,.36,.09,5),plastic(C.cream)),mesh(rbox(.74,.17,.46,.07,4),plastic(C.charcoal),0,-.62,0),mesh(rbox(.68,.12,.42,.05,4),plastic(C.amber),0,.52,0));
  for(let i=0;i<4;i++)m.add(mesh(rbox(.3,.17,.06,.03),matte(C.charcoal),-.1,.3-i*.225,.165),mesh(k.cap(.055,.14,14),metal(C.gold),-.1,.3-i*.225,.19,0,0,PI/2));
  [[0,.71,.13],[.02,.9,-.02]].forEach(([x,y,z],i)=>{const b=bullet(k);b.scale.setScalar(.86);b.position.set(x+.44,y-.01,0);b.rotation.z=PI/2;m.add(b)});
  m.position.set(-.36,.02,-.26);m.rotation.set(0,.1,.24);m.scale.setScalar(1.2);g.add(m);
  // knife along -Y, tip down
  n.add(mesh(extrude([[-.17,.02],[.17,.02],[.17,-.62],[.13,-.82],[.02,-1.05],[-.09,-1.16],[-.16,-1.0],[-.2,-.7]],.09,.035,5),k.mat(0xdde6f0,{rough:.25,metal:.5})),mesh(rbox(.05,.55,.15,.02),metal(C.grey),.06,-.3,0));
  const j=new THREE.Shape();for(let i=0;i<=24;i++){const t=i/24;j[i?'lineTo':'moveTo'](-.2+t*.375,-.5-t*.1+.04*sin(t*TAU*1.6+2.4))}j.lineTo(.135,-.83);j.lineTo(.02,-1.06);j.lineTo(-.09,-1.17);j.lineTo(-.165,-1);j.lineTo(-.208,-.7);j.closePath();n.add(mesh(extrude(j,.13,.035,5),jam));
  n.add(mesh(rbox(.6,.13,.26,.06,4),k.mat(C.gold,{rough:.28,metal:.55}),0,.07,0),mesh(k.cap(.135,.42,20),plastic(C.red),0,.4,0));for(let i=0;i<4;i++)n.add(mesh(torus(.135,.028,24),matte(C.charcoal),0,.22+i*.115,0,PI/2+.12));
  n.add(mesh(cyl(.16,.15,.1,24),k.mat(C.gold,{rough:.28,metal:.55}),0,.7,0),mesh(k.ball(.1,18),plastic(C.cream),0,.77,0));
  n.position.set(.3,.14,.28);n.rotation.set(0,-.12,-.84);n.scale.set(1.42,1.25,1.3);g.add(n);
  const d=k.group(mesh(k.lathe([[0,-.24],[.09,-.225],[.17,-.17],[.215,-.08],[.215,.01],[.17,.11],[.1,.22],[.045,.33],[0,.42]],32),jam),mesh(plus(k,.09,.03),plastic(C.yellow),.03,-.005,.21,-.1,.14,0));d.scale.setScalar(1.25);d.position.set(-.86,-1.22,.42);g.add(d);
  return k.bake(g)}},

 // A sun made of a shield and its twelve bullets, all leaving at once
 RadiantGuard:{rarity:'epic',build(k){const {mesh,plastic,torus,C}=k,g=k.group();const s=round(k,.52,C.red,C.cream);g.add(s,mesh(k.extrude(k.star(.27,.135),.07,.035,4),k.mat(C.gold,{rough:.28,metal:.55}),0,-.01,.2));
  g.add(mesh(torus(.63,.035,56),k.glow(C.amber,1.5),0,0,-.02));
  for(let i=0;i<12;i++){const a=i/12*TAU,b=bullet(k,0xe23a22);b.scale.set(.68,.56,.68);b.position.set(-sin(a)*.7,cos(a)*.7,0);b.rotation.z=a;g.add(b)}
  return k.bake(g)}},
};
