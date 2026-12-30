// "Door man": the palace's old ram mascot, moth-eaten and burst at the belly, still in his red door man's coat, with somebody green inside. He walks. Then he digs his hoof in, lowers the horns and charges in a straight line.
// Step aside and he falls flat on his face: the seam on his back bursts open and every hit counts double until he is up again.
import {Z,G,bus} from '../state.js';import {smooth} from '../../../util.js';
import {lite,soft,bands,taper,joints,eye,stitches,stuffing,at,woolRing} from './runner.js';
const WOOL=0xe6d6b4,COAT=0xa52f38,GOLD=0xf0b03c,HORN=0xd6a157,FACE=0x9a6f55,NAVY=0x27304a,GREEN=0x9ac46e,DARK=0x2a1a20;
/** The numbers of his charge: seconds of warning, m/s, how far past you he runs, seconds on the floor, from/to metres, seconds between two charges. */
export const CHARGE={warn:.95,speed:14.5,past:7,floor:2.8,near:8,far:16,wait:5,open:2};
export default {id:'bouncer',name:'Door man',hp:6,damage:1.7,tickets:5,speed:[3.2,5.2],height:2.4,radius:.62,reach:2.1,swing:1.15,first:6,looks:1,tough:true,push:.35,
 weight:n=>n>=6&&Z.horde.reduce((s,z)=>s+(z.alive&&z.kind==='bouncer'?1:0),0)<(n<11?1:n<17?2:3)?Math.min(.22,.09+.01*(n-6)):0,
 build(kit){const k=lite(kit),{root,parts,J}=joints(k),m=k.mesh,wool=k.matte(WOOL),coat=k.matte(COAT),gold=k.plastic(GOLD),green=k.matte(GREEN),dark=k.matte(DARK);
  const fluff=new k.THREE.SphereGeometry(1,7,5),curl=(r,x,y,z)=>m(fluff,wool,x,y,z,x*3,y*5,0,r);
  // the coat, and the belly that didn't fit
  const T=[[.001,-.1],[.3,-.08],[.44,.06],[.52,.28],[.53,.52],[.5,.76],[.4,.98],[.22,1.1],[.001,1.13]];
  J('body',0,.74,0,[m(soft(k,T,{sz:.86,n:26,seg:15}),coat),m(k.torus(.475,.05,24),gold,0,.1,0,Math.PI/2,0,0,[1,.87,1]),
   m(k.ball(.33,18),green,0,.4,-.31,0,0,0,[.95,1,.9]),at(stuffing(k,.09,5),-.25,.2,-.46),at(stuffing(k,.08,4),.25,.6,-.44),m(k.ball(.035),k.matte(0x6f9a4c),.02,.36,-.6),
   // torn edge of the coat all around the hole
   ...[...Array(11).keys()].map(i=>{const a=i/11*6.283,r=.3,x=Math.cos(a)*r,y=.4+Math.sin(a)*r;return m(k.ball(.09),k.matte(i%3?0xc23c42:0x7d1f2b),x,y,-.86*Math.sqrt(.525*.525-x*x)-.015,0,-x*1.2,a,[.8,1.2,.45+.25*(i%2)])}),
   at(stitches(k,.34,5,.07,DARK),0,.57,-.585,-.45,0,.12),
   // braid, buttons, shoulder boards, bow tie, brass badge
   ...[-1,1].flatMap(s=>[m(k.tube([[s*.17,1.02,-.25],[s*.3,.86,-.315],[s*.41,.62,-.29]],.022,8),gold),m(k.ball(.045,10),gold,s*.335,.8,-.32,0,0,0,[1,1,.6]),m(k.cyl(.17,.19,.06,18),gold,s*.47,1.06,0,0,0,-s*.36),...[-2,-1,0,1,2].map(i=>m(k.cap(.026,.06,6),gold,s*(.65-Math.abs(i)*.02),.96,i*.075,0,0,s*.25))]),
   m(k.ball(.09,10),k.plastic(0x1d2030),-.1,1.02,-.33,0,0,.2,[1.15,.85,.6]),m(k.ball(.09,10),k.plastic(0x1d2030),.1,1.02,-.33,0,0,-.2,[1.15,.85,.6]),m(k.ball(.045,8),k.plastic(0x1d2030),0,1.02,-.37),
   m(k.extrude(k.star(.085,.05,6),.02,.008,1),gold,-.31,.68,-.43,0,.55,0),
   // moth holes and a patch
   m(k.rbox(.2,.2,.03,.014),k.matte(0x3a8f96),.33,.24,.32,0,.72,.2),at(stitches(k,.2,4,.045,WOOL),.345,.34,.335,0,.72,.2),...[[-.4,.3,.28,-.95],[-.3,.78,.31,-.7],[.42,.62,.2,1.1]].map(([x,y,z,r])=>m(k.ball(.05,8),dark,x,y,z,0,r,0,[1,1.3,.35])),
   // the seam on his back
   m(k.ball(.1,10),dark,0,.55,.415,0,0,0,[.5,3.4,.4]),...[-2,-1,0,1,2].map(i=>m(k.cap(.017,.13,6),k.matte(WOOL),0,.55+i*.125,.462-Math.abs(i)*.012,0,0,Math.PI/2+(i%2?.3:-.25)))]);
  // what bursts out of that seam when he lies there (hidden inside until then)
  J('seam',0,.55,.16,[m(k.ball(.2,14),k.glow(0xffc23a,1.8),0,0,0,0,0,0,[.85,1.75,.8]),...[[-.17,.2],[.17,.12],[-.18,-.05],[.18,-.14],[-.13,-.28],[.1,.31]].map(([x,y])=>at(stuffing(k,.1,2),x,y,.06)),m(k.ball(.06,8),k.matte(GREEN),.02,.1,.16),m(k.ball(.045,8),k.matte(GREEN),-.05,-.1,.15)],'body');
  // the ram's head: horns first
  const horn=s=>{const p=[];for(let i=0;i<=16;i++){const t=i/16,a=-.75+t*6.5,c=.29*(1-.62*t),u=.36*t,w=Math.sin(a)*c;p.push([s*(.24+u*.76+w*.65),.36+Math.cos(a)*c-.05*t,.0+w*.76-u*.65])}return k.group(m(taper(k,p,t=>(.15*(1-t*.7))*(1+.13*Math.sin(t*50)),26,8),k.plastic(HORN)),m(k.ball(.043),k.plastic(0xfff1d6),...p[16]))};
  J('head',0,1.02,-.16,[m(k.ball(.29,18),wool,0,.27,.02,0,0,0,[1,1.02,.95]),...[[-.13,.5,-.1],[0,.54,-.13],[.13,.5,-.1],[-.2,.42,.1],[.2,.42,.1],[0,.5,.12],[-.24,.2,.12],[.24,.2,.12],[-.12,.3,.27],[.12,.3,.27],[0,.12,.26]].map(([x,y,z],i)=>curl(.1+.018*(i%3),x,y,z)),horn(-1),horn(1),
   m(soft(k,[[.001,-.3],[.11,-.29],[.17,-.2],[.17,-.05],[.2,.12],[.001,.2]],{sx:1.05,sz:.72,n:18,seg:12}),k.matte(FACE),0,.26,-.2,Math.PI/2),m(k.ball(.055,10),dark,0,.32,-.475,0,0,0,[1.5,.7,.6]),
   // somebody looks out of his mouth
   m(k.ball(.15,14),dark,0,.1,-.27,0,0,0,[1.05,.75,1]),m(k.ball(.125),green,0,.07,-.34),eye(k,-.05,.085,-.455,.034,.15),eye(k,.052,.08,-.455,.025,-.15),
   ...[-.06,.055].map((x,i)=>m(k.rbox(.085,.1,.035,.02),k.plastic(0xfff1d6),x,.175-i*.012,-.45,.1,0,i?.12:-.05)),
   // one plastic eye still in place, the other hangs on its thread
   m(k.ball(.095,14),k.plastic(0xfafafa),-.135,.37,-.215,0,0,0,[1,1.05,.7]),m(k.ball(.045,10),k.plastic(0x15171c),-.15,.355,-.275,0,0,0,[1,1,.5]),m(k.ball(.075,12),dark,.135,.37,-.225,0,0,0,[1,1,.5]),m(k.ball(.034,10),k.glow(0xffb52e,2.8),.135,.37,-.255),
   m(k.tube([[.14,.36,-.26],[.2,.28,-.31],[.215,.17,-.32]],.009,6),k.matte(0xfafafa)),m(k.ball(.085,12),k.plastic(0xfafafa),.22,.1,-.33),m(k.ball(.04,10),k.plastic(0x15171c),.235,.075,-.395,0,0,0,[1,1,.5]),
   m(k.cap(.034,.16,8),k.matte(COAT),-.14,.485,-.25,0,0,1.25),m(k.cap(.034,.14,8),k.matte(0x5a3b2c),.14,.475,-.25,0,0,-1.05),
   // the page's little hat between the horns
   at(k.group(m(k.cyl(.125,.135,.13,18),coat,0,.06,0),m(k.torus(.135,.02,18),gold,0,0,0,Math.PI/2),m(k.torus(.122,.014,18),gold,0,.125,0,Math.PI/2),m(k.ball(.03,8),gold,0,.14,0)),.03,.6,-.03,-.08,0,-.2)],'body');
  J('jaw',0,.0,-.2,[m(soft(k,[[.001,-.22],[.09,-.21],[.13,-.12],[.13,.02],[.001,.06]],{sz:.42,n:14,seg:8}),k.matte(FACE),0,-.05,-.03,Math.PI/2-.3),...[-.05,.045].map(x=>m(k.rbox(.06,.065,.03,.014),k.plastic(0xfff1d6),x,-.05,-.21)),curl(.07,-.05,-.17,-.12),curl(.08,.03,-.2,-.07)],'head');
  // sleeves, wool, huge white gloves; one glove has lost its fingers and shows whose hand it is
  for(const[s,n]of[[-1,'armL'],[1,'armR']])J(n,s*.52,.88,0,[m(k.ball(.19,14),coat),m(soft(k,[[.15,-.44],[.17,-.3],[.185,-.1],[.17,.05]],{n:16,seg:6}),coat),m(k.torus(.155,.035,16),gold,0,-.44,0,Math.PI/2),m(k.cap(.125,.24,12),wool,0,-.6,0),m(woolRing(k,.095,.07,5),wool,0,-.56,0),m(woolRing(k,.09,.07,6),wool,0,-.67,0),
    m(k.ball(.155,14),k.matte(0xf4efe4),0,-.86,0,0,0,0,[.85,1,1.05]),m(k.torus(.115,.03,14),k.matte(0xf4efe4),0,-.745,0,Math.PI/2),...[-.095,0,.095].map(z=>m(k.cap(s<0?.056:.036,.1,8),s<0?k.matte(0xf4efe4):green,-s*.01,-1.0,z,z*-2.4)),m(k.cap(s<0?.05:.034,.08,8),s<0?k.matte(0xf4efe4):green,-s*.05,-.88,-.16,-.8)],'body');
  for(const[s,n]of[[-1,'legL'],[1,'legR']])J(n,s*.22,.74,0,[m(soft(k,[[.17,-.46],[.2,-.36],[.235,-.12],[.2,.06],[.001,.08]],{n:16,seg:8}),k.matte(NAVY)),m(k.rbox(.03,.4,.05,.012),gold,s*.215,-.24,0,0,0,s*.09),m(woolRing(k,.125,.075,7),wool,0,-.5,0),
   m(soft(k,[[.001,-.74],[.17,-.735],[.18,-.7],[.13,-.55]],{sz:1.25,n:16,seg:6}),k.plastic(0x3a2822),0,0,-.03),m(k.rbox(.025,.15,.05,.01),dark,0,-.66,-.225,-.25)]);
  return{root,parts}},
 /** Digs, charges with the horns down, lies on his face with the seam open. z.bz says which. */
 pose(P,s,z){const b=z?.bz,L=P.legL.r,R=P.legR.r,B=P.body,H=P.head;if(P.seam)P.seam.p.z=0;if(s.dead>=0||s.rise>=0||s.climb>=0)return;if(P.jaw)P.jaw.r.x=-.1-Math.abs(Math.sin(s.t*2.2+s.seed*9))*.18;if(!b)return;
  if(b.s==='warn'){const u=smooth(b.t/.3),dig=Math.max(0,Math.sin(b.t*15));B.r.x=-.62*u;B.p.z=.12*u;H.r.x=-.35*u;H.r.z=Math.sin(b.t*38)*.05;R.x=(-.75*dig+.15)*u;L.x=.22*u;P.armL.r.x=P.armR.r.x=-.75*u;P.armL.r.z=-.45*u;P.armR.r.z=.45*u;if(P.jaw)P.jaw.r.x=.5*u}
  else if(b.s==='charge'){const w=b.d*2.1;B.r.x=-.82;B.p.y=Math.abs(Math.sin(w))*.1;H.r.x=-.25;H.r.z=0;L.x=Math.sin(w)*1.05;R.x=-Math.sin(w)*1.05;P.armL.r.x=-1.15+Math.sin(w)*.3;P.armR.r.x=-1.15-Math.sin(w)*.3;P.armL.r.z=-.5;P.armR.r.z=.5}
  else if(b.s==='floor'){const f=CHARGE.floor*(b.short?.42:1),u=Math.min(smooth(b.t/.28),smooth((f-b.t)/.55)),kick=Math.sin(b.t*11)*.22*u;B.r.x=-1.46*u;B.p.y=P.legL.p.y=P.legR.p.y=-.3*u;B.r.z=Math.sin(b.t*7)*.05*u;L.x=-1.4*u+kick;R.x=-1.4*u-kick;H.r.x=.5*u;P.armL.r.x=2.7*u;P.armR.r.x=2.5*u;P.armL.r.z=-.5*u;P.armR.r.z=.5*u;if(P.seam)P.seam.p.z=.25*u*(1+.06*Math.sin(b.t*18));if(P.jaw)P.jaw.r.x=.4*u}},
 born(z){z.bz={s:'walk',t:0,d:0,cd:1.5}},
 think(z,dt,A){const b=z.bz||(z.bz={s:'walk',t:0,d:0,cd:1.5});b.t+=dt;
  if(b.s==='walk'){b.cd-=dt;if(b.cd>0||z.attack>=0||!z.onGround)return false;const t=A.target(z);if(!t)return false;const x=t.pos.x-z.pos.x,q=t.pos.z-z.pos.z,d=Math.hypot(x,q);if(d<CHARGE.near||d>CHARGE.far||!lane(z,x/d,q/d,d)){b.cd=.2;return false}
   to(z,'warn');aim(b,x,q);bus.emit('z:charge',{v:z,state:'warn',a:t})}
  if(b.s==='warn'){const t=A.target(z);if(t&&b.t<CHARGE.warn-.3)aim(b,t.pos.x-z.pos.x,t.pos.z-z.pos.z);A.go(z,dt,0,0,0,0,false);A.face(z,b.x,b.q,dt,9);                                                        // the last .3 s he no longer turns: that is when you step aside
   if(b.t>=CHARGE.warn){to(z,'charge');b.hit=new Set();bus.emit('z:charge',{v:z,state:'go'})}return true}
  if(b.s==='charge'){const x0=z.pos.x,q0=z.pos.z;z.slow=0;A.go(z,dt,b.x,b.q,CHARGE.speed,0,false);A.face(z,b.x,b.q,dt,12);const went=(z.pos.x-x0)*b.x+(z.pos.z-q0)*b.q,w=z.hitWall;b.d+=Math.max(0,went);b.slow=b.t>.3&&went<CHARGE.speed*dt*.3?b.slow+dt:0;
   for(const a of G.actors){if(a===z||!a.alive||a.down||a.out||b.hit.has(a))continue;const x=a.pos.x-z.pos.x,q=a.pos.z-z.pos.z,r=z.radius+a.radius+.3;if(x*x+q*q>r*r||Math.abs(a.pos.y-z.pos.y)>1.4||x*b.x+q*b.q<-.2||a.dash?.t>0)continue;b.hit.add(a);
    if(a.horde){const s=x*-b.q+q*b.x>0?1:-1;a.vx=a.vel.x+=(b.x*.6-b.q*s)*7;a.vz=a.vel.z+=(b.q*.6+b.x*s)*7;a.vel.y=4;a.onGround=false;A.stun(a,.7);continue}                                                        // his own guests fly aside like skittles
    const got=A.hit(z,a,1,{force:true,knock:0,throwBy:11,up:4.5});bus.emit('z:charge',{v:z,state:'hit',a,blocked:!got});return down(z,b,got?'fall':'crash',got)}                                                       // hit you: only a short stumble. Your shield stopped him: the full fall
   if(b.slow>.08||w&&w.x*b.x+w.z*b.q<-.6)return down(z,b,'crash');if(b.d>b.len)return down(z,b,'fall');return true}
  const f=CHARGE.floor*(b.short?.42:1);A.go(z,dt,0,0,0,0,false);z.stats.taken=!b.short&&b.t>.12&&b.t<f-.4?CHARGE.open:1;if(b.t>=f){z.stats.taken=1;z.height=2.4;to(z,'walk');b.cd=CHARGE.wait*(.8+Math.random()*.5)}return true},
 ko(z){if(z.stats)z.stats.taken=1}};
const to=(z,s)=>{const b=z.bz;b.s=s;b.t=b.d=b.slow=0;z.attack=-1};
const aim=(b,x,q)=>{const d=Math.hypot(x,q)||1;b.x=x/d;b.q=q/d;b.len=d+CHARGE.past};
/** Flat on his face, and as low as he looks, so aim lower. crash = into a wall or a shield (bounces back), fall = he missed and slides on. short = he got you, he is up again soon. */
function down(z,b,why,short=false){to(z,'floor');b.short=short;z.height=1.25;const v=why==='crash'?-5:8;z.vx=z.vel.x=b.x*v;z.vz=z.vel.z=b.q*v;z.knocked=.6;bus.emit('slam',{a:z,pos:z.pos.clone()});bus.emit('z:charge',{v:z,state:why,open:!short});return true}
let o=null,p=null;
/** Free way to run? Two shoulders at knee and chest height, and the floor doesn't drop away. */
function lane(z,x,q,d){o||=z.pos.clone();p||=z.pos.clone();const r=z.radius*.85,W=G.world;for(const s of[-r,r])for(const h of[.55,1.5]){o.set(z.pos.x-q*s,z.pos.y+h,z.pos.z+x*s);p.set(o.x+x*(d-.6),o.y,o.z+q*(d-.6));if(!W.los(o,p))return false}
 for(let i=2;i<d;i+=2){const y=W.ground(z.pos.x+x*i,z.pos.y+1,z.pos.z+q*i);if(y===null||y===undefined||Math.abs(y-z.pos.y)>.7)return false}return true}
/** Picture for the viewer: the three freaks in the moments that matter. view.html?kind=obj&file=game/zombies/kinds/bouncer.js&fn=model&night=1 */
export async function model(k){const R=(await import('./runner.js')).default,S=(await import('./gassy.js')).default,g=k.group(),J=()=>({r:new k.THREE.Vector3(),p:new k.THREE.Vector3(),s:1}),q=new k.THREE.Quaternion(),e=new k.THREE.Euler();
 const me=await import('./bouncer.js'),put=(K,x,s,z,yaw=.5)=>{const b=K.build(k,0),P={root:J()};for(const n in b.parts)P[n]=J();K.pose(P,{t:1.3,seed:.3,speed:0,step:1,attack:-1,flinch:0,dead:-1,rise:-1,climb:-1,stun:0,look:0,...s},z);for(const n in b.parts){const o=b.parts[n],j=P[n];o.quaternion.multiply(q.setFromEuler(e.set(j.r.x,j.r.y,j.r.z)));o.position.add(j.p);o.scale.setScalar(j.s)}b.root.position.x=x;b.root.rotation.y=Math.PI-yaw;g.add(b.root)};
 put(R,-4.4,{speed:10,step:.8},{});put(me.default,-2.5,{},{bz:{s:'warn',t:.7,d:0}},.9);put(me.default,.1,{},{bz:{s:'charge',t:.5,d:3.6}},1.1);put(me.default,2.9,{},{bz:{s:'floor',t:1.2,d:0}},1.3);put(S,5,{speed:3,step:1.4},{swell:0});put(S,7.2,{},{swell:.95});return g}
