SCORE 5/10 against Call of Duty Black Ops, Free-for-All (10 = that game). The race itself is good (lead changes, wins from last place, no dead time), but it is over in under two minutes, the climax lasts five seconds, and the last knockout is not shown to you when you lose.

How measured: 30 matches in Node to 10 knockouts, Castle, NeonYard and Suburb, with 2, 5 and 7 rivals, plus 12 with a better player and about 30 to compare fixes. "11 rivals" does not exist: modes.js allows 7, 8 toys in all. The player was my own code, not a bot's brain: "beginner" = .45 s reaction, 2.6 degree hand, 4.5 s to read the cards; "good" = .24 s, 1.1 degree, 2.5 s. Rivals normal. Script: `cd /tmp/flow14 && node sim.mjs Castle beg 2:3,5:4,7:3 100 10` (map, who, rivals:matches, first seed, knockouts to win), sums: `python3 an2.py`. The same seed does not repeat exactly from run to run, so trust the medians, not one match.

### [A] The default match is a trailer: about 110 seconds, two cards
Seen: Rounds with the menu's own settings (5 rivals, first to 10). 12 matches of the beginner: median 110 s, shortest 78, longest 152 (a later run had one of 58 s). 7 rivals: median 90 s. In that time the beginner had a median of 3.5 knockouts, 2.5 times down and only 2 cards; the first card came between 18 and 73 s, median about 41 s. The mode's own line is "Get knocked out, pick a card, come back worse", and it ends before there is a build. 58 % of all knockouts with 5 rivals were made with the starting Pew Pistol; 19 of 60 rivals still carried it at the end.
First to 20 on Castle, same player, 4 matches: 201, 206, 226 and 364 s, 7 to 12 cards, pistol share 16 to 42 %. That is a match with a build in it. First to 15: 191, 201, 214 s. With 2 rivals first to 10 is already fine: median 222 s.
Cause: js/game/modes.js, line of `rounds`: `targetDefault:10` whatever the number of rivals; rivals knock each other out about 17 times a minute with 5, 28 with 7.
Fix: the default follows the number of rivals: up to 3 rivals 10, 4 or 5 rivals 20, 6 or 7 rivals 30 (all in the list already; 30 with 7 is reckoned from 28 knockouts a minute, not played). In modes.js `targetDefault:20` and export `targetFor=n=>n<4?10:n<6?20:30`; in js/ui/menu.js:13 and where the rivals stepper changes, use `targetFor(bots)` as long as the person has not touched "Kills to win" themselves. Careful: menu.js keeps the old 10 in the saved settings (`per.rounds.target`), so somebody who played before never sees the new default unless an untouched 10 is replaced once.
Tried as well and not enough proof: rivals who shoot worse at each other (TUNE.normal.duel 1.2 to 2.4): first to 10 took a median of 160 s instead of 112 (8 matches against 16), but first to 15 no longer than before (161 to 205 s, 4 matches). Leave that number alone.
Check: 5 rivals, 10 matches in Node: median between 180 and 300 s, my cards median 6 or more.
File: js/game/modes.js, js/ui/menu.js

### [A] You lose and never see how: the last knockout is not shown
Seen: 12 matches of the good player, 7 lost. At the moment of the last knockout: victim in view 0 of 7, winner in view 1 of 7, in 6 of 7 neither. The time slows down, "ZURI WINS" stands over whatever wall you were looking at for 2 s, then the podium. The beginner lost 29 of 30 matches, so for a beginner this is the normal ending. Black Ops ends every match with that shot.
Cause: js/game/camera.js:120, `finalko` only calls slowmo; the camera goes to somebody else only at `matchend` (camera.js:121), 2 s later (match.js, T.END_WAIT).
Fix: the winner camera (mode 'win', camera.js:252, "a clean cut, then glide in") can do this already. Line 120: `on('finalko',e=>{this.slowmo(.2,.85,.5);if(e?.a&&e.v&&e.a!==this.me&&G.seats.length<2)this.show={who:e.a,at:null,yaw:Math.atan2(e.a.pos.x-e.v.pos.x,e.a.pos.z-e.v.pos.z)+Math.PI+.5}})`: the camera stands behind the winner's shoulder, on the far side from the victim, so both are in the picture (dir(), camera.js:234, was read for the sign; look at it once in a picture all the same). Line 121 must then also set `this.mode=''`, so that the podium gets its own clean cut. Then T.END_WAIT 2 to 2.8 when the winner is not you.
Check: start with `kills=1`, let a rival win: the picture 0.5 s after `finalko` shows the winner and the falling toy, the one after `matchend` the podium as today. When you win, your own eyes stay.
File: js/game/camera.js (and one number in js/game/match.js)

### [A] MATCH POINT comes when it is already over
Seen: 12 beginner matches with 5 rivals, seconds from the first match point to the end: median 5.3, 6 of 12 under 5 s, 3 of 12 under 3 s. The big words stay 2.3 s and the timpani start after .4 s, so at 1.7 s (beginner), 1.3 and 0.4 s (good player) the end cut them off: 3 of 24 matches. "Stop Zuri!" is an order nobody can carry out: you do not know where Zuri is, and the other rivals do not care either.
Cause: js/game/bot.js, `choose()` and `plan()` never look at `G.match.point`; nothing in the world marks that toy (only the head on the strip in hud.js wears a crown). js/music/player.js:42: the "point" mood is 18 % more volume, that is 1.4 dB, which nobody hears.
Fix, three small ones: (1) bot.js `choose()`: `if(o===G.match?.point&&!o.isMe)s+=16` and count helpers against it only with 2 instead of 7; `plan()`: when there is a point holder who is not me and not a person, and nobody is in view, and hp over 40: `route` to it as 'hunt'. For a person at match point leave it as it is, they are watched by 2 already. (2) fx/auras.js: a gold toy crown, .35 m wide, .35 m above the head of G.match.point, turning slowly, drawn through walls at 35 % so everybody can find it. (3) player.js: in mood 'point' `cur.el.playbackRate=1.06`, back to 1 otherwise, and 1.4 instead of 1.18.
Tested in Node, only (1), as a patch from outside (`HUNT=16 node sim.mjs Castle beg 5:4 103 10`, code at the top of sim.mjs, ready to copy): 8 matches with 5 rivals on Castle and Suburb, match point to end 6.4 to 33.7 s, median 19 s; without it 16 matches, median 5.3 s. The match itself: median 135 s instead of 112.
Check: the crown is on the right toy within one picture after `matchpoint`, moves with it, and goes at `finalko`; the music is audibly faster.
File: js/game/bot.js, js/fx/auras.js, js/music/player.js (three separate jobs)

### [B] Rematch: everybody you had a score to settle with is gone
Seen: the results offer Rematch, and the next match is five strangers with new names and faces. Three starts in a row with the same options in Node (/tmp/flow14/own.mjs): 5, 5 and 5 rivals, of 15 names only Bathtub Benny and Olaf came twice, by chance. Zuri who beat you by one point does not come back. Nothing says "1 : 2", nothing is remembered for Rounds at all (Zombies has a best round, results.js:149). There is a payback line inside a match, but the best payback, the next match, starts from zero. This is the missing reason to press Play again.
Cause: js/game/match.js, startMatch: `list.push(makeActor({...stranger(list,t.c,…)}))` for every start, also when `o===G.playOpts` of the match before.
Fix: keep at module level `let cast=null` = {n,mode,rivals:[{name,char,look,team,wins}],you:wins}; fill it in finish(). In startMatch, when mode and number of rivals are the same and less than 10 minutes passed: use those instead of stranger() (skip one whose colour a person took), but swap the last one in the table for a stranger, so there is always a new face. Send `cast` along in `matchend`; results.js writes one chip under the ribbon: "Zuri 2 : 1 You". First notice of the next match when the winner comes back: "Zuri is back", sub "Won the last one".
Check: Node: startMatch twice with the same options: n-1 names the same, wins counted; a new mode or number: all new.
File: js/game/match.js, js/ui/results.js

### [B] Losing says nothing about you
Seen: end-win2.jpg is the good case. When you lose, the ribbon says "ZURI WINS!" and that is all; your place is a small round number in the table. In 3 of 12 matches with 5 rivals the winner was ahead of the second by one single knockout, and nobody says so. "One more and it was yours" is the sentence that presses Rematch.
Cause: js/ui/results.js, show(): `text=mine&&!team?'YOU WIN!':nameOf(wr)+' WINS!'`, no line for the loser.
Fix: one chip under the ribbon (the class `sp-chip rs-sub` exists, used for the night). First that fits: gap 1 or 2: "2 knockouts short"; you led at any time in the last 30 s: "You had it until 1:48"; last at half time and in the top three: "From last to third"; else your best number: "Longest shot 41 m" from r.fun. For the winner: gap 1: "By one knockout". match.js has to remember `mt.ledAt` (time I last led) and `mt.half` (my place when somebody reaches half the target): two lines in score().
Check: four states in view.html?kind=ui&file=results with made-up tables.
File: js/ui/results.js, js/game/match.js

### [B] The turn of the story is not told
Seen: in 5 of 12 matches with 5 rivals the winner was not first at half time, twice fifth and once last (Suburb seed 105, picture /tmp/flow14/arc.jpg: Zuri sat at 1 for 50 s, then made 9 knockouts in 50 s). Texts in that whole match for the room: "took the lead", one "needs 3 more", MATCH POINT 3 s before the end. All 30 matches: 1.3 to 3.9 messages a minute, most often "took the lead". Half time, a comeback, two at match point together (3 of 12) look like any other moment.
Cause: js/game/match.js, score(): knows only leader, three to go, streak 5 and 10, match point.
Fix: three more lines in score(), each once per match: half the target reached first: "Halfway. Zuri leads with 5"; somebody who was last at half time takes the lead: "From last to first" in their colour, big when it is you; second toy at match point: text "MATCH POINT x2", sub "Next one wins". Only with target 10 or more.
Check: replay 10 matches in Node and list the `notice` events: none twice, never two within 1.5 s.
File: js/game/match.js

### [B] Reading your cards costs you the race
Seen: a beginner who needs 4.5 s to read three cards is down 5.7 s each time; in that time 5 rivals make 1.6 knockouts between them, of 10 that end the match. Being down took 4 to 26 % of the match (median about 10 %). The good part of the mode punishes whoever enjoys it.
Cause: js/game/match.js, T.AUTO 12 and nothing slows down; bots choose in .6 to 1.5 s.
Fix: do not pause the world; make up for it. The seconds that a person spent on cards come back as start protection. In respawn(), before place() because revive() clears it: `const slow=seatOf(a)?clamp((a._m.dead-T.SOONEST)*.5,0,2):0`, then `a.protect=T.PROTECT+slow`. The longer match of the first finding does the rest (1.6 of 20).
Check: Node: pick after 1 s: protect 1.5; pick after 6 s: 3.5.
File: js/game/match.js

### [C] With 2 rivals there are holes
Seen: 9 matches with 2 rivals: 17 stretches of more than 4 s with nobody within 25 m and no shot, longest 19.9 s (Suburb seed 103), and up to 43 s without a shot of mine or a hit on me. With 5 rivals only 2 such stretches in 12 matches, longest 7.6 s; with 7 one in 9.
Cause: Suburb is large, and bots with nobody in view go for the nearest rival, who is mostly the other bot (js/game/bot.js, plan(): `d*.5` for distance, 17 for each hunter).
Fix: in plan(), with at most 3 toys alive and a person who had no shot or hit for 8 s: that person counts 14 less. Not with more toys.
Check: 9 matches with 2 rivals, no stretch over 10 s.
File: js/game/bot.js

KEEP:
1. Coming back is right: 0 of about 100 times down of my player came within 3 s of the start (rivals: 5 % with 7), median 5 s from start to the next fight, also with 2 rivals.
2. The race is open: 2 to 3 changes of the lead per match, first to 5 wins only 7 of 12, wins from fifth and last place, cards slightly better for those behind. Do not add more help from behind.
3. The strip on top with the heads and the silly awards: one look tells who is where, and everybody gets a joke at the end.

NOT SEEN: FrostLine and Stadium; first to 5, 30, 50 and endless; several people at one screen; the feel of the slow motion and the sounds (Node has none); the ending when you lose as a picture (the reel only has a win). My beginner won 1 of 30 and my good player 5 of 12; both are code, so that says little about a real person.
