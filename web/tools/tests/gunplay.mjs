// Every weapon: who keeps firing while held, one shot per press, the early-press buffer, view climb and recovery, honest bullets, zoom and hit-stop.
import {start} from './lib.mjs';const D='/tmp/gunplay/';
const g=await start('index.html?auto=Castle&mode=practice&bots=1&diff=easy',{w:640,h:360});const p=g.p;
const res=await p.evaluate(async()=>{const {WEAPONS}=await import('./js/weapons/index.js'),C=await import('./js/game/combat.js'),me=G.me,I=me.intent,out=[];run(1);
 const bot=G.actors.find(a=>a.bot);bot.bot.think=()=>{};G.input.update=()=>{};const home=me.pos.clone();let shots=0,worst=0;
 const V=me.pos.constructor;bus.on('shot',e=>{if(e.a!==me)return;shots++});bus.on('swing',e=>{if(e.a===me&&e.def)shots++});
 const quiet=()=>{I.fire=I.fireHeld=I.ads=false;run(1.6)};
 for(const id in WEAPONS){const d=WEAPONS[id];C.giveWeapon(me,id);bot.pos.set(home.x+40,home.y+60,home.z);me.pos.copy(home);me.vel.set(0,0,0);me.pitch=0;quiet();me.weapon.reload=-1;me.weapon.ammo=999;
  const row={id,auto:d.auto,aim:d.aim};
  shots=0;I.fire=true;I.fireHeld=true;__frame(1/60);I.fire=false;let top=0;run(2,1/60,()=>{top=Math.max(top,me.pitch)});row.held=shots;row.up=+(top*57.3).toFixed(1);quiet();row.rest=+(me.pitch*57.3).toFixed(2);
  me.pitch=0;me.weapon.reload=-1;run(.5);shots=0;let n=0;                                                 // quick tapping: 8 presses a second for 2 s
  for(let i=0;i<120;i++){if(i%8===0){I.fire=I.fireHeld=true;n++}else if(i%8===3)I.fireHeld=false;__frame(1/60);I.fire=false}row.taps=n+'>'+shots;row.max=+(d.rpm/60*2).toFixed(0);
  quiet();const gap=me.stats.interval;shots=0;if(d.cls!=='melee'){I.fire=true;__frame(1/60);I.fire=false;run(Math.max(0,gap-.15));I.fire=true;__frame(1/60);I.fire=false;run(.4);row.early=shots}else row.early='-';
  quiet();me.pitch=0;const f0=G.camera.fov;I.ads=true;run(.6);row.zoom=+(Math.tan(f0*Math.PI/360)/Math.tan(G.camera.fov*Math.PI/360)).toFixed(2);row.ring=[C.ringOf(me).toFixed(2)];I.ads=false;run(.4);row.ring=C.ringOf(me).toFixed(2)+'/'+row.ring;out.push(row)}
 return out});
console.table(res);
// bots tap; honest aim; pulled-down recoil is not taken twice; gamepad trigger; hit-stop
const more=await p.evaluate(async()=>{const C=await import('./js/game/combat.js'),IN=await import('./js/input.js'),me=G.me,I=me.intent,o={};const bot=G.actors.find(a=>a.bot);
 let bs=0;bus.on('shot',e=>{if(e.a===bot)bs++});C.giveWeapon(bot,'PewPistol');run(.5);bot.weapon.ammo=99;bot.bot.think=()=>{bot.intent.fireHeld=true};bs=0;run(2);o.botPew2s=bs;C.giveWeapon(bot,'PumpShotgun');run(.6);bs=0;run(3);o.botShotgun3s=bs;bot.bot.think=()=>{bot.intent.fireHeld=false};
 C.giveWeapon(me,'PumpShotgun');run(1);me.pitch=0;I.fire=true;run(.1);I.fire=false;const top=me.pitch;me.pitch-=top;const low=me.pitch;run(1.2);o.pulledDown=[(top*57.3).toFixed(2),(low*57.3).toFixed(2),(me.pitch*57.3).toFixed(2)];
 let off=0;bus.on('shot',e=>{if(e.a===me){const c=G.camera,d=e.dir.clone().set(0,0,-1).applyQuaternion(c.quaternion);off=Math.max(off,Math.acos(Math.min(1,d.dot(e.dir)))*57.3)}});for(const id of['AssaultRifle','Minigun','PumpShotgun']){C.giveWeapon(me,id);run(1.2);me.pitch=0;off=0;I.fireHeld=I.fire=true;run(2);I.fire=I.fireHeld=false;run(1);o['pictureVsBullet '+id]=off.toFixed(2)}
 const m={on:false,peak:0,low:0};let presses=0,was=false;for(const v of[0,.1,.35,.8,1,.7,.55,.4,.75,1,.6,.1,0,.29,.31,.3,.29,.17,0]){const on=IN.trigger(m,v);if(on&&!was)presses++;was=on}o.padPresses=presses;
 C.giveWeapon(me,'LaserKatana');run(.8);bot.pos.copy(me.pos).add(me.pos.clone().set(-Math.sin(me.yaw)*1.3,0,-Math.cos(me.yaw)*1.3));me.pitch=-.2;let slow=0;const G2=G;I.fire=true;for(let i=0;i<60;i++){bot.vel.set(0,0,0);__frame(1/120);I.fire=false;if(G2.slow<.2)slow+=1/120}o.meleeStopMs=Math.round(slow*1000);return o});
console.log(more);console.log(g.flush());await g.b.close();
