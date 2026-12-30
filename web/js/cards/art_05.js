// Card pictures 05: Spring Legs (boot on a spring), Quick Jab (glove with a stopwatch), Frost Rounds (ice-tipped bullet),
// Empower (shield firing a super bullet), Backstab (dagger in a dummy's back), Second Wind (toy heart zapper).
import {THREE,C,mat,plastic,matte,metal,glow,mesh,rbox,cyl,ball,cap,torus,cone,lathe,extrude,tube,star,group,bake} from '../kit.js';
import {toCreasedNormals} from '../../vendor/addons/BufferGeometryUtils.js';
const PI=Math.PI,{sin,cos}=Math;
/** Extrusion with soft, moulded edges instead of facets. */
const soft=(s,d,b,seg=5)=>toCreasedNormals(extrude(s,d,b,seg),.75);
/** Skin over ovals [x,y,halfWidth,halfDepth,angle°(,z)]: the way to get one moulded body (boot, glove, torso) out of a few numbers. */
function loft(rings,n=36,step=6,sq=1){const R=[],P=[],I=[],at=i=>rings[Math.max(0,Math.min(rings.length-1,i))];
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<step+(i===rings.length-2);j++){const t=j/step;R.push([0,1,2,3,4,5].map(k=>{const a=at(i-1)[k]||0,b=at(i)[k]||0,c=at(i+1)[k]||0,d=at(i+2)[k]||0;const v=.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);return k===2||k===3?Math.max(.002,v):v}))}
 const q=v=>Math.sign(v)*Math.abs(v)**sq;
 for(const [x,y,a,b,g,z] of R)for(let k=0;k<n;k++){const w=k/n*2*PI,u=q(cos(w))*a,r=g*PI/180;P.push(x+cos(r)*u,y+sin(r)*u,z+q(sin(w))*b)}
 for(let i=0;i<R.length-1;i++)for(let k=0;k<n;k++){const a=i*n+k,b=i*n+(k+1)%n;I.push(a,a+n,b,b,a+n,b+n)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g}
const helix=(R,y0,y1,turns,r,R2=R)=>{const p=[],n=turns*14|0;for(let i=0;i<=n;i++){const t=i/n,a=t*turns*2*PI,q=R+(R2-R)*t;p.push([cos(a)*q,y0+(y1-y0)*t,sin(a)*q])}return tube(p,r,n*2)};
const shape=f=>{const s=new THREE.Shape();f(s);return s},poly=p=>shape(s=>{p.forEach((a,i)=>s[i?'lineTo':'moveTo'](...a));s.closePath()});
const HEART=k=>shape(s=>{s.moveTo(0,-.42*k);s.bezierCurveTo(-.2*k,-.24*k,-.5*k,-.02*k,-.46*k,.2*k);s.bezierCurveTo(-.42*k,.46*k,-.1*k,.46*k,0,.22*k);s.bezierCurveTo(.1*k,.46*k,.42*k,.46*k,.46*k,.2*k);s.bezierCurveTo(.5*k,-.02*k,.2*k,-.24*k,0,-.42*k)});
const BOLT=k=>poly([[.1,.5],[-.28,-.08],[-.05,-.08],[-.14,-.5],[.28,.1],[.04,.1],[.24,.5]].map(p=>[p[0]*k,p[1]*k]));
const ARROW=k=>poly([[0,.5],[-.42,.06],[-.17,.06],[-.17,-.42],[.17,-.42],[.17,.06],[.42,.06]].map(p=>[p[0]*k,p[1]*k]));
const HEATER=k=>shape(s=>{s.moveTo(-.56*k,.5*k);s.quadraticCurveTo(-.26*k,.52*k,0,.66*k);s.quadraticCurveTo(.26*k,.52*k,.56*k,.5*k);s.bezierCurveTo(.62*k,-.1*k,.36*k,-.5*k,0,-.74*k);s.bezierCurveTo(-.36*k,-.5*k,-.62*k,-.1*k,-.56*k,.5*k)});
/** Point +Y of an object along a direction. */
const aim=(o,x,y,z)=>{o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(x,y,z).normalize());return o};
const put=(o,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1)=>{o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.scale.setScalar(s);return o};
const brass=()=>mat(0xffb42e,{rough:.27,metal:.45,clear:.5}),chrome=()=>mat(0xdfe6ee,{rough:.18,metal:.8});
/** Hot, saturated yellow that glows without washing out to white. */
const hot=(c=0xffb000,e=0xff8a00,k=.55)=>mat(c,{rough:.35,clear:.6,emissive:e,glow:k});
/** Fat brass cartridge case standing on y=0: rim, groove, body, shoulder, neck. */
const casing=(r,h)=>mesh(lathe([[0,0],[r*.98,0],[r*1.06,.02],[r*1.06,.075],[r*.98,.095],[r*.84,.11],[r*.84,.15],[r,.185],[r*1.0,h*.76],[r*.97,h*.8],[r*.82,h*.9],[r*.8,h*.93],[r*.8,h],[0,h]],48),brass());

export default {
SpringLegs:{rarity:'common',build(){const boot=mat(0xffa51c,{rough:.3,clear:.8}),trim=plastic(C.red),sole=plastic(C.cream),g=group();
 g.add(mesh(loft([[.67,.2,.01,.01,90],[.655,.2,.1,.13,90],[.57,.215,.165,.21,90],[.4,.235,.195,.245,88],[.2,.27,.235,.235,78],[-.03,.33,.34,.215,50],[-.12,.5,.29,.21,20],[-.15,.7,.25,.215,2],[-.15,.9,.265,.235,0],[-.15,1.08,.29,.255,0]],40),boot));
 g.add(mesh(torus(.275,.06,44),trim,-.15,1.09,0,PI/2,0,0,[1.03,.9,1]),mesh(cyl(.25,.22,.02,36),matte(C.charcoal),-.15,1.085,0,0,0,0,[1.03,1,.9])); // rolled cuff and the dark inside
 const plan=shape(s=>{s.moveTo(-.4,.17);s.bezierCurveTo(-.52,.12,-.52,-.12,-.4,-.17);s.bezierCurveTo(-.1,-.18,.1,-.24,.38,-.24);s.bezierCurveTo(.76,-.24,.76,.24,.38,.24);s.bezierCurveTo(.1,.24,-.1,.18,-.4,.17)});
 g.add(mesh(soft(plan,.08,.04),sole,0,.02,0,PI/2),mesh(soft(plan,.02,.045),trim,0,-.05,0,PI/2));
 g.add(mesh(torus(.255,.035,40),trim,-.145,.72,0,PI/2,0,0,[1,.87,1.5]),mesh(rbox(.16,.15,.05,.03),brass(),-.1,.72,.235),mesh(rbox(.09,.075,.06,.02),trim,-.1,.72,.24)); // strap and buckle
 g.add(mesh(cyl(.31,.31,.07,40),chrome(),.05,-.13,0),mesh(helix(.27,-.17,-.86,4,.062),chrome(),.05,0,0),mesh(cyl(.31,.31,.06,40),chrome(),.05,-.88,0));
 g.add(mesh(lathe([[0,-.13],[.4,-.13],[.45,-.09],[.45,-.03],[.4,.03],[0,.03]],44),trim,.05,-.93,0),mesh(torus(.4,.022,44),sole,.05,-.915,0,PI/2));
 for(const [y,s] of [[.98,.42],[.68,.3]])g.add(mesh(soft(poly([[0,.5],[-.6,-.08],[-.6,-.42],[0,.12],[.6,-.42],[.6,-.08]].map(p=>[p[0]*s,p[1]*s])),.07,.035),plastic(C.white),.47,y,.02));
 g.rotation.z=.1;return bake(group(g))}},

QuickJab:{rarity:'common',build(){const cream=plastic(C.cream),all=group();
 for(const two of[0,1]){const red=two?mat(0xffa800,{rough:.3,clear:.8}):mat(0xc80f08,{rough:.28,clear:.9}),g=group();   // one, two
 g.add(mesh(loft([[-.4,0,.21,.2,-90],[-.24,0,.235,.225,-90],[-.05,.03,.33,.29,-90],[.2,.06,.41,.35,-90],[.42,.05,.4,.35,-90],[.6,.02,.3,.28,-90],[.69,.01,.15,.15,-90],[.705,.01,.01,.01,-90]],44),red));
 g.add(mesh(loft([[-.02,-.17,.02,.02,-90,.05],[.02,-.18,.13,.2,-90,.06],[.2,-.22,.2,.3,-90,.07],[.42,-.2,.2,.3,-90,.07],[.56,-.14,.13,.2,-90,.06],[.6,-.12,.01,.01,-90,.05]],36),red)); // curled fingers
 g.add(mesh(loft([[-.2,.1,.02,.02,-90,.2],[-.16,.11,.1,.09,-90,.22],[0,.15,.135,.125,-90,.31],[.2,.17,.145,.135,-90,.38],[.36,.14,.125,.12,-90,.39],[.44,.12,.07,.07,-90,.385],[.46,.115,.005,.005,-90,.38]],28),red)); // thumb
 g.add(mesh(lathe([[.24,-.42],[.31,-.43],[.35,-.38],[.345,-.2],[.325,0],[.31,.12],[.29,.19],[.25,.22],[.2,.2]],48),cream,-.5,0,0,0,0,-PI/2),mesh(torus(.335,.04,44),red,-.84,0,0,0,PI/2),mesh(torus(.3,.03,44),red,-.36,0,0,0,PI/2),mesh(cyl(.27,.27,.02,36),matte(C.charcoal),-.925,0,0,0,0,PI/2));
 if(!two){const w=group(mesh(lathe([[0,-.07],[.27,-.07],[.32,-.04],[.33,.02],[.31,.07],[.27,.085],[.262,.05],[0,.05]],52),brass(),0,0,0,PI/2),mesh(cyl(.265,.265,.02,44),plastic(C.white),0,0,.05,PI/2));  // the stopwatch
 for(let i=0;i<12;i++){const a=i*PI/6;w.add(mesh(rbox(i%3?.018:.034,i%3?.035:.06,.02,.006),matte(C.charcoal),sin(a)*.215,cos(a)*.215,.065,0,0,-a))}
 const slice=shape(s=>{s.moveTo(0,0);s.absarc(0,0,.165,PI/2,PI/2-2.1,true);s.closePath()});
 w.add(mesh(extrude(slice,.012,.002),plastic(C.lime),0,0,.066),mesh(rbox(.036,.19,.02,.01),plastic(C.red),.078,-.045,.088,0,0,-2.1),mesh(cyl(.035,.035,.04,20),brass(),0,0,.088,PI/2));
 w.add(mesh(cyl(.05,.05,.09,20),brass(),0,.36,0),mesh(cyl(.085,.085,.08,24),plastic(C.red),0,.43,0),mesh(cap(.035,.06,12),brass(),.24,.29,0,0,0,-.72));
 put(w,-.6,0,.4,0,0,-.2,.98);g.add(w)}
 for(const [x,y,l,r] of two?[[-1.3,.16,.3,.075],[-1.3,-.16,.3,.075]]:[[-1.3,.24,.3,.075],[-1.42,0,.5,.09],[-1.3,-.24,.3,.075]])g.add(mesh(cap(r,l,14),plastic(C.white),x,y,0,0,0,PI/2));
 g.rotation.set(0,.1,.42);if(two){g.position.set(-.42,.86,-.7);g.scale.setScalar(.86)}else g.position.set(.12,-.12,.1);all.add(g)}return bake(all)}},

FrostRounds:{rarity:'rare',build(){const ice=mat(0xc4f1ff,{rough:.1,clear:1,flat:true,emissive:0x4fc4f5,glow:.28}),deep=mat(0x7fd8fa,{rough:.12,clear:1,flat:true,emissive:0x2f9fe0,glow:.3}),snow=matte(0xf7fcff),g=group(),b=group(casing(.36,.98));
 const spike=(r,h,m)=>mesh(lathe([[r*.8,0],[r,h*.22],[r*.8,h*.62],[0,h]],6),m);
 const tip=mesh(lathe([[.3,0],[.34,.14],[.33,.34],[.25,.6],[.13,.8],[0,.9]],8),ice,0,.96,0);b.add(tip);
 for(const [a,h,l,m] of [[.5,.98,.34,deep],[2.3,.98,.38,ice],[3.9,1,.3,deep],[5.4,.97,.36,ice]])b.add(Object.assign(aim(spike(.12,l,m),cos(a)*.75,1,sin(a)*.75)).translateY(0).translateX(0));
 b.children.slice(-4).forEach((o,i)=>{const a=[.5,2.3,3.9,5.4][i];o.position.set(cos(a)*.24,.95,sin(a)*.24)});
 b.add(mesh(torus(.3,.1,36),snow,0,.95,0,PI/2));                                                                                 // snow collar that runs down the brass in icicles
 for(let i=0;i<11;i++){const a=i/11*2*PI,l=[.3,.16,.4,.2,.34,.14,.42,.22,.3,.18,.36][i];b.add(mesh(loft([[0,.1,.02,.02,180],[0,.07,.1,.07,180],[0,-l*.35,.08,.06,180],[0,-l*.8,.05,.045,180],[0,-l,.004,.004,180]],12,3),snow,cos(a)*.345,.84,sin(a)*.345,0,-a+PI/2))}
 put(b,0,-.72,0,0,0,-.2);g.add(b);
 g.add(mesh(ball(.5,32),snow,-.12,-.84,0,0,0,0,[1.25,.36,1]),mesh(ball(.28,24),snow,.4,-.86,.18,0,0,0,[1.2,.5,1]),mesh(ball(.24,24),snow,-.6,-.86,.2,0,0,0,[1.2,.5,1]));
 for(const [x,z,h,r,tx,m] of [[-.52,.12,.62,.15,-.4,ice],[-.36,.36,.4,.12,-.2,deep],[.42,.3,.44,.13,.45,ice],[.62,.02,.34,.1,.8,deep],[-.74,.16,.32,.09,-.9,deep]]){const s=aim(spike(r,h,m),tx,1,z*.6);s.position.set(x,-.84,z);g.add(s)}
 const fl=group();for(let i=0;i<6;i++){const a=group(mesh(rbox(.075,.34,.075,.03),snow,0,.17,0),mesh(rbox(.06,.15,.07,.025),snow,.05,.24,0,0,0,-.85),mesh(rbox(.06,.15,.07,.025),snow,-.05,.24,0,0,0,.85));a.rotation.z=i*PI/3;fl.add(a)}
 fl.add(mesh(cyl(.09,.09,.09,6),ice,0,0,.02,PI/2));put(fl,-.52,.42,.1,0,0,.2,.95);g.add(fl);return bake(g)}},

Empower:{rarity:'rare',build(){const red=mat(C.red,{rough:.3,clear:.8}),cream=plastic(C.cream),g=group(),s=group();
 s.add(mesh(soft(HEATER(1.05),.14,.07,6),brass()),mesh(soft(HEATER(.93),.1,.04,5),red,0,0,.085));
 const half=shape(q=>{q.moveTo(0,.6);q.quadraticCurveTo(.24,.47,.5,.45);q.bezierCurveTo(.55,-.1,.32,-.44,0,-.66);q.closePath()});s.add(mesh(soft(half,.03,.012,3),cream,0,0,.16));    // two-tone enamel
 for(const [x,y] of [[-.55,.47],[.55,.47],[-.5,-.05],[.5,-.05],[0,-.71],[0,.65]])s.add(mesh(ball(.05,16),chrome(),x,y,.14));
 s.add(mesh(soft(star(.52,.27,9),.05,.03,4),plastic(C.orange),0,-.02,.2,0,0,.2),mesh(soft(star(.38,.2,9),.05,.03,4),hot(C.yellow,0xffa000,.5),0,-.02,.25,0,0,.05));                            // the muzzle burst
 put(s,-.18,-.12,-.1,0,-.12,.06);g.add(s);
 const b=group(casing(.25,.86),mesh(lathe([[.2,0],[.215,.03],[.215,.12],[.19,.3],[.13,.45],[.06,.53],[0,.55]],40),mat(0xff6a1c,{rough:.22,clear:1,emissive:0xff3a00,glow:.35}),0,.85,0));
 b.add(mesh(torus(.262,.03,40),hot(0xffe04a,0xffb000,.9),0,.62,0,PI/2));                                                      // the charge ring
 aim(b,.62,.76,.16);b.position.set(-.66,-.76,.34);b.scale.setScalar(1.12);g.add(b);
 for(const [x,y,k,a] of [[-.72,.56,.5,.35],[.66,-.42,.44,.3]])g.add(mesh(soft(BOLT(k),.05,.028,4),hot(0xffd21f,0xffa000,.6),x,y,.3,0,0,a));
 return bake(g)}},

Backstab:{rarity:'rare',build(){const cloth=matte(0xf0d6a4),dark=matte(0x8a5a34),wood=mat(C.wood,{rough:.5,clear:.3}),g=group();
 g.add(mesh(loft([[0,-.62,.02,.02,0],[0,-.61,.3,.2,0],[0,-.56,.37,.25,0],[0,-.35,.36,.25,0],[0,-.12,.35,.235,0],[0,.14,.45,.27,0],[0,.36,.54,.27,0],[0,.5,.5,.23,0],[0,.6,.3,.17,0],[0,.68,.15,.14,0],[0,.76,.13,.13,0],[0,.77,.01,.01,0]],48,6,.9),cloth));
 g.add(mesh(lathe([[0,0],[.15,0],[.17,.03],[.15,.07],[.07,.1],[.1,.16],[.09,.22],[0,.26]],32),wood,0,.75,0),mesh(cyl(.07,.07,.3,20),wood,0,-.7,0),mesh(lathe([[0,-.06],[.36,-.06],[.4,-.03],[.4,.02],[.34,.06],[.1,.1],[0,.1]],40),wood,0,-.84,0)); // knob, pole, foot
 for(const x of [-1,1])g.add(mesh(cyl(.13,.13,.04,28),wood,x*.5,.33,0,0,0,x*(PI/2-.25)));                                              // arm caps
 g.add(mesh(torus(.36,.028,40),dark,0,-.52,0,PI/2,0,0,[1.02,.7,1]));
 for(let i=0;i<4;i++){const y=[-.44,-.33,.5,.58][i],z=[.255,.25,.235,.19][i];for(const r of [.8,-.8])g.add(mesh(cap(.014,.09,8),dark,0,y,z,0,0,r))}   // laced spine
 const T=group();[[.33,C.red],[.23,C.white],[.13,C.red]].forEach(([r,c],i)=>T.add(mesh(lathe([[r,-.03],[r,0],[r*.95,.014],[0,.02]],44),plastic(c),0,0,i*.018,PI/2)));put(T,0,.1,.3,-.03);g.add(T);
 const blade=poly([[-.12,.66],[.12,.66],[.13,.1],[0,-.16],[-.13,.1]]);
 const d=group(mesh(extrude(blade,.02,.022,2),chrome()),mesh(rbox(.035,.56,.085,.015),metal(C.steel),0,.36,0),mesh(rbox(.44,.1,.14,.045),brass(),0,.7,0),mesh(ball(.075,20),brass(),-.23,.7,0),mesh(ball(.075,20),brass(),.23,.7,0));
 d.add(mesh(lathe([[0,.73],[.075,.74],[.095,.87],[.085,.99],[.095,1.11],[.07,1.16],[0,1.17]],28),plastic(C.navy)));for(let i=0;i<4;i++)d.add(mesh(torus(.088,.016,24),brass(),0,.8+i*.095,0,PI/2));d.add(mesh(ball(.115,24),plastic(C.red),0,1.22,0),mesh(torus(.085,.022,24),brass(),0,1.155,0,PI/2));
 aim(d,.68,.5,.5);d.rotateY(.7);d.position.set(.0,.1,.3);d.scale.setScalar(1.12);g.add(d);return bake(g)}},

SecondWind:{rarity:'epic',build(){const cream=plastic(C.cream),red=mat(C.red,{rough:.3,clear:.8}),dark=plastic(C.charcoal),g=group();
 g.add(mesh(rbox(1.3,.78,.5,.13,6),cream,0,-.45,0),mesh(rbox(1.36,.16,.56,.07,5),red,0,-.78,0),mesh(rbox(1.36,.12,.56,.06,5),red,0,-.12,0));
 g.add(mesh(soft(HEART(.72),.08,.05,6),red,-.3,-.45,.27));
 g.add(mesh(rbox(.56,.42,.06,.05,4),dark,.33,-.45,.25),mesh(tube([[.1,-.47,.29],[.19,-.47,.29],[.24,-.4,.29],[.3,-.6,.29],[.37,-.31,.29],[.43,-.52,.29],[.47,-.47,.29],[.56,-.47,.29]],.017,60),glow(C.lime,1.8)));
 for(const x of [-1,1]){const p=group(mesh(cyl(.27,.27,.05,40),chrome(),0,-.02,0),mesh(lathe([[0,.02],[.29,.0],[.31,.04],[.3,.1],[.2,.17],[0,.18]],40),red,0,0,0),mesh(torus(.3,.02,40),cream,0,.045,0,PI/2));
  p.add(mesh(tube([[-.17,.1,0],[-.17,.3,0],[-.1,.38,0],[.1,.38,0],[.17,.3,0],[.17,.1,0]],.06,40),dark),mesh(ball(.055,16),plastic(C.yellow),0,.44,0));
  p.rotation.z=-x*(PI/2-.28);p.position.set(x*.36,.5,.02);g.add(p);
  g.add(mesh(tube(Array.from({length:60},(_,i)=>{const t=i/59,a=t*7*2*PI;return[x*(.62+.12*sin(t*PI))+cos(a)*.05,-.08+t*.52,-.02+sin(a)*.05]}),.02,150),dark))}
 g.add(mesh(soft(BOLT(.78),.07,.035,4),hot(0xffd21f,0xffa000,.6),0,.52,.05,0,0,-.08));return bake(g)}},
};
