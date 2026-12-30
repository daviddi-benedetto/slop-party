// Longshot: a big-game rifle as a toy. Walnut stock, fluted steel barrel, racing-green scope with amber glass, and a brass bolt that cycles after
// every shot. The bolt sits on the left so its owner can watch it work; the spare rounds in the leather loops are the ammo count.
import {G} from '../game/state.js';
let walnut=null;
function wood(k){if(walnut)return walnut;let s=7;const R=()=>(s=(s*16807)%2147483647)/2147483647;                  // seeded: every Longshot is cut from the same tree
 const map=k.canvasTex(512,256,(g,w,h)=>{g.fillStyle='#96532a';g.fillRect(0,0,w,h);
  for(let i=0;i<9;i++){const y=R()*h,b=g.createLinearGradient(0,y-34,0,y+34),c=i%2?'60,26,10':'205,128,66';b.addColorStop(0,`rgba(${c},0)`);b.addColorStop(.5,`rgba(${c},.38)`);b.addColorStop(1,`rgba(${c},0)`);g.fillStyle=b;g.fillRect(0,y-34,w,68)}
  for(let i=0;i<46;i++){const y=R()*h,a=3+R()*9,p=R()*6;g.strokeStyle=R()<.7?`rgba(58,24,9,${.2+R()*.4})`:`rgba(232,164,96,${.15+R()*.25})`;g.lineWidth=.8+R()*2.6;g.beginPath();for(let x=0;x<=w;x+=16){const v=y+Math.sin(x/w*Math.PI*2+p)*a+Math.sin(x/w*Math.PI*4+p*2)*a*.35;x?g.lineTo(x,v):g.moveTo(x,v)}g.stroke()}},{repeat:[2.6,5.2]});
 walnut=new k.THREE.MeshPhysicalMaterial({map,roughness:.42,clearcoat:.55,clearcoatRoughness:.3});return walnut}
let eye=null;
function eyeglass(k){if(eye)return eye;const map=k.canvasTex(256,256,(g,w)=>{const c=w/2,b=g.createRadialGradient(c,c*1.12,8,c,c,c);b.addColorStop(0,'#ffd36a');b.addColorStop(.42,'#ff9f2a');b.addColorStop(.8,'#a8480c');b.addColorStop(1,'#2c1206');g.fillStyle=b;g.fillRect(0,0,w,w);
  g.strokeStyle='rgba(52,20,6,.9)';g.lineWidth=5;g.beginPath();g.arc(c,c,c*.46,0,7);for(const[x,y]of[[1,0],[-1,0],[0,1],[0,-1]]){g.moveTo(c+x*c*.16,c+y*c*.16);g.lineTo(c+x*c*.74,c+y*c*.74)}g.stroke();g.fillStyle='#d8261c';g.beginPath();g.arc(c,c,7,0,7);g.fill();
  g.strokeStyle='rgba(255,246,220,.85)';g.lineWidth=13;g.lineCap='round';g.beginPath();g.arc(c,c,c*.76,3.5,4.5);g.stroke();g.beginPath();g.arc(c,c,c*.76,4.72,4.82);g.stroke()});
 eye=new k.THREE.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.5,roughness:.08});return eye}
const seg=(t,a,b)=>Math.min(1,Math.max(0,(t-a)/(b-a))),ease=t=>t*t*(3-2*t);
const CYCLE=.86,SY=.128,BY=.045;                                                                                     // bolt cycle s, scope and bore height
export default {id:'Longshot',name:'Longshot',desc:'One body shot is enough\nbullet flies right through',tier:2,cls:'sniper',
 auto:false,aim:'scope',recoil:[4.4,.5],rpm:60,damage:165,head:2,mag:5,reload:1.7,equip:.42,spread:14,pellets:1,knock:2,range:200,adsSpread:.04,limb:.62,move:.98,falloff:[90,200,.9],
 proj:{kind:'hitscan',color:0xffd98c,pierce:1,radius:.05,length:3,trail:{color:0xffe9bd,width:.05,life:.35}},
 hip:[.17,-.183,-.375],hipRot:[.02,.05,0],adsDist:.17,zoom:.28,kick:2.8,
 build(k){const {THREE,cyl,cylZ,tube,mesh,lathe,extrude,plastic,matte,metal,mat,glow,group,bake}=k,P=Math.PI,g=new THREE.Group(),rbox=(w,h,d,r,s=1)=>k.rbox(w,h,d,r,s),torus=(R,r,n=28)=>new THREE.TorusGeometry(R,r,7,Math.min(n,30)),ball=(r,n=16)=>k.ball(r,n),V=(...a)=>new THREE.Vector3(...a);
  const steel=mat(0x56626f,{rough:.34,metal:.7}),dark=mat(0x23272f,{rough:.55,metal:.12}),brass=mat(0xf0b445,{rough:.24,metal:.88}),green=plastic(0x1c6a50),rubber=dark,leather=matte(0x6b3519),walnutM=wood(k);
  const lz=(p,n=40)=>lathe(p,n).rotateX(-P/2);                                                                       // [[radius, forward],…]: outside goes forward, inside comes back
  const S=new THREE.Group();
  // --- stock: one flowing piece of walnut
  const o=new THREE.Shape();o.moveTo(.385,.03);o.splineThru([[.408,.02],[.41,.002],[.385,-.014],[.28,-.024],[.16,-.03],[.075,-.03]].map(p=>new THREE.Vector2(...p)));
  o.splineThru([[.05,-.036],[.03,-.066],[.006,-.106],[-.012,-.134],[-.043,-.131],[-.045,-.112],[-.03,-.08],[-.043,-.053],[-.085,-.05],[-.19,-.092]].map(p=>new THREE.Vector2(...p)));
  o.lineTo(-.19,.036);o.splineThru([[-.15,.044],[-.1,.043],[-.066,.032],[-.046,.012],[-.02,.006],[.02,.012]].map(p=>new THREE.Vector2(...p)));o.lineTo(.385,.03);
  S.add(mesh(extrude(o.getPoints(4).map(p=>[p.x,p.y]),.034,.014,4).rotateY(P/2),walnutM));
  S.add(mesh(rbox(.056,.014,.05,.006,2),brass,0,-.147,.0285,-.06));
  S.add(mesh(rbox(.066,.14,.012,.005),brass,0,-.026,.199),mesh(rbox(.064,.142,.026,.012,3),rubber,0,-.026,.216));      // brass butt plate, recoil pad
  for(let i=0;i<4;i++)S.add(mesh(rbox(.067,.006,.018,.002),dark,0,-.068+i*.028,.216));
  S.add(mesh(rbox(.07,.05,.085,.02,3),leather,0,.028,.125));for(const s of[-1,1])for(let i=0;i<5;i++)S.add(mesh(ball(.0034,8),brass,s*.0347,.012,.094+i*.0155));                                           // cheek pad, tacked down
  S.add(mesh(cylZ(.0335,.034,.03,28),brass,0,.012,-.395,0,0,0,[.98,.78,1]));                                         // fore-end cap
  // --- receiver, port, plate, trigger
  S.add(mesh(rbox(.066,.066,.205,.02,3),steel,0,.044,-.09),mesh(rbox(.05,.02,.2,.008,2),steel,0,.075,-.09),mesh(cylZ(.0335,.035,.035,32),steel,0,BY,-.2),mesh(torus(.034,.0045,36),brass,0,BY,-.216));
  S.add(mesh(rbox(.012,.026,.07,.006),dark,.029,.056,-.1),mesh(rbox(.068,.004,.17,.0015),dark,0,.021,-.09));
  S.add(mesh(torus(.03,.0055,28),brass,0,-.05,-.062,0,P/2,0,[1,.9,1]),mesh(tube([[0,-.036,-.054],[0,-.052,-.056],[0,-.064,-.066]],.005,10),dark));
  S.add(mesh(cyl(.0165,.0165,.004,28),brass,.0335,.03,-.035,0,0,P/2),mesh(torus(.0095,.0018,24),dark,.0358,.03,-.035,0,P/2),mesh(ball(.0035,10),dark,.0358,.03,-.035));                 // target medallion
  for(const s of[-1,1])for(const z of[-.012,-.175])S.add(mesh(cyl(.0052,.0058,.005,14),brass,s*.0335,.034,z,0,0,P/2),mesh(rbox(.002,.0015,.008,.0005),dark,s*.0362,.034,z,s*.6));
  // --- leather side saddle
  S.add(mesh(rbox(.007,.04,.108,.003),leather,-.0345,.043,-.136));for(let i=0;i<5;i++)S.add(mesh(torus(.0098,.0026,16),leather,-.0435,.04,-.094-i*.0208,P/2,0,0,[1,1,2.6]));
  // --- scope: hollow, so you look into it
  const sc=new THREE.Group();sc.position.set(0,SY,.03);S.add(sc);
  sc.add(mesh(lz([[.0375,.012],[.0385,.018],[.0385,.062],[.036,.07],[.0265,.09],[.026,.1],[.026,.19],[.028,.2],[.0435,.238],[.0455,.248],[.0455,.306],[.044,.311],[.041,.312],[.0385,.308],[.0385,.24],[.021,.19],[.021,.09],[.031,.06],[.031,.012]],40),green),
   mesh(lz([[.031,.014],[.0335,-.004],[.0375,-.008],[.041,-.003],[.0405,.003],[.0385,.006],[.041,.01],[.0405,.016],[.0385,.018]],44),rubber),                                            // eyecup
   mesh(torus(.0387,.0034,44),brass,0,0,-.062),mesh(torus(.0457,.0038,48),brass,0,0,-.25),mesh(torus(.0425,.0032,48),brass,0,0,-.311));
  const lens=mat(0xff9a1e,{rough:.06,metal:.25,glow:.55,emissive:0xff7a00});
  sc.add(mesh(new THREE.CircleGeometry(.0325,40),eyeglass(k),0,0,-.011),mesh(lz([[.039,.3],[.024,.306],[0,.309]],36),lens));
  for(const z of[-.105,-.182])sc.add(mesh(cylZ(.0315,.0315,.02,32),brass,0,0,z),mesh(rbox(.034,.036,.022,.006),brass,0,-.034,z),mesh(cyl(.005,.005,.074,12),steel,0,-.016,z,0,0,P/2));     // clamps
  const knob=(x,y,rz)=>{const a=group(mesh(cyl(.0165,.018,.012,24),green,0,.004,0),mesh(cyl(.0145,.0145,.017,20),brass,0,.018,0),mesh(cyl(.0115,.0135,.004,20),brass,0,.028,0));for(let i=0;i<10;i++){const t=i/10*P*2;a.add(mesh(rbox(.0032,.013,.0032,.001),dark,Math.cos(t)*.0146,.018,Math.sin(t)*.0146,0,-t))}a.position.set(x,y,-.144);a.rotation.z=rz;return a};
  sc.add(knob(0,.024,0),knob(.024,0,-P/2));
  // --- folded bipod
  for(const s of[-1,1])S.add(mesh(cylZ(.0085,.0105,.12,14),steel,s*.02,-.018,-.45),mesh(cylZ(.0135,.0135,.034,16),rubber,s*.02,-.018,-.515),mesh(torus(.0125,.0025,18),brass,s*.02,-.018,-.496));S.add(mesh(rbox(.066,.026,.034,.009,2),dark,0,-.018,-.392));
  g.add(bake(S));
  // --- barrel: slams back on every shot
  const B=new THREE.Group(),f=new THREE.Shape(),n=96;for(let i=0;i<n;i++){const a=i/n*P*2,r=.0295-.0068*Math.max(0,Math.cos(a*8))**1.4;f[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}f.closePath();
  B.add(mesh(extrude(f,.26,.002,1),steel,0,BY,-.36),mesh(cylZ(.0315,.0315,.034,32),steel,0,BY,-.498),mesh(torus(.0322,.005,36),brass,0,BY,-.486));
  const fin=(z)=>[[.026,z],[.041,z+.002],[.0455,z+.006],[.0455,z+.015],[.041,z+.019],[.026,z+.021]];
  B.add(mesh(lz([[.026,.505],...fin(.514),...fin(.548),...fin(.582),[.028,.61],[.04,.614],[.0475,.619],[.0495,.626],[.0495,.637],[.045,.643],[.03,.643],[.02,.636],[.02,.58]],32),steel,0,BY),mesh(torus(.0395,.0075,30),brass,0,BY,-.642),mesh(cyl(.0205,.0205,.004,24),dark,0,BY,-.615,P/2));
  const barrel=bake(B);g.add(barrel);
  const hot=mesh(cylZ(.0285,.0285,.1,24),glow(0xff7a22,3),0,BY,-.558);hot.visible=false;g.add(hot);
  // --- bolt: turns up, slides back, slams home. Pivot on the bore line
  const bolt=bake(group(mesh(cylZ(.0165,.0165,.12,24),brass,0,0,-.045),mesh(cylZ(.0225,.019,.026,28),brass,0,0,.026),mesh(ball(.0135,18),dark,0,0,.038),mesh(torus(.0215,.0028,28),dark,0,0,.02),
   mesh(tube([[-.01,0,-.002],[-.036,-.004,0],[-.058,-.016,.006],[-.072,-.03,.01]],.0078,16),brass),mesh(ball(.0195,18),brass,-.079,-.038,.012),mesh(torus(.0185,.0026,26),dark,-.0795,-.0385,.012,.4,.9)));
  bolt.position.set(0,.052,.012);g.add(bolt);
  // --- spare rounds in the loops (drawn 5 to 0), and the one the bolt picks up
  const shell=()=>lathe([[0,-.024],[.0078,-.024],[.0085,-.0225],[.0085,-.0205],[.0074,-.019],[.0076,.008],[.0052,.0135],[.0052,.017],[.0042,.024],[.0018,.03],[0,.031]],12);
  const R=new THREE.Group();for(let i=0;i<5;i++)R.add(mesh(shell(),brass,-.0435,.041,-.1772+i*.0208));const rounds=bake(R);g.add(rounds);
  const next=mesh(shell().rotateX(-P/2),brass,.018,.066,-.1);next.visible=false;g.add(next);
  Object.assign(g.userData,{muzzle:V(0,BY,-.655),sight:V(0,SY,.03),bolt,barrel,hot,next,rounds:rounds.children[0],since:9,last:0,gap:9});return g},
 anim(g,s,dt){const u=g.userData;if(!u.bolt)return;u.since+=dt;
  if(s.fire>u.last+.2){u.gap=u.since;u.since=0}u.last=s.fire;
  const len=Math.min(CYCLE,Math.max(.25,u.gap*.8)),r=s.reload;let t=seg(u.since,.2*len,1.05*len);if(r>=.7)t=seg(r,.7,.96);                       // after the shot, and once to finish a reload
  const up=ease(seg(t,0,.2))-ease(seg(t,.8,1)),back=ease(seg(t,.2,.42))-seg(t,.58,.8)**2;
  u.bolt.rotation.z=-1.15*up;u.bolt.position.z=.012+.085*back;u.next.visible=back>.25&&(s.ammo>0||r>=0);u.next.position.y=.05+.016*back;
  u.barrel.position.z=.042*s.fire*s.fire;const h=1-seg(u.since,.05,.8);u.hot.visible=h>.01;u.hot.scale.set(.8+.2*h,.8+.2*h,1);u.hot.position.z=-.558+u.barrel.position.z;
  const n=Math.ceil((r>=0?Math.max(s.ammo,seg(r,.15,.65)):s.ammo)*5-.01),q=u.rounds.geometry,c=q.attributes.position.count/5;q.setDrawRange(0,Math.max(0,n)*c);
  let vm=u.vm;if(vm===undefined||g.parent!==u.par){vm=false;for(let p=g.parent;p;p=p.parent)if(p.name==='viewmodel')vm=true;u.vm=vm;u.par=g.parent}
  const hide=vm&&(G.me?.ads||0)>.8;if(hide!==u.hid){u.hid=hide;g.traverse(o=>{if(o.isMesh)o.layers[hide?'disable':'enable'](0)})}},     // through the scope you see the scope picture, not the gun
 fire(v){v.noise({type:'highpass',f:5200,f2:2600,t:.035,g:.75}).noise({type:'bandpass',f:2100,f2:240,q:.6,t:.17,g:.8})                           // the crack
   .tone({type:'sawtooth',f:620,f2:48,t:.2,g:.42,drive:.6,lp:2400}).tone({type:'triangle',f:210,f2:38,t:.3,g:.5}).thump(1.1,105,.34)              // the slug leaving
   .noise({type:'lowpass',f:1500,f2:140,t:.75,g:.34,delay:.05,a:.03}).noise({type:'bandpass',f:900,f2:260,q:.9,t:.4,g:.13,delay:.21,a:.03});       // it rolls off the hills
  bolt(v,.17,.73)},
 reloadSound(v){v.noise({type:'bandpass',f:900,q:2,t:.05,g:.3,delay:.1}).thump(.25,190,.07,.1);for(let i=0;i<5;i++)v.tone({type:'triangle',f:1650+i*130,f2:1200+i*110,t:.05,g:.13,delay:.36+i*.2}).noise({f:3600,q:3,t:.022,g:.2,delay:.36+i*.2});bolt(v,1.54,.62)}};
/** Four clacks of the bolt: up, back, home, locked. d = when it starts, l = how long it takes. */
function bolt(v,d,l){const c=(t,f,g)=>v.noise({type:'bandpass',f,f2:f*.6,q:3.2,t:.035,g,delay:d+l*t}).tone({type:'square',f:f*.42,f2:f*.25,t:.03,g:g*.22,delay:d+l*t,lp:2600});
 c(.04,2600,.3);v.noise({type:'bandpass',f:1400,f2:2300,q:1.6,t:l*.2,g:.1,delay:d+l*.2,a:.02});c(.42,1500,.42);v.noise({type:'bandpass',f:2300,f2:1300,q:1.6,t:l*.18,g:.1,delay:d+l*.6,a:.02});c(.8,1150,.5);v.thump(.22,160,.07,d+l*.8);c(.98,3000,.3)}
