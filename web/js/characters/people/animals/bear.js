// The bear's head: a big soft ball with a sewn seam, a honey muzzle with a glossy nose, round cupped ears. The worked example for every other animal (see the top of ../races.js).
import {THREE,bake} from '../../../kit.js';import {hexOf} from '../../look.js';import {plushSkull,bump,skullSkin,fuzz,puff,dyed,markings,muzzleHex,seamCrease,stitches,noseOf,lip,face,skins} from '../head.js';import {sin,cos,abs,PI,TAU,sheet,spin,rope,step,blend,tone} from '../sculpt.js';
// muzzle: middle height, half width, half height, how deep it sits, how far it comes out; nose and mouth on it
const MUZZLE={big:{y:.212,w:.15,h:.112,z:-.235,d:.15,ny:.283,my:.186},short:{y:.215,w:.122,h:.094,z:-.255,d:.09,ny:.272,my:.194},long:{y:.205,w:.128,h:.1,z:-.225,d:.22,ny:.262,my:.176}},
 EARS={round:{r:1,x:.232,y:.555,tilt:.42},small:{r:.72,x:.215,y:.57,tilt:.36},floppy:{r:1.06,x:.272,y:.5,tilt:1.75,fold:1}};
export default {build(look,k,parts){const M=MUZZLE[look.muzzle]||MUZZLE.big,E=EARS[look.ears]||EARS.round,c=hexOf(look,'coat'),c2=hexOf(look,'coat2'),mc=muzzleHex(look),K=skins(c),km=skins(mc),hc=hexOf(look,'hairColor'),F=new THREE.Group(),
  S=plushSkull(look,k,{ny:M.ny,my:M.my,bump:bump(0,M.y,M.z,M.w,M.h,M.d)});
 dyed(F,skullSkin(S),look,markings(look,S),seamCrease(S));stitches(F,S,c);
 // muzzle: its own cushion with a dark sewn edge where it meets the face
 puff(F,mc,0,M.y*k,M.z*k,M.w*k,M.h*k,M.d*k,0,0,0,26);noseOf(F,S,look);lip(F,S,km);
 // ears: a thick rolled rim round a lining that lies deep
 const rim=[[0,-.062],[.05,-.058],[.092,-.038],[.119,-.004],[.12,.026],[.106,.044],[.088,.04],[.076,.02],[.07,-.005]],lin=[[.084,.016],[.06,.012],[.03,.016],[0,.019]];
 for(const s of[-1,1]){const e=new THREE.Group(),G=new THREE.Group(),q=E.r*k;e.name='ear';e.position.set(s*E.x*k,E.y*k,.01*k);const cup=(p,hex,cr)=>fuzz(G,spin(p,20).rotateX(-PI/2),hex,cr);cup(rim,look.marks==='mask'||look.marks==='socks'?c2:c);cup(lin,look.marks==='mask'?tone(c2,1.25):mc===c?blend(c,0xffd2b8,.35):c2,(x,y)=>.35*step(.05,.09,Math.hypot(x,y)));
  G.position.set(s*sin(E.tilt)*.055*q,cos(E.tilt)*.055*q,0);G.rotation.set(E.fold?.2:-.08,-s*(E.fold?.75:.3),-s*(E.fold?1.75:.12));G.scale.set((E.fold?.98:1.12)*q,(E.fold?1.42:1.05)*q,(E.fold?.8:1.1)*q);e.add(G);const m=bake(e).children;e.clear();e.add(...m);parts.head.add(e);parts[s<0?'earL':'earR']=e}
 face(look,S,K,F,hc,parts,{km});return{S,K,hc}}};
