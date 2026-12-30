// Throwing Knives: three fat circus knives fanned out of a ratchet hub by their ring pommels. The front one flies, the hub clicks round,
// the next takes its place; the fan closes as the hand runs out, and a reload folds it shut and snaps it open full again.
const TAU=Math.PI*2,sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},FAN=.5,B0=.106,BL=.198;   // angle between knives; where the blade starts, how long it is
let steel=null,paintM=null,throws=0;
/** One material for every painted part; the colour lives in the geometry, so a whole knife is three meshes. */
const paint=(k,g,c)=>{const n=g.attributes.position.count,a=new Float32Array(n*3),q=new k.THREE.Color(c);for(let i=0;i<n;i++)q.toArray(a,i*3);g.setAttribute('color',new k.THREE.BufferAttribute(a,3));return g};
const coat=k=>paintM||=new k.THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.38,clearcoat:.6,clearcoatRoughness:.25});
const tipQ=t=>Math.max(0,(t-.6)/.4),wide=t=>(.0215+.0125*sm(.1,.2,t)+.003*sm(.2,.6,t)-.003*Math.exp(-(((t-.085)/.035)**2)))*Math.pow(Math.max(0,1-tipQ(t)**1.55),.8);   // shoulders, straight sides, a blunt point
/** Painted steel: dark flat, bright ground bevel, brushed lines, a few honest scratches. u runs edge to edge, v guard to tip. */
const blade=k=>steel||=new k.THREE.MeshPhysicalMaterial({metalness:.72,roughness:.27,clearcoat:.3,clearcoatRoughness:.2,map:k.canvasTex(512,1024,(g,w,h)=>{let sd=11;const R=()=>(sd=sd*16807%2147483647)/2147483647;
 const G=g.createLinearGradient(0,0,w,0);for(const[p,c]of[[0,'#ffffff'],[.045,'#ffffff'],[.06,'#c3cfde'],[.2,'#dde6f0'],[.215,'#ffffff'],[.232,'#46536c'],[.25,'#6d7d98'],[.36,'#7b8ba6'],[.385,'#38445c'],[.41,'#4b5973'],[.5,'#5b6a86']]){G.addColorStop(p,c);G.addColorStop(1-p,c)}g.fillStyle=G;g.fillRect(0,0,w,h);
 for(let i=0;i<260;i++){const x=R()*w,y=R()*h,l=60+R()*220;g.strokeStyle=i%2?'rgba(255,255,255,.13)':'rgba(60,80,120,.1)';g.lineWidth=1+R()*2;g.beginPath();g.moveTo(x,y);g.lineTo(x+R()*6-3,y+l);g.stroke()}
 for(let i=0;i<16;i++){const x=(i%2?.06:.74)*w+R()*w*.18,y=R()*h*.8,d=(R()-.5)*50;g.lineCap='round';g.strokeStyle='rgba(84,102,134,.55)';g.lineWidth=2.5;g.beginPath();g.moveTo(x,y);g.lineTo(x+d,y+22+R()*30);g.stroke();g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=1.5;g.beginPath();g.moveTo(x+3,y);g.lineTo(x+d+3,y+24);g.stroke()}})});
/** The blade: a fat leaf with a rolled edge, a ground bevel, a raised flat and a fuller down the middle. */
function bladeGeo(THREE){const S=[0,.1,.18,.22,.25,.52,.55,.58,.78,.9,.96,.99,1],H=[.42,.45,.62,.9,1,1,.97,.86,.6,.44,.34,.2,0],row=[...S.slice(1).reverse().map(s=>-s),...S],hh=[...H.slice(1).reverse(),...H],m=row.length,N=26,P=[],U=[],I=[];
 for(const f of[1,-1]){const o=P.length/3;for(let i=0;i<=N;i++){const t=1-(1-i/N)**1.5,w=wide(t),q=tipQ(t),T=.0108*(1-.2*t)*Math.sqrt(Math.max(0,1-q**3))+.0006,gr=sm(.0,.08,t)*(1-sm(.5,.66,t));
   for(let j=0;j<m;j++){const s=Math.abs(row[j]),y=s<.25?1+(hh[j]-1)*gr:hh[j];P.push(row[j]*w,f*T*y,-B0-BL*t);U.push(row[j]*.5+.5,t)}}
  for(let i=0;i<N;i++)for(let j=0;j<m-1;j++){const a=o+i*m+j,b=a+1,c=a+m,d=c+1;f>0?I.push(a,b,c,b,d,c):I.push(a,c,b,b,c,d)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g}
/** One knife: ring pommel at the origin, point toward -Z, flat side up. */
function knife(k,col){const {THREE,C,mesh,lathe,torus,cyl,ball,rbox,extrude,star,metal,bake}=k,g=new THREE.Group(),H=Math.PI/2,brass=metal(0xe0a23c),pm=coat(k),add=(geo,c,...a)=>g.add(mesh(paint(k,geo,c),pm,...a));
 g.add(mesh(bladeGeo(THREE),blade(k)));
 const hr=z=>.0136+.003*Math.sin(Math.PI*sm(0,1,(z-.02)/.076)),oval=(p,n=22)=>lathe(p,n).rotateX(-H).scale(1.14,.96,1),pr=[[.0001,.018],[.012,.018]];
 for(let i=0;i<=12;i++){const z=.02+i*.00625;pr.push([hr(z)-(i==0||i==12?.002:0),z])}pr.push([.011,.098],[.0001,.098]);add(oval(pr),col);
 add(oval([[hr(.087)-.002,.0815],[hr(.087)+.0012,.083],[hr(.087)+.0012,.0905],[hr(.087)-.002,.092]]),C.cream);
 for(const s of[-1,1]){add(rbox(.014,.005,.048,.0024,2),C.charcoal,0,s*.0146,-.052);for(const z of[-.0375,-.0665])g.add(mesh(cyl(.0042,.005,.004,14),brass,0,s*.0178,z,s<0?Math.PI:0));   // inlay and rivets
  add(extrude(star(.0175,.0086),.003,.0016,2).rotateX(-H),col,0,s*.0078,-B0-BL*.5,0,s<0?Math.PI:0,0)}                                // an enamel star let into the steel
 g.add(mesh(torus(.0155,.0062,20),brass,0,0,0,H),mesh(cyl(.0085,.0105,.014,16),brass,0,0,-.0185,-H),mesh(rbox(.062,.03,.0155,.0072,3),brass,0,0,-.103));
 for(const x of[-1,1])g.add(mesh(ball(.0108,14),brass,x*.032,0,-.103));
 return bake(g)}
const COL=k=>[k.C.red,k.C.amber,k.C.teal];

export default {id:'ThrowingKnives',name:'Throwing Knives',desc:'Six quick knives, then reload\nlight on your feet',tier:0,cls:'thrown',
 auto:false,aim:'zoom',recoil:[.9,.25],rpm:150,damage:52,head:2,mag:6,reload:.9,equip:.2,spread:.6,pellets:1,knock:.5,range:110,move:1.08,
 proj:{kind:'ball',color:0xdfe9f5,speed:60,gravity:7,radius:.07,life:2.5,spin:26,sticky:.8,trail:{color:0xf2f7ff,width:.05,life:.12},
  build(k){const o=knife(k,COL(k)[0]);o.position.z=.155;const r=k.group(o);r.rotation.z=Math.PI/2;r.scale.setScalar(1.35);return k.bake(k.group(r))}},   // on edge, so it cartwheels in the plane of its blade
 hip:[.2,-.165,-.31],hipRot:[.62,.2,-.1],adsDist:.36,zoom:.8,kick:0.8,
 build(k){const {THREE,C,mesh,lathe,cyl,torus,extrude,star,metal,bake}=k,g=new THREE.Group(),F=new THREE.Group(),hub=new THREE.Group(),dial=new THREE.Group(),brass=metal(0xe0a23c),pm=coat(k),H=Math.PI/2;
  F.rotation.x=.2;g.add(F);
  // the hub: a charcoal saucer below, a six-lobed cap on top that ratchets one click per throw, a brass star bolt through both
  hub.add(mesh(paint(k,lathe([[0,-.033],[.02,-.033],[.028,-.029],[.0305,-.023],[.028,-.018],[0,-.017]],36),C.charcoal),pm),mesh(torus(.0292,.0028,28),brass,0,-.0225,0,H),mesh(cyl(.0095,.0095,.04,18),brass),mesh(cyl(.013,.015,.006,18),brass,0,-.034,0));
  const lobe=new THREE.Shape();for(let i=0;i<=72;i++){const a=i/72*TAU,r=.0262*(1+.085*Math.cos(a*6));lobe[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}
  dial.add(mesh(paint(k,extrude(lobe,.007,.0035,3).rotateX(-H),C.charcoal),pm,0,.0215,0),mesh(torus(.0165,.0023,28),brass,0,.0275,0,H),mesh(extrude(star(.0118,.0062),.005,.0018,2).rotateX(-H),brass,0,.029,0));
  for(let i=0;i<6;i++){const a=i/6*TAU;dial.add(mesh(paint(k,k.ball(.0037,10),i?C.cream:COL(k)[0]),pm,Math.cos(a)*.0229,.0275,Math.sin(a)*.0229))}
  const D=bake(dial);F.add(bake(hub),D);
  const kn=COL(k).map(c=>{const o=knife(k,c);F.add(o);return o});
  const tip=new THREE.Vector3(-Math.sin(FAN),0,-Math.cos(FAN)).multiplyScalar(B0+BL);tip.y=.012;tip.applyAxisAngle(new THREE.Vector3(1,0,0),.2);
  g.userData={muzzle:tip,sight:new THREE.Vector3(0,.115,0),fx:{kn,D,F,q:[0,1,2],slot:[0,1,2],size:[1,1,1],fly:-1,ft:9,was:0,click:0,turn:0,open:1,wind:0}};return g},
 anim(g,s,dt){const f=g.userData.fx;if(!f?.kn)return;dt=Math.min(dt||.016,.05);const r=s.reload,e=x=>1-Math.exp(-dt*x);
  if(s.fire>f.was+.2){f.fly=f.q.shift();f.q.push(f.fly);f.ft=0;f.click++}f.was=s.fire;                         // the front knife leaves, everybody moves up one
  if(f.ft<1&&(f.ft+=dt/.07)>=1){f.slot[f.fly]=3.1;f.size[f.fly]=0;f.fly=-1}
  const n=r>.42?3:Math.min(3,Math.ceil(s.ammo*6-.01));
  f.open=r<0?f.open+(1-f.open)*e(20):(1-sm(.04,.24,r))+(r>.7?sm(.7,.84,r)*(1+.45*Math.sin(Math.PI*sm(.78,1,r))):0);   // reload: fold shut, fill up, snap open past full
  f.wind+=((s.spin||0)*(1-s.fire)-f.wind)*e(26);f.turn+=(f.click-f.turn)*e(24);
  f.D.rotation.y=f.turn*TAU/6+(r<0?0:sm(.1,.8,r)*TAU);
  for(let i=0;i<3;i++){const o=f.kn[i],at=f.q.indexOf(i),fly=f.fly===i,on=at<n,to=n>2?at:n===2?at+.5:1;
   if(!fly){f.slot[i]+=(to-f.slot[i])*e(22);f.size[i]+=((on?1:0)-f.size[i])*e(on?20:40)}
   const S=fly?0:f.slot[i],k=1-S,z=fly?f.ft*f.ft*.42:0,lead=at===0&&!fly?f.wind:0,a=k*FAN*f.open+Math.sin(s.t*1.7+i*2.1)*.014;
   o.visible=fly||f.size[i]>.03;o.scale.setScalar(Math.max(.03,f.size[i]));o.rotation.set((fly?-f.ft*.5:0)+lead*.12,a,Math.sin(s.t*1.3+i)*.02+k*.05);
   o.position.set(-Math.sin(a)*z,.012*k,-Math.cos(a)*z+lead*.014)}},
 // steel leaving a fan of steel: a ratchet tick, a "shing" that rings in three pitches, the flutter of a spinning blade going away
 fire(v){const p=[1,1.122,.944][throws++%3];v.noise({type:'highpass',f:6500,f2:4200,t:.022,g:.4}).tone({type:'square',f:2100*p,f2:1300*p,t:.014,g:.1}).noise({f:2600*p,f2:7800*p,q:3,t:.11,g:.34,a:.012})
  .tone({f:3380*p,t:.26,g:.075,delay:.012}).tone({f:5230*p,t:.17,g:.045,delay:.012}).tone({f:7410*p,t:.1,g:.025,delay:.012}).noise({f:900,f2:320,q:1.1,t:.13,g:.4,a:.018});
  for(let i=0;i<4;i++)v.noise({f:1700-i*230,q:2.2,t:.034,g:.2-i*.042,delay:.07+i*.042,a:.01});v.thump(.5,175,.09)},
 reloadSound(v){v.noise({f:5200,f2:1800,q:1.5,t:.12,g:.28});[.36,.44,.52].forEach((d,i)=>v.noise({type:'highpass',f:4200,t:.02,g:.3,delay:d}).tone({f:2500+i*420,t:.1,g:.06,delay:d}).tone({type:'square',f:900+i*140,f2:500,t:.018,g:.09,delay:d}));
  v.noise({f:1600,f2:7200,q:2,t:.12,g:.42,delay:.66,a:.03}).tone({f:3380,t:.3,g:.06,delay:.76}).tone({f:5070,t:.2,g:.035,delay:.76}).thump(.45,190,.08,.78)}};
