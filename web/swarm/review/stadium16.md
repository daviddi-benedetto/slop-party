SCORE 6/10 against Halo 3's Guardian (10 = Guardian): bright, readable, no way out and nobody gets stuck, but half of all knockouts happen round one box in the middle, the lovely kiosk street behind it is a waiting room, one jump pad does not work, and the crowd, the arches and the scoreboard ignore a shot.

How measured: 10 whole Rounds matches in Node (`/tmp/stadium16/heat.mjs <rivals> <seed>`, 5 and 7 rivals, seeds 1 to 5; the mode stops at 7 rivals, so 11 is not possible), 375 knockouts, 351 comebacks; `an.py` counts, `/tmp/stadium16/heat.jpg` is the map (drawn after 7 of the 10). A person of my own: `me.mjs`, `me2.mjs`, `brk.mjs`, `pad.mjs`. Collision against visible shape: `coll.mjs`, 12,600 lines of sight from 900 standing places.

### [A] The jump pad in the two corner yards throws you against an unseen wall
`Seen:` Step on the pad at (28.7, 24.9) or its twin (-28.7, -24.9) without speed: 1 of 9 starting points on the pad ends on the ring, 8 fall back to the yard floor. Running onto it: 3 of 12. Path: 28.6/0.5/24.8, 26.2/5.6/22.6, then z stays at 22.3 until you are on the floor at 21.8/0/22.3. Seen in three separate scripts. The arrow of the pad promises the ring, it is the only lift in that yard.
`Cause:` js/maps/Stadium.js:235, push `[s*-4,s*-3.8]`: you reach z 22.3 before x 24.8 and hit the invisible end wall of the side stand (the `K(k,e,R+.2,…,25,…)` line in `stand`).
`Fix:` `L.pad(s*(OX-4.4),0,s*(OZ-2.4),5.8,[s*-3.4,s*-3.2])` and move the health tin of line 239 away from it: `L.health(s*(OX-1.3),0,s*(OZ-.95))`. Tried on the running map: 8 of 9 without speed, 6 of 12 running at it (who holds sprint the whole flight often flies over the ring and lands beyond it; the others fly over the ring or across the yard).
`Check:` `node /tmp/stadium16/pad.mjs` prints before and after; `brk.mjs` first line for the 9 points without speed.
`File:` js/maps/Stadium.js

### [A] Shoot the crowd and nobody notices
`Seen:` From the ring I put 6 Pew Pistol shots into the bench at a fan at (26.9, 5.6, 1.4), 0.9 m from the middle of the toy: 6 impacts, 0 `crowd` events. Same for a fan at (10.5, 6.4, 24.5), where the shots end in the front board of the stand. 693 toys look at you all match, and the first thing every player tries on them does nothing.
`Cause:` js/maps/crowd.js:196, the only `impact` listener wants a heavy shot (45 damage or a sniper) that lands within 1.7 m of a rival. No line compares an impact with the seats.
`Fix:` a second listener: `bus.on('impact',e=>{const c=cur;if(!c||!e.pos||e.pos.y<3.6||c.t-(c.poke??-9)<1.2)return;const f=c.fans.find(f=>Math.hypot(f.px-e.pos.x,f.py+.5-e.pos.y,f.pz-e.pos.z)<1.4);if(!f)return;c.poke=c.t;tell('ooh',.44,{x:f.px,z:f.pz},{dur:.9})})`. And make small news local: in FEEL replace `min(d,60.)*.0045` with `min(d,60.)*(pw<.45?.03:.0045)`, so only the seats within about 8 m duck and turn, not the whole stadium. (The code is a proposal, not tried.)
`Check:` `me2.mjs`, lines `E fan`: at least 1 `crowd` event; with `feel()` the share of fans over 20 m away with ooh > .25 stays under 5 percent.
`File:` js/maps/crowd.js

### [A] Half of the match is fought round one box
`Seen:` 51 percent of 375 knockouts fall within 10 m of (0, 0), about 7 percent of the floor (22 percent within 6 m). Heat map: two bright diagonals from the yards to the middle, dark everywhere else. The street and yards behind the walls take 16 percent of everybody's time and give 5 percent of the knockouts; 98 of its and the tunnel's 442 squares were not entered once in ten matches, on the grandstand tops 24 of 59.
`Cause:` js/maps/Stadium.js:241: the box `L.shrine(0,0,0)`, and exactly above it on the gantry the tin `L.health(0,T,0)`. The two best reasons to go anywhere are on one spot.
`Fix:` keep the middle box and give each players' tunnel, behind the goal, one too: `L.shrine(0,0,0);for(const s of[-1,1])L.shrine(s*(IX+3),0,0,s*PI/2);`, and move the tin `L.health(0,T,0)` off the gantry (into the street, `L.health(0,0,s*(Z+3.2))` for both s, is my proposal; the tin was not tried).
`Check:` tried on private copies (`/tmp/stadium16/StadiumY.js`, `heaty.mjs`; same 4 matches each, seeds 7/1, 7/2, 7/3, 5/1; includes the pad and start place fixes of this list). Now, with the two extra boxes, and with the two boxes but no middle box: knockouts within 10 m of the middle 47, 34, 9 percent; on the pitch floor 49, 40, 17; street and yards 3, 12, 16; tunnel 3, 15, 24; comebacks in the street 78, 55, 54; first hit after 3.4, 3.5, 3.5 s; knockouts a minute 30.9, 25.5, 26.9. Without the middle box the pitch, the best looking place, goes empty: do not do that. Only 4 matches a version, so trust the direction, not the last digit.
`File:` js/maps/Stadium.js

### [A] Two of three comebacks start behind the wall, and the same two corners take 28 percent
`Seen:` 236 of 351 comebacks (67 percent) are in the kiosk street, from where a player sees 4 percent of the pitch. (-12.2, 25.1) and (12.2, -25.1) alone take 97. 26 start places, 8 of them do two thirds of the work. Good side, keep it: nobody came back within 10 m of a rival, 19 of 351 in somebody's sight, one of those closer than 15 m, and the first hit given or taken comes after 3.4 to 3.7 s (middle), 7 s for the slowest tenth.
`Cause:` `place()` in js/game/match.js:199 likes 15 to 22 m from the nearest rival and out of sight. With the fights in the middle the street wins nearly every time. (My reading of the code. The ring starts at (±13, 3.5, ±19.8) are hidden from the pitch too and still got only 14 of 351; I did not find out why.)
`Fix:` first the boxes above: they alone bring the street from 78 to 55 percent. Then two hidden starts in the tunnel in Stadium.js:237: `spawn(s*(IX+2.6),0,s*6,s*(IX+2.6),s*-8)` and the same with s*-6. Both places are free, only 2 and 5 percent of the pitch can see them. (These starts were not played.)
`Check:` `an.py`, line `respawns`: street under 50 percent, top 2 under 20 percent, "in sight" not above 8 percent.
`File:` js/maps/Stadium.js

### [A] One start in eight looks into a blue box
`Seen:` Stadium-start.jpg, the first picture of the match: a blue crate and an amber one fill the left half of the screen. It is the start at (28.2, 0, -10.6) and its twin: 45 of 351 comebacks. Holding forward from there you get 15 m in 3 s instead of 29 to 40 m from all others.
`Cause:` js/maps/Stadium.js:238 `sp(j,10.6,0,X+3,…)` stands beside the crates of `stack(j,8.6,OX-1.3,…)`, whose second crate reaches u 10.6.
`Fix:` `sp(j,12.6,0,X+3,0,X+2)`.
`Check:` `me.mjs`, block D: 0% near and over 28 m forward for all 26; then one start picture.
`File:` js/maps/Stadium.js

### [B] The biggest things in the arena are air
`Seen:` (1) The two inflatable arches are solid to 3.2 m only: 6 shots at the tube at (4.6, 4.4, 6.5) leave no mark, a body dropped on the crown at x 3.4 falls to the grass. You can shoot a rival through a cushion 1.6 m thick. (2) The scoreboard, 12.6 x 7 m, the landmark of the map: 6 shots, 0 impacts. (3) Kiosk roofs: a player who drops on the awning of the hot dog or ice cream stall falls through onto the counter (1.05 m). (4) The other way round, the golden cup: a shot at chest height stops in the air 0.65 m beside the thin stem.
`Cause:` js/maps/Stadium.js:92 `pillar(q*5.9,s*6.5,.82,3.2)`; line 194 to 197 `deco(sb,…)`; line 162 `kiosk`, roof only as `g.add(A)`; line 176 `pillar(…,.9,2.5)`.
`Fix:` arch: `L._col(new THREE.TubeGeometry(curve,12,.78,8),new THREE.Matrix4().makeTranslation(0,0,s*6.5))` with the curve of `arch()` (let it return the curve) and drop the two pillars. Board: `L.block(0,11.1,-(BK+1.2),12.6,7,1,0,false)`, and as a toy in `toys`: an impact on it shows "OUCH!" for 0.8 s through `redraw`. Kiosk: `K(k,u,2.72,v+dir*.95,w+.3,.16,1.75)`. Cup: `pillar` r .3 to 1.4 m and an `L._col` cylinder r .85 from 1.4 to 2.5 m.
`Check:` `me2.mjs` lines `E arch`, `E scoreboard`, `E cup`; `brk.mjs` must still say stuck 0; the pads at (±4.5, 0, ∓8.3) pass the arch line at 1.81 m, so they stay free.
`File:` js/maps/Stadium.js

### [B] In the street you never know which side you are on
`Seen:` Stadium-start.jpg and Stadium-view4.jpg: the same red track, the same blue end wall with amber stars, the same red popcorn, blue soda, teal hot dog, coral ice cream stalls on both sides of the ground. The pitch has red and blue forts, arches and tunnel fronts; the street, where 67 percent of comebacks happen, has nothing.
`Cause:` js/maps/Stadium.js, the block `both(s=>{const k=s>0?0:2,j=s>0?1:3; kiosk(…)…`: colours do not use `s`; the track is one material, the corner walls in the `for(const q of[-1,1])` block repeat after half a turn.
`Fix:` one side red, one side blue, as on the pitch: track `S('rubber',s>0?0xe07a55:0x5f93cf)`, kiosk awnings `main(s)` with cream, end wall `s>0?C.coral:C.sky`, bulbs amber on the red side and white on the blue side.
`Check:` two pictures from (28, 1.6, 11) and (-28, 1.6, -11): a stranger must name the side.
`File:` js/maps/Stadium.js

### [C] Lamps and sweet jars do not answer
`Seen:` 6 shots at the kiosk jars and at a street lamp: impacts, nothing else. Popcorn, soda, hot dog, cone, cup, wall stars and the football do answer, so the rest feels dead.
`Cause:` `treats` holds only the big snack of each kiosk (js/maps/Stadium.js, `kiosk`).
`Fix:` in `kiosk` one more `treats.push({x,y:2,z,r:w*.4,kind:'jar',small:1})` for the middle of the shelf, and `treat.jar`: 8 sweets as `chunk`, glass sound at 1800 Hz.
`Check:` a shot at (14.2, 2, 21.9) calls `treat.jar`.
`File:` js/maps/Stadium.js

THE CROWD, the owner's question ("only react if you are close and go crazy berserk like a vibrating toy … not in the DOF"): solved, as far as numbers and pictures can say. 56 knockouts (`crowd.mjs`, seed 4): 69 percent of the fans within 22 m answer, 72 percent from 22 to 38 m, 74 percent beyond 38 m, after 1.0, 1.2 and 1.4 s, so the news travels. Hops while cheering: 0.75 a second, no shaking. On average 36 percent are on their feet, at the best moment all. The stands are sharp in Stadium-ko2.jpg and in the middle of Stadium-view1.jpg; the blurred edges in Stadium-view1 and Stadium-play3 are the speed blur, not the depth blur. What is missing is only the answer to the player's own shot, above.

KEEP:
1. The closed shell: 25 minutes of running, dashing, wall running and double jumping without aim (1,500 s, seed 21): 0 steps outside, 0 times stuck, never below the floor.
2. The football: run into it, over the line after 2.6 s, "GOAL!" on the board, crowd up, 30 health. The best toy in the map, and it is a choice that the game answers.
3. Fights that find you and stay short: half of all hits under 9.5 m, 90 percent under 18 m, no tower that rules the pitch (gantry and goal towers see 11 percent of it, the ring 16, the forts 37).

NOT SEEN: 11 rivals (the mode allows 7). The feel of the pads and the crowd in motion on a real screen, its sound, frame rate. Zombies here. No picture of my own: the machine was at load 46, the reel answered enough. The floor pattern belongs to light14, the bench at the other start place to firstfive.
