// The night director: when zombies come, how many, from where, and when it is quiet. Also the power-up cards between rounds.
// A round = a few quiet seconds, then groups with a breath between them. The next group comes when the last one is mostly gone, or when the breath is over.
// The director watches (like in Left 4 Dead): nobody hurt for a while → a bigger group from behind; somebody on the floor or badly bitten → smaller groups, longer breaths.
// Zombies that got lost come in again near the people. Whatever breaks elsewhere, a round always ends.
// Also emits: z:ambush{a,n} (a group comes from behind this person) · z:cards{a,hand} (three cards lie there) · z:carded{a,id} · z:lost{v} (a lost one comes in again). A zombie with z.last===true is one of the last few.
import {Z,G,bus,RULES,team,standing,reachable} from './state.js';import {KINDS,pickKind} from './kinds.js';import {spawn,relocate,api} from './brain.js';
import {rand,pick,clamp} from '../../util.js';import {seatOf} from '../seats.js';import {drawHand} from '../stats.js';import {pickCard} from '../match.js';import {kill} from '../combat.js';
/** The rhythm in numbers: seconds and metres (how many zombies and how strong stands in RULES). */
export const BEAT={NEAR:6,CLEAR:15,BEST:20,FAR:45,             // never closer than NEAR (behind a window), out of the ground CLEAR and more if there is such a place, best walk to the people, further away than FAR = left behind
 LAST:3,AGAIN:8,WAIT:20,                                        // the last LAST zombies run and hunt: out of touch for AGAIN s = comes in again close by, for WAIT s = bursts, so no round waits longer for one zombie
 QUIET:n=>n<2?5:2.6,GROUP:(n,p)=>p<3?clamp(Math.round(1+n*.5+p*.7),2,12):clamp(Math.round(1+n*.5+p*1.2),2,8+p*2),GAP:n=>Math.max(.22,.95-n*.06),BREATH:n=>n<3?12:Math.max(2.4,8-n*.4),REST:n=>n<2?9:n<3?6:Math.max(1.6,4.6-n*.4),   // before the first one, size of a group, seconds between two of them, longest breath, shortest breath (FULL: the longest one when the house is full)
 FULL:11,STUCK:12,AMBUSH:22,AMBUSH_REST:38,CARD:8,
 PACK:p=>2+Math.round(p*.6),PINATAS:(n,p)=>Math.min(Math.max(36,24+4*p),Math.round((8+n*.6)*(1+(p<3?.4:.7)*(p-1)))),BOSSES:(n,p)=>1+Math.floor(Math.max(0,n-5)/(p<2?20:p<3?15:10)),       // alone the second boss waits until round 25, two people meet it in round 20, more in round 15
 BOSS_AIR:14,SILL:4,GUARD:1.6,                                  // the boss never comes in nearer than this · an open window needs only this much: they still have to get out of the ground and over the sill, 3 s · how much a window with somebody behind it draws them: they come where you chose to stand
 TWIST:n=>n<7?null:n%10===0?'gang':n%5===2?'dark':n>=14&&n%5===4?'run':null,GANG:p=>3+Math.round(p*1.5),RUN:.7};       // special rounds on top of the kinds (state.js says what they are) · how many come with the boss · size of a 'run' round
/** How many may be on the map at once: more for three and more people and in late rounds, but not on a machine that already saves on everything else. */
export const roof=(n,p)=>RULES.MAX_ALIVE+(/low|medium/.test(G.settings?.quality||'')?0:Math.max(0,p-2)*2+clamp(n-12,0,6));
const R={wait:0,total:0,todo:0,bosses:0,allBosses:0,gang:0,gap:0,group:0,size:0,peak:0,breath:0,breathed:0,behind:false,rest:0,calm:0,hurt:0,quiet:0,fail:0,last:0,tries:0,first:null,mixed:false,sweep:0,cards:false,over:false,end:null,fast:false};
let spots=[];const heat=new Float32Array(8);                                      // heat: from which of eight sides they came lately
export const living=()=>{let n=0;for(const z of Z.horde)if(z.alive)n++;return n};
const up=[];const standers=()=>{up.length=0;for(const a of G.actors)if(a.side==='sofa'&&standing(a))up.push(a);return up};
const flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z,((a.y||0)-(b.y||0))*1.5);
const nearest=p=>{let d=1e9;for(const a of up)d=Math.min(d,Math.hypot(a.pos.x-p.x,a.pos.y-(p.y||0),a.pos.z-p.z));return d};

// ---------------------------------------------------------------- the round
export function start(){clear();Z.round=0;Z.phase='break';R.wait=RULES.FIRST_BREAK;const P=Z.plan;
 spots=[...P.windows.map(w=>({x:w.out.x,y:w.out.y||0,z:w.out.z,room:w.room,how:'window',win:w,used:-99})),...P.spawns.map(s=>({x:s.x,y:s.y||0,z:s.z,room:s.room,how:s.how||'dirt',win:null,used:-99}))]}
/** Starts round n at once (tests may jump to any). */
export function begin(n){const p=Math.max(1,team().length);Z.round=n;Z.kind=RULES.BOSS(n)?'boss':RULES.PINATA(n)?'pinata':'normal';Z.phase='fight';Z.twist=Z.kind==='pinata'?null:BEAT.TWIST(n);if(Z.twist==='gang'&&Z.kind!=='boss')Z.twist=null;
 R.total=R.todo=Z.kind==='pinata'?BEAT.PINATAS(n,p):Math.max(1,Math.round(RULES.COUNT(n,p)*(Z.kind==='boss'?.75:Z.twist==='run'?BEAT.RUN:1)));R.bosses=R.allBosses=Z.kind==='boss'&&KINDS.boss?BEAT.BOSSES(n,p):0;R.gang=0;
 Object.assign(R,{gap:BEAT.QUIET(n),group:0,size:0,peak:0,breath:0,breathed:9,behind:false,rest:Math.max(R.rest,15),calm:0,quiet:0,fail:0,last:0,tries:0,first:null,mixed:false,end:null,cards:false,fast:false});
 Z.left=R.todo+R.bosses+living();bus.emit('z:round',{n,kind:Z.kind});if(Z.twist)bus.emit('z:twist',{n,kind:Z.twist})}
function finish(){Z.phase='break';Z.left=0;Z.twist=null;const n=Z.round,cards=RULES.CARD(n);R.wait=cards?HAND.AFTER+BEAT.CARD+HAND.SHOP:RULES.BREAK;R.cards=cards;R.since=0;
 if(Z.kind==='pinata'){const p=R.end&&reachable(R.end)?R.end:G.nav?.near((standers()[0]||team()[0])?.pos);if(p)Z.parts?.drops?.drop?.('ammo',p.clone?.()||p)}
 bus.emit('z:clear',{n});bus.emit('z:break',{n:n+1,left:R.wait});if(cards)for(const a of team())a.offer={hand:null,left:BEAT.CARD,max:BEAT.CARD,t:0}}

export function step(dt){hands(dt);if(R.over)return;R.rest-=dt;R.calm+=dt;R.hurt=Math.max(0,R.hurt-dt*14);R.quiet+=dt;
 if(Z.phase==='break'){R.wait-=dt;R.since+=dt;if(R.cards&&!team().some(a=>a.offer&&seatOf(a))){R.cards=false;R.wait=Math.min(R.wait,Math.max(HAND.SHOP,RULES.BREAK-R.since))}if(R.wait<=0)begin(Z.round+1);return}
 standers();const live=living(),still=R.todo+R.bosses;Z.left=still+live;
 if(!Z.left)return finish();
 if((R.sweep-=dt)<=0){R.sweep=.5;search(.5)}
 lastFew(live,still,dt);
 if(!up.length||Z.lost)return;                                                    // everybody lies on the floor or the night is lost (downs.js): that is bad enough
 const down=team().some(a=>a.down),n=Z.round,p=team().length,pinata=Z.kind==='pinata';
 if(R.bosses>0&&R.todo<=R.total*(.5-.2*(R.allBosses-R.bosses))&&R.gap<=0)birthday();
 if(!R.todo)return;
 const cap=Math.min(roof(n,p),Math.round((pinata?6+p*2:7+n*1.6+p*2)*(down?.6:1)));
 if(R.group>0){if((R.gap-=dt)>0||live>=cap)return;                                    // a group is on its way in
  if(one()){R.group--;R.fail=0;R.gap=BEAT.GAP(n)*rand(.6,1.5)*(R.behind||pinata||R.gang?.45:Z.twist==='run'?.6:1)*(down?1.7:1)/(1+(p<3?.12:.3)*(p-1));if(R.gang)R.gang--;if(!R.group){R.peak=living();R.full=R.peak>=cap*.8&&cap>9;R.breathed=0;R.breath=(pinata?6:R.full?BEAT.FULL:BEAT.BREATH(n))+(down?3:0)+(R.hurt>60?2.5:0)}}
  else{R.gap=.3;if((R.fail+=.3)>20&&!live){console.warn('zombies: nowhere to come in, round '+n);R.todo=0}}
  return}
 R.gap-=dt;R.breathed+=dt;const few=pinata?1:Math.floor(R.full?cap*.45:R.peak*.35);
 if(R.gap>0||R.breathed<BEAT.REST(n)*(p<3?1:.55)+(down?2:0)||live>Math.max(few,p<3?0:p)&&R.breathed<R.breath)return;         // the breath
 R.behind=!pinata&&n>=3&&!down&&R.calm>BEAT.AMBUSH&&R.rest<=0&&live<cap*.6;
 let g=pinata?BEAT.PACK(p):BEAT.GROUP(n,p)*rand(.8,1.25);if(R.behind)g*=1.5;if(Z.twist==='run')g*=1.35;if(down)g*=.5;R.group=R.size=clamp(Math.round(g),1,R.todo);
 R.focus=lonely();if(R.behind){R.rest=BEAT.AMBUSH_REST;R.calm=0;bus.emit('z:ambush',{a:R.focus,n:R.group})}}

/** Whose turn is it to be hunted? The one with the fewest zombies around. */
function lonely(){let best=up[0],low=1e9;for(const a of up){let n=rand(1.5);for(const z of Z.horde)if(z.alive&&flat(z.pos,a.pos)<14)n++;if(n<low){low=n;best=a}}return best}
/** One more zombie walks in. From three people on everybody gets their own share of a group; only an ambush is meant for one. */
function one(){const kind=which();if(!kind)return false;const s=place(R.focus&&standing(R.focus)&&(R.behind||team().length<3)?R.focus:lonely(),R.behind,false,kind==='pinata');if(!s)return false;const z=bring(kind,s);if(!z)return false;R.todo--;if(R.behind||R.gang||Z.twist==='run')z.run=true;return true}
function bring(kind,s){const z=spawn(kind,s,s.how,s.win);if(!z)return null;s.used=G.time;
 if(s.win&&z.mode!=='window'&&z.mode!=='climb'&&z.mode!=='rise'){const w=s.win;z.pos.set(w.x-Math.sin(w.ry)*1.3,s.y,w.z-Math.cos(w.ry)*1.3)}      // a brain that knows no windows: put it inside, or it would stand outside for ever
 z.mark={x:z.pos.x,z:z.pos.z,t:0};return z}
/** Which kind now. From round 4 on never one kind only: the second half brings another if chance did not. */
function which(){const n=Z.round;if(Z.kind==='pinata')return KINDS.pinata?'pinata':KINDS.runner?'runner':pickKind(n)?.id;
 if(R.gang&&KINDS.runner)return'runner';if(Z.twist==='run'&&KINDS.runner)return Math.random()<.68||!KINDS.leftover?'runner':'leftover';
 let k=pickKind(n);if(k?.id==='bouncer'&&team().length<2&&Z.horde.some(z=>z.alive&&(z.kind==='boss'||z.kind==='bouncer')))for(let i=0;i<12&&k.id==='bouncer';i++)k=pickKind(n);        // alone: one big one at a time
 if(k&&n>=4&&!R.mixed&&R.todo<R.total*.6)for(let i=0;i<12&&k.id===R.first;i++)k=pickKind(n);
 if(k&&n>=4&&!R.mixed&&k.id===R.first&&R.todo<R.total*.6)k=Object.values(KINDS).find(q=>!q.solo&&q.id!==R.first&&n>=(q.first||1))||k;
 if(k)R.first??=k.id;if(k&&k.id!==R.first)R.mixed=true;return k?.id}
/** The boss comes on his stage if the people can get there, else where he fits. */
function birthday(){const P=Z.plan.boss,ok=P&&reachable(P)&&(!Z.plan.rooms?.length||P)&&nearest(P)>=BEAT.BOSS_AIR,s=ok?{...P,how:'gate',win:null}:place(lonely(),false,true);if(!s){R.gap=.4;return}const z=bring('boss',s);if(!z){R.bosses=0;return}R.bosses--;R.gap=5;R.group=0;R.breathed=0;R.breath=5;R.peak=living();
 if(Z.twist==='gang'&&R.todo>0){R.gang=R.group=R.size=Math.min(R.todo,BEAT.GANG(team().length));R.gap=2.2;R.behind=false;R.focus=lonely()}}                 // while he still roars, his friends come running

// ---------------------------------------------------------------- where they come in
const inView=(a,x,y,z)=>{const dx=x-a.pos.x,dz=z-a.pos.z,d=Math.hypot(dx,dz);if(d>42||d<.01)return d<1;if((-Math.sin(a.yaw)*dx-Math.cos(a.yaw)*dz)/d<.3)return false;return!G.world?.los||G.world.los(eye.set(a.pos.x,a.pos.y+a.eye,a.pos.z),aim.set(x,y+1.1,z))};
const seen=(x,y,z)=>{for(const a of up)if(inView(a,x,y,z))return true;return false};
let eye,aim;
/** The best place for person f: a walk of about BEST m, 15 m from everybody (a window: 6), out of sight, another side than last time. floor = no windows (the boss), leap = lands inside the window at once (piñatas), so the 6 m count from there. */
function place(f,behind,floor,leap,best=BEAT.BEST){                                                                          // a shorter best = for the last few: they also avoid windows with boards
 if(!f)return null;const P=f.pos,L=[];if(!eye){eye=P.clone();aim=P.clone()}for(let i=0;i<8;i++)heat[i]*=.8;
 for(const s of spots){if(s.room&&Z.open.size&&!Z.open.has(s.room)||floor&&s.win)continue;const near=nearest(s);if(near<(floor?BEAT.BOSS_AIR:s.win?s.win.n>0?0:BEAT.SILL:9)||leap&&s.win&&nearest(inside(s))<BEAT.NEAR)continue;const d=flat(P,s),dx=s.x-P.x,dz=s.z-P.z,q=Math.hypot(dx,dz)||1;if(d>BEAT.FAR-3)continue;
  probe.pos=s;const w=s.win?d:api.dist(probe,f),walk=w<900?w:d+15,back=(-Math.sin(f.yaw)*dx-Math.cos(f.yaw)*dz)/q<-.15;s.side=((Math.atan2(dx,dz)/Math.PI+1)*4|0)%8;
  s.w=-Math.abs(walk-(s.win?15:best))*.12-(s.win?0:Math.max(0,BEAT.CLEAR-near)*.7)-3.5*Math.exp(-(G.time-s.used)/5)-heat[s.side]*.9-(s.win&&best<BEAT.BEST?(s.win.n||0)*1.5:0)+rand(1.4)+(behind&&back?4:0)+(s.win&&near<BEAT.NEAR+2.5&&best===BEAT.BEST?BEAT.GUARD:0);L.push(s)}
 L.sort((a,b)=>b.w-a.w);
 for(const s of L)if(s.win||!seen(s.x,s.y,s.z)&&!(s.how==='hatch'&&seen(s.x,s.y+1.6,s.z))){                                      // who drops from the ceiling is seen higher up
  heat[s.side]++;return s}
 // nothing prepared fits: a hole in the floor somewhere out of sight, further off if everything is in plain view. A boarded window needs no distance: its planks are the warning
 let far=null,fd=0;for(let i=0;i<30&&G.nav;i++){const p=G.nav.random(P,i<20?BEAT.CLEAR:10,34);if(!reachable(p)||Z.plan.rooms?.length&&!roomOpen(p))continue;const d=nearest(p);if(d<(i<20?BEAT.CLEAR-2:BEAT.NEAR+2))continue;const s={x:p.x,y:p.y,z:p.z,how:'dirt',win:null,used:0};if(!seen(p.x,p.y,p.z))return s;if(d>fd){fd=d;far=s}}
 return fd>=10?far:L.find(s=>nearest(s)>=10)||far}
const probe={pos:null};
const spot={x:0,y:0,z:0},inside=s=>{spot.x=s.win.x-Math.sin(s.win.ry)*2.6;spot.y=s.y;spot.z=s.win.z-Math.cos(s.win.ry)*2.6;return spot};
const roomOpen=p=>Z.plan.rooms.some(r=>Z.open.has(r.id)&&p.x>r.x0+.5&&p.x<r.x1-.5&&p.z>r.z0+.5&&p.z<r.z1-.5);

// ---------------------------------------------------------------- lost ones and the last few
/** Twice a second: who has not moved for 12 s although nobody is in reach, who is left behind 45 m away, who hangs at a window for ever? They come in again near the people. */
function search(dt){for(let i=Z.horde.length-1;i>=0;i--){const z=Z.horde[i];if(!z.alive)continue;const m=z.mark||={x:z.pos.x,z:z.pos.z,t:0,far:0},d=nearest(z.pos),fell=z.pos.y<(G.level?.killY??-12)+1;
  if(Math.hypot(z.pos.x-m.x,z.pos.z-m.z)>2.5||z.attack>=0||z.stun>0||z.mode==='climb'){m.x=z.pos.x;m.z=z.pos.z;m.t=0}else m.t+=dt;if(d<7)m.walk=0;else if(up.length&&(m.walk=(m.walk||0)+dt)>10&&!z.def?.solo)z.run=true;                    // ten seconds on the road and still nobody near: it loses its patience and runs
  m.far=d>BEAT.FAR?(m.far||0)+dt:0;
  const window=z.mode==='window';if(!up.length)m.t=m.far=0;
  if(fell||m.far>4||(window?m.t>40:m.t>BEAT.STUCK&&d>(z.def?.reach||1.5)+1.2)&&(m.t>20||!seen(z.pos.x,z.pos.y,z.pos.z)))recall(z)}}
function recall(z){const s=place(z.last&&standing(z.target||{})?z.target:lonely(),false,z.kind==='boss',z.kind==='pinata',z.last?14:BEAT.BEST);if(!s){if(z.mark)z.mark.t=BEAT.STUCK-2;return false}
 G.fx?.particles?.burst?.({pos:{x:z.pos.x,y:z.pos.y+.8,z:z.pos.z},n:8,colors:[0xbfe3a8,0xe8e2d0],kind:'puff',size:.3,size2:.9,speed:1.6,spread:1,life:.6,drag:2});
 if(!relocate(z,s,s.how,s.win))return false;s.used=G.time;z.mark={x:z.pos.x,z:z.pos.z,t:0,far:0};bus.emit('z:lost',{v:z});return true}
/** Somebody running past does not start the clock again, it only runs back.
 *  Nothing more will come: the last few run from the first moment and take the straight way. Who is out of touch (7 m away, not hit, not hitting) comes in again round the corner after AGAIN s and bursts after WAIT s: no round ever waits longer for one zombie. If nothing at all happens for long, all come in again, and at the very end they simply burst. */
function lastFew(live,still,dt){if(still||live>Math.max(BEAT.LAST,2+Math.round(team().length*.5))){R.last=0;return}R.last+=dt;
 if(up.length)for(const z of Z.horde.slice()){if(!z.alive)continue;if(!z.last){z.last=true;z.apart=0;z.again=false}if(z.def?.solo)continue;z.run=true;z.flank=false;
  if(z.attack>=0||G.time-(z.hurtT??-9)<2||nearest(z.pos)<7){z.apart=Math.max(0,z.apart-2*dt);if(!z.apart)z.again=false;continue}z.apart+=dt;
  if(z.apart>BEAT.WAIT)kill(z,{a:null});else if(z.apart>BEAT.AGAIN&&!z.again&&z.mode!=='rise'&&z.mode!=='climb')z.again=recall(z)}
 if(R.quiet>25&&up.length){R.quiet=0;R.tries++;for(const z of Z.horde.slice())if(z.alive&&z.mode!=='rise')R.tries>3?kill(z,{a:null}):nearest(z.pos)>5&&recall(z)}}
export function ko(e){if(!e.v?.horde)return;R.quiet=0;(R.end||=e.v.pos.clone()).copy(e.v.pos)}
bus.on('hit',e=>{if(!Z.on||!e.v)return;if(e.v.horde)R.quiet=0;else if(e.v.side==='sofa'){R.quiet=R.calm=0;R.hurt=Math.min(120,R.hurt+(e.dmg||0))}});
bus.on('z:life',()=>{R.group=0;R.breathed=0;R.breath=R.gap=6;R.hurt=0});bus.on('z:over',()=>{R.over=true;for(const a of team())drop(a)});
export function clear(){Z.twist=null;for(const a of G.actors)drop(a);Object.assign(R,{wait:0,todo:0,bosses:0,group:0,rest:15,calm:0,hurt:0,quiet:0,over:false,cards:false,since:0,focus:null,sweep:0});heat.fill(0);spots=[]}

// ---------------------------------------------------------------- cards between rounds: the same big hand as in Rounds (ui/draft.js) fills your own view in the first calm moment of the break. Nothing can hurt you while it lies there, the others walk on. After 8 s the clock takes the card in your hand
const NOT=new Set(['GiantSlayer','LuckyDraw','Martyr','Parry']);                    // these need rivals who shoot, lead or knock you out
function draw(a){const L=[];for(let i=0;i<8&&L.length<3;i++)for(const c of drawHand(a,3)||[])if(L.length<3&&!c.weapon&&!NOT.has(c.id)&&!L.includes(c.id))L.push(c.id);return L}
/** Deals to everybody now (tests). */
export function deal(){for(const a of team())a.offer={hand:null,left:BEAT.CARD,max:BEAT.CARD,t:0}}
export function take(a,i){const o=a?.offer,id=o?.hand?.[i];if(!id||!a.alive)return false;a.offer=null;o.ui?.pick(i);pickCard(a,id);bus.emit('z:carded',{a,id});const s=seatOf(a);if(s){a.protect=Math.max(a.protect||0,1);try{G.input?.rumble?.(.4,.1,80,s)}catch{}}return true}
function drop(a){if(a.offer){a.offer.ui?.away();a.offer=null}}
/** The cards never open in a fight: whoever lay on the floor for the whole break gets a card by chance. They wait until this person has finished: the last shot, a jump, a friend on the floor, a price in front of them. After 6 s they come anyway, but never on somebody who lies down or has a zombie near. */
function calm(a,o,dt){o.wait=(o.wait||0)+dt;const I=a.intent||{};if(I.fire||a.weapon?.fireT>0)o.shot=0;else o.shot=(o.shot||0)+dt;
 if(a.down||a.out||o.wait<HAND.AFTER)return false;for(const z of Z.horde)if(z.alive&&flat(z.pos,a.pos)<14)return false;
 return a.onGround&&(o.wait>6||o.shot>.6&&!I.use&&!I.useHeld&&!seatOf(a)?.busy)}
const HAND={AFTER:2.6,SHOP:6};                                                      // seconds after the last zombie (zhud.js says 'Round n done' for that long, the hand comes when the words go), seconds that are left to shop after the last card
function hands(dt){for(const a of G.actors){const o=a.offer;if(!o||!a.alive)continue;const s=seatOf(a),person=s&&!s.auto;
  if(!o.hand){const late=person&&Z.phase!=='break';if(person&&!late&&!calm(a,o,dt)){if(Z.phase==='break'&&!a.down&&!a.out)R.wait=Math.max(R.wait,HAND.SHOP);continue}o.hand=draw(a);if(!o.hand.length){a.offer=null;continue}o.at=late?0:person?1e9:rand(1.2,4);if(person&&!late&&s.el)lay(s,o);bus.emit('z:cards',{a,hand:o.hand})}
  if(person){a.protect=Math.max(a.protect||0,.3);if(Z.phase==='break')R.wait=Math.max(R.wait,HAND.SHOP)}else if(o.ui){o.ui.away();o.ui=null;o.at=o.t+1}                 // a bot took over these hands
  o.t+=dt;o.left=o.max-o.t;if(o.t>=o.at||o.left<=0)take(a,Math.random()*o.hand.length|0)}}
/** Puts the hand on one person's part of the screen. */
async function lay(s,o){const a=s.actor;let D;try{D=await import('../../ui/draft.js')}catch(e){console.error('zombie cards',e);return}if(a.offer!==o)return;
 const d=D.show(o.hand,o.left,s,{title:'Your reward',color:'#ffc95a',left:()=>o.left,pick:id=>take(a,o.hand.indexOf(id))}),mine=()=>d.o?.left&&d.open&&d.cards[0]?.id===o.hand[0];
 o.ui={pick(i){if(mine()&&!d.picked)d.take(d.cards[i],true)},away(){if(mine())d.hide()}}}
