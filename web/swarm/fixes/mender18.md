# mender18, loose ends
brain.js:93 DONE z.fall=(z.fall||0)+…: a guest that dies in the air without z.fall lands at y 0.00 (before: not a number)
bump by a rival DONE easy and normal 0 health, still pushed 3.2 m/s; hard 14.3 health as before
bump tickets DONE 5 bumps into one guest pay 10 tickets once (before: every time)
sound14#6 (rest) DONE rocket, cannonball, fireball, goo, cluster and vortex swell exactly as long as they fly, +4 to +8 dB against a rifle at 10 m, in front and behind; a rocket 12 degrees beside you and a rifle stay silent
bigguns#6 (rest) DONE goo on a wall or floor: new event fuse{a,def,fuse,pos}, beeps until the blast
sound14#4 (rest) DONE the growl of the zombie at your own neck keeps its edge (no dulling when it has a seat)
magic14#7 (rest) DONE others see the staff swing, over the top or across. LOOKED AT: view.html?kind=obj&file=game/puppet.js&fn=sheet&arg=stand-StormStaff,strike-StormStaff-.3 (new pose "strike-<weapon>-<0..1>" in sheet())
physics.js:108 DONE S.low is written again; in a 1.45 m tunnel a body that lets go of duck stays low. No difference to before measured, only that it runs
zlate14#6 (rest) DONE traps half price while a boss lives (1000 → 500, 1250 → 650), full price when it is gone
5.3 s after a night DONE by finale17 (results.js). My own second skip in downs.js is out again: a hammering finger would have triggered it. Checked: without a press 5.02 s, fire held all the time or one press after 1.8 s also 5.02 s. The press itself needs a browser, not tested by me
tests DONE cards.mjs 75 of 75 · zombies.mjs --smoke 6 of 6 maps, knows gifts · matches.mjs is new and needs no browser: 28 of 28 (six maps; normal with 1 and 2, hard with 4 and 6 people)
tests HALF stuck.mjs: Castle, NeonYard (1 person), Suburb (4) fine; FrostLine (4) failed with seed 1, fine with seeds 2 and 3, see NEW. Stadium and SlopPalace (1 person, 5 rounds) fine
tests NO sofa.mjs: it starts its own browser, which is forbidden here; split screen rules ran through matches.mjs instead
NEW: [B] js/game/zombies/kinds/boss.js: while he RUNS the boss has no way out when he is jammed (the hop for b.stuck>2.2 is only in walk()). FrostLine, 4 people, seed 1, round 5: 4.7 s pushing at 17.1,0,-9.6 with the person 7.4 m away. Same hop in run() would do. Nobody has this file in this wave
NEW: [C] js/maps/FrostLine.js or js/game/zombies/spots.js: 6 % come out of the ground in plain sight with 4 people and seed 1, 5 % and 4 % with seeds 2 and 3 (limit 5 %)
UNSEEN: nobody has HEARD the incoming sounds, the beeps on walls or the growl; only measured. The staff strike in a real fight and from first person. The half price text on the real screen. The other old tests that start a browser (climb, late, leak, slide, …).
