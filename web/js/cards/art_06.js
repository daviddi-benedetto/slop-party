// Card pictures: Hot Barrel, Long Arms, Big Bullets, Blink Guard, Haymaker, Rampage. One moulded toy per card, no people, no text.
const PI=Math.PI,RED=0xd4261c;
/** Move every vertex of a geometry with f(v), then light it again. */
const warp=(g,f,V)=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){V.fromBufferAttribute(p,i);f(V);p.setXYZ(i,V.x,V.y,V.z)}g.computeVertexNormals();return g};
/** A tube whose thickness follows r(t), for horns and thumbs. */
function taper(k,pts,r,n=28,m=16){const c=new k.THREE.CatmullRomCurve3(pts.map(p=>new k.THREE.Vector3(...p))),g=new k.THREE.TubeGeometry(c,n,1,m),p=g.attributes.position,V=new k.THREE.Vector3(),O=new k.THREE.Vector3();
 for(let i=0;i<=n;i++){c.getPointAt(i/n,O);const q=r(i/n);for(let j=0;j<=m;j++){const a=i*(m+1)+j;V.fromBufferAttribute(p,a).sub(O).multiplyScalar(q).add(O);p.setXYZ(a,V.x,V.y,V.z)}}g.computeVertexNormals();return g}
/** Puffy clay flame, base at the origin: red, orange and yellow layers, each stepping forward. curl<0 mirrors it. */
function flame(k,h=.6,w=.2,curl=1){const one=(f,c,z,s)=>{const X=w*2.3*f*Math.sign(curl),Y=h*f,q=new k.THREE.Shape(),B=(...a)=>q.bezierCurveTo(...a.map((v,i)=>i%2?v*Y:v*X));
  q.moveTo(0,0);B(-.42,0,-.52,.3,-.37,.48);B(-.31,.56,-.31,.64,-.36,.76);B(-.2,.71,-.11,.63,-.08,.53);B(-.05,.74,.02,.9,.16,1.02);B(.1,.8,.24,.66,.35,.48);B(.5,.26,.4,0,0,0);
  return k.mesh(k.extrude(q,.05*f+.02,.045*f+.008,5),k.mat(c,{rough:.38,clear:.5,glow:s}),0,h*.05*(1-f),z)};
 return k.group(one(1,0xe02a12,0,.2),one(.66,0xff7a14,.055,.3),one(.36,0xffcb2e,.1,.35))}
const shell=(k,s=1)=>{const g=k.group(k.mesh(k.lathe([[0,-.17],[.075,-.17],[.088,-.155],[.088,-.13],[.07,-.12],[.07,-.105],[.08,-.09],[.08,.13],[.072,.15],[.055,.15],[.05,.1],[0,.1]],20),k.mat(k.C.gold,{rough:.25,metal:.5,clear:.6})));g.scale.setScalar(s);return g};
/** A fat toy arrow along +X. */
const arrow=(k,l,w,c)=>k.mesh(k.extrude([[-l/2,-w*.3],[l*.12,-w*.3],[l*.12,-w*.72],[l/2,0],[l*.12,w*.72],[l*.12,w*.3],[-l/2,w*.3]],.07,.025),k.plastic(c));

let hotMat;
export default {
 // A finned machine-gun barrel on its receiver, black at the root and glowing at the muzzle, flames rising, shells flying.
 HotBarrel:{rarity:'common',build(k){const {C}=k,g=k.group(),b=k.group(),brass=k.mat(C.gold,{rough:.25,metal:.5,clear:.6});
  const pts=[[.2,-.5]];for(let i=0;i<5;i++){const y=-.44+i*.2,R=.33-i*.012;pts.push([.17,y],[.17,y+.005],[R-.03,y+.02],[R,y+.045],[R,y+.075],[R-.03,y+.1],[.17,y+.115],[.17,y+.12])}
  pts.push([.17,.58],[.25,.62],[.29,.66],[.29,.98],[.26,1.02],[.2,1.02],[.17,.99],[.155,.6],[0,.55]);
  const L=k.lathe(pts,44),p=L.attributes.position,u=L.attributes.uv;for(let i=0;i<p.count;i++)u.setY(i,(p.getY(i)+.5)/1.53);
  if(!hotMat){const ramp=s=>k.canvasTex(8,256,(x,w,h)=>{const q=x.createLinearGradient(0,h,0,0);s.forEach(([t,c])=>q.addColorStop(t,c));x.fillStyle=q;x.fillRect(0,0,w,h)});
   hotMat=new k.THREE.MeshStandardMaterial({roughness:.36,metalness:.1,map:ramp([[0,'#363c48'],[.22,'#40343c'],[.45,'#9c1f17'],[.7,'#e23a14'],[.92,'#ff6a14'],[1,'#ff8a1c']]),emissiveMap:ramp([[0,'#000'],[.25,'#100100'],[.5,'#6e1204'],[.75,'#c93406'],[1,'#e85a08']]),emissive:0xffffff,emissiveIntensity:.6})}
  b.add(k.mesh(L,hotMat),k.mesh(k.cyl(.158,.158,.02,28),k.mat(0x3a0d06,{rough:.8}),0,.8,0));
  for(let i=0;i<6;i++){const a=i/6*PI*2+.5;b.add(k.mesh(k.cap(.036,.13,10),k.mat(0x4a0d04,{rough:.6}),Math.sin(a)*.278,.82,Math.cos(a)*.278))}
  b.add(k.mesh(k.lathe([[.2,-.56],[.37,-.56],[.4,-.53],[.4,-.45],[.37,-.42],[.17,-.42]],40),brass));
  b.add(k.mesh(k.rbox(.66,.72,.6,.1,4),k.plastic(0x46505f),0,-.9),k.mesh(k.rbox(.7,.14,.64,.05),k.plastic(C.amber),0,-.76),k.mesh(k.rbox(.34,.1,.4,.045),k.plastic(C.charcoal),0,-1.27));
  for(const x of [-.21,.21])for(const y of [-.95,-1.14])b.add(k.mesh(k.cyl(.034,.034,.03,6),k.metal(0xe2e7ee),x,y,.3,PI/2));
  const B=k.group(b);b.rotation.z=-1.22;B.rotation.y=-.42;B.scale.setScalar(.92);B.position.set(-.05,-.08,0);g.add(B);
  for(const [t,h,w,c] of [[.9,.95,.27,1],[.5,.7,.22,-1],[.14,.46,.15,1]]){const f=flame(k,h,w,c),v=new k.THREE.Vector3(-.2,t-.06,0).applyEuler(b.rotation).applyEuler(B.rotation).multiplyScalar(.92).add(B.position);f.position.copy(v);g.add(f)}
  [[-.28,-.62,.4,.9,1.25],[.08,-.5,.42,2.3,1.25],[.4,-.7,.3,-.6,1.25]].forEach(([x,y,z,r,s])=>{const q=shell(k,s);q.position.set(x,y,z);q.rotation.set(.5,0,r);g.add(q)});
  return k.group(k.bake(g))}},

 // Scissor tongs that shoot a toy knife much further than an arm could.
 LongArms:{rarity:'common',build(k){const {C}=k,g=k.group(),w=.33,h=.56,n=3,x0=-.62,brass=k.mat(C.gold,{rough:.25,metal:.5,clear:.6});
  const bar=(x1,y1,x2,y2,z,c)=>{z*=1.3;const l=Math.hypot(x2-x1,y2-y1);g.add(k.mesh(k.rbox(l+.18,.175,.1,.048),k.plastic(c),(x1+x2)/2,(y1+y2)/2,z,0,0,Math.atan2(y2-y1,x2-x1)))};
  const pin=(x,y,r=.064)=>g.add(k.mesh(k.cyl(r,r*1.1,.25,20),brass,x,y,0,PI/2),k.mesh(k.cyl(r*.5,r*.5,.265,6),k.plastic(C.charcoal),x,y,0,PI/2));
  for(let i=0;i<n;i++){const x=x0+i*w;bar(x,-h/2,x+w,h/2,.042,C.amber);bar(x,h/2,x+w,-h/2,-.042,0xff5a2a);pin(x+w/2,0);pin(x,h/2);pin(x,-h/2)}
  const xe=x0+n*w;bar(xe,h/2,xe+w*.62,.03,.042,C.amber);bar(xe,-h/2,xe+w*.62,-.03,-.042,0xff5a2a);pin(xe,h/2);pin(xe,-h/2);
  for(const s of [1,-1]){bar(x0,s*h/2,x0-.17,s*(h/2+.05),s*-.042,s>0?0xff5a2a:C.amber);g.add(k.mesh(k.torus(.165,.072,36),k.plastic(RED),x0-.36,s*(h/2+.1),0,0,0,0,[1.15,1,1.15]))}
  const K=k.group();K.position.x=xe+w*.62;K.scale.setScalar(1.18);                                    // the knife
  K.add(k.mesh(k.rbox(.2,.2,.24,.06),k.plastic(C.charcoal),.03),k.mesh(k.rbox(.12,.54,.24,.055),k.plastic(RED),.16),k.mesh(k.ball(.045,14),brass,.16,.17,.115),k.mesh(k.ball(.045,14),brass,.16,-.17,.115));
  const s=new k.THREE.Shape();s.moveTo(.2,-.15);s.lineTo(.2,.15);s.lineTo(.62,.16);s.quadraticCurveTo(.86,.13,.98,-.1);s.quadraticCurveTo(.98,-.16,.9,-.16);s.closePath();
  K.add(k.mesh(k.extrude(s,.05,.035,4),k.mat(0xe9eef4,{rough:.22,metal:.25,clear:.8})),k.mesh(k.rbox(.44,.05,.14,.024),k.mat(0x9fb0c4,{rough:.3,metal:.3}),.48,.055,0));
  g.add(K);
  const a=k.group();a.add(k.bake(g));const ar=arrow(k,.6,.26,C.white);ar.position.set(.52,-.6,.05);a.add(ar);a.rotation.z=.56;a.position.set(-.1,-.02,0);return k.group(a)}},

 // One enormous brass cartridge next to an ordinary one.
 BigBullets:{rarity:'rare',build(k){const {C}=k,V=new k.THREE.Vector3(),brass=k.mat(0xffbe3a,{rough:.24,metal:.45,clear:.7}),dark=k.mat(0xc98a22,{rough:.35,metal:.45});
  const bullet=(big)=>{const g=k.group();
   g.add(k.mesh(k.lathe([[0,-.9],[.4,-.9],[.45,-.86],[.45,-.78],[.42,-.745]],48),brass),k.mesh(k.lathe([[.42,-.75],[.355,-.73],[.355,-.66],[.42,-.63]],48),dark),
    k.mesh(k.lathe([[.4,-.65],[.425,-.62],[.43,-.58],[.43,.12],[.42,.17],[.37,.27],[.355,.31],[.355,.4],[.375,.42],[.375,.46],[.35,.48],[.3,.48]],48),brass),
    k.mesh(k.lathe([[.32,.44],[.33,.5],[.325,.62],[.3,.76],[.255,.88],[.19,.98],[.11,1.05],[.05,1.075],[0,1.08]],48),k.mat(RED,{rough:.3,clear:.8})),k.mesh(k.lathe([[.32,.545],[.345,.555],[.345,.605],[.32,.615]],48),k.plastic(C.cream)));
   if(big){const wrap=(geo,r)=>warp(geo,v=>{v.z+=Math.sqrt(Math.max(0,r*r-v.x*v.x))},V);
    g.add(k.mesh(k.lathe([[.42,-.52],[.445,-.51],[.445,-.45],[.42,-.44]],48),k.plastic(RED)),k.mesh(k.lathe([[.42,.02],[.445,.03],[.445,.09],[.42,.1]],48),k.plastic(RED)),k.mesh(wrap(k.extrude(k.star(.2,.095),.03,.02),.43),k.plastic(C.cream),0,-.2,0,0,.3))}
   return k.bake(g)};
  const B=bullet(1),b=bullet(0);B.rotation.set(.1,0,.2);B.position.set(-.18,.06,0);b.scale.setScalar(.29);b.position.set(.6,-.6,.35);b.rotation.set(.05,0,-.1);
  return k.group(B,b)}},

 // A shield jumping out of a portal hoop.
 BlinkGuard:{rarity:'rare',build(k){const {C}=k,V=new k.THREE.Vector3(),brass=k.mat(C.gold,{rough:.25,metal:.45,clear:.6}),P=k.group(),S=k.group();
  P.add(k.mesh(k.torus(.82,.125,56),k.plastic(C.cream)),k.mesh(k.torus(.68,.055,56),k.glow(0x3ff0d8,1.1),0,0,.05),k.mesh(k.cyl(.7,.7,.04,48),k.plastic(0x123a5e),0,0,-.03,PI/2));
  for(let i=0;i<8;i++){const a=i/8*PI*2;P.add(k.mesh(k.rbox(.2,.3,.29,.05),k.plastic(C.orange),Math.cos(a)*.82,Math.sin(a)*.82,0,0,0,a-PI/2+PI/2))}
  for(let j=0;j<4;j++){const q=[];for(let i=0;i<=9;i++){const t=i/9,a=j*PI/2+t*3.4,r=.05+t*.58;q.push([Math.cos(a)*r,Math.sin(a)*r,.03])}P.add(k.mesh(taper(k,q,t=>.015+.06*Math.sin(Math.min(1,t*1.1)*PI*.75),36,10),j%2?k.glow(0x3ff0d8,.8):k.mat(0xd8fff6,{glow:.35})))}
  P.rotation.y=.92;P.position.set(-.34,0,-.1);
  const sh=(s)=>{const q=new k.THREE.Shape();q.moveTo(0,.68*s);q.bezierCurveTo(.2*s,.6*s,.38*s,.57*s,.54*s,.6*s);q.bezierCurveTo(.6*s,.1*s,.46*s,-.42*s,0,-.74*s);q.bezierCurveTo(-.46*s,-.42*s,-.6*s,.1*s,-.54*s,.6*s);q.bezierCurveTo(-.38*s,.57*s,-.2*s,.6*s,0,.68*s);return q};
  const bend=g=>warp(g,v=>{v.z-=v.x*v.x*.45},V);
  S.add(k.mesh(bend(k.extrude(sh(1),.1,.05,4)),brass),k.mesh(bend(k.extrude(sh(.83),.13,.035,4)),k.mat(RED,{rough:.3,clear:.7}),0,0,.03));
  S.add(k.mesh(bend(k.extrude([[-.4,.02],[0,.2],[.4,.02],[.37,-.17],[0,.0],[-.37,-.17]],.05,.02)),k.plastic(C.cream),0,.03,.12));
  S.add(k.mesh(k.lathe([[.21,-.04],[.21,0],[.2,.02],[.165,.03],[.14,.08],[.08,.12],[0,.13]],32).rotateX(PI/2),brass,0,.06,.14));
  for(const [x,y] of [[-.44,.5],[.44,.5],[0,.6],[-.43,.0],[.43,.0],[0,-.64],[-.27,-.41],[.27,-.41]])S.add(k.mesh(k.ball(.045,12),k.plastic(C.cream),x*1.05,y,.1-x*x*.45));
  S.rotation.set(-.05,.12,-.14);S.scale.setScalar(.98);S.position.set(.34,-.02,.28);
  const g=k.group(P,S);const ar=arrow(k,.46,.23,C.yellow);ar.position.set(1.12,-.06,.3);g.add(ar);
  return k.group(k.bake(g))}},

 // A boxing glove on a spring, sending a bowling pin flying.
 Haymaker:{rarity:'rare',build(k){const {C}=k,V=new k.THREE.Vector3(),red=k.mat(RED,{rough:.28,clear:.8}),cream=k.plastic(C.cream),g=k.group(),G=k.group(),B=k.group();
  G.add(k.mesh(warp(k.ball(.5,40),v=>{const t=v.y/.5;v.x*=1.02+.1*t;v.y*=t>0?1.08-.1*t*t:1.05;v.z*=.86+.06*t;if(v.z>0&&v.y>-.1)v.z+=.05*Math.sin(Math.min(1,(v.y+.1)/.55)*PI)},V),red,0,.42,0));
  G.add(k.mesh(k.lathe([[.29,-.16],[.33,-.1],[.4,.1],[.44,.3]],40),red,0,0,0,0,0,0,[1,1,.88]));
  G.add(k.mesh(taper(k,[[.2,-.02,.1],[.43,.06,.2],[.57,.22,.26],[.56,.42,.28],[.47,.58,.28]],t=>(.135+.03*Math.sin(t*PI))*Math.sqrt(Math.max(.0001,1-Math.pow(Math.max(0,(t-.72)/.28),2.2))),36,20),red));   // thumb, folded along the fist
  G.add(k.mesh(k.tube([[-.47,.28,.14],[-.3,.31,.34],[-.05,.32,.46],[.2,.31,.45]],.02,30),cream),k.mesh(k.lathe([[.24,-.46],[.34,-.46],[.38,-.42],[.37,-.2],[.35,-.14],[.27,-.12]],40),cream),k.mesh(k.lathe([[.36,-.35],[.395,-.34],[.395,-.27],[.36,-.26]],40),k.plastic(C.navy)));
  G.scale.x=-1;G.position.set(.0,.26,0);
  const q=[],N=5;for(let i=0;i<=N*14;i++){const t=i/(N*14),a=t*N*2*PI;q.push([Math.cos(a)*.2,-1.02+t*.86,Math.sin(a)*.2])}
  B.add(G,k.mesh(k.tube(q,.047,220),k.mat(0xdfe6ee,{rough:.22,metal:.45,clear:.6})));
  const box=k.group(k.mesh(k.rbox(.72,.42,.72,.07),k.plastic(C.amber),0,-1.2),k.mesh(k.rbox(.78,.1,.78,.045),k.plastic(C.orange),0,-1.0),k.mesh(k.cyl(.27,.27,.03,32),k.plastic(C.charcoal),0,-.945));
  for(const x of [-.25,.25])for(const y of [-1.31,-1.13])box.add(k.mesh(k.ball(.035,10),cream,x,y,.35));B.add(box);
  B.rotation.set(.28,0,-.62);B.position.set(-.12,-.06,.05);g.add(B);
  g.add(k.mesh(k.extrude(k.star(.92,.6,11),.05,.03),k.plastic(0xff7a14),.3,.4,-.55,0,0,.1),k.mesh(k.extrude(k.star(.74,.5,11),.05,.03),k.plastic(0xffc21c),.3,.4,-.45,0,0,.28));
  const pin=k.group(k.mesh(k.lathe([[0,-.3],[.075,-.3],[.09,-.28],[.13,-.12],[.132,-.04],[.11,.06],[.065,.16],[.058,.2],[.08,.27],[.082,.31],[.06,.365],[.03,.385],[0,.39]],28),k.plastic(C.white)),k.mesh(k.torus(.066,.018,24),red,0,.17,0,PI/2),k.mesh(k.torus(.062,.018,24),red,0,.215,0,PI/2));
  pin.scale.setScalar(1.35);pin.position.set(1.12,.93,.2);pin.rotation.set(.1,0,-1.15);g.add(pin);
  return k.group(k.bake(g))}},

 // A furious toy bull; five stars above it grow with every knockout.
 Rampage:{rarity:'epic',build(k){const {C}=k,V=new k.THREE.Vector3(),g=k.group(),red=k.mat(0xcf271d,{rough:.36,clear:.6}),dark=k.plastic(0x7d1512),snout=k.plastic(0xffcf9e),brass=k.mat(C.gold,{rough:.22,metal:.5,clear:.7});
  g.add(k.mesh(warp(k.ball(.56,44),v=>{const t=v.y/.56;v.x*=1.02+.12*t;v.y*=.98;v.z*=.86;if(v.z>0)v.z+=.04*(1-t*t)},V),red,0,.02,0));
  g.add(k.mesh(warp(k.ball(.4,36),v=>{v.y*=.74;v.z*=.82;v.x*=1.02+.12*Math.max(0,-v.y/.3)},V),snout,0,-.36,.36));
  g.add(k.mesh(k.tube([[-.2,-.5,.63],[-.08,-.545,.68],[.08,-.545,.68],[.2,-.5,.63]],.018,20),k.plastic(0x7a2a20)));
  for(const s of [-1,1]){
   g.add(k.mesh(k.ball(.085,20),k.plastic(0x3a0f0c),s*.16,-.29,.64,0,s*.3,s*-.5,[1,.72,.55]),k.mesh(k.torus(.085,.026,24),snout,s*.16,-.29,.655,-.1,s*.3,s*-.5,[1,.75,1]));
   g.add(k.mesh(k.ball(.15,24),k.mat(0xffe89a,{glow:.35,rough:.25,clear:.8}),s*.22,.1,.42,0,0,0,[1,1,.7]),k.mesh(k.ball(.07,18),k.plastic(C.black),s*.185,.075,.505,0,0,0,[1,1,.6]),k.mesh(k.ball(.02,10),k.glow(C.white,1),s*.185+.03,.105,.545));
   g.add(k.mesh(k.cap(.078,.27,14),dark,s*.235,.235,.47,.15,0,s*-1.12));
   g.add(k.mesh(taper(k,[[s*.4,.3,-.02],[s*.66,.36,0],[s*.86,.5,.04],[s*.88,.76,.1],[s*.78,.93,.14]],t=>.155*(1-t*.8)),k.plastic(C.cream)),k.mesh(taper(k,[[s*.872,.7,.085],[s*.85,.83,.115],[s*.775,.955,.145]],t=>.078*(1-t*.86)+.008,14),brass),k.mesh(k.torus(.15,.042,28),brass,s*.5,.32,-.01,0,PI/2,0));
   g.add(k.mesh(k.ball(.19,22),red,s*.68,.08,-.04,0,s*-.2,s*-.28,[1.15,.6,.4]),k.mesh(k.ball(.13,18),snout,s*.7,.075,.02,0,s*-.2,s*-.28,[1.15,.52,.35]));
   for(const [x,y,z,r] of [[.36,-.42,.7,.085],[.5,-.46,.72,.115],[.67,-.42,.7,.145],[.62,-.55,.72,.1],[.8,-.52,.68,.09]])g.add(k.mesh(k.ball(r,16),k.mat(C.white,{rough:.75}),s*x,y,z))}
  g.add(k.mesh(k.torus(.15,.032,36),brass,0,-.52,.72,-.12));
  for(const [x,r,l] of [[-.14,.5,.24],[0,.05,.32],[.14,-.45,.24]])g.add(k.mesh(k.cap(.085,l,14),dark,x,.56,.18,.45,0,r));
  const cols=[0xffd640,0xffb41e,0xff8a14,0xf55a12,0xe02a14];
  for(let i=0;i<5;i++){const a=(i-2)*.33+.02,R=.12+i*.028;g.add(k.mesh(k.extrude(k.star(R,R*.52),.05,.028),k.mat(cols[i],{rough:.35,clear:.6,glow:.12+i*.09}),Math.sin(a)*.94,.26+Math.cos(a)*.94,.02+i*.03,0,0,-a*.7))}
  g.position.y=-.2;g.rotation.y=.08;return k.group(k.bake(k.group(g)))}},
};
