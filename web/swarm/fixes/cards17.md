cards17, 16 findings, file js/game/stats.js. Scripts: /tmp/cards17/{num,live,all,z,bal,balold,match2}.mjs, old file /tmp/cards17/stats.old.js
balance14#6 DONE (Juggernaut) +60 health instead of +80: 65% of 120 fights (old 69% with the same dice). NO (Buddy Drone): the bench had no drone in it, drones shoot from fx/auras.js, which it never loads. With a stand-in drone (14 damage every .9 s, 18 m) one card wins 68%, two drones 80%. Stays one drone.
cardsA#1 DONE Buckshot on blades, flame and lightning x1.35 / x1.82 (was x0.34 / x0.26): Katana 113, Hammer 202, Storm Staff 54, Flamethrower 9.5
cardsA#2 DONE knife with Brass Knuckles 101.75 (was 93.5). Guns that need one hit less, before (17 guns) and after (18, arms17 changed weapons in between): High Velocity 1 -> 7, Heavy Hitter 1 -> 6, Hollow Points 8 -> 10
cardsA#3 DONE with blades17: a hit goes through you 2.5 to 3.1 times per toy and minute (was 0.1 to 0.2), window .66 s (.16 dash + .5), burn too. Second copy +.3 s, max 3
cardsA#5 DONE with moves17: stats.wallJump 1.35 (max 2 copies), movement.js reads it. Off a wall: 5.2 m far and 1.87 m up without, 8.4 and 2.53 with one, 13 and 3.41 with two (wall.mjs)
cardsA#6 DONE with blades17: attacker at 8 m takes 15.4 (was 0), text is new
cardsA#7 DONE Assault Rifle five hits 12 m (reviewer measured 25), Pew Pistol one hit 2.3 m. The shove is worked out after all cards, so the order of picking does not matter
cardsA#9 DONE Red Dot is 1.3 x on top of the gun (.85 -> .65, Longshot stays .28), max 2. High Velocity on instant guns is +35% damage in total, and says so. Marksman gets no hidden bonus
cardsA#11 DONE amber ring and stars on every bank hit, "Bank shot" for a knockout; 18 of 18 bounced hits carry the mark. The sound is bangs17's, I took mine out again
cardsB#1 DONE size stops at 1.4: Giant x2 walks 2.3 to 10.9 m like x1 (was 0.0 in all 8 directions), longest stand on Suburb 3 s (was 59.5)
cardsB#2 DONE Pew Pistol: Explosive x1.58 / 1.83 / 2.11 (was 1.58 / 1.30 / falling), Homing x.75 / 1.00 (was .75 / .56). The second Homing gives the price back
cardsB#3 DONE Deadeye +100% damage, -30% fire rate, max 2: x1.38 to x1.50 on the bench (was .90 to 1.35)
cardsB#4 DONE +25% a knockout, max +100%; flames and a growl that climb with each knockout, sparks on every hit. downs.js resets the streak (mates17). HALF: the number on the HUD card, stats.js cardNow(a,'Rampage').text is ready, hud.js does not read it yet
cardsB#6 DONE Homing, Explosive and Sticky cost nothing on blades, flame and lightning (x1.00, was .75 to .80); better than switching the card off, +damage stays. HALF: grey picture in the HUD, cardNow(a,id).asleep is ready
cardsB#7 DONE Glass Cannon max 3
cardsB#10 HALF 32 cards have a text for the next copy, cardText(a,id) gives it; draft.js does not call it yet
firstfive#2 DONE hands with a card about a move: 14% for a newcomer (24 cards count), 21% after one dash, 68% after all moves. Counts moves, not knockouts, so one swing of the knife is enough

WIN RATE of a card against no card, same gun, Castle, 108 fights, +-9 (old card rules -> new)
two copies: Homing 62 -> 83, Deadeye 71 -> 75, Explosive 61 -> 72, High Velocity 59 -> 66, Heavy Hitter 53 -> 65
one copy, new only: Homing 71, Deadeye 64 (120 fights), Buckshot 60, Hollow Points 57 (120), Rampage 55, Wall Runner 54, Glass Cannon 53, Giant 53, Ghost Dash 46
EVERY CARD: 75 of 75 worn, x1 Castle and Frost Line, x2 Neon Yard, x3 Suburb, Stadium and Castle (300 s, 8 toys): 0 NaN, 0 errors. Zombies x1, x2, x3 (120 s): 0 errors; one NaN, see NEW

NEW: [B] js/game/zombies/brain.js:93 (not proven): once, in three runs with the same dice, a guest that died in the air got NaN as height; z.floorY was 0 and z.fall was missing. Later runs were clean, other files had changed by then. `z.fall=(z.fall||0)+GRAV*1.2*dt` would be safe
NEW: [C] tools/tests/cards.mjs: still expects the old numbers of 10 cards (Hollow Points, High Velocity, Heavy Hitter, Brass Knuckles, Giant, Explosive, Homing, Juggernaut, Deadeye, Rampage)
NEW: [C] tools/tests/balance.mjs: drones do not shoot in it, so its number for Buddy Drone means nothing
NEW: [B] two Homing win 83%: watch it, a person who aims well gains less than a bot
UNSEEN: no picture at all (my one request got no answer in 150 s). Rampage flames, ghost mist, bank ring and the new texts on the big cards have been seen by nobody.
