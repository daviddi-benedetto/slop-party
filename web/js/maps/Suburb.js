// Suburb: a toy street at golden hour. Two whole houses to run through, a pool, a treehouse with a slide, a bus to climb.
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

export default {id:'Suburb',name:'Suburb',blurb:'Two houses, one pool, no quiet neighbours',bot:5,
 sky:{top:0x4a9be8,horizon:0xffe3bd,ground:0xa8b56c,sun:{az:-48,el:36,color:0xffdca6,intensity:3.3},fog:{color:0xffe2c4,near:60,far:260},ambient:1,clouds:.55},
 build(L){const S=L.surface,r=rng(7),white=plastic(C.white),cream=plastic(C.cream),wood=S('planks',0xc98a52),deck=S('planks',0xd9a066),grass=S('grass'),path=S('concrete',0xe9dcc4),asph=S('asphalt',0x7b8088),gl=glass(0x9fdcff,.3),fence=[],hedges=[];
  const V=(x,y,z,w,h,d,m,o={})=>L.box(x,y,z,w,h,d,m,{collide:false,...(Math.min(w,h,d)<.2?{r:0}:{}),...o});                                    // looks only
  // ---- Ground: grass with a hole for the pool, a street, paths
  L.floor(0,0,10.75,64,42.5,grass);L.floor(0,0,-24.25,64,15.5,grass);L.floor(-24.5,0,-13.5,15,6,grass);L.floor(12.5,0,-13.5,39,6,grass);
  const far=mesh(new THREE.RingGeometry(29,260,48,1).rotateX(-H),matte(0x86b34e),0,-.04,0);far.castShadow=false;L.group.add(far);
  const slab=(x,z,w,d,m,h=.03)=>V(x,h-.2,z,w,.2,d,m,{r:0});
  slab(0,14.5,190,6,asph);for(const z of[10.9,18.1])slab(0,z,190,1.3,path,.07);for(let x=-88;x<90;x+=4)if(Math.abs(x+2.6)>2.6)slab(x,14.5,1.7,.22,matte(0xfff3d6),.045);
  for(let i=0;i<5;i++)slab(-2.6,12.3+i*1.1,3,.6,matte(0xfff3d6),.047);
  slab(-12,8.3,2.4,4,path,.05);slab(12,8.3,3,4,path,.05);slab(0,1,3.6,19,path,.05);slab(-12,-8.4,13,3.2,deck,.05);slab(-3.5,-13,5,8.6,path,.045);slab(12,-8.5,2.4,5,path,.05);
  // ---- Walls with openings. ax 'x' runs along x at z=c; out = which side is outdoors. Openings: [centre, width, kind]
  const wall=(ax,c,a0,a1,y,h,ops,om,im,out,trim,acc)=>{
   const put=(a,b,y0,y1)=>{if(b-a<.02||y1-y0<.02)return;for(const [off,t,m] of[[-.1,.2,om],[-.25,.1,im]]){const mid=(a+b)/2,q=c+out*off,k=ax==='x'?L.box(mid,y0,q,b-a,y1-y0,t,m,{r:0}):L.box(q,y0,mid,t,y1-y0,b-a,m,{r:0}),u=k.geometry.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)+mid,u.getY(i)+y0)}};
   const P=(a,yy,w,hh,t,m,off=-.15,o={})=>ax==='x'?V(a,yy,c+out*off,w,hh,t,m,o):V(c+out*off,yy,a,t,hh,w,m,o);
   const panel=(a,b,t)=>{if(b-a<.25||t<.2)return;const h2=Math.min(.95,t-.02),m=(a+b)/2;P(m,y,b-a,h2,.03,trim,-.31);P(m,y,b-a,.2,.05,trim,-.32);if(t>1.2)P(m,y+h2,b-a,.09,.07,trim,-.325)};   // white panelling indoors
   let at=a0;for(const [m,w,k] of[...ops].sort((p,q)=>p[0]-q[0])){const lo=y+({w:1,o:.4}[k]||0),hi=y+({w:2.5,o:2.6,d:2.55,p:2.75}[k]),a=m-w/2,b=m+w/2;put(at,a,y,y+h);panel(at,a,h);put(a,b,y,lo);put(a,b,hi,y+h);panel(a,b,lo-y);at=b;
    for(const s of[-1,1])P(m+s*(w/2+.02),lo,.16,hi-lo+.06,.44,trim);P(m,hi-.06,w+.5,.2,.5,trim);if(lo>y)P(m,lo-.1,w+.4,.14,.56,trim);
    if(k==='w'){P(m,lo,w,hi-lo,.05,gl,-.15,{shadow:false});P(m,lo,.08,hi-lo,.1,trim);P(m,(lo+hi)/2-.04,w,.08,.1,trim);ax==='x'?L.block(m,lo,c-out*.15,w,hi-lo,.3):L.block(c-out*.15,lo,m,.3,hi-lo,w);
     for(const s of[-1,1]){P(m+s*(w/2+.42),lo-.04,.62,hi-lo+.1,.09,acc,.05);for(let i=0;i<5;i++)P(m+s*(w/2+.42),lo+.14+i*.26,.44,.12,.05,acc,.1)}
     P(m,lo-.42,w+.1,.3,.36,plastic(C.wood),.2);for(let i=0;i<6;i++){const p=m-w/2+.15+i*(w-.3)/5,f=mesh(leaf(.17,i,8),i%3?matte([C.red,C.yellow][i%2]):matte(LEAF[1]));ax==='x'?f.position.set(p,lo-.05,c+out*.22):f.position.set(c+out*.22,lo-.05,p);L.group.add(f)}}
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
  A(bus(),-10.5,.03,15.6,0,false);L.block(-10.5,0,15.6,9.4,3.15,2.6);A(creamTruck(),11.4,.03,15.9,PI,false);L.block(12.1,0,15.9,3.7,2.9,2.3);L.block(9.65,0,15.9,1.6,2,2.2);
  const cars=[[4.6,12.7,0,C.blue],[19,12.8,.12,C.red],[-20.3,12.7,PI,C.lime],[-40,13,0,C.coral],[38,16,PI,C.teal],[52,13,0,C.amber]];for(const [x,z,ry,c] of cars){L.add(car(c),x,.03,z,{ry});if(Math.abs(x)<24){L.block(x,0,z,4.3,1.08,1.9,ry);L.block(x-.1,0,z,1.9,1.72,1.5,ry)}}
  // ---- Edges: tall smooth fences to wall run on; the street ends at a striped barrier and runs on to the hills
  const fA=S('planks',0xfff0cf,{scale:.62}),fB=S('brick',0xd98d6c),cap2=(x,y,z,w,d,m)=>V(x,y,z,w,.24,d,m,{r:.08});
  L.box(0,0,20.3,47,4.8,.6,fB,{r:.02});cap2(0,4.8,20.3,47.4,.95,cream);for(let x=-22;x<23;x+=5.5){V(x,0,20.75,1,5.2,.7,fB,{r:.02});V(x,5.2,20.6,1.2,.3,1.2,cream,{r:.1});L.add(mesh(ball(.42,16),cream),x,5.85,20.6)}
  L.box(0,0,-20.3,47,4.8,.4,fA,{r:.02});cap2(0,4.8,-20.3,47.2,.7,white);for(const s of[-1,1]){L.box(s*23.2,0,-5.1,.4,5,30.8,fA,{r:.02});cap2(s*23.2,5,-5.1,.7,31,white);L.box(s*23.2,0,19.3,.4,5,2.2,fA,{r:.02});cap2(s*23.2,5,19.3,.7,2.4,white);for(let z=-20;z<11;z+=3.4)V(s*23.45,0,z,.5,5.5,.4,white);
   const hz=S('hazard',0xffffff);L.box(s*23.2,.5,14.3,.36,.7,7.4,hz,{r:.06});L.box(s*23.2,1.45,14.3,.36,.4,7.4,white,{r:.06});for(const z of[11.2,14.3,17.4]){L.box(s*23.2,0,z,.6,2,.5,plastic(C.orange),{r:.08});L.add(mesh(ball(.2,12),glow(0xffa030,1.4)),s*23.2,2.15,z)}
   L.block(s*23.6,0,0,1,25,43)}L.block(0,0,20.8,48,25,1);L.block(0,0,-20.8,48,25,1);for(let x=-22;x<23;x+=3.4)V(x,0,-20.55,.4,5.3,.5,white);
  // ---- Planting, pickets, street furniture (instanced)
  const pick=(x0,x1,z)=>{const n=Math.round((x1-x0)/2),st=(x1-x0)/n;for(let i=0;i<n;i++)fence.push([x0+st*(i+.5),0,z,0,1]);L.block((x0+x1)/2,0,z,x1-x0,1.02,.16)};pick(-19,-14,10);pick(-10,-4,10);pick(4,9.5,10);pick(14.5,19,10);
  const pk=group(...[0,1,2,3,4].map(i=>mesh(extrude([[-.12,0],[.12,0],[.12,.86],[0,1],[-.12,.86]],.03,.015,1),white,-.8+i*.4,.05,0)),mesh(rbox(2,.1,.05,.02,1),white,0,.32,-.04),mesh(rbox(2,.1,.05,.02,1),white,0,.72,-.04));L.scatter(pk,fence);
  const hedge=(x,z,w,d,h=1.3)=>{L.block(x,0,z,w,h,d);V(x,0,z,w-.25,h-.15,d-.25,matte(0x4f8f3c),{r:.2});const a=w>d,l=a?w:d,n=Math.ceil(l/.62);for(let i=0;i<n;i++)for(const y of[.45,h-.38]){const k=-l/2+(i+.5)*l/n;hedges.push([x+(a?k:0),y,z+(a?0:k),r()*6,.95+r()*.2])}};
  hedge(-20.6,8.2,2,1.1);hedge(20.6,8.2,2,1.1);hedge(-2.4,-10.6,3.6,1);hedge(3,-9.8,1,2.6);hedge(-1.9,5.2,1,3);hedge(13.4,-10.8,3.2,1);hedge(-20.8,-17.6,1.1,3);
  L.scatter(group(mesh(leaf(.62,3,18),matte(LEAF[0]))),hedges);
  const T=[[-17.5,8.4,.9],[6,-18.6,.75],[-5.4,19,.85],[5.6,19,.8],[20.6,-10,.9],[-21,1.6,.7],[18.6,8.3,.85]];T.forEach(([x,z,s])=>L.block(x,0,z,.45*s,3,.45*s));
  const back=[],pop=[],fl=[];for(let i=0;i<70;i++){const a=r()*6.283,d=31+r()*42,x=Math.cos(a)*d*1.15,z=Math.sin(a)*d;if(Math.abs(z-14.5)<6||Math.abs(z)<24&&Math.abs(x)<27)continue;(i%4?back:pop).push([x,-.05,z,r()*6,1.1+r()*.9])}for(let i=0;i<115;i++){const a=r()*6.283,d=88+r()*85;back.push([Math.cos(a)*d,1+(d-88)*.1,Math.sin(a)*d,r()*6,1.8+r()*1.6])}
  L.scatter(tree(1),T.map(([x,z,s])=>[x,0,z,x,s]));L.scatter(tree(6,0),back);L.scatter(poplar(),pop);
  for(const [x0,x1,z] of[[-18.6,-13.4,6.75],[13.8,18.4,-9.4],[-10.4,-5.6,6.7],[14,18.6,9.3]])for(let x=x0;x<x1;x+=.36)fl.push([x,0,z+r()*.5-.25,r()*6,.8+r()*.5]);
  [C.red,C.yellow,C.pink].forEach((c,k)=>L.scatter(group(mesh(cyl(.02,.02,.34,5),matte(0x4f8f3c),0,.17,0),mesh(leaf(.12,k,7),matte(0x5fa03a),0,.08,0),mesh(leaf(.11,k+3,8),plastic(c),0,.38,0,0,0,0,[1,.6,1]),mesh(ball(.045,6),plastic(C.amber),0,.45,0)),fl.filter((_,i)=>i%3===k)));
  L.scatter(lamp(),[[-15.5,0,18.3,H,1],[0,0,18.3,H,1],[15.5,0,18.3,H,1],[-6.5,0,10.8,-H,1],[8,0,10.8,-H,1]]);for(const [x,z] of[[-15.5,18.3],[0,18.3],[15.5,18.3],[-6.5,10.8],[8,10.8]])L.block(x,0,z,.24,4,.24);
  for(const [x,z] of[[-13.4,10.4],[14,10.4]])L.add(mailbox(),x,0,z,{ry:PI});L.add(hydrant(),2.2,.05,18.2,{collide:'box'});L.add(hydrant(),-22,.05,10.4,{collide:'box'});
  // climbing roses on the fences, wild grass and daisies along every edge, and an old painted advert on the bricks
  {const q=rng(31),A=[],B=[],D=[],g=(k,...a)=>ivy(q,...a).forEach((p,i)=>(i%4?A:k?B:D).push(p));
   for(const[x,w]of[[-20,3.4],[-8.2,3],[14.6,4.4],[21,3]])g(0,x-w/2,19.98,x+w/2,19.98,.05,4.6,PI,w*13|0);for(const[x,w]of[[-20,3.6],[-5,4],[2.6,3],[13.6,3],[21.4,2.6]])g(1,x-w/2,-20.08,x+w/2,-20.08,.05,4.4,0,w*12|0);for(const s of[-1,1])for(const z of[-17,-6,5])g(s>0,s*22.98,z-2,s*22.98,z+2,.05,4.5,-s*H,44);
   L.scatter(ivyProto(),A);L.scatter(ivyProto(0xe8574a),B);L.scatter(ivyProto(0xffc53a),D);
   const T=[];for(let i=0;i<150;i++)T.push([-22.6+q()*45,0,i%2?19.75-q()*.75:-19.85+q()*1.1,q()*6,.75+q()*.7]);for(let i=0;i<90;i++)T.push([(i%2?1:-1)*(22.75-q()*1),0,-19+q()*28,q()*6,.75+q()*.7]);for(let i=0;i<70;i++){const x=-4+q()*8.6,z=-18.5+q()*8;if(Math.abs(x+3.5)>2.7)T.push([x,0,z,q()*6,.6+q()*.5])}
   for(let i=0;i<60;i++)T.push([(i%2?1:-1)*(2.1+q()*2.4),0,.2+q()*8,q()*6,.6+q()*.5]);
   L.scatter(tuft(),T.filter((_,i)=>i%3===0));L.scatter(tuft(0xfffaf0),T.filter((_,i)=>i%3===1));L.scatter(tuft(C.yellow),T.filter((_,i)=>i%6===2));L.scatter(tuft(C.pink),T.filter((_,i)=>i%6===5));
   const ad=canvasTex(1024,320,(g,w,h)=>{const go=()=>{g.clearRect(0,0,w,h);g.fillStyle='#2c7f86';g.beginPath();g.roundRect(8,8,w-16,h-16,30);g.fill();g.strokeStyle='#ffe9bd';g.lineWidth=9;g.beginPath();g.roundRect(26,26,w-52,h-52,20);g.stroke();
     g.fillStyle='#ffb52e';g.beginPath();g.roundRect(70,92,190,170,44);g.fill();g.fillStyle='#ffe9bd';g.beginPath();g.roundRect(60,70,210,44,18);g.fill();g.fillStyle='#8a4a1e';g.beginPath();for(let i=0;i<6;i++)g.lineTo(165+Math.cos(i*1.047)*46,182+Math.sin(i*1.047)*46);g.fill();g.fillStyle='#ffd98a';g.beginPath();g.ellipse(100,180,11,44,0,0,7);g.fill();
     g.textAlign='center';g.textBaseline='middle';g.fillStyle='#16444a';g.font='134px "Lilita One",sans-serif';g.fillText('BIG HONEY',648,140,640);g.fillStyle='#ffe9bd';g.fillText('BIG HONEY',640,132,640);g.fillStyle='#ffc53a';g.font='600 50px Fredoka,sans-serif';g.fillText('The sticky one. Since Tuesday.',640,236,620);
     g.globalCompositeOperation='destination-out';const e=rng(4);for(let i=0;i<260;i++){g.fillStyle=`rgba(0,0,0,${.1+e()*.5})`;g.beginPath();g.ellipse(e()*w,e()*h,3+e()*26,2+e()*7,e()*3,0,7);g.fill()}g.globalCompositeOperation='source-over'};go();document.fonts?.load?.('60px "Lilita One"').then(()=>{go();ad.needsUpdate=true}).catch(()=>{})});
   const nm=fB.normalMap?.clone();if(nm){nm.repeat.multiply(new THREE.Vector2(11,3.44));nm.needsUpdate=true}const p=mesh(new THREE.PlaneGeometry(11,3.44),new THREE.MeshStandardMaterial({map:ad,transparent:true,opacity:.9,roughness:.85,normalMap:nm||null,polygonOffset:true,polygonOffsetFactor:-2,depthWrite:false}),.2,2.5,19.985,0,PI);p.castShadow=false;L.group.add(p)}
  // ---- Neighbourhood beyond the fences, hills
  [[0xffd9a0,0xc9573d,C.teal,[[-17,28.5,.1],[31,3,H],[-34,-14,H],[8,-30,0],[44,28,-.1],[-58,29,0]]],[0xbfe0ea,0x4a6d92,C.coral,[[0,29,-.05],[-33,1,H],[34,-16,H],[-14,-31,.1],[-42,28,0],[62,29,.1]]],[0xf6c4b0,0x7a5a4c,C.navy,[[17,28.5,0],[26,-31,-.1],[-36,-32,.4],[60,0,H],[-60,-2,H],[-78,30,0]]]].forEach(([w,rf,d,p])=>p.forEach(([x,z,ry])=>L.add(farHouse(w,rf,d),x,-.05,z,{ry,s:1.05})));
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
  for(const [x,y,z,yaw] of[[-21,0,18.4,-1.5],[21,0,18.4,1.1],[-3.5,0,18.6,0],[8,0,12.2,1.3],[-15.2,0,12.4,-1.4],[-21,0,-8.6,-.9],[-6,0,-18.6,1.9],[21.4,0,-7,PI],[13.2,0,-18.9,1.5],[2.5,0,-6.2,PI*.85],[-3.4,0,.4,PI],[-9,.05,.8,.3],[8.6,.05,-1.2,2.6],[-8,3.5,-3,-H],[8,3.5,-3,H],[21,0,3,0]])L.spawn(x,y,z,yaw);
  L.pad(1.9,0,2.6,8.6,[0,0]);L.pad(-20.8,0,-12.4,8.4,[2,6]);L.pad(20.8,0,16.4,8.6,[-3,-8]);L.pad(3.6,0,-18.4,7.4,[2.9,1.7]);
  L.shrine(-4.3,0,-17.6,0);L.shrine(10.4,7,0,0);L.shrine(-1,0,14.6,0);
  L.health(-14.2,3.5,1.6);L.health(18,.02,-15.5);L.health(14.4,.05,4.4)}};
