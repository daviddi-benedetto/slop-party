// War Hammer: a hand-forged iron maul with fat brass bands, a wooden shaft and a stitched leather grip. Three brass arrows on its cheeks light up
// one by one as you heave it up; when it lands they flare, and the striking plate is rammed back into the head on its brass plunger and springs out again.
import {bus} from '../util.js';import {playFn} from '../audio.js';
const TAU=Math.PI*2,H=Math.PI/2,ZH=-.335,OUT=.017,sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};   // ZH = where the head sits on the shaft, OUT = how far the plate stands off
let tex=null;
/** Hammer dents for the iron, grain for the wood, pores for the leather. Made once. */
function paint(k){if(tex)return tex;let n=7;const R=()=>(n=(n*16807)%2147483647)/2147483647,wrap=(g,w,h,x,y,r,f)=>{for(const a of[-w,0,w])for(const b of[-h,0,h])if(x+a>-r&&x+a<w+r&&y+b>-r&&y+b<h+r)f(x+a,y+b)};
 const dents=k.canvasTex(256,256,(g,w,h)=>{g.fillStyle='#909090';g.fillRect(0,0,w,h);for(let i=0;i<95;i++){const r=16+R()*26,x=R()*w,y=R()*h,d=.25+R()*.4;wrap(g,w,h,x,y,r,(X,Y)=>{const q=g.createRadialGradient(X,Y,0,X,Y,r);q.addColorStop(0,`rgba(30,30,30,${d})`);q.addColorStop(.72,`rgba(80,80,80,${d*.55})`);q.addColorStop(.88,`rgba(225,225,225,${d*.4})`);q.addColorStop(1,'rgba(150,150,150,0)');g.fillStyle=q;g.beginPath();g.arc(X,Y,r,0,TAU);g.fill()})}},{linear:true,repeat:[1,1]});
 const wood=k.canvasTex(256,256,(g,w,h)=>{g.fillStyle='#a5683a';g.fillRect(0,0,w,h);for(let i=0;i<70;i++){const x=R()*w,a=2+R()*5,p=R()*6;g.strokeStyle=R()<.6?`rgba(88,46,20,${.15+R()*.3})`:`rgba(226,164,104,${.12+R()*.25})`;g.lineWidth=1+R()*4;for(const o of[-w,0,w]){g.beginPath();for(let y=0;y<=h;y+=8)g.lineTo(x+o+Math.sin(y/h*TAU+p)*a,y);g.stroke()}}},{repeat:[1,1]});
 return tex={dents,wood}}
/** A rounded-square body swept along Y. rows = [half width, y, wear 0..1, flat?]; wear paints bare metal on the edges that would really rub off. */
function loft(k,rows,dark,light,n=5,N=48){const {THREE}=k,P=[],U=[],K=[],I=[],d=new THREE.Color(dark),l=new THREE.Color(light),c=new THREE.Color(),W=N+1;
 let len=0,ph=0,py=rows[0][1];for(const[h,y,w=0,flat]of rows){len+=Math.hypot(h-ph,y-py);ph=h;py=y;for(let j=0;j<=N;j++){const a=j/N*TAU,x=Math.cos(a),z=Math.sin(a),r=h/Math.pow(Math.abs(x)**n+Math.abs(z)**n,1/n),X=r*x,Z=r*z;P.push(X,y,Z);flat?U.push(X*9,Z*9):U.push(j/N*4,len*8);
  c.copy(d).lerp(l,Math.min(1,w*(.75+.25*Math.sin(a*7+y*90))+.3*Math.abs(Math.sin(a*2))**14));K.push(c.r,c.g,c.b)}}
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<N;j++){const a=i*W+j,b=a+1,e=a+W;I.push(a,e,b,b,e,e+1)}
 return finish(THREE,P,U,K,I,W)}
/** Leather strip wound round an oval grip along Z: every turn overlaps the last one. */
function wrap(k,z0,z1,turns,rx,ry){const {THREE}=k,N=30,M=turns*9,P=[],U=[],K=[],I=[],W=N+1,d=new THREE.Color(0x4a2413),l=new THREE.Color(0xa4592c),c=new THREE.Color();
 for(let i=0;i<=M;i++)for(let j=0;j<=N;j++){const f=i/M,a=j/N*TAU,q=(((f*turns-j/N)%1)+1)%1,lift=.0052*(q<.14?sm(0,.14,q):1-.75*(q-.14)/.86),b=1+.07*Math.sin(f*Math.PI);
  P.push(Math.cos(a)*(rx*b+lift),Math.sin(a)*(ry*b+lift),z0+(z1-z0)*f);U.push(j/N*2,f*4);c.copy(d).lerp(l,q<.14?q/.14*.75:.95-.55*q);K.push(c.r,c.g,c.b)}
 for(let i=0;i<M;i++)for(let j=0;j<N;j++){const a=i*W+j,b=a+1,e=a+W;I.push(a,e,b,b,e,e+1)}
 return finish(THREE,P,U,K,I,W)}
function finish(THREE,P,U,K,I,W){const g=new THREE.BufferGeometry(),F=(n,a,s)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,s));F('position',P,3);F('uv',U,2);F('color',K,3);g.setIndex(I);g.computeVertexNormals();
 const n=g.attributes.normal;for(let i=0;i<n.count;i+=W){const e=i+W-1,x=n.getX(i)+n.getX(e),y=n.getY(i)+n.getY(e),z=n.getZ(i)+n.getZ(e),L=Math.hypot(x,y,z)||1;n.setXYZ(i,x/L,y/L,z/L);n.setXYZ(e,x/L,y/L,z/L)}return g}   // hide the seam

/** The BONK: rings when it really lands (the blast event), so a swing at thin air stays a whoosh. */
let rang=0;
const bonk=v=>v.thump(1,92,.3).noise({type:'lowpass',f:2600,f2:240,t:.11,g:.6}).tone({type:'square',f:236,f2:148,t:.13,g:.32,lp:1300,drive:.4}).tone({type:'triangle',f:392,f2:372,t:.5,g:.24})
 .tone({f:1043,f2:1030,t:.75,g:.1}).tone({f:1716,t:.5,g:.06}).tone({f:2790,t:.26,g:.045}).noise({f:3800,f2:900,q:2,t:.05,g:.3,delay:.05}).noise({type:'lowpass',f:420,f2:90,t:.42,g:.3,delay:.04,a:.02});
bus.on('explode',e=>{if(e.def?.id!=='WarHammer')return;const n=performance.now();if(n-rang<70)return;rang=n;playFn(bonk,{pos:e.a?.isMe?null:e.pos,vol:.85})});

export default {id:'WarHammer',name:'War Hammer',desc:'Massive overhead BONK\naim to block, time it to bat shots back',tier:3,cls:'melee',
 auto:false,aim:'zoom',recoil:[0,0],rpm:88,damage:150,head:1,mag:1,reload:1,equip:.3,spread:0,pellets:1,knock:3,range:2.5,move:1.1,
 proj:{kind:'melee',color:0xffb52e,explode:2.4},melee:{reach:2.5,arc:80,time:0.68,style:'slam'},
 hip:[.4,-.315,-.45],hipRot:[.82,.2,-.86],adsDist:.4,zoom:.86,kick:2.6,
 build(k){const {C,THREE,rbox,cyl,ball,torus,extrude,lathe,mesh,matte,mat,bake}=k,T=paint(k),g=new THREE.Group(),s=new THREE.Group(),DK=0x1b1e27,LT=0x8c94a6;
  const iron=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.55,bumpMap:T.dents,bumpScale:1.7}),brass=mat(0xf0ac38,{rough:.27,metal:.78}),wood=new THREE.MeshStandardMaterial({map:T.wood,roughness:.5}),
   hide=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.72}),edge=mat(0x3a3f4d,{rough:.38,metal:.6}),cream=matte(C.cream),red=matte(0xd62a20);
  const body=(rows,m,y=0)=>mesh(loft(k,rows,m===iron?DK:0xffffff,m===iron?LT:0xffffff),m,0,y,ZH),turn=(p,m,n=30,x=1,y=1)=>mesh(lathe(p,n).rotateX(-H),m,0,0,0,0,0,0,[x,y,1]);
  const plain=o=>{o.geometry.deleteAttribute('color');return o};
  // head: one forged piece, pinched at the waist, a big flat front and a stepped blunt back
  s.add(body([[0,-.094,0,1],[.058,-.094,.1,1],[.065,-.0925,.8],[.068,-.088,.5],[.0685,-.082,0],[.0685,-.054,0],[.066,-.046,.55],[.0585,-.037,0],[.056,-.02,0],[.056,.02,0],[.0585,.037,0],[.066,.046,.55],[.0685,.054,0],[.0685,.084,0],[.0675,.09,.5],[.064,.0945,.9],[.057,.097,.2],[.053,.1,0],[.05,.117,0],[.048,.1225,.6],[.043,.1265,.8],[.034,.128,.1,1],[0,.129,0,1]],iron));
  const band=[[.064,-.0105],[.0725,-.0098],[.0755,-.007],[.0762,-.003],[.0762,.003],[.0755,.007],[.0725,.0098],[.064,.0105]];
  for(const y of[-.07,.07]){s.add(plain(body(band,brass,y)));for(const x of[-1,1])for(const q of[-.044,.044])s.add(mesh(ball(.0085,12),brass,x*.0765,y,ZH+q,0,0,0,[.7,1,1]),mesh(ball(.0085,12),brass,q,y,ZH+x*.0765,0,0,0,[1,1,.7]))}
  s.add(mesh(cyl(.02,.026,.012,28),brass,0,.133,ZH),mesh(ball(.0165,18),brass,0,.139,ZH,0,0,0,[1,.75,1]));
  // cheeks: a brass frame round three inlaid arrows that point at whoever is about to get it
  const rr=(w,h,r,S)=>{S.moveTo(-w+r,-h);S.lineTo(w-r,-h);S.quadraticCurveTo(w,-h,w,-h+r);S.lineTo(w,h-r);S.quadraticCurveTo(w,h,w-r,h);S.lineTo(-w+r,h);S.quadraticCurveTo(-w,h,-w,h-r);S.lineTo(-w,-h+r);S.quadraticCurveTo(-w,-h,-w+r,-h);return S};
  const fr=rr(.0455,.042,.013,new THREE.Shape());fr.holes.push(rr(.0365,.033,.008,new THREE.Path()));const frame=extrude(fr,.008,.0022,2),arrow=extrude([[-.0285,.0145],[-.0285,.0045],[0,-.0095],[.0285,.0045],[.0285,.0145],[0,.0005]],.008,.0018,2),arrows=[0,1,2].map(()=>new THREE.Group());
  for(const x of[-1,1]){s.add(mesh(frame,edge,x*.0605,0,ZH,0,x*H));for(let i=0;i<3;i++)arrows[i].add(mesh(arrow,brass,x*.0585,.0185-i*.0195,ZH,0,x*H))}
  // the shaft goes right through: brass acorn on top, a flared socket and riveted straps below
  s.add(turn([[.0295,-.008],[.0295,0],[.028,.004],[.0205,.006],[.0205,.012],[.017,.02],[.008,.0265],[0,.028]].map(p=>[p[0],p[1]-ZH+.0585]),brass));
  s.add(turn([[.0225,-.082],[.0275,-.08],[.0285,-.076],[.0275,-.071],[.0255,-.066],[.027,-.03],[.034,-.012],[.041,-.004],[.042,.004]].map(p=>[p[0],p[1]-ZH-.056]),brass,30,.95,1.12));
  s.add(turn([[.0185,.06],[.0175,.12],[.0185,.2],[.0205,.26],[.0205,.3]],wood,24,1,1.22));
  for(const x of[-1,1]){s.add(mesh(rbox(.007,.02,.1,.0034,2),brass,x*.0205,0,-.158));for(const z of[-.124,-.15])s.add(mesh(ball(.0056,10),brass,x*.0245,0,z,0,0,0,[.7,1,1]))}
  // grip: wound leather, cream stitches along the seam, brass ferrules and an iron pommel
  const z0=.118,z1=-.066,TN=6;s.add(mesh(wrap(k,z0,z1,TN,.0195,.0245),hide));
  for(let i=5;i<TN*11-5;i++){const f=i/(TN*11),a=f*TN*TAU-.24*TAU,b=1+.07*Math.sin(f*Math.PI),st=mesh(cyl(.0011,.0011,.0075,5),cream,Math.cos(a)*(.0195*b+.0049),Math.sin(a)*(.0245*b+.0049),z0+(z1-z0)*f);st.rotation.set(H,0,0);s.add(st)}
  s.add(turn([[.021,.06],[.0275,.0615],[.029,.066],[.0275,.0705],[.0235,.074],[.0245,.079],[.0225,.083],[.017,.084]],brass,28,1,1.18),turn([[.02,-.128],[.0275,-.126],[.029,-.121],[.0275,-.116],[.021,-.114]],brass,28,1,1.18));
  const pom=mesh(loft(k,[[0,-.021,0,1],[.016,-.0205,.5],[.0235,-.016,.7],[.028,-.007,.1],[.028,.005,.1],[.0235,.014,.7],[.016,.0165,.3],[0,.017,0,1]],DK,LT,3.2,32),iron,0,0,.143,H);s.add(pom,mesh(cyl(.0135,.016,.007,20),brass,0,0,.165,H));
  // red leather tied under the head; its two tails hang loose and swing for real
  for(let i=0;i<3;i++)s.add(mesh(torus(.0225,.0048,24),red,0,0,-.186-i*.0078,.05*(i-1),0,0,[1,1.2,1]));s.add(mesh(rbox(.016,.024,.026,.007,3),red,-.0275,.004,-.194,.3));
  const tails=[[.118,.0155],[.09,.0135]].map(([L,w],i)=>{const P=[],n=8,cut=.011;for(let j=0;j<=n;j++)P.push([-w*(.62+.38*j/n)+.004*Math.sin(j/n*4+i*2),-L*j/n]);P.push([.004*Math.sin(4+i*2),-L+cut]);for(let j=n;j>=0;j--)P.push([w*(.62+.38*j/n)+.004*Math.sin(j/n*4+i*2),-L*j/n]);
   const m=mesh(extrude(P,.003,.0012,1),red,-.034,.006-i*.008,-.19-i*.008);g.add(m);return{m,L,r:new THREE.Vector3(0,-1,0),w:new THREE.Vector3()}});
  g.add(bake(s));
  const heat=arrows.map(a=>{const b=bake(a).children[0],m=b.material=brass.clone();m.emissive=new THREE.Color(0xff6a12);m.emissiveIntensity=0;g.add(b);return m});
  // the striking plate on its plunger, with a hot ring you only see in the gap
  const plate=new THREE.Group(),p=new THREE.Group();p.add(mesh(loft(k,[[0,-.0965,0,1],[.066,-.0965,0,1],[.073,-.099,.8],[.0765,-.104,.5],[.0775,-.11,0],[.0775,-.126,0],[.0765,-.1315,.6],[.072,-.137,.95],[.06,-.1395,.25,1],[.03,-.1415,.1,1],[0,-.142,0,1]],DK,LT),iron,0,0,ZH),
   mesh(torus(.043,.0048,36),brass,0,-.1405,ZH,H),mesh(ball(.017,20),brass,0,-.14,ZH,0,0,0,[1,.4,1]),mesh(cyl(.05,.05,.03,32),brass,0,-.088,ZH));for(let i=0;i<4;i++){const a=i*H+H/2;p.add(mesh(ball(.0085,10),brass,Math.cos(a)*.079,-.1385,ZH+Math.sin(a)*.079*.98,0,0,0,[.9,.45,.9]))}
  plate.add(bake(p));plate.position.y=-OUT;g.add(plate);
  const V=THREE.Vector3;g.userData.muzzle=new V(0,-.1,ZH);g.userData.sight=new V(0,.17,0);
  g.userData.fx={tails,heat,plate,last:-1,was:0,arm:-1,fall:false,charge:0,flash:0,hot:0,ram:0,ramV:0,ready:0,y:0,p:new V(),o:new V(),pv:new V(),v0:new V(),a:new V(),d:new V(),dn:new V(0,-1,0),q:new THREE.Quaternion()};return g},
 anim(g,s,dt){const f=g.userData.fx;if(!f?.heat)return;const gap=s.t-f.last,fresh=f.last<0||gap>.35||gap<0;f.last=s.t;dt=Math.min(dt||.016,.05);
  g.updateWorldMatrix(true,false);const e=g.matrixWorld.elements,y=-e[9]/Math.hypot(e[8],e[9],e[10]),vy=fresh?0:(y-f.y)/dt;f.y=y;                       // y = how high the head points
  if(fresh){f.ready=0;f.arm=-1;f.charge=0;if(s.fire>.5){f.flash=1;f.ram=1}}
  else if(s.fire>f.was+.2){f.arm=0;f.fall=false}f.was=s.fire;f.ready=Math.min(1.6,f.ready+dt*3.2);
  // heave: the arrows fill up. Landing = the head was falling fast and has just stopped, whatever the swing speed is
  if(f.arm>=0){f.arm+=dt;f.charge=Math.min(1,f.charge+dt*5.5);if(vy<-4)f.fall=true;if(f.fall&&vy>-1.5||f.arm>.75){if(f.fall){f.flash=1;f.hot=Math.min(1,f.hot+.34);f.ramV=26}f.arm=-1;f.charge=0}}
  else f.charge=Math.max(0,f.charge-dt*4);
  f.flash*=Math.exp(-dt*6.5);f.hot=Math.max(0,f.hot-dt*.22);
  f.ramV+=(-f.ram*420-f.ramV*15)*dt;f.ram+=f.ramV*dt;if(f.ram>1){f.ram=1;f.ramV*=-.25}f.plate.position.y=-OUT*(1-Math.max(-.35,f.ram));   // rammed in, springs out, overshoots
  for(let i=0;i<3;i++){const run=Math.max(0,1-Math.abs(f.ready*3-.6-i)*1.1);f.heat[i].emissiveIntensity=sm(i*.3,i*.3+.3,f.charge)*1.5+f.flash*3.2+f.hot*(.55+.12*Math.sin(s.t*5+i*1.7))+run*1.1}
  // the two leather tails: pendulums in world space, so turning, jumping and slamming throw them about
  f.p.copy(f.tails[0].m.position).applyMatrix4(g.matrixWorld);if(fresh||f.p.distanceToSquared(f.o)>4){f.o.copy(f.p);f.v0.set(0,0,0);for(const t of f.tails){t.r.set(0,-1,0);t.w.set(0,0,0)}}
  f.pv.subVectors(f.p,f.o).divideScalar(dt);f.o.copy(f.p);f.a.subVectors(f.pv,f.v0).divideScalar(dt).clampLength(0,60);f.v0.copy(f.pv);g.getWorldQuaternion(f.q).invert();
  for(let i=0;i<2;i++){const t=f.tails[i];t.w.addScaledVector(f.a,-dt*(.42/t.L));t.w.y-=9.8*dt*(.85/t.L);t.w.multiplyScalar(Math.exp(-dt*(3.6+i)));t.w.addScaledVector(t.r,-t.w.dot(t.r)).clampLength(0,15);
   t.r.addScaledVector(t.w,dt).normalize();f.d.copy(t.r).applyQuaternion(f.q);t.m.quaternion.setFromUnitVectors(f.dn,f.d)}},
 fire(v){v.noise({f:240,f2:900,q:1.1,t:.36,g:.5,a:.2}).tone({type:'sawtooth',f:58,f2:104,t:.32,g:.3,a:.16,lp:420,drive:.3}).noise({f:620,f2:190,q:5,t:.12,g:.24,a:.02})          // the heave: air, weight, creaking leather
   .noise({f:700,f2:2300,q:1.4,t:.16,g:.4,delay:.17,a:.1}).tone({type:'triangle',f:210,f2:96,t:.15,g:.2,delay:.18,a:.06}).tone({f:1043,t:.2,g:.02,delay:.05,a:.05})}};
