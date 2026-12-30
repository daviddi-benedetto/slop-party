FINAL
Average of 29 areas: 5.72 before, 5.93 now.
What this rests on: Node runs of today and /tmp/reel7 (taken after wave 12, before this wave). UNSEEN: I have no real-game picture of my own. My three tries waited 5 and 10 minutes in the queue and were cut off. An area I did not test keeps its score.

| area | before | now | why |
|---|---|---|---|
| balance14 | 6 | 5 | The War Hammer runs at you from 18 m and wins 72 of 72 duels against normal rivals and 45 of 48 against hard ones, in 1.1 to 1.3 s, whatever gun they hold. Vortex has the most knockouts in Castle and Suburb (one match each) |
| bigguns | 6 | 7 | Tested: Shawty throws a toy 11 m (was 4), Gumball 8, Vortex 22. Still 12 guns at 2.6 to 3.2 m |
| bots14 | 6 | 6 | no proof of my own |
| cardsA | 5 | 6 | Tested: Buckshot is x1.35 on blades, flame and lightning |
| cardsB | 5 | 6 | Tested: on paper no second copy lowers the damage of five guns (all 75 cards) |
| cardshow | 6 | 7 | Seen in reel7: who got you, big numbers, full view. In a sixth of the screen the text is thin (p6-ko) |
| castle16 | 5 | 5 | not tested, keeps its score |
| dress14 | 7 | 7 | not tested |
| firstfive | 5 | 6 | Tested: hands with a move nobody showed you 72% -> 20% |
| flow14 | 5 | 6 | Tested: 181, 222, 244 s to 20 with 5 rivals; cards 3, 5, 6 (wanted: 6) |
| frost16 | 6 | 6 | not tested |
| handguns | 6 | 6 | not tested |
| hud15 | 6 | 6 | Notes still lie on each other in the real game (z-end2, z-r12b) |
| juice14 | 6 | 6 | Shield glass is paler now, but a green splash hangs in the air (NeonYard-ko, NeonYard-dead; before marks18's fix) |
| light14 | 6 | 6 | Guests near a lamp read well (z-r5), in the dark round they do not (z-r12b) |
| magic14 | 5 | 6 | Tested: only holding the guard never wins (0 of 120). The new lunge made the hammer too strong |
| menus14 | 6 | 6 | not tested |
| moves14 | 6 | 7 | Tested: every ledge up to 1.40 m is hopped with Shift, up to 1.29 m without |
| neon16 | 6 | 6 | One toy throws a script error on every hit (below) |
| sound14 | 5 | 5 | Nobody has heard the new sounds; the wall scan never ends in Stadium |
| speed14 | 6 | 5 | The Stadium scan (below); four people 3.5 to 4.2 million triangles, six people up to 1,110 draw calls |
| split14 | 5 | 5 | News line cut off at the right edge, gun notice across the whole small view (p6-play3) |
| stadium16 | 6 | 6 | not tested; first view under the stands is dark brown (Stadium-play1) |
| suburb16 | 6 | 6 | Windows let the shot through in Node; not seen in a picture |
| toys14 | 6 | 6 | Feet slip 6 to 18% (was 42 to 61%), crouch 36 to 49%. Both feet in the air half of the time, and nobody has judged that by eye |
| wishes14 | 7 | 7 | not tested |
| zearly | 6 | 6 | The floor fight is there (z-down2), windows not tested |
| zfriends | 5 | 5 | 4 people, rounds 1 to 7: nobody went down once |
| zlate14 | 5 | 5 | not tested |

## 12 A findings, drawn at random (seed 1801): 9 hold, 2 half, 1 not
1. bigguns#1 HOLDS. t4.mjs: Shawty 11.0 m, Gumball 8.0, Pew Pistol 3.1
2. cardsA#1 HOLDS. Buckshot x1.35 / 1.82 / 2.46 on Katana, Hammer, Spear, Storm Staff, Flamethrower
3. cardsB#2 HOLDS (numbers from computeStats, no live shooting). Second Explosive: damage +15%, same rate; second Homing gives the price back
4. firstfive#2 HOLDS, just. 3,000 hands: 20% (goal: under 20)
5. flow14#1 HOLDS for length (3 matches, one each on Castle, Suburb, Stadium). Cards 6, 3, 5: below the goal of 6
6. hud15#2 HALF. No fixed pixel letters left in rounds.js, 12 hands were dealt in Node; nobody has seen the hand in the real game
7. hud15#3 HALF. "You are down" is right and there is one order under the clock. But the note above says "Knock out 5" while the clock says 4 (z-down2), and notes still cross (z-end2)
8. magic14#2 HOLDS. Only holding: 0 of 72 against normal, 0 of 48 against hard rivals
9. moves14#2 HOLDS. ledges.mjs
10. suburb16#3 HOLDS in Node, one window: line blocked at 3.94 m before the shot, free past the pane after. I sent the shot event myself, my scripted trigger never fired
11. toys14#2 HOLDS in numbers (t1.mjs), the look is unseen
12. zfriends#2 NO. Palace, 4 people, 420 s to round 8: 0 downs. Alone, 300 s to round 6: 0 downs. Only Castle with 6 people from round 9 gives 2 downs, 2 helped up. One seed each, bot hands

## The 10 flaws that hurt most now
1. [A] js/sfx/combat.js scan(): Stadium never finishes learning its walls. The crowd (8 meshes, 1.3 million triangles each) stores packed whole numbers (Int16, normalized); the scan reads them raw, so a fan is 32 km wide: about 76 billion samples (Castle: 5 million). It takes up to 4 ms again and again, fills memory to 16.7 million entries, then stops with "Map maximum size exceeded" (in reel7's Stadium log). Fix: in the traverse add `&&o.name!=='crowd'&&o.geometry.attributes.position.array instanceof Float32Array`. Owners sound18 / mender18. How many ms it costs the owner's PC is not measured
2. [A] js/weapons/WarHammer.js, js/game/combat.js: sprint and slam beats everything from 18 m (117 of 120). Fix: damage 150 to about 95 so a full toy survives one blow, or a shorter lunge; check with /tmp/magic14/t3.mjs and /tmp/judge18/hard.mjs, goal 50 to 65%. arms18
3. [A] js/maps/NeonYard.js:312 against :344: a local `const ring=group(...)` seems to hide the sound function `ring`; "ring is not a function" came up in the 7-rival match, so that toy stays silent and gives no puff. Fix: rename the local one. harbour18
4. [A] js/game/zombies/rounds.js, state.js: nobody falls in rounds 1 to 7, so nobody is saved. Fix: for 3 or more people count the round as n+1 for SPEED from round 3; goal 1 to 3 downs by round 7. zed18
5. [A] js/ui/results.js: the winner jumps behind the ribbon, you see legs (end-win4). finale18 reports it fixed in Node; needs a picture
6. [B] js/ui/banners.js: two notes on each other, "Rocco is down" under "Professor Paws is down" (z-end2). Fix: the old one goes before the new one comes. sofa18
7. [B] js/fx/impacts.js: green splash floating beside a container (NeonYard-ko). marks18 reports it fixed in Node; needs a picture
8. [B] js/engine.js, js/level.js: 3.5 to 4.2 million triangles with four people. Fix: far toys and props in the simple version in split views. speed18
9. [B] js/ui/hud.js, banners.js: six people: news line runs off the right edge, the gun notice covers the top of the view (p6-play3). sofa18
10. [B] js/ui/zhud.js against js/game/zombies/downs.js: "Knock out 5" above, "knock out 4" below at the same moment (z-down2). Fix: the note says it without a number. sofa18 / zed18

SCORE 5.9/10. The next point takes pictures and ears: most of what wave 12 built has only been counted, not looked at or heard in the running game.
