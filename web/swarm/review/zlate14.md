SCORE 5/10 against Black Ops 1 "Kino der Toten" (10): zombies hunt you well, no place is safe and the machines are lovely, but from round 10 on every round is the same round with more health, and the money stops deciding anything.

Black Ops numbers below are from memory, not looked up. Scripts: /tmp/zlate14/ (eco.mjs, spots.mjs, kite.mjs, boss.mjs, z.mjs = tools/tests/zombies.mjs with --from N and gear).

### [A] From round 10 to round 30 every round is the same size
Seen: with four players the live rules give 83 zombies in round 6, 110 in 8, and then exactly 140 in 10, 12, 15, 18, 20, 25 and 30 (`node /tmp/zlate14/eco.mjs`; the played night of seed 11 agrees: 83 in round 6, 125 in round 9). Alone it is 80 from round 15 on, two people 100 from round 12 on. Everybody runs from round 8 (SPEED is 1.00), the last new kind (bouncer) comes in round 6, runner and gassy reach their final share in round 15. After that only health grows, 10% a round: 582 in round 10, 1510 in 20, 3916 in 30. The player's feeling "it gets worse" is only "it gets longer". Black Ops with four (memory): about 63 in round 10, 126 in 20, 189 in 30, so early rounds are lighter than ours and late ones heavier.
Cause: js/game/zombies/state.js:19 `COUNT` = min(60+20*p, …) (the lid), `SPEED` on the next lines, weights in js/game/zombies/kinds/*.js.
Fix: flatten the early slope and raise the lid: COUNT = n<5 as now, else `Math.round((10+n*2.1+n*n*.1)*(1+.5*(p-1)))` with the lid at `90+30*p` (four players: about 66 in round 6, 103 in 10, 160 in 15, lid 210 from round 18). To keep rounds under four minutes raise MAX_ALIVE from 24 to 30 from round 15 (check the frame time first) and shorten BEAT.BREATH in rounds.js to `Math.max(2.4,8-n*.4)`.
Check: eco.mjs again; `node tools/tests/zombies.mjs --people 1 --bots 3 --who good --log`: no two normal rounds in a row with the same number before round 20, round 12 not longer than 180 s.
File: js/game/zombies/state.js (and rounds.js for BREATH)

### [A] After round 6 the game never shows you anything new
Seen: guest 1, leftover 2, runner 3, piñata 3, gassy 5, boss 5, bouncer 6. Then nothing for the rest of the night. Boss rounds repeat the same boss with the same line "Boss round: something big is coming" (round 10 in z-boss.jpg); only their number grows (1 until round 14, 2 from 15, 3 from 25). In my one full test night (seed 11, one good player and three helpers) round 9 was reached after 13 minutes, so everything after a quarter of an hour is repetition. This is why round 12 is boring.
Cause: js/game/zombies/rounds.js:13 `BOSSES`, kinds.js `FILES`, js/ui/zhud.js:148 `SUB`.
Fix, cheap, no new model needed: twists on rounds that exist, shown in the banner. Round 10 and every 10th: boss with a gang (8 runners at his roar). Round 12, 17, 22…: "Lights out", the palace goes dark for the round (night.js already has a mood per round) and head shots pay double. Round 14, 19, 24…: "Everybody runs home", only runners and leftovers, 70% of the count. SUB gets the matching line for each. One new kind at round 10 would be better, but that is a day, not ten minutes.
Check: log `z:round` for rounds 6 to 25: at least every third round has a kind other than 'normal'.
File: js/game/zombies/rounds.js, js/ui/zhud.js

### [A] Alone, round 15 is a wall; with helpers round 20 is a walk
Seen: the scripted good player with a level 2 Assault Rifle, Tank Tonic, Slick Fingers, Double Bubble, Zoomies, all doors open and 3 lives lost the night in round 15 both times: seed 11 after 251 s and 6 falls (890 of 1280 damage from the bosses), seed 48 after 160 s and 4 falls (612 of 1047 from bouncers, 235 from bosses). The same player with three helpers, one drink fewer: round 12 with 0 falls in 132 s, round 20 with two bosses and 107 zombies with 1 fall in 149 s (seed 11, one night each). Two test nights with a scripted player, so the size is rough, the direction is clear. In Black Ops (memory) a good player alone gets past 25 with this kind of gear.
Cause: js/game/zombies/rounds.js:13 `BOSSES:n=>1+floor((n-5)/10)` does not ask how many people play, so one person gets two bosses from round 15; bouncers are tough and share the same 24 places on the map.
Fix: `BOSSES:(n,p=4)=>1+Math.floor(Math.max(0,n-5)/(p<2?20:p<3?15:10))` and pass p in lines 26 and 41 (alone: second boss in round 25). Alone never more than 1 bouncer alive while a boss is alive (weight in kinds/bouncer.js).
Check: `node /tmp/zlate14/z.mjs --people 1 --bots 0 --who good --games 1 --from 15 --rounds 17 --lives 3 --seed 11 --gear '{"guns":["AssaultRifle","PumpShotgun"],"slop":2,"drinks":["tank","slick","double","zoom"],"cash":3000}'`: seeds 11, 48, 85 clear round 15 with at most 3 falls.
File: js/game/zombies/rounds.js (and kinds/bouncer.js)

### [B] A gun without slop is dead after round 15, and nobody tells you
Seen: guests knocked out by one full load (magazine and pockets) of the 2000 ticket Assault Rifle: 16 in round 10, 10 in 15, 6 in 20, 4 in 25. Four players must clear 140 zombies, 35 each: that is six refills at 1000 tickets in round 20, for about 6 x 150 = 900 tickets of income per refill. You pay to shoot. With level 1 slop it is 63 / 39 / 24 / 15, with level 3 105 / 78 / 52 / 31, so the Slopinator is not a treat, it is the price of admission, and the player learns that only by dying. (eco.mjs; damage counts a quarter head shots.)
Cause: js/game/zombies/state.js `RULES.POWER`, `AMMO:.5`; HP 1.1 per round.
Fix: when a person drops below 25% bullets with an unslopped gun in round 12 or later, the hint line says "This gun is getting weak. Backstage, the Slopinator makes it 2.6 times stronger" (once a night, Z.power true). And ammo for a slopped gun may cost more, for a plain gun less: AMMO .35 instead of .5.
Check: hint appears once in a scripted round 13 with a plain Assault Rifle; ammo price 700 on the wall.
File: js/ui/zhud.js (hint), js/game/zombies/state.js (AMMO)

### [B] The knockout right in front of you blinds you
Seen: z-end2.jpg, round 10, three friends down, two big ones at arm's length: white stuffing and green drops cover the middle 45% of the picture, with the crosshair and the attackers behind it. I saw this in one picture only, but it happens at the exact moment you need to see.
Cause: js/fx/goo.js:135, the stuffing puffs `boom` (grow to 0.75 m, 70% opaque) and `lint`; `take()` in line 130 thins the pieces only when they are further than 24 m away, never when they are too near.
Fix: below 2.5 m from any eye use half the pieces, 60% of the size, and throw them sideways and up, never toward the camera; under 1.2 m no `boom` puffs at all.
Check: `node tools/zshot.mjs` with a knockout at 1.5 m: the crosshair stays visible.
File: js/fx/goo.js

### [B] Late at night tickets pile up with nothing to want
Seen: you may hold four drinks (8,000 to 9,000 tickets) and two guns; level 3 costs 10,000 a gun, 20,000 for both. After that the only things left to buy are ammo and the 950 ticket prize box. z-r12.jpg already shows a player with 6,748 tickets and nothing on the HUD that says what to do with them. In Black Ops the wish list never ends (perks, second upgrade, traps).
Cause: js/game/zombies/state.js `DRINKS:4`, js/game/zombies/drinks.js prices.
Fix: from round 15 a fifth drink slot for 5,000 tickets at any machine (label "Fifth pocket for drinks", one per player), and traps cost less while a boss is alive. Both are one label each.
Check: with 4 drinks and 5,000 tickets in round 15 the machine offers it, before round 15 it does not.
File: js/game/zombies/drinks.js

KEEP: 1. No safe spot: 584 raised places in the palace (tables, machines, rails, stage) tested in round 15, standing still for 24 s, none stayed safe (hit twice or pushed off; every second of the 1,168 raised spots, all doors open, seed 5; the floor and corners behind machines not scanned). 2. Kiting is a real skill, not a cheat: a runner who only circles the lobby in round 20 without shooting is hit 10 times in 85 s and loses the night, a walker after 83 s (one seed each). Running alone does not save you. 3. Traps hit by share of health (power.js:108), so they stay worth their price in every round (read in the code, not played).

NOT SEEN: rounds 21 to 25 played (only calculated), so also three bosses at once (boss alone against one Magnum in round 5: 58 s; my later boss runs did not finish in time). Whether the prize box beats the wall: on one single target the wall Assault Rifle is the fastest gun in the game in every round (`node tools/tests/zombies.mjs --guns`), but my test against a crowd broke, so do not act on that yet. Sound, rumble, and how it feels with real hands. My nights past round 9 started with given gear (level 2 slop, three drinks), not with an earned one.
