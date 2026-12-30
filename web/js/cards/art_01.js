// Card pictures 01: Quick Hands, Slide Boost, Vampire, Adrenaline, Head Stomp, Juggernaut, Sticky Rounds. One toy each.
import {toCreasedNormals} from '../../vendor/addons/BufferGeometryUtils.js';
const PI=Math.PI,RED=0xf02216,ORG=0xff7a0a;
/** Extrude with smooth rounded bevels (big bevel = puffy, like blow-moulded plastic). */
const puff=(k,pts,depth,bevel,seg=4)=>toCreasedNormals(k.extrude(pts,depth,bevel,seg),.75);
/** Bake, centre on the origin and scale to a 1 m sphere. */
function done(k,g){const o=k.bake(g),b=new k.THREE.Box3().setFromObject(o),c=b.getCenter(new k.THREE.Vector3()),v=new k.THREE.Vector3();let r=0;
 o.traverse(m=>{if(m.isMesh){const p=m.geometry.attributes.position;for(let i=0;i<p.count;i+=3)r=Math.max(r,v.fromBufferAttribute(p,i).distanceTo(c))}});
 const w=k.group(o);o.position.copy(c).multiplyScalar(-1/r);o.scale.setScalar(1/r);return w}
const at=(o,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{o.position.set(x,y,z);o.rotation.set(rx,ry,rz);return o};
/** Heart outline, about 2s wide. */
const heart=(s=1,n=64)=>{const P=[];for(let i=0;i<n;i++){const t=-i/n*2*PI;P.push([Math.sin(t)**3*s,(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t)+2.5)/16*s])}return P.filter((p,i)=>{const q=P[(i+n-1)%n];return Math.hypot(p[0]-q[0],p[1]-q[1])>.004})};
/** Slice a mesh between two heights and give the cut edges a thick lip: armour shells, trims, fill levels. */
function slice(k,geo,lo,hi,lip=.86){const p=geo.attributes.position,n=geo.attributes.normal,V=k.THREE.Vector3,O=[],N=[];const put=(v,m)=>{O.push(v.x,v.y,v.z);N.push(m.x,m.y,m.z)};
 const cut=(P,y,s)=>{const Q=[],E=[];P.forEach((a,i)=>{const b=P[(i+1)%P.length],da=(a.v.y-y)*s,db=(b.v.y-y)*s;if(da<=0)Q.push(a);if((da<0&&db>0)||(da>0&&db<0)){const t=da/(da-db),c={v:a.v.clone().lerp(b.v,t),m:a.m.clone().lerp(b.m,t).normalize()};Q.push(c);E.push(c)}});
  if(E.length===2){const m=new V(0,s,0),I=v=>new V(v.x*lip,v.y,v.z*lip),[a,b]=[E[0].v,E[1].v],c=I(a),d=I(b);const up=b.clone().sub(a).cross(c.clone().sub(a)).y*s>0;for(const q of up?[a,b,c,b,d,c]:[a,c,b,b,c,d])put(q,m)}return Q};
 for(let i=0;i<p.count;i+=3){let P=[0,1,2].map(j=>({v:new V().fromBufferAttribute(p,i+j),m:new V().fromBufferAttribute(n,i+j)}));P=cut(P,hi,1);if(P.length)P=cut(P,lo,-1);for(let j=2;j<P.length;j++)for(const q of[P[0],P[j-1],P[j]])put(q.v,q.m)}
 const g=new k.THREE.BufferGeometry();g.setAttribute('position',new k.THREE.Float32BufferAttribute(O,3));g.setAttribute('normal',new k.THREE.Float32BufferAttribute(N,3));return g}
const plus=(a,b)=>[[-b,a],[-b,b],[-a,b],[-a,-b],[-b,-b],[-b,-a],[b,-a],[b,-b],[a,-b],[a,b],[b,b],[b,a]];
const BOLT=[[.12,.5],[-.3,-.06],[-.04,-.06],[-.14,-.5],[.3,.1],[.04,.1],[.26,.5]];
const drop=(k,r)=>k.lathe([[0,2.3*r],[.1*r,2.0*r],[.32*r,1.4*r],[.68*r,.72*r],[.93*r,.25*r],[1*r,-.1*r],[.9*r,-.5*r],[.62*r,-.82*r],[.3*r,-.97*r],[0,-1.02*r]].reverse(),28);
const flame=(k,r,l)=>k.lathe([[0,0],[.75*r,.02*l],[1*r,.16*l],[.95*r,.32*l],[.66*r,.55*l],[.32*r,.78*l],[.08*r,.96*l],[0,1*l]],24);
const streak=(k,r,l)=>k.lathe([[0,0],[.8*r,.03*l],[1*r,.1*l],[.6*r,.6*l],[.18*r,.96*l],[0,l]],16);
/** A brass toy cartridge along Y, base at 0, total length l. */
function round(k,r,l,tip){const h=l*.58;return[k.mesh(k.lathe([[0,0],[r*1.06,0],[r*1.1,.03*l],[r*1.06,.07*l],[r*.88,.09*l],[r*.88,.12*l],[r,.15*l],[r,h],[r*.93,h+.02*l]],28),k.metal(k.C.gold)),
 k.mesh(k.lathe([[r*.9,h],[r*.9,h+.1*l],[r*.78,h+.22*l],[r*.5,h+.34*l],[r*.2,h+.405*l],[0,l]],28),tip)]}
const screw=(k,x,y,z,r=.035)=>k.group(k.mesh(k.cyl(r,r*1.1,.03,16),k.metal(),x,y,z,PI/2),k.mesh(k.rbox(r*1.5,r*.35,.012,.004),k.matte(k.C.charcoal),x,y,z+.014,0,0,.7));

export default {
 // Pistol above, fresh magazine flying up into the grip, round reload arrow in the gap
 QuickHands:{rarity:'common',build(k){const {C,mesh,rbox,plastic,metal,matte}=k,g=k.group(),red=plastic(RED),cream=plastic(C.cream),dark=plastic(C.charcoal),yel=plastic(C.amber);
  g.add(mesh(rbox(1.42,.36,.36,.1,5),cream,-.08,.52,0),mesh(rbox(1.3,.05,.16,.02),dark,-.08,.7,0),mesh(rbox(.09,.1,.09,.03),red,-.68,.75,0),mesh(rbox(.1,.1,.22,.03),dark,.5,.75,0),
   mesh(rbox(.4,.14,.03,.03),dark,-.12,.58,.175),mesh(rbox(.3,.07,.03,.02),metal(C.gold),-.12,.57,.185),
   mesh(k.cyl(.15,.15,.1,28),dark,-.8,.52,0,0,0,PI/2),mesh(k.torus(.115,.035,28),metal(C.gold),-.85,.52,0,0,PI/2),mesh(k.cyl(.085,.085,.03,20),matte(C.black),-.85,.52,0,0,0,PI/2));
  for(let i=0;i<4;i++)g.add(mesh(rbox(.035,.24,.39,.015),dark,.32+i*.075,.52,0,0,0,-.12));
  g.add(mesh(rbox(1.16,.17,.32,.07),red,-.02,.29,0),mesh(rbox(.34,.05,.34,.02),dark,-.42,.27,0),
   mesh(k.tube([[-.24,.24,0],[-.26,.03,0],[-.18,-.1,0],[0,-.12,0],[.12,-.1,0]],.045,28),red),mesh(k.tube([[-.02,.2,0],[-.06,.08,0],[-.02,-.02,0]],.04,12),yel));
  const s=at(k.group(),.3,.24,0,0,0,.2);
  s.add(mesh(rbox(.42,.66,.32,.11,5),red,0,-.28,0),mesh(rbox(.3,.44,.36,.08,4),dark,0,-.27,0),mesh(rbox(.46,.09,.36,.04),dark,0,-.6,0));
  for(let i=0;i<4;i++)s.add(mesh(rbox(.24,.03,.38,.012),matte(C.grey),0,-.42+i*.085,0));s.add(screw(k,0,-.09,.182,.04));
  // the magazine, big enough to read, slamming up into the grip
  const m=k.group();
  m.add(mesh(rbox(.32,.6,.24,.06,4),yel,0,-1.2,0),mesh(rbox(.44,.12,.34,.05),red,-.01,-1.53,0),mesh(rbox(.34,.06,.26,.025),dark,0,-.95,0));
  for(let i=0;i<3;i++)m.add(mesh(rbox(.2,.095,.03,.04),dark,0,-1.09-i*.13,.112),mesh(k.cap(.03,.09,12),metal(C.gold),0,-1.09-i*.13,.125,0,0,PI/2));
  m.add(at(k.group(...round(k,.085,.42,plastic(C.coral))),.2,-.84,0,0,0,PI/2));
  for(const [x,l] of [[-.15,.16],[0,.26],[.14,.14]])m.add(mesh(streak(k,.05,l),matte(C.white),x,-1.68,0,PI));
  m.scale.set(1.5,1.3,1.5);m.position.y=.36;s.add(m);
  g.add(s);
  // reload arrow
  const a=at(k.group(),-.42,-.52,.02);a.add(mesh(new k.THREE.TorusGeometry(.33,.085,16,40,PI*1.55),yel,0,0,0,0,0,PI*.38),mesh(puff(k,[[-.2,0],[.2,0],[0,.26]],.08,.045),yel,.33*Math.cos(PI*.38),.33*Math.sin(PI*.38),0,0,0,PI*.38+PI),mesh(k.ball(.085),yel,.33*Math.cos(PI*1.93),.33*Math.sin(PI*1.93),0));g.add(a);
  g.rotation.set(0,.22,.06);return done(k,g)}},

 // Wooden sled with a fat rocket strapped on, going downhill
 SlideBoost:{rarity:'common',build(k){const {C,mesh,rbox,plastic,metal,matte}=k,g=k.group(),red=plastic(RED),cream=plastic(C.cream),dark=plastic(C.charcoal),wood=k.mat(0xd9924f,{rough:.5,clear:.3}),dw=k.mat(C.darkwood,{rough:.6}),gold=metal(C.gold);
  for(const z of[-.36,.36]){g.add(mesh(k.tube([[.95,-.4,z],[.5,-.42,z],[0,-.42,z],[-.55,-.41,z],[-.9,-.3,z],[-1.06,-.06,z],[-.95,.14,z],[-.78,.1,z]],.062,60),red),mesh(k.ball(.075),gold,-.77,.1,z),mesh(k.ball(.064),red,.95,-.4,z));
   for(const x of[-.5,.05,.6])g.add(mesh(k.cyl(.05,.065,.3,16),dw,x,-.27,z*.95),mesh(k.torus(.062,.02,16),gold,x,-.36,z*.95,PI/2))}
  for(const x of[-.5,.05,.6])g.add(mesh(rbox(.13,.08,.86,.03),dw,x,-.15,0));
  for(let i=0;i<4;i++){g.add(mesh(rbox(1.62,.08,.2,.035),wood,.04+(i%2)*.03,-.08,-.33+i*.22));for(const x of[-.5,.6])g.add(mesh(k.ball(.025,10),gold,x,-.035,-.33+i*.22))}
  g.add(mesh(k.cap(.05,.66),dw,-.93,.14,0,PI/2));
  // rocket along X, nose at -X
  const r=at(k.group(),.05,.3,0,0,0,PI/2);
  r.add(mesh(k.lathe([[.2,-.62],[.29,-.5],[.335,-.2],[.34,.1],[.315,.38]],40),cream),mesh(k.lathe([[.325,.36],[.315,.4],[.27,.56],[.19,.72],[.09,.83],[0,.86]],40),red),mesh(k.ball(.06),gold,0,.87,0),
   mesh(k.torus(.32,.035,40),gold,0,.37,0,PI/2),mesh(k.torus(.285,.035,40),gold,0,-.5,0,PI/2),mesh(k.lathe([[0,-.55],[.17,-.56],[.19,-.64],[.25,-.76],[.22,-.77],[0,-.7]].reverse(),32),dark));
  for(let i=0;i<3;i++){const f=at(k.group(mesh(puff(k,[[.26,-.18],[.5,-.42],[.55,-.74],[.42,-.7],[.24,-.52]],.05,.035),red)),0,0,0,0,i/3*2*PI+PI/6+PI/2);r.add(f)}
  r.add(mesh(flame(k,.24,.72),k.mat(0xff6a00,{glow:.45}),0,-.74,0,PI),mesh(flame(k,.13,.42),k.mat(0xff6a00,{glow:.45}),.17,-.72,.05,PI,0,.35),mesh(flame(k,.13,.42),k.mat(0xff6a00,{glow:.45}),-.17,-.72,-.05,PI,0,-.35),mesh(flame(k,.15,.44),k.mat(C.amber,{glow:.7}),0,-.74,.13,PI));
  g.add(r);for(const x of[-.12,.32])g.add(mesh(k.torus(.35,.04,40),dark,x,.29,0,0,PI/2),mesh(rbox(.12,.12,.06,.02),gold,x,.32,.37));
  // clay bolt badge and snow spray
  for(const [x,y,z,s] of[[1.12,-.42,.36,.15],[1.32,-.36,.3,.11],[1.2,-.27,.42,.09],[1.12,-.42,-.36,.14],[1.3,-.38,-.3,.1]])g.add(mesh(k.ball(s,18),matte(C.white),x,y,z));
  g.rotation.set(0,.55,0);const w=k.group(g);w.rotation.z=.2;return done(k,k.group(w))}},

 // Wind-up vampire teeth, two drops off the fangs, a healing plus
 Vampire:{rarity:'rare',build(k){const {C,mesh,rbox,plastic,metal}=k,g=k.group(),gum=k.mat(0xf0566a,{rough:.3,clear:.8}),tooth=k.mat(0xfffaf0,{rough:.22,clear:1}),gold=metal(C.gold),blood=k.mat(0xd3121f,{rough:.12,clear:1,glow:.18});
  const X=.68,Z=.62,arc=(y,r)=>{const P=[];for(let i=0;i<=20;i++){const a=(-100+i*10)*PI/180;P.push([X*Math.sin(a),y,Z*Math.cos(a)])}return k.group(mesh(k.tube(P,r,60),gum),mesh(k.ball(r),gum,...P[0]),mesh(k.ball(r),gum,...P[20]))};
  const plate=y=>{const P=[];for(let i=0;i<=20;i++){const a=(-100+i*10)*PI/180;P.push([X*Math.sin(a),-Z*Math.cos(a)])}return mesh(puff(k,P,.06,.05),gum,0,y,0,-PI/2)};
  const row=(j,A,up)=>{for(const [d,w,h,fang] of A)for(const s of[-1,1]){const a=d*s*PI/180,t=k.group();
    if(fang)t.add(mesh(k.lathe([[0,-h],[.018,-h+.02],[.05,-h*.72],[.085,-h*.35],[.105,0],[.1,.12],[0,.16]],24),tooth,0,0,0,-.1,0,0,[1.1,1,.95]));
    else t.add(mesh(rbox(w,h+.12,.13,.055,5),tooth,0,(-h+.12)/2*1,0));
    if(up)t.rotation.z=PI;const b=k.group(t);at(b,X*1.06*Math.sin(a),0,Z*1.08*Math.cos(a),0,a);j.add(b)}};
  const top=at(k.group(),0,.24,0,-.1);top.add(arc(.08,.17),plate(.17));const t1=at(k.group(),0,-.03,0);row(t1,[[9.5,.215,.2],[29,.2,.46,1],[48,.2,.17],[68,.2,.15],[88,.2,.13]]);top.add(t1);
  const bot=at(k.group(),0,-.34,-.05,.3);bot.add(arc(-.06,.16),plate(-.15));const t2=at(k.group(),0,.06,0);row(t2,[[8,.17,.15],[24,.17,.2,1],[41,.19,.13],[61,.2,.12],[82,.2,.11]],1);bot.add(t2);g.add(top,bot);
  // hinge and wind-up key
  for(const s of[-1,1])g.add(mesh(k.cyl(.16,.16,.1,28),gold,s*.79,-.06,-.16,0,0,PI/2),mesh(k.cyl(.07,.07,.14,16),plastic(C.charcoal),s*.79,-.06,-.16,0,0,PI/2));
  const key=at(k.group(),.86,-.06,-.16,0,0,0);key.add(mesh(k.cyl(.05,.05,.3,16),gold,.12,0,0,0,0,PI/2),mesh(rbox(.1,.16,.12,.03),gold,.27,0,0));for(const s of[-1,1])key.add(mesh(k.torus(.13,.052,28),gold,.36,s*.17,0,0,0,0));key.rotation.x=.3;g.add(key);
  // drops and plus
  g.add(mesh(drop(k,.12),blood,-.36,-.5,.82),mesh(drop(k,.15),blood,.36,-.72,.86));
  g.add(mesh(puff(k,plus(.2,.068),.07,.035),k.mat(C.lime,{rough:.3,clear:.7,glow:.15}),-.98,.6,.35,0,.2,.12));
  g.rotation.set(.04,.12,0);return done(k,g)}},

 // Fat injector full of glowing juice with a bolt on it, beside a heart that is nearly empty
 Adrenaline:{rarity:'rare',build(k){const {C,mesh,rbox,plastic,metal,matte}=k,g=k.group(),s=k.group(),red=plastic(RED),cream=plastic(C.cream),dark=plastic(C.charcoal),juice=k.mat(0xff3c00,{rough:.3,glow:.7});
  s.add(mesh(k.cyl(.255,.255,.74,36),juice,0,-.09,0),mesh(k.cyl(.33,.33,1.1,40),k.glass(0xdff4ff,.09),0,.06,0),mesh(k.cyl(.27,.27,.1,32),dark,0,.32,0),mesh(k.torus(.26,.03,32),dark,0,.29,0,PI/2),
   mesh(k.lathe([[.28,.55],[.38,.56],[.41,.61],[.41,.68],[.37,.72],[.12,.72]],36),cream),mesh(rbox(1.16,.13,.36,.06,4),cream,0,.63,0),
   mesh(k.lathe([[0,-.82],[.1,-.82],[.13,-.7],[.3,-.6],[.38,-.54],[.38,-.46],[.33,-.43]],36),cream),mesh(k.lathe([[0,-1.02],[.085,-1.02],[.115,-.98],[.13,-.84],[.17,-.8],[.17,-.74],[0,-.74]],28),red),
   mesh(k.cyl(.045,.035,.34,16),metal(C.white),0,-1.16,0),mesh(k.ball(.035,12),metal(C.white),0,-1.33,0),mesh(k.torus(.335,.03,40),metal(C.gold),0,.53,0,PI/2),mesh(k.torus(.345,.03,40),metal(C.gold),0,-.44,0,PI/2),
   mesh(rbox(.2,.66,.07,.02),red,0,.68,0),mesh(rbox(.07,.66,.2,.02),red,0,.68,0),mesh(k.lathe([[0,.98],[.27,.98],[.33,1.02],[.33,1.08],[.27,1.13],[0,1.15]],36),red),mesh(k.torus(.2,.02,32),plastic(C.cream),0,1.135,0,PI/2));
  for(let i=0;i<5;i++)s.add(mesh(rbox(i%2?.1:.15,.03,.02,.008),matte(C.white),-.22,-.3+i*.15,.25,0,-.72,0));
  for(const [x,y,z,r] of[[.1,.1,.24,.035],[.16,-.02,.2,.025],[-.05,.18,.25,.022]])s.add(mesh(k.ball(r,12),k.glow(C.yellow,1.2),x,y,z));
  s.rotation.z=-.62;s.position.set(.1,.08,0);g.add(s);
  const b=k.group(mesh(puff(k,BOLT,.1,.05),plastic(C.amber),0,0,0));b.scale.setScalar(.8);at(b,-.62,.42,.12,0,.1,.12);g.add(b);
  g.add(mesh(drop(k,.075),juice,-.78,-1.06,.05));
  // the nearly empty heart
  const h=at(k.group(),.72,-.72,.2,0,-.05,-.1);h.add(mesh(puff(k,heart(.3),.08,.1,7),dark),mesh(slice(k,puff(k,heart(.3),.09,.13,7),-9,-.07,.6),k.mat(0xf5141c,{rough:.2,clear:1,glow:.25})));g.add(h);
  return done(k,g)}},

 // A big boot with a coil spring under the sole, flattening a toy helmet
 GoombaStomp:{rarity:'rare',build(k){const {C,mesh,rbox,plastic,metal,matte}=k,g=k.group(),b=k.group(),red=plastic(RED),cream=k.mat(C.cream,{rough:.75}),dark=plastic(C.charcoal),yel=plastic(C.amber),gold=metal(C.gold),lime=plastic(C.lime);
  b.add(mesh(puff(k,[[.36,.95],[.4,.5],[.42,.16],[.36,.12],[-.52,.12],[-.62,.2],[-.6,.32],[-.45,.42],[-.2,.5],[-.06,.64],[-.05,.95]],.2,.15,8),red),
   mesh(k.ball(.36,32),yel,-.5,.26,0,0,0,.1,[.95,.93,1]),mesh(rbox(.86,.26,.66,.13,6),cream,.16,1.1,0),
   mesh(rbox(.2,.5,.56,.09,5),dark,.5,.34,0));
  const foot=[];for(let i=0;i<40;i++){const a=i/40*2*PI,c=Math.cos(a);foot.push([c*.72-.09,Math.sin(a)*(.29-.05*Math.cos(2*a)+(c<0?.03:-.01))])}
  b.add(mesh(puff(k,foot,.08,.05),cream,0,.02,0,-PI/2),mesh(puff(k,foot,.09,.06),dark,0,-.09,0,-PI/2));
  for(let i=0;i<6;i++)b.add(mesh(rbox(.13,.1,.66,.03),dark,-.62+i*.22,-.16,0));
  for(let i=0;i<3;i++)b.add(mesh(k.cap(.042,.3),cream,-.36+i*.14,.6+i*.1-(i==0?.0:0),0,PI/2,0,0));
  b.add(mesh(rbox(.62,.12,.54,.05),dark,.17,.78,0),mesh(rbox(.2,.18,.06,.03),gold,.13,.78,.27),mesh(rbox(.1,.08,.07,.02),dark,.13,.78,.275));
  b.rotation.z=-.08;b.position.set(0,.2,0);g.add(b);
  // hard hat bulging out under the sole, cracked
  const hat=k.mat(ORG,{rough:.3,clear:.8});
  g.add(mesh(k.lathe([[0,-.1],[.72,-.1],[.84,-.06],[.95,-.1],[1.03,-.22],[1.05,-.34],[1.02,-.48],[.95,-.6],[.96,-.65],[1.1,-.68],[1.14,-.73],[1.1,-.78],[.9,-.79],[0,-.79]].reverse(),64),hat),mesh(k.torus(.985,.05,64),dark,0,-.585,0,PI/2));
  const brim=[];for(let i=0;i<=28;i++){const a=PI+i/28*PI;brim.push([Math.cos(a)*1.02,Math.sin(a)*1.42])}
  g.add(mesh(puff(k,brim,.04,.045),hat,0,-.73,0,-PI/2));
  for(const a of[-.62,0,.62,2.52,3.14,3.76])g.add(at(k.group(mesh(k.tube([[0,-.09,.8],[0,-.07,.92],[0,-.2,1.025],[0,-.34,1.05],[0,-.5,1.0]],.075,20),hat)),0,0,0,0,a));
  g.add(at(k.group(mesh(puff(k,[[-.05,.2],[.04,.06],[-.03,.02],[.07,-.17],[-.02,-.02],[.0,.04],[-.07,.08]],.03,.012),matte(C.charcoal),0,-.27,1.05,-.05)),0,0,0,0,.3));
  for(const [x,y,z,s,r] of[[-1.2,.12,.3,.25,.2],[1.12,.2,.35,.28,-.25],[.95,.72,.1,.17,.3]])g.add(mesh(puff(k,k.star(s,s*.52),.07,.04),yel,x,y,z,0,-.1,r));
  g.rotation.set(0,.42,0);return done(k,g)}},

 // A heart wearing riveted steel armour, chained to an iron ball
 Juggernaut:{rarity:'epic',build(k){const {C,mesh,rbox,plastic,metal,matte}=k,g=k.group(),steel=k.mat(0xc3cdd9,{rough:.32,metal:.7}),gold=metal(C.gold),iron=k.mat(0x3a4150,{rough:.35,metal:.35,clear:.6}),red=k.mat(0xf5141c,{rough:.14,clear:1});
  const h=k.group();h.add(mesh(puff(k,heart(.74),.2,.24,10),red),mesh(slice(k,puff(k,heart(.74),.22,.285,10),-9,.02),steel),mesh(slice(k,puff(k,heart(.74),.24,.325,10),-.07,.07),gold));
  // front centre plate, plus badge, rivets, plate seams
  h.add(mesh(puff(k,[[-.2,.04],[-.2,-.42],[0,-.62],[.2,-.42],[.2,.04]],.05,.04),steel,0,-.02,.4),mesh(puff(k,plus(.27,.095),.06,.04),gold,0,.18,.47),mesh(puff(k,plus(.215,.05),.05,.025),k.mat(C.white,{rough:.3,clear:.6}),0,.18,.515));
  for(const s of[-1,1]){for(let i=0;i<5;i++)h.add(mesh(k.ball(.04,14),gold,s*(.33+i*.125),0,.445));h.add(mesh(k.ball(.032,12),gold,s*.15,-.12,.47),mesh(k.ball(.032,12),gold,s*.15,-.38,.47));
   h.add(mesh(rbox(.42,.022,.03,.008),matte(C.grey),s*.42,-.26,.37,0,s*.12,s*.0));for(const x of[.3,.56])h.add(mesh(k.ball(.03,12),steel,s*x,-.17,.385),mesh(k.ball(.03,12),steel,s*(x-.06),-.36,.375))}
  h.rotation.z=.07;g.add(h);
  // chain and ball
  const L=[[.3,-.83,.12],[.44,-.96,.18],[.6,-1.02,.22]];g.add(mesh(k.torus(.12,.05,24),gold,.12,-.86,.05,0,.3,0));L.forEach((p,i)=>g.add(mesh(k.torus(.105,.042,24),steel,...p,i%2?.2:1.35,0,-.5,[1.3,1,1])));
  g.add(mesh(k.ball(.37,40),iron,.98,-.88,.22),mesh(k.torus(.373,.035,48),gold,.98,-.88,.22,1.2,.5,0),mesh(k.cyl(.12,.14,.1,24),steel,.66,-.97,.24,0,0,PI/2-.25));
  g.rotation.set(0,.12,0);return done(k,g)}},

 // A bomb-bullet glued to a plank by dripping goo, fuse lit
 StickyRounds:{rarity:'epic',build(k){const {C,mesh,rbox,plastic,metal,matte}=k,g=k.group(),goo=k.mat(0x62c40a,{rough:.12,clear:1,glow:.08}),wood=k.mat(0xe0a463,{rough:.55,clear:.2}),dw=k.mat(C.darkwood,{rough:.6}),gold=metal(C.gold),red=plastic(RED),dark=plastic(C.charcoal);
  // plank wall in the YZ plane, front face at x=0
  for(let i=0;i<4;i++){const z=-.66+i*.44;g.add(mesh(rbox(.14,1.86-(i%2)*.1,.41,.05,4),wood,-.08,(i%2)*.03,z));for(const y of[-.72,.72])g.add(mesh(k.ball(.035,12),metal(),.0,y,z))}
  for(const y of[-.72,.72])g.add(mesh(rbox(.1,.2,1.72,.04),dw,-.19,y,0));
  // bullet pointing at the wall
  const b=at(k.group(),1.72,.12,0,0,0,PI/2);b.add(...round(k,.36,1.6,red));b.add(mesh(k.torus(.35,.035,40),dark,0,.42,0,PI/2),mesh(k.torus(.35,.035,40),dark,0,.62,0,PI/2),mesh(k.cyl(.12,.12,.06,24),dark,0,-.01,0));g.add(b);
  // goo: splat on the wall, collar round the nose, drips
  const S=(x,y,z,r,sx=1,sy=1,sz=1)=>g.add(mesh(k.ball(r,26),goo,x,y,z,0,0,0,[sx,sy,sz]));
  const O=[];for(let i=0;i<72;i++){const a=i/72*2*PI,r=.56+.07*Math.sin(4*a+.6)+.045*Math.sin(3*a+2);O.push([Math.cos(a)*r,Math.sin(a)*r])}
  g.add(at(k.group(mesh(puff(k,O,.02,.075,7),goo)),.02,.12,0,0,PI/2,0));
  g.add(at(k.group(mesh(k.lathe([[.56,.04],[.5,.12],[.41,.2],[.34,.3],[.31,.4],[.3,.45],[.26,.5],[.16,.52]],44),goo)),.03,.12,0,0,0,-PI/2));
  for(const [y,z,r] of[[.68,.52,.09],[.8,.36,.055],[-.12,.76,.075],[.55,-.62,.08]])S(.02,y,z,r,.6);
  for(const [z,y,l,r] of[[.46,-.36,.18,.07],[.08,-.48,.5,.095],[-.38,-.36,.36,.075]]){g.add(mesh(k.cap(r,l),goo,.07,y-l/2,z));S(.08,y-l-.02,z,r*1.45)}
  g.add(mesh(k.cap(.05,.26),goo,.42,-.3,.08));S(.42,-.48,.08,.09,1,1.25,1);
  // fuse and spark
  g.add(mesh(k.tube([[1.7,.12,0],[1.88,.14,0],[2.0,.3,.03],[1.93,.5,.05],[2.0,.66,.04]],.055,40),matte(C.cream)));
  const f=at(k.group(),2.02,.8,.05,0,.3,.1);f.add(mesh(puff(k,k.star(.27,.12,8),.05,.03),k.mat(0xff6a00,{glow:.5})),mesh(puff(k,k.star(.16,.08,8),.09,.03),k.mat(C.yellow,{glow:.9})));g.add(f);
  g.rotation.set(0,-.28,0);const w=k.group(g);w.rotation.z=-.05;return done(k,k.group(w))}},
};
