# frost17, js/maps/FrostLine.js
frost16#1 DONE 16 window openings now hold real glass you can see through; a shot, blast, blade or body breaks the pane, teeth stay in the frame, whole again after 20 s (glass.mjs: 2 panes for one shot through the house, 0 for a shot at the wall, 0 broken after 21 s). Pairs "he sees you, you see nothing": 14.2 -> 6.4 % (target was 4; the rest is mostly flag cloth, slalom gates and cabins of the lift, which move or bend)
frost16#2 DONE both ghost walls and the 1 cm crate deleted: the run along z 11 ends at -20.6 (was -18.4)
frost16#3 DONE branches are solid (2.25 x scale), no pine can be stood in; impacts shake snow off
frost16#4 DONE goal{pos,a}, notice with the scorer's name, full health, confetti from both posts, third goal = the snowman's hat until the next knockout (toys.mjs: 3 goals, 3 right notices). The line in results.js is not mine
frost16#5 DONE rope hoop (dash ready again), painted 10/15/20 metres, measured jump, health before the lip, and my own idea: a jump pad in the yard that throws you to the top of the jump. HALF against the check: presence 0.43 -> 0.93 %, wanted 2
frost16#6 DONE health at the hearth, box upstairs: knockouts in the chalet 1.8 -> 7 to 10 %
frost16#7 DONE snowmen (hat, then head, back after 25 s), icicles (up to 6 fall, 25 damage, credited), gondolas swing .34 rad, lamps, fire barrel; NEW toy: the five slalom gates bend, all five in order load the dash and are timed (slalom.mjs)
frost16#8 DONE gables closed: hall gable 109 -> 0 places, attic 61 -> 2
frost16#9 DONE wall follows the slope, all five lines free
frost16#10 DONE post with snow cap at the seam (seen in a picture), long wall wavy in height with two snow ledges (seen in a picture; snow of the hill poked through it as white slivers at 5 to 5.3 m, lowered, slivers 26 -> 0 in a ray map, no new picture)
frost16#11 DONE three boxes, shots over plough and tail are free
juice14#5 DONE snowmen
suburb16#6 DONE for FrostLine.js: 4 shots and 4 blasts at old toys in Stadium = 0 particles
Checks: 677 wild runs on the version with pad and gates 0 stuck 0 outside (plus 1,150 just before them); 9 matches with 5 rivals 0 errors; Zombies on this map 60 s 0 errors; map tick .13 ms
UNSEEN: my one request with the real game got no answer in 5 minutes, so nobody has SEEN broken panes with teeth, the flying hat, falling icicles, bent gates, the scorer with the hat, or heard the new sounds. Script ready: node /tmp/frost17/real.mjs
NEW: [C] js/maps/FrostLine.js: knockouts per minute with 5 rivals went 13.9 -> about 24; other files changed too since then, so the cause is not proven: worth a look by whoever owns the pace
