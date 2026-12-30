# suburb17: js/maps/Suburb.js
light14#4 DONE (map half) sun el 46, colour 0xffeccb, fog and horizon to match; sky.js has its own blue row. Seen in /tmp/suburb17/q_*.jpg: clear blue, white clouds. Lab distance to Castle not measured
moves14#5 DONE (map half) G.level.waters = pool + stream in the drain; pool 9.4 m/s (was 13.5), dive = splash + wade
suburb16#1 DONE duck and float are toys (hop, spin, slide, come back; the duck squeaks), bullets splash at the surface
suburb16#2 HALF sixth circle at (32.4,-15.6), tin moved to (30.6,-19). 3 matches x 240 s: playground 2.8% of the time (was 1.4, goal 4), 5 knockouts (was 0); garage 3.5%, 16 knockouts
suburb16#3 DONE 27 of 27 windows of open houses break, 24 have a free line behind (3 have furniture or a wall there), 18 can be jumped through with a plain sprint jump; back after 25 s, not while somebody is within 3 m. About 1 ms each; all panes are looked up once in the first tick. occl.mjs with panes out: 250 of 2,986 (8%) still stop, goal was 3%: mostly balusters upstairs, they stay solid
suburb16#4 HALF trees .9 higher, hedges now drawn at the height that stops a bullet (1.3 m), scarecrow and mailboxes solid: 15% -> 9.9% (goal 9), hidden killers 17 of 368 = 4.6% (was 6, goal 3; old knockout spots replayed on the new map)
suburb16#5 DONE 2 hydrants (lift to 5.6 m), bus, truck tune, 3 cars, ice cream, washing, TV, 2 mailboxes, closed neighbours at their windows
suburb16#6 DONE on the Suburb side: leak.mjs 0 -> 0. FrostLine not checked
suburb16#7 DONE four fences: green boards, blue boards, pink plaster, brick (seen)
wishes14#2 DONE by js/ui/menu.js:9 (Suburb starts with 7 rivals); fair.mjs not run again
EXTRA baskets send goal{pos,a} (2 of 2 in a test), sixth health tin in the drain (-3.4,-3,12.9): drain .6% -> 3.2% of the time (shorter runs, 160 s, so a hint, not a proof)
FOUND AND FIXED a real trap: on top of the bookshelves downstairs (2.1 m, ceiling 3.2) you could not move at all ((12.53,2.13,-3.5) and (-11.5,2.1,2.6), seen by wild seed 15 and by one match). Invisible block over 4 shelves (houses A, B, C, D)
TESTS before that fix: 1,000 wild runs (750 with all windows out) 0 stuck, 0 out, then 60 more: 1 stuck (the shelf). After it only 120 runs: 0 stuck, 0 out. Matches with 5 rivals: 3 x 240 s, 1 x 120 s, 0 errors, all before the shelf fix. Zombies 70 s, 0 errors
SEEN in the real game (/tmp/suburb17/b_*.jpg): mail flying, scoops flying, water jet, circle in the playground clear of swing and tree, blue sky
NEW: [C] js/game/bot.js: rivals chase far more and fetch few weapons: 8 circle visits in 160 s with 5 rivals, so corners with circles stay quiet
UNSEEN: the thicker water jet as last edited, a match after the shelf fix, all sounds, glass shards close up
