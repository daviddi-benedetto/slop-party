// What comes out of zombies: goo, stuffing, confetti, googly eyes, paper hats, streamers, sweets and ticket slips; splats that stay, drips on the glass, dirt, dust and light.
// Four draw calls: PAPER (strips the shader bends), TOYS (small solid models), SPLATS (marks on floor and walls), GLASS (drips on one person's view). Fine spray comes from particles.js. Nothing is allocated in play.
// For others: gush(pos,dir,k) goo + stuffing · splat(pos,normal,size,{color,cake}) · headPop(v,pos,dir) · confetti(pos,n,speed) · streamers(pos,n,speed) · sweets(pos,n,speed) · tickets(pos,actor,n) · glass(seat,n,color)
//             shock(pos,r) wave of light on the floor · emit(kind,pos,seconds,o) a spring of dirt|window|gas|gold|zap|spin|oven · count() · model(k,arg) for view.html
import * as THREE from 'three';import {mergeGeometries,mergeVertices} from '../../vendor/addons/BufferGeometryUtils.js';
import {bus,clamp,rand,pick,TAU} from '../util.js';import {G} from '../game/state.js';import {seatOf} from '../game/seats.js';import {eyeDist,share,level,sides,EYE_GLSL,eyeUniform} from './particles.js';
const {sin,cos,min,max,sqrt,exp,hypot,round,PI,abs}=Math,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),UP=V(0,1,0),DOWN=V(0,-1,0);
const GOO=[0x63bf14,0x4fa60f,0x86d62a],GREEN=0x5cb512,STUFF=[0xfffaf0,0xfff3df,0xf4e6d0],PARTY=[0xe8382c,0x1f78f0,0xffb514,0xfff1d6,0x12a08c,0xff5fa3],CREAM=0xfff0dc,GOLD=[0xffd86a,0xfff1c4,0xffb52e],SKIN=[0x8fb573,0xa9c48c,0x7b9a86],WOOD=[0xb98a55,0x8a6238,0xd7ad77],TICKET=0xffb01f;

// ───────────── bits: one flat array, live ones in front ─────────────
const TUFT=0,EYE=1,HAT=2,SWEET=3,BLOB=4,  CONF=0,STREAM=1,SLIP=2,PATCH=3,FRINGE=4;
//            gravity drag bounce radius(of size) flutter
const TOY=[[7.5,2.1,.22,.3,0],[15.7,.12,.66,.42,0],[3,1.5,.12,.02,0],[15.7,.2,.42,.26,0],[16,.35,0,.2,0]],SHEET=[[5,2.6,0,.05,9],[4.2,2.3,0,.07,4],[6,1.2,0,.02,6],[9,1.7,.1,.05,5],[3.6,3,0,.05,8]];
const S=27,AGE=13,LIFE=14,SIZE=15,SHAPE=16,REST=17,SEED=18,YAW=19,GY=20,WALL=21,EA=22,EB=23,RGB=24,col=new THREE.Color(),va=V(),vb=V(),vc=V();
class Bits{
 constructor(geo,mat,cap,cfg){Object.assign(this,{cap,cfg,n:0,d:new Float32Array(cap*S),to:Array(cap).fill(null)});const g=new THREE.InstancedBufferGeometry();g.index=geo.index;for(const k in geo.attributes)g.setAttribute(k,geo.attributes[k]);
  this.at=['iP','iQ','iC','iE'].map((n,i)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(cap*(i<3?4:2)),i<3?4:2).setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,a);return a});
  g.instanceCount=0;const m=this.mesh=new THREE.Mesh(g,mat);m.frustumCulled=false;m.receiveShadow=true;m.visible=false}
 /** One more bit. Small stuff leaves the last fifth of the pool to eyes, hats and tickets; when all is full a random one gives way. */
 add(shape,x,y,z,vx,vy,vz,color,size,life,keep=false){if(!keep&&this.n>=this.cap*.8)return-1;const i=this.n<this.cap?this.n++:Math.random()*this.cap|0,d=this.d,k=i*S;d[k]=x;d[k+1]=y;d[k+2]=z;d[k+3]=vx;d[k+4]=vy;d[k+5]=vz;
  let a=rand(-1,1),b=rand(-1,1),c=rand(-1,1),e=rand(-1,1),l=1/(hypot(a,b,c,e)||1);if(shape===HAT&&this.cfg===TOY){a=c=0;l=1/(hypot(b,e)||1)}d[k+6]=a*l;d[k+7]=b*l;d[k+8]=c*l;d[k+9]=e*l;const w=min(18,5+hypot(vx,vy,vz)*1.7);for(let j=10;j<13;j++)d[k+j]=rand(-w,w);
  d[k+AGE]=0;d[k+LIFE]=life;d[k+SIZE]=size;d[k+SHAPE]=shape;d[k+REST]=0;d[k+SEED]=rand(TAU);d[k+YAW]=rand(PI);d[k+GY]=1e9;d[k+WALL]=1e4;d[k+EA]=d[k+EB]=0;this.to[i]=null;
  const v=hypot(vx,vz);if(this.cfg===TOY&&v>1.2&&G.world?.ray){const h=G.world.ray(va.set(x,y,z),vb.set(vx/v,0,vz/v),min(7,v*.9));if(h)d[k+WALL]=max(0,h.dist-size*.4)}
  col.setHex(color);d[k+RGB]=col.r;d[k+RGB+1]=col.g;d[k+RGB+2]=col.b;return i}
 update(dt){const d=this.d,toy=this.cfg===TOY,[P,Q,C,E]=this.at.map0||=this.at.map(a=>a.array);
  for(let i=0;i<this.n;i++){const k=i*S,sh=d[k+SHAPE],o=this.cfg[sh],age=d[k+AGE]+=dt;let gone=age>=d[k+LIFE];const s=d[k+SIZE],r=s*o[3],a=this.to[i];
   if(!gone&&!d[k+REST]){const f=exp(-o[1]*dt);d[k+4]-=o[0]*dt;d[k+3]*=f;d[k+4]*=f;d[k+5]*=f;
    if(o[4]){const q=age*7+d[k+SEED],w=min(1,age*2)*o[4]*dt;d[k+3]+=sin(q)*w;d[k+5]+=cos(q*.83)*w}
    if(a&&age>.3){const t=a.pos,x=t.x-d[k],y=t.y+.85*(a.scale||1)-d[k+1],z=t.z-d[k+2],l=hypot(x,y,z)||1,v=min(19,3+(age-.3)*17)/l,m=min(1,dt*9);d[k+3]+=(x*v-d[k+3])*m;d[k+4]+=(y*v-d[k+4])*m;d[k+5]+=(z*v-d[k+5])*m;if(l<.75)gone=true}
    if(toy&&sh===HAT&&age>.25){const q=age*2.7+d[k+SEED],m=min(1,dt*4);d[k+4]+=(-1.25-.5*abs(sin(q))-d[k+4])*m;d[k+3]+=(sin(q)*1.25*sin(d[k+SEED])-d[k+3])*m;d[k+5]+=(sin(q)*1.25*cos(d[k+SEED])-d[k+5])*m}
    const sx=d[k+3]*dt,sz=d[k+5]*dt;d[k]+=sx;d[k+1]+=d[k+4]*dt;d[k+2]+=sz;
    if((d[k+WALL]-=hypot(sx,sz))<0){if(sh===BLOB&&toy){gone=true;smack(d,k,s)}else{d[k+3]*=-.4;d[k+5]*=-.4;d[k+WALL]=1e4}}
    if(!gone&&!a&&d[k+4]<0){if(d[k+GY]>1e8)d[k+GY]=G.world?G.world.ground?.(d[k],d[k+1]+.3,d[k+2])??-1e4:0;
     if(d[k+1]<d[k+GY]+r){const y=G.world?.ground?.(d[k],d[k+GY]+.5,d[k+2])??d[k+GY];if(y<d[k+GY]-.05)d[k+GY]=y;   // flew past a ledge: keep falling
      else{d[k+GY]=y;d[k+1]=y+r;const v=-d[k+4];if(sh===BLOB&&toy){gone=true;if(s>.05&&Math.random()<.32)splat(va.set(d[k],y,d[k+2]),UP,s*rand(2.2,3.4),MARK)}
       else if(v*o[2]>.55){d[k+4]=v*o[2]*rand(.8,1.05);d[k+3]*=.7;d[k+5]*=.7;for(let j=10;j<13;j++)d[k+j]=rand(-1,1)*v*2.4;d[k+GY]=1e9}else d[k+REST]=.001}}}
    if(!gone){const w=d[k+9],x=d[k+6],y=d[k+7],z=d[k+8];let X,Y,Z,A;
     if(toy&&sh===BLOB){const v=hypot(d[k+3],d[k+4],d[k+5])||1e-3;X=d[k+5]/v;Y=0;Z=-d[k+3]/v;A=1.0001+d[k+4]/v;d[k+EA]=min(1.1,v*.11)*(.75+.25*sin(age*22+d[k+SEED]))}   // stretched along its flight, wobbling
     else if(toy&&sh===HAT&&age>.25){const q=age*2.7+d[k+SEED],t=-.55*sin(q)*.5,m=min(1,dt*5),h=d[k+YAW]+age*.4,ct=cos(t),tx=sin(t)*cos(d[k+SEED]),tz=-sin(t)*sin(d[k+SEED]),hy=sin(h),hw=cos(h);X=tx*hw-tz*hy;Y=ct*hy;Z=tz*hw+tx*hy;A=ct*hw;const g=X*x+Y*y+Z*z+A*w<0?-1:1;X=x+(X*g-x)*m;Y=y+(Y*g-y)*m;Z=z+(Z*g-z)*m;A=w+(A*g-w)*m}
     else{const a1=d[k+10]*dt/2,b1=d[k+11]*dt/2,c1=d[k+12]*dt/2;X=x+a1*w+b1*z-c1*y;Y=y+b1*w+c1*x-a1*z;Z=z+c1*w+a1*y-b1*x;A=w-a1*x-b1*y-c1*z}
     const l=1/hypot(X,Y,Z,A);d[k+6]=X*l;d[k+7]=Y*l;d[k+8]=Z*l;d[k+9]=A*l}}
   else if(!gone&&d[k+REST]<1.2&&!(toy&&sh===TUFT)){d[k+REST]+=dt;// come to rest the right way up: eyes look at the ceiling, hats stand, paper lies flat
    const h=d[k+YAW],b=toy&&sh===EYE?-.67:0,cb=cos(b),sb=sin(b),tx=cos(h)*sb,ty=sin(h)*cb,tz=-sin(h)*sb,tw=cos(h)*cb,f=1-exp(-13*dt),g=d[k+6]*tx+d[k+7]*ty+d[k+8]*tz+d[k+9]*tw<0?-1:1;const X=d[k+6]+(tx*g-d[k+6])*f,Y=d[k+7]+(ty*g-d[k+7])*f,Z=d[k+8]+(tz*g-d[k+8])*f,A=d[k+9]+(tw*g-d[k+9])*f,l=1/hypot(X,Y,Z,A);d[k+6]=X*l;d[k+7]=Y*l;d[k+8]=Z*l;d[k+9]=A*l}
   if(gone){this.n--;if(this.n>i){d.copyWithin(k,this.n*S,this.n*S+S);this.to[i]=this.to[this.n]}this.to[this.n]=null;i--;continue}
   if(toy&&sh===EYE){const x=d[k+6],y=d[k+7],z=d[k+8],w=d[k+9],m=min(1,dt*10),q=d[k+REST]?0:.05*sin(age*31+d[k+SEED]);d[k+EA]+=(-2*(x*y+z*w)*.16+q-d[k+EA])*m;d[k+EB]+=((-1+2*(x*x+z*z))*.16+q-d[k+EB])*m}   // the pupil rolls to the bottom
   if(!toy&&sh===STREAM)d[k+EA]=min(1,age*1.5);
   const left=d[k+LIFE]-age,q=s*min(1,.4+age*12)*(left<.4?sqrt(max(0,left)/.4):1),j=i*4;P[j]=d[k];P[j+1]=d[k+1];P[j+2]=d[k+2];P[j+3]=q;for(let m=0;m<4;m++)Q[j+m]=d[k+6+m];C[j]=d[k+RGB];C[j+1]=d[k+RGB+1];C[j+2]=d[k+RGB+2];C[j+3]=sh;E[i*2]=d[k+EA];E[i*2+1]=d[k+EB]}
  this.mesh.geometry.instanceCount=this.n;this.mesh.visible=this.n>0;if(this.n)for(const a of this.at)sent(a,this.n)}
 clear(){this.n=0;this.to.fill(null);this.mesh.visible=false}}
const sent=(a,n)=>{a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true};
const ROT='vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}\n';

// ───────────── the solid bits, all in one geometry; the shader folds away every shape an instance is not ─────────────
function part(g,shape,c=0xffffff,keep=0){for(const n in g.attributes)if(n!=='position'&&n!=='normal')g.deleteAttribute(n);g=mergeVertices(g,1e-3);const n=g.attributes.position.count,o=new Float32Array(n*4),s=new Float32Array(n).fill(shape);col.setHex(c);for(let i=0;i<n;i++)o.set([col.r,col.g,col.b,keep],i*4);g.setAttribute('own',new THREE.BufferAttribute(o,4));g.setAttribute('aS',new THREE.BufferAttribute(s,1));return g}
function toysGeo(){const L=[],p3=(g,f)=>{const p=g.attributes.position,v=V();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);f(v);p.setXYZ(i,v.x,v.y,v.z)}return g};
 {const M=[[0,0,0,.36],[.31,.07,.1,.23],[-.29,.12,.04,.26],[.02,-.12,-.24,.21],[-.1,-.05,.26,.2],[.12,.23,-.05,.19],[-.52,-.03,-.06,.12],[.53,.16,.05,.11]],F=(x,y,z)=>{let f=-.45;for(const[a,b,c,q]of M)f+=exp(-((x-a)**2+(y-b)**2+(z-c)**2)/(q*q)*1.4);return f},g=mergeVertices(part(new THREE.IcosahedronGeometry(1,3),TUFT)),n=g.attributes.normal;let i=0; // a pulled-out wad of cotton: soft lobes melted together
  p3(g,v=>{v.normalize();let a=0,b=1;for(let k=0;k<12;k++){const m=(a+b)/2;F(v.x*m,v.y*m,v.z*m)>0?a=m:b=m}v.multiplyScalar(a);const e=.03,f=F(v.x,v.y,v.z),N=V(f-F(v.x+e,v.y,v.z),f-F(v.x,v.y+e,v.z),f-F(v.x,v.y,v.z+e)).normalize();n.setXYZ(i++,N.x,N.y,N.z)});L.push(g)}
 L.push(part(new THREE.SphereGeometry(.5,14,9).scale(1,1,.72),EYE,0xffffff,1),part(new THREE.TorusGeometry(.485,.045,4,14),EYE,0xe9dcc2,1),part(new THREE.SphereGeometry(.21,12,7,0,TAU,0,PI/2).rotateX(PI/2).scale(1,1,.42).translate(0,0,.325),EYE,0x15131a,2)); // googly eye: own.a 2 = the pupil, it rolls about
 {const n=1;for(let i=0;i<n;i++){const y0=i/n,y1=(i+1)/n,r=y=>.36*(1-y)+.012;L.push(part(new THREE.CylinderGeometry(r(y1),r(y0),1/n,14,1,true).translate(0,(y0+y1)/2,0),HAT))}                               // paper hat (the shader prints the dots) with a frill round the brim and a shaggy pompom
  L.push(part(p3(new THREE.TorusGeometry(.38,.075,4,30).rotateX(PI/2),v=>{const a=Math.atan2(v.z,v.x),w=sin(a*10);v.y+=.045*w;v.x*=1+.07*w;v.z*=1+.07*w}),HAT,0xfff1d6,1),part(p3(new THREE.IcosahedronGeometry(.15,1),v=>v.multiplyScalar(1+.28*sin(v.x*61+v.y*37)*sin(v.z*53+v.y*29))).translate(0,1.04,0),HAT,0xffd24a,1))}
 L.push(part(new THREE.SphereGeometry(.27,12,8).scale(1.15,1,1),SWEET),part(new THREE.TorusGeometry(.262,.03,4,12).rotateY(PI/2),SWEET,0xfff1d6,1));for(const s of[-1,1])L.push(part(p3(new THREE.CylinderGeometry(.24,.05,.26,10,1,true).rotateZ(-s*PI/2),v=>{const a=Math.atan2(v.z,v.y),r=hypot(v.y,v.z);if(r>.15)v.x+=s*.035*sin(a*5)}).translate(s*.4,0,0),SWEET)); // wrapped sweet, twisted at both ends
 L.push(part(p3(new THREE.SphereGeometry(.42,10,8),v=>{if(v.y<0){v.x*=1+v.y*.9;v.z*=1+v.y*.9;v.y*=1.35}}),BLOB));                                                                                             // a fat drop of goo with a tail
 return mergeGeometries(L.map(g=>g.index?g:mergeVertices(g)))}
function toysMat(){const m=new THREE.MeshStandardMaterial({color:0xffffff,side:THREE.DoubleSide});m.onBeforeCompile=s=>{s.vertexShader='attribute vec4 iP,iQ,iC,own;attribute vec2 iE;attribute float aS;varying vec4 vO;varying vec3 vI,vL;varying float vS;\n'+ROT+s.vertexShader
  .replace('#include <beginnormal_vertex>',`vec3 objectNormal=qr(iQ,normal);`)
  .replace('#include <begin_vertex>',`vec3 lp=position;vO=own;vI=iC.rgb;vS=aS;vL=position;if(aS>3.5){lp.y*=1.+iE.x;lp.xz/=sqrt(1.+iE.x);}if(own.a>1.5)lp.xy+=iE;vec3 transformed=abs(aS-iC.w)>.5?vec3(0.):iP.xyz+qr(iQ,lp*iP.w);`);
  s.fragmentShader='varying vec4 vO;varying vec3 vI,vL;varying float vS;\n'+s.fragmentShader
  .replace('#include <color_fragment>','diffuseColor.rgb=mix(vI,vO.rgb,min(vO.a,1.));if(vS<.5)diffuseColor.rgb*=.84+.2*sin(vL.x*31.+3.*sin(vL.y*17.))*sin(vL.y*29.+3.*sin(vL.z*19.));else if(vS>1.5&&vS<2.5&&vO.a<.5){float a=atan(vL.z,vL.x)/6.2832+.5,row=floor(vL.y*4.6),n=row<1.?7.:row<2.?6.:row<3.?4.:3.;vec2 f=vec2(fract(a*n+row*.5)-.5,fract(vL.y*4.6)-.5);f.x*=6.2832*.36*(1.-vL.y)/n*4.6;float d=length(f);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.86,.62),smoothstep(.31,.26,d)*step(row,3.5));}')
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=vS<.5?1.:vS<1.5?.12:vS<2.5?.7:vS<3.5?.25:.1;')
  .replace('#include <emissivemap_fragment>',`float rim=1.-abs(dot(normal,normalize(vViewPosition)));totalEmissiveRadiance+=diffuseColor.rgb*(vS<.5?.1+.24*rim:vS>3.5?.08+.3*rim*rim:.07);`)};return m}

// ───────────── the paper bits: one strip of 26 pieces, bent into confetti, streamers, tickets, felt and fringe ─────────────
function paperMat(){const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.55,side:THREE.DoubleSide});m.onBeforeCompile=s=>{s.vertexShader='attribute vec4 iP,iQ,iC;attribute vec2 iE;varying vec3 vI;varying vec3 vU;\n'+ROT+s.vertexShader
  .replace('#include <beginnormal_vertex>',`float sh=iC.w,u=position.x,v=position.z,k=iE.x;vec3 lp,ln;vU=vec3(u,v,sh);vI=iC.rgb;
 if(sh<.5){lp=vec3(u*.6,.55*v*v,v);ln=vec3(0.,1.,-1.1*v);}
 else if(sh<1.5){float th=v*21.,r=mix(.13,.05,k);lp=vec3(cos(th)*r+.09*k*sin(v*7.+iP.x*3.),sin(th)*r,v*mix(.1,1.,k)+u*.075);ln=vec3(cos(th),sin(th),0.);}
 else if(sh<2.5){lp=vec3(u*.54,.3*v*v,v);ln=vec3(0.,1.,-.6*v);}
 else if(sh<3.5){lp=vec3(u*.9,.4*v*v+.3*u*v,v);ln=vec3(-.3*v,1.,-.8*v-.3*u);}
 else{lp=vec3(u*.62,.5*v*v+.04*sin(v*16.),v);ln=vec3(0.,1.,-v-.64*cos(v*16.));}
 vec3 objectNormal=qr(iQ,normalize(ln));`).replace('#include <begin_vertex>','vec3 transformed=iP.xyz+qr(iQ,lp*iP.w);');
  s.fragmentShader='varying vec3 vI;varying vec3 vU;\n'+s.fragmentShader.replace('#include <color_fragment>',`vec2 q=vU.xy;vec3 c=vI;
 if(vU.z>1.5&&vU.z<2.5){float e=abs(q.y)-.5;if(length(vec2(q.x*.54,e))<.12)discard;vec2 b=abs(q*vec2(.54,1.));float w=max(b.x-.2,b.y-.33);c=mix(c,c*vec3(.62,.3,.16),max(smoothstep(.022,.012,abs(w)),step(b.x+b.y*.8,.1)));}
 else if(vU.z>2.5&&vU.z<3.5){float t=max(abs(q.x),abs(q.y)),a=abs(q.x)>abs(q.y)?q.y:q.x;if(t>.44+.06*abs(fract(a*6.)*2.-1.))discard;c*=.9+.12*sin(q.x*60.)*sin(q.y*57.);if(abs(t-.34)<.02&&fract(a*5.)<.6)c=vec3(.95,.85,.68);}
 else if(vU.z>3.5&&q.y<.15&&fract(q.x*6.)>.8)discard;
 diffuseColor.rgb=c*(gl_FrontFacing?1.:.86);`).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*.13;')};return m}

// ───────────── splats: every mark is worked out in the shader, so no two are alike and no picture is loaded ─────────────
const SPLATS=120,GLASS=36,UT={value:0},FIELD=`float h1(float n){return fract(sin(n*12.9898)*43758.5453);}
vec3 field(vec2 p,float sd){float f=0.;vec2 g=vec2(0.);for(int i=0;i<10;i++){float k=float(i),a=(k+h1(sd+k)*.8)*.9,d=i==0?0.:i<7?.22+.22*h1(sd+k*3.1):.56+.22*h1(sd+k*5.3),r=i==0?.31:i<7?.23-.1*h1(sd+k*7.7):.07+.06*h1(sd+k*9.1);vec2 q=p-vec2(cos(a),sin(a))*d;float w=1.6/(r*r),e=exp(-dot(q,q)*w);f+=e;g-=q*e*2.*w;}return vec3(f,g);}
vec3 runs(vec2 p,float sd,float len,float age){float f=0.;vec2 g=vec2(0.);for(int i=0;i<3;i++){float k=float(i),x=(h1(sd+k*2.7)-.5)*.66,L=len*(.3+.7*h1(sd+k*4.1))*(1.-exp(-age*.6)),r=.05+.03*h1(sd+k),y=clamp(p.y,-.1-L,0.);r*=1.+.55*smoothstep(.16,0.,p.y+.1+L);vec2 q=p-vec2(x,y);float w=1.6/(r*r),e=exp(-dot(q,q)*w)*.95;f+=e;g-=q*e*2.*w;}return vec3(f,g);}\n`;
let SP=null,GL=null,paper=null,toys=null,sN=0,sCur=0,gCur=0,tok=8,now=0;const sEnd=new Float32Array(SPLATS),sPos=new Float32Array(SPLATS*4),gEnd=new Float32Array(GLASS);
const quads=(cap,names,mat)=>{const b=new THREE.PlaneGeometry(2,2),g=new THREE.InstancedBufferGeometry();g.index=b.index;g.setAttribute('position',b.attributes.position);g.setAttribute('normal',b.attributes.normal);g.setAttribute('uv',b.attributes.uv);const A=names.map(n=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4).setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,a);return a});g.instanceCount=0;const m=new THREE.Mesh(g,mat);m.frustumCulled=false;m.visible=false;m.userData.A=A;return m};
function splatMat(){const m=new THREE.MeshStandardMaterial({color:0xffffff,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-5});m.onBeforeCompile=s=>{s.uniforms.uT=UT;s.vertexShader='attribute vec4 sP,sN,sC,sT;uniform float uT;varying vec2 vQ;varying vec4 vC,vK;varying vec3 vX,vY,vZ;\n'+s.vertexShader
  .replace('#include <beginnormal_vertex>',`vec3 n0=sN.xyz,u0=abs(n0.y)>.9?vec3(0.,0.,1.):vec3(0.,1.,0.),x0=normalize(cross(u0,n0)),y0=cross(n0,x0);{float c=cos(sN.w),s=sin(sN.w);vec3 t=x0*c+y0*s;y0=cross(n0,t);x0=t;}vec3 objectNormal=n0;
 vX=normalMatrix*x0;vY=normalMatrix*y0;vZ=normalMatrix*n0;float ext=position.y<0.?1.+sT.z*.75:1.;vQ=vec2(position.x,position.y*ext);vC=sC;float age=uT-sT.x;vK=vec4(age,1.-smoothstep(sT.y-1.8,sT.y,uT),sT.z,sT.w);`)
  .replace('#include <begin_vertex>',`float gr=clamp(age/.13,0.,1.),pop=uT>sT.y?0.:1.-.75*pow(1.-gr,3.)+.12*sin(gr*3.1416);vec3 transformed=sP.xyz+(x0*position.x+y0*position.y*ext)*sP.w*pop+n0*.005;`);
  s.fragmentShader='varying vec2 vQ;varying vec4 vC,vK;varying vec3 vX,vY,vZ;\n'+FIELD+s.fragmentShader
  .replace('#include <map_fragment>',`vec3 F=field(vQ,vC.a);if(vK.z>0.)F+=runs(vQ+vec2(0.,.25),vC.a,vK.z,vK.x);float fw=max(fwidth(F.x)*.75,.02),body=smoothstep(.31-fw,.31+fw,F.x);if(body<.02)discard;float t=clamp((F.x-.3)/1.1,0.,1.);vec3 gc=vC.rgb*mix(.5,1.06,smoothstep(0.,.3,t));vec2 bump=F.yz*.17*(1.-t)*(1.-t);float shiny=.09;
 vec2 cell=vQ*(vK.w>.5?8.:5.)+vC.a*7.,id=floor(cell),fr=fract(cell)-.5;float hh=h1(dot(id,vec2(3.7,17.3))),an=hh*50.;vec2 rr=abs(mat2(cos(an),-sin(an),sin(an),cos(an))*fr);
 if(vK.w>.5){bump+=.35*vec2(sin(vQ.x*13.+4.*sin(vQ.y*9.)),cos(vQ.y*14.+3.*sin(vQ.x*8.)))*t;shiny=.5;float cr=sin(vQ.x*19.+vC.a)*sin(vQ.y*17.+2.*sin(vQ.x*11.));gc=mix(gc,vec3(.36,.15,.07),smoothstep(.72,.8,cr)*step(.25,t));}   // cream with crumbs of chocolate sponge
 if(hh<(vK.w>.5?.42:.13)&&t>.16&&rr.x<(vK.w>.5?.08:.15)&&rr.y<.25){float z=fract(hh*91.);gc=z<.25?vec3(.86,.07,.05):z<.5?vec3(.03,.26,1.):z<.75?vec3(1.,.54,.03):vec3(1.,.88,.7);shiny=.5;}                      // confetti stuck in it
 diffuseColor=vec4(gc,body*vK.y*mix(.9,1.,t));`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=shiny;')
  .replace('#include <normal_fragment_maps>','normal=normalize(vZ-vX*bump.x-vY*bump.y);')
  .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*(.1+.12*t);')};return m}
const glassMat=()=>new THREE.ShaderMaterial({uniforms:{uT:UT,uEye:eyeUniform},transparent:true,depthTest:false,depthWrite:false,vertexShader:`attribute vec4 gA,gB,gC;uniform float uT;varying vec2 vQ;varying vec4 vC,vK;${EYE_GLSL}void main(){float age=uT-gA.w;if(age<0.||age>gB.x||away(gB.z)){gl_Position=vec4(2.,2.,2.,1.);return;}
 float k=age/gB.x,as=projectionMatrix[1][1]/projectionMatrix[0][0],pop=1.-.6*pow(1.-clamp(age/.09,0.,1.),2.);vQ=position.xy;vC=vec4(gC.rgb,1.-smoothstep(.55,1.,k));vK=vec4(age,gB.y,gB.w,0.);gl_Position=vec4(gA.x+position.x*gA.z*pop/as,gA.y+position.y*gA.z*pop-.1*k*k,0.,1.);}`,
 fragmentShader:FIELD+`varying vec2 vQ;varying vec4 vC,vK;void main(){vec3 F=field(vQ*1.15-vec2(0.,.12),vK.y)+runs(vQ*1.15-vec2(0.,.12),vK.y,.85,vK.x*3.);float b=smoothstep(.3,.4,F.x);if(b*vC.a<.01)discard;float t=clamp((F.x-.3)/1.1,0.,1.);vec3 n=normalize(vec3(-F.yz*.15*(1.-t),1.));
 float hi=pow(max(0.,dot(n,normalize(vec3(-.45,.6,.66)))),26.),lo=max(0.,dot(n,normalize(vec3(.4,-.7,.4))));gl_FragColor=vec4(vC.rgb*(.42+.5*n.y*.5+.35*t+.4*lo)+hi*.9,b*vC.a*mix(.92,.68,t));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
const MARK={},CAKE={cake:true,color:CREAM};
/** A mark that stays. It lands on what is really there, grows when it falls on another one, and hangs down in runs on a wall. At most about ten new ones a second. */
export function splat(p,n,size=.4,o=MARK){if(!SP||!(size>0)||!(p.x===p.x))return;size=min(size,1.9);const wall=abs(n.y)<.7,A=SP.userData.A;
 for(let i=0;i<sN;i++){const j=i*4,x=p.x-sPos[j],y=p.y-sPos[j+1],z=p.z-sPos[j+2],r=sPos[j+3];if(sEnd[i]<now+2||x*x+y*y+z*z>max(.05,r*r*.55))continue;const N=A[1];if(N.getX(i)*n.x+N.getY(i)*n.y+N.getZ(i)*n.z<.8||A[3].getW(i)!==(o.cake?1:0))continue;const s=min(max(1.1,size*.55),sqrt(r*r+size*size*.09));if(s>r){sPos[j+3]=s;A[0].setW(i,s);dirty(0)}return}
 if(tok<1)return;tok--;vb.copy(p);vc.copy(n);G.fx?.impacts?.surfaceAt?.(p,n,vb,vc);const i=sCur;sCur=(sCur+1)%SPLATS;sN=max(sN,i+1);const r=size*.72,j=i*4;sPos[j]=vb.x;sPos[j+1]=vb.y;sPos[j+2]=vb.z;sPos[j+3]=r;sEnd[i]=now+90;
 A[0].setXYZW(i,vb.x+vc.x*(i%9)*.0006,vb.y+vc.y*(i%9)*.0006,vb.z+vc.z*(i%9)*.0006,r);A[1].setXYZW(i,vc.x,vc.y,vc.z,wall?rand(-.2,.2):rand(TAU));col.setHex(o.color??GREEN);const q=rand(.85,1.12);A[2].setXYZW(i,col.r*q,col.g*q,col.b*q,rand(1,40));A[3].setXYZW(i,now,sEnd[i],wall?rand(.45,1.25):0,o.cake?1:0);
 for(let k=1;k<=8;k++){const m=(i+k)%SPLATS;if(m<sN&&sEnd[m]>now+1.8){sEnd[m]=now+1.8;A[3].setY(m,sEnd[m])}}for(let k=0;k<4;k++)dirty(k)}                                                                         // the oldest make room, softly
let dBits=0;const dirty=k=>{dBits|=1<<k};
/** A drop of goo met a wall. */
function smack(d,k,s){const v=hypot(d[k+3],d[k+5])||1,h=G.world?.ray?.(va.set(d[k]-d[k+3]/v*.35,d[k+1],d[k+2]-d[k+5]/v*.35),vb.set(d[k+3]/v,0,d[k+5]/v),1.2);if(h&&s>.05)splat(va.copy(h.point),vd.copy(h.normal),s*rand(2.2,3.2),MARK)}
const vd=V(),ve=V(),vf=V();
/** Where would goo flying along dir end up? Marks the wall (or floor) behind, up to `far` metres away. */
function behind(p,dir,far,size,o){const l=hypot(dir.x,dir.y,dir.z);if(!l||!G.world?.ray)return;const h=G.world.ray(va.copy(p),vb.set(dir.x/l,dir.y/l-.12,dir.z/l).normalize(),far);if(h)splat(va.copy(h.point),vd.copy(h.normal),size*(1-.45*h.dist/far),o)}
/** n drips on the glass of one person, never in the middle. */
export function glass(seat,n=2,color=GREEN){if(!GL||!seat)return;const A=GL.userData.A,e=G.seats?.length>1?seat.i+1:0;for(let m=0;m<n;m++){const i=gCur;gCur=(gCur+1)%6;const k=seat.i*6+i,a=rand(TAU),r=rand(.66,.95),life=rand(.8,1.35);col.setHex(color);gEnd[k]=now+life;A[0].setXYZW(k,cos(a)*r*.95,sin(a)*r*.9+.08,rand(.09,.19),now);A[1].setXYZW(k,life,rand(1,40),e,0);A[2].setXYZW(k,col.r,col.g,col.b,1)}for(const a of A)a.needsUpdate=true}

// ───────────── throwing: every crowd pays from one purse, so 24 zombies under a Minigun stay readable ─────────────
let purse=60;const take=(n,far)=>{n=round(n*share()*(far>24?24/far:1)+rand(-.3,.3));n=min(max(0,n),purse|0);purse-=n;return n};
const D=V();
/** Bits right before somebody's nose would hide the next attacker. From 3.2 m on they get fewer and smaller, below 2.2 m half as many at 60 % of the size, and everything flies off to the sides and up, never at the eye. near.k = 0 far .. 1 close. */
const near={k:0,d:9,x:0,z:1};
function far(p){near.k=0;if(!(G.camera||G.seats?.length))return 5;const f=eyeDist(p);if(f<3.2){let c=null,b=1e9;for(const s of G.seats?.length?G.seats:[G]){const q=s.camera?.position;if(!q)continue;const d=hypot(q.x-p.x,q.y-p.y,q.z-p.z);if(d<b){b=d;c=q}}if(c){const x=p.x-c.x,z=p.z-c.z,l=hypot(x,z)||1;near.x=x/l;near.z=z/l;near.d=f;near.k=clamp((3.2-f)/1,0,1)}}return f}
const aside=V();let turn=1;
/** The way out of the picture: across the view, a little away and up. Left and right take turns. */
const away=()=>{turn=-turn;return aside.set(-near.z*turn+near.x*.35,.75,near.x*turn+near.z*.35)};
/** n bits of one shape out of p, along D with a fan f, at `speed`, plus `up`. */
function fling(pool,shape,n,p,colors,s0,s1,speed,f,up,l0,l1,jit=.06){const q=near.k;if(q>0){fend(pool,shape,Math.ceil(n*(1-.5*q)),p,colors,s0*(1-.4*q),s1*(1-.4*q),speed,f,up,l0,l1,jit);return}for(let i=0;i<n;i++){const u=rand(-1,1),a=rand(TAU),q=sqrt(1-u*u),x=q*cos(a),z=q*sin(a),v=speed*rand(.45,1.15);pool.add(shape,p.x+x*jit,p.y+u*jit,p.z+z*jit,(D.x+x*f)*v,(D.y+u*f)*v+up*rand(.6,1.2),(D.z+z*f)*v,pick(colors),rand(s0,s1),rand(l0,l1))}}
/** fling() for the bits near an eye: whatever would come back at it is turned round, and all of it gets a push sideways. */
function fend(pool,shape,n,p,colors,s0,s1,speed,f,up,l0,l1,jit){const q=near.k;for(let i=0;i<n;i++){const u=rand(-1,1),a=rand(TAU),w=sqrt(1-u*u),x=w*cos(a),z=w*sin(a),v=speed*rand(.45,1.15),A=away(),k=q*rand(1.8,3.2);let X=(D.x+x*f)*v,Z=(D.z+z*f)*v;const b=X*near.x+Z*near.z;if(b<0){X-=near.x*b*(1+.6*q)*q;Z-=near.z*b*(1+.6*q)*q}
 pool.add(shape,p.x+x*jit+near.x*.12*q,p.y+u*jit,p.z+z*jit+near.z*.12*q,X+A.x*k,(D.y+u*f)*v+up*rand(.6,1.2)+.7*q,Z+A.z*k,pick(colors),rand(s0,s1),rand(l0,l1))}}
const B=(kind,o)=>({kind,pos:null,n:1,...o}),puffs=o=>{G.fx?.particles?.burst?.(o)},send=(o,p,n,k=1)=>{if(n<=0)return;if(!calm&&SOFT.has(o)){far(p);if(near.k>0){shy(o,p,n,k);return}}const a=o.size,b=o.size2;o.pos=p;o.n=Math.ceil(n);o.size=a*k;o.size2=b*k;puffs(o);o.size=a;o.size2=b};
const spray=B('drop',{colors:GOO,size:.05,size2:.02,speed:4.4,dir:D,spread:.35,life:.5,gravity:13,drag:.8,stretch:1.8,glow:.12}),lint=B('puff',{colors:STUFF,size:.08,size2:.3,speed:1.3,dir:D,spread:.6,life:.38,gravity:-.2,drag:5,opacity:.65}),boom=B('puff',{colors:STUFF,size:.2,size2:.75,speed:3,life:.55,gravity:-.4,drag:5,jitter:.2,opacity:.7}),
 star=B('star',{colors:GOLD,size:.13,size2:.1,speed:4.6,dir:UP,spread:.7,life:.8,gravity:9,drag:1.4}),ring=B('ring',{colors:[0xffe39a],size:.15,size2:1.2,life:.24,glow:.8}),flash=B('glow',{colors:[0xffe9a8],size:.5,size2:.8,life:.1,glow:2}),
 earth=B('chunk',{colors:[0x5a3d24,0x7a5534,0x93693f],size:.1,size2:.06,speed:5.2,dir:UP,spread:.2,life:1.1,gravity:15,drag:.4,jitter:.28,bounce:true}),dust=B('puff',{colors:[0xb8a489,0x9d8a70],size:.22,size2:.95,speed:1.5,dir:UP,spread:.45,life:.9,gravity:-.3,drag:2.6,jitter:.3,opacity:.6}),
 chips=B('shard',{colors:WOOD,size:.13,size2:.09,speed:4.2,dir:D,spread:.4,life:1,gravity:14,drag:.5,jitter:.35,bounce:true}),gas=B('puff',{colors:[0x9fdc4a,0x7fbf3a,0xc4ec7a],size:.5,size2:1.7,speed:1.6,life:2.4,gravity:-.12,drag:1.6,jitter:.5,opacity:.42}),
 gold=B('spark',{colors:GOLD,size:.045,size2:.01,speed:2.6,dir:UP,spread:.35,life:.8,gravity:-1.2,drag:1.2,stretch:3,jitter:.4,glow:3}),wave=B('ring',{colors:[0xffe6a0],dir:UP,size:.6,size2:9,life:.7,glow:1.6}),
 arc=B('spark',{colors:[0xbfeaff,0xffffff,0x6fc4ff],size:.04,size2:.01,speed:6.5,life:.3,gravity:12,drag:1.5,stretch:9,jitter:.1,glow:4,bounce:true}),grind=B('spark',{colors:[0xffd27a,0xff9a3a],size:.035,size2:.01,speed:5,life:.35,gravity:12,drag:1.5,stretch:7,jitter:.15,glow:3}),ember=B('spark',{colors:[0xffb03a,0xff7a2a],size:.045,size2:.01,speed:1.8,dir:UP,spread:.4,life:.9,gravity:-1.6,drag:1,stretch:2,jitter:.4,glow:3});

/** Clouds and spray before a nose: thinner, smaller, in two halves to the left and the right; under 1.2 m no cloud at all. */
const SOFT=new Set([boom,lint,spray,gas,star,ring,flash]),vg=V();let calm=false;
function shy(o,p,n,k){const q=near.k,cloud=o===boom||o===lint;if(cloud&&near.d<1.2)return;calm=true;n*=1-.5*q;k*=1-.4*q;
 if(cloud||o===spray){const d=o.dir,s=o.spread,c=o.opacity;o.spread=.22;if(c)o.opacity=c*(1-.35*q);for(let i=0;i<2;i++){o.dir=vg.copy(away());send(o,p,n/2,k)}o.dir=d;o.spread=s;o.opacity=c}else send(o,p,n,k);calm=false}

export function confetti(p,n=20,speed=6,up=3){fling(paper,CONF,take(n,far(p)),p,PARTY,.07,.115,speed,.85,up,2.4,3.8,.1)}
export function streamers(p,n=6,speed=8,up=3.5){fling(paper,STREAM,take(n,far(p)),p,PARTY,.7,1.15,speed,.9,up,3,4.6,.15)}
export function sweets(p,n=5,speed=5,up=3){fling(toys,SWEET,take(n,far(p)),p,PARTY,.13,.18,speed,.8,up,4,6.5,.12);fling(paper,FRINGE,take(n,far(p)),p,PARTY,.13,.24,speed,.9,up*.8,2.6,4,.12)}
/** Paper slips that jump out of p and flutter to actor a. */
export function tickets(p,a,n=2){if(!a?.pos)return;for(let i=0;i<n;i++){const c=rand(TAU),k=paper.add(SLIP,p.x,p.y+.2,p.z,cos(c)*1.7,rand(3,4.4),sin(c)*1.7,TICKET,.15,rand(1.5,1.8),true);if(k>=0)paper.to[k]=a}}
/** Goo and stuffing out of p along dir. k = how much: .5 a scratch, 1 a hit, 2 a burst. */
export function gush(p,dir,k=1){const f=far(p);if(f>70)return;D.copy(dir);fling(toys,BLOB,take(1.6*k,f),p,GOO,.055,.1+.03*k,4.6+k,.4,1.4,1.4,1.8);fling(toys,TUFT,take(1.5*k,f),p,STUFF,.08,.13+.03*k,3+k,.5,1.3,1.3,2.4);if(f<34)send(spray,p,3+4*k,.8+.25*k)}
/** The head pops: confetti up, two googly eyes hop away, a paper hat sails down. */
export function headPop(v,p,dir){const f=far(p),s=min(2.4,v?.scale||1),t=G.time||0;if(v){if(v.gooHead)return;v.gooHead=true}ve.copy(p);const x=dir?.x||0,z=dir?.z||0,l=hypot(x,z)||1,rx=-z/l,rz=x/l;
 D.set(x*.12,.55,z*.12);confetti(ve,24,5.4,2.6);D.set(-x*.2,.5,-z*.2);fling(toys,BLOB,take(3,f),ve,GOO,.06,.11,4,.8,2,1.5,1.8);fling(toys,TUFT,take(4,f),ve,STUFF,.12*s,.2*s,3.4,.9,2,1.8,3);send(spray,ve,8,1.1);
 for(const q of[-1,1])toys.add(EYE,ve.x+rx*q*.09*s,ve.y,ve.z+rz*q*.09*s,rx*q*rand(1.1,2.2)-x*rand(.8,2),rand(3.6,5.2),rz*q*rand(1.1,2.2)-z*rand(.8,2),0xffffff,.145*s,rand(5,7),true);
 if(v?.kind!=='pinata'&&v?.kind!=='leftover'){const c=pick(PARTY);toys.add(HAT,ve.x,ve.y+.15*s,ve.z,rand(-.6,.6)+x*.5,rand(4.2,5.2),rand(-.6,.6)+z*.5,c===0xfff1d6?0x2f8bff:c,.27*s,8,true)}
 if(f<45){const w=.8+min(.6,f*.02);send(flash,ve,1,w);send(ring,ve,1,w*s);send(star,ve,5)}}
/** A wave of light over the floor, r metres wide. */
export function shock(p,r=9){vf.copy(p);const y=G.world?.ground?.(p.x,p.y+.5,p.z);if(y!=null)vf.y=y;vf.y+=.08;wave.size2=r;send(wave,vf,1);wave.size2=r*.62;wave.life=.95;send(wave,vf,1);wave.size2=9;wave.life=.7;vf.y+=.5;D.set(0,.5,0);confetti(vf,18,6,3);streamers(vf,6,7,4);send(gold,vf,16,1.5)}

// ───────────── springs: things that keep coming for a while (dirt, dust, gas, trap sparks) ─────────────
const SPRINGS=Array.from({length:20},()=>({on:false,kind:'',t:0,end:0,gap:0,p:V(),w:0,d:0,ry:0,key:null,colors:null}));
export function emit(kind,p,secs=1,o={}){let e=null;for(const q of SPRINGS)if(!q.on){e=q;break}if(!e)return;e.on=true;e.kind=kind;e.t=e.gap=0;e.end=secs;e.p.set(p.x,p.y||0,p.z);e.w=o.w||0;e.d=o.d||0;e.ry=o.ry||0;e.key=o.key||null;e.colors=o.colors||null}
function spring(e,dt){e.t+=dt;if(e.t>=e.end){e.on=false;return}if((e.gap-=dt)>0)return;const f=far(e.p);if(f>45){e.gap=.3;return}const k=1-e.t/e.end,c=e.colors,a=cos(e.ry),b=sin(e.ry),u=rand(-.5,.5)*e.w,w=rand(-.5,.5)*e.d;vf.set(e.p.x+u*a+w*b,e.p.y,e.p.z-u*b+w*a);
 switch(e.kind){
 case'dirt':{e.gap=.075;const C=earth.colors,T=dust.colors;if(c){earth.colors=c;dust.colors=c}earth.speed=2.6+3.4*k;vf.y+=.05;send(earth,vf,3,.7+.5*k);if(e.t<.8&&Math.random()<.55)send(dust,vf,1,.8);earth.colors=C;dust.colors=T;break}
 case'window':e.gap=.14;vf.y=e.p.y+rand(-.4,.4);D.set(-b,-.2,-a);send(dust,vf,1,.45);break;
 case'gas':e.gap=.16;vf.y+=rand(.2,.9);send(gas,vf,2,.7);break;
 case'gold':e.gap=.09;vf.y+=rand(0,1.2);send(gold,vf,2);break;
 case'zap':e.gap=rand(.05,.22);vf.y+=rand(.2,2.2);send(arc,vf,5);if(Math.random()<.4)send(flash,vf,1,.5);break;
 case'spin':e.gap=rand(.08,.2);vf.y+=rand(.9,1.4);send(grind,vf,4);break;
 case'oven':e.gap=.08;vf.y+=rand(.1,.7);send(ember,vf,2);break;
 default:e.on=false}}
const halt=key=>{for(const e of SPRINGS)if(e.on&&e.key===key)e.on=false};

// ───────────── what happened ─────────────
const P=V(),X2=V(),HD=V(),mid=(v,k=.55)=>P.set(v.pos.x,v.pos.y+(v.height||1.65)*k,v.pos.z),DOTS={burn:1,poison:1,frost:1};
function onHit(e){const v=e.v;if(!v?.horde||e.killed||DOTS[e.kind])return;if(e.pos)P.copy(e.pos);else mid(v);const f=far(P);if(f>60)return;HD.set(e.dir?.x||0,e.dir?.y||0,e.dir?.z||0);const pw=clamp((e.dmg||12)/38,.35,1.7),by=e.a?seatOf(e.a):null,blade=e.melee&&e.def?.cls==='melee',lite=(e.def?.rpm>600||e.def?.pellets>2)?.6:1;
 if(v.kind==='pinata'){D.copy(HD).multiplyScalar(-.35);sweets(P,1.2*pw*lite,4,2.2);D.copy(HD).multiplyScalar(-.3);confetti(P,5*pw*lite,4,1.8);return}
 // where it goes in: a little, back at the shooter. Where it comes out: more, and it lands on whatever is behind
 X2.copy(HD).multiplyScalar(-.55);X2.y+=.2;gush(P,X2,.45*pw*lite);if(f<30)send(lint,P,1);
 const r=(v.radius||.38)*1.5;P.x+=HD.x*r;P.y+=HD.y*r;P.z+=HD.z*r;gush(P,HD,1.05*pw*lite);if(Math.random()<(e.melee?.7:.35)*lite)behind(P,HD,3.6,.32+.3*pw,v.kind==='boss'&&Math.random()<.6?CAKE:MARK);
 if(v.kind==='gassy'){gas.dir=null;send(gas,P,2,.45)}if(v.kind==='boss'){D.copy(HD).multiplyScalar(-.4);confetti(P,3*pw,5,2)}
 if(e.head){D.set(0,.6,0);confetti(P,5*lite,4,1.6)}
 if(blade&&by){glass(by,Math.random()<.6?2:1,v.kind==='boss'?CREAM:GREEN)}}
function onKO(e){const v=e.v;if(!v?.horde||!v.pos)return;v.gooAt=now;mid(v);const f=far(P),s=min(2.6,v.scale||1),by=e.a&&!e.a.horde?e.a:null,blast=e.kind==='explode',seat=by?seatOf(by):null;HD.set(e.dir?.x||0,e.dir?.y||0,e.dir?.z||0);if(by)tickets(P,by,e.head||e.melee?3:2);if(f>75)return;ve.copy(P);
 if(v.kind==='pinata'){D.set(HD.x*.3,.35,HD.z*.3);sweets(ve,11,5.6,3.4);confetti(ve,34,7,3.2);streamers(ve,4,6,3);send(boom,ve,8);send(ring,ve,1,1.8);send(star,ve,6);return}
 X2.copy(HD).multiplyScalar(.5);X2.y+=.25;D.copy(X2);const big=v.kind==='boss'?2.6:1;
 fling(toys,BLOB,take(6*big,f),ve,GOO,.08,.17*sqrt(s),6,.75,2.4,1.5,2,.2*s);fling(toys,TUFT,take(7*big,f),ve,STUFF,.14*s,.28*s,4.4,.8,2.4,2,3.6,.24*s);fling(paper,PATCH,take(4*big,f),ve,SKIN,.14*s,.22*s,4.8,.8,2.8,3,5,.2*s);confetti(ve,(e.head?6:16)*big,6.2,3);send(boom,ve,7*big,s);send(spray,ve,12*big,1.2*s);
 // the floor remembers
 const y=G.world?.ground?.(v.pos.x,v.pos.y+.4,v.pos.z);if(y!=null&&v.pos.y-y<2.5){X2.set(v.pos.x+HD.x*.35,y,v.pos.z+HD.z*.35);splat(X2,UP,rand(.75,1)*sqrt(s)*(big>1?1.5:1),MARK)}behind(ve,HD,4.5,.85*sqrt(s),MARK);
 if(blast||e.kind==='stomp'){D.set(HD.x*.4,.45,HD.z*.4);streamers(ve,4,8,4)}
 if(v.kind==='gassy'){gas.dir=null;send(gas,ve,12);emit('gas',v.pos,1.6,GASBOX)}
 if(v.kind==='boss'){for(let i=0;i<10;i++){const a=i/10*TAU+rand(.4);X2.set(cos(a),rand(-.35,.1),sin(a));tok=max(tok,1);behind(ve,X2,9,1.7,i%3?CAKE:MARK)}D.set(0,.5,0);sweets(ve,12,8,4);streamers(ve,12,10,5);shock(v.pos,14)}
 if(e.head){HP.set(v.pos.x,v.pos.y+(v.height||1.65)*.88,v.pos.z);if(e.pos&&e.pos.distanceToSquared(HP)<.36*s*s)HP.copy(e.pos);headPop(v,HP,HD)}
 if(e.melee&&seat)glass(seat,e.def?.cls==='melee'?3:1,v.kind==='boss'?CREAM:GREEN)}
const HP=V(),GASBOX={w:1.6,d:1.6};
/** Something came off a zombie, or its body gave up at last (part 'body' or none). */
function onPop(e){const p=e?.pos;if(!p)return;ve.copy(p);const v=e.v,f=far(ve),s=min(2.4,v?.scale||1);if(f>60)return;if(v?.kind==='pinata'){D.set(0,.4,0);sweets(ve,3,3.6,2.4);confetti(ve,8,4,2);return}
 if(e.part==='ash'){send(boom,ve,3,.7);return}if(v&&!v.alive&&v.gooAt>now-.25&&e.part!=='head')return;if(e.part==='head'){HD.set(0,0,0);headPop(v,ve,HD);return}D.set(0,.35,0);const whole=!e.part||e.part==='body';fling(toys,BLOB,take(whole?3:2,f),ve,GOO,.06,.12,3.4,.8,1.6,1.4,1.8);fling(toys,TUFT,take(whole?6:3,f),ve,STUFF,.12*s,.22*s,2.8,.9,1.8,1.6,3,.15*s);if(whole){confetti(ve,8,4,2);send(boom,ve,4,.8*s)}else send(spray,ve,5)}
function onExplode(e){if(!G.Z?.on||!e?.pos||e.wave)return;let n=0;const r=(e.r||2)+.8;for(const z of G.Z.horde)if(z.pos.distanceToSquared(e.pos)<r*r)n++;if(!n)return;ve.copy(e.pos);ve.y+=.3;D.set(0,.4,0);streamers(ve,min(10,3+n*1.5),8.5,4);confetti(ve,min(26,8+n*4),8,3.5)}
function onSpawn(e){const v=e.v;if(!v?.pos)return;if(e.how==='window'){const w=v.win;if(w)emit('window',{x:w.x,y:(w.y||0)+(w.h||1)*.6,z:w.z},.8,w);return}
 const s=G.fx?.impacts?.surfaceAt?.(v.pos,UP);if(e.how==='gate'){send(dust,v.pos,4);return}emit('dirt',v.pos,e.how==='hatch'?.35:1.05,{colors:s?.colors});ve.copy(v.pos);if(e.how==='hatch'){ve.y+=.1;send(grind,ve,6);send(dust,ve,4)}else send(dust,ve,5,1.1)}
function onBoard(e){const w=e.win;if(!w)return;ve.set(w.x,(w.y||0)+(w.h||1)*.5,w.z);const x=-sin(w.ry||0),z=-cos(w.ry||0);if(e.a){D.set(x*.4,.4,z*.4);send(dust,ve,2,.4);chips.speed=2;send(chips,ve,2,.5);chips.speed=4.2}else{D.set(x*.8,.25,z*.8);send(chips,ve,8);send(dust,ve,4,.7)}}
function onTrap(e){const t=e.trap;if(!t)return;halt(t);if(e.on)emit(t.kind,t,40,{w:t.w,d:t.d,ry:t.ry,key:t})}
function onLife(e){let n=0;if(e?.more){for(const s of G.seats||[])if(s.actor?.pos)emit('gold',s.actor.pos,.8,GOLDBOX);return}if(e?.a?.pos){shock(e.a.pos,11);return}for(const a of G.actors)if(!a.horde&&a.down&&a.pos){shock(a.pos,11);if(++n>2)return}if(!n)for(const s of G.seats||[])if(s.actor?.pos){shock(s.actor.pos,11);return}}
function onGrab(e){const a=e.a;if(!a?.pos)return;for(const s of sides(a)){gold.eye=ring.eye=s.eye;ve.set(a.pos.x,a.pos.y+(s.me?.1:.5),a.pos.z);send(gold,ve,s.me?8:18,s.me?.7:1.2);if(!s.me)send(ring,ve,1,1.3)}gold.eye=ring.eye=0;ve.set(a.pos.x,a.pos.y+.08,a.pos.z);wave.size2=3.4;wave.life=.45;send(wave,ve,1,.6);wave.size2=9;wave.life=.7;emit('gold',a.pos,.7,GOLDBOX)}
const GOLDBOX={w:.9,d:.9};
function onDrop(e){if(!e?.pos)return;ve.copy(e.pos);send(star,ve,5);send(gold,ve,12);send(flash,ve,1,1.2)}

export function clear(){if(!paper)return;paper.clear();toys.clear();sN=sCur=gCur=0;sEnd.fill(0);gEnd.fill(0);SP.visible=GL.visible=false;SP.userData.A[3].array.fill(0);for(const a of GL.userData.A)a.array.fill(0);for(const e of SPRINGS)e.on=false;tok=8;purse=60}
/** Behind the loading screen: one empty copy of everything, so the first knockout does not stutter. */
function warm(){clear();if(!G.Z)return;for(const m of[paper.mesh,toys.mesh,SP,GL]){m.geometry.instanceCount=1;m.visible=true}for(const b of[paper,toys]){b.at[0].array.fill(0,0,4);b.at[0].needsUpdate=true}SP.userData.A[0].array.fill(0,0,4);SP.userData.A[0].needsUpdate=true;warmT=3}
let warmT=0;
export const count=()=>({paper:paper?.n||0,toys:toys?.n||0,splats:sN,glass:gEnd.reduce((n,t)=>n+(t>now?1:0),0),springs:SPRINGS.reduce((n,e)=>n+(e.on?1:0),0)});
export function init(scene){const strip=new THREE.PlaneGeometry(1,1,1,26).rotateX(-PI/2);paper=new Bits(strip,paperMat(),260,SHEET);toys=new Bits(toysGeo(),toysMat(),130,TOY);SP=quads(SPLATS,['sP','sN','sC','sT'],splatMat());SP.receiveShadow=true;SP.renderOrder=1;GL=quads(GLASS,['gA','gB','gC'],glassMat());GL.renderOrder=900;
 paper.mesh.name='goo paper';toys.mesh.name='goo toys';SP.name='goo splats';GL.name='goo glass';scene.add(paper.mesh,toys.mesh,SP,GL);
 for(const[n,f]of Object.entries({hit:onHit,ko:onKO,explode:onExplode,'z:pop':onPop,'z:spawn':onSpawn,'z:board':onBoard,'z:trap':onTrap,'z:life':onLife,'z:grab':onGrab,'z:drop':onDrop,levelready:warm,menu:clear}))bus.on(n,f)}
export function update(dt){if(!paper)return;now+=dt;UT.value=now;const l=level();purse=min(40+20*max(0,l),purse+dt*(70+45*max(0,l)));tok=min(8,tok+dt*10);if(warmT>0){warmT--;return}
 for(const e of SPRINGS)if(e.on)spring(e,dt);paper.update(dt);toys.update(dt);
 SP.geometry.instanceCount=sN;SP.visible=sN>0;if(dBits){const A=SP.userData.A;for(let k=0;k<4;k++)if(dBits>>k&1)sent(A[k],sN);dBits=0}
 let g=0;for(let i=0;i<GLASS;i++)if(gEnd[i]>now)g=i+1;GL.geometry.instanceCount=g;GL.visible=g>0}

/** For view.html: arg 'bits' = every shape in a row, else a corner of a room after a busy minute. */
export function model(k,arg){const g=new THREE.Group(),m=k.mat?k.mat(0xb9b2c4,{roughness:.9}):new THREE.MeshStandardMaterial({color:0xb9b2c4,roughness:.9});init(g);
 if(arg==='bits'){g.add(new THREE.Mesh(new THREE.BoxGeometry(2.6,.02,1.5).translate(0,-.01,0),m));const put=(b,s,x,z,c,size,y=.12,e=0,q=null)=>{const i=b.add(s,x,y,z,0,0,0,c,size,99,true),d=b.d;d[i*S+EA]=e;d[i*S+REST]=9;d[i*S+AGE]=1;q||=[-.12,.1,0,1];const l=hypot(...q);for(let j=0;j<4;j++)d[i*S+6+j]=q[j]/l};
  put(toys,TUFT,-1,.35,0xfffaf0,.42);put(toys,EYE,-.55,.4,0xffffff,.32,.18,.05,[.1,.2,0,1]);put(toys,EYE,-.22,.45,0xffffff,.32,.18,-.05,[.1,-.15,.1,1]);put(toys,HAT,.2,.4,0xef4b3f,.42,.02,0,[0,0,.08,1]);put(toys,SWEET,.65,.4,0x2f8bff,.42,.14,0,[.2,.4,.1,1]);put(toys,BLOB,1.05,.4,GREEN,.36,.2,.5,[.4,0,.5,1]);
  put(paper,CONF,-1,-.35,0xffc22e,.3,.1,0,[.5,.3,.2,1]);put(paper,STREAM,-.4,-.4,0xef4b3f,.9,.2,1,[0,1,.2,1]);put(paper,SLIP,.2,-.3,TICKET,.36,.12,0,[.6,.4,0,1]);put(paper,PATCH,.65,-.35,0x8fb573,.34,.12,0,[.5,.2,0,1]);put(paper,FRINGE,1.05,-.35,0xff7fb6,.36,.12,0,[.5,-.3,0,1])}
 else if(arg==='close'){g.add(new THREE.Mesh(new THREE.BoxGeometry(1.9,1.3,.02).translate(0,0,-.01),m));const N=V(0,0,1);tok=9;splat(V(-.45,.2,0),N,.8,MARK);splat(V(.5,.2,0),N,.7,CAKE);update(0);now+=3;UT.value=now}
 else{g.add(new THREE.Mesh(new THREE.BoxGeometry(4,.02,3).translate(0,-.01,0),m),new THREE.Mesh(new THREE.BoxGeometry(4,2.4,.02).translate(0,1.2,-1.51),m));const N=V(0,0,1);for(const[x,y,z,s,c]of[[-1.2,1.5,-1.5,.9],[.2,1.2,-1.5,.6],[1.3,1.5,-1.5,1,1]]){tok=9;splat(V(x,y,z),N,s,c?CAKE:MARK)}if(arg==='room')for(const[x,z,s,c]of[[-1,.2,1.1],[.4,-.3,.6],[1.2,.6,.9,1],[-.1,.9,.4],[.6,.8,.3]]){tok=9;splat(V(x,0,z),UP,s,c?CAKE:MARK)}now+=1.6;UT.value=now;purse=99;D.set(0,.5,0);headPop(null,V(-.3,.9,.3),V(0,0,0));sweets(V(1,.7,.4),4,3);streamers(V(.4,.9,0),4,4);for(let i=0;i<16;i++)update(1/60);update(0);now+=2;UT.value=now}
 paper.update(0);toys.update(0);return g}
