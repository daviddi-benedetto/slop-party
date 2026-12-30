// Heads and faces: the skull every hat and hairdo is fitted to, skin that glows warm, eyes, brows, noses, mouths, beards and glasses.
import {THREE,ball,bake,mesh,mat,extrude,glass,star as starShape} from '../../kit.js';
import {sin,cos,abs,min,max,sqrt,PI,hypot,sign,pow,TAU,step,bell,mix,blend,tone,put,blob,sheet,rope,rbox} from './sculpt.js';import {hexOf} from '../look.js';
const SHAPE={round:{W:.3,T:.312,D:.292},egg:{W:.28,T:.338,D:.285,jaw:-.16},square:{W:.285,T:.305,D:.275,q:.72,p:.8,jaw:.05},wide:{W:.335,T:.285,D:.295,jaw:.03},long:{W:.262,T:.365,D:.275,q:.9,jaw:.04},pear:{W:.29,T:.325,D:.288,jaw:.2}};
/** The skull as a formula. P(a,e,out): a = angle from the front (+ = right), e = height angle. at(x,y,out): the point of the face at x,y. */
export function skull(look,big=1){const s=SHAPE[look.head],W=s.W*big,T=s.T*big,D=s.D*big,q=s.q||1,p=s.p||1,J=s.jaw||0,cy=T*.86,pw=(v,k)=>k===1?v:sign(v)*pow(abs(v),k),K=y=>1-J*max(-1,min(1,(y-cy)/T));
 const push=(x,y,z,o)=>{if(!o)return[x,y,z];const a=x/W/W,b=(y-cy)/T/T,c=z/D/D,l=hypot(a,b,c)||1;return[x+a/l*o,y+b/l*o,z+c/l*o]};
 const P=(a,e,o=0)=>{const y=cy+T*pw(sin(e),p),c=pw(max(0,cos(e)),p)*K(y);return push(W*c*pw(sin(a),q),y,-D*c*pw(cos(a),q),o)};
 const at=(x,y,o=0)=>{const t=max(-.999,min(.999,(y-cy)/T)),e=Math.asin(pw(t,1/p)),c=pw(cos(e),p)*K(y),X=min(1,abs(x)/(W*c)),sa=pow(X,1/q),z=-D*c*pow(sqrt(max(0,1-sa*sa)),q);return push(x,y,z,o)};
 const E=y=>Math.asin(max(-1,min(1,pw((y-cy)/T,1/p))));return{W,T,D,cy,P,at,E,K,big,ex:.112*big*(look.head==='long'||look.head==='egg'?.92:1),ey:cy+.03*big,my:cy-.158*big*(T/big>.33?1.08:1),ny:cy-.045*big}}
/** Skin shades of one tone. Dark skin is lit by its own warm light: the high spots are a brighter, redder brown, never pale. */
export function skins(hex){const l=new THREE.Color(hex).getHSL({},THREE.SRGBColorSpace).l,dark=step(.55,.25,l);return{base:hex,lit:tone(hex,1.05+.24*dark,1+.1*dark,.004),deep:tone(hex,.8+.06*(1-dark),mix(.72,1.08,dark),-.012),warm:blend(hex,mix(0,1,dark)>.5?0xc2502c:0xf0604a,.3-.06*dark),lip:blend(tone(hex,mix(.8,.7,dark),mix(.62,1.05,dark),-.025),0xb0444a,mix(.38,.3,dark)),line:tone(hex,.36-.1*dark,.9,-.01),dark}}
const T0=new THREE.Vector3();
/** A strip on the face between a lower and an upper line; its rim dips under the skin so it looks set in. */
const band=(S,G,fin,col,w,lo,up,out,puff=0,cx=0,n=14)=>put(G,sheet(n,5,(u,v)=>{const x=(u*2-1)*w,y=mix(lo(u*2-1),up(u*2-1),v),k=min(1,min(u,1-u)*7,min(v,1-v)*7+.001);return S.at(cx+x,y,-.006+(out+.006)*sqrt(k)+puff*sqrt(max(0,sin(PI*v)*sin(PI*u))))},{wrap:false}),fin,col);
const line=(S,G,pts,r,col,out=.002,fin='clay',n=14)=>put(G,rope(pts.map(([x,y])=>S.at(x,y,out)),r,n,6),fin,col);

function eyeball(G,x,y,z,ry,r,o){const e=new THREE.Group();e.position.set(x,y,z);e.rotation.set(-.04,ry,0);const p=o.pupil??.4,i=o.iris??.72,vs=[0,p*.6,p-.012,p+.012,(p+i)/2,i-.014,i+.014,1,1.3,1.7,2].map(q=>q/2),c=new THREE.Color(),K=o.color,hi=tone(K,1.75,1.15),lo=tone(K,.72,1.1),ink=0x120c0a,white=0xfffdf8,rim=tone(K,.32,1);
 const f=(u,v)=>{const t=v*2,a=u*TAU,s=sin(t);return[s*cos(a)*r,s*sin(a)*r*1.16,-cos(t)*r*.78]},ax=o.turn?[sin(o.turn[0]),sin(o.turn[1]||0)]:[0,0];
 const g=sheet(20,0,f,{vs});const pos=g.attributes.position;put(e,g,'shiny',(X,Y,Z)=>{const t=Math.atan2(hypot(X/r,Y/r/1.16),-Z/r/.78);return t<p?ink:t<i?t>i-.03?rim:blend(lo,hi,step(.5,-.62,Y/r)):white});
 e.children[0].rotation.set(o.turn?.[1]||0,-(o.turn?.[0]||0),0);
 const spot=(u,v,s)=>{const w=sqrt(1-u*u-v*v);const m=blob(e,'shiny',0xffffff,u*r*1.0,v*r*1.16,-w*r*.79,s*r,s*r*1.15,r*.05,0,0,0,10);m.rotation.set(v*.9,-u*1.1,0);m.castShadow=false};spot(.3,.42,.2);spot(-.3,-.3,.1);G.add(e);return e}
/** Upper lid from height angle el up; roll tilts it. */
const lid=(G,x,y,z,ry,r,el,roll,col,k=1.09,bottom=PI/2)=>put(G,sheet(12,6,(u,v)=>{const a=(u-.5)*PI*1.12,e=v===0?el:mix(el,bottom,(v*6-1)/5),q=v===0?.98:k;return[sin(a)*cos(e)*r*q,sin(e)*r*1.16*q,-cos(a)*cos(e)*r*.8*q]},{wrap:false}),'clay',col,x,y,z,-.04,ry,roll);

export function buildHead(look,big,parts){const S=skull(look,big),K=skins(hexOf(look,'skin')),head=parts.head,F=new THREE.Group(),{W,T,D,cy,P,at,ex,ey,my,ny}=S,hc=hexOf(look,'hairColor'),blush=look.cheeks==='blush'?.85:.35;
 // skull with painted warmth: cheeks, nose and chin redder, brow and cheekbones brighter, under the jaw deeper
 put(F,sheet(36,24,(u,v)=>P(u*TAU-PI,mix(PI/2,-PI/2,v))),'clay',(x,y,z,nx,yy)=>{const fr=step(.05,-.12,z),ch=max(bell(hypot(abs(x)-ex*1.35,y-ny+.02*big),.07*big))*fr,up=max(bell(hypot(x*.7,y-cy-T*.5),.13),bell(hypot(abs(x)-ex*1.2,y-ny-.03*big),.05))*fr;let c=blend(K.base,K.lit,up*.75);c=blend(c,K.warm,ch*blush);return blend(c,K.deep,.75*step(cy-T*.62,cy-T*.95,y))});
 put(F,sheet(20,4,(u,v)=>{const a=u*TAU,r=mix(.128,.15,v)*(1+.12*(1-v)*(1-v))*min(big,1.05);return[sin(a)*r,mix(.09,-.16,v),-cos(a)*r*.95+.012]}),'clay',(x,y)=>blend(K.deep,K.base,step(.0,-.1,y)));
 // ears
 for(const s of[-1,1]){const g=new THREE.Group();g.position.set(s*(W*S.K(cy)-.008),cy-.012,.015);g.rotation.set(0,-s*.35,-s*.1);blob(g,'clay',(x,y,z)=>blend(K.warm,K.base,.55),s*.03,0,0,.05,.072,.034);blob(g,'clay',K.deep,s*.036,.004,-.02,.029,.046,.018,0,0,0,12);blob(g,'clay',K.base,s*.012,-.01,-.032,.018,.024,.014,0,0,0,10);F.add(g)}
 // nose
 const nz=(y,o=0)=>at(0,y,o),N=look.nose,nose=(x,y,z,...q)=>blob(F,'clay',(X,Y,Z)=>blend(K.base,Y>.2?K.lit:K.warm,Y>.2?.5:.55),x,y,z,...q);{const[,y0,z0]=nz(ny);
  if(N==='button')nose(0,y0,z0-.016,.044,.04,.04);else if(N==='potato'){nose(0,y0-.004,z0-.026,.064,.056,.056)}else if(N==='wide'){nose(0,y0,z0-.018,.046,.044,.042);for(const s of[-1,1])nose(s*.042,y0-.012,z0-.006,.034,.03,.032)}
  else if(N==='long'){put(F,rope([[0,ny+.075,nz(ny+.075)[2]+.012],[0,ny+.03,z0-.022],[0,ny-.03,z0-.052],[0,ny-.052,z0-.036]],t=>.022+.02*t,12,12),'clay',(x,y,z)=>blend(K.base,K.warm,step(ny+.03,ny-.04,y)*.6))}
  else{put(F,sheet(16,8,(u,v)=>{const a=u*TAU,r=.042*pow(v,.7);return[cos(a)*r,ny+.012-.02*(1-v)+sin(a)*r*.95,z0+.014-.1*(1-v)]}),'clay',(x,y,z)=>blend(K.base,K.warm,step(z0-.03,z0-.09,z)*.8))}}
 // mouth
 const M=look.face,b=big,mw=.108*b,ink=0x4a1219,Tn=new THREE.Group(),dim=(x,y)=>blob(F,'clay',K.deep,...at(x,y,-.004),.012,.016,.01,0,0,0,8),lip=(p,r=.0085)=>line(S,F,p,r*b,K.line,.0015);
 const arc=(w,y,d,sk=0)=>[-1,-.6,-.2,.2,.6,1].map(t=>[t*w,y+d*t*t+sk*t]);
 const open=(w,lo,up,o={})=>{band(S,F,'clay',ink,w,lo,up,.004);if(o.tongue)band(S,F,'clay',0xe8606c,w*.6,x=>lo(x*.6)+.004,x=>mix(lo(x*.6),up(x*.6),.5-.12*x*x),.006,.012);if(o.teeth)band(S,F,'shiny',0xfffaf0,w*.86,x=>mix(up(x*.86),lo(x*.86),o.teeth),x=>up(x*.86)-.002,.0085,.004);
  const top=[],bot=[];for(let i=-6;i<=6;i++){const t=i/6;top.push([t*w,up(t)]);bot.push([t*w,lo(t)])}line(S,F,top,.0085*b,K.lip,.003,'clay',20);line(S,F,bot,.0105*b,K.lip,.003,'clay',20)};
 if(M==='smile'){lip(arc(mw,my-.024,.05),.0095);dim(-mw-.004,my+.03);dim(mw+.004,my+.03)}
 else if(M==='smirk'){lip([[-.05*b,my-.006],[-.01*b,my-.012],[.04*b,my-.002],[.088*b,my+.03]]);dim(.096*b,my+.036)}
 else if(M==='bored'){lip([[-.06*b,my-.002],[0,my],[.06*b,my-.004]]);lip([[-.02*b,my-.03],[.02*b,my-.03]],.005)}
 else if(M==='grumpy'){lip(arc(mw*.85,my+.012,-.034));band(S,F,'clay',K.lip,.035*b,x=>my-.028,x=>my-.004,.003,.01)}
 else if(M==='grin')open(.115*b,x=>my-.062*b*sqrt(max(0,1-x*x))+.02*x*x,x=>my+.02*b*(.4+x*x),{teeth:.42,tongue:1});
 else if(M==='tongue'){open(.085*b,x=>my-.05*b*sqrt(max(0,1-x*x))+.012*x*x,x=>my+.012*b*(.4+x*x),{teeth:.3});const p=at(0,my-.02*b,.004),q=at(0,my-.085*b,.022);put(F,sheet(14,8,(u,v)=>{const a=u*TAU,r=.036*b*sqrt(max(0,1-pow(max(0,v*1.7-.7),2)))*min(1,v*8+.3);return[cos(a)*r+.012*v,mix(p[1],q[1],v)+.0,mix(p[2],q[2],v)-.012*sin(PI*v)+sin(a)*.013]}),'shiny',(x,y,z)=>blend(0xe8606c,0xc23a4c,bell(x-.006,.006)))}
 else if(M==='gap'){open(.1*b,x=>my-.05*b*sqrt(max(0,1-x*x))+.016*x*x,x=>my+.016*b*(.4+x*x),{teeth:.5,tongue:1});band(S,F,'clay',ink,.011*b,x=>my-.02*b,x=>my+.008*b,.0135,0,.012*b,4)}
 else if(M==='goofy'){open(.1*b,x=>my-.075*b*sqrt(max(0,1-x*x))+.02*x,x=>my+.012*b+.022*b*x,{tongue:1});band(S,F,'shiny',0xfffaf0,.021*b,x=>my-.02*b,x=>my+.012*b,.01,.004,-.024*b,6);band(S,F,'shiny',0xfffaf0,.021*b,x=>my-.017*b,x=>my+.017*b,.01,.004,.03*b,6)}
 else if(M==='buck'){lip(arc(mw*.8,my-.004,.026));for(const s of[-1,1]){const p=at(s*.0195*b,my-.024*b,.006);put(F,rbox(.036*b,.046*b,.018,.008),'shiny',0xfffaf0,...p,-.12,0,0)}}
 else if(M==='shocked'){open(.044*b,x=>my-.05*b*sqrt(max(0,1-x*x)),x=>my+.042*b*sqrt(max(0,1-x*x)),{tongue:1})}
 else if(M==='kissy'){for(const[y,s]of[[.012,1],[-.012,.9]])for(const x of[-1,1])blob(F,'clay',blend(K.lip,0xe04a5c,.45),...at(x*.013*b,my+y*b,.012),.022*b*s,.0145*b,.022,0,0,-x*.25,12);blob(F,'clay',ink,...at(0,my,.028),.009,.006,.006,0,0,0,8)}
 else if(M==='gritted'){open(.098*b,x=>my-.034*b*sqrt(max(0,1-x**4)),x=>my+.024*b*sqrt(max(0,1-x**4)),{});band(S,F,'shiny',0xfffaf0,.088*b,x=>my-.027*b*sqrt(max(0,1-x**4)),x=>my+.017*b*sqrt(max(0,1-x**4)),.008,.004);line(S,F,[[-.084*b,my-.004],[0,my-.005],[.084*b,my-.004]],.0028,ink,.013);for(let i=-3;i<=3;i++)line(S,F,[[i*.023*b,my+.015*b],[i*.023*b,my-.024*b]],.0025,ink,.013,'clay',4)}
 // cheeks
 if(look.cheeks==='freckles')for(const s of[-1,1])for(const[x,y]of[[-.02,.012],[.012,.018],[.034,0],[-.006,-.012],[.02,-.02],[-.034,-.006]])blob(F,'clay',blend(K.deep,0xa8481f,.45),...at(s*(ex*1.22+x),ny+.004+y,-.001),.0072,.0065,.004,0,0,0,6);
 if(look.cheeks==='mole')blob(F,'clay',tone(K.base,.32),...at(mw*1.08,my+.052*b,.001),.0105,.0105,.008,0,0,0,8);
 if(look.cheeks==='plaster'){const g=new THREE.Group(),p=at(ex*1.4,ny-.012,.006),nr=at(ex*1.4,ny-.012,.1);g.position.set(...p);g.lookAt(T0.set(...nr));g.rotateZ(.5);const pc=0xf6b98a;put(g,rbox(.098,.034,.011,.0052),'clay',K.dark>.4?0xc98a5a:pc);put(g,rbox(.034,.034,.016,.006),'clay',0xffe6cc);F.add(g)}
 // brows: the mood has a say in them too
 const B=look.brows,moody={grumpy:.03,gritted:.026,shocked:-.02,smirk:0}[M]||0,rise={shocked:.028,grin:.008,bored:-.008}[M]||0,bc=look.hair==='bald'||hc!==0xf6f0e6?tone(hc,hc<0x303030?1:.78):0xd8d2c8,by=ey+(look.eyes==='dot'?.085:.104)*b+rise;
 if(B==='mono')line(S,F,[[-ex-.05*b,by-.008],[-ex*.5,by+.012],[0,by-.006],[ex*.5,by+.012],[ex+.05*b,by-.008]],t=>.0155*b*(1-.45*pow(abs(t*2-1),3)),bc,.006,'matte',22);
 else if(B!=='none')for(const s of[-1,1]){const tl=(({angry:.034,worried:-.03}[B]||0)+moody)*b,up=B==='raised'&&s>0?.034:0,w=.056*b,r={thick:.0185,thin:.0075,angry:.0155}[B]||.0125;line(S,F,[[s*(ex-w),by-tl+up*.6],[s*(ex-w*.2),by+.012-tl*.2+up],[s*(ex+w),by-.006+tl*.55+up*.8]],t=>r*b*(s>0?1:1)*(1-.5*pow(t,3)),bc,.006,'matte',12)}
 // eyes
 const O=new THREE.Group(),X=new THREE.Group(),L=new THREE.Group(),kind=look.eyes,col=hexOf(look,'eyeColor'),r=(kind==='wide'?.071:kind==='dot'?.041:.0625)*b;
 for(const s of[-1,1]){const p=at(s*ex,ey),ry=-s*min(.42,ex/W*.9),z=p[2]+r*(kind==='dot'?.28:.3),turn=kind==='crossed'?[-s*.5,.05]:[-s*.12,0];
  if(kind==='dot'){blob(O,'shiny',0x17110f,p[0],p[1],z,r,r*1.22,r*.75,-.04,ry,0,16);for(const[u,v,q]of[[.32,.42,.26],[-.34,-.4,.12]]){const m=blob(O,'shiny',0xffffff,p[0]+u*r,p[1]+v*r*1.22,z-sqrt(1-u*u-v*v)*r*.77,q*r,q*r*1.1,r*.06,v*.9,-u*1.1+ry,0,8);m.castShadow=false}}
  else{eyeball(O,p[0],p[1],z,ry,r,{color:col,turn,pupil:kind==='wide'?.27:.42,iris:kind==='wide'?.5:.74});const q=[p[0],p[1],z,ry,r];
   put(O,new THREE.TorusGeometry(1,.075,5,20),'clay',K.deep,p[0],p[1],z-.002,-.04,ry,0,[r*1.02,r*1.17,r*.9]);
   if(kind==='sleepy'){lid(O,...q,.02,-s*.05,blend(K.base,K.deep,.35));lid(O,...q,-.75,0,blend(K.base,K.deep,.25),1.07,-PI/2)}else if(kind==='sharp')lid(O,...q,.34,-s*.34,blend(K.base,K.deep,.35));else if(kind!=='wide')lid(O,...q,kind==='lashes'?.62:.78,s*.06,blend(K.base,K.deep,.3));
   if(kind==='lashes'){const g=new THREE.Group();g.position.set(...q.slice(0,3));g.rotation.set(-.04,ry,s*.06);const e=.62,pt=(a,k=1.1,dy=0)=>[sin(a)*cos(e)*r*k,sin(e)*r*1.16*k+dy,-cos(a)*cos(e)*r*.8*k];put(g,rope([-1.35,-.8,0,.8,1.35].map(a=>pt(a)),.0065*b,14,6),'clay',0x1a1210);for(const[a,k,d]of[[.95,1.5,.014],[1.25,1.55,.006],[.62,1.42,.022]])put(g,rope([pt(s*a),pt(s*a,(1.1+k)/2,d*.4),pt(s*a,k,d)],t=>.0062*b*(1-.6*t),5,5),'clay',0x1a1210);O.add(g)}}
  const R=max(r,.05*b);for(const a of[-1,1])put(X,rbox(R*2.1,R*.46,.026,.012),'clay',0x1a1210,p[0],p[1],p[2]-.006,0,ry,a*PI/4);
  put(L,ball(1,14),'clay',blend(K.base,K.deep,.3),p[0],p[1],z,-.04,ry,0,[r*1.12,r*1.27,r*.92]);const g=new THREE.Group();g.position.set(p[0],p[1],z);g.rotation.set(-.04,ry,0);put(g,rope([-.85,-.45,0,.45,.85].map(u=>{const v=-.3+.32*u*u;return[u*r*1.12,v*r*1.27,-r*.92*sqrt(max(0,1-u*u-v*v))-.001]}),.0075*b,10,6),'clay',0x1a1210);L.add(g)}
 beard(look,S,K,F,hc,parts);glasses(look,S,F,parts,r);
 head.add(...bake(F).children);const E={open:bake(O),ko:bake(X),lids:bake(L)};E.ko.visible=E.lids.visible=false;head.add(E.open,E.ko,E.lids);parts.eyes=E;return{S,K,hc}}

function beard(look,S,K,F,hc,parts){const k=look.beard;if(k==='none')return;const{at,P,E,W,T,D,cy,my,ny,big:b}=S,c=tone(hc,.93),shade=(x,y,z)=>blend(c,tone(hc,.68),.5+.5*sin(x*210+3*sin(y*50)))
 ,shell=(a0,a1,top,bot,th,drop,n=26)=>put(F,sheet(n,10,(u,v)=>{const a=mix(a0,a1,u),e=mix(E(top(a)),bot,v),q=sqrt(max(0,sin(PI*min(1,v*.5+.02)))*min(1,min(u,1-u)*9))*min(1,v*6),p=P(a,e,-.008+(th(a)+.008)*q*(1+.1*sin(a*30)));p[1]-=drop*pow(v,2)*bell(a,.85);p[2]-=drop*.35*pow(v,1.5)*bell(a,.8);return p},{wrap:false}),'matte',shade);
 const st=(pts,r)=>{for(const s of[-1,1])put(F,rope(pts.map(([x,y,o=.014])=>{const p=at(s*x*b,ny+y*b,o);return p}),r,14,9),'matte',shade)};
 const mt=ny-.062*b;
 if(k==='stache')st([[.004,-.05,.016],[.04,-.052,.02],[.078,-.068,.014],[.1,-.085,.006]],t=>.0215*b*(1-.75*t*t));
 if(k==='handlebar')st([[.004,-.052,.018],[.05,-.06,.022],[.1,-.07,.02],[.142,-.052,.024],[.15,-.016,.034],[.13,-.002,.036]],t=>.0225*b*(1-.72*t));
 if(k==='walrus'||k==='wizard'||k==='full')st([[.002,-.054,.024],[.045,-.058,.032],[.085,-.088,.028],[.105,-.14,.018]],t=>(k==='walrus'?.038:.03)*b*(1-.6*t*t));
 if(k==='goatee'){st([[.012,-.056],[.06,-.062],[.09,-.1],[.088,-.15]],t=>.013*b);shell(-.42,.42,()=>my-.055*b,-1.25,()=>.045,.05,14)}
 if(k==='soul')put(F,rope([at(0,my-.045*b,.004),at(0,my-.075*b,.02),at(.004,my-.115*b,.03)],t=>.022*b*(1-.6*t),10,9),'matte',shade);
 const side=(lo,hi)=>a=>mix(lo,hi,step(.42,1.25,abs(a)));
 if(k==='short')shell(-1.5,1.5,side(my-.045*b,cy+.04),-1.3,()=>.018,0);
 if(k==='full')shell(-1.52,1.52,side(my-.042*b,cy+.05),-1.35,a=>.05+.02*bell(a,.7),.09);
 if(k==='wizard'){shell(-1.45,1.45,side(my-.042*b,cy+.04),-1.3,a=>.045,.05);const J=new THREE.Group(),p=at(0,my-.1*b,-.01);J.name='beard';J.position.set(0,p[1],p[2]);put(J,sheet(18,14,(u,v)=>{const a=u*TAU,r=.125*pow(1-v,.75)*(1+.1*sin(a*7+v*5))*min(1,v*9+.55)+.004;return[sin(a)*r+.02*sin(v*5),-.4*v+.03,-.045-.075*sin(v*2)+-cos(a)*r*.62]}),'matte',(x,y,z)=>shade(x*.6,y*.4,z));parts.head.add(...[J]);parts.jiggle.push(J)}
 if(k==='chops')for(const s of[-1,1])put(F,sheet(12,12,(u,v)=>{const y=mix(cy+.06,my-.05*b,v),w=mix(.35,.8,step(.2,.9,v)),a=s*(1.5-w*u-.1*v),q=sqrt(max(0,sin(PI*u)*sin(PI*min(.98,v*.93+.05))));return P(a,E(y),-.006+.05*q*(1+.1*sin(v*30)))},{wrap:false}),'matte',shade)}

const outline={round:t=>[cos(t),sin(t)],square:t=>[sign(cos(t))*pow(abs(cos(t)),.45)*1.1,sign(sin(t))*pow(abs(sin(t)),.45)*.82],aviator:t=>[cos(t)*(1.12-.12*sin(t)),sin(t)*.95-.1+(sin(t)<0?-.12*cos(t)*0:0)],heart:t=>{const s=sin(t);return[1.18*s*s*s,(13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t))/14.2+.08]},star:t=>{const k=(t/TAU*5+.25)%1,q=abs(k-.5)*2,r=mix(.62,1.34,pow(q,1.15));return[cos(t)*r,sin(t)*r]},threed:t=>[sign(cos(t))*pow(abs(cos(t)),.35)*1.2,sign(sin(t))*pow(abs(sin(t)),.35)*.74]};
function glasses(look,S,F,parts,er){const k=look.glasses;if(k==='none')return;const{at,P,W,D,ex,ey,E,big:b}=S,r=(k==='monocle'?.074:k==='goggles'?.088:k==='star'?.086:.078)*b,z0=at(ex,ey)[2]-er*.62-.02,ring=(f,x,y,z,ry,R,fin,c,lens,lf)=>{const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;
  put(g,new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...Array(40)].map((_,i)=>{const[a,q]=f(i/40*TAU);return new THREE.Vector3(a*r,q*r,0)}),true),36,R,6,true),fin,c);
  if(lens!==undefined){const l=sheet(30,2,(u,v)=>{const[a,q]=f(u*TAU),s=1-v;return[a*r*s,q*r*s,-.012*(1-s*s)]});lf?g.add(Object.assign(mesh(l,lf),{castShadow:false})):put(g,l,'shiny',lens)}F.add(g)};
 if(k==='patch'){const s=1,p=at(s*ex,ey,.0);const a0=Math.atan2(p[0],-p[2]);put(F,sheet(26,5,(u,v)=>{const t=u*TAU,q=v;const y=ey+sin(t)*q*r*1.02-(sin(t)<0?.012*q:0),x=s*ex+cos(t)*q*r*1.05,o=er*.72*sqrt(max(0,1-q*q))+.012-.014*step(.9,1,q);return at(x,y,o+.004)}),'matte',0x23222a);put(F,sheet(48,0,(u,v)=>{const a=u*TAU,y=ey+.012+.085*b*sin(a-a0-.0)*-1*.9+.03,h=(v<.5?v*4-1:3-v*4)*.011,o=(v>.1&&v<.45)?.0075:.001;return P(a,E(y+h),o)},{vs:[0,.12,.38,.5]}),'matte',0x23222a);return}
 const fr={round:[0xc08a2e,'metal'],square:[0x26242a,'shiny'],shades:[0x17171b,'shiny'],aviator:[0xd9b250,'metal'],star:[0xffc93a,'shiny'],heart:[0xff5f8f,'shiny'],goggles:[0x3a4050,'matte'],monocle:[0xe0b040,'metal'],threed:[0xf6f2ea,'matte']}[k],R={square:.0098,shades:.0105,goggles:.021,star:.0105,heart:.0105,threed:.012}[k]||.0068,f=outline[k]||(k==='shades'?outline.square:outline.round);
 for(const s of k==='monocle'?[1]:[-1,1]){const ry=-s*.2,lens={shades:0x15161c,aviator:0x4a5a3a,star:0xff8a3a,heart:0xe23a6e,goggles:0xffffff,monocle:0xffffff}[k]??(k==='threed'?(s<0?0xe23b34:0x1fa8d8):undefined);ring(k==='star'||k==='heart'?t=>f(t+(k==='star'?TAU/20:0)):f,s*ex*1.06,ey,z0,ry,R*b,fr[1],fr[0],lens,k==='goggles'?glass(0x9fe0ff,.28):k==='monocle'?glass(0xdff4ff,.22):null);
  if(k==='monocle'){const p=at(ex*1.5,ey-.1*b,.01);put(F,rope([[ex*1.06+.03,ey-r,z0],[ex*1.5,ey-.13*b,z0+.02],[W*.93,ey-.2*b,-.09],[W*.8,ey-.33*b,-.05]],.0042,16,5),'metal',fr[0]);return}
  const x1=s*(ex*1.06+r*(k==='round'||k==='goggles'?1:1.1)*.98),ear=P(s*1.62,E(ey+.02),.012);if(k!=='goggles')put(F,rope([[x1,ey+.012,z0+.016],[s*(W*S.K(ey)+.016),ey+.02,z0*.42],[ear[0],ey+.022,.03]],R*b*.95,12,6),fr[1],fr[0])}
 const yb=ey+(k==='threed'?.03:.012)*b;put(F,rope([[-(ex*1.06-r*.95),yb,z0+.004],[0,yb+.014*b,z0-.012],[ex*1.06-r*.95,yb,z0+.004]],R*b,8,6),fr[1],fr[0]);
 if(k==='aviator')put(F,rope([[-(ex-r*.5),ey+r*.86,z0],[0,ey+r*.86,z0-.012],[ex-r*.5,ey+r*.86,z0]],R*b,8,6),fr[1],fr[0]);
 if(k==='goggles')put(F,sheet(40,0,(u,v)=>{const a=mix(.62,TAU-.62,u),h=(v<.5?v*4-1:3-v*4)*.026,o=(v>.1&&v<.45)?.016:.002;return P(a,E(ey+.01+h),o)},{wrap:false,vs:[0,.12,.38,.5]}),'matte',0xd8423a)}
