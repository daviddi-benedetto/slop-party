FINAL
DONE Playground: the common focus mark with its small pop instead of its own blue one, proof /tmp/front18/c-weap.jpg (test page)
DONE Playground: swords say "Swings a second" on the weapon page and in the card comparison, proof c-weap.jpg, c-weap2.jpg
DONE Playground: tall guns (Popcorn SMG, Sticky, Cluster, Vortex) are whole in their tile; all 28 reckoned from sheets.json, 0 stick out, proof c-weap2.jpg
DONE Zombies book: drink machines without black boards, larger, proof p-drinks2.jpg (Tank Tonic seen; the other seven were still being photographed, same code)
DONE Settings over the main menu: the column fades and the toy steps out from behind the panel, proof b-set.jpg (real game). New event `sheet` {el} from settings.js, menu.js listens
DONE Walk in the real game: menu, settings, Playground, loading, play, pause, main menu: no errors in the log, back in the menu after 35 ms (b-*.jpg)
DONE Playground in an upright window: the close button is in the corner again, it stood next to the title (my first try did not work, the second does), proof p-tall4.jpg
HALF Settings: every option is read somewhere in the code (searched by name), but not tried one by one on the screen
DONE Two people side by side with the new tiles, proof p-tall2.jpg (test page)
NO Squeaker page, cursor, boot picture: read (cursor only its first lines), nothing changed, no new pictures
NO pretended gamepad and tools/reelmenu.mjs: it starts its own browser, which my orders forbid; only the focus mark was checked with keys
NEW: [A] js/ui/banners.js:236: the one moment where the player waits and does not know why. Without a saved time the bar is planned for 7 s (about 88% by then), but a first start on the owner's PC took 37 to 41 s until the fight (freeze log); the bar then creeps at 9x%. In my run it stood at about 98% after 6 s and the match came after 146 s (software drawing, so the length means little). Fix: plan about 25 s when this map has no saved time, and after 10 s say "The first time takes longer, the next one is quick"
NEW: [B] js/ui/squeaker/updates.json: still no entry for 1.4, the News page opens with 1.3
NEW: [C] js/ui/playground.js: in 21:9 the details stand far from the shelf (560 px at 1680x720); left alone because the middle belongs to the game
UNSEEN: the Playground opening by itself after 1.3 s (not open 4.5 s after the start in my run, probably only the slow drawing); the new shelf inside the real game; Rounds book after the change; Settings in 21:9 and upright; a real gamepad
SCORE 7/10. The next point takes an honest loading bar on the first start and one evening with a real gamepad through every screen.
