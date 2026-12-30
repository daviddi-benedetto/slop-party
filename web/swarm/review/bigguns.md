SCORE 6/10 against Doom Eternal's super shotgun and Ratchet & Clank's launchers: rockets, cannon and Sticky shove living toys beautifully (17 to 19 m on a direct hit) and every gun has its own model and sound, but the shotgun, minigun, gumballs and Vortex throw a knocked out toy hardly further than the starter pistol, and an early trigger press or a cut reload gets no answer at all.

How it was measured: the real game in Node (Stadium, flat lane, dummy that stands still, seed 7), scripts in /tmp/bigguns/ (t1b time to knock out, t3 push, splash, reload, presses, t4 knockout throw, t6 being hit by a normal bot, t5 Vortex escape). Run: `cd /tmp/bigguns && node t4.mjs`. t3, t4 and t6 were repeated with other dice (seed 23), same picture. "Tried in a private copy" = the fix was run in /tmp/bigguns/patch, the game itself is untouched; lines in /tmp/bigguns/fix.diff.

### [A] A point-blank Shawty knockout flops: only the last pellet counts
Seen: t4.mjs, knockout at 4 m, average of 3. Force that throws the rag doll, and distance worked out from the puppet's launch formula (not filmed): War Hammer 22 / 28 m, Rocket 16.5 / 19 m, Magnum 14.3 / 11.6 m, Longshot 12.9 / 9.5 m, then **Shawty 5.1 / 4.1 m, Gumball 5.0 / 4.4 m, Vortex 5.0 / 3.9 m, Minigun 5.0 / 2.7 m**, Pew Pistol 5.0 / 2.9 m. 5 is the floor of the scale. The gun described as "nine roaring pellets, brutal up close" throws a toy a third as far as the Magnum. This is the moment the whole gun exists for.
Cause: js/game/combat.js, `kill()`: `force=clamp((o.throwBy||0)*1.1+(o.knock??1)*4+(def?.kick||1)*1.5+…,5,22)`. `o.knock` arrives as `s.knock/s.pellets` (in `ray()` and `launch()`), so 2 becomes .22; the pellets that landed before the last one are forgotten, and those after it hit nobody.
Fix (tried in a private copy, exact lines in /tmp/bigguns/fix.diff): `damage()` adds up `o.knock` of one attacker within .06 s in `v.blow`; `kill()` uses, for bullets of a gun with `pellets>1`, `Math.min(def.knock, Math.max(v.blow.k, .8*def.knock*near))` instead of `o.knock`, plus `4*near` for the shotgun class, near = 1 up to 5 m, 0 from 14 m. Result: Shawty force 14.6, about 9.9 m (Magnum 11.6); Gumball 11.1, about 8.0 m. Everything else unchanged. If it should beat the Magnum, 4 becomes 7.
Check: `node /tmp/bigguns/t4.mjs`: PumpShotgun above 9.5 m, GumballCannon above 7.5 m, PewPistol still 2.9.
File: js/game/combat.js

### [A] The Vortex ends in the biggest blast of all and nobody moves
Seen: t3.mjs A, real shots at 6 m on a dummy with 1000 health: the blast takes 65, and the dummy **rises 0.01 to 0.29 m and ends 0.6 to 1.0 m from where it stood** (four shots). The Rocket next to the feet: 1.85 m up, 5.1 m away. A knockout by the Vortex blast gets force 5, the minimum. Fired at your own feet: 0.01 m high, the Rocket lifts you 2.87 m (t3.mjs C). A Magical (top tier) gun: suck in, huge bang, and the toys just stand there.
Cause: js/game/combat.js `burst()`: `mult:p.pull?0:…`. After the hole `fly()` sets `p.pull=-1`, which is truthy, so the throw is multiplied by 0.
Fix: `mult:p.pull?1.5:p.sub?.6:p.own?1:.55` (burst with `p.pull>0` returns earlier, so only the final blast gets here). And in `explode()`, branch `v===a`: `LEAP*Math.min(1,th)*…`, or your own Vortex throws you 8 m high. Tried in a private copy: dummy 1.85 m up, 4.7 m away; you 3.4 m up. Second half of the same answer: knocked out toys ignore the hole. `suck()` only walks through living actors. In js/game/puppet.js give each doll within 7 m of a projectile with `hole>0` a pull of 14 m/s² towards it, so bodies pile in and then fly out.
Check: t3.mjs A, Vortex chest: up above 1.5 m. t3.mjs C, Vortex stand: peak about 3.4 m. (Ignore the Vortex line of part B, that test passes its own throw of 0.)
File: js/game/combat.js (bodies: js/game/puppet.js)

### [A] A cannonball in the chest does not knock out
Seen: t3.mjs A and t2.mjs, 6 m and 8 m and 15 m: Boom Cannon direct hit on 100 health: **95 damage, the toy stands with 5 hp**. Second ball is 1.2 s later: time to knock out 1.28 / 1.38 / 1.55 / 1.78 s at 3 / 8 / 15 / 25 m. The Rocket does it in one (.08 to .67 s). So does the Gumball Cannon, two tiers lower, at 3 m (.08 s). The Boom Cannon is an Ultimate with 3 balls. Nothing feels worse than a perfect lob that leaves a sliver.
Cause: js/weapons/PirateCannon.js line 9 `damage:95`; js/game/combat.js `explode()` skips the toy that was hit directly (`v===o.skip` gets the shove, no damage), so the ball is worth 95 and never more.
Fix: `damage:112`. The blast (`.9*damage`) becomes 101 in the very middle and 35 at the rim, still below the Rocket (112 and 39). If the balance bench says that is too much, take `mag:3` to 2, not the damage back.
Tried in a private copy: chest = knocked out, floor next to the feet = 9 hp left. Check: t3.mjs A: PirateCannon chest "100hp: KO". Then `node tools/tests/balance.mjs ttk`.
File: js/weapons/PirateCannon.js

### [A] You hear six shells go in, press fire, and all of them are gone
Seen: t3.mjs D: Shawty with 1 shell, reload 70% done (four or five of the six shell clicks have played), press fire: it shoots once and the magazine is **0 of 6**, a new 1.9 s reload starts. Same for Cannon, Rocket, Cluster, Sticky. With 0 shells the press only clicks and the reload has to finish. In Doom and Black Ops every shell you hear is a shell you have.
Cause: js/game/combat.js `stepGun()`: `load()` runs only at `w.reload>=1`, and a press sets `w.reload=-1` without giving anything. js/weapons/PumpShotgun.js line 81 plays the six clicks at .24 + i*.222 s.
Fix: for a weapon with `shells:true` (Shawty, Cannon, Cluster, Sticky, whose reload sounds already count), load round by round: `const n=Math.floor(clamp((w.reload*s.reload-.24)/(s.reload-.55),0,1)*s.mag)`, raise `w.ammo` to at least `max(start,n)` as the clicks play (take them from `a.reserve` if there is one), and let a press cut the reload as soon as `w.ammo>0`. The hud number then counts up with the clicks. Rockets may stay all at once.
Check: t3.mjs D: Shawty "ammo after pressing fire" is 3 or 4, and firing during a reload from empty works after the first click.
File: js/game/combat.js (flag in js/weapons/PumpShotgun.js and the others)

### [B] Press a little too early: nothing, not even a click
Seen: t3.mjs E, second press at t after the first shot. Shawty (one shot each .86 s): lost up to .6 s. Boom Cannon (1.2 s): lost up to .9 s. Rocket (1.33 s): lost up to 1.1 s. Vortex (1.43 s): lost up to 1.2 s. "Lost" = no shot later, no `dry` event, no sound, no gun movement. The slower the gun, the more presses vanish. Somebody who mashes is fine; somebody who presses once in panic is not.
Cause: js/game/combat.js: `BUFFER=.2` for every gun; `if(I.fire){w.buf=BUFFER;…}` answers nothing when `w.cool>0`.
Fix: `const wait=60/(def.rpm||300);w.buf=clamp(wait*.4,.2,.5)`. It stays one pull, one shot. For a press that is still too early emit `bus.emit('early',{a})`: viewmodel.js answers with a tenth of the dry kick (`krx.kick(-.4)`), combat sound with `S.dry` at volume .35.
Check: t3.mjs E: Shawty ok from .5, Rocket ok from .9. `node tools/tests/balance.mjs hold` still passes.
File: js/game/combat.js (answer: js/game/viewmodel.js)

### [B] The goo bomb is stuck to you and nobody says so
Seen: t6.mjs, a bot sticks a bomb on me: the only events in .9 s are `shot`, `hit`, `explode`. First hit 13, then 38 (normal bot, from full health). No event for "stuck", no fuse sound in js/sfx (searched: fuse, tick, beep, hiss: nothing), no HUD word. A bomb on your own back is not in your view, so the blast looks like it came from nowhere. The thrower gets no "it's on" either, only a small 19. It is the best joke of this gun and it is not told. (Halo: "stuck!" is the whole weapon.)
Cause: js/game/combat.js `strike()`, branch `p.sticky>0&&p.explode>0`: only calls `damage()`.
Fix: there `bus.emit('stuck',{a:p.owner,v,def:p.def,fuse:p.sticky,pos:p.pos.clone()})`. js/sfx/combat.js: wet slap, then 6 beeps, gaps .22 s down to .07 s, pitch 700 to 1500 Hz, at the bomb (for the victim inside the head, loud). HUD, victim: "It's on you!" with a shrinking ring; thrower: "Stuck!". Bonus: the victim's dash within .9 s may throw it off, which gives the victim an action.
Check: t6.mjs prints `stuck` in the Sticky line.
File: js/game/combat.js and js/sfx/combat.js

### [B] Four wide guns wear one small crosshair, and it lies
Seen: gun-PumpShotgun.jpg (cropped in my post): the pellet marks spread over about 75 pixels, the ring is 27 wide. Computed at 1080p, field of view 85, standing: Shawty cone 4.4° = 80 px radius, ring drawn 21 px. Flamethrower 9° = 166 px, drawn 22. Gumball 3.8° = 70, drawn 21. Minigun 3° once it is hot = 55, drawn 20. You can not see which of the four you hold, or whether a toy at 12 m is inside the cone.
Cause: js/ui/hud.js line 209 `squeeze()`: never beyond 22.
Fix: keep the thin grey ring as it is (house rule: one ring). For `pellets>1` or `kind==='flame'` break it into four short arcs (40° each) at the true radius, at most 90 px, same colour, alpha .55, that jump out 15% with the shot and spring back in .25 s.
Check: `view.html?kind=ui&file=hud` with each gun; arcs touch the outer pellet marks on a wall at 8 m.
File: js/ui/hud.js

### [B] The Vortex kills before it is a Vortex
Seen: t3.mjs A, 6 m: direct hit = 102 damage, knocked out at .28 s, by "bullet", force 5; the hole then opens where nobody is left. Time to knock out .15 / .40 / .77 / 1.30 s with one shot at 3 / 8 / 15 / 25 m. The best player with it never sees anybody dragged in.
Cause: js/weapons/Vortex.js `damage:102` is also the direct hit (js/game/combat.js `strike()`).
Fix: in `strike()`: when `p.pull>0`, direct damage `p.damage*.25`, then `burst` as now. Final blast factor from .65 to 1.0 (102 in the middle, 36 at the rim). The way out stays: t5.mjs G, caught at 5 m: a dash gets you out with 0 lost, running does not (54 lost, exactly the same as standing still: let running count, `v.knocked` in `suck()` from .12 to 0 beyond 3.5 m).
Check: t3.mjs A Vortex chest: KO at 1.18 s, kind explode.
File: js/game/combat.js

### [C] "Biggest blast in the game" is not true
Seen: Rocket Launcher card text; blast radius in the weapon files: Rocket 3.4 m, Boom Cannon 3.4 m, Vortex 4 m.
Cause: js/weapons/RocketLauncher.js line 11, `explode:3.4`. Fix: `explode:4` and Vortex stays 4 (hole), text "biggest bang". Or change the text to "straight to the point". Check: read it. File: js/weapons/RocketLauncher.js

KEEP:
1. Direct hits with Rocket and Boom Cannon carry a living toy 17 to 19 m. That is the best thing in this subject.
2. Your own blast never hurts, it launches: Rocket and Cannon 2.9 m standing, 3.65 m with a jump. Sticky, Cluster 2.2 m.
3. Being hit is fair: a normal bot's rocket from full health costs 39, a cannonball 36, and moves you about 4 m; you always get to answer.

NOT SEEN: moving pictures. The picture server did not answer within 4 minutes, so I have no pictures of Boom Cannon, Sticky, Cluster, Banana Blaster, Knives or a firing Minigun (gun-Minigun.jpg in the reel shows the Storm Staff, gun-Longshot.jpg shows the Vortex). Rag doll distances are calculated, not filmed. Sounds were read in the code, not heard. Zombies hordes against these guns, split screen, cards on top of these guns, gamepad rumble: not tested.
