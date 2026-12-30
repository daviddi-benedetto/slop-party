// The party guest, the zombie you meet most: six dead people who never went home (uncle, aunt, clown, teenager, waiter, teacher). Tall soft heads like our people, but with arms, and arms held out say zombie from 40 m.
// The tailor's tools below (skull, torso, arm, leg, seam, fluff, patch …) are exported: leftover.js cuts its half guests from the same cloth.
import {THREE} from '../../../kit.js';import {sheet,curve,step,bell,mix,tone,blend,sin,cos,abs,min,max,sqrt,PI,TAU,pow,hypot,sign} from '../../../characters/people/sculpt.js';
// ---- paint: the material carries the colour, the corners carry a shade around 1, so it still looks right if somebody reads only the material
const mats=new Map();
export const FLUFF=0xf6ecd6,AMBER=0xff8f14,INK=0x2a1c22,BONE=0xf3e6c2,GUM=0x4a1626;
export function M(c,rough=.78,glow=0){const k=c+'/'+rough+'/'+glow;let m=mats.get(k);if(!m){m=new THREE.MeshStandardMaterial({color:c,roughness:rough,vertexColors:true});if(glow){m.emissive=new THREE.Color(c);m.emissiveIntensity=glow}mats.set(k,m)}return m}
/** Add a piece: colour, place, turn, size; o.tint(x,y,z,nx,ny,nz)->shade, o.rough, o.glow. */
export function add(G,g,c,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1,o={}){const p=g.attributes.position,n=g.attributes.normal,d=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const t=o.tint?o.tint(p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i)):1;Array.isArray(t)?d.set(t,i*3):d.fill(t,i*3,i*3+3)}
 g.setAttribute('color',new THREE.BufferAttribute(d,3));const m=new THREE.Mesh(g,M(c,o.rough,o.glow));m.position.set(x,y,z);m.rotation.set(rx,ry,rz);Array.isArray(s)?m.scale.set(...s):m.scale.setScalar(s);m.castShadow=m.receiveShadow=true;G.add(m);return m}
export const ell=(G,c,x,y,z,a,b,d,rx=0,ry=0,rz=0,n=12,o)=>add(G,new THREE.SphereGeometry(1,n,max(5,n*.6|0)),c,x,y,z,rx,ry,rz,[a,b,d],o);
const ico=()=>new THREE.IcosahedronGeometry(1,1),oct=()=>new THREE.OctahedronGeometry(1,1);
/** A round cord through points, thickness r (number or f(0..1)), n steps, k sides; closed round ends for few triangles. */
export function rope(pts,r,n=8,k=5,flat=1){const c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),F=c.computeFrenetFrames(n),q=c.getSpacedPoints(n),W=t=>typeof r==='function'?r(t):r,m=n+2;
 return sheet(k,m,(u,v)=>{const j=Math.round(v*m),i=max(0,min(n,j-1)),e=j===0?0:j===m?0:j===1||j===m-1?.82:1,p=q[i],N=F.normals[i],B=F.binormals[i],T=F.tangents[i],w=W(i/n),o=j===0?-w*.6:j===m?w*.6:0,a=u*TAU,x=cos(a)*w*e,y=sin(a)*w*e*flat;return[p.x+N.x*x+B.x*y+T.x*o,p.y+N.y*x+B.y*y+T.y*o,p.z+N.z*x+B.z*y+T.z*o]})}
/** Round shading for a lump whose corners are not shared. */
const smooth=g=>{const p=g.attributes.position,n=g.attributes.normal,H={};for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(3)).join(),h=H[k]||=[0,0,0];h[0]+=n.getX(i);h[1]+=n.getY(i);h[2]+=n.getZ(i)}for(let i=0;i<p.count;i++){const h=H[[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(3)).join()],l=hypot(...h)||1;n.setXYZ(i,h[0]/l,h[1]/l,h[2]/l)}return g};
/** Stuffing: a few soft lumps. */
export function fluff(G,x,y,z,s,n=4,seed=1){for(let i=0;i<n;i++){const a=i*2.4+seed,r=i?s*.62:0;add(G,i||s<.045?oct():ico(),FLUFF,x+cos(a)*r,y+sin(a)*r*.8,z+sin(a*1.7+seed)*s*.35,a,a*2,0,s*(i?.62:.8),{rough:.95,tint:(X,Y)=>.86+.14*Y})}}
/** Teeth of a torn edge: 0..1 around the circle, no two alike. */
const rip=(u,n,q)=>{const x=u*n%1,i=floor(u*n)%n;return(1-abs(x*2-1))*(.45+.55*abs(sin(i*7.3+q*3.1)))},floor=Math.floor;
/** A skin through rings [[y,half width,half depth,z,x],…] from low to high. o.tear={n,amp,q} = ragged lower edge, o.top/o.low = round it off, o.sq = squarer seen from above, o.open 1|2 = leave the low|high end open where nobody can see in. */
export function loft(K,nu=16,nv=8,o={}){const c=[1,2,3,4].map(j=>curve(K.map(r=>[r[0],r[j]||0]))),y0=K[0][0],y1=K[K.length-1][0],R=[];const T=o.tear;
 if(T)R.push([y0+.05,.7,0],[y0+.012,.9,1]);else if(o.low)for(const a of[0,.6])R.push([y0-o.low*cos(a*PI/2),sin(a*PI/2),0]);else if(!(o.open&1))R.push([y0+.01,.0,0],[y0,.9,0]);
 for(let i=0;i<=nv;i++)R.push([mix(y0,y1,i/nv),1,T?max(0,1-i/nv*3):0]);if(o.top)for(const a of[.6,1])R.push([y1+o.top*sin(a*PI/2),cos(a*PI/2),0]);else if(!(o.open&2))R.push([y1,0,0]);
 return sheet(nu,R.length-1,(u,v)=>{const[y,r,t]=R[Math.round(v*(R.length-1))],a=u*TAU-PI,q=o.sq||1,Y=max(y0,min(y1,y)),w=c[0](Y)*r,d=c[1](Y)*r,sx=sin(a),cz=cos(a);return[c[3](Y)+w*sign(sx)*pow(abs(sx),q),y-(T?t*T.amp*rip(u,T.n,T.q||0):0),c[2](Y)-d*sign(cz)*pow(abs(cz),q)]})}
/** The surface of a loft as a formula: at(a,y,out) a = angle from the front (+ = right). */
export const skinOf=(K,q=1)=>{const c=[1,2,3,4].map(j=>curve(K.map(r=>[r[0],r[j]||0])));return(a,y,o=0)=>{const w=c[0](y)+o,d=c[1](y)+o,s=sin(a),z=cos(a);return[c[3](y)+w*sign(s)*pow(abs(s),q),y,c[2](y)-d*sign(z)*pow(abs(z),q)]}};
/** A thick smear lying on a surface: cake, goo, a patch. drips = how far it runs down. */
export function patch(G,at,a0,y0,w,h,c,{thick=.018,drips=.5,seed=1,n=16,rough=.4,squareish=0}={}){const W=q=>squareish?1/pow(pow(abs(cos(q)),8)+pow(abs(sin(q)),8),1/8):1+.16*sin(q*3+seed)+.1*sin(q*5+seed*2)+(sin(q)<0?drips*pow(max(0,sin(q*5+seed)),2)*-sin(q):0);
 add(G,sheet(n,4,(u,v)=>{const q=u*TAU,r=[1,.98,.8,.45,0][Math.round(v*4)],k=[-.004,thick*.55,thick,thick*1.05,thick*1.1][Math.round(v*4)];return at(a0+cos(q)*r*w*W(q),y0+sin(q)*r*h*W(q),k)}),c,0,0,0,0,0,0,1,{rough})}
/** A sewn scar: dark groove with thick cross stitches along [[a,y],…]. */
export function seam(G,at,L,n=5,c=INK,len=.02){const P=L.map(([a,y])=>at(a,y,.001));add(G,rope(P,.0056,5,3),c);const C=new THREE.CatmullRomCurve3(P.map(p=>new THREE.Vector3(...p)));const A=curve(L.map((p,i)=>[i/(L.length-1),p[0]])),Y=curve(L.map((p,i)=>[i/(L.length-1),p[1]]));
 for(let i=0;i<n;i++){const t=(i+.5)/n,a=A(t),y=Y(t),e=.02,da=A(min(1,t+e))-A(max(0,t-e)),dy=Y(min(1,t+e))-Y(max(0,t-e)),l=hypot(da*.16,dy)||1,ux=-dy/l*len/.16,uy=da*.16/l*len,k=i%2?.25:-.2;add(G,rope([at(a-ux,y-uy+k*len,.002),at(a,y,.009),at(a+ux,y+uy-k*len,.002)],.0062,2,3),c)}}
// ---- the head ---------------------------------------------------------------------------------------------------------------
/** Skull as a formula: neck joint at 0, W/D half width and depth, cy widest line, top the crown, lop = how far it leans to one side. */
export function skull({W=.16,D=.152,cy=.285,top=.47,neck=.8,lop=.02}={}){const T=top-cy,R=y=>y>=cy?pow(max(0,1-pow(min(1,(y-cy)/T),2.25)),1/2.25):mix(1,neck,step(-.02,-.25,y-cy)),X=y=>lop*step(.1,top,y)*1.4;
 const at=(a,y,o=0)=>{const r=R(y),t=y>cy?min(1,(y-cy)/T):0,q=o*sqrt(1-t*t);return[X(y)+(W*r+q)*sin(a),y+o*t*t,-(D*r+q)*cos(a)]};return{W,D,cy,top,T,R,X,at,on:(x,y,o=0)=>at(Math.asin(max(-1,min(1,(x-X(y))/(W*R(y)||1)))),y,o)}}
/** Head with everything dead on it. h: {skin, skull, big:-1|1 (which eye is the bigger one), lids:[l,r], brow, ear:-1|0|1 (which ear is gone), teeth, tongue, nose}. Returns {head,jaw,S}. */
export function headOf(h){const H=new THREE.Group(),J=new THREE.Group(),S=skull(h.skull),{W,D,cy,top,at,on}=S,sk=h.skin,dark=tone(sk,.58,.9,.01),deep=tone(sk,.74,1,.015),B=h.big||1,ey=cy+.012,ex=.068,my=.128,rows=[-.09,-.01,.05,.085,.112,.138,.165,.2,.235,...[...Array(8)].map((_,i)=>cy+S.T*sin(i/7*PI/2))],E=s=>s===B?[.056,.004]:[.039,-.006];
 const eyeD=(x,y)=>min(hypot(x-ex,y-ey),hypot(x+ex,y-ey));
 add(H,sheet(22,rows.length-1,(u,v)=>{const y=rows[Math.round(v*(rows.length-1))],q=u*2-1,a=PI*q*(.62+.38*q*q),p=at(a,y),f=p[2]<0?1:0;p[2]+=f*(.022*bell(eyeD(p[0],y),.05)+.03*bell(hypot(p[0]*.8,y-my),.045)-.012*bell(hypot(abs(p[0])-.095,y-ey+.085),.045));
   p[1]-=.016*bell(hypot(p[0]-B*.06,p[2]-.02),.05)*step(cy+.1,top,y);return p}),sk,0,0,0,0,0,0,1,{tint:(x,y,z)=>(z<0?1-.42*bell(eyeD(x,y),.062)-.3*bell(hypot(x*.7,y-my),.055):1)*(1-.28*step(.1,-.02,y))*(1+.07*step(cy,top,y))*(1-.13*bell(hypot(x+B*.09,y-top+.07,z+.03),.045)-.12*bell(hypot(x-B*.1,y-.1,z-.06),.05))});
 // eyes: one too big, one too small, each looking somewhere else, with tired lids and dark bags
 for(const s of[-1,1]){const[r,o]=E(s),p=on(s*ex,ey,-.004),ry=-s*.36,g=new THREE.Group();g.position.set(p[0],p[1]+o,p[2]);g.rotation.y=ry;H.add(g);ell(g,dark,0,-.004,.008,r*1.34,r*1.36,r*.6,0,0,0,9);ell(g,h.eye||AMBER,0,0,-.008,r,r*1.04,r*.72,0,0,0,10,{rough:.3,glow:1.7});ell(g,INK,(h.look||[.2,-.25])[s<0?0:1]*r*1.1,-.12*r,-.008-r*.62,r*.27,r*.33,r*.16,0,0,0,6,{rough:.2});
  const l=h.lids?.[s<0?0:1]??.3;if(l)add(g,new THREE.SphereGeometry(1,11,4,0,TAU,0,PI*(.3+l*.3)),deep,0,0,-.007,-.62,0,s*(h.sad??.22),[r*1.14,r*1.16,r*.98])}
 for(const s of[-1,1])if(h.brow){const q=E(s)[0],b=h.brow;add(H,rope([-1,-.4,.3,1].map(t=>on(s*ex+t*.052,ey+q*1.02+.012+(b.tilt??.2)*t*s*-.05+.008*(1-t*t),.024)),t=>b.r*(1-.5*pow(abs(t*2-1),3)),5,5),b.c)}
 // a ball nose, two ears or one and some stuffing
 const nz=on(.004,ey-.072);if(h.nose!==0)ell(H,h.nose||blend(sk,0x9a5a78,.38),nz[0],nz[1],nz[2]-.008,.032*(h.noseR||1),.03*(h.noseR||1),.032*(h.noseR||1),0,0,0,10,{rough:h.nose?.3:.7});
 for(const s of[-1,1]){const p=at(s*PI/2,cy-.03);if(h.ear===s)fluff(H,p[0]-s*.004,p[1],p[2],.03,3,s);else ell(H,sk,p[0]+s*.012,p[1],p[2]+.01,.02,.048,.035,0,s*-.35,s*-.22,9,{tint:(x,y,z)=>1-.42*bell(hypot(y,z),.55)*(x*s>0?1:0)})}
 // the mouth: a dark hole with odd teeth; the jaw is a loose part that hangs crooked
 const mp=on(0,my);ell(H,GUM,0,my,mp[2]+.026,.076,.05,.034,0,0,0,10);for(const[x,w,l,q]of h.teeth||[[-.034,.026,.036,.1],[.022,.03,.028,-.12]]){const p=on(x,my+.032,.0);add(H,tooth(w,l),BONE,x,my+.046,p[2]+.001,0,0,q,1,{rough:.35})}
 J.position.set(0,my+.03,-.01);J.userData.on='head';const jy=-.086,Rj=q=>[sin(q)*(W*.8+.012),jy+.05*pow(abs(q)/1.25,2),-cos(q)*(D*.84+.022)];J.rotation.set(-.1,0,h.crook??.17);
 add(J,rope([-1.35,-.9,-.45,0,.45,.9,1.35].map(Rj),t=>.021+.021*sin(t*PI),10,7,1.15),sk,.006*B,0,0,0,0,0,1,{tint:(x,y)=>.82+.2*step(jy-.03,jy+.03,y)});for(const[q,w,l,z]of h.under||[[-.12,.026,.03,.15],[.28,.022,.024,-.2]]){const p=Rj(q);add(J,tooth(w,-l),BONE,p[0],p[1]+.028,p[2]+.012,0,-q,z,1,{rough:.35})}
 if(h.tongue)add(J,rope([[0,.03,-D*.6],[h.tongue*.02,.03,-D*.98],[h.tongue*.032,-.0,-D-.05],[h.tongue*.036,-.05,-D-.052]],t=>.021*(1-.25*t),6,5,1.5),0xb8547e,0,jy+.012,0,0,0,0,1,{rough:.35});
 H.add(J);return{head:H,jaw:J,S}}
/** One worn-down tooth, hanging (l>0) or standing (l<0). */
const tooth=(w,l)=>loft([[-abs(l),w*.36,w*.26],[-abs(l)*.5,w*.5,w*.36],[0,w*.46,w*.34]],6,1,{low:w*.2}).rotateX(l<0?PI:0);
// ---- limbs ------------------------------------------------------------------------------------------------------------------
/** An arm hanging from the shoulder: skin, a big soft hand with three fingers and a thumb drooping from the wrist, a sleeve torn at `len`. o:{skin,c,len,cuff,r,seam,L (length)} */
export function arm(s,o){const G=new THREE.Group(),L=o.L||.42,r=o.r||.047,sk=o.skin,shade=(x,y)=>1-.2*step(-L*.55,-L*1.1,y);add(G,rope([[0,.03,0],[s*.022,-L*.3,.012],[s*.03,-L*.55,.02],[s*.014,-L*.85,-.006],[0,-L,-.012]],t=>r*(1-.18*sin(t*PI)+.1*t),7,7),sk,0,0,0,0,0,0,1,{tint:shade});
 const h=new THREE.Group();h.position.set(0,-L-.008,-.012);h.rotation.set(-(o.droop??.55),s*.1,s*.06);G.add(h);ell(h,sk,0,-.048,0,.056,.062,.036,0,0,0,9,{tint:()=>.86});for(let i=0;i<3;i++){const x=(i-1)*.034,b=(i-1)*.02+(i===2?s*.006:0),l=[.082,.096,.078][i];add(h,rope([[x,-.08,0],[x+b,-.08-l*.55,-.012],[x+b*1.7,-.08-l,.016]],t=>.0205*(1-.12*t),3,5),sk,0,0,0,0,0,0,1,{tint:(X,y)=>.86-.26*step(-.13,-.18,y)})}
 add(h,rope([[-s*.042,-.03,0],[-s*.082,-.055,.0],[-s*.094,-.095,.014]],.0205,3,5),sk,0,0,0,0,0,0,1,{tint:()=>.84});
 if(o.c){const l=o.len||.26,w=o.wide||.018;add(G,loft([[-l,r+w,r+w,l>.3?0:.016,s*.022],[-l*.5,r+w*.8,r+w*.8,.014,s*.02],[-.02,r+w*1.1,r+w*1.2],[.03,r+w*.4,r+w*.6]],12,3,{top:.03,tear:o.cuff?null:{n:6,amp:.055,q:s+l*9}}),o.c,0,0,0,0,0,0,1,{tint:(x,y)=>.82+.2*step(-l,0,y)});if(o.cuff)add(G,loft([[-.03,r+w+.006,r+w+.006],[.018,r+w+.004,r+w+.004]],12,1),o.cuff,s*.014,-l,.004)}
 if(o.seam){const at=(a,y,k)=>[s*.02+(r+k)*sin(a),y,.012-(r+k)*cos(a)];seam(G,at,[[-1.2,-L*.8],[0,-L*.79],[1.2,-L*.8]],3,INK,.018)}return G}
/** A leg down from the hip joint at height y. o:{skin,c,len,cuff,shoe,sole,bare} bare = no shoe, three fat toes. */
export function leg(s,y,o){const G=new THREE.Group(),r=o.r||.052,sk=o.skin;add(G,rope([[0,0,0],[s*.006,-y*.45,-.008],[0,-y*.75,.006],[0,-y+.05,.004]],t=>r*(1-.14*t),3,7),o.sock||sk,0,0,0,0,0,0,1,{tint:()=>.92});
 if(o.c){const l=o.len||.48,w=o.wide||.03;add(G,loft([[-l,r+w*.9,r+w,.002],[-l*.55,r+w*.75,r+w*.9,-.006],[-.06,r+w*1.05,r+w*1.7],[.03,r+w*.7,r+w*1.2]],12,4,{open:2,tear:o.cuff?null:{n:6,amp:.08,q:s*2+l*7}}),o.c,0,0,0,0,0,0,1,{tint:(x,Y)=>.76+.26*step(-l,-l*.3,Y)});if(o.cuff)add(G,loft([[-.026,r+w+.008,r+w+.01],[.02,r+w+.006,r+w+.008]],12,1),o.cuff,0,-l,0)}
 if(o.knee){add(G,sheet(8,2,(u,v)=>{const q=u*TAU,k=[1,.85,0][Math.round(v*2)],R=r+(o.wide||.03)+[.0,.008,.009][Math.round(v*2)];const a=cos(q)*k*.6;return[R*sin(a),sin(q)*k*.05,-R*cos(a)]}),o.knee,0,-y*.46,-.006,0,0,s*.2)}
 const f=new THREE.Group();f.position.y=-y;f.rotation.y=-s*.16;G.add(f);if(o.bare){ell(f,sk,0,.032,-.03,.056,.034,.088,0,0,0,9,{tint:()=>.86});for(let i=0;i<3;i++)ell(f,sk,(i-1)*.036,.022,-.118+abs(i-1)*.012,.02,.02,.024,0,0,0,6,{tint:()=>.8})}
 else{const S=o.big||1;add(f,loft([[0,.06*S,.115*S,-.036*S],[.016,.063*S,.12*S,-.038*S],[.026,.06*S,.115*S,-.036*S]],12,1,{sq:.85,open:2}),o.sole||0xe9dfc8);add(f,loft([[.024,.056*S,.108*S,-.034*S],[.05*S,.055*S,.1*S,-.03*S],[.078*S,.045*S,.062*S,-.0],[.12,.042,.046,.008]],11,3,{open:3}),o.shoe||0x5b4a44,0,0,0,0,0,0,1,{rough:.5});if(o.lace)for(const z of[0,1])add(f,rope([[-.03,.074*S+z*.014,-.07*S+z*.03],[0,.084*S+z*.016,-.072*S+z*.03],[.03,.074*S+z*.014,-.07*S+z*.03]],.0065,4,4),o.lace)}
 return G}
/** Torso rings above the hip joint: hunched, chest falling forward. b = belly 0..1, w = width factor. */
export const chest=(w=1,b=0,o={})=>[[-.1,.15*w+(o.hip||0),.122*w,.0],[0,.166*w+.02*b+(o.hip||0)*.7,.14*w+.035*b,-.006-.025*b],[.13,.164*w+.035*b,.138*w+.06*b,-.014-.045*b],[.26,.168*w+.012*b,.132*w+.022*b,-.03-.018*b],[.36,.16*w,.118*w,-.056],[.425,.134*w,.108*w,-.08],[.465,.112,.1,-.095]];
const dirt=(lo,hi)=>(x,y,z)=>(.78+.24*step(lo,hi,y))*(1-.1*bell(sin(x*23+y*17)*.12,.05));
const ringOf=(at,y,o,r,n=14,wave=0,k=5)=>rope([...Array(n+1)].map((_,i)=>{const a=i/n*TAU;return at(a,y+wave*(i%2?1:-1),o)}),r,n,k);
// ---- the six guests ---------------------------------------------------------------------------------------------------------
const HIP=.7,LOOKS=[
 // Uncle: paper crown, moustache, mustard shirt over a belly, braces, somebody's birthday cake down the front
 {skin:0x9fc47c,b:1,top:0xd9a02c,sleeve:[.24,.15],pants:0x6a4f6e,shoe:0x7a3f2e,bare:1,head:{big:1,lids:[.38,.2],brow:{c:0x5b4632,r:.017,tilt:.35},ear:0,skull:{W:.168,D:.158,top:.45,neck:.88}},
  dress({B,H,S,at,hat}){for(const s of[-1,1])add(B,rope([-.04,.1,.22,.33,.43].map(y=>at(s*(.55-.12*step(.2,.43,y)),y,.006)),.014,10,5,1.5),0xb8352f);for(const y of[.02,.12,.22])ell(B,0xfff0cf,...at(0,y,.004),.013,.013,.008,0,0,0,7);
   patch(B,at,-.1,.275,.72,.1,0xfff3e2,{thick:.03,drips:1.1,seed:.6,n:24});patch(B,at,.05,.3,.46,.062,0xf08aa8,{thick:.05,drips:.7,seed:2,n:18});patch(B,at,-.2,.315,.24,.034,0x8a5230,{thick:.075,drips:0,seed:1,n:10,rough:.7});ell(B,0xd8262e,...at(.22,.325,.07),.028,.028,.028,0,0,0,9,{rough:.2});collar(B,at,0xf0bb4a,.43);
   // moustache and side hair
   for(const s of[-1,1])add(H,rope([S.on(0,.192,.012),S.on(s*.04,.196,.018),S.on(s*.082,.172,.014),S.on(s*.098,.15,.012)],t=>.021*(1-.6*t),7,6),0x6b5138);add(H,sheet(18,3,(u,v)=>S.at(PI+(u*2-1)*1.75,[.2,.23,.3,.335][Math.round(v*3)],[-.004,.02,.022,-.004][Math.round(v*3)]),{wrap:false}),0x6b5138);
   crown(hat,S,0xffc42e)}},
 // Aunt: beehive, hot pink boa, sequin dress, pearls, lipstick gone wrong
 {skin:0xb7a3d0,w:.95,hip:.012,top:0x1f8f8c,dressLen:.3,sleeve:[0,0],pants:0,shoe:0xe2b13c,bare:0,sock:0,head:{big:-1,lids:[.4,.52],sad:.34,ear:1,lipC:0xd63a5a,skull:{W:.15,D:.146,top:.46,neck:.8},look:[.3,-.1]},
  dress({B,H,S,at,hat}){skirt(B,at,0x1f8f8c,-.1,.3,.215,1);add(B,ringOf(at,.035,.016,.015),0xf0b93a);for(let i=0;i<16;i++)ell(B,0x7fe0d0,...at(-1+((i*.618)%1)*2,.0+((i*.37)%1)*.32,.0),.014,.014,.006,0,0,0,6,{rough:.15});
   // the boa: one fat feathery roll round the neck and down the front, with loose quills
   const P=[...[...Array(11)].map((_,i)=>at(-2.8+i*.56,.43+.014*sin(i*2),.045)),at(.55,.31,.055),at(.42,.2,.055),at(.5,.08,.06),at(.4,-.04,.06),at(.46,-.17,.07)];add(B,rope(P,t=>.036+.008*sin(t*131)-.01*step(.8,1,t),30,6),0xee4488,0,0,0,0,0,0,1,{rough:.95,tint:(x,y,z)=>.9+.14*sin(x*90+y*70)*sin(z*80)});
   const Q=new THREE.CatmullRomCurve3(P.map(p=>new THREE.Vector3(...p))),v=new THREE.Vector3();for(let i=0;i<40;i++){Q.getPointAt((i+.5)/40,v);const a=i*2.4;add(B,new THREE.ConeGeometry(.03,.085,4,1),[0xff8ab8,0xf2508c,0xd8357a][i%3],v.x+cos(a)*.04,v.y+sin(a)*.04,v.z-.014*(i%3),(i%4-1.5)*.5,0,a-PI/2,1,{rough:.95})}
   // a beehive, half collapsed to one side, one curl hanging loose
   const hc=0xe08a4c,br=curve([[0,.158],[.1,.168],[.19,.15],[.27,.105],[.32,0]]);add(hat,sheet(15,13,(u,v)=>{const y=v*.32,a=u*TAU,q=br(y)*(1+.075*(abs(sin((y*11.5+u)*PI))-.6));return[cos(a)*q+y*.24,-.12+y,sin(a)*q*.95+.012+y*.12]}),hc,0,0,0,0,0,0,1,{tint:(x,y,z)=>.7+.36*abs(sin(((y+.12)*11.5+Math.atan2(z-.012-(y+.12)*.12,x-(y+.12)*.24)/TAU)*PI))});add(hat,rope([[-.13,-.06,-.07],[-.175,-.12,-.08],[-.14,-.17,-.095],[-.17,-.22,-.085]],t=>.023*(1-.5*t),7,5),hc);
   for(const[r,z]of[[.5,-1],[-.5,1]])ell(hat,0x4db8c8,.07+z*.045,-.02,-.158,.04,.026,.014,0,0,r,7);ell(hat,0x3a94a8,.07,-.02,-.17,.014,.016,.012,0,0,0,6);
   lips(H,S,0xd63a5a)}},
 // Clown for hire: ruff, pompoms, two orange puffs of hair, tiny hat, make-up running
 {skin:0xdfe6d2,w:1.06,b:.35,top:0xe9dcc0,sleeve:[.36,.3],wide:.03,pants:0xc8433c,legWide:.05,cuff:0x2f8f9c,shoe:0xe8a42c,big:1.35,bare:0,head:{big:-1,lids:[.18,.4],ear:0,nose:0xe0322c,noseR:1.65,tongue:1,skull:{W:.158,D:.15,top:.46,neck:.82},look:[-.3,-.35]},
  dress({B,H,S,at,hat}){for(const[y,o]of[[.415,.075],[.445,.05]])add(B,sheet(36,3,(u,v)=>{const k=Math.round(v*3),a=u*TAU,z=sin(u*TAU*9)*[0,.02,.02,0][k];return at(a,y+z+[-.014,-.008,.008,.012][k],[-.02,o,o,-.02][k])}),y>.42?0x35a3ad:0xf4ead2);
   for(const[y,c]of[[.3,0xc8433c],[.17,0x2f8f9c],[.04,0xc8433c]])fuzz(B,at(0,y,.022),.038,c);for(const[a,y]of[[-.7,.24],[.75,.12],[-.8,.05],[2.4,.2],[3.6,.28]])patch(B,at,a,y,.17,.03,0xe9a23a,{thick:.005,drips:0,seed:a,n:9});
   for(const s of[-1,1]){const p=S.at(s*1.75,.32);for(const[x,y,z,r]of[[.03,.02,0,.062],[.055,.066,.01,.046],[.05,-.03,.012,.05],[.02,.05,.05,.046]])fuzz(H,[p[0]+s*x,p[1]+y,p[2]+z],r,0xf07a26)}
   // make-up: blue tears running from the eyes, a red mouth painted too wide
   for(const s of[-1,1])patch(H,S.at,s*.44,.225,.055,.052,0x2f7fb8,{thick:.004,drips:.6,seed:s,n:9});lips(H,S,0xcf2f35,.02);
   add(hat,new THREE.CylinderGeometry(.062,.055,.085,14),0x3b3560,.03,.05,.01,.08,0,-.3);add(hat,new THREE.CylinderGeometry(.1,.1,.014,16),0x3b3560,.018,.01,.01,.08,0,-.3);add(hat,new THREE.CylinderGeometry(.0615,.0605,.022,14),0xe9a23a,.024,.028,.01,.08,0,-.3)}},
 // Bored teenager: hood down, headphones still on, fringe over one eye, earbud lead chewed through
 {skin:0x8fb9b4,w:.93,top:0x7a4fa8,sleeve:[.38,.22],wide:.024,pants:0x3f5f8f,knee:0xa9cbb8,shoe:0xd84a3e,lace:0xffffff,bare:0,head:{big:1,lids:[.44,.4],sad:-.05,ear:0,teeth:[[-.02,.028,.026,.06],[.03,.022,.03,-.1]],skull:{W:.146,D:.142,top:.47,neck:.84},look:[.1,.1]},
  dress({B,H,S,at,hat}){add(B,rope([...Array(9)].map((_,i)=>{const a=PI+(i/8*2-1)*2.35;return at(a,.44-.05*cos((i/8*2-1)*2.35),.03)}),t=>.034+.03*sin(t*PI),12,7),0x693f95);for(const s of[-1,1])add(B,rope([at(s*.32,.42,.02),at(s*.3,.33,.014),at(s*.36,.25+s*.03,.012)],.0085,6,5),0xf1e6d0);
   patch(B,at,0,.05,.62,.065,0x8d62bd,{thick:.012,squareish:1,rough:.8,n:16});patch(B,at,.02,.24,.33,.07,0xf2c23a,{thick:.005,squareish:0,drips:0,seed:3,rough:.7});patch(B,at,.02,.24,.17,.036,0x7a4fa8,{thick:.009,drips:0,seed:1,rough:.7});
   const hc=0x2c4f6e;add(H,sheet(18,6,(u,v)=>{const a=u*TAU-PI,t=v,lo=abs(a)<1?mix(.35,.31,step(-.6,.9,a)):.17;return S.at(a,mix(lo,S.top-.0005,sin(t*PI/2)),[-.004,.02,.026,.026,.024,.022,.02][Math.round(v*6)])}),hc,0,0,0,0,0,0,1,{tint:(x,y,z)=>.85+.2*sin(Math.atan2(x,z)*9)});
   for(const[a,b,r]of[[.15,-.75,.034],[.4,-.45,.032],[-.3,-.98,.03]])add(H,rope([S.at(a,.42,.022),S.at((a+b)/2,.37,.036),S.at(b,.285,.03),S.at(b-.08,.235,.022)],t=>r*(1-.62*t),8,6),hc);
   // headphones: fat band, cushions, a broken lead
   add(hat,rope([-1,-.75,-.35,0,.35,.75,1].map(t=>[S.X(.4)+.186*sin(t*1.62),-.165+.21*cos(t*1.5),.012]),.019,12,5,1.4),0xe2483c,0,0,0,0,0,0,1,{rough:.35});for(const s of[-1,1]){add(hat,new THREE.CylinderGeometry(.056,.062,.034,11).rotateZ(PI/2),0xe2483c,s*.186,-.172,.012,0,0,0,1,{rough:.35});add(hat,new THREE.CylinderGeometry(.05,.05,.03,9).rotateZ(PI/2),0x2e2a36,s*.166,-.172,.012);add(hat,new THREE.CylinderGeometry(.03,.03,.012,8).rotateZ(PI/2),0xffd24a,s*.206,-.172,.012,0,0,0,1,{rough:.3})}
   add(H,rope([[.18,.24,.0],[.2,.14,-.04],[.17,.06,-.08],[.19,-.02,-.11]],.007,8,4),0xf1e6d0)}},
 // Waiter: waistcoat, bow tie on one hook, a tray still stuck to the hand, slicked hair, canapé on the shoulder
 {skin:0xaab6a6,w:.97,top:0xeee6d6,sleeve:[.37,.2],cuffs:1,pants:0x4c5578,shoe:0x2b2d3a,bare:-1,h:1.05,head:{big:1,lids:[.4,.15],brow:{c:0x2b2430,r:.009,tilt:-.3},ear:-1,skull:{W:.146,D:.143,top:.49,neck:.86},look:[.35,.3]},
  dress({B,H,S,at,hat,L}){const v=0xa8323e;add(B,sheet(24,4,(u,w)=>{const a=(u*2-1)*(PI-.0),k=Math.round(w*4),hi=mix(.41,.2,bell(a,.55)),lo=-.085-.035*bell(abs(a)-.2,.22),y=mix(lo,hi,k/4);return at(a,y,k===0||k===4?.0:.013)}),v,0,0,0,0,0,0,1,{tint:dirt(-.1,.3)});for(const y of[-.03,.05,.13])ell(B,0xf3c552,...at(.03,y,.018),.013,.013,.007,0,0,0,7,{rough:.25});
   patch(B,at,.62,.2,.16,.018,0xf4ead2,{thick:.02,squareish:1,rough:.8,drips:0,n:12});collar(B,at,0xfaf4e6,.43);
   // bow tie hanging from one side
   const p=at(.03,.405,.03),t=new THREE.Group();t.position.set(...p);t.rotation.set(.1,0,-.42);B.add(t);for(const s of[-1,1])add(t,loft([[0,.016,.014],[.035,.034,.018],[.07,.042,.016]],9,3,{top:.008}),0xe8402f,0,0,0,0,0,-s*PI/2);ell(t,0xc22a22,0,0,-.006,.018,.02,.018,0,0,0,8);
   patch(B,at,-.45,.13,.2,.045,0x7fae3c,{thick:.012,drips:.9,seed:4});
   const hc=0x2b2430;add(H,sheet(18,6,(u,w)=>{const a=u*TAU-PI,lo=abs(a)<1.05?.4-.03*cos(a*2.6):.23;return S.at(a,mix(lo,S.top-.0005,sin(w*PI/2)),[-.004,.012,.017,.018,.017,.016,.015][Math.round(w*6)])}),hc,0,0,0,0,0,0,1,{rough:.32});add(H,rope([S.at(.25,.44,.02),S.at(.05,.41,.034),S.at(-.12,.36,.022)],t=>.017*(1-.6*t),7,5),hc,0,0,0,0,0,0,1,{rough:.32});
   // the tray, stuck to the left hand with a sad canapé
   const g=new THREE.Group();g.position.set(-.02,-.52,-.062);g.rotation.set(PI/2-.12,0,.1);L.add(g);add(g,new THREE.LatheGeometry([[0,0],[.15,0],[.168,.014],[.176,.013],[.156,-.008],[0,-.008]].map(q=>new THREE.Vector2(...q)),15),0xc6ccd6,0,0,0,PI,0,0,1,{rough:.25});for(const[x,z,c]of[[.05,.05,0xe2553e],[-.07,-.03,0x8fbf4a]]){add(g,new THREE.CylinderGeometry(.03,.032,.018,9),0xe2bd7c,x,-.02,z);ell(g,c,x,-.038,z,.018,.014,.018,0,0,0,7)}}},
 // The birthday kid's teacher: bun with a pencil through it, crooked glasses, mint cardigan, party blower still in the mouth
 {skin:0xb9c07e,w:.98,hip:.02,top:0x6fbf98,dressLen:.34,sleeve:[.38,.26],wide:.02,pants:0,shoe:0x8a4a3a,sock:0xe9d9c2,bare:0,h:.97,head:{big:-1,lids:[.2,.42],ear:0,brow:{c:0x8c8a94,r:.009,tilt:.3},skull:{W:.158,D:.15,top:.45,neck:.8},look:[.1,-.4]},
  dress({B,H,S,J,at,hat}){skirt(B,at,0xd9663f,-.09,.34,.2,4,0xf3c98a);add(B,sheet(10,5,(u,v)=>at((u*2-1)*.3*(.35+.75*v),mix(.02,.425,v),.004),{wrap:false}),0xfbeed4);for(const s of[-1,1])add(B,rope([at(s*.1,.0,.008),at(s*.19,.16,.01),at(s*.27,.3,.012),at(s*.4,.43,.014)],.013,10,5),0x8ad3ae);for(const y of[.0,.08])ell(B,0xffd24a,...at(.13,y,.014),.014,.014,.008,0,0,0,7);
   patch(B,at,-.62,.31,.17,.034,0xffffff,{thick:.008,squareish:1,n:14});patch(B,at,-.62,.323,.15,.012,0xd8463c,{thick:.012,squareish:1,n:12});patch(B,at,.75,.16,.26,.05,0x6b3b2a,{thick:.02,drips:1.2,seed:2.2});
   const hc=0xa6a3b4;add(H,sheet(20,6,(u,v)=>{const a=u*TAU-PI,lo=abs(a)<1.3?.375+.022*cos(a*2.4):.2;return S.at(a,mix(lo,S.top-.0005,sin(v*PI/2)),[-.004,.018,.026,.026,.024,.022,.02][Math.round(v*6)])}),hc,0,0,0,0,0,0,1,{tint:(x,y,z)=>.86+.17*sin(Math.atan2(x,z)*11)});ell(hat,hc,0,.045,.07,.078,.07,.074,0,0,0,11,{tint:(x,y,z)=>.85+.18*sin(Math.atan2(x,z)*5+y*6)});
   const w=new THREE.Group();w.position.set(0,.06,.07);w.rotation.set(.2,.3,1.25);hat.add(w);add(w,new THREE.CylinderGeometry(.0125,.0125,.25,6),0xffb52e);add(w,new THREE.ConeGeometry(.0125,.035,6),0xf2d6a8,0,.142,0);add(w,new THREE.CylinderGeometry(.0135,.0135,.03,6),0xf07a9a,0,-.13,0);
   // glasses, one side up, one glass gone; a loose strand
   const z=S.on(0,.29)[2]-.052,q=new THREE.Group();q.position.set(.004,.296,z);q.rotation.z=-.17;H.add(q);for(const s of[-1,1]){add(q,new THREE.TorusGeometry(.066,.0088,5,14),0xc4343e,s*.076,0,abs(s)*.012,0,-s*.2,0,1,{rough:.3});add(q,rope([[s*.14,.01,.03],[s*.168,.0,.11],[s*.17,-.02,.19]],.008,5,4),0xc4343e)}add(q,rope([[-.016,.012,0],[0,.02,-.006],[.016,.012,0]],.008,4,4),0xc4343e);
   // party blower: rolled paper tongue
   const b=new THREE.Group();b.position.set(.05,-.05,-.145);b.rotation.set(-.12,-.25,0);J.add(b);add(b,new THREE.CylinderGeometry(.011,.014,.06,7).rotateX(PI/2),0xffd24a,0,0,-.02);const C=[];for(let i=0;i<=16;i++){const a=-PI/2+i*.62,r=.046*(1-i/19);C.push([0,.046+r*sin(a),-.115-r*cos(a)])}add(b,rope([[0,0,-.045],[0,0,-.08],...C],.0135,20,5,1.6),0x3aa0c8,0,0,0,0,0,0,1,{rough:.4,tint:(x,y,Z)=>sin(Z*260+y*160)>0?1:[1.9,1.45,1.15]})}}
];
/** Paper crown, taped, one spike bent over. */
function crown(G,S,c){const at=(u,v)=>{const a=u*TAU,i=u*7%1,sp=(1-abs(i*2-1)),k=Math.round(v*3),h=.045+.085*sp,out=[0,.004,.004+.012*sp,-.006+.012*sp][k],y=[-.0,-.002,h,h-.004][k],r=.156+y*.12+out*(k%3?1:0)-(k%3?0:.012);return[sin(a)*r,y-(k===3?.0:0)-(k===0?-.0:0),-cos(a)*r]};add(G,sheet(28,3,at),c,.0,-.075,.0,-.1,0,.14,1,{rough:.45,tint:(x,y)=>.85+.3*step(0,.12,y)});for(let i=0;i<7;i+=1){const a=(i+.5)/7*TAU;ell(G,[0xe2483c,0x2f9fb0][i%2],sin(a)*.17,-.052+.018*sin(a+.6)*-.8,-cos(a)*.168,.014,.014,.01,0,-a,0,6)}}
/** Two shirt collar points. */
function collar(B,at,c,y){for(const s of[-1,1])add(B,sheet(6,3,(u,v)=>at(s*(.06+u*1.9),y+.022-(v)*(.055+.05*bell(u-.12,.16)),.012+.012*sin(v*PI)),{wrap:false}),c);add(B,ringOf(at,y+.018,.008,.014,14),c)}
/** A burst lip drawn round the mouth: lipstick or clown paint. */
function lips(H,S,c,grow=0){const P=[...Array(13)].map((_,i)=>{const a=i/12*TAU;return S.on(cos(a)*(.077+grow)+.006,.13+sin(a)*(.05+grow*.7)*(sin(a)>0?1.05:.75),.004)});add(H,rope(P,.011+grow*.3,16,5),c,0,0,0,0,0,0,1,{rough:.4})}
const frizz=q=>{const g=ico(),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.17*sin(x*8+q)*sin(y*8+q*2)+.1*sin(z*13+q);p.setXYZ(i,x*k,y*k,z*k)}g.computeVertexNormals();return smooth(g)};
/** Pompom or a puff of frizzy hair. */
function fuzz(G,p,r,c){add(G,frizz(p[0]*50+p[1]*31),c,...p,p[1]*9,p[0]*9,0,r*1.12,{rough:.95,tint:(x,y,z)=>.86+.16*sin(x*9)*sin(y*9)*sin(z*9)+.1*y})}
/** A torn skirt hanging from the waist, with a paler band near the hem. */
function skirt(B,at,c,y,len,w,q,band){const K=[[y-len+.1,w,w*1.06,-.004],[y-len*.4+.05,w*.88,w*.88,-.004],[y+.08,.175,.15,-.008],[y+.14,.17,.144,-.012]];add(B,loft(K,22,5,{tear:{n:9,amp:.085,q}}),c,0,0,0,0,0,0,1,{tint:(x,Y,z)=>(.8+.22*step(y-len,y,Y))*(.94+.08*sin(Math.atan2(x,z)*9))});if(band){const s=skinOf(K);add(B,ringOf(s,y-len+.15,-.002,.011,16),band)}}
/** The upper half: torso, head, jaw, hat, arms, already hung on each other. Both kinds use it. */
export function upper(l,o={}){const K=chest(l.w,l.b,{hip:l.hip}),at=skinOf(K),B=new THREE.Group(),L=o.look||0,s=l.sleeve;add(B,loft(K,17,7,{open:3,tear:o.cut?{n:9,amp:.09,q:L}:null}),l.top,0,0,0,0,0,0,1,{tint:dirt(-.1,.3)});
 const {head:H,jaw:J,S}=headOf({...l.head,skin:l.skin});H.position.set(0,.435,-.1);H.userData.on='body';H.rotation.set(o.nod??-.1,0,(L%2?1:-1)*.09);B.add(H);const hat=new THREE.Group();hat.position.set(S.X(S.top),S.top-.02,0);hat.userData.on='head';H.add(hat);
 const A={};for(const[q,n]of[[-1,'armL'],[1,'armR']]){const i=q<0?0:1,a=A[n]=arm(q,{skin:l.skin,c:s[i]?l.top:0,len:s[i],wide:l.wide,cuff:l.cuffs&&i===0?0xffffff:0,seam:!l.cuffs&&i===L%2,L:o.arm||l.arm});a.position.set(q*(.168*(l.w||1)+.012),.36+(i===L%2?.018:-.008),-.055);a.userData.on='body';B.add(a);if(!s[i])add(a,ico(),l.skin,0,.0,0,0,0,0,[.058,.055,.058])}
 add(B,ringOf(at,.452,.004,.017,12),l.rib||tone(l.top,.8));
 // where the toy is coming apart: a sewn scar over the forehead, stuffing at one shoulder and out of the side
 const e=l.head.big||1;seam(H,S.at,l.scar||[[-e*.98,.235],[-e*.78,.175],[-e*.74,.1]],4,INK,.019);const r=L%2?-1:1;fluff(B,r*(.168*(l.w||1)-.0),.415,-.045,.05,4,L);const hole=[r*.95,.1];patch(B,at,...hole,.3,.065,tone(l.top,.45),{thick:.004,drips:0,seed:L,n:10});const f=at(hole[0],hole[1],.008);fluff(B,...f,.046,4,L+2);
 l.dress?.({B,H,J,S,at,hat,L:o.cut?new THREE.Group():A.armL,R:A.armR});return{B,H,J,S,hat,at,...A}}
export {LOOKS,ringOf,ico,oct};
const K0={id:'guest',name:'Party guest',hp:1,damage:1,tickets:1,speed:[2.2,7.4],height:1.65,radius:.38,reach:1.5,swing:.9,first:1,weight:()=>1,looks:LOOKS.length,names:['Uncle','Aunt','Clown','Teenager','Waiter','Teacher'],skins:LOOKS.map(l=>l.skin),
 build(k,look=0){const i=((look|0)%LOOKS.length+LOOKS.length)%LOOKS.length,l=LOOKS[i],root=new THREE.Group(),u=upper(l,{look:i}),P={body:u.B,head:u.H,jaw:u.J,hat:u.hat,armL:u.armL,armR:u.armR};u.B.position.y=HIP;root.add(u.B);
  if(l.pants)add(u.B,loft([[-.1,.158*(l.w||1),.125*(l.w||1)],[-.04,.162*(l.w||1)+.02*(l.b||0),.136*(l.w||1)+.03*(l.b||0),-.004-.02*(l.b||0)]],16,1,{low:.05}),l.pants);
  for(const[s,n]of[[-1,'legL'],[1,'legR']]){const g=P[n]=leg(s,HIP,{skin:l.skin,c:l.pants,len:l.cuff?.5:s<0?.5:.4,wide:l.legWide,cuff:l.cuff,knee:s>0?l.knee:0,shoe:l.shoe,big:l.big,lace:l.lace,sock:l.sock,bare:l.bare===s});g.position.set(s*.085,HIP,.004);root.add(g)}
  if(l.h)root.scale.setScalar(l.h);return{root,parts:P}},
 // jaw chatters and drops for the bite, whatever sits on the head lags behind the step, and a skirt allows only short steps
 pose(P,s){const w=s.seed*9||0,a=s.attack>=0?sin(min(1,s.attack/.45)*PI):0;if((s.look===1||s.look===5)&&s.dead<0&&P.legL&&P.legR){P.legL.r.x*=.62;P.legR.r.x*=.62}if(P.jaw){P.jaw.r.x+=-.1-.1*abs(sin(s.t*2.3+w))-.55*a-(s.flinch||0)*.3;P.jaw.r.z+=.06*sin(s.t*1.7+w)}if(P.hat){P.hat.r.x+=.05*sin((s.step||0)*2-.8)+(s.flinch||0)*-.25;P.hat.r.z+=.06*sin((s.step||0)-.7)}}};
/** For view.html?kind=obj&fn=lineup: the six guests shuffling, with three of our people among them. Can you tell them apart when they are tiny? */
export async function lineup(k,arg){const g=new THREE.Group(),Person=(await import('../../../characters/Person.js')).default,L=arg?arg.split(''):[0,'p',1,2,'p',3,4,'p',5];L.forEach((n,i)=>{const b=n==='p'?Person.build({team:0x2f8bff}):K0.build(k,+n);if(n!=='p'){const P=b.parts,q=n*1.3;P.armL.rotation.set(1.45+.1*sin(q),0,-.12);P.armR.rotation.set(1.2+.2*cos(q),0,.1);P.legL.rotation.x=.4*sin(q);P.legR.rotation.x=-.4*sin(q);P.head.rotation.z+=.2*cos(q*2);P.jaw.rotation.x-=.3}b.root.position.x=(i-(L.length-1)/2)*.85;b.root.rotation.y=-.1*b.root.position.x*.4;g.add(b.root)});return g}
export default K0;
