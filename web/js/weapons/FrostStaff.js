// Frost Staff: three fat strands of pale wood twisted into one, opening into claws round a floating ice crystal. Frost creeps down the
// wood from the head, ten ice shards circle the crystal (they are the ammo), and a red knitted scarf keeps the poor thing warm.
const TAU=Math.PI*2,sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
const HEAD=.6,SHARDS=10;                                                       // how far forward the crystal floats; shards = magazine
let woodMat=null,knitMat=null,shotMat=null;
/** A fat bent limb: p(f)->[x,y,z], r(f) thickness, col(f,a,out) paint. Ends are rounded off. f runs 0..1. */
function limb(THREE,p,r,col,n=60,m=12,rep=6){const P=[],U=[],K=[],I=[],A=new THREE.Vector3(),B=new THREE.Vector3(),T=new THREE.Vector3(),N=new THREE.Vector3(0,1,0),Q=new THREE.Vector3(),c=[1,1,1];
 for(let i=0;i<=n;i++){const f=i/n;A.set(...p(Math.max(0,f-.004)));B.set(...p(Math.min(1,f+.004)));T.subVectors(B,A).normalize();N.addScaledVector(T,-N.dot(T)).normalize();Q.crossVectors(T,N);A.set(...p(f));
  const e=Math.sqrt(Math.max(.0004,1-Math.max(0,1-f/.025)**2))*Math.sqrt(Math.max(.0004,1-Math.max(0,(f-.965)/.035)**2)),R=r(f)*e;
  for(let j=0;j<=m;j++){const a=j/m*TAU,x=Math.cos(a),y=Math.sin(a),k=R*(1+.05*Math.sin(a*3+f*21)+.035*Math.sin(a*2-f*47));
   P.push(A.x+(N.x*x+Q.x*y)*k,A.y+(N.y*x+Q.y*y)*k,A.z+(N.z*x+Q.z*y)*k);U.push(j/m,f*rep);col(f,P[P.length-3],P[P.length-2],P[P.length-1],c);K.push(...c)}}
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j,b=a+m+1;I.push(a,b,a+1,a+1,b,b+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('color',new THREE.Float32BufferAttribute(K,3));g.setIndex(I);g.computeVertexNormals();return g}
/** A cut ice crystal along -Z. Every face has a pale bevelled rim and a deep blue heart. rings=[[forward,radius]…], first and last are points. */
function crystal(THREE,rings,sides=6,rough=.12,rim=.16){const P=[],K=[],pt=(i,j)=>{const[f,r]=rings[i],a=(j%sides+.5*(i%2)*0)/sides*TAU,w=1+rough*Math.sin((j%sides)*2.4+1);return[Math.cos(a)*r*w,Math.sin(a)*r*w,-f]};
 const deep=[.004,.13,.62],mid=[.03,.36,.92],pale=[.62,.9,1],V=(p,c)=>{P.push(...p);K.push(...c)};
 let nf=0;const face=q=>{const n=q.length,h=[1,.5,1.5,.75,1.25,.6][nf++*5%6],heart=[deep[0]+.05*(h>1?h-1:0),deep[1]*h,deep[2]*(.55+.45*h)],body=mid.map(x=>x*(.62+.38*h)),c=[0,1,2].map(k=>q.reduce((s,p)=>s+p[k],0)/n),L=Math.hypot(c[0],c[1])||1,inn=q.map(p=>p.map((x,k)=>mix(x,c[k],rim)+(k<2?c[k]/L*.0022:0)));
  for(let i=0;i<n;i++){const a=q[i],b=q[(i+1)%n],d=inn[i],e=inn[(i+1)%n];V(a,pale);V(b,pale);V(d,body);V(b,pale);V(e,body);V(d,body);V(d,body);V(e,body);V(c.map((x,k)=>x+(k<2?c[k]/L*.0015:0)),heart)}};
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<sides;j++){const a=pt(i,j),b=pt(i,j+1),c=pt(i+1,j+1),d=pt(i+1,j);face(rings[i][1]===0?[a,c,d]:rings[i+1][1]===0?[a,b,d]:[a,b,c,d])}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(K,3));g.computeVertexNormals();return g}
/** Ice that is lit from inside: its painted colours also glow, and its silhouette catches a cold rim of light. */
function iceMat(THREE,glow){const U={uG:{value:glow}},m=new THREE.MeshPhysicalMaterial({color:0xffffff,vertexColors:true,roughness:.14,clearcoat:1,clearcoatRoughness:.06,emissive:0x000000});m.userData.U=U;
 m.onBeforeCompile=S=>{S.uniforms.uG=U.uG;S.fragmentShader='uniform float uG;\n'+S.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  {float f=1.-abs(dot(normalize(vViewPosition),normal));totalEmissiveRadiance+=vColor.rgb*uG+vec3(.45,.8,1.)*f*f*f*(.35+uG*.4);}`)};m.customProgramCacheKey=()=>'frostice';return m}
const LONG=[[-.15,0],[-.065,.086],[.05,.094],[.185,0]];

export default {id:'FrostStaff',name:'Frost Staff',desc:'Ice shards that seek their target\nand chill whoever they hit',tier:4,cls:'staff',
 auto:false,aim:'zoom',recoil:[1.3,.25],rpm:100,damage:41,head:1.5,mag:SHARDS,reload:1.5,equip:.45,spread:1,pellets:1,knock:.6,range:100,move:1,
 // barely a trail, on purpose: in the old game its blue line covered the screen
 proj:{kind:'ball',color:0x8fdcff,speed:34,gravity:0,radius:.12,life:3,homing:1.3,frost:.35,trail:{color:0xbfeeff,width:.03,life:.07},
  build(k){const {THREE,group,mesh,bake}=k,M=shotMat||=iceMat(THREE,.5),g=group(mesh(crystal(THREE,[[-.15,0],[-.05,.07],[.03,.075],[.24,0]]),M));
   for(let i=0;i<3;i++){const a=i/3*TAU+.4;g.add(mesh(crystal(THREE,[[-.07,0],[-.01,.026],[.09,0]],5),M,Math.cos(a)*.085,Math.sin(a)*.085,.085,-Math.sin(a)*.4,Math.cos(a)*.4))}
   return bake(g)}},
 hip:[.225,-.262,-.29],hipRot:[.5,.13,-.1],adsDist:.62,zoom:.8,kick:1.2,
 build(k){const {C,THREE,rbox,ball,torus,lathe,mesh,group,matte,mat,bake,canvasTex}=k,V=THREE.Vector3,s=new THREE.Group(),PI=Math.PI,add=(...o)=>s.add(...o);
  // painted wood grain: long soft streaks and a few knots
  if(!woodMat){const t=canvasTex(256,512,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);let q=7;const R=()=>(q=q*16807%2147483647)/2147483647;g.lineCap='round';
    for(let i=0;i<46;i++){const x=R()*w,y=R()*h,l=90+R()*240,b=6+R()*12;g.strokeStyle=R()<.6?`rgba(150,92,48,${.25+R()*.35})`:`rgba(255,250,232,.8)`;g.lineWidth=2+R()*6;for(const oy of[-h,0,h])for(const ox of[-w,0,w]){g.beginPath();g.moveTo(x+ox,y+oy);g.bezierCurveTo(x+b+ox,y+l*.3+oy,x-b+ox,y+l*.7+oy,x+ox,y+l+oy);g.stroke()}}
    for(const[x,y]of[[70,120],[180,330]])for(const[r,c]of[[17,'rgba(150,96,54,.5)'],[11,'#f3dcb4'],[6,'rgba(120,74,40,.75)']]){g.fillStyle=c;g.beginPath();g.ellipse(x,y,r*.62,r*1.3,0,0,TAU);g.fill()}},{repeat:[1,1]});
   woodMat=new THREE.MeshStandardMaterial({map:t,vertexColors:true,roughness:.78})}
  // knitting: rows of fat V stitches
  if(!knitMat){const t=canvasTex(128,128,(g,w)=>{g.fillStyle='#a8a8a8';g.fillRect(0,0,w,w);g.lineCap='round';for(let y=-1;y<5;y++)for(let x=0;x<4;x++)for(const d of[-1,1]){for(const[lw,c]of[[13,'#e2e2e2'],[7,'#ffffff']]){g.strokeStyle=c;g.lineWidth=lw;g.beginPath();g.moveTo(x*32+16+d*12,y*32+4);g.lineTo(x*32+16+d*4,y*32+28);g.stroke()}}},{repeat:[1,1]});
   knitMat=new THREE.MeshStandardMaterial({map:t,bumpMap:t,bumpScale:1.6,vertexColors:true,roughness:.92,side:THREE.DoubleSide})}
  const brass=mat(0xf0ab3c,{rough:.28,metal:.75}),dark=mat(0xa5661f,{rough:.45,metal:.6}),navy=mat(0x2c4c86,{rough:.6}),snow=mat(0xf6fbff,{rough:.75}),ice=iceMat(THREE,.25),u0={};
  const turn=(p,n=28)=>lathe(p,n).rotateX(-PI/2);                                // [radius, forward]
  // the wood. Axis radius R(f), strand thickness, and how the three strands open into claws of different length
  const claw=[{a:-PI/2+.32,w:.16,end:.83,in:.035,r:.0265},{a:-PI/2+.32+TAU/3,w:.15,end:.72,in:.1,r:.0245},{a:-PI/2+.32-TAU/3,w:.15,end:.72,in:.1,r:.0245}],Z0=-.36,TW=15;
  const path=c=>f=>{const z=mix(Z0,c.end,f),o=sm(.35,.54,z),i=sm(.58,c.end,z),R=mix(mix(.0225,c.w,o),c.in,i*i*.9+i*.1),a=c.a+(Math.min(z,.42)-.42)*TW+Math.max(0,z-.42)*1.3;return[Math.cos(a)*R,Math.sin(a)*R,-z]};
  const thick=c=>f=>{const z=mix(Z0,c.end,f);return mix(c.r*(.9+.1*Math.sin(z*26+c.a)),.0135,sm(.46,c.end,z))};
  const paint=(f,x,y,z,o)=>{const d=Math.hypot(x,y),F=-z,crease=F<.42?mix(.4,1,sm(.024,.041,d)):mix(mix(.4,1,sm(.024,.041,d)),1,sm(.42,.48,F)),fr=.85*sm(.52,.8,F+.05*Math.sin(x*90)*Math.sin(y*70+F*40));o[0]=mix(1,.58,fr)*crease;o[1]=mix(.78,.85,fr)*crease**1.25;o[2]=mix(.5,1,fr)*crease**1.5};
  for(const c of claw)add(mesh(limb(THREE,path(c),thick(c),paint,84,12,5),woodMat));
  // snow resting on the upper side of the claws, fat icicles under them
  for(const[c,fs]of[[claw[0],[.66,.74,.82]],[claw[1],[.8]],[claw[2],[.8]]])for(const f of fs){const q=path(c)(f),t=thick(c)(f);add(mesh(ball(.019,12),snow,q[0],q[1]+t*.72,q[2],0,0,0,[1,.62,1.5]))}
  for(const[i,f,l]of[[0,.9,.6],[0,.955,.42],[1,.8,.62],[1,.9,.42],[2,.82,.72],[2,.92,.45]]){const q=path(claw[i])(f),t=thick(claw[i])(f);add(mesh(crystal(THREE,[[-.012,.011],[.0,.014],[.085,0]],6,.1,.12),ice,q[0],q[1]-t*.7,q[2],-PI/2,0,0,[1,1,l]))}
  // a sprig growing from the shaft, with one frosted bud
  const tw=f=>[.03+.034*f,.014+.022*f,-.135-.03*f];add(mesh(limb(THREE,tw,f=>.0155-.002*f,paint,12,10,1),woodMat),mesh(ball(.0165,14),snow,.062,.043,-.164,0,0,-.5,[1.05,.55,1.05]));
  // grip: navy leather wound round the wood, cream stitches, brass rings
  add(mesh(turn([[.036,-.095],[.0445,-.092],[.0455,0],[.0445,.092],[.036,.095]]),navy));
  const N=7;for(let i=0;i<N;i++)add(mesh(new THREE.TorusGeometry(.0425,.0068,7,26),navy,0,0,.078-i*.026,.16));
  for(let i=0;i<N-1;i++)for(const x of[-1,1])add(mesh(rbox(.0035,.0035,.013,.0016,1),snow,x*.02,.043,.065-i*.026,0,x*.6));
  for(const z of[-.098,.098])add(mesh(torus(.0445,.0085,30),brass,0,0,z),mesh(torus(.0445,.005,24),dark,0,0,z*1.12));
  // collar under the claws, with rivets; pommel with a small ice stone
  add(mesh(turn([[.036,.29],[.047,.292],[.051,.299],[.047,.306],[.0445,.311],[.0455,.342],[.049,.348],[.056,.355],[.053,.364],[.04,.367]],32),brass));
  for(let i=0;i<8;i++){const a=(i+.5)/8*TAU;add(mesh(ball(.0052,8),dark,Math.cos(a)*.0455,Math.sin(a)*.0455,-.327))}
  add(mesh(turn([[.0001,-.392],[.018,-.391],[.031,-.383],[.042,-.368],[.047,-.35],[.045,-.336],[.051,-.33],[.051,-.318],[.04,-.314]],30),brass),mesh(crystal(THREE,[[-.026,0],[-.008,.02],[.012,.02],[.02,0]]),ice,0,0,.392));
  // scarf: a fat knitted loop, a knot, and two tails that hang and flap
  const RED=[.86,.1,.07],CRM=[1,.9,.74],knit=(g,fn)=>{const p=g.attributes.position,c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++)c.set(fn(p.getX(i),p.getY(i),p.getZ(i)),i*3);g.setAttribute('color',new THREE.BufferAttribute(c,3));return g},reps=(g,x,y)=>{const q=g.attributes.uv;for(let i=0;i<q.count;i++)q.setXY(i,q.getX(i)*x,q.getY(i)*y);return g};
  const loop=(R,r)=>knit(reps(torus(R,r,40),12,2),()=>RED);
  add(mesh(loop(.05,.0165),knitMat,0,0,-.245,.12,0,0,[1,1,1.25]),mesh(loop(.047,.014),knitMat,0,.002,-.213,-.16,.1,0,[1,1,1.2]),mesh(knit(reps(ball(.025,16),3,2),()=>RED),knitMat,-.055,-.02,-.23,0,0,.6,[.9,1.15,1.1]));
  const g=bake(s),u=g.userData,strip=(y0,l,w)=>knit(reps(rbox(w,l,.015,.0072,3).translate(0,-l/2,0),1,l>.06?1.4:1),(x,y)=>{const d=y0-y;return d>.098&&d<.112||d>.122&&d<.136?CRM:RED});
  u.tails=[[-.062,-.028,-.238,.05,-.3],[-.052,-.036,-.214,.046,.12]].map(([x,y,z,w,rz],i)=>{const a=new THREE.Group(),b=new THREE.Group();a.position.set(x,y,z);a.rotation.set(-.5,.5,rz);b.position.y=-.072;
   const fr=group(mesh(strip(.072,.082-.018*i,w),knitMat));for(let j=0;j<4;j++)fr.add(mesh(knit(new THREE.CapsuleGeometry(.0045,.014,3,7),()=>CRM),knitMat,(j-1.5)*w*.24,-.09+.018*i,0));
   a.add(mesh(strip(0,.082,w),knitMat),b);b.add(bake(fr));a.userData.b=b;a.userData.rz=rz;g.add(a);return a});
  // the crystal, the shards that circle it, and a little snow that falls off it
  u.ice=iceMat(THREE,.3);u.gem=mesh(crystal(THREE,LONG),u.ice,0,0,-HEAD);g.add(u.gem);
  u.sh=new THREE.InstancedMesh(crystal(THREE,[[-.028,0],[-.004,.0145],[.036,0]],5,.12,.24),u.ice,SHARDS);u.fl=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.0034),mat(0xf2fbff,{glow:.6,emissive:0xbfe8ff,rough:.6}),12);
  for(const i of[u.sh,u.fl]){i.frustumCulled=false;g.add(i)}
  u.o=new THREE.Object3D();u.sc=new Float32Array(SHARDS).fill(1);u.turn=0;u.orb=0;u.hop=0;u.hv=0;u.flap=0;u.was=0;
  u.muzzle=new V(0,0,-HEAD-.17);u.sight=new V(0,.2,-.1);return g},
 anim(g,s,dt){const u=g.userData,o=u.o,F=s.fire,R=s.reload,on=R>=0,d=Math.min(dt||0,.05),t=s.t;
  const grow=on?(R<.5?1-sm(.02,.2,R):sm(.5,.8,R)*(1+.18*Math.sin(sm(.5,.95,R)*Math.PI))):1;           // reload: the crystal melts away and freezes anew
  if(F>u.was+.3){u.hv+=1.5;u.flap=1}u.was=F;u.hv+=(-u.hop*420-u.hv*17)*d;u.hop+=u.hv*d;u.flap*=Math.exp(-d*3.2);   // each shot kicks the crystal forward on a spring
  u.turn+=d*(.75+s.spin*.8+F*16+(on?6:0));u.orb+=d*(.9+s.spin*1.1+F*5+(on?3:0));
  const G=u.gem,q=Math.max(.001,grow);G.rotation.z=u.turn;G.position.set(0,.004*Math.sin(t*1.9),-HEAD-u.hop+.004*Math.sin(t*1.3));G.scale.set(q*(1-F*.16),q*(1-F*.16),q*(1+F*.28));
  u.ice.userData.U.uG.value=.3+.05*Math.sin(t*2.1)+1.5*F+(on?.7*sm(.5,.75,R)*(1-sm(.8,1,R)):0);
  const have=Math.ceil(s.ammo*SHARDS-.01);
  for(let i=0;i<SHARDS;i++){const want=on?(R>.55+i*.035?1:i<have&&R<.1?1:0):i<have?1:0;u.sc[i]+=(want-u.sc[i])*Math.min(1,d*16||1);
   const a=u.orb+i/SHARDS*TAU,r=.127+.006*Math.sin(t*2+i*2.1)+F*.014,k=Math.max(.001,u.sc[i]);o.position.set(Math.cos(a)*r,Math.sin(a)*r,-HEAD+.02+.018*Math.sin(a*2+t*.8)-u.hop*.6);o.rotation.set(0,0,a);o.scale.setScalar(k*(1+.5*k*(1-k)*4));o.updateMatrix();u.sh.setMatrixAt(i,o.matrix)}
  u.sh.instanceMatrix.needsUpdate=true;
  for(let i=0;i<12;i++){const p=(t*(.34+.03*(i%5))+i*.618)%1,a=i*2.4;o.position.set(Math.cos(a)*(.07+.03*p)+.012*Math.sin(t*2+i),Math.sin(a)*.03-.17*p,-HEAD+.07*Math.sin(i*5.1));o.rotation.set(t+i,t*1.3,i);o.scale.setScalar(Math.max(.001,Math.sin(p*Math.PI)*(1+F)));o.updateMatrix();u.fl.setMatrixAt(i,o.matrix)}
  u.fl.instanceMatrix.needsUpdate=true;
  u.tails.forEach((T,i)=>{const w=Math.sin(t*2.3+i*1.4),f=u.flap*Math.sin(t*19+i);T.rotation.x=-.5+.07*w-u.flap*.75+f*.2;T.rotation.z=T.userData.rz+.05*Math.sin(t*1.7+i*2);T.userData.b.rotation.x=.16+.12*Math.sin(t*2.3+i*1.4-.9)-u.flap*.5+f*.4})},
 // "ksshh-TIING": a snap of cracking ice, a cold breath that rushes away, and a glass chime that is never quite the same note
 fire(v){const p=[1,1.122,1.26,.944][Math.random()*4|0];
  v.noise({type:'highpass',f:6800,f2:3800,t:.022,g:.42}).noise({f:3100,f2:1500,q:3.5,t:.045,g:.42,delay:.012}).noise({f:900,f2:5200,q:1.1,t:.2,g:.26,a:.03})
   .tone({f:1480*p,f2:1440*p,t:.34,g:.17}).tone({f:2218*p,f2:2190*p,t:.24,g:.1,delay:.012}).tone({f:3975*p,t:.15,g:.06,delay:.02})
   .tone({type:'triangle',f:740*p,f2:240*p,t:.13,g:.3}).thump(.62,150,.13)},
 reloadSound(v){v.noise({f:2600,f2:500,t:.22,g:.22,a:.03}).tone({f:1200,f2:300,t:.26,g:.1}).noise({type:'highpass',f:2500,f2:7000,t:.45,g:.12,delay:.68,a:.3}).thump(.4,120,.12,.76);   // melts, then creaks as it freezes over
  for(let i=0;i<SHARDS;i++)v.tone({f:1175*2**([0,2,4,7,9,12,14,16,19,21][i]/12),t:.13,g:.075,delay:.83+i*.052}).noise({type:'highpass',f:5200,t:.012,g:.14,delay:.83+i*.052});v.tone({f:2350,t:.4,g:.08,delay:1.38})}};
