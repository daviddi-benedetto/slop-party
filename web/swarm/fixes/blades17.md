magic14#1 DONE lunge is worked out every step, with the rival's own speed: hammer hits the body 12 of 12 (was 6 of 12), gap at the blow 1.0 m (was up to 4.6); knife 11 of 12 (was 8). You can circle and step back while swinging. Rivals chase people with 30% of it: blows on a person 55 (was 53) in 9 minutes, downs 10 (was 12): not harder
magic14#2 DONE raise the blade: .35 s everything goes back, also bullets (rivals .2 s), then 75% less; the window starts with the press; again only after .8 s down. Only holding: 0 of 72 duels won (was 47 of 48). Walking in behind it and cutting: 68 of 72. HALF the words "Aim to parry" in the texts of the three blades (js/weapons, @arms17)
magic14#3 DONE blade on shield, parry or raised blade: thrown back .4 to 1.2 m instead of gliding on, block carries melee + def, white steel sparks (fx/hits.js); the hammer breaks the shield and throws its owner 5.7 m (a rival's hammer never breaks a person's). Hand and camera: @grip17
magic14#5 DONE Frost Staff .35, .58, .80 (6.5, 4.2, 2.2 m/s), at the third `frozen` with splinters; crust grows in three steps; zombies stand still .8 s (not the boss). The card Frost Rounds stays at its 35%; a rival's staff stops at .58 on people
magic14#6 DONE fire on ice: steam, 15 extra damage, ice gone; ice on fire: steam, fire out; lightning on ice: 40 becomes 60 and it bursts. At most once a second per body
magic14#7 DONE V with a staff: frost .75 for 1.2 s, flame burns and throws, storm leaps on with 56 to a neighbour. The picture is @grip17's
magic14#8 DONE spear stops at 2.4 m; 100 when the tip hits the middle from over 2.1 m, else 92, shaft (under 1.9 m) 75. 66 +-6 of 100 duels with today's Spear.js, 55 +-6 with time .75 and rpm 80 (told @arms17)
magic14#9 DONE 84, 89, 94, 99 for slashes in a row; stops below 100 on purpose, so no fourth slash from full health
cardsA#3 DONE (combat side) one rule for dash and the .5 s after it, in all three places, burn and poison too: first harm after .55 s
zearly#2 DONE knife through the planks 28 of 28 (was 0 of 35); it still hits back
zearly#5 DONE knife x1.7 on zombies (not bosses): 1, 2, 3 blows in rounds 1, 2, 3
moves14#1 DONE (picture side) bump in fx/hits.js: stuffing, dust, ring; stars for a stomp. Damage @hits17, bodies @moves17
balance14#6 NO not my file: Juggernaut and drone are @cards17's
Extra: a blade press in the second half of a swing is remembered (one pull is still one swing).
Extra: a.floorY in combat.js clashed with floorY in zombies/brain.js: zombies knocked out in the air had no height (NaN). Renamed to footY, 0 NaN in 70 s of round 6.
NEW: [B] js/game/zombies/brain.js:93: z.fall is trusted blindly; `(z.fall||0)` would make it safe against the next clash
NEW: [C] js/weapons/StormStaff.js: its own chain also works on the V blow, so the neighbour gets 56 and the one you hit 55
NEW: [B] js/fx/hits.js: the ice crust sits in one fixed frame, a fat Panda at 80% shows fewer lumps than a slim person at 58% (seen in /tmp/blades17/ice.jpg): push the lumps out by body width
SEEN once: ice layers and steam (picture in my last post); the hard white ring around the steam is gone since then.
UNSEEN: burst ice, frozen splinters, sparks of blade on shield, bump puff: run in Node without an error, never seen in a picture. Bull Rush by hand. Two people parrying each other. Parry with a gamepad trigger. Frozen look on zombies.
