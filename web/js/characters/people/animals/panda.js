// The panda's head: wide and low, all the weight in the cheeks, big sewn eye patches that droop outward, a small milk-white muzzle and round dark ears.
import {THREE,bake} from '../../../kit.js';import {hexOf} from '../../look.js';import {plushSkull,skullSkin,fuzz,puff,dyed,markings,seamCrease,stitches,noseOf,lip,face,skins} from '../head.js';import {sin,cos,abs,min,max,sqrt,pow,hypot,PI,TAU,spin,step,bell,blend,tone,put} from '../sculpt.js';
// muzzle: middle height, half width, half height, how deep it sits, how far it comes out; nose and mouth on it
const MUZZLE={short:{y:.178,w:.122,h:.09,z:-.262,d:.098,ny:.232,my:.155},big:{y:.176,w:.158,h:.112,z:-.25,d:.142,ny:.246,my:.146},flat:{y:.174,w:.142,h:.086,z:-.272,d:.056,ny:.226,my:.152}},
 EARS={round:{r:1.06,x:.262,y:.515,tilt:.55},small:{r:.74,x:.24,y:.53,tilt:.5},big:{r:1.36,x:.272,y:.52,tilt:.6}},
 W=.362,D=.318,T=.322,B=.3,CY=.278,M=2.08,MB=2.7,EX=.146,EY=.322,
 wide=y=>{const t=y>=CY?(y-CY)/T:(CY-y)/B,n=y>=CY?M:MB;return pow(max(0,1-pow(min(1,t),n)),1/n)},
 // two dumpling cheeks swell out of the same skin, no seam
 cheek=(x,y)=>.05*bell(abs(x)-.196,.1)*bell(y-.142,.088);
export default {build(look,k,parts){const Z=MUZZLE[look.muzzle]||MUZZLE.short,E=EARS[look.ears]||EARS.round,c=hexOf(look,'coat'),c2=hexOf(look,'coat2'),plain=look.marks==='none',mc=look.marks==='belly'?c2:/snow|cream/.test(look.coat)?c:blend(c,0xfffaf0,.55),K=skins(c),km=skins(mc),hc=hexOf(look,'hairColor'),F=new THREE.Group(),S=plushSkull(look,k,{W,D,T,B,cy:CY,m:M,mb:MB,ex:EX,ey:EY,my:Z.my,ny:Z.ny,er:.037});
 // the front of this face as a formula: skull, cheeks, muzzle. Everything worn on it asks here
 const front=(X,Y)=>{const x=X/k,y=Y/k,w=max(.12,wide(y)),u=min(.985,abs(x)/(W*w)),q=1-(x/Z.w)**2-((y-Z.y)/Z.h)**2;return k*min(-D*w*sqrt(1-u*u)-cheek(x,y),q>0?Z.z-Z.d*sqrt(q):0)};
 S.at=(x,y,o=0)=>{const z=front(x,y);if(!o)return[x,y,z];const e=.004*k,a=(front(x+e,y)-front(x-e,y))/(2*e),b=(front(x,y+e)-front(x,y-e))/(2*e),l=hypot(a,b,1);return[x+a/l*o,y+b/l*o,z-o/l]};
 // patches: an egg on each eye, low end outward
 const px=EX*1.13,py=EY-.03,pa=.083,ph=.121,pr=.56,cr=cos(pr),sr=sin(pr),egg=(x,y)=>{const u=(x-px)*cr+(y-py)*sr,v=(y-py)*cr-(x-px)*sr;return 1-(u/(pa*(1-.9*v)))**2-(v/ph)**2},one=look.marks==='patch',eyes=look.marks==='mask'||one;
 const field=eyes?(x,y,z)=>z>0?-1:egg(one?x/k:abs(x)/k,y/k):markings(look,S);
 dyed(F,skullSkin(S,{warp:p=>{if(p[2]<0){const q=sqrt(max(0,-p[2]/(D*k)));p[2]-=k*cheek(p[0]/k,p[1]/k)*min(1,q*1.6)}return p}}),look,field,(q=>(x,y,z)=>q(x,y,z)*(y>S.cy?.35:.8))(seamCrease(S)));stitches(F,S,c);
 if(eyes)for(const s of one?[1]:[-1,1]){const th=blend(c2,c,.38);for(let i=0;i<18;i++){const t=(i+.5)/18*TAU,V=q=>{const v=ph*sin(q)*.93,u=pa*(1-.9*v)*cos(q)*.91;return S.at(s*(px+u*cr-v*sr)*k,(py+u*sr+v*cr)*k,-.0008)},p=V(t),n=V(t+.06),g=new THREE.CapsuleGeometry(.0034*k,.013*k,1,5),m=put(F,g,'matte',th,...p);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(n[0]-p[0],n[1]-p[1],n[2]-p[2]).normalize())}
  // a pale ring (or a pale bed for small eyes), or black eyes would drown in a black patch
  if(look.eyes==='plush'){const p=S.at(s*S.ex,S.ey);put(F,new THREE.TorusGeometry(1,.085,6,26),'matte',blend(c2,c,.34),p[0],p[1],p[2]+.004*k,0,-s*.3,0,[.0655*k,.0755*k,.06*k])}
  else if(/dot|sleepy|sharp|lashes/.test(look.eyes)){const p=S.at(s*S.ex,S.ey);puff(F,blend(c2,c,.45),p[0],p[1],p[2]+.004*k,.058*k,.069*k,.012*k,0,-s*.36,0,16)}}
 puff(F,mc,0,Z.y*k,Z.z*k,Z.w*k,Z.h*k,Z.d*k,0,0,0,26);noseOf(F,S,look,new THREE.Color(mc).getHSL({},THREE.SRGBColorSpace).l<.34?0xc08a86:0x1f1618,look.muzzle==='big'?1.08:.94);lip(F,S,km);
 // ears: thick round cushions, set wide, the lining lies deep
 const rim=[[0,-.066],[.05,-.062],[.094,-.042],[.122,-.006],[.123,.028],[.108,.048],[.088,.043],[.074,.02],[.068,-.008]],lin=[[.082,.016],[.058,.01],[.03,.014],[0,.017]],ec=plain?c:c2,l=new THREE.Color(ec).getHSL({},THREE.SRGBColorSpace).l,ic=plain?blend(c,0xffc4b0,.4):l<.35?blend(ec,0xd8a8a8,.3):tone(ec,.82);
 for(const s of[-1,1]){const e=new THREE.Group(),G=new THREE.Group(),q=E.r*k;e.name='ear';e.position.set(s*E.x*k,E.y*k,.012*k);fuzz(G,spin(rim,22).rotateX(-PI/2),ec);fuzz(G,spin(lin,18).rotateX(-PI/2),ic,(x,y)=>.35*step(.05,.09,hypot(x,y)));
  G.position.set(s*sin(E.tilt)*.05*q,cos(E.tilt)*.05*q,0);G.rotation.set(-.06,-s*.28,-s*.16);G.scale.set(1.08*q,1.02*q,1.12*q);e.add(G);const m=bake(e).children;e.clear();e.add(...m);parts.head.add(e);parts[s<0?'earL':'earR']=e}
 face(look,S,K,F,hc,parts,{km});
 // shut, laughing and knocked-out eyes are ink strokes: on a dark patch they turn pale, or a blink would wipe the face clean
 if(eyes&&new THREE.Color(c2).getHSL({},THREE.SRGBColorSpace).l<.45){const t=new THREE.Color(blend(c2,plain?c:0xfff6e6,.72)),f=(m,s)=>{const p=m.geometry.attributes.position,a=m.geometry.attributes.color;if(a)for(let i=0;i<a.count;i++)if(!one||p.getX(i)*s>0)a.setXYZ(i,t.r,t.g,t.b)};for(const n of['ko','lids','happy'])parts.eyes[n].traverse(m=>{if(m.isMesh)f(m,1)})}
 return{S,K,hc}},
 // a real panda's tail is a white ball; the ringed one is the red panda's (races.js draws it)
 tail(look,g){if(look.tail!=='stub')return;const T=new THREE.Group();puff(T,hexOf(look,'coat'),0,.004,.055,.1,.092,.088);g.add(...bake(T).children);return true}};
