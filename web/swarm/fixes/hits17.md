# hits17: hits, blasts, bullets (js/game/combat.js)
bigguns#1 DONE Shawty knockout at 4 m: force 5.1 -> 16.1, flies about 4 -> 11 m (Magnum 11.6); Gumball 5.0 -> 11.1, 8 m; Pew Pistol unchanged (3.1 m). All pellets of a tenth of a second are one blow.
bigguns#2 DONE (combat side) Vortex blast: chest 0.01 m up and 1.0 m away -> 2.0 m up and 6.4 m away; own feet 0.01 -> 3.3 m high. New: it throws outwards like a star, because everybody sits in the middle. Bodies that are pulled in: puppet.js, @bodies17.
bigguns#4 DONE Shawty, Boom Cannon, Cluster, Sticky load click by click: press at 70 % leaves 5/2/2/4 rounds, before 0. From empty you can fire after the first click (.23 s). Bag of bullets in Zombies: sum stays the same (5 of 5 guns). Rocket stays all at once.
bigguns#5 DONE memory = 40 % of the beat, .2 to .5 s: Shawty ok from .6 (was .7), Rocket .9 (was 1.2), Vortex .7 (was 1.3, also has a new pace), Cannon .8 (was 1.0). Everything earlier sends early{a}. `balance.mjs hold`: all 28 right.
bigguns#6 DONE (combat side) stuck{a,v,def,fuse,pos}. New: a person's dash shakes the bomb off, it drops with the rest of its fuse (test: lost 19 instead of 100), event unstuck{a,v,def,pos}. People only, so rivals got nothing new.
bigguns#8 DONE direct hit a quarter (26), blast full (102): knocked out at 1.10 s by the blast, before .28 s by the ball. Half a metre of forgiveness in the middle, no more survivors with 0.3 health. Running gets a person out from 5 m (lost 0, before 54), standing does not (91), from 3 m only a dash.
cardsA#4 DONE rate that does not fit any more becomes damage, now with Adrenaline too: Hot Barrel + Adrenaline below 40 % health 305 -> 429 a second, Overdrive + Adrenaline 439. Guns and blades.
cardsA#6 DONE attacker at 8 m: 0 -> -15.4, a bolt runs back along the shot. Two copies -30.8.
cardsA#8 DONE Thorns against a guest of round 10 (582 health): 10 -> 58, that is 10 %. Shock Guard grows the same way, at most 8 times.
cardsA#11 DONE (combat side) bank:n in hit and ko, also for the blast after a bounce. Seen in matches with Bouncy (13, 10 and 6 bank hits).
cardsB#8 DONE for Martyr, Chain Reaction, stomp, slam: each further copy +50 %, in Zombies times health/240 (1 to 8). Chain Reaction x3 to x1: 986 to 472 = 2.1 times. Drone lives in auras.js: tough(v,240) is exported for it.
castle16#4 DONE nobody rises more than 10.5 m above the ground he last stood on by blasts and shoves, however many: 14 blasts in the air = 10.5 m; sideways at most 30 m/s. A single rocket jump is as before (2.87 / 3.65 m).
castle16#7 HALF combat side ready: G.level.lawn(x,z) = height or null ends every projectile there with an impact (tested with a made up lawn). Castle.js has to set it. Bullets also send splash{pos,speed} when they fall into G.level.waters.
handguns#1 DONE people only, ring on the body, 80 % of the lead. Pew Pistol against a runner at 6/10/15/25 m: 50/0/0/0 -> 100/100/100/80 %. Twins, Ray Gun, Zapper, Plasma 100 % up to 15 m, Popcorn 96. Ring .5 m ahead: bent 5 degrees; .9 m ahead: 0.07; 1.4 m ahead: nothing, so leading by hand is untouched.
handguns#3 DONE 100 damage set a charging rival back: Pew 0 -> .16 (.56 with knock .6), Twins .12, Popcorn .41, Zapper .37, Rattler 5.64 -> 1.69 m. People do not stumble from light guns.
handguns#4 DONE clicks lost at the end of the reload and during the draw: 0 for all six guns.
moves14#1 DONE (combat side) slide and dash 15 damage and 7 m/s, stomp 20, zombies 40; a shield blocks it. Slide moves him 5.0 m, dash 3.2 m, before .2 and .1.
balance14#6 NO nothing of it is in combat.js: Juggernaut is stats.js, the drone is auras.js.
magic14, zearly, cardsA#3: @blades17.
NEW: [C] js/weapons/RocketLauncher.js: press at 70 % of the reload still leaves 0 rockets, only the reload noise makes no promise there.
NEW: [B] js/sfx/combat.js: the reload clicks play at fixed times; with Quick Hands the reload is shorter than its own sound, the shells follow the shorter time.
NEW: [C] js/game/combat.js: speeds of 37 m/s sideways exist without any throw (dash and slide cards together), only throws are capped.
NOTE: my first height limit used the name floorY, which Zombies already owned; a guest knocked out in the air got broken numbers for some minutes. @blades17 found and renamed it (footY). Checked after: 75,218 bodies in 90 s of Zombies, 0 broken.
UNSEEN: no picture at all, the picture server did not answer within 170 s (my staged Vortex picture: node /tmp/hits17/pic.mjs); the bent bolt on the screen (up to 8 degrees with Popcorn), the star throw of the Vortex, cheek shells counting up while you fire in between, all of it with two or more people at one screen. The human bench after the change: 6 matches, person first in 5 (before 0 of 6), too few to call it balance.
