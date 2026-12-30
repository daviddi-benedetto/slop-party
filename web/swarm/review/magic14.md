SCORE 5/10 against Halo's sword and Vermintide's hammers: a clean blow lands on the right moment and throws a body 15 m, but the lunge that should bring you there brakes you, blades meet a shield or a wall without any answer to the hand, and the staffs are guns with a nicer model.
How tested: flat test floor in Node, `/tmp/magic14/t1..t8.mjs` (lib.mjs = the game, lib2.mjs = my private copy with the repairs, all in `/tmp/magic14/patch.diff`, against js/game/combat.js). Test person = simple script, always aims at the body; rivals = normal bots. Nothing in the game was changed.

### [A] The lunge is a brake: heavy blows cannot hit anybody who runs
Seen: `node t5.mjs`: I sprint at 15.5 m/s and press the War Hammer. The game slows me to 2.2, 5.1 and 8.1 m/s (rival 2, 3, 4 m away) while a rival at 10 m/s walks off: gap 3.5 to 3.7 m at the blow, the 150 damage never lands, only the splash (46). At 13 m/s the same: all 6 direct blows missed. The knife misses 4 of 6. The opposite is just as bad: rival stands still 2 m away, I sprint, press the hammer or the spear: no lunge under 1.2 m, I run THROUGH the rival and stand 3.2 m (spear 1.5 m) behind at the blow: MISS. In duels (`t4.mjs`, plasma gun bot): hammer 245 swings for 51 wins of 80, and it is the rarer weapon (tier 3) next to the katana (72 of 80).
Cause: js/game/combat.js:347 works out the speed once, for the place where the rival stood (`(bd-1)/T`), and :356 then forces my speed DOWN to it (`gap<99&&now>go`).
Fix: line 347 `else if(best){…}` (drop `&&bd>1.2`). Line 356 to 358, work it out anew each step, with the rival's own speed on top:
```
if(m.lunge>0){m.lunge-=dt;const o=m.stop?.alive?m.stop:null;let go=Math.max(m.keep,5);
 if(m.lunge>0){if(o){t1.copy(o.pos).sub(a.pos).setY(0);const d=t1.length();if(d>.2)m.dir.copy(t1).divideScalar(d);const gap=d-(m.def?.melee?.style==='stab'?2.4:.95),run=o.vel.x*m.dir.x+o.vel.z*m.dir.z;go=clamp(gap/Math.max(m.lunge,dt)+run,-4,20);if(s.meleeCharge>0&&gap>.1)go=Math.max(go,Math.min(m.speed,gap/dt))}
  else go=Math.max(m.speed,m.keep);a.vel.x=m.dir.x*go;a.vel.z=m.dir.z*go;a.knocked=Math.max(a.knocked||0,.05)}
 else{m.lunge=0;const f=Math.hypot(a.vel.x,a.vel.z);if(f>go){a.vel.x*=go/f;a.vel.z*=go/f}}}
```
Tested in my copy: gap at the blow 1.0 m in 11 of 12 hammer cases, all 12 hit; duels 98 swings for 77 wins of 80 (that run still had .95 for the spear). Katana 68 of 80 (was 72), so no blade got out of hand. The hammer may then be too good: if so, damage 150 to 130, not the lunge.
Check: `node t5.mjs` with the game: no MISS in the hammer rows, no `e` (splash) either. Then Bull Rush once by hand.
File: js/game/combat.js

### [A] Holding the guard and doing nothing beats the gun everybody starts with
Seen: `node t3.mjs`: katana in hand, right mouse held, never swing, stand still. Against a normal bot with the Pew Pistol 23 of 24 won, 0 lost; Plasma Rifle 24 of 24. The rival shoots himself. Against the Rattler (rifle) the same button: 0 won, 22 lost. No cost, no end, walking speed 10.1 m/s instead of 11.5. `node t2.mjs`: glowing and flying shots do 0 damage and all go back (240 out of 240), rifle, shotgun, magnum do 25% and nothing goes back, rockets and fireballs 25 to 30%. Same button, god or useless, and nothing on screen says which or that the guard exists at all (no word about it in js/ui or in the weapon texts).
Cause: combat.js:68 returns 2 for as long as the button is down; :191 `strike` reflects on 2, `ray` does not.
Fix: one rule for all guns: the first moment is a parry, after that the blade takes 75%. Line 425: `const up=!!(s.melee&&def&&a.ads>.5);if(up&&!a.guard)a.guardT=G.time-(a.guardAt??-9)<.8?.35:0;else if(up)a.guardT+=dt;if(up)a.guardAt=G.time;a.guard=up`. Line 68 end: `v.guard&&frontal(v,d,GUARD_COS)?(v.guardT<.35?1:2):0`. Line 191 on: `if(g===1){` only. The parry look and sound (`parry:true`) already exist, and it then returns rifle bullets too.
Tested with .25 s: only holding 0 of 32 won (was 47 of 48); walking in behind the guard and then cutting still wins 48 of 48. Not solved: raising it when the shot is already 4 m away was too late 48 of 48 times (the arm needs .08 s to come up), so I wrote .35 above; let the window start at the press (`I.ads`) and try it by hand.
Check: `t3.mjs` line "only hold the guard" must be near 0 for all three guns. Add to the texts of Katana, Hammer, Spear: "Aim to parry".
File: js/game/combat.js (texts: js/weapons/LaserKatana.js, WarHammer.js, Spear.js)

### [A] A blade that meets a shield: nothing happens to the hand
Seen: 76 of 178 katana swings (43%), 54 of 132 spear stabs (41%), 27 of 122 hammer blows (22%) went into a bot's shield (`t4.mjs`). What I get: a thin blue ring and a bell at volume .26. The blade sweeps through, I keep standing 0.7 m from him, he does not move, his shield stays. Even the 150 damage hammer. In Halo two swords clash and both fly back; this is the moment people shout about on a sofa.
Cause: combat.js:82 `if(g===1){caught(v,a,pos);return 0}`; viewmodel.js:147 and camera.js:115 only listen for the one who blocks (`e.a`), never for `e.by`.
Fix: in :82 after caught: `if(o.melee&&a?.alive){a.melee.lunge=0;a.vel.x*=.2;a.vel.z*=.2;shove(a,V().copy(d).setY(0).negate(),a.isMe?15:7,1.6);if(o.def?.melee?.style==='slam'&&v.shield.on){v.shield.on=false;v.shield.t=0;v.shield.cd=v.stats.blockCd;bus.emit('shield',{a:v,on:false,broken:true});shove(v,d,9,3)}}` (the shatter sound for `broken` exists). In blockFx pass `melee:!!o.melee`. viewmodel.js:147 add `if(e.by===this.me&&e.melee){this.kz.kick(2.4);this.krz.kick(rand(4,6));this.sq.kick(-2)}`; camera.js:115 the same with hitstop .05 and shake .25; sound .26 to .6.
Tested in my copy (combat part only): katana pushed back from -1.1 to +1.0 m, spear to +3.0 m (a bit much, take 11 instead of 15), the hammer breaks the shield and throws him 5.5 m.
Check: `node t8.mjs ./lib.mjs`: the first number must be positive, the hammer line must say shield false.
File: js/game/combat.js, js/game/viewmodel.js (camera.js one line)

### [B] A blade against a wall passes through it
Seen: `t2.mjs` "wall": a swing at a wall sends `impact`, which makes a mark, dust and a sound. Neither js/game/viewmodel.js nor js/game/camera.js listens for `impact` (full list of listeners checked), so the sword on screen draws its full arc through the stone, no stop, no bounce, no shake. A swing into the air and a swing into a wall feel the same in the hand. Read from the code and events; I got no picture of my own.
Cause: missing listener.
Fix: viewmodel.js next to :147: `bus.on('impact',e=>{if(e.a===this.me&&e.melee){this.kz.kick(1.8);this.krz.kick(rand(3,5)*(Math.random()<.5?-1:1));this.sq.kick(-1.4)}})`; camera.js: the same event, `shake(.14)`, hitstop .03 alone, none in split screen.
Check: emit `impact{a:G.me,melee:true}` in Node and see the springs move; then one picture at a wall.
File: js/game/viewmodel.js, js/game/camera.js

### [B] The second and third ice shard do nothing new, and ice never freezes
Seen: `t6.mjs`: 1 hit = 35% slower, 2, 3 and 5 hits = 35% slower. The ice crust on the body also stops growing at the first hit (hits.js:130). In Zombies and on people with health cards you throw ten shards and see the same thing ten times.
Cause: combat.js:108 keeps only the biggest value.
Fix: line 102: `if(as?.frost)freeze(v,Math.min(.8,(v.status.frostT>0?v.status.frost:0)+as.frost*(v.status.frostT>0?.65:1)),2)` gives .35, .58, .8. When it passes .75 emit the event `frozen{v,a}`: Frost Guard already sends it (combat.js:387) and NOBODY listens; give it the glass sound and a burst of shards in js/fx/hits.js. For zombies: at .8 stand still for .8 s (not the boss). Against people .8 is already the limit of `s.frost`.
Check: `t6.mjs`, "frost hits": 6.5, about 4.2, about 2.2 m/s (movement.js caps the slow at .78).
File: js/game/combat.js, js/fx/hits.js

### [B] Fire and ice ignore each other
Seen: `t6.mjs`: a frozen rival hit by a fireball is frozen (.35, 0.9 s left) AND burning (2.2 s) at once: flames on an ice crust. The Playground hands you all three staffs, this is the first thing a curious person tries.
Cause: combat.js:108 and :109 know nothing of each other.
Fix: in `ignite`: if `s.frostT>0` then frost=frostT=0, emit `react{v,by,kind:'steam'}` and 15 extra damage; in `freeze`: if `s.burn>0` then burn=burnDps=0, same event. One listener in js/fx/hits.js: 14 white puffs, a hiss. Storm on a frozen body: 1.5 x damage, kind 'shatter', reuse `shatter()` in hits.js.
Check: `t6.mjs` line "frost then fire": frost 0.
File: js/game/combat.js, js/fx/hits.js

### [B] Staffs are guns: press V with a magic staff and a pocket knife comes out
Seen: all three have a magazine, a reload and `aim:'zoom'` (FlameStaff.js:31, FrostStaff.js:26, StormStaff.js:12); right mouse only makes the picture bigger, like on a rifle. Stadium-play1.jpg: a ball of fire in front, "4/6" cartridges in the corner, exactly like a pistol. The close blow is the same 55 damage knife as with a pistol, the staff leaves the screen for it.
Cause: `cut()` combat.js:367 knows only the knife; viewmodel.js:160 `strike` shows KNIFE for everything that is not a blade.
Fix (small, big effect): in `cut`, after the damage line: when `knife` and `a.weapon.def?.cls==='staff'`: frost `freeze(v,.75,1.2)`, flame `ignite(v,8,a,2.2,a.weapon.def)` and shove 9, storm `queueChain(a,v,28,2,p,a.weapon.def)`. In `strike`: for cls staff play `SWING.slam` with the staff itself instead of the knife. So every staff gets a second spell for close by.
Check: in Node, V next to a rival with the Frost Staff: `v.status.frost` = .75.
File: js/game/combat.js, js/game/viewmodel.js

### [B] The spear pulls you into knife range
Seen: the text says "outreaches every other blade", reach 5.2 m. But every stab drags me to 1.0 to 1.2 m from the rival (`t5.mjs`, rival still, from 3 and 4 m; `t1.mjs` 2.2 m becomes 1.1 m). So you never fight with a long weapon. It also needs 2 stabs, 0.75 s apart, because 92 damage leaves 8 health (`t1.mjs`: 249 ms, 999 ms); it is the weakest blade in a real match (`t7.mjs` Castle, 150 s: spear 13 KO and 5 times out, katana 18 and 2, hammer 18 and 5; one seed).
Cause: combat.js:347 and :356, fixed distance .95 for all blades.
Fix: 2.4 m for `style:'stab'` (already in the code of the first finding); damage 92 to 100 when the stab lands beyond 2.5 m ("the tip"), 75 closer: a reason to keep your distance, and one clean stab wins.
Tested in my copy: only the 2.4 m: 37 of 40 duels won, before 37 of 40.
Check: `t5.mjs`, spear, rival still: gap about 2.4 m.
File: js/game/combat.js

### [C] "Hotter with every slash" is not true
Seen: seven slashes in a row do 76 each (`t8.mjs`). Only the glow grows.
Cause: `heat` lives in LaserKatana.js `anim` only.
Fix: either change the text to "Wide sweeping cuts / that glow hotter each time", or keep the promise: in `cut`, slash style, +6% damage per slash within .6 s of the last (`m.side` already tracks that), at most +24%, and tell the picture.
Check: `t8.mjs` last line rises. File: js/game/combat.js or js/weapons/LaserKatana.js

### [C] A fireball aimed at a running person never hits
Seen: `t6.mjs`: aimed at the middle of a rival who strafes at 8 m/s: 0 of 32 at 8 m, 0 of 32 at 16 m, 0 of 32 at 28 m, splash included. The Frost Staff, same aim: 12, 30, 20 of 32; Storm 32 of 32. You must lead, fine for a rocket (blast 3.4 m), hard for 2 m. Bots lead well, so in matches it does fine (18 KO in 150 s): beginners are the ones who suffer.
Fix: FlameStaff.js:32 speed 40 to 52, explode 2 to 2.6. File: js/weapons/FlameStaff.js

KEEP: (1) the hammer's throw: 15 m far, 3.4 m high, 0.3 m hop for yourself; (2) the picture and the blow are the same moment (viewmodel.js:239), and a press .2 s early still counts; (3) balance in real matches: nine weapons, 12 to 22 KO in 150 s, staffs and blades are all worth picking up.
NOT SEEN: my own picture of a blade in the act (the picture queue dropped it after five minutes); how any of this looks from the third person or in split screen; sound by ear; a gamepad in the hand; blades against the zombie horde and the boss; blade cards other than none.
