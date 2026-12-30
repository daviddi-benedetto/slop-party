// Laser Katana: a toy light-up sword. A curved slab of raspberry candy glass with a white-hot wavy edge, a brass guard, a navy cord wrap,
// and a lucky brass bell on a string that really swings. It gets hotter the more you slash, and cools down when you rest.
const HOT=0xff3f6c,TAU=Math.PI*2,sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const LEN=.6,Z0=-.112,bend=u=>.082*u*u;                                   // blade length, where it leaves the collar, how far it curves up to its back
let bladeTex=null,cuts=0;
/** The light inside the blade: u runs grip to tip, v runs edge (bottom) to back. A wavy temper line is what says katana. */
function light(k){return bladeTex||=k.canvasTex(1024,128,(g,w,h)=>{
 let G=g.createLinearGradient(0,0,0,h);G.addColorStop(0,'#4a0520');G.addColorStop(.3,'#860c34');G.addColorStop(.55,'#c01a48');G.addColorStop(1,'#ff5a5a');g.fillStyle=G;g.fillRect(0,0,w,h);
 const wave=x=>h*(.76+.035*Math.sin(x*.045)+.03*Math.sin(x*.019+1)+.022*Math.sin(x*.092+2)-.36*sm(.82,1,x/w));
 [[20,'rgba(255,48,60,.5)'],[11,'rgba(255,70,40,.9)'],[3,'#ff7a26'],[-6,'#ffa636'],[-17,'#ffe39a']].forEach(([o,c])=>{g.fillStyle=c;g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=4)g.lineTo(x,wave(x)-o);g.lineTo(w,h);g.fill()});
 g.lineCap='round';for(const[y,l,c]of[[.2,9,'rgba(255,120,120,.5)'],[.2,4,'#ffd2b0']]){g.strokeStyle=c;g.lineWidth=l;g.beginPath();g.moveTo(20,h*y);g.lineTo(w*.8,h*y);g.stroke()}   // the lit groove
 G=g.createLinearGradient(0,0,70,0);G.addColorStop(0,'rgba(255,244,214,.9)');G.addColorStop(1,'rgba(255,180,120,0)');g.fillStyle=G;g.fillRect(0,0,70,h)})}
/** Sweep a closed blade section along the curve. grow > 0 = a fatter copy for the halo. */
function bladeGeo(THREE,grow=0){const N=44,M=16,P=[],U=[],I=[],half=v=>(v<.1?.42*Math.sqrt(v/.1):v<.6?.42+.58*(v-.1)/.5:v<.92?1-.18*(v-.6)/.32:.82*Math.sqrt(Math.max(0,(1-v)/.08)))-(v>.68&&v<.9?.3*Math.sin((v-.68)/.22*Math.PI)*(1-grow*40>0?1:0):0);
 for(let i=0;i<=N;i++){const a=i/N,u=1-(1-a)**1.35,tip=sm(.8,1,u),top=bend(u)+.04-.01*u,h0=.083-.012*u,cut=u>.8?Math.sqrt(Math.max(0,1-((u-.8)/.2)**2)):1,h=Math.max(.004,h0*(.1+.9*cut)),T=.026*(1-.12*u)*(.3+.7*Math.sqrt(Math.max(.0,1-tip*.92)));
  for(let j=0;j<M*2;j++){const s=j<=M?1:-1,q=j<=M?j/M:(2*M-j)/M,v=.5-.5*Math.cos(q*Math.PI),x=s*(T*half(v)+grow*Math.sin(q*Math.PI)),y=top-h+h*v+grow*(v-.5)*2;P.push(x,y,Z0-LEN*u-(i===N?grow:0));U.push(u,v)}}
 for(let i=0;i<N;i++)for(let j=0;j<M*2;j++){const a=i*M*2+j,b=i*M*2+(j+1)%(M*2),c=a+M*2,d=b+M*2;I.push(a,b,c,b,d,c)}
 const c=P.length/3;P.push(0,bend(1)+.03,Z0-LEN-.003-grow);U.push(1,.5);for(let j=0;j<M*2;j++)I.push(N*M*2+j,N*M*2+(j+1)%(M*2),c);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g}
/** One flat cord wound round the oval grip; dir = which way it winds. It weaves over and under the other one. */
function cord(THREE,dir,off,z0,z1,turns){const N=84,P=[],I=[],S=[[-1,-.5],[-.8,.7],[-.3,1],[0,.72],[.3,1],[.8,.7],[1,-.5]],K=S.length,p=new THREE.Vector3(),t=new THREE.Vector3(),n=new THREE.Vector3(),b=new THREE.Vector3(),q=new THREE.Vector3();
 const at=(f,o)=>{const a=dir*f*turns*TAU+off,lift=.0021*Math.cos(f*turns*TAU*2+(dir>0?0:Math.PI)),bulge=1-.03*Math.sin(f*Math.PI);n.set(Math.cos(a)/.0245,Math.sin(a)/.0325,0).normalize();return o.set(Math.cos(a)*.0245*bulge+n.x*lift,Math.sin(a)*.0325*bulge+n.y*lift,z0+(z1-z0)*f)};
 for(let i=0;i<=N;i++){const f=i/N;at(Math.min(1,f+.004),q);at(Math.max(0,f-.004),t);t.subVectors(q,t).normalize();at(f,p);b.crossVectors(t,n).normalize();for(const[s,h]of S)P.push(p.x+b.x*s*.0088+n.x*h*.0038,p.y+b.y*s*.0088+n.y*h*.0038,p.z+b.z*s*.0088+n.z*h*.0038)}
 for(let i=0;i<N;i++)for(let j=0;j<K-1;j++){const a=i*K+j,c=a+K;I.push(a,a+1,c,a+1,c+1,c)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g}

export default {id:'LaserKatana',name:'Laser Katana',desc:'Wide sweeping cuts\naim to block, time it to bat shots back',tier:2,cls:'melee',
 auto:false,aim:'zoom',recoil:[0,0],rpm:176,damage:84,head:1,mag:1,reload:1,equip:.3,spread:0,pellets:1,knock:1.3,range:2.9,move:1.15,
 proj:{kind:'melee',color:HOT},melee:{reach:2.9,arc:100,time:0.34,style:'slash'},
 hip:[.285,-.215,-.47],hipRot:[.84,.36,-.56],adsDist:.4,zoom:.86,kick:1.1,
 build(k){const {C,THREE,rbox,cyl,ball,torus,extrude,lathe,tube,mesh,plastic,matte,metal,mat,glow,bake}=k,g=new THREE.Group(),s=new THREE.Group(),H=Math.PI/2;
  const brass=mat(0xf2b13c,{rough:.26,metal:.75}),dark=mat(0xa8691f,{rough:.45,metal:.6}),navy=mat(C.navy,{rough:.62}),cream=matte(C.cream),char=plastic(C.charcoal),hot=glow(0xff7a5c,2.2),oval=(r1,r2,h)=>cyl(r1,r2,h,28).rotateX(-H);
  // hilt: cream ray-skin core, two pairs of navy cords woven over it, brass caps, a brass lightning charm under the wrap
  s.add(mesh(oval(.0215,.0215,.235),cream,0,0,.055,0,0,0,[1,1.36,1]));
  for(let i=0;i<9;i++)for(let j=1;j<4;j++)for(const x of[-1,1]){const a=(j-2)*.36+(i%2?.18:0);s.add(mesh(ball(.0026,5),cream,x*Math.cos(a)*.0212,Math.sin(a)*.029,-.04+i*.024))}
  for(const o of[0,Math.PI])s.add(mesh(cord(THREE,1,o,-.05,.165,2.5),navy),mesh(cord(THREE,-1,o,-.05,.165,2.5),navy));
  const bolt=extrude([[.004,.02],[-.011,-.002],[-.002,-.002],[-.005,-.02],[.011,.004],[.002,.004]],.003,.0018,2);
  for(const x of[-1,1])s.add(mesh(bolt,brass,x*.0265,0,.055,H,x*H,0,1.05));
  s.add(mesh(oval(.0275,.0265,.026),brass,0,0,-.058,0,0,0,[1,1.32,1]),mesh(torus(.0265,.0034,20),dark,0,0,-.048,0,0,0,[1,1.32,1]),
   mesh(lathe([[0,.034],[.012,.0335],[.022,.029],[.0275,.019],[.029,.007],[.0285,-.004],[.0265,-.008]],28).rotateX(H),brass,0,0,.168,0,0,0,[1,1.32,1]),mesh(torus(.0282,.003,20),dark,0,0,.165,0,0,0,[1,1.32,1]),
   mesh(cyl(.011,.012,.005,20).rotateX(H),char,0,0,.202),mesh(rbox(.014,.0032,.003,.001,1),brass,0,0,.2055,0,0,.6));
  // guard: a fat four-lobed brass plate with a raised rim, four windows and enamel studs
  const lobe=(R,w,n=40)=>{const S=new THREE.Shape();for(let i=0;i<=n;i++){const a=i/n*TAU,r=R*(1+w*Math.cos(a*4));S[i?'lineTo':'moveTo'](Math.cos(a)*r*.94,Math.sin(a)*r*1.06)}return S},plate=lobe(.078,.075),rim=lobe(.083,.075,96);
  for(let i=0;i<4;i++){const a=i*H+H/2,p=new THREE.Path();p.absellipse(Math.cos(a)*.0475,Math.sin(a)*.052,.0115,.0165,0,TAU,true,a+H);plate.holes.push(p)}
  rim.holes.push(new THREE.Path(lobe(.0685,.075).getPoints().reverse()));
  s.add(mesh(extrude(plate,.012,.003,1),dark,0,0,-.082),mesh(extrude(rim,.02,.0055,2),brass,0,0,-.082));
  for(let i=0;i<4;i++){const a=i*H;for(const z of[-1,1])s.add(mesh(ball(.0085,10),plastic(C.cream),Math.cos(a)*.053,Math.sin(a)*.058,-.082+z*.009,0,0,0,[1,1,.6]))}
  // collar: the lamp housing the blade grows from, with glowing vents and a thumb button
  s.add(mesh(rbox(.056,.1,.05,.018,4),char,0,.001,-.112),mesh(rbox(.062,.108,.014,.007,2),brass,0,.001,-.138),mesh(rbox(.05,.09,.012,.004,1),hot,0,.001,-.1435));
  for(const x of[-1,1])for(const y of[-.024,0,.024])s.add(mesh(rbox(.006,.011,.024,.003,1),hot,x*.027,y,-.113));
  s.add(mesh(rbox(.024,.012,.026,.006,2),plastic(C.amber),0,.053,-.112));
  g.add(bake(s));
  // blade: one moulded piece lit from inside, plus a soft halo
  const U={uT:{value:0},uPulse:{value:-1},uHeat:{value:0}},tex=light(k),bm=new THREE.MeshPhysicalMaterial({color:0xc4164a,roughness:.3,clearcoat:.55,clearcoatRoughness:.12,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:1.15});
  bm.onBeforeCompile=S=>{Object.assign(S.uniforms,U);S.fragmentShader='uniform float uT,uPulse,uHeat;\n'+S.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   {float u=vEmissiveMapUv.x,a=(u-uPulse)*7.,b=(u-fract(uT*.42)*1.5+.2)*8.;float surge=exp(-a*a)*1.1+exp(-b*b)*.32;
   totalEmissiveRadiance*=1.+surge+.05*sin(u*46.-uT*9.)+uHeat*.35;totalEmissiveRadiance+=vec3(1.,.3,.03)*(uHeat*.5+surge*.15)*(1.-vEmissiveMapUv.y*.6);
   diffuseColor.rgb*=1.-.92*smoothstep(.12,.5,emissiveColor.g);}`)};
  bm.customProgramCacheKey=()=>'laserkatana';
  const hm=new THREE.ShaderMaterial({uniforms:{uC:{value:new THREE.Color(HOT)},uHeat:U.uHeat},transparent:true,depthWrite:false,
   vertexShader:'varying vec3 vN,vV;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
   fragmentShader:'uniform vec3 uC;uniform float uHeat;varying vec3 vN,vV;void main(){float f=max(0.,dot(normalize(vN),normalize(vV)));gl_FragColor=vec4(uC*(1.+uHeat),f*f*f*(.34+.3*uHeat));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
  const blade=new THREE.Group(),halo=new THREE.Mesh(bladeGeo(THREE,.02),hm);blade.add(mesh(bladeGeo(THREE),bm),halo);halo.renderOrder=2;g.add(blade);
  // lucky bell on a red string, tied to the guard's lower left lobe; it hangs along -Y and swings for real
  const L=.075,ch=new THREE.Group(),red=matte(C.red);ch.add(mesh(torus(.008,.0032,12),red,0,0,0,0,H),mesh(tube([[0,-.006,0],[.002,-.025,.001],[-.001,-.045,0],[0,-L+.012,0]],.0034,12),red),
   mesh(ball(.0075,12),red,0,-.022,0),mesh(torus(.006,.0022,10),dark,0,-L+.011,0),mesh(ball(.0195,16),brass,0,-L-.012,0),mesh(torus(.0195,.0026,16),dark,0,-L-.012,0,H),mesh(rbox(.005,.014,.03,.002,1),char,0,-L-.026,0),mesh(ball(.0055,8),char,0,-L-.023,0,0,0,0,[1,1,1]));
  const bell=bake(ch);bell.position.set(-.058,-.052,-.07);g.add(bell);
  const V=THREE.Vector3;g.userData.muzzle=new V(0,.075,Z0-LEN);g.userData.sight=new V(0,.12,0);
  g.userData.fx={U,blade,bell,heat:0,last:-1,lit:1,was:0,p:new V(),o:new V(),pv:new V(),v0:new V(),r:new V(0,-1,0),w:new V(),q:new THREE.Quaternion(),d:new V(),dn:new V(0,-1,0),L};return g},
 anim(g,s,dt){const f=g.userData.fx,U=f?.U;if(!U?.uT)return;const gap=s.t-f.last;f.last=s.t;dt=Math.min(dt||.016,.05);
  if(gap>.35&&s.t>.4)f.lit=0;                                             // just drawn: the blade shoots out of the collar
  f.lit=Math.min(1,f.lit+dt*4.2);const l=f.lit,grow=l>=1?1:1-(1-l)**3+Math.sin(l*Math.PI)*.09;
  if(s.fire>f.was+.2)f.heat=Math.min(1,f.heat+.24);else f.heat=Math.max(0,f.heat-dt*(s.spin>.4?.12:.42));f.was=s.fire;   // every slash stokes it, resting cools it
  U.uT.value=s.t%600;U.uHeat.value=Math.min(1.4,f.heat+s.fire*.45+(1-l)*.9);U.uPulse.value=s.fire>.01?1.15-s.fire*1.2:-1;
  const w=1+.1*s.fire;f.blade.scale.set(w,1,Math.max(.03,grow));
  // the bell: a pendulum in world space, so turning, jumping and slashing all throw it about
  g.updateWorldMatrix(true,false);f.p.copy(f.bell.position).applyMatrix4(g.matrixWorld);
  if(f.o.lengthSq()===0||gap>.35||f.p.distanceToSquared(f.o)>4){f.o.copy(f.p);f.v0.set(0,0,0);f.r.set(0,-1,0);f.w.set(0,0,0)}
  f.pv.subVectors(f.p,f.o).divideScalar(dt);f.o.copy(f.p);f.d.subVectors(f.pv,f.v0).divideScalar(dt).clampLength(0,70);f.v0.copy(f.pv);
  f.w.addScaledVector(f.d,-dt*4.5);f.w.y-=9.8*dt*8;f.w.multiplyScalar(Math.exp(-dt*3.2));f.w.addScaledVector(f.r,-f.w.dot(f.r)).clampLength(0,16);
  f.r.addScaledVector(f.w,dt).normalize();g.getWorldQuaternion(f.q).invert();f.d.copy(f.r).applyQuaternion(f.q);f.bell.quaternion.setFromUnitVectors(f.dn,f.d)},
 fire(v){const n=cuts++%3,p=[1,1.14,.86][n];                               // three cuts, three pitches, like the three swings on screen
  v.noise({type:'highpass',f:5200,f2:2600,t:.035,g:.32}).noise({f:1300*p,f2:5600*p,q:1.3,t:.17,g:.42,a:.035}).noise({f:7200,f2:3000,q:5,t:.26,g:.12,delay:.07,a:.02})
   .tone({type:'sawtooth',f:170*p,f2:62*p,t:.24,g:.26,a:.012,fm:{f:58,d:34},lp:1500,drive:.3}).tone({type:'triangle',f:620*p,f2:210*p,t:.16,g:.2,a:.01,fm:{f:31,d:60}})
   .thump(.6,120*p,.13,.05).tone({f:3136*p,t:.34,g:.05,delay:.1}).tone({f:4710*p,t:.2,g:.028,delay:.105})}};
