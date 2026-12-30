SCORE 5/10 against Eichenwalde (Overwatch, the best castle in a shooter): it is as pretty, it finds you a fight in 3 seconds and has better vertical routes, but you can walk out of the world under its main gate, the old yard answers nothing you do, and it is the most open of the five maps measured.
How measured: own scripts in /tmp/castle16 (Node game). heat.mjs: 6 matches with 5 rivals (seeds 1 to 6) and 2 with 11 (seeds 11, 12; the 1st of each run is endless, 420 s), 592 knockouts. Fewer than the 10 matches asked per size: the machine was full.

### [A] Walk out of the moat under the main gate and you fall out of the world
Seen: stand in the moat under the drawbridge, walk toward the castle: no wall, you slide under the yard and drop. In a real round (pads.mjs): walking, no sprint, from (0,-2.1,22.6) facing north = knocked out by "fall" after 1.4 s. 8 of 8 starts from x = -3 to 3 fall, all others stop at the wall (verify.mjs). Rivals never do it (0 falls in 592 knockouts), so only people get this. The moat is where you go to hide, 4 to 8% of all time.
Cause: js/maps/Castle.js:73 to 75 (`south side: the gate stands open`): the wall is built for x -23..-16, -12..-3 and 3..23; the gate itself gets only `L.floor(0,0,(Z+OZ)/2,6,OZ-Z,cobble)`, 0.5 m thick. Below it (y -3 to -0.5) is nothing, and the moat floor is at -2.2.
Fix: on the line with that L.floor add `L.box(0,-3,(Z+OZ)/2,6,2.5,OZ-Z,stone,{r:0});`
Check: done in Node with the same block as `G.world.gate(0,-3,18.25,6,2.5,3.5)`: 5 of 5 runs stop at z 20.4 (last.mjs). Then look once from the moat at the gate (no picture of mine came through the queue).
File: js/maps/Castle.js

### [A] The old yard answers nothing: the training dummy is a statue
Seen: rivals and people spend 56% of the time (5 rivals) in the old yard and 0 props there react to a shot. The dummy with a bullseye on its chest at (16.4,0,-5.4) stands still; the well bucket, the fruit and the pots too. In the new yard the straw knights spin and squeak and the archery targets ring. This is also the clearest seam between old and new.
Cause: js/maps/Castle.js: only three `toys.push` (lines 264 targets, 273 knights, 280 catapult), all at z > 25. The dummy (line 175) is a plain L.add.
Fix: make the dummy the third knight: delete line 175, add `[16.4,-5.4,.4]` to P (line 269), `moving(g,2)` -> `moving(g,3)`, and `i<2` -> `i<3` in that toy's step(). Second, the well (line 163): keep a value `sw=0`; `toys.push({hit(p,k){if(Math.hypot(p.x,p.z-8.8)<1.7+k&&p.y<4){sw=Math.min(1.2,sw+(k?.9:.35));sound({x:0,y:1.5,z:8.8},v=>v.thump(.4,170,.1).tone({f:620,t:.5,g:.2}))}},step(dt){sw*=Math.exp(-dt*1.2)}})` and add `Math.sin(t*6)*sw` to the bucket's rotation.z.
Check: shoot the dummy: it turns at least one full round and squeaks; shoot the well: the bucket swings for about 2 s.
File: js/maps/Castle.js

### [B] The most open map: from the south-west wall you see half of everything
Seen: 350 random standing places, how many of the others can you see (see.mjs, same seed): Castle median 24%, Stadium 16, FrostLine 17, Suburb 14, NeonYard 12. Best perch: the planks over the breach (-15,4,18) sees 54% of the map, 19% from over 30 m; (-20,4,20) sees 49%. The longest line there is about 50 m. Honest limit: rivals do not use it (median knockout 9 m, only 11 of all from over 30 m), a person with the Longshot will.
Cause: js/maps/Castle.js:81 the outer edge above the breach (x -16.3 to -11.7, planks on line 76) has no parapet, and the lists (z 33 to 39) have only a 1.15 m barrier.
Fix: a wooden siege screen on the outer edge of the planks: 4.7 wide, 2.6 high, 0.3 thick at (-14,4,19.9) with a 0.5 x 0.4 m shooting slot at eye height; and two painted heraldry boards on posts in the lists, 6 x 3 x 0.4 at (-9,0,33.4) and (9,0,37.6).
Check: tried with solid boxes (cover.mjs): the perch falls from 54% to 34% (from over 30 m: 19 to 11), map median 24 to 21. Rerun see.mjs and stuck.mjs afterwards; the shape of the boards near the knights at (-13.9,35.3) and (14.2,35.8) needs a look.
File: js/maps/Castle.js

### [B] A Vortex shot at your own feet sends you 140 m into the sky
Seen: 11 rivals, seed 11, t = 260.7 s: Finn (Vortex with Shrapnel, Overdrive, Rampage and more) sets off 14 of its own small blasts within two steps near (18,0,11), leaves at 61.7 m/s upward and reaches y 141.7: over 4 s of rise alone. The same seed gives it every time (three runs); seen in one match only. In the 5-rival matches the highest was 23.6 m. The invisible borders stop at about 85 m, so somebody this high could also drift out of the map (not seen).
Cause: js/game/combat.js:132, explode(), the branch `if(v===a)` (rocket jump): every own blast ADDS its full lift to vel.y, without a limit.
Fix: in that branch after the vel.y line: `if(v.vel.y>19)v.vel.y=19;` (19 m/s is about 11 m high, like our highest jump pads), and cap the sideways speed at 30 as shove() does.
Check: `node /tmp/castle16/high.mjs` prints nothing; one rocket jump feels as before.
File: js/game/combat.js

### [B] The walks on top of the new yard's side walls are empty
Seen: 0.4% of all time and 0 knockouts there, in both counts of rivals (the market: 18 to 20% and 116). Two of 24 starts put you up there anyway; at (-24.5,4,37) 47% of your first view is a wall closer than 3 m. Archery corner 1%, royal stand 1.4 to 2%.
Cause: js/maps/Castle.js:291 and 292: all five mystery boxes and all but two health tins are elsewhere; the walk has no goal. The start is on line 295.
Fix: move `L.health(19,0,43.6)` to `L.health(24.5,W,33)`, add `L.health(-24.5,W,43.5)`, and turn the start to look into the yard: `look(-24.5,W,37,0,34)` -> `look(-24.2,W,41,-6,30)`.
Check: rerun heat.mjs 5: the walks should pass 1.5% of the time.
File: js/maps/Castle.js

### [B] Wading through the moat is silent and dry
Seen: 4.5 to 7.9% of the time is spent in ankle-deep water (24 knockouts there with 11 rivals) and nothing splashes, sounds or ripples. No word for water in js/sfx/move.js, js/game/movement.js or the footstep effects.
Cause: missing. The water is a plane at y -1.98 over the floor at -2.2 (js/maps/Castle.js:318).
Fix: in Castle.js, in the last L.tick: for every living actor with x -7.5..13, z 20..25, y < -1.9, onGround and speed > 3: every 0.28 s `sound(a.pos,v=>v.noise({type:'bandpass',f:1400,t:.12,g:.35}))` and a burst of 5 pale blue drops (colors [0x9fe0ea,0xffffff], size .09, speed 2.5, gravity 12, life .4). When falling in faster than 6 m/s: 16 drops and a louder, lower noise.
Check: run through the moat: one splash per step, none on the ramps.
File: js/maps/Castle.js

### [C] What you throw over the wall falls through the lawn
Seen: 2,201 toys from 12 weapons thrown from random places (toys.mjs): none went through a wall in a way I could prove; 20 left over the parapet and passed through the painted hills and the outer moat without a sound.
Cause: js/maps/Castle.js:314 and on, the country outside has no collision.
Fix: leave the collision. For a projectile below y -1 with |x| > 27 or z > 49 or z < -21: end it with a small splash or grass puff.
Check: throw a Gumball over the south wall: it ends in a puff.
File: js/maps/Castle.js or js/game/combat.js

KEEP: (1) How fast it finds you a fight: first hit given or taken after 3.4 s (median), 7.4 s for 9 of 10. Never empty. (2) The starts: 1 of 336 with 5 rivals and 6 of 243 with 11 put you in front of somebody's eyes. (3) The keep: six jump pads that all land well, hold forward and you go through the window, let go and you land on the roof; keep, blue spires and red banners tell you where you are from everywhere in the pictures.
NOT SEEN: the hole in a picture (the queue took over 4 minutes twice), a full set of 10 matches per size, 11 rivals from the menu (it stops at 7), colour and mood of the new yard close up (the reel has almost only the old yard), touch and gamepad, zombies on this map. 500 random runs with jumps and dashes found no spot to get stuck; one rival stood 5.3 s at the anvil (-15.6,0,38.4), seen once. A median life lasts 7.7 s with 5 rivals: I did not compare it with other maps.
