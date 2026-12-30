// Castle: golden-hour courtyard. A keep you can run through (stairs, bridges, roof), battlement walk all round, two roofed towers, a market, a windmill on the hill.
import {THREE,C,mat,matte,plastic,metal,glow,mesh,group,rbox,cyl,ball,cone,lathe,torus,extrude,tube,canvasTex,bake} from './lean.js';
import {rng} from '../util.js';import {ivy,ivyProto,tuft} from './extras.js';
const PI=Math.PI,X=19,Z=16.5,OX=23,OZ=20,W=4,R=7.6;     // courtyard half size, outer half size, walkway height, roof height
export default {id:'Castle',name:'Castle',blurb:'Storm the keep, slide off the roof.',bot:5,
 sky:{top:0x3f8fd8,horizon:0xffdfb0,ground:0xa08a58,sun:{az:38,el:31,color:0xffd597,intensity:3.5},fog:{color:0xffdcb2,near:60,far:330},ambient:1.1,clouds:.55},
 build(L){const S=L.surface,r=rng(7),
  stone=S('stone',0xecd3a4),stone2=S('stone',0xd2b184),trim=S('stone',0xfff0d0),cobble=S('cobble',0xd9c3a0),flag=S('tiles',0xf0dcb8),wood=S('planks',C.wood),dark=S('woodboard',C.darkwood),
  tile=S('rooftile',0x3b7fc4),grass=S('grass',0xf6ffe0),iron=metal(0x59606c),brass=metal(C.gold),red=S('fabric',0xe0483b),cream=matte(C.cream),leaf=matte(0x6fae3c),leaf2=matte(0x93c047),straw=new THREE.MeshStandardMaterial({roughness:.95,map:canvasTex(256,256,(g,w,h)=>{g.fillStyle='#d9a441';g.fillRect(0,0,w,h);const q=rng(5);for(let i=0;i<900;i++){g.strokeStyle=['#f2cd6b','#b9802c','#ffe296','#cf9436'][i&3];g.lineWidth=1.5+q()*2.5;const x=q()*w,y=q()*h;g.beginPath();g.moveTo(x,y);g.lineTo(x+(q()-.5)*70,y+(q()-.5)*16);g.stroke()}})}),twine=matte(0x8a5a2c);
  const N={},put=(k,x,y,z,ry=0,s=1)=>(N[k]||=[]).push([x,y,z,ry,s]);                       // instanced props, placed at the end
  // trim that is only seen, never touched: one bevel step, uvs in metres
  const deco=(x,y,z,w,h,d,m,o={})=>{const g=o.r===0?new THREE.BoxGeometry(w,h,d):rbox(w,h,d,o.r??.05,1),q=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;for(let i=0;i<q.count;i++){const a=Math.abs(n.getX(i)),b=Math.abs(n.getY(i)),c=Math.abs(n.getZ(i));b>=a&&b>=c?u.setXY(i,q.getX(i)+x,q.getZ(i)+z):a>=c?u.setXY(i,q.getZ(i)+z,q.getY(i)+y):u.setXY(i,q.getX(i)+x,q.getY(i)+y)}const e=mesh(g,m,x,y+h/2,z,o.rx||0,o.ry||0,o.rz||0);L.group.add(e);return e};
  // stairs with a clean masonry side instead of a stack of blocks
  const steps=(x,y,z,w,run,h,m,ry=0,side=stone)=>{L.stairs(x,y,z,w,run,h,m,{ry});L.ramp(x,y,z,w+.14,run-.01,h-.2,side,{ry,collide:false})};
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
   let at=-len/2;for(const p of q){b(at,p.c-p.w/2,0,h);b(p.c-p.w/2,p.c+p.w/2,p.oh,h);if(p.s)b(p.c-p.w/2,p.c+p.w/2,0,p.s);at=p.c+p.w/2}b(at,len/2,0,h)};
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
  holes.push(['x',Z,-2.4,2.4,0,4],['x',1,-5.2,-4.2,1.2,2.9],['x',1,4.2,5.2,1.2,2.9],['x',1,-5,-3.4,W+.6,W+2.8],['x',1,3.4,5,W+.6,W+2.8],['x',-11,-4.2,-2.6,W+.6,W+2.8],['x',-11,.8,2.4,W+.6,W+2.8],['x',-11,-1.4,1.4,0,3.2],['x',1,-1.6,1.6,0,3.4],['z',7,-6.4,-3.6,0,3.2],['z',-7,-9.9,-7.5,0,3],['z',7,-2.4,0,W,W+2.9],['z',-7,-10.1,-7.7,W,W+2.9],['z',-7,-5,-3.4,W+.6,W+2.8]);

  /* ---- ground ---- */
  L.floor(0,0,0,OX*2,OZ*2,cobble);
  deco(0,-.02,8.8,4.2,.05,15.6,flag,{r:0});deco(0,-.02,-13.7,4.2,.05,5.4,flag,{r:0});deco(0,-.02,3.2,37.8,.045,3,flag,{r:0});
  const plaza=new THREE.CylinderGeometry(4.6,4.7,.07,40);{const q=plaza.attributes.position,u=plaza.attributes.uv;for(let i=0;i<q.count;i++)u.setXY(i,q.getX(i),q.getZ(i))}
  L.group.add(mesh(plaza,trim,0,0,8.8),mesh(new THREE.TorusGeometry(4.6,.09,6,48).rotateX(PI/2),trim,0,.03,8.8));
  for(const[x,z,a,b]of[[-13.5,-13,3.2,2],[13.2,-7.5,3.6,3.4],[-10,13.6,3.4,1.6],[9.5,13.8,2.6,1.4],[-12,-5,2.2,1.5]]){const g=new THREE.CylinderGeometry(1,1.04,.09,26),p=g.attributes.position;for(let i=0;i<p.count;i++){const k=1+.13*Math.sin(Math.atan2(p.getZ(i),p.getX(i))*5+x);p.setXYZ(i,p.getX(i)*a*k,p.getY(i),p.getZ(i)*b*k)}g.computeVertexNormals();const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,p.getX(i),p.getZ(i));L.group.add(mesh(g,grass,x,.01,z));
   for(let i=0;i<9;i++)put('tuft',x+(r()*2-1)*a*.8,.05,z+(r()*2-1)*b*.8,r()*6,.7+r()*.6)}

  /* ---- curtain wall and battlement walk ---- */
  for(const s of[-1,1]){
   L.box(0,-3,s*(Z+OZ)/2,OX*2,W+3,OZ-Z,stone,{r:0});L.box(s*(X+OX)/2,-3,0,OX-X,W+3,Z*2,stone,{r:0});
   deco(0,W-.16,s*(Z+OZ-.12)/2,OX*2,.18,OZ-Z+.12,flag);deco(s*(X+OX-.12)/2,W-.16,0,OX-X+.12,.18,Z*2,flag);
   deco(0,0,s*(Z-.05),X*2,.5,.2,stone2);deco(s*(X-.05),0,0,.2,.5,Z*2,stone2);
   bricks(-18,s*(Z-.02),18,s*(Z-.02),.6,3.7,0,34);bricks(s*(X-.02),-15,s*(X-.02),15,.6,3.7,PI/2,28);
   for(const v of[-15,-10.5,10.5,15])deco(v,0,s*(Z-.02),.9,.9,.3,trim);
  }
  // outer edge: parapet you can see, block you cannot pass (the two towers bulge out past it)
  const E=(x,z,w,d)=>L.block(x,-3,z,w,28,d);
  parapet(-22.8,OZ-.2,-4.9,OZ-.2,W);parapet(4.9,OZ-.2,18.9,OZ-.2,W);parapet(-18.9,.2-OZ,22.8,.2-OZ,W);parapet(OX-.2,.2-OZ,OX-.2,15.9,W);parapet(.2-OX,-15.9,.2-OX,OZ-.2,W);
  E(-2.3,OZ+.5,42.4,1);E(2.3,-OZ-.5,42.4,1);E(OX+.5,-2.5,1,36);E(-OX-.5,2.5,1,36);

  /* ---- two roofed towers on corner bastions ---- */
  for(const s of[-1,1]){const cx=s*22,cz=s*19;
   L.box(s*19.75,-3,s*16.75,6.5,W+3,6.5,stone,{r:.12});deco(s*19.7,W-.17,s*16.7,6.7,.19,6.7,flag);
   L.cyl(cx,-3,cz,3.7,R+3,stone,{n:40});ring(cx,W+.02,cz,3.86,.42,stone2);ring(cx,R-.62,cz,3.86,.22);ring(cx,R-.18,cz,4,.19);
   for(let i=0;i<22;i++){const a=i/22*PI*2;put('corbel',cx+Math.cos(a)*3.78,R-.5,cz+Math.sin(a)*3.78,-a+PI/2)}
   steps(s*22.05,W,s*9.6,1.75,5.85,R-W,trim,s>0?PI:0);
   for(let i=0;i<16;i++){const a=(i+.5)/16*PI*2,x=cx+Math.cos(a)*3.62,z=cz+Math.sin(a)*3.62;const stair=(z-cz)*s<-2.6&&Math.abs(x-s*22.05)<1.7;
    if(!stair){L.box(x,R,z,1.46,.62,.36,stone,{ry:-a+PI/2});if(i%2)put('merlon',x,R+.62,z,-a+PI/2,.94)}
    if(Math.abs(cx+Math.cos(a)*3.9)>OX-.2||Math.abs(cz+Math.sin(a)*3.9)>OZ-.2)L.block(cx+Math.cos(a)*4.4,-3,cz+Math.sin(a)*4.4,1.9,28,1,-a+PI/2)}
   for(let i=0;i<6;i++){const a=(i+.5)/6*PI*2+.0,x=cx+Math.cos(a)*3.3,z=cz+Math.sin(a)*3.3;L.cyl(x,R,z,.17,3.3,dark,{n:12});L.add(group(mesh(rbox(.2,.95,.2,.04,1),dark,0,0,.36,.72,0,0)),x,R+2.75,z,{ry:-a-PI/2})}
   L.cyl(cx,R+3.2,cz,3.85,.24,dark,{n:28});spire(cx,R+3.4,cz,4.7,6.2);put('pole',cx,R+9.4,cz);
   for(const a of[s>0?3.5:.36,s>0?4.2:1.06])put('slit',cx+Math.cos(a)*3.7,W+1.1,cz+Math.sin(a)*3.7,-a+PI/2)}
  // two slim turrets on the other corners, and the gatehouse drums
  for(const[x,z,q,h]of[[23.2,-20.2,1.7,8.2],[-23.2,20.2,1.7,8.2],[-3.7,20.7,1.75,7.6],[3.7,20.7,1.75,7.6]]){L.cyl(x,-3,z,q,h+3,stone,{n:28});ring(x,W+.02,z,q+.12,.3,stone2);ring(x,h-.3,z,q+.2,.35);spire(x,h,z,q+.55,q*2.4);put('slit',x-Math.sign(x)*(Math.abs(x)>9?q:0)*.707,W+1.5,z-Math.sign(z)*q*(Math.abs(x)>9?.707:1),Math.abs(x)>9?PI/4:0,.9)}
  L.box(0,W,20.4,4.6,2.9,1.1,stone,{r:.06});deco(0,W+2.8,20.4,4.9,.28,1.5,trim);corbels(-1.8,19.72,1.8,19.72,W+2.45,0);
  // the gate itself: timber doors, iron straps, studs
  {const G=new THREE.Group(),sh=new THREE.Shape();sh.moveTo(-1.7,0);sh.lineTo(-1.7,2.4);sh.absellipse(0,2.4,1.7,1,PI,0,true);sh.lineTo(1.7,0);G.add(mesh(extrude(sh,.14,.02,1),dark));for(let i=-4;i<=4;i++)G.add(mesh(rbox(.34,2.9-Math.abs(i)*.09,.1,.03,1),wood,i*.37,1.46-Math.abs(i)*.04,-.09));
   for(const y of[.6,1.7,2.6])for(const s of[-1,1]){G.add(mesh(rbox(1.35,.17,.08,.03,1),iron,s*.86,y,-.17));for(let k=0;k<3;k++)G.add(mesh(ball(.06,8),brass,s*(.4+k*.45),y,-.22))}for(const s of[-1,1])G.add(mesh(torus(.17,.035,16),brass,s*.3,1.25,-.24));
   for(let i=0;i<9;i++){const a=(i+.5)/9*PI;G.add(mesh(rbox(.44,.62,.5,.05,1),trim,Math.cos(a)*1.93,2.4+Math.sin(a)*1.22,0,0,0,Math.atan2(Math.sin(a)*1.7,Math.cos(a))))}for(const s of[-1,1])for(let k=0;k<5;k++)G.add(mesh(rbox(k%2?.36:.54,.46,.5,.05,1),trim,s*(1.76+(k%2?.18:.27)),.24+k*.48,0));L.add(G,0,0,Z)}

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
  for(const[x,z,ry,m,k]of[[-6.6,6.6,.12,red,'fruit'],[-11.4,10.2,PI/2+.1,S('fabric',0x2f7fd0),'pots'],[6.7,11.6,PI-.1,S('fabric',0xf2ae2c),'bread'],[-5.6,13.1,PI+.08,S('fabric',0x35a27a),'fruit']]){const g=stall(m);goods[k](g);L.add(g,x,0,z,{ry});L.block(x,0,z,3.5,1,1.35,ry);const M=new THREE.Matrix4().makeRotationY(ry).setPosition(x,0,z).multiply(new THREE.Matrix4().makeRotationX(.2).setPosition(0,2.42,.05));L._col(new THREE.BoxGeometry(4,.12,2.35),M)}
  // well: stone ring, little shingle roof, bucket that sways
  L.cyl(0,0,8.8,1.35,.95,stone,{n:24});ring(0,.86,8.8,1.5,.2);L.group.add(mesh(new THREE.CylinderGeometry(1.1,1.1,.02,24),mat(0x2f8fb8,{rough:.06}),0,1.075,8.8));for(let i=0;i<14;i++){const a=i/14*PI*2;deco(Math.cos(a)*1.32,.12+(i%2)*.4,8.8+Math.sin(a)*1.32,.42,.3,.2,i%3?stone2:trim,{ry:-a+PI/2})}
  for(const s of[-1,1])L.cyl(s*1.2,1,8.8,.11,2.1,dark,{n:10});L.group.add(mesh(cyl(.09,.09,2.7,10),wood,0,2.5,8.8,0,0,PI/2));
  for(const s of[-1,1])for(let i=0;i<4;i++)L.group.add(mesh(rbox(3.1,.1,.52,.04,1),tile,0,3.72-i*.2,8.8+s*(.18+i*.33),s*.55,0,0));L.block(0,3,8.8,3,.7,2);
  {const b=group(mesh(cyl(.02,.02,.9,6),cream,0,-.45,0),mesh(lathe([[0,0],[.17,0],[.24,.36],[.2,.36],[.15,.06],[0,.06]],14),wood,0,-1.28,0),mesh(torus(.22,.02,14).rotateX(PI/2),iron,0,-1.02,0));b.position.set(0,2.5,8.8);L.live(b,t=>{b.rotation.set(Math.sin(t*1.3)*.09,t*.2,Math.sin(t*1.7)*.07)})}
  const pile=(x,z,ry=0,n=3)=>{const c=Math.cos(ry),s=Math.sin(ry),at=(a,b)=>[x+a*c+b*s,z-a*s+b*c];let p=at(0,0);put('crate',p[0],0,p[1],ry);L.block(p[0],0,p[1],1.16,1.1,1.16,ry);if(n>1){p=at(1.2,.1);put('barrel',p[0],0,p[1],ry);L.block(p[0],0,p[1],.86,1.1,.86,ry)}if(n>2){put('crate',x,1.1,z,ry+.35,.85);L.block(x,1.1,z,1,.92,1,ry+.35)}if(n>3){p=at(-1.05,.2);put('sack',p[0],0,p[1],ry)}};
  const bale=(x,y,z,ry=0)=>{put('hay',x,y,z,ry);L.block(x,y,z,1.5,.85,.95,ry)};
  pile(-9.5,-13.8,.2,4);pile(6.2,-14.6,-.3,3);pile(-15.2,-5.4,.5,4);pile(10,1.6,.1,4);pile(-13.4,2,.9,2);pile(15.6,11.4,.4,3);pile(-2.7,5.6,.3,1);
  bale(9.8,0,-9.6,.3);bale(9.9,.85,-9.5,.7);bale(15,0,-5.2,1.2);bale(11,0,-13.4,1.45);bale(-12.6,0,-11.8,.1);bale(4.6,0,5.2,.5);bale(-1.2,0,-13.9,1.4);
  for(const[x,z,a]of[[12,18.7,0],[-12.5,18.7,.4],[-6,-18.6,.1],[8.5,-18.6,.3],[21.7,3.6,1.5],[-21.7,8.5,.2],[-21.7,-9,.5],[21.8,-8.5,.2]]){put('crate',x,W,z,a);L.block(x,W,z,1.16,1.1,1.16,a);put('barrel',x+(Math.abs(x)>20?0:1.2),W,z+(Math.abs(x)>20?1.2:0),a);L.block(x+(Math.abs(x)>20?0:1.2),W,z+(Math.abs(x)>20?1.2:0),.86,1.1,.86)}
  put('crate',3.2,W,-9,.2);L.block(3.2,W,-9,1.16,1.1,1.16,.2);put('barrel',-2.6,W,-1,.2);L.block(-2.6,W,-1,.86,1.1,.86);put('crate',1.6,R,-2.2,.4);L.block(1.6,R,-2.2,1.16,1.1,1.16,.4);put('crate',1.8,R,-8.4,.1);L.block(1.8,R,-8.4,1.16,1.1,1.16,.1);put('barrel',-4.6,R,-8.6);L.block(-4.6,R,-8.6,.86,1.1,.86);
  for(const[x,z]of[[-2.6,1.7],[2.6,1.7],[-8,15.8],[8.4,15.8],[-2.7,15.8],[2.7,15.8],[18.3,1.2],[-18.3,-7]])put('pot',x,0,z,r()*6,1.15);
  // hay cart
  {const w=()=>{const g=group(mesh(torus(.56,.09,22),dark),mesh(cyl(.14,.14,.2,12).rotateX(PI/2),brass));for(let i=0;i<8;i++)g.add(mesh(rbox(.08,.5,.07,.02,1),wood,Math.cos(i*PI/4)*.3,Math.sin(i*PI/4)*.3,0,0,0,i*PI/4-PI/2));return g};
   const g=group(mesh(rbox(2.7,.16,1.35,.05,1),wood,0,.86,0));for(const s of[-1,1]){g.add(mesh(rbox(2.7,.45,.1,.04,1),dark,0,1.12,s*.68,s*.2,0,0));for(const x of[-.8,.8]){const q=w();q.position.set(x,.62,s*.84);g.add(q)}g.add(mesh(rbox(1.7,.1,.1,.03,1),dark,2,.72,s*.4,0,0,-.16))}{const m=ball(1,20),q=m.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i),k=1+.09*Math.sin(x*7+z*5)+.07*Math.sin(y*9-x*4);q.setXYZ(i,x*1.3*k,y*.75*k,z*.66*k)}m.computeVertexNormals();const h=mesh(m,straw,0,1.3,0);g.add(h);for(const w of wisps(26,2.2,.7,1.1)){w.position.y+=1.1;g.add(w)}}L.add(g,-10.2,0,-1,{ry:.5});L.block(-10.2,0,-1,2.8,1.7,1.7,.5)}
  // training dummies in the east yard, weapon rack of toy shields in the keep
  for(const[x,z,a]of[[11.4,-6,.4],[14.6,-10.6,-.5]]){const g=group(mesh(cyl(.08,.1,1.5,10),dark,0,.75,0),mesh(cyl(.4,.5,.1,14),dark,0,.05,0),mesh(rbox(.62,.8,.42,.16,2),S('fabric',0xe6cd9c),0,1.2,0),mesh(cyl(.07,.07,1.5,10),wood,0,1.4,0,0,0,PI/2),mesh(ball(.27,14),S('fabric',0xe6cd9c),0,1.85,0),mesh(cyl(.3,.3,.05,20).rotateX(PI/2),cream,0,1.22,.22),mesh(cyl(.2,.2,.06,20).rotateX(PI/2),reds,0,1.22,.225),mesh(cyl(.09,.09,.07,16).rotateX(PI/2),cream,0,1.22,.23),mesh(lathe([[.4,0],[.3,.1],[.28,.28],[0,.4]],14),iron,0,1.92,0));L.add(g,x,0,z,{ry:a});L.block(x,0,z,.6,2.1,.5,a)}
  const shield=(x,y,z,ry,c)=>{const s=new THREE.Shape();s.moveTo(-.42,.5);s.quadraticCurveTo(0,.62,.42,.5);s.quadraticCurveTo(.46,-.2,0,-.62);s.quadraticCurveTo(-.46,-.2,-.42,.5);L.add(group(mesh(extrude(s,.07,.03,2),brass),mesh(extrude(s,.1,.02,2),plastic(c),0,0,.03,0,0,0,.84),mesh(ball(.12,12),brass,0,.05,.1)),x,y,z,{ry})};
  [[6.33,2.3,-8.6,-PI/2,C.blue],[6.33,2.3,-1.4,-PI/2,C.red],[-3.6,5.9,.32,PI,C.green],[3.2,2.4,-10.3,0,C.amber],[-3.2,2.4,-10.3,0,C.teal]].forEach(a=>a[0]===-3.6?0:shield(...a));

  /* ---- light, banners, flags ---- */
  for(const[x,y,z,a]of[[-2.3,2.5,1.15,0],[2.3,2.5,1.15,0],[-2.1,2.4,-11.15,PI],[2.1,2.4,-11.15,PI],[7.15,2.4,-7.1,PI/2],[-7.15,2.4,-7,-PI/2],[-6.3,2.6,-7.0+.3,PI/2],[6.3,2.6,-3,-PI/2],[-2.3,2.7,.3,PI],[2.3,2.7,.3,PI],[2.6,2.6,Z-.1,PI],[-2.6,2.6,Z-.1,PI]])put('sconce',x,y,z,a);
  L.light(0,2.9,-5,0xffb765,13,11);L.light(0,W+2.7,-5,0xffb765,10,10);
  const emblem=(c,f)=>canvasTex(256,512,(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);for(let i=0;i<40;i++){g.fillStyle=`rgba(${i%2?'255,255,255':'60,0,20'},.035)`;g.fillRect(i*6.4,0,3,h)}g.strokeStyle=f;g.lineWidth=12;g.strokeRect(20,-20,w-40,h+40);g.fillStyle=f;const e=(x,y,a,b,t=0)=>{g.beginPath();g.ellipse(x,y,a,b,t,0,7);g.fill()};
   e(128,262,46,38);e(74,212,17,24,-.4);e(110,186,18,27,-.1);e(148,186,18,27,.1);e(184,212,17,24,.4);g.beginPath();g.moveTo(74,140);g.lineTo(66,82);g.lineTo(99,108);g.lineTo(128,68);g.lineTo(157,108);g.lineTo(190,82);g.lineTo(182,140);g.closePath();g.fill();for(let i=0;i<3;i++)e(128,350+i*42,9,13)});
  const bm=[emblem('#d63f34','#ffd86b'),emblem('#2b6fc0','#ffe9b8')].map(t=>new THREE.MeshStandardMaterial({map:t,roughness:.8,side:THREE.DoubleSide}));
  const bgeo=(w,h)=>{const g=new THREE.PlaneGeometry(w,h,10,14).translate(0,-h/2,0),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),k=-p.getY(i)/h;p.setZ(i,Math.sin(x*7/w+k*2)*.09*k+.05);if(k>.99)p.setY(i,-h-(Math.abs(x)/w-.25)*.9)}g.computeVertexNormals();return g},ban=[];
  const banner=(x,y,z,ry,w,h,k)=>{const g=bake(group(mesh(bgeo(w,h),bm[k]),mesh(cyl(.06,.06,w+.35,10),brass,0,0,.04,0,0,PI/2),mesh(ball(.11,10),brass,-w/2-.2,0,.04),mesh(ball(.11,10),brass,w/2+.2,0,.04)));g.position.set(x,y,z);g.rotation.order='YXZ';g.rotation.y=ry;ban.push(g);L.dynamic.add(g)};
  banner(-2.35,R-.75,1.2,0,1.15,3,0);banner(2.35,R-.75,1.2,0,1.15,3,0);banner(-7.18,3.5,-4,-PI/2,1.3,2.7,1);banner(7.18,R-.75,-6,PI/2,1.4,3.2,1);banner(-13,3.7,Z-.1,PI,1.4,2.8,1);banner(13,3.7,Z-.1,PI,1.4,2.8,0);banner(-6,3.7,.1-Z,0,1.4,2.8,0);banner(6,3.7,.1-Z,0,1.4,2.8,1);
  L.tick.push(t=>{for(let i=0;i<ban.length;i++)ban[i].rotation.x=-.03+Math.sin(t*1.4+i*1.9)*.028});
  // pennants: one waving shape, many copies
  {const g=new THREE.PlaneGeometry(1,1,12,4).translate(.5,0,0),p=g.attributes.position,n=g.attributes.normal,bx=[];for(let i=0;i<p.count;i++){const x=p.getX(i);p.setY(i,p.getY(i)*(1-.62*x));bx.push(x)}
   const list=[[-1.5,14,-5,3.4,2.1,0xe8453c],[22,17.6,19,2,1.2,0xffb52e],[-22,17.6,-19,2,1.2,0xffb52e],[-3.7,13.2,20.7,1.5,.9,0xe8453c],[3.7,13.2,20.7,1.5,.9,0xe8453c],[23.2,13.6,-20.2,1.5,.9,0x3b7fc4],[-23.2,13.6,20.2,1.5,.9,0x3b7fc4],[-7,14.8,1,1.3,.8,0xffb52e],[7,14.8,1,1.3,.8,0xffb52e],[-7,14.8,-11,1.3,.8,0xffb52e],[7,14.8,-11,1.3,.8,0xffb52e]];
   const I=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({roughness:.75,side:THREE.DoubleSide}),list.length),M=new THREE.Matrix4(),q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),.5),c=new THREE.Color();list.forEach((f,i)=>{I.setMatrixAt(i,M.compose(new THREE.Vector3(f[0],f[1]-f[4]*.6,f[2]),q,new THREE.Vector3(f[3],f[4],f[3])));I.setColorAt(i,c.set(f[5]))});I.frustumCulled=false;I.castShadow=false;
   L.live(I,t=>{for(let i=0;i<bx.length;i++){const x=bx[i],a=x*8-t*6.5;p.setZ(i,Math.sin(a)*.13*x);const s=-Math.cos(a)*1.0*x,l=1/Math.hypot(s,1);n.setXYZ(i,s*l,0,l)}p.needsUpdate=n.needsUpdate=true})}
  // bunting is for fairs: here a rope of laundry-size pennons only over the market
  for(const[a,b]of[[[-2.6,3.9,3.1],[-14.5,3.6,Z-.1]],[[2.6,3.9,3.1],[11.4,3.6,Z-.1]]]){const P=k=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k-Math.sin(k*PI)*.7,a[2]+(b[2]-a[2])*k];L.group.add(mesh(tube([0,.25,.5,.75,1].map(P),.025,20),dark));const ry=-Math.atan2(b[2]-a[2],b[0]-a[0]),n=16;for(let i=1;i<n;i++){const p=P(i/n);put(['penA','penB','penC'][i%3],p[0],p[1],p[2],ry)}}

  /* ---- gameplay spots ---- */
  L.pad(-4.2,0,5.4,11,[0,-5]);L.pad(-16,0,1.3,6,[-2.8,0]);L.pad(6.6,W,18,8,[-1.5,-12]);L.pad(-3.6,0,-14.4,11,[0,4.4]);
  L.shrine(0,0,-5);L.shrine(12.8,0,-8,PI/2);L.shrine(-14,0,7.4,-PI/2);
  L.health(-1.5,R,-8);L.health(0,W,18);L.health(21,W,-15);
  look(-14.6,0,12.9,-14.3,0);look(9.5,0,8.4,0,5);look(-9.5,0,3.4,4,3.2);look(16.1,0,1.8,16.2,-12);look(9.2,0,-14.6,14,-5);look(-14.5,0,-11.6,-4,-14);look(-11,0,-5.4,-15,3);look(2.4,0,14,0,3);
  look(0,W,-18.2,0,8);look(-21,W,2.5,0,5);look(21,W,7.5,0,5);look(-9,W,18,0,-2);look(1,W,-5,0,9);look(0,R,-1,0,12);look(16.4,0,9.4,4,8);look(15.4,W,17.5,2,4);

  // ivy softens the big plain walls; daisies in the grass
  {const q=rng(23),A=[],B=[],g=(...a)=>ivy(q,...a).forEach((p,i)=>(i%6?A:B).push(p)),k=11.02;
   g(-6.6,-k,-4.4,-k,.1,6.6,PI,46);g(3,-k,6.4,-k,.1,5.4,PI,40);g(7.02,-9.8,7.02,-7,.1,5.6,PI/2,34);g(-7.02,-6.4,-7.02,-4.9,.1,3.5,-PI/2,16);
   for(const s of[-1,1]){g(-16.8,s*(Z-.02),-14.2,s*(Z-.02),.1,3.9,s>0?PI:0,34);g(8,s*(Z-.02),11.6,s*(Z-.02),.6,3.95,s>0?PI:0,38,{down:1});g(s*(X-.02),-1.5,s*(X-.02),3.2,.1,3.9,-s*PI/2,40)}
   g(-3.4,1.05,-1.9,1.05,4.2,7,0,14,{down:1});
   L.scatter(ivyProto(),A);L.scatter(ivyProto(0xfff1d6),B);const T=[];for(const[x,z,a,b]of[[-13.5,-13,3.2,2],[13.2,-7.5,3.6,3.4],[-10,13.6,3.4,1.6],[9.5,13.8,2.6,1.4],[-12,-5,2.2,1.5]])for(let i=0;i<16;i++){const t=q()*6.28,d=Math.sqrt(q())*.92;T.push([x+Math.cos(t)*a*d,.05,z+Math.sin(t)*b*d,q()*6,.6+q()*.5])}
   L.scatter(tuft(0xfff6e6),T.filter((_,i)=>i%3));L.scatter(tuft(C.coral),T.filter((_,i)=>i%3===0))}

  /* ---- instanced pieces ---- */
  const pen=c=>mesh(extrude([[-.24,0],[.24,0],[0,-.52]],.02,.008,1),matte(c));
  const parts={crate,barrel,hay,sack,pot,merlon:group(mesh(rbox(.86,.66,.44,.06,1),stone,0,.33,0),mesh(rbox(.98,.13,.58,.05,1),trim,0,.68,0)),corbel:group(mesh(rbox(.34,.26,.42,.06,1),trim,0,.34,0),mesh(new THREE.BoxGeometry(.28,.24,.26),stone2,0,.13,-.05)),
   brickA:mesh(rbox(.62,.3,.1,.05,1),stone2),brickB:mesh(rbox(.56,.3,.12,.05,1),trim),slit:group(mesh(rbox(.62,1.5,.2,.08,1),trim,0,.6,0),mesh(rbox(.2,1.05,.24,.08,1),mat(0x3a2c2a,{rough:.9}),0,.6,0)),
   pole:mesh(cyl(.05,.05,1.6,8),brass),lantern:group(mesh(rbox(.3,.9,.3,.04,1),stone,0,.45,0),mesh(rbox(.42,.1,.42,.03,1),trim,0,.92,0),mesh(cyl(.12,.12,.28,10),glow(0xffc25a,2),0,1.12,0),mesh(cone(.24,.22,10),iron,0,1.37,0)),
   sconce:group(mesh(rbox(.2,.42,.07,.03,1),iron,0,0,.03),mesh(rbox(.07,.07,.3,.02,1),iron,0,-.08,.16),mesh(lathe([[.05,0],[.13,.16],[.1,.16],[0,.05]],10),iron,0,-.1,.32),mesh(lathe([[0,0],[.1,.08],[.11,.17],[.05,.32],[0,.42]],10),glow(0xffb040,2.6),0,.02,.32)),
   tuft:group(...Array.from({length:6},(_,i)=>mesh(cone(.05,.34+.1*(i%3),4),i%2?leaf:leaf2,Math.cos(i)*.12,.15,Math.sin(i)*.12,Math.sin(i)*.4,0,-Math.cos(i)*.4))),penA:pen(0xe0483b),penB:pen(0xfff1d6),penC:pen(0xffb52e)};

  /* ---- the country outside ---- */
  const hill=(x,z)=>{const d=Math.hypot(x,z),k=Math.min(1,Math.max(0,(d-48)/70));const a=Math.atan2(z,x),b=Math.min(1,Math.max(0,(d-35-1.5*Math.sin(a*3+1)-1.1*Math.sin(a*7))/6));return -4.4+b*b*(3-2*b)*2.9+k*k*(3-2*k)*(9+8*Math.sin(x*.021+1.3)*Math.cos(z*.024)+5*Math.sin(x*.05+z*.037))};
  {const g=new THREE.RingGeometry(26,330,72,26),p=g.attributes.position,u=g.attributes.uv;g.rotateX(-PI/2);for(let i=0;i<p.count;i++){const d=Math.hypot(p.getX(i),p.getZ(i)),t=(d-26)/304,f=(26+304*t*t)/d,x=p.getX(i)*f,z=p.getZ(i)*f;p.setX(i,x);p.setZ(i,z);p.setY(i,hill(x,z));u.setXY(i,x*.35,z*.35)}g.computeVertexNormals();const m=mesh(g,grass);m.castShadow=false;L.group.add(m);
   const w=new THREE.Mesh(new THREE.RingGeometry(12,44,64,1).rotateX(-PI/2),new THREE.MeshStandardMaterial({roughness:.16,map:canvasTex(512,512,(g,w,h)=>{g.fillStyle='#2f8fa6';g.fillRect(0,0,w,h);const q=rng(3);for(let i=0;i<70;i++){g.strokeStyle=`rgba(${i%3?'150,225,225':'20,90,120'},.35)`;g.lineWidth=3+q()*5;const x=q()*w,y=q()*h,l=30+q()*60;for(const ox of[-w,0,w])for(const oy of[-h,0,h]){g.beginPath();g.moveTo(x+ox-l/2,y+oy);g.quadraticCurveTo(x+ox,y+oy-12-q()*6,x+ox+l/2,y+oy);g.stroke()}}},{repeat:[1,1]})}));
   {const p=w.geometry.attributes.position,u=w.geometry.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/11,p.getZ(i)/11)}w.position.y=-2.5;w.receiveShadow=true;L.live(w,t=>{w.material.map.offset.set(t*.012,Math.sin(t*.4)*.02)});
   deco(0,-.75,30,3.8,.22,19,wood);for(const s of[-1,1]){deco(s*1.85,-.6,30,.2,.26,19,dark);for(let i=0;i<4;i++)deco(s*1.85,-4.4,23+i*5,.32,4.7,.32,dark)}}
  const tree=group(mesh(cyl(.3,.5,2.4,8),dark,0,1.2,0),...[[0,4,0,1.9,leaf],[1.1,3.2,.4,1.35,leaf],[-1,3.4,-.5,1.45,leaf2],[.1,5.4,.2,1.25,leaf2]].map(b=>mesh(ball(b[3],9),b[4],b[0],b[1],b[2]))),pine=group(mesh(cyl(.25,.35,1.4,8),dark,0,.7,0),...[[2,2.6,1.2],[1.6,2.4,2.7],[1.1,2.2,4.2]].map(b=>mesh(cone(b[0],b[1],10),matte(0x4e8f4a),0,b[2]+b[1]/2,0)));
  const T=[],Pn=[],H=[];for(let i=0;i<120;i++){const a=r()*PI*2,d=46+Math.pow(r(),1.4)*120,x=Math.cos(a)*d,z=Math.sin(a)*d;(i%3?T:Pn).push([x,hill(x,z)-.2,z,r()*6,.9+r()*.9])}
  const roofShape=[[-2.7,0],[2.7,0],[0,2.7]],house=group(mesh(rbox(4.4,3.2,5.4,.1,1),matte(0xfff0d2),0,1.6,0),mesh(extrude(roofShape,6.2,.08,1),matte(0xd8583c),0,3,0),mesh(rbox(.7,1.8,.7,.06,1),matte(0xc99a6a),1.3,5,1.4),mesh(rbox(1,1.8,.12,.04,1),dark,0,.9,2.75),...[-1.4,1.4].map(x=>mesh(rbox(.8,.8,.1,.03,1),glow(0xffc870,.9),x,2,2.72)),...[-1.1,1.1].map(z=>mesh(rbox(.1,.9,.9,.03,1),glow(0xffc870,.9),-2.24,1.8,z)),...[-2.1,2.1].map(x=>mesh(rbox(.2,3.1,.14,.03,1),dark,x,1.6,2.72)),mesh(rbox(4.4,.2,.14,.03,1),dark,0,2.95,2.74));
  for(const[a,d]of[[2.75,82],[2.86,90],[2.95,80],[3.04,94],[3.13,84],[2.82,101],[3.0,106],[3.2,98],[4.5,86],[4.6,96],[4.7,85],[4.8,99],[.7,92],[.8,102],[.6,104]]){const x=Math.sin(a)*d,z=Math.cos(a)*d;H.push([x,hill(x,z)-.3,z,a+PI+(r()-.5),1.25])}
  L.scatter(tree,T);L.scatter(pine,Pn);L.scatter(house,H);
  for(let i=0;i<16;i++){const a=i/16*PI*2+r()*.2,h=34+r()*34,g=new THREE.ConeGeometry(48+r()*22,h,9,4),p=g.attributes.position;for(let k=0;k<p.count;k++)p.setXYZ(k,p.getX(k)*(1+.15*Math.sin(k*3.1)),p.getY(k)+2*Math.sin(k*1.7),p.getZ(k)*(1+.12*Math.cos(k*2.3)));g.computeVertexNormals();const m=mesh(g,matte(i%2?0x8fa9b8:0xa3b5b4),Math.sin(a)*300,h/2-6,Math.cos(a)*300);m.castShadow=false;L.group.add(m)}
  // windmill on the hill behind the keep, sails turning; smoke from the village
  {const x=-34,z=-72,y=hill(x,z);L.add(group(mesh(lathe([[4,0],[3.6,3],[2.7,10],[2.5,10.6]],22),matte(0xfff0d2)),mesh(shingles(3.1,3.4,6,22),matte(0xd8583c),0,10.6,0),mesh(rbox(1.5,2.6,.3,.08,1),dark,0,1.4,3.85),mesh(cyl(4.4,4.6,.4,22),dark,0,3.2,0)),x,y,z);
   const s0=group(mesh(ball(.55,12),brass));for(let i=0;i<4;i++){const b=group(mesh(rbox(.24,8,.2,.05,1),dark,0,4.2,0),mesh(rbox(1.7,6,.08,.03,1),cream,.95,4.9,0));for(let k=0;k<5;k++)b.add(mesh(rbox(1.8,.12,.16,.03,1),dark,.95,2.4+k*1.25,0));b.rotation.z=i*PI/2;s0.add(b)}const s=bake(s0);s.position.set(x+.9,y+10,z+3.6);s.rotation.order='YXZ';s.rotation.y=.3;L.live(s,t=>{s.rotation.z=t*.45})}
  {const n=12,I=new THREE.InstancedMesh(ball(1,10),new THREE.MeshStandardMaterial({color:0xfff3e0,roughness:1}),n),M=new THREE.Matrix4(),q=new THREE.Quaternion(),p=new THREE.Vector3(),s=new THREE.Vector3(),src=[H[1],H[9],H[13]];I.frustumCulled=false;L.live(I,t=>{for(let i=0;i<n;i++){const k=(t*.07+(i/3|0)/4+(i%3)*.09)%1,h=src[i%3],w=Math.sin(k*PI)*(.6+k*1.6);I.setMatrixAt(i,M.compose(p.set(h[0]+k*5,h[1]+8+k*12,h[2]),q,s.set(w,w,w)))}I.instanceMatrix.needsUpdate=true})}
  for(const k in N)L.scatter(parts[k],N[k]);
 }};
