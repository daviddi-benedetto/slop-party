How it was measured: Node only. A frozen copy of the game with the old and the new bot.js, a scripted beginner against 5 rivals (/tmp/rivals17/stop.mjs). Normal, same seeds, 27 matches of 90 s before, 26 after: Castle (seeds 5, 6), Suburb, Neon Yard. The last small change (crown weight 8 to 15) came after that and was timed on 9 short matches only.
Stopwatch, before -> after: fights a minute 32.4 -> 31.2 · the person knocked out 1.37 -> 1.17 a minute · first hit after a start: Castle 8.0 and 8.5 -> 4.8 and 6.2 s, Suburb 8.7 -> 6.1, Neon Yard 12.2 -> 13.2 · still .45 to .55 % -> .42 to .65 %, no stuck spot in these runs.

bots14#1 DONE heard at 6 m running or sliding, 3 m walking, 1.2 m crouched. Walking up from behind, Suburb: 1.5 to 2.9 m in 43 of 43 tries (easy 20, normal 3, hard 20), before 3.7 to 7. Crouched and sprinting not tried on their own.
bots14#2 DONE they wait and walk round, and go on when it drops. Shots a second into a raised shield .45, 1.3 when down (128 s of raised shield; single runs .22 to .82). Hard: .52 against 1.42 in 13.5 s, so a third, not the quarter that was asked. Easy mostly keeps shooting, on purpose.
bots14#3 DONE fright, hop or slide, 1 in 4 looks the wrong way (hard 1 in 12). Time to face you, middle / 90 %: easy .53/.60 -> 1.0/1.22, normal .73/.92, hard .28/.32 -> .37/.50. The 90 % on normal is .92, asked was 1.1. Nearly out, some run: 26 of 80 on five maps.
bots14#4 DONE leader hunted 14 to 21 % of the time -> 25 to 39 %, the one who got them 20 to 29 % -> 31 to 48 % (middle 24 -> 40, so 1.7 times). The old leader number also counted the leader itself, who cannot hunt itself, so it is a little too low; counted right on hard: 17 -> 32 %. For a person the weights are smaller (4 and 8).
bots14#5 DONE bow, jump or spin, one habit each. 17 of 46 knockouts of the person (37 %).
bots14#7 DONE fists on easy 6 of 50 -> 1 of 49 knockouts. Blades count as "melee" in the reviewer's sum: with them 29 % -> 25 %, that part is the weapon and stays.
bots14#8 NO as the note itself says, no fix known. Knockouts a minute alive on easy 4.17 -> 3.43, one run, not a proof.
flow14#3 DONE (bot.js part) match point to the end, Castle, 3 matches, same seeds: 15.9, 3.5, 4 s -> 15, 8, 20 s. Crown and music are not mine.
flow14#8 DONE longest stretch alone with 2 rivals, Suburb, 3 matches: 6.6, 20.8, 6.5 s -> 8.3, 0, 5.8 s. Done with one rival who comes looking, not with a score of 14.
wishes14#2 DONE for Suburb: fair.mjs seeds 2, 5, 6: 8.0, 11.9, 11.1 s -> 7.5, 7.0, 8.3 s with 5 rivals. HALF for Neon Yard: rivals get within 10 m but often on another floor. Price: this clumsier beginner was knocked out 25 times instead of 19 in 12 minutes.
Event stuck: a goo bomb on a rival makes it dash or hop. Written, not tried.

NEW: [B] js/maps/Castle.js: the two thrones (x +-.8, z 47.1) hold a rival for 1.6 to 2.6 s now and then (2 times in early runs, none after a wider search for a way out).
NEW: [B] js/maps/NeonYard.js or nav: rivals circle under or over a person for 10 to 30 s without seeing them.
NEW: [C] js/game/bot.js: hard may have become harder: the person went down 12 times instead of 9 in 4 minutes. Too few to say.
UNSEEN: every gesture, fright and walk round a shield in a real picture; Brutal; split screen with several people; friends in Zombies only checked for errors (40 s).
