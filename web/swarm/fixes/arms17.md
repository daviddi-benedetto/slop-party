Duels: all 28 against each other, equal bots, Castle and Suburb, 4536 fights, +-5 a weapon. Before (balance14): tiers 50/50/45/53/56. After: 44/46/49/54/59, wanted 45/48/51/55/59. After that round only Flame, Frost, Sticky and Magnum changed again, each tested alone (486 fights) except the Magnum, which went back to an earlier number.
balance14#1 DONE Boom Cannon 54, Vortex 60, War Hammer 59 percent (were 54, 51, 42; start pistol 48). Person stand-in, Castle, average of 8/16/26 m: Cannon 86, Vortex 86, Hammer 89 percent. The pistol itself rose to 89 there (its shots now lead a runner), so "at least as good as the pistol" is a tie within the error, not a clear win. Cannon: damage 112, speed 50, 46 a minute. Vortex: speed 28, 55 a minute, range 60. Hammer: reach untouched, .68 s a swing.
balance14#2 DONE the five tier lines rise. Katana 84 damage, reach 2.9, .34 s: 51 percent. Spear 92 (tip 100, close 75 in combat.js), .67 s: 58, over four rounds about 52. Target and +-5 stand in balance.mjs.
balance14#3 HALF Fireball 100 damage: one hit in the chest. Two ice shards instead of three. At 15 m on a dodging toy Fire 2.58 s (was 3.32), Frost 2.18 s (was 2.42); the check wanted under 2.0. Faster than that and both win over 65 percent of their duels, so I stopped. Flame 61, Frost 64 percent.
balance14#4 DONE at 60 m Longshot 2.18 s, Rattler 2.27, Tripler 3.20 (were 6.20, 2.27, 2.70). First by a hair. Tripler falloff, Longshot 60 a minute (bolt needs .90 s, has 1.0), a leg shot knocks out too.
balance14#5 HALF Popcorn: damage 18, corn flies 75 instead of 56, weaker beyond 7 m. Person stand-in at 8 m 92 percent (wanted 95), 26 m 87. Duels 41. Not compared with the Zapper in the same final run.
balance14#7 DONE +- behind every number, under 100 fights a card it refuses, MOD tries numbers without touching a file, BENCH=1 for a quick round.
bigguns#3 DONE 112 damage, first ball at 5 m knocks out in .27 s (was 1.50).
bigguns#4 DONE my side: shells:true on Shawty, Boom Cannon, Cluster, Sticky; the cannon's rack no longer runs ahead of the count. The loading itself is hits17's.
bigguns#9 DONE text is now "straight to the point"; the blast stays 3.4 m.
firstfive#3 HALF pistol pushes (knock .6), stand-in wins 89 percent on Castle. The seven newcomer matches were not repeated.
handguns#3 DONE my side: pistol knock .6 sets a charging rival back .56 m (was 0).
handguns#7 HALF Popcorn kick .85, recoil .3/.9 (rattles sideways); Zapper recoil .55/.1 (straight line). The gun's way back in cm was not measured again.
handguns#8 DONE text "one to the head ends it".
magic14#2 DONE my side: "aim to parry" in the texts of Katana, Hammer, Spear.
magic14#9 DONE the untrue sentence is gone from the card.
magic14#10 DONE speed 52, blast 2.6: aimed at a runner 45 of 48 hits. With the old speed and blast in the same build: 0 of 48, so it is these two numbers.
sound14#7 HALF Flamethrower: hiss from 1800 Hz at .3, less belly. Not rendered, not heard. The shelf for all guns belongs to js/sfx/combat.js.
NEW: [B] js/weapons/Magnum.js: about 41 percent over eight rounds, wants 48; more pace or less recoil did not help. It needs an idea, not a number.
NEW: [B] js/weapons/Flamethrower.js: a person stand-in wins 90 of 90, bots only 45 percent: bots hold it badly, so do not raise it further (I went from 7 to 9.5; take that back first if people complain).
NEW: [C] tools/tests/balance.mjs: duels of bots and the stand-in person disagree on blades and flames; judge with both.
UNSEEN: no real person, no gamepad, no zombies and no split screen with these numbers; no picture of the faster swings and bolts; nobody has heard the flamethrower; Hard and Brutal not run.
