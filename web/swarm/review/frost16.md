SCORE 6/10 for Frost Line against Lockout (Halo 2, the snow station every arena is measured by): the layout, the flow and the light are close to it (no dead district, fights find you in 3 s, nobody comes back in plain sight), but the solid world and the drawn world disagree in too many places, and almost nothing in this toy village answers when you shoot it.

How it was tested: 10 matches of 3 minutes in Node (5 x 5 rivals, 5 x 7 rivals, seeds 1 to 5: 693 knockouts, 680 returns), 359 runs of a person who bumps into everything, 33,000 test rays and 7,297 pairs of places, drawn triangles against collision. Scripts: /tmp/frost16/heat.mjs, an.py, see.mjs, hits.mjs, walk.mjs, mini.mjs.

### [A] The lit windows are holes: you are shot through closed curtains
Seen: chalet and cabin windows look shut and glowing (FrostLine-play2.jpg, three of them in view), but their openings are empty in the collision. A person who jumps at the west window of the chalet (z -5.4) flies right through the picture of glass, twice out of twice (hits.mjs, seeds 11 and 12); once out of the opposite window too, at 18 m/s. No glass breaks, no sound. Rivals look and shoot through them. Over the whole map, of 7,297 pairs of standing places 5 to 30 m apart where a rival has a free line, a person sees nothing at all of the other one in 998 (13.7%); the biggest groups are exactly the chalet and cabin walls (12,2 · 12,-6 · 22,-6 · 20,4 · 30,4 · 28,4), then the pines (next finding).
Cause: js/maps/FrostLine.js:142 to 146 and 209 leave openings [centre, 1.5 wide, 1 to 2.4 high] in `wall(...)`; lines 144 to 151 and 209 put `win(...)` in the same places; line 293 to 296 draws every window with an opaque slab (WARM) and two lit panes. Fix, small: give `win` a fifth value `open`; set it for every window that sits in an opening (all of chalet and cabin; NOT the hall and NOT the attic window at 11.98,8.15); draw these from a second list with the same frame, shutters and snowy sill but without the WARM slab, the two LIT panes and the cross bars. Fix, triple A (do this one if there is time): keep the panes as `L.live` meshes, one per open window; a 'shot' line or a body passing within .8 m hides the pane, throws 14 shards (`burst`, kind 'shard', cream and amber) and plays a glass sound; the pane is back after 20 s.
Check: `node /tmp/frost16/see.mjs` (last lines): under 4% of pairs, no group at the house walls. Picture from 9.5,5,-3 toward 12,5,0: you can see into the room.
File: js/maps/FrostLine.js

### [A] An invisible wall in the ice cave, right behind the south entrance
Seen: run from the square into the cave at z 11 and you stop dead at x -18.5 with speed 0; there is nothing there. Shots stop in the air at -18.8 too. At z 9.2 the same run goes on to the far wall (-20.7). Tested twice, seeds 11 and 12. It is 2.5 m long and 1.4 m high, in the corridor that takes 9% of all knockouts of the map. A second one, a post 10 cm wide and 1.25 m high, stands at -20.4, 3.6 and pushes you half a metre aside.
Cause: js/maps/FrostLine.js:178 `logs(-18.8,11,0,0)` = a pile of zero logs, but `L.block(x,y,z,n*.5,1.4,2.5)` still builds a wall of width 0; line 176 `fort(-20.4,3.6,0.1,0)` does the same with a fort of zero bricks.
Fix: delete both calls. (Line 268 `crate(29.3,3.5,-10.4,.01,0)` is a 1 cm crate: delete it too.) If cover is wanted there, use real ice: a pile of 3 cubes like `cube()` of line 242 at -20.3,11.
Check: hits.mjs, line "cave, walking west along z 11" ends at x -20.7. File: js/maps/FrostLine.js

### [A] Pines: a rival stands in the branches, sees you, and you see a tree
Seen: only a post of 90 cm is solid, the branches are up to 3.2 m wide. Put somebody against the trunk of 8 different pines: each has a free line to 13 to 100 of 900 places on the map and is drawn-over from every single one of them (seen from 0). It happens in real matches: in two matches of 4 minutes 29 of 318 and 26 of 270 bullet hits from over 3 m (9%) came from somebody of whom the victim could see nothing at that moment; the pines are the largest single group (4 and 5). Against people it is the best cheat spot of the map.
Cause: js/maps/FrostLine.js:289, last part: `for(const p of inside)L.block(p[0],p[1],p[2],.9,4,.9)`; rivals look with `G.world.los`, which knows only the collision (js/game/bot.js:45).
Fix: add behind it, with s=p[4]: `L.block(p[0],p[1]+.9,p[2],2.1*s,1.9*s,2.1*s)`. Bodies and sight stop at the branches, the corners stay inside the drawn cone. And let a shot into a pine shake snow off: on 'impact' within 1.8 m of a pine, 8 white puffs that fall.
Check: hits.mjs, lines "pine ...": the place is no longer free to stand in, or "seen from" is close to "can shoot". Watch walk.mjs afterwards for wedged people (now 0). File: js/maps/FrostLine.js

### [A] A goal on the ice and nobody says a word
Seen: the puck, the two goals and the scoreboard are the best idea of the map. Put it in: a bell, some confetti, the board counts. Nobody learns WHO scored, there is no line, no cheer, no reward, and the results never mention it. This is the exact opposite of "the game recognizes what the player does".
Cause: js/maps/FrostLine.js:255 emits `bus.emit('goal',{pos})`; I searched all of js/: no file listens to it, and nobody remembers who touched the puck last.
Fix: `kick(d,k,a)` stores `this.by=a||this.by` (the 'shot' handler of line 29 passes `e.a`, the explode handler `e.a`, the loop over actors that push the puck passes `a`). On a goal: `bus.emit('goal',{pos:c.clone(),a:t.by})`, then `bus.emit('notice',{text:'GOAL!',sub:t.by.isMe?'The crowd of two pines goes wild':t.by.name+' scores',color:'#ffb52e'})`, full health for the scorer, 1.5 s of confetti cannon from both goal posts. Third goal of the same person in a match: 'HAT TRICK' and a snowman hat that stays on until the next knockout.
Check: in Node set the puck's speed toward a goal, count 'notice' = 1 with the right name. File: js/maps/FrostLine.js (one award line in js/ui/results.js if there is time)

### [B] The ski jump: the best ride of the map, and nobody takes it
Seen: 3 of 693 knockouts (0.4%) happen on it, although it is 70 square metres in the middle of the south side. It works beautifully: running off it you fly 0.9 s and land 13 m out on the ice, sliding 1.05 s and 20 m, top speed about 20 m/s (mini.mjs). But nothing calls you up there and nothing happens when you do it.
Cause: js/maps/FrostLine.js:315 and 316: five box places and five health places, none of them on the jump or in its line of flight.
Fix: (1) `L.health(5,2.05,29.7)` in the dip just before the lip; rivals go for health, so they will jump too. (2) A hoop of red and cream rope over the ice, centre 13.5, 4.8, 29.7, inner radius 1.7, facing x: all three of my flights (run, slide, jump at the lip) pass through it. Whoever flies through: bell(784), ring of snow stars, dash ready again at once, and a small notice "Clean jump 17 m". (3) Three flags where people land, so the distance means something.
Check: heat.mjs with seeds 1 to 5, then an.py: over 2% of presence in row z 28, x -8 to 4. File: js/maps/FrostLine.js

### [B] The chalet, the prettiest house of the game, is empty
Seen: 8 of 693 knockouts (1.2%) inside its two floors, 3 more on terrace and attic, while the hall has 25, the little cabin 13, and the snow outside its doors has the thickest cluster of the map. People run round it.
Cause: same lines 315 and 316: no box, no health, no pad inside. The hearth, the bar and the beds are scenery; there is no reason to go in.
Fix: move the health from the open snow at 18.2,0,-14.8 to the rug in front of the hearth (`L.health(17.6,0,-2)`) and add a sixth box place on the upper floor (`L.shrine(17,3.5,-1)`). Then both floors have a prize and three doors each.
Check: an.py: inside the chalet over 4% of knockouts. File: js/maps/FrostLine.js

### [B] 60 by 52 metres of toys, and two of them answer
Seen (code, whole file): the only things that react are the puck and the bell (list TOYS). The four snowmen, the icicles along every roof edge (one every half metre), the lamps, the gondolas that hang right in the fight (FrostLine-play3.jpg, a red cabin fills the picture and shots go through it), the cable, the parasol, the skis, the fire in the barrel: nothing. Snowmen beg to be shot.
Cause: js/maps/FrostLine.js:183 and 64/297: `L.scatter`, baked for ever; gondolas have no collision and no listener.
Fix, in this order: (1) snowmen: 4 `L.live` groups in TOYS; first hit = the hat flies off, second = the head pops into snowballs, 25 s later it builds itself again. (2) Icicles: on 'shot' or 'explode' within .6 m of an eave, hide 3 to 6 of them, let them drop, 25 damage and a ping to whoever stands below, credited to the shooter. (3) Gondolas: a line test in the 'shot' handler: a clank and a swing of .3 rad that dies away in 2 s.
Check: shoot each kind once, something moves and something sounds. File: js/maps/FrostLine.js

### [B] You can stand inside the gables
Seen: the bumping person got on top of the hall's back wall (9.6 m high, z -19.8) in hundreds of samples, and into the chalet's attic (y 8). Both triangles are drawn but not solid. From the hall gable your eyes have a free line to 109 of 900 places and are covered by drawn wood from all of them (part of the belly sticks out); from the attic's ends 46 and 61, seen from 0.
Cause: js/maps/FrostLine.js:113 and 152: gable triangles without collision; the attic has one block, 3.4 m wide, on the west side only.
Fix: close them with three stacked blocks each. Hall, z -19.8 and z -9.25, thickness .3: `L.block(-3,9.6,z,14,1.3,.3)`, `(-3,10.9,z,8,1.3,.3)`, `(-3,12.2,z,3,1.2,.3)`. Chalet, x 12.15 and 22.85: `(x,7,1.5,.3,1.1,5)`, `(x,8.1,1.5,.3,1,2.6)`.
Check: walk.mjs: "HIGH GROUND" no longer lists -10,10,-20 and 12,8,2. File: js/maps/FrostLine.js

### [B] Shots stop in the air over the ski jump's side
Seen: standing on the jump at x -4, -2.5 and 1 and shooting level toward the village, the shot ends after 1.7 m in nothing (hits.mjs, "off the ski jump sideways"). You cannot hop off there either.
Cause: js/maps/FrostLine.js:272 `L.block(-5,0,27.25,6,7.4,.2);L.block(-.2,0,27.25,3.6,5.4,.2)`: two flat-topped walls behind a sloping board; the air above the board is up to 2.9 m high and solid.
Fix: six blocks of 1.6 m that follow the slope: for i 0..5, x=-7.2+i*1.6, height `2+(5-x)*5/13+.35`.
Check: the same lines say "free". File: js/maps/FrostLine.js

### [C] The new east side is a wallpaper, and one seam shows it
Seen: FrostLine-back.jpg, right third: cut stone blocks meet round field stones in one straight vertical line from the snow to the top, two scales, two patterns, no post. FrostLine-view1.jpg, right half: the rock at x 37 is one flat sheet 5.8 m high and 41 m long with one big giraffe pattern. The icefall next door shows how it should look.
Cause: js/maps/FrostLine.js:191 and 192 meet at x 23; line 194 `cliff(37,32,37,-9,0,5.8,{amp:.4})`.
Fix: a timber post with snow cap at 23,0,-20 (`rb(1,5.6,1,.1)` DARK) and one more pine in front; amp 1.1 for the long wall (its collision is the border at x 37, so keep the bulge under .9 or move three boulders of line 260 along it), height as a wave 5 to 7.5 m, two snow ledges.
Check: one picture from 19.5,1.6,-12.5 toward 24,2,-19 and view1 again. File: js/maps/FrostLine.js

### [C] The groomer is a bigger box than it looks
Seen: over the plough (drawn up to 1.4 m) and over the tail, the air is solid up to 2.1 m; 3 to 4% of all shots across it from eye height end in nothing (137 of 3,226 and 99 of 3,215). The plough itself sticks out of its box, so the camera can push into it: FrostLine-ko2.jpg, a big flat brown polygon.
Cause: js/maps/FrostLine.js:172, `L.block(-1.5,0,3,3.4,2.1,5.6,.62)`.
Fix: three boxes in its own frame (local z to the world: x -1.5+z*.581, z 3+z*.814): tracks 3.3 x 1.25 x 4.7 at z 0; cabin and engine 2.5 x 2 x 3.3 at z .35; plough 3.7 x 1.4 x .6 at z -2.95. Keep the roof block. Check: mini.mjs, last line, "by air only" under 20. File: js/maps/FrostLine.js

KEEP:
1. The flow: first hit 3.3 s after you come back (9 of 10 within 8.2 s), only 1.3% of 680 returns in anybody's sight, 0.3% within 15 m. Old and new part share the knockouts 58 to 42. Half of all knockouts within 9.2 m, 9% over 20 m, 2% over 30 m: no sniper map. Killers above and below are even, 15% each.
2. The body never gets stuck and never gets out: 359 wild runs of up to 25 s from all 26 starts with dashes, jumps and slides, and 721 more with a jetpack: 0 escapes, 0 falls, 0 wedged.
3. The ice, the jump's flight curve and the evening light with warm windows against blue snow. Clock hall, red chalet, groomer, icefall: you always know where you are.

NOT SEEN: 11 rivals (a match holds 8 toys at most, js/game/match.js:38, so I played 5 and 7). My own picture of the valley did not come back within 200 s, so cave, cabin inside, shelf and glacier top are judged by numbers only, not by eye; also whether you can look OUT from inside a pine or a gable. Sound.  Zombies on this map.
