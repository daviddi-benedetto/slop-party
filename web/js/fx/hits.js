// The answer to a hit on a toy: stuffing, felt, buttons and stars fly out, a comic spark, stacking damage numbers, fire, ice and poison on bodies, and the knockout pop.
// For others: pop(actor,pos) = the soft stuffing cloud when a knocked-out body finally bursts; toss(kind,pos,vel,{color,size,life}) = throw one real toy bit.
import {hexOf} from '../characters/look.js';
import {THREE,rbox,torus,lathe,extrude,mat} from '../kit.js';import {mergeGeometries} from '../../vendor/addons/BufferGeometryUtils.js';
import {bus,clamp,rand,pick,TAU,easeOut,easeOutBack} from '../util.js';import {G} from '../game/state.js';import {seatOf} from '../game/seats.js';import {eyeDist,eyeNear,eyeMask,share,EYE_GLSL,eyeUniform} from './particles.js';
const {sin,cos,min,max,sqrt,PI,exp,abs,hypot}=Math,V3=THREE.Vector3;
/** Main fur and second colour of each animal, for the bits torn out of it. */
const FUR={Bear:[0xa8683a,0xe8c08a],Cat:[0xf09a45,0xfff0dc],Bunny:[0xf3e6da,0xffb3c4],Fox:[0xe8692c,0xfff3e2],Panda:[0xf5f1ea,0x2c2a30],Frog:[0x6fbf45,0xd9ec9a],Duck:[0xffd23f,0xff9130],Croc:[0x4f9e52,0xe3dc96]};
const STUFF=[0xfffaf0,0xfff3df,0xf7ead6],GOLD=[0xffc53a,0xffd84a,0xffb52e],pt=o=>{o.eye=eye;G.fx.particles?.burst?.(o)};
let eye=0;                                                       // who sees what is thrown next: 0 = everybody, k = only person k, -k = everybody but them (sides() in particles.js)

// ---- toy bits: one instanced mesh per shape, simulated on the CPU ------------------------------------------------------
// own = rgb + how much this vertex keeps its own colour instead of the instance's (thread, stitches)
const paint=(g,c=0xffffff,keep=0)=>{g=g.index?g.toNonIndexed():g;const n=g.attributes.position.count,a=new Float32Array(n*4),k=new THREE.Color(c);for(let i=0;i<n;i++)a.set([k.r,k.g,k.b,keep],i*4);g.setAttribute('own',new THREE.BufferAttribute(a,4));if(!g.attributes.uv)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(n*2),2));return g};
const join=(...g)=>mergeGeometries(g,false);
function ownColor(m,extra=''){m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 own;varying vec4 vOwn;varying vec3 vBP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOwn=own;vBP=position;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vOwn;varying vec3 vBP;').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vOwn.rgb,vOwn.a);'+extra)};m.customProgramCacheKey=()=>'hitbit'+extra.length;return eyeMask(m)}
/** A torn tuft of cotton: a soft, pulled-out wad (metaballs, so lobes melt together), about 1 across. */
function fluffGeo(){const g=new THREE.IcosahedronGeometry(1,4),p=g.attributes.position,L=[[0,0,0,.4],[.33,.08,.1,.25],[-.3,.13,.04,.28],[.02,-.13,-.24,.22],[-.1,-.05,.27,.21],[.12,.24,-.05,.2],[-.52,-.02,-.06,.13],[.54,.17,.05,.12]],v=new V3(),N=[],F=(x,y,z)=>{let s=0;for(const[a,b,c,q]of L)s+=exp(-((x-a)**2+(y-b)**2+(z-c)**2)/(q*q)*1.4);return s-.45+.035*sin(x*19+2*sin(y*13))*sin(y*17+z*9)*sin(z*21)};
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();let a=0,b=1;for(let k=0;k<14;k++){const m=(a+b)/2;F(v.x*m,v.y*m,v.z*m)>0?a=m:b=m}const x=v.x*a,y=v.y*a,z=v.z*a,e=.02,f=F(x,y,z);N.push(...new V3(f-F(x+e,y,z),f-F(x,y+e,z),f-F(x,y,z+e)).normalize().toArray());p.setXYZ(i,x,y,z)}
 g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));return paint(g)}
/** Sewn-on button, flat in y: moulded rim, dished face, four holes, a cross of leftover thread. */
function buttonGeo(){const s=new THREE.Shape();s.absarc(0,0,.4,0,TAU);for(const[x,y]of[[1,1],[1,-1],[-1,1],[-1,-1]]){const h=new THREE.Path();h.absarc(x*.13,y*.13,.065,0,TAU,true);s.holes.push(h)}
 const face=new THREE.ExtrudeGeometry(s,{depth:.09,bevelEnabled:false,curveSegments:14}).translate(0,0,-.045).rotateX(PI/2),rim=lathe([[.36,-.09],[.46,-.085],[.5,-.03],[.5,.04],[.455,.1],[.4,.1],[.365,.05],[.36,-.09]],26);
 const th=[1,-1].map(k=>paint(new THREE.CapsuleGeometry(.035,.34,3,6).rotateZ(PI/2).rotateY(k*PI/4).translate(0,.065,0),0xfff1d6,1));return join(paint(face),paint(rim),...th)}
/** Torn felt patch, flat in y: pinked edge, a curl, and running stitches along the rim. */
function patchGeo(){const o=[],n=8;for(let k=0;k<4;k++)for(let i=0;i<n;i++){const t=(i/n-.5)*.92,q=.5+(i%2?-.045:.02),a=k*PI/2;o.push([cos(a)*q-sin(a)*t,sin(a)*q+cos(a)*t])}
 const curl=g=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,p.getY(i)+.5*(x+z*.4)**2+.12*x*z-.09)}g.computeVertexNormals();return g};
 const sh=new THREE.Shape(o.map(p=>new THREE.Vector2(...p))),slab=[];// a grid sheet so the curl is smooth
 const G1=new THREE.PlaneGeometry(1,1,8,8).rotateX(-PI/2);for(const s of[1,-1]){const g=G1.clone();if(s<0){const I=g.index.array;for(let k=0;k<I.length;k+=3){const t=I[k];I[k]=I[k+1];I[k+1]=t}}const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),e=max(abs(x),abs(z))>.49,j=Math.round((abs(x)>abs(z)?z:x)*8)&1;p.setXYZ(i,x*(e?j?.9:1.03:1),s*(e?.008:.035),z*(e?j?.9:1.03:1))}slab.push(paint(curl(g)))}
 const st=[];for(let k=0;k<4;k++)for(let i=-1;i<=1;i++){const g=new THREE.CapsuleGeometry(.022,.13,2,5);k%2?g.rotateX(PI/2):g.rotateZ(PI/2);g.translate(...(k%2?[(k-2)*.36,.045,i*.24]:[i*.24,.045,(k-1)*.36]));st.push(paint(curl(g),0xfff1d6,1))}
 return join(...slab,...st)}
/** Fat moulded star, flat in y. */
function starGeo(){const s=new THREE.Shape(),P=[];for(let i=0;i<10;i++){const a=i/10*TAU+PI/2,r=i%2?.27:.47;P.push([cos(a)*r,sin(a)*r])}
 for(let i=0;i<10;i++){const a=P[(i+9)%10],b=P[i],c=P[(i+1)%10],k=i%2?.12:.3,m=(p,q)=>[p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k],u=m(b,a),w=m(b,c);s[i?'lineTo':'moveTo'](...u);s.quadraticCurveTo(...b,...w)}s.closePath();
 return paint(extrude(s.extractPoints(3).shape.map(v=>[v.x,v.y]),.12,.06,2).rotateX(-PI/2))}   // four points per soft corner: 13 cm of star need no 2,700 triangles, up to 90 fly at once and each is drawn again for its shadow
const confettiGeo=()=>{const g=new THREE.PlaneGeometry(.62,1,1,4).rotateX(-PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,.55*p.getZ(i)**2);g.computeVertexNormals();return paint(g)};
/** A stubby lump of ice with cut faces. */
function iceGeo(){const g=new THREE.CylinderGeometry(.3,.5,.62,6,1),t=new THREE.CylinderGeometry(.1,.3,.24,6,1).translate(0,.43,0),b=new THREE.CylinderGeometry(.5,.36,.2,6,1).translate(0,-.41,0),m=mergeGeometries([g,t,b].map(x=>x.toNonIndexed()));const p=m.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);p.setXYZ(i,x*(1+.16*sin(y*5+z*3))+y*.12,y+.1*x,z*(1+.14*cos(x*6+y*2)))}m.computeVertexNormals();return paint(m)}

const S=27,WHO=26,PX=0,VX=3,Q=6,W=10,AGE=13,LIFE=14,SIZE=15,GY=16,REST=17,SEED=18,YAW=19,WALL=20,CR=21,FLAT=24,GQ=25,qa=new THREE.Quaternion(),va=new V3(),vb=new V3(),col=new THREE.Color();
class Pool{
 constructor(geo,material,max,o){Object.assign(this,{max,n:0,o:{g:12,drag:.4,rest:.4,thick:.1,flat:true,...o}});this.d=new Float32Array(max*S);this.who=new THREE.InstancedBufferAttribute(new Float32Array(max),1).setUsage(THREE.DynamicDrawUsage);geo.setAttribute('aWho',this.who);const m=this.mesh=new THREE.InstancedMesh(geo,material,max);m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(max*3),3);
  for(const a of[m.instanceMatrix,m.instanceColor])a.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;m.castShadow=!o.noShadow;m.receiveShadow=true;m.count=0;m.visible=false}
 add(x,y,z,vx,vy,vz,color,size,life){const i=this.n<this.max?this.n++:Math.random()*this.max|0,d=this.d,k=i*S;d[k+WHO]=eye;d[k]=x;d[k+1]=y;d[k+2]=z;d[k+3]=vx;d[k+4]=vy;d[k+5]=vz;
  qa.set(rand(-1,1),rand(-1,1),rand(-1,1),rand(-1,1)).normalize();d[k+6]=qa.x;d[k+7]=qa.y;d[k+8]=qa.z;d[k+9]=qa.w;const s=min(16,5+hypot(vx,vy,vz)*1.6);d[k+10]=rand(-s,s);d[k+11]=rand(-s,s);d[k+12]=rand(-s,s);
  d[k+AGE]=0;d[k+LIFE]=life;d[k+SIZE]=size;d[k+GY]=-1e4;d[k+GQ]=0;d[k+REST]=0;d[k+SEED]=rand(TAU);d[k+YAW]=rand(PI);d[k+WALL]=1e4;d[k+FLAT]=Math.random()<.5?1:0;
  const v=hypot(vx,vz);if(v>1.5&&G.world?.ray&&!this.o.air){va.set(x,y,z);vb.set(vx/v,0,vz/v);const h=G.world.ray(va,vb,min(6,v*.8));if(h)d[k+WALL]=max(0,h.dist-size*.5)}
  col.setHex(color);d[k+CR]=col.r;d[k+CR+1]=col.g;d[k+CR+2]=col.b;return i}
 update(dt){const d=this.d,o=this.o,M=this.mesh,m=M.instanceMatrix.array,C=M.instanceColor.array,dk=exp(-o.drag*dt);
  for(let i=0;i<this.n;i++){let k=i*S,age=d[k+AGE]+=dt;if(age>=d[k+LIFE]){o.end?.(d,k);if(--this.n>i)d.copyWithin(k,this.n*S,this.n*S+S);i--;continue}
   const s=d[k+SIZE],r=s*o.thick;
   if(!d[k+REST]){d[k+4]-=o.g*dt;d[k+3]*=dk;d[k+4]*=dk;d[k+5]*=dk;if(o.flutter){const a=age*7+d[k+SEED],f=min(1,age*2)*o.flutter*dt;d[k+3]+=sin(a)*f;d[k+5]+=cos(a*.83)*f}
    const sx=d[k+3]*dt,sz=d[k+5]*dt;d[k]+=sx;d[k+1]+=d[k+4]*dt;d[k+2]+=sz;if((d[k+WALL]-=hypot(sx,sz))<0){d[k+3]*=-.35;d[k+5]*=-.35;d[k+WALL]=1e4}
    if(!o.air&&d[k+4]<0){if(!d[k+GQ]){d[k+GQ]=1;d[k+GY]=G.world?.ground?.(d[k],d[k+1]+.3,d[k+2])??(G.world?-1e4:0)}
     if(d[k+1]<d[k+GY]+r){const y=G.world?.ground?.(d[k],d[k+GY]+.5,d[k+2])??d[k+GY];// looked up again: it may have flown past a ledge
      if(y<d[k+GY]-.05)d[k+GY]=y;else{d[k+GY]=y;d[k+1]=y+r;const v=-d[k+4];if(v>1.1&&o.rest>.05){d[k+4]=v*o.rest*rand(.75,1.1);d[k+3]*=.62;d[k+5]*=.62;for(let j=0;j<3;j++)d[k+W+j]=rand(-1,1)*v*2.6;d[k+GQ]=0}else d[k+REST]=1}}}
    // spin
    const x=d[k+6],y=d[k+7],z=d[k+8],w=d[k+9],a=d[k+10]*dt/2,b=d[k+11]*dt/2,c=d[k+12]*dt/2;let X=x+a*w+b*z-c*y,Y=y+b*w+c*x-a*z,Z=z+c*w+a*y-b*x,A=w-a*x-b*y-c*z,l=1/hypot(X,Y,Z,A);d[k+6]=X*l;d[k+7]=Y*l;d[k+8]=Z*l;d[k+9]=A*l}
   else if(o.flat&&d[k+REST]<1.4){d[k+REST]+=dt;// topple over and lie flat
    const f=1-exp(-14*dt),up=d[k+FLAT],h=d[k+YAW],tx=up?sin(h):0,ty=up?0:sin(h),tz=up?cos(h):0,tw=up?0:cos(h),g=d[k+6]*tx+d[k+7]*ty+d[k+8]*tz+d[k+9]*tw<0?-1:1;let X=d[k+6]+(tx*g-d[k+6])*f,Y=d[k+7]+(ty*g-d[k+7])*f,Z=d[k+8]+(tz*g-d[k+8])*f,A=d[k+9]+(tw*g-d[k+9])*f,l=1/hypot(X,Y,Z,A);d[k+6]=X*l;d[k+7]=Y*l;d[k+8]=Z*l;d[k+9]=A*l}
   const left=d[k+LIFE]-age,q=s*min(1,.35+age*11)*(o.swell?1+.12*sin(age*9+d[k+SEED]):1)*(left<.35?o.swell?1+(.35-left)*.9:sqrt(max(0,left)/.35):1),x=d[k+6],y=d[k+7],z=d[k+8],w=d[k+9],j=i*16;
   m[j]=(1-2*(y*y+z*z))*q;m[j+1]=2*(x*y+z*w)*q;m[j+2]=2*(x*z-y*w)*q;m[j+4]=2*(x*y-z*w)*q;m[j+5]=(1-2*(x*x+z*z))*q;m[j+6]=2*(y*z+x*w)*q;m[j+8]=2*(x*z+y*w)*q;m[j+9]=2*(y*z-x*w)*q;m[j+10]=(1-2*(x*x+y*y))*q;m[j+12]=d[k];m[j+13]=d[k+1];m[j+14]=d[k+2];m[j+15]=1;
   C[i*3]=d[k+CR];C[i*3+1]=d[k+CR+1];C[i*3+2]=d[k+CR+2];this.who.array[i]=d[k+WHO]}
  flush(M,this.n,this.who)}}
const sent=(a,n)=>{if(a){a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true}};
function flush(M,n,who){M.count=n;M.visible=n>0;if(!n)return;sent(M.instanceMatrix,n);sent(M.instanceColor,n);sent(who,n)}

// ---- pictures: comic sparks and numbers, all quads in one draw call ----------------------------------------------------
// atlas channels: r = fill, g = hot core / highlight, a = shape with its outline
const QN=420,GW=[];let quads,atlas,actx,qn=0;const A={},CELL={};
function drawAtlas(){const g=actx,X=1024,Y=512;g.clearRect(0,0,X,Y);g.lineJoin='round';g.textBaseline='alphabetic';g.font='132px "Lilita One","Arial Black",sans-serif';
 for(let i=0;i<10;i++){const w=g.measureText(i).width,x=i*102+51-w/2,y=128;GW[i]=(w+7)/160;g.save();g.beginPath();g.rect(i*102,0,102,160);g.clip();g.lineWidth=20;g.strokeStyle='#000';g.fillStyle='#000';for(let k=0;k<=9;k+=3)g.strokeText(i,x,y+k);// thick outline with depth under it
  g.fillStyle='#f00';g.fillText(i,x,y);g.globalCompositeOperation='source-atop';g.save();g.beginPath();g.rect(i*102,0,102,74);g.clip();g.restore();g.restore();CELL[i]=[i*102/X,0,102/X,160/Y]}
 const burst=(cx,cy,n,R,r,seed,rot=0)=>{g.beginPath();for(let i=0;i<n*2;i++){const a=i/(n*2)*TAU+rot+(i%2?0:.09*sin(i*seed)),q=i%2?r:R*(.8+.2*sin(i*seed*1.7+seed));g[i?'lineTo':'moveTo'](cx+cos(a)*q,cy+sin(a)*q)}g.closePath()};
 const layer=(f,lw)=>{g.lineWidth=lw;g.strokeStyle='#000';f();g.stroke();g.fillStyle='#f00';f();g.fill()},cy=290;
 layer(()=>burst(128,cy,9,104,52,2.1),16);g.fillStyle='#ff0';burst(128,cy,9,66,34,2.1);g.fill();// 1: solid pop
 layer(()=>burst(384,cy,9,112,64,2.1),12);g.globalCompositeOperation='destination-out';burst(384,cy,9,70,42,2.1,.2);g.fill();g.globalCompositeOperation='source-over';// 2: hollow
 for(let i=0;i<11;i++){const a=i/11*TAU+.12*sin(i*5),q=92+16*sin(i*3.6),z=.6+.4*sin(i*2.3)**2;g.save();g.translate(640+cos(a)*q,cy+sin(a)*q);g.rotate(a);g.beginPath();g.moveTo(17*z,0);g.quadraticCurveTo(6*z,7*z,-22*z,0);g.quadraticCurveTo(6*z,-7*z,17*z,0);g.closePath();g.lineWidth=6;g.strokeStyle='#000';g.stroke();g.fillStyle='#f00';g.fill();g.restore()}// 3: flecks fly off
 g.lineWidth=26;g.strokeStyle='#000';g.beginPath();g.arc(896,cy,100,0,TAU);g.stroke();g.lineWidth=16;g.strokeStyle='#f00';g.beginPath();g.arc(896,cy,100,0,TAU);g.stroke();// ring
 [0,1,2,3].forEach(i=>CELL['b'+i]=[i*256/X,162/Y,256/X,256/Y]);
 const st=(R,r)=>{g.beginPath();for(let i=0;i<10;i++){const a=i/10*TAU-PI/2,q=i%2?r:R;g[i?'lineTo':'moveTo'](48+cos(a)*q,468+sin(a)*q)}g.closePath()};g.lineWidth=16;g.strokeStyle='#000';st(30,17);g.stroke();g.fillStyle='#f00';g.strokeStyle='#f00';g.lineWidth=5;g.fill();g.stroke();CELL.star=[0,420/Y,96/X,92/Y];
 atlas.needsUpdate=true}
function makeQuads(scene){const c=document.createElement('canvas');c.width=1024;c.height=512;actx=c.getContext('2d');atlas=new THREE.CanvasTexture(c);atlas.flipY=false;atlas.anisotropy=4;drawAtlas();
 try{new FontFace('Lilita One',`url(${new URL('../../fonts/LilitaOne.ttf',import.meta.url)})`).load().then(f=>{document.fonts.add(f);drawAtlas()}).catch(()=>{})}catch{}
 const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,1,0,0,1,1,0,0,1,0],3));g.setIndex([0,1,2,0,2,3]);for(const[n,s]of[['iP',3],['iR',4],['iU',4],['iC',4],['iM',4]]){A[n]=new THREE.InstancedBufferAttribute(new Float32Array(QN*s),s).setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,A[n])}
 const m=new THREE.ShaderMaterial({uniforms:{T:{value:atlas},uEye:eyeUniform},transparent:true,depthWrite:false,vertexShader:`attribute vec3 iP;attribute vec4 iR,iU,iC;attribute vec4 iM;${EYE_GLSL}varying vec2 vU,vQ;varying vec4 vC;varying float vO;
void main(){if(away(iM.w)){gl_Position=vec4(2.,2.,2.,1.);return;}vQ=position.xy;vU=iU.xy+vec2(position.x,1.-position.y)*iU.zw;vC=iC;vO=iM.z;vec2 p=iR.xy+(position.xy-.5)*iR.zw;float s=sin(iM.x),c=cos(iM.x);vec3 P=iP;if(iM.y<.5){vec3 e=cameraPosition-P;float d=length(e);P+=e/max(d,1e-3)*min(.35,d*.3);}vec4 v=viewMatrix*vec4(P,1.);v.xy+=vec2(c*p.x-s*p.y,s*p.x+c*p.y);gl_Position=projectionMatrix*v;if(iM.y>.5)gl_Position.z=-.98*gl_Position.w;else{vec4 n=projectionMatrix*vec4(v.xy,min(v.z+1.1,-.12),1.);gl_Position.z=n.z/n.w*gl_Position.w;}}`,
  fragmentShader:`uniform sampler2D T;varying vec2 vU,vQ;varying vec4 vC;varying float vO;void main(){if(vO>1.5){float r=length(vQ-.5),w=vC.a,d=abs(r-.49+w*.5)-w*.5,q=fwidth(r);float a=1.-smoothstep(-q,q,d);if(a<.02)discard;gl_FragColor=vec4(mix(vC.rgb*1.25,vC.rgb*vec3(.8,.3,.15),smoothstep(-w*.22-q,-w*.22+q,d)*.8),a*.95);}else{vec4 t=texture2D(T,vU);if(t.a<.02)discard;t.rgb/=t.a;vec3 f=vC.rgb*mix(.85,1.3,smoothstep(.2,.75,vQ.y));f=mix(f,vec3(1.4,1.3,1.1),smoothstep(.45,.8,vQ.y)*.22*(1.-vO));f=mix(f,vec3(1.5,1.4,1.05),t.g);
vec3 o=mix(vec3(.022,.017,.03),vC.rgb*vec3(.8,.3,.15),vO);gl_FragColor=vec4(mix(o,f,t.r),t.a*vC.a);}
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
 quads=new THREE.Mesh(g,m);quads.frustumCulled=false;quads.renderOrder=20;quads.visible=false;scene.add(quads)}
/** Queue one picture for this frame. ox, oy = shift in the screen plane (metres). */
function quad(p,cell,ox,oy,w,h,c,alpha,rot,front,hot){if(qn>=QN)return;const i=qn++,u=CELL[cell];A.iP.setXYZ(i,p.x,p.y,p.z);A.iR.setXYZW(i,ox,oy,w,h);A.iU.setXYZW(i,u[0],u[1],u[2],u[3]);A.iC.setXYZW(i,c.r,c.g,c.b,alpha);A.iM.setXYZW(i,rot,front?1:0,hot?+hot:0,eye)}
// sparks: {pos,size,t,life,color,ring}
const sparks=[...Array(28)].map(()=>({on:false,p:new V3(),c:new THREE.Color(),t:0,life:.2,size:1,rot:0,ring:false,delay:0,eye:0}));let si=0;
function spark(p,size,color,life=.2,ring=false,delay=0){const s=sparks[si=(si+1)%sparks.length];s.on=true;s.p.copy(p);s.c.setHex(color);s.t=-delay;s.life=life;s.size=size;s.ring=ring;s.rot=rand(TAU);s.eye=eye}   // the shader pulls it a little toward whoever looks
function drawSparks(dt){for(const s of sparks){if(!s.on)continue;s.t+=dt;if(s.t<0)continue;const t=s.t/s.life;if(t>=1){s.on=false;continue}eye=s.eye;
 if(s.ring){const z=s.size*(.25+.95*easeOut(t));quad(s.p,'b3',0,0,z,z,s.c,.1*(1-t)**1.3+.004,s.rot,false,2)}
 else{const f=t<.34?'b0':t<.66?'b1':'b2',z=s.size*(t<.34?.55+t*1.6:1.05+(t-.34)*.5);quad(s.p,f,0,0,z,z,s.c,1,s.rot+(t<.34?0:.25),false,true)}}eye=0}

// ---- damage numbers: one per target and per person who hits it; every new hit adds up and punches it -------------------------------------------------
const nums=[...Array(30)].map(()=>({v:null,s:null,kind:'',total:0,t:9,punch:0,p:new V3(),head:0,ko:false,rise:0,tilt:0,c:new THREE.Color(),side:1})),NC=new THREE.Color();
const tint=(n)=>n.kind==='burn'?0xff8a2b:n.kind==='poison'?0x9be03c:n.head>0?0xff5236:n.total>=120?0xff8a2b:n.total>=60?0xffc22e:0xfff0cf;
const group=k=>k==='burn'||k==='poison'?k:'';
function number(e,s){if(G.settings?.numbers===false)return;const k=group(e.kind),z=!!e.v.horde;if(z&&k)return;let n=null;for(const q of nums)if(q.v===e.v&&q.s===s&&q.kind===k&&q.t<.85&&!q.ko){n=q;break}
 if(!n){if(z){let c=0,old=null;for(const q of nums)if(q.s===s&&q.v?.horde&&q.t<.9){c++;if(!old||q.t>old.t)old=q}if(c>=4)n=old}n||=nums.reduce((a,b)=>a.t>b.t?a:b);n.v=e.v;n.s=s;n.kind=k;n.total=0;n.head=0;n.ko=false;n.rise=0;n.punch=0;n.side=k==='burn'?-1:k==='poison'?-1:1;n.p.copy(e.v.pos)}
 n.total+=e.dmg;n.t=0;n.punch=min(1.25,max(n.punch,.45)+clamp(e.dmg/70,.12,.8));n.tilt=rand(-.12,.12);if(e.head)n.head=.9;if(e.killed)n.ko=true}
function drawNumbers(dt){for(const n of nums){const z=n.v?.horde?.62:1,end=(n.ko?1.15:.95)*z;if(n.t>=end+.25){n.v=null;continue}n.t+=dt;n.punch=max(0,n.punch-dt*6.5);n.head-=dt*.4;const v=n.v,s0=n.s;if(!v||!s0?.on)continue;const cam=s0.camera,P=cam.projectionMatrix.elements[5]*sqrt(s0.view.h);eye=G.seats.length>1?s0.i+1:0;   // a small view gets bigger digits
 if(!n.ko&&v.alive)n.p.copy(v.pos);n.rise+=dt*(n.ko?.55:.12);va.copy(n.p);va.y+=(v.height||1.65)*(n.kind?.55:.98);
 const d=max(1.2,va.distanceTo(cam.position)),out=clamp((n.t-end)/.25,0,1),big=(n.kind?.62:1+min(.25,n.total/500)+(n.ko?.15:0))*z,h=.135*d/P*(d>9?(9/d)**.28:1)*big*(1+.5*n.punch*n.punch)*(1-out*.75);
 const s=String(max(1,Math.round(n.total)));NC.setHex(tint(n));let w=0;for(const c of s)w+=GW[c]*h;const hd=n.head>0&&!n.kind,sw=hd?h*.62:0;
 const ox=n.side*(.4*(v.scale||1)+d*.012+(w+sw)*.5),oy=n.rise+out*h*.8,al=1-out*out;let x=ox-(w+sw)/2;
 if(hd){col.setHex(0xffc22e);quad(va,'star',x+sw*.42,oy-h*.02,h*.72,h*.69,col,al,n.tilt,true);x+=sw}
 for(const c of s){const g=GW[c]*h;quad(va,c,x+g/2,oy,h*102/160,h,NC,al,n.tilt,true);x+=g}}eye=0}

// ---- fire, ice and poison on bodies --------------------------------------------------------------------------------------
let iceW,flameW,fluff,patch,button,starP,conf,shard,bubble,ice,flame,fT={value:0};const FN=170,IN=170,rec=new Map(),mt=new THREE.Matrix4(),mw=new THREE.Matrix4(),sc=new V3(),E=new THREE.Euler();
// ice lumps: [on head, x, y, z, lean x, lean z, size] in the frame of the body or the head
const CRUST=[[0,.27,.36,-.02,.1,-1,.27],[0,-.28,.35,.02,-.1,1,.3],[0,.17,.26,-.25,-1.1,-.4,.2],[0,-.13,.1,-.31,-1.4,.3,.24],[0,.12,-.03,-.29,-1.6,-.3,.19],[0,-.25,.05,.15,.7,1.2,.26],[0,.28,.06,.12,.6,-1.2,.25],[0,.05,.25,.3,1.3,0,.28],[0,-.16,-.12,-.2,-2,.5,.2],[0,.24,-.31,-.2,.3,-.5,.3],[0,-.22,-.32,-.22,-.4,.4,.33],[0,.02,-.35,-.3,-.6,0,.25],[0,.3,-.3,.1,.2,-.9,.3],[0,-.32,-.3,.08,.1,.9,.27],[0,0,-.3,.24,.6,.1,.33],[1,.2,.55,.05,.2,-.5,.25],[1,-.13,.62,.02,.1,.3,.31],[1,.02,.55,-.21,-.7,0,.2],[1,-.33,.36,.06,.1,1.2,.22],[1,.3,.16,.12,.6,-1.5,.2]].map(([h,x,y,z,a,b,s],i)=>({h,s,at:i/20,m:new THREE.Matrix4().compose(new V3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(a,i*2.1,b)),new V3(1,1,1))}));
const parts=a=>{const p=a.puppet;return p?.parts||p?.rig?.parts||p?.model?.parts||null};
/** World matrix of the body (or head), live from the puppet, or a guess from the actor. */
function frame(a,head){const o=parts(a)?.[head?'head':'body'];if(o){o.updateWorldMatrix(true,false);return mw.copy(o.matrixWorld)}const s=a.scale||1;return mw.compose(va.set(a.pos.x,a.pos.y+(head?.95:.4)*s,a.pos.z),qa.setFromEuler(E.set(0,a.yaw,0)),sc.setScalar(s))}
const R=a=>{let r=rec.get(a);if(!r)rec.set(a,r={budget:10,ice:0,bub:0,ember:0,breath:0,seen:0});return r};
function stepStatus(dt){let ni=0,nf=0;const t=G.time,many=G.seats.length>1;
 for(const a of G.actors){const r=R(a);r.budget=min(12,r.budget+dt*45);r.seen=t;const st=a.status||{},seat=seatOf(a),in_=!!seat&&!seat.rig?.third,own=in_&&!many,far=eyeDist(a.pos);eye=in_&&many?-seat.i-1:0;   // nobody has their own crust or flames in front of their nose
  const f=a.alive&&(st.frost>0||st.frostT>0)?clamp(.2+(st.frost||0),0,1):0;   // every layer of ice shows: half a crust, three quarters, all over
  if(!f&&r.ice>.3){shatter(a,own?.3:1);r.ice=0}r.ice=f?min(f,r.ice+dt*3.2):0;
  if(r.ice>0&&!own&&ni<IN){for(const c of CRUST){const g=clamp((r.ice-c.at*.75)/.25,0,1);if(g<=0||((far>30||a.horde)&&c.at>(a.horde?.3:.6)))continue;const s=c.s*easeOutBack(g);mt.multiplyMatrices(frame(a,c.h),c.m).scale(sc.set(s,s*1.05,s));if(ni<IN){iceW.array[ni]=eye;ice.setMatrixAt(ni++,mt)}}
   if((r.breath-=dt)<0){r.breath=rand(.25,.5);va.setFromMatrixPosition(frame(a,1));pt({pos:va,n:2,colors:[0xeafaff,0xc4ecff],kind:'puff',size:.1,size2:.34,speed:.5,spread:1,life:.8,gravity:-.4,drag:2,jitter:.3})}}
  if(a.alive&&st.burn>0&&!own){const s=a.scale||1,n=far>30?a.horde?3:8:a.horde?7:20;for(let k=0;k<n&&nf<FN;k++){const q=t*(1.7+.5*sin(k*7))+k*.377,ph=q%1,c=Math.floor(q),h=sin(c*127.1+k*311.7+a.id*17)*43758.5,u=h-Math.floor(h),an=u*TAU*3,y=.1+((u*7)%1)*1.3,rr=y>.95?.4-.35*max(0,y-1.15):.36;
    const z=(.24+.2*((u*13)%1))*sin(PI*min(1,ph*1.15+.02))**.65*s*(y>1.05?1.3:1);if(z<=.01)continue;const lift=ph*ph*.55;va.set(a.pos.x+cos(an)*rr*s-a.vel.x*ph*.045,a.pos.y+(y+lift)*s,a.pos.z+sin(an)*rr*s-a.vel.z*ph*.045);
    qa.setFromEuler(E.set(-a.vel.z*.04+sin(an)*.25,an,a.vel.x*.04-cos(an)*.25));mt.compose(va,qa,sc.set(z,z*1.5,z));flame.instanceColor.setXYZ(nf,ph,u,0);flameW.array[nf]=eye;flame.setMatrixAt(nf++,mt)}
   if((r.ember-=dt)<0){r.ember=a.horde?.4:.09;va.set(a.pos.x,a.pos.y+1.15*s,a.pos.z);pt({pos:va,n:1,colors:[0xffb03a,0xff7a2a],kind:'spark',size:.035,size2:.01,speed:1.6,dir:UP,spread:.6,life:.6,gravity:-1.5,drag:1,jitter:.35,glow:3});if(Math.random()<.35)pt({pos:va.setY(va.y+.5*s),n:1,colors:[0x9a8d8c,0xb5a7a2],kind:'puff',size:.1,size2:.4,speed:1.2,dir:UP,spread:.3,life:.9,gravity:-1.2,drag:1,jitter:.2})}}
  if(a.alive&&st.poison>0&&!own&&(r.bub-=dt)<0){r.bub=rand(.02,.06)*(far>30?2:1)*(a.horde?5:1);const s=a.scale||1,an=rand(TAU),y=rand(.25,1.4),q=y>.95?.43-.3*max(0,y-1.15):.4;bubble.add(a.pos.x+cos(an)*q*s,a.pos.y+y*s,a.pos.z+sin(an)*q*s,cos(an)*.35+a.vel.x*.5,rand(.2,.5),sin(an)*.35+a.vel.z*.5,pick([0x6fc91c,0x55b416,0x9be03c]),rand(.08,.23)*s,rand(.55,1.05))}}
 if(rec.size>G.actors.length)for(const[a,r]of rec)if(r.seen!==t)rec.delete(a);
 eye=0;flush(ice,ni,iceW);flush(flame,nf,flameW)}
function shatter(a,k=1){const s=a.scale||1;for(let i=0;i<16*k;i++){const an=rand(TAU),y=rand(.2,1.5);shard.add(a.pos.x+cos(an)*.32*s,a.pos.y+y*s,a.pos.z+sin(an)*.32*s,cos(an)*rand(1.5,4)+a.vel.x*.4,rand(1,4.5),sin(an)*rand(1.5,4)+a.vel.z*.4,pick([0xbfeaff,0xe6f8ff,0x9fdcff]),rand(.08,.2)*s,rand(1.2,2.2))}
 va.set(a.pos.x,a.pos.y+.9*s,a.pos.z);pt({pos:va,n:10*k|0,colors:[0xf2fcff,0xc9efff],kind:'puff',size:.2,size2:.6,speed:2.2,spread:1,life:.55,drag:4,jitter:.3})}
const UP=new V3(0,1,0);
/** Middle of a toy into `from`, and whose eyes to spare (sets eye; the caller puts it back to 0). me = the only person at the screen, looking out of this very body. */
function center(v,up=.9){const vs=seatOf(v),inside=!!vs&&!vs.rig?.third,me=inside&&G.seats.length<2;from.set(v.pos.x,v.pos.y+up*(v.scale||1),v.pos.z);if(inside&&!me)eye=-vs.i-1;return me}
/** Ice all over: the crust snaps shut, splinters jump off, cold air rolls down. */
function onFrozen({v}){if(!v?.pos||eyeDist(v.pos)>70)return;const me=center(v),s=v.scale||1,r=R(v);r.ice=max(r.ice,.8);
 for(let i=0,n=me?4:v.horde?6:12;i<n;i++){const an=rand(TAU),y=rand(-.6,.7)*s;shard.add(from.x+cos(an)*.4*s,from.y+y,from.z+sin(an)*.4*s,cos(an)*rand(1,2.6)+v.vel.x*.3,rand(.8,2.8),sin(an)*rand(1,2.6)+v.vel.z*.3,pick([0xe6f8ff,0xbfeaff,0xffffff]),rand(.05,.13)*s,rand(.7,1.3))}
 if(!me){spark(from,1.15*s,0xbfeaff,.2,true);pt({pos:from,n:v.horde?4:9,colors:[0xf2fcff,0xd3f2ff],kind:'puff',size:.24*s,size2:.7*s,speed:1.6,spread:1,life:.9,gravity:1.2,drag:3,jitter:.4*s})}eye=0}
/** The elements meet on a body: fire on ice = a white cloud of steam and a shower of melt water, lightning on ice = it bursts. */
function onReact(e){const v=e.v;if(!v?.pos||eyeDist(v.pos)>90)return;const me=center(v),s=v.scale||1,r=R(v),k=me?.35:v.horde?.6:1;
 if(e.kind==='shatter'){shatter(v,me?.4:v.horde?.8:1.7);pt({pos:from,n:12*k|0,colors:[0xe8f6ff,0xa9dcff,0xfff3b0],kind:'spark',size:.06,size2:.01,speed:9,spread:1,life:.28,drag:4,glow:3});if(!me){spark(from,1.35*s,0xd3f2ff,.24);spark(from,2.1*s,0x8fdcff,.34,true,.04)}}
 else{pt({pos:from,n:Math.ceil(16*k),colors:[0xffffff,0xf3f7f9,0xe0eaee],kind:'puff',size:.26*s,size2:1.05*s,speed:2.4,dir:UP,spread:.85,life:1.15,gravity:-1.7,drag:2.4,jitter:.42*s});pt({pos:from,n:10*k|0,colors:[0xaee4ff,0xd8f3ff],kind:'drop',size:.05,size2:.02,speed:3.2,spread:1,life:.55,gravity:9,jitter:.35*s})}   // no ring: steam is soft
 r.ice=0;eye=0}
/** Body on body: the stuffing gets pressed out where they touch. The damage has its own hit; this is the bump itself. kind slide | dash | stomp */
function onBump(e){const v=e.v;if(!v?.pos||eyeDist(v.pos)>60)return;const me=center(v,e.kind==='stomp'?1.5:.7),s=v.scale||1,w=clamp((e.speed||12)/18,.5,1.4);if(e.pos)from.copy(e.pos);if(me){eye=0;return}
 dv.set(0,.35,0);if(e.a?.vel&&e.kind!=='stomp'){const l=hypot(e.a.vel.x,e.a.vel.z)||1;dv.x=e.a.vel.x/l*.5;dv.z=e.a.vel.z/l*.5}
 if(!(v.horde&&G.fx.goo))fling(fluff,2+3*w|0,STUFF,.08,.16,2.4+1.6*w,1.6,1,2,.2*s);pt({pos:from,n:5+5*w|0,colors:STUFF,kind:'puff',size:.16*s,size2:.55*s,speed:2.2+1.5*w,dir:dv,spread:1,life:.45,gravity:-.3,drag:5,jitter:.2*s});
 spark(from,(.8+.45*w)*s,0xfff1d6,.24,true);if(e.kind==='stomp')headStars(from,0,5);eye=0}
/** Steel on a shield or on steel: a hard white flash and a fan of sparks, back at the one who struck. */
function onClang(e){if(!e.melee||!e.pos)return;const d=eyeDist(e.pos);if(d>50)return;from.copy(e.pos);const b=e.by?.pos,l=b?hypot(b.x-from.x,b.z-from.z)||1:1;dv.set(b?(b.x-from.x)/l*.7:0,.5,b?(b.z-from.z)/l*.7:0);const k=e.guard?.6:1;
 spark(from,.62*k,0xffffff,.13);spark(from,.95*k,0xffe2a0,.2,true);pt({pos:from,n:16*k|0,colors:[0xffffff,0xffe2a0,0xffb63a],kind:'spark',size:.04,size2:.008,speed:8.5,dir:dv,spread:.65,life:.34,gravity:7,drag:2,glow:3.2})}

// ---- throwing bits -------------------------------------------------------------------------------------------------------
const from=new V3(),dv=new V3(),near=eyeDist;
/** n bits out of `from`, thrown along dv (length = share of aimed speed) with a random fan. */
function fling(pool,n,colors,s0,s1,speed,up,l0,l1,jit=.08){if(n>3)n=max(3,Math.round(n*share()));for(let i=0;i<n;i++){const u=rand(-1,1),a=rand(TAU),q=sqrt(1-u*u),v=speed*rand(.45,1.15);pool.add(from.x+q*cos(a)*jit,from.y+u*jit,from.z+q*sin(a)*jit,(dv.x+q*cos(a)*.75)*v,(dv.y+u*.5)*v+up*rand(.6,1.2),(dv.z+q*sin(a)*.75)*v,pick(colors),rand(s0,s1),rand(l0,l1))}}
const light=(c,k)=>col.setHex(c).lerp(NC.setHex(0xffffff),k).getHex(),shades=new Map();
/** A colour with a lighter and a deeper sister, cached. */
const shade=c=>{let s=shades.get(c);if(!s)shades.set(c,s=[c,c,light(c,.4),col.setHex(c).multiplyScalar(.62).getHex()]);return s};
const skins=new Map(),skin=v=>{const l=v.look,wild=!!l?.coat,k=v.char+v.team+(l?wild?l.coat+l.coat2:l.skin+l.hairColor:'');let s=skins.get(k);if(!s){const f=l?[hexOf(l,'skin'),hexOf(l,wild?'coat2':'hairColor')]:FUR[v.char]||FUR.Bear;skins.set(k,s={fur:[f[0],f[0],f[1]],felt:[f[0],v.team,v.team,f[1]],btn:[v.team,v.team,0xffb52e,0xfff1d6]})}return s};
function onHit(e){const v=e.v;if(!v?.pos)return;const kind=e.kind||'',dot=kind==='burn'||kind==='poison'||kind==='frost',by=e.a&&e.a!==v?seatOf(e.a):null;if(by&&e.dmg>0)number(e,by);
 if(e.killed||v.horde&&G.fx.goo)return;// the knockout does the rest; zombies answer in fx/goo.js
 const r=R(v),c=skin(v),vs=seatOf(v),inside=!!vs&&!vs.rig?.third,s=v.scale||1,pw=clamp((e.dmg||8)/45,.2,1.7);from.copy(e.pos||v.pos);if(!e.pos)from.y+=.9*s;
 const far=near(from),me=inside&&G.seats.length<2;if(far>70)return;if(inside&&!me)eye=-vs.i-1;
 try{if(kind==='poison'){if(!me)for(let i=0;i<4;i++)bubble.add(from.x+rand(-.3,.3)*s,from.y+rand(-.3,.4)*s,from.z+rand(-.3,.3)*s,rand(-.6,.6),rand(.4,1),rand(-.6,.6),0x9be03c,rand(.08,.2),rand(.4,.8));return}
 if(dot){if(!me)pt({pos:from,n:2,colors:[0xffa03a,0xff7a2a],kind:'spark',glow:2.5,size:.04,size2:.01,speed:2.4,dir:UP,spread:.6,life:.45,gravity:2,drag:1,jitter:.3});return}
 if(e.dir)dv.copy(e.dir);else dv.set(0,0,0);
 // out of the hole: back at the shooter so they see it, some torn through the other side by heavy hits
 dv.multiplyScalar(e.melee?.75:-.55);dv.y+=.15;
 if(inside){if(r.budget>3){r.budget-=4;const q=eye;eye=me?0:vs.i+1;vb2.copy(from);from.addScaledVector(dv,.5);fling(fluff,2,STUFF,.05,.09,2,1.2,.8,1.3,.15);from.copy(vb2);eye=q}if(me)return}
 const lod=far>32?.5:1,n=min(r.budget,(1.4+4.2*pw+(e.melee?3:0))*lod);r.budget-=n;
 fling(fluff,Math.round(n*.62),STUFF,.09,.15+.06*pw,2.6+1.6*pw,1.8,1.6,3);fling(fluff,Math.round(n*.45),c.fur,.05,.095,3.2+1.4*pw,1.6,1.2,2.4);
 if(Math.random()<.22+pw*.5&&n>1)fling(patch,pw>.9?2:1,c.felt,.11,.18,3+pw,2.2,2.5,4);if(Math.random()<pw*.3&&n>1)fling(button,1,c.btn,.09,.12,3.4+pw,2.6,3,5);
 if(n>.8){spark(from,(e.head?.62:.34+.3*pw)*(1+min(.7,far*.022)),e.head?0xffd23c:e.melee?0xfff0c8:0xffb63a,e.head?.24:.17);
  pt({pos:from,n:2+3*pw|0,colors:STUFF,kind:'puff',size:.09,size2:.3+.14*pw,speed:1.5+pw,dir:dv,spread:.7,life:.4,gravity:-.3,drag:5});pt({pos:from,n:3+3*pw|0,colors:[0xfff2c0,0xffc53a],kind:'spark',size:.045,size2:.01,speed:6+3*pw,dir:dv,spread:.75,life:.2,drag:5,glow:2.6})}
 if(e.head&&n>.5)headStars(from,far)
 if(e.melee){spark(from,.9*s,0xfff1d6,.26,true)}}finally{eye=0}}
const vb2=new V3();
/** Headshot: a ring of fat gold stars thrown out flat to the viewer. */
function headStars(p,far=0,n=7){const cam=eyeNear(p);if(!cam)return;const X=vR.setFromMatrixColumn(cam.matrixWorld,0),Y=vY.setFromMatrixColumn(cam.matrixWorld,1),o=rand(TAU);for(let i=0;i<n;i++){const a=o+i/n*TAU,v=rand(3.4,4.8),x=cos(a)*v,y=sin(a)*v;starP.add(p.x+X.x*cos(a)*.15,p.y+.1+Y.y*sin(a)*.15,p.z+X.z*cos(a)*.15,X.x*x+Y.x*y,X.y*x+Y.y*y+2.2,X.z*x+Y.z*y,pick(GOLD),rand(.13,.2)*(1+min(.6,far*.015)),rand(.9,1.5))}
 spark(p,1.15,0xffc93a,.3,true)}
const vR=new V3(),vY=new V3();
function onKO(e){const v=e.v;if(!v?.pos)return;const s=v.scale||1,c=skin(v),k=shade(e.a?.team??0xffb52e),vs=seatOf(v),inside=!!vs&&!vs.rig?.third,me=inside&&G.seats.length<2;R(v).budget=0;if(R(v).ice>.2){shatter(v,v.horde?.5:1);R(v).ice=0}if(v.horde&&G.fx.goo)return;
 from.set(v.pos.x,v.pos.y+.9*s,v.pos.z);if(e.head&&e.pos)from.lerp(e.pos,.6);const far=near(from),lod=far>45?.45:1;if(e.dir)dv.copy(e.dir).multiplyScalar(.45);else dv.set(0,0,0);dv.y+=.2;const z=.35*s;
 fling(fluff,30*lod|0,STUFF,.14*s,.36*s,5.2,3,2.6,5,z);fling(fluff,12*lod|0,c.fur,.09*s,.17*s,5.6,3,2,3.6,z);fling(patch,9*lod|0,c.felt,.17*s,.29*s,5.4,3.6,4,7,z);fling(button,6*lod|0,c.btn,.12*s,.17*s,5.8,4,4.5,7,z);fling(button,2,[0x17151a],.13*s,.15*s,4.6,4.8,5,7,z);// the last two are its eyes
 fling(starP,(e.head?11:6)*lod|0,GOLD,.15,.24,6,3.6,1.8,3,z);dv.multiplyScalar(.5);fling(conf,(me?40:70)*lod|0,[...k,...k,0xfff1d6,0xffc53a],.075,.125,8.5,5.4,2.8,4.6,z);
 if(!me){const q=1+min(.8,far*.022);if(inside)eye=-vs.i-1;spark(from,1.65*s*q,e.head?0xffd23c:0xffb63a,.26);spark(from,2.3*s*q,k[0],.3,true,.05);if(e.head)headStars(from,far,8);eye=0}
 pt({pos:from,n:22*lod|0,colors:STUFF,kind:'puff',size:.28*s,size2:.95*s,speed:4.2,spread:1,life:.75,gravity:-.5,drag:5,jitter:.3*s});pt({pos:from,n:14*lod|0,colors:[0xfff2c0,k[2],k[0]],kind:'spark',size:.08,size2:.01,speed:12,spread:1,life:.32,drag:4,glow:2.8})}
/** The soft second pop when the tumbling body gives up. pos = middle of the body (default: the actor). */
export function pop(a,pos){if(!a||!fluff)return;const p=pos||a.puppet?.center,s=a.scale||1,c=skin(a);if(p)from.copy(p);else from.set(a.pos.x,a.pos.y+.4*s,a.pos.z);const far=near(from),n=far>40?.5:1;dv.set(0,.25,0);const z=.3*s;
 fling(fluff,20*n|0,STUFF,.14*s,.32*s,3.4,2.6,2,3.8,z);fling(fluff,8*n|0,c.fur,.09*s,.16*s,3.6,2.6,1.6,3,z);fling(patch,5*n|0,c.felt,.16*s,.26*s,3.6,3,3,5,z);fling(button,2,c.btn,.12*s,.16*s,3.6,3.4,3,5,z);spark(from,1.3*s,0xfff1d6,.3,true)
}
export function toss(kind,p,v,{color=0xffffff,size=.12,life=3}={}){({fluff,patch,button,star:starP,confetti:conf,shard})[kind]?.add(p.x,p.y,p.z,v.x,v.y,v.z,color,size,life)}
export function clear(){for(const p of[fluff,patch,button,starP,conf,shard,bubble])if(p)p.n=0;for(const s of sparks)s.on=false;for(const n of nums){n.v=n.s=null;n.t=9}rec.clear()}

export function init(scene){
 const soft=ownColor(new THREE.MeshStandardMaterial({color:0xffffff,roughness:1}),`float fz;{vec3 q=vBP*9.;q+=1.3*sin(q.yzx*1.7+vec3(0.,2.,4.));fz=.5+.5*sin(q.x*5.+3.*sin(q.y*1.3))*sin(q.y*4.+3.*sin(q.z*1.2)+1.);float px=abs(dFdx(vViewPosition.x));float e=(1.-smoothstep(.004,.014,px))*(.08+.36*fz);if(dot(normalize(vNormal),normalize(vViewPosition))<e)discard;diffuseColor.rgb*=(.86+.2*fz)*(.8+.3*smoothstep(.1,.45,length(vBP)));}`);
 const sb=soft.onBeforeCompile;soft.onBeforeCompile=x=>{sb(x);x.fragmentShader=x.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n{float f=1.-saturate(dot(normal,geometryViewDir));reflectedLight.indirectDiffuse*=1.35+f*1.1;reflectedLight.directDiffuse*=1.+f*.5;}')};// light glows through cotton
 const felt=ownColor(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.95}),`diffuseColor.rgb*=.9+.14*sin(vBP.x*70.+4.*sin(vBP.z*31.))*sin(vBP.z*66.+4.*sin(vBP.x*27.));`),shiny=ownColor(new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.3,clearcoat:.7,clearcoatRoughness:.2}),'totalEmissiveRadiance+=diffuseColor.rgb*.1;'),paper=ownColor(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.45,side:THREE.DoubleSide}),'totalEmissiveRadiance+=diffuseColor.rgb*.3;');
 const icy=ownColor(new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.12,clearcoat:1,clearcoatRoughness:.08,flatShading:true,transparent:true,opacity:.88,emissive:0x2a7fb8,emissiveIntensity:.28}),'  ');
 fluff=new Pool(fluffGeo(),soft,200,{g:7.5,drag:2.1,rest:.22,thick:.32,flat:false});patch=new Pool(patchGeo(),felt,90,{g:9,drag:1.7,rest:.12,thick:.06,flutter:5});button=new Pool(buttonGeo(),shiny,70,{g:15.7,drag:.15,rest:.52,thick:.1});starP=new Pool(starGeo(),shiny,90,{g:13,drag:.7,rest:.5,thick:.13});
 conf=new Pool(confettiGeo(),paper,340,{g:5,drag:2.6,rest:0,thick:.06,flutter:9,noShadow:true});shard=new Pool(iceGeo(),icy,90,{g:14,drag:.3,rest:.35,thick:.3,flat:false});
 const bm=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.08,clearcoat:1,transparent:true,opacity:.95,depthWrite:false});bm.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`float fr=1.-saturate(dot(normal,normalize(vViewPosition)));outgoingLight+=diffuseColor.rgb*(.12+.3*fr);diffuseColor.a*=.5+.5*fr+.6*smoothstep(.9,.97,dot(normal,normalize(vec3(-.4,.6,.7))));\n#include <opaque_fragment>`)};
 bubble=new Pool(new THREE.SphereGeometry(.5,16,12),eyeMask(bm),120,{g:-1.6,drag:2.4,air:true,swell:true,noShadow:true,end:(d,k)=>{if(Math.random()<.5)pt({pos:va.set(d[k],d[k+1],d[k+2]),n:3,colors:[0x9be03c,0xc3ee5a],kind:'drop',size:.04,size2:.015,speed:1.3,spread:1,life:.3,gravity:6})}});
 const wh=(g,n)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(n),1).setUsage(THREE.DynamicDrawUsage);g.setAttribute('aWho',a);return a},ig=shard.mesh.geometry.clone();iceW=wh(ig,IN);ice=new THREE.InstancedMesh(ig,icy,IN);ice.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(IN*3),3);for(let i=0;i<IN;i++){col.setHex([0x9fdcff,0xd8f3ff,0x7fcdfa][i%3]);col.toArray(ice.instanceColor.array,i*3)}
 // flames: moulded teardrops that lick; the instance colour carries (phase, random)
 const fg=lathe([[0,-.16],[.16,-.13],[.27,-.02],[.29,.12],[.23,.32],[.13,.52],[.05,.7],[0,.8]],14),fm=new THREE.ShaderMaterial({uniforms:{t:fT,uEye:eyeUniform},transparent:true,vertexShader:`uniform float t;attribute float aWho;${EYE_GLSL}varying float vy,vf,vp;void main(){if(away(aWho)){gl_Position=vec4(2.,2.,2.,1.);return;}vec3 p=position;float h=smoothstep(-.1,.8,p.y),s=instanceColor.y*40.;p.x+=h*h*.2*sin(t*13.+s-p.y*5.);p.z+=h*h*.2*cos(t*11.+s*1.7-p.y*4.);vy=h;vp=instanceColor.x;vec4 v=modelViewMatrix*instanceMatrix*vec4(p,1.);vec3 n=normalize(mat3(modelViewMatrix*instanceMatrix)*normal);vf=max(0.,dot(n,normalize(-v.xyz)));gl_Position=projectionMatrix*v;}`,
  fragmentShader:`varying float vy,vf,vp;void main(){float k=vf*1.25-vy*.75-vp*.35;vec3 c=mix(vec3(.8,.05,.012),vec3(1.25,.2,.015),smoothstep(-.35,.12,k));c=mix(c,vec3(1.6,.6,.04),smoothstep(.15,.45,k));c=mix(c,vec3(1.9,1.25,.35),smoothstep(.68,1.05,k));gl_FragColor=vec4(c,.96*smoothstep(1.,.75,vp)*smoothstep(.0,.25,vf+.12));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
 flameW=wh(fg,FN);flame=new THREE.InstancedMesh(fg,fm,FN);flame.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(FN*3),3);
 for(const m of[ice,flame]){m.frustumCulled=false;m.count=0;m.visible=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage)}ice.castShadow=true;flame.renderOrder=3;bubble.mesh.renderOrder=4;
 for(const p of[fluff,patch,button,starP,conf,shard,bubble])scene.add(p.mesh);scene.add(ice,flame);makeQuads(scene);
 bus.on('hit',onHit);bus.on('ko',onKO);bus.on('frozen',onFrozen);bus.on('react',onReact);bus.on('bump',onBump);bus.on('block',onClang);bus.on('menu',clear);bus.on('levelready',warm);
 bus.on('pop',e=>{let a=e.a,b=1e9;if(!a)for(const v of G.actors){const d=(v.puppet?.center||v.pos).distanceToSquared(e.pos);if(d<b){b=d;a=v}}pop(a,e.pos)})}
/** Show one empty copy of everything behind the loading screen, so no effect stutters the first time it is seen. */
function warm(){clear();for(const m of[fluff,patch,button,starP,conf,shard,bubble].map(p=>p.mesh).concat(ice,flame)){m.instanceMatrix.array.fill(0,0,16);m.instanceMatrix.needsUpdate=true;m.count=1;m.visible=true}A.iR.setXYZW(0,0,0,0,0);A.iR.needsUpdate=true;quads.geometry.instanceCount=1;quads.visible=true}
export function update(dt){if(!fluff)return;fT.value=(fT.value+dt)%1000;for(const p of[fluff,patch,button,starP,conf,shard,bubble])if(p.n||p.mesh.visible)p.update(dt);stepStatus(dt);
 qn=0;if(G.camera){drawSparks(dt);drawNumbers(dt)}quads.geometry.instanceCount=qn;quads.visible=qn>0;if(qn)for(const k in A)sent(A[k],qn)}
