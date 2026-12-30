// try to escape every map: an agent with double jump, dash, jetpack and wall jumps that always pushes outward and up
import {start} from './lib.mjs';
const g=await start(`index.html?auto=Castle&mode=practice&bots=0&diff=easy`);const p=g.p;
for(const map of ['Castle','NeonYard','FrostLine','Suburb','Stadium'])for(const jet of[1])console.log(map,jet?'all move cards':'plain',JSON.stringify(await p.evaluate(async([map,jet])=>{await M_play({mode:'practice',map,bots:0,difficulty:'easy',target:10,char:'Bear',team:0});const me=G.me,I=me.intent,sp=G.level.spawns;if(jet)for(const c of['Jetpack','DoubleJump','SpringLegs','FeatherFall','WallRunner','DashMaster'])M.mat.pickCard(me,c);
 G.input.update=()=>{};let maxR=0,maxY=0,falls=0,wallT=0,at=null,bad=[];const b=G.level.collision.boundingBox||(G.level.collision.computeBoundingBox(),G.level.collision.boundingBox);const stand={y:0};let y0=0;const off=bus.on('spawn',()=>falls++);const wj={};bus.on('walljump',()=>wj.n=(wj.n||0)+1);
 for(let k=0;k<sp.length*3;k++){const s=sp[k%sp.length];me.pos.set(s.x,s.y+.05,s.z);me.vel.set(0,0,0);let dir=Math.atan2(-s.x,-s.z)+(Math.random()-.5)*2.4;
  run(9,1/60,i=>{if(i%25===0&&Math.random()<.5)dir+=(Math.random()-.5)*1.4;me.yaw=dir;I.x=Math.sin(i*.05)>.6?.7:0;I.z=1;I.sprint=true;I.jump=i%14===0||(me.wall.on&&me.wall.t>.25);I.jumpHeld=true;I.dash=i%90===40;I.crouch=false;
   const r=Math.max(Math.abs(me.pos.x),Math.abs(me.pos.z));if(r>maxR){maxR=r;at=me.pos.toArray().map(v=>+v.toFixed(1))}if(me.onGround&&me.pos.y>stand.y){stand.y=me.pos.y;stand.at=me.pos.toArray().map(v=>+v.toFixed(1))}if(me.pos.y>maxY)maxY=me.pos.y;if(me.pos.y<G.level.killY+1&&bad.length<4)bad.push(me.pos.toArray().map(v=>+v.toFixed(1)))})}
 off();return{maxR:+maxR.toFixed(1),at,maxY:+maxY.toFixed(1),stand,falls,bad,walljumps:wj.n,box:[b.min.x,b.max.x,b.min.z,b.max.z].map(v=>+v.toFixed(0)),killY:G.level.killY}},[map,jet])));
console.log(g.flush().filter(l=>!/404|Failed to (fetch|load)/.test(l)));await g.b.close();
