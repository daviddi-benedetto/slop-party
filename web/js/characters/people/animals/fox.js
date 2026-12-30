// The fox's head: a slim skull that runs out into a real snout, pale zigzag cheeks with a ruff that sweeps back, tall ears with dark tips; a layered brush of a tail nearly as big as the fox. See the guide on top of ../races.js.
import {THREE,bake} from '../../../kit.js';import {hexOf} from '../../look.js';import {plushSkull,skullSkin,fuzz,cut,markings,muzzleHex,seamCrease,noseOf,lip,face,skins} from '../head.js';import {sin,cos,abs,min,max,sqrt,PI,TAU,hypot,sheet,put,step,blend,tone,curve,mix} from '../sculpt.js';
// the snout is a formula too: q = 1 at the face .. 0 at the tip, a and b = half width and height there, d = length, p = how blunt (more = rounder), lift = how far the tip turns up
const MUZZLE={long:{y:.178,z:-.2,a:.18,b:.134,d:.255,p:2.2,lift:.012,ny:.222,my:.138},short:{y:.182,z:-.215,a:.17,b:.12,d:.19,p:2.4,lift:.01,ny:.232,my:.146},sly:{y:.17,z:-.2,a:.176,b:.122,d:.25,p:2.1,lift:.052,ny:.248,my:.168}},
 EARS={pointy:{w:1,h:1,tilt:.3,x:.2},big:{w:1.27,h:1.4,tilt:.43,x:.216},small:{w:.84,h:.66,tilt:.36,x:.205}};
const light=h=>new THREE.Color(h).getHSL({},THREE.SRGBColorSpace).l,tri=x=>abs(((x%1)+1)%1*2-1);
/** Ear tips and the like: nearly black on any coat, pale on a black one. */
const tipHex=(c,c2)=>light(c)<.3?(light(c2)>.4?c2:tone(c,2)):blend(tone(c,.4),0x1c1214,.72);
function dye(G,g,base,layers,crease){for(const[f,h]of layers){if(!g||!f)continue;const[a,b]=cut(g,f);if(a)fuzz(G,a,h,crease);g=b}if(g)fuzz(G,g,base,crease)}
/** Tube along a curve with its own radius: returns f(u,v). */
function sweep(pts,rad){const c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),L=80,P=[],X=[],Y=[],x=new THREE.Vector3(1,0,0);for(let i=0;i<=L;i++){const t=c.getTangent(i/L);P.push(c.getPoint(i/L));x.addScaledVector(t,-x.dot(t)).normalize();X.push(x.clone());Y.push(new THREE.Vector3().crossVectors(t,x))}
 return(u,v)=>{const k=max(0,min(L-.001,v*L)),i=k|0,m=k-i,[a,b]=rad(u,v),A=u*TAU,ca=cos(A)*a,sa=sin(A)*b;return['x','y','z'].map(n=>mix(P[i][n],P[i+1][n],m)+ca*mix(X[i][n],X[i+1][n],m)+sa*mix(Y[i][n],Y[i+1][n],m))}}
/** A chubby lock of fur: fat in the middle, soft point at the end. */
const lock=(G,hex,pts,w,th=.5,pk=.42)=>fuzz(G,sheet(9,6,sweep(pts,(u,v)=>{const r=w*(v<pk?sqrt(max(0,1-(1-v/pk)**2)):cos((v-pk)/(1-pk)*PI/2)**1.05);return[r,r*th]})),hex);
const wEar=curve([[0,.118],[.2,.132],[.5,.108],[.8,.056],[.94,.026],[1,0]]);
/** Tall cupped ear, open to the front. lin = the lining: the same dish, narrower, a finger's breadth in front of the skin. */
const ear=(E,lin)=>(u,v)=>{const k=lin?.72*sqrt(max(0,1-abs(2*v-1)**7)):1;if(lin)v=mix(.09,.72,v);const A=u*TAU,w=max(.001,wEar(v))*E.w,r=cos(A)*k,t=.05*(1-.5*v)*sqrt(max(0,1-v**6)),dish=.045*(1-r*r)*sin(min(1,v*1.25)*PI),front=-sqrt(max(0,1-r*r))*t+dish,x=r*w;
 return[x,(v*.34-.03)*E.h,(lin?front+(sin(A)<0?-.0065*sqrt(-sin(A)):.004):sin(A)<0?front:sin(A)*t)-.8*x*x/E.w+.05*v*v]};
const TAIL={bushy:{p:[[0,0,-.05],[.02,-.06,.08],[.11,-.08,.2],[.26,.01,.29],[.39,.17,.3],[.43,.36,.26],[.39,.55,.23],[.43,.7,.21]],s:.8},curl:{p:[[0,0,-.05],[.04,-.06,.1],[.13,-.04,.23],[.27,.08,.27],[.36,.27,.24],[.33,.46,.2],[.19,.53,.2],[.09,.43,.22],[.13,.34,.24]],s:.5}};

export default {build(look,k,parts){const M=MUZZLE[look.muzzle]||MUZZLE.long,E=EARS[look.ears]||EARS.pointy,c=hexOf(look,'coat'),c2=hexOf(look,'coat2'),mc=muzzleHex(look),K=skins(c),km=skins(mc),hc=hexOf(look,'hairColor'),F=new THREE.Group(),m=look.marks,tip=m==='none'?c:tipHex(c,c2),
  // which ring q of the snout a point (x,y) seen from the front lies on
  ringAt=(x,y)=>{let q=.5;for(let i=0;i<9;i++)q=hypot(x/M.a,(y-M.y-M.lift*(1-min(1,q)))/M.b);return q},
  snout=(x,y)=>{const q=ringAt(x,y);return q<1?M.z-M.d*(1-q**M.p):null},
  S=plushSkull(look,k,{W:.338,D:.31,T:.325,B:.295,cy:.298,m:2.05,ex:.134,ey:.342,ny:M.ny,my:M.my,bump:snout});
 // pale cheeks with a zigzag edge, and two brow dots
 const C=[-1,1].map(s=>{const n=new THREE.Vector3(s*.5,-.42,-.76).normalize(),a=new THREE.Vector3(0,1,0).cross(n).normalize();return[n,a,new THREE.Vector3().crossVectors(n,a)]}),d=new THREE.Vector3(),
  cheeks=(x,y,z)=>{d.set(x/S.W,(y-S.cy)/(y>S.cy?S.T:S.B),z/S.D).normalize();let f=-1;for(const[n,a,b]of C)f=max(f,.6+.05*tri(Math.atan2(d.dot(b),d.dot(a))/TAU*9)-Math.acos(min(1,d.dot(n))));if(z<0)f=max(f,.35*(1-((abs(x)-.095*k)/(.032*k))**2-((y-.478*k)/(.022*k))**2));return f},
  shared=markings(look,S),sc=seamCrease(S),seam=(x,y,z)=>sc(x,y,z)*(y>S.cy?step(-.1*k,.03*k,z):1);// the sewn line starts behind the ears: on the brow it looked like dirt
 dye(F,skullSkin(S,{n:36,m:20}),c,m==='none'?[]:[[cheeks,mc],shared&&[shared,c2]].filter(Boolean),seam);
 // snout: pale below, a stripe of the coat on the bridge that runs out at the nose
 const sn=sheet(22,10,(u,v)=>{const q=cos(v*PI/2),a=u*TAU;return[sin(a)*M.a*q*k,(M.y+M.lift*(1-q)+cos(a)*M.b*q)*k,(M.z-M.d*(1-q**M.p))*k]}),
  bridge=(x,y,z)=>{const t=max(0,(M.z-z/k)/M.d),q=max(.02,1-t)**(1/M.p);return 1.02-.8*t-abs(Math.atan2(x/k/M.a,(y/k-M.y-M.lift*(1-q))/M.b))};
 dye(F,sn,mc,m==='none'?[]:[[bridge,c]]);
 noseOf(F,S,look,0x1f1618,.9);lip(F,S,km);
 // ruff: three locks a side, sweeping back and down
 const on=(x,y,z,o)=>{const l=1/hypot(x,y,z);return[x*l*(S.W+o*k),S.cy+y*l*((y>0?S.T:S.B)+o*k),z*l*(S.D+o*k)]};
 for(const s of[-1,1])for(const[y,w,o]of[[-.08,.082,.07],[-.36,.088,.082],[-.66,.07,.046]])lock(F,mc,[on(s*.66,y+.05,-.74,-.036),on(s*.95,y-.08,-.42,.002),on(s*1,y-.3,-.14,o)],w*k,.44);
 // ears
 const inC=m==='none'?blend(c,0xffd9c4,.45):blend(mc,c,.18);
 for(const s of[-1,1]){const e=new THREE.Group(),G=new THREE.Group();e.name='ear';e.position.set(s*E.x*k,.535*k,.015*k);
  dye(G,sheet(18,10,ear(E)),c,[[(x,y)=>y/E.h/.34-.6-.05*tri(Math.atan2(y-.1,x)*3+x*22),tip]],(x,y)=>.4*step(.02,-.03,y));
  put(G,sheet(14,7,ear(E,1)),'matte',(x,y)=>blend(inC,tone(inC,.6),.6*step(.08,0,y)));
  for(const[x,h,w]of[[-.05,.11,.034],[-.014,.14,.036],[.024,.1,.03]])lock(G,mc,[[s*-x*E.w,-.01,-.02],[s*-x*1.15*E.w,h*.45*E.h,-.036],[s*-x*.7*E.w,h*E.h,-.022]],w*(.6+.4*E.w),.55,.4);
  G.rotation.set(-.06,-s*.22,-s*E.tilt);G.scale.setScalar(k);e.add(G);const b=bake(e).children;e.clear();e.add(...b);parts.head.add(e);parts[s<0?'earL':'earR']=e}
 face(look,S,K,F,hc,parts,{km});return{S,K,hc}},
 tail(look,g){const T=TAIL[look.tail]||TAIL.bushy,c=hexOf(look,'coat'),c2=hexOf(look,'coat2'),m=look.marks,G=new THREE.Group(),R=curve([[0,.07],[.12,.105],[.3,.18],[.5,.235],[.68,.24],[.84,.18],[.95,.085],[1,0]]);
  // three overlapping layers of fluff: each swells to its hem, then steps in
  const jag=u=>tri(u*7),lay=(u,v)=>{const x=(v+.055*jag(u))*4.2-.35;return x<0||x>3.6?0:x-Math.floor(x)},
   f=sweep(T.p,(u,v)=>{const s=lay(u,v),h=s<.74?s/.74:(1-s)/.26,r=max(0,R(v))*T.s*(1+.16*(h-.5)*step(.1,.38,v)*step(1,.86,v)+.025*cos(u*14*PI));return[r,r]}),edge=u=>.68+.075*jag(u),
   part=(a,b,nv,hex)=>{const D=[],w=(u,v)=>mix(a(u),b(u),v),s=sheet(28,nv,(u,v)=>{const q=w(u,v),l=lay(u,q);D.push(.5*max(0,1-l/.22)*step(.05,.15,q)*step(1,.9,q));return f(u,q)});let i=0;fuzz(G,s,hex,()=>D[i++])};
  part(()=>0,edge,24,c);part(edge,()=>1,10,m==='none'?c:c2);g.add(...bake(G).children);return true}};
