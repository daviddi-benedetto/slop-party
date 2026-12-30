// Spear: a toy boar spear. A fat steel leaf with a red enamel drop, brass wings, thick red cord and two cloth tails that really swing.
// The pale ash shaft is alive: its front shoots out like elastic on every stab, then it bends and twangs until it calms down.
const TAU=Math.PI*2,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
const Z0=-.4,LEN=.36,WIDE=.078,FAT=1.28;                                            // where the blade leaves the socket, how long and (half) how wide it is, and how much thicker than life it all gets
let woodTex=null,jabs=0;
/** Leaf outline: narrow neck, wide belly, blunt toy tip. */
const leaf=u=>u<.32?.36+.64*sm(-.04,.32,u):Math.pow(Math.max(0,1-Math.pow((u-.32)/.68,1.9)),.8);
/** Pale ash: long soft grain, two knots, darker rubbed ends. */
function ash(k){return woodTex||=k.canvasTex(256,1024,(g,w,h)=>{g.fillStyle='#dfae6c';g.fillRect(0,0,w,h);let s=7;const R=()=>(s=s*16807%2147483647)/2147483647;
 for(let i=0;i<46;i++){const x=R()*w,a=3+R()*7,f=.004+R()*.006,p=R()*9;g.strokeStyle=['rgba(150,88,40,.42)','rgba(246,212,156,.5)','rgba(184,122,62,.45)'][i%3];g.lineWidth=2+R()*6;
  for(const o of[-w,0,w]){g.beginPath();for(let y=-10;y<=h+10;y+=14)g.lineTo(x+o+Math.sin(y*f+p)*a,y);g.stroke()}}
 for(const[x,y]of[[70,330],[180,640]])for(let r=5;r>0;r--){g.strokeStyle=`rgba(128,74,34,${.75-r*.11})`;g.lineWidth=3;g.beginPath();g.ellipse(x,y,r*4.2,r*9,0,0,TAU);g.stroke()}})}
/** Loft a list of closed-section points [v,h] down the blade; v is a share of the half width, h a share of the thickness. */
function loft(THREE,sec){const N=32,K=sec.length,P=[],U=[],I=[];
 for(let i=0;i<=N;i++){const a=i/N,u=1-(1-a)**1.45,f=leaf(u),T=.0205*(1-.38*u)*Math.min(1,.12+f*1.5);for(const[v,h]of sec){P.push(v*f*WIDE,h*T,Z0-LEN*u);U.push(v*.5+.5,u)}}
 for(let i=0;i<N;i++)for(let j=0;j<K-1;j++){const a=i*K+j,b=a+1,c=a+K,d=c+1;I.push(a,b,c,b,d,c)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g}

export default {id:'Spear',name:'Spear',desc:'Outreaches every other blade\naim to block, time it to bat shots back',tier:2,cls:'melee',
 auto:false,aim:'zoom',recoil:[0,0],rpm:90,damage:92,head:1,mag:1,reload:1,equip:.3,spread:0,pellets:1,knock:1.6,range:5.2,move:1.05,
 proj:{kind:'melee',color:0xffe2ae},melee:{reach:5.2,arc:44,time:0.67,style:'stab'},
 hip:[.3,-.22,-.41],hipRot:[.66,.2,-.18],adsDist:.4,zoom:.86,kick:1.5,
 build(k){const {C,THREE,rbox,cylZ,ball,torus,extrude,lathe,tube,mesh,plastic,metal,mat,matte,bake}=k,g=new THREE.Group(),s=new THREE.Group(),H=Math.PI/2;
  // every hard part shares one bend (the further from the grip, the more it whips) and one stretch (the shaft ahead of the grip shoots out)
  const U={uFlex:{value:new THREE.Vector3()}},bend=m=>{m=m.clone();m.onBeforeCompile=S=>{S.uniforms.uFlex=U.uFlex;S.vertexShader='uniform vec3 uFlex;\n'+S.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.xy+=uFlex.xy*position.z*position.z*(position.z<0.?1.:-.7);transformed.z-=uFlex.z*(1.-smoothstep(-.23,-.06,position.z));')};m.customProgramCacheKey=()=>'spearbend';return m};
  const wm=mat(0xffffff,{rough:.5,clear:.35}).clone();wm.map=ash(k);
  const wood=bend(wm),brass=bend(mat(0xf2b13c,{rough:.26,metal:.75})),dark=bend(mat(0xa8691f,{rough:.45,metal:.6})),red=bend(mat(0xc4231d,{rough:.6})),enamel=bend(mat(0xd4141f,{rough:.12,clear:1})),
   steel=bend(mat(0x6f86a3,{rough:.34,metal:.65})),edge=bend(mat(0xf3f7ff,{rough:.2,metal:.55})),hide=bend(mat(0x4a2c1e,{rough:.7})),cream=bend(mat(C.cream,{rough:.5}));
  const ring=(z,R,r,m,n=22)=>mesh(torus(R,r,n),m,0,0,z),turn=(p,n=32)=>lathe(p,n).rotateX(-H);              // turn: lathe whose +y points forward
  const coil=(z0,z1,R,r,n)=>{const p=[],N=n*12;for(let i=0;i<=N;i++){const a=i/N*n*TAU;p.push([Math.cos(a)*R,Math.sin(a)*R,z0+(z1-z0)*i/N])}return tube(p,r,n*14)};
  // shaft: swells a little at the grip, like a turned broom handle but fatter
  s.add(mesh(turn([[.0175,-.36],[.0185,-.2],[.0205,-.04],[.0205,.06],[.0188,.2],[.018,.36]]),wood));
  s.add(mesh(coil(.062,-.058,.0212,.0058,12),hide),ring(.068,.0215,.0048,brass),ring(-.066,.0215,.0048,brass));                               // leather grip between brass rings
  s.add(mesh(cylZ(.0208,.0209,.03,28),red,0,0,-.112),mesh(cylZ(.0209,.021,.009,28),cream,0,0,-.093),mesh(cylZ(.0207,.0208,.009,28),cream,0,0,-.131));   // painted bands
  for(let i=0;i<5;i++)s.add(mesh(rbox(.017,.003,.0042,.0013,1),hide,0,.0184,-.158-i*.0105,0,i===4?.75:0));                                        // tally of knockouts, carved
  // brass end: a fat turned foot
  s.add(mesh(turn([[0,-.43],[.012,-.429],[.021,-.422],[.0265,-.409],[.0275,-.396],[.025,-.383],[.0215,-.374],[.0215,-.366],[.0255,-.361],[.0255,-.352],[.022,-.347],[.0225,-.315],[.019,-.31]]),brass),ring(-.370*-1,.0222,.003,dark),ring(.32,.0228,.003,dark));
  s.add(mesh(cylZ(.0208,.0208,.02,28),red,0,0,.29));
  // red cord under the socket: a fat tight coil, a cross lashing and a knot
  s.add(mesh(coil(-.232,-.312,.0218,.0068,7),red),ring(-.226,.0215,.0052,cream),ring(-.318,.0225,.0058,cream));
  for(const d of[-1,1])s.add(mesh(tube(Array.from({length:13},(_,i)=>{const f=i/12,a=d*(f*Math.PI*1.0)+H-d*H;return[Math.cos(a)*.029,Math.sin(a)*.029,-.236-.072*f]}),.0052,26),red));
  // socket with two stubby wings, the thing that makes it a boar spear and not a stick
  s.add(mesh(turn([[.021,.316],[.029,.32],[.031,.328],[.029,.336],[.025,.341],[.0245,.37],[.0275,.375],[.0285,.383],[.0265,.391],[.022,.398],[.017,.425],[.006,.436],[0,.437]]),brass),ring(-.345,.0252,.0034,dark),ring(-.393,.0258,.0032,dark));
  const wing=new THREE.Shape();wing.moveTo(0,-.017);wing.bezierCurveTo(.02,-.015,.034,-.014,.047,-.004);wing.bezierCurveTo(.064,.008,.06,.034,.044,.032);wing.bezierCurveTo(.034,.03,.036,.018,.024,.016);wing.lineTo(0,.017);
  for(const x of[-1,1]){const w=mesh(extrude(wing,.011,.0055,3),brass,x*.018,0,-.357,-H,0,0,[x,1,1]);s.add(w,mesh(ball(.0062,12),enamel,x*.066,.0085,-.376),mesh(ball(.0062,12),enamel,x*.066,-.0085,-.376))}
  // blade: raised spine, dished faces, then a bright ground edge
  const top=[[-.71,.5],[-.69,.62],[-.55,.6],[-.38,.62],[-.24,.7],[-.17,.95],[-.1,1.18],[0,1.28],[.1,1.18],[.17,.95],[.24,.7],[.38,.62],[.55,.6],[.69,.62],[.71,.5]];
  const bot=top.map(([v,h])=>[-v,-h]),er=[[.71,.5],[.86,.32],[.97,.13],[1,0],[.97,-.13],[.86,-.32],[.71,-.5]],el=er.map(([v,h])=>[-v,-h]);
  s.add(mesh(loft(THREE,top),steel),mesh(loft(THREE,bot),steel),mesh(loft(THREE,er),edge),mesh(loft(THREE,el),edge));
  // the enamel drop, set in brass, on both faces
  const zd=Z0-LEN*.3;for(const y of[-1,1]){s.add(mesh(torus(.0205,.0052,32).rotateX(H),brass,0,y*.0205,zd,0,0,0,[1,1,1.65]),mesh(ball(.0195,24),enamel,0,y*.0195,zd,0,0,0,[1,.52,1.65]));
   for(const z of[-.047,.045])s.add(mesh(ball(.0062,12),brass,0,y*.0235,zd+z,0,0,0,[1,.7,1]))}
  s.scale.set(FAT,FAT,1);g.add(bake(k.group(s)));
  // cloth tails: thick felt with a cream hem and a swallow cut, tied into the cord
  const felt=mat(0xcc2a22,{rough:.85}),hem=matte(C.cream),tails=[];
  for(const[i,L]of[[0,.15],[1,.118]]){const w=.0165,q=new THREE.Group(),wave=o=>{const p=o.attributes.position;for(let n=0;n<p.count;n++){const y=p.getY(n);p.setZ(n,p.getZ(n)+Math.sin(-y*46+i*2)*.0065*sm(0,.05,-y));p.setX(n,p.getX(n)*(1+.35*sm(0,L,-y)))}o.computeVertexNormals();return o};
   const strip=(a,b,cut,t)=>{const S=[];for(let n=0;n<=10;n++)S.push([-w,-(a+(b-a)*n/10)]);if(cut)S.push([0,-(b-cut)]);for(let n=10;n>=0;n--)S.push([w,-(a+(b-a)*n/10)]);if(a>.02)S.push([0,-(a-cut)]);return wave(extrude(S,t,.0022,2))};
   q.add(mesh(strip(0,L,.022,.0035),felt),mesh(strip(L-.03,L-.019,.022,.0052),hem),mesh(ball(.0125,14),felt,0,.001,0,0,0,0,[1,.85,1]));
   const b=bake(q);b.position.set((i?.021:-.022)*FAT,-.017*FAT,-.272+i*.012);g.add(b);tails.push({o:b,r:new THREE.Vector3(0,-1,0),w:new THREE.Vector3(),p:new THREE.Vector3(),v:new THREE.Vector3(),k:i?5.2:3.8,on:0})}
  // air torn open by the tip: only there during a stab
  const am=new THREE.ShaderMaterial({uniforms:{uA:{value:0},uC:{value:new THREE.Color(0xfff3d8)}},transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'uniform float uA;uniform vec3 uC;varying vec2 vU;void main(){float s=abs(sin(vU.x*12.566+.6))*.7+.3*abs(sin(vU.x*31.4));float a=smoothstep(.5,.9,s)*vU.y*smoothstep(1.,.86,vU.y)*uA;gl_FragColor=vec4(uC,a);\n#include <colorspace_fragment>\n}'});
  const air=new THREE.Mesh(lathe([[.135,.3],[.13,.43],[.112,.56],[.082,.68],[.038,.755],[.004,.775]],40).rotateX(-H),am);air.visible=false;air.renderOrder=2;g.add(air);
  const V=THREE.Vector3;g.userData.muzzle=new V(0,0,Z0-LEN);g.userData.sight=new V(0,.09,0);
  g.userData.fx={U,air,tails,kids:g.children.slice(),rest:g.children.map(c=>c.position.z),was:0,t:9,d:.5,last:-9,x:0,y:0,vx:0,vy:0,side:1,a:new V(),b:new V(),q:new THREE.Quaternion(),dn:new V(0,-1,0)};return g},
 anim(g,s,dt){const f=g.userData.fx;if(!f)return;dt=cl(dt||.016,.001,.05);
  if(s.fire>f.was+.2){const gap=s.t-f.last;f.last=s.t;f.d=gap>.15&&gap<.5?gap:.5;f.t=0;f.hit=false;f.side=-f.side}f.was=s.fire;f.t+=dt;           // stabs get quicker with cards: follow the real rhythm
  // drawn back, shot out, held for a blink, pulled home; the back end never swings into view
  const u=f.t/f.d,z=u<.16?.05*sm(0,.16,u):.05+.12*sm(.16,.3,u)-.17*sm(.44,.95,u),ext=u>=1||u<.16?0:u<.31?.22*((u-.16)/.15)**2:.22*(1-sm(.44,.9,u));
  for(let i=0;i<f.kids.length;i++)f.kids[i].position.z=f.rest[i]+z-(i?ext:0);
  if(u<1&&u>=.3&&!f.hit){f.hit=true;f.vy+=6.5;f.vx+=f.side*3.2}                                                                                   // full stretch: the shaft whips
  f.vx+=(-f.x*5200-f.vx*9)*dt;f.vy+=(-f.y*5200-f.vy*9)*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.U.uFlex.value.set(cl(f.x*2.2,-.3,.3),cl(f.y*2.2,-.3,.3),ext);
  const a=u<1?sm(.17,.28,u)*(1-sm(.36,.56,u)):0;f.air.visible=a>.01;f.air.material.uniforms.uA.value=a*.85;f.air.scale.z=1;f.air.rotation.z=f.side*u*2;
  // tails: pendulums in world space, so turning, jumping and stabbing all throw them about
  g.updateWorldMatrix(true,false);g.getWorldQuaternion(f.q).invert();
  for(const c of f.tails){f.a.copy(c.o.position).applyMatrix4(g.matrixWorld);if(!c.on||f.a.distanceToSquared(c.p)>4){c.on=1;c.p.copy(f.a);c.v.set(0,0,0);c.w.set(0,0,0);c.r.set(0,-1,0)}
   f.b.subVectors(f.a,c.p).divideScalar(dt);c.p.copy(f.a);f.a.subVectors(f.b,c.v).divideScalar(dt).clampLength(0,60);c.v.copy(f.b);
   c.w.addScaledVector(f.a,-dt*c.k).addScaledVector(f.b,-dt*c.k*.9);c.w.y-=dt*70;c.w.x+=Math.sin(s.t*2.1+c.k)*dt*3;c.w.multiplyScalar(Math.exp(-dt*4.5));c.w.addScaledVector(c.r,-c.w.dot(c.r)).clampLength(0,15);
   c.r.addScaledVector(c.w,dt).normalize();c.o.quaternion.setFromUnitVectors(f.dn,f.b.copy(c.r).applyQuaternion(f.q))}},
 fire(v){const p=[1,1.09,.94][jabs++%3];                                                                  // a held breath, a rush of air, then the wooden twang at full stretch
  v.noise({f:420*p,f2:3400*p,q:1.1,t:.17,g:.5,a:.09}).noise({type:'highpass',f:3000,f2:6500,t:.05,g:.26,delay:.125})
   .tone({type:'triangle',f:540*p,f2:215*p,t:.075,g:.42,delay:.13}).thump(.75,125*p,.15,.13)
   .tone({type:'triangle',f:148*p,f2:139*p,t:.36,g:.26,delay:.14,fm:{f:27,d:22},lp:1100}).tone({type:'sine',f:297*p,f2:280*p,t:.24,g:.12,delay:.14,fm:{f:27,d:34}})
   .tone({f:2480*p,t:.3,g:.035,delay:.135}).noise({type:'lowpass',f:900,f2:300,t:.12,g:.16,delay:.3,a:.04})}};
