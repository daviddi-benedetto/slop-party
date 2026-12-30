SCORE 7/10 against Party Animals (10), judged by one question: did he get what he asked for? Of 43 wishes checked: 34 done (about ten of those only in code or Node, not seen in a picture), 5 half (blur, crowd, balance, text in the HUD, four friends on the menu), 0 broken, 4 cannot be checked here.

How checked: film reel (software renderer, 960x540), the real game in Node (my scripts in /tmp/wishes14/), code. "Reader" = @other notes already describe it, not repeated below.

### [A] His blur wish and his crowd wish break together on every dash
Seen: Stadium-play3.jpg (left third; crop with circle in /tmp/wishes14/p_streak.jpg), also Suburb-play1/2, pg-play. He asked for blur of higher quality and a crowd that is NOT blurred. The lens does it (end-late.jpg, Stadium-ko2.jpg: fans crisp), but a dash, jump pad or slam smears the outer picture into streaks with visible steps and a dot pattern, and the fans become red soup. Seen in 4 pictures of 2 maps and the Playground.
Cause: js/engine.js:94. 8 samples over up to .14 of the picture: in a corner that is about 190 px at 1080p, so one copy every 24 px.
Fix: `for(int j=1;j<16;j++)`, `.14` -> `.055`, `/7.` -> `/15.`, `s/8.` -> `s/16.` (75 px, one copy every 5 px, the noise hides the rest). It only costs anything during the .25 s of a dash.
Check: picture .05 s after a dash in the Stadium beside the stands: faces of the fans can be told apart, no ghost copies. NOT tried by me. (@light14 has the ghosts as a C; because it breaks two of his wishes I call it A.)
File: js/engine.js

### [A] "Make the maps larger" gave Suburb space, but also silence for a beginner
Seen: a scripted beginner (walks, turns, shoots with 4 degrees of error) against 5 Normal bots for 4 minutes. Seconds from spawn to the first hit he takes, middle value: Suburb 19.9 / 11.9 / 11.1 (seeds 2, 5, 6), Neon Yard 8.8, Castle 6.2, Stadium 3.8 (one seed each). In Suburb he got 0, 1 and 5 knockouts. Our own rule says a fight finds you within 5 seconds.
Command: `node /tmp/wishes14/fair.mjs Suburb normal 5`
Cause: not proven. Same 5 bots on every map, and Suburb has the most floor (4521 m2 on all levels; Castle 3370, Neon Yard 2916) with houses that block the view. The respawn rule itself aims for 15 to 22 m from a rival (js/game/match.js:210), so it is not the culprit.
Fix: 7 bots as the default when the map is Suburb. Tried in Node: seed 5 goes from 11.9 to 8.2 s, seed 6 from 11.1 to 6.9 s. The default is kept per mode today (js/game/modes.js botsDefault, js/ui/menu.js:13), so give the map a number and use it only while the person has not chosen one. More machine load, so check the frame rate. If that is not wanted: bots without a target walk toward the nearest person when nobody was hit within 25 m of that person for 8 s.
Check: same command, with a last word 7 for the bots: middle value under 9 s on three seeds.
File: js/ui/menu.js and js/maps/Suburb.js, or js/game/bot.js

### [B] The sky is only blue in the menu and in the Stadium
Seen: /tmp/wishes14/p_sky.jpg, Suburb-start.jpg (grey lilac), NeonYard-view3.jpg (pink), Castle-view3.jpg (brown haze). He wrote "bring back the clouds look from the unreal engine too"; the clouds are there and good. But his Unreal picture `.swarm/unreal/gun-views.jpg` has a clear turquoise sky in all 16 views.
Cause: js/fx/sky.js:9 to 13. A comment says these colours come from the Unreal game's own table, so this is taste, not a mistake. His "blue instead of orange and green" was said about the menu; for the maps it is my reading.
Fix: move only Suburb to a clear blue day (`hor:[.62,.80,1], top:[.04,.22,.66], shade:[.42,.53,.72]`, close to the Stadium line); keep Castle gold and Neon Yard dusk, they are moods. Not tried.
Check: Suburb-start again: the top of the sky has more blue than red.
File: js/fx/sky.js

### [C] "No control hints": the menu is clean, the match is not
Seen: Q and E under dash and shield in every picture of every mode, for ever; the plate "TAB Weapons and cards" in all Playground pictures (pg-*, gun-*). The Unreal HUD had small key marks too, so do not remove them, let them retire.
Fix: hide the key caps after this person has dashed and shielded 3 times each, the TAB plate after it was opened twice; back after a change of device. Keep the count in the save.
Check: Node: 3 `dash` and 3 `shield` events, then the caps have the class that hides them.
File: js/ui/hud.js, js/ui/playground.js:229

## The list, wish by wish
Later wishes
- Lens like Unreal (outside of play is blurred, menu is blurred except the toys): DONE (menu-1, Suburb-view1, Castle-view3).
- Blur quality like his photo: HALF. Discs are up to 6% of the width (js/fx/blur.js MAX .03 is a radius), @light14 measured 10% in the photo. Reader: @light14; @dof16 is building it.
- Clouds back: DONE, see the B above. Music back: DONE in code (js/music, 4 credited songs, set-7.jpg), nobody could listen.
- Customizable people, funny wobble: DONE in code (wobble.js, spring body); movement not seen by me.
- Crosshair is only a circle that changes size: DONE (6 crops: thin light grey ring, size follows the gun). It turns orange or red with a second ring on hits: fine, an answer to the player.
- Kick in the view, not only the gun: DONE in code (camera.js: aim climbs and comes back, roll, push, field of view). Feel: @handguns, @bigguns.
- Staffs zoom, no sights: DONE. All three have aim:'zoom', x0.80 to 0.85.
- Only automatic weapons keep firing: DONE. Trigger held 3 s: only Popcorn SMG, Zapper, Plasma Rifle, Flamethrower, Minigun and Rattler go on. Tripler fires its one burst. Blades: no swing repeats while held.
- Weapons and cards as a read-only book in Rounds: DONE in code (js/ui/settings.js:116), not opened by me.
- Balance: HALF, reader: @balance14, @bigguns.
- 60 fps locked: CANNOT BE CHECKED HERE.
Round one
- DONE with a picture: logo, blue sky and floating platform, margins, kills to win, Play centred, no hints in the menu, Squeaker in Settings (set-6), Playground name, human or animal (cz-*), Customize button, join with A (menus14 found a trap in it), humans like Unreal's (/tmp/skin.jpg next to people.jpg: tall soft head, bean eyes, small nose), graphics settings (set-3, set-4), small HUD, dash and shield beside the ammo, guns low and right, no dark overlay (Stadium-ko2, pg-play2).
- DONE in code or Node: field of view 85, gun kept after dying, no held melee, no Storm Staff glitch (held = 1 shot).
- Bots do not kill instantly: DONE on Normal and Hard. 67 knockouts of my beginner: none within .35 s of the first hit. Easy and Brutal not measured.
- Up to 6 people: HALF. It works, but at 4 the front row hides the back row and two can be "Mabel". Reader: @lead.
- Zombies in Black Ops style: DONE as a frame (boards, tickets, doors, drinks, downs); feel: @zearly, @zlate14.
- Boot jokes, menu lag, controller cursor: CANNOT BE CHECKED HERE (no picture in the reel).
His notes on 1.3
- Text bigger: HALF. Menus done. HUD: reader @hud15 (a TV shows it a sixth smaller than the reel).
- Cards fill the screen: DONE at 1, 2, 4 and 6 people (Castle-cards, split sheet).
- Zombies stare at boards: DONE as far as I tested. Palace, rounds 1, 6 and 9, somebody who stands, circles or stays at the windows: 89 zombies (one seed each), the longest stop was 6.6 s and that was tearing boards; 88 reached the person, one was still on its way when time was up or never came, I did not look. People who shoot back: not tested.
- Animals as a race with clothes and face: DONE (Race, Body, Face, Fur, Hair, Wear, Looks for a duck). A duck has "Fur", should say Feathers.
- Larger maps: DONE. 51x70, 69x53, 68x52, 59x51, 62x60 m of reachable floor (were 46x40). Castle has a garden courtyard (strip-15), Suburb a street with a roundabout (Suburb-view1). Side effect: the second A.
- Crowd: HALF, only because of the dash (first A). The rest is done. 693 fans, 60 knockouts in 2 minutes: on average .26 to .38 are up at every distance from me, so not only close by.
- Not his words, but he will see it: two panels cover the winner. Reader: @lead.

KEEP: 1) one pull, one shot, with six real automatics. 2) Bots that always leave time to answer (js/game/fair.js). 3) Cards edge to edge with one big toy each, at any number of people.
NOT SEEN: real frame rate. Load in the reel: 2 people in Suburb up to 2.5 million triangles and 737 draw calls, 4 in Castle 5.9 million and 1172, 6 in Neon Yard 6.4 million and 1183: measure those three first on a real card. Also not seen: sound and music, a gamepad in the hand, boot screen, anything moving; no picture of my own taken.
