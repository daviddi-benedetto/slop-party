// Card pictures 03: Fast Feet, Reload Guard, Regeneration, Fresh Mag, Speed Demon, Deadeye. One moulded toy per card.
const RED=0xe01e12,YEL=0xffc107,AMB=0xffa20a,ORA=0xff7210,LIM=0x7fce1e; // deeper than the kit's: the card light washes colours out
const P=Math.PI,sg=(v,p)=>Math.sign(v)*Math.abs(v)**p;
/** Skin a list of equal rings [[x,y,z]…] into one smooth closed solid. */
function loft(k,rings){const T=k.THREE,n=rings[0].length,v=rings.flat(2),ix=[],m=rings.length;
 for(let i=0;i<m-1;i++)for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n,c=a+n,d=b+n;ix.push(a,b,c,b,d,c)}
 for(const [r,f] of [[0,1],[m-1,0]]){const c=[0,1,2].map(q=>rings[r].reduce((s,p)=>s+p[q],0)/n),o=v.length/3;for(const p of rings[r])v.push(...p);const ci=v.length/3;v.push(...c);
  for(let j=0;j<n;j++){const a=o+j,b=o+(j+1)%n;f?ix.push(ci,b,a):ix.push(ci,a,b)}}
 let V=0;for(let i=0;i<ix.length;i+=3){const [a,b,c]=[ix[i]*3,ix[i+1]*3,ix[i+2]*3];V+=v[a]*(v[b+1]*v[c+2]-v[b+2]*v[c+1])+v[a+1]*(v[b+2]*v[c]-v[b]*v[c+2])+v[a+2]*(v[b]*v[c+1]-v[b+1]*v[c])}
 if(V<0)for(let i=0;i<ix.length;i+=3)[ix[i+1],ix[i+2]]=[ix[i+2],ix[i+1]];
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();return g}
/** Tube whose radius follows r(t): horns, tails, streaks. */
function taper(k,pts,r,n=28,s=16){const c=new k.THREE.CatmullRomCurve3(pts.map(p=>new k.THREE.Vector3(...p))),f=c.computeFrenetFrames(n,false),R=[];
 for(let i=0;i<=n;i++){const p=c.getPointAt(i/n),q=Math.max(.002,r(i/n)),A=[];for(let j=0;j<s;j++){const a=j/s*2*P;A.push([0,1,2].map(e=>p.getComponent(e)+q*(Math.cos(a)*f.normals[i].getComponent(e)+Math.sin(a)*f.binormals[i].getComponent(e))))}R.push(A)}return loft(k,R)}
/** Inflate a flat outline [[x,y]…] into a glossy pillow, `d` thick each side. */
function puff(k,o,d,pow=.5,n=12){const R=[],f=(r,s)=>o.map(p=>[p[0]*r,p[1]*r,s*d*(1-r*r)**pow]);for(let i=1;i<=n;i++)R.push(f(Math.sin(i/n*P/2),1));for(let i=n-1;i>=1;i--)R.push(f(Math.sin(i/n*P/2),-1));return loft(k,R)}
const heart=(s,n=72)=>Array.from({length:n},(_,i)=>{const t=(i+.5)/n*2*P;return[s*1.05*Math.sin(t)**3,s*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t)+2)/16]});
/** Fat toy cartridge, base at 0, tip at +Y, total length l. */
const round=(k,r,l,tip,shell)=>k.group(k.mesh(k.lathe([[0,0],[r*1.08,0],[r*1.12,l*.02],[r*1.12,l*.06],[r*.92,l*.085],[r*.92,l*.12],[r,l*.15],[r,l*.6],[r*.86,l*.66],[0,l*.66]],28),shell),
 k.mesh(k.lathe([[r*.84,l*.62],[r*.84,l*.7],[r*.78,l*.8],[r*.6,l*.9],[r*.34,l*.97],[0,l]],28),tip));
const plus=(k,s,m,x,y,z)=>k.mesh(k.extrude([[-1,-3],[1,-3],[1,-1],[3,-1],[3,1],[1,1],[1,3],[-1,3],[-1,1],[-3,1],[-3,-1],[-1,-1]].map(p=>[p[0]*s/3,p[1]*s/3]),s*.4,s*.12),m,x,y,z);
const flame=k=>{const s=new k.THREE.Shape();s.moveTo(0,-.5);s.bezierCurveTo(.42,-.5,.5,-.12,.32,.14);s.bezierCurveTo(.28,.02,.2,0,.16,.02);s.bezierCurveTo(.24,.28,.08,.5,-.1,.62);s.bezierCurveTo(-.06,.36,-.16,.24,-.28,.1);s.bezierCurveTo(-.5,-.14,-.42,-.5,0,-.5);return s};

export default {
 // Red high-top at full tilt
 FastFeet:{rarity:'common',build(k){const {C,mesh,group,plastic,matte,THREE:T}=k,red=plastic(RED),dk=plastic(0x9c1512),wh=plastic(C.white),ye=plastic(YEL);
  const key=new T.CatmullRomCurve3([[-.76,.1,.4],[-.74,.2,.55],[-.62,.26,.66],[-.35,.27,.72],[-.12,.27,.7],[.08,.28,.55],[.3,.31,.42],[.5,.31,.37],[.66,.25,.31],[.755,.14,.22],[.775,.03,.13]].map(p=>new T.Vector3(...p))),K=key.getPoints(90);
  const at=x=>{let i=1;while(i<90&&K[i].x<x)i++;const a=K[i-1],b=K[i],t=(x-a.x)/(b.x-a.x||1);return[a.y+(b.y-a.y)*t,a.z+(b.z-a.z)*t]};
  const ring=(x,w,h)=>Array.from({length:32},(_,j)=>{const a=j/32*2*P;return[x,h/2+h/2*sg(Math.sin(a),.7),w*sg(Math.cos(a),.7)]});
  const part=(a,b,e)=>loft(k,K.filter(p=>p.x>=a&&p.x<=b).map(p=>ring(p.x+(b>.7?e:a<-.7?-e:0),p.y+e,p.z+e)));
  const outline=e=>{const q=K.filter((_,i)=>i%3==0).map(p=>[p.x*1.03,p.y+e]);return[...q.map(p=>[p[0],-p[1]]),...q.reverse()]},slab=(e,h,m,y)=>mesh(k.extrude(outline(e),h,.025).rotateX(P/2),m,0,y,0);
  const shaft=(e,y0,y1)=>loft(k,Array.from({length:12},(_,i)=>{const t=i/11,y=y0+(y1-y0)*t,q=(y-.4)/.75;return Array.from({length:32},(_,j)=>{const a=j/32*2*P;return[-.42-.05*q+(.33-.02*q+e)*sg(Math.cos(a),.85),y,(.26-.005*q+e)*sg(Math.sin(a),.85)]})}));
  const s=group(mesh(part(-9,9,0),red),mesh(shaft(0,.35,1.12),red),mesh(part(.5,9,.022),ye),mesh(part(-9,-.5,.02),dk),mesh(shaft(.018,.86,.97),wh),
   slab(.03,.1,wh,-.02),slab(.045,.025,plastic(C.navy),-.09),slab(.035,.06,wh,-.16));
  const rim=mesh(k.torus(1,.17),plastic(C.cream),-.468,1.12,0,P/2);rim.scale.set(.29,.235,.36);s.add(rim,mesh(k.cyl(.27,.27,.02,32),matte(0x5e1512),-.468,1.12,0,0,0,0,[1,1,.8]));
  for(let i=0;i<9;i++)s.add(mesh(k.rbox(.1,.07,.5,.02),plastic(C.navy),-.62+i*.155,-.21,0));
  s.add(mesh(k.rbox(.09,.5,.34,.045),wh,-.17,1.0,0,0,0,-.3),mesh(k.rbox(.1,.12,.2,.03),ye,-.105,1.12,0,0,0,-.3));                     // tongue + tab
  for(let i=0;i<4;i++){const x=.36-i*.115,[w,h]=at(x),pts=[];for(let j=0;j<=8;j++){const z=(j/4-1)*w*.8;pts.push([x-.03*(j%8?1:0),h/2+h/2*(1-Math.abs(z/w)**(2/.7))**(.35)+.018,z])}s.add(mesh(k.tube(pts,.034,24),wh));for(const e of [0,8])s.add(mesh(k.ball(.045,14),plastic(C.gold),...pts[e]))}
  for(const e of [-1,1])s.add(mesh(k.torus(.1,.03),wh,-.02,.86,e*.12,.5*e,P/2-e*.5,0,[1,.75,1]),mesh(k.cap(.03,.16),wh,.05,.76,e*.12,e*1.1,0,.5));s.add(mesh(k.ball(.055,14),wh,-.02,.83,0));
  s.add(mesh(k.extrude([[.1,.26],[-.16,-.03],[-.02,-.03],[-.1,-.26],[.17,.06],[.03,.06]].map(p=>[p[0]*1.1,p[1]*1.1]),.05,.014),ye,-.2,.38,.275,-.04));
  s.rotation.set(0,0,.2);const g=group(s);for(const [y,x,l,r] of [[.86,-.98,.42,.07],[.46,-.98,.66,.085],[.06,-.9,.42,.07]])g.add(mesh(taper(k,[[x,y,0],[x-l/2,y,0],[x-l,y,0]],t=>r*Math.min(1,Math.sqrt(t*8),Math.sqrt((1-t)*8))*(1-.35*t)),plastic(C.cream)));
  g.rotation.y=-.3;return k.bake(g)}},
 // Shield with a bullet inside the reload arrow
 ReloadGuard:{rarity:'common',build(k){const {C,mesh,group,plastic,metal,THREE:T}=k,s=new T.Shape();s.moveTo(0,.98);s.bezierCurveTo(.25,.86,.5,.8,.82,.82);s.bezierCurveTo(.9,.1,.72,-.62,0,-1.02);s.bezierCurveTo(-.72,-.62,-.9,.1,-.82,.82);s.bezierCurveTo(-.5,.8,-.25,.86,0,.98);
  const o=s.getSpacedPoints(96).slice(0,-1).map(p=>[p.x,p.y]),sc=q=>o.map(p=>[p[0]*q,p[1]*q]),am=plastic(AMB),g=group(mesh(k.extrude(o,.16,.06,5),metal(0xd5dde8)),mesh(k.extrude(sc(.74),.16,.09,8),plastic(C.blue),0,0,.07),mesh(k.extrude(sc(.86),.22,.02),plastic(C.navy)));
  for(let i=0;i<10;i++){const p=o[Math.round((i+.5)*9.5)];g.add(mesh(k.ball(.055,14),metal(C.gold),p[0]*.945,p[1]*.945,.14))}
  for(const e of [0,P]){const a=group(mesh(new T.TorusGeometry(.5,.075,14,40,P*.68),am),mesh(k.cone(.19,.27,24),am,.5*Math.cos(P*.72),.5*Math.sin(P*.72),0,0,0,P*.72));a.rotation.z=e-.35;a.position.set(0,.06,.26);g.add(a)}
  const b=round(k,.17,.72,plastic(RED),metal(C.gold));b.position.set(0,-.29,.32);g.add(b);g.rotation.y=.12;return k.bake(g)}},
 // A heart that grows back
 Regeneration:{rarity:'rare',build(k){const {C,mesh,group,plastic,matte}=k,gr=plastic(C.green),lm=plastic(LIM),h=group(mesh(puff(k,heart(.74),.34,.5),plastic(RED)));
  h.add(mesh(k.ball(.1,16),plastic(0xffd9d4),-.4,.43,.24,0,0,.7,[1.25,.62,.3]));
  const O=heart(.74,360),hz=(x,y)=>{const a=Math.atan2(y,x);let b=O[0],e=9;for(const p of O){const d=Math.abs(Math.atan2(Math.sin(Math.atan2(p[1],p[0])-a),Math.cos(Math.atan2(p[1],p[0])-a)));if(d<e){e=d;b=p}}return .34*Math.sqrt(Math.max(0,1-(x*x+y*y)/(b[0]**2+b[1]**2)))};
  const lay=(o,d,m,up)=>{const g=new k.THREE.ExtrudeGeometry(new k.THREE.Shape(o.map(p=>new k.THREE.Vector2(...p))),{depth:d,bevelSize:.012,bevelThickness:.012,bevelSegments:2}),q=g.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),c=Math.cos(.6),s=Math.sin(.6),X=.3+x*c-y*s,Y=.12+x*s+y*c;q.setXYZ(i,X,Y,hz(X,Y)+q.getZ(i)+up)}g.computeVertexNormals();return mesh(g,m)};
  const strip=(w,v,x0=0)=>{const o=[];for(let a=0;a<48;a++){const t=a/48*2*P;o.push([x0+w*sg(Math.cos(t),.45),v*sg(Math.sin(t),.45)])}return o};
  for(const e of [-1,0,1])h.add(lay(strip(e?.115:.1,.105,e*.2),.03,plastic(e?C.skin:C.cream),e?.004:.012));
  for(const x of [-.24,-.17,.17,.24])for(const y of [-.045,.045])h.add(lay(strip(.012,.012,x+(y>0?.01:0)).map(p=>[p[0],p[1]+y]),.03,matte(0xc07f52),.012));h.position.y=.52;h.rotation.z=-.08;
  const g=group(h,mesh(k.tube([[0,-.72,0],[.05,-.4,0],[-.02,-.1,0],[0,.06,0]],.062),gr));
  const leaf=(x,y,ry,rz,s,m)=>{const q=[];for(let i=0;i<48;i++){const a=i/48*2*P;q.push([.5+.5*Math.cos(a),.27*Math.sin(a)*(1-.45*Math.cos(a))])}const l=group(mesh(puff(k,q.map(p=>[p[0]-.5,p[1]]),.06),m,.5),mesh(k.cap(.018,.66,8),gr,.46,0,.055,0,0,P/2));l.position.set(x,y,.02);l.rotation.set(0,ry,rz);l.scale.setScalar(s);return l};
  g.add(leaf(.03,-.42,-.25,.55,.68,lm),leaf(-.02,-.34,P+.25,-.5,.6,lm));
  g.add(mesh(k.lathe([[0,-1.28],[.3,-1.28],[.33,-1.25],[.42,-.86],[.42,-.84],[.49,-.84],[.51,-.81],[.52,-.65],[.5,-.62],[.44,-.62],[.42,-.66],[0,-.66]],40),plastic(ORA)),mesh(k.lathe([[.44,-.67],[.25,-.61],[0,-.59]],32),matte(C.darkwood)),mesh(k.torus(.375,.035),plastic(C.cream),0,-1.06,0,P/2));
  for(let i=0;i<7;i++)g.add(mesh(k.ball(.05,10),matte(0x5b3218),.3*Math.cos(i*2.3),-.61,.3*Math.sin(i*2.3)));
  g.add(plus(k,.15,plastic(LIM),.78,-.22,.1),plus(k,.12,plastic(LIM),-.76,-.2,.1));return k.bake(g)}},
 // A brim-full magazine, seeing knockout stars
 FreshMag:{rarity:'rare',build(k){const {C,mesh,group,plastic,metal,THREE:T}=k,R=2.3,cr=plastic(C.cream),or=plastic(ORA),br=metal(C.gold),ti=plastic(RED),g=group();
  const arc=(a,b,r0,r1,n=20)=>{const o=[];for(let i=0;i<=n;i++){const t=a+(b-a)*i/n;o.push([Math.cos(t)*r1-R,Math.sin(t)*r1])}for(let i=n;i>=0;i--){const t=a+(b-a)*i/n;o.push([Math.cos(t)*r0-R,Math.sin(t)*r0])}return o};
  const sh=new T.Shape(arc(-.42,.2,R-.33,R+.33).map(p=>new T.Vector2(...p))),hole=new T.Path(arc(-.3,.11,R-.19,R+.2).map(p=>new T.Vector2(...p)));sh.holes.push(hole);
  g.add(mesh(k.extrude(sh,.3,.035),cr),mesh(k.extrude(arc(-.36,.16,R-.26,R+.26),.1,0),plastic(C.charcoal),0,0,-.08),mesh(k.extrude(arc(-.47,-.4,R-.4,R+.4),.4,.045),or),mesh(k.extrude(arc(.165,.225,R-.36,R+.36),.36,.03),or));
  for(const a of [-.36,-.33])g.add(mesh(k.extrude(arc(a-.006,a+.006,R-.34,R+.34),.35,.012),plastic(C.steel)));
  const put=(a,z,r)=>{const b=round(k,r,.62,ti,br);b.position.set(Math.cos(a)*(R-.29)-R,Math.sin(a)*(R-.29),z);b.rotation.z=a-P/2;g.add(b)};
  for(let i=0;i<5;i++)put(-.262+i*.085,.066,.088);put(.262,0,.115);
  const mag=group(...g.children.slice());mag.scale.set(1.42,.9,1.42);g.add(mag);
  const h=group(mesh(new T.TorusGeometry(.66,.04,10,64),plastic(C.white)));[-.2,1.45,3.4].forEach((a,i)=>{const s=mesh(k.extrude(k.star(.3,.16),.08,.045),plastic(YEL),.66*Math.cos(a),.66*Math.sin(a),0);s.rotation.set(-1.25,0,0);s.rotation.order='XYZ';h.add(s)});
  h.rotation.set(P/2-.32,.16,0);h.position.set(-.12,.98,0);g.add(h);g.rotation.z=-.12;return k.bake(g)}},
 // Speedometer from hell, needle buried in the red
 SpeedDemon:{rarity:'rare',build(k){const {C,mesh,group,plastic,metal,matte,THREE:T}=k,red=plastic(RED),g=group();
  g.add(mesh(k.lathe([[0,-.24],[.6,-.24],[.78,-.16],[.84,0],[.84,.1],[.8,.17],[.74,.19],[.69,.16],[.67,.06],[0,.06]],56).rotateX(P/2),red),mesh(k.cyl(.68,.68,.03,48),matte(C.charcoal),0,0,.075,P/2),mesh(k.torus(.68,.03,56),metal(0xe6ebf2),0,0,.12));
  const seg=(a,b,c)=>{const o=[];for(let i=0;i<=14;i++){const t=a+(b-a)*i/14;o.push([Math.cos(t)*.61,Math.sin(t)*.61])}for(let i=14;i>=0;i--){const t=a+(b-a)*i/14;o.push([Math.cos(t)*.45,Math.sin(t)*.45])}g.add(mesh(k.extrude(o,.035,.01),plastic(c),0,0,.105))};
  const A=t=>P*1.2-t*P*1.4;seg(A(.32),A(0),C.cream);seg(A(.655),A(.345),C.amber);seg(A(1),A(.68),C.red);
  for(let i=0;i<=8;i++){const a=A(i/8);g.add(mesh(k.rbox(i%2?.05:.09,.028,.03,.01),plastic(C.white),Math.cos(a)*.38,Math.sin(a)*.38,.105,0,0,a))}
  const n=mesh(k.extrude([[-.16,-.05],[-.16,.05],[0,.062],[.52,.014],[.52,-.014],[0,-.062]],.03,.015),k.mat(C.orange,{glow:.5,rough:.3}),0,0,.19);n.rotation.z=A(.93);g.add(n,mesh(k.lathe([[.12,0],[.11,.05],[.07,.095],[0,.1]],28).rotateX(P/2),metal(0xe6ebf2),0,0,.18));
  g.add(mesh(k.extrude(flame(k),.05,.03),plastic(ORA),0,-.4,.13,0,0,0,.36),mesh(k.extrude(flame(k),.05,.03),plastic(YEL),0,-.45,.16,0,0,0,.2));
  for(const e of [-1,1])g.add(mesh(taper(k,[[e*.4,.6,-.02],[e*.62,.86,0],[e*.74,1.12,.04],[e*.62,1.4,.1]],t=>.2*(1-t)**.75+.004,30,20),red),mesh(k.torus(.165,.05).rotateX(P/2),plastic(0x8c1512),e*.545,.765,-.01,0,0,-e*.62));
  g.add(mesh(taper(k,[[.45,-.62,-.1],[.8,-.92,-.1],[1.12,-.8,0],[1.1,-.42,.06],[1.2,-.18,.06]],t=>.085-.03*t,40,14),red),mesh(k.extrude([[0,.3],[.2,-.04],[.06,.01],[-.06,.01],[-.2,-.04]],.07,.035),red,1.22,-.14,.06,0,0,-.35));
  return k.bake(g)}},
 // One huge eye in a sniper scope, one huge bullet
 Deadeye:{rarity:'epic',build(k){const {C,mesh,group,plastic,metal,matte,glow,THREE:T}=k,ye=plastic(AMB),ch=plastic(C.charcoal),st=metal(0xdfe6ee),s=group(),L=(p,m,n=48)=>s.add(mesh(k.lathe(p,n).rotateX(P/2),m));
  L([[.3,.3],[.34,.34],[.5,.62],[.52,.66],[.52,1.0]],ye);L([[.24,-.8],[.24,.32]],ye);L([[.36,-1.28],[.36,-.98],[.33,-.9],[.24,-.76]],ye);
  L([[.5,.95],[.56,.96],[.585,1.0],[.585,1.14],[.55,1.18],[.49,1.18],[.46,1.14],[.45,.96]],ch);L([[0,-1.36],[.34,-1.36],[.4,-1.32],[.4,-1.12],[.35,-1.08]],ch);
  L([[.5,.7],[.54,.72],[.54,.78],[.5,.8]],st);
  for(const z of [-.55,.16])s.add(mesh(k.cylZ(.3,.3,.17,36),ch,0,0,z),mesh(k.rbox(.24,.24,.17,.03),ch,0,-.32,z),mesh(k.cyl(.05,.05,.04,6),st,.12,-.36,z,0,0,P/2));s.add(mesh(k.rbox(.3,.1,1.05,.03),ch,0,-.45,-.2));
  const kn=(r)=>{const t=group(mesh(k.cyl(.17,.19,.12,28),ye,0,.28,0),mesh(k.cyl(.15,.15,.18,28),ch,0,.41,0),mesh(k.cyl(.11,.13,.04,28),st,0,.515,0));for(let i=0;i<14;i++)t.add(mesh(k.rbox(.03,.16,.03,.01),ch,.15*Math.cos(i/7*P),.41,.15*Math.sin(i/7*P),0,-i/7*P));t.position.z=-.2;t.rotation.z=r;return t};s.add(kn(0),kn(P/2));
  s.add(mesh(k.ball(.47,40),plastic(C.white),0,0,.98,0,0,0,[1,1,.3]),mesh(k.ball(.33,36),k.mat(C.teal,{glow:.35,rough:.25}),0,0,1.045,0,0,0,[1,1,.32]),mesh(k.ball(.17,28),plastic(C.black),0,0,1.115,0,0,0,[1,1,.3]),mesh(k.ball(.065,16),glow(C.white,.8),.12,.13,1.15,0,0,0,[1,1,.4]));
  for(let i=0;i<4;i++){const a=i*P/2;s.add(mesh(k.rbox(.26,.045,.04,.015),plastic(RED),.335*Math.cos(a),.335*Math.sin(a),1.145,0,0,a))}
  const b=round(k,.21,1.55,plastic(RED),st);b.rotation.x=P/2;b.position.set(-.42,-.72,-.7);s.add(b);s.rotation.set(.06,.88,0);return k.bake(group(s))}},
};
