SCORE 6/10 against Party Animals' menus: warm, readable and nearly complete with a pad, but the first two buttons a console player presses (A, then Menu) both do the wrong thing.
How it was tested: the real index.html, 1280x720, driven only by a made-up Xbox pad (navigator.getGamepads) picture by picture; script /tmp/menus14/drive.mjs, output /tmp/menus14/drive.txt.

### [A] "Gamepad: press A to join" starts the match instead
Seen: menu-1.jpg, bottom right, says "Gamepad: press A to join". With no pad known yet, the very first press of A pressed PLAY (menu got the class `go`, seats stayed at 1). Nobody joins; a match starts on settings the player never saw, and no ring was on screen before (data-nav was "mouse"). Seen once in the run, and the code says the same.
Cause: js/ui/menu.js `joinHint()`, last branch (no pads): the words are wrong. js/input.js `poll()`: a pad that becomes player 1 sends its first press on as Enter in the same picture.
Fix: (1) menu.js: with 0 pads write "Gamepad: press any button". (2) input.js, where `this.padI=p.i;break` is set: if `inMenu` and `document.documentElement.dataset.nav!=='keys'`, also do `p.was.set(p.held);p.navWait=true` (as `stray()` does), so the first press only wakes the pad. (3) menu.js, `bus.on('device')`: for 'pad' call `setDevice('pad','keys')`, so the ring appears around PLAY. The second A starts the match.
Check: fresh browser, pad unknown, tap A: no `play` event, ring on PLAY. Tap A again: `play`. With lastDevice 'pad' saved, the first A may still start.
File: js/input.js, js/ui/menu.js

### [A] The Menu button (Start) on the title locks a lone player out of PLAY
Seen: one pad, main menu, Menu pressed: 2 seats, P1 = keyboard, P2 = the pad. After that D-pad down does nothing (focus stays on PLAY) and A opens P2's wardrobe; `play` was not reachable with the pad. The plate that explains it stays 5 s. Menu again undoes it (tested), but a player on a sofa has no keyboard and does not know why.
Cause: js/input.js line 286: `(n===1||performance.now()-this.deskAt<12e4)`: one pad is enough to split, even if keyboard and mouse were never touched.
Fix: make the rule the same as the sign (joinHint only offers Menu while keyboard or mouse was the last thing touched). In `poll()`, just before `this.padAt=performance.now()`: `this.fresh=this.deskAt>this.padAt`. In line 286 replace the bracket by `this.fresh` (both start at -1e6, so it is false for a sofa player). Then Menu falls through to Escape = the ring on PLAY.
Check: only a pad, tap Menu: seats 1, focus on PLAY. Press a real key first, then Menu as the pad's first touch: still splits.
File: js/input.js

### [B] The results can be skipped by the jump button after one second
Seen: read in the code, my test of it never left the queue. One second after the last knockout "Rematch" gets the focus, and A is jump: whoever is still tapping A starts the next match and never sees who won. B (crouch) leaves for the menu in the same way.
Cause: js/ui/results.js line 9 `LOCK=1000`; line 142 `if(age*1000<LOCK)return true`.
Fix: `LOCK=2200`, and take A or B only after both were let go once since the screen opened (in `key`: refuse until 300 ms have passed without a press).
Check: call `show()`, send Enter every 150 ms for 4 s: no `play` event. Pause 0.4 s, one Enter: `play`.
File: js/ui/results.js

### [B] A held stick never stops at the end of a list
Seen: D-pad down held for 4 s on the main menu: 33 moves, over PLAY 4 times. You overshoot Settings, the last row, and land on PLAY. Mario Kart stops a held direction at the end and wraps only on a new press.
Cause: js/ui/kit.js `move()`: `let n=best||far`, also for repeats. Same in js/ui/customize.js `go()` (modulo).
Fix: kit.js: hand `e.repeat` from `onKey` to `move(s,dx,dy,rep)` and use `best||(rep?null:far)`.
Check: hold down 4 s from PLAY: 7 moves, rests on Settings. A new press goes to PLAY.
File: js/ui/kit.js

### [B] Six buttons on the main menu are dead and silent
Seen: Y, LB, RB, LT, RT and View on the main menu: no move, no `ui` sound, nothing. Left and right on PLAY also: nothing. X deals a whole new character, and no sign says so. In this game's own rule the world answers everything.
Cause: js/ui/menu.js `show()`: the scope's `key` knows only X; js/ui/kit.js `move()` returns silently when there is no neighbour.
Fix: menu.js `key(e)`: KeyQ / KeyE = `ui.map._adjust(-1/1)` from anywhere (the picture answers at once). `update()`: seats[0].tap 'lt' / 'rt' = `stage.turnToy(-9/9, seats[0])`, as in the wardrobe. kit.js `move()`: no neighbour and not a repeat = `replay(a,'sp-no')` plus a soft `sfx('hover')`.
Check: each of the buttons gives a change on screen or a sound.
File: js/ui/menu.js, js/ui/kit.js

### [B] The wardrobe hides its best buttons, and the names of things are the smallest text
Seen: opened with the pad, only X, Y and B carry a button picture (caps shown: X, Y, B; no LB / RB). LB / RB change the drawer and LT / RT turn your toy, and nobody is told; Settings does show LB and RB at its tabs. Without RB the way from a shirt back up to the drawers is one press per row of tiles. The names under the pictures and of the seven drawers are 20 px at 1080p (cz-tab-Wear.jpg: 13 px at 720p), the size meant for side notes, under a tile that is mostly picture.
Cause: js/ui/customize.js line 141 (`cz-top`, `cz-secs`): no caps. CSS `.cz-opt small` and `.cz-sec`: `var(--t1)`.
Fix: in `drawFull()` put `h('span.sp-tab-key',keycap({kb:'Q',pad:'LB'}))` and the RB one left and right of `cz-secs` (class exists, hidden for the mouse), and at the right of `cz-top` a small `LT` `RT` pair with the `restart` icon, only `[data-device=pad]`. Both names to `var(--t2)` (24 px), long ones may take two lines.
Check: shot of `view.html?kind=ui&file=customize&state=bear:wear` with data-device=pad: four more caps, no name cut off.
File: js/ui/customize.js

### [B] Sliders crawl
Seen: worked out from the code, not timed: Stick speed runs from 0.3 to 2.5 in steps of 0.05 = 44 steps. A held D-pad gives a step after 0.36 s and then every 0.11 s, so end to end takes 5.1 s; Field of view (60 steps) 6.9 s. Both are the settings a pad player tunes first.
Cause: js/input.js last line of `feed()` (`navT=.11`); js/ui/kit.js `slider()` adjusts by one step for ever.
Fix: kit.js `slider()`: count calls less than 200 ms apart; from the 6th on use 3 steps, from the 14th on 6. The first presses stay exact.
Check: hold right on Field of view from 60: at 120 in under 2.5 s; a single press still changes it by 1.
File: js/ui/kit.js

### [B] The focus mark is thin, and it looks different on every screen
Seen: main menu (/tmp/menus14/focus.jpg, own picture): a white line on a cream panel, so only a navy line of 2 px at 720p shows, plus a slightly darker row. Settings: an amber line, on cream and amber. Wardrobe: a dark line. Three marks for one thing; from a sofa you search for it. Party Animals and Mario Kart have one fat mark that moves and swells.
Cause: js/ui/menu.js CSS `[data-nav=keys] .mn [data-f]:focus::after` (white .2rem, navy .16rem, `animation:none`); js/ui/style.css line with `sp-ring` (amber .22rem, and `.sp-row:focus::after` without animation); js/ui/customize.js CSS `.cz .sel::after` (ink .22rem).
Fix: one mark: border .32rem `#24406b` with a .12rem white line outside, on all three, and a 120 ms pop when it arrives (scale 1.03 to 1). Focused row on the main menu full amber `#ffb52e` instead of `#ffd795`.
Check: one shot of each of the three screens at 960x540: the focused thing is found within a second.
File: js/ui/style.css, then remove the own rules in js/ui/menu.js and js/ui/customize.js

### [C] You cannot type your own name with a gamepad
Seen: in the code (my run hit another row, so not proven by play): A on the name field gives a random name, "Keep" then stores the look under it. There is no letter picker anywhere, and no word on the field says what A does.
Cause: js/ui/customize.js line 155: `rename(randomLook().name,true)` when the pad presses.
Fix: small step: the dice icon and an A cap at the right end of the field when data-device=pad, so A is read as "another name". Real step for later: left and right change the letter, A takes it.
Check: Looks drawer with a pad: the field says what A does.
File: js/ui/customize.js

### [C] Quit has no second question; credit links are dead
Seen: in the code. In the Windows app Quit stands right of Settings and one A closes the game, while "Main menu" in a match asks "Leave the match?" first. In Settings, Credits, A on a link does nothing and makes no sound in the app: the app refuses new windows.
Cause: js/ui/menu.js `quit=` calls `desktop.quit()` directly. desktop/app/main.js line 60 `setWindowOpenHandler(()=>({action:'deny'}))`; js/ui/settings.js `link()` has `sfx:'none'`.
Fix: menu.js: first press sets the label to "Really quit?" for 2.6 s (as `sure()` in settings.js), second press quits. settings.js `link()`: with `self.desktop` or a pad, make it plain text that only takes the focus to scroll.
Check: one A on Quit leaves the app open; no Credits row that ignores A.
File: js/ui/menu.js, js/ui/settings.js

### [C] News: the D-pad jumps over the middle of a long update
Seen: estimated from set-6.jpg and the text, not measured. In "Updates" the only thing in a post that takes the focus is the heart at its bottom. Version 1.3 is about 1180 px high at 720p (picture plus 9 items), the window for it about 420 px: one press down goes from the top to the heart, some 340 px of text pass unread. The right stick can scroll there, nobody says so.
Cause: js/ui/squeaker.js `update(u)`: one `focusable`; js/ui/kit.js `move()` then uses `scrollIntoView`.
Fix: squeaker.js `key(e)`: ArrowDown / ArrowUp first scroll the feed by 60% of its height while the next focusable thing is further away than that, and only then move the focus.
Check: D-pad down from the tabs: every item of 1.3 is on screen at least once.
File: js/ui/squeaker.js

KEEP:
1. Nothing is a dead end: with the D-pad all 8 rows of the main menu can be reached, B in the wardrobe leads back to the very button you came from, and the focus was never lost in my run (drive.txt).
2. The wardrobe on a pad: RB goes straight to what you are wearing in the next drawer, X deals a new toy, Y takes it back, B is done.
3. The first look: one column, one amber button, big characters on their island, the mode explained in one line on the map picture.

NOT SEEN: my second run (Settings page by page, sliders by the clock, News, wardrobe names) and four small checks never came out of the shared picture queue. So Settings, News, results and credits are judged from the reel and the code. Not tested at all: the pause menu and the weapon shelf with a pad, two to six pads at once, a pad whose battery dies, a real gamepad on a real television, the Windows app, loading times. The wardrobe photos came slowly here (1 of 10 in 9 s), which is this machine, not proof.
