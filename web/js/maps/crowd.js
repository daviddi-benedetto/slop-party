// The crowd in the stands: 600 to 900 small plush toys and people who sit, chat, follow the fight with their heads and jump up where they saw a knockout best.
// At most eight draw calls and 150,000 triangles for all of them (see 4). All movement is worked out on the graphics card from a few numbers per fan (seat, seed, temper, team) and a short list of things that happened (E).
// No vibrating: every fan keeps one tempo for life (.66 to 1 hop a second), only HOW MUCH they move changes, and everything that starts or ends is eased.
import {THREE,C,TEAMS} from '../kit.js';
import {bus,rng,clamp,damp,rand} from '../util.js';
import {G} from '../game/state.js';
const PI=Math.PI,SLOTS=8,ROW=8,FULL=840;                         // things remembered at once, numbers per thing, how many fans fill the stands
export const WHAT={cheer:0,scarf:1,clap:2,ooh:3,wave:4};
/* ---------- 1. What one fan does at time t. Plain numbers only, so the very same text runs as shader code and, in the tests, as JavaScript ---------- */
export const FEEL=`
float r1=fract(s*17.31),r2=fract(s*41.77),r3=fract(s*91.13),r4=fract(s*7.77+.3),r5=fract(s*133.7);
float up=0.,joy=0.,clp=0.,scf=0.,ooh=0.;
for(int i=0;i<${SLOTS};i++){int o=i*${ROW};float pw=E[o+3],a=t-E[o+2],du=E[o+5];if(pw<=0.||a<0.||a>du*1.4+26.)continue;
 float kd=E[o+4],dx=px-E[o],dz=pz-E[o+1],d=sqrt(dx*dx+dz*dz);
 if(kd>3.5){float w=a-fract(atan(dx,dz)/6.2832+1.5)*19.-r1*.22;float q=smoothstep(0.,.55,w)*(1.-smoothstep(.75,1.7,w))*step(.12,r3);up=max(up,q);joy=max(joy,q*.8);continue;}
 a-=.14+r1*.5+d/34.;                                                                    // the news travels through the stands
 float mine=abs(E[o+6]-T)<.5?1.:0.,foe=abs(E[o+7]-T)<.5?1.:0.;
 float w=smoothstep(.0,.5,pw*(.5+m*.8)+mine*.3-foe*.5-min(d,60.)*(kd>3.2?.06:.0045)-r2*.42);       // how much it takes this one: some never look up from their drink
 float L=du*(.65+r3*.7),q=smoothstep(0.,.5,a)*(1.-smoothstep(L,L+1.3,a));
 if(kd<.5){up=max(up,q*smoothstep(.15,.6,w));joy=max(joy,q*w);clp=max(clp,smoothstep(L*.7,L,a)*(1.-smoothstep(L+1.6,L+2.8,a))*step(.45,r4)*w);ooh=max(ooh,q*foe*.8*(1.-w));}
 else if(kd<1.5){float k=q*max(mine,step(.93,r5));scf=max(scf,k*hS);up=max(up,k);joy=max(joy,k*(1.-hS)*.7);clp=max(clp,q*(1.-mine)*step(.6,r4)*.9);}
 else if(kd<2.5){clp=max(clp,q*step(.18,r4));up=max(up,q*step(.62,r2));}
 else{ooh=max(ooh,q*w);up=max(up,q*w*step(.75,r4));}}
clp*=(1.-joy)*(1.-scf)*(1.-max(hF,hN));ooh*=1.-joy;
float TAU=6.2832,c1=fract(t/(24.+r1*17.)+r2),c2=fract(t/(19.+r3*15.)+r4),busy=max(max(joy,scf),max(clp,ooh));
float c3=fract(t/(38.+r5*44.)+r1*3.7),get=smoothstep(0.,.035,c3)*(1.-smoothstep(.1,.14,c3))*step(.6,r4)*(1.-busy),hail=get*step(.5,r3);up=max(up,get);   // on their own, one here and one there: stretch the legs, wave to a friend
float chat=smoothstep(0.,.05,c1)*(1.-smoothstep(.36,.41,c1))*(1.-busy)*(1.-mood*.7);   // turned to the neighbour for a while
float sip=smoothstep(0.,.05,c2)*(1.-smoothstep(.1,.15,c2))*hD*(1.-busy);
float slow=sin(t*(.42+r1*.3)+r2*TAU),slow2=sin(t*(.23+r3*.2)+r4*TAU);
float nr=smoothstep(-7.,7.,dB-dA),yaw=mix(yB,yA,nr)*(1.-chat)+(r3<.5?-1.:1.)*chat*(.85+.12*slow)+slow2*.14;
float hp=TAU*(t*(.66+.34*r1)+r2),hop=.5-.5*cos(hp);
float lift=up*.27+joy*joy*(.05+.13*m)*hop*up;                                           // metres above the seat
float lean=.05*slow+.16*mood*r3+.12*chat*slow2+.14*clp*.5-.16*sip-.1*joy+ooh*(r5<.5?-.2:.22),turn=-yaw*.36,sway=.045*slow2+joy*.09*sin(hp*.5)+scf*.13*sin(t*1.9+px*.12+pz*.12);
float hx=-.02+pit*.8*(1.-chat)-sip*.4+joy*-.16+.05*slow+ooh*.2,hy=-yaw*.64+ooh*.32*sin(t*2.9+r1*TAU),hz=.07*slow+.1*chat*sin(t*.9+r5*TAU);
float beat=.5-.5*cos(TAU*((t+r1*.1)/.72)),talk=chat*(.35+.3*sin(t*(1.1+r5*.8)+r1*TAU));
float aL=.62+.1*slow+talk*.9,aR=.66-.1*slow2+talk*(r5<.6?.5:1.1),oL=.12,oR=.12;
aR=mix(aR,1.12,hD);aR=mix(aR,2.05,sip);oR=mix(oR,-.42,sip);aR=mix(aR,1.45+.12*sin(t*1.3+r2*TAU),max(hF,hN*.6));
aL=mix(aL,2.45+.22*sin(t*(2.5+r2)+r5*TAU),hail);oL=mix(oL,.3+.2*sin(t*(2.5+r2)+r5*TAU+.6),hail);
aL=mix(aL,1.42,clp);aR=mix(aR,1.42,clp);oL=mix(oL,-.1-.42*beat,clp);oR=mix(oR,-.1-.42*beat,clp);
aL=mix(aL,2.35,ooh);oL=mix(oL,-.2,ooh);aR=mix(aR,2.35,ooh*(1.-hF)*(1.-hD));oR=mix(oR,-.2,ooh*(1.-hF)*(1.-hD));
aL=mix(aL,2.62+.2*sin(hp+r3*2.),joy);oL=mix(oL,.34+.16*sin(hp*.5+r4*3.),joy);aR=mix(aR,mix(2.62+.2*sin(hp+r4*2.),2.05+.12*sin(hp),hF),joy);oR=mix(oR,.34+.16*sin(hp*.5+r5*3.),joy);
float fist=joy*(1.-step(.34,r5)),over=joy*step(.76,r5)*(1.-hF);                               // not everybody throws both arms up: a third pumps one fist, a quarter claps above the head
aL=mix(aL,.95+.2*slow,fist*(1.-hD));oL=mix(oL,.3,fist);aR=mix(aR,2.3+.42*sin(hp+r3*2.),fist*(1.-hF));float bo=.5-.5*cos(TAU*t*(1.25+.3*r2)+r1*TAU);oL=mix(oL,-.02-.26*bo,over);oR=mix(oR,-.02-.26*bo,over);
aL=mix(aL,2.85,scf);aR=mix(aR,2.85,scf);oL=mix(oL,.34,scf);oR=mix(oR,.34,scf);
`;
const mix=(a,b,k)=>a+(b-a)*k,smoothstep=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
/** The same text as a JavaScript function, for tests and for counting who is up: feel({t,s,m,T,px,pz,E,…}) -> {lift,up,joy,…}. */
export const feel=(()=>{const js=FEEL.replace(/\/\/.*$/gm,'').replace(/\b(float|int) /g,'let ').replace(/let i=0/,'let i=0').replace(/\bfract\(/g,'fr('),f=new Function('q','fr','atan','sqrt','sin','cos','abs','min','max','step','mix','smoothstep',`const{t,s,m,T,px,pz,E,hS=0,hF=0,hN=0,hD=0,mood=0,yA=0,yB=0,dA=1,dB=9,pit=0}=q;${js};return{lift,up,joy,clp,scf,ooh,lean,turn,sway,hx,hy,hz,aL,aR,oL,oR}`);
 return q=>f(q,x=>x-Math.floor(x),Math.atan2,Math.sqrt,Math.sin,Math.cos,Math.abs,Math.min,Math.max,(a,x)=>x<a?0:1,mix,smoothstep)})();
/* ---------- 2. The parts a fan can be made of, in three finenesses: 0 = close by, 1 = across a yard, 2 = the far stands. A fan is built from its own parts only, never from hidden ones ---------- */
const J={leg:0,body:1,head:2,armL:3,armR:4,hand:5,band:6,mouth:7},S={fur:0,shirt:1,hat:2,team:3,cream:4,dark:5,pale:6,pants:7,cup:8},
 I={bear:1,bunny:2,cat:3,muzzle:4,beak:5,nose:6,cap:7,beanie:8,scarf:9,flag:10,finger:11,cup:12,bobble:13,hair:14};
function parts(q){const P=[],n=(...a)=>a[q],near=q<1,far=q>1,sp=(r,a,b)=>new THREE.SphereGeometry(r,a,b),cone=(r,h,k)=>new THREE.ConeGeometry(r,h,k,1,true),dome=(r,k)=>new THREE.SphereGeometry(r*n(1.01,1.06,1.09),n(12,6,5),n(4,2,2),0,PI*2,0,PI*k),
 put=(g,j,s,item=0,x=0,y=0,z=0,o={})=>{if(o.s)g.scale(...o.s);if(o.rx)g.rotateX(o.rx);if(o.rz)g.rotateZ(o.rz);if(o.ry)g.rotateY(o.ry);g.translate(x,y,z);const p=g.attributes.position.array,m=g.attributes.normal.array,at=new Map(),to=[],A=[],B=[],T=[];for(let i=0;i<p.length;i+=3){const k=[p[i],p[i+1],p[i+2],m[i],m[i+1],m[i+2]].map(x=>Math.round(x*500)).join();let q=at.get(k);if(q===undefined){at.set(k,q=A.length/3);A.push(p[i],p[i+1],p[i+2]);B.push(m[i],m[i+1],m[i+2])}to.push(q)}
  const ix=g.index?.array||to.map((_,i)=>i);for(let i=0;i<ix.length;i+=3){const a=to[ix[i]],b=to[ix[i+1]],c=to[ix[i+2]];if(a!==b&&b!==c&&a!==c)T.push(a,b,c)}P.push({j,s,item,w:o.w||0,n:A.length/3,p:A,m:B,i:T});g.dispose()},two=f=>{f(-1);f(1)};
 const limb=(r,l)=>near&&r<.08?new THREE.CapsuleGeometry(r,l,1,6):new THREE.CylinderGeometry(r,r*1.05,l+r,n(7,5,3),1,true),dot=r=>near?sp(r,5,3):far?new THREE.PlaneGeometry(r*1.7,r*1.7).rotateY(PI):new THREE.CircleGeometry(r,5).rotateY(PI),lat=(p,k)=>new THREE.LatheGeometry(p.map(v=>new THREE.Vector2(...v)),k);
 put(lat(n([[.12,0],[.24,.03],[.285,.14],[.27,.27],[.2,.42],[.09,.53]],[[.14,0],[.27,.06],[.28,.25],[.2,.42],[.09,.53]],[[.19,.01],[.285,.17],[.2,.42],[.09,.53]]),n(13,7,5)),J.body,S.shirt);
 put(sp(.25,n(14,8,6),n(9,5,4)),J.head,S.fur,0,0,.74,0,{s:[1.06,.96,1]});
 two(q=>{const arm=q<0?J.armR:J.armL;                                                     // seen from behind their right hand is at +x
  put(limb(.092,.2),J.leg,S.pants,0,q*.135,.1,-.2,{rx:PI/2});put(sp(.115,n(8,4,4),n(5,3,2)),J.leg,S.fur,0,q*.135,.12,-.37,{s:[.95,1.15,.8]});
  put(limb(.074,.17),q>0?J.armR:J.armL,S.shirt,0,q*.215,.32,0);put(sp(.085,n(7,4,3),n(5,3,2)),q>0?J.armR:J.armL,S.fur,0,q*.215,.13,0);
  put(dot(.032),J.head,S.dark,0,q*.092,.775,far?-.243:-.228,{s:[1,1.35,.6]});
  put(sp(.098,n(7,5,4),n(3,3,2)),J.head,S.fur,I.bear,q*.185,.945,.01,{s:[1,1,.62]});if(near)put(new THREE.CircleGeometry(.055,6).rotateY(PI),J.head,S.pale,I.bear,q*.185,.945,-.062);
  put(sp(.08,n(6,5,4),n(4,3,2)),J.head,S.fur,I.bunny,q*.105,1.13,.02,{s:[.95,2.7,.62],rz:-q*.12});if(near)put(new THREE.CircleGeometry(.042,6).rotateY(PI),J.head,S.pale,I.bunny,q*.105,1.13,-.036,{s:[.9,3.4,1],rz:-q*.12});
  put(cone(.105,.2,n(6,4,3)),J.head,S.fur,I.cat,q*.165,.98,.01,{s:[1,1,.65],rz:-q*.32});
  if(!far){put(new THREE.CylinderGeometry(.012,.012,.24,n(4,3),1,true),J.head,S.dark,I.bobble,q*.1,1.07,0,{rz:-q*.35});put(sp(.06,n(6,4),n(4,2)),J.head,S.team,I.bobble,q*.145,1.21,0)}});
 put(sp(.11,n(7,5,4),n(4,3,2)),J.head,S.pale,I.muzzle,0,.685,-.2,{s:[1.1,.78,.72]});put(dot(.036),J.head,S.dark,I.muzzle,0,.725,-.285,{s:[1.25,.85,.8]});
 put(cone(.1,.17,n(8,5,4)),J.head,S.hat,I.beak,0,.71,-.3,{rx:-PI/2,s:[1.25,1,.6]});put(far?cone(.036,.04,3):sp(.036,n(6,4),n(4,2)),J.head,S.fur,I.nose,0,.725,-.25,far?{rx:-PI/2}:{});
 if(near)put(sp(.05,6,3),J.mouth,S.dark,0,0,.625,-.238,{s:[1.1,1,.5]});
 put(dome(.272,.47),J.head,S.hat,I.hair,0,.755,.03,{s:[1.06,1,1.03],rx:.32});
 put(dome(.268,.46),J.head,S.team,I.cap,0,.8,.01,{s:[1.06,.92,1.03],rx:.08});if(far)for(const up of[-1,1])put(new THREE.CircleGeometry(.2,5).rotateX(up*PI/2),J.head,S.team,I.cap,0,.84,-.24,{rx:-.12});else put(new THREE.CylinderGeometry(.19,.2,.026,n(8,5)),J.head,S.team,I.cap,0,.84,-.24,{s:[1,1,.95],rx:-.12});
 put(dome(.27,.46),J.head,S.team,I.beanie,0,.8,.02,{s:[1.06,1.1,1.04],rx:.1});if(near)put(new THREE.TorusGeometry(.268,.04,3,9),J.head,S.cream,I.beanie,0,.83,.015,{rx:PI/2+.1,s:[1.05,1,1]});put(sp(.085,n(6,4,4),n(4,3,2)),J.head,S.cream,I.beanie,0,1.12,.05);
 put(!near?new THREE.CylinderGeometry(.13,.225,.12,n(0,7,5),1,true):new THREE.TorusGeometry(.15,.062,4,8).rotateX(PI/2),J.body,S.team,I.scarf,0,near?.5:.49,0,{s:[1.1,1,1.1]});if(near)put(new THREE.BoxGeometry(.11,.26,.04),J.body,S.team,I.scarf,.1,.36,-.2,{rx:.42});
 const bands=n(5,3,3),bw=.95/bands;for(let k=0;k<bands;k++)for(const ry of near?[0]:[0,PI])put(near?new THREE.BoxGeometry(bw,.17,.025):new THREE.PlaneGeometry(bw,.17),J.band,k%2?S.cream:S.team,I.scarf,(k-(bands-1)/2)*bw,0,0,{w:1,ry});
 put(new THREE.CylinderGeometry(.014,.016,1.15,n(5,3,3),1,true),J.hand,S.cream,I.flag,0,.38,0);for(const ry of[0,PI]){put(new THREE.PlaneGeometry(.72,.44,n(6,4,3),1),J.hand,S.team,I.flag,.37,.74,0,{w:2,ry});for(const[x,y,q]of[[0,-.05,.085],[-.1,.06,.04],[0,.1,.042],[.1,.06,.04]])put(new THREE.CircleGeometry(q,q>.05?n(7,6,5):n(7,4,3)).translate(x,y,.012),J.hand,S.cream,I.flag,.37,.74,0,{w:2,ry})}      // a paw: no stripes, they looked like a real country
 const f=new THREE.Shape();f.moveTo(-.1,0);f.lineTo(.1,0);f.quadraticCurveTo(.2,.1,.17,.27);f.quadraticCurveTo(.1,.33,.03,.3);f.lineTo(.03,.52);f.quadraticCurveTo(-.03,.6,-.09,.52);f.lineTo(-.1,.3);f.quadraticCurveTo(-.24,.34,-.24,.2);f.quadraticCurveTo(-.2,.1,-.1,0);
 put(new THREE.ExtrudeGeometry(f,{depth:.05,bevelEnabled:false,curveSegments:n(3,1,1)}).translate(0,-.03,-.025),J.hand,S.team,I.finger);
 put(new THREE.CylinderGeometry(.075,.055,.17,n(8,5,4),1,true),J.hand,S.cup,I.cup,0,.06,-.05);put(new THREE.CircleGeometry(.082,n(8,5,4)).rotateX(-PI/2),J.hand,S.cream,I.cup,0,.155,-.05);if(near)put(new THREE.CylinderGeometry(.01,.01,.14,4),J.hand,S.team,I.cup,.02,.22,-.05,{rz:-.06});
 return P}
/** All fans in one set of buffers: 20 bytes a corner. idx[level] is where the triangles of fan i begin; fans stand in ring order, so any stretch of the stands is one draw call. */
function weave(fans,made){let nv=0;const L=made.map(P=>fans.map(f=>{const u=P.filter(p=>!p.item||f.bits>>p.item&1);for(const p of u)nv+=p.n;return u}));
 const pos=new Int16Array(nv*4),nor=new Int8Array(nv*4),v=new Uint8Array(nv*4),id=new Uint16Array(nv*2),tri=L.map(()=>[]);let o=0;
 L.forEach((U,q)=>U.forEach((u,f)=>{const T=tri[q][f]=new Uint32Array(u.reduce((s,p)=>s+p.i.length,0));let w=0;for(const p of u){for(let i=0;i<p.n;i++){const a=(o+i)*4,b=i*3;pos[a]=p.p[b]*16383;pos[a+1]=p.p[b+1]*16383;pos[a+2]=p.p[b+2]*16383;nor[a]=p.m[b]*127;nor[a+1]=p.m[b+1]*127;nor[a+2]=p.m[b+2]*127;v[a]=p.j;v[a+1]=p.s;v[a+2]=p.item;v[a+3]=p.w;id[(o+i)*2]=f}for(let i=0;i<p.i.length;i++)T[w++]=o+p.i[i];o+=p.n}}));
 return{attr:{position:new THREE.BufferAttribute(pos,4,true),normal:new THREE.BufferAttribute(nor,4,true),aV:new THREE.BufferAttribute(v,4),aF:new THREE.BufferAttribute(id,2)},tri,nv}}
/* ---------- 3. The shader: joints turn the parts, seats put them in place ---------- */
const HEAD=`attribute vec4 aV;attribute vec2 aF;uniform highp sampler2D uFan;uniform float E[${SLOTS*ROW}],uT,mood,uN;uniform vec4 uF,uG;uniform vec3 uTeam[8];varying vec3 vFan;
vec2 rot(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(p.x*c-p.y*s,p.x*s+p.y*c);}
void fan(inout vec3 p,inout vec3 n,float rest){
 int row=int(aF.x+.5);vec4 at=texelFetch(uFan,ivec2(0,row),0),fc=texelFetch(uFan,ivec2(1,row),0),aI=texelFetch(uFan,ivec2(2,row),0),aA=texelFetch(uFan,ivec2(3,row),0),aB=texelFetch(uFan,ivec2(4,row),0),aC=texelFetch(uFan,ivec2(5,row),0);
 int j=int(aV.x+.5),sl=int(aV.y+.5),it=int(aV.z+.5),has=int(aI.w+.5);float t=uT,s=aI.x,m=aI.y,T=mod(aI.z,uN);
 #define HAS(b) float((has>>b)&1)
 float hS=HAS(9),hF=HAS(10),hN=HAS(11),hD=HAS(12);
 vec3 seat=at.xyz;float px=seat.x,pz=seat.z;vec2 ax=vec2(fc.x,-fc.y),az=vec2(fc.y,fc.x),fa=uF.xz-seat.xz,fb=uG.xz-seat.xz;
 float dA=length(fa),dB=length(fb),yA=clamp(atan(dot(fa,ax)/max(-dot(fa,az),2.5)),-1.25,1.25),yB=clamp(atan(dot(fb,ax)/max(-dot(fb,az),2.5)),-1.25,1.25),pit=clamp((uF.y-seat.y-.8)/max(dA,3.),-.6,.4);
 ${FEEL}
 vec3 c=sl==0?aA.rgb:sl==1?mix(aB.rgb,uTeam[int(aI.z+.5)%8],aB.w):sl==2?aC.rgb:sl==3?uTeam[int(aI.z+.5)%8]:sl==4?vec3(1.,.89,.69):sl==5?vec3(.018,.017,.02):sl==6?mix(aA.rgb,vec3(1.,.84,.66),.62):sl==7?mix(aB.rgb,uTeam[int(aI.z+.5)%8],aB.w)*.42:mix(vec3(.85,.09,.05),vec3(.1,.35,.8),step(.5,r5));
 vFan=c*(j<2?mix(.62,1.,smoothstep(-.02,.34,p.y)):1.);
 float fat=aA.w,wd=mix(.84,1.22,fat),raise=0.;vec3 hs=aC.w>.5?vec3(.86,1.2,.86):vec3(1.);
 if(j==0){float a=-1.5708*up+joy*.12*sin(hp);p.x*=mix(.95,1.12,fat);p.yz=rot(p.yz-vec2(.1,-.06),a)+vec2(.1,-.06+.04*up);n.yz=rot(n.yz,a);}
 else{
  if(j==1&&it==0)p.xz*=wd;
  if(j==2||j==7){vec3 k=vec3(0.,.5,0.);if(j==7){float o=clamp(joy*1.1+ooh+talk*.5,0.,1.);p.y=.625+(p.y-.625)*(.16+o*.8);p.z-=aC.w>.5?-.0:.028;}
   p=(p-k)*hs;p.yz=rot(p.yz,hx);n.yz=rot(n.yz,hx);p.xy=rot(p.xy,hz);n.xy=rot(n.xy,hz);p.zx=rot(p.zx,hy);n.zx=rot(n.zx,hy);p+=k;}
  else if(j==3||j==4||j==5){float q=j==3?-1.:1.,an=j==3?aL:aR,ou=j==3?oL:oR;raise=smoothstep(1.6,2.7,an);vec3 k=vec3(q*.215*wd,.41,0.),h=vec3(0.,-.29*(1.+.55*raise),0.);
   if(j==5){float w=aV.w>1.5?1.:0.;p.z+=w*sin(p.x*7.-t*4.2+r2*6.)*.075*p.x*(1.+joy);p.y-=w*p.x*p.x*.1*(1.-joy*.6);float ti=hF*(.12*sin(t*1.3+r2*TAU)+joy*.42*sin(hp*.5)+.1);p.xy=rot(p.xy,ti);n.xy=rot(n.xy,ti);}
   else{p.x-=q*.215;p.y-=.41;p.y*=1.+.55*raise;h=vec3(0.);}
   vec3 b=j==5?h:p;b.xy=rot(b.xy,q*ou);b.yz=rot(b.yz,an);if(j==5)p+=b;else{p=b;n.xy=rot(n.xy,q*ou);n.yz=rot(n.yz,an);}p+=k;}
  else if(j==6){float w=scf;p.z+=.03*sin(p.x*9.+t*3.);p=mix(vec3(0.,.42,0.),vec3(p.x*(.55+.45*w),.97+p.y-.05*(1.-abs(p.x)*2.),p.z-.16),smoothstep(.02,.75,w));if(w<.02)p=vec3(0.,.3,0.);}
  vec3 k=vec3(0.,.06,0.);p-=k;float br=1.+.012*sin(t*1.7+r3*TAU);if(j==1)p.xz*=br;
  p.yz=rot(p.yz,-lean);n.yz=rot(n.yz,-lean);p.xy=rot(p.xy,sway);n.xy=rot(n.xy,sway);p.zx=rot(p.zx,turn);n.zx=rot(n.zx,turn);p+=k;}
 p.y+=lift;p-=n*rest;p*=at.w;p.xz=vec2(dot(p.xz,az.yx),dot(p.xz,vec2(ax.y,az.y)))+seat.xz;p.y+=seat.y;n.xz=vec2(dot(n.xz,az.yx),dot(n.xz,vec2(ax.y,az.y)));}
`;
const patch=(m,u,depth)=>{m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+HEAD);
  if(depth)s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 fN=normal,transformed=position*2.;fan(transformed,fN,.035);');   // the shadow is drawn once and stays: a little slimmer, so nobody sits in their own shadow
  else{s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>','vec3 objectNormal=normal,fanP=position*2.;fan(fanP,objectNormal,0.);').replace('#include <begin_vertex>','vec3 transformed=fanP;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vFan;').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=vFan;')}};
 m.customProgramCacheKey=()=>'fans16'+!!depth;return m};
/* ---------- 4. What to draw for this pair of eyes: the ring of fans in blocks, each block as fine as it is big on this screen; neighbours alike are one draw call, never more than eight ---------- */
const CALLS=8,BLOCK=4,RA=new Int16Array(512),RB=new Int16Array(512),RQ=new Int8Array(512),PV=new THREE.Matrix4(),FR=new THREE.Frustum(),BS=new THREE.Sphere(),V4=new THREE.Vector4();
/** Plans one view: cam, h = its height in dots. Writes the draw ranges and hands back {tris,calls,near}. */
export function plan(c,cam,h){let o;for(let k=1;k>.4;k*=.85){o=draft(c,cam,h,k);if(o.tris<=CAP*(c.low?.45:1))break}return o}
function draft(c,cam,h,fine){const P=cam.projectionMatrix.elements,e=cam.matrixWorld.elements,persp=P[11]!==0,px=.55*Math.min(h,1080)*P[5]*(c.low?.55:1)*fine;FR.setFromProjectionMatrix(PV.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse),cam.coordinateSystem);
 let was=c.was.get(cam);if(!was)c.was.set(cam,was=new Int8Array(c.blocks.length).fill(2));let n=0;
 for(let b=0;b<c.blocks.length;b++){const k=c.blocks[b],d=persp?Math.max(.5,Math.hypot(e[12]-k.x,e[13]-k.y,e[14]-k.z)-k.r*.6):50,s=px/d,w=was[b];                     // s: how many dots tall a fan of this block is
  let q=was[b]=s>(w<1?NEAR*.88:NEAR)?0:s>(w<2?MID*.88:MID)?1:2;if(c.level!=null)q=was[b]=c.level;BS.center.set(k.x,k.y,k.z);BS.radius=k.r;if(!FR.intersectsSphere(BS))continue;   // a block goes finer a little earlier than it goes back: no flicker on the border
  if(n&&RQ[n-1]===q&&RB[n-1]===k.a)RB[n-1]=k.b;else{RA[n]=k.a;RB[n]=k.b;RQ[n]=q;n++}}
 while(n>CALLS){let at=0,best=1e9;for(let i=0;i<n-1;i++){const x=RA[i+1]-RB[i]+(RQ[i]===RQ[i+1]?0:RQ[i]<RQ[i+1]?RB[i+1]-RA[i+1]:RB[i]-RA[i]);if(x<best){best=x;at=i}}RB[at]=RB[at+1];RQ[at]=Math.min(RQ[at],RQ[at+1]);for(let i=at+1;i<n-1;i++){RA[i]=RA[i+1];RB[i]=RB[i+1];RQ[i]=RQ[i+1]}n--}
 const o=c.seen;o.tris=0;o.calls=n;for(let i=0;i<CALLS;i++){const g=c.draws[i].geometry;if(i>=n){g.setDrawRange(0,-1);continue}const S=c.start[RQ[i]],a=S[RA[i]],k=S[RB[i]]-a;g.setDrawRange(a,k);o.tris+=k/3}return o}
const NEAR=140,MID=60,CAP=140000;                                                       // a fan this many dots tall gets the full, the middle shape; more triangles than CAP in one view: everybody a little simpler
/** Who came today: a share k of the fans, thinned evenly. Also writes where everybody's triangles begin. */
function admit(c,k){c.k=k;const A=c.index.array;let o=0;for(let q=0;q<3;q++){const S=c.start[q],T=c.tri[q];for(let f=0;f<T.length;f++){S[f]=o;if(c.fans[f].rank<k){A.set(T[f],o);o+=T[f].length}}S[T.length]=o}c.index.needsUpdate=true}
/* ---------- 5. Filling the stands ---------- */
const FUR={bear:[0xb9763c,0x8a5a3a,0xe0ae72,0xf4ead8,0x6b4a3a,0x9aa3b4],bunny:[0xf6efe4,0xd8c0a8,0xb6bac6,0xf3c6cf,0xa98a6c],cat:[0xe8903e,0x5b5f6b,0xf0d9b0,0xc7b299],duck:[0xffd34d,0xfff6e2,0x7fb65a],person:[0xf6cfa8,0xe5b087,0xc48a5e,0x8f5b3a,0x603c28]},
 SHIRT=[0xf4e3c3,0x4f86c6,0xd9634a,0x5aa99a,0xe7a93b,0x8596ad,0xc98aa4,0x6f9a52,0x43557c],HAIR=[0x3a261a,0x6e4424,0xb8793a,0xe0b65e,0x1f1c1f,0xa3472a];
let made=null,cur=null;
/** Fans are narrower than the map's seats: the same rows, filled every .86 m when there is room for more. */
function closer(seats){if(seats.length*.9>=FULL||seats.length<40)return seats;const out=[];for(let i=0,j;i<seats.length;i=j){const a=seats[i];let p=a;for(j=i+1;j<seats.length;j++){const q=seats[j];if(q[1]!==a[1]||q[3]!==a[3]||Math.hypot(q[0]-p[0],q[2]-p[2])>1.4)break;p=q}
 const d=Math.hypot(p[0]-a[0],p[2]-a[2]),n=Math.max(1,Math.round(d/.86));for(let k=0;k<=(d?n:0);k++)out.push([a[0]+(p[0]-a[0])*k/n,a[1],a[2]+(p[2]-a[2])*k/n,a[3]])}return out}
/** seats=[[x,y,z,ry],…] (ry 0 looks toward -Z). colors: what supporters wear until a match says who plays. */
export function crowd(L,seats,{colors,fill,seed=7}={}){
 const t0=performance.now(),R=rng(seed),pick=a=>a[R()*a.length|0],col=new THREE.Color();made||=[parts(0),parts(1),parts(2)];
 seats=closer(seats);
 // friends sit together: free seats come in small gaps, not as noise. Blocks of the stands belong to one side.
 const full=fill??clamp(FULL/Math.max(1,seats.length),.3,.9),low=Math.min(...seats.map(p=>p[1])),people=[],fans=[];
 for(const p of seats){const gap=.5+.5*Math.sin(p[0]*.9+p[2]*1.3+p[1]*2.1);if(R()>full*(1.12-.3*gap)+(full>.85?.06:0))continue;people.push(p)}
 if(!people.length)return null;
 const cx=people.reduce((s,p)=>s+p[0],0)/people.length,cz=people.reduce((s,p)=>s+p[2],0)/people.length;people.sort((a,b)=>Math.atan2(a[0]-cx,a[2]-cz)-Math.atan2(b[0]-cx,b[2]-cz));      // once around the ground
 const N=people.length,D=new Float32Array(N*24),put=(f,k,h,w)=>{col.set(h);D.set([col.r,col.g,col.b,w],f*24+k*4)};
 people.forEach((p,i)=>{const kind=pick(['person','person','bear','bear','bunny','cat','duck']),sec=Math.floor((Math.atan2(p[0],p[2])/PI*.5+.5)*14),team=R()<.72?sec*3%8:R()*8|0,s=R(),temper=clamp(.1+R()*.9,0,1),per=kind==='person',hat=R(),h=R();let bits=0;const on=n=>bits|=1<<I[n];
  on(per?'nose':kind==='duck'?'beak':'muzzle');if(kind==='bear'||kind==='bunny'||kind==='cat')on(kind);
  if(per)on(hat<.3?'cap':hat<.55?'beanie':'hair');else if(kind==='duck'){if(hat<.5)on(hat<.25?'cap':'beanie')}else if(kind!=='bunny'&&hat<.22)on('cap');if(!(bits&(1<<I.cap|1<<I.beanie))&&hat>.9&&p[1]<low+.5)on('bobble');
  if(R()<.42)on('scarf');if(h<.07)on('flag');else if(h<.16)on('finger');else if(h<.36)on('cup');
  const sc=(.92+R()*.26)*(R()<.12?.76:1),x=p[0]+(R()-.5)*.22,z=p[2]+(R()-.5)*.12,ry=p[3]+(R()-.5)*.24;D.set([x,p[1],z,sc,Math.cos(ry),Math.sin(ry),0,0,s,temper,team,bits],i*24);
  put(i,3,pick(FUR[kind]),R());put(i,4,pick(SHIRT),R()<.45?.92:0);put(i,5,kind==='duck'?0xff9a2e:pick(HAIR),per?1:0);fans.push({s,m:temper,T:team,px:x,py:p[1],pz:z,bits,rank:(i*.618034+.31)%1,hS:bits>>9&1,hF:bits>>10&1,hN:bits>>11&1,hD:bits>>12&1})});
 const tex=new THREE.DataTexture(D,6,N,THREE.RGBAFormat,THREE.FloatType);tex.needsUpdate=true;
 const u={uFan:{value:tex},E:{value:new Float32Array(SLOTS*ROW)},uT:{value:0},mood:{value:0},uN:{value:8},uF:{value:new THREE.Vector4(0,1,0,0)},uG:{value:new THREE.Vector4(0,1,0,0)},uTeam:{value:Array.from({length:8},(_,i)=>new THREE.Color(colors?.[i%colors.length]??TEAMS[i].c))}};
 const m=patch(new THREE.MeshStandardMaterial({roughness:.82}),u),md=patch(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking}),u,true),{attr,tri}=weave(fans,made),index=new THREE.BufferAttribute(new Uint32Array(tri.reduce((s,q)=>s+q.reduce((a,t)=>a+t.length,0),0)),1);
 const box=new THREE.Box3();for(const f of fans)box.expandByPoint(new THREE.Vector3(f.px,f.py,f.pz));box.expandByScalar(1.3);const ball=box.getBoundingSphere(new THREE.Sphere()),geo=()=>{const g=new THREE.BufferGeometry();g.index=index;for(const a in attr)g.setAttribute(a,attr[a]);g.boundingBox=box;g.boundingSphere=ball;return g};
 const blocks=[];for(let a=0;a<N;a+=BLOCK){const b=Math.min(N,a+BLOCK),B=new THREE.Box3();for(let i=a;i<b;i++)B.expandByPoint(BS.center.set(fans[i].px,fans[i].py+.7,fans[i].pz));B.getBoundingSphere(BS);blocks.push({x:BS.center.x,y:BS.center.y,z:BS.center.z,r:BS.radius+1.1,a,b})}
 const c={u,fans,blocks,tri,index,start:[0,1,2].map(()=>new Uint32Array(N+1)),was:new WeakMap(),seen:{tris:0,calls:0},frame:-1,draws:[],meshes:[],t:rand(40,90),last:-99,fuss:0,mood:0,want:0,look:new THREE.Vector3(0,1,0),hot:-9,wave:rand(30,55),names:'',n:8,colors};cur=c;
 const look=(r,s,cam)=>{const f=r.info.render.frame;if(f===c.frame&&cam===c.cam)return;c.frame=f;c.cam=cam;plan(c,cam,r.getCurrentViewport(V4).w)};
 for(let i=0;i<CALLS;i++){const I3=new THREE.Mesh(geo(),m);I3.name='crowd';I3.receiveShadow=true;I3.castShadow=false;I3.frustumCulled=false;I3.raycast=()=>{};I3.userData.keep=1;I3.onBeforeRender=look;I3.geometry.setDrawRange(0,-1);c.draws.push(I3);c.meshes.push(I3);L.live(I3)}
 // Their shadow is drawn once with the arena's (the engine asks for repeated meshes), in the simplest shape, and never in the picture itself
 const g=geo(),sh=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial(),1);sh.setMatrixAt(0,new THREE.Matrix4());sh.name='crowdshade';sh.customDepthMaterial=md;sh.castShadow=true;sh.frustumCulled=false;sh.raycast=()=>{};sh.userData.keep=1;g.setDrawRange(0,-1);
 sh.onBeforeShadow=()=>g.setDrawRange(c.start[2][0],c.start[2][N]-c.start[2][0]);sh.onBeforeRender=()=>g.setDrawRange(0,-1);g.addEventListener('dispose',()=>tex.dispose());c.meshes.push(sh);L.live(sh);
 thin(c);c.ms=performance.now()-t0|0;L.live(new THREE.Group(),(t,dt)=>step(c,dt));return c}
/* ---------- 6. What happened, and where: the short list the shader reads ---------- */
/** Remember one thing. o.near: small news, only the seats within about 8 m see it, and at most two of those at once. Three places are kept for big moments. A full list drops the new one instead of cutting an old one short: nobody ever twitches. */
export function tell(what,power,pos,o={}){const c=cur;if(!c)return false;const E=c.u.E.value;if(o.near){let n=0;for(let q=0;q<SLOTS*ROW;q+=ROW)if(E[q+3]>0&&E[q+4]>3.2&&E[q+4]<3.5&&c.t-E[q+2]<E[q+5]*1.35+2.3)n++;if(n>1)return false}let f=-1;for(let i=0,n=power<.85?SLOTS-3:SLOTS;i<n&&f<0;i++){const q=i*ROW;if(E[q+3]<=0||c.t-E[q+2]>(E[q+4]>3.5?24:E[q+5]*1.35+(E[q+4]>3.2?2.3:5.5)))f=q}
 if(f<0)return false;E.set([pos?.x||0,pos?.z||0,c.t+(o.delay||0),power,WHAT[what]+(o.near?.3:0),o.dur??2,team(c,o.a),team(c,o.v)],f);if(o.near){if(!o.quiet)bus.emit('crowd',{what,beat:0,power:power*.6,pos,a:o.a,delay:0,dur:o.dur??2,near:true});return true}if(what!=='wave')c.last=c.t+(o.dur??2);c.want=clamp(c.want+power*.22,0,1);const beat=what==='clap'?(o.delay||0)+.4+((.5-(c.t+(o.delay||0)+.45)/.72)%1+1)%1*.72:0;bus.emit('crowd',{what,beat,power,pos,a:o.a,v:o.v,delay:o.delay||0,dur:o.dur??2,loud:o.loud});return true}
const team=(c,a)=>a?Math.max(-1,(G.actors||[]).filter(x=>!x.horde).slice(0,8).indexOf(a)):-1;
/** Weak machines and many views get a thinner crowd, and simpler fans sooner. */
const thin=c=>{c.low=G.settings?.quality==='low';const k=(c.low?.65:1)*((G.seats?.length||1)>4?.75:1);if(k!==c.k)admit(c,k)};
/** For tests: the crowd of this level, and the head count again right now. */
export const now=()=>cur,thinNow=thin;
/** Supporters wear the colours of those who really play. */
function dress(c){const A=(G.actors||[]).filter(a=>!a.horde).slice(0,8),k=A.map(a=>a.team).join();if(k===c.names)return;c.names=k;c.n=A.length||8;c.u.uN.value=c.n;c.u.uTeam.value.forEach((q,i)=>q.set(A.length?A[i%A.length].team:c.colors?.[i%c.colors.length]??TEAMS[i].c))}
function chase(v,x,y,z,dt){const k=1-Math.exp(-2.6*dt),dx=(x-v.x)*k,dy=(y-v.y)*k,dz=(z-v.z)*k,d=Math.hypot(dx,dz),M=20*dt,q=d>M?M/d:1;v.x+=dx*q;v.y+=dy;v.z+=dz*q}     // eyes follow, they never snap
function step(c,dt){if(!(dt>0))return;dt=Math.min(dt,.1);c.t+=dt;c.u.uT.value=c.t;c.tick=(c.tick|0)+1;if(c.tick%30===1){dress(c);thin(c)}
 c.fuss=Math.max(0,c.fuss-dt*.22);c.want=Math.max(c.point?.55:0,c.want-dt*.09);c.mood=damp(c.mood,c.want,1.1,dt);c.u.mood.value=c.mood;
 let lead=null;for(const a of G.actors||[])if(a.alive&&!a.horde&&(!lead||a.kos>lead.kos))lead=a;const p=c.t-c.hot<3?c.look:lead?.pos;if(p)chase(c.u.uF.value,p.x,p.y+.9,p.z,dt);if(lead)chase(c.u.uG.value,lead.pos.x,lead.pos.y+.9,lead.pos.z,dt);
 if(c.t-c.last>7&&(c.wave-=dt)<0&&!c.point){c.wave=rand(55,95);tell('wave',1,{x:0,z:0},{dur:19})}}
const at=(p,c=cur)=>{if(c&&p){c.look.copy(p);c.hot=c.t}},mineOf=a=>!!a?.isMe;
let ooh=0,miss=new Map();
bus.on('levelready',()=>{const L=G.level;if(cur&&L?.dynamic&&!cur.meshes.some(m=>L.dynamic.children.includes(m)))cur=null;if(cur){cur.point=false;cur.u.E.value.fill(0);cur.want=0}});
bus.on('menu',()=>{if(cur){cur.point=false;cur.u.E.value.fill(0)}});
bus.on('hit',e=>{if(cur){at(e.v?.pos||e.pos);if(e.a)miss.set(e.a,cur.t)}});
bus.on('ko',e=>{const c=cur;if(!c)return;const p=e.v?.pos||e.pos;at(p);if(e.v?.horde){if(c.t-c.last>1.5)tell('cheer',.4,p,{a:e.a,dur:1.2});return}const self=!e.a||e.a===e.v;c.fuss=Math.min(3,c.fuss+1);
 if(self)tell('ooh',.8,p,{dur:1.3,v:e.v});else tell('cheer',.52-Math.min(.2,c.fuss*.1)+(e.head?.2:0)+(e.melee?.15:0)+(mineOf(e.a)?.12:0)+(c.point?.25:0)+Math.min(.3,(e.a.streak||0)*.06),p,{a:e.a,v:e.v,dur:1.7+(e.head?.5:0)+(c.point?.6:0),loud:e.head||e.melee?'ooh':0})});
bus.on('streak',e=>{if(cur&&e.n>=3){tell('cheer',Math.min(1.5,.85+e.n*.09),e.a?.pos,{a:e.a,dur:2.6,delay:.6});if(cur.t-(cur.rally||-99)>14){cur.rally=cur.t;tell('clap',.9,e.a?.pos,{a:e.a,dur:5,delay:2.8})}}});
bus.on('lead',e=>{if(cur&&(G.actors||[]).some(a=>a.kos>0))tell('scarf',1,e.a?.pos,{a:e.a,dur:4.5,delay:.9})});
bus.on('matchpoint',e=>{if(cur){cur.point=true;tell('clap',1,e?.a?.pos,{a:e?.a,dur:7,delay:.5})}});
bus.on('countdown',e=>{if(!cur)return;if(e?.n===3)tell('clap',.8,null,{dur:2.2});if(e?.n===0){cur.point=false;tell('cheer',.95,null,{dur:1.8})}});
bus.on('matchend',e=>{if(cur){cur.point=false;tell('cheer',2.4,e?.winner?.pos,{a:e?.winner,dur:14})}});
bus.on('block',e=>{if(cur&&cur.t-ooh>5&&Math.random()<.5){ooh=cur.t;tell('ooh',.75,e.pos||e.a?.pos,{dur:.9})}});
/** Shoot at the stands and they answer: the fan you hit squeaks and spills the popcorn, the seats around duck, and if you go on they throw popcorn back at you. A rival's stray shot only makes them duck. */
const POP=[0xffeeb4,0xfff6e6,0xffd873],UP=new THREE.Vector3(0,1,0),AIM=new THREE.Vector3(),fluff=(f,n,dir,speed,spread,life)=>import('../fx/particles.js').then(p=>p.burst({pos:{x:f.px,y:f.py+.8,z:f.pz},n,kind:'fluff',colors:POP,size:.17,speed,dir,spread,life,gravity:11})).catch(()=>{}),
 squeak=(f,vol)=>import('../audio.js').then(a=>a.playFn(v=>{const h=760+f.s*620;v.tone({f:h,f2:h*1.55,t:.07,g:.4}).tone({f:h*1.5,f2:h*.9,t:.11,g:.3,delay:.07})},{pos:{x:f.px,y:f.py+.7,z:f.pz},vol,life:1})).catch(()=>{});
function fanAt(c,p,r){let b=null;for(const f of c.fans){if(f.rank>=c.k)continue;const d=Math.hypot(f.px-p.x,f.py+.5-p.y,f.pz-p.z);if(d<r){r=d;b=f}}return b}
function poke(e,r){const c=cur;if(!c||!e.pos||e.pos.y<3.6+(r>2?-r:0)||c.t-(c.poke??-9)<.1)return;const f=fanAt(c,e.pos,r);if(!f)return;c.poke=c.t;const me=mineOf(e.a);
 fluff(f,me?7:4,UP,5,.45,.9);squeak(f,me?.8:.45);if(c.t-(c.duck??-9)>1.2&&tell('ooh',.8,{x:f.px,y:f.py,z:f.pz},{near:true,quiet:!me,dur:.9,a:e.a}))c.duck=c.t;
 if(!me)return;c.cheek=c.t-(c.cheekT??-9)<4?(c.cheek||0)+1:1;c.cheekT=c.t;if(c.cheek>=4&&c.t-(c.throwT??-9)>5){c.throwT=c.t;c.cheek=0;let n=0;for(const g of c.fans){if(n>5)break;if(g.rank>=c.k||Math.hypot(g.px-f.px,g.py-f.py,g.pz-f.pz)>3.2)continue;n++;AIM.set(e.a.pos.x-g.px,Math.max(1.5,e.a.pos.y+1.2-g.py)+2.5,e.a.pos.z-g.pz).normalize();fluff(g,5,AIM.clone(),11,.12,1.5)}squeak(f,1)}}
bus.on('impact',e=>poke(e,1.5));bus.on('explode',e=>poke(e,(e.r||2)+1));
/** A knockout right in front of the seats: confetti in the winner's colour from the nearest rows. */
bus.on('ko',e=>{const c=cur,p=e.v?.pos;if(!c||!p||!e.a||e.a===e.v||e.v.horde||c.t-(c.conf??-9)<1.5)return;const f=fanAt(c,p,8);if(!f)return;c.conf=c.t;let n=0;for(const g of c.fans){if(n>4)break;if(g.rank>=c.k||Math.hypot(g.px-f.px,g.py-f.py,g.pz-f.pz)>3.5)continue;n++;import('../fx/particles.js').then(q=>q.burst({pos:{x:g.px,y:g.py+1.2,z:g.pz},n:5,kind:'chunk',colors:[e.a.team??0xffb52e,0xfff6e6,e.a.team??0xffb52e],size:.1,speed:6,dir:UP,spread:.5,life:1.8,gravity:6,drag:1.6})).catch(()=>{})}});
/** A groan at a near miss: a heavy shot that lands within 1.7 m of somebody and hurts nobody. */
bus.on('impact',e=>{const c=cur;if(!c||!e.a||!e.pos||c.t-ooh<6||!((e.def?.damage||0)*(e.def?.pellets||1)>=45||e.def?.cls==='sniper'))return;if(c.t-(miss.get(e.a)??-9)<.4)return;for(const v of G.actors||[])if(v!==e.a&&v.alive&&!v.horde&&Math.hypot(v.pos.x-e.pos.x,v.pos.y+.8-e.pos.y,v.pos.z-e.pos.z)<1.7){ooh=c.t;at(v.pos);tell('ooh',.85,v.pos,{dur:1.1});return}});
bus.on('explode',e=>{const c=cur;if(c&&e.r>=3&&c.t-ooh>7&&c.t-c.last>1){ooh=c.t;tell('ooh',.62,e.pos,{dur:.8})}});
/** How much of the crowd is up right now, 0..1 (every seventh fan is asked). For tests and for the sound. */
export function rowdy(c=cur){if(!c)return 0;let n=0,s=0;for(let i=0;i<c.fans.length;i+=7){s+=feel({...c.fans[i],T:c.fans[i].T%c.n,t:c.t,E:c.u.E.value}).up;n++}return n?s/n:0}
/** A piece of the stands to look at: view.html?kind=obj&file=maps/crowd.js&fn=model&arg=rest|cheer|scarf|clap|ooh|wave */
export function model(k,arg='rest'){const g=new THREE.Group(),seats=[];for(let i=0;i<3;i++){g.add(k.mesh(k.rbox(9.4,.3,1.25,.04),k.matte(i%2?0xf2c48a:0xe6ae6c),0,i*.85-.15,-i*1.25));for(let x=-4;x<4.2;x+=1.15)seats.push([x+(i%2)*.4,i*.85,-i*1.25,PI])}
 const L={live:(o,f)=>{g.add(o);if(f)L.f=f}},keep=cur,c=crowd(L,seats,{fill:2,seed:11});c.u.uF.value.set(3,0,14,0);c.u.uG.value.copy(c.u.uF.value);if(arg!=='rest'){tell(arg,1.4,{x:0,z:9},{dur:4});if(arg==='scarf')for(let i=0;i<ROW*SLOTS;i+=ROW)if(c.u.E.value[i+3])c.u.E.value[i+6]=c.fans[4].T}
 c.u.uT.value=c.t+(arg==='wave'?9.8:2.1);c.u.uN.value=8;cur=keep;g.userData.c=c;return g}
/** The three finenesses under each other, for looking: view.html?kind=obj&file=maps/crowd.js&fn=levels&arg=cheer */
export function levels(k,arg='rest'){const g=new THREE.Group();[0,1,2].forEach(q=>{const m=model(k,arg);m.position.y=-q*4.4;m.userData.c.level=q;m.userData.c.u.uTeam.value.forEach((v,i)=>v.set(TEAMS[i].c));g.add(m)});return g}
