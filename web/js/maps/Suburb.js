// Suburb: a whole toy street at golden hour, 70 x 54 m. Four houses to run through, a corner store, a garage, two neighbours with roofs to climb, a roundabout, a storm drain under the road, a pool, a treehouse with a slide.
import {THREE,C,mesh,rbox,cyl,cylZ,ball,cap,torus,cone,lathe,extrude,tube,group,mat,plastic,matte,metal,glow,glass,canvasTex} from './lean.js';
import {rng} from '../util.js';import {ivy,ivyProto,tuft,picture} from './extras.js';
const PI=Math.PI,H=PI/2;
/** Lumpy leaf ball: smooth normals, soft bulges. */
function leaf(r,seed=1,n=16){n=Math.min(n,r<.3?7:r<.55?9:r<.7?11:r<1.6?14:20);const g=new THREE.SphereGeometry(r,n,n*.65|0),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)/r,y=p.getY(i)/r,z=p.getZ(i)/r,k=1+.1*Math.sin(x*5+seed)*Math.cos(z*5+seed*2)+.07*Math.sin(y*7+x*4+seed*3);p.setXYZ(i,x*r*k,y*r*k*.88,z*r*k)}g.computeVertexNormals();return g}
const LEAF=[0x5fa03a,0x7cba45,0x9acb52],BARK=C.darkwood;
function tree(seed,hi=1){const n=hi?15:9,t=group(mesh(lathe([[.42,0],[.26,.35],[.2,1.4],[.24,2.3],[.1,3.2]],10),matte(BARK)));
 [[0,3.7,0,1.45,0],[.95,3.1,.3,1,0],[-.9,3.2,-.2,1.05,1],[.1,3,.95,.95,1],[-.1,3.1,-1,.9,0],[.2,4.75,.1,.95,2],[-.45,4.2,.6,.7,2]].slice(0,hi?7:4).forEach(([x,y,z,r,c],i)=>t.add(mesh(leaf(r,seed+i,n),matte(LEAF[c]),x,y,z)));return t}
function poplar(){return group(mesh(cyl(.14,.22,1,8),matte(BARK),0,.5,0),mesh(leaf(1,4,10),matte(0x4f8f3c),0,2.6,0,0,0,0,[.85,2.2,.85]))}
/** Rounded toy car, 4.2 m long, along X. */
function car(c){const g=group(),b=plastic(c),dk=plastic(C.charcoal),gl=mat(0x2b4a66,{rough:.08,clear:1}),chrome=metal(0xd8dde4);
 g.add(mesh(extrude([[-2,.42],[-2.08,.8],[-1.85,.98],[-1,1.06],[1,1.06],[1.9,.92],[2.08,.7],[2,.42]],1.5,.16,4),b));
 g.add(mesh(extrude([[-1.25,1],[-.95,1.55],[-.6,1.68],[.35,1.68],[.65,1.55],[1.1,1]],1.18,.14,4),b));
 for(const s of[-1,1]){g.add(mesh(extrude([[-1.02,1.1],[-.8,1.5],[-.15,1.54],[-.15,1.1]],.03,.02),gl,0,0,s*.74),mesh(extrude([[0,1.1],[0,1.54],[.42,1.5],[.82,1.1]],.03,.02),gl,0,0,s*.74),mesh(rbox(.24,.05,.05,.02,1),chrome,-.35,.93,s*.93));
  for(const x of[-1.25,1.25])g.add(mesh(cylZ(.46,.46,.34,24),matte(0x23262c),x,.46,s*.82),mesh(cylZ(.26,.26,.36,18),chrome,x,.46,s*.83),mesh(ball(.1,10),plastic(C.cream),x,.46,s*1),mesh(new THREE.TorusGeometry(.5,.07,8,14,PI),b,x,.48,s*.9));
  g.add(mesh(ball(.17,14),glow(0xfff0c0,.8),2.12,.78,s*.55,0,0,0,[.5,1,1]),mesh(rbox(.1,.16,.34,.04,1),glow(0xe0392c,.5),-2.18,.8,s*.55),mesh(rbox(.16,.12,.22,.05,1),b,.72,1.12,s*.98))}
 g.add(mesh(rbox(.05,.5,1.1,.02,1),gl,.98,1.3,0,0,0,.72),mesh(rbox(.05,.46,1.05,.02,1),gl,-1.2,1.3,0,0,0,-.52),mesh(rbox(.2,.2,1.75,.08,1),chrome,2.16,.48,0),mesh(rbox(.2,.2,1.75,.08,1),chrome,-2.18,.48,0),mesh(rbox(.05,.16,.6,.02,1),dk,2.22,.72,0));return g}
function bus(){const g=group(),y=plastic(C.amber),dk=matte(0x23262c),gl=mat(0x2b4a66,{rough:.08,clear:1}),cr=plastic(C.cream),ch=metal(0xd8dde4);
 g.add(mesh(rbox(9.4,2.3,2.6,.32,5),y,0,1.7,0),mesh(rbox(9,.5,2.4,.24,4),cr,0,2.95,0),mesh(rbox(9.5,.16,2.68,.06,1),dk,0,1.25,0),mesh(rbox(9.5,.09,2.67,.04,1),dk,0,.95,0),mesh(rbox(9.3,.3,2.3,.1),dk,0,.55,0));
 for(const s of[-1,1]){for(let i=0;i<6;i++)g.add(mesh(rbox(1.12,.82,.08,.1),gl,-3.6+i*1.32,2.1,s*1.29),mesh(rbox(1.24,.07,.12,.03,1),cr,-3.6+i*1.32,1.66,s*1.3));for(const x of[-2.9,2.7])g.add(mesh(cylZ(.6,.6,.4,26),dk,x,.6,s*1.12),mesh(cylZ(.32,.32,.44,18),ch,x,.6,s*1.12),mesh(new THREE.TorusGeometry(.66,.09,8,16,PI),y,x,.62,s*1.29));
  g.add(mesh(ball(.2,14),glow(0xfff0c0,.8),4.68,1.1,s*.85,0,0,0,[.4,1,1]),mesh(rbox(.1,.3,.3,.05,1),glow(0xe0392c,.5),-4.7,1.2,s*.95),mesh(ball(.14,12),glow(0xff8a2b,.6),4.1,3.22,s*.7))}
 g.add(mesh(rbox(.08,1,2.1,.1),gl,4.68,2.1,0),mesh(rbox(.08,.9,1.7,.1),gl,-4.68,2.1,0),mesh(rbox(.24,.26,2.6,.1),ch,4.72,.62,0),mesh(rbox(.24,.26,2.6,.1),ch,-4.72,.62,0));return g}
function creamTruck(){const g=group(),w=plastic(C.cream),p=plastic(C.pink),dk=matte(0x23262c),gl=mat(0x2b4a66,{rough:.08,clear:1}),ch=metal(0xd8dde4);
 g.add(mesh(rbox(3.7,2.3,2.3,.28,5),w,-.7,1.75,0),mesh(rbox(1.5,1.5,2.2,.34,5),p,1.75,1.3,0),mesh(rbox(3.76,.34,2.36,.1),p,-.7,.95,0),mesh(rbox(5,.3,2,.1),dk,-.2,.5,0),mesh(rbox(.08,.66,1.8,.1),gl,2.46,1.6,0),mesh(rbox(.2,.22,2.2,.08,1),ch,2.55,.55,0));
 for(const s of[-1,1]){for(const x of[-1.7,1.6])g.add(mesh(cylZ(.5,.5,.36,22),dk,x,.5,s*1),mesh(cylZ(.27,.27,.4,16),ch,x,.5,s*1));g.add(mesh(ball(.17,12),glow(0xfff0c0,.8),2.5,1,s*.75,0,0,0,[.4,1,1]),mesh(rbox(2,1,.08,.08,1),gl,-.8,1.95,s*1.15),mesh(rbox(2.2,.09,.5,.04,1),metal(),-.8,1.4,s*1.3));
  for(let i=0;i<6;i++)g.add(mesh(rbox(.42,.07,.8,.03,1),i%2?w:p,-1.85+i*.42,2.62,s*1.45,s*.4))}
 const co=group(mesh(cone(.55,1.5,18),matte(0xd9974a),0,.75,0,PI),mesh(torus(.5,.12,22),matte(0xe0a45a),0,1.45,0,H),mesh(leaf(.62,2,18),p,0,1.75,0),mesh(leaf(.45,5,16),w,0,2.35,0),mesh(ball(.16,14),plastic(C.red),.05,2.82,0));co.position.set(-.9,2.8,0);co.rotation.z=.12;g.add(co);return g}
const sofa=c=>{const m=mat(c,{rough:.9});return group(mesh(rbox(2.5,.4,1.05,.12),m,0,.32,0),mesh(rbox(2.5,.75,.32,.14),m,0,.72,-.4),...[-1,1].flatMap(s=>[mesh(rbox(.32,.68,1.08,.14),m,s*1.2,.45,0),mesh(rbox(1.02,.22,.8,.1),m,s*.53,.58,.08),mesh(cyl(.05,.04,.14,8),matte(C.wood),s*1.05,.07,.35),mesh(rbox(.46,.46,.16,.08,1),matte(s>0?C.amber:C.cream),s*.72,.88,-.12,-.3,0,s*.15)]))};
const bed=c=>group(mesh(rbox(2,.35,2.5,.1),plastic(C.wood),0,.27,0),mesh(rbox(2.15,1.25,.16,.1),plastic(C.wood),0,.62,-1.25),mesh(rbox(1.86,.3,2.3,.12),matte(C.white),0,.55,.02),mesh(rbox(1.98,.28,1.55,.13),mat(c,{rough:.9}),0,.6,.42),mesh(rbox(1.98,.1,.3,.05,1),matte(C.cream),0,.75,-.36),...[-1,1].map(s=>mesh(rbox(.75,.2,.45,.1),matte(C.cream),s*.46,.78,-.85,.15)));
const table=(w,d)=>group(mesh(rbox(w,.12,d,.05,1),plastic(C.wood),0,.82,0),...[-1,1].flatMap(a=>[-1,1].map(b=>mesh(cyl(.07,.045,.78,10),plastic(C.wood),a*(w/2-.15),.39,b*(d/2-.15)))),mesh(lathe([[.0,0],[.2,.02],[.27,.16],[.24,.16],[.18,.05]],18),plastic(C.teal),0,.88,0),mesh(ball(.1,12),plastic(C.red),.05,1,.03),mesh(ball(.1,12),plastic(C.lime),-.08,1,0));
const shelf=seed=>{const r=rng(seed),g=group(mesh(rbox(1.8,2.1,.1,.03,1),plastic(C.wood),0,1.05,-.2),...[-1,1].map(s=>mesh(rbox(.1,2.1,.46,.03,1),plastic(C.wood),s*.88,1.05,0)));for(let i=0;i<4;i++){g.add(mesh(rbox(1.8,.08,.46,.03,1),plastic(C.wood),0,.08+i*.66,0));if(i<3)for(let x=-.75;x<.6;){const w=.09+r()*.08,h=.32+r()*.16;g.add(mesh(rbox(w,h,.28,.02,1),matte([C.red,C.blue,C.amber,C.teal,C.cream][r()*5|0]),x,.12+i*.66+h/2,.02,0,0,r()<.15?.16:0));x+=w+.015}}return g};
const counter=()=>{const g=group(mesh(rbox(3.4,.85,.75,.05,1),plastic(C.cream),0,.46,0),mesh(rbox(3.5,.1,.84,.04,1),plastic(C.wood),0,.93,0),mesh(rbox(.9,2,.8,.12),plastic(C.coral),2.2,1,0),mesh(rbox(.05,.5,.06,.02,1),metal(),1.88,1.4,.42),mesh(rbox(.05,.4,.06,.02,1),metal(),1.88,.6,.42),mesh(rbox(.92,.03,.02,.01,1),matte(C.charcoal),2.2,.95,.41));for(let i=0;i<4;i++)g.add(mesh(rbox(.72,.6,.05,.04,1),plastic(0xe9d8b4),-1.27+i*.84,.46,.38),mesh(ball(.04,8),metal(C.gold),-1.27+i*.84,.66,.43));for(let i=0;i<4;i++)g.add(mesh(cyl(.13,.13,.03,16),matte(C.charcoal),-1.2+(i%2)*.36,1,-.16+(i>>1)*.34));g.add(mesh(cyl(.17,.15,.22,16),plastic(C.red),-1.2,1.12,-.16),mesh(tube([[.7,.95,-.25],[.7,1.35,-.25],[.7,1.38,.02],[.7,1.25,.05]],.035,12),metal()));return g};
const plant=()=>group(mesh(lathe([[0,0],[.24,0],[.32,.46],[.27,.46],[.25,.4]],16),plastic(C.coral)),...[0,1,2,3,4,5].map(i=>mesh(leaf(.24,i,8),matte(LEAF[i%3]),Math.cos(i*1.05)*.24,.78+(i%3)*.22,Math.sin(i*1.05)*.24,.3,0,0,[.7,1.5,.7])));
const lounger=c=>group(mesh(rbox(.8,.12,1.3,.05,1),plastic(C.white),0,.38,.35),mesh(rbox(.7,.12,1.2,.06,1),mat(c,{rough:.9}),0,.46,.35),mesh(rbox(.7,.12,.95,.06,1),mat(c,{rough:.9}),0,.75,-.6,.75),...[-1,1].flatMap(s=>[.8,-.2].map(z=>mesh(cyl(.04,.04,.36,8),plastic(C.white),s*.33,.18,z))));
const parasol=(a,b)=>{const g=group(mesh(cyl(.05,.05,2.7,10),plastic(C.white),0,1.35,0),mesh(cyl(.32,.38,.14,18),plastic(C.charcoal),0,.07,0),mesh(ball(.09,10),plastic(a),0,2.84,0));for(let i=0;i<8;i++){const w=new THREE.ConeGeometry(1.7,.7,4,1,true,i*PI/4,PI/4);w.computeVertexNormals();g.add(mesh(w,mat(i%2?a:b,{rough:.8}),0,2.45,0));const u=new THREE.ConeGeometry(1.68,.68,4,1,true,i*PI/4,PI/4);u.scale(-1,1,1);g.add(mesh(u,mat(i%2?a:b,{rough:.8}),0,2.43,0))}return g};
const lamp=()=>group(mesh(lathe([[.26,0],[.26,.14],[.14,.3],[.09,.7],[.075,3.9],[.0,3.95]],14),plastic(0x2f5a55)),mesh(tube([[0,3.8,0],[0,4.35,0],[.35,4.55,0],[.8,4.4,0]],.06,14),plastic(0x2f5a55)),mesh(lathe([[.08,.3],[.16,.22],[.38,0],[.32,0]],18),plastic(0x2f5a55),.8,4.1,0),mesh(ball(.2,14),glow(0xffe2a0,1.3),.8,4.08,0));
const hydrant=()=>group(mesh(lathe([[.24,0],[.24,.1],[.17,.14],[.17,.6],[.23,.64],[.21,.72],[.12,.86],[0,.92]],18),plastic(C.red)),mesh(cylZ(.1,.1,.52,12),plastic(C.red),0,.48,0),mesh(cylZ(.075,.075,.58,8),metal(C.gold),0,.48,0),mesh(ball(.06,8),metal(C.gold),0,.94,0));
const mailbox=()=>group(mesh(rbox(.12,1.05,.12,.03,1),plastic(C.white),0,.52,0),mesh(rbox(.34,.2,.62,.05,1),plastic(C.blue),0,1.14,0),mesh(cylZ(.17,.17,.62,18),plastic(C.blue),0,1.24,0),mesh(rbox(.03,.28,.05,.01,1),plastic(C.red),.19,1.42,.1),mesh(rbox(.03,.12,.18,.01,1),plastic(C.red),.19,1.52,.05));
/** Background house, 9 x 8 m, detailed enough from 20 m. */
function farHouse(wall,roof,door){const g=group(mesh(new THREE.BoxGeometry(9,5.6,7.6),matte(wall),0,2.8,0),mesh(extrude([[-3.8,0],[3.8,0],[0,3]],8.9,0),matte(wall),0,5.5,0,0,H,0),mesh(new THREE.BoxGeometry(1,2.4,1),matte(0xb8604a),2.6,7.8,-1.2),mesh(new THREE.BoxGeometry(1.25,.3,1.25),plastic(C.cream),2.6,9.05,-1.2));
 for(const s of[-1,1]){g.add(mesh(new THREE.BoxGeometry(10,.34,5.6),matte(roof),0,6.9,s*2.15,s*.666));for(const x of[-2.8,0,2.8])for(const y of[1.7,4.3]){if(!x&&y<2)continue;g.add(mesh(new THREE.BoxGeometry(1.5,1.4,.1),plastic(C.white),x,y,s*3.83),mesh(new THREE.BoxGeometry(1.2,1.1,.12),mat(0x35587a,{rough:.1}),x,y,s*3.85),mesh(new THREE.BoxGeometry(.08,1.1,.16),plastic(C.white),x,y,s*3.85),mesh(new THREE.BoxGeometry(1.2,.08,.16),plastic(C.white),x,y,s*3.85))}
  g.add(mesh(new THREE.BoxGeometry(1.3,2.3,.14),plastic(door),0,1.15,s*3.85),mesh(new THREE.BoxGeometry(2.2,.2,1.3),matte(roof),0,2.75,s*4.3),mesh(new THREE.BoxGeometry(.12,1.3,1.3),plastic(C.white),s*4.52,4,0),mesh(new THREE.BoxGeometry(.14,1.05,1.05),mat(0x35587a,{rough:.1}),s*4.53,4,0))}return g}

export default {id:'Suburb',name:'Suburb',blurb:'One street, one pool, no quiet neighbours',bot:5,
 sky:{top:0x4a9be8,horizon:0xffe3bd,ground:0xa8b56c,sun:{az:-48,el:36,color:0xffdca6,intensity:3.3},fog:{color:0xffe2c4,near:60,far:260},ambient:1,clouds:.55},
 build(L){const S=L.surface,r=rng(7),white=plastic(C.white),cream=plastic(C.cream),wood=S('planks',0xc98a52),deck=S('planks',0xd9a066),grass=S('grass'),path=S('concrete',0xe9dcc4),asph=S('asphalt',0x7b8088),gl=glass(0x9fdcff,.3),fence=[],hedges=[];
  const V=(x,y,z,w,h,d,m,o={})=>L.box(x,y,z,w,h,d,m,{collide:false,...(Math.min(w,h,d)<.2?{r:0}:{}),...o});                                    // looks only
  // ---- Ground: grass with a hole for the pool, a street, paths
  const HOLES=[[-17,-7,-16.5,-10.5],[-32,-26,12.8,16.2],[26,32,12.8,16.2],[-1.7,1.7,22.5,28.5]];                                                   // pool, three ways into the storm drain
  const cut=(q,f,i=0)=>{for(;i<HOLES.length;i++){const[a,b,c,d]=HOLES[i],[x0,x1,z0,z1]=q;if(a>=x1||b<=x0||c>=z1||d<=z0)continue;const u=Math.max(a,x0),w=Math.min(b,x1);[[x0,a,z0,z1],[b,x1,z0,z1],[u,w,z0,c],[u,w,d,z1]].forEach(p=>p[1]-p[0]>.01&&p[3]-p[2]>.01&&cut(p,f,i+1));return}f(q)};
  const world=(k,x,z)=>{const u=k.geometry.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)+x,u.getY(i)+z)};                                   // one pattern across all pieces
  cut([-42,42,-34,48],([a,b,c,d])=>world(L.floor((a+b)/2,0,(c+d)/2,b-a,d-c,grass),(a+b)/2,(c+d)/2));
  const far=mesh(new THREE.RingGeometry(40,260,48,1).rotateX(-H),matte(0x86b34e),0,-.04,7);far.castShadow=false;L.group.add(far);
  const slab=(x,z,w,d,m,h=.03)=>V(x,h-.2,z,w,.2,d,m,{r:0}),cutSlab=(q,m,h)=>cut(q,([a,b,c,d])=>world(slab((a+b)/2,(c+d)/2,b-a,d-c,m,h),(a+b)/2,(c+d)/2)),chalk=matte(0xfff3d6),pave=S('concrete',0xd9d3c6);
  cutSlab([-95,95,11.5,17.5],asph,.03);cutSlab([-3.4,3.4,17.5,34],asph,.028);{const g=new THREE.CylinderGeometry(6.4,6.4,.2,40),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,p.getX(i),p.getZ(i)+16);L.add(mesh(g,asph),0,-.062,16)}
  for(const z of[10.9,18.1])for(const q of[-1,1])slab(q*50.6,z,88.8,1.3,path,.07);for(const q of[-1,1])slab(q*4.05,28.6,1.3,11.2,path,.07);
  for(let x=-88;x<90;x+=4)if(Math.abs(x)>8&&(Math.abs(x)<24||Math.abs(x)>34))slab(x,14.5,1.7,.22,chalk,.045);
  for(let i=0;i<5;i++)slab(8.3,12.3+i*1.1,2.6,.6,chalk,.047);for(let i=0;i<16;i++){const a=i*PI/8+.2;L.add(mesh(new THREE.BoxGeometry(1.1,.2,.2),chalk),Math.sin(a)*4.4,-.054,16+Math.cos(a)*4.4,{ry:a})}
  slab(-12,8.3,2.4,4,path,.05);slab(12,8.3,3,4,path,.05);slab(0,1,3.6,19,path,.05);slab(-12,-8.4,13,3.2,deck,.05);slab(-3.5,-13,5,8.6,path,.045);slab(12,-8.5,2.4,5,path,.05);
  for(const q of[-1,1]){slab(q*10.8,20.2,2.2,3,path,.05);slab(q*30.6,8.6,2.2,3.4,path,.05);slab(q*24.9,3,2.6,14.6,pave,.045);slab(q*14.5,32.2,31,2.2,path,.045)}slab(22.7,20.6,5.4,3.8,pave,.05);slab(-29.3,20.2,9.6,3,pave,.05);slab(-21.5,25,2.2,13,path,.045);
  // ---- Walls with openings. ax 'x' runs along x at z=c; out = which side is outdoors. Openings: [centre, width, kind]
  let SL=5,FL=6;                                                                                                                                      // slats and flowers per window
  const wall=(ax,c,a0,a1,y,h,ops,om,im,out,trim,acc)=>{
   const put=(a,b,y0,y1)=>{if(b-a<.02||y1-y0<.02)return;for(const [off,t,m] of[[-.1,.2,om],[-.25,.1,im]]){const mid=(a+b)/2,q=c+out*off,k=ax==='x'?L.box(mid,y0,q,b-a,y1-y0,t,m,{r:0}):L.box(q,y0,mid,t,y1-y0,b-a,m,{r:0}),u=k.geometry.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)+mid,u.getY(i)+y0)}};
   const P=(a,yy,w,hh,t,m,off=-.15,o={})=>ax==='x'?V(a,yy,c+out*off,w,hh,t,m,o):V(c+out*off,yy,a,t,hh,w,m,o);
   const panel=(a,b,t)=>{if(b-a<.25||t<.2)return;const h2=Math.min(.95,t-.02),m=(a+b)/2;P(m,y,b-a,h2,.03,trim,-.31);P(m,y,b-a,.2,.05,trim,-.32);if(t>1.2)P(m,y+h2,b-a,.09,.07,trim,-.325)};   // white panelling indoors
   let at=a0;for(const [m,w,k] of[...ops].sort((p,q)=>p[0]-q[0])){const lo=y+({w:1,o:.4}[k]||0),hi=y+({w:2.5,o:2.6,d:2.55,p:2.75,c:2.45}[k]),a=m-w/2,b=m+w/2;put(at,a,y,y+h);panel(at,a,h);put(a,b,y,lo);put(a,b,hi,y+h);panel(a,b,lo-y);at=b;
    for(const s of[-1,1])P(m+s*(w/2+.02),lo,.16,hi-lo+.06,.44,trim);P(m,hi-.06,w+.5,.2,.5,trim);if(lo>y)P(m,lo-.1,w+.4,.14,.56,trim);
    if(k==='w'){P(m,lo,w,hi-lo,.05,gl,-.15,{shadow:false});P(m,lo,.08,hi-lo,.1,trim);P(m,(lo+hi)/2-.04,w,.08,.1,trim);ax==='x'?L.block(m,lo,c-out*.15,w,hi-lo,.3):L.block(c-out*.15,lo,m,.3,hi-lo,w);
     for(const s of[-1,1]){P(m+s*(w/2+.42),lo-.04,.62,hi-lo+.1,.09,acc,.05);for(let i=0;i<SL;i++)P(m+s*(w/2+.42),lo+.14+i*(1.3/SL),.44,.6/SL,.05,acc,.1)}
     P(m,lo-.42,w+.1,.3,.36,plastic(C.wood),.2);for(let i=0;i<FL;i++){const p=m-w/2+.15+i*(w-.3)/(FL-1),f=mesh(leaf(FL<6?.2:.17,i,8),i%3?matte([C.red,C.yellow][i%2]):matte(LEAF[1]));ax==='x'?f.position.set(p,lo-.05,c+out*.22):f.position.set(c+out*.22,lo-.05,p);L.group.add(f)}}
    if(k==='c'){P(m,lo,w,hi-lo,.12,acc,-.1);for(const s of[-1,1])P(m+s*w*.22,lo+.3,w*.32,.8,.05,trim,-.03),P(m+s*w*.22,lo+1.35,w*.32,.75,.05,trim,-.03);P(m+w*.4,lo+1.1,.09,.09,.1,metal(C.gold),0);ax==='x'?L.block(m,lo,c-out*.15,w,hi-lo,.3):L.block(c-out*.15,lo,m,.3,hi-lo,w)}
    if(k==='d'&&y<1){P(m+w/2+w*.42,.06,w*.8,2.4,.1,acc,.08);P(m+w/2+w*.42,1.4,w*.5,.75,.06,trim,.14);P(m+w/2+w*.42,.35,w*.5,.75,.06,trim,.14);P(m+w/2+w*.74,1.12,.1,.1,.1,metal(C.gold),.18)}}
   put(at,a1,y,y+h);panel(at,a1,h)};
  const rail=(x0,z0,x1,z1,y,m=white)=>{const l=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(l/.42)),a=Math.abs(x1-x0)>.1;V((x0+x1)/2,y+.92,(z0+z1)/2,a?l+.1:.14,.1,a?.14:l+.1,m);V((x0+x1)/2,y+.12,(z0+z1)/2,a?l:.08,.07,a?.08:l,m);for(let i=0;i<=n;i++){const k=i/n,big=i%4===0;V(x0+(x1-x0)*k,y,z0+(z1-z0)*k,big?.13:.07,big?1.06:.95,big?.13:.07,m)}L.block((x0+x1)/2,y,(z0+z1)/2,a?l:.12,1,a?.12:l)};
  const post=(x,z,y0,y1,m=white)=>{L.box(x,y0,z,.26,y1-y0,.26,m);V(x,y0,z,.4,.22,.4,m);V(x,y1-.2,z,.4,.2,.4,m)};
  // ---- House A (west): brick and cream, terracotta gable roof
  const brick=S('brick',0xe08a62),plas=S('plaster',0xfff2d4),inA=S('plaster',0xf3d9c0),inA2=S('plaster',0xbfe0d2),flA=S('planks',0xffe2bd),tileA=S('rooftile',0xdb6444),teal=plastic(0x1f9a8e);
  slab(-12,0,13.5,11.5,flA,.04);
  wall('x',6,-19,-5,0,3.5,[[-16.3,1.5,'w'],[-12,2.2,'d'],[-7.6,2.2,'o']],brick,inA,1,white,teal);
  wall('x',-6,-19,-5,0,3.5,[[-16.4,1.5,'w'],[-12,3.4,'p'],[-7.4,1.5,'w']],brick,inA,-1,white,teal);
  wall('z',-5,-5.8,5.8,0,3.5,[[-3,1.5,'w'],[2.4,2,'d']],brick,inA,1,white,teal);wall('z',-19,-5.8,5.8,0,3.5,[[-4.3,1.9,'p']],brick,inA,-1,white,teal);
  wall('x',6,-19,-5,3.5,3.4,[[-16.6,1.4,'w'],[-12,2.4,'d'],[-7.6,1.5,'w']],plas,inA2,1,white,teal);
  wall('x',-6,-19,-5,3.5,3.4,[[-16.6,2,'d'],[-10.5,2.6,'p']],plas,inA2,-1,white,teal);
  wall('z',-5,-5.8,5.8,3.5,3.4,[[-3,2.4,'d'],[2.4,1.5,'w']],plas,inA2,1,white,teal);wall('z',-19,-5.8,5.8,3.5,3.4,[[-4,1.5,'w'],[.6,1.5,'w']],plas,inA2,-1,white,teal);
  const upper=(x,z,w,d,m)=>L.floor(x,3.5,z,w,d,m,{t:.3});
  upper(-10.75,0,10.9,11.4,flA);upper(-17.45,-4.15,2.5,3.1,flA);upper(-17.45,4.55,2.5,2.3,flA);
  L.stairs(-17.4,0,3.4,2.3,6,3.5,wood);rail(-16.2,-1.2,-16.2,3.4,3.5);rail(-18.6,3.4,-16.2,3.4,3.5);
  V(-12,3.38,6.02,14.2,.26,.2,white);V(-12,3.38,-6.02,14.2,.26,.2,white);V(-4.98,3.38,0,.2,.26,12.2,white);V(-19.02,3.38,0,.2,.26,12.2,white);
  L.box(-12,6.9,0,14,.15,12,plas,{r:0});L.ramp(-12,7.05,6,14,6,2.9,plas);L.ramp(-12,7.05,-6,14,6,2.9,plas,{ry:PI});
  const ra=Math.atan2(2.9,6);for(const s of[-1,1]){L.box(-12,8.34,s*3.25,15.2,.3,7.35,tileA,{rx:s*ra,r:.06});for(const x of[-19.55,-4.45])V(x,8.26,s*3.25,.2,.44,7.4,white,{rx:s*ra});V(-12,6.62,s*6.75,15.2,.2,.24,white)}
  for(let x=-19.3;x<-4.6;x+=.62)L.add(mesh(cylZ(.2,.2,.66,10),tileA,0,0,0),x,10.18,0,{ry:H});
  L.box(-15.5,8.4,-2.4,1.3,2.9,1.3,brick,{r:.03});L.box(-15.5,11.3,-2.4,1.6,.3,1.6,cream);for(const s of[-1,1])L.add(mesh(cyl(.2,.24,.5,14),matte(0xc9603f)),-15.5+s*.35,11.8,-2.4);
  L.add(mesh(torus(.75,.12,28),white),-4.96,8.5,0,{ry:H});L.add(mesh(cylZ(.72,.72,.1,28),mat(0x35587a,{rough:.1})),-4.98,8.5,0,{ry:H});
  L.box(-12,0,2.9,.25,3.2,5.6,inA,{r:0});L.box(-12,3.5,-3.4,.25,3.4,4.6,inA2,{r:0});L.box(-12,3.5,4.5,.25,3.4,2.4,inA2,{r:0});
  L.box(-12,3.2,7.3,8.4,.3,2.6,deck);for(const x of[-15.9,-13.6,-10.4,-8.1])post(x,8.35,0,3.2);rail(-16,8.45,-8,8.45,3.5);
  L.box(-14,3.2,-7.3,10,.3,2.6,deck);for(const x of[-18.7,-14.4,-9.3])post(x,-8.35,0,3.2);rail(-19,-8.5,-9,-8.5,3.5);rail(-19,-8.5,-19,-6,3.5);L.stairs(-3,0,-7.3,2.4,6,3.5,wood,{ry:H});
  // ---- House B (east): painted boards, roof terrace
  const bd=S('woodboard',0x79c3cf),bd2=S('plaster',0xf2f8fb),inB=S('plaster',0xf7e3a9),inB2=S('plaster',0xf6c3b4),flB=S('planks',0xfff0d8),acB=plastic(C.coral);
  slab(12,0,13.5,11.5,flB,.04);
  wall('x',-6,5,19,0,3.5,[[7.6,2.2,'o'],[12,2.2,'d'],[16.4,1.5,'w']],bd,inB,-1,white,acB);wall('x',6,5,19,0,3.5,[[7.4,1.5,'w'],[12,3.4,'p'],[16.4,1.5,'w']],bd,inB,1,white,acB);
  wall('z',5,-5.8,5.8,0,3.5,[[-1.8,2,'d'],[3,1.5,'w']],bd,inB,-1,white,acB);wall('z',19,-5.8,5.8,0,3.5,[[4.3,1.9,'p']],bd,inB,1,white,acB);
  wall('x',6,5,19,3.5,3.3,[[9.6,2.6,'p'],[15,2.2,'d']],bd2,inB2,1,white,acB);wall('x',-6,5,19,3.5,3.3,[[8,1.5,'w'],[12.4,1.5,'w'],[17.2,2,'d']],bd2,inB2,-1,white,acB);
  wall('z',5,-5.8,5.8,3.5,3.3,[[-3,2.4,'d'],[2.6,1.5,'w']],bd2,inB2,-1,white,acB);wall('z',19,-5.8,5.8,3.5,3.3,[[-1,1.5,'w'],[4,1.5,'w']],bd2,inB2,1,white,acB);
  upper(10.75,0,10.9,11.4,flB);upper(17.45,-4.55,2.5,2.3,flB);upper(17.45,4.15,2.5,3.1,flB);
  L.stairs(17.4,0,-3.4,2.3,6,3.5,wood,{ry:PI});rail(16.2,-3.4,16.2,1.2,3.5);rail(16.2,-3.4,18.6,-3.4,3.5);
  for(const s of[-1,1]){V(12,3.38,s*6.02,14.2,.26,.2,white);V(12+s*7.02,3.38,0,.2,.26,12.2,white)}
  L.floor(12,7,0,14.8,12.8,deck,{t:.3});V(12,6.66,6.42,15,.4,.2,white);V(12,6.66,-6.42,15,.4,.2,white);for(const s of[-1,1])V(12+s*7.42,6.66,0,.2,.4,13,white);
  rail(4.8,6.2,19.2,6.2,7);rail(19.2,-6.2,19.2,6.2,7);rail(4.8,-1,4.8,6.2,7);rail(8.2,-6.2,19.2,-6.2,7);
  L.box(12,0,-3,.25,3.2,5.4,inB,{r:0});L.box(12.6,3.5,3.3,.25,3.3,4.8,inB2,{r:0});
  L.box(12,3.2,7.3,10,.3,2.6,deck);for(const x of[7.3,10,14,16.7])post(x,8.35,0,3.2);rail(7,8.5,17,8.5,3.5);rail(17,6,17,8.5,3.5);L.stairs(1,0,7.3,2.4,6,3.5,wood,{ry:-H});
  // back stairs up to the roof, rope bridge to the treehouse
  L.box(16.6,3.2,-7.3,4.8,.3,2.6,deck);post(18.8,-8.35,0,3.2);post(14.3,-8.35,0,3.2);rail(14.2,-8.5,19,-8.5,3.5);rail(19,-8.5,19,-6,3.5);
  {const an=Math.atan2(3.5,6);L.box(11.2,5.1,-7.3,6.95,.2,2.3,wood,{rz:-an});for(let i=0;i<12;i++)V(13.95-i*.5,3.6+i*.292,-7.3,.5,.12,2.4,deck);for(const z of[-8.5,-6.15])V(11.2,5.15,z,7,.34,.1,white,{rz:-an})}
  L.box(6.7,6.7,-7.4,3.2,.3,2.4,deck);post(5.3,-8.4,0,6.7);post(8.1,-8.4,0,6.7);rail(5.1,-8.5,5.1,-6.2,7);
  {const a=Math.atan2(1.5,3.2);L.box(6.9,6.09,-10.15,2.2,.16,3.6,wood,{rx:a});for(let i=0;i<8;i++)V(6.9,6.88-i*.2,-8.75-i*.42,2.3,.1,.3,deck,{rx:a});for(const s of[-1,1])L.add(mesh(tube([[0,.95,-8.5],[0,-.05,-10.2],[0,-.55,-11.7]],.05,14),matte(0xd9b98a)),6.9+s*1.1,7,0)}
  // plank bridge between the houses
  L.box(0,3.28,-3,10.2,.22,2.6,wood);for(let i=0;i<20;i++)V(-4.75+i*.5,3.44,-3,.42,.09,2.7,deck,{r:.03});rail(-5,-4.3,5,-4.3,3.5);rail(-5,-1.7,5,-1.7,3.5);
  for(const X of[-12,12])for(const a of[-1,1])for(const b of[-1,1])V(X+a*6.96,0,b*5.96,.34,X<0?6.85:6.7,.34,white,{r:0});
  // ---- Furniture: cover indoors
  const A=(o,x,y,z,ry=0,c='box')=>L.add(o,x,y,z,{ry,collide:c});
  const tv=group(mesh(rbox(2,.5,.5,.06,1),plastic(C.wood),0,.25,0),mesh(rbox(1.7,1,.12,.05,1),plastic(C.charcoal),0,1.1,0),mesh(rbox(1.56,.86,.04,.03,1),glow(0x6fc8ff,.7),0,1.1,.06));
  A(sofa(C.red),-8.6,.03,-1.4,PI);A(tv,-8.6,.03,-5.3);A(counter(),-14.2,.03,5.15,PI);A(table(1.9,1.1),-14.4,.03,.4,H);A(plant(),-5.9,.03,5.1);A(shelf(3),-11.65,.03,3.5,H);
  A(bed(C.blue),-7,3.5,3.9,PI);A(shelf(5),-12.4,3.5,-3.9,-H);A(sofa(C.teal),-9.4,3.5,-1.4,PI/2);A(plant(),-18.2,3.5,5);
  A(sofa(C.amber),8.4,.03,1.2);A(table(2.2,1.2),15,.03,1.4,H);A(counter(),14.2,.03,-5.15);A(shelf(9),12.35,.03,-2.4,H);A(plant(),5.9,.03,5.1);A(bed(C.pink),7,3.5,3.9,PI);A(shelf(11),12.95,3.5,3.2,H);A(sofa(C.violet),10,3.5,-4.6);A(plant(),13.6,3.5,-5.1);
  const rug=(x,y,z,w,d,c,c2)=>{V(x,y,z,w,.03,d,mat(c,{rough:1}),{r:.01});V(x,y+.01,z,w-.5,.03,d-.5,mat(c2,{rough:1}),{r:.01});V(x,y+.02,z,w-.8,.03,d-.8,mat(c,{rough:1}),{r:.01})};rug(-8.6,.05,-3.4,4,2.6,C.navy,C.cream);rug(8.4,.05,3,4,2.4,C.coral,C.cream);rug(-9,3.5,2,3,2.6,C.amber,C.cream);rug(9,3.5,1.2,3,2.6,C.teal,C.cream);
  // pale ceilings and warm hanging lamps keep the rooms bright
  const cl=mat(0xfff3dc,{rough:.95,emissive:0xffe2b8,glow:.12});for(const [x,z,w,d] of[[-10.75,0,10.8,11.3],[-17.45,-4.15,2.4,3],[-17.45,4.55,2.4,2.2],[10.75,0,10.8,11.3],[17.45,-4.55,2.4,2.2],[17.45,4.15,2.4,3]])V(x,3.14,z,w,.06,d,cl);V(-12,6.84,0,13.4,.06,11.4,cl);V(12,6.64,0,13.4,.06,11.4,cl);
  for(const [x,y,z] of[[-9,3.14,.6],[9,3.14,.4],[-9,6.84,.6],[9,6.64,.4]]){L.add(group(mesh(cyl(.02,.02,.4,6),matte(C.charcoal),0,-.2,0),mesh(lathe([[.05,-.34],[.16,-.4],[.36,-.62],[.33,-.62]],18),plastic(C.amber)),mesh(ball(.15,12),glow(0xffe2a0,1.1),0,-.55,0)),x,y,z);L.light(x,y-1.15,z,0xffdcae,6.5,13)}
  // pictures on the walls
  [[-5.31,1.95,-.4,-H,0,1.2],[-9.75,1.95,5.69,PI,1,.9],[-9.3,1.95,-5.69,0,2,1.2],[-14.6,1.95,-5.69,0,3,.9],[-11.86,1.95,1.5,H,2,1.3],[-12.14,1.95,1.6,-H,3,1],[-14.3,5.4,5.69,PI,2,1.2],[-9.7,5.4,5.69,PI,0,1.1],[-14.2,5.4,-5.69,0,1,1],[-5.31,5.4,-.4,-H,3,1],
   [5.31,1.95,.65,H,1,1.1],[5.31,1.95,-4.3,H,3,.9],[9.8,1.95,-5.69,0,0,1.2],[9.4,1.95,5.69,PI,2,1],[14.7,1.95,5.69,PI,3,.9],[12.14,1.95,-1,H,0,1.1],[11.86,1.95,-1.6,-H,2,1.3],[5.31,5.4,.2,H,2,1.2],[12.3,5.4,5.69,PI,1,1],[10.2,5.4,-5.69,0,3,.9],[14.7,5.4,-5.69,0,0,1.1],[12.46,5.4,2,-H,1,1]].forEach(([x,y,z,ry,i,w])=>L.add(picture(i,w,i%2?0xffb52e:0x7a4a2a),x,y,z,{ry}));
  // roof terrace
  A(parasol(C.red,C.cream),15.6,7,2.8,0,false);L.cyl(15.6,7,2.8,.08,2.6,white,{n:8});A(lounger(C.teal),14.2,7,3.6,PI*.9);A(lounger(C.teal),17.2,7,3.6,PI*1.1);L.box(16.8,7,-3.4,3.2,1.1,1.2,bd2);V(16.8,8.1,-3.4,3.4,.12,1.4,plastic(C.wood));L.box(7.2,7,3.6,2.4,.75,1,plastic(C.wood));
  // ==== The other half of the street ====
  SL=2;FL=4;const soil=matte(0x7a5236),dark=mat(0x35587a,{rough:.1}),stone=S('stone',0xf6ead2),conc=S('concrete',0xc3c0b8);
  /** Pitched roof you can run over. ax = the way the ridge runs; y = top of the walls. */
  const gable=(ax,x,z,w,d,y,h,rf,wl)=>{const X=ax==='x',l=X?w:d,hf=(X?d:w)/2,a=Math.atan2(h,hf),mz=(hf+.75)/2,len=(hf+.75)/Math.cos(a)+.1,cy=y+.15+h-h/hf*mz+.13*Math.cos(a),cz=mz+.13*Math.sin(a);L.box(x,y,z,w,.15,d,wl,{r:0});
   for(const s of[-1,1]){X?L.ramp(x,y+.15,z+s*hf,l,hf,h,wl,{ry:s>0?0:PI}):L.ramp(x+s*hf,y+.15,z,l,hf,h,wl,{ry:s*H});const o=X?{rx:s*a}:{rz:-s*a};
    X?L.box(x,cy-.15,z+s*cz,l+1.2,.3,len,rf,{...o,r:.06}):L.box(x+s*cz,cy-.15,z,len,.3,l+1.2,rf,{...o,r:.06});for(const q of[-1,1])X?V(x+q*(l/2+.55),cy-.22,z+s*cz,.2,.44,len+.05,white,o):V(x+s*cz,cy-.22,z+q*(l/2+.55),len+.05,.44,.2,white,o)}
   L.add(mesh(cylZ(.2,.2,l+1.24,10),rf),x,y+h+.33,z,{ry:X?H:0})};
  const band=(x,z,w,d,y)=>{for(const s of[-1,1]){V(x,y,z+s*(d/2+.02),w+.2,.26,.2,white);V(x+s*(w/2+.02),y,z,.2,.26,d+.2,white)}},corners=(x,z,w,d,h)=>{for(const a of[-1,1])for(const b of[-1,1])V(x+a*(w/2-.04),0,z+b*(d/2-.04),.34,h,.34,white,{r:0})};
  const cloud=mat(0xfff3dc,{rough:.95,emissive:0xffe2b8,glow:.2}),bulb=(x,y,z)=>L.add(group(mesh(cyl(.02,.02,.4,6),matte(C.charcoal),0,-.2,0),mesh(lathe([[.05,-.34],[.16,-.4],[.36,-.62],[.33,-.62]],14),plastic(C.amber)),mesh(ball(.15,10),glow(0xffe2a0,1.1),0,-.55,0)),x,y,z);
  /** Two floors, stairs along the back, a porch with a balcony on top. Plan for x 8..19, z 21.6..30.1; m = -1 mirrors it to the other side of the side street. */
  const home=(m,c)=>{const R=m>0?[8,19]:[-19,-8],M=l=>l.map(([p,...q])=>[m*p,...q]),x=m*13.5,z=25.85;slab(x,z,10.6,8.1,c.fl,.04);
   [[0,3.5,c.g,c.w1,c.i1],[3.5,3.3,c.u,c.w2,c.i2]].forEach(([y,h,o,w,i])=>{wall('x',21.6,...R,y,h,M(o[0]),w,i,-1,white,c.a);wall('x',30.1,...R,y,h,M(o[1]),w,i,1,white,c.a);wall('z',m*8,21.8,29.9,y,h,o[2],w,i,-m,white,c.a);wall('z',m*19,21.8,29.9,y,h,o[3],w,i,m,white,c.a)});
   L.floor(x,3.5,24.7,10.4,5.6,c.fl,{t:.3});L.floor(m*17.35,3.5,28.65,2.7,2.3,c.fl,{t:.3});L.floor(m*9.15,3.5,28.65,1.7,2.3,c.fl,{t:.3});L.stairs(m*10,0,28.65,2.2,6,3.5,wood,{ry:-m*H});rail(m*10,27.45,m*15.9,27.45,3.5);rail(m*10,27.45,m*10,29.7,3.5);
   V(x,3.14,24.7,10.3,.06,5.5,cloud);V(x,6.74,z,10.4,.06,7.9,cloud);bulb(m*11,3.14,24.6);bulb(m*16.2,3.14,24.6);bulb(x,6.74,24.4);band(x,z,11,8.5,3.38);corners(x,z,11,8.5,6.8);gable(c.r,x,z,11,8.5,6.8,c.rh,c.rf,c.w2);
   L.box(x,3.2,20.35,8.4,.3,2.5,deck);for(const k of[9.6,17.4])post(m*k,19.4,0,3.2);rail(m*9.4,19.25,m*17.6,19.25,3.5);L.box(m*13.4,0,22.9,.25,3.2,2.1,c.i1,{r:0});
   A(sofa(c.s),m*16.2,.03,25.4,PI);A(table(1.9,1.1),m*10.8,.03,25.2);A(bed(c.b),m*10.2,3.5,24.2,-m*H);A(shelf(c.k),m*14.6,3.5,26.6,PI);A(shelf(c.k+1),m*13.7,.03,22.9,m*H);A(plant(),m*18.2,3.5,22.3);
   [[m*8.31,1.95,26.8,m*H,0,1.1],[m*16.4,5.4,29.79,PI,2,1],[m*18.69,1.95,23.1,-m*H,1,1],[m*18.69,5.4,26.4,-m*H,3,1.1]].forEach(([a,b,d,ry,i,w])=>L.add(picture(i+(m>0),w,i%2?0xffb52e:0x7a4a2a),a,b,d,{ry}))};
  home(-1,{w1:S('woodboard',0xf5c65a),w2:S('woodboard',0xf9d98a),i1:S('plaster',0xcfe3f2),i2:S('plaster',0xf7e3a9),fl:flA,a:matte(0x2f5f9a),rf:S('rooftile',0x4a6fa5),r:'x',rh:2.3,s:C.navy,b:C.red,k:21,
   g:[[[10.8,2.2,'d'],[16.2,2.4,'o']],[[17.5,2,'d']],[[24.2,2.4,'p']],[[25,2.2,'o']]],u:[[[13.5,2.6,'p'],[9.8,1.4,'w'],[17.3,1.6,'o']],[[17.4,1.8,'o'],[12.6,1.5,'w']],[[24.4,2.2,'o']],[[24.2,2.2,'d']]]});
  home(1,{w1:S('plaster',0xf2917c),w2:S('plaster',0xf7b09c),i1:S('plaster',0xf3ead0),i2:S('plaster',0xbfe0d2),fl:flB,a:matte(0x3f8a5a),rf:S('rooftile',0x5f9d6a),r:'z',rh:3,s:C.lime,b:C.teal,k:31,
   g:[[[10.8,2.2,'d'],[16.2,1.8,'w']],[[17.5,2,'d']],[[24.2,2.4,'p']],[[25.2,2.2,'d']]],u:[[[13.5,2.2,'d'],[9.8,1.4,'w'],[17.2,1.4,'w']],[[17.4,1.8,'o'],[12.6,1.5,'w']],[[24.4,2.2,'o']],[[24.2,2.2,'d']]]});
  L.add(mesh(torus(.7,.12,24),white),13.5,8.4,21.56);L.add(mesh(cylZ(.68,.68,.1,24),dark),13.5,8.4,21.58);
  // garage: the car sleeps inside, its flat roof is the terrace of the pink house
  {const w=S('plaster',0xfbe6d2),i=S('plaster',0xe6ddcb),a=matte(0x3f8a5a);slab(22.7,26.2,6.8,7.6,pave,.04);wall('x',22.4,19.1,26.2,0,3.2,[[22.6,4.6,'p']],w,i,-1,white,a);wall('x',30.1,19.1,26.2,0,3.2,[[21,2.2,'d']],w,i,1,white,a);wall('z',26.2,22.6,29.9,0,3.2,[[24.2,1.6,'w'],[28,1.6,'w']],w,i,1,white,a);
   L.floor(22.65,3.5,26.25,7.5,8.1,pave,{t:.3});V(22.65,3.13,26.25,6.8,.06,7.4,cloud);for(const z of[22.25,30.25])V(22.7,3.3,z,7.6,.4,.18,white);V(26.42,3.3,26.25,.18,.4,8.2,white);for(let k=0;k<4;k++)V(22.6,2.78+k*.09,22.75+k*.3,4.5,.05,.3,white);       // the door, rolled up
   L.box(25.3,3.5,23.4,1.3,1.1,1.3,conc,{r:.08});L.box(20.8,3.5,29.2,2.6,.75,.9,plastic(C.wood));A(parasol(C.amber,C.cream),21,3.5,26.6,0,false);L.cyl(21,3.5,26.6,.08,2.6,white,{n:8});A(lounger(C.coral),22.6,3.5,26.4,PI);A(table(2,.8),20.2,.03,29.2-1.7,H)}
  // corner store with a giant apple on the roof
  {const w=S('brick',0xf2dfc0),i=S('plaster',0xd8ecdf),a=plastic(C.red);slab(-29.3,25.85,10.4,8.3,S('tiles',0xf3ead8),.04);wall('x',21.6,-34.6,-24,0,3.2,[[-29.3,3,'p'],[-32.7,2.4,'w'],[-25.9,2.4,'w']],w,i,-1,white,a);wall('x',30.1,-34.6,-24,0,3.2,[[-31,2.2,'d']],w,i,1,white,a);wall('z',-24,21.8,29.9,0,3.2,[[28,2.2,'d']],w,i,1,white,a);wall('z',-34.6,21.8,29.9,0,3.2,[],w,i,-1,white,a);
   L.floor(-29.3,3.5,25.85,10.8,8.7,pave,{t:.3});V(-29.3,3.13,25.85,10,.06,7.9,cloud);corners(-29.3,25.85,10.6,8.5,3.3);L.box(-29.3,3.5,21.55,10.8,.6,.24,w,{r:.02});V(-29.3,4.1,21.55,11,.12,.4,white);L.box(-29.3,3.5,30.15,10.8,.6,.24,w,{r:.02});V(-29.3,4.1,30.15,11,.12,.4,white);L.box(-23.98,3.5,28,.24,.6,4.4,w,{r:.02});V(-23.98,4.1,28,.4,.12,4.5,white);
   for(let k=0;k<12;k++)V(-34.3+k*.91,2.72,20.75,.91,.09,1.8,k%2?cream:a,{rx:-.36});for(const x of[-34.5,-24.1])L.box(x,0,20,.14,2.5,.14,white);                       // striped awning
   const sg=canvasTex(1024,200,(g,W,h)=>{const go=()=>{g.fillStyle='#c9382f';g.fillRect(0,0,W,h);g.strokeStyle='#ffe9bd';g.lineWidth=10;g.beginPath();g.roundRect(16,16,W-32,h-32,26);g.stroke();g.textAlign='center';g.textBaseline='middle';g.font='118px "Lilita One",sans-serif';g.fillStyle='#7c1c1a';g.fillText('THE LAST APPLE',W/2+6,h/2+12,W-110);g.fillStyle='#fff1d6';g.fillText('THE LAST APPLE',W/2,h/2+5,W-110)};go();document.fonts?.load?.('60px "Lilita One"').then(()=>{go();sg.needsUpdate=true}).catch(()=>{})});
   L.box(-29.3,4.15,21.5,8,1.6,.2,a,{r:.06});const q=mesh(new THREE.PlaneGeometry(7.8,1.46),new THREE.MeshStandardMaterial({map:sg,roughness:.5}),-29.3,4.95,21.38,0,PI);q.castShadow=false;L.group.add(q);
   L.add(group(mesh(lathe([[0,.25],[.5,.02],[1,.3],[1.32,1.1],[1.22,1.85],[.7,2.25],[.25,2.12],[0,1.95]],24),plastic(C.red)),mesh(tube([[0,1.95,0],[.05,2.5,0],[.25,2.9,0]],.1,6),matte(BARK)),mesh(leaf(.5,3,10),plastic(0x6fb04a),.65,2.75,0,0,0,.4,[1.2,.25,.6])),-31.6,3.5,25.4);L.cyl(-31.6,3.5,25.4,1.1,2.2,plastic(C.red),{n:8}).visible=false;
   for(const[x,z,k]of[[-31.6,25,41],[-31.6,25.5,42],[-27.6,25,43],[-27.6,25.5,44]])A(shelf(k),x,.03,z,k%2?PI:0);A(counter(),-27.5,.03,29.4,PI);for(let k=0;k<3;k++){L.box(-34.1,.03,23.2+k*1.3,.7,2,1.24,white,{r:.06});V(-33.76,.3,23.2+k*1.3,.04,1.5,1.04,glow(0xbfeaff,.55))}
   for(const x of[-32.6,-26]){L.box(x,0,20.5,1.9,.75,.9,plastic(C.wood));for(let k=0;k<8;k++)L.add(mesh(ball(.17,8),plastic([C.red,C.orange,C.lime][k%3])),x-.7+(k%4)*.46,.86,20.3+(k>>2)*.4)}
   L.box(-21.5,3.28,24.2,5.2,.22,2.4,wood);for(let k=0;k<10;k++)V(-23.75+k*.5,3.44,24.2,.42,.09,2.5,deck,{r:.03});rail(-24,23,-19,23,3.5);rail(-24,25.4,-19,25.4,3.5)}           // plank bridge to the yellow house
  // two neighbours who never open the door: porches and roofs are yours
  {const w=S('woodboard',0xb7a4dd),w2=S('woodboard',0xcfc2ea),a=matte(0x5a4a80),x=-30.6;V(x,0,.3,7.3,6.6,7.9,dark,{r:0});for(const[y,h,m,f,b,e]of[[0,3.5,w,[[-30.6,1.5,'c'],[-33,1.4,'w'],[-28.2,1.4,'w']],[[-28.6,1.5,'c'],[-32,1.5,'w']],[[.4,1.6,'w']]],[3.5,3.2,w2,[[-32.6,1.4,'w'],[-28.6,1.4,'w']],[[-30.6,1.5,'w']],[[-1.6,1.4,'w'],[2.4,1.4,'w']]]]){wall('x',4.6,-34.6,-26.6,y,h,f,m,m,1,white,a);wall('x',-4,-34.6,-26.6,y,h,b,m,m,-1,white,a);wall('z',-26.6,-3.8,4.4,y,h,e,m,m,1,white,a);wall('z',-34.6,-3.8,4.4,y,h,[],m,m,-1,white,a)}
   band(x,.3,8,8.6,3.38);corners(x,.3,8,8.6,6.7);gable('x',x,.3,8,8.6,6.7,2.8,S('rooftile',0x7a6a9c),w2);L.box(-28.4,8.2,-1.6,1,2.3,1,brick,{r:.03});L.box(x,3.2,5.9,8,.3,2.6,deck);for(const k of[-34.2,-32,-29.2,-27])post(k,6.95,0,3.2);rail(-34.5,7.1,-26.7,7.1,3.5)}
  {const w=S('plaster',0xa9dcc3),a=matte(C.orange),x=30.6;V(x,0,-.7,7.3,3.1,7.9,dark,{r:0});wall('x',3.6,26.6,34.6,0,3.2,[[30.6,1.5,'c'],[28.2,1.5,'w'],[33,1.5,'w']],w,w,1,white,a);wall('x',-5,26.6,34.6,0,3.2,[[28.4,1.5,'w'],[31.6,1.5,'c']],w,w,-1,white,a);wall('z',26.6,-4.8,3.4,0,3.2,[[-2.6,1.5,'w'],[1.4,1.5,'w']],w,w,-1,white,a);wall('z',34.6,-4.8,3.4,0,3.2,[],w,w,1,white,a);
   L.floor(x,3.5,-.7,8.7,9.3,deck,{t:.3});corners(x,-.7,8,8.6,3.2);for(const s of[-1,1]){V(x,3.12,-.7+s*4.7,8.9,.42,.18,white);V(x+s*4.4,3.12,-.7,.18,.42,9.4,white)}L.box(x,2.9,5,4,.2,2,plastic(C.orange),{r:.06});for(const s of[-1,1])post(x+s*1.8,5.8,0,2.9);
   L.stairs(26.9,0,-6.2,2.2,6,3.5,wood,{ry:-H});L.box(33.75,3.2,-6.2,1.7,.3,2.3,deck);post(34.4,-7.2,0,3.2);rail(32.9,-7.3,34.6,-7.3,3.5);rail(26.5,3.8,31,3.8,3.5);                    // back stairs to a flat roof
   for(const s of[-1,1]){L.box(x+s*2.2,3.5,.4-s*1.6,2.4,.7,1.1,S('woodboard',0xc98a52));for(let k=0;k<4;k++)L.add(mesh(leaf(.4,k,9),matte(LEAF[k%3])),x+s*2.2-.8+k*.54,4.35,.4-s*1.6)}L.cyl(33.2,3.5,-3,.9,1.7,S('woodboard',0xa8693c),{n:14});L.add(mesh(cone(1.15,.8,14),plastic(C.orange)),33.2,5.6,-3)}
  const k2=s=>s>0?13.5:15.5;
  // ---- Storm drain: under the road from end to end, a chamber below the roundabout, a third way up in the side street
  {L.floor(0,-3,14.5,52.2,3.4,conc);L.floor(0,-3,11.95,10,1.75,conc);L.floor(0,-3,19.35,10,6.35,conc);for(const s of[-1,1])L.ramp(s*26,-3,14.5,3.4,6,3,conc,{ry:-s*H});L.ramp(0,-3,22.5,3.4,6,3,conc,{ry:PI});
   const W=(x,z,w,d,h=2.7)=>L.box(x,-3.2,z,w,h,d,conc,{r:0});for(const s of[-1,1]){for(const z of[12.65,16.35])W(s*18.65,z,27,.3);W(s*5.15,11.75,.3,2.1);W(s*5.15,17.25,.3,2.1);W(s*3.4,18.15,3.4,.3);W(s*1.85,23.4,.3,10.4);
    for(const z of[12.65,16.35])V(s*29,-.62,z,6.3,.74,.3,stone);V(s*25.9,-.62,14.5,.3,.7,3.7,stone);V(s*1.85,-.62,25.5,.3,.74,6.3,stone);
    for(let k=0;k<4;k++){const x=s*(7.5+k*5.6);for(const z of[12.88,16.12])V(x,-3,z,.5,2.42,.16,stone);V(x,-.8,14.5,.5,.22,3.4,stone);V(x+s*2.4,-1.35,k%2?12.86:16.14,.5,.2,.12,glow(0xffd58a,1.6))}
    L.box(s*13.5,-3,k2(s),1.3,1.15,1.2,S('planks',0xc98a52));L.add(mesh(cylZ(.16,.16,20,8),plastic(s>0?C.teal:C.amber)),s*15.6,-.95,s>0?16:13,{ry:H})}
   V(0,-.62,22.4,3.7,.7,.3,stone);W(0,10.85,10.6,.3);V(0,-.6,14.5,51.8,.08,3.4,conc);V(0,-.6,19.9,3.4,.08,5,conc);V(0,-.6,12,10,.08,1.9,conc);V(0,-.6,17.1,10,.08,1.8,conc);
   V(0,-3.17,14.5,51.9,.2,.9,mat(0x3cb4d6,{rough:.08}),{r:0});L.cyl(0,-3,14.5,.75,2.5,stone,{n:16});for(const y of[-2.9,-1])V(0,y,14.5,1.8,.24,1.8,stone);L.light(-2.6,-1.2,14.5,0xffdcae,9,13);L.light(0,-1.3,21,0xffdcae,6,10)}
  // roundabout; road works; pipes and a lemonade stand in the side street
  L.cyl(0,0,16,2.4,.5,stone,{n:28});L.add(mesh(cyl(2.12,2.12,.06,24),soil),0,.49,16);
  for(const[x,z,ry]of[[-33.2,14.5,H],[33.2,14.5,H]])for(const s of[-1,1]){L.box(x,.35,z+s*2.5,.2,.5,1.4,S('hazard',0xffffff),{r:.05});V(x,0,z+s*2.5,.5,.35,.16,plastic(C.orange))}
  for(const[x,z]of[[-24.9,13.2],[-24.9,15.8],[24.9,13.2],[24.9,15.8],[-2.3,29.4],[2.3,29.4],[-2.3,21.9],[2.3,21.9]])L.add(group(mesh(cone(.26,.75,12),plastic(C.orange),0,.42,0),mesh(cyl(.17,.2,.16,12),white,0,.4,0),mesh(rbox(.6,.08,.6,.03,1),plastic(C.orange),0,.05,0)),x,.03,z);
  {const p=S('concrete',0xd8cbb4);for(const[x,y]of[[-6.35,.62],[-5.1,.62],[-5.72,1.7]]){L.add(mesh(lathe([[.44,-1.5],[.62,-1.5],[.62,1.5],[.44,1.5],[.44,-1.5]],16).rotateX(H),p),x,y,28.1)}L.block(-5.72,0,28.1,2.5,1.24,3);L.block(-5.72,1.2,28.1,1.25,1.1,3)}
  L.box(5.9,0,28.2,1.2,1.1,2.8,S('planks',0xffe08a));V(5.9,1.1,28.2,1.5,.1,3,white);for(const s of[-1,1])L.box(5.9,1.1,28.2+s*1.35,.12,1.5,.12,white);for(let k=0;k<6;k++)V(5.9,2.6,26.95+k*.5,1.9,.09,.5,k%2?white:plastic(C.yellow),{rz:.12});for(let k=0;k<4;k++)L.add(mesh(k?ball(.13,8):cyl(.17,.14,.36,10),plastic(k?C.yellow:C.pink)),5.8,k?1.32:1.38,27.5+k*.4);
  // north-west: vegetable patch, garden shed, trampoline · north-east: playground · south-east: a small court
  for(const[x,z]of[[-25.6,-12.2],[-25.6,-15.4],[-33,-13.4]]){L.box(x,0,z,2.6,.55,1.2,wood);V(x,.5,z,2.3,.08,.95,soil);for(let k=0;k<5;k++)L.add(mesh(leaf(.27,k,6),matte(LEAF[k%3])),x-.95+k*.48,.72,z);for(let k=0;k<4;k++)L.add(mesh(ball(.12,8),plastic(k%2?C.red:C.orange)),x-.7+k*.48,.8,z+.3)}
  L.box(-32.6,0,-7.6,3,2.4,2.4,S('woodboard',0x5f9fc0),{r:.02});V(-31.05,.1,-7.6,.08,2,1.1,white);for(const s of[-1,1])L.box(-32.6,2.62,-7.6+s*.72,3.5,.16,1.75,S('rooftile',0xdb6444),{rx:s*.42});L.box(-28.4,0,-17.4,1.5,1.2,1.5,wood);V(-28.4,1.2,-17.4,1.6,.1,1.6,deck);
  L.add(mesh(torus(1.55,.16,28),plastic(C.blue)),-30.4,.12,-12.8,{}).rotation.x=H;
  {const y=plastic(C.yellow),re=plastic(C.red),bl=plastic(C.blue);for(const a of[-1,1])for(const b of[-1,1])L.box(28.4+a*1.4,0,-13+b*1.4,.26,4.7,.26,a*b>0?re:bl,{r:.08});L.box(28.4,2.3,-13,3.1,.3,3.1,deck);L.ramp(28.4,0,-8.2,1.9,3.3,2.6,wood);V(28.4,2.6,-14.45,2.7,.9,.12,y);V(29.85,2.6,-13,.12,.9,2.7,y);L.block(28.4,2.6,-14.45,2.8,1,.14);L.block(29.85,2.6,-13,.14,1,2.8);
   for(const s of[-1,1])L.box(28.4+s*.85,4.6,-13,2,.14,3.5,re,{rz:-s*.5});L.box(25.5,1.22,-13,3.7,.16,1.5,y,{rz:Math.atan2(2.4,3.1)});for(const s of[-1,1])V(25.5,1.3,-13+s*.8,3.7,.4,.14,re,{rz:Math.atan2(2.4,3.1)});
   for(const s of[-1,1])for(const q of[-1,1])L.add(mesh(cap(.09,2.7,8),bl,0,1.4,q*.6,q*-.4),32.6+s*1.9,0,-11.6);L.add(mesh(cap(.09,3.8,8),bl,0,2.72,0,0,0,H),32.6,0,-11.6);for(const s of[-1,1]){for(const q of[-1,1])V(32.6+s*.8+q*.26,.6,-11.6,.03,2.1,.03,metal());V(32.6+s*.8,.55,-11.6,.66,.08,.34,re)}L.block(30.7,0,-11.6,.3,2.8,1.2);L.block(34.5,0,-11.6,.3,2.8,1.2);
   L.box(27.6,0,-18.2,3.4,.32,.2,wood);L.box(27.6,0,-16.2,3.4,.32,.2,wood);for(const s of[-1,1])L.box(27.6+s*1.7,0,-17.2,.2,.32,2.2,wood);V(27.6,.02,-17.2,3.2,.16,1.9,matte(0xf3dca4));L.add(mesh(lathe([[0,.75],[.3,.72],[.42,0]],10),matte(0xe8c98c)),27.2,.15,-17.3)}
  {const c=S('asphalt',0xd98a68);cutSlab([27,34.8,19.4,33.6],c,.04);for(const[x,z,w,d]of[[30.9,19.6,7.4,.12],[30.9,33.3,7.4,.12],[27.2,26.5,.12,13.8],[34.6,26.5,.12,13.8],[30.9,29,2.8,.12],[29.5,31.2,.12,4.4],[32.3,31.2,.12,4.4]])slab(x,z,w,d,chalk,.055);
   L.cyl(30.9,0,33.3,.13,3.2,plastic(C.navy),{n:10});L.box(30.9,2.9,32.9,2,1.3,.1,white,{r:.04});V(30.9,3.1,32.83,.8,.6,.04,plastic(C.orange));L.add(mesh(torus(.42,.05,18),plastic(C.orange)),30.9,3.02,32.4).rotation.x=H;
   for(let k=0;k<3;k++)L.box(34.55-k*.7,0,25.4,.7,1.35-k*.45,5,deck);L.box(28.3,0,29.6,1.5,1.2,1.5,S('planks',0x79c3cf));for(let k=0;k<4;k++)L.add(mesh(ball(.26,12),plastic(C.orange)),28+(k%2)*.52,1.44,29.35+(k>>1)*.5);L.box(30.6,0,23.4,2.6,1.1,.7,S('hazard',0xffffff),{r:.08})}
  SL=5;FL=6;
  // ---- Pool
  const tl=S('tiles',0x8fdcea),edge=S('stone',0xf6ead2);L.floor(-12,-1.3,-13.5,10.6,6.6,tl);L.box(-12,-1.3,-16.65,10.6,1.28,.3,tl,{r:0});L.box(-12,-1.3,-10.35,10.6,1.28,.3,tl,{r:0});L.box(-17.15,-1.3,-13.5,.3,1.28,6,tl,{r:0});L.ramp(-10.2,-1.3,-13.5,6,3.2,1.3,tl,{ry:-H});
  for(const z of[-16.8,-10.2])V(-12,-.12,z,11.2,.2,.7,edge,{r:.08});for(const x of[-17.3,-6.7])V(x,-.12,-13.5,.7,.2,6.4,edge,{r:.08});
  const wg=new THREE.PlaneGeometry(10,6,28,18).rotateX(-H),wp=wg.attributes.position,wx=wp.array.slice(),water=mesh(wg,mat(0x3cc4e6,{rough:.06,opacity:.62}),-12,-.3,-13.5);water.castShadow=false;
  const ring=group(mesh(torus(.5,.2,28),plastic(C.pink),0,0,0,H),...[0,1,2,3].map(i=>mesh(new THREE.TorusGeometry(.5,.206,12,8,.5),white,0,0,0,H,0,i*H)));
  const duck=group(mesh(leaf(.42,9,16),plastic(C.yellow),0,.16,0,0,0,0,[1,.8,1.25]),mesh(ball(.27,16),plastic(C.yellow),0,.62,-.3),mesh(cone(.12,.24,12),plastic(C.orange),0,.58,-.6,-H,0,0,[1.3,1,.6]),mesh(ball(.045,8),plastic(C.black),.12,.7,-.51),mesh(ball(.045,8),plastic(C.black),-.12,.7,-.51),mesh(cone(.16,.35,10),plastic(C.yellow),0,.38,.55,.9));duck.scale.setScalar(1.25);
  if(!wg.attributes.normal)wg.computeVertexNormals();const wn=wg.attributes.normal.array;
  L.live(water,t=>{for(let i=0;i<wp.count;i++){const x=wx[i*3],z=wx[i*3+2];const a=x*1.7+t*1.6,b=z*2.3-t*1.9+x,cb=.035*Math.cos(b),nx=-.0765*Math.cos(a)-cb,nz=-2.3*cb,l=1/Math.sqrt(nx*nx+1+nz*nz);wp.array[i*3+1]=.045*Math.sin(a)+.035*Math.sin(b);wn[i*3]=nx*l;wn[i*3+1]=l;wn[i*3+2]=nz*l}wp.needsUpdate=true;wg.attributes.normal.needsUpdate=true});   // slopes straight from the wave: every picture costs the same, no rebuild every few pictures
  L.live(ring,t=>{ring.position.set(-14.6+Math.sin(t*.21)*.8,-.22+Math.sin(t*1.7)*.04,-12+Math.cos(t*.17)*.7);ring.rotation.set(Math.sin(t*1.3)*.06,t*.2,Math.cos(t*1.1)*.06)});
  L.live(duck,t=>{duck.position.set(-11.6+Math.cos(t*.16)*1.3,-.3+Math.sin(t*1.9+1)*.05,-14.3+Math.sin(t*.23)*1.1);duck.rotation.set(Math.sin(t*1.5)*.07,-t*.16,Math.cos(t*1.8)*.07)});
  L.box(-18.6,0,-13.5,1.3,.8,1.1,white,{r:.12});V(-17.4,.8,-13.5,3.4,.12,.8,plastic(C.sky),{r:.05});for(const s of[-1,1])L.add(mesh(tube([[-8.4,0,0],[-8.4,.85,0],[-8,.95,0],[-7.7,.3,0],[-7.7,-.8,0]].map(p=>[p[2],p[1],p[0]+8]),.05,18),metal(0xe2e7ee)),-9+s*.35,0,-10.2,{ry:PI});
  for(const [x,c] of[[-15.5,C.coral],[-13.2,C.sky],[-10.2,C.coral]])A(lounger(c),x,.03,-18.4,.1);A(parasol(C.sky,C.cream),-11.7,.03,-18.6,0,false);L.cyl(-11.7,0,-18.6,.08,2.6,white,{n:8});
  // ---- Treehouse, slide, garden
  const bark=S('woodboard',0x8a5a36);L.cyl(9.6,0,-14.8,1.05,9.4,bark,{r2:.7,n:16});for(let i=0;i<6;i++){const a=i*1.05+.3;L.add(mesh(tube([[.5,1.3,0],[1.05,.35,0],[1.9,-.1,0]],.3,10),matte(BARK)),9.6,0,-14.8,{ry:a})}
  [[0,11.2,0,3.2,0],[2.7,10.2,.8,2.3,1],[-2.6,10.3,.4,2.4,0],[.6,10,2.6,2.2,1],[-.4,10.2,-2.6,2.3,0],[.3,13.3,.2,2.1,2],[-1.7,12.3,1.4,1.6,2],[1.9,12.2,-1,1.6,1]].forEach(([x,y,z,s,c],i)=>L.add(mesh(leaf(s,i*2+1,22),matte(LEAF[c])),9.6+x,y,-14.8+z));
  L.box(9,5.2,-14.6,6.2,.3,6.2,deck);for(const [x,z] of[[6.2,-17.4],[11.8,-17.4],[11.8,-11.8],[6.2,-11.8]]){L.box(x,0,z,.32,8.2,.32,wood);}for(let i=0;i<4;i++)L.add(mesh(cap(.12,2.6,8),wood,0,0,0,0,0,.8),9.6+Math.cos(i*H+.78)*1.9,4.2,-14.8+Math.sin(i*H+.78)*1.9,{ry:-i*H-.78});
  L.box(9,5.5,-17.55,5.6,1.1,.16,bd);L.box(11.9,5.5,-14.6,.16,1.1,5.6,bd);rail(8.4,-11.6,11.8,-11.6,5.5,wood);rail(6,-17.5,6,-15.9,5.5,wood);rail(6,-13.2,6,-11.7,5.5,wood);
  for(const s of[-1,1])L.box(9+s*1.75,8.35,-14.6,4.1,.2,7,S('rooftile',0x3f8fc4),{rz:-s*.42});L.add(mesh(torus(.42,.12,24),plastic(C.red)),12.02,6.5,-13,{ry:H});
  {const an=Math.atan2(5.5,9),red=plastic(C.red),ye=plastic(C.yellow);L.box(1.45,2.52,-14.6,10.6,.22,2,ye,{rz:an,r:.1});for(const s of[-1,1]){V(1.35,2.72,-14.6+s*1.08,10.7,.5,.2,red,{rz:an,r:.1});for(const x of[3.4,-.4])L.cyl(x,0,-14.6+s*.9,.1,(x+3)*.61-.15,red,{n:12})}V(-3.4,0,-14.6,1.1,.16,2.3,red,{r:.08})}
  // potting shed, walk-through
  const sh=S('woodboard',0xe8b04c);for(const z of[-18,-13]){L.box(15.55,0,z,1.1,2.9,.2,sh,{r:.02});L.box(20.05,0,z,2.1,2.9,.2,sh,{r:.02});L.box(17.55,2.5,z,2.9,.4,.2,sh,{r:.02});for(const x of[16.1,19])V(x,0,z,.16,2.55,.34,white)}
  L.box(15.05,0,-15.5,.2,2.9,5,sh,{r:.02});L.box(21.05,0,-15.5,.2,2.9,5,sh,{r:.02});for(const s of[-1,1])L.box(18.05+s*1.62,3.2,-15.5,3.6,.18,5.8,S('rooftile',0x6f9a58),{rz:-s*.36});for(const z of[-18,-13])L.add(mesh(extrude([[-3.05,0],[3.05,0],[0,1.15]],.18,0),sh),18.05,2.9,z);
  A(table(.9,2.6),20.3,.02,-15.5);for(let i=0;i<5;i++)L.add(plant(),15.55,.02,-17.2+i*.85,{s:.7});
  // ---- Street: things to climb and hide behind
  A(bus(),-13,.03,15.6,0,false);L.block(-13,0,15.6,9.4,3.15,2.6);A(creamTruck(),14.4,.03,15.9,PI,false);L.block(15.1,0,15.9,3.7,2.9,2.3);L.block(12.65,0,15.9,1.6,2,2.2);
  const cars=[[24.5,26.6,H,C.blue],[21.4,12.6,.1,C.red],[-21,12.7,PI,C.lime],[-42,13,0,C.coral],[43,16,PI,C.teal],[56,13,0,C.amber]];for(const [x,z,ry,c] of cars){L.add(car(c),x,.03,z,{ry});if(Math.abs(x)<30){L.block(x,0,z,4.3,1.08,1.9,ry);L.block(x-.1,0,z,1.9,1.72,1.5,ry)}}
  // ---- Edges: tall smooth fences to wall run on; the street ends at a striped barrier and runs on to the hills
  const fA=S('planks',0xfff0cf,{scale:.62}),fB=S('brick',0xd98d6c),cap2=(x,y,z,w,d,m)=>V(x,y,z,w,.24,d,m,{r:.08});
  L.box(0,0,34.3,70.8,4.8,.6,fB,{r:.02});cap2(0,4.8,34.3,71.2,.95,cream);for(let x=-33;x<34;x+=5.5){V(x,0,34.75,1,5.2,.7,fB,{r:.02});V(x,5.2,34.6,1.2,.3,1.2,cream,{r:.1});L.add(mesh(ball(.42,10),cream),x,5.85,34.6)}
  L.box(0,0,-20.3,70.8,4.8,.4,fA,{r:.02});cap2(0,4.8,-20.3,71,.7,white);for(const s of[-1,1]){L.box(s*35.2,0,-5.1,.4,5,30.8,fA,{r:.02});cap2(s*35.2,5,-5.1,.7,31,white);L.box(s*35.2,0,26.3,.4,5,16.2,fA,{r:.02});cap2(s*35.2,5,26.3,.7,16.4,white);for(let z=-20;z<34;z+=3.4)if(z<10.5||z>18)V(s*35.45,0,z,.5,5.5,.4,white);
   const hz=S('hazard',0xffffff);L.box(s*35.2,.5,14.3,.36,.7,7.4,hz,{r:.06});L.box(s*35.2,1.45,14.3,.36,.4,7.4,white,{r:.06});for(const z of[11.2,14.3,17.4]){L.box(s*35.2,0,z,.6,2,.5,plastic(C.orange),{r:.08});L.add(mesh(ball(.2,12),glow(0xffa030,1.4)),s*35.2,2.15,z)}
   L.block(s*35.6,0,7,1,25,57)}L.block(0,0,34.8,72,25,1);L.block(0,0,-20.8,72,25,1);for(let x=-34;x<35;x+=3.4)V(x,0,-20.55,.4,5.3,.5,white);
  // ---- Planting, pickets, street furniture (instanced)
  const pick=(x0,x1,z)=>{const n=Math.round((x1-x0)/2),st=(x1-x0)/n;for(let i=0;i<n;i++)fence.push([x0+st*(i+.5),0,z,0,1]);L.block((x0+x1)/2,0,z,x1-x0,1.02,.16)};pick(-19,-14,10);pick(-10,-6.6,10);pick(6.6,9.5,10);pick(14.5,19,10);
  const pickZ=(x,z0,z1)=>{const n=Math.round((z1-z0)/2),st=(z1-z0)/n;for(let i=0;i<n;i++)fence.push([x,0,z0+st*(i+.5),H,1]);L.block(x,0,(z0+z1)/2,.16,1.02,z1-z0)};
  for(const q of[-1,1]){pickZ(q*23,-20,-16);pickZ(q*23,-9.6,-3.6);pickZ(q*23,3.4,7.4);q<0?(pick(-34.8,-31.8,10),pick(-29.4,-26.4,10)):(pick(31.8,34.8,10),pick(26.4,29.4,10))}
  const pk=group(...[0,1,2,3,4].map(i=>mesh(extrude([[-.12,0],[.12,0],[.12,.86],[0,1],[-.12,.86]],.05,0),white,-.8+i*.4,.05,0)),mesh(rbox(2,.1,.05,.02,1),white,0,.32,-.04),mesh(rbox(2,.1,.05,.02,1),white,0,.72,-.04));L.scatter(pk,fence);
  const hedge=(x,z,w,d,h=1.3)=>{L.block(x,0,z,w,h,d);V(x,0,z,w-.25,h-.15,d-.25,matte(0x4f8f3c),{r:.2});const a=w>d,l=a?w:d,n=Math.ceil(l/.62);for(let i=0;i<n;i++)for(const y of[.45,h-.38]){const k=-l/2+(i+.5)*l/n;hedges.push([x+(a?k:0),y,z+(a?0:k),r()*6,.95+r()*.2])}};
  hedge(-20.6,8.2,2,1.1);hedge(20.6,8.2,2,1.1);hedge(-2.4,-10.6,3.6,1);hedge(3,-9.8,1,2.6);hedge(-1.9,5.2,1,3);hedge(13.4,-10.8,3.2,1);hedge(-20.8,-17.6,1.1,3);
  L.scatter(group(mesh(leaf(.62,3,18),matte(LEAF[0]))),hedges);
  const T=[[-17.5,8.4,.9],[6,-18.6,.75],[-6.4,31.6,.85],[6.9,20.6,.8],[20.6,-10,.9],[-21,1.6,.7],[18.6,8.3,.85],[0,16,1.3],[-33,-17.6,1.1],[33,-18.2,1],[33.6,7.4,.8],[-33.4,31.9,.8]];T.forEach(([x,z,s])=>L.block(x,0,z,.45*s,3,.45*s));
  const back=[],pop=[],fl=[];for(let i=0;i<52;i++){const a=r()*6.283,d=37+r()*44,x=Math.cos(a)*d*1.15,z=7+Math.sin(a)*d;if(Math.abs(z-14.5)<6||z>-25&&z<39&&Math.abs(x)<40)continue;(i%4?back:pop).push([x,-.05,z,r()*6,1.1+r()*.9])}for(let i=0;i<70;i++){const a=r()*6.283,d=88+r()*85;back.push([Math.cos(a)*d,1+(d-88)*.1,Math.sin(a)*d,r()*6,1.8+r()*1.6])}
  L.scatter(tree(1),T.map(([x,z,s])=>[x,0,z,x,s]));L.scatter(tree(6,0),back);L.scatter(poplar(),pop);
  for(const [x0,x1,z] of[[-18.6,-13.4,6.75],[13.8,18.4,-9.4],[-10.4,-5.6,6.7],[14,18.6,9.3],[-34.4,-31.6,8.6],[31.8,34.4,8.7],[-18.6,-14,19.3],[12.6,17.4,19.3],[-32,-27,32.6]])for(let x=x0;x<x1;x+=.5)fl.push([x,0,z+r()*.5-.25,r()*6,.8+r()*.5]);
  for(let i=0;i<26;i++){const a=i*.2417;fl.push([Math.sin(a)*1.95,.5,16+Math.cos(a)*1.95,i,.9+r()*.4])}
  [C.red,C.yellow,C.pink].forEach((c,k)=>L.scatter(group(mesh(cyl(.02,.02,.34,5),matte(0x4f8f3c),0,.17,0),mesh(leaf(.12,k,7),matte(0x5fa03a),0,.08,0),mesh(leaf(.11,k+3,8),plastic(c),0,.38,0,0,0,0,[1,.6,1]),mesh(ball(.045,6),plastic(C.amber),0,.45,0)),fl.filter((_,i)=>i%3===k)));
  const LP=[[-19.4,18.4,H],[-6.9,19.6,H],[19.4,18.4,H],[-7,10.8,-H],[7,10.8,-H],[-25.2,10.8,-H],[27.4,18.4,H],[4.9,31.6,PI]];L.scatter(lamp(),LP.map(([x,z,a])=>[x,0,z,a,1]));for(const [x,z] of LP)L.block(x,0,z,.24,4,.24);
  for(const [x,z] of[[-13.4,10.4],[14,10.4]])L.add(mailbox(),x,0,z,{ry:PI});L.add(hydrant(),7.4,.05,18.2,{collide:'box'});L.add(hydrant(),-22,.05,10.4,{collide:'box'});
  // climbing roses on the fences, wild grass and daisies along every edge, and an old painted advert on the bricks
  {const q=rng(31),A=[],B=[],D=[],g=(k,...a)=>ivy(q,...a).forEach((p,i)=>(i%4?A:k?B:D).push(p));
   for(const[x,w]of[[-22,3.4],[-7.6,2.6],[7.6,2.6],[22,3],[31,3]])g(0,x-w/2,33.98,x+w/2,33.98,.05,4.6,PI,w*13|0);for(const[x,w]of[[-20,3.6],[-5,4],[2.6,3],[13.6,3],[21.4,2.6]])g(1,x-w/2,-20.08,x+w/2,-20.08,.05,4.4,0,w*12|0);for(const s of[-1,1])for(const z of[-17,-6,5])g(s>0,s*34.98,z-2,s*34.98,z+2,.05,4.5,-s*H,44);
   L.scatter(ivyProto(),A);L.scatter(ivyProto(0xe8574a),B);L.scatter(ivyProto(0xffc53a),D);
   const T=[];for(let i=0;i<150;i++)T.push([-34.4+q()*69,0,i%2?33.8-q()*.75:-19.85+q()*1.1,q()*6,.75+q()*.7]);for(let i=0;i<90;i++)T.push([(i%2?1:-1)*(34.7-q()*1),0,-19+q()*28,q()*6,.75+q()*.7]);for(let i=0;i<70;i++){const x=-4+q()*8.6,z=-18.5+q()*8;if(Math.abs(x+3.5)>2.7)T.push([x,0,z,q()*6,.6+q()*.5])}
   for(let i=0;i<60;i++)T.push([(i%2?1:-1)*(2.1+q()*2.4),0,.2+q()*8,q()*6,.6+q()*.5]);
   L.scatter(tuft(),T.filter((_,i)=>i%3===0));L.scatter(tuft(0xfffaf0),T.filter((_,i)=>i%6===1));L.scatter(tuft(C.yellow),T.filter((_,i)=>i%6===2));
   const ad=canvasTex(1024,320,(g,w,h)=>{const go=()=>{g.clearRect(0,0,w,h);g.fillStyle='#2c7f86';g.beginPath();g.roundRect(8,8,w-16,h-16,30);g.fill();g.strokeStyle='#ffe9bd';g.lineWidth=9;g.beginPath();g.roundRect(26,26,w-52,h-52,20);g.stroke();
     g.fillStyle='#ffb52e';g.beginPath();g.roundRect(70,92,190,170,44);g.fill();g.fillStyle='#ffe9bd';g.beginPath();g.roundRect(60,70,210,44,18);g.fill();g.fillStyle='#8a4a1e';g.beginPath();for(let i=0;i<6;i++)g.lineTo(165+Math.cos(i*1.047)*46,182+Math.sin(i*1.047)*46);g.fill();g.fillStyle='#ffd98a';g.beginPath();g.ellipse(100,180,11,44,0,0,7);g.fill();
     g.textAlign='center';g.textBaseline='middle';g.fillStyle='#16444a';g.font='134px "Lilita One",sans-serif';g.fillText('BIG HONEY',648,140,640);g.fillStyle='#ffe9bd';g.fillText('BIG HONEY',640,132,640);g.fillStyle='#ffc53a';g.font='600 50px Fredoka,sans-serif';g.fillText('The sticky one. Since Tuesday.',640,236,620);
     g.globalCompositeOperation='destination-out';const e=rng(4);for(let i=0;i<260;i++){g.fillStyle=`rgba(0,0,0,${.1+e()*.5})`;g.beginPath();g.ellipse(e()*w,e()*h,3+e()*26,2+e()*7,e()*3,0,7);g.fill()}g.globalCompositeOperation='source-over'};go();document.fonts?.load?.('60px "Lilita One"').then(()=>{go();ad.needsUpdate=true}).catch(()=>{})});
   const nm=fB.normalMap?.clone();if(nm){nm.repeat.multiply(new THREE.Vector2(11,3.44));nm.needsUpdate=true}const p=mesh(new THREE.PlaneGeometry(11,3.44),new THREE.MeshStandardMaterial({map:ad,transparent:true,opacity:.9,roughness:.85,normalMap:nm||null,polygonOffset:true,polygonOffsetFactor:-2,depthWrite:false}),0,2.5,33.985,0,PI);p.castShadow=false;L.group.add(p)}
  // ---- Neighbourhood beyond the fences, hills
  [[0xffd9a0,0xc9573d,C.teal,[[-17,41,.1],[45,3,H],[-46,-14,H],[8,-30,0],[47,33,-.1],[-62,30,0]]],[0xbfe0ea,0x4a6d92,C.coral,[[2,42,-.05],[-45,1,H],[46,-16,H],[-14,-31,.1],[-47,32,0],[65,30,.1]]],[0xf6c4b0,0x7a5a4c,C.navy,[[20,41,0],[27,-31,-.1],[-34,-31,.2],[63,0,H],[-64,-2,H],[-80,31,0]]]].forEach(([w,rf,d,p])=>p.forEach(([x,z,ry])=>L.add(farHouse(w,rf,d),x,-.05,z,{ry,s:1.05})));
  for(let i=0;i<13;i++){const a=i/13*6.283+.2,d=165+(i%3)*28,s=46+(i*17%5)*9,m=mesh(leaf(s,i,24),matte([0x8dbb58,0x7aab56,0xa2c766][i%3]),Math.cos(a)*d,-8,Math.sin(a)*d,0,0,0,[1.25,.55+(i%4)*.09,1]);m.castShadow=false;L.group.add(m)}
  {const w=group(...[0,1,2,3].map(i=>mesh(cyl(.35,.45,17,8),white,Math.cos(i*H+.78)*4,8.5,Math.sin(i*H+.78)*4)),mesh(lathe([[0,16],[3,16.3],[5.2,18],[5.4,23],[5.2,23.4],[0,27]],24),plastic(C.coral)),mesh(torus(5.5,.3,28),cream,0,18.2,0,H),mesh(torus(5.5,.3,28),cream,0,22.8,0,H),mesh(ball(.7,12),cream,0,27.2,0));L.add(w,-46,0,-52)}
  // ---- Live: sprinklers, chimney smoke, weather vane, washing line
  const jet=mat(0xdff6ff,{rough:.1,opacity:.5});L.sounds={sprinkler:[[-7,.3,8.6],[2.6,.3,-12.2]],water:[[-12,0,-13.5]]};
  for(const [x,y,z] of L.sounds.sprinkler){const h=group(...[0,1,2].flatMap(k=>[...Array(9)].map((_,i)=>{const d=.3+i*.27,a=k*2.094-i*.07;return mesh(ball(.05+i*.009,6),jet,Math.cos(a)*d,.3+d*1.05-d*d*.42,Math.sin(a)*d)})));h.traverse(m=>m.castShadow=false);const hb=(new THREE.Group()).add(h);h.updateMatrixWorld(true);
   L.add(group(mesh(cyl(.16,.2,.1,14),plastic(C.green)),mesh(cyl(.05,.06,.3,10),metal(C.gold),0,.18,0)),x,.05,z);const I=new THREE.InstancedMesh(h.children[4].geometry,jet,27);h.children.forEach((m,i)=>I.setMatrixAt(i,m.matrix));I.position.set(x,0,z);I.frustumCulled=false;L.live(I,(t)=>{I.rotation.y=t*2.6;I.scale.y=1+.06*Math.sin(t*21)})}
  const sm=new THREE.InstancedMesh(leaf(.5,2,12),mat(0xfff4e6,{rough:1,opacity:.75}),8),M=new THREE.Matrix4();sm.frustumCulled=false;L.live(sm,t=>{for(let i=0;i<8;i++){const k=(t*.13+i/8)%1,s=(.7+k*1.7)*Math.min(1,(1-k)*2.5)*Math.min(1,k*9);M.makeScale(s,s,s);M.setPosition(-15.8-k*k*3.4,12.1+k*5,-2.4+Math.sin(k*5+i)*.4);sm.setMatrixAt(i,M)}sm.instanceMatrix.needsUpdate=true});
  const vane=group(mesh(rbox(1.3,.06,.06,.02,1),metal(C.gold)),mesh(cone(.16,.34,10),metal(C.gold),.75,0,0,0,0,-H),mesh(extrude([[-.2,-.2],[.2,0],[-.2,.2]],.04,.01),metal(C.gold),-.65,0,0),mesh(leaf(.2,1,10),plastic(C.red),0,.3,0,0,0,0,[1.3,1,.6]));vane.position.set(-6.4,11.25,0);L.add(mesh(cyl(.04,.05,1.1,8),metal(C.gold)),-6.4,10.7,0);L.live(vane,t=>{vane.rotation.y=.7*Math.sin(t*.4)+.25*Math.sin(t*1.7)});
  for(const x of[-1.2,4.4])L.add(mesh(cyl(.06,.08,2.6,8),white),x,1.3,-11.6);L.add(mesh(tube([[-1.2,2.5,0],[1.6,2.32,0],[4.4,2.5,0]],.018,12),white),0,0,-11.6);
  [[-.5,C.red,.8],[.55,C.cream,.95],[1.7,C.sky,1],[2.85,C.amber,.9],[3.75,C.cream,.6]].forEach(([x,c,w],i)=>{const p=group(mesh(rbox(w,1.15,.035,.015,1),mat(c,{rough:.95}),0,-.57,0),mesh(rbox(.05,.12,.07,.02,1),plastic(C.wood),w*.35,0,0),mesh(rbox(.05,.12,.07,.02,1),plastic(C.wood),-w*.35,0,0));p.position.set(x,2.36,-11.6);L.live(p,t=>{p.rotation.x=.22*Math.sin(t*1.5+i*.8)+.1*Math.sin(t*3.1+i)})});
  // ---- Gameplay spots. yaw 0 looks toward -Z
  for(const [x,y,z,yaw] of[[-22,0,19.4,-1.5],[22.5,0,19,1.1],[-5,0,20.6,0],[9.2,0,11,1.3],[-15.2,0,12.2,-1.4],[-21,0,-8.6,-.9],[-6,0,-18.6,1.9],[21,0,-7,PI],[13.2,0,-18.9,1.5],[24.9,0,1,H],[-24.9,0,1.5,-H],[-9,.05,.8,.3],[8.6,.05,-1.2,2.6],[8,3.5,-3,H],
   [-33.6,0,8.4,-1.2],[-25,0,-18.4,-2.4],[-33.6,0,-6.4,PI*1.25],[25.4,0,-18.6,2.6],[33.8,0,-9,1.9],[33.4,0,19.6,1.9],[29,0,32.4,.9],[7,0,32.4,.3],[-22,0,32.2,-.5],[-26,.05,24,-2.4],[16,3.5,24,.8],[24,3.5,28.6,1]])L.spawn(x,y,z,yaw);
  L.pad(1.9,0,2.6,8.6,[0,0]);L.pad(-20.8,0,-12.4,8.4,[2,6]);L.pad(3.6,0,-18.4,7.4,[2.9,1.7]);L.pad(-30.4,0,-12.8,8.2,[0,7]);L.pad(29,0,21,7,[-4.4,3]);L.pad(-21.5,0,20.4,7,[-3.6,3]);
  L.shrine(-30.4,0,-17,0);L.shrine(10.4,7,0,0);L.shrine(3.1,-3,14.5,0);L.shrine(-28,3.5,26.4,0);L.shrine(31.2,0,-16.6,0);
  L.health(-14.2,3.5,1.6);L.health(18,.02,-15.5);L.health(14.4,.05,4.4);L.health(30.9,.05,26.6);L.health(-29.2,0,-8.6)}};
