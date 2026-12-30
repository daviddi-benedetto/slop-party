// Card pictures: Beefy, Brass Knuckles, Toxic Rounds, Giant Slayer, Sky Hunter, Bubble Shield. One moulded toy object each.
import {toCreasedNormals} from '../../vendor/addons/BufferGeometryUtils.js';
const TAU=Math.PI*2;
/** Extruded shapes with smooth, rubbed edges instead of facets. */
const soft=(k,shape,depth,bevel,seg=5)=>toCreasedNormals(k.extrude(shape,depth,bevel,seg),.75);
/** Grid surface p(u,v)->[x,y,z], u wraps around. flip = v runs downwards. */
function skin(k,nu,nv,p,flip){const {THREE}=k,a=[],ix=[],uv=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){a.push(...p(i/nu%1,j/nv));uv.push(i/nu,j/nv)}
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const q=j*(nu+1)+i,r=q+nu+1;flip?ix.push(q,r,q+1,q+1,r,r+1):ix.push(q,q+1,r,q+1,r+1,r)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
 const n=g.attributes.normal;for(let j=0;j<=nv;j++){const s=j*(nu+1),e=s+nu,x=n.getX(s)+n.getX(e),y=n.getY(s)+n.getY(e),z=n.getZ(s)+n.getZ(e),l=Math.hypot(x,y,z)||1;n.setXYZ(s,x/l,y/l,z/l);n.setXYZ(e,x/l,y/l,z/l)}return g}
/** Rounded plus sign outline, arm length a, half width w. */
function plusShape(k,a,w){const s=new k.THREE.Shape();[[w,a],[w,w],[a,w],[a,-w],[w,-w],[w,-a],[-w,-a],[-w,-w],[-a,-w],[-a,w],[-w,w],[-w,a]].forEach((p,i)=>s[i?'lineTo':'moveTo'](...p));s.closePath();return s}
/** Two-layer plus: bright face on a darker backing plate. */
const plus=(k,a,x,y,z,rz)=>{const g=k.group(k.mesh(soft(k,plusShape(k,a,a*.3),a*.3,a*.12),k.plastic(0xffbe0a),0,0,a*.16),k.mesh(soft(k,plusShape(k,a*1.02,a*.32),a*.12,a*.2),k.plastic(0xd9600f),0,0,-a*.1));g.position.set(x,y,z);g.rotation.set(-.1,.2,rz);return g};
// The classic puffy heart: radius along any direction, solved from the implicit surface
const hf=(x,y,z)=>x*x+2.25*z*z+y*y-1-Math.cbrt(x*x+.1125*z*z)*y;
function heartR(x,y,z){let lo=.3,hi=1.7;for(let i=0;i<26;i++){const m=(lo+hi)/2;hf(x*m,y*m,z*m)<0?lo=m:hi=m}return lo}
function heart(k){const g=new k.THREE.SphereGeometry(1,96,64).rotateX(Math.PI/2),p=g.attributes.position,n=g.attributes.normal,e=.002;
 for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const l=Math.hypot(x,y,z),r=heartR(x/l,y/l,z/l)/l;x*=r;y*=r;z*=r;p.setXYZ(i,x,y,z);
  const a=hf(x+e,y,z)-hf(x-e,y,z),b=hf(x,y+e,z)-hf(x,y-e,z),c=hf(x,y,z+e)-hf(x,y,z-e),q=Math.hypot(a,b,c);q>1e-9&&n.setXYZ(i,a/q,b/q,c/q)}return g}
const onHeart=(x,y,z,o=0)=>{const l=Math.hypot(x,y,z),r=heartR(x/l,y/l,z/l)+o;return[x/l*r,y/l*r,z/l*r]};
/** Soap-bubble film: clear in the middle, rainbow and solid at the rim. */
function film(k){return new k.THREE.ShaderMaterial({transparent:true,depthWrite:false,
 vertexShader:'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',
 fragmentShader:`varying vec3 n,v;void main(){vec3 N=normalize(n);float f=1.-abs(dot(N,normalize(v)));vec3 r=.62+.38*cos(6.283*(vec3(0.,.33,.67)+f*1.5+N.y*.35+N.x*.2));
 vec3 c=mix(vec3(.12,.72,1.),r*r,.42);gl_FragColor=vec4(c*(.7+.7*f*f),.1+.95*pow(f,1.7));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`})}
export default {
 // +40 max health: a fat glossy heart with piping, and two pluses
 Beefy:{rarity:'common',build(k){const {C}=k,g=k.group(),pts=[];g.add(k.mesh(heart(k),k.mat(0xdb1424,{rough:.2,clear:1})));
  for(let i=0;i<90;i++){const a=i/90*TAU+Math.PI/2;pts.push(new k.THREE.Vector3(...onHeart(Math.cos(a),Math.sin(a),0,.015)))}
  g.add(k.mesh(new k.THREE.TubeGeometry(new k.THREE.CatmullRomCurve3(pts,true),180,.06,12,true),k.plastic(C.cream)));
  const gl=[];for(let i=0;i<=8;i++){const t=i/8;gl.push(onHeart(-.86+.3*t,.36+.52*t-.1*t*t,.5,.0))}
  const w=k.mat(C.white,{rough:.3,emissive:0xffd8d8,glow:.35});g.add(k.mesh(k.tube(gl,.045,30),w),k.mesh(k.ball(.045,16),w,...gl[0]),k.mesh(k.ball(.045,16),w,...gl[8]),k.mesh(k.ball(.052,16),w,...onHeart(-.86,.18,.5)));
  g.add(plus(k,.42,.74,.72,.62,-.16),plus(k,.25,-.78,-.62,.5,.2));g.rotation.set(-.04,-.06,.05);return k.bake(g)}},
 // +70% melee: chunky brass knuckles with a red leather grip and an impact star
 BrassKnuckles:{rarity:'common',build(k){const {C,THREE}=k,g=k.group(),X=[-.57,-.19,.19,.57],Y=[.16,.23,.23,.16],brass=k.mat(0xffbe36,{rough:.24,metal:.55,clear:.8}),dark=k.mat(0xc77d16,{rough:.35,metal:.5}),red=k.mat(0xc9201c,{rough:.6,clear:.3}),stud=k.mat(0xf3f6fb,{rough:.18,metal:.4,clear:.8});
  const sm=(a,b,q)=>{const h=Math.max(q-Math.abs(a-b),0)/q;return Math.min(a,b)-h*h*q/4},cap=(x,y,x1,y1,x2,y2,r)=>{const dx=x2-x1,dy=y2-y1,t=Math.min(1,Math.max(0,((x-x1)*dx+(y-y1)*dy)/(dx*dx+dy*dy)));return Math.hypot(x-x1-dx*t,y-y1-dy*t)-r};
  const sd=(x,y)=>{let d=9;X.forEach((a,i)=>d=sm(d,Math.hypot(x-a,y-Y[i])-.235,.07));d=sm(d,cap(x,y,-.44,-.42,.44,-.42,.1),.1);d=sm(d,cap(x,y,-.42,0,-.4,-.4,.09),.12);d=sm(d,cap(x,y,.42,0,.4,-.4,.09),.12);return Math.min(d,cap(x,y,-.4,-.1,.4,-.1,.2))};
  const o=[];for(let i=0;i<180;i++){const a=i/180*TAU,c=Math.cos(a),s=Math.sin(a);let r=1.3;while(sd(c*r,-.1+s*r)>0&&r>.1)r-=.004;o.push([c*r,-.1+s*r])}
  const S=new THREE.Shape(o.map(p=>new THREE.Vector2(...p))),hole=p=>S.holes.push(new THREE.Path(p.map(q=>new THREE.Vector2(...q)).reverse()));
  X.forEach((a,i)=>hole([...Array(40)].map((_,j)=>[a+Math.cos(j/40*TAU)*.185,Y[i]+Math.sin(j/40*TAU)*.185])));
  hole([...Array(48)].map((_,j)=>{const t=j/48*TAU,c=Math.cos(t),s=Math.sin(t);return[Math.sign(c)*Math.abs(c)**.55*.34,-.215+Math.sign(s)*Math.abs(s)**.7*.115]}));
  g.add(k.mesh(soft(k,S,.2,.065,6),brass));
  X.forEach((a,i)=>{const t=(i-1.5)*-.13;g.add(k.mesh(k.lathe([[.14,-.05],[.14,0],[.12,.08],[.07,.135],[0,.15]],28),stud,a-Math.sin(t)*.3,Y[i]+.3*Math.cos(t),0,0,0,t),k.mesh(k.torus(.21,.018,40),dark,a,Y[i],.158))});
  for(let i=0;i<7;i++)g.add(k.mesh(k.torus(.155,.055,28).rotateY(Math.PI/2),red,-.33+i*.11,-.44,0,0,.14,.1,[1,1,1.12]));
  for(const x of[-.43,.43])g.add(k.mesh(k.torus(.165,.03,28).rotateY(Math.PI/2),k.plastic(C.cream),x,-.44,0,0,0,0,[1,1,1.12]));
  g.rotation.set(-.12,-.22,-.3);
  const hit=k.group(k.mesh(soft(k,k.star(.46,.25,8),.07,.035),k.plastic(0xf2560f),0,0,-.05),k.mesh(soft(k,k.star(.31,.17,8),.07,.03),k.plastic(0xffcf1f),0,0,.05,0,0,.2));hit.position.set(.7,.5,-.2);hit.rotation.set(-.1,.15,.1);
  return k.bake(k.group(g,hit))}},
 // Poison: a fat brass round with green goo running down it
 ToxicRounds:{rarity:'rare',build(k){const {C}=k,g=k.group(),goo=k.mat(0x5fd010,{rough:.12,clear:1,emissive:0x3f9a08,glow:.3}),brass=k.mat(0xffbb3a,{rough:.24,metal:.5,clear:.7}),steel=k.mat(0x3b4350,{rough:.4,metal:.3,clear:.5});
  const R=y=>y<.12?.4:y<.24?.4-(y-.12)/.12*.05:.35*Math.sqrt(Math.max(0,1-((y-.24)/.68)**2))**.85;
  g.add(k.mesh(k.lathe([[0,-.92],[.38,-.92],[.42,-.9],[.435,-.86],[.435,-.8],[.42,-.76],[.35,-.74],[.33,-.7],[.35,-.66],[.395,-.62],[.4,-.58],[.4,.12],[.35,.24],[.3,.26]],56),brass),k.mesh(k.lathe([[.3,.2],[.35,.24],[.33,.5],[.2,.8],[0,.92]],40),brass));
  g.add(k.mesh(k.lathe([[.4,-.5],[.42,-.49],[.425,-.47],[.425,-.19],[.42,-.17],[.4,-.16]],56),steel));for(const y of[-.53,-.13])g.add(k.mesh(k.torus(.405,.022,56).rotateX(Math.PI/2),k.plastic(C.cream),0,y,0));
  const D=[[.25,.24,.62],[.75,.2,.3],[1.25,.25,.86],[1.85,.22,.42],[2.5,.24,.66],[3.3,.26,.36],[4.1,.25,.6],[5.1,.26,.4]];
  g.add(k.mesh(skin(k,144,56,(u,v)=>{const a=u*TAU;let d=0,w=0;for(const[t,s,l]of D){let q=Math.abs(a-t);q=Math.min(q,TAU-q);const e=Math.exp(-((q/s)**4));d+=l*e;w=Math.max(w,e)}
   const end=.2-d,s=Math.sin(v*Math.PI/2),y=.93-(.93-end)*(v<.35?v*v/.35*.6+v*.4:v),e=v>.93?Math.sqrt(Math.max(0,1-((v-.93)/.07)**2)):1,b=Math.exp(-(((v-.86)/.13)**2)),r=(R(Math.min(y,.919))+(.045+.05*b*(.35+w*.65))*e*Math.min(1,s*3));
   return[Math.sin(a)*r*(v?1:0),y+.05*(1-Math.min(1,v*4))**2,Math.cos(a)*r*(v?1:0)]},true),goo));
  const drop=(s,x,y,z)=>k.mesh(k.lathe([[0,-.5],[.2,-.46],[.36,-.33],[.42,-.12],[.36,.1],[.2,.36],[.08,.6],[0,.72]],32),goo,x,y,z,0,0,0,s);
  g.rotation.set(.12,0,-.36);const b=k.mat(0xf4ffe0,{rough:.3,emissive:0xf4ffe0,glow:.3}),out=k.group(g,drop(.24,.02,-.98,.42));
  for(const[x,y,z,r]of[[-.5,.74,.1,.15],[-.72,.42,.15,.095],[-.3,1,.05,.085]])out.add(k.mesh(k.ball(r,28),goo,x,y,z),k.mesh(k.ball(r*.24,12),b,x-r*.35,y+r*.45,z+r*.75));
  return k.bake(out)}},
 // Extra damage to the leader: a crown run through by a toy sword
 GiantSlayer:{rarity:'rare',build(k){const {C}=k,g=k.group(),gold=k.mat(0xffc02e,{rough:.22,metal:.5,clear:.8}),velvet=k.matte(0xc5283a),N=5;
  const H=a=>{const t=Math.abs(((a/TAU*N)%1)-.5)*2;return .34+.36*t**1.5},RR=y=>.56+.16*y;
  const prof=[[1,0],[1,.25],[1,.5],[1,.75],[1,.95],[.7,1],[.3,1],[0,.95],[0,.6],[0,.3],[0,0],[1,0]];
  g.add(k.mesh(skin(k,200,11,(u,v)=>{const a=u*TAU,[o,h]=prof[Math.round(v*11)],y=h*H(a),r=RR(y)-.045+.09*o;return[Math.sin(a)*r,y,Math.cos(a)*r]}),k.mat(0xffc02e,{rough:.22,metal:.5,clear:.8})));
  g.children[0].material=gold;g.add(k.mesh(k.torus(.6,.07,64).rotateX(Math.PI/2),gold,0,.02,0),k.mesh(k.torus(.635,.035,64).rotateX(Math.PI/2),gold,0,.27,0));
  for(let i=0;i<N;i++){const a=i/N*TAU,r=RR(.72);g.add(k.mesh(k.ball(.095,24),k.plastic(C.cream),Math.sin(a)*r,.76,Math.cos(a)*r));}
  for(let i=0;i<10;i++){const a=(i+.5)/10*TAU,r=.645,big=i%2===0,m=k.mat([0xe8344a,0x25c7b0][i%2],{rough:.1,clear:1});g.add(k.mesh(k.torus(big?.072:.055,.018,20),gold,Math.sin(a)*r,.15,Math.cos(a)*r,0,a),k.mesh(k.ball(big?.07:.052,20),m,Math.sin(a)*r,.15,Math.cos(a)*r,0,a,0,[1,1,.6]))}
  g.add(k.mesh(skin(k,120,20,(u,v)=>{const a=u*TAU,s=Math.sin(v*Math.PI/2),r=.56*s*(1-.05*(.5+.5*Math.cos(a*8))*s);return[Math.sin(a)*r,.1+.36*Math.cos(v*Math.PI/2)**.8*(1-.18*(.5+.5*Math.cos(a*8))*s),Math.cos(a)*r]},true),velvet));
  const s=k.group(),steel=k.mat(0xe9f1fa,{rough:.18,metal:.35,clear:.8}),bl=[[-.16,.95],[-.16,-.6],[-.11,-.8],[0,-1.02],[.11,-.8],[.16,-.6],[.16,.95]];
  s.add(k.mesh(soft(k,bl,.05,.035,4),steel),k.mesh(k.rbox(.07,1.45,.15,.03),k.mat(0x9fb3c9,{rough:.3,metal:.4}),0,.22,0));
  s.add(k.mesh(k.tube([[-.42,1.1,0],[-.36,1.0,0],[-.18,.95,0],[.18,.95,0],[.36,1.0,0],[.42,1.1,0]],.085,40),gold),k.mesh(k.ball(.11),gold,-.42,1.11,0),k.mesh(k.ball(.11),gold,.42,1.11,0),k.mesh(k.ball(.12),k.mat(0x25c7b0,{rough:.1,clear:1}),0,.96,.06,0,0,0,[1,1,.7]));
  s.add(k.mesh(k.cyl(.085,.085,.42),k.plastic(0x7a2f24),0,1.2,0));for(let i=0;i<5;i++)s.add(k.mesh(k.torus(.085,.032,24).rotateX(Math.PI/2),k.plastic(C.red),0,1.05+i*.078,0,.12));s.add(k.mesh(k.ball(.13),gold,0,1.5,0),k.mesh(k.torus(.1,.03,24).rotateX(Math.PI/2),gold,0,1.4,0));
  s.position.set(.03,.06,.02);s.rotation.set(.06,.25,-.3);g.rotation.set(.12,0,.16);return k.bake(k.group(g,s))}},
 // Extra damage in the air: a toy blaster with real feathered wings, over a cloud
 SkyHunter:{rarity:'rare',build(k){const {C,THREE}=k,b=k.group(),red=k.plastic(0xe02a18),cream=k.plastic(C.cream),gold=k.mat(0xffc02e,{rough:.25,metal:.5,clear:.7}),dark=k.plastic(0x39404d);
  const X=g=>g.rotateZ(-Math.PI/2);
  b.add(k.mesh(k.rbox(.82,.32,.3,.12,5),red,-.05,0,0),k.mesh(k.rbox(.5,.12,.2,.05,4),cream,-.12,.18,0),k.mesh(k.rbox(.4,.14,.34,.06,4),cream,-.04,-.05,0));
  b.add(k.mesh(X(k.lathe([[0,-.1],[.13,-.1],[.14,0],[.12,.03],[.12,.26],[.15,.29],[.19,.36],[.2,.42],[.18,.45],[.13,.45],[.11,.4],[.1,.2],[0,.2]],36)),gold,.36,.03,0),k.mesh(X(k.cyl(.105,.105,.02)),k.mat(C.black),.7,.03,0));
  for(const x of[.44,.52])b.add(k.mesh(k.torus(.125,.022,32).rotateY(Math.PI/2),red,x,.03,0));
  const gr=new THREE.Shape([[-.36,-.08],[-.1,-.08],[-.16,-.3],[-.22,-.52],[-.44,-.5],[-.42,-.3]].map(p=>new THREE.Vector2(...p)));b.add(k.mesh(soft(k,gr,.12,.05),dark));for(let i=0;i<3;i++)b.add(k.mesh(k.rbox(.2,.035,.25,.015),cream,-.28-i*.018,-.24-i*.08,0,0,0,-.15));
  b.add(k.mesh(k.torus(.115,.03,28),gold,.0,-.2,0),k.mesh(k.rbox(.04,.13,.06,.018),dark,-.01,-.18,0,0,0,.25),k.mesh(k.rbox(.05,.1,.05,.02),gold,.24,.2,0),k.mesh(k.rbox(.07,.1,.14,.03),dark,-.38,.2,0));
  for(const x of[-.17,.09])b.add(k.mesh(k.ball(.028,14),gold,x,-.05,.165,0,0,0,[1,1,.6]));b.add(k.mesh(X(k.cap(.045,.14)),k.mat(0x58e0ff,{glow:.6,rough:.2}),.2,.06,.15));
  // one feather: a plump leaf, root at 0, tip at +Y
  const feather=(l,w)=>{const s=new THREE.Shape();s.moveTo(0,0);s.bezierCurveTo(w*.7,l*.1,w,l*.65,w*.55,l*.9);s.quadraticCurveTo(0,l*1.08,-w*.4,l*.88);s.bezierCurveTo(-w*.8,l*.6,-w*.5,l*.1,0,0);return soft(k,s,.025,.03,2)};
  const wing=()=>{const w=k.group(),W=k.plastic(0xffffff),B=k.plastic(0xd5ecff),A=k.plastic(0xffd070);for(let i=0;i<6;i++)w.add(k.mesh(feather(.98-i*.105,.13),i%2?B:W,-.03-i*.045,.02-i*.025,-.02-i*.008,0,0,.12+i*.24));for(let i=0;i<5;i++)w.add(k.mesh(feather(.58-i*.06,.12),i%2?W:B,-.02-i*.03,.02,.05,0,0,.02+i*.26));for(let i=0;i<4;i++)w.add(k.mesh(feather(.33-i*.03,.1),A,-.01-i*.02,.01,.11,0,0,-.02+i*.3));w.add(k.mesh(k.ball(.1),gold,-.02,0,.08,0,0,0,[1,1,.7]));return w};
  const n=wing(),f=wing();n.position.set(-.1,.1,.16);n.rotation.set(.42,.1,.12);f.position.set(.02,.12,-.18);f.rotation.set(-.5,-.1,-.2);n.scale.setScalar(.82);f.scale.setScalar(.82);b.add(n,f);b.scale.setScalar(1.12);b.rotation.set(0,-.38,.3);b.position.set(0,.1,0);
  const c=k.group(),cl=k.mat(0xffffff,{rough:.75,emissive:0xcfe6ff,glow:.12});for(const[x,y,z,r]of[[-.42,0,0,.19],[-.17,.07,.05,.25],[.13,.05,0,.23],[.38,0,.04,.17],[.0,-.06,.14,.2],[-.26,-.07,.12,.17],[.24,-.07,.13,.16]])c.add(k.mesh(k.ball(r,26),cl,x,y,z,0,0,0,[1.08,.88,1]));c.position.set(.12,-.74,.1);
  return k.bake(k.group(b,c))}},
 // Blocks one hit, recharges in 9 s: a shield in a soap bubble stopping a bullet; the stand has nine charge lamps
 BubbleShield:{rarity:'epic',build(k){const {C,THREE}=k,g=k.group(),gold=k.mat(0xffc02e,{rough:.22,metal:.5,clear:.8}),R=.8,dir=new THREE.Vector3(.68,.52,.5).normalize(),v=new THREE.Vector3();
  const heater=s=>{const h=new THREE.Shape();h.moveTo(0,.5*s);h.bezierCurveTo(.15*s,.42*s,.3*s,.4*s,.42*s,.42*s);h.bezierCurveTo(.46*s,.05*s,.36*s,-.3*s,0,-.54*s);h.bezierCurveTo(-.36*s,-.3*s,-.46*s,.05*s,-.42*s,.42*s);h.bezierCurveTo(-.3*s,.4*s,-.15*s,.42*s,0,.5*s);return h};
  const sh=k.group(k.mesh(soft(k,heater(1),.1,.06),gold),k.mesh(soft(k,heater(.84),.08,.05),k.plastic(0x0aa595),0,0,.06),k.mesh(soft(k,k.star(.21,.105),.05,.03),k.plastic(C.cream),0,.03,.16));for(const[x,y]of[[-.34,.34],[.34,.34],[0,-.44]])sh.add(k.mesh(k.ball(.035,16),k.plastic(C.cream),x,y,.12));sh.position.set(-.03,.0,0);sh.rotation.set(-.05,.22,.04);g.add(sh);
  const dent=(a,o=0)=>R+o-.17*Math.exp(-((a/.3)**2))+.045*Math.exp(-(((a-.52)/.15)**2)),bg=new THREE.SphereGeometry(1,112,72),p=bg.attributes.position;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();v.multiplyScalar(dent(v.angleTo(dir)));p.setXYZ(i,v.x,v.y,v.z)}bg.computeVertexNormals();
  const F=film(k),bub=k.mesh(bg,F);bub.castShadow=bub.receiveShadow=false;g.add(bub);
  const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir),hit=k.group();hit.quaternion.copy(q);
  const wh=k.mat(C.white,{rough:.3,emissive:0xffffff,glow:.4});for(const[a,t]of[[.52,.016]]){const r=dent(a,.01);hit.add(k.mesh(k.torus(Math.sin(a)*r,t,56).rotateX(Math.PI/2),k.mat(0xbdf3ff,{opacity:.5,rough:.2}),0,Math.cos(a)*r,0))}
  hit.add(k.mesh(soft(k,k.star(.36,.23,8),.03,.025),k.plastic(0xffcf1f),0,R-.03,0,-Math.PI/2),k.mesh(k.lathe([[0,0],[.09,.01],[.15,.05],[.17,.12],[.17,.2],[.185,.21],[.185,.45],[.17,.46],[.17,.49],[.2,.5],[.2,.55],[.18,.57],[0,.57]],36),k.mat(0xff9a2e,{rough:.24,metal:.45,clear:.8}),0,R-.16,0),k.mesh(k.cyl(.188,.188,.07,36),k.plastic(C.red),0,R+.17,0));g.add(hit);
  const arc=(a0,a1,e,r)=>k.mesh(k.tube([...Array(9)].map((_,i)=>{const a=a0+(a1-a0)*i/8;return[Math.cos(a)*Math.cos(e)*R*1.0,Math.sin(a)*Math.cos(e)*R*1.0,Math.sin(e)*R*1.0]}),r,24),wh);g.add(arc(2.0,2.6,.72,.028),arc(2.78,2.86,.72,.028));
  const y=-.86;g.add(k.mesh(k.lathe([[0,-.15],[.5,-.15],[.58,-.13],[.6,-.06],[.58,0],[.5,.06],[.44,.15],[.38,.16],[.3,.12],[0,.12]],56),k.plastic(C.cream),0,y,0),k.mesh(k.torus(.43,.035,48).rotateX(Math.PI/2),gold,0,y+.15,0));
  for(let i=0;i<9;i++){const a=(i-4)*.33;g.add(k.mesh(k.ball(.05,16),i<6?k.mat(0x18c8f0,{glow:.45,rough:.3}):k.plastic(0x4a5566),Math.sin(a)*.585,y-.05,Math.cos(a)*.585))}
  return k.bake(g)}},
};
