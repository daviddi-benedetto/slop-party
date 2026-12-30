// Banana Blaster: a real banana on a brass pistol frame. The peel hangs open at the back, the fruit inside is the ammo gauge
// (it sinks into the peel as you fire), the stem is the hammer. Lobs little bananas that bounce twice and hit harder each time.
import * as THREE from 'three';
const PI=Math.PI,cos=Math.cos,sin=Math.sin,mix=(a,b,t)=>a+(b-a)*t,cl=t=>Math.min(1,Math.max(0,t)),sm=t=>(t=cl(t))*t*(3-2*t);
// The banana's spine is an arc in the YZ plane: f = angle from its highest point, positive toward the player.
const R=.40,YC=-.348,ZC=-.165,F0=-.27,F1=.53,SPLIT=.215;
const at=(f,th,r)=>[r*sin(th),YC+(R+r*cos(th))*cos(f),ZC+(R+r*cos(th))*sin(f)];
const five=th=>1+.045*cos(5*th)+.012*cos(10*th);                         // five soft ridges, one on top
const fat=f=>{const t=(f-F0)/(F1-F0);return mix(.029,.0455,sm(t/.42))*(1-.1*sm((t-.6)/.4))};
/** Surface from p(u,v) -> [x,y,z], u and v 0..1; uv(u,v) places it on the skin picture. closed joins the seam's normals. */
function loft(p,nu,nv,uv=(u,v)=>[u,v],closed=true){const P=[],T=[],I=[];
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){P.push(...p(i/nu,j/nv));T.push(...uv(i/nu,j/nv));if(i<nu&&j<nv){const a=j*(nu+1)+i,b=a+nu+1;I.push(a,b,a+1,b,b+1,a+1)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(T,2));g.setIndex(I);g.computeVertexNormals();
 if(closed){const n=g.attributes.normal,a=new THREE.Vector3(),b=new THREE.Vector3();for(let j=0;j<=nv;j++){const x=j*(nu+1),y=x+nu;a.fromBufferAttribute(n,x).add(b.fromBufferAttribute(n,y)).normalize();n.setXYZ(x,a.x,a.y,a.z);n.setXYZ(y,a.x,a.y,a.z)}}
 return g}
const SKIN=.78,skinU=th=>((th/(2*PI)+.5)%1)*SKIN,skinV=f=>1-(f-F0)/(F1-F0);   // the picture: skin on the left, the pale inside of the peel on the right
let peelMat=null;
/** Painted skin: ridges, freckles, bruises and a fruit sticker; one material for everything peel. */
function peel(k){if(peelMat)return peelMat;let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
 const map=k.canvasTex(1024,1024,(g,w,h)=>{const S=w*SKIN,X=th=>skinU(th)*w;
  const b=g.createLinearGradient(0,0,0,h);b.addColorStop(0,'#7f8a2a');b.addColorStop(.05,'#b9ac2a');b.addColorStop(.13,'#fcc21a');b.addColorStop(.4,'#ffc60f');b.addColorStop(.8,'#ffbe0c');b.addColorStop(1,'#eeb014');g.fillStyle=b;g.fillRect(0,0,S+8,h);
  for(let i=0;i<46;i++){const x=rnd()*S,y=rnd()*h,r=40+rnd()*110,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,i%2?'rgba(255,228,90,.35)':'rgba(236,160,12,.22)');q.addColorStop(1,'rgba(255,200,30,0)');g.fillStyle=q;g.fillRect(0,0,S,h)}
  for(let i=-3;i<=3;i++){const x=X(i*2*PI/5+1e-4);for(const[o,l,c]of[[-9,12,'rgba(255,240,150,.55)'],[7,14,'rgba(196,124,8,.32)'],[0,4,'rgba(132,82,18,.75)']]){g.strokeStyle=c;g.lineWidth=l;g.beginPath();for(let y=0;y<=h;y+=32)g.lineTo(x+o+sin(y*.017+i)*3,y);g.stroke()}}
  for(let i=0;i<120;i++){const x=rnd()*S,y=60+rnd()*(h-60),r=1.5+rnd()**3*8;g.fillStyle=`rgba(104,60,18,${.4+rnd()*.4})`;g.beginPath();g.ellipse(x,y,r*.7,r*(1+rnd()*1.2),rnd()*.6-.3,0,7);g.fill()}
  const x=X(-.8),y=h*.31;g.save();g.translate(x,y);g.rotate(-.25);                                       // the sticker
  const oval=(a,b,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(0,0,a,b,0,0,7);g.fill()};g.shadowColor='rgba(90,50,0,.55)';g.shadowBlur=9;g.shadowOffsetY=3;oval(50,66,'#fff4dc');g.shadowColor='transparent';oval(43,59,'#ea4634');oval(35,50,'#fff4dc');oval(31,46,'#1f9d8f');
  g.fillStyle='#ffd23a';g.beginPath();for(let i=0;i<10;i++){const a=i/10*2*PI-PI/2,r=i%2?12:27;g.lineTo(cos(a)*r,sin(a)*r)}g.closePath();g.fill();g.restore();
  g.fillStyle='#f6cf62';g.fillRect(S+8,0,w-S,h);for(let i=0;i<40;i++){g.strokeStyle=i%2?'rgba(206,146,40,.4)':'rgba(255,236,168,.6)';g.lineWidth=2+rnd()*4;const x=S+12+rnd()*(w-S-16);g.beginPath();g.moveTo(x,0);g.lineTo(x+rnd()*10-5,h);g.stroke()}});
 return peelMat=new THREE.MeshPhysicalMaterial({map,roughness:.4,clearcoat:.45,clearcoatRoughness:.3})}
/** One hanging strip of peel, thick in the middle and thin at the edges, hinged where it leaves the fruit. */
function flap(k,th0,half,len,curl){const g=new THREE.Group(),r=fat(SPLIT),o=at(SPLIT,th0,0),n=17;
 const line=[[0,0,0]];for(let i=1;i<=n;i++){const t=(i-.5)/n,a=curl*t**1.35,p=line[i-1];line.push([p[0]+cos(a)*len/n,p[1]+sin(a)*len/n,curl*(i/n)**1.35])}   // [back, out, angle]
 const geo=loft((u,v)=>{const q=v*n,i=Math.min(n-1,q|0),e=q-i,A=line[i],B=line[i+1],z=mix(A[0],B[0],e),y=mix(A[1],B[1],e),a=mix(A[2],B[2],e);
   const inner=u>.5,x=inner?3-4*u:4*u-1,w=half*(1-.1*v-.42*v**2.6)*Math.sqrt(Math.max(0,1-v**7)),lay=(inner?-.0062:.0012)*(1-x**4),th=th0+x*w;       // x -1..1 across
   const rr=(r*five(th))*mix(1,.92,v)+lay,c=cos(th-th0),s=sin(th-th0),up=rr*c-r,back=z-up*sin(a),out=r+y+up*cos(a),side=rr*s*mix(1,1.12,v);
   const X=out*sin(th0)+side*cos(th0),Y=out*cos(th0)-side*sin(th0);return[X,Y,back]},30,n,
  (u,v)=>u>.5?[SKIN+.03+(1-Math.abs(4*u-3))*.08,1-v]:[skinU(th0+(4*u-1)*half),skinV(mix(SPLIT,F1,v))]);
 const m=k.mesh(geo,peel(k));g.add(m);g.position.set(...o);g.rotation.x=-SPLIT;const piv=new THREE.Group();piv.add(g);return piv}
/** The little banana it throws, centred, about 24 cm. */
export function miniBanana(k){const {mesh,plastic,C,group,cylZ}=k,q=.135,a=.8;
 const body=loft((u,v)=>{const f=mix(-a,a,v),t=v*2-1,r=.043*Math.sqrt(Math.max(.03,1-Math.abs(t)**2.3))*(1+.07*cos(5*u*2*PI)),th=u*2*PI;return[r*sin(th),-q*.88+(q+r*cos(th))*cos(f),(q+r*cos(th))*sin(f)]},20,18);
 const tip=(f,l,r1,r2)=>mesh(cylZ(r1,r2,l,10),plastic(0x6b4020),0,-q*.88+q*cos(f),q*sin(f),f);
 return k.bake(group(mesh(body,k.mat(0xffc91c,{rough:.35,clear:.6,emissive:0xff9a00,glow:.18})),tip(-a-.03,.016,.009,.011),tip(a+.22,.012,.0105,.0095),mesh(cylZ(.0125,.0085,.034,10),plastic(0xb5b02e),0,-q*.88+q*cos(a+.08),q*sin(a+.08),a+.08)))}

export default {id:'BananaBlaster',name:'Banana Blaster',desc:'Lobs bouncy bananas\nharder hits after each bounce',tier:0,cls:'pistol',
 auto:false,aim:'zoom',recoil:[1.4,.4],rpm:300,damage:34,head:1.6,mag:8,reload:1.3,equip:.3,spread:.5,pellets:1,knock:1.2,range:90,
 proj:{kind:'ball',color:0xffb80a,speed:42,gravity:9,radius:.11,bounces:2,bounceDmg:.35,life:3,spin:15,trail:{color:0xffd84a,width:.07,life:.16},build:miniBanana},
 hip:[.185,-.125,-.385],hipRot:[.035,.13,-.05],adsDist:.5,zoom:.82,kick:1.1,
 build(k){const {C,rbox,cylZ,cyl,torus,mesh,plastic,metal,matte,ball,lathe,extrude,tube,group,bake}=k,g=new THREE.Group(),S=new THREE.Group();
  const brass=metal(0xd99a3c),dark=metal(0x8a5a24),choc=plastic(0x4b2a1a),skin=peel(k),hole=matte(C.black),side=(p,d,b)=>extrude(p,d,b,2).rotateY(-PI/2);   // side(): outline in [z,y]
  // the closed front of the banana, and the lower shell the fruit lies in
  S.add(mesh(loft((u,v)=>{const f=mix(F0,SPLIT+.012,v),th=mix(-PI,PI,u);return at(f,th,fat(f)*five(th))},50,22,(u,v)=>[u*SKIN,skinV(mix(F0,SPLIT,v))]),skin));
  S.add(mesh(loft((u,v)=>{const f=mix(SPLIT-.01,F1-.08,v),inn=u>.5,x=inn?3-4*u:4*u-1,th=PI+x*mix(1.25,.75,v*v),r=fat(f)*five(th)+(inn?-.006*(1-x**4):0);return at(f,th,r)},40,14,(u,v)=>u>.5?[SKIN+.05,v]:[skinU(PI+.001+(4*u-1)*.5),skinV(mix(SPLIT,F1,v))]),skin));
  S.add(mesh(loft((u,v)=>{const f=mix(SPLIT+.012,SPLIT-.2,v),th=mix(-PI,PI,u);return at(f,th,(fat(f)*five(th)-.003*sm(v*9))*Math.sqrt(1-v**5)+1e-4)},44,9,(u,v)=>[SKIN+.03+u*.15,v]),skin));
  // brass bands hugging the skin, each with a screw
  for(const[f,w,h]of[[F0+.085,.034,.0035],[SPLIT-.065,.04,.0035]]){S.add(mesh(loft((u,v)=>{const a=v*2-1,q=f+a*w*.5,th=mix(-PI,PI,u);return at(q,th,fat(q)*five(th)-.002+(h+.002)*(1-a**6))},50,6),brass));
   for(const s of[-1,1]){const p=at(f,s*1.62,fat(f)*1.02+h);S.add(mesh(cyl(.0062,.0072,.005,14),dark,p[0],p[1],p[2],0,0,-s*PI/2),mesh(rbox(.002,.0095,.0022,.0005,1),hole,p[0]+s*.0024,p[1],p[2],.6))}}
  // muzzle: burnt banana tip, then a flared brass bell pointing dead ahead
  const my=.0375,mz=-.272;S.add(mesh(lathe([[.0225,0],[.031,.002],[.0335,.01],[.031,.02],[.029,.024]],36),choc,0,my-.001,mz+.014,-PI/2-.1));
  S.add(mesh(lathe([[.0265,-.015],[.029,-.011],[.029,-.004],[.0265,0],[.028,.013],[.0345,.022],[.0362,.029],[.0335,.034],[.0265,.034],[.0235,.026],[.019,.012],[.017,-.03]],40),brass,0,my,mz,-PI/2),mesh(cylZ(.0185,.0185,.004,28),hole,0,my,mz-.004));
  // frame: brass spine under the belly, guard, tang behind the fruit
  S.add(mesh(side([[-.14,-.012],[-.1,-.004],[-.03,-.016],[.03,-.04],[.062,-.034],[.068,-.006],[.082,-.008],[.08,-.05],[.058,-.066],[-.02,-.054],[-.085,-.034],[-.132,-.026]],.02,.0055),brass));
  const guard=tube([[0,-.03,-.098],[0,-.055,-.102],[0,-.081,-.086],[0,-.088,-.055],[0,-.08,-.022],[0,-.062,-.006]],.0056,30);guard.scale(1.45,1,1);S.add(mesh(guard,brass));
  for(const s of[-1,1]){S.add(mesh(side([[-.05,-.026],[.0,-.036],[.034,-.052],[.026,-.066],[-.014,-.062],[-.05,-.046]],.005,.0022),dark,s*.0165));
   for(const[z,y]of[[-.036,-.037],[.018,-.054]])S.add(mesh(cyl(.0062,.007,.006,14),brass,s*.021,y,z,0,0,s*PI/2),mesh(rbox(.002,.0095,.002,.0005,1),hole,s*.0246,y,z,.7));
   S.add(mesh(side([[.05,-.04],[.08,-.046],[.092,-.018],[.088,.006],[.074,.01],[.064,-.004]],.006,.0025),brass,s*.0155),mesh(cyl(.0075,.0085,.007,16),dark,s*.022,-.006,.078,0,0,s*PI/2))}
  S.add(mesh(cylZ(.0155,.0155,.02,20),brass,0,-.006,.078,0,PI/2));
  // grip: a chocolate-dipped banana handle with a brass cap and cream inlays
  const G=new THREE.Shape();G.moveTo(-.022,-.05);G.bezierCurveTo(-.016,-.075,-.022,-.085,-.008,-.1);G.bezierCurveTo(-.006,-.115,-.002,-.13,.012,-.146);G.lineTo(.066,-.134);G.bezierCurveTo(.07,-.105,.062,-.08,.062,-.05);G.lineTo(-.022,-.05);
  S.add(mesh(extrude(G,.026,.0095,3).rotateY(-PI/2),choc));
  const cp=group(mesh(rbox(.05,.017,.071,.0078),brass),mesh(torus(.008,.003,18),dark,0,-.011,.02,0,PI/2));cp.position.set(0,-.148,.039);cp.rotation.x=.22;S.add(cp);
  for(const s of[-1,1]){S.add(mesh(side([[.004,-.076],[.022,-.072],[.044,-.074],[.05,-.1],[.048,-.124],[.03,-.128],[.014,-.12],[.004,-.098]],.003,.0025),matte(C.cream),s*.0225));
   for(let i=0;i<3;i++)S.add(mesh(rbox(.005,.0065,.034-i*.002,.0024),choc,s*.0258,-.087-i*.0125,.0265+i*.0025,.12));S.add(mesh(cyl(.0052,.006,.005,14),brass,s*.0262,-.0785,.042,0,0,s*PI/2))}
  // sights: a fat coral bead in front, two brass ears behind
  const st=.112,fz=at(F0+.085,0,fat(F0+.085)),rz=at(SPLIT-.065,0,fat(SPLIT-.065));
  S.add(mesh(side([[-.018,0],[.018,0],[.006,st-.008-fz[1]],[-.004,st-.008-fz[1]]],.005,.002),brass,0,fz[1],fz[2]),mesh(ball(.0062,14),plastic(C.coral),0,st-.006,fz[2]));
  S.add(mesh(rbox(.036,.007,.02,.003),brass,0,rz[1]+.002,rz[2]));for(const s of[-1,1])S.add(mesh(rbox(.0095,st-rz[1]-.002,.016,.0035),brass,s*.0135,mix(rz[1],st,.5),rz[2]));
  g.add(bake(S));
  // moving parts. The fruit turns about the centre of the banana's own arc, so it slides along the curve.
  const fruit=new THREE.Group(),L=F1-.01;fruit.position.set(0,YC,ZC);
  fruit.add(mesh(loft((u,v)=>{const f=mix(.1,L,1-(1-v)**1.6),th=u*2*PI,e=cl((L-f)/.1),r=mix(.013,.0375,sm((f-.1)/.14))*Math.sqrt(1-(1-e)**2.4)*(1+.034*cos(3*th))*(1+.006*cos(17*th))+1e-4,p=at(f,th,r);return[p[0],p[1]-YC,p[2]-ZC]},36,24),k.mat(0xffe3a2,{rough:.6,clear:.2})));
  const str=group();for(const[th,a,b,w]of[[-.62,.23,.47,.3],[.5,.23,.4,-.2],[-1.5,.23,.42,.1]]){const P=[];for(let i=0;i<6;i++){const f=mix(a,b,i/5),p=at(f,th+sin(i*1.4)*.09*w*3,.0378+(i==5?.004:0));P.push([p[0],p[1]-YC,p[2]-ZC])}str.add(mesh(tube(P,.0014,16),skin))}fruit.add(bake(str));
  const fL=flap(k,-1.88,1.2,.092,1.7),fR=flap(k,1.88,1.2,.1,1.95);
  const ham=new THREE.Group();ham.position.set(0,-.006,.078);
  const stem=loft((u,v)=>{const th=u*2*PI,r=mix(.0195,.0098,sm(v*1.25))*(1+.13*cos(5*th))+.0022*sm((v-.86)/.14),b=v*v*.024;return[r*sin(th),v*.074,-r*cos(th)+b]},24,16,(u,v)=>[u*.5+.12,.84+v*.15]);
  ham.add(bake(group(mesh(stem,skin),mesh(lathe([[.0132,-.0085],[.0142,-.003],[.0115,.0015],[.006,.0035],[0,.004]],14),choc,0,.0755,.0242,.42))));
  const trig=mesh(side([[-.006,0],[.008,0],[.006,-.016],[-.002,-.03],[-.012,-.037],[-.015,-.033],[-.008,-.022]],.008,.003),plastic(C.coral),0,-.043,-.042);
  g.add(fruit,fL,fR,ham,trig);
  g.userData={muzzle:new THREE.Vector3(0,my,mz-.036),sight:new THREE.Vector3(0,st,rz[2]),fruit,fL,fR,ham,trig,sag:0,am:1};return g},
 anim(g,s,dt){const u=g.userData,r=s.reload,out=r<0?0:sm(r/.2)*(1-sm((r-.62)/.16)),pop=r<0?0:sin(PI*cl((r-.72)/.28))*(1-r)*2;      // reload: peel flings open, a new fruit shoves in, it all snaps shut
  u.am+=((r<0?s.ammo:r<.6?0:1)-u.am)*Math.min(1,(dt||.016)*22);const f=s.fire,open=f*.5+out*.55+pop*.5+sin(s.t*2.1)*.018;
  u.fruit.visible=u.am>.03;u.fruit.rotation.x=-(1-u.am)*.2-out*.06+f*.09;                                                                         // ammo gauge, plus a slide-like kick
  u.fL.rotation.y=-open*.34;u.fR.rotation.y=open*.34+sin(s.t*2.1+1)*.006;u.fL.rotation.z=-open*.12;u.fR.rotation.z=open*.12;
  u.ham.rotation.x=.18-f*.95+out*.5+(s.spin||0)*.12;u.trig.rotation.x=Math.max(f,s.spin||0)*.38},
 // a cork leaving a rubber bottle: pop, upward "bwoop", wobbling boing, wet squish, brass click
 fire(v){v.noise({f:2400,f2:700,q:1.2,t:.035,g:.6}).tone({type:'sine',f:210,f2:880,t:.055,g:.5}).tone({type:'triangle',f:620,f2:150,t:.2,g:.38,delay:.035,fm:{f:27,d:70}}).noise({type:'lowpass',f:1500,f2:220,t:.12,g:.32,delay:.02}).tone({type:'square',f:3100,f2:2300,t:.018,g:.07}).thump(.85,155,.15)},
 reloadSound(v){v.noise({f:700,f2:3400,q:1.6,t:.22,g:.32}).noise({f:900,f2:2600,q:2,t:.12,g:.22,delay:.18}).noise({type:'lowpass',f:900,f2:260,t:.14,g:.4,delay:.74}).tone({type:'sine',f:240,f2:620,t:.07,g:.3,delay:.8}).tone({type:'square',f:2500,f2:1700,t:.025,g:.1,delay:1}).thump(.4,170,.09,1)}};
