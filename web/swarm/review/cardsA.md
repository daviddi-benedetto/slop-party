SCORE 5/10 against ROUNDS (Landfall), where every card changes something you see at the next shot. Most numbers here are honest and the pictures are lovely, but one card secretly ruins your weapon, several do nothing you could ever notice, and the best ones never get an answer.

Measured: cards 1 to 38 of CARDS (BiggerMag to Adrenaline), 1, 2 and 5 copies, 8 weapons (AssaultRifle, PewPistol, PumpShotgun, FlameStaff, FrostStaff, StormStaff, LaserKatana, WarHammer), a flat test yard for movement, bot matches (6 toys, 120 s each, seed 7 unless said), and the palace in round 1. Scripts: /tmp/cardsA/{dps,t2,t3,z,match,walls,fix,f2}.mjs (rig.mjs is the shared start). Run: `cd /tmp/cardsA && node t2.mjs`.

### [A] Buckshot cuts blades, lightning and fire to a third
Seen: take Buckshot ("+35% damage in total") with a gun, later get a blade, the Storm Staff or the Flamethrower from a weapon card or a box. Damage per hit, bare -> 1 Buckshot -> 2: Laser Katana 76 -> 25.7 -> 19.8, War Hammer 150 -> 50.6 -> 39.1, Spear 92 -> 31.1 -> 24, Storm Staff 40 -> 13.5 -> 10.4, Flamethrower 7 -> 2.4 -> 1.8. Seen twice: in the numbers (fix.mjs) and in real hits over 16 s (dps.mjs: Katana 0.34 of its damage). 19% of the weapon cards dealt to somebody who has Buckshot are such weapons (4000 hands), and nothing warns you.
Cause: js/game/stats.js:133 divides the damage by the new number of pellets; blades, flames and lightning never fire pellets (combat.js cut(), flame(), lightning() use s.damage once).
Fix: js/game/stats.js, in computeStats, directly after line 201 (the card loop) and before line 206: `if(def&&(s.melee||['flame','chain'].includes(def.proj?.kind))){const n=Math.max(1,def.pellets||1);s.damage*=s.pellets/n;s.pellets=n}`. That gives the promised +35%: Katana 102.6, two copies 138.5; Hammer 202.5; Storm Staff 54; Flamethrower 9.5. Guns stay as they are.
Check: `node /tmp/cardsA/fix.mjs`, lines "Buckshot on ...": every second number must be 1.35 x the first.
File: js/game/stats.js

### [A] Damage cards that do not change one single fight
Seen: rivals have 100 health. Hits needed for a knockout (body, full health, close): of the 20 weapons that need more than one hit, +10% (High Velocity, Heavy Hitter) saves a hit with 4. Hollow Points (+25%) with 11, so with 9 of 20 you hit exactly as often as before: Magnum 2 and 2, Assault Rifle 4 and 4, Twins 3 and 3. Worst: Brass Knuckles, "+70% melee damage", turns the knife from 55 into 93.5. The rival stands there with 6.5 health and you still need two stabs. (Head shots, blasts and wounded rivals change this; it is the plain duel.)
Cause: js/game/stats.js:110, 115, 144 and the BrassKnuckles line: the percentages miss the steps of 100 health.
Fix: BrassKnuckles 1.7 -> 1.85 (knife 101.8 = one stab; text "+85% melee damage"). HollowPoints 1.25 -> 1.35 (13 of 20 weapons save a hit; text "+35% damage"). HighVelocity and HeavyHitter 1.1 -> 1.2 (7 of 20; both texts "+20% damage").
Check: `node /tmp/cardsA/fix.mjs`, table "xN: n of 20 guns need one hit less"; `node /tmp/cardsA/t2.mjs`, line "knife".
File: js/game/stats.js (and numbers in docs/tests that quote the texts)

### [A] Ghost Dash: you will never know you have it
Seen: "Nothing can hurt you while you dash". The dash lasts 0.16 s. All six toys had the card on Castle, Stadium and Neon Yard, 29.5 minutes of life, about 5.5 dashes a minute: it stopped a hit 0.1 to 0.2 times a minute, about 4 times in all. A life lasts 13 to 16 s, so most owners never see it work once. Burn and poison ticks also still hurt during the dash (20 of 20 damage), so the word "nothing" is not true. (Bots dash without looking; a good person will do better, but not in 0.16 s.)
Cause: js/game/combat.js:80, 192, 242 ask for `dash.t>0`; burn and poison skip line 80 (`if(!soft)`).
Fix: one helper in combat.js: `const ghost=v=>!!v.stats?.dashInvuln&&(v.dash?.t>0||G.time<(v.ghostT||0));`, use it in the three places, and also before the soft check for burn and poison (return 0, no event). In stats.js:294 (dash listener) set `a.ghostT=G.time+.55`. Text: "Nothing can hurt you while\nyou dash and half a second after". Let the mist puffs of the dash (stats.js:294) last those .55 s, so everybody can read it: life .45 -> .6, n 10 -> 16.
Check: `for m in Castle Stadium NeonYard; do node /tmp/cardsA/match.mjs $m HealingGuard,GhostDash,Adrenaline,WallRunner; done`: "ghosted" must rise from 0.1-0.2 to about 0.5 or more per toy and minute.
File: js/game/combat.js, js/game/stats.js

### [B] Hot Barrel and Adrenaline swallow each other
Seen: Assault Rifle shots a second: bare 9.4, Hot Barrel 12.2, two Hot Barrels 12.6. The second copy says "+30% fire rate" and gives +3% (the rest quietly becomes damage: total 1.53 x). Worse: Adrenaline ("Below 40% health: +35% speed and fire rate") alone lifts 9.4 to 12.6, but with one Hot Barrel only 12.2 to 12.6, with Overdrive 12.6 to 12.6, and here the lost part does NOT become damage. A second Adrenaline adds nothing to the gun either.
Cause: js/game/combat.js:301 caps the rate at 1.35 x (RUSH); lines 307 and 369 work out the surplus without haste(a).
Fix: combat.js:307 `surplus(s.interval/haste(a),def.rpm||300)`, 369 `surplus(s.meleeCd/haste(a),def?.rpm||KNIFE)`. Then Adrenaline + Hot Barrel gives x1.3 damage below 40% health. Text of Hot Barrel: "+30% fire rate\n(too fast? it hits harder)".
Check: `node /tmp/cardsA/t2.mjs`, lines "rate ...": "HotBarrel+Adrenaline ... low" must show about 1.3 x the damage of "healthy" (now 305 and 330).
File: js/game/combat.js

### [B] Wall Runner: the walls end before the card starts
Seen: "Wall runs last 70% longer" (1.6 -> 2.72 s; true in an endless test wall: 28 m -> 53 m). A scripted show-off who jumps at every wall and steers along it, 260 starts on each of five maps, 1964 wall runs with the card: 27 lasted longer than 1.6 s (Suburb 25, Stadium 2, Castle, Neon Yard, Frost Line 0). Middle value 0.1 to 0.2 s, 9 of 10 end before 0.6 s (Suburb 1.4). Bots: the longest of 597 was 0.65 s. What is left is +10% speed, half of a common Fast Feet, on a rare card.
Cause: js/game/stats.js:128 stretches a time that the maps never use up.
Fix: give it something you feel on the first metre: `s.wallRunTime*=1.7;s.moveSpeed*=1.1;s.wallJump=(s.wallJump||1)*1.35`, and in js/game/movement.js:104-105 multiply T.wallPush and T.wallUp by `S?.wallJump??1` (put `wallJump:1` in baseStats). Text: "Wall jumps throw you 35% further\n+10% move speed, longer wall runs".
Check: jump off a wall in t3.mjs' yard: height and distance at least 1.3 x; walls.mjs shows no new errors.
File: js/game/stats.js, js/game/movement.js

### [B] Shock Guard: 85 of 100 blocks shock nobody
Seen: "Blocking releases a damaging shockwave". It reaches 4.8 m and takes 14 of 100 health at 3 m, 10 at 4.5 m, 0 at 8 m. Castle and Neon Yard, everybody has it, 120 s each: about 165 blocks, 24 hits. The big yellow wave goes off in your face and the one who shot you laughs from 12 m away.
Cause: js/game/combat.js:64: radius 4.8, nothing for the shooter who stands further off.
Fix: after the explode in line 64: `if(s.blockWave&&by?.alive&&by!==v&&by.pos.distanceTo(v.pos)>4.8&&los(v,by)){const q=mid(by,V());bus.emit('tracer',{from:pos.clone(),to:q,def:v.weapon.def,a:v,chain:true});damage(by,s.blockWave*.7,{a:v,pos:q,kind:'chain',knock:.6})}`. A bolt runs back along the shot (the drawing exists: fx/shots.js draws every tracer with chain:true). Text: "Blocking sends a shockwave out\nand a bolt back at the shooter".
Check: `node /tmp/cardsA/t3.mjs`, line "block ShockGuard ... @8m": attacker -15 instead of 0.
File: js/game/combat.js, js/game/stats.js (text)

### [B] Heavy Hitter + automatic gun: your target leaves the map
Seen: how far a standing toy flies. Pew Pistol, one hit: 0.1 m bare, 2.1 m with the card: great. Assault Rifle, five hits: 2.2 m bare, 25 m with one card at 30 m/s, 31 m with two; the maps are 60 m long. You need four hits for a knockout and after two or three the rival is a dot in the sky: the card makes a fast gun worse. (Measured on a standing toy that does not steer against it.)
Cause: js/game/stats.js:144 adds 1.4 to the shove of every hit, whatever the rate of fire.
Fix: `s.knock+=1.4*Math.min(1,s.interval*(s.melee?9:4))` (Pew 0.23 s: 1.29, Assault Rifle 0.107 s: 0.6, blades and slow guns: the full 1.4).
Tried in my yard: Assault Rifle five hits 25 -> 12 m, one hit 2.6 -> 1.0 m, Pew Pistol 2.1 -> 1.9 m, blades and shotgun unchanged.
Check: `node /tmp/cardsA/t3.mjs`, line "knock AssaultRifle shots 5": about 12 m with one card, Pew Pistol still about 2 m.
File: js/game/stats.js

### [B] In Zombies, Thorns and Shock Guard are blanks after round 3
Seen: guests have 90 health in round 1, 259 in round 4, 582 in round 10, 1510 in round 20. A blow of 40 gives back 10 with Thorns: 11% in round 1, 2% in round 10. Shock Guard did 19: 21%, then 3%. Vampire, Scavenger (+35 per knockout, two or three guests = full health), Toxic and all damage cards keep pace, so these two are dead picks out of the three on the floor.
Cause: js/game/combat.js:64 and 105: fixed numbers against health that grows (RULES.HP in zombies/state.js:20).
Fix: in combat.js: `const tough=v=>v?.horde?Math.max(1,v.maxHp/100):1;`, line 105 `amount*s.thorns*tough(a)`; for Shock Guard pass `horde:true` to explode and multiply the damage per victim by `Math.min(8,tough(v))` when o.wave.
Check: `node /tmp/cardsA/z.mjs` with Z.round=10: Thorns must give back about 10% of a guest's health.
File: js/game/combat.js

### [B] Two cards promise what most guns do not get
Seen: High Velocity, "+50% bullet speed": flight over 40 m Pew Pistol 433 -> 283 ms, Rocket 1025 -> 683 ms: great. But Magnum, Tripler, Pump Shotgun, Longshot, Minigun and Assault Rifle hit at once, 0 ms before and after; what they really get is reach (90 -> 135 m, on maps of 60 m). Red Dot Sight, "zooms in 1.3x": the real change is 1.01 (Assault Rifle), 1.04 (Twins, Ray Gun, Rocket), 1.10 (Pew Pistol), 1.14 at best (Pump Shotgun), 1.00 (Tripler, Longshot), because every gun zooms by itself already.
Cause: js/game/stats.js:115 and 120 (`Math.min(s.zoom,.77)`).
Fix: Red Dot: `s.zoom=Math.min(s.zoom,Math.max(.3,s.zoom*.77))`, so it is 1.3 x on top of the gun, as written. High Velocity: for instant guns (`def?.proj?.kind==='hitscan'`) turn speed into damage as well as range; the card cannot see def, so do it in computeStats where the speed becomes range (the `if(def&&s.speed!==v0)` line): `if(def.proj?.kind==='hitscan')s.damage*=Math.pow(k,.3)` = +13% per High Velocity (also +6% per Marksman, +23% per Deadeye on these guns). Text: "+50% bullet speed (instant guns:\n+13% damage), +10% damage".
Check: `node /tmp/cardsA/t2.mjs`, "zoom a -> b": b = 0.77 x a for all but the Longshot (its 0.28 stays).
File: js/game/stats.js

### [B] Owning a card leaves no trace: same icon, same gun
Seen: NeonYard-back.jpg: after the draft a small green square with a lightning bolt sits above the health (about 33 px in the 960 px picture). Was it Hot Barrel or Quick Jab? Both are common and both have the bolt, nobody can tell. In that row six cards share one picture: Fast Feet, High Velocity, Slide Boost, Wall Runner, Dash Master and Ghost Dash are all the same arrows; Beefy, Scavenger, Healing Guard, Vampire and Regeneration the same heart. 38 cards, 11 icons. And Hollow Points, High Velocity (instant guns), Hot Barrel and Bigger Mag change nothing on the look of the gun or the shot (no file in js/fx and not js/game/viewmodel.js knows them; you only read other numbers). Heavy Hitter and Piercing have a look on flying shots, but the six instant guns skip it. The lovely toy from the card is never seen again.
Cause: js/ui/hud.js:173 draws `d.icon`; js/fx/shots.js:148 (CARDBIT has 10 cards) and :227 (instant guns only show toxic, frost, homing, chain, boom).
Fix: hud.js:173: show the card's own picture, `cardImage(id,64)` from js/ui/cardpics.js (exists, cached), 40 px high, frame in the colour of its rarity; when a card pays off (events ghosted, thorns, heal from Vampire, block with Healing or Shock Guard) let that picture jump once (pop() is there). shots.js:227: add `k.heavy||k.pierce` to the list.
Check: `view.html?kind=ui&file=hud` with FastFeet, GhostDash, SlideBoost: three different pictures.
File: js/ui/hud.js, js/fx/shots.js

### [C] A bank shot gets no applause
Seen: with Bouncy 35 of 256 bullet hits (14%; Castle and Neon Yard, everybody has it) came off a wall. That is the best moment of the card, and the game treats it like any other hit: no word, no sound, no mark. Ricochet has a rising ring per bounce, Bouncy has nothing of its own.
Cause: js/game/combat.js strike() (line 190 on) does not pass p.bounced to damage(), so nobody can know.
Fix: in strike() pass `bank:p.bounced` to damage(), put `bank:o.bank|0` into the 'hit' and 'ko' events, and in js/game/stats.js in the hit listener: `if(e.bank&&!e.def?.proj?.bounces)` a ring in amber plus two tones (620 and 930 Hz, .08 s), for a knockout also `bus.emit('notice',{a,text:'Bank shot',color:'#ffb52e'})`.
Check: count hits with e.bank in match.mjs: must equal "of them bounced".
File: js/game/combat.js, js/game/stats.js

KEEP: (1) The exact numbers: Hollow Points, Big Bullets, Toxic, Vampire, Scavenger, Thick Skin, Thorns, Beefy, Regeneration, Triple Jump, Fast Feet, Spring Legs, Dash Master, Quick Guard and Long Guard do what the text says, also twice and five times; only the shield can be stacked into something silly: Long Guard x3 + Quick Guard x4 is up 93% of the time, and you may shoot from behind it (2 + 2 copies: 80%). (2) Slide Boost, Feather Fall, Triple Jump and Fast Feet: you feel them in the first second (slide 19 -> 27 -> 39 m, jump 1.28 -> 2.22 m). (3) Ice, goo and the soft plus signs: Frost, Toxic, Vampire and Healing Guard answer every time.

NOT SEEN: no picture and no sound of my own; what a card looks and sounds like comes from the code, not from my eyes. No real person played: triggers per minute come from bots, who dash and shield without a plan. Frost on walking zombies: my test caught them at the window, so only the code says it works (zombies/brain.js:99). Long Arms on the Spear hits its limit of 8 m at the second copy (5.2 -> 7.5 -> 8), not tried in a match. Fixes other than Buckshot (calculated) and Heavy Hitter (tried in my yard) are worked out, not run.
