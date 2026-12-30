SCORE 6/10 against Overwatch 2 (10 = that HUD). One person in Rounds reads health, bullets, dash and shield from the sofa at once; but with 2 to 4 people the biggest news lies on top of the score, the Zombies card hand still has fixed 15 px words, and 75 cards share 13 icons.

Scale used below: share = letter size / height of the picture. Angles: a 55 inch TV (my assumption, the size is not known) at 2.5 m; under 16 arc minutes for a capital letter is hard work, 20 to 22 is comfortable.
TRAP for everybody who reads the reel: it is 540 lines high and `base()` in js/ui/hud.js never goes under .6, so the HUD in the reel is 20% too big against the picture (.6 instead of .5). On the TV the badge is 9.3% of the height, not 11%. Measured in the preview at 1920x1080: health 66 px (6.1%), bullets 76 px (7.0%), gun name 31 px (2.9%), "/18" 36 px (3.3%), keys and stack counts 26 px (2.4%).

### [A] Match point, "took the lead" and "YOU LEAD" land on the score race with 2, 3 or 4 people
Seen: p4-cards.jpg (real match): the note "... took the lead" lies under the heads of the race, the name is not readable. Preview at 1920x1080 with 4 people: MATCH POINT fills x 758-1162, y 39-105; the race x 705-1215, y 50-99. In the preview the words hide the scores, in the match the scores hide the words. 2 and 3 people have the same rule (read in the code, not photographed). hud14 wrote this in post #1007, it was never done.
Cause: js/ui/banners.js CSS, `.wd[data-n="2"] .wd-top,.wd[data-n="3"] .wd-top,.wd[data-n="4"] .wd-top{top:3.6vh}`. The race stands at 4.6vh and ends at about 10vh, scores under the heads included.
Fix: delete that rule, so all counts use 14.5vh; for 3 and 4 people cap the big letters at 5.5vh so they stay clear of the crosshairs of the upper views (these are at 25vh).
Check: hud preview with n=2 and n=4, import banners.js, `init(ui)`, `bus.emit('matchpoint',{a})`: the boxes of `.wd-top .wd-t` and `.race` must not cross, and nothing may reach below 22vh.
File: js/ui/banners.js

### [A] Zombies: the hand of cards has fixed pixel letters, the smallest on the whole screen
Seen: read in the code, no picture (the reel has none of this hand). Description 15 px, name 19 px, "Pick a card" 16 px, 13 to 17 px in split views, whatever the screen. On a 2160 px high page that is 0.7% for the description, at 150% Windows scale 1.0%, at 300% 2.1%. Which scale the TV uses is not known. The contract wants 2.1% as the floor and cards that fill the view. This is the owner's own complaint, "the text is too small now".
Cause: js/game/zombies/rounds.js:126-137 (`.zc-top`, `.zc-n`, `.zc-d`, `.zc-k`, `.zc-pic` 74px, width capped at 310px).
Fix: sizes from the view: `.zc-d{font-size:max(13px,calc(var(--vh)*2.4))}`, `.zc-n` 3.4, `.zc-top` 2.6, `.zc-k` 2.6, picture 11 (all `*var(--vh)`), width `calc(var(--vw)*24)` without the 310px cap, same for the split rules. Whether the hand should fill the view as in Rounds is a decision for the lead: here the player can still walk.
Check: `grep -n "font[^;]*[0-9]px" js/game/zombies/rounds.js` shows only `max(13px,...)`; picture at 3840x2160 and 1920x1080 must look the same.
File: js/game/zombies/rounds.js

### [A] Going down in Zombies: "Stay where you are" and "Crawl to a friend" at the same time, one note on another, and "You is down"
Seen: z-down.jpg, all in one picture: note "Tito is coming / Stay where you are", under the clock "Crawl to a friend", the tip "You can still shoot" half hidden behind the note, and in the feed "You is down" (also in z-down2.jpg). The player is lying there with 30 seconds and gets two opposite orders.
Cause: js/game/zombies/allies.js:93 (notice) against js/ui/zhud.js `down()` ("Crawl to a friend" whenever anybody stands). Tip: js/ui/zend.js:44 `.zt.up{top:7vh}` against banners.js `.wd-seat .wd-top{top:15%}`. Grammar: banners.js `tell(null,'down',a,'is down')` while `called(a)` gives "You"; same with "is up again" and "is out".
Fix: (1) zhud.js down(): if a helper has this person as job (`b.bot` ally with `job.kind==='help'&&job.who===a`; else remember the notice for 6 s) write "<name> is coming", else "Crawl to a friend"; drop the sub line "Stay where you are" in allies.js:93. (2) banners.js: `const be=a=>called(a)==='You'?'are':'is'` and use it in the three tell() lines. (3) zend.js: do not show the tip while `.wd-note` is in that seat, or give `.zt.up` top 24vh.
Check: preview `file=banners&state=down` for the grammar with the person as `a`; tools/zshot.mjs with the person knocked down: one order on the screen, no two boxes crossing.
File: js/ui/zhud.js, js/ui/banners.js (one line each in allies.js and zend.js)

### [B] Your cards on the HUD say nothing: 75 cards, 13 icons
Seen: counted in Node from stats.js CARDS: `speed` stands for 10 cards (Fast Feet, High Velocity, Slide Boost, Wall Runner, Dash Master, Ghost Dash, Blink Guard, Tiny, Speed Demon, Bull Rush), `target` 9, `shield` 9, `boom` 8, `heart` 7. In the preview two different cards stand side by side with the same green bullets. The cards ARE the player's choices; the HUD does not recognise them. At 27 px (2.5%) the icon is also the smallest picture of the HUD.
Cause: js/ui/hud.js `cards()` draws `icon(d.icon)`; `.cd svg` 27p, `.cards` 40p high.
Fix: draw the card's own photo, `cardImage(id,96)` from js/ui/cardpics.js (weapon rows already use `weaponImage` the same way), chip 52p high, picture 46p, rarity colour as the ground, keep the stack number. Newest card first to appear at 1.9 as now. Limit 6 chips plus "+n" with one person, 5 in split views.
Check: preview state=normal: six cards, six different pictures; chips end before x=430 of 1920; with 6 people nothing reaches the gun side.
File: js/ui/hud.js

### [B] Bubble Shield and Second Wind: no sign that they are ready
Seen: in the code only. Bubble Shield (epic) eats one hit and is back after 12 s; Second Wind saves your life once. hud.js never reads `status.bubble`, `status.bubbleT` or `status.winds`. The player cannot decide "I have my bubble, I go in". In Overwatch 2 every such thing has its own round clock.
Cause: js/ui/hud.js `cards()` redraws only when the number of cards changes.
Fix: the chip of BubbleShield gets a ring or a dark cover of height `1-bubbleT/stats.bubble`, bright and one pop when `status.bubble` turns 1; the chip of Second Wind goes grey (opacity .4) when `status.winds` is 0.
Check: preview with cards ['BubbleShield','SecondWind'], set status.bubble=0, bubbleT=6: half covered; =1: bright.
File: js/ui/hud.js

### [B] The crosshair disappears on sky, clouds and snow
Seen: contrast worked out from the colours in the code (#d9dde2 at .85): on sky #bfe3fb 1.01:1, snow 1.08:1, cloud 1.21:1, plaster 1.25:1; on dark walls 7:1. The dark hair around it has 2.5:1 but is only .75 px wide on each side at 1080p. p2-play2.jpg (right view, blurred hill and sky) and strip-12.jpg (sunny stone) show it: you search for it. Jump pads make people shoot at the sky all the time. An automatic reading of all pictures did not work (it often missed the ring), so no count.
Cause: js/ui/hud.js `sightRing()` and `duo(w,c,f,d=1.5)`.
Fix: keep his design, one thin light grey ring. Only the dark hair: d=3 instead of 1.5 and alpha .75 instead of .5 for this ring (not for the hit waves). Ring 2.1 to 2.6.
Check: preview `state=sheet` (four grounds, one nearly white): on every ground ring or hair has at least 3:1.
File: js/ui/hud.js

### [B] Who hit me from where: a small red arc on red walls
Seen: NeonYard-view4.jpg and NeonYard-ko.jpg (salmon arc on a red container), Stadium-dead.jpg (on red and white wood): with 12 health left you have to search for it. The arc for a small hit is 40 to 50 px long and about 10 px thick at 1080p, 112 px from the middle, gone after 1.25 s. In Node 1 of 12, 3 of 12 and 3 of 22 hits came from outside the view (3 matches, 5 bots, a bot's hands): then this arc is the only answer.
Cause: js/ui/hud.js `hitArc()`: h=.17+n*.3, w=9+n*8, colour RED with a thin pink core.
Fix: h=.28+n*.3, w=12+n*8, dark edge w+7 at alpha .85, core cream #fff1d6 at w*.4. Hits from more than 100 degrees off: stay 1.8 s instead of 1.25.
Check: preview state=hit over a red ground (`document.body.style.background='#c0392b'`): the arc is the first thing you see.
File: js/ui/hud.js

### [B] Knockout stamp lies on health with 5 or 6 people
Seen: p6-ko.jpg first view: the health "100" reads "10", the medal covers the rest; three more views in sheets/split.jpg have the stamp on health, gun name or dash. All at 540 lines, where the letters are at their 13 px floor; my run at 1080p timed out, so on the TV it is likely but not measured. With 4 people at 1080p it is free (stamp 1299-1580, health ends 1266, dash begins 1609), measured.
Cause: js/ui/banners.js `.wd-ko{bottom:10%}` in all views.
Fix: with 5 and 6 people `bottom:34%` and only medal plus name, no verb line (`.wd-who em{display:none}`).
Check: preview with n=6 at 1920x1080 and 960x540: boxes of `.wd-ko` and `.hp`, `.wn`, `.dials` do not cross.
File: js/ui/banners.js

### [B] The feed is the smallest text of a match
Seen: `--t2` = 24 px (2.2% of the picture, about 15 arc minutes) with one or two people, `--t1` = 20 px (1.9%, 12 arc minutes) with 3 to 6; measured in the preview with 4 people. The contract's floor for the HUD is 2.1%, names 2.6%. In Node, 5 bots, 3 matches: 15 to 27 knockouts a minute, up to four rows stand for 5.5 s each (four at once for 0 to 12% of the time).
Cause: js/ui/banners.js `.wd-feed{font-size:var(--t2)}` and the split rule with `--t1`; rowsMax 4.
Fix: 28 px (`calc(var(--t2)*1.17)`) with 1 and 2 people and 3 rows instead of 4; `--t2` with 3 to 6. Own rows live 5.5 s, rows without you 3.5 s.
Check: longest names ("Professor Paws x2 [gun] Granny Chomp"): left edge right of the goal box of the race (it ends near x 1364 of 1920 at the start of a match, worked out, not measured).
File: js/ui/banners.js

### [B] Low ammo is told only in the far corner
Seen: the number turns amber at a third of the magazine, nothing changes where the eyes are until 0, and then the gun reloads by itself. In Node the person had low ammo 5 to 13% of their living time. Doom Eternal and Call of Duty tell it at the crosshair.
Cause: js/ui/hud.js `ammo()` sets class `low` on the corner; `sightRing()` knows nothing of it.
Fix: the same ring, no new sign: tint it amber (#ffb52e) while `n<=max*.34`, one 180 ms pulse of 1.3 when it begins. Not for melee, not in the Playground.
Check: preview state=low (2 bullets): amber ring; after a reload grey again.
File: js/ui/hud.js

### [C] "Back in 12" under the crosshair right after you took the gun
Seen: strip-06.jpg, FrostLine-play1.jpg (in the middle of a hit, 50 damage), p2-cards.jpg: a cream box at 64% height, about the gun you just picked up. The least useful line of the game in the most expensive place.
Cause: js/ui/hud.js `prompts()`: shows whenever `seat.near` exists, ready or not.
Fix: when not ready, show it only if this person did not equip anything in the last 4 s and has stood there for .6 s.
Check: Node or preview: emit 'equip', near={ready:false,left:12}: no box for 4 s.
File: js/ui/hud.js

KEEP: (1) Health and bullets: 6 to 7% of the height, white with a dark edge, readable on every map picture I looked at. (2) The race at the top with living heads: who leads and how far to go in one look. (3) The answers at the crosshair: white, gold and red rings, the hit arc and the wincing face, and an empty middle.

NOT SEEN: a real TV and its Windows scale; the HUD at 3840x2160; 5 and 6 people at 1080p and one person with a full feed (both runs timed out in the picture queue); the Zombies card hand as a picture; how often the two orders for a fallen person meet (my Node nights were stopped by the clock); how the hit arc reads in motion; colour-blind players; the Playground's own panels.
