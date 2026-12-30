// Piñata night: a pack of undead papier-mâché donkeys, unicorns, stars and llamas. They drop from a rope, gallop in, circle you once, rear up and leap. One burst and the sweets fly.
// Four legs, so this file brings its own pose(). Fields it writes on a zombie z: ps (hang | run | circle | charge | wind | air | land), pt (seconds in it), gait (gallop phase), lean, mode 'drop' while it hangs and falls.
import {Vector3,Object3D,InstancedMesh,MeshStandardMaterial,Color,DynamicDrawUsage} from 'three';
import {Z,G,bus,RULES,team,standing} from '../state.js';import {damage,kill} from '../../combat.js';import {burst,beforeView,level,eyeDist} from '../../../fx/particles.js';import {clamp,wrapPi,rand} from '../../../util.js';
// ---- the numbers
const N={LEAP:3,RING:[5.4,4.3],LAP:[.8,1.1],WIND:.36,LAND:.5,GRAV:15.7,BITE:1.15,HANG:.75,TOGETHER:2};      // leap from 3 m · circle radius, wide then tight · share of a full circle before the attack · seconds of rearing up (your warning) · pause after a leap · bite reach · seconds on the rope · how many may leap at one person at a time
const PAPER=[[0x19b3a6,0xf2557f,0xffc233],[0xf6ecdd,0xff86b4,0x7f74dd],[0xffc02b,0xee4a3c,0x2f86ea],[0x8fd13a,0xff7d34,0xfff0d2]],SWEETS=[0xff4d6d,0x39b7ff,0xffd23c,0x7ddc4a,0xff8a2b];
const NEWS=0xb9b391,GLUE=0x8f8a68,KRAFT=0xa67c4c,DARK=0x2a2023,ROPE=0xc59a5c,ROPE2=0x9c7440,TOOTH=0xf5ead0;

// ---- paper by the metre. Every tooth is folded once and stands off a little, so the light catches each row
let sd=1;const R=()=>{sd=sd*16807%2147483647;return sd/2147483647};                                             // the same toy every time
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b,s=1)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s],mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]};
class Paper{constructor(k){this.k=k;this.by=new Map()}
 quad(c,a,b,d,e,both){let L=this.by.get(c);if(!L)this.by.set(c,L=[]);L.push(...b,...a,...d,...e,...b,...d);if(both)L.push(...a,...b,...d,...b,...e,...d)}                  // a b on top, d e below
 meshes(){const T=this.k.THREE;return[...this.by].map(([c,L])=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(L),3));g.computeVertexNormals();return this.k.mesh(g,this.k.matte(c))})}
 /** Rows of teeth on any shape: ring(t,a) = the point at t (0 where rows begin .. 1) and a (0..1 around), cols = colour per row, bald(t,a) = true where the paper came off. */
 shag(ring,rows,n,cols,{lift=.03,over=.5,bald=null,t0=.02,t1=1}={}){const e=.004,h=(t1-t0)/rows;for(let i=0;i<rows;i++){const c=cols[i%cols.length],t=t0+h*i,off=(i%2)*.5;for(let j=0;j<n;j++){const a0=(j+off)/n,a1=(j+1+off)/n,am=(a0+a1)/2;if(bald?.(t+h/2,am%1))continue;
   const len=h*(1+over)*(.86+.3*R()),tm=Math.min(1,t+len*.55),tb=Math.min(1,t+len),m=ring(tm,am);let o=unit(cross(sub(ring(tm,am+e),m),sub(ring(Math.min(1,tm+e),am),m)));if(o[0]*m[0]*1+0===0&&!o.some(v=>v))o=[0,1,0];
   const up=lift*(.7+.7*R()),sk=(R()-.5)*.3/n,w=.41/n,p0=ring(t,a0),p1=ring(t,a1),q0=add(ring(tm,am-w*1.12),o,up*.55),q1=add(ring(tm,am+w*1.12),o,up*.55),b0=add(ring(tb,am-w*.9+sk),o,up*1.5),b1=add(ring(tb,am+w*.9+sk),o,up*1.5);
   const g=R(),cc=g<.13?shade(c,.8):g<.24?shade(c,1.14):g<.33?GRIME.get(c)||grime(c):c;this.quad(cc,p1,p0,q1,q0);this.quad(cc,q1,q0,b1,b0)}}}
 /** One loose strip from p along d (its length), w wide, bending by `droop`. Seen from both sides. */
 strip(c,p,d,w,droop=0,seg=2,side=null){const L=Math.hypot(...d),u=unit(d),s=side||unit(cross(u,Math.abs(u[1])>.9?[1,0,0]:[0,1,0]));let a=p,wa=w;for(let i=1;i<=seg;i++){const t=i/seg,b=[p[0]+d[0]*t,p[1]+d[1]*t-droop*L*t*t,p[2]+d[2]*t],wb=w*(1-.35*t);this.quad(c,add(a,s,-wa/2),add(a,s,wa/2),add(b,s,-wb/2),add(b,s,wb/2),true);a=b;wa=wb}}
 /** The stuff underneath: old newspaper and glue, a little smaller than the paper on it. */
 hull(ring,nt,na,c,s=.95,mid=[0,0,0]){const P=(t,a)=>mix(mid,ring(t,a),s);for(let i=0;i<nt;i++)for(let j=0;j<na;j++)this.quad(c,P(i/nt,(j+1)/na),P(i/nt,j/na),P((i+1)/nt,(j+1)/na),P((i+1)/nt,j/na))}}
const GRIME=new Map(),grime=c=>{const q=n=>Math.round((c>>n&255)*.55+(0x7d7a50>>n&255)*.45),v=q(16)<<16|q(8)<<8|q(0);GRIME.set(c,v);return v};            // glue and years
const shades=new Map();function shade(c,f){const id=c*4+(f>1?1:0);let v=shades.get(id);if(v===undefined){const q=n=>Math.min(255,Math.round((c>>n&255)*f+(f>1?10:0)));shades.set(id,v=q(16)<<16|q(8)<<8|q(0))}return v}
const sp=(v,e)=>Math.sign(v)*Math.abs(v)**e;
/** A soft box: half sizes w h l, rows run from the top down. e = 1 egg .. .4 box. */
const pod=(w,h,l,e=.62,x=0,y=0,z=0)=>(t,a)=>{const f=t*Math.PI,r=Math.sin(f)**e,q=a*Math.PI*2;return[x+w*r*sp(Math.cos(q),.8),y+h*sp(Math.cos(f),e),z+l*r*sp(Math.sin(q),.8)]};
/** A pipe from A to B, radius r0 to r1, squashed by fx sideways. Rows start at A. */
const pipe=(A,B,r0,r1,fx=1)=>{const d=unit(sub(B,A)),x=unit(cross(Math.abs(d[2])>.9?[0,1,0]:[0,0,1],d)),y=cross(d,x);return(t,a)=>{const c=mix(A,B,t),r=r0+(r1-r0)*t,q=a*Math.PI*2;return add(add(c,x,Math.cos(q)*r*fx),y,Math.sin(q)*r)}};

// ---- small parts
const sweet=(k,c,x,y,z,s=1,rx=0,ry=0,rz=0)=>{const m=k.plastic(c),g=k.group(k.mesh(k.ball(.045,8),m,0,0,0,0,0,0,[1.15,1,1]));for(const q of[-1,1])g.add(k.mesh(k.cone(.04,.05,5),k.plastic(TOOTH),q*.066,0,0,0,0,q*Math.PI/2));g.position.set(x,y,z);g.rotation.set(rx,ry,rz);g.scale.setScalar(s);return g};
/** A torn hole that faces +Z: dark inside, cardboard curling out, sweets stuck in it. */
function hole(k,r,n,cols){const g=k.group(k.mesh(k.ball(r,12),k.matte(DARK),0,0,-.012,0,0,0,[1,.86,.3])),P=new Paper(k);for(let i=0;i<9;i++){const a=i/9*6.283+R()*.3,c=Math.cos(a),s=Math.sin(a)*.86,L=r*(.5+.5*R());P.strip(i%3?KRAFT:NEWS,[c*r*.86,s*r*.86,.015],[c*L*.62,s*L*.62,L*.72],r*.62,.12,2,[-s,c,0])}g.add(...P.meshes());
 for(let i=0;i<n;i++){const a=i*2.4+.5,q=r*.52*Math.sqrt((i+.4)/n);g.add(sweet(k,cols[i%cols.length],Math.cos(a)*q,Math.sin(a)*q*.8-r*.1,.05+R()*.03,1.05,R()*2,R()*2,R()*3))}return g}
/** One eye that glows, amber and too big. Faces +Z. */
const lamp=(k,r)=>k.group(k.mesh(k.cyl(r*1.28,r*1.36,.02,12),k.matte(DARK),0,0,0,Math.PI/2),k.mesh(k.ball(r,12),k.glow(0xffb52e,2.2),0,0,.01,0,0,0,[1,1,.6]),k.mesh(k.ball(r*.34,8),k.matte(0x1a1214),r*.12,-r*.1,r*.55,0,0,0,[1,1.3,.5]));
/** The other eye: a coat button on its last thread. Faces +Z. */
const button=(k,r,c=0x31405e)=>{const g=k.group(k.mesh(k.cyl(r*.94,r,.026,14),k.plastic(c),0,0,.014,Math.PI/2),k.mesh(new k.THREE.TorusGeometry(r*.86,r*.17,5,14),k.plastic(c),0,0,.028));for(const s of[-1,1])g.add(k.mesh(k.rbox(r*.95,r*.16,.014,.004,1),k.matte(0xff5a6e),0,0,.036,0,0,s*.785));g.add(k.mesh(k.rbox(.008,r*1.5,.008,.002,1),k.matte(0xff5a6e),r*.2,-r*1.5,.012,0,0,.25));return g};
const face=(g,x,y,z,ry,rx=0)=>{g.position.set(x,y,z);g.rotation.set(rx,ry,0,'YXZ');return g};
/** Two twisted strands round the neck, a knot, and a torn end that hangs down. */
function halter(k,rx,rz,end=[.1,-.34,.06]){const T=k.THREE,g=k.group(),n=26,r=.021;for(const s of[0,1]){const pts=[];for(let i=0;i<n;i++){const a=i/n*6.283,q=a*6+s*Math.PI;pts.push(new T.Vector3(Math.cos(a)*(rx+Math.cos(q)*r*.8),Math.sin(q)*r*.8,Math.sin(a)*(rz+Math.cos(q)*r*.8)))}g.add(k.mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts,true),28,r,4,true),k.matte(s?ROPE2:ROPE)))}
 const e=[rx*.75,0,-rz*.72],b=add(e,end);g.add(k.mesh(k.ball(.05,9),k.matte(ROPE),...e,0,.5,.4,[1.2,.9,1]),k.mesh(new T.TorusGeometry(.036,.018,5,10),k.matte(ROPE2),...e,1.1,.5,0),k.mesh(new T.TubeGeometry(new T.CatmullRomCurve3([e,add(mix(e,b,.5),[.02,0,-.035]),b].map(p=>new T.Vector3(...p))),7,.022,6),k.matte(ROPE)));
 const P=new Paper(k);for(let i=0;i<5;i++)P.strip(i%2?ROPE:0xe2c08a,b,[(R()-.5)*.09,-.1-.04*R(),(R()-.5)*.09],.02,0,1);g.add(...P.meshes());return g}

// ---- the four animals
const HORSE=[{legs:.5,neck:[.3,-.13],head:.115,muz:.2,ear:.27},{legs:.52,neck:[.33,-.12],head:.11,muz:.17,ear:.13},null,{legs:.53,neck:[.5,-.07],head:.1,muz:.14,ear:.2}];
function build(k,look=0){sd=977+look*131;look%=4;const parts={},root=k.group(),c=PAPER[look],put=(n,x,y,z,on)=>{const g=parts[n]=k.group();g.position.set(x,y,z);if(on){g.userData.on=on;parts[on].add(g)}else root.add(g);return g};
 (look===2?estrella:animal)(k,look,c,put);return{root,parts}}
function leg(k,put,n,x,y,z,len,c,r=.092){const g=put(n,x,y,z,'body'),P=new Paper(k),s=pipe([0,.05,0],[0,-len+.07,0],r*1.12,r*.92);P.hull(s,2,8,NEWS,.96,[0,-len/2,0]);P.shag(s,5,9,c,{lift:.022,over:.55,bald:n==='legBR'?(t,a)=>t>.42&&t<.7&&a<.55:null});g.add(...P.meshes(),k.mesh(k.cyl(r*.9,r*1.12,.1,12),k.matte(0x4a3b38),0,-len+.05,0),k.mesh(k.cyl(r*.7,r*.7,.012,10),k.matte(KRAFT),0,-len,0));return g}
function animal(k,look,c,put){const H=HORSE[look],y=H.legs+.21,W=.225,L=.41,B=put('body',0,y,.12),P=new Paper(k),shape=pod(W,.235,L,.55),rows=look===1?[c[0],c[0],c[1],c[0],c[0],c[2],c[0],c[0],c[0]]:look===3?[c[0],c[0],c[0],c[0],c[2],c[1],c[0],c[0],c[0]]:[c[0],c[0],c[0],c[1],c[1],c[2],c[0],c[0],c[0]];
 const hx=look===1?-1:1,hz=look===1?.16:look===3?-.06:.04;      // where it is torn open
 P.hull(shape,8,16,NEWS,.955);P.shag(shape,look===3?8:9,look===3?27:30,rows,{lift:.026,t0:.08,t1:.95,bald:(t,a)=>{const p=shape(t,a);return Math.sign(p[0])===hx&&Math.hypot(p[1]-.01,p[2]-hz)<.13||Math.sign(p[0])===-hx&&Math.hypot(p[1]+.02,p[2]+.06)<.115}});
 // back: a ridge of loose paper so the top is never bare
 for(let i=0;i<9;i++)for(const s of[-1,1])P.strip(i%3?c[0]:c[1],[0,.232,-.32+i*.085],[s*.15,.015,.05*R()],.095,.22,2,[0,0,1]);
 B.add(...P.meshes());B.add(face(hole(k,.125,look===3?3:4,SWEETS),hx*(W-.012),.01,hz,hx*Math.PI/2));
 B.add(sweet(k,SWEETS[look],hx*(W+.05),-.2,hz+.03,.95,.3,1.2,1.3));                      // one hangs on a thread
 {const Q=new Paper(k);Q.strip(TOOTH,[hx*(W+.02),-.07,hz+.03],[hx*.03,-.1,0],.014,0,1);B.add(...Q.meshes())}
 if(look===3){const s=pod(W+.05,.29,.2,.5,0,-.005,.06),Q=new Paper(k);Q.hull((t,a)=>s(t*.5,a),5,16,c[1],1);B.add(...Q.meshes());for(const x of[-1,1])for(let i=0;i<3;i++)B.add(k.mesh(k.ball(.036,6),k.matte(i%2?c[2]:0xf2557f),x*(W+.05),-.025,-.05+i*.11));for(const x of[-1,1])B.add(k.mesh(k.rbox(.014,.045,.37,.005,1),k.matte(0x19b3a6),x*(W+.048),.07,.06))}
{const Q=new Paper(k);for(let i=0;i<5;i++)Q.strip(DARK,[-hx*(W+.004),.05-.012*i,-.15+i*.045],[0,-.075,(i%2-.5)*.02],.013,0,1,[0,0,1]);Q.strip(DARK,[-hx*(W+.006),.02,-.17],[0,-.05,.23],.012,0,1,[0,1,0]);B.add(...Q.meshes())}
 // legs, all four on the body so it can rear up
 const lc=look===1?[c[0],c[0],c[0],c[1],c[2]]:look===3?[c[0],c[0],c[2],c[0],c[1]]:[c[0],c[0],c[1],c[2],c[1]];for(const[n,x,z]of[['legFL',-1,-.27],['legFR',1,-.27],['legBL',-1,.28],['legBR',1,.28]])leg(k,put,n,x*.13,-.17,z,H.legs+.04,lc);
 // neck and head
 const h=put('head',0,.1,-.29,'body'),[ny,nz]=H.neck,Q=new Paper(k),neck=pipe([0,ny+.02,nz],[0,-.09,.05],H.head*.98,.165,.86),hr=H.head,skull=pod(hr*1.16,hr*1.2,hr*1.5,.7,0,ny+.07,nz-.03);
 Q.hull(neck,4,10,NEWS,.94,[0,ny/2,nz/2]);Q.shag(neck,look===3?6:5,look===3?12:15,look===3?[c[0],c[0],c[2],c[1],c[0],c[0],c[2]]:look===1?[c[0],c[0],c[2],c[0],c[0]]:[c[0],c[0],c[2],c[1],c[0]],{lift:.026,over:.5});
 Q.hull(skull,6,12,NEWS,.95,[0,ny+.07,nz-.03]);Q.shag(skull,6,17,look===1?[c[0]]:[c[0],c[0],c[0],c[0],c[2]],{lift:.02,t0:.06,t1:.97});
 // muzzle: rows start at the nose and point back
 const mz=nz-.03-hr*.9,my=ny+.035,mr=hr*.86,muz=pipe([0,my-.03,mz-H.muz*.72],[0,my+.012,mz+.03],mr*.93,mr*1.05,1.04);Q.shag(muz,3,14,look===1?[c[1],c[0],c[0]]:look===3?[c[2]]:[c[2],c[2],c[1]],{lift:.018,over:.4});
 const nose=mz-H.muz*.72;h.add(k.mesh(k.ball(mr*1.0,12),k.matte(look===1?0xe7a9b7:0xa8b48a),0,my-.03,nose+.012,0,0,0,[1,.98,.62]));for(const s of[-1,1])h.add(k.mesh(k.ball(.019,8),k.matte(DARK),s*mr*.42,my+.005,nose-mr*.5,0,0,s*.5,[.8,1.35,.6]));
 for(const[x,w,r]of[[-.031,.042,.1],[.016,.046,-.07],[.056,.03,.2]])h.add(k.mesh(k.rbox(w,.062,.024,.008,1),k.matte(TOOTH),x,my-.03-mr*.74,nose-mr*.18,.12,0,r));
 // jaw hangs by a strip
 const j=put('jaw',0,my-.03-mr*.55,mz+.02,'head');j.rotation.x=-.42;j.add(k.mesh(k.rbox(mr*1.5,.045,H.muz*.82,.02,2),k.matte(look===1?c[1]:c[1]),0,-.035,-H.muz*.4),k.mesh(k.rbox(mr*1.16,.014,H.muz*.66,.006,1),k.matte(0x8a2f3f),0,-.01,-H.muz*.4),k.mesh(k.rbox(.036,.04,.02,.006,1),k.matte(TOOTH),-.028,.008,-H.muz*.74,0,0,.12),k.mesh(k.rbox(.03,.034,.02,.006,1),k.matte(TOOTH),.03,.005,-H.muz*.74,0,0,-.2));
 // eyes: to the front and outward, one lamp, one button
 const ex=hr*1.02,ey=ny+.1,ez=nz-.045-hr*.98,s=look===1?1:-1;h.add(face(lamp(k,.06),s*ex*.86,ey,ez,Math.PI-s*.6),face(button(k,.06,look===0?0x31405e:look===1?0x7a3f8f:0x2e5f8a),-s*ex*.86,ey-.006,ez,Math.PI+s*.6,.0));
 // brow of paper over the lamp: a tired, cross look
 Q.strip(c[look===1?2:1],[s*ex*.2,ey+.095,ez-.05],[s*.1,-.012,.05],.05,0,2,[0,.35,-1]);
 // ears
 for(const x of[-1,1]){const flop=x===s?.12:look===1?.3:.95,g=k.group(),E=new Paper(k),el=H.ear,er=pipe([0,el,0],[0,0,0],.012,look===0?.052:.042,1.15);E.hull(er,3,7,NEWS,.9,[0,el/2,0]);E.shag(er,4,8,[c[1],c[0],c[0],c[0]],{lift:.014});g.add(...E.meshes(),k.mesh(k.ball(.03,8),k.matte(look===1?c[1]:0xe59aa8),0,el*.42,-.03,0,0,0,[.8,el*13,.5]));g.position.set(x*hr*.72,ny+.07+hr*.9,nz+.035);g.rotation.set(.05,0,-x*(.18+flop));h.add(g)}
 // mane down the neck, forelock
 const mc=look===1?[c[1],c[2],c[1],0xffc53a]:look===3?[c[1],c[2]]:[c[1],c[2]],mn=look===3?11:10;for(let i=0;i<mn;i++){const t=i/(mn-1),p=[0,ny+.17-t*(ny+.1),nz+.1+t*.11+hr*.25];for(const x of look===1?[-1,0,1]:[-1,1])Q.strip(mc[(i>>1)%mc.length],p,[x*(look===1?.085:.055)+(R()-.5)*.03,look===1?.05:.06+.04*R(),.08+.07*R()],look===1?.055:.085,look===1?.75:.15,2,look===1?null:[x*.3,.8,-.5])}
 for(const x of[-1,0,1])Q.strip(mc[(x+1)%mc.length],[x*.03,ny+.07+hr*1.15,nz-.02],[x*.05,.035,-.13],.05,.65,2);
 if(look===1){const T=k.THREE,z0=nz-.1,y0=ny+.18,hp=[];for(let i=0;i<=26;i++){const t=i/26,a=t*6.283*3.2,r=.047*(1-t)+.006;hp.push(new T.Vector3(Math.cos(a)*r,t*.27,Math.sin(a)*r))}const hn=k.group(k.mesh(k.cone(.05,.3,10),k.plastic(0xffc53a),0,.14,0),k.mesh(new T.TubeGeometry(new T.CatmullRomCurve3(hp),28,.0105,4),k.plastic(0xf39a1f)));hn.position.set(0,y0,z0);hn.rotation.x=-.5;h.add(hn)}
 h.add(...Q.meshes());const hl=halter(k,.16,.17,[.015,-.3,.03]);hl.position.set(0,look===3?.16:.09,look===3?.0:-.01);hl.rotation.x=.32;h.add(hl);
 // tail: a broom of strips
 const t=put('tail',0,.1,.39,'body'),TP=new Paper(k);t.add(k.mesh(new k.THREE.TubeGeometry(new k.THREE.CatmullRomCurve3([[0,0,0],[0,.03,.09],[0,-.01,.17]].map(p=>new k.THREE.Vector3(...p))),6,.024,6),k.matte(KRAFT)));const tl=look===3?.11:.25;for(let i=0;i<11;i++){const a=i/11*6.283;TP.strip(mc[i%mc.length],[0,-.005,.15],[Math.cos(a)*.085,Math.sin(a)*.07-.05,tl*(.75+.4*R())],.045,.5,2)}t.add(...TP.meshes())}
/** The star: a round belly with paper cones on all sides and a face that comes off. */
function estrella(k,look,c,put){const y=.74,r=.29,B=put('body',0,y,.1),P=new Paper(k),shape=pod(r,r*.98,r,.9);P.hull(shape,8,14,NEWS,.95);P.shag(shape,8,24,[c[0],c[0],c[1],c[0],c[0],c[2],c[0],c[0]],{lift:.026,t0:.06,t1:.96});
 const spike=(g,P,at,d,len,rr,cs,broken)=>{d=unit(d);const A=add(at,d,broken?len*.55:len),s=pipe(A,at,broken?rr*.5:.012,rr);P.hull(s,3,9,NEWS,.92,mix(A,at,.5));P.shag(s,broken?3:5,12,cs,{lift:.016,over:.4});if(broken){const q=hole(k,rr*.62,2,SWEETS);q.position.set(...A);q.quaternion.setFromUnitVectors(new k.THREE.Vector3(0,0,1),new k.THREE.Vector3(...d));g.add(q)}else for(let i=0;i<7;i++){const a=i/7*6.283;P.strip([c[1],c[2],0xfff0d2][i%3],A,add([Math.cos(a)*.06,Math.sin(a)*.06-.03,Math.sin(a*2)*.05],d,.13+.06*R()),.026,.55,2)}};
 const a=[c[1],c[1],c[0],c[2],c[0]],b=[c[2],c[2],c[0],c[1],c[0]];spike(B,P,[-.2,.06,.02],[-1,.32,.05],.36,.135,a);spike(B,P,[.2,.06,.02],[1,.32,.05],.36,.135,b,true);spike(B,P,[0,.02,.2],[0,.12,1],.34,.135,a);spike(B,P,[-.02,.19,.11],[-.15,1,.6],.3,.12,b);B.add(...P.meshes());
 B.add(face(hole(k,.1,3,SWEETS),-.16,-.06,.215,-.65));
 for(const[n,x,z]of[['legFL',-1,-.14],['legFR',1,-.14],['legBL',-1,.16],['legBR',1,.16]])leg(k,put,n,x*.14,-.18,z,y-.18,[c[2],c[2],c[0],c[1],c[1]],.08);
 const h=put('head',0,.1,-.17,'body'),Q=new Paper(k),f=pod(.215,.21,.17,.9,0,.06,-.06);Q.hull(f,7,12,NEWS,.95,[0,.06,-.06]);Q.shag(f,7,18,[c[0],c[0],c[0],c[0],c[0],c[1]],{lift:.02,t0:.06,t1:.95,bald:(t,q)=>{const p=f(t,q);return p[2]<-.14&&Math.abs(p[1]+.005)<.055&&Math.abs(p[0])<.13}});spike(h,Q,[0,.2,-.04],[.06,1,-.1],.36,.125,a);
 h.add(face(lamp(k,.062),-.088,.115,-.212,Math.PI+.36),face(button(k,.062,0x7a3f8f),.094,.108,-.21,Math.PI-.36));Q.strip(c[2],[-.03,.205,-.225],[-.12,-.015,.05],.05,0,2,[0,.35,-1]);h.add(...Q.meshes());
 // mouth: a long stitched slit with teeth
 h.add(k.mesh(k.rbox(.24,.06,.06,.026,2),k.matte(0x5a1f2c),0,.0,-.2));for(const[x,q]of[[-.07,.1],[-.02,-.06],[.035,.05],[.085,-.12]])h.add(k.mesh(k.rbox(.04,.05,.024,.008,1),k.matte(TOOTH),x,.016,-.232,0,-x*1.5,q));
 const j=put('jaw',0,-.035,-.1,'head');j.rotation.x=-.12;j.add(k.mesh(k.rbox(.25,.075,.17,.034,2),k.matte(c[1]),0,-.03,-.075),k.mesh(k.rbox(.034,.04,.02,.006,1),k.matte(TOOTH),-.05,.015,-.145,0,0,.1),k.mesh(k.rbox(.034,.036,.02,.006,1),k.matte(TOOTH),.05,.012,-.145,0,0,-.15));
 const hl=halter(k,.118,.118,[.02,-.13,-.24]);hl.position.set(0,.262,-.04);hl.rotation.y=2.5;h.add(hl);
 const t=put('tail',0,-.06,.27,'body'),TP=new Paper(k);for(let i=0;i<9;i++)TP.strip(c[i%3],[0,0,0],[(R()-.5)*.16,(R()-.6)*.12,.3+.1*R()],.045,.6,2);t.add(...TP.meshes())}

// ---- how it moves. w = gallop phase; +x swings a leg forward, +x on the body lifts the nose
const eo=t=>1-(1-t)**3;
function pose(P,s){const z=s.z,B=P.body,H=P.head,T=P.tail,J=P.jaw,L=[P.legFL,P.legFR,P.legBL,P.legBR];if(!B||!L[0])return;const w=z?.gait??s.step??s.t*9,v=Math.min(1,(s.speed||0)/9),q=s.seed*6.283,set=(p,x,y=0,zz=0)=>p&&p.r.set(x,y,zz),mv=(p,x,y,zz)=>p&&p.p.set(x,y,zz),st=z?.ps||'run',pt=z?.pt||0,idle=1-v,t=s.t;
 let bx=.17*v*Math.sin(w+.5)+.02*idle*Math.sin(t*3+q),bz=(z?.lean||0)+.05*Math.sin(w*.5+q),by=.15*v*Math.max(0,Math.sin(w+1.1))+.012*idle*Math.sin(t*3+q),bzz=0;
 const A=.98*v,F=[A*Math.sin(w),A*Math.sin(w-.55),A*Math.sin(w+2.5),A*Math.sin(w+3)],roll=[0,0,0,0];let hx=-.24*v*Math.sin(w+.2)-.05+.1*idle*Math.sin(t*2+q),hy=.12*Math.sin(t*2.3+q),hz=.2*Math.sin(w*.5+q)+(s.seed-.5)*.35,jaw=.12+.1*Math.sin(w*2),tx=-.75*v-.3*Math.sin(w-.9)*v,ty=.3*Math.sin(w*.5+q)+.35*idle*Math.sin(t*7+q);
 if(st==='hang'){const a=Math.sin(t*5+q)*.28;bx=.5+a*.5;bz=a;by=0;for(let i=0;i<4;i++){F[i]=(i<2?-.45:-.3)+Math.sin(t*11+i*2)*.28;roll[i]=(i%2?1:-1)*.12}hx=.25;jaw=.5;tx=.5}                                    // on the rope, kicking
 else if(st==='fall'){bx=.1;by=0;F[0]=F[1]=.8;F[2]=F[3]=-.8;for(let i=0;i<4;i++)roll[i]=(i%2?1:-1)*.35;hx=.4;jaw=.6;tx=-1.2}
 else if(st==='wind'){const k=eo(Math.min(1,pt/(N.WIND*.55))),sh=Math.sin(t*46)*.03*k;bx=.8*k;by=.2*k;bzz=.14*k;bz=sh;F[0]=.7*k+Math.sin(t*24)*.5*k;F[1]=.7*k-Math.sin(t*24)*.5*k;F[2]=F[3]=-.62*k;hx=-.5*k;hz*=.4;jaw=.75*k;tx=-.3+.8*k}     // rears up and paws: your warning
 else if(st==='air'){const k=Math.min(1,pt/.12),d=clamp(-(z?.vel.y||0)*.09,-.35,.4);bx=(.8-(.8+d)*k);by=.05;F[0]=1.35*k;F[1]=1.2*k;F[2]=-1.15*k;F[3]=-1.3*k;hx=.18;hz*=.3;jaw=z?.bit?.05:.9;tx=-.9}
 else if(st==='land'){const k=1-eo(Math.min(1,pt/N.LAND)),b=Math.sin(Math.min(1,pt/.16)*Math.PI);bx=-.22*k-.1*b;by=-.1*b;F[0]=.6*k;F[1]=.75*k;F[2]=.35*k;F[3]=.2*k;for(let i=0;i<4;i++)roll[i]=(i%2?1:-1)*.3*k;hx=-.4*k;hz+=Math.sin(pt*30)*.35*k;jaw=.2+.3*k}   // skids, shakes its head
 const f=s.flinch||0;if(f>.01){bx-=.24*f;by+=.05*f;hx+=.5*f;hz+=.4*f*(s.seed>.5?1:-1);tx-=.5*f}
 if(s.stun>0){hz+=Math.sin(t*22)*.3;bz+=Math.sin(t*9)*.12}
 if(s.dead>=0){const k=Math.min(1,s.dead/.32),e=k*k,sd=s.seed>.5?1:-1,bn=s.dead>.32?Math.max(0,.09*Math.sin((s.dead-.32)*15)*Math.exp(-(s.dead-.32)*7)):0;bx=0;bz=sd*1.5*e;by=-.42*e+bn+.12*Math.sin(k*Math.PI);for(let i=0;i<4;i++){F[i]=(i<2?.35:-.35)*e+Math.sin(s.dead*38+i)*.12*Math.exp(-s.dead*3);roll[i]=(i%2?1:-1)*.12*e}hx=.35*e;hz=-sd*.3*e;jaw=.7;tx=-.4}      // tips over, stiff as cardboard
 set(B,bx,0,bz);mv(B,0,by,bzz);set(H,hx,hy,hz);if(J)set(J,-jaw+.1);set(T,tx,ty);for(let i=0;i<4;i++)if(L[i])set(L[i],F[i],0,roll[i])}

// ---- how it thinks
const D=new Vector3(),UP=new Vector3(0,1,0),E1=new Vector3(),E2=new Vector3();
const flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),mode=(z,m)=>{z.ps=m;z.pt=0};
const sees=(z,t)=>!G.world.los||G.world.los(E1.set(z.pos.x,z.pos.y+.8,z.pos.z),E2.set(t.pos.x,t.pos.y+.9,t.pos.z));
function born(z){const n=Math.max(3,Z.round);z.maxHp=z.hp=z.stats.maxHp=Math.round(RULES.HP(Math.round(3+(n-3)*.6))*.5);z.run=true;z.gait=z.seed*6;z.lean=0;z.lap=0;z.spinDir=Z.horde.filter(o=>o.kind==='pinata'&&o.alive).length%2?1:-1;z.laps=rand(...N.LAP);z.near=rand(-.5,.5);z.think=0;z.bit=false;z.leak=rand(.3,1);
 // through a window makes no sense for a thing on a rope: it comes down inside the room
 if(z.win){const w=z.win;z.pos.set(w.x-Math.sin(w.ry)*2.6,w.y+.3,w.z-Math.cos(w.ry)*2.6);z.win=null}
 const g=G.world?.ground?.(z.pos.x,z.pos.y+.5,z.pos.z);if(g!=null)z.pos.y=g;z.floor=z.pos.y;const c=G.world?.ray?.(E1.set(z.pos.x,z.pos.y+1.2,z.pos.z),UP,9);z.roof=c?c.point.y:null;
 mode(z,'hang');z.mode='drop';z.pos.y=z.roof!=null?Math.max(z.floor+.4,Math.min(z.floor+3.4,z.roof-2.1)):z.floor+3.4;z.vel?.set(0,0,0);if(z.roof!=null)hangRope(z)}
/** Steer: want (x,z) in m/s, gallop, gravity, walls. */
function drive(z,dt,x,q,grip=9,g=N.GRAV){const f=1-(z.status.frost||0),k=Math.exp(-(z.knocked>0?2.5:grip)*dt);x*=f;q*=f;for(const o of Z.horde)if(o!==z&&o.alive){const a=z.pos.x-o.pos.x,b=z.pos.z-o.pos.z,d=a*a+b*b;if(d<1.3&&d>1e-4){const l=Math.sqrt(d),s=(1.14-l)*9;x+=a/l*s;q+=b/l*s}}
 z.vel.x=z.vel.x*k+x*(1-k);z.vel.z=z.vel.z*k+q*(1-k);z.vel.y-=g*dt;glide(z,dt);if(z.pos.y<-20)kill(z,{})}
/** Move and tell brain.js that this speed is my own: whatever differs later is a push from a shot. */
function glide(z,dt){const X=z.pos.x,Q=z.pos.z;G.world.move(z,dt);own(z);z.speed=(z.speed||0)+(Math.hypot(z.pos.x-X,z.pos.z-Q)/dt-(z.speed||0))*Math.min(1,10*dt)}
const own=z=>{z.vx=z.vel.x;z.vz=z.vel.z;z.stood=z.onGround;z.airT=0};
function turn(z,dt,x,q,rate=9){const d=clamp(wrapPi(Math.atan2(-x,-q)-z.yaw),-rate*dt,rate*dt);z.yaw+=d;z.lean+=(clamp(d/Math.max(dt,1e-4)*.13,-.38,.38)-z.lean)*Math.min(1,dt*8)}
const busy=t=>{let n=0;for(const o of Z.horde)if(o.alive&&o.kind==='pinata'&&o.target===t&&(o.ps==='wind'||o.ps==='air'))n++;return n};
/** One bite, fair: brain.js lets only one zombie hit the same person at a time. */
const bite=(z,t,A)=>A.hit?A.hit(z,t,1,{knock:.8})!==false:G.time-(t.hurtT??-9)>.25&&(damage(t,RULES.DAMAGE*z.def.damage,{a:z,melee:true,kind:'melee',knock:.8}),true);
function choose(z){let b=null,bd=1e9;for(const a of team())if(standing(a)){const d=a.pos.distanceToSquared(z.pos)*(a===z.target?.7:1);if(d<bd){bd=d;b=a}}return b}
function think(z,dt,A){z.pt+=dt;const v0=Math.hypot(z.vel.x,z.vel.z);z.gait+=v0*dt*1.75;
 if(z.ps==='hang'){z.vel.set(0,0,0);own(z);z.yaw+=dt*(z.seed-.5)*3;if(z.pt>N.HANG+z.seed*.25){mode(z,'fall');bus.emit('z:snap',{v:z,pos:z.pos.clone()})}return true}
 if(z.ps==='fall'){drive(z,dt,0,0,4,24);if(z.onGround||z.pt>1.5){z.mode='chase';mode(z,'land');dust(z,9)}return true}
 if((z.think-=dt)<=0||!z.target||!standing(z.target)){z.think=.35;const t=choose(z);if(t!==z.target){z.target=t;z.lap=0}z.see=!!t&&sees(z,t)}
 const t=z.target;if(!t){z.attack=-1;drive(z,dt,0,0);return true}
 const dx=t.pos.x-z.pos.x,dz=t.pos.z-z.pos.z,d=Math.hypot(dx,dz)||1e-3,dy=t.pos.y-z.pos.y,V=z.def.speed[0]+(z.def.speed[1]-z.def.speed[0])*z.seed;
 // sweets fall out while it runs
 if(v0>5&&(z.leak-=dt)<=0){z.leak=rand(.5,1.3);if(level()>0&&eyeDist(z.pos)<22)burst({pos:D.set(z.pos.x,z.pos.y+.7,z.pos.z),kind:'chunk',n:1,size:.075,speed:1.6,colors:SWEETS,life:2.4,inherit:null})}
 switch(z.ps){
 case'wind':z.attack=.44*Math.min(1,z.pt/N.WIND);drive(z,dt,t.vel.x*.85,t.vel.z*.85,12);if(z.pt<N.WIND*.75)turn(z,dt,dx+t.vel.x*.35,dz+t.vel.z*.35,8);if(z.pt>=N.WIND){                  // the leap is fixed now: dash and it flies past
   const up=Math.max(3.3,Math.sqrt(2*N.GRAV*Math.max(0,dy+.55))),T=(up+Math.sqrt(Math.max(.1,up*up-2*N.GRAV*Math.max(-3,dy))))/N.GRAV,gx=dx+t.vel.x*T*.85,gz=dz+t.vel.z*T*.85,s=clamp((Math.hypot(gx,gz)+.35)/T,4.5,14);z.vel.set(-Math.sin(z.yaw)*s,up,-Math.cos(z.yaw)*s);z.onGround=false;own(z);z.bit=false;mode(z,'air');bus.emit('z:leap',{v:z,target:t})}return true;
 case'air':z.attack=Math.min(.99,.45+z.pt*.8);z.vel.y-=N.GRAV*dt;glide(z,dt);if(!z.bit&&z.pt>.08&&d<N.BITE&&Math.abs(dy)<1.5&&!(t.dash?.t>0)&&bite(z,t,A)){z.bit=true;z.vel.x*=.35;z.vel.z*=.35;own(z)}
   if(z.pt>.12&&z.onGround||z.pt>1.6){mode(z,'land');z.attack=-1;dust(z,4)}return true;
 case'land':drive(z,dt,0,0,5);if(z.pt>N.LAND){mode(z,'run');z.lap=0;z.laps=rand(.35,.6);z.spinDir*=Math.random()<.5?-1:1}return true;
 case'circle':{const dir=z.spinDir,fast=Math.hypot(t.vel.x,t.vel.z)>6,ang=Math.atan2(z.pos.z-t.pos.z,z.pos.x-t.pos.x);if(z.ang!==undefined)z.lap+=Math.abs(wrapPi(ang-z.ang));z.ang=ang;if(fast)z.lap+=dt*2.6;const done=z.lap/6.283>=z.laps,rr=N.RING[0]+z.near-(N.RING[0]-N.RING[1])*clamp(z.lap/5,0,1),a=ang+dir*.75;let x=t.pos.x+Math.cos(a)*rr-z.pos.x,q=t.pos.z+Math.sin(a)*rr-z.pos.z;const l=Math.hypot(x,q)||1;x/=l;q/=l;
   turn(z,dt,x,q);{let vx=x*V+t.vel.x*.7,vz=q*V+t.vel.z*.7;const m=Math.min(1,z.def.speed[1]*1.06/Math.hypot(vx,vz));drive(z,dt,vx*m,vz*m)}
   z.stall=v0<V*.35&&z.pt>.35?(z.stall||0)+dt:0;if(z.stall>.22){z.stall=0;if(z.turned){mode(z,'charge')}else{z.turned=true;z.spinDir*=-1;z.pt=0}return true}      // a wall: other way round, then straight in
   if(!z.see||d>12){mode(z,'run');return true}
   const side=Math.abs(wrapPi(Math.atan2(-(z.pos.x-t.pos.x),-(z.pos.z-t.pos.z))-t.yaw));if((done&&(fast||side>.8&&side<2.5||z.pt>5)||z.pt>7)&&busy(t)<N.TOGETHER)mode(z,'charge');return true}
 case'charge':{const ax=dx+t.vel.x*.3,az=dz+t.vel.z*.3,l=Math.hypot(ax,az)||1,v=z.def.speed[1];turn(z,dt,ax,az,11);drive(z,dt,ax/l*v,az/l*v)}if(d<N.LEAP+(dy>1?1:0)&&Math.abs(dy)<3.6){if(busy(t)<N.TOGETHER&&z.see)mode(z,'wind');else if(d<2.2){mode(z,'circle');z.lap=3;z.ang=undefined}}else if(!z.see&&d>4||z.pt>2.5)mode(z,'run');return true;
 default:                                                                    // run: the way there is the horde's business, the last nine metres are mine
   if(z.see&&d<9&&Math.abs(dy)<1.4&&z.pt>.15){mode(z,'circle');z.ang=undefined;z.turned=false;return true}
   if(z.see&&Math.abs(dy)>=1.4&&d<4&&dy<3.6&&busy(t)<N.TOGETHER){mode(z,'wind');return true}
   z.attack=-1;z.run=true;{const y=z.yaw;A.chase(z,dt);z.lean+=(clamp(wrapPi(z.yaw-y)/Math.max(dt,1e-4)*.13,-.38,.38)-z.lean)*Math.min(1,dt*8)}return true}}

// ---- what everybody sees around it: landing dust, the burst, the gust at the start of the night, the ropes
const dust=(z,n)=>{burst({pos:D.set(z.pos.x,z.pos.y+.1,z.pos.z),kind:'puff',n,size:.3,speed:2.4,colors:[0xe9dcc2,0xcdbf9f]});burst({pos:D,kind:'shard',n:n>>1,size:.08,speed:3.5,colors:PAPER[z.look%4]})};
bus.on('ko',e=>{const z=e.v;if(z?.kind!=='pinata'||z.popped)return;z.popped=true;const p=new Vector3(z.pos.x,z.pos.y+.75,z.pos.z),d=e.dir?new Vector3(e.dir.x*.5,.75,e.dir.z*.5):UP;
 burst({pos:p,kind:'shard',n:12,size:[.08,.15],speed:[3,8],dir:d,spread:.75,gravity:6.5,drag:1.7,life:2.3,colors:PAPER[z.look%4],jitter:.25})});      // confetti, sweets and streamers: fx/goo.js
const rand2=()=>Math.random()*2-1;let gust=0,gustT=0,last=-1,wind=1;
bus.on('z:round',e=>{if(e.kind!=='pinata')return;gust=3.4;gustT=0;wind=Math.random()<.5?1:-1;bus.emit('z:flicker',{s:2.8,t:2.8})});
/** A rope end that swings: 1.9 m, twisted, with a bit of torn paper still in the knot. Hangs from 0 downward. */
export function rope(k){const T=k.THREE,g=k.group();sd=4242;for(const s of[0,1]){const p=[];for(let i=0;i<=22;i++){const y=-1.8*i/22,a=i*1.35+s*Math.PI;p.push(new T.Vector3(Math.cos(a)*.02,y,Math.sin(a)*.02))}g.add(k.mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p),46,.024,5),k.matte(s?ROPE2:ROPE)))}
 g.add(k.mesh(k.ball(.07,10),k.matte(ROPE),0,-1.72,0,0,0,.3,[1,1.15,1]),k.mesh(new T.TorusGeometry(.05,.024,6,12),k.matte(ROPE2),0,-1.7,0,1.2,.3,0));const P=new Paper(k);for(let i=0;i<8;i++)P.strip(i%2?ROPE:0xe2c08a,[0,-1.78,0],[(R()-.5)*.2,-.16-.08*R(),(R()-.5)*.2],.024,0,1);for(let i=0;i<5;i++)P.strip(PAPER[0][i%3],[0,-1.7,0],[(R()-.5)*.36,-.12-.1*R(),(R()-.5)*.36],.07,.4,2);g.add(...P.meshes());return g}
const MAXR=14,ropes=[];let rm=null;const O=new Object3D();
function hangRope(z){let r=ropes.length<MAXR?ropes[ropes.push({})-1]:ropes.reduce((a,b)=>a.t>b.t?a:b);Object.assign(r,{x:z.pos.x,y:z.roof,z:z.pos.z,len:Math.max(.4,z.roof-(z.pos.y+1.15)),t:0,a:rand(0,6.28),v:z,on:true})}
bus.on('z:start',async()=>{ropes.length=0;if(rm){if(rm.parent!==G.scene)G.scene?.add(rm);return}if(!G.scene)return;const k=await import('../../../kit.js'),{mergeGeometries}=await import('../../../../vendor/addons/BufferGeometryUtils.js'),L=[],c=new Color();for(const m of k.bake(rope(k)).children){const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry,n=g.attributes.position.count,a=new Float32Array(n*3);c.copy(m.material.color);for(let i=0;i<n;i++)a.set([c.r,c.g,c.b],i*3);g.setAttribute('color',new k.THREE.BufferAttribute(a,3));L.push(g)}
 rm=new InstancedMesh(mergeGeometries(L),new MeshStandardMaterial({vertexColors:true,roughness:.85}),MAXR);rm.instanceMatrix.setUsage(DynamicDrawUsage);rm.frustumCulled=false;rm.castShadow=false;rm.receiveShadow=true;O.scale.setScalar(0);O.position.set(0,-50,0);O.updateMatrix();for(let i=0;i<MAXR;i++)rm.setMatrixAt(i,O.matrix);G.scene.add(rm)});
beforeView(()=>{const now=G.time||0;if(now===last)return;const dt=clamp(now-last,0,.1);last=now;
 if(gust>0){gust-=dt;gustT-=dt;if(gustT<=0){gustT=.1;const S=G.seats,s=S[Math.random()*S.length|0],p=s?.actor?.pos;if(p)burst({pos:new Vector3(p.x-wind*5+rand2()*2,p.y+1.2+Math.random()*1.6,p.z+rand2()*5),kind:'shard',n:9,size:[.05,.11],speed:[6,12],dir:new Vector3(wind,.12,rand2()*.25),spread:.12,gravity:1.8,drag:.7,life:2.6,jitter:1.6,colors:PAPER[(gust*9|0)%4]})}}
 if(!rm)return;let any=false;for(let i=0;i<MAXR;i++){const r=ropes[i];if(!r?.on)continue;any=true;r.t+=dt;const held=r.v?.ps==='hang'&&r.v.alive;if(held)r.t=0;const out=clamp((r.t-5)/1.2,0,1),sw=held?Math.sin(now*5+r.v.seed*6.283)*.09:Math.exp(-r.t*.55)*.62*Math.sin(r.t*3.1+.4);if(out>=1||!Z.on){r.on=false;O.scale.setScalar(0)}else{O.position.set(r.x,r.y+out*out*(r.len+.4),r.z);O.rotation.set(sw*Math.cos(r.a),r.a,sw*Math.sin(r.a));O.scale.set(1,r.len/1.8,1)}O.updateMatrix();rm.setMatrixAt(i,O.matrix)}
 if(any)rm.instanceMatrix.needsUpdate=true});

export default {id:'pinata',name:'Piñata',hp:.8,damage:.8,tickets:1,speed:[10,11.8],height:1.42,radius:.5,reach:1.4,swing:.8,first:3,weight:()=>0,solo:true,looks:4,paper:PAPER,sweets:SWEETS,fall:'burst',build,pose,born,think};
