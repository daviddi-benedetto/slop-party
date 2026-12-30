// The bunny's head: a soft egg with two whisker cushions, a pink nose, front teeth and long rolled ears with a puffy lining. Hats find their own way round the ears (seat() in ../hats.js).
import {THREE,bake} from '../../../kit.js';import {hexOf} from '../../look.js';import {fur} from '../../plush.js';
import {plushSkull,bump,bumps,skullSkin,puff,dyed,fuzz,markings,muzzleHex,seamCrease,stitches,noseOf,lip,face,skins} from '../head.js';import {sin,cos,abs,min,max,sqrt,pow,PI,TAU,step,mix,blend,tone,put,blob,rope,rbox} from '../sculpt.js';
// the two whisker cushions: x from the middle, height, half width, half height, how far out; ny nose, my mouth
const MUZZLE={small:{x:.052,y:.196,w:.082,h:.064,z:-.262,d:.082,ny:.258,my:.19},buck:{x:.062,y:.2,w:.098,h:.076,z:-.26,d:.1,ny:.272,my:.19,teeth:1},puffy:{x:.078,y:.196,w:.12,h:.09,z:-.25,d:.115,ny:.284,my:.182,cheeks:1}};
// ears for the right side: the line they follow, and which way the lining looks along it; x, y = where they are sewn on, lean = outward
const UP={pts:[[0,-.03,0],[.012,.1,.004],[.034,.24,.012],[.05,.36,.03],[.052,.45,.058]],n:[[.2,0,-1],[.24,0,-1],[.3,.1,-1]],x:.128,y:.585,lean:.05,wide:.112},
 LOP={pts:[[0,-.02,0],[.05,.045,-.004],[.115,.035,-.012],[.165,-.07,-.024],[.182,-.22,-.042],[.176,-.39,-.064],[.158,-.53,-.085]],n:[[.1,-.5,-.85],[.05,-.3,-.95],[-.15,0,-1],[-.3,0,-.95],[-.35,0,-.94]],x:.165,y:.578,lean:0,wide:.1},
 BENT={pts:[[0,-.03,0],[.02,.12,.016],[.05,.25,.02],[.085,.335,-.02],[.115,.34,-.1],[.135,.27,-.16],[.145,.175,-.175]],n:[[.15,0,-1],[.15,0,-1],[.1,-.4,-.9],[0,-.9,-.2],[0,-.1,1]],x:.13,y:.585,lean:.08,wide:.118};
const V=p=>new THREE.Vector3(...p),keys=K=>t=>{const x=t*(K.length-1),i=min(K.length-2,x|0);return K[i].map((a,j)=>mix(a,K[i+1][j],x-i))};
/** Sweep a section along a curve: nrm(t) = the way the lining looks, sec(t,u) -> [across,out], dark(t,u) = crease. Rows from `tip` on go into a second skin (the dyed end). */
function sweep(G,pts,nrm,sec,nt,nu,dark,hex,hex2=hex,tip=2){const c=new THREE.CatmullRomCurve3(pts.map(V)),P=[],D=[],I=[[],[]];
 for(let j=0;j<=nt;j++){const t=1-pow(1-j/nt,1.55)/* rows close together at the tip, so it ends round */,p=c.getPoint(t),T=c.getTangent(t),N=V(nrm(t));N.addScaledVector(T,-N.dot(T)).normalize();const W=T.clone().cross(N);
  for(let i=0;i<nu;i++){const u=i/nu*TAU,[w,n]=sec(t,u),d=dark(t,u);P.push(p.x+W.x*w+N.x*n,p.y+W.y*w+N.y*n,p.z+W.z*w+N.z*n);D.push(d,d,d);if(j<nt){const a=j*nu+i,b=j*nu+(i+1)%nu;I[t>=tip?1:0].push(a,a+nu,b,b,a+nu,b+nu)}}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(D,3));g.setIndex([...I[0],...I[1]]);g.computeVertexNormals();
 I.forEach((x,i)=>{if(!x.length)return;const q=new THREE.BufferGeometry();for(const k of['position','color','normal'])q.setAttribute(k,g.attributes[k]);q.setIndex(x);const m=new THREE.Mesh(q.toNonIndexed(),fur(i?hex2:hex));m.castShadow=m.receiveShadow=true;G.add(m)})}
/** One long ear: a thick shell with rolled edges and a lining that lies in it like a cushion. */
function ear(G,E,s,hex,hex2,tip,lining){const pts=E.pts.map(p=>[p[0]*s,p[1],p[2]]),N=keys(E.n.map(p=>[p[0]*s,p[1],p[2]])),w=t=>E.wide*(.5+.5*step(0,.5,t))*sqrt(max(0,1-pow(max(0,(t-.55)/.45),2.6)))*(t<.02?.7:1),d=t=>.06*(.8+.2*step(0,.4,t))*sqrt(max(0,1-pow(max(0,(t-.7)/.3),3)));
 sweep(G,pts,N,(t,u)=>[w(t)*cos(u),d(t)*(sin(u)*(sin(u)>0?.22:1)+.62*cos(u)**2)],18,12,(t,u)=>max(.4*step(.14,0,t),sin(u)>.2?.16:0),hex,hex2,tip);
 sweep(G,pts,N,(t,u)=>{const e=sqrt(max(0,1-pow(abs(t*2-1.02),4)));return[w(t)*.7*e*cos(u),d(t)*(.12+(sin(u)>0?.46*sin(u)*e:.1*sin(u)))]},13,7,(t,u)=>abs(cos(u))>.9?.35:.3*step(.2,0,t),lining)}
export default {build(look,k,parts){const M=MUZZLE[look.muzzle]||MUZZLE.small,c=hexOf(look,'coat'),c2=hexOf(look,'coat2'),mk=look.marks,mc=muzzleHex(look),K=skins(c),km=skins(mc),hc=hexOf(look,'hairColor'),F=new THREE.Group(),
  B=[bump(-M.x,M.y,M.z,M.w,M.h,M.d),bump(M.x,M.y,M.z,M.w,M.h,M.d),bump(0,M.y+.012,M.z,M.w*.8,M.h*.8,M.d*.93),bump(0,M.y-.06,M.z,.058,.042,.07)];if(M.cheeks)B.push(bump(-.18,.192,-.13,.15,.118,.145),bump(.18,.192,-.13,.15,.118,.145));
 const S=plushSkull(look,k,{W:.33,D:.312,T:.335,B:.3,cy:.292,m:2,mb:2.25,ex:.134,ey:.368,ny:M.ny,my:M.my,bump:bumps(...B)});
 // the mask of a bunny is the Dutch one: both sides of the face and the ears in the second colour, a pale blaze down the middle
 const blaze=(x,y,z)=>{x=abs(x)/k;y/=k;z/=k;const w=(.04+.17*step(.37,.18,y))*step(.08,-.12,z);return min((x-w)*2,y-.12)};
 dyed(F,skullSkin(S,{n:34,m:19}),look,mk==='mask'?blaze:markings(look,S),seamCrease(S));stitches(F,S,c);
 // muzzle: two cushions, a small chin, the nose where they meet, three whisker dots on each
 const face2=mk==='mask'?c:mc;for(const s of[-1,1]){puff(F,face2,s*M.x*k,M.y*k,M.z*k,M.w*k,M.h*k,M.d*k,0,-s*.05,s*.06,15);if(M.cheeks)puff(F,face2,s*.18*k,.192*k,-.13*k,.15*k,.118*k,.145*k,0,0,0,16);
  for(const[x,y]of[[.6,.18],[.95,-.02],[.55,-.22]])blob(F,'matte',tone(face2,.62),...S.at(s*(M.x+M.w*x*.62)*k,(M.y+M.h*y*1.5)*k,.0005),.0062*k,.0062*k,.004*k,0,0,0,6)}
 puff(F,face2,0,(M.y+.012)*k,M.z*k,M.w*.8*k,M.h*.8*k,M.d*.93*k,0,0,0,10);puff(F,face2,0,(M.y-.06)*k,M.z*k,.058*k,.042*k,.07*k,0,0,0,10);
 noseOf(F,S,look,0xf0697c,.92);const kf=mk==='mask'?K:km;lip(F,S,kf);
 const dark=mk==='mask',tip=mk==='socks'?.6:2,pink=0xff9fae;
 for(const s of[-1,1]){const E=look.ears==='lop'?LOP:look.ears==='bent'&&s<0?BENT:UP,e=new THREE.Group(),G=new THREE.Group(),own=dark||mk==='patch'&&s>0?c2:c;
  ear(G,E,s,own,c2,tip,own===c2&&c2!==c?blend(c2,pink,.55):blend(c2,pink,mk==='none'?.25:.4));G.scale.setScalar(k);G.rotation.z=-s*E.lean;e.name='ear';e.position.set(s*E.x*k,E.y*k,.02*k);e.add(G);const m=bake(e).children;e.clear();e.add(...m);parts.head.add(e);parts[s<0?'earL':'earR']=e}
 face(look,S,K,F,hc,parts,{km:kf});
 // front teeth hang from the lip, whatever the mouth does
 if(M.teeth)for(const p in parts.mouths||{}){const mood=p==='calm'?look.face:p==='oh'?(look.face==='shocked'?'gritted':'shocked'):look.face==='grin'?'goofy':'grin',y={smile:-12,smirk:-7,bored:4,grumpy:4,shocked:24,grin:2,goofy:-1,tongue:-10}[mood];if(y===undefined)continue;
  const T=new THREE.Group(),u=S.W/300,yt=S.my+y*u,z=S.at(0,yt)[2]-.004*k;for(const s of[-1,1])put(T,rbox(.036*k,.056*k,.02*k,.009*k,1),'clay',(x,Y)=>blend(0xfffdf2,0xffeccb,step(.0,.03*k,Y)),s*.0185*k,yt-.022*k,z,.12,0,s*.04);const P=parts.mouths[p];P.add(...bake(T).children);const m=bake(P).children;P.clear();P.add(...m)}
 return{S,K,hc}},
 // cotton ball: a heap of soft tufts; long: a thin tail with a ball at its end
 tail(look,g){const c=hexOf(look,'coat'),c2=hexOf(look,'coat2'),t=look.tail,T=new THREE.Group(),w=look.marks==='none'||look.marks==='stripes'?blend(c,0xffffff,.55):c2,heap=(x,y,z,r)=>{puff(T,w,x,y,z,r,r,r*.9,0,0,0,10);for(let i=0;i<10;i++){const q=1-(i+.5)/10*2,a=i*2.4,h=sqrt(1-q*q);puff(T,w,x+cos(a)*h*r*.58,y+q*r*.58,z+sin(a)*h*r*.5,r*.58,r*.58,r*.56,0,0,0,8)}};
  if(t==='puff')heap(0,.015,.075,.112);else if(t==='long'){fuzz(T,rope([[0,0,-.01],[0,-.03,.1],[0,.03,.2],[0,.13,.25]],q=>.036-.008*q,10,8),c);heap(0,.17,.26,.062)}else return false;g.add(...bake(T).children);return true}};
