// The one shared game object and the Actor (player or bot). See CONTRACT.md for every field.
import {Vector3} from 'three';
export const G={mode:'practice',phase:'menu',map:null,level:null,world:null,scene:null,camera:null,renderer:null,engine:null,actors:[],me:null,time:0,dt:0,slow:1,paused:false,match:null,input:null,settings:null,fx:{},nav:null};
let n=0;
export function makeActor(o){return{id:++n,name:'?',team:0xef4b3f,teamName:'RED',char:'Bear',isMe:false,bot:null,pos:new Vector3(),vel:new Vector3(),yaw:0,pitch:0,scale:1,height:1.65,radius:.4,eye:1.42,onGround:false,groundNormal:new Vector3(0,1,0),hitWall:null,
 crouch:false,sprint:false,slide:{on:false,t:0},wall:{on:false,side:1,normal:new Vector3(),t:0},dash:{t:0,cd:0},jumps:0,airTime:0,fuel:0,alive:false,hp:100,maxHp:100,protect:0,kos:0,deaths:0,streak:0,respawn:0,cards:[],stats:null,
 weapon:{def:null,ammo:0,reload:-1,cool:0,spin:0,fireT:0,equip:1,bloom:0,shots:0},slots:[],ads:0,zoomFov:1,shield:{on:false,t:0,cd:0},melee:{t:-1,cd:0},status:{burn:0,burnBy:null,frost:0,frostT:0,poison:0,poisonT:0},lastHitBy:null,puppet:null,
 intent:{x:0,z:0,jump:false,jumpHeld:false,sprint:false,crouch:false,fire:false,fireHeld:false,ads:false,reload:false,dash:false,shield:false,melee:false,use:false,slot:-1},...o}}
/** Same team (Zombies: everybody at the sofa and their bots, or two zombies): they do not hurt, block or aim at each other. No `side` = everyone for themselves. */
export const mates=(a,b)=>!!a&&!!b&&a!==b&&!!a.side&&a.side===b.side;
export const eyePos=(a,out)=>out.set(a.pos.x,a.pos.y+a.eye,a.pos.z);
export const lookDir=(a,out)=>{const c=Math.cos(a.pitch);return out.set(-Math.sin(a.yaw)*c,Math.sin(a.pitch),-Math.cos(a.yaw)*c)};
