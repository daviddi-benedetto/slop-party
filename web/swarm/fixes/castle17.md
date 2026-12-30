# castle17: Castle (js/maps/Castle.js)
castle16#1 DONE the wall goes on under the gate: 14 walks out of the moat, before 7 fell out of the world, now 0; 12,000 wild runs, 0 escapes
castle16#2 DONE the dummy is the third knight (1.07 turns per pistol shot); the well bucket swings 3.1 s; fruit, pots and bread burst; all shields ring; the fountain bear spits. New: banners flap off the wall when shot, and a bell on the east walk rings when you shoot it or jump into it (.39 rad)
castle16#3 DONE siege screen with a slot on the planks, two heraldry boards in the lists: map median 24 to 19-21% (two runs), the planks 54 to 34-35%, from over 30 m 19 to 8-15%. The corner (-20,4,20) still sees 46-51%
castle16#5 HALF health on both walks, start turned, a sixth mystery box on the west walk (8 of 70 boxes taken), the bell on the east one: rivals are there 0.9% of the time (before 0.6), the note wanted 1.5%
castle16#6 DONE L.waters is written (moat, fountain, well, lake); wade fires in the moat. Splash sound and drops belong to others, not heard by me
castle16#7 DONE L.lawn is written: a rocket and gumballs over the wall end on the hills. No shot of mine came down in the lake, so the splash there is unproven
bots14#6 HALF arch shoulders, breach edge, thrones, stall counter, fountain bowl and hedge balls stop bullets now: vis3 seeds 3 and 4 together 13 of 415 bursts (3.1%), old version 23 of 371 (6.2%). Seed 3 alone 4 of 203, the note wanted 3. What is left are single spots: fruit on the stalls, caps of the boards, daisies
light14#2 DONE hemi light, bluer than proposed (6aa4ff / 8398bc, k 1.08): shaded stone yellow 11 to 7.0-7.7, L 43-44, not lilac
NEW: [A] js/maps/Castle.js: whoever got between a stall counter and its awning could not move at all (2 of 5,000 wild runs, 48 of 48 tries when placed there). Fixed: you slide off in under 1 s, 0 of 3,000 runs after it
NEW: [C] js/maps/Castle.js: awnings throw back whoever falls on them faster than 6 m/s (fall from 7 m, thrown to 5.65 m)
NEW: [C] js/maps/Castle.js: the bell costs one draw call when quiet, the well bucket gave one back
CHECKS: 5 matches with 5 rivals, 267 knockouts, 0 stuck, 0 errors, nobody respawned in anybody's sight
UNSEEN: the real game with all this (my one request ran out of time after 135 s); the box on the west walk, a flapping banner and the spitting bear in motion; every new sound; night, split screen
