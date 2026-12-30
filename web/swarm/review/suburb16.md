SCORE 6/10 against King's Row (Overwatch). The street is lovely, easy to read and the fight finds you in seconds, but the things you see most (pool, windows, hydrant, cars) do not answer you, and a whole corner stays empty.

Measured without pictures: 10 matches of 120 s (5 and 11 rivals, seeds 11 to 15, Normal), 461 knockouts. Heat map: `/tmp/suburb16/heat.jpg` (both sizes together). Scripts: `/tmp/suburb16/*.mjs`.

### [A] The pool is a picture of a pool
`Seen:` It is the first thing in Suburb-start.jpg: water, a duck, a float. I shot the water: the mark lands on the tiles at y -1.30, nothing happens at the surface (y -0.30). I fell in from 5 m: one ordinary `land`, no splash. I sprinted through it at 13.5 m/s, the full speed on land. The duck and the float have no collision and are not in the list of things that answer (`node /tmp/suburb16/toys2.mjs`).
`Cause:` js/maps/Suburb.js:246-252: water, float and duck are only drawn (`L.live`), never pushed to `TOYS`; no code in the game knows about water except one background sound (js/sfx/ambience.js:102).
`Fix:` (1) Push the duck to `TOYS` (r .5, `c` = its position each picture), kick = hop 2.6 m/s, spin, `squeak`; copy the drain ducks. The float the same without the squeak. (2) In the `shot` listener: if the line crosses y -0.3 inside x -17..-7, z -16.5..-10.5 and `G.world.ray` finds nothing before it, `burst` 10 white-blue puffs going up at 4 m/s, at most 6 bursts a second. (3) In `L.live(water…)`: whoever goes below y -0.35 inside the pool gives 24 drops and a splash sound once; while in it, take the flat speed down towards 8 m/s, and give 3 drops every .25 s when faster than 3 m/s.
`Check:` run toys2.mjs again: top speed in water under 9.5; count `live()` of js/fx/particles.js before and after a shot and a dive, as leak.mjs does.
`File:` js/maps/Suburb.js

### [A] The playground and garage corner is dead
`Seen:` With 5 rivals: playground 1.4% of everybody's time, garage 1.0%, 0 of 188 knockouts in either. With 11: 2.5% and 2.8%, 19 of 273. The nicest toys (swings, slide, car in the garage) stand where nobody goes.
`Cause:` Suburb.js:319: the five weapon circles are north-west, blue roof, drain, shop roof and court. The north-east has only two health tins.
`Fix:` add `L.shrine(32.4,0,-15.6,0);` to line 319. I tried exactly this in a copy (`heatfix.mjs`, seeds 11 to 13, 5 rivals): playground 1.3 -> 5.3% of the time and 0 -> 7 knockouts, garage 0 -> 5; the drain stayed at 10%, knockouts in all 112 -> 114. If a sixth circle is too many weapons, move the drain's instead (not tried).
`Check:` heat.mjs, seeds 11 to 13: playground 4% or more, at least 3 knockouts. Look once that the circle does not touch the swing (x 30.7 to 34.5, z -11.6) or the tree at 33, -18.2, and move the health tin (31.2, -16.6; 1.6 m away) if they overlap: I have not seen it drawn.
`File:` js/maps/Suburb.js

### [A] Windows stop every shot and nothing happens to them
`Seen:` You see a rival through the glass, shoot, and get an ordinary mark in mid-air (toys2.mjs, front window: mark at z 6.00). Of 2,854 pairs of places 3 to 30 m apart that see each other in the picture, 310 (11%) cannot shoot each other, mostly glass (`occl.mjs`; it also counts thin gaps). 41 window openings are written in the map. In a toy street everybody shoots the windows first.
`Cause:` Suburb.js:79: each `'w'` opening gets `L.block(…)`, for good.
`Fix:` make the glass break. `G.world.gate(...)` (js/game/physics.js) is a solid box that can be removed: register one per window instead of `L.block`, draw the panes as one InstancedMesh, on the first `impact` within .3 m `set(false)`, scale that pane to 0, burst 14 pale shards, play the sample `glass`. Bodies may then jump through; panes return after 25 s when nobody is within 3 m. Measure `_regate` first: it rebuilds all closed gates on every change. Cheap version if that costs over 1 ms: keep the block, but crack the pane (decal), shards and glass sound on every hit.
`Check:` occl.mjs, second number under 3% with all panes out; time of one `set(false)` under 1 ms.
`File:` js/maps/Suburb.js

### [B] Leaves hide the shooter from you, but not you from the bots
`Seen:` For 448 of 2,992 pairs of places 3 to 30 m apart with a free line for a shot (15%), the picture shows something in between, not each other: leaves first of all, railings and pickets too. Bots look with the same free line, so they see through it. In 21 of 371 knockouts over 4 m (6%) the victim could not have seen the killer; most at the roundabout tree (0,18) and the tree at (6,24).
`Cause:` Suburb.js:283: trees only have a trunk `L.block(.45*s, 3)`. Suburb.js:15: the crown begins about 2.1 m x s above the ground; eleven of the twelve trees have s .7 to 1.1, so leaves start at 1.5 to 2.4 m, close to eye height (1.42 m).
`Fix:` in `tree()` raise all crown parts by .9 and stretch the trunk by .9, and use no s below .85 in `T`. Then leaves begin at 2.5 m or more: a player on the grass looks under them.
`Check:` occl.mjs: third number under 9%, hidden killers under 3%.
`File:` js/maps/Suburb.js

### [B] Three quarters of the fight happens where nothing answers
`Seen:` Things that react to a shot: scarecrow, 2 swings, 2 basketballs, 8 drain ducks. Their four areas hold 21% of everybody's time with 5 rivals and 23% with 11. I shot hydrant, bus window, TV and parasol: an ordinary mark, nothing else (toys2.mjs). Washing line and ice cream cone: the shot goes straight through them. The roundabout and side street, with 22% of all knockouts, have no answer at all.
`Cause:` `TOYS` in Suburb.js is only filled at the four edges.
`Fix:` four toys in the middle, in this order: (1) hydrant at (7.4,18.2), line 290: a 4 m water jet for 5 s that lifts whoever stands in it like a small pad; (2) bus at (-13,15.6): horn and blinking lamps for 1 s, at most every 2 s; (3) ice cream on the truck (about 15.3,4.3,15.9): wobbles, every tenth hit pink scoops fly; (4) washing (line 311): each cloth is a toy, r .5, swings by the hit.
`Check:` toys.mjs style test: each one changes its state on a hit; areas with an answer hold 50% or more of the time.
`File:` js/maps/Suburb.js

### [B] The Suburb haunts the next map
`Seen:` I built the Suburb, then started Stadium and fired past the place where the scarecrow had stood: 7 straw bits burst out of thin air (`leak.mjs`: particles 0 -> 7, map now Stadium). neon15 warned of this in post 1133; it is still there.
`Cause:` Suburb.js:8 and :9 only ask `TOYS.length`. FrostLine.js:29 and :30 have the same line (read, not run).
`Fix:` start both listeners with `if(!TOYS.length||G.map?.id!=='Suburb'||…)return`.
`Check:` leak.mjs: 0 -> 0. Then a normal Suburb match: the scarecrow still turns.
`File:` js/maps/Suburb.js (and js/maps/FrostLine.js)

### [B] One sandstone wall round everything
`Seen:` Suburb-start.jpg, Suburb-play1.jpg and three of the five views in `.swarm/pics/p1116.jpg` end at the same bare tan block wall, 4.8 to 5 m high. It reads as a fort, not as a garden fence, and in the playground, court and vegetable patch the backdrop is the same, so it does not tell you which corner you are in.
`Cause:` Suburb.js:270-273: one material `fA=S('planks',0xfff0cf,{scale:.62})` for north, west and east.
`Fix:` four fences: vegetable patch `S('woodboard',0x7fae6a)`, playground `S('woodboard',0x79c3cf)`, shop `S('plaster',0xf6c3b4)`, court keeps the brick `fB`; white posts inside every 3.4 m. Split the north box at x 0 and each side box at the road. Collision stays the same.
`Check:` four pictures from the four corners, without a caption: can somebody say which is which?
`File:` js/maps/Suburb.js

KEEP: (1) The fight finds you: half of all starts have their first hit after 3.5 s (5 rivals) and 3.6 s (11), nine of ten within 9 s; only 33 of 446 starts were in a rival's sight, 2 of them under 15 m. (2) It is airtight: 60 runs of 14 s with random jumps, dashes and wall runs from 60 places, never outside, never fell out, never stuck; no bot stood still for 6 s in 10 matches. (3) Seven buildings in seven colours, the round tree and the plank bridge: in Suburb-view1.jpg and Suburb-view4.jpg you know at once where you are. Roofs give no free wins: with a Longshot, pinned on a ridge for 150 s, 6 to 14 knockouts against 11 to 15 walking free (2 runs each).

NOT SEEN: no own pictures, only the reel and older ones. Rooms after the new lamps, painted drain, shop inside, stairs: not judged. Shots were compared as straight lines (8,000 of them); real thrown toys, bouncing or getting stuck in corners, were not tested. Seeing into walls with the camera, sound, frame rate, split screen: not tested. Dead ends: only the "nobody got stuck" runs. The sky looks mauve and grey in Suburb-start.jpg, although the owner asked for blue with white clouds; I did not find the cause.
