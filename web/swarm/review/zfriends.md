SCORE 5/10 against Black Ops Zombies (4-player co-op; 10 = that game). Fair spawns and clean small HUDs, but every friend who joins leaves less to do for everybody, and nobody ever needs saving.

All numbers: Node, seed 7, people played by bot hands (real people shoot worse, so real crowds stand a little longer). Command: `node /tmp/zfriends/plan.mjs <Map> <people> <seconds> [start round]`; if /tmp is gone: boot({map,people,bots:0}), count living Z.horde and people without a zombie within 25 m, every half second.

### [A] More friends, less to do
Seen: zombies alive per person, average over the round. Stadium: 2 people 1.0 (r1) and 1.3 (r2), 6 people 0.3 and 0.6. Castle round 9: 2 people 8.3 each, 6 people 2.1 each. Share of the time in which a standing person has no zombie within 25 m: 2 people 18 to 23 %, 4 people 27 to 28 % (Castle, Suburb), 6 people 35 % (Neon Yard, Frost Line) and 40 % (Stadium).
Cause: js/game/zombies/rounds.js. (1) R.focus is chosen once per group, so a whole group comes in for ONE person and the others wait. (2) BEAT.GROUP adds only .7 per person and stops at 12. (3) the cap is RULES.MAX_ALIVE 24 for two people and for six. (4) BEAT.REST (9 s in round 1) is the same for everybody.
Fix: six small changes in rounds.js, tried in a private copy: GROUP `clamp(Math.round(1+n*.5+p*1.2),2,8+p*2)`; cap `Math.min(RULES.MAX_ALIVE+Math.max(0,p-2)*4, …)`; in one(): `place((R.behind||team().length<3)&&R.focus&&standing(R.focus)?R.focus:lonely(), …)`; `live>Math.max(few,p>2?p:0)`; `BEAT.REST(n)*(p>2?.55:1)`; gap divisor `(1+.3*(p-1))`. With one or two people GROUP grows a little (p=1 +.5, p=2 +1) and with two the gap divisor goes from 1.12 to 1.3: keep both old formulas for p<3 if those are already tuned.
Result of the copy: Stadium 6 people r1 0.9, r2 1.1, r4 1.5 each, time alone 40 -> 16 %; Castle round 9 2.1 -> 2.9 each, most at once 22 -> 33. Side effects to handle: the pinata round shrinks from 33 to 16 s (raise PINATAS from .4 to .7 per person), and one zombie of 294 came in 5.4 m from somebody (seen once; the old code's closest was 8.5 m).
Check: same command, 6 people: at least 0.9 each in round 1, time alone under 20 %. Frame time with 40 alive and 6 views is NOT measured: do that before keeping the +4 per person.
File: js/game/zombies/rounds.js

### [A] Nobody goes down, so nobody gets saved
Seen: five runs with 4 or 6 people in rounds 1 to 4 on all five maps and one with 6 people in rounds 9 and 10 on Castle: 0 downs, 0 revives. The only down in the unchanged game was with 2 people (Suburb, second 189, helped up 8 s later). Bot hands, one seed each; real people will fall more often, but the best moment of the mode is missing from a normal evening.
Cause: the crowd per person falls (above), while DAMAGE 40 and SPEED(n) do not know how many people play. js/game/zombies/state.js RULES.
Fix: first the crowd fix. It alone gave 1 down and 1 revive in the same Castle run. If that is still too soft, SPEED for p>=4: count the round as n+1. Leave health and damage alone.
Check: Castle, 6 people, start round 9, 150 s: 2 to 6 downs, no lost game.
File: js/game/zombies/rounds.js, then js/game/zombies/state.js

### [B] You cannot give a friend tickets
Seen: Neon Yard, 6 people, after 200 s: 460, 10, 350, 1380, 140, 1220 tickets. The one with 10 stands at a machine and nobody can help. Four or six people on one sofa will ask for exactly this.
Cause: js/game/zombies/tickets.js share() runs only when somebody leaves the sofa; there is no use on a living friend.
Fix: per person one addUse{kind:'gift',pos:friend.pos,r:1.6,hold:.5,pay:false,prio:-1}, label for people only: `Give <name> 100` when the giver has 100 or more and the friend is standing, ok; act: take 100 from the giver, give(friend,100,'share') (raw, never doubled). prio -1 keeps it behind guns, drinks and help. Sound and flying number exist (z:tickets).
Check: two people, 500 each, hold use for 0.5 s: 400 and 600; next to a drink machine the prompt is still the drink.
File: js/game/zombies/tickets.js

### [B] With 3 or more people you never see how your friends are doing
Seen: z4-a, z4-b, z4-c: no friend anywhere in the HUD, no health, no tickets. z4-c: the yellow player is at 60 health and the other three pictures say nothing. A friend shows up only once already on the floor.
Cause: js/ui/zhud.js friends(): `if(G.seats.length>2&&!b.down){… display='none'; continue}`.
Fix: also show a friend (small face with the health ring, no number) while health is under 50 %, and 2 s longer: replace `!b.down` by `!b.down&&!(b.alive&&b.hp<b.maxHp*.5)`. .small .fr already hides the number.
Check: view.html?kind=ui&file=zhud&players=4 with one actor at hp 40: three pictures show the face with an amber ring.
File: js/ui/zhud.js

### [B] The boss may walk in right on top of you
Seen: the boss spot lies 9 m from the start on Castle, 10 m on Frost Line and Stadium (26 on Suburb, 28 on Neon Yard). In the copy with the fix he came in at 11.1 m in plain view on Stadium (seen once).
Cause: js/game/zombies/rounds.js birthday() accepts his spot when nobody is nearer than BEAT.NEAR = 6 m; spots.js asks only for q.d>=9.
Fix: in birthday() `nearest(P)>=14`, else place(lonely(),false,true). In spots.js boss: `q.d<16` instead of `q.d<9`, falling back to 9 if nothing is found.
Check: print Z.plan.boss for the five maps: 16 m or more of walking; z:spawn how 'gate': nearest person 14 m or more.
File: js/game/zombies/rounds.js, js/game/zombies/spots.js

### [C] The tickets float alone in the middle of the small picture
Seen: z4-a, z4-b, z4-c: the ticket number hangs at 55 % of the height, about 45 pixels above the gun's name, over the fight, while the top right corner is empty. In z4-a (blue) it is because the second gun's line stands between; in the others the gap is empty.
Cause: not found for certain; js/ui/zhud.js corner() hangs .zt into hud.js' right-hand box, .z2.off is display:none, so the gap comes from the box in hud.js.
Fix: for .small put .zt top right (as .zl already moves top left).
Check: picture with 4 people: tickets top right, nothing between gun name and top edge.
File: js/ui/zhud.js

KEEP: (1) Fair spawns on all five maps: 0 to 6 % came in where somebody could see it, nearest 8.5 m, median 16 to 20 m. (2) spots.js: all six drinks, six guns, four box places and the Slopinator found on every map, on clean walls (looks .87 to 1), cheap things near the start. (3) Night light in the small pictures (seen on Castle only): z4-a to z4-c are blue, warm and readable, no black corner.
NOT SEEN: the split-screen HUD with 6 people and the revive picture (my two HUD pictures were not ready in time), frame time of any kind, revive with real hands under attack (bots took over my idle people in two tests, so I threw those results away: letting go early, bleeding out, how long somebody who is out waits), lamps on Suburb, Neon Yard, Frost Line and Stadium, card picking with 5 or 6 people.
