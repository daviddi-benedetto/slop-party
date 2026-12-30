// Card pictures 07: High Velocity, Wall Runner, Dash Master, Frost Guard, Parry, Lucky Draw. One moulded toy object each.
const PI=Math.PI,RED=0xe02a1e,YEL=0xffbf14; // deeper than the palette: the photo light washes red and yellow out
/** Loft along +X through stations [x, halfWidth, yBottom, yTop, squareness]: smooth moulded shells (shoes). */
function loft(k,st,n=30,m=34){const {THREE}=k,cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t),P=[],I=[],S=i=>st[Math.max(0,Math.min(st.length-1,i))];
 for(let i=0;i<=m;i++){const u=i/m*(st.length-1),j=Math.min(st.length-2,u|0),t=u-j,v=[0,1,2,3,4].map(q=>cr(S(j-1)[q],S(j)[q],S(j+1)[q],S(j+2)[q],t)),cy=(v[2]+v[3])/2,h=(v[3]-v[2])/2;
  for(let a=0;a<n;a++){const A=a/n*2*PI,c=Math.cos(A),s=Math.sin(A),e=2/v[4];P.push(v[0],cy+h*Math.sign(s)*Math.abs(s)**e,v[1]*Math.sign(c)*Math.abs(c)**e)}}
 for(let i=0;i<m;i++)for(let a=0;a<n;a++){const b=(a+1)%n,p=i*n+a,q=i*n+b,r=p+n,s=q+n;I.push(p,r,q,q,r,s)}
 for(const [i,f] of [[0,0],[m,1]]){const c=P.length/3;let y=0;for(let a=0;a<n;a++)y+=P[(i*n+a)*3+1]/n;P.push(P[i*n*3],y,0);for(let a=0;a<n;a++){const b=(a+1)%n;f?I.push(c,i*n+b,i*n+a):I.push(c,i*n+a,i*n+b)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g}
/** Fat curved arrow in the XY plane, counter-clockwise from a0 to a1, moulded with a bevel. */
function arcArrow(k,R,w,a0,a1,d=.07){const s=[],N=22,p=(r,a)=>[Math.cos(a)*r,Math.sin(a)*r];for(let i=0;i<=N;i++)s.push(p(R+w/2,a0+(a1-a0)*i/N));s.push(p(R+w*1.15,a1),p(R,a1+w*1.75/R),p(R-w*1.15,a1));for(let i=N;i>=0;i--)s.push(p(R-w/2,a0+(a1-a0)*i/N));return k.extrude(s,d,.022,3)}
/** Tapered speed streak along X: fat at x=0, thinner and blunt at -len. */
const streak=(k,len,r)=>k.lathe([[0,-len],[r*.3,-len+r*.06],[r*.52,-len+r*.25],[r*.62,-len+r*.6],[r*.85,-len*.5],[r,-r],[r*.94,-r*.4],[r*.7,-r*.05],[r*.36,r*.14],[0,r*.2]],18).rotateZ(-PI/2);
/** The toy bullet, pointing +X, about 1.15 long. */
function slug(k,nose){const br=k.mat(0xffbe3d,{rough:.26,metal:.45,clear:.5}),dk=k.mat(0xb9701f,{rough:.4,metal:.4}),g=k.group(
 k.mesh(k.lathe([[0,-.56],[.2,-.56],[.25,-.53],[.27,-.48],[.27,-.2],[.26,-.185],[.235,-.18]],40).rotateZ(-PI/2),br),
 k.mesh(k.lathe([[.236,-.19],[.236,-.1]],40).rotateZ(-PI/2),dk),
 k.mesh(k.lathe([[.235,-.11],[.26,-.105],[.27,-.09],[.27,.03],[.26,.05],[.22,.055]],40).rotateZ(-PI/2),br),
 k.mesh(k.lathe([[.225,.04],[.243,.06],[.245,.12],[.236,.22],[.208,.34],[.158,.46],[.095,.55],[.04,.588],[0,.597]],40).rotateZ(-PI/2),nose),
 k.mesh(k.torus(.247,.02,40),k.plastic(k.C.cream),.1,0,0,0,PI/2));return g}
const plus=(k,s,d=.09)=>{const a=s*.34,b=s;return k.extrude([[-a,-b],[a,-b],[a,-a],[b,-a],[b,a],[a,a],[a,b],[-a,b],[-a,a],[-b,a],[-b,-a],[-a,-a]],d,.03,4)};
function heart(k,s){const h=new k.THREE.Shape();h.moveTo(0,0);h.bezierCurveTo(-.25*s,.3*s,-.62*s,.5*s,-.5*s,.84*s);h.bezierCurveTo(-.4*s,1.1*s,-.08*s,1.06*s,0,.82*s);h.bezierCurveTo(.08*s,1.06*s,.4*s,1.1*s,.5*s,.84*s);h.bezierCurveTo(.62*s,.5*s,.25*s,.3*s,0,0);return h}
const rrect=(k,w,h,r)=>{const s=new k.THREE.Shape(),x=w/2,y=h/2;s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);return s};
/** A chunky sneaker: toe +X, sole at y=0, about 1.25 long. */
function sneaker(k,main,accent){const {C}=k,m=k.plastic(main),w=k.plastic(C.white),ac=k.plastic(accent),dk=k.matte(C.charcoal),g=k.group(
 k.mesh(loft(k,[[-.6,.1,.05,.15,2.6],[-.56,.19,.01,.2,3.4],[-.35,.235,0,.2,4],[0,.215,0,.18,4],[.32,.255,0,.18,4],[.54,.22,.02,.2,3.4],[.66,.11,.07,.18,2.6]]),w),
 k.mesh(loft(k,[[-.585,.09,.2,.42,2.4],[-.54,.17,.15,.56,2.6],[-.36,.2,.14,.55,2.6],[-.12,.195,.14,.52,2.5],[.08,.2,.13,.44,2.4],[.3,.225,.12,.34,2.3],[.5,.18,.12,.27,2.2],[.6,.07,.13,.2,2]]),m),
 k.mesh(loft(k,[[.33,.236,.12,.335,2.4],[.42,.23,.12,.315,2.3],[.54,.18,.12,.275,2.2],[.63,.08,.13,.21,2]],30,16),w),
 k.mesh(k.torus(.15,.052,36),ac,-.33,.555,0,PI/2,.08,0,[1.35,1,1]),k.mesh(k.ball(.15),dk,-.33,.545,0,0,0,.08,[1.3,.22,1]),
 k.mesh(k.rbox(.07,.34,.22,.035),ac,-.075,.6,0,0,0,.5),k.mesh(k.rbox(.06,.24,.12,.03),ac,-.6,.42,0,0,0,-.1));
 for(let i=0;i<4;i++){const x=-.02+i*.09,y=.475-i*.045;g.add(k.mesh(k.tube([[x,y-.1,.19],[x+.01,y,.12],[x+.015,y+.035,0],[x+.01,y,-.12],[x,y-.1,-.19]],.026,18),w))}
 for(const s of [-1,1])g.add(k.mesh(k.extrude([[-.42,.24],[-.28,.24],[-.12,.36],[.06,.24],[.2,.24],[-.1,.47],[-.16,.47]],.03,.012),ac,0,0,s*.2));
 for(let i=0;i<6;i++)g.add(k.mesh(k.rbox(.09,.05,.4,.018,2),dk,-.42+i*.17,.005,0));
 g.add(k.mesh(k.tube([[-.58,.1,.13],[-.35,.1,.238],[0,.1,.218],[.32,.1,.258],[.54,.11,.222],[.65,.12,.1]],.014,30),ac));return g}

export default {
 // a fat toy bullet punching through the air: two shock rings and fat streaks
 HighVelocity:{rarity:'common',build(k){const {C}=k,cr=k.plastic(C.cream),wh=k.plastic(C.white),b=slug(k,k.plastic(RED)),g=k.group(b);b.scale.set(1.12,1.3,1.3);
  const ring=(x,R,r)=>k.mesh(k.torus(R,r,56),cr,x,0,0,0,PI/2);g.add(ring(.44,.4,.045),ring(.12,.53,.038));
  for(const [x,y,z,l,r] of [[-.74,.25,.02,.5,.085],[-.72,0,.14,.85,.115],[-.74,-.25,.02,.6,.085]])g.add(k.mesh(streak(k,l,r),wh,x,y,z));
  g.rotation.set(0,-.1,.62,'ZYX');return k.bake(k.group(g))}},
 // a sneaker planted on a chunk of brick wall, running up and along it
 WallRunner:{rarity:'rare',build(k){const {C}=k,g=k.group(),br=[0xe2704a,0xd25f3d,0xee8258].map(c=>k.mat(c,{rough:.7})),wall=k.group();let n=0;
  for(let r=0;r<6;r++)for(let i=0;i<3;i++){const half=r%2,w=half&&i==2?.2:.42,x=-.44+i*.44-(half?.22:0)+(half&&i==2?-.11:0);if(r==5&&i==0||r==0&&i==2)continue;wall.add(k.mesh(k.rbox(w,.25,.26,.045),br[(n++*7+r)%3],x,-.7+r*.28,(n%3-1)*.012))}
  wall.add(k.mesh(k.rbox(1.12,1.6,.17,.03),k.matte(0xf3dfba),-.06,0,0));
  const s=sneaker(k,YEL,0x0f9484),p=k.group(s);s.rotation.set(PI/2,0,0);p.position.set(.0,.02,.15);p.rotation.z=1.85;p.scale.setScalar(1.24);wall.add(p);
  for(const [a,b,l] of [[.1,.12,.4],[.1,.33,.58],[.1,.54,.36]])s.add(k.mesh(streak(k,l,.055),k.plastic(C.white),-.74,b,a));
  wall.rotation.y=1.5;g.add(wall);return k.bake(g)}},
 // a dash battery: chevrons for charge, two arrows racing round it
 DashMaster:{rarity:'rare',build(k){const {C}=k,or=k.plastic(C.orange),cr=k.plastic(C.cream),dk=k.plastic(C.charcoal),br=k.mat(C.gold,{rough:.28,metal:.5}),b=k.group(
  k.mesh(k.lathe([[0,-.6],[.3,-.6],[.36,-.57],[.38,-.52],[.38,-.4],[.36,-.385]],44),cr),k.mesh(k.lathe([[.35,-.4],[.36,-.38],[.36,.38],[.35,.4]],44),or),
  k.mesh(k.lathe([[.36,.385],[.38,.4],[.38,.52],[.36,.57],[.3,.6],[0,.6]],44),cr),k.mesh(k.lathe([[.17,.6],[.17,.68],[.15,.71],[0,.715]],32),br),
  k.mesh(k.torus(.38,.018,44),br,0,-.4,0,PI/2),k.mesh(k.torus(.38,.018,44),br,0,.4,0,PI/2));
  b.add(k.mesh(k.extrude(rrect(k,.46,.66,.1),.12,.025,3),dk,0,0,.3));const Y=k.mat(C.yellow,{glow:.9,rough:.35});
  for(let i=0;i<3;i++)b.add(k.mesh(k.extrude([[-.15,-.06],[0,.05],[.15,-.06],[.15,.03],[0,.14],[-.15,.03]],.05,.014),Y,0,-.2+i*.18,.39));
  b.rotation.z=-.22;const g=k.group(b),wh=k.plastic(C.white);for(const o of [0,PI])g.add(k.mesh(arcArrow(k,.8,.17,-1.12+o,.42+o,.12),wh,0,0,0));
  return k.bake(g)}},
 // a knight's toy shield turned to ice: snowflake, icicles, crystals bursting out
 FrostGuard:{rarity:'rare',build(k){const {C,THREE}=k,sh=s=>{const p=new THREE.Shape();p.moveTo(0,.68*s);p.quadraticCurveTo(-.3*s,.66*s,-.58*s,.56*s);p.bezierCurveTo(-.62*s,.05*s,-.5*s,-.42*s,0,-.78*s);p.bezierCurveTo(.5*s,-.42*s,.62*s,.05*s,.58*s,.56*s);p.quadraticCurveTo(.3*s,.66*s,0,.68*s);return p};
  const ice=k.mat(0x9fe3ff,{rough:.1,clear:1,flat:true,glow:.22,emissive:0x3fb4ff}),snow=k.mat(C.white,{rough:.6}),gold=k.mat(C.gold,{rough:.28,metal:.45,clear:.5}),g=k.group(
   k.mesh(k.extrude(sh(1.02),.12,.06,5),gold),k.mesh(k.extrude(sh(.84),.16,.03,4),k.plastic(RED),0,-.01,.05));
  for(let i=0;i<6;i++){const a=i*PI/3+PI/2,f=k.group(k.mesh(k.cap(.035,.3),snow,0,.18,0),k.mesh(k.cap(.028,.09),snow,.05,.26,0,0,0,-.85),k.mesh(k.cap(.028,.09),snow,-.05,.26,0,0,0,.85));f.rotation.z=a-PI/2;f.position.set(0,.04,.19);g.add(f)}
  for(const [x,y] of [[-.5,.5],[.5,.5],[-.47,0],[.47,0],[0,-.66]])g.add(k.mesh(k.ball(.04,14),gold,x*1.02,y*1.02,.12));
  for(const [x,y,l,r] of [[-.42,-.36,.3,.07],[-.27,-.52,.42,.085],[-.1,-.7,.3,.07],[.12,-.7,.36,.075],[.28,-.52,.28,.075],[.43,-.34,.38,.08]])g.add(k.mesh(k.cone(r*1.35,l,7),ice,x,y-l/2+.08,.06,PI));
  for(const [x,y,l,r,a] of [[.66,-.02,.62,.13,-.95],[.62,-.3,.42,.1,-1.45],[.62,.28,.36,.09,-.6],[-.66,.02,.56,.12,1],[-.6,-.26,.4,.1,1.5],[-.62,.3,.34,.085,.6]]){const c=k.group(k.mesh(k.cyl(r,r*.8,l*.6,6),ice),k.mesh(k.cone(r,l*.4,6),ice,0,l*.5,0));c.position.set(x,y,-.04);c.rotation.set(.15,0,a);g.add(c)}
  const sn=new THREE.Shape();sn.moveTo(-.64,.5);sn.bezierCurveTo(-.72,.68,-.5,.74,-.4,.72);sn.bezierCurveTo(-.3,.86,-.1,.86,0,.8);sn.bezierCurveTo(.14,.88,.3,.84,.38,.72);sn.bezierCurveTo(.54,.74,.72,.66,.64,.5);
  sn.bezierCurveTo(.63,.3,.5,.32,.49,.44);sn.bezierCurveTo(.45,.52,.38,.5,.36,.46);sn.bezierCurveTo(.33,.34,.21,.34,.2,.48);sn.bezierCurveTo(.14,.58,.04,.58,-.02,.52);sn.bezierCurveTo(-.08,.46,-.15,.46,-.18,.5);sn.bezierCurveTo(-.24,.56,-.28,.5,-.3,.4);sn.bezierCurveTo(-.33,.24,-.46,.26,-.47,.4);sn.bezierCurveTo(-.5,.46,-.62,.34,-.64,.5);
  g.add(k.mesh(k.extrude(sn,.17,.07,7),snow,0,.2,.05,0,0,0,[.97,.68,1]));
  return k.bake(g)}},
 // a wooden bat cracks a bullet back the way it came
 Parry:{rarity:'rare',build(k){const {C}=k,wd=k.mat(0xe0a05a,{rough:.45,clear:.4}),dw=k.mat(0xb06f34,{rough:.5}),rd=k.plastic(RED),bat=k.group(
  k.mesh(k.lathe([[0,-.95],[.09,-.95],[.125,-.92],[.125,-.88],[.08,-.84],[.06,-.8],[.062,-.4],[.085,-.1],[.14,.2],[.178,.45],[.185,.7],[.175,.84],[.13,.92],[.06,.95],[0,.955]],40),wd));
  for(let i=0;i<10;i++)bat.add(k.mesh(k.torus(.062,.024,24),rd,0,-.78+i*.042,0,PI/2+.2));
  for(const y of [.36,.42,.76])bat.add(k.mesh(k.torus(y<.4?.163:y<.5?.172:.18,.011,40),dw,0,y,0,PI/2));
  bat.scale.set(1.18,1,1.18);bat.rotation.z=.38;bat.position.set(-.2,-.05,0);const s=slug(k,rd);s.scale.setScalar(.7);s.position.set(.66,.5,.12);s.rotation.set(0,-.3,.35,'ZYX');
  const g=k.group(bat,s,k.mesh(k.extrude(k.star(.36,.19,9),.08,.025),k.plastic(YEL),-.12,.36,.16,0,.1,.2),k.mesh(k.extrude(k.star(.2,.11,9),.06,.02),k.plastic(C.white),-.12,.36,.25,0,.1,.4));
  for(let i=0;i<4;i++)g.add(k.mesh(k.cap(.042,.09),k.plastic(C.white),.2+i*.2,.1-i*.15,.12,0,0,.95));
  return k.bake(g)}},
 // a fanned hand with one extra golden clover card popping out
 LuckyDraw:{rarity:'epic',build(k){const {C}=k,cr=k.plastic(C.cream),g=k.group(),card=(edge,face,pic)=>k.group(k.mesh(k.extrude(rrect(k,.64,.92,.09),.03,.014),edge),k.mesh(k.extrude(rrect(k,.52,.8,.06),.03,.008),face,0,0,.02),pic);
  const em=[[RED,k.mesh(k.extrude(k.star(.19,.1,5),.04,.015),cr,0,0,.05)],[C.blue,k.mesh(k.extrude([[0,.24],[.16,0],[0,-.24],[-.16,0]],.04,.015),cr,0,0,.05)],[C.teal,k.mesh(k.extrude(heart(k,.32),.04,.015),cr,0,-.17,.05)]];
  em.forEach(([c,p],i)=>{const a=1.02-i*.47,q=card(cr,k.plastic(c),p);q.position.set(-Math.sin(a)*.9+.12,Math.cos(a)*.9-.78,i*.07-.1);q.rotation.z=a;g.add(q)});
  const gr=k.plastic(0x35b34a),lt=k.plastic(0x7fdc5a),cl=k.group();for(let i=0;i<4;i++){const l=k.group(k.mesh(k.extrude(heart(k,.25),.05,.025,4),gr),k.mesh(k.cap(.011,.11,8),lt,0,.12,.052));l.rotation.z=i*PI/2+PI/4;cl.add(l)}
  cl.add(k.mesh(k.tube([[0,0,0],[.04,-.16,.01],[.13,-.3,.01]],.024,16),gr),k.mesh(k.ball(.035,14),lt,0,0,.045));cl.position.set(0,.03,.075);
  const G=card(k.mat(YEL,{rough:.25,metal:.3,clear:.6}),cr,cl);G.scale.setScalar(1.34);G.position.set(.56,.22,.24);G.rotation.z=-.3;g.add(G,k.mesh(plus(k,.17),k.plastic(C.white),1.14,.9,.3,0,0,-.1));
  return k.bake(g)}},
};
