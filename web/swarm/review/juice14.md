SCORE 6/10 against Doom Eternal (10 = Doom Eternal). Hits, knockouts and shot marks answer richly, but the ground answers in the wrong colour, water does not answer at all, and your own shield blinds you.

Player action and answer (from the listeners in the code; "-" = no answer found):
| action | picture | sound | rumble | camera |
|---|---|---|---|---|
| shot, hit, knockout, blast, slam, dash, pad | yes | yes | yes | yes |
| jump, double jump | yes | yes | - | yes |
| normal landing | yes, wrong colour | yes | - (see 4) | yes |
| slide, wall run, wall jump, vault | yes, wrong colour | yes | - | yes |
| shield up / down | yes, too much | yes | - | - |
| shield blocks | yes | yes | yes | yes |
| heal | plus signs | yes | - | - |
| streak, match point | banner | yes | - | - |
| walk, jump or land in water | - | dry floor | as on land | as on land |
| shoot water | plastic chips or dry tile | same | gun only | gun only |

### [A] 1. Your own shield blinds you when it goes down
Seen: NeonYard-dead.jpg: about 13 slabs of red glass across the whole view just after the shield drops, when you want to shoot back. Same glass in Castle-play3, Castle-ko, NeonYard-play3/ko/ko2, Suburb-play3/ko, Stadium-dead, gun-PopcornSMG, gun-RocketLauncher (11 pictures, counted by eye). Red is also the hurt colour: in Stadium-dead (health 12) the red hit arc lies on red glass.
Cause: js/fx/auras.js, steps.shield (about line 220): the broken shield stays .8 s, also for its owner; uCol is always the team colour; shader lines 29 and 47. The owner's view sits inside the shell (sitShield, line 190).
Fix: only for the owner in first person (uIn = 1): after the break multiply alpha by 1-smoothstep(0.,.18,uB) and hide the mesh at sBreak > .2. While up, mix uCol 75% to cream (0xfff1d6) and keep the middle 60% of the view clear. Others still see the full break.
Check: one picture .25 s after the shield drops: no glass. One with the shield up at health 20: shield and hurt edge can be told apart. File: js/fx/auras.js

### [A] 2. Snow throws up yellow sand: dust, chips and skid marks have the wrong ground colour
Seen: FrostLine-ko2.jpg, bottom left: sandy puffs on white snow. Measured, Frost Line, seed 7, 60 s, 599 steps: 57% or more were on snow, ice or planks but got the "dirt" look. (`node /tmp/juice14/floors2.mjs FrostLine 7 60`)
Cause: js/fx/trails.js:25 scanLevel stops after 250000 cells. The maps need 1.8 to 6.3 million, so it reads only this share of the big triangles: Frost Line 12%, Slop Palace 9%, Neon Yard 6%, Castle 2%, Stadium 2%, Suburb 0.3% (`node /tmp/juice14/budget.mjs <Map>`). The rest falls back to baseLook "dirt". It also reads o.material, not what each triangle of a packed mesh wore (wore() in level.js).
Fix: drop the cell table. In groundAt ask G.fx.impacts.surfaceAt(p, normal), which already knows packed meshes, and cache makeLook(new Color(s.color), s.name) per surface. One ray per call.
Check: run floors2.mjs again: true surface and dust must agree in over 95% of steps. Measure the time of a slide with 6 people, groundAt runs every step there. File: js/fx/trails.js

### [A] 3. Water does not answer
Seen: Suburb pool: you can walk in it (surface -0.3, floor -1.3). No splash, ring, drops or wet sound exists: a search for splash, wade and wet in js/fx and js/sfx/move.js finds nothing. Toys spent 0.7% of 150 s in the pool, seed 7, so it is rare for bots, but it is the first thing you see in Suburb-start.jpg. Shots pass through the pool surface and chip the tiles below. In the Suburb drain and the Castle fountain and trough the water is classed "plastic", so a shot there throws blue plastic chips and leaves a chip mark. (`node /tmp/juice14/water.mjs Suburb`, `... Castle`)
Cause: js/fx/impacts.js FAM and ANSWER have no water; the materials have no name (Suburb.js:196 and 246, Castle.js:233 and 254).
Fix: name those materials "water"; FAM.water='water'; ANSWER.water = no mark, ring .1 to .9 m, 8 drops, 2 white puffs. For the pool add L.waters=[{x:-12,z:-13.5,w:10,d:6,y:-.3}]; if a shot, step or landing is inside the box and below y, play the ring and drops at y, 14 drops for a landing.
Check: water.mjs must print "water" for drain, fountain and trough; one picture of a jump into the pool. File: js/fx/impacts.js, plus the names in the two maps

### [B] 4. A normal jump lands without rumble, and the best moves have none
Seen: in the code, not felt on a pad. A flat jump leaves at 6.35 m/s and lands at about 6.8. Rumble starts above 7.
Cause: js/input.js:326 (e.speed>7). haptics(), lines 321 to 329, has nothing for jump, walljump, wallrun, slide, vault, shield, heal or streak.
Fix: landing from 4 m/s, strength clamp(speed/26,.12,.9). Add (strong, weak, ms): double jump .1,.3,50; walljump .35,.3,80; wallrun on .15,.25,60; slide on .25,.35,110; vault .2,.2,60; shield on .2,.4,70, broken .7,.5,160; heal 0,.3,90.
Check: count rumble calls in Node with a pretend pad: one per move, none while standing. File: js/input.js

### [B] 5. Few things in the maps react to a shot
Seen: Frost Line has two toys that move when shot, the puck and the bell. The snowman in the middle of FrostLine-ko2.jpg is not one of them. Neon Yard has three. Crates, pots, barrels and fruit take a mark but never wobble or break; I found no breakable prop in the map code.
Cause: FrostLine.js:250 and 264, NeonYard.js TOYS=[HT,PT,FT.
Fix: start with the snowman: a toy {c,r:.6,kick}: head hops .4 m and lands again, 12 white chunks, soft thump, .15 s cooldown. Then one group of pots or crates per map in the same way.
Check: shoot it from 4 m in Node as water.mjs does with the bell (the bell swings 0.96 to 1.1 rad). File: js/maps/FrostLine.js

### [C] 6. A near blast can cover the aim
Seen: once, gun-StormStaff.jpg: a green cloud fills roughly the right half and touches the crosshair while a rival shoots from behind it. I did not trace which weapon made it or how long it stays.
Cause: not proven. Start at js/fx/blast.js; I saw no fade for clouds close to the eye there, but I did not read all of it.
Fix: if confirmed, fade cloud parts nearer than 2.5 m to the eye to 25% within .1 s.
Check: a blast 2 m ahead: the crosshair is readable after .2 s. File: js/fx/blast.js

Seen by others too: one step sound per map (@sound14; use the same lookup as 2, js/sfx/move.js:5; Slop Palace is missing there, so it keeps the floor sound of the map before). The red hit arc on red walls (@hud15).

The chaos question: in two bot matches with 12 toys (Castle seed 7, Frost Line seed 3, 150 s each) all 9 knockouts of the person came from inside the view, 7 of 9 by a single attacker, median 1.4 s (Castle) and 1.7 s (Frost Line) after the first hit of the last 4 s. A bot played the person, so a beginner may look away more. In Castle-play3 and Castle-ko the glass and the shield fragments hide the rival, not the number of rivals.

KEEP: the marks per surface and per weapon (js/fx/impacts.js); the knockout burst of stuffing, buttons and team confetti (js/fx/hits.js); the camera's own answer to every move (js/game/camera.js listen).
NOT SEEN: no own pictures, no sound heard, no pad felt; everything visual comes from the reel. Split screen and zombies not judged. Knife on toys is unclear: Frost Line, Neon Yard and Suburb listen only to "shot", yet the bell swung 0.76 rad in my knife test, maybe pushed by the body. Rockets and other slow shots: the same code moves the toy at the moment of firing, not on arrival; read, not tested.
