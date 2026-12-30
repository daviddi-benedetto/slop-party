SCORE 5/10 against Overwatch (10): your own guns, hits and knockouts are built and tuned like a big game's, but the loudness order is upside down: what can kill you is the quietest thing there is.

How measured: the real js/audio.js + js/sfx/*.js in an OfflineAudioContext (32 kHz), driven through the bus with a virtual clock. "Level" = loudest 100 ms, K-weighted, dB (an ear calls about 10 dB less "half as loud"). One listener, default sliders, each sound alone. Scripts and raw numbers: /tmp/sound14/ (h.js = harness, t1.js = list of sounds, t1.out = results). Sounds contain random pitch, so single values move by about 1 dB.

### [A] You cannot hear anybody running up behind you
`Seen:` enemy at full run, 10 m behind: -34.7. Your own sprint step: -27.1, own run step -29.5. At 3 m: -30.6, still under your own feet. At 25 m: digital silence (range is cut at 24 m). A rifle shot of yours is -15.3. The music at the default slider works out to about -25 (calculated: songs measured at -16 to -17 LUFS, x1.9 deck gain, slider .5^1.6, master .8^1.6), so a step at 10 m sits about 16 dB under the song. Rule in Overwatch: enemy steps louder than your own and than your friends'.
`Cause:` js/sfx/move.js, `S.step`: `g*(me?.66:.45)` gives others LESS body than you; `foot()`: others only x2; `loud(d)` falls to a third by 12 m; `HEAR.step` 24.
`Fix:` in `foot()`: enemy (not me, not mates) factor 2 -> 5, own steps x.7. In `S.step` for others swap the soft body for a harder click: `v.noise({f:2600,q:1.2,t:.025,g:g*.8})`, so the step lives at 2 to 3 kHz where no gun and no music sits. Enemies inside 15 m and behind you (`hear().back>.4`): another x1.4. `HEAR.step` 24 -> 30. Friends (same side) stay as they are now.
`Check:` play `step` of an enemy at (0,0,10): level must be at least 6 dB ABOVE your own sprint step, and above -24.
`File:` js/sfx/move.js

### [A] Every map has one floor, and the palace has none
`Seen:` 1,925 steps of bots on four maps, floor looked up under each foot with the game's own `surfaceAt`: Frost Line: ice 23%, planks 10%, carpet and tiles 2%, and all of them crunch as snow. Suburb: only 38% grass, 31% concrete, 9% stone, 7% asphalt, 5% planks: everything swishes as grass. Neon Yard: only 8% is metal, 84% is a glossy floor that the lookup calls glass: all of it rings as metal. Slop Palace is not in the table, so it KEEPS the floor of the map before: Frost Line first, then Zombies = snow crunching on the arcade carpet; fresh start = stone.
`Cause:` js/sfx/move.js:5 `FLOOR={Castle:'stone',...}` (no SlopPalace) and :116 `levelready`, which only sets `floor` when the map is in the table. `ground()` reads that one variable.
`Fix:` import `surfaceAt` from './combat.js' and, in `say()` for step, land, jump, look up `surfaceAt(a.pos,{x:0,y:1,z:0})` once per call, then map it: snow,sand->snow; grass,dirt->grass; planks,woodboard,wood->wood; metalpanel,grate,metal->metal; carpet,fabric->a new soft case (lowpass 600 Hz noise, .07 s, no click); ice->a new case (short 2.2 kHz tone + slide hiss); tiles, stone, cobble, concrete, asphalt, plaster->stone. `glass`, `plastic` and null -> the map's own floor: those names are guesses for materials without a name (61% of the steps in Castle are on `paint_plain`, which the lookup calls plastic). In the table add `SlopPalace:'carpet'` and reset to 'stone' when a map is missing.
`Check:` Node: count the case used per step; Frost Line must show about 65 snow / 23 ice / 10 wood.
`File:` js/sfx/move.js

### [A] Guns far away are silent, also the one that is killing you
`Seen:` same rifle: 10 m -24.2, 25 m -30.6, 50 m -61.3, which nobody hears. The drop from 25 to 50 m is 31 dB, where distance alone asks for about 8 to 10. In a recorded Castle match 15 of 126 enemy shots within 75 m came from beyond 32 m.
`Cause:` js/sfx/combat.js:200 `layers:near?6:x.d<32?4:2`. Beyond 32 m only the FIRST two layers of a gun play. In AssaultRifle.js:67 and Longshot.js:81 those are the two noise cracks, and the distance low-pass (about 800 Hz at 50 m, line `lp.frequency.value=(17000*(1-far)**2+650)`) then removes exactly those. The thump, the part that carries, is layer 4.
`Fix:` for x.d>=32 do not play `d.fire`, play one shared far shot instead: `far(v,w)=>v.thump(.9,lerp(120,70,w),.2+.2*w).noise({type:'lowpass',f:700,f2:140,t:.25+.35*w,g:.7})` with `send:.35`, volume so that 50 m comes out near -36 for a rifle and -30 for Longshot, Rocket and Cannon.
`Check:` all guns at 50 m between -40 and -28.
`File:` js/sfx/combat.js

### [B] Behind and in front sound the same
`Seen:` rifle at 10 m in front -24.2, behind -24.2; centre of its spectrum 294 against 336 Hz, less than the random pitch does. Left and right are fine: 15.6 dB apart.
`Cause:` `back` only lowers a low-pass from about 12 kHz to 5 kHz (combat.js, CVoice.make), but 80% of the energy of these shots is below 200 Hz. The plain Voice in audio.js and move.js's `chain()` ignore `back` completely, so steps behind you have no sign at all.
`Fix:` for sounds with back>.4 and nEars==1: high shelf -9 dB at 1800 Hz plus a 12 ms echo at .35 on the opposite side. Put it into one helper in audio.js and use it in Voice, CVoice and move.js `chain()`.
`Check:` same shot front and back: share above 2 kHz must differ by 6 dB or more.
`File:` js/audio.js (then one line each in combat.js and move.js)

### [B] Your bullets hit the world without a sound
`Seen:` a rifle bullet into a wall 12 m away: -39.1, 24 dB under the shot that fired it and 4 dB under a menu hover. You see the mark, you do not hear stone from wood. The contract asks that every shot is answered.
`Cause:` js/sfx/combat.js `impact()`: vol .95 at your own hits, then distance .11 per metre, then k from the gun's damage / 75.
`Fix:` for own bullets `fall:.03`, `vol:1.6`, and `delay:.05+Math.min(x.d/340,.08)` so the answer lands just after the bang instead of under it.
`Check:` own impact at 12 m between -29 and -26.
`File:` js/sfx/combat.js

### [B] Actions and dangers with no sound at all
`Seen:` list of every `bus.emit` in js/ against every listener in js/sfx/, then against the files elsewhere that make sound (stats.js, puppet.js, maps, zombies). Nothing sounds on: `spawn` (you come back to life in silence, and so do rivals next to you; the first sound is the capsule popping when the protection ends, js/fx/auras.js `capsule`), `z:bang` (zombies hammering on a boarded window), `z:climb` (one climbs in), `z:land`, `z:crawl` (its legs come off), `z:stuck` (your feet in the boss's cake). Also no sound for aiming down the sights and none for the last three rounds of a magazine (`e.last` only rings with the Overcharge card, combat.js:305).
`Fix:` in this order: `z:bang` = the existing `knock` at the window, vol .9, heard to 25 m, gap .18; `spawn` = a dull plastic knock (the capsule lands) plus a rising puff (.25 s, about -20), others x.5 within 20 m; last 3 rounds = one `tick` on top of the shot, rising in pitch; aiming = cloth and a click, about -34; the rest one line each.
`Check:` render each event: level above -40.
`File:` js/sfx/zombies.js (z: ones), js/sfx/combat.js (others)

### [B] Guns are all belly
`Seen:` share of energy below 200 Hz in the first 0.35 s: Pirate Cannon 97%, Flamethrower 96%, Rocket Launcher 95%, Popcorn SMG 94%, Magnum 89%, Assault Rifle 82%. Above 2 kHz the Popcorn SMG and the Flamethrower have 0 to 1%. Loudspeakers of a laptop give little below 200 Hz, so there these guns lose most of themselves, and all of them share one place with the explosion and the enemy step.
`Cause:` each gun's own `fire()`: the `thump` outweighs the layers that give it character (AssaultRifle.js:67: thump 1, everything else .42 to .6).
`Fix:` in js/sfx/combat.js `gun()`: a low shelf of -4 dB at 180 Hz on `own` for guns, and a wide +4 dB bell at 700 Hz, instead of touching 28 files. The Flamethrower needs real hiss: noise highpass 1800 Hz, g .35.
`Check:` share below 200 Hz under 75% for rifles and SMGs; level after a 250 Hz high-pass within 6 dB of each other for guns of one class.
`File:` js/sfx/combat.js, js/weapons/Flamethrower.js

KEEP: (1) The hit language: hit -19.9, headshot -15.7 with 88% of it above 2 kHz, kill -11.2: three clear steps, the hit 99% between 200 and 2000 Hz where most guns have little; hit and headshot peak within 5 ms (kill 65). (2) The breath of slow guns: pump, bolt and latch end when the gun is ready. (3) The limiter: nothing measured went over -2.8 dB peak, one sound at a time; a full fight was not measured.

NOT SEEN: two of my three renders ran out of time (280 s, machine load 45), so missing are: the full mix of an 8-toy fight ("what masks what" above comes from single levels, not from a mix), every gun but the rifle at 40 m and more, guns in continuous fire, levels on small speakers, zombie growls and the breath behind you, voices at once, music changes and the end of a track, ambience, split screen, 12 toys (a match holds 8). Stadium and palace floors were not counted. Both renders are ready to run on a calm machine: from /tmp/sound14, `node run.mjs t2.out h.js t2.js` (guns and zombies) and `node run.mjs t3.out h.js castle.json t3.js` (the fight).
Each level above was rendered once; causes were read in the code.
