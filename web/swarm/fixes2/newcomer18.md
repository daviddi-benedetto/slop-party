FINAL (cut short: I did NOT play the first quarter of an hour)
What really happened: 3 big requests, 2 pictures. Request 1 waited 300 s in the queue and my client gave up; request 2 took menu and loading picture, then the screenshot timed out while the arena was built; request 3 waited 500 s and never started. So the menu and the loading picture are my own (/tmp/newcomer18/r1/01-menu.jpg, 02-go.jpg, 960x540). Everything else below is read from the lead's pictures after wave 12 (/tmp/reel7), where a bot drives and the script forces knockouts. They may already be out of date.
NO first match, first card by hand, second map, Customize, one night of Zombies played as a newcomer: never got a picture. Boredom and pace: I cannot say anything.

### [A] The winner hangs with the head behind the YOU WIN ribbon (already known: finale18, post 1577)
Where: js/ui/results.js, js/game/camera.js. Seen: /tmp/reel7/end-win4.jpg, only a belly and two feet in the sky. Cause: not traced by me. Fix: finale18 is on it. Check: end-win4 again.

### [B] Zombies: two "is down" notes lie on top of each other, neither can be read
Where: js/ui/banners.js:172 (sofa18). Seen: /tmp/reel7/z-end2.jpg: "Rocco is down" shines through "Professor Paws is down", with "Help Bathtub Benny up" below: three names at once. The script knocked all three out together, so it is rarer in real play. Cause (guess): one note fades while the next stands in the same place. Fix: one note, "3 friends are down", or drop the old one at once. Check: two friends down within 1 s.

### [B] The number behind the slash means two things
Where: js/ui/hud.js:183 (sofa18). Seen: Castle-play1.jpg "22/24" = size of the magazine; z-end2.jpg "6/19" = bullets left in the bag; z-r1a.jpg "12/∞". Cause: magN shows max without a reserve and the bag with one. Fix: in Rounds show only the big number (the bar above already shows the magazine). Check: Rounds and Zombies side by side.

### [B] Aiming with the starting gun hides what you aim at
Where: js/weapons/PewPistol.js or js/game/viewmodel.js (arms18), line not traced. Seen: /tmp/reel7/pg-start.jpg: the back of the pistol fills the picture from just under the crosshair down to the edge. I read this as the aiming view (gun centred, bot at the pad). Fix: lower or smaller when aiming. Check: aim at a toy 10 m away, its body must show.

### [B] "Mama Jo got you / Pick one" lies on the card pictures
Where: js/ui/draft.js:117 (nobody owns it in this wave). Seen: /tmp/reel7/Castle-cards.jpg: the bar cuts the tops of cards 1 to 3 and covers the middle card's syringe. Fix: a slimmer bar, or pictures that start below it. Check: same picture at 960x540 and 1920x1080.

### [C] Menu: a PC player without a gamepad reads "Gamepad: press any button"
Where: js/ui/menu.js:44 (front18). Seen: my 01-menu.jpg. It sounds like an order; it is meant for a second person. Fix: "Got a gamepad? Press any button".

### [C] Menu: the big pale light discs look like dirt on the lens, one sits right behind the logo
Where: probably js/ui/stage.js (front18), not traced. Seen: my 01-menu.jpg. Fix: smaller, fewer, none behind the menu column.

### [C] Zombies, top left: a face and "500", and "500" again at the bottom right
Where: js/ui/zhud.js (sofa18). Seen: z-start.jpg. I did not understand that the first is my friend's money. Fix: the ticket icon beside it.

GRINNED: "Get knocked out, pick a card, come back worse." and the Thorns joke on the loading picture; the orange-haired guest with the lollipop (z-r5.jpg); the "Here for the snacks" award.
UNSEEN: a real newcomer's first 15 minutes, all of it: tips in the order they come, first death, choosing a card with keys, pause, Customize, Playground's Tab screen. My script is ready: /tmp/newcomer18/run.mjs (4 = Castle, then Zombies; 2 and 3 never ran, so they are untested). It needs a free slot for about 5 minutes.
SCORE 7/10 for the looks in these pictures only, not for the first quarter of an hour, which I did not get to play. The next point: let somebody play it for real, with one slot kept free for them.
