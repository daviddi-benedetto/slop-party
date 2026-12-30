SCORE 6/10 against Titanfall 2: the free moves are superb (nearly every roof in reach, no speed lost at stairs, landings, slide hops), but low ledges and door frames stop you dead, and your body does nothing to a rival it hits at 26 m/s.
Scripts: /tmp/moves14/*.mjs (h.mjs = a scripted person in the real game in Node, practice mode, no bots unless said). My tested patch for findings 2 and 3: /tmp/moves14/fix/js/game/movement.js (`diff` it with ours; a private copy, game files untouched). Synthetic floor = clean boxes, real movement code.

### [A] You run, slide, dash and jump into a rival and nothing happens
Seen: `node /tmp/moves14/tackle.mjs` (Stadium, one still rival, one run each): sprint 13.5 m/s, slide 18, dash 26, and a fall from 5 m onto his head. He moved 0.23 / 0.17 / 0.08 / 0.05 m, health stayed 100, no event at all, so no sound, no puff, no wobble. The most physical moment in the game has no answer. (Titanfall 2 kicks, Party Animals bumps.)
Cause: js/game/physics.js `move()`: bodies only nudge apart softly (max 5 m/s, "a dash goes straight through"); nobody checks speed between bodies.
Fix: in movement.js after `W.move(a,dt)`: for every living actor b that is not a mate, `b.protect<=0`, flat distance < (a.radius+b.radius)*1.05 (for a dash test the segment old pos to new pos), height difference < 1.3, once per b per 0.6 s, s = flat speed of a: slide and s>12, or dash: push b along a's direction with 9 m/s flat and 4.5 up, `b.knocked=.35`, damage 15 through combat's `damage`, a keeps 85% of its speed. Falling faster than 6 m/s onto a head: a.vel.y=7, a.jumps=1, damage 20, push b 3 m/s sideways. Then `bus.emit('tackle',{a,v:b,pos,dir,kind})` and listen for it with a thump, stuffing puff, camera kick, rumble. Zombies: push, 40 damage. Numbers are a first guess, play them. movement.js is imported by combat.js: check for a circular import, else do the damage in a listener in combat.js.
Check: tackle.mjs must show 2 m or more for slide, dash and stomp and an event for each; a shielded rival blocks it.
File: js/game/movement.js + js/game/combat.js (sound and puff: js/sfx/move.js, js/fx/trails.js)

### [A] A step of 38 to 58 cm is a wall, and without Shift every step is a wall
Seen: `node /tmp/moves14/trace.mjs`: sprint into a ledge of 30, 36 cm: walk over it. 40, 50 cm: speed 0 for as long as you hold W (91 pictures in a row). 60 cm to 1.29 m: hop over by itself. 1.35 m: stop. Running WITHOUT Shift: blocked by everything from 40 cm up, and "Auto sprint" is off by default, so a beginner hits this first. Real places (snag3.mjs, W+Shift only): Castle moat rocks and kerbs (-5.8,-2.2,24.5; 0.8,-2.2,24.5; 5.7,-2.2,20.4: 45 cm), Castle -12.4,0,16.6 (50 cm), Suburb -19.2,0,25.7 (40 cm), Frost Line 20.2,3.5,4.3 (55 cm), Slop Palace x -13.7, y 5.9, seven places (50 cm).
And all six Castle parapets I measured are 1.32 m high: 2 cm above the 1.30 limit, so the wall walk never lets you hop off by running.
Cause: movement.js:132. The hop needs `a.hitWall`, but a ledge under about 55 cm touches the round bottom of the body (contact normal steeper than physics' WALK .64), so hitWall is null. `sprint&&` shuts out runners. The limit is 1.3. The angle limit -.8 means more than 37 degrees off square does not count.
Fix (written and tried): replace `const h=a.isMe&&sprint&&…?a.hitWall:null;` and the `if(h&&…)` by
`const go=a.isMe&&il>.5&&!low&&!dashing&&m.fast>T.run*mm*.7&&m.fastT<T.coyote,h=go?a.hitWall:null;`
`if(go&&(h?!h.ghost&&Math.abs(h.y)<.6&&ux*h.x+uz*h.z<-.55*Math.hypot(h.x,h.z):sp<m.fast*.6)){vault(a,m,dt,ux,uz,il,1.42);if(m.vault>0){a.onGround=false;m.groundT=9;a.jumps=1}}`
Check: trace.mjs in my copy: every ledge 0.4 to 1.35 m is hopped with and without Shift, a 1 m crate up to 50 degrees off (was 35). Castle: runs that end dead at a ledge under 1.6 m went from 594 of 4712 (12.6%) to 322 of 3720 (8.7%); what is left I did not sort out (inner corners, no room to land, started too close). Look that nobody runs off a parapet by accident along the wall walk: if it annoys, use 1.42 only while sprinting.
File: js/game/movement.js

### [A] Door frames and posts eat your speed
Seen: `node /tmp/moves14/door.mjs`, synthetic 1.6 m doorway, sprint 13.5: 50 cm off the middle 12 m/s, 60 cm 8, 70 cm 5, although your middle still fits through. A 50 cm post: brush it with half a shoulder (40 cm off) and you drop to 6 m/s, 30 cm off to 2. In a chase that is the death you do not understand. The file's own first rule says "speed you earned is never stolen".
Cause: physics.js `move()` takes away the speed into the contact; nothing in movement.js gives it back when only the shoulder touched.
Fix (written and tried), one line after `W.move(a,dt)`: `if(a.isMe&&il>.3&&!dashing&&a.hitWall&&!a.hitWall.ghost&&Math.abs(a.hitWall.y)<.3&&m.fastT<T.coyote){const s=Math.hypot(v.x,v.z);if(s>1&&s<m.fast*.97&&!side(p.x,p.y+.5*sc,p.z,ux,uz,1.2)&&!side(p.x,p.y+1.3*sc,p.z,ux,uz,1.2))setFlat(v,m.fast*.97)}` (the way ahead of your middle is free for 1.2 m = it was only the shoulder).
Check: door.mjs in my copy: doorway 60 cm off 12 (was 8), 70 cm 11 (was 5); post 30 cm off 11 (was 2), 40 cm 12 (was 6). Then run tools/tests/stuck.mjs and one wall run along a wall with windows.
File: js/game/movement.js

### [B] A prison in Neon Yard: the snack bar counter
Seen: my random breaker (143 lives of 14 s) got onto the harbour snack counter and stayed 4 s. Second check, jail2.mjs: standing at 43.8,1.1,2.2 with 16 to 24 directions, jumps and a dash you get 0.1 m away. Only somebody who presses crouch gets out. Seen once by chance, the trap itself confirmed twice.
Cause: js/maps/NeonYard.js:145: counter top 1.10 m, awning block from 2.72 m: 1.62 m of room for a body of 1.65 m, stools in front.
Fix: awning block `L.block(43.95,3.05,3.4,1.3,.3,4.4)` (raise the drawn awning by the same .33), or close the gap: make the counter block 2.72 high. Better for all maps: in movement.js, when `a.lowCeiling` is set, stand low by itself also when `hitWall`/no way out; physics sets it only when the feet are on the ground.
Check: `node /tmp/moves14/jail2.mjs`, line "crouch 0": more than 5 m.
File: js/maps/NeonYard.js

### [B] Water is painted floor for your legs
Seen: water.mjs, Suburb pool: 1.0 m of water over the floor (floor -1.3, surface -0.3), sprint 13.5 m/s all the way through; the only events are the ordinary step and land. No water rule in movement.js, physics.js or js/sfx/move.js (searched). Splash and duck belong to @suburb16 (#1214), this is the leg half.
Fix: `level.water=[{x0,x1,z0,z1,y}]`; in movement.js, on the ground with the surface more than .5 m above the feet: top speed x .7, jump x .85, no slide start, but speed you bring in fades only 12 m/s per s (so a dive carries you). Emit `wade{a,on}` for sound and rings. Castle's ankle-deep moat: sound and rings only, full speed.
Check: water.mjs: 9 to 10 m/s in the pool, 13.5 in the moat.
File: js/game/movement.js + js/maps/Suburb.js

### [B] Every floor sounds the same under your feet
Seen: in code only, I cannot hear here: js/sfx/move.js:103 calls 'step' with speed and foot, never with the floor; snow, ice, planks, tiles, grass, metal and water share one sample. The dust already asks the floor (`groundAt` in js/fx/trails.js; its colours are @juice14's find #1212). Titanfall and CoD tell you by ear where the other one runs.
Fix: in move.js ask the same `groundAt(a.pos).surf` and tint the one sample: snow lp 1400 + soft noise 90 ms; planks add tone 150>90 Hz; metal add triangle 620>480 Hz, 80 ms; tiles rate 1.25, lp 6500; grass lp 1800, g x .8. Same for land and slide.
Check: play 'step' for five floors, five clearly different sounds.
File: js/sfx/move.js

### [C] Dash while it is loading: no answer
Seen: code only: movement.js forgets the press after .15 s, no event; hud.js has no "not yet" for the dash dial (the zombies HUD has `nope` for prices).
Fix: in movement.js, when I.dash comes and a.dash.cd>.15: `bus.emit('nodash',{a})`, at most every .25 s; HUD shakes the dial 6 px for .2 s, a short dull click. If cd is under .3 s, keep the press and dash when ready (dashBuffer .15 to .3).
Check: press twice in a second: one dash, one shake. File: js/game/movement.js + js/ui/hud.js

KEEP: (1) Speed in the open: 13.5 m/s after 9 frames, slide 18.2, slide hop holds 20 m/s for as long as you keep the rhythm, landings and stairs cost nothing. (2) Climbing: with jump, double jump and walls alone my person stood on 99 to 100% of the roof cells in Castle, Frost Line and Stadium; what it missed in Suburb and Neon Yard lies nearly all on the outer border line (not looked at one by one: 11 m2 at -1.9,15.8,-0.5 in Neon Yard). A 5 to 9 m canyon carries you up 23 m in 6 s. (3) Forgiveness: jump works 7 frames after an edge and 8 before a landing; jump 1.28 m, double 3.32 m, 20.9 m far; full turn-round in the air in under half a second.
NOT SEEN: no picture or video of my own, so landing feel, camera roll and streaks are only read in code, not felt. No sound heard. No real pad or mouse. Slop Palace roofs, ladders and split screen not tested. Pads only on Castle and Frost Line (13 pads, all throw you to a useful height; no pad threw me out). Ice: my run hit an obstacle after 6 m, so I only know it takes about .8 s to reach 12 m/s instead of .15. The hole in the Castle moat (@castle16, #1215) I did not find again: my breaker fell out 0 times in 150 lives.
