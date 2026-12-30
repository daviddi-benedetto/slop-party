SCORE 6/10 against Halo Infinite (every pick-up on the map is a reason to run there): no weapon is hopeless and the start pistol is fair, but the tiers lie. Three prizes from the top two tiers make you weaker than you were before.

How I measured (all in Node, real maps, real combat code; no real person has played this):
- P = my stand-in person (aims 1/6 s late, shakes about 1 degree, strafes, reloads) with the weapon against ONE Normal rival with the Pew Pistol, in sight at 8, 16 and 26 m. `node /tmp/balance14/rush.mjs Castle normal 20 PewPistol,PirateCannon` (last argument = weapons; `MOD='{"Vortex":{"damage":120}}'` in front tries other numbers). At most 20 fights a cell, so one cell is good to about +-10 points, the three cells of two maps together to about +-5.
- B = bot against bot, every weapon against every other: `node tools/tests/balance.mjs duel 1 Castle,Suburb` (2268 fights, 162 for each weapon, +-4 points).
- T = `balance.mjs ttk 24`, seconds to knock out a dodging toy at 5 / 15 m.

| Weapon (tier 0 to 4) | P now (8/16/26 m, Castle; Stadium) | B now | T now | Change | P after |
|---|---|---|---|---|---|
| Pew Pistol (0) = the yardstick | 67/75/75; 95/95/70 | 48% | .70 / 1.52 | none, it is fair | 79% over 3 runs |
| Boom Cannon (3) | 83/58/17; 65/50/35 | 54% | 1.50 / 2.98 | damage 95 to 110, speed 44 to 54, radius .12 to .18 | 95/75/60; 95/75/60 |
| Vortex (4) | 67/50/17; 55/40/60 | 51% | 1.88 / 4.68 | damage 102 to 120, rpm 42 to 55, speed 19 to 28, range 40 to 60 | 85/95/75; 85/75/75 |
| War Hammer (3) | 75/58/42; 80/75/45 | 42% | 1.23 / 2.70 | move 1.1 to 1.2, reach 2.5 to 3, arc 80 to 90, time .72 to .62, rpm 83 to 97 | 100/83/80; 100/90/95 |
| Fire Staff (4) | -; 70/65/70 | 57% | 1.40 / 3.32 | damage 88 to 100, rpm 55 to 75, speed 40 to 50, blast 2 to 2.8 | 95/75/80; 95/65/95 |
| Frost Staff (4) | 75/67/75; 70/85/80 | 59% | 1.52 / 2.42 | damage 41 to 50 (two hits, not three) | -; 90/85/85 |

### [A] Three top prizes are worse than the pistol you start with
Seen: P over two maps: Pew Pistol 79%, War Hammer 62%, Boom Cannon 51%, Vortex 48%. You see an orange or pink card, take it, and lose more. The card is never offered downwards, so you also cannot go back (`cardUseful`, js/game/stats.js: "never a step down").
Cause: two reasons at once. The shots are slow (19 and 44 m/s, a rival runs 10) and a perfect hit is still not enough: 95 damage on 100 health. Tested with a perfect hand on a toy that stands still at 6 m: `perfect.mjs`, first hit "bullet 95", second trigger needed, 1.65 s. The Pew Pistol needs 0.52 s.
Fix: the table. If @bigguns' cure for the Vortex goes in (final blast at full strength, direct hit a quarter), keep its damage at 102 and take only my rpm, speed and range. His 112 for the cannon is as good as my 110; the faster ball is what helps at 26 m. If @magic14's new lunge goes in, test the hammer again BEFORE you also take my reach and pace: both together may be too much (I measured mine alone, 91%).
Check: `node /tmp/balance14/rush.mjs Castle normal 20 PewPistol,PirateCannon,Vortex,WarHammer`: each of the three at least as good as the pistol in the average of the three distances.
File: js/weapons/PirateCannon.js:15,16 · js/weapons/Vortex.js:20,21 · js/weapons/WarHammer.js:33 and its melee line

### [A] The tiers promise a ladder, but the floor is flat
Seen: B, average win rate by tier: Basic 50, Rare 50, Epic 45, Ultimate 53, Magical 56%. An Epic (the purple one) loses more than the free pistol. Epic from best to worst: Shawty 52, Cluster 50, Ripper 49, Sticky 45, Minigun 44, Longshot 44, Katana 40, Spear 39.
Cause: an earlier pass pressed all 28 to 40 to 60% on purpose. That is right for an arena where everybody picks freely; it is wrong for a game that deals tiers by rarity, with colours, names and a rule that never offers you a lower one.
Fix: say what a tier is worth and tune to it: B target 45 / 48 / 51 / 55 / 59%, each weapon within +-5 of its tier. First steps: the table above, Katana damage 76 to 84 (untested), Spear as @magic14 says (100 at the tip), Basic tier unchanged.
Check: `balance.mjs duel 2 Castle,Suburb` (two halves with 0/2 and 1/2, then `merge`): the five tier lines at the end must rise from top to bottom. Do NOT take the "<< strong / << weak" marks as the judge, they reward the flat floor.
File: js/weapons/LaserKatana.js, js/weapons/Spear.js, and the target line in tools/tests/balance.mjs

### [B] The Magical staffs wait where they should amaze
Seen: seconds to knock out a dodging toy at 15 m (T): Storm 1.78, Frost 2.42, Fire 3.32, Vortex 4.68. Assault Rifle (one tier lower) 0.43, Tripler (three tiers lower) 0.70. Perfect hand, toy stands still, 6 m: Frost 1.37 s, Fire 1.30 s and two casts, because the first fireball does 88.
Cause: js/weapons/FlameStaff.js:33 `rpm:55,damage:88`, js/weapons/FrostStaff.js:28 `damage:41`.
Fix: the table. Two ice shards instead of three; a fireball in the chest is a knockout. (@magic14 asks for speed 52 and blast 2.6 for the fireball: same direction, take his or mine.)
Check: `ONLY=FlameStaff,FrostStaff node tools/tests/balance.mjs ttk 24`: 15 m under 2.0 s for both.
File: js/weapons/FlameStaff.js, js/weapons/FrostStaff.js

### [B] The sniper loses at sniper distance to a burst rifle one tier below
Seen: T at 30 m: Tripler (Rare) 0.77 s, Assault Rifle 0.77 s, Longshot (Epic) 1.70 s. At 60 m: 2.70, 2.27, 6.20 s. B: Longshot 47 / 44 / 40% at 5 / 12 / 25 m, so if anything it gets worse with distance (54 fights a cell, +-7). Free for all, 6 matches: 2.25 knockouts a minute held, average is 4.16.
Cause: js/weapons/Tripler.js has no `falloff` at all and is instant; js/weapons/Longshot.js `rpm:40`: one miss costs 1.5 s.
Fix (NOT tried): Tripler `falloff:[22,60,.55]`; Longshot `rpm:52` (look at its own `anim` afterwards: the bolt must still fit in 1.15 s).
Check: `ONLY=Tripler,Longshot node tools/tests/balance.mjs ttk 48`: at 60 m the Longshot is first, at 15 m both stay as they are.
File: js/weapons/Tripler.js, js/weapons/Longshot.js

### [B] Popcorn SMG: the one weapon that is a step down inside its own tier
Seen: P Castle 75/45/70% (Zapper 95/70/85, same tier, same class). B 42%. Free for all 1.62 knockouts a minute, the lowest of all 28. T at 15 m 1.82 s, Zapper 0.85.
Cause: js/weapons/PopcornSMG.js `spread:3.3` with slow balls (56 m/s).
Fix: I tried `spread:2.3, falloff:[16,45,.55]`: 70/53/55%, NO better, so do not do that. The text says "brutal up close" and it is not: make that true. Try (untested) `damage:20` with `falloff:[7,26,.4]`, spread as it is.
Check: rush.mjs at 8 m 95% or more, at 26 m still under the Zapper. File: js/weapons/PopcornSMG.js

### [B] Juggernaut decides fights, the other epics I checked do not
Seen: one card against none, same weapon, Castle: Juggernaut 78% (36 fights) and again 73% (120 fights, other dice). In that second run Beefy and Thick Skin 61, Tiny 59, Vampire 56, Glass Cannon 52, Buddy Drone 49 (the last two are epics as well).
Cause: js/game/stats.js, `card("Juggernaut"`: +80 health, the 15% pace it costs is no price for a bot. A bot test: a person may feel the pace more.
Fix (NOT tried): `maxHp+=60`, pace .85 stays. Buddy Drone: twice the shots.
Check: `SEED=11 CARD=Juggernaut,BuddyDrone node tools/tests/balance.mjs cards 10`: Juggernaut 60 to 66, Buddy Drone 55 or more. File: js/game/stats.js (drone: js/game/combat.js)

### [C] The card bench lies with small numbers
Seen: `cards 3` (36 fights each) gave Hot Barrel 26% and Fresh Mag 74%. Fresh Mag only works after a knockout, and these fights end with the first one, so its true value is 50. With 120 fights Hot Barrel is 49.
Fix: in tools/tests/balance.mjs print `+-` behind every number (`98/sqrt(k)`), refuse under 100 fights a card, and read a `MOD` variable like my rush.mjs, so a number can be tried without touching a weapon file. File: tools/tests/balance.mjs

KEEP:
1. The larger maps did not kill short weapons. Rounds, 6 toys, Normal, 120 s a map: middle knockout distance Castle 10, Neon Yard 10, Suburb 10, Frost Line 9, Stadium 11 m; 24 to 45% of all knockouts within 8 m, never more than 6% beyond 20 m. Katana still wins 58 and 75% even when it has to run in from 26 m in plain sight. (`node /tmp/balance14/dist.mjs Castle 120`)
2. The Pew Pistol: 79% against a Normal rival, above the Popcorn SMG (62), a bit below the Zapper (83), the only other Basic guns I sent through this test. Do not weaken it, lift the prizes instead.
3. Assault Rifle (95%) and Storm Staff (97%) are prizes in the numbers; the Flamethrower too (100/92/92, one run on Castle only). They are the model for the rest of their tiers.

NOT SEEN: no real person, no gamepad aim help in my stand-in (it would help fast guns more than slow bombs), no split screen, no zombies. P only on Castle and Stadium; for a weapon with one run (Magnum, Spear, Shawty, Gumball) I gave no verdict. Cards after two or five copies: see @cardsA. The rush at Hard and Brutal rivals was not run. After my changes the all-against-all duel was not repeated, because it reads the real weapon files.
