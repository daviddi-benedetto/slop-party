// Seats: the one to six people who share this screen. Each seat has a toy, eyes (camera), a gun on screen, a HUD box and a device.
// One person: seat 0 fills the screen and any device drives it. More: 2 side by side, 3 and 4 in quarters, 5 and 6 in a 3 x 2 grid.
//   for(const s of G.seats)            everybody at this screen
//   seatOf(actor)                      whose toy is this? null for bots
//   withSeat(s,()=>{…})                inside, G.me G.camera G.rig G.vm G.seat are that person's
import {PerspectiveCamera} from 'three';import {bus} from '../util.js';import {G} from './state.js';
export const MAX=6;
/** Team colours in the order people join: strong contrasts first. */
export const COLORS=[0xef4b3f,0x2f8bff,0xffc629,0x3fb950,0x9a5bd6,0xff8a2b];
/** Columns and rows for n views. */
export const grid=n=>n<2?[1,1]:n===2?[2,1]:n<5?[2,2]:[3,2];
/** Two people called Mabel? The later one is Mabel 2, wherever a name is read: over heads, on the island, in the results. The saved look keeps its own name. */
const only=s=>{const n=s.raw,k=seats.indexOf(s);if(!n||k<1)return n;const taken=m=>{for(let j=0;j<k;j++)if(seats[j].name===m)return true;return false};if(!taken(n))return n;const base=n.replace(/ \d$/,'');let q=2;while(taken(base+' '+q))q++;return base+' '+q};
const pool=[];                                                          // seats are made once and used again: their cameras and guns stay warm
function make(i){const camera=new PerspectiveCamera(75,16/9,.03,900);camera.rotation.order='YXZ';camera.name='eyes'+i;
 return{i,on:true,
  device:{kind:'any',pad:-1},                                           // kind: 'any' (alone at the screen) | 'kb' | 'pad'; pad = index in navigator.getGamepads()
  raw:'',get name(){return only(this)},set name(v){this.raw=v||''},char:null,look:null,team:COLORS[i],                           // who this person wants to be; the menu writes these, null = not chosen yet
  actor:null,camera,rig:null,vm:null,                                   // during a match
  view:{x:0,y:0,w:1,h:1},                                               // share of the screen, from the top left
  el:null,                                                              // a <div> exactly over the view: HUD, cards and messages of this person go in here. CSS: --vw and --vh are 1% of the view, data-n = how many views
  fb:{hurt:0,dash:0,pop:0,grey:0,low:0},                                // what the picture itself says to this person
  tap:new Set(),ls:{x:0,y:0,m:0},rs:{x:0,y:0,m:0},                      // this person's pad, written by input.js each picture: buttons pressed just now ('a' 'b' 'x' 'y' 'lb' 'rb' 'lt' 'rt' 'view' 'menu' 'l3' 'r3' 'up' 'down' 'left' 'right') and sticks
  auto:false}}                                                          // true: a bot plays this seat (tests)
export const seats=G.seats=[pool[0]=make(0)];G.seat=seats[0];
export const seatOf=a=>{if(a)for(const s of seats)if(s.actor===a)return s;return null};
/** Is anybody at this screen this toy? Same as a.isMe, but false after they left. */
export const isLocal=a=>!!seatOf(a);
/** Run f with G.me, G.camera, G.rig, G.vm and G.seat pointing at this person. */
export function withSeat(s,f,...x){const p=G.seat,put=t=>{G.seat=t;G.me=t.actor;G.camera=t.camera;G.rig=t.rig;G.vm=t.vm};if(p===s&&G.me===s.actor){return f(...x)}put(s);try{return f(...x)}finally{put(p)}}
/** Make seat 0 the current one (after the actors changed). */
export function home(){const s=seats[0];G.seat=s;G.me=s.actor;G.camera=s.camera;G.rig=s.rig;G.vm=s.vm}
/** Somebody sits down. device = {kind,pad}. Returns the seat, or null when the sofa is full. Emits 'join'{seat}. */
export function join(device={kind:'pad',pad:-1},o={}){if(seats.length>=MAX)return null;const used=new Set(seats.map(s=>s.i));let i=0;while(used.has(i))i++;
 const s=pool[i]||=make(i);Object.assign(s,{on:true,device:{...device},actor:null,auto:false},o);const taken=new Set(seats.map(t=>t.team));if(taken.has(s.team))s.team=COLORS.find(c=>!taken.has(c))??s.team;
 seats.push(s);seats.sort((a,b)=>a.i-b.i);layout();bus.emit('join',{seat:s});return s}
/** Somebody gets up. Seat 0 always stays. Emits 'leave'{seat, first: what person 1 played with until now}. */
export function leave(s){const k=seats.indexOf(s);if(k<1)return false;seats.splice(k,1);const first={...seats[0].device};if(s.actor)s.actor.lastPad=s.device.pad;s.on=false;s.actor=null;s.camera.removeFromParent();if(s.el)s.el.hidden=true;if(seats.length===1)seats[0].device={kind:'any',pad:-1};layout();bus.emit('leave',{seat:s,first});return true}
/** Toys a newcomer may take over in a running match: bots that are not somebody's. Not in Zombies: there everybody is on the same side and nobody is spare. */
export const free=()=>G.mode==='zombies'?[]:G.actors.filter(a=>a.bot&&!a.isMe&&!a.horde&&!seatOf(a));
/** Sit down in the middle of a match. You get the toy you left, else the bot with the fewest knockouts, with everything it has. main.js puts eyes and a gun into the new seat on 'join'. */
export function sitIn(device){const L=free();if(!L.length||seats.length>=MAX)return null;const a=L.find(b=>b.lastPad===device.pad)||L.reduce((p,q)=>q.kos<p.kos?q:p);
 a.isMe=true;if(a._m)a._m.brain=null;if(G.phase!=='countdown')a.bot=null;a.stagger=0;return join(device,{actor:a,team:a.team})}
let host=null;
/** Where each view lies, and its box in the page. Call after somebody joined or left, and when the window changes. */
export function layout(root=host){host=root||host;const n=seats.length,[c,r]=grid(n);seats.forEach((s,k)=>{Object.assign(s.view,{x:(k%c)/c,y:(k/c|0)/r,w:1/c,h:1/r});
  if(!host)return;const e=s.el||=document.createElement('div'),v=s.view,p=q=>q*100+'%';e.className='seat';e.dataset.n=n;e.dataset.i=s.i;e.hidden=false;
  e.style.cssText=`position:absolute;overflow:hidden;pointer-events:none;left:${p(v.x)};top:${p(v.y)};width:${p(v.w)};height:${p(v.h)};--vw:${innerWidth*v.w/100}px;--vh:${innerHeight*v.h/100}px`;if(e.parentNode!==host)host.append(e)});
 bus.emit('seats',{n})}
