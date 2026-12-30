SCORE 6/10 against Black Ops (Kino, Five); 10 = that game. The horde walks, climbs and reaches you everywhere and the money loop runs, but the window, the heart of the first five rounds, does not answer the person who stands at it, and lying on the floor is a wait instead of a fight.
Played in Node, scripts in /tmp/zearly (p.mjs = my person: boards, buys, kites, aims with a small error): two nights to round 5 (seed 7 alone, seed 11 with one bot), five guard-the-window nights, single tests. Pictures: z-*.jpg.

### [A] Guard a window and nobody ever comes to it
Seen: stand 1.6 or 3.2 m inside window l1 with the hammer, rounds 1 and 2: all 19 guests of each night came through l2, none through l1 (seeds 7, 8, 9 at 1.6 m, seed 7 at 3.2 m: 0 of 76). From 5 m away it is 9 of 19 (seed 8). Boards put back: 0. `node /tmp/zearly/t3.mjs 7 1.6`. The best known minute of this kind of game (tear, hammer, shoot through the gap) cannot happen: the game walks away from the choice you made.
Cause: js/game/zombies/rounds.js, place(): `near<(s.win?BEAT.NEAR:9)` skips every window whose outside point (2.6 m behind the wall) is within BEAT.NEAR = 6 m of a person.
Fix: a window with planks needs no distance, its planks are the warning: `near<(s.win?(s.win.n>0?0:BEAT.NEAR):9)`. Leave the `leap` test (pinatas) as it is.
Check: t3.mjs 7 1.6 must show l1 with at least 5 of 19 and boards back > 0; tools/tests/zombies.mjs --smoke stays green.
File: js/game/zombies/rounds.js

### [A] The knife does nothing through the planks, but they slap you through the same gap
Seen: one guest forced to l1, me at the sill, 1.63 to 1.82 m apart (knife reach 1.9 plus its radius .38): 35 swings, 0 hits, while it hit me 9 times (`node /tmp/zearly/t7.mjs`; an earlier run with two guests: 13 swings, 0 hits). The pistol through the planks hits (17 of 25). The hint "Up close, V pays the most" makes it worse.
Cause: js/game/combat.js:371, cut(): `if(!los(o,c))continue`. The window holds an invisible block for people (js/maps/SlopPalace.js:51) and World.los counts it: from my eyes to the guest it is false at every height from .3 to 1.42 m (t8.mjs).
Fix: `if(!los(o,c)&&!(v.mode==='window'&&v.lane!=null))continue;` and the same exception in the lunge at line 344 WITHOUT the push forward (reach only).
Check: t7.mjs: at least 10 hits in 14 swings, and a guest at the boards dies by knife.
File: js/game/combat.js

### [A] On the floor nothing you do counts
Seen: (1) alone: you go down, 1.8 s later "Everybody up!" and a shared life is gone; no time to do anything (t1.mjs seed 7: down at 28.5, hit again at 33.5). (2) with a bot: four guests knocked out from the floor, still down, the clock runs 29.8, 29.6 (`node /tmp/zearly/t6.mjs wind2`). The screen says "You can still shoot", but shooting changes nothing.
Cause: js/game/zombies/downs.js: BREATH 1.8, and the file has no ko() at all.
Fix: add `export function ko(e)`: when e.a?.down and e.v?.horde, `d.fight=(d.fight||0)+1`; 3 knockouts (2 when alone) = `up(e.a,null)` without spending a life; each one also gives d.t + 3 s. When one person is alone, BREATH 1.8 -> 6 so that there is a fight. Once per round per person (`a.foughtRound===Z.round`). Bots do not get it.
Check: t6.mjs wind2: up after the third; alone and doing nothing still costs one life after 6 s.
File: js/game/zombies/downs.js (then js/ui/zhud.js:132: "Knock out 3 to get up", with three dots that fill)

### [B] After 14 seconds the whole window drops, also in front of one single guest
Seen: ONE guest at l1, hammer held all the time: 6 planks at 17.3 s, 5 at 17.4, 0 at 17.8 (burst 1, `t6.mjs mend 5 1`). Two guests need 16.1 s, three 10.4 s: with two or three it is an honest race, with one it is a trick. Nothing announces it.
Cause: js/game/zombies/brain.js:19 SIEGE=14, sieges(): the clock does not care how many pull.
Fix: let the clock run by hands: `w.siege+=dt*[0,.35,.8,1][min(3,w.hands)]` (one guest alone: 40 s), and from siege > SIEGE-2.5 on `Z.parts.boards.shake(w,1)` every step plus one `bus.emit('z:bang',{v:w.q[0],win:w})` every .4 s, so that you see and hear it coming.
Check: t6.mjs mend 5 1: holds at least 30 s; mend 5 3: still falls in 10 to 13 s.
File: js/game/zombies/brain.js

### [B] One knife blow does not knock out a guest of round 1
Seen: knife 55, guest 90 health: 2 blows in round 1, 3 in round 2, 4 in round 3, 6 in round 5 (`node /tmp/zearly/t4.mjs`). In Black Ops round 1 is the knife round: one blow, best pay, all the risk. Here the knife pays 130 too, but you stand there for two blows, .53 s apart, and it hits back in the same time. The pistol needs 4 body or 2 head shots at no risk.
Cause: js/game/combat.js cut(): 55 for everybody; HP 90 in state.js.
Fix: in cut(), knife only (`!def`): against v.horde && !v.def?.solo `dmg*=1.7` (93.5). That gives 1, 2, 3, 3, 4 blows in rounds 1 to 5 on normal.
Check: t4.mjs prints 1 blow in round 1 and 2 in round 2. File: js/game/combat.js

### [B] "Crawl to a friend" and "Stay where you are" at the same time
Seen: z-down.jpg: two opposite orders on one screen, and the second note covers "You can still shoot" (only half of it can be read).
Cause: js/ui/zhud.js:132 always says crawl while a friend stands; js/game/zombies/allies.js:93 says stay when a bot is on its way.
Fix: zhud.js: if some bot's job is `kind:'help'` with `who===a` (a.bot of the friend, `.job`), the line under the clock is "<name> is coming" and nothing else; drop the notice in allies.js:93. One voice, one place.
Check: down with one bot: one line under the clock, no second note. File: js/ui/zhud.js, js/game/zombies/allies.js

### [B] Your friend is rich and lets you stand at a shut door
Seen: me at the Party hall door with 100 tickets, the bot with 3,000: 40 s, the door stays shut and nobody says a word; only when I walked away and came back did it open, 4 s later (`node /tmp/zearly/t10.mjs`, seed 3, once). Seed 11: the bot still had 6,930 tickets in round 4 before its first purchase (a Magnum for 500). Seed 3: 3,585 in round 4, still the first pistol (there I bought nothing myself, so its rule held it back).
Cause: js/game/zombies/allies.js:69 modest(): `d.wish>=2`; a wish is one visit (step(), line 177), and you must go away and come back.
Fix: in step(), while somebody stands within 2.6 m of a shut door without the tickets, count the time; after 1.5 s `d.wish=2`, and once per door `Z.ctx?.notice?.(name+' pays for the door','',undefined,friend)` when the friend sets off. That is a friend who saw what you want.
Check: t10.mjs: open within 12 s of the first visit. File: js/game/zombies/allies.js

### [C] No aim help for a gamepad toward guests behind a window
Seen: read in the code, not played: js/input.js:118 sets A.sees with World.los, which is false through every window (proof above, t8.mjs).
Fix: `A.sees=best.mode==='window'&&best.lane!=null||…`. Check: with a pad, the turn slows over a guest at the boards. File: js/input.js

KEEP: 1. The guests never freeze any more: two whole nights, no guest stood still over 1.5 s at a window without tearing, banging, pushing or reaching, the watchdog never had to help. 2. No safe spot: I stood on 39 high places in the lobby and the hall (stairs, balcony, stage, tables), put there by script, five guests around: the first blow landed on every one within 1.0 to 6.0 s (`t5.mjs 7 high`). 3. The rhythm: round 1 in 41 to 43 s, round 2 in 33 to 43, pinatas 21, round 4 46 to 50; running in a circle without a shot costs 2 hits in 80 s, walking 7 (seed 7, one run each), so kiting is a skill that pays.
NOT SEEN: how tearing looks and sounds from inside (the reel shows no guest AT the planks, only one already inside), the feel of a hit in motion, pads, frame rate, difficulties other than normal. The last guest as a crawler, kept away on purpose: still alive after 60 s, but taken away and brought in again after 7, 15 and 40 s (one run); I do not know how that looks. The fixes are proposals, I changed and tried none of them. Five of my 44 high spots lay inside the wall at z 12 and do not count.
