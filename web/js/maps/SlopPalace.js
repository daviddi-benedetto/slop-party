// Slop Palace: the Zombies map, the building itself. Walls, floors, roofs, balcony, stage, tower and stairs after palace/plan.js. What stands inside comes from palace/rooms.js, the outside from palace/yard.js.
import {THREE,C,mat,matte,plastic,metal,glow,glass,mesh,group,rbox,cyl,ball,lathe,torus,extrude,tube,canvasTex} from './lean.js';
import {rng} from '../util.js';import {G} from '../game/state.js';import {PLAN,ROOMS,WALL} from './palace/plan.js';
const PI=Math.PI,H=PI/2,T=WALL/2,HOUSE=ROOMS.filter(q=>q.h),R=Object.fromEntries(ROOMS.map(q=>[q.id,q]));
const SUN={az:210,el:38},AZ=SUN.az*PI/180,EL=SUN.el*PI/180,MOVE=[-Math.sin(AZ)/Math.tan(EL),-Math.cos(AZ)/Math.tan(EL)];      // how far moonlight travels sideways per metre it falls
// Holes in the roofs: where the moon gets in. [room, x0,x1,z0,z1, panes left, broken]
const HOLES=[['hall',-8,-3,-5.5,-1.5,3,1],['hall',5,8.6,-3.5,.5,4,0],['arcade',-31,-27,8,12,2,1],['play',18,22,9,13,5,0],['play',30,34,6,10,6,0],['kitchen',24,29,-14,-11,5,0],['stage',-6.5,-2.5,-28,-25,1,1]],DOME={x:0,z:20,r:2.6};
/** What is left of a strip a..b, y0..y1 of a wall when the openings are cut out: [from,to,bottom,top]. */
const cut=(a,b,y0,y1,ops)=>{const out=[],xs=[...new Set([a,b,...ops.flatMap(o=>[o.c-o.w/2,o.c+o.w/2])])].filter(x=>x>=a&&x<=b).sort((p,q)=>p-q);let last=null;
 for(let i=0;i<xs.length-1;i++){const p=xs[i],q=xs[i+1],m=(p+q)/2,o=ops.find(o=>Math.abs(m-o.c)<o.w/2),put=(l,h)=>{if(h-l<.01)return;if(last&&last[1]===p&&last[2]===l&&last[3]===h&&!o)last[1]=q;else out.push(last=[p,q,l,h])};if(!o)put(y0,y1);else{last=null;put(y0,Math.min(y1,o.y0));put(Math.max(y0,o.y1),y1);last=null}}return out};
const openings=(x,at,a,b)=>[...PLAN.doors.map(d=>({...d,y0:0,y1:d.h})),...PLAN.windows.map(w=>({...w,y0:w.y,y1:w.y+w.h}))].filter(o=>Math.abs(Math.sin(o.ry))>.9!==x&&Math.abs((x?o.z:o.x)-at)<.1&&(x?o.x:o.z)>a&&(x?o.x:o.z)<b).map(o=>({c:x?o.x:o.z,w:o.w,y0:o.y0,y1:o.y1}));
const SIDES=q=>[{x:true,at:q.z0,d:1,a:q.x0,b:q.x1},{x:true,at:q.z1,d:-1,a:q.x0,b:q.x1},{x:false,at:q.x0,d:1,a:q.z0,b:q.z1},{x:false,at:q.x1,d:-1,a:q.z0,b:q.z1}];
/** Bowling alley carpet: rockets, planets and squiggles on midnight blue. */
const rockets=()=>canvasTex(1024,1024,(g,w)=>{g.fillStyle='#24305e';g.fillRect(0,0,w,w);const r=rng(11),wrap=(x,y,s,a,f)=>{for(const i of[-1,0,1])for(const j of[-1,0,1]){g.save();g.translate(x+i*w,y+j*w);g.rotate(a);g.scale(s,s);f();g.restore()}},P=['#f2b84b','#4fb3d9','#e8604c','#f3e7cf','#5fc09a'];g.lineCap=g.lineJoin='round';
 for(let i=0;i<150;i++){const x=r()*w,y=r()*w,c=P[i%5];wrap(x,y,1,0,()=>{g.fillStyle=c;g.globalAlpha=.75;g.beginPath();g.arc(0,0,3+i%4,0,7);g.fill()})}g.globalAlpha=1;
 [[170,190,-.5],[640,120,.7],[880,470,-.9],[380,560,.35],[120,820,1.1],[690,850,-.25]].forEach(([x,y,a],i)=>wrap(x,y,1.25,a,()=>{g.fillStyle='#f2b84b';g.beginPath();g.moveTo(-15,58);g.quadraticCurveTo(0,112,15,58);g.fill();g.fillStyle='#e8604c';for(const s of[-1,1]){g.beginPath();g.moveTo(s*20,18);g.quadraticCurveTo(s*52,42,s*44,74);g.lineTo(s*14,54);g.fill()}g.fillStyle=i%2?'#f3e7cf':'#4fb3d9';g.beginPath();g.moveTo(0,-74);g.quadraticCurveTo(44,-14,19,56);g.lineTo(-19,56);g.quadraticCurveTo(-44,-14,0,-74);g.fill();g.fillStyle='#24305e';g.beginPath();g.arc(0,-14,12,0,7);g.fill();g.fillStyle='#e8604c';g.beginPath();g.moveTo(0,-74);g.quadraticCurveTo(18,-54,22,-40);g.lineTo(-22,-40);g.quadraticCurveTo(-18,-54,0,-74);g.fill()}));
 [[410,250,34],[880,220,26],[640,420,30],[170,560,30],[430,870,36],[930,760,30]].forEach(([x,y,s],i)=>wrap(x,y,1,.4*(i-2),()=>{g.fillStyle=P[(i*2+4)%5];g.beginPath();g.arc(0,0,s,0,7);g.fill();g.lineWidth=8;g.strokeStyle='#f3e7cf';g.beginPath();g.ellipse(0,0,s*1.75,s*.42,0,.35,PI-.35);g.stroke()}));
 [[300,60],[800,640],[250,720],[560,700],[520,20]].forEach(([x,y],i)=>wrap(x,y,1,i*1.3,()=>{g.strokeStyle=P[(i+1)%5];g.lineWidth=10;g.beginPath();for(let k=0;k<=36;k++)g.lineTo(k*4-72,Math.sin(k*.52)*16);g.stroke()}))});

const MAP={id:'SlopPalace',name:'Slop Palace',blurb:'The birthday party that never ended.',
 sky:{top:0x0f1a3c,horizon:0x4a5f8f,ground:0x20263a,sun:{...SUN,color:0xbcd0ff,intensity:.9},fog:{color:0x26345c,near:25,far:150},ambient:.8,clouds:.5},
 build(L){L.zom=PLAN;const S=L.surface,r=rng(23),root=L.group,N={},put=(k,x,y,z,ry=0,s=1)=>(N[k]||=[]).push([x,y,z,ry,s]);
  const cream=matte(0xeadfc6),ivory=plastic(0xf4ead2),navy=matte(0x2f4672),blue=plastic(0x3f8fd6),red=plastic(0xd9503f),amber=plastic(C.amber),mint=plastic(0x63bfa0),steel=metal(0x7a8596),iron=metal(0x4a5264),brass=metal(C.gold),dark=matte(0x4c3a30),
   oak=S('planks',0xa87a4e),beam=S('planks',0x6d4e38),board=S('planks',0x8a6547),ply=S('woodboard',0xb58a5a),conc=S('concrete',0x8d93a0),brick=S('brick',0x8f5f55),grate=S('grate',0x7f8b9c),tin=S('metalpanel',0x5f86a8);
  const pane=glass(0x9cc4ee,.28);
  const carpet=new THREE.MeshStandardMaterial({roughness:1,map:rockets()});carpet.name='surf_carpet';{                                  // the name is what feet, dust and bullet marks ask for
   const t=carpet.map,n=S('carpet',0xffffff).normalMap;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1/6,1/6);t.anisotropy=8;if(n){carpet.normalMap=n;carpet.normalScale=new THREE.Vector2(.6,.6)}}
  // seen, never touched · a flat painted shape on a floor (uvs in metres, so the paint keeps the grain) · a box between two points
  const deco=(x,y,z,w,h,d,m,o={})=>L.box(x,y,z,w,h,d,m,{collide:false,r:Math.min(w,h,d)<.19?0:.03,...o});
  const flat=(shape,m,x,y,z)=>{const g=(shape instanceof THREE.Shape?new THREE.ShapeGeometry(shape,20):shape).rotateX(-H).translate(x,y,z),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i),p.getZ(i));const e=mesh(g,m);e.castShadow=false;root.add(e)};
  const bar=(a,b,w,h,m)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),e=mesh(Math.min(w,h)<.19?new THREE.BoxGeometry(w,h,A.distanceTo(B)):rbox(w,h,A.distanceTo(B),.03),m);e.position.copy(A).add(B).multiplyScalar(.5);e.lookAt(B);root.add(e);return e};
  const area=(x0,x1,z0,z1,y,m,o)=>L.floor((x0+x1)/2,y,(z0+z1)/2,x1-x0,z1-z0,m,o);

  /* ---- what the rooms wear: panelling up to low, wall above it, trim, floor, roof ---- */
  const wear={lobby:{low:1.15,a:S('woodboard',0x4678ad),b:S('plaster',0xe6dcc6),t:ivory,c:S('plaster',0xcfd6e2)},hall:{low:1.3,a:S('woodboard',0xa8493f),b:S('plaster',0x7f9ccb),t:ivory,c:S('planks',0x5a4a46)},
   arcade:{low:1,a:S('woodboard',0x2f4378),b:S('plaster',0x4f6cb0),t:amber,c:S('plaster',0x34436f)},play:{low:1.6,a:S('plaster',0x5aa7dd),b:S('plaster',0x8fc8ec),t:ivory,c:S('planks',0xaebccb)},
   kitchen:{low:2,a:S('tiles',0xe6edf2),b:S('plaster',0x9fd0c4),t:red,c:S('plaster',0xd2dbe0)},stage:{low:.9,a:conc,b:brick,t:dark,c:S('planks',0x4d4038)}};
  L.floor(0,-.02,0,150,130,S('asphalt',0x565b6b));
  const layer=(s,off,th,list,y,m,solid)=>{for(const[p,q,l,h]of list)s.x?L.box((p+q)/2,y+l,s.at+off,q-p,h-l,th,m,{r:0,collide:solid}):L.box(s.at+off,y+l,(p+q)/2,th,h-l,q-p,m,{r:0,collide:solid})};
  const strip=(s,y,h,dep,m,a=s.a,b=s.b)=>{for(const[p,q,l,t]of cut(a,b,y,y+h,openings(s.x,s.at,s.a,s.b).map(o=>({...o,w:o.w+.5}))))if(t-l>h*.6){const o=s.at+s.d*(T+dep/2-.01);s.x?deco((p+q)/2,l,o,q-p,t-l,dep,m):deco(o,l,(p+q)/2,dep,t-l,q-p,m)}};
  for(const q of HOUSE){const W=wear[q.id];for(const s of SIDES(q)){const ops=openings(s.x,s.at,s.a,s.b);
    layer(s,s.d*T/2,T,cut(s.a,s.b,0,W.low,ops),0,W.a,true);layer(s,s.d*T/2,T,cut(s.a,s.b,W.low,q.h,ops),0,W.b,true);
    strip(s,0,.26,.09,q.id==='kitchen'?navy:W.t);strip(s,W.low-.07,.15,.08,W.t);strip(s,q.h-.3,.3,.16,W.t);strip(s,q.h-.44,.16,.08,W.t);
    // where no other room stands behind it: the outside skin, a plinth and a coping
    let free=[[s.a,s.b]];for(const o of HOUSE)if(o!==q)for(const k of SIDES(o))if(k.x===s.x&&k.at===s.at&&k.d!==s.d)free=free.flatMap(([a,b])=>[[a,Math.min(b,k.a)],[Math.max(a,k.b),b]].filter(e=>e[1]-e[0]>.05));
    for(const[a,b]of free){layer(s,-s.d*T/2,T,cut(a,b,0,q.h+.7,ops),0,brick,true);const e={...s,d:-s.d};strip(e,0,.5,.12,conc,a,b);strip(e,q.h-.2,.22,.14,cream,a,b);const m=(a+b)/2;s.x?deco(m,q.h+.7,s.at,b-a+.3,.18,.8,cream):deco(s.at,q.h+.7,m,.8,.18,b-a+.3,cream);
     s.x?L.block(m,q.h+.7,s.at,b-a,30,.6):L.block(s.at,q.h+.7,m,.6,30,b-a)}}}                                    // nobody climbs onto the roofs: zombies could not follow
  // casings: doors get fat posts, a lintel and a brass button, windows a frame and a deep sill
  const frame=(o,sill)=>{const g=new THREE.Group(),w=sill?.17:.3,h=o.h,m=sill?ivory:cream,d=WALL+(sill?.16:.24);for(const s of[-1,1])g.add(mesh(rbox(w,h+(sill?.1:0),d,.04),m,s*(o.w/2+w/2),h/2,0),...(sill?[]:[mesh(rbox(w+.12,.34,d+.1,.05),navy,s*(o.w/2+w/2),.17,0)]));
   g.add(mesh(rbox(o.w+w*2+(sill?.1:.36),sill?.2:.36,d+.08,.05),m,0,h+(sill?.1:.18),0));if(sill)g.add(mesh(rbox(o.w+.6,.12,WALL+.42,.05),m,0,-.05,0));else{g.add(mesh(rbox(o.w*.42,.5,d+.16,.08),navy,0,h+.24,0));for(const s of[-1,1])g.add(mesh(cyl(.15,.15,.05,16).rotateX(H),brass,0,h+.24,s*(d/2+.09)))}
   L.add(g,o.x,o.y,o.z,{ry:o.ry})};
  for(const d of PLAN.doors)frame(d);for(const w of PLAN.windows){frame(w,true);const a=Math.abs(Math.sin(w.ry))>.9;L.block(w.x,w.y,w.z,a?.3:w.w,w.h,a?w.w:.3,0,true)}           // shots fly through windows, people do not

  /* ---- floors ---- */
  const squares=(q,n,m,m2)=>{const w=(q.x1-q.x0)/n,k=Math.round((q.z1-q.z0)/w),d=(q.z1-q.z0)/k,P=[[],[]];for(let i=0;i<n;i++)for(let j=0;j<k;j++){const x=q.x0+i*w,z=q.z0+j*d;P[(i+j)&1].push([x,z,x+w,z+d])}
   P.forEach((l,c)=>{const p=[],nn=[],u=[],I=[];l.forEach(([a,b,e,f],i)=>{p.push(a,.004,b,a,.004,f,e,.004,f,e,.004,b);u.push(a,b,a,f,e,f,e,b);for(let k=0;k<4;k++)nn.push(0,1,0);I.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3)});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(I);const e=mesh(g,c?m2:m);e.castShadow=false;root.add(e)})};
  const ground=(id,m)=>{const q=R[id];area(q.x0,q.x1,q.z0,q.z1,0,m)},disc=(x,z,r1,m,r0=0,y=.012)=>flat(r0?new THREE.RingGeometry(r0,r1,48):new THREE.CircleGeometry(r1,48),m,x,y,z);
  ground('lobby',conc);squares(R.lobby,20,S('marble',0xf2e8d4),S('marble',0x3f5f94));
  ground('hall',oak);ground('arcade',carpet);ground('play',S('rubber',0x4f8fc9));ground('kitchen',S('tiles',0xdfe6ea));ground('stage',S('concrete',0x767c8a));
  {const s=(R0,r0,n)=>{const q=new THREE.Shape();for(let i=0;i<n*2;i++){const a=i/n*PI,k=i%2?r0:R0;q[i?'lineTo':'moveTo'](Math.sin(a)*k,Math.cos(a)*k)}return q},P=c=>S('planks',c);            // the painted dance floor: a compass star for a party
   disc(0,0,4.6,P(0xf0e2c4));disc(0,0,4.35,P(0x3d6cab),0,.016);flat(s(4.2,1.7,8),P(0xf0e2c4),0,.02,0);flat(s(3.1,1.2,8),P(0xe2a93d),0,.024,0);disc(0,0,1.25,P(0xc9503f),0,.028);disc(0,0,.8,P(0xf0e2c4),0,.032);for(let i=0;i<16;i++){const a=(i+.5)/16*PI*2;disc(Math.cos(a)*4.05,Math.sin(a)*4.05,.13,P(0xe2a93d),0,.024)}}
  disc(25,18,6.6,S('rubber',0xe9bd55));disc(25,18,6,S('rubber',0x5fb79c),0,.016);disc(35.5,24,3,S('rubber',0xd9695a));disc(18,12,2.4,S('rubber',0xe9bd55));
  for(const[x,z,w,d]of[[27,3,4,1.4],[15,-4,1.6,4],[15,-15,1.6,4]])deco(x,0,z,w,.02,d,S('rubber',0x5a6474),{r:0});                                                                  // door mats in the kitchen
  for(const z of[-19.4,-16.6])deco(0,0,z,21,.012,.18,S('hazard',0xffffff),{r:0});

  /* ---- roofs with holes ---- */
  const roofs=(q,holes)=>{const X=[...new Set([q.x0,q.x1,...holes.flatMap(h=>[h[0],h[1]])])].sort((a,b)=>a-b),m=wear[q.id].c;for(let i=0;i<X.length-1;i++){const c=(X[i]+X[i+1])/2;let z=q.z0;for(const h of holes.filter(h=>c>h[0]&&c<h[1]).sort((a,b)=>a[2]-b[2])){area(X[i],X[i+1],z,h[2],q.h+.4,m,{t:.4});z=h[3]}area(X[i],X[i+1],z,q.z1,q.h+.4,m,{t:.4})}};
  for(const q of HOUSE)roofs(q,q.id==='lobby'?[[DOME.x-3,DOME.x+3,DOME.z-3,DOME.z+3]]:HOLES.filter(h=>h[0]===q.id).map(h=>h.slice(1,5)));
  for(const[id,x0,x1,z0,z1,left,broken]of HOLES){const y=R[id].h,cx=(x0+x1)/2,cz=(z0+z1)/2,w=x1-x0,d=z1-z0,m=broken?beam:ivory,nx=Math.round(w/1.3),nz=Math.round(d/1.3);L.block(cx,y+.1,cz,w,30,d);
   for(const s of[-1,1]){deco(cx,y-.14,cz+s*(d/2+.05),w+.5,.62,.22,m);deco(cx+s*(w/2+.05),y-.14,cz,.22,.62,d+.5,m)}
   for(let i=1;i<nx;i++)if(!broken||i%2)deco(x0+w*i/nx,y+.12,cz,.09,.14,d,m);for(let j=1;j<nz;j++)if(!broken||j===1)deco(cx,y+.12,z0+d*j/nz,w,.14,.09,m);
   for(let k=0;k<left;k++){const i=(k*5+1)%nx,j=(k*3+(k/nx|0))%nz;const e=deco(x0+w*(i+.5)/nx,y+.17,z0+d*(j+.5)/nz,w/nx-.1,.03,d/nz-.1,pane,{r:0});e.castShadow=false}
   if(broken)for(let k=0;k<9;k++){const s=k%2?1:-1,a=r()*.9+.35;if(k<5)deco(x0+w*(.1+k*.2),y-.55-r()*.3,cz+s*(d/2-.12),.26,.95+r()*.5,.05,board,{rx:s*a*.6,rz:(r()-.5)*.5});else deco(cx+s*(w/2-.1),y-.5-r()*.3,z0+d*(.15+(k-5)*.24),.05,.9+r()*.5,.26,board,{rz:-s*a*.6,rx:(r()-.5)*.5})}}
  // the lobby's round lantern: a drum with ribs, half the glass gone
  {const{x,z,r:q}=DOME,y=R.lobby.h,s=new THREE.Shape([[-3.02,-3.02],[3.02,-3.02],[3.02,3.02],[-3.02,3.02]].map(p=>new THREE.Vector2(...p))),h=new THREE.Path();h.absarc(0,0,q,0,PI*2,true);s.holes.push(h);const g=new THREE.ExtrudeGeometry(s,{depth:.4,bevelEnabled:false,curveSegments:14}).rotateX(H);root.add(mesh(g,wear.lobby.c,x,y+.4,z));
   root.add(mesh(torus(q+.02,.15,48).rotateX(H),ivory,x,y,z),mesh(torus(q+.42,.08,48).rotateX(H),brass,x,y-.01,z));const drum=new THREE.CylinderGeometry(q,q,1.1,32,1,true);drum.scale(-1,1,1);root.add(mesh(drum,wear.lobby.c,x,y+.9,z));
   for(let i=0;i<8;i++){const a=i/8*PI*2,p=[];for(let k=0;k<=6;k++){const t=k/6*H;p.push([x+Math.cos(a)*q*Math.cos(t),y+1.4+Math.sin(t)*1.3,z+Math.sin(a)*q*Math.cos(t)])}root.add(mesh(tube(p,.07,10),ivory))}root.add(mesh(torus(q*.62,.05,32).rotateX(H),ivory,x,y+2.4,z));
   for(const i of[0,1,3,6]){const e=mesh(new THREE.SphereGeometry(q-.02,4,4,i/8*PI*2+.05,PI/4-.1,.05,H-.1),pane,x,y+1.4,z,0,0,0,[1,.5,1]);e.castShadow=false;root.add(e)}L.block(x,y+.2,z,6,30,6)}
  // moon shafts: dusty light from every hole to the floor
  {const p=[],c=[],I=[],D=new THREE.Color(0x9fc0ff);for(const h of[...HOLES,['lobby',-1.9,1.9,18.1,21.9]]){const y=R[h[0]].h,[x0,x1,z0,z1]=h.slice(1,5),sheet=(a,b)=>{const n=p.length/3;for(let i=0;i<=4;i++)for(const t of[0,1]){const u=i/4;p.push(a[0]+(b[0]-a[0])*u+MOVE[0]*y*t,y*(1-t)+.03,a[1]+(b[1]-a[1])*u+MOVE[1]*y*t);const f=Math.sin(u*PI)*(1-t*.85);c.push(D.r*f,D.g*f,D.b*f)}for(let i=0;i<4;i++){const k=n+i*2;I.push(k,k+1,k+3,k,k+3,k+2)}};
    for(const k of[.15,.38,.62,.85]){sheet([x0+(x1-x0)*k,z0],[x0+(x1-x0)*k,z1]);sheet([x0,z0+(z1-z0)*k],[x1,z0+(z1-z0)*k])}}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(I);const e=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.11,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));e.renderOrder=5;e.name='moonshafts';L.live(e,()=>{e.material.opacity=.11*(1-.55*(G.Z?.gloom||0))})}

  /* ---- lamps: enamel domes on cables; night.js puts the light in, power:true ones wait for the big switch ---- */
  L.lamps=[];const bulbs=[[],[]],lamp=(room,x,z,y,power=false,color=0xffc67a)=>{const top=R[room].h||y+.6;put('dome',x,y,z);if(R[room].h)deco(x,y+.3,z,.05,top-y-.3,.05,iron,{r:0});const s={x,y:y-.25,z,color,power,room};bulbs[+power].push([x,y-.06,z,1,s]);L.lamps.push(s)};
  for(const[x,z]of[[-8.5,20],[8.5,20]])lamp('lobby',x,z,4.1);lamp('lobby',0,28,4.1,true);lamp('lobby',0,14.4,4.3);
  lamp('hall',-9.5,-1,5.6,true);lamp('hall',9,3,5.6);lamp('hall',-9.5,6.5,5.2);lamp('hall',3.5,-9,6.9,true,0xffe2ae);lamp('hall',-3.5,-9,6.9,true,0xffe2ae);
  lamp('arcade',-20.5,17,4.2);lamp('arcade',-26,26,4.2,true);lamp('arcade',-38,17,4.2,true);lamp('arcade',-24,7,4.2,true);
  lamp('play',18,25,5.4);lamp('play',36,20,5.4,true);lamp('play',27,7,5.4,true);lamp('kitchen',20,-6,3.5);lamp('kitchen',33,-6,3.5,true);lamp('kitchen',33,-14,3.5,true);
  lamp('stage',0,-25,4.4);lamp('stage',-10.5,-21.5,4.4,true);lamp('stage',10.5,-23,4.4,true);

  /* ---- small builders ---- */
  const knob=new THREE.SphereGeometry(.12,7,4),rail=(x0,z0,x1,z1,y,o={})=>{const l=Math.hypot(x1-x0,z1-z0),az=Math.abs(z1-z0)>.1,cx=(x0+x1)/2,cz=(z0+z1)/2,n=Math.max(1,Math.round(l/1.9)),m=o.m||ivory,h=o.h||.92;L.block(cx,y,cz,az?.14:l,h,az?l:.14);deco(cx,y+h-.12,cz,az?.18:l,.12,az?l:.18,o.top||oak);
   if(o.pipe)deco(cx,y+.42,cz,az?.07:l,.07,az?l:.07,m);else{deco(cx,y+.1,cz,az?.1:l,.09,az?l:.1,m);const k=Math.round(l/.36);for(let i=0;i<k;i++){const t=(i+.5)/k;put('baluster',x0+(x1-x0)*t,y+.18,z0+(z1-z0)*t)}}
   for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,z=z0+(z1-z0)*i/n;deco(x,y,z,.17,h+.08,.17,m);root.add(mesh(knob,o.cap||brass,x,y+h+.15,z))}};
  const steps=(x,z,w,run,h,m,ry,side,y=0)=>{L.stairs(x,y,z,w,run,h,m,{ry});L.ramp(x,y,z,w+.16,run-.02,h-.16,side,{ry,collide:false})};
  const post=(x,z,h,m=beam,w=.32)=>{L.box(x,0,z,w,h,w,m,{r:.04});deco(x,0,z,w+.16,.3,w+.16,navy);for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])bar([x+a*.1,h-.95,z+b*.1],[x+a*.85,h-.12,z+b*.85],.16,.18,m)};
  const slab=(x0,x1,z0,z1,y,m,edge=ivory,t=.3)=>{L.box((x0+x1)/2,y-t,(z0+z1)/2,x1-x0,t,z1-z0,m,{r:0});for(const s of[-1,1]){deco((x0+x1)/2,y-t-.08,s>0?z1:z0,x1-x0+.1,t+.06,.1,edge);deco(s>0?x1:x0,y-t-.08,(z0+z1)/2,.1,t+.06,z1-z0+.1,edge)}};
  const spiral=(x,z,h,c)=>{const p=[];for(let i=0;i<=34;i++){const a=i/34*PI*5;p.push([x+Math.cos(a)*.37,.75+(h-1.5)*i/34,z+Math.sin(a)*.37])}root.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q=>new THREE.Vector3(...q))),36,.065,4),c))};
  const pillar=(x,z,h,m,ring)=>{L.cyl(x,0,z,.38,h,m,{n:18});deco(x,0,z,1.05,.3,1.05,navy,{r:.06});root.add(mesh(new THREE.TorusGeometry(.43,.11,5,16).rotateX(H),ring,x,.42,z),mesh(new THREE.TorusGeometry(.42,.09,5,16).rotateX(H),ring,x,h-.75,z));deco(x,h-.62,z,.95,.2,.95,m,{r:.05});deco(x,h-.44,z,1.2,.46,1.2,m,{r:.06})};
  const chevrons=(x,y,z,n,step,alongZ,dir,c)=>{const s=new THREE.Shape([[-.34,.42],[-.02,.42],[.36,0],[-.02,-.42],[-.34,-.42],[.04,0]].map(p=>new THREE.Vector2(...p)));for(let i=0;i<n;i++){const e=mesh(new THREE.ExtrudeGeometry(s,{depth:.02,bevelEnabled:false}),c,alongZ?x:x+i*step*dir,y,alongZ?z+i*step*dir:z,0,alongZ?(x<0?H:-H):0,0);if(alongZ?(x<0?dir>0:dir<0):dir<0)e.rotation.z=PI;e.castShadow=false;root.add(e)}};      // painted arrows: here you can run on the wall

  /* ---- lobby ---- */
  for(const[x,z]of[[-7,16.5],[7,16.5],[-7,25.5],[7,25.5]]){pillar(x,z,5.5,cream,x*(z-21)>0?blue:red);spiral(x,z,5.5,x*(z-21)>0?red:blue)}
  for(const z of[16.5,25.5]){deco(0,5.02,z,27.4,.4,.5,ivory);deco(0,4.9,z,27.4,.12,.3,navy)}for(const x of[-7,7])deco(x,5.02,21,.5,.4,17.4,ivory);
  // the front doors: chained shut, the way in that is no way out
  {const g=new THREE.Group();for(const s of[-1,1]){g.add(mesh(rbox(1.5,3,.16,.06),blue,s*.77,1.5,0),mesh(rbox(.95,1.05,.1,.05),pane,s*.77,2.05,-.06));for(const y of[1.45,2.65])g.add(mesh(rbox(1.15,.12,.12,.03),brass,s*.77,y,-.07));for(const x of[.27,1.27])g.add(mesh(rbox(.12,1.3,.12,.03),brass,s*x,2.05,-.07));g.add(mesh(rbox(1.2,.4,.06,.03),brass,s*.77,.35,-.09),mesh(tube([[s*.2,.95,-.08],[s*.2,1.0,-.26],[s*.2,1.3,-.26],[s*.2,1.35,-.08]],.04,12),brass),mesh(rbox(.3,3.5,.4,.05),cream,s*1.68,1.75,0))}
   for(let i=0;i<9;i++)g.add(mesh(torus(.09,.028,10),steel,-.44+i*.11,1.16-Math.sin(i/8*PI)*.14,-.27,i%2?H:0,H*.9,0));g.add(mesh(rbox(.26,.24,.12,.05),brass,0,.88,-.3));const fan=new THREE.Shape();fan.absellipse(0,0,1.85,1,0,PI,false);fan.lineTo(1.85,0);g.add(mesh(extrude(fan,.3,.03,1),cream,0,3.35,0));for(let i=0;i<5;i++){const a=(i+.5)/5*PI;g.add(mesh(rbox(.5,.12,.1,.04),i%2?blue:red,Math.cos(a)*1.1,3.4+Math.sin(a)*.6,-.18,0,0,a))}
   L.add(g,0,0,29.62)}

  /* ---- party hall: balcony, stage, trusses ---- */
  const B=3.8;slab(-13.7,-1.7,9,11.7,B,oak);slab(1.7,13.7,9,11.7,B,oak);slab(11,13.7,-9,9,B,oak);
  for(const x of[-12.4,-9.6,-5.2,-2.4,2.4,5.2,8.9])post(x,9.2,3.42);for(const z of[6.6,3.9,-.1,-1.5,-6.5,-8.7])post(11.2,z,3.42);
  for(let i=0;i<14;i++)if(Math.abs(i-6.5)>1)deco(-13+i*2,3.28,10.35,.18,.24,2.6,beam);for(let i=0;i<9;i++)deco(12.35,3.28,-8.4+i*2,2.6,.24,.18,beam);
  for(const s of[-1,1]){steps(s*7.4,3.6,2.2,5.4,B,oak,PI,S('woodboard',0xa8493f));for(const e of[-1,1])bar([s*7.4+e*1.12,.95,3.8],[s*7.4+e*1.12,B+.75,8.8],.12,.14,ivory),deco(s*7.4+e*1.12,0,3.7,.2,1.1,.2,ivory);
   for(let k=0;k<4;k++)deco(s*(1.55-r()*.25),B-.22-k*.05,9.4+k*.62,.75,.07,.3,board,{rz:s*(.3+r()*.5),ry:(r()-.5)*.4})}                                                        // the snapped middle, over the way in
  rail(-13.6,9.08,-8.6,9.08,B);rail(-6.2,9.08,-1.9,9.08,B);rail(1.9,9.08,6.2,9.08,B);rail(8.6,9.08,11.08,9.08,B);rail(11.08,9.08,11.08,2.4,B);rail(11.08,.2,11.08,-7,B);
  chevrons(-13.68,5.3,5.4,6,2.1,true,-1,S('plaster',0xf6efdc));
  L.box(0,0,-9,14,1,5.9,S('planks',0xb98a58),{r:0});deco(0,.9,-6.02,14.1,.16,.2,brass);for(let i=0;i<9;i++){deco(-6.2+i*1.55,.14,-6.02,1.36,.68,.1,i%2?red:blue,{r:.05});deco(-6.2+i*1.55,.36,-5.95,.24,.24,.05,ivory,{rz:PI/4})}
  for(const s of[-1,1])steps(s*4.6,-4.4,1.9,1.6,1,oak,0,navy);steps(-8.7,-9,2,1.7,1,oak,-H,navy);steps(8.7,-7.6,1.5,1.7,1,oak,H,navy);
  {const s=new THREE.Shape();s.moveTo(-8.1,0);s.lineTo(-8.1,6.4);s.quadraticCurveTo(-7.9,7.5,-5.6,7.6);s.quadraticCurveTo(-2.2,7.7,0,8.7);s.quadraticCurveTo(2.2,7.7,5.6,7.6);s.quadraticCurveTo(7.9,7.5,8.1,6.4);s.lineTo(8.1,0);s.lineTo(6.5,0);s.lineTo(6.5,5);for(let i=1;i<=18;i++){const a=i/18*PI;s.lineTo(Math.cos(a)*6.5,5+Math.sin(a)*1.75)}s.lineTo(-6.5,0);
   const e=mesh(extrude(s,.6,.06,2),plastic(0xc4473a),0,0,-6.4);root.add(e);const edge=(a,b,h,k)=>{const p=[[-a,.2],[-a,b*.5],[-a,b]];for(let i=1;i<18;i++){const t=PI-i/18*PI;p.push([Math.cos(t)*a,b+Math.sin(t)*h])}p.push([a,b],[a,b*.5],[a,.2]);return p.map(q=>[q[0],q[1],k])};
   root.add(mesh(tube(edge(6.55,5,1.75,-6.06),.13,60),brass),mesh(tube(edge(7.65,5.6,1.35,-6.06),.09,60),brass));
   for(let i=0;i<=22;i++){const t=PI-i/22*PI;bulbs[1].push([Math.cos(t)*7.1,5.25+Math.sin(t)*1.58,-6.0,.62])}for(const s of[-1,1])for(let i=0;i<8;i++)bulbs[1].push([s*7.1,.7+i*.58,-6.0,.62]);
   const st=new THREE.Shape();for(let i=0;i<10;i++){const a=i/10*PI*2+H,k=i%2?.42:.95;st[i?'lineTo':'moveTo'](Math.cos(a)*k,Math.sin(a)*k)}root.add(mesh(extrude(st,.22,.07,2),amber,0,7.65,-6.0));for(const s of[-1,1])root.add(mesh(torus(.42,.13,20),brass,s*5.4,7.1,-6.02),mesh(ball(.3,14),blue,s*5.4,7.1,-6.02));
   for(const s of[-1,1])L.block(s*7.3,0,-6.4,1.6,7.4,.7);L.block(0,6.4,-6.4,13,1.4,.7);for(const[x,w]of[[-5.4,2.2],[5.4,2.2]])L.block(x,5.6,-6.4,w,.9,.7)}
  for(const z of[-3,2,7]){deco(0,6.7,z,27.4,.42,.36,beam);deco(0,7.1,z,.34,1.9,.34,beam);for(const s of[-1,1]){bar([s*.3,8.85,z],[s*6.5,7.05,z],.3,.3,beam);bar([s*7,8.9,z],[s*12,7.05,z],.26,.28,beam);bar([s*13.6,5.3,z],[s*11.4,6.75,z],.26,.28,beam);deco(s*13.55,4.9,z,.3,1.9,.42,beam);deco(s*6.5,6.6,z,.5,.62,.46,iron)}deco(0,6.6,z,.6,.62,.46,iron)}
  for(const x of[-10,-1,3.2,10.5])deco(x,8.68,0,.26,.32,23.4,beam);

  /* ---- arcade: a deck you can loop, over and under ---- */
  const A=3;slab(-36,-30,13,21,A,S('planks',0x5f7fb8),amber);for(const x of[-35.7,-30.3])for(const z of[13.3,17,20.7])L.cyl(x,0,z,.16,2.7,steel,{n:12});steps(-33,25.4,2.2,4.4,A,S('rubber',0x5a76b0),0,navy);steps(-33,8.6,2.2,4.4,A,S('rubber',0x5a76b0),PI,navy);
  {const o={pipe:true,m:steel,top:amber,cap:red};rail(-35.9,13.1,-35.9,20.9,A,o);rail(-30.1,13.1,-30.1,16,A,o);rail(-30.1,18,-30.1,20.9,A,o);for(const z of[13.1,20.9]){rail(-35.9,z,-34.2,z,A,o);rail(-31.8,z,-30.1,z,A,o)}}
  for(const x of[-28.5,-20.5])for(const z of[10.5,23.5])pillar(x,z,6,navy,amber);for(const z of[10.5,17,23.5])if(z!==10.5)deco(-27,5.5,z,25.4,.42,.44,navy);else for(const[a,b]of[[-39.7,-31],[-27,-14.3]])deco((a+b)/2,5.5,z,b-a,.42,.44,navy);for(const x of[-34.5,-20.5])deco(x,5.5,17,.44,.42,25.4,navy);
  const tubes=(p,m)=>p.slice(1).forEach((q,i)=>bar(p[i],q,.09,.09,m)),zig=glow(0xffc25a,1.5),zag=glow(0x6fd0e8,1.2);for(const[m,y]of[[zig,4.35],[zag,4.65]]){const p=[];for(let i=0;i<=26;i++)p.push([-39.62,y+(i%2?.16:-.16),6+i*.88]);tubes(p,m);tubes(p.map(q=>[-39+(q[2]-6)*1.04,q[1],29.62]),m)}

  /* ---- play zone: tower, slide, bridge ---- */
  const D=3.6,foam=(x,y,z,w,h,d,m,o)=>L.box(x,y,z,w,h,d,m,{r:.13,...o}),yel=plastic(0xf2bb45),pole=(x,z,h,c,y=0)=>{L.cyl(x,y,z,.17,h,c,{n:12});root.add(mesh(ball(.25,12),amber,x,y+h+.1,z))};
  slab(23,27,16,20,D,S('planks',0xd9b27a),red);for(const x of[23.15,26.85])for(const z of[16.15,19.85])pole(x,z,6.1,z<18?blue:red);
  {const s=new THREE.ConeGeometry(3.5,1.7,4,1).rotateY(PI/4);root.add(mesh(s,red,25,6.95,18));deco(25,6,18,4.7,.18,4.7,ivory);root.add(mesh(ball(.24,12),amber,25,7.75,18));L.block(25,6,18,4.6,1.4,4.6)}
  L.ramp(25,0,26,1.9,6,D,S('rubber',0xe9bd55),{});for(let i=0;i<9;i++)deco(25,.05+i*.4,25.55-i*.667,1.7,.1,.12,ivory,{rx:.54});for(const s of[-1,1]){bar([25+s*1.02,.35,26.1],[25+s*1.02,D+.35,19.95],.18,.5,blue);bar([25+s*1.02,1.1,25.6],[25+s*1.02,D+.95,20.1],.1,.1,ivory)}
  [[19.67,.95,mint],[21,1.85,yel],[22.33,2.75,plastic(0xe0705c)]].forEach(([x,h,m])=>{foam(x,0,18,1.32,h,2.8,m);deco(x,h*.5-.05,18,1.36,.1,2.84,ivory,{r:.04})});
  L.ramp(33.8,0,18,1.7,6.8,D,yel,{ry:H});for(const s of[-1,1]){bar([34.3,.28,18+s*.95],[27,D+.3,18+s*.95],.26,.62,yel);const e=new THREE.BoxGeometry(7.7,.6,.2);L._col(e,new THREE.Matrix4().makeRotationZ(-Math.atan2(D,6.8)).setPosition(30.4,D/2+.25,18+s*.95))}
  for(const[t,m]of[[.16,red],[.42,blue],[.68,mint]]){const e=mesh(new THREE.TorusGeometry(1.12,.13,8,18,PI),m,27+6.8*t,D*(1-t)+.2,18,0,H,0);root.add(e)}foam(34.9,0,18,1.9,.16,2.4,blue);
  slab(19,24,4.3,8.3,D,S('planks',0xd9b27a),blue);for(const[x,z]of[[19.2,8.1],[23.8,8.1],[23.8,4.5],[19.2,4.5]])L.cyl(x,0,z,.17,3.3,red,{n:12});
  slab(23.1,24.5,8.3,16,D,S('planks',0xc79a62),ivory,.16);for(const x of[23.12,24.48]){L.block(x,D,12.2,.08,.85,7.6);const p=[];for(let i=0;i<=8;i++)p.push([x,D+.9-Math.sin(i/8*PI)*.14,8.3+i*.96]);root.add(mesh(tube(p,.05,16),ivory));for(let i=1;i<8;i++)deco(x,D,8.3+i*.96,.05,.8,.05,ivory,{r:0})}
  {const o={pipe:true,m:blue,top:yel,cap:red};rail(19.1,4.6,19.1,8.2,D,o);rail(19.1,8.2,21.4,8.2,D,o);rail(24.6,16.1,26.9,16.1,D,o);rail(23.1,16.1,23.1,16.5,D,o);rail(26.9,16.1,26.9,17,D,o);rail(26.9,19,26.9,19.9,D,o);rail(23.1,19.9,24,19.9,D,o);rail(26,19.9,26.9,19.9,D,o)}
  // the ball pit: a padded ring with two ways in
  for(const[x,z,w,d,m]of[[33,8.8,7,.45,red],[33.9,13.8,5.2,.45,blue],[36.3,11.3,.45,4.6,yel],[29.7,10,.45,2.4,mint],[29.7,13.4,.45,1.2,red]])foam(x,0,z,w,.6,d,m);deco(33,0,11.3,6.4,.03,4.7,navy,{r:0});
  // padded walls, clay clouds, arrows
  const pads=(x0,z0,x1,z1)=>{const l=Math.hypot(x1-x0,z1-z0),n=Math.round(l/1.95),az=Math.abs(z1-z0)>.1,cs=[red,yel,mint,blue];for(let i=0;i<n;i++){const t=(i+.5)/n,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t;deco(x,.3,z,az?.12:l/n-.05,1.18,az?l/n-.05:.12,cs[i&3],{r:.055})}};
  pads(14.34,4.6,14.34,19.4);pads(14.34,24.6,14.34,29.6);pads(14.6,29.66,25.6,29.66);pads(28.4,29.66,39.4,29.66);pads(39.66,13.4,39.66,16.8);pads(39.66,19.2,39.66,22.6);pads(39.66,25.4,39.66,29.4);pads(30.6,4.34,39.4,4.34);
  {const c=new THREE.Shape();c.moveTo(-1.5,0);c.absarc(-1.1,.42,.5,PI*1.3,PI*.55,true);c.absarc(-.3,.8,.62,PI*.95,PI*.25,true);c.absarc(.65,.62,.52,PI*.7,-.1,true);c.absarc(1.25,.3,.36,PI*.4,-H,true);c.closePath();const g=new THREE.ExtrudeGeometry(c,{depth:.06,bevelSize:.05,bevelThickness:.05,bevelSegments:1,curveSegments:5}),w=matte(0xf4f7fb);
   for(const[x,y,z,a,s]of[[18,5.6,29.62,PI,1.3],[23.5,6.3,29.62,PI,.9],[32,5.4,29.62,PI,1.5],[37,6.4,29.62,PI,1],[39.62,5.8,8,-H,1.2],[39.62,5.2,18,-H,1.5],[39.62,6.4,26,-H,1],[34,6.2,4.38,0,1.4],[14.38,6.2,9,H,1.2],[14.38,5.4,15,H,1.4],[14.38,6.3,27,H,1]]){const e=mesh(g,w,x,y,z,0,a,0,s);root.add(e)}}
  chevrons(26.5,4.7,4.36,6,1.9,false,1,S('plaster',0xf6efdc));for(const z of[10,16,22,27])deco(27,7.55,z,25.4,.4,.3,ivory);

  /* ---- kitchen: loft, hoods, ducts ---- */
  const K=2.7;slab(14.4,21,.8,3.7,K,S('planks',0xb9c4c8),red,.24);for(const[x,z]of[[20.7,1],[17.6,1],[14.7,1]])L.cyl(x,0,z,.13,2.46,steel,{n:12});steps(25,2.9,1.6,4,K,S('rubber',0x5a6474),H,steel);{const o={pipe:true,m:steel,top:red,cap:steel};rail(16.6,.9,20.9,.9,K,o);rail(20.9,.9,20.9,2,K,o)}
  for(const[x,z]of[[22,-7],[32.5,-7]])pillar(x,z,5,ivory,red);deco(27,4.5,-7,25.4,.45,.42,ivory);for(const x of[22,32.5])deco(x,4.5,-12.6,.42,.45,10.5,ivory);
  {const duct=(x0,z0,x1,z1,y=3.95)=>{const az=Math.abs(z1-z0)>.1,l=Math.hypot(x1-x0,z1-z0),n=Math.round(l/1.6);deco((x0+x1)/2,y,(z0+z1)/2,az?.6:l,.5,az?l:.6,steel,{r:.08});for(let i=0;i<=n;i++)deco(x0+(x1-x0)*i/n,y-.04,z0+(z1-z0)*i/n,az?.7:.09,.58,az?.09:.7,iron)};duct(16,-9.5,38.6,-9.5);duct(36.5,-9.5,36.5,2.6);
   const hood=lathe([[.45,.8],[.45,.55],[1.25,0],[1.3,-.12],[1.22,-.12]],24);for(const x of[18.6,27.2,33.8]){root.add(mesh(hood,steel,x,3.15,-9.5,0,0,0,[1,1,.7]))}}
  for(let i=0;i<13;i++)deco(16.4+i*1.8,2.02,-17.62,.88,.3,.05,i%2?red:ivory);

  /* ---- backstage: catwalk, ropes, sandbags ---- */
  const Q=3.2;slab(-6,6,-19,-17,Q,grate,S('hazard',0xffffff),.14);for(const x of[-5.8,0,5.8])for(const z of[-18.85,-17.15])L.box(x,0,z,.16,Q-.14,.16,iron,{r:.02});steps(-10.6,-18,1.7,4.6,Q,grate,-H,iron);steps(10.6,-18,1.7,4.6,Q,grate,H,iron);
  {const o={pipe:true,m:iron,top:amber,cap:amber};rail(-5.9,-18.92,-1,-18.92,Q,o);rail(1,-18.92,5.9,-18.92,Q,o);rail(-5.9,-17.08,5.9,-17.08,Q,o)}
  for(const z of[-26.5,-21.5,-15])deco(0,5.95,z,27.4,.5,.34,beam);for(const x of[-9,9])deco(x,6.1,-21,.3,.36,17.4,beam);
  for(const[x,z,y]of[[-8.4,-15,3.9],[-4.8,-15,4.5],[4,-15,4.1],[7.4,-21.5,3.7],[2.2,-21.5,4.6],[-7.6,-26.5,4.2],[5.6,-26.5,3.8]]){deco(x,y+.3,z,.045,6-y-.3,.045,matte(0xc9a468),{r:0});put('bag',x,y,z,r()*6)}
  // the back of the stage wall: bare timber, so you know where you are
  for(let i=0;i<7;i++)if(![5,6].includes(i)&&i!==3)deco(-12.4+i*3.1,.9,-12.42,.2,5.4,.16,beam);for(const y of[2.7,5])deco(-4,y,-12.44,19,.18,.12,beam);

  /* ---- outside: a tin roof along the loading side, two stairs up to it ---- */
  slab(-16.8,-14.3,-11,3.7,B,tin,S('hazard',0xffffff),.2);slab(-32,-16.8,1.2,3.7,B,tin,S('hazard',0xffffff),.2);for(const[x,z]of[[-16.6,-10.8],[-16.6,-3],[-16.6,-.8],[-20.5,1.4],[-24.4,1.4],[-29.7,1.4],[-31.8,1.4]])L.box(x,0,z,.2,3.6,.2,iron,{r:.03}),deco(x,0,z,.42,.12,.42,conc),bar([x,2.9,z],[x+(z<1?.7:0),3.55,z+(z<1?0:.7)],.1,.12,iron);
  steps(-15.6,-16.4,1.8,5.4,B,grate,PI,iron);steps(-37,2.5,1.8,5,B,grate,-H,iron);{const o={pipe:true,m:iron,top:steel,cap:amber};rail(-16.7,-10.9,-16.7,-6,B,o);rail(-16.7,-3.6,-16.7,1.2,B,o);rail(-19.6,1.3,-27,1.3,B,o);rail(-29.4,1.3,-31.9,1.3,B,o)}
  for(const[x,z]of[[-16.2,-8],[-28.5,1.9]])put('dome',x,3.25,z),bulbs[0].push([x,3.19,z,1]),L.lamps.push({x,y:3,z,color:0xffc67a,power:false,room:'yard'});
  L.block(-27,0,-30,26,30,.4);L.block(-40,0,-13,.4,30,34);                                                                                              // the edge of the car park; the fence you see is in yard.js

  /* ---- copies, bulbs, places ---- */
  L.scatter(group(mesh(lathe([[.05,.34],[.12,.3],[.16,.2],[.44,.02],[.46,-.05],[.42,-.05],[.12,.14]],14),plastic(0x3d6cab)),mesh(new THREE.TorusGeometry(.45,.035,4,14).rotateX(H),brass,0,-.04,0)),N.dome);L.scatter(mesh(new THREE.BoxGeometry(.1,.64,.1),ivory),N.baluster);
  L.scatter(group(mesh(lathe([[.02,.42],[.07,.36],[.06,.3],[.24,.12],[.27,-.12],[.2,-.32],[.02,-.36]],12),matte(0xb79a6b)),mesh(torus(.075,.03,10).rotateX(H),red,0,.33,0)),N.bag);
  const M=new THREE.Matrix4(),bg=ball(.13,10);bulbs.forEach(l=>{const m=new THREE.MeshStandardMaterial({color:0xffe0a8,emissive:0xffb860,emissiveIntensity:3,roughness:.4}),e=new THREE.InstancedMesh(bg,m,l.length),c=new THREE.Color(),was=new Float32Array(l.length).fill(-1);l.forEach(([x,y,z,s],k)=>{e.setMatrixAt(k,M.makeScale(s,s,s).setPosition(x,y,z));e.setColorAt(k,c.setScalar(1))});e.computeBoundingSphere();
   m.onBeforeCompile=q=>{q.fragmentShader=q.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=max(vColor.r-.25,0.)*1.334;')};m.customProgramCacheKey=()=>'palace bulb';
   // every bulb is as bright as the light it gives (night.js writes lamp.k): it trembles, dies and wakes with it. The little ones round the stage follow the mean of the big ones, so they too wait for the switch
   L.live(e,()=>{let sum=0,n=0,on=false;for(let k=0;k<l.length;k++){const s=l[k][4];let v;if(s){v=Math.min(1.5,s.k??1);sum+=v;n++}else v=n?sum/n:1;if(Math.abs(v-was[k])>.02||v===0&&was[k]>0){was[k]=v;e.setColorAt(k,c.setScalar(.25+.75*v));on=true}}if(on)e.instanceColor.needsUpdate=true})});
  for(const b of PLAN.boxes)L.shrine(b.x,b.y,b.z,b.ry);L.shrine(-30,0,-20);                                                                                 // in Rounds these are the weapon circles; they also tell light and routes how big the place is
  for(const p of PLAN.start)L.spawn(p.x,p.y+.05,p.z,p.yaw)}};
// The furniture, by two other hands. A broken or missing file leaves an empty room, not a broken map.
const more=await Promise.all(['rooms','yard'].map(f=>import(`./palace/${f}.js`).catch(e=>{console.warn('palace/'+f,e.message);return null}))),bare=MAP.bare=MAP.build;
MAP.build=L=>{bare(L);for(const m of more)try{m?.build(L)}catch(e){console.error('palace',e.stack||e)}
 // the painted lines and puddles of the car park lie on asphalt: without the name, steps there sound like carpet and bullets like glass
 L.group.traverse(o=>{const m=o.material;if(o.isMesh&&m?.polygonOffset&&m.map&&!m.name&&(m.transparent||m.roughness<.1))m.name='surf_asphalt'})};
export default MAP;
