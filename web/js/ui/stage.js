// The menu's toy studio: your plush hero on a turning wooden pedestal in a hand-built toy landscape. It breathes, waves, follows
// the mouse, shows off a random weapon and answers clicks. Own scene and post pass, drawn through G.renderer.
import {THREE,C,mat,plastic,matte,metal,mesh,rbox,cyl,ball,torus,cone,cap,lathe,extrude,star,bake,canvasTex,group} from '../kit.js';
import * as kit from '../kit.js';import {bus,clamp,damp,rand,pick,TAU,Spring,smooth} from '../util.js';import {G} from '../game/state.js';
import {WEAPONS} from '../weapons/index.js';import {playFn} from '../audio.js';import {softToy} from '../game/puppet.js';import {Wobble} from '../game/wobble.js';import {menuSky} from '../fx/sky.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),{sin,cos,PI,abs,max,min}=Math,FLOOR=-.52;
let S=null,on=false,toy=null,next=null,want={char:'Bear',team:0xef4b3f,look:null},rt=null,scale=1,slow=0,T=0,old=null;
const mouse={x:0,y:0,at:0},drag={on:false,x:0,v:0,yaw:0,moved:0},act={name:'',t:0,d:1},squash=new Spring(260,13,1),kick=new Spring(240,15),drop={y:0,v:0,fall:false};
let waveIn=1.2,blinkIn=2,shut=0,lastGun='',clicks=0,focusX=.69,focusY=.5,view=3.12,rise=0,hop=false;
// the dressing room: what the camera looks at, whether the gun is put away, and how the toy answers the next change of clothes
let part='all',bare=false,stay=false,answer='',cam={y:.62,v:3.5,f:.385,ready:false};

// ---- the set ------------------------------------------------------------------------------------------------------
/** Long soft wood grain, tinted by the material. */
const grain=()=>canvasTex(512,256,(g,w,h)=>{g.fillStyle='#f3e2c8';g.fillRect(0,0,w,h);for(let i=0;i<150;i++){const y=Math.random()*h,a=rand(2,7);g.strokeStyle=`rgba(${pick(['120,70,30','150,95,45','255,240,215'])},${rand(.05,.2)})`;g.lineWidth=rand(1,4);g.beginPath();for(let x=0;x<=w;x+=16){const q=y+a*sin(x/w*TAU+i);x?g.lineTo(x,q):g.moveTo(x,q)}g.stroke()}
 for(let i=0;i<4;i++){const x=rand(w),y=rand(h);for(let r=14;r>2;r-=3){g.strokeStyle=`rgba(110,62,26,${.12+.02*r})`;g.lineWidth=1.6;g.beginPath();g.ellipse(x,y,r*2,r*.7,0,0,TAU);g.stroke()}}},{repeat:[2,1]});
const softDot=()=>canvasTex(128,128,(g)=>{const r=g.createRadialGradient(64,64,4,64,64,64);r.addColorStop(0,'rgba(38,26,40,.75)');r.addColorStop(.55,'rgba(38,26,40,.34)');r.addColorStop(1,'rgba(38,26,40,0)');g.fillStyle=r;g.fillRect(0,0,128,128)});
/** Felt: tiny crossed fibres, so the ground reads as fabric up close. */
const felt=()=>canvasTex(512,512,(g,w,h)=>{g.fillStyle='#e9e9e9';g.fillRect(0,0,w,h);for(let i=0;i<9000;i++){const x=rand(w),y=rand(h),a=rand(TAU),l=rand(4,13),b=pick([170,200,255,255]);g.strokeStyle=`rgba(${b},${b},${b},.3)`;g.beginPath();g.moveTo(x,y);g.lineTo(x+cos(a)*l,y+sin(a)*l);g.stroke()}},{repeat:[26,26]});
function sky(){const t=canvasTex(8,512,(g,w,h)=>{const r=g.createLinearGradient(0,0,0,h);[[0,'#3f9fe6'],[.3,'#62b8f2'],[.45,'#a9dcf7'],[.495,'#e6f1e6'],[.53,'#ffeccb'],[1,'#c7dd8c']].forEach(a=>r.addColorStop(...a));g.fillStyle=r;g.fillRect(0,0,w,h)});
 return new THREE.Mesh(new THREE.SphereGeometry(60,32,24),new THREE.MeshBasicMaterial({map:t,side:THREE.BackSide,fog:false,depthWrite:false}))}
function tree(h,c,round){const g=new THREE.Group(),l=matte(c);g.add(mesh(cyl(.06,.09,h*.45,12),matte(C.wood),0,h*.2,0));if(round){g.add(mesh(ball(h*.34,26),l,0,h*.66,0,0,0,0,[1,1.12,1]))}else for(let i=0;i<3;i++){const r=h*(.32-.075*i);g.add(mesh(lathe([[0,h*.3],[r*.55,h*.31],[r*.8,-h*.005],[r*.98,-h*.03],[r,0],[r*.94,h*.035],[r*.35,h*.27],[0,h*.33]].filter((p,k)=>k>1),24),l,0,h*(.38+i*.2),0))}return g}
/** A wooden play block with a routed frame and a raised shape on the front. */
function block(s,c,face,wood){const g=new THREE.Group(),p=plastic(c);g.add(mesh(rbox(s,s,s,s*.09,4),wood));for(const[ry,f]of[[0,1],[PI/2,1]]){const q=new THREE.Group();q.rotation.y=ry;const o=s*.501;
  const fr=new THREE.Shape(),R=s*.4,r=s*.31,rr=(sh,a,k)=>{sh.moveTo(-a+k,-a);sh.lineTo(a-k,-a);sh.quadraticCurveTo(a,-a,a,-a+k);sh.lineTo(a,a-k);sh.quadraticCurveTo(a,a,a-k,a);sh.lineTo(-a+k,a);sh.quadraticCurveTo(-a,a,-a,a-k);sh.lineTo(-a,-a+k);sh.quadraticCurveTo(-a,-a,-a+k,-a)};rr(fr,R,s*.08);const ho=new THREE.Path();rr(ho,r,s*.06);fr.holes.push(ho);
  q.add(mesh(extrude(fr,s*.02,s*.01),p,0,0,o),face==='star'?mesh(extrude(star(s*.21,s*.11),s*.03,s*.018),p,0,0,o):face==='ring'?mesh(torus(s*.14,s*.05,28),p,0,0,o,0,0,0,[1,1,.6]):mesh(ball(s*.18,22),p,0,0,o,0,0,0,[1,1,.35]));g.add(q)}return g}
function build(){const r=G.renderer,sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(26,1.6,.5,120);S={sc,cam,live:[]};
 // environment light: a soft sky with one warm window
 {const e=new THREE.Scene(),pm=new THREE.PMREMGenerator(r),tm=r.toneMapping;e.add(sky());const p=(w,h,c,k,x,y,z)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)};p(14,10,0xfff0d0,9,14,16,14);p(5,16,0xffffff,5,-20,8,6);p(20,4,0xffe2b8,3,0,14,-20);
  r.toneMapping=THREE.NoToneMapping;sc.environment=pm.fromScene(e,.03).texture;r.toneMapping=tm;sc.environmentIntensity=.62;pm.dispose()}
 sc.add(menuSky());sc.fog=new THREE.Fog(0xffe9c6,13,44);sc.add(new THREE.HemisphereLight(0xbfe3ff,0xd8c08a,.55));
 const sun=new THREE.DirectionalLight(0xffdfb0,3.3);sun.position.set(4.2,6.4,5.2);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);const c=sun.shadow.camera;c.left=-5.5;c.right=4;c.bottom=-3.5;c.top=4;c.near=1;c.far=22;sun.shadow.bias=-.0004;sun.shadow.normalBias=.022;sun.shadow.radius=5;sun.shadow.blurSamples=12;
 const rim=new THREE.DirectionalLight(0xfff0d8,2.1);rim.position.set(-4,4.5,-6);sc.add(sun,sun.target,rim);
 const wt=grain(),wood=new THREE.MeshPhysicalMaterial({color:0xd99a5c,map:wt,roughness:.5,clearcoat:.45,clearcoatRoughness:.35}),pale=new THREE.MeshStandardMaterial({color:0xf0cf9c,map:wt,roughness:.6});
 // ground and hills: felt over padding
 const ft=felt(),fm=(col)=>new THREE.MeshStandardMaterial({color:col,map:ft,roughness:1}),set=new THREE.Group();
 const ground=mesh(new THREE.CircleGeometry(40,64),fm(0xa9d163),0,FLOOR,0,-PI/2);sc.add(ground);
 for(const[x,y,z,a,b,d,col]of[[-7,-1.6,-10,6,2.9,4,0x8fc659],[4.5,-1.9,-9.5,5.4,3,3.6,0x7fbb55],[-1.4,-2.6,-15,8,4.4,4,0xa7d47a],[11,-2.4,-16,8,5.4,4,0x9acb78],[-15,-2.4,-17,9,5.6,4,0xb4da93]]){const h=mesh(ball(1,48),fm(col),x,y,z,0,0,0,[a,b,d]);h.castShadow=false;sc.add(h)}
 for(const[x,z,h,col,rd]of[[1.95,-3.4,1.7,0x3f9f5b,0],[2.8,-4.6,2.2,0x4fb067,0],[-2.3,-4.2,1.5,0x66b84a,1],[-3.2,-5.2,2,0x3f9f5b,0],[-5.2,-6.2,1.7,0x7cc452,1],[-6.6,-6.8,2.3,0x4fb067,0],[4.3,-6.4,1.9,0x7cc452,1],[-1,-7,1.5,0x4fb067,0]]){const t=tree(h,col,rd);t.position.set(x,FLOOR,z);set.add(t)}
 // toys left lying about
 const b1=block(.62,C.red,'star',pale),b2=block(.62,C.sky,'ring',pale),b3=block(.5,C.amber,'dot',pale);b1.position.set(1.62,FLOOR+.31,-1.25);b1.rotation.y=-.5;b2.position.set(2.3,FLOOR+.31,-1.55);b2.rotation.y=.25;b3.position.set(1.9,FLOOR+.87,-1.4);b3.rotation.y=-.2;set.add(b1,b2,b3);
 const bl=new THREE.Group(),bs=.33;for(let i=0;i<6;i++){const g=new THREE.SphereGeometry(bs,10,24,i*PI/3,PI/3);bl.add(mesh(g,plastic([C.red,C.cream,C.sky,C.cream,C.amber,C.cream][i])))}bl.add(mesh(cyl(.07,.07,.03,20),plastic(C.cream),0,bs-.008,0));bl.rotation.set(.5,.3,-.55);bl.position.set(-1.72,FLOOR+bs,-.75);set.add(bl);
 for(const[x,z,ry,col]of[[-1.55,.35,.7,C.coral],[-2.15,.1,-.35,C.teal]]){const p=new THREE.Group(),m=matte(col);p.add(mesh(cyl(.055,.055,.62,8),m),mesh(cyl(.058,.058,.4,8),matte(C.cream),0,-.02,0),mesh(cone(.055,.11,12),matte(C.cream),0,.365,0),mesh(cone(.024,.05,10),m,0,.4,0));p.rotation.set(PI/2,0,ry);p.position.set(x,FLOOR+.055,z);set.add(p)}
 for(let i=0;i<26;i++){const a=i*2.4,r=1.7+(i*.37%2.6),x=cos(a)*r-.6,z=sin(a)*r*.8-.4;if(z>1.4)continue;const f=new THREE.Group(),m=matte(pick([C.cream,C.yellow,C.coral]));for(let k=0;k<5;k++)f.add(mesh(ball(.034,8),m,cos(k*TAU/5)*.042,.012,sin(k*TAU/5)*.042,0,0,0,[1,.5,1]));f.add(mesh(ball(.028,8),matte(C.amber),0,.022,0));f.position.set(x,FLOOR,z);set.add(f)}
 sc.add(bake(set));
 // hanging sun (the clouds are real ones: fx/sky.js)
 const sg=new THREE.Group(),sm=mat(C.amber,{rough:.5,glow:.35,emissive:0xff9a20});sg.add(mesh(lathe([[0,.12],[.5,.1],[.66,.05],[.7,0],[.66,-.05],[0,-.08]],40),sm,0,0,0,PI/2),mesh(torus(.52,.035,40),mat(0xffd98a,{rough:.5,glow:.2}),0,0,.09));for(let i=0;i<12;i++){const a=i/12*TAU,l=i%2?.24:.34;sg.add(mesh(cap(.062,l,10),sm,cos(a)*(.86+l*.4),sin(a)*(.86+l*.4),0,0,0,a-PI/2))}
 const sunny=bake(sg);sunny.traverse(o=>o.castShadow=false);sunny.position.set(4.05,2.75,-8);const hang=mesh(cyl(.012,.012,8,5),mat(0xf6ead2),4.05,7.6,-8.05);hang.castShadow=false;sc.add(sunny,hang);S.live.push(t=>{sunny.rotation.z=t*.12});
 // pedestal: turned wooden stand, painted staves, brass hoops, felt top
 S.team=new THREE.MeshPhysicalMaterial({color:want.team,roughness:.38,clearcoat:.55,clearcoatRoughness:.3});S.felt=new THREE.MeshStandardMaterial({color:want.team,map:ft.clone(),roughness:1});S.felt.map.repeat.set(3,3);
 const pd=new THREE.Group(),brass=metal(C.gold),cream=plastic(0xfff1d6),N=30;
 pd.add(mesh(lathe([[0,-.52],[1.2,-.52],[1.235,-.505],[1.24,-.47],[1.2,-.43],[1.12,-.415],[1.08,-.4],[1.06,-.38],[0,-.38]],72),wood));for(let i=0;i<N;i++){const a=(i+.5)/N*TAU;pd.add(mesh(rbox(.208,.27,.07,.022,3),i%2?S.team:cream,sin(a)*.985,-.245,cos(a)*.985,0,a))}
 pd.add(mesh(torus(1.03,.022,72),brass,0,-.375,0,PI/2),mesh(torus(1.03,.022,72),brass,0,-.115,0,PI/2));
 S.stand=bake(pd);sc.add(S.stand);const tt=new THREE.Group();tt.add(mesh(lathe([[0,-.115],[1.02,-.115],[1.06,-.1],[1.075,-.065],[1.06,-.03],[1.02,-.012],[.9,-.004],[.895,-.012],[0,-.012]],72),wood));for(let i=0;i<20;i++){const a=i/20*TAU;tt.add(mesh(ball(.022,10),brass,sin(a)*.965,-.006,cos(a)*.965,0,0,0,[1,.6,1]))}
 S.turn=new THREE.Group();S.turn.add(bake(tt),mesh(new THREE.CircleGeometry(.893,64),S.felt,0,-.004,0,-PI/2));S.hold=new THREE.Group();S.turn.add(S.hold);sc.add(S.turn);
 const dot=softDot(),sh=(R,y,o)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(R*2,R*2),new THREE.MeshBasicMaterial({map:dot,transparent:true,opacity:o,depthWrite:false,fog:false}));m.rotation.x=-PI/2;m.position.y=y;return m};
 S.foot=sh(.62,.002,.7);S.turn.add(S.foot);sc.add(sh(2,FLOOR+.004,.75));
 // brass name plate
 S.pc=document.createElement('canvas');S.pc.width=512;S.pc.height=150;S.pt=new THREE.CanvasTexture(S.pc);S.pt.colorSpace=THREE.SRGBColorSpace;S.pt.anisotropy=8;const pl=new THREE.Group();pl.add(mesh(rbox(.76,.235,.05,.05,4),wood),mesh(rbox(.71,.19,.05,.035,4),brass,0,0,.008));
 pl.add(mesh(new THREE.PlaneGeometry(.66,.66*150/512*.86),new THREE.MeshStandardMaterial({map:S.pt,transparent:true,roughness:.5,metalness:.2}),0,0,.0345));for(const x of[-.325,.325])pl.add(mesh(ball(.014,10),metal(0xd99a2b),x,0,.034,0,0,0,[1,1,.6]));pl.position.set(0,-.25,1.06);pl.rotation.x=-.06;sc.add(pl);
 // a little pool of puffs and stars
 S.fx=['puff','star'].map(k=>{const g=k==='puff'?ball(1,12):extrude(star(1,.55),.3,.14),m=new THREE.InstancedMesh(g,k==='puff'?new THREE.MeshStandardMaterial({roughness:1}):new THREE.MeshStandardMaterial({roughness:.35,emissive:0xffa020,emissiveIntensity:.3}),40);m.frustumCulled=false;m.setColorAt(0,new THREE.Color(1,1,1));m.count=40;m.p=Array.from({length:40},()=>({l:0,t:1,p:V(),v:V(),s:0,r:0,g:0}));m.i=0;const z=new THREE.Matrix4().makeScale(0,0,0);for(let i=0;i<40;i++)m.setMatrixAt(i,z);sc.add(m);return m});
 // final picture: glow from mip levels, tone map, warm grade, vignette
 S.post=new THREE.ShaderMaterial({uniforms:{t:{value:null},ex:{value:1}},depthTest:false,depthWrite:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`uniform sampler2D t;uniform float ex;varying vec2 u;
vec3 soft(float l){vec2 p=exp2(l)/vec2(textureSize(t,0));return .25*(textureLod(t,u+p*vec2(.5,.25),l).rgb+textureLod(t,u+p*vec2(-.25,.5),l).rgb+textureLod(t,u+p*vec2(-.5,-.25),l).rgb+textureLod(t,u+p*vec2(.25,-.5),l).rgb);}
vec3 neutral(vec3 c){float x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<.76)return c;float d=.24,n=1.-d*d/(p+d-.76);c*=n/p;return mix(c,vec3(n),1.-1./(.15*(p-n)+1.));}
void main(){vec3 c=textureLod(t,u,0.).rgb,b=soft(3.)*.4+soft(4.4)*.35+soft(5.6)*.25;c=mix(c,b,.05)+max(b-.95,0.)*.35;c*=ex;
float y=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(y),c,1.08);c=mix(c*vec3(.97,1.,1.07),c*vec3(1.03,1.,.95),smoothstep(.05,.6,y));c=neutral(max(c,0.));
vec2 q=(u-.5)*vec2(1.,.9);c*=1.-.3*smoothstep(.14,.66,dot(q,q)*1.35);
c=mix(1.055*pow(c,vec3(1./2.4))-.055,c*12.92,vec3(lessThan(c,vec3(.0031308))));float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);gl_FragColor=vec4(c+(n-.5)/255.,1.);}`});
 S.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),S.post);S.quad.frustumCulled=false;S.qs=new THREE.Scene();S.qs.add(S.quad);S.qc=new THREE.Camera()}
const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),P=V(),D=V(),col=new THREE.Color();
function puff(k,n,pos,{speed=1.4,up=.6,size=.1,life=.6,g=0,colors=[0xffffff],flat=0}={}){const m=S.fx[k];for(let i=0;i<n;i++){const p=m.p[m.i],a=rand(TAU),u=flat?rand(.1,.35):rand(-.3,1);p.p.copy(pos);p.v.set(cos(a),u+up,sin(a)).multiplyScalar(speed*rand(.6,1.2));p.l=p.t=life*rand(.7,1.2);p.s=size*rand(.6,1.25);p.r=rand(TAU);p.g=g;m.setColorAt(m.i,col.set(pick(colors)));m.i=(m.i+1)%40}m.instanceColor.needsUpdate=true}
function stepFx(dt){for(const m of S.fx){let live=false;for(let i=0;i<40;i++){const p=m.p[i];if(p.l<=0&&!p.s)continue;live=true;p.l-=dt;if(p.l<=0){p.s=0;m.setMatrixAt(i,M4.makeScale(0,0,0));continue}const q=p.l/p.t;p.v.y-=p.g*dt;p.v.multiplyScalar(Math.exp(-dt*(p.g?.8:3.5)));p.p.addScaledVector(p.v,dt);const s=p.s*(p.g?min(1,q*3):sin(min(1,(1-q)*3+.25)*PI/2)*min(1,q*2.2));m.setMatrixAt(i,M4.compose(p.p,Q.setFromEuler(E.set(p.g?p.r*.3:0,p.g?p.r+(1-q)*5:0,p.r+(1-q)*4)),D.set(s,s,s)))}if(live)m.instanceMatrix.needsUpdate=true}}

// ---- the toy ------------------------------------------------------------------------------------------------------
const CLS={pistol:[.82,'up'],smg:[.92,'up'],thrown:[.75,'up'],rifle:[1,'cross'],sniper:[1.2,'cross'],shotgun:[1,'cross'],heavy:[.98,'cross'],staff:[1.5,'staff'],melee:[1.15,'staff']};
/** A different weapon every time: scaled so it reads as a big toy, held to suit its size. */
function arm(t){const ids=Object.keys(WEAPONS).filter(i=>i!==lastGun||Object.keys(WEAPONS).length<2);if(!ids.length)return;const id=pick(ids),def=WEAPONS[id];let g;try{g=def.build(kit)}catch(e){console.warn('stage weapon '+id,e.message);return}lastGun=id;
 const b=new THREE.Box3().setFromObject(g),s=b.getSize(V()),[len,pose]=CLS[def.cls]||CLS.rifle,k=min(len/max(.05,s.z),.62/max(.05,s.y),.75/max(.05,s.x));t.gun?.removeFromParent();g.scale.setScalar(k);g.traverse(o=>{if(o.isMesh)o.castShadow=true});const w=new THREE.Group();w.add(g);(t.parts.chest||t.parts.body).add(w);
 Object.assign(t,{gun:w,gm:g,def,pose,gs:{t:0,fire:0,spin:0,reload:-1,ammo:1,charge:0},half:-b.min.z*k,grow:0})}
function make(){const c=G.chars?.[want.char]||Object.values(G.chars||{})[0];if(!c)return null;let b=null;try{b=softToy({char:want.char,team:want.team,look:want.look||undefined})}catch(e){console.warn('soft toy',e)}b||=c.build({team:want.team,look:want.look||undefined,kit});b.root.updateMatrixWorld(true);b.root.traverse(o=>{if(o.isMesh)o.castShadow=true});b.root.rotation.y=0;const t={id:want.char,team:want.team,root:b.root,parts:b.parts,wob:b.wob,free:b.dispose,name:want.char==='Person'&&want.look?.name||c.name,top:new THREE.Box3().setFromObject(b.root).max.y,neck:b.parts.head.getWorldPosition(V()).y};
 t.jig=(b.parts.jiggle||[]).slice(0,14).map(o=>({o,r:o.rotation.clone(),y:o.position.y,hat:/hat|cap|crown|duck/i.test(o.name)}));t.wob=new Wobble(t.jig.length);t.jig.forEach((j,i)=>{if(j.hat)t.wob.hat[i]=1});t.spin=t.vy=0;
 t.rest={};for(const k of['armL','armR','head','body','hips','tail','earL','earR'])if(b.parts[k])t.rest[k]={q:b.parts[k].quaternion.clone(),r:b.parts[k].rotation.clone(),p:b.parts[k].position.clone()};return t}
function plate(name){const g=S.pc.getContext('2d'),w=512,h=150;g.clearRect(0,0,w,h);g.textAlign='center';g.textBaseline='middle';const s=(name||'').toUpperCase();let f=112;do{g.font=`${f}px "Lilita One",sans-serif`;f-=6}while(g.measureText(s).width>460&&f>30);g.fillStyle='rgba(255,240,190,.9)';g.fillText(s,w/2,h/2+8);g.fillStyle='#5a3310';g.fillText(s,w/2,h/2+4);S.pt.needsUpdate=true}
const drop_=o=>{o.removeFromParent();o.traverse(m=>m.isMesh&&m.geometry.dispose())};// shared geometry simply uploads again if somebody still uses it
function swap(){const t=make();if(!t)return;const keep=toy&&toy.id===t.id&&toy.def,was=toy;was?.root.removeFromParent();if(keep){toy.gun.removeFromParent();(t.parts.chest||t.parts.body).add(toy.gun);for(const k of['gun','gm','def','pose','gs','half'])t[k]=toy[k];t.grow=1}else arm(t);if(was){drop_(was.root);was.free?.()}toy=t;S.hold.add(t.root);S.team.color.set(want.team);S.felt.color.set(want.team).lerp(col.set(0xffffff),.12);plate(t.name);
 if(keep&&answer){react(answer)}else if(keep){squash.kick(-5);drag.v+=16;puff(1,9,P.set(0,.9,.3),{speed:2.6,up:.7,g:6,size:.07,life:.9,colors:[want.team,0xffe08a]})}else{drop.y=1.5;drop.v=0;drop.fall=true;hop=false;shut=.25;drag.yaw=drag.v=0;do_('')}answer=''}
/** Choose the toy on the stand. Same animal in another colour spins round; another animal drops in from above. */
export function setToy(char,team,look=null,how=''){if(want.char===char&&want.team===team&&want.look===look&&toy)return;want={char,team,look};answer=how;if(on)next=.001}
/** The dressing room. focus('face'|'chest'|'legs'|'feet'|'body'|'all'): the camera glides there; away=true puts the gun down so nothing hides the clothes. */
export function focus(p='all',away=false){part=p;stay=false;if(bare!==away){bare=away;if(!away&&toy)toy.grow=0}if(away&&act.name==='aim')act.name=''}
/** A new name on the brass plate. */
export function rename(n){if(toy&&S){toy.name=n;plate(n)}}
/** How the toy answers a change of clothes: every kind of thing feels different to put on. */
export function react(k){if(!toy)return;shove(rand(-1,1),-.4,.8);const top=toy.top,puffs=(y,n=8,c=[want.team,0xffe08a])=>puff(1,n,P.set(0,y,-.0),{speed:2.3,up:.6,g:6,size:.05,life:.8,colors:c});blinkIn=1.4;
 if(k==='hat'){do_('hat',.7);squash.kick(-5.5);puffs(top-.05)}else if(k==='hair'){do_('shake',.75);toy.wob.nudge(1,0,.6);puffs(top-.1,6)}else if(k==='face'){do_('mug',.8);squash.kick(-2.5)}else if(k==='glasses'){do_('hat',.55);squash.kick(-2)}
 else if(k==='top'){do_('twist',.8);toy.wob.nudge(-1,0,.7);squash.kick(-4);drag.v+=5}else if(k==='legs'){do_('wiggle',.85);toy.wob.nudge(1,.3,.5);squash.kick(-3)}else if(k==='feet'){do_('hop',.6);hop=false;drop.v=2;drop.y=.001;drop.fall=true}else if(k==='build'){do_('twist',.7);toy.wob.poke(.6,.6,1);squash.kick(-8);puffs(top*.6)}
 else if(k==='back'){do_('twist',.8);drag.v-=20;squash.kick(-3)}else if(k==='undo'){drag.v-=14;squash.kick(-3)}else if(k==='colour'){do_('nod',.5);squash.kick(-2.2)}
 else{do_('cheer',.8);toy.wob.poke(.9,.4,1.6);drag.v+=24;hop=true;drop.v=3.1;drop.y=.001;drop.fall=true;squash.kick(4);puffs(top*.7,14)}}
const do_=(n,d=1)=>{act.name=n;act.t=0;act.d=d};
export function wave(){do_('wave',1.7)}
/** Leaving for a match: one proud jump. */
export function cheer(){do_('cheer',.9);hop=true;drop.v=3.6;drop.y=max(drop.y,.001);drop.fall=true;squash.kick(4)}
function shoot(){const t=toy;if(!t?.gm)return;t.gs.fire=1;t.gs.spin=1;kick.kick(5+4*(t.def.kick||1));squash.kick(-2.5);playFn(t.def.fire?v=>t.def.fire(v):v=>v.thump?.(.5),{vol:.5,bus:'ui'});const m=t.gm.userData.muzzle;if(m&&t.def.cls!=='melee'&&t.def.cls!=='thrown'){t.gm.localToWorld(P.copy(m));puff(0,7,P,{speed:1.3,up:.5,size:.1,life:.45,colors:[0xffffff,0xffe6c0]});puff(1,5,P,{speed:2.6,up:.9,g:5,size:.06,life:.8,colors:[t.def.proj?.color||0xffc53a,0xffe08a]})}else drag.v+=18}
/** The springs of the soft toy (game/wobble.js): push it in the direction (wx,wz) of the picture. brush = the pointer only strokes past. */
const shove=(wx,wz,k=1,brush=false)=>{const w=toy?.wob;if(!w)return;const a=S.turn.rotation.y,c=cos(a),s=sin(a),x=wx*c-wz*s,z=wx*s+wz*c;brush?w.nudge(x,z,k):w.poke(x,z,k)};
/** A click on the stand: the gun fires, the toy gets booped, spins or hops. */
function poke(x,y){if(!toy)return;const r=new THREE.Raycaster();r.setFromCamera({x,y},S.cam);const h=r.intersectObject(toy.root,true)[0];if(!h){if(r.intersectObject(S.turn,true)[0]){drag.v+=10;bus.emit('ui',{name:'tick'})}return}
 toy.root.worldToLocal(D.copy(h.point));toy.wob.poke(-Math.sign(D.x||1)*min(1,.35+abs(D.x)*2),.8,D.y>toy.neck?1.5:1.1);
 let o=h.object,gun=false;while(o){if(o===toy.gun)gun=true;o=o.parent}if(gun){do_('aim',.7);shoot();return}
 bus.emit('ui',{name:'boop'});shove(clamp(-h.point.x*3.2,-1,1),-.8,1.6);const n=clicks++%4;playFn(v=>v.tone({type:'triangle',f:[620,740,880,1040][n],f2:[980,1180,1400,1600][n],t:.11,g:.22}),{bus:'ui'});puff(0,4,h.point,{speed:.9,size:.05,life:.4});
 if(n===0){do_('giggle',.95);shut=.8;squash.kick(-6)}else if(n===1){do_('hop',.9);hop=true;drop.v=3.5;drop.y=.001;drop.fall=true}else if(n===2){do_('spin',.8);drag.v+=22;squash.kick(3);puff(1,8,P.set(0,1.2,.2),{speed:2.4,g:6,size:.07,life:.9,colors:[0xffe08a,want.team]})}else{do_('aim',.9);shoot()}}
/** The part of the page that belongs to the toy: drag turns it, a click pokes it. */
export function bindStage(el){const nd=e=>{mouse.x=e.clientX/innerWidth*2-1;mouse.y=1-e.clientY/innerHeight*2;mouse.at=T};addEventListener('pointermove',e=>{if(!on)return;const bx=mouse.x;nd(e);if(!drag.on&&abs(mouse.x*.5+.5-focusX)<.09&&abs(mouse.y)<.7)shove(clamp((mouse.x-bx)*9,-1,1),0,.3,true);if(drag.on){const d=e.clientX-drag.x;drag.x=e.clientX;drag.moved+=abs(d);drag.yaw+=d*.011;drag.v=d*.4}});
 el.addEventListener('pointerdown',e=>{if(!on)return;nd(e);drag.on=true;stay=bare;drag.x=e.clientX;drag.moved=0});addEventListener('pointerup',()=>{if(!drag.on)return;drag.on=false;if(on&&drag.moved<7)poke(mouse.x,mouse.y)});addEventListener('pointercancel',()=>drag.on=false)}
export const turnToy=v=>{drag.v+=v;stay=bare};
/** Where the toy stands on the page: x,y as 0..1 of the window, view = metres of height shown. */
export function frameStage(x,y,v){focusX=x;focusY=y;view=v}

/** The springy body from the game (js/game/wobble.js) on top of the pose: the head arrives late, hats lift, tufts and earrings swing. */
function wobble(dt,spin,vy){const t=toy,p=t.parts,W=t.wob,R=t.rest;W.shift(clamp((spin-t.spin)*.16,-3.4,3.4),vy-t.vy,0);W.turn(clamp(spin*dt,-.4,.4));t.spin=spin;t.vy=vy;W.update(dt,vy);t.root.rotation.x=W.rx(0);t.root.rotation.z=W.rz(0);p.body.rotation.x+=W.rx(1)+W.rx(2)*.8;p.body.rotation.z+=W.rz(1)+W.rz(2)*.8;p.body.rotation.y+=W.twist*.7;
 p.head.rotation.x+=W.rx(3);p.head.rotation.z+=W.rz(3);p.head.rotation.y+=W.headTwist*.6;const y=1+W.crown,x=1/Math.sqrt(y);p.head.scale.set(x,y,x);p.head.position.y=R.head.p.y+W.neck*.6;
 for(let i=0;i<t.jig.length;i++){const j=t.jig[i],f=j.hat?.42:.8;j.o.rotation.set(j.r.x+W.jx[i]*f,j.r.y,j.r.z+W.jz[i]*f+.02*sin(T*2+i));if(j.hat)j.o.position.y=j.y+min(W.jy[i]+(W.lift||0),.2)}}
const DOWN=V(0,-1,0),aim=(o,x,y,z,k,st=1)=>{Q.setFromUnitVectors(DOWN,D.set(x,y,z).normalize());o.quaternion.slerp(Q,k);o.scale.y=st},X=V(),Y=V(),Z=V();
function pose(dt){const t=toy,p=t.parts,a=act,q=a.name?a.t/a.d:1,env=a.name?smooth(min(1,q*6))*smooth(min(1,(1-q)*5)):0;if(a.name){a.t+=dt;if(a.t>=a.d)a.name=''}const is=n=>a.name===n?env:0,k=1-Math.exp(-14*dt),br=sin(T*2.1),sway=sin(T*.9);
 // follow the pointer for a while after it moves, otherwise look around
 const fresh=T-mouse.at<4&&mouse.at>0,lx=fresh?clamp((mouse.x-(focusX*2-1))*1.1,-.75,.75):sin(T*.43)*.35*(sin(T*.31)>0?1:.2),ly=fresh?clamp((mouse.y-.25)*.5,-.3,.35):.04*br;t.lx=damp(t.lx||0,lx*(bare?.4:1),7,dt);t.ly=damp(t.ly||0,ly*(bare?.5:1),7,dt);
 const y=wrap(drag.yaw),look=abs(y)<1.2?1:.25,gig=is('giggle')*sin(T*34)*.05,R=t.rest;
 p.head.rotation.set(R.head.r.x+t.ly*look+.03*br-is('hop')*.15+is('giggle')*.18,R.head.r.y-(t.lx*look+y*.35*look),R.head.r.z+sway*.045+gig*1.6+is('wave')*.13);const sk=is('shake');if(sk||is('hat')||is('mug')||is('nod')){p.head.rotation.y+=sk*.42*sin(T*24);p.head.rotation.z+=sk*.14*sin(T*24+1)+is('mug')*.2*sin(q*TAU);p.head.rotation.x+=is('hat')*.3*sin(q*TAU)+is('mug')*.16+is('nod')*.2*sin(q*TAU*1.5)}
 p.body.rotation.set(R.body.r.x-.02+.012*br+is('giggle')*.1+kick.x*.05,R.body.r.y-t.lx*.18*look,R.body.r.z+sway*.03+gig+is('wave')*.05);const tw=is('twist'),wg=is('wiggle');p.body.rotation.y+=tw*.5*sin(q*TAU*1.5);p.body.rotation.z+=wg*.09*sin(T*20+2);p.hips.position.x=R.hips.p.x+sway*.018+wg*.045*sin(T*20);p.hips.position.y=R.hips.p.y;p.body.scale.set(1-.008*br,1+.012*br,1-.008*br);
 const air=drop.fall&&drop.y>.05?1:0;p.legL.rotation.x=damp(p.legL.rotation.x,air*.5,16,dt);p.legR.rotation.x=damp(p.legR.rotation.x,-air*.4,16,dt);p.legL.rotation.z=-.04-sway*.02;p.legR.rotation.z=.04-sway*.02;
 // ears and tail lag behind
 const w=clamp(drag.v*.02+squash.v*.05,-.6,.6);for(const[n,s]of[['earL',1],['earR',-1]])if(p[n])p[n].rotation.set(R[n].r.x+w*.7+.03*br,R[n].r.y,R[n].r.z+s*.03*sin(T*1.3)+gig);if(p.tail)p.tail.rotation.set(R.tail.r.x,R.tail.r.y+sin(T*(3+is('wave')*9+is('hop')*9))*(.2+.25*env),R.tail.r.z);wobble(dt,drag.on?clamp(drag.v*2.2,-14,14):drag.v,drop.fall?drop.v:0);
 // arms and weapon. Body space: +x = its right paw = left on screen, -z = towards you
 const ch=is('cheer'),gun=bare?null:t.gun,rec=kick.x;if(t.gun)t.gun.visible=!bare;let gx,gy,gz;
 if(gun){t.grow=damp(t.grow,1,9,dt);const A=is('aim'),bob=.012*br;
  if(t.pose==='cross'){gx=.27;gy=.13+bob+ch*.42+A*.1;gz=-.43+rec*.05;Z.set(-.8+A*.25,.36+rec*.12+A*.4,-.44).normalize().negate();Y.set(0,1,-.12)}
  else if(t.pose==='staff'){gx=.55;gy=.2+bob+ch*.4+A*.1;gz=-.26;Z.set(.2+A*.2-rec*.05,1,-.22-A*.3).normalize().negate();Y.set(1,0,-.35)}
  else{gx=.53;gy=.29+bob+ch*.32+A*.08-rec*.02;gz=-.27;Z.set(.5+A*.12-rec*.06,.85,-.2).normalize().negate();Y.set(1,0,-.1)}
  X.crossVectors(Y,Z).normalize();Y.crossVectors(Z,X);gun.position.set(gx,gy,gz).addScaledVector(Z,rec*.03);gun.quaternion.setFromRotationMatrix(M4.makeBasis(X,Y,Z));gun.scale.setScalar(t.grow*(1+.0));
  aim(p.armR,gx-.29,gy-.36,gz+.02,1,clamp(Math.hypot(gx-.29,gy-.36,gz+.02)/.3,.9,1.25))}else aim(p.armR,.5,-.85+ch*1.6,-.15,k);
 const wv=is('wave');if(wv>.02)aim(p.armL,-.8+.34*sin(T*13),.72,-.28,k);else if(ch>.02)aim(p.armL,-.55,.9,-.1,k);else if(is('giggle')>.02)aim(p.armL,.35,-.25,-.9,k);else if(is('spin')||is('hop'))aim(p.armL,-.95,.35,-.1,k);
  else if(gun&&t.pose==='cross'){D.set(gx,gy,gz).addScaledVector(Z,-min(.42,t.half*.6));const dx=D.x+.29,dy=D.y-.07-.36,dz=D.z+.02;aim(p.armL,dx,dy,dz,k,clamp(Math.hypot(dx,dy,dz)/.3,.9,1.2))}else aim(p.armL,-.42,-.88,-.12+.05*br,k);
 if(t.gm&&!bare){const s=t.gs;s.t=T;s.fire=max(0,s.fire-dt/.15);s.spin=max(0,s.spin-dt*1.4);try{t.def.anim?.(t.gm,s,dt)}catch(e){if(!t.bad){t.bad=1;console.warn('stage anim '+lastGun,e.message)}}}
 // blink
 blinkIn-=dt;shut-=dt;if(blinkIn<0){blinkIn=rand(1.6,4.6);shut=max(shut,.11)}const ey=p.eyes;if(ey?.lids){const c=shut>0;ey.lids.visible=c;ey.open.visible=!(c&&a.name==='giggle')}}
const wrap=a=>{a=(a+PI)%TAU;return(a<0?a+TAU:a)-PI};
function size(){const r=G.renderer,W=innerWidth,H=innerHeight,pr=min(self.devicePixelRatio||1,2,Math.sqrt(3.4e6/(W*H)))*scale,w=max(2,W*pr|0),h=max(2,H*pr|0);
 if(r.domElement.width!==w||r.domElement.height!==h){r.setPixelRatio(1);r.setSize(w,h,false)}if(!rt||rt.width!==w||rt.height!==h){rt?.dispose();rt=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,samples:4,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter})}
 const c=S.cam;c.aspect=W/H;c.fov=26;
 // keep every ear in the picture: tall toys get a wider view, and the camera climbs along with a hop
 const v=cam.v,d=v/2/Math.tan(c.fov*PI/360),y=cam.y+rise*max(0,(toy?.top||0)+.56-.62-focusY*v)/.42*(part==='all'?1:.4);c.position.set(sin(T*.21)*.09+mouse.x*.07,y+.4*min(1,v/3)+mouse.y*.05,d);c.lookAt(0,y,0);c.setViewOffset(W,H,-(focusX-.5)*W,-(cam.f-.5)*H,W,H)}
/** The camera glides to the part of the toy that is being changed. Close-ups keep the whole hat, or both shoes, in the picture. */
function glide(dt){const top=toy?.top||1.7,nk=toy?.neck||1.1,W=innerWidth,H=innerHeight,tall=W/H<1,k=tall?1.35:1;let y=.62,v=view+max(0,top+.1-.62-focusY*view)/.62,f=focusY;
 if(part==='face'){const h=max(.75,top-nk+.12);y=nk-.06+h/2;v=h*1.75*k;f=tall?focusY:.45}else if(part==='chest'){y=nk*.72;v=1.75*k;f=tall?focusY:.47}else if(part==='legs'){y=.42;v=1.6*k;f=tall?focusY:.5}else if(part==='feet'){y=.16;v=1.1*k;f=tall?focusY:.46}else if(part==='body'){y=top*.5;v=(top+.5)*1.18*k;f=tall?focusY:.49}
 const q=cam.ready&&dt?1-Math.exp(-6.5*dt):1;cam.y+=(y-cam.y)*q;cam.v+=(v-cam.v)*q;cam.f+=(f-cam.f)*q;cam.ready=true}
/** Open the studio (called when the menu appears). */
export function enterStage(){if(!G.renderer)return;const r=G.renderer;if(!S){build();document.fonts?.load('80px "Lilita One"').then(()=>toy&&plate(toy.name)).catch(()=>{})}old={pr:r.getPixelRatio(),tm:r.toneMapping,sh:r.shadowMap.enabled};on=true;cam.ready=false;act.name='';waveIn=.95;mouse.at=0;next=null;if(toy)drop_(toy.root);toy=null;swap()}
/** Close it and give the renderer back as it was. */
export function leaveStage(){if(!on)return;on=false;drag.on=false;const r=G.renderer;rt?.dispose();rt=null;r.setRenderTarget(null);r.setPixelRatio(old.pr);r.setSize(innerWidth,innerHeight,false);G.engine?.resize?.()}
/** Moves everything one step without drawing. */
export function stepStage(dt){if(!on)return;T+=dt;
 if(next!==null&&(next-=dt)<=0){next=null;swap()}if(!toy)swap();
 if(drop.fall){drop.v-=15.7*dt;drop.y+=drop.v*dt;if(drop.y<=0){const v=-drop.v;drop.y=0;drop.v=0;drop.fall=false;squash.kick(-v*1.9);puff(0,14,P.set(0,.06,0),{speed:2.1,up:0,size:.13,life:.6,flat:1,colors:[0xffffff,0xfff1d6]});playFn(q=>q.thump(.5,120,.12),{bus:'ui',vol:.8})}}
 glide(dt);rise=damp(rise,hop?min(drop.y,.5):0,16,dt);squash.target=1+(drop.fall?clamp(abs(drop.v)*.025,0,.12):0);squash.update(dt);kick.update(dt);if(!drag.on){drag.yaw+=drag.v*dt;drag.v*=Math.exp(-3*dt);const y=wrap(drag.yaw);if(abs(drag.v)<4&&!stay)drag.yaw=y+(-y)*(1-Math.exp(-2.4*dt))}
 S.turn.rotation.y=PI+drag.yaw-.16*(focusX>.55&&!bare?1:0);const s=clamp(squash.x,.6,1.4);S.hold.position.y=drop.y;S.hold.scale.set(1/Math.sqrt(s),s,1/Math.sqrt(s));S.foot.material.opacity=.7*clamp(1-drop.y*.8,.15,1);S.foot.scale.setScalar(1+drop.y*.4);
 waveIn-=dt;if(waveIn<0&&!act.name){waveIn=rand(8,14);wave()}if(toy){pose(dt);toy.wob?.update(dt,{spin:drag.v,vy:drop.v})}stepFx(dt);for(const f of S.live)f(T)}
export function renderStage(dt){if(!on||!G.renderer)return;const r=G.renderer;stepStage(dt);
 // hold the frame rate: too slow for a second means fewer pixels
 if(dt>.024)slow+=dt;else slow=max(0,slow-dt*.5);if(slow>1.2&&scale>.5&&!self.__hold){scale*=.82;slow=0}size();
 const ac=r.autoClear,sa=r.shadowMap.autoUpdate,tm=r.toneMapping;r.autoClear=true;r.shadowMap.enabled=true;r.shadowMap.autoUpdate=true;r.toneMapping=THREE.NoToneMapping;r.setScissorTest(false);r.setRenderTarget(rt);r.render(S.sc,S.cam);r.setRenderTarget(null);S.post.uniforms.t.value=rt.texture;r.render(S.qs,S.qc);r.autoClear=ac;r.shadowMap.autoUpdate=sa;r.toneMapping=tm;r.shadowMap.enabled=old.sh}
