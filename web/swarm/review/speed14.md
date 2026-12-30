SCORE 6/10 against DOOM Eternal (10 = its locked frame rate). Outside its freezes the game holds 60 on the owner's PC, but half of an ordinary picture's triangles are things nobody can see, and sharpness at 4K depends on a Windows setting.

How it was measured: Node (`/tmp/speed14/*.mjs`, seed 5), the counts in `/tmp/reel/reel.txt`, the owner's PC in `/tmp/freeze/report.md`. No GPU milliseconds exist for anything below: "triangles" and "calls" are counted, savings in ms are NOT measured. The machine was very busy (load 45), so single step times are rough. The freezes belong to @freeze16 and are left out.

### [A] Boxes, pads and hearts are drawn always and in full detail: about 500,000 triangles
Seen: Castle-start.jpg shows a wall and a yard, no box, pad or heart, and still counts 1,042,339 triangles and 315 calls. In Node the Castle arena itself is 170,000 triangles and 87 calls in a middling view (40-odd places, 12 directions each). The spots (6 pads, 5 mystery boxes, 5 hearts) hold 682,000 triangles in 131 meshes. Of these 224,000 (32 calls) are never culled and 278,000 (19 calls) are only skipped when the whole map's worth of copies is out of view (read from the code, not counted in a picture), because the 5 copies sit all over the map in one mesh with one big ball around them. Same on Suburb (679,000) and Stadium (683,000). With four people it is paid four times (p4 pictures: 3.6 to 5.9 million).
Command: `node /tmp/speed14/spots2.mjs Castle`, `node /tmp/speed14/maps.mjs Castle`.
Cause: js/game/shrine.js:19 (`Inst`: `frustumCulled=false`) and :145 (a ball only for st, pb, hb, over all copies). One shape for every distance; the biggest single mesh is 80,080 triangles for 5 copies = 16,000 each.
Fix: (1) before each view, write only the copies inside the view into the front of each instanced mesh and set `count` (6 + 5 + 5 spheres to test, nothing else). (2) A plain shape beyond 18 m made with `fuse(b,{cell:.05})` as level.js does for props, target under 3,000 triangles per box. Careful with split screen: the choice must be made per camera (level.js `Fade` shows how, isLOD + update(camera)), and the shadow pass needs all copies near the light box.
Check: Castle-start again: under 600,000 triangles and under 270 calls; no box pops in at the edge of the picture while turning.
File: js/game/shrine.js

### [A] The gun shown in each mystery box is a full first-person gun
Seen: 5 boxes hold 5 real guns, together about 113,000 triangles and 75 calls, at any distance. A gun is 22,000 to 31,000 triangles in 13 to 17 calls (`node /tmp/speed14/toys.mjs`: Vortex 31k/13, PewPistol 26k/16, Magnum 22k/15). Culled when behind you, never simplified.
Cause: js/game/shrine.js:118 `show()` uses `worldGun(d)`, the version made for your own hands.
Fix: weld the shown gun with `fuse(g,{cell:.012})` into one or two meshes (glowing and see-through parts stay apart); keep the full gun only within 6 m. Build all versions in `prepare`, or the first roll of the box hiccups.
Check: 5 boxes under 25,000 triangles and 15 calls; at 2 m the gun looks as now.
File: js/game/shrine.js

### [B] The same 4K TV gets four times as many dots at one Windows scale as at another
Seen (worked out from the code, not seen on a PC): with quality High and resolution "native", a 3840x2160 screen is drawn at 3840x2160 when Windows scale is 100% or 150%, at 2880x1620 at 200%, at 1920x1080 at 300% (the usual advice for a TV). So "High" is 2.1, 4.7 or 8.3 million dots. The comment beside it says it wants to stop a 4K TV from drawing too much; at 100% and 150% it does not.
Cause: js/engine.js:105 `CAP` and :264 `resize()`: the cap is per page dot (`Math.min(d,CAP)`), not per screen.
Fix: cap by dots of the finished picture: low 2.1, medium 3.7, high 5.0, ultra 8.3 million; `pr=min(d, sqrt(limit/(w*h)))`. A chosen number of lines still wins. ui/stage.js:224 already does it this way for the menu (3.4 million).
Check: `G.engine.picture.size` is the same for page sizes 3840x2160 at 1, 2560x1440 at 1.5 and 1280x720 at 3.
File: js/engine.js

### [B] Automatic sharpness keeps testing a wall it already hit
Seen: the real `Pacer` with a card that needs 22 ms at full sharpness (`node /tmp/speed14/pacer.mjs`): full to 0.78 after 2.8 s, back up to 0.88 at 24.8 s, late pictures again, down to 0.76 at 27.5 s, the same at 69.5 and 72.3 s. 4.8% of pictures in 90 s are late, and the picture visibly changes sharpness five times. The good side: single freezes of 400 ms do not fool it (no change at all), and a card that recovers is back at full in 10 s.
Cause: js/engine.js:128-134, `Pacer.step`: the "just try a little more" step adds .1 although the measured load says it cannot fit.
Fix: when the load is known and the last try failed, remember the scale that failed and go at most to .04 below it for the rest of the match; forget it on a new map or window size.
Check: same script: at most 3 changes in 90 s, late pictures under 3.5%.
File: js/engine.js

### [C] The rules and zombies make 6 to 13 MB of rubbish a second
Seen: Suburb, 8 toys: 6.2 MB/s. Castle, about 21 zombies: 13.0 MB/s (`node /tmp/speed14/alloc.mjs`). Biggest: `Math.hypot` (9 and 14%), `World.move` (13 and 14%), for-of loops (`next`, 7 and 11%), `touch` (8 and 9%). Measured in Node, where the code is run less polished than in a long session, so the real number may be lower. No big sweep happened in 40 to 60 s.
Cause: js/game/physics.js:80-97, js/game/movement.js:42.
Fix: `Math.sqrt(x*x+z*z)` instead of `hypot` in physics.js, movement.js and zombies/brain.js; plain counting loops in `World.move`.
Check: same command under 4 and 7 MB/s.
File: js/game/physics.js

NOT WORTH ANYBODY'S TIME: game rules take 0.17 ms a step on average (Suburb, 8 toys, best of three identical runs, one step of 17.7 ms at 4.7 s, not explained), Castle with up to 24 zombies about 0.6 ms (rough: the three runs were not identical). Memory after 12 matches on Castle: 37.9 to 39.0 MB, flat from the seventh on (rules only, no pictures). World textures per map look small in Node, but the painted surfaces are not counted there.

KEEP: (1) the level packer: a whole arena is 250,000 to 400,000 triangles and a middling view 52 to 95 calls. (2) The arena's shadow is drawn once, only moving things every picture. (3) The crowd's own limit: Stadium holds 7.9 million triangles of fans, but at most 140,000 are allowed into one view.

NOT SEEN: GPU milliseconds of any pass at 4K (shadows, ambient shadow, blur, edge smoothing). Why Castle climbs from 1.04 to 2.2 to 2.9 million in later pictures: the spots explain the first million, not the second; my own real-match run that would have named it failed (the picture server gave no answer in 5 minutes). Graphics memory per map and after 10 matches with pictures (tools/tests/leak.mjs needs its own browser). Hitches at a first shot, first KO, first card and at joining. fx/blur.js was changed by somebody while I worked: its new cost is unmeasured. Zombies on Suburb: two runs that did not match, steps up to 30 ms on a crowded machine, so no verdict.
