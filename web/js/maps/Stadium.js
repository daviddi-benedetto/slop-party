// Stadium: a wooden toy football ground. Pitch (0 m), spectator ring (3.5 m), gantry and goal towers (7 m). The two halves mirror by half a turn.
import {THREE,C,mat,plastic,matte,glow,mesh,rbox,cyl,ball,cone,lathe,extrude,star,torus,group,canvasTex} from './lean.js';
import {bus} from '../util.js';
import {G} from '../game/state.js';
const PI=Math.PI,X=23,Z=20.5,IX=18.5,IZ=16,R=3.5,T=7;           // outer edge, inner edge of the ring, ring height, top height
let hype=0,redraw=null;                                          // the crowd and the scoreboard answer what happens in the match
bus.on('ko',()=>{hype=Math.min(1.6,hype+1);redraw?.()});bus.on('matchpoint',()=>{hype=1.4});bus.on('matchend',()=>{hype=3;redraw?.()});bus.on('countdown',e=>{if(e?.n===0){hype=1.2;redraw?.()}});bus.on('spawn',()=>redraw?.());

/** Puffy inflatable arch in the x-y plane: fat stitched cushions, two colours. */
function arch(w,h,r,a,b,n=14){const g=group(),c=new THREE.CatmullRomCurve3(Array.from({length:25},(_,i)=>{const t=PI*i/24;return new THREE.Vector3(-Math.cos(t)*w,Math.pow(Math.sin(t),.8)*h,0)}));
 for(let i=0;i<n;i++){const S=8,Q=16,P=[],I=[];for(let s=0;s<=S;s++){const u=(i+s/S)/n,p=c.getPointAt(u),t=c.getTangentAt(u),k=r*(.8+.2*Math.pow(Math.sin(PI*s/S),.45));
   for(let q=0;q<=Q;q++){const f=q/Q*2*PI;P.push(p.x-t.y*Math.cos(f)*k,p.y+t.x*Math.cos(f)*k,Math.sin(f)*k);if(s<S&&q<Q){const o=s*(Q+1)+q;I.push(o,o+1,o+Q+1,o+1,o+Q+2,o+Q+1)}}}
  const m=new THREE.BufferGeometry();m.setAttribute('position',new THREE.Float32BufferAttribute(P,3));m.setIndex(I);m.computeVertexNormals();g.add(mesh(m,i%2?a:b))}return g}
/** Toy arch block: a plank with a round bite out of the bottom, lying across a doorway. */
function archBlock(w,h,d,m){const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(-w/2,h);s.lineTo(w/2,h);s.lineTo(w/2,0);s.lineTo(w/2-.15,0);s.absellipse(0,0,w/2-.15,h-.22,0,PI,false);s.closePath();return mesh(extrude(s,d-.08,.04,2),m)}

export default {id:'Stadium',name:'Toybox Stadium',blurb:'Sprint the ring. Hear the crowd.',bot:5,
 sky:{top:0x3f97e0,horizon:0xffe3bd,ground:0x86a858,sun:{az:38,el:36,color:0xffdfae,intensity:3.1},fog:{color:0xf6e2c4,near:70,far:330},ambient:1,clouds:.45},
 build(L){
  const S=L.surface,deck=S('planks',0xe2b070),deckD=S('planks',0xb97b46),wood=S('woodboard',0xd99a56),dark=S('woodboard',0x8a5230),cream=S('woodboard',0xfff1d6),paint=c=>S('woodboard',c),line=matte(0xfff6e4),
   both=f=>{f(1,0);f(-1,PI)},face=(x,z,tx,tz)=>Math.atan2(-(tx-x),-(tz-z)),spawn=(x,y,z,tx=0,tz=0)=>L.spawn(x,y,z,face(x,z,tx,tz));
  const pillar=(x,z,r,h)=>L._col(new THREE.CylinderGeometry(r,r,h,12),new THREE.Matrix4().makeTranslation(x,h/2,z));   // solid but unseen: the shape you see is drawn separately
  const deco=(o,x,y,z,ry=0,s)=>L.add(o,x,y,z,{ry,s});
  // ---- pitch: mown stripes of painted boards, thick cream lines
  for(let i=0;i<10;i++)L.floor(-IX+(i+.5)*3.7,0,0,3.7,IZ*2,S('carpet',i%2?0x74bf50:0x97da66),{shadow:false});
  both(s=>L.floor(s*(IX+2.25),0,0,4.5,IZ*2,deckD,{shadow:false}));
  const ln=(x,z,w,d)=>L.box(x,0,z,w,.022,d,line,{r:0,collide:false,shadow:false});
  ln(0,0,.2,27);both(s=>{ln(0,s*13.5,34,.2);ln(s*17,0,.2,27);ln(s*13.4,5.4,.2,.2);for(const q of[-1,1])ln(s*15.1,q*5.4,3.8,.2);ln(s*13.2,0,.2,11)});
  L.add(mesh(new THREE.RingGeometry(3.6,3.82,56).rotateX(-PI/2),line),0,.023,0);L.add(mesh(new THREE.RingGeometry(1.75,1.9,40).rotateX(-PI/2),line),0,.023,0);
  // ---- flat boards for wall running: chevrons point the way, brass-capped top rail, chunky feet
  const run=(x,y,z,len,h,t,ry,c,c2,o={})=>{L.box(x,y,z,len,h,t,paint(c),{ry,r:.06});const f=group(),cv=extrude([[-.55,-.7],[.1,-.7],[.75,0],[.1,.7],[-.55,.7],[.1,0]],.012,.008,1),n=Math.floor(len/2.4);
    for(const q of o.one?[1]:[1,-1]){for(let i=0;i<n;i++)f.add(mesh(cv,matte(c2),(i-(n-1)/2)*2.4,h*.52,q*(t/2+.006),0,q>0?0:PI));f.add(mesh(rbox(len,.34,.05,.02),dark,0,.2,q*t/2));for(let i=0;i<=n;i++)f.add(mesh(cyl(.06,.06,.05,10).rotateX(PI/2),mat(C.gold,{rough:.3,metal:.8}),(i/n-.5)*(len-.5),h-.35,q*(t/2+.01)))}
    f.add(mesh(rbox(len+.16,.2,t+.18,.09),plastic(C.amber),0,h+.02,0));deco(f,x,y,z,ry)};
  // ---- ring: long sides are solid with painted fronts, short sides stand on a tunnel
  both((s,r)=>{
   L.box(0,R-.4,s*(IZ+2.25),X*2,.4,4.5,deck,{r:.03});L.box(s*(IX+2.25),R-.4,0,4.5,.4,IZ*2,deck,{r:.03});
   L.box(0,0,s*(IZ+.3),X*2,R-.4,.6,cream,{r:.02});                                   // front of the long side
   const cols=[C.red,C.amber,C.teal,C.blue,C.coral,C.teal];for(let i=0;i<12;i++){const x=-IX+(i+.5)*37/12,c=cols[i%6];L.box(x,.35,s*(IZ-.0),2.95,2.5,.08,paint(c),{r:.03,collide:false});
     const e=i%3===0?mesh(extrude(star(.75,.36),.03,.02),matte(0xfff1d6)):i%3===1?group(mesh(torus(.6,.11,28),matte(0xfff1d6)),mesh(cyl(.28,.28,.06,24).rotateX(PI/2),matte(0xfff1d6))):group(...[-.6,0,.6].map(k=>mesh(rbox(.26,1.7,.05,.02,1),matte(0xfff1d6),k,0,0,0,0,-.35)));deco(e,x,1.6,s*(IZ-.07),s>0?PI:0)}
   L.box(0,0,s*(IZ-.02),X*2-9,.3,.14,dark,{r:.03,collide:false});L.box(0,R-.42,s*(IZ-.05),37,.46,.22,plastic(C.navy),{r:.08,collide:false});
   L.box(s*(X+.2),0,0,.4,R-.4,IZ*2,wood,{r:0});                                     // tunnel back wall
   // tunnel front: solid between the goal and the two corner doors. The stairs lean on the piece at +8
   for(const [a,b] of[[-12.7,-2.6],[2.6,13]]){L.box(s*(IX+.25),0,s*(a+b)/2,.5,R-.4,b-a,wood,{r:.03});L.box(s*(IX-.02),.4,s*(a+b)/2,.08,2.3,b-a-.5,paint(s>0?C.blue:C.coral),{r:.03,collide:false});for(let z=a+.25;z<b;z+=2.45)L.box(s*(IX-.05),0,s*z,.2,R-.4,.32,cream,{r:.05,collide:false})}
   L.box(s*(IX-.05),R-.42,0,.22,.46,32,plastic(C.navy),{r:.08,collide:false});
   for(const q of[-1,1])deco(archBlock(2.7,.62,.5,paint(C.amber)),s*(IX+.25),R-1.02,q*(q*s>0?14.45:14.3),PI/2);
   // goal: fat round posts, a real net pattern above, tunnel mouth behind
   for(const q of[-1,1])L.cyl(s*(IX-.25),0,q*2.55,.17,2.75,plastic(C.white));deco(mesh(cyl(.17,.17,5.4,18).rotateX(PI/2),plastic(C.white)),s*(IX-.25),2.72,0);for(const q of[-1,1])deco(mesh(ball(.24,16),plastic(C.red)),s*(IX-.25),2.72,q*2.6);
   // tunnel lamps
   for(const z of[-9,-4,4,9])deco(group(mesh(cyl(.24,.3,.12,18),plastic(C.navy),0,.06),mesh(ball(.2,14),glow(0xffd890,1.6))),s*(IX+2.3),R-.58,z);
  });
  // rail along the inside of the ring, open where bridges, stairs, pads and jumps arrive. Low enough to vault.
  const rail=(x0,z0,x1,z1,y=R)=>{const dx=x1-x0,dz=z1-z0,n=Math.max(1,Math.round(Math.hypot(dx,dz)/1.5)),l=Math.hypot(dx,dz),ry=Math.atan2(-dz,dx),cx=(x0+x1)/2,cz=(z0+z1)/2;L.box(cx,y+.12,cz,l,.55,.1,paint(0xfff1d6),{ry,r:.04,collide:false});L.block(cx,y,cz,l,.9,.16,ry);
   deco(mesh(new THREE.CapsuleGeometry(.09,l-.05,4,10).rotateZ(PI/2),plastic(C.red)),cx,y+.88,cz,ry);for(let i=0;i<=n;i++)L.box(x0+dx*i/n,y,z0+dz*i/n,.18,.86,.18,wood,{ry,r:.05,collide:false})};
  both(s=>{const k=(a,b,c,d,y)=>rail(s*a,s*b,s*c,s*d,y);
   k(-9.4,-15.9,-2.4,-15.9);k(2.6,-15.9,9,-15.9);k(12,-15.9,17,-15.9);
   k(-18.4,-12,-18.4,-6);k(-18.4,8,-18.4,14.5);
   k(-1.42,-13.5,-1.42,-10.2,T);k(1.42,-14.5,1.42,-10.4,T);k(-1.42,-5.6,-1.42,5.8,T);
   k(-18.6,-2.2,-18.6,2.2,T)});
  // ---- top level: gantry down the middle, a tower over each goal
  L.box(0,T-.4,0,3,.4,Z*2,deck,{r:.06});for(const q of[-1,1])L.box(q*1.5,T-.5,0,.2,.42,Z*2-.2,plastic(C.navy),{r:.08,collide:false});
  for(const s of[-1,1])deco(arch(6,5.75,.82,mat(s>0?C.blue:C.red,{rough:.5,clear:.35}),mat(0xfff1d6,{rough:.5,clear:.35})),0,0,s*6.5);
  for(const s of[-1,1]){for(const q of[-1,1]){pillar(q*5.9,s*6.5,.82,3.2);L.cyl(q*5.95,0,s*6.5,1.15,.22,plastic(C.navy))}L.box(0,5.9,s*6.5,2.4,.75,1.3,dark,{r:.1,collide:false})}
  both((s,r)=>{
   L.box(s*-1.9,T-.4,s*-18.4,.9,.4,4.2,deck,{r:.03});L.box(s*1.75,T-.4,s*-18.25,.6,.4,4.4,deck,{r:.03});
   for(const q of[-1,1])L.box(q*1.75,R,s*-16.25,.4,T-R-.4,.4,paint(C.amber),{r:.08});
   L.stairs(s*8,R,s*-19.35,2.2,6,R,paint(C.amber),{ry:s>0?PI/2:-PI/2});                                      // ring to gantry
   L.box(s*-20.75,T-.4,0,4.5,.4,7,deck,{r:.06});L.box(s*-18.5,T-.52,0,.2,.45,7,plastic(C.navy),{r:.08,collide:false});
   for(const q of[-1,1])for(const x of[18.75,22.75])L.box(s*-x,R,q*3.2,.5,T-R-.4,.5,paint(s>0?C.coral:C.blue),{r:.1});
   L.stairs(s*-21.9,R,9.5,2.1,6,R,paint(C.teal),{ry:0});L.stairs(s*-21.9,R,-9.5,2.1,6,R,paint(C.teal),{ry:PI});
   // pitch to ring
   L.stairs(s*-17.3,0,s*13,2.4,6,R,paint(C.amber),{ry:r});L.box(s*-17.3,0,s*6,2.4,R,2,paint(C.teal),{r:.1});});
  // ---- block forts on the pitch, bridges to the ring
  both((s,r)=>{const fx=s*-11,fz=s*-4,main=s>0?C.red:C.blue,mix=[main,C.amber,C.teal,0xfff1d6];
   [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([a,b],i)=>{const x=fx+a*2.1,z=fz+b*2.9;L.box(x,0,z,1.8,1.55,2.2,paint(mix[i]),{r:.13});L.box(x,1.55,z,1.8,1.55,2.2,paint(mix[(i+1)%4]),{r:.13});
     deco(mesh(extrude(star(.5,.24),.05,.02),matte(i%4===3?C.red:0xfff1d6)),x+a*.9,.8,z,PI/2);deco(mesh(torus(.42,.1,24),matte(i%4===2?C.red:0xfff1d6)),x,2.3,z+b*1.1)});
   for(const a of[-1,1])deco(archBlock(3.6,.85,1.2,wood),fx+a*2.3,R-1.25,fz,PI/2);for(const b of[-1,1])deco(archBlock(2.4,.75,1.4,wood),fx,R-1.15,fz+b*3.1);
   L.box(fx,R-.4,fz,6.2,.4,8.2,deck,{r:.08});
   const cren=(x,z,w,d,c)=>L.box(fx+s*x,R,fz+s*z,w,.95,d,paint(c),{r:.12});
   cren(-2.75,-3.2,.6,1.5,main);cren(-2.75,3.2,.6,1.5,main);cren(-1.9,-3.75,1.1,.6,C.amber);cren(2.75,-3.2,.6,1.5,main);cren(2.75,-.6,.6,1.6,C.teal);cren(2.2,3.75,1.6,.6,C.amber);cren(-2.3,3.75,.4,.6,C.amber);
   for(const [x,z] of[[2.6,-3.6],[-2.6,3.6]]){L.cyl(fx+s*x,R,fz+s*z,.42,2.1,cream,{n:20});deco(mesh(cone(.75,1.1,24),plastic(main)),fx+s*x,R+2.65,fz+s*z);deco(mesh(ball(.16,14),plastic(C.gold)),fx+s*x,R+3.25,fz+s*z)}
   L.ramp(fx,0,s*6,2.6,6,R,paint(C.sky),{ry:r});for(const q of[-1,1])deco(mesh(new THREE.CapsuleGeometry(.12,6.7,4,12).rotateX(Math.atan2(R,6)-PI/2),plastic(C.white)),fx+q*1.3,R/2+.06,s*3,r);      // the slide
   L.stairs(s*-2,0,s*-1.6,2.4,6,R,paint(C.amber),{ry:s>0?PI/2:-PI/2});
   L.box(fx,R-.3,s*-12,2.8,.3,8.1,deckD,{r:.04});for(const q of[-1,1])deco(mesh(new THREE.CapsuleGeometry(.13,7.7,4,12).rotateX(PI/2),plastic(C.amber)),fx+q*1.38,R-.06,s*-12);
   // free-standing wall-run board: with the ring front it makes a canyon to bounce along
   run(s*-8,0,s*10.5,12,4.3,.5,0,s>0?C.teal:C.coral,0xfff1d6);for(const x of[-13.6,-8,-2.4])L.box(s*x,0,s*10.5,.5,.35,1.5,dark,{r:.12});
   // high board on the ring
   run(s*-15.4,R,s*-20.3,13,4.4,.4,0,main,0xfff1d6);
   // ---- cover
   L.box(s*3.6,0,s*-3.6,3,1.25,.9,plastic(C.coral),{ry:.25,r:.2});L.box(s*3.6,.42,s*-3.6,3.04,.34,.94,plastic(0xfff1d6),{ry:.25,r:.1,collide:false});
   L.cyl(s*-15.6,0,s*-10.2,.95,1.15,plastic(C.red),{n:28});for(const y of[.06,1.1])deco(mesh(torus(.95,.1,30).rotateX(PI/2),plastic(C.gold)),s*-15.6,y,s*-10.2);deco(mesh(cyl(.9,.9,.05,28),matte(0xfff1d6)),s*-15.6,1.16,s*-10.2);
   L.box(s*-5.2,0,s*-12.8,1.5,1.5,1.5,paint(C.violet),{ry:.5,r:.16});L.box(s*-6.9,0,s*-13.1,1.2,1.2,1.2,paint(C.amber),{ry:-.2,r:.14});L.box(s*-5.4,1.5,s*-12.8,.95,.95,.95,paint(C.teal),{ry:1.1,r:.12});
   L.box(s*-14.3,0,s*2.6,1.1,1.3,2.2,paint(C.teal),{ry:.15,r:.16});
   L.box(s*13.6,R,s*-17.6,1.5,1.3,1.1,paint(C.sky),{ry:.2,r:.14});L.box(s*-20.2,R,s*-13.6,1.3,1.4,1.3,paint(C.amber),{ry:.4,r:.15});
   // giant football
   const bx=s*15.6,bz=s*-3.4,ic=new THREE.IcosahedronGeometry(1,0).attributes.position,seen=new Set(),fb=group(mesh(ball(1.25,36),plastic(0xfff6e6)));for(let i=0;i<ic.count;i++){const p=new THREE.Vector3().fromBufferAttribute(ic,i).normalize(),k=p.toArray().map(q=>q.toFixed(1)).join();if(seen.has(k))continue;seen.add(k);const m=mesh(new THREE.SphereGeometry(1.3,5,3,0,PI*2,0,.36),mat(C.charcoal,{rough:.4,flat:false}));m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),p);fb.add(m)}
   fb.rotation.set(.3,.4,.2);deco(group(fb),bx,1.22,bz);pillar(bx,bz,1.1,2.2);
  });
  // ---- edge, stands and crowd
  const seats=[];both(s=>{L.box(0,R,s*(Z+.1),X*2+.4,1.15,.2,paint(C.navy),{r:.06});L.box(s*(X+.1),R,0,.2,1.15,Z*2,paint(C.navy),{r:.06});L.block(0,0,s*(Z+.6),X*2+2,25,.8);L.block(s*(X+.6),0,0,.8,25,Z*2+2);
   for(let i=0;i<5;i++){const y=R-.6+i*.85,c=[0xf2c48a,0xe6ae6c][i%2];L.box(0,0,s*(Z+1.1+i*1.25),X*2+1,y,1.25,S('planks',c),{collide:false,r:.03});L.box(s*(X+1.1+i*1.25),0,0,1.25,y,Z*2+1,S('planks',c),{collide:false,r:.03});
    for(let x=-X+.8;x<X;x+=1.15)if(Math.abs(x)>5||s>0||i<2)seats.push([x+(i%2)*.5,y,s*(Z+1.1+i*1.25),s>0?0:PI]);for(let z=-Z+.8;z<Z;z+=1.15)seats.push([s*(X+1.1+i*1.25),y,z+(i%2)*.5,s*PI/2])}
   L.box(0,0,s*(Z+7.5),X*2+2,R+4.9,.5,paint(C.coral),{collide:false});L.box(s*(X+7.5),0,0,.5,R+4.9,Z*2+2,paint(C.teal),{collide:false});
   for(let i=0;i<13;i++)deco(mesh(cyl(.9,.9,.5,20,1).rotateX(PI/2),i%2?paint(C.amber):cream),-24+i*4,R+4.9,s*(Z+7.5));for(let i=0;i<11;i++)deco(mesh(cyl(.9,.9,.5,20).rotateZ(PI/2),i%2?paint(C.amber):cream),s*(X+7.5),R+4.9,-20+i*4);
   // corner towers with floodlights
   for(const q of[-1,1]){const x=q*(X+4.6),z=s*(Z+4.6),t=group(mesh(cyl(3.1,3.3,10,28),cream,0,5),mesh(cyl(3.45,3.45,.6,28),plastic(C.navy),0,10.2),mesh(cyl(2.5,2.5,2,24),paint(q*s>0?C.red:C.blue),0,11.4),mesh(cone(3.6,3.6,28),plastic(q*s>0?C.red:C.blue),0,14.1),mesh(ball(.45,16),plastic(C.gold),0,16));
     for(let i=0;i<8;i++){const a=i*PI/4;t.add(mesh(rbox(1.1,1.7,.3,.12,1),paint(C.amber),Math.sin(a)*3.12,7.4,Math.cos(a)*3.12,0,a))}
     const lamp=group(mesh(rbox(3.4,1.7,.5,.18),plastic(C.navy)));for(let i=0;i<6;i++)lamp.add(mesh(cyl(.42,.36,.2,18).rotateX(PI/2),glow(0xfff0c8,1.5),(i%3-1)*1.05,i<3?.4:-.4,.28));lamp.position.set(0,12.2,0);const lk=group(lamp);lk.rotation.y=Math.atan2(-x,-z);lamp.position.z=3;lamp.rotation.x=.35;t.add(lk);deco(t,x,0,z)}});
  // crowd: skittle-shaped toys with ears. Six groups hop on their own beat, and leap at a knockout.
  let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647,hop=[],cc=[C.red,C.blue,C.amber,C.teal,C.pink,C.violet],fur=[0xd89a5c,0xfff1d6,0x8a5a3a,0xe8b98a,0xb8bcc6,0xf0d0a0],lists=cc.map(()=>[]);for(const p of seats)if(rnd()<.73)lists[rnd()*6|0].push([p[0]+(rnd()-.5)*.25,p[1],p[2],p[3]+(rnd()-.5)*.5,.85+rnd()*.3]);
  cc.forEach((c,i)=>{const n0=L.dynamic.children.length,f=matte(fur[i]),e=i%2?mesh(new THREE.CapsuleGeometry(.075,.2,1,4),f,.13,1.25,0):mesh(new THREE.SphereGeometry(.11,5,3),f,.19,1.08,0),e2=e.clone();e2.position.x*=-1;
   L.scatter(group(mesh(new THREE.LatheGeometry([[.33,.02],[.37,.25],[.16,.74]].map(p=>new THREE.Vector2(...p)),7),matte(c)),mesh(new THREE.SphereGeometry(.27,8,5),f,0,.9,0),e,e2,mesh(new THREE.CircleGeometry(.055,4),mat(C.black),.1,.95,-.268,0,PI),mesh(new THREE.CircleGeometry(.055,4),mat(C.black),-.1,.95,-.268,0,PI)),lists[i],{move:1});
   hop.push(L.dynamic.children.slice(n0))});
  L.live(new THREE.Group(),(t,dt)=>{hype=Math.max(0,hype-dt*.45);const h=Math.min(1,hype);hop.forEach((g,i)=>{const y=Math.abs(Math.sin(t*(2.2+h*4)+i*1.9))*(.05+h*.5);for(const m of g)m.position.y=y})});
  // ---- scoreboard: real scores, redrawn only when something happens
  const cv=document.createElement('canvas');cv.width=1024;cv.height=512;const g=cv.getContext('2d'),tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;
  redraw=()=>{g.fillStyle='#1d2740';g.fillRect(0,0,1024,512);g.fillStyle='#2a3658';for(let y=16;y<512;y+=32)for(let x=16;x<1024;x+=32){g.beginPath();g.arc(x,y,5,0,7);g.fill()}g.textAlign='center';g.textBaseline='middle';
    const A=(G.mode==='rounds'&&G.actors?.length?[...G.actors].sort((a,b)=>b.kos-a.kos).slice(0,4):[]);
    if(!A.length){g.fillStyle='#ffb52e';g.font='150px "Lilita One",sans-serif';g.fillText('TOYBOX',512,170);g.fillStyle='#fff1d6';g.font='110px "Lilita One",sans-serif';g.fillText('STADIUM',512,335)}
    else A.forEach((a,i)=>{const y=70+i*124;g.fillStyle='#'+(a.team>>>0).toString(16).padStart(6,'0');g.beginPath();g.roundRect(40,y-48,944,100,26);g.fill();g.fillStyle='#fff8ea';g.font='76px "Lilita One",sans-serif';g.textAlign='left';g.fillText(String(a.name||a.teamName||'').slice(0,14),80,y+4);g.textAlign='right';g.fillText(String(a.kos|0),944,y+4)});tex.needsUpdate=true};redraw();
  const sm=new THREE.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:.75,roughness:.5}),sb=group(mesh(rbox(12.6,7,1,.35),plastic(C.navy)),mesh(new THREE.PlaneGeometry(11.4,5.7),sm,0,0,.52),mesh(rbox(12.9,.7,1.3,.3),plastic(C.amber),0,3.5,0),mesh(rbox(12.9,.6,1.3,.28),plastic(C.amber),0,-3.4,0),mesh(extrude(star(1.5,.72),.4,.12),plastic(C.gold),0,4.9,.1));
  for(const q of[-1,1]){sb.add(mesh(rbox(1,13,1,.2),paint(C.red),q*5,-7,-.4));for(let i=0;i<5;i++)sb.add(mesh(ball(.28,14),glow(0xffd06a,1.8),q*6.05,-2.5+i*1.25,.6))}deco(sb,0,13.2,-(Z+5.6));
  // ---- flags on the rim: one shared cloth, waved once a frame
  const fg=new THREE.PlaneGeometry(2.2,1.2,10,3).translate(1.15,0,0),fp=fg.attributes.position,base=fp.array.slice();[C.red,C.amber,C.blue,C.teal].forEach((c,i)=>{const l=[];for(let k=i;k<28;k+=4){const n=k%14,s=k<14?-1:1;l.push(n<8?[-21+n*6,R+8.6,s*(Z+7.5),0]:[s*(X+7.5),R+8.6,-15+(n-8)*6,0])}
   const I=new THREE.InstancedMesh(fg,mat(c,{rough:.75}).clone(),l.length);I.material.side=THREE.DoubleSide;l.forEach((p,j)=>I.setMatrixAt(j,new THREE.Matrix4().makeTranslation(...p.slice(0,3))));I.computeBoundingSphere();L.live(I);if(!i)L.scatter(group(mesh(cyl(.07,.09,4,8),cream,0,2),mesh(ball(.16,10),plastic(C.gold),0,4.05)),Array.from({length:28},(_,k)=>{const n=k%14,s=k<14?-1:1;return n<8?[-21+n*6,R+5.2,s*(Z+7.5),0]:[s*(X+7.5),R+5.2,-15+(n-8)*6,0]}))});
  L.live(new THREE.Group(),t=>{for(let i=0;i<fp.count;i++){const x=base[i*3];fp.array[i*3+2]=Math.sin(x*2.6-t*5)*.2*(x/2.2);fp.array[i*3+1]=base[i*3+1]+Math.sin(x*1.7-t*3.6)*.09*x}fp.needsUpdate=true;fg.computeVertexNormals()});
  // ---- beyond the walls: clay hills, round trees, a toy village, two balloons
  L.add(mesh(new THREE.CircleGeometry(320,48).rotateX(-PI/2),S('grass',0xb9d67e)),0,-.6,0);
  for(let i=0;i<26;i++){const a=i/26*PI*2+rnd()*.2,d=95+rnd()*95,w=26+rnd()*30;const h=mesh(new THREE.SphereGeometry(1,20,8,0,PI*2,0,PI/2),matte([0x8fc05a,0x7ab356,0xa9cc6a,0x6aa65c][i%4]),Math.sin(a)*d,-1,Math.cos(a)*d,0,rnd()*3,0,[w,9+rnd()*20,w*.8]);h.castShadow=false;L.group.add(h)}
  const at=(n,r0,r1,s0,s1)=>Array.from({length:n},()=>{const a=rnd()*PI*2,d=r0+rnd()*(r1-r0);return[Math.sin(a)*d,-.6,Math.cos(a)*d,rnd()*6,s0+rnd()*(s1-s0)]});
  L.scatter(group(mesh(cyl(.35,.5,3,9),matte(C.darkwood),0,1.5),mesh(new THREE.SphereGeometry(2.2,12,7),matte(0x5da348),0,4.6),mesh(new THREE.SphereGeometry(1.5,9,6),matte(0x79ba52),1.2,5.7,.5),mesh(new THREE.SphereGeometry(1.4,9,6),matte(0x79ba52),-1.3,5.3,-.4)),at(90,44,100,.9,2));
  L.scatter(group(mesh(cyl(.3,.4,2,8),matte(C.darkwood),0,1),mesh(cone(2,3.6,12),matte(0x3f8a5a),0,3.4),mesh(cone(1.5,3,12),matte(0x4f9c66),0,5.2)),at(60,46,105,.9,1.8));
  [[C.coral,0xfff1d6],[C.sky,0xffe2b0],[C.amber,0xf6efe2]].forEach(([rf,w])=>L.scatter(group(mesh(rbox(6,4.4,5,.2,2),matte(w),0,2.2),mesh(extrude([[-3.7,0],[3.7,0],[0,3.4]],5.4,.12,2),matte(rf),0,4.4),mesh(rbox(1,2,1,.12,1),matte(C.red),1.7,7,.8),mesh(new THREE.BoxGeometry(1.2,2.3,.2),matte(C.darkwood),0,1.2,2.55),mesh(new THREE.BoxGeometry(1.1,1.1,.2),matte(C.navy),-1.9,2.5,2.52),mesh(new THREE.BoxGeometry(1.1,1.1,.2),matte(C.navy),1.9,2.5,2.52)),at(12,52,92,1,1.6)));
  [[-62,34,-78,C.red],[74,42,-56,C.teal],[20,40,92,C.amber]].forEach(([x,y,z,c],i)=>{const b=group();for(let k=0;k<12;k++)b.add(mesh(new THREE.SphereGeometry(7,5,16,k*PI/6,PI/6).scale(1,1.12,1),k%2?matte(0xfff1d6):matte(c)));b.add(mesh(cyl(2.6,1.4,2.2,18),matte(c),0,-8),mesh(rbox(2.4,1.8,2.4,.3),matte(C.wood),0,-11.6));for(const q of[-1,1])for(const e of[-1,1])b.add(mesh(cyl(.07,.07,2.4,5),matte(C.darkwood),q,-9.9,e));const L2=new THREE.Group();L2.add(b);const o=group(),n0=L.dynamic.children.length;L.scatter(b,[[0,0,0,0,1]],{move:1});const ms=L.dynamic.children.slice(n0);L.live(o,t=>{for(const m of ms)m.position.set(x+Math.sin(t*.05+i)*6,y+Math.sin(t*.3+i*2)*1.5,z)});for(const m of ms){m.castShadow=false;m.frustumCulled=false}});
  // ---- gameplay spots
  both(s=>{L.pad(s*4.5,0,s*-8.3,8.6,[s*-3.1,0]);L.pad(s*-15.6,0,s*-13,5.6,[s*-1.8,s*-3.4]);
   spawn(s*-15,0,s*13.4,s*-2,s*13.6);spawn(s*9,0,s*-13.4,s*-4,s*-10);spawn(s*-20.7,R,s*-10.5,s*-20.7,s*4);spawn(s*-20.7,R,s*14,s*-8,s*18);spawn(s*0,T,s*-12,0,0);spawn(s*13,R,s*-18,0,s*-18);spawn(s*-11,R,s*-4,s*-4,0);spawn(s*14.6,0,s*-8,0,0);
   L.shrine(s*-20.9,T,0,s>0?-PI/2:PI/2);L.health(s*-20.8,0,s*-8)});
  L.shrine(0,0,0);L.health(0,T,0);
 }};
