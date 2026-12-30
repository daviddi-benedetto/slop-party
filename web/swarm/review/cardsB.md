SCORE 5/10 against Hades (every boon changes how you play, is seen on every hit, and a second copy is never worse). The numbers on the cards are nearly all true, but second copies are traps, one epic does nothing for your damage, and one card can lock you in place.
Subject: cards 37 to 74 in stats.js order (Adrenaline to Bull Rush). Scripts: /tmp/cardsB/*.mjs (a.mjs damage per card and gun, b.mjs 2329 random hands of five, m.mjs/gi.mjs/gs.mjs matches with giants, z.mjs/c.mjs Zombies). "x1.58" = damage per second on one dummy at 5 m (blades 1.8 m) over 3 s, against the same gun without the card.

### [A] Two Giant cards can lock you in place for good
Seen: two Giants = 3.23 m tall. Suburb, 5 bots + 1, seed 9, three toys with Giant x2: they stood still 49% of the time (without the card 4%), one of them 59.5 s at -9,0,0.8 (`node /tmp/cardsB/gi.mjs Suburb`). Seed 21: longest stand 13 s. Castle: still 11% against 4%. I then put a person there and pushed in 8 directions for 2 s with a jump: normal 2.5 to 23 m, Giant x1 2.3 to 10.9 m, Giant x2 0.0 m in all eight (`gs.mjs`). A person there can only wait to be shot.
Cause: js/game/stats.js, card Giant (max:2, scale*=1.4 twice = 1.96) and the clamp `s.scale=clamp(s.scale,.45,2)`; refreshStats makes height 1.65*scale and radius .4*scale without asking if there is room. At that spot the ceiling is 3.20 m above the floor (w.mjs), the giant is 3.23 m: most likely he is 3 cm too tall for the room and jammed under it.
Fix: clamp scale to .45..1.4. The second Giant still pays: +60 health, +20% damage. At the very least 1.8 (2.97 m tall), but doors are lower than ceilings, I did not measure them.
Check: gs.mjs: Giant x2 walks as far as x1. gi.mjs Suburb: longest stand under 5 s.
File: js/game/stats.js

### [A] The second Explosive Rounds or Homing makes you weaker
Seen: copies 1 / 2 / 5 on one target. Explosive Rounds: Pew Pistol x1.58 / x1.30 / x0.73, Pump Shotgun x1.42 / x1.42 / x0.95, Minigun x1.52 / x1.22 / x0.62. Homing: x0.75 / x0.56 / x0.24 with every gun. A player who takes an epic twice is punished and never told. (Against five bodies in a bunch Explosive does rise: pistol 1.58 / 2.79 / 1.89, then falls too.)
Cause: stats.js cards ExplosiveRounds (`s.interval/=.8` every copy, no max) and Homing (`s.damage*=.75` every copy, no max).
Fix: only the first copy costs. ExplosiveRounds: `const n=s.nBoom=(s.nBoom||0)+1;s.explode+=n>1?1.2:2.4;if(n<2)s.interval/=.8;else s.damage*=1.15`, max:3. Homing: `const n=s.nHome=(s.nHome||0)+1;s.homing+=2.4;if(n<2)s.damage*=.75`, max:2.
Check: a.mjs: no card goes down from copy 1 to copy 2.
File: js/game/stats.js

### [A] Deadeye, an epic, adds no damage
Seen: one Deadeye: Minigun x0.99, Pump Shotgun x0.90, Pew Pistol x1.11, Gumball Cannon x1.35 (3 s window, so slow guns wobble). On paper 1.8 x 0.55 = 0.99. You shoot at half speed for nothing except on a one-shot kill. Five copies hit the 5 s limit between shots on slow guns.
Cause: stats.js card Deadeye (`s.damage*=1.8 … s.interval/=.55`), no max.
Fix: -30% fire rate (`/=.7`, text too) = 1.26 in total, max:2.
Check: a.mjs over 10 s: every bullet gun at least x1.2.
File: js/game/stats.js

### [B] Rampage: weaker than a common card in a match, permanent in Zombies, and you cannot see it
Seen: two 150 s matches with 6 toys: 58% (Castle) and 53% (Suburb) of all hits are made with 0 knockouts in a row, 18% and 23% with one. Average bonus of this epic: about +14% and +12%. The common Hollow Points gives +25% always. In Zombies: 6 kills = x1.75, and going down and getting up keeps it (streak 6 before, 6 after), so it is +75% for the rest of the night although the card says "until you die". Your own view gets only 3.5 cm embers; the flames that show the count are drawn for the others only.
Cause: stats.js card Rampage and damageMult; js/game/zombies/downs.js down() never touches a.streak; js/fx/auras.js:242 `if(!me)`.
Fix: +25% per knockout, max +100%. In down(): `v.streak=0`. A small flame with the number on the Rampage card in the HUD card row.
Check: z.mjs prints streak 0 after down.
File: js/game/stats.js, js/game/zombies/downs.js

### [B] Second Wind saves you once in a whole Zombies night
Seen: z.mjs: lethal hit = 1 health, winds 0. Next one = down. A friend lifts you: winds still 0, the next lethal hit puts you down again. An epic is used up for good, and nothing says so.
Cause: js/game/zombies/downs.js up() does not refill; only resetLife (a full respawn) does.
Fix: in up(), after handBack: `v.status.winds=v.stats?.secondWinds||0`.
Check: z.mjs: "helped up, winds left 1".
File: js/game/zombies/downs.js

### [B] Cards with a price keep the price when you change to a gun they do not work with
Seen: with the War Hammer: Explosive Rounds, Homing and Sticky Rounds each x0.75 or worse, and nothing explodes, steers or sticks. Storm Staff: Homing x0.75, Sticky x0.75, Explosive x0.75 on the target. Flamethrower: Homing x0.79. The deal hides these cards while you hold such a weapon, but a gun card or a wall gun afterwards leaves you with the cost only.
Cause: stats.js computeStats applies every card; `needs` is only read in cardUseful.
Fix: in the loop of computeStats skip a card when `c.needs==='bullet'&&def&&!isBullet(def)`, or when `c.needs==='mag'` and the weapon is melee. Grey its picture in the HUD row while it sleeps.
Check: a.mjs: no x0.75 for WarHammer and StormStaff.
File: js/game/stats.js

### [B] Glass Cannon has no glass after the third copy
Seen: health 100, 60, 36, 22, then 20 for ever; damage x1.7, 2.9, 4.9, 8.4, 14.2 (measured for one, two and five copies on most guns, the rest calculated). The best hand of my 2329 random ones was War Hammer + 3 Glass Cannon + Quick Jab + Toxic Rounds: 2168 damage a second, the bare hammer does 200.
Cause: stats.js card GlassCannon without max, maxHp clamp 20.
Fix: max:3.
Check: cardUseful is false with three.
File: js/game/stats.js

### [B] Martyr, Chain Reaction, drone, stomp and slam fade away
Seen: Chain Reaction x1 hurts a neighbour 2 m away for 51, x3 for 55 (tools/tests/cards.mjs). Martyr x1 52, x3 58. A second epic for +7%. In Zombies one blast does 54 to 59 (c.mjs); a guest has 240 health in round 4, 539 in round 10, 868 in round 15. The drone does 14 every 0.9 s, so about 35 s for one guest in round 10 (calculated).
Cause: combat.js kill() (fixed 65 and 75), stats.js (+1 m per copy), auras.js DRONE.damage 14, stomp 70, slam 45: nothing scales.
Fix: each further copy +50% blast damage. In Zombies multiply these fixed numbers by max(1, RULES.HP(round)/240).
Check: c.mjs x3 at least 1.8 times x1.
File: js/game/combat.js, js/fx/auras.js

### [B] Every guard card sounds like the plain shield
Seen (code, not heard): raising the shield plays S.shieldUp whatever cards you hold. Frost Guard, Vacuum Guard, Radiant Guard and Empower have waves, crystals or a star to see, but no sound of their own. combat.js sends 'frozen' for every toy you freeze and nobody listens.
Cause: js/sfx/combat.js:232; js/game/combat.js guardPerks.
Fix: on 'shield' with e.on look at a.stats: blockFrost = ice crackle (high noise, 0.25 s), blockPull = falling suck (900 to 120 Hz), blockBurst = 5 quick pops, blockEmpower = rising hum. On 'frozen' a small tick at each victim, at most 5.
Check: count voices per card with a stand-in for go().
File: js/sfx/combat.js

### [C] The text is wrong from the second copy on
Seen: Bubble Shield says 12 seconds, the second makes it 7.2. Frost Guard says 7 m, then 9. Vacuum Guard 11, then 14 m. Jetpack 1.8 s, then 2.5 s. The draft card shows only "x1" for what you own.
Cause: stats.js desc is fixed text. Fix: optional `more` text per card ("Bubble returns in 7 seconds instead of 12"), shown when you own one. Check: draft with an owned Bubble Shield.
File: js/game/stats.js, js/ui/draft.js

BEST HANDS OF FIVE (damage a second on one dummy, 2329 random hands on the test bench, 0 crashes, 0 NaN):
2168 War Hammer, Glass Cannon x3, Quick Jab, Toxic Rounds · 2104 War Hammer, Quick Jab x3, Ghost Dash, Overdrive · 1012 Spear, Brass Knuckles x3, Bull Rush, Tiny · 664 War Hammer, Blink Guard, Bubble Shield, Glass Cannon, Thick Skin, Quick Jab · 659 Sticky, Shrapnel x3, Martyr, Triple Jump · 633 Pump Shotgun, Sky Hunter, Giant Slayer, Glass Cannon, Overdrive, Hot Barrel · 620 Laser Katana, Sky Hunter x3, Fast Feet, Brass Knuckles · 607 Longshot, Empower x3, Echo Guard, Second Wind · 566 Ripper, Glass Cannon x3, Overdrive, Quick Hands · 564 War Hammer, Drone, Haymaker, Bull Rush, Quick Jab, Adrenaline
(The random hands ignored `max`, so Quick Jab x3 cannot be dealt.) Blades win: 6 of the 10.

KEEP: 1. Head Stomp: 70 damage and a 10.5 m/s bounce, works on zombies too (2 of 2 stomps). 2. The numbers: for one copy, every card of this half does what it says in tools/tests/cards.mjs, apart from the fire rate limit, which pays back as damage. 3. Even Bull Rush x5 (188 m/s, ended 3 to 20 m away) and Blink Guard x5 (3 to 15 m instead of 40) left me alive and on the level in 8 directions each on Castle. I did not check every landing spot by eye.
NOT SEEN: no picture or sound of any card at work; my one own picture was not back in time. Not tested: Parry and Backstab in Zombies, pads, split screen, Giant x2 on Neon Yard, Frost Line and the palace. A scan of all places for stuck giants gave nonsense (normal toys failed too), I threw it away. The giant spot is proven on Suburb only.
