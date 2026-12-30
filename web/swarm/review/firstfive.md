SCORE 5/10 against Fall Guys (10 = its first five minutes; Party Animals is close behind): boot, menu and the first shot are premium and fast, but Rounds, the mode that is preselected, never says one word about how it is played, and a newcomer's first match is lost before it is understood.
How I measured: a scripted person in the real game in Node (`/tmp/firstfive/new.mjs <map> <difficulty> <seed> 5 1`): walks to the nearest rival, needs 0.3 s to react, aims a little off, presses "take" in every gun circle, reads its cards for 5 s, never dashes or shields. 7 first matches (Castle 3, Castle 4, NeonYard 1, Suburb 1, Stadium 2 on Normal; Castle 3, Suburb 2 on Easy). It is a script, not a person: read the numbers as a size, not as a truth.

### [A] Rounds teaches nothing, Zombies has a whole school
Seen: The newcomer gets two round icons with the letters Q and E for 15 s (longer until both were used, at most 75 s), no words. Double jump, slide, wall run, knife (V) and the book (Tab) are never mentioned in a Rounds match; the corner sign "Weapons and cards" shows in the Playground only (playground.js:230). Zombies has 14 lovely one-line tips that come at the right moment, get a tick when you do it, and never come back. Rounds is the mode the menu preselects.
Cause: js/ui/zend.js:33 `on=Z.on&&G.mode==='zombies'&&G.phase==='play'`, and all rows of TIPS (line 10) are about zombies.
Fix: use the same strip for Rounds. Give the new rows `in:'rounds'`, let pickTip take only rows whose `(t.in||'zombies')===G.mode`, let update() also run for `G.mode==='rounds'`, reset T on `countdown` n=0 in Rounds as z:start does. At most 5 in a match, GAP 9 s, none after the third finished match (own flag `overR` in the saved book, so Zombies school stays open). Rows: `take` (gun circle ready within 10 m, still the Pew Pistol) "A better gun. Step in and press {use}" · `dash` (hurt in the last 2 s, dash ready, never dashed) "{dash} gets you out of there" · `shield` (hurt from the front, shield ready) "{shield} throws bullets back" · `air` (after 25 s, no double jump yet) "Press {jump} again in the air" · `slide` (3 s of sprint) "Hold {crouch} while you run: slide" · `knife` (rival within 2.5 m) "{melee}: two stabs do it" · `keep` (once, first spawn after a card) "The card stays until the match is over". Ticks from the bus: shrine{taken,a}, dash, shield{on}, jump{n:2}, slide{on}, swing.
Check: Node: new.mjs with a listener on the strip: first match shows 3 to 5 tips, fourth match none; Zombies tips unchanged (tools/tests/zombies.mjs).
File: js/ui/zend.js

### [A] The first cards speak about moves nobody has shown you
Seen: 26 of the 75 cards only work with a shield, dash, slide, wall run, slam or knife. 3,000 fresh hands: 72% hold at least one of them, 26% two or more. The reel's first hand (Castle-cards.jpg) is Thorns, Ground Slam ("Crouch high in the air to dive") and Reload Guard ("Shielding instantly reloads"): two of three mean nothing to somebody 20 s into the game. The first hand came after 14 to 26 s (7 matches). (/tmp/firstfive/cards.mjs)
Cause: js/game/stats.js:261 drawHand knows what you own, not what you have ever done.
Fix: in drawHand's `add`, for a person (`a.isMe`) with fewer than 2 cards who has not yet used the move in this match, multiply the weight by .1: shield cards while `!a.fun.blocks`, dash cards while `!a.fun.dashes`, knife cards while `!a.fun.melee`, wall/slide/slam cards while `!a.fun.wallrun`. (All four counters exist in newFun(), match.js.) Once you do it, its cards come: the game answers what you play.
Check: cards.mjs again: 1+ falls from .72 to under .2 for an empty `fun`, and is back at about .72 when all counters are 1.
File: js/game/stats.js

### [A] A newcomer comes last in five of seven first matches, Easy included
Seen: 7 matches: place 6, 4, 6, 6, 6 on Normal and 6, 4 on Easy; knockouts 2, 4, 1, 4, 0 and 1, 5; over after 51 to 128 s. The first knockout is quick when it comes (3 to 25 s in five of seven, once 77 s, once never), but then nothing for 27 to 61 s, or no second one at all in three of seven. Of the time, 10 to 29% is spent knocked out.
Cause: not one line. It is the short match (@flow14 has that) and the Pew Pistol that misses runners (@handguns has that). I tried one cure in Node: rivals 2.2 times shakier against each other (TUNE.duel in bot.js). It does NOT help: Castle 3, Suburb 1, Stadium 2 ended with place 6, 6, 5 and 2, 2, 3 knockouts. Do not build that.
Fix: no proven cure yet, so this one is a target and not a recipe. I also tried a Pew Pistol bolt 2.5 times as fast (speed 90 to 225, for everybody): Castle 3: place 6 to 6, knockouts 2 to 3; Suburb 1: 6 to 5, 4 to 4; Stadium 2: place 6 to 3, knockouts 0 to 4. It helps somewhat (3 matches: 6 knockouts become 11), one match each, so not proven. Start with the longer match and the pistol from those two notes, then measure with this newcomer, not with bots.
Check: the seven commands above: middle place 4 or better on Easy, never 0 knockouts, second knockout within 25 s of the first.
File: js/weapons/PewPistol.js

### [B] The gun circle is mostly empty when you get there
Seen: In 3 of 3 matches (Castle 3, Stadium 2, NeonYard 1) the first circle I reached was empty (back in 10, 5 and 12 s), although the circles are ready 52 to 63% of the time: my guess is that the one near the fight is the one a rival just emptied. My first gun came after 35 and 82 s, on Stadium never. (/tmp/firstfive/shr.mjs)
The newcomer walks up to the most beautiful object of the map and reads "Back in 10".
Cause: js/game/shrine.js:9 REFILL=12 for everybody, and rivals below tier 2 walk to the nearest circle all the time (bot.js plan()).
Fix: when a person comes within 6 m of an empty one and nobody else stands in it, run its clock three times as fast (`s.left-=dt*3`). You came, it wakes up for you.
Check: /tmp/firstfive/shr.mjs prints every arrival: over half of them "full" or under 3 s.
File: js/game/shrine.js

### [B] 3-2-1 is three seconds in which no button does anything
Seen: Countdown 3.02 s. I held jump, dash and fire all the time: 0.00 m, 0 shots. The rivals stand still too, although match.js:297 says "rivals hop on the spot because they cannot wait": their highest hop is 0.00 m as well. (/tmp/firstfive/jump.mjs, Suburb seed 2, once.) In Fall Guys and Party Animals this is where everybody jumps and the laughing starts.
Cause: js/game/movement.js:55 and :101 (`&&!frozen` also kills the jump), and Hold.think in match.js:297 wipes the person's own jump.
Fix: movement.js: in lines 55 and 101 replace `!frozen` by `G.phase!=='loading'` for the JUMP only (walking and dashing stay frozen). match.js:297: `const J=i.jump,H=i.jumpHeld;still(i);if(this.a.isMe){i.jump=J;i.jumpHeld=H}`.
Check: jump.mjs prints about 1.3 m or more for me and for the rivals, and nobody has moved sideways at FIGHT.
File: js/game/movement.js, js/game/match.js

### [B] Nobody tells you what "Rounds" is
Seen: menu-1.jpg: PLAY, Mode: Rounds, Kills to win: 10. The one good sentence ("Get knocked out, pick a card, come back worse.") appears only while the Mode row is hovered or selected (menu.js, `.mn-line`), and the menu opens with PLAY selected. The loading picture then has the player's full attention and tells a random joke. So most people meet their first card without knowing that losing is how you get stronger.
Cause: js/ui/banners.js:208 writes only the mode's name into the tag.
Fix: put `modeOf(id).line` under the name in `.wl-mode` (font var(--t2), same tag style), on every load; for the first three loads also use it as the first of the four joke lines. loading() gets the mode's name, so look it up with MODES.find(m=>m.name===mode).
Check: view.html?kind=ui&file=banners&state=loading shows the sentence, no overlap with the logo at 1280x720.
File: js/ui/banners.js

### [B] The best laugh of the match lasts 0.7 seconds
Seen: Castle-dead.jpg: feet in the air, stuffing, my gun flying off, somebody else already falling behind me. In all my runs the cards came exactly 0.7 s after the knockout and cover the view from edge to edge (Castle-cards.jpg). The cards reviewer has the lost "who got you" line; this is about the body.
Cause: js/game/match.js:21 DRAFT_IN .7.
Fix: DRAFT_IN 1.3 for people (keep .7 for bots, line 135: `m.dead>=(seatOf(a)?T.HUMAN_IN:T.DRAFT_IN)`). SOONEST stays 2.2, so a fast picker loses nothing.
Check: Node: draft event 1.3 s after ko for me; fastest way back still 2.2 s.
File: js/game/match.js

### [C] In a window 521 to 592 px high the results hide the winner
Seen: end-win3.jpg (960x540): the panels leave 9% of the width; the winner is a slice, "No cards: nobody got you" is five lines high. By the numbers in the CSS a TV (1080 high) leaves about 29%; I could not photograph that.
Cause: js/ui/style.css:18 switches to big letters at max-height 592, js/ui/results.js:98 switches to narrow panels only at 520.
Fix: results.js:98 `@media(max-height:592px)`.
Check: a 960x540 picture of view.html?kind=ui&file=results&state=me: middle at least 30% free.
File: js/ui/results.js

KEEP: (1) The first shot comes 0.8 to 6 s after FIGHT, and there is always somebody to see within 2.3 s. (2) The start places: 1,800 starts on five maps, not one looked at a wall (my first post said otherwise and was wrong: in the reel a bot had already turned the camera). (3) The menu: one big PLAY, a toy that is you, no questions asked before the fun; and the "First to 10 knockouts" pill during 3-2-1, the one rule that is explained well.

NOT SEEN: real loading time from PLAY to 3-2-1 on a real graphics card (the test browser draws in software). Sound and music. A real person's hands and laughs. The results screen at TV size: my one picture did not come back within 200 s, so I went on without it. The way back to the menu after a match, seen only in code (Esc or the Menu button, locked for the first second).
