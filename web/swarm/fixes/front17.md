flow14#1 DONE my side: Kills to win follows the rivals in Rounds (3 rivals 10, 5 rivals 20, 7 rivals 30) until you pick a number; a saved 10 that nobody picked now gives 20. Back on the fitting number = it follows again. /tmp/front17/menu.mjs, quit.mjs
wishes14#2 DONE my side: Suburb starts with 7 rivals unless you picked a number. Beginner's first hit after a spawn, seeds 2 / 5 / 6: 2.7 / 4.2 / 4.1 s with 7 rivals, 6.5 / 5.3 / 8.0 s with 5 (review: 19.9 / 11.9 / 11.1). Frame rate with 7 not measured
lead#3 DONE two to five people stand in one bow, six get two high pedestals at the back. With 4 and 6 people at 1280x720, 1280x560 and 1024x768: 0 name tags overlap, none under the join sign. At 1024x768 P3 first stood half behind the menu column; the island now moves clear of it (layout() in menu.js), 0 tags under the column at 1024x768 and 1280x720. Looked at: 1024x768 after that change, 1280x720 and 1280x560 before it. /tmp/front17/wide.mjs
menus14#1 DONE my side: with no pad the sign says "Gamepad: press any button", with one pad beside a keyboard "Press MENU to join", with a pad in use "Second gamepad: press A to join". Fits pads17's first press
menus14#4 DONE held down from PLAY: 7 moves, rests on Settings; a new press goes to PLAY. Steppers stop at the last value too
menus14#5 DONE Y waves, View all wave, LB and RB leaf through the maps from any row, LT and RT turn your toy, a press with nowhere to go shakes the button and taps
menus14#7 DONE Field of view 60 to 120 held: 2.2 s (6.9 before), a single press is still 1. Six sliders of Controls and Display measured, all under 2.3 s; Stick speed and mouse speed not measured (the page swaps those rows when a pad takes over)
menus14#8 DONE my side: one fat navy mark with a white line (--mark in style.css), focused row full amber, .13 s pop. Seen on menu, settings, news
menus14#10 DONE my side: first press "Really quit?" for 2.6 s, second press quits (0 quits after one, 1 after two). Seen in a picture
menus14#11 DONE all 25 lines of the updates come on screen with the D-pad alone, down and up; from the first post up you land on Squeaker's own tabs (before: News above them). Replaced the rule "next by geometry" with reading order
dress14#2 DONE my side: the first poke at a toy uses wardrobe's voice(race). Not heard by anybody
dress14#4 DONE by wardrobe17 with how='glasses' (a nod). My react('peek') works as an answer without spin or stars, but nobody calls it
NEW: [C] js/ui/playground.js: its own focus mark is still blue and has no pop (line 282), the only screen without the common one
UNSEEN: the menu in a tall (portrait) window; five people at 4:3; frame rate in Suburb with 7 rivals; all of it with a real gamepad; the voices by ear; the real Quit in the Windows app (tested with a stand-in)
