SCORE 6/10 against the rivals of Titanfall 2 (= 10): their feet are excellent, but they do not answer what YOU do. A raised shield, a sneak from behind, a knockout, a lead: none of it changes anything they do.

How measured: 20 matches of 120 s in Node (5 maps x easy, normal, normal, hard; 5 rivals + the person's seat with a bot's hands; prize boxes and health tins switched on by hand, because nodegame.mjs does not run them). Scripts: `/tmp/bots14/mm.mjs` (stopwatch: `node mm.mjs Castle easy,normal,normal,hard 11 120`), `/tmp/bots14/sum.py`, `/tmp/bots14/probe2.mjs` (a scripted person), `/tmp/bots14/vis3.mjs` (shots against visible things).

| | easy | normal | hard |
|---|---|---|---|
| stands still (under 0.6 m in 1 s) | 0.6% | 0.5% | 0.4% |
| pushes against something | 2.8% | 2.7% | 2.6% |
| stares at a wall over 0.4 s, nobody in view | 1.8% | 1.2% | 1.2% (longest 2.7 s) |
| no enemy in view | 39% | 39% | 45% |
| new fights per minute and toy | 11 | 15 | 17 |
| seconds alive per knockout | 16 | 12 | 10 |
| knockout distance, middle | 6.4 m | 7.8 m | 9.8 m |
| knockouts under 4 m / over 20 m | 32% / 3% | 24% / 7% | 14% / 5% |
| from in view to first shot, 10% / middle / 90% | .37 / 1.15 / 3.9 s | .27 / .93 / 3.3 s | .22 / .82 / 2.6 s |
| hunts the leader (20% = pure chance) | 20% | 17% | 20% |

### [A] Nobody can be sneaked up on: they see through the back of their own head
`Seen:` A scripted person walked at 3 m/s up behind a running rival, always exactly behind its eyes, one against one, nobody else near. Suburb, seed 5: easy 9 of 9 spotted at 3.7 to 6.9 m (middle 6.4), hard 11 of 11 at 5.5 to 7 m. The angle at that moment was 171 to 180 degrees, so straight behind. A beginner's best trick, and the cards Backstab and Tiny, lose their point. (`node /tmp/bots14/probe2.mjs Suburb normal 5 sneak`; normal gave no valid tries in that run, but it is the same line of code.)
`Cause:` js/game/bot.js:44, `if(ok&&d>7&&...)`: the check "is it in front of me" is skipped inside 7 m.
`Fix:` 7 becomes a hearing distance that depends on the noise: `const loud=o.slide?.on||Math.hypot(o.vel.x,o.vel.z)>8?6:o.crouch?1.2:3;` and use `d>loud`. Running up behind still wakes them, walking gets you to 3 m, crouching to arm's length.
`Check:` same command: walking from behind reaches under 3.2 m in at least 8 of 10 tries, crouched under 1.5 m; sprinting is still noticed at about 6 m.
`File:` js/game/bot.js

### [A] Your shield means nothing to them
`Seen:` A person stands, faces the nearest rival and raises the shield whenever it is ready (Castle, normal, seed 5, 60 s): rivals who can see that person fire 0.92 shots a second while the shield is up and 0.88 while it is down. The shield was up for 8.7 s and down for 16 s of that, so a small sample, but the code says the same. Second run on hard (seed 9): 0.96 up, 0.62 down. No one waits, walks round it, or uses the moment it drops. So the strongest answer you own gets no answer.
`Cause:` js/game/bot.js `shoot()` (line 125 and following) and `strafe()` never read `target.shield.on`; only the rival's own shield is looked at.
`Fix:` in `shoot()`, before the burst starts and during it: when `o.shield.on` has been true for longer than `T.react*.6`, then with the chance `T.guard` (roll once per shield, keep it in `m`) set `this.burst=0;this.pause=.12;return`. While waiting, `strafe` with `want*.75` and no change of side, so it visibly walks round to your open side. When the shield falls, set `this.pause=0`. Easy (.2) mostly keeps shooting, hard (.7) mostly waits: a difference you can read.
`Check:` `node /tmp/bots14/probe.mjs Castle normal 5 shield` (and `Castle hard 5 shield`): shots per second with the shield up at most half of those with it down on normal, a quarter on hard.
`File:` js/game/bot.js

### [A] They turn round like a turret when you shoot them in the back
`Seen:` First shot from 14 m behind, 16 tries per level (Suburb, seed 5). Time from YOUR first shot (flight of the bullet included) until the rival faces you: easy .50 s, 90% within .53; normal .35, .45; hard .28, .35. In 48 tries not one was slower, looked the wrong way or simply ran for cover. The first shot back comes late enough (.9 to 1.7 s), it is the turn that looks like a machine.
`Cause:` js/game/bot.js:58 `threat()` writes your exact place into its memory and takes you as target at once; `point()` (line 109) then turns at full speed `T.turn` (5.5 to 10 rad/s). `react` only delays the trigger, never the head.
`Fix:` in `threat()`, when the shooter was not visible: `this.lookT=t+T.react*rand(.5,1.7)` and in `think()` pass `null` to `point()` while `t<this.lookT` (it keeps running, startled: one hop or a slide is enough). On easy and normal, 1 time in 4 first look 60 to 120 degrees to the wrong side for .3 s; with less than 40% health 1 time in 3 do not turn at all, dash and run to `plan()`'s tin.
`Check:` `probe2.mjs Suburb normal 5 back`: middle .5 to .9 s on normal, 90% over 1.1 s, hard middle about .4; at least 2 of 16 run instead.
`File:` js/game/bot.js

### [B] No grudges, no crown to chase: who you are makes no difference
`Seen:` While hunting, a rival picks the toy with the most knockouts 18% of the time (17 to 20% on every level, 20 matches). With five others to choose from, chance alone is 20%. The game shows a crown and calls "Payback!" for people, but no rival ever comes for the leader or for the one who knocked it out.
`Cause:` js/game/bot.js:51 `choose()` and line 81 in `plan()` only weigh distance, health and `lastHitBy`. `a._m.nemesis` (js/game/match.js:238) and `G.match.leader` are never read by bot.js.
`Fix:` in `choose()`: `if(o===this.a._m?.nemesis)s+=6;if(o===G.match?.leader)s+=4;` In `plan()`'s hunt score: minus 14 for the nemesis, minus 8 for the leader. Keep the existing crowd limit (`T.crowd`), so the leader is never mobbed by more than before.
`Check:` `node mm.mjs Castle normal,normal 11 120`, value `leadHunt/huntN`: 30 to 40%. The person's knockouts taken per minute may not rise by more than 10%.
`File:` js/game/bot.js

### [B] They win and lose without a face
`Seen:` After a knockout the winner runs on in the same frame as if nothing had happened (read in the code, not watched in a picture). In Party Animals or Call of Duty the one who got you is a person for a second. Here you learn a name in the corner and nothing else.
`Cause:` js/game/bot.js has listeners for `spawn`, `hit` and `shot` (last lines), none for `ko`.
`Fix:` `bus.on('ko',e=>{const B=e.a?.bot;if(B?.cheer&&e.a!==e.v&&Math.random()<(e.v.isMe?.45:.2)){B.cheerT=G.time+.9}})`; while `cheerT` runs and no enemy is visible: stop, face the spot of the knockout, crouch twice (.15 s down, .15 s up), then one jump. Give each rival one habit in the constructor (crouch, jump, or spin), so you learn who is who.
`Check:` 120 s of Castle: 15 to 40% of knockouts of the person are followed by a gesture, stood-still share stays under 2%.
`File:` js/game/bot.js

### [B] In Castle one burst in sixteen comes through stone that you can see
`Seen:` For one shot every .8 s and rival I drew lines from its eye to head, chest and knees of its target, once against the collision and once against everything visible and solid. Castle, normal, seed 3, 100 s: 14 of 226 went through things that hide the whole body (2 of 38 at the person). Suburb: 2 of 227, none at the person, so the hedges there are fair. No smoke exists in the game that could hide anybody.
`Cause:` visible blocks without collision in js/maps/Castle.js. Where the line is cut (x,y,z): pale stone, 8 of the 14, for example at -4.6,1.2,35.7 · -4.9,1.4,35.7 · -5.7,1.6,32 · 1.4,1.6,31.1 · -0.1,1.6,28.8; a red ball at -6.3,1,13.3 and -7.2,1.3,12.3; green cloth at -1.9,1.3,16.4. I did not find the single source line of each.
`Fix:` give the trim stones at z 28 to 36 an `L.block` of the same size (they are waist to head high, so they should stop bullets), or lower them under 1 m. Leave the balls and the cloth.
`Check:` `node /tmp/bots14/vis3.mjs Castle normal 3 100`: `real` at most 3.
`File:` js/maps/Castle.js

### [C] On easy they punch more than they shoot well
`Seen:` 54 of 193 knockouts on easy are punches (28%), normal 14%, hard 8%. The easiest opponents are therefore the ones who run into your face, which is what beginners handle worst. Counted over all victims, not for people alone.
`Cause:` js/game/bot.js:157, the line with `I.melee=true`: the chance is the same on every level; the wait for people is there, but between rivals it is always on.
`Fix:` `&&Math.random()<{easy:.02,normal:.05,hard:.1,brutal:.2}[this.level]` per step (so on average .8, .3, .17, .08 s of hesitation).
`Check:` punches on easy under 15% of the knockouts.
`File:` js/game/bot.js

### [C] A rival lives 12 seconds, and I have no fix that works
`Seen:` Normal: 4.85 knockouts per minute alive, so about 12 s from start to knockout; hard 10, easy 16. A new fight begins every 4 s per toy. That is lively, but too short to get to know a rival.
`Cause:` not found. I tried two changes in memory only (Castle, normal, 2 matches of 120 s each, before: 12.2 s and 14.3 fights a minute): `duel` 1.2 to 1.7 gave 12.2 s and 12.9; to 2.4 gave 13.2 s and 13.4; giving back 35% of every hit between rivals gave 12.5 s and 14.6.
`Fix:` none to offer. Do NOT turn `duel` up for this, it does nothing. Do the grudges and gestures first, they give rivals a face without slowing the match.
`Check:` `sum.py`, 60 divided by ko/min.
`File:` js/game/bot.js

KEEP:
1. The feet. 20 matches, 5 maps, 0.5% of the time in one place, longest 0.6 s, not one stuck spot, no knockout without an attacker; wall runs 14, slides 4.5, dashes 5.3 per minute alive. NeonYard and FrostLine are as good as the small maps.
2. The spread of the first shot (.25 to 3.3 s) and the misses that come closer: this is what makes gunfights feel human.
3. Running away: of 247 rivals who fell under 35% health and lived, 54% were more than 3 m further from the shooter 1.5 s later, only 23% closer. They use tins (.9 a minute) and prize boxes (1.2 a minute). They stop shooting at most .25 s after you are behind cover.

NOT SEEN: none of the other fixes above has been tried, only measured against. A real picture of a rival during these moments (all numbers are from Node; the reel only confirmed that rivals raise shields, strip-14.jpg). Brutal. Split screen with several people. How a rival with odd cards (jetpack, slam) uses them. Whether rivals find somebody who hides: my hiding test was wrong and I threw it away. Whether they press harder when you are nearly out: tried, too few tries to say. Seen once only: a person who stands still on hard (Castle, seed 9) was out .6 to 1.2 s after the first hit in 3 of 5 cases; whoever owns fair.js may want to look. The person in the 20 matches had a bot's hands, so "how it feels" for a slow beginner is not measured.
