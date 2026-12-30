// Stadium: a wooden toy football ground. Pitch (0 m), spectator ring (3.5 m), gantry, goal towers and grandstands (7 m); behind and under the stands runs a street of kiosks (0 m). The two halves mirror by half a turn.
import {THREE,C,mat,plastic,matte,glow,mesh,rbox,bake,cyl,ball,cone,lathe,extrude,star,torus,tube,group,canvasTex} from './lean.js';
import {bus} from '../util.js';
import {G} from '../game/state.js';
const fans=await import('./crowd.js').catch(()=>null),crowd=fans?.crowd;          // the fans live in their own file; without it the seats stay empty
const PI=Math.PI,IX=20,IZ=16.5,RW=5.2,X=IX+RW,Z=IZ+RW,OX=X+6.1,OZ=Z+5.6,R=3.5,T=7,GS=7,BK=OZ+3.2;   // pitch edge, ring width, ring edge, outer wall, ring height, top height; half width and back of the open grandstands
let redraw=null;                                                 // the scoreboard answers what happens in the match
for(const e of['ko','matchend','countdown','spawn'])bus.on(e,()=>redraw?.());
// Toys that answer (shot, blast, knife): the football you can kick into a goal, stars on the walls that spin, snacks that burst, the cup that rings.
let toys=[],home=null,goal=null;const here=()=>home&&G.level===home,tell=(p,k,e)=>{if(p&&here())for(const t of toys)t.hit?.(p,k,e)};
bus.on('impact',e=>tell(e.pos,0,e));bus.on('explode',e=>tell(e.pos,e.r||2,e));bus.on('shot',e=>{if(here())for(const t of toys)t.shot?.(e)});bus.on('swing',e=>{if(here())for(const t of toys)t.swing?.(e.a)});
const sound=(pos,f)=>import('../audio.js').then(a=>a.playFn(f,{pos,vol:.8,life:3})).catch(()=>{}),pop=o=>import('../fx/particles.js').then(p=>p.burst(o)).catch(()=>{}),CONF=[C.red,C.amber,C.teal,C.blue,0xfff6e6],party=(pos,n)=>pop({pos,n,kind:'chunk',colors:CONF,size:.12,speed:8,dir:new THREE.Vector3(0,1,0),spread:.6,life:2.2,gravity:6,drag:1.6});
/** What a snack does when it is hit. */
const treat={popcorn:p=>{pop({pos:p,n:12,kind:'fluff',colors:[0xffeeb4,0xfff6e6,0xffd873],size:.2,speed:5.5,dir:new THREE.Vector3(0,1,0),spread:.5,life:1.1,gravity:12,bounce:true});sound(p,v=>{for(let i=0;i<4;i++)v.noise({f:1500+i*420,t:.03,g:.4,delay:i*.045}).tone({f:520+i*130,f2:260,t:.05,g:.2,delay:i*.045})})},
 soda:p=>{pop({pos:p,n:16,kind:'drop',colors:[0x7fd0ff,0xe6f7ff],size:.13,speed:7,dir:new THREE.Vector3(0,1,0),spread:.28,life:.9,gravity:14});sound(p,v=>v.noise({type:'highpass',f:2500,f2:6500,t:.4,g:.3}).tone({f:300,f2:640,t:.08,g:.3}))},
 dog:p=>{pop({pos:p,n:9,kind:'drop',colors:[C.amber,C.red],size:.16,speed:5,dir:new THREE.Vector3(0,1,0),spread:.5,life:.8,gravity:14});sound(p,v=>v.tone({type:'triangle',f:620,f2:1050,t:.09,g:.4}).tone({type:'triangle',f:980,f2:560,t:.12,g:.35,delay:.09}))},
 cone:p=>{pop({pos:p,n:10,kind:'drop',colors:[C.pink,0xfff1d6],size:.18,speed:4.5,dir:new THREE.Vector3(0,1,0),spread:.6,life:.9,gravity:13});sound(p,v=>v.noise({type:'lowpass',f:900,f2:250,t:.14,g:.6}).tone({f:210,f2:95,t:.12,g:.4}))},
 jar:p=>{pop({pos:p,n:8,kind:'chunk',colors:CONF,size:.09,speed:4.5,dir:new THREE.Vector3(0,1,0),spread:.7,life:1.2,gravity:12,bounce:true});sound(p,v=>v.tone({f:1800,f2:1650,t:.22,g:.25}).tone({f:2900,t:.1,g:.12}).noise({type:'highpass',f:3500,t:.05,g:.4}))},
 cup:p=>{pop({pos:p,n:8,kind:'star',colors:[0xffd23e,0xfff1d6],size:.17,speed:5,dir:new THREE.Vector3(0,1,0),spread:.5,life:.9,gravity:8,glow:1.5});sound(p,v=>v.tone({f:523,t:1.6,g:.3}).tone({f:1307,t:1.1,g:.16}).tone({f:2093,t:.5,g:.1}).noise({f:3000,t:.02,g:.3}))}};

/** Puffy inflatable arch in the x-y plane: fat stitched cushions, two colours. */
const archLine=(w,h)=>new THREE.CatmullRomCurve3(Array.from({length:25},(_,i)=>{const t=PI*i/24;return new THREE.Vector3(-Math.cos(t)*w,Math.pow(Math.sin(t),.8)*h,0)}));
function arch(w,h,r,a,b,n=14){const g=group(),c=archLine(w,h);
 for(let i=0;i<n;i++){const S=8,Q=16,P=[],I=[];for(let s=0;s<=S;s++){const u=(i+s/S)/n,p=c.getPointAt(u),t=c.getTangentAt(u),k=r*(.8+.2*Math.pow(Math.sin(PI*s/S),.45));
   for(let q=0;q<=Q;q++){const f=q/Q*2*PI;P.push(p.x-t.y*Math.cos(f)*k,p.y+t.x*Math.cos(f)*k,Math.sin(f)*k);if(s<S&&q<Q){const o=s*(Q+1)+q;I.push(o,o+1,o+Q+1,o+1,o+Q+2,o+Q+1)}}}
  const m=new THREE.BufferGeometry();m.setAttribute('position',new THREE.Float32BufferAttribute(P,3));m.setIndex(I);m.computeVertexNormals();g.add(mesh(m,i%2?a:b))}return g}
/** Toy arch block: a plank with a round bite out of the bottom, lying across a doorway. */
function archBlock(w,h,d,m){const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(-w/2,h);s.lineTo(w/2,h);s.lineTo(w/2,0);s.lineTo(w/2-.15,0);s.absellipse(0,0,w/2-.15,h-.22,0,PI,false);s.closePath();return mesh(extrude(s,d-.08,.04,2),m)}
/** Striped awning, lying over a counter: fat rolls side by side, scalloped front. */
function awning(w,d,a,b){const g=group(),n=Math.round(w/.52),k=w/n;for(let i=0;i<n;i++){const m=i%2?a:b,x=(i-(n-1)/2)*k;g.add(mesh(rbox(k+.01,.12,d,.05),m,x,0,0,.22),mesh(cyl(k/2,k/2,.12,14).rotateX(PI/2),m,x,-.2,d/2+.02))}return g}
/** Giant snacks: what a kiosk sells stands on its roof edge, and full size as cover in the street. Base at y=0, about 1 m high. */
const snack={
 popcorn(){const g=group(),pts=[];for(let i=0;i<8;i++){const a=i*PI/4;g.add(mesh(rbox(.29,.86,.06,.03),matte(i%2?C.red:0xfff6e6),Math.sin(a)*.37,.43,Math.cos(a)*.37,.13,a))}g.add(mesh(cyl(.4,.3,.8,16),matte(0xfff1d6),0,.41));for(let i=0;i<15;i++){const a=i*2.4,d=.38*Math.sqrt(i/15);g.add(mesh(ball(.15,9),matte(i%3?0xffeeb4:0xffd873),Math.sin(a)*d,.96+(.4-d)*.45,Math.cos(a)*d,0,0,0,[1,.85,1]))}return g},
 soda(){return group(mesh(lathe([[0,0],[.29,0],[.38,.84],[.36,.86]]),plastic(C.sky),0,0),mesh(cyl(.375,.335,.3,20),matte(0xfff6e6),0,.42),mesh(extrude(star(.17,.08),.05,.02),matte(C.red),0,.42,.36),mesh(cyl(.42,.42,.09,20),plastic(0xfff6e6),0,.89),mesh(cyl(.05,.05,.62,8),plastic(C.red),.08,1.16,0,0,0,-.22))},
 cone(){const g=group(mesh(cone(.34,.8,14).rotateX(PI),matte(0xd99a4a),0,.42));for(let i=0;i<3;i++)g.add(mesh(torus(.12+i*.07,.02,14).rotateX(PI/2),matte(0xa9682e),0,.3+i*.17));g.add(mesh(ball(.37,18),plastic(C.pink),0,.92),mesh(ball(.29,16),plastic(0xfff1d6),0,1.26),mesh(ball(.09,10),plastic(C.red),0,1.57));return g},
 dog(){const g=group();for(const s of[-1,1])g.add(mesh(new THREE.CapsuleGeometry(.2,.75,4,12).rotateZ(PI/2),matte(0xe0a050),0,.24,s*.17));g.add(mesh(new THREE.CapsuleGeometry(.15,1,4,12).rotateZ(PI/2),plastic(0xc4523a),0,.42));for(let i=0;i<7;i++)g.add(mesh(ball(.07,8),plastic(C.amber),(i-3)*.17,.57,(i%2-.5)*.1));return g}};

export default {id:'Stadium',name:'Toybox Stadium',blurb:'Sprint the ring. Raid the kiosks.',bot:5,
 sky:{top:0x3f97e0,horizon:0xffe3bd,ground:0x86a858,sun:{az:38,el:36,color:0xffdfae,intensity:3.1},fog:{color:0xf6e2c4,near:70,far:330},ambient:1,clouds:.45,hemi:{top:0x9cc9ff,ground:0xe4c4b2,k:.85}},
 build(L){home=L;toys=[];goal=null;const treats=[],marks=[],lamps=[];
  const S=L.surface,deck=S('planks',0xe2b070),deckD=S('planks',0xb97b46),wood=S('woodboard',0xd99a56),dark=S('woodboard',0x8a5230),cream=S('woodboard',0xfff1d6),paint=c=>S('woodboard',c),line=matte(0xfff6e4),
   both=f=>{f(1,0);f(-1,PI)},main=s=>s>0?C.red:C.blue,
   // the ground has a red half (sides 0 and 3: +Z and -X, where the red goal and fort stand) and a blue half (1 and 2). Street, stalls, walls and bulbs follow it, so you always know where you are
   blue=k=>k===1||k===2,half=(k,a,b)=>blue(k)?b:a,RED=[C.red,C.amber,C.coral],BLUE=[C.blue,C.teal,C.sky],shade=(k,i)=>half(k,RED,BLUE)[(i%3+3)%3],
   face=(x,z,tx,tz)=>Math.atan2(-(tx-x),-(tz-z)),spawn=(x,y,z,tx=0,tz=0)=>L.spawn(x,y,z,face(x,z,tx,tz));
  const pillar=(x,z,r,h)=>L._col(new THREE.CylinderGeometry(r,r,h,12),new THREE.Matrix4().makeTranslation(x,h/2,z));   // solid but unseen: the shape you see is drawn separately
  const deco=(o,x,y,z,ry=0,s)=>L.add(o,x,y,z,{ry,s});
  // four sides seen from the pitch: k 0 +Z, 1 +X, 2 -Z, 3 -X. u runs along the side, v away from the pitch
  const at=(k,u,v)=>[[u,v],[v,-u],[-u,-v],[-v,u]][k],B=(k,u,y,v,w,h,d,m,q={})=>{const[x,z]=at(k,u,v);return L.box(x,y,z,w,h,d,m,{ry:k*PI/2+(q.turn||0),...q})},D=(k,obj,u,y,v,ry=0,s)=>{const[x,z]=at(k,u,v);return deco(obj,x,y,z,k*PI/2+ry,s)},K=(k,u,y,v,w,h,d,q)=>{const[x,z]=at(k,u,v);L.block(x,y,z,w,h,d,k*PI/2,q)};
  // ---- pitch: a real lawn mown in stripes, thick cream lines; boards under the ring, warm paving in the street behind
  for(let i=0;i<10;i++)L.floor(-IX+(i+.5)*4,0,0,4,IZ*2,S('grass',i%2?0xc4eb9c:0xffffff),{shadow:false});
  const pave=S('tiles',0xffdcaa);
  both(s=>{L.floor(s*(IX+RW/2),0,0,RW,IZ*2,deck,{shadow:false});L.floor(s*(X+OX)/2,0,0,OX-X,IZ*2,pave,{shadow:false});L.floor(0,0,s*(IZ+OZ)/2,OX*2,OZ-IZ,pave,{shadow:false})});
  // the running track: red and blue rubber with cream lanes, once round the street under the stands
  {const trR=S('rubber',0xe07a55),trB=S('rubber',0x5f93cf),tx=X+3.2,tz=Z+3.2,h=1.75,fl=(x,z,w,d,y,m)=>L.box(x,0,z,w,y,d,m,{r:0,collide:false,shadow:false});both(s=>{fl(0,s*tz,(tx+h)*2,h*2,.014,s>0?trR:trB);fl(s*tx,0,h*2,(tz-h)*2,.014,s>0?trB:trR);for(const o of[-h,-h/3,h/3,h]){fl(0,s*(tz+o),(tx+o)*2+.09,.09,.021,line);fl(s*(tx+o),0,.09,(tz+o)*2,.021,line)}
   for(let i=0;i<2;i++)for(let q=0;q<7;q++)if((i+q)%2)fl(s*(6.1+i*.5),s*(tz-h+.25+q*.5),.5,.5,.024,line)})}
  const ln=(x,z,w,d)=>L.box(x,0,z,w,.022,d,line,{r:0,collide:false,shadow:false});
  ln(0,0,.2,29);both(s=>{ln(0,s*14.5,37.2,.2);ln(s*18.5,0,.2,29);for(const q of[-1,1])ln(s*16.6,q*5.4,3.8,.2);ln(s*14.7,0,.2,11);for(const q of[-1,1])deco(group(mesh(cyl(.05,.05,1.5,8),plastic(0xfff6e6),0,.75),mesh(extrude([[0,.2],[0,-.2],[.5,0]],.03,.015),plastic(C.amber),.04,1.3,0)),s*18.5,0,q*14.5,q*.6)});
  L.add(mesh(new THREE.RingGeometry(3.6,3.82,56).rotateX(-PI/2),line),0,.023,0);L.add(mesh(new THREE.RingGeometry(1.75,1.9,40).rotateX(-PI/2),line),0,.023,0);
  // ---- flat boards for wall running: chevrons point the way, brass-capped top rail, chunky feet
  const run=(x,y,z,len,h,t,ry,c,c2,o={})=>{L.box(x,y,z,len,h,t,paint(c),{ry,r:.06});const f=group(),cv=extrude([[-.55,-.7],[.1,-.7],[.75,0],[.1,.7],[-.55,.7],[.1,0]],.012,.008,1),n=Math.floor(len/2.4);
    for(const q of o.one?[1]:[1,-1]){for(let i=0;i<n;i++)f.add(mesh(cv,matte(c2),(i-(n-1)/2)*2.4,h*.52,q*(t/2+.006),0,q>0?0:PI));f.add(mesh(rbox(len,.34,.05,.02),dark,0,.2,q*t/2));for(let i=0;i<=n;i++)f.add(mesh(cyl(.06,.06,.05,10).rotateX(PI/2),mat(C.gold,{rough:.3,metal:.8}),(i/n-.5)*(len-.5),h-.35,q*(t/2+.01)))}
    f.add(mesh(rbox(len+.16,.2,t+.18,.09),plastic(C.amber),0,h+.02,0));deco(f,x,y,z,ry)};
  // ---- ring: painted fronts with two passages through each long side; the short sides stand on the players' tunnel
  const PA=6.5,PB=10.15,cols=[C.red,C.amber,C.teal,C.blue,C.coral,C.teal];
  both((s,r)=>{const k=s>0?0:2;
   L.box(0,R-.4,s*(IZ+RW/2),X*2,.4,RW,deck,{r:.03});L.box(s*(IX+RW/2),R-.4,0,RW,.4,IZ*2,deck,{r:.03});
   for(const[a,b]of[[-IX,-PB],[-PA,PA],[PB,IX]]){const m=(a+b)/2,w=b-a;L.box(m,0,s*(IZ+.3),w,R-.4,.6,cream,{r:.02});L.box(m,0,s*(Z-.15),w,R-.4,.3,S('woodboard',0xf3d9ac),{r:.02});L.box(m,0,s*(IZ-.02),w-.3,.3,.14,dark,{r:.03,collide:false});L.box(m,0,s*(Z+.02),w-.1,.34,.12,dark,{r:.03,collide:false});for(const x of[a+.15,b-.15])L.box(x,0,s*(IZ+RW/2),.3,R-.4,RW-.7,wood,{r:.02})}
   for(let i=0;i<12;i++){if(i===3||i===8)continue;const x=-IX+(i+.5)*IX/6,c=cols[i%6];L.box(x,.35,s*IZ,2.95,2.5,.08,paint(c),{r:.03,collide:false});
     const e=i%3===0?mesh(extrude(star(.75,.36),.03,.02),matte(0xfff1d6)):i%3===1?group(mesh(torus(.6,.11,28),matte(0xfff1d6)),mesh(cyl(.28,.28,.06,24).rotateX(PI/2),matte(0xfff1d6))):group(...[-.6,0,.6].map(k=>mesh(rbox(.26,1.7,.05,.02,1),matte(0xfff1d6),k,0,0,0,0,-.35)));deco(e,x,1.6,s*(IZ-.07),s>0?PI:0)}
   for(const[u,i]of[[-18.4,0],[-11.4,1],[-4.95,2],[-1.65,3],[1.65,4],[4.95,5],[11.2,1],[18.2,2]]){L.box(s*u,.4,s*(Z+.02),2.3,2.35,.08,paint(shade(k,i)),{r:.03,collide:false});deco(mesh(extrude(i%2?[[-.5,-.75],[.1,-.75],[.7,0],[.1,.75],[-.5,.75],[.1,0]]:star(.7,.34),.03,.02),matte(0xfff1d6)),s*u,1.58,s*(Z+.07),s>0?0:PI)}
   for(const q of[-1,1])for(const v of[IZ+.3,Z-.2])deco(archBlock(PB-PA+.1,.62,.5,paint(C.amber)),q*(PA+PB)/2,R-1.02,s*v);
   for(const q of[-1,1])deco(mesh(ball(.2,12),glow(0xffd890,1.6)),q*(PA+PB)/2,R-.55,s*(IZ+RW/2));
   L.box(0,R-.42,s*(IZ-.05),IX*2,.46,.22,plastic(C.navy),{r:.08,collide:false});L.box(0,R-.42,s*(Z+.05),IX*2,.46,.22,plastic(C.navy),{r:.08,collide:false});
   for(const[a,b]of[[-16.7,-10.8],[-6.8,-2.7],[2.7,6.8],[10.8,16.7]]){L.box(s*(X-.2),0,(a+b)/2,.4,R-.4,b-a,wood,{r:.03});for(const e of[-1,1])L.box(s*(X-.2+e*.2),.4,(a+b)/2,.08,2.2,b-a-.6,paint(shade(s>0?1:3,a*b<100&&Math.abs(a+b)<12?1:0)),{r:.03,collide:false})}   // between tunnel and street
   for(const q of[-1,1]){L.box(s*(X-.35),0,q*(Z-.35),.7,R-.4,.7,paint(C.red),{r:.1});deco(archBlock(4.1,.62,.5,paint(C.amber)),s*(X-.2),R-1.02,q*8.8,PI/2)}
   // tunnel front: solid between the goal and the two corner doors. The stairs lean on the piece at +8
   for(const [a,b] of[[-13,-2.6],[2.6,13]]){L.box(s*(IX+.25),0,s*(a+b)/2,.5,R-.4,b-a,wood,{r:.03});L.box(s*(IX-.02),.4,s*(a+b)/2,.08,2.3,b-a-.5,paint(s>0?C.blue:C.coral),{r:.03,collide:false});for(let z=a+.25;z<b;z+=2.45)L.box(s*(IX-.05),0,s*z,.2,R-.4,.32,cream,{r:.05,collide:false})}
   L.box(s*(IX-.05),R-.42,0,.22,.46,IZ*2,plastic(C.navy),{r:.08,collide:false});
   for(const q of[-1,1])deco(archBlock(3.6,.62,.5,paint(C.amber)),s*(IX+.25),R-1.02,q*14.75,PI/2);
   // goal: fat round posts, a real net pattern above, tunnel mouth behind
   for(const q of[-1,1])L.cyl(s*(IX-.25),0,q*2.55,.17,2.75,plastic(C.white));deco(mesh(cyl(.17,.17,5.4,18).rotateX(PI/2),plastic(C.white)),s*(IX-.25),2.72,0);for(const q of[-1,1])deco(mesh(ball(.24,16),plastic(C.red)),s*(IX-.25),2.72,q*2.6);
   // inside the players' tunnel: a cream ceiling between painted beams, and panels in the colours of this half that point the way out
   {const c=s>0?[C.blue,C.teal]:[C.red,C.coral],cx=s*(IX+RW/2);L.box(cx,R-.46,0,RW-.75,.06,IZ*2-.5,cream,{r:0,collide:false,shadow:false});for(let z=-14.4;z<15;z+=4.8)L.box(cx,R-.6,z,RW-.75,.16,.34,paint(c[0]),{r:.04,collide:false,shadow:false});
    for(const q of[-1,1])for(let i=0;i<4;i++){const z=q*(3.95+i*2.57);L.box(s*(IX+.53),.45,z,.08,2.15,2.3,paint(c[i%2]),{r:.03,collide:false,shadow:false});deco(mesh(extrude(i%2?star(.6,.29):[[-.45,-.7],[.1,-.7],[.65,0],[.1,.7],[-.45,.7],[.1,0]],.03,.02),matte(0xfff1d6)),s*(IX+.59),1.55,z,s>0?PI/2:-PI/2)}
    for(const q of[-1,1])L.box(q*(PA+PB)/2,R-.46,s*(IZ+RW/2),PB-PA-.35,.06,RW-.9,cream,{r:0,collide:false,shadow:false})}
   // tunnel lamps
   for(const z of[-9,-4,4,9])deco(group(mesh(cyl(.24,.3,.12,18),plastic(C.navy),0,.06),mesh(ball(.2,14),glow(0xffd890,1.6))),s*(IX+RW/2),R-.58,z);
  });
  // rail along the inside of the ring, open where bridges, stairs, pads and jumps arrive. Low enough to vault.
  const rail=(x0,z0,x1,z1,y=R)=>{const dx=x1-x0,dz=z1-z0,n=Math.max(1,Math.round(Math.hypot(dx,dz)/1.5)),l=Math.hypot(dx,dz),ry=Math.atan2(-dz,dx),cx=(x0+x1)/2,cz=(z0+z1)/2;L.box(cx,y+.12,cz,l,.55,.1,paint(0xfff1d6),{ry,r:.04,collide:false});L.block(cx,y,cz,l,.9,.16,ry);
   deco(mesh(new THREE.CapsuleGeometry(.09,l-.05,4,10).rotateZ(PI/2),plastic(C.red)),cx,y+.88,cz,ry);for(let i=0;i<=n;i++)L.box(x0+dx*i/n,y,z0+dz*i/n,.18,.86,.18,wood,{ry,r:.05,collide:false})};
  const ie=IZ-.1,xe=IX-.1;
  both(s=>{const k=(a,b,c,d,y)=>rail(s*a,s*b,s*c,s*d,y);
   k(-9.2,-ie,-2.4,-ie);k(2.6,-ie,9,-ie);k(12.5,-ie,18,-ie);k(-xe,-13,-xe,-6);k(-xe,8,-xe,15);
   k(-1.72,-ie-4,-1.72,-10.2,T);k(1.72,-ie-4,1.72,-10.4,T);k(-1.72,-5.6,-1.72,5.8,T);k(-xe-.1,-2.2,-xe-.1,2.2,T);
   k(IX+3.2,-Z+.1,X-.1,-Z+.1)});
  // ---- top level: gantry from grandstand to grandstand, a tower over each goal
  const GZ=Z+4.7;L.box(0,T-.4,0,3.6,.4,GZ*2,deck,{r:.06});for(const q of[-1,1])L.box(q*1.8,T-.5,0,.2,.42,Z*2-.2,plastic(C.navy),{r:.08,collide:false});
  for(const s of[-1,1])deco(arch(6,5.75,.82,mat(s>0?C.blue:C.red,{rough:.5,clear:.35}),mat(0xfff1d6,{rough:.5,clear:.35})),0,0,s*6.5);
  for(const s of[-1,1]){L._col(new THREE.TubeGeometry(archLine(6,5.75),14,.78,8),new THREE.Matrix4().makeTranslation(0,0,s*6.5));for(const q of[-1,1]){L.cyl(q*5.95,0,s*6.5,1.15,.22,plastic(C.navy))}L.box(0,5.9,s*6.5,3,.75,1.3,dark,{r:.1,collide:false})}
  both((s,r)=>{
   for(const q of[-1,1])L.box(q*1.6,R,s*-(IZ+.3),.4,T-R-.4,.4,paint(C.amber),{r:.08});
   L.box(s*-(IX+RW/2-.05),T-.4,0,RW-.1,.4,7,deck,{r:.06});L.box(s*-IX,T-.52,0,.2,.45,7,plastic(C.navy),{r:.08,collide:false});
   for(const q of[-1,1])for(const x of[IX+.25,X-.4])L.box(s*-x,R,q*3.2,.5,T-R-.4,.5,paint(s>0?C.coral:C.blue),{r:.1});
   for(const q of[-1,1])L.stairs(s*-(X-1.05),R,q*9.5,1.9,6,R,paint(C.teal),{ry:q>0?0:PI});
   // pitch to ring
   L.stairs(s*-(IX-1.2),0,s*13,2.4,6,R,paint(C.amber),{ry:r});L.box(s*-(IX-1.2),0,s*6,2.4,R,2,paint(C.teal),{r:.1});});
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
   L.box(fx,R-.3,s*-12.2,3,.3,8.8,deckD,{r:.04});for(const q of[-1,1])deco(mesh(new THREE.CapsuleGeometry(.13,8.3,4,12).rotateX(PI/2),plastic(C.amber)),fx+q*1.48,R-.06,s*-12.2);
   // free-standing wall-run board: with the ring front it makes a canyon to bounce along
   run(s*-8,0,s*10.5,12,4.3,.5,0,s>0?C.teal:C.coral,0xfff1d6);for(const x of[-13.6,-8,-2.4])L.box(s*x,0,s*10.5,.5,.35,1.5,dark,{r:.12});
   // high board on the ring
   run(s*-15.4,R,s*-(Z-.25),13,4.4,.4,0,main,0xfff1d6);
   // ---- cover
   L.box(s*3.6,0,s*-3.6,3,1.25,.9,plastic(C.coral),{ry:.25,r:.2});L.box(s*3.6,.42,s*-3.6,3.04,.34,.94,plastic(0xfff1d6),{ry:.25,r:.1,collide:false});
   L.cyl(s*-16.4,0,s*-10.2,.95,1.15,plastic(C.red),{n:28});for(const y of[.06,1.1])deco(mesh(torus(.95,.1,30).rotateX(PI/2),plastic(C.gold)),s*-16.4,y,s*-10.2);deco(mesh(cyl(.9,.9,.05,28),matte(0xfff1d6)),s*-16.4,1.16,s*-10.2);
   L.box(s*-5.2,0,s*-12.8,1.5,1.5,1.5,paint(C.violet),{ry:.5,r:.16});L.box(s*-6.9,0,s*-13.1,1.2,1.2,1.2,paint(C.amber),{ry:-.2,r:.14});L.box(s*-5.4,1.5,s*-12.8,.95,.95,.95,paint(C.teal),{ry:1.1,r:.12});
   L.box(s*-14.3,0,s*2.6,1.1,1.3,2.2,paint(C.teal),{ry:.15,r:.16});
   L.box(s*13.6,R,s*-(IZ+1.5),1.5,1.3,1.1,paint(C.sky),{ry:.2,r:.14});L.box(s*-(IX+1.5),R,s*-14,1.3,1.4,1.3,paint(C.amber),{ry:.4,r:.15});
   // giant football
   const bx=s*16,bz=s*-3.4,ic=new THREE.IcosahedronGeometry(1,0).attributes.position,seen=new Set(),fb=group(mesh(ball(1.25,36),plastic(0xfff6e6)));for(let i=0;i<ic.count;i++){const p=new THREE.Vector3().fromBufferAttribute(ic,i).normalize(),k=p.toArray().map(q=>q.toFixed(1)).join();if(seen.has(k))continue;seen.add(k);const m=mesh(new THREE.SphereGeometry(1.3,5,3,0,PI*2,0,.36),mat(C.charcoal,{rough:.4,flat:false}));m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),p);fb.add(m)}
   fb.rotation.set(.3,.4,.2);deco(group(fb),bx,1.22,bz);pillar(bx,bz,1.1,2.2);
  });
  // ---- the stands: five rows on each side, hanging over the street. In the middle of the long sides a grandstand without seats that you climb from the ring to the gantry
  const seats=[],rowA=S('planks',0xf2c48a),rowB=S('planks',0xe6ae6c),nav=paint(C.navy),TR=.8;
  const stand=(k,a,b,v0,v1)=>{const d=(v1-v0)/5,m=(a+b)/2,w=b-a;B(k,m,R,v0+.1,w,1.15,.2,nav,{r:.06});K(k,m,R+1.1,v0+.35,w,25,.5);
   for(let i=0;i<5;i++){const y=R+1.3+i*TR;B(k,m,y-1.1,v0+d*(i+.5),w,1.1,d+.02,i%2?rowB:rowA,{r:.03});B(k,m,y-1.18,v0+d*(i+.5),w-.5,.1,d-.04,paint(i%2?0xfff1d6:[C.red,C.amber,C.blue,C.teal][k]),{r:.03,collide:false,shadow:false});for(let u=a+.8+(i%2)*.5;u<b-.5;u+=1.15){const[x,z]=at(k,u,v0+d*(i+.5));seats.push([x,y,z,k*PI/2])}
    for(const e of[a,b])B(k,e,y-1.15,v0+d*(i+.5),.26,2,d+.04,nav,{r:.05})}
   for(const e of[a,b])K(k,e,R+.2,(v0+v1)/2,.4,25,v1-v0+.4)};
  for(const k of[1,3])stand(k,-Z,Z,X,OX);for(const k of[0,2]){stand(k,GS+.15,IX-.1,Z,OZ);stand(k,-IX+.1,-GS-.15,Z,OZ)}
  both((s,r)=>{const k=s>0?0:2,n=5,d=.96;                                                            // grandstand: benches left and right, a stair beside the gantry, a terrace on top
   for(const q of[-1,1]){for(let i=0;i<n;i++)B(k,q*5.7,R+.7*i-.4,Z+d*(i+.5),2.6,1.1,d+.02,paint([main(s),0xfff1d6][i%2]),{r:.06});
    const[x,z]=at(k,q*3.1,Z);L.stairs(x,R,z,2.6,GZ-Z,R,deck,{ry:r+PI});B(k,q*3.1,R-.4,Z+1.2,2.6,.4,2.4,deck);B(k,q*3.1,R+1.2,Z+3.6,2.6,.3,2.4,deckD)}
   B(k,0,R-.4,Z+2.35,3.4,R,4.7,paint(C.amber),{r:.05});D(k,mesh(extrude(star(1,.48),.06,.03),matte(0xfff1d6)),0,R+1.6,Z-.04,PI);
   B(k,0,T-.4,(GZ+BK)/2,GS*2+.3,.4,BK-GZ,deck,{r:.03});B(k,0,-.6,(OZ+BK)/2,GS*2+.3,T+.2,BK-OZ,cream,{r:.05});
   B(k,0,T,BK-.12,GS*2+.3,1,.24,nav,{r:.06});K(k,0,T,BK+.2,GS*2+2,25,.4);for(const q of[-1,1]){B(k,q*(GS+.05),T,(OZ+BK)/2,.24,1,BK-OZ,nav,{r:.06});K(k,q*(GS+.3),T-1,(OZ+BK)/2,.4,25,BK-OZ+.6)}
   B(k,-4.4,T,BK-1.1,2.8,1.15,.9,paint(C.teal),{r:.12});B(k,-4.4,T+1.15,BK-1.1,3,.1,1.1,plastic(0xfff1d6),{r:.05,collide:false});for(const u of[-5,-3.8])D(k,group(mesh(cyl(.03,.03,.4,6),plastic(C.charcoal),0,.2,0,-.3),mesh(ball(.1,10),plastic(C.red),0,.42,-.06)),u,T+1.25,BK-1.1);   // the commentators' desk
   B(k,4.6,T,GZ+1.6,1.5,1.3,1.2,paint(C.coral),{r:.14,turn:.3})});
  // ---- the outer wall: arches with bars look out over the village, painted walls between them
  const post=(k,u)=>{B(k,u,-.6,OZV(k)+.3,.9,6,.95,paint(C.amber),{r:.1});B(k,u,-.6,OZV(k)+.3,1.1,1.1,1.15,dark,{r:.1,collide:false})};
  const bay=(k,a,b,gate,i)=>{const m=(a+b)/2,w=b-a,v=OZV(k)+.3,c=shade(k,i);
   if(!gate){B(k,m,-.6,v,w,5.9,.6,cream,{r:.02});B(k,m,.5,v-.31,w-1.3,3.6,.08,paint(c),{r:.03,collide:false});if(i%2)marks.push([k,m,2.3,v-.4,2.27]);else D(k,group(mesh(torus(1,.17,28),matte(0xfff1d6)),mesh(cyl(.45,.45,.08,24).rotateX(PI/2),matte(0xfff1d6))),m,2.3,v-.38,PI);return}
   const o=Math.min(4.6,w-1.4);for(const q of[-1,1])B(k,m+q*(o/2+(w-o)/4),-.6,v,(w-o)/2,5.9,.6,cream,{r:.02});D(k,archBlock(o+.1,1.5,.66,paint(c)),m,3.8,v);B(k,m,-.6,v,o,1.6,.5,wood,{r:.05});B(k,m,1,v,o,.16,.7,plastic(C.navy),{r:.06,collide:false});
   for(let i=0;i<5;i++)B(k,m+(i-2)*o/5,1.1,v,.15,3.9,.15,plastic(0xfff6e6),{r:.05,collide:false});B(k,m,2.6,v,o,.14,.12,plastic(0xfff6e6),{r:.05,collide:false})};
  function OZV(k){return k%2?OX:OZ}
  for(const k of[0,1,2,3]){const v=OZV(k)+.3,e=k%2?Z:IX,E=k%2?OZ:OX,cc=half(k,C.coral,C.teal);
   if(k%2){const w=Z*2/7;for(let i=0;i<7;i++){bay(k,-Z+i*w,-Z+(i+1)*w,i%2<1&&i!==3,i);post(k,-Z+i*w)}post(k,Z)}
   else for(const q of[-1,1]){const g=GS+.15,h=(g+e)/2;bay(k,Math.min(q*g,q*h),Math.max(q*g,q*h),q>0,1);bay(k,Math.min(q*h,q*e),Math.max(q*h,q*e),q<0,2);post(k,q*(g+.3));post(k,q*h);post(k,q*e)}
   // upper band behind the last row, corner walls round the open yards
   for(const[a,b]of k%2?[[-e,e]]:[[-e,-GS-.15],[GS+.15,e]]){const n=Math.round((b-a)/4);B(k,(a+b)/2,5.2,v,b-a,4.4,.5,paint(cc),{r:.04});for(let i=0;i<=n;i++)D(k,mesh(cyl(.9,.9,.5,20).rotateX(PI/2),i%2?paint(C.amber):cream),a+(b-a)*i/n,9.6,v)}
   for(const q of[-1,1]){const w=E-e+.6,u=q*(e+w/2);B(k,u,-.6,v,w,5.6,.6,paint(at(k,u,v)[k%2]*(k%2?-1:1)>0?C.sky:C.coral),{r:.02});B(k,u,4.9,v,w+.2,.34,.9,plastic(C.navy),{r:.1,collide:false});B(k,u,-.6,v-.05,w,1.2,.7,dark,{r:.05,collide:false});for(let i=0,n=Math.round(w/2.6);i<n;i++){const y=2.2+(i%2)*.9;marks.push([k,u+(i-(n-1)/2)*2.35,y,v-.44,1.15,(k%2?0:2)+(at(k,u,v)[0]>0?1:0)+(at(k,u,v)[1]>0?4:0)]);D(k,group(mesh(cyl(.98,.98,.08,24).rotateX(PI/2),matte(i%2?C.red:C.blue)),mesh(cyl(.78,.78,.12,24).rotateX(PI/2),matte(C.amber))),u+(i-(n-1)/2)*2.35,y,v-.34)}}
   for(const q of k%2?[0]:[-1,1])K(k,q?q*(GS+OX+1)/2:0,-1,OZV(k)+.4,k%2?OZ*2+2:OX-GS+1,25,.8);
  }
  // corner towers with floodlights
  both(s=>{
   for(const q of[-1,1]){const x=q*(OX+2.55),z=s*(OZ+2.55),t=group(mesh(cyl(3.1,3.3,10,28),cream,0,5),mesh(cyl(3.45,3.45,.6,28),plastic(C.navy),0,10.2),mesh(cyl(2.5,2.5,2,24),paint(q*s>0?C.red:C.blue),0,11.4),mesh(cone(3.6,3.6,28),plastic(q*s>0?C.red:C.blue),0,14.1),mesh(ball(.45,16),plastic(C.gold),0,16));
     for(let i=0;i<8;i++){const a=i*PI/4;t.add(mesh(rbox(1.1,1.7,.3,.12,1),paint(C.amber),Math.sin(a)*3.12,7.4,Math.cos(a)*3.12,0,a))}
     const lamp=group(mesh(rbox(3.4,1.7,.5,.18),plastic(C.navy)));for(let i=0;i<6;i++)lamp.add(mesh(cyl(.42,.36,.2,18).rotateX(PI/2),glow(0xfff0c8,1.5),(i%3-1)*1.05,i<3?.4:-.4,.28));lamp.position.set(0,12.2,0);const lk=group(lamp);lk.rotation.y=Math.atan2(-x,-z);lamp.position.z=3;lamp.rotation.x=.35;t.add(lk);deco(t,x,0,z)}});
  // ---- the street: kiosks, giant snacks and crates as cover, stairs and pads up to the ring in the corner yards
  const kiosk=(k,u,v,dir,w,a,b,kind)=>{const f=dir>0?0:PI,g=group();                                  // dir 1: stands with its back to the pitch
   B(k,u,0,v+dir*.75,w,1.05,.9,paint(a),{r:.08});B(k,u,1.05,v+dir*.78,w+.2,.1,1.1,plastic(0xfff6e6),{r:.05,collide:false});for(const q of[-1,1])B(k,u+q*(w/2-.1),0,v+dir*1.15,.18,2.62,.18,plastic(0xfff6e6),{r:.05});
   g.add(mesh(rbox(w-.3,1.5,.06,.03),glow(0xffc873,.55),0,1.85,.05),mesh(rbox(w-.2,.08,.34,.03),wood,0,1.75,.2),mesh(rbox(w-.2,.1,.14,.03),dark,0,2.62,.08));const jar=[C.red,C.teal,C.amber,C.pink,C.sky];for(let i=0,n=Math.floor(w/.42);i<n;i++)g.add(mesh(cyl(.11,.1,.26+(i%3)*.07,10),plastic(jar[i%5]),(i-(n-1)/2)*.4,1.92+(i%3)*.035,.2));
   const A=awning(w+.3,1.75,plastic(a),plastic(0xfff6e6));A.position.set(0,2.78,.85);g.add(A);const it=snack[kind]();it.position.set(-w/2+.75,1.15,.8);it.scale.setScalar(.85);g.add(it);{const[x,z]=at(k,u+(dir>0?1:-1)*(-w/2+.75),v+dir*.8);treats.push({x,y:1.9,z,r:.75,kind,lo:.9});const[jx,jz]=at(k,u,v+dir*.2);treats.push({x:jx,y:2,z:jz,r:w*.4,kind:'jar',lo:1.5})}K(k,u,2.72,v+dir*.95,w+.3,.16,1.75);g.add(mesh(rbox(.5,.34,.4,.06),plastic(b),w/2-.7,1.32,.75),mesh(rbox(.4,.2,.05,.02),glow(0xbfe8ff,.8),w/2-.7,1.56,.62,-.4));D(k,g,u,0,v,f)};
  const big=(k,u,v,kind,h,rad)=>{const[x,z]=at(k,u,v),m=snack[kind]();treats.push({x,y:1.1*h,z,r:rad+.3,kind});deco(m,x,0,z,u,h);pillar(x,z,rad,1.15*h)},stack=(k,u,v,a,b,c,t)=>{B(k,u,0,v,1.5,1.4,1.5,paint(a),{r:.14,turn:t});B(k,u+1.45,0,v+.3,1.15,1.1,1.15,paint(b),{r:.12,turn:-t});B(k,u+.1,1.4,v,1,.95,1,paint(c),{r:.12,turn:t+.5})};
  both(s=>{const k=s>0?0:2,j=s>0?1:3;
   kiosk(k,-14.6,Z,1,4,shade(k,0),C.amber,'popcorn');kiosk(k,14.2,Z,1,4,shade(k,2),C.amber,'soda');kiosk(k,4.2,OZ,-1,3.6,shade(k,0),C.cream,'dog');kiosk(j,0,OX,-1,4.8,shade(j,2),C.amber,'cone');
   stack(k,-5,OZ-.95,C.violet,C.amber,C.teal,.3);big(k,9.6,OZ-1,'popcorn',1.5,.62);big(j,-4.8,X+1.1,'soda',1.6,.58);stack(j,8.6,OX-1.3,C.sky,C.coral,C.amber,.2);big(j,14.4,X+1.6,'popcorn',1.5,.62);
   big(k,-18.2,OZ-.95,'soda',1.6,.58);stack(k,.4,Z+.95,C.red,C.sky,C.amber,.35);D(j,snack.dog(),4.7,0,X+1,0,1.7);K(j,4.7,0,X+1,2.6,1,.95);{const[x,z]=at(j,4.7,X+1);treats.push({x,y:1,z,r:1.4,kind:'dog'})}
   const barrel=(k,u,v,c)=>{const[x,z]=at(k,u,v);L.cyl(x,0,z,.55,1.15,plastic(c),{n:20});for(const y of[.12,.58,1.04])deco(mesh(torus(.55,.06,22).rotateX(PI/2),plastic(C.gold)),x,y,z)};barrel(k,18.8,Z+1,C.teal);barrel(k,17.7,Z+.8,C.amber);barrel(k,-19.4,Z+1.1,C.coral);barrel(j,-18.6,OX-.9,C.red);barrel(j,18.4,OX-.9,C.teal);barrel(j,19.6,OX-1.2,C.amber);
   B(k,-10,0,OZ-1,3,.5,.7,wood,{r:.08});B(j,-14.2,0,OX-1,3,1.15,.9,plastic(C.amber),{r:.2});B(j,-14.2,.42,OX-1,3.04,.3,.94,plastic(0xfff1d6),{r:.1,collide:false});
   // yard with the stair to the ring; the other yard has a pad and a fountain-sized football cup
   L.box(s*(IX+1.7),0,s*-(Z+1.05),2.8,R,2.1,paint(C.teal),{r:.1});L.stairs(s*(IX+9.1),0,s*-(Z+1.05),2.1,6,R,paint(C.amber),{ry:s*PI/2});
   for(const v of[Z+.35,OZ-.8])D(j,mesh(ball(.2,12),glow(0xffd890,1.6)),0,3.3,v>Z+1?X+.5:X+.5);
   deco(group(mesh(lathe([[0,0],[.95,0],[.95,.3],[.55,.45],[.3,.7],[.25,1.1],[.7,1.5],[.95,2.3],[.98,2.5],[.86,2.5],[.6,1.7],[0,1.5]]),mat(C.gold,{rough:.25,metal:.85})),...[-1,1].map(q=>mesh(torus(.42,.09,20),mat(C.gold,{rough:.25,metal:.85}),q*1.12,1.95,0))),s*(OX-1.7),0,s*(OZ-1.7),.6);{const x=s*(OX-1.7),z=s*(OZ-1.7);pillar(x,z,.95,.3);pillar(x,z,.34,1.5);L._col(new THREE.CylinderGeometry(.95,.7,1.1,12),new THREE.Matrix4().makeTranslation(x,1.95,z))}treats.push({x:s*(OX-1.7),y:2.5,z:s*(OZ-1.7),r:1.3,kind:'cup'});
   // lamps under the stands
   for(const u of[-17,-10.2,-3.4,3.4,10.2,17]){lamps.push(at(j,u,X+3.6));D(j,group(mesh(cyl(.04,.04,1.25,6),plastic(C.navy),0,.82),mesh(cyl(.12,.34,.2,14),plastic(C.navy),0,.2),mesh(ball(.2,12),glow(0xffd890,1.8))),u,4.1,X+3.6)}
   for(const u of[-16.5,-10.5,10.5,16.5]){lamps.push(at(k,u,Z+3.3));D(k,group(mesh(cyl(.04,.04,1.25,6),plastic(C.navy),0,.82),mesh(cyl(.12,.34,.2,14),plastic(C.navy),0,.2),mesh(ball(.2,12),glow(0xffd890,1.8))),u,4.1,Z+3.3)}});
  for(const s of[-1,1]){L.light(s*(X+1.2),2.5,0,s>0?0xfff0dc:0xffd9a8,30,24);L.light(0,1.3,s*(Z+3.2),s>0?0xffd9a8:0xfff0dc,20,20)}                 // warm light in the middle of each street
  // strings of bulbs across the street and over the yards
  const bulb=[glow(0xffd890,1.9),glow(0xffb06a,1.5),glow(0xfff1d6,1.7)],cold=[glow(0xf4f9ff,1.9),glow(0xb9e0ff,1.6),glow(0xfff6e6,1.7)],string=(a,b,n,dip,set=bulb)=>{const p=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-dip*4*t*(1-t),a[2]+(b[2]-a[2])*t],g=group(mesh(tube([0,.2,.4,.6,.8,1].map(p),.018,8),plastic(C.navy)));for(let i=1;i<n;i++){const[x,y,z]=p(i/n);g.add(mesh(ball(.1,6),set[i%3],x,y-.12,z),mesh(cyl(.045,.045,.09,6),plastic(C.navy),x,y-.02,z))}g.traverse(o=>o.castShadow=false);L.add(g)};
  both(s=>{const k=s>0?0:2,j=s>0?1:3,go=(k,u,v0,v1)=>{const[x,z]=at(k,u,v0),[X1,Z1]=at(k,u,v1);string([x,4.1,z],[X1,4.7,Z1],7,.35,half(k,bulb,cold))};for(const u of[-13.6,-6.8,0,6.8,13.6])go(j,u,X+.1,OX);for(const u of[-19,-13.6,-7.9,7.9,13.6,19])go(k,u,Z+.1,OZ);
   for(const q of[-1,1]){if(q===s)string([s*X,3.4,q*Z],[s*OX,4.8,q*OZ],9,.3);string([s*OX,4.8,q*(Z-.5)],[s*(X-1),4.8,q*OZ],9,.5)}});
  const wide=1.5;L.sharp=[[-OX-wide,Z,OX+wide,OZ+wide],[-OX-wide,-OZ-wide,OX+wide,-Z],[X,-Z,OX+wide,Z],[-OX-wide,-Z,-X,Z]];          // the lens keeps the stands sharp although nobody walks there
  crowd?.(L,seats,{colors:[C.red,C.blue,C.amber,C.teal,C.pink,C.violet]});
  let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  // ---- scoreboard: real scores, redrawn only when something happens
  let ouch=0,sore=0,who='';const cv=document.createElement('canvas');cv.width=1024;cv.height=512;const g=cv.getContext('2d'),tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;
  redraw=()=>{g.fillStyle='#1d2740';g.fillRect(0,0,1024,512);g.fillStyle='#2a3658';for(let y=16;y<512;y+=32)for(let x=16;x<1024;x+=32){g.beginPath();g.arc(x,y,5,0,7);g.fill()}g.textAlign='center';g.textBaseline='middle';
    if(goal){g.fillStyle='#ffb52e';g.font='230px "Lilita One",sans-serif';g.fillText('GOAL!',512,215);g.fillStyle='#fff8ea';g.font='84px "Lilita One",sans-serif';g.fillText(goal,512,400);tex.needsUpdate=true;return}
    if(ouch>0){const w=['OUCH!','HEY!','STOP IT!','THAT TICKLES','OUCH AGAIN!'][Math.min(4,sore-1)];g.fillStyle='#ffb52e';g.font=(w.length>9?140:w.length>6?190:240)+'px "Lilita One",sans-serif';g.fillText(w,512,215);g.fillStyle='#fff8ea';g.font='84px "Lilita One",sans-serif';g.fillText(who,512,400);tex.needsUpdate=true;return}
    const A=(G.mode==='rounds'&&G.actors?.length?[...G.actors].sort((a,b)=>b.kos-a.kos).slice(0,4):[]);
    if(!A.length){g.fillStyle='#ffb52e';g.font='150px "Lilita One",sans-serif';g.fillText('TOYBOX',512,170);g.fillStyle='#fff1d6';g.font='110px "Lilita One",sans-serif';g.fillText('STADIUM',512,335)}
    else A.forEach((a,i)=>{const y=70+i*124;g.fillStyle='#'+(a.team>>>0).toString(16).padStart(6,'0');g.beginPath();g.roundRect(40,y-48,944,100,26);g.fill();g.fillStyle='#fff8ea';g.font='76px "Lilita One",sans-serif';g.textAlign='left';g.fillText(String(a.name||a.teamName||'').slice(0,14),80,y+4);g.textAlign='right';g.fillText(String(a.kos|0),944,y+4)});tex.needsUpdate=true};redraw();
  const sm=new THREE.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:.75,roughness:.5}),sb=group(mesh(rbox(12.6,7,1,.35),plastic(C.navy)),mesh(new THREE.PlaneGeometry(11.4,5.7),sm,0,0,.52),mesh(rbox(12.9,.7,1.3,.3),plastic(C.amber),0,3.5,0),mesh(rbox(12.9,.6,1.3,.28),plastic(C.amber),0,-3.4,0),mesh(extrude(star(1.5,.72),.4,.12),plastic(C.gold),0,4.9,.1));
  for(const q of[-1,1]){sb.add(mesh(rbox(1,14.6,1,.2),paint(C.red),q*5,-7.8,-.4));for(let i=0;i<5;i++)sb.add(mesh(ball(.28,14),glow(0xffd06a,1.8),q*6.05,-2.5+i*1.25,.6))}deco(sb,0,14.6,-(BK+1.2));L.block(0,11.1,-(BK+1.2),12.6,7,1,0,false);
  let calm=0;L.live(new THREE.Group(),(t,dt)=>{if(calm>0)calm-=dt||0;else sore=0;if(ouch>0&&(ouch-=dt||0)<=0)redraw()});
  // ---- toys that answer
  // the scoreboard complains, and names who did it
  toys.push({hit(p,k,e){if(Math.abs(p.x)>6.6+k||p.y<10.9-k||p.y>18.4+k||Math.abs(p.z+BK+1.2)>1+k||calm>3.55)return;calm=4;ouch=1.1;sore++;who=String(e?.a?.name||'').slice(0,16);redraw();sound(p,v=>v.tone({type:'triangle',f:196,f2:150,t:.5,g:.5}).tone({f:523,f2:415,t:.3,g:.2}).noise({f:1800,t:.04,g:.5}))}});
  // the inflatable arches: a rubber boing, and air puffs out where it was hit
  {const line=archLine(6,5.75).getSpacedPoints(24);let last=-9;toys.push({hit(p,k){const z=p.z>0?6.5:-6.5;if(Math.abs(p.z-z)>1.1+k||p.y>6.8+k||G.time-last<.08)return;const i=line.findIndex(q=>Math.hypot(p.x-q.x,p.y-q.y)<1.15+k);if(i<0||p.y<.3)return;last=G.time;const f=130+Math.sin(PI*i/24)*110;sound(p,v=>v.tone({type:'triangle',f:f*1.7,f2:f,t:.09,g:.4}).tone({f,f2:f*1.35,t:.28,g:.4,delay:.06}));pop({pos:{x:p.x,y:p.y,z:p.z},n:4,kind:'puff',colors:[0xffffff,p.z>0?C.blue:C.red],size:.3,speed:3,spread:.8,life:.45})}})}
  // the street lamps ring like a glockenspiel, every lamp its own note
  toys.push({shot(e){if(!e.dir||!e.pos||e.pos.y>6)return;const o=e.pos,d=e.dir;for(let i=0;i<lamps.length;i++){const[x,z]=lamps[i],a=x-o.x,b=4.15-o.y,c=z-o.z,t=a*d.x+b*d.y+c*d.z;if(t<.5||t>40||a*a+b*b+c*c-t*t>.13)continue;const p=new THREE.Vector3(x,4.15,z);if(G.world?.los&&!G.world.los(o,p))continue;const f=523*Math.pow(2,[0,2,4,7,9,12,14,16,19,21][i%10]/12);sound(p,v=>v.tone({f,t:.9,g:.35}).tone({f:f*2.76,t:.3,g:.14}).noise({f:3200,t:.02,g:.3}));pop({pos:p,n:9,kind:'spark',colors:[0xffe2a0,0xffffff],size:.07,speed:5,spread:1,life:.5,gravity:9,glow:2.5});return}}});
  toys.push({hit(p,k){for(const t of treats){if(Math.hypot(p.x-t.x,p.z-t.z)>t.r+k||p.y>t.y+.6+k||(t.lo&&p.y<t.lo-k)||G.time-(t.t??-9)<.12)continue;t.t=G.time;treat[t.kind](t.kind==='jar'&&!k?{x:p.x,y:p.y,z:p.z}:{x:t.x,y:t.y,z:t.z});if(!k)break}}});
  {const I=new THREE.InstancedMesh(extrude(star(.55,.27),.05,.02),matte(0xfff1d6).clone(),marks.length),M=new THREE.Matrix4(),R=new THREE.Matrix4(),st=marks.map(([k,u,y,v,s,yard])=>{const[x,z]=at(k,u,v);return{x,y,z,s,yard,ry:k*PI/2+PI,w:0,a:0,t:-99}}),set=(q,i)=>{const c=q.s*(1+Math.min(.22,q.w*.016));M.makeRotationY(q.ry).setPosition(q.x,q.y,q.z);M.multiply(R.makeRotationZ(q.a)).scale(new THREE.Vector3(c,c,c));I.setMatrixAt(i,M)};
   st.forEach(set);I.receiveShadow=true;I.computeBoundingSphere();let busy=false,run=0,last=-9;
   L.live(I,(t,dt)=>{if(!busy)return;busy=false;st.forEach((q,i)=>{if(!q.w)return;q.a+=q.w*dt;q.w*=Math.exp(-dt*1.5);if(q.w<.5){q.w=0;q.a=0}else busy=true;set(q,i)});I.instanceMatrix.needsUpdate=true});
   toys.push({hit(p,k){for(const q of st){if(Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)>q.s*.62+.2+k||G.time-q.t<.15)continue;q.t=G.time;q.w=17;busy=true;run=G.time-last<3?Math.min(run+1,9):0;last=G.time;const f=523*Math.pow(2,[0,2,4,7,9,12,14,16,19,21][run]/12);sound(q,v=>v.tone({f,t:.7,g:.3}).tone({f:f*2.76,t:.25,g:.12}).noise({f:2600,t:.02,g:.3}));pop({pos:{x:q.x*.985,y:q.y,z:q.z*.985},n:5,kind:'star',colors:[0xffd23e,0xfff1d6],size:.15,speed:4,spread:1,life:.6,gravity:6,glow:1.5});
     if(q.yard!=null&&st.every(o=>o.yard!==q.yard||G.time-o.t<14)){for(const o of st)if(o.yard===q.yard){o.w=26;o.t=G.time-20;party({x:o.x*.97,y:o.y,z:o.z*.97},14)}fans?.tell('clap',1.1,q,{dur:4});sound(q,v=>[523,659,784,1047].forEach((f,i)=>v.tone({type:'triangle',f,t:i>2?.8:.16,g:.35,delay:i*.11})))}}}})}      // every star of one wall within 14 s: fanfare
  // the football: roll into it, shoot it, stab it, blast it. Over the goal line it counts
  {const r=.52,o=new THREE.Vector3(0,r,3.7),p=o.clone(),v=new THREE.Vector3(),d=new THREE.Vector3(),ax=new THREE.Vector3(),N=new THREE.Group(),late=[];let by=null,idle=0,back=0,still=true,heard=-9;
   {const ic=new THREE.IcosahedronGeometry(1,0).attributes.position,seen=new Set();N.add(mesh(ball(r,28),plastic(0xfff6e6)));const m=mat(C.red,{rough:.4});for(let i=0;i<ic.count;i++){d.fromBufferAttribute(ic,i).normalize();const k=d.toArray().map(q=>q.toFixed(1)).join();if(seen.has(k))continue;seen.add(k);const c=mesh(new THREE.SphereGeometry(r*1.018,5,2,0,PI*2,0,.36),m);c.quaternion.setFromUnitVectors(ax.set(0,1,0),d);N.add(c)}}
   const B=bake(N);B.position.copy(p);
   const kick=(x,y,z,a)=>{v.x+=x;v.y+=y;v.z+=z;const l=v.length();if(l>24)v.multiplyScalar(24/l);by=a||by;still=false;idle=0;if(G.time-heard<.12)return;heard=G.time;sound(p,q=>q.thump(.7,150,.12).noise({type:'lowpass',f:1400,t:.05,g:.5}))},home0=()=>{pop({pos:p.clone(),n:8,kind:'puff',colors:[0xffffff],size:.4,speed:2,spread:1,life:.5});p.set(0,5.6,3.7);v.set(0,0,0);still=false;idle=back=0;by=null};
   toys.push({hit(q,k,e){if(!k||back)return;const l=Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z);if(l>k+r)return;const f=17*(1-l/(k+r)*.6)/(l||1);kick((p.x-q.x)*f,5,(p.z-q.z)*f,e.a)},
    shot(e){if(back||!e.dir||!e.pos)return;d.subVectors(p,e.pos);const t=d.dot(e.dir);if(t<0||t>60||d.lengthSq()-t*t>(r+.12)**2)return;const pr=e.def?.proj||{};if(G.world?.los&&!G.world.los(e.pos,p))return;if(late.length<6)late.push({t:pr.kind==='hitscan'||!pr.speed?.02:t/pr.speed,x:e.dir.x,z:e.dir.z,f:Math.min(13,4+(e.def?.damage||20)*(e.def?.pellets||1)*.09),a:e.a})},
    swing(a){if(!a||back)return;const x=p.x-a.pos.x,z=p.z-a.pos.z,l=Math.hypot(x,z),fx=-Math.sin(a.yaw),fz=-Math.cos(a.yaw);if(l<2.5&&Math.abs(p.y-a.pos.y)<2&&x*fx+z*fz>0)kick(fx*17,4.5+Math.max(0,a.pitch||0)*8,fz*17,a)}});
   L.live(B,(t,dt)=>{dt=Math.min(dt||0,.05);if(!dt||!G.world)return;if(back){back-=dt;if(back<=0){goal=null;redraw();home0()}}
    for(let i=late.length-1;i>=0;i--){const k=late[i];if((k.t-=dt)<=0){late.splice(i,1);if(!back)kick(k.x*k.f,2.2+k.f*.16,k.z*k.f,k.a)}}
    if(!back)for(const a of G.actors){if(!a.alive)continue;const x=p.x-a.pos.x,z=p.z-a.pos.z,l=Math.hypot(x,z),m=r+(a.radius||.4);if(l>m||p.y-r>a.pos.y+(a.height||1.6)||p.y+r<a.pos.y)continue;const nx=l?x/l:1,nz=l?z/l:0,s=a.vel.x*nx+a.vel.z*nz-(v.x*nx+v.z*nz);p.x=a.pos.x+nx*m;p.z=a.pos.z+nz*m;if(s>.3)kick(nx*s*1.35,Math.min(4,s*.22),nz*s*1.35,a)}
    if(still){if((idle+=dt)>14&&(Math.abs(p.x)>IX-.8||Math.abs(p.z)>IZ-.8||p.y>1.5))home0();B.position.copy(p);return}
    v.y-=15.7*dt;const sp=v.length();if(sp>.01){d.copy(v).divideScalar(sp);const h=G.world.ray(p,d,sp*dt+r);if(h){const k=v.dot(h.normal);if(k<0){v.addScaledVector(h.normal,-1.62*k);if(k<-3)sound(p,q=>q.thump(Math.min(.5,-k*.04),170,.09))}}}
    const x0=p.x;p.addScaledVector(v,dt);const y=G.world.ground(p.x,p.y+.25,p.z);if(y!=null&&p.y<y+r){p.y=y+r;if(v.y<0)v.y=v.y<-1.6?-v.y*.6:0;const f=Math.exp(-dt*.95);v.x*=f;v.z*=f;if(Math.hypot(v.x,v.z)<.12&&!v.y){v.set(0,0,0);still=true}}else if(y==null&&p.y<-3)home0();
    const g=Math.hypot(v.x,v.z);if(g>.05)B.rotateOnWorldAxis(ax.set(v.z/g,0,-v.x/g),g*dt/r);B.position.copy(p);
    if(!back&&Math.abs(x0)<=IX&&Math.abs(p.x)>IX-.05&&Math.abs(p.z)<2.5&&p.y<2.7){back=3.6;const a=by;goal=String(a?.name||'What a shot').slice(0,16);redraw();bus.emit('goal',{pos:p.clone(),a});for(const q of[-2.2,0,2.2])party({x:Math.sign(p.x)*(IX-1),y:1.4,z:q},22);fans?.tell('cheer',1.6,p,{a,dur:4});
     sound(p,q=>{for(const f of[220,277,330])q.tone({type:'sawtooth',f,t:.9,g:.16,lp:1500})});if(a){if(a.isMe)bus.emit('notice',{a,text:'Goal!',sub:'The whole stadium saw it',color:'#ffb52e'});if(a.alive&&a.hp<a.maxHp){const n=Math.min(30,a.maxHp-a.hp);a.hp+=n;bus.emit('heal',{a,amount:n})}}}})}
  // ---- flags on the rim: one shared cloth, waved once a frame
  const rim=(n,s,y)=>n<8?[(n<4?-1:1)*(8.6+n%4*3.6),y,s*(OZ+.3),0]:[s*(OX+.3),y,-17.5+(n-8)*7,0],fg=new THREE.PlaneGeometry(2.2,1.2,10,3).translate(1.15,0,0),fp=fg.attributes.position,base=fp.array.slice();[C.red,C.amber,C.blue,C.teal].forEach((c,i)=>{const l=[];for(let k=i;k<28;k+=4){const n=k%14,s=k<14?-1:1;l.push(rim(n,s,12.9))}
   const I=new THREE.InstancedMesh(fg,mat(c,{rough:.75}).clone(),l.length);I.material.side=THREE.DoubleSide;l.forEach((p,j)=>I.setMatrixAt(j,new THREE.Matrix4().makeTranslation(...p.slice(0,3))));I.computeBoundingSphere();L.live(I);if(!i)L.scatter(group(mesh(cyl(.07,.09,4,8),cream,0,2),mesh(ball(.16,10),plastic(C.gold),0,4.05)),Array.from({length:28},(_,k)=>{const n=k%14,s=k<14?-1:1;return rim(n,s,9.5)}))});
  L.live(new THREE.Group(),t=>{for(let i=0;i<fp.count;i++){const x=base[i*3];fp.array[i*3+2]=Math.sin(x*2.6-t*5)*.2*(x/2.2);fp.array[i*3+1]=base[i*3+1]+Math.sin(x*1.7-t*3.6)*.09*x}fp.needsUpdate=true;fg.computeVertexNormals()});
  // ---- beyond the walls: clay hills, round trees, a toy village, two balloons
  L.add(mesh(new THREE.CircleGeometry(320,48).rotateX(-PI/2),S('grass',0xb9d67e)),0,-.6,0);
  for(let i=0;i<26;i++){const a=i/26*PI*2+rnd()*.2,d=105+rnd()*95,w=26+rnd()*30;const h=mesh(new THREE.SphereGeometry(1,20,8,0,PI*2,0,PI/2),matte([0x8fc05a,0x7ab356,0xa9cc6a,0x6aa65c][i%4]),Math.sin(a)*d,-1,Math.cos(a)*d,0,rnd()*3,0,[w,9+rnd()*20,w*.8]);h.castShadow=false;L.group.add(h)}
  const ring=(n,r0,r1,s0,s1)=>Array.from({length:n},()=>{const a=rnd()*PI*2,d=r0+rnd()*(r1-r0);return[Math.sin(a)*d,-.6,Math.cos(a)*d,rnd()*6,s0+rnd()*(s1-s0)]});
  L.scatter(group(mesh(cyl(.35,.5,3,9),matte(C.darkwood),0,1.5),mesh(new THREE.SphereGeometry(2.2,12,7),matte(0x5da348),0,4.6),mesh(new THREE.SphereGeometry(1.5,9,6),matte(0x79ba52),1.2,5.7,.5),mesh(new THREE.SphereGeometry(1.4,9,6),matte(0x79ba52),-1.3,5.3,-.4)),ring(90,56,108,.9,2));
  L.scatter(group(mesh(cyl(.3,.4,2,8),matte(C.darkwood),0,1),mesh(cone(2,3.6,12),matte(0x3f8a5a),0,3.4),mesh(cone(1.5,3,12),matte(0x4f9c66),0,5.2)),ring(60,58,110,.9,1.8));
  [[C.coral,0xfff1d6],[C.sky,0xffe2b0],[C.amber,0xf6efe2]].forEach(([rf,w])=>L.scatter(group(mesh(rbox(6,4.4,5,.2,2),matte(w),0,2.2),mesh(extrude([[-3.7,0],[3.7,0],[0,3.4]],5.4,.12,2),matte(rf),0,4.4),mesh(rbox(1,2,1,.12,1),matte(C.red),1.7,7,.8),mesh(new THREE.BoxGeometry(1.2,2.3,.2),matte(C.darkwood),0,1.2,2.55),mesh(new THREE.BoxGeometry(1.1,1.1,.2),matte(C.navy),-1.9,2.5,2.52),mesh(new THREE.BoxGeometry(1.1,1.1,.2),matte(C.navy),1.9,2.5,2.52)),ring(12,62,98,1,1.6)));
  [[-62,34,-78,C.red],[74,42,-56,C.teal],[20,40,92,C.amber]].forEach(([x,y,z,c],i)=>{const b=group();for(let k=0;k<12;k++)b.add(mesh(new THREE.SphereGeometry(7,5,16,k*PI/6,PI/6).scale(1,1.12,1),k%2?matte(0xfff1d6):matte(c)));b.add(mesh(cyl(2.6,1.4,2.2,18),matte(c),0,-8),mesh(rbox(2.4,1.8,2.4,.3),matte(C.wood),0,-11.6));for(const q of[-1,1])for(const e of[-1,1])b.add(mesh(cyl(.07,.07,2.4,5),matte(C.darkwood),q,-9.9,e));const L2=new THREE.Group();L2.add(b);const o=group(),n0=L.dynamic.children.length;L.scatter(b,[[0,0,0,0,1]],{move:1});const ms=L.dynamic.children.slice(n0);L.live(o,t=>{for(const m of ms)m.position.set(x+Math.sin(t*.05+i)*6,y+Math.sin(t*.3+i*2)*1.5,z)});for(const m of ms){m.castShadow=false;m.frustumCulled=false}});
  // ---- gameplay spots
  both(s=>{const k=s>0?0:2,j=s>0?1:3,sp=(k,u,y,v,tu,tv)=>{const[x,z]=at(k,u,v),[a,b]=at(k,tu,tv);spawn(x,y,z,a,b)};
   L.pad(s*4.5,0,s*-8.3,8.6,[s*-3.1,0]);L.pad(s*-16.4,0,s*-13.2,5.6,[s*-1.6,s*-3.6]);L.pad(s*(IX+2.6),0,s*(Z+3.4),5.8,[0,s*-4.2]);
   spawn(s*-17.2,0,s*13.8,s*-2,s*11.4);spawn(s*9.6,0,s*-13.4,s*-4,s*-10);spawn(s*13.8,0,s*-8,0,0);
   spawn(s*-(IX+1.8),R,s*-10.5,s*-(IX+1.8),s*4);spawn(s*-(IX+1.8),R,s*(IZ+1.5),s*-8,s*18);spawn(s*13,R,s*-(IZ+3.3),0,s*-(IZ+2));spawn(s*-11,R,s*-4,s*-4,0);spawn(0,T,s*-12,0,0);
   sp(k,-12.2,0,Z+3.4,0,Z+3);sp(k,17.6,0,Z+3.4,0,Z+3);sp(j,12.6,0,X+3,0,X+2);sp(j,-11,0,X+3,0,X+2);for(const q of[-1,1])spawn(s*(IX+2.6),0,q*6,s*(IX+2.6),q*-8);   // two hidden starts in each players' tunnel
   sp(k,-1.6,T,OZ+1.4,0,0);
   {const[x,z]=at(k,2.2,OZ+1.5);L.shrine(x,T,z,s>0?0:PI)}L.shrine(s*(X+3.3),0,s*-(Z+3.95),s*PI/2);L.health(s*(X+.9),0,s*(OZ-.95));L.shrine(s*(IX+3),0,0,s*PI/2);L.health(0,0,s*(Z+3.2));                                 // the corner yards: a box beside the stair, a tin between cup and pad
   L.health(s*-(X-2.4),T,0)});
  L.shrine(0,0,0);                                               // three boxes along the long axis: the middle and one behind each goal, so the fight wanders
 }};
