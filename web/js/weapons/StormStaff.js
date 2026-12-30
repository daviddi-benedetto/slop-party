// Storm Staff: a lacquered thunder fork. A tame clay storm cloud floats between two gold-tipped horns: it is the ammo (fat when full, a wisp
// when empty). Live lightning jumps from horn to horn, and a ring of six red thunder drums clicks round one place with every shot.
const BLUE=0x1747c9,GOLD=0xf2ae38,ARC=0x59b7ff,TAU=Math.PI*2,HP=[0,.012,-.285],HR=.5;   // HP, HR: where the fork is joined to the shaft and how far it leans up
const NS=6,NP=7,NR=6,HS=1.22;                                                            // lightning: strands, points along each, sides; HS: size of the head
const TIP=[.079,0,-.222],cl=x=>Math.max(0,Math.min(1,x)),ez=x=>x*x*(3-2*x);
/** Rewrites one strand of lightning in place: a jagged fat wire from a to b, bowing forward by bow. r=0 hides it. */
function strand(u,i,ax,ay,az,bx,by,bz,amp,r,bow=0){const P=u.pos,N=u.nor,dx=bx-ax,dy=by-ay,dz=bz-az,l=Math.hypot(dx,dy,dz)||1,X=dx/l,Y=dy/l,Z=dz/l;
 let sx=Y,sy=-X,sz=0,m=Math.hypot(sx,sy);if(m<.1){sx=0;sy=Z;sz=-Y;m=Math.hypot(sy,sz)||1}sx/=m;sy/=m;sz/=m;const ux=Y*sz-Z*sy,uy=Z*sx-X*sz,uz=X*sy-Y*sx;   // two directions across the wire
 const flip=Math.random()<.5?-1:1;let o=i*NP*NR*3;for(let j=0;j<NP;j++){const f=j/(NP-1),e=Math.min(1,Math.min(f,1-f)*5)*amp,w=(j%2?1:-1)*(.35+.65*Math.random())*e*flip,h=(Math.random()*2-1)*e,q=r*(.55+.45*Math.sin(f*Math.PI))*(j===NP-1?.4:1),n=r>0?1:0;
  const x=ax+dx*f+sx*w+ux*h,y=ay+dy*f+sy*w+uy*h,z=az+dz*f+sz*w+uz*h-bow*Math.sin(f*Math.PI);
  for(let k=0;k<NR;k++,o+=3){const a=k/NR*TAU,c=Math.cos(a),s=Math.sin(a),nx=sx*c+ux*s,ny=sy*c+uy*s,nz=sz*c+uz*s;P[o]=x+nx*q;P[o+1]=y+ny*q;P[o+2]=z+nz*q;N[o]=nx*n;N[o+1]=ny*n;N[o+2]=nz*n}}}

export default {id:'StormStaff',name:'Storm Staff',desc:'Live lightning that leaps\nfrom one rival to the next',tier:4,cls:'staff',
 auto:true,aim:'zoom',recoil:[.6,.3],rpm:400,damage:12.5,head:1.5,mag:30,reload:1.6,equip:.45,spread:.8,pellets:1,knock:.6,range:30,move:1,
 proj:{kind:'chain',color:ARC,chain:3,speed:70,radius:.1,length:.8,life:1.2,trail:{color:ARC,width:.09,life:.2},
  build(k){const {mesh,ball,extrude,glow,group}=k,b=extrude([[.035,.2],[-.075,-.02],[-.012,-.02],[-.04,-.2],[.075,.035],[.014,.035]],.03,.014,2).rotateX(-Math.PI/2);   // a flying toy bolt with a hot heart
   return group(mesh(b,glow(ARC,2.2)),mesh(b,glow(0xffffff,3),0,0,0,0,0,0,[.55,1.5,.62]),mesh(ball(.05,14),glow(0xd8f0ff,3)))}},
 hip:[.305,-.3,-.26],hipRot:[.22,.17,-.12],adsDist:.52,zoom:.85,kick:.7,
 build(k){const {C,THREE,ball,lathe,tube,mesh,group,plastic,matte,mat,glow,bake}=k,V=THREE.Vector3,PI=Math.PI,torus=(R,r,n=22)=>new THREE.TorusGeometry(R,r,7,n),g=new THREE.Group(),S=new THREE.Group();
  const lac=mat(BLUE,{rough:.22,clear:1}),gold=mat(GOLD,{rough:.27,metal:.78}),hide=mat(0x8a4a28,{rough:.62}),china=plastic(C.cream),red=plastic(0xe2402f);
  const turn=(p,n=28)=>lathe(p,n).rotateX(-PI/2);                                 // [radius, distance forward]
  const curve=P=>new THREE.CatmullRomCurve3(P.map(p=>new V(...p)));
  const sweep=(c,rf,n=34,m=14)=>{const q=new THREE.TubeGeometry(c,n,1,m),a=q.attributes.position,o=new V();for(let i=0;i<=n;i++){c.getPointAt(i/n,o);const r=rf(i/n);for(let j=0;j<=m;j++){const x=i*(m+1)+j;a.setXYZ(x,o.x+(a.getX(x)-o.x)*r,o.y+(a.getY(x)-o.y)*r,o.z+(a.getZ(x)-o.z)*r)}}return q};
  const hoop=(f,r,t=.0045)=>mesh(torus(r,t,24),gold,0,0,-f);
  // shaft: blue lacquer swelling to both ends, a gold vine wound round it, a wrapped grip, a heavy gold foot
  S.add(mesh(turn([[.004,-.36],[.026,-.36],[.0235,-.3],[.0215,-.2],[.0215,-.1],[.0215,.1],[.0225,.17],[.026,.23],[.03,.262],[.004,.27]]),lac));
  const helix=(a,b,r,turns,ph)=>tube(Array.from({length:turns*10+1},(_,i)=>{const f=i/(turns*10),t=ph+f*turns*TAU;return[Math.cos(t)*r(f),Math.sin(t)*r(f),-(a+(b-a)*f)]}),.0034,turns*18);
  for(const p of[0,PI])S.add(mesh(helix(.106,.215,f=>.0215+.0035*f,1.5,p),gold),mesh(helix(-.11,-.315,f=>.0215+.002*f,2,p),gold));
  for(let i=0;i<10;i++)S.add(mesh(turn([[.02,-.0125],[.0265,-.0105],[.029,-.002],[.0285,.006],[.0245,.0125],[.02,.0125]],20),hide,0,0,.082-i*.0182,.17,.1));   // overlapping leather wrap
  for(let i=0;i<10;i++)for(const s of[-1,1])S.add(mesh(new THREE.CapsuleGeometry(.0021,.0085,2,6),china,s*.0062,.0288,.0835-i*.0182,PI/2-.1,0,s*.55));   // laced down the back with cream cord
  S.add(hoop(.1,.0245,.006),hoop(-.1,.0245,.006),hoop(.112,.023,.003),hoop(-.112,.023,.003),hoop(.218,.0265,.0055));
  S.add(mesh(turn([[.004,-.43],[.014,-.428],[.03,-.415],[.036,-.395],[.033,-.375],[.027,-.366],[.031,-.36],[.031,-.35],[.026,-.345],[.004,-.345]]),gold),mesh(ball(.0165,14),lac,0,0,.43));
  // neck: a gold cup, china insulators like on a pylon, then the socket the horns grow from
  S.add(mesh(turn([[.02,.222],[.031,.228],[.0335,.238],[.028,.246],[.02,.248]]),gold));
  const J=new THREE.Group();J.position.set(...HP);J.rotation.x=HR;J.scale.setScalar(HS);S.add(J);
  J.add(mesh(ball(.034,20),gold,0,0,.004),mesh(turn([[.02,.008],[.037,.012],[.041,.02],[.037,.028],[.02,.032]]),china),mesh(turn([[.004,.026],[.032,.03],[.034,.04],[.024,.052],[.004,.056]]),gold));
  g.add(bake(S));
  // horns: fat lacquer tines, gold hoops, cloud-scroll curls at the root, china and gold on the tips
  const F=new THREE.Group(),zAx=new V(0,0,1),o=new V(),t=new V();
  for(const s of[-1,1]){const c=curve([[s*.006,0,-.03],[s*.05,-.004,-.037],[s*.101,-.002,-.075],[s*.117,0,-.128],[s*.098,0,-.176],[s*.082,0,-.2]]),rf=u=>.028-.0135*u+.004*Math.sin(u*PI);
   F.add(mesh(sweep(c,rf),lac));
   for(const[u,w]of[[.3,.0055],[.355,.0032],[.71,.0048]]){const m=mesh(torus(rf(u)+.001,w,22),gold);c.getPointAt(u,o);c.getTangentAt(u,t);m.position.copy(o);m.quaternion.setFromUnitVectors(zAx,t);F.add(m)}
   const end=new THREE.Group();c.getPointAt(1,o);c.getTangentAt(1,t);end.position.copy(o);end.quaternion.setFromUnitVectors(new V(0,0,-1),t);F.add(end);
   end.add(mesh(turn([[.004,-.006],[.016,-.005],[.0185,0],[.016,.004],[.004,.005]],22),gold),mesh(turn([[.004,.002],[.019,.004],[.0215,.008],[.019,.012],[.004,.013]],22),china),mesh(ball(.0225,20),gold,0,0,-.027));
   const sp=curve(Array.from({length:15},(_,i)=>{const f=i/14,a=-1.9+f*7.2,r=.031*(1-f*.8);return[s*(.062+Math.cos(a)*r),.027-.004*f,-.052-Math.sin(a)*r]}));F.add(mesh(sweep(sp,u=>.0068-.0025*u,26,7),gold),mesh(ball(.0082,10),gold,s*.0635,.026,-.052));}
  const H=new THREE.Group();H.position.set(...HP);H.rotation.x=HR;H.scale.setScalar(HS);g.add(H);const horns=bake(F);H.add(horns);
  // thunder drums: six little barrels on a gold ring that turns round the neck
  const D=new THREE.Group();D.add(mesh(torus(.0365,.0055,26),gold));
  for(let i=0;i<6;i++){const d=group(mesh(lathe([[.004,-.012],[.0125,-.012],[.0158,0],[.0125,.012],[.004,.012]],14),red),mesh(lathe([[.0001,.0142],[.0105,.0138],[.0118,.0115]],12),china),mesh(torus(.0125,.0028,14),gold,0,.0115,0,PI/2),mesh(torus(.0125,.0024,14),gold,0,-.0105,0,PI/2)),a=i/6*TAU;d.position.set(-Math.sin(a)*.0465,Math.cos(a)*.0465,0);d.rotation.z=a;D.add(d)}
  const drums=bake(D);drums.position.set(0,0,-.196);g.add(drums);
  // the cloud: eight clay puffs, white on top and stormy below, lit from inside when it thunders
  const K=new THREE.Group(),cm=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.85,emissive:0x2a86ff,emissiveIntensity:.1}),top=new THREE.Color(0x93a6dc),low=new THREE.Color(0x1f2b60),cc=new THREE.Color();
  for(const[x,y,z,r]of[[0,.004,0,.036],[-.034,-.004,.004,.026],[.035,-.005,-.002,.027],[-.017,.02,-.004,.026],[.018,.024,.004,.029],[0,-.004,-.03,.024],[.004,-.002,.03,.025],[-.05,-.009,0,.0155],[.053,-.01,0,.0165]]){const b=ball(r,18);b.translate(x,y,z);const p=b.attributes.position,q=new Float32Array(p.count*3);
   for(let i=0;i<p.count;i++){cc.lerpColors(low,top,ez(cl((p.getY(i)+.02)/.07)));cc.toArray(q,i*3)}b.setAttribute('color',new THREE.BufferAttribute(q,3));K.add(mesh(b,cm))}
  const cloud=bake(K);H.add(cloud);
  // lightning: one small buffer, drawn twice (white-hot wire, then a soft blue glow round it)
  const n=NS*NP*NR,G=new THREE.BufferGeometry(),I=[];for(let s=0;s<NS;s++)for(let j=0;j<NP-1;j++)for(let q=0;q<NR;q++){const a=(s*NP+j)*NR+q,b=(s*NP+j)*NR+(q+1)%NR;I.push(a,b,a+NR,b,b+NR,a+NR)}
  G.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3).setUsage(THREE.DynamicDrawUsage));G.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(n*3),3).setUsage(THREE.DynamicDrawUsage));G.setIndex(I);
  const hm=new THREE.ShaderMaterial({uniforms:{uC:{value:new THREE.Color(0x0b57ff)},uG:{value:.009}},transparent:true,depthWrite:false,side:THREE.BackSide,
   vertexShader:'uniform float uG;varying vec3 vN,vV;void main(){vec4 p=modelViewMatrix*vec4(position+normal*uG,1.);vN=normalMatrix*normal;vV=-p.xyz;gl_Position=projectionMatrix*p;}',
   fragmentShader:'uniform vec3 uC;varying vec3 vN,vV;void main(){float f=abs(dot(normalize(vN),normalize(vV)));gl_FragColor=vec4(uC*1.7,smoothstep(0.,.75,f)*.85);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
  const wire=new THREE.Mesh(G,glow(0xf4fbff,3)),halo=new THREE.Mesh(G,hm);wire.frustumCulled=halo.frustumCulled=false;halo.renderOrder=2;H.add(wire,halo);
  H.updateMatrix();const u=g.userData;u.fx={pos:G.attributes.position.array,nor:G.attributes.normal.array,G,hm,cloud,cm,horns,drums,next:0,step:0,ang:0,was:0,size:1,boil:0};
  u.muzzle=new V(0,0,-.25).applyMatrix4(H.matrix);u.sight=new V(0,.24,0);return g},
 anim(g,s,dt){const u=g.userData.fx,F=s.fire,R=s.reload,on=R>=0,d=Math.min(dt||.016,.05);
  // a shot: the drums jump one place round, the horns ring apart like a tuning fork
  if(F>u.was+.2){u.step++;u.boil=Math.min(1,u.boil+.16)}else u.boil=Math.max(0,u.boil-d*(s.spin>.3?.15:.8));u.was=F;
  u.ang+=(u.step*TAU/6+(on?ez(R)*TAU:0)-u.ang)*(1-Math.exp(-d*26));u.drums.rotation.z=u.ang;u.drums.scale.setScalar(1+.12*F);
  const open=1+.13*F*Math.cos((1-F)*14)+(on?.1*Math.sin(cl(R)*Math.PI):0);u.horns.scale.x=open;
  // the cloud: size is ammo. Reloading blows it out, then a fresh one swells up with a bounce
  const want=on?(R<.3?s.ammo*(1-ez(R/.3)):1-(1-cl((R-.42)/.45))**3+.16*Math.sin(cl((R-.42)/.5)*Math.PI)):s.ammo;u.size+=(want-u.size)*(1-Math.exp(-d*18));
  const z=Math.max(.001,on&&R>.28&&R<.43?.001:.42+.62*u.size),b=u.cloud,w=1+.05*Math.sin(s.t*2.3)+.16*F,shake=.006*F+.0025*u.boil;
  b.position.set(Math.sin(s.t*61)*shake,.012+.005*Math.sin(s.t*1.9),-.114+Math.cos(s.t*53)*shake+.01*F);b.scale.set(z*w,z*(2-w)*(1+.04*Math.sin(s.t*3.1)),z*w);b.rotation.y=.22*Math.sin(s.t*.8);
  const flick=Math.sin(s.t*7.3)*Math.sin(s.t*11.9+1)>.72?.4:0;u.cm.emissiveIntensity=.05+flick+.9*F+.3*u.boil;
  // lightning: redrawn about 25 times a second, at once on a shot
  if(s.t<u.next&&s.t>u.next-1&&F<.9)return;u.next=s.t+.032+Math.random()*.02;const x=TIP[0]*open,y=TIP[1],e=TIP[2],live=on?ez(cl((R-.55)/.3)):1,rr=Math.random;
  strand(u,0,-x,y,e,x,y,e,.012+.006*F,(.0062+.004*F)*live,.012+.02*F);                       // tip to tip, always alive
  const cb=(s.t*1.7)%1;strand(u,1,-x,y,e,x,y,e,.014,(.0042-.002*cb+.002*F)*live,.02+.075*cb);   // a second arc stretches, snaps and starts again
  const L=rr()<.35+s.spin*.4+F,Q=rr()<.35+s.spin*.4+F;                              // the cloud spits at its horns
  strand(u,2,-.03*z,.01,-.14,-x,y,e,.01,(L?.003+.002*F:0)*live);strand(u,3,.03*z,.01,-.14,x,y,e,.01,(Q?.003+.002*F:0)*live);
  const a=rr()*TAU,l=.05+.13*F*rr();strand(u,4,0,y,e,Math.cos(a)*l*.7,Math.sin(a)*l*.7,e-.03-l,.014,F>.05?.0055*F:0);
  const q=rr()<.5?-1:1;strand(u,5,q*.119*open,.018,-.1,q*.092*open,.02,-.19,.012,(rr()<.3+u.boil*.5?.0023:0)*live);   // a stray one crawls along a horn
  u.G.attributes.position.needsUpdate=u.G.attributes.normal.needsUpdate=true;u.hm.uniforms.uG.value=.0085+.007*F},
 // "krr-ZAK": a dry crack, a few loose crackles and a ripping buzz; the thunder under it is long, so holding the trigger makes it roll
 fire(v){const j=.92+Math.random()*.16,r=Math.random;
  v.noise({type:'highpass',f:6500,f2:2400,t:.03,g:.5}).noise({f:3400*j,f2:700,q:.9,t:.075,g:.42});
  for(let i=0;i<3;i++)v.noise({f:2600+r()*3600,q:3,t:.011,g:.26-.05*i,delay:.03+i*.021+r()*.013});
  v.tone({type:'sawtooth',f:330*j,f2:74,t:.1,g:.24,drive:.6,lp:3000,fm:{f:113,d:150}}).tone({type:'square',f:1480*j,f2:260,t:.05,g:.11,lp:5200,fm:{f:190,d:420}})
   .noise({type:'lowpass',f:420,f2:70,t:.42,g:.3,delay:.02,a:.02}).tone({type:'sine',f:1864,t:.2,g:.03,delay:.02}).thump(.7,125*j,.12)},
 reloadSound(v){v.noise({f:1500,f2:260,t:.3,g:.22,a:.02});for(let i=0;i<6;i++)v.thump(.2+i*.05,170+i*14,.07,.5+i*.085);                 // the cloud blows out, six drums roll, a new one cracks alive
  v.noise({f:300,f2:1700,q:1.2,t:.42,g:.2,delay:.66,a:.2}).noise({type:'highpass',f:5200,f2:2200,t:.04,g:.34,delay:1.22}).noise({type:'lowpass',f:380,f2:70,t:.5,g:.34,delay:1.24}).tone({type:'triangle',f:932,f2:1864,t:.16,g:.1,delay:1.2})}};
