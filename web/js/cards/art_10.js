// Card pictures: Feather Fall, Bouncy, Thorns, Shrapnel, Explosive Rounds, Buddy Drone. One moulded toy each, facing +Z.
let paint;                                                   // glossy plastic that takes its colour from the vertices
const P=Math.PI,lerp=(a,b,t)=>a+(b-a)*t,clamp=x=>Math.max(0,Math.min(1,x)),smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
/** Moulded sheet: f(u,v) -> [x,y,z], hue(u,v) -> THREE.Color; u and v run 0..1. */
function sheet(k,nu,nv,f,hue){const {THREE}=k,p=[],c=[],ix=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=i/nu,v=j/nv;p.push(...f(u,v));const h=hue(u,v);c.push(h.r,h.g,h.b);
  if(i<nu&&j<nv){const a=j*(nu+1)+i,b=a+nu+1;ix.push(a,a+1,b,a+1,b+1,b)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();
 paint??=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.45,clearcoat:.45,clearcoatRoughness:.3,side:THREE.DoubleSide});return k.mesh(g,paint)}
/** Tube that changes thickness along its length: r(t). */
function taper(k,pts,r,n=40){const {THREE}=k,c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),g=new THREE.TubeGeometry(c,n,1,14),a=g.attributes.position,q=new THREE.Vector3(),o=new THREE.Vector3();
 for(let i=0;i<=n;i++){c.getPointAt(i/n,o);for(let j=0;j<=14;j++){const m=i*15+j;q.fromBufferAttribute(a,m).sub(o).multiplyScalar(r(i/n)).add(o);a.setXYZ(m,q.x,q.y,q.z)}}return g}
/** Point a mesh's +Y along dir. */
const aim=(k,m,d)=>{m.quaternion.setFromUnitVectors(new k.THREE.Vector3(0,1,0),d.clone().normalize());return m};
const turn=(o,x=0,y=0,z=0,p=[0,0,0])=>{o.rotation.set(x,y,z);o.position.set(...p);return o};

export default {
 // A fat curled feather rocking down on two soft swooshes of air.
 FeatherFall:{rarity:'common',build(k){const {C,THREE}=k,g=k.group(),col=h=>new THREE.Color(h),cream=col(0xfffaf0),blush=col(0xffa06e),hot=col(C.red),shade=col(0xf2c9a4);
  const spine=t=>[.2*Math.sin(t*2.5)-.1,lerp(-.72,1,t),.34*t*t-.05],cuts={'-1':[.27,.6],'1':[.42,.76]};
  const wide=(t,s)=>{let w=.56*Math.pow(Math.sin(P*Math.pow(clamp(t*.985+.01),.8)),.62)*(s<0?1.1:.88);for(const c of cuts[s])w*=1-.55*Math.exp(-(((t-c)/.014)**2));return w*(1-.022*Math.cos(t*P*2*13))};
  for(const s of [-1,1])for(const f of [1,-1])g.add(sheet(k,150,16,(t,v)=>{const [x,y,z]=spine(t),w=wide(t,s)*v,groove=.011*Math.cos(t*P*2*13)*smooth(.05,.35,v);
    return[x+s*w*.86,y+w*.6,z+f*(.1*Math.sqrt(1-v*v*.999)*Math.min(1,wide(t,s)*4)+(f>0?groove:0))-.35*w*w]},
   (t,v)=>cream.clone().lerp(shade,.38*(.5-.5*Math.cos(t*P*2*13))*smooth(.1,.5,v)).lerp(blush,smooth(.5,.72,t+v*.08)).lerp(hot,smooth(.74,.92,t+v*.08))));
  g.add(k.mesh(taper(k,[[-.34,-1.12,-.06],[-.2,-.9,-.05],...[.1,.3,.5,.7,.9].map(t=>{const p=spine(t);p[2]+=.1;return p})],t=>lerp(.062,.016,t)),k.plastic(C.amber)));
  for(const [s,y,l] of [[-1,-.8,.26],[1,-.8,.22],[-1,-.68,.33],[1,-.7,.3],[-1,-.56,.36],[1,-.58,.34]]){const x=spine((y+.72)/1.72)[0];g.add(k.mesh(taper(k,[[x,y,0],[x+s*l*.55,y+.03,.05],[x+s*l,y+.2,.07],[x+s*l*.8,y+.3,.06]],t=>.012+.05*Math.sin(P*Math.min(1,t*.8+.18)),18),k.plastic(0xfff8ec)))}
  turn(g,-.12,-.25,-.62,[.02,.16,0]);
  const air=(pts,r)=>k.mesh(taper(k,pts,t=>.008+r*Math.sin(P*t)**.6),k.plastic(0xbfeaff));
  return k.bake(k.group(g,air([[-.42,-.72,0],[-.12,-.92,.1],[.3,-.9,.14],[.68,-.62,.1],[.84,-.3,0]],.066),air([[-.1,-1.1,0],[.2,-1.16,.08],[.52,-1.06,.08],[.76,-.86,0]],.052)))}},

 // A bullet with a coil spring for a waist, at the end of a path that has bounced twice.
 Bouncy:{rarity:'rare',build(k){const {C,THREE}=k,b=k.group(),brass=k.metal(C.gold),R=.3;
  b.add(k.mesh(k.lathe([[0,-.86],[.27,-.86],[.33,-.83],[.33,-.76],[.27,-.73],[.27,-.69],[R,-.65],[R,-.28],[.33,-.26],[.33,-.18],[.29,-.15],[0,-.15]],40),brass));
  b.add(k.mesh(k.cyl(.12,.12,.04),k.metal(0xd98f2a),0,-.87,0));
  b.add(k.mesh(k.lathe([[0,.2],[.29,.2],[.33,.23],[.33,.31],[.3,.34],[.3,.42],[.285,.58],[.24,.76],[.16,.91],[.07,.98],[0,.995]],40),k.plastic(C.red)));
  b.add(k.mesh(k.lathe([[.302,.42],[.307,.44],[.3,.52],[.293,.545]],40),k.plastic(C.cream)));
  const coil=[];for(let i=0;i<=60;i++){const t=i/60,a=t*P*2*3.25;coil.push([Math.cos(a)*.225,lerp(-.15,.21,t),Math.sin(a)*.225])}
  b.add(k.mesh(k.tube(coil,.046,160),k.plastic(C.white)),k.mesh(k.cyl(.11,.11,.4),k.plastic(C.navy),0,.02,0));
  b.scale.setScalar(.86);turn(b,.15,.2,-.6,[.5,.42,.05]);const g=k.group(b),n=[];
  const arc=(x0,y0,x1,y1,h,t)=>[lerp(x0,x1,t),lerp(y0,y1,t)+h*4*t*(1-t)];
  for(const [x0,y0,x1,y1,h,a,b,r0,r1] of [[-1.3,.42,-.95,-.8,.12,.04,1,.03,.06],[-.95,-.8,-.12,-.8,.86,0,1,.06,.085],[-.12,-.8,.12,-.2,.06,0,.62,.085,.1]]){for(let i=0;i<=12;i++)n[i]=[...arc(x0,y0,x1,y1,h,lerp(a,b,i/12)),0];
   g.add(k.mesh(taper(k,n,t=>lerp(r0,r1,t),44),k.plastic(C.amber)),k.mesh(k.ball(r0,16),k.plastic(C.amber),...n[0]),k.mesh(k.ball(r1,16),k.plastic(C.amber),...n[12]))}
  for(const [x,s] of [[-.95,.85],[-.12,1.05]])g.add(k.mesh(k.lathe([[0,-.03],[.2,-.03],[.24,0],[.2,.04],[0,.05]],30),k.plastic(C.red),x,-.9,0,0,0,0,s),k.mesh(k.torus(.33*s,.036*s),k.plastic(C.cream),x,-.9,0,P/2,0,0,[1,1,.8]));
  return k.bake(g)}},

 // A shield grown out of cactus: ribs, fat thorns, a wooden rim and one flower.
 Thorns:{rarity:'rare',build(k){const {C,THREE}=k,g=k.group(),lo=new THREE.Color(0x1c7a4a),hi=new THREE.Color(0x7fd04a);
  const half=y=>y>.25?.8+.04*(y-.25):.8*Math.pow(1-Math.pow((.25-y)/1.3,2.1),.8),Y=v=>lerp(-1.045,.82,v),top=u=>.09*u*u-.02;
  const at=(u,v)=>{const y=Y(v),dome=Math.pow(Math.max(0,1-u*u),.5)*Math.min(1,Math.sqrt(Math.max(0,1-Math.pow(v,9))))*Math.min(1,half(y)*2.2);return[u*half(y),y+top(u)*smooth(.6,1,v),.06+dome*(.24+.1*Math.abs(Math.cos(u*P*3.5))**.7)]};
  g.add(sheet(k,126,48,(a,v)=>at(a*2-1,v),(a,v)=>lo.clone().lerp(hi,Math.abs(Math.cos((a*2-1)*P*3.5))**.9*.95)));
  const edge=[];for(let i=0;i<=22;i++){const v=i/22;edge.push([half(Y(v))+.03,Y(v)+top(1)*smooth(.6,1,v)])}
  const loop=[[0,-1.09],...edge.slice(1),...[.5,0,-.5].map(u=>[u*half(.82),.84+top(u)]),...edge.slice(1).reverse().map(p=>[-p[0],p[1]])];
  g.add(k.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loop.map(p=>new THREE.Vector3(p[0],p[1],.04)),true,'centripetal'),180,.085,14,true),k.plastic(C.amber)));
  for(const s of [-1,1])g.add(k.mesh(k.ball(.125,20),k.plastic(C.amber),s*(half(.82)+.02),.82+top(1),.04));
  g.add(k.mesh(k.extrude(loop,.08,.02),k.matte(C.darkwood),0,0,-.03));
  for(let i=0;i<loop.length;i+=5)g.add(k.mesh(k.ball(.045,14),k.metal(C.cream),loop[i][0],loop[i][1],.12));
  const V=a=>new THREE.Vector3(...a),up=[];for(const [j,vs] of [[-3,[.62,.88]],[-2,[.44,.7]],[-1,[.32,.56,.82]],[0,[.2,.43,.68]],[1,[.32,.56,.82]],[2,[.44,.7]],[3,[.62]]])for(const v of vs)up.push([j*2/7,v]);
  for(const [u,v] of up){const p=V(at(u,v)),n=V(at(u+.12,v)).sub(V(at(u-.12,v))).cross(V(at(u,v+.03)).sub(V(at(u,v-.03)))).normalize();n.x+=u*.75;n.y+=(v-.35)*.7;n.normalize();
   g.add(aim(k,k.mesh(k.lathe([[.085,-.03],[.082,.02],[.055,.1],[.03,.22],[.012,.31],[0,.32]],16),k.plastic(C.cream),p.x,p.y,p.z),n),k.mesh(k.torus(.085,.03,18),k.matte(0xf0b46a),p.x+n.x*.01,p.y+n.y*.01,p.z+n.z*.01));aim(k,g.children.at(-1),n);g.children.at(-1).rotateX(P/2)}
  const f=k.group();for(let i=0;i<7;i++){const a=i/7*P*2;f.add(k.mesh(k.ball(.13,16),k.plastic(C.pink),Math.cos(a)*.15,Math.sin(a)*.15,0,0,0,a,[1.15,.72,.45]))}
  f.add(k.mesh(k.ball(.1,16),k.plastic(C.yellow),0,0,.06,0,0,0,[1,1,.7]));g.add(turn(f,-.25,.25,0,[.6,.84,.24]));
  return k.bake(k.group(turn(g,-.04,-.02,.07)))}},

 // A brick block takes a hit and four red-hot shards fly out of it.
 Shrapnel:{rarity:'rare',build(k){const {C,THREE}=k,w=k.group(),tones=[0xe0704a,0xcf5f3e,0xec8258];
  w.add(k.mesh(k.rbox(1.36,1.5,.34,.05),k.matte(0xf3dfc0),0,0,-.03));
  for(let r=0;r<5;r++)for(let i=-1;i<=2;i++){const L=.5,off=r%2?-.25:0,x0=Math.max(-.72,i*L-.25+off-.25),x1=Math.min(.72,(i+1)*L-.25+off-.25),y=(r-2)*.3;if(x1-x0<.12)continue;
   w.add(k.mesh(k.rbox(x1-x0-.045,.255,.42,.05),k.matte(tones[(r*2+i+5)%3]),(x0+x1)/2,y,(r*7+i*3+9)%4*.012))}
  const st=(R,r,n,d,m,z)=>k.mesh(k.extrude(k.star(R,r,n),d,.035),m,0,0,z,0,0,.2);
  w.add(st(.5,.27,9,.06,k.plastic(C.orange),.25),st(.32,.17,9,.06,k.plastic(C.yellow),.34),k.mesh(k.ball(.12),k.glow(0xfff3c4,1.2),0,0,.4,0,0,0,[1,1,.5]));
  w.scale.setScalar(.88);const g=k.group(turn(w,0,.42,0,[0,0,-.45])),o=new THREE.Vector3(.08,0,-.2),hot=k.mat(C.orange,{glow:.45});
  const low=[[0,-.34],[.25,-.34],[.29,-.31],[.29,-.25],[.25,-.22],[.25,.04]],tip=[[.25,.04],[.24,.16],[.19,.3],[.11,.42],[.04,.47],[0,.48]],quarter=p=>new THREE.LatheGeometry(p.map(a=>new THREE.Vector2(...a)),14,0,P/2);
  const face=k.extrude([[.0,-.33],...low.slice(1),...tip.slice(1)].map(p=>[p[0]*.97,p[1]*.985]),.016,.008,1);
  [[-.74,.68,.3,.42],[.8,.66,.3,-.42],[-.7,-.62,.5,-.42],[.8,-.6,.45,.42]].forEach(([x,y,z,roll],i)=>{const e=new THREE.Vector3(x,y,z),d=e.clone().sub(o),c=k.group(),L=d.length();
   const q=k.group(k.mesh(quarter(low),k.metal(C.gold)),k.mesh(quarter(tip),k.plastic(C.red)),k.mesh(face,hot,0,0,.004),k.mesh(face,hot,.004,0,0,0,-P/2,0));
   q.children.forEach(m=>m.position.x-=.1);q.children.forEach(m=>m.position.z-=.1);aim(k,c,d);const v=new THREE.Vector3(.35,.28,1).applyQuaternion(c.quaternion.clone().invert());q.scale.set(1.5,1.02,1.5);c.add(turn(k.group(q),0,Math.atan2(v.x,v.z)-P/4+roll*2.3,0));
   c.add(k.mesh(k.lathe([[0,-L+.42],[.02,-L+.44],[.07,-.5],[.075,-.44],[.05,-.4],[0,-.39]],18),k.plastic(C.yellow)));c.position.copy(e);g.add(c)});
  return k.bake(g)}},

 // A brass cartridge with a cartoon bomb for a nose, fuse burning, and the blast already behind it.
 ExplosiveRounds:{rarity:'epic',build(k){const {C,THREE}=k,b=k.group(),brass=k.metal(C.gold);
  b.add(k.mesh(k.lathe([[0,-1.02],[.36,-1.02],[.41,-.99],[.41,-.9],[.36,-.87],[.32,-.84],[.32,-.8],[.375,-.75],[.375,-.12],[.34,-.02],[.34,.06],[.38,.09],[.38,.15],[.33,.18],[0,.18]],44),brass));
  for(const y of [-.62,-.24])b.add(k.mesh(k.cyl(.383,.383,y<-.5?.1:.06,44),k.plastic(C.red),0,y,0));
  b.add(k.mesh(k.ball(.47,44),k.mat(0x2b303c,{rough:.22,clear:1}),0,.48,0),k.mesh(k.lathe([[.0,.88],[.17,.88],[.19,.9],[.19,1],[.165,1.03],[.09,1.03],[.08,.98],[0,.98]],28),k.plastic(C.steel)));
  b.add(k.mesh(k.tube([[0,.96,0],[-.01,1.12,0],[-.09,1.25,.03],[-.22,1.3,.05],[-.33,1.24,.06]],.045,30),k.matte(0xf3dcae)));
  const sp=(R,m,z)=>k.mesh(k.extrude(k.star(R,R*.48,8),.03,.02),m,-.38,1.22,.07+z);b.add(sp(.22,k.plastic(C.orange),0),sp(.14,k.glow(0xffe98a,1.3),.05));
  turn(b,.2,.1,-.5,[-.12,-.12,.2]);
  const burst=(R,n,m,z,q)=>{const s=new THREE.Shape();for(let i=0;i<=n*2;i++){const a=i/n*P+q,r=R*(i%2?.66:(i%4?.9:1.06));i?s.lineTo(Math.cos(a)*r,Math.sin(a)*r):s.moveTo(Math.cos(a)*r,Math.sin(a)*r)}return k.mesh(k.extrude(s,.09,.06,4),m,.17,.2,z)};
  return k.bake(k.group(b,burst(.86,11,k.plastic(C.red),-.5,.1),burst(.7,11,k.plastic(C.orange),-.36,.2),burst(.52,11,k.plastic(C.yellow),-.22,.35)))}},

 // A round flying buddy: four ducted fans, one big lens, a pocket blaster and a heart badge.
 BuddyDrone:{rarity:'epic',build(k){const {C,THREE}=k,g=k.group(),shell=k.plastic(C.cream),trim=k.plastic(C.orange),dark=k.plastic(C.charcoal);
  g.add(k.mesh(k.ball(.46,44),shell,0,0,0,0,0,0,[1.05,.92,1]),k.mesh(k.lathe([[.0,-.44],[.2,-.42],[.36,-.31],[.455,-.13],[.485,-.02],[.49,.03],[.47,.05]],44),trim),k.mesh(k.torus(.487,.022,48),dark,0,.045,0,P/2));
  g.add(k.mesh(k.lathe([[0,.43],[.12,.42],[.14,.45],[.12,.49],[0,.5]],24),trim),k.mesh(k.tube([[0,.48,0],[.0,.6,-.02],[.03,.72,-.05]],.02,12),dark),k.mesh(k.ball(.065,18),k.glow(C.red,.7),.035,.77,-.055));
  const eye=k.group(k.mesh(k.lathe([[.3,-.1],[.32,-.02],[.31,.05],[.27,.08],[.23,.05],[.22,0],[0,0]],40),dark),k.mesh(k.ball(.235,32),k.mat(0x1ba8f0,{rough:.08,clear:1,glow:.35}),0,-.02,0,0,0,0,[1,.42,1]),k.mesh(k.torus(.12,.016,28),k.glow(0xaef0ff,1),0,.065,0,P/2),k.mesh(k.ball(.05,14),k.glow(0xffffff,1),.085,.075,-.085,0,0,0,[1,.4,1]));
  eye.scale.setScalar(1.08);g.add(turn(eye,P/2,0,0,[0,.06,.49]),k.mesh(k.cylZ(.3,.36,.24,40),shell,0,.06,.36));
  for(const x of [-1,1])for(const z of [-1,1]){const r=k.group(),X=x*.72,Z=z*.34-.1;
   g.add(k.mesh(taper(k,[[x*.34,.1,z*.22],[x*.55,.24,z*.28-.05],[X,.24,Z]],t=>lerp(.085,.05,t),12),dark));
   r.add(k.mesh(k.lathe([[.29,-.07],[.33,-.08],[.355,-.04],[.355,.05],[.33,.09],[.29,.08],[.28,0],[.29,-.07]],40),trim),k.mesh(k.lathe([[0,-.09],[.07,-.08],[.075,.06],[.05,.11],[0,.12]],18),dark));
   for(let i=0;i<3;i++){const b=k.mesh(k.rbox(.21,.022,.1,.011),shell,.15,.05,0,.35);r.add(turn(k.group(b),0,i/3*P*2+x+z*.4,0))}
   r.scale.setScalar(.76);g.add(turn(r,z*.1,0,-x*.16,[X,.32+(z<0?.1:0),Z]))}
  const gun=k.group(k.mesh(k.rbox(.2,.17,.34,.05),dark,0,0,-.03),k.mesh(k.cylZ(.075,.075,.3),k.metal(C.steel),0,0,.2),k.mesh(k.torus(.075,.032,24),k.plastic(C.amber),0,0,.36),k.mesh(k.torus(.08,.02,24),k.plastic(C.amber),0,0,.2),k.mesh(k.cylZ(.05,.05,.02),k.mat(C.black),0,0,.35));
  g.add(turn(gun,.06,0,0,[0,-.5,.14]),k.mesh(k.cyl(.07,.09,.12),dark,0,-.42,.08));
  const h=new THREE.Shape();h.moveTo(0,-.1);h.bezierCurveTo(-.2,.03,-.1,.16,0,.06);h.bezierCurveTo(.1,.16,.2,.03,0,-.1);
  const q=k.mesh(k.extrude(h,.02,.014),k.plastic(C.red));g.add(turn(k.group(q),-.42,.68,0,[.285,-.17,.345]));
  const fl=k.group(k.mesh(k.extrude(k.star(.2,.09,7),.03,.02),k.plastic(C.orange)),k.mesh(k.extrude(k.star(.12,.055,7),.03,.015),k.glow(0xffe98a,1.2),0,0,.04));g.add(turn(fl,0,0,.2,[0,-.52,.62]));
  return k.bake(k.group(turn(g,.08,.16,.08)))}},
};
