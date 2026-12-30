SCORE 7/10 against Nintendo's Mii maker and the Party Animals wardrobe (10 = those): the toys themselves are lovely and one row of buttons dresses all ten races, but the screen answers the big moments (choosing a race, being finished) with a generic noise, and glasses hover beside many heads.

Note on evidence: cz-bear / cz-cat / cz-dog / cz-duck show the same duck because tools/reelmenu.mjs line 10 calls `turnInto()` (which only returns a look) and never presses a tile. NOT a game bug. Nobody should "fix" it in the game; the script should click `.cz-opt[aria-label=Bear]`.

### [A] Glasses float 6 cm beside the head on every animal with a tuft
Seen: cz-tab-Hair.jpg and cz-tab-Face.jpg: the gold temples stand off the duck's head like handlebars. Measured in Node (/tmp/dress14/temple.mjs, widest point with glasses minus without, duck, bear, cat; aviator and round give the same): hair `bald` 1.9 to 2.1 cm past the head, `fluff` and `tuft` 6.4 to 6.8 cm. The dice gives about a quarter of all animals one of the small tufts, and Bao (panda) wears one by default.
Cause: js/characters/people/glasses.js:7 `over=/bald|buzz|mohawk/.test(look.hair)?.013:.058`. .058 is room for human hair at the temples. The three animal tufts (tuft, fluff, flick) sit only on the crown, so nothing is there to make room for.
Fix: `over=/bald|buzz|mohawk|tuft|fluff|flick/.test(look.hair)?.013:.058`. The straps of goggles and eye patch use the same number and get better too.
Check: run temple.mjs again: all three columns about 2 cm. Then `races.js wall cat:one:{"hair":"fluff","glasses":"aviator"}`.
File: js/characters/people/glasses.js

### [A] Choosing a race makes the same "boing" for all ten: the duck does not quack
Seen: read in the code, not heard. Picking a race is the biggest choice on the screen. The new toy drops from the sky in a puff (good), but the sound is the one for body size. Poking the toy also gives the same four notes for every race. A search of js/ for quack, meow, ribbit, purr, croak finds only the duck's NAME.
Cause: js/ui/customize.js:188 `species()` ends in `this.apply('build')`, so it plays `NOISE.build`; js/ui/stage.js:177 `poke()` has one set of tones.
Fix: a table VOICE in customize.js with ten short sounds (0.15 to 0.35 s, two or three layers each, made with the same `tone/noise` calls as NOISE): duck two nasal saw notes 420>300 Hz; cat a sine 500>900>600; frog two low pulses 110 Hz, 40 ms apart; dog a short 300>180 with noise; bear a 90 Hz hum; bunny two tiny squeaks 1400>1900; fox a yip 700>1300; panda a soft 160>120; croc noise at 400 Hz with a snap; human "hm?" 180>240. `species(r)`: `this.apply('build',true);playFn(VOICE[r],{bus:'ui',vol:.75})`. Export it as `voice(race)` and call it in `poke()` for n===0.
Check: click all ten tiles with closed eyes; you must be able to name at least seven.
File: js/ui/customize.js (then one line in js/ui/stage.js)

### [B] "Done" is answered with the sound for going back, and the toy does nothing
Seen: read in the code. You dress a toy for three minutes, press Done, and hear what Esc plays on every other screen. The toy does not move, unless a hat was hidden in that drawer.
Cause: js/ui/customize.js `close()` (line starting ` close(){if(!this.on)return`) emits `{name:'back'}`; menu.js:106 `close(s)` calls `people()` with no reason, and an unchanged look gives no reaction (stage.js:153).
Fix: in `open()` keep `this.was=lookKey(this.look)+s.team`; in `close()`, if it differs: emit `{name:'confirm'}` and call `this.W.stage?.react?.('random',s)` (spin, hop, stars). Same look: keep 'back' and call `this.W.stage?.wave?.(s)`.
Check: open, change the hat, Done: the toy hops with stars. Open, Done: it waves.
File: js/ui/customize.js

### [B] Opening Face, Hair or Fur with a hat on makes the toy cheer and spin, though you changed nothing
Seen: cz-tab-Face.jpg: the duck shows the side of its head in a rain of stars right after the tab was opened. Calculated from the code at 60 fps: the face is turned more than 46 degrees away for 0.42 s and is back after 0.87 s. The biggest cheer in the game is spent on a click on a tab, so it means nothing when the dice really deals something great.
Cause: js/ui/customize.js:190 `section()` sets `this.how=''`; the hidden hat (OFF, line 92) changes the look; stage.js:153 turns the empty reason into 'all', and stage.js:169 answers 'all' with spin 24, hop 3.1 and 14 stars.
Fix: in `section()` set `this.how='peek'`; in stage.js `react()` first line after the shove: `if(k==='peek'){act(f,'hat',.5);return}` (it lifts its hat, no spin, no stars).
Check: Sheriff Rust, tab Face: the face looks at you the whole time.
File: js/ui/customize.js (and one line in js/ui/stage.js)

### [B] Another race throws your mood away
Seen: Node (/tmp/dress14/stat.mjs): Captain Crumb (big grin) becomes bear, duck, frog, croc: `face: grin>smile` four times. All ten races have the same 12 moods, so nothing forces this. You make a grumpy human, try the croc, and get a smiling croc: the game did not listen. (Beard and hair are lost too, that is partly unavoidable.)
Cause: js/characters/look.js `asRace()`: the list of kept slots has no `face`.
Fix: keep it only when it was chosen: `if(l.face!==defaultOf(l.race).face)r.face=l.face;` before the return. A race visited before still brings back its own face (turnInto), that is fine.
Check: stat.mjs prints `face:grin>grin`.
File: js/characters/look.js

### [B] One animal in six wears the fur of another team
Seen: 7,170 random animals in Node (/tmp/dress14/stat2.mjs): 17.3% have a coat closer than 22 (colour distance CIE76, my own limit) to the colour of a team they are NOT in: pond frog and swamp croc = green, rust fox and ginger cat = orange, bath duck = yellow. Trousers match another team in 24.8% (limit 18). Only the shirt says who is who, and head, arms and legs are most of what you see. I did not test how often this fools somebody in a match.
Cause: js/game/match.js:15 `stranger()` punishes fur like its OWN team only.
Fix: there, add `for(const a of here)if(a.team!==team&&gap(hexOf(l,"coat"),a.team)<100)w+=1.5;` (`gap`, line 26, adds up the three channel differences: pond, swamp, rust, ginger and bath yellow all lie between 6 and 93). Do not take the colours away from people.
Check: 200 matches of 8 in Node: share of rivals whose fur is another present team's colour, before and after.
File: js/game/match.js

### [B] A panda from the dice is often just a bear
Seen: photo wall `races.js wall panda:random:7` (/tmp/dress14/panda.jpg): toys 1, 3, 5, 10 and 12 of 12 read as bears: brown, blue or mint fur, some without dark eye patches. In 4,000 dice pandas 42% have no mask at all, and 62% miss the mask or the light fur.
Cause: js/characters/look.js `wildLook()`: `marks` is the race's own only half of the time, the rest is drawn from all seven, and the coat list of the panda holds Cinnamon.
Fix: after the line that sets `l.marks`: `if(race==='panda'&&R()<.9){l.marks='mask';if(l.coat==='cinnamon')l.coat='snow'}`. Free choice in the wardrobe stays.
Check: the same 4,000 again: under 15% without a mask.
File: js/characters/look.js

### [C] Every small photo builds a whole toy and then throws the body away
Seen: processor time per photo in Node, median of 10: human 78 ms (head alone 26), bear 89 (32), cat 124 (71), frog 80 (58). Measured on a very busy machine, so read the ratio, not the milliseconds. In the reel most tiles are still empty seconds after opening (cz-first, cz-tab-Hair, cz-tab-Looks), but that is a software renderer: real speed unknown.
Cause: js/ui/customize.js:26 and :39: `person()` builds everything, `headOf()` keeps the head.
Fix: for the specs 'head' and 'mug' build only the head through `TABLE[race].head(...)` of people/races.js; and until a photo is ready draw the race's glyph in 25% ink, so a tile is never blank.
Check: count the milliseconds of 12 photos before and after in the same run.
File: js/ui/customize.js

### [C] Viking helmet and bear ears fight for the same place
Seen: photo wall `races.js wall bear:random:1`, last two toys of the top row (/tmp/dress14/bear.jpg): the ear lies over the rim between helmet and horn, one bent flat. Seen on two bears with two ear shapes. Cause not traced; start in js/characters/people/hats.js.
Fix: for `viking` on round ears move the horns 5 cm lower and forward, or leave the ears off under it. Check: `wall bear:hats`.
File: js/characters/people/hats.js

KEEP: 1. The soft fur, glossy eyes and tiny mouths: I would buy the bunny in the wizard hat, whose ears poke through the brim. 2. Shirt, trousers, hat and glasses stay on when you change race, and each race remembers its own face. 3. Every kind of thing has its own noise and its own move (hat pops, hair shakes, shirt twists), and a new race drops from the sky.

NOT SEEN: my own clicks through the real wardrobe (picture queue did not answer, two tries), so nothing about real speed, sound or camera; the lists for 2 to 6 people; a pad. The photo wall covered 60 random toys: 12 bears, cats, bunnies, foxes and pandas each, but only 36 different outfits: cat and fox, and bunny and panda, wore the same clothes, because the dice mixes in the LENGTH of the race name (`race.length*7919` in wildLook). Harmless in the game, where every seed is new. No wall of humans, frogs, ducks, crocs or dogs (one duck from the reel). Tails from behind.
