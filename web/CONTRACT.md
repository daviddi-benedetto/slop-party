# Slop Party, browser edition: the contract

A first-person party shooter that runs from a link and as its own Windows app, for **1 to 6 people on one screen**. Three modes: **Playground** (id `practice`; free play, any weapon and card),
**Rounds** (free-for-all; every knockout lets the victim draft a power-up card that stacks) and **Zombies** (everybody together against endless nights of zombies; `js/game/zombies/`). Plain ES modules, three.js r180,
no build step, no bundling, nothing minified, no network except our own files.

**The bar (the owner's words):** the premium, cute feel of *Party Animals*; the first-person look of the latest *Doom*
(chunky weapons, powerful, responsive, satisfying); the agility of *Titanfall 2*. "Harsh as hell, I want a triple-A game."
Fun first; weight and punch matter most. He has rejected work as "AI slop" for: flat lone primitives, "basically a purple tube",
"plain block", generic neon gradients. He liked: the Ray Gun, the Vortex, single toy objects with real detail and character.

**What fun means here (the owner asked us to take this dearly).** In *Half-Life: 25th Anniversary Documentary* Gabe Newell defined fun as
"the degrees to which the game recognizes and responded to the players' choices and actions." So: whatever the player does, the world must
answer, at once and visibly: every shot marks what it hits, every hit moves a body, every landing thumps, every card changes something you can see.

**Art direction: Sunlit Clay Toybox.** Warm low sun, soft shadows, thick rounded shapes, shiny moulded plastic, brass, painted wood, plush
fabric. Strong silhouettes, two or three colours per object, a small bright accent. Secondary details: panel lines, screws, bands,
vents, stitched seams, decals, wear. Never thin or spiky. No neon-purple gradients, no kiddy splats.
Content rules: no real brands, no ripped or lookalike game models, no real-world flags. Cartoon knockouts, no realistic gore.

**Performance:** 60 fps on a laptop. Merge or instance what does not move. Budgets are per item below. Never create materials, geometries,
textures or arrays per frame.

## Rules for every agent
1. **You own exactly the files your task names. Never edit, move or delete any other file**, not even to fix a bug: put it in your final
   report in one line (file, problem, fix). Never run git. Never start a server or a browser of your own.
2. Read this file, `js/kit.js`, and the code your task names. Do not read the whole repo.
3. Look at your work (below), be your own harshest critic, improve it 2 to 4 times. Then stop. **Hard limit: be finished 22 minutes after you start** (note `date` first), whatever is left goes into your report; about 25 others share 4 processor cores and one browser with you, so take few, small pictures and never run something heavy twice.
4. Your last message: at most 5 short lines (what you made, anything broken elsewhere).
5. The old Unreal game is at `/home/user/ref` (read-only; code and docs only, its art files are not there). **Pictures of it: `.swarm/unreal/*.jpg`: look at the ones your job names, they are what the owner compares us with.** Useful: `Tools/combat/make_weapons.py`
   (stats, comments quoting the owner's taste), `docs/design/DECISIONS.md`. The older Godot game is `/home/user/slop-party/scripts`.
6. Metres, seconds, radians. **-Z is forward, +Y up, +X right.** Compact readable code with a one-line comment at the top of each file.

## Post while you work (the owner reads a live timeline, like Twitter, and wants full transparency)
`tools/say.sh <your-id> [--pic /tmp/x/shot.jpg] [--re 41] [done] "text"`. Plain words a non-programmer enjoys, honest, first person, up to 280 characters.
Post: (1) what you decided to make and why, (2) **every picture worth seeing with `--pic`, the ugly first tries too**, with what is wrong with it, (3) every change of mind, thing thrown away, worry or question, (4) at the end
`tools/say.sh <your-id> --pic final.jpg done "what I made, what is still weak"`. About 4 to 8 posts. Read the timeline (`tail -n 40 .swarm/feed.log`) twice while you work and answer or react to another agent
where you have something real to say: `--re <number>`; name them with `@their-id`. `tools/job.py list` shows who owns what. Never invent results.
`tools/say.sh <your-id> like 41` puts your heart on a post. Only for work you really looked at and liked (open `.swarm/pics/p41.jpg`), 2 or 3 at most.

## The look since 1.3 (the owner's list; it wins over anything older in this file)
- **Blue, not orange or green.** Sky blue with soft white clouds, a pale off-white ground or a platform floating among the clouds. Menu, boot and loading screens share that one place (`.swarm/unreal/loading.jpg`): sky `#4f9fe0` at the top to `#bfe3fb`, clouds `#ffffff`, shade `#d5e6f3`. Cream panels and the amber Play button stay.
- **Small and calm, like a PC game, not like a phone.** Margins of about 5% of the screen on every side, panels about a quarter of the width (`.swarm/unreal/menu.jpg`), no control hints along the bottom.
- **The middle of the picture belongs to the game.** Guns sit low and to the right like in Doom; the HUD is small and in the corners; the crosshair is one thin light grey ring and nothing else.
- **People** look like the Unreal ones (`.swarm/unreal/people.jpg`): head and neck in one tall soft shape, tiny dark bean eyes, thin short brows, a small ball nose, a small line of a mouth. Friendly and a little dopey, never a caricature, never pale features on dark skin. Our own geometry, nothing copied.

## The look and size since 1.4 (the owner played 1.3; this wins over everything older)
His words: "The ui looks better, but the text is too small now. Size the text to fit the UI and hud. Also, still keep it so that cards fit the entire screen when drawn." · "I want the animals to be a race class of sorts that you can also change the clothes, appearance, face, etc." · "make the maps a little larger … This game gets pretty chaotic near the end so having more space helps." · "make the DOF and blur more high quality" · "[the crowd] only react if you are close and go crazy berserk like a vibrating toy. Make it more realistic and have them not in the DOF." · "change the squeaker logo and match the color scheme to the game Ui" · "holistically try to make this a triple a game".
- **Text is read from a sofa, on a television.** Panels keep their place, their margins and the calm layout of 1.3; the *text in them grows until it fills them*. Use only the sizes in `style.css`: `--t1` 20 px (the smallest text anywhere, for side notes), `--t2` 24 px body, `--t3` 29 px labels and buttons, `--t4` 38 px panel titles, `--t5` 54 px screen titles, `--t6` 80 px (px on a 1080p screen). Never write a smaller size, never a px number. If it does not fit: fewer words first, then less empty space, then a wider panel, then scrolling; never smaller text. Rows of text get weight 600, dark ink on cream or cream with a dark edge over the game.
- **HUD** (inside a view, `--vh` = 1% of that view): smallest text 2.1 vh, names and labels 2.6 vh, prices and prompts 3 vh, main numbers 5 to 7 vh. In a view of half the height take `max(13px, …)`. Small means *few things in the corners*, not small letters.
- **Cards** always fill the whole view when they are dealt: edge to edge with a small even gap, name, picture and text big enough to read in one second.
- **Maps** are about 60 x 50 m now (they were 46 x 40). A fight still finds you within 5 seconds: routes loop, no dead ends, no empty lawns.

## Several people at one screen (`js/game/seats.js`, read it: 60 lines)
`G.seats` = everybody at this screen (always at least one). A seat has `actor, camera, rig, vm, view {x,y,w,h}, el (a div exactly over the view), device, tap, ls, rs, fb`. Grid: 1; 2 side by side; 3 and 4 in quarters; 5 and 6 in 3 x 2.
- **`e.a===G.me` is wrong now** wherever something is meant for "the person who did it": use `const s=seatOf(e.a)` and speak to `s`. `G.me` is seat 0's toy outside a view, and the current person's inside `withSeat(s,f)` (main.js runs camera and gun that way, engine.js every view).
- A toy with `isMe` is a person at this screen (up to six). For the world (damage, bots, score) treat them alike.
- DOM that belongs to one person goes into `seat.el` and is sized with `var(--vw)`/`var(--vh)` (1% of that view), shared things (countdown, winner) over the whole screen. A view can be a sixth of the screen: test at 1, 2, 4 and 6.
- In split screen the world never stops or slows for one person (no hitstop), and a sound is heard from the nearest person's ears.
- With one person any device plays. With more, `seat.device` says whose: read `seat.tap.has('a')`, `seat.ls`, `seat.rs` (written by input.js each picture, also in menus), never the global key events, for things only that person may press.
- Try it: `index.html?auto=Castle&mode=rounds&bots=3&players=4` (bots hold the other pads). `node tools/tests/sofa.mjs 4 Castle rounds /tmp/<you>/` plays 6 s and takes a picture.

## Zombies (since 1.3): how the parts fit
The mode lives in `js/game/zombies/`. **Read `state.js` first (60 lines): the rules in numbers (`RULES`), every event (`z:…`), the shape of a map's plan, `addUse`.** `index.js` is the conductor: it calls `init(scene)` once, then `start()`, `pre(dt)` (before anybody moves), `step(dt)`, `ko(e)`, `clear()` of every part. The rough first version by the swarm lead already runs: rounds start, zombies come, walk and fall. Improve your part without breaking that.
- **The place**: Slop Palace, a family fun centre (arcade, party hall with a stage, play zone, pizza kitchen, backstage, car park) where the birthday party never ended (`js/maps/palace/plan.js` = rooms, doors, windows and the place of everything; the plan is fixed). Zombies are the party guests who never went home: toys, funny and a bit gross, never scary-realistic: pale green skin, glowing amber eyes, party hats, cake smears, stitches with stuffing coming out. When they burst: stuffing, confetti and green goo, no blood. Money = **tickets** from the arcade. Everything has its own name and look; nothing copied from other zombie games: no real or borrowed names, logos, jingles or designs.
- **Zombies are toys like everybody** (`makeActor`) with `horde:true, side:'horde', kind`, in `Z.horde` and in `G.actors`, so every gun, blast, card and status works on them. People and helping bots have `side:'sofa'`. Same side = no harm, no aim help, shots fly past (`mates(a,b)` in state.js). They have no puppet; `horde.js` draws all of them with a few instanced draw calls.
- **Buying and using**: `addUse({pos,r,hold,label(a),act(a)})`; `tickets.js` finds the nearest one for every person, handles the button (hold X on a pad, F on a keyboard), takes the tickets, and writes `seat.prompt={text,cost,ok,why,icon,hold:0..1}`; `zhud.js` draws it. Bots call `use.act` through `Z.parts.tickets.useBy(a,use)`.
- **People**: `a.tickets` (now), `a.down` (null or {t,…}: on the floor, waiting for help), `a.out` (gone until the round ends), `a.drinks` (ids), `a.slop` ({weaponId: level}), `a.slots` (up to `a.carry` guns), `a.reserve` ({weaponId: rounds left}). Drinks and upgraded guns change numbers through `a.mods` (functions `(stats,def,a)` that run whenever stats are worked out; call `refreshStats(a)` after changing the list).
- **Walls that open**: `const g=G.world.gate(x,y,z,w,h,d,ry)`, later `g.set(false)`; for routes `G.nav.shut(id,{x,y,z,w,d,h,ry})` and `G.nav.open(id)`.
- **Night**: `night.js` exports `sky(map)`; the level is then built with `L.night===true`, so a map may light its lamps.
### Test without a browser (do this first, and mostly)
`tools/tests/nodegame.mjs` runs the real game in Node, two minutes of play in half a second: `import {boot} from '/home/user/slop-party/web/tools/tests/nodegame.mjs';const g=await boot({map:'SlopPalace',bots:2,people:1});g.run(60);` then look at `g.G.Z`, `g.G.actors`, `g.errors`; end with `process.exit()`. Write your test to `/tmp/<you>/`.
### Pictures
- one model: `tools/shot.sh out.jpg "view.html?kind=zombie&id=guest" 700 500` (all looks; `&look=1` one alone) or `view.html?kind=obj&file=game/zombies/drinks.js&fn=model&arg=tank` (any exported function that returns an Object3D; `&night=1`). Cheap, about 3 s. Export such a function for every object you build.
- the running game: `node tools/zshot.mjs /tmp/<you>/a.jpg --round 4 --sec 6 [--cam x,y,z --look x,y,z] [--people 4] [--js "…"]` (options in its first lines). **It costs the whole machine 40 s and there are 25 of you: two or three of these per agent, not more.** If a picture takes more than 4 minutes, carry on without it and say so.

## Looking at your work
A shared browser is already running. `tools/shot.sh out.jpg "<page>" [w] [h]` (run it in `/home/user/slop-party/web`), then Read the picture. Save to `/tmp/<your-id>/`.
For anything else POST JSON to 127.0.0.1:8123 (see tools/shotd.mjs): {"url","w","h","steps":[{"js":"..."},{"wait":300},{"shot":"/tmp/x/1.jpg"}]}; `js` results come back in `res`. Software rendering: 1 to 8 s a picture, so keep pictures at 960x600 or less and few.
It prints page errors, triangle and draw-call counts. Pages:
- `view.html?kind=weapon&id=PewPistol[&fire=1][&spin=1][&reload=0.4][&t=0.3]`: 3/4, side, rear; below: hip view, aiming view
- `view.html?kind=char&id=Bear[&team=0x2f8bff][&pose=run]`
- `view.html?kind=cards&id=art_00`
- `view.html?kind=surf&id=stone&color=0xddd0b8`
- `view.html?kind=map&id=Castle[&cam=x,y,z&look=x,y,z][&engine=1]`, `view.html?kind=ui&file=hud&state=x`
- `view.html?kind=obj&file=fx/foo.js[&fn=exportName]`

## Weapon file: `js/weapons/<Id>.js`
`export default {…}`; see `PewPistol.js`. Fields:
- `id,name,desc` (two short lines, no jargon), `tier` 0 Basic,1 Rare,2 Epic,3 Ultimate,4 Magical; `cls` pistol|smg|rifle|sniper|shotgun|heavy|staff|melee|thrown
- `auto` (all guns also refire while held), `rpm`, `damage` (per pellet), `head` multiplier, `pellets`, `spread` (degrees, hip), `mag`, `reload` s, `equip` s, `knock` 0..3, `range` m, `move` speed multiplier, `burst` shots per trigger pull, `spinup` s before firing
- `falloff:[start m, end m, min scale]` optional
- `proj` = what comes out: `kind` one of `hitscan` (instant, drawn as a tracer), `bolt` (glowing dash), `ball` (physical), `rocket`, `flame` (jet cone), `chain` (lightning), `disc`, `melee`; plus any of `color, speed, gravity, radius, length, bounces, bounceDmg, explode` (blast radius m)`, homing` 0..10`, chain` n`, pierce` n`, sticky` fuse s`, cluster` n`, pull` (radius m)`, burn` dps`, frost` 0..1 slow`, life` s`, spin` rad/s, `trail:{color,width,life}`, `build(k)` -> Object3D look of the shot (origin centred, flies toward -Z; optional but wanted for ball/rocket/disc)
- melee: `melee:{reach,arc (deg),time (s per swing),style:'slash'|'slam'|'stab'}`; aiming raises a guard
- `hip:[x,y,z]` where the grip sits in camera space (right hand, low; the gun should fill the lower-right quarter of the hip view, big and chunky, barrel clearly pointing away and slightly toward the crosshair), `hipRot:[x,y,z]` optional, `adsDist` metres from eye to sight when aiming, `zoom` ADS FOV multiplier (1 = none, .3 = sniper), `kick` recoil size 0.3 light .. 3 cannon
- `build(k)` -> THREE.Group (k = everything in kit.js). Origin at the grip, barrel toward -Z. Set `g.userData.muzzle` and `g.userData.sight` (Vector3: the point that goes to the screen centre when aiming; nothing may block the view above it). No hands or arms: guns float. Budget: 25k triangles, use `k.bake()` on the static parts so the whole gun is under ~14 meshes.
  Real sizes: pistol .3 m long, smg .42, rifle .6, heavy .65, staff 1.1, and FAT (receiver 6 to 12 cm thick).
- `anim(g,s,dt)` every frame, `s={t, fire (1 at the shot, decays to 0 in ~.15 s), spin 0..1 (trigger held), reload (-1 or 0..1), ammo 0..1, charge}`: slides, spinning barrels, pumps, glowing cores, wobble. This is where the toy comes alive. The whole-gun recoil, sway and reload toss are done for you.
- `fire(v)` = its own fire sound on a Voice (see `js/audio.js`): layer a sharp transient (noise), a characterful body (tone with pitch drop), and `thump` for weight. Louder and lower for big guns. No two weapons may sound alike. Optional `reloadSound(v)`.

## Card pictures: `js/cards/art_NN.js`
`export default { CardId:{rarity:'common'|'rare'|'epic', build(k){…return Group}}, … }`. One bold toy object per card that says what the card does at a glance, plus at most
two small accents (arrow, spark, plus). **Objects only: no people, no faces of people, no hands, no text.** It is shown at about 200 px on a coloured card, lit from the upper right, seen
from slightly above and right: big shapes, clear silhouette, bright toy materials that contrast with the background colour (common green, rare blue, epic purple). Centred, roughly within a 1 m sphere, facing +Z.
Under 30 meshes and 40k triangles each. Quality bar: a moulded vinyl toy photographed for its box, with real modelling (lathe, extrude, tube, bevels), not three spheres.

## Characters: `js/characters/<Id>.js`
See `Bear.js` and `plush.js`. `{id,name,build({team})->{root,parts}}`. Keep the rig that `buildPlush` returns (names, pivots) and set `parts.eyes`. Optional extra parts that will be animated for you: `tail`, `earL`, `earR` (Groups pivoted at their base), `parts.jiggle=[Group…]`.
Team colour must be unmistakable from 40 m (outfit, scarf, helmet, not a tint of the fur). Under 30k triangles; under 45 meshes (`bake` inside each part).

## Surfaces: `js/surfaces/<name>.js`
`export default {size (metres one tile covers), rough, bump, build(THREE,canvasTex)->{map,normalMap,roughnessMap?}}`. Painted, stylised, seamless, 1024 px. `map` is near-white to mid-tone so the material's tint colours it (or fully coloured if the thing has its own colours, like grass).
Use `normalFromHeight` from `../surfaces.js` for real relief. Large soft colour variation as well as small detail; hand-painted edges (lighter rims, darker joints), no noise-static, no visible repeat.

## Sounds: `js/sfx/*.js`
Call `defSound(name, v=>…, {vol,min,bus})` at import time. Voice API in `js/audio.js`; short, dry, physical, toy-like; big things get `thump`.

# The game code

`js/game/state.js` exports `G`, the one shared game object. Everything talks through `G` and the event bus (`bus` in `js/util.js`): simulation code emits events; effects, sound,
HUD and camera listen. A listener must never break the game if it is missing.

```
G = { mode:'practice'|'rounds', phase:'menu'|'loading'|'countdown'|'play'|'over', map, level (Level), world (World), scene, camera, renderer, engine,
      actors:[Actor], me:Actor, time, dt, slow (time scale, 1), paused, match, input, settings, fx }
Actor = { id, name, team:0xRRGGBB, teamName, char:'Bear', isMe, bot (controller or null),
  pos:Vector3 (feet), vel:Vector3, yaw, pitch, scale 1, height 1.65*scale, radius .4*scale, eye 1.42*scale (1.0 crouched), onGround, groundNormal,
  crouch, sprint, slide:{on,t}, wall:{on,side:-1|1,normal,t}, dash:{t,cd}, jumps, airTime, fuel,
  alive, hp, maxHp, protect (s of spawn protection), kos, deaths, streak, respawn (s left), cards:[cardId], stats (see stats.js),
  weapon:{def, ammo, reload:-1|0..1, cool, spin 0..1, fireT (1 -> 0), equip 0..1, bloom, shots}, slots:[weaponId], ads 0..1, zoomFov,
  shield:{on,t,cd}, melee:{t:-1|0..1,cd}, status:{burn,frost,poison,…}, lastHitBy, puppet (third-person model),
  intent:{x,z (-1..1, x right, z forward), jump,jumpHeld,sprint,crouch,fire,fireHeld,ads,reload,dash,shield,melee,use, slot} }
```
World frame yaw 0 looks toward -Z; forward = (-sin yaw, 0, -cos yaw), right = (cos yaw, 0, -sin yaw); pitch up is positive.

| Module | Exports |
|---|---|
| `game/physics.js` | `class World{constructor(geometry) ray(o,d,max)->{point,normal,dist}|null; los(a,b)->bool; move(actor,dt) (capsule slide, sets onGround/groundNormal/hitWall normal); ground(x,y,z)->y|null; actorRay(o,d,max,ignore,radius)->{actor,dist,point,head}|null; near(pos,r)->[Actor]}` |
| `game/movement.js` | `stepMovement(a,dt)`: walk, sprint, slide, jump, double jump, wall run, wall jump, vault, dash, jetpack, slam, pads |
| `game/stats.js` | `baseStats(def)`, `computeStats(def,cards)->stats`, `CARDS` (list of {id,name,icon,rarity,desc,once}), `drawHand(actor,n)`, `cardById(id)`, `RARITY` colours |
| `game/combat.js` | `stepWeapon(a,dt)`, `stepProjectiles(dt)`, `damage(v,amount,{a,def,pos,dir,head,melee,kind})`, `explode(pos,r,dmg,{a,def,color})`, `giveWeapon(a,id)`, `clearProjectiles()` |
| `game/match.js` | `startMatch({mode,map,bots,difficulty,target,char,team})`, `stepMatch(dt)`, `pickCard(a,cardId)`, `endMatch()`, `G.match={target,time,table(),leader,point}` |
| `game/nav.js` | `buildNav(level,world)->nav`, `nav.path(from,to)->[Vector3]`, `nav.random()`, `nav.near(pos)` |
| `game/bot.js` | `class Bot{constructor(actor,difficulty) think(dt)}` fills `actor.intent`, yaw and pitch |
| `game/puppet.js` | `class Puppet{constructor(actor) update(dt) dispose()}` animates the third-person toy and the gun it holds |
| `game/viewmodel.js` | `class ViewModel{constructor(seat) update(dt)}` one per person: their own gun on screen; `muzzleWorld(out,next,actor)` |
| `game/camera.js` | `class CameraRig{constructor(seat) update(dt)}` one per person + `shake(amount,actor?)`, FOV, tilt, landing dip, death camera |
| `game/seats.js` | the people at this screen: `seats, seatOf(actor), withSeat(seat,f), join(device), leave(seat), layout()`; events `join{seat}` `leave{seat}` `seats{n}` |
| `game/modes.js` | the list of modes (name, words, options for the menu, own module if it has one) |
| `game/shrine.js` | mystery boxes (summoning circle with a weapon that changes every second), jump pads, health tins: `buildSpots(level)`, `stepSpots(dt)` |
| `engine.js` | `class Engine{constructor(canvas) setLevel(level) render(dt) resize() setQuality(q)}`; sun, sky, fog, environment light, post-processing |
| `input.js` | `class Input{update(dt) lock() unlock()}` keyboard + mouse + gamepad + touch -> `G.me.intent`, `yaw`, `pitch`; `input.device`, `prompt(action)` -> 'SPACE' / 'A' |
| `fx/*.js` | each exports `init(scene)` and `update(dt)`, and listens to the bus |
| `ui/*.js` | each exports `init(root)` (a DOM element) and shows itself on bus events; optional `update(dt)` |

### Events (`bus.emit(name, e)`)
`shot{a,def,pos,dir,muzzle}` · `tracer{from,to,def,a}` · `impact{pos,normal,def,a}` (hit the world) · `bounce{pos,normal,def}` · `hit{a,v,dmg,head,pos,dir,def,killed,melee,kind}` · `ko{a,v,def,pos,dir,head,melee}` ·
`explode{pos,r,a,def,color}` · `reload{a,time}` `reloaded{a}` `dry{a}` `equip{a,def}` · `jump{a,n}` (n=1,2,3) `land{a,speed}` `step{a}` `slide{a,on}` `dash{a}` `wallrun{a,on,side}` `walljump{a}` `pad{a,pad}` `slam{a,pos}` ·
`shield{a,on}` `block{a,by,pos}` `swing{a,def}` · `card{a,id}` `draft{a,hand}` (the human must choose) `drafted{a,id}` · `spawn{a}` `heal{a,amount}` · `countdown{n}` (3,2,1,0=FIGHT) `matchpoint{a}` `lead{a}` `matchend{winner,table}` ·
`notice{text,sub,color}` · `streak{a,n}` · `shrine{pos,def,taken}` · `pause{on}` · `ui{name}` (hover, click, back, confirm, tick) · `settings{}` · `menu{}` · `levelready{level}`

### Numbers from the Unreal game (the owner tuned these; metres)
Run 10 m/s, sprint 13.5, crouch 5; ground accel 93 m/s², air accel 32 (never slows you below take-off speed); gravity 15.7 m/s² (a bit more when falling), jump 6.35 m/s (1.3 m), double jump 8.0;
slide 1.3 s, starts at 1.35x speed, loses 8 m/s per s, slope adds up to 24 m/s²; wall run 17.5 m/s for up to 1.6 s, each wall +2 m/s up to 22; wall jump keeps direction and adds push; coyote .14 s, jump buffer .15 s;
vault ledges up to chest height; dash 26 m/s for .16 s, cooldown 3 s, exits at 10+; shield 1.5 s, cooldown 4 s, front 75 degrees each side, reflects shots; knife 55 damage, 1.9 m reach, .5 s swing.
Health 100, respawn 3 s in Rounds (.8 in Practice), spawn protection 1.5 s. Hitstop .05 s on knockouts by you. In the Playground you never die (health stops at 1 and refills) and ammo is endless.
Kills to win: endless, 5, 10 (default in Rounds), 15, 20, 30, 50; `target` 0 = endless (default in the Playground). Your gun stays yours when you are knocked out. Bots 1 to 7, difficulties Easy, Normal, Hard, Brutal.
Controls: WASD, Space, Shift sprint, Ctrl or C crouch/slide, Q or mouse 4 dash, E or F shield, V knife, R reload, 1-9/wheel weapons, Tab weapons and cards, Esc pause. Pad: LS, RS, A jump, B crouch, X reload, Y next weapon, RB dash, LB shield, RT fire, LT aim, R3 knife, View playground, Start pause.

### UI style
DOM + CSS over the canvas. Fonts: `Fredoka` (text), `Lilita One` (numbers, titles), declared in `ui/style.css`. Cream panels (#fff1d6), charcoal text (#2e333d), thick soft edges, 14 to 22 px corners, one amber accent (#ffb52e), team colours as the only strong colours.
Chunky, moulded, premium; never flat web-app grey, never neon, no emoji. Buttons squash when pressed and answer every hover with sound (`bus.emit('ui',{name:'hover'})`). HUD text gets a dark outline so it reads on any background. Keyboard and gamepad must work everywhere: arrows/stick move focus, Enter/A selects, Esc/B goes back.
Never show the player what they can already see; short words; sentence case for text, capitals only for big titles.

### Particles (`fx/particles.js`, everybody's tool)
`burst({pos, n, colors:[hex], kind:'puff'|'spark'|'chunk'|'star'|'fluff'|'glow'|'ring'|'shard'|'drop', size, size2 (at end), speed, dir:Vector3, spread 0..1, life, gravity, drag, jitter (spawn radius), stretch (along velocity), glow (brightness), bounce (bool: hits the ground), inherit:Vector3})`.
One pooled instanced system; free to call from any listener; never allocate per call beyond the options object.

### After you changed something
A card or a gun model: `node tools/mkcards.mjs` (its pictures in `img/cards/`; needs `node tools/shotd.mjs`). The logo, the jokes, or a new or removed module: `node tools/boot/build.mjs` (rebuilds `index.html`). `js/ui/squeaker/updates.json`: `python3 tools/mksqueaker.py`.
