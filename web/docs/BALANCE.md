# Weapon balance, version 1.2

Measured with `node tools/tests/balance.mjs` (`ttk`, `duel`, `ffa`, `human`, `cards`): the real physics, maps, bots and combat code, no browser.
Everything here is bots and a simulated hand. No person has played these numbers yet.

- **Win rate**: every gun against every gun, equal bots, Castle and Stadium, close / mid / far starts. Before: 11,340 duels, after: 6,804 (about +-2 points a gun).
- **Seconds**: median time to knock out a dodging 100 health toy at 5 / 15 / 30 / 60 m, with a fairly good simulated hand, at most 5.5 presses a second. `-` = not within 12 s or out of range.
- **KO/min**: knockouts per minute held in 8 free-for-alls with random guns (2 to 6 minutes a gun: rough).
- "Before" already includes one shot per press. The "after" duels ran before the Longshot's leg damage (45%) went into `combat.js`.

| Gun | Tier | Win before | Win after | Seconds before | Seconds after | Damage per magazine | Burst / sustained per s | KO/min |
|---|---|---|---|---|---|---|---|---|
| BananaBlaster | 0 | 50% | 51% | 0.75 / 6.02 / - / - | 0.72 / 3.70 / 10.22 / - | 272 | 170 / 94 | 4.1 -> 4.2 |
| PewPistol | 0 | 52% | 49% | 0.78 / 1.43 / 3.85 / 11.92 | 0.78 / 1.43 / 3.85 / 11.92 | 360 | 165 / 106 | 4.1 -> 4.1 |
| Zapper | 0 | 49% | 43% | 0.70 / 0.97 / 2.25 / 11.52 | 0.70 / 1.07 / 2.25 / - | 480 | 164 / 108 | 4.2 -> 3.0 |
| ThrowingKnives | 0 | 46% | 40% | 0.80 / 2.70 / 8.00 / - | 0.80 / 2.92 / 6.48 / - | 204 | 130 / 83 | 3.8 -> 4.4 |
| PopcornSMG | 0 | 36% | 40% | 0.93 / 2.97 / - / - | 0.65 / 1.83 / 7.08 / - | 650 | 208 / 135 | 3.0 -> 3.5 |
| Flamethrower | 1 | 84% | 60% | 0.68 / 1.02 / - / - | 1.23 / - / - / - | 480 | 72 / 55 | 10.2 -> 6.6 |
| GumballCannon | 1 | 45% | 49% | 1.03 / 4.22 / - / - | 0.95 / 3.20 / - / - | 588 | 147 / 101 | 3.6 -> 4.8 |
| PlasmaRifle | 1 | 60% | 49% | 0.53 / 0.62 / 1.10 / 5.08 | 0.62 / 0.70 / 1.50 / 5.53 | 600 | 173 / 119 | 5.0 -> 4.6 |
| Magnum | 1 | 54% | 48% | 0.65 / 0.65 / 1.12 / 9.35 | 0.65 / 0.65 / 1.12 / 8.88 | 300 | 108 / 66 | 3.3 -> 3.3 |
| Tripler | 1 | 50% | 48% | 0.50 / 0.50 / 0.87 / 1.60 | 0.50 / 0.50 / 0.80 / 1.85 | 528 | 180 / 116 | 4.2 -> 2.2 |
| Twins | 1 | 45% | 41% | 0.82 / 1.25 / 4.90 / - | 0.70 / 1.35 / 3.15 / - | 532 | 177 / 124 | 5.8 -> 5.7 |
| Spear | 2 | 33% | 55% | 1.35 / 2.38 / - / - | 1.35 / 2.38 / - / - | 0 | 100 / 100 | 2.8 -> 6.3 |
| LaserKatana | 2 | 18% | 51% | 1.05 / 2.20 / - / - | 1.05 / 1.82 / - / - | 0 | 158 / 158 | 2.7 -> 5.5 |
| Cluster | 2 | 51% | 49% | 1.37 / 5.98 / 10.72 / - | 1.42 / 6.00 / 10.58 / - | 219 | 71 / 41 | 4.8 -> 4.0 |
| Sticky | 2 | 40% | 47% | 2.02 / 6.07 / - / - | 1.20 / 5.92 / 9.18 / - | 456 | 137 / 86 | 3.2 -> 4.8 |
| Ripper | 2 | 46% | 47% | 1.33 / 5.83 / - / - | 1.18 / 4.68 / - / - | 276 | 126 / 69 | 3.7 -> 4.2 |
| PumpShotgun | 2 | 50% | 46% | 0.18 / 0.97 / 3.27 / - | 0.18 / 0.90 / 3.05 / - | 702 | 164 / 113 | 4.4 -> 5.3 |
| Longshot | 2 | 57% | 45% | 0.18 / 0.18 / 0.18 / 2.80 | 0.18 / 0.18 / 1.50 / 4.10 | 750 | 115 / 86 | 3.7 -> 2.0 |
| Minigun | 2 | 42% | 42% | 0.77 / 0.97 / 1.32 / - | 0.63 / 0.63 / 1.12 / 11.62 | 1800 | 300 / 200 | 1.2 -> 2.9 |
| RocketLauncher | 3 | 72% | 58% | 0.32 / 1.58 / 7.63 / - | 0.32 / 2.62 / 11.10 / - | 308 | 103 / 51 | 8.2 -> 4.0 |
| PirateCannon | 3 | 45% | 55% | 4.10 / 8.15 / - / - | 4.03 / 4.30 / 9.28 / - | 228 | 91 / 50 | 4.5 -> 4.9 |
| RayGun | 3 | 68% | 54% | 1.12 / 2.32 / 6.82 / - | 1.12 / 2.12 / 7.03 / - | 1064 | 355 / 209 | 5.0 -> 3.2 |
| AssaultRifle | 3 | 63% | 53% | 0.40 / 0.40 / 0.58 / 1.17 | 0.43 / 0.43 / 0.77 / 2.27 | 750 | 233 / 153 | 4.5 -> 5.2 |
| WarHammer | 3 | 2% | 51% | 2.70 / 3.43 / - / - | 1.23 / 2.70 / - / - | 0 | 152 / 152 | 0.0 -> 3.8 |
| FrostStaff | 4 | 73% | 62% | 1.08 / 1.62 / 2.13 / 2.93 | 1.33 / 2.30 / 2.75 / 3.67 | 250 | 75 / 52 | 9.9 -> 7.8 |
| StormStaff | 4 | 82% | 60% | 0.68 / 0.55 / 0.55 / - | 1.22 / 1.07 / 5.98 / - | 375 | 83 / 61 | 12.3 -> 7.1 |
| Vortex | 4 | 45% | 56% | 2.25 / - / - / - | 1.47 / 7.45 / - / - | 266 | 78 / 49 | 3.7 -> 7.0 |
| FlameStaff | 4 | 41% | 51% | 2.00 / 7.67 / - / - | 1.13 / 3.75 / 11.25 / - | 304 | 86 / 57 | 2.5 -> 3.7 |

Spread: 2 to 84% before, 40 to 62% after.

## Choices
- **Longshot keeps its one-shot body hit.** The owner asked for a sniper of that kind (Unreal `DECISIONS.md`, 2026-12-18): 150 damage, 45% on legs. The cost is a 14 degree spread from the hip and one shot every 1.3 s. It still hits often at 5 m.
- **War Hammer: one BONK knocks out** (95 -> 110). Its 2% came mostly from a bot bug: bots treated it as a bomb and kept away. Bots now also lunge and hold blades up as a guard.
- **Rocket**: a direct hit knocks out (108), the splash alone never does (97 at most). Before, 121.
- **Sticky**: a goo that sticks to a body knocks out after its fuse.
- **No-aim guns** (Flamethrower, Storm Staff, Frost Staff) pay with damage and range.

## Bots (stand-in player: hits about one shot in six, 5 rivals, first to 10)
| Level | First place before | after |
|---|---|---|
| Easy | 100% (24 matches) | 92% (12) |
| Normal | 63% (24) | 29% (48) |
| Hard | 58% (24) | 5% (20) |

Main cause: bots aimed 2.3 to 4.5 times worse at each other than at the human, so the human collected the knockouts. Brutal was changed the same way and not measured.
Comeback: whoever is last when somebody reaches 5 still makes the top three in about 19% of Normal matches (21% before). Not changed.

## Cards (one card against none, same gun; +-5 points)
Knockout cards (Fresh Mag, Rampage, Martyr, Scavenger...) can't show their worth in a duel to one knockout.

| Card | Before | After | Change |
|---|---|---|---|
| Homing | 78% | 77% | turn 3.5 -> 2.4, damage -20 -> -25% |
| Juggernaut | 73% | 75% | health +100 -> +80 |
| Explosive Rounds | 72% | 71% | radius 3 -> 2.4 m, fire rate -15 -> -20% |
| Bubble Shield | 71% | 70% | 9 -> 12 s |
| Second Wind | 74% | 61% | none: the difference is chance |
| Vampire | 42% | 62% | heals 15 -> 25% |
| Buckshot | 41% | 60% | +15 -> +35% damage |
| Sticky Rounds | 39% | 54% | fire rate -35 -> -20%, fuse .8 -> .6 s |
| Overdrive | 42% | 49% | makes any gun automatic |

**Open:** the four strongest cards did not get measurably weaker. Health tins (50 health, 15 s), shield (4 s) and dash (3 s) were left as they are and not tested on their own.
