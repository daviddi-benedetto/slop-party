// FrostLine: a ski station at sunset. Cable-car hall (north), log chalet (east), cliff with an ice cave (west), ski run from the 7 m start deck (south).
import {THREE,C,mesh,rbox,mat,plastic,matte,metal,glow,ball,cyl,cylZ,torus,cone,lathe,extrude,tube,group,bake,canvasTex} from './lean.js';
import {surface} from '../surfaces.js';
import {uvBox} from '../level.js';
import rock from '../surfaces/rock.js';import {litGlass} from './extras.js';
let rockT;const rockTex=(m,s=4.5)=>{rockT||=rock.build(THREE);for(const k of['map','normalMap','roughnessMap']){const t=m[k]=rockT[k].clone();t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1/s,1/s);t.anisotropy=8;t.needsUpdate=true}return m};
const PI=Math.PI,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
const hash=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)};
const noise=(x,y,z=0)=>{const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),f=t=>t*t*(3-2*t),a=f(x-X),b=f(y-Y),c=f(z-Z),l=k=>mix(mix(hash(X,Y,Z+k),hash(X+1,Y,Z+k),a),mix(hash(X,Y+1,Z+k),hash(X+1,Y+1,Z+k),a),b);return mix(l(0),l(1),c)};
const fbm=(x,y,z=0)=>noise(x,y,z)*.55+noise(x*2.1,y*2.1,z*2.1+9)*.3+noise(x*4.3,y*4.3,z*4.3+4)*.15;
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const slab=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
const rb=(w,h,d,r,n=1)=>rbox(w,h,d,r,n);   // one bevel step: hundreds of these are in the map
const col=h=>new THREE.Color(h);

export default {id:'FrostLine',name:'Frost Line',blurb:'Ski down, ride the walls, stay warm',bot:5,
 sky:{top:0x4f8fd6,horizon:0xffdcc0,ground:0xb9c6de,sun:{az:-32,el:38,color:0xffd2a0,intensity:3.2},fog:{color:0xe9dfe6,near:50,far:330},ambient:.95,clouds:.45,exposure:.92},
 build(L){seed=7;
 /* ---- materials ---- */
 const SNOW=surface('snow',0xe9eef7),vSnow=surface('snow',C.white).clone();vSnow.vertexColors=true;const vIce=surface('ice',C.white,{rough:.22}).clone();vIce.vertexColors=true;vIce.emissive=col(0x2f8fd0);vIce.emissiveIntensity=.16;
 const vRock=rockTex(new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));
 const STONE=surface('stone',0xb9aca6),HONEY=surface('planks',0xd08a4a),LOG=matte(0xc9813f),LOGS=[LOG,matte(0xb87235),matte(0xd6934f)],LOGEND=matte(0xe9b777),TEAL=surface('planks',0x2f8580),DARK=surface('planks',0x7d4a2b),DECK=surface('planks',0xb98556),CREAM=matte(0xffeccb),RED=plastic(0xd8402f),AMB=plastic(C.amber),IRON=metal(0x59626f),BLK=matte(0x2b2f38),
  WARM=mat(0xffc46a,{glow:1.7,emissive:0xffa43c,rough:.5}),GLS=mat(0x2c4a63,{rough:.08,metal:.35}),PUFF=matte(0xf3f6fb),ICE=mat(0xb4e6ff,{rough:.1,glow:.42,emissive:0x5cc0f5});
 const add=(g,m,x,y,z,rx=0,ry=0,rz=0,s=1)=>{const o=mesh(g,m,x,y,z,rx,ry,rz,s);L.group.add(o);return o};
 /* ---- builders ---- */
 /** Sculpted face from (x0,z0) to (x1,z1), facing (dz,-dx). Strata ledges hold snow. h may be a function of 0..1. */
 const cliff=(x0,z0,x1,z1,y0,h,o={})=>{const len=Math.hypot(x1-x0,z1-z0),dx=(x1-x0)/len,dz=(z1-z0)/len,H=typeof h==='function'?h:()=>h,hm=Math.max(H(0),H(.5),H(1)),nx=Math.max(2,Math.round(len/.45)),ny=Math.max(2,Math.round(hm/.3)),P=[],K=[],U=[],I=[],a=col(o.ice?0x7cc4ee:0xa8948f),b=col(o.ice?0xd6f2ff:0xd2bcae),d=col(o.ice?0x3f86c4:0x857a90),w=col(o.ice?0xf2fbff:0xf0f4fb),c=new THREE.Color();
  for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++){const u=i/nx,s=u*len,v=j/ny,y=y0+v*H(u),X=x0+dx*s,Z=z0+dz*s,n=fbm(X*.45+3,y*.5,Z*.45),st=y*.85+n*2.2+noise(X*.2,Z*.2)*2,f=st-Math.floor(st),edge=(i&&j&&i<nx&&j<ny)?1:0,led=o.ice?fbm(X*.9,y*.6,Z*.9):1-ss(.0,.75,f)*.8,p=edge*(.03+(o.amp??.34)*(led*.6+n*.5));
   P.push(X+dz*p,y,Z-dx*p);U.push(s,y);const g=fbm(X*1.3,y*1.6,Z*1.3);c.copy(a).lerp(b,ss(.35,.75,g)).lerp(d,ss(.55,.95,f)*.75*(o.ice?.5:1));if(!o.ice)c.lerp(w,Math.max(ss(.12,.05,f)*ss(.5,.6,noise(X*.8,y*.7,Z*.8))*.6,ss(.9,.99,v)));else c.lerp(w,ss(.62,.8,g)*.8);K.push(c.r,c.g,c.b)}
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const q=i*(ny+1)+j,r=q+ny+1;I.push(q,q+1,r,r,q+1,r+1)}
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));G.setAttribute('color',new THREE.Float32BufferAttribute(K,3));G.setIndex(I);G.computeVertexNormals();add(G,o.ice?vIce:vRock,0,0,0)};
 /** Puffy snow blanket whose top sits at y. */
 const blanket=(x,y,z,w,d,t=.45,o={})=>add(uvBox(w+(o.lip??.3),t,d+(o.lip??.3),Math.min(.2,t*.45)),SNOW,x,y-t+.045,z,0,o.ry||0,0).translateY(t/2);
 const pieces=(a0,a1,y0,h,ops)=>{const R=[];let a=a0;for(const [c,w,b=0,t=2.6] of [...ops].sort((p,q)=>p[0]-q[0])){if(c-w/2>a)R.push([a,c-w/2,y0,y0+h]);if(t<h)R.push([c-w/2,c+w/2,y0+t,y0+h]);if(b>0)R.push([c-w/2,c+w/2,y0,y0+b]);a=c+w/2}if(a<a1)R.push([a,a1,y0,y0+h]);return R};
 /** Wall along x (ax='x', at z=f) or along z. ops: [centre, width, bottom, top] openings above the floor. logs: stacked round logs. */
 const wall=(ax,f,a0,a1,y0,h,t,m,ops=[],logs)=>{for(const [p,q,b,e] of pieces(a0,a1,y0,h,ops)){const c=(p+q)/2,l=q-p,X=ax==='x'?c:f,Z=ax==='x'?f:c,W=ax==='x'?l:t,D=ax==='x'?t:l;
   if(!logs){L.box(X,b,Z,W,e-b,D,m,{r:0});continue}
   L.block(X,b,Z,W,e-b,D);const n=Math.max(1,Math.round((e-b)/.36)),r=(e-b)/n/2;for(let i=0;i<n;i++){const y=b+r*(2*i+1),g=new THREE.CylinderGeometry(r*1.12,r*1.12,l+.02,10);add(g,LOGS[(i*2+Math.round(b*3))%3],X,y,Z,ax==='x'?0:PI/2,0,ax==='x'?PI/2:0)}}};
 const frame=(ax,f,c,w,h,y,m=CREAM,t=.62)=>{const P=(a,b,W,H)=>ax==='x'?add(rb(W,H,t,.05),m,a,b,f):add(rb(t,H,W,.05),m,f,b,a);P(c-w/2+.02,y+h/2,.2,h);P(c+w/2-.02,y+h/2,.2,h);P(c,y+h+.06,w+.5,.26)};
 const rails=[],rail=(x0,z0,x1,z1,y)=>{const l=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(l/1.25)),ry=-Math.atan2(z1-z0,x1-x0);for(let i=0;i<n;i++){const t=(i+.5)/n;rails.push([mix(x0,x1,t),y,mix(z0,z1,t),ry,1])}L.block((x0+x1)/2,y,(z0+z1)/2,l,1,.12,ry)};
 /** Gable roof: timber slabs with a fat snow blanket. ridge 'x' or 'z'. ov: overhang at eaves, e0/e1 at the gable ends. */
 const gable=(x0,x1,z0,z1,y,rise,ridge,ov,e0,e1,under)=>{const xc=(x0+x1)/2,zc=(z0+z1)/2,hd=ridge==='x'?(z1-z0)/2:(x1-x0)/2,a=Math.atan2(rise,hd),W=(hd+ov)/Math.cos(a),len=(ridge==='x'?x1-x0:z1-z0)+e0+e1,mid=(e1-e0)/2;
  for(const s of[-1,1])for(const [t,off,m,g] of [[.26,.02,under,0],[.5,.36,SNOW,.12]]){const o=s*((hd+ov)/2+g/2)+s*Math.sin(a)*(off+t/2),cy=y+rise-Math.tan(a)*(hd+ov)/2+Math.cos(a)*(off+t/2)-t/2;
   ridge==='x'?L.box(xc+mid,cy,zc+o,len+g*2,t,W+g,m,{rx:s*a,r:t*.42,collide:!g||true}):L.box(xc+o,cy,zc+mid,W+g,t,len+g*2,m,{rz:-s*a,r:t*.42})}
  return a};
 const icic=[],eave=(x0,z0,x1,z1,y)=>{const l=Math.hypot(x1-x0,z1-z0);for(let s=.2;s<l;s+=.24+rnd()*.5)icic.push([mix(x0,x1,s/l),y,mix(z0,z1,s/l),rnd()*6,.35+rnd()*rnd()*1.1])};
 const drifts=[],drift=(x0,z0,x1,z1,n)=>{for(let i=0;i<n;i++){const t=(i+rnd()*.8)/n;drifts.push([mix(x0,x1,t),-.05,mix(z0,z1,t),rnd()*6,.7+rnd()*.9])}};
 const wins=[],win=(x,y,z,ry)=>wins.push([x,y,z,ry,1]);

 /* ---- ground: trodden snow, groomer tracks ---- */
 L.block(0,-1,0,60,1,54);
 {const nx=80,nz=70,g=new THREE.PlaneGeometry(47,41,nx,nz).rotateX(-PI/2),p=g.attributes.position,K=new Float32Array(p.count*3),U=g.attributes.uv,a=col(0xf1f4fa),b=col(0xc3cfe4),t=col(0xb2bfd8),c=new THREE.Color();
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),n=fbm(x*.3+8,z*.3),path=Math.max(ss(3.4,1.2,Math.abs(z+4.2+Math.sin(x*.3)))*ss(-13,-10,x),ss(3,1,Math.abs(x-7.2+Math.sin(z*.25)*1.2))*ss(-18,-14,z),ss(2.6,1,Math.abs(z-10.3))*ss(-14,-10,x)*ss(8,5,x)),r=Math.hypot(x-.5,z-3.5),tr=ss(.42,.25,Math.abs(Math.abs(Math.hypot(x-9,z+5)-12.2)-1.15))*(.5+.5*Math.sin(Math.atan2(z+5,x-9)*150))*ss(16,12,r);
   c.copy(a).lerp(b,cl(path*(.35+n*.8))).lerp(t,cl(tr)*.8);const inn=(x>-11.8&&x<5.8&&z<-9.2)||(x>12.1&&z>-8.9&&z<4.9)||(x<-17&&x>-21&&z>-6.4&&z<12)||(x<-12.2&&x>-18&&((z>-.2&&z<3.2)||(z>8.4&&z<12)));p.setY(i,inn?-.08:(n-.5)*.05-tr*.03+.02);K.set([c.r,c.g,c.b],i*3);U.setXY(i,x,z)}
  g.setAttribute('color',new THREE.BufferAttribute(K,3));g.computeVertexNormals();add(g,vSnow,0,0,0).castShadow=false}

 /* ---- west: cliff, ice cave, start deck ---- */
 const S=(x0,x1,z0,z1,y0,y1)=>L.block((x0+x1)/2,y0,(z0+z1)/2,x1-x0,y1-y0,z1-z0);
 S(-23,-21,-6.5,12,0,3);S(-17,-12,-6.5,-.2,0,3);S(-17,-12,3.2,8.4,0,3);S(-23,-12,12,20,0,3);S(-23,-12,-6.5,8,3,3.5);S(-23,-12,8,20,3,7);
 cliff(-23,-6.5,-21,-6.5,0,3.5);cliff(-21,-6.5,-17,-6.5,3,.5,{amp:.1});cliff(-17,-6.5,-12,-6.5,0,3.5);
 cliff(-12,-6.5,-12,-.2,0,3.5);cliff(-12,-.2,-12,3.2,3,.5,{amp:.1});cliff(-12,3.2,-12,8,0,3.5);cliff(-12,8,-12,8.4,0,7,{amp:.05});cliff(-12,8.4,-12,12,3,4);cliff(-12,12,-12,13,0,7,{amp:.15});cliff(-23,8,-12,8,3.5,3.5);
 // cave lining
 const ice={ice:1,amp:.34};cliff(-21,-6.5,-21,12,0,3,ice);cliff(-17,-.2,-17,-6.5,0,3,ice);cliff(-17,8.4,-17,3.2,0,3,ice);cliff(-12,-.2,-17,-.2,0,3,ice);cliff(-17,3.2,-12,3.2,0,3,ice);cliff(-12,8.4,-17,8.4,0,3,ice);cliff(-21,12,-12,12,0,3,ice);
 for(const [x,z,w,d] of [[-19,2.75,4,18.5],[-14.5,1.5,5,3.4],[-14.5,10.2,5,3.6]]){const g=uvBox(w,.1,d,0),n=g.attributes.position.count,k=new Float32Array(n*3).fill(.62);for(let i=0;i<n;i++){k[i*3]=.3;k[i*3+1]=.6;k[i*3+2]=.85}g.setAttribute('color',new THREE.BufferAttribute(k,3));add(g,vIce,x,2.99,z);const f=g.clone();add(f,vIce,x,-.005,z)}
 {const L1=[];for(let i=0;i<70;i++){const m=rnd()<.6,x=m?-20.8+rnd()*3.6:-16.8+rnd()*4.6,z=m?-6.2+rnd()*18:(rnd()<.5?rnd()*3:8.6+rnd()*3.2);L1.push([x,2.97,z,rnd()*6,.8+rnd()*1.6])}icic.push(...L1);
  for(const [x,z,s] of [[-20.6,3.8,1],[-20.5,11.5,1.3],[-17.3,-3.4,.8],[-20.7,-2.6,1.1],[-17.35,6.2,.9]])for(let i=0;i<4;i++)add(new THREE.CylinderGeometry(.02,.2*s,(1.5-i*.28)*s,6),ICE,x+Math.sin(i*2.1)*.24*s,.55*s,z+Math.cos(i*2.1)*.24*s,Math.cos(i*2.1)*.22,i,-Math.sin(i*2.1)*.22)}
 L.light(-19,1.9,1.6,0x6fd0ff,26,13);L.light(-17,2,10.2,0x6fd0ff,14,9);
 blanket(-17.5,3.5,.75,11,14.5);blanket(-17.5,7,14,11,12);
 L.stairs(-14.1,3.5,1,3,7,3.5,DARK,{ry:PI});rail(-15.7,1.4,-15.7,8,3.5);
 // start hut and gate on the deck
 {const g=group();for(const [x,z] of [[-1.7,-2.4],[1.7,-2.4],[-1.7,2.4],[1.7,2.4]])g.add(mesh(rb(.3,3,.3,.06),DARK,x,1.5,z));g.add(mesh(rb(3.9,.3,5.4,.08),RED,0,3.1,0),mesh(rb(4.2,.5,5.7,.22),PUFF,0,3.45,0),mesh(rb(.16,.7,4.6,.05),CREAM,1.75,2.6,0));for(let i=0;i<4;i++)g.add(mesh(rb(.06,.5,.5,.02),i%2?RED:AMB,1.86,2.6,-1.6+i*1.07));L.add(g,-13.9,7,16.25);for(const z of[13.85,18.65])for(const x of[-15.6,-12.2])L.block(x,7,z,.3,3,.3);L.block(-13.9,10,16.25,3.9,.5,5.4)}
 rail(-12.1,8.2,-12.1,12.8,7);rail(-23,8.15,-15.8,8.15,7);

 /* ---- south: the ski run ---- */
 L.ramp(4,0,16.4,6.8,16,7,SNOW,{ry:PI/2});cliff(-12,13,4,13,0,t=>Math.max(.02,7*(1-t)-.05),{amp:.3});L.block(-4,0,20.6,16,12,1.2);
 add(uvBox(17.9,.5,.8,.24),SNOW,-4.1,3.42,13.02,0,0,-.4124);
 cliff(-12,20,4,20,0,t=>9.5-7.5*t,{amp:.35});
 {const net=surface('fabric',0xff7a2e);for(let i=0;i<8;i++){const x=3-i*2,y=(4-x)*7/16;add(rb(2.02,.95,.05,.02),net,x,y+.62,19.55,0,0,-.4124);add(cyl(.05,.05,1.5,8),RED,x+1,y+.3,19.6)}}
 const poles=[];for(let i=0;i<5;i++){const x=1.2-i*2.8;poles.push([x,(4-x)*7/16,i%2?14.6:18.1,0,1])}
 for(const c of[0,1]){const m=c?plastic(0x2f7fea):RED,g=group(mesh(cyl(.045,.045,1.7,10),m,-.0,.85,-.45),mesh(cyl(.045,.045,1.7,10),m,0,.85,.45),mesh(rb(.05,.55,.86,.02),m,0,1.25,0),mesh(rb(.06,.14,.87,.02),CREAM,0,1.25,0));L.scatter(g,poles.filter((_,i)=>i%2===c))}

 /* ---- north: cable-car hall x -12..6, z -20..-9 ---- */
 wall('x',-9.2,-12,6,0,3.2,.4,STONE,[[-8,3.2,0,2.7],[2,3.2,0,2.7]]);wall('z',-11.8,-20,-9.4,0,3.2,.4,STONE,[[-18,2.6,0,2.6]]);wall('z',5.8,-20,-9.4,0,3.2,.4,STONE,[[-12.6,2.8,0,2.6]]);wall('x',-19.8,-11.6,5.6,0,3.2,.4,STONE);
 frame('x',-9.2,-8,3.2,2.7,0,AMB);frame('x',-9.2,2,3.2,2.7,0,AMB);frame('z',-11.8,-18,2.6,2.6,0,AMB);frame('z',5.8,-12.6,2.8,2.6,0,AMB);
 // floor with stair hole x -2.5..3, z -19.6..-17.2
 for(const [x0,x1,z0,z1] of [[-12,6,-17.2,-6.5],[-12,-2.5,-20,-17.2],[3,6,-20,-17.2],[-15,-12,-9,-6.5],[6,9.5,-9,-6.5]])L.box((x0+x1)/2,3.2,(z0+z1)/2,x1-x0,.3,z1-z0,DECK,{r:0});
 L.stairs(-4,0,-18.4,2.3,7,3.5,DARK,{ry:-PI/2});rail(-2.5,-17.15,3,-17.15,3.5);L.floor(-3,.03,-14.5,17.2,10.4,surface('tiles',0xc9b7a4),{t:.1,collide:false});
 wall('z',-11.8,-20,-9,3.5,6.1,.3,TEAL,[]);wall('z',5.8,-20,-9,3.5,6.1,.3,TEAL,[]);wall('x',-19.8,-11.7,5.7,3.5,6.1,.3,TEAL,[]);
 for(const x of[-11.75,-7.6,1.6,5.75]){L.box(x,3.5,-9.2,.5,6,.5,AMB,{r:.08});add(rb(.34,1.7,.34,.06),DARK,x+(x<-3?.55:-.55),8.7,-9.2,0,0,x<-3?-.75:.75)}
 L.box(-3,9.2,-9.2,18.4,.55,.55,DARK,{r:.08});for(let i=0;i<5;i++)add(rb(18,.34,.3,.05),DARK,-3,9.4,-19+i*2.4);
 for(const x of[-9,-5,-1,3])win(x,6.2,-19.6,0);for(const z of[-17,-13]){win(-12,6.2,z,-PI/2);win(6,6.2,z,PI/2)}
 {const s=new THREE.Shape([new THREE.Vector2(-9.1,0),new THREE.Vector2(9.1,0),new THREE.Vector2(0,4.05)]),g=()=>{const e=new THREE.ExtrudeGeometry(s,{depth:.3,bevelEnabled:false});return e};add(g(),TEAL,-3,9.7,-9.4);add(g(),TEAL,-3,9.7,-19.95);
  for(let i=-8;i<=8;i++)if(i)add(rb(.1,4*(1-Math.abs(i)/9)-.1,.08,.02),DARK,-3+i,9.75+2*(1-Math.abs(i)/9),-9.05)}
 {const a=gable(-12,6,-20,-9,9.6,4,'z',1.3,0,3.4,DARK);for(const s of[-1,1]){add(rb(11.4,.55,.26,.08),AMB,-3+s*5.1,11.42,-5.62,0,0,-s*a);eave(-3+s*10.35,-19,-3+s*10.35,-6,8.88)}}
 // clock with a snowflake, hands move
 {const z=-8.92,g=group(mesh(cylZ(1.55,1.55,.26,40),AMB,-3,11.3,z),mesh(cylZ(1.32,1.32,.32,40),CREAM,-3,11.3,z));for(let i=0;i<12;i++){const a=i/12*2*PI;g.add(mesh(rb(.1,i%3?.16:.3,.06,.02),BLK,-3+Math.sin(a)*1.1,11.3+Math.cos(a)*1.1,z+.18,0,0,-a))}
  for(let i=0;i<6;i++){const a=i/6*2*PI,x=Math.sin(a),y=Math.cos(a);g.add(mesh(rb(.09,.7,.05,.02),plastic(0x57b7ea),-3+x*.36,11.3+y*.36,z+.17,0,0,-a));for(const s of[-1,1])g.add(mesh(rb(.07,.26,.05,.02),plastic(0x57b7ea),-3+x*.5+Math.cos(a)*s*.09,11.3+y*.5-Math.sin(a)*s*.09,z+.17,0,0,-a+s*.8))}
  L.add(g);const hand=(l,w)=>{const h=group(mesh(rb(w,l,.05,.02),BLK,0,l/2-.12,0));h.position.set(-3,11.3,z+.23);return L.live(h)},m=hand(1.15,.09),h=hand(.8,.13);L.tick.push(t=>{m.rotation.z=-t*.1-1;h.rotation.z=-t*.0083-2.2})}
 rail(-11.8,-6.6,-7,-6.6,3.5);rail(-4.5,-6.6,0,-6.6,3.5);rail(2.5,-6.6,9.4,-6.6,3.5);rail(-15,-8.95,-15,-6.5,3.5);rail(6.1,-8.95,9.5,-8.95,3.5);
 for(const x of[-11.6,-5.6,-.4,5.6,-14.8,9.2])L.box(x,0,-6.75,.34,3.2,.34,DARK,{r:.06});
 L.ramp(-13.5,0,-16,3,7,3.5,SNOW,{ry:PI});cliff(-15,-9,-15,-16,0,t=>Math.max(.02,3.5*(1-t)-.04),{amp:.18});
 // machinery: green motor and flywheel below, bullwheel above, parked gondola
 {const g=group(mesh(rb(2.6,.35,2,.08),surface('concrete',0x9b9aa0),0,.17,0),mesh(cylZ(.72,.72,1.9,28).rotateY(PI/2),plastic(0x3f9b62),0,1.05,0));for(let i=-4;i<=4;i++)g.add(mesh(torus(.73,.05,28),plastic(0x2f7a4c),i*.19,1.05,0,0,PI/2,0));g.add(mesh(rb(.7,.4,.5,.08),AMB,0,1.9,0),mesh(cyl(.08,.08,1.3,12),IRON,.5,2.4,.2));L.add(g,-6.4,0,-14.4);L.block(-6.4,0,-14.4,2.7,1.8,2);
  const f=group(mesh(torus(.95,.13,36),RED,0,0,0,0,PI/2,0),mesh(cylZ(.2,.2,.4,16).rotateY(PI/2),AMB));for(let i=0;i<5;i++)f.add(mesh(rb(.1,.86,.16,.03),RED,0,Math.cos(i*1.2566)*.47,Math.sin(i*1.2566)*.47,i*1.2566));const F=bake(f);F.position.set(-4.85,1.15,-14.4);L.live(F,(t)=>{F.rotation.x=t*2.2});
  const b=group(mesh(torus(2,.16,48),RED,0,0,0,PI/2),mesh(cyl(.35,.35,.5,20),AMB));for(let i=0;i<6;i++)b.add(mesh(rb(1.9,.12,.18,.04),RED,Math.cos(i*PI/3)*1,0,-Math.sin(i*PI/3)*1,0,i*PI/3));const B=bake(b);B.position.set(-3,8.75,-14.8);L.live(B,t=>{B.rotation.y=-t*.9});L.cyl(-3,3.5,-14.8,.3,5.4,IRON);L.box(-3,3.5,-14.8,1.3,1.2,1.3,surface('concrete',0x9b9aa0),{r:.1})}
 // ticket booth
 L.box(1.4,0,-14.6,2.4,1.1,2,HONEY,{r:.08});add(rb(2.7,.14,2.3,.05),CREAM,1.4,1.17,-14.6);for(const [x,z] of[[.3,-15.5],[2.5,-15.5],[.3,-13.7],[2.5,-13.7]])add(rb(.14,1.3,.14,.03),AMB,x,1.8,z);L.box(1.4,2.4,-14.6,2.7,.25,2.3,RED,{r:.08});
 L.light(-3,2.7,-12.5,0xffb060,22,12);L.light(-3,7.2,-13,0xffb565,26,15);

 /* ---- gondolas on the moving rope ---- */
 {const g=group(mesh(rb(1.9,1.05,2.3,.36,2),RED,0,-2.75,0),mesh(rb(1.84,1.0,2.24,.3,2),GLS,0,-2.1,0),mesh(rb(1.92,.42,2.32,.2,2),CREAM,0,-1.62,0),mesh(rb(1.98,.12,2.38,.05),CREAM,0,-2.62,0));for(const x of[-.93,.93])for(const z of[-1.12,-.38,.38,1.12])g.add(mesh(rb(.08,.95,.1,.03),CREAM,x*1,-2.1,z*.98));
  g.add(mesh(tube([[0,-1.45,0],[.0,-1.1,0],[.34,-.7,0],[.34,-.25,0],[0,.02,0]],.07,20),IRON),mesh(rb(.3,.24,.7,.07),AMB,0,.02,0),mesh(rb(1.5,.1,.1,.03),IRON,0,-1.38,0),mesh(rb(.1,.4,1.6,.03),IRON,.99,-2.95,0));
  const G=bake(g),N=8,A=[[-14.8,8.9],[21.5,14],[150,62]],P=(s,x,q)=>{const z=mix(-14.8,150,s),y=z<21.5?mix(8.9,14,(z+14.8)/36.3)-Math.sin(PI*(z+14.8)/36.3)*.5:mix(14,62,(z-21.5)/128.5)-Math.sin(PI*(z-21.5)/128.5)*5;return q.set(x,y,z)};
  const M=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),v=new THREE.Vector3(),one=new THREE.Vector3(1,1,1),I=G.children.map(m=>{const i=new THREE.InstancedMesh(m.geometry,m.material,N);i.castShadow=false;i.receiveShadow=true;i.frustumCulled=false;L.dynamic.add(i);return i});
  L.tick.push(t=>{for(let k=0;k<N;k++){const up=k%2,s=((t*.013+k/N)%1),z=up?s:1-s;P(z,up?-1:-5,v);q.setFromEuler(e.set(0,0,Math.sin(t*1.1+k*2)*.05));M.compose(v,q,one);for(const i of I)i.setMatrixAt(k,M)}for(const i of I)i.instanceMatrix.needsUpdate=true});
  for(const x of[-5,-1]){const c=[];for(let i=0;i<=40;i++){P(i/40,x,v);c.push([v.x,v.y+.05,v.z])}add(tube(c,.045,80),IRON,0,0,0).castShadow=false}
  for(const [z,y,b] of [[21.9,14,3],[78,31,12]]){L.group.add(mesh(cyl(.35,.65,y-b,16),IRON,-3,(y+b)/2,z),mesh(rb(6,.5,.6,.12),AMB,-3,y-.55,z));for(const x of[-5,-1])for(const d of[-.6,0,.6])add(cylZ(.24,.24,.16,16).rotateY(PI/2),BLK,x,y-.2,z+d)}
  const pk=G.clone();L.add(pk,-8.4,6.72,-13.4);L.block(-8.4,3.5,-13.4,2,2,2.4);add(rb(2.4,.3,2.8,.1),DARK,-8.4,3.6,-13.4)}

 /* ---- east: the chalet x 12..23, z -9..5; terrace over z -9..-2, gable over z -2..5 ---- */
 wall('z',12.1,-9,5,0,3.2,.36,LOG,[[-5.4,1.5,1,2.4],[-2,2.8,0,2.6],[2.4,1.5,1,2.4]],1);wall('x',-8.9,12,23,0,3.2,.36,LOG,[[16.4,2.8,0,2.6],[20.6,1.5,1,2.4]],1);wall('x',4.9,12,23,0,3.2,.36,LOG,[[18.6,2.8,0,2.6],[14.6,1.5,1,2.4]],1);
 wall('z',12.1,-9,5,3.5,3.4,.36,LOG,[[-6.4,1.5,1,2.4],[-3.2,2.6,0,2.6],[1.6,3,.9,2.6]],1);wall('x',-8.9,12,23,3.5,3.4,.36,LOG,[[14,1.5,1,2.4],[20,1.5,1,2.4]],1);wall('x',4.9,12,23,3.5,3.4,.36,LOG,[[15,1.5,1,2.4],[19.5,1.5,1,2.4]],1);
 for(const y of[0,3.5]){wall('z',22.85,-9,5,y,y?3.4:3.2,.36,LOG,[[-6,1.5,1,2.4],[y?1:2.6,1.5,1,2.4]],1);win(22.95,y+1.7,-6,PI/2);win(22.95,y+1.7,y?1:2.6,PI/2)}   // the back wall was missing: white fog behind the hearth
 frame('z',12.1,-2,2.8,2.6,0,RED);frame('x',-8.9,16.4,2.8,2.6,0,RED);frame('x',4.9,18.6,2.8,2.6,0,RED);frame('z',12.1,-3.2,2.6,2.6,3.5,RED);
 for(const [z,y] of [[-5.4,1.7],[2.4,1.7],[-6.4,5.2],[.85,5.25],[2.35,5.25]])win(12.02,y,z,-PI/2);for(const [x,y] of [[20.6,1.7],[14,5.2],[20,5.2]])win(x,y,-9,PI);for(const [x,y] of [[14.6,1.7],[15,5.2],[19.5,5.2]])win(x,y,5,0);
 for(const [x,z] of [[12.1,-8.9],[12.1,4.9],[22.9,4.9],[22.9,-8.9]])for(let i=0;i<20;i++){const y=.17+i*.35;if(y<6.9)add(cyl(.2,.2,.75,12),i%2?LOG:LOGEND,x,y,z,i%2?PI/2:0,0,i%2?0:PI/2)}
 L.box(17.5,3.2,-2,11,.3,14,DECK,{r:0});L.box(10.75,3.2,-2,2.5,.3,14,DECK,{r:0});L.block(23.3,0,-2,.6,7,14);L.floor(17.5,.03,-2,10.8,13.6,surface('planks',0xb07a48),{t:.1,collide:false});
 // terrace slab with stair hole x 16..21.5, z -8.7..-6.5
 for(const [x0,x1,z0,z1] of [[12,23,-6.5,-2],[12,16,-9,-6.5],[21.5,23,-9,-6.5],[12,23,-2,5]])L.box((x0+x1)/2,6.75,(z0+z1)/2,x1-x0,.25,z1-z0,DECK,{r:0});
 L.stairs(14.5,3.5,-7.6,2.1,7,3.5,DARK,{ry:-PI/2});rail(16,-6.45,21.4,-6.45,7);rail(12.1,-9,12.1,-5.6,7);rail(12.1,-8.95,23,-8.95,7);
 {const s=new THREE.Shape([new THREE.Vector2(-3.5,0),new THREE.Vector2(3.5,0),new THREE.Vector2(0,2.9)]);for(const x of[12,22.7]){const g=new THREE.ExtrudeGeometry(s,{depth:.3,bevelEnabled:false});add(g,HONEY,x,7,1.5,0,PI/2,0)}L.block(17.5,7,1.5,11,1,6.6);L.block(12.15,7,1.5,.3,2.2,3.4);
  win(11.98,8.15,1.5,-PI/2);const a=gable(12,23,-2,5,7,2.9,'x',.75,1.5,0,DARK);for(const t of[-1,1]){add(rb(.24,.5,5.5,.08),RED,10.5,8.2,1.5+t*2.15,t*a,0,0);eave(11,1.5+t*4.3,23,1.5+t*4.3,6.35)}
  L.box(20,7.5,-1.1,1.3,4.6,1.3,STONE,{r:.1});add(rb(1.6,.3,1.6,.1),STONE,20,12.2,-1.1);add(rb(1.7,.32,1.7,.15),PUFF,20,12.4,-1.1)}
 rail(9.6,-6.4,9.6,-1.2,3.5);rail(9.6,1,9.6,4.9,3.5);for(const z of[-6,-1.4,1.2,4.7])L.box(9.8,0,z,.3,3.2,.3,DARK,{r:.06});L.stairs(10.75,0,12,2.5,7,3.5,DARK);
 eave(9.45,-6,9.45,4.8,3.22);eave(-11.5,-6.45,9,-6.45,3.22);
 // hearth, bar, tables, beds
 L.box(22,0,-2,1.4,3.2,2.8,STONE,{r:.12});add(rb(.3,1.2,1.5,.1),BLK,21.35,.75,-2);for(let i=0;i<5;i++)add(cone(.17,.5+hash(i,1,2)*.4,8),glow(i%2?0xff8a2a:0xffc23c,2.6),21.25,.55,-2.5+i*.25);add(rb(.6,.18,3.1,.06),DARK,21.5,1.75,-2);
 L.box(14.2,0,3.2,2.8,1.1,.9,HONEY,{r:.08});add(rb(3.1,.12,1.15,.05),CREAM,14.2,1.15,3.2);L.box(18.6,0,-5.6,2.6,.8,1.1,DARK,{r:.08});for(let i=0;i<4;i++)add(lathe([[0,0],[.09,0],[.1,.2],[.08,.22],[0,.22]],14),i%2?AMB:RED,17.8+i*.5,.81,-5.6+Math.sin(i*3)*.25);
 for(const z of[-.6,2.6]){L.box(21.6,3.5,z,2.2,.55,1.5,HONEY,{r:.08});add(rb(2.1,.35,1.4,.14),surface('fabric',0xd8402f),21.6,4.1,z);add(rb(.5,.28,1.0,.12),CREAM,22.3,4.32,z)}
 add(new THREE.CylinderGeometry(1.9,1.9,.04,32),surface('carpet',0x8a4034),17.6,.05,-2,0,0,0);
 L.light(18,2.4,-1,0xffa858,17,12);L.light(16.5,5.9,-1,0xffa75a,20,11);
 // terrace: parasol table and loungers
 {const g=group(mesh(cyl(.06,.06,2.6,10),CREAM,0,1.3,0),mesh(cyl(.75,.75,.1,24),HONEY,0,.8,0));for(let i=0;i<8;i++){const c=new THREE.ConeGeometry(1.7,.7,4,1,true,i*PI/4,PI/4);g.add(mesh(c,i%2?CREAM:RED,0,2.55,0))}g.add(mesh(cone(1.25,.4,16),PUFF,0,2.9,0));L.add(g,14.2,7,-3.6);L.block(14.2,7,-3.6,1.3,.85,1.3)}

 /* ---- the snow groomer: hero cover in the square ---- */
 {const g=group();for(const s of[-1,1]){const h=new THREE.Shape();h.absarc(-1.75,.55,.5,PI/2,PI*1.5);h.absarc(1.75,.55,.5,-PI/2,PI/2);h.closePath();g.add(mesh(extrude(h,.75,.05).rotateY(PI/2),BLK,s*1.2,0,0));for(let i=0;i<14;i++)for(const y of[.03,1.07])g.add(mesh(slab(.86,.12,.1),IRON,s*1.2,y,-1.75+i*.27));for(let i=0;i<5;i++)g.add(mesh(cylZ(.34,.34,.12,20).rotateY(PI/2),AMB,s*1.6,.55,-1.7+i*.85),mesh(cylZ(.12,.12,.2,12).rotateY(PI/2),IRON,s*1.62,.55,-1.7+i*.85));g.add(mesh(rb(.95,.12,4.6,.05),RED,s*1.2,1.2,0))}
  g.add(mesh(rb(1.7,.8,4.3,.15),RED,0,.95,0),mesh(rb(2.5,.7,1.5,.2),RED,0,1.6,1.25),mesh(rb(2.1,1.5,1.9,.35,3),GLS,0,2.05,-.55),mesh(rb(2.2,.32,2.1,.14),CREAM,0,2.9,-.5),mesh(rb(2.22,.6,2,.16),RED,0,1.5,-.55),mesh(rb(2.0,.3,1.8,.14),PUFF,0,3.12,-.45));
  for(const [x,z] of[[-1,-1.4],[1,-1.4],[-1,.35],[1,.35]])g.add(mesh(rb(.14,1.3,.14,.04),RED,x,2.25,z));for(let i=0;i<4;i++)g.add(mesh(cylZ(.15,.12,.16,16),AMB,-.75+i*.5,3.12,-1.5),mesh(cylZ(.115,.115,.04,16),WARM,-.75+i*.5,3.12,-1.6));
  for(let i=0;i<5;i++)g.add(mesh(rb(1.5,.06,.08,.02),BLK,0,1.98,.75+i*.22));g.add(mesh(cyl(.1,.1,1.1,12),IRON,.95,2.3,1.6),mesh(cyl(.14,.12,.2,12),BLK,.95,2.9,1.6));
  const bl=[];for(let i=0;i<=8;i++){const a=-.9+i*.24;bl.push([Math.cos(a)*.75-.5,Math.sin(a)*.8+.65])}for(let i=8;i>=0;i--){const a=-.9+i*.24;bl.push([Math.cos(a)*.65-.5,Math.sin(a)*.7+.65])}g.add(mesh(extrude(bl,3.7,.03).rotateY(PI/2),AMB,0,.05,-2.95));for(const x of[-1.7,-.6,.6,1.7])g.add(mesh(rb(.12,1,.16,.04),IRON,x,.65,-3.02));for(const s of[-1,1])g.add(mesh(rb(.16,.18,1.1,.05),IRON,s*.6,.6,-2.5));
  g.add(mesh(cylZ(.35,.35,3,18).rotateY(PI/2),IRON,0,.4,2.7),mesh(rb(3.2,.16,.9,.06),RED,0,.85,2.7),mesh(rb(3.2,.2,.9,.1),PUFF,0,1.0,2.7));L.add(g,-1.5,0,3,{ry:.62});L.block(-1.5,0,3,3.4,2.1,5.6,.62);L.block(-1.2,2.1,2.6,2.2,1,2,.62)}

 /* ---- cover: snow forts, log stacks, crates, benches ---- */
 const fort=(x,z,w,ry)=>{L.block(x,0,z,w,1.25,.8,ry);const c=Math.cos(ry),s=-Math.sin(ry),n=Math.round(w/.8);for(let j=0;j<3;j++)for(let i=0;i<n-(j%2);i++){const o=(i-(n-1-(j%2))/2)*.8;add(rb(.8,.44,.8-j*.08,.15,2),SNOW,x+c*o,.2+j*.41,z+s*o,0,ry+(hash(i,j,x)-.5)*.1,0)}};
 fort(5.2,.6,3.2,1.2);fort(-7.6,-1.2,4,.25);fort(4.8,9.6,4,-.3);fort(17.2,16.4,4,.5);fort(-20.4,3.6,0.1,0);
 const logs=(x,z,ry,n=4,y=0)=>{const g=group();let k=0;for(let j=0;j<3;j++)for(let i=0;i<n-j;i++){const X=(i-(n-1-j)/2)*.52,Y=.27+j*.45,l=2.4+hash(i,j,x)*.2;g.add(mesh(cylZ(.26,.26,l,14),DARK,X,Y,0),mesh(cylZ(.21,.21,l+.03,14),LOGEND,X,Y,0))}g.add(mesh(rb(n*.4,.24,2.2,.11),PUFF,0,1.42,0));L.add(g,x,y,z,{ry});L.block(x,y,z,n*.5,1.4,2.5,ry)};
 logs(10.5,-13.8,.4);logs(-21.6,-13.4,0,4);logs(14.6,9.4,1.3);logs(-18.8,11,0,0);
 const crate=(x,y,z,s,ry,m=HONEY)=>{L.box(x,y,z,s,s,s,m,{ry,r:.05});const g=group();for(const a of[-1,1])for(const b of[-1,1]){g.add(mesh(rb(.12,s+.04,.12,.03),DARK,a*s*.47,s/2,b*s*.47),mesh(rb(s+.04,.12,.12,.03),DARK,0,s/2+a*s*.46,b*s*.47),mesh(rb(.12,.12,s+.04,.03),DARK,a*s*.47,s/2+b*s*.46,0))}g.add(mesh(rb(s*1.02,.2,s*1.02,.09),PUFF,0,s+.03,0));L.add(g,x,y,z,{ry})};
 crate(20.6,0,-16.5,1.5,.2);crate(19.2,0,-17.4,1.1,.6,TEAL);crate(-21.2,0,-9.6,1.4,.3);crate(-19.3,3.5,-4.2,1.3,.4);crate(-20.2,3.5,4.6,1.5,.1,TEAL);crate(-20.8,7,11.6,1.4,.5);crate(20.9,0,8.4,1.4,.2,TEAL);crate(-10,3.5,-16.5,1.3,.1);crate(3.4,3.5,-11.6,1.2,.4);crate(18.4,7,-4.4,1.1,.3);
 // ski racks, snowmen, brazier
 {const g=group();for(const x of[-1,1])g.add(mesh(rb(.12,1.2,.6,.04),DARK,x,.6,0));g.add(mesh(rb(2.2,.12,.12,.04),DARK,0,1.1,0));[0xef4b3f,0x2f7fea,0xffb52e,0x1fb5a3].forEach((c,i)=>{for(const d of[-.07,.07])g.add(mesh(rb(.11,1.9,.04,.02),plastic(c),-.75+i*.5+d,.96,.1,-.14),mesh(rb(.11,.24,.04,.02),plastic(c),-.75+i*.5+d,1.98,.02,.35))});L.scatter(g,[[-4.5,0,-8.75,0],[-12.9+.2,3.5,-3,PI/2],[13.2,0,5.6,0],[8.5,3.5,-7.9,0,.9]].filter(p=>p[1]<1));L.block(-4.5,0,-8.75,2.2,1.2,.6)}
 {const g=group(mesh(ball(.62,20),PUFF,0,.5,0),mesh(ball(.44,20),PUFF,0,1.3,0),mesh(ball(.32,20),PUFF,0,1.88,0),mesh(cone(.07,.42,10),plastic(C.orange),0,1.88,.46,PI/2),mesh(torus(.33,.09,20),surface('fabric',0xd8402f),0,1.62,0,PI/2),mesh(rb(.16,.5,.08,.03),surface('fabric',0xd8402f),.2,1.4,.42,.1,0,.1),mesh(cyl(.24,.26,.36,18),BLK,0,2.28,0),mesh(cyl(.4,.4,.05,20),BLK,0,2.12,0));for(const [x,y,z] of [[-.11,1.97,.28],[.11,1.97,.28],[0,1.4,.42],[0,1.2,.43]])g.add(mesh(ball(.04,8),BLK,x,y,z));for(const s of[-1,1])g.add(mesh(tube([[s*.35,1.4,0],[s*.7,1.6,.1],[s*.9,1.85,.1]],.035,8),DARK));
  const at=[[7.9,0,-5.2,-.9],[-10.6,0,5.6,1.2],[20.8,0,18.2,-2.4],[-21.6,7,18.6,2.2]];L.scatter(g,at);for(const p of at)L.block(p[0],p[1],p[2],.9,1.9,.9)}
 {L.cyl(7.6,0,5.2,.5,.6,IRON,{r2:.65});const fl=group();for(let i=0;i<6;i++)fl.add(mesh(cone(.16,.8,8),glow(i%2?0xff7a1e:0xffc23c,2.8),Math.sin(i)*.24,.95,Math.cos(i)*.24));const F=bake(fl);F.position.set(7.6,0,5.2);const li=L.light(7.6,1.6,5.2,0xff9a48,16,8);L.live(F,t=>{F.scale.y=1+.18*Math.sin(t*9)+.1*Math.sin(t*23);F.rotation.y=t*1.5;li.intensity=15+3*Math.sin(t*11)+2*Math.sin(t*27)})}
 // lamps with warm globes
 {const g=group(mesh(cyl(.07,.12,3,12),IRON,0,1.5,0),mesh(cyl(.2,.24,.25,14),IRON,0,.12,0),mesh(ball(.24,16),WARM,0,3.15,0),mesh(cone(.36,.26,16),IRON,0,3.42,0),mesh(ball(.28,12),PUFF,0,3.52,0,0,0,0,[1,.45,1]));const at=[[-10.8,0,-5.6],[8.6,0,-3],[6.4,0,12.6],[13.4,0,-18.6],[21.6,0,12.4]];L.scatter(g,at);for(const p of at)L.block(p[0],0,p[2],.25,3,.25)}

 /* ---- the edge: stone wall NE, timber avalanche walls SE, cliffs elsewhere ---- */
 const PL=(x,z,l,ax,h,m)=>{const X=ax==='x';L.box(x,0,z,X?l:.7,h,X?.7:l,m,{r:.06});for(let i=0;i<=Math.round(l/3);i++){const o=-l/2+i*l/Math.round(l/3);add(rb(.42,h+.3,.42,.07),DARK,X?x+o:x+.32*Math.sign(x),h/2,X?z+.32*Math.sign(z):z+o)}add(uvBox(X?l+.4:1.2,.5,X?1.2:l+.4,.22),SNOW,x,h+.12,z)};
 PL(14.5,-20.35,17,'x',5,STONE);PL(8.2,20.35,8.4,'x',5,HONEY);PL(19,20.35,8,'x',5,HONEY);PL(23.35,12.5,15,'z',5,HONEY);cliff(12.4,20.5,15,20.5,0,5.6,{amp:.4});
 cliff(-23,-20,-23,-6.5,0,6,{amp:.4});cliff(23,-9,23,-20,0,6,{amp:.4});cliff(-12,-20,-23,-20,0,6,{amp:.4});
 cliff(-23,8,-23,20,7,2.6,{amp:.3});cliff(-23,-6.5,-23,8,3.5,3.4,{amp:.3});cliff(-23,20,-12,20,7,2.6,{amp:.3});
 for(const [x,z,w,d] of [[-24,0,2,46],[24,0,2,46],[0,-21,50,2],[0,21,50,2]])L.block(x,0,z,w,26,d);L.block(0,26,0,50,1,44);

 /* ---- terrain beyond: snow slopes, forest, peaks ---- */
 const land=(x,z)=>{const dx=Math.max(Math.abs(x)-23,0),dz=Math.max(Math.abs(z)-20,0),d=Math.hypot(dx,dz),a=Math.atan2(z,x),base=z>19&&x<4&&x>-12?mix(9.2,2.2,cl((x+12)/16)):x<-12&&z>7?9.3:x<-20&&z>-7?6.7:5.4;
  const hill=mix(base,8+fbm(x*.035+5,z*.035)*15,ss(0,16,d)),r=1-Math.abs(noise(x*.017+3,z*.017+1)*2-1),pk=ss(48,135,d)*(24+78*Math.pow(r,1.5)*(.7+.5*noise(a*2.2+9,2))+fbm(x*.07,z*.07)*16+(1-Math.abs(noise(x*.05,z*.05+7)*2-1))*17*r)*(1-ss(190,240,d)*.35);return hill+pk+ss(1,9,d)*fbm(x*.16,z*.16)*2.4};
 {const na=160,nr=46,P=[],K=[],U=[],I=[],R=i=>{const t=i/nr;return .4*i+t*t*t*215},s0=col(0xf6f7fb),s1=col(0xdbe3f3),r0=col(0xa08f98),r1=col(0x7d7488),warm=col(0xffd2a6),cool=col(0xb3bfe6),c=new THREE.Color(),sx=Math.sin(-.56)*.79,sz=Math.cos(-.56)*.79;
  for(let i=0;i<=nr;i++)for(let j=0;j<=na;j++){const a=j/na*2*PI,ca=Math.cos(a),sa=Math.sin(a),k=Math.min(23.05/Math.max(Math.abs(ca),1e-6),20.05/Math.max(Math.abs(sa),1e-6)),q=k+R(i),x=ca*q,z=sa*q,y=land(x,z),e=.9+q*.012,sl=Math.hypot(land(x+e,z)-y,land(x,z+e)-y)/e,gx=(land(x+e,z)-y)/e,gz=(land(x,z+e)-y)/e,lit=(-gx*sx-gz*sz+.62)/Math.hypot(gx,gz,1),far=ss(26,70,q-22),n=fbm(x*.09,z*.09);
   P.push(x,y-(i?0:.6),z);U.push(x,z);c.copy(s0).lerp(s1,n*.8).lerp(n>.5?r0:r1,ss(1.25,1.75,sl+(n-.5)*1.1)*ss(14,40,q-22)*.85).lerp(lit>.55?warm:cool,far*(lit>.55?ss(.55,.95,lit)*.75:ss(.55,.1,lit)*.6));K.push(c.r,c.g,c.b)}
  for(let i=0;i<nr;i++)for(let j=0;j<na;j++){const p=i*(na+1)+j,q=p+na+1;I.push(p,p+1,q,q,p+1,q+1)}
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));G.setAttribute('color',new THREE.Float32BufferAttribute(K,3));G.setIndex(I);G.computeVertexNormals();add(G,vSnow,0,0,0).castShadow=false}
 /* ---- pines: fat tiers with a snow coat ---- */
 const wavy=(g,k,ph)=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=Math.hypot(x,z);if(r<.25||y>.75)continue;const a=Math.atan2(z,x),w=Math.sin(a*5+ph)*.6+Math.sin(a*3-ph*2)*.4;p.setXYZ(i,x*(1+w*k),y-w*k*1.3,z*(1+w*k))}g.computeVertexNormals();return g};   // drooping, uneven branches
 const pine=(n,tiers)=>{const g=group(mesh(cyl(.16,.28,1.2,n>10?8:5),DARK,0,.6,0)),gr=[0x1f5a45,0x28684c,0x347a55];for(let i=0;i<tiers;i++){const t=i/tiers,r=1.6*(1-t*.74),y=.85+i*(3.7/tiers),h=1.95*(1-t*.25);
   g.add(mesh(wavy(lathe([[0,.2],[r*.96,-.06],[r,.08],[r*.5,h*.6],[0,h]],n),.09,i*2),matte(gr[i%3]),0,y,0),mesh(wavy(lathe([[r*.8,.38],[r*.86,.5],[r*.54,h*.67],[0,h+.12]],n),.09,i*2),PUFF,0,y,0))}return g};
 {const near=[],far=[];for(let i=0;i<520&&near.length+far.length<205;i++){const a=rnd()*2*PI,d=2.5+rnd()*rnd()*75,k=Math.min(23/Math.abs(Math.cos(a)),20/Math.abs(Math.sin(a)))+d,x=Math.cos(a)*k,z=Math.sin(a)*k;if(Math.abs(x+3)<7&&z>0)continue;if(fbm(x*.05+20,z*.05)<.4)continue;(d<11?near:far).push([x,land(x,z)-.25,z,rnd()*6,(1.05+rnd()*.95)*(d<16?1:1.25)])}
  const inside=[[-10.9,0,-3.4,1,.75],[9,0,-18.4,2,1.15],[21.4,0,-11,1,1],[7.6,0,17.8,3,1.1],[-21.6,0,-18.6,0,1.05],[-21.8,3.5,-1.2,2,.9]];L.scatter(pine(12,4),[...near,...inside]);L.scatter(pine(9,3),far);for(const p of inside)L.block(p[0],p[1],p[2],.9,4,.9)}
 // far village huts with lit windows on the slopes
 {const g=group(mesh(rb(4,2.6,3.4,.1),matte(0xb06c3a),0,1.3,0),mesh(rb(3.1,.35,4.4,.15),PUFF,-1.2,3.4,0,0,0,.7),mesh(rb(3.1,.35,4.4,.15),PUFF,1.2,3.4,0,0,0,-.7),mesh(rb(2.2,1.9,3.3,.1),matte(0xb06c3a),0,2.5,0,0,0,PI/4),mesh(rb(.6,1.6,.6,.08),matte(0x9a8f93),1.1,4,-.8));for(const x of[-1,1])g.add(mesh(rb(.8,.9,.12,.03),WARM,x,1.4,1.7));g.add(mesh(rb(.7,.7,.12,.03),WARM,0,3,1.66));
  L.scatter(g,[[36,30],[46,18],[-38,24],[-44,-14],[30,-40],[8,-46],[-22,-44],[50,-10],[24,48],[-30,46]].map(([x,z],i)=>[x,land(x,z)-.5,z,Math.atan2(-x,-z),1.15+(i%3)*.2]))}
 /* ---- instanced trimmings ---- */
 {const g=group(mesh(rb(1.25,.13,.16,.05),DECK,0,.98,0),mesh(slab(1.25,.09,.09),DECK,0,.18,0),mesh(rb(.14,1.05,.14,.04),DARK,-.6,.5,0),mesh(rb(1.22,.09,.2,.04),PUFF,0,1.07,0));for(let i=0;i<4;i++)g.add(mesh(extrude([[-.1,0],[.1,0],[.06,.26],[.12,.42],[.06,.56],[.1,.76],[-.1,.76],[-.06,.56],[-.12,.42],[-.06,.26]],.03,0),DECK,-.36+i*.28,.2,0));L.scatter(g,rails)}
 {const LIT=litGlass(1.05),g=group(mesh(new THREE.PlaneGeometry(1.5,1.4),LIT,0,0,.004),mesh(new THREE.PlaneGeometry(1.5,1.4),LIT,0,0,-.104,0,PI),mesh(rb(1.5,1.4,.1,.02),WARM,0,0,-.05),mesh(rb(1.7,.16,.3,.05),CREAM,0,.75,0),mesh(rb(1.8,.16,.42,.05),CREAM,0,-.75,.04),mesh(rb(1.7,.16,.38,.07),PUFF,0,-.63,.12),mesh(rb(.1,1.4,.3,.03),CREAM,0,0,-.04),mesh(rb(1.5,.1,.3,.03),CREAM,0,.1,-.04));for(const s of[-1,1]){g.add(mesh(rb(.16,1.5,.3,.05),CREAM,s*.78,0,0),mesh(rb(.62,1.5,.09,.04),RED,s*1.17,0,.16));for(let i=0;i<3;i++)g.add(mesh(slab(.46,.12,.06),CREAM,s*1.17,-.42+i*.42,.2))}
  L.scatter(g,wins)}
 L.scatter(mesh(lathe([[0,0],[.075,0],[.05,-.28],[.02,-.6],[0,-.72]].reverse(),6),ICE),icic);
 drift(-11.6,-6.45,-11.6,-.6,6);drift(-11.6,3.8,-11.6,7.8,4);drift(-11,12.6,3,12.6,13);drift(6.4,-19.6,22.6,-19.6,13);drift(22.6,-19,22.6,-9.4,8);drift(4.6,19.6,22.6,19.6,14);drift(22.6,6,22.6,19,10);drift(-22.6,-19,-22.6,-7,9);drift(-21.6,-19.6,-12.6,-19.6,7);drift(11.6,3.2,11.6,4.8,2);drift(12.4,5.4,16.4,5.4,4);drift(6.4,-19,6.4,-14.6,4);drift(-16.6,-6.9,-12.4,-6.9,4);
 L.scatter(mesh(ball(.6,8),SNOW,0,0,0,0,0,0,[1.35,.55,.9]),drifts);
 /* ---- life: banners, chimney smoke, falling snow ---- */
 {const g=new THREE.PlaneGeometry(.8,2.6,3,10).translate(.45,2.35,0),p=g.attributes.position,b=p.array.slice(),at=[[-11.4,0,8,0xd8402f],[4.2,0,12.4,0x2f7fea],[8.6,0,-9.8,0xffb52e],[-12.4,7,12.6,0xd8402f],[-12.4,7,19.4,0x1fb5a3],[21.8,7,-3,0x2f7fea],[13,0,13.4,0x1fb5a3]],I=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({roughness:.8,side:THREE.DoubleSide,map:canvasTex(128,416,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);c.fillStyle='#8d8d8d';c.fillRect(0,20,w,14);c.fillRect(0,h-52,w,30);c.strokeStyle='#8d8d8d';c.lineWidth=9;c.lineCap='round';c.translate(w/2,150);for(let i=0;i<6;i++){c.rotate(PI/3);c.beginPath();c.moveTo(0,0);c.lineTo(0,-46);c.moveTo(-13,-40);c.lineTo(0,-26);c.lineTo(13,-40);c.stroke()}})}),at.length),M=new THREE.Matrix4();at.forEach((a,i)=>{I.setMatrixAt(i,M.makeRotationY(-.6+i*.2).setPosition(a[0],a[1],a[2]));I.setColorAt(i,col(a[3]))});I.castShadow=false;I.frustumCulled=false;
  L.live(I,t=>{for(let i=0;i<p.count;i++){const x=b[i*3],y=b[i*3+1];p.array[i*3+2]=Math.sin(x*4-t*5+y*1.4)*.13*x}p.needsUpdate=true;g.computeVertexNormals()});
  L.scatter(group(mesh(cyl(.045,.055,3.9,10),IRON,0,1.95,0),mesh(ball(.1,10),AMB,0,3.95,0),mesh(rb(.86,.05,.05,.02),IRON,.45,3.68,0),mesh(cyl(.24,.3,.2,14),BLK,0,.1,0)),at.map((a,i)=>[a[0],a[1],a[2],-.6+i*.2,1]))}
 {const N=14,I=new THREE.InstancedMesh(ball(1,12),mat(0xe9e6ee,{rough:1}),N),M=new THREE.Matrix4();I.castShadow=false;I.frustumCulled=false;L.live(I,t=>{for(let i=0;i<N;i++){const k=(t*.11+i/N)%1,s=(.25+k*1.1)*ss(1,.7,k)+.001;M.makeScale(s,s*.85,s).setPosition(20+k*k*4+Math.sin(i*5+t*.6)*.3*k,12.6+k*7,-1.1+Math.sin(i*3)*.35*k-k*2);I.setMatrixAt(i,M)}I.instanceMatrix.needsUpdate=true})}
 {const N=420,a=new Float32Array(N*3);for(let i=0;i<N;i++)a.set([rnd()*50-25,rnd()*18,rnd()*44-22],i*3);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(a,3));const P=new THREE.Points(g,new THREE.PointsMaterial({size:.09,map:canvasTex(32,32,(c)=>{const r=c.createRadialGradient(16,16,2,16,16,15);r.addColorStop(0,'#fff');r.addColorStop(1,'#fff0');c.fillStyle=r;c.fillRect(0,0,32,32)}),transparent:true,depthWrite:false,opacity:.9}));P.frustumCulled=false;
  L.live(P,(t,dt)=>{for(let i=0;i<N;i++){let y=a[i*3+1]-dt*(.7+(i%5)*.12);const x=a[i*3],z=a[i*3+2];if(y<0||y<9.6&&(x>-12&&x<6&&z<-9||x>12&&z>-9&&z<5||x<-12&&z>-6.5&&y<6.9))y=17+(i%9)*.2;   // roofs stop the snow
   a[i*3+1]=y;a[i*3]+=Math.sin(t*.7+i)*dt*.35}g.attributes.position.needsUpdate=true})}

 /* ---- play spots ---- */
 const face=(x,y,z,tx=0,tz=2)=>L.spawn(x,y,z,Math.atan2(-(tx-x),-(tz-z)));
 face(-19,0,-17.5,-19,-8);face(-14,0,-18.4,-19,-10);face(19.5,0,-12.5,10,-12);face(9.5,0,-11.2,16,-16);face(4,0,-4,0,8);face(-9,0,1.5,4,-4);face(9,0,15.5,4,4);face(20.5,0,14.8,8,12);face(1,0,11.2,4,0);face(-17.8,3.5,-4.8,-10,2);face(-18,7,11,-6,4);face(8.2,0,8.6,0,3);face(15.6,3.5,-3.2,5,-3.2);face(-1.5,3.5,-10.6,-2,4);face(20.8,7,-3.4,10,-1);face(16.2,0,-2,5,-2);
 L.pad(-18.4,0,-12.6,6,[0,6]);L.pad(14.4,0,-15.4,9,[0,6.5]);L.pad(-7.2,0,7.2,9,[-5.4,2.4]);L.pad(20.6,0,16.6,6.5,[-8,-4.5]);
 L.shrine(-.6,3.5,-11.8,PI);L.shrine(16.6,0,12.8,.6);L.shrine(-19,0,1.5,-PI/2);
 L.health(18.4,0,.8);L.health(-20.6,0,-16);L.health(-19,7,16.4)
}};
