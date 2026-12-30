FINAL sofa18
DONE card notice (hud.js .got and word(), banners.js got()): stands beside the new card's toy at the bottom left instead of the middle of the view, for 1 to 6 people; goes when you knock somebody out; only the name when the text would need more than two lines. Test page with 1, 2, 4 and 6 people: not on health, bullets or crosshair
DONE commas: the notice uses the same line as the card. Seen on the test page: "rings that splash, near misses still hurt"
DONE tips (zend.js .zt, --tip set by banners.js): below the score race and below the feed in the upper views. Test page, 4 people 1280x720 and 6 people 1920x1080 (/tmp/sofa18/t4.jpg, b6.jpg). With 6 people the two side views need no gap for the race: changed after the last picture, syntax check only
DONE tips step aside for "took the lead" and match point: code only
DONE zhud.js: in small views ticket gains stack downward; the second and third were cut off by the top edge (reel7 z4-b, z4-c). Code only
HALF 2 to 6 people in the real game: 6 people at 1920x1080 seen BEFORE my changes (/tmp/sofa18/r6-*.jpg): names, health, bullets, stamps legible, middle free. After my changes two requests with 4 people got no picture (330 s and 165 s in the queue)
HALF with 6 people the tip in the upper right view ends at 221 of 540, the crosshair stands at 270: free, but close
NO "X got you" over the cards: it belongs to draft.js, not my file, see NEW
NEW: [B] js/ui/draft.js title(): with 4 and 6 people the head "X got you, Pick one" covers the top of the card pictures (/tmp/sofa18/r6-back.jpg, upper left; reel7 p6-cards.jpg covers the middle card). The cards should start below it, or it should leave after 1.6 s as in views under 400 px
UNSEEN: every change of mine in the running game; one person's first minute, low health, last bullet, match point; 21:9; 3 and 5 people; Zombies with the new ticket gains; a big text setting (130 %) with the card notice
SCORE 7/10: calm and legible in all six views; the next point takes one long look at the running game with 2, 4 and 6 people after these changes, and the head on the cards.
