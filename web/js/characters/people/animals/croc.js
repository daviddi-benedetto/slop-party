// The crocodile's head and tail: eyes on two bumps, a long blunt snout with marshmallow teeth and a grin that runs back to the cheeks, soft felt fins. The snout is a row of rings; the skull formula feels for the same rings, so moods, blush and glasses lie on it.
import {THREE,bake} from '../../../kit.js';import {hexOf} from '../../look.js';import {plushSkull,skullSkin,fuzz,puff,dyed,markings,muzzleHex,seamCrease,stitches,face,skins} from '../head.js';import {sin,cos,abs,min,max,PI,TAU,sqrt,pow,sign,hypot,sheet,rope,spin,step,bell,mix,blend,tone,put,blob} from '../sculpt.js';import {inkOf} from '../facekit.js';import {covers,brimY,fit} from '../hats.js';
// L = length from z = -.17, w = half width at the cheeks and in front, up and dn = height over and under the lips (cheek, front), tip = where the front starts to round off, n = knob under the nostrils
const SNOUT={long:{L:.5,w:[.232,.172],up:[.17,.112],dn:[.16,.104],tip:.74,n:.03,teeth:[.2,.4,.6,.79]},short:{L:.27,w:[.24,.19],up:[.165,.125],dn:[.16,.112],tip:.5,n:.022,teeth:[.18,.45,.7]},wide:{L:.4,w:[.262,.252],up:[.155,.092],dn:[.15,.098],tip:.66,n:.03,teeth:[.12,.3,.48,.66,.82]}},LIP=.198,Z0=-.17,
 pw=v=>sign(v)*pow(abs(v),.85),lipY=t=>LIP+.008+.06*pow(max(0,1-t),2.6)-.012*bell(t-.5,.2);
/** Ring t of a snout: middle height, z, half width, up, down. jaw = the lower half, a little shorter and slimmer (an overbite). */
const ring=(N,t,jaw)=>{const q=max(0,(t-N.tip)/(1-N.tip)),r=pow(max(0,1-pow(q,2.6)),.42),k=min(1,t*1.4),w=(mix(...N.w,k)+.016*bell(t-.82,.17))*r;return{y:lipY(t),z:Z0-(N.L-(jaw?.014:0))*t,w:w*(jaw?.955:1),up:jaw?.004:(mix(...N.up,k)+N.n*bell(t-.83,.14))*r,dn:jaw?mix(...N.dn,k)*r:.024*r}},
 half=(N,jaw,k)=>sheet(18,14,(u,v)=>{const t=pow(v,.8),r=ring(N,t,jaw),s=pw(sin(u*TAU));return[r.w*pw(cos(u*TAU))*k,(r.y+s*(s>0?r.up:r.dn))*k,r.z*k]});
/** Where the snout is, seen from the front: feel along its rings from the tip backwards. */
function feel(N){const T=[0,1].map(j=>[...Array(41)].map((_,i)=>ring(N,1-i/40,j))),E=2/.85,ins=(r,x,y)=>{const h=y>r.y?r.up:r.dn;return r.w>1e-4&&h>1e-4?1-pow(abs(x)/r.w,E)-pow(abs(y-r.y)/h,E):-9};
 return(x,y)=>{if(abs(x)>.29||y>.42||y<0)return null;let z=null;for(const R of T){let p=-9;for(let i=0;i<41;i++){const r=R[i],f=ins(r,x,y);if(f>=0){const o=R[max(0,i-1)],q=p<=-9?1:f/(f-p),v=mix(r.z,o.z,q);if(z===null||v<z)z=v;break}p=f}}return z}}
/** A flat round scale, few triangles; +Y is up. */
const scute=()=>sheet(9,3,(u,v)=>{const a=u*TAU,q=(1-v)*PI/2;return[cos(a)*sin(q),cos(q)*1.02-.04,sin(a)*sin(q)]}),UP=new THREE.Vector3(0,1,0),V=new THREE.Vector3();
/** A soft felt fin with a round tip, base at the origin, leaning back (+Z). */
const fin=()=>sheet(9,7,(u,v)=>{const e=v>.55?sqrt(max(0,1-((v-.55)/.45)**2)):1,a=u*TAU;return[cos(a)*mix(.25,.19,v)*e,-.15+v*1.05,.32*v*v+sin(a)*mix(.5,.3,v)*e]});
const spots=[[.09,-.3],[-.11,-.38],[.05,-.46],[-.05,-.27],[.12,-.52],[-.12,-.56]];
export default {build(look,k,parts){const N=SNOUT[look.muzzle]||SNOUT.long,c=hexOf(look,'coat'),c2=hexOf(look,'coat2'),mc=muzzleHex(look),K=skins(c),km=skins(mc),dark=tone(c,.66,1.05),F=new THREE.Group(),m=look.marks,ink=inkOf(km),
  // under a hat the crown grows into it and the eyes duck below the brim; bare, the two bumps stand above a flat crown
  hid=covers(look.hat,look.hair),B=hid?{x:.13,y:.45,z:-.15,r:.112}:{x:.138,y:.503,z:-.148,r:.122},ey=hid?.432:.488,n=feel(N),top=ey+.1,
  S=plushSkull(look,k,{W:.325,D:.3,T:hid?.39:.275,B:.3,cy:.27,m:2.4,mb:2.15,ex:B.x-.004,ey,my:LIP,ny:.31,ear:[.318,.235,.03],
   bump:(x,y)=>{const q=1-((abs(x)-B.x)/B.r)**2-((y-B.y)/B.r)**2,e=q>0?B.z-B.r*1.06*sqrt(q):null,s=n(x,y);return e===null?s:s===null?e:min(e,s)}}),at0=S.at;
 // brows that fly up stay on the bumps
 S.at=(x,y,o)=>{const Y=top*k;return at0(x,y>Y?Y+(y-Y)*.25:y,o)};
 const M=markings(look,S),throat=(x,y,z)=>(LIP-.01-y/k)-(z/k-Z0)*.95,sk=m==='none'?null:M?(x,y,z)=>max(M(x,y,z),throat(x,y,z)*8):throat;
 dyed(F,skullSkin(S,{n:34,m:19}),look,sk,seamCrease(S));if(!hid)stitches(F,S,c);
 for(const s of[-1,1]){puff(F,m==='mask'||m==='patch'&&s>0?c2:c,s*B.x*k,B.y*k,B.z*k,B.r*k,B.r*k,B.r*1.06*k,0,0,0,16);puff(F,c,s*.218*k,(lipY(0)-.002)*k,-.195*k,.07*k,.078*k,.09*k,0,0,0,12)}
 // snout: upper half in the coat with the markings on it, jaw in the second colour, one dark line between them that ends where the mood's mouth begins
 const lipC=(x,y,z)=>.5*bell(y/k-lipY((Z0-z/k)/N.L),.014),band=m==='stripes'?(x,y,z)=>y<.235*k?-1:sin(z/k*48+abs(x)/k*7)-.45:m==='spots'?(x,y,z)=>y<.23*k?-1:max(...spots.map(([a,b],i)=>(.022+.007*(i%3)-hypot(x/k-a,z/k-b)))):null;
 if(band)band.coarse=true;dyed(F,half(N,0,k),look,band,lipC);fuzz(F,half(N,1,k),mc,lipC);
 for(const s of[-1,1]){const side=t=>{const r=ring(N,t);return[s*(r.w+.001)*k,(r.y+.001)*k,r.z*k]};
  put(F,rope([at0(s*.088*k,(LIP+.013)*k,.001),at0(s*.118*k,(LIP+.0105)*k,.001),...[.95,.85,.7,.55,.4,.25,.12].map(side)],.0072*k,22,5),'clay',ink);
  // marshmallow teeth, one of them gold
  N.teeth.forEach((t,i)=>{const p=side(t),g=new THREE.CapsuleGeometry((.026-.0015*i)*k,.03*k,2,8);put(F,g,s<0&&i===2?'metal':'shiny',s<0&&i===2?0xffc53a:0xfff6e4,p[0]-s*.009*k,p[1]-.022*k,p[2],0,0,s*.14)});
  {const p=at0(s*.118*k,(LIP-.014)*k,-.006*k);put(F,new THREE.CapsuleGeometry(.021*k,.024*k,2,8),'shiny',0xfff6e4,p[0],p[1],p[2],.1,-s*.5,0)}
  // nostrils and a few scutes on the bridge
  const t=.86,r=ring(N,t),nx=min(.082,N.w[1]*.45),ny=r.y+r.up*.93;puff(F,c,s*nx*k,ny*k,r.z*k,.05*k,.036*k,.054*k,0,0,0,12);blob(F,'matte',0x1d2418,s*(nx+.006)*k,(ny+.024)*k,(r.z-.026)*k,.02*k,.014*k,.02*k,.6,0,0,10);
  if(!band)for(const[x,q,w]of[[.07,.36,.03],[.105,.5,.022],[.045,.6,.021]]){const r=ring(N,q);fuzz(F,scute(),dark,null,s*x*k,(r.y+r.up*pow(max(0,1-pow(x/r.w,2.35)),.425)-.003)*k,r.z*k,0,0,0,[w*k,.011*k,w*k])}}
 // the ridge from the crown down the neck: scutes, one tall crest or three rows of soft spikes. What a hat covers is left out
 const rim=hid?brimY(fit(S),look.hat)*S.big:9,busy=/crown|party|duck|headphones/.test(look.hat),on=(th,a,f)=>{const e=PI/2-th,p=th<=PI/2?S.P(a,e):S.P(a,PI/2-th),y=p[1];if(y>rim-.045*k||busy&&th<.62)return;f(p,th)};
 if(look.ears==='crest')for(const[th,s]of[[-.16,.2],[.3,.25],[.76,.25],[1.22,.22],[1.68,.17],[2.1,.12]])on(max(0,th),PI,(p,h)=>fuzz(F,fin(),c2,(x,y)=>.45*step(.12,0,y),0,p[1]-.012*k,p[2]+(th<0?-.09*k:-.006),th,0,0,[s*.78*k,s*k,s*k]));
 else if(look.ears==='spikes')for(const[a,L]of[[0,[.12,.6,1.05,1.5,1.95]],[-1,[.55,1,1.45,1.9]],[1,[.55,1,1.45,1.9]]])for(const th of L)on(th,PI+a*.62,(p,h)=>{const g=spin([[.05,-.02],[.047,.02],[.036,.07],[.021,.112],[.009,.127],[0,.13]].map(q=>[q[0]*k*1.12,q[1]*k*1.12]),10),d=V.set(p[0],(p[1]-S.cy)*.9,p[2]).normalize(),x=fuzz(F,g,c2,(X,Y)=>.45*step(.02,-.01,Y),...p);x.quaternion.setFromUnitVectors(UP,d)});
 else for(const a of[-1,1])for(const[th,s]of[[.5,.036],[.86,.044],[1.22,.047],[1.58,.044],[1.94,.036]])on(th,PI+a*.3/max(.55,sin(th)),p=>{const x=fuzz(F,scute(),dark,(X,Y)=>.4*step(.3,0,Y),...p,0,0,0,[s*k,s*.85*k,s*k]);x.quaternion.setFromUnitVectors(UP,V.set(p[0],(p[1]-S.cy)*.9,p[2]).normalize())});
 // flowers and curls lie on the eye bumps, not inside them
 const P0=S.P;S.P=(a,e,o=0)=>{const p=P0(a,e,o),s=p[0]<0?-1:1,d=[p[0]-s*B.x*k,p[1]-B.y*k,p[2]-B.z*k],l=hypot(...d),r=B.r*k+o;return l<r&&l>1e-5?[s*B.x*k+d[0]/l*r,B.y*k+d[1]/l*r,B.z*k+d[2]/l*r]:p};
 if(look.hat==='flower'){const E0=S.E;S.E=y=>min(.85,E0(y))}
 const hc=hexOf(look,'hairColor');S.k=k*1.14;S.eh*=1.14;/* bigger eyes: they are half his charm */face(look,S,K,F,hc,parts,{km});if(look.eyes==='plush')parts.eyes.open.position.z=.02*k;/* set into the bumps, not stuck on them */return{S,K,hc}},
 // tail: fat at the seat, sweeps back and flicks up; pale underneath, felt fins that shrink towards the tip
 tail(look,g){const q=look.tail==='short'?.66:1,C=new THREE.CatmullRomCurve3([[0,.01,-.08],[0,-.05,.08],[.01,-.13,.24],[.05,-.16,.4],[.09,-.1,.54],[.1,.02,.63]].map(p=>new THREE.Vector3(p[0]*q,p[1]*q,(p[2]+.08)*q-.08))),c2=hexOf(look,'coat2'),G=new THREE.Group(),
  R=t=>{const p=C.getPoint(t),d=C.getTangent(t),e=t>.88?sqrt(max(0,1-((t-.88)/.12)**2)):1,r=mix(.142,.05,pow(t,.85))*e*mix(q,1,.35);return{p,a:Math.atan2(d.y,d.z),r}},
  body=sheet(16,16,(u,v)=>{const{p,a,r}=R(v),s=sin(u*TAU)*r;return[p.x+cos(u*TAU)*r*1.06,p.y+s*cos(a),p.z-s*sin(a)]}),Q=[...Array(21)].map((_,i)=>{const{p,r}=R(i/20);return[p.y,p.z,r]}),low=(x,y,z)=>{let b=9,h=0;for(const q of Q){const d=(q[1]-z)**2+(q[0]-y)**2;if(d<b){b=d;h=(q[0]-y)/q[2]}}return h-.42},
  f=look.marks==='none'?null:look.marks==='stripes'?(x,y,z)=>max(low(x,y,z),sin(z*46)-.5):low;if(f)f.coarse=true;dyed(G,body,look,f);
  for(const[t,s]of[[.24,.15],[.4,.165],[.56,.15],[.71,.125],[.85,.095]]){const{p,a,r}=R(t);fuzz(G,fin(),c2,(x,y)=>.45*step(.12,0,y),p.x,p.y+(r-.008)*cos(a),p.z-(r-.008)*sin(a),-a*.6,0,0,[s*.72*q,s*q,s*.72*q])}
  g.add(...bake(G).children);return true}};
