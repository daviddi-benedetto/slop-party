SCORE 6/10 against Halo 3's "The Pit" (10): fights find you fast, starts are fair and nobody gets stuck or out, but the two biggest things in the old yard (ship, west stack) ignore every shot and every wall run, and the old half has nothing that answers.
How measured: Node game with the real boxes and tins (shrine.js added by hand), 10 matches: 5 rivals, seeds 1 to 5, 120 s each; 11 rivals, seeds 11 to 15, 90 s each. Then my own person: 700 real shots from random spots, 90 aimed at the edges, 90 wall-run tries, 28 pad rides, 340 escape runs. Scripts: /tmp/neon16/{m,heat,ab,shoot,walk,pad,fuzz}.mjs. NOTE: nodegame.mjs does not load shrine.js, so without that step bots chase boxes that never pay and the east looks overrun. My first runs had that error and are not used here.

### [A] The ship and the west container wall ignore every shot
Seen: 36 of 36 shots (pistol, rifle, rocket, gumball) straight at the ship hull and the west stack: no mark, no spark, rockets fly through and never explode. Same shots at warehouse and office: 36 of 36 leave a mark. Of 700 random shots, slightly down, 90 (13%) leave nothing: 37 at ship or north rail, 23 west stack, 23 north sea, 6 east, 1 other. `node /tmp/neon16/shoot.mjs`
Cause: js/maps/NeonYard.js: hull `S` and the west `container(...)` row are added with L.add (picture only). What stands there is only `L.block(-10,0,-21.2,30,25,1.2)` and `L.block(-25.5,0,0,3,25,46)`; level.js:103 makes every block of 20 m or more an invisible border, and World.ray skips those.
Fix: put real walls where the pictures are, and move the borders 0.1 m behind them (more would leave a ledge to stand on):
 `L.block(-11.5,0,-21.2,27,5.5,1.2)` (hull, front at z -20.6) and border `L.block(-10,0,-21.3,30,25,1.2)`;
 `for(let i=0;i<4;i++)L.block(-25.6,0,-18+i*12.2,3.2,i===1?3.5:7,12.2)` (front at x -24) and border `L.block(-25.6,0,0,3,25,46)`.
 TESTED in Node with a patched level (/tmp/neon16/patch.mjs, game files untouched): west stack 18 of 18, ship 14 of 18, random shots without a mark 90 -> 45. The 4 misses are the bow (x 2 to 16), which curves away: three turned blocks along it.
Check: shoot.mjs must print 18 of 18 for "ship hull" and "west container stack"; then the climb test for the new edges (not run by me).
File: js/maps/NeonYard.js

### [A] You cannot wall-run on the ship or the west stack
Seen: 18 tries each, three angles and six jump moments: ship east 1 (0.03 s), ship west 0, west stack 0. Control on a canyon container: 18 of 18, up to 1.32 s. The map's own comment promises "hull is a 5 m wall you can run on". A Titanfall player tries the longest wall first and slides off. `node /tmp/neon16/pad.mjs` (last lines)
Cause: js/game/movement.js:162 refuses invisible borders (right), and these two walls ARE borders.
Fix: the same walls as in the finding above. TESTED with the patched level: ship 18 of 18 both ways (up to 1.27 s), west stack 18 of 18 (1.10 s).
Check: pad.mjs, last lines: 15 or more of 18 for ship and west stack.
Open: the warehouse gave 4 of 18 (0.12 s). Moving its border back and making its pillars soft changed nothing, and a lamp stands in my test lane, so I do not know the cause.
File: js/maps/NeonYard.js

### [B] Nothing answers in the old half
Seen: the map has three things to shoot (tug, propeller, fish over the bar) and the weighbridge. All four are at x 32 to 44. West of x 17 is 53% of the floor and has none. The amber container that swings from the crane right over the middle (NeonYard-view3.jpg, top) begs to be shot and does nothing; neither do the pink neon fish and the 7 barrels there.
Cause: NeonYard.js, last line of harbour(): `TOYS=[HT,PT,FT]`; `hang` is only moved by time.
Fix: after quay(...) push two toys. (1) Crane container `{c:(-2,14,0), r:2.4, kick(d,k)}`: adds k*0.9 to a swing speed (spring 2.2, damping .35, at most 14 degrees), clang(220,1), 10 puffs of dust below. (2) Neon fish `{c:(-1,7.1,19.4), r:1.6}`: the pink glow flickers 5 times in .6 s, stays dark for 4 s, sparks, buzz.
Check: fire at both in shoot.mjs and count kicks; one picture before and after.
File: js/maps/NeonYard.js

### [B] The jump pad in the tug hits your head on the deck
Seen: it should throw you 5.6 m up "like a cork". Eight rides through the hold, 4 fail: from the stern at a run your feet reach 0.7 m (holding W) or -0.8 m (letting go), from the bow holding W 1.1 m, running or sprinting. The other 4 reach 3.3 to 3.8 m. `node /tmp/neon16/pad.mjs`
Cause: the hatch is 2.4 m long (z -17.4 to -15), you need 0.25 s to clear the deck, and full air control (movement.js, `T.airAccel`) carries you under its edge first.
Fix: `L.pad(34.5,-2.3,-16.2,5.6,[0,.6])`, and in movement.js multiply air control by .15 while `m.padT<.28` and the pad has `q.tight` (set it on this pad only: `G.level.pads.at(-1).tight` or a sixth argument).
Check: pad.mjs: all 8 tug lines with top over 3.
File: js/game/movement.js, js/maps/NeonYard.js

### [B] You do not know where you are: every corner has the same six colours
Seen: NeonYard-play1, play2, play3, view1, view2, view4: red, teal, navy, amber, cream and green stand mixed in every picture, and every long container has the same number "SLP 4021 7" (three times in view1). In The Pit you name your place after one look. This one is my opinion from pictures, not a measurement.
Cause: NeonYard.js, colours of the put(...) calls: north row teal, coral, amber, navy, cream, teal; south row rust, sage, navy, cream, amber, coral.
Fix: colour by place, one accent each. North (sea side): navy, teal, cream. South (warehouse): coral, rust, amber. Container street: sage, cream, one amber. Tunnel block stays teal and coral. Four serial numbers instead of one.
Check: crop six pictures without signs; somebody else must sort them into north, south, street.
File: js/maps/NeonYard.js

### [B] The west lane is empty with 5 rivals
Seen: x below -17 (a lane 7 m wide, 40 m long, with its own box and pad): 1.1% of everybody's time and 0 of 236 knockouts with 5 rivals; 4.7% and 6 of 215 with 11. Yet 6% (5 rivals) and 18% (11) of all comebacks start there, so you begin with a walk. All else is fine: old yard 36% of time with 5 rivals, 46% with 11.
Cause: one box (-21, 13.4), no tin west of x -1.5, no crossing: nobody has a second reason to go.
Fix: small. Move the tin from (-1,3.5,18.4) to (-21,0,-3). Do NOT move two boxes west: I tried (ab.mjs, 5 matches each): knockouts in the old yard go from 41% to 65%, and one comeback in ten waits over 7.3 s for a fight instead of 5.4 s.
Check: heat.mjs: west lane over 4% with 5 rivals. The tin move itself is untested.
File: js/maps/NeonYard.js

### [C] Cargo hangs in the air over the ship, and some of it stands inside itself
Seen: NeonYard-view2.jpg, top left: a cream container floats in the sky. By the numbers: 4 containers at y 12.6 with an empty 3.5 m gap below, and 4 pairs in exactly the same place.
Cause: NeonYard.js, `[P.coral,P.teal,P.cream,P.navy].forEach(...)`: height `((i*7+k*3)%3)*H*(i<4?1:0)`.
Fix: height `5.6+[0,1,1,1,0,0][i]*H`: nothing floats, no doubles.
Check: print the list: every y 9.1 needs a y 5.6 at the same x and z. Same picture again.
File: js/maps/NeonYard.js

### [C] "TOOT TOOT" reads "TOOT TOO1"
Seen: NeonYard-view3.jpg, blue container: the last T is cut in half.
Cause: NeonYard.js drawStencils: `g.clearRect(470,384,42,128)` wipes the end of the word to clean up after the hazard stripes.
Fix: delete that clearRect; draw the stripes inside `g.save();g.beginPath();g.rect(512,384,512,128);g.clip();…g.restore()`.
Check: view.html of the map, same camera.
File: js/maps/NeonYard.js

### [C] Shots into the sea make no splash
Seen: at the railing east of the dock 16 of 18 shots leave nothing; 23 of 700 random shots end over the north sea.
Cause: the sea is a picture without a floor. Fix: in the map's own bus.on('shot'): if the shot points down and World.ray finds nothing, burst 8 white drops and a ring where it crosses y -2.3 (up to 90 m).
Check: count bursts for 20 shots over the rail. File: js/maps/NeonYard.js

KEEP: (1) A fight finds you: middle value 3.0 to 4.4 s after a start with 5 rivals, 3.0 to 4.8 s with 11 (but one in ten waits over 8 s with 5, over 10 s with 11). (2) Fair starts: 20 of 440 comebacks in anybody's sight, 10 of them with the rival facing you, one closer than 12 m. (3) The dry dock with the tug: about a fifth of all time and 22 to 23% of all knockouts, from above and below; and nobody left the map or fell in 340 runs with and without all move cards.
NOT SEEN: how it feels in the hand, sound, frame rate, split screen, Zombies on this map, whether you see inside walls at corners, my own pictures (asked for two, the queue gave none in time). The longest open line is 67 m (z 12 to 15, end to end), but bots' knockouts happen at 6 to 7 m, so whether a human sniper owns that lane is open. Stood still over 5 s: twice, once each, at (-7.6,-1.5) and on the snack bar counter (43.6,4.2). Corners of the invisible border can be climbed by wall jumps (12 m at 44.7,19.5); it leads nowhere.
