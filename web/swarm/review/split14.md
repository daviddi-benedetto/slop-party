SCORE 5/10 for split screen for 2 to 6, against Halo 3 / TimeSplitters 2 on one sofa (10 = those). The base is excellent (own eyes, own ears, own cards, fair spawns, the game never stops for one person), but small views cover your health and bullets at the best moment, nobody can have their own stick settings, and nobody can sit down or get up during a match.

### [A] Six people, one setting for every stick
Seen: "Invert up and down", stick speed, aim help and rumble count for everybody. One person who inverts makes the game unplayable for the rest, or cannot play. The code already reads a personal value (`seat.prefs`), but nothing writes it: `grep -rn prefs js` finds two lines, both in js/input.js (6 and 8).
Cause: js/ui/settings.js:221 `controls()` writes only G.settings; openPause(seat) (settings.js, "With several people: whose button was it?") knows who pressed Menu and offers nothing personal.
Fix: in openPause(seat), when G.seats.length>1 and seat.device.kind==='pad', add under Resume a small group with the person's colour and name, "Your gamepad": Stick speed (.3 to 2.5, step .05), Invert up and down, Aim help (0 to 1, step .25), Rumble. Each writes `seat.prefs={...seat.prefs,[id]:v}`, starting from `seat.prefs?.[id]??G.settings[id]`. Keep it for the evening with save('prefs'+seat.i,…) and load it on 'join'. input.js already reads all of them per seat.
Check: 2 pads, player 2 pauses, turns invert on, resumes: seats[1] looks the other way, seats[0] as before.
File: js/ui/settings.js

### [A] Your own knockout covers your health and your bullets
Seen: 6 people (5 have views of the same size): the KO medal, "You folded" and the name lie on the health number, the dash and shield signs and the bullets for 1.4 s, exactly when the next one shoots. p6-play2.jpg (lower right: the health number is gone), p6-play3.jpg (lower left and lower right), p6-ko.jpg (upper left). With 4 the medal touches the health bar (p4-play3.jpg, upper left). With 2 it was not in the reel.
Cause: js/ui/banners.js, CSS `.wd-ko{…bottom:10%…}`: the same line as the HUD. At 960x540 the free gap between health and signs is about 78 of 320 px, the stamp is about 185 px wide.
Fix: add `.seat[data-n="3"] .wd-ko,.seat[data-n="4"] .wd-ko,.seat[data-n="5"] .wd-ko,.seat[data-n="6"] .wd-ko{bottom:auto;top:24%}` and for 5 and 6 `.wd-medal{width:3.2em;height:3.2em}` with its letters at 1.25em. It then ends at about 36% of the view, above the ring (50%) and below the score line. "X got you" may stay: the dead have no HUD.
Check: 6 people, force a knockout for each view (steps in tools/reel.mjs, scene p6): health, signs and bullets readable in all six.
File: js/ui/banners.js

### [A] Nobody can sit down or get up during a match
Seen: Node, the real input.js with made-up gamepads (/tmp/split14/pad.mjs, Castle, seed 5): a fourth pad presses A, then Menu, in a running match: no event, no sound, no word. A guest holds B for 3 s: nothing. A pad dies: the game stops for all and says "turn your gamepad on"; if somebody presses Resume, the toy stands still for the rest of the match (bot=false, 0.0 m in 40 s) and its view stays as dead space.
Cause: js/input.js:271 `stray()` returns unless G.phase==='menu'; `lost()` gives a seat up only in the menu; the pause screen has no "leave" for one person.
Fix, in this order. (1) Answer first, one line in stray(): during a match `bus.emit('notice',{text:'You can join after this match',color:'#ffb52e'})`, at most every 4 s. (2) Pause with several people: for guests the button "I am going (a bot takes over)" -> seats.leave(seat), then resume. (3) When somebody resumes while a pad is still gone: leave(that seat) after 8 s, like GRACE in the menu. Leaving works today: /tmp/split14/leave.mjs: 4 -> 3 views, the bot takes the toy, score kept, 0 errors. (4) Joining for real: the new person takes over the bot with the fewest knockouts. Tried in Node by hand (`join()`, `q.actor=bot; bot.isMe=true`): drafts arrive in the new view, 0 errors; main.js must then also make rig, vm and camera as in play() (line 89), and match.js must set `a.bot=null`.
Check: pad.mjs again: A) gives a notice, B) and D) end with a bot in the toy and one view less.
File: js/input.js and js/ui/settings.js for 1 to 3; js/main.js and js/game/match.js for 4

### [A] News for everybody is hidden behind the score line
Seen: p4-cards.jpg, top middle: "… took the lead" lies behind the heads and the track; you read "e took the lead", never who. Seen once in the reel, but the places always overlap for 2, 3 and 4 people. MATCH POINT uses the same place.
Cause: js/ui/banners.js CSS `.wd[data-n="2"] .wd-top,.wd[data-n="3"] .wd-top,.wd[data-n="4"] .wd-top{top:3.6vh}`; the score line starts at 4.6vh and is about 8vh high (js/ui/hud.js `.race`).
Fix: `top:13.5vh` instead of 3.6vh for 2, 3 and 4. With 4 people the note then ends at about 19vh, the upper rings are at 25vh.
Check: 4 people, `bus.emit('lead',{a:G.actors[0]})` and `bus.emit('matchpoint',{a:G.actors[0]})`, one picture each: every letter free.
File: js/ui/banners.js

### [B] Six people: the score line hangs in one person's window and does not say who you are
Seen: p6-ko.jpg, p6-play2.jpg: the line covers the top quarter of player 2's view, its heads spill into view 1 and the goal into view 3. Eight heads overlap, and one "0" is written for all who have 0. To find your own score you search a head of 24 px in somebody else's window.
Cause: js/ui/hud.js `strip()` (scale .76 for n>4) and `race()`: all actors queue, the number once per score.
Fix: (1) every person's own knockouts at their own badge: in makeHud a `<b class="big ol">` at the lower right edge of `.badge` (font-size p(34)), `text(E.mine,a.kos||0)`, shown when n>1 and the mode is not Zombies, pop on ko. (2) For n>4 scale .6, `top:1.4vh`, and only heads of people here plus the leader (`V.filter(a=>seatOf(a)||a===lead)`, others display:none): about 400 of the 640 px of that view. (3) With 3 and 5 people the free cell already shows the table (js/ui/results.js `standings`): hide the line there completely.
Check: 6 people at 1920x1080: the line lies inside view 2, every view shows its own number.
File: js/ui/hud.js

### [B] A name over your head gives you away, bots have none
Seen: in Rounds, everybody against everybody, a person's name hangs over them up to 60 m away, always at the same size; in p4-ko.jpg "Stan" stands over a roof edge where only ears look out. With 6 people a toy at 60 m is 11 px high and its name 22 px. Bots carry no name, so on a mixed sofa people get hunted and bots hide. Node, 4 people and 3 bots, 90 s (/tmp/split14/tag.mjs): a person's name is on screen in 30% (Castle) and 31% (NeonYard) of all looks, in 15% more than 8 degrees away from the ring. Halo shows a rival's name only when you aim at them.
Cause: js/ui/hud.js `friends()`: `t.see` = alive, under 60 m, line of sight.
Fix: when G.mode is not 'zombies', show the name only if the target is within 6 degrees of the ring (|x| and |y| on screen under .12) or you hit each other in the last 2 s; fade .15 s. In Zombies leave it.
Check: tag.mjs with the new rule: more than 8 degrees off = 0 without a hit.
File: js/ui/hud.js

### [C] Rivals get very small from four people on
Seen: worked out from camera.js verticalFov() at 1080p, a toy of 1.65 m at 20 m: alone 86 px, two 57, four 43, six 33. The view angle stays at 85 for everybody.
Cause: js/game/camera.js:187 `set` ignores the number of seats.
Fix: `const set=clamp((+(G.settings?.fov)||85)-(G.seats.length>2?8:0),50,130)`: 43 becomes about 50 px, 33 about 38. Not more, or corners get blind.
Check: G.seats[0].camera.fov with 4 people about 48 instead of 54.5 while standing; somebody plays one round.
File: js/game/camera.js

KEEP:
- One person never stops the others: cards are chosen in your own view while everybody plays on; back in the fight after about 3.4 s (longest 4.0 s in 240 s with bots at the pads).
- Ears per person: the nearest person's ears, own sounds on their side of the television, and quieter with more people (js/audio.js `share`, `seatPan`).
- Fair places to come back: 80 returns of people on NeonYard and Castle, none in the sight of a rival looking their way, nearest rival 16 to 18 m (middle value). And the table in the free cell with 3 and 5 people.

NOT SEEN: one own picture (5 people, Castle) was asked for and gave nothing within 4 min 40 s; real frame times with 4 and 6 people (reel: NeonYard about 215 to 225 draw calls alone, 1062 to 1183 with six; Castle 410 to 500 alone, 1054 to 1172 with four); two people one above the other; the free cell with 3 and 5 people as a picture; Zombies in split screen; the menu while people join; real gamepads and real loudspeakers.
