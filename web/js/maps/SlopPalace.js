// Slop Palace: the Zombies map. First grey version by the swarm lead: walls, doors, windows and floors exactly after palace/plan.js, so everybody can test from the first minute.
import {PLAN,ROOMS,WALL} from './palace/plan.js';
/** Openings in a wall: doors go down to the floor, windows have a sill. A wall runs along X (at z) or along Z (at x). */
function wall(L,m,axis,at,a,b,h,y=0){const x=axis==='x',on=o=>x?Math.abs(o.z-at)<.1&&o.x>a&&o.x<b&&Math.abs(Math.sin(o.ry))<.1:Math.abs(o.x-at)<.1&&o.z>a&&o.z<b&&Math.abs(Math.sin(o.ry))>.9;
 const H=[...PLAN.doors.filter(on).map(d=>({c:x?d.x:d.z,w:d.w,y0:0,y1:d.h})),...PLAN.windows.filter(on).map(w=>({c:x?w.x:w.z,w:w.w,y0:w.y,y1:w.y+w.h}))].sort((p,q)=>p.c-q.c);
 const put=(s,e,y0,y1)=>{if(e-s<.01||y1-y0<.01)return;const c=(s+e)/2;x?L.box(c,y+y0,at,e-s,y1-y0,WALL,m,{r:0}):L.box(at,y+y0,c,WALL,y1-y0,e-s,m,{r:0})};
 let s=a;for(const o of H){put(s,o.c-o.w/2,0,h);put(o.c-o.w/2,o.c+o.w/2,0,o.y0);put(o.c-o.w/2,o.c+o.w/2,o.y1,h);s=o.c+o.w/2}put(s,b,0,h)}
export default {id:'SlopPalace',name:'Slop Palace',blurb:'The birthday party that never ended.',
 sky:{top:0x0f1a3c,horizon:0x4a5f8f,ground:0x20263a,sun:{az:210,el:38,color:0xbcd0ff,intensity:.9},fog:{color:0x26345c,near:25,far:150},ambient:.8,clouds:.5},
 build(L){L.zom=PLAN;const S=L.surface,w=S('plaster',0xd8c9b0),f=S('tiles',0xb9ab98),r=S('planks',0x5d4a3c),g=S('asphalt',0x4a4d58);
  L.floor(0,-.02,0,150,130,g);for(const q of ROOMS)if(q.h){L.floor((q.x0+q.x1)/2,0,(q.z0+q.z1)/2,q.x1-q.x0,q.z1-q.z0,f);L.box((q.x0+q.x1)/2,q.h,(q.z0+q.z1)/2,q.x1-q.x0,.4,q.z1-q.z0,r,{r:0})}
  wall(L,w,'x',30,-40,40,8);wall(L,w,'x',12,-14,14,9);wall(L,w,'x',4,-40,-14,6);wall(L,w,'x',4,14,40,8);wall(L,w,'x',-12,-14,14,9);wall(L,w,'x',-18,14,40,6);wall(L,w,'x',-30,-14,14,7);
  wall(L,w,'z',-40,4,30,6);wall(L,w,'z',-14,-30,30,9);wall(L,w,'z',14,-30,30,9);wall(L,w,'z',40,-18,30,8);
  L.box(-27,0,-30,26,2.6,.3,r);L.box(-40,0,-13,.3,2.6,34,r);L.block(-27,0,-30,26,30,.4);L.block(-40,0,-13,.4,30,34);          // the fence of the car park
  L.box(0,0,-9,16,1,6,r);L.stairs(-10,0,-9,3,2,1,r,{ry:-Math.PI/2});L.stairs(10,0,-9,3,2,1,r,{ry:Math.PI/2});               // the stage
  for(const q of PLAN.windows){const a=Math.abs(Math.sin(q.ry))>.9;L.block(q.x,q.y,q.z,a?.3:q.w,q.h,a?q.w:.3,0,true)}      // shots fly through windows, people do not
  for(const p of PLAN.start)L.spawn(p.x,p.y+.05,p.z,p.yaw)}};
