// Card pictures: Hollow Points, Long Guard, Triple Jump, Last Round, Ground Slam, Overdrive, Bull Rush. One toy object each.
const {PI,sin,cos,abs,sign}=Math,T=PI*2;
/** Smooth keyframes: rows of numbers -> k times as many rows, on a Catmull-Rom curve. */
const smooth=(a,k=5)=>{const o=[],n=a.length;for(let i=0;i<n-1;i++)for(let j=0;j<k;j++){const t=j/k,[p,q,r,s]=[a[Math.max(0,i-1)],a[i],a[i+1],a[Math.min(n-1,i+2)]];
 o.push(q.map((_,c)=>.5*(2*q[c]+(r[c]-p[c])*t+(2*p[c]-5*q[c]+4*r[c]-s[c])*t*t+(3*q[c]-p[c]-3*r[c]+s[c])*t*t*t)))}o.push(a[n-1]);return o};
/** Skin a list of closed rings of [x,y,z] points into one smooth solid with capped ends. */
function loft(k,rings){const n=rings[0].length,P=[],I=[];for(const r of rings)for(const p of r)P.push(...p);
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n;I.push(a,b,a+n,b,b+n,a+n)}
 [0,rings.length-1].forEach((e,q)=>{const c=[0,0,0];rings[e].forEach(p=>p.forEach((v,i)=>c[i]+=v/n));const m=P.length/3;P.push(...c);for(let j=0;j<n;j++){const a=e*n+j,b=e*n+(j+1)%n;q?I.push(a,b,m):I.push(b,a,m)}});
 let v=0;for(let i=0;i<I.length;i+=3){const [a,b,c]=[I[i]*3,I[i+1]*3,I[i+2]*3];v+=P[a]*(P[b+1]*P[c+2]-P[b+2]*P[c+1])-P[a+1]*(P[b]*P[c+2]-P[b+2]*P[c])+P[a+2]*(P[b]*P[c+1]-P[b+1]*P[c])}
 if(v<0)for(let i=0;i<I.length;i+=3)[I[i],I[i+1]]=[I[i+1],I[i]];
 const g=new k.THREE.BufferGeometry();g.setAttribute('position',new k.THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g}
const sup=(a,e)=>[sign(cos(a))*abs(cos(a))**(2/e),sign(sin(a))*abs(sin(a))**(2/e)];              // a point on a rounded square (e 2 = circle)
/** Solid along Z from keys [z, x, y, rx, ry]; along Y from keys [y, x, z, rx, rz]. */
const alongZ=(k,keys,e=2.3,n=36)=>loft(k,smooth(keys).map(([z,x,y,a,b])=>Array.from({length:n},(_,i)=>{const [c,s]=sup(i/n*T,e);return[x+c*a,y+s*b,z]})));
const alongY=(k,keys,e=2.3,n=36)=>loft(k,smooth(keys).map(([y,x,z,a,b])=>Array.from({length:n},(_,i)=>{const [c,s]=sup(i/n*T,e);return[x+c*a,y,z+s*b]})));
/** Tapered bent tube from keys [x,y,z,r]: horns, flames, streaks. */
function horn(k,keys,n=18){const V=k.THREE.Vector3,p=smooth(keys,6),u=new V(.13,.31,.94).normalize();return loft(k,p.map((q,i)=>{const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],t=new V(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize(),x=new V().crossVectors(t,u).normalize(),y=new V().crossVectors(t,x);
 return Array.from({length:n},(_,j)=>{const c=cos(j/n*T)*q[3],s=sin(j/n*T)*q[3];return[q[0]+x.x*c+y.x*s,q[1]+x.y*c+y.y*s,q[2]+x.z*c+y.z*s]})}))}
const helix=(k,r,h,turns,w,n=130)=>k.tube(Array.from({length:Math.ceil(turns*12)+1},(_,i,a=i/Math.ceil(turns*12))=>[cos(a*turns*T)*r,a*h,sin(a*turns*T)*r]),w,n);
const brass=k=>k.mat(0xffbd45,{rough:.26,metal:.5}),copper=k=>k.mat(0xe06a2c,{rough:.26,metal:.45}),steel=k=>k.mat(0xd3dbe6,{rough:.27,metal:.45}),iron=k=>k.mat(0x59637a,{rough:.38,metal:.3});
const yel=k=>k.mat(0xffb70a,{rough:.42}),red=k=>k.mat(0xe5281e,{rough:.32,clear:.6});
const plus=(k,s=.2,w=.075)=>k.extrude([[-w,-s],[w,-s],[w,-w],[s,-w],[s,w],[w,w],[w,s],[-w,s],[-w,w],[-s,w],[-s,-w],[-w,-w]],.09,.035);
const arrow=(k,w,h,d=.2)=>k.extrude([[-w*.42,-h],[w*.42,-h],[w*.42,0],[w,0],[0,h],[-w,0],[-w*.42,0]],d,.06,4);
/** A cartridge along Y: case with rim and groove, base at y=0. Returns the case only. */
const shell=(k,r,h)=>k.lathe([[0,0],[r*.9,0],[r,r*.07],[r,r*.24],[r*.93,r*.3],[r*.8,r*.34],[r*.8,r*.5],[r*.93,r*.56],[r,r*.64],[r,h-r*.12],[r*.96,h],[r*.6,h]],40);

export default {
// A fat hollow-nosed round: six copper segments round a hot core that glows through the slits and the open mouth.
HollowPoints:{rarity:'common',build(k){const {mesh,C}=k,g=k.group(),cu=copper(k),br=brass(k);
 g.add(mesh(shell(k,.46,1.12),br,0,-1.05),mesh(k.torus(.462,.035),red(k),0,-.12,0,PI/2),mesh(k.torus(.462,.035),red(k),0,-.24,0,PI/2));
 g.add(mesh(k.lathe([[.3,0],[.42,.0],[.445,.05],[.455,.2],[.468,.36],[.472,.5],[.468,.62],[.455,.69],[.43,.72],[.36,.72]],40),cu,0,.05));
 const prof=smooth([[.385,.5,.07,.485],[.385,.68,.07,.485],[.365,.84,.07,.48],[.355,.98,.07,.47],[.375,1.09,.066,.45],[.4,1.13,.03,.43]],6);
 for(let i=0;i<6;i++){const rings=prof.map((p,j)=>{const a=prof[Math.max(0,j-1)],b=prof[Math.min(prof.length-1,j+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nr=(b[1]-a[1])/l,ny=-(b[0]-a[0])/l;
   return Array.from({length:22},(_,q)=>{const [c,s]=sup(q/22*T,5),t=c*p[3]+i/6*T,r=p[0]+s*p[2]*nr;return[cos(t)*r,p[1]+s*p[2]*ny,sin(t)*r]})});g.add(mesh(loft(k,rings),cu))}
 g.add(mesh(k.lathe([[.36,.1],[.365,.5],[.33,.8],[.29,.98],[.25,.98],[.2,.8],[.1,.68],[0,.66]],32),k.mat(0xff2a0c,{rough:.4,glow:.9})),mesh(k.ball(.15),k.glow(0xffb01e,1.3),0,.72));
 g.rotation.set(.62,0,-.62);const w=k.group(g);for(const [x,y,s] of [[-.55,.78,1.35],[-.9,.42,.8]])w.add(mesh(plus(k),yel(k),x,y,.2,0,.15,.08,s));return k.bake(w)}},

// A knight's shield with a stopwatch for a boss: the guard that stays up longer.
LongGuard:{rarity:'common',build(k){const {mesh,C}=k,g=k.group(),st=steel(k),br=brass(k);
 const half=smooth([[0,1.0],[.42,.95],[.8,.93],[.86,.86],[.85,.3],[.7,-.3],[.42,-.78],[.0,-1.12]],7),out=[...half,...half.slice(1,-1).reverse().map(p=>[-p[0],p[1]])];
 const dome=(a,b,z,h)=>loft(k,Array.from({length:12},(_,i)=>a+(b-a)*i/11).map(s=>out.map(p=>[p[0]*s,p[1]*s-.02*(1-s),z+h*(1-s*s)])));
 const rim=new k.THREE.TubeGeometry(new k.THREE.CatmullRomCurve3(out.map(p=>new k.THREE.Vector3(p[0],p[1],0)),true),160,.085,12,true);
 g.add(mesh(rim,st),mesh(dome(1,.02,-.04,.24),k.plastic(C.blue)),mesh(dome(.99,.02,-.1,.02),k.plastic(C.navy)));
 g.add(mesh(new k.THREE.TubeGeometry(new k.THREE.CatmullRomCurve3(out.map(p=>new k.THREE.Vector3(p[0]*.83,p[1]*.83,.04)),true),160,.032,8,true),k.plastic(C.cream)));
 for(const [x,y] of [[-.66,.79],[.66,.79],[-.73,.12],[.73,.12],[0,-.93]])g.add(mesh(k.ball(.055,14),br,x,y,.07));
 const w=k.group();w.position.set(0,.1,.2);
 w.add(mesh(k.lathe([[0,0],[.52,0],[.57,.05],[.57,.2],[.53,.26],[.47,.26],[.455,.21],[0,.21]],48),red(k),0,0,0,PI/2),mesh(k.torus(.5,.045,48),br,0,0,.26),mesh(k.cyl(.46,.46,.02,48),k.plastic(C.cream),0,0,.215,PI/2));
 const s=new k.THREE.Shape();s.moveTo(0,0);s.absarc(0,0,.34,PI/2,PI/2-T*.62,true);s.closePath();w.add(mesh(k.cyl(.355,.355,.02,48),k.mat(0xffc21a,{rough:.45}),0,0,.224,PI/2),mesh(k.extrude(s,.016,.008,2),k.mat(0xff5012,{rough:.4}),0,0,.245));
 for(let i=0;i<12;i++){const a=i/12*T;w.add(mesh(k.rbox(i%3?.022:.036,i%3?.05:.09,.02,.008),k.plastic(C.charcoal),sin(a)*.405,cos(a)*.405,.235,0,0,-a))}
 const a=-T*.62;w.add(mesh(k.rbox(.055,.4,.035,.016),k.plastic(C.charcoal),-sin(a)*.14,cos(a)*.14,.285,0,0,a),mesh(k.ball(.07),k.plastic(C.charcoal),0,0,.28));
 w.add(mesh(k.cyl(.075,.075,.18),br,0,.64,.12),mesh(k.lathe([[0,0],[.13,0],[.15,.03],[.15,.12],[.12,.16],[0,.17]],24),red(k),0,.71,.12));
 for(const q of [-1,1])w.add(mesh(k.cap(.05,.1),br,q*.44,.44,.12,0,0,-q*PI/4));
 g.add(w);g.rotation.set(-.05,-.2,-.06);return k.bake(g)}},

// A three-stage pop-up spring: two steel hops and one extra, golden one.
DoubleJump:{rarity:'rare',build(k){const {mesh,C}=k,g=k.group();let y=-1.2,x=-.2;
 const pad=(r,h,c)=>k.group(mesh(k.lathe([[0,0],[r*.9,0],[r,.04],[r,h-.04],[r*.94,h],[0,h]],44),k.plastic(c)),mesh(k.lathe([[0,h-.01],[r*.76,h-.01],[r*.76,h+.02],[r*.7,h+.035],[0,h+.035]],44),k.plastic(C.cream)));
 [[.62,.2,0xe5281e,.44,.46,1.75],[.5,.18,0xe5281e,.35,.42,1.75],[.4,.16,0xe5281e,.27,.4,1.75]].forEach(([r,h,c,cr,ch,n],i)=>{const s=k.group(pad(r,h,c),mesh(helix(k,cr,ch,n,.07-.005*i),i===2?k.mat(0xffb70a,{rough:.3,glow:.3}):steel(k),0,h+.05));s.position.set(x,y,0);s.rotation.z=-.05-.07*i;s.scale.set(1.24,1,1.24);g.add(s);y+=h+ch+.07;x+=.045+.035*i});
 const top=k.group(pad(.33,.14,0xe5281e),mesh(arrow(k,.56,.38,.26),yel(k),0,.52,0));top.position.set(x,y,0);top.rotation.z=-.24;g.add(top);
 for(const [a,b,s] of [[-.88,-1.1,.17],[-.7,-1.03,.21],[-1.05,-1.16,.1],[.4,-1.06,.2],[.6,-1.12,.15],[.75,-1.17,.09]])g.add(mesh(k.ball(s,18),k.matte(C.white),a,b,.24));return k.bake(g)}},

// An empty magazine with its spring showing, and one last golden round on top.
LastRound:{rarity:'rare',build(k){const {mesh,C}=k,g=k.group(),S=k.THREE.Shape,V=k.THREE.Vector2;
 const bend=(x,y)=>[x+.16*((y-.3)*(y-.3))-.05,y],box=(w,a,b,r)=>{const p=[];for(const [cx,cy,q] of [[w-r,b-r,0],[-w+r,b-r,1],[-w+r,a+r,2],[w-r,a+r,3]])for(let i=0;i<=5;i++){const t=(q+i/5)*PI/2;p.push([cx+cos(t)*r,cy+sin(t)*r])}
  const o=[];p.forEach((A,i)=>{const B=p[(i+1)%p.length];for(let j=0;j<4;j++)o.push(new V(...bend(A[0]+(B[0]-A[0])*j/4,A[1]+(B[1]-A[1])*j/4)))});return o};
 const body=new S(box(.55,-1.1,.36,.1));body.holes.push(new S(box(.33,-.82,.2,.1)));
 g.add(mesh(k.extrude(body,.42,.05,4),red(k)),mesh(k.extrude(new S(box(.42,-.95,.3,.1)),.06,0),k.matte(0x3a1420),0,0,-.16));
 const lip=new S(box(.39,-.88,.26,.12));lip.holes.push(new S(box(.33,-.82,.2,.1)));g.add(mesh(k.extrude(lip,.04,.018),k.plastic(C.cream),0,0,.26));
 g.add(mesh(k.rbox(1.34,.2,.62,.07),k.plastic(C.charcoal),.27,-1.17,0,0,0,-.42*0+.0));
 const sp=k.group(mesh(helix(k,.19,.98,5.2,.042,170),steel(k)));sp.position.set(.03,-.86,.02);sp.scale.x=1.25;sp.rotation.z=.12;g.add(sp);
 g.add(mesh(k.rbox(.7,.14,.4,.05),yel(k),-.03,.22,.0),mesh(k.rbox(.12,.3,.56,.05),red(k),-.56,.42,0),mesh(k.rbox(.12,.18,.56,.05),red(k),.5,.36,0));
 const r=k.group(mesh(shell(k,.27,1.0),brass(k)),mesh(k.lathe([[.2,.96],[.262,.97],[.262,1.14],[.225,1.34],[.15,1.52],[.07,1.61],[0,1.63]],40),k.mat(0xff5208,{rough:.3,clear:.6,glow:.3})),mesh(k.torus(.272,.03),red(k),0,.82,0,PI/2));
 r.rotation.z=-PI/2+.1;r.position.set(-.78,.56,.02);g.add(r);
 g.add(mesh(k.extrude(k.star(.24,.1,4),.07,.03),k.mat(0xffb70a,{rough:.4,glow:.25}),.72,1.16,.1,0,0,.2),mesh(k.extrude(k.star(.14,.06,4),.05,.02),k.mat(0xffb70a,{rough:.4,glow:.25}),1.06,1.0,.1));
 g.rotation.set(0,-.12,.08);return k.bake(g)}},

// A steel-capped stomping boot at the moment it cracks the floor.
GroundSlam:{rarity:'rare',build(k){const {mesh,C}=k,g=k.group(),b=k.group(),or=k.mat(C.orange,{rough:.5,clear:.35}),dk=k.plastic(C.charcoal);
 const f=[[-.6,0,.2,.1,.1],[-.57,0,.22,.24,.2],[-.45,0,.27,.31,.29],[-.15,0,.29,.31,.31],[.2,0,.23,.33,.25],[.5,0,.17,.35,.2],[.74,0,.13,.29,.15],[.84,0,.1,.17,.09],[.86,0,.1,.05,.03]];
 b.add(mesh(alongZ(k,f,2.5),or),mesh(alongY(k,[[.2,0,-.2,.3,.38],[.5,0,-.22,.29,.34],[.8,0,-.25,.29,.32],[1.08,0,-.27,.32,.35],[1.1,0,-.27,.2,.2]],2.4),or));
 b.add(mesh(alongZ(k,f.filter(r=>r[0]>.4).map(([z,x,y,a,c])=>[z+.02,x,y+.005,a+.025,c+.025]),2.5),steel(k)));
 b.add(mesh(k.torus(.3,.1,40),k.matte(C.cream),0,1.1,-.27,PI/2,0,0,[1.04,1.14,1]),mesh(k.cyl(.27,.27,.02,30),k.matte(0x3b2320),0,1.13,-.27));
 const sole=(e,h,y,m)=>mesh(k.extrude(new k.THREE.Shape(smooth([[0,.9+e],[.26+e,.76],[.37+e,.46],[.31+e,.05],[.33+e,-.36],[.22+e,-.6-e],[0,-.66-e],[-.22-e,-.6-e],[-.33-e,-.36],[-.31-e,.05],[-.37-e,.46],[-.26-e,.76],[0,.9+e]],5).slice(0,-1).map(p=>new k.THREE.Vector2(p[0],-p[1]))),h,.03),m,0,y,0,-PI/2);
 b.add(sole(.02,.07,-.0,k.plastic(C.cream)),sole(.045,.12,-.13,dk));
 for(let i=0;i<7;i++)for(const s of [-1,1])b.add(mesh(k.rbox(.16,.14,.12,.03),dk,s*.32,-.2,-.5+i*.18));
 b.add(mesh(k.rbox(.24,.6,.1,.05),red(k),0,.74,.1,-.1),mesh(k.rbox(.08,.34,.05,.02),red(k),0,.82,-.63));
 for(let i=0;i<4;i++){const y=.5+i*.16,z=.17-i*.03;b.add(mesh(k.cap(.034,.26,10),k.matte(C.cream),0,y,z,0,0,PI/2+(i%2?.22:-.22)));for(const s of [-1,1])b.add(mesh(k.torus(.036,.017,14),brass(k),s*.17,y,z-.02,0,s*.5))}
 b.rotation.set(0,.95,0);b.scale.setScalar(1.16);b.position.set(-.12,-.36,-.06);for(const [x,z,l] of [[-.55,.1,.5],[.42,-.2,.62],[.62,.1,.38]])g.add(mesh(k.cap(.055,l,12),k.matte(C.white),x,.55+l*.3,z));g.add(b);
 const N=9;for(let i=0;i<N;i++){const a0=i/N*T+.1,a1=(i+1)/N*T+.02,R=.88+.1*((i*7)%3-1),q=.3,pts=[[cos(a0)*q,sin(a0)*q],[cos(a0)*R,sin(a0)*R],[cos((a0+a1)/2)*(R+.08),sin((a0+a1)/2)*(R+.08)],[cos(a1)*R,sin(a1)*R],[cos(a1)*q,sin(a1)*q]],m=(a0+a1)/2,cx=cos(m)*.66,cy=sin(m)*.66;
  const p=mesh(k.extrude(pts.map(v=>[v[0]-cx,v[1]-cy]),.15,.03),k.matte(i%2?0xf0d9ae:0xe2c48f));p.rotation.x=-PI/2;const h=k.group(p);h.rotation.set(0,m,0);const t=k.group(h);p.rotation.z=-m;const along=abs(cos(m)*.81-sin(m)*.58),near=Math.max(0,-sin(m));h.rotation.z=(.4+.15*((i*5)%3))*(along>.72?.2:1)*(1-.55*near);h.position.set(cx,-.8+.04*((i*4)%3),-cy);g.add(t)}
 g.add(mesh(k.cyl(.8,.66,.14,40),k.matte(0x5b3a2c),0,-.98,0),mesh(k.torus(1.06,.075,60),k.mat(0xffb70a,{rough:.4,glow:.35}),0,-.86,0,PI/2));
 for(const [x,y,z,s] of [[.95,-.25,.35,.12],[-.95,-.3,.4,.1],[.62,-.1,-.6,.09]])g.add(mesh(k.rbox(s*1.5,s*1.3,s*1.4,.03),k.matte(0xe2c48f),x,y,z,.5,.7,.3));
 return k.bake(g)}},

// A stubby rotary gun fed by two magazines taped together: twice the bullets, twice as fast.
Overdrive:{rarity:'epic',build(k){const {mesh,C}=k,g=k.group(),st=steel(k),br=brass(k),ye=yel(k),dk=k.plastic(C.charcoal);
 const Z=(p,n)=>k.lathe(p,n).rotateX(PI/2);
 for(let i=0;i<6;i++){const a=i/6*T+.26,x=cos(a)*.23,y=sin(a)*.23;g.add(mesh(k.cylZ(.09,.09,.95),st,x,y+.35,.45),mesh(Z([[.055,0],[.11,0],[.125,.03],[.125,.12],[.105,.16],[.06,.16],[.055,.1]],22),st,x,y+.35,.88),mesh(k.cylZ(.062,.062,.03),k.glow(C.orange,1.6),x,y+.35,.985))}
 g.add(mesh(k.cylZ(.06,.06,1),dk,0,.35,.45));for(const z of [.3,.72])g.add(mesh(Z([[0,0],[.33,0],[.36,.03],[.36,.1],[.33,.13],[0,.13]],40),red(k),0,.35,z-.06));
 g.add(mesh(Z([[0,-.85],[.22,-.85],[.3,-.8],[.42,-.62],[.46,-.5],[.46,.02],[.42,.08],[0,.08]],44),red(k),0,.35,0),mesh(k.torus(.465,.04,44),br,0,.35,-.05),mesh(k.torus(.465,.04,44),br,0,.35,-.45));
 for(let i=0;i<8;i++){const a=i/8*T;g.add(mesh(k.rbox(.07,.05,.26,.02),dk,cos(a)*.45,.35+sin(a)*.45,-.25,0,0,a+PI/2))}
 g.add(mesh(k.rbox(.3,.2,.3,.08),dk,0,.3,-.9));
 for(const z0 of [-.52,-.06]){const c=y=>.34*y*y-.1*y,L=[],F=[];for(let i=0;i<=8;i++){const y=-i/8*1.02;L.push([-(z0+c(y)-.19),y]);F.push([-(z0+c(y)+.17),y])}
  g.add(mesh(k.extrude([...L,...F.reverse()],.26,.045,4).rotateY(PI/2),ye,0,.0,0));for(let i=1;i<5;i++){const y=-i*.2;for(const s of [-1,1])g.add(mesh(k.cap(.026,.16,8),dk,s*.172,y,z0+c(y),PI/2-.2+y*.5))}
  g.add(mesh(k.rbox(.46,.2,.46,.07),dk,0,-1.08,z0+c(-1.05),-.7))}
 g.add(mesh(k.rbox(.46,.2,.98,.07),red(k),0,-.48,-.16,0),mesh(k.rbox(.5,.22,1.02,.07),dk,0,-.06,-.3));
 const fl=k.group();for(const [R,r,z,c,q] of [[.52,.29,0,0xff6a10,.6],[.36,.2,.13,0xffb814,.7],[.18,.1,.25,0xfff0b0,.8]])fl.add(mesh(k.extrude(k.star(R,r,8),.05,.05,4),k.mat(c,{rough:.5,glow:q}),0,0,z,0,0,z*2));fl.position.set(0,.35,1.12);g.add(fl);
 g.rotation.set(.04,-.72,.1);const w=k.group(g);
 for(const [x,y,z,a] of [[.42,1.02,0,.6],[.8,.78,0,-.5],[.86,1.2,-.1,1.3]])w.add(mesh(shell(k,.075,.27),br,x,y,z,.2,0,a));
 return k.bake(w)}},

// A battering ram with a furious bull for a nose.
BullRush:{rarity:'epic',build(k){const {mesh,C}=k,g=k.group(),h=k.group(),rd=red(k),cr=k.plastic(C.cream),dk=k.plastic(C.charcoal),br=brass(k);
 h.add(mesh(alongZ(k,[[-.42,0,.06,.2,.2],[-.38,0,.06,.4,.38],[-.2,0,.07,.53,.5],[.05,0,.06,.54,.5],[.3,0,-.02,.44,.42],[.52,0,-.12,.36,.33],[.68,0,-.17,.3,.26],[.72,0,-.17,.1,.1]],2.5),rd));
 h.add(mesh(alongZ(k,[[.42,0,-.2,.2,.14],[.46,0,-.2,.36,.25],[.6,0,-.21,.42,.29],[.76,0,-.22,.41,.27],[.88,0,-.22,.3,.19],[.91,0,-.22,.1,.06]],2.6),cr));
 for(const s of [-1,1]){h.add(mesh(k.ball(.085),dk,s*.17,-.13,.875,0,0,0,[1,.7,.6]),mesh(horn(k,[[s*.36,.3,-.05,.17],[s*.62,.38,-.02,.165],[s*.88,.5,.08,.13],[s*.98,.76,.2,.085],[s*.92,.98,.28,.02]]),cr),mesh(k.torus(.165,.045,24),br,s*.52,.35,-.03,0,PI/2,s*.3));
  h.add(mesh(k.ball(.15),k.plastic(C.white),s*.25,.17,.43,0,0,0,[1,1,.85]),mesh(k.ball(.08),dk,s*.23,.16,.535,0,0,0,[1,1.1,.6]),mesh(k.cap(.07,.22),dk,s*.235,.32,.49,0,0,s*(PI/2+.0)+.45*1*(s>0?1:-1)));
  h.add(mesh(k.ball(.2),rd,s*.66,.08,-.12,0,s*.3,-s*.45,[1.15,.62,.4]),mesh(k.ball(.14),k.plastic(C.coral),s*.68,.07,-.06,0,s*.3,-s*.45,[1.1,.55,.35]))}
 h.add(mesh(k.torus(.15,.045,28),br,0,-.34,.93,.2));for(const [x,z,s] of [[0,.12,.17],[-.14,.02,.14],[.14,.02,.14],[0,-.1,.16]])h.add(mesh(k.ball(s,16),dk,x,.55,z,0,0,0,[1,.8,1]));
 h.scale.setScalar(1.08);h.position.z=.35;g.add(h);
 g.add(mesh(k.cylZ(.36,.36,1.0,28),k.mat(0xc47a35,{rough:.6}),0,.02,-.42));for(const z of [-.2,-.52,-.88])g.add(mesh(k.lathe([[.34,-.08],[.385,-.08],[.41,-.05],[.41,.05],[.385,.08],[.34,.08]],36).rotateX(PI/2),steel(k),0,.02,z));
 for(const [x,y,z,l] of [[.62,.42,-.55,.7],[.7,-.12,-.5,.55],[-.5,.5,-.5,.7]])g.add(mesh(k.cap(.05,l,12),k.matte(C.white),x,y,z-l/2,PI/2));
 g.rotation.set(.14,-.52,0);const w=k.group(g);
 return k.bake(w)}},
};
