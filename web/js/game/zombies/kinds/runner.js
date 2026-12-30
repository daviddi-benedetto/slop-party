// "Sugar rush": a thin party guest wired on sweets, with somebody's lolly stuck in the hair. Fast from the first step; in the last metres it zigzags, so you have to lead your shots or wait for it.
// Also exports the modelling helpers of the three freaks (runner, bouncer, gassy).
import {G,bus} from '../state.js';
/** kit.js with cheaper round things: forty of them have to walk at once. */
export const lite=k=>{const T=k.THREE,of=(r,L)=>L[r<.05?0:r<.1?1:r<.2?2:3];return{...k,torus:(R,r,n=14)=>new T.TorusGeometry(R,r,r<.026?4:5,Math.max(8,n*.8|0)),cap:(r,l)=>new T.CapsuleGeometry(r,l,2,of(r,[6,8,9,12])),
 ball:r=>new T.SphereGeometry(r,of(r,[6,8,10,16]),of(r,[5,5,7,10])),rbox:(w,h,d,r)=>k.rbox(w,h,d,r,1),tube:(p,r=.01,n=24)=>new T.TubeGeometry(new T.CatmullRomCurve3(p.map(a=>new T.Vector3(...a))),n,r,4)}};
/** A lumpy ring of wool lying flat. */
export const woolRing=(k,R,r,n=6)=>{const g=new k.THREE.TorusGeometry(R,r,5,n*3).rotateX(Math.PI/2),P=g.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),z=P.getZ(i),l=1+.17*Math.abs(Math.sin(Math.atan2(z,x)*n/2))-.05;P.setXYZ(i,x*l,P.getY(i)*l,z*l)}g.computeVertexNormals();return g};
/** A soft turned shape through [[radius,y],…]: smooth outline, sx/sz squash it, f(v) may bend it. No seam. */
export function soft(k,pts,{sx=1,sz=1,n=20,seg=16,f}={}){n=Math.max(8,n*.75|0);seg=Math.max(2,seg*.7|0);const T=k.THREE,c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(p[0],p[1],0)),false,'centripetal'),g=new T.LatheGeometry(c.getPoints(seg).map(p=>new T.Vector2(Math.max(p.x,.0001),p.y)),n),P=g.attributes.position,v=new T.Vector3();
 for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);v.x*=sx;v.z*=sz;f?.(v);P.setXYZ(i,v.x,v.y,v.z)}g.computeVertexNormals();const N=g.attributes.normal,L=n*(seg+1);
 for(let i=0;i<=seg;i++){const a=i,b=L+i;v.set(N.getX(a)+N.getX(b),N.getY(a)+N.getY(b),N.getZ(a)+N.getZ(b)).normalize();N.setXYZ(a,v.x,v.y,v.z);N.setXYZ(b,v.x,v.y,v.z)}return g}
/** The same outline cut into coloured bands: [[color,y0,y1],…] of matte cloth.  */
export function bands(k,pts,list,o={}){const T=k.THREE,c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(p[0],p[1],0)),false,'centripetal').getPoints(60);
 return k.group(list.map(([col,a,b])=>{const at=y=>{let i=1;while(i<c.length-1&&c[i].y<y)i++;const A=c[i-1],B=c[i];return[A.x+(B.x-A.x)*Math.min(1,Math.max(0,(y-A.y)/((B.y-A.y)||1))),y]},q=[at(a),at((a+b)/2),at(b)];return k.mesh(soft(k,q,{...o,seg:o.seg||2}),k.matte(col))}))}
/** A thick tapering tube through points: hair, horns, tails. R(t) = radius from root 0 to tip 1. */
export function taper(k,pts,R,n=12,r=8){const T=k.THREE,c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),g=new T.TubeGeometry(c,n,1,r),P=g.attributes.position,v=new T.Vector3(),q=new T.Vector3();
 for(let i=0;i<P.count;i++){const t=(i/(r+1)|0)/n;c.getPointAt(t,q);v.fromBufferAttribute(P,i).sub(q).multiplyScalar(R(t)).add(q);P.setXYZ(i,v.x,v.y,v.z)}g.computeVertexNormals();return g}
/** Joints: J(name,x,y,z,meshes,on) makes a part and hangs it on the root or on another part. */
export function joints(k){const root=k.group(),parts={};return{root,parts,J(n,x,y,z,kids,on){const p=parts[n]=k.group(kids);p.position.set(x,y,z);if(on){p.userData.on=on;parts[on].add(p)}else root.add(p);return p}}}
/** Glowing amber eye in a dark socket, looking toward -Z. */
export const eye=(k,x,y,z,r,ry=0)=>{const g=k.group(k.mesh(k.torus(r*1.12,r*.34,16),k.matte(0x5b4668)),k.mesh(k.ball(r,14),k.glow(0xffb52e,2.6),0,0,.2*r,0,0,0,[1,1,.75]),k.mesh(k.ball(r*.34,8),k.matte(0x2a1a10),r*.12,-r*.08,-r*.6));g.position.set(x,y,z);g.rotation.y=ry;return g};
/** A row of big stitches along +X, n crosses over length w. */
export const stitches=(k,w,n,s=.03,c=0x2e333d)=>k.group([...Array(n).keys()].map(i=>k.mesh(k.cap(s*.22,s*1.5,6),k.matte(c),(i/(n-1||1)-.5)*w,0,0,0,0,(i%2?.35:-.35))));
/** Move a group and hand it back. */
export const at=(o,x,y,z,rx=0,ry=0,rz=0)=>{o.position.set(x,y,z);o.rotation.set(rx,ry,rz);return o};
/** Stuffing: a few soft tufts around a point. */
export const stuffing=(k,r,n=4,c=0xfff1d6)=>k.group([...Array(n).keys()].map(i=>k.mesh(k.ball(r*(.55+.3*(i*7%3)/2),8),k.matte(c),Math.cos(i*2.4)*r*.8,Math.sin(i*2.4)*r*.8,-(i%2)*r*.35)));

const SKIN=0xa9cf86,PINK=0xe0567f,CREAM=0xfff1d6,TEAL=0x23808a,HAIR=0xe8742a;
export default {id:'runner',name:'Sugar rush',hp:.6,damage:.7,tickets:1,speed:[8.5,10.4],height:1.6,radius:.33,reach:1.45,swing:.6,first:3,weight:n=>n<3?0:Math.min(.7,.22+.045*(n-3)),looks:1,
 build(kit){const k=lite(kit),{root,parts,J}=joints(k),m=k.mesh,skin=k.matte(SKIN);
  // thin body, bent forward like a sprinter, in a striped shirt that is too small
  const chest=[[.001,-.03],[.085,-.02],[.1,.06],[.095,.16],[.125,.3],[.135,.4],[.09,.49],[.05,.52]],lean={sz:.8,n:20,f:v=>{v.z-=v.y*v.y*.42}},st=[];for(let i=0;i<8;i++)st.push([i%2?CREAM:PINK,.09+i*.053,.09+(i+1)*.053]);
  J('body',0,.8,0,[bands(k,chest,[[SKIN,-.03,.09],...st,[SKIN,.505,.52]],{...lean,n:14}),m(k.torus(.062,.02,18),k.matte(PINK),0,.5,-.105,1.25),
   m(k.ball(.05,10),k.matte(0x7fa85f),.07,.22,-.1,0,0,0,[1,1.2,.5]),at(stuffing(k,.03,4),.07,.22,-.13),
   ...[...Array(9).keys()].map(i=>{const a=i/9*6.28;return m(k.ball(.021,8),k.plastic([0xffd84a,0xff7fb6,0x4db8ff,0x9bd63c][i%4]),Math.sin(a)*.1,.475-Math.cos(a)*.045-.01,-.115-Math.cos(a)*.085)})]);
  // tall soft head: too many sweets, not enough sleep
  const face=[[.001,-.03],[.055,-.02],[.105,.04],[.128,.12],[.125,.2],[.1,.28],[.055,.33],[.001,.345]];
  J('head',0,.5,-.13,[m(soft(k,face,{sz:.95,n:22,seg:18,f:v=>{if(v.y<.1&&v.z<0)v.z*=1.12}}),skin),eye(k,-.055,.2,-.108,.045,.28),eye(k,.058,.19,-.108,.031,-.28),m(k.ball(.024,10),k.matte(0xc2768c),.004,.145,-.133),
   m(k.ball(.014,6),skin,-.13,.15,0),m(k.ball(.032,10),skin,-.128,.15,.01,0,0,0,[.6,1.1,1]),m(k.ball(.032,10),skin,.128,.15,.01,0,0,0,[.6,1.1,1]),
   // the grin: sugar smeared all around, crooked teeth, a tongue blue from sweets
   m(k.ball(.08,16),k.matte(0xff8fb4),0,.072,-.073,0,0,.06,[1.12,.62,.72]),m(k.ball(.066,16),k.matte(0x4a1226),0,.072,-.09,0,0,.06,[1.12,.6,.72]),
   ...[-.048,-.017,.02,.05].map((x,i)=>m(k.rbox(.026,i===1?.034:.024,.016,.007,2),k.plastic(i===2?0xffd84a:CREAM),x,.094-(i===1?.006:0),-.128+Math.abs(x)*.35,0,-x*5,(i-1.5)*.12)),
   m(k.rbox(.026,.024,.016,.007,2),k.plastic(CREAM),-.02,.045,-.13,0,0,.1),m(k.cap(.023,.05,8),k.plastic(0x3f8fe0),.03,.04,-.125,-.35,0,.2,[1,1,.6]),
   // hair blown up by the sugar: fat soft locks, all swept back
   ...[[-.075,.24,.0,-.15,.36,.02,-.17,.44,.11,.06],[-.03,.29,-.03,-.075,.45,-.02,-.08,.54,.09,.07],[.05,.28,-.02,.09,.42,.0,.12,.5,.1,.066],[.09,.22,.02,.17,.31,.05,.21,.37,.14,.055],[-.03,.26,.06,-.06,.38,.14,-.07,.41,.25,.064],[.055,.22,.07,.08,.3,.16,.09,.33,.26,.056],[0,.16,.09,-.01,.22,.17,-.02,.21,.25,.05]].map(([x,y,z,a,b,c,d,e,f,r])=>k.group(m(taper(k,[[x,y,z],[a,b,c],[d,e,f]],t=>r*(1-t*t*.5),6,8),k.matte(HAIR)),m(k.ball(r*.5,8),k.matte(HAIR),d,e,f)))],'body');
  // the lolly, big enough to read from across the hall
  const sw=[];for(let i=0;i<=26;i++){const a=i*.55,r=.012+.1*i/26;sw.push([Math.cos(a)*r,Math.sin(a)*r,0])}
  const disc=[m(k.cyl(.122,.122,.045,20),k.plastic(CREAM),0,.2,0,Math.PI/2),m(k.torus(.12,.024,20),k.plastic(0xef4b3f),0,.2,0),m(k.tube(sw,.014,40),k.plastic(0xef4b3f),0,.2,-.022),m(k.tube(sw,.014,40),k.plastic(0xef4b3f),0,.2,.022,0,Math.PI),m(k.cap(.013,.26,8),k.matte(0xfafafa),0,-.01,0)];
  J('lolly',.1,.31,.01,disc,'head').rotation.set(.1,.25,-.55);
  // long arms with big sticky hands
  for(const[s,n]of[[-1,'armL'],[1,'armR']])J(n,s*.15,.42,-.075,[m(k.ball(.058,12),k.matte(PINK),0,0,0),m(soft(k,[[.05,-.13],[.054,-.06],[.05,.01]],{n:14,seg:6}),k.matte(PINK)),m(k.torus(.05,.012,14),k.matte(CREAM),0,-.13,0,Math.PI/2),m(k.cap(.03,.4,10),skin,0,-.3,0),m(k.ball(.036,10),skin,0,-.29,.004),
    m(k.ball(.05,12),skin,0,-.56,0,0,0,0,[.8,1.1,1]),...[-.034,0,.034].map(z=>m(k.cap(.017,.06,8),skin,-s*.008,-.635,z,z*-7)),m(k.cap(.017,.045,8),skin,-s*.02,-.57,-.055,-.9),m(k.ball(.024,8),k.plastic(s<0?0xff7fb6:0x4db8ff),-s*.035,-.575,.01)],'body');
  // long legs: wide shorts, one sneaker lost, only a striped sock left
  for(const[s,n]of[[-1,'legL'],[1,'legR']]){const q=[m(soft(k,[[.1,-.27],[.098,-.2],[.088,-.05],[.05,.03],[.001,.04]],{n:16,seg:8}),k.matte(TEAL)),m(k.torus(.098,.013,18),k.matte(CREAM),0,-.27,0,Math.PI/2),m(k.cap(.038,.4,10),skin,0,-.46,0),m(k.ball(.047,10),skin,0,-.44,-.008)];
   if(s<0)q.push(m(k.rbox(.125,.045,.29,.022),k.plastic(0xfafafa),0,-.777,-.05),m(soft(k,[[.001,.1],[.045,.095],[.058,.05],[.062,0]],{sz:2,n:16,seg:8,f:v=>{if(v.z<0)v.y*=1+v.z*3.4}}),k.plastic(0xef4b3f),0,-.758,-.045),m(k.torus(.046,.018,14),k.matte(CREAM),0,-.655,.01,Math.PI/2),...[0,1].map(i=>m(k.cap(.009,.05,6),k.matte(CREAM),0,-.69-i*.022,-.085-i*.04,0,0,Math.PI/2)));
   else q.push(bands(k,[[.04,-.8],[.05,-.77],[.047,-.7],[.045,-.62],[.05,-.54]],[0,1,2,3,4].map(i=>[i%2?PINK:CREAM,-.8+i*.052,-.748+i*.052]),{n:14}),m(k.cap(.05,.11,12),k.matte(CREAM),0,-.752,-.06,Math.PI/2,0,0,[1,1,.85]),m(k.ball(.049,10),k.matte(PINK),0,-.752,-.13),m(k.ball(.021,8),skin,.022,-.742,-.172));
   J(n,s*.08,.8,0,q)}
  return{root,parts}},
 /** Arms thrown back, chin first, never still. The bite is left to horde.js. */
 pose(P,s){if(s.dead>=0||s.rise>=0||s.climb>=0)return;const w=s.step||0,j=Math.sin(s.t*31+s.seed*50)*.04,fast=Math.min(1,(s.speed||0)/6);P.body.r.x-=.1+.26*fast;P.head.r.x+=.2*fast+j;P.head.r.z+=Math.sin(s.t*9+s.seed*9)*.16;if(P.lolly){P.lolly.r.z+=Math.sin(w*2)*.12+j;P.lolly.r.x-=.12*fast}
  if(!(s.attack>=0)&&fast>.3){P.armL.r.x=-1.25+Math.sin(w)*.75;P.armR.r.x=-1.25-Math.sin(w)*.75;P.armL.r.z=-.5-Math.sin(w*2)*.25;P.armR.r.z=.5-Math.sin(w*2)*.25}},
 born(z){z.zig=Math.random()<.5?-1:1;z.zigT=.2},
 /** Far away the normal hunt. From 7.5 to 2.2 m it runs in a zigzag, with a small hop at every turn; then the normal bite. */
 think(z,dt,A){const t=A.target(z);if(!t||z.crawl||z.attack>=0||z.stun>0||!z.onGround&&z.airT>.4)return false;const x=t.pos.x-z.pos.x,q=t.pos.z-z.pos.z,d=Math.hypot(x,q);if(d>7.5||d<2.2||Math.abs(t.pos.y-z.pos.y)>1.2)return false;if((z.seeT=(z.seeT||0)-dt)<=0){z.seeT=.2;z.clear=!!G.nav?.walk(z.pos,t.pos)}if(!z.clear)return false;
  const v=A.pace(z)*1.06,side=1.05-.5*(d<4),go=s=>{const l=Math.hypot(1,side);z.dx=(x/d-q/d*side*s)/l;z.dz=(q/d+x/d*side*s)/l};go(z.zig);
  if(z.onGround&&((z.zigT-=dt)<=0||wall(z,z.dx,z.dz))){z.zig=-z.zig;z.zigT=.3+Math.random()*.22;go(z.zig);z.vx=z.vel.x=z.dx*v*(1-(z.status.frost||0));z.vz=z.vel.z=z.dz*v*(1-(z.status.frost||0));z.vel.y=1.7;bus.emit('z:zig',{v:z})}
  A.go(z,dt,z.dx,z.dz,v,9,false);return true}};
let ray=null;
/** Is a wall close on the way (x,q)? */
function wall(z,x,q){ray||={o:z.pos.clone(),d:z.pos.clone()};ray.o.set(z.pos.x,z.pos.y+.6,z.pos.z);ray.d.set(x,0,q);return!!G.world.ray(ray.o,ray.d,.9)}
