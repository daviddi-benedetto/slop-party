bigguns#7 NO the lead's decision 2: one thin grey ring with its size cap, no arcs
cardsA#10 DONE hud side: every card wears its own toy photo and hops when it pays off (preview: 6 events moved the right card and no other, a plain hit on the ground moved none). shots.js is not mine
cardshow#2 DONE hud side: cards are drawn only when you are back; the new one stands 2.2 times as large for about .8 s (seen on the preview page on the first shift; my real-game picture came too late to catch it). The words belong to banners.js
hud15#4 DONE own photo per card, 54 px, 6 chips plus "+n" (5 in split views). Six people at 1920x1080: cards end at 280 px at most, the gun side starts at 363 px at the earliest
hud15#5 DONE Bubble Shield: a dark cover lifts while it grows back (seen in Suburb, half covered); Second Wind grey once used (preview)
hud15#6 DONE dark hair 1.5 -> 3 px, alpha .5 -> .8, ring colour and size untouched; worked out from the colours: about 5.9:1 on snow, 5.4:1 on sky (before 1.01 and 1.08)
hud15#7 DONE cream core, dark coat, longer; from behind 1.8 s instead of 1.25. Seen on pure red (preview) and in Suburb
hud15#10 DONE as the lead decided: the ring pulses once in size, no colour. The pulse itself is code only, a still picture does not show it
hud15#11 DONE in code: no "Back in" for 4 s after you took a gun, then only after .6 s of standing there. Tested only right after taking the gun (no box, 4 of 4), not the 4 s
moves14#7 DONE in code, hud side: the dial shakes and blinks red on nodash. NOT tested: my two browser requests for it got no answer
split14#5 DONE own knockouts at the own badge; six people: small strip from x 780 to 1172, all inside view 2 (640 to 1280), only people here plus the leader; hidden with 3 and 5 people. Preview, not the real game
split14#6 DONE names only within 6 degrees (wider when close) or 2 s after a hit; Zombies as before. Node, 4 people and 3 bots, 90 s, my copy of the rule: name on screen Castle .43 -> .22, Neon Yard .40 -> .17 of all looks; more than 8 degrees off without a hit and beyond 4 m: 2 of 1597 and 4 of 1549 looks
wishes14#4 DONE hud side: Q and E leave after 3 uses or 3 matches, F and R after 3 uses, the numbers after 4 changes; per person and device, saved. Preview: Q, E, F and R gone after 3
EXTRA goo on you: slime in the corners, green ring round the face, "Shake it off!" with the key until you did it once. Bullets of the Sticky Rounds card (and knives with Explosive Rounds) can not be shaken off by a dash, so they only make the ring green, no false advice

NEW: [C] js/ui/hud.js: Bigger Mag, Hollow Points, Homing, Toxic and Frost Rounds and other always-on cards never hop: they have no single moment. On purpose, but somebody may miss it
UNSEEN: the real game with 2, 4 or 6 people and this HUD (one request, no answer in 290 s; preview with 6 is fine, 2 and 4 not looked at). The Q or E cap leaving in a real match. A gamepad in the hand. nodash shake, the 4 s without "Back in", the new card right after a respawn. My last edit (goo key hides after 1 use instead of 3) only had a syntax check.
