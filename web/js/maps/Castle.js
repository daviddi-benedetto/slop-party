// Castle: golden hour. The old yard: a keep you can run through (stairs, bridges, roof), battlement walk all round, two roofed towers, a market. South of it, over a moat you can run through: the tournament yard
// (jousting lane, royal stand, stables and smithy with roofs to run on, hedge garden, catapult). Ways between them: drawbridge, breach, stone bridge, plank to the stable roof, catapult.
import {THREE,C,mat,matte,plastic,metal,glow,mesh,group,rbox,cyl,ball,cone,lathe,torus,extrude,tube,canvasTex,bake} from './lean.js';
import {rng,bus} from '../util.js';import {G} from '../game/state.js';import {ivy,ivyProto,tuft} from './extras.js';
const PI=Math.PI,X=19,Z=16.5,OX=23,OZ=20,W=4,R=7.6;     // courtyard half size, outer half size, walkway height, roof height
const YX=23,Y0=25,Y1=45,YW=3;                                // tournament yard: half width, first and last z, thickness of its wall
// Toys that answer: each knows where it is and what to do when a shot, a blast or a passing toy reaches it.
let toys=[],home=null;const tell=(p,k,e)=>{if(G.level===home)for(const t of toys)t.hit(p,k,e)};bus.on('impact',e=>e.pos&&tell(e.pos,0,e));bus.on('explode',e=>e.pos&&tell(e.pos,e.r||2,e));bus.on('pad',e=>{if(G.level===home)for(const t of toys)t.pad?.(e.pad)});
const sound=(pos,f,life=2)=>import('../audio.js').then(a=>a.playFn(f,{pos,vol:.8,life})).catch(()=>{}),stars=(pos,n)=>import('../fx/particles.js').then(p=>p.burst({pos,n,kind:'star',colors:[0xffd23e,0xfff1d6,0xff7a4a],size:.16,speed:4,spread:1,life:.7,gravity:5,glow:1.6})).catch(()=>{}),bits=(kind,pos,n,colors,o={})=>import('../fx/particles.js').then(p=>p.burst({kind,pos,n,colors,...o})).catch(()=>{});
export default {id:'Castle',name:'Castle',blurb:'Storm the keep, slide off the roof.',bot:5,
 sky:{top:0x3f8fd8,horizon:0xffdfb0,ground:0xa08a58,sun:{az:38,el:31,color:0xffd597,intensity:3.5},fog:{color:0xffdcb2,near:60,far:330},ambient:1.1,clouds:.55,hemi:{top:0x6aa4ff,ground:0x8398bc,k:1.08}},
 build(L){home=L;toys=[];const S=L.surface,r=rng(7),
  stone=S('stone',0xecd3a4),stone2=S('stone',0xd2b184),trim=S('stone',0xfff0d0),cobble=S('cobble',0xd9c3a0),flag=S('tiles',0xf0dcb8),wood=S('planks',C.wood),dark=S('woodboard',C.darkwood),
  tile=S('rooftile',0x3b7fc4),grass=S('grass',0xf6ffe0),iron=metal(0x59606c),brass=metal(C.gold),red=S('fabric',0xe0483b),cream=matte(C.cream),leaf=matte(0x6fae3c),leaf2=matte(0x93c047),straw=new THREE.MeshStandardMaterial({roughness:.95,map:canvasTex(256,256,(g,w,h)=>{g.fillStyle='#d9a441';g.fillRect(0,0,w,h);const q=rng(5);for(let i=0;i<900;i++){g.strokeStyle=['#f2cd6b','#b9802c','#ffe296','#cf9436'][i&3];g.lineWidth=1.5+q()*2.5;const x=q()*w,y=q()*h;g.beginPath();g.moveTo(x,y);g.lineTo(x+(q()-.5)*70,y+(q()-.5)*16);g.stroke()}})}),twine=matte(0x8a5a2c);
  const N={},put=(k,x,y,z,ry=0,s=1)=>(N[k]||=[]).push([x,y,z,ry,s]);                       // instanced props, placed at the end
  // trim that is only seen, never touched: one bevel step, uvs in metres
  const deco=(x,y,z,w,h,d,m,o={})=>{const g=o.r===0?new THREE.BoxGeometry(w,h,d):rbox(w,h,d,o.r??.05,1),q=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;for(let i=0;i<q.count;i++){const a=Math.abs(n.getX(i)),b=Math.abs(n.getY(i)),c=Math.abs(n.getZ(i));b>=a&&b>=c?u.setXY(i,q.getX(i)+x,q.getZ(i)+z):a>=c?u.setXY(i,q.getZ(i)+z,q.getY(i)+y):u.setXY(i,q.getX(i)+x,q.getY(i)+y)}const e=mesh(g,m,x,y+h/2,z,o.rx||0,o.ry||0,o.rz||0);L.group.add(e);return e};
  // stairs with a clean masonry side instead of a stack of blocks
  const steps=(x,y,z,w,run,h,m,ry=0,side=stone)=>{L.stairs(x,y,z,w,run,h,m,{ry});L.ramp(x,y,z,w+.14,run-.01,h-.2,side,{ry,collide:false})};
  // copies of one baked thing that move by themselves: two or three draw calls for all of them
  const moving=(g,n,room=1)=>{const I=bake(g).children.map(m=>{const i=new THREE.InstancedMesh(m.geometry,m.material,n);i.castShadow=i.receiveShadow=true;L.dynamic.add(i);return i});return{set(i,M){for(const q of I){q.setMatrixAt(i,M);q.instanceMatrix.needsUpdate=true}},done(){for(const q of I){q.computeBoundingSphere();q.boundingSphere.radius+=room}}}};
  // uneven stones along the seam between two grounds
  const kerb=(x0,z0,x1,z1)=>{const l=Math.hypot(x1-x0,z1-z0),n=Math.round(l/.56),a=Math.atan2(z1-z0,x1-x0);for(let i=0;i<n;i++){const k=(i+.5)/n;put('kerb',x0+(x1-x0)*k+(r()-.5)*.1,-.035-r()*.03,z0+(z1-z0)*k+(r()-.5)*.1,-a+(r()-.5)*.28,.85+r()*.35)}};
  const look=(x,y,z,tx,tz)=>L.spawn(x,y,z,Math.atan2(x-tx,z-tz));

  /* ---- builders ---- */
  // Wall with arched openings (real arches, framed with cut stones). ops: [world coord along the wall, width, height, sill]
  const arches=(cx,y,cz,len,h,t,alongZ,m,ops=[],o={})=>{const ry=alongZ?PI/2:0,G=new THREE.Group();G.position.set(cx,y,cz);G.rotation.y=ry;
   const q=ops.map(([c,w,oh,s=0])=>({c:alongZ?cz-c:c-cx,w,oh,s,rise:w*(o.rise??.36)})).sort((a,b)=>a.c-b.c),sh=new THREE.Shape();sh.moveTo(-len/2,0);
   const arc=p=>{const a=[];for(let i=0;i<=12;i++){const k=PI-i/12*PI;a.push([p.c+Math.cos(k)*p.w/2,p.oh-p.rise+Math.sin(k)*p.rise])}return a};
   for(const p of q)if(!p.s){sh.lineTo(p.c-p.w/2,0);for(const a of arc(p))sh.lineTo(...a);sh.lineTo(p.c+p.w/2,0)}
   sh.lineTo(len/2,0);sh.lineTo(len/2,h);sh.lineTo(-len/2,h);
   for(const p of q)if(p.s){const H=new THREE.Path();H.moveTo(p.c-p.w/2,p.s);for(const a of arc(p))H.lineTo(...a);H.lineTo(p.c+p.w/2,p.s);H.closePath();sh.holes.push(H)}
   const g=new THREE.ExtrudeGeometry(sh,{depth:t,bevelEnabled:false});g.translate(0,0,-t/2);{const q=g.attributes.position,N=g.attributes.normal,u=g.attributes.uv;for(let i=0;i<q.count;i++)if(Math.abs(N.getZ(i))<.5)u.setXY(i,q.getZ(i),Math.abs(N.getX(i))>Math.abs(N.getY(i))*.6?q.getY(i):q.getX(i))}G.add(mesh(g,m));   // courses run the right way round inside the arch
   for(const p of q){const n=Math.max(5,Math.round(p.w*2.6)|1),T=t>1.2?.62:t+.18,zs=t>1.2?[-t/2+.22,t/2-.22]:[0],sp=p.oh-p.rise;
    for(let i=0;i<n;i++){const a=(i+.5)/n*PI,key=i===(n>>1);for(const zz of zs)G.add(mesh(rbox(key?.5:.36,p.w*1.32/n,T+(key?.1:0),.04,1),trim,p.c+Math.cos(a)*(p.w/2+.15),sp+Math.sin(a)*(p.rise+.15),zz,0,0,Math.atan2(Math.sin(a)*p.w/2,Math.cos(a)*p.rise)))}
    for(const s of[-1,1])for(let k=0,yy=p.s;yy<sp-.1;k++){const hh=Math.min(.46,sp-yy),ww=k%2?.3:.48;for(const zz of zs)G.add(mesh(rbox(ww,hh-.02,T,.04,1),trim,p.c+s*(p.w/2+ww/2-.01),yy+hh/2,zz));yy+=hh}
    if(p.s)G.add(mesh(rbox(p.w+.6,.16,T+.12,.05,1),trim,p.c,p.s-.07,0))}
   L.group.add(G);
   const b=(a,c,y0,y1)=>{if(c-a<.02||y1-y0<.02)return;const l=(a+c)/2;L.block(cx+(alongZ?0:l),y+y0,cz-(alongZ?l:0),alongZ?t:c-a,y1-y0,alongZ?c-a:t)};
   let at=-len/2;for(const p of q){b(at,p.c-p.w/2,0,h);b(p.c-p.w/2,p.c+p.w/2,p.oh,h);if(p.s)b(p.c-p.w/2,p.c+p.w/2,0,p.s);at=p.c+p.w/2}b(at,len/2,0,h);
   for(const p of q)if(!p.s&&p.rise>1){const c=p.w/2,sp=p.oh-p.rise;let x=0;for(const k of[.06,.17,.34,.55]){const y=sp+p.rise*Math.sqrt(1-(1-k)*(1-k));b(p.c-c+x,p.c-c+c*k,y,p.oh);b(p.c+c-c*k,p.c+c-x,y,p.oh);x=c*k}}};   // the shoulders of big arches are stone, not air
  // Low parapet with merlons from (x0,z0) to (x1,z1) at height y; gap(p) skips
  const parapet=(x0,z0,x1,z1,y,o={})=>{const l=Math.hypot(x1-x0,z1-z0),az=Math.abs(z1-z0)>.1,n=Math.max(1,Math.round(l/1.5));L.box((x0+x1)/2,y,(z0+z1)/2,az?.42:l,.62,az?l:.42,stone,{r:.04});
   deco((x0+x1)/2,y+.6,(z0+z1)/2,az?.56:l,.1,az?l:.56,trim);for(let i=0;i<n;i++){const k=(i+.5)/n,x=x0+(x1-x0)*k,z=z0+(z1-z0)*k;put('merlon',x,y+.68,z,az?PI/2:0);L.block(x,y+.6,z,az?.42:.86,.72,az?.86:.42)}};
  const shingles=(R0,h,n=9,seg=28)=>{const p=[];for(let i=0;i<n;i++){const f=t=>R0*Math.pow(1-t,1.18)*(1-.12*Math.sin(t*PI)),a=i/n,b=(i+1)/n;p.push([f(a)+.1,h*a-.05],[f(a)+.1,h*a+.05],[Math.max(.04,f(b)),h*b])}
   const g=lathe([[.05,-.05],...p],seg),u=g.attributes.uv,q=g.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*R0*6.28,q.getY(i)*1.2);return g};
  const spire=(x,y,z,R0,h)=>{const g=group(mesh(shingles(R0,h),tile),mesh(ball(.2,14),brass,0,h+.12,0),mesh(cyl(.05,.05,1.5,8),brass,0,h+.8,0));L.add(g,x,y,z);L._col(new THREE.CylinderGeometry(.1,R0,h,12),new THREE.Matrix4().makeTranslation(x,y+h/2,z))};
  const ring=(x,y,z,R0,h,m=trim)=>{L.cyl(x,y,z,R0,h,m,{collide:false,n:32})};
  // Row of corbels carrying an overhang
  const corbels=(x0,z0,x1,z1,y,ry)=>{const n=Math.round(Math.hypot(x1-x0,z1-z0)/.95);for(let i=0;i<=n;i++)put('corbel',x0+(x1-x0)*i/n,y,z0+(z1-z0)*i/n,ry)};
  // Bricks standing proud of plain walls: hand-laid look. nx,nz = outward normal
  const holes=[];                                                                          // [axis 'x'|'z', plane, from, to, y0, y1]: windows and doors no brick may hang in
  const clear=(x,y,z,ry)=>!holes.some(([a,f,p,q,b,t])=>a===(ry?'z':'x')&&Math.abs((ry?x:z)-f)<.8&&(ry?z:x)>p-.8&&(ry?z:x)<q+.8&&y>b-.5&&y<t+.6);
  const bricks=(x0,z0,x1,z1,y0,y1,ry,n)=>{for(let i=0;i<n;i++){const k=.03+r()*.94,y=y0+.15+Math.floor(r()*(y1-y0-.3)/.34)*.34,x=x0+(x1-x0)*k,z=z0+(z1-z0)*k,s=.85+r()*.4,c=r()<.5?'brickA':'brickB';if(!clear(x,y,z,ry))continue;put(c,x,y,z,ry,s);if(r()<.55&&clear(x+(x1!==x0?.36:0),y+.34*s,z+(z1!==z0?.36:0),ry))put(r()<.5?'brickA':'brickB',x+(x1!==x0?.36:0),y+.34*s,z+(z1!==z0?.36:0),ry,s*.9)}};
  holes.push(['x',Z,-2.6,2.6,0,4],['x',Z,-16.6,-11.4,0,4],['x',1,-5.2,-4.2,1.2,2.9],['x',1,4.2,5.2,1.2,2.9],['x',1,-5,-3.4,W+.6,W+2.8],['x',1,3.4,5,W+.6,W+2.8],['x',-11,-4.2,-2.6,W+.6,W+2.8],['x',-11,.8,2.4,W+.6,W+2.8],['x',-11,-1.4,1.4,0,3.2],['x',1,-1.6,1.6,0,3.4],['z',7,-6.4,-3.6,0,3.2],['z',-7,-9.9,-7.5,0,3],['z',7,-2.4,0,W,W+2.9],['z',-7,-10.1,-7.7,W,W+2.9],['z',-7,-5,-3.4,W+.6,W+2.8]);

  /* ---- ground ---- */
  L.floor(0,0,0,OX*2,OZ*2,cobble);
  deco(0,-.02,8.8,4.2,.05,15.6,flag,{r:0});deco(0,-.02,-13.7,4.2,.05,5.4,flag,{r:0});deco(0,-.02,3.2,37.8,.045,3,flag,{r:0});
  const plaza=new THREE.CylinderGeometry(4.6,4.7,.07,40);{const q=plaza.attributes.position,u=plaza.attributes.uv;for(let i=0;i<q.count;i++)u.setXY(i,q.getX(i),q.getZ(i))}
  L.group.add(mesh(plaza,trim,0,0,8.8),mesh(new THREE.TorusGeometry(4.6,.09,6,48).rotateX(PI/2),trim,0,.03,8.8));
  for(const[x,z,a,b]of[[-13.5,-13,3.2,2],[13.2,-7.5,3.6,3.4],[-10,13.6,3.4,1.6],[9.5,13.8,2.6,1.4],[-12,-5,2.2,1.5]]){const g=new THREE.CylinderGeometry(1,1.04,.09,26),p=g.attributes.position;for(let i=0;i<p.count;i++){const k=1+.13*Math.sin(Math.atan2(p.getZ(i),p.getX(i))*5+x);p.setXYZ(i,p.getX(i)*a*k,p.getY(i),p.getZ(i)*b*k)}g.computeVertexNormals();const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,p.getX(i),p.getZ(i));L.group.add(mesh(g,grass,x,.01,z));
   for(let i=0;i<9;i++)put('tuft',x+(r()*2-1)*a*.8,.05,z+(r()*2-1)*b*.8,r()*6,.7+r()*.6)}

  /* ---- curtain wall and battlement walk ---- */
  for(const s of[-1,1]){
   if(s<0)L.box(0,-3,s*(Z+OZ)/2,OX*2,W+3,OZ-Z,stone,{r:0});L.box(s*(X+OX)/2,-3,0,OX-X,W+3,Z*2,stone,{r:0});
   deco(0,W-.16,s*(Z+OZ-.12)/2,OX*2,.18,OZ-Z+.12,flag);deco(s*(X+OX-.12)/2,W-.16,0,OX-X+.12,.18,Z*2,flag);
   if(s<0)deco(0,0,s*(Z-.05),X*2,.5,.2,stone2);deco(s*(X-.05),0,0,.2,.5,Z*2,stone2);
   bricks(-18,s*(Z-.02),18,s*(Z-.02),.6,3.7,0,34);bricks(s*(X-.02),-15,s*(X-.02),15,.6,3.7,PI/2,28);
   for(const v of s>0?[-10.9,-6.5,10.5,15]:[-15,-10.5,10.5,15])deco(v,0,s*(Z-.02),.9,.9,.3,trim);
  }
  // south side: the gate stands open at x = 0, a siege stone has broken a hole at x = -14 (planks carry the wall walk over it)
  for(const[a,b]of[[-OX,-16],[-12,-3],[3,OX]]){L.box((a+b)/2,-3,(Z+OZ)/2,b-a,W+3,OZ-Z,stone,{r:0});const c=Math.max(a,-X),d=Math.min(b,X);deco((c+d)/2,0,Z-.05,d-c,.5,.2,stone2)}
  L.floor(0,0,(Z+OZ)/2,6,OZ-Z,cobble);L.floor(-14,0,(Z+OZ)/2,4,OZ-Z,cobble);L.box(0,-3,(Z+OZ)/2,6,2.5,OZ-Z,stone,{r:0});L.block(-14,-3,(Z+OZ)/2,4,2.5,OZ-Z);   // the wall goes on under the gate: from the moat you walked out of the world here
  for(const e of[-1,1])L.block(-14+e*1.83,0,(Z+OZ)/2,.34,3.7,3);   // the broken edge of the breach stops bullets too
  arches(0,0,(Z+OZ)/2,6,W,OZ-Z,false,stone,[[0,3.9,3.4]]);
  L.box(-14,W-.2,(Z+OZ)/2,4.7,.2,2.7,wood,{r:.03});for(const v of[17.15,19.35])deco(-14,W-.5,v,4.6,.3,.26,dark);
  for(const e of[-1,1])for(let i=0;i<9;i++){const y=.1+i*.43,w=.45+r()*.75;deco(-14+e*(2.1-w*.28),y,16.75+(i*1.37%1)*2.9,w,.42,.75+r()*.6,i%3?stone2:trim,{ry:(r()-.5)*.5,rz:(r()-.5)*.12})}
  for(const[x,z,w,h,a]of[[-15.6,21.2,.9,.5,.4],[-12.5,21.5,1.1,.7,1.1],[-16.2,16,.8,.5,.8],[-11.7,15.9,1,.6,.2],[-15.9,23.6,.7,.4,1.3],[-12.4,23.3,.6,.35,.5],[-16.6,22.2,.7,.6,.1]]){deco(x,-.08,z,w,h,w*.8,h>.55?trim:stone2,{ry:a,rz:.16});if(h>.55)L.block(x,0,z,w*.8,h-.1,w*.7,a)}
  // siege screen on the planks, with a slot to shoot through; at its east end you can still jump down
  {const x=-14.65,z=19.85,q=(a,b,y,h)=>L.box(x+(a+b)/2,W+y,z,b-a,h,.22,wood,{r:.03});q(-1.65,-.15,0,2.6);q(.45,1.65,0,2.6);q(-.15,.45,0,1.2);q(-.15,.45,1.62,.98);for(const y of[.35,2.2])deco(x,W+y,z,3.4,.18,.32,dark);deco(x,W+2.56,z,3.5,.1,.4,iron);for(const e of[-1,1]){deco(x+e*1.6,W,z,.2,2.75,.34,dark);deco(x+e*1.2,W+.1,z-.52,.14,1.7,.14,dark,{rx:.5});L.group.add(mesh(cyl(.32,.32,.12,18),dark,x+e*1.78,W+.32,z,0,0,PI/2),mesh(cyl(.1,.1,.18,10),brass,x+e*1.8,W+.32,z,0,0,PI/2))}deco(x+.15,W+1.12,z,.8,.09,.3,iron);deco(x+.15,W+1.61,z,.8,.09,.3,iron)}
  // outer edge: parapet you can see, block you cannot pass (the two towers bulge out past it)
  const E=(x,z,w,d)=>L.block(x,-3,z,w,28,d);
  parapet(-17.9,OZ-.2,-16.3,OZ-.2,W);parapet(-11.7,OZ-.2,-4.9,OZ-.2,W);parapet(4.9,OZ-.2,12.3,OZ-.2,W);parapet(15.7,OZ-.2,18.9,OZ-.2,W);parapet(-18.9,.2-OZ,22.8,.2-OZ,W);parapet(OX-.2,.2-OZ,OX-.2,15.9,W);parapet(.2-OX,-15.9,.2-OX,OZ-.2,W);
  E(2.3,-OZ-.5,42.4,1);E(OX+.5,-2.5,1,36);E(-OX-.5,2.5,1,36);

  /* ---- two roofed towers on corner bastions ---- */
  for(const s of[-1,1]){const cx=s*22,cz=s*19;
   L.box(s*19.75,-3,s*16.75,6.5,W+3,6.5,stone,{r:.12});deco(s*19.7,W-.17,s*16.7,6.7,.19,6.7,flag);
   L.cyl(cx,-3,cz,3.7,R+3,stone,{n:40});ring(cx,W+.02,cz,3.86,.42,stone2);ring(cx,R-.62,cz,3.86,.22);ring(cx,R-.18,cz,4,.19);
   for(let i=0;i<22;i++){const a=i/22*PI*2;put('corbel',cx+Math.cos(a)*3.78,R-.5,cz+Math.sin(a)*3.78,-a+PI/2)}
   steps(s*22.05,W,s*9.6,1.75,5.85,R-W,trim,s>0?PI:0);
   for(let i=0;i<16;i++){const a=(i+.5)/16*PI*2,x=cx+Math.cos(a)*3.62,z=cz+Math.sin(a)*3.62;const stair=(z-cz)*s<-2.6&&Math.abs(x-s*22.05)<1.7;
    if(!stair){L.box(x,R,z,1.46,.62,.36,stone,{ry:-a+PI/2});if(i%2)put('merlon',x,R+.62,z,-a+PI/2,.94)}
    if(Math.abs(cx+Math.cos(a)*3.9)>OX-.2&&!(s>0&&Math.sin(a)>.9)||s<0&&Math.abs(cz+Math.sin(a)*3.9)>OZ-.2)L.block(cx+Math.cos(a)*4.4,-3,cz+Math.sin(a)*4.4,1.9,28,1,-a+PI/2)}
   for(let i=0;i<6;i++){const a=(i+.5)/6*PI*2+.0,x=cx+Math.cos(a)*3.3,z=cz+Math.sin(a)*3.3;L.cyl(x,R,z,.17,3.3,dark,{n:12});L.add(group(mesh(rbox(.2,.95,.2,.04,1),dark,0,0,.36,.72,0,0)),x,R+2.75,z,{ry:-a-PI/2})}
   L.cyl(cx,R+3.2,cz,3.85,.24,dark,{n:28});spire(cx,R+3.4,cz,4.7,6.2);put('pole',cx,R+9.4,cz);
   for(const a of[s>0?3.5:.36,s>0?4.2:1.06])put('slit',cx+Math.cos(a)*3.7,W+1.1,cz+Math.sin(a)*3.7,-a+PI/2)}
  // two slim turrets on the other corners, and the gatehouse drums
  for(const[x,z,q,h]of[[23.2,-20.2,1.7,8.2],[-23.2,20.2,1.7,8.2],[-3.7,20.7,1.75,7.6],[3.7,20.7,1.75,7.6],[26.7,48.7,2.5,8.4],[-26.7,48.7,2.5,8.4]]){L.cyl(x,-3,z,q,h+3,stone,{n:28});ring(x,W+.02,z,q+.12,.3,stone2);ring(x,h-.3,z,q+.2,.35);spire(x,h,z,q+.55,q*2.4);if(z<40)put('slit',x-Math.sign(x)*(Math.abs(x)>9?q:0)*.707,W+1.5,z-Math.sign(z)*q*(Math.abs(x)>9?.707:1),Math.abs(x)>9?PI/4:0,.9)}
  L.box(0,W,20.4,4.6,2.9,1.1,stone,{r:.06});deco(0,W+2.8,20.4,4.9,.28,1.5,trim);corbels(-1.8,19.72,1.8,19.72,W+2.45,0);
  // the gate: a raised portcullis, and the drawbridge let down on its chains
  for(let i=-4;i<=4;i++){deco(i*.42,2.72,20.15,.1,1.3,.1,iron,{r:.02});L.group.add(mesh(cone(.09,.24,6),iron,i*.42,2.62,20.15,PI))}for(const y of[2.95,3.4])deco(0,y,20.15,3.8,.09,.12,iron,{r:.02});L.block(0,2.7,20.15,3.8,1.2,.2);
  L.box(0,-.24,22.65,3.9,.24,5.5,wood,{r:.03});for(const e of[-1,1]){deco(e*1.98,-.3,22.65,.24,.4,5.5,dark);L.block(e*1.98,-.3,22.65,.24,.4,5.5);for(let i=0;i<13;i++){const k=(i+.5)/13;L.group.add(mesh(new THREE.TorusGeometry(.13,.042,4,6),iron,e*1.95,.25+k*4.5,24.9-k*4,-.73,i%2?PI/2:0,0,[.8,1.75,.8]))}}for(let i=0;i<3;i++)deco(0,0,20.9+i*1.7,3.7,.03,.22,iron,{r:.01});

  /* ---- ground to walkway ---- */
  steps(-17.9,0,12,2.2,6,W,trim);L.box(-17.9,0,4.8,2.2,W,2.4,stone);deco(-17.9,W-.16,4.75,2.35,.18,2.5,flag);
  steps(17.9,0,-16.2,2.2,6,W,trim,PI);L.box(17.9,0,-9,2.2,W,2.4,stone);deco(17.9,W-.16,-9,2.35,.18,2.5,flag);

  /* ---- the keep ---- */
  const kz=-5,k1=1,k0=-11,kx=7;
  arches(0,0,k1-.3,14,W,.6,false,stone,[[0,3.2,3.3],[-4.7,.9,2.8,1.3],[4.7,.9,2.8,1.3]]);arches(0,0,k0+.3,14,W,.6,false,stone,[[0,2.8,3.1]]);
  arches(-kx+.3,0,kz,10.8,W,.6,true,stone,[[-8.7,2.4,2.9]]);arches(kx-.3,0,kz,10.8,W,.6,true,stone,[[-5,2.8,3.1]]);
  arches(0,W,k1-.3,14,R-W,.6,false,stone,[[0,2.4,2.8],[-4.2,1.5,2.7,.8],[4.2,1.5,2.7,.8]]);arches(0,W,k0+.3,14,R-W,.6,false,stone,[[-3.4,1.6,2.7,.8],[1.6,1.6,2.7,.8]]);
  arches(-kx+.3,W,kz,10.8,R-W,.6,true,stone,[[-8.9,2.4,2.8],[-4.2,1.5,2.7,.8]]);arches(kx-.3,W,kz,10.8,R-W,.6,true,stone,[[-1.2,2.3,2.8]]);
  for(const s of[-1,1]){deco(0,W-.12,kz+s*6.02,14.2,.24,.2,trim);deco(s*7.02,W-.12,kz,.2,.24,12.2,trim);
   for(const a of[-1,1]){deco(s*4.45,0,kz+a*6.05,5.1,.55,.22,stone2);for(let i=0;i<9;i++){const b=i%2;deco(s*(7.04-(b?.3:.45)),.55+i*.76-(i>4?-.1:0),kz+a*(6.04-(b?.45:.3)),b?.62:.92,.62,b?.92:.62,trim,{r:.06})}}
   bricks(-6.2,kz+s*6.01,-2.1,kz+s*6.01,.7,7,0,9);bricks(2.1,kz+s*6.01,6.2,kz+s*6.01,.7,7,0,9);bricks(s*7.01,-6.6,s*7.01,-2.6,.7,3.6,PI/2,8);bricks(s*7.01,-9.6,s*7.01,-2.8,7,7.3,PI/2,4)}
  // floors (holes over the stairs), inside stairs
  const fl=(x0,x1,z0,z1,y,m)=>L.floor((x0+x1)/2,y,(z0+z1)/2,x1-x0,z1-z0,m,{t:.3});
  fl(-4.2,6.45,-10.45,.45,W,wood);fl(-6.45,-4.2,-10.45,-7.2,W,wood);fl(-6.45,-4.2,-1,.45,W,wood);
  for(const[a,b,c,d]of[[-6.45,4.2,-10.45,.45],[4.2,6.45,-10.45,-9],[4.2,6.45,-3,.45]])deco((a+b)/2,R-.37,(c+d)/2,b-a,.06,d-c,wood,{r:0});    // boards under the stone roof
  fl(-6.45,4.2,-10.45,.45,R,flag);fl(4.2,6.45,-10.45,-9,R,flag);fl(4.2,6.45,-3,.45,R,flag);
  for(let i=0;i<5;i++){deco(1.1,W-.55,-9.5+i*2.25,10.6,.27,.3,dark);deco(-1.1,R-.55,-9.5+i*2.25,10.6,.27,.3,dark)}
  steps(-5.3,0,-1,2.2,6.2,W,trim);steps(5.3,W,-9,2.2,6,R-W,wood,PI,dark);
  L.box(4.12,W,-4.6,.14,3.32,3.4,wood,{r:.02});for(const z of[-6.2,-3])deco(4.12,W,z,.24,3.32,.24,dark);   // boards beside the upper stairs: people got wedged between the steps and the roof here
  deco(0,-.02,kz,12.8,.05,10.8,flag,{r:0});deco(0,.02,kz,2.2,.04,13.4,red,{r:0});for(const s of[-1,1])deco(s*1.0,.025,kz,.12,.045,13.4,brass,{r:0});
  for(const[x,z]of[[-2.9,-8],[3.4,-8.6],[3.4,-1.6],[-2.9,-1.6]]){L.cyl(x,0,z,.32,W-.5,stone,{n:20});ring(x,0,z,.46,.3);ring(x,W-.85,z,.48,.34)}
  // balcony over the front door
  L.box(0,W-.35,2.1,5.4,.35,2.3,trim);corbels(-2.3,1.35,2.3,1.35,W-.72,0);for(const s of[-1,1])L.box(s*2.55,W,2.05,.3,.75,2.2,stone);
  // roof edge, corner turrets, flagpole
  corbels(-6,1.12,6,1.12,R-.5,0);corbels(-6,-11.12,6,-11.12,R-.5,PI);corbels(7.12,-10,7.12,0,R-.5,PI/2);corbels(-7.12,-10,-7.12,0,R-.5,-PI/2);
  for(const s of[-1,1]){deco(0,R-.24,kz+s*6.05,14.5,.26,.5,trim);deco(s*7.05,R-.24,kz,.5,.26,12.5,trim)}
  parapet(-6.1,1,6.1,1,R);parapet(-6.1,k0,6.1,k0,R);parapet(kx,-10.1,kx,.1,R);parapet(-kx,-10.1,-kx,-3.85,R);parapet(-kx,-1.15,-kx,.1,R);
  for(const x of[-kx,kx])for(const z of[k0,k1]){L.cyl(x,5.6,z,1.15,4.2,stone,{n:24});L.group.add(mesh(new THREE.CylinderGeometry(1.2,.35,1.1,24),trim,x,5.1,z));ring(x,8.2,z,1.24,.2);ring(x,9.6,z,1.32,.26);spire(x,9.82,z,1.65,3.6);put('slit',x+Math.sign(x)*.8,8.55,z+(z>0?1:-1)*.8,(z>0?1:-1)*Math.sign(x)*PI/4,.7)}
  L.cyl(-1.5,R,-5,.75,.5,trim,{n:20});L.cyl(-1.5,R+.5,-5,.12,6.2,dark,{n:12});L.add(mesh(ball(.24,14),brass),-1.5,R+6.8,-5);

  /* ---- bridges: west and east, real arches ---- */
  const bridge=(x0,x1,z)=>{const c=(x0+x1)/2;arches(c,0,z,x1-x0,W-.2,2.9,false,stone,[[c-2.95,4.7,3.25],[c+2.95,4.7,3.25]],{rise:.42});L.box(c,W-.22,z,x1-x0+.1,.22,3.2,flag,{r:.03});
   for(const s of[-1,1]){deco(c,W-.02,z+s*1.5,x1-x0,.2,.24,trim)}put('lantern',c,W+.16,z-1.5);put('lantern',c,W+.16,z+1.5)};
  bridge(-X,-kx,-8.9);bridge(kx,X,-1.2);
  // plank slide from the keep roof down to the west walk
  {const x0=-6.9,x1=-19.3,dy=R-W,l=Math.hypot(x0-x1,dy),a=Math.atan2(dy,x0-x1),cx=(x0+x1)/2,cy=(R+W)/2;L.box(cx,cy-.21,-2.5,l,.2,2.5,wood,{rz:a,r:.03});for(const s of[-1,1])deco(cx,cy-.28,-2.5+s*1.22,l,.32,.16,dark,{rz:a});
   for(const k of[.3,.62]){const x=x0+(x1-x0)*k,y=R-dy*k-.2;for(const s of[-1,1])L.cyl(x,0,-2.5+s*1.05,.16,y,dark,{n:10});deco(x,y-.5,-2.5,.24,.24,2.6,dark);deco(x,y*.45,-2.5,.14,.2,2.9,dark,{rx:.75})}}
  // timber slide ramp from the east bridge to the market
  L.ramp(13,0,7.6,3,7.4,W-.02,stone);{const a=Math.atan2(W,7.4),l=Math.hypot(W,7.4);deco(13,W/2-.03,3.9,2.7,.1,l,wood,{rx:a});for(const s of[-1,1])deco(13+s*1.42,W/2-.03,3.9,.26,.2,l,trim,{rx:a})}

  /* ---- props with character ---- */
  const crate=group(mesh(rbox(1.06,1.06,1.06,.05,1),wood,0,.55,0),...[-1,1].flatMap(s=>[mesh(rbox(1.16,.16,1.16,.04,1),dark,0,.55+s*.48,0),...[-1,1].map(t=>mesh(rbox(.17,1.1,.17,.04,1),dark,s*.52,.55,t*.52))]),...[-1,1].flatMap(t=>[mesh(rbox(.15,1.24,.07,.02,1),dark,0,.55,t*.54,0,0,PI/4),mesh(rbox(.07,1.24,.15,.02,1),dark,t*.54,.55,0,PI/4,0,0)]));
  const barrel=group(mesh(lathe([[0,0],[.36,0],[.46,.3],[.49,.55],[.46,.8],[.36,1.1],[.3,1.1],[.3,1.04],[0,1.04]],18),wood),...[[.16,.42],[.38,.485],[.72,.485],[.94,.42]].map(([y,q])=>mesh(new THREE.TorusGeometry(q,.035,3,14).rotateX(PI/2),iron,0,y,0)));
  const wisps=(n,w,h,d)=>Array.from({length:n},(_,i)=>{const e=i%4;return mesh(new THREE.ConeGeometry(.022,.3+r()*.2,4),straw,e<2?(e?1:-1)*w/2:(r()-.5)*w,r()*h,e<2?(r()-.5)*d:(e===2?1:-1)*d/2,(e<2?0:e===2?1:-1)*(.7+r()),0,(e>1?0:e?-1:1)*(.7+r()))});
  const hay=group(mesh(rbox(1.5,.85,.95,.1,2),straw,0,.43,0),...[-.4,.4].map(x=>mesh(rbox(.04,.88,.98,.09,1),twine,x,.43,0)),...wisps(22,1.46,.8,.92));
  const sack=group(mesh(lathe([[0,0],[.34,.02],[.42,.22],[.36,.5],[.14,.66],[.1,.72],[.2,.84],[0,.8]],16),S('fabric',0xe6cd9c)),mesh(torus(.12,.035,14).rotateX(PI/2),red,0,.7,0));
  const pot=group(mesh(lathe([[0,0],[.26,0],[.36,.4],[.4,.42],[.4,.52],[.3,.52],[.28,.42],[0,.42]],18),matte(0xd2693c)),...[[0,.72,0,.3],[.2,.62,.12,.2],[-.18,.64,-.1,.22]].map(b=>mesh(ball(b[3],10),leaf,b[0],b[1],b[2])),...Array.from({length:7},(_,i)=>mesh(ball(.075,8),i%2?matte(C.pink):matte(C.yellow),Math.cos(i*2.4)*.25,.82+.1*Math.sin(i*3),Math.sin(i*2.4)*.25)));
  const stall=(m1)=>{const G=new THREE.Group();for(const s of[-1,1]){for(const z of[-.85,.85])G.add(mesh(cyl(.075,.09,z<0?2.55:2.15,10),dark,s*1.6,z<0?1.27:1.07,z));G.add(mesh(rbox(.1,.1,1.9,.03,1),dark,s*1.6,2.3,0,.21,0,0))}
   G.add(mesh(rbox(3.3,.86,1.15,.05,1),wood,0,.45,.1),mesh(rbox(3.55,.12,1.4,.04,1),dark,0,.93,.1));for(let i=0;i<8;i++){const m=i%2?cream:m1,x=-1.75+i*.5;G.add(mesh(rbox(.5,.07,2.35,.03,1),m,x,2.42,.05,.2,0,0),mesh(new THREE.CylinderGeometry(.25,.25,.07,12,1,false).rotateX(PI/2),m,x,2.12,1.2),mesh(rbox(.5,.22,.07,.02,1),m,x,2.2,1.2))}
   return G};
  const reds=matte(0xe8453c),oranges=matte(0xff9a2e),greens=matte(0x86c440),pump=matte(0xf5842a);
  const goods={fruit:g=>{[[-1.1,reds],[0,oranges],[1.1,greens]].forEach(([x,m])=>{g.add(mesh(rbox(.95,.22,.85,.03,1),wood,x,1.08,.15,.18,0,0));for(let i=0;i<14;i++)g.add(mesh(ball(.115,8),m,x-.34+(i%4)*.225+(i>9?.1:0),i>9?1.4:1.25,-.1+(i/4|0)*.21-(i>9?.4:0)))})},
   bread:g=>{for(let i=0;i<8;i++)g.add(mesh(new THREE.CapsuleGeometry(.12,.38,4,10),matte(i%2?0xd98c3c:0xe9a752),-1.35+i*.38,1.12,.1,.0,i*.5,PI/2));for(let i=0;i<3;i++)g.add(mesh(cyl(.27,.29,.2,16),matte(C.yellow),-.9+i*.8,1.1,.5))},
   pots:g=>{for(let i=0;i<6;i++)g.add(mesh(lathe([[0,0],[.14,0],[.21,.18],[.1,.36],[.15,.44],[.09,.44],[0,.3]],14),plastic([C.teal,C.coral,C.amber][i%3]),-1.3+i*.52,1,.05+(i%2)*.35,0,0,0,.9+(i%3)*.15))}};
  const wares=[];toys.push({hit(p,k){for(const q of wares){const x=p.x-q[0],z=p.z-q[1],u=x*q[2]-z*q[3],w=x*q[3]+z*q[2];if(Math.abs(u)>1.85+k||Math.abs(w)>.8+k||p.y<.8-k||p.y>1.9+k||G.time-(q[5]||-9)<.14)continue;q[5]=G.time;const at={x:q[0]+Math.max(-1.6,Math.min(1.6,u))*q[2],y:1.45,z:q[1]-Math.max(-1.6,Math.min(1.6,u))*q[3]},f=q[4],n=k?14:4;
    if(f==='pots'){bits('shard',at,n,[C.teal,C.coral,C.amber],{size:.11,speed:4.5});sound(at,v=>v.tone({f:1480+n*20,t:.16,g:.2}).tone({f:2350,t:.1,g:.12}).noise({type:'highpass',f:3200,t:.07,g:.25}))}
    else if(f==='bread'){bits('chunk',at,n,[0xe9a752,0xd98c3c,0xffd05a],{size:.1,speed:4});sound(at,v=>v.thump(.35,210,.07).noise({type:'bandpass',f:520,t:.08,g:.3}))}
    else{bits('chunk',at,n,u<-.5?[0xe8453c]:u>.5?[0x86c440]:[0xff9a2e],{size:.19,speed:5});bits('drop',at,n,[u<-.5?0xff8a7a:u>.5?0xc8f08a:0xffc36b],{speed:4});sound(at,v=>v.thump(.4,240,.08).noise({type:'bandpass',f:1500,t:.09,g:.3}))}}},
   // awnings are cloth: they throw back whoever falls on them. And nobody gets wedged between counter and cloth: you slide off
   step(dt){for(const a of G.actors||[]){const h=a.pos.y;if(!a.alive||h>3.6||h<1.2)continue;for(const q of wares){const x=a.pos.x-q[0],z=a.pos.z-q[1],u=x*q[2]-z*q[3],w=x*q[3]+z*q[2],y=2.5-w*.2;if(Math.abs(u)>2.25||Math.abs(w)>1.3)continue;
    if(h<1.7){{const m=(w<0?-1:1)*6*dt;a.pos.x+=q[3]*m;a.pos.z+=q[2]*m}break}
    if(a.onGround||a.slam||a.vel.y>-6||h<y-.2||h+a.vel.y*dt*2>y+.05)break;a.vel.y=Math.min(11,2.2-a.vel.y*.6);a.pos.y=Math.max(h,y+.05);a.jumps=1;sound({x:a.pos.x,y,z:a.pos.z},v=>v.thump(.5,150,.16).tone({type:'triangle',f:180,f2:420,t:.2,g:.2}).noise({type:'lowpass',f:900,t:.12,g:.4}));bits('puff',{x:a.pos.x,y,z:a.pos.z},5,[0xfff1d6,0xffffff],{size:.25,speed:2.4});break}}}});
  for(const[x,z,ry,m,k]of[[-6.6,6.6,.12,red,'fruit'],[-11.4,10.2,PI/2+.1,S('fabric',0x2f7fd0),'pots'],[6.7,11.6,PI-.1,S('fabric',0xf2ae2c),'bread'],[-5.6,13.1,PI+.08,S('fabric',0x35a27a),'fruit']]){const g=stall(m);goods[k](g);L.add(g,x,0,z,{ry});L.block(x,0,z,3.5,1.32,1.35,ry);wares.push([x,z,Math.cos(ry),Math.sin(ry),k]);L._col(new THREE.BoxGeometry(4,.12,2.35),new THREE.Matrix4().makeRotationY(ry).setPosition(x,0,z).multiply(new THREE.Matrix4().makeRotationX(.2).setPosition(0,2.42,.05)))}
  // well: stone ring, little shingle roof, bucket that sways
  L.cyl(0,0,8.8,1.35,.95,stone,{n:24});ring(0,.86,8.8,1.5,.2);L.group.add(mesh(new THREE.CylinderGeometry(1.1,1.1,.02,24),mat(0x2f8fb8,{rough:.06}),0,1.075,8.8));for(let i=0;i<14;i++){const a=i/14*PI*2;deco(Math.cos(a)*1.32,.12+(i%2)*.4,8.8+Math.sin(a)*1.32,.42,.3,.2,i%3?stone2:trim,{ry:-a+PI/2})}
  for(const s of[-1,1])L.cyl(s*1.2,1,8.8,.11,2.1,dark,{n:10});L.group.add(mesh(cyl(.09,.09,2.7,10),wood,0,2.5,8.8,0,0,PI/2));
  for(const s of[-1,1])for(let i=0;i<4;i++)L.group.add(mesh(rbox(3.1,.1,.52,.04,1),tile,0,3.72-i*.2,8.8+s*(.18+i*.33),s*.55,0,0));L.block(0,3,8.8,3,.7,2);
  {const b=bake(group(mesh(cyl(.02,.02,.9,6),cream,0,-.45,0),mesh(lathe([[0,0],[.17,0],[.24,.36],[.2,.36],[.15,.06],[0,.06]],14),wood,0,-1.28,0),mesh(torus(.22,.026,14).rotateX(PI/2),cream,0,-1.02,0)));b.position.set(0,2.5,8.8);let sw=0,ck=0,dx=1,dz=0;
   L.live(b,t=>{const k=Math.sin(ck*5.2)*sw;b.rotation.set(Math.sin(t*1.3)*.09-dz*k,sw?0:t*.2,Math.sin(t*1.7)*.07+dx*k)});
   toys.push({hit(p,k,e){if(Math.hypot(p.x,p.z-8.8)>1.75+k||p.y>4.2+k)return;const v=e?.dir;if(sw<.1&&v){const l=Math.hypot(v.x,v.z)||1;dx=v.x/l;dz=v.z/l;ck=0}const loud=G.time-(this.t??-9)>.16;sw=Math.min(1.15,sw+(k?1.1:.75));if(!loud)return;this.t=G.time;sound({x:0,y:1.6,z:8.8},v=>v.thump(.45,170,.1).tone({type:'triangle',f:392,t:.35,g:.2}).tone({f:588,t:.5,g:.12,delay:.05}));bits('drop',{x:0,y:1.3,z:8.8},k?14:5,[0x9fe0ea,0xffffff],{speed:k?5:3,spread:.5,life:.6})},step(dt){ck+=dt;if(sw)sw=sw<.02?0:sw*Math.exp(-dt*.7)}})}
  const pile=(x,z,ry=0,n=3)=>{const c=Math.cos(ry),s=Math.sin(ry),at=(a,b)=>[x+a*c+b*s,z-a*s+b*c];let p=at(0,0);put('crate',p[0],0,p[1],ry);L.block(p[0],0,p[1],1.16,1.1,1.16,ry);if(n>1){p=at(1.2,.1);put('barrel',p[0],0,p[1],ry);L.block(p[0],0,p[1],.86,1.1,.86,ry)}if(n>2){put('crate',x,1.1,z,ry+.35,.85);L.block(x,1.1,z,1,.92,1,ry+.35)}if(n>3){p=at(-1.05,.2);put('sack',p[0],0,p[1],ry)}};
  const bale=(x,y,z,ry=0)=>{put('hay',x,y,z,ry);L.block(x,y,z,1.5,.85,.95,ry)};
  pile(-9.5,-15.6,.1,4);pile(5.4,-15.6,-.08,3);pile(-14.4,-5.4,.5,4);pile(10,1.6,.1,4);pile(-13.4,2,.9,2);pile(15.6,11.4,.4,3);
  bale(10.4,0,-12.1,1.3);bale(11,0,-13.4,1.45);bale(-12.6,0,-11.8,.1);bale(1.2,0,-15.8,.06);
  for(const[x,z,a]of[[12,18.7,0],[-9.2,18.9,.1],[-6,-18.6,.1],[8.5,-18.6,.3],[21.7,3.6,1.5],[-21.7,8.5,.2],[-21.7,-9,.5],[21.8,-8.5,.2]]){put('crate',x,W,z,a);L.block(x,W,z,1.16,1.1,1.16,a);put('barrel',x+(Math.abs(x)>20?0:1.2),W,z+(Math.abs(x)>20?1.2:0),a);L.block(x+(Math.abs(x)>20?0:1.2),W,z+(Math.abs(x)>20?1.2:0),.86,1.1,.86)}
  put('crate',3.2,W,-9,.2);L.block(3.2,W,-9,1.16,1.1,1.16,.2);put('barrel',-2.6,W,-1,.2);L.block(-2.6,W,-1,.86,1.1,.86);put('crate',1.6,R,-2.2,.4);L.block(1.6,R,-2.2,1.16,1.1,1.16,.4);put('crate',1.8,R,-8.4,.1);L.block(1.8,R,-8.4,1.16,1.1,1.16,.1);put('barrel',-4.6,R,-8.6);L.block(-4.6,R,-8.6,.86,1.1,.86);
  for(const[x,z]of[[-2.6,1.7],[2.6,1.7],[-8,15.8],[8.4,15.8],[-2.7,15.8],[2.7,15.8],[18.3,1.2],[-18.3,-7]])put('pot',x,0,z,r()*6,1.15);
  // hay cart
  {const w=()=>{const g=group(mesh(torus(.56,.09,22),dark),mesh(cyl(.14,.14,.2,12).rotateX(PI/2),brass));for(let i=0;i<8;i++)g.add(mesh(rbox(.08,.5,.07,.02,1),wood,Math.cos(i*PI/4)*.3,Math.sin(i*PI/4)*.3,0,0,0,i*PI/4-PI/2));return g};
   const g=group(mesh(rbox(2.7,.16,1.35,.05,1),wood,0,.86,0));for(const s of[-1,1]){g.add(mesh(rbox(2.7,.45,.1,.04,1),dark,0,1.12,s*.68,s*.2,0,0));for(const x of[-.8,.8]){const q=w();q.position.set(x,.62,s*.84);g.add(q)}g.add(mesh(rbox(1.7,.1,.1,.03,1),dark,2,.72,s*.4,0,0,-.16))}{const m=ball(1,20),q=m.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i),k=1+.09*Math.sin(x*7+z*5)+.07*Math.sin(y*9-x*4);q.setXYZ(i,x*1.3*k,y*.75*k,z*.66*k)}m.computeVertexNormals();const h=mesh(m,straw,0,1.3,0);g.add(h);for(const w of wisps(26,2.2,.7,1.1)){w.position.y+=1.1;g.add(w)}}L.add(g,-10.2,0,-1,{ry:.5});L.block(-10.2,0,-1,2.8,1.7,1.7,.5)}
  // toy shields: on the walls of the keep, in the smithy, on the boards of the lists. Every one of them rings
  const rings=[];
  const shield=(x,y,z,ry,c)=>{rings.push([x,y,z,rings.length%5]);const s=new THREE.Shape();s.moveTo(-.42,.5);s.quadraticCurveTo(0,.62,.42,.5);s.quadraticCurveTo(.46,-.2,0,-.62);s.quadraticCurveTo(-.46,-.2,-.42,.5);L.add(group(mesh(extrude(s,.07,.03,2),brass),mesh(extrude(s,.1,.02,2),plastic(c),0,0,.03,0,0,0,.84),mesh(ball(.12,12),brass,0,.05,.1)),x,y,z,{ry})};
  [[6.33,2.3,-8.6,-PI/2,C.blue],[6.33,2.3,-1.4,-PI/2,C.red],[-3.6,5.9,.32,PI,C.green],[3.2,2.4,-10.3,0,C.amber],[-3.2,2.4,-10.3,0,C.teal]].forEach(a=>a[0]===-3.6?0:shield(...a));

  /* ---- light, banners, flags ---- */
  for(const[x,y,z,a]of[[-2.3,2.5,1.15,0],[2.3,2.5,1.15,0],[-2.1,2.4,-11.15,PI],[2.1,2.4,-11.15,PI],[7.15,2.4,-7.1,PI/2],[-7.15,2.4,-7,-PI/2],[-6.3,2.6,-7.0+.3,PI/2],[6.3,2.6,-3,-PI/2],[-2.3,2.7,.3,PI],[2.3,2.7,.3,PI],[2.6,2.6,Z-.1,PI],[-2.6,2.6,Z-.1,PI]])put('sconce',x,y,z,a);
  L.light(0,2.9,-5,0xffb765,13,11);L.light(0,W+2.7,-5,0xffb765,10,10);
  const emblem=(c,f)=>canvasTex(256,512,(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);for(let i=0;i<40;i++){g.fillStyle=`rgba(${i%2?'255,255,255':'60,0,20'},.035)`;g.fillRect(i*6.4,0,3,h)}g.strokeStyle=f;g.lineWidth=12;g.strokeRect(20,-20,w-40,h+40);g.fillStyle=f;const e=(x,y,a,b,t=0)=>{g.beginPath();g.ellipse(x,y,a,b,t,0,7);g.fill()};
   e(128,262,46,38);e(74,212,17,24,-.4);e(110,186,18,27,-.1);e(148,186,18,27,.1);e(184,212,17,24,.4);g.beginPath();g.moveTo(74,140);g.lineTo(66,82);g.lineTo(99,108);g.lineTo(128,68);g.lineTo(157,108);g.lineTo(190,82);g.lineTo(182,140);g.closePath();g.fill();for(let i=0;i<3;i++)e(128,350+i*42,9,13)});
  const bm=[emblem('#d63f34','#ffd86b'),emblem('#2b6fc0','#ffe9b8')].map(t=>new THREE.MeshStandardMaterial({map:t,roughness:.8,side:THREE.DoubleSide}));
  const bgeo=(w,h)=>{const g=new THREE.PlaneGeometry(w,h,10,14).translate(0,-h/2,0),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),k=-p.getY(i)/h;p.setZ(i,Math.sin(x*7/w+k*2)*.09*k+.05);if(k>.99)p.setY(i,-h-(Math.abs(x)/w-.25)*.9)}g.computeVertexNormals();return g},ban=[[],[]];
  const banner=(x,y,z,ry,w,h,k)=>{L.add(group(mesh(cyl(.06,.06,w+.35,10),brass,0,0,.04,0,0,PI/2),mesh(ball(.11,10),brass,-w/2-.2,0,.04),mesh(ball(.11,10),brass,w/2+.2,0,.04)),x,y,z,{ry});ban[k].push([x,y,z,ry,w/1.4,h/2.9,0,0])};
  banner(-2.35,R-.75,1.2,0,1.15,3,0);banner(2.35,R-.75,1.2,0,1.15,3,0);banner(-7.18,3.5,-4,-PI/2,1.3,2.7,1);banner(7.18,R-.75,-6,PI/2,1.4,3.2,1);banner(-8.2,3.7,Z-.1,PI,1.4,2.8,1);banner(13,3.7,Z-.1,PI,1.4,2.8,0);banner(-6,3.7,.1-Z,0,1.4,2.8,0);banner(6,3.7,.1-Z,0,1.4,2.8,1);
  for(const[x,z,ry,k]of[[-14,Y1-.12,PI,1],[14,Y1-.12,PI,0],[-YX+.12,36,PI/2,0],[YX-.12,35.3,-PI/2,1],[8,OZ+.1,0,0],[-8.2,OZ+.1,0,1]])banner(x,3.7,z,ry,1.5,2.7,k);
  for(const s of[-1,1])for(const f of[-1,1])banner(s*7.4,2.8,35.6+f*.14,f>0?0:PI,1.3,2.1,s>0?1:0);
  {const g=bgeo(1.4,2.9),M=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(0,0,0,'YXZ'),p=new THREE.Vector3(),c=new THREE.Vector3(),I=ban.map((l,k)=>{const m=new THREE.InstancedMesh(g,bm[k],l.length);m.castShadow=m.receiveShadow=true;L.dynamic.add(m);return m}),wave=t=>{for(let k=0;k<2;k++){const l=ban[k];for(let i=0;i<l.length;i++){const b=l[i];e.set(-.03+Math.sin(t*1.4+i*1.9+k)*.028-b[6]*(.55-.45*Math.cos(b[7]*11)),b[3],Math.sin(b[7]*8)*b[6]*.12);I[k].setMatrixAt(i,M.compose(p.set(b[0],b[1],b[2]),q.setFromEuler(e),c.set(b[4],b[5],1)))}I[k].instanceMatrix.needsUpdate=true}};wave(0);for(const m of I)m.computeBoundingSphere();L.tick.push(wave);
   // a shot or a blast slaps the cloth off the wall
   toys.push({hit(p,k,e){for(let c=0;c<2;c++)for(const b of ban[c]){const x=p.x-b[0],z=p.z-b[2],q=Math.cos(b[3]),n=Math.sin(b[3]),y=b[1]-p.y,h=2.9*b[5];if(Math.abs(x*q-z*n)>.72*b[4]+k||Math.abs(x*n+z*q)>.42+k||y<-.2-k||y>h+.1+k)continue;if(b[6]<.05)b[7]=0;b[6]=Math.min(.45,b[6]+(k?.45:.2+.15*Math.max(0,Math.min(1,y/h))));if(G.time-(b[8]??-9)<.1)continue;b[8]=G.time;const at={x:b[0]+n*.2,y:Math.min(b[1],Math.max(b[1]-h,p.y)),z:b[2]+q*.2};sound(at,v=>v.noise({type:'lowpass',f:760,f2:240,t:.13,g:.6}).noise({type:'bandpass',f:1700,t:.05,g:.22,delay:.07}).noise({type:'bandpass',f:1300,t:.05,g:.14,delay:.2}));bits('fluff',at,k?8:3,c?[0x2b6fc0,0xffe9b8]:[0xd63f34,0xffd86b],{size:.09,speed:2.2})}},
    step(dt){for(const l of ban)for(const b of l)if(b[6]){b[7]+=dt;b[6]=b[6]<.012?0:b[6]*Math.exp(-dt*1.4)}}})}
  // pennants: one waving shape, many copies
  {const g=new THREE.PlaneGeometry(1,1,12,4).translate(.5,0,0),p=g.attributes.position,n=g.attributes.normal,bx=[];for(let i=0;i<p.count;i++){const x=p.getX(i);p.setY(i,p.getY(i)*(1-.62*x));bx.push(x)}
   const list=[[-1.5,14,-5,3.4,2.1,0xe8453c],[22,17.6,19,2,1.2,0xffb52e],[-22,17.6,-19,2,1.2,0xffb52e],[-3.7,13.2,20.7,1.5,.9,0xe8453c],[3.7,13.2,20.7,1.5,.9,0xe8453c],[23.2,13.6,-20.2,1.5,.9,0x3b7fc4],[-23.2,13.6,20.2,1.5,.9,0x3b7fc4],[-7,14.8,1,1.3,.8,0xffb52e],[7,14.8,1,1.3,.8,0xffb52e],[-7,14.8,-11,1.3,.8,0xffb52e],[7,14.8,-11,1.3,.8,0xffb52e],[26.7,15.9,48.7,1.8,1.1,0xe8453c],[-26.7,15.9,48.7,1.8,1.1,0x3b7fc4],[-9.4,6,41.6,1.3,.8,0xffb52e],[9.4,6,41.6,1.3,.8,0xffb52e]];
   const I=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({roughness:.75,side:THREE.DoubleSide}),list.length),M=new THREE.Matrix4(),q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),.5),c=new THREE.Color();list.forEach((f,i)=>{I.setMatrixAt(i,M.compose(new THREE.Vector3(f[0],f[1]-f[4]*.6,f[2]),q,new THREE.Vector3(f[3],f[4],f[3])));I.setColorAt(i,c.set(f[5]))});I.frustumCulled=false;I.castShadow=false;
   L.live(I,t=>{for(let i=0;i<bx.length;i++){const x=bx[i],a=x*8-t*6.5;p.setZ(i,Math.sin(a)*.13*x);const s=-Math.cos(a)*1.0*x,l=1/Math.hypot(s,1);n.setXYZ(i,s*l,0,l)}p.needsUpdate=n.needsUpdate=true})}
  // bunting is for fairs: here a rope of laundry-size pennons only over the market
  for(const[a,b]of[[[-2.6,3.9,3.1],[-10.7,3.6,Z-.1]],[[2.6,3.9,3.1],[11.4,3.6,Z-.1]]]){const P=k=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k-Math.sin(k*PI)*.7,a[2]+(b[2]-a[2])*k];L.group.add(mesh(tube([0,.25,.5,.75,1].map(P),.025,20),dark));const ry=-Math.atan2(b[2]-a[2],b[0]-a[0]),n=16;for(let i=1;i<n;i++){const p=P(i/n);put(['penA','penB','penC'][i%3],p[0],p[1],p[2],ry)}}


  /* ---- the tournament yard ---- */
  {straw.map.wrapS=straw.map.wrapT=THREE.RepeatWrapping;const sand=S('sand',0xf3dcae),blue=S('fabric',0x2f7fd0),pots=[C.pink,C.yellow,C.coral];
   L.box(0,-3,(Y0+Y1)/2,YX*2,3,Y1-Y0,grass,{r:0});L.box(-17.5,-3,22.5,11,3,5,grass,{r:0});L.box(20.2,-3,22.5,5.6,3,5,cobble,{r:0});
   // the moat: ankle-deep, a third way from the breach to the stables under both bridges
   L.floor(2.75,-2.2,22.5,29.5,5,cobble,{t:.8});L.ramp(-7.5,-2.2,22.5,5,4.5,2.2,stone,{ry:PI/2});L.ramp(13,-2.2,22.5,5,4.4,2.2,stone,{ry:-PI/2});L.box(2.75,-2.9,25.2,29.5,2.98,.64,stone,{r:.03});deco(2.75,-.06,25.2,29.6,.2,.76,trim);deco(-9.75,-1.13,22.5,5.02,.07,5,cobble,{rz:-Math.atan2(2.2,4.5),r:0});deco(15.2,-1.13,22.5,4.93,.07,5,cobble,{rz:Math.atan2(2.2,4.4),r:0});
   for(const[x,z,w]of[[-5,24.3,.7],[-3.2,20.7,.55],[6.4,20.8,.8],[10.4,24.2,.6],[1.4,24.4,.5]]){const m=mesh(ball(w,8),stone2,x,-2.1,z,.3,x,.2);m.scale.y=.6;L.group.add(m);L.block(x,-2.2,z,w*1.4,.45,w*1.4)}
   // paths, sand of the lists
   deco(0,-.02,26.6,4.4,.05,3.4,flag,{r:0});deco(-14,-.02,22.6,3.6,.05,5.6,flag,{r:0});deco(0,-.02,35.6,46,.05,6.4,sand,{r:0});deco(18.1,-.006,29.9,9.8,.05,8,cobble,{r:0});deco(-18.55,-.006,40,8.9,.05,7.4,cobble,{r:0});deco(17.5,-.02,41.9,11,.05,6.2,sand,{r:0});
   kerb(12,38.8,12,44.9);kerb(13.2,25.9,13.2,33.9);kerb(13.4,25.85,22.9,25.85);kerb(13.4,33.9,22.9,33.9);kerb(-14.1,36.3,-14.1,43.7);kerb(-14.3,43.7,-22.9,43.7);kerb(-14.3,36.3,-22.9,36.3);kerb(-15.85,20.4,-15.85,25.3);kerb(-12.15,20.4,-12.15,25.3);for(const e of[-1,1]){kerb(e*6.7,32.4,e*10.3,32.4);kerb(e*20.2,32.4,e*22.9,32.4)}
   for(const[x,z]of[[-13.6,26.2],[-12.7,27.2],[-11.2,27.6],[-10,28.4],[-9.3,29.5],[-8.4,30.3],[-7.2,30.1],[-5.9,30.2],[-4.95,30.5]])deco(x,-.04,z,.95+r()*.25,.09,.72+r()*.2,flag,{ry:r()*3,r:.03});
   {const g=new THREE.CylinderGeometry(4.3,4.4,.07,36),q=g.attributes.position,u=g.attributes.uv;for(let i=0;i<q.count;i++)u.setXY(i,q.getX(i),q.getZ(i));L.group.add(mesh(g,flag,0,.012,30.4),mesh(new THREE.TorusGeometry(4.3,.09,6,44).rotateX(PI/2),trim,0,.03,30.4))}
   for(const[z,a,b]of[[32.4,-20,-10.6],[32.4,-6.4,-3.9],[32.4,3.9,6.4],[32.4,10.6,13],[38.8,-14,-10.6],[38.8,-6.4,-4.4],[38.8,4.4,6.4],[38.8,10.6,12]])deco((a+b)/2,0,z,b-a,.16,.2,trim);

   // outer wall with its walk, and what closes the edge
   for(const s of[-1,1]){L.box(s*(YX+YW/2),-3,(OZ+Y1+YW)/2,YW,W+3,Y1+YW-OZ,stone,{r:0});deco(s*(YX+YW/2-.06),W-.16,(OZ+Y1+YW)/2,YW+.12,.18,Y1+YW-OZ,flag);deco(s*(YX-.05),0,35,.2,.5,20,stone2);
    bricks(s*(YX-.02),25.6,s*(YX-.02),44.6,.6,3.7,PI/2,9);parapet(s*(YX+YW-.2),s>0?23:22,s*(YX+YW-.2),46.6,W);L.block(s*(YX+YW+.5),-3,34.5,1,28,29.6)}
   L.block(-24.9,-3,19.7,2.8,28,1);L.block(25.4,-3,20.4,1.6,28,3);L.box(0,-3,Y1+YW/2,YX*2,W+3,YW,stone,{r:0});deco(0,W-.16,Y1+YW/2-.06,YX*2,.18,YW+.12,flag);deco(0,0,Y1-.05,YX*2,.5,.2,stone2);bricks(-22,Y1-.02,-5,Y1-.02,.6,3.7,0,8);bricks(5,Y1-.02,22,Y1-.02,.6,3.7,0,8);
   parapet(-24.8,Y1+YW-.2,24.8,Y1+YW-.2,W);L.block(0,-3,Y1+YW+.5,56,28,1);
   for(const v of[-17,-11,11,17])for(let i=0;i<8;i++)deco(v,i*.5,Y1-.1,i%2?.7:1,.48,.36,i>5?trim:stone2);
   // north-west corner: stone bridge from the castle, bastion, stairs down
   L.box(-20.3,-3,26.5,5.6,W+3,3,stone,{r:0});deco(-20.3,W-.16,26.5,5.7,.18,3.1,flag);arches(-19.7,0,22.5,5,W-.2,2.9,true,stone,[[22.5,4,3.3]],{rise:.42});L.box(-19.7,W-.22,22.5,3.2,.22,5.1,flag,{r:.03});for(const s of[-1,1])L.box(-19.7+s*1.5,W,22.5,.24,.5,4.4,trim);
   put('lantern',-18.2,W+.4,20.4);put('lantern',-18.2,W+.4,24.6);steps(-21.85,0,34,2.2,6,W,trim);parapet(-17.7,25.4,-17.7,27.8,W);
   for(const s of[-1,1])for(let k=0;k<6;k++)deco(-17.55,k*.6,26.5+s*(k%2?1.2:1.05),.2,.58,k%2?.6:.9,trim);

   // royal stand: seats as big steps up to the wall, striped roof, two thrones
   for(let i=0;i<7;i++){const h=W*(i+1)/7,z=39.6+i*.8;deco(0,0,z,7.6,h,.82,i%2?stone:stone2,{r:.04});deco(0,h-.02,z,1.7,.06,.84,red,{r:0});deco(0,h-W/7,z-.42,1.7,W/7,.05,red,{r:0});for(const e of[-1,1]){deco(e*.88,h-.02,z,.09,.075,.86,brass,{r:0});if(i<6)for(let k=0;k<3;k++)deco(e*(1.45+k*.88),h-.03,z+.06,.76,.19,.54,[red,cream,blue][(k+i)%3],{r:.08})}}L.ramp(0,0,39.1,7.6,5.9,W,stone,{ry:PI}).visible=false;for(const s of[-1,1]){L.box(s*3.95,0,42.2,.35,1.1,5.7,trim);L.cyl(s*3.95,0,39.3,.34,1.5,stone,{n:16});L.group.add(mesh(ball(.34,12),brass,s*3.95,1.75,39.3));L.block(s*3.95,1.5,39.3,.5,.52,.5)}
   for(const x of[-3.7,3.7])for(const z of[45.3,47.4])L.cyl(x,W,z,.11,z>46?3.3:2.8,dark,{n:10});for(let i=0;i<12;i++){const x=-3.96+i*.72,m=i%2?cream:red;deco(x,W+3.02,46.3,.72,.09,2.9,m,{rx:-.2,r:.03});L.group.add(mesh(new THREE.CylinderGeometry(.36,.36,.09,10,1,false).rotateX(PI/2),m,x,W+2.3,44.92));deco(x,W+2.3,44.92,.72,.6,.09,m,{r:.02})}L._col(new THREE.BoxGeometry(8.6,.12,2.9),new THREE.Matrix4().makeRotationX(-.2).setPosition(0,W+3.06,46.3));
   for(const x of[-.8,.8]){deco(x,W,47.1,1.05,.6,.8,red,{r:.1});deco(x,W+.5,47.42,1.1,1.5,.22,brass,{r:.1});deco(x,W+.62,47.29,.8,1.2,.1,red,{r:.05});for(const e of[-1,1]){deco(x+e*.5,W,47.1,.14,.95,.75,brass,{r:.05});L.group.add(mesh(ball(.12,10),brass,x+e*.5,W+2.05,47.42))}}L.block(0,W,47.35,2.8,2.95,1.2);

   // tilt barrier: painted boards you can vault, broken open in the middle
   for(const s of[-1,1]){const c=s*6.1;L.block(c,0,35.6,8.4,1.15,.3);deco(c,1.06,35.6,8.5,.14,.36,brass);for(let i=0;i<12;i++){const x=c-3.85+i*.7;deco(x,.12,35.6,.68,.94,.16,i%2?cream:s>0?blue:red,{r:.03})}for(let i=0;i<4;i++){const x=c-4.1+i*2.73;deco(x,0,35.6,.26,1.22,.4,dark);L.group.add(mesh(ball(.12,10),brass,x,1.27,35.6))}
    // a painted board on each half: something to hide behind in the long open yard
    {const x=s*7.4;L.box(x,.1,35.6,5.2,2.8,.2,wood,{r:.03});L.block(x,0,35.6,5.4,3,.3);for(const y of[1.24,2.72])deco(x,y,35.6,5.5,.2,.3,dark);deco(x,2.98,35.6,5.7,.1,.46,trim);for(const e of[-1,1]){deco(x+e*2.7,0,35.6,.34,3.3,.44,dark);L.group.add(mesh(ball(.2,12),brass,x+e*2.7,3.46,35.6));L.block(x+e*2.7,0,35.6,.34,3.3,.44);for(const f of[-1,1])shield(x+e*1.65,2.03,35.6+f*.12,f>0?0:PI,e*f*s>0?C.coral:C.teal)}}
    for(let i=0;i<3;i++)deco(s*(1.6-i*.35),0,35.3+i*.3,.7,.1,.16,i%2?cream:s>0?blue:red,{ry:i*1.3+s,r:.02})}

   // fountain: three basins and a brass bear who spits
   L.cyl(0,0,30.4,2.25,.72,stone,{n:32});ring(0,.66,30.4,2.4,.2);const wet=mat(0x4fb4d6,{rough:.07});L.group.add(mesh(new THREE.CylinderGeometry(1.95,1.95,.02,28),wet,0,.875,30.4),mesh(lathe([[.75,.7],[.5,.95],[.36,1.5],[.5,1.85],[1.15,2.1],[1.2,2.24],[1.02,2.24],[.3,2.14]],24),trim,0,0,30.4),mesh(new THREE.CylinderGeometry(1.03,1.03,.02,24),wet,0,2.2,30.4),mesh(lathe([[.3,2.1],[.24,2.5],[.42,2.62],[0,2.66]],16),stone2,0,0,30.4));L.block(0,.7,30.4,1.1,1.6,1.1);L.block(0,2.3,30.4,.8,1.6,.8);for(const a of[0,PI/4])L.block(0,1.9,30.4,1.75,.36,1.75,a);
   {let spit=0,at=-9,nx=0;toys.push({hit(p,k){if(Math.hypot(p.x,p.z-30.4)>.85+k||p.y<2.35-k||p.y>4.2+k)return;spit=1.1;if(G.time-at<.22)return;at=G.time;sound({x:0,y:3.4,z:30.4},v=>v.thump(.3,260,.06).tone({f:494,t:1.1,g:.26}).tone({f:1187,t:.6,g:.12}).tone({f:2010,t:.3,g:.06}))},step(dt){if(spit<=0)return;spit-=dt;if((nx-=dt)>0)return;nx=.045;bits('drop',{x:0,y:3.47,z:29.95},4,[0xbfeff6,0x7fd0e4,0xffffff],{size:.11,speed:[7,9],dir:new THREE.Vector3(Math.sin(spit*9)*.25,.35,-1).normalize(),spread:.07,life:1,gravity:14})}})}
   {const b=[[0,2.98,0,.4],[0,3.52,0,.33],[-.24,3.8,0,.13],[.24,3.8,0,.13],[0,3.46,-.29,.15],[-.34,3.02,-.2,.14],[.34,3.02,-.2,.14],[-.22,2.72,-.3,.16],[.22,2.72,-.3,.16]];for(const[x,y,z,q]of b)L.group.add(mesh(ball(q,14),brass,x,y,30.4+z));const jet=(p,q)=>L.group.add(mesh(tube(p,q,8),wet));jet([[0,3.44,29.98],[0,3.5,29.6],[0,3.1,29.3],[0,2.2,29.2]],.05);for(let i=0;i<6;i++){const a=i*PI/3+.5,c=Math.cos(a),d=Math.sin(a);jet([[c*1.12,2.2,30.4+d*1.12],[c*1.4,2.2,30.4+d*1.4],[c*1.6,1.6,30.4+d*1.6],[c*1.66,.86,30.4+d*1.66]],.07);L.group.add(mesh(torus(.17,.035,10).rotateX(PI/2),cream,c*1.66,.89,30.4+d*1.66))}}

   // hedge garden: clipped hedges with flowers on their feet, two box-tree bears at the bridge
   const bush=S('grass',0xb9dc84),leafy=(q,n=12)=>{const g=ball(q,n),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*q*7,u.getY(i)*q*3.5);return g};
   const hedge=(x,z,w,d,h=1.45)=>{L.box(x,0,z,w,h,d,bush,{r:.13});deco(x,h-.2,z,w+.16,.26,d+.16,bush,{r:.1});for(const e of[-1,1]){const a=x+(w>d?e*(w/2-.42):0),b=z+(w>d?0:e*(d/2-.42));L.group.add(mesh(leafy(.36),bush,a,h+.27,b));L.block(a,h,b,.52,.54,.52)}for(let i=0,n=Math.round((w+d)*3);i<n;i++){const a=r()<w/(w+d),e=r()<.5?-1:1;L.group.add(mesh(new THREE.SphereGeometry(.08,8,5),i%2?cream:matte(pots[i%3]),x+(a?(r()-.5)*w*.92:e*(w/2+.02)),.2+r()*(h-.5),z+(a?e*(d/2+.02):(r()-.5)*d*.9)))}};
   hedge(-14,28.9,4.4,1);hedge(-7.6,27.6,1,3.4);hedge(-6,31.8,1.9,1);hedge(-12,32.4,3.2,1);
   const chest=(x,z,ry=0)=>{L.box(x,0,z,1.2,1.05,1.2,wood,{ry});for(const y of[.04,.82])deco(x,y,z,1.3,.17,1.3,dark,{ry});for(const e of[-1,1])deco(x+Math.cos(ry)*e*.4,.02,z-Math.sin(ry)*e*.4,.16,1.06,1.27,iron,{ry,r:.02})};
   for(const s of[-1,1]){const x=s*4,z=27;L.box(x,0,z,1.3,.7,1.3,trim,{r:.08});L.block(x,.7,z,1,2,1);for(const[a,b,c,q]of[[0,1.25,0,.66],[0,2.12,0,.47],[-.36,2.5,0,.18],[.36,2.5,0,.18],[0,2.02,-.42,.2],[-.55,1.45,-.25,.22],[.55,1.45,-.25,.22]])L.group.add(mesh(leafy(q,16),bush,x+a,b,z+c));for(const e of[-.17,.17])L.group.add(mesh(ball(.055,8),mat(0x2a2320,{rough:.3}),x+e,2.24,z-.43));L.group.add(mesh(ball(.07,8),mat(0x2a2320,{rough:.3}),x,2.08,z-.62),mesh(torus(.42,.09,18).rotateX(PI/2),red,x,1.76,z))}

   // stables (thatch) and smithy (blue tiles): open houses under a roof that leans on the wall walk
   const lean=(s,z0,z1,m,x0=12.6)=>{const w=YX-x0,dy=1.05,a=Math.atan2(dy,w),l=Math.hypot(w,dy)+.2,cz=(z0+z1)/2,d=z1-z0;L.box(s*(YX+x0)/2,W-dy/2-.32,cz,l,.3,d+.7,m,{rz:s*a,r:.06});for(const z of[z0+.2,cz,z1-.2]){L.cyl(s*(x0+.35),0,z,.18,W-dy-.2,dark,{n:12});deco(s*(YX+x0)/2,W-dy/2-.58,z,l-.3,.26,.24,dark,{rz:s*a});deco(s*(x0+.35),0,z,.5,.3,.5,trim);L.group.add(mesh(rbox(.16,1,.16,.03,1),dark,s*(x0+.75),W-dy-.55,z,0,0,s*-.75))}deco(s*(x0+.35),W-dy-.42,cz,.26,.28,d,dark)};
   lean(1,26.4,33.6,straw);lean(-1,37.2,43.8,tile,14);
   {const a=Math.atan2(1.05,YX-12.6),y=x=>3.455+(x-17.8)*Math.tan(a);for(let i=0;i<7;i++){const x=13.15+i*1.53;deco(x,y(x)-.07,30,1.86,.2,8.1,straw,{rz:a-.075,r:.07});if(i%2)deco(x+.3,y(x+.3)+.075,30,.075,.075,8.2,twine,{rz:a,r:.02})}
    const l=Math.hypot(10.6,1.05);for(const z of[25.95,34.05]){L.group.add(mesh(new THREE.CylinderGeometry(.2,.23,l,10),straw,17.75,y(17.75)-.06,z,0,0,PI/2+a));for(let i=0;i<9;i++)L.group.add(mesh(torus(.225,.03,12),twine,13+i*1.18,y(13+i*1.18)-.06,z,0,PI/2,0))}
    for(let i=0;i<30;i++){const z=25.95+i*.28;L.group.add(mesh(new THREE.ConeGeometry(.17,.5+r()*.28,6),straw,12.42+r()*.12,2.72+r()*.05,z,PI+(r()-.5)*.35,0,-.25-r()*.2))}}
   L.box(21.2,0,26.6,3.4,3.3,.25,wood);L.box(21.2,0,33.4,3.4,3.3,.25,wood);for(const z of[28.9,31.1]){L.box(21.4,0,z,3.1,1.25,.18,wood);deco(21.4,1.22,z,3.2,.12,.26,dark);L.cyl(19.8,0,z,.12,1.7,dark,{n:10})}
   {const horse=(c,m2)=>{const G=group(mesh(rbox(1.25,.72,.62,.26,2),matte(c),0,1.02,0),mesh(rbox(.42,.95,.4,.17,2),matte(c),-.62,1.5,0,0,0,.45),mesh(rbox(.74,.4,.38,.17,2),matte(c),-.98,1.9,0,0,0,.25),mesh(rbox(.3,.32,.34,.12,2),cream,-1.32,1.8,0,0,0,.25),mesh(rbox(.6,.16,.7,.06,1),red,.05,1.36,0),mesh(rbox(.3,.5,.18,.08,1),m2,.72,1.02,0,0,0,.35));for(const a of[-.4,.4])for(const b of[-.2,.2])G.add(mesh(cyl(.12,.14,.75,10),matte(c),a,.42,b),mesh(cyl(.15,.16,.14,10),m2,a,.07,b));for(let i=0;i<5;i++)G.add(mesh(ball(.15,8),m2,-.36-i*.11,1.52+i*.16,0));for(const b of[-.12,.12])G.add(mesh(cone(.07,.2,6),matte(c),-.76,2.2,b),mesh(ball(.045,8),mat(0x221c1a,{rough:.2}),-1.06,1.98,b*1.62));return G};
    L.add(horse(0xc98a4c,dark),21.5,0,30,{ry:.12});L.add(horse(0xf4ead8,matte(0x8a5a36)),21.4,0,27.8,{ry:-.1});for(const z of[27.8,30])L.block(21.2,0,z,2.4,1.6,.8);bale(21.8,0,32.3,.1);bale(13.6,0,28.2,1.5);bale(13.6,0,31.8,1.7)}
   // smithy: hearth with a chimney through the roof, anvil, water trough
   L.box(-21.7,0,37.9,2.5,1,1.3,stone);deco(-21.7,.98,37.9,2.1,.12,.95,glow(0xff7a2a,2.2),{r:.05});for(let i=0;i<9;i++)L.group.add(mesh(ball(.13,6),i%3?mat(0x3a2c2a):glow(0xffb040,2.4),-22.5+i*.2,1.12,37.6+(i*.37%.6)));L.box(-22,0,37.1,2,6.4,.5,stone);L.box(-22,2.3,37.8,1.9,4.1,1,stone);deco(-22,2.1,37.95,2.3,.3,1.5,trim);deco(-22,6.3,37.6,2.3,.25,1.9,trim);L.light(-20.6,1.9,38.4,0xff9a4a,11,8);
   L.cyl(-16.3,0,39.2,.36,.55,dark,{n:12});deco(-16.3,.55,39.2,.34,.22,.4,iron);deco(-16.3,.75,39.2,1,.2,.42,iron,{r:.06});L.group.add(mesh(cone(.18,.5,10),iron,-15.6,.86,39.2,0,0,-PI/2));L.block(-16.3,0,39.2,1.1,.95,.5);deco(-16.45,.95,39.2,.5,.07,.12,glow(0xff8a3a,2),{r:.02});L.box(-21.9,0,42.9,1.9,.7,.9,wood);deco(-21.9,.62,42.9,1.6,.1,.65,wet,{r:.02});shield(-22.92,2,40.2,PI/2,C.coral);shield(-22.92,2,41.4,PI/2,C.amber);

   // two pavilions you can run through
   for(const s of[-1,1]){const x=s*9.4,z=41.6,m=s>0?red:blue,P=[[],[]],R0=2.5;for(let i=0;i<12;i++){const a=(i+.5)/12*PI*2,A=i/12*PI*2,B=(i+1)/12*PI*2,v=(q,b,y)=>[x+Math.cos(b)*q,y,z+Math.sin(b)*q],t=P[i%2];if(![0,11,5,6,8,9].includes(i)){L.add(mesh(rbox(1.3,2.3,.09,.03,1),i%2?m:cream),x+Math.cos(a)*2.4,1.15,z+Math.sin(a)*2.4,{ry:PI/2-a});L.block(x+Math.cos(a)*2.4,0,z+Math.sin(a)*2.4,1.3,2.4,.14,PI/2-a)}
     for(const[y0,q0,y1,q1]of[[2.2,2.8,3.05,1.9],[3.05,1.9,5.1,.06]]){const a0=v(q0,A,y0),b0=v(q0,B,y0),a1=v(q1,A,y1),b1=v(q1,B,y1);t.push(...a0,...a1,...b0,...a1,...b1,...b0,...a0,...b0,...a1,...a1,...b0,...b1)}t.push(...v(2.8,A,2.2),...v(2.8,B,2.2),...v(2.8,a,1.85),...v(2.8,B,2.2),...v(2.8,A,2.2),...v(2.8,a,1.85))}
    P.forEach((p,i)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(p.flatMap((c,k)=>k%3===0?[c,p[k+1]]:[]),2));g.computeVertexNormals();L.group.add(mesh(g,i?m:cream))});L._col(new THREE.ConeGeometry(2.8,2.9,12),new THREE.Matrix4().makeTranslation(x,3.65,z));L.group.add(mesh(cyl(.05,.05,1.4,8),brass,x,5.6,z),mesh(ball(.16,10),brass,x,5.15,z));for(const i of[1,4,7,10]){const a=i/12*PI*2+(i%3?0:.0);L.cyl(x+Math.cos(a)*2.45,0,z+Math.sin(a)*2.45,.08,2.4,brass,{n:8})}}

   // archery butts against the east wall, bales to shoot from
   {const oak=matte(0x7a4a28),g=group(mesh(new THREE.CylinderGeometry(.95,.95,.34,22).rotateZ(PI/2),straw,0,1.35,0));[[.82,cream],[.6,matte(C.blue)],[.4,reds],[.19,matte(C.yellow)]].forEach(([q,m],i)=>g.add(mesh(new THREE.CylinderGeometry(q,q,.03,22).rotateZ(PI/2),m,-.18-i*.015,1.35,0)));for(const e of[-1,1])g.add(mesh(rbox(.14,2.5,.14,.03,1),oak,.3,1.15,e*.62,0,0,-.2));g.add(mesh(rbox(.12,.12,1.4,.03,1),oak,.3,.5,0));for(let i=0;i<3;i++){const y=1.35+(i-1)*.27+.1,k=Math.sin(i*2.3+1)*.4;g.add(mesh(cyl(.02,.02,.75,5),oak,-.5,y,k,0,0,PI/2+.06),mesh(rbox(.2,.16,.02,.005,1),reds,-.82,y,k),mesh(rbox(.2,.02,.16,.005,1),reds,-.82,y,k))}
    const zs=[37.7,40.4,43.1],I=moving(g,3),M=new THREE.Matrix4(),st=zs.map(z=>({z,a:0,v:0}));zs.forEach((z,i)=>{I.set(i,M.makeTranslation(22,0,z));L.block(22.1,0,z,.6,2.3,1.9)});I.done();
    toys.push({hit(p,k){for(const q of st){const d=Math.hypot(p.y-1.35,p.z-q.z);if(k?Math.hypot(p.x-22,d)>k+1:Math.abs(p.x-21.8)>.2||d>1)continue;q.v+=k?5:1.6;if(k||G.time-(q.t||-9)<.08)continue;q.t=G.time;const n=d<.22?0:d<.42?1:d<.62?2:3,at={x:21.6,y:1.35,z:q.z};sound(at,v=>{v.noise({type:'bandpass',f:900,t:.05,g:.5}).thump(.5,150,.1);if(n<2)v.tone({f:n?784:1175,t:n?.35:.9,g:.3}).tone({f:n?2160:3240,t:.25,g:.12})});if(!n)stars({x:21.5,y:1.35,z:q.z},9)}},
     step(dt){for(let i=0;i<3;i++){const q=st[i];if(!q.a&&!q.v)continue;q.v-=(q.a*130+q.v*7)*dt;q.a=Math.min(.34,Math.max(-.12,q.a+q.v*dt));if(Math.abs(q.a)+Math.abs(q.v)<.004)q.a=q.v=0;I.set(i,M.makeRotationZ(-q.a).setPosition(22,0,q.z))}}})}
   bale(15.4,0,38.6,1.45);bale(15.5,0,42.2,1.7);bale(15.5,.85,42.1,1.5);chest(-13.2,44.2,.05);

   // three straw knights on a pivot, two at the ends of the lists and one in the old yard: shoot them, blast them or run into them and round they go
   {const P=[[-13.9,35.3,.7],[14.2,35.8,-2.3],[16.4,-5.4,.4]],body=matte(0xe6cd9c),oak=matte(0x7a4a28),g=group(mesh(lathe([[.0,1.02],[.24,1.02],[.33,1.2],[.36,1.5],[.28,1.78],[.12,1.86],[0,1.86]],16),body),mesh(torus(.335,.045,18).rotateX(PI/2),reds,0,1.24,0),mesh(lathe([[0,1.8],[.34,1.8],[.33,1.86],[.29,1.94],[.29,2.2],[.25,2.38],[.12,2.48],[0,2.5]],18),iron),mesh(rbox(.36,.05,.12,.015,1),mat(0x1f1a18,{rough:.9}),0,2.2,.215),mesh(torus(.295,.03,18).rotateX(PI/2),brass,0,2.04,0),mesh(rbox(.05,.42,.09,.015,1),brass,0,2.1,.28),mesh(rbox(2.3,.15,.15,.05,1),oak,0,1.6,0),mesh(tube([[1.1,1.55,0],[1.1,1.3,0],[1.1,1.1,0]],.025,6),cream),mesh(ball(.24,14),brass,1.1,.95,0));
    for(let i=0;i<4;i++)g.add(mesh(ball(.13-i*.015,10),reds,0,2.55+Math.sin(i*.8)*.1,-.02-i*.13));const sh=new THREE.Shape();sh.moveTo(-.42,.5);sh.quadraticCurveTo(0,.62,.42,.5);sh.quadraticCurveTo(.46,-.2,0,-.62);sh.quadraticCurveTo(-.46,-.2,-.42,.5);g.add(mesh(extrude(sh,.07,.03,2),brass,-1.05,1.55,.12),mesh(extrude(sh,.1,.02,2),matte(C.blue),-1.05,1.55,.15,0,0,0,.84),mesh(ball(.12,12),brass,-1.05,1.6,.22));for(const e of[-1,1])for(let i=0;i<4;i++)g.add(mesh(new THREE.ConeGeometry(.03,.32,4),matte(0xe8b84e),e*(.42+i*.03),1.55+(i%2)*.08,(i-1.5)*.05,0,0,-e*(1.3+i*.12)));
    const I=moving(g,3),M=new THREE.Matrix4(),st=P.map(p=>({x:p[0],z:p[1],a:p[2],w:0,t:-9})),kick=(q,w)=>{q.w=Math.max(-16,Math.min(16,q.w+w));if(G.time-q.t>.35){q.t=G.time;sound({x:q.x,y:1.5,z:q.z},v=>{v.thump(.6,120,.12).noise({type:'bandpass',f:700,t:.06,g:.5});for(let i=0;i<4;i++)v.tone({type:'triangle',f:520+i%2*90,f2:640,t:.07,g:.09,delay:.08+i*.13})})}};
    st.forEach((q,i)=>{I.set(i,M.makeRotationY(q.a).setPosition(q.x,0,q.z));L.block(q.x,0,q.z,.34,1,.34,.4);L.block(q.x,1,q.z,.62,1.45,.62,.4);L.cyl(q.x,0,q.z,.13,1.1,dark,{n:12,collide:false});for(const a of[0,PI/2])deco(q.x,-.02,q.z,1.5,.16,.2,dark,{ry:a+.4});deco(q.x,.1,q.z,.42,.22,.42,trim,{ry:.4})});I.done();
    toys.push({hit(p,k,e){for(const q of st){const x=p.x-q.x,z=p.z-q.z,d=Math.hypot(x,z);if(d>(k?k+.8:.75)||p.y>3+k)continue;const w=e?.dir?z*e.dir.x-x*e.dir.z:0;kick(q,(Math.abs(w)>.05?Math.sign(w):q.w<0?-1:1)*(k?12:6.6))}},
     step(dt){for(let i=0;i<3;i++){const q=st[i];for(const a of G.actors||[]){if(!a.alive)continue;const x=a.pos.x-q.x,z=a.pos.z-q.z,d=x*x+z*z;if(d>1.7||a.pos.y>2)continue;const w=(z*a.vel.x-x*a.vel.z)/Math.max(.4,d);if(Math.abs(w)>2.5&&Math.abs(w)>Math.abs(q.w)+1)kick(q,Math.max(-9,Math.min(9,w))-q.w)}
      if(!q.w)continue;q.a+=q.w*dt;q.w*=Math.exp(-dt*.75);if(Math.abs(q.w)<.05)q.w=0;I.set(i,M.makeRotationY(q.a).setPosition(q.x,0,q.z))}}})}

   // the castle bell hangs over the east walk: shoot it, or jump and ring it with your head
   {const x=24.3,z=37.8,y=W+3.12,b=bake(group(mesh(lathe([[0,-.7],[.36,-.86],[.44,-1.02],[.51,-1],[.5,-.94],[.4,-.82],[.32,-.6],[.29,-.34],[.23,-.18],[.13,-.11],[0,-.1]],26),brass),mesh(torus(.33,.028,26).rotateX(PI/2),brass,0,-.62,0),mesh(torus(.27,.022,26).rotateX(PI/2),brass,0,-.32,0),mesh(torus(.09,.035,12),brass,0,-.06,0),mesh(cyl(.02,.02,.4,6),brass,0,-.86,0),mesh(ball(.11,12),brass,0,-1.04,0)));
    b.position.set(x,y,z);L.live(b);for(const s of[-1,1]){L.cyl(x+s*1.12,W,z,.13,3.3,dark,{n:12});deco(x+s*1.12,W,z,.44,.24,.5,trim);for(const e of[-1,1])L.group.add(mesh(rbox(.12,1,.12,.03,1),dark,x+s*1.12,W+2.75,z+e*.36,e*-.75,0,0),mesh(rbox(2.9,.1,.74,.03,1),tile,x,W+3.62,z+e*.32,e*.5,0,0));L.group.add(mesh(rbox(.14,.14,1.2,.03,1),dark,x+s*1.12,W+3.28,z))}
    deco(x,W+3.12,z,2.5,.18,.2,wood);L.group.add(mesh(cyl(.09,.09,3,10),brass,x,W+3.83,z,0,0,PI/2));L.block(x,W+2.1,z,.8,.9,.8);L.block(x,W+3.3,z,2.9,.5,1.3);let sw=0,ck=0,at=-9;
    const ding=(k,d)=>{if(sw<.05)ck=d<0?PI/3.7:0;sw=Math.min(.85,sw+k);if(G.time-at<.3)return;at=G.time;const g=Math.min(1,.55+k);sound({x,y:y-.6,z},v=>{for(const[f,t,q]of[[147,3.6,.2],[294,3,.26],[351,2,.13],[441,1.5,.08],[590,1.8,.15],[884,.8,.07],[1310,.35,.06]])v.tone({f,t,g:q*g});v.noise({type:'bandpass',f:2400,t:.04,g:.4})},4.5);stars({x,y:y-1,z},4)};
    toys.push({hit(p,k,e){if(Math.hypot(p.x-x,p.z-z)<.72+k&&Math.abs(p.y-y+.6)<.62+k)ding(k?.8:.4,e?.dir?.z||1)},
     step(dt){for(const a of G.actors||[])if(a.alive&&a.vel.y>-1&&!a.onGround&&Math.abs(a.pos.x-x)<.7&&Math.abs(a.pos.z-z)<.7&&Math.abs(a.pos.y+a.height-W-2.05)<.2&&G.time-at>.4)ding(.5,a.vel.z);if(!sw)return;ck+=dt;sw=sw<.01?0:sw*Math.exp(-dt*.6);b.rotation.x=Math.sin(ck*3.7)*sw}})}

   // the catapult: its spoon is a jump pad that throws you over the wall
   {const x=8,z=29.6;for(const s of[-1,1]){L.box(x+s*.85,.35,z,.26,.34,3.8,wood);for(const q of[-1.3,1.3])L.group.add(mesh(cyl(.5,.5,.2,18),dark,x+s*1.12,.5,z+q,0,0,PI/2),mesh(cyl(.17,.17,.26,10),brass,x+s*1.14,.5,z+q,0,0,PI/2));L.group.add(mesh(rbox(.22,2.3,.24,.04,1),wood,x+s*.85,1.6,z-.5,.32,0,0),mesh(rbox(.22,2.3,.24,.04,1),wood,x+s*.85,1.6,z+.2,-.32,0,0))}for(const q of[-1.7,0,1.7])deco(x,.38,z+q,1.7,.28,.26,dark);L.group.add(mesh(cyl(.13,.13,2.1,12),iron,x,2.45,z-.15,0,0,PI/2),);
    const arm=bake(group(mesh(rbox(.26,.26,5.2,.06,1),wood,0,-.5,.9,.55,0,0),mesh(rbox(1.1,1,1,.08,1),iron,0,.8,-1.75),mesh(rbox(1.2,.16,1.1,.05,1),brass,0,.95,-1.75),mesh(lathe([[0,0],[.3,.03],[.46,.2],[.5,.22],[.5,.27],[.42,.27],[.28,.1],[0,.08]],18),brass,0,-1.72,2.95,.4,0,0),...[0,1,2].map(i=>mesh(torus(.19,.035,10),iron,0,-.1-i*.38,.25+i*.62,.55,0,0))));arm.position.set(x,2.45,z-.15);let T=9;L.live(arm);
    toys.push({hit(){},pad:p=>{if(p===L.pads[0]){T=0;sound({x,y:2,z},v=>v.thump(1,80,.25).noise({type:'lowpass',f:1200,t:.12,g:.6}).tone({type:'triangle',f:190,f2:70,t:.35,g:.3}))}},step(dt){if(T>4)return;T+=dt;arm.rotation.x=T<.13?-1.55*T/.13:T<1.1?-1.55-.16*Math.exp(-(T-.13)*5)*Math.sin((T-.13)*26):T<3.6?-1.55*(.5+.5*Math.cos((T-1.1)/2.5*PI)):0}});L.block(x,0,z-.1,2.2,1.05,3.8);L.block(x,1,z-.2,2,1.6,1.3);for(let i=0;i<4;i++){const b=mesh(ball(.34,10),stone2,x+2.1+(i%2)*.62,.32+(i>2?.5:0),z-1+(i>>1)*.6);L.group.add(b)}L.block(x+2.4,0,z-.7,1.3,.7,1.3)}
   // plank from the wall walk down to the stable roof
   {const dz=6,dy=W-3.3,a=Math.atan2(dy,dz);L.box(14,(W+3.3)/2-.13,23,2.4,.18,Math.hypot(dz,dy)+.4,wood,{rx:a,r:.03});for(const s of[-1,1])deco(14+s*1.15,(W+3.3)/2-.28,23,.16,.34,Math.hypot(dz,dy)+.3,dark,{rx:a})}
   // dressing: ivy, flags on the walls, lanterns, grass
   for(const[x,z]of[[-23.4,31],[-23.4,39],[23.4,36],[-8,45.4],[8,45.4]])put('lantern',x+(Math.abs(x)>20?-Math.sign(x)*-.0:0),W,z);
   for(let i=0;i<70;i++){const x=(r()*2-1)*22,z=26+r()*18.6;if(z>32&&z<39.2||x>12&&z<34||x<-14&&z>36||Math.hypot(x,z-30.4)<4.6||Math.abs(x)<4.2&&z>38||Math.abs(x)<2.4||x>10&&z>38&&z<43)continue;put('tuft',x,0,z,r()*6,.7+r()*.7)}
   }

  /* ---- gameplay spots ---- */
  L.pad(8,0,32.6,10,[0,-9.5]);L.pad(-8.7,0,12,9.5,[.3,10.4]);
  L.pad(-4.2,0,5.4,11,[0,-5]);L.pad(-16,0,1.3,6,[-2.8,0]);L.pad(6.6,W,18,8,[-1.5,-12]);L.pad(-3.6,0,-14.4,11,[0,4.4]);
  L.shrine(0,0,-5);L.shrine(9.4,0,6.6,PI/2);L.shrine(-18.6,0,40.4,-PI/2);L.shrine(-9.8,0,30.6,PI);L.shrine(16.6,0,30.1,PI/2);L.shrine(-24.4,W,36.4,-PI/2);
  L.health(-1.5,R,-8);L.health(19,0,43.6);L.health(21,W,-15);L.health(1.7,W,46.2);L.health(4,-2.2,22.5);L.health(24.5,W,33);L.health(-24.5,W,43.5);
  look(-14.6,0,12.9,-14.3,0);look(-9.5,0,3.4,4,3.2);look(16.1,0,1.8,16.2,-12);look(-14.5,0,-11.6,-4,-14);look(-11,0,-5.4,-15,3);look(2.4,0,14,0,3);
  look(0,W,-18.2,0,8);look(-21,W,2.5,0,5);look(21,W,7.5,0,5);look(0,R,-1,0,12);look(16.4,0,9.4,4,8);look(15.4,W,17.5,2,4);
  look(-20,0,22.6,-10,23);look(-17.6,0,31.2,-6,36);look(-17.4,0,33.6,-4,33.9);look(20.6,0,24,10,30);look(17,0,29.4,2,33);look(17.6,0,40.7,2,36);look(18,3.55,29,4,34);look(-2.6,0,26.4,-3,36);look(6.2,0,38.4,-4,33);look(-6,0,39.6,3,32);look(-24.2,W,41,-6,30);look(24.5,W,41,0,34);

  // ivy softens the big plain walls; daisies in the grass
  {const q=rng(23),A=[],B=[],g=(...a)=>ivy(q,...a).forEach((p,i)=>(i%6?A:B).push(p)),k=11.02;
   g(-6.6,-k,-4.4,-k,.1,6.6,PI,46);g(3,-k,6.4,-k,.1,5.4,PI,40);g(7.02,-9.8,7.02,-7,.1,5.6,PI/2,34);g(-7.02,-6.4,-7.02,-4.9,.1,3.5,-PI/2,16);
   for(const s of[-1,1]){g(s>0?-18.9:-16.8,s*(Z-.02),s>0?-16.9:-14.2,s*(Z-.02),.1,3.9,s>0?PI:0,34);g(8,s*(Z-.02),11.6,s*(Z-.02),.6,3.95,s>0?PI:0,38,{down:1});g(s*(X-.02),-1.5,s*(X-.02),3.2,.1,3.9,-s*PI/2,40)}
   g(-3.4,1.05,-1.9,1.05,4.2,7,0,14,{down:1});g(-22,Y1-.02,-18,Y1-.02,.1,3.9,PI,40);g(16,Y1-.02,20,Y1-.02,.6,3.95,PI,36,{down:1});g(YX-.02,44.6,YX-.02,34.3,.1,3.6,-PI/2,30);g(-11.4,OZ+.02,-6,OZ+.02,.1,3.8,0,44);
   L.scatter(ivyProto(),A);L.scatter(ivyProto(0xfff1d6),B);const T=[];for(const[x,z,a,b]of[[-13.5,-13,3.2,2],[13.2,-7.5,3.6,3.4],[-10,13.6,3.4,1.6],[9.5,13.8,2.6,1.4],[-12,-5,2.2,1.5]])for(let i=0;i<16;i++){const t=q()*6.28,d=Math.sqrt(q())*.92;T.push([x+Math.cos(t)*a*d,.05,z+Math.sin(t)*b*d,q()*6,.6+q()*.5])}
   L.scatter(tuft(0xfff6e6),T.filter((_,i)=>i%3));L.scatter(tuft(C.coral),T.filter((_,i)=>i%3===0))}

  /* ---- instanced pieces ---- */
  const pen=c=>mesh(extrude([[-.24,0],[.24,0],[0,-.52]],.02,.008,1),matte(c));
  const parts={kerb:mesh(rbox(.54,.15,.3,.05,1),trim,0,.07,0),crate,barrel,hay,sack,pot,merlon:group(mesh(rbox(.86,.66,.44,.06,1),stone,0,.33,0),mesh(rbox(.98,.13,.58,.05,1),trim,0,.68,0)),corbel:group(mesh(rbox(.34,.26,.42,.06,1),trim,0,.34,0),mesh(new THREE.BoxGeometry(.28,.24,.26),stone2,0,.13,-.05)),
   brickA:mesh(rbox(.62,.3,.1,.05,1),stone2),brickB:mesh(rbox(.56,.3,.12,.05,1),trim),slit:group(mesh(rbox(.62,1.5,.2,.08,1),trim,0,.6,0),mesh(rbox(.2,1.05,.24,.08,1),mat(0x3a2c2a,{rough:.9}),0,.6,0)),
   pole:mesh(cyl(.05,.05,1.6,8),brass),lantern:group(mesh(rbox(.3,.9,.3,.04,1),stone,0,.45,0),mesh(rbox(.42,.1,.42,.03,1),trim,0,.92,0),mesh(cyl(.12,.12,.28,10),glow(0xffc25a,2),0,1.12,0),mesh(cone(.24,.22,10),iron,0,1.37,0)),
   sconce:group(mesh(rbox(.2,.42,.07,.03,1),iron,0,0,.03),mesh(rbox(.07,.07,.3,.02,1),iron,0,-.08,.16),mesh(lathe([[.05,0],[.13,.16],[.1,.16],[0,.05]],10),iron,0,-.1,.32),mesh(lathe([[0,0],[.1,.08],[.11,.17],[.05,.32],[0,.42]],10),glow(0xffb040,2.6),0,.02,.32)),
   tuft:group(...Array.from({length:6},(_,i)=>mesh(cone(.05,.34+.1*(i%3),4),i%2?leaf:leaf2,Math.cos(i)*.12,.15,Math.sin(i)*.12,Math.sin(i)*.4,0,-Math.cos(i)*.4))),penA:pen(0xe0483b),penB:pen(0xfff1d6),penC:pen(0xffb52e)};

  /* ---- the country outside ---- */
  const hill=(x,z)=>{const d=Math.hypot(x,z),k=Math.min(1,Math.max(0,(d-48)/70));const a=Math.atan2(z,x),b=Math.min(1,Math.max(0,(d-35-1.5*Math.sin(a*3+1)-1.1*Math.sin(a*7))/6));return -4.4+b*b*(3-2*b)*2.9+k*k*(3-2*k)*(9+8*Math.sin(x*.021+1.3)*Math.cos(z*.024)+5*Math.sin(x*.05+z*.037))};
  {const g=new THREE.RingGeometry(26,330,72,26),p=g.attributes.position,u=g.attributes.uv;g.rotateX(-PI/2);for(let i=0;i<p.count;i++){const d=Math.hypot(p.getX(i),p.getZ(i)),t=(d-26)/304,f=(26+304*t*t)/d,x=p.getX(i)*f,z=p.getZ(i)*f;p.setX(i,x);p.setZ(i,z);p.setY(i,hill(x,z));u.setXY(i,x*.35,z*.35)}g.computeVertexNormals();const m=mesh(g,grass);m.castShadow=false;L.group.add(m);
   const w=new THREE.Mesh(new THREE.RingGeometry(12,44,64,1).rotateX(-PI/2),new THREE.MeshStandardMaterial({roughness:.16,map:canvasTex(512,512,(g,w,h)=>{g.fillStyle='#2f8fa6';g.fillRect(0,0,w,h);const q=rng(3);for(let i=0;i<70;i++){g.strokeStyle=`rgba(${i%3?'150,225,225':'20,90,120'},.35)`;g.lineWidth=3+q()*5;const x=q()*w,y=q()*h,l=30+q()*60;for(const ox of[-w,0,w])for(const oy of[-h,0,h]){g.beginPath();g.moveTo(x+ox-l/2,y+oy);g.quadraticCurveTo(x+ox,y+oy-12-q()*6,x+ox+l/2,y+oy);g.stroke()}}},{repeat:[1,1]})}));
   {const p=w.geometry.attributes.position,u=w.geometry.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/11,p.getZ(i)/11)}w.position.y=-2.5;w.receiveShadow=true;L.live(w,t=>{w.material.map.offset.set(t*.012,Math.sin(t*.4)*.02)});
   {const m=new THREE.Mesh(new THREE.PlaneGeometry(22,4.7).rotateX(-PI/2),w.material),q=m.geometry.attributes,p=q.position;for(let i=0;i<p.count;i++)q.uv.setXY(i,p.getX(i)/6,p.getZ(i)/6);m.position.set(2.75,-1.98,22.5);m.receiveShadow=true;L.dynamic.add(m)}}
  const tree=group(mesh(cyl(.3,.5,2.4,8),dark,0,1.2,0),...[[0,4,0,1.9,leaf],[1.1,3.2,.4,1.35,leaf],[-1,3.4,-.5,1.45,leaf2],[.1,5.4,.2,1.25,leaf2]].map(b=>mesh(ball(b[3],9),b[4],b[0],b[1],b[2]))),pine=group(mesh(cyl(.25,.35,1.4,8),dark,0,.7,0),...[[2,2.6,1.2],[1.6,2.4,2.7],[1.1,2.2,4.2]].map(b=>mesh(cone(b[0],b[1],10),matte(0x4e8f4a),0,b[2]+b[1]/2,0)));
  const FIELDS=[[.42,82,.5,8,24,0xe6b94a],[.62,78,.9,7,20,0xa184cf],[-.38,80,-.3,8,24,0xd9593f],[-.62,84,-.7,8,22,0xe6b94a],[-.17,70,.1,6,16,0x9fbf4a],[1.05,72,1.1,8,22,0x9fbf4a],[1.3,80,1.3,7,22,0xe6b94a],[-1.1,74,-1.2,8,22,0xa184cf],[-1.4,82,-1.4,8,24,0xe6b94a],[2.35,84,.6,8,22,0xd9593f],[3.6,80,.2,8,22,0xe6b94a]];   // [direction, distance, turn, rows, length, colour]
  const T=[],Pn=[],H=[];for(let i=0;i<96;i++){const a=r()*PI*2,d=46+Math.pow(r(),1.4)*120,x=Math.cos(a)*d,z=Math.sin(a)*d;const e=[x,hill(x,z)-.2,z,r()*6,.9+r()*.9];if((Math.abs(x)>33||z<20||z>56)&&!FIELDS.some(([a,d])=>Math.hypot(x-Math.sin(a)*d,z-Math.cos(a)*d)<13))(i%3?T:Pn).push(e)}
  const roofShape=[[-2.7,0],[2.7,0],[0,2.7]],house=group(mesh(rbox(4.4,3.2,5.4,.1,1),matte(0xfff0d2),0,1.6,0),mesh(extrude(roofShape,6.2,.08,1),matte(0xd8583c),0,3,0),mesh(rbox(.7,1.8,.7,.06,1),matte(0xc99a6a),1.3,5,1.4),mesh(rbox(1,1.8,.12,.04,1),dark,0,.9,2.75),...[-1.4,1.4].map(x=>mesh(rbox(.8,.8,.1,.03,1),glow(0xffc870,.9),x,2,2.72)),...[-1.1,1.1].map(z=>mesh(rbox(.1,.9,.9,.03,1),glow(0xffc870,.9),-2.24,1.8,z)),...[-2.1,2.1].map(x=>mesh(rbox(.2,3.1,.14,.03,1),dark,x,1.6,2.72)),mesh(rbox(4.4,.2,.14,.03,1),dark,0,2.95,2.74));
  for(const[a,d]of[[2.75,82],[2.86,90],[2.95,80],[3.04,94],[3.13,84],[2.82,101],[3.0,106],[3.2,98],[4.5,86],[4.6,96],[4.7,85],[4.8,99],[.7,92],[.8,102],[.6,104]]){const x=Math.sin(a)*d,z=Math.cos(a)*d;H.push([x,hill(x,z)-.3,z,a+PI+(r()-.5),1.25])}
  L.scatter(tree,T);L.scatter(pine,Pn);L.scatter(house,H);
  for(const[a,d]of[[.1,84],[-.16,92],[-.04,99],[.27,95],[1.45,90],[1.55,99]]){const x=Math.sin(a)*d,z=Math.cos(a)*d;H.push([x,hill(x,z)-.3,z,a+PI+(r()-.5),1.25])}
  // fields: rows of wheat, poppies, lavender and beans that follow the hills
  FIELDS.forEach(([a,d,ry,n,len,c])=>{const m=matte(c),X=Math.sin(a)*d,Z=Math.cos(a)*d,co=Math.cos(ry),si=Math.sin(ry),P=[],I=[];for(let k=0;k<n;k++)for(let i=0;i<=8;i++){const v=(i/8-.5)*len;for(const[o,h]of[[-1.15,-.6],[-.5,.75],[.5,.75],[1.15,-.6]]){const u=(k-n/2)*2.6+o,x=X+u*co+v*si,z=Z-u*si+v*co;P.push(x,hill(x,z)+h+(i%8?0:-.5),z)}if(i)for(let j=0;j<3;j++){const b=(k*9+i)*4+j,q=b-4;I.push(q,b,q+1,q+1,b,b+1)}}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();if(g.attributes.normal.getY(5)<0){g.setIndex(I.map((_,i)=>I[i-i%3+[0,2,1][i%3]]));g.computeVertexNormals()}L.group.add(mesh(g,m))});
  {const G2=new THREE.Group(),up=(x,y,z,R0,c1,c2)=>{const pr=[[.28,-1.32],[.5,-1.05],[.82,-.55],[.99,-.05],[1,.25],[.88,.62],[.6,.88],[.25,1],[0,1.02]].map(p=>new THREE.Vector2(p[0]*R0,p[1]*R0));for(let i=0;i<12;i++)G2.add(mesh(new THREE.LatheGeometry(pr,2,i*PI/6,PI/6),matte(i%2?c1:c2),x,y,z));G2.add(mesh(cyl(.3*R0,.3*R0,.12*R0,14),matte(C.gold),x,y-1.33*R0,z),mesh(rbox(.34*R0,.28*R0,.34*R0,.1,1),matte(0x8a5a2c),x,y-1.9*R0,z),mesh(rbox(.4*R0,.06*R0,.4*R0,.05,1),matte(0xe0483b),x,y-1.75*R0,z));for(const a of[-1,1])for(const b of[-1,1])G2.add(mesh(cyl(.05,.05,.52*R0,5),matte(0x6b4a30),x+a*.17*R0,y-1.55*R0,z+b*.17*R0))};
   up(34,33,92,6.5,0xe0483b,0xfff1d6);up(-58,44,78,5.2,0x2f7fd0,0xffd05a);const b=bake(G2);for(const m of b.children)m.castShadow=m.receiveShadow=false;L.live(b,t=>{b.position.set(Math.sin(t*.05)*7,Math.sin(t*.23)*1.4,Math.cos(t*.04)*4)})}
  for(let i=0;i<16;i++){const a=i/16*PI*2+r()*.2,h=34+r()*34,g=new THREE.ConeGeometry(48+r()*22,h,9,4),p=g.attributes.position;for(let k=0;k<p.count;k++)p.setXYZ(k,p.getX(k)*(1+.15*Math.sin(k*3.1)),p.getY(k)+2*Math.sin(k*1.7),p.getZ(k)*(1+.12*Math.cos(k*2.3)));g.computeVertexNormals();const m=mesh(g,matte(i%2?0x8fa9b8:0xa3b5b4),Math.sin(a)*300,h/2-6,Math.cos(a)*300);m.castShadow=false;L.group.add(m)}
  // windmill on the hill behind the keep, sails turning; smoke from the village
  {const x=-34,z=-72,y=hill(x,z);L.add(group(mesh(lathe([[4,0],[3.6,3],[2.7,10],[2.5,10.6]],22),matte(0xfff0d2)),mesh(shingles(3.1,3.4,6,22),matte(0xd8583c),0,10.6,0),mesh(rbox(1.5,2.6,.3,.08,1),dark,0,1.4,3.85),mesh(cyl(4.4,4.6,.4,22),dark,0,3.2,0)),x,y,z);
   const s0=group(mesh(ball(.55,12),brass));for(let i=0;i<4;i++){const b=group(mesh(rbox(.24,8,.2,.05,1),dark,0,4.2,0),mesh(rbox(1.7,6,.08,.03,1),cream,.95,4.9,0));for(let k=0;k<5;k++)b.add(mesh(rbox(1.8,.12,.16,.03,1),dark,.95,2.4+k*1.25,0));b.rotation.z=i*PI/2;s0.add(b)}const s=bake(s0);s.position.set(x+.9,y+10,z+3.6);s.rotation.order='YXZ';s.rotation.y=.3;L.live(s,t=>{s.rotation.z=t*.45})}
  {const n=12,I=new THREE.InstancedMesh(ball(1,10),new THREE.MeshStandardMaterial({color:0xfff3e0,roughness:1}),n),M=new THREE.Matrix4(),q=new THREE.Quaternion(),p=new THREE.Vector3(),s=new THREE.Vector3(),src=[H[1],H[9],H[13]];I.frustumCulled=false;L.live(I,t=>{for(let i=0;i<n;i++){const k=(t*.07+(i/3|0)/4+(i%3)*.09)%1,h=src[i%3],w=Math.sin(k*PI)*(.6+k*1.6);I.setMatrixAt(i,M.compose(p.set(h[0]+k*5,h[1]+8+k*12,h[2]),q,s.set(w,w,w)))}I.instanceMatrix.needsUpdate=true})}
  toys.push({hit(p,k){for(const q of rings){if(Math.hypot(p.x-q[0],p.y-q[1],p.z-q[2])>.62+k||G.time-(q[4]||-9)<.12)continue;q[4]=G.time;const f=[523,587,659,784,880][q[3]],at={x:q[0],y:q[1],z:q[2]};sound(at,v=>v.tone({f,t:.9,g:.22}).tone({f:f*2.76,t:.4,g:.1}).noise({type:'highpass',f:2600,t:.05,g:.3}));bits('spark',at,k?4:7,[0xffe6a0,0xffc45a],{spread:1,speed:6})}},step(){}});
  for(const k in N)L.scatter(parts[k],N[k]);
  L.waters=[{x:2.75,z:22.5,w:20.5,d:5,y:-1.98,deep:false},{x:0,z:30.4,w:3.3,d:3.3,y:.885,deep:false},{x:0,z:8.8,w:1.8,d:1.8,y:1.085,deep:false},{x:0,z:13,w:90,d:90,y:-2.5,deep:true}];   // moat, fountain, well, the lake outside
  L.lawn=(x,z)=>Math.abs(x)<26.3&&z>-20.4&&z<48.3?null:x*x+z*z<1936?Math.max(-2.6,hill(x,z)):hill(x,z);   // what flies over the wall lands in the lake or on the grass
  L.tick.push((t,dt)=>{const d=Math.min(.05,dt||0);if(d&&G.level===L)for(const q of toys)q.step(d)});
 }};
