// "Gas bag": a guest who drank all the fizz. The belly is one tight green balloon; he bobs along on tiptoe. Close to you he swells for .9 s and bursts: a cloud that hurts and slows people and guests alike.
// Shot from afar he takes his neighbours along, and lights the next gas bag: one good shot can clear a corridor. Shot next to you he still bursts on you.
import {Z,G,bus,RULES,team,standing} from '../state.js';import {damage,kill,freeze} from '../../combat.js';import {clamp} from '../../../util.js';
import {lite,soft,bands,joints,eye,stitches,at} from './runner.js';
/** Seconds of swelling, radius of the cloud, damage to people, share of a plain guest's health taken from zombies, how much and how long people are slowed, from how close he starts. */
export const GAS={time:.9,r:3,hurt:26,zombies:1.35,slow:.42,slowT:2.2,near:2.3};
const SKIN=0xa8cf7c,BELLY=0x8fdc3c,VEST=0xe9b23f,PLUM=0x5b3a6e,CREAM=0xfff1d6,RED=0xe5533f;
export default {id:'gassy',name:'Gas bag',hp:1.2,damage:.8,tickets:1.2,speed:[2.4,5.6],height:1.6,radius:.46,reach:1.5,swing:1,first:5,crawl:false,fall:'burst',weight:n=>n<5?0:Math.min(.34,.14+.02*(n-5)),looks:1,
 build(kit){const k=lite(kit),{root,parts,J}=joints(k),m=k.mesh,skin=k.matte(SKIN),vest=k.matte(VEST),plum=k.matte(PLUM),T=k.THREE,balloon=k.mat(BELLY,{rough:.22,glow:.42});
  // hips and a small chest: everything else is belly
  J('body',0,.5,0,[m(soft(k,[[.001,-.1],[.15,-.08],[.2,.04],[.17,.35],[.15,.6],[.1,.74],[.001,.78]],{n:16,seg:10,sz:.8}),vest,0,0,.12),m(k.torus(.075,.03,14),k.matte(CREAM),0,.76,.08,Math.PI/2+.15),
   m(k.ball(.055),k.plastic(RED),-.052,.735,-.04,0,0,.2,[1.2,.9,.6]),m(k.ball(.055),k.plastic(RED),.052,.735,-.04,0,0,-.2,[1.2,.9,.6]),m(k.ball(.028),k.plastic(0x9c2f2a),0,.735,-.065)]);
  // the balloon: tight, shiny, lit from inside, with a knot where the navel should be
  const cap=(R,a,b)=>new T.SphereGeometry(R,20,6,0,6.2832,a,b);
  J('belly',0,.32,-.03,[m(new T.SphereGeometry(.46,22,15),balloon,0,0,0,0,0,0,[1.06,.98,1]),m(cap(.472,0,.62),vest,0,0,0,.28,0,0,[1.06,.98,1]),m(k.torus(.279,.02,24),k.matte(0xb9812a),0,.36,.107,Math.PI/2+.28,0,0,[1.06,1,1]),
   ...[-1,1].map(s=>m(k.torus(.436,.024,34),k.matte(RED),s*.17,0,0,0,Math.PI/2,0,[1,.97,1])),...[-1,1].map(s=>m(k.cyl(.042,.042,.03,12),k.plastic(CREAM),s*.17,-.155,-.418,Math.PI/2-.33)),
   m(soft(k,[[.001,-.03],[.03,-.02],[.024,.02],[.034,.05],[.062,.085],[.045,.09],[.001,.07]],{n:12,seg:9}),k.plastic(0x79c933),0,-.02,-.46,-Math.PI/2),
   // toy shine, stretch marks, burst buttons
   m(k.ball(.09),k.mat(0xf2ffd8,{rough:.3,glow:.5}),-.285,.2,-.305,.5,.75,.5,[.55,1.15,.2]),m(k.ball(.035),k.mat(0xf2ffd8,{rough:.3,glow:.5}),-.35,.06,-.3,.2,.85,.2,[.8,1,.25]),
   ...[[.3,-.12,-.33,-.75],[.36,.02,-.27,-.95],[-.3,-.2,-.29,.8]].map(([x,y,z,r])=>m(k.cap(.016,.11),k.matte(0x5fa82a),x,y,z,0,r,.9)),...[[.33,.17,.27,.05],[-.36,-.1,.27,.065],[.1,-.05,.46,.075],[-.15,.2,.4,.05],[.4,-.2,.12,.05]].map(([x,y,z,r])=>m(k.ball(r),k.matte(0x6bb834),x,y,z,0,Math.atan2(x,z),0,[1,1,.3])),
   at(stitches(k,.16,4,.045),-.02,.24,-.4,-.55,0,.1)],'body');
  // tiny head on top, cheeks full of gas, lips pressed together
  J('head',0,.75,.04,[m(soft(k,[[.001,-.03],[.07,-.01],[.115,.06],[.12,.14],[.1,.22],[.06,.275],[.001,.29]],{n:18,seg:12}),skin),m(k.ball(.075),k.matte(0xc3dd86),-.085,.075,-.07),m(k.ball(.075),k.matte(0xc3dd86),.085,.075,-.07),
   m(k.torus(.03,.018,12),k.matte(0xc9607a),0,.068,-.128),m(k.ball(.022),k.matte(0x3a1830),0,.068,-.128),eye(k,-.052,.172,-.095,.041,.3),eye(k,.054,.166,-.095,.03,-.3),m(k.ball(.022),k.matte(0x86ad5c),0,.125,-.128),
   m(k.cap(.013,.05),plum,-.06,.242,-.095,0,.3,1.25),m(k.cap(.013,.045),plum,.062,.232,-.095,0,-.3,-1.2),m(k.ball(.034),skin,-.122,.13,.01,0,0,0,[.6,1.1,1]),m(k.ball(.034),skin,.122,.13,.01,0,0,0,[.6,1.1,1]),
   at(bands(k,[[.098,0],[.075,.09],[.045,.18],[.012,.265]],[[PLUM,0,.07],[CREAM,.07,.115],[PLUM,.115,.18],[CREAM,.18,.22],[PLUM,.22,.265]],{n:16}),.02,.235,.01,-.08,0,-.2),at(k.group(m(k.torus(.1,.016,16),k.matte(CREAM),0,0,0,Math.PI/2),m(k.ball(.045),k.matte(RED),0,.275,0)),.02,.235,.01,-.08,0,-.2)],'body');
  // short arms that can't reach around, legs on tiptoe
  for(const[s,n]of[[-1,'armL'],[1,'armR']])J(n,s*.27,.62,.04,[m(k.ball(.085),vest),m(k.cap(.07,.1),vest,0,-.07,0),m(k.torus(.068,.017,12),k.matte(CREAM),0,-.155,0,Math.PI/2),m(k.cap(.046,.24),skin,0,-.28,0),m(k.ball(.066),skin,0,-.44,0,0,0,0,[.8,1,1]),...[-.042,0,.042].map(z=>m(k.cap(.021,.05),skin,0,-.51,z,z*-6)),m(k.cap(.02,.04),skin,-s*.02,-.45,-.065,-.9)],'body');
  for(const[s,n]of[[-1,'legL'],[1,'legR']])J(n,s*.13,.5,.05,[m(soft(k,[[.085,-.3],[.1,-.2],[.125,-.05],[.09,.04],[.001,.05]],{n:14,seg:8}),plum),m(k.torus(.085,.018,12),k.matte(CREAM),0,-.3,0,Math.PI/2),m(k.cap(.042,.1),skin,0,-.35,0),m(k.cap(.062,.12),k.plastic(RED),0,-.445,-.035,Math.PI/2-.22,0,0,[1,1,.8]),m(k.rbox(.115,.026,.23,.012),k.plastic(CREAM),0,-.485,-.03)]);
  return{root,parts}},
 /** Every step lifts him off the floor; swelling lifts him higher, shakes him and throws the arms out. */
 pose(P,s,z){const u=clamp(z?.swell??0,0,1),big=1+u*u*.62+(u?Math.sin(s.t*46)*.035*u:Math.sin(s.t*3+s.seed*9)*.018);if(s.dead>=0){if(P.belly)size(P.belly,.3);return}if(P.belly)size(P.belly,big);if(s.rise>=0||s.climb>=0)return;
  const w=s.step||0,up=Math.abs(Math.sin(w))*.13*Math.min(1,(s.speed||0)/2)+u*.22;P.body.p.y+=up;P.legL.p.y+=up;P.legR.p.y+=up;P.body.r.z+=Math.sin(w)*.1*(1-u);P.belly.p.z-=u*.12;
  P.armL.r.x=.5+Math.sin(w)*.25-u*.4;P.armR.r.x=.5-Math.sin(w)*.25-u*.4;P.armL.r.z=-.85-u*.9-Math.sin(w)*.12;P.armR.r.z=.85+u*.9-Math.sin(w)*.12;if(u>0){const j=Math.sin(s.t*60)*.07*u;P.head.r.z+=j;P.head.r.x-=.35*u;P.head.p.y+=u*.2;P.legL.r.x=.35*u+j;P.legR.r.x=.35*u-j}},
 born(z){z.swell=0;z.burst=false;z.lit=null},
 think(z,dt,A){if(z.swell>0){const was=z.swell;z.swell+=dt/GAS.time*(1-(z.status?.frost||0)*.6);z.attack=-1;A.go(z,dt,0,0,0,0,false);if(was<1&&z.swell>=1)kill(z,{a:z.lit,kind:'gas'});return true}
  for(const a of team())if(standing(a)&&a.pos.distanceToSquared(z.pos)<(GAS.near+a.radius)**2&&(z.onGround||z.vel.y<1)&&G.world.los(mid(z),mid(a))){light(z,.001);return true}return false},
 ko(z,e){burst(z,e?.a||z.lit)}};
/** Joint size: horde.js reads .s; the viewer has none and stays as it is. */
const size=(p,v)=>{p.s=v};
const mid=a=>a.pos.clone().setY(a.pos.y+a.height*.5);
/** Start (or shorten) the fuse. by = who will get the tickets. */
export function light(z,at=.001,by=null){if(!z.alive||z.burst)return;if(!(z.swell>0))bus.emit('z:swell',{v:z,by});z.swell=Math.max(z.swell||0,at);z.lit=by||z.lit}
/** The cloud. Knocked-out guests count for the shooter; people near it are hurt whoever fired. */
export function burst(z,by=null){if(z.burst)return;z.burst=true;const c=mid(z),n=Math.max(1,Z.round),W=G.world;bus.emit('explode',{pos:c.clone(),r:GAS.r,a:by||z,def:null,color:BELLY,gas:true,v:z});
 for(const v of G.actors.slice()){if(v===z||!v.alive||v.out)continue;const m=mid(v),d=m.distanceTo(c),gap=Math.max(0,d-v.radius);if(gap>GAS.r||!W.los(c,m)&&!W.los(c,m.clone().setY(v.pos.y+v.height*.92)))continue;const k=1-gap/GAS.r,dir=m.sub(c).setY(m.y+.25);if(dir.lengthSq()<.01)dir.set(0,1,0);dir.normalize();
  if(v.horde){if(v.kind==='gassy'){light(v,.72,by);continue}damage(v,RULES.HP(n)*GAS.zombies*(.45+.55*k)*(v.def?.solo?.4:1),{a:by,dir,kind:'explode',knock:0,throwBy:6+4*k,up:3+2*k});continue}
  if(v.down)continue;const got=damage(v,GAS.hurt*(.55+.45*k),{a:z,dir,kind:'explode',knock:0,throwBy:3.5*k+1.5,up:1.5});if(got&&v.alive)freeze(v,GAS.slow,GAS.slowT)}}
// brain.js may or may not call ko() of a kind: listen as well, burst() runs only once
bus.on('ko',e=>{if(e.v?.horde&&e.v.kind==='gassy'&&Z.on)burst(e.v,e.a||e.v.lit)});
