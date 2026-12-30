SCORE 6/10 against Astro Bot (10): the materials, the soft sun shadows and the menu are close to it, but shade is brown where it should be blue, the zombies melt into the dark walls, two map skies are nearly the same, and the blur has almost no lights to open into discs.

How I measured: all numbers come from the film reel (/tmp/reel, software renderer, 960x540), L = brightness as the eye sees it, 0 to 100. "Computed" means worked out, not seen in a picture. My two own picture jobs never came out of the queue (see NOT SEEN), so NO fix below has been seen in the game: look at one picture before and after each.

THE FIVE WITH THE MOST EFFECT PER FRAME COST (costs are estimates, nobody timed them)
1. Blue shade on Castle: one `hemi` in the map's sky. Cost 0 (same light, other colour). Finding 2.
2. Bright edge on zombies and one more lamp in the party hall. Cost: a few sums on toy dots only. Finding 1.
3. Suburb gets its own sky: one line in LOOKS. Cost 0. Finding 4.
4. Stadium pitch: grass instead of the rug. Cost 0, same kind of material. Finding 5.
5. Small lamps behind the walls for the lens (20 to 40, one instanced draw). Finding 3, @dof16 has it.

### [A] Zombies are as dark as the wall behind them
Seen: brightness of the body against what is right behind it, boxes set by hand: z-window waiter L43 on L42; z-r5 far waiter L24 on L25; z-r1d purple guest L20 on L15; z-boss L22 on L30 and L28 on L35. So gaps of 1, 1, 5, 7 and 8. Toys on day maps: panda 13, duck 30, man in the air 23, man in blue 10 (but also 4 and 4: a yellow duck between yellow posts in NeonYard-start, a cat before the ship in gun-PopcornSMG). Only the yellow eyes save the zombies, and from behind there are no eyes. The party hall before the power is on is the darkest place: half of all dots are under L25, 26 and 42% are under L20 (z-r1c, z-r1d); the lobby has L44 (z-start).
Cause: js/game/zombies/horde.js:41 (material has no edge light); js/maps/SlopPalace.js:86 (4 of the hall's 5 lamps wait for the power switch).
Fix: (a) horde.js:41, at the front of the emissive line add `float rf=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);totalEmissiveRadiance+=vec3(.75,1.,.62)*.5*rf*rf*rf*(.45+.55*clamp(dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz),0.,1.));` (.5 is a first guess, try .3 to .8). (b) SlopPalace.js:86 second lamp `lamp('hall',9,3,5.6,true)` without the `true`.
Check: same place as z-r1d, before the power: body edge at least 15 L brighter than the wall; median of the picture L32 or more (now 25).
File: js/game/zombies/horde.js, js/maps/SlopPalace.js

### [A] Castle: the shade is brown, so the whole map looks yellow
Seen: sunny stone L70, yellow 47 (Castle-view1). Stone in shade L35 to 41 and STILL warm, yellow 13 to 20 (rgb 96 78 61, Castle-view4; 116 92 63, Castle-ko2). In 28 Castle pictures 77% of the dots are warm and 8% cool; Frost Line has 32 and 39. Pictures full of shade (strip-02, strip-09) are one brown.
Cause: js/maps/Castle.js:11 has no `hemi`, so shade is lit by the orange horizon ([1,.64,.31] in js/fx/sky.js:9) and by `ground:0xa08a58` alone. Computed: that light has 1.5 times more red than blue.
Fix: in the `sky` of Castle.js:11 add `hemi:{top:0x8db8ff,ground:0x9a93a8,k:.95}` (engine.setSky already reads it). Computed: red to blue goes from 1.5 to .92, shade stone from 96 78 61 to about 104 90 85, sunny stone nearly unchanged. Do not do it with the film curve: I tried a cool shadow tint on four reel pictures, one barely sees it.
Check: Castle-view4 again: yellow of the shaded stone under 8, L 38 to 44. If it turns lilac: k .7.
File: js/maps/Castle.js

### [A] The blur is clean, but there is nothing in it to bloom (owner's photo)
Seen: measured in blur-wish.jpg: one disc is 54 dots wide in 547, 10% of the picture's width; flat brightness to 80% of its radius, then gone within the last fifth; many overlap. In the game the blurred part is hills, trees and clouds: big soft shapes without lights, which reads as a smear (red roof and green hill in Suburb-play1, beige mountains in FrostLine-view1). The few discs I found are lovely: FrostLine-play1 (left), the sun in gun-Longshot, the window in z-r1b.
Cause: js/fx/blur.js MAX=.03 is a radius, so 6% of the width at most; the lamps of all maps stand inside the arena and stay sharp, as they must.
Fix (@dof16 is on it): (a) 20 to 40 warm lamps per map, 20 to 45 m outside the wall, 1 to 14 m high, in 3 or 4 depths, ball .12 to .2 m, one InstancedMesh, brightness 6 or more; for bright days fewer, for Neon Yard and all nights the full number. (b) MAX .045 for lamps. (c) hills and mountains keep their outline: in coc() multiply the edge blur by `mix(1.,.55,smoothstep(60.,160.,z))`.
Check: a view over the wall in Neon Yard shows at least 8 discs that overlap, edge not wider than a fifth of the radius, and no toy inside the arena is blurred.
File: js/fx/blur.js, js/fx/sky.js

### [B] Castle and Suburb have nearly the same sky, and Suburb looks like rain
Seen: sky colour Castle-view3 L73 a5 b-8, Suburb-view1 L74 a10 b-14: a difference of 8, hardly visible. Both are lilac grey with cream. Suburb has the sun, the pool and the parasols, but grey violet clouds with dark bellies (Suburb-start). Stadium (clear blue), Neon Yard (pink) and Frost Line (rose over blue) each have their own mood.
Cause: js/fx/sky.js:10.
Fix: `Suburb:{hor:[.78,.93,.95],top:[.07,.36,.74],amount:.5,high:.3,lit:[1.36,1.28,1.12],shade:[.56,.68,.88],seed:11}` and in Suburb.js:55 `sun el:46, color:0xffeccb`. A summer morning.
Check: sky of Suburb-start at least 20 away from Castle's (Lab), no cloud darker than L65.
File: js/fx/sky.js, js/maps/Suburb.js

### [B] The stadium pitch is a dyed living room rug
Seen: dark curved net with small squares all over the lawn (Stadium-play1, play2, ko2, view3). It pulls the eye down and looks like scales.
Cause: js/maps/Stadium.js:46 uses `S('carpet',…)`; js/surfaces/carpet.js carves an ogee pattern into the pile, repeated every 3 m.
Fix: `S('grass',i%2?0xe2ffc4:0xffffff)`: grass.js is fully coloured and wants pale tints. Keep the 4 m stripes.
Check: one picture of the pitch from eye height: stripes visible, no net.
File: js/maps/Stadium.js

### [B] My own shield paints the picture red, and red also means "I am being hurt"
Seen: Castle-play3, NeonYard-play3, -ko, -dead, gun-PopcornSMG: red glass tiles along all edges. In Castle-play3 I have 20 health AND a shield, and cannot tell which red is which. Red is the first player's standard colour, so most people start with it. (Blue players do not have the problem.)
Cause: js/fx/auras.js:51: seen from inside, the tiles keep the full team colour at up to 62%.
Fix: before `o*=m` in line 52: `if(uIn>.5){float gy=dot(o,vec3(.3,.5,.2));o=mix(o,gy*vec3(.8,1.15,1.4),.75);}`, and .62 to .42 in line 51. From outside the team colour stays.
Check: red player, shield up, full health: the edges read as pale blue glass.
File: js/fx/auras.js

### [B] A blast near your face burns the picture white
Seen: in gun-StormStaff 28% of the dots are burnt out and a quarter of the picture is above L95: green puffs without shape hide the target. pg-play2: 15%. Other fights: under 5%, bright Stadium skies up to 16%. Two pictures, both green blasts within a few metres.
Cause (most likely, I did not trace which weapon made the cloud): js/fx/blast.js:55 shrinks lobes only closer than 3.4 m; js/engine.js bloom lets values up to 9 through.
Fix: blast.js:55 `ss(.4,3.4,…)` to `ss(1.2,6.,…)`; bloom cap `9./max(m,.001)` to `5./max(m,.001)`.
Check: green blast 3 m ahead: under 10% burnt out, the target's outline visible after .15 s.
File: js/fx/blast.js, js/engine.js

### [B] Neon Yard's lamps are lit but light nothing
Seen: NeonYard-start, view3, gun-RocketLauncher: 14 lamp posts and 29 bulbs glow, the ground below them stays grey violet. It is the flattest map: brightest 5% only L71 (Castle 85, Stadium 86, Frost Line 78, Suburb 76), average L45.
Cause: js/maps/NeonYard.js:251 to 255: glowing balls only.
Fix: one InstancedMesh of 14 soft discs (radius 3.2 m, 2 cm above the ground, additive, colour 0xffb060, strength .35 falling to 0) under the posts, and `exposure:1.12` in line 205. One draw call.
Check: brightest 5% at L78 or more; a round warm pool under every post.
File: js/maps/NeonYard.js

### [C] The dash blur shows ghosts instead of a streak
Seen: z-boss (three masks beside each other), z-r5b, Suburb-play1 (double windows). It also smears your own gun. It is short: .25 s, 2.7% of the time in 120 s of bot play on Castle (11 dashes, nearest rival 9 m away in the middle). The reel shows it far too often, because its slow steps stretch it.
Cause: js/engine.js:94: 8 samples over 7% of the width. On a 1080p screen that is 19 dots between two samples.
Fix: 14 samples (`j<14`, `/13.`, `s/14.`), `.14` to `.08` (6 dots apart), start `smoothstep(.06,.34,e)`.
Check: picture .05 s after a dash: no double edges, the middle half of the picture sharp.
File: js/engine.js

KEEP: 1. Sun shadows that are crisp at the foot and soft far away, and the stone, wood and container surfaces. 2. The menu: one toy, one platform, blue sky, one focal point. 3. Frost Line: warm windows in cold snow, the best mood of all maps; and that fights in the arena are never blurred.

NOT SEEN: none of my fixes in a real picture: my two picture jobs (Castle and zombies, before and after) both ended without a picture after 5 minutes in the photo queue. The script is ready: `node /tmp/light14/job.mjs castle` or `zomb`. Real speed of anything. A real graphics card or a TV. The night on Suburb, Neon Yard, Frost Line and Stadium (the reel only has Castle and the palace). The palace with the power on, except two pictures in the middle of a dash.
