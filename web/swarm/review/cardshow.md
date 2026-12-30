SCORE 6/10 against Slay the Spire (card reward) and Hearthstone packs: the deal, the size and the slam are close to premium, but the screen takes a card for you when you are still clicking, and after the pick nothing tells you what you now have.

### [A] A person who is still shooting takes the middle card unread
Seen: I drove the real card screen (view.html?kind=ui&file=draft, locked mouse, 3 px of movement per step, clicking 4, 6 and 8 times a second, three start phases each). 9 of 9 runs took the middle card, 0.43 to 0.60 s after the deal, so 1.1 to 1.3 s after the knockout. The last card had been face up for only 0.07 to 0.24 s. In a shooter everybody is still clicking when they fall. This is the only upgrade choice in the game and it is gone.
Cause: js/ui/draft.js:113 `ready` = age > .42, but the third card lands at .36 s (wait .03+i*.065, +.2). The mouse starts at W/2, H*.94, which is on the middle card. By reading, not by a finished run: a pad has the same hole, the middle card is selected at .45 s (line 168) and A (jump) takes it; in split screen RT (fire) takes it too (line 153).
Fix: in class Deal keep `this.quiet` = age of the last refused press (0 in show()). `get ready(){return this.live&&this.age>.7&&(this.age>1.3||this.age-this.quiet>.3)}`; every press refused since the deal, also the ones before .7 s, sets quiet. The number keys keep the plain .42 because they are deliberate. A refused press in down() or act('take') also answers: the selected card gets `c.rz.kick(20)` and the hover tick, so no press is swallowed silently. In split screen let only A take, not RT.
Check: repeat the clicking loop: no pick before 1.3 s at 4 to 8 clicks a second; one single click at .8 s still takes at once.
File: js/ui/draft.js

### [A] After the pick the game never says what you just got
Seen: Suburb-back.jpg and Castle-back.jpg, the first moment back in play: the only trace is an icon about 34 px wide in a 960 px picture, no name, no words. The slammed card itself is on screen from .12 to .40 s after the press and is covered by a white flash for the first .24 s of that. The icon does have a hop, but it plays at the moment of the pick, while the display is hidden; you come back .45 to 1.0 s later (measured, 26 drafts). The burst at respawn is rings and stars at your own feet, and the big floating card icon is left out for yourself on purpose.
Cause: js/ui/hud.js:143 calls cards(a) also while dead (line 141 sets `dead`, line 39 makes it invisible). js/ui/banners.js has no listener for `card`. js/fx/auras.js cardBurst skips the own view (`if(!r.me||!a.alive)`).
Fix: (1) banners.js: `bus.on('card',…)`: for the seat of e.a in mode rounds, `news(panel(s),{text:name,sub:description on one line,color:rarity colour,time:2.2})`; name, words and colour come from cardInfo(id), exported by draft.js. (2) hud.js:143: `if(alive)cards(a)`, so the hop happens when you can see it.
Check: a picture .5 s after respawn shows the card's name and its line; the icon is larger than its rest size in the same picture.
File: js/ui/banners.js and js/ui/hud.js

### [A] Who got you is wiped off after 0.7 s
Seen: the plaque "Zuri got you with the Longshot, right in the face" is built to stay 3.4 s. The cards come .68 s after the knockout (26 of 26 drafts measured) and remove it. About eight words in .68 s cannot be read. After that the head only says "OOPS! Pick one". In a party game the name of the culprit is the reason to shout across the sofa.
Cause: js/ui/banners.js:181 `bus.on('draft',…ungot)`; js/game/match.js T.DRAFT_IN .7; js/ui/draft.js:109 fixed text "Pick one".
Fix: draft.js: listen to `ko`; if e.v belongs to a seat, keep {name, team, gun} on its Deal. In show() the head says "<Name> got you" in the rival's team colour with "Pick one" behind it; own fault: "You got yourself". Keep one line; under 320 px of view width show the name only.
Check: picture 1.5 s after a knockout by a rival: the name is readable in the head. Fall off the map: no wrong name.
File: js/ui/draft.js

### [B] Three cards are a reading test, not a one-second choice
Seen: an average hand has 24.5 words (15,000 hands at an even score; 26 when behind). At about four words a second that is six seconds. The match runs on: a person who takes 7 s is down for 8.1 s and the rivals made 3.25 knockouts in that time; the full clock costs 13.1 s and also 3.25 (4 drafts each, one seed, so a rough size, not an exact number).
Cause: draft.js words() and CSS `.dc .sc-desc b{font-size:1.18em}`: the number that decides is hardly larger than the words around it. Cards without a number have no headline at all.
Fix: when a line starts with a number (+30%, +20%, +1), set that number as its own block at 1.9 times the word size, above the rest; keep the words at the current size. fit() must count that line as 1.9 lines. Red Dot Sight, Ricochet, Hot Barrel and Fast Feet show the difference.
Check: Castle hand (Thorns, Ground Slam, Reload Guard) and NeonYard hand (Hot Barrel, Twins, Red Dot Sight) at 1 and 6 people: no overflow, the number is the second thing you see after the toy.
File: js/ui/draft.js

### [B] The epic card arrives like any other: no suspense
Seen: deal at .20 s (my picture, post #1211): all backs are the same blue. The whole reveal of three cards is over in .36 s, in seat order, so an epic can be first and the last flip a common one. The epic flash is 80% white over its own text just when the player starts reading (.42 s long). At an even score 35% of hands hold an epic or a tier 2+ gun, 57% when you are behind, so this is the most repeated high point the game has.
Cause: draft.js:124 `wait:.03+i*.065`; `.dc-back` has one colour; landing flash opacity .8 for 420 ms.
Fix: order by rarity in time, not in place: wait = .03+rank*.065 with the best card last; if top is 2, add .22 s to its wait and let its back glow in its own colour (`.dc-glow` at opacity 1 from the moment it leaves the bottom edge). Flash .45 for 260 ms. Whole deal at most .65 s, and `ready` counts from the last landing.
Check: step to .35 s with an epic in place 1: the two others lie, the epic is still in the air with a purple glow. All three readable at .9 s.
File: js/ui/draft.js

### [B] When the clock runs out you get a rival's favourite, not the card in your hand
Seen: the card you have highlighted plays no part. With the middle card highlighted, the clock gave exactly that card in 33.4% of 16,000 hands: pure chance.
Cause: js/game/match.js:138 `pickCard(a,taste(a,m.hand))` uses the taste table of the bots. The selection (`this.sel`) never leaves draft.js.
Fix: in Deal.update(), after the clock lines: `if(!this.picked&&this.sel>=0&&this.left<=.06){this.take(this.cards[this.sel]);}`. Nothing highlighted: keep today's rule.
Check: highlight card 1, wait 12 s: you get card 1.
File: js/ui/draft.js

### [B] With a gamepad nothing says how to choose
Seen: keyboard people get 1, 2, 3 on the cards. In p2-cards.jpg, p4-cards.jpg (lower right) and p6-cards.jpg the gamepad person gets "Pick one" and three cards, no button, no stick. The rest of the display shows RB and LB to the same person.
Cause: draft.js:74 hides `.dr-key` for pads and puts nothing in its place.
Fix: when the seat is on a pad, put the round A cap on the selected card at the place of the number (kit.js keycap, the same look as the display). One cap, it moves with the selection.
Check: p4 picture: the selected card of a pad person carries A, the keyboard person still sees 1 2 3.
File: js/ui/draft.js

### [C] The head tab lies on the middle toy
Seen: Castle-cards.jpg (Ground Slam boot cut at the top), NeonYard-cards.jpg (Twins). Worst in p6-cards.jpg: the tab is 33 px of a 270 px view and hides the top of the middle picture, which is only about 83 px high.
Cause: draft.js layout(): the tab height moves only the toy of the middle card, the window stays under it.
Fix: with a view lower than 400 px set the head to 70% size and let it leave after 1.6 s (the clock brings it back for the last 5 s).
Check: p6-cards at 2 s: all three toys free.
File: js/ui/draft.js

### [C] A gun card in split screen looks like a power-up and does not say it replaces your gun
Seen: p4-cards.jpg, lower right: Longshot is tagged "Epic", alone it would be "Epic weapon". No text says that your present gun goes. Rare in effect: 23% of hands hold a gun, and in 8% of those you already carry a found one.
Cause: draft.js:136 cuts the label at the first space when w/T < 15.
Fix: for weapons use the short label "Gun" instead of the rarity, the frame already shows the rarity. If the present gun is not the Pew Pistol, add the line "Swaps your <gun>".
Check: the same p4 hand shows "Gun" on Longshot.
File: js/ui/draft.js

KEEP: (1) Cards from edge to edge with one toy each, the best part of the game's look, at 1 to 6 people. (2) The slam: card, shake, ring, stars and rumble in .12 s after the press. (3) Everybody chooses in their own view while the others play on; nobody waits for anybody. Also good: only 6% of hands are all common, a card from the last hand returns in under 3%.
NOT SEEN: sound by ear (read only: deal, hover and pick each differ by rarity). The gamepad button masher and the text sizes at 1080p: both runs hung in the busy picture server, so the pad part of the first finding is from the code. Real frame rate of the deal. Phone upright. The 3 s of rest after a weapon pick (how the new gun is shown in the hand).
