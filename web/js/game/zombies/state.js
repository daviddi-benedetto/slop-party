// Zombies: what every part of the mode shares. Rules of the mode, names of the events and the shape of a map's plan stand here and nowhere else.
// Everybody at the sofa and their bots hold out together in the abandoned party palace (or on any other map at night). Knock zombies out, earn tickets, spend them.
import {Vector3} from 'three';import {bus} from '../../util.js';import {G} from '../state.js';import {seatOf} from '../seats.js';
export {G,bus,seatOf};
/** The running game. Parts read it, the part named behind a field writes it. */
export const Z=G.Z={on:false,ctx:null,plan:null,       // index.js: running?, what match.js lent us (contextOf in match.js), the map's plan (below)
 round:0,kind:'normal',phase:'break',left:0,            // rounds.js: round number, 'normal'|'pinata'|'boss', 'break'|'fight', zombies still to come + alive
 horde:[],                                              // brain.js: the living and dying zombies (also in G.actors). z.horde=true, z.side='horde', z.kind='guest'…
 open:new Set(),power:false,                            // boards.js: ids of the rooms you can get into · power.js: is the electricity on
 uses:[],                                               // things you can use (below); add and remove your own
 twist:null,                                            // rounds.js: what is special about this round: null | 'dark' (lights out, head shots pay double) | 'run' (only fast ones, all at once) | 'gang' (the boss brings friends)
 lives:2,                                               // downs.js: shared second chances
 drops:{},                                              // drops.js: seconds left of what is running: insta, double, sale
 stats:{},                                              // index.js: actor id -> {kos,heads,downs,revives,tickets (earned),doors,boards}
};
export const TEAM='sofa',HORDE='horde';
// ---- the rules in numbers (zbalance tunes them; use these names, never your own copies)
export const RULES={START_TICKETS:500,HIT:10,KO:60,get HEAD(){return Z.twist==='dark'?200:100},MELEE:130,BOARD:10,BOARD_MAX:60,REVIVE:100,HITS:7,       // tickets for a hit, a knockout, one with a head shot, one with the knife or a blade, a board put back (at most per round), a friend helped up
 FIRST_BREAK:6,BREAK:9,MAX_ALIVE:24,                    // seconds before round 1 and between rounds; zombies on the map at once (rounds.js roof() adds a few for a big sofa and late rounds)
 COUNT:(n,p)=>Math.min(90+30*p+3*Math.max(0,n-15),Math.round(n<5?[8,8,11,14,18][Math.max(0,n)]*(1+.55*(p-1)):(10+n*2.1+n*n*.1)*(1+.5*(p-1)))),        // zombies in round n for p people and bots together: every round is bigger than the one before, up to 30 and beyond; the lid (it grows too) keeps late rounds under five minutes
 HP:n=>Math.round(n<10?90+50*(n-1):490*1.1**(n-9)),   // health of a plain guest in round n (kinds multiply it)
 SPEED:n=>Math.min(1,.1*n+.05*Math.max(0,n-2)),                    // 0 = everybody shuffles, 1 = everybody runs
 DAMAGE:40,                                             // one swipe of a guest (people have 100 health, it comes back)
 LIVES:2,DOWN_TIME:30,REVIVE_TIME:3,                    // shared lives (+1 every 5th round), seconds until you bleed glitter out, seconds to help somebody up
 BOX:950,SLOP:5000,SLOP2:2500,AMMO:.35,GUNS:2,DRINKS:4,  // prize box, Slopinator first and next times, wall ammo as a share of the gun's price, guns you carry, drinks you can hold
 // how strong each gun is against zombies (times its normal damage; zbalance measured them: the price on the wall must be worth it, the first pistol fades from round 4). Everything not named: 1. armory.js puts it into a.mods
 POWER:{PewPistol:.62,BananaBlaster:1.8,PopcornSMG:1.1,Zapper:1.35,ThrowingKnives:1.8,PlasmaRifle:1.8,GumballCannon:2,Flamethrower:2.6,Twins:1.25,Magnum:2,Tripler:1.8,PumpShotgun:2,Longshot:2,Minigun:1.05,Sticky:1.2,Ripper:1.7,Spear:1.5,Cluster:2.1,AssaultRifle:1.7,PirateCannon:2.5,WarHammer:.9,RocketLauncher:2.3,RayGun:1.7,FrostStaff:3.5,FlameStaff:2.5,StormStaff:3.4,Vortex:2.4},
 PINATA:n=>n===3||n>3&&(n-3)%5===0,BOSS:n=>n>0&&n%5===0,CARD:n=>n%2===0};                                         // which rounds are piñata rounds, boss rounds, and after which a card is dealt
// ---- events (bus.emit(name,e)); knockouts and hits of zombies are the normal 'ko' and 'hit' with v.horde
//  z:start{} · z:round{n,kind} · z:twist{n,kind:'dark'|'run'|'gang'} (right after z:round, also in Z.twist until z:clear) · z:clear{n} (last one fell) · z:break{n,left} · z:over{n} (the night won) · z:spawn{v,how:'window'|'dirt'|'hatch'|'gate'} · z:roar{v} (boss enters)
//  z:tickets{a,n,why,pos} (n may be negative) · z:nope{a,why:'tickets'|'power'|'full'|'have'} · z:buy{a,what:'gun'|'ammo'|'drink'|'door'|'slop'|'box'|'trap',id,cost}
//  z:door{door,a} · z:board{win,n,a} (n boards now; a = who put one up, null = torn off) · z:power{a} · z:trap{trap,on,a} · z:drink{a,id} · z:lose{a,id} (a drink wears off)
//  z:slop{a,id,level} (machine took a gun) · z:slopped{a,id,level} (gun is back) · z:box{box,state:'open'|'ready'|'taken'|'shut'|'gone',id,a} · z:drop{id,pos} · z:grab{id,a} · z:dropend{id}
//  z:down{a,by} · z:up{a,by} · z:out{a} (gone until the round ends) · z:life{left,more}
//  z:swell{v} (gassy) · z:zig{v} (runner) · z:charge{v,state} (bouncer) · z:cake{pos,v} z:candle{v,left,pos} z:stuck{a,on} (boss) · z:ambush{a,n} · z:lever{a} z:lit{room} z:trapready{trap} (power) · z:shout{a,what,to} (friends)
// ---- a map's plan: L.zom, written by the map (SlopPalace.js) or worked out for any other map by spots.js. Metres; ry = which way the thing faces (0 = toward -Z)
//  start:[{x,y,z,yaw}] · rooms:[{id,name,x0,z0,x1,z1,y0,y1}] (the first is open at the start)
//  doors:[{id,x,y,z,w,h,ry,cost,name,rooms:[a,b],junk:bool}] (x,z middle, y bottom, ry 0 = the wall runs along X) · windows:[{id,x,y,z,w,h,ry,room,out:{x,y,z}}] (y = sill; ry looks into the room; out = where they gather outside)
//  spawns:[{x,y,z,room,how:'dirt'|'hatch'|'gate'}] · guns:[{id,x,y,z,ry,cost,room}] · drinks:[{id,x,y,z,ry,room}] · slop:{x,y,z,ry} · boxes:[{x,y,z,ry,room}] · power:{x,y,z,ry}|null (null = always on)
//  traps:[{id,kind:'zap'|'spin'|'oven',x,y,z,w,d,ry,cost,panel:{x,y,z,ry},room}] · boss:{x,y,z}
/** Something you can use. o={id,pos:Vector3,r:1.7,hold:.25 (seconds, 0 = a tap), label(a)->null|{text,cost,icon,ok:false?,why}, act(a)->false when refused, pay:true (tickets.js takes the cost before act)}. label null = not for you now. */
export function addUse(o){o={r:1.7,hold:.25,pay:true,...o};Z.uses.push(o);return o}
export function dropUse(o){const i=Z.uses.indexOf(o);if(i>=0)Z.uses.splice(i,1)}
/** The people at this screen, and everybody on the team (people and bots) who is up (not down, not out). */
export const people=()=>G.seats.map(s=>s.actor).filter(Boolean);
export const team=()=>G.actors.filter(a=>a.side===TEAM);
export const standing=a=>a.alive&&!a.down;
/** Is a point in a room you can get into? Rooms without a plan: everything is open. */
export const roomAt=p=>Z.plan?.rooms?.find(r=>p.x>=r.x0&&p.x<=r.x1&&p.z>=r.z0&&p.z<=r.z1&&p.y>=(r.y0??-9)&&p.y<=(r.y1??99))||null;
export const reachable=p=>{const r=roomAt(p);return!r||Z.open.has(r.id)};
export const stat=a=>Z.stats[a.id]||={kos:0,heads:0,downs:0,revives:0,tickets:0,doors:0,boards:0};
export const V=(x=0,y=0,z=0)=>new Vector3(x,y,z);
