// The leftover: what remains when a guest was pulled in half. Only the upper part, quick and low on its two arms, dragging its stuffing, party streamers and one leg on a thread behind it. Cut from the same cloth as guest.js.
import {THREE} from '../../../kit.js';import {G} from '../../state.js';import {LOOKS,upper,leg,add,ell,rope,ico,oct,FLUFF,INK} from './guest.js';
const {sin,cos,abs,max,min,PI}=Math,LEAN=-.95;
// the same party, other people: [guest, what is different, streamer colours, does a leg still hang on]
const WHO=[[3,{skin:0xa9c47e},[0xffc93a,0xe2483c,0x3aa0c8],1],[0,{skin:0xb7a3d0,bare:1},[0x3aa0c8,0xf07ab0,0xffc93a],0],[2,{skin:0xc9dcb8},[0xe2483c,0x35a3ad,0xffc93a],1],[4,{skin:0x9fc2a8},[0xf07ab0,0xffc93a,0x7fbf5a],0]];
/** What it drags: lumps of stuffing, crepe streamers, two paper rings, perhaps a leg on a thread. Hangs on the torn edge and points backwards. */
function tail(l,col,hasLeg,seed){const G=new THREE.Group(),R=.17*(l.w||1);
 for(const[x,y,z,s]of[[0,.0,.03,.105],[-.07,-.03,.05,.07],[.075,-.02,.045,.075],[.01,-.055,.14,.075],[-.045,-.075,.21,.055],[.03,-.09,.28,.045],[-.01,-.1,.35,.034]])add(G,s>.08?ico():oct(),FLUFF,x,y,z,x*20,z*30+seed,0,[s*1.1,s*.85,s],{rough:.95,tint:(X,Y)=>.84+.16*Y});
 // crepe paper: flat bands that curl over the floor
 col.forEach((c,i)=>{const x=(i-1)*.1,q=seed+i*2,len=[.62,.8,.55][i],P=[];for(let j=0;j<=6;j++){const t=j/6;P.push([x*(1+t*.8)+.045*sin(t*9+q)*t,.03-.14*min(1,t*2.6)+.035*abs(sin(t*8+q))*min(1,t*3),.02+t*len])}add(G,rope(P,t=>.024*(1-.35*t),12,4,.22),c,0,0,0,0,0,0,1,{rough:.6})});
 for(const[i,x,z]of[[0,.115,.3],[1,.135,.365]])add(G,new THREE.TorusGeometry(.036,.0105,4,9),col[i],x,-.105,z,i?PI/2:.5,i*.6,.2,1,{rough:.6});
 if(hasLeg){add(G,rope([[-.08,-.02,.02],[-.13,-.1,.14],[-.17,-.105,.27]],.0075,6,3),INK);const g=leg(-1,.46,{skin:l.skin,c:l.pants,len:.3,wide:.03,shoe:l.shoe,big:l.big,lace:l.lace,sock:l.sock});g.rotation.set(-PI/2+.06,.0,.35);g.position.set(-.17,-.085,.27);G.add(g);fluffAt(G,-.17,-.075,.265)}
 return G}
const fluffAt=(G,x,y,z)=>{add(G,oct(),FLUFF,x,y,z,0,0,0,.055,{rough:.95});add(G,oct(),FLUFF,x+.03,y+.02,z-.02,1,0,0,.036,{rough:.95})};
/** How far each one has crawled: a running sum, so nothing jumps when it speeds up, and a clock of its own for the slow sways of the head (horde.js hands over one that starts again with every stroke). */
const GONE=new WeakMap();
function crawl(s){const f=3.2+(s.speed||0)*1.7,z=s.z;if(!z)return{p:s.t*f,t:s.t};let m=GONE.get(z);const now=G.time||0;if(!m)GONE.set(z,m={p:0,t:0,at:now});const dt=max(0,min(.1,now-m.at))*(1-.55*min(1,(z.status?.frost||0)*1.5));m.at=now;m.t+=dt;m.p=(m.p+dt*f)%(PI*200);return m}
const K0={id:'leftover',name:'Leftover',hp:.55,damage:.8,tickets:1,speed:[2.6,6],height:.75,radius:.36,reach:1.35,swing:.8,crawl:false,first:2,weight:n=>min(.24,.08+.02*n),looks:WHO.length,skins:WHO.map(w=>w[1].skin||LOOKS[w[0]].skin),
 build(k,look=0){const i=((look|0)%WHO.length+WHO.length)%WHO.length,[w,own,col,hasLeg]=WHO[i],l={...LOOKS[w],...own,cuffs:0},u=upper(l,{look:w,cut:true,arm:.46}),root=new THREE.Group(),body=new THREE.Group(),torso=new THREE.Group();
  // the torso lies forward; the joints stand free so that head and arms keep their own, upright axes
  body.position.set(0,.165,.2);root.add(body);torso.rotation.x=LEAN;for(const c of u.B.children.slice())if(![u.H,u.armL,u.armR].includes(c))torso.add(c);body.add(torso);
  for(const j of[u.H,u.armL,u.armR]){const{y,z}=j.position;j.position.y=y*cos(LEAN)-z*sin(LEAN);j.position.z=y*sin(LEAN)+z*cos(LEAN);j.userData.on='body';body.add(j)}ell(torso,l.skin,0,.43,-.075,.122,.09,.125);u.H.rotation.x=.14;u.H.position.y-=.012;
  const t=tail(l,col,hasLeg,i*1.7);t.position.set(0,-.03,.05);t.userData.on='body';body.add(t);
  return{root,parts:{body,head:u.H,jaw:u.J,hat:u.hat,armL:u.armL,armR:u.armR,tail:t}}},
 // hand over hand: one arm reaches out and slaps down while the other hauls; the body rolls with it and the tail follows late
 pose(P,s){if(s.dead>=0)return;const w=s.seed*9||0,go=min(1,(s.speed||0)/1.2),C=crawl(s),T=C.t,t=C.p+w,a=s.attack>=0?s.attack:-1,fl=s.flinch||0;if(P.jaw){P.jaw.r.x+=-.14-.16*abs(sin(T*3+w))-(a>=0?.5*sin(min(1,a/.45)*PI):0);P.jaw.r.z+=.07*sin(T*2+w)}if(P.hat)P.hat.r.set(.07*sin(t*2-.8)-.2*fl,0,.09*sin(t-.7));
  if(s.rise>=0||s.climb>=0||s.mode==='leap')return;const c=sin(t),d=cos(t),arm=(p,c,d,q)=>{if(p)p.r.set(.86+.62*c*(.25+.75*go)+.28*max(0,d)*go,0,q*(.22+.34*max(0,d)*go))};arm(P.armL,c,d,-1);arm(P.armR,-c,-d,1);
  if(P.body){P.body.r.set(.04+.05*sin(t*2)*go+.3*fl,.2*c*go,-.11*c*go);P.body.p.y=.035*abs(d)*go}if(P.head)P.head.r.set(.05+.07*sin(t*2-.6)*go-.35*fl,-.16*c*go+.18*sin(T*.8+w),.13*sin(T*1.1+w)+.1*c*go);if(P.tail)P.tail.r.set(0,-.34*sin(t-.9)*go,0);
  // the bite: rears up on its belly, both hands high, then slams down
  if(a>=0){const up=a<.45?sin(a/.45*PI/2):max(0,1-(a-.45)/.18),k=min(1,a*9)*min(1,(1-a)*6);for(const[p,q]of[[P.armL,-1],[P.armR,1]])if(p)p.r.set(.86+k*(up*1.5-.05),0,q*(.22+.2*up));if(P.body){P.body.r.x+=k*(up*.5-.1);P.body.p.z=-k*(1-up)*.12}if(P.head)P.head.r.x+=k*(up*.2-.12)}if(P.tail&&P.body)P.tail.r.x=-P.body.r.x;}};
export default K0;
/** For view.html?kind=obj&fn=model: all of them in different moments of crawling and biting. */
export function model(k,arg){const g=new THREE.Group(),K=arg===undefined?WHO.map((_,i)=>i):[+arg];K.forEach((i,n)=>{const b=K0.build(k,i),P={},s={t:[.15,.55,.9,.3][n],seed:.2*i,speed:n===3?0:3,step:n,attack:n===3?.4:-1,flinch:0,dead:-1,rise:-1,climb:-1};for(const q in b.parts)P[q]={r:new THREE.Euler(),p:new THREE.Vector3()};K0.pose(P,s);for(const q in P){const o=b.parts[q];o.rotation.set(o.rotation.x+P[q].r.x,o.rotation.y+P[q].r.y,o.rotation.z+P[q].r.z);o.position.add(P[q].p)}b.root.position.x=(n-(K.length-1)/2)*.95;b.root.rotation.y=(n-1.5)*.16;g.add(b.root)});return g}
