SCORE 6/10 against Party Animals (body) and Overwatch (readable targets): the springs, the soft skin and the tumble are far above a browser game, but feet skate, the drawn head is not where the game counts head shots, and the cheer is a statue that hops.
Measured in Node with real Puppets on Stadium (my scripts: /tmp/toys14/t1, t4, t5, t7.mjs, run with `node`; a patched copy of the game is in /tmp/toys14/web, variants ending in b run against it). My filmstrip failed: it came back after 10 minutes (load 41) and my camera stood at a fixed height, so the toy is out of the frame in 11 of 13 pictures. My mistake, no time for a second one. So feet, cheer and doll are proven by numbers, not by a filmstrip.

### [A] You aim at the head you see and the game says body shot
Seen: a perfect shot between the eyes, from four sides, 7 m away. Standing: 100% head shots. Walking sideways: people 50%, cat and panda 22 to 28%, bear 45%. Sliding: 45 to 77%. After one hit of 40: people 48 to 57%, animals 21 to 51%, and 3 to 16% of those shots miss the toy completely (frog and croc 22 to 33%). During one second of SMG fire: people 65 to 85%, cat 5 to 20%, panda 1 to 15%. All 10 races, two runs, `node /tmp/toys14/t7.mjs` (numbers move a few points between runs). The game answers a good shot as if it was a bad one, worst on moving targets, which is nearly all of them.
Cause: js/game/physics.js:66 and :69 put the head on a straight column over a.pos; js/game/puppet.js draws it up to 0.33 m aside when strafing and 0.4 to 0.5 m aside after a hit (root lean plus spring body). Animals also have their eyes 10 to 16 cm below the hit centre.
Fix: tried in a copy, works, ready as /tmp/toys14/head.diff (4 changed lines). The puppet writes a.headAt (Vector3: middle of the drawn eyes minus the straight hit centre) at the end of the head part of pose(); actorRay subtracts it in the head sphere and in the head shot test. No headAt (zombies, no puppet) = as today; Puppet.reset() sets it to 0,0,0, and a person alone, whose body is not drawn, never gets one. Only the head follows, the body capsule stays. The shift is one frame old when a shot is tested.
Check: `node /tmp/toys14/t7b.mjs`: 100% head shots and 0% misses standing, walking, strafing, hit, under SMG fire, crouched and sliding, for all 10 races. Then node tools/tests on combat and a bot match: knockouts per minute may rise a little, compare before and after.
File: js/game/physics.js, js/game/puppet.js

### [A] Feet skate at every speed
Seen: speed of a foot over the ground while it is planted (sole under 5 cm). Walking 8.8 m/s: people 3.7 to 3.9 m/s (42 to 44% of the running speed), bear and cat 5.2 to 5.3 m/s (60%). Sprint 11.9 m/s: people 5.4 to 5.7, animals 7.3 to 7.4. Strafe: 48 to 50% people, 61% animals. Crouch: 59 to 68%. `node /tmp/toys14/t1.mjs`. In Overwatch it is close to 0. It makes a heavy plush toy look like it is on ice.
Cause: js/game/puppet.js, run cycle: `cyc=(1.5+h*.17)/big` does not know the stride, and the foot stands for a full half of the step (`if(u<.5)`). At 8.8 m/s the body moves 1.5 m during that half, the foot sweeps only 0.9 m. Strafe adds the rest: the hips turn only `-ang*.8`, so the feet point 18 degrees off.
Fix: a shorter stand, and the step rate follows from stride and speed (same rate as today for people walking, 3.0 per second, 4.0 at sprint, animals 3.5 and 4.2):
- du=mix(.5,man&&man<.6?.26:.31,min(1,step*1.2)), stride=.47*man/.73*(1-this.cr*.25), cyc=clamp(h*du/(2*stride*max(.35,min(1,step*1.6))),1.2,4.2)/big (keep the old line for !man)
- amp=min(1,step*1.6)+(this.turn?.25:0)
- leg loop: `if(u<du){const g=u/du*.5;z=A*(4*g-1);f=g<.1?.32*(1-g*10):g>.4?(g-.4)*-8.3:0}else{const q=(u-du)/(1-du);` rest unchanged
- hips: `-ang*.8` to `-ang*.95` (the not sliding case)
Check: with these lines the same script says people 0.5 to 0.8 m/s walking (6 to 10%), 1.0 to 1.1 sprinting; bear 0.8 to 0.9 walking, 2.0 sprinting; strafe 13 to 15%; crouch 22 to 37%. Not looked at in a picture: both feet are off the floor for about 33 of 59 frames instead of 20, so check that it reads as a bounding run and not as floating; if it floats, raise .31 to .36.
File: js/game/puppet.js

### [B] The winner's cheer is a statue that hops
Seen: end-win2.jpg, end-win3.jpg (four game seconds apart: head and hop differ, the raised arms do not). Measured: the left arm moves 0.0 degrees against the chest in two seconds, for a person and for a bear. Losers: 1.0 to 1.3 degrees, they only hang their head. Party Animals and Overwatch end on their best animation, this ends on the stiffest.
Cause: js/game/puppet.js, paws: `if(win){lx=-.42;ly=.66;lz=-.06;ax=.36;ay=.64;az=-.1}` are constants; the hop is one sine.
Fix: let the arms pump against each other in the beat of the hop (w=t*7.5): ly=.62+.16*sin(w*2), ay=.62-.16*sin(w*2), lx=-.42-.08*cos(w), az=-.1-.14*max(0,sin(w)). Every fourth beat a full turn: add TAU*smooth(k) to yaw over that beat. Losers: two kinds by this.seed: slow clap (lx,ax toward -.06/.06, z -.4, 2.2 claps per second) or slump (as now plus arms swinging .15).
Check: `node /tmp/toys14/t5.mjs`, line "win": more than 25 degrees; then one picture of end-win3 (the results cover the toy, see lead.md).
File: js/game/puppet.js

### [B] A knocked-out toy never gets to lie there
Seen: 100 pistol knockouts on flat ground, five looks: first touch of the floor at 0.65 to 0.71 s, 8 m travelled, still turning 3.8 to 5.4 rad/s between 1.5 and 2.0 s and 1.8 to 3.6 after that. It lies still for 0.08 to 0.22 s, then bursts at 2.5 s. In real matches (57 dolls, three maps) the median still turns 3.7 to 4.6 rad/s after 1.5 s. So the flop, the best joke of Gang Beasts, is cut off: you see a rolling log, then stuffing.
Cause: js/game/puppet.js, Doll.step: grip after 1.2 s is only 2.2 times (`this.t<1.2?1:2.2`), every bump over 2 m/s gives new spin without end, DOLL=2.5.
Fix: `this.t<1.1?1:4.5`, and new spin only for the first three bumps (`slam>2&&this.n<3&&...`). That alone: still for 0.31 to 0.46 s (tried). With DOLL=3 it would be about 0.9 s (sum, not tried; check that respawn wears the spare rig, it is built for that). While it lies: one last twitch of a leg at still+.25 s (V[FL].y+=2.5).
Check: `node /tmp/toys14/t4.mjs`, "lies still before the pop" at least 0.7 s.
File: js/game/puppet.js

### [B] Half a second into a burst the toy stops reacting
Seen: 12 hits of 9 in one second: lean in degrees every 0.1 s: 2 15 25 22 12 8 8 5 5 7. From 0.5 s on it stands at 5 to 8 degrees while bullets still go in. One hit of 40 alone gives 34 degrees. So SMG, minigun and flamethrower feel weaker the longer you hit.
Cause: js/game/wobble.js:6 again:.22 with D as a running total: later hits add only 22% of a small hit.
Fix: again:.5 gives 8 to 10 degrees in the second half (tried); for a visible shudder let the side change on every hit after the third (this.side=-this.side when !(fresh>0)&&D>25, not tried), so it shakes left and right instead of leaning. Do the head fix above first, or more lean means more false body shots.
Check: `node /tmp/toys14/t5.mjs`, line "hit smg": never under 9 between 0.4 and 1.0 s.
File: js/game/wobble.js

### [B] The eyes look at nobody
Seen: code only. The face has open, shut, knocked out and happy, the mouth calm, oh and grin. Eyes blink but never move, an idle head turns by a slow sine of its own. No toy looks at who shoots it, at a rocket or at a friend. No effort face while firing, no fear while falling except eyes 12% taller.
Cause: js/game/puppet.js, `look=idle*sin(...)` in the head part, and Rig.face().
Fix: once every 0.3 s pick what matters: who hit me in the last 1.5 s, else the nearest toy within 9 m in front (dot > .2). Turn the head to it by at most .6 rad with damp 7, only when idle and not firing, and shift eyeOpen.position.x by up to .012 the same way. mouth('oh') also while vy<-9, mouth('grin') while weapon.fireT>0 with a heavy or a minigun.
Check: two bots standing 4 m apart: head yaw error to each other under .15 rad after 1 s.
File: js/game/puppet.js

### [C] Parts of the doll sink into the floor
Seen: 57 dolls in real matches: deepest point under the floor 8 to 11 cm in the median, 35 to 40 cm in the worst tenth; cats 22 to 31 cm on average. Most of the body stays above (1 to 2% of the points under, median). Which part sinks I did not see; cats, with ears and tail, are the worst.
Cause: js/game/puppet.js, Doll.pose: ears and tail swing free, no ball protects them.
Fix: while the doll touches the floor (hit of HIP or HEAD this step) damp ear and tail rotation toward rest at 12 per second and limit it to .35 rad.
Check: `node /tmp/toys14/t3.mjs Castle Suburb Stadium`: cat "deep" under .12.
File: js/game/puppet.js

KEEP: 1. The spring chain hips, belly, chest, head with a side that differs per burst: a hit of 40 really folds a toy by 34 degrees and swings back three times. 2. The gun always along the aim whatever the body does, and no gun goes through chest or head (28 weapons, 5 pitches, 0 cases). 3. The knockout: toy, gun and stuffing fly apart, the squeak at each bounce, stars, second pop.
NOT SEEN: a usable filmstrip (badly aimed camera; for the next one put the camera height at F.pos.y in /tmp/toys14/film.mjs, not at the start height), so no judgement by eye on dash, slide, landing, somersault, skin folds or how the new step looks. Zombies (horde.js) and first-person hands are not my subject and not tested. No emote or taunt key exists in js/ (searched for the words): a wave or a dance on one key is missing for a party game, somebody who owns input should decide.
